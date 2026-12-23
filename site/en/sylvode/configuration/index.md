---
title: Configuration Reference
description: Sylvode reads every setting from one TOML file (config/sylvode.toml) and no environment variables. Reference for every section, the compose files, the compose variables and logging.
---
# Configuration Reference

**One TOML file, no environment variables.** The `api`, `worker`, `mcp-server` and `sylvode` binaries read every setting from a single configuration file and no environment variable at all.

- The path comes from `--config <PATH>` and defaults to `config/sylvode.toml`, relative to the process working directory.
- A legacy `config/openpr.toml` is used when the new file is absent, with a deprecation warning. If both exist, startup fails until `--config` selects one.
- A missing file is a startup error. The binaries never invent a database URL or a signing key.
- Unknown keys are rejected, so a misspelled setting fails startup instead of being ignored.
- Every value that is present is shape-checked at startup; whether a required value must be present is decided by the binary that needs it. An MCP-only deployment therefore needs no `[database]` and no `[auth]` section. Validation reports all problems in one error.

`config/sylvode.example.toml` in the repository is the annotated reference:

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

Values that still contain `replace_with_`, empty strings and unexpanded `${...}` templates are rejected.

## Sections

| Section | Read by | Keys (defaults in parentheses) |
|---------|---------|--------------------------------|
| `[server]` | api, worker | `app_name` (the binary's name), `bind_addr` (each binary's own default; the API listens on `0.0.0.0:8081`) |
| `[database]` | api, worker | `url` (**required**; full URL including the password, never logged), `max_connections` (`20`), `min_connections` (`2`), `connect_timeout_seconds` (`5`), `idle_timeout_seconds` (`30`), `acquire_timeout_seconds` (`5`) |
| `[auth]` | api, worker | `jwt_secret` (**required**; at least 16 characters, 64 hex characters recommended), `access_ttl_seconds` (`1296000`, 15 days), `refresh_ttl_seconds` (`1728000`, 20 days), `default_author_id` (optional; a real, non-nil user UUID), `allow_insecure_cookies` (`false`; only accepted when `server.bind_addr` is a loopback address) |
| `[logging]` | all | `filter` (`tracing` directives; default `<service>=info,tower_http=info`), `format` -- `json` or `text` (`json`), `output` -- `stderr` or `stdout` (`stderr`) |
| `[storage]` | api, worker | `backend` -- `local` or `s3` (`local`), `dir` (`./uploads`); `[storage.s3]` with `endpoint`, `bucket`, `region` (`us-east-1`), `access_key_id`, `secret_access_key`, `session_token`, required only when `backend = "s3"` |
| `[audit]` | worker | `operation_log_retention_days` (`30`, range `1` to `3650`) |
| `[migrations]` | api | `replay` (`false`), `continue_on_error` (`false`); escape hatches of the migration runner, to be turned on deliberately and off again |
| `[outbound]` | api, worker | `allowed_hosts` -- array of `"host"` or `"host:port"` strings (`[]`), `allow_private` (`false`) |
| `[flow]` | api, worker | `dispatch_max_attempts` (`10`), `collab_allowed_origins` -- array of `scheme://host[:port]` origins allowed to open a real-time collaboration session (`[]`) |
| `[forms.secrets]` | api, worker | Optional key ring for write-only `secret` form fields: `active_key`, `keys` (map of key IDs to 64-hex 32-byte keys), `allow_plain_http` (`false`), `allow_missing_keys` (`false`) |
| `[packages]` | api | Optional package store and public plugin index: `builtin_public_key`, `builtin_dir`, `index_sources` (defaults to official `https://github.com/sylvode/plugins`), `index_refresh_secs` (`3600`), `index_download_hosts` (`[]`) |
| `[mcp]` | mcp-server, sylvode | `api_url` (`http://localhost:8081`), `bot_token` (`opr_` prefix; **required** for the stdio transport and the CLI, unused by `http` and `sse`), `workspace_id` (**required**; a real, non-nil UUID), `transport` -- `stdio`, `http` or `sse` (`stdio`), `bind_addr` (`127.0.0.1:8090`) |

