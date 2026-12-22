---
title: Gestión de Cuarentena
description: "Gestiona las amenazas en cuarentena con almacén cifrado AES-256-GCM, restaura archivos y revisa las estadísticas de cuarentena."
---
# Gestión de Cuarentena

Cuando SD detecta una amenaza, puede aislar el archivo en un almacén de cuarentena cifrado. Los archivos en cuarentena se cifran con AES-256-GCM, se renombran y se mueven a un directorio seguro donde no pueden ejecutarse accidentalmente. Se preservan todos los metadatos originales para análisis forense.

## Cómo Funciona la Cuarentena

```
Threat detected
  1. Generate random AES-256-GCM key
  2. Encrypt file contents
  3. Store encrypted blob in vault.bin
  4. Save metadata (original path, hash, detection info) as JSON
  5. Delete original file from disk
  6. Log quarantine event
```

El almacén de cuarentena se almacena en `~/.sd/quarantine/`:

```
~/.sd/quarantine/
  vault.bin                    # Encrypted file store (append-only)
  index.json                   # Quarantine index with metadata
  entries/
    a1b2c3d4.json             # Per-entry metadata
    e5f6g7h8.json
```

Cada entrada de cuarentena contiene:

```json
{
  "id": "a1b2c3d4",
  "original_path": "/tmp/payload.exe",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
  "file_size": 245760,
  "detection": {
    "engine": "yara",
    "rule": "Win_Trojan_AgentTesla",
    "severity": "malicious"
  },
  "quarantined_at": "2026-03-21T10:15:32Z",
  "vault_offset": 1048576,
  "vault_length": 245792
}
```

::: tip
El almacén de cuarentena usa cifrado autenticado (AES-256-GCM). Esto previene tanto la ejecución accidental del malware en cuarentena como la manipulación de evidencias.
:::

## Listar Archivos en Cuarentena

```bash
sd quarantine list [OPTIONS]
```

| Indicador | Corto | Predeterminado | Descripción |
|-----------|-------|----------------|-------------|
| `--json` | | `false` | Mostrar como JSON |
| `--sort` | `-s` | `date` | Ordenar por: `date`, `name`, `size`, `severity` |
| `--filter` | `-f` | | Filtrar por severidad: `malicious`, `suspicious` |
| `--limit` | `-n` | todos | Número máximo de entradas a mostrar |

### Ejemplo

```bash
sd quarantine list
```

```
Quarantine Vault (4 entries, 1.2 MB)

ID        Date                 Size     Severity   Detection              Original Path
a1b2c3d4  2026-03-21 10:15:32  240 KB   malicious  Win_Trojan_AgentTesla  /tmp/payload.exe
e5f6g7h8  2026-03-20 14:22:01  512 KB   malicious  Ransom_LockBit3       /home/user/doc.pdf.lockbit
c9d0e1f2  2026-03-19 09:45:18  32 KB    suspicious  Suspicious_Script     /var/www/upload/shell.php
b3a4c5d6  2026-03-18 16:30:55  384 KB   malicious  SHA256_Match          /tmp/dropper.bin
```

## Restaurar Archivos

Restaura un archivo en cuarentena a su ubicación original o a una ruta especificada:

```bash
sd quarantine restore <ID> [OPTIONS]
```

| Indicador | Corto | Predeterminado | Descripción |
|-----------|-------|----------------|-------------|
| `--to` | `-t` | ruta original | Restaurar a una ubicación diferente |
| `--force` | `-f` | `false` | Sobrescribir si el destino existe |

::: warning
Restaurar un archivo en cuarentena coloca un archivo conocido como malicioso o sospechoso de vuelta en el disco. Solo restaura archivos si los has confirmado como falsos positivos o los necesitas para análisis en un entorno aislado.
:::

### Ejemplos

```bash
# Restore to original location
sd quarantine restore a1b2c3d4

# Restore to a specific directory for analysis
sd quarantine restore a1b2c3d4 --to /tmp/analysis/

# Force overwrite if file exists at destination
sd quarantine restore a1b2c3d4 --to /tmp/analysis/ --force
```

## Eliminar Archivos en Cuarentena

Elimina permanentemente las entradas de cuarentena:

```bash
# Delete a single entry
sd quarantine delete <ID>

# Delete all entries
sd quarantine delete-all

# Delete entries older than 30 days
sd quarantine delete --older-than 30d

# Delete all entries with a specific severity
sd quarantine delete --filter malicious
```

Al eliminar, los datos cifrados se sobrescriben con ceros antes de ser eliminados del almacén.

::: warning
La eliminación es permanente. Los datos del archivo cifrado y los metadatos son irrecuperables después de la eliminación. Considera exportar las entradas para archivarlas antes de eliminar.
:::

## Estadísticas de Cuarentena

Ver estadísticas agregadas sobre el almacén de cuarentena:

```bash
sd quarantine stats
```

