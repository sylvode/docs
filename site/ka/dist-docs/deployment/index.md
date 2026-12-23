---
title: განთავსება და კონფიგურაცია
---

# განთავსება და კონფიგურაცია

---

## Docker განასახება {#docker}

Dist ერთ Docker image-ად გამოდის, რომელიც embedded frontend-ით Go ბინარულს შეიცავს. დამატებითი კონტეინერები არ სჭირდება -- უბრალოდ მდგრადი მონაცემებისთვის volume-ები mount-ი.

### სწრაფი დაწყება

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

შექმენით `docker-compose.yml`:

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

შექმენით `.env` ფაილი compose ფაილის გვერდით:

```bash
DIST_ADMIN_TOKEN=your-secure-admin-token
DIST_UPLOAD_TOKEN=your-secure-upload-token
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

სერვისის გაშვება:

```bash
docker compose up -d
```

### Volume-ები

| Mount Point | მიზანი | Backup სავალდებულოა |
|-------------|--------|-------------------|
| `/data` | SQLite მონაცემთა ბაზა | დიახ |
| `/app/uploads` | ატვირთული ბინარული ფაილები | დიახ (S3-ის გამოყენების გარდა) |
| `/app/config.json` | კონფიგურაციის ფაილი (optional) | დიახ |

::: warning მონაცემთა მდგრადობა
Volume mount-ების გარეშე კონტეინერის ხელახლა შექმნისას ყველა მონაცემი იკარგება. Production გამოყენებისთვის ყოველთვის mount-ი `/data` და `/app/uploads`.
:::

### Config ფაილის გამოყენება

Config ფაილის mount-ი სრული კონტროლისთვის:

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

Dist health endpoint-ს `/healthz`-ზე ექსპოზდებს:

```bash
curl http://localhost:8000/healthz
# {"ok": true}
```

ზემოაღნიშნული Docker Compose მაგალითი health check კონფიგურაციას შეიცავს. Kubernetes ან Nomad-ის მსგავსი orchestrator-ებისთვის ამ endpoint-ს liveness და readiness probe-ებისთვის გამოიყენეთ.

### მრავალ-არქიტექტურიანი

Dist-ს Docker image `linux/amd64`-სა და `linux/arm64`-ს მხარს უჭერს. Docker ავტომატურად host-ისთვის სწორ არქიტექტურას გამოიყვანს.

საკუთარი მრავალ-არქიტექტურიანი image-ების build-ისთვის:

```bash
./scripts/docker-build.sh
```

ეს Docker Buildx-ს ორივე არქიტექტურისთვის image-ების შესაქმნელად გამოიყენებს.

### რესურსების მოთხოვნები

Dist მსუბუქია:

| რესურსი | მინიმუმი | სასურველი |
|---------|---------|----------|
| CPU | 1 core | 2 cores |
| RAM | 64 MB | 256 MB |
| Disk | 100 MB (app) | ატვირთული ფაილებზეა დამოკიდებული |

SQLite მონაცემთა ბაზასა და Go ბინარულს მინიმალური overhead-ი აქვს. რესურსების მოხმარება ძირითადად upload storage-სა და კონკურენტულ კავშირებთან ერთად იზრდება.

### ლოგები

კონტეინერის ლოგების ნახვა:

```bash
docker logs -f dist
```

Dist stdout-ზე სტრუქტურირებული ფორმატით ლოგს გამოაქვს, log aggregation ინსტრუმენტებთან თავსებადი.

### განახლება

```bash
docker compose pull
docker compose up -d
```

::: tip Zero-Downtime განახლებები
Dist სწრაფად (< 1 წამში) სტარტდება. near-zero-downtime განახლებებისთვის გამოიყენეთ reverse proxy health check, რომელიც ახალ კონტეინერზე ტრაფიკს ავტომატურად გადამისამართებს health check-ის გავლის შემდეგ.
:::

### შემდეგი ნაბიჯები

- [Production განასახება](#production) -- Reverse proxy, TLS და უსაფრთხოება
- [კონფიგურაციის ცნობარი](#configuration) -- ყველა კონფიგურაციის პარამეტრი
- [პრობლემების მოგვარება](/ka/dist/troubleshooting/) -- გავრცელებული Docker პრობლემები

---

## Production განასახება {#production}

ეს სახელმძღვანელო production გარემოში Dist-ს გასაშვებად საჭირო ყველაფერს მოიცავს: reverse proxy TLS-ით, უსაფრთხო token-ის კონფიგურაცია, backup სტრატეგია და მონიტორინგი.

### არქიტექტურა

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

### Reverse Proxy კონფიგურაცია

#### Caddy (სასურველია)

Caddy Let's Encrypt-იდან TLS სერთიფიკატებს ავტომატურად იღებს და განაახლებს:

```
dist.example.com {
    reverse_proxy localhost:8000
}
```

ეს ყველაფერია. Caddy HTTPS-ს, HTTP/2-ს და სერთიფიკატების მართვას ავტომატურად ამუშავებს.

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
`client_max_body_size` დააყენეთ საკმარისად დიდი თქვენი უდიდესი build-ებისთვის. IPA და APK ფაილები ასეულობით მეგაბაიტი შეიძლება იყოს. ზემოაღნიშნული მაგალითი 2 GB-მდე იძლევა.
:::

#### TLS სერთიფიკატის მიღება

Certbot-ის Nginx-ით გამოყენება:

```bash
sudo certbot --nginx -d dist.example.com
```

Certbot standalone-ის გამოყენება:

```bash
sudo certbot certonly --standalone -d dist.example.com
```

### უსაფრთხოების Checklist

#### 1. ნაგულისხმევი Token-ების შეცვლა

გენერირეთ უსაფრთხო რანდომული token-ები:

```bash
# Generate a random 32-character token
openssl rand -hex 16
```

გარემოს ცვლადებით ან config-ით დაყენება:

```bash
DIST_ADMIN_TOKEN=$(openssl rand -hex 16)
DIST_UPLOAD_TOKEN=$(openssl rand -hex 16)
```

#### 2. Localhost-ზე Bind

Dist მხოლოდ reverse proxy-ს მეშვეობით ექსპოზდება:

```yaml
ports:
  - "127.0.0.1:8000:8000"  # Not 0.0.0.0:8000
