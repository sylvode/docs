---
title: Gestión de Productos
description: "Crea y gestiona productos multi-plataforma en Dist. Los productos son la entidad de nivel superior que agrupa variantes de plataforma y versiones bajo una única página de descarga."
---
# Gestión de Productos

Los productos son la unidad organizativa de nivel superior en Dist. Cada producto representa una única aplicación y puede contener múltiples variantes de plataforma (iOS, Android, macOS, Windows, Linux). Un producto tiene su propia página de descarga pública, icono y URL con slug.

## Conceptos

```mermaid
graph TD
    PRODUCT["Producto<br/>nombre · slug · icono · descripción"]
    VAR1["Variante: iOS<br/>com.example.app · ipa · arm64"]
    VAR2["Variante: Android<br/>com.example.app · apk"]
    VAR3["Variante: macOS<br/>dmg · arm64"]
    REL1["Versión v1.0.0"]
    REL2["Versión v1.1.0"]
    REL3["Versión v1.0.0"]

    PRODUCT --> VAR1
    PRODUCT --> VAR2
    PRODUCT --> VAR3
    VAR1 --> REL1
    VAR1 --> REL2
    VAR2 --> REL3
```

- **Producto**: La aplicación lógica. Tiene un slug único que se convierte en la URL de la página de descarga (`/products/:slug`).
- **Variante**: Un objetivo de build específico de plataforma bajo un producto. Ver [Variantes de Plataforma](#variants).
- **Versión**: Un build específico subido bajo una variante. Ver [Gestión de Versiones](#releases).

## Crear un Producto

### Via Panel de Administración

1. Navega a **Productos** en la barra lateral.
2. Haz clic en **Crear Producto**.
3. Rellena los campos:

| Campo | Requerido | Descripción |
|-------|-----------|-------------|
| Nombre | Sí | Nombre de visualización (ej. "MyApp") |
| Slug | Sí | Identificador URL (ej. "myapp"). Debe ser único. |
| Descripción | No | Breve descripción de la app mostrada en la página de descarga |
| Icono | No | Icono de la app (subido como archivo de imagen) |

4. Haz clic en **Guardar**.

### Via API

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp",
    "slug": "myapp",
    "description": "A cross-platform mobile app"
  }'
```

## Listar Productos

### Via Panel de Administración

La página de **Productos** en el panel de administración muestra todos los productos con su número de variantes y descargas totales.

### Via API

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

Respuesta:

```json
{
  "ok": true,
  "data": [
    {
      "id": "prd_abc123",
      "name": "MyApp",
      "slug": "myapp",
      "description": "A cross-platform mobile app",
      "published": true,
      "created_at": "2025-01-15T10:30:00Z"
    }
  ]
}
```

## Actualizar un Producto

```bash
curl -X PUT http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp Pro",
    "description": "Updated description"
  }'
```

## Eliminar un Producto

::: danger Eliminación en Cascada
Eliminar un producto elimina permanentemente todas sus variantes, versiones y archivos subidos.
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## Publicar y Despublicar

Los productos pueden publicarse o despublicarse. Los productos despublicados devuelven un 404 en su página de descarga pública.

```bash
# Unpublish
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/unpublish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"

# Publish
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/publish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## Página de Descarga Pública

Cada producto publicado tiene una página de descarga pública en:

```
https://your-domain.com/products/:slug
```

La página incluye:
- Icono, nombre y descripción de la app
- Botones de descarga específicos de plataforma (detectados automáticamente según el dispositivo del visitante)
- Código QR para escanear desde móvil
- Historial de versiones con números de versión y changelogs
- Enlaces `itms-services://` de iOS para instalación OTA

## Formato de ID

Los IDs de producto usan el prefijo `prd_` seguido de una cadena aleatoria (ej. `prd_abc123`). Los IDs se generan automáticamente y no pueden modificarse.

## Siguientes Pasos

