---
title: Referencia de Comandos CLI
description: "Referencia completa de los 27 subcomandos CLI de sd, organizados por categoría, con opciones globales y ejemplos de uso rápido."
---
# Referencia de Comandos CLI

La interfaz de línea de comandos `sd` proporciona 27 subcomandos organizados en 10 categorías. Esta página sirve como índice de referencia rápida. Cada comando enlaza a su página de documentación detallada donde está disponible.

## Opciones Globales

Estos indicadores pueden pasarse a cualquier subcomando:

| Indicador | Predeterminado | Descripción |
|-----------|----------------|-------------|
| `--log-level <LEVEL>` | `warn` | Verbosidad de logging: `trace`, `debug`, `info`, `warn`, `error` |
| `--data-dir <PATH>` | `~/.sd` | Directorio base de datos para firmas, cuarentena, configuración y plugins |
| `--help` | -- | Mostrar ayuda para cualquier comando o subcomando |
| `--version` | -- | Mostrar la versión del motor |

```bash
# Enable debug logging
sd --log-level debug scan /tmp

# Use a custom data directory
sd --data-dir /opt/sd scan /home
```

## Escaneo

Comandos para escaneo de archivos y sistema bajo demanda.

| Comando | Descripción |
|---------|-------------|
| `sd scan <PATH>` | Escanear un archivo o directorio en busca de amenazas |
| `sd scan-memory` | Escanear la memoria de procesos en ejecución (solo Linux, requiere root) |
| `sd scan-usb [DEVICE]` | Escanear dispositivos USB/extraíbles |
| `sd check-rootkit` | Verificar indicadores de rootkits (solo Linux) |

```bash
# Scan a directory recursively with auto-quarantine
sd scan /home --auto-quarantine

# Scan with JSON output for automation
sd scan /tmp --json

# Scan with 4 threads and HTML report
sd scan /var --threads 4 --report /tmp/report.html

# Exclude patterns
sd scan /home --exclude "*.log" --exclude "/home/user/.cache"

# Scan and auto-remediate (kill process, quarantine, clean persistence)
sd scan /tmp --remediate

# Scan process memory
sudo sd scan-memory
sudo sd scan-memory --pid 1234

# Scan USB devices
sd scan-usb
sd scan-usb /dev/sdb1 --auto-quarantine

# Check for rootkits
sudo sd check-rootkit
sudo sd check-rootkit --json
```

## Monitoreo en Tiempo Real

Comandos para monitoreo continuo del sistema de archivos y operación del demonio en segundo plano.

| Comando | Descripción |
|---------|-------------|
| `sd monitor <PATHS...>` | Iniciar monitoreo del sistema de archivos en tiempo real |
| `sd daemon [PATHS...]` | Ejecutar como demonio en segundo plano con monitoreo y actualizaciones automáticas |

```bash
# Monitor /home and /tmp for changes
sd monitor /home /tmp

# Monitor with block mode (fanotify, requires root)
sudo sd monitor /home --block

# Run as daemon with default paths (/home, /tmp)
sd daemon

# Daemon with custom update interval (every 2 hours)
sd daemon /home /tmp /var --update-hours 2
```

## Gestión de Cuarentena

Comandos para gestionar el almacén de cuarentena cifrado con AES-256-GCM.

| Comando | Descripción |
|---------|-------------|
| `sd quarantine list` | Listar todos los archivos en cuarentena |
| `sd quarantine restore <ID>` | Restaurar un archivo en cuarentena a su ubicación original |
| `sd quarantine delete <ID>` | Eliminar permanentemente un archivo en cuarentena |
| `sd quarantine delete-all` | Eliminar permanentemente todos los archivos en cuarentena |
| `sd quarantine stats` | Mostrar estadísticas del almacén de cuarentena |

```bash
# List quarantined files
sd quarantine list

# Restore a file (use first 8 chars of ID)
sd quarantine restore a1b2c3d4

# Restore to an alternate path
sd quarantine restore a1b2c3d4 --to /tmp/recovered/

# Delete a specific entry
sd quarantine delete a1b2c3d4

# Delete all entries (with confirmation prompt)
sd quarantine delete-all

# Delete all without confirmation
sd quarantine delete-all --yes

# View quarantine statistics
sd quarantine stats
```

## Gestión de Firmas

Comandos para actualizar e importar firmas de amenazas.

