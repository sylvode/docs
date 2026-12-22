---
title: Alertas y programacion
---

# Alertas y programacion

---

## Alertas por Webhook {#webhook}

SD puede enviar notificaciones en tiempo real a endpoints de webhook cuando se detectan amenazas, los archivos se ponen en cuarentena o los escaneos se completan. Los webhooks se integran con Slack, Discord, Microsoft Teams, PagerDuty o cualquier endpoint HTTP personalizado.

### Uso

```bash
sd webhook <SUBCOMMAND> [OPTIONS]
```

#### Subcomandos

| Subcomando | Descripción |
|------------|-------------|
| `add` | Registrar un nuevo endpoint de webhook |
| `remove` | Eliminar un webhook registrado |
| `list` | Listar todos los webhooks registrados |
| `test` | Enviar una notificación de prueba a un webhook |

### Agregar Webhooks

```bash
sd webhook add [OPTIONS] <URL>
```

| Indicador | Corto | Predeterminado | Descripción |
|-----------|-------|----------------|-------------|
| `--format` | `-f` | `generic` | Formato de carga útil: `slack`, `discord`, `teams`, `generic` |
| `--name` | `-n` | automático | Nombre legible para este webhook |
| `--events` | `-e` | todos | Eventos separados por comas para notificar |
| `--secret` | `-s` | | Secreto de firma HMAC-SHA256 para verificación de carga útil |
| `--min-severity` | | `suspicious` | Severidad mínima para activar: `suspicious`, `malicious` |

#### Eventos Admitidos

| Evento | Descripción |
|--------|-------------|
| `threat_detected` | Se encontró un archivo malicioso o sospechoso |
| `file_quarantined` | Un archivo fue movido a cuarentena |
| `scan_completed` | Un trabajo de escaneo finalizó |
| `update_completed` | Actualización de firmas completada |
| `ransomware_alert` | Se detectó comportamiento de ransomware |
| `daemon_status` | El demonio inició, se detuvo o encontró un error |

#### Ejemplos

```bash
# Add a Slack webhook
sd webhook add --format slack --name "security-alerts" \
  "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"

# Add a Discord webhook
sd webhook add --format discord --name "av-alerts" \
  "https://discord.com/api/webhooks/1234567890/abcdefg"

# Add a generic webhook with HMAC signing
sd webhook add --format generic --secret "my-signing-secret" \
  --name "siem-ingest" "https://siem.example.com/api/v1/alerts"

# Add a webhook for malicious-only alerts
sd webhook add --format slack --min-severity malicious \
  --events threat_detected,ransomware_alert \
  "https://hooks.slack.com/services/T00000/B00000/CRITICAL"
```

### Listar Webhooks

```bash
sd webhook list
```

```
Registered Webhooks (3)

Name              Format    Events              Min Severity  URL
security-alerts   slack     all                 suspicious    https://hooks.slack.com/...XXXX
av-alerts         discord   all                 suspicious    https://discord.com/...defg
siem-ingest       generic   all                 suspicious    https://siem.example.com/...
```

### Eliminar Webhooks

```bash
# Remove by name
sd webhook remove security-alerts

# Remove by URL
sd webhook remove "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
```

### Probar Webhooks

Envía una notificación de prueba para verificar la conectividad:

```bash
# Test a specific webhook
sd webhook test security-alerts

# Test all webhooks
sd webhook test --all
```

La prueba envía una carga útil de detección de amenaza de muestra para que puedas verificar el formato y la entrega.

### Formatos de Carga Útil

#### Formato Genérico

El formato `generic` predeterminado envía una carga útil JSON vía HTTP POST:

```json
{
  "event": "threat_detected",
  "timestamp": "2026-03-21T10:15:32Z",
  "hostname": "web-server-01",
  "threat": {
    "file": "/tmp/payload.exe",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
    "size": 245760,
    "severity": "malicious",
    "detection": {
      "engine": "yara",
      "rule": "Win_Trojan_AgentTesla",
      "source": "neo23x0/signature-base"
    }
  },
  "action_taken": "quarantined",
  "quarantine_id": "a1b2c3d4"
}
```

Encabezados incluidos con las cargas útiles genéricas:

```
Content-Type: application/json
User-Agent: SD/1.0
X-SD-Event: threat_detected
X-SD-Signature: sha256=<HMAC signature>  (if secret configured)
```

