---
title: Gestión del Espacio de Trabajo
description: Los espacios de trabajo son la unidad organizativa de nivel superior en Sylvode. Aprende a crear, configurar y gestionar espacios de trabajo.
---
# Gestión del Espacio de Trabajo

Un **espacio de trabajo** es la unidad organizativa de nivel superior en Sylvode. Cada espacio de trabajo tiene sus propios proyectos, miembros, etiquetas, tokens de bot, webhooks y flujos de trabajo, y los usuarios pueden pertenecer a varios espacios de trabajo.

## Crear un Espacio de Trabajo

Después de iniciar sesión, abre **Workspace** y crea un espacio de trabajo con:

| Campo | Obligatorio | Descripción |
|-------|----------|-------------|
| Nombre | Sí | Nombre visible (por ejemplo, "Engineering Team") |
| Slug | Sí | Identificador apto para URL; la interfaz web lo genera a partir del nombre |

El usuario que lo crea se convierte en el **owner** (propietario) del espacio de trabajo.

## Estructura del Espacio de Trabajo

```mermaid
graph TB
    WS["Workspace"]
    WS --> P1["Project A<br/>(key: PROJ)"]
    WS --> P2["Project B<br/>(key: API)"]
    WS --> M["Members<br/>owner · admin · member"]
    WS --> BOT["Bot tokens<br/>(opr_ prefix)"]
    WS --> WH["Webhooks"]
    WS --> WF["Workflows"]
    WS --> LB["Labels"]

    P1 --> I1["Issues"]
    P1 --> S1["Sprints"]
    P2 --> I2["Issues"]
    P2 --> S2["Sprints"]
```

