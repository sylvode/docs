---
title: Fehlerbehebung
description: "Lösungen für häufige Probleme mit Sylvode -- Konfigurationsfehler, Datenbankverbindungen, Authentifizierung, Bot-Tokens, Docker und Podman, der MCP-Server und das Frontend."
---
# Fehlerbehebung

Diese Seite behandelt häufige Probleme beim Betrieb von Sylvode und ihre Lösungen.

## Konfiguration

### „configuration file not found“

```
Error: configuration file not found at /path/./config/sylvode.toml. Sylvode is configured by file only and reads no environment variables: ...
```

Die Binaries lesen nur ihre TOML-Datei, relativ zum Arbeitsverzeichnis, sofern `--config` nicht angegeben ist. Umgebungsvariablen wie eine Datenbank-URL werden ignoriert.

**Lösung**: Kopieren Sie `config/sylvode.example.toml` nach `config/sylvode.toml`, ersetzen Sie jeden Platzhalter `replace_with_*` und starten Sie das Binary aus dem Verzeichnis, das `config/` enthält, oder übergeben Sie `--config /absolute/path/to/sylvode.toml`.

### „both config/sylvode.toml and legacy config/openpr.toml exist“

Sowohl die neue als auch die alte Datei sind vorhanden, und Sylvode wählt nicht stillschweigend eine davon aus.

