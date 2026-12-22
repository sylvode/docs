---
title: Installation
description: Install Sylvode with Docker Compose (scripts/start.sh), with Podman, or by building the Rust binaries and the SvelteKit frontend from source.
---

# Installation

Sylvode can be installed with Docker Compose through `scripts/start.sh`, with Podman, or from source. The compose route is the fastest way to a complete instance.

::: tip Recommended
`scripts/start.sh` generates the configuration, builds the release binaries and brings up all services (PostgreSQL, API, worker, MCP server, frontend) with `docker compose`.
:::

## Prerequisites {#prerequisites}

| Requirement | Needed for | Notes |
|-------------|------------|-------|
| Docker with the `docker compose` plugin, or Podman | Compose install | `scripts/start.sh` calls `docker compose` |
| Rust toolchain | Compose install and source build | `scripts/start.sh` runs `cargo build --workspace --release` on the host, and `Dockerfile.prebuilt` copies those binaries into the images. `rust-toolchain.toml` pins Rust 1.97.1 |
| Python 3 with `tomllib` (3.11+) | Compose install | `scripts/start.sh` validates the generated files with it |
| `curl` | Compose install | Used to wait for the services to answer |
| Bun | Source build of the frontend | The compose frontend image builds with Bun inside the container |
| PostgreSQL 16 | Source build | The compose stack runs the `postgres:16` image |

## Method 1: Docker Compose (Recommended) {#method-1-docker-compose-recommended}

Clone the repository and run the start script:

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

On its first run the script:

1. Creates `.env` from `.env.example` with a random `POSTGRES_PASSWORD`. This file is read only by `docker compose` and the PostgreSQL image.
2. Generates `config/sylvode.compose.toml` (read by the API and the worker) and `config/sylvode.compose.mcp.toml` (read by the MCP server) with random local bootstrap secrets, without printing them.
3. Validates both files and `.env`.
4. Builds the release binaries and runs `docker compose up -d --build`.
5. Waits until the API, the MCP server and the frontend answer, then prints their URLs.

The generated files hold real secrets: replace the bootstrap values before production use and never commit them.

The compose file defines these services:

| Service | Published port | Description |
|---------|----------------|-------------|
| `postgres` | none (compose network only) | PostgreSQL 16; database and role `openpr` |
| `api` | `8081` (container port `8080`) | REST API |
| `worker` | none | Background pipelines |
| `mcp-server` | `8090` | MCP server, HTTP transport |
| `frontend` | `3000` (container port `80`) | Web UI on nginx; proxies `/api` to the API |
| `webhook` | `9090`, only with the `connectors` profile | Optional [Sylvode Webhook](/en/sylvode-webhook/) receiver |

Ports are published on `127.0.0.1` unless `SYLVODE_BIND_HOST` says otherwise; see [Configuration](../configuration/#docker-compose-variables) for the compose variables.

Check the services:

```bash
docker compose ps
```

The script also accepts one of these options:

| Option | Effect |
|--------|--------|
| `--check-config` | Generate missing files, validate the configuration files and `.env`, then exit without starting anything |
| `--pull` | Run `docker compose pull` before building |
| `--no-build` | Skip `cargo build` and use binaries already present in `target/release` (`api`, `worker`, `mcp-server`) |

::: warning First account
The web UI has no sign-up page. The first account is created with `POST /api/v1/auth/register` while the database has no users, and it becomes the system administrator. Do this before the API is reachable by others; see the [Quick Start](./quickstart).
:::

## Method 2: Podman

`scripts/start.sh` runs `docker compose`, so on a Podman host provide a `docker` command that drives Podman (for example the `podman-docker` compatibility package) together with a compose provider. With podman-compose, setting `SYLVODE_COMPOSE_STAGED=1` makes the script build once and then start the services one by one in dependency order:

```bash
SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh
```

::: tip DNS inside the frontend container
The frontend's nginx resolves the `api` service at request time. Its resolver is written at container start from the container's own `/etc/resolv.conf`, so it works on Docker and on Podman networks without editing the image.
:::

Under rootless Podman, `scripts/start.sh` warns when `./uploads` is not owned by uid 1000 inside the container and prints the `podman unshare chown` command that fixes it.

## Method 3: Build from Source

### Backend

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
cargo build --workspace --release
```

The binaries are placed in `target/release/`:

- `api` -- REST API server
- `worker` -- background worker
- `mcp-server` -- MCP server (and the legacy CLI name)
- `sylvode` -- the command-line tool
- `list-tools` -- prints the MCP tool registry

### Database

`scripts/dev-up.sh` starts only the compose PostgreSQL service and publishes it on `127.0.0.1:5432`. You can also use your own PostgreSQL 16 with a database and role named `openpr`.

The SQL files in `migrations/` are compiled into the API binary, and the API applies any that are missing, in order, when it starts. No manual migration step is needed.

### Configuration

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

Set at least `database.url` and `auth.jwt_secret` for the API and the worker, and the `[mcp]` section for the MCP server. A host-side run reaches PostgreSQL through the published port, so `database.url` must name `localhost`, not the compose host name `postgres`. See the [Configuration Reference](../configuration/).

### Frontend

```bash
cd frontend
bun install
bun run build
```

The build output is a static single-page app in `frontend/build/`. Serve it with a web server that also proxies `/api` to the API, as the bundled `frontend/nginx.conf` does.

### Start Services

```bash
# Terminal 1: API server (listens on server.bind_addr, default 0.0.0.0:8081)
./target/release/api --config config/sylvode.toml

# Terminal 2: worker
./target/release/worker --config config/sylvode.toml

# Terminal 3: MCP server over HTTP (default bind address 127.0.0.1:8090)
./target/release/mcp-server serve --config config/sylvode.toml --transport http
```

`--config` is optional: every binary looks for `config/sylvode.toml` relative to its working directory.

## Verify Installation

```bash
# API health check
curl http://localhost:8081/health

# MCP server health check (the only MCP path that needs no bot token)
curl http://localhost:8090/health

# Frontend
curl -s http://localhost:3000 | head -5
```

Then open `http://localhost:3000` in your browser.

## Uninstalling

### Docker Compose

```bash
cd sylvode
bash scripts/stop.sh     # docker compose down
bash scripts/clean.sh    # docker compose down -v: also deletes the database volume, asks for confirmation
```

### Source Build

```bash
# Stop the running processes, then remove the build output
cargo clean
```

## Next Steps

- [Quick Start](./quickstart) -- Create the first administrator, workspace and project
- [Docker Deployment](../deployment/docker) -- The compose stack in detail
- [Production Deployment](../deployment/production) -- Reverse proxy, secrets and backups
