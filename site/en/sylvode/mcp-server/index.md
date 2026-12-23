---
title: MCP Server
description: The Sylvode MCP server exposes 189 tools, 4 static resources and 22 resource templates over HTTP, stdio and SSE. Every HTTP and SSE request acts as the caller's own workspace bot.
---
# MCP Server

Sylvode includes a built-in **MCP (Model Context Protocol) server** that lets AI assistants work with projects, issues, sprints, labels, comments, proposals, forms, industry actions, plugins, Spaces, Flow objects and more. It exposes **189 tools**; the count and a hash of the sorted tool names are pinned in `apps/mcp-server/tool-registry-baseline.json` and checked against the live registry.

The server is the `mcp-server` binary started with `serve` (and managed on hosts with `mcp-server doctor` and `mcp-server service`). It holds no database connection and no signing key: it forwards every call to the Sylvode API.

## Transports

| Transport | Command | Endpoints |
|-----------|---------|-----------|
| **HTTP** | `mcp-server serve --transport http` | `POST /mcp/rpc`, `GET /sse`, `POST /messages`, `GET /health` |
| **stdio** | `mcp-server serve --transport stdio` | JSON-RPC on stdin/stdout |
| **SSE** | `mcp-server serve --transport sse` | `GET /sse`, `POST /messages`, `GET /health` -- no `/mcp/rpc` |

The transport and listen address come from `mcp.transport` (default `stdio`) and `mcp.bind_addr` (default `127.0.0.1:8090`) in the configuration file, or from `--transport` and `--bind-addr`, which override the file. Only the HTTP transport serves all endpoints on one port. The bundled compose stack runs `serve --transport http --bind-addr 0.0.0.0:8090` and publishes port `8090`.

## Authentication {#authentication}

**An HTTP or SSE request is made as its own caller.** `/mcp/rpc`, `/sse` and `/messages` require `Authorization: Bearer <opr_ bot token>` and answer `401` to anything else; only `/health` is open, so health checks keep working. The server forwards the token the request presented to the API unchanged, and the API authenticates it, so every call is made by a named bot and the audit trail records that bot. There is no shared inbound secret and no setting that relaxes this.

The stdio transport and the CLI have no per-request header, so they act as `mcp.bot_token` from the configuration file.

