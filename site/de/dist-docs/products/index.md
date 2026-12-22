---
title: Produktverwaltung
description: "Multi-Plattform-Produkte in Dist erstellen und verwalten. Produkte sind die übergeordnete Entität, die Plattform-Varianten und Releases unter einer einzigen Download-Seite zusammenfasst."
---
# Produktverwaltung

Produkte sind die übergeordnete Organisationseinheit in Dist. Jedes Produkt repräsentiert eine einzelne Anwendung und kann mehrere Plattform-Varianten enthalten (iOS, Android, macOS, Windows, Linux). Ein Produkt hat eine eigene öffentliche Download-Seite, Icon und Slug-URL.

## Konzepte

```mermaid
graph TD
    PRODUCT["Produkt<br/>Name · Slug · Icon · Beschreibung"]
    VAR1["Variante: iOS<br/>com.example.app · ipa · arm64"]
    VAR2["Variante: Android<br/>com.example.app · apk"]
    VAR3["Variante: macOS<br/>dmg · arm64"]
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

- **Produkt**: Die logische Anwendung. Hat einen eindeutigen Slug, der zur Download-Seiten-URL wird (`/products/:slug`).
- **Variante**: Ein plattformspezifisches Build-Target unter einem Produkt. Siehe [Plattform-Varianten](#variants).
- **Release**: Ein bestimmter hochgeladener Build unter einer Variante. Siehe [Release-Verwaltung](#releases).

## Produkt erstellen

### Über das Admin-Panel

1. Im Admin-Panel zu **Produkte** navigieren.
2. Auf **Produkt erstellen** klicken.
3. Felder ausfüllen:

| Feld | Erforderlich | Beschreibung |
|------|-------------|-------------|
| Name | Ja | Anzeigename (z.B. "MeineApp") |
| Slug | Ja | URL-Bezeichner (z.B. "meineapp"). Muss eindeutig sein. |
| Beschreibung | Nein | Kurze App-Beschreibung auf der Download-Seite |
| Icon | Nein | App-Icon (als Bilddatei hochgeladen) |

4. Auf **Speichern** klicken.

### Über API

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

## Produkte auflisten

### Über das Admin-Panel

Die **Produkte**-Seite im Admin-Panel zeigt alle Produkte mit Variantenanzahl und Gesamt-Downloads.

### Über API

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

Antwort:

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

## Produkt aktualisieren

```bash
curl -X PUT http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp Pro",
    "description": "Updated description"
  }'
```

## Produkt löschen

::: danger Kaskadierendes Löschen
Das Löschen eines Produkts entfernt dauerhaft alle Varianten, Releases und hochgeladenen Dateien.
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## Veröffentlichen und Unveröffentlichen

Produkte können veröffentlicht oder unveröffentlicht werden. Unveröffentlichte Produkte geben auf ihrer öffentlichen Download-Seite einen 404-Fehler zurück.

```bash
# Unveröffentlichen
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/unpublish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"

# Veröffentlichen
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/publish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## Öffentliche Download-Seite

Jedes veröffentlichte Produkt hat eine öffentliche Download-Seite unter:

```
https://ihre-domain.com/products/:slug
```

Die Seite bietet:
- App-Icon, Name und Beschreibung
- Plattformspezifische Download-Buttons (automatisch basierend auf dem Gerät des Besuchers erkannt)
- QR-Code für mobiles Scannen
- Release-Verlauf mit Versionsnummern und Changelogs
- iOS `itms-services://`-Links für OTA-Installation

## ID-Format

Produkt-IDs verwenden das Präfix `prd_` gefolgt von einem zufälligen String (z.B. `prd_abc123`). IDs werden automatisch generiert und können nicht geändert werden.

## Nächste Schritte

