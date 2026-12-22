---
title: Motor de politicas
description: Motor de politicas de seguridad declarativo para controlar el acceso a herramientas del agente y el flujo de datos en PRX.
---
# Motor de politicas

El motor de politicas es un sistema de reglas declarativo que controla que herramientas puede usar un agente, a que archivos puede acceder y que solicitudes de red puede realizar. Las politicas se evaluan antes de cada llamada a herramienta.

## Vision general

Las politicas se definen como reglas con condiciones y acciones:

- **Reglas de permitir** -- permiten explicitamente operaciones especificas
- **Reglas de denegar** -- bloquean explicitamente operaciones especificas
- **Accion por defecto** -- se aplica cuando ninguna regla coincide (denegar por defecto)

## Formato de politicas

```toml
[security.policy]
default_action = "deny"

[[security.policy.rules]]
name = "allow-read-workspace"
action = "allow"
tools = ["fs_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-dirs"
action = "deny"
tools = ["fs_read", "fs_write"]
paths = ["/etc/**", "/root/**", "**/.ssh/**"]

[[security.policy.rules]]
name = "allow-http-approved-domains"
action = "allow"
tools = ["http_request"]
domains = ["api.github.com", "api.openai.com"]
```

## Evaluacion de reglas

Las reglas se evaluan en orden. La primera regla que coincida determina la accion. Si ninguna regla coincide, se aplica la accion por defecto.

## Politicas integradas

PRX incluye politicas por defecto razonables que:

- Bloquean acceso a directorios del sistema y archivos sensibles
- Requieren aprobacion explicita para operaciones destructivas
- Limitan la tasa de solicitudes de red
- Registran todas las ejecuciones de herramientas para auditoria

## Paginas relacionadas

