---
title: 배포 및 구성
---

# 배포 및 구성

---

## Docker 배포 {#docker}

Dist는 임베디드 프론트엔드가 포함된 Go 바이너리를 담은 단일 Docker 이미지로 제공됩니다. 추가 컨테이너가 필요 없습니다 -- 영구 데이터를 위한 볼륨만 마운트하면 됩니다.

### 빠른 시작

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

`docker-compose.yml`을 생성합니다:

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

컴포즈 파일 옆에 `.env` 파일을 생성합니다:

```bash
DIST_ADMIN_TOKEN=your-secure-admin-token
DIST_UPLOAD_TOKEN=your-secure-upload-token
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

서비스를 시작합니다:

```bash
docker compose up -d
```

### 볼륨

| 마운트 포인트 | 목적 | 백업 필요 여부 |
|-------------|------|--------------|
| `/data` | SQLite 데이터베이스 | 예 |
| `/app/uploads` | 업로드된 바이너리 파일 | 예 (S3 사용 시 불필요) |
| `/app/config.json` | 설정 파일 (선택 사항) | 예 |

::: warning 데이터 지속성
볼륨 마운트 없이는 컨테이너가 재생성될 때 모든 데이터가 손실됩니다. 프로덕션 사용 시에는 항상 `/data`와 `/app/uploads`를 마운트하세요.
:::

### 설정 파일 사용

완전한 제어를 위해 설정 파일을 마운트합니다:

```yaml
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
      - ./config.json:/app/config.json:ro
```

### 헬스 체크

Dist는 `/healthz`에서 헬스 엔드포인트를 제공합니다:

```bash
curl http://localhost:8000/healthz
# {"ok": true}
```

위의 Docker Compose 예제에는 헬스 체크 설정이 포함되어 있습니다. Kubernetes나 Nomad 같은 오케스트레이터의 경우 이 엔드포인트를 활성/준비 프로브로 사용하세요.

### 멀티 아키텍처

Dist의 Docker 이미지는 `linux/amd64`와 `linux/arm64` 모두를 지원합니다. Docker는 호스트에 맞는 아키텍처를 자동으로 가져옵니다.

직접 멀티 아키텍처 이미지를 빌드하려면:

```bash
./scripts/docker-build.sh
```

이 명령은 Docker Buildx를 사용하여 두 아키텍처 모두를 위한 이미지를 생성합니다.

### 리소스 요구 사항

Dist는 경량입니다:

| 리소스 | 최소 | 권장 |
|--------|------|------|
| CPU | 1 코어 | 2 코어 |
| RAM | 64 MB | 256 MB |
| 디스크 | 100 MB (앱) | 업로드된 파일에 따라 다름 |

SQLite 데이터베이스와 Go 바이너리는 최소한의 오버헤드를 가집니다. 리소스 사용량은 주로 업로드 스토리지와 동시 연결 수에 따라 달라집니다.

### 로그

컨테이너 로그 보기:

```bash
docker logs -f dist
```

Dist는 로그 집계 도구와 호환되는 구조화된 형식으로 stdout에 로그를 기록합니다.

### 업데이트

```bash
docker compose pull
docker compose up -d
```

::: tip 무중단 업데이트
Dist는 빠르게 시작됩니다 (< 1초). 거의 무중단 업데이트를 위해 리버스 프록시 헬스 체크를 사용하면 새 컨테이너가 헬스 체크를 통과하는 즉시 트래픽이 자동으로 라우팅됩니다.
:::

### 다음 단계

- [프로덕션 배포](#production) -- 리버스 프록시, TLS, 보안
- [설정 레퍼런스](#configuration) -- 모든 설정 옵션
- [문제 해결](/ko/dist/troubleshooting/) -- 일반적인 Docker 문제

---

## 프로덕션 배포 {#production}

이 가이드는 Dist를 프로덕션 환경에서 실행하는 데 필요한 모든 것을 다룹니다: TLS가 있는 리버스 프록시, 보안 토큰 설정, 백업 전략, 모니터링.

### 아키텍처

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

### 리버스 프록시 설정

#### Caddy (권장)

Caddy는 Let's Encrypt에서 TLS 인증서를 자동으로 획득하고 갱신합니다:

```
dist.example.com {
    reverse_proxy localhost:8000
}
```

이것으로 충분합니다. Caddy는 HTTPS, HTTP/2, 인증서 관리를 자동으로 처리합니다.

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
가장 큰 빌드에 맞게 `client_max_body_size`를 충분히 크게 설정하세요. IPA와 APK 파일은 수백 메가바이트가 될 수 있습니다. 위 예제는 최대 2 GB를 허용합니다.
:::

#### TLS 인증서 획득

Certbot으로 Nginx 사용:

```bash
sudo certbot --nginx -d dist.example.com
```

Certbot 단독 사용:

```bash
sudo certbot certonly --standalone -d dist.example.com
```

### 보안 체크리스트

#### 1. 기본 토큰 변경

보안 랜덤 토큰 생성:

```bash
# Generate a random 32-character token
openssl rand -hex 16
```

환경 변수나 설정으로 설정:

```bash
DIST_ADMIN_TOKEN=$(openssl rand -hex 16)
DIST_UPLOAD_TOKEN=$(openssl rand -hex 16)
```

#### 2. 로컬호스트에 바인딩

리버스 프록시를 통해서만 Dist를 노출합니다:

```yaml
ports:
  - "127.0.0.1:8000:8000"  # Not 0.0.0.0:8000
