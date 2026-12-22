---
title: 배포 개요
description: "Dist가 iOS, Android, macOS, Windows, Linux 플랫폼에서 최종 사용자에게 앱을 배포하는 방법."
---
# 배포 개요

Dist는 모든 플랫폼에 대해 통합된 배포 경험을 제공합니다. 각 제품은 방문자의 플랫폼을 자동으로 감지하고 적절한 다운로드 버튼을 표시하는 공개 다운로드 페이지를 제공합니다.

## 배포 작동 방식

```mermaid
sequenceDiagram
    participant User as End User
    participant Page as Product Page
    participant Dist as Dist Server
    participant Storage as File Storage

    User->>Page: Visit /products/:slug
    Page->>Page: Detect platform (iOS/Android/Desktop)
    Page->>User: Show platform-specific download button

    alt iOS
        User->>Dist: Tap Install
        Dist->>User: itms-services:// redirect
        User->>Dist: GET /ios/:id/manifest.plist
        Dist->>User: Return manifest XML
        User->>Storage: Download IPA
    else Android
        User->>Dist: Tap Download
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: Download APK
    else Desktop
        User->>Dist: Click Download
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: Download binary
    end
```

## 제품 다운로드 페이지

게시된 각 제품은 `/products/:slug`에 공개 페이지를 가집니다. 페이지에는 다음이 포함됩니다:

- 제품 설정의 **앱 아이콘과 이름**
- **플랫폼 감지** -- 페이지는 브라우저의 User-Agent를 사용하여 먼저 올바른 다운로드 버튼을 표시합니다
- **QR 코드** -- 쉬운 모바일 스캔을 위해 자동으로 생성됩니다
- **릴리스 기록** -- 선택된 변형의 모든 릴리스, 최신순
- **변경 로그** -- 인라인으로 표시되는 릴리스별 노트
- **여러 변형** -- 제품이 여러 플랫폼에 대한 변형을 가지는 경우 사용자가 전환할 수 있습니다

## 플랫폼별 배포

| 플랫폼 | 방법 | 세부 사항 |
|--------|------|---------|
| iOS | `itms-services://`를 통한 OTA | 매니페스트 plist + 직접 IPA 다운로드. HTTPS 필요. |
| Android | 직접 APK 다운로드 | 브라우저가 APK를 다운로드합니다. 사용자가 "알 수 없는 소스에서 설치"를 활성화합니다. |
| macOS | 직접 다운로드 | 브라우저를 통해 다운로드되는 DMG, PKG, ZIP 파일. |
| Windows | 직접 다운로드 | 브라우저를 통해 다운로드되는 EXE, MSI, ZIP 파일. |
| Linux | 직접 다운로드 | 브라우저를 통해 다운로드되는 DEB, RPM, AppImage, tar.gz 파일. |

## 직접 다운로드 링크

모든 릴리스는 직접 다운로드 URL을 가집니다:

```
https://your-domain.com/d/:releaseID
```

이 URL은:
- 올바른 `Content-Type`과 `Content-Disposition` 헤더와 함께 바이너리 파일을 반환합니다
- 재개 가능한 다운로드를 위한 HTTP Range 요청을 지원합니다
- 다운로드 카운터를 증가시킵니다
- 모든 HTTP 클라이언트 (curl, wget, 브라우저)에서 작동합니다

## 이벤트 추적

Dist는 세 가지 유형의 이벤트를 추적합니다:

| 이벤트 | 트리거 | 추적 데이터 |
|--------|--------|----------|
| `visit` | 사용자가 제품 페이지를 엽니다 | IP, User-Agent, 변형 |
| `click` | 사용자가 다운로드 버튼을 클릭합니다 | IP, User-Agent, 릴리스 ID |
| `download` | 파일이 실제로 다운로드됩니다 | IP, User-Agent, 릴리스 ID |

이벤트는 관리 패널에서 보거나 CSV로 내보낼 수 있습니다:

