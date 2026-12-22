---
title: 제품 관리
description: "Dist에서 멀티 플랫폼 제품 생성 및 관리. 제품은 플랫폼 변형과 릴리스를 단일 다운로드 페이지 아래에 그룹화하는 최상위 엔티티입니다."
---
# 제품 관리

제품은 Dist의 최상위 조직 단위입니다. 각 제품은 단일 애플리케이션을 나타내며 여러 플랫폼 변형 (iOS, Android, macOS, Windows, Linux)을 포함할 수 있습니다. 제품은 자체 공개 다운로드 페이지, 아이콘, 슬러그 URL을 가집니다.

## 개념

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

- **제품**: 논리적 애플리케이션. 다운로드 페이지 URL (`/products/:slug`)이 되는 고유한 슬러그를 가집니다.
- **변형**: 제품 아래의 플랫폼별 빌드 대상. [플랫폼 변형](#variants)을 참조하세요.
- **릴리스**: 변형 아래의 특정 업로드된 빌드. [릴리스 관리](#releases)를 참조하세요.

## 제품 생성

### 관리 패널을 통해

1. 사이드바에서 **제품**으로 이동합니다.
2. **제품 생성**을 클릭합니다.
3. 필드를 입력합니다:

| 필드 | 필수 | 설명 |
|------|------|------|
| 이름 | 예 | 표시 이름 (예: "MyApp") |
| 슬러그 | 예 | URL 식별자 (예: "myapp"). 고유해야 합니다. |
| 설명 | 아니오 | 다운로드 페이지에 표시되는 앱에 대한 간략한 설명 |
| 아이콘 | 아니오 | 앱 아이콘 (이미지 파일로 업로드됨) |

4. **저장**을 클릭합니다.

### API를 통해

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

## 제품 목록 조회

### 관리 패널을 통해

관리 패널의 **제품** 페이지는 모든 제품과 변형 수 및 총 다운로드 수를 표시합니다.

### API를 통해

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

응답:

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

## 제품 업데이트

```bash
curl -X PUT http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp Pro",
    "description": "Updated description"
  }'
```

## 제품 삭제

::: danger 계단식 삭제
제품을 삭제하면 모든 변형, 릴리스, 업로드된 파일이 영구적으로 제거됩니다.
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## 게시 및 게시 취소

제품은 게시하거나 게시를 취소할 수 있습니다. 게시되지 않은 제품은 공개 다운로드 페이지에서 404를 반환합니다.

```bash
# 게시 취소
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/unpublish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"

# 게시
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/publish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## 공개 다운로드 페이지

게시된 각 제품은 다음 주소에 공개 다운로드 페이지를 가집니다:

```
https://your-domain.com/products/:slug
```

페이지는 다음을 제공합니다:
- 앱 아이콘, 이름, 설명
- 플랫폼별 다운로드 버튼 (방문자의 기기에 따라 자동 감지)
- 모바일 스캔용 QR 코드
- 버전 번호와 변경 로그가 있는 릴리스 기록
- OTA 설치를 위한 iOS `itms-services://` 링크

## ID 형식

제품 ID는 접두사 `prd_` 다음에 임의 문자열이 사용됩니다 (예: `prd_abc123`). ID는 자동으로 생성되며 변경할 수 없습니다.

## 다음 단계

- [플랫폼 변형](#variants) -- 제품에 iOS, Android, 데스크탑 변형 추가
- [릴리스 관리](#releases) -- 빌드 업로드 및 관리
- [배포 개요](/ko/dist/distribution/) -- 최종 사용자가 앱을 설치하는 방법

---

## 플랫폼 변형 {#variants}

변형은 제품 아래의 플랫폼별 빌드 대상을 나타냅니다. 각 변형은 자체 플랫폼, 식별자 (번들 ID 또는 패키지 이름), 아키텍처, 설치 프로그램 유형을 가집니다. 릴리스는 특정 변형에 업로드됩니다.

### 지원 플랫폼

| 플랫폼 | 식별자 예시 | 설치 프로그램 유형 | 아키텍처 |
|--------|-----------|----------------|---------|
| `ios` | `com.example.myapp` | `ipa` | `arm64` |
| `android` | `com.example.myapp` | `apk` | `universal`, `arm64-v8a`, `armeabi-v7a` |
| `macos` | `com.example.myapp` | `dmg`, `pkg`, `zip` | `arm64`, `x86_64`, `universal` |
| `windows` | `com.example.myapp` | `exe`, `msi`, `zip` | `x64`, `arm64` |
| `linux` | `com.example.myapp` | `deb`, `rpm`, `appimage`, `tar.gz` | `x86_64`, `aarch64` |

### 변형 생성

#### 관리 패널을 통해

1. 변형을 추가할 제품을 엽니다.
2. **변형 추가**를 클릭합니다.
3. 필드를 입력합니다:

| 필드 | 필수 | 설명 |
|------|------|------|
| 플랫폼 | 예 | 대상 플랫폼 (`ios`, `android`, `macos`, `windows`, `linux`) |
| 표시 이름 | 예 | 사람이 읽기 쉬운 이름 (예: "iOS", "Android ARM64") |
| 식별자 | 예 | 번들 ID 또는 패키지 이름 |
| 아키텍처 | 아니오 | CPU 아키텍처 |
| 설치 프로그램 유형 | 아니오 | 파일 유형 (`ipa`, `apk`, `dmg` 등) |
| 최소 OS | 아니오 | 최소 OS 버전 요구사항 |
| 정렬 순서 | 아니오 | 다운로드 페이지의 표시 순서 (낮을수록 먼저) |

4. **저장**을 클릭합니다.

#### API를 통해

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

응답:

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

### 일반적인 제품 설정

일반적인 멀티 플랫폼 제품은 다음 변형을 가질 수 있습니다:

```
MyApp (Product)
├── iOS (com.example.myapp, ipa, arm64)
├── Android (com.example.myapp, apk, universal)
├── macOS Apple Silicon (com.example.myapp, dmg, arm64)
├── macOS Intel (com.example.myapp, dmg, x86_64)
├── Windows (com.example.myapp, exe, x64)
└── Linux (com.example.myapp, appimage, x86_64)
```

::: tip 단일 아키텍처 vs. 다중 아키텍처
유니버설 바이너리를 지원하는 플랫폼 (Android 또는 macOS 등)의 경우 `universal` 아키텍처로 단일 변형을 생성할 수 있습니다. 아키텍처별로 별도의 바이너리를 배포하는 플랫폼의 경우 아키텍처당 하나의 변형을 생성합니다.
:::

### 변형 업데이트

```bash
curl -X PUT http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "display_name": "iOS (Ad-Hoc)",
    "min_os": "16.0"
  }'
```

### 변형 삭제

::: danger 계단식 삭제
변형을 삭제하면 모든 릴리스와 업로드된 파일이 영구적으로 제거됩니다.
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### 변형 통계

특정 변형의 다운로드 통계를 가져옵니다:

```bash
curl http://localhost:8000/admin/api/variants/var_def456/stats \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### ID 형식

변형 ID는 접두사 `var_` 다음에 임의 문자열이 사용됩니다 (예: `var_def456`).

### 다음 단계

- [릴리스 관리](#releases) -- 변형에 빌드 업로드
- [iOS 배포](/ko/dist/distribution/#ios) -- OTA 및 UDID 바인딩을 위한 iOS별 변형 설정
- [데스크탑 배포](/ko/dist/distribution/#desktop) -- macOS, Windows, Linux 배포 고려사항

---

## 릴리스 관리 {#releases}

릴리스는 변형 아래의 특정 업로드된 빌드를 나타냅니다. 각 릴리스에는 버전 문자열, 빌드 번호, 변경 로그, 바이너리 파일 자체가 있습니다. 릴리스는 제품 다운로드 페이지에 역순 시간순으로 표시됩니다.

### 릴리스 필드

| 필드 | 타입 | 설명 |
|------|------|------|
| `id` | string | 자동 생성된 ID (예: `rel_b1cqa`) |
| `variant_id` | string | 상위 변형 ID |
| `version` | string | 버전 문자열 (예: "1.2.0") |
| `build` | integer | 빌드 번호 (예: 120) |
| `changelog` | text | 릴리스 노트 (다운로드 페이지에 표시됨) |
| `min_os` | string | 최소 OS 버전 |
| `channel` | string | 배포 채널 (예: "internal", "beta", "production") |
| `size_bytes` | integer | 파일 크기 (바이트) |
| `sha256` | string | 업로드된 파일의 SHA-256 해시 |
| `download_count` | integer | 이 릴리스가 다운로드된 횟수 |
| `file_name` | string | 원본 파일 이름 |
| `file_ext` | string | 파일 확장자 (예: "ipa", "apk") |
| `created_at` | datetime | 업로드 타임스탬프 |

### 릴리스 업로드

#### 표준 업로드

특정 변형에 빌드 파일을 업로드합니다:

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

응답:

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

#### 스마트 업로드

스마트 업로드 엔드포인트는 업로드된 패키지에서 메타데이터를 자동 감지합니다:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

::: tip 자동 감지
스마트 업로드는 IPA 및 APK 파일에서 다음을 추출합니다:
- **번들 ID / 패키지 이름**
- **버전 문자열** (CFBundleShortVersionString / versionName)
- **빌드 번호** (CFBundleVersion / versionCode)
- **앱 아이콘** (추출하여 제품 아이콘으로 저장됨)
- **최소 OS 버전**

업로드 요청에서 명시적으로 제공하여 자동 감지된 필드를 재정의할 수 있습니다.
:::

#### 업로드 필드

| 필드 | 필수 | 설명 |
|------|------|------|
| `variant_id` | 예 | 대상 변형 ID |
| `app_file` | 예 | 바이너리 파일 (IPA, APK, DMG 등) |
| `version` | 아니오 | 버전 문자열 (IPA/APK의 경우 자동 감지) |
| `build` | 아니오 | 빌드 번호 (IPA/APK의 경우 자동 감지) |
| `channel` | 아니오 | 배포 채널 |
| `min_os` | 아니오 | 최소 OS 버전 |
| `changelog` | 아니오 | 릴리스 노트 |

### 파일 스토리지

업로드된 파일은 다음에 저장됩니다:

```
uploads/{product_id}/{variant_id}/{release_id}/filename.ext
```

각 릴리스는 복구 목적으로 `meta.json` 스냅샷 (로컬 스토리지만)도 가집니다.

::: info S3 스토리지
S3 호환 스토리지가 설정된 경우 파일이 설정된 버킷에 업로드됩니다. 스토리지 경로 구조는 동일하게 유지됩니다. S3 설정은 [설정](/ko/dist/deployment/#configuration)을 참조하세요.
:::

### 다운로드 URL

각 릴리스는 여러 URL을 제공합니다:

| URL | 설명 |
|-----|------|
| `/d/:releaseID` | 직접 바이너리 다운로드 (HTTP Range 요청 지원) |
| `/ios/:releaseID/manifest.plist` | iOS OTA 매니페스트 (`itms-services://` 링크용) |
| `/products/:slug` | 제품 다운로드 페이지 |
| `/products/:slug?r=:releaseID` | 특정 릴리스가 강조된 제품 페이지 |

### 릴리스 삭제

```bash
curl -X DELETE http://localhost:8000/admin/api/releases/rel_b1cqa \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

::: warning
릴리스를 삭제하면 업로드된 바이너리 파일과 모든 관련 메타데이터가 영구적으로 제거됩니다.
:::

### 릴리스 데이터 내보내기

보고를 위해 모든 릴리스를 CSV로 내보냅니다:

```bash
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### CI/CD 통합

Dist는 CI/CD 파이프라인에서 호출되도록 설계되었습니다. 일반적인 GitHub Actions 단계:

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

### 다음 단계

- [업로드 API 레퍼런스](/ko/dist/api/#upload) -- 전체 업로드 엔드포인트 문서
- [iOS 배포](/ko/dist/distribution/#ios) -- iOS OTA 매니페스트 및 설치
- [배포 개요](/ko/dist/distribution/) -- 릴리스가 최종 사용자에게 도달하는 방법
