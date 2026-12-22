# Solución de Problemas

## Problemas Comunes

### El Servicio No Arranca

**Síntoma:** El proceso termina justo después de arrancar, con una línea `ERROR` en stdout.

**Causas:**

1. **Archivo de configuración no encontrado o no válido.** El log dice `failed to load config from <path>: ...`. Sin argumento, el servicio lee `config.toml` en el directorio de trabajo actual. Deben estar presentes tanto `[server]` (con `listen`) como `[security]`; una sección ausente se notifica, por ejemplo, como ``missing field `security` ``.
2. **Puerto en uso.** El log dice `failed to bind <address>: ...`.
3. **Variables de modo seguro en conflicto.** `SYLVODE_WEBHOOK_SAFE_MODE` y la heredada `OPENPR_WEBHOOK_SAFE_MODE` están definidas a la vez y no coinciden; define solo `SYLVODE_WEBHOOK_SAFE_MODE`.
4. **Directivas `RUST_LOG` en conflicto.** Una directiva heredada `openpr_webhook=...` y una directiva `sylvode_webhook=...` con un nivel distinto; esto se notifica en stderr como `error: RUST_LOG directive ... disagree; use only sylvode_webhook directives`.

### 401 Unauthorized en el POST del Webhook

**Síntoma:** Las peticiones de webhook devuelven HTTP 401 con el cuerpo vacío.

**Causas:**

1. **Falta la cabecera de firma.** Con `allow_unsigned = false`, la petición debe llevar `X-Webhook-Signature`, `X-Sylvode-Signature` o la heredada `X-OpenPR-Signature`, con el valor `sha256=<hex-digest>` (el prefijo es opcional).

2. **Secreto incorrecto.** El digest HMAC-SHA256 debe coincidir con uno de los secretos de `security.webhook_secrets`. Comprueba que el secreto del webhook de Sylvode y el lado receptor usen la misma cadena.

3. **El cuerpo no coincide.** La firma se calcula sobre el cuerpo bruto de la petición. Si un proxy o un middleware modifica el cuerpo (por ejemplo, volviendo a codificar el JSON), la firma deja de coincidir.

4. **Cabeceras de firma discrepantes.** Cuando hay varias cabeceras de firma, todas deben llevar la misma firma; de lo contrario la petición se rechaza aunque una sea válida. Un valor no ASCII también se rechaza.

El log muestra `Invalid webhook signature` para las causas 1-3 y `Refused webhook signature headers: ...` para la causa 4 (ambos `WARN`).

**Depuración:**

```bash
# Compute the expected signature for a body
printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"

# Temporarily allow unsigned requests for testing
# (config.toml)
[security]
allow_unsigned = true
```

### 400 Bad Request

**Síntoma:** Una petición firmada correctamente devuelve HTTP 400 con el cuerpo vacío.

**Causa:** El cuerpo no es JSON válido.

### El Evento se Ignora (not_bot_task)

**Síntoma:** La respuesta es `{"reason":"not_bot_task","status":"ignored"}`.

**Causa:** El payload no es una tarea de bot. Sylvode Webhook solo procesa payloads cuyo `bot_context` tiene `is_bot_task = true` y un `bot_name` o `bot_id` no vacío, o sobres de tareas de IA del worker con `task_id` y `ai_participant_id`.

**Solución:** La API de Sylvode rellena `bot_context` solo cuando el webhook tiene un usuario bot (`bot_user_id`) y la incidencia del evento está asignada a ese usuario bot o, en el caso de `comment.created`, cuando el comentario lo menciona. Las demás entregas llevan `"bot_context": null`. Una tarea de bot tiene este aspecto:

```json
{
  "event": "issue.assigned",
  "bot_context": {
    "is_bot_task": true,
    "bot_id": "...",
    "bot_name": "Code Agent",
    "bot_agent_type": "cli",
    "trigger_reason": "assigned",
    "webhook_id": "..."
  },
  "data": { ... }
}
```

Con `RUST_LOG=sylvode_webhook=debug`, cada evento ignorado se registra como `Webhook event dropped: is_bot_task=false`.

### No se Encuentra Ningún Agente

**Síntoma:** La respuesta es `{"bot_key":"...","route":{...},"status":"no_agent"}`.

**Causa:** Ningún agente configurado coincide con la clave del bot (`bot_name`, o `bot_id` cuando no hay nombre), con el tipo de agente del bot ni con una ruta.

**Solución:**

1. Comprueba que el `id` de algún agente sea exactamente igual a la clave del bot, o que su `name` sea igual ignorando mayúsculas y minúsculas ASCII
2. Comprueba que el `agent_type` de algún agente sea exactamente igual a `bot_agent_type`
3. Compara las restricciones `[agents.route]` de los agentes candidatos con el objeto `route` de la respuesta; un agente con ruta se omite cuando alguna restricción no coincide

### El Agente CLI Devuelve "disabled"

