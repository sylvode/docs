---
title: Descripción General de Distribución
description: "Cómo Dist distribuye apps a usuarios finales en plataformas iOS, Android, macOS, Windows y Linux."
---
# Descripción General de Distribución

Dist proporciona una experiencia de distribución unificada para todas las plataformas. Cada producto obtiene una página de descarga pública que detecta automáticamente la plataforma del visitante y muestra el botón de descarga apropiado.

## Cómo Funciona la Distribución

```mermaid
sequenceDiagram
    participant User as Usuario Final
    participant Page as Página del Producto
    participant Dist as Servidor Dist
    participant Storage as Almacenamiento de Archivos

    User->>Page: Visitar /products/:slug
    Page->>Page: Detectar plataforma (iOS/Android/Escritorio)
    Page->>User: Mostrar botón de descarga específico de plataforma

    alt iOS
        User->>Dist: Tocar Instalar
        Dist->>User: Redirección itms-services://
        User->>Dist: GET /ios/:id/manifest.plist
        Dist->>User: Devolver manifest XML
        User->>Storage: Descargar IPA
    else Android
        User->>Dist: Tocar Descargar
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: Descargar APK
    else Desktop
        User->>Dist: Hacer clic en Descargar
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: Descargar binario
    end
```

## Página de Descarga del Producto

Cada producto publicado tiene una página pública en `/products/:slug`. La página incluye:

- **Icono y nombre de la app** de la configuración del producto
- **Detección de plataforma** -- La página usa el User-Agent del navegador para mostrar el botón de descarga correcto primero
- **Código QR** -- Generado automáticamente para escaneo móvil fácil
- **Historial de versiones** -- Todas las versiones de la variante seleccionada, las más recientes primero
- **Changelogs** -- Notas por versión mostradas en línea
- **Múltiples variantes** -- Si un producto tiene variantes para múltiples plataformas, los usuarios pueden cambiar entre ellas

## Distribución Específica por Plataforma

| Plataforma | Método | Detalles |
|------------|--------|---------|
| iOS | OTA via `itms-services://` | Manifest plist + descarga directa de IPA. Requiere HTTPS. |
| Android | Descarga directa de APK | El navegador descarga el APK. El usuario habilita "Instalar desde fuentes desconocidas". |
| macOS | Descarga directa | Archivos DMG, PKG o ZIP descargados via navegador. |
| Windows | Descarga directa | Archivos EXE, MSI o ZIP descargados via navegador. |
| Linux | Descarga directa | Archivos DEB, RPM, AppImage o tar.gz descargados via navegador. |

## Enlaces de Descarga Directa

Cada versión tiene una URL de descarga directa:

```
https://your-domain.com/d/:releaseID
```

Esta URL:
- Devuelve el archivo binario con los encabezados `Content-Type` y `Content-Disposition` correctos
- Soporta solicitudes HTTP Range para descargas reanudables
- Incrementa el contador de descargas
- Funciona con cualquier cliente HTTP (curl, wget, navegadores)

## Seguimiento de Eventos

Dist rastrea tres tipos de eventos:

| Evento | Disparador | Datos Rastreados |
|--------|-----------|-----------------|
| `visit` | El usuario abre la página del producto | IP, User-Agent, variante |
| `click` | El usuario hace clic en un botón de descarga | IP, User-Agent, ID de versión |
| `download` | El archivo se descarga efectivamente | IP, User-Agent, ID de versión |

Los eventos pueden verse en el panel de administración o exportarse como CSV:

```bash
curl -o events.csv http://localhost:8000/admin/exports/events.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## Requisito de HTTPS

::: warning iOS Requiere HTTPS
La instalación OTA de iOS via `itms-services://` requiere que el servidor use HTTPS con un certificado TLS válido. Para pruebas locales, puedes usar herramientas como `ngrok` o `mkcert`. Para producción, usa un proxy inverso con Let's Encrypt. Ver [Despliegue en Producción](/es/dist/deployment/#production).
:::

## Guías de Plataforma

