---
title: Servidor MCP
description: El servidor MCP de Sylvode expone 189 herramientas, 4 recursos estáticos y 22 plantillas de recursos sobre HTTP, stdio y SSE. Cada petición HTTP y SSE actúa como el propio bot del espacio de trabajo de quien llama.
---
# Servidor MCP

Sylvode incluye un **servidor MCP (Model Context Protocol)** integrado que permite a los asistentes de IA trabajar con proyectos, incidencias, sprints, etiquetas, comentarios, propuestas, formularios, plugins, objetos de Flow y más. Expone **189 herramientas**; el recuento y un hash de los nombres de herramientas ordenados están fijados en `apps/mcp-server/tool-registry-baseline.json` y se comprueban contra el registro en vivo.

El servidor es el binario `mcp-server` iniciado con `serve`. No mantiene conexión con la base de datos ni clave de firma: reenvía cada llamada a la API de Sylvode.

## Transportes

| Transporte | Comando | Endpoints |
|-----------|---------|-----------|
| **HTTP** | `mcp-server serve --transport http` | `POST /mcp/rpc`, `GET /sse`, `POST /messages`, `GET /health` |
| **stdio** | `mcp-server serve --transport stdio` | JSON-RPC en stdin/stdout |
| **SSE** | `mcp-server serve --transport sse` | `GET /sse`, `POST /messages`, `GET /health` -- sin `/mcp/rpc` |

El transporte y la dirección de escucha proceden de `mcp.transport` (por defecto `stdio`) y `mcp.bind_addr` (por defecto `127.0.0.1:8090`) en el archivo de configuración, o de `--transport` y `--bind-addr`, que sobrescriben el archivo. Solo el transporte HTTP sirve todos los endpoints en un único puerto. El stack de compose incluido ejecuta `serve --transport http --bind-addr 0.0.0.0:8090` y publica el puerto `8090`.

## Autenticación {#authentication}

**Una petición HTTP o SSE se realiza en nombre de quien la hace.** `/mcp/rpc`, `/sse` y `/messages` exigen `Authorization: Bearer <opr_ bot token>` y responden `401` a cualquier otra cosa; solo `/health` está abierto, para que las comprobaciones de salud sigan funcionando. El servidor reenvía sin cambios a la API el token que presentó la petición, y la API lo autentica, de modo que cada llamada la realiza un bot con nombre y el registro de auditoría anota ese bot. No hay un secreto de entrada compartido ni ningún ajuste que relaje esto.

El transporte stdio y la CLI no tienen cabecera por petición, así que actúan como `mcp.bot_token` del archivo de configuración.

