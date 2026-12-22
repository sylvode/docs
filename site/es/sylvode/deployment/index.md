---
title: Despliegue
---

# Despliegue

---

## Despliegue con Docker {#docker}

Sylvode incluye un `docker-compose.yml` que ejecuta PostgreSQL, la API, el worker, el servidor MCP y el frontend. `scripts/start.sh` prepara todo lo necesario y lo inicia.

### Inicio Rápido

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

En la primera ejecución, el script escribe `.env` y los dos archivos de configuración `config/sylvode.compose.toml` y `config/sylvode.compose.mcp.toml`, los valida, compila los binarios de release en el host y ejecuta `docker compose up -d --build`. Consulta [Instalación](/es/sylvode/getting-started/installation#method-1-docker-compose-recommended) para los detalles y [Configuración](/es/sylvode/configuration/#docker-compose-files) para los archivos.

### Cómo Se Construyen las Imágenes

Las imágenes `api`, `worker` y `mcp-server` usan `Dockerfile.prebuilt`, que copia un binario de `target/release` del host (`APP_BIN`) en una imagen de ejecución (`RUNTIME_BASE`, tomada de `SYLVODE_RUNTIME_BASE`). La imagen de ejecución debe incluir una glibc al menos tan reciente como la del host; en hosts Debian, `scripts/start.sh` elige un `debian:<codename>-slim` compatible y lo guarda en `.env`.

La imagen `frontend` se construye a partir de `frontend/Dockerfile` con Bun dentro del contenedor de compilación y se sirve con nginx. `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` sirve en su lugar un `frontend/build` existente.

### Arquitectura de Servicios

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

### Servicios

#### postgres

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

#### api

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

#### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

El worker lee el mismo archivo que la API y no publica ningún puerto.

#### mcp-server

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

Su archivo contiene solo `[logging]` y `[mcp]`, con `api_url = "http://api:8080"`. Cada solicitud HTTP debe llevar el propio token de bot del cliente; consulta [Servidor MCP](/es/sylvode/mcp-server/#authentication).

#### frontend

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

#### webhook (Opcional) {#webhook}

El servicio `webhook` ejecuta un receptor Sylvode Webhook y solo se inicia con el perfil `connectors`:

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

El nombre de imagen `ghcr.io/sylvode/sylvode-webhook` solo existe a partir de la primera versión de Sylvode Webhook posterior a 0.3.3. Cada una de esas versiones publica además la imagen con el nombre de imagen heredado y el mismo digest, y la imagen contiene tanto `/app/sylvode-webhook` como el ejecutable heredado (consulta Instalación). Hasta que se publique esa versión, iniciar el perfil con los valores predeterminados falla al descargar la imagen. Para ejecutar una versión anterior, fija `SYLVODE_WEBHOOK_IMAGE` en una etiqueta concreta de la imagen heredada y sustituye el `command` del servicio por el ejecutable heredado, porque las imágenes hasta 0.3.3 no contienen `/app/sylvode-webhook`; ambos nombres heredados aparecen en [Migrar desde OpenPR](/es/sylvode/getting-started/installation#migrating-from-openpr).

Edita el archivo de configuración antes de iniciar el servicio. Su entrada `security.webhook_secrets` es el marcador `replace_with_webhook_secret` y debe sustituirse por el `secret` de la suscripción de webhook creada en Sylvode. Sylvode Webhook se niega a arrancar con un secreto vacío o con los marcadores de sus propios ejemplos, pero no reconoce este marcador: si se inicia sin cambios, el servicio acepta solicitudes firmadas con un valor conocido públicamente. El ejemplo escucha en `0.0.0.0:9090` con `security.allow_unsigned = false`, como necesita un contenedor; con `allow_unsigned = true` en esta dirección, que no es de loopback, el servicio se niega a arrancar salvo que también se fije `security.allow_unsigned_non_loopback = true`. Una configuración rechazada termina con el estado 1, `restart: unless-stopped` la vuelve a iniciar una y otra vez, y `docker compose logs webhook` muestra el error. Todos los rechazos de arranque aparecen en las [comprobaciones de actualización](https://github.com/sylvode/sylvode#upgrade-checks) del webhook.

### Volúmenes

| Volumen | Propósito |
|---------|-----------|
| `pgdata` | Datos de PostgreSQL |
| `./uploads` | Archivos subidos (`[storage] dir = "/app/uploads"` en el archivo generado) |
| `./migrations` | Migraciones SQL para la primera inicialización de la base de datos |
| `./config/*.toml` | Archivos de configuración, montados en solo lectura |

Los contenedores se ejecutan con uid 1000; `scripts/start.sh` avisa cuando `./uploads` o los archivos de configuración pertenecen a otro uid.

### Health Checks

| Servicio | Comprobación | Intervalo |
|----------|--------------|-----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

### Operaciones Habituales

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

### Podman

`scripts/start.sh` ejecuta `docker compose`; en un host con Podman, proporciona un comando `docker` respaldado por Podman y un proveedor de compose. Con podman-compose, `SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` compila una vez e inicia los servicios en orden de dependencias. El nginx del frontend toma su resolver DNS del `/etc/resolv.conf` del contenedor al arrancar, así que no hace falta ningún ajuste de resolver específico de Podman. Con Podman rootless, corrige la propiedad de `./uploads` con `podman unshare chown -R 1000:1000 uploads`, como sugiere `scripts/start.sh`.

### Próximos Pasos

- [Despliegue en Producción](#production) -- Proxy inverso, HTTPS y seguridad
- [Configuración](/es/sylvode/configuration/) -- El archivo de configuración y las variables de compose
- [Resolución de Problemas](/es/sylvode/troubleshooting/) -- Problemas comunes

---

## Despliegue en Producción {#production}

Esta guía explica cómo ejecutar en producción el stack de compose incluido, con HTTPS, un proxy inverso, secretos reales y copias de seguridad.

### Arquitectura

```mermaid
graph LR
    INTERNET["Internet<br/>:443"] --> PROXY["Reverse proxy<br/>(Caddy or nginx), TLS"]
    PROXY --> FE["frontend<br/>127.0.0.1:3000"]
    FE -->|"/api"| API["api<br/>container :8080"]
    PROXY -.->|"optional"| MCP["mcp-server<br/>127.0.0.1:8090"]
    MCP --> API
    API --> PG["postgres"]
    WORKER["worker"] --> PG
```

El nginx del frontend sirve la interfaz web y redirige `/api` a la API, de modo que un único nombre de host público delante del puerto `3000` sirve ambos. El stack de compose publica sus puertos en `127.0.0.1` por defecto, lo que hace que solo sean accesibles a través del proxy inverso en el mismo host.

### Requisitos Previos

- Un host con Docker y el plugin `docker compose` (o Podman), una toolchain de Rust y Python 3.11+, como se indica en [Instalación](/es/sylvode/getting-started/installation#prerequisites)
- Un nombre de dominio que apunte al host

### Paso 1: Generar y Revisar la Configuración

```bash
git clone https://github.com/sylvode/sylvode.git /opt/sylvode
cd /opt/sylvode
bash scripts/start.sh --check-config
```

Esto escribe `.env`, `config/sylvode.compose.toml` y `config/sylvode.compose.mcp.toml` con valores de arranque aleatorios y los valida, sin iniciar nada. Antes de pasar a producción:

- Revisa `config/sylvode.compose.toml`: `[auth] jwt_secret` es un valor aleatorio de 64 caracteres hexadecimales; sustitúyelo si necesitas uno concreto (`openssl rand -hex 32`). Rotarlo más adelante invalida todos los tokens emitidos.
- `POSTGRES_PASSWORD` en `.env` y la contraseña dentro de `database.url` deben seguir siendo idénticas; `scripts/start.sh` se niega a continuar cuando difieren. La imagen de PostgreSQL aplica la contraseña solo cuando inicializa un volumen vacío.
- `config/sylvode.compose.mcp.toml` contiene valores provisionales de `bot_token` y `workspace_id` que solo sirven para superar la validación. Sustituye `workspace_id` por el UUID de tu espacio de trabajo cuando exista; el transporte HTTP atiende cada solicitud con el propio token de bot del cliente, así que allí no se usa `bot_token`.
- Fija `[logging] format = "json"` (el valor generado por defecto) para los recolectores de logs.

::: danger Secretos
Los archivos generados contienen secretos y no se incluyen en commits. Tienen modo `644` para que los contenedores puedan leerlos; restringe en su lugar el directorio de despliegue (por ejemplo, `chmod 750 /opt/sylvode`).
:::

### Paso 2: Iniciar el Stack

```bash
bash scripts/start.sh
```

El script compila los binarios, inicia los servicios y espera hasta que la API, el servidor MCP y el frontend respondan en `127.0.0.1`.

### Paso 3: Configurar el Proxy Inverso

Con Caddy en el host:

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy obtiene y renueva los certificados TLS automáticamente. Con nginx, redirige el nombre de host a `127.0.0.1:3000` y obtén los certificados con tu herramienta habitual.

### Paso 4: Crear el Administrador

La primera cuenta se crea con `POST /api/v1/auth/register` mientras no exista ningún usuario; se convierte en administrador del sistema. Hazlo justo después del primer arranque, antes de compartir la URL:

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

A partir de ahí, el registro requiere el token de un administrador.

### Exponer el Servidor MCP

El servidor MCP se publica en `127.0.0.1:8090`. Si los clientes de IA remotos lo necesitan, colócalo detrás del proxy inverso con su propio nombre de host o ruta. Toda solicitud salvo `/health` debe llevar el propio token `Authorization: Bearer opr_...` del cliente, y el servidor no tiene identidad propia, así que un cliente sin autenticar no alcanza nada más que `/health`.

Para SSE a través de un proxy, desactiva el búfer de respuestas en `/sse`, por ejemplo con `flush_interval -1` de Caddy.

### Lista de Verificación de Seguridad

#### Autenticación

- [ ] `auth.jwt_secret` es un valor aleatorio de al menos 16 caracteres (se recomiendan 64 hexadecimales)
- [ ] La duración de los tokens (`access_ttl_seconds`, `refresh_ttl_seconds`) se ajusta a tu política
- [ ] La primera cuenta de administrador se creó inmediatamente después del despliegue
- [ ] Los tokens de bot tienen los permisos más restringidos posibles (`read`, `write`, `admin`) y la superficie de transporte adecuada

#### Base de Datos

- [ ] Un `POSTGRES_PASSWORD` robusto, idéntico a la contraseña de `database.url`
- [ ] PostgreSQL no se publica (el archivo de compose solo lo `expose` en la red de compose)
- [ ] Copias de seguridad periódicas (ver más abajo)

#### Red

- [ ] HTTPS a través del proxy inverso
- [ ] `SYLVODE_BIND_HOST` se mantiene en `127.0.0.1` salvo que algo fuera del host deba alcanzar los puertos directamente
- [ ] Un firewall que solo permita los puertos del proxy
- [ ] `[outbound] allowed_hosts` enumera solo los receptores de webhooks internos que necesitas, y `allow_private` sigue en `false`

#### Aplicación

- [ ] `[logging] filter` sin directivas `debug` ni `trace` en producción
- [ ] Uso de disco de `./uploads` monitorizado, o `[storage] backend = "s3"`
- [ ] Rotación de logs de los contenedores configurada

### Copias de Seguridad de la Base de Datos

`scripts/backup-db.sh` escribe un `pg_dump` comprimido con gzip de la base de datos `openpr` en `backups/openpr_backup_<timestamp>.sql.gz` y conserva las últimas 7 copias:

```bash
bash scripts/backup-db.sh
```

Ejecútalo desde cron, por ejemplo cada día a las 2 AM:

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` restaura una copia de seguridad: elimina y vuelve a crear la base de datos `openpr`, así que reinicia `api`, `worker` y `mcp-server` después.

### Monitorización

```bash
# API liveness and readiness (readiness pings the database)
curl -f http://127.0.0.1:8081/health
curl -f http://127.0.0.1:8081/ready

# MCP server
curl -f http://127.0.0.1:8090/health

# Logs
docker compose logs -f
docker compose logs -f api --tail=100
```

### Consideraciones de Escalado

- **Worker**: los pipelines respaldados por colas toman filas con `SELECT ... FOR UPDATE SKIP LOCKED`, y la liquidación de la gobernanza toma un advisory lock de la base de datos, así que varias instancias del worker pueden compartir una misma base de datos.
- **Servidor MCP**: no mantiene conexión con la base de datos ni identidad propia; cada llamada se reenvía a la API.
- **PostgreSQL**: para alta disponibilidad, usa replicación de PostgreSQL o una base de datos gestionada y apunta `database.url` a ella.

### Actualización

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` conserva los archivos de configuración existentes, recompila los binarios y vuelve a crear los contenedores. La API aplica las nuevas migraciones al arrancar. Si actualizas desde una versión con el nombre OpenPR, lee primero [Migrar desde OpenPR](/es/sylvode/getting-started/installation#migrating-from-openpr).

### Próximos Pasos

- [Despliegue con Docker](#docker) -- El stack de compose en detalle
- [Configuración](/es/sylvode/configuration/) -- Todas las claves de configuración
- [Resolución de Problemas](/es/sylvode/troubleshooting/) -- Problemas comunes
