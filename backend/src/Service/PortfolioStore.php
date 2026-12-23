<?php
declare(strict_types=1);
namespace App\Service;
final class PortfolioStore {
    public function __construct(private Database $db){}
    public function config(): array {
        return json_decode(file_get_contents(dirname(__DIR__,2).'/resources/portfolio.json'),true,512,JSON_THROW_ON_ERROR);
    }
    public function projects(): array {
        return array_map(function($p){
            $p['tags']=json_decode($p['tags'],true,512,JSON_THROW_ON_ERROR);
            $p['featured']=filter_var($p['featured'],FILTER_VALIDATE_BOOLEAN);
            return $p;
        },$this->db->all('SELECT slug,title,category,summary,body,tags,status,visual,featured,link FROM projects ORDER BY featured DESC,created_at,slug'));
    }
    public function resources(): array {
        return array_map(function($r){$r['size']=(int)$r['size'];$r['downloads']=(int)$r['downloads'];return $r;},
            $this->db->all('SELECT id,title,description,kind,project_slug,filename,size,downloads,created_at FROM resources ORDER BY created_at DESC'));
    }
    public function messages(): array {
        return array_map(function($m){$m['read']=filter_var($m['read'],FILTER_VALIDATE_BOOLEAN);return $m;},$this->db->all('SELECT * FROM messages ORDER BY created_at DESC'));
    }
    public function storage(): string {
        $path=getenv('UPLOAD_DIR')?:dirname(__DIR__,2).'/var/uploads';
        if(!is_dir($path)&&!mkdir($path,0750,true)&&!is_dir($path))throw new \RuntimeException('Stockage indisponible.');
        return $path;
    }
    public function addProject(array $p): void {
        $this->db->run('INSERT INTO projects (slug,title,category,summary,body,tags,status,visual,featured,link) VALUES (?,?,?,?,?,?::jsonb,?,?,?,?)', $this->projectParams($p));
    }
    public function updateProject(string $slug,array $p): bool {
        return $this->db->run('UPDATE projects SET slug=?,title=?,category=?,summary=?,body=?,tags=?::jsonb,status=?,visual=?,featured=?,link=? WHERE slug=?', [...$this->projectParams($p),$slug])->rowCount()===1;
    }
    private function projectParams(array $p):array{return [$p['slug'],$p['title'],$p['category'],$p['summary'],$p['body'],json_encode($p['tags'],JSON_THROW_ON_ERROR),$p['status'],$p['visual'],$p['featured'],$p['link']??null];}
}
