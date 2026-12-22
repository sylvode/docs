---
title: Passerelle
description: Apercu de la couche passerelle de PRX fournissant des interfaces API HTTP, WebSocket et webhook.
---
# Passerelle

La passerelle PRX est la couche reseau qui expose les capacites de l'agent via plusieurs protocoles. Elle fournit des API REST HTTP, des connexions WebSocket pour le streaming en temps reel et des endpoints webhook pour les integrations evenementielles.

## Apercu

La passerelle s'execute dans le cadre du daemon PRX et gere :

- **API HTTP** -- Endpoints RESTful pour la gestion des sessions, l'execution d'outils et la configuration
- **WebSocket** -- Streaming bidirectionnel pour les interactions agent en temps reel
- **Webhooks** -- Notifications d'evenements sortants pour les integrations
- **Middleware** -- Authentification, limitation de debit, CORS et journalisation des requetes

## Architecture

```
┌─────────────────────────────────┐
│           Passerelle             │
│  ┌──────────┐  ┌─────────────┐  │
│  │ API HTTP │  │  WebSocket  │  │
│  └────┬─────┘  └──────┬──────┘  │
│       │               │         │
│  ┌────┴───────────────┴──────┐  │
│  │     Pile de middleware     │  │
│  └────────────┬──────────────┘  │
│               │                  │
│  ┌────────────┴──────────────┐  │
│  │     Runtime de l'agent     │  │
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

## Pages associees

- [API HTTP](#http-api)
- [WebSocket](#websocket)
- [Webhooks](#webhooks)
- [Middleware](#middleware)

---

## HTTP API {#http-api}

The PRX gateway expose a RESTful HTTP API for managing session d'agents, sending messages, and querying system status.

### Base URL

By default, l'API est disponible at `http://127.0.0.1:3120/api/v1`.

### Endpoints

#### Sessions

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/sessions` | Create un nouveau session d'agent |
| `GET` | `/sessions` | List active sessions |
| `GET` | `/sessions/:id` | Get session details |
| `DELETE` | `/sessions/:id` | Terminate a session |

#### Messages

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/sessions/:id/messages` | Send a message to l'agent |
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

### Voir aussi Pages

- [Gateway Overview](/fr/prx/gateway/)
- [WebSocket](#websocket)
- [Middleware](#middleware)

---

## WebSocket {#websocket}

The PRX gateway provides a WebSocket endpoint for en temps reel, bidirectional communication with session d'agents. Cela permet reponses en streaming, live execution d'outil updates, et interactive conversations.

### Connection

Connect vers le WebSocket endpoint at:

```
ws://127.0.0.1:3120/ws/sessions/:id
```

### Message Protocol

Messages are exchanged as JSON objects avec un `type` field:

#### Client to Server

- `message` -- send a user message
- `cancel` -- cancel the current agent operation
- `ping` -- keepalive ping

#### Server to Client

- `token` -- streaming response token
- `tool_call` -- agent is calling a tool
- `tool_result` -- execution d'outil completed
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

### Voir aussi Pages

- [Gateway Overview](/fr/prx/gateway/)
- [HTTP API](#http-api)

---

## Webhooks {#webhooks}

PRX prend en charge outbound webhooks to notify external services of agent events. Webhooks enable integrations with CI/CD systems, monitoring tools, and custom workflows.

### Apercu

When configured, PRX envoie HTTP POST requests to registered webhook URLs when specific events occur:

- **session.created** -- un nouveau session d'agent was started
- **session.completed** -- an session d'agent finished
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

Each webhook request includes an `X-PRX-Signature` header containing an HMAC-SHA256 signature of the payload en utilisant le configured secret.

### Voir aussi Pages

- [Gateway Overview](/fr/prx/gateway/)
- [HTTP API](#http-api)

---

## Middleware {#middleware}

The PRX gateway uses a composable middleware stack to handle cross-cutting concerns like authentication, rate limiting, CORS, and request logging.

### Middleware Stack

Requests pass via le middleware stack in order:

1. **Request logging** -- log incoming requests with timing
2. **CORS** -- handle cross-origin resource sharing headers
3. **Authentication** -- validate bearer tokens or API keys
4. **Rate limiting** -- enforce per-client request limits
5. **Request routing** -- dispatch vers le appropriate handler

### Authentication Middleware

```toml
[gateway.auth]
enabled = true
method = "bearer"  # "bearer" | "api_key" | "none"
token_secret = "your-secret-key"
```

### Limiteation de debit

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

All API requests sont journalises with method, path, status code, and response time. Log level peut etre configured:

```toml
[gateway.logging]
level = "info"  # "debug" | "info" | "warn" | "error"
format = "json"  # "json" | "pretty"
```

### Voir aussi Pages

- [Gateway Overview](/fr/prx/gateway/)
- [HTTP API](#http-api)
- [Security](/fr/prx/security/)
