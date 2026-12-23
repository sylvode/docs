---
title: Despliegue y configuracion
---

# Despliegue y configuracion

---

## Despliegue con Docker {#docker}

Dist viene como una única imagen Docker que incluye el binario Go con frontend embebido. No se necesitan contenedores adicionales -- simplemente monta volúmenes para datos persistentes.

### Inicio Rápido

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### Docker Compose

Crea un `docker-compose.yml`:

```yaml
version: "3.8"

services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "127.0.0.1:8000:8000"
    environment:
      DIST_ADMIN_TOKEN: ${DIST_ADMIN_TOKEN}
      DIST_UPLOAD_TOKEN: ${DIST_UPLOAD_TOKEN}
      DIST_PRIMARY_DOMAIN: ${DIST_PRIMARY_DOMAIN:-http://localhost:8000}
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:8000/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s

volumes:
  dist-data:
  dist-uploads:
```

Crea un archivo `.env` junto al archivo compose:

```bash
DIST_ADMIN_TOKEN=your-secure-admin-token
DIST_UPLOAD_TOKEN=your-secure-upload-token
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

Inicia el servicio:

```bash
docker compose up -d
```

### Volúmenes

| Punto de Montaje | Propósito | Copia de Seguridad Requerida |
|------------------|-----------|------------------------------|
| `/data` | Base de datos SQLite | Sí |
| `/app/uploads` | Archivos binarios subidos | Sí (salvo que uses S3) |
| `/app/config.json` | Archivo de configuración (opcional) | Sí |

::: warning Persistencia de Datos
Sin montajes de volúmenes, todos los datos se pierden cuando el contenedor se recrea. Siempre monta `/data` y `/app/uploads` para uso en producción.
:::

### Usar un Archivo de Configuración

Monta un archivo de configuración para control total:

```yaml
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
      - ./config.json:/app/config.json:ro
```

### Comprobación de Salud

Dist expone un endpoint de salud en `/healthz`:

```bash
curl http://localhost:8000/healthz
# {"ok": true}
```

El ejemplo de Docker Compose anterior incluye una configuración de comprobación de salud. Para orquestadores como Kubernetes o Nomad, usa este endpoint para sondeos de liveness y readiness.

### Multi-Arquitectura

La imagen Docker de Dist soporta tanto `linux/amd64` como `linux/arm64`. Docker descarga automáticamente la arquitectura correcta para tu host.

Para compilar imágenes multi-arquitectura tú mismo:

```bash
./scripts/docker-build.sh
```

Esto usa Docker Buildx para crear imágenes para ambas arquitecturas.

### Requisitos de Recursos

Dist es ligero:

| Recurso | Mínimo | Recomendado |
|---------|--------|-------------|
| CPU | 1 núcleo | 2 núcleos |
| RAM | 64 MB | 256 MB |
| Disco | 100 MB (app) | Depende de los archivos subidos |

La base de datos SQLite y el binario Go tienen una sobrecarga mínima. El uso de recursos escala principalmente con el almacenamiento de subidas y las conexiones concurrentes.

### Logs

Ve los logs del contenedor:

```bash
docker logs -f dist
```

Dist escribe logs en stdout en formato estructurado, compatible con herramientas de agregación de logs.

### Actualizar

```bash
docker compose pull
docker compose up -d
```

::: tip Actualizaciones con Tiempo de Inactividad Cero
Dist inicia rápidamente (< 1 segundo). Para actualizaciones con tiempo de inactividad casi cero, usa una comprobación de salud de proxy inverso que enrute automáticamente el tráfico al nuevo contenedor una vez que pase la comprobación de salud.
:::

### Siguientes Pasos

- [Despliegue en Producción](#production) -- Proxy inverso, TLS y seguridad
- [Referencia de Configuración](#configuration) -- Todas las opciones de configuración
- [Resolución de Problemas](/es/dist/troubleshooting/) -- Problemas comunes de Docker

---

## Despliegue en Producción {#production}

Esta guía cubre todo lo necesario para ejecutar Dist en un entorno de producción: proxy inverso con TLS, configuración segura de tokens, estrategia de copias de seguridad y monitoreo.

### Arquitectura

```mermaid
graph LR
    USER["Usuarios / Pipeline CI"]
    PROXY["Proxy Inverso<br/>Nginx / Caddy<br/>Terminación TLS"]
    DIST["Servidor Dist<br/>:8000"]
    DB["SQLite<br/>/data/dist.db"]
    STORAGE["Almacenamiento de Archivos<br/>Local o S3/R2"]

    USER -->|HTTPS :443| PROXY
    PROXY -->|HTTP :8000| DIST
    DIST --> DB
    DIST --> STORAGE
