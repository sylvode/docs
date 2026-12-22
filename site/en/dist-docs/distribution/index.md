---
title: Distribution Overview
description: How Dist distributes apps to end users across iOS, Android, macOS, Windows, and Linux platforms.
---
# Distribution Overview

Dist provides a unified distribution experience for all platforms. Each product gets a public download page that automatically detects the visitor's platform and shows the appropriate download button.

## How Distribution Works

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

## Product Download Page

Each published product has a public page at `/products/:slug`. The page includes:

- **App icon and name** from the product configuration
- **Platform detection** -- The page uses the browser's User-Agent to show the right download button first
- **QR code** -- Generated automatically for easy mobile scanning
- **Release history** -- All releases for the selected variant, newest first
- **Changelogs** -- Per-release notes displayed inline
- **Multiple variants** -- If a product has variants for multiple platforms, users can switch between them

## Platform-Specific Distribution

| Platform | Method | Details |
|----------|--------|---------|
| iOS | OTA via `itms-services://` | Manifest plist + direct IPA download. Requires HTTPS. |
| Android | Direct APK download | Browser downloads the APK. User enables "Install from unknown sources". |
| macOS | Direct download | DMG, PKG, or ZIP files downloaded via browser. |
| Windows | Direct download | EXE, MSI, or ZIP files downloaded via browser. |
| Linux | Direct download | DEB, RPM, AppImage, or tar.gz files downloaded via browser. |

## Direct Download Links

Every release has a direct download URL:

```
https://your-domain.com/d/:releaseID
```

This URL:
- Returns the binary file with the correct `Content-Type` and `Content-Disposition` headers
- Supports HTTP Range requests for resumable downloads
- Increments the download counter
- Works with any HTTP client (curl, wget, browsers)

## Event Tracking

Dist tracks three types of events:

| Event | Trigger | Tracked Data |
|-------|---------|-------------|
| `visit` | User opens the product page | IP, User-Agent, variant |
| `click` | User clicks a download button | IP, User-Agent, release ID |
| `download` | File is actually downloaded | IP, User-Agent, release ID |

Events can be viewed in the admin panel or exported as CSV:

```bash
curl -o events.csv http://localhost:8000/admin/exports/events.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## HTTPS Requirement

::: warning iOS Requires HTTPS
iOS OTA installation via `itms-services://` requires the server to use HTTPS with a valid TLS certificate. For local testing, you can use tools like `ngrok` or `mkcert`. For production, use a reverse proxy with Let's Encrypt. See [Production Deployment](/en/dist/deployment/#production).
:::

## Platform Guides