| Comando | Descripción |
|---------|-------------|
| `sd update` | Verificar y aplicar actualizaciones de la base de datos de firmas |
| `sd import <FILE>` | Importar firmas de hash desde un archivo de lista de bloqueo |
| `sd import-clamav <FILES...>` | Importar archivos de firma ClamAV (.cvd, .hdb, .hsb) |
| `sd info` | Mostrar versión del motor, estado de firmas e información del sistema |

```bash
# Update signatures
sd update

# Check for updates without downloading
sd update --check-only

# Force re-download
sd update --force

# Import custom hash file
sd import /path/to/hashes.txt

# Import ClamAV signatures
sd import-clamav main.cvd daily.cvd

# Show engine info
sd info
```

## Configuración

Comandos para gestionar la configuración del motor y la política de remediación.

| Comando | Descripción |
|---------|-------------|
| `sd config show` | Mostrar la configuración actual |
| `sd config set <KEY> <VALUE>` | Establecer un valor de configuración |
| `sd config reset` | Restablecer la configuración a los valores predeterminados |
| `sd policy show` | Mostrar la política de remediación |
| `sd policy set <KEY> <VALUE>` | Establecer un valor de política de remediación |
| `sd policy reset` | Restablecer la política de remediación a los valores predeterminados |

```bash
# Show config
sd config show

# Set scan threads
sd config set scan.threads 8

# Reset to defaults
sd config reset

# Show remediation policy
sd policy show
```

