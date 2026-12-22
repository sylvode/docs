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
| Toolchain de Rust | Instalación con compose y compilación desde el código fuente | `scripts/start.sh` ejecuta `cargo build --workspace --release` en el host, y `Dockerfile.prebuilt` copia esos binarios en las imágenes. `rust-toolchain.toml` fija Rust 1.97.1 |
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
| `webhook` | `9090`, solo con el perfil `connectors` | Receptor opcional [Sylvode Webhook](/es/sylvode-webhook/) |

Los puertos se publican en `127.0.0.1` salvo que `SYLVODE_BIND_HOST` indique otra cosa; consulta [Configuración](../configuration/#docker-compose-variables) para las variables de compose.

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
La interfaz web no tiene página de registro. La primera cuenta se crea con `POST /api/v1/auth/register` mientras la base de datos no tiene usuarios, y se convierte en administrador del sistema. Hazlo antes de que otros puedan alcanzar la API; consulta el [Inicio Rápido](./quickstart).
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

Fija al menos `database.url` y `auth.jwt_secret` para la API y el worker, y la sección `[mcp]` para el servidor MCP. Una ejecución en el host llega a PostgreSQL por el puerto publicado, así que `database.url` debe indicar `localhost`, no el nombre de host de compose `postgres`. Consulta la [Referencia de Configuración](../configuration/).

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

- [Inicio Rápido](./quickstart) -- Crea el primer administrador, espacio de trabajo y proyecto
- [Despliegue con Docker](../deployment/docker) -- El stack de compose en detalle
- [Despliegue en Producción](../deployment/production) -- Proxy inverso, secretos y copias de seguridad
