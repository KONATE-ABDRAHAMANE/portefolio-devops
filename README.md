# Portfolio — Abdrahamane KONATE

Portfolio professionnel en français, responsive, orienté développement Full Stack et administration système DevOps.

## 1. Architecture

```text
Navigateur
   │ HTTPS / HTTP local
   ▼
Next.js (App Router) ── /api/* (proxy serveur)
   │ HTTP privé / HTTPS hébergé
   ▼
Symfony 7.4 (API REST, PHP 8.3+)
   ├── PostgreSQL 17 (projets, messages, ressources, téléchargements, sessions)
   └── Volume uploads (PDF / ZIP, hors document root)
```

- **Frontend** : Next.js, React, Lucide, CSS personnalisé, rendu dynamique, catégories, fiches projets et formulaire.
- **Backend réel** : Symfony, routes attributs PHP, services, accès PostgreSQL via PDO avec requêtes préparées, stockage des documents hors du répertoire web.
- **Administration** : connexion par mot de passe serveur, sessions aléatoires de 8 h (hash en base, cookie HttpOnly côté Next.js), CRUD projets, consultation et suppression des messages, publication et suppression des documents, compteurs de téléchargements.
- **Infrastructure** : Docker Compose, PostgreSQL, Apache, Caddy optionnel (HTTPS), pipeline GitHub Actions.
- **Données** : six projets rédigés à partir du CV et des labs, deux expériences et quatre formations. Les compétences en cours d'acquisition sont identifiées. Le CV public est une synthèse sans numéro de téléphone ni adresse personnelle.

## 2. Démarrage local recommandé — Docker Desktop

Prérequis : Docker Desktop avec Docker Compose (Windows) ou Docker Engine + plugin Compose (Linux), 4 Go de RAM disponibles conseillés, accès Internet pour télécharger les dépendances.

1. Décompresser le ZIP dans un dossier de travail. Ouvrir PowerShell ou le terminal **dans le dossier portfolio-konate**.
2. Copier le fichier de configuration :

   PowerShell :
   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

   Linux :
   ```bash
   cp .env.example .env
   nano .env
   ```

3. Remplacer les trois valeurs `CHANGE_ME_...` par des secrets distincts, forts et aléatoires (au moins 14 caractères pour le mot de passe admin). Pour éviter les surprises avec Compose, préférer des secrets alphanumériques longs. Garder `PUBLIC_ORIGIN=http://localhost:3000` et `COOKIE_SECURE=false` en local.

4. Construire et démarrer :

   ```bash
   docker compose up -d --build
   docker compose ps
   docker compose logs -f backend
   ```

   Le premier démarrage est plus long : il télécharge les images et dépendances et initialise le schéma PostgreSQL, les six projets et le CV. Les exécutions suivantes ne réinitialisent pas tes données.

5. Ouvrir :

   - Portfolio : http://localhost:3000
   - Administration : http://localhost:3000/admin
   - Santé de l'API : http://localhost:3000/api/health

   Saisir le mot de passe `ADMIN_PASSWORD` dans l'administration.

6. Tester : envoyer un message depuis le formulaire, le retrouver dans l'administration, le marquer lu ; ajouter un projet puis consulter sa fiche ; publier un PDF ou ZIP puis le télécharger. Un test automatisé sans dépendance Python externe est fourni : `python scripts/smoke_test.py` (depuis la racine, avec Docker déjà démarré). Il crée des données temporaires et tente de les nettoyer ensuite.

Pour arrêter sans effacer les données :

```bash
docker compose down
```

Pour relancer : `docker compose up -d`. Ne pas utiliser `docker compose down -v` sauf si tu veux **supprimer définitivement** les volumes et leurs données.

## 3. Gestion du contenu

| Besoin | Action |
|---|---|
| Modifier identité, présentation, compétences, parcours | Modifier `backend/resources/portfolio.json` et `frontend/lib/portfolio.json`, puis reconstruire |
| Ajouter / modifier / supprimer des projets | Administration > Projets |
| Lire / répondre aux messages | Administration > Messages ; le bouton Répondre ouvre le client e-mail |
| Publier un CV, un PDF de lab ou un ZIP de code | Administration > Ressources |
| Remplacer le CV public | Supprimer le CV ancien, ajouter un PDF avec le type **CV** |
| Lier une preuve ou archive à une réalisation | Sélectionner le projet lors du téléversement |

