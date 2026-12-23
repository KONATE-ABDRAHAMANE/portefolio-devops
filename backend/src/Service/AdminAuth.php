<?php
declare(strict_types=1);
namespace App\Service;
use Symfony\Component\HttpFoundation\Request;
final class AdminAuth {
    public function __construct(private Database $db){}
    public function login(string $password): ?string {
        $hash=getenv('ADMIN_PASSWORD_HASH')?:'';
        $plain=getenv('ADMIN_PASSWORD')?:'';
        $valid=$hash!=='' ? password_verify($password,$hash) : (strlen($plain)>=14 && hash_equals($plain,$password));
        if(!$valid)return null;
        $token=bin2hex(random_bytes(32));
        $this->db->run('DELETE FROM admin_sessions WHERE expires_at<=NOW()');
        $this->db->run("INSERT INTO admin_sessions (token_hash,expires_at) VALUES (?,NOW()+INTERVAL '8 hours')",[hash('sha256',$token)]);
        return $token;
    }
    public function token(Request $r):?string {
        if(!preg_match('/^Bearer ([a-f0-9]{64})$/D',$r->headers->get('Authorization',''),$m))return null;
        return hash('sha256',$m[1]);
    }
    public function valid(Request $r):bool {
        $token=$this->token($r);return $token!==null && $this->db->one('SELECT token_hash FROM admin_sessions WHERE token_hash=? AND expires_at>NOW()',[$token])!==null;
    }
    public function logout(Request $r):void {if($token=$this->token($r))$this->db->run('DELETE FROM admin_sessions WHERE token_hash=?',[$token]);}
    // À travers le proxy Next.js, la limite s'applique à l'instance du proxy.
    public function rateLimit(string $key,int $max,int $seconds):bool{
        $row=$this->db->one("INSERT INTO rate_limits (key,hits,expires_at) VALUES (?,1,NOW()+ (? * INTERVAL '1 second')) ON CONFLICT (key) DO UPDATE SET hits=CASE WHEN rate_limits.expires_at<=NOW() THEN 1 ELSE rate_limits.hits+1 END, expires_at=CASE WHEN rate_limits.expires_at<=NOW() THEN EXCLUDED.expires_at ELSE rate_limits.expires_at END RETURNING hits",[$key,$seconds]);
        if(random_int(1,100)===1)$this->db->run('DELETE FROM rate_limits WHERE expires_at<=NOW()');
        return (int)$row['hits'] <= $max;
    }
}
