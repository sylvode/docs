---
title: Proteccion en tiempo real
---

# Proteccion en tiempo real

---

## Monitoreo de Archivos {#monitor}

El comando `sd monitor` vigila directorios en busca de actividad del sistema de archivos y escanea archivos nuevos o modificados en tiempo real. Esta es la forma principal de detectar malware en el momento en que aterriza en el disco, antes de que tenga la oportunidad de ejecutarse.

### Uso

```bash
sd monitor [OPTIONS] [PATHS...]
```

Si no se especifican rutas, `sd monitor` vigila el directorio de trabajo actual.

### Opciones

| Indicador | Corto | Predeterminado | Descripción |
|-----------|-------|----------------|-------------|
| `--recursive` | `-r` | `true` | Vigilar directorios de forma recursiva |
| `--block` | `-b` | `false` | Bloquear la ejecución de archivos hasta que se complete el escaneo (solo Linux) |
| `--daemon` | `-d` | `false` | Ejecutar en segundo plano como proceso demonio |
| `--pid-file` | | | Escribir PID en el archivo especificado (implica `--daemon`) |
| `--exclude` | `-e` | | Patrones glob para excluir (repetible) |
| `--log-file` | | | Escribir salida del log en archivo en lugar de stderr |
| `--auto-quarantine` | `-q` | `false` | Poner en cuarentena automáticamente las amenazas detectadas |
| `--events` | | todos | Lista de eventos a vigilar separada por comas |
| `--json` | | `false` | Mostrar eventos como líneas JSON |

### Mecanismos por Plataforma

SD usa la API de sistema de archivos más capaz disponible en cada plataforma:

| Plataforma | API | Capacidades |
|------------|-----|-------------|
| **Linux** | fanotify (kernel 5.1+) | Monitoreo a nivel del sistema, control de permisos de ejecución, transferencia de descriptor de archivo |
| **Linux (respaldo)** | inotify | Vigilantes por directorio, sin soporte de bloqueo |
| **macOS** | FSEvents | Monitoreo recursivo de baja latencia, repetición de eventos históricos |
| **Windows** | ReadDirectoryChangesW | Monitoreo asíncrono por directorio con puertos de completación |

::: tip
En Linux, `sd monitor` requiere la capacidad `CAP_SYS_ADMIN` (o root) para usar fanotify. Si no está disponible, automáticamente vuelve a inotify con una advertencia.
:::

### Eventos Monitoreados

Los siguientes eventos del sistema de archivos activan un escaneo:

| Evento | Descripción | Plataformas |
|--------|-------------|-------------|
| `Create` | Se crea un nuevo archivo | Todas |
| `Modify` | Se escriben los contenidos del archivo | Todas |
| `CloseWrite` | Archivo cerrado después de escribir (evita escaneos parciales) | Linux |
| `Delete` | Se elimina un archivo | Todas |
| `Rename` | Se renombra o mueve un archivo | Todas |
| `Open` | Se abre un archivo para lectura | Linux (fanotify) |
| `Execute` | Un archivo está a punto de ejecutarse | Linux (fanotify) |

Filtra qué eventos activan escaneos con `--events`:

```bash
# Only scan on new files and modifications
sd monitor --events Create,CloseWrite /home
```

### Modo de Bloqueo

En Linux con fanotify, `--block` habilita el modo `FAN_OPEN_EXEC_PERM`. En este modo el kernel pausa la ejecución del proceso hasta que SD devuelve un veredicto:

```bash
sudo sd monitor --block /usr/local/bin /tmp
```

::: warning
El modo de bloqueo añade latencia al inicio de cada programa en las rutas monitoreadas. Úsalo solo en directorios de alto riesgo como `/tmp` o carpetas de descarga, no en rutas de todo el sistema como `/usr` o `/lib`.
:::

Cuando se detecta una amenaza en modo de bloqueo:

1. El proceso de apertura/ejecución del archivo es **denegado** por el kernel
2. El evento se registra con veredicto `BLOCKED`
3. Si se establece `--auto-quarantine`, el archivo se mueve al almacén de cuarentena

### Modo Demonio

Usa `--daemon` para separar el monitor de la terminal:

```bash
sd monitor --daemon --pid-file /var/run/sd-monitor.pid /home /tmp /var/www
```

Detén el demonio enviando `SIGTERM`:

```bash
kill $(cat /var/run/sd-monitor.pid)
```

