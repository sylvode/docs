---
title: 설치
description: "Docker, Docker Compose 또는 Go와 Node.js로 소스에서 빌드하여 Dist 설치."
---
# 설치

Dist는 Docker (권장)와 소스에서 빌드하는 두 가지 설치 방법을 지원합니다.

::: tip 권장사항
**Docker**는 시작하는 가장 빠른 방법입니다. 단일 명령으로 빌드 도구 없이 완전히 작동하는 Dist 인스턴스를 제공합니다.
:::

## 사전 요구사항

| 요구사항 | 최소 버전 | 비고 |
|---------|---------|------|
| Docker | 20.10+ | 또는 Podman 3.0+ |
| Go (소스 빌드만) | 1.25+ | Docker에는 불필요 |
| Node.js (소스 빌드만) | 20+ | 프론트엔드 빌드용 |
| 디스크 공간 | 100 MB | 업로드된 빌드 스토리지 추가 |

## 방법 1: Docker (권장)

공식 이미지를 풀하고 실행합니다:

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  ghcr.io/sylvode/dist:latest
```

`http://localhost:8000/admin`을 방문하고 기본 토큰 `dev-admin-token`으로 로그인합니다.

::: warning 보안
기본 토큰은 개발 전용입니다. Dist를 인터넷에 노출하기 전에 안전한 토큰을 설정하려면 [프로덕션 배포](/ko/dist/deployment/#production)를 참조하세요.
:::

### 영구 스토리지 사용

데이터베이스와 업로드된 파일을 위한 볼륨을 마운트합니다:

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### 사용자 정의 설정 사용

모든 설정에 대한 전체 제어를 위해 `config.json` 파일을 마운트합니다:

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

모든 사용 가능한 옵션은 [설정 레퍼런스](/ko/dist/deployment/#configuration)를 참조하세요.

### 환경 변수

설정 파일 없이 설정 값을 재정의합니다:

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

| 변수 | 설명 | 기본값 |
|------|------|--------|
| `DIST_PORT` | HTTP 포트 | `8000` |
| `DIST_DATA_DIR` | 데이터베이스 디렉토리 | `data` |
| `DIST_PRIMARY_DOMAIN` | 공개 도메인 URL | `http://localhost:8000` |
| `DIST_ADMIN_TOKEN` | 관리 토큰 | `dev-admin-token` |
| `DIST_UPLOAD_TOKEN` | 업로드 토큰 | `dev-upload-token` |

## 방법 2: Docker Compose

`docker-compose.yml`을 생성합니다:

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

서비스를 시작합니다:

```bash
docker compose up -d
```

## 방법 3: 소스에서 빌드

저장소를 클론합니다:

```bash
git clone https://github.com/sylvode/dist.git
cd dist
```

### Make 사용

Makefile이 전체 빌드를 자동화합니다:

```bash
make build   # 프론트엔드 + 백엔드 빌드
make run     # 서버 시작
```

### 수동 빌드

먼저 프론트엔드 애플리케이션을 빌드한 다음 Go 백엔드를 빌드합니다:

```bash
# 공개 다운로드 페이지 빌드
cd web/front && npm ci && npm run build && cd ../..

# 관리 패널 빌드
cd web/admin && npm ci && npm run build && cd ../..

# Go 바이너리 빌드
go build -o dist ./cmd/server
```

프론트엔드는 `internal/web/dist/`에 컴파일되고 `go:embed`를 통해 Go 바이너리에 내장됩니다. 결과 `dist` 바이너리는 완전히 독립적입니다.

### 바이너리 실행

```bash
./dist
```

Dist는 기본적으로 포트 8000에서 시작됩니다. SQLite 데이터베이스는 `data/` 디렉토리에 자동으로 생성됩니다.

## 설치 확인

브라우저에서 `http://localhost:8000/admin`을 열고 관리 토큰으로 로그인합니다. 관리 대시보드가 표시되어야 합니다.

헬스 엔드포인트를 확인합니다:

```bash
curl http://localhost:8000/healthz
```

예상 응답:

```json
{"ok": true}
```

## 다음 단계

- [빠른 시작](#quickstart) -- 5분 안에 첫 번째 빌드 업로드
- [설정 레퍼런스](/ko/dist/deployment/#configuration) -- 모든 설정 옵션
- [Docker 배포](/ko/dist/deployment/#docker) -- Docker Compose 및 멀티 아키텍처 빌드

---

## 빠른 시작 {#quickstart}

이 가이드는 Dist 시작, 제품 생성, 빌드 업로드, 다운로드 페이지 공유를 5분 이내에 안내합니다.

### 1단계: Dist 시작

```bash
docker run -d --name dist -p 8000:8000 ghcr.io/sylvode/dist:latest
```

브라우저에서 `http://localhost:8000/admin`을 엽니다. 기본 관리 토큰 `dev-admin-token`으로 로그인합니다.

### 2단계: 제품 생성

1. 관리 패널에서 사이드바의 **제품**을 클릭합니다.
2. **제품 생성**을 클릭합니다.
3. 제품 세부 정보를 입력합니다:
   - **이름**: 앱 이름 (예: "MyApp")
   - **슬러그**: URL 친화적인 식별자 (예: "myapp") -- 다운로드 페이지 URL이 됩니다
   - **설명**: 앱에 대한 간략한 설명
4. **저장**을 클릭합니다.

### 3단계: 변형 추가

변형은 플랫폼별 빌드 대상을 나타냅니다. 각 제품은 여러 변형 (iOS, Android, macOS 등)을 가질 수 있습니다.

1. 방금 생성한 제품을 엽니다.
2. **변형 추가**를 클릭합니다.
3. 변형을 설정합니다:
   - **플랫폼**: 대상 플랫폼 선택 (예: "ios")
   - **표시 이름**: 사람이 읽기 쉬운 이름 (예: "iOS App Store")
   - **식별자**: 번들 ID 또는 패키지 이름 (예: "com.example.myapp")
   - **아키텍처**: CPU 아키텍처 (예: "arm64")
   - **설치 프로그램 유형**: 파일 유형 (예: "ipa", "apk", "dmg")
4. **저장**을 클릭합니다.

### 4단계: 빌드 업로드

#### 관리 패널을 통해

1. 생성한 변형으로 이동합니다.
2. **릴리스 업로드**를 클릭합니다.
3. 빌드 파일 (IPA, APK, DMG 등)을 선택합니다.
4. 버전과 변경 로그를 입력합니다 (선택적 -- Dist가 IPA/APK 메타데이터에서 자동 감지합니다).
5. **업로드**를 클릭합니다.

#### API를 통해 (CI/CD)

빌드 파이프라인에서 직접 업로드합니다:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: dev-upload-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.0.0" \
  -F "changelog=Initial release"
```

::: tip 스마트 업로드
자동 메타데이터 감지를 위해 스마트 업로드 엔드포인트를 사용합니다:
```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: dev-admin-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa"
```
이렇게 하면 업로드된 패키지에서 번들 ID, 버전, 빌드 번호, 아이콘이 자동으로 추출됩니다.
:::

### 5단계: 다운로드 페이지 공유

이제 앱을 다음에서 이용할 수 있습니다:

```
http://localhost:8000/products/myapp
```

이 페이지는 다음을 제공합니다:

- **플랫폼 감지** -- 방문자의 기기에 따라 올바른 다운로드 버튼을 자동으로 표시합니다.
- **QR 코드** -- 모바일 기기에서 다운로드 페이지를 열기 위해 스캔합니다.
- **릴리스별 변경 로그** -- 각 릴리스가 버전과 변경 로그를 표시합니다.
- **iOS OTA 설치** -- iOS 빌드는 직접 설치를 위해 `itms-services://`를 사용합니다 (프로덕션에서는 HTTPS 필요).

이 URL 또는 QR 코드를 테스터와 이해관계자와 공유합니다.

### 다음은?

| 목표 | 가이드 |
|------|--------|
| UDID 바인딩으로 iOS 임시 배포 설정 | [iOS 배포](/ko/dist/distribution/#ios) |
| 확장 가능한 파일 스토리지를 위한 S3/R2 설정 | [설정](/ko/dist/deployment/#configuration) |
| CI/CD에서 업로드 자동화 | [업로드 API](/ko/dist/api/#upload) |
| Nginx와 HTTPS 뒤에 배포 | [프로덕션 배포](/ko/dist/deployment/#production) |
| Android, macOS, Windows 변형 추가 | [플랫폼 변형](/ko/dist/products/#variants) |