```
Quarantine Statistics
  Total entries:       47
  Total size:          28.4 MB (encrypted)
  Oldest entry:        2026-02-15
  Newest entry:        2026-03-21

  By severity:
    Malicious:         31 (65.9%)
    Suspicious:        16 (34.1%)

  By detection engine:
    YARA rules:        22 (46.8%)
    Hash match:        15 (31.9%)
    Heuristic:          7 (14.9%)
    Ransomware:         3 (6.4%)

  Top detections:
    Win_Trojan_Agent    8 entries
    Ransom_LockBit3     5 entries
    SHA256_Match        5 entries
    Suspicious_Script   4 entries
```

## Cuarentena Automática

Habilita la cuarentena automática durante escaneos o monitoreo:

```bash
# Scan with auto-quarantine
sd scan /tmp --auto-quarantine

# Monitor with auto-quarantine
sd monitor --auto-quarantine /home /tmp

# Daemon with auto-quarantine
sd daemon start --auto-quarantine
```

O establécelo como política predeterminada:

```toml
[policy]
on_malicious = "quarantine"
on_suspicious = "report"
```

## Exportar Datos de Cuarentena

Exporta metadatos de cuarentena para informes o integración con SIEM:

```bash
# Export all metadata as JSON
sd quarantine list --json > quarantine_report.json

# Export statistics as JSON
sd quarantine stats --json > quarantine_stats.json
```

## Próximos Pasos

