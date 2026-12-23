---
title: Deploiement et configuration
---

# Deploiement et configuration

---

## Déploiement Docker {#docker}

Dist est livré comme une image Docker unique qui inclut le binaire Go avec le frontend intégré. Aucun conteneur supplémentaire n'est nécessaire -- montez simplement des volumes pour les données persistantes.

### Démarrage rapide

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### Docker Compose

Créez un fichier `docker-compose.yml` :

```yaml
version: "3.8"

services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "127.0.0.1:8000:8000"
    environment:
      DIST_ADMIN_TOKEN: ${DIST_ADMIN_TOKEN}
      DIST_UPLOAD_TOKEN: ${DIST_UPLOAD_TOKEN}
      DIST_PRIMARY_DOMAIN: ${DIST_PRIMARY_DOMAIN:-http://localhost:8000}
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:8000/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s

volumes:
  dist-data:
  dist-uploads:
```

Créez un fichier `.env` à côté du fichier compose :

```bash
DIST_ADMIN_TOKEN=your-secure-admin-token
DIST_UPLOAD_TOKEN=your-secure-upload-token
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

Démarrez le service :

```bash
docker compose up -d
```

### Volumes

| Point de montage | Objectif | Sauvegarde requise |
|-----------------|---------|-------------------|
| `/data` | Base de données SQLite | Oui |
| `/app/uploads` | Fichiers binaires téléversés | Oui (sauf si S3 est utilisé) |
| `/app/config.json` | Fichier de configuration (optionnel) | Oui |

::: warning Persistance des données
Sans montage de volumes, toutes les données sont perdues quand le conteneur est recréé. Montez toujours `/data` et `/app/uploads` pour un usage en production.
:::

### Utiliser un fichier de configuration

Montez un fichier de configuration pour un contrôle total :

```yaml
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
      - ./config.json:/app/config.json:ro
```

### Vérification de santé

Dist expose un endpoint de santé à `/healthz` :

```bash
curl http://localhost:8000/healthz
# {"ok": true}
```

L'exemple Docker Compose ci-dessus inclut une configuration de vérification de santé. Pour les orchestrateurs comme Kubernetes ou Nomad, utilisez cet endpoint pour les sondes de liveness et readiness.

### Multi-architecture

L'image Docker de Dist prend en charge `linux/amd64` et `linux/arm64`. Docker tire automatiquement l'architecture correcte pour votre hôte.

Pour compiler des images multi-architecture vous-même :

```bash
./scripts/docker-build.sh
```

Cela utilise Docker Buildx pour créer des images pour les deux architectures.

### Exigences en ressources

Dist est léger :

| Ressource | Minimum | Recommandé |
|-----------|---------|------------|
| CPU | 1 cœur | 2 cœurs |
| RAM | 64 Mo | 256 Mo |
| Disque | 100 Mo (application) | Dépend des fichiers téléversés |

La base de données SQLite et le binaire Go ont une surcharge minimale. L'utilisation des ressources évolue principalement avec le stockage des téléversements et les connexions simultanées.

### Journaux

Affichez les journaux du conteneur :

```bash
docker logs -f dist
```

Dist enregistre sur stdout au format structuré, compatible avec les outils d'agrégation de journaux.

### Mise à jour

```bash
docker compose pull
docker compose up -d
```

::: tip Mises à jour sans temps d'arrêt
Dist démarre rapidement (< 1 seconde). Pour des mises à jour quasi sans temps d'arrêt, utilisez une vérification de santé de proxy inverse qui route automatiquement le trafic vers le nouveau conteneur une fois qu'il passe la vérification de santé.
:::

### Étapes suivantes

- [Déploiement en production](#production) -- Proxy inverse, TLS et sécurité
- [Référence de configuration](#configuration) -- Toutes les options de configuration
- [Dépannage](/fr/dist/troubleshooting/) -- Problèmes Docker courants

---

## Déploiement en production {#production}

Ce guide couvre tout ce qui est nécessaire pour exécuter Dist dans un environnement de production : proxy inverse avec TLS, configuration de jetons sécurisés, stratégie de sauvegarde et surveillance.

### Architecture

```mermaid
graph LR
    USER["Utilisateurs / Pipeline CI"]
    PROXY["Proxy inverse<br/>Nginx / Caddy<br/>Terminaison TLS"]
    DIST["Serveur Dist<br/>:8000"]
    DB["SQLite<br/>/data/dist.db"]
    STORAGE["Stockage de fichiers<br/>Local ou S3/R2"]

    USER -->|HTTPS :443| PROXY
    PROXY -->|HTTP :8000| DIST
    DIST --> DB
    DIST --> STORAGE
