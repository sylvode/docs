---
title: Kanalübersicht
description: PRX verbindet sich mit 19 Messaging-Plattformen. Überblick über alle Kanäle, Vergleichsmatrix, Konfigurationsmuster und DM-Richtlinien.
---
# Kanäle

Kanäle sind Messaging-Plattform-Integrationen, die PRX mit der Außenwelt verbinden. Jeder Kanal implementiert eine einheitliche Schnittstelle zum Senden und Empfangen von Nachrichten, zur Medienverarbeitung, zur Verwaltung von Tipp-Indikatoren und zur Durchführung von Gesundheitschecks. PRX kann mehrere Kanäle gleichzeitig aus einem einzigen Daemon-Prozess betreiben.

## Unterstützte Kanäle

PRX unterstützt 19 Messaging-Kanäle, die Verbraucherplattformen, Unternehmenswerkzeuge, Open-Source-Protokolle und Entwicklerschnittstellen umfassen.

### Kanalvergleichsmatrix

| Kanal | DM | Gruppe | Medien | Sprache | E2EE | Plattform | Status |
|-------|:--:|:------:|:------:|:-------:|:----:|-----------|:------:|
| [Telegram](/de/prx/channels/messaging#telegram) | Ja | Ja | Ja | Nein | Nein | Plattformübergreifend | Stabil |
| [Discord](/de/prx/channels/messaging#discord) | Ja | Ja | Ja | Nein | Nein | Plattformübergreifend | Stabil |
| [Slack](/de/prx/channels/messaging#slack) | Ja | Ja | Ja | Nein | Nein | Plattformübergreifend | Stabil |
| [WhatsApp](/de/prx/channels/messaging#whatsapp) | Ja | Ja | Ja | Nein | Ja | Cloud-API | Stabil |
| [WhatsApp Web](/de/prx/channels/messaging#whatsapp-web) | Ja | Ja | Ja | Nein | Ja | Multi-Device | Beta |
| [Signal](/de/prx/channels/messaging#signal) | Ja | Ja | Ja | Nein | Ja | Plattformübergreifend | Stabil |
| [iMessage](/de/prx/channels/messaging#imessage) | Ja | Ja | Ja | Nein | Ja | Nur macOS | Beta |
| [Matrix](/de/prx/channels/enterprise#matrix) | Ja | Ja | Ja | Nein | Ja | Föderiert | Stabil |
| [E-Mail](/de/prx/channels/enterprise#email) | Ja | Nein | Ja | Nein | Nein | IMAP/SMTP | Stabil |
| [Lark / Feishu](/de/prx/channels/enterprise#lark) | Ja | Ja | Ja | Nein | Nein | Plattformübergreifend | Stabil |
| [DingTalk](/de/prx/channels/enterprise#dingtalk) | Ja | Ja | Ja | Nein | Nein | Plattformübergreifend | Stabil |
| [QQ](/de/prx/channels/enterprise#qq) | Ja | Ja | Ja | Nein | Nein | Plattformübergreifend | Beta |
| [Mattermost](/de/prx/channels/enterprise#mattermost) | Ja | Ja | Ja | Nein | Nein | Selbstgehostet | Stabil |
| [Nextcloud Talk](/de/prx/channels/enterprise#nextcloud-talk) | Ja | Ja | Ja | Nein | Nein | Selbstgehostet | Beta |
| [IRC](/de/prx/channels/enterprise#irc) | Ja | Ja | Nein | Nein | Nein | Föderiert | Stabil |
| [LINQ](/de/prx/channels/enterprise#linq) | Ja | Ja | Ja | Nein | Nein | Partner-API | Alpha |
| [CLI](#cli) | Ja | Nein | Nein | Nein | N/A | Terminal | Stabil |
| Terminal | Ja | Nein | Nein | Nein | N/A | Terminal | Stabil |
| Wacli | Ja | Ja | Ja | Nein | Ja | JSON-RPC | Beta |

**Legende:**
- **Stabil** -- Produktionsreif, vollständig getestet
- **Beta** -- Funktionsfähig mit bekannten Einschränkungen
- **Alpha** -- Experimentell, API kann sich ändern

## Allgemeines Konfigurationsmuster

Alle Kanäle werden unter dem Abschnitt `[channels_config]` der Datei `~/.openprx/config.toml` konfiguriert. Jeder Kanal hat seinen eigenen Unterabschnitt mit plattformspezifischen Einstellungen.

### Grundstruktur

```toml
[channels_config]
# Integrierten CLI-Kanal aktivieren (Standard: true)
cli = true

# Zeitlimit pro Nachrichtenverarbeitung in Sekunden (Standard: 300)
message_timeout_secs = 300

# ── Telegram ──────────────────────────────────────────────
[channels_config.telegram]
bot_token = "123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
allowed_users = ["alice", "bob"]
stream_mode = "edit"            # "edit" | "append" | "none"
mention_only = false

# ── Discord ───────────────────────────────────────────────
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXX"
guild_id = "1234567890"         # optional: auf einen Server beschränken
allowed_users = []              # leer = alle erlauben
listen_to_bots = false
mention_only = false

# ── Slack ─────────────────────────────────────────────────
[channels_config.slack]
bot_token = "xoxb-..."
app_token = "xapp-..."
allowed_users = []
mention_only = true
```

### Kanalspezifische Beispiele

**Lark / Feishu:**

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = []
use_feishu = false              # true für Feishu (China), false für Lark (International)
receive_mode = "websocket"      # "websocket" | "webhook"
mention_only = false
```

**Signal:**

```toml
[channels_config.signal]
phone_number = "+1234567890"
signal_cli_path = "/usr/local/bin/signal-cli"
allowed_users = ["+1987654321"]
```

**Matrix (mit E2EE):**

```toml
[channels_config.matrix]
homeserver_url = "https://matrix.org"
username = "@prx-bot:matrix.org"
password = "secure-password"
allowed_users = ["@alice:matrix.org"]
```

**E-Mail (IMAP/SMTP):**

```toml
[channels_config.email]
imap_host = "imap.gmail.com"
imap_port = 993
smtp_host = "smtp.gmail.com"
smtp_port = 587
username = "prx-bot@gmail.com"
password = "app-specific-password"
allowed_from = ["alice@example.com"]
```

**DingTalk:**

```toml
[channels_config.dingtalk]
app_key = "dingxxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
robot_code = "dingxxxxxxxxx"
allowed_users = []
```

## DM-Richtlinien

PRX bietet feinkörnige Kontrolle darüber, wer Direktnachrichten an Ihren Agenten senden kann. Die DM-Richtlinie wird pro Kanal konfiguriert und bestimmt, wie eingehende Direktnachrichten behandelt werden.

### Richtlinientypen

| Richtlinie | Verhalten |
|------------|-----------|
| `pairing` | Erfordert einen Pairing-Handshake, bevor der Absender akzeptiert wird. Der Benutzer muss einen Challenge-Response-Flow zur Authentifizierung abschließen. Zukünftiges Feature -- fällt derzeit auf `allowlist` zurück. |
| `allowlist` | **(Standard)** Nur Absender, die im `allowed_users`-Array des Kanals aufgeführt sind, können mit dem Agenten interagieren. Nachrichten von nicht gelisteten Absendern werden stillschweigend ignoriert. |
| `open` | Jeder Benutzer kann Direktnachrichten an den Agenten senden. In der Produktion mit Vorsicht verwenden. |
| `disabled` | Alle Direktnachrichten werden ignoriert. Nützlich, wenn PRX nur in Gruppen antworten soll. |

### Konfiguration

DM-Richtlinien werden auf der Hauptebene der Kanalkonfiguration gesetzt:

```toml
[channels_config]
dm_policy = "allowlist"         # "pairing" | "allowlist" | "open" | "disabled"
```

Das `allowed_users`-Array jedes Kanals ist die Allowlist für diesen Kanal:

```toml
[channels_config.telegram]
bot_token = "..."
allowed_users = ["alice", "bob"]  # Nur diese Benutzer können DMs senden
```

Wenn `dm_policy = "open"`, wird das Feld `allowed_users` ignoriert und alle Absender werden akzeptiert.

## Gruppenrichtlinien

Ähnlich wie DM-Richtlinien steuert PRX, an welchen Gruppenkonversationen der Agent teilnimmt:

| Richtlinie | Verhalten |
|------------|-----------|
| `allowlist` | **(Standard)** Nur Gruppen, die in der Gruppen-Allowlist des Kanals aufgeführt sind, werden überwacht. |
| `open` | Der Agent antwortet in jeder Gruppe, der er hinzugefügt wird. |
| `disabled` | Alle Gruppennachrichten werden ignoriert. |

```toml
[channels_config]
group_policy = "allowlist"

[channels_config.telegram]
bot_token = "..."
# Gruppen-Allowlist wird pro Kanal konfiguriert
```

## Nur-Erwähnungs-Modus

Die meisten Kanäle unterstützen ein `mention_only`-Flag. Wenn aktiviert, antwortet der Agent nur auf Nachrichten, die ihn explizit erwähnen (per @-Erwähnung, Antwort oder plattformspezifischem Auslöser). Dies ist in Gruppenchats nützlich, um zu vermeiden, dass der Agent auf jede Nachricht antwortet.

```toml
[channels_config.discord]
bot_token = "..."
mention_only = true   # Nur bei @-Erwähnung antworten
```

## Streaming-Modus

Einige Kanäle unterstützen das Streamen von LLM-Antworten in Echtzeit. Die Einstellung `stream_mode` steuert, wie die gestreamte Ausgabe angezeigt wird:

| Modus | Verhalten |
|-------|-----------|
| `edit` | Bearbeitet dieselbe Nachricht, während Token eintreffen (Telegram, Discord) |
| `append` | Hängt neuen Text an die Nachricht an |
| `none` | Wartet auf die vollständige Antwort vor dem Senden |

```toml
[channels_config.telegram]
bot_token = "..."
stream_mode = "edit"
draft_update_interval_ms = 1000   # Wie oft der Entwurf aktualisiert wird (ms)
```

## Neuen Kanal hinzufügen

PRX-Kanäle basieren auf dem `Channel`-Trait. Um einen neuen Kanal zu verbinden:

1. Fügen Sie die Kanalkonfiguration zu Ihrer `prx.toml` hinzu
2. Starten Sie den Daemon neu: `prx daemon`

Alternativ verwenden Sie den interaktiven Kanalassistenten:

```bash
prx channel add telegram
```

Um aktive Kanäle aufzulisten:

```bash
prx channel list
```

Um Kanalverbindungsprobleme zu diagnostizieren:

```bash
prx channel doctor
```

## Kanalarchitektur

Unter der Haube führt jeder Kanal Folgendes aus:

1. **Lauschen** auf eingehende Nachrichten von der Plattform (per Polling, Webhooks oder WebSocket)
2. **Filtern** von Nachrichten basierend auf DM-/Gruppenrichtlinien und Allowlists
3. **Weiterleiten** akzeptierter Nachrichten an die Agent-Schleife zur Verarbeitung
4. **Senden** der Antwort des Agenten über die API der Plattform zurück
5. **Melden** des Gesundheitsstatus und automatische Wiederverbindung mit exponentiellem Backoff

Alle Kanäle laufen gleichzeitig innerhalb des Daemon-Prozesses und teilen sich die Agent-Laufzeit, das Gedächtnis und die Werkzeug-Subsysteme.

## Nächste Schritte

Wählen Sie einen Kanal, um mehr über seine spezifische Einrichtung zu erfahren:

- [Telegram](/de/prx/channels/messaging#telegram) -- Bot-API-Integration
- [Discord](/de/prx/channels/messaging#discord) -- Bot mit Slash-Befehlen
- [Slack](/de/prx/channels/messaging#slack) -- Slack-App mit Socket Mode
- [WhatsApp](/de/prx/channels/messaging#whatsapp) -- Cloud-API-Integration
- [Signal](/de/prx/channels/messaging#signal) -- Signal-CLI-Bridge
- [Matrix](/de/prx/channels/enterprise#matrix) -- Föderierter Chat mit E2EE
- [Lark / Feishu](/de/prx/channels/enterprise#lark) -- Enterprise-Messaging
- [E-Mail](/de/prx/channels/enterprise#email) -- IMAP/SMTP-Integration

---

## CLI {#cli}

> PRX direkt vom Terminal mit stdin/stdout für interaktive Gespräche ohne externe Dienstabhängigkeiten verwenden.

### Voraussetzungen

- PRX installiert und mit mindestens einem LLM-Anbieter konfiguriert
- Ein Terminal mit stdin/stdout-Unterstützung

### Schnelleinrichtung

#### 1. Konfigurieren

Der CLI-Kanal ist standardmäßig aktiviert. Keine zusätzliche Konfiguration erforderlich.

```toml
[channels_config]
cli = true  # Standard, kann weggelassen werden
```

#### 2. Starten

```bash
prx
```

PRX startet im interaktiven Modus, liest von stdin und schreibt Antworten nach stdout.

#### 3. Verwendung

Geben Sie Ihre Nachricht ein und drücken Sie Enter. Spezialbefehle:

```
> Hello, how are you?
[PRX antwortet...]

> /quit    # Sitzung beenden
> /exit    # Sitzung beenden (Alternative)
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `cli` | `bool` | `true` | CLI-interaktiven Kanal aktivieren oder deaktivieren |

### Funktionen

- **Keine Abhängigkeiten** -- keine externen Konten, Token oder APIs nötig außer dem LLM-Anbieter
- **Immer verfügbar** -- standardmäßig aktiviert; funktioniert direkt nach der Installation
- **stdin/stdout-Schnittstelle** -- Standard-Unix-E/A für einfaches Skripten und Piping
- **Leerzeilen-Filterung** -- leere Zeilen werden stillschweigend ignoriert
- **Ordnungsgemäßes Beenden** -- `/quit` oder `/exit` eingeben, um die Sitzung sauber zu beenden
- **Voller Werkzeugzugriff** -- alle konfigurierten Werkzeuge (Shell, Datei, Browser, Gedächtnis usw.) sind verfügbar

### Einschränkungen

- Nur Einzelbenutzer, Einzelsitzung
- Kein persistenter Gesprächsverlauf über Sitzungen hinweg (es sei denn, Sitzungspersistenz ist global aktiviert)
- Keine Medien- oder Dateianhang-Unterstützung (nur Texteingabe)
- Kein Streaming/progressive Ausgabe (Antworten werden vollständig nach der Generierung ausgegeben)
- Kann nicht gleichzeitig mit anderen Kanälen im selben Prozess laufen, es sei denn explizit konfiguriert

### Fehlerbehebung

#### PRX startet nicht im CLI-Modus
- Stellen Sie sicher, dass `cli = true` (oder weglassen, da der Standard `true` ist) in `[channels_config]`
- Wenn andere Kanäle konfiguriert sind, priorisiert PRX diese möglicherweise; prüfen Sie die Start-Logs
- Überprüfen Sie, ob mindestens ein LLM-Anbieter konfiguriert ist

#### Eingabe wird nicht verarbeitet
- Stellen Sie sicher, dass Sie im Terminal tippen, in dem PRX läuft (kein Hintergrundprozess)
- Leere Zeilen werden ignoriert; geben Sie eine nicht-leere Nachricht ein
- Prüfen Sie, ob stdin verbunden ist (nicht von `/dev/null` umgeleitet)

#### CLI mit Pipes verwenden
- PRX liest von stdin Zeile für Zeile, sodass Sie Eingabe weiterleiten können:
  ```bash
  echo "What is 2 + 2?" | prx
  ```
- Für Mehrrunden-Konversationen über Skripte verwenden Sie einen FIFO- oder `expect`-basierten Ansatz