**Síntoma:** El resultado es `"cli disabled by feature flag or safe mode"`.

**Causas:**

1. `features.cli_enabled` no está definido como `true`
2. El modo seguro está activo (`SYLVODE_WEBHOOK_SAFE_MODE` o la heredada `OPENPR_WEBHOOK_SAFE_MODE` vale `1`, `true`, `yes` u `on`)

**Solución:**

```toml
[features]
cli_enabled = true
```

Y verifica que el modo seguro no esté activo:

```bash
echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
# Should be empty, or values other than 1/true/yes/on
```

### Executor CLI "not allowed"

**Síntoma:** La ejecución falla con `executor not allowed: <name>` (registrado como `CLI agent failed` y notificado como `stderr_tail` en un callback de fallo).

**Causa:** El campo `executor` del agente CLI no está en la lista blanca.

**Executors permitidos:**
- `codex`
- `claude-code`
- `opencode`

Cualquier otro valor se rechaza por motivos de seguridad.

### El Agente CLI Recibe un Prompt o un Mensaje Literal

**Síntoma:** El agente de IA recibe `Fix issue ISSUE_ID: TITLE`, o una notificación dice `[TPL_PROJECT] TPL_EVENT: ...`.

**Causa:** `prompt_template` o `message_template` no están definidos, y los valores por defecto integrados de la versión actual no se rellenan.

