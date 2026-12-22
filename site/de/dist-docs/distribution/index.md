---
title: Distributions-Übersicht
description: "Wie Dist Apps auf iOS-, Android-, macOS-, Windows- und Linux-Plattformen an Endbenutzer verteilt."
---
# Distributions-Übersicht

Dist bietet ein einheitliches Distributionserlebnis für alle Plattformen. Jedes Produkt erhält eine öffentliche Download-Seite, die automatisch die Plattform des Besuchers erkennt und den passenden Download-Button anzeigt.

## Wie Distribution funktioniert

```mermaid
sequenceDiagram
    participant User as Endbenutzer
    participant Page as Produktseite
    participant Dist as Dist-Server
    participant Storage as Dateispeicher

    User->>Page: /products/:slug besuchen
    Page->>Page: Plattform erkennen (iOS/Android/Desktop)
    Page->>User: Plattformspezifischen Download-Button anzeigen

    alt iOS
        User->>Dist: Auf Installieren tippen
        Dist->>User: itms-services:// Weiterleitung
        User->>Dist: GET /ios/:id/manifest.plist
        Dist->>User: Manifest-XML zurückgeben
        User->>Storage: IPA herunterladen
    else Android
        User->>Dist: Auf Herunterladen tippen
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: APK herunterladen
    else Desktop
        User->>Dist: Auf Herunterladen klicken
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: Binärdatei herunterladen
    end
```

## Produkt-Download-Seite

Jedes veröffentlichte Produkt hat eine öffentliche Seite unter `/products/:slug`. Die Seite enthält:

- **App-Icon und Name** aus der Produktkonfiguration
- **Plattformerkennung** -- Die Seite verwendet den User-Agent des Browsers, um zuerst den richtigen Download-Button anzuzeigen
- **QR-Code** -- Automatisch für einfaches mobiles Scannen generiert
- **Release-Verlauf** -- Alle Releases für die ausgewählte Variante, neueste zuerst
- **Changelogs** -- Pro-Release-Notizen inline angezeigt
- **Mehrere Varianten** -- Wenn ein Produkt Varianten für mehrere Plattformen hat, können Benutzer zwischen ihnen wechseln

## Plattformspezifische Distribution

| Plattform | Methode | Details |
|-----------|---------|---------|
| iOS | OTA über `itms-services://` | Manifest-Plist + direkter IPA-Download. Erfordert HTTPS. |
| Android | Direkter APK-Download | Browser lädt APK herunter. Benutzer aktiviert "Installation aus unbekannten Quellen". |
| macOS | Direkter Download | DMG-, PKG- oder ZIP-Dateien über Browser heruntergeladen. |
| Windows | Direkter Download | EXE-, MSI- oder ZIP-Dateien über Browser heruntergeladen. |
| Linux | Direkter Download | DEB-, RPM-, AppImage- oder tar.gz-Dateien über Browser heruntergeladen. |

## Direkte Download-Links

Jeder Release hat eine direkte Download-URL:

```
https://ihre-domain.com/d/:releaseID
```

Diese URL:
- Gibt die Binärdatei mit den richtigen `Content-Type`- und `Content-Disposition`-Headern zurück
- Unterstützt HTTP-Range-Anfragen für fortsetzbare Downloads
- Erhöht den Download-Zähler
- Funktioniert mit jedem HTTP-Client (curl, wget, Browser)

## Event-Tracking

Dist verfolgt drei Arten von Events:

| Event | Auslöser | Erfasste Daten |
|-------|---------|---------------|
| `visit` | Benutzer öffnet die Produktseite | IP, User-Agent, Variante |
| `click` | Benutzer klickt auf einen Download-Button | IP, User-Agent, Release-ID |
| `download` | Datei wird tatsächlich heruntergeladen | IP, User-Agent, Release-ID |

Events können im Admin-Panel angezeigt oder als CSV exportiert werden:

```bash
curl -o events.csv http://localhost:8000/admin/exports/events.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## HTTPS-Anforderung

::: warning iOS erfordert HTTPS
iOS OTA-Installation über `itms-services://` erfordert, dass der Server HTTPS mit einem gültigen TLS-Zertifikat verwendet. Für lokale Tests können Tools wie `ngrok` oder `mkcert` verwendet werden. Für die Produktion einen Reverse Proxy mit Let's Encrypt verwenden. Siehe [Produktions-Deployment](/de/dist/deployment/#production).
:::

## Plattform-Anleitungen