- [iOS Distribution](#ios) -- OTA installation, manifest generation, UDID device binding
- [Android Distribution](#android) -- APK distribution and installation
- [Desktop Distribution](#desktop) -- macOS, Windows, and Linux distribution

---

## iOS Distribution {#ios}

Dist provides full iOS OTA (Over-The-Air) distribution support, including `itms-services://` manifest generation, UDID device binding for ad-hoc provisioning, and optional Apple Developer API integration for automatic device registration.

### How iOS OTA Works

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

iOS uses the `itms-services://` protocol to install apps directly from a web page. When a user taps the install button, Safari hands off to the system installer, which:

1. Fetches the manifest plist from Dist
2. Downloads the IPA file
3. Installs the app on the device

::: warning HTTPS Required
iOS OTA installation requires HTTPS with a valid TLS certificate. Self-signed certificates will not work. For local testing, use `ngrok` to create a temporary HTTPS tunnel.
:::

### Manifest Generation

Dist automatically generates the `manifest.plist` file for each iOS release. The manifest is served at:

```
GET /ios/:releaseID/manifest.plist
```

The manifest contains:
- Bundle identifier (from the variant's identifier field)
- Bundle version (from the release version)
- Download URL (pointing to `/d/:releaseID`)
- App title

The `itms-services://` install link is:

```
itms-services://?action=download-manifest&url=https://your-domain.com/ios/rel_xxx/manifest.plist
```

This link is automatically included in the upload API response and displayed on the product page.

### UDID Device Binding

For ad-hoc distribution, iOS devices must be registered in the app's provisioning profile. Dist provides a UDID binding flow that collects device identifiers from users.

#### How UDID Binding Works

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

#### UDID Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/udid/profile.mobileconfig?variant=:variantID` | GET | Download the mobile configuration profile |
| `/udid/callback` | POST | Callback from iOS after profile installation (contains UDID) |
| `/udid/status?variant=:variantID` | GET | Check if the current device is bound |

#### Security

The UDID binding flow uses one-time nonces to prevent replay attacks:
- Each profile download generates a unique nonce
- The nonce is embedded in the callback URL
- Once used, the nonce cannot be reused
- Nonces expire after a configurable timeout

### Apple Developer API Integration

Dist can automatically register devices with your Apple Developer account, eliminating the manual step of adding UDIDs in the Apple Developer Portal.

#### Setup

1. Go to **Admin Panel > Settings > Apple Developer API**.
2. Enter your App Store Connect API credentials:

| Field | Description |
|-------|-------------|
| Key ID | API Key ID (e.g., "ABC123DEF4") |
| Issuer ID | Issuer ID (UUID format) |
| Private Key | PEM-format private key content |
| Team ID | Your Apple Developer Team ID |

::: tip Creating API Keys
In the [Apple Developer Portal](https://developer.apple.com/account/resources/authkeys/list), create an API key with "Devices" permission. Download the `.p8` private key file -- it can only be downloaded once.
:::

#### Registering Devices

Once configured, you can register devices with Apple from the admin panel:

**Single device:**

```bash
curl -X POST http://localhost:8000/admin/api/devices/DEVICE_ID/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

**Batch registration:**

```bash
curl -X POST http://localhost:8000/admin/api/devices/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Check Apple API Status

```bash
curl http://localhost:8000/admin/api/apple/status \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### List Apple-Registered Devices

```bash
curl http://localhost:8000/admin/api/apple/devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Ad-Hoc Distribution Workflow

The complete workflow for iOS ad-hoc distribution:

1. **User binds device** -- Visits the product page, installs the mobileconfig profile, UDID is captured.
2. **Admin registers device** -- In the admin panel, register the device with Apple (or use batch registration).
3. **Developer re-signs IPA** -- Update the provisioning profile to include the new device, re-sign the IPA.
4. **Upload new build** -- Upload the re-signed IPA to Dist.
5. **User installs** -- The user can now install the app via the product page.

::: info Enterprise Distribution
If you have an Apple Enterprise Developer account, you can skip UDID binding entirely. Enterprise profiles allow installation on any device. Set the variant accordingly and upload enterprise-signed IPAs.
:::

### Managing iOS Devices

View all bound devices in the admin panel or via API:

```bash
curl http://localhost:8000/admin/api/ios_devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

Export devices as CSV:

```bash
curl -o devices.csv http://localhost:8000/admin/exports/ios_devices.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Next Steps

- [Android Distribution](#android) -- Android APK distribution
- [Upload API](/en/dist/api/#upload) -- Automate iOS uploads from CI/CD
- [Production Deployment](/en/dist/deployment/#production) -- Set up HTTPS for iOS OTA

---

## Android Distribution {#android}

Android distribution in Dist is straightforward: upload an APK file, and users download it directly from the product page. Dist auto-detects Android devices and shows the appropriate download button.

### How It Works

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

Unlike iOS, Android does not require a special protocol for installation. The APK file is downloaded directly via HTTP(S), and the user installs it using the system package installer.

### Setting Up an Android Variant

Create an Android variant for your product:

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

::: tip Architecture Variants
If you build separate APKs per architecture, create multiple variants:
- `Android ARM64` (arch: `arm64-v8a`)
- `Android ARM` (arch: `armeabi-v7a`)
- `Android x86_64` (arch: `x86_64`)

If you ship a universal APK or AAB, a single variant with `universal` architecture is sufficient.
:::

### Uploading APK Files

#### Standard Upload

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk" \
  -F "version=2.1.0" \
  -F "build=210" \
  -F "changelog=Added dark mode support"
```

#### Smart Upload

Smart upload auto-extracts metadata from APK files:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk"
```

Extracted metadata includes:
- Package name (`com.example.myapp`)
- Version name (`2.1.0`)
- Version code (`210`)
- App icon
- Minimum SDK version

### User Installation

When a user visits the product page on an Android device:

1. The page auto-detects the Android platform.
2. The user taps the **Download** button.
3. The browser downloads the APK file.
4. Android prompts the user to install the APK.

::: warning Unknown Sources
Users must enable "Install from unknown sources" (or "Install unknown apps" on newer Android versions) in their device settings before installing APKs from Dist. This is a standard Android requirement for sideloaded apps.
:::

### Direct Download Link

Each release has a direct download URL that works with any HTTP client:

```bash
# Download via curl
curl -LO http://localhost:8000/d/rel_xxx

# Download via wget
wget http://localhost:8000/d/rel_xxx
```

This URL supports HTTP Range requests for resumable downloads over slow connections.

### Next Steps

- [Desktop Distribution](#desktop) -- macOS, Windows, and Linux distribution
- [Release Management](/en/dist/products/#releases) -- Version and manage your APK releases
- [Upload API](/en/dist/api/#upload) -- Automate APK uploads from CI/CD

---

## Desktop Distribution {#desktop}

Dist distributes desktop applications (macOS, Windows, Linux) through direct file downloads. Desktop users visit the product page, click the download button, and receive the installer file for their platform.

### Supported Formats

| Platform | Common Formats | Notes |
|----------|---------------|-------|
| macOS | `.dmg`, `.pkg`, `.zip` | DMG for disk images, PKG for installers, ZIP for app bundles |
| Windows | `.exe`, `.msi`, `.zip` | EXE for installers, MSI for Windows Installer, ZIP for portable |
| Linux | `.deb`, `.rpm`, `.appimage`, `.tar.gz` | DEB for Debian/Ubuntu, RPM for Fedora/RHEL, AppImage for universal |

### Setting Up Desktop Variants

Create variants for each platform and architecture combination you support:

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

::: tip Universal Binary
If you build a universal macOS binary, create a single variant with `arch: "universal"` instead of separate arm64 and x86_64 variants.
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
# DEB for Debian/Ubuntu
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

# AppImage (universal)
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

### Platform Detection

Dist's product page detects the visitor's operating system via User-Agent and highlights the matching download button. Desktop users see their platform's variant at the top, with other platforms available below.

### Uploading Desktop Builds

Upload works the same as for mobile platforms:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_macos_arm64" \
  -F "app_file=@MyApp-arm64.dmg" \
  -F "version=2.0.0" \
  -F "build=200" \
  -F "changelog=Native Apple Silicon support"
```

::: info No Auto-Detection for Desktop
Unlike iOS IPA and Android APK files, desktop binaries (DMG, EXE, DEB, etc.) do not contain standardized metadata that Dist can auto-extract. Always provide `version` and `build` explicitly when uploading desktop builds.
:::

### CI/CD Integration Example

A GitHub Actions workflow that uploads builds for all desktop platforms:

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

### Next Steps

- [iOS Distribution](#ios) -- iOS OTA installation and UDID binding
- [Android Distribution](#android) -- Android APK distribution
- [Upload API](/en/dist/api/#upload) -- Full upload endpoint reference
