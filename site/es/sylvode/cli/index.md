---
title: Referencia de CLI
description: La herramienta de línea de comandos sylvode -- comandos de Flow y comandos del espacio de trabajo, opciones globales, configuración, formatos de salida y códigos de salida -- y los nombres heredados de la CLI de mcp-server.
---
# Referencia de CLI

`sylvode` es la herramienta de línea de comandos de Sylvode. Incluye dos familias de comandos:

- **Comandos de Flow** -- `features`, `objects`, `collections`, `records`, `collab`, `deliveries` -- para objetos de Flow, Collections, registros y diagnósticos de colaboración.
- **Comandos del espacio de trabajo** -- `projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools` -- para proyectos, incidencias y el resto del espacio de trabajo.

Cada comando se conecta a una API de Sylvode en ejecución; la CLI no guarda estado local. `sylvode` no tiene comando `serve`: el servidor MCP se inicia con `mcp-server serve` (consulta [Servidor MCP](/es/sylvode/mcp-server/)).

## Instalación

`sylvode` es un binario del paquete `mcp-server` del repositorio de Sylvode:

```bash
cargo build --release -p mcp-server --bin sylvode
# -> target/release/sylvode
```

`cargo build --workspace --release` lo compila junto con los demás binarios.

## Configuración

`sylvode` lee la sección `[mcp]` de un archivo de configuración de Sylvode y ninguna variable de entorno:

```toml
[mcp]
api_url = "http://localhost:8081"        # default: http://localhost:8081
bot_token = "opr_your_token_here"        # required: the CLI always acts as this bot
workspace_id = "your-workspace-uuid"     # required
```

El archivo es `config/sylvode.toml`, relativo al directorio de trabajo, salvo que `--config` indique otro. Si el archivo nuevo no existe, se usa un `config/openpr.toml` heredado, con un aviso de obsolescencia en stderr; si existen ambos, el comando falla hasta que `--config` seleccione uno.

