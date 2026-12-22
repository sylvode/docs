---
title: Production Deployment
description: Deploy Sylvode in production behind a reverse proxy with HTTPS, with real secrets in the configuration files, PostgreSQL backups and a security checklist.
---

# Production Deployment

This guide covers running the bundled compose stack in production with HTTPS, a reverse proxy, real secrets and backups.

## Architecture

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

## Prerequisites

- A host with Docker and the `docker compose` plugin (or Podman), a Rust toolchain and Python 3.11+, as listed under [Installation](../getting-started/installation#prerequisites)
- A domain name pointing to the host

## Step 1: Generate and Review the Configuration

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

## Step 2: Start the Stack

```bash
bash scripts/start.sh
```

The script builds the binaries, starts the services and waits until the API, the MCP server and the frontend answer on `127.0.0.1`.

## Step 3: Set Up the Reverse Proxy

With Caddy on the host:

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy obtains and renews TLS certificates automatically. With nginx, proxy the host name to `127.0.0.1:3000` and obtain certificates with your usual tool.

## Step 4: Create the Administrator

The first account is created with `POST /api/v1/auth/register` while no user exists; it becomes the system administrator. Do it right after the first start, before the URL is shared:

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

After that, registration requires an administrator's token.

## Exposing the MCP Server

The MCP server is published on `127.0.0.1:8090`. If remote AI clients need it, put it behind the reverse proxy on its own host name or path. Every request except `/health` must carry the caller's own `Authorization: Bearer opr_...` token, and the server holds no identity of its own, so an unauthenticated caller reaches nothing but `/health`.

For SSE through a proxy, disable response buffering on `/sse`, for example with Caddy's `flush_interval -1`.

## Security Checklist

### Authentication

- [ ] `auth.jwt_secret` is a random value of at least 16 characters (64 hex recommended)
- [ ] Token lifetimes (`access_ttl_seconds`, `refresh_ttl_seconds`) fit your policy
- [ ] The first administrator account was created immediately after deployment
- [ ] Bot tokens have the narrowest permissions (`read`, `write`, `admin`) and the right transport surface

### Database

- [ ] A strong `POSTGRES_PASSWORD`, identical to the password in `database.url`
- [ ] PostgreSQL is not published (the compose file only `expose`s it on the compose network)
- [ ] Regular backups (below)

### Network

- [ ] HTTPS through the reverse proxy
- [ ] `SYLVODE_BIND_HOST` left at `127.0.0.1` unless something outside the host must reach the ports directly
- [ ] A firewall that allows only the proxy's ports
- [ ] `[outbound] allowed_hosts` lists only the internal webhook receivers you need, and `allow_private` stays `false`

### Application

- [ ] `[logging] filter` without `debug` or `trace` directives in production
- [ ] Disk usage of `./uploads` monitored, or `[storage] backend = "s3"`
- [ ] Container log rotation configured

## Database Backups

`scripts/backup-db.sh` writes a gzipped `pg_dump` of the `openpr` database to `backups/openpr_backup_<timestamp>.sql.gz` and keeps the last 7 backups:

```bash
bash scripts/backup-db.sh
```

Run it from cron, for example daily at 2 AM:

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` restores a backup: it drops and recreates the `openpr` database, so restart `api`, `worker` and `mcp-server` afterwards.

## Monitoring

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

## Scaling Considerations

- **Worker**: queue-backed pipelines pick rows with `SELECT ... FOR UPDATE SKIP LOCKED`, and governance settlement takes a database advisory lock, so several worker instances can share one database.
- **MCP server**: holds no database connection and no identity of its own; every call is forwarded to the API.
- **PostgreSQL**: for high availability, use PostgreSQL replication or a managed database and point `database.url` at it.

## Updating

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` keeps the existing configuration files, rebuilds the binaries and recreates the containers. The API applies new migrations when it starts. When upgrading from an OpenPR-named release, read [Migrating from OpenPR](../getting-started/migrating-from-openpr) first.

## Next Steps

- [Docker Deployment](./docker) -- The compose stack in detail
- [Configuration](../configuration/) -- Every configuration key
- [Troubleshooting](../troubleshooting/) -- Common issues
