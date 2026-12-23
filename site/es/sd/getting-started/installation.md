---
title: Instalación
description: Instalar SD en Linux, macOS o Windows WSL2 usando el script de instalación, Cargo, compilando desde el código fuente o Docker.
---
# Instalación

SD admite cuatro métodos de instalación. Elige el que mejor se adapte a tu flujo de trabajo.

::: tip Recomendado
El **script de instalación** es la forma más rápida de comenzar. Detecta tu plataforma, descarga el binario correcto y lo coloca en tu PATH.
:::

## Requisitos Previos

| Requisito | Mínimo | Notas |
|-----------|--------|-------|
| Sistema Operativo | Linux (x86_64, aarch64), macOS (12+), Windows (WSL2) | Windows nativo no es compatible |
| Espacio en Disco | 200 MB | ~50 MB binario + ~150 MB base de datos de firmas |
| RAM | 512 MB | 2 GB+ recomendado para escaneos de directorios grandes |
| Rust (solo compilación desde fuente) | 1.98 | No necesario para instalación por script o Docker |
| Git (solo compilación desde fuente) | 2.30+ | Para clonar el repositorio |
| Docker (solo Docker) | 20.10+ | O Podman 3.0+ |

## Método 1: Script de Instalación (Recomendado)

El script de instalación descarga el último binario de la versión para tu plataforma y lo coloca en `/usr/local/bin`.

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

Para instalar una versión específica:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash -s -- --version v0.3.0
```

El script admite las siguientes variables de entorno:

| Variable | Predeterminado | Descripción |
|----------|----------------|-------------|
| `INSTALL_DIR` | `/usr/local/bin` | Directorio de instalación personalizado |
| `VERSION` | `latest` | Versión de lanzamiento específica |
| `ARCH` | auto-detectado | Anular arquitectura (`x86_64`, `aarch64`) |

## Método 2: Cargo Install

Si tienes Rust instalado, puedes instalar directamente desde crates.io:

```bash
# Homebrew (macOS/Linux)
brew install sylvode/tap/sd

# Scoop (Windows)
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd

# Or build from source (do not use crates.io `sd`)
git clone https://github.com/sylvode/sd.git && cd sd && cargo build --release
```

Esto compila desde el código fuente y coloca el binario `sd` en `~/.cargo/bin/`.

::: warning Dependencias de Compilación
Cargo install compila dependencias nativas. En Debian/Ubuntu puede ser necesario:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
En macOS, se requieren las Herramientas de Línea de Comandos de Xcode:
```bash
xcode-select --install
```
:::

## Método 3: Compilar desde el Código Fuente

Clona el repositorio y compila en modo release:

```bash
git clone https://github.com/sylvode/sd.git
cd sd
cargo build --release
```

El binario se encuentra en `target/release/sd`. Cópialo a tu PATH:

```bash
sudo cp target/release/sd /usr/local/bin/sd
```

### Opciones de Compilación

| Indicador de Característica | Predeterminado | Descripción |
|----------------------------|----------------|-------------|
| *(default)* | enabled | YARA-X, hash/heuristic scan, `sd tui` terminal UI |
| `ebpf` | optional (Linux) | eBPF kernel runtime monitoring (`--features ebpf`) |

Para compilar con soporte de inferencia ML:

```bash
cargo build --release --features ebpf
# Note: ONNX ML is a library feature in prx-sd-heuristic (`onnx`), not a CLI flag.
```

Para compilar la GUI de escritorio:

```bash
# Terminal UI is built into the default `sd` binary:
sd tui
```

## Método 4: Docker

Descarga la imagen oficial de Docker:

```bash
docker pull ghcr.io/sylvode/sd:latest
```

Ejecuta un escaneo montando un directorio objetivo:

```bash
docker run --rm -v /path/to/scan:/scan ghcr.io/sylvode/sd:latest scan /scan --recursive
```

Para monitoreo en tiempo real, ejecuta como demonio:

```bash
docker run -d \
  --name sd \
  --restart unless-stopped \
  -v /home:/watch/home:ro \
  -v /tmp:/watch/tmp:ro \
  ghcr.io/sylvode/sd:latest \
  monitor /watch/home /watch/tmp