#### Formato Slack

Los webhooks de Slack reciben un mensaje formateado con severidad codificada por color:

```json
{
  "attachments": [{
    "color": "#ff0000",
    "title": "Threat Detected: Win_Trojan_AgentTesla",
    "fields": [
      {"title": "File", "value": "/tmp/payload.exe", "short": false},
      {"title": "Severity", "value": "MALICIOUS", "short": true},
      {"title": "Action", "value": "Quarantined", "short": true},
      {"title": "Host", "value": "web-server-01", "short": true},
      {"title": "SHA-256", "value": "`e3b0c44298fc...`", "short": false}
    ],
    "ts": 1742554532
  }]
}
```

#### Formato Discord

Los webhooks de Discord usan el formato de embeds:

```json
{
  "embeds": [{
    "title": "Threat Detected",
    "description": "**Win_Trojan_AgentTesla** found in `/tmp/payload.exe`",
    "color": 16711680,
    "fields": [
      {"name": "Severity", "value": "MALICIOUS", "inline": true},
      {"name": "Action", "value": "Quarantined", "inline": true},
      {"name": "Host", "value": "web-server-01", "inline": true}
    ],
    "timestamp": "2026-03-21T10:15:32Z"
  }]
}
```

### Archivo de Configuración

Los webhooks también pueden configurarse en `~/.sd/config.toml`:

```toml
[[webhook]]
name = "security-alerts"
url = "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
format = "slack"
events = ["threat_detected", "ransomware_alert", "file_quarantined"]
min_severity = "suspicious"

[[webhook]]
name = "siem-ingest"
url = "https://siem.example.com/api/v1/alerts"
format = "generic"
secret = "my-hmac-secret"
events = ["threat_detected"]
min_severity = "malicious"
```

::: tip
Los secretos de webhook se almacenan cifrados en el archivo de configuración. Usa `sd webhook add --secret` para establecerlos de forma segura en lugar de editar el archivo de configuración directamente.
:::

### Comportamiento de Reintentos

Las entregas de webhook fallidas se reintentan con retroceso exponencial:

| Intento | Retraso |
|---------|---------|
| 1er reintento | 5 segundos |
| 2do reintento | 30 segundos |
| 3er reintento | 5 minutos |
| 4to reintento | 30 minutos |
| (abandonar) | Evento registrado como no entregable |

### Próximos Pasos

