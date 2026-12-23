---
title: Deployment
---

# Deployment

---

## Docker Deployment {#docker}

Sylvode ships a `docker-compose.yml` that runs PostgreSQL, the API, the worker, the MCP server and the frontend. `scripts/start.sh` prepares everything it needs and starts it.

### Quick Start

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

On first run the script writes `.env` and the two configuration files `config/sylvode.compose.toml` and `config/sylvode.compose.mcp.toml`, validates them, builds the release binaries on the host, and runs `docker compose up -d --build`. See [Installation](/en/sylvode/getting-started/installation#method-1-docker-compose-recommended) for the details and [Configuration](/en/sylvode/configuration/#docker-compose-files) for the files.

### How the Images Are Built

The `api`, `worker` and `mcp-server` images use `Dockerfile.prebuilt`, which copies a binary from `target/release` on the host (`APP_BIN`) into a runtime image (`RUNTIME_BASE`, from `SYLVODE_RUNTIME_BASE`). The runtime image must ship a glibc at least as new as the host's; on Debian hosts `scripts/start.sh` picks a matching `debian:<codename>-slim` and stores it in `.env`.

The `frontend` image is built from `frontend/Dockerfile` with Bun inside the build container and served by nginx. `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` serves an existing `frontend/build` instead.

### Service Architecture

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

### Services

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

On the first start of an empty `pgdata` volume, the PostgreSQL image initializes the database and runs the files in `migrations/`. The API also applies any missing migration when it starts.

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

The generated `config/sylvode.compose.toml` sets `bind_addr = "0.0.0.0:8080"` because the frontend's nginx proxies to `api:8080`.

#### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

The worker reads the same file as the API and publishes no port.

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

Its file carries only `[logging]` and `[mcp]`, with `api_url = "http://api:8080"`. Every HTTP request must carry the caller's own bot token; see [MCP Server](/en/sylvode/mcp-server/#authentication).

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

The `webhook` service runs a Sylvode Webhook receiver and only starts with the `connectors` profile:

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

The `ghcr.io/sylvode/sylvode-webhook` image name exists only from the first Sylvode Webhook release after 0.3.3 onward. Each of these releases also publishes the image under the legacy image name, with the same digest, and the image contains both `/app/sylvode-webhook` and the legacy executable (see Installation). Until that release is published, starting the profile with the defaults fails to pull the image. To run an earlier release, set `SYLVODE_WEBHOOK_IMAGE` to a pinned tag of the legacy image and override the service's `command` with the legacy executable, because images up to 0.3.3 do not contain `/app/sylvode-webhook`; both legacy names are listed in [Migrating from OpenPR](/en/sylvode/getting-started/installation#migrating-from-openpr).

Edit the configuration file before starting the service. Its `security.webhook_secrets` entry is the placeholder `replace_with_webhook_secret` and must be replaced with the `secret` of the webhook subscription created in Sylvode. Sylvode Webhook refuses to start with a blank secret or with the placeholders of its own examples, but it does not recognise this placeholder: started unchanged, the service accepts requests signed with a publicly known value. The example listens on `0.0.0.0:9090` with `security.allow_unsigned = false`, as a container needs; with `allow_unsigned = true` on this address, which is not loopback, the service refuses to start unless `security.allow_unsigned_non_loopback = true` is also set. A refused configuration exits with status 1, `restart: unless-stopped` starts it again and again, and `docker compose logs webhook` shows the error. Check the [Sylvode Releases](https://github.com/sylvode/sylvode/releases) notes for webhook startup and upgrade checks.

#### Release Binary Layout & `sylvode-runner` {#runner-and-binaries}

- **`collab-isolated-apply-worker`**: The `api` binary spawns `collab-isolated-apply-worker` for every Flow collaborative write and object diff. In release archives (`sylvode-linux-amd64.tar.gz`, `sylvode-linux-arm64.tar.gz`), container images, and manual deployments, `collab-isolated-apply-worker` **must sit in the same directory as `api`**. On Linux it requires the `timer_create`, `timer_settime`, and `timer_delete` syscalls.
- **`sylvode-runner`**: Optional agent task runner that receives task deliveries and runs coding-agent CLIs or sandboxed agents for bots. Available as:
  - Container image: `ghcr.io/sylvode/sylvode-runner:<version>`
  - Prebuilt archives: `sylvode-runner-<platform>.tar.gz` (Linux and macOS, amd64 and arm64) from [GitHub Releases](https://github.com/sylvode/sylvode/releases)
  - One-click installer script: `scripts/install-runner.sh` (installs `sylvode-runner`, optionally `mcp-server`, and registers a `systemd` or `launchd` service)

### Volumes

| Volume | Purpose |
|--------|---------|
| `pgdata` | PostgreSQL data |
| `./uploads` | Uploaded files (`[storage] dir = "/app/uploads"` in the generated file) |
| `./migrations` | SQL migrations for the first database initialization |
| `./config/*.toml` | Configuration files, mounted read-only |

The containers run as uid 1000; `scripts/start.sh` warns when `./uploads` or the configuration files are owned by another uid.

### Health Checks

| Service | Check | Interval |
|---------|-------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

### Common Operations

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

`scripts/start.sh` runs `docker compose`; on a Podman host, provide a `docker` command backed by Podman and a compose provider. With podman-compose, `SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` builds once and starts the services in dependency order. The frontend's nginx takes its DNS resolver from the container's `/etc/resolv.conf` at start, so no Podman-specific resolver setting is needed. Under rootless Podman, fix the ownership of `./uploads` with `podman unshare chown -R 1000:1000 uploads`, as `scripts/start.sh` suggests.

### Next Steps

- [Production Deployment](#production) -- Reverse proxy, HTTPS and security
- [Configuration](/en/sylvode/configuration/) -- The configuration file and compose variables
- [Troubleshooting](/en/sylvode/troubleshooting/) -- Common issues

---

## Production Deployment {#production}

This guide covers running the bundled compose stack in production with HTTPS, a reverse proxy, real secrets and backups.

### Architecture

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

The frontend's nginx serves the web UI and proxies `/api` to the API, so one public host name in front of port `3000` serves both. The compose stack publishes its ports on `127.0.0.1` by default, which keeps them reachable only through the reverse proxy on the same host.

### Prerequisites

- A host with Docker and the `docker compose` plugin (or Podman), a Rust toolchain and Python 3.11+, as listed under [Installation](/en/sylvode/getting-started/installation#prerequisites)
- A domain name pointing to the host

### Step 1: Generate and Review the Configuration

```bash
git clone https://github.com/sylvode/sylvode.git /opt/sylvode
cd /opt/sylvode
bash scripts/start.sh --check-config
```

This writes `.env`, `config/sylvode.compose.toml` and `config/sylvode.compose.mcp.toml` with random bootstrap values and validates them, without starting anything. Before going live:

- Review `config/sylvode.compose.toml`: `[auth] jwt_secret` is a random 64-hex value; replace it if you need a specific one (`openssl rand -hex 32`). Rotating it later invalidates every issued token.
- `POSTGRES_PASSWORD` in `.env` and the password inside `database.url` must stay identical; `scripts/start.sh` refuses to continue when they differ. The PostgreSQL image applies the password only when it initializes an empty volume.
- `config/sylvode.compose.mcp.toml` holds placeholder `bot_token` and `workspace_id` values that only satisfy validation. Replace `workspace_id` with your workspace's UUID once it exists; the HTTP transport serves every request as the caller's own bot token, so `bot_token` is not used there.
- Set `[logging] format = "json"` (the generated default) for log shippers.

::: danger Secrets
The generated files contain secrets and are not committed. They are mode `644` so the containers can read them; restrict the deployment directory instead (for example `chmod 750 /opt/sylvode`).
:::

### Step 2: Start the Stack

```bash
bash scripts/start.sh
```

The script builds the binaries, starts the services and waits until the API, the MCP server and the frontend answer on `127.0.0.1`.

### Step 3: Set Up the Reverse Proxy

With Caddy on the host:

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy obtains and renews TLS certificates automatically. With nginx, proxy the host name to `127.0.0.1:3000` and obtain certificates with your usual tool.

### Step 4: Create the Administrator

The first account is created with `POST /api/v1/auth/register` while no user exists; it becomes the system administrator. Do it right after the first start, before the URL is shared:

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

After that, registration requires an administrator's token.

### Exposing the MCP Server

The MCP server is published on `127.0.0.1:8090`. If remote AI clients need it, put it behind the reverse proxy on its own host name or path. Every request except `/health` must carry the caller's own `Authorization: Bearer opr_...` token, and the server holds no identity of its own, so an unauthenticated caller reaches nothing but `/health`.

For SSE through a proxy, disable response buffering on `/sse`, for example with Caddy's `flush_interval -1`.

### Security Checklist

#### Authentication

- [ ] `auth.jwt_secret` is a random value of at least 16 characters (64 hex recommended)
- [ ] Token lifetimes (`access_ttl_seconds`, `refresh_ttl_seconds`) fit your policy
- [ ] The first administrator account was created immediately after deployment
- [ ] Bot tokens have the narrowest permissions (`read`, `write`, `admin`) and the right transport surface

#### Database

- [ ] A strong `POSTGRES_PASSWORD`, identical to the password in `database.url`
- [ ] PostgreSQL is not published (the compose file only `expose`s it on the compose network)
- [ ] Regular backups (below)

#### Network

- [ ] HTTPS through the reverse proxy
- [ ] `SYLVODE_BIND_HOST` left at `127.0.0.1` unless something outside the host must reach the ports directly
- [ ] A firewall that allows only the proxy's ports
- [ ] `[outbound] allowed_hosts` lists only the internal webhook receivers you need, and `allow_private` stays `false`

#### Application

- [ ] `[logging] filter` without `debug` or `trace` directives in production
- [ ] Disk usage of `./uploads` monitored, or `[storage] backend = "s3"`
- [ ] Container log rotation configured

### Database Backups

`scripts/backup-db.sh` writes a gzipped `pg_dump` of the `openpr` database to `backups/openpr_backup_<timestamp>.sql.gz` and keeps the last 7 backups:

```bash
bash scripts/backup-db.sh
```

Run it from cron, for example daily at 2 AM:

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` restores a backup: it drops and recreates the `openpr` database, so restart `api`, `worker` and `mcp-server` afterwards.

### Monitoring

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

### Scaling Considerations

- **Worker**: queue-backed pipelines pick rows with `SELECT ... FOR UPDATE SKIP LOCKED`, and governance settlement takes a database advisory lock, so several worker instances can share one database.
- **MCP server**: holds no database connection and no identity of its own; every call is forwarded to the API.
- **PostgreSQL**: for high availability, use PostgreSQL replication or a managed database and point `database.url` at it.

### Updating

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` keeps the existing configuration files, rebuilds the binaries and recreates the containers. The API applies new migrations when it starts. When upgrading from an OpenPR-named release, read [Migrating from OpenPR](/en/sylvode/getting-started/installation#migrating-from-openpr) first.

### Next Steps

- [Docker Deployment](#docker) -- The compose stack in detail
- [Configuration](/en/sylvode/configuration/) -- Every configuration key
- [Troubleshooting](/en/sylvode/troubleshooting/) -- Common issues
