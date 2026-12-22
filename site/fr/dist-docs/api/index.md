---
title: Aperçu API
description: "Référence API REST Dist. Authentification par jeton, réponses JSON et endpoints pour téléverser des builds, gérer les produits et interroger les analyses."
---
# Aperçu API

Dist expose une API REST pour téléverser des builds, gérer les produits et interroger les analyses. Toutes les interactions programmatiques -- des téléversements CI/CD aux opérations du panneau d'administration -- passent par cette API.

## URL de base

Tous les endpoints API sont relatifs à l'URL de votre serveur Dist :

```
https://your-domain.com
```

## Authentification

Les endpoints protégés nécessitent un en-tête `X-Auth-Token`. Dist utilise deux portées de jetons :

| Portée | Peut faire | En-tête |
|--------|-----------|--------|
| `upload` | Téléverser des builds | `X-Auth-Token: YOUR_UPLOAD_TOKEN` |
| `admin` | Accès admin complet (inclut le téléversement) | `X-Auth-Token: YOUR_ADMIN_TOKEN` |

Les jetons sont configurés dans `config.json` ou via des variables d'environnement. Voir [Configuration](/fr/dist/deployment/#configuration).

::: warning
Les requêtes aux endpoints protégés sans jeton valide reçoivent une réponse `401 Unauthorized`.
:::

## Format de réponse

Toutes les réponses JSON suivent une structure unifiée :

**Succès :**

```json
{
  "ok": true,
  "data": { ... }
}
```

**Erreur :**

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

### Codes d'erreur

| Code | Statut HTTP | Description |
|------|-------------|-------------|
| `BAD_REQUEST` | 400 | Paramètres de requête invalides |
| `UNAUTHORIZED` | 401 | Jeton d'auth manquant ou invalide |
| `FORBIDDEN` | 403 | Le jeton manque de la portée requise |
| `NOT_FOUND` | 404 | Ressource non trouvée |
| `INTERNAL_ERROR` | 500 | Erreur serveur |

## Résumé des endpoints

### Endpoints publics (sans auth)

| Méthode | Chemin | Description |
|---------|--------|-------------|
| GET | `/products/:slug` | Page de téléchargement du produit (HTML) |
| GET | `/d/:releaseID` | Téléchargement direct de fichier |
| GET | `/ios/:releaseID/manifest.plist` | Manifeste iOS OTA |
| GET | `/udid/profile.mobileconfig?variant=:id` | Profil de liaison UDID |
| POST | `/udid/callback` | Callback UDID (depuis iOS) |
| GET | `/udid/status?variant=:id` | Statut de liaison UDID |
| GET | `/healthz` | Vérification de santé |

### Endpoints de téléversement (jeton de téléversement)

| Méthode | Chemin | Description |
|---------|--------|-------------|
| POST | `/upload` | Téléverser un fichier de build |

### Endpoints d'administration (jeton admin)

| Méthode | Chemin | Description |
|---------|--------|-------------|
| POST | `/admin/api/smart-upload` | Téléversement intelligent avec auto-détection |
| GET | `/admin/api/products` | Lister les produits |
| POST | `/admin/api/products` | Créer un produit |
| GET | `/admin/api/products/:id` | Obtenir un produit avec ses variantes |
| PUT | `/admin/api/products/:id` | Mettre à jour un produit |
| DELETE | `/admin/api/products/:id` | Supprimer un produit |
| POST | `/admin/api/products/:id/variants` | Créer une variante |
| PUT | `/admin/api/variants/:id` | Mettre à jour une variante |
| DELETE | `/admin/api/variants/:id` | Supprimer une variante |
| GET | `/admin/api/variants/:id/stats` | Statistiques de variante |
| DELETE | `/admin/api/releases/:id` | Supprimer une version |
| PUT | `/admin/api/apps/:id/publish` | Publier une application |
| PUT | `/admin/api/apps/:id/unpublish` | Dépublier une application |
| GET | `/admin/api/events` | Interroger les événements |
| GET | `/admin/api/ios_devices` | Lister les appareils iOS |
| POST | `/admin/api/devices/:id/register-apple` | Enregistrer un appareil avec Apple |
| POST | `/admin/api/devices/register-apple` | Enregistrement en lot des appareils |
| GET | `/admin/api/settings` | Obtenir les paramètres |
| PUT | `/admin/api/settings` | Mettre à jour les paramètres |
| GET | `/admin/api/upload-config` | Obtenir la configuration de téléversement |
| GET | `/admin/api/apple/status` | Statut de l'API Apple |
| GET | `/admin/api/apple/devices` | Appareils enregistrés chez Apple |

