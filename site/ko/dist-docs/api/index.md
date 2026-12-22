---
title: API 개요
description: "Dist REST API 레퍼런스. 토큰 기반 인증, JSON 응답, 빌드 업로드, 제품 관리, 분석 쿼리를 위한 엔드포인트."
---
# API 개요

Dist는 빌드 업로드, 제품 관리, 분석 쿼리를 위한 REST API를 노출합니다. CI/CD 업로드부터 관리 패널 작업까지 모든 프로그래밍 방식 상호 작용은 이 API를 통해 이루어집니다.

## 기본 URL

모든 API 엔드포인트는 Dist 서버 URL을 기준으로 합니다:

```
https://your-domain.com
```

## 인증

보호된 엔드포인트는 `X-Auth-Token` 헤더가 필요합니다. Dist는 두 가지 토큰 범위를 사용합니다:

| 범위 | 가능한 작업 | 헤더 |
|------|----------|------|
| `upload` | 빌드 업로드 | `X-Auth-Token: YOUR_UPLOAD_TOKEN` |
| `admin` | 전체 관리 액세스 (업로드 포함) | `X-Auth-Token: YOUR_ADMIN_TOKEN` |

토큰은 `config.json` 또는 환경 변수를 통해 설정됩니다. [설정](/ko/dist/deployment/#configuration)을 참조하세요.

::: warning
유효한 토큰 없이 보호된 엔드포인트에 요청하면 `401 Unauthorized` 응답을 받습니다.
:::

## 응답 형식

모든 JSON 응답은 통합된 구조를 따릅니다:

**성공:**

```json
{
  "ok": true,
  "data": { ... }
}
```

**오류:**

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

### 오류 코드

| 코드 | HTTP 상태 | 설명 |
|------|---------|------|
| `BAD_REQUEST` | 400 | 잘못된 요청 파라미터 |
| `UNAUTHORIZED` | 401 | 인증 토큰 누락 또는 잘못됨 |
| `FORBIDDEN` | 403 | 토큰에 필요한 범위 없음 |
| `NOT_FOUND` | 404 | 리소스를 찾을 수 없음 |
| `INTERNAL_ERROR` | 500 | 서버 오류 |

## 엔드포인트 요약

### 공개 엔드포인트 (인증 불필요)

| 방법 | 경로 | 설명 |
|------|------|------|
| GET | `/products/:slug` | 제품 다운로드 페이지 (HTML) |
| GET | `/d/:releaseID` | 직접 파일 다운로드 |
| GET | `/ios/:releaseID/manifest.plist` | iOS OTA 매니페스트 |
| GET | `/udid/profile.mobileconfig?variant=:id` | UDID 바인딩 프로파일 |
| POST | `/udid/callback` | UDID 콜백 (iOS에서) |
| GET | `/udid/status?variant=:id` | UDID 바인딩 상태 |
| GET | `/healthz` | 헬스 체크 |

### 업로드 엔드포인트 (업로드 토큰)

| 방법 | 경로 | 설명 |
|------|------|------|
| POST | `/upload` | 빌드 파일 업로드 |

### 관리 엔드포인트 (관리 토큰)

| 방법 | 경로 | 설명 |
|------|------|------|
| POST | `/admin/api/smart-upload` | 자동 감지가 있는 스마트 업로드 |
| GET | `/admin/api/products` | 제품 목록 조회 |
| POST | `/admin/api/products` | 제품 생성 |
| GET | `/admin/api/products/:id` | 변형이 있는 제품 가져오기 |
| PUT | `/admin/api/products/:id` | 제품 업데이트 |
| DELETE | `/admin/api/products/:id` | 제품 삭제 |
| POST | `/admin/api/products/:id/variants` | 변형 생성 |
| PUT | `/admin/api/variants/:id` | 변형 업데이트 |
| DELETE | `/admin/api/variants/:id` | 변형 삭제 |
| GET | `/admin/api/variants/:id/stats` | 변형 통계 |
| DELETE | `/admin/api/releases/:id` | 릴리스 삭제 |
| PUT | `/admin/api/apps/:id/publish` | 앱 게시 |
| PUT | `/admin/api/apps/:id/unpublish` | 앱 게시 취소 |
| GET | `/admin/api/events` | 이벤트 쿼리 |
| GET | `/admin/api/ios_devices` | iOS 기기 목록 조회 |
| POST | `/admin/api/devices/:id/register-apple` | Apple에 기기 등록 |
| POST | `/admin/api/devices/register-apple` | 기기 일괄 등록 |
| GET | `/admin/api/settings` | 설정 가져오기 |
| PUT | `/admin/api/settings` | 설정 업데이트 |
| GET | `/admin/api/upload-config` | 업로드 설정 가져오기 |
| GET | `/admin/api/apple/status` | Apple API 상태 |
| GET | `/admin/api/apple/devices` | Apple 등록된 기기 |

### 내보내기 엔드포인트 (관리 토큰)

| 방법 | 경로 | 설명 |
|------|------|------|
| GET | `/admin/exports/releases.csv` | 릴리스 내보내기 |
| GET | `/admin/exports/events.csv` | 이벤트 내보내기 |
| GET | `/admin/exports/ios_devices.csv` | iOS 기기 내보내기 |

## ID 형식

모든 리소스 ID는 접두사 + 임의 문자열 형식을 사용합니다:

| 접두사 | 리소스 |
|--------|--------|
| `prd_` | 제품 |
| `var_` | 변형 |
| `rel_` | 릴리스 |
| `app_` | 앱 (레거시) |

## 상세 레퍼런스

- [업로드 API](#upload) -- 필드 레퍼런스와 예제가 있는 업로드 엔드포인트
- [관리 API](#admin) -- 전체 관리 엔드포인트 문서

---

## 업로드 API {#upload}

Dist는 두 가지 업로드 엔드포인트를 제공합니다: 명시적 메타데이터를 위한 표준 업로드와 업로드된 패키지에서 메타데이터를 자동 감지하는 스마트 업로드입니다.

### 표준 업로드

```
POST /upload
Content-Type: multipart/form-data
X-Auth-Token: <upload_token or admin_token>
```

#### 요청 필드

| 필드 | 필수 | 타입 | 설명 |
|------|------|------|------|
| `variant_id` | 예 | string | 대상 변형 ID (예: `var_def456`) |
| `app_file` | 예 | file | 바이너리 파일 (IPA, APK, DMG, EXE 등) |
| `version` | 아니오 | string | 버전 문자열 (예: "1.2.0") |
| `build` | 아니오 | integer | 빌드 번호 (예: 120) |
| `channel` | 아니오 | string | 배포 채널 (예: "internal", "beta") |
| `min_os` | 아니오 | string | 최소 OS 버전 (예: "15.0") |
| `changelog` | 아니오 | string | 릴리스 노트 텍스트 |

#### 예제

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

#### 응답 (201 Created)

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

`urls` 객체는 바로 사용할 수 있는 링크를 제공합니다:
- `page` -- 제품 다운로드 페이지 URL
- `download` -- 직접 바이너리 다운로드 URL
- `ios_manifest` -- iOS 매니페스트 plist URL (iOS 변형만)
- `ios_install` -- 전체 `itms-services://` 설치 URL (iOS 변형만)

### 스마트 업로드

```
POST /admin/api/smart-upload
Content-Type: multipart/form-data
X-Auth-Token: <admin_token>
```

스마트 업로드는 표준 업로드와 동일한 필드를 받지만 업로드된 패키지에서 메타데이터를 자동 감지합니다.

::: tip 자동 감지되는 내용
**IPA 파일**: 번들 ID, 버전 (CFBundleShortVersionString), 빌드 번호 (CFBundleVersion), 앱 아이콘, 최소 iOS 버전.

**APK 파일**: 패키지 이름, 버전 이름, 버전 코드, 앱 아이콘, 최소 SDK 버전.

데스크탑 형식 (DMG, EXE, DEB 등)은 자동 감지를 지원하지 않습니다. 버전과 빌드를 명시적으로 제공하세요.
:::

#### 예제

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

명시적으로 제공된 필드는 자동 감지된 값을 재정의합니다:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0-rc1" \
  -F "changelog=Release candidate 1"
```

### 오류 응답

#### 변형 ID 누락 (400)

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

#### 잘못된 토큰 (401)

```json
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid or missing auth token"
  }
}
```

#### 변형을 찾을 수 없음 (404)

```json
{
  "ok": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "variant not found"
  }
}
```

### CI/CD 예제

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

#### 셸 스크립트

```bash
#!/bin/bash
# upload.sh - Dist에 빌드 업로드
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

