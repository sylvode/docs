---
title: Installation
description: Install Dist using Docker, Docker Compose, or build from source with Go and Node.js.
---
# Installation

Dist supports two installation methods: Docker (recommended) and building from source.

::: tip Recommended
**Docker** is the fastest way to get started. A single command gives you a fully working Dist instance with no build tools required.
:::

## Prerequisites

| Requirement | Minimum | Notes |
|-------------|---------|-------|
| Docker | 20.10+ | Or Podman 3.0+ |
| Go (source build only) | 1.25+ | Not needed for Docker |
| Node.js (source build only) | 20+ | For building the frontend |
| Disk Space | 100 MB | Plus storage for uploaded builds |

## Method 1: Docker (Recommended)

Pull and run the official image:

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  ghcr.io/sylvode/dist:latest
```

Visit `http://localhost:8000/admin` and log in with the default token `dev-admin-token`.

::: warning Security
The default tokens are for development only. See [Production Deployment](/en/dist/deployment/#production) to configure secure tokens before exposing Dist to the internet.
:::

### With Persistent Storage

Mount volumes for the database and uploaded files:

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### With Custom Configuration

Mount a `config.json` file for full control over all settings:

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

See [Configuration Reference](/en/dist/deployment/#configuration) for all available options.

### Environment Variables

Override configuration values without a config file:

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

| Variable | Description | Default |
|----------|-------------|---------|
| `DIST_PORT` | HTTP port | `8000` |
| `DIST_DATA_DIR` | Database directory | `data` |
| `DIST_PRIMARY_DOMAIN` | Public domain URL | `http://localhost:8000` |
| `DIST_ADMIN_TOKEN` | Admin token | `dev-admin-token` |
| `DIST_UPLOAD_TOKEN` | Upload token | `dev-upload-token` |

## Method 2: Docker Compose

Create a `docker-compose.yml`:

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

Start the service:

```bash
docker compose up -d
```

## Method 3: Build from Source

Clone the repository:

```bash
git clone https://github.com/sylvode/dist.git
cd dist
```

### Using Make

The Makefile automates the full build:

```bash
make build   # builds frontend + backend
make run     # starts the server
```

### Manual Build

Build the frontend applications first, then the Go backend:

```bash
# Build the public download page
cd web/front && npm ci && npm run build && cd ../..

# Build the admin panel
cd web/admin && npm ci && npm run build && cd ../..

# Build the Go binary
go build -o dist ./cmd/server
```

The frontend is compiled into `internal/web/dist/` and embedded into the Go binary via `go:embed`. The resulting `dist` binary is fully self-contained.

### Run the Binary

```bash
./dist
```

Dist starts on port 8000 by default. The SQLite database is created automatically in the `data/` directory.

## Verify Installation

Open your browser to `http://localhost:8000/admin` and log in with the admin token. You should see the admin dashboard.

Check the health endpoint:

```bash
curl http://localhost:8000/healthz
```

Expected response:

```json
{"ok": true}
```

## Next Steps

- [Quick Start](#quickstart) -- Upload your first build in 5 minutes
- [Configuration Reference](/en/dist/deployment/#configuration) -- All configuration options
- [Docker Deployment](/en/dist/deployment/#docker) -- Docker Compose and multi-architecture builds

---

## Quick Start {#quickstart}

This guide walks you through starting Dist, creating a product, uploading a build, and sharing the download page -- all in under 5 minutes.

### Step 1: Start Dist

```bash
docker run -d --name dist -p 8000:8000 ghcr.io/sylvode/dist:latest
```

Open `http://localhost:8000/admin` in your browser. Log in with the default admin token: `dev-admin-token`.

### Step 2: Create a Product

1. In the admin panel, click **Products** in the sidebar.
2. Click **Create Product**.
3. Fill in the product details:
   - **Name**: Your app name (e.g., "MyApp")
   - **Slug**: URL-friendly identifier (e.g., "myapp") -- this becomes the download page URL
   - **Description**: Brief description of your app
4. Click **Save**.

### Step 3: Add a Variant

A variant represents a platform-specific build target. Each product can have multiple variants (iOS, Android, macOS, etc.).

1. Open the product you just created.
2. Click **Add Variant**.
3. Configure the variant:
   - **Platform**: Select the target platform (e.g., "ios")
   - **Display Name**: Human-readable name (e.g., "iOS App Store")
   - **Identifier**: Bundle ID or package name (e.g., "com.example.myapp")
   - **Architecture**: CPU architecture (e.g., "arm64")
   - **Installer Type**: File type (e.g., "ipa", "apk", "dmg")
4. Click **Save**.

### Step 4: Upload a Build

#### Via Admin Panel

1. Navigate to the variant you created.
2. Click **Upload Release**.
3. Select your build file (IPA, APK, DMG, etc.).
4. Fill in version and changelog (optional -- Dist auto-detects from IPA/APK metadata).
5. Click **Upload**.

#### Via API (CI/CD)

Upload directly from your build pipeline:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: dev-upload-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.0.0" \
  -F "changelog=Initial release"
```

::: tip Smart Upload
Use the smart upload endpoint for automatic metadata detection:
```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: dev-admin-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa"
```
This auto-extracts the bundle ID, version, build number, and icon from the uploaded package.
:::

### Step 5: Share the Download Page

Your app is now available at:

```
http://localhost:8000/products/myapp
```

This page features:

- **Platform detection** -- Automatically shows the correct download button based on the visitor's device.
- **QR code** -- Scan to open the download page on a mobile device.
- **Per-release changelogs** -- Each release displays its version and changelog.
- **iOS OTA install** -- iOS builds use `itms-services://` for direct installation (requires HTTPS in production).

Share this URL or the QR code with your testers and stakeholders.

### What's Next?

| Goal | Guide |
|------|-------|
| Set up iOS ad-hoc distribution with UDID binding | [iOS Distribution](/en/dist/distribution/#ios) |
| Configure S3/R2 for scalable file storage | [Configuration](/en/dist/deployment/#configuration) |
| Automate uploads from CI/CD | [Upload API](/en/dist/api/#upload) |
| Deploy behind Nginx with HTTPS | [Production Deployment](/en/dist/deployment/#production) |
| Add Android, macOS, and Windows variants | [Platform Variants](/en/dist/products/#variants) |