```

### Configuración del Proxy Inverso

#### Caddy (Recomendado)

Caddy obtiene y renueva automáticamente los certificados TLS de Let's Encrypt:

```
dist.example.com {
    reverse_proxy localhost:8000
}
```

Eso es todo. Caddy maneja HTTPS, HTTP/2 y la gestión de certificados automáticamente.

#### Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name dist.example.com;

    ssl_certificate /etc/letsencrypt/live/dist.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/dist.example.com/privkey.pem;

    client_max_body_size 2G;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Large file uploads
        proxy_request_buffering off;
        proxy_read_timeout 600s;
    }
}

server {
    listen 80;
    server_name dist.example.com;
    return 301 https://$host$request_uri;
}
```

::: warning client_max_body_size
Establece `client_max_body_size` lo suficientemente grande para tus builds más grandes. Los archivos IPA y APK pueden tener cientos de megabytes. El ejemplo anterior permite hasta 2 GB.
:::

#### Obtener Certificado TLS

Usando Certbot con Nginx:

```bash
sudo certbot --nginx -d dist.example.com
```

Usando Certbot standalone:

```bash
sudo certbot certonly --standalone -d dist.example.com
```

### Lista de Verificación de Seguridad

#### 1. Cambiar Tokens Predeterminados

Genera tokens aleatorios seguros:

```bash
# Generate a random 32-character token
openssl rand -hex 16
```

Configúralos via variables de entorno o en el archivo de configuración:

```bash
DIST_ADMIN_TOKEN=$(openssl rand -hex 16)
DIST_UPLOAD_TOKEN=$(openssl rand -hex 16)
```

#### 2. Vincular a Localhost

Solo expone Dist a través del proxy inverso:

```yaml
ports:
  - "127.0.0.1:8000:8000"  # Not 0.0.0.0:8000
```

#### 3. Configurar el Dominio Principal

Configura el dominio público correcto para los manifiestos y callbacks de iOS:

```bash
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

::: danger Manifiestos iOS
Si `primary_domain` es incorrecto, la instalación OTA de iOS fallará. El manifest plist contiene URLs de descarga que iOS usa para obtener el archivo IPA. Estas URLs deben ser accesibles desde el dispositivo del usuario.
:::

#### 4. Tokens de Subida Separados

Emite diferentes tokens de subida para diferentes pipelines de CI/CD o miembros del equipo:

```json
{
  "auth": {
    "upload_tokens": [
      "token-for-ios-pipeline",
      "token-for-android-pipeline",
      "token-for-desktop-pipeline"
    ],
    "admin_tokens": [
      "admin-token-for-ops-team"
    ]
  }
}
```

Esto permite revocar tokens individuales sin interrumpir otros pipelines.

### Estrategia de Copias de Seguridad

#### Qué Respaldar

| Componente | Ruta | Tamaño | Frecuencia |
|------------|------|--------|------------|
| Base de datos SQLite | `/data/dist.db` | Pequeño (< 100 MB típicamente) | Diario |
| Archivos subidos | `/app/uploads/` | Puede ser grande | Después de cada subida (o usar S3) |
| Archivo de configuración | `config.json` | Mínimo | Al cambiar |

#### Copia de Seguridad SQLite

```bash
# Copy the database file (safe while Dist is running -- SQLite uses WAL mode)
cp /data/dist.db /backups/dist-$(date +%Y%m%d).db
```

#### Script de Copia de Seguridad Automatizado

```bash
#!/bin/bash
BACKUP_DIR="/backups/dist"
DATE=$(date +%Y%m%d-%H%M)

mkdir -p "$BACKUP_DIR"

# Database
cp /path/to/data/dist.db "$BACKUP_DIR/dist-$DATE.db"

# Uploads (if using local storage)
tar czf "$BACKUP_DIR/uploads-$DATE.tar.gz" /path/to/uploads/

