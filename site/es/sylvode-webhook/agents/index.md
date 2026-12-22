# Tipos de Agente

Los agentes son las unidades de despacho de Sylvode Webhook. Cada agente define cómo gestionar una tarea de bot. Puedes configurar varios agentes en un mismo despliegue; cada tarea de bot se despacha exactamente a uno de ellos, elegido a partir del `bot_context` (o del sobre de tarea de IA del worker) del payload y de las restricciones de ruta opcionales de los agentes.

## Descripción General

| Tipo | Caso de Uso | Requiere Feature Flag |
|------|-------------|-----------------------|
| `openclaw` | Enviar notificaciones a través de la CLI de OpenClaw (por ejemplo Signal o Telegram) | No |
| `sylvode` | Enviar mensajes a través de un daemon de la API de Signal de Sylvode o de su CLI | No |
| `webhook` | Reenviar eventos a un endpoint HTTP | No |
| `custom` | Ejecutar un comando con el mensaje renderizado como último argumento | No |
| `cli` | Ejecutar agentes de programación con IA (`codex`, `claude-code`, `opencode`) | Sí (`cli_enabled`) |

## Estructura de Configuración de un Agente

Todo agente tiene estos campos comunes:

```toml
[[agents]]
id = "unique-id"              # Matched exactly against the bot key
name = "Human-Readable Name"  # Matched against the bot key ignoring ASCII case; also used in logs
agent_type = "openclaw"       # One of: openclaw, sylvode, webhook, custom, cli
message_template = "..."      # Optional: message format for openclaw, sylvode and custom
```

Después, según el `agent_type`, proporcionas el bloque de configuración específico del tipo:

- `[agents.openclaw]` para agentes openclaw
- `[agents.sylvode]` para agentes sylvode
- `[agents.webhook]` para agentes webhook
- `[agents.custom]` para agentes custom
- `[agents.cli]` para agentes cli

Si falta el bloque, el resultado del despacho es `missing <type> config`. Un `agent_type` desconocido no se rechaza al arrancar; despachar a él devuelve `unknown agent type: <type>`.