### Endpoints d'export (jeton admin)

| Méthode | Chemin | Description |
|---------|--------|-------------|
| GET | `/admin/exports/releases.csv` | Exporter les versions |
| GET | `/admin/exports/events.csv` | Exporter les événements |
| GET | `/admin/exports/ios_devices.csv` | Exporter les appareils iOS |

## Format d'ID

Tous les IDs de ressource utilisent un format préfixe + chaîne aléatoire :

| Préfixe | Ressource |
|---------|-----------|
| `prd_` | Produit |
| `var_` | Variante |
| `rel_` | Version |
| `app_` | Application (héritage) |

## Références détaillées

- [API de téléversement](#upload) -- Endpoint de téléversement avec référence des champs et exemples
- [API d'administration](#admin) -- Documentation complète des endpoints d'administration

---

## API de téléversement {#upload}

Dist fournit deux endpoints de téléversement : un téléversement standard pour les métadonnées explicites, et un téléversement intelligent qui détecte automatiquement les métadonnées du package téléversé.

### Téléversement standard

```
POST /upload
Content-Type: multipart/form-data
X-Auth-Token: <upload_token or admin_token>
```

#### Champs de la requête

| Champ | Requis | Type | Description |
|-------|--------|------|-------------|
| `variant_id` | Oui | string | ID de la variante cible (ex. `var_def456`) |
| `app_file` | Oui | fichier | Fichier binaire (IPA, APK, DMG, EXE, etc.) |
| `version` | Non | string | Chaîne de version (ex. "1.2.0") |
| `build` | Non | integer | Numéro de build (ex. 120) |
| `channel` | Non | string | Canal de distribution (ex. "internal", "beta") |
| `min_os` | Non | string | Version OS minimum (ex. "15.0") |
| `changelog` | Non | string | Texte des notes de version |

#### Exemple

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0" \
  -F "build=120" \
  -F "channel=beta" \
  -F "min_os=15.0" \
  -F "changelog=Bug fixes and performance improvements"
```

#### Réponse (201 Created)

```json
{
  "ok": true,
  "data": {
    "app": {
      "id": "app_xxx",
      "name": "MyApp",
      "platform": "ios",
      "bundle_id": "com.example.myapp"
    },
    "release": {
      "id": "rel_b1cqa",
      "version": "1.2.0",
      "build": 120
    },
    "urls": {
      "page": "https://dist.example.com/products/myapp",
      "download": "https://dist.example.com/d/rel_b1cqa",
      "ios_manifest": "https://dist.example.com/ios/rel_b1cqa/manifest.plist",
      "ios_install": "itms-services://?action=download-manifest&url=https://dist.example.com/ios/rel_b1cqa/manifest.plist"
    }
  }
}
```

L'objet `urls` fournit des liens prêts à l'emploi :
- `page` -- URL de la page de téléchargement du produit
- `download` -- URL de téléchargement binaire direct
- `ios_manifest` -- URL du plist de manifeste iOS (variantes iOS uniquement)
- `ios_install` -- URL d'installation `itms-services://` complète (variantes iOS uniquement)

### Téléversement intelligent

```
POST /admin/api/smart-upload
Content-Type: multipart/form-data
X-Auth-Token: <admin_token>
```

Le téléversement intelligent accepte les mêmes champs que le téléversement standard mais détecte automatiquement les métadonnées du package téléversé.

::: tip Ce qui est auto-détecté
Pour les **fichiers IPA** : bundle ID, version (CFBundleShortVersionString), numéro de build (CFBundleVersion), icône de l'application, version iOS minimum.

Pour les **fichiers APK** : nom de package, nom de version, code de version, icône de l'application, version SDK minimum.

Les formats bureau (DMG, EXE, DEB, etc.) ne prennent pas en charge la détection automatique. Fournissez version et build explicitement.
:::

#### Exemple

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

Les champs fournis explicitement remplacent les valeurs auto-détectées :

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0-rc1" \
  -F "changelog=Release candidate 1"
```

### Réponses d'erreur

#### ID de variante manquant (400)

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

#### Jeton invalide (401)

```json
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid or missing auth token"
  }
}
```

#### Variante non trouvée (404)

```json
{
  "ok": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "variant not found"
  }
}
```

### Exemples CI/CD

#### GitHub Actions

```yaml
- name: Upload iOS build to Dist
  run: |
    RESPONSE=$(curl -s -X POST ${{ secrets.DIST_URL }}/upload \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "variant_id=${{ secrets.DIST_IOS_VARIANT }}" \
      -F "app_file=@build/MyApp.ipa" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}")
    echo "Upload response: $RESPONSE"
    echo "Download URL: $(echo $RESPONSE | jq -r '.data.urls.page')"
