---
title: Gateway
description: Ubersicht uber die PRX-Gateway-Schicht mit HTTP-API, WebSocket- und Webhook-Schnittstellen.
---
# Gateway

Das PRX-Gateway ist die netzwerkseitige Schicht, die Agenten-Fahigkeiten uber mehrere Protokolle bereitstellt. Es bietet HTTP-REST-APIs, WebSocket-Verbindungen fur Echtzeit-Streaming und Webhook-Endpunkte fur ereignisgesteuerte Integrationen.

## Ubersicht

Das Gateway lauft als Teil des PRX-Daemons und handhabt:

- **HTTP-API** -- RESTful-Endpunkte fur Sitzungsverwaltung, Werkzeugausfuhrung und Konfiguration
- **WebSocket** -- bidirektionales Streaming fur Echtzeit-Agenteninteraktionen
- **Webhooks** -- ausgehende Event-Benachrichtigungen fur Integrationen
- **Middleware** -- Authentifizierung, Ratenlimitierung, CORS und Anfragenprotokollierung

## Architektur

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

## Konfiguration

```toml
[gateway]
bind = "127.0.0.1:3120"
tls_cert = ""
tls_key = ""

[gateway.cors]
allowed_origins = ["*"]
allowed_methods = ["GET", "POST", "PUT", "DELETE"]
```

## Verwandte Seiten

- [HTTP-API](#http-api)
- [WebSocket](#websocket)
- [Webhooks](#webhooks)
- [Middleware](#middleware)

---

## HTTP-API {#http-api}

Das PRX-Gateway stellt eine RESTful-HTTP-API zur Verwaltung von Agenten-Sitzungen, zum Senden von Nachrichten und zum Abfragen des Systemstatus bereit.

### Basis-URL

Standardmassig ist die API unter `http://127.0.0.1:3120/api/v1` verfugbar.

### Endpunkte

#### Sitzungen

| Methode | Pfad | Beschreibung |
|---------|------|-------------|
| `POST` | `/sessions` | Eine neue Agenten-Sitzung erstellen |
| `GET` | `/sessions` | Aktive Sitzungen auflisten |
| `GET` | `/sessions/:id` | Sitzungsdetails abrufen |
| `DELETE` | `/sessions/:id` | Eine Sitzung beenden |

#### Nachrichten

| Methode | Pfad | Beschreibung |
|---------|------|-------------|
| `POST` | `/sessions/:id/messages` | Eine Nachricht an den Agenten senden |
| `GET` | `/sessions/:id/messages` | Nachrichtenverlauf abrufen |

#### System

| Methode | Pfad | Beschreibung |
|---------|------|-------------|
| `GET` | `/health` | Gesundheitsprufung |
| `GET` | `/info` | Systeminformationen |
| `GET` | `/metrics` | Prometheus-Metriken |

### Authentifizierung

API-Anfragen erfordern ein Bearer-Token:

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3120/api/v1/sessions
```

### Verwandte Seiten

- [Gateway-Ubersicht](/de/prx/gateway/)
- [WebSocket](#websocket)
- [Middleware](#middleware)

---

## WebSocket {#websocket}

Das PRX-Gateway bietet einen WebSocket-Endpunkt fur Echtzeit-bidirektionale Kommunikation mit Agenten-Sitzungen. Dies ermoglicht Streaming-Antworten, Live-Werkzeug-Ausfuhrungs-Updates und interaktive Gesprache.

### Verbindung

Verbinden Sie sich mit dem WebSocket-Endpunkt unter:

```
ws://127.0.0.1:3120/ws/sessions/:id
```

### Nachrichtenprotokoll

Nachrichten werden als JSON-Objekte mit einem `type`-Feld ausgetauscht:

#### Client an Server

- `message` -- eine Benutzernachricht senden
- `cancel` -- die aktuelle Agentenoperation abbrechen
- `ping` -- Keepalive-Ping

#### Server an Client

- `token` -- Streaming-Antwort-Token
- `tool_call` -- Agent ruft ein Werkzeug auf
- `tool_result` -- Werkzeugausfuhrung abgeschlossen
- `done` -- Agentenantwort vollstandig
- `error` -- Fehler aufgetreten
- `pong` -- Keepalive-Antwort

### Konfiguration

```toml
[gateway.websocket]
max_connections = 100
ping_interval_secs = 30
max_message_size_kb = 1024
```

### Verwandte Seiten

- [Gateway-Ubersicht](/de/prx/gateway/)
- [HTTP-API](#http-api)

---

## Webhooks {#webhooks}

PRX unterstutzt ausgehende Webhooks, um externe Dienste uber Agenten-Events zu benachrichtigen. Webhooks ermoglichen Integrationen mit CI/CD-Systemen, Uberwachungstools und benutzerdefinierten Workflows.

### Ubersicht

Wenn konfiguriert, sendet PRX HTTP-POST-Anfragen an registrierte Webhook-URLs, wenn bestimmte Events auftreten:

- **session.created** -- eine neue Agenten-Sitzung wurde gestartet
- **session.completed** -- eine Agenten-Sitzung wurde beendet
- **tool.executed** -- ein Werkzeug wurde aufgerufen und abgeschlossen
- **error.occurred** -- ein Fehler ist aufgetreten

### Konfiguration

```toml
[[gateway.webhooks]]
url = "https://example.com/webhook"
secret = "your-webhook-secret"
events = ["session.completed", "error.occurred"]
timeout_secs = 10
max_retries = 3
```

### Payload-Format

Webhook-Payloads sind JSON-Objekte mit Standardfeldern:

```json
{
  "event": "session.completed",
  "timestamp": "2026-03-21T10:00:00Z",
  "data": { }
}
```

### Signaturverifizierung

Jede Webhook-Anfrage enthalt einen `X-PRX-Signature`-Header mit einer HMAC-SHA256-Signatur des Payloads unter Verwendung des konfigurierten Geheimnisses.

### Verwandte Seiten

- [Gateway-Ubersicht](/de/prx/gateway/)
- [HTTP-API](#http-api)

---

## Middleware {#middleware}

Das PRX-Gateway verwendet einen komponierbaren Middleware-Stack zur Handhabung von Querschnittsbelangen wie Authentifizierung, Ratenlimitierung, CORS und Anfragenprotokollierung.

### Middleware-Stack

Anfragen durchlaufen den Middleware-Stack in dieser Reihenfolge:

1. **Anfragenprotokollierung** -- eingehende Anfragen mit Zeiterfassung protokollieren
2. **CORS** -- Cross-Origin Resource Sharing-Header handhaben
3. **Authentifizierung** -- Bearer-Tokens oder API-Schlussel validieren
4. **Ratenlimitierung** -- Pro-Client-Anfragelimits erzwingen
5. **Anfrage-Routing** -- an den entsprechenden Handler weiterleiten

### Authentifizierungs-Middleware

```toml
[gateway.auth]
enabled = true
method = "bearer"  # "bearer" | "api_key" | "none"
token_secret = "your-secret-key"
```

### Ratenlimitierung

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

### Anfragenprotokollierung

Alle API-Anfragen werden mit Methode, Pfad, Statuscode und Antwortzeit protokolliert. Die Protokollebene kann konfiguriert werden:

```toml
[gateway.logging]
level = "info"  # "debug" | "info" | "warn" | "error"
format = "json"  # "json" | "pretty"
```

### Verwandte Seiten

- [Gateway-Ubersicht](/de/prx/gateway/)
- [HTTP-API](#http-api)
- [Sicherheit](/de/prx/security/)
