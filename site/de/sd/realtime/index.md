---
title: Echtzeitschutz
---

# Echtzeitschutz

---

## Dateiüberwachung {#monitor}

Der Befehl `sd monitor` überwacht Verzeichnisse auf Dateisystemaktivitäten und scannt neue oder geänderte Dateien in Echtzeit. Dies ist die primäre Methode, Malware in dem Moment zu erfassen, in dem sie auf der Festplatte landet, bevor sie die Chance hat, ausgeführt zu werden.

### Verwendung

```bash
sd monitor [OPTIONS] [PATHS...]
```

Wenn keine Pfade angegeben sind, überwacht `sd monitor` das aktuelle Arbeitsverzeichnis.

### Optionen

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|--------------|
| `--recursive` | `-r` | `true` | Verzeichnisse rekursiv überwachen |
| `--block` | `-b` | `false` | Dateiausführung blockieren, bis Scan abgeschlossen ist (nur Linux) |
| `--daemon` | `-d` | `false` | Im Hintergrund als Daemon-Prozess ausführen |
| `--pid-file` | | | PID in angegebene Datei schreiben (impliziert `--daemon`) |
| `--exclude` | `-e` | | Glob-Muster zum Ausschließen (wiederholbar) |
| `--log-file` | | | Protokollausgabe in Datei statt in stderr schreiben |
| `--auto-quarantine` | `-q` | `false` | Erkannte Bedrohungen automatisch in Quarantäne |
| `--events` | | alle | Kommagetrennte Liste der zu überwachenden Ereignisse |
| `--json` | | `false` | Ereignisse als JSON-Zeilen ausgeben |

### Plattform-Mechanismen

SD verwendet die leistungsfähigste Dateisystem-API, die auf jeder Plattform verfügbar ist:

| Plattform | API | Fähigkeiten |
|-----------|-----|-------------|
| **Linux** | fanotify (Kernel 5.1+) | Systemweite Überwachung, Ausführungs-Berechtigungssteuerung, Dateideskriptor-Durchleitung |
| **Linux (Fallback)** | inotify | Pro-Verzeichnis-Watches, keine Block-Unterstützung |
| **macOS** | FSEvents | Niedriglatenz-Rekursiv-Überwachung, historische Ereignis-Wiedergabe |
| **Windows** | ReadDirectoryChangesW | Pro-Verzeichnis-Async-Überwachung mit Completion Ports |

::: tip
Unter Linux benötigt `sd monitor` die Fähigkeit `CAP_SYS_ADMIN` (oder Root), um fanotify zu verwenden. Wenn nicht verfügbar, fällt es automatisch auf inotify mit einer Warnung zurück.
:::

### Überwachte Ereignisse

Die folgenden Dateisystem-Ereignisse lösen einen Scan aus:

| Ereignis | Beschreibung | Plattformen |
|----------|--------------|-------------|
| `Create` | Eine neue Datei wird erstellt | Alle |
| `Modify` | Dateiinhalt wird geschrieben | Alle |
| `CloseWrite` | Datei nach dem Schreiben geschlossen (vermeidet Teil-Scans) | Linux |
| `Delete` | Eine Datei wird entfernt | Alle |
| `Rename` | Eine Datei wird umbenannt oder verschoben | Alle |
| `Open` | Eine Datei wird zum Lesen geöffnet | Linux (fanotify) |
| `Execute` | Eine Datei soll ausgeführt werden | Linux (fanotify) |

Mit `--events` filtern, welche Ereignisse Scans auslösen:

```bash
# Nur bei neuen Dateien und Änderungen scannen
sd monitor --events Create,CloseWrite /home
```

### Block-Modus

Unter Linux mit fanotify aktiviert `--block` den Modus `FAN_OPEN_EXEC_PERM`. In diesem Modus hält der Kernel die Prozessausführung an, bis SD ein Urteil zurückgibt:

```bash
sudo sd monitor --block /usr/local/bin /tmp
```

::: warning
Block-Modus fügt Latenz zu jedem Programmstart in den überwachten Pfaden hinzu. Verwenden Sie ihn nur für Hochrisiko-Verzeichnisse wie `/tmp` oder Download-Ordner, nicht für systemweite Pfade wie `/usr` oder `/lib`.
:::

Wenn eine Bedrohung im Block-Modus erkannt wird:

1. Der Datei-Öffnen/Ausführen wird vom Kernel **verweigert**
2. Das Ereignis wird mit dem Urteil `BLOCKED` protokolliert
3. Wenn `--auto-quarantine` gesetzt ist, wird die Datei in den Quarantänetresor verschoben

### Daemon-Modus

`--daemon` verwenden, um den Monitor vom Terminal zu trennen:

```bash
sd monitor --daemon --pid-file /var/run/sd-monitor.pid /home /tmp /var/www
```