```

#### 3. Primary Domain-ის დაყენება

iOS manifest-ებისა და callback-ებისთვის სწორი საჯარო დომენის კონფიგურაცია:

```bash
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

::: danger iOS Manifest-ები
`primary_domain`-ი არასწორია, iOS OTA ინსტალაცია ვერ მოხდება. Manifest plist ჩამოტვირთვის URL-ებს შეიცავს, iOS-ი IPA ფაილის გამოსატანად იყენებს. ეს URL-ები მომხმარებლის მოწყობილობიდან მიწვდომადი უნდა იყოს.
:::

#### 4. Upload Token-ების გამოყოფა

სხვადასხვა CI/CD pipeline-ებს ან გუნდის წევრებს სხვადასხვა upload token-ების გაცემა:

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

ეს სხვა pipeline-ების შეფერხების გარეშე ცალკეული token-ების გაუქმების საშუალებას იძლევა.

### Backup სტრატეგია

#### რისი Backup-ი სჭირდება

| კომპონენტი | Path | ზომა | სიხშირე |
|-----------|------|------|---------|
| SQLite მონაცემთა ბაზა | `/data/dist.db` | მცირე (ჩვეულებრივ < 100 MB) | ყოველდღე |
| ატვირთული ფაილები | `/app/uploads/` | შეიძლება დიდი იყოს | ყოველი ატვირთვის შემდეგ (ან S3-ის გამოყენება) |
| Config ფაილი | `config.json` | ძალიან მცირე | ცვლილებისას |

#### SQLite Backup

```bash
# Copy the database file (safe while Dist is running -- SQLite uses WAL mode)
cp /data/dist.db /backups/dist-$(date +%Y%m%d).db
```

#### ავტომატური Backup სკრიპტი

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
S3-compatible storage-ის (R2, AWS S3, MinIO) გამოყენებისას ატვირთული ფაილები უკვე სარეზერვო storage backend-ზეა. SQLite მონაცემთა ბაზის backup-ი მხოლოდ ლოკალურად სჭირდება.
:::

### მონიტორინგი

#### Health Check

`/healthz` endpoint-ის მონიტორინგი:

```bash
curl -sf http://localhost:8000/healthz || echo "Dist is down"
```

#### Uptime მონიტორინგით

Uptime მონიტორინგის სერვისი (UptimeRobot, Hetrix და სხვ.) მიმართეთ:

