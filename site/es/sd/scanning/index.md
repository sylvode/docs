---
title: Escaneo
---

# Escaneo

---

## Escaneo de Archivos y Directorios {#file-scan}

El comando `sd scan` es la forma principal de verificar archivos y directorios en busca de malware. Ejecuta cada archivo a través del pipeline de detección multicapa -- coincidencia de hash, reglas YARA y análisis heurístico -- y reporta un veredicto para cada archivo.

### Uso Básico

Escanea un único archivo:

```bash
sd scan /path/to/file
```

Escanea un directorio (no recursivo por defecto):

```bash
sd scan /home/user/downloads
```

Escanea un directorio y todos los subdirectorios:

```bash
sd scan /home --recursive
```

### Opciones del Comando

| Opción | Corta | Predeterminado | Descripción |
|--------|-------|----------------|-------------|
| `--recursive` | `-r` | desactivado | Recursar en subdirectorios |
| `--json` | `-j` | desactivado | Mostrar resultados en formato JSON |
| `--threads` | `-t` | núcleos de CPU | Número de hilos de escaneo paralelos |
| `--auto-quarantine` | `-q` | desactivado | Poner en cuarentena automáticamente las amenazas detectadas |
| `--remediate` | | desactivado | Intentar remediación automática (eliminar/cuarentena según política) |
| `--exclude` | `-e` | ninguno | Patrón glob para excluir archivos o directorios |
| `--report` | | ninguno | Escribir informe de escaneo en una ruta de archivo |
| `--max-size-mb` | | 100 | Omitir archivos más grandes que este tamaño en megabytes |
| `--no-yara` | | desactivado | Omitir el escaneo de reglas YARA |
| `--no-heuristics` | | desactivado | Omitir el análisis heurístico |
| `--min-severity` | | `suspicious` | Severidad mínima a reportar (`suspicious` o `malicious`) |

### Flujo de Detección

Cuando `sd scan` procesa un archivo, pasa por el pipeline de detección en orden:

```
File → Magic Number Detection → Determine File Type
  │
  ├─ Layer 1: SHA-256 Hash Lookup (LMDB)
  │   Hit → MALICIOUS (instant, ~1μs per file)
  │
  ├─ Layer 2: YARA-X Rule Scan (38,800+ rules)
  │   Hit → MALICIOUS with rule name
  │
  ├─ Layer 3: Heuristic Analysis (file-type-aware)
  │   Score ≥ 60 → MALICIOUS
  │   Score 30-59 → SUSPICIOUS
  │   Score < 30 → CLEAN
  │
  └─ Result Aggregation → highest severity wins
```

El pipeline aplica un cortocircuito: si se encuentra una coincidencia de hash, el análisis YARA y heurístico se omiten para ese archivo. Esto hace que escanear directorios grandes sea rápido -- la mayoría de los archivos limpios se resuelven en la capa de hash en microsegundos.

### Formatos de Salida

#### Legible por Humanos (predeterminado)

```bash
sd scan /home/user/downloads --recursive
```

```
SD Scan Report
==================
Scanned: 3,421 files (1.2 GB)
Skipped: 14 files (exceeded max size)
Threats: 3 (2 malicious, 1 suspicious)

  [MALICIOUS] /home/user/downloads/invoice.exe
    Layer:   Hash match (SHA-256)
    Source:  MalwareBazaar
    Family:  Emotet
    SHA-256: e3b0c44298fc1c149afbf4c8996fb924...

  [MALICIOUS] /home/user/downloads/patch.scr
    Layer:   YARA rule
    Rule:    win_ransomware_lockbit3
    Source:  ReversingLabs

  [SUSPICIOUS] /home/user/downloads/updater.bin
    Layer:   Heuristic analysis
    Score:   42/100
    Findings:
      - High section entropy: 7.91 (packed)
      - Suspicious API imports: VirtualAllocEx, WriteProcessMemory
      - Non-standard PE timestamp

Duration: 5.8s (589 files/s)
```

#### Salida JSON

```bash
sd scan /path --recursive --json
```

