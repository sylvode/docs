---
title: Troubleshooting
description: Solutions for common Sylvode issues -- configuration errors, database connections, authentication, bot tokens, Docker and Podman, the MCP server and the frontend.
---
# Troubleshooting

This page covers common issues and their solutions when running Sylvode.

## Configuration

### "configuration file not found"

```
Error: configuration file not found at /path/./config/sylvode.toml. Sylvode is configured by file only and reads no environment variables: ...
```

The binaries read only their TOML file, relative to the working directory unless `--config` is given. Environment variables such as a database URL are ignored.

**Solution**: Copy `config/sylvode.example.toml` to `config/sylvode.toml`, replace every `replace_with_*` placeholder, and start the binary from the directory that holds `config/`, or pass `--config /absolute/path/to/sylvode.toml`.

### "both config/sylvode.toml and legacy config/openpr.toml exist"

Both the new and the legacy file are present, and Sylvode does not pick one silently.

**Solution**: Remove or archive one of them, or pass `--config` explicitly. See [Migrating from OpenPR](/en/sylvode/getting-started/installation#migrating-from-openpr).

### Startup fails with "unknown field" or a list of unusable values

Unknown keys are rejected, and validation reports every missing or invalid value in one error. A file that still contains the removed `mcp.auth_token` is refused with an explanation.

**Solution**: Fix all reported values in one pass, using `config/sylvode.example.toml` as the reference. For the compose files, `bash scripts/start.sh --check-config` reports problems without starting anything.

## Database Connection

### API fails to start with "connection refused"

**Solution**: In the compose stack the API waits for the PostgreSQL health check (`depends_on` with `condition: service_healthy`). For a host-side run, `database.url` must name `localhost` and the published port, not the compose host name `postgres`; `scripts/dev-up.sh` publishes the compose PostgreSQL on `127.0.0.1:5432`.

### Every query fails with an authentication error

The password in `database.url` does not match the one the PostgreSQL volume was initialized with. The PostgreSQL image applies `POSTGRES_PASSWORD` only when it initializes an empty volume.

**Solution**: Make `database.url` in `config/sylvode.compose.toml` use the password the volume was created with. `scripts/start.sh` refuses to start when `.env` and `database.url` disagree.

### Migrations

The API applies missing migrations when it starts and records them in its migration ledger; a migration failure stops the API. `[migrations] replay` and `continue_on_error` exist for recovery and should be switched off again afterwards.

## Authentication

### "Invalid token" after a restart

Tokens are signed with `auth.jwt_secret`. If the value changes, all existing tokens become invalid.

**Solution**: Keep `auth.jwt_secret` fixed in the configuration file and log in again after rotating it.

### Registration returns "admin access required"

Registration is open only while no user exists. After the first account, `POST /api/v1/auth/register` needs a system administrator's token.

**Solution**: Create further accounts as an administrator (**Admin → Users**). If the first account was created by someone else, promote your account in the database:

```bash
docker compose exec postgres psql -U openpr -d openpr \
  -c "UPDATE users SET role = 'admin' WHERE email = 'your@email.com';"
```

### A bot token is refused with "bot credential is not valid for the presented transport"

Bot tokens are bound to one transport surface. A token created in the web UI uses `rest` and is refused when presented through the MCP server or the CLI.

**Solution**: Create a token with the right `transport_surface` (`mcp_stdio`, `mcp_http`, `mcp_sse` or `cli`); see [Bot Tokens](/en/sylvode/workspace/#bot-tokens).

## Docker / Podman

### `scripts/start.sh` reports that a configuration path is a directory

`docker compose` creates a directory when it mounts a configuration file that does not exist yet.

**Solution**: Remove the directory (`rmdir config/sylvode.compose.toml`) and rerun `scripts/start.sh`.

### Containers exit with a glibc error

The binaries are built on the host and copied into `SYLVODE_RUNTIME_BASE`, which must ship a glibc at least as new as the host's.

**Solution**: Set `SYLVODE_RUNTIME_BASE` in `.env` to a matching image, for example `debian:trixie-slim` on a Debian 13 host. On Debian hosts `scripts/start.sh` does this automatically.

### Uploads fail with 500

The containers run as uid 1000 and cannot write `./uploads`.

**Solution**: `sudo chown -R 1000:1000 uploads`, or under rootless Podman `podman unshare chown -R 1000:1000 uploads`.

### Frontend shows "502 Bad Gateway"

The frontend's nginx cannot reach the API.

**Solution**: Check that:
1. The API container is running: `docker compose ps`
2. The API answers inside its container: `docker compose exec api curl -f http://localhost:8080/health`
3. The API listens on `0.0.0.0:8080` inside the container (`[server] bind_addr` in `config/sylvode.compose.toml`), because nginx proxies to `api:8080`

### Port conflicts

Another service already uses a published port.

**Solution**: Change the host port in `.env` instead of editing `docker-compose.yml`:

```bash
SYLVODE_API_PORT=8082
SYLVODE_FRONTEND_PORT=3001
SYLVODE_MCP_PORT=8091
```

## MCP Server

### Every request returns 401

`/mcp/rpc`, `/sse` and `/messages` require `Authorization: Bearer <opr_ bot token>`; only `/health` is open.

**Solution**: Send your own workspace bot token in the header, created with `transport_surface` `mcp_http` or `mcp_sse` for a shared server.

### Tool calls fail although the server is running

The MCP server forwards each call to the API at `mcp.api_url`.

**Solution**: Check the `[mcp]` section of the file the server reads:

- `api_url` must be reachable from where the server runs: `http://api:8080` inside the compose network, `http://localhost:8081` from the host
- `workspace_id` must be the UUID of the workspace your bot token belongs to
- for stdio, `bot_token` must be a valid `opr_` token created for `mcp_stdio`

### stdio transport not working

**Solution**: Use absolute paths for the binary and for `--config`, because the MCP client decides the working directory:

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

The server logs to stderr; stdout carries only JSON-RPC.

### SSE connection drops

Reverse proxies may buffer or time out SSE streams.

**Solution**: Disable buffering for the SSE endpoint, for example:

```
# Caddy
reverse_proxy /sse localhost:8090 {
    flush_interval -1
}
```

## Frontend

### Login works but pages stay empty

API requests are failing. Check the browser console (F12) for failed `/api` requests.

**Solution**: Serve the frontend through its nginx (or another proxy) so that `/api` reaches the API on the same origin, as the compose stack does.

## Performance

### Slow searches

Search uses case-insensitive substring matching (`ILIKE`) over issue titles and descriptions, project names and keys, and comment bodies.

**Solution**: Narrow the search with `type` and `limit`, or search a single project with `work_items.list` and its filters.

## Getting Help

If your issue is not covered here:

1. Check the [GitHub issues](https://github.com/sylvode/sylvode/issues) for known problems.
2. Review the API, worker and MCP server logs (`docker compose logs`).
3. Open a new issue with your error output, environment and steps to reproduce.