Les fichiers ne sont pas enregistrés en BLOB dans la base : PostgreSQL contient les métadonnées et le compteur, tandis que le volume `uploads` contient les fichiers. Limite de 20 Mio par fichier, PDF ou ZIP uniquement. Les téléchargements sont publics, ne publie aucun secret, fichier privé ou code dont tu ne possèdes pas les droits. Les compteurs correspondent aux requêtes de téléchargement, pas aux téléchargements uniques achevés.

Le formulaire écrit dans la base : il **n'envoie pas de notification e-mail** automatiquement. L'administrateur répond via son client de messagerie. Un service SMTP pourra être ajouté ultérieurement.

## 4. Déploiement recommandé sur VPS Linux (production)

Cette approche permet d'héberger frontend, backend et base persistante sur le même serveur. Un VPS public, un nom de domaine et Docker sont nécessaires.

1. Faire pointer les enregistrements DNS A/AAAA du domaine vers le serveur. Autoriser les ports TCP 80/443 dans le firewall.
2. Copier le projet sur le VPS, sans `.env` local. Dans son répertoire :

   ```bash
   cp .env.example .env
   chmod 600 .env
   nano .env
   ```

3. Renseigner des secrets de production différents des secrets locaux, puis :

   ```dotenv
   DOMAIN=portfolio.example.com
   PUBLIC_ORIGIN=https://portfolio.example.com
   COOKIE_SECURE=true
   ```

   Remplacer le domaine fictif par ton vrai domaine, sans slash final.

4. Lancer :

   ```bash
   docker compose --profile production up -d --build
   docker compose logs -f caddy
   ```

Caddy reverse-proxy Next.js et demande automatiquement un certificat TLS si le DNS et les ports sont correctement configurés. PostgreSQL et Symfony ne sont pas exposés publiquement. Le port 3000 est uniquement accessible en loopback sur le VPS.

## 5. Alternative Vercel pour Next.js

Vercel héberge le **frontend**, pas ce serveur Apache/PHP ni PostgreSQL. Il faut déployer Symfony séparément sur un serveur PHP avec HTTPS et PostgreSQL, doté d'un volume persistant pour les documents.

- Importer le dépôt Git dans Vercel, choisir `frontend` comme Root Directory et Next.js comme framework.
- Dans les variables d'environnement du projet, définir :
  - `BACKEND_URL=https://api.votre-domaine.fr` (sans slash final)
  - `PUBLIC_ORIGIN=https://votre-portfolio.vercel.app` (exactement le domaine public utilisé)
  - `COOKIE_SECURE=true`
- Sur l'hébergement Symfony, configurer `APP_ENV=prod`, `APP_DEBUG=0`, `APP_SECRET`, `DATABASE_URL`, `ADMIN_PASSWORD` ou `ADMIN_PASSWORD_HASH`, et `UPLOAD_DIR` sur un stockage durable. Installer PHP 8.3+, extensions PDO PostgreSQL / mbstring / XML, Composer. La racine web doit être `backend/public`. Après installation des dépendances : `php bin/console app:setup`.
- Utiliser le domaine configuré pour le formulaire et l'administration. Les domaines de preview différents nécessitent leur propre configuration d'origine.
- Les limites de corps des requêtes des plateformes serverless peuvent restreindre les uploads bien en dessous des 20 Mio du backend. Le VPS est donc préférable pour les ZIP volumineux ; vérifier les limites du forfait d'hébergement avant publication. Ne pas placer les documents ou la base dans un système de fichiers éphémère.

## 6. Sauvegardes et récupération

Données critiques : base PostgreSQL + volume uploads + configuration serveur (.env sauvegardé séparément, de manière chiffrée).

Sauvegarde depuis Linux :

```bash
mkdir -p backups
docker compose exec -T db pg_dump -U portfolio -d portfolio -Fc > backups/portfolio.dump
docker compose exec -T backend tar -C /var/www/html/var/uploads -czf - . > backups/uploads.tar.gz
```