- [Variantes de Plataforma](#variants) -- Agrega variantes iOS, Android y de escritorio a tu producto
- [Gestión de Versiones](#releases) -- Sube y gestiona builds
- [Descripción General de Distribución](/es/dist/distribution/) -- Cómo los usuarios finales instalan tus apps

---

## Variantes de Plataforma {#variants}

Una variante representa un objetivo de build específico de plataforma bajo un producto. Cada variante tiene su propia plataforma, identificador (bundle ID o nombre de paquete), arquitectura y tipo de instalador. Las versiones se suben a variantes específicas.

### Plataformas Soportadas

| Plataforma | Ejemplo de Identificador | Tipo de Instalador | Arquitectura |
|------------|--------------------------|--------------------|--------------|
| `ios` | `com.example.myapp` | `ipa` | `arm64` |
| `android` | `com.example.myapp` | `apk` | `universal`, `arm64-v8a`, `armeabi-v7a` |
| `macos` | `com.example.myapp` | `dmg`, `pkg`, `zip` | `arm64`, `x86_64`, `universal` |
| `windows` | `com.example.myapp` | `exe`, `msi`, `zip` | `x64`, `arm64` |
| `linux` | `com.example.myapp` | `deb`, `rpm`, `appimage`, `tar.gz` | `x86_64`, `aarch64` |

### Crear una Variante

#### Via Panel de Administración

1. Abre el producto al que quieres agregar una variante.
2. Haz clic en **Agregar Variante**.
3. Rellena los campos:

| Campo | Requerido | Descripción |
|-------|-----------|-------------|
| Plataforma | Sí | Plataforma objetivo (`ios`, `android`, `macos`, `windows`, `linux`) |
| Nombre de Visualización | Sí | Nombre legible (ej. "iOS", "Android ARM64") |
| Identificador | Sí | Bundle ID o nombre de paquete |
| Arquitectura | No | Arquitectura de CPU |
| Tipo de Instalador | No | Tipo de archivo (`ipa`, `apk`, `dmg`, etc.) |
| OS Mínimo | No | Requisito de versión mínima del OS |
| Orden de Clasificación | No | Orden de visualización en la página de descarga (menor = primero) |

4. Haz clic en **Guardar**.

#### Via API

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "ios",
    "display_name": "iOS",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "ipa",
    "min_os": "15.0"
  }'
```

Respuesta:

```json
{
  "ok": true,
  "data": {
    "id": "var_def456",
    "product_id": "prd_abc123",
    "platform": "ios",
    "display_name": "iOS",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "ipa",
    "min_os": "15.0",
    "published": true,
    "sort_order": 0
  }
}
```

### Configuración Típica de Producto

Un producto multi-plataforma típico podría tener estas variantes:

```
MyApp (Product)
├── iOS (com.example.myapp, ipa, arm64)
├── Android (com.example.myapp, apk, universal)
├── macOS Apple Silicon (com.example.myapp, dmg, arm64)
├── macOS Intel (com.example.myapp, dmg, x86_64)
├── Windows (com.example.myapp, exe, x64)
└── Linux (com.example.myapp, appimage, x86_64)
```

::: tip Arquitectura Única vs. Múltiple
Para plataformas que soportan binarios universales (como Android o macOS), puedes crear una única variante con arquitectura `universal`. Para plataformas donde distribuyes binarios separados por arquitectura, crea una variante por arquitectura.
:::

### Actualizar una Variante

```bash
curl -X PUT http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "display_name": "iOS (Ad-Hoc)",
    "min_os": "16.0"
  }'
```

### Eliminar una Variante

::: danger Eliminación en Cascada
Eliminar una variante elimina permanentemente todas sus versiones y archivos subidos.
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Estadísticas de Variante

Obtén estadísticas de descarga para una variante específica:

```bash
curl http://localhost:8000/admin/api/variants/var_def456/stats \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Formato de ID

Los IDs de variante usan el prefijo `var_` seguido de una cadena aleatoria (ej. `var_def456`).

### Siguientes Pasos