```

#### GitLab CI

```yaml
upload:
  stage: deploy
  script:
    - |
      curl -X POST ${DIST_URL}/upload \
        -H "X-Auth-Token: ${DIST_UPLOAD_TOKEN}" \
        -F "variant_id=${DIST_VARIANT_ID}" \
        -F "app_file=@build/output/app-release.apk" \
        -F "version=${CI_COMMIT_TAG}" \
        -F "build=${CI_PIPELINE_IID}" \
        -F "channel=beta"
  only:
    - tags
```

#### Script Shell

```bash
#!/bin/bash
# upload.sh - Upload a build to Dist
DIST_URL="https://dist.example.com"
TOKEN="your-upload-token"
VARIANT="var_def456"
FILE="$1"
VERSION="$2"

if [ -z "$FILE" ] || [ -z "$VERSION" ]; then
  echo "Usage: ./upload.sh <file> <version>"
  exit 1
fi

curl -X POST "${DIST_URL}/upload" \
  -H "X-Auth-Token: ${TOKEN}" \
  -F "variant_id=${VARIANT}" \
  -F "app_file=@${FILE}" \
  -F "version=${VERSION}" \
  -F "build=$(date +%s)"
```

### Étapes suivantes

- [API d'administration](#admin) -- Référence complète des endpoints d'administration
- [Gestion des versions](/fr/dist/products/#releases) -- Gérer les versions téléversées
- [Aperçu de distribution](/fr/dist/distribution/) -- Comment les téléversements atteignent les utilisateurs finaux

---

## API d'administration {#admin}

Tous les endpoints d'administration nécessitent l'en-tête `X-Auth-Token` avec un jeton de portée admin. Les jetons admin ont un accès complet à toutes les opérations API y compris le téléversement.

### Produits

#### Lister les produits

```
GET /admin/api/products
```

Retourne tous les produits avec leurs informations de base.

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Créer un produit

```
POST /admin/api/products
Content-Type: application/json
```

| Champ | Requis | Description |
|-------|--------|-------------|
| `name` | Oui | Nom d'affichage du produit |
| `slug` | Oui | Identifiant URL (unique) |
| `description` | Non | Description du produit |

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "MyApp", "slug": "myapp", "description": "Cross-platform app"}'
```

#### Obtenir un produit

```
GET /admin/api/products/:productID
```

Retourne le produit avec toutes ses variantes.

#### Mettre à jour un produit

```
PUT /admin/api/products/:productID
Content-Type: application/json
```

#### Supprimer un produit

```
DELETE /admin/api/products/:productID
```

::: danger Suppression en cascade
La suppression d'un produit supprime définitivement toutes ses variantes, versions et fichiers téléversés.
:::

### Variantes

#### Créer une variante

```
POST /admin/api/products/:productID/variants
Content-Type: application/json
```