A bot token belongs to one workspace, has the `opr_` prefix, and carries permissions: `read` (safe HTTP methods), `write` (adds the unsafe methods) and `admin` (also counts as a workspace administrator). It is also bound to one transport surface, and the API refuses it on any other: use `mcp_stdio` for a stdio client, `mcp_http` or `mcp_sse` for a client of a shared HTTP or SSE server. Tokens created in the web UI use the `rest` surface, so create MCP tokens with `POST /api/v1/workspaces/{workspace_id}/bots` and a `transport_surface`; see [Bot Tokens](/en/sylvode/workspace/#bot-tokens). The raw token is shown once, when it is created.

## Configuration

The server reads the `[mcp]` section of a Sylvode configuration file and no environment variables:

```toml
[mcp]
api_url = "http://localhost:8081"     # default; use http://api:8080 inside the compose network
bot_token = "opr_your_token_here"     # required for stdio; unused by http and sse
workspace_id = "your-workspace-uuid"  # required
transport = "stdio"                   # stdio | http | sse
bind_addr = "127.0.0.1:8090"          # http and sse only
```

See the [Configuration Reference](/en/sylvode/configuration/) for the whole file. `--api-url`, `--bot-token`, `--workspace-id`, `--transport` and `--bind-addr` override the file; keep the token in the file, because a value in `argv` is readable by other local processes.

### Claude Desktop / Cursor / Codex (stdio)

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

There is no `env` block. Use an absolute `--config` path: the default `config/sylvode.toml` is relative to whatever working directory the MCP client starts the process in.

### HTTP clients

One shared server serves many callers, and each client sends **its own** bot token:

```json
{
  "mcpServers": {
    "sylvode": {
      "type": "http",
      "url": "http://localhost:8090/mcp/rpc",
      "headers": { "Authorization": "Bearer opr_your_own_workspace_bot_token" }
    }
  }
}
```

### HTTP mode

```bash
# Start the MCP server
./target/release/mcp-server serve --config config/sylvode.toml --transport http --bind-addr 127.0.0.1:8090

# Health check (no token needed)
curl http://localhost:8090/health

# List the tools
curl -X POST http://localhost:8090/mcp/rpc \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Passing `params.project_id` to `tools/list` returns the tool set filtered by that project's capabilities.

### SSE mode

```bash
# 1. Open the stream; the first event names the session endpoint
curl -N -H "Accept: text/event-stream" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  http://localhost:8090/sse
# -> event: endpoint
# -> data: /messages?session_id=<uuid>

# 2. POST a request to that endpoint
curl -X POST "http://localhost:8090/messages?session_id=<uuid>" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"projects.list","arguments":{}}}'
# -> the response arrives on the stream as event: message
```

### Docker Compose

The bundled `docker-compose.yml` defines the service like this:

```yaml
mcp-server:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      APP_BIN: mcp-server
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
```

Its configuration file carries only `[logging]` and `[mcp]`, with no database URL and no signing key.

## Tools (189)

The live `v0.7.0` registry exposes **189 tools** across Sylvode's domains, including:

| Domain | Example tools |
|--------|---------------|
| Flow (objects, Collections, records, collaboration, social, deliveries, feature flag) | `objects.create`, `objects.reference`, `collections.query`, `records.create`, `collab.status`, `flow.feature_get` |
| Universal Forms v2 (forms, field contracts, options, validation, typed queries, records, views, permissions, attachments, drafts) | `forms.create`, `forms.field_types`, `forms.field_options`, `form_records.validate`, `form_records.query`, `form_records.transition` |
| Industry actions & package installations | `industry.describe`, `industry.preview`, `industry.request`, `installations.preview`, `installations.request`, `installations.upgrade` |
| Composable Spaces & App Assembly | `spaces.*`, `assembly.list`, `assembly.propose` |
| Projects, Work items, Sprints, Milestones & Labels | `projects.list`, `work_items.create`, `sprints.create`, `milestones.create`, `labels.create` |
| Governance, Scenario tools & Context | `proposals.create`, `check_results.create`, `approval.request`, `context.get_project`, `context.get_agent_policy` |
| Plugins, Packages & Layouts | `plugins.install`, `plugins.invoke`, `packages.upload`, `layouts.validate` |
| Agent tasks, Comments, Files, Search & Logs | `comments.create`, `files.upload`, `members.list`, `search.all`, `bot_operation_logs.list` |

The full 189-tool catalog with exact parameter schemas is generated directly from code; do not rely on a manual transcription. Inspect it with the `list-tools` binary (no running API needed) or a `tools/list` call:

```bash
cargo run --bin list-tools
```

### Commonly used tools

| Tool | Required parameters | Description |
|------|---------------------|-------------|
| `projects.list` | -- | List the projects of the bot's workspace |
| `projects.create` | `key`, `name` | Create a project; the key may contain only uppercase letters and digits |
| `work_items.list` | `project_id` | List work items with optional filters, paginated |
| `work_items.get` | `work_item_id` | Get a work item |
| `work_items.get_by_identifier` | `identifier` | Get a work item by identifier, for example `API-42` |
| `work_items.create` | `project_id`, `title` | Create a work item; optional `state`, `priority`, `description`, `assignee_id`, `sprint_id`, `due_at`, `attachments` |
| `work_items.update` | `work_item_id` | Update a work item |
| `work_items.search` | `query` | Search work items across the projects the caller can access |
| `comments.create` | `work_item_id`, `content` | Create a comment; `@mentions` in the content are resolved |
| `labels.create` | `name` | Create a workspace label; `color` is optional |
| `sprints.create` | `project_id`, `name` | Create a sprint |
| `proposals.create` | `title`, `content`, `project_id` | Create a governance proposal in draft state |
| `files.upload` | `filename`, `content_base64` | Upload a file (at most 50 MB) and return its URL |
| `members.list` | -- | List workspace members and roles |
| `search.all` | `query` | Search projects, work items and comments |

Plugins do not add entries to `tools/list`; plugin logic is reached through `plugins.invoke`.

## Resources

`resources/list` returns four static resources:

- `sylvode://skills/openpr-mcp`
- `sylvode://guides/agents`
- `sylvode://guides/workflows`
- `sylvode://scenario-templates`

`resources/templates/list` returns 22 resource templates, including project, form, record, scenario-template and issue resources and the Flow resources `sylvode://objects/{object_id}`, its history and schema, Collection records and the workspace navigator.

`resources/read` also accepts the legacy `openpr://` form of every URI. It returns the same body with `_meta.canonical_uri` set to the `sylvode://` URI and, for an `openpr://` read, `_meta.deprecation = {"replaced_by": "<sylvode:// URI>", "earliest_removal": "2.0"}`. List endpoints return only `sylvode://` URIs.

## Attribution Headers

When the MCP server or the CLI calls the API, it sends `X-Sylvode-MCP-Tool` and `X-Sylvode-MCP-Surface`, plus the legacy `X-OpenPR-MCP-Tool` and `X-OpenPR-MCP-Surface` with the same values. The API accepts either set; if the values of one field disagree, the request is refused with envelope code `401`.

## Agent Integration

For coding agents, the repository provides:

- **AGENTS.md** (`apps/mcp-server/AGENTS.md`) -- workflow patterns and tool examples.
- **Skill package** (`skills/openpr-mcp/SKILL.md`) -- a governed skill with workflow templates, also served as the resource `sylvode://skills/openpr-mcp`.

Recommended workflow:

1. Read `AGENTS.md` or the skill resource for tool semantics.
2. Call `tools/list` at runtime to get the current tools and schemas.
3. Follow the workflow patterns: search, create, label, comment.

## Next Steps

- [CLI](/en/sylvode/cli/) -- `sylvode` workspace commands and `tools call`
- [API Overview](/en/sylvode/api/) -- REST API
- [Members & Permissions](/en/sylvode/workspace/#members) -- Bot tokens
- [Configuration](/en/sylvode/configuration/) -- The `[mcp]` section
