window.PORTFOLIO_DATA = {
  "profile": {
    "name": "Abdrahamane KONATE",
    "role": "Développeur Full Stack • Administrateur système DevOps en formation",
    "intro": "Je relie le développement applicatif à l'automatisation des infrastructures. Du code à la production, je construis des solutions fiables, maintenables et reproductibles.",
    "about": "Développeur Full Stack Java / Spring Boot et React, je me spécialise aujourd'hui en administration système DevOps. Mes expériences en entreprise m'ont donné une pratique des API REST, des tests automatisés et de Git Flow. Je développe à présent mes compétences en Linux, IaC, conteneurisation et supervision.",
    "github": "https://github.com/KONATE-ABDRAHAMANE",
    "location": "Île-de-France",
    "availability": "Recherche de stage DevOps / Cloud en 2027",
    "internships": [
      "01 février — 26 mars 2027 · 280 h",
      "10 mai — 22 juin 2027 · 210 h"
    ],
    "education": [
      {
        "title": "Administrateur système DevOps",
        "school": "SJT · Niveau 6",
        "period": "Nov. 2026 — Juil. 2027",
        "detail": "Formation en cours : infrastructure cloud, automatisation, CI/CD et supervision."
      },
      {
        "title": "Concepteur développeur d'applications",
        "school": "G2R · Niveau 6",
        "period": "Fév. — Sept. 2025",
        "detail": "Titre obtenu."
      },
      {
        "title": "Développeur web et web mobile",
        "school": "IMIE · Niveau 5",
        "period": "Oct. 2022 — Sept. 2023",
        "detail": "Titre obtenu."
      },
      {
        "title": "Bachelor Full Stack — socle numérique",
        "school": "EPSI",
        "period": "Oct. 2021 — Juil. 2022",
        "detail": "Fondamentaux du développement."
      }
    ],
    "experience": [
      {
        "title": "Concepteur développeur d'applications",
        "company": "GRPG · Stage",
        "period": "Fév. — Sept. 2025",
        "detail": "Application de gestion des matchs de badminton, Java / Spring Boot, React et SQL. Tests unitaires, d'intégration et fonctionnels dans le pipeline CI/CD, Git Flow et droits d'accès."
      },
      {
        "title": "Concepteur développeur",
        "company": "Digital Factory · Stage",
        "period": "Fév. — Mai 2024",
        "detail": "Application Full Stack React / Spring Boot, API REST et PostgreSQL. Architecture MVC, tests et gestion du code avec Git."
      }
    ],
    "skills": [
      {
        "name": "Systèmes & réseau",
        "icon": "terminal",
        "items": [
          "Linux",
          "Bash",
          "SSH / SCP",
          "Cisco / VLAN",
          "systemd"
        ]
      },
      {
        "name": "Automatisation & IaC",
        "icon": "workflow",
        "items": [
          "Ansible",
          "Python",
          "Jinja2",
          "Terraform (formation)"
        ]
      },
      {
        "name": "Conteneurs & CI/CD",
        "icon": "package",
        "items": [
          "Git / Git Flow",
          "GitLab CI/CD",
          "Jenkins",
          "Docker",
          "Kubernetes (formation)"
        ]
      },
      {
        "name": "Développement Full Stack",
        "icon": "code",
        "items": [
          "Java",
          "Spring Boot",
          "React",
          "Symfony",
          "PHP",
          "JavaScript",
          "API REST"
        ]
      },
      {
        "name": "Cloud & supervision",
        "icon": "cloud",
        "items": [
          "Azure / AWS (formation)",
          "IAM",
          "SLI / SLO",
          "Logs",
          "Alertes"
        ]
      },
      {
        "name": "Données & qualité",
        "icon": "database",
        "items": [
          "PostgreSQL",
          "MySQL",
          "SQL",
          "JUnit",
          "SonarQube"
        ]
      }
    ]
  },
  "projects": [
    {
      "slug": "nexora-ansible",
      "title": "Automatisation d'une infrastructure web",
      "category": "DevOps",
      "summary": "Déployer Apache sur plusieurs serveurs Linux avec Ansible et générer des playbooks à la demande.",
      "body": "Lab de formation : un nœud de contrôle pilote deux serveurs Ubuntu via SSH. Un générateur Python et Jinja2 transforme des variables en playbook YAML. L'inventaire Ansible permet de cibler les hôtes, installer les paquets et gérer les services. Le projet illustre l'idempotence, la séparation des paramètres et le déploiement reproductible.",
      "tags": [
        "Ansible",
        "Linux",
        "Python",
        "Jinja2",
        "SSH"
      ],
      "status": "Lab de formation",
      "visual": "automation",
      "featured": true,
      "link": null
    },
    {
      "slug": "badminton-fullstack",
      "title": "Application de gestion de badminton",
      "category": "Full Stack",
      "summary": "Conception d'une application métier : gestion des matchs, des utilisateurs et des droits d'accès.",
      "body": "Projet réalisé lors du stage GRPG en 2025. Développement Java / Spring Boot et React avec base SQL. Intégration de tests unitaires, d'intégration et fonctionnels au pipeline CI/CD. Utilisation de Git Flow pour structurer le travail et les branches.",
      "tags": [
        "Java",
        "Spring Boot",
        "React",
        "SQL",
        "CI/CD"
      ],
      "status": "Stage professionnel",
      "visual": "app",
      "featured": true,
      "link": null
    },
    {
      "slug": "reseau-cisco",
      "title": "Réseaux segmentés & routage",
      "category": "Infrastructure",
      "summary": "Conception et dépannage de réseaux Cisco : VLAN, trunks, routage inter-VLAN et passerelles.",
      "body": "Travaux pratiques Cisco Packet Tracer. Création des VLAN 10, 20 et 30, configuration des ports access et trunk, plan d'adressage, interfaces et routage. Validation progressive via show interfaces trunk, show ip interface brief et ping.",
      "tags": [
        "Cisco",
        "VLAN",
        "TCP/IP",
        "Packet Tracer"
      ],
      "status": "Lab de formation",
      "visual": "network",
      "featured": true,
      "link": null
    },
    {
      "slug": "ecommerce",
      "title": "E-commerce Full Stack",
      "category": "Full Stack",
      "summary": "Gestion des produits, stocks, utilisateurs et administration d'une boutique.",
      "body": "Projet de formation 2023–2024 : développement d'une application e-commerce avec Symfony, React et MySQL. Mise en œuvre des fonctionnalités métier, du stockage relationnel et de l'administration.",
      "tags": [
        "Symfony",
        "React",
        "MySQL",
        "REST"
      ],
      "status": "Projet de formation",
      "visual": "app",
      "featured": false,
      "link": null
    },
    {
      "slug": "digital-factory",
      "title": "API REST & application métier",
      "category": "Full Stack",
      "summary": "Application React / Spring Boot connectée à PostgreSQL.",
      "body": "Stage Digital Factory en 2024. Travail sur une application Full Stack structurée autour d'une architecture MVC, d'une API REST, d'une base PostgreSQL et de tests.",
      "tags": [
        "Spring Boot",
        "React",
        "PostgreSQL",
        "Git"
      ],
      "status": "Stage professionnel",
      "visual": "database",
      "featured": false,
      "link": null
    },
    {
      "slug": "cloud-ci-cd",
      "title": "Déploiement continu & supervision",
      "category": "DevOps",
      "summary": "Parcours de formation : conteneuriser, automatiser le déploiement et surveiller les services.",
      "body": "Projet certifiant en préparation dans le cadre de la formation DevOps 2026–2027. Objectifs : infrastructure as code, images Docker, orchestration Kubernetes, pipelines CI/CD, métriques, logs et alertes. Le périmètre et les résultats seront complétés pendant la formation.",
      "tags": [
        "Docker",
        "Kubernetes",
        "CI/CD",
        "SLI/SLO"
      ],
      "status": "En préparation",
      "visual": "cloud",
      "featured": false,
      "link": null
    }
  ]
};
