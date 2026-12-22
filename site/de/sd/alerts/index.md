---
title: Warnungen & Zeitplanung
---

# Warnungen & Zeitplanung

---

## Webhook-Alarme {#webhook}

SD kann Echtzeit-Benachrichtigungen an Webhook-Endpunkte senden, wenn Bedrohungen erkannt werden, Dateien in Quarantäne kommen oder Scans abgeschlossen werden. Webhooks integrieren sich mit Slack, Discord, Microsoft Teams, PagerDuty oder jedem benutzerdefinierten HTTP-Endpunkt.

### Verwendung

```bash
sd webhook <SUBCOMMAND> [OPTIONS]
```

#### Unterbefehle

| Unterbefehl | Beschreibung |
|-------------|-------------|
| `add` | Neuen Webhook-Endpunkt registrieren |
| `remove` | Registrierten Webhook entfernen |
| `list` | Alle registrierten Webhooks auflisten |
| `test` | Testbenachrichtigung an einen Webhook senden |

### Webhooks hinzufügen

```bash
sd webhook add [OPTIONS] <URL>
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--format` | `-f` | `generic` | Payload-Format: `slack`, `discord`, `teams`, `generic` |
| `--name` | `-n` | auto | Lesbarer Name für diesen Webhook |
| `--events` | `-e` | alle | Kommagetrennte Ereignisse, bei denen benachrichtigt werden soll |
| `--secret` | `-s` | | HMAC-SHA256-Signing-Secret für Payload-Verifizierung |
| `--min-severity` | | `suspicious` | Minimaler Schweregrad zur Auslösung: `suspicious`, `malicious` |

#### Unterstützte Ereignisse

| Ereignis | Beschreibung |
|----------|-------------|
| `threat_detected` | Eine bösartige oder verdächtige Datei wurde gefunden |
| `file_quarantined` | Eine Datei wurde in Quarantäne verschoben |
| `scan_completed` | Ein Scan-Job wurde abgeschlossen |
| `update_completed` | Signatur-Update abgeschlossen |
| `ransomware_alert` | Ransomware-Verhalten erkannt |
| `daemon_status` | Daemon gestartet, gestoppt oder auf Fehler gestoßen |

#### Beispiele

```bash
# Slack-Webhook hinzufügen
sd webhook add --format slack --name "security-alerts" \
  "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"

# Discord-Webhook hinzufügen
sd webhook add --format discord --name "av-alerts" \
  "https://discord.com/api/webhooks/1234567890/abcdefg"

# Generischen Webhook mit HMAC-Signierung hinzufügen
sd webhook add --format generic --secret "my-signing-secret" \
  --name "siem-ingest" "https://siem.example.com/api/v1/alerts"

# Webhook nur für bösartige Alarme hinzufügen
sd webhook add --format slack --min-severity malicious \
  --events threat_detected,ransomware_alert \
  "https://hooks.slack.com/services/T00000/B00000/CRITICAL"
```

### Webhooks auflisten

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

### Webhooks entfernen

```bash
# Nach Name entfernen
sd webhook remove security-alerts

# Nach URL entfernen
sd webhook remove "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
```

### Webhooks testen

Testbenachrichtigung zur Verbindungsüberprüfung senden:

```bash
# Bestimmten Webhook testen
sd webhook test security-alerts

# Alle Webhooks testen
sd webhook test --all
```

Der Test sendet einen Beispiel-Bedrohungserkennungs-Payload, damit Formatierung und Zustellung überprüft werden können.

### Payload-Formate

#### Generisches Format

Das Standard-`generic`-Format sendet einen JSON-Payload über HTTP POST:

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

Mit generischen Payloads enthaltene Header:

```
Content-Type: application/json
User-Agent: SD/1.0
X-SD-Event: threat_detected
X-SD-Signature: sha256=<HMAC signature>  (if secret configured)
```

#### Slack-Format

