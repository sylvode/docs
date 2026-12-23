---
title: Deployment & Configuration
---

# Deployment & Configuration

---

## Docker Deployment {#docker}

Dist ships as a single Docker image that includes the Go binary with embedded frontend. No additional containers are needed -- just mount volumes for persistent data.

### Quick Start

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

Create a `docker-compose.yml`:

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

Create a `.env` file alongside the compose file:

```bash
DIST_ADMIN_TOKEN=your-secure-admin-token
DIST_UPLOAD_TOKEN=your-secure-upload-token
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

Start the service:

```bash
docker compose up -d
```

### Volumes

| Mount Point | Purpose | Backup Required |
|-------------|---------|-----------------|
| `/data` | SQLite database | Yes |
| `/app/uploads` | Uploaded binary files | Yes (unless using S3) |
| `/app/config.json` | Configuration file (optional) | Yes |

::: warning Data Persistence
Without volume mounts, all data is lost when the container is recreated. Always mount `/data` and `/app/uploads` for production use.
:::

### Using a Config File

Mount a config file for full control:

```yaml
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
      - ./config.json:/app/config.json:ro
```

### Health Check

Dist exposes a health endpoint at `/healthz`:

```bash
curl http://localhost:8000/healthz
# {"ok": true}
```

The Docker Compose example above includes a health check configuration. For orchestrators like Kubernetes or Nomad, use this endpoint for liveness and readiness probes.

### Multi-Architecture

Dist's Docker image supports both `linux/amd64` and `linux/arm64`. Docker automatically pulls the correct architecture for your host.

To build multi-architecture images yourself:

```bash
./scripts/docker-build.sh
```

This uses Docker Buildx to create images for both architectures.

### Resource Requirements

Dist is lightweight:

| Resource | Minimum | Recommended |
|----------|---------|-------------|
| CPU | 1 core | 2 cores |
| RAM | 64 MB | 256 MB |
| Disk | 100 MB (app) | Depends on uploaded files |

The SQLite database and Go binary have minimal overhead. Resource usage scales primarily with upload storage and concurrent connections.

### Logs

View container logs:

```bash
docker logs -f dist
```

Dist logs to stdout in structured format, compatible with log aggregation tools.

### Updating

```bash
docker compose pull
docker compose up -d
```

::: tip Zero-Downtime Updates
Dist starts quickly (< 1 second). For near-zero-downtime updates, use a reverse proxy health check that automatically routes traffic to the new container once it passes the health check.
:::

### Next Steps

- [Production Deployment](#production) -- Reverse proxy, TLS, and security
- [Configuration Reference](#configuration) -- All configuration options
- [Troubleshooting](/en/dist/troubleshooting/) -- Common Docker issues

---

## Production Deployment {#production}

This guide covers everything needed to run Dist in a production environment: reverse proxy with TLS, secure token configuration, backup strategy, and monitoring.

### Architecture

```mermaid
graph LR
    USER["Users / CI Pipeline"]
    PROXY["Reverse Proxy<br/>Nginx / Caddy<br/>TLS Termination"]
    DIST["Dist Server<br/>:8000"]
    DB["SQLite<br/>/data/dist.db"]
    STORAGE["File Storage<br/>Local or S3/R2"]

    USER -->|HTTPS :443| PROXY
    PROXY -->|HTTP :8000| DIST
    DIST --> DB
    DIST --> STORAGE
