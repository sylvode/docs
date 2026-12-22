---
title: Gateway
description: Overview of the PRX gateway layer providing HTTP API, WebSocket, and webhook interfaces.
---
# Gateway

The PRX gateway is the network-facing layer that exposes agent capabilities through multiple protocols. It provides HTTP REST APIs, WebSocket connections for real-time streaming, and webhook endpoints for event-driven integrations.

## Overview

The gateway runs as part of the PRX daemon and handles:

- **HTTP API** -- RESTful endpoints for session management, tool execution, and configuration
- **WebSocket** -- bidirectional streaming for real-time agent interactions
- **Webhooks** -- outbound event notifications for integrations
- **Middleware** -- authentication, rate limiting, CORS, and request logging

## Architecture

```
┌─────────────────────────────────┐
│           Gateway                │
│  ┌──────────┐  ┌─────────────┐  │
│  │ HTTP API │  │  WebSocket  │  │
│  └────┬─────┘  └──────┬──────┘  │
│       │               │         │
│  ┌────┴───────────────┴──────┐  │
│  │       Middleware Stack     │  │
│  └────────────┬──────────────┘  │
│               │                  │
│  ┌────────────┴──────────────┐  │
│  │      Agent Runtime         │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘
```

## Configuration

```toml
[gateway]
bind = "127.0.0.1:3120"
tls_cert = ""
tls_key = ""

[gateway.cors]
allowed_origins = ["*"]
allowed_methods = ["GET", "POST", "PUT", "DELETE"]
```

## Related Pages

- [HTTP API](#http-api)
- [WebSocket](#websocket)
- [Webhooks](#webhooks)
- [Middleware](#middleware)

---

## HTTP API {#http-api}

The PRX gateway exposes a RESTful HTTP API for managing agent sessions, sending messages, and querying system status.

### Base URL

By default, the API is available at `http://127.0.0.1:3120/api/v1`.

### Endpoints

#### Sessions

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/sessions` | Create a new agent session |
| `GET` | `/sessions` | List active sessions |
| `GET` | `/sessions/:id` | Get session details |
| `DELETE` | `/sessions/:id` | Terminate a session |

#### Messages

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/sessions/:id/messages` | Send a message to the agent |
| `GET` | `/sessions/:id/messages` | Get message history |

#### System

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check |
| `GET` | `/info` | System information |
| `GET` | `/metrics` | Prometheus metrics |

### Authentication

API requests require a bearer token:

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3120/api/v1/sessions
```

### Related Pages

- [Gateway Overview](/en/prx/gateway/)
- [WebSocket](#websocket)
- [Middleware](#middleware)

---

## WebSocket {#websocket}

The PRX gateway provides a WebSocket endpoint for real-time, bidirectional communication with agent sessions. This enables streaming responses, live tool execution updates, and interactive conversations.

### Connection

Connect to the WebSocket endpoint at:

```
ws://127.0.0.1:3120/ws/sessions/:id
```

### Message Protocol

Messages are exchanged as JSON objects with a `type` field:

#### Client to Server

- `message` -- send a user message
- `cancel` -- cancel the current agent operation
- `ping` -- keepalive ping

#### Server to Client

- `token` -- streaming response token
- `tool_call` -- agent is calling a tool
- `tool_result` -- tool execution completed
- `done` -- agent response complete
- `error` -- error occurred
- `pong` -- keepalive response

### Configuration

```toml
[gateway.websocket]
max_connections = 100
ping_interval_secs = 30
max_message_size_kb = 1024
```

### Related Pages

- [Gateway Overview](/en/prx/gateway/)
- [HTTP API](#http-api)

---

## Webhooks {#webhooks}

PRX supports outbound webhooks to notify external services of agent events. Webhooks enable integrations with CI/CD systems, monitoring tools, and custom workflows.

### Overview

When configured, PRX sends HTTP POST requests to registered webhook URLs when specific events occur:

- **session.created** -- a new agent session was started
- **session.completed** -- an agent session finished
- **tool.executed** -- a tool was called and completed
- **error.occurred** -- an error was encountered

### Configuration

```toml
[[gateway.webhooks]]
url = "https://example.com/webhook"
secret = "your-webhook-secret"
events = ["session.completed", "error.occurred"]
timeout_secs = 10
max_retries = 3
```

### Payload Format

Webhook payloads are JSON objects with standard fields:

```json
{
  "event": "session.completed",
  "timestamp": "2026-03-21T10:00:00Z",
  "data": { }
}
```

### Signature Verification

Each webhook request includes an `X-PRX-Signature` header containing an HMAC-SHA256 signature of the payload using the configured secret.

### Related Pages

- [Gateway Overview](/en/prx/gateway/)
- [HTTP API](#http-api)

---

## Middleware {#middleware}

The PRX gateway uses a composable middleware stack to handle cross-cutting concerns like authentication, rate limiting, CORS, and request logging.

### Middleware Stack

Requests pass through the middleware stack in order:

1. **Request logging** -- log incoming requests with timing
2. **CORS** -- handle cross-origin resource sharing headers
3. **Authentication** -- validate bearer tokens or API keys
4. **Rate limiting** -- enforce per-client request limits
5. **Request routing** -- dispatch to the appropriate handler

### Authentication Middleware

```toml
[gateway.auth]
enabled = true
method = "bearer"  # "bearer" | "api_key" | "none"
token_secret = "your-secret-key"
```

### Rate Limiting

```toml
[gateway.rate_limit]
enabled = true
requests_per_minute = 60
burst_size = 10
```

### CORS

```toml
[gateway.cors]
allowed_origins = ["https://app.example.com"]
allowed_methods = ["GET", "POST", "PUT", "DELETE"]
allowed_headers = ["Authorization", "Content-Type"]
max_age_secs = 86400
```

### Request Logging

All API requests are logged with method, path, status code, and response time. Log level can be configured:

```toml
[gateway.logging]
level = "info"  # "debug" | "info" | "warn" | "error"
format = "json"  # "json" | "pretty"
```

### Related Pages

- [Gateway Overview](/en/prx/gateway/)
- [HTTP API](#http-api)
- [Security](/en/prx/security/)