Las etiquetas se crean por espacio de trabajo; consulta [Etiquetas](/es/sylvode/issues/#labels).

## Páginas del Espacio de Trabajo

La interfaz web agrupa la administración del espacio de trabajo en estas páginas:

- **Projects** -- los proyectos del espacio de trabajo. Consulta [Proyectos](#projects).
- **Members** -- añadir usuarios existentes, cambiar roles, quitar miembros y gestionar tokens de bot. Consulta [Miembros](#members).
- **Webhooks** -- endpoints de webhooks salientes para integraciones externas.
- **Workflows** -- estados de flujo de trabajo personalizados. Consulta [Estados del Flujo de Trabajo](/es/sylvode/issues/#workflow).
- **Connections** -- los registros de operaciones, solo de metadatos, de los bots del espacio de trabajo.
- **Flow** -- las páginas, los navegadores y las Collections de Flow del espacio de trabajo.
- **Settings** -- renombrar el espacio de trabajo (el slug se muestra en solo lectura) o eliminarlo.

## Acceso mediante la API

```bash
# List workspaces
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces

# Get workspace details
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>
```

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/v1/workspaces` | Crea un espacio de trabajo (`slug`, `name`) |
| GET | `/api/v1/workspaces` | Lista los espacios de trabajo |
| GET | `/api/v1/workspaces/{id}` | Obtiene un espacio de trabajo |
| PUT | `/api/v1/workspaces/{id}` | Actualiza `name` o `slug` |
| DELETE | `/api/v1/workspaces/{id}` | Elimina un espacio de trabajo |

## Webhooks {#webhooks}

Los webhooks del espacio de trabajo entregan eventos a un endpoint HTTP, firmados con HMAC-SHA256 en `X-Webhook-Signature: sha256=<hex>`. Se gestionan bajo `/api/v1/workspaces/{workspace_id}/webhooks`.

Un webhook puede suscribirse exactamente a estos 14 eventos; la API rechaza cualquier otro nombre de evento al crear o actualizar un webhook:

| Área | Eventos |
|------|--------|
| Incidencias | `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed` |
| Comentarios | `comment.created`, `comment.updated`, `comment.deleted` |
| Etiquetas | `label.added`, `label.removed` |
| Sprints | `sprint.started`, `sprint.completed` |
| Tareas de IA | `ai.task_completed`, `ai.task_failed` |

La página **Webhooks** de la interfaz web ofrece `issue.created`, `issue.updated` y `comment.created`; usa la API para suscribirte a los demás. Cada entrega se envía una sola vez y se registra con sus cabeceras de solicitud, el estado de la respuesta y el cuerpo; no hay reintentos automáticos. Los registros de entrega se listan bajo `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries`.

Cada entrega lleva las cabeceras `Content-Type: application/json`, `User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)`, `X-Webhook-Signature`, `X-Webhook-Event` y `X-Webhook-Delivery`. Los endpoints que se resuelven a direcciones privadas o internas se rechazan, salvo que figuren en [`[outbound]`](../configuration/#outbound-requests). Sylvode Webhook es un receptor que reparte estas entregas entre agentes.

## Acceso mediante MCP

El servidor MCP y la CLI `sylvode` actúan dentro del espacio de trabajo fijado por `mcp.workspace_id` en el archivo de configuración, y un token de bot solo funciona en su propio espacio de trabajo. Las herramientas MCP como `projects.list` operan sobre ese espacio de trabajo; no se puede elegir en cada llamada.

## Próximos Pasos

- [Proyectos](#projects) -- Crear y gestionar proyectos en un espacio de trabajo
- [Miembros y Permisos](#members) -- Miembros, roles y tokens de bot

---

## Gestión de Proyectos {#projects}

Un **proyecto** vive dentro de un espacio de trabajo y contiene incidencias, sprints, formularios, recursos y propuestas de gobernanza. Cada proyecto tiene una **clave** (por ejemplo, `API`, `FRONT`, `OPS2`) que sirve de prefijo a los identificadores de sus incidencias.

### Crear un Proyecto

En tu espacio de trabajo, abre **Projects** y crea un proyecto:

| Campo | Obligatorio | Descripción | Ejemplo |
|-------|----------|-------------|---------|
| Nombre | Sí | Nombre visible | "Backend API" |
| Clave | Sí | Solo letras mayúsculas y dígitos | "API" |
| Tipo de proyecto | No | Tipo de escenario, como `code_project` | `code_project` |
| Descripción | No | Resumen del proyecto | "REST API and business logic" |

Los identificadores de incidencias combinan la clave con un número de secuencia propio del proyecto: `API-1`, `API-2`, etc.

Un proyecto también se puede crear a partir de una plantilla de escenario (`scenario_template_key`), que instala su flujo de trabajo, sus formularios y sus recursos; `GET /api/v1/scenario-templates` las lista.

### Vistas del Proyecto

La interfaz web ofrece estas vistas por proyecto:

- **Issues** -- vista de lista con filtros y búsqueda.
- **Board** -- vista kanban con una columna por estado del flujo de trabajo.
- **Cycles** -- planificación de sprints. Consulta [Sprints](/es/sylvode/issues/#sprints).
- **Forms** -- formularios de negocio universales y sus registros.

### Referencia de la API

```bash
# List projects in a workspace
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects

# Create a project
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"name": "Backend API", "key": "API"}'

# Get a project
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/projects/<project_id>
```

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/projects` | Crea un proyecto (`key`, `name`; `description`, `type_key`, `type_settings` y `scenario_template_key` opcionales) |
| GET | `/api/v1/workspaces/{workspace_id}/projects` | Lista los proyectos |
| GET | `/api/v1/projects/{id}` | Obtiene un proyecto |
| PUT | `/api/v1/projects/{id}` | Actualiza un proyecto |
| DELETE | `/api/v1/projects/{id}` | Elimina un proyecto |
| GET | `/api/v1/export/project/{id}` | Exporta un proyecto |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | Importa un proyecto |

### Herramientas MCP

| Herramienta | Parámetros obligatorios | Descripción |
|------|---------------------|-------------|
| `projects.list` | -- | Lista los proyectos del espacio de trabajo del bot |
| `projects.get` | `project_id` | Obtiene los detalles de un proyecto |
| `projects.create` | `key`, `name` | Crea un proyecto |
| `projects.update` | `project_id` | Actualiza el nombre, la clave, la descripción o el tipo |
| `projects.delete` | `project_id` | Elimina un proyecto |

La CLI `sylvode` ofrece `projects list`, `projects get <ID>` y `projects create --key <KEY> --name <NAME>`; consulta [CLI](/es/sylvode/cli/).

### Próximos Pasos

- [Incidencias](/es/sylvode/issues/) -- Crear y gestionar incidencias en los proyectos
- [Miembros](#members) -- Roles del espacio de trabajo

---

## Miembros y Permisos {#members}

Sylvode tiene dos niveles de roles:

- **Roles del sistema** en la cuenta de usuario: `admin` o `user`. La primera cuenta creada pasa a ser `admin`; los administradores del sistema gestionan las cuentas de usuario en **Admin → Users**.
- **Roles del espacio de trabajo** en cada membresía: `owner`, `admin` o `member`.

### Roles del Espacio de Trabajo

| Rol | Cómo se asigna | Qué puede hacer |
|------|--------------------|----------------|
| **owner** | El usuario que creó el espacio de trabajo | Todo lo que puede hacer un admin, además de asignar o cambiar roles `admin`. El rol del owner no se puede cambiar y el owner no se puede quitar. |
| **admin** | Se elige al añadir o editar un miembro | Añadir y quitar miembros, cambiar roles `member`, crear y revocar tokens de bot, actualizar la configuración del espacio de trabajo. Un admin no puede asignar el rol `admin` ni modificar a otro admin. |
| **member** | Se elige al añadir o editar un miembro | Trabajar en los proyectos del espacio de trabajo. Los miembros no pueden añadir ni quitar miembros. |

### Añadir Miembros

Los miembros son cuentas de usuario existentes; la interfaz web no tiene invitaciones por correo electrónico. Abre **Workspace → Members**, busca un usuario por nombre o correo electrónico, elige `admin` o `member` y añádelo. Un usuario que aún no tiene cuenta debe crearlo primero un administrador del sistema en **Admin → Users**.

### Gestionar Miembros

Desde la lista de miembros puedes cambiar el rol de un miembro entre `admin` y `member` (según las reglas anteriores) y quitar a un miembro.

### Tipos de Usuario

Las cuentas de usuario tienen un tipo de entidad:

| Tipo | Descripción | Creado por |
|------|-------------|------------|
| `human` | Una persona que inicia sesión con correo electrónico y contraseña | El primer registro o un administrador del sistema |
| `bot` | La identidad detrás de un token de bot | La creación de un token de bot |

Al crear un token de bot también se crea un usuario bot con el nombre visible del token. Aparece en los feeds de actividad y en los registros de auditoría, y los usuarios bot no pueden iniciar sesión con contraseña.

### Tokens de Bot {#bot-tokens}

Los tokens de bot permiten que los asistentes de IA, el servidor MCP, la CLI `sylvode` y otras herramientas llamen a la API. Cada token:

- tiene el prefijo `opr_` y solo se muestra una vez, al crearlo;
- pertenece a un único espacio de trabajo;
- lleva **permisos**: `read` (métodos HTTP seguros), `write` (añade los métodos no seguros) o `admin` (además cuenta como administrador del espacio de trabajo); cada uno incluye los anteriores, y el valor predeterminado es `read`;
- está vinculado a una única **superficie de transporte**: `rest` (la predeterminada), `mcp_http`, `mcp_sse`, `mcp_stdio`, `cli` o `cli_tools_call`. La API rechaza un token que se presenta a través de un transporte distinto de aquel para el que se creó;
- puede tener una fecha de caducidad.

Solo los owners y admins del espacio de trabajo pueden crear o revocar tokens de bot.

#### Crear un Token de Bot

En la interfaz web, **Workspace → Members** crea tokens con un nombre visible y permisos. Estos tokens usan la superficie predeterminada `rest`, así que sirven para llamar directamente a la API REST.

Para el servidor MCP o la CLI, crea el token mediante la API y elige la superficie con la que se va a usar -- `mcp_stdio` para un cliente MCP por stdio, `mcp_http` o `mcp_sse` para un cliente de un servidor MCP compartido, `cli` para la CLI `sylvode`:

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token of a workspace owner or admin>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
```

La respuesta contiene el `token` en bruto una sola vez. Cópialo de inmediato.

#### Usar Tokens de Bot

Un token para el transporte MCP stdio o para la CLI va en la sección `[mcp]` del archivo de configuración:

```toml
[mcp]
bot_token = "opr_your_token_here"
workspace_id = "your-workspace-uuid"
```

Un cliente de un servidor MCP compartido por HTTP o SSE envía su propio token en `Authorization: Bearer opr_...`. Un token `rest` se usa directamente contra la API:

```bash
curl -H "Authorization: Bearer opr_your_token_here" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

### Referencia de la API

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | Lista los miembros |
| POST | `/api/v1/workspaces/{workspace_id}/members` | Añade un miembro (`user_id`, `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Cambia el rol de un miembro (`role`) |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Quita un miembro |
| GET | `/api/v1/workspaces/{workspace_id}/users` | Busca usuarios para añadir (`search`, `limit`) |
| GET | `/api/v1/workspaces/{workspace_id}/bots` | Lista los tokens de bot |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | Crea un token de bot (`name`; `permissions`, `transport_surface` y `expires_at` opcionales) |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | Revoca un token de bot |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | Lista los registros de operaciones de bots, solo de metadatos |

### Herramientas MCP

| Herramienta | Descripción |
|------|-------------|
| `members.list` | Lista los miembros del espacio de trabajo y sus roles |
| `bot_operation_logs.list` | Lista los registros de operaciones de bots, solo de metadatos |

### Próximos Pasos

- [Gestión del Espacio de Trabajo](/es/sylvode/workspace/) -- Configuración del espacio de trabajo
- [Servidor MCP](/es/sylvode/mcp-server/) -- Usar tokens de bot con asistentes de IA
