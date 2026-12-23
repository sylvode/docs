---
title: Bereitstellung & Konfiguration
---

# Bereitstellung & Konfiguration

---

## Docker-Deployment {#docker}

Dist wird als einzelnes Docker-Image ausgeliefert, das das Go-Binary mit eingebettetem Frontend enthält. Es werden keine zusätzlichen Container benötigt -- einfach Volumes für persistente Daten einbinden.

### Schnellstart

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

Eine `docker-compose.yml` erstellen:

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

Eine `.env`-Datei neben der Compose-Datei erstellen:

```bash
DIST_ADMIN_TOKEN=your-secure-admin-token
DIST_UPLOAD_TOKEN=your-secure-upload-token
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

Dienst starten:

```bash
docker compose up -d
```

### Volumes

| Einhängepunkt | Zweck | Backup erforderlich |
|--------------|-------|---------------------|
| `/data` | SQLite-Datenbank | Ja |
| `/app/uploads` | Hochgeladene Binärdateien | Ja (außer bei S3) |
| `/app/config.json` | Konfigurationsdatei (optional) | Ja |

::: warning Datenpersistenz
Ohne Volume-Einbindungen gehen alle Daten verloren, wenn der Container neu erstellt wird. Für den Produktionseinsatz immer `/data` und `/app/uploads` einbinden.
:::

### Konfigurationsdatei verwenden

Konfigurationsdatei für vollständige Kontrolle einbinden:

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

Dist stellt einen Health-Endpunkt unter `/healthz` bereit:

```bash
curl http://localhost:8000/healthz
# {"ok": true}
```

Das obige Docker-Compose-Beispiel enthält eine Health-Check-Konfiguration. Für Orchestratoren wie Kubernetes oder Nomad diesen Endpunkt für Liveness- und Readiness-Probes verwenden.

### Multi-Architektur

Das Docker-Image von Dist unterstützt sowohl `linux/amd64` als auch `linux/arm64`. Docker pullt automatisch die richtige Architektur für den Host.

Um Multi-Architektur-Images selbst zu bauen:

```bash
./scripts/docker-build.sh
```

Dabei wird Docker Buildx verwendet, um Images für beide Architekturen zu erstellen.

### Ressourcenanforderungen

Dist ist leichtgewichtig:

| Ressource | Minimum | Empfohlen |
|-----------|---------|-----------|
| CPU | 1 Kern | 2 Kerne |
| RAM | 64 MB | 256 MB |
| Speicher | 100 MB (App) | Abhängig von hochgeladenen Dateien |

Die SQLite-Datenbank und das Go-Binary haben minimalen Overhead. Die Ressourcennutzung skaliert hauptsächlich mit Upload-Speicher und gleichzeitigen Verbindungen.

### Protokolle

Container-Protokolle anzeigen:

```bash
docker logs -f dist
```

Dist protokolliert im strukturierten Format nach stdout, kompatibel mit Log-Aggregations-Tools.

### Aktualisieren

```bash
docker compose pull
docker compose up -d
```

::: tip Zero-Downtime-Updates
Dist startet schnell (< 1 Sekunde). Für nahezu unterbrechungsfreie Updates einen Reverse-Proxy-Health-Check verwenden, der Traffic automatisch zum neuen Container leitet, sobald er den Health-Check besteht.
:::

### Nächste Schritte

- [Produktions-Deployment](#production) -- Reverse Proxy, TLS und Sicherheit
- [Konfigurationsreferenz](#configuration) -- Alle Konfigurationsoptionen
- [Fehlerbehebung](/de/dist/troubleshooting/) -- Häufige Docker-Probleme

---

## Produktions-Deployment {#production}

Diese Anleitung behandelt alles, was für den Betrieb von Dist in einer Produktionsumgebung benötigt wird: Reverse Proxy mit TLS, sichere Token-Konfiguration, Backup-Strategie und Monitoring.

### Architektur

```mermaid
graph LR
    USER["Benutzer / CI-Pipeline"]
    PROXY["Reverse Proxy<br/>Nginx / Caddy<br/>TLS-Terminierung"]
    DIST["Dist-Server<br/>:8000"]
    DB["SQLite<br/>/data/dist.db"]
    STORAGE["Dateispeicher<br/>Lokal oder S3/R2"]

    USER -->|HTTPS :443| PROXY
    PROXY -->|HTTP :8000| DIST
    DIST --> DB
    DIST --> STORAGE
