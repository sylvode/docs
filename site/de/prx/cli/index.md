---
title: CLI-Referenz
description: Vollständige Referenz für die prx-Befehlszeilenschnittstelle.
---
# CLI-Referenz

Die `prx`-Binärdatei ist der zentrale Einstiegspunkt für alle PRX-Operationen -- interaktiver Chat, Daemon-Verwaltung, Kanaladministration und Systemdiagnose.

## Globale Flags

Diese Flags werden von jedem Unterbefehl akzeptiert.

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Pfad zur Konfigurationsdatei |
| `--log-level` | `-l` | `info` | Log-Ausführlichkeit: `trace`, `debug`, `info`, `warn`, `error` |
| `--no-color` | | `false` | Farbige Ausgabe deaktivieren |
| `--quiet` | `-q` | `false` | Nicht-essentielle Ausgabe unterdrücken |
| `--help` | `-h` | | Hilfeinformationen ausgeben |
| `--version` | `-V` | | Version ausgeben |

## Befehle

| Befehl | Beschreibung |
|--------|-------------|
| [`prx agent`](#agent) | Einzelne LLM-Interaktion (pipe-freundlich) |
| [`prx chat`](#chat) | Umfangreicher Terminal-Chat mit Streaming und Verlauf |
| [`prx daemon`](#daemon) | Vollständige PRX-Laufzeit starten (Gateway + Kanäle + Cron + Evolution) |
| [`prx gateway`](#gateway) | Eigenständiger HTTP/WebSocket-Gateway-Server |
| [`prx onboard`](#onboard) | Interaktiver Einrichtungsassistent |
| [`prx channel`](#channel) | Kanalverwaltung (list, add, remove, start, doctor) |
| [`prx cron`](#cron) | Cron-Aufgabenverwaltung (list, add, remove, pause, resume) |
| [`prx evolution`](#evolution) | Selbstentwicklungsoperationen (status, history, config, trigger) |
| [`prx auth`](#auth) | OAuth-Profilverwaltung (login, refresh, logout) |
| [`prx config`](#config) | Konfigurationsoperationen (schema, split, merge, get, set) |
| [`prx doctor`](#doctor) | Systemdiagnose (Daemon-Zustand, Kanalstatus, Modellverfügbarkeit) |
| [`prx service`](#service) | Systemd/OpenRC-Dienstverwaltung (install, start, stop, status) |
| [`prx skills`](#skills) | Skill-Verwaltung (list, install, remove) |
| `prx status` | System-Status-Dashboard |
| `prx models refresh` | Anbieter-Modellkataloge aktualisieren |
| `prx providers` | Alle unterstützten LLM-Anbieter auflisten |
| `prx completions` | Shell-Vervollständigungen generieren (bash, zsh, fish) |

## Schnellbeispiele

```bash
# Ersteinrichtung
prx onboard

# Interaktiven Chat starten
prx chat

# Einzelabfrage (skriptfähig)
echo "Summarize this file" | prx agent -f report.pdf

# Daemon mit allen Diensten starten
prx daemon

# Systemzustand prüfen
prx doctor
```

## Shell-Vervollständigungen

Generieren Sie Vervollständigungen für Ihre Shell und fügen Sie sie Ihrem Profil hinzu:

```bash
# Bash
prx completions bash > ~/.local/share/bash-completion/completions/prx

# Zsh
prx completions zsh > ~/.zfunc/_prx

# Fish
prx completions fish > ~/.config/fish/completions/prx.fish
```

## Umgebungsvariablen

PRX berücksichtigt die folgenden Umgebungsvariablen (diese überschreiben Konfigurationsdateiwerte):

| Variable | Beschreibung |
|----------|-------------|
| `PRX_CONFIG` | Pfad zur Konfigurationsdatei (wie `--config`) |
| `PRX_LOG` | Log-Stufe (wie `--log-level`) |
| `PRX_DATA_DIR` | Datenverzeichnis (Standard: `~/.local/share/prx`) |
| `ANTHROPIC_API_KEY` | API-Schlüssel für den Anthropic-Anbieter |
| `OPENAI_API_KEY` | API-Schlüssel für den OpenAI-Anbieter |
| `GOOGLE_API_KEY` | API-Schlüssel für den Google Gemini-Anbieter |

## Verwandte Themen

- [Konfigurationsübersicht](/de/prx/config/) -- Konfigurationsdateiformat und Optionen
- [Erste Schritte](/de/prx/getting-started/installation) -- Installationsanleitung
- [Fehlerbehebung](/de/prx/troubleshooting/) -- Häufige Fehler und Lösungen

---

## prx onboard {#onboard}

Startet den Einrichtungsassistenten zur erstmaligen Konfiguration von PRX. Der Assistent führt durch Anbieterauswahl, API-Schlüssel-Einrichtung, Kanalkonfiguration und grundlegende Einstellungen.

### Verwendung

```bash
prx onboard [OPTIONS]
```

### Optionen

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--quick` | `-q` | `false` | Schnellmodus -- minimale Eingabeaufforderungen, sinnvolle Standardwerte |
| `--provider` | `-P` | | Anbieter vorauswählen (Anbieterwahl-Schritt überspringen) |
| `--config` | `-c` | `~/.config/prx/config.toml` | Ausgabepfad der Konfigurationsdatei |
| `--force` | `-f` | `false` | Vorhandene Konfigurationsdatei überschreiben |
| `--non-interactive` | | `false` | Nicht-interaktiver Modus (erfordert `--provider` und Umgebungsvariablen für Schlüssel) |

### Assistenten-Schritte

Der interaktive Assistent führt Sie durch folgende Schritte:

1. **Anbieterauswahl** -- wählen Sie Ihren primären LLM-Anbieter (Anthropic, OpenAI, Ollama usw.)
2. **API-Schlüssel-Konfiguration** -- geben Sie Ihren API-Schlüssel ein und validieren Sie ihn
3. **Modellauswahl** -- wählen Sie ein Standardmodell vom gewählten Anbieter
4. **Kanaleinrichtung** (optional) -- konfigurieren Sie einen oder mehrere Messaging-Kanäle
5. **Gedächtnis-Backend** -- wählen Sie, wo der Gesprächsspeicher gespeichert wird (Markdown, SQLite, PostgreSQL)
6. **Sicherheit** -- richten Sie Pairing-Code und Sandbox-Einstellungen ein
7. **Konfigurationsprüfung** -- Vorschau der generierten Konfiguration und Bestätigung

### Beispiele

```bash
# Vollständiger interaktiver Assistent
prx onboard

# Schnelleinrichtung mit Anthropic
prx onboard --quick --provider anthropic

# Nicht-interaktiv (API-Schlüssel aus Umgebung)
export ANTHROPIC_API_KEY="sk-ant-..."
prx onboard --non-interactive --provider anthropic

# Konfiguration in benutzerdefinierten Pfad schreiben
prx onboard --config /etc/prx/config.toml

# Assistenten erneut ausführen (vorhandene Konfiguration überschreiben)
prx onboard --force
```

### Schnellmodus

Der Schnellmodus (`--quick`) überspringt optionale Schritte und verwendet sinnvolle Standardwerte:

- Gedächtnis-Backend: SQLite
- Sicherheit: Sandbox aktiviert, kein Pairing erforderlich
- Kanäle: keine (später mit `prx channel add` hinzufügen)
- Evolution: deaktiviert (später in der Konfiguration aktivieren)

Dies ist der schnellste Weg zu einer funktionierenden Konfiguration:

```bash
prx onboard --quick --provider ollama
```

### Nach der Einrichtung

Nach Abschluss der Einrichtung können Sie:

```bash
# Konfiguration überprüfen
prx doctor

# Chat starten
prx chat

# Weitere Kanäle hinzufügen
prx channel add

# Vollständigen Daemon starten
prx daemon
```

### Verwandte Themen

- [Erste Schritte](/de/prx/getting-started/quickstart) -- Schnellstartanleitung
- [Konfigurationsübersicht](/de/prx/config/) -- Konfigurationsdateiformat und Optionen
- [prx config](#config) -- Konfiguration nach der Ersteinrichtung ändern
- [prx channel](#channel) -- Kanäle nach der Einrichtung hinzufügen

---

## prx agent {#agent}

Führt eine einzelne LLM-Interaktion aus. Der Agent verarbeitet einen Prompt, gibt die Antwort zurück und beendet sich. Konzipiert für Skripte, Piping und Integration mit anderen Werkzeugen.

### Verwendung

```bash
prx agent [OPTIONS] [PROMPT]
```

Wird `PROMPT` weggelassen, wird die Eingabe von stdin gelesen.

### Optionen

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--provider` | `-P` | Konfigurationsstandard | Zu verwendender LLM-Anbieter |
| `--model` | `-m` | Anbieterstandard | Modellbezeichner |
| `--system` | `-s` | | Benutzerdefinierter System-Prompt |
| `--file` | `-f` | | Datei an den Prompt-Kontext anhängen |
| `--no-tools` | | `false` | Werkzeugverwendung deaktivieren |
| `--no-memory` | | `false` | Gedächtnis-Lesen und -Schreiben deaktivieren |
| `--json` | `-j` | `false` | Rohe JSON-Antwort ausgeben |
| `--temperature` | `-t` | Anbieterstandard | Sampling-Temperatur (0.0 - 2.0) |
| `--max-tokens` | | Anbieterstandard | Maximale Antwort-Token |
| `--timeout` | | `120` | Zeitlimit in Sekunden |

### Beispiele

```bash
# Einfache Frage
prx agent "What is the capital of France?"

# Inhalt zur Analyse weiterleiten
cat error.log | prx agent "Summarize these errors"

# Datei anhängen
prx agent -f report.pdf "Summarize the key findings"

# Bestimmtes Modell verwenden
prx agent -P anthropic -m claude-sonnet-4-20250514 "Explain quantum entanglement"

# JSON-Ausgabe für Skripte
prx agent --json "List 5 programming languages" | jq '.content'

# Mit anderen Befehlen verketten
git diff HEAD~1 | prx agent "Write a commit message for this diff"
```

### Stdin vs. Argument

Der Prompt kann als Positionsargument oder über stdin bereitgestellt werden. Wenn beides vorhanden ist, werden sie zusammengefügt (stdin-Inhalt zuerst, dann das Argument als Anweisung).

```bash
# Nur Argument
prx agent "Hello"

# Nur stdin
echo "Hello" | prx agent

# Beides: stdin als Kontext, Argument als Anweisung
cat data.csv | prx agent "Find anomalies in this dataset"
```

### Dateianhänge

Das `--file`-Flag fügt Dateiinhalt zum Prompt-Kontext hinzu. Mehrere Dateien können angehängt werden:

```bash
prx agent -f src/main.rs -f src/lib.rs "Review this code for bugs"
```

Unterstützte Dateitypen umfassen Textdateien, PDFs, Bilder (für Modelle mit Bilderkennung) und gängige Dokumentformate.

### Exit-Codes

| Code | Bedeutung |
|------|-----------|
| `0` | Erfolg |
| `1` | Allgemeiner Fehler (ungültige Konfiguration, Netzwerkfehler) |
| `2` | Zeitlimit überschritten |
| `3` | Anbieterfehler (Ratenbegrenzung, Authentifizierungsfehler) |

### Verwandte Themen

- [prx chat](#chat) -- interaktiver Mehrrunden-Chat
- [Anbieterübersicht](/de/prx/providers/) -- unterstützte LLM-Anbieter
- [Werkzeugübersicht](/de/prx/tools/) -- verfügbare Werkzeuge während der Agent-Ausführung

---

## prx chat {#chat}

Startet eine interaktive Chat-Sitzung im Terminal mit Streaming-Antworten, Gesprächsverlauf und vollem Werkzeugzugriff.

### Verwendung

```bash
prx chat [OPTIONS]
```

### Optionen

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--provider` | `-P` | Konfigurationsstandard | Zu verwendender LLM-Anbieter (z.B. `anthropic`, `openai`, `ollama`) |
| `--model` | `-m` | Anbieterstandard | Modellbezeichner (z.B. `claude-sonnet-4-20250514`, `gpt-4o`) |
| `--system` | `-s` | | Benutzerdefinierter System-Prompt (überschreibt Konfiguration) |
| `--session` | `-S` | neue Sitzung | Benannte Sitzung fortsetzen |
| `--no-tools` | | `false` | Werkzeugverwendung für diese Sitzung deaktivieren |
| `--no-memory` | | `false` | Gedächtnis-Lesen und -Schreiben deaktivieren |
| `--no-stream` | | `false` | Auf vollständige Antwort warten statt Streaming |
| `--max-turns` | | unbegrenzt | Maximale Gesprächsrunden vor automatischem Beenden |
| `--temperature` | `-t` | Anbieterstandard | Sampling-Temperatur (0.0 - 2.0) |

### Interaktive Steuerung

Innerhalb der Chat-Sitzung stehen folgende Tastenkombinationen zur Verfügung:

| Taste | Aktion |
|-------|--------|
| `Enter` | Nachricht senden |
| `Shift+Enter` oder `\` dann `Enter` | Neue Zeile (mehrzeilige Eingabe) |
| `Hoch` / `Runter` | Nachrichtenverlauf durchblättern |
| `Ctrl+C` | Aktuelle Generierung abbrechen |
| `Ctrl+D` | Chat-Sitzung beenden |
| `Ctrl+L` | Bildschirm löschen |

### Schrägstrich-Befehle

Geben Sie diese Befehle direkt in die Chat-Eingabe ein:

| Befehl | Beschreibung |
|--------|-------------|
| `/help` | Verfügbare Befehle anzeigen |
| `/model <Name>` | Modell während der Sitzung wechseln |
| `/provider <Name>` | Anbieter während der Sitzung wechseln |
| `/system <Prompt>` | System-Prompt aktualisieren |
| `/clear` | Gesprächsverlauf löschen |
| `/save [Name]` | Aktuelle Sitzung speichern |
| `/load <Name>` | Gespeicherte Sitzung laden |
| `/sessions` | Gespeicherte Sitzungen auflisten |
| `/tools` | Verfügbare Werkzeuge auflisten |
| `/exit` | Chat beenden |

### Beispiele

```bash
# Mit Standardeinstellungen starten
prx chat

# Bestimmtes Modell verwenden
prx chat --provider anthropic --model claude-sonnet-4-20250514

# Vorherige Sitzung fortsetzen
prx chat --session project-planning

# Schnelle Frage mit lokalem Modell
prx chat --provider ollama --model llama3

# Auf 10 Runden begrenzen (nützlich für skriptgesteuerte Workflows)
prx chat --max-turns 10
```

### Sitzungsverwaltung

Chat-Sitzungen werden beim Beenden automatisch gespeichert. Jede Sitzung zeichnet auf:

- Gesprächsnachrichten (Benutzer + Assistent)
- Werkzeugaufrufe und Ergebnisse
- Verwendeter Anbieter und Modell
- Zeitstempel und Dauer

Sitzungen werden im PRX-Datenverzeichnis gespeichert (standardmäßig `~/.local/share/prx/sessions/`).

```bash
# Alle Sitzungen auflisten
prx chat --session ""  # leerer Name listet Sitzungen auf

# Nach Name fortsetzen
prx chat --session my-project
```

### Mehrzeilige Eingabe

Für längere Prompts verwenden Sie den mehrzeiligen Modus. Drücken Sie `Shift+Enter`, um eine neue Zeile einzufügen, ohne zu senden. Die Eingabeaufforderung wechselt von `>` zu `...`, um anzuzeigen, dass Sie sich im mehrzeiligen Modus befinden.

Alternativ können Sie Eingaben aus einer Datei weiterleiten:

```bash
# Der Chat öffnet sich weiterhin interaktiv, mit dem Dateiinhalt als erste Nachricht
prx chat < prompt.txt
```

### Anbieter- und Modell-Überschreibung

Die Flags `--provider` und `--model` überschreiben die Standardwerte aus Ihrer Konfigurationsdatei für die Dauer der Sitzung. Sie können auch während der Sitzung mit Schrägstrich-Befehlen wechseln.

```bash
# Mit OpenAI starten, während des Gesprächs zu Anthropic wechseln
prx chat --provider openai
# Im Chat: /provider anthropic
# Im Chat: /model claude-sonnet-4-20250514
```

### Verwandte Themen

- [prx agent](#agent) -- nicht-interaktiver Einzelabfragemodus
- [Anbieterübersicht](/de/prx/providers/) -- unterstützte LLM-Anbieter
- [Gedächtnisübersicht](/de/prx/memory/) -- wie Gedächtnis in Gesprächen funktioniert
- [Werkzeugübersicht](/de/prx/tools/) -- verfügbare Werkzeuge während des Chats

---

## prx daemon {#daemon}

Startet die vollständige PRX-Laufzeit. Der Daemon-Prozess verwaltet alle langlebigen Subsysteme: das HTTP/WebSocket-Gateway, Messaging-Kanalverbindungen, den Cron-Scheduler und die Selbstentwicklungs-Engine.

### Verwendung

```bash
prx daemon [OPTIONS]
```

### Optionen

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Pfad zur Konfigurationsdatei |
| `--port` | `-p` | `3120` | Gateway-Lauschport |
| `--host` | `-H` | `127.0.0.1` | Gateway-Bindungsadresse |
| `--log-level` | `-l` | `info` | Log-Ausführlichkeit: `trace`, `debug`, `info`, `warn`, `error` |
| `--no-evolution` | | `false` | Selbstentwicklungs-Engine deaktivieren |
| `--no-cron` | | `false` | Cron-Scheduler deaktivieren |
| `--no-gateway` | | `false` | HTTP/WS-Gateway deaktivieren |
| `--pid-file` | | | PID in die angegebene Datei schreiben |

### Was der Daemon startet

Beim Start initialisiert `prx daemon` die folgenden Subsysteme in dieser Reihenfolge:

1. **Konfigurationslader** -- liest und validiert die Konfigurationsdatei
2. **Gedächtnis-Backend** -- verbindet sich mit dem konfigurierten Gedächtnisspeicher (Markdown, SQLite oder PostgreSQL)
3. **Gateway-Server** -- startet den HTTP/WebSocket-Server auf dem konfigurierten Host und Port
4. **Kanalmanager** -- verbindet alle aktivierten Messaging-Kanäle (Telegram, Discord, Slack usw.)
5. **Cron-Scheduler** -- lädt und aktiviert geplante Aufgaben
6. **Selbstentwicklungs-Engine** -- startet die L1/L2/L3-Entwicklungspipeline (falls aktiviert)

### Beispiele

```bash
# Mit Standardeinstellungen starten
prx daemon

# An alle Schnittstellen auf Port 8080 binden
prx daemon --host 0.0.0.0 --port 8080

# Mit Debug-Logging starten
prx daemon --log-level debug

# Ohne Evolution starten (nützlich zum Debuggen)
prx daemon --no-evolution

# Benutzerdefinierte Konfigurationsdatei verwenden
prx daemon --config /etc/prx/production.toml
```

### Signale

Der Daemon reagiert auf Unix-Signale zur Laufzeitsteuerung:

| Signal | Verhalten |
|--------|-----------|
| `SIGHUP` | Konfigurationsdatei neu laden ohne Neustart. Kanäle und Cron-Aufgaben werden mit der neuen Konfiguration abgeglichen. |
| `SIGTERM` | Ordnungsgemäßes Herunterfahren. Beendet laufende Anfragen, trennt Kanäle sauber und schreibt ausstehende Gedächtniseinträge. |
| `SIGINT` | Wie `SIGTERM` (Ctrl+C). |

```bash
# Konfiguration ohne Neustart neu laden
kill -HUP $(cat /var/run/prx.pid)

# Ordnungsgemäßes Herunterfahren
kill -TERM $(cat /var/run/prx.pid)
```

### Als systemd-Dienst ausführen

Die empfohlene Methode, den Daemon in der Produktion auszuführen, ist über systemd. Verwenden Sie [`prx service install`](#service), um die Unit-Datei automatisch zu generieren und zu installieren, oder erstellen Sie eine manuell:

```ini
[Unit]
Description=PRX AI Agent Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/prx daemon --config /etc/prx/config.toml
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
User=prx
Group=prx
RuntimeDirectory=prx
StateDirectory=prx

# Härtung
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/prx /var/log/prx

[Install]
WantedBy=multi-user.target
```

```bash
# Dienst installieren und starten
prx service install
prx service start

# Oder manuell
sudo systemctl enable --now prx
```

### Logging

Der Daemon loggt standardmäßig nach stderr. In einer systemd-Umgebung werden Logs vom Journal erfasst:

```bash
# Daemon-Logs verfolgen
journalctl -u prx -f

# Logs der letzten Stunde anzeigen
journalctl -u prx --since "1 hour ago"
```

Aktivieren Sie strukturiertes JSON-Logging durch Hinzufügen von `log_format = "json"` in der Konfigurationsdatei zur Integration mit Log-Aggregatoren.

### Gesundheitscheck

Während der Daemon läuft, verwenden Sie [`prx doctor`](#doctor) oder fragen Sie den Gateway-Gesundheitsendpunkt ab:

```bash
# CLI-Diagnose
prx doctor

# HTTP-Gesundheitsendpunkt
curl http://127.0.0.1:3120/health
```

### Verwandte Themen

- [prx gateway](#gateway) -- eigenständiges Gateway ohne Kanäle oder Cron
- [prx service](#service) -- systemd/OpenRC-Dienstverwaltung
- [prx doctor](#doctor) -- Daemon-Diagnose
- [Konfigurationsübersicht](/de/prx/config/) -- Konfigurationsdateireferenz
- [Selbstentwicklungsübersicht](/de/prx/self-evolution/) -- Details zur Entwicklungs-Engine

---

## prx gateway {#gateway}

Startet den HTTP/WebSocket-Gateway-Server als eigenständigen Prozess. Anders als [`prx daemon`](#daemon) startet dieser Befehl nur das Gateway -- keine Kanäle, keinen Cron-Scheduler und keine Entwicklungs-Engine.

Dies ist nützlich für Bereitstellungen, bei denen Sie die PRX-API verfügbar machen möchten, ohne den vollständigen Daemon, oder wenn Sie Kanäle und Scheduling als separate Prozesse ausführen.

### Verwendung

```bash
prx gateway [OPTIONS]
```

### Optionen

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Pfad zur Konfigurationsdatei |
| `--port` | `-p` | `3120` | Lauschport |
| `--host` | `-H` | `127.0.0.1` | Bindungsadresse |
| `--log-level` | `-l` | `info` | Log-Ausführlichkeit: `trace`, `debug`, `info`, `warn`, `error` |
| `--cors-origin` | | `*` | Erlaubte CORS-Ursprünge (kommagetrennt) |
| `--tls-cert` | | | Pfad zur TLS-Zertifikatsdatei |
| `--tls-key` | | | Pfad zur TLS-Privatschlüsseldatei |

### Endpunkte

Das Gateway stellt folgende Endpunktgruppen bereit:

| Pfad | Methode | Beschreibung |
|------|---------|-------------|
| `/health` | GET | Gesundheitscheck (gibt `200 OK` zurück) |
| `/api/v1/chat` | POST | Chat-Nachricht senden |
| `/api/v1/chat/stream` | POST | Chat-Nachricht senden (Streaming SSE) |
| `/api/v1/sessions` | GET, POST | Sitzungsverwaltung |
| `/api/v1/sessions/:id` | GET, DELETE | Einzelne Sitzungsoperationen |
| `/api/v1/tools` | GET | Verfügbare Werkzeuge auflisten |
| `/api/v1/memory` | GET, POST | Gedächtnisoperationen |
| `/ws` | WS | WebSocket-Endpunkt für Echtzeitkommunikation |
| `/webhooks/:channel` | POST | Eingehender Webhook-Empfänger für Kanäle |

Siehe [Gateway HTTP-API](/de/prx/gateway/#http-api) und [Gateway WebSocket](/de/prx/gateway/#websocket) für die vollständige API-Dokumentation.

### Beispiele

```bash
# Auf Standardport starten
prx gateway

# An alle Schnittstellen auf Port 8080 binden
prx gateway --host 0.0.0.0 --port 8080

# Mit TLS
prx gateway --tls-cert /etc/prx/cert.pem --tls-key /etc/prx/key.pem

# CORS einschränken
prx gateway --cors-origin "https://app.example.com,https://admin.example.com"

# Debug-Logging
prx gateway --log-level debug
```

### Hinter einem Reverse-Proxy

In der Produktion platzieren Sie das Gateway hinter einem Reverse-Proxy (Nginx, Caddy usw.) für TLS-Terminierung und Lastverteilung:

```
# Caddy-Beispiel
api.example.com {
    reverse_proxy localhost:3120
}
```

```nginx
# Nginx-Beispiel
server {
    listen 443 ssl;
    server_name api.example.com;

    location / {
        proxy_pass http://127.0.0.1:3120;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

### Signale

| Signal | Verhalten |
|--------|-----------|
| `SIGHUP` | Konfiguration neu laden |
| `SIGTERM` | Ordnungsgemäßes Herunterfahren (beendet laufende Anfragen) |

### Verwandte Themen

- [prx daemon](#daemon) -- vollständige Laufzeit (Gateway + Kanäle + Cron + Evolution)
- [Gateway-Übersicht](/de/prx/gateway/) -- Gateway-Architektur
- [Gateway HTTP-API](/de/prx/gateway/#http-api) -- REST-API-Referenz
- [Gateway WebSocket](/de/prx/gateway/#websocket) -- WebSocket-Protokoll

---

## prx channel {#channel}

Verwalten Sie die Messaging-Kanäle, mit denen sich PRX verbindet. Kanäle sind die Brücken zwischen Messaging-Plattformen (Telegram, Discord, Slack usw.) und der PRX-Agent-Laufzeit.

### Verwendung

```bash
prx channel <UNTERBEFEHL> [OPTIONS]
```

### Unterbefehle

#### `prx channel list`

Alle konfigurierten Kanäle und deren aktuellen Status auflisten.

```bash
prx channel list [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--json` | `-j` | `false` | Ausgabe als JSON |
| `--verbose` | `-v` | `false` | Detaillierte Verbindungsinformationen anzeigen |

**Beispielausgabe:**

```
 Name         Type       Status      Uptime
 telegram-main  telegram   connected   3d 14h
 discord-dev    discord    connected   3d 14h
 slack-team     slack      error       --
 cli            cli        stopped     --
```

#### `prx channel add`

Neue Kanalkonfiguration interaktiv oder über Flags hinzufügen.

```bash
prx channel add [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--type` | `-t` | | Kanaltyp (z.B. `telegram`, `discord`, `slack`) |
| `--name` | `-n` | automatisch generiert | Anzeigename für den Kanal |
| `--token` | | | Bot-Token oder API-Schlüssel |
| `--enabled` | | `true` | Kanal sofort aktivieren |
| `--interactive` | `-i` | `true` | Interaktiven Assistenten verwenden |

```bash
# Interaktiver Modus (geführte Eingabeaufforderungen)
prx channel add

# Nicht-interaktiv mit Flags
prx channel add --type telegram --name my-bot --token "123456:ABC-DEF"
```

#### `prx channel remove`

Kanalkonfiguration entfernen.

```bash
prx channel remove <NAME> [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--force` | `-f` | `false` | Bestätigungsaufforderung überspringen |

```bash
prx channel remove slack-team
prx channel remove slack-team --force
```

#### `prx channel start`

Einen bestimmten Kanal starten (oder neu starten), ohne den Daemon neu zu starten.

```bash
prx channel start <NAME>
```

```bash
# Einen fehlerhaften Kanal neu starten
prx channel start slack-team
```

Dieser Befehl sendet eine Steuernachricht an den laufenden Daemon. Der Daemon muss laufen, damit dieser Befehl funktioniert.

#### `prx channel doctor`

Diagnose der Kanalverbindungen ausführen. Prüft Token-Gültigkeit, Netzwerkverbindung, Webhook-URLs und Berechtigungen.

```bash
prx channel doctor [NAME]
```

Wird `NAME` weggelassen, werden alle Kanäle geprüft.

```bash
# Alle Kanäle prüfen
prx channel doctor

# Bestimmten Kanal prüfen
prx channel doctor telegram-main
```

**Beispielausgabe:**

```
 telegram-main
   Token valid ...................... OK
   API reachable ................... OK
   Webhook URL configured ......... OK
   Bot permissions ................. OK (read, send, edit, delete)

 slack-team
   Token valid ...................... OK
   API reachable ................... FAIL (timeout after 5s)
   Suggestion: Check network connectivity or Slack API status
```

### Beispiele

```bash
# Vollständiger Workflow: hinzufügen, überprüfen, starten
prx channel add --type discord --name dev-server --token "MTIz..."
prx channel doctor dev-server
prx channel start dev-server

# Kanäle als JSON für Skripte auflisten
prx channel list --json | jq '.[] | select(.status == "error")'
```

### Verwandte Themen

- [Kanalübersicht](/de/prx/channels/) -- ausführliche Kanaldokumentation
- [prx daemon](#daemon) -- der Daemon, der Kanalverbindungen ausführt
- [prx doctor](#doctor) -- vollständige Systemdiagnose einschließlich Kanälen

---

## prx cron {#cron}

Verwaltet geplante Aufgaben, die auf dem PRX-Cron-Scheduler ausgeführt werden. Cron-Aufgaben können LLM-Prompts, Shell-Befehle oder Werkzeugaufrufe nach einem definierten Zeitplan ausführen.

### Verwendung

```bash
prx cron <UNTERBEFEHL> [OPTIONS]
```

### Unterbefehle

#### `prx cron list`

Alle konfigurierten Cron-Aufgaben und deren Status auflisten.

```bash
prx cron list [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--json` | `-j` | `false` | Ausgabe als JSON |
| `--verbose` | `-v` | `false` | Vollständige Aufgabendetails einschließlich Zeitplanausdruck anzeigen |

**Beispielausgabe:**

```
 ID   Name               Schedule       Status    Last Run           Next Run
 1    daily-summary      0 9 * * *      active    2026-03-20 09:00   2026-03-21 09:00
 2    backup-memory      0 */6 * * *    active    2026-03-21 06:00   2026-03-21 12:00
 3    weekly-report      0 10 * * 1     paused    2026-03-17 10:00   --
```

#### `prx cron add`

Neue Cron-Aufgabe hinzufügen.

```bash
prx cron add [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--name` | `-n` | erforderlich | Aufgabenname |
| `--schedule` | `-s` | erforderlich | Cron-Ausdruck (5 oder 6 Felder) |
| `--prompt` | `-p` | | Auszuführender LLM-Prompt |
| `--command` | `-c` | | Auszuführender Shell-Befehl |
| `--channel` | | | Kanal, an den die Ausgabe gesendet wird |
| `--provider` | `-P` | Konfigurationsstandard | LLM-Anbieter für Prompt-Aufgaben |
| `--model` | `-m` | Anbieterstandard | Modell für Prompt-Aufgaben |
| `--enabled` | | `true` | Aufgabe sofort aktivieren |

Entweder `--prompt` oder `--command` muss angegeben werden.

```bash
# Tägliche Zusammenfassung planen
prx cron add \
  --name "daily-summary" \
  --schedule "0 9 * * *" \
  --prompt "Summarize the most important news today" \
  --channel telegram-main

# Backup-Befehl planen
prx cron add \
  --name "backup-memory" \
  --schedule "0 */6 * * *" \
  --command "prx memory export --format json > /backup/memory-$(date +%Y%m%d%H%M).json"

# Wöchentlicher Bericht jeden Montag um 10 Uhr
prx cron add \
  --name "weekly-report" \
  --schedule "0 10 * * 1" \
  --prompt "Generate a weekly activity report from memory" \
  --channel slack-team
```

#### `prx cron remove`

Cron-Aufgabe nach ID oder Name entfernen.

```bash
prx cron remove <ID|NAME> [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--force` | `-f` | `false` | Bestätigungsaufforderung überspringen |

```bash
prx cron remove daily-summary
prx cron remove 1 --force
```

#### `prx cron pause`

Cron-Aufgabe pausieren. Die Aufgabe bleibt konfiguriert, wird aber erst nach Fortsetzen wieder ausgeführt.

```bash
prx cron pause <ID|NAME>
```

```bash
prx cron pause weekly-report
```

#### `prx cron resume`

Pausierte Cron-Aufgabe fortsetzen.

```bash
prx cron resume <ID|NAME>
```

```bash
prx cron resume weekly-report
```

### Cron-Ausdruck-Format

PRX verwendet standardmäßige 5-Feld-Cron-Ausdrücke:

```
 ┌───────── Minute (0-59)
 │ ┌───────── Stunde (0-23)
 │ │ ┌───────── Tag des Monats (1-31)
 │ │ │ ┌───────── Monat (1-12)
 │ │ │ │ ┌───────── Wochentag (0-7, 0 und 7 = Sonntag)
 │ │ │ │ │
 * * * * *
```

Gängige Beispiele:

| Ausdruck | Beschreibung |
|----------|-------------|
| `0 9 * * *` | Jeden Tag um 9:00 Uhr |
| `*/15 * * * *` | Alle 15 Minuten |
| `0 */6 * * *` | Alle 6 Stunden |
| `0 10 * * 1` | Jeden Montag um 10:00 Uhr |
| `0 0 1 * *` | Am ersten Tag jedes Monats um Mitternacht |

### Verwandte Themen

- [Scheduling-Übersicht](/de/prx/cron/) -- Cron-Architektur und Heartbeat
- [Cron-Aufgaben](/de/prx/cron/#tasks) -- Aufgabentypen und Ausführungsdetails
- [prx daemon](#daemon) -- der Daemon, der den Cron-Scheduler ausführt

---

## prx evolution {#evolution}

Untersuchen und steuern Sie die Selbstentwicklungs-Engine. PRX unterstützt drei Stufen autonomer Entwicklung: L1 (Gedächtnis), L2 (Prompts) und L3 (Strategien). Dieser Befehl ermöglicht es Ihnen, den Entwicklungsstatus zu prüfen, den Verlauf einzusehen, die Konfiguration zu aktualisieren und manuelle Entwicklungszyklen auszulösen.

### Verwendung

```bash
prx evolution <UNTERBEFEHL> [OPTIONS]
```

### Unterbefehle

#### `prx evolution status`

Aktuellen Zustand der Entwicklungs-Engine anzeigen.

```bash
prx evolution status [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--json` | `-j` | `false` | Ausgabe als JSON |

**Beispielausgabe:**

```
 Evolution Engine Status
 ───────────────────────
 Engine:    running
 L1 Memory:    enabled   (last: 2h ago, next: in 4h)
 L2 Prompt:    enabled   (last: 1d ago, next: in 23h)
 L3 Strategy:  disabled
 Total cycles: 142
 Rollbacks:    3
```

#### `prx evolution history`

Entwicklungsverlaufsprotokoll anzeigen.

```bash
prx evolution history [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--limit` | `-n` | `20` | Anzahl der anzuzeigenden Einträge |
| `--level` | `-l` | alle | Nach Stufe filtern: `l1`, `l2`, `l3` |
| `--json` | `-j` | `false` | Ausgabe als JSON |

```bash
# Letzte 10 L2-Entwicklungen anzeigen
prx evolution history --limit 10 --level l2
```

**Beispielausgabe:**

```
 Time                Level  Action                          Status
 2026-03-21 08:00    L1     memory consolidation            success
 2026-03-20 20:00    L1     memory consolidation            success
 2026-03-20 09:00    L2     prompt refinement (system)      success
 2026-03-19 14:22    L2     prompt refinement (tool-use)    rolled back
```

#### `prx evolution config`

Entwicklungskonfiguration anzeigen oder aktualisieren.

```bash
prx evolution config [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--set` | | | Konfigurationswert setzen (z.B. `--set l1.enabled=true`) |
| `--json` | `-j` | `false` | Ausgabe als JSON |

```bash
# Aktuelle Konfiguration anzeigen
prx evolution config

# L3-Strategieentwicklung aktivieren
prx evolution config --set l3.enabled=true

# L1-Intervall auf 2 Stunden setzen
prx evolution config --set l1.interval=7200
```

#### `prx evolution trigger`

Entwicklungszyklus manuell auslösen.

```bash
prx evolution trigger [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--level` | `-l` | `l1` | Auszulösende Entwicklungsstufe: `l1`, `l2`, `l3` |
| `--dry-run` | | `false` | Entwicklung in der Vorschau anzeigen, ohne Änderungen anzuwenden |

```bash
# L1-Gedächtnisentwicklung auslösen
prx evolution trigger --level l1

# L2-Prompt-Entwicklung in der Vorschau anzeigen
prx evolution trigger --level l2 --dry-run
```

### Entwicklungsstufen

| Stufe | Ziel | Beschreibung |
|-------|------|-------------|
| **L1** | Gedächtnis | Konsolidiert, dedupliziert und organisiert Gedächtniseinträge |
| **L2** | Prompts | Verfeinert System-Prompts und Werkzeugnutzungsanweisungen basierend auf Interaktionsmustern |
| **L3** | Strategien | Passt übergeordnete Verhaltensstrategien an (erfordert explizites Opt-in) |

Alle Entwicklungsänderungen sind reversibel. Die Engine pflegt einen Rollback-Verlauf und setzt Änderungen automatisch zurück, die zu verschlechterter Leistung führen.

### Verwandte Themen

- [Selbstentwicklungsübersicht](/de/prx/self-evolution/) -- Architektur und Konzepte
- [L1: Gedächtnisentwicklung](/de/prx/self-evolution/#l1-memory) -- Details zur Gedächtniskonsolidierung
- [L2: Prompt-Entwicklung](/de/prx/self-evolution/#l2-prompt) -- Prompt-Verfeinerungspipeline
- [L3: Strategieentwicklung](/de/prx/self-evolution/#l3-strategy) -- Strategieanpassung
- [Entwicklungssicherheit](/de/prx/self-evolution/pipeline#safety) -- Rollback- und Sicherheitsmechanismen

---

## prx auth {#auth}

Verwaltet OAuth-Authentifizierungsprofile. PRX verwendet OAuth2-Flows für Anbieter und Dienste, die diese unterstützen (GitHub Copilot, Google Gemini usw.). Authentifizierungsprofile speichern Token sicher im PRX-Schlüsselspeicher.

### Verwendung

```bash
prx auth <UNTERBEFEHL> [OPTIONS]
```

### Unterbefehle

#### `prx auth login`

Bei einem Anbieter oder Dienst authentifizieren.

```bash
prx auth login [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--provider` | `-P` | | Anbieter für die Authentifizierung (z.B. `github-copilot`, `google-gemini`) |
| `--profile` | | `default` | Benanntes Profil für mehrere Konten |
| `--browser` | | `true` | Browser für OAuth-Flow öffnen |
| `--device-code` | | `false` | Device-Code-Flow verwenden (für Umgebungen ohne Bildschirm) |

```bash
# Bei GitHub Copilot anmelden
prx auth login --provider github-copilot

# Device-Code-Flow (kein Browser)
prx auth login --provider github-copilot --device-code

# Mit benanntem Profil anmelden
prx auth login --provider google-gemini --profile work
```

Der Anmeldeablauf:

1. PRX öffnet einen Browser (oder zeigt einen Device-Code an) für die OAuth-Zustimmungsseite des Anbieters
2. Sie autorisieren PRX im Browser
3. PRX empfängt und speichert sicher die Zugangs- und Aktualisierungstoken
4. Das Token wird automatisch für nachfolgende API-Aufrufe verwendet

#### `prx auth refresh`

Abgelaufenes Zugangstoken manuell erneuern.

```bash
prx auth refresh [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--provider` | `-P` | alle | Zu erneuernder Anbieter (erneuert alle, wenn weggelassen) |
| `--profile` | | `default` | Zu erneuerndes benanntes Profil |

```bash
# Alle Anbieter-Token erneuern
prx auth refresh

# Bestimmten Anbieter erneuern
prx auth refresh --provider github-copilot
```

::: tip
Die Token-Erneuerung erfolgt während des normalen Betriebs automatisch. Verwenden Sie diesen Befehl nur bei der Fehlerbehebung von Authentifizierungsproblemen.
:::

#### `prx auth logout`

Gespeicherte Zugangsdaten für einen Anbieter entfernen.

```bash
prx auth logout [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--provider` | `-P` | | Anbieter zum Abmelden (erforderlich) |
| `--profile` | | `default` | Benanntes Profil zum Abmelden |
| `--all` | | `false` | Von allen Anbietern und Profilen abmelden |

```bash
# Von GitHub Copilot abmelden
prx auth logout --provider github-copilot

# Von allem abmelden
prx auth logout --all
```

### Authentifizierungsprofile

Profile ermöglichen mehrere Konten für denselben Anbieter. Dies ist nützlich, wenn Sie separate Arbeits- und Privatkonten haben.

```bash
# Mit zwei verschiedenen Google-Konten anmelden
prx auth login --provider google-gemini --profile personal
prx auth login --provider google-gemini --profile work

# Bestimmtes Profil im Chat verwenden
prx chat --provider google-gemini  # verwendet "default"-Profil
```

Setzen Sie das aktive Profil pro Anbieter in der Konfigurationsdatei:

```toml
[providers.google-gemini]
auth_profile = "work"
```

### Token-Speicherung

Token werden mit der ChaCha20-Poly1305-Chiffre verschlüsselt und im PRX-Schlüsselspeicher unter `~/.local/share/prx/secrets/` gespeichert. Der Verschlüsselungsschlüssel wird aus der Maschinenidentität abgeleitet.

### Verwandte Themen

- [Authentifizierungsübersicht](/de/prx/auth/) -- Authentifizierungsarchitektur
- [OAuth2-Flow](/de/prx/auth/#oauth2) -- Detaillierte OAuth2-Flow-Dokumentation
- [Authentifizierungsprofile](/de/prx/auth/#profiles) -- Profilverwaltung
- [Schlüsselspeicher](/de/prx/security/#secrets) -- Wie Token sicher gespeichert werden

---

## prx config {#config}

PRX-Konfigurationsdatei lesen, schreiben, validieren und transformieren, ohne TOML von Hand zu bearbeiten.

### Verwendung

```bash
prx config <UNTERBEFEHL> [OPTIONS]
```

### Unterbefehle

#### `prx config get`

Konfigurationswert über seinen Punktpfad auslesen.

```bash
prx config get <KEY> [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Konfigurationsdateipfad |
| `--json` | `-j` | `false` | Wert als JSON ausgeben |

```bash
# Standardanbieter abrufen
prx config get providers.default

# Gateway-Port abrufen
prx config get gateway.port

# Gesamten Abschnitt als JSON abrufen
prx config get providers --json
```

#### `prx config set`

Konfigurationswert setzen.

```bash
prx config set <KEY> <VALUE> [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Konfigurationsdateipfad |

```bash
# Standardanbieter ändern
prx config set providers.default "anthropic"

# Gateway-Port ändern
prx config set gateway.port 8080

# Boolean setzen
prx config set evolution.l1.enabled true

# Verschachtelten Wert setzen
prx config set providers.anthropic.default_model "claude-sonnet-4-20250514"
```

#### `prx config schema`

Vollständiges Konfigurations-JSON-Schema ausgeben. Nützlich für Editor-Autovervollständigung und Validierung.

```bash
prx config schema [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--output` | `-o` | stdout | Schema in eine Datei schreiben |
| `--format` | | `json` | Ausgabeformat: `json` oder `yaml` |

```bash
# Schema nach stdout ausgeben
prx config schema

# Schema für Editor-Integration speichern
prx config schema --output ~/.config/prx/schema.json
```

#### `prx config split`

Monolithische Konfigurationsdatei in separate Dateien pro Abschnitt aufteilen. Dies erstellt ein Konfigurationsverzeichnis mit separaten Dateien für Anbieter, Kanäle, Cron usw.

```bash
prx config split [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Quell-Konfigurationsdatei |
| `--output-dir` | `-o` | `~/.config/prx/config.d/` | Ausgabeverzeichnis |

```bash
prx config split

# Ergebnis:
# ~/.config/prx/config.d/
#   providers.toml
#   channels.toml
#   cron.toml
#   memory.toml
#   evolution.toml
#   gateway.toml
#   security.toml
```

#### `prx config merge`

Aufgeteiltes Konfigurationsverzeichnis wieder in eine einzelne Datei zusammenführen.

```bash
prx config merge [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--input-dir` | `-i` | `~/.config/prx/config.d/` | Quellverzeichnis |
| `--output` | `-o` | `~/.config/prx/config.toml` | Ausgabedatei |
| `--force` | `-f` | `false` | Vorhandene Ausgabedatei überschreiben |

```bash
prx config merge --output /etc/prx/config.toml --force
```

### Beispiele

```bash
# Schnelle Konfigurationsinspektion
prx config get .  # gesamte Konfiguration ausgeben

# Anbieterschlüssel aktualisieren
prx config set providers.anthropic.api_key "sk-ant-..."

# Schema für VS Code generieren
prx config schema --output ~/.config/prx/schema.json
# Dann in VS Code settings.json:
# "json.schemas": [{"fileMatch": ["**/prx/config.toml"], "url": "./schema.json"}]

# Sichern und für Versionskontrolle aufteilen
cp ~/.config/prx/config.toml ~/.config/prx/config.toml.bak
prx config split
cd ~/.config/prx/config.d && git init && git add . && git commit -m "initial config"
```

### Verwandte Themen

- [Konfigurationsübersicht](/de/prx/config/) -- Konfigurationsdateiformat und Struktur
- [Vollständige Referenz](/de/prx/config/reference) -- alle Konfigurationsoptionen
- [Hot-Reload](/de/prx/config/#hot-reload) -- Laufzeitkonfigurations-Neuladen
- [Umgebungsvariablen](/de/prx/config/#environment) -- Überschreibung per Umgebungsvariablen

---

## prx doctor {#doctor}

Umfassende Diagnose der PRX-Installation ausführen. Prüft Konfigurationsgültigkeit, Daemon-Verbindung, Kanalzustand, Anbieter-API-Zugriff und Modellverfügbarkeit.

### Verwendung

```bash
prx doctor [UNTERBEFEHL] [OPTIONS]
```

### Optionen

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Konfigurationsdateipfad |
| `--json` | `-j` | `false` | Ausgabe als JSON |
| `--verbose` | `-v` | `false` | Detaillierte Prüfausgabe anzeigen |
| `--fix` | | `false` | Versuchen, häufige Probleme automatisch zu beheben |

### Unterbefehle

#### `prx doctor` (ohne Unterbefehl)

Alle Diagnoseprüfungen ausführen.

```bash
prx doctor
```

**Beispielausgabe:**

```
 PRX Doctor
 ══════════════════════════════════════════

 Configuration
   Config file exists ............... OK
   Config file valid ................ OK
   Data directory writable .......... OK

 Daemon
   Daemon running ................... OK (PID 12345)
   Gateway reachable ................ OK (127.0.0.1:3120)
   Uptime ........................... 3d 14h 22m

 Providers
   anthropic ....................... OK (claude-sonnet-4-20250514)
   ollama .......................... OK (llama3, 2 models)
   openai .......................... WARN (key not configured)

 Channels
   telegram-main ................... OK (connected)
   discord-dev ..................... OK (connected)
   slack-team ...................... FAIL (auth error)

 Memory
   Backend (sqlite) ................ OK
   Entries ......................... 1,247

 Evolution
   Engine .......................... OK (running)
   Last L1 cycle ................... 2h ago

 Summary: 10 passed, 1 warning, 1 failure
```

#### `prx doctor models`

Modellverfügbarkeit bei allen konfigurierten Anbietern prüfen.

```bash
prx doctor models [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--provider` | `-P` | alle | Nur einen bestimmten Anbieter prüfen |

```bash
# Alle Anbietermodelle prüfen
prx doctor models

# Nur Ollama-Modelle prüfen
prx doctor models --provider ollama
```

**Beispielausgabe:**

```
 Provider     Model                        Status    Latency
 anthropic    claude-sonnet-4-20250514              OK        245ms
 anthropic    claude-haiku-4-20250514               OK        189ms
 ollama       llama3                       OK        12ms
 ollama       codellama                    OK        15ms
 openai       gpt-4o                       SKIP (no key)
```

### Diagnoseprüfungen

Der Doctor führt folgende Prüfungen durch:

| Kategorie | Prüfung | Beschreibung |
|-----------|---------|-------------|
| Konfiguration | Datei vorhanden | Konfigurationsdatei ist am erwarteten Pfad vorhanden |
| Konfiguration | Gültige Syntax | TOML wird fehlerfrei geparst |
| Konfiguration | Schema gültig | Alle Werte entsprechen erwarteten Typen und Bereichen |
| Daemon | Prozess läuft | Daemon-PID ist aktiv |
| Daemon | Gateway erreichbar | HTTP-Gesundheitsendpunkt antwortet |
| Anbieter | API-Schlüssel gesetzt | Erforderliche API-Schlüssel sind konfiguriert |
| Anbieter | API erreichbar | Anbieter-API antwortet auf eine Testanfrage |
| Kanäle | Token gültig | Kanal-Bot-Token werden akzeptiert |
| Kanäle | Verbunden | Kanal ist aktiv verbunden |
| Gedächtnis | Backend verfügbar | Gedächtnisspeicher ist erreichbar |
| Evolution | Engine läuft | Entwicklungs-Engine ist aktiv |

### Automatische Reparatur

Das `--fix`-Flag versucht, häufige Probleme automatisch zu beheben:

- Fehlende Datenverzeichnisse erstellen
- Abgelaufene OAuth-Token erneuern
- Getrennte Kanäle neu starten
- Ungültige Cache-Einträge entfernen

```bash
prx doctor --fix
```

### Verwandte Themen

- [prx daemon](#daemon) -- Daemon starten, wenn er nicht läuft
- [prx channel doctor](#channel) -- detaillierte Kanaldiagnose
- [Fehlerbehebung](/de/prx/troubleshooting/) -- häufige Fehler und Lösungen
- [Diagnoseleitfaden](/de/prx/troubleshooting/#diagnostics) -- vertiefte Diagnose

---

## prx service {#service}

PRX als Systemdienst installieren, starten, stoppen und den Status prüfen. Unterstützt sowohl systemd (die meisten Linux-Distributionen) als auch OpenRC (Alpine, Gentoo).

### Verwendung

```bash
prx service <UNTERBEFEHL> [OPTIONS]
```

### Unterbefehle

#### `prx service install`

Service-Unit-Datei für das aktuelle Init-System generieren und installieren.

```bash
prx service install [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Konfigurationsdateipfad für den Dienst |
| `--user` | `-u` | aktueller Benutzer | Benutzer, unter dem der Dienst läuft |
| `--group` | `-g` | aktuelle Gruppe | Gruppe, unter der der Dienst läuft |
| `--bin-path` | | automatisch erkannt | Pfad zur `prx`-Binärdatei |
| `--enable` | | `false` | Dienst für Start beim Booten aktivieren |
| `--user-service` | | `false` | Als systemd-Benutzerdienst installieren (kein sudo erforderlich) |

```bash
# Als Systemdienst installieren (erfordert sudo)
sudo prx service install --user prx --group prx --enable

# Als Benutzerdienst installieren (kein sudo)
prx service install --user-service --enable

# Mit benutzerdefiniertem Konfigurationspfad installieren
sudo prx service install --config /etc/prx/config.toml --user prx
```

Der Installationsbefehl:

1. Erkennt das Init-System (systemd oder OpenRC)
2. Generiert die entsprechende Dienstdatei
3. Installiert sie am richtigen Speicherort (`/etc/systemd/system/prx.service` oder `/etc/init.d/prx`)
4. Aktiviert optional den Dienst für den Bootvorgang

#### `prx service start`

Den PRX-Dienst starten.

```bash
prx service start
```

```bash
# Systemdienst
sudo prx service start

# Benutzerdienst
prx service start
```

#### `prx service stop`

Den PRX-Dienst ordnungsgemäß stoppen.

```bash
prx service stop
```

```bash
sudo prx service stop
```

#### `prx service status`

Aktuellen Dienststatus anzeigen.

```bash
prx service status [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--json` | `-j` | `false` | Ausgabe als JSON |

**Beispielausgabe:**

```
 PRX Service Status
 ──────────────────
 State:      running
 PID:        12345
 Uptime:     3d 14h 22m
 Memory:     42 MB
 Init:       systemd
 Unit:       prx.service
 Enabled:    yes (start on boot)
 Config:     /etc/prx/config.toml
 Log:        journalctl -u prx
```

### Generierte Unit-Dateien

#### systemd

Die generierte systemd-Unit-Datei enthält Härtungsanweisungen für den Produktionsbetrieb:

```ini
[Unit]
Description=PRX AI Agent Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/prx daemon --config /etc/prx/config.toml
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
User=prx
Group=prx
RuntimeDirectory=prx
StateDirectory=prx
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/prx /var/log/prx

[Install]
WantedBy=multi-user.target
```

#### OpenRC

```bash
#!/sbin/openrc-run

name="PRX AI Agent Daemon"
command="/usr/local/bin/prx"
command_args="daemon --config /etc/prx/config.toml"
command_user="prx:prx"
pidfile="/run/prx.pid"
start_stop_daemon_args="--background --make-pidfile"

depend() {
    need net
    after firewall
}
```

### Benutzerdienst

Für Einzelbenutzer-Bereitstellungen installieren Sie als systemd-Benutzerdienst. Dies erfordert keine Root-Rechte:

```bash
prx service install --user-service --enable

# Verwaltung mit systemctl --user
systemctl --user status prx
systemctl --user restart prx
journalctl --user -u prx -f
```

### Verwandte Themen

- [prx daemon](#daemon) -- Daemon-Konfiguration und Signale
- [prx doctor](#doctor) -- Dienstzustand überprüfen
- [Konfigurationsübersicht](/de/prx/config/) -- Konfigurationsdateireferenz

---

## prx skills {#skills}

Skills verwalten -- modulare Fähigkeitspakete, die erweitern, was der PRX-Agent leisten kann. Skills bündeln Prompts, Werkzeugkonfigurationen und WASM-Plugins in installierbaren Einheiten.

### Verwendung

```bash
prx skills <UNTERBEFEHL> [OPTIONS]
```

### Unterbefehle

#### `prx skills list`

Installierte Skills und verfügbare Skills aus der Registry auflisten.

```bash
prx skills list [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--installed` | | `false` | Nur installierte Skills anzeigen |
| `--available` | | `false` | Nur verfügbare (noch nicht installierte) Skills anzeigen |
| `--json` | `-j` | `false` | Ausgabe als JSON |

**Beispielausgabe:**

```
 Name              Version   Status      Description
 code-review       1.2.0     installed   Automated code review with context
 web-research      1.0.3     installed   Deep web research with source citing
 image-gen         0.9.1     available   Image generation via DALL-E / Stable Diffusion
 data-analysis     1.1.0     available   CSV/JSON data analysis and visualization
 git-workflow      1.0.0     installed   Git branch management and PR creation
```

#### `prx skills install`

Einen Skill aus der Registry oder von einem lokalen Pfad installieren.

```bash
prx skills install <NAME|PFAD> [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--version` | `-v` | neueste | Bestimmte zu installierende Version |
| `--force` | `-f` | `false` | Auch bei bereits installierten Skills neu installieren |

```bash
# Aus der Registry installieren
prx skills install code-review

# Bestimmte Version installieren
prx skills install web-research --version 1.0.2

# Von lokalem Pfad installieren
prx skills install ./my-custom-skill/

# Neuinstallation erzwingen
prx skills install code-review --force
```

#### `prx skills remove`

Einen Skill deinstallieren.

```bash
prx skills remove <NAME> [OPTIONS]
```

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--force` | `-f` | `false` | Bestätigungsaufforderung überspringen |

```bash
prx skills remove image-gen
prx skills remove image-gen --force
```

### Skill-Struktur

Ein Skill-Paket enthält:

```
my-skill/
  skill.toml          # Skill-Metadaten und Konfiguration
  system_prompt.md    # Zusätzliche System-Prompt-Anweisungen
  tools.toml          # Werkzeugdefinitionen und Berechtigungen
  plugin.wasm         # Optionale WASM-Plugin-Binärdatei
```

Das `skill.toml`-Manifest:

```toml
[skill]
name = "my-skill"
version = "1.0.0"
description = "What this skill does"
author = "your-name"

[permissions]
tools = ["shell", "http_request"]
memory = true
```

### Skill-Verzeichnis

Installierte Skills werden gespeichert unter:

```
~/.local/share/prx/skills/
  code-review/
  web-research/
  git-workflow/
```

### Verwandte Themen

- [Plugin-Übersicht](/de/prx/plugins/) -- WASM-Plugin-System
- [Werkzeugübersicht](/de/prx/tools/) -- Integrierte Werkzeuge
- [Entwicklerleitfaden](/de/prx/plugins/developer-guide) -- Eigene Plugins erstellen
