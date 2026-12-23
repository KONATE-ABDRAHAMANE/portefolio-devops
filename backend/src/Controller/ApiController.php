<?php
declare(strict_types=1);
namespace App\Controller;
use App\Service\{Database,PortfolioStore,AdminAuth};
use Symfony\Component\HttpFoundation\{Request,JsonResponse,BinaryFileResponse,ResponseHeaderBag,Response};
use Symfony\Component\Routing\Attribute\Route;
#[Route('/api')]
final class ApiController {
    public function __construct(private Database $db,private PortfolioStore $store,private AdminAuth $auth){}
    private function error(string $message,int $status=400):JsonResponse{return new JsonResponse(['error'=>$message],$status);}
    private function json(Request $r):?array{
        if(strlen($r->getContent())>200000)return null;
        try{$d=json_decode($r->getContent(),true,32,JSON_THROW_ON_ERROR);return is_array($d)?$d:null;}catch(\JsonException){return null;}
    }
    private function field(array $d,string $key,int $min,int $max):?string {
        if(!isset($d[$key])||!is_string($d[$key]))return null;
        $v=trim($d[$key]);$len=mb_strlen($v);return $len>=$min&&$len<=$max?$v:null;
    }
    private function unauthorized(Request $r):?JsonResponse{return $this->auth->valid($r)?null:$this->error('Veuillez vous connecter.',401);}
    #[Route('/health',methods:['GET'])]
    public function health():JsonResponse{$this->db->one('SELECT 1');return new JsonResponse(['status'=>'ok']);}
    #[Route('/portfolio',methods:['GET'])]
    public function portfolio():JsonResponse{return new JsonResponse(['profile'=>$this->store->config()['profile'],'projects'=>$this->store->projects(),'resources'=>$this->store->resources()]);}
    #[Route('/contact',methods:['POST'])]
    public function contact(Request $r):JsonResponse{
        $d=$this->json($r);if(!$d)return $this->error('Données invalides.');
        if(!empty($d['website']))return new JsonResponse(['ok'=>true],201);
        $name=$this->field($d,'name',2,100);$email=$this->field($d,'email',3,254);$subject=$this->field($d,'subject',2,150);$message=$this->field($d,'message',10,5000);
        if(!$name||!$email||!filter_var($email,FILTER_VALIDATE_EMAIL)||!$subject||!$message)return $this->error('Veuillez vérifier les champs du formulaire.',422);
        if(!$this->auth->rateLimit('contact:'.hash('sha256',$r->getClientIp()??'unknown'),30,3600))return $this->error('Trop de messages. Réessayez plus tard.',429);
        $this->db->run('INSERT INTO messages (name,email,subject,message) VALUES (?,?,?,?)',[$name,$email,$subject,$message]);
        return new JsonResponse(['ok'=>true],201);
    }
    #[Route('/resources/{id}/download',requirements:['id'=>'[a-f0-9-]{32,36}'],methods:['GET'])]
    public function download(string $id):Response{
        $resource=$this->db->one('SELECT * FROM resources WHERE id=?',[$id]);
        if(!$resource || !preg_match('/^[a-f0-9]{32}\.(pdf|zip)$/D',$resource['storage_name']))return $this->error('Document introuvable.',404);
        $path=$this->store->storage().'/'.$resource['storage_name'];
        if(!is_file($path))return $this->error('Document introuvable.',404);
        $response=new BinaryFileResponse($path);
        $response->headers->set('Content-Type',$resource['mime']);
        $response->headers->set('X-Content-Type-Options','nosniff');
        $response->headers->set('Cache-Control','no-store');
        $response->setContentDisposition(ResponseHeaderBag::DISPOSITION_ATTACHMENT,$resource['filename'],'document.'.pathinfo($resource['storage_name'],PATHINFO_EXTENSION));
        $this->db->run('UPDATE resources SET downloads=downloads+1 WHERE id=?',[$id]);
        return $response;
    }
    #[Route('/admin/login',methods:['POST'])]
    public function login(Request $r):JsonResponse{
        if(!$this->auth->rateLimit('login:'.hash('sha256',$r->getClientIp()??'unknown'),10,900))return $this->error('Trop de tentatives. Réessayez dans 15 minutes.',429);
        $d=$this->json($r);$p=$d['password']??null;
        if(!is_string($p)||strlen($p)>512||!($token=$this->auth->login($p)))return $this->error('Identifiants invalides.',401);
        return new JsonResponse(['token'=>$token]);
    }
    #[Route('/admin/logout',methods:['POST'])]
    public function logout(Request $r):JsonResponse{$this->auth->logout($r);return new JsonResponse(['ok'=>true]);}
    #[Route('/admin/session',methods:['GET'])]
    public function session(Request $r):JsonResponse{return $this->unauthorized($r)??new JsonResponse(['ok'=>true]);}
    #[Route('/admin/projects',methods:['GET'])]
    public function projects(Request $r):JsonResponse{return $this->unauthorized($r)??new JsonResponse($this->store->projects());}
    private function projectInput(Request $r):?array{
        $d=$this->json($r);if(!$d)return null;
        $p=[];
        foreach(['slug'=>100,'title'=>180,'category'=>50,'summary'=>500,'body'=>18000,'status'=>60,'visual'=>30] as $k=>$max){$p[$k]=$this->field($d,$k,1,$max);if($p[$k]===null)return null;}
        if(!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D',$p['slug'])||!in_array($p['visual'],['automation','network','app','database','cloud'],true))return null;
        if(!isset($d['tags'])||!is_array($d['tags'])||count($d['tags'])>20)return null;
        $p['tags']=[];foreach($d['tags'] as $tag){if(!is_string($tag)||mb_strlen(trim($tag))>40||trim($tag)==='')return null;$p['tags'][]=trim($tag);}
        $p['featured']=($d['featured']??false)===true;
        $link=$d['link']??null;
        if($link===null||$link==='')$p['link']=null;
        elseif(is_string($link)&&strlen($link)<=2000&&filter_var($link,FILTER_VALIDATE_URL)&&in_array(parse_url($link,PHP_URL_SCHEME),['http','https'],true))$p['link']=$link;
        else return null;
        return $p;
    }
    #[Route('/admin/projects',methods:['POST'])]
    public function createProject(Request $r):JsonResponse{
        if($e=$this->unauthorized($r))return $e;
        if(!$p=$this->projectInput($r))return $this->error('Projet invalide. Vérifiez les champs et le slug.',422);
        try{$this->store->addProject($p);}catch(\PDOException $e){if($e->getCode()==='23505')return $this->error('Ce slug existe déjà.',409);throw $e;}
        return new JsonResponse(['ok'=>true],201);
    }
    #[Route('/admin/projects/{slug}',methods:['PUT'])]
    public function updateProject(Request $r,string $slug):JsonResponse{
        if($e=$this->unauthorized($r))return $e;
        if(!$p=$this->projectInput($r))return $this->error('Projet invalide.',422);
        try{if(!$this->store->updateProject($slug,$p))return $this->error('Projet introuvable.',404);}catch(\PDOException $e){if($e->getCode()==='23505')return $this->error('Ce slug existe déjà.',409);throw $e;}
        return new JsonResponse(['ok'=>true]);
    }
    #[Route('/admin/projects/{slug}',methods:['DELETE'])]
    public function deleteProject(Request $r,string $slug):JsonResponse{
        if($e=$this->unauthorized($r))return $e;
        if(!$this->db->run('DELETE FROM projects WHERE slug=?',[$slug])->rowCount())return $this->error('Projet introuvable.',404);
        return new JsonResponse(['ok'=>true]);
    }
    #[Route('/admin/messages',methods:['GET'])]
    public function messages(Request $r):JsonResponse{return $this->unauthorized($r)??new JsonResponse($this->store->messages());}
    #[Route('/admin/messages/{id}',requirements:['id'=>'[0-9]+'],methods:['PATCH','DELETE'])]
    public function message(Request $r,string $id):JsonResponse{
        if($e=$this->unauthorized($r))return $e;
        if($r->isMethod('DELETE'))$row=$this->db->run('DELETE FROM messages WHERE id=?',[$id]);
        else{$d=$this->json($r);if(!isset($d['read'])||!is_bool($d['read']))return $this->error('Statut invalide.',422);$row=$this->db->run('UPDATE messages SET read=? WHERE id=?',[$d['read'],$id]);}
        return $row->rowCount()?new JsonResponse(['ok'=>true]):$this->error('Message introuvable.',404);
    }
    #[Route('/admin/resources',methods:['GET'])]
    public function resources(Request $r):JsonResponse{return $this->unauthorized($r)??new JsonResponse($this->store->resources());}
    #[Route('/admin/resources',methods:['POST'])]
    public function upload(Request $r):JsonResponse{
        if($e=$this->unauthorized($r))return $e;
        $d=$r->request->all();$title=$this->field($d,'title',1,150);$desc=$this->field($d,'description',0,300)??'';$kind=$d['kind']??'document';$project=$d['project_slug']??null;
        if(!is_string($project)||$project==='')$project=null;
        if(!$title||!in_array($kind,['cv','project','document'],true))return $this->error('Métadonnées invalides.',422);
        if($project&&!$this->db->one('SELECT slug FROM projects WHERE slug=?',[$project]))return $this->error('Projet introuvable.',422);
        $file=$r->files->get('file');
        if(!$file instanceof \Symfony\Component\HttpFoundation\File\UploadedFile||!$file->isValid()||$file->getSize()<=0||$file->getSize()>20*1024*1024)return $this->error('Fichier invalide (maximum 20 Mo).',422);
        $ext=strtolower($file->getClientOriginalExtension());
        $magic=file_get_contents($file->getPathname(),false,null,0,8);
        $valid=($ext==='pdf'&&str_starts_with($magic,'%PDF-'))||($ext==='zip'&&in_array(substr($magic,0,4),["PK\x03\x04","PK\x05\x06"],true));
        if(!$valid||($kind==='cv'&&$ext!=='pdf'))return $this->error('Seuls les fichiers PDF et ZIP valides sont acceptés.',422);
        $id=bin2hex(random_bytes(16));$storage=bin2hex(random_bytes(16)).'.'.$ext;
        $filename=preg_replace('/[^\pL\pN._ -]/u','_',basename($file->getClientOriginalName()));
        $filename=mb_substr($filename?:'document.'.$ext,0,240);
        $size=$file->getSize();$mime=$ext==='pdf'?'application/pdf':'application/zip';
        $path=$this->store->storage();
        $file->move($path,$storage);
        try{$this->db->run('INSERT INTO resources (id,title,description,kind,project_slug,filename,storage_name,mime,size) VALUES (?,?,?,?,?,?,?,?,?)',[$id,$title,$desc,$kind,$project,$filename,$storage,$mime,$size]);}
        catch(\Throwable $e){@unlink($path.'/'.$storage);throw $e;}
        return new JsonResponse(['ok'=>true,'id'=>$id],201);
    }
    #[Route('/admin/resources/{id}',requirements:['id'=>'[a-f0-9-]{32,36}'],methods:['DELETE'])]
    public function deleteResource(Request $r,string $id):JsonResponse{
        if($e=$this->unauthorized($r))return $e;
        $row=$this->db->one('DELETE FROM resources WHERE id=? RETURNING storage_name',[$id]);if(!$row)return $this->error('Document introuvable.',404);
        if(preg_match('/^[a-f0-9]{32}\.(pdf|zip)$/D',$row['storage_name'])){$path=$this->store->storage().'/'.$row['storage_name'];if(is_file($path))@unlink($path);}
        return new JsonResponse(['ok'=>true]);
    }
}
