---
title: Gestion des produits
description: "Créer et gérer des produits multi-plateformes dans Dist. Les produits sont l'entité de niveau supérieur qui regroupe les variantes de plateforme et les versions sous une seule page de téléchargement."
---
# Gestion des produits

Les produits sont l'unité organisationnelle de niveau supérieur dans Dist. Chaque produit représente une seule application et peut contenir plusieurs variantes de plateforme (iOS, Android, macOS, Windows, Linux). Un produit a sa propre page de téléchargement publique, son icône et son URL slug.

## Concepts

```mermaid
graph TD
    PRODUCT["Produit<br/>nom · slug · icône · description"]
    VAR1["Variante : iOS<br/>com.example.app · ipa · arm64"]
    VAR2["Variante : Android<br/>com.example.app · apk"]
    VAR3["Variante : macOS<br/>dmg · arm64"]
    REL1["Version v1.0.0"]
    REL2["Version v1.1.0"]
    REL3["Version v1.0.0"]

    PRODUCT --> VAR1
    PRODUCT --> VAR2
    PRODUCT --> VAR3
    VAR1 --> REL1
    VAR1 --> REL2
    VAR2 --> REL3
```

- **Produit** : L'application logique. A un slug unique qui devient l'URL de la page de téléchargement (`/products/:slug`).
- **Variante** : Une cible de build spécifique à une plateforme sous un produit. Voir [Variantes de plateforme](#variants).
- **Version** : Un build spécifique téléversé sous une variante. Voir [Gestion des versions](#releases).

## Créer un produit

### Via le panneau d'administration

1. Naviguez vers **Produits** dans la barre latérale.
2. Cliquez sur **Créer un produit**.
3. Remplissez les champs :

| Champ | Requis | Description |
|-------|--------|-------------|
| Nom | Oui | Nom d'affichage (ex. "MonApp") |
| Slug | Oui | Identifiant URL (ex. "monapp"). Doit être unique. |
| Description | Non | Brève description de l'application affichée sur la page de téléchargement |
| Icône | Non | Icône de l'application (téléversée en tant que fichier image) |

4. Cliquez sur **Enregistrer**.

### Via API

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp",
    "slug": "myapp",
    "description": "A cross-platform mobile app"
  }'
```

## Lister les produits

### Via le panneau d'administration

La page **Produits** dans le panneau d'administration affiche tous les produits avec leur nombre de variantes et le total des téléchargements.

### Via API

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

Réponse :

```json
{
  "ok": true,
  "data": [
    {
      "id": "prd_abc123",
      "name": "MyApp",
      "slug": "myapp",
      "description": "A cross-platform mobile app",
      "published": true,
      "created_at": "2025-01-15T10:30:00Z"
    }
  ]
}
```

## Mettre à jour un produit

```bash
curl -X PUT http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp Pro",
    "description": "Updated description"
  }'
```

## Supprimer un produit

::: danger Suppression en cascade
La suppression d'un produit supprime définitivement toutes ses variantes, versions et fichiers téléversés.
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## Publier et dépublier

Les produits peuvent être publiés ou dépubliés. Les produits dépubliés retournent un 404 sur leur page de téléchargement publique.

```bash
# Dépublier
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/unpublish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"

# Publier
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/publish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## Page de téléchargement publique

Chaque produit publié a une page de téléchargement publique à :

```
https://your-domain.com/products/:slug
```

