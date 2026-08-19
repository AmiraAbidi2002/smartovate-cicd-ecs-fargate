# Rassed — Pipeline CI/CD complet avec AWS CodePipeline + Amazon ECS Fargate

Projet de stage — **Smartovate Ltd.**
Stagiaire : Amira Abidi

## Sommaire

- [Contexte du projet]
- [L'application de démonstration : Rassed]
- [Architecture globale]
- [Structure du dépôt]
- [Sprint 1 — Dépôt de code et registre de conteneurs]
- [Sprint 2 — Automatisation du build et des tests]
- [Sprint 3 — Infrastructure cible ECS Fargate]
- [Sprint 4 — Orchestration du pipeline et notifications]
- [Déploiement — guide rapide]
- [Gestion des coûts et arrêt des ressources]
- [Bugs anticipés et mesures préventives]
- [Choix techniques justifiés]

---

## Contexte du projet

Smartovate Ltd, entreprise spécialisée dans le conseil Cloud, souhaite automatiser le
déploiement de ses applications conteneurisées. L'objectif du stage est de concevoir et
mettre en œuvre un pipeline CI/CD entièrement automatisé sur AWS : récupération du code
source, build et tests, construction et stockage de l'image Docker, puis déploiement sur
un cluster Amazon ECS avec AWS Fargate, derrière un Application Load Balancer.

Le développement de l'application elle-même n'est pas l'objet évalué du stage — une
application de démonstration simple sert uniquement de support pour construire et
valider le pipeline.

**Planning** :
| Sprint | Période | Contenu |
|---|---|---|
| Sprint 1 | 1 – 14 Juillet 2026 | Dépôt de code, registre de conteneurs |
| Sprint 2 | 15 – 28 Juillet 2026 | Build automatisé, tests, image Docker |
| Sprint 3 | 29 Juillet – 11 Août 2026 | Infrastructure ECS Fargate + ALB + EFS |
| Sprint 4 | 12 – 25 Août 2026 | Pipeline CI/CD complet + notifications |

---

## L'application de démonstration : Rassed

**Rassed** est une plateforme simple de signalement et de coordination des coupures
d'eau et d'électricité en Tunisie. Elle permet de publier des signalements, chacun
automatiquement associé aux organismes nationaux concernés (STEG, SONEDE, hôpitaux,
Croissant-Rouge, Protection Civile, ONAS, municipalités...).

### Types de publications

| Type                                      | Destinataires                                      | Urgence  |
|-------------------------------------------|----------------------------------------------------|----------|
| Préavis de coupure                        | STEG, SONEDE                                       | Normale  |
| Réclamation (dépassement de durée)        | STEG, SONEDE                                       | Haute    |
| Entraide eau (citerne/puits)              | Municipalité                                       | Normale  |
| Fuite visible                             | SONEDE, ONAS                                       | Haute    |
| Urgence médicale (respirateur/dialyse)    | STEG, SAMU, hôpital, Croissant-Rouge               | Critique |
| Protection de projet (ne pas couper)      | STEG                                               | Haute    |
| Incendie de poteau/transformateur         | STEG, Protection Civile, pompiers, Croissant-Rouge | Critique |

Chaque publication suit un cycle de statut : **en attente → pris en charge → résolu**,
avec un calcul automatique de retard par rapport à une durée annoncée.

### Choix techniques de l'application

- **Node.js sans aucune dépendance externe** : uniquement les modules natifs `http`,`fs`, `path`, `url` — build rapide et fiable, aucun risque lié à des dépendances tierces.
- **Stockage JSON**, compatible avec un montage EFS partagé (écriture atomique via `writeFile` + `rename`, résilience automatique en cas de fichier vide ou corrompu).
- **Frontend HTML/CSS/JS simple**, sans framework.
- **11 tests unitaires** (module natif `assert`) couvrant la logique métier.

---

## Architecture globale

```
Développeur (VM Linux)
        │  git push
            ▼
AWS CodeCommit (dépôt Git, branches main/develop)
        │  declenchement automatique (EventBridge)
            ▼
AWS CodePipeline
        │
        ├──► AWS CodeBuild ──► npm test (11 tests) ──► docker build ──► Amazon ECR
        │
        └──► Amazon ECS (Fargate)
                    │
                    ├── 2 tâches (haute disponibilité)
                    ├── Application Load Balancer (routage HTTP, health check /health)
                    └── Amazon EFS (stockage partagé data.json entre les 2 tâches)
                              │
                                             ▼
                    Amazon SNS + EventBridge ──► Email (succès/échec du pipeline)
```

Toute l'infrastructure cible (ECS, ALB, EFS, CodePipeline, SNS) est décrite en
**Infrastructure as Code (Terraform)** — aucune configuration manuelle dans la console
AWS pour ces ressources.

---

## Structure du dépôt

```
smartovate-cicd-ecs-fargate/     (CodeCommit — application)
├── server.js                    Serveur HTTP natif
├── lib.js                       Logique métier (fonctions pures, testables)
├── stockage.js                  Lecture/écriture data.json, compatible EFS
├── test.js                      11 tests unitaires
├── package.json
├── Dockerfile
├── buildspec.yml                Pipeline de build CodeBuild
├── data.json                    Données initiales
└── public/
    ├── index.html
    ├── style.css
    └── script.js

smartovate-infra/                (Terraform — infrastructure)
├── provider.tf                  Provider AWS + variables globales
├── data.tf                      Ressources existantes (VPC, subnets, ECR)
├── security_groups.tf           Pare-feux (ALB / ECS / EFS)
├── alb.tf                       Load Balancer, Target Group, Listener
├── efs.tf                       Système de fichiers partagé
├── iam.tf                       Rôles IAM (exécution, tâche, logs)
├── ecs.tf                       Cluster, Task Definition, Service
├── pipeline.tf                  CodePipeline, S3, EventBridge (déclenchement)
├── sns.tf                       Notifications email
└── outputs.tf                   URL de l'application, identifiants des ressources
```

---

## Sprint 1 — Dépôt de code et registre de conteneurs

### US 1.1 — Création du dépôt de code source
- Dépôt **AWS CodeCommit** `smartovate-cicd-ecs-fargate` (choisi plutôt que GitHub :intégration native avec IAM, pas de connexion externe à configurer).
- Branches `main` et `develop` initialisées.
- Accès configurés via IAM (policy `SmartovateCodeCommitAccess` + groupe `equipe-devops-smartovate`).
- Application de démonstration poussée sur le dépôt.

### US 1.2 — Mise en place du registre de conteneurs (ECR)
- Repository ECR privé `smartovate-demo-app`.
- Chiffrement AES-256, tag mutability : Mutable.
- Scan des images à la poussée activé.
- Politique de cycle de vie : conservation des 10 images les plus récentes.

---

## Sprint 2 — Automatisation du build et des tests

### US 2.1 — Configuration du processus de build (CodeBuild)
- Projet CodeBuild `smartovate-build`, lié au dépôt CodeCommit (branche `main`).
- Environnement : Amazon Linux, calcul EC2, mode conteneur, **flag Privileged activé** (obligatoire pour `docker build`).
- `buildspec.yml` avec 4 phases : install, pre_build (auth ECR + tests), build (construction image), post_build (push vers ECR).
- 11/11 tests unitaires exécutés avec succès à chaque build.

### US 2.2 — Poussée de l'image Docker vers ECR
- Authentification ECR via `aws ecr get-login-password | docker login`.
- Image taguée avec le SHA court du commit (`CODEBUILD_RESOLVED_SOURCE_VERSION`).
- Rôle IAM `smartovate-codebuild-role` avec la policy `AmazonEC2ContainerRegistryPowerUser`.

---

## Sprint 3 — Infrastructure cible ECS Fargate

### US 3.1 — Cluster ECS et ALB via IaC
- Cluster ECS vide `smartovate-cluster`.
- ALB public `smartovate-alb`, Target Group (type `ip`, health check sur `/health`), Listener HTTP port 80.
- Security Groups en chaîne : Internet → ALB (port 80) → tâches ECS (port 3000) → EFS(port 2049), chacun n'autorisant que la source précédente (moindre privilège).

### US 3.2 — Service ECS Fargate
- Task Definition : 0.25 vCPU / 512 Mo, référence l'image ECR.
- **Volume EFS monté sur `/mnt/efs/data`** — stockage partagé entre les 2 tâches (justification technique ci-dessous).
- Service ECS : 2 tâches actives en permanence, associées au Target Group de l'ALB.
- `health_check_grace_period_seconds = 90` (prévention Bug 1).

---

## Sprint 4 — Orchestration du pipeline et notifications

### US 4.1 — Pipeline CI/CD (CodePipeline)
- Pipeline `smartovate-pipeline`, 3 étapes : Source (CodeCommit) → Build (CodeBuild) → Deploy (ECS).
- Bucket S3 dédié au transfert des artefacts (expiration automatique à 7 jours).
- `buildspec.yml` complété pour générer `imagedefinitions.json` (requis par l'étape Deploy).
- Déclenchement automatique via règle **EventBridge** (pas de polling) — prévention du Bug 3.

### US 4.2 — Notifications d'état du pipeline
- Topic SNS `smartovate-pipeline-notifications`, abonnement email confirmé.
- Règle EventBridge capturant les états `SUCCEEDED` et `FAILED` du pipeline.

---

## Déploiement — guide rapide

```bash
# 1. Application : pousser le code
cd smartovate-cicd-ecs-fargate
git add .
git commit -m "..."
git push origin main

# 2. Infrastructure : initialiser Terraform (une seule fois)
cd ../smartovate-infra
terraform init
terraform validate

# 3. Déployer
terraform plan  -var="image_tag=<SHA_COMMIT>" -var="email_notification=<EMAIL>"
terraform apply -var="image_tag=<SHA_COMMIT>" -var="email_notification=<EMAIL>"

# 4. Récupérer l'URL de l'application
terraform output alb_dns_name
```

Après le premier déploiement, un simple `git push origin main` suffit : le pipeline se déclenche automatiquement (Source → Build → Deploy) sans action manuelle.

---

## Gestion des coûts et arrêt des ressources

| Ressource                      | Coût mensuel estimé | Mode de facturation         | Action pour coût nul                               |
|--------------------------------|---------------------|-----------------------------|----------------------------------------------------|
| Application Load Balancer      | ~19,57 $            | À l'heure, même sans trafic |Suppression (`terraform destroy target=aws_lb.main`)| 
| ECS Fargate (2 tâches)         | ~4,54 $             | À la seconde d'exécution    |  `desired_count = 0`                               |
| Amazon EFS                     | < 0,01 $            | Au Go stocké                | Aucune (négligeable)                               |
| CodeBuild                      | ~0,80 $             | À la minute de build        | Aucune (0 build = 0 $)                             |
| CodePipeline                   | ~1,00 $             | Par pipeline actif/mois     | Aucune (quasi nul)                                 |
| CloudWatch Logs                | ~0,53 $             | Ingestion + stockage        | Rétention 7 jours                                  |
| Amazon ECR                     | ~0,20 $             | Au volume stocké            | Lifecycle policy                                   |
| Amazon S3 (artefacts pipeline) | ~0,12 $             | Au volume stocké            | Expiration à 7 jours                               |
| SNS + EventBridge              | ~0,10 $             | Au volume d'événements      | Aucune (quasi nul)                                 |

**Pause courte (fin de session)** :
```bash
aws ecs update-service --cluster smartovate-cluster --service smartovate-rassed-service --desired-count 0
```

**Arrêt complet (coût réellement nul)** :
```bash
terraform destroy -var="image_tag=<SHA_COMMIT>" -var="email_notification=<EMAIL>"
```

**Reconstruction** (quelques minutes, aucune configuration perdue) :
```bash
terraform apply -var="image_tag=<SHA_COMMIT>" -var="email_notification=<EMAIL>"
```

CodeCommit, ECR et CodeBuild ne sont pas gérés par ce Terraform (créés manuellement aux
Sprints 1-2) et restent actifs en permanence — coût cumulé négligeable (~2 $/mois).

---

## Bugs anticipés et mesures préventives

### Bug 1 — Échec de déploiement (Health Check)
**Cause possible** : démarrage trop lent de l'application, ou chemin de health check
invalide.
**Prévention** : health check du Target Group sur `/health` (testée dès le Sprint 2),
`health_check_grace_period_seconds = 90` dans le Service ECS.

### Bug 2 — Erreur d'authentification ECR
**Cause possible** : rôle IAM CodeBuild sans permission ECR, ou mauvaise syntaxe de
login.
**Prévention** : policy `AmazonEC2ContainerRegistryPowerUser` attachée dès la création
du rôle, syntaxe moderne (`aws ecr get-login-password | docker login`).

### Bug 3 — Pipeline non déclenché automatiquement
**Cause possible** : absence de mécanisme de détection des push sur le dépôt.
**Prévention** : `PollForSourceChanges = false` + règle EventBridge dédiée
(`smartovate-codecommit-push-trigger`) déclenchant `codepipeline:StartPipelineExecution`
en quelques secondes après un push.

---

## Choix techniques justifiés

### Pourquoi CodeCommit plutôt que GitHub
CodeCommit s'intègre nativement avec IAM (le critère d'acceptation US 1.1 demande des
accès "configurés via IAM"), sans nécessiter de connexion externe (AWS CodeStar
Connections).

### Pourquoi une application sans base de données (pas de RDS)
Une base de données relationnelle (Amazon RDS) a été écartée sur demande de
l'encadrant, pour des raisons de coût (~15 $/mois de frais fixe).

### Pourquoi Amazon EFS plutôt qu'un volume Docker local
Un volume monté localement (bind mount) n'existe que sur la machine physique qui
exécute un conteneur donné. ECS Fargate ne garantit pas que les 2 tâches (exigées par
la US 3.2 pour la haute disponibilité) s'exécutent sur le même hôte, ni même dans la
même zone de disponibilité — un stockage local ne peut donc techniquement pas être
partagé entre elles. Amazon EFS résout ce problème en étant un système de fichiers
réseau (NFS) accessible simultanément par plusieurs tâches. Ce n'est pas une base de
données : simplement un disque partagé, monté nativement par Fargate via
`efsVolumeConfiguration`. Coût négligeable (< 0,01 $/mois pour ce volume de données).

### Pourquoi un bucket S3 pour le pipeline
Contrairement à RDS (choix optionnel), le bucket S3 est une **exigence technique
incontournable** d'AWS CodePipeline pour transférer les artefacts entre les étapes
Source, Build et Deploy — pas un choix d'architecture. Son coût est négligeable
(~0,12 $/mois) et limité par une règle d'expiration automatique à 7 jours.

### Pourquoi détruire l'infrastructure entre les sessions
L'ALB représente à lui seul ~73 % du coût mensuel du scénario de développement. Grâce à
l'approche Infrastructure as Code, l'ensemble de l'infrastructure (ALB, ECS, EFS) peut
être détruit après chaque session de travail et reconstruit en quelques minutes avant la
suivante, sans perte de configuration — ramenant la facturation à 0 $ en dehors des
périodes de test actives.