```

::: tip Docker Compose
En el directorio raíz del repositorio se encuentra un `docker-compose.yml` para despliegues en producción con actualizaciones automáticas de firmas.
:::

## Notas de Plataforma

### Linux

SD funciona en cualquier distribución Linux moderna. Para monitoreo en tiempo real se usa el subsistema `inotify`. Es posible que necesites aumentar el límite de vigilancia para árboles de directorios grandes:

```bash
echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

La detección de rootkits y el escaneo de memoria requieren privilegios de root.

### macOS

SD usa FSEvents para monitoreo en tiempo real en macOS. Tanto Apple Silicon (aarch64) como Intel (x86_64) son compatibles. El script de instalación detecta automáticamente tu arquitectura.

::: warning Gatekeeper de macOS
Si macOS bloquea el binario, elimina el atributo de cuarentena:
```bash
xattr -d com.apple.quarantine /usr/local/bin/sd
```
:::

### Windows (WSL2)

SD se ejecuta dentro de WSL2 usando el binario Linux. Instala primero WSL2 con una distribución Linux y luego sigue los pasos de instalación para Linux. El soporte nativo de Windows está planificado para una versión futura.

## Verificar la Instalación

Después de la instalación, verifica que `sd` funcione:

```bash
sd --version
```

Salida esperada:

```
sd 0.3.0
```

Comprueba el estado completo del sistema incluyendo la base de datos de firmas:

```bash
sd info
```

Esto muestra la versión instalada, recuentos de firmas, recuentos de reglas YARA y rutas de la base de datos.

## Desinstalación

### Script / Cargo Install

```bash
# Eliminar el binario
sudo rm /usr/local/bin/sd
# O si se instaló mediante Cargo
rm -f ~/.local/bin/sd

# Eliminar base de datos de firmas y configuración
rm -rf ~/.config/sd
rm -rf ~/.local/share/sd
```

### Docker

```bash
docker stop sd && docker rm sd
docker rmi ghcr.io/sylvode/sd:latest
```

## Próximos Pasos