O usa `sd daemon stop` si se ejecuta a través del gestor de demonios. Consulta [Demonio](#daemon) para más detalles.

### Ejemplos

```bash
# Watch home and tmp directories
sd monitor /home /tmp

# Watch with automatic quarantine
sd monitor --auto-quarantine /home/downloads

# Block-mode on Linux for a sensitive directory
sudo sd monitor --block --auto-quarantine /tmp

# Exclude build artifacts and node_modules
sd monitor -e "*.o" -e "node_modules/**" /home/dev/projects

# Run as daemon with JSON logging
sd monitor --daemon --json --log-file /var/log/sd-monitor.json /home

# Monitor with specific events only
sd monitor --events Create,Modify,Rename /var/www
```

### Salida JSON

Cuando se habilita `--json`, cada evento produce una única línea JSON:

```json
{
  "timestamp": "2026-03-21T10:15:32.456Z",
  "event": "CloseWrite",
  "path": "/tmp/payload.exe",
  "verdict": "malicious",
  "threat": "Win.Trojan.Agent-123456",
  "action": "quarantined",
  "scan_ms": 12
}
```

### Próximos Pasos

- [Demonio](#daemon) -- ejecutar el monitoreo como un servicio en segundo plano gestionado
- [Protección contra Ransomware](#ransomware) -- detección especializada del comportamiento de ransomware
- [Gestión de Cuarentena](/es/sd/quarantine/) -- gestionar archivos en cuarentena
- [Respuesta a Amenazas](/es/sd/quarantine/#remediation) -- configurar políticas de respuesta automática

---

## Proceso Demonio {#daemon}

El comando `sd daemon` inicia SD como un proceso en segundo plano de larga duración que combina el monitoreo de archivos en tiempo real con actualizaciones automáticas de firmas. Esta es la forma recomendada de ejecutar SD en servidores y estaciones de trabajo que necesitan protección continua.

### Uso

```bash
sd daemon [SUBCOMMAND] [OPTIONS]
```

#### Subcomandos

| Subcomando | Descripción |
|------------|-------------|
| `start` | Iniciar el demonio (predeterminado si no se da ningún subcomando) |
| `stop` | Detener el demonio en ejecución |
| `restart` | Detener y reiniciar el demonio |
| `status` | Mostrar estado y estadísticas del demonio |

### Opciones (start)

| Indicador | Corto | Predeterminado | Descripción |
|-----------|-------|----------------|-------------|
| `--watch` | `-w` | `/home,/tmp` | Rutas separadas por comas para monitorear |
| `--update-hours` | `-u` | `6` | Intervalo de actualización automática de firmas en horas |
| `--no-update` | | `false` | Deshabilitar actualizaciones automáticas de firmas |
| `--block` | `-b` | `false` | Habilitar modo de bloqueo (fanotify de Linux) |
| `--auto-quarantine` | `-q` | `false` | Poner en cuarentena las amenazas automáticamente |
| `--pid-file` | | `~/.sd/sd.pid` | Ubicación del archivo PID |
| `--log-file` | | `~/.sd/daemon.log` | Ubicación del archivo de log |
| `--log-level` | `-l` | `info` | Verbosidad del log: `trace`, `debug`, `info`, `warn`, `error` |
| `--config` | `-c` | `~/.sd/config.toml` | Ruta al archivo de configuración |

### Qué Gestiona el Demonio

Cuando se inicia, `sd daemon` lanza dos subsistemas:

1. **Monitor de Archivos** -- vigila las rutas configuradas en busca de eventos del sistema de archivos y escanea los archivos nuevos o modificados. Equivalente a ejecutar `sd monitor` con las mismas rutas.
2. **Planificador de Actualizaciones** -- verifica periódicamente y descarga nuevas firmas de amenazas (bases de datos de hashes, reglas YARA, feeds de IOC). Equivalente a ejecutar `sd update` en el intervalo configurado.

### Rutas Monitoreadas Predeterminadas

Cuando no se especifica `--watch`, el demonio monitorea:

| Plataforma | Rutas Predeterminadas |
|------------|----------------------|
| Linux | `/home`, `/tmp` |
| macOS | `/Users`, `/tmp`, `/private/tmp` |
| Windows | `C:\Users`, `C:\Windows\Temp` |

Anula estos valores predeterminados en el archivo de configuración o vía `--watch`:

```bash
sd daemon start --watch /home,/tmp,/var/www,/opt
```

### Verificar el Estado

Usa `sd daemon status` (o el atajo `sd status`) para ver el estado del demonio:

```bash
sd status
```

```
SD Daemon Status
  State:          running (PID 48231)
  Uptime:         3 days, 14 hours, 22 minutes
  Watched paths:  /home, /tmp
  Files scanned:  12,847
  Threats found:  3 (2 quarantined, 1 reported)
  Last update:    2026-03-21 08:00:12 UTC (signatures v2026.0321.1)
  Next update:    2026-03-21 14:00:12 UTC
  Memory usage:   42 MB
```

### Integración con systemd (Linux)

Crea un servicio systemd para el inicio automático:

```ini
[Unit]
Description=SD Antivirus Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=forking
ExecStart=/usr/local/bin/sd daemon start
ExecStop=/usr/local/bin/sd daemon stop
ExecReload=/bin/kill -HUP $MAINPID
PIDFile=/var/lib/sd/sd.pid
Restart=on-failure
RestartSec=10
User=root

# Security hardening
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=/var/lib/sd /home /tmp

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now sd
sudo systemctl status sd
sudo journalctl -u sd -f
```

::: tip
El demonio requiere root para usar el modo de bloqueo fanotify. Para el monitoreo sin bloqueo, puedes ejecutarlo como un usuario sin privilegios con acceso de lectura a las rutas vigiladas.
:::

### Integración con launchd (macOS)

Crea un plist de demonio de lanzamiento en `/Library/LaunchDaemons/com.sylvode.sd.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.sylvode.sd</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/local/bin/sd</string>
        <string>daemon</string>
        <string>start</string>
        <string>--watch</string>
        <string>/Users,/tmp</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/var/log/sd.log</string>
    <key>StandardErrorPath</key>
    <string>/var/log/sd.log</string>
</dict>
</plist>
```

```bash
sudo launchctl load /Library/LaunchDaemons/com.sylvode.sd.plist
sudo launchctl list | grep sylvode
```

### Señales

| Señal | Comportamiento |
|-------|---------------|
| `SIGHUP` | Recargar configuración y reiniciar vigilantes sin reinicio completo |
| `SIGTERM` | Apagado ordenado -- terminar el escaneo actual, vaciar los logs |
| `SIGINT` | Igual que `SIGTERM` |
| `SIGUSR1` | Activar una actualización inmediata de firmas |

```bash
# Force an immediate update
kill -USR1 $(cat ~/.sd/sd.pid)
```

### Ejemplos

```bash
# Start daemon with defaults
sd daemon start

# Start with custom watch paths and 4-hour update cycle
sd daemon start --watch /home,/tmp,/var/www --update-hours 4

# Start with blocking mode and auto-quarantine
sudo sd daemon start --block --auto-quarantine

# Check daemon status
sd status

# Restart the daemon
sd daemon restart

# Stop the daemon
sd daemon stop
```

::: warning
Detener el demonio deshabilita toda la protección en tiempo real. Los eventos del sistema de archivos que ocurran mientras el demonio está detenido no se escanearán retroactivamente.
:::

### Próximos Pasos

- [Monitoreo de Archivos](#monitor) -- configuración detallada del monitoreo
- [Protección contra Ransomware](#ransomware) -- detección conductual de ransomware
- [Actualización de Firmas](/es/sd/signatures/#update) -- actualizaciones manuales de firmas
- [Alertas por Webhook](/es/sd/alerts/#webhook) -- recibe notificaciones cuando se encuentran amenazas

---

## Protección contra Ransomware {#ransomware}

SD incluye un motor `RansomwareDetector` dedicado que identifica el comportamiento de ransomware en tiempo real. A diferencia de la detección basada en firmas que requiere muestras conocidas, el detector de ransomware usa heurísticas conductuales para detectar ransomware de día cero antes de que termine de cifrar tus archivos.

### Cómo Funciona

El detector de ransomware se ejecuta como parte del monitor en tiempo real y analiza los eventos del sistema de archivos en busca de patrones que indican un cifrado activo. Opera en tres ejes de detección:

#### 1. Detección de Cifrado en Lote

El detector rastrea las tasas de modificación de archivos por proceso y por directorio. Cuando un único proceso modifica un número anormalmente alto de archivos en una ventana de tiempo corta, activa una alerta.

| Parámetro | Predeterminado | Descripción |
|-----------|----------------|-------------|
| `batch_threshold` | `20` | Número de modificaciones de archivos para activar la detección |
| `batch_window_secs` | `10` | Ventana de tiempo en segundos para el conteo en lote |
| `min_files_affected` | `5` | Archivos distintos mínimos antes de alertar |

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
```

#### 2. Monitoreo de Cambios de Extensión

El ransomware normalmente renombra los archivos con una nueva extensión después del cifrado. El detector vigila los cambios masivos de extensión, especialmente a extensiones de ransomware conocidas:

```
.encrypted, .enc, .locked, .crypto, .crypt, .crypted,
.ransomware, .ransom, .rans, .pay, .pay2key,
.locky, .zepto, .cerber, .cerber3, .dharma, .wallet,
.onion, .wncry, .wcry, .wannacry, .petya, .notpetya,
.ryuk, .conti, .lockbit, .revil, .sodinokibi,
.maze, .egregor, .darkside, .blackmatter, .hive,
.deadbolt, .akira, .alphv, .blackcat, .royal,
.rhysida, .medusa, .bianlian, .clop, .8base
```

::: warning
El monitoreo de extensiones solo no es suficiente -- el ransomware sofisticado puede usar extensiones aleatorias o de aspecto legítimo. SD combina los cambios de extensión con el análisis de entropía para una detección confiable.
:::

#### 3. Detección de Alta Entropía

Los archivos cifrados tienen una entropía de Shannon casi máxima (cercana a 8,0 para el análisis a nivel de bytes). El detector compara la entropía del archivo antes y después de la modificación:

| Métrica | Umbral | Significado |
|---------|--------|-------------|
| Entropía del archivo | > 7,8 | El contenido del archivo probablemente está cifrado o comprimido |
| Delta de entropía | > 3,0 | El archivo cambió de baja a alta entropía (cifrado) |
| Entropía del encabezado | > 7,5 | Los primeros 4 KB tienen alta entropía (bytes mágicos originales destruidos) |

Cuando la entropía de un archivo sube significativamente después de la modificación, y el archivo era previamente un tipo de documento conocido (PDF, DOCX, imagen), esto es un fuerte indicador de cifrado.

### Puntuación de Detección

Cada eje de detección contribuye a una puntuación compuesta de ransomware:

| Señal | Peso | Descripción |
|-------|------|-------------|
| Modificación de archivos en lote | 40 | Muchos archivos modificados rápidamente por un proceso |
| Cambio de extensión a extensión de ransomware conocida | 30 | Archivo renombrado con extensión de ransomware |
| Cambio de extensión a extensión desconocida | 15 | Archivo renombrado con nueva extensión inusual |
| Alto delta de entropía | 25 | La entropía del archivo aumentó dramáticamente |
| Alta entropía absoluta | 10 | El archivo tiene entropía casi máxima |
| Creación de nota de rescate | 35 | Se detectaron archivos que coinciden con patrones de notas de rescate |
| Eliminación de copias de sombra | 50 | Intento de eliminar las instantáneas de volumen |

Una puntuación compuesta superior a **60** activa un veredicto `MALICIOUS`. Las puntuaciones entre **30-59** producen una alerta `SUSPICIOUS`.

### Detección de Notas de Rescate

El detector vigila la creación de archivos que coinciden con patrones comunes de notas de rescate:

```
README_RESTORE_FILES.txt, HOW_TO_DECRYPT.txt,
DECRYPT_INSTRUCTIONS.html, YOUR_FILES_ARE_ENCRYPTED.txt,
RECOVER_YOUR_FILES.txt, !README!.txt, _readme.txt,
HELP_DECRYPT.html, RANSOM_NOTE.txt, #DECRYPT#.txt
```

::: tip
La detección de notas de rescate está basada en patrones y no requiere que el archivo de nota sea malicioso en sí mismo. La mera creación de un archivo que coincida con estos patrones, combinada con otras señales, contribuye a la puntuación de ransomware.
:::

### Respuesta Automática

Cuando se detecta ransomware, la respuesta depende de la política configurada:

| Acción | Descripción |
|--------|-------------|
| **Alerta** | Registrar el evento y enviar notificaciones (webhook, correo electrónico) |
| **Bloquear** | Denegar la operación del archivo (solo modo de bloqueo fanotify de Linux) |
| **Matar** | Terminar el proceso infractor |
| **Cuarentena** | Mover los archivos afectados al almacén de cuarentena cifrado |
| **Aislar** | Bloquear todo el acceso a la red para la máquina (emergencia) |

Configura la respuesta en `config.toml`:

```toml
[ransomware.response]
on_detection = "kill"           # alert | block | kill | quarantine | isolate
quarantine_affected = true      # quarantine modified files as evidence
notify_webhook = true           # send webhook notification
notify_email = true             # send email alert
snapshot_process_tree = true    # capture process tree for forensics
```

### Configuración

Configuración completa del detector de ransomware:

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
entropy_threshold = 7.8
entropy_delta_threshold = 3.0
score_threshold_malicious = 60
score_threshold_suspicious = 30

# Directories to protect with higher sensitivity
protected_dirs = [
    "~/Documents",
    "~/Pictures",
    "~/Desktop",
    "/var/www",
]

# Processes exempt from monitoring (e.g., backup software)
exempt_processes = [
    "borgbackup",
    "restic",
    "rsync",
]

[ransomware.response]
on_detection = "kill"
quarantine_affected = true
notify_webhook = true
notify_email = false
```

### Ejemplos

```bash
# Start monitoring with ransomware protection
sd monitor --auto-quarantine /home

# The ransomware detector is enabled by default in daemon mode
sd daemon start

# Check ransomware detector status
sd status --verbose
```

### Próximos Pasos

- [Monitoreo de Archivos](#monitor) -- configurar el monitoreo en tiempo real
- [Demonio](#daemon) -- ejecutar como servicio en segundo plano
- [Respuesta a Amenazas](/es/sd/quarantine/#remediation) -- configuración completa de la política de remediación
- [Alertas por Webhook](/es/sd/alerts/#webhook) -- recibir notificaciones instantáneas
