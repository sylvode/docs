---
title: Aperçu de distribution
description: "Comment Dist distribue les applications aux utilisateurs finaux sur iOS, Android, macOS, Windows et Linux."
---
# Aperçu de distribution

Dist fournit une expérience de distribution unifiée pour toutes les plateformes. Chaque produit obtient une page de téléchargement publique qui détecte automatiquement la plateforme du visiteur et affiche le bouton de téléchargement approprié.

## Comment fonctionne la distribution

```mermaid
sequenceDiagram
    participant User as Utilisateur final
    participant Page as Page produit
    participant Dist as Serveur Dist
    participant Storage as Stockage de fichiers

    User->>Page: Visiter /products/:slug
    Page->>Page: Détecter la plateforme (iOS/Android/Bureau)
    Page->>User: Afficher le bouton de téléchargement spécifique à la plateforme

    alt iOS
        User->>Dist: Appuyer sur Installer
        Dist->>User: Redirection itms-services://
        User->>Dist: GET /ios/:id/manifest.plist
        Dist->>User: Retourner le XML du manifeste
        User->>Storage: Télécharger l'IPA
    else Android
        User->>Dist: Appuyer sur Télécharger
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: Télécharger l'APK
    else Bureau
        User->>Dist: Cliquer sur Télécharger
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: Télécharger le binaire
    end
```

## Page de téléchargement du produit

Chaque produit publié a une page publique à `/products/:slug`. La page comprend :

- **Icône et nom de l'application** depuis la configuration du produit
- **Détection de plateforme** -- La page utilise le User-Agent du navigateur pour afficher le bon bouton de téléchargement en premier
- **Code QR** -- Généré automatiquement pour une numérisation mobile facile
- **Historique des versions** -- Toutes les versions pour la variante sélectionnée, les plus récentes en premier
- **Journaux des modifications** -- Notes par version affichées inline
- **Variantes multiples** -- Si un produit a des variantes pour plusieurs plateformes, les utilisateurs peuvent basculer entre elles

## Distribution spécifique à la plateforme

| Plateforme | Méthode | Détails |
|------------|---------|---------|
| iOS | OTA via `itms-services://` | Manifeste plist + téléchargement IPA direct. Nécessite HTTPS. |
| Android | Téléchargement direct d'APK | Le navigateur télécharge l'APK. L'utilisateur active "Installer depuis des sources inconnues". |
| macOS | Téléchargement direct | Fichiers DMG, PKG ou ZIP téléchargés via le navigateur. |
| Windows | Téléchargement direct | Fichiers EXE, MSI ou ZIP téléchargés via le navigateur. |
| Linux | Téléchargement direct | Fichiers DEB, RPM, AppImage ou tar.gz téléchargés via le navigateur. |

## Liens de téléchargement direct

Chaque version a une URL de téléchargement direct :

```
https://your-domain.com/d/:releaseID
```

Cette URL :
- Retourne le fichier binaire avec les en-têtes `Content-Type` et `Content-Disposition` corrects
- Prend en charge les requêtes HTTP Range pour les téléchargements reprenables
- Incrémente le compteur de téléchargements
- Fonctionne avec n'importe quel client HTTP (curl, wget, navigateurs)

## Suivi d'événements

Dist suit trois types d'événements :

| Événement | Déclencheur | Données suivies |
|-----------|-------------|-----------------|
| `visit` | L'utilisateur ouvre la page du produit | IP, User-Agent, variante |
| `click` | L'utilisateur clique sur un bouton de téléchargement | IP, User-Agent, ID de version |
| `download` | Le fichier est réellement téléchargé | IP, User-Agent, ID de version |

Les événements peuvent être consultés dans le panneau d'administration ou exportés en CSV :

