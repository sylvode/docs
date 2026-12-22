---
title: Messaging-Apps
---

# Messaging-Apps

---

## Telegram {#telegram}

> PRX über die offizielle Bot-API mit Telegram verbinden -- mit Unterstützung für DMs, Gruppen, Streaming-Antworten und Medienanhänge.

### Voraussetzungen

- Ein Telegram-Konto
- Ein Bot-Token von [@BotFather](https://t.me/BotFather)
- Die Telegram-Benutzer-IDs oder Benutzernamen der erlaubten Benutzer

### Schnelleinrichtung

#### 1. Bot erstellen

1. Öffnen Sie Telegram und schreiben Sie [@BotFather](https://t.me/BotFather)
2. Senden Sie `/newbot` und folgen Sie den Anweisungen zur Benennung Ihres Bots
3. Kopieren Sie den Bot-Token (Format: `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11`)

#### 2. Konfigurieren

Fügen Sie Folgendes zu Ihrer PRX-Konfigurationsdatei hinzu:

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
allowed_users = ["123456789", "your_username"]
```

Wenn `allowed_users` leer gelassen wird, wechselt PRX in den **Pairing-Modus** und generiert einen einmaligen Bindungscode. Senden Sie `/bind <code>` von Ihrem Telegram-Konto, um zu koppeln.

#### 3. Überprüfen

```bash
prx channel doctor telegram
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `bot_token` | `String` | *erforderlich* | Telegram Bot-API-Token von @BotFather |
| `allowed_users` | `[String]` | `[]` | Telegram-Benutzer-IDs oder Benutzernamen. Leer = Pairing-Modus. `"*"` = alle erlauben |
| `stream_mode` | `String` | `"none"` | Streaming-Modus: `"none"`, `"edit"` oder `"typing"`. Edit-Modus aktualisiert die Antwortnachricht fortschreitend |
| `draft_update_interval_ms` | `u64` | `500` | Mindestintervall (ms) zwischen Entwurfsbearbeitungen zur Vermeidung von Ratenbegrenzungen |
| `interrupt_on_new_message` | `bool` | `false` | Bei true bricht eine neue Nachricht desselben Absenders die laufende Anfrage ab |
| `mention_only` | `bool` | `false` | Bei true nur auf @-Erwähnungen in Gruppen antworten. DMs werden immer verarbeitet |
| `ack_reactions` | `bool` | *geerbt* | Überschreibung für die globale `ack_reactions`-Einstellung. Fällt auf `[channels_config].ack_reactions` zurück, wenn nicht gesetzt |

### Funktionen

- **Direktnachrichten und Gruppenchats** -- antwortet auf DMs und Gruppenkonversationen
- **Streaming-Antworten** -- fortschreitende Nachrichtenbearbeitungen zeigen die Antwort während der Generierung
- **Pairing-Modus** -- sichere einmalige Codebindung, wenn keine erlaubten Benutzer konfiguriert sind
- **Medienanhänge** -- verarbeitet Dokumente, Fotos und Bildunterschriften
- **Aufteilung langer Nachrichten** -- teilt Antworten automatisch an Wortgrenzen auf, die Telegrams 4096-Zeichen-Limit überschreiten
- **Bestätigungsreaktionen** -- reagiert auf eingehende Nachrichten zur Empfangsbestätigung
- **Sprachtranskription** -- transkribiert Sprachnachrichten, wenn STT konfiguriert ist

### Einschränkungen

- Telegram begrenzt Textnachrichten auf 4.096 Zeichen (PRX teilt längere Nachrichten automatisch auf)
- Bot-API-Polling führt zu leichter Latenz im Vergleich zum Webhook-Modus
- Bots können keine Konversationen initiieren; Benutzer müssen den Bot zuerst anschreiben
- Datei-Uploads sind über die Bot-API auf 50 MB begrenzt

### Fehlerbehebung

#### Bot antwortet nicht auf Nachrichten
- Überprüfen Sie den Bot-Token mit `prx channel doctor telegram`
- Prüfen Sie, ob die Benutzer-ID oder der Benutzername des Absenders in `allowed_users` enthalten ist
- Wenn `allowed_users` leer ist, verwenden Sie `/bind <code>` zum Koppeln

#### Ratenbegrenzungsfehler beim Streaming
- Erhöhen Sie `draft_update_interval_ms` (z.B. auf `1000` oder höher)
- Telegram erzwingt Ratenbegrenzungen pro Chat bei Nachrichtenbearbeitungen

#### Bot antwortet in DMs, aber nicht in Gruppen
- Stellen Sie sicher, dass `mention_only` auf `false` gesetzt ist, oder @-erwähnen Sie den Bot
- Deaktivieren Sie in BotFather den "Group Privacy"-Modus, damit der Bot alle Gruppennachrichten sehen kann

---

## Discord {#discord}

> PRX über eine Bot-Anwendung mit Gateway-WebSocket für Echtzeit-Messaging in Servern und DMs mit Discord verbinden.

### Voraussetzungen

- Ein Discord-Konto
- Eine Discord-Anwendung mit einem Bot-Benutzer, erstellt im [Developer Portal](https://discord.com/developers/applications)
- Der Bot in Ihren Server mit entsprechenden Berechtigungen eingeladen

### Schnelleinrichtung

#### 1. Bot-Anwendung erstellen

1. Gehen Sie zum [Discord Developer Portal](https://discord.com/developers/applications)
2. Klicken Sie auf "New Application" und vergeben Sie einen Namen
3. Navigieren Sie zum Abschnitt "Bot" und klicken Sie auf "Add Bot"
4. Kopieren Sie den Bot-Token
5. Aktivieren Sie unter "Privileged Gateway Intents" den **Message Content Intent**

#### 2. Bot einladen

Generieren Sie eine Einladungs-URL unter "OAuth2 > URL Generator":
- Scopes: `bot`
- Permissions: `Send Messages`, `Read Message History`, `Add Reactions`, `Attach Files`

#### 3. Konfigurieren

```toml
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXXXXXXXXXXXXXXXXXXXX"
allowed_users = ["123456789012345678"]
```

#### 4. Überprüfen

```bash
prx channel doctor discord
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `bot_token` | `String` | *erforderlich* | Discord-Bot-Token vom Developer Portal |
| `guild_id` | `String` | `null` | Optionale Gilden-(Server-)ID zur Beschränkung des Bots auf einen einzelnen Server |
| `allowed_users` | `[String]` | `[]` | Discord-Benutzer-IDs. Leer = alle ablehnen. `"*"` = alle erlauben |
| `listen_to_bots` | `bool` | `false` | Bei true Nachrichten anderer Bots verarbeiten (eigene Nachrichten werden weiterhin ignoriert) |
| `mention_only` | `bool` | `false` | Bei true nur auf Nachrichten antworten, die den Bot @-erwähnen |

### Funktionen

- **Gateway-WebSocket** -- Echtzeit-Nachrichtenzustellung über Discords Gateway-API
- **Server- und DM-Unterstützung** -- antwortet in Gildenkanälen und Direktnachrichten
- **Textanhang-Verarbeitung** -- ruft `text/*`-Anhänge automatisch ab und integriert sie inline
- **Gilden-Einschränkung** -- optional den Bot mit `guild_id` auf einen einzelnen Server beschränken
- **Bot-zu-Bot-Kommunikation** -- `listen_to_bots` für Multi-Bot-Workflows aktivieren
- **Tipp-Indikatoren** -- zeigt Tipp-Status während der Antwortgenerierung

### Einschränkungen

- Discord-Nachrichten sind auf 2.000 Zeichen begrenzt (PRX teilt längere Antworten automatisch auf)
- Nur Anhänge mit `text/*`-MIME-Typ werden abgerufen und inline eingefügt; andere Dateitypen werden übersprungen
- Der "Message Content Intent" muss aktiviert sein, damit der Bot Nachrichtentext lesen kann
- Erfordert eine stabile WebSocket-Verbindung zu Discords Gateway

### Fehlerbehebung

#### Bot ist online, antwortet aber nicht
- Stellen Sie sicher, dass "Message Content Intent" im Developer Portal unter Bot-Einstellungen aktiviert ist
- Überprüfen Sie, ob die Discord-Benutzer-ID des Absenders in `allowed_users` enthalten ist
- Prüfen Sie, ob der Bot die Berechtigungen `Send Messages` und `Read Message History` im Kanal hat

#### Bot funktioniert nur in einigen Kanälen
- Wenn `guild_id` gesetzt ist, antwortet der Bot nur in diesem bestimmten Server
- Überprüfen Sie, ob der Bot mit den richtigen Berechtigungen für jeden Kanal eingeladen wurde

#### Nachrichten anderer Bots werden ignoriert
- Setzen Sie `listen_to_bots = true`, um Nachrichten anderer Bot-Konten zu verarbeiten
- Der Bot ignoriert immer seine eigenen Nachrichten, um Feedback-Schleifen zu verhindern

---

## Slack {#slack}

> PRX über einen Bot mit OAuth-Tokens, Socket Mode für Echtzeit-Ereignisse und Thread-basierter Konversationsunterstützung mit Slack verbinden.

### Voraussetzungen

- Ein Slack-Workspace, in dem Sie die Berechtigung haben, Apps zu installieren
- Eine Slack-App, erstellt unter [api.slack.com/apps](https://api.slack.com/apps)
- Ein Bot-Token (`xoxb-...`) und optional ein App-Level-Token (`xapp-...`) für Socket Mode

### Schnelleinrichtung

#### 1. Slack-App erstellen

1. Gehen Sie zu [api.slack.com/apps](https://api.slack.com/apps) und klicken Sie auf "Create New App"
2. Wählen Sie "From scratch" und wählen Sie Ihren Workspace
3. Unter "OAuth & Permissions" fügen Sie diese Bot-Scopes hinzu:
   - `chat:write`, `channels:history`, `groups:history`, `im:history`, `mpim:history`
   - `files:read`, `files:write`, `reactions:write`, `users:read`
4. Installieren Sie die App in Ihrem Workspace und kopieren Sie das **Bot User OAuth Token** (`xoxb-...`)

#### 2. Socket Mode aktivieren (empfohlen)

1. Unter "Socket Mode" aktivieren Sie es und generieren Sie ein App-Level-Token (`xapp-...`) mit dem `connections:write`-Scope
2. Unter "Event Subscriptions" abonnieren Sie: `message.channels`, `message.groups`, `message.im`, `message.mpim`

#### 3. Konfigurieren

```toml
[channels_config.slack]
bot_token = "xoxb-your-bot-token-here"
app_token = "xapp-your-app-token-here"
allowed_users = ["U01ABCDEF"]
```

#### 4. Überprüfen

```bash
prx channel doctor slack
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `bot_token` | `String` | *erforderlich* | Slack-Bot-OAuth-Token (`xoxb-...`) |
| `app_token` | `String` | `null` | App-Level-Token (`xapp-...`) für Socket Mode. Ohne dieses fällt auf Polling zurück |
| `channel_id` | `String` | `null` | Bot auf einen einzelnen Kanal beschränken. Weglassen oder `"*"` setzen, um in allen Kanälen zu lauschen |
| `allowed_users` | `[String]` | `[]` | Slack-Benutzer-IDs. Leer = alle ablehnen. `"*"` = alle erlauben |
| `interrupt_on_new_message` | `bool` | `false` | Bei true bricht eine neue Nachricht desselben Absenders die laufende Anfrage ab |
| `thread_replies` | `bool` | `true` | Bei true bleiben Antworten im ursprünglichen Thread. Bei false gehen Antworten zum Kanalstamm |
| `mention_only` | `bool` | `false` | Bei true nur auf @-Erwähnungen antworten. DMs werden immer verarbeitet |

### Funktionen

- **Socket Mode** -- Echtzeit-Ereigniszustellung ohne öffentliche URL (erfordert `app_token`)
- **Thread-Antworten** -- antwortet automatisch im ursprünglichen Thread
- **Dateianhänge** -- lädt Textdateien herunter und integriert sie inline; verarbeitet Bilder bis 5 MB
- **Benutzer-Anzeigenamen** -- löst Slack-Benutzer-IDs zu Anzeigenamen auf mit Caching (6 Stunden TTL)
- **Multi-Kanal-Unterstützung** -- lauscht in mehreren Kanälen oder beschränkt auf einen
- **Tipp-Indikatoren** -- zeigt Tipp-Status während der Antwortgenerierung
- **Unterbrechungsunterstützung** -- bricht laufende Anfragen ab, wenn der Benutzer eine Folgenachricht sendet

### Einschränkungen

- Slack-Nachrichten sind auf 40.000 Zeichen begrenzt (selten ein Problem)
- Dateidownloads sind auf 256 KB für Text und 5 MB für Bilder begrenzt
- Maximal 8 Dateianhänge pro Nachricht verarbeitet
- Socket Mode erfordert den `connections:write`-Scope auf einem App-Level-Token
- Ohne Socket Mode (`app_token`) fällt der Kanal auf Polling mit höherer Latenz zurück

### Fehlerbehebung

#### Bot empfängt keine Nachrichten
- Überprüfen Sie, ob Socket Mode aktiviert ist und das `app_token` korrekt ist
- Prüfen Sie, ob "Event Subscriptions" die notwendigen `message.*`-Ereignisse enthalten
- Stellen Sie sicher, dass der Bot zum Kanal eingeladen wurde (`/invite @botname`)

#### Antworten gehen zum Kanal statt zum Thread
- Prüfen Sie, ob `thread_replies` nicht auf `false` gesetzt ist
- Thread-Antworten erfordern, dass die ursprüngliche Nachricht einen `thread_ts` hat

#### Dateianhänge werden nicht verarbeitet
- Stellen Sie sicher, dass der Bot den `files:read`-Scope hat
- Nur `text/*`- und gängige Bild-MIME-Typen werden unterstützt
- Dateien, die die Größenlimits überschreiten, werden stillschweigend übersprungen

---

## WhatsApp (Cloud-API) {#whatsapp}

> PRX über die Meta Business Cloud-API für Webhook-basiertes Messaging mit der WhatsApp-Business-Plattform verbinden.

### Voraussetzungen

- Ein [Meta-Business-Konto](https://business.facebook.com/)
- Eine WhatsApp Business API-Anwendung im [Meta Developer Portal](https://developers.facebook.com/)
- Eine Telefonnummer-ID und ein Zugriffstoken von der WhatsApp Business API
- Ein öffentlich erreichbarer HTTPS-Endpunkt für Webhooks

### Schnelleinrichtung

#### 1. WhatsApp Business API einrichten

1. Gehen Sie zum [Meta Developer Portal](https://developers.facebook.com/) und erstellen Sie eine App
2. Fügen Sie das "WhatsApp"-Produkt zu Ihrer App hinzu
3. Unter "WhatsApp > API Setup" notieren Sie Ihre **Phone Number ID** und generieren Sie ein **Permanent Access Token**

#### 2. PRX konfigurieren

```toml
[channels_config.whatsapp]
access_token = "EAAxxxxxxxxxxxxxxxxxxxxxxxx"
phone_number_id = "123456789012345"
verify_token = "my-secret-verify-token"
allowed_numbers = ["+1234567890"]
```

#### 3. Webhooks einrichten

1. Im Meta Developer Portal gehen Sie zu "WhatsApp > Configuration"
2. Setzen Sie die Webhook-URL auf `https://your-domain.com/whatsapp`
3. Geben Sie denselben `verify_token` ein, den Sie in PRX konfiguriert haben
4. Abonnieren Sie das `messages`-Webhook-Feld

#### 4. Überprüfen

```bash
prx channel doctor whatsapp
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `access_token` | `String` | *erforderlich* | Permanentes Zugriffstoken von der Meta Business API |
| `phone_number_id` | `String` | *erforderlich* | Telefonnummer-ID von der Meta Business API. Vorhandensein dieses Feldes wählt den Cloud-API-Modus |
| `verify_token` | `String` | *erforderlich* | Gemeinsames Geheimnis für die Webhook-Verifizierungshandshake |
| `app_secret` | `String` | `null` | App-Secret für Webhook-Signaturverifizierung (HMAC-SHA256). Kann auch über `ZEROCLAW_WHATSAPP_APP_SECRET` Umgebungsvariable gesetzt werden |
| `allowed_numbers` | `[String]` | `[]` | Erlaubte Telefonnummern im E.164-Format (z.B. `"+1234567890"`). `"*"` = alle erlauben |

### Funktionen

- **Webhook-basiertes Messaging** -- empfängt Nachrichten über Meta-Webhook-Push-Benachrichtigungen
- **E.164-Telefonnummernfilterung** -- Zugriff auf bestimmte Telefonnummern beschränken
- **HTTPS-Erzwingung** -- verweigert die Datenübertragung über Nicht-HTTPS-URLs
- **Webhook-Signaturverifizierung** -- optionale HMAC-SHA256-Validierung mit `app_secret`
- **Text- und Mediennachrichten** -- verarbeitet eingehenden Text, Bilder und andere Medientypen

### Einschränkungen

- Erfordert einen öffentlich erreichbaren HTTPS-Endpunkt für die Webhook-Zustellung
- Metas Cloud-API hat Ratenbegrenzungen basierend auf Ihrer Geschäftsstufe
- 24-Stunden-Nachrichtenfenster: Sie können nur innerhalb von 24 Stunden nach der letzten Nachricht des Benutzers antworten (es sei denn, Sie verwenden Nachrichtenvorlagen)
- Telefonnummern müssen im E.164-Format für die Allowlist sein

### Fehlerbehebung

#### Webhook-Verifizierung schlägt fehl
- Stellen Sie sicher, dass `verify_token` in der PRX-Konfiguration genau dem entspricht, was Sie im Meta Developer Portal eingegeben haben
- Der Webhook-Endpunkt muss auf GET-Anfragen mit dem `hub.challenge`-Parameter antworten

#### Nachrichten werden nicht empfangen
- Prüfen Sie, ob das Webhook-Abonnement das `messages`-Feld enthält
- Überprüfen Sie, ob die Webhook-URL öffentlich über HTTPS erreichbar ist
- Prüfen Sie die Webhook-Zustellungsprotokolle im Meta Developer Portal

#### "Refusing to transmit over non-HTTPS"-Fehler
- Alle WhatsApp-Cloud-API-Kommunikation erfordert HTTPS
- Stellen Sie sicher, dass Ihr PRX-Gateway hinter einem TLS-terminierenden Proxy liegt (z.B. Caddy, Nginx mit SSL)

::: tip WhatsApp Web-Modus
Für einen nativen WhatsApp-Web-Client, der kein Meta-Business-API-Setup erfordert, siehe [WhatsApp Web](#whatsapp-web).
:::

---

## WhatsApp Web {#whatsapp-web}

> PRX über einen nativen Rust Web-Client (wa-rs) mit Ende-zu-Ende-Verschlüsselung, QR-Code- oder Paarcode-Verknüpfung und voller Medienunterstützung mit WhatsApp verbinden.

### Voraussetzungen

- Ein WhatsApp-Konto mit einer aktiven Telefonnummer
- PRX mit dem `whatsapp-web`-Feature-Flag kompiliert
- Kein Meta-Business-API-Konto erforderlich

### Schnelleinrichtung

#### 1. Feature-Flag aktivieren

PRX mit WhatsApp-Web-Unterstützung kompilieren:

```bash
cargo build --release --features whatsapp-web
```

#### 2. Konfigurieren

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session.db"
allowed_numbers = ["+1234567890", "*"]
```

Für Paarcode-Verknüpfung (statt QR-Code):

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session.db"
pair_phone = "15551234567"
allowed_numbers = ["*"]
```

#### 3. Konto verknüpfen

Starten Sie PRX. Beim ersten Start wird entweder angezeigt:
- Ein **QR-Code** im Terminal zum Scannen mit Ihrer WhatsApp-Mobil-App, oder
- Ein **Paarcode**, wenn `pair_phone` gesetzt ist (Code in WhatsApp > Verknüpfte Geräte eingeben)

#### 4. Überprüfen

```bash
prx channel doctor whatsapp
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `session_path` | `String` | *erforderlich* | Pfad zur Sitzungs-SQLite-Datenbank. Vorhandensein dieses Feldes wählt den Web-Modus |
| `pair_phone` | `String` | `null` | Telefonnummer für Paarcode-Verknüpfung (Format: Ländervorwahl + Nummer, z.B. `"15551234567"`). Wenn nicht gesetzt, wird QR-Code-Kopplung verwendet |
| `pair_code` | `String` | `null` | Benutzerdefinierter Paarcode für die Verknüpfung. Leer lassen, damit WhatsApp einen generiert |
| `allowed_numbers` | `[String]` | `[]` | Erlaubte Telefonnummern im E.164-Format (z.B. `"+1234567890"`). `"*"` = alle erlauben |

### Funktionen

- **Keine Meta-Business-API erforderlich** -- verbindet sich direkt als verknüpftes Gerät über das WhatsApp-Web-Protokoll
- **Ende-zu-Ende-Verschlüsselung** -- Nachrichten werden über das Signal-Protokoll verschlüsselt, wie bei den offiziellen WhatsApp-Clients
- **QR-Code- und Paarcode-Verknüpfung** -- zwei Wege zur Verknüpfung Ihres WhatsApp-Kontos
- **Persistente Sitzungen** -- Sitzungszustand in einer lokalen SQLite-Datenbank gespeichert, überlebt Neustarts
- **Gruppen und DMs** -- unterstützt sowohl Privatgespräche als auch Gruppenkonversationen
- **Mediennachrichten** -- verarbeitet Bilder, Dokumente und andere Medientypen
- **Sprachnachrichten-Unterstützung** -- transkribiert eingehende Sprachnachrichten (wenn STT konfiguriert) und antwortet optional mit Sprachnachrichten (wenn TTS konfiguriert)
- **Präsenz und Reaktionen** -- unterstützt Tipp-Indikatoren und Nachrichtenreaktionen

### Einschränkungen

- Erfordert das `whatsapp-web`-Feature-Flag zur Kompilierzeit
- Nur eine verknüpfte Gerätesitzung pro Telefonnummer unterstützt (WhatsApp-Beschränkung)
- Sitzung kann ablaufen, wenn sie längere Zeit nicht verwendet wird; Neuverknüpfung erforderlich
- Nur macOS, Linux und Windows WSL2 (wie PRX selbst)
- WhatsApp kann gelegentlich eine erneute Authentifizierung erfordern

### Fehlerbehebung

#### QR-Code erscheint nicht
- Stellen Sie sicher, dass `session_path` gesetzt ist und das Verzeichnis beschreibbar ist
- Prüfen Sie, ob PRX mit `--features whatsapp-web` kompiliert wurde
- Löschen Sie die Sitzungsdatenbank und starten Sie neu, um eine neue Kopplung zu erzwingen

#### Sitzung abgelaufen oder getrennt
- Löschen Sie die Sitzungsdatenbank am konfigurierten `session_path`
- Starten Sie PRX neu, um einen neuen QR-Code- oder Paarcode-Flow auszulösen

#### Sprachnachrichten werden nicht transkribiert
- Konfigurieren Sie den `[transcription]`-Abschnitt in Ihrer PRX-Konfiguration, um STT zu aktivieren
- Unterstützte STT-Backends: OpenAI Whisper, Deepgram, AssemblyAI, Google STT

::: tip Cloud-API-Modus
Wenn Sie ein Meta-Business-Konto haben und Webhook-basiertes Messaging bevorzugen, siehe [WhatsApp (Cloud-API)](#whatsapp).
:::

---

## Signal {#signal}

> PRX über die JSON-RPC- und SSE-API des signal-cli-Daemons für verschlüsseltes Messaging in DMs und Gruppen mit Signal verbinden.

### Voraussetzungen

- Eine bei Signal registrierte Telefonnummer
- [signal-cli](https://github.com/AsamK/signal-cli) installiert und registriert
- signal-cli im Daemon-Modus mit aktivierter HTTP-API laufend

### Schnelleinrichtung

#### 1. signal-cli installieren und registrieren

```bash
# signal-cli installieren (siehe https://github.com/AsamK/signal-cli für die neueste Version)
# Telefonnummer registrieren
signal-cli -u +1234567890 register
signal-cli -u +1234567890 verify <verification-code>
```

#### 2. signal-cli-Daemon starten

```bash
signal-cli -u +1234567890 daemon --http localhost:8686
```

#### 3. Konfigurieren

```toml
[channels_config.signal]
http_url = "http://127.0.0.1:8686"
account = "+1234567890"
allowed_from = ["+1987654321", "*"]
```

#### 4. Überprüfen

```bash
prx channel doctor signal
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `http_url` | `String` | *erforderlich* | Basis-URL für den signal-cli-HTTP-Daemon (z.B. `"http://127.0.0.1:8686"`) |
| `account` | `String` | *erforderlich* | E.164-Telefonnummer des signal-cli-Kontos (z.B. `"+1234567890"`) |
| `group_id` | `String` | `null` | Nachrichten nach Gruppe filtern. `null` = alle akzeptieren (DMs und Gruppen). `"dm"` = nur DMs akzeptieren. Bestimmte Gruppen-ID = nur diese Gruppe |
| `allowed_from` | `[String]` | `[]` | Erlaubte Absender-Telefonnummern im E.164-Format. `"*"` = alle erlauben |
| `ignore_attachments` | `bool` | `false` | Nachrichten überspringen, die nur Anhänge sind (kein Textinhalt) |
| `ignore_stories` | `bool` | `false` | Eingehende Story-Nachrichten überspringen |

### Funktionen

- **Ende-zu-Ende-Verschlüsselung** -- alle Nachrichten werden über das Signal-Protokoll verschlüsselt
- **DM- und Gruppenunterstützung** -- verarbeitet sowohl Direktnachrichten als auch Gruppenkonversationen
- **SSE-Ereignisstrom** -- lauscht über Server-Sent Events unter `/api/v1/events` für Echtzeitlieferung
- **JSON-RPC-Versand** -- sendet Antworten über JSON-RPC unter `/api/v1/rpc`
- **Flexible Gruppenfilterung** -- alle Nachrichten akzeptieren, nur DMs oder eine bestimmte Gruppe
- **Anhangverarbeitung** -- optional Nachrichten, die nur Anhänge sind, verarbeiten oder überspringen

### Einschränkungen

- Erfordert, dass signal-cli als separater Daemon-Prozess läuft
- signal-cli muss mit einer gültigen Telefonnummer registriert und verifiziert sein
- Eine signal-cli-Instanz unterstützt eine Telefonnummer
- Das Senden von Gruppennachrichten erfordert, dass das signal-cli-Konto Mitglied der Gruppe ist
- signal-cli ist eine Java-Anwendung mit eigenen Ressourcenanforderungen

### Fehlerbehebung

#### Verbindung zu signal-cli nicht möglich
- Überprüfen Sie, ob der signal-cli-Daemon läuft: `curl http://127.0.0.1:8686/api/v1/about`
- Prüfen Sie, ob `http_url` mit der Bindungsadresse und dem Port des Daemons übereinstimmt
- Stellen Sie sicher, dass keine Firewall-Regeln die Verbindung blockieren

#### Gruppennachrichten werden ignoriert
- Prüfen Sie den `group_id`-Filter -- wenn auf `"dm"` gesetzt, werden Gruppennachrichten ausgeschlossen
- Wenn auf eine bestimmte Gruppen-ID gesetzt, werden nur Nachrichten dieser Gruppe akzeptiert
- Setzen Sie `group_id` auf `null` (oder lassen Sie es weg), um alle Nachrichten zu akzeptieren

#### Nur-Anhang-Nachrichten werden übersprungen
- Dies ist das erwartete Verhalten bei `ignore_attachments = true`
- Setzen Sie `ignore_attachments = false`, um Nur-Anhang-Nachrichten zu verarbeiten

---

## iMessage {#imessage}

> PRX über die macOS Messages-Datenbank und AppleScript-Brücke für native iMessage-Integration mit iMessage verbinden.

### Voraussetzungen

- **Nur macOS** -- iMessage-Integration erfordert macOS (Monterey 12.0 oder neuer empfohlen)
- Ein aktives iMessage-Konto, das in der Messages-App angemeldet ist
- Vollständiger Festplattenzugriff für den PRX-Prozess erteilt (zum Lesen der Messages-Datenbank)

### Schnelleinrichtung

#### 1. Vollständigen Festplattenzugriff erteilen

1. Öffnen Sie **Systemeinstellungen > Datenschutz & Sicherheit > Voller Festplattenzugriff**
2. Fügen Sie die Terminal-Anwendung oder PRX-Binärdatei zur Liste hinzu
3. Starten Sie das Terminal oder den PRX-Prozess neu

#### 2. Konfigurieren

```toml
[channels_config.imessage]
allowed_contacts = ["+1234567890", "user@icloud.com"]
```

#### 3. Überprüfen

```bash
prx channel doctor imessage
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `allowed_contacts` | `[String]` | *erforderlich* | Erlaubte iMessage-Kontakte: Telefonnummern (E.164) oder E-Mail-Adressen. Leer = alle ablehnen |

### Funktionen

- **Native macOS-Integration** -- liest direkt aus der Messages SQLite-Datenbank
- **AppleScript-Brücke** -- sendet Antworten über `osascript` für zuverlässige Nachrichtenzustellung
- **Telefon- und E-Mail-Kontakte** -- Filterung nach Telefonnummern oder Apple-ID-E-Mail-Adressen
- **Moderne macOS-Unterstützung** -- verarbeitet das `attributedBody` Typedstream-Format von macOS Ventura und neuer
- **Polling-basiert** -- prüft regelmäßig die Messages-Datenbank auf neue Nachrichten

### Einschränkungen

- **Nur macOS** -- nicht verfügbar unter Linux oder Windows
- Erfordert vollständigen Festplattenzugriff zum Lesen von `~/Library/Messages/chat.db`
- Die Messages-App muss laufen (oder zumindest angemeldet sein)
- Kann keine Konversationen mit neuen Kontakten initiieren; der Kontakt muss eine bestehende Konversation haben
- Gruppen-iMessage-Chats werden derzeit nicht unterstützt
- Polling-Intervall verursacht leichte Latenz im Vergleich zu Push-basierten Kanälen
- AppleScript-basiertes Senden funktioniert möglicherweise nicht in kopflosen (nur SSH) macOS-Umgebungen

### Fehlerbehebung

#### "Permission denied" beim Lesen der Messages-Datenbank
- Stellen Sie sicher, dass dem PRX-Prozess oder dem übergeordneten Terminal vollständiger Festplattenzugriff gewährt wurde
- Unter macOS Ventura+ überprüfen Sie unter **Systemeinstellungen > Datenschutz & Sicherheit > Voller Festplattenzugriff**
- Starten Sie das Terminal nach Erteilung der Berechtigungen neu

#### Nachrichten werden nicht erkannt
- Überprüfen Sie, ob die Messages-App mit Ihrer Apple-ID angemeldet ist
- Prüfen Sie, ob der Kontakt in `allowed_contacts` enthalten ist (Telefonnummer im E.164-Format oder E-Mail)
- Neue Nachrichten benötigen möglicherweise einen Polling-Zyklus zur Erkennung

#### Antworten werden nicht gesendet
- Stellen Sie sicher, dass die Messages-App läuft (nicht nur angemeldet)
- AppleScript-Versand erfordert GUI-Zugriff; Nur-SSH-Sitzungen können fehlschlagen
- Prüfen Sie die macOS Console.app auf AppleScript-Fehler
