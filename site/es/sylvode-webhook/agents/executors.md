# Referencia de Executors

Esta página documenta en detalle los 5 tipos de executor, con sus campos de configuración, su comportamiento y ejemplos.

Ningún executor pasa por un shell: cada comando se inicia directamente con sus argumentos, así que `command` debe nombrar un único ejecutable (una ruta o un nombre que se encuentre en el `PATH` del servicio) y no puede llevar argumentos adicionales ni sintaxis de shell.

## openclaw

Envía notificaciones a través de plataformas de mensajería (por ejemplo Signal o Telegram) mediante la CLI de OpenClaw.

**Cómo funciona:** Ejecuta `{command} --channel {channel} --target {target} --message {message}`, donde `{message}` es la [`message_template`](index.md#message-templates) renderizada. El subproceso expira tras `runtime.http_timeout_secs` o 60 segundos, lo que sea mayor.

**Configuración:**

```toml
[[agents]]
id = "my-openclaw"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {key}: {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"   # The OpenClaw executable
channel = "signal"                     # Passed as --channel
target = "+1234567890"                 # Passed as --target
```

**Campos:**

| Campo | Obligatorio | Descripción |
|-------|-------------|-------------|
| `command` | Sí | El ejecutable de OpenClaw |
| `channel` | Sí | Valor de `--channel`, que se pasa sin cambios |
| `target` | Sí | Valor de `--target` (número de teléfono, ID de grupo, etc.) |

**Resultado:** `ok: <stdout>` con código de salida 0, `error: <stderr>` con un código de salida distinto de cero, y `exec_error: <reason>` cuando el proceso no pudo iniciarse o expiró.

---

## sylvode

Envía mensajes a través de la infraestructura de mensajería de Sylvode. Admite dos modos: API HTTP (daemon de Signal) o comando CLI. Cuando `signal_api` está definido se usa ese modo y `command` se ignora.

**Modo 1: API de Signal**

Envía un POST JSON a la API HTTP de un daemon de Signal:

```toml
[[agents]]
id = "my-sylvode"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"  # Signal daemon HTTP API base URL
account = "+1234567890"                 # Sender account, part of the URL path
target = "+0987654321"                  # Recipient phone number or UUID
```

La petición HTTP enviada a la API de Signal (timeout `runtime.http_timeout_secs`):

```
POST {signal_api}/api/v1/send/{account}
Content-Type: application/json

{
  "recipients": ["{target}"],
  "message": "..."
}
```

Se elimina la `/` final de `signal_api`; si falta `account`, ese segmento de la ruta queda vacío.

**Modo 2: Comando CLI**

Se usa cuando `signal_api` no está definido. Ejecuta `{command} --channel {channel} --target {target} --message {message}`, con la misma regla de timeout que `openclaw`:

```toml
[agents.sylvode]
command = "/usr/local/bin/sylvode-send"
channel = "signal"
target = "+0987654321"
```

**Campos:**

| Campo | Obligatorio | Descripción |
|-------|-------------|-------------|
| `signal_api` | No | URL base de la API HTTP del daemon de Signal |
| `account` | No | Cuenta remitente (se usa con `signal_api`) |
| `target` | Sí | Número de teléfono o UUID del destinatario |
| `channel` | No | Valor de `--channel` en modo CLI (por defecto: `signal`) |
| `command` | No | Ejecutable que se usa cuando `signal_api` no está definido |

Si no se define ni `signal_api` ni `command`, el resultado del despacho es `sylvode config needs either signal_api or command`.

**Resultado:** `ok` si tiene éxito; `error: <status> <body>` para una respuesta de la API que no sea 2xx, `error: <reason>` para una petición fallida o un código de salida distinto de cero; `exec_error: <reason>` cuando el comando no pudo iniciarse o expiró.

---

## webhook

Reenvía el payload del webhook a un endpoint HTTP. Es útil para encadenar con otro receptor de webhooks o con una API personalizada.

**Cómo funciona:** Envía un `POST` JSON a la URL configurada con el payload parseado como cuerpo (timeout `runtime.http_timeout_secs`). El cuerpo se vuelve a serializar, de modo que lleva el mismo JSON pero no necesariamente los mismos bytes que la entrega recibida (las claves de los objetos salen en orden alfabético). `message_template` no se usa. Las peticiones no se reintentan.

```toml
[[agents]]
id = "hook-forward"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-signing-secret"  # Optional: sign outbound requests
```

**Campos:**

| Campo | Obligatorio | Descripción |
|-------|-------------|-------------|
| `url` | Sí | URL de destino |
| `secret` | No | Secreto HMAC-SHA256 para la firma saliente |

Cuando `secret` está definido, la petición lleva `X-Webhook-Signature: sha256=<hex>`, un HMAC-SHA256 calculado sobre el cuerpo exacto que se envía, para que el receptor pueda verificarlo.

**Resultado:** `webhook: <status>` con el estado HTTP del destino, por ejemplo `webhook: 200 OK` (cualquier estado, incluidos `4xx` y `5xx`, se informa así), o `webhook_error: <reason>` cuando no se pudo enviar la petición.

---

## custom

Ejecuta un comando con el mensaje renderizado como último argumento. Es útil para integraciones personalizadas, registro o para lanzar scripts externos.

**Cómo funciona:** Ejecuta `{command} {args...} {message}`, donde `{message}` es la [`message_template`](index.md#message-templates) renderizada, que se pasa como un único argumento sin ningún entrecomillado ni escape de shell. Las entradas de `args` se pasan literalmente; los marcadores que contengan no se sustituyen. La regla de timeout es la misma que para `openclaw`.

```toml
[[agents]]
id = "custom-logger"
name = "Log to File"
agent_type = "custom"
message_template = "{event} | {key} | {title}"

[agents.custom]
command = "/usr/local/bin/log-event.sh"
args = ["--format", "text"]  # Optional arguments placed before the message
```

**Campos:**

| Campo | Obligatorio | Descripción |
|-------|-------------|-------------|
| `command` | Sí | El ejecutable que se ejecuta |
| `args` | No | Argumentos colocados antes del mensaje |

**Resultado:** la stdout del comando, sea cual sea su código de salida; `custom_error: <reason>` cuando no pudo iniciarse o expiró.

**Nota de seguridad:** El comando se ejecuta con los privilegios del servicio y recibe como argumento texto tomado del payload. Asegúrate de que el ejecutable sea de confianza y trate esa entrada de forma segura.

---

## cli {#cli}

Ejecuta un agente de programación con IA sobre la incidencia. Es el tipo de executor más potente, diseñado para cambios de código automatizados y resolución de incidencias.

**Requiere:** `features.cli_enabled = true`. Queda bloqueado cuando `SYLVODE_WEBHOOK_SAFE_MODE` está activo; en ese caso el resultado es `cli disabled by feature flag or safe mode`.

**Executors admitidos (lista blanca):**

| Executor | Binario | Comando |
|----------|---------|---------|
| `codex` | `codex` | `codex exec --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check <prompt>` |
| `claude-code` | `claude` | `claude -p <prompt> --permission-mode bypassPermissions [--mcp-config <mcp_config_path>]` |
| `opencode` | `opencode` | `opencode run <prompt>` |

Cualquier otro executor se rechaza con `executor not allowed: <name>`. El prompt se pasa como un único argumento. El proceso se ejecuta con stdin cerrado, en `workdir` (o en el directorio de trabajo del servicio), con `env_vars` añadidas y con `CLAUDECODE` / `CLAUDE_CODE_ENTRYPOINT` eliminadas de su entorno. Estos comandos omiten las solicitudes de aprobación y los sandboxes propios de los agentes, así que ejecuta el servicio con una cuenta a la que se le permita modificar `workdir`.

**Ejecución:** Para una entrega a `POST /webhook`, el agente se inicia en segundo plano y la respuesta HTTP vuelve de inmediato con un resultado como:

```
cli agent spawned in background run_id=run-1791211547677 issue_id=42 executor=codex
```

La ejecución termina como `success` (código de salida 0), `failed` (código de salida distinto de cero, o el proceso no pudo iniciarse) o `timeout` (sigue en ejecución tras `timeout_secs`; el proceso se mata). El resultado se registra como `CLI agent completed` o `CLI agent failed` y, si está habilitado, se informa a través del callback. `runtime.cli_max_concurrency` solo limita las tareas que llegan por el [túnel](../tunnel/index.md).

**Configuración:**

```toml
[features]
cli_enabled = true
callback_enabled = true  # Required for callbacks and state transitions

[[agents]]
id = "my-coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"               # One of: codex, claude-code, opencode
workdir = "/opt/projects/backend"      # Working directory for the CLI tool
timeout_secs = 900                     # Timeout in seconds (default: 900)
max_output_chars = 12000               # Characters kept from the end of stdout/stderr (default: 12000)
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"

# State transitions (requires callback_enabled and callback_url)
update_state_on_start = "in_progress"  # Set issue state when the task starts
update_state_on_success = "done"       # Set issue state on success (see the lifecycle below)
update_state_on_fail = "todo"          # Set issue state on failure or timeout

# Callback configuration
callback = "mcp"                       # Callback mode: "mcp" (default) or "api"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"             # Sent as Authorization: Bearer <token>

# MCP closed loop
skip_callback_state = false            # true: callbacks never set the issue state
# mcp_instructions = "..."            # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# Extra environment variables for the executor subprocess
# [agents.cli.env_vars]
# HTTPS_PROXY = "http://proxy.internal:3128"
```

**Campos:**

| Campo | Obligatorio | Por defecto | Descripción |
|-------|-------------|-------------|-------------|
| `executor` | Sí | -- | `codex`, `claude-code` o `opencode` |
| `workdir` | No | directorio de trabajo del servicio | Directorio de trabajo del proceso |
| `timeout_secs` | No | `900` | Timeout del proceso en segundos |
| `max_output_chars` | No | `12000` | Caracteres que se conservan del final de stdout y de stderr |
| `prompt_template` | No | ver más abajo | Prompt que se pasa a la herramienta CLI |
| `update_state_on_start` | No | -- | Estado de la incidencia enviado con el callback de inicio |
| `update_state_on_success` | No | -- | Estado de la incidencia enviado con un callback de éxito |
| `update_state_on_fail` | No | -- | Estado de la incidencia enviado con un callback de fallo o timeout |
| `callback` | No | `mcp` | Modo de callback (`mcp` o `api`) |
| `callback_url` | No | -- | URL del callback; sin ella no se envía ningún callback |
| `callback_token` | No | -- | Token Bearer para el callback |
| `skip_callback_state` | No | `false` | No enviar nunca un estado con los callbacks (la IA gestiona el estado vía MCP) |
| `mcp_instructions` | No | integradas | Instrucciones MCP añadidas al prompt |
| `mcp_config_path` | No | -- | Archivo de configuración MCP que se pasa a `claude-code` mediante `--mcp-config` |
| `env_vars` | No | `{}` | Variables de entorno adicionales para el subproceso del executor |

**Marcadores de la plantilla de prompt:**

| Marcador | Origen | Si falta |
|----------|--------|----------|
| `{issue_id}` | `data.issue.id`, después `payload.issue_id`, `issue_id`, o `reference_id` cuando `reference_type` es `work_item` | `unknown` |
| `{title}` | `data.issue.title`, después `payload.issue_title`, `issue_title`, `title` | `untitled` |
| `{reason}` | `bot_context.trigger_reason`, después `trigger_kind`, `payload.trigger`, `task_type` | `unknown` |
| `{event}` | `event`, después las demás fuentes de evento enumeradas en [Plantillas de Mensaje](index.md#message-templates) | `unknown` |
| `{project_id}` | fuentes de `project_id`, después `project.id` | `<project_id>` |
| `{form_id}`, `{form_key}`, `{record_id}` | campos de formulario del payload | `<form_id>`, `<form_key>`, `<record_id>` |

Otros marcadores de mensaje como `{key}` o `{actor}` no se sustituyen en los prompts. **Define siempre `prompt_template`:** si se omite, el valor por defecto integrado en la versión actual es el texto literal `Fix issue ISSUE_ID: TITLE` / `Context: REASON`, cuyos marcadores no se sustituyen.

**Callbacks:**

Solo se envía un callback cuando `features.callback_enabled = true` y `callback_url` está definido; de lo contrario se omite en silencio. Un callback fallido se registra (`start callback failed: ...` o `final callback failed: ...`) y no afecta a la ejecución. Las peticiones usan `runtime.http_timeout_secs`.

Cuando `callback = "mcp"`, cada callback consiste en una o más peticiones JSON-RPC 2.0 `tools/call` enviadas a `callback_url` con `Authorization: Bearer <callback_token>`:

- **Inicio:** `work_items.update` con `work_item_id` y `state` (solo cuando hay un estado de inicio definido)
- **Resultado:** `comments.create` con `work_item_id` y un informe de ejecución como `content`, y después `work_items.update` cuando corresponde un estado

Un callback de inicio capturado de una ejecución real:

```json
{"id":1,"jsonrpc":"2.0","method":"tools/call","params":{"arguments":{"state":"in_progress","work_item_id":"42"},"name":"work_items.update"}}
```

El contenido del comentario tiene este aspecto:

```
**Agent Execution Report**
- Executor: codex
- Status: failed
- Duration: 1ms
- Exit code: 1

**Output:**
<stdout tail>

**Stderr:**
<stderr tail>
```

Una respuesta que no sea 2xx, un `error` de JSON-RPC o un resultado de herramienta con `isError: true` cuenta como callback fallido (se leen tanto los cuerpos de respuesta JSON como los `data:` de SSE).

Cuando `callback = "api"`, el servicio envía un objeto JSON a `callback_url` con `Authorization: Bearer <callback_token>` y las cabeceras `X-Sylvode-MCP-Surface: cli` y `X-OpenPR-MCP-Surface: cli` (la cabecera heredada, que se envía con el mismo valor durante toda la serie 1.x). Un callback de resultado real:

```json
{"issue_id":"42","run_id":"run-1791211547677","executor":"codex","status":"failed","summary":"cli execution failed","exit_code":1,"duration_ms":2,"stdout_tail":"fake codex stdout\n","stderr_tail":"fake codex stderr\n","state":"todo"}
```

Un callback de inicio tiene `"status":"started"`, `"summary":"task started"`, `exit_code` `null` y colas vacías. Un cuerpo de respuesta de la forma `{"code": <non-zero>, "message": ...}` cuenta como callback fallido.

**Ciclo de vida de las transiciones de estado:**

Para una tarea que llega a través de `POST /webhook`:

```
Event received
    |
    v
[update_state_on_start] --> start callback, issue state = "in_progress"
    |
    v
CLI tool runs in the background (up to timeout_secs)
    |
    +-- success --> no callback
    |
    +-- failure --> [update_state_on_fail] --> result callback, issue state = "todo"
    |
    +-- timeout --> [update_state_on_fail] --> result callback, issue state = "todo"
```

En esta vía, una ejecución correcta no envía ningún callback, por lo que `update_state_on_success` no se aplica; se espera que el propio agente informe del éxito, por ejemplo a través de MCP. Para una tarea que llega por el [túnel](../tunnel/index.md), se envía un callback de resultado en todos los casos, con `update_state_on_success` en caso de éxito.

Cuando `skip_callback_state = true`, ningún callback lleva estado: el callback de inicio no se envía, una ejecución por la vía del webhook no envía ningún callback de resultado, y una ejecución por el túnel sigue enviando su callback de resultado, pero sin estado.

---

### Automatización en Bucle Cerrado con MCP {#mcp-closed-loop-automation}

Cuando el agente de IA tiene disponibles las herramientas MCP de Sylvode, puede leer el contexto completo de la incidencia, corregir el problema y escribir él mismo los resultados, formando un bucle cerrado.

**Cómo funciona:**

1. sylvode-webhook recibe un evento de webhook de tarea de bot
2. Construye el prompt a partir de `prompt_template` y le añade las instrucciones MCP (por defecto o personalizadas)
3. El executor CLI se ejecuta con su propia configuración de cliente MCP (para `claude-code`, opcionalmente `mcp_config_path`)
4. El agente de IA usa las herramientas MCP para leer los detalles de la incidencia, modificar el código, publicar comentarios y actualizar el estado
5. Con `skip_callback_state = true`, los callbacks nunca establecen el estado de la incidencia, así que no compiten con el agente

**Cuándo se añaden las instrucciones:** cuando se configura `mcp_instructions`, `mcp_config_path` o un `env_vars` no vacío. Las instrucciones por defecto son:

```
## MCP Integration

You have Sylvode MCP tools available. Use them to get full issue context before working:

1. Call `work_items.get` with work_item_id="{issue_id}" to read full issue details (title, description, state, priority, assignee)
2. Call `comments.list` with work_item_id="{issue_id}" to read all comments and discussion
3. Call `work_items.list_labels` with work_item_id="{issue_id}" to read labels

After completing your work:

4. Call `comments.create` with work_item_id="{issue_id}" to post a summary of what you did
5. Call `work_items.update` with work_item_id="{issue_id}" and state="done" if the fix is complete
```

Para un evento de formulario (un payload con una clave o un id de formulario, o un evento que empieza por `form.` o `print_job.`), se usa en su lugar un valor por defecto orientado a formularios que utiliza `forms.get`, `form_records.get` y `events.tail`, y se añade una sección "Universal Form Context". Cuando el payload tiene un id de proyecto (una entrega de Sylvode siempre lleva `project.id`), se añade una sección "Project MCP Context" que pide al agente que llame primero a `context.get_project`.

Puedes sustituir el valor por defecto con `mcp_instructions`; en él se sustituyen `{issue_id}`, `{project_id}`, `{form_id}`, `{form_key}`, `{record_id}` y `{event}`.

**Configuración de MCP:**

El servidor MCP de Sylvode lee su URL de API, su token de bot y su espacio de trabajo de la sección `[mcp]` de su propio archivo de configuración (`api_url`, `bot_token`, `workspace_id`, `transport`, `bind_addr`), no de variables de entorno. Apunta el cliente MCP del agente hacia él con una ruta absoluta; consulta `config/sylvode.example.toml` en el [repositorio de Sylvode](https://github.com/sylvode/sylvode).

Para **Codex**, añade a `~/.codex/config.toml`:

```toml
[mcp_servers.sylvode]
type = "stdio"
command = "/path/to/mcp-server"
args = ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
```

Para **Claude Code**, añade a `~/.claude.json`:

```json
"sylvode": {
  "type": "stdio",
  "command": "/path/to/mcp-server",
  "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
}
```

**Ruta de configuración MCP** (`mcp_config_path`):

Para el executor `claude-code`, se puede indicar por agente una configuración MCP no global:

```toml
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
```

Esto añade `--mcp-config /etc/sylvode-webhook/mcp-config.json` al comando `claude`. Para `codex` y `opencode` solo activa las instrucciones MCP.

**Callbacks MCP:** `callback = "mcp"` necesita el transporte HTTP del servidor MCP (`transport = "http"`); su endpoint JSON-RPC es `POST /mcp/rpc` en `bind_addr` (por defecto `127.0.0.1:8090`). Cada petición en ese transporte debe llevar el token de bot propio del llamante, así que define `callback_token` con un token de bot del espacio de trabajo (`opr_...`).

**Variables de entorno** (`env_vars`):

Variables adicionales para el subproceso del executor, por ejemplo un proxy. No sirven para configurar el servidor MCP de Sylvode.

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```