```

#### 3. 기본 도메인 설정

iOS 매니페스트와 콜백을 위한 올바른 공개 도메인 설정:

```bash
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

::: danger iOS 매니페스트
`primary_domain`이 잘못되면 iOS OTA 설치가 실패합니다. 매니페스트 plist에는 iOS가 IPA 파일을 가져오는 데 사용하는 다운로드 URL이 포함되어 있습니다. 이 URL은 사용자 기기에서 접근 가능해야 합니다.
:::

#### 4. 별도의 업로드 토큰

다른 CI/CD 파이프라인이나 팀원에게 다른 업로드 토큰을 발급합니다:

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

이를 통해 다른 파이프라인을 방해하지 않고 개별 토큰을 취소할 수 있습니다.

### 백업 전략

#### 백업 대상

| 구성 요소 | 경로 | 크기 | 빈도 |
|---------|------|------|------|
| SQLite 데이터베이스 | `/data/dist.db` | 소용량 (보통 < 100 MB) | 매일 |
| 업로드된 파일 | `/app/uploads/` | 크게 될 수 있음 | 각 업로드 후 (또는 S3 사용) |
| 설정 파일 | `config.json` | 매우 소용량 | 변경 시 |

#### SQLite 백업

```bash
# Copy the database file (safe while Dist is running -- SQLite uses WAL mode)
cp /data/dist.db /backups/dist-$(date +%Y%m%d).db
```

#### 자동화된 백업 스크립트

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

::: tip S3 스토리지
S3 호환 스토리지 (R2, AWS S3, MinIO)를 사용하는 경우 업로드된 파일은 이미 중복 스토리지 백엔드에 있습니다. SQLite 데이터베이스만 로컬 백업이 필요합니다.
:::

### 모니터링

#### 헬스 체크

`/healthz` 엔드포인트를 모니터링합니다:

```bash
curl -sf http://localhost:8000/healthz || echo "Dist is down"
```

#### 가동 시간 모니터링으로

업타임 모니터링 서비스 (UptimeRobot, Hetrix 등)를 다음 주소로 설정합니다:

```
https://dist.example.com/healthz
```

예상 응답: HTTP 200과 함께 `{"ok": true}`.

#### 로그 모니터링

Dist는 stdout에 로그를 기록합니다. 컨테이너 런타임의 로그 드라이버를 사용하여 집계 시스템으로 로그를 전달합니다:

