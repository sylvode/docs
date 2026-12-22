---
title: Migrar desde OpenPR
description: Sylvode se llamaba antes OpenPR. Esta página enumera todos los nombres renombrados, los que no cambian, los avisos de obsolescencia, las reglas de conflicto y la secuencia de actualización.
---

# Migrar desde OpenPR

Sylvode se llamaba antes **OpenPR**. El producto, su herramienta de línea de comandos, los archivos de configuración, las variables de compose, las URI de recursos MCP, los archivos de publicación, los encabezados de protocolo y el servicio webhook asociado llevan ahora el nombre Sylvode. Tus datos no se mueven: la API REST, los nombres de las herramientas MCP, los objetos de base de datos y la ABI de plugins conservan sus identificadores actuales, y no es necesario renombrar la base de datos ni el directorio de datos.

## Periodo de Compatibilidad

- Cada nombre antiguo de la lista siguiente **sigue funcionando durante toda la serie 1.x** y pasa por la misma ruta de código que su nombre nuevo.
- A partir de **v1.0**, usar un nombre antiguo produce un **aviso de obsolescencia** que indica el nombre antiguo, su sustituto y la versión más temprana en que puede eliminarse.
- Los nombres antiguos se eliminarán **no antes de v2.0**, y solo tras una decisión de eliminación aparte y aceptada. v1.0 no elimina nada.

Dónde aparece el aviso:

| Nombre antiguo usado | Dónde | Texto del aviso |
|---|---|---|
| `mcp-server <command>` para cualquier comando salvo `serve` | stderr, una vez por proceso | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | ninguno | El nombre del ejecutable del servidor es una etiqueta de servicio estable y no emite avisos en ningún transporte. |
| `config/openpr.toml` encontrado por el descubrimiento predeterminado | una línea de log `warn` por proceso en `api`, `worker`, `mcp-server` y `sylvode` | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `config/openpr.compose.toml` o `config/openpr.compose.mcp.toml` seleccionado por `scripts/start.sh` | stderr, una vez por archivo y ejecución | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| Variable de compose `OPENPR_*` o `MCP_SERVER_PORT` leída por `scripts/start.sh` | stderr, una vez por variable y ejecución | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| URI de recurso MCP `openpr://` | el resultado de `resources/read` | `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}` junto a `_meta.canonical_uri`, en todos los transportes |

Los textos de ejemplo muestran un comando, archivo o variable; la línea real nombra el que hayas usado. En el aviso de la CLI solo aparecen nombres de subcomandos, nunca valores de argumentos. Un `--config config/openpr.toml` explícito no emite aviso. Una lectura `sylvode://` no lleva `_meta.deprecation`, el cuerpo del recurso no cambia y los endpoints de listado devuelven solo URI `sylvode://`.

Un aviso nunca cambia la salida estándar ni un código de salida, y un fallo al imprimir un aviso nunca hace fallar el comando.

## Qué Se Ha Renombrado

### Puntos de Entrada del Producto

