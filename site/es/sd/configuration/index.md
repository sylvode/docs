---
title: Descripción General de la Configuración
description: "Comprende cómo funciona la configuración de SD, dónde se almacenan los archivos de configuración y cómo ver, modificar y restablecer ajustes usando el comando sd config."
---
# Descripción General de la Configuración

SD almacena toda la configuración en un único archivo JSON en `~/.sd/config.json`. Este archivo se crea automáticamente en el primer inicio con valores predeterminados razonables. Puedes ver, modificar y restablecer la configuración usando el comando `sd config` o editando el archivo JSON directamente.

## Ubicación del Archivo de Configuración

| Plataforma | Ruta Predeterminada |
|------------|---------------------|
| Linux / macOS | `~/.sd/config.json` |
| Windows | `%USERPROFILE%\.sd\config.json` |
| Personalizado | `--data-dir /path/to/dir` (indicador CLI global) |

El indicador global `--data-dir` anula la ubicación predeterminada. Cuando se establece, el archivo de configuración se lee desde `<data-dir>/config.json`.

```bash
# Use a custom data directory
sd --data-dir /opt/sd config show
```

## El Comando `sd config`

### Mostrar la Configuración Actual

Muestra todos los ajustes actuales, incluyendo la ruta del archivo de configuración:

```bash
sd config show
```

Salida:

```
Current Configuration
  File: /home/user/.sd/config.json

{
  "scan": {
    "max_file_size": 104857600,
    "threads": null,
    "timeout_per_file_ms": 30000,
    "scan_archives": true,
    "max_archive_depth": 3,
    "heuristic_threshold": 60,
    "exclude_paths": []
  },
  "monitor": {
    "block_mode": false,
    "channel_capacity": 4096
  },
  "update_server_url": null,
  "quarantine": {
    "auto_quarantine": false,
    "max_vault_size_mb": 1024
  }
}
```

### Establecer un Valor de Configuración

Establece cualquier clave de configuración usando notación con puntos. Los valores se analizan automáticamente como el tipo JSON apropiado (booleano, entero, flotante, array, objeto o cadena).

```bash
sd config set <key> <value>
```

Ejemplos:

```bash
# Set maximum file size to 200 MiB
sd config set scan.max_file_size 209715200

# Set scan threads to 8
sd config set scan.threads 8

# Enable auto-quarantine
sd config set quarantine.auto_quarantine true

# Set heuristic threshold to 50 (more sensitive)
sd config set scan.heuristic_threshold 50

# Add exclude paths as a JSON array
sd config set scan.exclude_paths '["*.log", "/proc", "/sys"]'

# Change the update server URL
sd config set update_server_url "https://custom-update.example.com/v1"
```

Salida:

```
OK Set scan.max_file_size = 209715200 (was 104857600)
```

::: tip
Las claves anidadas usan notación con puntos. Por ejemplo, `scan.max_file_size` navega dentro del objeto `scan` y establece el campo `max_file_size`. Los objetos intermedios se crean automáticamente si no existen.
:::

### Restablecer a Valores Predeterminados

Restaura toda la configuración a los valores de fábrica:

```bash
sd config reset
```

Salida:

```
OK Configuration reset to defaults.
```

::: warning
Restablecer la configuración no elimina las bases de datos de firmas, las reglas YARA ni los archivos en cuarentena. Solo restablece el archivo `config.json` a los valores predeterminados.
:::

## Categorías de Configuración

La configuración está organizada en cuatro secciones principales:

| Sección | Propósito |
|---------|-----------|
| `scan.*` | Comportamiento del escaneo de archivos: límites de tamaño de archivo, hilos, tiempos de espera, archivos comprimidos, heurísticas |
| `monitor.*` | Monitoreo en tiempo real: modo de bloqueo, capacidad del canal de eventos |
| `quarantine.*` | Almacén de cuarentena: cuarentena automática, tamaño máximo del almacén |
| `update_server_url` | Endpoint del servidor de actualización de firmas |

