# Referencia de Configuración

Sylvode Webhook usa un único archivo de configuración TOML. Por defecto lee `config.toml` en el directorio de trabajo actual; pasa otra ruta como único argumento de línea de comandos. El archivo se lee una sola vez al arrancar, así que reinicia el servicio después de modificarlo.

## Esquema Completo

```toml
# ─── Server ───────────────────────────────────────────────
[server]
listen = "0.0.0.0:9090"               # Required. Bind address and port

# ─── Security (section required) ──────────────────────────
[security]
webhook_secrets = ["secret1", "secret2"]  # HMAC-SHA256 secrets, tried in order (default: [])
allow_unsigned = false                     # Skip signature verification (default: false)

# ─── Feature Flags ────────────────────────────────────────
[features]
tunnel_enabled = false                 # Enable the WSS tunnel subsystem (default: false)
cli_enabled = false                    # Enable the cli agent type (default: false)
callback_enabled = false               # Enable cli callbacks (default: false)

# ─── Runtime Tuning ───────────────────────────────────────
[runtime]
cli_max_concurrency = 1                # Max concurrent cli tasks from the tunnel (default: 1)
http_timeout_secs = 15                 # Outbound HTTP timeout (default: 15)
tunnel_reconnect_backoff_max_secs = 60 # Max tunnel reconnect backoff (default: 60)

# ─── WSS Tunnel (optional) ────────────────────────────────
[tunnel]
enabled = false                        # Enable this tunnel instance (default: false)
url = "wss://control.example.com/ws"   # ws:// or wss:// URL
agent_id = "my-agent"                  # Required when enabled; no default
auth_token = "bearer-token"            # Required when enabled; sent as Authorization: Bearer
reconnect_secs = 3                     # Base reconnect interval (default: 3, at least 1 is used)
heartbeat_secs = 20                    # Heartbeat interval (default: 20, at least 3 is used)
hmac_secret = "envelope-signing-key"   # Optional envelope HMAC secret
require_inbound_sig = false            # Reject inbound envelopes without sig (default: false)

# ─── Agents ───────────────────────────────────────────────

# --- OpenClaw Agent ---
[[agents]]
id = "notify-signal"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "signal"
target = "+1234567890"

# --- Sylvode Agent (HTTP API mode) ---
[[agents]]
id = "sylvode-signal"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"
account = "+1234567890"
target = "+0987654321"

# --- Sylvode Agent (CLI mode) ---
[[agents]]
id = "sylvode-cli"
name = "Sylvode CLI"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
command = "/usr/local/bin/sylvode-send"  # A single executable, see the Executor Reference
channel = "signal"
target = "+0987654321"

# --- Webhook Agent ---
[[agents]]
id = "forward-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-hmac-secret"        # Optional: sign outbound requests

# Optional route constraints for this agent; empty or omitted lists mean "no constraint"
[agents.route]
bot_agent_types = ["webhook"]
events = ["issue.assigned", "comment.created"]

# --- Custom Agent ---
[[agents]]
id = "custom-script"
name = "Custom Script"
agent_type = "custom"
message_template = "{event}|{key}|{title}"

[agents.custom]
command = "/usr/local/bin/handle-event.sh"
args = ["--format", "text"]            # The rendered message is appended as the last argument

# --- CLI Agent ---
[[agents]]
id = "ai-coder"
name = "AI Coder"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 900
max_output_chars = 12000
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
update_state_on_start = "in_progress"
update_state_on_success = "done"
update_state_on_fail = "todo"
callback = "mcp"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"
skip_callback_state = false               # Set true when the AI manages state via MCP
# mcp_instructions = "..."               # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# [agents.cli.env_vars]                   # Extra environment variables for the executor
# HTTPS_PROXY = "http://proxy.internal:3128"
```

## Referencia de Secciones

### `[server]`

| Campo | Tipo | Obligatorio | Por defecto | Descripción |
|-------|------|-------------|-------------|-------------|
| `listen` | String | Sí | -- | Dirección de escucha TCP en formato `host:port` |

### `[security]`

La sección en sí es obligatoria, aunque ambos campos conserven sus valores por defecto.

| Campo | Tipo | Obligatorio | Por defecto | Descripción |
|-------|------|-------------|-------------|-------------|
| `webhook_secrets` | Array de strings | No | `[]` | Secretos HMAC-SHA256 válidos para verificar las peticiones entrantes. Se prueban en orden hasta que uno coincide, así que se pueden configurar varios durante una rotación de claves. |
| `allow_unsigned` | Boolean | No | `false` | Cuando es `true`, las cabeceras de firma no se leen en absoluto y se acepta cualquier petición. **Solo para desarrollo.** |

**Verificación de firma.** La firma es un HMAC-SHA256 del cuerpo bruto de la petición, enviado como `sha256=<hex>` (el prefijo `sha256=` es opcional). Se acepta en cualquiera de estas cabeceras:

| Cabecera | Estado |
|----------|--------|
| `X-Sylvode-Signature` | Canónica |
| `X-Webhook-Signature` | Canónica; la cabecera que envía la API de Sylvode |
| `X-OpenPR-Signature` | Heredada; se acepta con un aviso de obsolescencia en stderr y no se eliminará antes de v2.0 |

No hay precedencia entre ellas: se leen todas las cabeceras de firma presentes, y todos los valores deben ser idénticos una vez eliminado el prefijo `sha256=`. Si difieren (o una cabecera se repite con valores distintos), o un valor no es ASCII visible, la petición se rechaza con `401` aunque uno de los valores sea válido. Una petición sin ninguna cabecera de firma se rechaza con `401` salvo que `allow_unsigned = true`.