Un token de bot pertenece a un espacio de trabajo, tiene el prefijo `opr_` y lleva permisos: `read` (métodos HTTP seguros), `write` (añade los métodos no seguros) y `admin` (además cuenta como administrador del espacio de trabajo). También está vinculado a una superficie de transporte, y la API lo rechaza en cualquier otra: usa `mcp_stdio` para un cliente stdio, y `mcp_http` o `mcp_sse` para un cliente de un servidor HTTP o SSE compartido. Los tokens creados en la interfaz web usan la superficie `rest`, así que crea los tokens MCP con `POST /api/v1/workspaces/{workspace_id}/bots` y un `transport_surface`; consulta [Tokens de Bot](/es/sylvode/workspace/#bot-tokens). El token sin procesar se muestra una sola vez, al crearlo.

## Configuración

El servidor lee la sección `[mcp]` de un archivo de configuración de Sylvode y ninguna variable de entorno:

```toml
[mcp]
api_url = "http://localhost:8081"     # default; use http://api:8080 inside the compose network
bot_token = "opr_your_token_here"     # required for stdio; unused by http and sse
workspace_id = "your-workspace-uuid"  # required
transport = "stdio"                   # stdio | http | sse
bind_addr = "127.0.0.1:8090"          # http and sse only
```

Consulta la [Referencia de Configuración](/es/sylvode/configuration/) para el archivo completo. `--api-url`, `--bot-token`, `--workspace-id`, `--transport` y `--bind-addr` sobrescriben el archivo; guarda el token en el archivo, porque otros procesos locales pueden leer un valor pasado en `argv`.

### Claude Desktop / Cursor / Codex (stdio)

```json
{
  "mcpServers": {
    "sylvode": {
      "command": "/path/to/mcp-server",
      "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
    }
  }
}
```

No hay bloque `env`. Usa una ruta `--config` absoluta: el valor predeterminado `config/sylvode.toml` es relativo al directorio de trabajo en el que el cliente MCP inicie el proceso.

### Clientes HTTP

Un único servidor compartido atiende a muchos clientes, y cada cliente envía **su propio** token de bot:

```json
{
  "mcpServers": {
    "sylvode": {
      "type": "http",
      "url": "http://localhost:8090/mcp/rpc",
      "headers": { "Authorization": "Bearer opr_your_own_workspace_bot_token" }
    }
  }
}
```

### Modo HTTP

```bash
# Start the MCP server
./target/release/mcp-server serve --config config/sylvode.toml --transport http --bind-addr 127.0.0.1:8090

# Health check (no token needed)
curl http://localhost:8090/health

# List the tools
curl -X POST http://localhost:8090/mcp/rpc \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Pasar `params.project_id` a `tools/list` devuelve el conjunto de herramientas filtrado según las capacidades de ese proyecto.

### Modo SSE

```bash
# 1. Open the stream; the first event names the session endpoint
curl -N -H "Accept: text/event-stream" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  http://localhost:8090/sse
# -> event: endpoint
# -> data: /messages?session_id=<uuid>

# 2. POST a request to that endpoint
curl -X POST "http://localhost:8090/messages?session_id=<uuid>" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"projects.list","arguments":{}}}'
# -> the response arrives on the stream as event: message
```

### Docker Compose

El `docker-compose.yml` incluido define el servicio así:

```yaml
mcp-server:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      APP_BIN: mcp-server
  command:
    - "/app/mcp-server"
    - "serve"
    - "--config"
    - "/app/config/sylvode.toml"
    - "--transport"
    - "http"
    - "--bind-addr"
    - "0.0.0.0:8090"
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_MCP_PORT:-8090}:8090"
  volumes:
    - ${SYLVODE_MCP_CONFIG_PATH:-./config/sylvode.compose.mcp.toml}:/app/config/sylvode.toml:ro
```

Su archivo de configuración solo contiene `[logging]` y `[mcp]`, sin URL de base de datos ni clave de firma.

## Herramientas (189)

Recuentos del registro por dominio:

| Dominio | Cantidad | Herramientas de ejemplo |
|--------|------:|---------------|
| Flow: objetos, Collections, registros, colaboración, entregas, feature flag | 38 | `objects.create`, `objects.reference`, `collections.query`, `records.create`, `collab.status`, `flow.feature_get` |
| Formularios universales (formularios, registros, vistas, permisos, versiones de esquema, adjuntos) | 33 | `forms.create`, `forms.update_schema`, `form_records.create`, `form_attachments.list` |
| Elementos de trabajo | 11 | `work_items.create`, `work_items.get_by_identifier`, `work_items.search` |
| Herramientas de escenario | 9 | `code.change_proposal.create`, `documents.review_risk`, `approval.request` |
| Proyectos | 5 | `projects.list`, `projects.create` |
| Etiquetas | 5 | `labels.create`, `labels.list_by_project` |
| Plugins | 5 | `plugins.install`, `plugins.invoke`, `plugin_invocations.list` |
| Propuestas y resultados de comprobaciones | 5 | `proposals.create`, `check_results.create` |
| Tipos de proyecto y recursos | 6 | `project_types.get`, `project_resources.create` |
| Importación de páginas heredadas | 4 | `legacy_pages.inventory`, `legacy_pages.import_preview` |
| Sprints | 4 | `sprints.create`, `sprints.update` |
| Comentarios | 3 | `comments.create`, `comments.list`, `comments.delete` |
| Contexto | 3 | `context.get_project`, `context.get_agent_policy` |
| Plantillas de escenario | 3 | `scenario_templates.list`, `scenario_templates.install` |
| Herramientas sueltas | 6 | `events.tail`, `files.upload`, `members.list`, `search.all`, `release.readiness.get`, `bot_operation_logs.list` |

La lista completa con los esquemas exactos de parámetros se genera a partir del código; no confíes en una transcripción. Obtenla con el binario `list-tools` (no necesita una API en ejecución) o con una llamada a `tools/list`:

```bash
cargo run --bin list-tools
```

### Herramientas de uso frecuente

| Herramienta | Parámetros obligatorios | Descripción |
|------|---------------------|-------------|
| `projects.list` | -- | Listar los proyectos del espacio de trabajo del bot |
| `projects.create` | `key`, `name` | Crear un proyecto; la clave solo puede contener letras mayúsculas y dígitos |
| `work_items.list` | `project_id` | Listar elementos de trabajo con filtros opcionales, paginados |
| `work_items.get` | `work_item_id` | Obtener un elemento de trabajo |
| `work_items.get_by_identifier` | `identifier` | Obtener un elemento de trabajo por identificador, por ejemplo `API-42` |
| `work_items.create` | `project_id`, `title` | Crear un elemento de trabajo; opcionales `state`, `priority`, `description`, `assignee_id`, `sprint_id`, `due_at`, `attachments` |
| `work_items.update` | `work_item_id` | Actualizar un elemento de trabajo |
| `work_items.search` | `query` | Buscar elementos de trabajo en los proyectos a los que tiene acceso quien llama |
| `comments.create` | `work_item_id`, `content` | Crear un comentario; se resuelven las `@mentions` del contenido |
| `labels.create` | `name` | Crear una etiqueta del espacio de trabajo; `color` es opcional |
| `sprints.create` | `project_id`, `name` | Crear un sprint |
| `proposals.create` | `title`, `content`, `project_id` | Crear una propuesta de gobernanza en estado de borrador |
| `files.upload` | `filename`, `content_base64` | Subir un archivo (como máximo 50 MB) y devolver su URL |
| `members.list` | -- | Listar los miembros del espacio de trabajo y sus roles |
| `search.all` | `query` | Buscar proyectos, elementos de trabajo y comentarios |

Los plugins no añaden entradas a `tools/list`; a la lógica de los plugins se accede mediante `plugins.invoke`.

## Recursos

`resources/list` devuelve cuatro recursos estáticos:

- `sylvode://skills/openpr-mcp`
- `sylvode://guides/agents`
- `sylvode://guides/workflows`
- `sylvode://scenario-templates`

