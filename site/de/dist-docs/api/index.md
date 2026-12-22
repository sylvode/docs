---
title: API-Übersicht
description: "Dist REST-API-Referenz. Token-basierte Authentifizierung, JSON-Antworten und Endpunkte für das Hochladen von Builds, die Verwaltung von Produkten und das Abfragen von Analysen."
---
# API-Übersicht

Dist stellt eine REST-API für das Hochladen von Builds, die Verwaltung von Produkten und das Abfragen von Analysen bereit. Alle programmatischen Interaktionen -- von CI/CD-Uploads bis zu Admin-Panel-Operationen -- laufen über diese API.

## Basis-URL

Alle API-Endpunkte sind relativ zur Dist-Server-URL:

```
https://ihre-domain.com
```

## Authentifizierung

Geschützte Endpunkte erfordern einen `X-Auth-Token`-Header. Dist verwendet zwei Token-Scopes:

| Scope | Kann | Header |
|-------|------|--------|
| `upload` | Builds hochladen | `X-Auth-Token: YOUR_UPLOAD_TOKEN` |
| `admin` | Vollständiger Admin-Zugriff (inkl. Upload) | `X-Auth-Token: YOUR_ADMIN_TOKEN` |

Token werden in `config.json` oder über Umgebungsvariablen konfiguriert. Siehe [Konfiguration](/de/dist/deployment/#configuration).

::: warning
Anfragen an geschützte Endpunkte ohne gültigen Token erhalten eine `401 Unauthorized`-Antwort.
:::

## Antwortformat

Alle JSON-Antworten folgen einer einheitlichen Struktur:

**Erfolg:**

```json
{
  "ok": true,
  "data": { ... }
}
```

**Fehler:**

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

### Fehlercodes

| Code | HTTP-Status | Beschreibung |
|------|------------|-------------|
| `BAD_REQUEST` | 400 | Ungültige Anfrageparameter |
| `UNAUTHORIZED` | 401 | Fehlender oder ungültiger Auth-Token |
| `FORBIDDEN` | 403 | Token hat nicht den erforderlichen Scope |
| `NOT_FOUND` | 404 | Ressource nicht gefunden |
| `INTERNAL_ERROR` | 500 | Server-Fehler |

## Endpunkt-Übersicht

### Öffentliche Endpunkte (Keine Auth)

| Methode | Pfad | Beschreibung |
|---------|------|-------------|
| GET | `/products/:slug` | Produkt-Download-Seite (HTML) |
| GET | `/d/:releaseID` | Direkter Datei-Download |
| GET | `/ios/:releaseID/manifest.plist` | iOS OTA-Manifest |
| GET | `/udid/profile.mobileconfig?variant=:id` | UDID-Bindungsprofil |
| POST | `/udid/callback` | UDID-Callback (von iOS) |
| GET | `/udid/status?variant=:id` | UDID-Bindungsstatus |
| GET | `/healthz` | Integritätsprüfung |

### Upload-Endpunkte (Upload-Token)

| Methode | Pfad | Beschreibung |
|---------|------|-------------|
| POST | `/upload` | Build-Datei hochladen |

### Admin-Endpunkte (Admin-Token)

| Methode | Pfad | Beschreibung |
|---------|------|-------------|
| POST | `/admin/api/smart-upload` | Intelligenter Upload mit automatischer Erkennung |
| GET | `/admin/api/products` | Produkte auflisten |
| POST | `/admin/api/products` | Produkt erstellen |
| GET | `/admin/api/products/:id` | Produkt mit Varianten abrufen |
| PUT | `/admin/api/products/:id` | Produkt aktualisieren |
| DELETE | `/admin/api/products/:id` | Produkt löschen |
| POST | `/admin/api/products/:id/variants` | Variante erstellen |
| PUT | `/admin/api/variants/:id` | Variante aktualisieren |
| DELETE | `/admin/api/variants/:id` | Variante löschen |
| GET | `/admin/api/variants/:id/stats` | Varianten-Statistiken |
| DELETE | `/admin/api/releases/:id` | Release löschen |
| PUT | `/admin/api/apps/:id/publish` | App veröffentlichen |
| PUT | `/admin/api/apps/:id/unpublish` | App unveröffentlichen |
| GET | `/admin/api/events` | Events abfragen |
| GET | `/admin/api/ios_devices` | iOS-Geräte auflisten |
| POST | `/admin/api/devices/:id/register-apple` | Gerät bei Apple registrieren |
| POST | `/admin/api/devices/register-apple` | Geräte stapelweise registrieren |
| GET | `/admin/api/settings` | Einstellungen abrufen |
| PUT | `/admin/api/settings` | Einstellungen aktualisieren |
| GET | `/admin/api/upload-config` | Upload-Konfiguration abrufen |
| GET | `/admin/api/apple/status` | Apple API-Status |
| GET | `/admin/api/apple/devices` | Apple-registrierte Geräte |

### Export-Endpunkte (Admin-Token)

| Methode | Pfad | Beschreibung |
|---------|------|-------------|
| GET | `/admin/exports/releases.csv` | Releases exportieren |
| GET | `/admin/exports/events.csv` | Events exportieren |
| GET | `/admin/exports/ios_devices.csv` | iOS-Geräte exportieren |

## ID-Format

Alle Ressourcen-IDs verwenden ein Präfix + zufälliger String-Format:

| Präfix | Ressource |
|--------|----------|
| `prd_` | Produkt |
| `var_` | Variante |
| `rel_` | Release |
| `app_` | App (Legacy) |

## Detaillierte Referenzen

- [Upload-API](#upload) -- Upload-Endpunkt mit Feldreferenz und Beispielen
- [Admin-API](#admin) -- Vollständige Admin-Endpunkt-Dokumentation

---

## Upload-API {#upload}

Dist bietet zwei Upload-Endpunkte: einen Standard-Upload für explizite Metadaten und einen intelligenten Upload, der Metadaten automatisch aus dem hochgeladenen Paket erkennt.

### Standard-Upload

```
POST /upload
Content-Type: multipart/form-data
X-Auth-Token: <upload_token oder admin_token>
```

#### Anfrage-Felder

| Feld | Erforderlich | Typ | Beschreibung |
|------|-------------|-----|-------------|
| `variant_id` | Ja | string | Ziel-Varianten-ID (z.B. `var_def456`) |
| `app_file` | Ja | Datei | Binärdatei (IPA, APK, DMG, EXE, etc.) |
| `version` | Nein | string | Versions-String (z.B. "1.2.0") |
| `build` | Nein | integer | Build-Nummer (z.B. 120) |
| `channel` | Nein | string | Distributionskanal (z.B. "internal", "beta") |
| `min_os` | Nein | string | Mindest-OS-Version (z.B. "15.0") |
| `changelog` | Nein | string | Release-Notizen-Text |

#### Beispiel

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

#### Antwort (201 Created)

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

Das `urls`-Objekt stellt sofort verwendbare Links bereit:
- `page` -- Produkt-Download-Seiten-URL
- `download` -- Direkter Binär-Download-URL
- `ios_manifest` -- iOS-Manifest-Plist-URL (nur iOS-Varianten)
- `ios_install` -- Vollständiger `itms-services://`-Installations-URL (nur iOS-Varianten)

### Intelligenter Upload

```
POST /admin/api/smart-upload
Content-Type: multipart/form-data
X-Auth-Token: <admin_token>
```

Der intelligente Upload akzeptiert dieselben Felder wie der Standard-Upload, erkennt Metadaten aber automatisch aus dem hochgeladenen Paket.

::: tip Was automatisch erkannt wird
Für **IPA-Dateien**: Bundle-ID, Version (CFBundleShortVersionString), Build-Nummer (CFBundleVersion), App-Icon, Mindest-iOS-Version.

Für **APK-Dateien**: Paketname, Versionsname, Versionscode, App-Icon, Mindest-SDK-Version.

Desktop-Formate (DMG, EXE, DEB, etc.) unterstützen keine automatische Erkennung. Version und Build-Nummer explizit angeben.
:::

#### Beispiel

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

Explizit angegebene Felder überschreiben automatisch erkannte Werte:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0-rc1" \
  -F "changelog=Release candidate 1"
```

### Fehlerantworten

#### Fehlende Varianten-ID (400)

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

#### Ungültiger Token (401)

```json
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid or missing auth token"
  }
}
```

#### Variante nicht gefunden (404)

```json
{
  "ok": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "variant not found"
  }
}
```

### CI/CD-Beispiele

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

#### Shell-Skript

```bash
#!/bin/bash
# upload.sh - Build zu Dist hochladen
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

