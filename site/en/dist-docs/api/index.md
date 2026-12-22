---
title: API Overview
description: Dist REST API reference. Token-based authentication, JSON responses, and endpoints for uploading builds, managing products, and querying analytics.
---
# API Overview

Dist exposes a REST API for uploading builds, managing products, and querying analytics. All programmatic interactions -- from CI/CD uploads to admin panel operations -- go through this API.

## Base URL

All API endpoints are relative to your Dist server URL:

```
https://your-domain.com
```

## Authentication

Protected endpoints require an `X-Auth-Token` header. Dist uses two token scopes:

| Scope | Can Do | Header |
|-------|--------|--------|
| `upload` | Upload builds | `X-Auth-Token: YOUR_UPLOAD_TOKEN` |
| `admin` | Full admin access (includes upload) | `X-Auth-Token: YOUR_ADMIN_TOKEN` |

Tokens are configured in `config.json` or via environment variables. See [Configuration](/en/dist/deployment/#configuration).

::: warning
Requests to protected endpoints without a valid token receive a `401 Unauthorized` response.
:::

## Response Format

All JSON responses follow a unified structure:

**Success:**

```json
{
  "ok": true,
  "data": { ... }
}
```

**Error:**

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

### Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `BAD_REQUEST` | 400 | Invalid request parameters |
| `UNAUTHORIZED` | 401 | Missing or invalid auth token |
| `FORBIDDEN` | 403 | Token lacks required scope |
| `NOT_FOUND` | 404 | Resource not found |
| `INTERNAL_ERROR` | 500 | Server error |

## Endpoint Summary

### Public Endpoints (No Auth)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/products/:slug` | Product download page (HTML) |
| GET | `/d/:releaseID` | Direct file download |
| GET | `/ios/:releaseID/manifest.plist` | iOS OTA manifest |
| GET | `/udid/profile.mobileconfig?variant=:id` | UDID binding profile |
| POST | `/udid/callback` | UDID callback (from iOS) |
| GET | `/udid/status?variant=:id` | UDID binding status |
| GET | `/healthz` | Health check |

### Upload Endpoints (Upload Token)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/upload` | Upload a build file |

### Admin Endpoints (Admin Token)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/admin/api/smart-upload` | Smart upload with auto-detection |
| GET | `/admin/api/products` | List products |
| POST | `/admin/api/products` | Create product |
| GET | `/admin/api/products/:id` | Get product with variants |
| PUT | `/admin/api/products/:id` | Update product |
| DELETE | `/admin/api/products/:id` | Delete product |
| POST | `/admin/api/products/:id/variants` | Create variant |
| PUT | `/admin/api/variants/:id` | Update variant |
| DELETE | `/admin/api/variants/:id` | Delete variant |
| GET | `/admin/api/variants/:id/stats` | Variant statistics |
| DELETE | `/admin/api/releases/:id` | Delete release |
| PUT | `/admin/api/apps/:id/publish` | Publish app |
| PUT | `/admin/api/apps/:id/unpublish` | Unpublish app |
| GET | `/admin/api/events` | Query events |
| GET | `/admin/api/ios_devices` | List iOS devices |
| POST | `/admin/api/devices/:id/register-apple` | Register device with Apple |
| POST | `/admin/api/devices/register-apple` | Batch register devices |
| GET | `/admin/api/settings` | Get settings |
| PUT | `/admin/api/settings` | Update settings |
| GET | `/admin/api/upload-config` | Get upload configuration |
| GET | `/admin/api/apple/status` | Apple API status |
| GET | `/admin/api/apple/devices` | Apple-registered devices |

### Export Endpoints (Admin Token)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin/exports/releases.csv` | Export releases |
| GET | `/admin/exports/events.csv` | Export events |
| GET | `/admin/exports/ios_devices.csv` | Export iOS devices |

## ID Format

All resource IDs use a prefix + random string format:

| Prefix | Resource |
|--------|----------|
| `prd_` | Product |
| `var_` | Variant |
| `rel_` | Release |
| `app_` | App (legacy) |

## Detailed References

- [Upload API](#upload) -- Upload endpoint with field reference and examples
- [Admin API](#admin) -- Complete admin endpoint documentation

---

## Upload API {#upload}

Dist provides two upload endpoints: a standard upload for explicit metadata, and a smart upload that auto-detects metadata from the uploaded package.

### Standard Upload

```
POST /upload
Content-Type: multipart/form-data
X-Auth-Token: <upload_token or admin_token>
```

#### Request Fields

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `variant_id` | Yes | string | Target variant ID (e.g., `var_def456`) |
| `app_file` | Yes | file | Binary file (IPA, APK, DMG, EXE, etc.) |
| `version` | No | string | Version string (e.g., "1.2.0") |
| `build` | No | integer | Build number (e.g., 120) |
| `channel` | No | string | Distribution channel (e.g., "internal", "beta") |
| `min_os` | No | string | Minimum OS version (e.g., "15.0") |
| `changelog` | No | string | Release notes text |

#### Example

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

#### Response (201 Created)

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

The `urls` object provides ready-to-use links:
- `page` -- Product download page URL
- `download` -- Direct binary download URL
- `ios_manifest` -- iOS manifest plist URL (iOS variants only)
- `ios_install` -- Full `itms-services://` install URL (iOS variants only)

### Smart Upload

```
POST /admin/api/smart-upload
Content-Type: multipart/form-data
X-Auth-Token: <admin_token>
```

Smart upload accepts the same fields as standard upload but auto-detects metadata from the uploaded package.

::: tip What Gets Auto-Detected
For **IPA files**: bundle ID, version (CFBundleShortVersionString), build number (CFBundleVersion), app icon, minimum iOS version.

For **APK files**: package name, version name, version code, app icon, minimum SDK version.

Desktop formats (DMG, EXE, DEB, etc.) do not support auto-detection. Provide version and build explicitly.
:::

#### Example

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

Explicitly provided fields override auto-detected values:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0-rc1" \
  -F "changelog=Release candidate 1"
```

### Error Responses

#### Missing Variant ID (400)

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

#### Invalid Token (401)

```json
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid or missing auth token"
  }
}
```

#### Variant Not Found (404)

```json
{
  "ok": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "variant not found"
  }
}
```

### CI/CD Examples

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

#### Shell Script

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

### Next Steps

- [Admin API](#admin) -- Full admin endpoint reference
- [Release Management](/en/dist/products/#releases) -- Manage uploaded releases
- [Distribution Overview](/en/dist/distribution/) -- How uploads reach end users

---

## Admin API {#admin}

All admin endpoints require the `X-Auth-Token` header with an admin-scoped token. Admin tokens have full access to all API operations including upload.

### Products

#### List Products

```
GET /admin/api/products
```

Returns all products with their basic information.

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Create Product

```
POST /admin/api/products
Content-Type: application/json
```

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Product display name |
| `slug` | Yes | URL identifier (unique) |
| `description` | No | Product description |

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "MyApp", "slug": "myapp", "description": "Cross-platform app"}'
```

