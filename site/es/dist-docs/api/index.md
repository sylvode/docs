---
title: Descripción General de la API
description: "Referencia de la API REST de Dist. Autenticación basada en tokens, respuestas JSON y endpoints para subir builds, gestionar productos y consultar analíticas."
---
# Descripción General de la API

Dist expone una API REST para subir builds, gestionar productos y consultar analíticas. Todas las interacciones programáticas -- desde subidas de CI/CD hasta operaciones del panel de administración -- pasan por esta API.

## URL Base

Todos los endpoints de la API son relativos a la URL de tu servidor Dist:

```
https://your-domain.com
```

## Autenticación

Los endpoints protegidos requieren un encabezado `X-Auth-Token`. Dist usa dos ámbitos de token:

| Ámbito | Puede Hacer | Encabezado |
|--------|-------------|------------|
| `upload` | Subir builds | `X-Auth-Token: YOUR_UPLOAD_TOKEN` |
| `admin` | Acceso completo de administrador (incluye subida) | `X-Auth-Token: YOUR_ADMIN_TOKEN` |

Los tokens se configuran en `config.json` o via variables de entorno. Ver [Configuración](/es/dist/deployment/#configuration).

::: warning
Las solicitudes a endpoints protegidos sin un token válido reciben una respuesta `401 Unauthorized`.
:::

## Formato de Respuesta

Todas las respuestas JSON siguen una estructura unificada:

**Éxito:**

```json
{
  "ok": true,
  "data": { ... }
}
```

**Error:**

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

### Códigos de Error

| Código | Estado HTTP | Descripción |
|--------|-------------|-------------|
| `BAD_REQUEST` | 400 | Parámetros de solicitud inválidos |
| `UNAUTHORIZED` | 401 | Token de autenticación ausente o inválido |
| `FORBIDDEN` | 403 | El token carece del ámbito requerido |
| `NOT_FOUND` | 404 | Recurso no encontrado |
| `INTERNAL_ERROR` | 500 | Error del servidor |

## Resumen de Endpoints

### Endpoints Públicos (Sin Auth)

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/products/:slug` | Página de descarga del producto (HTML) |
| GET | `/d/:releaseID` | Descarga directa de archivo |
| GET | `/ios/:releaseID/manifest.plist` | Manifiesto OTA de iOS |
| GET | `/udid/profile.mobileconfig?variant=:id` | Perfil de vinculación UDID |
| POST | `/udid/callback` | Callback UDID (desde iOS) |
| GET | `/udid/status?variant=:id` | Estado de vinculación UDID |
| GET | `/healthz` | Comprobación de salud |

### Endpoints de Subida (Token de Subida)

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/upload` | Subir un archivo de build |

### Endpoints de Administración (Token de Admin)

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/admin/api/smart-upload` | Subida inteligente con detección automática |
| GET | `/admin/api/products` | Listar productos |
| POST | `/admin/api/products` | Crear producto |
| GET | `/admin/api/products/:id` | Obtener producto con variantes |
| PUT | `/admin/api/products/:id` | Actualizar producto |
| DELETE | `/admin/api/products/:id` | Eliminar producto |
| POST | `/admin/api/products/:id/variants` | Crear variante |
| PUT | `/admin/api/variants/:id` | Actualizar variante |
| DELETE | `/admin/api/variants/:id` | Eliminar variante |
| GET | `/admin/api/variants/:id/stats` | Estadísticas de variante |
| DELETE | `/admin/api/releases/:id` | Eliminar versión |
| PUT | `/admin/api/apps/:id/publish` | Publicar app |
| PUT | `/admin/api/apps/:id/unpublish` | Despublicar app |
| GET | `/admin/api/events` | Consultar eventos |
| GET | `/admin/api/ios_devices` | Listar dispositivos iOS |
| POST | `/admin/api/devices/:id/register-apple` | Registrar dispositivo con Apple |
| POST | `/admin/api/devices/register-apple` | Registro en lote de dispositivos |
| GET | `/admin/api/settings` | Obtener ajustes |
| PUT | `/admin/api/settings` | Actualizar ajustes |
| GET | `/admin/api/upload-config` | Obtener configuración de subida |
| GET | `/admin/api/apple/status` | Estado de la API de Apple |
| GET | `/admin/api/apple/devices` | Dispositivos registrados en Apple |

### Endpoints de Exportación (Token de Admin)

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/admin/exports/releases.csv` | Exportar versiones |
| GET | `/admin/exports/events.csv` | Exportar eventos |
| GET | `/admin/exports/ios_devices.csv` | Exportar dispositivos iOS |

## Formato de ID

Todos los IDs de recursos usan un formato de prefijo + cadena aleatoria:

| Prefijo | Recurso |
|---------|---------|
| `prd_` | Producto |
| `var_` | Variante |
| `rel_` | Versión |
| `app_` | App (heredado) |

## Referencias Detalladas

- [API de Subida](#upload) -- Endpoint de subida con referencia de campos y ejemplos
- [API de Administración](#admin) -- Documentación completa de endpoints de administración

---

## API de Subida {#upload}

Dist proporciona dos endpoints de subida: una subida estándar para metadatos explícitos, y una subida inteligente que detecta automáticamente los metadatos del paquete subido.

### Subida Estándar

```
POST /upload
Content-Type: multipart/form-data
X-Auth-Token: <upload_token or admin_token>
```

#### Campos de Solicitud

| Campo | Requerido | Tipo | Descripción |
|-------|-----------|------|-------------|
| `variant_id` | Sí | string | ID de la variante objetivo (ej. `var_def456`) |
| `app_file` | Sí | file | Archivo binario (IPA, APK, DMG, EXE, etc.) |
| `version` | No | string | Cadena de versión (ej. "1.2.0") |
| `build` | No | integer | Número de build (ej. 120) |
| `channel` | No | string | Canal de distribución (ej. "internal", "beta") |
| `min_os` | No | string | Versión mínima del OS (ej. "15.0") |
| `changelog` | No | string | Texto de notas de la versión |

#### Ejemplo

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0" \
  -F "build=120" \
  -F "channel=beta" \
  -F "min_os=15.0" \
  -F "changelog=Bug fixes and performance improvements"
```

#### Respuesta (201 Created)

```json
{
  "ok": true,
  "data": {
    "app": {
      "id": "app_xxx",
      "name": "MyApp",
      "platform": "ios",
      "bundle_id": "com.example.myapp"
    },
    "release": {
      "id": "rel_b1cqa",
      "version": "1.2.0",
      "build": 120
    },
    "urls": {
      "page": "https://dist.example.com/products/myapp",
      "download": "https://dist.example.com/d/rel_b1cqa",
      "ios_manifest": "https://dist.example.com/ios/rel_b1cqa/manifest.plist",
      "ios_install": "itms-services://?action=download-manifest&url=https://dist.example.com/ios/rel_b1cqa/manifest.plist"
    }
  }
}
```

El objeto `urls` proporciona enlaces listos para usar:
- `page` -- URL de la página de descarga del producto
- `download` -- URL de descarga binaria directa
- `ios_manifest` -- URL del manifest plist de iOS (solo variantes iOS)
- `ios_install` -- URL de instalación `itms-services://` completa (solo variantes iOS)

### Subida Inteligente

```
POST /admin/api/smart-upload
Content-Type: multipart/form-data
X-Auth-Token: <admin_token>
```

La subida inteligente acepta los mismos campos que la subida estándar pero detecta automáticamente los metadatos del paquete subido.

::: tip Qué se Detecta Automáticamente
Para **archivos IPA**: bundle ID, versión (CFBundleShortVersionString), número de build (CFBundleVersion), icono de la app, versión mínima de iOS.

Para **archivos APK**: nombre del paquete, nombre de versión, código de versión, icono de la app, versión mínima del SDK.

Los formatos de escritorio (DMG, EXE, DEB, etc.) no soportan detección automática. Proporciona versión y build explícitamente.
:::

#### Ejemplo

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

Los campos proporcionados explícitamente sobreescriben los valores detectados automáticamente:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0-rc1" \
  -F "changelog=Release candidate 1"
```

### Respuestas de Error

#### ID de Variante Ausente (400)

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

#### Token Inválido (401)

```json
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid or missing auth token"
  }
}
```

#### Variante No Encontrada (404)

```json
{
  "ok": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "variant not found"
  }
}
```

### Ejemplos de CI/CD

#### GitHub Actions

```yaml
- name: Upload iOS build to Dist
  run: |
    RESPONSE=$(curl -s -X POST ${{ secrets.DIST_URL }}/upload \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "variant_id=${{ secrets.DIST_IOS_VARIANT }}" \
      -F "app_file=@build/MyApp.ipa" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}")
    echo "Upload response: $RESPONSE"
    echo "Download URL: $(echo $RESPONSE | jq -r '.data.urls.page')"