```

### Configuration du proxy inverse

#### Caddy (Recommandé)

Caddy obtient et renouvelle automatiquement les certificats TLS depuis Let's Encrypt :

```
dist.example.com {
    reverse_proxy localhost:8000
}
```

C'est tout. Caddy gère HTTPS, HTTP/2 et la gestion des certificats automatiquement.

#### Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name dist.example.com;

    ssl_certificate /etc/letsencrypt/live/dist.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/dist.example.com/privkey.pem;

    client_max_body_size 2G;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Téléversements de gros fichiers
        proxy_request_buffering off;
        proxy_read_timeout 600s;
    }
}

server {
    listen 80;
    server_name dist.example.com;
    return 301 https://$host$request_uri;
}
```

::: warning client_max_body_size
Définissez `client_max_body_size` suffisamment grand pour vos plus gros builds. Les fichiers IPA et APK peuvent peser des centaines de mégaoctets. L'exemple ci-dessus autorise jusqu'à 2 Go.
:::

#### Obtenir un certificat TLS

Avec Certbot et Nginx :

```bash
sudo certbot --nginx -d dist.example.com
```

Avec Certbot en mode autonome :

```bash
sudo certbot certonly --standalone -d dist.example.com
```

### Liste de contrôle de sécurité

#### 1. Changer les jetons par défaut

Générez des jetons aléatoires sécurisés :

```bash
# Générer un jeton aléatoire de 32 caractères
openssl rand -hex 16
```

Définissez-les via des variables d'environnement ou la configuration :

```bash
DIST_ADMIN_TOKEN=$(openssl rand -hex 16)
DIST_UPLOAD_TOKEN=$(openssl rand -hex 16)
```

#### 2. Lier à localhost

N'exposez Dist que via le proxy inverse :

```yaml
ports:
  - "127.0.0.1:8000:8000"  # Pas 0.0.0.0:8000
```

#### 3. Définir le domaine principal

Configurez le domaine public correct pour les manifestes iOS et les callbacks :

```bash
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

::: danger Manifestes iOS
Si `primary_domain` est incorrect, l'installation iOS OTA échouera. Le manifeste plist contient des URLs de téléchargement qu'iOS utilise pour récupérer le fichier IPA. Ces URLs doivent être accessibles depuis l'appareil de l'utilisateur.
:::

#### 4. Jetons de téléversement séparés

Émettez différents jetons de téléversement pour différents pipelines CI/CD ou membres d'équipe :

```json
{
  "auth": {
    "upload_tokens": [
      "token-for-ios-pipeline",
      "token-for-android-pipeline",
      "token-for-desktop-pipeline"
    ],
    "admin_tokens": [
      "admin-token-for-ops-team"
    ]
  }
}
```

Cela permet de révoquer des jetons individuels sans perturber les autres pipelines.

### Stratégie de sauvegarde

#### Quoi sauvegarder

| Composant | Chemin | Taille | Fréquence |
|-----------|--------|--------|-----------|
| Base de données SQLite | `/data/dist.db` | Petite (< 100 Mo typiquement) | Quotidienne |
| Fichiers téléversés | `/app/uploads/` | Peut être grande | Après chaque téléversement (ou utiliser S3) |
| Fichier de configuration | `config.json` | Minuscule | À chaque modification |

#### Sauvegarde SQLite

```bash
# Copier le fichier de base de données (sûr pendant que Dist fonctionne -- SQLite utilise le mode WAL)
cp /data/dist.db /backups/dist-$(date +%Y%m%d).db
```

#### Script de sauvegarde automatisé

```bash
#!/bin/bash
BACKUP_DIR="/backups/dist"
DATE=$(date +%Y%m%d-%H%M)

mkdir -p "$BACKUP_DIR"

# Base de données
cp /path/to/data/dist.db "$BACKUP_DIR/dist-$DATE.db"

# Téléversements (si stockage local)
tar czf "$BACKUP_DIR/uploads-$DATE.tar.gz" /path/to/uploads/