- [iOS-Distribution](#ios) -- OTA-Installation, Manifest-Generierung, UDID-Gerätebindung
- [Android-Distribution](#android) -- APK-Distribution und Installation
- [Desktop-Distribution](#desktop) -- macOS-, Windows- und Linux-Distribution

---

## iOS-Distribution {#ios}

Dist bietet vollständige iOS OTA (Over-The-Air)-Distributionsunterstützung, einschließlich `itms-services://`-Manifest-Generierung, UDID-Gerätebindung für Ad-hoc-Bereitstellung und optionale Apple Developer API-Integration für automatische Geräteregistrierung.

### Wie iOS OTA funktioniert

```mermaid
sequenceDiagram
    participant User as iOS-Benutzer
    participant Safari as Safari-Browser
    participant Dist as Dist-Server
    participant Apple as Apple-Installationsdienst

    User->>Safari: Produktseite öffnen
    Safari->>Dist: GET /products/:slug
    Dist->>Safari: Installations-Button anzeigen
    User->>Safari: Auf "Installieren" tippen
    Safari->>Apple: itms-services://?action=download-manifest&url=...
    Apple->>Dist: GET /ios/:releaseID/manifest.plist
    Dist->>Apple: Manifest-XML zurückgeben
    Apple->>Dist: GET /d/:releaseID (IPA herunterladen)
    Dist->>Apple: IPA-Binary zurückgeben
    Apple->>User: App auf Gerät installieren
```

iOS verwendet das `itms-services://`-Protokoll, um Apps direkt von einer Webseite zu installieren. Wenn ein Benutzer auf den Installations-Button tippt, übergibt Safari an den System-Installer, der:

1. Das Manifest-Plist von Dist abruft
2. Die IPA-Datei herunterlädt
3. Die App auf dem Gerät installiert

::: warning HTTPS erforderlich
iOS OTA-Installation erfordert HTTPS mit einem gültigen TLS-Zertifikat. Selbstsignierte Zertifikate funktionieren nicht. Für lokale Tests `ngrok` verwenden, um einen temporären HTTPS-Tunnel zu erstellen.
:::

### Manifest-Generierung

Dist generiert automatisch die `manifest.plist`-Datei für jeden iOS-Release. Das Manifest wird bereitgestellt unter:

```
GET /ios/:releaseID/manifest.plist
```

Das Manifest enthält:
- Bundle-Bezeichner (aus dem Bezeichner-Feld der Variante)
- Bundle-Version (aus der Release-Version)
- Download-URL (zeigt auf `/d/:releaseID`)
- App-Titel

Der `itms-services://`-Installationslink lautet:

```
itms-services://?action=download-manifest&url=https://ihre-domain.com/ios/rel_xxx/manifest.plist
```

Dieser Link wird automatisch in die Upload-API-Antwort eingeschlossen und auf der Produktseite angezeigt.

### UDID-Gerätebindung

Für Ad-hoc-Distribution müssen iOS-Geräte im Bereitstellungsprofil der App registriert sein. Dist bietet einen UDID-Bindungsflow, der Gerätebezeichner von Benutzern erfasst.

#### Wie UDID-Bindung funktioniert

```mermaid
sequenceDiagram
    participant User as iOS-Benutzer
    participant Safari as Safari
    participant Dist as Dist-Server
    participant Settings as iOS-Einstellungen

    User->>Safari: Produktseite besuchen
    Safari->>Dist: GET /udid/profile.mobileconfig?variant=var_xxx
    Dist->>Safari: Mobile-Config-Profil zurückgeben
    Safari->>Settings: Zu Einstellungen weiterleiten
    Settings->>User: "Profil installieren"-Aufforderung
    User->>Settings: Auf "Installieren" tippen
    Settings->>Dist: POST /udid/callback (mit UDID-Nutzdaten)
    Dist->>Dist: UDID + Geräteinformationen speichern
    Dist->>Settings: Zu Status-Seite weiterleiten
    User->>Safari: GET /udid/status?variant=var_xxx
    Safari->>Dist: Bindungsstatus prüfen
    Dist->>User: "Gerät registriert"-Bestätigung
```

#### UDID-Endpunkte

| Endpunkt | Methode | Beschreibung |
|----------|---------|-------------|
| `/udid/profile.mobileconfig?variant=:variantID` | GET | Mobile-Konfigurationsprofil herunterladen |
| `/udid/callback` | POST | Callback von iOS nach Profilinstallation (enthält UDID) |
| `/udid/status?variant=:variantID` | GET | Prüfen, ob das aktuelle Gerät gebunden ist |

#### Sicherheit

Der UDID-Bindungsflow verwendet Einmal-Nonces, um Replay-Angriffe zu verhindern:
- Jeder Profildownload generiert eine eindeutige Nonce
- Die Nonce ist in die Callback-URL eingebettet
- Nach einmaliger Verwendung kann die Nonce nicht wiederverwendet werden
- Nonces laufen nach einem konfigurierbaren Timeout ab

### Apple Developer API-Integration

Dist kann Geräte automatisch beim Apple Developer-Konto registrieren und so den manuellen Schritt des Hinzufügens von UDIDs im Apple Developer Portal eliminieren.

#### Setup

1. Zu **Admin-Panel > Einstellungen > Apple Developer API** gehen.
2. App Store Connect API-Zugangsdaten eingeben:

| Feld | Beschreibung |
|------|-------------|
| Schlüssel-ID | API-Schlüssel-ID (z.B. "ABC123DEF4") |
| Aussteller-ID | Aussteller-ID (UUID-Format) |
| Privater Schlüssel | PEM-Format privater Schlüsselinhalt |
| Team-ID | Apple Developer Team-ID |

::: tip API-Schlüssel erstellen
Im [Apple Developer Portal](https://developer.apple.com/account/resources/authkeys/list) einen API-Schlüssel mit "Geräte"-Berechtigung erstellen. Die `.p8`-Privatschlüsseldatei herunterladen -- sie kann nur einmal heruntergeladen werden.
:::

#### Geräte registrieren

Nach der Konfiguration können Geräte mit Apple über das Admin-Panel registriert werden:

**Einzelnes Gerät:**

```bash
curl -X POST http://localhost:8000/admin/api/devices/DEVICE_ID/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

**Stapelregistrierung:**

```bash
curl -X POST http://localhost:8000/admin/api/devices/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Apple API-Status prüfen

```bash
curl http://localhost:8000/admin/api/apple/status \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Apple-registrierte Geräte auflisten

```bash
curl http://localhost:8000/admin/api/apple/devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Ad-hoc-Distributions-Workflow

Der vollständige Workflow für iOS Ad-hoc-Distribution:

1. **Benutzer bindet Gerät** -- Besucht die Produktseite, installiert das Mobileconfig-Profil, UDID wird erfasst.
2. **Admin registriert Gerät** -- Im Admin-Panel das Gerät bei Apple registrieren (oder Stapelregistrierung verwenden).
3. **Entwickler re-signiert IPA** -- Bereitstellungsprofil aktualisieren, um das neue Gerät einzuschließen, IPA neu signieren.
4. **Neuen Build hochladen** -- Die neu signierte IPA zu Dist hochladen.
5. **Benutzer installiert** -- Der Benutzer kann die App jetzt über die Produktseite installieren.

::: info Enterprise-Distribution
Mit einem Apple Enterprise Developer-Konto kann UDID-Bindung vollständig übersprungen werden. Enterprise-Profile erlauben die Installation auf jedem Gerät. Die Variante entsprechend setzen und Enterprise-signierte IPAs hochladen.
:::

### iOS-Geräte verwalten

Alle gebundenen Geräte im Admin-Panel oder über API anzeigen:

```bash
curl http://localhost:8000/admin/api/ios_devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

Geräte als CSV exportieren:

```bash
curl -o devices.csv http://localhost:8000/admin/exports/ios_devices.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Nächste Schritte

- [Android-Distribution](#android) -- Android APK-Distribution
- [Upload-API](/de/dist/api/#upload) -- iOS-Uploads aus CI/CD automatisieren
- [Produktions-Deployment](/de/dist/deployment/#production) -- HTTPS für iOS OTA einrichten

---

## Android-Distribution {#android}

Android-Distribution in Dist ist unkompliziert: Eine APK-Datei hochladen, und Benutzer laden sie direkt von der Produktseite herunter. Dist erkennt Android-Geräte automatisch und zeigt den passenden Download-Button an.

### Funktionsweise

```mermaid
sequenceDiagram
    participant User as Android-Benutzer
    participant Browser as Mobiler Browser
    participant Dist as Dist-Server
    participant Storage as Dateispeicher

    User->>Browser: Produktseite öffnen
    Browser->>Dist: GET /products/:slug
    Dist->>Browser: Android erkennen, APK-Download anzeigen
    User->>Browser: Auf "Herunterladen" tippen
    Browser->>Dist: GET /d/:releaseID
    Dist->>Storage: APK-Datei bereitstellen
    Storage->>Browser: APK herunterladen
    Browser->>User: "Öffnen" / Installations-Aufforderung
```

Im Gegensatz zu iOS erfordert Android kein spezielles Protokoll für die Installation. Die APK-Datei wird direkt über HTTP(S) heruntergeladen, und der Benutzer installiert sie mit dem System-Paket-Installer.

### Android-Variante einrichten

Eine Android-Variante für das Produkt erstellen:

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

::: tip Architektur-Varianten
Wenn separate APKs pro Architektur gebaut werden, mehrere Varianten erstellen:
- `Android ARM64` (arch: `arm64-v8a`)
- `Android ARM` (arch: `armeabi-v7a`)
- `Android x86_64` (arch: `x86_64`)

Bei einem universellen APK oder AAB reicht eine einzelne Variante mit `universal`-Architektur.
:::

### APK-Dateien hochladen

#### Standard-Upload

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk" \
  -F "version=2.1.0" \
  -F "build=210" \
  -F "changelog=Added dark mode support"
```

#### Intelligenter Upload

Der intelligente Upload extrahiert Metadaten automatisch aus APK-Dateien:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk"
```

Extrahierte Metadaten umfassen:
- Paketname (`com.example.myapp`)
- Versionsname (`2.1.0`)
- Versionscode (`210`)
- App-Icon
- Mindest-SDK-Version

### Benutzerinstallation

Wenn ein Benutzer die Produktseite auf einem Android-Gerät besucht:

1. Die Seite erkennt automatisch die Android-Plattform.
2. Der Benutzer tippt auf den **Herunterladen**-Button.
3. Der Browser lädt die APK-Datei herunter.
4. Android fordert den Benutzer auf, die APK zu installieren.

::: warning Unbekannte Quellen
Benutzer müssen "Installation aus unbekannten Quellen" (oder "Unbekannte Apps installieren" auf neueren Android-Versionen) in ihren Geräteeinstellungen aktivieren, bevor sie APKs von Dist installieren. Dies ist eine Standard-Android-Anforderung für sideloaded Apps.
:::

### Direkter Download-Link

Jeder Release hat eine direkte Download-URL, die mit jedem HTTP-Client funktioniert:

```bash
# Download über curl
curl -LO http://localhost:8000/d/rel_xxx

# Download über wget
wget http://localhost:8000/d/rel_xxx
```

Diese URL unterstützt HTTP-Range-Anfragen für fortsetzbare Downloads über langsame Verbindungen.

### Nächste Schritte

- [Desktop-Distribution](#desktop) -- macOS-, Windows- und Linux-Distribution
- [Release-Verwaltung](/de/dist/products/#releases) -- APK-Releases versionieren und verwalten
- [Upload-API](/de/dist/api/#upload) -- APK-Uploads aus CI/CD automatisieren

---

## Desktop-Distribution {#desktop}

Dist verteilt Desktop-Anwendungen (macOS, Windows, Linux) über direkte Datei-Downloads. Desktop-Benutzer besuchen die Produktseite, klicken auf den Download-Button und erhalten die Installer-Datei für ihre Plattform.

### Unterstützte Formate

| Plattform | Häufige Formate | Hinweise |
|-----------|----------------|---------|
| macOS | `.dmg`, `.pkg`, `.zip` | DMG für Disk-Images, PKG für Installer, ZIP für App-Bundles |
| Windows | `.exe`, `.msi`, `.zip` | EXE für Installer, MSI für Windows Installer, ZIP für portabel |
| Linux | `.deb`, `.rpm`, `.appimage`, `.tar.gz` | DEB für Debian/Ubuntu, RPM für Fedora/RHEL, AppImage für universal |

### Desktop-Varianten einrichten

Varianten für jede Plattform- und Architektur-Kombination erstellen:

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

::: tip Universelles Binary
Bei einem universellen macOS-Binary eine einzelne Variante mit `arch: "universal"` anstatt separater arm64- und x86_64-Varianten erstellen.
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
# DEB für Debian/Ubuntu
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

### Plattformerkennung

Die Produktseite von Dist erkennt das Betriebssystem des Besuchers über User-Agent und hebt den passenden Download-Button hervor. Desktop-Benutzer sehen die Variante ihrer Plattform oben, mit anderen Plattformen darunter.

### Desktop-Builds hochladen

Upload funktioniert wie für mobile Plattformen:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_macos_arm64" \
  -F "app_file=@MyApp-arm64.dmg" \
  -F "version=2.0.0" \
  -F "build=200" \
  -F "changelog=Native Apple Silicon support"
```

::: info Keine automatische Erkennung für Desktop
Im Gegensatz zu iOS IPA- und Android APK-Dateien enthalten Desktop-Binärdateien (DMG, EXE, DEB, etc.) keine standardisierten Metadaten, die Dist automatisch extrahieren kann. Bei Desktop-Builds immer `version` und `build` explizit angeben.
:::

### CI/CD-Integrationsbeispiel

Ein GitHub-Actions-Workflow, der Builds für alle Desktop-Plattformen hochlädt:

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

### Nächste Schritte

- [iOS-Distribution](#ios) -- iOS OTA-Installation und UDID-Bindung
- [Android-Distribution](#android) -- Android APK-Distribution
- [Upload-API](/de/dist/api/#upload) -- Vollständige Upload-Endpunkt-Referenz
