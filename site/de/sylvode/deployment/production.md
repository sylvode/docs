---
title: Produktionsbereitstellung
description: "Sylvode produktiv hinter einem Reverse-Proxy mit HTTPS bereitstellen, mit echten Geheimnissen in den Konfigurationsdateien, PostgreSQL-Backups und einer Sicherheits-Checkliste."
---

# Produktionsbereitstellung

Diese Anleitung behandelt den Produktivbetrieb des mitgelieferten Compose-Stacks mit HTTPS, Reverse-Proxy, echten Geheimnissen und Backups.

## Architektur

```mermaid
graph LR
    INTERNET["Internet<br/>:443"] --> PROXY["Reverse proxy<br/>(Caddy or nginx), TLS"]
    PROXY --> FE["frontend<br/>127.0.0.1:3000"]
    FE -->|"/api"| API["api<br/>container :8080"]
    PROXY -.->|"optional"| MCP["mcp-server<br/>127.0.0.1:8090"]
    MCP --> API
    API --> PG["postgres"]
    WORKER["worker"] --> PG
```

Das nginx des Frontends liefert die Web-UI aus und leitet `/api` an die API weiter, sodass ein einziger öffentlicher Hostname vor Port `3000` beides bedient. Der Compose-Stack veröffentlicht seine Ports standardmäßig auf `127.0.0.1`, sodass sie nur über den Reverse-Proxy auf demselben Host erreichbar sind.

## Voraussetzungen