La page propose :
- Icône, nom et description de l'application
- Boutons de téléchargement spécifiques à la plateforme (détectés automatiquement selon l'appareil du visiteur)
- Code QR pour la numérisation mobile
- Historique des versions avec numéros de version et journaux des modifications
- Liens `itms-services://` iOS pour l'installation OTA

## Format d'ID

Les IDs de produit utilisent le préfixe `prd_` suivi d'une chaîne aléatoire (ex. `prd_abc123`). Les IDs sont générés automatiquement et ne peuvent pas être modifiés.

## Étapes suivantes

- [Variantes de plateforme](#variants) -- Ajouter des variantes iOS, Android et bureau à votre produit
- [Gestion des versions](#releases) -- Téléverser et gérer les builds
- [Aperçu de distribution](/fr/dist/distribution/) -- Comment les utilisateurs finaux installent vos applications

---

## Variantes de plateforme {#variants}

Une variante représente une cible de build spécifique à une plateforme sous un produit. Chaque variante a sa propre plateforme, son identifiant (bundle ID ou nom de package), son architecture et son type d'installateur. Les versions sont téléversées vers des variantes spécifiques.

### Plateformes prises en charge

| Plateforme | Exemple d'identifiant | Type d'installateur | Architecture |
|------------|-----------------------|---------------------|--------------|
| `ios` | `com.example.myapp` | `ipa` | `arm64` |
| `android` | `com.example.myapp` | `apk` | `universal`, `arm64-v8a`, `armeabi-v7a` |
| `macos` | `com.example.myapp` | `dmg`, `pkg`, `zip` | `arm64`, `x86_64`, `universal` |
| `windows` | `com.example.myapp` | `exe`, `msi`, `zip` | `x64`, `arm64` |
| `linux` | `com.example.myapp` | `deb`, `rpm`, `appimage`, `tar.gz` | `x86_64`, `aarch64` |

### Créer une variante

#### Via le panneau d'administration

1. Ouvrez le produit auquel vous souhaitez ajouter une variante.
2. Cliquez sur **Ajouter une variante**.
3. Remplissez les champs :

| Champ | Requis | Description |
|-------|--------|-------------|
| Plateforme | Oui | Plateforme cible (`ios`, `android`, `macos`, `windows`, `linux`) |
| Nom d'affichage | Oui | Nom lisible par l'humain (ex. "iOS", "Android ARM64") |
| Identifiant | Oui | Bundle ID ou nom de package |
| Architecture | Non | Architecture CPU |
| Type d'installateur | Non | Type de fichier (`ipa`, `apk`, `dmg`, etc.) |
| OS minimum | Non | Exigence de version OS minimum |
| Ordre de tri | Non | Ordre d'affichage sur la page de téléchargement (plus petit = en premier) |

4. Cliquez sur **Enregistrer**.

#### Via API

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "ios",
    "display_name": "iOS",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "ipa",
    "min_os": "15.0"
  }'
```

Réponse :

```json
{
  "ok": true,
  "data": {
    "id": "var_def456",
    "product_id": "prd_abc123",
    "platform": "ios",
    "display_name": "iOS",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "ipa",
    "min_os": "15.0",
    "published": true,
    "sort_order": 0
  }
}
```

### Configuration typique d'un produit

Un produit multi-plateforme typique pourrait avoir ces variantes :

```
MyApp (Produit)
├── iOS (com.example.myapp, ipa, arm64)
├── Android (com.example.myapp, apk, universal)
├── macOS Apple Silicon (com.example.myapp, dmg, arm64)
├── macOS Intel (com.example.myapp, dmg, x86_64)
├── Windows (com.example.myapp, exe, x64)
└── Linux (com.example.myapp, appimage, x86_64)
```

::: tip Architecture unique vs. multiples
Pour les plateformes qui prennent en charge les binaires universels (comme Android ou macOS), vous pouvez créer une seule variante avec l'architecture `universal`. Pour les plateformes où vous distribuez des binaires séparés par architecture, créez une variante par architecture.
:::

### Mettre à jour une variante

```bash
curl -X PUT http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "display_name": "iOS (Ad-Hoc)",
    "min_os": "16.0"
  }'
```

### Supprimer une variante

::: danger Suppression en cascade
La suppression d'une variante supprime définitivement toutes ses versions et fichiers téléversés.
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Statistiques de variante

Obtenez les statistiques de téléchargement pour une variante spécifique :

```bash
curl http://localhost:8000/admin/api/variants/var_def456/stats \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Format d'ID

Les IDs de variante utilisent le préfixe `var_` suivi d'une chaîne aléatoire (ex. `var_def456`).

### Étapes suivantes

- [Gestion des versions](#releases) -- Téléverser des builds vers vos variantes
- [Distribution iOS](/fr/dist/distribution/#ios) -- Configuration de variante spécifique à iOS pour OTA et liaison UDID
- [Distribution bureau](/fr/dist/distribution/#desktop) -- Considérations de distribution macOS, Windows et Linux

---

## Gestion des versions {#releases}

Une version représente un build spécifique téléversé sous une variante. Chaque version a une chaîne de version, un numéro de build, un journal des modifications et le fichier binaire lui-même. Les versions sont affichées sur la page de téléchargement du produit dans l'ordre chronologique inverse.

### Champs d'une version

| Champ | Type | Description |
|-------|------|-------------|
| `id` | string | ID auto-généré (ex. `rel_b1cqa`) |
| `variant_id` | string | ID de la variante parente |
| `version` | string | Chaîne de version (ex. "1.2.0") |
| `build` | integer | Numéro de build (ex. 120) |
| `changelog` | text | Notes de version (affichées sur la page de téléchargement) |
| `min_os` | string | Version OS minimum |
| `channel` | string | Canal de distribution (ex. "internal", "beta", "production") |
| `size_bytes` | integer | Taille du fichier en octets |
| `sha256` | string | Hash SHA-256 du fichier téléversé |
| `download_count` | integer | Nombre de fois que cette version a été téléchargée |
| `file_name` | string | Nom de fichier original |
| `file_ext` | string | Extension de fichier (ex. "ipa", "apk") |
| `created_at` | datetime | Horodatage de téléversement |

### Téléverser une version

#### Téléversement standard

Téléversez un fichier de build vers une variante spécifique :

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0" \
  -F "build=120" \
  -F "channel=beta" \
  -F "changelog=Bug fixes and performance improvements"
```

Réponse :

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
      "ios_install": "itms-services://..."
    }
  }
}
```

#### Téléversement intelligent

L'endpoint de téléversement intelligent détecte automatiquement les métadonnées du package téléversé :

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

::: tip Détection automatique
Le téléversement intelligent extrait les éléments suivants depuis les fichiers IPA et APK :
- **Bundle ID / Nom de package**
- **Chaîne de version** (CFBundleShortVersionString / versionName)
- **Numéro de build** (CFBundleVersion / versionCode)
- **Icône de l'application** (extraite et stockée comme icône du produit)
- **Version OS minimum**

Vous pouvez toujours remplacer n'importe quel champ auto-détecté en le fournissant explicitement dans la requête de téléversement.
:::

#### Champs de téléversement

| Champ | Requis | Description |
|-------|--------|-------------|
| `variant_id` | Oui | ID de la variante cible |
| `app_file` | Oui | Le fichier binaire (IPA, APK, DMG, etc.) |
| `version` | Non | Chaîne de version (auto-détectée pour IPA/APK) |
| `build` | Non | Numéro de build (auto-détecté pour IPA/APK) |
| `channel` | Non | Canal de distribution |
| `min_os` | Non | Version OS minimum |
| `changelog` | Non | Notes de version |

### Stockage des fichiers

Les fichiers téléversés sont stockés à :

```
uploads/{product_id}/{variant_id}/{release_id}/filename.ext
```

Chaque version a également un snapshot `meta.json` (stockage local uniquement) à des fins de récupération.

::: info Stockage S3
Lorsque le stockage compatible S3 est configuré, les fichiers sont téléversés vers le bucket configuré. La structure du chemin de stockage reste la même. Consultez [Configuration](/fr/dist/deployment/#configuration) pour la configuration S3.
:::

### URLs de téléchargement

Chaque version fournit plusieurs URLs :

| URL | Description |
|-----|-------------|
| `/d/:releaseID` | Téléchargement binaire direct (prend en charge les requêtes HTTP Range) |
| `/ios/:releaseID/manifest.plist` | Manifeste iOS OTA (pour les liens `itms-services://`) |
| `/products/:slug` | Page de téléchargement du produit |
| `/products/:slug?r=:releaseID` | Page produit avec une version spécifique mise en évidence |

### Supprimer une version

```bash
curl -X DELETE http://localhost:8000/admin/api/releases/rel_b1cqa \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

::: warning
La suppression d'une version supprime définitivement le fichier binaire téléversé et toutes les métadonnées associées.
:::

### Exporter les données des versions

Exportez toutes les versions en CSV pour les rapports :

```bash
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Intégration CI/CD

Dist est conçu pour être appelé depuis des pipelines CI/CD. Une étape GitHub Actions typique :

```yaml
- name: Upload to Dist
  run: |
    curl -X POST ${{ secrets.DIST_URL }}/upload \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "variant_id=${{ secrets.DIST_VARIANT_ID }}" \
      -F "app_file=@build/output/MyApp.ipa" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}"
```

### Étapes suivantes

- [Référence API de téléversement](/fr/dist/api/#upload) -- Documentation complète de l'endpoint de téléversement
- [Distribution iOS](/fr/dist/distribution/#ios) -- Manifeste iOS OTA et installation
- [Aperçu de distribution](/fr/dist/distribution/) -- Comment les versions atteignent les utilisateurs finaux