- [Plattform-Varianten](#variants) -- iOS-, Android- und Desktop-Varianten zum Produkt hinzufügen
- [Release-Verwaltung](#releases) -- Builds hochladen und verwalten
- [Distributions-Übersicht](/de/dist/distribution/) -- Wie Endbenutzer Apps installieren

---

## Plattform-Varianten {#variants}

Eine Variante repräsentiert ein plattformspezifisches Build-Target unter einem Produkt. Jede Variante hat eine eigene Plattform, Bezeichner (Bundle-ID oder Paketname), Architektur und Installer-Typ. Releases werden zu bestimmten Varianten hochgeladen.

### Unterstützte Plattformen

| Plattform | Bezeichner-Beispiel | Installer-Typ | Architektur |
|-----------|-------------------|--------------|------------|
| `ios` | `com.example.myapp` | `ipa` | `arm64` |
| `android` | `com.example.myapp` | `apk` | `universal`, `arm64-v8a`, `armeabi-v7a` |
| `macos` | `com.example.myapp` | `dmg`, `pkg`, `zip` | `arm64`, `x86_64`, `universal` |
| `windows` | `com.example.myapp` | `exe`, `msi`, `zip` | `x64`, `arm64` |
| `linux` | `com.example.myapp` | `deb`, `rpm`, `appimage`, `tar.gz` | `x86_64`, `aarch64` |

### Variante erstellen

#### Über das Admin-Panel

1. Das Produkt öffnen, zu dem eine Variante hinzugefügt werden soll.
2. Auf **Variante hinzufügen** klicken.
3. Felder ausfüllen:

| Feld | Erforderlich | Beschreibung |
|------|-------------|-------------|
| Plattform | Ja | Ziel-Plattform (`ios`, `android`, `macos`, `windows`, `linux`) |
| Anzeigename | Ja | Lesbarer Name (z.B. "iOS", "Android ARM64") |
| Bezeichner | Ja | Bundle-ID oder Paketname |
| Architektur | Nein | CPU-Architektur |
| Installer-Typ | Nein | Dateityp (`ipa`, `apk`, `dmg`, etc.) |
| Mindest-OS | Nein | Mindest-OS-Versionsanforderung |
| Sortierreihenfolge | Nein | Anzeigereihenfolge auf der Download-Seite (niedriger = zuerst) |

4. Auf **Speichern** klicken.

#### Über API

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

Antwort:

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

### Typisches Produkt-Setup

Ein typisches Multi-Plattform-Produkt könnte folgende Varianten haben:

```
MeineApp (Produkt)
├── iOS (com.example.myapp, ipa, arm64)
├── Android (com.example.myapp, apk, universal)
├── macOS Apple Silicon (com.example.myapp, dmg, arm64)
├── macOS Intel (com.example.myapp, dmg, x86_64)
├── Windows (com.example.myapp, exe, x64)
└── Linux (com.example.myapp, appimage, x86_64)
```

::: tip Einzelne Architektur vs. Mehrere
Für Plattformen, die universelle Binärdateien unterstützen (wie Android oder macOS), kann eine einzelne Variante mit `universal`-Architektur erstellt werden. Für Plattformen, bei denen separate Binärdateien pro Architektur ausgeliefert werden, eine Variante pro Architektur erstellen.
:::

### Variante aktualisieren

```bash
curl -X PUT http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "display_name": "iOS (Ad-Hoc)",
    "min_os": "16.0"
  }'
```

### Variante löschen

::: danger Kaskadierendes Löschen
Das Löschen einer Variante entfernt dauerhaft alle Releases und hochgeladenen Dateien.
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Varianten-Statistiken

Download-Statistiken für eine bestimmte Variante abrufen:

```bash
curl http://localhost:8000/admin/api/variants/var_def456/stats \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### ID-Format

Varianten-IDs verwenden das Präfix `var_` gefolgt von einem zufälligen String (z.B. `var_def456`).

### Nächste Schritte

- [Release-Verwaltung](#releases) -- Builds zu Varianten hochladen
- [iOS-Distribution](/de/dist/distribution/#ios) -- iOS-spezifische Variantenkonfiguration für OTA und UDID-Bindung
- [Desktop-Distribution](/de/dist/distribution/#desktop) -- macOS-, Windows- und Linux-Distributionsaspekte

---

## Release-Verwaltung {#releases}

Ein Release repräsentiert einen bestimmten hochgeladenen Build unter einer Variante. Jeder Release hat eine Versions-String, Build-Nummer, Changelog und die Binärdatei selbst. Releases werden auf der Produkt-Download-Seite in umgekehrter chronologischer Reihenfolge angezeigt.

### Release-Felder

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `id` | string | Automatisch generierte ID (z.B. `rel_b1cqa`) |
| `variant_id` | string | ID der übergeordneten Variante |
| `version` | string | Versions-String (z.B. "1.2.0") |
| `build` | integer | Build-Nummer (z.B. 120) |
| `changelog` | text | Release-Notizen (auf Download-Seite angezeigt) |
| `min_os` | string | Mindest-OS-Version |
| `channel` | string | Distributionskanal (z.B. "internal", "beta", "production") |
| `size_bytes` | integer | Dateigröße in Bytes |
| `sha256` | string | SHA-256-Hash der hochgeladenen Datei |
| `download_count` | integer | Anzahl der Downloads dieses Releases |
| `file_name` | string | Originaler Dateiname |
| `file_ext` | string | Dateiendung (z.B. "ipa", "apk") |
| `created_at` | datetime | Upload-Zeitstempel |

### Release hochladen

#### Standard-Upload

Eine Build-Datei zu einer bestimmten Variante hochladen:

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

Antwort:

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

#### Intelligenter Upload

Der Smart-Upload-Endpunkt erkennt Metadaten automatisch aus dem hochgeladenen Paket:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

::: tip Automatische Erkennung
Der intelligente Upload extrahiert folgende Informationen aus IPA- und APK-Dateien:
- **Bundle-ID / Paketname**
- **Versions-String** (CFBundleShortVersionString / versionName)
- **Build-Nummer** (CFBundleVersion / versionCode)
- **App-Icon** (extrahiert und als Produkt-Icon gespeichert)
- **Mindest-OS-Version**

Automatisch erkannte Felder können durch explizite Angabe in der Upload-Anfrage überschrieben werden.
:::

#### Upload-Felder

| Feld | Erforderlich | Beschreibung |
|------|-------------|-------------|
| `variant_id` | Ja | Ziel-Varianten-ID |
| `app_file` | Ja | Binärdatei (IPA, APK, DMG, etc.) |
| `version` | Nein | Versions-String (automatisch erkannt für IPA/APK) |
| `build` | Nein | Build-Nummer (automatisch erkannt für IPA/APK) |
| `channel` | Nein | Distributionskanal |
| `min_os` | Nein | Mindest-OS-Version |
| `changelog` | Nein | Release-Notizen |

### Dateispeicher

Hochgeladene Dateien werden gespeichert unter:

```
uploads/{product_id}/{variant_id}/{release_id}/filename.ext
```

Jeder Release hat auch einen `meta.json`-Snapshot (nur lokaler Speicher) für Wiederherstellungszwecke.

::: info S3-Speicher
Bei konfiguriertem S3-kompatiblen Speicher werden Dateien in den konfigurierten Bucket hochgeladen. Die Speicherpfadstruktur bleibt dieselbe. Für S3-Setup siehe [Konfiguration](/de/dist/deployment/#configuration).
:::

### Download-URLs

Jeder Release stellt mehrere URLs bereit:

| URL | Beschreibung |
|-----|-------------|
| `/d/:releaseID` | Direkter Binär-Download (unterstützt HTTP-Range-Anfragen) |
| `/ios/:releaseID/manifest.plist` | iOS OTA-Manifest (für `itms-services://`-Links) |
| `/products/:slug` | Produkt-Download-Seite |
| `/products/:slug?r=:releaseID` | Produktseite mit hervorgehobenem bestimmten Release |

### Release löschen

```bash
curl -X DELETE http://localhost:8000/admin/api/releases/rel_b1cqa \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

::: warning
Das Löschen eines Releases entfernt dauerhaft die hochgeladene Binärdatei und alle zugehörigen Metadaten.
:::

### Release-Daten exportieren

Alle Releases als CSV für Berichte exportieren:

```bash
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### CI/CD-Integration

Dist ist für den Aufruf aus CI/CD-Pipelines konzipiert. Ein typischer GitHub-Actions-Schritt:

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

### Nächste Schritte

- [Upload-API-Referenz](/de/dist/api/#upload) -- Vollständige Upload-Endpunkt-Dokumentation
- [iOS-Distribution](/de/dist/distribution/#ios) -- iOS OTA-Manifest und Installation
- [Distributions-Übersicht](/de/dist/distribution/) -- Wie Releases Endbenutzer erreichen