# Nettoyage des anciennes sauvegardes (garder 30 jours)
find "$BACKUP_DIR" -name "*.db" -mtime +30 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete
```

::: tip Stockage S3
Si vous utilisez le stockage compatible S3 (R2, AWS S3, MinIO), les fichiers téléversés sont déjà sur un backend de stockage redondant. Vous n'avez besoin de sauvegarder que la base de données SQLite.
:::

### Surveillance

#### Vérification de santé

Surveillez l'endpoint `/healthz` :

```bash
curl -sf http://localhost:8000/healthz || echo "Dist is down"
```

#### Avec la surveillance de disponibilité

Pointez votre service de surveillance de disponibilité (UptimeRobot, Hetrix, etc.) sur :

```
https://dist.example.com/healthz
```

Réponse attendue : `{"ok": true}` avec HTTP 200.

#### Surveillance des journaux

Dist enregistre sur stdout. Utilisez le pilote de journal de votre runtime de conteneur pour transférer les journaux vers votre système d'agrégation :

```yaml
services:
  dist:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### Docker Compose de production complet

```yaml
version: "3.8"

services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "127.0.0.1:8000:8000"
    environment:
      DIST_ADMIN_TOKEN: ${DIST_ADMIN_TOKEN}
      DIST_UPLOAD_TOKEN: ${DIST_UPLOAD_TOKEN}
      DIST_PRIMARY_DOMAIN: https://dist.example.com
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:8000/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
    deploy:
      resources:
        limits:
          memory: 512M

volumes:
  dist-data:
  dist-uploads:
```

### Étapes suivantes

