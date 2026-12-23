---
title: API Reference
description: Complete REST API reference for the PRX gateway -- sessions, channels, hooks, MCP, plugins, skills, status, config, and logs.
---
# API Reference

This page documents all REST API endpoints exposed by the PRX gateway. The API is built on Axum and uses JSON for request and response bodies. All endpoints are prefixed with `/api`.

## Base URL

```
http://127.0.0.1:3120/api
```

The host and port are configurable:

```toml
[gateway]
host = "127.0.0.1"
port = 3120
```

## Authentication

All API endpoints require a bearer token unless otherwise noted.

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3120/api/status
```

Generate a token with:

```bash
prx auth token
```

## Top-Level Gateway & Protocol Endpoints

In addition to the authenticated REST API mounted under `/api` (no `/v1` prefix), the PRX gateway exposes top-level health, pairing, webhook, MCP, and A2A routes directly on the server root:

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Non-blocking gateway liveness and component health status |
| `GET` | `/metrics` | Prometheus metrics scrape endpoint |
| `POST` | `/pair` | Device/operator pairing handshake to mint a bearer token |
| `POST` | `/webhook` | Inbound generic webhook trigger (also `/whatsapp`, `/linq`, `/nextcloud-talk`) |
| `GET` / `POST` | `/mcp/v1/initialize` | MCP server handshake |
| `GET` / `POST` | `/mcp/v1/list_servers` | List configured MCP servers |
| `GET` / `POST` | `/mcp/v1/tools/list` | List exposed MCP tool descriptors |
| `POST` | `/mcp/v1/tools/call` | Execute an MCP tool call |
| `GET` / `POST` | `/a2a/v1/identity` | Return pinned A2A agent identity |
| `GET` / `POST` | `/a2a/v1/discover` | Discover A2A peers and capabilities |
| `GET` | `/a2a/v1/.well-known/jwks.json` | A2A JSON Web Key Set |
| `GET` | `/.well-known/agent.json` | Public A2A Agent Card discovery document |

Additional `/api/*` management and runtime endpoints include `/api/providers`, `/api/models`, `/api/routes`, `/api/decision-engine/*`, `/api/runtime/tasks`, `/api/runtime/pools`, `/api/console/bootstrap`, `/api/console/diy/*`, `/api/awareness/ws`, and `/api/connectors`.

## Sessions

Manage agent sessions -- create, list, inspect, and terminate.

### POST /api/sessions

Create a new agent session.

**Request:**

```json
{
  "channel": "api",
  "user_id": "user_123",
  "metadata": {
    "source": "web-app"
  }
}
```

**Response (201):**

```json
{
  "id": "sess_abc123",
  "channel": "api",
  "user_id": "user_123",
  "status": "active",
  "created_at": "2026-03-21T10:00:00Z",
  "metadata": {
    "source": "web-app"
  }
}
```

### GET /api/sessions

List active sessions.

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `status` | `String` | `"active"` | Filter by status: `"active"`, `"idle"`, `"terminated"` |
| `channel` | `String` | *all* | Filter by channel name |
| `limit` | `usize` | `50` | Maximum results to return |
| `offset` | `usize` | `0` | Pagination offset |

**Response (200):**

```json
{
  "sessions": [
    {
      "id": "sess_abc123",
      "channel": "api",
      "user_id": "user_123",
      "status": "active",
      "created_at": "2026-03-21T10:00:00Z",
      "last_activity": "2026-03-21T10:15:00Z"
    }
  ],
  "total": 1
}
```

### GET /api/sessions/:id

Get detailed information about a specific session.

**Response (200):**

```json
{
  "id": "sess_abc123",
  "channel": "api",
  "user_id": "user_123",
  "status": "active",
  "created_at": "2026-03-21T10:00:00Z",
  "last_activity": "2026-03-21T10:15:00Z",
  "turn_count": 12,
  "token_usage": {
    "input": 4500,
    "output": 3200
  },
  "metadata": {
    "source": "web-app"
  }
}
```

### DELETE /api/sessions/:id

Terminate a session.

**Response (204):** No content.

## Channels

Query and manage messaging channel connections.

### GET /api/channels

List all configured channels and their connection status.

**Response (200):**

```json
{
  "channels": [
    {
      "name": "telegram",
      "status": "connected",
      "connected_at": "2026-03-21T08:00:00Z",
      "active_sessions": 3
    },
    {
      "name": "discord",
      "status": "disconnected",
      "error": "Invalid bot token"
    }
  ]
}
```

### POST /api/channels/:name/restart

Restart a specific channel connection.

**Response (200):**

```json
{
  "name": "telegram",
  "status": "reconnecting"
}
```

### GET /api/channels/:name/health

Health check for a specific channel.

**Response (200):**

```json
{
  "name": "telegram",
  "healthy": true,
  "latency_ms": 45,
  "last_message_at": "2026-03-21T10:14:55Z"
}
```

## Hooks

Manage webhook endpoints for external integrations.

### GET /api/hooks

List registered webhooks.

**Response (200):**

```json
{
  "hooks": [
    {
      "id": "hook_001",
      "url": "https://example.com/webhook",
      "events": ["session.created", "session.terminated"],
      "active": true,
      "created_at": "2026-03-20T12:00:00Z"
    }
  ]
}
```

### POST /api/hooks

Register a new webhook.

**Request:**

```json
{
  "url": "https://example.com/webhook",
  "events": ["session.created", "message.received"],
  "secret": "whsec_xxxxxxxxxxx"
}
```

**Response (201):**

```json
{
  "id": "hook_002",
  "url": "https://example.com/webhook",
  "events": ["session.created", "message.received"],
  "active": true,
  "created_at": "2026-03-21T10:20:00Z"
}
```

### DELETE /api/hooks/:id

Remove a webhook.

**Response (204):** No content.

## MCP

Manage Model Context Protocol server connections.

### GET /api/mcp

List connected MCP servers.

**Response (200):**

```json
{
  "servers": [
    {
      "name": "filesystem",
      "transport": "stdio",
      "status": "connected",
      "tools": ["read_file", "write_file", "list_directory"],
      "connected_at": "2026-03-21T08:00:00Z"
    }
  ]
}
```

### POST /api/mcp/:name/reconnect

Reconnect to an MCP server.

**Response (200):**

```json
{
  "name": "filesystem",
  "status": "reconnecting"
}
```

## Plugins

Manage WASM plugins.

### GET /api/plugins

List installed plugins and their status.

**Response (200):**

```json
{
  "plugins": [
    {
      "name": "weather",
      "version": "1.2.0",
      "status": "loaded",
      "capabilities": ["tool:get_weather", "tool:get_forecast"],
      "memory_usage_bytes": 2097152
    }
  ]
}
```

### POST /api/plugins/:name/reload

Reload a plugin (unload and load again).

**Response (200):**

```json
{
  "name": "weather",
  "status": "loaded",
  "version": "1.2.0"
}
```

### POST /api/plugins/:name/disable

Disable a plugin without unloading it.

**Response (200):**

```json
{
  "name": "weather",
  "status": "disabled"
}
```

## Skills

Query registered agent skills.

### GET /api/skills

List all available skills.

**Response (200):**

```json
{
  "skills": [
    {
      "name": "code_review",
      "source": "builtin",
      "description": "Review code changes and provide feedback",
      "triggers": ["/review", "review this"]
    },
    {
      "name": "summarize",
      "source": "plugin:productivity",
      "description": "Summarize long text or conversations",
      "triggers": ["/summarize", "tldr"]
    }
  ]
}
```

## Status

System status and health information.

### GET /api/status

Get overall system status.

**Response (200):**

```json
{
  "status": "healthy",
  "version": "0.12.0",
  "uptime_secs": 86400,
  "active_sessions": 5,
  "channels": {
    "connected": 3,
    "total": 4
  },
  "plugins": {
    "loaded": 2,
    "total": 2
  },
  "memory": {
    "backend": "sqlite",
    "entries": 1542
  },
  "provider": {
    "name": "anthropic",
    "model": "claude-sonnet-4-20250514"
  }
}
```

### GET /api/status/health

Lightweight health check (suitable for load balancer probes).

**Response (200):**

```json
{
  "healthy": true
}
```

## Config

Read and update runtime configuration.

### GET /api/config

Get the current runtime configuration (secrets are redacted).

**Response (200):**

```json
{
  "agent": {
    "max_turns": 50,
    "max_tool_calls_per_turn": 10,
    "session_timeout_secs": 3600
  },
  "memory": {
    "backend": "sqlite"
  },
  "channels_config": {
    "telegram": {
      "bot_token": "***REDACTED***",
      "allowed_users": ["123456789"]
    }
  }
}
```

### PATCH /api/config

Update configuration values at runtime. Changes are applied via hot-reload.

**Request:**

```json
{
  "agent.max_turns": 100,
  "memory.top_k": 15
}
```

**Response (200):**

```json
{
  "updated": ["agent.max_turns", "memory.top_k"],
  "reload_required": false
}
```

Some configuration changes require a full restart and cannot be hot-reloaded. The response indicates this with `"reload_required": true`.

## Logs

Query agent logs and diagnostics.

### GET /api/logs

Stream or query recent log entries.

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `level` | `String` | `"info"` | Minimum log level: `"trace"`, `"debug"`, `"info"`, `"warn"`, `"error"` |
| `module` | `String` | *all* | Filter by module name (e.g., `"agent"`, `"channel::telegram"`) |
| `since` | `String` | *1 hour ago* | ISO 8601 timestamp or duration (e.g., `"1h"`, `"30m"`) |
| `limit` | `usize` | `100` | Maximum entries to return |
| `stream` | `bool` | `false` | When true, returns a Server-Sent Events stream |

**Response (200):**

```json
{
  "entries": [
    {
      "timestamp": "2026-03-21T10:15:30.123Z",
      "level": "info",
      "module": "agent::loop",
      "message": "Tool call completed: shell (45ms)",
      "session_id": "sess_abc123"
    }
  ],
  "total": 1
}
```

### GET /api/logs/stream

Server-Sent Events stream for real-time log tailing.

```bash
curl -N -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/logs/stream?level=info
```

## Error Responses

All endpoints return errors in a consistent format:

```json
{
  "error": {
    "code": "not_found",
    "message": "Session sess_xyz not found",
    "details": null
  }
}
```

| HTTP Status | Error Code | Description |
|-------------|-----------|-------------|
| 400 | `bad_request` | Invalid request parameters or body |
| 401 | `unauthorized` | Missing or invalid bearer token |
| 403 | `forbidden` | Token lacks required permissions |
| 404 | `not_found` | Resource does not exist |
| 409 | `conflict` | Resource state conflict (e.g., session already terminated) |
| 429 | `rate_limited` | Too many requests; retry after the indicated delay |
| 500 | `internal_error` | Unexpected server error |

## Rate Limiting

The API enforces rate limits per token:

| Endpoint Group | Limit |
|---------------|-------|
| Sessions (write) | 10 requests/second |
| Sessions (read) | 50 requests/second |
| Config (write) | 5 requests/second |
| All other endpoints | 30 requests/second |

Rate limit headers are included in all responses:

```
X-RateLimit-Limit: 50
X-RateLimit-Remaining: 47
X-RateLimit-Reset: 1711015230
```

## Related Pages

- [Gateway Overview](/en/prx/gateway/)
- [HTTP API](/en/prx/gateway/#http-api) -- overview of the HTTP API layer
- [WebSocket](/en/prx/gateway/#websocket) -- real-time WebSocket API
- [Webhooks](/en/prx/gateway/#webhooks) -- outgoing webhook configuration
- [Middleware](/en/prx/gateway/#middleware) -- request/response middleware pipeline
