---
title: Despliegue con Docker
description: Despliega Sylvode con Docker Compose o Podman. Servicios, archivos de configuración, puertos, volúmenes, health checks y operaciones habituales del docker-compose.yml incluido.
---

# Despliegue con Docker

Sylvode incluye un `docker-compose.yml` que ejecuta PostgreSQL, la API, el worker, el servidor MCP y el frontend. `scripts/start.sh` prepara todo lo necesario y lo inicia.

## Inicio Rápido

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

En la primera ejecución, el script escribe `.env` y los dos archivos de configuración `config/sylvode.compose.toml` y `config/sylvode.compose.mcp.toml`, los valida, compila los binarios de release en el host y ejecuta `docker compose up -d --build`. Consulta [Instalación](../getting-started/installation#method-1-docker-compose-recommended) para los detalles y [Configuración](../configuration/#docker-compose-files) para los archivos.

## Cómo Se Construyen las Imágenes

Las imágenes `api`, `worker` y `mcp-server` usan `Dockerfile.prebuilt`, que copia un binario de `target/release` del host (`APP_BIN`) en una imagen de ejecución (`RUNTIME_BASE`, tomada de `SYLVODE_RUNTIME_BASE`). La imagen de ejecución debe incluir una glibc al menos tan reciente como la del host; en hosts Debian, `scripts/start.sh` elige un `debian:<codename>-slim` compatible y lo guarda en `.env`.

La imagen `frontend` se construye a partir de `frontend/Dockerfile` con Bun dentro del contenedor de compilación y se sirve con nginx. `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` sirve en su lugar un `frontend/build` existente.

## Arquitectura de Servicios

```mermaid
graph LR
    subgraph Docker["Compose network openpr-network"]
        PG["postgres<br/>:5432"]
        API["api<br/>:8080"]
        WORKER["worker"]
        MCP["mcp-server<br/>:8090"]
        FE["frontend<br/>nginx :80"]
    end

    API --> PG
    WORKER --> PG
    MCP --> API
    FE -->|"/api"| API

    USER["Browser"] -->|"host :3000"| FE
    AIBOT["AI assistants"] -->|"host :8090"| MCP
    CLIENT["API clients"] -->|"host :8081"| API
```

Los puertos dentro de las cajas son puertos del contenedor. Los puertos del host se publican en `${SYLVODE_BIND_HOST:-127.0.0.1}`; PostgreSQL no se publica.

## Servicios

### postgres

```yaml
postgres:
  image: postgres:16
  environment:
    POSTGRES_DB: openpr
    POSTGRES_USER: openpr
    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD for PostgreSQL}
  expose:
    - "5432"
  volumes:
    - pgdata:/var/lib/postgresql/data
    - ./migrations:/docker-entrypoint-initdb.d
```

En el primer arranque con un volumen `pgdata` vacío, la imagen de PostgreSQL inicializa la base de datos y ejecuta los archivos de `migrations/`. La API también aplica cualquier migración pendiente al arrancar.

### api

```yaml
api:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      RUNTIME_BASE: ${SYLVODE_RUNTIME_BASE:-debian:bookworm-slim}
      APP_BIN: api
  command: ["/app/api", "--config", "/app/config/sylvode.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_API_PORT:-8081}:8080"
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
  depends_on:
    postgres:
      condition: service_healthy
```

El `config/sylvode.compose.toml` generado fija `bind_addr = "0.0.0.0:8080"` porque el nginx del frontend redirige a `api:8080`.

### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

El worker lee el mismo archivo que la API y no publica ningún puerto.

### mcp-server

```yaml
mcp-server:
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
  depends_on:
    api:
      condition: service_healthy
```

Su archivo contiene solo `[logging]` y `[mcp]`, con `api_url = "http://api:8080"`. Cada solicitud HTTP debe llevar el propio token de bot del cliente; consulta [Servidor MCP](../mcp-server/#authentication).

### frontend

```yaml
frontend:
  build:
    context: ./frontend
    dockerfile: ${SYLVODE_FRONTEND_DOCKERFILE:-Dockerfile}
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_FRONTEND_PORT:-3000}:80"
  depends_on:
    api:
      condition: service_healthy
```

### webhook (Opcional) {#webhook}

El servicio `webhook` ejecuta un receptor [Sylvode Webhook](/es/sylvode-webhook/) y solo se inicia con el perfil `connectors`:

```bash
docker compose --profile connectors up -d webhook
```

La definición del servicio en `docker-compose.yml`:

```yaml
webhook:
  profiles:
    - connectors
  image: ${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}
  volumes:
    - ${SYLVODE_WEBHOOK_CONFIG:-./config/sylvode-webhook.example.toml}:/etc/sylvode-webhook/config.toml:ro
  command: ["/app/sylvode-webhook", "/etc/sylvode-webhook/config.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}:9090"
  restart: unless-stopped
```

`SYLVODE_WEBHOOK_IMAGE` y `SYLVODE_WEBHOOK_CONFIG` sustituyen la imagen y el archivo de configuración; `scripts/start.sh` también traslada a ellas las variables heredadas `OPENPR_WEBHOOK_IMAGE` y `OPENPR_WEBHOOK_CONFIG`, con un aviso de obsolescencia.

El nombre de imagen `ghcr.io/sylvode/sylvode-webhook` solo existe a partir de la primera versión de Sylvode Webhook posterior a 0.3.3. Cada una de esas versiones publica además la imagen con el nombre de imagen heredado y el mismo digest, y la imagen contiene tanto `/app/sylvode-webhook` como el ejecutable heredado (consulta [Instalación](/es/sylvode-webhook/getting-started/installation)). Hasta que se publique esa versión, iniciar el perfil con los valores predeterminados falla al descargar la imagen. Para ejecutar una versión anterior, fija `SYLVODE_WEBHOOK_IMAGE` en una etiqueta concreta de la imagen heredada y sustituye el `command` del servicio por el ejecutable heredado, porque las imágenes hasta 0.3.3 no contienen `/app/sylvode-webhook`; ambos nombres heredados aparecen en [Migrar desde OpenPR](../getting-started/migrating-from-openpr).

Edita el archivo de configuración antes de iniciar el servicio. Su entrada `security.webhook_secrets` es el marcador `replace_with_webhook_secret` y debe sustituirse por el `secret` de la suscripción de webhook creada en Sylvode. Sylvode Webhook se niega a arrancar con un secreto vacío o con los marcadores de sus propios ejemplos, pero no reconoce este marcador: si se inicia sin cambios, el servicio acepta solicitudes firmadas con un valor conocido públicamente. El ejemplo escucha en `0.0.0.0:9090` con `security.allow_unsigned = false`, como necesita un contenedor; con `allow_unsigned = true` en esta dirección, que no es de loopback, el servicio se niega a arrancar salvo que también se fije `security.allow_unsigned_non_loopback = true`. Una configuración rechazada termina con el estado 1, `restart: unless-stopped` la vuelve a iniciar una y otra vez, y `docker compose logs webhook` muestra el error. Todos los rechazos de arranque aparecen en las [comprobaciones de actualización](https://github.com/sylvode/sylvode#upgrade-checks) del webhook.

## Volúmenes

| Volumen | Propósito |
|---------|-----------|
| `pgdata` | Datos de PostgreSQL |
| `./uploads` | Archivos subidos (`[storage] dir = "/app/uploads"` en el archivo generado) |
| `./migrations` | Migraciones SQL para la primera inicialización de la base de datos |
| `./config/*.toml` | Archivos de configuración, montados en solo lectura |

Los contenedores se ejecutan con uid 1000; `scripts/start.sh` avisa cuando `./uploads` o los archivos de configuración pertenecen a otro uid.

## Health Checks

| Servicio | Comprobación | Intervalo |
|----------|--------------|-----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

## Operaciones Habituales

```bash
# View logs
docker compose logs -f api
docker compose logs -f mcp-server

# Restart a service
docker compose restart api

# Rebuild the binaries and restart
cargo build --workspace --release
docker compose up -d --build api

# Stop all services
docker compose down

# Stop and remove volumes (WARNING: deletes the database)
docker compose down -v

# Open psql in the database container
docker compose exec postgres psql -U openpr -d openpr

# Validate the configuration files without starting anything
bash scripts/start.sh --check-config
```

## Podman

`scripts/start.sh` ejecuta `docker compose`; en un host con Podman, proporciona un comando `docker` respaldado por Podman y un proveedor de compose. Con podman-compose, `SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` compila una vez e inicia los servicios en orden de dependencias. El nginx del frontend toma su resolver DNS del `/etc/resolv.conf` del contenedor al arrancar, así que no hace falta ningún ajuste de resolver específico de Podman. Con Podman rootless, corrige la propiedad de `./uploads` con `podman unshare chown -R 1000:1000 uploads`, como sugiere `scripts/start.sh`.

## Próximos Pasos

- [Despliegue en Producción](./production) -- Proxy inverso, HTTPS y seguridad
- [Configuración](../configuration/) -- El archivo de configuración y las variables de compose
- [Resolución de Problemas](../troubleshooting/) -- Problemas comunes