```bash
curl -o events.csv http://localhost:8000/admin/exports/events.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## HTTPS 요구사항

::: warning iOS는 HTTPS 필요
`itms-services://`를 통한 iOS OTA 설치는 유효한 TLS 인증서로 서버가 HTTPS를 사용해야 합니다. 로컬 테스트를 위해 `ngrok` 또는 `mkcert`와 같은 도구를 사용할 수 있습니다. 프로덕션의 경우 Let's Encrypt가 있는 리버스 프록시를 사용합니다. [프로덕션 배포](/ko/dist/deployment/#production)를 참조하세요.
:::

## 플랫폼 가이드

- [iOS 배포](#ios) -- OTA 설치, 매니페스트 생성, UDID 기기 바인딩
- [Android 배포](#android) -- APK 배포 및 설치
- [데스크탑 배포](#desktop) -- macOS, Windows, Linux 배포

---

## iOS 배포 {#ios}

Dist는 `itms-services://` 매니페스트 생성, 임시 프로비저닝을 위한 UDID 기기 바인딩, 자동 기기 등록을 위한 선택적 Apple Developer API 통합을 포함한 전체 iOS OTA (Over-The-Air) 배포 지원을 제공합니다.

### iOS OTA 작동 방식

```mermaid
sequenceDiagram
    participant User as iOS User
    participant Safari as Safari Browser
    participant Dist as Dist Server
    participant Apple as Apple Install Service

    User->>Safari: Open product page
    Safari->>Dist: GET /products/:slug
    Dist->>Safari: Show install button
    User->>Safari: Tap "Install"
    Safari->>Apple: itms-services://?action=download-manifest&url=...
    Apple->>Dist: GET /ios/:releaseID/manifest.plist
    Dist->>Apple: Return manifest XML
    Apple->>Dist: GET /d/:releaseID (download IPA)
    Dist->>Apple: Return IPA binary
    Apple->>User: Install app on device
```

iOS는 `itms-services://` 프로토콜을 사용하여 웹 페이지에서 직접 앱을 설치합니다. 사용자가 설치 버튼을 탭하면 Safari는 시스템 설치 프로그램에 넘겨주며:

1. Dist에서 매니페스트 plist를 페칭합니다
2. IPA 파일을 다운로드합니다
3. 기기에 앱을 설치합니다

::: warning HTTPS 필요
iOS OTA 설치에는 유효한 TLS 인증서로 HTTPS가 필요합니다. 자체 서명 인증서는 작동하지 않습니다. 로컬 테스트를 위해 `ngrok`을 사용하여 임시 HTTPS 터널을 만듭니다.
:::

### 매니페스트 생성

Dist는 각 iOS 릴리스에 대해 `manifest.plist` 파일을 자동으로 생성합니다. 매니페스트는 다음 주소에서 제공됩니다:

```
GET /ios/:releaseID/manifest.plist
```

매니페스트에는 다음이 포함됩니다:
- 번들 식별자 (변형의 식별자 필드에서)
- 번들 버전 (릴리스 버전에서)
- 다운로드 URL (`/d/:releaseID`를 가리킴)
- 앱 제목

`itms-services://` 설치 링크는:

```
itms-services://?action=download-manifest&url=https://your-domain.com/ios/rel_xxx/manifest.plist
```

이 링크는 업로드 API 응답에 자동으로 포함되고 제품 페이지에 표시됩니다.

### UDID 기기 바인딩

임시 배포의 경우 iOS 기기가 앱의 프로비저닝 프로파일에 등록되어야 합니다. Dist는 사용자로부터 기기 식별자를 수집하는 UDID 바인딩 흐름을 제공합니다.

#### UDID 바인딩 작동 방식

```mermaid
sequenceDiagram
    participant User as iOS User
    participant Safari as Safari
    participant Dist as Dist Server
    participant Settings as iOS Settings

    User->>Safari: Visit product page
    Safari->>Dist: GET /udid/profile.mobileconfig?variant=var_xxx
    Dist->>Safari: Return mobile config profile
    Safari->>Settings: Redirect to Settings
    Settings->>User: "Install Profile" prompt
    User->>Settings: Tap "Install"
    Settings->>Dist: POST /udid/callback (with UDID payload)
    Dist->>Dist: Store UDID + device info
    Dist->>Settings: Redirect to status page
    User->>Safari: GET /udid/status?variant=var_xxx
    Safari->>Dist: Check binding status
    Dist->>User: "Device registered" confirmation
```

#### UDID 엔드포인트

| 엔드포인트 | 방법 | 설명 |
|----------|------|------|
| `/udid/profile.mobileconfig?variant=:variantID` | GET | 모바일 구성 프로파일 다운로드 |
| `/udid/callback` | POST | 프로파일 설치 후 iOS의 콜백 (UDID 포함) |
| `/udid/status?variant=:variantID` | GET | 현재 기기의 바인딩 상태 확인 |

#### 보안

UDID 바인딩 흐름은 재생 공격을 방지하기 위해 일회용 논스를 사용합니다:
- 각 프로파일 다운로드는 고유한 논스를 생성합니다
- 논스는 콜백 URL에 포함됩니다
- 한 번 사용되면 논스를 재사용할 수 없습니다
- 논스는 설정 가능한 타임아웃 후에 만료됩니다

### Apple Developer API 통합

Dist는 Apple Developer 계정에 기기를 자동으로 등록하여 Apple Developer Portal에서 수동으로 UDID를 추가하는 단계를 제거할 수 있습니다.

#### 설정

1. **관리 패널 > 설정 > Apple Developer API**로 이동합니다.
2. App Store Connect API 자격 증명을 입력합니다:

| 필드 | 설명 |
|------|------|
| Key ID | API 키 ID (예: "ABC123DEF4") |
| Issuer ID | 발급자 ID (UUID 형식) |
| Private Key | PEM 형식 개인 키 내용 |
| Team ID | Apple Developer 팀 ID |

::: tip API 키 생성
[Apple Developer Portal](https://developer.apple.com/account/resources/authkeys/list)에서 "기기" 권한으로 API 키를 생성합니다. `.p8` 개인 키 파일을 다운로드합니다 -- 한 번만 다운로드할 수 있습니다.
:::

#### 기기 등록

설정 후 관리 패널에서 Apple에 기기를 등록할 수 있습니다:

**단일 기기:**

```bash
curl -X POST http://localhost:8000/admin/api/devices/DEVICE_ID/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

**일괄 등록:**

```bash
curl -X POST http://localhost:8000/admin/api/devices/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Apple API 상태 확인

```bash
curl http://localhost:8000/admin/api/apple/status \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Apple 등록된 기기 목록 조회

```bash
curl http://localhost:8000/admin/api/apple/devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### 임시 배포 워크플로우

iOS 임시 배포의 전체 워크플로우:

1. **사용자가 기기를 바인딩합니다** -- 제품 페이지를 방문하고, mobileconfig 프로파일을 설치하고, UDID가 캡처됩니다.
2. **관리자가 기기를 등록합니다** -- 관리 패널에서 Apple에 기기를 등록합니다 (또는 일괄 등록 사용).
3. **개발자가 IPA를 재서명합니다** -- 새 기기를 포함하도록 프로비저닝 프로파일을 업데이트하고 IPA를 재서명합니다.
4. **새 빌드를 업로드합니다** -- 재서명된 IPA를 Dist에 업로드합니다.
5. **사용자가 설치합니다** -- 이제 사용자가 제품 페이지를 통해 앱을 설치할 수 있습니다.

::: info 엔터프라이즈 배포
Apple Enterprise Developer 계정이 있는 경우 UDID 바인딩을 완전히 건너뛸 수 있습니다. 엔터프라이즈 프로파일은 모든 기기에서 설치를 허용합니다. 변형을 적절히 설정하고 엔터프라이즈 서명된 IPA를 업로드합니다.
:::

### iOS 기기 관리

관리 패널 또는 API를 통해 바인딩된 모든 기기를 봅니다:

```bash
curl http://localhost:8000/admin/api/ios_devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

기기를 CSV로 내보냅니다:

```bash
curl -o devices.csv http://localhost:8000/admin/exports/ios_devices.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### 다음 단계

- [Android 배포](#android) -- Android APK 배포
- [업로드 API](/ko/dist/api/#upload) -- CI/CD에서 iOS 업로드 자동화
- [프로덕션 배포](/ko/dist/deployment/#production) -- iOS OTA를 위한 HTTPS 설정

---

## Android 배포 {#android}

Dist에서 Android 배포는 간단합니다: APK 파일을 업로드하면 사용자가 제품 페이지에서 직접 다운로드합니다. Dist는 Android 기기를 자동으로 감지하고 적절한 다운로드 버튼을 표시합니다.

### 작동 방식

```mermaid
sequenceDiagram
    participant User as Android User
    participant Browser as Mobile Browser
    participant Dist as Dist Server
    participant Storage as File Storage

    User->>Browser: Open product page
    Browser->>Dist: GET /products/:slug
    Dist->>Browser: Detect Android, show APK download
    User->>Browser: Tap "Download"
    Browser->>Dist: GET /d/:releaseID
    Dist->>Storage: Serve APK file
    Storage->>Browser: Download APK
    Browser->>User: "Open" / Install prompt
```

iOS와 달리 Android는 설치를 위한 특별한 프로토콜이 필요하지 않습니다. APK 파일은 HTTP(S)를 통해 직접 다운로드되고 사용자는 시스템 패키지 설치 프로그램을 사용하여 설치합니다.

### Android 변형 설정

제품의 Android 변형을 생성합니다:

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "android",
    "display_name": "Android",
    "identifier": "com.example.myapp",
    "arch": "universal",
    "installer_type": "apk"
  }'
```

::: tip 아키텍처 변형
아키텍처별로 별도의 APK를 빌드하는 경우 여러 변형을 생성합니다:
- `Android ARM64` (arch: `arm64-v8a`)
- `Android ARM` (arch: `armeabi-v7a`)
- `Android x86_64` (arch: `x86_64`)

유니버설 APK 또는 AAB를 배포하는 경우 `universal` 아키텍처의 단일 변형으로 충분합니다.
:::

### APK 파일 업로드

#### 표준 업로드

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk" \
  -F "version=2.1.0" \
  -F "build=210" \
  -F "changelog=Added dark mode support"
```

#### 스마트 업로드

스마트 업로드는 APK 파일에서 메타데이터를 자동 추출합니다:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk"
```

추출된 메타데이터에는 다음이 포함됩니다:
- 패키지 이름 (`com.example.myapp`)
- 버전 이름 (`2.1.0`)
- 버전 코드 (`210`)
- 앱 아이콘
- 최소 SDK 버전

### 사용자 설치

Android 기기에서 사용자가 제품 페이지를 방문하면:

1. 페이지가 Android 플랫폼을 자동 감지합니다.
2. 사용자가 **다운로드** 버튼을 탭합니다.
3. 브라우저가 APK 파일을 다운로드합니다.
4. Android가 사용자에게 APK 설치를 묻습니다.

::: warning 알 수 없는 소스
Dist에서 APK를 설치하기 전에 사용자가 기기 설정에서 "알 수 없는 소스에서 설치" (최신 Android 버전에서는 "알 수 없는 앱 설치")를 활성화해야 합니다. 이는 사이드로드된 앱에 대한 표준 Android 요구사항입니다.
:::

### 직접 다운로드 링크

각 릴리스는 모든 HTTP 클라이언트에서 작동하는 직접 다운로드 URL을 가집니다:

```bash
# curl로 다운로드
curl -LO http://localhost:8000/d/rel_xxx

# wget으로 다운로드
wget http://localhost:8000/d/rel_xxx
```

이 URL은 느린 연결에서 재개 가능한 다운로드를 위한 HTTP Range 요청을 지원합니다.

### 다음 단계

- [데스크탑 배포](#desktop) -- macOS, Windows, Linux 배포
- [릴리스 관리](/ko/dist/products/#releases) -- APK 릴리스 버전 관리 및 관리
- [업로드 API](/ko/dist/api/#upload) -- CI/CD에서 APK 업로드 자동화

---

## 데스크탑 배포 {#desktop}

Dist는 직접 파일 다운로드를 통해 데스크탑 애플리케이션 (macOS, Windows, Linux)을 배포합니다. 데스크탑 사용자가 제품 페이지를 방문하고 다운로드 버튼을 클릭하면 플랫폼에 맞는 설치 파일을 받습니다.

### 지원 형식

| 플랫폼 | 일반 형식 | 비고 |
|--------|---------|------|
| macOS | `.dmg`, `.pkg`, `.zip` | 디스크 이미지용 DMG, 설치 프로그램용 PKG, 앱 번들용 ZIP |
| Windows | `.exe`, `.msi`, `.zip` | 설치 프로그램용 EXE, Windows Installer용 MSI, 포터블용 ZIP |
| Linux | `.deb`, `.rpm`, `.appimage`, `.tar.gz` | Debian/Ubuntu용 DEB, Fedora/RHEL용 RPM, 범용 AppImage |

### 데스크탑 변형 설정

지원하는 각 플랫폼과 아키텍처 조합에 대한 변형을 생성합니다:

#### macOS

```bash
# Apple Silicon
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "macos",
    "display_name": "macOS (Apple Silicon)",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "dmg",
    "min_os": "12.0"
  }'

# Intel
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "macos",
    "display_name": "macOS (Intel)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "dmg",
    "min_os": "12.0"
  }'
```

::: tip 유니버설 바이너리
유니버설 macOS 바이너리를 빌드하는 경우 별도의 arm64 및 x86_64 변형 대신 `arch: "universal"`로 단일 변형을 생성합니다.
:::

#### Windows

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "windows",
    "display_name": "Windows",
    "identifier": "com.example.myapp",
    "arch": "x64",
    "installer_type": "exe",
    "min_os": "10"
  }'
```

#### Linux

```bash
# Debian/Ubuntu용 DEB
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "linux",
    "display_name": "Linux (DEB)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "deb"
  }'

# AppImage (범용)
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "linux",
    "display_name": "Linux (AppImage)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "appimage"
  }'
```

### 플랫폼 감지

Dist의 제품 페이지는 User-Agent를 통해 방문자의 운영 체제를 감지하고 일치하는 다운로드 버튼을 강조합니다. 데스크탑 사용자는 자신의 플랫폼 변형을 상단에서 보고 다른 플랫폼을 아래에서 볼 수 있습니다.

### 데스크탑 빌드 업로드

업로드는 모바일 플랫폼과 동일하게 작동합니다:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_macos_arm64" \
  -F "app_file=@MyApp-arm64.dmg" \
  -F "version=2.0.0" \
  -F "build=200" \
  -F "changelog=Native Apple Silicon support"
```

::: info 데스크탑은 자동 감지 없음
iOS IPA 및 Android APK 파일과 달리 데스크탑 바이너리 (DMG, EXE, DEB 등)는 Dist가 자동으로 추출할 수 있는 표준화된 메타데이터를 포함하지 않습니다. 데스크탑 빌드를 업로드할 때 항상 `version`과 `build`를 명시적으로 제공하세요.
:::

### CI/CD 통합 예제

모든 데스크탑 플랫폼에 대한 빌드를 업로드하는 GitHub Actions 워크플로우:

```yaml
jobs:
  upload:
    strategy:
      matrix:
        include:
          - platform: macos
            variant_id: var_macos_arm64
            file: dist/MyApp-arm64.dmg
          - platform: windows
            variant_id: var_windows_x64
            file: dist/MyApp-Setup.exe
          - platform: linux
            variant_id: var_linux_x64
            file: dist/MyApp.AppImage
    steps:
      - name: Upload to Dist
        run: |
          curl -X POST ${{ secrets.DIST_URL }}/upload \
            -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
            -F "variant_id=${{ matrix.variant_id }}" \
            -F "app_file=@${{ matrix.file }}" \
            -F "version=${{ github.ref_name }}" \
            -F "build=${{ github.run_number }}"
```

### 다음 단계

- [iOS 배포](#ios) -- iOS OTA 설치 및 UDID 바인딩
- [Android 배포](#android) -- Android APK 배포
- [업로드 API](/ko/dist/api/#upload) -- 전체 업로드 엔드포인트 레퍼런스