### 다음 단계

- [관리 API](#admin) -- 전체 관리 엔드포인트 레퍼런스
- [릴리스 관리](/ko/dist/products/#releases) -- 업로드된 릴리스 관리
- [배포 개요](/ko/dist/distribution/) -- 업로드가 최종 사용자에게 도달하는 방법

---

## 관리 API {#admin}

모든 관리 엔드포인트는 관리 범위 토큰이 있는 `X-Auth-Token` 헤더가 필요합니다. 관리 토큰은 업로드를 포함한 모든 API 작업에 대한 전체 액세스 권한을 가집니다.

### 제품

#### 제품 목록 조회

```
GET /admin/api/products
```

기본 정보가 있는 모든 제품을 반환합니다.

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### 제품 생성

```
POST /admin/api/products
Content-Type: application/json
```

| 필드 | 필수 | 설명 |
|------|------|------|
| `name` | 예 | 제품 표시 이름 |
| `slug` | 예 | URL 식별자 (고유) |
| `description` | 아니오 | 제품 설명 |

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "MyApp", "slug": "myapp", "description": "Cross-platform app"}'
```

#### 제품 가져오기

```
GET /admin/api/products/:productID
```

모든 변형이 있는 제품을 반환합니다.

#### 제품 업데이트

```
PUT /admin/api/products/:productID
Content-Type: application/json
```

#### 제품 삭제

```
DELETE /admin/api/products/:productID
```

::: danger 계단식 삭제
제품을 삭제하면 모든 변형, 릴리스, 업로드된 파일이 영구적으로 제거됩니다.
:::

### 변형

#### 변형 생성

```
POST /admin/api/products/:productID/variants
Content-Type: application/json
```

| 필드 | 필수 | 설명 |
|------|------|------|
| `platform` | 예 | `ios`, `android`, `macos`, `windows`, `linux` |
| `display_name` | 예 | 사람이 읽기 쉬운 이름 |
| `identifier` | 예 | 번들 ID 또는 패키지 이름 |
| `arch` | 아니오 | CPU 아키텍처 |
| `installer_type` | 아니오 | 파일 유형 (`ipa`, `apk`, `dmg` 등) |
| `min_os` | 아니오 | 최소 OS 버전 |
| `sort_order` | 아니오 | 표시 순서 (낮을수록 먼저) |

#### 변형 업데이트

```
PUT /admin/api/variants/:variantID
Content-Type: application/json
```

#### 변형 삭제

```
DELETE /admin/api/variants/:variantID
```

::: danger 계단식 삭제
변형을 삭제하면 모든 릴리스와 업로드된 파일이 영구적으로 제거됩니다.
:::

#### 변형 통계

```
GET /admin/api/variants/:variantID/stats
```

변형의 다운로드 수와 기타 통계를 반환합니다.

### 릴리스

#### 릴리스 삭제

```
DELETE /admin/api/releases/:releaseID
```

릴리스와 업로드된 바이너리 파일을 제거합니다.

### 게시

공개 다운로드 페이지에서 제품/앱의 가시성을 제어합니다.

#### 게시

```
PUT /admin/api/apps/:appID/publish
```

#### 게시 취소

```
PUT /admin/api/apps/:appID/unpublish
```

### 이벤트

#### 이벤트 쿼리

```
GET /admin/api/events
```

방문, 클릭, 다운로드 이벤트를 반환합니다. 필터링을 위한 쿼리 파라미터를 지원합니다.

| 파라미터 | 설명 |
|---------|------|
| `type` | 이벤트 유형 (`visit`, `click`, `download`) |
| `variant_id` | 변형으로 필터링 |
| `release_id` | 릴리스로 필터링 |

### iOS 기기

#### 기기 목록 조회

```
GET /admin/api/ios_devices
```

UDID 바인딩을 완료한 모든 iOS 기기를 반환합니다.

#### Apple에 기기 등록

```
POST /admin/api/devices/:deviceID/register-apple
```

단일 기기를 Apple Developer 계정에 등록합니다.

#### 기기 일괄 등록

```
POST /admin/api/devices/register-apple
```

등록되지 않은 모든 기기를 단일 일괄 작업으로 Apple에 등록합니다.

### Apple Developer API

#### 상태 확인

```
GET /admin/api/apple/status
```

Apple Developer API 자격 증명이 설정되어 있고 유효한지 여부를 반환합니다.

#### Apple 기기 목록 조회

```
GET /admin/api/apple/devices
```

Apple Developer 계정에 등록된 기기를 반환합니다.

### 설정

#### 설정 가져오기

```
GET /admin/api/settings
```

현재 시스템 설정 (도메인, 조직, 스토리지 유형)을 반환합니다.

#### 설정 업데이트

```
PUT /admin/api/settings
Content-Type: application/json
```

업데이트 가능한 필드에는 다음이 포함됩니다:
- `primary_domain` -- 매니페스트와 콜백을 위한 공개 URL
- `secondary_domains` -- CDN 또는 대체 도메인
- `organization` -- iOS 프로파일의 조직 이름
- `storage_type` -- `local` 또는 `s3`
- S3 설정 (엔드포인트, 버킷, 키, 공개 URL)
- Apple Developer API 자격 증명

#### 업로드 설정 가져오기

```
GET /admin/api/upload-config
```

스토리지 유형과 제한을 포함한 현재 업로드 설정을 반환합니다.

### 내보내기

외부 분석을 위해 데이터를 CSV 파일로 내보냅니다:

| 엔드포인트 | 데이터 |
|----------|--------|
| `GET /admin/exports/releases.csv` | 메타데이터가 있는 모든 릴리스 |
| `GET /admin/exports/events.csv` | 모든 이벤트 |
| `GET /admin/exports/ios_devices.csv` | 모든 iOS 기기 |

```bash
# 예제: 모든 릴리스 내보내기
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### 다음 단계

- [업로드 API](#upload) -- 업로드 엔드포인트 레퍼런스
- [설정](/ko/dist/deployment/#configuration) -- 서버 설정 옵션
- [프로덕션 배포](/ko/dist/deployment/#production) -- 관리 API 보안