```
https://dist.example.com/healthz
```

მოსალოდნელი პასუხი: `{"ok": true}` HTTP 200-ით.

#### ლოგის მონიტორინგი

Dist stdout-ზე ლოგს გამოაქვს. კონტეინერის runtime-ის log driver გამოიყენეთ aggregation სისტემაში ლოგების გადასაგზავნად:

```yaml
services:
  dist:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### სრული Production Docker Compose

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

### შემდეგი ნაბიჯები

- [Docker განასახება](#docker) -- Docker ბაზები და კონფიგურაცია
- [კონფიგურაციის ცნობარი](#configuration) -- ყველა პარამეტრი
- [პრობლემების მოგვარება](/ka/dist/troubleshooting/) -- გავრცელებული production პრობლემები

---

## კონფიგურაციის ცნობარი {#configuration}

Dist `config.json` ფაილის, გარემოს ცვლადების ან admin panel-ის (runtime პარამეტრებისთვის, storage-ისა და Apple API-ის მსგავსი) მეშვეობით კონფიგურდება.

### კონფიგურაციის პრიორიტეტი

1. **გარემოს ცვლადები** -- უმაღლესი პრიორიტეტი, ყველაფერს გადაფარავს
2. **config.json ფაილი** -- სტარტის დროს იტვირთება
3. **ნაგულისხმევი მნიშვნელობები** -- გამოიყენება, როდესაც არაფერია მითითებული

### Config ფაილი

შექმენით `config.json` სამუშაო დირექტორიაში (ან Docker-ში mount-ი):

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

### სერვერის პარამეტრები

| გასაღები | ტიპი | ნაგულისხმევი | აღწერა |
|---------|------|-------------|--------|
| `server.port` | string | `"8000"` | HTTP listening პორტი |
| `server.primary_domain` | string | `"http://localhost:8000"` | საჯარო URL manifest-ებში, callback-ებსა და ჩამოტვირთვის ბმულებში გამოსაყენებლად |
| `server.secondary_domains` | string[] | `[]` | დამატებითი დომენები (CDN, ალტერნატიული წვდომა) |
| `server.organization` | string | `"Dist Distribution"` | iOS mobile config profile-ებში ნაჩვენები ორგანიზაციის სახელი |
| `server.bundle_id_prefix` | string | `""` | გენერირებული profile-ებისთვის bundle ID პრეფიქსი |
| `server.data_dir` | string | `"data"` | SQLite მონაცემთა ბაზის დირექტორია |
| `server.db_path` | string | `"data/dist.db"` | Explicit მონაცემთა ბაზის ფაილის path |
| `server.dev_proxy_front` | string | `""` | საჯარო გვერდის Vite dev სერვერის URL (მხოლოდ განვითარება) |
| `server.dev_proxy_admin` | string | `""` | Admin panel-ის Vite dev სერვერის URL (მხოლოდ განვითარება) |

::: warning Primary Domain
`primary_domain` პარამეტრი iOS OTA განაწილებისთვის კრიტიკულია. ეს უნდა იყოს HTTPS URL, რომელსაც მომხმარებლები წვდებიან. iOS manifest ფაილები ამ URL-ს ჩამოტვირთვის ბმულებისთვის იყენებს, და UDID callback-ები ამ დომენზე გადამისამართდება.
:::

### ავთენტიფიკაცია

| გასაღები | ტიპი | ნაგულისხმევი | აღწერა |
|---------|------|-------------|--------|
| `auth.upload_tokens` | string[] | `["dev-upload-token"]` | Upload API-ის Token-ები |
| `auth.admin_tokens` | string[] | `["dev-admin-token"]` | Admin API-ის Token-ები (upload ნებართვის ჩათვლით) |

::: danger ნაგულისხმევი Token-ების შეცვლა
ნაგულისხმევი token-ები (`dev-upload-token` და `dev-admin-token`) მხოლოდ განვითარებისთვისაა. production-ში განასახებამდე ყოველთვის შეცვალეთ.
:::

ყოველი scope-ისთვის მრავალი token-ი მხარდაჭერილია, სხვადასხვა CI/CD pipeline-ებს ან გუნდის წევრებს სხვადასხვა token-ების გაცემის და ცალ-ცალკე გაუქმების საშუალებას იძლევა.

### გარემოს ცვლადები

ნებისმიერი config მნიშვნელობის გარემოს ცვლადებით გადაფარვა:

| ცვლადი | Config-ის ეკვივალენტი | აღწერა |
|--------|----------------------|--------|
| `DIST_PORT` | `server.port` | HTTP listening პორტი |
| `DIST_DATA_DIR` | `server.data_dir` | მონაცემთა ბაზის დირექტორია |
| `DIST_PRIMARY_DOMAIN` | `server.primary_domain` | საჯარო დომენის URL |
| `DIST_ADMIN_TOKEN` | `auth.admin_tokens[0]` | Admin token (პირველ token-ს ცვლის) |
| `DIST_UPLOAD_TOKEN` | `auth.upload_tokens[0]` | Upload token (პირველ token-ს ცვლის) |

მაგალითი:

```bash
DIST_PORT=9000 \
DIST_PRIMARY_DOMAIN=https://dist.example.com \
DIST_ADMIN_TOKEN=secure-random-token \
./dist
```

### Storage კონფიგურაცია

#### ლოკალური Storage (ნაგულისხმევი)

ფაილები შენახულია `uploads/{product_id}/{variant_id}/{release_id}/filename.ext`-ში სამუშაო დირექტორიაზე შედარებით. დამატებითი კონფიგურაცია არ სჭირდება.

#### S3-Compatible Storage

Admin panel-ში **Settings > Storage**-ში ან API-ის მეშვეობით S3 storage-ის კონფიგურაცია:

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

მხარდაჭერილი პროვაიდერები:
- **Cloudflare R2** -- Egress გადასახადი არ არის, S3-compatible
- **AWS S3** -- სტანდარტული S3
- **MinIO** -- Self-hosted S3-compatible storage
- ნებისმიერი S3-compatible პროვაიდერი

::: tip Upload დომენი
თქვენი primary დომენი CDN-ს ფაილის ზომის შეზღუდვებს ემყარება, კონფიგურირეთ `upload_domain` ცალკე დომენად, რომელიც დიდი ფაილის ატვირთვებისთვის CDN შეზღუდვებს ავლის.
:::

### Apple Developer API

ავტომატური მოწყობილობის რეგისტრაციისთვის Apple Developer API სერთიფიკატების კონფიგურაცია. Admin panel-ში **Settings > Apple Developer API**-ში ან API-ის მეშვეობით დაყენება:

| ველი | აღწერა |
|------|--------|
| `apple_key_id` | App Store Connect-ის API Key ID |
| `apple_issuer_id` | Issuer ID (UUID ფორმატი) |
| `apple_private_key` | PEM-ფორმატის private key კონტენტი |
| `apple_team_id` | Apple Developer Team ID |

კონფიგურაციის ინსტრუქციებისთვის იხ. [iOS განაწილება](/ka/dist/distribution/#ios).

### მონაცემთა ბაზა

Dist SQLite-ს GORM-ის მეშვეობით იყენებს. მონაცემთა ბაზის ფაილი კონფიგურირებულ `db_path`-ზე ავტომატურად იქმნება. Migration-ები სტარტის დროს ავტომატურად გაშვდება.

::: info Backup
Dist-ს backup-ისთვის დააკოპირეთ SQLite მონაცემთა ბაზის ფაილი და `uploads/` დირექტორია. S3 storage-ის შემთხვევაში, ლოკალური backup-ი მხოლოდ მონაცემთა ბაზის ფაილს სჭირდება.
:::

### განვითარების პარამეტრები

ლოკალური განვითარებისთვის hot reload-ით:

```json
{
  "server": {
    "dev_proxy_front": "http://localhost:5173",
    "dev_proxy_admin": "http://localhost:5174"
  }
}
```

`dev_proxy_front` ან `dev_proxy_admin`-ის დაყენებისას Dist embedded frontend-ის ნაცვლად Vite dev სერვერზე მოთხოვნებს გადამისამართებს. ეს განვითარების დროს hot module replacement-ს ჩართავს.

### შემდეგი ნაბიჯები

- [Docker განასახება](#docker) -- Docker კონფიგურაცია და volume-ები
- [Production განასახება](#production) -- Reverse proxy და უსაფრთხოების გამაგრება
- [API მიმოხილვა](/ka/dist/api/) -- API ავთენტიფიკაციის დეტალები