**Lösung**: Entfernen oder archivieren Sie eine davon, oder übergeben Sie ausdrücklich `--config`. Siehe [Migration von OpenPR](/de/sylvode/getting-started/installation#migrating-from-openpr).

### Start schlägt mit „unknown field“ oder einer Liste unbrauchbarer Werte fehl

Unbekannte Schlüssel werden abgelehnt, und die Prüfung meldet jeden fehlenden oder ungültigen Wert in einem einzigen Fehler. Eine Datei, die noch das entfernte `mcp.auth_token` enthält, wird mit einer Erklärung abgelehnt.

**Lösung**: Korrigieren Sie alle gemeldeten Werte in einem Durchgang und nehmen Sie `config/sylvode.example.toml` als Referenz. Für die Compose-Dateien meldet `bash scripts/start.sh --check-config` Probleme, ohne etwas zu starten.

## Datenbankverbindung

### API startet nicht mit „connection refused“

**Lösung**: Im Compose-Stack wartet die API auf den Health-Check von PostgreSQL (`depends_on` mit `condition: service_healthy`). Bei einem Lauf auf dem Host muss `database.url` `localhost` und den veröffentlichten Port nennen, nicht den Compose-Hostnamen `postgres`; `scripts/dev-up.sh` veröffentlicht das PostgreSQL von Compose auf `127.0.0.1:5432`.

### Jede Abfrage schlägt mit einem Authentifizierungsfehler fehl

Das Passwort in `database.url` stimmt nicht mit dem überein, mit dem das PostgreSQL-Volume initialisiert wurde. Das PostgreSQL-Image übernimmt `POSTGRES_PASSWORD` nur, wenn es ein leeres Volume initialisiert.

**Lösung**: Sorgen Sie dafür, dass `database.url` in `config/sylvode.compose.toml` das Passwort verwendet, mit dem das Volume angelegt wurde. `scripts/start.sh` verweigert den Start, wenn `.env` und `database.url` voneinander abweichen.

### Migrationen

Die API wendet fehlende Migrationen beim Start an und verzeichnet sie in ihrem Migrationsprotokoll; schlägt eine Migration fehl, hält die API an. `[migrations] replay` und `continue_on_error` dienen der Wiederherstellung und sollten danach wieder ausgeschaltet werden.

## Authentifizierung

### „Invalid token“ nach einem Neustart

Tokens werden mit `auth.jwt_secret` signiert. Ändert sich der Wert, werden alle bestehenden Tokens ungültig.

**Lösung**: Halten Sie `auth.jwt_secret` in der Konfigurationsdatei fest und melden Sie sich nach einer Rotation erneut an.

### Registrierung liefert „admin access required“

Die Registrierung ist nur offen, solange kein Benutzer existiert. Nach dem ersten Konto benötigt `POST /api/v1/auth/register` das Token eines Systemadministrators.

**Lösung**: Legen Sie weitere Konten als Administrator an (**Admin → Users**). Hat jemand anderes das erste Konto angelegt, stufen Sie Ihr Konto in der Datenbank hoch:

```bash
docker compose exec postgres psql -U openpr -d openpr \
  -c "UPDATE users SET role = 'admin' WHERE email = 'your@email.com';"
```

### Ein Bot-Token wird mit „bot credential is not valid for the presented transport“ abgelehnt

Bot-Tokens sind an eine Transportschnittstelle gebunden. Ein in der Web-UI angelegtes Token verwendet `rest` und wird abgelehnt, wenn es über den MCP-Server oder die CLI vorgelegt wird.

**Lösung**: Legen Sie ein Token mit der passenden `transport_surface` an (`mcp_stdio`, `mcp_http`, `mcp_sse` oder `cli`); siehe [Bot-Tokens](/de/sylvode/workspace/#bot-tokens).

## Docker / Podman

### `scripts/start.sh` meldet, dass ein Konfigurationspfad ein Verzeichnis ist

`docker compose` legt ein Verzeichnis an, wenn es eine noch nicht existierende Konfigurationsdatei einbindet.

**Lösung**: Entfernen Sie das Verzeichnis (`rmdir config/sylvode.compose.toml`) und führen Sie `scripts/start.sh` erneut aus.

### Container beenden sich mit einem glibc-Fehler

Die Binaries werden auf dem Host gebaut und in `SYLVODE_RUNTIME_BASE` kopiert, das eine glibc mitbringen muss, die mindestens so neu ist wie die des Hosts.

**Lösung**: Setzen Sie `SYLVODE_RUNTIME_BASE` in `.env` auf ein passendes Image, zum Beispiel `debian:trixie-slim` auf einem Debian-13-Host. Auf Debian-Hosts erledigt `scripts/start.sh` das automatisch.

### Uploads schlagen mit 500 fehl

Die Container laufen als uid 1000 und können nicht in `./uploads` schreiben.

**Lösung**: `sudo chown -R 1000:1000 uploads`, oder unter rootless Podman `podman unshare chown -R 1000:1000 uploads`.

### Frontend zeigt „502 Bad Gateway“

Das nginx des Frontends erreicht die API nicht.

**Lösung**: Prüfen Sie, ob:
1. Der API-Container läuft: `docker compose ps`
2. Die API in ihrem Container antwortet: `docker compose exec api curl -f http://localhost:8080/health`
3. Die API im Container auf `0.0.0.0:8080` lauscht (`[server] bind_addr` in `config/sylvode.compose.toml`), weil nginx an `api:8080` weiterleitet

### Portkonflikte

Ein anderer Dienst belegt bereits einen veröffentlichten Port.

**Lösung**: Ändern Sie den Host-Port in `.env`, statt `docker-compose.yml` zu bearbeiten:

```bash
SYLVODE_API_PORT=8082
SYLVODE_FRONTEND_PORT=3001
SYLVODE_MCP_PORT=8091
```

## MCP-Server

### Jede Anfrage liefert 401

`/mcp/rpc`, `/sse` und `/messages` verlangen `Authorization: Bearer <opr_ bot token>`; nur `/health` ist offen.

**Lösung**: Senden Sie im Header Ihr eigenes Bot-Token des Arbeitsbereichs, für einen gemeinsam genutzten Server angelegt mit `transport_surface` `mcp_http` oder `mcp_sse`.

### Tool-Aufrufe schlagen fehl, obwohl der Server läuft

Der MCP-Server leitet jeden Aufruf an die API unter `mcp.api_url` weiter.

**Lösung**: Prüfen Sie den Abschnitt `[mcp]` der Datei, die der Server liest:

- `api_url` muss von dort erreichbar sein, wo der Server läuft: `http://api:8080` innerhalb des Compose-Netzwerks, `http://localhost:8081` vom Host aus
- `workspace_id` muss die UUID des Arbeitsbereichs sein, zu dem Ihr Bot-Token gehört
- bei stdio muss `bot_token` ein gültiges `opr_`-Token sein, das für `mcp_stdio` angelegt wurde

### stdio-Transport funktioniert nicht

**Lösung**: Verwenden Sie absolute Pfade für das Binary und für `--config`, weil der MCP-Client das Arbeitsverzeichnis bestimmt:

```json
{
  "mcpServers": {
    "sylvode": {
      "command": "/absolute/path/to/mcp-server",
      "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
    }
  }
}
```

Der Server protokolliert nach stderr; stdout trägt nur JSON-RPC.

### SSE-Verbindung bricht ab

Reverse-Proxys können SSE-Streams puffern oder in einen Timeout laufen lassen.

**Lösung**: Deaktivieren Sie die Pufferung für den SSE-Endpunkt, zum Beispiel:

```
# Caddy
reverse_proxy /sse localhost:8090 {
    flush_interval -1
}
```

## Frontend

### Anmeldung funktioniert, aber Seiten bleiben leer

API-Anfragen schlagen fehl. Prüfen Sie in der Browser-Konsole (F12), ob `/api`-Anfragen fehlschlagen.

**Lösung**: Liefern Sie das Frontend über sein nginx (oder einen anderen Proxy) aus, sodass `/api` die API auf demselben Origin erreicht, wie es der Compose-Stack tut.

## Leistung

### Langsame Suchen

Die Suche verwendet einen Teilstringvergleich ohne Beachtung der Groß-/Kleinschreibung (`ILIKE`) über Issue-Titel und -Beschreibungen, Projektnamen und -schlüssel sowie Kommentartexte.

**Lösung**: Grenzen Sie die Suche mit `type` und `limit` ein, oder durchsuchen Sie ein einzelnes Projekt mit `work_items.list` und dessen Filtern.

## Hilfe erhalten

Wenn Ihr Problem hier nicht behandelt wird:

1. Prüfen Sie die [GitHub-Issues](https://github.com/sylvode/sylvode/issues) auf bekannte Probleme.
2. Sehen Sie sich die Logs von API, Worker und MCP-Server an (`docker compose logs`).
3. Eröffnen Sie ein neues Issue mit Ihrer Fehlerausgabe, Ihrer Umgebung und den Schritten zur Reproduktion.