```

#### GitLab CI

```yaml
upload:
  stage: deploy
  script:
    - |
      curl -X POST ${DIST_URL}/upload \
        -H "X-Auth-Token: ${DIST_UPLOAD_TOKEN}" \
        -F "variant_id=${DIST_VARIANT_ID}" \
        -F "app_file=@build/output/app-release.apk" \
        -F "version=${CI_COMMIT_TAG}" \
        -F "build=${CI_PIPELINE_IID}" \
        -F "channel=beta"
  only:
    - tags
```

#### Script de Shell

```bash
#!/bin/bash
# upload.sh - Upload a build to Dist
DIST_URL="https://dist.example.com"
TOKEN="your-upload-token"
VARIANT="var_def456"
FILE="$1"
VERSION="$2"

if [ -z "$FILE" ] || [ -z "$VERSION" ]; then
  echo "Usage: ./upload.sh <file> <version>"
  exit 1
fi

curl -X POST "${DIST_URL}/upload" \
  -H "X-Auth-Token: ${TOKEN}" \
  -F "variant_id=${VARIANT}" \
  -F "app_file=@${FILE}" \
  -F "version=${VERSION}" \
  -F "build=$(date +%s)"
```

### Siguientes Pasos

- [API de Administración](#admin) -- Referencia completa de endpoints de administración
- [Gestión de Versiones](/es/dist/products/#releases) -- Gestiona las versiones subidas
- [Descripción General de Distribución](/es/dist/distribution/) -- Cómo las subidas llegan a los usuarios finales

---

## API de Administración {#admin}

Todos los endpoints de administración requieren el encabezado `X-Auth-Token` con un token de ámbito administrador. Los tokens de administrador tienen acceso completo a todas las operaciones de la API, incluyendo subida.

### Productos

#### Listar Productos

```
GET /admin/api/products
```

Devuelve todos los productos con su información básica.

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Crear Producto

```
POST /admin/api/products
Content-Type: application/json
```

| Campo | Requerido | Descripción |
|-------|-----------|-------------|
| `name` | Sí | Nombre de visualización del producto |
| `slug` | Sí | Identificador URL (único) |
| `description` | No | Descripción del producto |

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "MyApp", "slug": "myapp", "description": "Cross-platform app"}'
```

