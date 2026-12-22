---
title: Konfigurationsreferenz
description: "Sylvode liest jede Einstellung aus einer TOML-Datei (config/sylvode.toml) und keine Umgebungsvariablen. Referenz für jeden Abschnitt, die Compose-Dateien, die Compose-Variablen und das Logging."
---
# Konfigurationsreferenz

**Eine TOML-Datei, keine Umgebungsvariablen.** Die Binaries `api`, `worker`, `mcp-server` und `sylvode` lesen jede Einstellung aus einer einzigen Konfigurationsdatei und überhaupt keine Umgebungsvariable.

- Der Pfad stammt aus `--config <PATH>` und ist standardmäßig `config/sylvode.toml`, relativ zum Arbeitsverzeichnis des Prozesses.
- Fehlt die neue Datei, wird eine alte `config/openpr.toml` mit Veraltungswarnung verwendet. Existieren beide, schlägt der Start fehl, bis `--config` eine davon auswählt.
- Eine fehlende Datei ist ein Startfehler. Die Binaries erfinden niemals eine Datenbank-URL oder einen Signaturschlüssel.
- Unbekannte Schlüssel werden abgelehnt; eine falsch geschriebene Einstellung lässt den Start also fehlschlagen, statt ignoriert zu werden.
- Jeder vorhandene Wert wird beim Start auf seine Form geprüft; ob ein erforderlicher Wert vorhanden sein muss, entscheidet das Binary, das ihn benötigt. Eine reine MCP-Bereitstellung braucht daher keinen Abschnitt `[database]` und keinen Abschnitt `[auth]`. Die Prüfung meldet alle Probleme in einem einzigen Fehler.

`config/sylvode.example.toml` im Repository ist die kommentierte Referenz:

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

Werte, die noch `replace_with_` enthalten, leere Zeichenketten und nicht expandierte `${...}`-Vorlagen werden abgelehnt.

## Abschnitte

| Abschnitt | Gelesen von | Schlüssel (Standardwerte in Klammern) |
|---------|---------|--------------------------------|
| `[server]` | api, worker | `app_name` (der Name des Binarys), `bind_addr` (der eigene Standard jedes Binarys; die API lauscht auf `0.0.0.0:8081`) |
| `[database]` | api, worker | `url` (**erforderlich**; vollständige URL einschließlich Passwort, wird nie protokolliert), `max_connections` (`20`), `min_connections` (`2`), `connect_timeout_seconds` (`5`), `idle_timeout_seconds` (`30`), `acquire_timeout_seconds` (`5`) |
| `[auth]` | api, worker | `jwt_secret` (**erforderlich**; mindestens 16 Zeichen, 64 Hex-Zeichen empfohlen), `access_ttl_seconds` (`1296000`, 15 Tage), `refresh_ttl_seconds` (`1728000`, 20 Tage), `default_author_id` (optional; eine echte Benutzer-UUID ungleich nil), `allow_insecure_cookies` (`false`; nur akzeptiert, wenn `server.bind_addr` eine Loopback-Adresse ist) |
| `[logging]` | alle | `filter` (`tracing`-Direktiven; Standard `<service>=info,tower_http=info`), `format` -- `json` oder `text` (`json`), `output` -- `stderr` oder `stdout` (`stderr`) |
| `[storage]` | api, worker | `backend` -- `local` oder `s3` (`local`), `dir` (`./uploads`); `[storage.s3]` mit `endpoint`, `bucket`, `region` (`us-east-1`), `access_key_id`, `secret_access_key`, `session_token`, nur erforderlich bei `backend = "s3"` |
| `[audit]` | worker | `operation_log_retention_days` (`30`, Bereich `1` bis `3650`) |
| `[migrations]` | api | `replay` (`false`), `continue_on_error` (`false`); Notausgänge des Migrationslaufs, die bewusst ein- und wieder ausgeschaltet werden |
| `[outbound]` | api, worker | `allowed_hosts` -- Array aus Zeichenketten `"host"` oder `"host:port"` (`[]`), `allow_private` (`false`) |
| `[flow]` | api, worker | `dispatch_max_attempts` (`10`), `collab_allowed_origins` -- Array aus Origins der Form `scheme://host[:port]`, die eine Echtzeit-Kollaborationssitzung öffnen dürfen (`[]`) |
| `[mcp]` | mcp-server, sylvode | `api_url` (`http://localhost:8081`), `bot_token` (Präfix `opr_`; **erforderlich** für den stdio-Transport und die CLI, von `http` und `sse` nicht verwendet), `workspace_id` (**erforderlich**; eine echte UUID ungleich nil), `transport` -- `stdio`, `http` oder `sse` (`stdio`), `bind_addr` (`127.0.0.1:8090`) |

