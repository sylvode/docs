---
title: Instalación
description: Instala Dist usando Docker, Docker Compose, o compila desde el código fuente con Go y Node.js.
---
# Instalación

Dist soporta dos métodos de instalación: Docker (recomendado) y compilación desde el código fuente.

::: tip Recomendado
**Docker** es la forma más rápida de comenzar. Un solo comando te da una instancia de Dist completamente funcional sin herramientas de compilación.
:::

## Prerrequisitos

| Requisito | Mínimo | Notas |
|-----------|--------|-------|
| Docker | 20.10+ | O Podman 3.0+ |
| Go (solo compilación desde fuente) | 1.25+ | No necesario para Docker |
| Node.js (solo compilación desde fuente) | 20+ | Para compilar el frontend |
| Espacio en Disco | 100 MB | Más almacenamiento para builds subidos |

## Método 1: Docker (Recomendado)

Descarga y ejecuta la imagen oficial:

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  ghcr.io/sylvode/dist:latest
```

Visita `http://localhost:8000/admin` e inicia sesión con el token predeterminado `dev-admin-token`.

::: warning Seguridad
Los tokens predeterminados son solo para desarrollo. Consulta [Despliegue en Producción](/es/dist/deployment/#production) para configurar tokens seguros antes de exponer Dist a internet.
:::

### Con Almacenamiento Persistente

Monta volúmenes para la base de datos y los archivos subidos:

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### Con Configuración Personalizada

Monta un archivo `config.json` para control total sobre todos los ajustes:

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  -v ./config.json:/app/config.json:ro \
  ghcr.io/sylvode/dist:latest
```

Consulta la [Referencia de Configuración](/es/dist/deployment/#configuration) para todas las opciones disponibles.

### Variables de Entorno

Sobreescribe valores de configuración sin un archivo de configuración:

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  -e DIST_ADMIN_TOKEN=your-secret-admin-token \
  -e DIST_UPLOAD_TOKEN=your-secret-upload-token \
  -e DIST_PRIMARY_DOMAIN=https://dist.example.com \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

| Variable | Descripción | Predeterminado |
|----------|-------------|----------------|
| `DIST_PORT` | Puerto HTTP | `8000` |
| `DIST_DATA_DIR` | Directorio de la base de datos | `data` |
| `DIST_PRIMARY_DOMAIN` | URL de dominio público | `http://localhost:8000` |
| `DIST_ADMIN_TOKEN` | Token de administrador | `dev-admin-token` |
| `DIST_UPLOAD_TOKEN` | Token de subida | `dev-upload-token` |

## Método 2: Docker Compose

Crea un `docker-compose.yml`:

```yaml
version: "3.8"
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "8000:8000"
    environment:
      DIST_ADMIN_TOKEN: your-secret-admin-token
      DIST_UPLOAD_TOKEN: your-secret-upload-token
      DIST_PRIMARY_DOMAIN: https://dist.example.com
    volumes:
      - ./data:/data
      - ./uploads:/app/uploads
```

Inicia el servicio:

```bash
docker compose up -d
```

## Método 3: Compilar desde el Código Fuente

Clona el repositorio:

```bash
git clone https://github.com/sylvode/dist.git
cd dist
```

### Usando Make

El Makefile automatiza la compilación completa:

```bash
make build   # builds frontend + backend
make run     # starts the server
```

### Compilación Manual

Compila primero las aplicaciones frontend y luego el backend Go:

```bash
# Build the public download page
cd web/front && npm ci && npm run build && cd ../..

# Build the admin panel
cd web/admin && npm ci && npm run build && cd ../..

# Build the Go binary
go build -o dist ./cmd/server
```

El frontend se compila en `internal/web/dist/` y se embebe en el binario Go mediante `go:embed`. El binario `dist` resultante es completamente autocontenido.

### Ejecutar el Binario

```bash
./dist
```

Dist inicia en el puerto 8000 por defecto. La base de datos SQLite se crea automáticamente en el directorio `data/`.

## Verificar la Instalación

Abre tu navegador en `http://localhost:8000/admin` e inicia sesión con el token de administrador. Deberías ver el panel de administración.

Comprueba el endpoint de salud:

```bash
curl http://localhost:8000/healthz
```

Respuesta esperada:

```json
{"ok": true}
```

## Siguientes Pasos

- [Inicio Rápido](#quickstart) -- Sube tu primer build en 5 minutos
- [Referencia de Configuración](/es/dist/deployment/#configuration) -- Todas las opciones de configuración
- [Despliegue con Docker](/es/dist/deployment/#docker) -- Docker Compose y compilaciones multi-arquitectura

---

## Inicio Rápido {#quickstart}

Esta guía te lleva por los pasos para iniciar Dist, crear un producto, subir un build y compartir la página de descarga -- todo en menos de 5 minutos.

### Paso 1: Iniciar Dist

```bash
docker run -d --name dist -p 8000:8000 ghcr.io/sylvode/dist:latest
```

Abre `http://localhost:8000/admin` en tu navegador. Inicia sesión con el token de administrador predeterminado: `dev-admin-token`.

### Paso 2: Crear un Producto

1. En el panel de administración, haz clic en **Productos** en la barra lateral.
2. Haz clic en **Crear Producto**.
3. Rellena los detalles del producto:
   - **Nombre**: El nombre de tu app (ej. "MyApp")
   - **Slug**: Identificador amigable para URL (ej. "myapp") -- esto se convierte en la URL de la página de descarga
   - **Descripción**: Breve descripción de tu app
4. Haz clic en **Guardar**.

### Paso 3: Agregar una Variante

Una variante representa un objetivo de build específico de plataforma. Cada producto puede tener múltiples variantes (iOS, Android, macOS, etc.).

1. Abre el producto que acabas de crear.
2. Haz clic en **Agregar Variante**.
3. Configura la variante:
   - **Plataforma**: Selecciona la plataforma objetivo (ej. "ios")
   - **Nombre de Visualización**: Nombre legible por humanos (ej. "iOS App Store")
   - **Identificador**: Bundle ID o nombre de paquete (ej. "com.example.myapp")
   - **Arquitectura**: Arquitectura de CPU (ej. "arm64")
   - **Tipo de Instalador**: Tipo de archivo (ej. "ipa", "apk", "dmg")
4. Haz clic en **Guardar**.

### Paso 4: Subir un Build

#### Via Panel de Administración

1. Navega a la variante que creaste.
2. Haz clic en **Subir Versión**.
3. Selecciona tu archivo de build (IPA, APK, DMG, etc.).
4. Rellena la versión y el changelog (opcional -- Dist detecta automáticamente desde los metadatos de IPA/APK).
5. Haz clic en **Subir**.

#### Via API (CI/CD)

Sube directamente desde tu pipeline de compilación:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: dev-upload-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.0.0" \
  -F "changelog=Initial release"
```

::: tip Subida Inteligente
Usa el endpoint de subida inteligente para detección automática de metadatos:
```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: dev-admin-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa"
```
Esto extrae automáticamente el bundle ID, versión, número de build e icono del paquete subido.
:::

### Paso 5: Compartir la Página de Descarga

Tu app ya está disponible en:

```
http://localhost:8000/products/myapp
```

Esta página incluye:

- **Detección de plataforma** -- Muestra automáticamente el botón de descarga correcto según el dispositivo del visitante.
- **Código QR** -- Escanea para abrir la página de descarga en un dispositivo móvil.
- **Changelogs por versión** -- Cada versión muestra su número de versión y changelog.
- **Instalación OTA de iOS** -- Los builds de iOS usan `itms-services://` para instalación directa (requiere HTTPS en producción).

Comparte esta URL o el código QR con tus testers y partes interesadas.

### ¿Qué Sigue?

| Objetivo | Guía |
|----------|------|
| Configurar distribución ad-hoc de iOS con vinculación UDID | [Distribución iOS](/es/dist/distribution/#ios) |
| Configurar S3/R2 para almacenamiento de archivos escalable | [Configuración](/es/dist/deployment/#configuration) |
| Automatizar subidas desde CI/CD | [API de Subida](/es/dist/api/#upload) |
| Desplegar detrás de Nginx con HTTPS | [Despliegue en Producción](/es/dist/deployment/#production) |
| Agregar variantes Android, macOS y Windows | [Variantes de Plataforma](/es/dist/products/#variants) |