Un agente también puede tener una tabla `[agents.route]` opcional; consulta [Restricciones de Ruta](#route-constraints).

## Plantillas de Mensaje {#message-templates}

`message_template` lo usan los agentes `openclaw`, `sylvode` y `custom`. El agente `webhook` reenvía el propio payload y la ignora; el agente `cli` usa `prompt_template` en su lugar (consulta [Referencia de Executors](executors.md#cli)).

Los marcadores se sustituyen por valores del payload. Se usa la primera fuente que contiene un valor no vacío; la tabla indica primero la fuente principal para una entrega de webhook de Sylvode:

| Marcador | Origen | Si falta | Ejemplo |
|----------|--------|----------|---------|
| `{event}` | `event`, después `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type`, `task_type` | `unknown` | `issue.updated` |
| `{title}` | `data.issue.title`, después `payload.issue_title`, `issue_title`, `title` | `untitled` | `Fix login bug` |
| `{key}` | `data.issue.key`, después `payload.issue_key`, `issue_key` | vacío | `PROJ-42` |
| `{issue_id}` | `data.issue.id`, después `payload.issue_id`, `issue_id`, o `reference_id` cuando `reference_type` es `work_item` | vacío | `42` |
| `{reason}` | `bot_context.trigger_reason`, después `trigger_kind`, `payload.trigger`, `task_type` | `unknown` | `assigned` |
| `{actor}` | `actor.name` | `unknown` | `alice` |
| `{project}` | `project.name` | vacío | `backend` |
| `{project_id}` | `project_id`, `payload.project_id`, `payload.envelope.project_id` (o su `metadata` / `payload`), después `project.id` | vacío | `0b6c...` |
| `{workspace}` | `workspace.name` | vacío | `Acme` |
| `{state}` | `data.issue.state`, después `payload.issue_state`, `issue_state` | vacío | `todo` |
| `{priority}` | `data.issue.priority`, después `payload.issue_priority`, `issue_priority` | vacío | `high` |
| `{form_id}`, `{form_key}`, `{record_id}` | `form_id` / `form_key` / `record_id` en el nivel superior, bajo `payload`, `metadata` o `payload.envelope` | vacío | `order` |
| `{url}` | derivado: `issue/` seguido del id de la incidencia | `issue/` | `issue/42` |

La API de Sylvode envía los valores de `trigger_reason` `created`, `status_changed`, `mentioned`, `completed`, `failed` y `assigned`.

**Define siempre `message_template`.** Si se omite, el valor por defecto integrado en la versión actual es el texto literal siguiente, cuyos marcadores no se sustituyen por valores del payload:

```
[TPL_PROJECT] TPL_EVENT: TPL_KEY TPL_TITLE
TPL_ACTOR | Trigger: TPL_REASON
```

Una plantilla equivalente al valor por defecto previsto es:

```toml
message_template = "[{project}] {event}: {key} {title}\n{actor} | Trigger: {reason}"
```

Con la entrega de incidencia usada en el [Inicio Rápido](../getting-started/quickstart.md), esa plantilla se renderiza así:

```
[backend] issue.updated: PROJ-42 Fix login bug
alice | Trigger: unknown
```

## Lógica de Selección de Agentes {#agent-matching-logic}

Una petición es una tarea de bot cuando se cumple una de estas condiciones:

- `bot_context.is_bot_task` es `true` y `bot_context` tiene un `bot_name` o `bot_id` no vacío; la **clave del bot** es `bot_name`, o `bot_id` cuando no hay nombre; o
- el payload es un sobre de tarea de IA del worker con `task_id` y `ai_participant_id` no vacíos; la clave del bot (y el id del bot) es `ai_participant_id`, y el tipo de agente proviene de `agent_type`, `ai_participant_agent_type`, `payload.bot_agent_type` o `payload.agent_type`.

A cualquier otra cosa se responde con `{"status":"ignored","reason":"not_bot_task"}`.

Después, el servicio elige el primer agente, en el orden de la configuración, que coincida en esta secuencia:

1. **Por identidad**: `id` es exactamente igual a la clave del bot, o `name` es igual a ella ignorando mayúsculas y minúsculas ASCII
2. **Por tipo**: `agent_type` es exactamente igual al tipo de agente del bot (`bot_context.bot_agent_type`)
3. **Por ruta**: el agente tiene una tabla `[agents.route]`

En cada paso, un agente que tiene una tabla `[agents.route]` solo es elegible cuando su ruta coincide; un agente sin ella nunca queda excluido por el enrutamiento. Cuando nada coincide, la respuesta es:

```json
{"bot_key":"Unknown Bot","route":{"agent_type":"cli","bot_id":null,"bot_key":"Unknown Bot","bot_name":"Unknown Bot","event":"issue.assigned","form_key":null,"project_type":null,"trigger_kind":null},"status":"no_agent"}
```

En una entrega de la API de Sylvode, la clave del bot es el nombre del usuario bot y el tipo de agente del bot es el tipo de agente de ese usuario (`custom` cuando no hay ninguno definido). Así que la configuración más sencilla es un agente cuyo `name` sea el nombre del usuario bot.

## Restricciones de Ruta {#route-constraints}

`[agents.route]` restringe cuándo puede seleccionarse un agente. Cada lista es opcional; una lista vacía u omitida significa que no hay restricción en esa dimensión. Una lista no vacía coincide cuando el valor leído del payload está presente y es igual a una de las entradas, ignorando mayúsculas y minúsculas ASCII y los espacios en blanco circundantes.

| Clave | Coincide con |
|-------|--------------|
| `bot_names` | El nombre del bot (o la clave del bot cuando no hay nombre) |
| `bot_ids` | El id del bot (o la clave del bot cuando no hay id) |
| `bot_agent_types` | `bot_context.bot_agent_type` (o el tipo de agente del sobre) |
| `project_types` | `bot_context.project_type`, después `project_type` / `type_key` en el nivel superior, bajo `payload` o `payload.envelope`, bajo `project` o bajo `data.project` |
| `trigger_kinds` | `bot_context.trigger_kind`, después `bot_context.trigger_reason`, después `trigger_kind`, `payload.trigger_kind`, `payload.trigger`, `task_type` |
| `events` | `event`, después `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type` |
| `form_keys` | `form_key` en el nivel superior, bajo `payload`, `metadata` o `payload.envelope`, o la parte que sigue a `form.` en `payload.envelope.aggregate.type` |

`bot_names` y `bot_ids` actúan juntos: cuando cualquiera de los dos está definido, el agente coincide si el nombre está en `bot_names` **o** el id está en `bot_ids`. Todas las demás dimensiones deben coincidir a la vez.

En una entrega de webhook de Sylvode, `trigger_kinds` coincide con los valores de `trigger_reason` enumerados arriba, y `events` coincide con el nombre del evento suscrito. El objeto `project` de la entrega solo lleva `id`, `name` y `key`, así que `project_types` y `form_keys` solo coinciden con payloads que incluyan esos campos.

El objeto `route` de cada respuesta `dispatched` y `no_agent` muestra los valores que se leyeron, lo que ayuda a escribir las restricciones.

## Ejemplo con Varios Agentes

```toml
# Agent 1: notification through OpenClaw
[[agents]]
id = "notify-tg"
name = "Telegram Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "telegram"
target = "@my-channel"

# Agent 2: forward comment mentions of any webhook-type bot
[[agents]]
id = "notify-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"

[agents.route]
bot_agent_types = ["webhook"]
trigger_kinds = ["mentioned"]

# Agent 3: AI coding agent, selected by the bot user name "Code Agent"
# (needs cli_enabled = true under [features])
[[agents]]
id = "coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 600
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
skip_callback_state = true  # The AI updates state via MCP directly
```

En esta configuración, Sylvode dirige una tarea a un agente a través del usuario bot al que va destinada: el nombre del usuario bot selecciona el agente por identidad, y el tipo de agente del usuario bot y el disparador lo seleccionan por tipo o por ruta.

## Próximos Pasos

- [Referencia de Executors](executors.md): documentación detallada de cada tipo de executor
- [Referencia de Configuración](../configuration/index.md): esquema TOML completo
