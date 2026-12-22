---
title: Descripción General de la API REST
description: Sylvode expone una API REST bajo /api/v1 para espacios de trabajo, proyectos, incidencias, gobernanza, formularios, Flow y más. Envoltorio de respuesta, códigos de error, paginación y comprobaciones de salud.
---
# Descripción General de la API REST

Sylvode proporciona una API REST construida con **Rust** y **Axum**. Todas las rutas viven bajo `/api/v1`, además de `/health` y `/ready`, que no llevan versión. Las solicitudes y respuestas son JSON, y las solicitudes se autentican con un token de acceso JWT o con un token de bot del espacio de trabajo.

## URL Base

```
http://localhost:8081/api/v1
```

`8081` es el puerto de la API que publica el stack de compose incluido y también el puerto de escucha predeterminado de la propia API. El nginx del frontend redirige `/api` a la API, así que detrás del frontend la misma API está disponible en `http://localhost:3000/api/v1`; los despliegues de producción suelen exponerla a través de la URL del frontend.

## Formato de Respuesta

Las respuestas usan un único envoltorio JSON.

### Éxito

```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

### Error

```json
{
  "code": 400,
  "message": "Detailed error description"
}
```

::: warning Estado HTTP
Los errores se comunican en el envoltorio. El estado HTTP de una respuesta de la API es `200` tanto en los éxitos como en los errores, así que comprueba `code` en lugar del estado HTTP.
:::

Códigos de error del envoltorio:

| Código | Significado |
|------|---------|
| 400 | Solicitud incorrecta (error de validación) |
| 401 | No autorizado (token ausente o no válido) |
| 403 | Prohibido (permisos insuficientes) |
| 404 | No encontrado |
| 409 | Conflicto (por ejemplo, un correo electrónico que ya está registrado) |
| 500 | Error interno o de base de datos |

Flow y otros endpoints más recientes añaden al envoltorio de error una cadena estable `error_code` y, cuando procede, un objeto `details`.

## Categorías de la API

Todas las rutas son relativas a `/api/v1`:

| Categoría | Rutas | Descripción |
|----------|-------|-------------|
| [Autenticación](#authentication) | `/auth/*` | Registro, inicio de sesión, renovación, cierre de sesión, usuario actual |
| Administración | `/admin/*` | Gestión de usuarios y estadísticas (administradores del sistema) |
| Espacios de trabajo y miembros | `/workspaces`, `/workspaces/{id}/members`, `/workspaces/{id}/users` | Espacios de trabajo, miembros, búsqueda de usuarios |
| Tokens de bot | `/workspaces/{id}/bots`, `/workspaces/{id}/bot-operation-logs` | Gestión de tokens de bot y registros de operaciones |
| Proyectos | `/workspaces/{id}/projects`, `/projects/{id}` | CRUD de proyectos, recursos, contexto, plugins |
| Incidencias | `/projects/{id}/issues`, `/issues/{id}`, `/issues/by-identifier/{identifier}` | CRUD de incidencias, comentarios, etiquetas, actividades |
| Tablero | `/projects/{id}/board` | Datos del tablero kanban |
| Flujos de trabajo | `/workspaces/{id}/workflows`, `/workflows/*`, `/workflow-states/*` | Flujos de trabajo personalizados |
| Sprints | `/projects/{id}/sprints`, `/sprints/{id}` | CRUD de sprints |
| Etiquetas | `/workspaces/{id}/labels`, `/labels/{id}` | CRUD de etiquetas |
| Búsqueda | `/search` | Búsqueda por subcadena en incidencias, proyectos y comentarios |
| Gobernanza | `/proposals/*`, `/decisions/*`, `/governance/*`, `/trust-scores/*`, `/vetoers`, `/impact-reviews/*`, `/proposal-templates/*` | Centro de gobernanza |
| IA | `/projects/{id}/ai-participants/*`, `/projects/{id}/ai/tasks`, `/ai/callbacks/*` | Participantes de IA, tareas y callbacks |
| Formularios | `/forms/*`, `/form-records/*`, `/form-views/*`, `/form-attachments/*` | Formularios universales |
| Flow | `/workspaces/{id}/features/flow`, `/flow/*`, `/collab/*` | Objetos de Flow y colaboración |
| Archivos | `/upload`, `/uploads/*` | Subida y descarga de archivos |
| Webhooks | `/workspaces/{id}/webhooks/*` | CRUD de webhooks y registros de entrega |
| Notificaciones | `/notifications/*` | Notificaciones dentro de la aplicación |

Consulta la [Referencia de Endpoints](#endpoints) para ver los endpoints de los módulos principales.

## Tipo de Contenido

Las solicitudes `POST`, `PUT` y `PATCH` envían `Content-Type: application/json`, salvo las subidas de archivos, que usan `multipart/form-data`.

## Paginación

Los endpoints de listado paginados aceptan `page` y `per_page`:

```bash
curl "http://localhost:8081/api/v1/projects/<id>/issues?page=1&per_page=20" \
  -H "Authorization: Bearer <token>"
```

Para las incidencias, `per_page` vale 15 por defecto y está limitado a 100.

## Búsqueda

El endpoint de búsqueda encuentra incidencias, proyectos y comentarios mediante coincidencia de subcadenas sin distinguir mayúsculas y minúsculas:

```bash
curl "http://localhost:8081/api/v1/search?q=authentication" \
  -H "Authorization: Bearer <token>"
```

## Comprobaciones de Salud

Dos endpoints no requieren autenticación:

```bash
# Liveness: {"code":0,"message":"success","data":{"status":"ok","service":"api"}}
curl http://localhost:8081/health

# Readiness: pings the database
curl http://localhost:8081/ready
```

## Próximos Pasos

- [Autenticación](#authentication) -- Autenticación JWT y tokens de bot
- [Referencia de Endpoints](#endpoints) -- Lista de endpoints
- [Servidor MCP](/es/sylvode/mcp-server/) -- Interfaz pensada para IA con 140 herramientas

---

## Autenticación {#authentication}

Sylvode usa **tokens JWT de acceso y de renovación** para los usuarios y **tokens de bot** para los asistentes de IA, el servidor MCP, la CLI `sylvode` y otras automatizaciones.

### Autenticación de Usuarios (JWT)

#### Registrarse

`POST /api/v1/auth/register` recibe `email`, `name` y `password` (al menos 8 caracteres):

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "Jane Doe",
    "password": "SecurePassword123"
  }'
```

Respuesta:

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "Jane Doe",
      "role": "admin"
    },
    "tokens": {
      "access_token": "eyJ...",
      "refresh_token": "eyJ...",
      "token_type": "Bearer",
      "access_expires_in": 1296000,
      "refresh_expires_in": 1728000
    }
  }
}
```

La respuesta también establece los tokens de acceso y de renovación como cookies.

::: tip Quién puede registrarse
Mientras la base de datos no tenga usuarios, el registro está abierto y la nueva cuenta recibe el rol de sistema `admin`. A partir de entonces, la petición debe incluir el token de acceso de un administrador del sistema y la nueva cuenta recibe el rol `user`. La interfaz web no tiene página de registro; los administradores crean las cuentas en **Admin → Users**.
:::

#### Iniciar Sesión

```bash
curl -X POST http://localhost:8081/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123"
  }'
```

La respuesta tiene la misma forma que la del registro: `user` con su `role`, y `tokens`. Los usuarios bot no pueden iniciar sesión.

#### Uso del Token de Acceso

Envía el token de acceso en la cabecera `Authorization`:

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/workspaces
```

#### Renovación del Token

Cuando el token de acceso caduque, usa el token de renovación para obtener un nuevo par. El token de renovación puede enviarse en el cuerpo o, desde un navegador, como la cookie `refresh_token`:

```bash
curl -X POST http://localhost:8081/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "eyJ..."}'
```

#### Usuario Actual

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/auth/me
```

Devuelve el usuario actual, incluido su `role` (`admin` o `user`).

### Configuración de Tokens

La firma y la duración de los tokens se configuran en la sección `[auth]` del archivo de configuración, no en variables de entorno:

| Clave | Valor predeterminado | Descripción |
|-----|---------|-------------|
| `jwt_secret` | ninguno; **obligatorio** | Firma todos los tokens de acceso y de renovación. Al menos 16 caracteres; se recomiendan 64 caracteres hexadecimales |
| `access_ttl_seconds` | `1296000` (15 días) | Duración del token de acceso |
| `refresh_ttl_seconds` | `1728000` (20 días) | Duración del token de renovación |

```toml
[auth]
jwt_secret = "<output of openssl rand -hex 32>"
access_ttl_seconds = 86400
refresh_ttl_seconds = 1728000
```

::: danger Seguridad en producción
Genera `jwt_secret` con `openssl rand -hex 32` y mantenlo en secreto. Rotarlo invalida todos los tokens emitidos. Los valores de ejemplo se rechazan al arrancar.
:::

### Autenticación con Token de Bot

Los tokens de bot autentican a los asistentes de IA y a las herramientas automatizadas. Pertenecen a un espacio de trabajo y usan el prefijo `opr_`.

#### Crear Tokens de Bot

Los propietarios y administradores del espacio de trabajo crean tokens de bot en la interfaz web (**Workspace → Members**) o mediante la API:

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "rest"}'
```

La respuesta contiene el `token` sin procesar una sola vez.

#### Uso de Tokens de Bot

Los tokens de bot se envían igual que los tokens de acceso:

```bash
curl -H "Authorization: Bearer opr_abc123..." \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

#### Propiedades del Token de Bot

| Propiedad | Descripción |
|----------|-------------|
| Prefijo | `opr_` |
| Ámbito | Un espacio de trabajo |
| Permisos | `read` (métodos HTTP seguros; el valor predeterminado), `write` (añade los métodos no seguros), `admin` (además cuenta como administrador del espacio de trabajo) |
| Superficie de transporte | `rest` (predeterminado), `mcp_http`, `mcp_sse`, `mcp_stdio`, `cli` o `cli_tools_call`; el token se rechaza en cualquier otro transporte |
| Caducidad | `expires_at` opcional |
| Identidad | Crea un usuario bot; las acciones se registran a nombre de ese bot |

Los tokens creados en la interfaz web usan la superficie `rest`. Para el servidor MCP y la CLI, consulta [Tokens de Bot](/es/sylvode/workspace/#bot-tokens).

### Resumen de Endpoints de Autenticación

| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/api/v1/auth/register` | POST | Crear una cuenta; abierto mientras no exista ningún usuario, después requiere el token de un administrador del sistema |
| `/api/v1/auth/login` | POST | Iniciar sesión y obtener tokens |
| `/api/v1/auth/refresh` | POST | Renovar el par de tokens |
| `/api/v1/auth/logout` | POST | Cerrar sesión |
| `/api/v1/auth/me` | GET | Usuario actual |
| `/api/v1/auth/me/profile` | PUT | Actualizar nombre, email y avatar |
| `/api/v1/auth/me/password` | PUT | Cambiar la contraseña |
| `/api/v1/auth/me/preferences` | GET, PUT | Preferencias de notificación |

### Próximos Pasos

- [Referencia de Endpoints](#endpoints) -- Lista de endpoints
- [Servidor MCP](/es/sylvode/mcp-server/) -- Tokens de bot con MCP
- [Miembros y Permisos](/es/sylvode/workspace/#members) -- Roles

---

## Referencia de Endpoints de API {#endpoints}

Esta página enumera los endpoints de los módulos principales. Todas las rutas están bajo `/api/v1` salvo que se indique lo contrario, y todas requieren autenticación excepto donde se señala. Formularios, Flow, plugins, tipos de proyecto y plantillas de escenario tienen más endpoints que no se enumeran aquí; `apps/api/src/main.rs` registra todas las rutas.

Los parámetros de ruta se escriben como `{name}`.

### Autenticación

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| POST | `/api/v1/auth/register` | Crear una cuenta; abierto solo mientras no exista ningún usuario | Token de administrador después de la primera cuenta |
| POST | `/api/v1/auth/login` | Iniciar sesión y recibir tokens | No |
| POST | `/api/v1/auth/refresh` | Renovar el par de tokens | No (token de renovación) |
| POST | `/api/v1/auth/logout` | Cerrar sesión | -- |
| GET | `/api/v1/auth/me` | Usuario actual | Sí |
| PUT | `/api/v1/auth/me/profile` | Actualizar el perfil | Sí |
| PUT | `/api/v1/auth/me/password` | Cambiar la contraseña | Sí |
| GET, PUT | `/api/v1/auth/me/preferences` | Preferencias de notificación | Sí |

### Espacios de Trabajo

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/workspaces` | Listar los espacios de trabajo del usuario |
| POST | `/api/v1/workspaces` | Crear un espacio de trabajo (`slug`, `name`) |
| GET | `/api/v1/workspaces/{id}` | Obtener un espacio de trabajo |
| PUT | `/api/v1/workspaces/{id}` | Actualizar un espacio de trabajo |
| DELETE | `/api/v1/workspaces/{id}` | Eliminar un espacio de trabajo |
| GET | `/api/v1/workspaces/{workspace_id}/activities` | Feed de actividad del espacio de trabajo |

### Miembros del Espacio de Trabajo

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | Listar miembros |
| POST | `/api/v1/workspaces/{workspace_id}/members` | Añadir un miembro (`user_id`, `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Cambiar el rol de un miembro |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Eliminar un miembro |
| GET | `/api/v1/workspaces/{workspace_id}/users` | Buscar usuarios para añadir |

### Tokens de Bot

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/bots` | Listar tokens de bot |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | Crear un token de bot |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | Revocar un token de bot |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | Registros de operaciones de bots |

### Proyectos

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/projects` | Listar proyectos |
| POST | `/api/v1/workspaces/{workspace_id}/projects` | Crear un proyecto |
| GET | `/api/v1/projects/{id}` | Obtener un proyecto |
| PUT | `/api/v1/projects/{id}` | Actualizar un proyecto |
| DELETE | `/api/v1/projects/{id}` | Eliminar un proyecto |
| GET | `/api/v1/projects/{project_id}/activities` | Feed de actividad del proyecto |
| GET | `/api/v1/projects/{project_id}/board` | Datos del tablero kanban |
| GET | `/api/v1/export/project/{id}` | Exportar un proyecto |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | Importar un proyecto |

### Incidencias (Elementos de Trabajo)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/issues` | Listar incidencias (`page`, `per_page`, `state`, `assignee_id`, `priority`, `label_ids`, `sort_by`, `sort_order`) |
| POST | `/api/v1/projects/{project_id}/issues` | Crear una incidencia |
| GET | `/api/v1/issues/{id}` | Obtener una incidencia por UUID |
| GET | `/api/v1/issues/by-identifier/{identifier}` | Obtener una incidencia por identificador, por ejemplo `API-42` |
| PUT | `/api/v1/issues/{id}` | Actualizar una incidencia |
| DELETE | `/api/v1/issues/{id}` | Eliminar una incidencia |
| GET | `/api/v1/issues/{issue_id}/activities` | Feed de actividad de la incidencia |
| GET | `/api/v1/my/issues` | Incidencias del usuario actual |

#### Campos de la Incidencia (Crear/Actualizar)

```json
{
  "title": "string (required on create)",
  "description": "string",
  "state": "a state key of the project's effective workflow",
  "priority": "low | medium | high | urgent",
  "assignee_id": "uuid",
  "sprint_id": "uuid",
  "due_at": "date-time"
}
```

### Comentarios

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/issues/{issue_id}/comments` | Listar los comentarios de una incidencia |
| POST | `/api/v1/issues/{issue_id}/comments` | Crear un comentario (`content`, `mentions` opcional) |
| PUT | `/api/v1/comments/{id}` | Actualizar un comentario |
| DELETE | `/api/v1/comments/{id}` | Eliminar un comentario |

### Etiquetas

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/labels` | Listar las etiquetas del espacio de trabajo |
| POST | `/api/v1/workspaces/{workspace_id}/labels` | Crear una etiqueta |
| GET | `/api/v1/projects/{project_id}/labels` | Etiquetas disponibles para un proyecto |
| PUT | `/api/v1/labels/{id}` | Actualizar una etiqueta |
| DELETE | `/api/v1/labels/{id}` | Eliminar una etiqueta |
| GET | `/api/v1/issues/{issue_id}/labels` | Listar las etiquetas de una incidencia |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | Añadir una etiqueta a una incidencia |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | Añadir varias etiquetas (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | Quitar una etiqueta de una incidencia |

### Sprints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/sprints` | Listar sprints |
| POST | `/api/v1/projects/{project_id}/sprints` | Crear un sprint |
| PUT | `/api/v1/sprints/{id}` | Actualizar un sprint |
| DELETE | `/api/v1/sprints/{id}` | Eliminar un sprint |

### Flujos de Trabajo

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET, POST | `/api/v1/workspaces/{workspace_id}/workflows` | Listar o crear flujos de trabajo |
| GET, PUT, DELETE | `/api/v1/workflows/{workflow_id}` | Leer, actualizar o eliminar un flujo de trabajo |
| GET, POST | `/api/v1/workflows/{workflow_id}/states` | Listar o añadir estados |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | Reordenar estados |
| PUT, DELETE | `/api/v1/workflow-states/{state_id}` | Actualizar o eliminar un estado |
| PUT | `/api/v1/projects/{project_id}/workflow` | Asignar un flujo de trabajo a un proyecto |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | El flujo de trabajo efectivo del proyecto |

### Propuestas

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/proposals` | Listar propuestas (`status`, `proposal_type`, `domain`, `page`, `per_page`, `sort`) |
| POST | `/api/v1/proposals` | Crear una propuesta |
| GET, PATCH, DELETE | `/api/v1/proposals/{id}` | Leer, actualizar o eliminar una propuesta (actualizar y eliminar solo en `draft`) |
| POST | `/api/v1/proposals/{id}/submit` | Enviar un borrador (autor) |
| POST | `/api/v1/proposals/{id}/start-voting` | Iniciar la votación (autor) |
| POST | `/api/v1/proposals/{id}/archive` | Archivar (autor o administrador) |
| GET, POST | `/api/v1/proposals/{id}/votes` | Listar votos o emitir un voto (`choice`, `reason`) |
| DELETE | `/api/v1/proposals/{id}/votes/mine` | Retirar tu voto |
| GET, POST | `/api/v1/proposals/{id}/comments` | Listar o añadir comentarios de la propuesta |
| GET, POST | `/api/v1/proposals/{id}/issues` | Listar o vincular incidencias |
| DELETE | `/api/v1/proposals/{proposal_id}/issues/{issue_id}` | Desvincular una incidencia |
| GET | `/api/v1/proposals/{id}/decision` | La decisión de la propuesta |
| GET | `/api/v1/proposals/{id}/timeline`, `/api/v1/proposals/{id}/chain` | Cronología y cadena |

### Veto

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET, POST, DELETE | `/api/v1/proposals/{id}/veto` | Leer, ejercer o retirar un veto |
| POST | `/api/v1/proposals/{id}/veto/escalation` | Escalar un veto (autor de la propuesta) |
| POST | `/api/v1/proposals/{id}/veto/escalation/vote` | Votar sobre una escalada (`overturn`) |
| GET, POST, DELETE | `/api/v1/vetoers` | Listar, conceder o revocar vetadores |

### Gobernanza y Decisiones

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET, PUT | `/api/v1/governance/config` | Configuración de gobernanza por proyecto (`project_id`) |
| GET | `/api/v1/governance/audit-logs` | Registros de auditoría de gobernanza |
| GET | `/api/v1/decisions` | Listar decisiones |
| GET | `/api/v1/decisions/{id}` | Obtener una decisión |
| GET | `/api/v1/decisions/analytics` | Analíticas de decisiones |
| GET, POST, PATCH, DELETE | `/api/v1/proposals/{id}/impact-review` | Revisión de impacto de una propuesta |
| GET | `/api/v1/impact-reviews` | Listar revisiones de impacto |
| GET, POST, PUT, DELETE | `/api/v1/proposal-templates`, `/api/v1/proposal-templates/{id}` | Plantillas de propuesta |

### Puntuaciones de Confianza

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/trust-scores` | Listar puntuaciones de confianza |
| GET | `/api/v1/trust-scores/{user_id}` | Puntuaciones de confianza de un usuario |
| GET | `/api/v1/trust-scores/{user_id}/history` | Historial de puntuaciones de un usuario |
| GET | `/api/v1/trust-scores/{user_id}/{domain}` | Puntuación de un usuario en un dominio |
| GET, POST | `/api/v1/trust-scores/appeals` | Listar o presentar apelaciones (`log_id`, `reason`) |
| GET, PATCH, DELETE | `/api/v1/trust-scores/appeals/{id}` | Leer, revisar o eliminar una apelación |

### Participantes y Tareas de IA

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET, POST | `/api/v1/projects/{project_id}/ai-participants` | Listar o registrar participantes de IA |
| GET, PATCH, DELETE | `/api/v1/projects/{project_id}/ai-participants/{id}` | Leer, actualizar o eliminar un participante de IA |
| GET | `/api/v1/projects/{project_id}/ai-participants/{id}/stats` | Estadísticas del participante de IA |
| GET, POST | `/api/v1/projects/{project_id}/ai/tasks` | Listar o crear tareas de IA |
| POST | `/api/v1/ai/callbacks/task/{task_id}/progress` | Informar del progreso de una tarea |
| POST | `/api/v1/ai/callbacks/task/{task_id}/complete` | Completar una tarea |
| POST | `/api/v1/ai/callbacks/task/{task_id}/fail` | Marcar una tarea como fallida |

### Subida de Archivos

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/v1/upload` | Subir un archivo (`multipart/form-data`, campo `file`, como máximo 50 MB) |
| GET | `/api/v1/uploads/{file_name}` | Descargar un archivo subido |

Extensiones aceptadas: `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`.

### Webhooks

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/webhooks` | Listar webhooks |
| POST | `/api/v1/workspaces/{workspace_id}/webhooks` | Crear un webhook (`url`, `events`; opcionales `name`, `secret`, `active`, `bot_user_id`) |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Obtener un webhook |
| PATCH | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Actualizar un webhook |
| DELETE | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Eliminar un webhook |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` | Registros de entregas |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries/{delivery_id}` | Un registro de entrega |

`events` acepta exactamente estos 14 nombres: `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`. Consulta [Webhooks del espacio de trabajo](/es/sylvode/workspace/#webhooks).

### Notificaciones

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/notifications` | Listar notificaciones |
| GET | `/api/v1/notifications/unread-count` | Número de no leídas |
| PATCH o PUT | `/api/v1/notifications/{id}/read` | Marcar una como leída |
| PATCH o PUT | `/api/v1/notifications/read-all` | Marcar todas como leídas |
| DELETE | `/api/v1/notifications/{id}` | Eliminar una notificación |

### Búsqueda

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/search?q=<query>` | Búsqueda por subcadena en incidencias, proyectos y comentarios (`type`, `limit`) |

### Administración

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET, POST | `/api/v1/admin/users` | Listar o crear usuarios (administrador del sistema) |
| GET, PUT, DELETE | `/api/v1/admin/users/{id}` | Leer, actualizar o eliminar un usuario (administrador del sistema) |
| PATCH | `/api/v1/admin/users/{id}/status` | Habilitar o deshabilitar un usuario |
| PUT | `/api/v1/admin/users/{id}/password` | Restablecer la contraseña de un usuario |
| GET | `/api/v1/admin/stats` | Estadísticas del sistema |

### Salud

Estas dos rutas están fuera de `/api/v1`.

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| GET | `/health` | Liveness | No |
| GET | `/ready` | Readiness, incluido un ping a la base de datos | No |

### Próximos Pasos

- [Autenticación](#authentication) -- Tokens
- [Descripción General de la API](/es/sylvode/api/) -- Formato de respuesta y convenciones
- [Servidor MCP](/es/sylvode/mcp-server/) -- Interfaz adaptada a la IA