- [Alertas por Correo Electrónico](#email) -- configuración de notificaciones por correo electrónico
- [Escaneos Programados](#schedule) -- configurar trabajos de escaneo recurrentes
- [Respuesta a Amenazas](/es/sd/quarantine/#remediation) -- configurar remediación automatizada
- [Demonio](/es/sd/realtime/#daemon) -- monitoreo en segundo plano con alertas

---

## Alertas por Correo Electrónico {#email}

SD puede enviar notificaciones por correo electrónico cuando se detectan amenazas, los escaneos se completan o ocurren eventos críticos. Las alertas por correo electrónico complementan los webhooks para entornos donde el correo electrónico es el canal de comunicación principal o para contactar al personal de guardia.

### Uso

```bash
sd email-alert <SUBCOMMAND> [OPTIONS]
```

#### Subcomandos

| Subcomando | Descripción |
|------------|-------------|
| `configure` | Configurar el servidor SMTP y los ajustes de destinatarios |
| `test` | Enviar un correo electrónico de prueba para verificar la configuración |
| `send` | Enviar manualmente un correo electrónico de alerta |
| `status` | Mostrar el estado actual de la configuración de correo electrónico |

### Configurar el Correo Electrónico

#### Configuración Interactiva

```bash
sd email-alert configure
```

El asistente interactivo solicita:

```
SMTP Server: smtp.gmail.com
SMTP Port [587]: 587
Use TLS [yes]: yes
Username: alerts@example.com
Password: ********
From Address [alerts@example.com]: sd@example.com
From Name [SD]: SD Scanner
Recipients (comma-separated): security@example.com, oncall@example.com
Min Severity [suspicious]: malicious
```

#### Configuración por Línea de Comandos

```bash
sd email-alert configure \
  --smtp-server smtp.gmail.com \
  --smtp-port 587 \
  --tls true \
  --username alerts@example.com \
  --password "app-password-here" \
  --from "sd@example.com" \
  --from-name "SD Scanner" \
  --to "security@example.com,oncall@example.com" \
  --min-severity malicious
```

#### Archivo de Configuración

Los ajustes de correo electrónico se almacenan en `~/.sd/config.toml`:

```toml
[email]
enabled = true
min_severity = "malicious"    # suspicious | malicious
events = ["threat_detected", "ransomware_alert", "scan_completed"]

[email.smtp]
server = "smtp.gmail.com"
port = 587
tls = true
username = "alerts@example.com"
# Password stored encrypted - use 'sd email-alert configure' to set

[email.message]
from_address = "sd@example.com"
from_name = "SD Scanner"
recipients = ["security@example.com", "oncall@example.com"]
subject_prefix = "[SD]"
```

::: tip
Para Gmail, usa una Contraseña de Aplicación en lugar de la contraseña de tu cuenta. Ve a Cuenta de Google > Seguridad > Verificación en 2 pasos > Contraseñas de aplicaciones para generar una.
:::

### Probar el Correo Electrónico

Envía un correo electrónico de prueba para verificar tu configuración:

```bash
sd email-alert test
```

```
Sending test email to security@example.com, oncall@example.com...
  SMTP connection:  OK (smtp.gmail.com:587, TLS)
  Authentication:   OK
  Delivery:         OK (Message-ID: <sd-test-a1b2c3@example.com>)

Test email sent successfully.
```

### Enviar Alertas Manuales

Activa un correo electrónico de alerta manualmente (útil para probar integraciones o reenviar hallazgos):

```bash
# Send alert about a specific file
sd email-alert send --file /tmp/suspicious_file --severity malicious \
  --message "Found during incident response investigation"

# Send a scan summary
sd email-alert send --scan-report /tmp/scan-results.json
```

### Contenido del Correo Electrónico

#### Correo de Detección de Amenaza

```
Subject: [SD] MALICIOUS: Win_Trojan_AgentTesla detected on web-server-01

SD Threat Detection Alert
==============================

Host:       web-server-01
Timestamp:  2026-03-21 10:15:32 UTC
Severity:   MALICIOUS

File:       /tmp/payload.exe
SHA-256:    e3b0c44298fc1c149afbf4c8996fb924...
Size:       240 KB
Type:       PE32 executable (GUI) Intel 80386, for MS Windows

Detection:  Win_Trojan_AgentTesla
Engine:     YARA (neo23x0/signature-base)

Action Taken: Quarantined (ID: a1b2c3d4)

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

#### Correo de Resumen de Escaneo

```
Subject: [SD] Scan Complete: 3 threats found in /home

SD Scan Report
===================

Host:           web-server-01
Scan Path:      /home
Started:        2026-03-21 10:00:00 UTC
Completed:      2026-03-21 10:12:45 UTC
Duration:       12 minutes 45 seconds

Files Scanned:  45,231
Threats Found:  3

Detections:
  1. /home/user/downloads/crack.exe
     Severity: MALICIOUS | Detection: Win_Trojan_Agent
     Action: Quarantined

  2. /home/user/.cache/tmp/loader.sh
     Severity: MALICIOUS | Detection: Linux_Backdoor_Generic
     Action: Quarantined

  3. /home/user/scripts/util.py
     Severity: SUSPICIOUS | Detection: Heuristic_HighEntropy
     Action: Reported

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

### Eventos Admitidos

| Evento | Incluido por Defecto | Descripción |
|--------|---------------------|-------------|
| `threat_detected` | Sí | Se encontró un archivo malicioso o sospechoso |
| `ransomware_alert` | Sí | Se detectó comportamiento de ransomware |
| `scan_completed` | No | Trabajo de escaneo finalizado (solo si se encontraron amenazas) |
| `update_completed` | No | Actualización de firmas completada |
| `update_failed` | Sí | Actualización de firmas fallida |
| `daemon_error` | Sí | El demonio encontró un error crítico |

Configura qué eventos activan correos electrónicos:

```toml
[email]
events = ["threat_detected", "ransomware_alert", "daemon_error"]
```

### Limitación de Velocidad

Para prevenir inundaciones de correo electrónico durante brotes grandes:

```toml
[email.rate_limit]
max_per_hour = 10            # Maximum emails per hour
digest_mode = true           # Batch multiple alerts into a single email
digest_interval_mins = 15    # Digest batch window
```

Cuando `digest_mode` está habilitado, las alertas dentro de la ventana de resumen se combinan en un único correo electrónico de resumen en lugar de enviar notificaciones individuales.

### Verificar el Estado

```bash
sd email-alert status
```

```
Email Alert Status
  Enabled:      true
  SMTP Server:  smtp.gmail.com:587 (TLS)
  From:         sd@example.com
  Recipients:   security@example.com, oncall@example.com
  Min Severity: malicious
  Events:       threat_detected, ransomware_alert, daemon_error
  Last Sent:    2026-03-21 10:15:32 UTC
  Emails Today: 2
```

### Próximos Pasos

- [Alertas por Webhook](#webhook) -- notificaciones webhook en tiempo real
- [Escaneos Programados](#schedule) -- automatizar escaneos recurrentes
- [Respuesta a Amenazas](/es/sd/quarantine/#remediation) -- políticas de remediación automatizadas
- [Demonio](/es/sd/realtime/#daemon) -- protección en segundo plano con alertas

---

## Escaneos Programados {#schedule}

El comando `sd schedule` gestiona trabajos de escaneo recurrentes que se ejecutan a intervalos definidos. Los escaneos programados complementan el monitoreo en tiempo real al realizar escaneos completos periódicos de directorios especificados, detectando amenazas que pudieron haberse pasado por alto o introducido mientras el monitoreo estaba inactivo.

### Uso

```bash
sd schedule <SUBCOMMAND> [OPTIONS]
```

#### Subcomandos

| Subcomando | Descripción |
|------------|-------------|
| `add` | Crear un nuevo trabajo de escaneo programado |
| `remove` | Eliminar un trabajo de escaneo programado |
| `list` | Listar todos los trabajos de escaneo programados |
| `status` | Mostrar el estado de los trabajos programados, incluida la última y próxima ejecución |
| `run` | Activar manualmente un trabajo programado de inmediato |

### Agregar un Escaneo Programado

```bash
sd schedule add <PATH> [OPTIONS]
```

| Indicador | Corto | Predeterminado | Descripción |
|-----------|-------|----------------|-------------|
| `--frequency` | `-f` | `daily` | Frecuencia de escaneo: `hourly`, `4h`, `12h`, `daily`, `weekly` |
| `--name` | `-n` | generado automáticamente | Nombre legible para este trabajo |
| `--recursive` | `-r` | `true` | Escanear directorios recursivamente |
| `--auto-quarantine` | `-q` | `false` | Poner en cuarentena las amenazas detectadas |
| `--exclude` | `-e` | | Patrones glob para excluir (repetible) |
| `--notify` | | `true` | Enviar alertas al detectar amenazas |
| `--time` | `-t` | aleatorio | Hora de inicio preferida (HH:MM, formato de 24 horas) |
| `--day` | `-d` | `monday` | Día de la semana para escaneos semanales |

#### Opciones de Frecuencia

| Frecuencia | Intervalo | Caso de Uso |
|------------|-----------|-------------|
| `hourly` | Cada 60 minutos | Directorios de alto riesgo (subidas, temporales) |
| `4h` | Cada 4 horas | Directorios compartidos, raíces web |
| `12h` | Cada 12 horas | Directorios de inicio de usuario |
| `daily` | Cada 24 horas | Escaneos completos de propósito general |
| `weekly` | Cada 7 días | Archivos de bajo riesgo, verificación de copias de seguridad |

#### Ejemplos

```bash
# Daily scan of home directories
sd schedule add /home --frequency daily --name "home-daily"

# Hourly scan of upload directory with auto-quarantine
sd schedule add /var/www/uploads --frequency hourly --auto-quarantine \
  --name "uploads-hourly"

# Weekly full scan excluding large media files
sd schedule add / --frequency weekly --name "full-weekly" \
  --exclude "*.iso" --exclude "*.vmdk" --exclude "/proc/*" --exclude "/sys/*"

# 4-hour scan of temp directories
sd schedule add /tmp --frequency 4h --auto-quarantine --name "tmp-4h"

# Daily scan at a specific time
sd schedule add /home --frequency daily --time 02:00 --name "home-nightly"

# Weekly scan on Sunday
sd schedule add /var/www --frequency weekly --day sunday --time 03:00 \
  --name "webroot-weekly"
```

### Listar Escaneos Programados

```bash
sd schedule list
```

```
Scheduled Scan Jobs (4)

Name              Path              Frequency  Auto-Q  Next Run
home-daily        /home             daily      no      2026-03-22 02:00
uploads-hourly    /var/www/uploads  hourly     yes     2026-03-21 11:00
tmp-4h            /tmp              4h         yes     2026-03-21 14:00
full-weekly       /                 weekly     no      2026-03-23 03:00 (Sun)
```

### Verificar el Estado de los Trabajos

```bash
sd schedule status
```

```
Scheduled Scan Status

Name              Last Run              Duration  Files    Threats  Status
home-daily        2026-03-21 02:00:12   8m 32s    45,231   0        clean
uploads-hourly    2026-03-21 10:00:05   45s       1,247    1        threats found
tmp-4h            2026-03-21 10:00:08   2m 12s    3,891    0        clean
full-weekly       2026-03-16 03:00:00   1h 22m    892,451  3        threats found
```

Obtener el estado detallado de un trabajo específico:

```bash
sd schedule status home-daily
```

```
Job: home-daily
  Path:           /home
  Frequency:      daily (every 24h)
  Preferred Time: 02:00
  Auto-Quarantine: no
  Recursive:      yes
  Excludes:       (none)

  Last Run:       2026-03-21 02:00:12 UTC
  Duration:       8 minutes 32 seconds
  Files Scanned:  45,231
  Threats Found:  0
  Result:         Clean

  Next Run:       2026-03-22 02:00 UTC
  Total Runs:     47
  Total Threats:  3 (across all runs)
```

### Eliminar Escaneos Programados

```bash
# Remove by name
sd schedule remove home-daily

# Remove all scheduled scans
sd schedule remove --all
```

### Activar un Escaneo Manualmente

Ejecuta un trabajo programado de inmediato sin esperar al próximo intervalo:

```bash
sd schedule run home-daily
```

Esto ejecuta el escaneo con todas las opciones configuradas (cuarentena, exclusiones, notificaciones) y actualiza la marca de tiempo de última ejecución del trabajo.

### Cómo Funciona la Programación

SD usa un planificador interno, no cron del sistema. El planificador se ejecuta como parte del proceso demonio:

```
sd daemon start
  └── Scheduler thread
        ├── Check job intervals every 60 seconds
        ├── Launch scan jobs when interval elapsed
        ├── Serialize results to ~/.sd/schedule/
        └── Send notifications on completion
```

::: warning
Los escaneos programados solo se ejecutan cuando el demonio está activo. Si el demonio se detiene, los escaneos perdidos se ejecutarán al próximo inicio del demonio. Usa `sd daemon start` para garantizar la programación continua.
:::

### Archivo de Configuración

Los trabajos programados se persisten en `~/.sd/schedule.json` y también pueden definirse en `config.toml`:

```toml
[[schedule]]
name = "home-daily"
path = "/home"
frequency = "daily"
time = "02:00"
recursive = true
auto_quarantine = false
notify = true

[[schedule]]
name = "uploads-hourly"
path = "/var/www/uploads"
frequency = "hourly"
recursive = true
auto_quarantine = true
notify = true
exclude = ["*.tmp", "*.log"]

[[schedule]]
name = "full-weekly"
path = "/"
frequency = "weekly"
day = "sunday"
time = "03:00"
recursive = true
auto_quarantine = false
notify = true
exclude = ["*.iso", "*.vmdk", "/proc/*", "/sys/*", "/dev/*"]
```

### Informes de Escaneo

Cada escaneo programado genera un informe almacenado en `~/.sd/reports/`:

```bash
# View the latest report for a job
sd schedule report home-daily

# Export report as JSON
sd schedule report home-daily --json > report.json

# List all reports
sd schedule report --list
```

::: tip
Combina los escaneos programados con alertas por correo electrónico para recibir informes automáticos. Configura `scan_completed` en los eventos de correo electrónico para obtener un resumen después de cada escaneo programado.
:::

### Próximos Pasos

- [Alertas por Webhook](#webhook) -- recibir notificaciones cuando los escaneos programados detecten amenazas
- [Alertas por Correo Electrónico](#email) -- informes por correo de escaneos programados
- [Demonio](/es/sd/realtime/#daemon) -- requerido para la ejecución de escaneos programados
- [Respuesta a Amenazas](/es/sd/quarantine/#remediation) -- configurar qué ocurre cuando se detectan amenazas