`resources/templates/list` devuelve 22 plantillas de recursos, entre ellas recursos de proyecto, formulario, registro, plantilla de escenario e incidencia, y los recursos de Flow `sylvode://objects/{object_id}`, su historial y su esquema, los registros de Collection y el navegador del espacio de trabajo.

`resources/read` también acepta la forma heredada `openpr://` de cada URI. Devuelve el mismo cuerpo con `_meta.canonical_uri` establecido a la URI `sylvode://` y, para una lectura `openpr://`, `_meta.deprecation = {"replaced_by": "<sylvode:// URI>", "earliest_removal": "2.0"}`. Los endpoints de listado devuelven solo URI `sylvode://`.

## Cabeceras de Atribución

Cuando el servidor MCP o la CLI llaman a la API, envían `X-Sylvode-MCP-Tool` y `X-Sylvode-MCP-Surface`, además de las heredadas `X-OpenPR-MCP-Tool` y `X-OpenPR-MCP-Surface` con los mismos valores. La API acepta cualquiera de los dos conjuntos; si los valores de un mismo campo no coinciden, la petición se rechaza con el código de envoltorio `401`.

## Integración con Agentes

Para los agentes de programación, el repositorio proporciona:

- **AGENTS.md** (`apps/mcp-server/AGENTS.md`) -- patrones de flujo de trabajo y ejemplos de herramientas.
- **Paquete de skill** (`skills/openpr-mcp/SKILL.md`) -- una skill gobernada con plantillas de flujo de trabajo, que también se sirve como el recurso `sylvode://skills/openpr-mcp`.

Flujo de trabajo recomendado:

1. Lee `AGENTS.md` o el recurso de la skill para conocer la semántica de las herramientas.
2. Llama a `tools/list` en tiempo de ejecución para obtener las herramientas y esquemas actuales.
3. Sigue los patrones de flujo de trabajo: buscar, crear, etiquetar, comentar.

## Próximos Pasos

- [CLI](/es/sylvode/cli/) -- Comandos del espacio de trabajo de `sylvode` y `tools call`
- [Descripción General de la API](/es/sylvode/api/) -- API REST
- [Miembros y Permisos](/es/sylvode/workspace/#members) -- Tokens de bot
- [Configuración](/es/sylvode/configuration/) -- La sección `[mcp]`
