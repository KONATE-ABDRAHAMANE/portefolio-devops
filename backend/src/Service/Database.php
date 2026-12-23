<?php
declare(strict_types=1);
namespace App\Service;
use PDO;
final class Database {
    private ?PDO $pdo = null;
    public function connect(): PDO {
        if ($this->pdo) return $this->pdo;
        $url = getenv('DATABASE_URL') ?: '';
        if ($url !== '') {
            $u = parse_url($url);
            if (!$u || !isset($u['host'], $u['path'])) throw new \RuntimeException('DATABASE_URL invalide.');
            parse_str($u['query'] ?? '', $query);
            $ssl = $query['sslmode'] ?? 'prefer';
            if (!in_array($ssl, ['disable','allow','prefer','require','verify-ca','verify-full'], true)) throw new \RuntimeException('sslmode invalide.');
            $dsn = sprintf('pgsql:host=%s;port=%d;dbname=%s;sslmode=%s',$u['host'],$u['port']??5432,ltrim($u['path'],'/'),$ssl);
            $user = rawurldecode($u['user']??''); $pass = rawurldecode($u['pass']??'');
        } else {
            $dsn = sprintf('pgsql:host=%s;port=%s;dbname=%s',getenv('DB_HOST')?:'db',getenv('DB_PORT')?:'5432',getenv('DB_NAME')?:'portfolio');
            $user=getenv('DB_USER')?:'portfolio'; $pass=getenv('DB_PASSWORD')?:'';
        }
        return $this->pdo = new PDO($dsn,$user,$pass,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
    }
    public function run(string $sql,array $params=[]): \PDOStatement {
        $stmt=$this->connect()->prepare($sql);
        foreach (array_values($params) as $i=>$v) $stmt->bindValue($i+1,$v,match(true){is_bool($v)=>PDO::PARAM_BOOL,is_int($v)=>PDO::PARAM_INT,is_null($v)=>PDO::PARAM_NULL,default=>PDO::PARAM_STR});
        $stmt->execute();return $stmt;
    }
    public function all(string $sql,array $params=[]): array {return $this->run($sql,$params)->fetchAll();}
    public function one(string $sql,array $params=[]): ?array {return $this->run($sql,$params)->fetch() ?: null;}
}