```bash
curl -o events.csv http://localhost:8000/admin/exports/events.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## Exigence HTTPS

::: warning iOS nécessite HTTPS
L'installation iOS OTA via `itms-services://` nécessite que le serveur utilise HTTPS avec un certificat TLS valide. Pour les tests locaux, vous pouvez utiliser des outils comme `ngrok` ou `mkcert`. Pour la production, utilisez un proxy inverse avec Let's Encrypt. Voir [Déploiement en production](/fr/dist/deployment/#production).
:::

## Guides par plateforme

- [Distribution iOS](#ios) -- Installation OTA, génération de manifeste, liaison UDID des appareils
- [Distribution Android](#android) -- Distribution et installation d'APK
- [Distribution bureau](#desktop) -- Distribution macOS, Windows et Linux

---

## Distribution iOS {#ios}

Dist fournit un support complet pour la distribution iOS OTA (Over-The-Air), incluant la génération de manifestes `itms-services://`, la liaison UDID des appareils pour le provisionnement ad-hoc, et une intégration optionnelle avec l'API Apple Developer pour l'enregistrement automatique des appareils.

### Comment fonctionne iOS OTA

```mermaid
sequenceDiagram
    participant User as Utilisateur iOS
    participant Safari as Navigateur Safari
    participant Dist as Serveur Dist
    participant Apple as Service d'installation Apple

    User->>Safari: Ouvrir la page produit
    Safari->>Dist: GET /products/:slug
    Dist->>Safari: Afficher le bouton d'installation
    User->>Safari: Appuyer sur "Installer"
    Safari->>Apple: itms-services://?action=download-manifest&url=...
    Apple->>Dist: GET /ios/:releaseID/manifest.plist
    Dist->>Apple: Retourner le XML du manifeste
    Apple->>Dist: GET /d/:releaseID (télécharger l'IPA)
    Dist->>Apple: Retourner le binaire IPA
    Apple->>User: Installer l'application sur l'appareil
```

iOS utilise le protocole `itms-services://` pour installer des applications directement depuis une page web. Quand un utilisateur appuie sur le bouton d'installation, Safari transfère au système d'installation, qui :

1. Récupère le manifeste plist depuis Dist
2. Télécharge le fichier IPA
3. Installe l'application sur l'appareil

::: warning HTTPS requis
L'installation iOS OTA nécessite HTTPS avec un certificat TLS valide. Les certificats auto-signés ne fonctionneront pas. Pour les tests locaux, utilisez `ngrok` pour créer un tunnel HTTPS temporaire.
:::

### Génération de manifeste

Dist génère automatiquement le fichier `manifest.plist` pour chaque version iOS. Le manifeste est servi à :

```
GET /ios/:releaseID/manifest.plist
```

Le manifeste contient :
- L'identifiant de bundle (depuis le champ identifiant de la variante)
- La version du bundle (depuis la version de la version)
- L'URL de téléchargement (pointant vers `/d/:releaseID`)
- Le titre de l'application

Le lien d'installation `itms-services://` est :

```
itms-services://?action=download-manifest&url=https://your-domain.com/ios/rel_xxx/manifest.plist
```

Ce lien est automatiquement inclus dans la réponse de l'API de téléversement et affiché sur la page produit.

### Liaison UDID des appareils

Pour la distribution ad-hoc, les appareils iOS doivent être enregistrés dans le profil de provisionnement de l'application. Dist fournit un flux de liaison UDID qui collecte les identifiants des appareils auprès des utilisateurs.

#### Comment fonctionne la liaison UDID

```mermaid
sequenceDiagram
    participant User as Utilisateur iOS
    participant Safari as Safari
    participant Dist as Serveur Dist
    participant Settings as Réglages iOS

    User->>Safari: Visiter la page produit
    Safari->>Dist: GET /udid/profile.mobileconfig?variant=var_xxx
    Dist->>Safari: Retourner le profil de configuration mobile
    Safari->>Settings: Rediriger vers les Réglages
    Settings->>User: Invite "Installer le profil"
    User->>Settings: Appuyer sur "Installer"
    Settings->>Dist: POST /udid/callback (avec la charge utile UDID)
    Dist->>Dist: Stocker l'UDID + infos de l'appareil
    Dist->>Settings: Rediriger vers la page de statut
    User->>Safari: GET /udid/status?variant=var_xxx
    Safari->>Dist: Vérifier le statut de liaison
    Dist->>User: Confirmation "Appareil enregistré"
```

#### Endpoints UDID

| Endpoint | Méthode | Description |
|----------|---------|-------------|
| `/udid/profile.mobileconfig?variant=:variantID` | GET | Télécharger le profil de configuration mobile |
| `/udid/callback` | POST | Callback d'iOS après l'installation du profil (contient l'UDID) |
| `/udid/status?variant=:variantID` | GET | Vérifier si l'appareil actuel est lié |

#### Sécurité

Le flux de liaison UDID utilise des nonces à usage unique pour prévenir les attaques par rejeu :
- Chaque téléchargement de profil génère un nonce unique
- Le nonce est intégré dans l'URL de callback
- Une fois utilisé, le nonce ne peut pas être réutilisé
- Les nonces expirent après un délai configurable

### Intégration de l'API Apple Developer

Dist peut enregistrer automatiquement des appareils avec votre compte Apple Developer, éliminant l'étape manuelle d'ajout d'UDIDs dans le portail Apple Developer.

#### Configuration

1. Allez dans **Panneau d'administration > Paramètres > API Apple Developer**.
2. Entrez vos identifiants API App Store Connect :

| Champ | Description |
|-------|-------------|
| Key ID | ID de clé API (ex. "ABC123DEF4") |
| Issuer ID | ID émetteur (format UUID) |
| Private Key | Contenu de la clé privée au format PEM |
| Team ID | Votre ID d'équipe Apple Developer |

::: tip Créer des clés API
Dans le [Portail Apple Developer](https://developer.apple.com/account/resources/authkeys/list), créez une clé API avec la permission "Devices". Téléchargez le fichier `.p8` de clé privée -- il ne peut être téléchargé qu'une seule fois.
:::

#### Enregistrer des appareils

Une fois configuré, vous pouvez enregistrer des appareils avec Apple depuis le panneau d'administration :

**Appareil unique :**

```bash
curl -X POST http://localhost:8000/admin/api/devices/DEVICE_ID/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

**Enregistrement en lot :**

```bash
curl -X POST http://localhost:8000/admin/api/devices/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Vérifier le statut de l'API Apple

```bash
curl http://localhost:8000/admin/api/apple/status \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Lister les appareils enregistrés chez Apple

```bash
curl http://localhost:8000/admin/api/apple/devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Flux de travail de distribution ad-hoc

Le flux complet pour la distribution iOS ad-hoc :

1. **L'utilisateur lie son appareil** -- Visite la page produit, installe le profil mobileconfig, l'UDID est capturé.
2. **L'administrateur enregistre l'appareil** -- Dans le panneau d'administration, enregistrez l'appareil avec Apple (ou utilisez l'enregistrement en lot).
3. **Le développeur re-signe l'IPA** -- Mettez à jour le profil de provisionnement pour inclure le nouvel appareil, re-signez l'IPA.
4. **Téléverser le nouveau build** -- Téléversez l'IPA re-signé vers Dist.
5. **L'utilisateur installe** -- L'utilisateur peut maintenant installer l'application via la page produit.

::: info Distribution Enterprise
Si vous avez un compte Apple Enterprise Developer, vous pouvez ignorer entièrement la liaison UDID. Les profils Enterprise permettent l'installation sur n'importe quel appareil. Configurez la variante en conséquence et téléversez des IPA signés en entreprise.
:::

### Gérer les appareils iOS

Affichez tous les appareils liés dans le panneau d'administration ou via l'API :

```bash
curl http://localhost:8000/admin/api/ios_devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

Exportez les appareils en CSV :

```bash
curl -o devices.csv http://localhost:8000/admin/exports/ios_devices.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Étapes suivantes

- [Distribution Android](#android) -- Distribution d'APK Android
- [API de téléversement](/fr/dist/api/#upload) -- Automatiser les téléversements iOS depuis CI/CD
- [Déploiement en production](/fr/dist/deployment/#production) -- Configurer HTTPS pour iOS OTA

---

## Distribution Android {#android}

La distribution Android dans Dist est simple : téléversez un fichier APK, et les utilisateurs le téléchargent directement depuis la page produit. Dist détecte automatiquement les appareils Android et affiche le bouton de téléchargement approprié.

### Comment ça fonctionne

```mermaid
sequenceDiagram
    participant User as Utilisateur Android
    participant Browser as Navigateur mobile
    participant Dist as Serveur Dist
    participant Storage as Stockage de fichiers

    User->>Browser: Ouvrir la page produit
    Browser->>Dist: GET /products/:slug
    Dist->>Browser: Détecter Android, afficher le téléchargement APK
    User->>Browser: Appuyer sur "Télécharger"
    Browser->>Dist: GET /d/:releaseID
    Dist->>Storage: Servir le fichier APK
    Storage->>Browser: Télécharger l'APK
    Browser->>User: Invite "Ouvrir" / Installer
```

Contrairement à iOS, Android ne nécessite pas de protocole spécial pour l'installation. Le fichier APK est téléchargé directement via HTTP(S), et l'utilisateur l'installe en utilisant le gestionnaire de packages système.

### Configurer une variante Android

Créez une variante Android pour votre produit :

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "android",
    "display_name": "Android",
    "identifier": "com.example.myapp",
    "arch": "universal",
    "installer_type": "apk"
  }'
```

::: tip Variantes d'architecture
Si vous compilez des APK séparés par architecture, créez plusieurs variantes :
- `Android ARM64` (arch : `arm64-v8a`)
- `Android ARM` (arch : `armeabi-v7a`)
- `Android x86_64` (arch : `x86_64`)

Si vous distribuez un APK universel ou AAB, une seule variante avec l'architecture `universal` est suffisante.
:::

### Téléverser des fichiers APK

#### Téléversement standard

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk" \
  -F "version=2.1.0" \
  -F "build=210" \
  -F "changelog=Added dark mode support"
```

#### Téléversement intelligent

Le téléversement intelligent extrait automatiquement les métadonnées des fichiers APK :

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk"
```

Les métadonnées extraites incluent :
- Nom de package (`com.example.myapp`)
- Nom de version (`2.1.0`)
- Code de version (`210`)
- Icône de l'application
- Version SDK minimum

### Installation par l'utilisateur

Quand un utilisateur visite la page produit sur un appareil Android :

1. La page détecte automatiquement la plateforme Android.
2. L'utilisateur appuie sur le bouton **Télécharger**.
3. Le navigateur télécharge le fichier APK.
4. Android invite l'utilisateur à installer l'APK.

::: warning Sources inconnues
Les utilisateurs doivent activer "Installer depuis des sources inconnues" (ou "Installer des applications inconnues" sur les versions Android plus récentes) dans les paramètres de leur appareil avant d'installer des APK depuis Dist. Il s'agit d'une exigence Android standard pour les applications en sideloading.
:::

### Lien de téléchargement direct

Chaque version a une URL de téléchargement direct qui fonctionne avec n'importe quel client HTTP :

```bash
# Télécharger via curl
curl -LO http://localhost:8000/d/rel_xxx

# Télécharger via wget
wget http://localhost:8000/d/rel_xxx
```

Cette URL prend en charge les requêtes HTTP Range pour les téléchargements reprenables sur des connexions lentes.

### Étapes suivantes

- [Distribution bureau](#desktop) -- Distribution macOS, Windows et Linux
- [Gestion des versions](/fr/dist/products/#releases) -- Versionner et gérer vos versions APK
- [API de téléversement](/fr/dist/api/#upload) -- Automatiser les téléversements APK depuis CI/CD

---

## Distribution bureau {#desktop}

Dist distribue les applications bureau (macOS, Windows, Linux) via des téléchargements de fichiers directs. Les utilisateurs bureau visitent la page produit, cliquent sur le bouton de téléchargement et reçoivent le fichier d'installation pour leur plateforme.

### Formats pris en charge

| Plateforme | Formats courants | Notes |
|------------|-----------------|-------|
| macOS | `.dmg`, `.pkg`, `.zip` | DMG pour les images disque, PKG pour les installateurs, ZIP pour les bundles d'applications |
| Windows | `.exe`, `.msi`, `.zip` | EXE pour les installateurs, MSI pour Windows Installer, ZIP pour le portable |
| Linux | `.deb`, `.rpm`, `.appimage`, `.tar.gz` | DEB pour Debian/Ubuntu, RPM pour Fedora/RHEL, AppImage pour l'universel |

### Configurer les variantes bureau

Créez des variantes pour chaque combinaison de plateforme et d'architecture que vous prenez en charge :

#### macOS

```bash
# Apple Silicon
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "macos",
    "display_name": "macOS (Apple Silicon)",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "dmg",
    "min_os": "12.0"
  }'

# Intel
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "macos",
    "display_name": "macOS (Intel)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "dmg",
    "min_os": "12.0"
  }'
```

::: tip Binaire universel
Si vous compilez un binaire macOS universel, créez une seule variante avec `arch: "universal"` au lieu de variantes séparées arm64 et x86_64.
:::

#### Windows

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "windows",
    "display_name": "Windows",
    "identifier": "com.example.myapp",
    "arch": "x64",
    "installer_type": "exe",
    "min_os": "10"
  }'
```

#### Linux

```bash
# DEB pour Debian/Ubuntu
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "linux",
    "display_name": "Linux (DEB)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "deb"
  }'

# AppImage (universel)
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "linux",
    "display_name": "Linux (AppImage)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "appimage"
  }'
```

### Détection de plateforme

La page produit de Dist détecte le système d'exploitation du visiteur via le User-Agent et met en évidence le bouton de téléchargement correspondant. Les utilisateurs bureau voient la variante de leur plateforme en haut, avec les autres plateformes disponibles en dessous.

### Téléverser des builds bureau

Le téléversement fonctionne de la même façon que pour les plateformes mobiles :

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_macos_arm64" \
  -F "app_file=@MyApp-arm64.dmg" \
  -F "version=2.0.0" \
  -F "build=200" \
  -F "changelog=Native Apple Silicon support"
```

::: info Pas de détection automatique pour le bureau
Contrairement aux fichiers IPA iOS et APK Android, les binaires bureau (DMG, EXE, DEB, etc.) ne contiennent pas de métadonnées standardisées que Dist peut extraire automatiquement. Fournissez toujours `version` et `build` explicitement lors du téléversement de builds bureau.
:::

### Exemple d'intégration CI/CD

Un workflow GitHub Actions qui téléverse des builds pour toutes les plateformes bureau :

```yaml
jobs:
  upload:
    strategy:
      matrix:
        include:
          - platform: macos
            variant_id: var_macos_arm64
            file: dist/MyApp-arm64.dmg
          - platform: windows
            variant_id: var_windows_x64
            file: dist/MyApp-Setup.exe
          - platform: linux
            variant_id: var_linux_x64
            file: dist/MyApp.AppImage
    steps:
      - name: Upload to Dist
        run: |
          curl -X POST ${{ secrets.DIST_URL }}/upload \
            -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
            -F "variant_id=${{ matrix.variant_id }}" \
            -F "app_file=@${{ matrix.file }}" \
            -F "version=${{ github.ref_name }}" \
            -F "build=${{ github.run_number }}"
```

### Étapes suivantes

- [Distribution iOS](#ios) -- Installation iOS OTA et liaison UDID
- [Distribution Android](#android) -- Distribution d'APK Android
- [API de téléversement](/fr/dist/api/#upload) -- Référence complète de l'endpoint de téléversement
