---
title: Instalación
description: Instala Sylvode con Docker Compose (scripts/start.sh), con Podman o compilando desde el código fuente los binarios de Rust y el frontend de SvelteKit.
---
# Instalación

Sylvode se puede instalar con Docker Compose mediante `scripts/start.sh`, con Podman o desde el código fuente. La vía de compose es la forma más rápida de obtener una instancia completa.

::: tip Recomendado
`scripts/start.sh` genera la configuración, compila los binarios de release y levanta todos los servicios (PostgreSQL, API, worker, servidor MCP, frontend) con `docker compose`.
:::

## Requisitos Previos {#prerequisites}

| Requisito | Necesario para | Notas |
|-----------|----------------|-------|
| Docker con el plugin `docker compose`, o Podman | Instalación con compose | `scripts/start.sh` invoca `docker compose` |
| Toolchain de Rust | Instalación con compose y compilación desde el código fuente | `scripts/start.sh` ejecuta `cargo build --workspace --release` en el host, y `Dockerfile.prebuilt` copia esos binarios en las imágenes. `rust-toolchain.toml` fija Rust 1.100.1 |
| Python 3 con `tomllib` (3.11+) | Instalación con compose | `scripts/start.sh` lo usa para validar los archivos generados |
| `curl` | Instalación con compose | Se usa para esperar a que los servicios respondan |
| Bun | Compilación del frontend desde el código fuente | La imagen del frontend de compose se compila con Bun dentro del contenedor |
| PostgreSQL 16 | Compilación desde el código fuente | El stack de compose ejecuta la imagen `postgres:16` |

## Método 1: Docker Compose (Recomendado) {#method-1-docker-compose-recommended}

Clona el repositorio y ejecuta el script de inicio:

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

En su primera ejecución, el script:

1. Crea `.env` a partir de `.env.example` con un `POSTGRES_PASSWORD` aleatorio. Este archivo solo lo leen `docker compose` y la imagen de PostgreSQL.
2. Genera `config/sylvode.compose.toml` (leído por la API y el worker) y `config/sylvode.compose.mcp.toml` (leído por el servidor MCP) con secretos locales de arranque aleatorios, sin imprimirlos.
3. Valida ambos archivos y `.env`.
4. Compila los binarios de release y ejecuta `docker compose up -d --build`.
5. Espera hasta que la API, el servidor MCP y el frontend respondan, y luego imprime sus URL.

Los archivos generados contienen secretos reales: sustituye los valores de arranque antes de usarlos en producción y nunca los incluyas en un commit.

El archivo de compose define estos servicios:

| Servicio | Puerto publicado | Descripción |
|----------|------------------|-------------|
| `postgres` | ninguno (solo red de compose) | PostgreSQL 16; base de datos y rol `openpr` |
| `api` | `8081` (puerto del contenedor `8080`) | API REST |
| `worker` | ninguno | Pipelines en segundo plano |
| `mcp-server` | `8090` | Servidor MCP, transporte HTTP |
| `frontend` | `3000` (puerto del contenedor `80`) | Interfaz web sobre nginx; redirige `/api` a la API |
| `webhook` | `9090`, solo con el perfil `connectors` | Receptor opcional Sylvode Webhook |

