---
title: Gateway
description: Vision general de la capa de gateway de PRX que proporciona API HTTP, WebSocket e interfaces de webhooks.
---
# Gateway

El gateway de PRX es la capa orientada a la red que expone las capacidades del agente a traves de multiples protocolos. Proporciona APIs REST HTTP, conexiones WebSocket para streaming en tiempo real y endpoints de webhooks para integraciones basadas en eventos.

## Vision general

El gateway se ejecuta como parte del daemon de PRX y maneja:

- **API HTTP** -- endpoints RESTful para gestion de sesiones, ejecucion de herramientas y configuracion
- **WebSocket** -- streaming bidireccional para interacciones en tiempo real con el agente
- **Webhooks** -- notificaciones de eventos salientes para integraciones
- **Middleware** -- autenticacion, limitacion de velocidad, CORS y registro de solicitudes

## Arquitectura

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

## Configuracion

```toml
[gateway]
bind = "127.0.0.1:3120"
tls_cert = ""
tls_key = ""

[gateway.cors]
allowed_origins = ["*"]
allowed_methods = ["GET", "POST", "PUT", "DELETE"]
```

## Paginas relacionadas

- [API HTTP](#http-api)
- [WebSocket](#websocket)
- [Webhooks](#webhooks)
- [Middleware](#middleware)

---

## API HTTP {#http-api}

El gateway de PRX expone una API HTTP RESTful para gestionar sesiones del agente, enviar mensajes y consultar el estado del sistema.

### URL base

Por defecto, la API esta disponible en `http://127.0.0.1:3120/api/v1`.

### Endpoints

#### Sesiones

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| `POST` | `/sessions` | Crear una nueva sesion de agente |
| `GET` | `/sessions` | Listar sesiones activas |
| `GET` | `/sessions/:id` | Obtener detalles de una sesion |
| `DELETE` | `/sessions/:id` | Terminar una sesion |

#### Mensajes

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| `POST` | `/sessions/:id/messages` | Enviar un mensaje al agente |
| `GET` | `/sessions/:id/messages` | Obtener historial de mensajes |

#### Sistema

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| `GET` | `/health` | Verificacion de salud |
| `GET` | `/info` | Informacion del sistema |
| `GET` | `/metrics` | Metricas de Prometheus |

### Autenticacion

Las solicitudes a la API requieren un token bearer:

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3120/api/v1/sessions
```

### Paginas relacionadas

- [Vision general del gateway](/es/prx/gateway/)
- [WebSocket](#websocket)
- [Middleware](#middleware)

---

## WebSocket {#websocket}

El gateway de PRX proporciona un endpoint WebSocket para comunicacion bidireccional en tiempo real con sesiones del agente. Esto permite respuestas en streaming, actualizaciones en vivo de ejecucion de herramientas y conversaciones interactivas.

### Conexion

Conecta al endpoint WebSocket en:

```
ws://127.0.0.1:3120/ws/sessions/:id
```

### Protocolo de mensajes

Los mensajes se intercambian como objetos JSON con un campo `type`:

#### Cliente a servidor

- `message` -- enviar un mensaje de usuario
- `cancel` -- cancelar la operacion actual del agente
- `ping` -- ping de mantenimiento de conexion

#### Servidor a cliente

- `token` -- token de respuesta en streaming
- `tool_call` -- el agente esta llamando a una herramienta
- `tool_result` -- la ejecucion de la herramienta se completo
- `done` -- respuesta del agente completada
- `error` -- ocurrio un error
- `pong` -- respuesta de mantenimiento de conexion

### Configuracion

```toml
[gateway.websocket]
max_connections = 100
ping_interval_secs = 30
max_message_size_kb = 1024
```

### Paginas relacionadas

- [Vision general del gateway](/es/prx/gateway/)
- [API HTTP](#http-api)

---

## Webhooks {#webhooks}

PRX soporta webhooks salientes para notificar a servicios externos de eventos del agente. Los webhooks permiten integraciones con sistemas CI/CD, herramientas de monitoreo y flujos de trabajo personalizados.

### Vision general

Cuando estan configurados, PRX envia solicitudes HTTP POST a las URLs de webhook registradas cuando ocurren eventos especificos:

- **session.created** -- se inicio una nueva sesion de agente
- **session.completed** -- una sesion de agente finalizo
- **tool.executed** -- se llamo y completo una herramienta
- **error.occurred** -- se encontro un error

### Configuracion

```toml
[[gateway.webhooks]]
url = "https://example.com/webhook"
secret = "your-webhook-secret"
events = ["session.completed", "error.occurred"]
timeout_secs = 10
max_retries = 3
```

### Formato de payload

Los payloads de webhook son objetos JSON con campos estandar:

```json
{
  "event": "session.completed",
  "timestamp": "2026-03-21T10:00:00Z",
  "data": { }
}
```

### Verificacion de firma

Cada solicitud de webhook incluye una cabecera `X-PRX-Signature` que contiene una firma HMAC-SHA256 del payload usando el secreto configurado.

### Paginas relacionadas

- [Vision general del gateway](/es/prx/gateway/)
- [API HTTP](#http-api)

---

## Middleware {#middleware}

El gateway de PRX usa una pila de middleware componible para manejar preocupaciones transversales como autenticacion, limitacion de velocidad, CORS y registro de solicitudes.

### Pila de middleware

Las solicitudes pasan a traves de la pila de middleware en orden:

1. **Registro de solicitudes** -- registrar solicitudes entrantes con temporizacion
2. **CORS** -- manejar cabeceras de intercambio de recursos entre origenes
3. **Autenticacion** -- validar tokens bearer o claves API
4. **Limitacion de velocidad** -- aplicar limites de solicitudes por cliente
5. **Enrutamiento de solicitudes** -- despachar al manejador apropiado

### Middleware de autenticacion

```toml
[gateway.auth]
enabled = true
method = "bearer"  # "bearer" | "api_key" | "none"
token_secret = "your-secret-key"
```

### Limitacion de velocidad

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

### Registro de solicitudes

Todas las solicitudes a la API se registran con metodo, ruta, codigo de estado y tiempo de respuesta. El nivel de log es configurable:

```toml
[gateway.logging]
level = "info"  # "debug" | "info" | "warn" | "error"
format = "json"  # "json" | "pretty"
```

### Paginas relacionadas

- [Vision general del gateway](/es/prx/gateway/)
- [API HTTP](#http-api)
- [Seguridad](/es/prx/security/)
