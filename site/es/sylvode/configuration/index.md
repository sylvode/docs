---
title: Referencia de Configuración
description: "Sylvode lee toda su configuración de un único archivo TOML (config/sylvode.toml) y de ninguna variable de entorno. Referencia de cada sección, los archivos de compose, las variables de compose y el registro."
---
# Referencia de Configuración

**Un archivo TOML, ninguna variable de entorno.** Los binarios `api`, `worker`, `mcp-server` y `sylvode` leen toda su configuración de un único archivo y de ninguna variable de entorno.

- La ruta se indica con `--config <PATH>` y por defecto es `config/sylvode.toml`, relativa al directorio de trabajo del proceso.
- Si el archivo nuevo no existe, se usa un `config/openpr.toml` heredado, con un aviso de obsolescencia. Si existen ambos, el arranque falla hasta que `--config` seleccione uno.
- Un archivo ausente es un error de arranque. Los binarios nunca se inventan una URL de base de datos ni una clave de firma.
- Las claves desconocidas se rechazan, de modo que un ajuste mal escrito hace fallar el arranque en lugar de ignorarse.
- Cada valor presente se valida en su forma al arrancar; si un valor obligatorio debe estar presente lo decide el binario que lo necesita. Por eso un despliegue solo de MCP no necesita sección `[database]` ni `[auth]`. La validación informa de todos los problemas en un único error.

`config/sylvode.example.toml` en el repositorio es la referencia comentada:

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

Se rechazan los valores que todavía contienen `replace_with_`, las cadenas vacías y las plantillas `${...}` sin expandir.

## Secciones

| Sección | Leída por | Claves (valores predeterminados entre paréntesis) |
|---------|-----------|----------------------------------------------------|
| `[server]` | api, worker | `app_name` (el nombre del binario), `bind_addr` (el predeterminado propio de cada binario; la API escucha en `0.0.0.0:8081`) |
| `[database]` | api, worker | `url` (**obligatoria**; URL completa incluida la contraseña, nunca se registra), `max_connections` (`20`), `min_connections` (`2`), `connect_timeout_seconds` (`5`), `idle_timeout_seconds` (`30`), `acquire_timeout_seconds` (`5`) |
| `[auth]` | api, worker | `jwt_secret` (**obligatoria**; al menos 16 caracteres, se recomiendan 64 caracteres hexadecimales), `access_ttl_seconds` (`1296000`, 15 días), `refresh_ttl_seconds` (`1728000`, 20 días), `default_author_id` (opcional; un UUID de usuario real y no nulo), `allow_insecure_cookies` (`false`; solo se acepta cuando `server.bind_addr` es una dirección de loopback) |
| `[logging]` | todos | `filter` (directivas de `tracing`; por defecto `<service>=info,tower_http=info`), `format` -- `json` o `text` (`json`), `output` -- `stderr` o `stdout` (`stderr`) |
| `[storage]` | api, worker | `backend` -- `local` o `s3` (`local`), `dir` (`./uploads`); `[storage.s3]` con `endpoint`, `bucket`, `region` (`us-east-1`), `access_key_id`, `secret_access_key`, `session_token`, obligatoria solo cuando `backend = "s3"` |
| `[audit]` | worker | `operation_log_retention_days` (`30`, rango de `1` a `3650`) |
| `[migrations]` | api | `replay` (`false`), `continue_on_error` (`false`); vías de escape del ejecutor de migraciones, que se activan deliberadamente y se vuelven a desactivar |
| `[outbound]` | api, worker | `allowed_hosts` -- array de cadenas `"host"` o `"host:port"` (`[]`), `allow_private` (`false`) |
| `[flow]` | api, worker | `dispatch_max_attempts` (`10`), `collab_allowed_origins` -- array de orígenes `scheme://host[:port]` autorizados a abrir una sesión de colaboración en tiempo real (`[]`) |
| `[mcp]` | mcp-server, sylvode | `api_url` (`http://localhost:8081`), `bot_token` (prefijo `opr_`; **obligatorio** para el transporte stdio y la CLI, no lo usan `http` ni `sse`), `workspace_id` (**obligatorio**; un UUID real y no nulo), `transport` -- `stdio`, `http` o `sse` (`stdio`), `bind_addr` (`127.0.0.1:8090`) |

