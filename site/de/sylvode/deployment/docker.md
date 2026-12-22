---
title: Docker-Bereitstellung
description: "Sylvode mit Docker Compose oder Podman bereitstellen. Dienste, Konfigurationsdateien, Ports, Volumes, Health-Checks und gängige Abläufe der mitgelieferten docker-compose.yml."
---

# Docker-Bereitstellung

Sylvode liefert eine `docker-compose.yml` mit, die PostgreSQL, die API, den Worker, den MCP-Server und das Frontend betreibt. `scripts/start.sh` bereitet alles Nötige vor und startet es.

## Schnellstart

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

Beim ersten Lauf schreibt das Skript `.env` und die beiden Konfigurationsdateien `config/sylvode.compose.toml` und `config/sylvode.compose.mcp.toml`, prüft sie, baut die Release-Binaries auf dem Host und führt `docker compose up -d --build` aus. Einzelheiten finden Sie unter [Installation](../getting-started/installation#method-1-docker-compose-recommended), die Dateien unter [Konfiguration](../configuration/#docker-compose-files).

## Wie die Images gebaut werden

Die Images `api`, `worker` und `mcp-server` verwenden `Dockerfile.prebuilt`, das ein Binary aus `target/release` auf dem Host (`APP_BIN`) in ein Laufzeit-Image (`RUNTIME_BASE`, aus `SYLVODE_RUNTIME_BASE`) kopiert. Das Laufzeit-Image muss eine glibc mitbringen, die mindestens so neu ist wie die des Hosts; auf Debian-Hosts wählt `scripts/start.sh` ein passendes `debian:<codename>-slim` und speichert es in `.env`.

Das Image `frontend` wird aus `frontend/Dockerfile` mit Bun im Build-Container gebaut und von nginx ausgeliefert. `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` liefert stattdessen ein vorhandenes `frontend/build` aus.

## Dienstarchitektur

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

## Dienste

### postgres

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

### api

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

### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

Der Worker liest dieselbe Datei wie die API und veröffentlicht keinen Port.

### mcp-server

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

Seine Datei enthält nur `[logging]` und `[mcp]`, mit `api_url = "http://api:8080"`. Jede HTTP-Anfrage muss das eigene Bot-Token des Aufrufers tragen; siehe [MCP-Server](../mcp-server/#authentication).

### frontend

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

### webhook (optional) {#webhook}

Der Dienst `webhook` betreibt einen [Sylvode Webhook](/de/sylvode-webhook/)-Empfänger und startet nur mit dem Profil `connectors`:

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

Den Image-Namen `ghcr.io/sylvode/sylvode-webhook` gibt es erst ab dem ersten Sylvode-Webhook-Release nach 0.3.3. Jedes dieser Releases veröffentlicht das Image zusätzlich unter dem alten Image-Namen mit demselben Digest, und das Image enthält sowohl `/app/sylvode-webhook` als auch die alte ausführbare Datei (siehe [Installation](/de/sylvode-webhook/getting-started/installation)). Solange dieses Release nicht veröffentlicht ist, schlägt das Starten des Profils mit den Standardwerten beim Beziehen des Images fehl. Um ein früheres Release zu betreiben, setzen Sie `SYLVODE_WEBHOOK_IMAGE` auf ein fest angegebenes Tag des alten Images und überschreiben Sie das `command` des Dienstes mit der alten ausführbaren Datei, denn Images bis 0.3.3 enthalten kein `/app/sylvode-webhook`; beide alten Namen stehen in [Migration von OpenPR](../getting-started/migrating-from-openpr).

Bearbeiten Sie die Konfigurationsdatei, bevor Sie den Dienst starten. Ihr Eintrag `security.webhook_secrets` ist der Platzhalter `replace_with_webhook_secret` und muss durch das `secret` des in Sylvode angelegten Webhook-Abonnements ersetzt werden. Sylvode Webhook verweigert den Start mit einem leeren Secret oder mit den Platzhaltern seiner eigenen Beispiele, erkennt diesen Platzhalter aber nicht: Unverändert gestartet nimmt der Dienst Anfragen an, die mit einem öffentlich bekannten Wert signiert sind. Das Beispiel lauscht auf `0.0.0.0:9090` mit `security.allow_unsigned = false`, wie es ein Container braucht; mit `allow_unsigned = true` auf dieser Adresse, die kein Loopback ist, verweigert der Dienst den Start, sofern nicht zusätzlich `security.allow_unsigned_non_loopback = true` gesetzt ist. Eine abgewiesene Konfiguration endet mit Status 1, `restart: unless-stopped` startet sie immer wieder, und `docker compose logs webhook` zeigt den Fehler. Alle Startverweigerungen stehen in den [Upgrade-Prüfungen](https://github.com/sylvode/sylvode#upgrade-checks) des Webhooks.

## Volumes

| Volume | Zweck |
|--------|---------|
| `pgdata` | PostgreSQL-Daten |
| `./uploads` | Hochgeladene Dateien (`[storage] dir = "/app/uploads"` in der erzeugten Datei) |
| `./migrations` | SQL-Migrationen für die erste Initialisierung der Datenbank |
| `./config/*.toml` | Konfigurationsdateien, schreibgeschützt eingebunden |

Die Container laufen als uid 1000; `scripts/start.sh` warnt, wenn `./uploads` oder die Konfigurationsdateien einer anderen uid gehören.

## Health-Checks

| Dienst | Prüfung | Intervall |
|---------|-------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

## Gängige Abläufe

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

## Podman

`scripts/start.sh` führt `docker compose` aus; stellen Sie auf einem Podman-Host einen von Podman gestützten `docker`-Befehl und einen Compose-Provider bereit. Mit podman-compose baut `SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` einmal und startet die Dienste in Abhängigkeitsreihenfolge. Das nginx des Frontends übernimmt seinen DNS-Resolver beim Start aus der `/etc/resolv.conf` des Containers, daher ist keine Podman-spezifische Resolver-Einstellung nötig. Unter rootless Podman korrigieren Sie den Besitz von `./uploads` mit `podman unshare chown -R 1000:1000 uploads`, wie es `scripts/start.sh` vorschlägt.

## Nächste Schritte

- [Produktionsbereitstellung](./production) -- Reverse-Proxy, HTTPS und Sicherheit
- [Konfiguration](../configuration/) -- Die Konfigurationsdatei und die Compose-Variablen
- [Fehlerbehebung](../troubleshooting/) -- Häufige Probleme
