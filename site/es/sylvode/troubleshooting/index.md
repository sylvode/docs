---
title: Resolución de Problemas
description: "Soluciones para problemas comunes de Sylvode: errores de configuración, conexiones a la base de datos, autenticación, tokens de bot, Docker y Podman, el servidor MCP y el frontend."
---
# Resolución de Problemas

Esta página cubre los problemas comunes y sus soluciones al ejecutar Sylvode.

## Configuración

### "configuration file not found"

```
Error: configuration file not found at /path/./config/sylvode.toml. Sylvode is configured by file only and reads no environment variables: ...
```

Los binarios solo leen su archivo TOML, relativo al directorio de trabajo salvo que se indique `--config`. Las variables de entorno, como una URL de base de datos, se ignoran.

**Solución**: Copia `config/sylvode.example.toml` a `config/sylvode.toml`, sustituye cada marcador `replace_with_*` e inicia el binario desde el directorio que contiene `config/`, o pasa `--config /absolute/path/to/sylvode.toml`.

### "both config/sylvode.toml and legacy config/openpr.toml exist"

Están presentes tanto el archivo nuevo como el heredado, y Sylvode no elige uno en silencio.

**Solución**: Elimina o archiva uno de los dos, o pasa `--config` explícitamente. Consulta [Migrar desde OpenPR](/es/sylvode/getting-started/installation#migrating-from-openpr).

### El Arranque Falla con "unknown field" o una Lista de Valores Inutilizables

Las claves desconocidas se rechazan, y la validación informa de todos los valores ausentes o no válidos en un único error. Un archivo que todavía contenga el `mcp.auth_token` eliminado se rechaza con una explicación.

**Solución**: Corrige todos los valores indicados de una sola vez, usando `config/sylvode.example.toml` como referencia. Para los archivos de compose, `bash scripts/start.sh --check-config` informa de los problemas sin iniciar nada.

## Conexión a la Base de Datos

### La API Falla al Iniciar con "connection refused"

**Solución**: En el stack de compose, la API espera al health check de PostgreSQL (`depends_on` con `condition: service_healthy`). Para una ejecución en el host, `database.url` debe indicar `localhost` y el puerto publicado, no el nombre de host de compose `postgres`; `scripts/dev-up.sh` publica el PostgreSQL de compose en `127.0.0.1:5432`.

### Todas las Consultas Fallan con un Error de Autenticación

La contraseña de `database.url` no coincide con aquella con la que se inicializó el volumen de PostgreSQL. La imagen de PostgreSQL aplica `POSTGRES_PASSWORD` solo cuando inicializa un volumen vacío.

**Solución**: Haz que `database.url` en `config/sylvode.compose.toml` use la contraseña con la que se creó el volumen. `scripts/start.sh` se niega a arrancar cuando `.env` y `database.url` no coinciden.

### Migraciones

La API aplica las migraciones pendientes al arrancar y las registra en su registro de migraciones; un fallo de migración detiene la API. `[migrations] replay` y `continue_on_error` existen para la recuperación y deben desactivarse de nuevo después.

## Autenticación

### "Invalid token" Después de un Reinicio

Los tokens se firman con `auth.jwt_secret`. Si el valor cambia, todos los tokens existentes dejan de ser válidos.

**Solución**: Mantén `auth.jwt_secret` fijo en el archivo de configuración y vuelve a iniciar sesión después de rotarlo.

### El Registro Devuelve "admin access required"

El registro solo está abierto mientras no exista ningún usuario. Después de la primera cuenta, `POST /api/v1/auth/register` requiere el token de un administrador del sistema.

**Solución**: Crea más cuentas como administrador (**Admin → Users**). Si otra persona creó la primera cuenta, promueve tu cuenta en la base de datos:

```bash
docker compose exec postgres psql -U openpr -d openpr \
  -c "UPDATE users SET role = 'admin' WHERE email = 'your@email.com';"
```

### Un Token de Bot Se Rechaza con "bot credential is not valid for the presented transport"

Los tokens de bot están vinculados a una única superficie de transporte. Un token creado en la interfaz web usa `rest` y se rechaza cuando se presenta a través del servidor MCP o de la CLI.

**Solución**: Crea un token con el `transport_surface` adecuado (`mcp_stdio`, `mcp_http`, `mcp_sse` o `cli`); consulta [Tokens de Bot](/es/sylvode/workspace/#bot-tokens).

## Docker / Podman

### `scripts/start.sh` Indica que una Ruta de Configuración Es un Directorio

`docker compose` crea un directorio cuando monta un archivo de configuración que todavía no existe.

**Solución**: Elimina el directorio (`rmdir config/sylvode.compose.toml`) y vuelve a ejecutar `scripts/start.sh`.

### Los Contenedores Terminan con un Error de glibc

Los binarios se compilan en el host y se copian en `SYLVODE_RUNTIME_BASE`, que debe incluir una glibc al menos tan reciente como la del host.

**Solución**: Fija `SYLVODE_RUNTIME_BASE` en `.env` a una imagen compatible, por ejemplo `debian:trixie-slim` en un host Debian 13. En hosts Debian, `scripts/start.sh` lo hace automáticamente.

### Las Subidas Fallan con 500

Los contenedores se ejecutan con uid 1000 y no pueden escribir en `./uploads`.

**Solución**: `sudo chown -R 1000:1000 uploads`, o con Podman rootless `podman unshare chown -R 1000:1000 uploads`.

### El Frontend Muestra "502 Bad Gateway"

El nginx del frontend no puede alcanzar la API.

**Solución**: Comprueba que:
1. El contenedor de la API está en ejecución: `docker compose ps`
2. La API responde dentro de su contenedor: `docker compose exec api curl -f http://localhost:8080/health`
3. La API escucha en `0.0.0.0:8080` dentro del contenedor (`[server] bind_addr` en `config/sylvode.compose.toml`), porque nginx redirige a `api:8080`

### Conflictos de Puertos

Otro servicio ya usa un puerto publicado.

**Solución**: Cambia el puerto del host en `.env` en lugar de editar `docker-compose.yml`:

```bash
SYLVODE_API_PORT=8082
SYLVODE_FRONTEND_PORT=3001
SYLVODE_MCP_PORT=8091
```

## Servidor MCP

### Todas las Solicitudes Devuelven 401

`/mcp/rpc`, `/sse` y `/messages` requieren `Authorization: Bearer <opr_ bot token>`; solo `/health` está abierto.

**Solución**: Envía en el encabezado tu propio token de bot del espacio de trabajo, creado con `transport_surface` `mcp_http` o `mcp_sse` para un servidor compartido.

### Las Llamadas a Herramientas Fallan Aunque el Servidor Está en Ejecución

El servidor MCP reenvía cada llamada a la API en `mcp.api_url`.

**Solución**: Revisa la sección `[mcp]` del archivo que lee el servidor:

- `api_url` debe ser accesible desde donde se ejecuta el servidor: `http://api:8080` dentro de la red de compose, `http://localhost:8081` desde el host
- `workspace_id` debe ser el UUID del espacio de trabajo al que pertenece tu token de bot
- para stdio, `bot_token` debe ser un token `opr_` válido creado para `mcp_stdio`

### El Transporte stdio No Funciona

**Solución**: Usa rutas absolutas para el binario y para `--config`, porque el cliente MCP decide el directorio de trabajo:

```json
{
  "mcpServers": {
    "sylvode": {
      "command": "/absolute/path/to/mcp-server",
      "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
    }
  }
}
```

El servidor registra en stderr; stdout solo transporta JSON-RPC.

### La Conexión SSE Se Cae

Los proxies inversos pueden almacenar en búfer los flujos SSE o cortarlos por tiempo de espera.

**Solución**: Desactiva el búfer para el endpoint SSE, por ejemplo:

```
# Caddy
reverse_proxy /sse localhost:8090 {
    flush_interval -1
}
```

## Frontend

### El Inicio de Sesión Funciona pero las Páginas Siguen Vacías

Las solicitudes a la API están fallando. Revisa en la consola del navegador (F12) las solicitudes `/api` fallidas.

**Solución**: Sirve el frontend a través de su nginx (u otro proxy) para que `/api` llegue a la API en el mismo origen, como hace el stack de compose.

## Rendimiento

### Búsquedas Lentas

La búsqueda usa coincidencia de subcadenas sin distinguir mayúsculas (`ILIKE`) sobre los títulos y descripciones de las incidencias, los nombres y claves de los proyectos y el cuerpo de los comentarios.

**Solución**: Acota la búsqueda con `type` y `limit`, o busca en un solo proyecto con `work_items.list` y sus filtros.

## Obtener Ayuda

Si tu problema no aparece aquí:

1. Consulta las [incidencias de GitHub](https://github.com/sylvode/sylvode/issues) para ver problemas conocidos.
2. Revisa los logs de la API, el worker y el servidor MCP (`docker compose logs`).
3. Abre una nueva incidencia con la salida del error, tu entorno y los pasos para reproducirlo.