La CLI presenta su token a través del transporte `cli`, y un token de bot solo funciona en la superficie de transporte para la que se creó. Crea el token con `POST /api/v1/workspaces/{workspace_id}/bots` y `"transport_surface": "cli"`; consulta [Tokens de Bot](/es/sylvode/workspace/#bot-tokens).

## Opciones Globales

| Opción | Descripción | Valor predeterminado |
|--------|-------------|---------|
| `--config <PATH>` | Archivo de configuración | `config/sylvode.toml` (con `config/openpr.toml` heredado como alternativa) |
| `--format <FORMAT>` | `json` (el contrato estable para máquinas) o `table` (una vista para personas) | `json` |
| `--api-url <API_URL>` | Sobrescribe `mcp.api_url` | -- |
| `--bot-token <BOT_TOKEN>` | Sobrescribe `mcp.bot_token` | -- |

Los comandos del espacio de trabajo aceptan además `--workspace-id <WORKSPACE_ID>`, que sobrescribe `mcp.workspace_id`. Para el token, es preferible el archivo de configuración: otros procesos locales pueden leer un valor pasado en `argv`.

Ejecuta `sylvode <COMMAND> --help` para ver las opciones de un comando. `sylvode` no tiene la opción `--version`.

## Salida y Códigos de Salida

Las dos familias siguen convenciones de salida distintas:

| | Comandos de Flow | Comandos del espacio de trabajo |
|---|---|---|
| Salida con `--format json` | Un envoltorio compacto `sylvode.cli.v1` con `schema_version`, `ok`, `command`, `data` o `error`, y `request_id` | El texto de la herramienta tal como lo devuelve la capa de herramientas MCP (el envoltorio de la API con formato legible), sin envoltorio `sylvode.cli.v1` |
| Fallo | Envoltorio de fallo en stdout | Mensaje en stderr, stdout vacío |
| Códigos de salida | La tabla completa de abajo | `0` éxito, `1` fallo, `2` argumentos no válidos |
| Selección del espacio de trabajo | `--workspace <ID>` por comando cuando el comando lo necesita | `--workspace-id` global, con `mcp.workspace_id` por defecto |
| Ruta de la petición | Directamente a la API REST | A través de la capa de herramientas MCP, incluidas sus comprobaciones de política de proyecto y la auditoría de herramientas |

Un éxito y un fallo de Flow tienen este aspecto:

```json
{"schema_version":"sylvode.cli.v1","ok":true,"command":"objects.get","data":{},"request_id":"uuid"}
{"schema_version":"sylvode.cli.v1","ok":false,"command":"objects.get","error":{"code":"not_found","message":"...","recoverable":false,"details":{}},"request_id":"uuid"}
```

Códigos de salida de los comandos de Flow:

| Código | Significado |
|-----:|---------|
| 0 | Éxito |
| 2 | Argumentos locales, JSON o archivo no válidos; no se envió ninguna petición |
| 3 | No autenticado |
| 4 | Prohibido, o la funcionalidad o la política están desactivadas |
| 5 | No encontrado |
| 6 | Estado obsoleto o en conflicto; vuelve a leer y reintenta |
| 7 | Protocolo o payload remoto no válido |
| 8 | Límite de cuota, frecuencia, tamaño o complejidad |
| 9 | Fallo temporal (drenaje, red, contención); se puede reintentar sin riesgo |
| 10 | Se ejecutó un comando de verificación o integridad y encontró una incoherencia |
| 11 | Rechazo permanente en el servidor; reintentar no sirve de nada |

## Comandos del Espacio de Trabajo

| Comando | Sinopsis |
|---------|----------|
| `projects list` | Listar todos los proyectos del espacio de trabajo |
| `projects get <ID>` | Obtener un proyecto por UUID |
| `projects create --key <KEY> --name <NAME> [--description <TEXT>]` | Crear un proyecto. La clave solo puede contener letras mayúsculas y dígitos |
| `work-items list --project <PROJECT> [--state <STATE>]` | Listar los elementos de trabajo de un proyecto |
| `work-items get <ID>` | Obtener un elemento de trabajo por UUID o identificador (por ejemplo `PRX-42`) |
| `work-items create --project <PROJECT> --title <TITLE> [--state <STATE>] [--priority <PRIORITY>] [--description <TEXT>]` | Crear un elemento de trabajo. `--state` vale `backlog` por defecto y `--priority`, `medium` |
| `work-items search --query <QUERY>` | Buscar elementos de trabajo |
| `work-items update <ID> [--state <STATE>] [--priority <PRIORITY>] [--title <TITLE>]` | Actualizar un elemento de trabajo |
| `comments list --work-item <WORK_ITEM>` | Listar los comentarios de un elemento de trabajo |
| `comments create --work-item <WORK_ITEM> --content <CONTENT>` | Crear un comentario |
| `labels list [--project <PROJECT>]` | Listar las etiquetas del espacio de trabajo o las de un proyecto |
| `sprints list --project <PROJECT>` | Listar los sprints de un proyecto |
| `search <QUERY>` | Búsqueda global en el espacio de trabajo |
| `files upload --file <FILE>` | Subir un archivo desde el disco |
| `operation-logs list [--bot-id <ID>] [--tool-name <NAME>] [--outcome <OUTCOME>] [--cursor <CURSOR>] [--limit <N>]` | Listar registros de operaciones de bots (solo metadatos), del más reciente al más antiguo (`--limit` vale 50 por defecto) |
| `tools call --name <NAME> [--args-json <JSON>]` | Llamar a cualquier herramienta MCP por su nombre con un objeto JSON de argumentos (por defecto `{}`) |

`tools call` llega a todas las herramientas MCP, así que cubre todo lo que no tiene un subcomando dedicado. Pasa por la misma validación de esquema, política y auditoría que cualquier otra llamada a herramienta.

```bash
sylvode projects list --format table
sylvode projects create --key API --name "Backend API"
sylvode work-items create --project <project-uuid> --title "Fix login" --priority high
sylvode work-items get API-42
sylvode comments create --work-item <work-item-uuid> --content "Fixed in commit abc123"
sylvode files upload --file ./report.pdf
sylvode operation-logs list --outcome error --limit 50
sylvode tools call --name forms.list --args-json '{"project_id":"<project-uuid>"}'
```

## Comandos de Flow

Los comandos que modifican el estado requieren `--idempotency-key`; repetir un comando con la misma clave reproduce el resultado original en lugar de aplicarlo dos veces.

| Comando | Sinopsis |
|---------|----------|
| `features flow get` | `--workspace <ID>`; lee `flow_enabled`, `default_member_level` y `authz_epoch` |
| `features flow set` | `--workspace <ID> [--enabled <BOOL>] [--default-member-level <LEVEL>] --idempotency-key <K>`; solo administradores del espacio de trabajo |
| `objects create` | `--workspace <ID> [--project <ID>] --type <TYPE> --title <TITLE> [--parent <ID>] [--embed-page <ID>] [--schema-file <FILE>] --idempotency-key <K>`; crea una página, un navegador o una Collection |
| `objects get <ID>` | `[--at-seq <N>] [--render semantic-json\|markdown]` |
| `objects query` | `--workspace <ID> [--project <ID>] [--unprojected] [--type <TYPE>] [--query <Q>] [--cursor <C>] [--limit <N>]` |
| `objects history <ID>` | `[--before-seq <N>] [--limit <N>]` |
| `objects patch <ID>` | `--patch-file <FILE> [--expected-frontier <F>] --idempotency-key <K>` |
| `objects move <ID>` | `--parent <ID> [--after <ID>] [--expected-target-frontier <F>] [--confirm-self-lockout] --idempotency-key <K>` |
| `objects grants get <ID>` / `objects grants set <ID>` | `set`: `--grant <KIND:ID=LEVEL>...` `[--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects inheritance set <ID>` | `--inherit <BOOL> [--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects link <SOURCE> <TARGET>` / `objects unlink <SOURCE>` | `link`: `--kind <TYPE>`; `unlink`: `--relation <ID>`; ambos `--idempotency-key <K>` |
| `objects reference <SOURCE>` / `objects unreference <SOURCE>` | `reference`: `--target-type <TYPE> --target <ID> [--display-file <FILE>]`; `unreference`: `--reference <ID>`; ambos `--idempotency-key <K>` |
| `objects convert-preview <SOURCE>` | `--frontier <F> --to <TYPE> --mapping <FILE> --idempotency-key <K>` |
| `objects convert-commit` | `--preview <ID> --frontier <F> --schema-version <N> [--confirm] --idempotency-key <K>` |
| `objects convert-status <JOB>` / `objects convert-retry <JOB>` | `convert-retry`: `[--confirm] --idempotency-key <K>` |
| `objects diff <ID>` | `--from <SEQ> --to <SEQ> [--render semantic-json\|markdown]` |
| `objects relations <ID>` | `[--direction outgoing\|incoming\|both] [--kind <TYPE>] [--cursor <C>] [--limit <N>]` |
| `objects search` | `--workspace <ID> [--project <ID>] [--unprojected] --query <Q> [--type <TYPE>] [--freshness allow-stale\|require-current] [--cursor <C>] [--limit <N>]` |
| `objects export <ID>` | `--render <RENDER> [--at-seq <N>] [--wait] --idempotency-key <K>` |
| `collections describe <ID>` / `collections query <ID>` | `query`: `--query-file <FILE> [--cursor <C>]` |
| `records create` / `records patch <ID>` | `create`: `--collection <ID>`; ambos `--values-file <FILE> [--body <BODY>] --idempotency-key <K>` |
| `collab status` | `--workspace <ID>`; resúmenes de salud, retraso e integridad del espacio de trabajo |
| `collab inspect <ID>` | Metadatos del documento de un objeto; nunca bytes sin procesar |
| `collab verify <ID>` | `[--deep] [--expected-head <N>]` |
| `collab projection-lag` | `--workspace <ID> [--project <ID>] [--cursor <C>] [--limit <N>]` |
| `collab compact <ID>` / `collab rebuild-projection <ID>` | `--dry-run` o `--execute`, `--expected-head <N> [--confirm <ID>] --idempotency-key <K>` |
| `collab export <ID>` | `--idempotency-key <K>`; paquete con historial de un objeto |
| `collab export-workspace` | `--workspace <ID> [--include-history] --idempotency-key <K>` |
| `collab import-preview` | `--workspace <ID> --package <FILE> --mapping <FILE> --idempotency-key <K>` |
| `collab import-commit` | `--workspace <ID> --import <ID> --package-hash <H> --mapping-hash <H> --conflict-policy <P> [--confirm] --idempotency-key <K>` |
| `collab import-status` | `--workspace <ID> --import <ID> [--wait]` |
| `deliveries replay` | `--workspace <ID> --mode <MODE> --from <TIME> --to <TIME> [--event-type <E>] [--subscriber <S>] --dry-run\|--execute [--confirm] --idempotency-key <K>` |

La salida de `--help` de cada comando es la lista de referencia de sus argumentos.

## CLI Heredada `mcp-server`

El ejecutable `mcp-server` sigue aceptando los nueve comandos del espacio de trabajo -- las mismas definiciones de comandos y manejadores que `sylvode`, con una salida estándar y unos códigos de salida idénticos byte a byte -- y escribe una línea de aviso de obsolescencia en stderr por proceso:

```
warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)
```

`mcp-server serve` no muestra el aviso. Los comandos de Flow solo existen en `sylvode`. Los nombres heredados de la CLI no se eliminarán antes de Sylvode v2.0; consulta [Migrar desde OpenPR](/es/sylvode/getting-started/installation#migrating-from-openpr).

## Ejemplo de Scripting

```bash
# Machine-readable output for jq
sylvode work-items list --project <project-uuid> --state in_progress --format json

# A Flow command reports failures in its envelope and exit code
sylvode objects get <object-uuid>
echo "exit code: $?"
```

## Ver También

- [Servidor MCP](/es/sylvode/mcp-server/) -- Las herramientas MCP a las que llaman los comandos del espacio de trabajo
- [Configuración](/es/sylvode/configuration/) -- La sección `[mcp]`
- [Referencia de la API](/es/sylvode/api/) -- API REST