| Champ | Requis | Description |
|-------|--------|-------------|
| `platform` | Oui | `ios`, `android`, `macos`, `windows`, `linux` |
| `display_name` | Oui | Nom lisible par l'humain |
| `identifier` | Oui | Bundle ID ou nom de package |
| `arch` | Non | Architecture CPU |
| `installer_type` | Non | Type de fichier (`ipa`, `apk`, `dmg`, etc.) |
| `min_os` | Non | Version OS minimum |
| `sort_order` | Non | Ordre d'affichage (plus petit = en premier) |

#### Mettre à jour une variante

```
PUT /admin/api/variants/:variantID
Content-Type: application/json
```

#### Supprimer une variante

```
DELETE /admin/api/variants/:variantID
```

::: danger Suppression en cascade
La suppression d'une variante supprime définitivement toutes ses versions et fichiers téléversés.
:::

#### Statistiques de variante

```
GET /admin/api/variants/:variantID/stats
```

Retourne les compteurs de téléchargements et autres statistiques pour la variante.

### Versions

#### Supprimer une version

```
DELETE /admin/api/releases/:releaseID
```

Supprime la version et son fichier binaire téléversé.

### Publication

Contrôle si un produit/application est visible sur la page de téléchargement publique.

#### Publier

```
PUT /admin/api/apps/:appID/publish
```

#### Dépublier

```
PUT /admin/api/apps/:appID/unpublish
```

### Événements

#### Interroger les événements

```
GET /admin/api/events
```

Retourne les événements de visite, clic et téléchargement. Prend en charge les paramètres de requête pour le filtrage.

| Paramètre | Description |
|-----------|-------------|
| `type` | Type d'événement (`visit`, `click`, `download`) |
| `variant_id` | Filtrer par variante |
| `release_id` | Filtrer par version |

### Appareils iOS

#### Lister les appareils

```
GET /admin/api/ios_devices
```

Retourne tous les appareils iOS qui ont complété la liaison UDID.

#### Enregistrer un appareil avec Apple

```
POST /admin/api/devices/:deviceID/register-apple
```

Enregistre un seul appareil avec votre compte Apple Developer.

#### Enregistrement en lot des appareils

```
POST /admin/api/devices/register-apple
```

Enregistre tous les appareils non enregistrés avec Apple en une seule opération en lot.

### API Apple Developer

#### Vérifier le statut

```
GET /admin/api/apple/status
```

Retourne si les identifiants de l'API Apple Developer sont configurés et valides.

#### Lister les appareils Apple

```
GET /admin/api/apple/devices
```

Retourne les appareils enregistrés dans votre compte Apple Developer.

### Paramètres

#### Obtenir les paramètres

```
GET /admin/api/settings
```

Retourne les paramètres système actuels (domaines, organisation, type de stockage).

#### Mettre à jour les paramètres

```
PUT /admin/api/settings
Content-Type: application/json
```

Les champs modifiables incluent :
- `primary_domain` -- URL publique pour les manifestes et callbacks
- `secondary_domains` -- CDN ou domaines alternatifs
- `organization` -- Nom d'organisation dans les profils iOS
- `storage_type` -- `local` ou `s3`
- Configuration S3 (endpoint, bucket, clés, URL publique)
- Identifiants de l'API Apple Developer

#### Obtenir la configuration de téléversement

```
GET /admin/api/upload-config
```

Retourne la configuration de téléversement actuelle incluant le type de stockage et les limites.

### Exports

Exportez les données en fichiers CSV pour une analyse externe :

| Endpoint | Données |
|----------|---------|
| `GET /admin/exports/releases.csv` | Toutes les versions avec métadonnées |
| `GET /admin/exports/events.csv` | Tous les événements |
| `GET /admin/exports/ios_devices.csv` | Tous les appareils iOS |

```bash
# Exemple : exporter toutes les versions
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Étapes suivantes

- [API de téléversement](#upload) -- Référence de l'endpoint de téléversement
- [Configuration](/fr/dist/deployment/#configuration) -- Options de configuration du serveur
- [Déploiement en production](/fr/dist/deployment/#production) -- Sécuriser votre API d'administration
