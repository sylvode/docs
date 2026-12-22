---
title: Despliegue en Producción
description: Despliega Sylvode en producción detrás de un proxy inverso con HTTPS, con secretos reales en los archivos de configuración, copias de seguridad de PostgreSQL y una lista de verificación de seguridad.
---

# Despliegue en Producción

Esta guía explica cómo ejecutar en producción el stack de compose incluido, con HTTPS, un proxy inverso, secretos reales y copias de seguridad.

## Arquitectura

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

## Requisitos Previos

- Un host con Docker y el plugin `docker compose` (o Podman), una toolchain de Rust y Python 3.11+, como se indica en [Instalación](../getting-started/installation#prerequisites)
- Un nombre de dominio que apunte al host

## Paso 1: Generar y Revisar la Configuración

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

## Paso 2: Iniciar el Stack

```bash
bash scripts/start.sh
```

El script compila los binarios, inicia los servicios y espera hasta que la API, el servidor MCP y el frontend respondan en `127.0.0.1`.

## Paso 3: Configurar el Proxy Inverso

Con Caddy en el host:

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy obtiene y renueva los certificados TLS automáticamente. Con nginx, redirige el nombre de host a `127.0.0.1:3000` y obtén los certificados con tu herramienta habitual.

## Paso 4: Crear el Administrador

La primera cuenta se crea con `POST /api/v1/auth/register` mientras no exista ningún usuario; se convierte en administrador del sistema. Hazlo justo después del primer arranque, antes de compartir la URL:

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

A partir de ahí, el registro requiere el token de un administrador.

## Exponer el Servidor MCP

El servidor MCP se publica en `127.0.0.1:8090`. Si los clientes de IA remotos lo necesitan, colócalo detrás del proxy inverso con su propio nombre de host o ruta. Toda solicitud salvo `/health` debe llevar el propio token `Authorization: Bearer opr_...` del cliente, y el servidor no tiene identidad propia, así que un cliente sin autenticar no alcanza nada más que `/health`.

Para SSE a través de un proxy, desactiva el búfer de respuestas en `/sse`, por ejemplo con `flush_interval -1` de Caddy.

## Lista de Verificación de Seguridad

### Autenticación

- [ ] `auth.jwt_secret` es un valor aleatorio de al menos 16 caracteres (se recomiendan 64 hexadecimales)
- [ ] La duración de los tokens (`access_ttl_seconds`, `refresh_ttl_seconds`) se ajusta a tu política
- [ ] La primera cuenta de administrador se creó inmediatamente después del despliegue
- [ ] Los tokens de bot tienen los permisos más restringidos posibles (`read`, `write`, `admin`) y la superficie de transporte adecuada

### Base de Datos

- [ ] Un `POSTGRES_PASSWORD` robusto, idéntico a la contraseña de `database.url`
- [ ] PostgreSQL no se publica (el archivo de compose solo lo `expose` en la red de compose)
- [ ] Copias de seguridad periódicas (ver más abajo)

### Red

- [ ] HTTPS a través del proxy inverso
- [ ] `SYLVODE_BIND_HOST` se mantiene en `127.0.0.1` salvo que algo fuera del host deba alcanzar los puertos directamente
- [ ] Un firewall que solo permita los puertos del proxy
- [ ] `[outbound] allowed_hosts` enumera solo los receptores de webhooks internos que necesitas, y `allow_private` sigue en `false`

### Aplicación

- [ ] `[logging] filter` sin directivas `debug` ni `trace` en producción
- [ ] Uso de disco de `./uploads` monitorizado, o `[storage] backend = "s3"`
- [ ] Rotación de logs de los contenedores configurada

## Copias de Seguridad de la Base de Datos

`scripts/backup-db.sh` escribe un `pg_dump` comprimido con gzip de la base de datos `openpr` en `backups/openpr_backup_<timestamp>.sql.gz` y conserva las últimas 7 copias:

```bash
bash scripts/backup-db.sh
```

Ejecútalo desde cron, por ejemplo cada día a las 2 AM:

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` restaura una copia de seguridad: elimina y vuelve a crear la base de datos `openpr`, así que reinicia `api`, `worker` y `mcp-server` después.

## Monitorización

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

## Consideraciones de Escalado

- **Worker**: los pipelines respaldados por colas toman filas con `SELECT ... FOR UPDATE SKIP LOCKED`, y la liquidación de la gobernanza toma un advisory lock de la base de datos, así que varias instancias del worker pueden compartir una misma base de datos.
- **Servidor MCP**: no mantiene conexión con la base de datos ni identidad propia; cada llamada se reenvía a la API.
- **PostgreSQL**: para alta disponibilidad, usa replicación de PostgreSQL o una base de datos gestionada y apunta `database.url` a ella.

## Actualización

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` conserva los archivos de configuración existentes, recompila los binarios y vuelve a crear los contenedores. La API aplica las nuevas migraciones al arrancar. Si actualizas desde una versión con el nombre OpenPR, lee primero [Migrar desde OpenPR](../getting-started/migrating-from-openpr).

## Próximos Pasos

- [Despliegue con Docker](./docker) -- El stack de compose en detalle
- [Configuración](../configuration/) -- Todas las claves de configuración
- [Resolución de Problemas](../troubleshooting/) -- Problemas comunes
