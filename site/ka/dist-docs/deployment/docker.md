---
title: Docker განასახება
description: "Dist-ს Docker-ისა და Docker Compose-ის მეშვეობით განასახება: კონტეინერის კონფიგურაცია, volume-ები, მრავალ-არქიტექტურიანი build-ები და health check-ები."
---

# Docker განასახება

Dist ერთ Docker image-ად გამოდის, რომელიც embedded frontend-ით Go ბინარულს შეიცავს. დამატებითი კონტეინერები არ სჭირდება -- უბრალოდ მდგრადი მონაცემებისთვის volume-ები mount-ი.

## სწრაფი დაწყება

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  dist/dist:latest
```

## Docker Compose

შექმენით `docker-compose.yml`:

```yaml
version: "3.8"

services:
  dist:
    image: dist/dist:latest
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

## Volume-ები

| Mount Point | მიზანი | Backup სავალდებულოა |
|-------------|--------|-------------------|
| `/data` | SQLite მონაცემთა ბაზა | დიახ |
| `/app/uploads` | ატვირთული ბინარული ფაილები | დიახ (S3-ის გამოყენების გარდა) |
| `/app/config.json` | კონფიგურაციის ფაილი (optional) | დიახ |

::: warning მონაცემთა მდგრადობა
Volume mount-ების გარეშე კონტეინერის ხელახლა შექმნისას ყველა მონაცემი იკარგება. Production გამოყენებისთვის ყოველთვის mount-ი `/data` და `/app/uploads`.
:::

## Config ფაილის გამოყენება

Config ფაილის mount-ი სრული კონტროლისთვის:

```yaml
services:
  dist:
    image: dist/dist:latest
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
      - ./config.json:/app/config.json:ro
```

## Health Check

Dist health endpoint-ს `/healthz`-ზე ექსპოზდებს:

```bash
curl http://localhost:8000/healthz
# {"ok": true}
```

ზემოაღნიშნული Docker Compose მაგალითი health check კონფიგურაციას შეიცავს. Kubernetes ან Nomad-ის მსგავსი orchestrator-ებისთვის ამ endpoint-ს liveness და readiness probe-ებისთვის გამოიყენეთ.

## მრავალ-არქიტექტურიანი

Dist-ს Docker image `linux/amd64`-სა და `linux/arm64`-ს მხარს უჭერს. Docker ავტომატურად host-ისთვის სწორ არქიტექტურას გამოიყვანს.

საკუთარი მრავალ-არქიტექტურიანი image-ების build-ისთვის:

```bash
./scripts/docker-build.sh
```

ეს Docker Buildx-ს ორივე არქიტექტურისთვის image-ების შესაქმნელად გამოიყენებს.

## რესურსების მოთხოვნები

Dist მსუბუქია:

| რესურსი | მინიმუმი | სასურველი |
|---------|---------|----------|
| CPU | 1 core | 2 cores |
| RAM | 64 MB | 256 MB |
| Disk | 100 MB (app) | ატვირთული ფაილებზეა დამოკიდებული |

SQLite მონაცემთა ბაზასა და Go ბინარულს მინიმალური overhead-ი აქვს. რესურსების მოხმარება ძირითადად upload storage-სა და კონკურენტულ კავშირებთან ერთად იზრდება.

## ლოგები

კონტეინერის ლოგების ნახვა:

```bash
docker logs -f dist
```

Dist stdout-ზე სტრუქტურირებული ფორმატით ლოგს გამოაქვს, log aggregation ინსტრუმენტებთან თავსებადი.

## განახლება

```bash
docker compose pull
docker compose up -d
```

::: tip Zero-Downtime განახლებები
Dist სწრაფად (< 1 წამში) სტარტდება. near-zero-downtime განახლებებისთვის გამოიყენეთ reverse proxy health check, რომელიც ახალ კონტეინერზე ტრაფიკს ავტომატურად გადამისამართებს health check-ის გავლის შემდეგ.
:::

## შემდეგი ნაბიჯები

- [Production განასახება](./production) -- Reverse proxy, TLS და უსაფრთხოება
- [კონფიგურაციის ცნობარი](../configuration/) -- ყველა კონფიგურაციის პარამეტრი
- [პრობლემების მოგვარება](../troubleshooting/) -- გავრცელებული Docker პრობლემები