```json
{
  "scan_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "timestamp": "2026-03-21T14:30:00Z",
  "files_scanned": 3421,
  "files_skipped": 14,
  "total_bytes": 1288490188,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
      "md5": "d41d8cd98f00b204e9800998ecf8427e"
    }
  ],
  "duration_ms": 5800,
  "throughput_files_per_sec": 589
}
```

#### Archivo de Informe

Escribe los resultados en un archivo para archivarlos:

```bash
sd scan /srv/web --recursive --report /var/log/sd/scan-report.json
```

### Patrones de Exclusión

Usa `--exclude` para omitir archivos o directorios que coincidan con patrones glob. Se pueden especificar múltiples patrones:

```bash
sd scan /home --recursive \
  --exclude "*.log" \
  --exclude "node_modules/**" \
  --exclude ".git/**" \
  --exclude "/home/user/VMs/**"
```

::: tip Rendimiento
Excluir directorios grandes como `node_modules`, `.git` e imágenes de máquinas virtuales mejora significativamente la velocidad de escaneo.
:::

### Cuarentena Automática

El indicador `--auto-quarantine` mueve las amenazas detectadas al almacén de cuarentena durante el escaneo:

```bash
sd scan /tmp --recursive --auto-quarantine
```

```
[MALICIOUS] /tmp/dropper.exe → Quarantined (QR-20260321-007)
```

Los archivos en cuarentena se cifran con AES-256 y se almacenan en `~/.local/share/sd/quarantine/`. No pueden ejecutarse accidentalmente. Consulta la [documentación de Cuarentena](/es/sd/quarantine/) para más detalles.

### Escenarios de Ejemplo

#### Escaneo en Pipeline CI/CD

Escanea artefactos de compilación antes del despliegue:

```bash
sd scan ./dist --recursive --json --min-severity suspicious
```

Usa el código de salida para automatización: `0` = limpio, `1` = amenazas encontradas, `2` = error de escaneo.

#### Escaneo Diario del Servidor Web

Programa un escaneo nocturno de los directorios accesibles desde la web:

```bash
sd scan /var/www /srv/uploads --recursive \
  --auto-quarantine \
  --report /var/log/sd/daily-$(date +%Y%m%d).json \
  --exclude "*.log"
```

#### Investigación Forense

Escanea una imagen de disco montada en modo de solo lectura:

```bash
sudo mount -o ro /dev/sdb1 /mnt/evidence
sd scan /mnt/evidence --recursive --json --threads 1 --max-size-mb 500
```

::: warning Escaneos Grandes
Al escanear millones de archivos, usa `--threads` para controlar el uso de recursos y `--max-size-mb` para omitir archivos de gran tamaño que puedan ralentizar el escaneo.
:::

#### Verificación Rápida del Directorio de Inicio

Escaneo rápido de las ubicaciones comunes de amenazas:

```bash
sd scan ~/Downloads ~/Desktop /tmp --recursive
```

### Ajuste de Rendimiento

| Archivos | Tiempo Aproximado | Notas |
|---------|-------------------|-------|
| 1.000 | < 1 segundo | La capa de hash resuelve la mayoría de los archivos |
| 10.000 | 2-5 segundos | Las reglas YARA añaden ~0,3 ms por archivo |
| 100.000 | 20-60 segundos | Depende del tamaño y tipo de archivos |
| 1.000.000+ | 5-15 minutos | Usa `--threads` y `--exclude` |

Factores que afectan la velocidad de escaneo:

- **I/O de disco** -- SSD es 5-10x más rápido que HDD para lecturas aleatorias
- **Distribución del tamaño de archivos** -- Muchos archivos pequeños son más rápidos que pocos archivos grandes
- **Capas de detección** -- Los escaneos solo de hash (`--no-yara --no-heuristics`) son los más rápidos
- **Número de hilos** -- Más hilos ayudan en sistemas multinúcleo con almacenamiento rápido

### Próximos Pasos