Einen Signaturschlüssel erzeugen Sie mit:

```bash
openssl rand -hex 32
```

Eine Rotation von `auth.jwt_secret` macht jedes ausgestellte Access- und Refresh-Token ungültig.

::: warning Entfernter Schlüssel
`mcp.auth_token`, das frühere gemeinsame Eingangsgeheimnis des MCP-Servers, wurde entfernt. Eine Datei, die ihn noch enthält, wird beim Start abgelehnt: Löschen Sie die Zeile. HTTP- und SSE-Aufrufer authentifizieren sich jetzt mit ihrem eigenen Bot-Token (siehe [MCP-Server](/de/sylvode/mcp-server/#authentication)).
:::

### Beispiel: API und Worker

```toml
[server]
bind_addr = "0.0.0.0:8081"

[database]
url = "postgres://openpr:<password>@localhost:5432/openpr"

[auth]
jwt_secret = "<64 hex characters>"

[logging]
format = "text"

[storage]
backend = "local"
dir = "./uploads"
```

### Beispiel: nur MCP-Server

Eine vollständige reine MCP-Konfiguration besteht aus drei Zeilen:

```toml
[mcp]
bot_token = "opr_..."
workspace_id = "..."
```

`mcp.api_url` muss von dort erreichbar sein, wo der MCP-Server läuft: `http://localhost:8081` vom Host aus, `http://api:8080` innerhalb des Compose-Netzwerks.

### Ausgehende Anfragen {#outbound-requests}

Webhook- und KI-Aufgaben-Zustellungen werden beim Konfigurieren eines Endpunkts und erneut vor jeder Zustellung geprüft. Ein Endpunkt, dessen Host zu einer Loopback-, privaten, Link-Local- oder anderweitig internen Adresse aufgelöst wird, wird abgelehnt, und Weiterleitungen werden nicht verfolgt. `outbound.allowed_hosts` listet Ausnahmen auf, die wörtlich und ohne Beachtung der Groß-/Kleinschreibung verglichen werden; Platzhalter, URLs und Pfade werden beim Start abgelehnt. `outbound.allow_private = true` deaktiviert die Prüfung und ist nur für ein geschlossenes Netz gedacht, das Sie kontrollieren.

```toml
[outbound]
allowed_hosts = ["webhook:9090", "api:8080", "mcp-server:8090", "frontend:80"]
allow_private = false
```

## Überschreibungen per Kommandozeile

Die Konfigurationsdatei ist die einzige Quelle für Einstellungen, einige Kommandozeilen-Flags überschreiben sie jedoch:

| Binary | Flags |
|--------|-------|
| `api` | `--config`, `--build-info` (Build-Herkunft als JSON ausgeben und beenden) |
| `worker` | `--config`, `--concurrency` (Standard `4`; ein Multiplikator für die Batchgröße pro Abfrage) |
| `mcp-server` | `--config`, `--api-url`, `--bot-token`, `--workspace-id`, `--format`; `serve` ergänzt `--transport`, `--bind-addr` |
| `sylvode` | `--config`, `--api-url`, `--bot-token`, `--format`; Arbeitsbereichsbefehle ergänzen `--workspace-id` |

Ein auf der Kommandozeile übergebenes Token können andere lokale Prozesse lesen; bewahren Sie Geheimnisse in der Datei auf.

## Docker-Compose-Dateien {#docker-compose-files}

`scripts/start.sh` erzeugt zwei Konfigurationsdateien für den Compose-Stack und bindet jede schreibgeschützt unter `/app/config/sylvode.toml` in ihre Container ein:

| Datei | Eingebunden in | Inhalt |
|------|--------------|----------|
| `config/sylvode.compose.toml` | `api`, `worker` | `[server] bind_addr = "0.0.0.0:8080"`, `[database]` mit Verweis auf den Dienst `postgres`, ein zufälliges `[auth] jwt_secret`, `[logging]`, `[storage] dir = "/app/uploads"`, `[migrations]`, `[outbound]` |
| `config/sylvode.compose.mcp.toml` | `mcp-server` | nur `[logging]` und `[mcp]`, mit `api_url = "http://api:8080"`; keine Datenbank-URL und kein Signaturschlüssel |

Beide Dateien enthalten erzeugte Geheimnisse. Sie werden mit dem Modus `644` geschrieben, damit der Container-Benutzer sie lesen kann; schützen Sie stattdessen das Bereitstellungsverzeichnis und committen Sie sie niemals.

Die Compose-Datei startet den MCP-Server mit `--transport http --bind-addr 0.0.0.0:8090`, was die Datei überschreibt.

`scripts/start.sh` prüft beide Dateien vor dem Start des Stacks gegen die ihm bekannten Schlüssel (`bash scripts/start.sh --check-config` führt nur die Prüfung aus). Diese Prüfung akzeptiert den Abschnitt `[flow]` und `auth.allow_insecure_cookies` noch nicht; eine Compose-Datei, die sie verwendet, besteht diese Prüfung also nicht, obwohl die Binaries sie akzeptieren.

## Docker-Compose-Variablen {#docker-compose-variables}

`.env` wird nur von `docker compose` und vom PostgreSQL-Image gelesen. Es ist keine Anwendungskonfiguration.

| Variable | Standard | Zweck |
|----------|---------|---------|
| `POSTGRES_PASSWORD` | von `scripts/start.sh` erzeugt | Bootstrap-Passwort für PostgreSQL; muss dem Passwort in `database.url` entsprechen |
| `SYLVODE_BIND_HOST` | `127.0.0.1` | Host-Schnittstelle, auf der die Ports veröffentlicht werden |
| `SYLVODE_API_PORT` | `8081` | Veröffentlichter API-Port (Container-Port `8080`) |
| `SYLVODE_FRONTEND_PORT` | `3000` | Veröffentlichter Frontend-Port (Container-Port `80`) |
| `SYLVODE_MCP_PORT` | `8090` | Veröffentlichter MCP-Port |
| `SYLVODE_RUNTIME_BASE` | `debian:bookworm-slim`; `scripts/start.sh` passt es an einen Debian-Host an | Laufzeit-Basis-Image von `Dockerfile.prebuilt`; muss eine glibc mitbringen, die mindestens so neu ist wie die des Hosts |
| `SYLVODE_FRONTEND_DOCKERFILE` | `Dockerfile` | `Dockerfile.prebuilt` liefert ein vorhandenes `frontend/build` aus, statt zu bauen |
| `SYLVODE_APP_CONFIG_PATH`, `SYLVODE_MCP_CONFIG_PATH` | `./config/sylvode.compose.toml`, `./config/sylvode.compose.mcp.toml` | Einzubindende Konfigurationsdateien; `scripts/start.sh` setzt sie |
| `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` | `9090`, `ghcr.io/sylvode/sylvode-webhook:latest`, `./config/sylvode-webhook.example.toml` | Optionaler Dienst `webhook` des Profils `connectors`; den Image-Namen gibt es erst ab dem ersten Sylvode-Webhook-Release nach 0.3.3, siehe [Docker-Deployment](/de/sylvode/deployment/#webhook) |
| `SYLVODE_COMPOSE_STAGED` | `0` | `1` lässt `scripts/start.sh` die Dienste einzeln nacheinander starten (für podman-compose) |

Die alten Namen `OPENPR_*` und `MCP_SERVER_PORT` liest `scripts/start.sh` weiterhin, mit Veraltungswarnung; siehe [Migration von OpenPR](/de/sylvode/getting-started/installation#migrating-from-openpr).

## Logging

`[logging]` ersetzt `RUST_LOG`: Die Stufe ist Teil der Konfigurationsdatei, nicht der umgebenden Shell.

```toml
[logging]
filter = "api=debug,tower_http=info,sea_orm=warn"
format = "text"
output = "stderr"
```

`filter` nimmt `tracing-subscriber`-Direktiven entgegen und wird beim Start geprüft. Der stdio-Transport des MCP-Servers nutzt stdout für JSON-RPC; er protokolliert daher immer nach stderr und meldet `output = "stdout"` als überschrieben.

## Nächste Schritte

- [Docker-Bereitstellung](/de/sylvode/deployment/#docker) -- Der Compose-Stack
- [Produktionsbereitstellung](/de/sylvode/deployment/#production) -- Reverse-Proxy, Geheimnisse und Backups
- [Installation](/de/sylvode/getting-started/installation) -- Erste Schritte