```

### Reverse-Proxy-Setup

#### Caddy (Empfohlen)

Caddy erhält und erneuert automatisch TLS-Zertifikate von Let's Encrypt:

```
dist.example.com {
    reverse_proxy localhost:8000
}
```

Das war's. Caddy verarbeitet HTTPS, HTTP/2 und Zertifikatsverwaltung automatisch.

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

        # Große Datei-Uploads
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
`client_max_body_size` groß genug für die größten Builds setzen. IPA- und APK-Dateien können Hunderte von Megabytes groß sein. Das obige Beispiel erlaubt bis zu 2 GB.
:::

#### TLS-Zertifikat beziehen

Mit Certbot und Nginx:

```bash
sudo certbot --nginx -d dist.example.com
```

Mit Certbot standalone:

```bash
sudo certbot certonly --standalone -d dist.example.com
```

### Sicherheits-Checkliste

#### 1. Standard-Token ändern

Sichere zufällige Token generieren:

```bash
# Zufälligen 32-Zeichen-Token generieren
openssl rand -hex 16
```

Über Umgebungsvariablen oder Konfiguration setzen:

```bash
DIST_ADMIN_TOKEN=$(openssl rand -hex 16)
DIST_UPLOAD_TOKEN=$(openssl rand -hex 16)
```

#### 2. An Localhost binden

Dist nur über den Reverse Proxy zugänglich machen:

```yaml
ports:
  - "127.0.0.1:8000:8000"  # Nicht 0.0.0.0:8000
```

#### 3. Primary Domain setzen

Die korrekte öffentliche Domain für iOS-Manifeste und Callbacks konfigurieren:

```bash
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

::: danger iOS-Manifeste
Wenn `primary_domain` falsch ist, schlägt iOS OTA-Installation fehl. Das Manifest-Plist enthält Download-URLs, die iOS zum Abrufen der IPA-Datei verwendet. Diese URLs müssen vom Gerät des Benutzers erreichbar sein.
:::

#### 4. Separate Upload-Token

Verschiedene Upload-Token für verschiedene CI/CD-Pipelines oder Teammitglieder ausgeben:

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

Dies ermöglicht das Widerrufen einzelner Token, ohne andere Pipelines zu stören.

### Backup-Strategie

#### Was zu sichern ist

| Komponente | Pfad | Größe | Häufigkeit |
|-----------|------|-------|-----------|
| SQLite-Datenbank | `/data/dist.db` | Klein (typischerweise < 100 MB) | Täglich |
| Hochgeladene Dateien | `/app/uploads/` | Kann groß sein | Nach jedem Upload (oder S3 verwenden) |
| Konfigurationsdatei | `config.json` | Winzig | Bei Änderung |

#### SQLite-Backup

```bash
# Datenbankdatei kopieren (sicher während Dist läuft -- SQLite verwendet WAL-Modus)
cp /data/dist.db /backups/dist-$(date +%Y%m%d).db
```

#### Automatisches Backup-Skript

```bash
#!/bin/bash
BACKUP_DIR="/backups/dist"
DATE=$(date +%Y%m%d-%H%M)

mkdir -p "$BACKUP_DIR"

# Datenbank
cp /path/to/data/dist.db "$BACKUP_DIR/dist-$DATE.db"

# Uploads (bei lokalem Speicher)
tar czf "$BACKUP_DIR/uploads-$DATE.tar.gz" /path/to/uploads/

# Alte Backups bereinigen (30 Tage aufbewahren)
find "$BACKUP_DIR" -name "*.db" -mtime +30 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete
```