- Ein Host mit Docker und dem Plugin `docker compose` (oder Podman), einer Rust-Toolchain und Python 3.11+, wie unter [Installation](../getting-started/installation#prerequisites) aufgeführt
- Ein Domainname, der auf den Host zeigt

## Schritt 1: Konfiguration erzeugen und prüfen

```bash
git clone https://github.com/sylvode/sylvode.git /opt/sylvode
cd /opt/sylvode
bash scripts/start.sh --check-config
```

Dies schreibt `.env`, `config/sylvode.compose.toml` und `config/sylvode.compose.mcp.toml` mit zufälligen Bootstrap-Werten und prüft sie, ohne etwas zu starten. Vor dem Livegang:

- Prüfen Sie `config/sylvode.compose.toml`: `[auth] jwt_secret` ist ein zufälliger 64-stelliger Hex-Wert; ersetzen Sie ihn, falls Sie einen bestimmten benötigen (`openssl rand -hex 32`). Eine spätere Rotation macht jedes ausgestellte Token ungültig.
- `POSTGRES_PASSWORD` in `.env` und das Passwort in `database.url` müssen identisch bleiben; `scripts/start.sh` bricht ab, wenn sie sich unterscheiden. Das PostgreSQL-Image übernimmt das Passwort nur, wenn es ein leeres Volume initialisiert.
- `config/sylvode.compose.mcp.toml` enthält Platzhalterwerte für `bot_token` und `workspace_id`, die nur die Prüfung bestehen. Ersetzen Sie `workspace_id` durch die UUID Ihres Arbeitsbereichs, sobald er existiert; der HTTP-Transport bedient jede Anfrage mit dem eigenen Bot-Token des Aufrufers, daher wird `bot_token` dort nicht verwendet.
- Setzen Sie `[logging] format = "json"` (der erzeugte Standard) für Log-Shipper.

::: danger Geheimnisse
Die erzeugten Dateien enthalten Geheimnisse und werden nicht committet. Sie haben den Modus `644`, damit die Container sie lesen können; schränken Sie stattdessen das Bereitstellungsverzeichnis ein (zum Beispiel `chmod 750 /opt/sylvode`).
:::

## Schritt 2: Stack starten

```bash
bash scripts/start.sh
```

Das Skript baut die Binaries, startet die Dienste und wartet, bis API, MCP-Server und Frontend auf `127.0.0.1` antworten.

## Schritt 3: Reverse-Proxy einrichten

Mit Caddy auf dem Host:

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy bezieht und erneuert TLS-Zertifikate automatisch. Mit nginx leiten Sie den Hostnamen an `127.0.0.1:3000` weiter und beziehen Zertifikate mit Ihrem gewohnten Werkzeug.

## Schritt 4: Administrator anlegen

Das erste Konto wird mit `POST /api/v1/auth/register` angelegt, solange kein Benutzer existiert; es wird zum Systemadministrator. Tun Sie dies direkt nach dem ersten Start, bevor die URL weitergegeben wird:

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

Danach erfordert die Registrierung das Token eines Administrators.

## MCP-Server freigeben

Der MCP-Server wird auf `127.0.0.1:8090` veröffentlicht. Benötigen entfernte KI-Clients ihn, stellen Sie ihn unter einem eigenen Hostnamen oder Pfad hinter den Reverse-Proxy. Jede Anfrage außer `/health` muss das eigene `Authorization: Bearer opr_...`-Token des Aufrufers tragen, und der Server besitzt keine eigene Identität; ein nicht authentifizierter Aufrufer erreicht daher nichts außer `/health`.

Für SSE über einen Proxy deaktivieren Sie die Antwortpufferung auf `/sse`, zum Beispiel mit Caddys `flush_interval -1`.

## Sicherheits-Checkliste

### Authentifizierung

- [ ] `auth.jwt_secret` ist ein Zufallswert mit mindestens 16 Zeichen (64 Hex-Zeichen empfohlen)
- [ ] Token-Lebensdauern (`access_ttl_seconds`, `refresh_ttl_seconds`) entsprechen Ihren Richtlinien
- [ ] Das erste Administratorkonto wurde unmittelbar nach der Bereitstellung angelegt
- [ ] Bot-Tokens haben die engsten Berechtigungen (`read`, `write`, `admin`) und die richtige Transportschnittstelle

### Datenbank

- [ ] Ein starkes `POSTGRES_PASSWORD`, identisch mit dem Passwort in `database.url`
- [ ] PostgreSQL ist nicht veröffentlicht (die Compose-Datei stellt es per `expose` nur im Compose-Netzwerk bereit)
- [ ] Regelmäßige Backups (siehe unten)

### Netzwerk

- [ ] HTTPS über den Reverse-Proxy
- [ ] `SYLVODE_BIND_HOST` bleibt bei `127.0.0.1`, sofern nicht etwas außerhalb des Hosts die Ports direkt erreichen muss
- [ ] Eine Firewall, die nur die Ports des Proxys zulässt
- [ ] `[outbound] allowed_hosts` listet nur die internen Webhook-Empfänger, die Sie benötigen, und `allow_private` bleibt `false`

### Anwendung

- [ ] `[logging] filter` ohne `debug`- oder `trace`-Direktiven in der Produktion
- [ ] Speicherverbrauch von `./uploads` überwacht, oder `[storage] backend = "s3"`
- [ ] Log-Rotation der Container konfiguriert

## Datenbank-Backups

`scripts/backup-db.sh` schreibt einen gzip-komprimierten `pg_dump` der Datenbank `openpr` nach `backups/openpr_backup_<timestamp>.sql.gz` und behält die letzten 7 Backups:

```bash
bash scripts/backup-db.sh
```

Führen Sie es per Cron aus, zum Beispiel täglich um 2 Uhr nachts:

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` stellt ein Backup wieder her: Es löscht die Datenbank `openpr` und legt sie neu an; starten Sie danach `api`, `worker` und `mcp-server` neu.

## Überwachung

```bash
# API liveness and readiness (readiness pings the database)
curl -f http://127.0.0.1:8081/health
curl -f http://127.0.0.1:8081/ready

# MCP server
curl -f http://127.0.0.1:8090/health

# Logs
docker compose logs -f
docker compose logs -f api --tail=100
```

## Überlegungen zur Skalierung

- **Worker**: Warteschlangengestützte Pipelines wählen Zeilen mit `SELECT ... FOR UPDATE SKIP LOCKED`, und die Governance-Abrechnung nimmt einen Advisory Lock der Datenbank; mehrere Worker-Instanzen können sich also eine Datenbank teilen.
- **MCP-Server**: hält keine Datenbankverbindung und keine eigene Identität; jeder Aufruf wird an die API weitergeleitet.
- **PostgreSQL**: Für Hochverfügbarkeit verwenden Sie PostgreSQL-Replikation oder eine verwaltete Datenbank und richten `database.url` darauf aus.

## Aktualisieren

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` behält die bestehenden Konfigurationsdateien, baut die Binaries neu und erstellt die Container neu. Die API wendet neue Migrationen beim Start an. Lesen Sie beim Upgrade von einem Release mit OpenPR-Namen zuerst [Migration von OpenPR](../getting-started/migrating-from-openpr).

## Nächste Schritte

- [Docker-Bereitstellung](./docker) -- Der Compose-Stack im Detail
- [Konfiguration](../configuration/) -- Jeder Konfigurationsschlüssel
- [Fehlerbehebung](../troubleshooting/) -- Häufige Probleme