```

### Reverse Proxy Setup

#### Caddy (Recommended)

Caddy automatically obtains and renews TLS certificates from Let's Encrypt:

```
dist.example.com {
    reverse_proxy localhost:8000
}
```

That's it. Caddy handles HTTPS, HTTP/2, and certificate management automatically.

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

        # Large file uploads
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
Set `client_max_body_size` large enough for your biggest builds. IPA and APK files can be hundreds of megabytes. The example above allows up to 2 GB.
:::

#### Obtain TLS Certificate

Using Certbot with Nginx:

```bash
sudo certbot --nginx -d dist.example.com
```

Using Certbot standalone:

```bash
sudo certbot certonly --standalone -d dist.example.com
```

### Security Checklist

#### 1. Change Default Tokens

Generate secure random tokens:

```bash
# Generate a random 32-character token
openssl rand -hex 16
```

Set them via environment variables or config:

```bash
DIST_ADMIN_TOKEN=$(openssl rand -hex 16)
DIST_UPLOAD_TOKEN=$(openssl rand -hex 16)
```

#### 2. Bind to Localhost

Only expose Dist through the reverse proxy:

```yaml
ports:
  - "127.0.0.1:8000:8000"  # Not 0.0.0.0:8000
```

#### 3. Set Primary Domain

Configure the correct public domain for iOS manifests and callbacks:

```bash
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

::: danger iOS Manifests
If `primary_domain` is wrong, iOS OTA installation will fail. The manifest plist contains download URLs that iOS uses to fetch the IPA file. These URLs must be reachable from the user's device.
:::

#### 4. Separate Upload Tokens

Issue different upload tokens for different CI/CD pipelines or team members:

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

This allows revoking individual tokens without disrupting other pipelines.

### Backup Strategy

#### What to Back Up

| Component | Path | Size | Frequency |
|-----------|------|------|-----------|
| SQLite database | `/data/dist.db` | Small (< 100 MB typically) | Daily |
| Uploaded files | `/app/uploads/` | Can be large | After each upload (or use S3) |
| Config file | `config.json` | Tiny | On change |

#### SQLite Backup

```bash
# Copy the database file (safe while Dist is running -- SQLite uses WAL mode)
cp /data/dist.db /backups/dist-$(date +%Y%m%d).db
```

#### Automated Backup Script

```bash
#!/bin/bash
BACKUP_DIR="/backups/dist"
DATE=$(date +%Y%m%d-%H%M)

mkdir -p "$BACKUP_DIR"

# Database
cp /path/to/data/dist.db "$BACKUP_DIR/dist-$DATE.db"

# Uploads (if using local storage)
tar czf "$BACKUP_DIR/uploads-$DATE.tar.gz" /path/to/uploads/

# Cleanup old backups (keep 30 days)
find "$BACKUP_DIR" -name "*.db" -mtime +30 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete
```

::: tip S3 Storage
If you use S3-compatible storage (R2, AWS S3, MinIO), uploaded files are already on a redundant storage backend. You only need to back up the SQLite database.
:::

### Monitoring

#### Health Check

Monitor the `/healthz` endpoint:

```bash
curl -sf http://localhost:8000/healthz || echo "Dist is down"
```

#### With Uptime Monitoring

Point your uptime monitoring service (UptimeRobot, Hetrix, etc.) at:

```
https://dist.example.com/healthz
```

Expected response: `{"ok": true}` with HTTP 200.

#### Log Monitoring

Dist logs to stdout. Use your container runtime's log driver to forward logs to your aggregation system:

