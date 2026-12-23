# Portfolio — Abdrahamane KONATE

Portfolio statique en français, responsive, sans serveur applicatif, sans dépendance et sans base de données.

## Aperçu local

1. Décompresser l'archive.
2. Double-cliquer sur `index.html`. Le site fonctionne même sans Internet (hormis les liens externes et la messagerie).
3. Pour simuler un serveur HTTP, optionnel : ouvrir le terminal dans ce dossier, puis `python -m http.server 8000` et visiter http://localhost:8000.

## Fonctionnalités

- Présentation personnelle adaptée au profil Full Stack et DevOps.
- Portfolio de six projets réels ou en préparation selon le CV : filtres, recherche et fiches détaillées.
- Compétences, parcours professionnel et formations.
- Disponibilités de stage selon le CV de décembre 2026.
- Thème clair/sombre et navigation responsive.
- CV PDF téléchargeable, sans téléphone ni adresse personnelle.
- Copie de l'adresse e-mail.
- Formulaire qui prépare un message dans la messagerie de l'internaute. **Le site n'envoie pas de message lui-même et ne conserve aucune donnée.** L'envoi effectif dépend de l'ordinateur du visiteur.

## Déploiement gratuit sur Render (une seule Static Site)

1. Crée un **nouveau dépôt GitHub** : `portfolio-static`. Ne remplace pas ton ancien dépôt.
2. Dans PowerShell, dans le dossier décompressé qui contient directement index.html :

```powershell
git init
git add .
git commit -m "Portfolio statique DevOps"
git branch -M main
git remote add origin https://github.com/KONATE-ABDRAHAMANE/portfolio-static.git
git push -u origin main
```

3. Sur Render Dashboard > New > **Static Site**, sélectionne le nouveau dépôt.
4. Configure :
   - Name : portfolio-konate-static
   - Branch : main
   - Root Directory : vide
   - Build Command : `echo Portfolio statique pret`
   - Publish Directory : `.`
5. Clique sur Deploy Static Site. Aucune variable d'environnement et aucun serveur Docker ne sont nécessaires.

## Déploiement sur Vercel (alternative)

Dashboard Vercel > Add New > Project > sélectionne portfolio-static.
- Framework Preset : Other
- Root Directory : racine
- Build Command : pas de compilation (override vide si nécessaire)
- Output Directory : `.`
- Pas de variables d'environnement.
Clique sur Deploy.

## Modifier le contenu

Le projet est très simple :
- `index.html` : textes, parcours, projets, compétences, formulaire et liens. Chaque projet utilise une balise article avec les attributs data-project, data-category, data-body, data-link. Les fiches détaillées reprennent automatiquement ces données.
- `style.css` : couleurs, tailles, responsive et thèmes.
- `app.js` : recherche, filtres, boîtes de dialogue, thème, menu et préparation d'un e-mail.
- `assets/CV-Abdrahamane-KONATE.pdf` : remplace ce PDF en conservant le même nom, ou adapte les liens.

Pense à actualiser tes dates de recherche de stage et tes expériences lorsque nécessaire.

Aucune clé API, aucun secret, aucun service Symfony, aucun PostgreSQL ni package npm. Les illustrations techniques sont construites en HTML/CSS (elles ne sont pas des captures réelles).

## Vérification

Vérifier après mise en ligne : affichage desktop/mobile, filtres/recherche, ouverture et fermeture de la fiche projet, thème, téléchargement du CV, liens et formulaire mailto.

Le site n'est pas encore publié : le déploiement s'effectue depuis ton propre compte Render ou Vercel.