#### Obtener Producto

```
GET /admin/api/products/:productID
```

Devuelve el producto con todas sus variantes.

#### Actualizar Producto

```
PUT /admin/api/products/:productID
Content-Type: application/json
```

#### Eliminar Producto

```
DELETE /admin/api/products/:productID
```

::: danger Eliminación en Cascada
Eliminar un producto elimina permanentemente todas sus variantes, versiones y archivos subidos.
:::

### Variantes

#### Crear Variante

```
POST /admin/api/products/:productID/variants
Content-Type: application/json
```

| Campo | Requerido | Descripción |
|-------|-----------|-------------|
| `platform` | Sí | `ios`, `android`, `macos`, `windows`, `linux` |
| `display_name` | Sí | Nombre legible por humanos |
| `identifier` | Sí | Bundle ID o nombre de paquete |
| `arch` | No | Arquitectura de CPU |
| `installer_type` | No | Tipo de archivo (`ipa`, `apk`, `dmg`, etc.) |
| `min_os` | No | Versión mínima del OS |
| `sort_order` | No | Orden de visualización (menor = primero) |

#### Actualizar Variante

```
PUT /admin/api/variants/:variantID
Content-Type: application/json
```

#### Eliminar Variante

```
DELETE /admin/api/variants/:variantID
```