Consulta la [Descripción General de Configuración](/es/sd/configuration/) y la [Referencia de Configuración](/es/sd/configuration/#reference) para más detalles.

## Escaneos Programados

Comandos para gestionar escaneos programados recurrentes mediante temporizadores de systemd o cron.

| Comando | Descripción |
|---------|-------------|
| `sd schedule add <PATH>` | Registrar un escaneo programado recurrente |
| `sd schedule remove` | Eliminar el escaneo programado |
| `sd schedule status` | Mostrar el estado del programa actual |

```bash
# Schedule a weekly scan of /home
sd schedule add /home --frequency weekly

# Schedule a daily scan
sd schedule add /var --frequency daily

# Available frequencies: hourly, 4h, 12h, daily, weekly
sd schedule add /tmp --frequency 4h

# Remove the schedule
sd schedule remove

# Check schedule status
sd schedule status
```

## Alertas y Webhooks

Comandos para configurar notificaciones de alerta mediante webhooks y correo electrónico.

| Comando | Descripción |
|---------|-------------|
| `sd webhook list` | Listar los endpoints de webhook configurados |
| `sd webhook add <NAME> <URL>` | Agregar un endpoint de webhook |
| `sd webhook remove <NAME>` | Eliminar un endpoint de webhook |
| `sd webhook test` | Enviar una alerta de prueba a todos los webhooks |
| `sd email-alert configure` | Configurar alertas de correo electrónico SMTP |
| `sd email-alert test` | Enviar un correo electrónico de alerta de prueba |
| `sd email-alert send <NAME> <LEVEL> <PATH>` | Enviar un correo electrónico de alerta personalizado |

```bash
# Add a Slack webhook
sd webhook add my-slack https://hooks.slack.com/services/... --format slack

# Add a Discord webhook
sd webhook add my-discord https://discord.com/api/webhooks/... --format discord

# Add a generic webhook
sd webhook add my-webhook https://example.com/webhook

# List all webhooks
sd webhook list

# Test all webhooks
sd webhook test

# Configure email alerts
sd email-alert configure

# Test email alerts
sd email-alert test
```

## Protección de Red

Comandos para bloqueo de anuncios y dominios maliciosos a nivel DNS.

| Comando | Descripción |
|---------|-------------|
| `sd adblock enable` | Habilitar la protección de adblock mediante el archivo hosts |
| `sd adblock disable` | Deshabilitar la protección de adblock |
| `sd adblock sync` | Volver a descargar todas las listas de filtros |
| `sd adblock stats` | Mostrar estadísticas del motor de adblock |
| `sd adblock check <URL>` | Verificar si una URL/dominio está bloqueado |
| `sd adblock log` | Mostrar entradas bloqueadas recientes |
| `sd adblock add <NAME> <URL>` | Agregar una lista de filtros personalizada |
| `sd adblock remove <NAME>` | Eliminar una lista de filtros |
| `sd dns-proxy` | Iniciar proxy DNS local con filtrado |

```bash
# Enable adblock
sudo sd adblock enable

# Start DNS proxy
sudo sd dns-proxy --listen 127.0.0.1:53 --upstream 1.1.1.1:53
```

Consulta [Adblock](/es/sd/network/#adblock) y [Proxy DNS](/es/sd/network/#dns-proxy) para más detalles.

## Informes

| Comando | Descripción |
|---------|-------------|
| `sd report <OUTPUT>` | Generar un informe HTML a partir de resultados de escaneo JSON |

```bash
# Scan with JSON output, then generate HTML report
sd scan /home --json > results.json
sd report report.html --input results.json

# Or use the --report flag directly
sd scan /home --report /tmp/scan-report.html
```

## Sistema

Comandos para mantenimiento del motor, integración y auto-actualización.

| Comando | Descripción |
|---------|-------------|
| `sd status` | Mostrar estado del demonio (en ejecución/detenido, PID, amenazas bloqueadas) |
| `sd install-integration` | Instalar integración de escaneo con clic derecho en el gestor de archivos |
| `sd self-update` | Verificar y aplicar actualizaciones del binario del motor |

```bash
# Check daemon status
sd status

# Install desktop integration
sd install-integration

# Check for engine updates
sd self-update --check-only

# Apply engine update
sd self-update
```

## Comunidad

Comandos para compartir inteligencia de amenazas comunitaria.

| Comando | Descripción |
|---------|-------------|
| `sd community status` | Mostrar la configuración de compartición comunitaria |
| `sd community enroll` | Registrar esta máquina con la API de la comunidad |
| `sd community disable` | Deshabilitar la compartición comunitaria |

```bash
# Check enrollment status
sd community status

# Enroll in community sharing
sd community enroll

# Disable sharing (preserves credentials)
sd community disable
```

## Próximos Pasos

- Comienza con la [Guía de Inicio Rápido](/es/sd/getting-started/installation#quickstart) para empezar a escanear en 5 minutos
- Explora la [Configuración](/es/sd/configuration/) para personalizar el comportamiento del motor
- Configura el [Monitoreo en Tiempo Real](../realtime/) para protección continua
- Aprende sobre el pipeline del [Motor de Detección](/es/sd/detection/)

---

## Desarrollo de Plugins WASM {#plugins}

SD incluye un sistema de plugins basado en [Wasmtime](https://wasmtime.dev/) que te permite extender el motor de detección con escáneres personalizados escritos en cualquier lenguaje que compile a WebAssembly (Rust, Go, C, AssemblyScript, etc.). Los plugins se ejecutan en un entorno WASM con sandbox y límites de recursos configurables.

### Arquitectura

```
~/.sd/plugins/
  my-scanner/
    plugin.json          # Plugin manifest
    my_scanner.wasm      # Compiled WASM module
  another-plugin/
    plugin.json
    another_plugin.wasm
```

Cuando el motor de escaneo se inicia, el `PluginRegistry` recorre el directorio de plugins, carga cada subdirectorio que contiene un `plugin.json`, compila el módulo WASM y llama a la exportación `on_load` del plugin. Durante un escaneo, cada plugin cuyos `file_types` y `platforms` coincidan con el archivo actual se invoca en secuencia.

#### Flujo de Ejecución

1. **Descubrimiento** -- `PluginRegistry` encuentra archivos `plugin.json` en `~/.sd/plugins/`
2. **Compilación** -- Wasmtime compila el módulo `.wasm` con medición de combustible y límites de memoria
3. **Inicialización** -- Se llama a `on_load()`; se leen `plugin_name()` y `plugin_version()`
4. **Escaneo** -- Para cada archivo, se llama a `scan(ptr, len) -> score` con los datos del archivo
5. **Reporte** -- Los plugins llaman a `report_finding()` para registrar amenazas, o devuelven una puntuación distinta de cero

### Manifiesto del Plugin (`plugin.json`)

Cada directorio de plugin debe contener un `plugin.json` que describe el plugin y sus restricciones de sandbox:

```json
{
  "name": "Example Scanner",
  "version": "0.1.0",
  "author": "sd",
  "description": "Example plugin that detects MALICIOUS_MARKER string",
  "wasm_file": "example_plugin.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
```

#### Campos del Manifiesto

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `name` | `string` | Sí | Nombre legible del plugin |
| `version` | `string` | Sí | Versión semántica del plugin |
| `author` | `string` | Sí | Autor u organización del plugin |
| `description` | `string` | Sí | Breve descripción de lo que detecta el plugin |
| `wasm_file` | `string` | Sí | Nombre del módulo WASM compilado (relativo al directorio del plugin) |
| `platforms` | `string[]` | Sí | Plataformas objetivo: `"linux"`, `"macos"`, `"windows"`, o `"all"` |
| `file_types` | `string[]` | Sí | Tipos de archivo a inspeccionar: `"pe"`, `"elf"`, `"macho"`, `"pdf"`, o `"all"` |
| `min_engine_version` | `string` | Sí | Versión mínima del motor SD requerida |
| `permissions.network` | `boolean` | No | Si el plugin puede acceder a la red (predeterminado: `false`) |
| `permissions.filesystem` | `boolean` | No | Si el plugin puede acceder al sistema de archivos del host mediante WASI (predeterminado: `false`) |
| `permissions.max_memory_mb` | `integer` | No | Memoria lineal máxima en MiB (predeterminado: `64`) |
| `permissions.max_exec_ms` | `integer` | No | Tiempo máximo de ejecución en ms (predeterminado: `5000`) |

### Exportaciones WASM Requeridas

Tu módulo WASM debe exportar las siguientes funciones:

#### `scan(ptr: i32, len: i32) -> i32`

El punto de entrada principal del escaneo. Recibe un puntero y longitud de los datos del archivo en la memoria del guest. Devuelve una puntuación de amenaza de 0 a 100:

- `0` = limpio
- `1-29` = informativo
- `30-59` = sospechoso
- `60-100` = malicioso

#### `memory`

El módulo debe exportar su memoria lineal como `memory` para que el host pueda escribir datos de archivos y leer resultados.

### Exportaciones WASM Opcionales

| Exportación | Firma | Descripción |
|------------|-------|-------------|
| `on_load() -> i32` | `() -> i32` | Se llama una vez después de la compilación. Devolver `0` para éxito. |
| `plugin_name(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | Escribir el nombre del plugin en el buffer. Devolver la longitud real. |
| `plugin_version(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | Escribir la versión del plugin en el buffer. Devolver la longitud real. |
| `alloc(size: i32) -> i32` | `(i32) -> i32` | Asignar `size` bytes de memoria del guest. Devolver el puntero. |

### Funciones del Host Disponibles para los Plugins

El host proporciona estas funciones en el espacio de nombres `"env"`:

#### `report_finding(name_ptr, name_len, score, detail_ptr, detail_len)`

Reporta un hallazgo de amenaza. Puede llamarse múltiples veces durante un único escaneo.

- `name_ptr` / `name_len` -- puntero y longitud de la cadena con el nombre de la amenaza (p. ej. `"Trojan.Marker"`)
- `score` -- puntuación de amenaza (0-100, limitada)
- `detail_ptr` / `detail_len` -- puntero y longitud de una cadena de detalle

#### `log_message(level, msg_ptr, msg_len)`

Escribe un mensaje de registro en el sistema de trazado del motor.

- `level` -- `0`=trace, `1`=debug, `2`=info, `3`=warn, `4`=error
- `msg_ptr` / `msg_len` -- puntero y longitud de la cadena del mensaje

#### `get_file_path(buf_ptr, buf_len) -> actual_len`

Lee la ruta del archivo que se está escaneando en un buffer del guest.

#### `get_file_type(buf_ptr, buf_len) -> actual_len`

Lee el tipo de archivo detectado (p. ej. `"pe"`, `"elf"`, `"pdf"`) en un buffer del guest.

### Estructura PluginFinding

Cuando un plugin reporta un hallazgo (ya sea mediante `report_finding()` o devolviendo una puntuación distinta de cero), el motor crea un `PluginFinding`:

```rust
pub struct PluginFinding {
    pub plugin_name: String,   // Name of the plugin
    pub threat_name: String,   // e.g. "Trojan.Marker"
    pub score: u32,            // 0-100
    pub detail: String,        // Free-form detail string
}
```

Si el plugin devuelve una puntuación distinta de cero pero no llama a `report_finding()`, el motor sintetiza automáticamente un hallazgo:

```
threat_name: "Plugin.<plugin_name>"
detail: "Plugin '<name>' returned threat score <score>"
```

### Flujo de Desarrollo

#### 1. Crear el Directorio del Plugin

```bash
mkdir -p ~/.sd/plugins/my-scanner
```

#### 2. Escribir el Manifiesto

```bash
cat > ~/.sd/plugins/my-scanner/plugin.json << 'EOF'
{
  "name": "My Custom Scanner",
  "version": "0.1.0",
  "author": "your-name",
  "description": "Detects custom threat patterns",
  "wasm_file": "my_scanner.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
EOF
```

#### 3. Escribir el Plugin (Ejemplo en Rust)

Crea un nuevo proyecto de biblioteca Rust:

```bash
cargo new --lib my-scanner
cd my-scanner
```

Agrega a `Cargo.toml`:

```toml
[lib]
crate-type = ["cdylib"]

[profile.release]
opt-level = "s"
lto = true
```

Escribe `src/lib.rs`:

```rust
// Host function imports
extern "C" {
    fn report_finding(
        name_ptr: *const u8, name_len: u32,
        score: u32,
        detail_ptr: *const u8, detail_len: u32,
    );
    fn log_message(level: u32, msg_ptr: *const u8, msg_len: u32);
}

#[no_mangle]
pub extern "C" fn on_load() -> i32 {
    let msg = b"My Custom Scanner loaded";
    unsafe { log_message(2, msg.as_ptr(), msg.len() as u32) };
    0 // success
}

#[no_mangle]
pub extern "C" fn scan(ptr: *const u8, len: u32) -> i32 {
    let data = unsafe { core::slice::from_raw_parts(ptr, len as usize) };

    // Example: look for a known malicious marker
    let marker = b"MALICIOUS_MARKER";
    if data.windows(marker.len()).any(|w| w == marker) {
        let name = b"Custom.MaliciousMarker";
        let detail = b"Found MALICIOUS_MARKER string in file data";
        unsafe {
            report_finding(
                name.as_ptr(), name.len() as u32,
                85,
                detail.as_ptr(), detail.len() as u32,
            );
        }
        return 85;
    }

    0 // clean
}
```

#### 4. Compilar a WASM

```bash
rustup target add wasm32-wasip1
cargo build --release --target wasm32-wasip1
cp target/wasm32-wasip1/release/my_scanner.wasm ~/.sd/plugins/my-scanner/
```

#### 5. Probar el Plugin

```bash
# Create a test file with the marker
echo "MALICIOUS_MARKER" > /tmp/test-marker.txt

# Scan with debug logging to see plugin activity
sd --log-level debug scan /tmp/test-marker.txt
```

::: tip
Usa `--log-level debug` para ver mensajes detallados de carga y ejecución de plugins, incluido el consumo de combustible y el uso de memoria.
:::

### Seguridad del Sandbox

Los plugins se ejecutan dentro de un sandbox de Wasmtime con las siguientes restricciones:

| Restricción | Aplicación |
|------------|------------|
| **Límite de memoria** | `max_memory_mb` en el manifiesto; Wasmtime aplica el límite de memoria lineal |
| **Límite de CPU** | `max_exec_ms` convertido a unidades de combustible; la ejecución se detiene cuando se agota el combustible |
| **Red** | Deshabilitada por defecto; requiere `permissions.network: true` |
| **Sistema de archivos** | Deshabilitado por defecto; requiere `permissions.filesystem: true` (preopens WASI) |
| **Verificación de plataforma** | Los plugins con `platforms` no coincidentes se omiten al cargar |
| **Filtro de tipo de archivo** | Los plugins con `file_types` no coincidentes se omiten por archivo |

::: warning
Incluso con `network: true` o `filesystem: true`, el sandbox WASI restringe el acceso a directorios y endpoints específicos. Estos permisos son una declaración de intención, no concesiones de acceso irrestricto.
:::

### Recarga en Caliente

Coloca un nuevo directorio de plugin en `~/.sd/plugins/` y el registro lo detectará en el próximo escaneo. Para el demonio, activa una recarga llamando a `sd update` o reiniciando el demonio.

### Próximos Pasos

- Revisa el [plugin de ejemplo](https://github.com/sylvode/sd/tree/main/crates/plugins/examples/example-plugin) en el repositorio
- Aprende sobre el pipeline del [Motor de Detección](/es/sd/detection/) para entender cómo se agregan los hallazgos de los plugins
- Consulta la [Referencia de CLI](/es/sd/cli/) para todos los comandos disponibles

---

## Aplicación de Escritorio (GUI) {#gui}

SD incluye una aplicación de escritorio multiplataforma construida con **Tauri 2** (backend en Rust) y **Vue 3** (frontend en TypeScript). La interfaz gráfica proporciona una interfaz visual para todas las funciones principales del motor sin necesidad de usar la línea de comandos.

### Arquitectura

```
+----------------------------------------------+
|              SD Desktop App               |
|                                               |
|   Vue 3 Frontend          Tauri 2 Backend     |
|   (Vite + TypeScript)     (Rust + IPC)        |
|                                               |
|   +------------------+   +-----------------+  |
|   | Dashboard        |<->| scan_path()     |  |
|   | File Scanner     |   | scan_directory()|  |
|   | Quarantine Mgmt  |   | get_config()    |  |
|   | Config Editor    |   | save_config()   |  |
|   | Signature Update |   | update_sigs()   |  |
|   | Alert History    |   | get_alerts()    |  |
|   | Adblock Panel    |   | adblock_*()     |  |
|   | Monitor Control  |   | start/stop()    |  |
|   +------------------+   +-----------------+  |
|                                               |
|   System Tray Icon (32x32)                    |
+----------------------------------------------+
```

El backend de Tauri expone 18 comandos IPC que el frontend de Vue llama para interactuar con el motor de escaneo, la bóveda de cuarentena, la base de datos de firmas y el motor de filtrado adblock. Todo el trabajo pesado (escaneo, coincidencia YARA, búsqueda de hashes) se ejecuta en Rust; el frontend solo se encarga de la representación visual.

### Funcionalidades

#### Panel en Tiempo Real

El panel muestra el estado de seguridad de un vistazo:

- **Total de escaneos** realizados
- Recuento de **amenazas encontradas**
- Recuento de **archivos en cuarentena**
- **Tiempo del último escaneo**
- **Estado del monitoreo** (activo/inactivo)
- **Gráfico del historial de escaneos** (últimos 7 días)
- Lista de **amenazas recientes** con rutas, nombres de amenazas y niveles de severidad

<!-- Screenshot placeholder: dashboard.png -->

#### Escaneo por Arrastrar y Soltar

Arrastra archivos o carpetas sobre la ventana de la aplicación para iniciar un escaneo de inmediato. Los resultados aparecen en una tabla ordenable con columnas para ruta, nivel de amenaza, tipo de detección, nombre de la amenaza y tiempo de escaneo.

<!-- Screenshot placeholder: scan-results.png -->

#### Gestión de Cuarentena

Visualiza, restaura y elimina archivos en cuarentena a través de una interfaz visual:

- Tabla ordenable con ID, ruta original, nombre de la amenaza, fecha y tamaño de archivo
- Restauración con un clic a la ubicación original
- Eliminación permanente con un clic
- Estadísticas de la bóveda (total de archivos, tamaño total, entrada más antigua/reciente)

#### Editor de Configuración

Edita todos los ajustes del motor a través de una interfaz basada en formularios. Los cambios se escriben en `~/.sd/config.json` y surten efecto en el próximo escaneo.

#### Actualizaciones de Firmas

Activa actualizaciones de la base de datos de firmas desde la interfaz gráfica. El backend descarga el último manifiesto, verifica la integridad SHA-256 e instala la actualización. El motor se reinicializa automáticamente con las nuevas firmas.

#### Panel de Adblock

Gestiona el bloqueo de anuncios y dominios maliciosos:

- Habilitar/deshabilitar la protección adblock
- Sincronizar listas de filtros
- Verificar dominios individuales
- Ver el registro de bloqueos (últimas 50 entradas)
- Ver la configuración y estadísticas de las listas

#### Bandeja del Sistema

SD reside en la bandeja del sistema con un icono persistente, proporcionando acceso rápido a:

- Abrir la ventana principal
- Iniciar/detener el monitoreo en tiempo real
- Verificar el estado del demonio
- Activar un escaneo rápido
- Salir de la aplicación

::: tip
El icono de la bandeja del sistema está configurado a 32x32 píxeles. En pantallas de alta densidad de píxeles, Tauri usa automáticamente la variante `128x128@2x.png`.
:::

### Compilar desde el Código Fuente

#### Requisitos Previos

- **Rust** 1.85.0 o superior
- **Node.js** 18+ con npm
- **Dependencias del sistema** (Linux):

```bash
# Debian/Ubuntu
sudo apt install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf

# Fedora
sudo dnf install -y webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel
```

#### Modo de Desarrollo

Ejecuta el servidor de desarrollo del frontend y el backend de Tauri juntos con recarga en caliente:

```bash
cd gui
npm install
npm run tauri dev
```

Esto inicia:
- Servidor de desarrollo Vite en `http://localhost:1420`
- Backend de Tauri que carga la URL de desarrollo

#### Compilación para Producción

Compila el paquete de la aplicación distribuible:

```bash
cd gui
npm install
npm run tauri build
```

La salida de compilación varía según la plataforma:

| Plataforma | Salida |
|------------|--------|
| Linux | `.deb`, `.AppImage`, `.rpm` en `src-tauri/target/release/bundle/` |
| macOS | `.dmg`, `.app` en `src-tauri/target/release/bundle/` |
| Windows | `.msi`, `.exe` en `src-tauri\target\release\bundle\` |

### Configuración de la Aplicación

La aplicación Tauri se configura mediante `gui/src-tauri/tauri.conf.json`:

```json
{
  "productName": "SD",
  "version": "0.1.0",
  "identifier": "com.prxsd.app",
  "app": {
    "windows": [
      {
        "title": "SD Antivirus",
        "width": 1200,
        "height": 800,
        "minWidth": 900,
        "minHeight": 600,
        "center": true,
        "resizable": true
      }
    ],
    "trayIcon": {
      "id": "main-tray",
      "iconPath": "icons/32x32.png",
      "tooltip": "SD Antivirus"
    }
  }
}
```

### Comandos IPC

El backend expone estos comandos Tauri al frontend:

| Comando | Descripción |
|---------|-------------|
| `scan_path` | Escanear un archivo o directorio y devolver resultados |
| `scan_directory` | Escanear un directorio recursivamente |
| `start_monitor` | Validar e iniciar el monitoreo en tiempo real |
| `stop_monitor` | Detener el demonio de monitoreo |
| `get_quarantine_list` | Listar todas las entradas en cuarentena |
| `restore_quarantine` | Restaurar un archivo en cuarentena por ID |
| `delete_quarantine` | Eliminar una entrada de cuarentena por ID |
| `get_config` | Leer la configuración de escaneo actual |
| `save_config` | Escribir la configuración de escaneo en disco |
| `get_engine_info` | Obtener versión del motor, recuento de firmas y reglas YARA |
| `update_signatures` | Descargar e instalar las últimas firmas |
| `get_alert_history` | Leer el historial de alertas de los registros de auditoría |
| `get_dashboard_stats` | Agregar estadísticas del panel |
| `get_adblock_stats` | Obtener estado de adblock y recuentos de reglas |
| `adblock_enable` | Habilitar el bloqueo de anuncios mediante el archivo hosts |
| `adblock_disable` | Deshabilitar el bloqueo de anuncios mediante el archivo hosts |
| `adblock_sync` | Volver a descargar las listas de filtros |
| `adblock_check` | Verificar si un dominio está bloqueado |
| `get_adblock_log` | Leer las entradas recientes del registro de bloqueos |

### Directorio de Datos

La interfaz gráfica usa el mismo directorio de datos `~/.sd/` que la CLI. Los cambios de configuración realizados en la interfaz gráfica son visibles para los comandos `sd` y viceversa.

::: warning
La interfaz gráfica y la CLI comparten el mismo estado del motor de escaneo. Si el demonio se está ejecutando mediante `sd daemon`, el botón "Iniciar Monitor" de la interfaz gráfica valida la preparación, pero el monitoreo real es manejado por el proceso demonio. Evita ejecutar el escáner de la interfaz gráfica y el escáner del demonio simultáneamente sobre los mismos archivos.
:::

### Pila Tecnológica

| Componente | Tecnología |
|------------|-----------|
| Backend | Tauri 2, Rust |
| Frontend | Vue 3, TypeScript, Vite 6 |
| IPC | Protocolo de comandos Tauri |
| Bandeja | Plugin de bandeja Tauri |
| Empaquetador | Empaquetador Tauri (deb/AppImage/dmg/msi) |
| Vinculaciones API | `@tauri-apps/api` v2 |

### Próximos Pasos

- Instala SD siguiendo la [Guía de Instalación](/es/sd/getting-started/installation)
- Aprende sobre la [CLI](/es/sd/cli/) para scripting y automatización
- Configura el motor mediante la [Referencia de Configuración](/es/sd/configuration/#reference)
- Extiende la detección con [Plugins WASM](#plugins)
