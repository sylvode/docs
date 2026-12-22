---
title: Bereitstellung
---

# Bereitstellung

---

## Docker-Bereitstellung {#docker}

Sylvode liefert eine `docker-compose.yml` mit, die PostgreSQL, die API, den Worker, den MCP-Server und das Frontend betreibt. `scripts/start.sh` bereitet alles Nötige vor und startet es.

### Schnellstart

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

Beim ersten Lauf schreibt das Skript `.env` und die beiden Konfigurationsdateien `config/sylvode.compose.toml` und `config/sylvode.compose.mcp.toml`, prüft sie, baut die Release-Binaries auf dem Host und führt `docker compose up -d --build` aus. Einzelheiten finden Sie unter [Installation](/de/sylvode/getting-started/installation#method-1-docker-compose-recommended), die Dateien unter [Konfiguration](/de/sylvode/configuration/#docker-compose-files).

### Wie die Images gebaut werden

Die Images `api`, `worker` und `mcp-server` verwenden `Dockerfile.prebuilt`, das ein Binary aus `target/release` auf dem Host (`APP_BIN`) in ein Laufzeit-Image (`RUNTIME_BASE`, aus `SYLVODE_RUNTIME_BASE`) kopiert. Das Laufzeit-Image muss eine glibc mitbringen, die mindestens so neu ist wie die des Hosts; auf Debian-Hosts wählt `scripts/start.sh` ein passendes `debian:<codename>-slim` und speichert es in `.env`.

Das Image `frontend` wird aus `frontend/Dockerfile` mit Bun im Build-Container gebaut und von nginx ausgeliefert. `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` liefert stattdessen ein vorhandenes `frontend/build` aus.

### Dienstarchitektur

```mermaid
graph LR
    subgraph Docker["Compose network openpr-network"]
        PG["postgres<br/>:5432"]
        API["api<br/>:8080"]
        WORKER["worker"]
        MCP["mcp-server<br/>:8090"]
        FE["frontend<br/>nginx :80"]
    end

    API --> PG
    WORKER --> PG
    MCP --> API
    FE -->|"/api"| API

    USER["Browser"] -->|"host :3000"| FE
    AIBOT["AI assistants"] -->|"host :8090"| MCP
    CLIENT["API clients"] -->|"host :8081"| API
```

Die Ports in den Kästen sind Container-Ports. Host-Ports werden auf `${SYLVODE_BIND_HOST:-127.0.0.1}` veröffentlicht; PostgreSQL wird nicht veröffentlicht.

### Dienste

#### postgres

```yaml
postgres:
  image: postgres:16
  environment:
    POSTGRES_DB: openpr
    POSTGRES_USER: openpr
    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD for PostgreSQL}
  expose:
    - "5432"
  volumes:
    - pgdata:/var/lib/postgresql/data
    - ./migrations:/docker-entrypoint-initdb.d
```

Beim ersten Start mit leerem `pgdata`-Volume initialisiert das PostgreSQL-Image die Datenbank und führt die Dateien in `migrations/` aus. Die API wendet zudem beim Start jede fehlende Migration an.

#### api

```yaml
api:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      RUNTIME_BASE: ${SYLVODE_RUNTIME_BASE:-debian:bookworm-slim}
      APP_BIN: api
  command: ["/app/api", "--config", "/app/config/sylvode.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_API_PORT:-8081}:8080"
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
  depends_on:
    postgres:
      condition: service_healthy
```

Die erzeugte `config/sylvode.compose.toml` setzt `bind_addr = "0.0.0.0:8080"`, weil das nginx des Frontends an `api:8080` weiterleitet.

#### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

Der Worker liest dieselbe Datei wie die API und veröffentlicht keinen Port.

#### mcp-server

```yaml
mcp-server:
  command:
    - "/app/mcp-server"
    - "serve"
    - "--config"
    - "/app/config/sylvode.toml"
    - "--transport"
    - "http"
    - "--bind-addr"
    - "0.0.0.0:8090"
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_MCP_PORT:-8090}:8090"
  volumes:
    - ${SYLVODE_MCP_CONFIG_PATH:-./config/sylvode.compose.mcp.toml}:/app/config/sylvode.toml:ro
  depends_on:
    api:
      condition: service_healthy
```

Seine Datei enthält nur `[logging]` und `[mcp]`, mit `api_url = "http://api:8080"`. Jede HTTP-Anfrage muss das eigene Bot-Token des Aufrufers tragen; siehe [MCP-Server](/de/sylvode/mcp-server/#authentication).

#### frontend

```yaml
frontend:
  build:
    context: ./frontend
    dockerfile: ${SYLVODE_FRONTEND_DOCKERFILE:-Dockerfile}
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_FRONTEND_PORT:-3000}:80"
  depends_on:
    api:
      condition: service_healthy
```

#### webhook (optional) {#webhook}

Der Dienst `webhook` betreibt einen Sylvode Webhook-Empfänger und startet nur mit dem Profil `connectors`:

```bash
docker compose --profile connectors up -d webhook
```

Die Dienstdefinition in `docker-compose.yml`:

```yaml
webhook:
  profiles:
    - connectors
  image: ${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}
  volumes:
    - ${SYLVODE_WEBHOOK_CONFIG:-./config/sylvode-webhook.example.toml}:/etc/sylvode-webhook/config.toml:ro
  command: ["/app/sylvode-webhook", "/etc/sylvode-webhook/config.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}:9090"
  restart: unless-stopped
```

`SYLVODE_WEBHOOK_IMAGE` und `SYLVODE_WEBHOOK_CONFIG` überschreiben das Image und die Konfigurationsdatei; `scripts/start.sh` überträgt außerdem die alten Variablen `OPENPR_WEBHOOK_IMAGE` und `OPENPR_WEBHOOK_CONFIG` auf sie, mit Veraltungswarnung.

Den Image-Namen `ghcr.io/sylvode/sylvode-webhook` gibt es erst ab dem ersten Sylvode-Webhook-Release nach 0.3.3. Jedes dieser Releases veröffentlicht das Image zusätzlich unter dem alten Image-Namen mit demselben Digest, und das Image enthält sowohl `/app/sylvode-webhook` als auch die alte ausführbare Datei (siehe Installation). Solange dieses Release nicht veröffentlicht ist, schlägt das Starten des Profils mit den Standardwerten beim Beziehen des Images fehl. Um ein früheres Release zu betreiben, setzen Sie `SYLVODE_WEBHOOK_IMAGE` auf ein fest angegebenes Tag des alten Images und überschreiben Sie das `command` des Dienstes mit der alten ausführbaren Datei, denn Images bis 0.3.3 enthalten kein `/app/sylvode-webhook`; beide alten Namen stehen in [Migration von OpenPR](/de/sylvode/getting-started/installation#migrating-from-openpr).

Bearbeiten Sie die Konfigurationsdatei, bevor Sie den Dienst starten. Ihr Eintrag `security.webhook_secrets` ist der Platzhalter `replace_with_webhook_secret` und muss durch das `secret` des in Sylvode angelegten Webhook-Abonnements ersetzt werden. Sylvode Webhook verweigert den Start mit einem leeren Secret oder mit den Platzhaltern seiner eigenen Beispiele, erkennt diesen Platzhalter aber nicht: Unverändert gestartet nimmt der Dienst Anfragen an, die mit einem öffentlich bekannten Wert signiert sind. Das Beispiel lauscht auf `0.0.0.0:9090` mit `security.allow_unsigned = false`, wie es ein Container braucht; mit `allow_unsigned = true` auf dieser Adresse, die kein Loopback ist, verweigert der Dienst den Start, sofern nicht zusätzlich `security.allow_unsigned_non_loopback = true` gesetzt ist. Eine abgewiesene Konfiguration endet mit Status 1, `restart: unless-stopped` startet sie immer wieder, und `docker compose logs webhook` zeigt den Fehler. Alle Startverweigerungen stehen in den [Upgrade-Prüfungen](https://github.com/sylvode/sylvode#upgrade-checks) des Webhooks.

### Volumes

| Volume | Zweck |
|--------|---------|
| `pgdata` | PostgreSQL-Daten |
| `./uploads` | Hochgeladene Dateien (`[storage] dir = "/app/uploads"` in der erzeugten Datei) |
| `./migrations` | SQL-Migrationen für die erste Initialisierung der Datenbank |
| `./config/*.toml` | Konfigurationsdateien, schreibgeschützt eingebunden |

Die Container laufen als uid 1000; `scripts/start.sh` warnt, wenn `./uploads` oder die Konfigurationsdateien einer anderen uid gehören.

### Health-Checks

| Dienst | Prüfung | Intervall |
|---------|-------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

### Gängige Abläufe

```bash
# View logs
docker compose logs -f api
docker compose logs -f mcp-server

# Restart a service
docker compose restart api

# Rebuild the binaries and restart
cargo build --workspace --release
docker compose up -d --build api

# Stop all services
docker compose down

# Stop and remove volumes (WARNING: deletes the database)
docker compose down -v

# Open psql in the database container
docker compose exec postgres psql -U openpr -d openpr

# Validate the configuration files without starting anything
bash scripts/start.sh --check-config
```

### Podman

`scripts/start.sh` führt `docker compose` aus; stellen Sie auf einem Podman-Host einen von Podman gestützten `docker`-Befehl und einen Compose-Provider bereit. Mit podman-compose baut `SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` einmal und startet die Dienste in Abhängigkeitsreihenfolge. Das nginx des Frontends übernimmt seinen DNS-Resolver beim Start aus der `/etc/resolv.conf` des Containers, daher ist keine Podman-spezifische Resolver-Einstellung nötig. Unter rootless Podman korrigieren Sie den Besitz von `./uploads` mit `podman unshare chown -R 1000:1000 uploads`, wie es `scripts/start.sh` vorschlägt.

### Nächste Schritte

- [Produktionsbereitstellung](#production) -- Reverse-Proxy, HTTPS und Sicherheit
- [Konfiguration](/de/sylvode/configuration/) -- Die Konfigurationsdatei und die Compose-Variablen
- [Fehlerbehebung](/de/sylvode/troubleshooting/) -- Häufige Probleme

---

## Produktionsbereitstellung {#production}

Diese Anleitung behandelt den Produktivbetrieb des mitgelieferten Compose-Stacks mit HTTPS, Reverse-Proxy, echten Geheimnissen und Backups.

### Architektur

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

### Voraussetzungen

- Ein Host mit Docker und dem Plugin `docker compose` (oder Podman), einer Rust-Toolchain und Python 3.11+, wie unter [Installation](/de/sylvode/getting-started/installation#prerequisites) aufgeführt
- Ein Domainname, der auf den Host zeigt

### Schritt 1: Konfiguration erzeugen und prüfen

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

### Schritt 2: Stack starten

```bash
bash scripts/start.sh
```

Das Skript baut die Binaries, startet die Dienste und wartet, bis API, MCP-Server und Frontend auf `127.0.0.1` antworten.

### Schritt 3: Reverse-Proxy einrichten

Mit Caddy auf dem Host:

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy bezieht und erneuert TLS-Zertifikate automatisch. Mit nginx leiten Sie den Hostnamen an `127.0.0.1:3000` weiter und beziehen Zertifikate mit Ihrem gewohnten Werkzeug.

### Schritt 4: Administrator anlegen

Das erste Konto wird mit `POST /api/v1/auth/register` angelegt, solange kein Benutzer existiert; es wird zum Systemadministrator. Tun Sie dies direkt nach dem ersten Start, bevor die URL weitergegeben wird:

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

Danach erfordert die Registrierung das Token eines Administrators.

### MCP-Server freigeben

Der MCP-Server wird auf `127.0.0.1:8090` veröffentlicht. Benötigen entfernte KI-Clients ihn, stellen Sie ihn unter einem eigenen Hostnamen oder Pfad hinter den Reverse-Proxy. Jede Anfrage außer `/health` muss das eigene `Authorization: Bearer opr_...`-Token des Aufrufers tragen, und der Server besitzt keine eigene Identität; ein nicht authentifizierter Aufrufer erreicht daher nichts außer `/health`.

Für SSE über einen Proxy deaktivieren Sie die Antwortpufferung auf `/sse`, zum Beispiel mit Caddys `flush_interval -1`.

### Sicherheits-Checkliste

#### Authentifizierung

- [ ] `auth.jwt_secret` ist ein Zufallswert mit mindestens 16 Zeichen (64 Hex-Zeichen empfohlen)
- [ ] Token-Lebensdauern (`access_ttl_seconds`, `refresh_ttl_seconds`) entsprechen Ihren Richtlinien
- [ ] Das erste Administratorkonto wurde unmittelbar nach der Bereitstellung angelegt
- [ ] Bot-Tokens haben die engsten Berechtigungen (`read`, `write`, `admin`) und die richtige Transportschnittstelle

#### Datenbank

- [ ] Ein starkes `POSTGRES_PASSWORD`, identisch mit dem Passwort in `database.url`
- [ ] PostgreSQL ist nicht veröffentlicht (die Compose-Datei stellt es per `expose` nur im Compose-Netzwerk bereit)
- [ ] Regelmäßige Backups (siehe unten)

#### Netzwerk

- [ ] HTTPS über den Reverse-Proxy
- [ ] `SYLVODE_BIND_HOST` bleibt bei `127.0.0.1`, sofern nicht etwas außerhalb des Hosts die Ports direkt erreichen muss
- [ ] Eine Firewall, die nur die Ports des Proxys zulässt
- [ ] `[outbound] allowed_hosts` listet nur die internen Webhook-Empfänger, die Sie benötigen, und `allow_private` bleibt `false`

#### Anwendung

- [ ] `[logging] filter` ohne `debug`- oder `trace`-Direktiven in der Produktion
- [ ] Speicherverbrauch von `./uploads` überwacht, oder `[storage] backend = "s3"`
- [ ] Log-Rotation der Container konfiguriert

### Datenbank-Backups

`scripts/backup-db.sh` schreibt einen gzip-komprimierten `pg_dump` der Datenbank `openpr` nach `backups/openpr_backup_<timestamp>.sql.gz` und behält die letzten 7 Backups:

```bash
bash scripts/backup-db.sh
```

Führen Sie es per Cron aus, zum Beispiel täglich um 2 Uhr nachts:

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` stellt ein Backup wieder her: Es löscht die Datenbank `openpr` und legt sie neu an; starten Sie danach `api`, `worker` und `mcp-server` neu.

### Überwachung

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

### Überlegungen zur Skalierung

- **Worker**: Warteschlangengestützte Pipelines wählen Zeilen mit `SELECT ... FOR UPDATE SKIP LOCKED`, und die Governance-Abrechnung nimmt einen Advisory Lock der Datenbank; mehrere Worker-Instanzen können sich also eine Datenbank teilen.
- **MCP-Server**: hält keine Datenbankverbindung und keine eigene Identität; jeder Aufruf wird an die API weitergeleitet.
- **PostgreSQL**: Für Hochverfügbarkeit verwenden Sie PostgreSQL-Replikation oder eine verwaltete Datenbank und richten `database.url` darauf aus.

### Aktualisieren

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` behält die bestehenden Konfigurationsdateien, baut die Binaries neu und erstellt die Container neu. Die API wendet neue Migrationen beim Start an. Lesen Sie beim Upgrade von einem Release mit OpenPR-Namen zuerst [Migration von OpenPR](/de/sylvode/getting-started/installation#migrating-from-openpr).

### Nächste Schritte

- [Docker-Bereitstellung](#docker) -- Der Compose-Stack im Detail
- [Konfiguration](/de/sylvode/configuration/) -- Jeder Konfigurationsschlüssel
- [Fehlerbehebung](/de/sylvode/troubleshooting/) -- Häufige Probleme