# Cleanup old backups (keep 30 days)
find "$BACKUP_DIR" -name "*.db" -mtime +30 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete
```

::: tip Almacenamiento S3
Si usas almacenamiento compatible con S3 (R2, AWS S3, MinIO), los archivos subidos ya están en un backend de almacenamiento redundante. Solo necesitas respaldar la base de datos SQLite.
:::

### Monitoreo

#### Comprobación de Salud

Monitorea el endpoint `/healthz`:

```bash
curl -sf http://localhost:8000/healthz || echo "Dist is down"
```

#### Con Monitoreo de Disponibilidad

Apunta tu servicio de monitoreo de disponibilidad (UptimeRobot, Hetrix, etc.) a:

```
https://dist.example.com/healthz
```

Respuesta esperada: `{"ok": true}` con HTTP 200.

#### Monitoreo de Logs

Dist escribe logs en stdout. Usa el driver de logs de tu runtime de contenedor para reenviar logs a tu sistema de agregación:

```yaml
services:
  dist:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### Docker Compose Completo para Producción

```yaml
version: "3.8"

services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "127.0.0.1:8000:8000"
    environment:
      DIST_ADMIN_TOKEN: ${DIST_ADMIN_TOKEN}
      DIST_UPLOAD_TOKEN: ${DIST_UPLOAD_TOKEN}
      DIST_PRIMARY_DOMAIN: https://dist.example.com
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:8000/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
    deploy:
      resources:
        limits:
          memory: 512M

volumes:
  dist-data:
  dist-uploads:
```

### Siguientes Pasos