Restauration : idéalement stopper les écritures, restaurer dans un environnement de test, vérifier la cohérence et les documents associés avant de restaurer en production. Exemple de restauration sur une **base de test vide** :

```bash
docker compose exec -T db pg_restore -U portfolio -d portfolio --clean --if-exists < backups/portfolio.dump
docker compose exec -T backend tar -C /var/www/html/var/uploads -xzf - < backups/uploads.tar.gz
docker compose exec backend chown -R www-data:www-data /var/www/html/var/uploads
```

La commande `pg_restore --clean` remplace les objets de la base ciblée : ne l'exécute pas sur une base que tu souhaites conserver. Sauvegarder régulièrement, tester la restauration.

## 7. Développement sans Docker (optionnel)

Installer Node.js 22+ / npm, PHP 8.3+ avec extensions PDO PostgreSQL, mbstring, XML, Composer et un serveur PostgreSQL.

Backend : exporter les variables de `backend/.env.example` dans le shell, créer une base PostgreSQL et adapter `DATABASE_URL`.
```bash
cd backend
composer install
php bin/console app:setup
php -S 127.0.0.1:8000 -t public public/index.php
```

Dans un autre terminal :
```bash
cd frontend
cp .env.example .env.local
npm ci
npm run dev
```

Le frontend reste consultable avec ses données de démonstration si le backend est indisponible ; le formulaire est désactivé et les ressources dynamiques ne sont pas affichées.

## 8. API REST

| Méthode | Route Symfony | Accès |
|---|---|---|
| GET | /api/health | Public |
| GET | /api/portfolio | Public |
| POST | /api/contact | Public |
| GET | /api/resources/{id}/download | Public |
| POST | /api/admin/login | Mot de passe |
| GET | /api/admin/session | Session |
| POST | /api/admin/logout | Déconnexion |
| GET / POST | /api/admin/projects | Admin |
| PUT / DELETE | /api/admin/projects/{slug} | Admin |
| GET | /api/admin/messages | Admin |
| PATCH / DELETE | /api/admin/messages/{id} | Admin |
| GET / POST | /api/admin/resources | Admin |
| DELETE | /api/admin/resources/{id} | Admin |

Les routes publiques ne nécessitent pas de jeton. L'administration utilise un cookie de session HttpOnly via Next.js et un jeton Bearer côté Symfony. Les requêtes d'écriture du frontend vérifient l'origine. Un contrôle de débit de base (par adresse IP vue par Symfony) limite les connexions et le formulaire. Derrière un proxy partagé, cette limite est collective ; pour un trafic important, ajouter une protection anti-spam et des limites au reverse proxy. L'app n'est pas un système multi-utilisateur.

## 9. Git / CI

```bash
git init
git add .
git commit -m "Initialisation du portfolio Full Stack DevOps"
git branch -M main
# git remote add origin https://github.com/VOTRE-COMPTE/VOTRE-DEPOT.git
# git push -u origin main
```

Le workflow GitHub Actions lance la compilation Next.js, installe Symfony et vérifie la syntaxe PHP/YAML et le conteneur de services. Configurer des checks supplémentaires avant chaque mise en production.

## 10. Vérifications et limites

- Le frontend a été compilé localement avec Next.js et son lockfile npm est fourni. Les routes /, /projets/nexora-ansible et /admin ont répondu HTTP 200 ; une fiche invalide a répondu 404. Le navigateur graphique n’était pas disponible pour une inspection visuelle.
- Les conteneurs Docker, Symfony et PostgreSQL doivent être exécutés sur ton poste ou ton VPS pour valider l'intégration complète : l'environnement de création ne dispose pas de PHP ni Docker.
- Composer résout les dépendances Symfony 7.4 au premier build : générer puis versionner `composer.lock` après la première installation.
- Aucun compte SMTP, domaine, VPS, certificat ou base d'hébergement n'a été créé. Vérifier la disponibilité de tes dates de stage, les informations du CV public et les projets avant la mise en ligne.
- En production, utiliser HTTPS, secrets forts, mises à jour régulières, sauvegardes testées et contrôle anti-spam adapté au trafic. Les fichiers téléchargés sont vérifiés par type et taille, mais pas analysés par antivirus : ne publier que des fichiers fiables.