- [Escaneo de Memoria](#memory-scan) -- Escanear la memoria de procesos en ejecución
- [Detección de Rootkits](#rootkit) -- Verificar amenazas a nivel de kernel
- [Escaneo USB](#usb-scan) -- Escanear medios extraíbles
- [Motor de Detección](/es/sd/detection/) -- Cómo funciona cada capa de detección

---

## Escaneo de Memoria de Procesos {#memory-scan}

El comando `sd scan-memory` escanea la memoria de los procesos en ejecución para detectar malware sin archivos, shellcode inyectado y amenazas en memoria que nunca tocan el disco. Esto es esencial para detectar amenazas avanzadas que evaden el escaneo tradicional basado en archivos.

::: warning Requisitos
- **Se requieren privilegios de root** -- El escaneo de memoria lee `/proc/<pid>/mem`, lo que requiere root o `CAP_SYS_PTRACE`.
- **Solo Linux** -- El escaneo de memoria de procesos actualmente es compatible con Linux. El soporte para macOS está planificado.
:::

### Cómo Funciona

El escaneo de memoria de procesos lee las asignaciones de memoria virtual de un proceso en ejecución y aplica el mismo pipeline de detección usado para el escaneo de archivos:

1. **Enumerar regiones de memoria** -- Analiza `/proc/<pid>/maps` para encontrar segmentos de memoria legibles (heap, pila, asignaciones anónimas, archivos mapeados).
2. **Leer contenido de memoria** -- Lee cada región desde `/proc/<pid>/mem`.
3. **Escaneo de reglas YARA** -- Aplica reglas YARA en memoria optimizadas para detectar patrones de shellcode, DLLs inyectadas y firmas de malware conocidas en memoria.
4. **Análisis de patrones** -- Verifica patrones sospechosos como regiones de memoria RWX, encabezados PE en asignaciones sin respaldo de archivo y cargas útiles de exploits conocidas.

### Uso Básico

Escanea todos los procesos en ejecución:

```bash
sudo sd scan-memory
```

Escanea un proceso específico por PID:

```bash
sudo sd scan-memory --pid 1234
```

Escanea múltiples procesos específicos:

```bash
sudo sd scan-memory --pid 1234 --pid 5678 --pid 9012
```

### Opciones del Comando

| Opción | Corta | Predeterminado | Descripción |
|--------|-------|----------------|-------------|
| `--pid` | `-p` | todos | Escanear solo el ID de proceso especificado (repetible) |
| `--json` | `-j` | desactivado | Mostrar resultados en formato JSON |
| `--exclude-pid` | | ninguno | Excluir PIDs específicos del escaneo |
| `--exclude-user` | | ninguno | Excluir procesos propiedad de un usuario específico |
| `--min-region-size` | | 4096 | Tamaño mínimo de región de memoria a escanear (bytes) |
| `--skip-mapped-files` | | desactivado | Omitir regiones de memoria respaldadas por archivos |

### Ejemplo de Salida

```bash
sudo sd scan-memory
```

```
SD Memory Scan Report
=========================
Processes scanned: 142
Memory regions scanned: 8,451
Total memory scanned: 4.2 GB

  [MALICIOUS] PID 3847 (svchost)
    Region:  0x7f4a00000000-0x7f4a00040000 (anon, RWX)
    Match:   YARA rule: memory_cobalt_strike_beacon
    Details: CobaltStrike Beacon shellcode detected in anonymous RWX mapping

  [SUSPICIOUS] PID 12045 (python3)
    Region:  0x7f8b10000000-0x7f8b10010000 (anon, RWX)
    Match:   Pattern analysis
    Details: Executable code in anonymous RWX region, possible shellcode injection

Duration: 12.4s
```

#### Salida JSON

```bash
sudo sd scan-memory --pid 3847 --json
```

```json
{
  "scan_type": "memory",
  "timestamp": "2026-03-21T15:00:00Z",
  "processes_scanned": 1,
  "regions_scanned": 64,
  "threats": [
    {
      "pid": 3847,
      "process_name": "svchost",
      "region_start": "0x7f4a00000000",
      "region_end": "0x7f4a00040000",
      "region_perms": "rwx",
      "region_type": "anonymous",
      "verdict": "malicious",
      "rule": "memory_cobalt_strike_beacon",
      "description": "CobaltStrike Beacon shellcode detected"
    }
  ]
}
```

### Casos de Uso

#### Respuesta a Incidentes

Durante una investigación activa, escanea todos los procesos para encontrar servicios comprometidos:

```bash
sudo sd scan-memory --json > /evidence/memory-scan-$(date +%s).json
```

#### Detección de Malware Sin Archivos

El malware moderno a menudo se ejecuta completamente en memoria sin escribir en el disco. Las técnicas comunes incluyen:

- **Inyección de procesos** -- El malware inyecta código en procesos legítimos usando `ptrace` o escrituras en `/proc/pid/mem`
- **Carga reflexiva de DLL** -- Una DLL se carga desde memoria sin tocar el sistema de archivos
- **Ejecución de shellcode** -- El shellcode sin procesar se asigna en memoria RWX y se ejecuta directamente

`sd scan-memory` detecta estos patrones buscando:

| Indicador | Descripción |
|-----------|-------------|
| Asignaciones anónimas RWX | Código ejecutable en memoria sin respaldo de archivo |
| Encabezados PE en memoria | Estructuras PE de Windows en memoria de procesos Linux (cargas útiles multiplataforma) |
| Firmas de shellcode conocidas | Patrones de beacon de Metasploit, CobaltStrike, Sliver |
| Stubs de syscall sospechosos | Puntos de entrada de syscall parcheados o interceptados |

#### Verificación de Salud del Servidor

Ejecuta escaneos de memoria periódicos en servidores de producción:

```bash
# Add to cron: scan every 6 hours
0 */6 * * * root /usr/local/bin/sd scan-memory --json --exclude-user nobody >> /var/log/sd/memory-scan.log 2>&1
```

::: tip Impacto en el Rendimiento
El escaneo de memoria lee la memoria de procesos y puede aumentar brevemente la I/O. En servidores de producción, considera escanear durante períodos de poco tráfico o excluir procesos no críticos.
:::

### Limitaciones

- El escaneo de memoria lee una instantánea de la memoria del proceso en el momento del escaneo. Las regiones de memoria que cambian rápidamente pueden dar resultados incompletos.
- El kernel de memoria no se escanea con `scan-memory`. Usa `sd check-rootkit` para la detección de amenazas a nivel de kernel.
- Las cargas útiles en memoria altamente ofuscadas o cifradas pueden evadir las reglas YARA. La capa de análisis de patrones proporciona un mecanismo de detección secundario.

### Próximos Pasos

- [Detección de Rootkits](#rootkit) -- Detectar rootkits en el kernel y en el espacio de usuario
- [Escaneo de Archivos y Directorios](#file-scan) -- Escaneo tradicional basado en archivos
- [Reglas YARA](/es/sd/detection/#yara-rules) -- Comprender el motor de reglas usado para el escaneo de memoria
- [Motor de Detección](/es/sd/detection/) -- Cómo funcionan todas las capas de detección juntas

---

## Detección de Rootkits {#rootkit}

El comando `sd check-rootkit` realiza verificaciones profundas de integridad del sistema para detectar rootkits tanto a nivel del kernel como en el espacio de usuario. Los rootkits son uno de los tipos de malware más peligrosos porque ocultan su presencia de las herramientas estándar del sistema, haciéndolos invisibles para los escáneres de archivos convencionales.

::: warning Requisitos
- **Se requieren privilegios de root** -- La detección de rootkits lee estructuras de datos del kernel e internos del sistema.
- **Solo Linux** -- Esta característica depende de `/proc`, `/sys` e interfaces de kernel específicas de Linux.
:::

### Qué Detecta

SD verifica la presencia de rootkits a través de múltiples vectores:

#### Verificaciones a Nivel del Kernel

| Verificación | Descripción |
|-------------|-------------|
| Módulos del kernel ocultos | Compara los módulos cargados desde `/proc/modules` con las entradas de `sysfs` para encontrar discrepancias |
| Hooks en la tabla de llamadas al sistema | Verifica las entradas de la tabla de syscall contra los símbolos del kernel conocidos |
| Inconsistencias en `/proc` | Detecta procesos ocultos de `/proc` pero visibles a través de otras interfaces |
| Manipulación de símbolos del kernel | Verifica punteros de función modificados en estructuras clave del kernel |
| Tabla de descriptores de interrupción | Verifica las entradas de la IDT para modificaciones inesperadas |

#### Verificaciones en el Espacio de Usuario

| Verificación | Descripción |
|-------------|-------------|
| Procesos ocultos | Compara los resultados de `readdir(/proc)` con la enumeración de PIDs por fuerza bruta |
| Inyección de LD_PRELOAD | Verifica bibliotecas compartidas maliciosas cargadas vía `LD_PRELOAD` o `/etc/ld.so.preload` |
| Reemplazo de binarios | Verifica la integridad de los binarios críticos del sistema (`ls`, `ps`, `netstat`, `ss`, `lsof`) |
| Archivos ocultos | Detecta archivos ocultos interceptando la syscall `getdents` |
| Entradas sospechosas en cron | Escanea los crontabs en busca de comandos ofuscados o codificados |
| Manipulación de servicios systemd | Verifica unidades systemd no autorizadas o modificadas |
| Backdoors SSH | Busca claves SSH no autorizadas, `sshd_config` modificado o binarios `sshd` con backdoor |
| Oyentes de red | Identifica sockets de red ocultos que no muestra `ss`/`netstat` |

### Uso Básico

Ejecuta una verificación completa de rootkits:

```bash
sudo sd check-rootkit
```

Ejemplo de salida:

```
SD Rootkit Check
====================
System: Linux 6.12.48 x86_64
Checks: 14 performed

Kernel Checks:
  [PASS] Kernel module list consistency
  [PASS] System call table integrity
  [PASS] /proc filesystem consistency
  [PASS] Kernel symbol verification
  [PASS] Interrupt descriptor table

Userspace Checks:
  [PASS] Hidden process detection
  [WARN] LD_PRELOAD check
    /etc/ld.so.preload exists with entry: /usr/lib/libfakeroot.so
  [PASS] Critical binary integrity
  [PASS] Hidden file detection
  [PASS] Cron entry audit
  [PASS] Systemd service audit
  [PASS] SSH configuration check
  [PASS] Network listener verification
  [PASS] /dev suspicious entries

Summary: 13 passed, 1 warning, 0 critical
```

### Opciones del Comando

| Opción | Corta | Predeterminado | Descripción |
|--------|-------|----------------|-------------|
| `--json` | `-j` | desactivado | Mostrar resultados en formato JSON |
| `--kernel-only` | | desactivado | Solo ejecutar verificaciones a nivel del kernel |
| `--userspace-only` | | desactivado | Solo ejecutar verificaciones en el espacio de usuario |
| `--baseline` | | ninguno | Ruta a un archivo base para comparación |
| `--save-baseline` | | ninguno | Guardar el estado actual como base |

### Comparación con Línea Base

Para monitoreo continuo, crea una línea base del estado conocido limpio de tu sistema y compárala en futuras verificaciones:

```bash
# Create baseline on a known-clean system
sudo sd check-rootkit --save-baseline /etc/sd/rootkit-baseline.json

# Future checks compare against baseline
sudo sd check-rootkit --baseline /etc/sd/rootkit-baseline.json
```

La línea base registra listas de módulos del kernel, hashes de la tabla de syscall, sumas de verificación de binarios críticos y estados de oyentes de red. Cualquier desviación activa una alerta.

### Salida JSON

```bash
sudo sd check-rootkit --json
```

```json
{
  "timestamp": "2026-03-21T16:00:00Z",
  "system": {
    "kernel": "6.12.48",
    "arch": "x86_64",
    "hostname": "web-server-01"
  },
  "checks": [
    {
      "name": "kernel_modules",
      "category": "kernel",
      "status": "pass",
      "details": "142 modules, all consistent"
    },
    {
      "name": "ld_preload",
      "category": "userspace",
      "status": "warning",
      "details": "/etc/ld.so.preload contains: /usr/lib/libfakeroot.so",
      "recommendation": "Verify this entry is expected. Remove if unauthorized."
    }
  ],
  "summary": {
    "total": 14,
    "passed": 13,
    "warnings": 1,
    "critical": 0
  }
}
```

### Ejemplo: Detectar un Rootkit de Módulo del Kernel

Cuando un rootkit oculta un módulo del kernel, `sd check-rootkit` detecta la inconsistencia:

```
Kernel Checks:
  [CRITICAL] Kernel module list consistency
    Module found in /sys/module/ but missing from /proc/modules:
      - syskit (size: 45056, loaded at: 0xffffffffc0a00000)
    This is a strong indicator of a hidden kernel module rootkit.
    Recommendation: Boot from trusted media and investigate.
```

::: warning Hallazgos Críticos
Un hallazgo `CRITICAL` del verificador de rootkits debe tratarse como un incidente de seguridad grave. No intentes la remediación en un sistema potencialmente comprometido. En su lugar, aísla la máquina e investiga desde medios de confianza.
:::

### Programar Verificaciones Regulares

Agrega verificaciones de rootkits a tu rutina de monitoreo:

```bash
# Cron: check every 4 hours
0 */4 * * * root /usr/local/bin/sd check-rootkit --json >> /var/log/sd/rootkit-check.log 2>&1
```

### Próximos Pasos

- [Escaneo de Memoria](#memory-scan) -- Detectar amenazas en memoria en procesos en ejecución
- [Escaneo de Archivos y Directorios](#file-scan) -- Escaneo tradicional basado en archivos
- [Escaneo USB](#usb-scan) -- Escanear medios extraíbles al conectarse
- [Motor de Detección](/es/sd/detection/) -- Descripción general de todas las capas de detección

---

## Escaneo de Dispositivos USB {#usb-scan}

El comando `sd scan-usb` detecta los dispositivos de almacenamiento USB extraíbles conectados y escanea su contenido en busca de malware. Esto es crítico en entornos donde las unidades USB son un vector común para la entrega de malware, como redes aisladas, estaciones de trabajo compartidas y sistemas de control industrial.

### Cómo Funciona

Cuando se invoca, `sd scan-usb` realiza los siguientes pasos:

1. **Descubrimiento de dispositivos** -- Enumera los dispositivos de bloque vía `/sys/block/` e identifica los dispositivos extraíbles (almacenamiento masivo USB).
2. **Detección de montaje** -- Verifica si el dispositivo ya está montado. Si no, puede montarlo opcionalmente en modo de solo lectura en un directorio temporal.
3. **Escaneo completo** -- Ejecuta el pipeline de detección completo (coincidencia de hash, reglas YARA, análisis heurístico) en todos los archivos del dispositivo.
4. **Informe** -- Produce un informe de escaneo con veredictos por archivo.

::: tip Montaje Automático
Por defecto, `sd scan-usb` escanea los dispositivos que ya están montados. Usa `--auto-mount` para montar automáticamente los dispositivos USB no montados en modo de solo lectura para escanearlos.
:::

### Uso Básico

Escanea todos los dispositivos de almacenamiento USB conectados:

```bash
sd scan-usb
```

Ejemplo de salida:

```
SD USB Scan
===============
Detected USB devices:
  /dev/sdb1 → /media/user/USB_DRIVE (vfat, 16 GB)

Scanning /media/user/USB_DRIVE...
Scanned: 847 files (2.1 GB)
Threats: 1

  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe
    Layer:   YARA rule
    Rule:    win_worm_usb_spreader
    Details: USB worm with autorun.inf exploitation

Duration: 4.2s
```

### Opciones del Comando

| Opción | Corta | Predeterminado | Descripción |
|--------|-------|----------------|-------------|
| `--auto-quarantine` | `-q` | desactivado | Poner en cuarentena automáticamente las amenazas detectadas |
| `--auto-mount` | | desactivado | Montar dispositivos USB no montados en modo de solo lectura |
| `--device` | `-d` | todos | Escanear solo un dispositivo específico (p. ej., `/dev/sdb1`) |
| `--json` | `-j` | desactivado | Mostrar resultados en formato JSON |
| `--eject-after` | | desactivado | Expulsar el dispositivo de forma segura después del escaneo |
| `--max-size-mb` | | 100 | Omitir archivos más grandes que este tamaño |

### Cuarentena Automática

Aisla automáticamente las amenazas encontradas en dispositivos USB:

```bash
sd scan-usb --auto-quarantine
```

```
Scanning /media/user/USB_DRIVE...
  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe → Quarantined (QR-20260321-012)
  [MALICIOUS] /media/user/USB_DRIVE/.hidden/payload.bin → Quarantined (QR-20260321-013)

Threats quarantined: 2
Safe to use: Review remaining files before opening.
```

::: warning Importante
Cuando se usa `--auto-quarantine` con el escaneo USB, los archivos maliciosos se mueven al almacén de cuarentena local en la máquina anfitriona, no se eliminan del dispositivo USB. Los archivos originales en el USB permanecen a menos que también uses `--remediate`.
:::

### Escanear Dispositivos Específicos

Si hay múltiples dispositivos USB conectados, escanea uno específico:

```bash
sd scan-usb --device /dev/sdb1
```

Lista los dispositivos USB detectados sin escanear:

```bash
sd scan-usb --list
```

```
Detected USB storage devices:
  1. /dev/sdb1  Kingston DataTraveler  16 GB  vfat  Mounted: /media/user/USB_DRIVE
  2. /dev/sdc1  SanDisk Ultra          64 GB  exfat Not mounted
```

### Salida JSON

```bash
sd scan-usb --json
```

```json
{
  "scan_type": "usb",
  "timestamp": "2026-03-21T17:00:00Z",
  "devices": [
    {
      "device": "/dev/sdb1",
      "label": "USB_DRIVE",
      "filesystem": "vfat",
      "size_gb": 16,
      "mount_point": "/media/user/USB_DRIVE",
      "files_scanned": 847,
      "threats": [
        {
          "path": "/media/user/USB_DRIVE/autorun.exe",
          "verdict": "malicious",
          "layer": "yara",
          "rule": "win_worm_usb_spreader"
        }
      ]
    }
  ]
}
```

### Amenazas USB Comunes

Los dispositivos USB se usan frecuentemente para entregar los siguientes tipos de malware:

| Tipo de Amenaza | Descripción | Capa de Detección |
|----------------|-------------|------------------|
| Gusanos de ejecución automática | Explotan `autorun.inf` para ejecutarse en Windows | Reglas YARA |
| Droppers USB | Ejecutables disfrazados (p. ej., `document.pdf.exe`) | Heurístico + YARA |
| Cargas útiles BadUSB | Scripts dirigidos a ataques de emulación HID | Análisis de archivos |
| Portadores de ransomware | Cargas útiles cifradas que se activan al copiarse | Hash + YARA |
| Herramientas de exfiltración de datos | Utilidades diseñadas para recopilar y extraer datos | Análisis heurístico |

### Integración con el Monitoreo en Tiempo Real

Puedes combinar el escaneo USB con el demonio `sd monitor` para escanear automáticamente los dispositivos USB cuando se conectan:

```bash
sd monitor --watch-usb /home /tmp
```

Esto inicia el monitor de archivos en tiempo real y agrega capacidad de escaneo automático USB. Cuando se detecta un nuevo dispositivo USB vía udev, se escanea automáticamente.

::: tip Modo Kiosco
Para terminales públicas o estaciones de trabajo compartidas, combina `--watch-usb` con `--auto-quarantine` para neutralizar automáticamente las amenazas de dispositivos USB sin intervención del usuario.
:::

### Próximos Pasos

- [Escaneo de Archivos y Directorios](#file-scan) -- Referencia completa para `sd scan`
- [Escaneo de Memoria](#memory-scan) -- Escanear la memoria de procesos en ejecución
- [Detección de Rootkits](#rootkit) -- Verificar amenazas a nivel de sistema
- [Motor de Detección](/es/sd/detection/) -- Cómo funciona el pipeline multicapa
