---
title: Installation
description: "Installer Dist avec Docker, Docker Compose, ou compiler depuis les sources avec Go et Node.js."
---
# Installation

Dist prend en charge deux méthodes d'installation : Docker (recommandé) et la compilation depuis les sources.

::: tip Recommandé
**Docker** est le moyen le plus rapide de démarrer. Une seule commande vous donne une instance Dist entièrement fonctionnelle sans outils de compilation nécessaires.
:::

## Prérequis

| Prérequis | Minimum | Notes |
|-----------|---------|-------|
| Docker | 20.10+ | Ou Podman 3.0+ |
| Go (compilation depuis les sources uniquement) | 1.25+ | Non nécessaire pour Docker |
| Node.js (compilation depuis les sources uniquement) | 20+ | Pour compiler le frontend |
| Espace disque | 100 Mo | Plus le stockage pour les builds téléversés |

## Méthode 1 : Docker (Recommandé)

Télécharger et exécuter l'image officielle :

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  ghcr.io/sylvode/dist:latest
```

Visitez `http://localhost:8000/admin` et connectez-vous avec le jeton par défaut `dev-admin-token`.

::: warning Sécurité
Les jetons par défaut sont uniquement pour le développement. Consultez [Déploiement en production](/fr/dist/deployment/#production) pour configurer des jetons sécurisés avant d'exposer Dist sur Internet.
:::

### Avec stockage persistant

Montez des volumes pour la base de données et les fichiers téléversés :

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### Avec configuration personnalisée

Montez un fichier `config.json` pour un contrôle total sur tous les paramètres :

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  -v ./config.json:/app/config.json:ro \
  ghcr.io/sylvode/dist:latest
```

Consultez la [Référence de configuration](/fr/dist/deployment/#configuration) pour toutes les options disponibles.

### Variables d'environnement

Remplacez les valeurs de configuration sans fichier de configuration :

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  -e DIST_ADMIN_TOKEN=your-secret-admin-token \
  -e DIST_UPLOAD_TOKEN=your-secret-upload-token \
  -e DIST_PRIMARY_DOMAIN=https://dist.example.com \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

| Variable | Description | Défaut |
|----------|-------------|--------|
| `DIST_PORT` | Port HTTP | `8000` |
| `DIST_DATA_DIR` | Répertoire de base de données | `data` |
| `DIST_PRIMARY_DOMAIN` | URL de domaine public | `http://localhost:8000` |
| `DIST_ADMIN_TOKEN` | Jeton d'administration | `dev-admin-token` |
| `DIST_UPLOAD_TOKEN` | Jeton de téléversement | `dev-upload-token` |

## Méthode 2 : Docker Compose

Créez un fichier `docker-compose.yml` :

```yaml
version: "3.8"
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "8000:8000"
    environment:
      DIST_ADMIN_TOKEN: your-secret-admin-token
      DIST_UPLOAD_TOKEN: your-secret-upload-token
      DIST_PRIMARY_DOMAIN: https://dist.example.com
    volumes:
      - ./data:/data
      - ./uploads:/app/uploads
```

Démarrez le service :

```bash
docker compose up -d
```

## Méthode 3 : Compiler depuis les sources

Clonez le dépôt :

```bash
git clone https://github.com/sylvode/dist.git
cd dist
```

### Avec Make

Le Makefile automatise la compilation complète :

```bash
make build   # compile le frontend + backend
make run     # démarre le serveur
```

### Compilation manuelle

Compilez d'abord les applications frontend, puis le backend Go :

```bash
# Compiler la page de téléchargement publique
cd web/front && npm ci && npm run build && cd ../..

# Compiler le panneau d'administration
cd web/admin && npm ci && npm run build && cd ../..

# Compiler le binaire Go
go build -o dist ./cmd/server
```

Le frontend est compilé dans `internal/web/dist/` et intégré dans le binaire Go via `go:embed`. Le binaire `dist` résultant est entièrement autonome.

### Exécuter le binaire

```bash
./dist
```

Dist démarre sur le port 8000 par défaut. La base de données SQLite est créée automatiquement dans le répertoire `data/`.

## Vérifier l'installation

Ouvrez votre navigateur à `http://localhost:8000/admin` et connectez-vous avec le jeton d'administration. Vous devriez voir le tableau de bord d'administration.

Vérifiez l'endpoint de santé :

```bash
curl http://localhost:8000/healthz
```

Réponse attendue :

```json
{"ok": true}
```

## Étapes suivantes

- [Démarrage rapide](#quickstart) -- Téléversez votre premier build en 5 minutes
- [Référence de configuration](/fr/dist/deployment/#configuration) -- Toutes les options de configuration
- [Déploiement Docker](/fr/dist/deployment/#docker) -- Docker Compose et builds multi-architecture

---

## Démarrage rapide {#quickstart}

Ce guide vous accompagne dans le démarrage de Dist, la création d'un produit, le téléversement d'un build et le partage de la page de téléchargement -- le tout en moins de 5 minutes.

### Étape 1 : Démarrer Dist

```bash
docker run -d --name dist -p 8000:8000 ghcr.io/sylvode/dist:latest
```

Ouvrez `http://localhost:8000/admin` dans votre navigateur. Connectez-vous avec le jeton d'administration par défaut : `dev-admin-token`.

### Étape 2 : Créer un produit

1. Dans le panneau d'administration, cliquez sur **Produits** dans la barre latérale.
2. Cliquez sur **Créer un produit**.
3. Remplissez les détails du produit :
   - **Nom** : Le nom de votre application (ex. "MonApp")
   - **Slug** : Identifiant convivial pour l'URL (ex. "monapp") -- c'est l'URL de la page de téléchargement
   - **Description** : Brève description de votre application
4. Cliquez sur **Enregistrer**.

### Étape 3 : Ajouter une variante

Une variante représente une cible de build spécifique à une plateforme. Chaque produit peut avoir plusieurs variantes (iOS, Android, macOS, etc.).

1. Ouvrez le produit que vous venez de créer.
2. Cliquez sur **Ajouter une variante**.
3. Configurez la variante :
   - **Plateforme** : Sélectionnez la plateforme cible (ex. "ios")
   - **Nom d'affichage** : Nom lisible par l'humain (ex. "iOS App Store")
   - **Identifiant** : Bundle ID ou nom de package (ex. "com.example.myapp")
   - **Architecture** : Architecture CPU (ex. "arm64")
   - **Type d'installateur** : Type de fichier (ex. "ipa", "apk", "dmg")
4. Cliquez sur **Enregistrer**.

### Étape 4 : Téléverser un build

#### Via le panneau d'administration

1. Naviguez vers la variante que vous avez créée.
2. Cliquez sur **Téléverser une version**.
3. Sélectionnez votre fichier de build (IPA, APK, DMG, etc.).
4. Remplissez la version et le journal des modifications (optionnel -- Dist détecte automatiquement depuis les métadonnées IPA/APK).
5. Cliquez sur **Téléverser**.

#### Via API (CI/CD)

Téléversez directement depuis votre pipeline de build :

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: dev-upload-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.0.0" \
  -F "changelog=Initial release"
```

::: tip Téléversement intelligent
Utilisez l'endpoint de téléversement intelligent pour la détection automatique des métadonnées :
```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: dev-admin-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa"
```
Cela extrait automatiquement le bundle ID, la version, le numéro de build et l'icône du package téléversé.
:::

### Étape 5 : Partager la page de téléchargement

Votre application est maintenant disponible à :

```
http://localhost:8000/products/monapp
```

Cette page propose :

- **Détection de plateforme** -- Affiche automatiquement le bon bouton de téléchargement selon l'appareil du visiteur.
- **Code QR** -- Scannez pour ouvrir la page de téléchargement sur un appareil mobile.
- **Journaux de modifications par version** -- Chaque version affiche sa version et son journal des modifications.
- **Installation iOS OTA** -- Les builds iOS utilisent `itms-services://` pour l'installation directe (nécessite HTTPS en production).

Partagez cette URL ou le code QR avec vos testeurs et parties prenantes.

### Quelle est la prochaine étape ?

| Objectif | Guide |
|----------|-------|
| Configurer la distribution iOS ad-hoc avec liaison UDID | [Distribution iOS](/fr/dist/distribution/#ios) |
| Configurer S3/R2 pour un stockage de fichiers évolutif | [Configuration](/fr/dist/deployment/#configuration) |
| Automatiser les téléversements depuis CI/CD | [API de téléversement](/fr/dist/api/#upload) |
| Déployer derrière Nginx avec HTTPS | [Déploiement en production](/fr/dist/deployment/#production) |
| Ajouter des variantes Android, macOS et Windows | [Variantes de plateforme](/fr/dist/products/#variants) |