### `[features]`

Todos los feature flags valen `false` por defecto, de modo que las rutas más arriesgadas deben activarse explícitamente.

| Campo | Tipo | Por defecto | Descripción |
|-------|------|-------------|-------------|
| `tunnel_enabled` | Boolean | `false` | Activa el subsistema de túnel WSS (también necesita `[tunnel] enabled = true`) |
| `cli_enabled` | Boolean | `false` | Activa el tipo de agente `cli`; si no, devuelve `cli disabled by feature flag or safe mode` |
| `callback_enabled` | Boolean | `false` | Activa los callbacks de inicio y de resultado de los agentes `cli` |

Los demás tipos de agente (`openclaw`, `sylvode`, `webhook`, `custom`) no dependen de ningún flag.

### `[runtime]`

| Campo | Tipo | Por defecto | Descripción |
|-------|------|-------------|-------------|
| `cli_max_concurrency` | Integer | `1` | Número máximo de tareas `cli` que el túnel ejecuta a la vez (se usa como mínimo 1). Las tareas que llegan por `POST /webhook` no están limitadas por él. |
| `http_timeout_secs` | Integer | `15` | Timeout de las peticiones HTTP salientes (reenvío de webhooks, API de Signal, callbacks). Los subprocesos de los agentes `openclaw`, `sylvode` y `custom` expiran tras este valor o 60 segundos, lo que sea mayor. |
| `tunnel_reconnect_backoff_max_secs` | Integer | `60` | Límite superior del backoff de reconexión del túnel (nunca inferior a `reconnect_secs`) |

### `[tunnel]`

Consulta [Túnel WSS](../tunnel/index.md) para la documentación detallada.

### `[[agents]]`

Consulta [Tipos de Agente](../agents/index.md) y [Referencia de Executors](../agents/executors.md) para la documentación detallada.

## Variables de Entorno

| Variable | Descripción |
|----------|-------------|
| `SYLVODE_WEBHOOK_SAFE_MODE` | `1`, `true`, `yes` u `on` (sin distinguir mayúsculas) desactiva a la fuerza las rutas de túnel, CLI y callbacks, sea cual sea la configuración. Cualquier otro valor deja el modo seguro desactivado. |
| `OPENPR_WEBHOOK_SAFE_MODE` | Nombre heredado de `SYLVODE_WEBHOOK_SAFE_MODE`; todavía se lee, con un aviso de obsolescencia en stderr. Si ambas están definidas y no coinciden, el servicio se niega a arrancar. |
| `RUST_LOG` | Filtro de logs. El target de este servicio es `sylvode_webhook`; el valor por defecto es `sylvode_webhook=info`. Ejemplos: `sylvode_webhook=debug`, `sylvode_webhook=trace`. Las directivas para el target heredado `openpr_webhook` se reescriben a `sylvode_webhook` con un aviso de obsolescencia. |

Los logs van a stdout; los avisos de obsolescencia van a stderr, como máximo una vez por proceso cada uno.

### Variables de Entorno por Agente

Los agentes CLI pueden pasar variables de entorno adicionales a su subproceso de executor mediante `[agents.cli.env_vars]`, por ejemplo un proxy:

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```

El servidor MCP de Sylvode no lee variables de entorno; su URL de API, su token de bot y su espacio de trabajo provienen de su propio archivo de configuración. Consulta [Configuración de MCP](../agents/executors.md#mcp-closed-loop-automation). Ten en cuenta que una tabla `env_vars` no vacía también activa las instrucciones MCP por defecto en el prompt.

## Modo Seguro

Definir `SYLVODE_WEBHOOK_SAFE_MODE=1` desactiva:

- La ejecución de agentes CLI (`cli_enabled` se trata como `false`)
- El envío de callbacks (`callback_enabled` se trata como `false`)
- El túnel WSS (`tunnel_enabled` se trata como `false`)

Los demás tipos de agente (`openclaw`, `sylvode`, `webhook`, `custom`) siguen funcionando. Así se restringe el servicio a un comportamiento solo de webhook sin editar el archivo de configuración.

```bash
SYLVODE_WEBHOOK_SAFE_MODE=1 ./sylvode-webhook config.toml
```

Si ambas variables están definidas con significados distintos, el arranque falla con:

```
ERROR sylvode_webhook::app: SYLVODE_WEBHOOK_SAFE_MODE="1" and the legacy OPENPR_WEBHOOK_SAFE_MODE="0" disagree; set only SYLVODE_WEBHOOK_SAFE_MODE
```

## Configuración Mínima

La configuración válida más pequeña:

```toml
[server]
listen = "127.0.0.1:9090"

[security]
allow_unsigned = true
```

Esto arranca el servicio sin agentes y sin verificación de firma, de modo que a cada tarea de bot se responde con `no_agent`. Solo es útil para desarrollo.

## Lista de Comprobación para Producción

- [ ] Define al menos una entrada en `webhook_secrets`
- [ ] Mantén `allow_unsigned = false`
- [ ] Configura al menos un agente y define `message_template` / `prompt_template` explícitamente
- [ ] Si usas agentes CLI: define `cli_enabled = true` y revisa la lista blanca de executors
- [ ] Si usas el túnel: usa `wss://` (no `ws://`) y define `hmac_secret`
- [ ] Mantén `RUST_LOG=sylvode_webhook=info` (`debug`/`trace` son muy verbosos)
- [ ] Plantéate arrancar con `SYLVODE_WEBHOOK_SAFE_MODE=1` para verificar primero las rutas que no son CLI