- [Respuesta a Amenazas](#remediation) -- configurar políticas de respuesta más allá de la cuarentena
- [Monitoreo de Archivos](/es/sd/realtime/#monitor) -- protección en tiempo real con cuarentena automática
- [Alertas por Webhook](/es/sd/alerts/#webhook) -- recibir notificaciones cuando los archivos se ponen en cuarentena
- [Inteligencia de Amenazas](/es/sd/signatures/) -- descripción general de la base de datos de firmas

---

## Respuesta a Amenazas {#remediation}

El motor de remediación de SD proporciona respuesta automatizada a amenazas más allá de la simple detección. Cuando se identifica una amenaza, el motor puede tomar acciones graduales que van desde el registro hasta el aislamiento completo de red, dependiendo de la política configurada.

### Tipos de Respuesta

| Acción | Descripción | Reversible | Requiere Root |
|--------|-------------|-----------|--------------|
| **Reportar** | Registrar la detección y continuar. No se toman acciones sobre el archivo. | N/D | No |
| **Cuarentena** | Cifrar y mover el archivo al almacén de cuarentena. | Sí | No |
| **Bloquear** | Denegar el acceso/ejecución del archivo vía fanotify (solo tiempo real en Linux). | Sí | Sí |
| **Matar** | Terminar el proceso que creó o está usando el archivo malicioso. | No | Sí |
| **Limpiar** | Eliminar el contenido malicioso del archivo preservando el original (p. ej., eliminación de macros de documentos Office). | Parcial | No |
| **Eliminar** | Eliminar permanentemente el archivo malicioso del disco. | No | No |
| **Aislar** | Bloquear todo el acceso a la red para la máquina usando reglas de firewall. | Sí | Sí |
| **Lista de bloqueo** | Agregar el hash del archivo a la lista de bloqueo local para futuros escaneos. | Sí | No |

### Configuración de Políticas

#### Usando Comandos sd policy

```bash
# Show current policy
sd policy show

# Set policy for malicious detections
sd policy set on_malicious quarantine

# Set policy for suspicious detections
sd policy set on_suspicious report

# Reset to defaults
sd policy reset
```

#### Ejemplo de Salida

```bash
sd policy show
```

```
Threat Response Policy
  on_malicious:    quarantine
  on_suspicious:   report
  blocklist_auto:  true
  notify_webhook:  true
  notify_email:    false
  clean_persistence: true
  network_isolate:   false
```

#### Archivo de Configuración

Establece las políticas en `~/.sd/config.toml`:

```toml
[policy]
on_malicious = "quarantine"     # report | quarantine | block | kill | clean | delete
on_suspicious = "report"        # report | quarantine | block
blocklist_auto = true           # auto-add malicious hashes to local blocklist
clean_persistence = true        # remove persistence mechanisms on malicious detection
network_isolate = false         # enable network isolation for critical threats

[policy.notify]
webhook = true
email = false

[policy.escalation]
# Escalate to stronger action if same threat reappears
enabled = true
max_reappearances = 3
escalate_to = "delete"
```

::: tip
Las políticas `on_malicious` y `on_suspicious` aceptan diferentes conjuntos de acciones. Las acciones destructivas como `kill` y `delete` solo están disponibles para `on_malicious`.
:::

### Limpieza de Persistencia

Cuando `clean_persistence` está habilitado, SD busca y elimina los mecanismos de persistencia que el malware puede haber instalado. Esto se ejecuta automáticamente después de poner en cuarentena o eliminar una amenaza.

#### Puntos de Persistencia en Linux

| Ubicación | Técnica | Acción de Limpieza |
|-----------|---------|-------------------|
| `/etc/cron.d/`, `/var/spool/cron/` | Trabajos cron | Eliminar entradas cron maliciosas |
| `/etc/systemd/system/` | Servicios systemd | Deshabilitar y eliminar unidades maliciosas |
| `~/.config/systemd/user/` | Servicios systemd de usuario | Deshabilitar y eliminar |
| `~/.bashrc`, `~/.profile` | Inyección en RC de shell | Eliminar líneas inyectadas |
| `~/.ssh/authorized_keys` | Claves backdoor SSH | Eliminar claves no autorizadas |
| `/etc/ld.so.preload` | Secuestro LD_PRELOAD | Eliminar entradas de precarga maliciosas |
| `/etc/init.d/` | Scripts init SysV | Eliminar scripts maliciosos |

#### Puntos de Persistencia en macOS

| Ubicación | Técnica | Acción de Limpieza |
|-----------|---------|-------------------|
| `~/Library/LaunchAgents/` | Plists de LaunchAgent | Descargar y eliminar |
| `/Library/LaunchDaemons/` | Plists de LaunchDaemon | Descargar y eliminar |
| `~/Library/Application Support/` | Elementos de inicio de sesión | Eliminar elementos maliciosos |
| `/Library/StartupItems/` | Elementos de inicio | Eliminar |
| `~/.zshrc`, `~/.bash_profile` | Inyección en RC de shell | Eliminar líneas inyectadas |
| Keychain | Abuso de Keychain | Alertar (sin limpieza automática) |

#### Puntos de Persistencia en Windows

| Ubicación | Técnica | Acción de Limpieza |
|-----------|---------|-------------------|
| `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` | Claves de registro Run | Eliminar valores maliciosos |
| `HKLM\SYSTEM\CurrentControlSet\Services` | Servicios maliciosos | Detener, deshabilitar y eliminar |
| Carpeta `Startup` | Accesos directos de inicio | Eliminar accesos directos maliciosos |
| Programador de tareas | Tareas programadas | Eliminar tareas maliciosas |
| Suscripciones WMI | Consumidores de eventos WMI | Eliminar suscripciones maliciosas |

::: warning
La limpieza de persistencia modifica archivos de configuración del sistema y entradas del registro. Revisa el log de limpieza en `~/.sd/remediation.log` después de cada operación para verificar que solo se eliminaron entradas maliciosas.
:::

### Aislamiento de Red

Para amenazas críticas (ransomware activo, exfiltración de datos), SD puede aislar la máquina de la red:

#### Linux (iptables)

```bash
# SD adds these rules automatically when isolating
iptables -I OUTPUT -j DROP
iptables -I INPUT -j DROP
iptables -I OUTPUT -d 127.0.0.1 -j ACCEPT
iptables -I INPUT -s 127.0.0.1 -j ACCEPT
```

#### macOS (pf)

```bash
# SD configures pf rules
echo "block all" | pfctl -f -
echo "pass on lo0" | pfctl -f -
pfctl -e
```

Levantar el aislamiento:

```bash
sd isolate lift
```

::: warning
El aislamiento de red bloquea TODO el tráfico de red incluyendo SSH. Asegúrate de tener acceso físico o de consola fuera de banda antes de habilitar el aislamiento automático de red.
:::

### Log de Remediación

Todas las acciones de remediación se registran en `~/.sd/remediation.log`:

```json
{
  "timestamp": "2026-03-21T10:15:32Z",
  "threat_id": "a1b2c3d4",
  "file": "/tmp/payload.exe",
  "detection": "Win_Trojan_AgentTesla",
  "severity": "malicious",
  "actions_taken": [
    {"action": "quarantine", "status": "success"},
    {"action": "blocklist", "status": "success"},
    {"action": "clean_persistence", "status": "success", "items_removed": 2}
  ]
}
```

### Ejemplos

```bash
# Set aggressive policy for servers
sd policy set on_malicious kill
sd policy set on_suspicious quarantine

# Set conservative policy for workstations
sd policy set on_malicious quarantine
sd policy set on_suspicious report

# Scan with explicit remediation
sd scan /tmp --on-malicious delete --on-suspicious quarantine

# Check and lift network isolation
sd isolate status
sd isolate lift

# View remediation history
sd remediation log --last 50
sd remediation log --json > remediation_export.json
```

### Próximos Pasos

- [Gestión de Cuarentena](/es/sd/quarantine/) -- gestionar archivos en cuarentena
- [Protección contra Ransomware](/es/sd/realtime/#ransomware) -- respuesta especializada a ransomware
- [Alertas por Webhook](/es/sd/alerts/#webhook) -- notificar sobre acciones de remediación
- [Alertas por Correo Electrónico](/es/sd/alerts/#email) -- notificaciones por correo electrónico para amenazas