::: tip S3-Speicher
Bei S3-kompatiblem Speicher (R2, AWS S3, MinIO) befinden sich hochgeladene Dateien bereits auf einem redundanten Speicher-Backend. Es muss nur die SQLite-Datenbank lokal gesichert werden.
:::

### Monitoring

#### Health Check

Den `/healthz`-Endpunkt überwachen:

```bash
curl -sf http://localhost:8000/healthz || echo "Dist is down"
```

#### Mit Uptime-Monitoring

Den Uptime-Monitoring-Dienst (UptimeRobot, Hetrix, etc.) auf folgendes zeigen:

```
https://dist.example.com/healthz
```

Erwartete Antwort: `{"ok": true}` mit HTTP 200.

#### Log-Monitoring

Dist protokolliert nach stdout. Den Log-Treiber der Container-Runtime verwenden, um Logs an das Aggregationssystem weiterzuleiten:

```yaml
services:
  dist:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### Vollständiges Produktions-Docker-Compose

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

### Nächste Schritte

- [Docker-Deployment](#docker) -- Docker-Grundlagen und Konfiguration
- [Konfigurationsreferenz](#configuration) -- Alle Einstellungen
- [Fehlerbehebung](/de/dist/troubleshooting/) -- Häufige Produktionsprobleme

---

## Konfigurationsreferenz {#configuration}

Dist kann über eine `config.json`-Datei, Umgebungsvariablen oder das Admin-Panel (für Laufzeiteinstellungen wie Speicher und Apple API) konfiguriert werden.

### Konfigurationsvorrang

1. **Umgebungsvariablen** -- Höchste Priorität, überschreiben alles
2. **config.json-Datei** -- Beim Start geladen
3. **Standardwerte** -- Verwendet, wenn nichts angegeben ist

### Konfigurationsdatei

Eine `config.json` im Arbeitsverzeichnis erstellen (oder in Docker einbinden):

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

### Server-Einstellungen

| Schlüssel | Typ | Standard | Beschreibung |
|-----------|-----|---------|-------------|
| `server.port` | string | `"8000"` | HTTP-Listen-Port |
| `server.primary_domain` | string | `"http://localhost:8000"` | Öffentliche URL für Manifeste, Callbacks und Download-Links |
| `server.secondary_domains` | string[] | `[]` | Zusätzliche Domains (CDN, alternativer Zugriff) |
| `server.organization` | string | `"Dist Distribution"` | Organisationsname in iOS Mobile-Config-Profilen angezeigt |
| `server.bundle_id_prefix` | string | `""` | Bundle-ID-Präfix für generierte Profile |
| `server.data_dir` | string | `"data"` | Verzeichnis für SQLite-Datenbank |
| `server.db_path` | string | `"data/dist.db"` | Expliziter Datenbankdatei-Pfad |
| `server.dev_proxy_front` | string | `""` | Vite-Dev-Server-URL für öffentliche Seite (nur Entwicklung) |
| `server.dev_proxy_admin` | string | `""` | Vite-Dev-Server-URL für Admin-Panel (nur Entwicklung) |

::: warning Primary Domain
Die Einstellung `primary_domain` ist kritisch für iOS OTA-Distribution. Es muss die HTTPS-URL sein, auf die Endbenutzer zugreifen. iOS-Manifest-Dateien verwenden diese URL für Download-Links, und UDID-Callbacks leiten auf diese Domain um.
:::

### Authentifizierung

| Schlüssel | Typ | Standard | Beschreibung |
|-----------|-----|---------|-------------|
| `auth.upload_tokens` | string[] | `["dev-upload-token"]` | Token für die Upload-API |
| `auth.admin_tokens` | string[] | `["dev-admin-token"]` | Token für die Admin-API (inkl. Upload-Berechtigung) |

::: danger Standard-Token ändern
Die Standard-Token (`dev-upload-token` und `dev-admin-token`) sind nur für die Entwicklung. Vor dem Produktions-Deployment immer ändern.
:::

Für jeden Scope werden mehrere Token unterstützt, sodass verschiedene Token an verschiedene CI/CD-Pipelines oder Teammitglieder ausgegeben und einzeln widerrufen werden können.

### Umgebungsvariablen

Konfigurationswerte mit Umgebungsvariablen überschreiben:

| Variable | Konfig-Äquivalent | Beschreibung |
|----------|------------------|-------------|
| `DIST_PORT` | `server.port` | HTTP-Listen-Port |
| `DIST_DATA_DIR` | `server.data_dir` | Datenbankverzeichnis |
| `DIST_PRIMARY_DOMAIN` | `server.primary_domain` | Öffentliche Domain-URL |
| `DIST_ADMIN_TOKEN` | `auth.admin_tokens[0]` | Admin-Token (ersetzt den ersten Token) |
| `DIST_UPLOAD_TOKEN` | `auth.upload_tokens[0]` | Upload-Token (ersetzt den ersten Token) |

Beispiel:

```bash
DIST_PORT=9000 \
DIST_PRIMARY_DOMAIN=https://dist.example.com \
DIST_ADMIN_TOKEN=secure-random-token \
./dist
```

### Speicher-Konfiguration

#### Lokaler Speicher (Standard)

Dateien werden unter `uploads/{product_id}/{variant_id}/{release_id}/filename.ext` relativ zum Arbeitsverzeichnis gespeichert. Keine zusätzliche Konfiguration erforderlich.

#### S3-kompatibler Speicher

S3-Speicher im Admin-Panel unter **Einstellungen > Speicher** oder über die API konfigurieren:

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

Unterstützte Provider:
- **Cloudflare R2** -- Keine Egress-Gebühren, S3-kompatibel
- **AWS S3** -- Standard-S3
- **MinIO** -- Selbst gehosteter S3-kompatibler Speicher
- Jeder S3-kompatible Provider

::: tip Upload-Domain
Wenn die primäre Domain CDN-Limits für Dateigrößen hat, eine separate `upload_domain` konfigurieren, die CDN-Beschränkungen für große Datei-Uploads umgeht.
:::

### Apple Developer API

Apple Developer API-Zugangsdaten für automatische Geräteregistrierung konfigurieren. Im Admin-Panel unter **Einstellungen > Apple Developer API** oder über die API setzen:

| Feld | Beschreibung |
|------|-------------|
| `apple_key_id` | API-Schlüssel-ID aus App Store Connect |
| `apple_issuer_id` | Aussteller-ID (UUID-Format) |
| `apple_private_key` | PEM-Format privater Schlüsselinhalt |
| `apple_team_id` | Apple Developer Team-ID |

Setup-Anweisungen finden sich in der [iOS-Distribution](/de/dist/distribution/#ios).

### Datenbank

Dist verwendet SQLite via GORM. Die Datenbankdatei wird automatisch am konfigurierten `db_path` erstellt. Migrationen werden automatisch beim Start ausgeführt.

::: info Backup
Für ein Dist-Backup die SQLite-Datenbankdatei und das `uploads/`-Verzeichnis kopieren. Bei S3-Speicher muss nur die Datenbankdatei lokal gesichert werden.
:::

### Entwicklungseinstellungen

Für lokale Entwicklung mit Hot-Reload:

```json
{
  "server": {
    "dev_proxy_front": "http://localhost:5173",
    "dev_proxy_admin": "http://localhost:5174"
  }
}
```

Wenn `dev_proxy_front` oder `dev_proxy_admin` gesetzt ist, leitet Dist Anfragen an den Vite-Entwicklungsserver weiter, anstatt das eingebettete Frontend bereitzustellen. Dies ermöglicht Hot-Module-Replacement während der Entwicklung.

### Nächste Schritte

- [Docker-Deployment](#docker) -- Docker-Konfiguration und Volumes
- [Produktions-Deployment](#production) -- Reverse Proxy und Sicherheitshärtung
- [API-Übersicht](/de/dist/api/) -- API-Authentifizierungsdetails