#### Get Product

```
GET /admin/api/products/:productID
```

Returns the product with all its variants.

#### Update Product

```
PUT /admin/api/products/:productID
Content-Type: application/json
```

#### Delete Product

```
DELETE /admin/api/products/:productID
```

::: danger Cascading Delete
Deleting a product permanently removes all its variants, releases, and uploaded files.
:::

### Variants

#### Create Variant

```
POST /admin/api/products/:productID/variants
Content-Type: application/json
```

| Field | Required | Description |
|-------|----------|-------------|
| `platform` | Yes | `ios`, `android`, `macos`, `windows`, `linux` |
| `display_name` | Yes | Human-readable name |
| `identifier` | Yes | Bundle ID or package name |
| `arch` | No | CPU architecture |
| `installer_type` | No | File type (`ipa`, `apk`, `dmg`, etc.) |
| `min_os` | No | Minimum OS version |
| `sort_order` | No | Display order (lower = first) |

#### Update Variant

```
PUT /admin/api/variants/:variantID
Content-Type: application/json
```

#### Delete Variant

```
DELETE /admin/api/variants/:variantID
```

::: danger Cascading Delete
Deleting a variant permanently removes all its releases and uploaded files.
:::

#### Variant Statistics

```
GET /admin/api/variants/:variantID/stats
```

Returns download counts and other statistics for the variant.

### Releases

#### Delete Release

```
DELETE /admin/api/releases/:releaseID
```

Removes the release and its uploaded binary file.

### Publishing

Control whether a product/app is visible on the public download page.

#### Publish

```
PUT /admin/api/apps/:appID/publish
```

#### Unpublish

```
PUT /admin/api/apps/:appID/unpublish
```

### Events

#### Query Events

```
GET /admin/api/events
```

Returns visit, click, and download events. Supports query parameters for filtering.

| Parameter | Description |
|-----------|-------------|
| `type` | Event type (`visit`, `click`, `download`) |
| `variant_id` | Filter by variant |
| `release_id` | Filter by release |

### iOS Devices

#### List Devices

```
GET /admin/api/ios_devices
```

Returns all iOS devices that have completed UDID binding.

#### Register Device with Apple

```
POST /admin/api/devices/:deviceID/register-apple
```

Registers a single device with your Apple Developer account.

#### Batch Register Devices

```
POST /admin/api/devices/register-apple
```

Registers all unregistered devices with Apple in a single batch operation.

### Apple Developer API

#### Check Status

```
GET /admin/api/apple/status
```

Returns whether Apple Developer API credentials are configured and valid.

#### List Apple Devices

```
GET /admin/api/apple/devices
```

Returns devices registered in your Apple Developer account.

### Settings

#### Get Settings

```
GET /admin/api/settings
```

Returns current system settings (domains, organization, storage type).

#### Update Settings

```
PUT /admin/api/settings
Content-Type: application/json
```

Updatable fields include:
- `primary_domain` -- Public URL for manifests and callbacks
- `secondary_domains` -- CDN or alternate domains
- `organization` -- Organization name in iOS profiles
- `storage_type` -- `local` or `s3`
- S3 configuration (endpoint, bucket, keys, public URL)
- Apple Developer API credentials

#### Get Upload Configuration

```
GET /admin/api/upload-config
```

Returns the current upload configuration including storage type and limits.

### Exports

Export data as CSV files for external analysis:

| Endpoint | Data |
|----------|------|
| `GET /admin/exports/releases.csv` | All releases with metadata |
| `GET /admin/exports/events.csv` | All events |
| `GET /admin/exports/ios_devices.csv` | All iOS devices |

```bash
# Example: export all releases
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Next Steps

- [Upload API](#upload) -- Upload endpoint reference
- [Configuration](/en/dist/deployment/#configuration) -- Server configuration options
- [Production Deployment](/en/dist/deployment/#production) -- Secure your admin API
