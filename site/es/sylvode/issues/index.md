---
title: Incidencias y Seguimiento
description: Las incidencias de Sylvode (elementos de trabajo) son la unidad de trabajo principal. Haz el seguimiento de tareas, errores y funcionalidades con estados, prioridades, responsables, sprints, etiquetas y comentarios.
---
# Incidencias y Seguimiento

Las incidencias, también llamadas elementos de trabajo, son la unidad de trabajo principal en Sylvode. Representan tareas, errores, funcionalidades o cualquier otro trabajo rastreable dentro de un proyecto.

## Campos de una Incidencia

| Campo | Nombre en la API | Obligatorio | Descripción |
|-------|----------|----------|-------------|
| Título | `title` | Sí | Descripción breve del trabajo |
| Descripción | `description` | No | Descripción más extensa |
| Estado | `state` | No | Un estado del flujo de trabajo efectivo del proyecto (consulta [Flujo de Trabajo](#workflow)); por defecto, el estado predeterminado del proyecto |
| Prioridad | `priority` | No | `low`, `medium`, `high` o `urgent`; por defecto `medium` |
| Responsable | `assignee_id` | No | Usuario responsable de la incidencia, humano o bot |
| Sprint | `sprint_id` | No | Sprint al que pertenece la incidencia |
| Fecha de vencimiento | `due_at` | No | Fecha objetivo de finalización |
| Etiquetas | -- | No | Se añaden mediante los endpoints de etiquetas (consulta [Etiquetas](#labels)) |

## Identificadores de Incidencias

Cada incidencia tiene un identificador legible formado por la clave del proyecto y un número de secuencia propio de cada proyecto:

```
API-1, API-2, API-3, ...
FRONT-1, FRONT-2, ...
```

`GET /api/v1/issues/by-identifier/{identifier}` y la herramienta MCP `work_items.get_by_identifier` buscan una incidencia por su identificador.

## Crear Incidencias

### Mediante la Interfaz Web

1. Abre la vista **Issues** de tu proyecto.
2. Crea una incidencia y rellena el título y los campos opcionales.
3. Guarda.

### Mediante la API REST

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "title": "Implement user settings page",
    "description": "Add a settings page where users can update their profile.",
    "state": "todo",
    "priority": "medium",
    "assignee_id": "<user_uuid>"
  }'
```

### Mediante MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "title": "Implement user settings page",
      "state": "todo",
      "priority": "medium"
    }
  }
}
```

### Mediante la CLI

```bash
sylvode work-items create --project <project_uuid> --title "Implement user settings page" --state todo
```

## Comentarios

```bash
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"content": "Fixed in commit abc123. Ready for review."}'
```

Los comentarios pueden incluir `mentions` (UUID de usuarios). También están disponibles mediante las herramientas MCP `comments.create`, `comments.list` y `comments.delete`, y mediante `sylvode comments list|create`.

## Feed de Actividad

Los cambios se registran en feeds de actividad, que se pueden consultar por incidencia, por proyecto y por espacio de trabajo:

| Endpoint | Alcance |
|----------|-------|
| `GET /api/v1/issues/{issue_id}/activities` | Una incidencia |
| `GET /api/v1/projects/{project_id}/activities` | Un proyecto |
| `GET /api/v1/workspaces/{workspace_id}/activities` | Un espacio de trabajo |

## Subida de Archivos

`POST /api/v1/upload` acepta `multipart/form-data` con un campo `file`, de hasta 50 MB:

```bash
curl -X POST http://localhost:8081/api/v1/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@screenshot.png"
```

O mediante MCP, con el contenido codificado en base64:

```json
{
  "method": "tools/call",
  "params": {
    "name": "files.upload",
    "arguments": {
      "filename": "screenshot.png",
      "content_base64": "<base64_encoded_content>"
    }
  }
}
```

Extensiones aceptadas: `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`. Las herramientas MCP `work_items.create`, `work_items.update` y `comments.create` aceptan un argumento `attachments`.

## Búsqueda

`GET /api/v1/search` encuentra incidencias (título y descripción), proyectos (nombre, clave y descripción) y comentarios mediante coincidencia de subcadenas sin distinguir mayúsculas y minúsculas:

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/search?q=authentication&type=issue&limit=20"
```

`type` es `issue`, `project` o `comment` (los tres si se omite), y `limit` vale 50 por defecto, con un máximo de 100. La herramienta MCP `search.all` y `sylvode search <QUERY>` usan la misma búsqueda; `work_items.search` busca elementos de trabajo en todos los proyectos a los que el llamante tiene acceso.

## Herramientas MCP

| Herramienta | Parámetros obligatorios | Descripción |
|------|---------------------|-------------|
| `work_items.list` | `project_id` | Lista las incidencias de un proyecto, con filtros y paginación |
| `work_items.get` | `work_item_id` | Obtiene una incidencia por UUID |
| `work_items.get_by_identifier` | `identifier` | Obtiene una incidencia por identificador (por ejemplo, `API-42`) |
| `work_items.create` | `project_id`, `title` | Crea una incidencia |
| `work_items.update` | `work_item_id` | Actualiza una incidencia |
| `work_items.delete` | `work_item_id` | Elimina una incidencia |
| `work_items.search` | `query` | Busca incidencias |
| `comments.create` | `work_item_id`, `content` | Añade un comentario |
| `comments.list` | `work_item_id` | Lista los comentarios |
| `comments.delete` | `comment_id` | Elimina un comentario |
| `files.upload` | `filename`, `content_base64` | Sube un archivo |

## Próximos Pasos

- [Estados del Flujo de Trabajo](#workflow) -- El ciclo de vida de las incidencias
- [Planificación de Sprints](#sprints) -- Organiza las incidencias en sprints
- [Etiquetas](#labels) -- Clasifica las incidencias

---

## Estados del Flujo de Trabajo {#workflow}

Cada incidencia de Sylvode tiene un **estado** que representa su posición en un flujo de trabajo. El tablero kanban muestra una columna por estado.

Sylvode incluye un flujo de trabajo del sistema integrado con cuatro estados y admite flujos de trabajo personalizados. El flujo de trabajo que se aplica a un proyecto -- su **flujo de trabajo efectivo** -- se resuelve a partir del proyecto, después del espacio de trabajo y, por último, del valor predeterminado del sistema.

### Estados Integrados

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> DN["Done"]
```

| Estado | Clave | Categoría | Inicial | Final |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `active` | sí | no |
| Todo | `todo` | `active` | no | no |
| In Progress | `in_progress` | `active` | no | no |
| Done | `done` | `done` | no | sí |

El flujo de trabajo predeterminado del sistema no se puede modificar. Para cambiar los estados, crea un flujo de trabajo personalizado. Su categoría `done` la establece la migración que lo crea; los estados que tú crees eligen entre las categorías indicadas en [Flujos de Trabajo Personalizados](#custom-workflows).

### Cambios de Estado

La API solo comprueba que el nuevo estado pertenezca al flujo de trabajo efectivo del proyecto; no restringe qué estado puede seguir a cuál. Cualquier estado se puede establecer desde cualquier otro.

Si se envía un estado que no forma parte del flujo de trabajo efectivo, la solicitud se rechaza con un envoltorio de error cuyo `code` es `400` y cuyo mensaje enumera los estados permitidos (`state must be one of: ...`).

### Flujos de Trabajo Personalizados {#custom-workflows}

El flujo de trabajo efectivo de un proyecto se resuelve en este orden:

```
Project workflow  >  Workspace workflow  >  System default
```

Los flujos de trabajo se crean por espacio de trabajo y se asignan a proyectos; la API REST no tiene ningún endpoint que asigne un flujo de trabajo a todo un espacio de trabajo. Los flujos de trabajo personalizados se guardan en las tablas `workflows` y `workflow_states` (migración `0024_workflow_config.sql`).

Cada estado tiene estas propiedades:

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `key` | string | Identificador legible por máquina (por ejemplo, `in_review`), único dentro del flujo de trabajo |
| `display_name` | string | Nombre legible (por ejemplo, "In Review") |
| `category` | string | `unstarted`, `active`, `completed` o `cancelled` (por defecto `active`) |
| `position` | integer | Orden de visualización, único dentro del flujo de trabajo |
| `color` | string | Color de la insignia del estado |
| `is_initial` | boolean | Si es el estado predeterminado de las incidencias nuevas |
| `is_terminal` | boolean | Si este estado representa la finalización |

#### Crear un Flujo de Trabajo Personalizado mediante la API

**Paso 1 -- Crea un flujo de trabajo en el espacio de trabajo:**

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/workflows \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Engineering Flow",
    "description": "Adds review and QA states"
  }'
```

**Paso 2 -- Añade estados al flujo de trabajo:**

```bash
curl -X POST http://localhost:8081/api/v1/workflows/<workflow_id>/states \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "key": "in_review",
    "display_name": "In Review",
    "category": "active",
    "position": 4,
    "color": "#f59e0b",
    "is_initial": false,
    "is_terminal": false
  }'
```

**Paso 3 -- Asigna el flujo de trabajo a un proyecto:**

```bash
curl -X PUT http://localhost:8081/api/v1/projects/<project_id>/workflow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"workflow_id": "<workflow_id>"}'
```

Enviar `"workflow_id": null` elimina el flujo de trabajo propio del proyecto, de modo que vuelve a aplicarse el del espacio de trabajo o el del sistema.

#### Endpoints de Flujos de Trabajo

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/workflows` | Crea un flujo de trabajo (`name`, `description` opcional) |
| GET | `/api/v1/workspaces/{workspace_id}/workflows` | Lista los flujos de trabajo |
| GET / PUT / DELETE | `/api/v1/workflows/{workflow_id}` | Lee, actualiza o elimina un flujo de trabajo |
| GET / POST | `/api/v1/workflows/{workflow_id}/states` | Lista o añade estados |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | Reordena los estados (`state_ids`) |
| PUT / DELETE | `/api/v1/workflow-states/{state_id}` | Actualiza o elimina un estado |
| PUT | `/api/v1/projects/{project_id}/workflow` | Asigna un flujo de trabajo a un proyecto (`workflow_id`) |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | Lee el flujo de trabajo efectivo del proyecto |

La interfaz web gestiona los flujos de trabajo en **Workspace → Workflows**.

#### Ejemplo: Flujo de Trabajo de Ingeniería con 6 Estados

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> IR["In Review"]
    IR --> QA["QA"]
    QA --> DN["Done"]
```

| Estado | Clave | Categoría | Inicial | Final |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `unstarted` | sí | no |
| Todo | `todo` | `unstarted` | no | no |
| In Progress | `in_progress` | `active` | no | no |
| In Review | `in_review` | `active` | no | no |
| QA | `qa` | `active` | no | no |
| Done | `done` | `completed` | no | sí |

### Tablero Kanban

La vista **Board** del proyecto muestra las incidencias como tarjetas en una columna por cada estado del flujo de trabajo efectivo, en el orden de los estados. `GET /api/v1/projects/{project_id}/board` devuelve los datos del tablero.

### Actualizar el Estado mediante la API

```bash
# Move an issue to "in_progress"
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"state": "in_progress"}'
```

### Actualizar el Estado mediante MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.update",
    "arguments": {
      "work_item_id": "<issue_uuid>",
      "state": "in_progress"
    }
  }
}
```

### Niveles de Prioridad

| Prioridad | Valor |
|----------|-------|
| Baja | `low` |
| Media | `medium` (predeterminada) |
| Alta | `high` |
| Urgente | `urgent` |

### Próximos Pasos

- [Planificación de Sprints](#sprints) -- Organiza las incidencias en sprints
- [Etiquetas](#labels) -- Clasifica las incidencias
- [Descripción General de las Incidencias](/es/sylvode/issues/) -- Campos de una incidencia

---

## Gestión de Sprints {#sprints}

Los sprints son iteraciones de duración fija para organizar el trabajo y hacer su seguimiento. Cada sprint pertenece a un proyecto y tiene un nombre, fechas opcionales y un estado. En la interfaz web, los sprints se gestionan en la vista **Cycles** del proyecto.

### Crear un Sprint

#### Mediante la API

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/sprints \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Sprint 1",
    "start_date": "2026-03-24",
    "end_date": "2026-04-07"
  }'
```

#### Mediante MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "sprints.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "name": "Sprint 1",
      "start_date": "2026-03-24",
      "end_date": "2026-04-07"
    }
  }
}
```

### Campos de un Sprint

| Campo | Nombre en la API | Obligatorio | Descripción |
|-------|----------|----------|-------------|
| Nombre | `name` | Sí | Nombre del sprint (por ejemplo, "Sprint 1") |
| Descripción | `description` | No | Objetivo o notas del sprint |
| Fecha de inicio | `start_date` | No | Fecha de inicio del sprint |
| Fecha de fin | `end_date` | No | Fecha de fin del sprint |
| Estado | `status` | No | `planned` (predeterminado), `active`, `completed` o `cancelled` |

El estado se establece de forma explícita al crear o actualizar un sprint. Cambiar el estado de un sprint a `active` emite el evento de webhook `sprint.started`, y cambiarlo a `completed` emite `sprint.completed`.

### Asignar Incidencias a Sprints

Establece el `sprint_id` de la incidencia:

```bash
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"sprint_id": "<sprint_uuid>"}'
```

Las herramientas MCP `work_items.create` y `work_items.update` también aceptan `sprint_id`.

### Endpoints de Sprints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/v1/projects/{project_id}/sprints` | Crea un sprint |
| GET | `/api/v1/projects/{project_id}/sprints` | Lista los sprints del proyecto |
| PUT | `/api/v1/sprints/{id}` | Actualiza un sprint, incluido su estado |
| DELETE | `/api/v1/sprints/{id}` | Elimina un sprint |

### Flujo de Planificación de Sprints

Un ciclo típico:

1. **Crea el sprint** con fechas de inicio y fin; empieza en `planned`.
2. **Revisa el backlog** y establece `sprint_id` en las incidencias que quieras incluir.
3. **Fija prioridades y responsables** para las incidencias del sprint.
4. **Inicia el sprint** cambiando su estado a `active`.
5. **Sigue el progreso** en el tablero.
6. **Completa el sprint** cambiando su estado a `completed`.

### Herramientas MCP

| Herramienta | Parámetros obligatorios | Descripción |
|------|---------------------|-------------|
| `sprints.list` | `project_id` | Lista los sprints de un proyecto |
| `sprints.create` | `project_id`, `name` | Crea un sprint; `description`, `start_date`, `end_date` y `status` opcionales |
| `sprints.update` | `sprint_id` | Actualiza el nombre, las fechas o el estado |
| `sprints.delete` | `sprint_id` | Elimina un sprint |

La CLI ofrece `sylvode sprints list --project <PROJECT>`.

### Próximos Pasos

- [Estados del Flujo de Trabajo](#workflow) -- Estados de las incidencias
- [Etiquetas](#labels) -- Clasifica las incidencias
- [Descripción General de las Incidencias](/es/sylvode/issues/) -- Campos de una incidencia

---

## Etiquetas {#labels}

Las etiquetas sirven para clasificar y filtrar incidencias. Cada etiqueta tiene un nombre, un color y una descripción opcional. Las etiquetas pertenecen a un **espacio de trabajo**: todos los proyectos del espacio de trabajo pueden usarlas, y al listar las etiquetas de un proyecto se obtienen las de su espacio de trabajo.

### Crear Etiquetas

#### Mediante la API

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/labels \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "bug",
    "color": "#ef4444",
    "description": "Something is not working"
  }'
```

`name` es obligatorio; `color` y `description` son opcionales.

#### Mediante MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "labels.create",
    "arguments": {
      "name": "bug",
      "color": "#ef4444"
    }
  }
}
```

### Esquemas de Etiquetas de Ejemplo

Son solo sugerencias; Sylvode no crea ninguna etiqueta por ti.

#### Por Tipo

| Etiqueta | Color | Descripción |
|-------|-------|-------------|
| `bug` | `#ef4444` (rojo) | Algo está roto |
| `feature` | `#3b82f6` (azul) | Solicitud de nueva funcionalidad |
| `enhancement` | `#8b5cf6` (morado) | Mejora de una funcionalidad existente |
| `documentation` | `#06b6d4` (cian) | Actualizaciones de la documentación |
| `refactor` | `#f59e0b` (ámbar) | Refactorización de código |

#### Por Prioridad

| Etiqueta | Color | Descripción |
|-------|-------|-------------|
| `P0-critical` | `#dc2626` (rojo) | Producción caída |
| `P1-high` | `#ea580c` (naranja) | Una funcionalidad importante está rota |
| `P2-medium` | `#eab308` (amarillo) | Problema no crítico |
| `P3-low` | `#22c55e` (verde) | Estaría bien tenerlo |

### Añadir Etiquetas a Incidencias

#### Mediante la API

```bash
# Add one label to an issue
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/<label_id> \
  -H "Authorization: Bearer <token>"

# Add several labels at once
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/batch \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"label_ids": ["<label_uuid>", "<label_uuid>"]}'
```

#### Mediante MCP

| Herramienta | Parámetros obligatorios | Descripción |
|------|---------------------|-------------|
| `work_items.add_label` | `work_item_id`, `label_id` | Añade una etiqueta |
| `work_items.add_labels` | `work_item_id`, `label_ids` | Añade varias etiquetas |
| `work_items.remove_label` | `work_item_id`, `label_id` | Quita una etiqueta |
| `work_items.list_labels` | `work_item_id` | Lista las etiquetas de una incidencia |

### Endpoints de Etiquetas

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/labels` | Crea una etiqueta |
| GET | `/api/v1/workspaces/{workspace_id}/labels` | Lista las etiquetas del espacio de trabajo |
| GET | `/api/v1/projects/{project_id}/labels` | Lista las etiquetas disponibles para un proyecto |
| PUT | `/api/v1/labels/{id}` | Actualiza una etiqueta |
| DELETE | `/api/v1/labels/{id}` | Elimina una etiqueta |
| GET | `/api/v1/issues/{issue_id}/labels` | Lista las etiquetas de una incidencia |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | Añade una etiqueta a una incidencia |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | Añade varias etiquetas (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | Quita una etiqueta de una incidencia |

### Herramientas MCP de Gestión de Etiquetas

| Herramienta | Parámetros obligatorios | Descripción |
|------|---------------------|-------------|
| `labels.list` | -- | Lista las etiquetas del espacio de trabajo |
| `labels.list_by_project` | `project_id` | Lista las etiquetas disponibles para un proyecto |
| `labels.create` | `name` | Crea una etiqueta; `color` es opcional |
| `labels.update` | `label_id` | Actualiza el nombre, el color o la descripción |
| `labels.delete` | `label_id` | Elimina una etiqueta |

La CLI ofrece `sylvode labels list [--project <PROJECT>]`.

### Próximos Pasos

- [Descripción General de las Incidencias](/es/sylvode/issues/) -- Campos de una incidencia
- [Estados del Flujo de Trabajo](#workflow) -- Ciclo de vida de las incidencias
- [Planificación de Sprints](#sprints) -- Organiza en sprints las incidencias etiquetadas