Genera una clave de firma con:

```bash
openssl rand -hex 32
```

Rotar `auth.jwt_secret` invalida todos los tokens de acceso y de refresco emitidos.

::: warning Clave retirada
`mcp.auth_token`, el antiguo secreto compartido de entrada del servidor MCP, se ha eliminado. Un archivo que todavía lo contenga se rechaza al arrancar: borra la línea. Los clientes HTTP y SSE se autentican ahora con su propio token de bot (consulta [Servidor MCP](/es/sylvode/mcp-server/#authentication)).
:::

### Ejemplo: API y Worker

```toml
[server]
bind_addr = "0.0.0.0:8081"

[database]
url = "postgres://openpr:<password>@localhost:5432/openpr"

[auth]
jwt_secret = "<64 hex characters>"

[logging]
format = "text"

[storage]
backend = "local"
dir = "./uploads"
```

### Ejemplo: Solo Servidor MCP

Una configuración completa solo de MCP ocupa tres líneas:

```toml
[mcp]
bot_token = "opr_..."
workspace_id = "..."
```

`mcp.api_url` debe ser accesible desde donde se ejecuta el servidor MCP: `http://localhost:8081` desde el host, `http://api:8080` desde dentro de la red de compose.

### Solicitudes Salientes {#outbound-requests}

Las entregas de webhooks y de tareas de IA se validan cuando se configura un endpoint y de nuevo antes de cada entrega. Se rechaza un endpoint cuyo host se resuelva a una dirección de loopback, privada, link-local o interna de cualquier otro tipo, y no se siguen redirecciones. `outbound.allowed_hosts` enumera excepciones, comparadas de forma literal y sin distinguir mayúsculas; los comodines, las URL y las rutas se rechazan al arrancar. `outbound.allow_private = true` desactiva la comprobación y solo sirve para una red cerrada que controles.

```toml
[outbound]
allowed_hosts = ["webhook:9090", "api:8080", "mcp-server:8090", "frontend:80"]
allow_private = false
```

## Opciones de Línea de Comandos

El archivo de configuración es la única fuente de ajustes, pero algunas opciones de línea de comandos lo sobrescriben:

| Binario | Opciones |
|---------|----------|
| `api` | `--config`, `--build-info` (imprime la procedencia de la compilación como JSON y termina) |
| `worker` | `--config`, `--concurrency` (por defecto `4`; un multiplicador del tamaño de lote por sondeo) |
| `mcp-server` | `--config`, `--api-url`, `--bot-token`, `--workspace-id`, `--format`; `serve` añade `--transport`, `--bind-addr` |
| `sylvode` | `--config`, `--api-url`, `--bot-token`, `--format`; los comandos de espacio de trabajo añaden `--workspace-id` |

Un token pasado por línea de comandos es legible por otros procesos locales; guarda los secretos en el archivo.

## Archivos de Docker Compose {#docker-compose-files}

`scripts/start.sh` genera dos archivos de configuración para el stack de compose y monta cada uno en solo lectura en `/app/config/sylvode.toml` dentro de sus contenedores:

| Archivo | Montado en | Contenido |
|---------|------------|-----------|
| `config/sylvode.compose.toml` | `api`, `worker` | `[server] bind_addr = "0.0.0.0:8080"`, `[database]` apuntando al servicio `postgres`, un `[auth] jwt_secret` aleatorio, `[logging]`, `[storage] dir = "/app/uploads"`, `[migrations]`, `[outbound]` |
| `config/sylvode.compose.mcp.toml` | `mcp-server` | Solo `[logging]` y `[mcp]`, con `api_url = "http://api:8080"`; sin URL de base de datos ni clave de firma |

Ambos archivos contienen secretos generados. Se escriben con modo `644` para que el usuario del contenedor pueda leerlos; protege en su lugar el directorio de despliegue y nunca los incluyas en un commit.

El archivo de compose ejecuta el servidor MCP con `--transport http --bind-addr 0.0.0.0:8090`, que sobrescriben el archivo.

`scripts/start.sh` valida ambos archivos contra las claves que conoce antes de iniciar el stack (`bash scripts/start.sh --check-config` ejecuta solo la validación). Su comprobación todavía no acepta la sección `[flow]` ni `auth.allow_insecure_cookies`, de modo que un archivo de compose que las use falla esa comprobación aunque los binarios las acepten.

## Variables de Docker Compose {#docker-compose-variables}

`.env` solo lo leen `docker compose` y la imagen de PostgreSQL. No es configuración de la aplicación.

| Variable | Predeterminado | Propósito |
|----------|----------------|-----------|
| `POSTGRES_PASSWORD` | generada por `scripts/start.sh` | Contraseña de arranque de PostgreSQL; debe coincidir con la contraseña de `database.url` |
| `SYLVODE_BIND_HOST` | `127.0.0.1` | Interfaz del host en la que se publican los puertos |
| `SYLVODE_API_PORT` | `8081` | Puerto publicado de la API (puerto del contenedor `8080`) |
| `SYLVODE_FRONTEND_PORT` | `3000` | Puerto publicado del frontend (puerto del contenedor `80`) |
| `SYLVODE_MCP_PORT` | `8090` | Puerto publicado de MCP |
| `SYLVODE_RUNTIME_BASE` | `debian:bookworm-slim`; `scripts/start.sh` lo ajusta a un host Debian | Imagen base de ejecución de `Dockerfile.prebuilt`; debe incluir una glibc al menos tan reciente como la del host |
| `SYLVODE_FRONTEND_DOCKERFILE` | `Dockerfile` | `Dockerfile.prebuilt` sirve un `frontend/build` existente en lugar de compilarlo |
| `SYLVODE_APP_CONFIG_PATH`, `SYLVODE_MCP_CONFIG_PATH` | `./config/sylvode.compose.toml`, `./config/sylvode.compose.mcp.toml` | Archivos de configuración que se montan; los fija `scripts/start.sh` |
| `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` | `9090`, `ghcr.io/sylvode/sylvode-webhook:latest`, `./config/sylvode-webhook.example.toml` | Servicio opcional `webhook` del perfil `connectors`; el nombre de la imagen existe a partir de la primera versión de Sylvode Webhook posterior a 0.3.3, consulta [Despliegue con Docker](/es/sylvode/deployment/#webhook) |
| `SYLVODE_COMPOSE_STAGED` | `0` | `1` hace que `scripts/start.sh` inicie los servicios de uno en uno (para podman-compose) |

`scripts/start.sh` todavía lee los nombres heredados `OPENPR_*` y `MCP_SERVER_PORT`, con un aviso de obsolescencia; consulta [Migrar desde OpenPR](/es/sylvode/getting-started/installation#migrating-from-openpr).

## Registro

`[logging]` sustituye a `RUST_LOG`: el nivel forma parte del archivo de configuración, no del shell que lo rodea.

```toml
[logging]
filter = "api=debug,tower_http=info,sea_orm=warn"
format = "text"
output = "stderr"
```

`filter` admite directivas de `tracing-subscriber` y se valida al arrancar. El transporte stdio del servidor MCP usa stdout para JSON-RPC, así que siempre registra en stderr e informa de que `output = "stdout"` se ha sobrescrito.

## Próximos Pasos

- [Despliegue con Docker](/es/sylvode/deployment/#docker) -- El stack de compose
- [Despliegue en Producción](/es/sylvode/deployment/#production) -- Proxy inverso, secretos y copias de seguridad
- [Instalación](/es/sylvode/getting-started/installation) -- Primeros pasos