- [Vision general de seguridad](/es/prx/security/)
- [Sandbox](/es/prx/security/#sandbox)
- [Modelo de amenazas](/es/prx/security/#threat-model)

---

## Emparejamiento de dispositivos {#pairing}

PRX usa un modelo de emparejamiento de dispositivos para autenticar instancias de agentes y establecer confianza entre nodos. El emparejamiento asegura que solo dispositivos autorizados puedan conectarse y controlar el agente.

### Vision general

El proceso de emparejamiento:

1. Generar una identidad de dispositivo unica (par de claves Ed25519)
2. Intercambiar claves publicas entre el controlador y el agente
3. Verificar identidad a traves de un protocolo desafio-respuesta
4. Establecer un canal de comunicacion cifrado

### Flujo de emparejamiento

```
Controlador                   Agente
    |                           |
    |---- Solicitud de empar. ->|
    |                           |
    |<--- Desafio --------------|
    |                           |
    |---- Respuesta firmada --->|
    |                           |
    |<--- Empar. confirmado ----|
```

### Configuracion

```toml
[security.pairing]
require_pairing = true
max_paired_devices = 5
challenge_timeout_secs = 30
```

### Gestionar dispositivos emparejados

```bash
prx pair list          # Listar dispositivos emparejados
prx pair add           # Iniciar flujo de emparejamiento
prx pair remove <id>   # Eliminar un dispositivo emparejado
prx pair revoke-all    # Revocar todos los emparejamientos
```

### Paginas relacionadas

- [Vision general de seguridad](/es/prx/security/)
- [Nodos](/es/prx/nodes/)
- [Gestion de secretos](/es/prx/security/#secrets)

---

## Flujo de aprobacion {#approval}

Cuando la politica de seguridad de una herramienta esta configurada como `"supervised"`, PRX pausa la ejecucion y espera aprobacion humana antes de ejecutar la llamada a la herramienta. Esto proporciona una capa de seguridad critica para operaciones de alto riesgo -- comandos de shell, escritura de archivos, solicitudes de red, o cualquier accion que pueda tener consecuencias irreversibles.

### Vision general

El flujo de aprobacion se situa entre el bucle del agente y la ejecucion de herramientas:

```
Agent Loop
    |
    |-- LLM emite llamada a herramienta: shell("rm -rf /tmp/data")
    |
    v
+-----------------------------------+
|        Motor de politicas         |
|                                   |
|  Herramienta: "shell"             |
|  Politica: "supervised"           |
|  Accion: REQUIERE APROBACION      |
+---------------+-------------------+
                |
                v
+-----------------------------------+
|      Solicitud de aprobacion      |
|                                   |
|  Pendiente...                     |
|  |-- Notificar supervisor         |
|  |-- Esperar respuesta            |
|  +-- Timeout despues de N segs    |
+---------------+-------------------+
                |
         +------+------+
         |             |
    +----v----+   +----v----+
    | Aprobado|   | Denegado|
    |         |   |         |
    | Ejecutar|   | Retornar|
    | herram. |   | error   |
    +---------+   +---------+
```

### Configuracion

#### Configurar politicas de herramientas

Configura que herramientas requieren aprobacion en `config.toml`:

```toml
[security.tool_policy]
# Politica por defecto para todas las herramientas.
# "allow" -- ejecutar inmediatamente
# "deny" -- bloquear ejecucion completamente
# "supervised" -- requiere aprobacion antes de la ejecucion
default = "allow"

# Sobreescrituras de politica por herramienta.
[security.tool_policy.tools]
shell = "supervised"
file_write = "supervised"
http_request = "supervised"
git_operations = "allow"
memory_store = "allow"
browser = "deny"

# Politicas a nivel de grupo.
[security.tool_policy.groups]
sessions = "allow"
automation = "supervised"
```

#### Configuracion de aprobacion

```toml
[security.approval]
# Cuanto tiempo esperar una respuesta antes del timeout (segundos).
timeout_secs = 300

# Accion cuando la aprobacion expira: "deny" o "allow".
# "deny" es el valor seguro por defecto -- solicitudes sin respuesta son rechazadas.
on_timeout = "deny"

# Canal de notificacion para solicitudes de aprobacion.
# El supervisor es notificado a traves de este canal.
notify_channel = "telegram"

# ID de usuario o identificador del supervisor.
# Solo este usuario puede aprobar o denegar solicitudes.
supervisor_id = "admin"

# Patrones de auto-aprobacion: llamadas a herramientas que coincidan con estos patrones
# se aprueban automaticamente sin intervencion humana.
# Usar con precaucion.
[[security.approval.auto_approve]]
tool = "shell"
command_pattern = "^(ls|cat|head|tail|wc|grep|find|echo) "

[[security.approval.auto_approve]]
tool = "file_write"
path_pattern = "^/tmp/"
```

### Flujo de aprobacion

#### Paso 1: Verificacion de politica

Cuando el agente emite una llamada a herramienta, el motor de politicas la evalua:

1. Verificar politica por herramienta (`security.tool_policy.tools.<nombre>`)
2. Si no hay politica por herramienta, verificar politica de grupo (`security.tool_policy.groups.<grupo>`)
3. Si no hay politica de grupo, usar la politica por defecto (`security.tool_policy.default`)

Si la politica resuelta es `"supervised"`, se activa el flujo de aprobacion.

#### Paso 2: Verificacion de auto-aprobacion

Antes de notificar al supervisor, PRX verifica si la solicitud coincide con algun patron `auto_approve`. Las reglas de auto-aprobacion usan patrones regex para coincidir con argumentos de herramientas:

| Campo | Descripcion |
|-------|-------------|
| `tool` | Nombre de la herramienta a la que aplica la regla |
| `command_pattern` | Patron regex comparado contra el comando de shell (para la herramienta `shell`) |
| `path_pattern` | Patron regex comparado contra rutas de archivo (para `file_write`, `file_read`) |
| `url_pattern` | Patron regex comparado contra URLs (para `http_request`) |
| `args_pattern` | Patron regex comparado contra los argumentos JSON completos |

Si se encuentra una coincidencia, la solicitud se auto-aprueba y la ejecucion procede inmediatamente. Esto es util para comandos seguros de solo lectura que crearian fatiga excesiva de aprobacion.

#### Paso 3: Notificacion

Si ninguna regla de auto-aprobacion coincide, PRX crea una solicitud de aprobacion y notifica al supervisor:

```
[APROBACION REQUERIDA]

Herramienta: shell
Argumentos: {"command": "rm -rf /tmp/data"}
Sesion: abc-123
Agente: default
Hora: 2026-03-21 14:30:22 UTC

Responder con:
  /approve -- ejecutar la llamada a herramienta
  /deny -- rechazar la llamada a herramienta
  /deny reason: <explicacion> -- rechazar con motivo
```

La notificacion se envia a traves del `notify_channel` configurado. Canales soportados:

| Canal | Metodo de notificacion |
|-------|----------------------|
| Telegram | Mensaje al chat del supervisor |
| Discord | DM al supervisor |
| Slack | DM al supervisor |
| CLI | Prompt en terminal (stdin) |
| Email | Email a la direccion configurada |
| Webhook | HTTP POST a la URL configurada |

#### Paso 4: Espera

El bucle del agente se pausa mientras espera la respuesta del supervisor. Durante este tiempo:

- El agente no puede ejecutar ninguna herramienta (la llamada actual bloquea)
- Otras sesiones continuan operando independientemente
- La solicitud de aprobacion tiene un ID unico para seguimiento

#### Paso 5: Resolucion

El supervisor responde con una de:

| Respuesta | Efecto |
|-----------|--------|
| **Aprobar** | La llamada a herramienta se ejecuta normalmente y el resultado se devuelve al agente |
| **Denegar** | La llamada a herramienta es rechazada y un mensaje de error se devuelve al agente |
| **Denegar con motivo** | Igual que denegar, pero el motivo se incluye en el mensaje de error para que el agente pueda adaptarse |
| **Timeout** | Se aplica la accion `on_timeout` (por defecto: denegar) |

### Ciclo de vida de la solicitud

Cada solicitud de aprobacion transiciona a traves de estos estados:

```
PENDING → APPROVED → EXECUTED
       → DENIED
       → TIMED_OUT
       → CANCELLED (si la sesion termina antes de la resolucion)
```

| Estado | Descripcion |
|--------|-------------|
| `PENDING` | Esperando respuesta del supervisor |
| `APPROVED` | Supervisor aprobo, herramienta ejecutandose |
| `EXECUTED` | Ejecucion de herramienta completada tras aprobacion |
| `DENIED` | Supervisor denego explicitamente la solicitud |
| `TIMED_OUT` | Sin respuesta dentro de `timeout_secs` |
| `CANCELLED` | Sesion terminada antes de la resolucion |

### Interfaces de aprobacion

En modo CLI, las solicitudes de aprobacion aparecen como prompts interactivos en terminal con nombre de herramienta, argumentos y nivel de riesgo. Para acceso programatico, PRX expone una API REST:

```bash
# Listar solicitudes pendientes / aprobar / denegar
curl http://localhost:8080/api/approvals?status=pending
curl -X POST http://localhost:8080/api/approvals/{id}/approve
curl -X POST http://localhost:8080/api/approvals/{id}/deny \
  -d '{"reason": "Not permitted"}'
```

### Registro de auditoria

Todas las decisiones de aprobacion se registran en el registro de actividad con los campos: `request_id`, `tool`, `arguments`, `session_id`, `decision`, `decided_by`, `decided_at`, `reason` y `execution_result`. Accede via `prx audit approvals --last 50` o exporta con `--format json`.

### Notas de seguridad

- **Denegar por defecto en timeout** -- siempre configura `on_timeout = "deny"` en produccion. Permitir que solicitudes sin respuesta procedan anula el proposito de la supervision.
- **Auto-aprobar con cuidado** -- patrones de auto-aprobacion excesivamente amplios pueden eludir el flujo de aprobacion. Usa patrones regex especificos y revisalos regularmente.
- **Autenticacion del supervisor** -- asegurate de que el `notify_channel` autentica al supervisor. Un canal de notificacion comprometido podria permitir aprobaciones no autorizadas.
- **Limitacion de tasa** -- si un agente activa repetidamente solicitudes de aprobacion para la misma operacion, considera actualizar la politica a `"deny"` para esa herramienta o agregar una regla de auto-aprobacion mas especifica.
- **Multi-supervisor** -- en despliegues de equipo, considera configurar multiples supervisores. Cualquiera de ellos puede aprobar o denegar.

### Paginas relacionadas

- [Vision general de seguridad](/es/prx/security/)
- [Motor de politicas](/es/prx/security/policy-engine)
- [Sandbox](/es/prx/security/#sandbox)
- [Registro de auditoria](#audit)
- [Vision general de herramientas](/es/prx/tools/)

---

## Registro de auditoria {#audit}

PRX incluye un sistema de registro de auditoria integrado que registra todas las operaciones relevantes de seguridad. El `AuditLogger` rastrea quien hizo que, cuando y si tuvo exito -- proporcionando un registro a prueba de manipulaciones para cumplimiento, respuesta a incidentes y analisis forense.

### Vision general

El sistema de auditoria captura eventos estructurados para cada accion sensible a la seguridad:

- Intentos de autenticacion (exito y fallo)
- Decisiones de autorizacion (permitir y denegar)
- Cambios de configuracion
- Ejecuciones de herramientas y eventos de sandbox
- Acceso y modificacion de memoria
- Conexiones y desconexiones de canales
- Propuestas y aplicaciones de evolucion
- Eventos del ciclo de vida de plugins

Cada evento de auditoria incluye una marca de tiempo, identidad del actor, descripcion de la accion, recurso objetivo y resultado.

### Estructura de eventos de auditoria

Cada evento de auditoria es un registro estructurado con los siguientes campos:

| Campo | Tipo | Descripcion |
|-------|------|-------------|
| `timestamp` | `DateTime<Utc>` | Cuando ocurrio el evento (UTC, precision de nanosegundos) |
| `event_id` | `String` | Identificador unico del evento (UUIDv7, ordenado por tiempo) |
| `actor` | `Actor` | Quien realizo la accion (usuario, agente, sistema o plugin) |
| `action` | `String` | Que se hizo (ej., `auth.login`, `tool.execute`, `config.update`) |
| `target` | `String` | El recurso sobre el que se actuo (ej., ID de sesion, clave de config, ruta de archivo) |
| `outcome` | `Outcome` | Resultado: `success`, `failure` o `denied` |
| `metadata` | `Map<String, Value>` | Contexto adicional (direccion IP, motivo de denegacion, etc.) |
| `session_id` | `Option<String>` | Sesion del agente asociada, si existe |
| `severity` | `Severity` | Severidad del evento: `info`, `warning`, `critical` |

#### Tipos de actor

| Tipo de actor | Descripcion | Ejemplo |
|--------------|-------------|---------|
| `user` | Un usuario humano identificado por canal o autenticacion API | `user:telegram:123456789` |
| `agent` | El agente PRX en si | `agent:default` |
| `system` | Procesos internos del sistema (cron, evolucion) | `system:evolution` |
| `plugin` | Un plugin WASM | `plugin:my-plugin:v1.2.0` |

#### Categorias de acciones

Las acciones siguen una convencion de espacios de nombres separados por punto:

| Categoria | Acciones | Severidad |
|-----------|---------|----------|
| `auth.*` | `auth.login`, `auth.logout`, `auth.token_refresh`, `auth.pairing` | info / warning |
| `authz.*` | `authz.allow`, `authz.deny`, `authz.policy_check` | info / warning |
| `config.*` | `config.update`, `config.reload`, `config.hot_reload` | warning |
| `tool.*` | `tool.execute`, `tool.sandbox_escape_attempt`, `tool.timeout` | info / critical |
| `memory.*` | `memory.store`, `memory.recall`, `memory.delete`, `memory.compact` | info |
| `channel.*` | `channel.connect`, `channel.disconnect`, `channel.error` | info / warning |
| `evolution.*` | `evolution.propose`, `evolution.apply`, `evolution.rollback` | warning / critical |
| `plugin.*` | `plugin.load`, `plugin.unload`, `plugin.error`, `plugin.permission_denied` | info / warning |
| `session.*` | `session.create`, `session.terminate`, `session.timeout` | info |

### Configuracion

```toml
[security.audit]
enabled = true
min_severity = "info"           # severidad minima a registrar: "info", "warning", "critical"

[security.audit.file]
enabled = true
path = "~/.local/share/prx/audit.log"
format = "jsonl"                # "jsonl" o "csv"
max_size_mb = 100               # rotar cuando el archivo exceda este tamano
max_files = 10                  # mantener hasta 10 archivos rotados
compress_rotated = true         # comprimir archivos rotados con gzip

[security.audit.database]
enabled = false
backend = "sqlite"              # "sqlite" o "postgres"
path = "~/.local/share/prx/audit.db"
retention_days = 90             # auto-eliminar eventos mas antiguos de 90 dias
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `enabled` | `bool` | `true` | Habilitar o deshabilitar el registro de auditoria globalmente |
| `min_severity` | `String` | `"info"` | Nivel de severidad minimo a registrar |
| `file.enabled` | `bool` | `true` | Escribir eventos de auditoria en un archivo de log |
| `file.path` | `String` | `"~/.local/share/prx/audit.log"` | Ruta al archivo de log de auditoria |
| `file.format` | `String` | `"jsonl"` | Formato de log: `"jsonl"` (un objeto JSON por linea) o `"csv"` |
| `file.max_size_mb` | `u64` | `100` | Tamano maximo del archivo antes de rotar (MB) |
| `file.max_files` | `u32` | `10` | Numero de archivos rotados a conservar |
| `file.compress_rotated` | `bool` | `true` | Comprimir archivos de log rotados con gzip |
| `database.enabled` | `bool` | `false` | Escribir eventos de auditoria en base de datos |
| `database.backend` | `String` | `"sqlite"` | Backend de base de datos: `"sqlite"` o `"postgres"` |
| `database.path` | `String` | `""` | Ruta de base de datos (SQLite) o URL de conexion (PostgreSQL) |
| `database.retention_days` | `u64` | `90` | Auto-eliminar eventos mas antiguos de N dias. 0 = conservar siempre |

### Backends de almacenamiento

#### Archivo (JSONL)

El backend por defecto escribe un objeto JSON por linea en un archivo de log. Este formato es compatible con herramientas estandar de analisis de logs (jq, grep, Elasticsearch ingest).

Ejemplo de entrada de log:

```json
{
  "timestamp": "2026-03-21T10:15:30.123456789Z",
  "event_id": "019520a8-1234-7000-8000-000000000001",
  "actor": {"type": "user", "id": "user:telegram:123456789"},
  "action": "tool.execute",
  "target": "shell:ls -la /tmp",
  "outcome": "success",
  "metadata": {"sandbox": "bubblewrap", "duration_ms": 45},
  "session_id": "sess_abc123",
  "severity": "info"
}
```

#### Base de datos (SQLite / PostgreSQL)

El backend de base de datos almacena eventos en una tabla estructurada con indices en `timestamp`, `actor`, `action` y `severity` para consultas eficientes.

### Consultar registros de auditoria

#### Consultas CLI

```bash
# Ver eventos de auditoria recientes
prx audit log --tail 50

# Filtrar por categoria de accion
prx audit log --action "auth.*" --last 24h

# Filtrar por severidad
prx audit log --severity critical --last 7d

# Filtrar por actor
prx audit log --actor "user:telegram:123456789"

# Exportar a JSON
prx audit log --last 30d --format json > audit_export.json
```

#### Consultas a base de datos

Cuando se usa el backend de base de datos, puedes consultar directamente con SQL:

```sql
-- Intentos de autenticacion fallidos en las ultimas 24 horas
SELECT * FROM audit_events
WHERE action LIKE 'auth.%'
  AND outcome = 'failure'
  AND timestamp > datetime('now', '-24 hours')
ORDER BY timestamp DESC;

-- Ejecucion de herramientas por un usuario especifico
SELECT action, target, outcome, timestamp
FROM audit_events
WHERE actor_id = 'user:telegram:123456789'
  AND action LIKE 'tool.%'
ORDER BY timestamp DESC
LIMIT 100;

-- Resumen de eventos criticos
SELECT action, COUNT(*) as count
FROM audit_events
WHERE severity = 'critical'
  AND timestamp > datetime('now', '-7 days')
GROUP BY action
ORDER BY count DESC;
```

### Cumplimiento

El sistema de registro de auditoria esta disenado para soportar requisitos de cumplimiento:

- **Inmutabilidad** -- los archivos de log son de solo adicion; los archivos rotados pueden verificarse con sumas de comprobacion
- **Completitud** -- todas las operaciones relevantes de seguridad se registran por defecto al nivel `info`
- **Retencion** -- periodos de retencion configurables con rotacion y eliminacion automatica
- **No repudio** -- cada evento incluye identidad del actor y marca de tiempo
- **Disponibilidad** -- salida dual (archivo + base de datos) asegura que los eventos no se pierdan si un backend falla

#### Configuracion recomendada para cumplimiento

```toml
[security.audit]
enabled = true
min_severity = "info"

[security.audit.file]
enabled = true
format = "jsonl"
max_size_mb = 500
max_files = 50
compress_rotated = true

[security.audit.database]
enabled = true
backend = "postgres"
path = "postgresql://audit_user:password@localhost/prx_audit"
retention_days = 365
```

### Rendimiento

El registrador de auditoria esta disenado para una sobrecarga minima:

- Los eventos se escriben asincronamente via un canal acotado (capacidad por defecto: 10,000 eventos)
- Las escrituras a archivo son con buffer y se vacian periodicamente (cada 1 segundo o cada 100 eventos)
- Las escrituras a base de datos se agrupan en lotes (tamano de lote por defecto: 50 eventos)
- Si el canal de eventos esta lleno, los eventos se descartan con un contador de advertencias (nunca bloquea el bucle principal del agente)

### Limitaciones

- El backend de archivo no proporciona deteccion de manipulaciones integrada (considera monitoreo externo de integridad para despliegues de alta seguridad)
- Los eventos de auditoria del codigo de plugins son registrados por el host; los plugins no pueden eludir el sistema de auditoria
- El formato CSV no soporta campos de metadatos anidados (usa JSONL para fidelidad completa)
- La limpieza de retencion de base de datos se ejecuta una vez por hora; los eventos pueden persistir ligeramente mas alla del periodo de retencion configurado

### Paginas relacionadas

- [Vision general de seguridad](/es/prx/security/)
- [Motor de politicas](/es/prx/security/policy-engine) -- decisiones de autorizacion que generan eventos de auditoria
- [Sandbox](/es/prx/security/#sandbox) -- aislamiento de ejecucion de herramientas
- [Modelo de amenazas](/es/prx/security/#threat-model) -- arquitectura de seguridad y limites de confianza