### Nächste Schritte

- [Admin-API](#admin) -- Vollständige Admin-Endpunkt-Referenz
- [Release-Verwaltung](/de/dist/products/#releases) -- Hochgeladene Releases verwalten
- [Distributions-Übersicht](/de/dist/distribution/) -- Wie Uploads Endbenutzer erreichen

---

## Admin-API {#admin}

Alle Admin-Endpunkte erfordern den `X-Auth-Token`-Header mit einem admin-scope-Token. Admin-Token haben vollständigen Zugriff auf alle API-Operationen einschließlich Upload.

### Produkte

#### Produkte auflisten

```
GET /admin/api/products
```

Gibt alle Produkte mit grundlegenden Informationen zurück.

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Produkt erstellen

```
POST /admin/api/products
Content-Type: application/json
```

| Feld | Erforderlich | Beschreibung |
|------|-------------|-------------|
| `name` | Ja | Produkt-Anzeigename |
| `slug` | Ja | URL-Bezeichner (eindeutig) |
| `description` | Nein | Produktbeschreibung |

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "MyApp", "slug": "myapp", "description": "Cross-platform app"}'
```

#### Produkt abrufen

```
GET /admin/api/products/:productID
```

Gibt das Produkt mit allen Varianten zurück.

#### Produkt aktualisieren

```
PUT /admin/api/products/:productID
Content-Type: application/json
```

#### Produkt löschen

```
DELETE /admin/api/products/:productID
```

::: danger Kaskadierendes Löschen
Das Löschen eines Produkts entfernt dauerhaft alle Varianten, Releases und hochgeladenen Dateien.
:::

### Varianten

#### Variante erstellen

```
POST /admin/api/products/:productID/variants
Content-Type: application/json
```

| Feld | Erforderlich | Beschreibung |
|------|-------------|-------------|
| `platform` | Ja | `ios`, `android`, `macos`, `windows`, `linux` |
| `display_name` | Ja | Lesbarer Name |
| `identifier` | Ja | Bundle-ID oder Paketname |
| `arch` | Nein | CPU-Architektur |
| `installer_type` | Nein | Dateityp (`ipa`, `apk`, `dmg`, etc.) |
| `min_os` | Nein | Mindest-OS-Version |
| `sort_order` | Nein | Anzeigereihenfolge (niedriger = zuerst) |

#### Variante aktualisieren

```
PUT /admin/api/variants/:variantID
Content-Type: application/json
```

#### Variante löschen

```
DELETE /admin/api/variants/:variantID
```

::: danger Kaskadierendes Löschen
Das Löschen einer Variante entfernt dauerhaft alle Releases und hochgeladenen Dateien.
:::

#### Varianten-Statistiken

```
GET /admin/api/variants/:variantID/stats
```

Gibt Download-Zähler und andere Statistiken für die Variante zurück.

### Releases

#### Release löschen

```
DELETE /admin/api/releases/:releaseID
```

Entfernt den Release und die hochgeladene Binärdatei.

### Veröffentlichung

Steuern, ob ein Produkt/App auf der öffentlichen Download-Seite sichtbar ist.

#### Veröffentlichen

```
PUT /admin/api/apps/:appID/publish
```

#### Unveröffentlichen

```
PUT /admin/api/apps/:appID/unpublish
```

### Events

#### Events abfragen

```
GET /admin/api/events
```

Gibt Besuchs-, Klick- und Download-Events zurück. Unterstützt Abfrageparameter für Filterung.

| Parameter | Beschreibung |
|-----------|-------------|
| `type` | Event-Typ (`visit`, `click`, `download`) |
| `variant_id` | Nach Variante filtern |
| `release_id` | Nach Release filtern |

### iOS-Geräte

#### Geräte auflisten

```
GET /admin/api/ios_devices
```

Gibt alle iOS-Geräte zurück, die die UDID-Bindung abgeschlossen haben.

#### Gerät bei Apple registrieren

```
POST /admin/api/devices/:deviceID/register-apple
```

Registriert ein einzelnes Gerät beim Apple Developer-Konto.

#### Geräte stapelweise registrieren

```
POST /admin/api/devices/register-apple
```

Registriert alle nicht registrierten Geräte bei Apple in einem einzigen Stapelvorgang.

### Apple Developer API

#### Status prüfen

```
GET /admin/api/apple/status
```

Gibt zurück, ob Apple Developer API-Zugangsdaten konfiguriert und gültig sind.

#### Apple-Geräte auflisten

```
GET /admin/api/apple/devices
```

Gibt Geräte zurück, die im Apple Developer-Konto registriert sind.

### Einstellungen

#### Einstellungen abrufen

```
GET /admin/api/settings
```

Gibt aktuelle Systemeinstellungen zurück (Domains, Organisation, Speicher-Typ).

#### Einstellungen aktualisieren

```
PUT /admin/api/settings
Content-Type: application/json
```

Aktualisierbare Felder umfassen:
- `primary_domain` -- Öffentliche URL für Manifeste und Callbacks
- `secondary_domains` -- CDN oder alternative Domains
- `organization` -- Organisationsname in iOS-Profilen
- `storage_type` -- `local` oder `s3`
- S3-Konfiguration (Endpunkt, Bucket, Schlüssel, öffentliche URL)
- Apple Developer API-Zugangsdaten

#### Upload-Konfiguration abrufen

```
GET /admin/api/upload-config
```

Gibt die aktuelle Upload-Konfiguration einschließlich Speicher-Typ und Limits zurück.

### Exporte

Daten als CSV-Dateien für externe Analyse exportieren:

| Endpunkt | Daten |
|----------|-------|
| `GET /admin/exports/releases.csv` | Alle Releases mit Metadaten |
| `GET /admin/exports/events.csv` | Alle Events |
| `GET /admin/exports/ios_devices.csv` | Alle iOS-Geräte |

```bash
# Beispiel: Alle Releases exportieren
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Nächste Schritte

- [Upload-API](#upload) -- Upload-Endpunkt-Referenz
- [Konfiguration](/de/dist/deployment/#configuration) -- Server-Konfigurationsoptionen
- [Produktions-Deployment](/de/dist/deployment/#production) -- Admin-API absichern