- [Gestión de Versiones](#releases) -- Sube builds a tus variantes
- [Distribución iOS](/es/dist/distribution/#ios) -- Configuración de variante específica de iOS para OTA y vinculación UDID
- [Distribución de Escritorio](/es/dist/distribution/#desktop) -- Consideraciones de distribución para macOS, Windows y Linux

---

## Gestión de Versiones {#releases}

Una versión representa un build específico subido bajo una variante. Cada versión tiene una cadena de versión, número de build, changelog y el archivo binario en sí. Las versiones se muestran en la página de descarga del producto en orden cronológico inverso.

### Campos de Versión

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | string | ID auto-generado (ej. `rel_b1cqa`) |
| `variant_id` | string | ID de la variante padre |
| `version` | string | Cadena de versión (ej. "1.2.0") |
| `build` | integer | Número de build (ej. 120) |
| `changelog` | text | Notas de la versión (mostradas en la página de descarga) |
| `min_os` | string | Versión mínima del OS |
| `channel` | string | Canal de distribución (ej. "internal", "beta", "production") |
| `size_bytes` | integer | Tamaño del archivo en bytes |
| `sha256` | string | Hash SHA-256 del archivo subido |
| `download_count` | integer | Número de veces que esta versión ha sido descargada |
| `file_name` | string | Nombre de archivo original |
| `file_ext` | string | Extensión de archivo (ej. "ipa", "apk") |
| `created_at` | datetime | Timestamp de subida |

### Subir una Versión

#### Subida Estándar

Sube un archivo de build a una variante específica:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0" \
  -F "build=120" \
  -F "channel=beta" \
  -F "changelog=Bug fixes and performance improvements"
```

Respuesta:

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
      "ios_install": "itms-services://..."
    }
  }
}
```

#### Subida Inteligente

El endpoint de subida inteligente detecta automáticamente los metadatos del paquete subido:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

::: tip Detección Automática
La subida inteligente extrae lo siguiente de archivos IPA y APK:
- **Bundle ID / Nombre de Paquete**
- **Cadena de versión** (CFBundleShortVersionString / versionName)
- **Número de build** (CFBundleVersion / versionCode)
- **Icono de la app** (extraído y almacenado como icono del producto)
- **Versión mínima del OS**

Puedes sobreescribir cualquier campo detectado automáticamente proporcionándolo explícitamente en la solicitud de subida.
:::

#### Campos de Subida

| Campo | Requerido | Descripción |
|-------|-----------|-------------|
| `variant_id` | Sí | ID de la variante objetivo |
| `app_file` | Sí | El archivo binario (IPA, APK, DMG, etc.) |
| `version` | No | Cadena de versión (detectada automáticamente para IPA/APK) |
| `build` | No | Número de build (detectado automáticamente para IPA/APK) |
| `channel` | No | Canal de distribución |
| `min_os` | No | Versión mínima del OS |
| `changelog` | No | Notas de la versión |

### Almacenamiento de Archivos

Los archivos subidos se almacenan en:

```
uploads/{product_id}/{variant_id}/{release_id}/filename.ext
```

Cada versión también tiene un snapshot `meta.json` (solo almacenamiento local) para fines de recuperación.

::: info Almacenamiento S3
Cuando se configura almacenamiento compatible con S3, los archivos se suben al bucket configurado. La estructura de ruta de almacenamiento permanece igual. Ver [Configuración](/es/dist/deployment/#configuration) para la configuración de S3.
:::

### URLs de Descarga

Cada versión proporciona varias URLs:

| URL | Descripción |
|-----|-------------|
| `/d/:releaseID` | Descarga binaria directa (soporta solicitudes HTTP Range) |
| `/ios/:releaseID/manifest.plist` | Manifiesto OTA de iOS (para enlaces `itms-services://`) |
| `/products/:slug` | Página de descarga del producto |
| `/products/:slug?r=:releaseID` | Página del producto con versión específica resaltada |

### Eliminar una Versión

```bash
curl -X DELETE http://localhost:8000/admin/api/releases/rel_b1cqa \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

::: warning
Eliminar una versión elimina permanentemente el archivo binario subido y todos los metadatos asociados.
:::

### Exportar Datos de Versiones

Exporta todas las versiones como CSV para reportes:

```bash
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Integración con CI/CD

Dist está diseñado para ser llamado desde pipelines de CI/CD. Un paso típico de GitHub Actions:

```yaml
- name: Upload to Dist
  run: |
    curl -X POST ${{ secrets.DIST_URL }}/upload \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "variant_id=${{ secrets.DIST_VARIANT_ID }}" \
      -F "app_file=@build/output/MyApp.ipa" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}"
```

### Siguientes Pasos

- [Referencia de la API de Subida](/es/dist/api/#upload) -- Documentación completa del endpoint de subida
- [Distribución iOS](/es/dist/distribution/#ios) -- Manifiesto OTA de iOS e instalación
- [Descripción General de Distribución](/es/dist/distribution/) -- Cómo las versiones llegan a los usuarios finales