- [Despliegue con Docker](#docker) -- Conceptos básicos de Docker y configuración
- [Referencia de Configuración](#configuration) -- Todos los ajustes
- [Resolución de Problemas](/es/dist/troubleshooting/) -- Problemas comunes de producción

---

## Referencia de Configuración {#configuration}

Dist puede configurarse a través de un archivo `config.json`, variables de entorno o el panel de administración (para ajustes de runtime como almacenamiento y API de Apple).

### Precedencia de Configuración

1. **Variables de entorno** -- Prioridad más alta, sobreescriben todo
2. **Archivo config.json** -- Cargado al iniciar
3. **Valores predeterminados** -- Usados cuando no se especifica nada

### Archivo de Configuración

Crea un `config.json` en el directorio de trabajo (o móntalo en Docker):

```json
{
  "server": {
    "port": "8000",
    "primary_domain": "https://dist.example.com",
    "secondary_domains": [
      "https://cdn1.example.com",
      "https://cdn2.example.com"
    ],
    "organization": "Your Company Name",
    "bundle_id_prefix": "com.yourcompany.dist",
    "data_dir": "data",
    "db_path": "data/dist.db",
    "dev_proxy_front": "",
    "dev_proxy_admin": ""
  },
  "auth": {
    "upload_tokens": ["your-upload-token"],
    "admin_tokens": ["your-admin-token"]
  }
}
```

### Ajustes del Servidor

| Clave | Tipo | Predeterminado | Descripción |
|-------|------|----------------|-------------|
| `server.port` | string | `"8000"` | Puerto de escucha HTTP |
| `server.primary_domain` | string | `"http://localhost:8000"` | URL pública usada en manifiestos, callbacks y enlaces de descarga |
| `server.secondary_domains` | string[] | `[]` | Dominios adicionales (CDN, acceso alternativo) |
| `server.organization` | string | `"Dist Distribution"` | Nombre de organización mostrado en perfiles de configuración móvil de iOS |
| `server.bundle_id_prefix` | string | `""` | Prefijo de bundle ID para perfiles generados |
| `server.data_dir` | string | `"data"` | Directorio para la base de datos SQLite |
| `server.db_path` | string | `"data/dist.db"` | Ruta explícita del archivo de base de datos |
| `server.dev_proxy_front` | string | `""` | URL del servidor dev Vite para la página pública (solo desarrollo) |
| `server.dev_proxy_admin` | string | `""` | URL del servidor dev Vite para el panel de administración (solo desarrollo) |

::: warning Dominio Principal
El ajuste `primary_domain` es crítico para la distribución OTA de iOS. Debe ser la URL HTTPS que los usuarios finales acceden. Los archivos manifest de iOS usan esta URL para enlaces de descarga, y los callbacks UDID redirigen a este dominio.
:::

### Autenticación

| Clave | Tipo | Predeterminado | Descripción |
|-------|------|----------------|-------------|
| `auth.upload_tokens` | string[] | `["dev-upload-token"]` | Tokens para la API de subida |
| `auth.admin_tokens` | string[] | `["dev-admin-token"]` | Tokens para la API de administración (incluye permiso de subida) |

::: danger Cambiar Tokens Predeterminados
Los tokens predeterminados (`dev-upload-token` y `dev-admin-token`) son solo para desarrollo. Cámbialos siempre antes de desplegar en producción.
:::

Se soportan múltiples tokens para cada ámbito, lo que permite emitir diferentes tokens a diferentes pipelines de CI/CD o miembros del equipo y revocarlos individualmente.

### Variables de Entorno

Sobreescribe cualquier valor de configuración con variables de entorno:

| Variable | Equivalente en Config | Descripción |
|----------|-----------------------|-------------|
| `DIST_PORT` | `server.port` | Puerto de escucha HTTP |
| `DIST_DATA_DIR` | `server.data_dir` | Directorio de la base de datos |
| `DIST_PRIMARY_DOMAIN` | `server.primary_domain` | URL de dominio público |
| `DIST_ADMIN_TOKEN` | `auth.admin_tokens[0]` | Token de administrador (reemplaza el primer token) |
| `DIST_UPLOAD_TOKEN` | `auth.upload_tokens[0]` | Token de subida (reemplaza el primer token) |

Ejemplo:

```bash
DIST_PORT=9000 \
DIST_PRIMARY_DOMAIN=https://dist.example.com \
DIST_ADMIN_TOKEN=secure-random-token \
./dist
```

### Configuración de Almacenamiento

#### Almacenamiento Local (Predeterminado)

Los archivos se almacenan en `uploads/{product_id}/{variant_id}/{release_id}/filename.ext` relativo al directorio de trabajo. No se necesita configuración adicional.

#### Almacenamiento Compatible con S3

Configura el almacenamiento S3 en el panel de administración bajo **Ajustes > Almacenamiento**, o via la API:

```bash
curl -X PUT http://localhost:8000/admin/api/settings \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "storage_type": "s3",
    "s3_endpoint": "https://account-id.r2.cloudflarestorage.com",
    "s3_bucket": "dist-uploads",
    "s3_access_key": "your-access-key",
    "s3_secret_key": "your-secret-key",
    "s3_public_url": "https://cdn.example.com"
  }'
```

Proveedores soportados:
- **Cloudflare R2** -- Sin tarifas de egreso, compatible con S3
- **AWS S3** -- S3 estándar
- **MinIO** -- Almacenamiento compatible con S3 auto-alojado
- Cualquier proveedor compatible con S3

::: tip Dominio de Subida
Si tu dominio principal tiene límites de CDN en el tamaño de archivo, configura `upload_domain` como un dominio separado que evite las restricciones de CDN para subidas de archivos grandes.
:::

### API de Apple Developer

Configura las credenciales de la API de Apple Developer para el registro automático de dispositivos. Configúralas en el panel de administración bajo **Ajustes > API de Apple Developer**, o via la API:

| Campo | Descripción |
|-------|-------------|
| `apple_key_id` | ID de clave API de App Store Connect |
| `apple_issuer_id` | ID del emisor (formato UUID) |
| `apple_private_key` | Contenido de la clave privada en formato PEM |
| `apple_team_id` | ID de tu equipo de Apple Developer |

Ver [Distribución iOS](/es/dist/distribution/#ios) para instrucciones de configuración.

### Base de Datos

Dist usa SQLite via GORM. El archivo de base de datos se crea automáticamente en el `db_path` configurado. Las migraciones se ejecutan automáticamente al iniciar.

::: info Copia de Seguridad
Para hacer una copia de seguridad de Dist, copia el archivo de base de datos SQLite y el directorio `uploads/`. Para almacenamiento S3, solo el archivo de base de datos necesita copia de seguridad local.
:::

### Ajustes de Desarrollo

Para desarrollo local con recarga en caliente:

```json
{
  "server": {
    "dev_proxy_front": "http://localhost:5173",
    "dev_proxy_admin": "http://localhost:5174"
  }
}
```

Cuando `dev_proxy_front` o `dev_proxy_admin` están configurados, Dist redirige las solicitudes al servidor de desarrollo Vite en lugar de servir el frontend embebido. Esto habilita el reemplazo de módulos en caliente durante el desarrollo.

### Siguientes Pasos

- [Despliegue con Docker](#docker) -- Configuración de Docker y volúmenes
- [Despliegue en Producción](#production) -- Proxy inverso y endurecimiento de seguridad
- [Descripción General de API](/es/dist/api/) -- Detalles de autenticación de la API