::: danger Eliminación en Cascada
Eliminar una variante elimina permanentemente todas sus versiones y archivos subidos.
:::

#### Estadísticas de Variante

```
GET /admin/api/variants/:variantID/stats
```

Devuelve conteos de descargas y otras estadísticas de la variante.

### Versiones

#### Eliminar Versión

```
DELETE /admin/api/releases/:releaseID
```

Elimina la versión y su archivo binario subido.

### Publicación

Controla si un producto/app es visible en la página de descarga pública.

#### Publicar

```
PUT /admin/api/apps/:appID/publish
```

#### Despublicar

```
PUT /admin/api/apps/:appID/unpublish
```

### Eventos

#### Consultar Eventos

```
GET /admin/api/events
```

Devuelve eventos de visita, clic y descarga. Soporta parámetros de consulta para filtrado.

| Parámetro | Descripción |
|-----------|-------------|
| `type` | Tipo de evento (`visit`, `click`, `download`) |
| `variant_id` | Filtrar por variante |
| `release_id` | Filtrar por versión |

### Dispositivos iOS

#### Listar Dispositivos

```
GET /admin/api/ios_devices
```

Devuelve todos los dispositivos iOS que han completado la vinculación UDID.

#### Registrar Dispositivo con Apple

```
POST /admin/api/devices/:deviceID/register-apple
```

Registra un único dispositivo en tu cuenta de Apple Developer.

#### Registro en Lote de Dispositivos

```
POST /admin/api/devices/register-apple
```

Registra todos los dispositivos no registrados con Apple en una única operación de lote.

### API de Apple Developer

#### Comprobar Estado

```
GET /admin/api/apple/status
```

Devuelve si las credenciales de la API de Apple Developer están configuradas y son válidas.

#### Listar Dispositivos Apple

```
GET /admin/api/apple/devices
```

Devuelve los dispositivos registrados en tu cuenta de Apple Developer.

### Ajustes

#### Obtener Ajustes

```
GET /admin/api/settings
```

Devuelve los ajustes actuales del sistema (dominios, organización, tipo de almacenamiento).

#### Actualizar Ajustes

```
PUT /admin/api/settings
Content-Type: application/json
```

Los campos actualizables incluyen:
- `primary_domain` -- URL pública para manifiestos y callbacks
- `secondary_domains` -- Dominios CDN o alternativos
- `organization` -- Nombre de organización en perfiles iOS
- `storage_type` -- `local` o `s3`
- Configuración S3 (endpoint, bucket, claves, URL pública)
- Credenciales de la API de Apple Developer

#### Obtener Configuración de Subida

```
GET /admin/api/upload-config
```

Devuelve la configuración actual de subida incluyendo tipo de almacenamiento y límites.

### Exportaciones

Exporta datos como archivos CSV para análisis externo:

| Endpoint | Datos |
|----------|-------|
| `GET /admin/exports/releases.csv` | Todas las versiones con metadatos |
| `GET /admin/exports/events.csv` | Todos los eventos |
| `GET /admin/exports/ios_devices.csv` | Todos los dispositivos iOS |

```bash
# Example: export all releases
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Siguientes Pasos

- [API de Subida](#upload) -- Referencia del endpoint de subida
- [Configuración](/es/dist/deployment/#configuration) -- Opciones de configuración del servidor
- [Despliegue en Producción](/es/dist/deployment/#production) -- Asegura tu API de administración