Daemon durch Senden von `SIGTERM` stoppen:

```bash
kill $(cat /var/run/sd-monitor.pid)
```

Oder `sd daemon stop` verwenden, wenn über den Daemon-Manager ausgeführt. Weitere Informationen finden Sie unter [Daemon](#daemon).

### Beispiele

```bash
# Home- und tmp-Verzeichnisse überwachen
sd monitor /home /tmp

# Mit automatischer Quarantäne überwachen
sd monitor --auto-quarantine /home/downloads

# Block-Modus unter Linux für ein sensibles Verzeichnis
sudo sd monitor --block --auto-quarantine /tmp

# Build-Artefakte und node_modules ausschließen
sd monitor -e "*.o" -e "node_modules/**" /home/dev/projects

# Als Daemon mit JSON-Protokollierung ausführen
sd monitor --daemon --json --log-file /var/log/sd-monitor.json /home

# Mit bestimmten Ereignissen überwachen
sd monitor --events Create,Modify,Rename /var/www
```

### JSON-Ausgabe

Wenn `--json` aktiviert ist, erzeugt jedes Ereignis eine einzelne JSON-Zeile:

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

### Nächste Schritte

- [Daemon](#daemon) -- Überwachung als verwalteten Hintergrunddienst ausführen
- [Ransomware-Schutz](#ransomware) -- Spezialisierte Ransomware-Verhaltens-Erkennung
- [Quarantäneverwaltung](/de/sd/quarantine/) -- Quarantänierte Dateien verwalten
- [Bedrohungsreaktion](/de/sd/quarantine/#remediation) -- Automatische Reaktionsrichtlinien konfigurieren

---

## Daemon-Prozess {#daemon}

Der Befehl `sd daemon` startet SD als langlebigen Hintergrundprozess, der Echtzeit-Dateiüberwachung mit automatischen Signatur-Updates kombiniert. Dies ist die empfohlene Methode, SD auf Servern und Workstations auszuführen, die kontinuierlichen Schutz benötigen.

### Verwendung

```bash
sd daemon [SUBCOMMAND] [OPTIONS]
```

#### Unterbefehle

| Unterbefehl | Beschreibung |
|-------------|--------------|
| `start` | Daemon starten (Standard wenn kein Unterbefehl angegeben) |
| `stop` | Laufenden Daemon stoppen |
| `restart` | Daemon stoppen und neu starten |
| `status` | Daemon-Status und Statistiken anzeigen |

### Optionen (start)

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|--------------|
| `--watch` | `-w` | `/home,/tmp` | Kommagetrennte zu überwachende Pfade |
| `--update-hours` | `-u` | `6` | Automatisches Signatur-Update-Intervall in Stunden |
| `--no-update` | | `false` | Automatische Signatur-Updates deaktivieren |
| `--block` | `-b` | `false` | Block-Modus aktivieren (Linux fanotify) |
| `--auto-quarantine` | `-q` | `false` | Bedrohungen automatisch in Quarantäne |
| `--pid-file` | | `~/.sd/sd.pid` | PID-Datei-Speicherort |
| `--log-file` | | `~/.sd/daemon.log` | Protokolldatei-Speicherort |
| `--log-level` | `-l` | `info` | Protokoll-Detailgrad: `trace`, `debug`, `info`, `warn`, `error` |
| `--config` | `-c` | `~/.sd/config.toml` | Pfad zur Konfigurationsdatei |

### Was der Daemon verwaltet

Beim Start startet `sd daemon` zwei Subsysteme:

1. **Dateimonitor** -- überwacht die konfigurierten Pfade auf Dateisystem-Ereignisse und scannt neue oder geänderte Dateien. Entspricht dem Ausführen von `sd monitor` mit denselben Pfaden.
2. **Update-Scheduler** -- prüft periodisch auf neue Bedrohungssignaturen (Hash-Datenbanken, YARA-Regeln, IOC-Feeds) und lädt sie herunter. Entspricht dem Ausführen von `sd update` im konfigurierten Intervall.

### Standard-überwachte Pfade

Wenn `--watch` nicht angegeben ist, überwacht der Daemon:

| Plattform | Standardpfade |
|-----------|--------------|
| Linux | `/home`, `/tmp` |
| macOS | `/Users`, `/tmp`, `/private/tmp` |
| Windows | `C:\Users`, `C:\Windows\Temp` |

Diese Standardwerte in der Konfigurationsdatei oder über `--watch` überschreiben:

```bash
sd daemon start --watch /home,/tmp,/var/www,/opt
```

### Status prüfen

`sd daemon status` (oder die Kurzform `sd status`) verwenden, um den Daemon-Zustand anzuzeigen:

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

### systemd-Integration (Linux)

Einen systemd-Dienst für automatischen Start erstellen:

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

# Sicherheitshärtung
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
Der Daemon benötigt Root-Rechte für den fanotify-Block-Modus. Für Nicht-Block-Überwachung kann er als nicht-privilegierter Benutzer mit Lesezugriff auf die überwachten Pfade ausgeführt werden.
:::

### launchd-Integration (macOS)

Einen Launch-Daemon-Plist unter `/Library/LaunchDaemons/com.sylvode.sd.plist` erstellen:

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

### Signale

| Signal | Verhalten |
|--------|-----------|
| `SIGHUP` | Konfiguration neu laden und Watches ohne vollständigen Neustart neu starten |
| `SIGTERM` | Geordnetes Herunterfahren -- aktuellen Scan beenden, Protokolle leeren |
| `SIGINT` | Wie `SIGTERM` |
| `SIGUSR1` | Sofortiges Signatur-Update auslösen |

```bash
# Sofortiges Update erzwingen
kill -USR1 $(cat ~/.sd/sd.pid)
```

### Beispiele

```bash
# Daemon mit Standardeinstellungen starten
sd daemon start

# Mit benutzerdefinierten Überwachungspfaden und 4-Stunden-Update-Zyklus starten
sd daemon start --watch /home,/tmp,/var/www --update-hours 4

# Mit Block-Modus und Auto-Quarantäne starten
sudo sd daemon start --block --auto-quarantine

# Daemon-Status prüfen
sd status

# Daemon neu starten
sd daemon restart

# Daemon stoppen
sd daemon stop
```

::: warning
Das Stoppen des Daemons deaktiviert den gesamten Echtzeitschutz. Dateisystem-Ereignisse, die auftreten, während der Daemon gestoppt ist, werden nicht nachträglich gescannt.
:::

### Nächste Schritte

- [Dateiüberwachung](#monitor) -- Detaillierte Überwachungskonfiguration
- [Ransomware-Schutz](#ransomware) -- Verhaltensbasierte Ransomware-Erkennung
- [Signaturen aktualisieren](/de/sd/signatures/#update) -- Manuelle Signatur-Updates
- [Webhook-Alarme](/de/sd/alerts/#webhook) -- Benachrichtigt werden, wenn Bedrohungen gefunden werden

---

## Ransomware-Schutz {#ransomware}

SD enthält eine dedizierte `RansomwareDetector`-Engine, die Ransomware-Verhalten in Echtzeit identifiziert. Im Gegensatz zur signaturbasierten Erkennung, die bekannte Samples erfordert, verwendet der Ransomware-Detektor Verhaltens-Heuristiken, um Zero-Day-Ransomware zu erkennen, bevor sie Ihre Dateien vollständig verschlüsselt hat.

### Funktionsweise

Der Ransomware-Detektor läuft als Teil des Echtzeitmonitors und analysiert Dateisystem-Ereignisse auf Muster, die auf aktive Verschlüsselung hinweisen. Er arbeitet auf drei Erkennungsachsen:

#### 1. Stapel-Verschlüsselungs-Erkennung

Der Detektor verfolgt Dateiänderungs-Raten pro Prozess und pro Verzeichnis. Wenn ein einzelner Prozess eine abnorm hohe Anzahl von Dateien in einem kurzen Zeitfenster ändert, wird ein Alarm ausgelöst.

| Parameter | Standard | Beschreibung |
|-----------|----------|--------------|
| `batch_threshold` | `20` | Anzahl der Dateiänderungen zur Auslösung der Erkennung |
| `batch_window_secs` | `10` | Zeitfenster in Sekunden für die Stapelzählung |
| `min_files_affected` | `5` | Minimale unterschiedliche Dateien vor Alarmierung |

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
```

#### 2. Erweiterungs-Änderungs-Überwachung

Ransomware benennt Dateien nach der Verschlüsselung typischerweise mit einer neuen Erweiterung um. Der Detektor überwacht Massenerweiterungs-Änderungen, insbesondere auf bekannte Ransomware-Erweiterungen:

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
Erweiterungs-Überwachung allein ist nicht ausreichend -- ausgefeilte Ransomware kann zufällige oder legitim aussehende Erweiterungen verwenden. SD kombiniert Erweiterungs-Änderungen mit Entropie-Analyse für zuverlässige Erkennung.
:::

#### 3. Hohe-Entropie-Erkennung

Verschlüsselte Dateien haben nahezu maximale Shannon-Entropie (nahe 8,0 für Byte-Ebenen-Analyse). Der Detektor vergleicht Datei-Entropie vor und nach der Änderung:

| Metrik | Schwellenwert | Bedeutung |
|--------|---------------|-----------|
| Datei-Entropie | > 7,8 | Dateiinhalt ist wahrscheinlich verschlüsselt oder komprimiert |
| Entropie-Delta | > 3,0 | Datei hat sich von niedriger zu hoher Entropie geändert (Verschlüsselung) |
| Header-Entropie | > 7,5 | Erste 4 KB haben hohe Entropie (ursprüngliche Magic-Bytes zerstört) |

Wenn die Entropie einer Datei nach der Änderung signifikant ansteigt und die Datei zuvor ein bekannter Dokumenttyp (PDF, DOCX, Bild) war, ist dies ein starker Indikator für Verschlüsselung.

### Erkennungs-Scoring

Jede Erkennungsachse trägt zu einem zusammengesetzten Ransomware-Score bei:

| Signal | Gewichtung | Beschreibung |
|--------|-----------|--------------|
| Stapel-Dateiänderung | 40 | Viele Dateien schnell von einem Prozess geändert |
| Erweiterungs-Änderung zu bekannter Ransomware-Erw. | 30 | Datei mit Ransomware-Erweiterung umbenannt |
| Erweiterungs-Änderung zu unbekannter Erw. | 15 | Datei mit ungewöhnlicher neuer Erweiterung umbenannt |
| Hohes Entropie-Delta | 25 | Datei-Entropie dramatisch gestiegen |
| Absolute hohe Entropie | 10 | Datei hat nahezu maximale Entropie |
| Lösegeldforderungs-Erstellung | 35 | Dateien, die Lösegeldforderungs-Mustern entsprechen, erkannt |
| Shadow-Copy-Löschung | 50 | Versuch, Volume-Shadow-Copies zu löschen |

Ein zusammengesetzter Score über **60** löst ein `MALICIOUS`-Urteil aus. Scores zwischen **30-59** erzeugen einen `SUSPICIOUS`-Alarm.

### Lösegeldforderungs-Erkennung

Der Detektor überwacht die Erstellung von Dateien, die häufigen Lösegeldforderungs-Mustern entsprechen:

```
README_RESTORE_FILES.txt, HOW_TO_DECRYPT.txt,
DECRYPT_INSTRUCTIONS.html, YOUR_FILES_ARE_ENCRYPTED.txt,
RECOVER_YOUR_FILES.txt, !README!.txt, _readme.txt,
HELP_DECRYPT.html, RANSOM_NOTE.txt, #DECRYPT#.txt
```

::: tip
Lösegeldforderungs-Erkennung ist musterbasiert und erfordert nicht, dass die Notiz-Datei selbst bösartig ist. Die bloße Erstellung einer Datei, die diesen Mustern entspricht, kombiniert mit anderen Signalen, trägt zum Ransomware-Score bei.
:::

### Automatische Reaktion

Wenn Ransomware erkannt wird, hängt die Reaktion von der konfigurierten Richtlinie ab:

| Aktion | Beschreibung |
|--------|--------------|
| **Alarm** | Ereignis protokollieren und Benachrichtigungen senden (Webhook, E-Mail) |
| **Blockieren** | Dateioperationen verweigern (nur Linux fanotify Block-Modus) |
| **Beenden** | Den beleidigenden Prozess beenden |
| **Quarantäne** | Betroffene Dateien in verschlüsselten Quarantänetresor verschieben |
| **Isolieren** | Gesamten Netzwerkzugriff für die Maschine blockieren (Notfall) |

Reaktion in `config.toml` konfigurieren:

```toml
[ransomware.response]
on_detection = "kill"           # alert | block | kill | quarantine | isolate
quarantine_affected = true      # geänderte Dateien als Beweise quarantänieren
notify_webhook = true           # Webhook-Benachrichtigung senden
notify_email = true             # E-Mail-Alarm senden
snapshot_process_tree = true    # Prozessbaum für Forensik aufzeichnen
```

### Konfiguration

Vollständige Ransomware-Detektor-Konfiguration:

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

# Verzeichnisse, die mit höherer Empfindlichkeit geschützt werden sollen
protected_dirs = [
    "~/Documents",
    "~/Pictures",
    "~/Desktop",
    "/var/www",
]

# Prozesse, die von der Überwachung ausgenommen sind (z.B. Backup-Software)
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

### Beispiele

```bash
# Überwachung mit Ransomware-Schutz starten
sd monitor --auto-quarantine /home

# Der Ransomware-Detektor ist im Daemon-Modus standardmäßig aktiviert
sd daemon start

# Ransomware-Detektor-Status prüfen
sd status --verbose
```

### Nächste Schritte

- [Dateiüberwachung](#monitor) -- Echtzeitüberwachung konfigurieren
- [Daemon](#daemon) -- Als Hintergrunddienst ausführen
- [Bedrohungsreaktion](/de/sd/quarantine/#remediation) -- Vollständige Bereinigungsrichtlinien-Konfiguration
- [Webhook-Alarme](/de/sd/alerts/#webhook) -- Sofortige Benachrichtigungen erhalten