| Nombre antiguo | Nombre nuevo |
|---|---|
| `mcp-server` usado como CLI (`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | `sylvode` con los mismos comandos; la salida estándar y los códigos de salida son idénticos con ambos nombres |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml` (descubrimiento predeterminado) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` (variables de compose) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| URI de recursos MCP `openpr://` | `sylvode://` |
| Archivos de publicación `openpr-<target>` | `sylvode-<target>` (el archivo `openpr-<target>` contiene los mismos binarios) |
| Repositorio `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`; GitHub redirige la URL antigua para clonaciones, fetch y enlaces web, por lo que los clones existentes siguen funcionando. Ejecuta `git remote set-url origin https://github.com/sylvode/sylvode.git` para apuntar un clon a la nueva URL |

Las variables de compose anteriores solo las leen `docker compose` y `scripts/start.sh`: `api`, `worker` y `mcp-server` no leen ninguna variable de entorno y toman toda su configuración del archivo de configuración TOML. Los ajustes de la aplicación que las versiones anteriores tomaban de variables de entorno, como la URL de la base de datos, el secreto JWT y la URL de la API, el token de bot y el espacio de trabajo del servidor MCP, son ahora claves de ese archivo; consulta la [Referencia de Configuración](../configuration/).

Los comandos de Flow (`features`, `objects`, `collections`, `records`, `collab`, `deliveries`) existen solo en `sylvode`, y `serve` existe solo en `mcp-server`.

### Servicio Webhook

| Nombre antiguo | Nombre nuevo |
|---|---|
| Nombre visible OpenPR Webhook | Sylvode Webhook |
| Ejecutable `openpr-webhook` | `sylvode-webhook` |
| Imagen `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook` (mismo digest) |
| Archivo `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| Encabezado de firma entrante `X-OpenPR-Signature` | `X-Sylvode-Signature` (o `X-Webhook-Signature`) |
| Variable de entorno `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| Target de `RUST_LOG` `openpr_webhook` | `sylvode_webhook` |
| Servicio `openpr-webhook.service` / launch agent `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

Cada nombre heredado del webhook escribe una línea de obsolescencia en stderr por proceso cuando se usa. Consulta [Sylvode Webhook](/es/sylvode-webhook/) para más detalles.

### Encabezados de Protocolo

| Superficie | Identificador nuevo | Compatibilidad |
|---|---|---|
| Encabezados de atribución de MCP a la API | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | `mcp-server` también envía `X-OpenPR-MCP-Tool` y `X-OpenPR-MCP-Surface` con los mismos valores durante toda la serie 1.x, de modo que un `mcp-server` nuevo atribuye correctamente frente a una API antigua; la API acepta cualquiera de los dos conjuntos por separado. |
| Encabezados de descarga de paquetes de adjuntos | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | La API también devuelve `X-OpenPR-Attachment-Count` y `X-OpenPR-Attachment-File-Count` con los mismos valores. |
| `User-Agent` de los webhooks salientes | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | El token antiguo permanece en la parte de comentario. Consulta [el cambio de comportamiento](#user-agent) más abajo. |

## Qué No Cambia

Estos son identificadores estables. No se renombran y no hay planes de eliminarlos:

- El prefijo de la API REST `/api/v1` y sus identificadores de esquema
- Los nombres de las herramientas MCP y sus esquemas de entrada y salida
- Los nombres de base de datos, rol, tabla y columna y el historial de migraciones, por ejemplo la base de datos y el rol `openpr`
- La ABI de plugins: `openpr_alloc`, `openpr_invoke`, `openpr_plugin_abi_version` y `openpr-plugin-v1.wit`
- El prefijo de token de bot `opr_`
- Las etiquetas de servicio de compose `api`, `worker`, `mcp-server` y `frontend`, y el nombre de red de compose `openpr-network`
- El ejecutable de servicio `mcp-server serve`
- `OPENPR_TEST_DATABASE_URL`, una variable de desarrollo y CI
- El repositorio del webhook `https://github.com/sylvode/sylvode`

## Reglas de Conflicto

Cuando las entradas antiguas y nuevas no coinciden, Sylvode se niega a adivinar:

- **Ambos archivos de configuración presentes.** Si existen a la vez `config/sylvode.toml` y `config/openpr.toml`, el arranque falla. Pasa `--config <path>` para seleccionar uno explícitamente mientras conserves ambos.
- **Variables de compose en conflicto.** Si una variable `SYLVODE_*` y su equivalente antigua tienen valores distintos, `scripts/start.sh` se detiene con un error. Los valores iguales se aceptan.
- **Encabezados de atribución en conflicto.** Si el encabezado canónico y el heredado de un mismo campo, o apariciones repetidas de cualquiera de ellos, llevan valores distintos, la API rechaza la solicitud con el código de envoltura `401` en lugar de elegir uno.
- **Encabezados de firma de webhook en conflicto.** Sylvode Webhook rechaza una solicitud con `401` cuando sus encabezados de firma llevan firmas distintas, aunque una de ellas sea válida.
- **Variables de modo seguro en conflicto.** Sylvode Webhook se niega a arrancar cuando `SYLVODE_WEBHOOK_SAFE_MODE` y `OPENPR_WEBHOOK_SAFE_MODE` no coinciden.

## Cambio de Comportamiento: User-Agent del Webhook {#user-agent}

El encabezado `User-Agent` solo puede llevar un valor, así que no puede enviarse con ambos nombres. Los webhooks salientes envían ahora:

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

Los `request_headers` almacenados con cada registro de entrega llevan el mismo valor.

- Los receptores que buscan `OpenPR-Webhook/1.0` **en cualquier parte** del encabezado siguen funcionando.
- Los receptores que comparan el encabezado **exactamente** con `OpenPR-Webhook/1.0`, o comprueban que **empieza por** `OpenPR-Webhook/`, dejan de coincidir. Actualízalos para que acepten `Sylvode-Webhook/` antes de actualizar el emisor.

## Secuencia de Actualización

1. Haz una copia de seguridad de la base de datos y de la configuración existente.
2. Instala los nuevos binarios. Las invocaciones existentes de `mcp-server` y el archivo de configuración antiguo siguen funcionando; ahora imprimen los avisos de obsolescencia anteriores.
3. Sustituye `mcp-server <command>` por `sylvode <command>` en los scripts. La salida y los códigos de salida son idénticos.
4. Copia la configuración antigua al nombre de archivo de Sylvode (por ejemplo, `config/openpr.toml` a `config/sylvode.toml`), compara ambos y luego elimina o archiva el archivo antiguo antes de confiar en el descubrimiento predeterminado.
5. Pasa las variables de compose a sus nombres `SYLVODE_*` sin definir valores en conflicto. No es necesario renombrar el directorio de datos ni la base de datos.
6. Actualiza los receptores de webhooks que comparan el `User-Agent` de forma exacta o como prefijo.
7. Lee los recursos MCP mediante URI `sylvode://`.

Volver a la versión anterior es seguro: conserva todos los nombres antiguos e ignora los nuevos encabezados, los avisos y `_meta.deprecation`.