- [Inicio Rápido](#quickstart) -- Empieza a escanear en 5 minutos
- [Escaneo de Archivos y Directorios](/es/sd/scanning/#file-scan) -- Referencia completa del comando `sd scan`
- [Descripción General del Motor de Detección](/es/sd/detection/) -- Comprende el pipeline multicapa

---

## Inicio Rápido {#quickstart}

Esta guía te lleva de cero a tu primer escaneo de malware en menos de 5 minutos. Al final, tendrás SD instalado, las firmas actualizadas y el monitoreo en tiempo real funcionando.

::: tip Requisitos Previos
Necesitas un sistema Linux o macOS con `curl` instalado. Consulta la [Guía de Instalación](/es/sd/getting-started/installation) para otros métodos y detalles de plataforma.
:::

### Paso 1: Instalar SD

Descarga e instala la última versión con el script de instalación:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

Verifica la instalación:

```bash
sd --version
```

Deberías ver una salida como:

```
sd 0.3.0
```

### Paso 2: Actualizar la Base de Datos de Firmas

SD incluye una lista de bloqueo integrada, pero necesitas descargar la última inteligencia de amenazas para protección completa. El comando `update` obtiene firmas de hash y reglas YARA de todas las fuentes configuradas:

```bash
sd update
```

Salida esperada:

```
[INFO] Updating hash signatures...
[INFO]   MalwareBazaar: 12,847 hashes (last 48h)
[INFO]   URLhaus: 8,234 hashes
[INFO]   Feodo Tracker: 1,456 hashes
[INFO]   ThreatFox: 5,891 hashes
[INFO] Updating YARA rules...
[INFO]   Built-in rules: 64
[INFO]   Yara-Rules/rules: 12,400
[INFO]   Neo23x0/signature-base: 8,200
[INFO]   ReversingLabs: 9,500
[INFO]   ESET IOC: 3,800
[INFO]   InQuest: 4,836
[INFO] Signature database updated successfully.
[INFO] Total: 28,428 hashes, 38,800 YARA rules
```

::: tip Actualización Completa
Para incluir la base de datos completa de VirusShare (más de 20M de hashes MD5), ejecuta:
```bash
sd update --full
```
Esto tarda más pero proporciona la máxima cobertura de hashes.
:::

### Paso 3: Escanear un Archivo o Directorio

Escanea un único archivo sospechoso:

```bash
sd scan /path/to/suspicious_file
```

Escanea un directorio completo de forma recursiva:

```bash
sd scan /home --recursive
```

Ejemplo de salida para un directorio limpio:

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 0
Status:  CLEAN

Duration: 2.3s
```

Ejemplo de salida cuando se encuentran amenazas:

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 2

  [MALICIOUS] /home/user/downloads/invoice.exe
    Match: SHA-256 hash (MalwareBazaar)
    Family: Emotet
    Action: None (use --auto-quarantine to isolate)

  [SUSPICIOUS] /home/user/downloads/tool.bin
    Match: Heuristic analysis
    Score: 45/100
    Findings: High entropy (7.8), UPX packed
    Action: None

Duration: 3.1s
```

### Paso 4: Revisar Resultados y Tomar Acción

Para un informe JSON detallado adecuado para automatización o ingesta de logs:

```bash
sd scan /home --recursive --json
```

```json
{
  "scan_id": "a1b2c3d4",
  "timestamp": "2026-03-21T10:00:00Z",
  "files_scanned": 1847,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "detection_layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924..."
    }
  ],
  "duration_ms": 3100
}
```

Para poner en cuarentena automáticamente las amenazas detectadas durante un escaneo:

```bash
sd scan /home --recursive --auto-quarantine
```

Los archivos en cuarentena se mueven a un directorio seguro y cifrado. Puedes listarlos y restaurarlos:

```bash
# List quarantined files
sd quarantine list

# Restore a file by its quarantine ID
sd quarantine restore QR-20260321-001
```

::: warning Cuarentena
Los archivos en cuarentena están cifrados y no pueden ejecutarse accidentalmente. Usa `sd quarantine restore` solo si estás seguro de que el archivo es un falso positivo.
:::

### Paso 5: Habilitar el Monitoreo en Tiempo Real

Inicia el monitor en tiempo real para vigilar directorios en busca de archivos nuevos o modificados:

```bash
sd monitor /home /tmp /var/www
```

El monitor se ejecuta en primer plano y escanea los archivos a medida que se crean o cambian:

```
[INFO] Monitoring 3 directories...
[INFO] Press Ctrl+C to stop.
[2026-03-21 10:05:32] SCAN /home/user/downloads/update.bin → CLEAN
[2026-03-21 10:07:15] SCAN /tmp/payload.sh → [MALICIOUS] YARA: linux_backdoor_reverse_shell
```

Para ejecutar el monitor como un servicio en segundo plano:

```bash
# Install and start the systemd service
sd service install
sd service start

# Check service status
sd service status
```

### Lo Que Tienes Ahora

Después de completar estos pasos, tu sistema tiene:

| Componente | Estado |
|------------|--------|
| Binario `sd` | Instalado en PATH |
| Base de datos de hashes | Más de 28.000 hashes SHA-256/MD5 en LMDB |
| Reglas YARA | Más de 38.800 reglas de 8 fuentes |
| Monitor en tiempo real | Vigilando los directorios especificados |

### Próximos Pasos

- [Escaneo de Archivos y Directorios](/es/sd/scanning/#file-scan) -- Explora todas las opciones de `sd scan` incluyendo hilos, exclusiones y límites de tamaño
- [Escaneo de Memoria](/es/sd/scanning/#memory-scan) -- Escanea la memoria de procesos en ejecución en busca de amenazas en memoria
- [Detección de Rootkits](/es/sd/scanning/#rootkit) -- Verifica si hay rootkits en el kernel y en el espacio de usuario
- [Motor de Detección](/es/sd/detection/) -- Comprende cómo funciona el pipeline multicapa
- [Reglas YARA](/es/sd/detection/#yara-rules) -- Aprende sobre fuentes de reglas y reglas personalizadas