```yaml
services:
  dist:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### 전체 프로덕션 Docker Compose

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

### 다음 단계

- [Docker 배포](#docker) -- Docker 기본 사항 및 설정
- [설정 레퍼런스](#configuration) -- 모든 설정
- [문제 해결](/ko/dist/troubleshooting/) -- 일반적인 프로덕션 문제

---

## 설정 레퍼런스 {#configuration}

Dist는 `config.json` 파일, 환경 변수 또는 관리 패널 (스토리지 및 Apple API와 같은 런타임 설정용)을 통해 설정할 수 있습니다.

### 설정 우선순위

1. **환경 변수** -- 최고 우선순위, 모든 것을 재정의
2. **config.json 파일** -- 시작 시 로드됨
3. **기본값** -- 아무것도 지정되지 않을 때 사용됨

### 설정 파일

작업 디렉토리에 `config.json`을 생성합니다 (또는 Docker에서 마운트):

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

### 서버 설정

| 키 | 타입 | 기본값 | 설명 |
|----|------|--------|------|
| `server.port` | string | `"8000"` | HTTP 수신 포트 |
| `server.primary_domain` | string | `"http://localhost:8000"` | 매니페스트, 콜백, 다운로드 링크에 사용되는 공개 URL |
| `server.secondary_domains` | string[] | `[]` | 추가 도메인 (CDN, 대체 액세스) |
| `server.organization` | string | `"Dist Distribution"` | iOS 모바일 설정 프로파일에 표시되는 조직 이름 |
| `server.bundle_id_prefix` | string | `""` | 생성된 프로파일의 번들 ID 접두사 |
| `server.data_dir` | string | `"data"` | SQLite 데이터베이스 디렉토리 |
| `server.db_path` | string | `"data/dist.db"` | 명시적 데이터베이스 파일 경로 |
| `server.dev_proxy_front` | string | `""` | 공개 페이지용 Vite 개발 서버 URL (개발 전용) |
| `server.dev_proxy_admin` | string | `""` | 관리 패널용 Vite 개발 서버 URL (개발 전용) |

::: warning 기본 도메인
`primary_domain` 설정은 iOS OTA 배포에 중요합니다. 최종 사용자가 접근하는 HTTPS URL이어야 합니다. iOS 매니페스트 파일은 IPA 파일 다운로드 링크에 이 URL을 사용하고 UDID 콜백은 이 도메인으로 리디렉션됩니다.
:::

### 인증

| 키 | 타입 | 기본값 | 설명 |
|----|------|--------|------|
| `auth.upload_tokens` | string[] | `["dev-upload-token"]` | 업로드 API를 위한 토큰 |
| `auth.admin_tokens` | string[] | `["dev-admin-token"]` | 관리 API를 위한 토큰 (업로드 권한 포함) |

::: danger 기본 토큰 변경
기본 토큰 (`dev-upload-token` 및 `dev-admin-token`)은 개발 전용입니다. 프로덕션에 배포하기 전에 항상 변경하세요.
:::

각 범위에 대해 여러 토큰이 지원되므로 다른 CI/CD 파이프라인이나 팀원에게 다른 토큰을 발급하고 개별적으로 취소할 수 있습니다.

### 환경 변수

환경 변수로 모든 설정 값을 재정의합니다:

| 변수 | 설정 동등 | 설명 |
|------|---------|------|
| `DIST_PORT` | `server.port` | HTTP 수신 포트 |
| `DIST_DATA_DIR` | `server.data_dir` | 데이터베이스 디렉토리 |
| `DIST_PRIMARY_DOMAIN` | `server.primary_domain` | 공개 도메인 URL |
| `DIST_ADMIN_TOKEN` | `auth.admin_tokens[0]` | 관리 토큰 (첫 번째 토큰을 대체) |
| `DIST_UPLOAD_TOKEN` | `auth.upload_tokens[0]` | 업로드 토큰 (첫 번째 토큰을 대체) |

예제:

```bash
DIST_PORT=9000 \
DIST_PRIMARY_DOMAIN=https://dist.example.com \
DIST_ADMIN_TOKEN=secure-random-token \
./dist
```

### 스토리지 설정

#### 로컬 스토리지 (기본값)

파일은 작업 디렉토리를 기준으로 `uploads/{product_id}/{variant_id}/{release_id}/filename.ext`에 저장됩니다. 추가 설정이 필요 없습니다.

#### S3 호환 스토리지

관리 패널의 **설정 > 스토리지** 아래에서 S3 스토리지를 설정하거나 API를 통해 설정합니다:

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

지원되는 프로바이더:
- **Cloudflare R2** -- 이그레스 비용 없음, S3 호환
- **AWS S3** -- 표준 S3
- **MinIO** -- 셀프호스팅 S3 호환 스토리지
- 모든 S3 호환 프로바이더

::: tip 업로드 도메인
기본 도메인에 파일 크기에 대한 CDN 제한이 있는 경우 대용량 파일 업로드에 대한 CDN 제한을 우회하는 별도의 도메인으로 `upload_domain`을 설정합니다.
:::

### Apple Developer API

자동 기기 등록을 위한 Apple Developer API 자격 증명을 설정합니다. 관리 패널의 **설정 > Apple Developer API** 아래에서 설정하거나 API를 통해 설정합니다:

| 필드 | 설명 |
|------|------|
| `apple_key_id` | App Store Connect의 API 키 ID |
| `apple_issuer_id` | 발급자 ID (UUID 형식) |
| `apple_private_key` | PEM 형식 개인 키 내용 |
| `apple_team_id` | Apple Developer 팀 ID |

설정 지침은 [iOS 배포](/ko/dist/distribution/#ios)를 참조하세요.

### 데이터베이스

Dist는 GORM을 통해 SQLite를 사용합니다. 데이터베이스 파일은 설정된 `db_path`에 자동으로 생성됩니다. 마이그레이션은 시작 시 자동으로 실행됩니다.

::: info 백업
Dist를 백업하려면 SQLite 데이터베이스 파일과 `uploads/` 디렉토리를 복사합니다. S3 스토리지의 경우 데이터베이스 파일만 로컬 백업이 필요합니다.
:::

### 개발 설정

핫 리로드가 있는 로컬 개발을 위해:

```json
{
  "server": {
    "dev_proxy_front": "http://localhost:5173",
    "dev_proxy_admin": "http://localhost:5174"
  }
}
```

`dev_proxy_front` 또는 `dev_proxy_admin`이 설정되면 Dist는 내장된 프론트엔드를 제공하는 대신 Vite 개발 서버로 요청을 프록시합니다. 이를 통해 개발 중에 핫 모듈 교체가 가능합니다.

### 다음 단계

- [Docker 배포](#docker) -- Docker 설정 및 볼륨
- [프로덕션 배포](#production) -- 리버스 프록시 및 보안 강화
- [API 개요](/ko/dist/api/) -- API 인증 세부 사항