Slack-Webhooks erhalten eine formatierte Nachricht mit farbkodiertem Schweregrad:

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

#### Discord-Format

Discord-Webhooks verwenden das Embeds-Format:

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

### Konfigurationsdatei

Webhooks können auch in `~/.sd/config.toml` konfiguriert werden:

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
Webhook-Secrets werden verschlüsselt in der Konfigurationsdatei gespeichert. `sd webhook add --secret` verwenden, um sie sicher festzulegen, anstatt die Konfigurationsdatei direkt zu bearbeiten.
:::

### Wiederholungsverhalten

Fehlgeschlagene Webhook-Zustellungen werden mit exponentieller Verzögerung wiederholt:

| Versuch | Verzögerung |
|---------|-------------|
| 1. Wiederholung | 5 Sekunden |
| 2. Wiederholung | 30 Sekunden |
| 3. Wiederholung | 5 Minuten |
| 4. Wiederholung | 30 Minuten |
| (aufgeben) | Ereignis als nicht zustellbar protokolliert |

### Nächste Schritte

- [E-Mail-Alarme](#email) -- E-Mail-Benachrichtigungskonfiguration
- [Geplante Scans](#schedule) -- wiederkehrende Scan-Jobs einrichten
- [Bedrohungsreaktion](/de/sd/quarantine/#remediation) -- automatische Bereinigungsrichtlinien konfigurieren
- [Daemon](/de/sd/realtime/#daemon) -- Hintergrundüberwachung mit Alarmen

---

## E-Mail-Alarme {#email}

SD kann E-Mail-Benachrichtigungen senden, wenn Bedrohungen erkannt werden, Scans abgeschlossen werden oder kritische Ereignisse auftreten. E-Mail-Alarme ergänzen Webhooks für Umgebungen, in denen E-Mail der primäre Kommunikationskanal ist oder um Bereitschaftspersonal zu erreichen.

### Verwendung

```bash
sd email-alert <SUBCOMMAND> [OPTIONS]
```

#### Unterbefehle

| Unterbefehl | Beschreibung |
|-------------|-------------|
| `configure` | SMTP-Server und Empfängereinstellungen einrichten |
| `test` | Test-E-Mail zur Verifizierung der Konfiguration senden |
| `send` | Alarm-E-Mail manuell senden |
| `status` | Aktuellen E-Mail-Konfigurationsstatus anzeigen |

### E-Mail konfigurieren

#### Interaktive Einrichtung

```bash
sd email-alert configure
```

Der interaktive Assistent fragt nach:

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

#### Kommandozeilen-Konfiguration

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

#### Konfigurationsdatei

E-Mail-Einstellungen werden in `~/.sd/config.toml` gespeichert:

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
Für Gmail ein App-Passwort anstelle des Kontokennworts verwenden. Zu Google-Konto > Sicherheit > 2-Schritt-Verifizierung > App-Passwörter navigieren, um eines zu generieren.
:::

### E-Mail testen

Test-E-Mail zur Verifizierung der Konfiguration senden:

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

### Manuelle Alarme senden

Alarm-E-Mail manuell auslösen (nützlich zum Testen von Integrationen oder Weiterleiten von Erkenntnissen):

```bash
# Alarm über eine bestimmte Datei senden
sd email-alert send --file /tmp/suspicious_file --severity malicious \
  --message "Found during incident response investigation"

# Scan-Zusammenfassung senden
sd email-alert send --scan-report /tmp/scan-results.json
```

### E-Mail-Inhalt

#### Bedrohungserkennungs-E-Mail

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

#### Scan-Zusammenfassungs-E-Mail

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

### Unterstützte Ereignisse

| Ereignis | Standardmäßig eingeschlossen | Beschreibung |
|----------|------------------------------|-------------|
| `threat_detected` | Ja | Bösartige oder verdächtige Datei gefunden |
| `ransomware_alert` | Ja | Ransomware-Verhalten erkannt |
| `scan_completed` | Nein | Scan-Job abgeschlossen (nur wenn Bedrohungen gefunden) |
| `update_completed` | Nein | Signatur-Update abgeschlossen |
| `update_failed` | Ja | Signatur-Update fehlgeschlagen |
| `daemon_error` | Ja | Daemon auf kritischen Fehler gestoßen |

Konfigurieren, welche Ereignisse E-Mails auslösen:

```toml
[email]
events = ["threat_detected", "ransomware_alert", "daemon_error"]
```

### Ratenbegrenzung

Um E-Mail-Flut bei großen Ausbrüchen zu verhindern:

```toml
[email.rate_limit]
max_per_hour = 10            # Maximale E-Mails pro Stunde
digest_mode = true           # Mehrere Alarme in einer einzigen E-Mail bündeln
digest_interval_mins = 15    # Digest-Batch-Fenster
```

Wenn `digest_mode` aktiviert ist, werden Alarme innerhalb des Digest-Fensters zu einer einzigen Zusammenfassungs-E-Mail kombiniert, anstatt einzelne Benachrichtigungen zu senden.

### Status prüfen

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

### Nächste Schritte

- [Webhook-Alarme](#webhook) -- Echtzeit-Webhook-Benachrichtigungen
- [Geplante Scans](#schedule) -- wiederkehrende Scans automatisieren
- [Bedrohungsreaktion](/de/sd/quarantine/#remediation) -- automatische Bereinigungsrichtlinien
- [Daemon](/de/sd/realtime/#daemon) -- Hintergrundschutz mit Alarmen

---

## Geplante Scans {#schedule}

Der Befehl `sd schedule` verwaltet wiederkehrende Scan-Jobs, die in definierten Intervallen ausgeführt werden. Geplante Scans ergänzen die Echtzeitüberwachung durch periodische vollständige Scans bestimmter Verzeichnisse und erfassen Bedrohungen, die möglicherweise übersehen wurden oder eingeführt wurden, während die Überwachung inaktiv war.

### Verwendung

```bash
sd schedule <SUBCOMMAND> [OPTIONS]
```

#### Unterbefehle

| Unterbefehl | Beschreibung |
|-------------|-------------|
| `add` | Neuen geplanten Scan-Job erstellen |
| `remove` | Geplanten Scan-Job entfernen |
| `list` | Alle geplanten Scan-Jobs auflisten |
| `status` | Status geplanter Jobs einschließlich letztem und nächstem Lauf anzeigen |
| `run` | Geplanten Job sofort manuell auslösen |

### Geplanten Scan hinzufügen

```bash
sd schedule add <PATH> [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--frequency` | `-f` | `daily` | Scan-Häufigkeit: `hourly`, `4h`, `12h`, `daily`, `weekly` |
| `--name` | `-n` | automatisch generiert | Lesbarer Name für diesen Job |
| `--recursive` | `-r` | `true` | Verzeichnisse rekursiv scannen |
| `--auto-quarantine` | `-q` | `false` | Erkannte Bedrohungen in Quarantäne |
| `--exclude` | `-e` | | Auszuschließende Glob-Muster (wiederholbar) |
| `--notify` | | `true` | Alarme bei Erkennung senden |
| `--time` | `-t` | zufällig | Bevorzugte Startzeit (HH:MM, 24-Stunden-Format) |
| `--day` | `-d` | `monday` | Wochentag für wöchentliche Scans |

#### Häufigkeitsoptionen

| Häufigkeit | Intervall | Anwendungsfall |
|------------|-----------|----------------|
| `hourly` | Alle 60 Minuten | Hochrisiko-Verzeichnisse (Uploads, Temp) |
| `4h` | Alle 4 Stunden | Gemeinsam genutzte Verzeichnisse, Web-Wurzeln |
| `12h` | Alle 12 Stunden | Benutzer-Home-Verzeichnisse |
| `daily` | Alle 24 Stunden | Allgemeine vollständige Scans |
| `weekly` | Alle 7 Tage | Risikoarme Archive, Backup-Verifizierung |

#### Beispiele

```bash
# Täglicher Scan der Home-Verzeichnisse
sd schedule add /home --frequency daily --name "home-daily"

# Stündlicher Scan des Upload-Verzeichnisses mit Auto-Quarantäne
sd schedule add /var/www/uploads --frequency hourly --auto-quarantine \
  --name "uploads-hourly"

# Wöchentlicher vollständiger Scan ohne große Mediendateien
sd schedule add / --frequency weekly --name "full-weekly" \
  --exclude "*.iso" --exclude "*.vmdk" --exclude "/proc/*" --exclude "/sys/*"

# 4-Stunden-Scan der Temp-Verzeichnisse
sd schedule add /tmp --frequency 4h --auto-quarantine --name "tmp-4h"

# Täglicher Scan zu einer bestimmten Zeit
sd schedule add /home --frequency daily --time 02:00 --name "home-nightly"

# Wöchentlicher Scan sonntags
sd schedule add /var/www --frequency weekly --day sunday --time 03:00 \
  --name "webroot-weekly"
```

### Geplante Scans auflisten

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

### Job-Status prüfen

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

Detaillierten Status für einen bestimmten Job abrufen:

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

### Geplante Scans entfernen

```bash
# Nach Name entfernen
sd schedule remove home-daily

# Alle geplanten Scans entfernen
sd schedule remove --all
```

### Scan manuell auslösen

Geplanten Job sofort ausführen, ohne auf das nächste Intervall zu warten:

```bash
sd schedule run home-daily
```

Dieser führt den Scan mit allen konfigurierten Optionen (Quarantäne, Ausschlüsse, Benachrichtigungen) durch und aktualisiert den Zeitstempel des letzten Laufs.

### Funktionsweise der Planung

SD verwendet einen internen Scheduler, nicht System-Cron. Der Scheduler läuft als Teil des Daemon-Prozesses:

```
sd daemon start
  └── Scheduler-Thread
        ├── Job-Intervalle jede 60 Sekunden prüfen
        ├── Scan-Jobs starten, wenn Intervall abgelaufen
        ├── Ergebnisse in ~/.sd/schedule/ serialisieren
        └── Benachrichtigungen bei Abschluss senden
```

::: warning
Geplante Scans laufen nur, wenn der Daemon aktiv ist. Wenn der Daemon gestoppt wird, werden verpasste Scans beim nächsten Daemon-Start ausgeführt. `sd daemon start` verwenden, um kontinuierliche Planung sicherzustellen.
:::

### Konfigurationsdatei

Geplante Jobs werden in `~/.sd/schedule.json` gespeichert und können auch in `config.toml` definiert werden:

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

### Scan-Berichte

Jeder geplante Scan erzeugt einen Bericht, der unter `~/.sd/reports/` gespeichert wird:

```bash
# Neuesten Bericht für einen Job anzeigen
sd schedule report home-daily

# Bericht als JSON exportieren
sd schedule report home-daily --json > report.json

# Alle Berichte auflisten
sd schedule report --list
```

::: tip
Geplante Scans mit E-Mail-Alarmen kombinieren, um automatische Berichte zu erhalten. `scan_completed` in den E-Mail-Ereignissen konfigurieren, um nach jedem geplanten Scan eine Zusammenfassung zu erhalten.
:::

### Nächste Schritte

- [Webhook-Alarme](#webhook) -- Benachrichtigt werden, wenn geplante Scans Bedrohungen finden
- [E-Mail-Alarme](#email) -- E-Mail-Berichte von geplanten Scans
- [Daemon](/de/sd/realtime/#daemon) -- erforderlich für die Ausführung geplanter Scans
- [Bedrohungsreaktion](/de/sd/quarantine/#remediation) -- konfigurieren, was passiert, wenn Bedrohungen gefunden werden