**Solución:** Defínelos explícitamente, por ejemplo `prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"`. Consulta [Plantillas de Mensaje](../agents/index.md#message-templates).

### El Túnel No Arranca

**Síntoma:** El log de arranque muestra `tunnel subsystem disabled (feature flag or safe mode)`, o `tunnel enabled but url is missing` (o `agent_id` / `auth_token`), y no se intenta ninguna conexión.

**Solución:** Define tanto `features.tunnel_enabled = true` como `tunnel.enabled = true`, asegúrate de que el modo seguro esté desactivado y define `tunnel.url`, `tunnel.agent_id` y `tunnel.auth_token`. Un campo ausente detiene el túnel hasta que se reinicia el servicio.

### El Túnel No Consigue Conectarse

**Síntoma:** Los logs muestran `tunnel connect failed: ...` repetidamente.

**Causas:**

1. **Problema de red.** Verifica que el servidor del plano de control sea accesible.
2. **Fallo de autenticación.** Comprueba que `tunnel.auth_token` sea correcto.
3. **Problema de TLS.** Para `wss://`, el certificado del servidor debe ser válido.

Una URL que no empieza por `ws://` o `wss://` se registra en cambio como `tunnel url must start with ws:// or wss://: <url>`.

**Depuración:**

```bash
# Test WebSocket connectivity manually (requires wscat)
wscat -c wss://control.example.com/ws -H "Authorization: Bearer your-token"
```

### El Túnel se Reconecta Continuamente

**Síntoma:** Los logs muestran `tunnel disconnected, reconnecting in Ns` en bucle.

**Comportamiento normal:** El túnel se reconecta con backoff exponencial (hasta `tunnel_reconnect_backoff_max_secs`). Revisa los logs del plano de control para conocer el motivo de la desconexión.

**Ajuste:**

```toml
[tunnel]
reconnect_secs = 3        # Base retry interval
heartbeat_secs = 20       # Keep-alive interval

[runtime]
tunnel_reconnect_backoff_max_secs = 120  # Max backoff
```

### Callbacks Fallidos o Ausentes

**Síntoma:** Los logs muestran `start callback failed: ...` o `final callback failed: ...`, o no llega ningún callback.

**Causas:**

1. **callback_enabled es false o callback_url está vacío.** En ese caso los callbacks se omiten sin ninguna línea de log.
2. **Se esperaba un callback de éxito.** Para las tareas de `POST /webhook`, una ejecución correcta no envía ningún callback; solo lo hacen los fallos y los timeouts. Consulta el [ciclo de vida de las transiciones de estado](../agents/executors.md#cli).
3. **skip_callback_state es true.** Entonces no se envía el callback de inicio y las ejecuciones por la vía del webhook no envían ningún callback de resultado.
4. **callback_url no válido.** Verifica que la URL sea accesible; para `callback = "mcp"` es el endpoint `POST /mcp/rpc` del servidor MCP en su transporte HTTP.
5. **Fallo de autenticación.** Define `callback_token`; el transporte HTTP del servidor MCP de Sylvode exige un token de bot (`opr_...`) en cada petición.
6. **Llamada rechazada.** Un `error` de JSON-RPC, un resultado de herramienta con `isError: true` o (en modo `api`) un `code` distinto de cero en la respuesta se registra como callback fallido.
7. **Timeout.** El timeout HTTP por defecto es de 15 segundos. Auméntalo con `runtime.http_timeout_secs`.

### Sylvode No Entrega al Servicio

**Síntoma:** No llega nada al servicio, o Sylvode se niega a guardar la URL del webhook.

**Causas:**

1. **Dirección privada.** La API de Sylvode comprueba las URL de webhook frente a direcciones privadas y de loopback. Para entregar a un host de una red privada, añádelo a `[outbound] allowed_hosts` en la configuración de Sylvode (`allow_private = true` desactiva la comprobación; solo para redes cerradas).
2. **Sin suscripción.** El webhook debe estar suscrito al evento, y solo se puede suscribir a estos eventos: `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`.
3. **Entrega fallida.** Las entregas no se reintentan. Sylvode registra cada entrega con su estado de respuesta y su error; lístalas con `GET /api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries`.

### Errores de Ejecución de Agentes OpenClaw/Sylvode/Custom

**Síntoma:** El resultado contiene `exec_error: ...`, `error: ...` o `custom_error: ...`.

**Causas:**

1. **Binario no encontrado.** Verifica que el `command` exista y sea ejecutable. `command` debe ser un único ejecutable; un valor con espacios como `openclaw message send` se busca como un solo nombre de archivo y falla.
2. **Permiso denegado.** El proceso sylvode-webhook debe tener permiso de ejecución.
3. **Timeout.** Estos comandos se detienen tras `runtime.http_timeout_secs` o 60 segundos, lo que sea mayor.
4. **Código de salida distinto de cero.** Para `openclaw` y `sylvode`, el resultado es `error: <stderr>`. Un agente `custom` devuelve su stdout sea cual sea el código de salida.

**Depuración:**

```bash
# Test the command manually with the same arguments the service uses
/usr/local/bin/openclaw --channel signal --target "+1234567890" --message "test"
```

## Lista de Comprobación de Diagnóstico

1. **Comprueba la salud del servicio:**
   ```bash
   curl http://localhost:9090/health
   # Should return: ok
   ```

2. **Comprueba los agentes cargados:**
   Busca `Loaded N agent(s)` en el log de arranque.

3. **Activa el log de depuración:**
   ```bash
   RUST_LOG=sylvode_webhook=debug ./sylvode-webhook config.toml
   ```

4. **Verifica la firma manualmente:**
   ```bash
   printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"
   ```

5. **Prueba con peticiones sin firmar (solo en desarrollo):**
   ```toml
   [security]
   allow_unsigned = true
   ```

6. **Comprueba el estado del modo seguro:**
   ```bash
   # If on, tunnel/cli/callback are force-disabled
   echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
   ```

7. **Revisa stderr en busca de avisos de obsolescencia:** una línea que empieza por `warning: the ... is deprecated` indica un nombre heredado en uso y su sustituto.

## Referencia de Mensajes de Log

Las líneas de log se escriben en stdout con la forma `<timestamp>  <LEVEL> sylvode_webhook::<module>: <message>`.

| Nivel de Log | Mensaje | Significado |
|--------------|---------|-------------|
| INFO | `Loaded N agent(s)` | Configuración cargada correctamente |
| INFO | `tunnel subsystem disabled (feature flag or safe mode)` | Túnel no iniciado |
| INFO | `sylvode-webhook listening on ...` | El servidor arranca en la dirección de escucha |
| INFO | `Received webhook event: ...` | Petición firmada parseada |
| INFO | `Dispatching to agent: <name> (<type>)` | Agente seleccionado, despachando |
| INFO | `CLI agent spawned` / `CLI agent completed` | Ejecución CLI iniciada / completada con éxito |
| INFO | `tunnel connected: ...` | Túnel WSS establecido |
| INFO | `received SIGTERM, shutting down` / `sylvode-webhook stopped` | Apagado ordenado |
| DEBUG | `Webhook event dropped: is_bot_task=false` | El evento no era una tarea de bot |
| WARN | `Invalid webhook signature` | Firma ausente o que no coincide |
| WARN | `Refused webhook signature headers: ...` | Cabeceras de firma discrepantes o mal formadas |
| WARN | `No agent for bot task` | No se encontró ningún agente coincidente |
| WARN | `start callback failed: ...` / `final callback failed: ...` | Callback no aceptado |
| WARN | `tunnel enabled but ... is missing` | Configuración del túnel incompleta; túnel no iniciado |
| WARN | `tunnel connect failed: ...` | Error de conexión WebSocket |
| WARN | `tunnel disconnected, reconnecting in Ns` | Conexión del túnel perdida |
| WARN | `tunnel using insecure ws:// transport; prefer wss:// in production` | No se está usando TLS |
| WARN | `tunnel signature verify failed for msg_id=...` | Sobre entrante rechazado |
| ERROR | `failed to load config from ...` | Configuración ausente o no válida |
| ERROR | `failed to bind ...` | Dirección de escucha no disponible |
| ERROR | `CLI agent failed` | La ejecución CLI falló o expiró |
| ERROR | `tunnel url must start with ws:// or wss://: ...` | URL del túnel no válida |
| ERROR | `openclaw failed: ...` | El comando OpenClaw devolvió un código distinto de cero |
