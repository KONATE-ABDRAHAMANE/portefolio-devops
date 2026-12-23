<?php
declare(strict_types=1);
namespace App\Command;
use App\Service\Database;
use App\Service\PortfolioStore;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
#[AsCommand(name:'app:setup',description:'Initialiser la base et les données de départ (une seule fois)')]
final class SetupCommand extends Command {
    public function __construct(private Database $db,private PortfolioStore $store){parent::__construct();}
    protected function execute(InputInterface $input,OutputInterface $output):int{
        $pdo=$this->db->connect();
        $pdo->beginTransaction();
        try{
            $pdo->exec('SELECT pg_advisory_xact_lock(881235)');
            $pdo->exec(file_get_contents(dirname(__DIR__,2).'/resources/schema.sql'));
            if(!$this->db->one("SELECT value FROM app_meta WHERE key='seed_version'")){
                foreach($this->store->config()['projects'] as $p)$this->store->addProject($p);
                $filename='CV-Abdrahamane-KONATE.pdf';
                $src=dirname(__DIR__,2).'/resources/'.$filename;
                if(is_file($src)){
                    $name=bin2hex(random_bytes(16)).'.pdf';
                    if(!copy($src,$this->store->storage().'/'.$name))throw new \RuntimeException('Copie du CV impossible');
                    $this->db->run('INSERT INTO resources (id,title,description,kind,filename,storage_name,mime,size) VALUES (?,?,?,?,?,?,?,?)',[bin2hex(random_bytes(16)),'CV — Abdrahamane KONATE','Développement Full Stack et spécialisation DevOps','cv',$filename,$name,'application/pdf',filesize($src)]);
                }
                $this->db->run("INSERT INTO app_meta (key,value) VALUES ('seed_version','1')");
            }
            $pdo->commit();
        }catch(\Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
        $output->writeln('<info>Base et stockage initialisés.</info>');return Command::SUCCESS;
    }
}