Para una referencia completa de cada clave de configuración, su tipo, valor predeterminado y descripción, consulta la [Referencia de Configuración](#reference).

## Configuración Predeterminada

En el primer inicio, SD genera la siguiente configuración predeterminada:

```json
{
  "scan": {
    "max_file_size": 104857600,
    "threads": null,
    "timeout_per_file_ms": 30000,
    "scan_archives": true,
    "max_archive_depth": 3,
    "heuristic_threshold": 60,
    "exclude_paths": []
  },
  "monitor": {
    "block_mode": false,
    "channel_capacity": 4096
  },
  "update_server_url": null,
  "quarantine": {
    "auto_quarantine": false,
    "max_vault_size_mb": 1024
  }
}
```

Valores predeterminados clave:

- **Tamaño máximo de archivo:** 100 MiB (los archivos más grandes se omiten)
- **Hilos:** `null` (detección automática según el número de CPUs)
- **Tiempo de espera:** 30 segundos por archivo
- **Archivos comprimidos:** Escaneados, hasta 3 niveles de anidamiento
- **Umbral heurístico:** 60 (puntuación 60+ = malicioso, 30-59 = sospechoso)
- **Modo de bloqueo:** Deshabilitado (el monitor reporta pero no bloquea el acceso a archivos)
- **Cuarentena automática:** Deshabilitada (las amenazas se reportan pero no se mueven)
- **Límite de tamaño del almacén:** 1024 MiB

## Editar el Archivo de Configuración Directamente

También puedes editar `~/.sd/config.json` con cualquier editor de texto. SD lee el archivo al inicio de cada comando, por lo que los cambios surten efecto inmediatamente.

```bash
# Open in your editor
$EDITOR ~/.sd/config.json
```

Asegúrate de que el archivo sea JSON válido. Si está malformado, SD vuelve a los valores predeterminados y muestra una advertencia.

## Estructura del Directorio de Datos

```
~/.sd/
  config.json       # Engine configuration
  signatures/       # LMDB hash signature database
  yara/             # Compiled YARA rule files
  quarantine/       # AES-256-GCM encrypted quarantine vault
  adblock/          # Adblock filter lists and logs
  plugins/          # WASM plugin directories
  audit/            # Scan audit logs (JSONL)
  sd.pid        # Daemon PID file (when running)
```

## Próximos Pasos

- Consulta la [Referencia de Configuración](#reference) para cada clave, tipo y valor predeterminado
- Aprende sobre el [Escaneo](/es/sd/scanning/#file-scan) para entender cómo la configuración afecta los escaneos
- Configura el [Monitoreo en Tiempo Real](../realtime/) y ajusta `monitor.block_mode`
- Configura el comportamiento de cuarentena automática en [Cuarentena](/es/sd/quarantine/)

---

## Referencia de Configuración {#reference}

Esta página documenta cada clave de configuración en `~/.sd/config.json`. Usa `sd config set <key> <value>` para modificar cualquier ajuste, o edita el archivo JSON directamente.

### Ajustes de Escaneo (`scan.*`)

Ajustes que controlan cómo el motor de escaneo procesa los archivos.

| Clave | Tipo | Predeterminado | Descripción |
|-------|------|----------------|-------------|
| `scan.max_file_size` | `integer` | `104857600` (100 MiB) | Tamaño máximo de archivo en bytes. Los archivos más grandes que este valor se omiten durante el escaneo. Establece en `0` para deshabilitar el límite (no recomendado). |
| `scan.threads` | `integer \| null` | `null` (automático) | Número de hilos de escaneo paralelos. Cuando es `null`, SD usa el número de núcleos lógicos de CPU. Establece un número específico para limitar o aumentar el paralelismo. |
| `scan.timeout_per_file_ms` | `integer` | `30000` (30 s) | Tiempo máximo en milisegundos permitido para escanear un único archivo. Si se supera, el archivo se marca como error y el escaneo continúa con el siguiente archivo. |
| `scan.scan_archives` | `boolean` | `true` | Si se deben explorar archivos comprimidos (ZIP, tar.gz, 7z, RAR, etc.) y escanear su contenido. |
| `scan.max_archive_depth` | `integer` | `3` | Profundidad máxima de anidamiento al explorar archivos comprimidos. Por ejemplo, un ZIP dentro de un ZIP dentro de un ZIP requeriría profundidad 3. Previene ataques de zip-bomb. |
| `scan.heuristic_threshold` | `integer` | `60` | Puntuación heurística mínima (0-100) para marcar un archivo como **Malicioso**. Los archivos con puntuación entre 30 y este umbral se marcan como **Sospechosos**. Los valores más bajos aumentan la sensibilidad pero pueden producir más falsos positivos. |
| `scan.exclude_paths` | `string[]` | `[]` | Lista de patrones glob o prefijos de ruta para excluir del escaneo. Admite comodines `*` (cualquier carácter) y `?` (carácter único). |

#### Ejemplos

```bash
# Increase max file size to 500 MiB
sd config set scan.max_file_size 524288000

# Use exactly 4 threads
sd config set scan.threads 4

# Increase per-file timeout to 60 seconds
sd config set scan.timeout_per_file_ms 60000

# Disable archive scanning
sd config set scan.scan_archives false

# Set archive nesting depth to 5
sd config set scan.max_archive_depth 5

# Lower heuristic threshold for higher sensitivity
sd config set scan.heuristic_threshold 40

# Exclude paths
sd config set scan.exclude_paths '["/proc", "/sys", "/dev", "*.log", "*.tmp"]'
```

### Ajustes del Monitor (`monitor.*`)

Ajustes que controlan el monitoreo del sistema de archivos en tiempo real (`sd monitor` y `sd daemon`).

| Clave | Tipo | Predeterminado | Descripción |
|-------|------|----------------|-------------|
| `monitor.block_mode` | `boolean` | `false` | Cuando es `true`, usa eventos de permiso fanotify (solo Linux) para **bloquear** el acceso a archivos maliciosos antes de que el proceso solicitante pueda leerlos. Requiere privilegios de root. Cuando es `false`, los archivos se escanean después de su creación/modificación y las amenazas se reportan pero no se bloquean. |
| `monitor.channel_capacity` | `integer` | `4096` | Tamaño del buffer del canal de eventos interno entre el vigilante del sistema de archivos y el escáner. Aumenta esto si ves advertencias de "channel full" bajo alta actividad del sistema de archivos. |

#### Ejemplos

```bash
# Enable block mode (requires root)
sd config set monitor.block_mode true

# Increase channel buffer for busy servers
sd config set monitor.channel_capacity 16384
```

::: warning
El modo de bloqueo (`monitor.block_mode = true`) usa eventos de permiso fanotify de Linux. Esto requiere:
- Privilegios de root
- Un kernel Linux con `CONFIG_FANOTIFY_ACCESS_PERMISSIONS` habilitado
- El demonio SD ejecutándose como root

En macOS y Windows, el modo de bloqueo no está disponible y este ajuste se ignora.
:::

### Ajustes de Actualización

| Clave | Tipo | Predeterminado | Descripción |
|-------|------|----------------|-------------|
| `update_server_url` | `string` | `null` | URL del servidor de actualización de firmas. El motor obtiene `<url>/manifest.json` para verificar actualizaciones. Anula esto para usar un espejo privado o un servidor de actualización sin conexión a internet. |

#### Ejemplos

```bash
# Use a private mirror
sd config set update_server_url "https://internal-mirror.example.com/sd/v1"

# Reset to official server
sd config set update_server_url null
```

### Ajustes de Cuarentena (`quarantine.*`)

Ajustes que controlan el almacén de cuarentena cifrado.

| Clave | Tipo | Predeterminado | Descripción |
|-------|------|----------------|-------------|
| `quarantine.auto_quarantine` | `boolean` | `false` | Cuando es `true`, mueve automáticamente los archivos detectados como **Maliciosos** al almacén de cuarentena durante el escaneo. Cuando es `false`, las amenazas se reportan pero los archivos permanecen en su lugar. |
| `quarantine.max_vault_size_mb` | `integer` | `1024` (1 GiB) | Tamaño total máximo del almacén de cuarentena en MiB. Cuando se alcanza este límite, no se pueden poner nuevos archivos en cuarentena hasta que se eliminen entradas más antiguas. |

#### Ejemplos

```bash
# Enable automatic quarantine
sd config set quarantine.auto_quarantine true

# Increase vault size to 5 GiB
sd config set quarantine.max_vault_size_mb 5120

# Disable auto-quarantine (report only)
sd config set quarantine.auto_quarantine false
```

### Configuración Predeterminada Completa

Como referencia, aquí está la configuración predeterminada completa:

```json
{
  "scan": {
    "max_file_size": 104857600,
    "threads": null,
    "timeout_per_file_ms": 30000,
    "scan_archives": true,
    "max_archive_depth": 3,
    "heuristic_threshold": 60,
    "exclude_paths": []
  },
  "monitor": {
    "block_mode": false,
    "channel_capacity": 4096
  },
  "update_server_url": null,
  "quarantine": {
    "auto_quarantine": false,
    "max_vault_size_mb": 1024
  }
}
```

### Reglas de Análisis de Valores

Al usar `sd config set`, los valores se analizan automáticamente en este orden:

1. **Booleano** -- `true` o `false`
2. **Nulo** -- `null`
3. **Entero** -- p. ej. `42`, `104857600`
4. **Flotante** -- p. ej. `3.14`
5. **Array/objeto JSON** -- p. ej. `'["/proc", "*.log"]'`, `'{"key": "value"}'`
6. **Cadena** -- cualquier otra cosa, p. ej. `"https://example.com"`

::: tip
Al establecer arrays u objetos, envuelve el valor entre comillas simples para evitar la expansión del shell:
```bash
sd config set scan.exclude_paths '["*.log", "/proc", "/sys"]'
```
:::

### Comandos Relacionados

| Comando | Descripción |
|---------|-------------|
| `sd config show` | Mostrar la configuración actual |
| `sd config set <key> <value>` | Establecer un valor de configuración |
| `sd config reset` | Restablecer todos los ajustes a los valores predeterminados |
| `sd policy show` | Mostrar la política de remediación |
| `sd policy set <key> <value>` | Establecer un valor de política de remediación |
| `sd policy reset` | Restablecer la política de remediación a los valores predeterminados |

### Próximos Pasos

- Vuelve a la [Descripción General de Configuración](/es/sd/configuration/) para una introducción general
- Aprende cómo los ajustes `scan.*` afectan el [Escaneo de Archivos](/es/sd/scanning/#file-scan)
- Configura el [Monitoreo en Tiempo Real](../realtime/) con los ajustes `monitor.*`
- Configura la [Cuarentena](/es/sd/quarantine/) con cuarentena automática