```yaml
services:
  dist:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### Full Production Docker Compose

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

### Next Steps

- [Docker Deployment](#docker) -- Docker basics and configuration
- [Configuration Reference](#configuration) -- All settings
- [Troubleshooting](/en/dist/troubleshooting/) -- Common production issues

---

## Configuration Reference {#configuration}

Dist can be configured through a `config.json` file, environment variables, or the admin panel (for runtime settings like storage and Apple API).

### Configuration Precedence

1. **Environment variables** -- Highest priority, override everything
2. **config.json file** -- Loaded at startup
3. **Default values** -- Used when nothing is specified

### Config File

Create a `config.json` in the working directory (or mount it in Docker):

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

### Server Settings

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `server.port` | string | `"8000"` | HTTP listen port |
| `server.primary_domain` | string | `"http://localhost:8000"` | Public URL used in manifests, callbacks, and download links |
| `server.secondary_domains` | string[] | `[]` | Additional domains (CDN, alternate access) |
| `server.organization` | string | `"Dist Distribution"` | Organization name shown in iOS mobile config profiles |
| `server.bundle_id_prefix` | string | `""` | Bundle ID prefix for generated profiles |
| `server.data_dir` | string | `"data"` | Directory for SQLite database |
| `server.db_path` | string | `"data/dist.db"` | Explicit database file path |
| `server.dev_proxy_front` | string | `""` | Vite dev server URL for public page (development only) |
| `server.dev_proxy_admin` | string | `""` | Vite dev server URL for admin panel (development only) |

::: warning Primary Domain
The `primary_domain` setting is critical for iOS OTA distribution. It must be the HTTPS URL that end users access. iOS manifest files use this URL for download links, and UDID callbacks redirect to this domain.
:::

### Authentication

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `auth.upload_tokens` | string[] | `["dev-upload-token"]` | Tokens for the upload API |
| `auth.admin_tokens` | string[] | `["dev-admin-token"]` | Tokens for the admin API (includes upload permission) |

::: danger Change Default Tokens
The default tokens (`dev-upload-token` and `dev-admin-token`) are for development only. Always change them before deploying to production.
:::

Multiple tokens are supported for each scope, allowing you to issue different tokens to different CI/CD pipelines or team members and revoke them individually.

### Environment Variables

Override any config value with environment variables:

| Variable | Config Equivalent | Description |
|----------|-------------------|-------------|
| `DIST_PORT` | `server.port` | HTTP listen port |
| `DIST_DATA_DIR` | `server.data_dir` | Database directory |
| `DIST_PRIMARY_DOMAIN` | `server.primary_domain` | Public domain URL |
| `DIST_ADMIN_TOKEN` | `auth.admin_tokens[0]` | Admin token (replaces the first token) |
| `DIST_UPLOAD_TOKEN` | `auth.upload_tokens[0]` | Upload token (replaces the first token) |

Example:

```bash
DIST_PORT=9000 \
DIST_PRIMARY_DOMAIN=https://dist.example.com \
DIST_ADMIN_TOKEN=secure-random-token \
./dist
```

### Storage Configuration

#### Local Storage (Default)

Files are stored at `uploads/{product_id}/{variant_id}/{release_id}/filename.ext` relative to the working directory. No additional configuration needed.

#### S3-Compatible Storage

Configure S3 storage in the admin panel under **Settings > Storage**, or via the API:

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

Supported providers:
- **Cloudflare R2** -- No egress fees, S3-compatible
- **AWS S3** -- Standard S3
- **MinIO** -- Self-hosted S3-compatible storage
- Any S3-compatible provider

::: tip Upload Domain
If your primary domain has CDN limits on file size, configure `upload_domain` as a separate domain that bypasses CDN restrictions for large file uploads.
:::

### Apple Developer API

Configure Apple Developer API credentials for automatic device registration. Set these in the admin panel under **Settings > Apple Developer API**, or via the API:

| Field | Description |
|-------|-------------|
| `apple_key_id` | API Key ID from App Store Connect |
| `apple_issuer_id` | Issuer ID (UUID format) |
| `apple_private_key` | PEM-format private key content |
| `apple_team_id` | Apple Developer Team ID |

See [iOS Distribution](/en/dist/distribution/#ios) for setup instructions.

### Database

Dist uses SQLite via GORM. The database file is created automatically at the configured `db_path`. Migrations run automatically on startup.

::: info Backup
To back up Dist, copy the SQLite database file and the `uploads/` directory. For S3 storage, only the database file needs local backup.
:::

### Development Settings

For local development with hot reload:

```json
{
  "server": {
    "dev_proxy_front": "http://localhost:5173",
    "dev_proxy_admin": "http://localhost:5174"
  }
}
```

When `dev_proxy_front` or `dev_proxy_admin` is set, Dist proxies requests to the Vite development server instead of serving the embedded frontend. This enables hot module replacement during development.

### Next Steps

- [Docker Deployment](#docker) -- Docker configuration and volumes
- [Production Deployment](#production) -- Reverse proxy and security hardening
- [API Overview](/en/dist/api/) -- API authentication details
