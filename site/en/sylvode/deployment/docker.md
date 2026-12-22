---
title: Docker Deployment
description: Deploy Sylvode with Docker Compose or Podman. Services, configuration files, ports, volumes, health checks and common operations of the bundled docker-compose.yml.
---

# Docker Deployment

Sylvode ships a `docker-compose.yml` that runs PostgreSQL, the API, the worker, the MCP server and the frontend. `scripts/start.sh` prepares everything it needs and starts it.

## Quick Start

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

On first run the script writes `.env` and the two configuration files `config/sylvode.compose.toml` and `config/sylvode.compose.mcp.toml`, validates them, builds the release binaries on the host, and runs `docker compose up -d --build`. See [Installation](../getting-started/installation#method-1-docker-compose-recommended) for the details and [Configuration](../configuration/#docker-compose-files) for the files.

## How the Images Are Built

The `api`, `worker` and `mcp-server` images use `Dockerfile.prebuilt`, which copies a binary from `target/release` on the host (`APP_BIN`) into a runtime image (`RUNTIME_BASE`, from `SYLVODE_RUNTIME_BASE`). The runtime image must ship a glibc at least as new as the host's; on Debian hosts `scripts/start.sh` picks a matching `debian:<codename>-slim` and stores it in `.env`.

The `frontend` image is built from `frontend/Dockerfile` with Bun inside the build container and served by nginx. `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` serves an existing `frontend/build` instead.

## Service Architecture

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

Ports inside the boxes are container ports. Host ports are published on `${SYLVODE_BIND_HOST:-127.0.0.1}`; PostgreSQL is not published.

## Services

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

On the first start of an empty `pgdata` volume, the PostgreSQL image initializes the database and runs the files in `migrations/`. The API also applies any missing migration when it starts.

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

The generated `config/sylvode.compose.toml` sets `bind_addr = "0.0.0.0:8080"` because the frontend's nginx proxies to `api:8080`.

### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

The worker reads the same file as the API and publishes no port.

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

Its file carries only `[logging]` and `[mcp]`, with `api_url = "http://api:8080"`. Every HTTP request must carry the caller's own bot token; see [MCP Server](../mcp-server/#authentication).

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

The `webhook` service runs a [Sylvode Webhook](/en/sylvode-webhook/) receiver and only starts with the `connectors` profile:

```bash
docker compose --profile connectors up -d webhook
```

The service definition in `docker-compose.yml`:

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

`SYLVODE_WEBHOOK_IMAGE` and `SYLVODE_WEBHOOK_CONFIG` override the image and the configuration file; `scripts/start.sh` also maps the legacy `OPENPR_WEBHOOK_IMAGE` and `OPENPR_WEBHOOK_CONFIG` onto them, with a deprecation warning.

The `ghcr.io/sylvode/sylvode-webhook` image name exists only from the first Sylvode Webhook release after 0.3.3 onward. Each of these releases also publishes the image under the legacy image name, with the same digest, and the image contains both `/app/sylvode-webhook` and the legacy executable (see [Installation](/en/sylvode-webhook/getting-started/installation)). Until that release is published, starting the profile with the defaults fails to pull the image. To run an earlier release, set `SYLVODE_WEBHOOK_IMAGE` to a pinned tag of the legacy image and override the service's `command` with the legacy executable, because images up to 0.3.3 do not contain `/app/sylvode-webhook`; both legacy names are listed in [Migrating from OpenPR](../getting-started/migrating-from-openpr).

Edit the configuration file before starting the service. Its `security.webhook_secrets` entry is the placeholder `replace_with_webhook_secret` and must be replaced with the `secret` of the webhook subscription created in Sylvode. Sylvode Webhook refuses to start with a blank secret or with the placeholders of its own examples, but it does not recognise this placeholder: started unchanged, the service accepts requests signed with a publicly known value. The example listens on `0.0.0.0:9090` with `security.allow_unsigned = false`, as a container needs; with `allow_unsigned = true` on this address, which is not loopback, the service refuses to start unless `security.allow_unsigned_non_loopback = true` is also set. A refused configuration exits with status 1, `restart: unless-stopped` starts it again and again, and `docker compose logs webhook` shows the error. All start-up refusals are listed in the webhook's [Upgrade checks](https://github.com/sylvode/sylvode#upgrade-checks).

## Volumes

| Volume | Purpose |
|--------|---------|
| `pgdata` | PostgreSQL data |
| `./uploads` | Uploaded files (`[storage] dir = "/app/uploads"` in the generated file) |
| `./migrations` | SQL migrations for the first database initialization |
| `./config/*.toml` | Configuration files, mounted read-only |

The containers run as uid 1000; `scripts/start.sh` warns when `./uploads` or the configuration files are owned by another uid.

## Health Checks

| Service | Check | Interval |
|---------|-------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

## Common Operations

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

`scripts/start.sh` runs `docker compose`; on a Podman host, provide a `docker` command backed by Podman and a compose provider. With podman-compose, `SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` builds once and starts the services in dependency order. The frontend's nginx takes its DNS resolver from the container's `/etc/resolv.conf` at start, so no Podman-specific resolver setting is needed. Under rootless Podman, fix the ownership of `./uploads` with `podman unshare chown -R 1000:1000 uploads`, as `scripts/start.sh` suggests.

## Next Steps

- [Production Deployment](./production) -- Reverse proxy, HTTPS and security
- [Configuration](../configuration/) -- The configuration file and compose variables
- [Troubleshooting](../troubleshooting/) -- Common issues
