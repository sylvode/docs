---
title: Product Management
description: Create and manage multi-platform products in Dist. Products are the top-level entity that groups platform variants and releases under a single download page.
---
# Product Management

Products are the top-level organizational unit in Dist. Each product represents a single application and can contain multiple platform variants (iOS, Android, macOS, Windows, Linux). A product has its own public download page, icon, and slug URL.

## Concepts

```mermaid
graph TD
    PRODUCT["Product<br/>name · slug · icon · description"]
    VAR1["Variant: iOS<br/>com.example.app · ipa · arm64"]
    VAR2["Variant: Android<br/>com.example.app · apk"]
    VAR3["Variant: macOS<br/>dmg · arm64"]
    REL1["Release v1.0.0"]
    REL2["Release v1.1.0"]
    REL3["Release v1.0.0"]

    PRODUCT --> VAR1
    PRODUCT --> VAR2
    PRODUCT --> VAR3
    VAR1 --> REL1
    VAR1 --> REL2
    VAR2 --> REL3
```

- **Product**: The logical application. Has a unique slug that becomes the download page URL (`/products/:slug`).
- **Variant**: A platform-specific build target under a product. See [Platform Variants](#variants).
- **Release**: A specific uploaded build under a variant. See [Release Management](#releases).

## Creating a Product

### Via Admin Panel

1. Navigate to **Products** in the sidebar.
2. Click **Create Product**.
3. Fill in the fields:

| Field | Required | Description |
|-------|----------|-------------|
| Name | Yes | Display name (e.g., "MyApp") |
| Slug | Yes | URL identifier (e.g., "myapp"). Must be unique. |
| Description | No | Brief app description shown on the download page |
| Icon | No | App icon (uploaded as image file) |

4. Click **Save**.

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

## Listing Products

### Via Admin Panel

The **Products** page in the admin panel shows all products with their variant count and total downloads.

### Via API

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

Response:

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

## Updating a Product

```bash
curl -X PUT http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp Pro",
    "description": "Updated description"
  }'
```

## Deleting a Product

::: danger Cascading Delete
Deleting a product removes all its variants, releases, and uploaded files permanently.
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## Publishing and Unpublishing

Products can be published or unpublished. Unpublished products return a 404 on their public download page.

```bash
# Unpublish
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/unpublish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"

# Publish
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/publish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## Public Download Page

Each published product has a public download page at:

```
https://your-domain.com/products/:slug
```

The page features:
- App icon, name, and description
- Platform-specific download buttons (auto-detected based on visitor's device)
- QR code for mobile scanning
- Release history with version numbers and changelogs
- iOS `itms-services://` links for OTA installation

## ID Format

Product IDs use the prefix `prd_` followed by a random string (e.g., `prd_abc123`). IDs are generated automatically and cannot be changed.

## Next Steps

- [Platform Variants](#variants) -- Add iOS, Android, and desktop variants to your product
- [Release Management](#releases) -- Upload and manage builds
- [Distribution Overview](/en/dist/distribution/) -- How end users install your apps

---

## Platform Variants {#variants}

A variant represents a platform-specific build target under a product. Each variant has its own platform, identifier (bundle ID or package name), architecture, and installer type. Releases are uploaded to specific variants.

### Supported Platforms

| Platform | Identifier Example | Installer Type | Architecture |
|----------|--------------------|----------------|--------------|
| `ios` | `com.example.myapp` | `ipa` | `arm64` |
| `android` | `com.example.myapp` | `apk` | `universal`, `arm64-v8a`, `armeabi-v7a` |
| `macos` | `com.example.myapp` | `dmg`, `pkg`, `zip` | `arm64`, `x86_64`, `universal` |
| `windows` | `com.example.myapp` | `exe`, `msi`, `zip` | `x64`, `arm64` |
| `linux` | `com.example.myapp` | `deb`, `rpm`, `appimage`, `tar.gz` | `x86_64`, `aarch64` |

### Creating a Variant

#### Via Admin Panel

1. Open the product you want to add a variant to.
2. Click **Add Variant**.
3. Fill in the fields:

| Field | Required | Description |
|-------|----------|-------------|
| Platform | Yes | Target platform (`ios`, `android`, `macos`, `windows`, `linux`) |
| Display Name | Yes | Human-readable name (e.g., "iOS", "Android ARM64") |
| Identifier | Yes | Bundle ID or package name |
| Architecture | No | CPU architecture |
| Installer Type | No | File type (`ipa`, `apk`, `dmg`, etc.) |
| Minimum OS | No | Minimum OS version requirement |
| Sort Order | No | Display order on the download page (lower = first) |

4. Click **Save**.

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

Response:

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

### Typical Product Setup

A typical multi-platform product might have these variants:

```
MyApp (Product)
├── iOS (com.example.myapp, ipa, arm64)
├── Android (com.example.myapp, apk, universal)
├── macOS Apple Silicon (com.example.myapp, dmg, arm64)
├── macOS Intel (com.example.myapp, dmg, x86_64)
├── Windows (com.example.myapp, exe, x64)
└── Linux (com.example.myapp, appimage, x86_64)
```

::: tip Single Architecture vs. Multiple
For platforms that support universal binaries (like Android or macOS), you can create a single variant with `universal` architecture. For platforms where you ship separate binaries per architecture, create one variant per arch.
:::

### Updating a Variant

```bash
curl -X PUT http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "display_name": "iOS (Ad-Hoc)",
    "min_os": "16.0"
  }'
```

### Deleting a Variant

::: danger Cascading Delete
Deleting a variant removes all its releases and uploaded files permanently.
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Variant Statistics

Get download statistics for a specific variant:

```bash
curl http://localhost:8000/admin/api/variants/var_def456/stats \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### ID Format

Variant IDs use the prefix `var_` followed by a random string (e.g., `var_def456`).

### Next Steps

- [Release Management](#releases) -- Upload builds to your variants
- [iOS Distribution](/en/dist/distribution/#ios) -- iOS-specific variant configuration for OTA and UDID binding
- [Desktop Distribution](/en/dist/distribution/#desktop) -- macOS, Windows, and Linux distribution considerations

---

## Release Management {#releases}

A release represents a specific uploaded build under a variant. Each release has a version string, build number, changelog, and the binary file itself. Releases are displayed on the product download page in reverse chronological order.

### Release Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Auto-generated ID (e.g., `rel_b1cqa`) |
| `variant_id` | string | Parent variant ID |
| `version` | string | Version string (e.g., "1.2.0") |
| `build` | integer | Build number (e.g., 120) |
| `changelog` | text | Release notes (shown on download page) |
| `min_os` | string | Minimum OS version |
| `channel` | string | Distribution channel (e.g., "internal", "beta", "production") |
| `size_bytes` | integer | File size in bytes |
| `sha256` | string | SHA-256 hash of the uploaded file |
| `download_count` | integer | Number of times this release has been downloaded |
| `file_name` | string | Original filename |
| `file_ext` | string | File extension (e.g., "ipa", "apk") |
| `created_at` | datetime | Upload timestamp |

### Uploading a Release

#### Standard Upload

Upload a build file to a specific variant:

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

Response:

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

#### Smart Upload

The smart upload endpoint auto-detects metadata from the uploaded package:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

::: tip Auto-Detection
Smart upload extracts the following from IPA and APK files:
- **Bundle ID / Package Name**
- **Version string** (CFBundleShortVersionString / versionName)
- **Build number** (CFBundleVersion / versionCode)
- **App icon** (extracted and stored as the product icon)
- **Minimum OS version**

You can still override any auto-detected field by providing it explicitly in the upload request.
:::

#### Upload Fields

| Field | Required | Description |
|-------|----------|-------------|
| `variant_id` | Yes | Target variant ID |
| `app_file` | Yes | The binary file (IPA, APK, DMG, etc.) |
| `version` | No | Version string (auto-detected for IPA/APK) |
| `build` | No | Build number (auto-detected for IPA/APK) |
| `channel` | No | Distribution channel |
| `min_os` | No | Minimum OS version |
| `changelog` | No | Release notes |

### File Storage

Uploaded files are stored at:

```
uploads/{product_id}/{variant_id}/{release_id}/filename.ext
```

Each release also has a `meta.json` snapshot (local storage only) for recovery purposes.

::: info S3 Storage
When S3-compatible storage is configured, files are uploaded to the configured bucket. The storage path structure remains the same. See [Configuration](/en/dist/deployment/#configuration) for S3 setup.
:::

### Download URLs

Each release provides several URLs:

| URL | Description |
|-----|-------------|
| `/d/:releaseID` | Direct binary download (supports HTTP Range requests) |
| `/ios/:releaseID/manifest.plist` | iOS OTA manifest (for `itms-services://` links) |
| `/products/:slug` | Product download page |
| `/products/:slug?r=:releaseID` | Product page with specific release highlighted |

### Deleting a Release

```bash
curl -X DELETE http://localhost:8000/admin/api/releases/rel_b1cqa \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

::: warning
Deleting a release permanently removes the uploaded binary file and all associated metadata.
:::

### Exporting Release Data

Export all releases as CSV for reporting:

```bash
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### CI/CD Integration

Dist is designed to be called from CI/CD pipelines. A typical GitHub Actions step:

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

### Next Steps

- [Upload API Reference](/en/dist/api/#upload) -- Full upload endpoint documentation
- [iOS Distribution](/en/dist/distribution/#ios) -- iOS OTA manifest and installation
- [Distribution Overview](/en/dist/distribution/) -- How releases reach end users