- [Déploiement Docker](#docker) -- Bases Docker et configuration
- [Référence de configuration](#configuration) -- Tous les paramètres
- [Dépannage](/fr/dist/troubleshooting/) -- Problèmes courants en production

---

## Référence de configuration {#configuration}

Dist peut être configuré via un fichier `config.json`, des variables d'environnement, ou le panneau d'administration (pour les paramètres d'exécution comme le stockage et l'API Apple).

### Priorité de configuration

1. **Variables d'environnement** -- Priorité la plus haute, remplacent tout
2. **Fichier config.json** -- Chargé au démarrage
3. **Valeurs par défaut** -- Utilisées quand rien n'est spécifié

### Fichier de configuration

Créez un fichier `config.json` dans le répertoire de travail (ou montez-le dans Docker) :

```json
{
  "server": {
    "port": "8000",
    "primary_domain": "https://dist.example.com",
    "secondary_domains": [
      "https://cdn1.example.com",
      "https://cdn2.example.com"
    ],
    "organization": "Your Company Name",
    "bundle_id_prefix": "com.yourcompany.dist",
    "data_dir": "data",
    "db_path": "data/dist.db",
    "dev_proxy_front": "",
    "dev_proxy_admin": ""
  },
  "auth": {
    "upload_tokens": ["your-upload-token"],
    "admin_tokens": ["your-admin-token"]
  }
}
```

### Paramètres serveur

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `server.port` | string | `"8000"` | Port d'écoute HTTP |
| `server.primary_domain` | string | `"http://localhost:8000"` | URL publique utilisée dans les manifestes, callbacks et liens de téléchargement |
| `server.secondary_domains` | string[] | `[]` | Domaines supplémentaires (CDN, accès alternatif) |
| `server.organization` | string | `"Dist Distribution"` | Nom d'organisation affiché dans les profils de configuration mobile iOS |
| `server.bundle_id_prefix` | string | `""` | Préfixe de bundle ID pour les profils générés |
| `server.data_dir` | string | `"data"` | Répertoire pour la base de données SQLite |
| `server.db_path` | string | `"data/dist.db"` | Chemin explicite du fichier de base de données |
| `server.dev_proxy_front` | string | `""` | URL du serveur dev Vite pour la page publique (développement uniquement) |
| `server.dev_proxy_admin` | string | `""` | URL du serveur dev Vite pour le panneau d'administration (développement uniquement) |

::: warning Domaine principal
Le paramètre `primary_domain` est critique pour la distribution iOS OTA. Il doit être l'URL HTTPS que les utilisateurs finaux accèdent. Les fichiers manifeste iOS utilisent cette URL pour les liens de téléchargement, et les callbacks UDID redirigent vers ce domaine.
:::

### Authentification

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `auth.upload_tokens` | string[] | `["dev-upload-token"]` | Jetons pour l'API de téléversement |
| `auth.admin_tokens` | string[] | `["dev-admin-token"]` | Jetons pour l'API d'administration (inclut la permission de téléversement) |

::: danger Changer les jetons par défaut
Les jetons par défaut (`dev-upload-token` et `dev-admin-token`) sont uniquement pour le développement. Changez-les toujours avant de déployer en production.
:::

Plusieurs jetons sont pris en charge pour chaque portée, vous permettant d'émettre différents jetons pour différents pipelines CI/CD ou membres d'équipe et de les révoquer individuellement.

### Variables d'environnement

Remplacez n'importe quelle valeur de configuration avec des variables d'environnement :

| Variable | Équivalent config | Description |
|----------|-------------------|-------------|
| `DIST_PORT` | `server.port` | Port d'écoute HTTP |
| `DIST_DATA_DIR` | `server.data_dir` | Répertoire de base de données |
| `DIST_PRIMARY_DOMAIN` | `server.primary_domain` | URL de domaine public |
| `DIST_ADMIN_TOKEN` | `auth.admin_tokens[0]` | Jeton d'administration (remplace le premier jeton) |
| `DIST_UPLOAD_TOKEN` | `auth.upload_tokens[0]` | Jeton de téléversement (remplace le premier jeton) |

Exemple :

```bash
DIST_PORT=9000 \
DIST_PRIMARY_DOMAIN=https://dist.example.com \
DIST_ADMIN_TOKEN=secure-random-token \
./dist
```

### Configuration du stockage

#### Stockage local (par défaut)

Les fichiers sont stockés dans `uploads/{product_id}/{variant_id}/{release_id}/filename.ext` relatif au répertoire de travail. Aucune configuration supplémentaire nécessaire.

#### Stockage compatible S3

Configurez le stockage S3 dans le panneau d'administration sous **Paramètres > Stockage**, ou via l'API :

```bash
curl -X PUT http://localhost:8000/admin/api/settings \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "storage_type": "s3",
    "s3_endpoint": "https://account-id.r2.cloudflarestorage.com",
    "s3_bucket": "dist-uploads",
    "s3_access_key": "your-access-key",
    "s3_secret_key": "your-secret-key",
    "s3_public_url": "https://cdn.example.com"
  }'
```

Fournisseurs pris en charge :
- **Cloudflare R2** -- Pas de frais d'egress, compatible S3
- **AWS S3** -- S3 standard
- **MinIO** -- Stockage compatible S3 auto-hébergé
- Tout fournisseur compatible S3

::: tip Domaine de téléversement
Si votre domaine principal a des limites CDN sur la taille des fichiers, configurez `upload_domain` comme un domaine séparé qui contourne les restrictions CDN pour les téléversements de gros fichiers.
:::

### API Apple Developer

Configurez les identifiants de l'API Apple Developer pour l'enregistrement automatique des appareils. Définissez-les dans le panneau d'administration sous **Paramètres > API Apple Developer**, ou via l'API :

| Champ | Description |
|-------|-------------|
| `apple_key_id` | ID de clé API depuis App Store Connect |
| `apple_issuer_id` | ID émetteur (format UUID) |
| `apple_private_key` | Contenu de la clé privée au format PEM |
| `apple_team_id` | ID d'équipe Apple Developer |

Consultez [Distribution iOS](/fr/dist/distribution/#ios) pour les instructions de configuration.

### Base de données

Dist utilise SQLite via GORM. Le fichier de base de données est créé automatiquement au `db_path` configuré. Les migrations s'exécutent automatiquement au démarrage.

::: info Sauvegarde
Pour sauvegarder Dist, copiez le fichier de base de données SQLite et le répertoire `uploads/`. Pour le stockage S3, seul le fichier de base de données nécessite une sauvegarde locale.
:::

### Paramètres de développement

Pour le développement local avec rechargement à chaud :

```json
{
  "server": {
    "dev_proxy_front": "http://localhost:5173",
    "dev_proxy_admin": "http://localhost:5174"
  }
}
```

Lorsque `dev_proxy_front` ou `dev_proxy_admin` est défini, Dist proxifie les requêtes vers le serveur de développement Vite au lieu de servir le frontend intégré. Cela active le remplacement de module à chaud pendant le développement.

### Étapes suivantes

- [Déploiement Docker](#docker) -- Configuration Docker et volumes
- [Déploiement en production](#production) -- Proxy inverse et renforcement de la sécurité
- [Aperçu API](/fr/dist/api/) -- Détails d'authentification de l'API
