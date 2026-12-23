---
title: Installation
description: "Dist mit Docker, Docker Compose installieren oder aus dem Quellcode mit Go und Node.js bauen."
---
# Installation

Dist unterstützt zwei Installationsmethoden: Docker (empfohlen) und Bauen aus dem Quellcode.

::: tip Empfohlen
**Docker** ist der schnellste Einstieg. Ein einziger Befehl liefert eine vollständig funktionierende Dist-Instanz ohne Build-Tools.
:::

## Voraussetzungen

| Anforderung | Minimum | Hinweise |
|-------------|---------|---------|
| Docker | 20.10+ | Oder Podman 3.0+ |
| Go (nur Quellcode-Build) | 1.25+ | Für Docker nicht benötigt |
| Node.js (nur Quellcode-Build) | 20+ | Zum Bauen des Frontends |
| Speicherplatz | 100 MB | Zuzüglich Speicher für hochgeladene Builds |

## Methode 1: Docker (Empfohlen)

Das offizielle Image pullen und ausführen:

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  ghcr.io/sylvode/dist:latest
```

`http://localhost:8000/admin` besuchen und mit dem Standard-Token `dev-admin-token` anmelden.

::: warning Sicherheit
Die Standard-Token sind nur für die Entwicklung. Sichere Token konfigurieren, bevor Dist dem Internet ausgesetzt wird. Siehe [Produktions-Deployment](/de/dist/deployment/#production).
:::

### Mit persistentem Speicher

Volumes für die Datenbank und hochgeladene Dateien einbinden:

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### Mit benutzerdefinierter Konfiguration

Eine `config.json`-Datei für vollständige Kontrolle über alle Einstellungen einbinden:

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

Alle verfügbaren Optionen finden sich in der [Konfigurationsreferenz](/de/dist/deployment/#configuration).

### Umgebungsvariablen

Konfigurationswerte ohne Konfigurationsdatei überschreiben:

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

| Variable | Beschreibung | Standard |
|----------|-------------|---------|
| `DIST_PORT` | HTTP-Port | `8000` |
| `DIST_DATA_DIR` | Datenbankverzeichnis | `data` |
| `DIST_PRIMARY_DOMAIN` | Öffentliche Domain-URL | `http://localhost:8000` |
| `DIST_ADMIN_TOKEN` | Admin-Token | `dev-admin-token` |
| `DIST_UPLOAD_TOKEN` | Upload-Token | `dev-upload-token` |

## Methode 2: Docker Compose

Eine `docker-compose.yml` erstellen:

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

Dienst starten:

```bash
docker compose up -d
```

## Methode 3: Aus dem Quellcode bauen

Repository klonen:

```bash
git clone https://github.com/sylvode/dist.git
cd dist
```

### Mit Make

Das Makefile automatisiert den vollständigen Build:

```bash
make build   # baut Frontend + Backend
make run     # startet den Server
```

### Manueller Build

Zuerst die Frontend-Anwendungen bauen, dann das Go-Backend:

```bash
# Öffentliche Download-Seite bauen
cd web/front && npm ci && npm run build && cd ../..

# Admin-Panel bauen
cd web/admin && npm ci && npm run build && cd ../..

# Go-Binary bauen
go build -o dist ./cmd/server
```

Das Frontend wird in `internal/web/dist/` kompiliert und über `go:embed` in das Go-Binary eingebettet. Das resultierende `dist`-Binary ist vollständig eigenständig.

### Binary ausführen

```bash
./dist
```

Dist startet standardmäßig auf Port 8000. Die SQLite-Datenbank wird automatisch im `data/`-Verzeichnis erstellt.

## Installation verifizieren

Browser auf `http://localhost:8000/admin` öffnen und mit dem Admin-Token anmelden. Das Admin-Dashboard sollte angezeigt werden.

Den Health-Endpunkt prüfen:

```bash
curl http://localhost:8000/healthz
```

Erwartete Antwort:

```json
{"ok": true}
```

## Nächste Schritte

- [Schnellstart](#quickstart) -- Ersten Build in 5 Minuten hochladen
- [Konfigurationsreferenz](/de/dist/deployment/#configuration) -- Alle Konfigurationsoptionen
- [Docker-Deployment](/de/dist/deployment/#docker) -- Docker Compose und Multi-Architektur-Builds

---

## Schnellstart {#quickstart}

Diese Anleitung führt durch das Starten von Dist, das Erstellen eines Produkts, das Hochladen eines Builds und das Teilen der Download-Seite -- alles in unter 5 Minuten.

### Schritt 1: Dist starten

```bash
docker run -d --name dist -p 8000:8000 ghcr.io/sylvode/dist:latest
```

`http://localhost:8000/admin` im Browser öffnen. Mit dem Standard-Admin-Token anmelden: `dev-admin-token`.

### Schritt 2: Produkt erstellen

1. Im Admin-Panel auf **Produkte** in der Seitenleiste klicken.
2. Auf **Produkt erstellen** klicken.
3. Produktdetails ausfüllen:
   - **Name**: App-Name (z.B. "MeineApp")
   - **Slug**: URL-freundlicher Bezeichner (z.B. "meineapp") -- wird zur Download-Seiten-URL
   - **Beschreibung**: Kurze Beschreibung der App
4. Auf **Speichern** klicken.

### Schritt 3: Variante hinzufügen

Eine Variante repräsentiert ein plattformspezifisches Build-Target. Jedes Produkt kann mehrere Varianten haben (iOS, Android, macOS, etc.).

1. Das gerade erstellte Produkt öffnen.
2. Auf **Variante hinzufügen** klicken.
3. Die Variante konfigurieren:
   - **Plattform**: Ziel-Plattform auswählen (z.B. "ios")
   - **Anzeigename**: Lesbarer Name (z.B. "iOS App Store")
   - **Bezeichner**: Bundle-ID oder Paketname (z.B. "com.example.myapp")
   - **Architektur**: CPU-Architektur (z.B. "arm64")
   - **Installer-Typ**: Dateityp (z.B. "ipa", "apk", "dmg")
4. Auf **Speichern** klicken.

### Schritt 4: Build hochladen

#### Über das Admin-Panel

1. Zur erstellten Variante navigieren.
2. Auf **Release hochladen** klicken.
3. Build-Datei auswählen (IPA, APK, DMG, etc.).
4. Version und Changelog ausfüllen (optional -- Dist erkennt automatisch aus IPA/APK-Metadaten).
5. Auf **Hochladen** klicken.

#### Über API (CI/CD)

Direkt aus der Build-Pipeline hochladen:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: dev-upload-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.0.0" \
  -F "changelog=Initial release"
```

::: tip Intelligenter Upload
Den Smart-Upload-Endpunkt für automatische Metadatenerkennung verwenden:
```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: dev-admin-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa"
```
Damit werden Bundle-ID, Version, Build-Nummer und Icon automatisch aus dem hochgeladenen Paket extrahiert.
:::

### Schritt 5: Download-Seite teilen

Die App ist jetzt verfügbar unter:

```
http://localhost:8000/products/meineapp
```

Diese Seite bietet:

- **Plattformerkennung** -- Zeigt automatisch den richtigen Download-Button basierend auf dem Gerät des Besuchers.
- **QR-Code** -- Scannen, um die Download-Seite auf einem Mobilgerät zu öffnen.
- **Pro-Release-Changelogs** -- Jeder Release zeigt Version und Changelog.
- **iOS OTA-Installation** -- iOS-Builds verwenden `itms-services://` für direkte Installation (erfordert HTTPS in der Produktion).

Diese URL oder den QR-Code mit Testern und Stakeholdern teilen.

### Was als nächstes?

| Ziel | Anleitung |
|------|----------|
| iOS Ad-hoc-Distribution mit UDID-Bindung einrichten | [iOS-Distribution](/de/dist/distribution/#ios) |
| S3/R2 für skalierbaren Dateispeicher konfigurieren | [Konfiguration](/de/dist/deployment/#configuration) |
| Uploads aus CI/CD automatisieren | [Upload-API](/de/dist/api/#upload) |
| Hinter Nginx mit HTTPS bereitstellen | [Produktions-Deployment](/de/dist/deployment/#production) |
| Android-, macOS- und Windows-Varianten hinzufügen | [Plattform-Varianten](/de/dist/products/#variants) |