- [Distribución iOS](#ios) -- Instalación OTA, generación de manifiestos, vinculación UDID de dispositivos
- [Distribución Android](#android) -- Distribución e instalación de APK
- [Distribución de Escritorio](#desktop) -- Distribución de macOS, Windows y Linux

---

## Distribución iOS {#ios}

Dist proporciona soporte completo de distribución OTA (Over-The-Air) para iOS, incluyendo generación de manifiestos `itms-services://`, vinculación UDID de dispositivos para aprovisionamiento ad-hoc e integración opcional con la API de Apple Developer para registro automático de dispositivos.

### Cómo Funciona el OTA de iOS

```mermaid
sequenceDiagram
    participant User as Usuario iOS
    participant Safari as Navegador Safari
    participant Dist as Servidor Dist
    participant Apple as Servicio de Instalación Apple

    User->>Safari: Abrir página del producto
    Safari->>Dist: GET /products/:slug
    Dist->>Safari: Mostrar botón de instalación
    User->>Safari: Tocar "Instalar"
    Safari->>Apple: itms-services://?action=download-manifest&url=...
    Apple->>Dist: GET /ios/:releaseID/manifest.plist
    Dist->>Apple: Devolver manifest XML
    Apple->>Dist: GET /d/:releaseID (descargar IPA)
    Dist->>Apple: Devolver binario IPA
    Apple->>User: Instalar app en el dispositivo
```

iOS usa el protocolo `itms-services://` para instalar apps directamente desde una página web. Cuando un usuario toca el botón de instalación, Safari entrega el control al instalador del sistema, que:

1. Obtiene el manifest plist de Dist
2. Descarga el archivo IPA
3. Instala la app en el dispositivo

::: warning HTTPS Requerido
La instalación OTA de iOS requiere HTTPS con un certificado TLS válido. Los certificados autofirmados no funcionan. Para pruebas locales, usa `ngrok` para crear un túnel HTTPS temporal.
:::

### Generación de Manifiestos

Dist genera automáticamente el archivo `manifest.plist` para cada versión de iOS. El manifiesto se sirve en:

```
GET /ios/:releaseID/manifest.plist
```

El manifiesto contiene:
- Identificador de bundle (del campo identificador de la variante)
- Versión del bundle (de la versión de la versión)
- URL de descarga (apuntando a `/d/:releaseID`)
- Título de la app

El enlace de instalación `itms-services://` es:

```
itms-services://?action=download-manifest&url=https://your-domain.com/ios/rel_xxx/manifest.plist
```

Este enlace se incluye automáticamente en la respuesta de la API de subida y se muestra en la página del producto.

### Vinculación UDID de Dispositivos

Para distribución ad-hoc, los dispositivos iOS deben estar registrados en el perfil de aprovisionamiento de la app. Dist proporciona un flujo de vinculación UDID que recopila identificadores de dispositivos de los usuarios.

#### Cómo Funciona la Vinculación UDID

```mermaid
sequenceDiagram
    participant User as Usuario iOS
    participant Safari as Safari
    participant Dist as Servidor Dist
    participant Settings as Ajustes iOS

    User->>Safari: Visitar página del producto
    Safari->>Dist: GET /udid/profile.mobileconfig?variant=var_xxx
    Dist->>Safari: Devolver perfil de configuración móvil
    Safari->>Settings: Redirigir a Ajustes
    Settings->>User: Prompt "Instalar Perfil"
    User->>Settings: Tocar "Instalar"
    Settings->>Dist: POST /udid/callback (con payload UDID)
    Dist->>Dist: Almacenar UDID + info del dispositivo
    Dist->>Settings: Redirigir a página de estado
    User->>Safari: GET /udid/status?variant=var_xxx
    Safari->>Dist: Comprobar estado de vinculación
    Dist->>User: Confirmación "Dispositivo registrado"
```

#### Endpoints UDID

| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/udid/profile.mobileconfig?variant=:variantID` | GET | Descargar el perfil de configuración móvil |
| `/udid/callback` | POST | Callback de iOS después de la instalación del perfil (contiene UDID) |
| `/udid/status?variant=:variantID` | GET | Comprobar si el dispositivo actual está vinculado |

#### Seguridad

El flujo de vinculación UDID usa nonces de un solo uso para prevenir ataques de repetición:
- Cada descarga de perfil genera un nonce único
- El nonce se incrusta en la URL de callback
- Una vez usado, el nonce no puede reutilizarse
- Los nonces expiran después de un timeout configurable

### Integración con la API de Apple Developer

Dist puede registrar automáticamente dispositivos en tu cuenta de Apple Developer, eliminando el paso manual de agregar UDIDs en el Portal de Apple Developer.

#### Configuración

1. Ve a **Panel de Administración > Ajustes > API de Apple Developer**.
2. Introduce tus credenciales de la API de App Store Connect:

| Campo | Descripción |
|-------|-------------|
| Key ID | ID de clave API (ej. "ABC123DEF4") |
| Issuer ID | ID del emisor (formato UUID) |
| Private Key | Contenido de la clave privada en formato PEM |
| Team ID | ID de tu equipo de Apple Developer |

::: tip Crear Claves API
En el [Portal de Apple Developer](https://developer.apple.com/account/resources/authkeys/list), crea una clave API con permiso de "Devices". Descarga el archivo de clave privada `.p8` -- solo puede descargarse una vez.
:::

#### Registrar Dispositivos

Una vez configurado, puedes registrar dispositivos con Apple desde el panel de administración:

**Dispositivo individual:**

```bash
curl -X POST http://localhost:8000/admin/api/devices/DEVICE_ID/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

**Registro en lote:**

```bash
curl -X POST http://localhost:8000/admin/api/devices/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Comprobar Estado de la API de Apple

```bash
curl http://localhost:8000/admin/api/apple/status \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Listar Dispositivos Registrados en Apple

```bash
curl http://localhost:8000/admin/api/apple/devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Flujo de Trabajo de Distribución Ad-Hoc

El flujo de trabajo completo para distribución ad-hoc de iOS:

1. **El usuario vincula su dispositivo** -- Visita la página del producto, instala el perfil mobileconfig, se captura el UDID.
2. **El admin registra el dispositivo** -- En el panel de administración, registra el dispositivo con Apple (o usa el registro en lote).
3. **El desarrollador re-firma el IPA** -- Actualiza el perfil de aprovisionamiento para incluir el nuevo dispositivo, re-firma el IPA.
4. **Sube el nuevo build** -- Sube el IPA re-firmado a Dist.
5. **El usuario instala** -- El usuario ya puede instalar la app via la página del producto.

::: info Distribución Empresarial
Si tienes una cuenta de Apple Developer Empresarial, puedes omitir la vinculación UDID por completo. Los perfiles empresariales permiten la instalación en cualquier dispositivo. Configura la variante apropiadamente y sube IPAs firmados empresarialmente.
:::

### Gestionar Dispositivos iOS

Ve todos los dispositivos vinculados en el panel de administración o via API:

```bash
curl http://localhost:8000/admin/api/ios_devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

Exporta dispositivos como CSV:

```bash
curl -o devices.csv http://localhost:8000/admin/exports/ios_devices.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Siguientes Pasos

- [Distribución Android](#android) -- Distribución de APK para Android
- [API de Subida](/es/dist/api/#upload) -- Automatiza subidas de iOS desde CI/CD
- [Despliegue en Producción](/es/dist/deployment/#production) -- Configura HTTPS para OTA de iOS

---

## Distribución Android {#android}

La distribución de Android en Dist es sencilla: sube un archivo APK y los usuarios lo descargan directamente desde la página del producto. Dist detecta automáticamente los dispositivos Android y muestra el botón de descarga apropiado.

### Cómo Funciona

```mermaid
sequenceDiagram
    participant User as Usuario Android
    participant Browser as Navegador Móvil
    participant Dist as Servidor Dist
    participant Storage as Almacenamiento de Archivos

    User->>Browser: Abrir página del producto
    Browser->>Dist: GET /products/:slug
    Dist->>Browser: Detectar Android, mostrar descarga APK
    User->>Browser: Tocar "Descargar"
    Browser->>Dist: GET /d/:releaseID
    Dist->>Storage: Servir archivo APK
    Storage->>Browser: Descargar APK
    Browser->>User: Prompt "Abrir" / Instalar
```

A diferencia de iOS, Android no requiere un protocolo especial para la instalación. El archivo APK se descarga directamente via HTTP(S), y el usuario lo instala usando el instalador de paquetes del sistema.

### Configurar una Variante Android

Crea una variante Android para tu producto:

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "android",
    "display_name": "Android",
    "identifier": "com.example.myapp",
    "arch": "universal",
    "installer_type": "apk"
  }'
```

::: tip Variantes por Arquitectura
Si compilas APKs separados por arquitectura, crea múltiples variantes:
- `Android ARM64` (arch: `arm64-v8a`)
- `Android ARM` (arch: `armeabi-v7a`)
- `Android x86_64` (arch: `x86_64`)

Si distribuyes un APK universal o AAB, una única variante con arquitectura `universal` es suficiente.
:::

### Subir Archivos APK

#### Subida Estándar

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk" \
  -F "version=2.1.0" \
  -F "build=210" \
  -F "changelog=Added dark mode support"
```

#### Subida Inteligente

La subida inteligente extrae automáticamente los metadatos de los archivos APK:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk"
```

Los metadatos extraídos incluyen:
- Nombre del paquete (`com.example.myapp`)
- Nombre de versión (`2.1.0`)
- Código de versión (`210`)
- Icono de la app
- Versión mínima del SDK

### Instalación por el Usuario

Cuando un usuario visita la página del producto en un dispositivo Android:

1. La página detecta automáticamente la plataforma Android.
2. El usuario toca el botón **Descargar**.
3. El navegador descarga el archivo APK.
4. Android solicita al usuario que instale el APK.

::: warning Fuentes Desconocidas
Los usuarios deben habilitar "Instalar desde fuentes desconocidas" (o "Instalar apps desconocidas" en versiones más nuevas de Android) en los ajustes de su dispositivo antes de instalar APKs de Dist. Este es un requisito estándar de Android para apps cargadas manualmente.
:::

### Enlace de Descarga Directa

Cada versión tiene una URL de descarga directa que funciona con cualquier cliente HTTP:

```bash
# Download via curl
curl -LO http://localhost:8000/d/rel_xxx

# Download via wget
wget http://localhost:8000/d/rel_xxx
```

Esta URL soporta solicitudes HTTP Range para descargas reanudables en conexiones lentas.

### Siguientes Pasos

- [Distribución de Escritorio](#desktop) -- Distribución de macOS, Windows y Linux
- [Gestión de Versiones](/es/dist/products/#releases) -- Versiona y gestiona tus versiones de APK
- [API de Subida](/es/dist/api/#upload) -- Automatiza subidas de APK desde CI/CD

---

## Distribución de Escritorio {#desktop}

Dist distribuye aplicaciones de escritorio (macOS, Windows, Linux) mediante descargas directas de archivos. Los usuarios de escritorio visitan la página del producto, hacen clic en el botón de descarga y reciben el archivo instalador para su plataforma.

### Formatos Soportados

| Plataforma | Formatos Comunes | Notas |
|------------|-----------------|-------|
| macOS | `.dmg`, `.pkg`, `.zip` | DMG para imágenes de disco, PKG para instaladores, ZIP para bundles de apps |
| Windows | `.exe`, `.msi`, `.zip` | EXE para instaladores, MSI para Windows Installer, ZIP para portable |
| Linux | `.deb`, `.rpm`, `.appimage`, `.tar.gz` | DEB para Debian/Ubuntu, RPM para Fedora/RHEL, AppImage para universal |

### Configurar Variantes de Escritorio

Crea variantes para cada combinación de plataforma y arquitectura que soportes:

#### macOS

```bash
# Apple Silicon
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "macos",
    "display_name": "macOS (Apple Silicon)",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "dmg",
    "min_os": "12.0"
  }'

# Intel
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "macos",
    "display_name": "macOS (Intel)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "dmg",
    "min_os": "12.0"
  }'
```

::: tip Binario Universal
Si compilas un binario universal de macOS, crea una única variante con `arch: "universal"` en lugar de variantes arm64 y x86_64 separadas.
:::

#### Windows

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "windows",
    "display_name": "Windows",
    "identifier": "com.example.myapp",
    "arch": "x64",
    "installer_type": "exe",
    "min_os": "10"
  }'
```

#### Linux

```bash
# DEB for Debian/Ubuntu
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "linux",
    "display_name": "Linux (DEB)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "deb"
  }'

# AppImage (universal)
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "linux",
    "display_name": "Linux (AppImage)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "appimage"
  }'
```

### Detección de Plataforma

La página de producto de Dist detecta el sistema operativo del visitante via User-Agent y resalta el botón de descarga correspondiente. Los usuarios de escritorio ven la variante de su plataforma en primer lugar, con otras plataformas disponibles debajo.

### Subir Builds de Escritorio

La subida funciona igual que para plataformas móviles:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_macos_arm64" \
  -F "app_file=@MyApp-arm64.dmg" \
  -F "version=2.0.0" \
  -F "build=200" \
  -F "changelog=Native Apple Silicon support"
```

::: info Sin Detección Automática para Escritorio
A diferencia de los archivos IPA de iOS y APK de Android, los binarios de escritorio (DMG, EXE, DEB, etc.) no contienen metadatos estandarizados que Dist pueda extraer automáticamente. Siempre proporciona `version` y `build` explícitamente al subir builds de escritorio.
:::

### Ejemplo de Integración con CI/CD

Un flujo de trabajo de GitHub Actions que sube builds para todas las plataformas de escritorio:

```yaml
jobs:
  upload:
    strategy:
      matrix:
        include:
          - platform: macos
            variant_id: var_macos_arm64
            file: dist/MyApp-arm64.dmg
          - platform: windows
            variant_id: var_windows_x64
            file: dist/MyApp-Setup.exe
          - platform: linux
            variant_id: var_linux_x64
            file: dist/MyApp.AppImage
    steps:
      - name: Upload to Dist
        run: |
          curl -X POST ${{ secrets.DIST_URL }}/upload \
            -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
            -F "variant_id=${{ matrix.variant_id }}" \
            -F "app_file=@${{ matrix.file }}" \
            -F "version=${{ github.ref_name }}" \
            -F "build=${{ github.run_number }}"
```

### Siguientes Pasos

- [Distribución iOS](#ios) -- Instalación OTA de iOS y vinculación UDID
- [Distribución Android](#android) -- Distribución de APK para Android
- [API de Subida](/es/dist/api/#upload) -- Referencia completa del endpoint de subida