Generate a signing key with:

```bash
openssl rand -hex 32
```

Rotating `auth.jwt_secret` invalidates every issued access and refresh token.

::: warning Retired key
`mcp.auth_token`, the old shared inbound secret of the MCP server, has been removed. A file that still contains it is refused at startup: delete the line. HTTP and SSE callers now authenticate with their own bot token (see [MCP Server](/en/sylvode/mcp-server/#authentication)).
:::

### Example: API and worker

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

### Example: MCP server only

A complete MCP-only configuration is three lines:

```toml
[mcp]
bot_token = "opr_..."
workspace_id = "..."
```

`mcp.api_url` must be reachable from where the MCP server runs: `http://localhost:8081` from the host, `http://api:8080` from inside the compose network.

### Secret Form Field Key Ring (`[forms.secrets]`) {#forms-secrets}

Without `[forms.secrets]`, schemas cannot add `secret` fields. When configured, `secret` field values are sealed with AES-256-GCM using a per-key HKDF-SHA256 data key stored separately from record payloads and never emitted in record reads, events, exports, or logs.

```toml
[forms.secrets]
active_key = "k2026a"
keys = { k2026a = "<64 hex characters from openssl rand -hex 32>" }
allow_plain_http = false
allow_missing_keys = false
```

- Each key must be 32 random bytes encoded as 64 hex characters and must differ from `auth.jwt_secret`. Back up the key ring separately from PostgreSQL; losing a key makes values encrypted under it unreadable.
- `allow_plain_http` defaults to `false`: secret writes and reveals require HTTPS (or `X-Forwarded-Proto: https` from a trusted proxy) unless enabled for local/QA use.
- `allow_missing_keys` defaults to `false`: the API refuses to start if stored records reference a key ID missing from `keys`.

### Public Plugin Index (`[packages]`) {#packages}

`[packages]` configures built-in package verification and the public plugin index (defaulting to the official [sylvode/plugins](https://github.com/sylvode/plugins) repository):

```toml
[packages]
# builtin_public_key = "<base64url Ed25519 public key>"
# builtin_dir = "/etc/sylvode/packages"
index_sources = [{ id = "official", url = "https://raw.githubusercontent.com/sylvode/plugins/main/index.json" }]
index_refresh_secs = 3600
index_download_hosts = []
```

- Set `index_sources = []` to disable the public plugin index. Each source is fetched over HTTPS through `[outbound]` rules (at most 15 s, no redirects, 8 MiB max).
- `index_refresh_secs` sets the refresh interval (`300` to `86400`, default `3600`).
- `index_download_hosts` optionally restricts package downloads to an explicit list of DNS host names.

### Outbound requests {#outbound-requests}

Webhook and AI-task deliveries are validated when an endpoint is configured and again before every delivery. An endpoint whose host resolves to a loopback, private, link-local or otherwise internal address is refused, and redirects are not followed. `outbound.allowed_hosts` lists exemptions, matched literally and case-insensitively; wildcards, URLs and paths are rejected at startup. `outbound.allow_private = true` disables the check and is only for a closed network you control.

```toml
[outbound]
allowed_hosts = ["webhook:9090", "api:8080", "mcp-server:8090", "frontend:80"]
allow_private = false
```

## Command-Line Overrides

The configuration file is the only source of settings, but a few command-line flags override it:

| Binary | Flags |
|--------|-------|
| `api` | `--config`, `--build-info` (print build provenance as JSON and exit) |
| `worker` | `--config`, `--concurrency` (default `4`; a batch-size multiplier per poll) |
| `mcp-server` | `--config`, `--api-url`, `--bot-token`, `--workspace-id`, `--format`; `serve` adds `--transport`, `--bind-addr`; `doctor` checks host prerequisites; `service` manages `systemd`/`launchd` units |
| `sylvode` | `--config`, `--api-url`, `--bot-token`, `--format`; workspace commands add `--workspace-id` |

A token passed on the command line is readable by other local processes; keep secrets in the file.

## Docker Compose Files {#docker-compose-files}

`scripts/start.sh` generates two configuration files for the compose stack and mounts each one read-only at `/app/config/sylvode.toml` in its containers:

| File | Mounted into | Contents |
|------|--------------|----------|
| `config/sylvode.compose.toml` | `api`, `worker` | `[server] bind_addr = "0.0.0.0:8080"`, `[database]` pointing at the `postgres` service, a random `[auth] jwt_secret`, `[logging]`, `[storage] dir = "/app/uploads"`, `[migrations]`, `[outbound]` |
| `config/sylvode.compose.mcp.toml` | `mcp-server` | `[logging]` and `[mcp]` only, with `api_url = "http://api:8080"`; no database URL and no signing key |

Both files hold generated secrets. They are written with mode `644` so the container user can read them; protect the deployment directory instead, and never commit them.

The compose file runs the MCP server with `--transport http --bind-addr 0.0.0.0:8090`, which override the file.

`scripts/start.sh` validates both files against the keys it knows before starting the stack (`bash scripts/start.sh --check-config` runs only the validation). Its check does not yet accept the `[flow]` section or `auth.allow_insecure_cookies`, so a compose file that uses them fails that check even though the binaries accept them.

## Docker Compose Variables {#docker-compose-variables}

`.env` is read only by `docker compose` and by the PostgreSQL image. It is not application configuration.

| Variable | Default | Purpose |
|----------|---------|---------|
| `POSTGRES_PASSWORD` | generated by `scripts/start.sh` | PostgreSQL bootstrap password; must match the password in `database.url` |
| `SYLVODE_BIND_HOST` | `127.0.0.1` | Host interface the ports are published on |
| `SYLVODE_API_PORT` | `8081` | Published API port (container port `8080`) |
| `SYLVODE_FRONTEND_PORT` | `3000` | Published frontend port (container port `80`) |
| `SYLVODE_MCP_PORT` | `8090` | Published MCP port |
| `SYLVODE_RUNTIME_BASE` | `debian:bookworm-slim`; `scripts/start.sh` matches it to a Debian host | Runtime base image of `Dockerfile.prebuilt`; must ship a glibc at least as new as the host's |
| `SYLVODE_FRONTEND_DOCKERFILE` | `Dockerfile` | `Dockerfile.prebuilt` serves an existing `frontend/build` instead of building |
| `SYLVODE_APP_CONFIG_PATH`, `SYLVODE_MCP_CONFIG_PATH` | `./config/sylvode.compose.toml`, `./config/sylvode.compose.mcp.toml` | Configuration files to mount; `scripts/start.sh` sets them |
| `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` | `9090`, `ghcr.io/sylvode/sylvode-webhook:latest`, `./config/sylvode-webhook.example.toml` | Optional `webhook` service of the `connectors` profile; the image name exists from the first Sylvode Webhook release after 0.3.3 onward, see [Docker Deployment](/en/sylvode/deployment/#webhook) |
| `SYLVODE_COMPOSE_STAGED` | `0` | `1` makes `scripts/start.sh` start the services one at a time (for podman-compose) |

The legacy `OPENPR_*` and `MCP_SERVER_PORT` names are still read by `scripts/start.sh`, with a deprecation warning; see [Migrating from OpenPR](/en/sylvode/getting-started/installation#migrating-from-openpr).

## Logging

`[logging]` replaces `RUST_LOG`: the level is part of the configuration file, not of the surrounding shell.

```toml
[logging]
filter = "api=debug,tower_http=info,sea_orm=warn"
format = "text"
output = "stderr"
```

`filter` takes `tracing-subscriber` directives and is validated at startup. The MCP server's stdio transport uses stdout for JSON-RPC, so it always logs to stderr and reports `output = "stdout"` as overridden.

## Next Steps

- [Docker Deployment](/en/sylvode/deployment/#docker) -- The compose stack
- [Production Deployment](/en/sylvode/deployment/#production) -- Reverse proxy, secrets and backups
- [Installation](/en/sylvode/getting-started/installation) -- Getting started