Los puertos se publican en `127.0.0.1` salvo que `SYLVODE_BIND_HOST` indique otra cosa; consulta [Configuración](/es/sylvode/configuration/#docker-compose-variables) para las variables de compose.

Comprueba los servicios:

```bash
docker compose ps
```

El script también acepta una de estas opciones:

| Opción | Efecto |
|--------|--------|
| `--check-config` | Genera los archivos que falten, valida los archivos de configuración y `.env`, y termina sin iniciar nada |
| `--pull` | Ejecuta `docker compose pull` antes de compilar |
| `--no-build` | Omite `cargo build` y usa los binarios ya presentes en `target/release` (`api`, `worker`, `mcp-server`) |

::: warning Primera Cuenta
La interfaz web no tiene página de registro. La primera cuenta se crea con `POST /api/v1/auth/register` mientras la base de datos no tiene usuarios, y se convierte en administrador del sistema. Hazlo antes de que otros puedan alcanzar la API; consulta el [Inicio Rápido](#quickstart).
:::

## Método 2: Podman

`scripts/start.sh` ejecuta `docker compose`, así que en un host con Podman proporciona un comando `docker` que maneje Podman (por ejemplo, el paquete de compatibilidad `podman-docker`) junto con un proveedor de compose. Con podman-compose, fijar `SYLVODE_COMPOSE_STAGED=1` hace que el script compile una vez y después inicie los servicios uno a uno en orden de dependencias:

```bash
SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh
```

::: tip DNS Dentro del Contenedor del Frontend
El nginx del frontend resuelve el servicio `api` en el momento de cada solicitud. Su resolver se escribe al iniciar el contenedor a partir del propio `/etc/resolv.conf` del contenedor, de modo que funciona en redes de Docker y de Podman sin editar la imagen.
:::

Con Podman rootless, `scripts/start.sh` avisa cuando `./uploads` no pertenece al uid 1000 dentro del contenedor e imprime el comando `podman unshare chown` que lo corrige.

## Método 3: Compilar desde el Código Fuente

### Backend

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
cargo build --workspace --release
```

Los binarios se colocan en `target/release/`:

- `api` -- servidor de la API REST
- `worker` -- worker en segundo plano
- `mcp-server` -- servidor MCP (y el nombre heredado de la CLI)
- `sylvode` -- la herramienta de línea de comandos
- `list-tools` -- imprime el registro de herramientas MCP

### Base de Datos

`scripts/dev-up.sh` inicia solo el servicio PostgreSQL de compose y lo publica en `127.0.0.1:5432`. También puedes usar tu propio PostgreSQL 16 con una base de datos y un rol llamados `openpr`.

Los archivos SQL de `migrations/` se compilan dentro del binario de la API, y la API aplica en orden los que falten al arrancar. No hace falta ningún paso de migración manual.

### Configuración

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

Fija al menos `database.url` y `auth.jwt_secret` para la API y el worker, y la sección `[mcp]` para el servidor MCP. Una ejecución en el host llega a PostgreSQL por el puerto publicado, así que `database.url` debe indicar `localhost`, no el nombre de host de compose `postgres`. Consulta la [Referencia de Configuración](/es/sylvode/configuration/).

### Frontend

```bash
cd frontend
bun install
bun run build
```

El resultado de la compilación es una aplicación estática de una sola página en `frontend/build/`. Sírvela con un servidor web que también redirija `/api` a la API, como hace el `frontend/nginx.conf` incluido.

### Iniciar los Servicios

```bash
# Terminal 1: API server (listens on server.bind_addr, default 0.0.0.0:8081)
./target/release/api --config config/sylvode.toml

# Terminal 2: worker
./target/release/worker --config config/sylvode.toml

# Terminal 3: MCP server over HTTP (default bind address 127.0.0.1:8090)
./target/release/mcp-server serve --config config/sylvode.toml --transport http
```

`--config` es opcional: cada binario busca `config/sylvode.toml` relativo a su directorio de trabajo.

## Verificar la Instalación

```bash
# API health check
curl http://localhost:8081/health

# MCP server health check (the only MCP path that needs no bot token)
curl http://localhost:8090/health

# Frontend
curl -s http://localhost:3000 | head -5
```

Después abre `http://localhost:3000` en tu navegador.

## Desinstalación

### Docker Compose

```bash
cd sylvode
bash scripts/stop.sh     # docker compose down
bash scripts/clean.sh    # docker compose down -v: also deletes the database volume, asks for confirmation
```

### Compilación desde el Código Fuente

```bash
# Stop the running processes, then remove the build output
cargo clean
```

## Próximos Pasos

- [Inicio Rápido](#quickstart) -- Crea el primer administrador, espacio de trabajo y proyecto
- [Despliegue con Docker](/es/sylvode/deployment/#docker) -- El stack de compose en detalle
- [Despliegue en Producción](/es/sylvode/deployment/#production) -- Proxy inverso, secretos y copias de seguridad

---

## Inicio Rápido {#quickstart}

Esta guía te lleva por el arranque de Sylvode y la creación de tu primer espacio de trabajo, proyecto e incidencias. Asume que ya has completado la [instalación](/es/sylvode/getting-started/installation) con Docker Compose, de modo que la API está publicada en `http://localhost:8081` y la interfaz web en `http://localhost:3000`.

### Paso 1: Iniciar Sylvode

Desde el directorio del repositorio:

```bash
bash scripts/start.sh
```

El script espera hasta que la API, el servidor MCP y el frontend respondan, y luego imprime las URL de los servicios y la salida de `docker compose ps`. Puedes volver a comprobar los servicios en cualquier momento:

```bash
docker compose ps
```

### Paso 2: Crear el Primer Administrador

La interfaz web tiene una página de inicio de sesión pero ninguna página de registro. Mientras la base de datos no tenga ningún usuario, `POST /api/v1/auth/register` crea la primera cuenta sin autenticación y le asigna el rol de sistema `admin`:

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "name": "Admin",
    "password": "a-long-password"
  }'
```

`email`, `name` y `password` son obligatorios, y la contraseña debe tener al menos 8 caracteres.

::: warning Solo la Primera Cuenta Es Abierta
En cuanto existe un usuario, el mismo endpoint requiere el token bearer de un administrador del sistema y crea cuentas `user` ordinarias. Crea la primera cuenta antes de que nadie más pueda alcanzar la API. Los administradores crean más cuentas en la interfaz web en **Admin → Users**.
:::

Si prefieres una instancia de demostración con datos, `scripts/bootstrap-restaurant-demo.sh` crea una cuenta de demostración, un espacio de trabajo, un proyecto `restaurant_ordering_default` con registros de ejemplo y un token de bot del espacio de trabajo. Rechaza las URL de API no locales salvo que se fije `OPENPR_DEMO_ALLOW_REMOTE=1`.

### Paso 3: Iniciar Sesión y Crear un Espacio de Trabajo

Abre `http://localhost:3000`, inicia sesión con la cuenta del paso 2 y crea un espacio de trabajo:

1. Abre **Workspace** y elige crear un espacio de trabajo.
2. Introduce un nombre. El slug se genera a partir del nombre y se puede editar.
3. Confirma.

Un espacio de trabajo es el contenedor de nivel superior para proyectos, miembros, etiquetas y tokens de bot. El usuario que lo crea se convierte en su **owner**.

### Paso 4: Crear un Proyecto

Dentro del espacio de trabajo, crea un proyecto:

1. Introduce un nombre y una clave de proyecto (por ejemplo, `API`). La clave solo puede contener letras mayúsculas y dígitos.
2. Elige un tipo de proyecto.
3. Confirma.

Los identificadores de las incidencias combinan la clave del proyecto y un número de secuencia por proyecto, por ejemplo `API-1`, `API-2`.

### Paso 5: Crear Incidencias

Abre el proyecto y crea una incidencia con un título y, opcionalmente, una descripción, un estado, una prioridad, un responsable y una fecha de vencimiento. Las incidencias también se pueden crear mediante la API REST:

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "title": "Set up CI pipeline",
    "state": "todo",
    "priority": "high"
  }'
```

El `access_token` lo devuelve `POST /api/v1/auth/login` (consulta [Autenticación](/es/sylvode/api/#authentication)). Si se omite `state`, se usa el estado predeterminado del proyecto; si se omite `priority`, es `medium`.

### Paso 6: Usar el Tablero Kanban

Abre la vista **Board** del proyecto. Las incidencias se organizan en una columna por cada estado del flujo de trabajo. Con el flujo de trabajo integrado, son:

| Columna | Estado |
|---------|--------|
| Backlog | `backlog` |
| Todo | `todo` |
| In Progress | `in_progress` |
| Done | `done` |

Los proyectos pueden usar en su lugar un flujo de trabajo personalizado; consulta [Estados del Flujo de Trabajo](/es/sylvode/issues/#workflow).

### Paso 7: Añadir Miembros del Equipo

Los miembros son cuentas de usuario existentes. Abre **Workspace → Members**, busca un usuario, elige un rol y añádelo.

| Rol | Cómo se asigna |
|-----|----------------|
| `owner` | El creador del espacio de trabajo. El rol del owner no se puede cambiar. |
| `admin` | Se elige al añadir o editar un miembro. Los admins gestionan los miembros y la configuración del espacio de trabajo. |
| `member` | Se elige al añadir o editar un miembro. |

Consulta [Miembros y Permisos](/es/sylvode/workspace/#members) para las reglas exactas.

### Paso 8: Conectar un Asistente de IA (Opcional)

1. Crea un token de bot para el transporte MCP stdio. Un token de bot está vinculado al transporte por el que se usa, y los tokens creados en la interfaz web son para uso directo de REST, así que crea este con la API como owner o admin del espacio de trabajo:

   ```bash
   curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <access_token>" \
     -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
   ```

   La respuesta contiene el `token` en bruto una sola vez; cópialo.
2. Pon el token y el ID del espacio de trabajo en la sección `[mcp]` de un archivo de configuración de Sylvode:

   ```toml
   [mcp]
   api_url = "http://localhost:8081"
   bot_token = "opr_your_token_here"
   workspace_id = "your-workspace-uuid"
   ```

3. Apunta tu cliente MCP al binario `mcp-server` con ese archivo. Para Claude Desktop:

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

El binario `mcp-server` no lee ninguna variable de entorno, así que no hay bloque `env`; usa una ruta absoluta porque el cliente decide el directorio de trabajo. A partir de ahí, el asistente puede listar proyectos, crear incidencias, gestionar sprints y llamar a las demás herramientas MCP. Consulta [Servidor MCP](/es/sylvode/mcp-server/) para los transportes HTTP y SSE.

### ¿Qué Sigue?

- [Gestión de Espacios de Trabajo](/es/sylvode/workspace/) -- Espacios de trabajo, proyectos y miembros
- [Incidencias y Flujo de Trabajo](/es/sylvode/issues/) -- Campos y estados de las incidencias
- [Planificación de Sprints](/es/sylvode/issues/#sprints) -- Sprints
- [Centro de Gobernanza](/es/sylvode/governance/) -- Propuestas, votación y puntuaciones de confianza
- [Referencia de la API](/es/sylvode/api/) -- API REST
- [Servidor MCP](/es/sylvode/mcp-server/) -- Transportes y herramientas MCP
- [CLI](/es/sylvode/cli/) -- La herramienta de línea de comandos `sylvode`

---

## Migrar desde OpenPR {#migrating-from-openpr}

Sylvode se llamaba antes **OpenPR**. El producto, su herramienta de línea de comandos, los archivos de configuración, las variables de compose, las URI de recursos MCP, los archivos de publicación, los encabezados de protocolo y el servicio webhook asociado llevan ahora el nombre Sylvode. Tus datos no se mueven: la API REST, los nombres de las herramientas MCP, los objetos de base de datos y la ABI de plugins conservan sus identificadores actuales, y no es necesario renombrar la base de datos ni el directorio de datos.

### Periodo de Compatibilidad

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

### Qué Se Ha Renombrado

#### Puntos de Entrada del Producto

| Nombre antiguo | Nombre nuevo |
|---|---|
| `mcp-server` usado como CLI (`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | `sylvode` con los mismos comandos; la salida estándar y los códigos de salida son idénticos con ambos nombres |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml` (descubrimiento predeterminado) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` (variables de compose) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| URI de recursos MCP `openpr://` | `sylvode://` |
| Archivos de publicación `openpr-<target>` | `sylvode-<target>` (el archivo `openpr-<target>` contiene los mismos binarios) |
| Repositorio `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`; GitHub redirige la URL antigua para clonaciones, fetch y enlaces web, por lo que los clones existentes siguen funcionando. Ejecuta `git remote set-url origin https://github.com/sylvode/sylvode.git` para apuntar un clon a la nueva URL |

Las variables de compose anteriores solo las leen `docker compose` y `scripts/start.sh`: `api`, `worker` y `mcp-server` no leen ninguna variable de entorno y toman toda su configuración del archivo de configuración TOML. Los ajustes de la aplicación que las versiones anteriores tomaban de variables de entorno, como la URL de la base de datos, el secreto JWT y la URL de la API, el token de bot y el espacio de trabajo del servidor MCP, son ahora claves de ese archivo; consulta la [Referencia de Configuración](/es/sylvode/configuration/).

Los comandos de Flow (`features`, `objects`, `collections`, `records`, `collab`, `deliveries`) existen solo en `sylvode`, y `serve` existe solo en `mcp-server`.

#### Servicio Webhook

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

Cada nombre heredado del webhook escribe una línea de obsolescencia en stderr por proceso cuando se usa. Consulta Sylvode Webhook para más detalles.

#### Encabezados de Protocolo

| Superficie | Identificador nuevo | Compatibilidad |
|---|---|---|
| Encabezados de atribución de MCP a la API | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | `mcp-server` también envía `X-OpenPR-MCP-Tool` y `X-OpenPR-MCP-Surface` con los mismos valores durante toda la serie 1.x, de modo que un `mcp-server` nuevo atribuye correctamente frente a una API antigua; la API acepta cualquiera de los dos conjuntos por separado. |
| Encabezados de descarga de paquetes de adjuntos | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | La API también devuelve `X-OpenPR-Attachment-Count` y `X-OpenPR-Attachment-File-Count` con los mismos valores. |
| `User-Agent` de los webhooks salientes | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | El token antiguo permanece en la parte de comentario. Consulta [el cambio de comportamiento](#user-agent) más abajo. |

### Qué No Cambia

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

### Reglas de Conflicto

Cuando las entradas antiguas y nuevas no coinciden, Sylvode se niega a adivinar:

- **Ambos archivos de configuración presentes.** Si existen a la vez `config/sylvode.toml` y `config/openpr.toml`, el arranque falla. Pasa `--config <path>` para seleccionar uno explícitamente mientras conserves ambos.
- **Variables de compose en conflicto.** Si una variable `SYLVODE_*` y su equivalente antigua tienen valores distintos, `scripts/start.sh` se detiene con un error. Los valores iguales se aceptan.
- **Encabezados de atribución en conflicto.** Si el encabezado canónico y el heredado de un mismo campo, o apariciones repetidas de cualquiera de ellos, llevan valores distintos, la API rechaza la solicitud con el código de envoltura `401` en lugar de elegir uno.
- **Encabezados de firma de webhook en conflicto.** Sylvode Webhook rechaza una solicitud con `401` cuando sus encabezados de firma llevan firmas distintas, aunque una de ellas sea válida.
- **Variables de modo seguro en conflicto.** Sylvode Webhook se niega a arrancar cuando `SYLVODE_WEBHOOK_SAFE_MODE` y `OPENPR_WEBHOOK_SAFE_MODE` no coinciden.

### Cambio de Comportamiento: User-Agent del Webhook {#user-agent}

El encabezado `User-Agent` solo puede llevar un valor, así que no puede enviarse con ambos nombres. Los webhooks salientes envían ahora:

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

Los `request_headers` almacenados con cada registro de entrega llevan el mismo valor.

- Los receptores que buscan `OpenPR-Webhook/1.0` **en cualquier parte** del encabezado siguen funcionando.
- Los receptores que comparan el encabezado **exactamente** con `OpenPR-Webhook/1.0`, o comprueban que **empieza por** `OpenPR-Webhook/`, dejan de coincidir. Actualízalos para que acepten `Sylvode-Webhook/` antes de actualizar el emisor.

### Secuencia de Actualización

1. Haz una copia de seguridad de la base de datos y de la configuración existente.
2. Instala los nuevos binarios. Las invocaciones existentes de `mcp-server` y el archivo de configuración antiguo siguen funcionando; ahora imprimen los avisos de obsolescencia anteriores.
3. Sustituye `mcp-server <command>` por `sylvode <command>` en los scripts. La salida y los códigos de salida son idénticos.
4. Copia la configuración antigua al nombre de archivo de Sylvode (por ejemplo, `config/openpr.toml` a `config/sylvode.toml`), compara ambos y luego elimina o archiva el archivo antiguo antes de confiar en el descubrimiento predeterminado.
5. Pasa las variables de compose a sus nombres `SYLVODE_*` sin definir valores en conflicto. No es necesario renombrar el directorio de datos ni la base de datos.
6. Actualiza los receptores de webhooks que comparan el `User-Agent` de forma exacta o como prefijo.
7. Lee los recursos MCP mediante URI `sylvode://`.

Volver a la versión anterior es seguro: conserva todos los nombres antiguos e ignora los nuevos encabezados, los avisos y `_meta.deprecation`.
