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
| Rust toolchain | Compose install and source build | `scripts/start.sh` runs `cargo build --workspace --release` on the host, and `Dockerfile.prebuilt` copies those binaries into the images. `rust-toolchain.toml` pins Rust 1.100.1 |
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
| `webhook` | `9090`, only with the `connectors` profile | Optional Sylvode Webhook receiver |

Ports are published on `127.0.0.1` unless `SYLVODE_BIND_HOST` says otherwise; see [Configuration](/en/sylvode/configuration/#docker-compose-variables) for the compose variables.

Check the services:

```bash
docker compose ps
```

The script also accepts one of these options:

| Option | Effect |
|--------|--------|
| `--check-config` | Generate missing files, validate the configuration files and `.env`, then exit without starting anything |
| `--pull` | Run `docker compose pull` before building |
| `--no-build` | Skip `cargo build` and use binaries already present in `target/release` (`api`, `collab-isolated-apply-worker`, `worker`, `mcp-server`) |

::: warning First account
The web UI has no sign-up page. The first account is created with `POST /api/v1/auth/register` while the database has no users, and it becomes the system administrator. Do this before the API is reachable by others; see the [Quick Start](#quickstart).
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
- `collab-isolated-apply-worker` -- Flow collaborative write helper; **must remain in the same directory as `api`**
- `worker` -- background worker
- `mcp-server` -- MCP server (plus `doctor`, `service`, and the legacy CLI commands)
- `sylvode` -- the command-line tool
- `sylvode-runner` -- optional AI agent task runner (also published as `ghcr.io/sylvode/sylvode-runner:<version>` and `sylvode-runner-<platform>.tar.gz`)
- `list-tools` -- prints the MCP tool registry

Prebuilt release archives (`sylvode-linux-amd64.tar.gz`, `sylvode-linux-arm64.tar.gz`) bundle `api`, `collab-isolated-apply-worker`, `worker`, `mcp-server`, and `sylvode` together so `collab-isolated-apply-worker` stays beside `api`.

### Database

`scripts/dev-up.sh` starts only the compose PostgreSQL service and publishes it on `127.0.0.1:5432`. You can also use your own PostgreSQL 16 with a database and role named `openpr`.

The SQL files in `migrations/` are compiled into the API binary, and the API applies any that are missing, in order, when it starts. No manual migration step is needed.

### Configuration

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

Set at least `database.url` and `auth.jwt_secret` for the API and the worker, and the `[mcp]` section for the MCP server. A host-side run reaches PostgreSQL through the published port, so `database.url` must name `localhost`, not the compose host name `postgres`. See the [Configuration Reference](/en/sylvode/configuration/).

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

- [Quick Start](#quickstart) -- Create the first administrator, workspace and project
- [Docker Deployment](/en/sylvode/deployment/#docker) -- The compose stack in detail
- [Production Deployment](/en/sylvode/deployment/#production) -- Reverse proxy, secrets and backups

---

## Quick Start {#quickstart}

This guide walks you through starting Sylvode and creating your first workspace, project and issues. It assumes you have completed the [installation](/en/sylvode/getting-started/installation) with Docker Compose, so the API is published on `http://localhost:8081` and the web UI on `http://localhost:3000`.

### Step 1: Start Sylvode

From the repository directory:

```bash
bash scripts/start.sh
```

The script waits until the API, the MCP server and the frontend answer, then prints the service URLs and the output of `docker compose ps`. You can check the services again at any time:

```bash
docker compose ps
```

### Step 2: Create the First Administrator

The web UI has a login page but no sign-up page. While the database has no users at all, `POST /api/v1/auth/register` creates the first account without authentication and gives it the system `admin` role:

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "name": "Admin",
    "password": "a-long-password"
  }'
```

`email`, `name` and `password` are required, and the password must be at least 8 characters.

::: warning Only the first account is open
Once one user exists, the same endpoint requires the bearer token of a system administrator and creates ordinary `user` accounts. Create the first account before the API is reachable by anyone else. Administrators create further accounts in the web UI under **Admin → Users**.
:::

For a populated demo instead, `scripts/bootstrap-restaurant-demo.sh` creates a demo account, a workspace, a `restaurant_ordering_default` project with sample records, and a workspace bot token. It refuses non-local API URLs unless `OPENPR_DEMO_ALLOW_REMOTE=1` is set.

### Step 3: Log In and Create a Workspace

Open `http://localhost:3000`, log in with the account from step 2, and create a workspace:

1. Open **Workspace** and choose to create a workspace.
2. Enter a name. The slug is generated from the name and can be edited.
3. Confirm.

A workspace is the top-level container for projects, members, labels and bot tokens. The user who creates it becomes its **owner**.

### Step 4: Create a Project

Inside the workspace, create a project:

1. Enter a name and a project key (for example `API`). The key may contain only uppercase letters and digits.
2. Pick a project type.
3. Confirm.

Issue identifiers combine the project key and a per-project sequence number, for example `API-1`, `API-2`.

### Step 5: Create Issues

Open the project and create an issue with a title and, optionally, a description, state, priority, assignee and due date. Issues can also be created through the REST API:

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "title": "Set up CI pipeline",
    "state": "todo",
    "priority": "high"
  }'
```

The `access_token` is returned by `POST /api/v1/auth/login` (see [Authentication](/en/sylvode/api/#authentication)). When `state` is omitted, the project's default state is used; when `priority` is omitted, it is `medium`.

### Step 6: Use the Kanban Board

Open the project's **Board** view. Issues are arranged in one column per workflow state. With the built-in workflow these are:

| Column | State |
|--------|-------|
| Backlog | `backlog` |
| Todo | `todo` |
| In Progress | `in_progress` |
| Done | `done` |

Projects can use a custom workflow instead; see [Workflow States](/en/sylvode/issues/#workflow).

### Step 7: Add Team Members

Members are existing user accounts. Open **Workspace → Members**, search for a user, choose a role and add them.

| Role | Assigned how |
|------|--------------|
| `owner` | The workspace creator. The owner's role cannot be changed. |
| `admin` | Chosen when adding or editing a member. Admins manage members and workspace settings. |
| `member` | Chosen when adding or editing a member. |

See [Members & Permissions](/en/sylvode/workspace/#members) for the exact rules.

### Step 8: Connect an AI Assistant (Optional)

1. Create a bot token for the MCP stdio transport. A bot token is bound to the transport it is used through, and tokens created in the web UI are for direct REST use, so create this one with the API as a workspace owner or admin:

   ```bash
   curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <access_token>" \
     -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
   ```

   The response contains the raw `token` once; copy it.
2. Put the token and the workspace ID into the `[mcp]` section of a Sylvode configuration file:

   ```toml
   [mcp]
   api_url = "http://localhost:8081"
   bot_token = "opr_your_token_here"
   workspace_id = "your-workspace-uuid"
   ```

3. Point your MCP client at the `mcp-server` binary with that file. For Claude Desktop:

   ```json
   {
     "mcpServers": {
       "sylvode": {
         "command": "/path/to/mcp-server",
         "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
       }
     }
   }
   ```

The `mcp-server` binary reads no environment variables, so there is no `env` block; use an absolute path because the client decides the working directory. The assistant can then list projects, create issues, manage sprints and call the other MCP tools. See [MCP Server](/en/sylvode/mcp-server/) for the HTTP and SSE transports.

### What's Next?

- [Workspace Management](/en/sylvode/workspace/) -- Workspaces, projects and members
- [Issues & Workflow](/en/sylvode/issues/) -- Issue fields and states
- [Sprint Planning](/en/sylvode/issues/#sprints) -- Sprints
- [Governance Center](/en/sylvode/governance/) -- Proposals, voting and trust scores
- [API Reference](/en/sylvode/api/) -- REST API
- [MCP Server](/en/sylvode/mcp-server/) -- MCP transports and tools
- [CLI](/en/sylvode/cli/) -- The `sylvode` command-line tool

---

## Migrating from OpenPR {#migrating-from-openpr}

Sylvode was formerly named **OpenPR**. The product, its command-line tool, configuration files, compose variables, MCP resource URIs, release archives, protocol headers and the companion webhook service now carry the Sylvode name. Your data does not move: the REST API, MCP tool names, database objects and plugin ABI keep their existing identifiers, and no database or data-directory rename is required.

### Compatibility window

- Every old name listed below **keeps working throughout the 1.x series** and goes through the same code path as its new name.
- Starting with **v1.0**, using an old name produces a **deprecation warning** that names the old name, its replacement, and the earliest removal version.
- Old names will be removed **no earlier than v2.0**, and only after a separate, accepted removal decision. v1.0 removes nothing.

Where the warning appears:

| Old name used | Where | Warning text |
|---|---|---|
| `mcp-server <command>` for any command except `serve` | stderr, once per process | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | none | The executable name of the server is a stable service label and does not warn on any transport. |
| `config/openpr.toml` found by default discovery | one `warn` log line per process in `api`, `worker`, `mcp-server` and `sylvode` | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `config/openpr.compose.toml` or `config/openpr.compose.mcp.toml` selected by `scripts/start.sh` | stderr, once per file per run | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| `OPENPR_*` or `MCP_SERVER_PORT` compose variable read by `scripts/start.sh` | stderr, once per variable per run | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| `openpr://` MCP resource URI | the `resources/read` result | `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}` next to `_meta.canonical_uri`, on every transport |

The example texts show one command, file or variable; the real line names the one you used. Only subcommand names appear in the CLI warning, never argument values. An explicit `--config config/openpr.toml` does not warn. A `sylvode://` read carries no `_meta.deprecation`, the resource body is unchanged, and list endpoints return only `sylvode://` URIs.

A warning never changes standard output or an exit code, and a failure to print a warning never fails the command.

### What was renamed

#### Product entry points

| Old name | New name |
|---|---|
| `mcp-server` used as a CLI (`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | `sylvode` with the same commands; standard output and exit codes are identical under both names |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml` (default discovery) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` (compose variables) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| `openpr://` MCP resource URIs | `sylvode://` |
| `openpr-<target>` release archives | `sylvode-<target>` (the `openpr-<target>` archive contains the same binaries) |
| Repository `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`; GitHub redirects the old URL for clones, fetches and web links, so existing clones keep working. Run `git remote set-url origin https://github.com/sylvode/sylvode.git` to point a clone at the new URL |

The compose variables above are read only by `docker compose` and `scripts/start.sh`: `api`, `worker` and `mcp-server` read no environment variables at all and take every setting from the TOML configuration file. Application settings that older releases took from environment variables, such as the database URL, the JWT secret and the MCP server's API URL, bot token and workspace, are keys of that file now; see the [Configuration Reference](/en/sylvode/configuration/).

The Flow commands (`features`, `objects`, `collections`, `records`, `collab`, `deliveries`) exist only under `sylvode`, and `serve` exists only under `mcp-server`.

#### Webhook service

| Old name | New name |
|---|---|
| Display name OpenPR Webhook | Sylvode Webhook |
| Executable `openpr-webhook` | `sylvode-webhook` |
| Image `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook` (same digest) |
| Archive `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| Inbound signature header `X-OpenPR-Signature` | `X-Sylvode-Signature` (or `X-Webhook-Signature`) |
| Environment variable `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| `RUST_LOG` target `openpr_webhook` | `sylvode_webhook` |
| Service `openpr-webhook.service` / launch agent `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

Each legacy webhook name writes one deprecation line to stderr per process when it is used. See Sylvode Webhook for details.

#### Protocol headers

| Surface | New identifier | Compatibility |
|---|---|---|
| MCP-to-API attribution headers | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | `mcp-server` also sends `X-OpenPR-MCP-Tool` and `X-OpenPR-MCP-Surface` with the same values throughout 1.x, so a new `mcp-server` attributes correctly against an older API; the API accepts either set alone. |
| Attachment package download headers | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | The API also returns `X-OpenPR-Attachment-Count` and `X-OpenPR-Attachment-File-Count` with the same values. |
| Outbound webhook `User-Agent` | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | The old token stays in the comment part. See [the behaviour change](#user-agent) below. |

### What stays the same

These are stable identifiers. They are not renamed and there is no plan to remove them:

- The REST API prefix `/api/v1` and its schema identifiers
- MCP tool names and their input and output schemas
- Database, role, table and column names and the migration history, for example the `openpr` database and role
- The plugin ABI: `openpr_alloc`, `openpr_invoke`, `openpr_plugin_abi_version` and `openpr-plugin-v1.wit`
- The bot token prefix `opr_`
- The compose service labels `api`, `worker`, `mcp-server` and `frontend`, and the compose network name `openpr-network`
- The `mcp-server serve` service executable
- `OPENPR_TEST_DATABASE_URL`, a development and CI variable
- The webhook repository `https://github.com/sylvode/sylvode`

### Conflict rules

When old and new inputs disagree, Sylvode refuses to guess:

- **Both configuration files present.** If `config/sylvode.toml` and `config/openpr.toml` both exist, startup fails. Pass `--config <path>` to select one explicitly while you keep both.
- **Conflicting compose variables.** If a `SYLVODE_*` variable and its old counterpart are both set to different values, `scripts/start.sh` stops with an error. Equal values are accepted.
- **Conflicting attribution headers.** If the canonical and the legacy header of one field, or repeated occurrences of either, carry different values, the API refuses the request with envelope code `401` instead of picking one.
- **Conflicting webhook signature headers.** Sylvode Webhook refuses a request with `401` when its signature headers carry different signatures, even if one of them is valid.
- **Conflicting safe-mode variables.** Sylvode Webhook refuses to start when `SYLVODE_WEBHOOK_SAFE_MODE` and `OPENPR_WEBHOOK_SAFE_MODE` disagree.

### Behaviour change: webhook User-Agent {#user-agent}

The `User-Agent` header can carry only one value, so it cannot be sent under both names. Outbound webhooks now send:

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

The `request_headers` stored with each delivery record carry the same value.

- Receivers that search for `OpenPR-Webhook/1.0` **anywhere** in the header keep working.
- Receivers that compare the header **exactly** with `OpenPR-Webhook/1.0`, or check that it **starts with** `OpenPR-Webhook/`, stop matching. Update them to accept `Sylvode-Webhook/` before you upgrade the sender.

### Upgrade sequence

1. Back up the database and the existing configuration.
2. Install the new binaries. Existing `mcp-server` invocations and the old configuration file keep working; they now print the deprecation warnings above.
3. Replace `mcp-server <command>` with `sylvode <command>` in scripts. The output and exit codes are identical.
4. Copy the old configuration to the Sylvode file name (for example `config/openpr.toml` to `config/sylvode.toml`), compare the two, then remove or archive the old file before relying on default discovery.
5. Move compose variables to their `SYLVODE_*` names without defining conflicting values. No data-directory or database rename is required.
6. Update webhook receivers that match the `User-Agent` exactly or as a prefix.
7. Read MCP resources through `sylvode://` URIs.

Rolling back to the previous release is safe: it keeps every old name, and it ignores the new headers, the warnings and `_meta.deprecation`.
