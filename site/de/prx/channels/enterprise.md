---
title: Enterprise & Offene Protokolle
---

# Enterprise & Offene Protokolle

---

## Lark / Feishu {#lark}

> PRX über die Open Platform API mit WebSocket-Langzeitverbindung oder HTTP-Webhook-Ereigniszustellung mit Lark (international) oder Feishu (China-Festland) verbinden.

### Voraussetzungen

- Ein Lark- oder Feishu-Mandant (Organisation)
- Eine App erstellt in der [Lark Developer Console](https://open.larksuite.com/app) oder [Feishu Developer Console](https://open.feishu.cn/app)
- App-ID, App Secret und Verifizierungstoken von der Entwicklerkonsole

### Schnelleinrichtung

#### 1. Bot-App erstellen

1. Gehen Sie zur Entwicklerkonsole und erstellen Sie eine neue Custom App
2. Unter "Credentials" kopieren Sie die **App ID** und das **App Secret**
3. Unter "Event Subscriptions" kopieren Sie den **Verification Token**
4. Fügen Sie die Bot-Fähigkeit hinzu und konfigurieren Sie Berechtigungen:
   - `im:message`, `im:message.group_at_msg`, `im:message.p2p_msg`

#### 2. Konfigurieren

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
verification_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["ou_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"]
```

Für Feishu (China):

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
verification_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
use_feishu = true
allowed_users = ["*"]
```

#### 3. Überprüfen

```bash
prx channel doctor lark
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `app_id` | `String` | *erforderlich* | App-ID von der Lark/Feishu-Entwicklerkonsole |
| `app_secret` | `String` | *erforderlich* | App Secret von der Entwicklerkonsole |
| `verification_token` | `String` | `null` | Verifizierungstoken für Webhook-Validierung |
| `encrypt_key` | `String` | `null` | Verschlüsselungsschlüssel für Webhook-Nachrichtenentschlüsselung |
| `allowed_users` | `[String]` | `[]` | Erlaubte Benutzer-IDs oder Union-IDs. Leer = alle ablehnen. `"*"` = alle erlauben |
| `mention_only` | `bool` | `false` | Bei true nur auf @-Erwähnungen in Gruppen antworten. DMs werden immer verarbeitet |
| `use_feishu` | `bool` | `false` | Bei true Feishu (CN) API-Endpunkte statt Lark (international) verwenden |
| `receive_mode` | `String` | `"websocket"` | Ereignisempfangsmodus: `"websocket"` (Standard, keine öffentliche URL nötig) oder `"webhook"` |
| `port` | `u16` | `null` | HTTP-Port nur für Webhook-Modus. Erforderlich wenn `receive_mode = "webhook"`, für WebSocket ignoriert |

### Funktionen

- **WebSocket-Langzeitverbindung** -- persistente WSS-Verbindung für Echtzeit-Ereignisse ohne öffentliche URL (Standardmodus)
- **HTTP-Webhook-Modus** -- alternative Ereigniszustellung über HTTP-Callbacks für Umgebungen, die dies erfordern
- **Lark- und Feishu-Unterstützung** -- wechselt automatisch API-Endpunkte zwischen Lark (international) und Feishu (China)
- **Bestätigungsreaktionen** -- reagiert auf eingehende Nachrichten mit sprachspezifischen Reaktionen (zh-CN, zh-TW, en, ja)
- **DM- und Gruppen-Messaging** -- verarbeitet sowohl Privatgespräche als auch Gruppenkonversationen
- **Mandanten-Zugriffstoken-Verwaltung** -- holt und erneuert automatisch Mandanten-Zugriffstoken
- **Nachrichtendeduplizierung** -- verhindert doppeltes Dispatching von WebSocket-Nachrichten innerhalb eines 30-Minuten-Fensters

### Einschränkungen

- WebSocket-Modus erfordert eine stabile ausgehende Verbindung zu Lark/Feishu-Servern
- Webhook-Modus erfordert einen öffentlich erreichbaren HTTPS-Endpunkt
- Der Bot muss einer Gruppe hinzugefügt werden, bevor er Gruppennachrichten empfangen kann
- Feishu und Lark verwenden verschiedene API-Domains; stellen Sie sicher, dass `use_feishu` Ihrer Mandantenregion entspricht
- Enterprise-App-Genehmigung kann je nach Admin-Richtlinien Ihres Mandanten erforderlich sein

### Fehlerbehebung

#### Bot empfängt keine Nachrichten
- Im WebSocket-Modus prüfen Sie, ob ausgehende Verbindungen zu `open.larksuite.com` (oder `open.feishu.cn`) erlaubt sind
- Überprüfen Sie, ob die App die erforderlichen `im:message`-Berechtigungen hat und genehmigt/veröffentlicht wurde
- Stellen Sie sicher, dass der Bot der Gruppe hinzugefügt wurde oder der Benutzer einen DM mit ihm begonnen hat

#### "Verification failed" bei Webhook-Ereignissen
- Prüfen Sie, ob `verification_token` mit dem Wert in der Entwicklerkonsole übereinstimmt
- Bei Verwendung von `encrypt_key` stellen Sie sicher, dass er genau der Konsoleneinstellung entspricht

#### Falsche API-Region
- Wenn Sie einen Feishu (China) Mandanten verwenden, setzen Sie `use_feishu = true`
- Wenn Sie einen Lark (international) Mandanten verwenden, stellen Sie sicher, dass `use_feishu = false` (der Standard) ist

---

## DingTalk {#dingtalk}

> PRX über die Stream-Mode-WebSocket-API für Echtzeit-Bot-Messaging in der Alibaba-Arbeitsplatzplattform mit DingTalk verbinden.

### Voraussetzungen

- Eine DingTalk-Organisation (Unternehmen oder Team)
- Eine Bot-Anwendung erstellt in der [DingTalk Developer Console](https://open-dev.dingtalk.com/)
- Client-ID (AppKey) und Client Secret (AppSecret) von der Entwicklerkonsole

### Schnelleinrichtung

#### 1. DingTalk-Bot erstellen

1. Gehen Sie zur [DingTalk Open Platform](https://open-dev.dingtalk.com/) und melden Sie sich an
2. Erstellen Sie eine neue "Enterprise Internal Application" (oder "H5 Micro Application")
3. Fügen Sie die "Robot"-Fähigkeit zu Ihrer Anwendung hinzu
4. Unter "Credentials" kopieren Sie die **Client ID** (AppKey) und das **Client Secret** (AppSecret)
5. Aktivieren Sie "Stream Mode" unter der Bot-Konfiguration

#### 2. Konfigurieren

```toml
[channels_config.dingtalk]
client_id = "dingxxxxxxxxxxxxxxxxxx"
client_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["manager1234"]
```

#### 3. Überprüfen

```bash
prx channel doctor dingtalk
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `client_id` | `String` | *erforderlich* | Client-ID (AppKey) von der DingTalk-Entwicklerkonsole |
| `client_secret` | `String` | *erforderlich* | Client Secret (AppSecret) von der Entwicklerkonsole |
| `allowed_users` | `[String]` | `[]` | Erlaubte DingTalk-Mitarbeiter-IDs. Leer = alle ablehnen. `"*"` = alle erlauben |

### Funktionen

- **Stream-Mode-WebSocket** -- persistente WebSocket-Verbindung zum DingTalk-Gateway für Echtzeit-Nachrichtenzustellung
- **Keine öffentliche URL erforderlich** -- Stream Mode stellt eine ausgehende Verbindung her, kein eingehendes Webhook-Setup nötig
- **Private und Gruppenchats** -- verarbeitet sowohl 1:1-Konversationen als auch Gruppenchat-Nachrichten
- **Sitzungs-Webhooks** -- antwortet über pro-Nachricht-Sitzungs-Webhook-URLs, die von DingTalk bereitgestellt werden
- **Automatische Gateway-Registrierung** -- registriert sich beim DingTalk-Gateway, um einen WebSocket-Endpunkt und ein Ticket zu erhalten
- **Konversationstyp-Erkennung** -- unterscheidet zwischen Privatgesprächen und Gruppenkonversationen

### Einschränkungen

- Stream Mode erfordert eine stabile ausgehende WebSocket-Verbindung zu DingTalk-Servern
- Antworten verwenden pro-Nachricht-Sitzungs-Webhooks, die ablaufen können, wenn sie nicht zeitnah verwendet werden
- Bot muss von einem Admin zum Gruppenchat hinzugefügt werden, bevor er Gruppennachrichten empfangen kann
- DingTalk-APIs sind hauptsächlich auf Chinesisch dokumentiert; internationale Unterstützung ist begrenzt
- Enterprise-Admin-Genehmigung kann für die Bereitstellung interner Anwendungen erforderlich sein

### Fehlerbehebung

#### Bot verbindet sich nicht mit DingTalk
- Überprüfen Sie, ob `client_id` und `client_secret` korrekt sind
- Stellen Sie sicher, dass "Stream Mode" in der DingTalk-Entwicklerkonsole unter Bot-Einstellungen aktiviert ist
- Prüfen Sie, ob ausgehende Verbindungen zu DingTalk-Servern nicht durch eine Firewall blockiert werden

#### Nachrichten werden empfangen, aber Antworten schlagen fehl
- Sitzungs-Webhooks sind pro Nachricht und können ablaufen; stellen Sie sicher, dass Antworten zeitnah gesendet werden
- Prüfen Sie, ob der Bot die notwendigen API-Berechtigungen in der Entwicklerkonsole hat

#### Gruppennachrichten werden nicht empfangen
- Der Bot muss explizit von einem Admin zur Gruppe hinzugefügt werden
- Überprüfen Sie, ob die Mitarbeiter-ID des Absenders in `allowed_users` enthalten ist, oder setzen Sie `allowed_users = ["*"]`

---

## Mattermost {#mattermost}

> PRX über die REST API v4 für Messaging in dieser Open-Source, selbstgehosteten Slack-Alternative mit Mattermost verbinden.

### Voraussetzungen

- Ein Mattermost-Server (selbstgehostet oder Cloud)
- Ein Bot-Konto in Mattermost mit einem persönlichen Zugriffstoken erstellt
- Der Bot in die Kanäle eingeladen, in denen er arbeiten soll

### Schnelleinrichtung

#### 1. Bot-Konto erstellen

1. Gehen Sie zu **Systemkonsole > Integrationen > Bot-Konten** und aktivieren Sie Bot-Konten
2. Gehen Sie zu **Integrationen > Bot-Konten > Bot-Konto hinzufügen**
3. Setzen Sie Benutzernamen, Anzeigenamen und Rolle
4. Kopieren Sie das generierte **Zugriffstoken**

Alternativ erstellen Sie ein reguläres Benutzerkonto und generieren ein persönliches Zugriffstoken unter **Profil > Sicherheit > Persönliche Zugriffstoken**.

#### 2. Konfigurieren

```toml
[channels_config.mattermost]
url = "https://mattermost.example.com"
bot_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
channel_id = "abc123def456ghi789"
allowed_users = ["user123456"]
```

#### 3. Überprüfen

```bash
prx channel doctor mattermost
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `url` | `String` | *erforderlich* | Mattermost-Server-URL (z.B. `"https://mattermost.example.com"`) |
| `bot_token` | `String` | *erforderlich* | Bot-Zugriffstoken oder persönliches Zugriffstoken |
| `channel_id` | `String` | `null` | Optionale Kanal-ID zur Beschränkung des Bots auf einen einzelnen Kanal |
| `allowed_users` | `[String]` | `[]` | Erlaubte Mattermost-Benutzer-IDs. Leer = alle ablehnen. `"*"` = alle erlauben |
| `thread_replies` | `bool` | `true` | Bei true werden Antworten im ursprünglichen Beitrag gethreaded. Bei false gehen Antworten zum Kanalstamm |
| `mention_only` | `bool` | `false` | Bei true nur auf Nachrichten antworten, die den Bot @-erwähnen |

### Funktionen

- **REST API v4** -- verwendet die Standard-Mattermost-API zum Senden und Empfangen von Nachrichten
- **Thread-Antworten** -- antwortet automatisch im ursprünglichen Thread
- **Tipp-Indikatoren** -- zeigt Tipp-Status während der Antwortgenerierung
- **Selbstgehostet-freundlich** -- funktioniert mit jeder Mattermost-Bereitstellung, keine externen Abhängigkeiten
- **Kanaleinschränkung** -- optional den Bot mit `channel_id` auf einen einzelnen Kanal beschränken
- **Erwähnungsfilterung** -- nur auf @-Erwähnungen in geschäftigen Kanälen antworten

### Einschränkungen

- Verwendet Polling statt WebSocket für die Nachrichtenzustellung, was leichte Latenz verursacht
- Der Bot muss Mitglied des Kanals sein, um Nachrichten lesen und senden zu können
- Bot-Konten erfordern einen Systemadministrator zur Aktivierung in der Mattermost-Systemkonsole
- Dateianhang-Verarbeitung wird derzeit nicht unterstützt
- Abschließende Schrägstriche in der URL werden automatisch entfernt

### Fehlerbehebung

#### Bot antwortet nicht
- Überprüfen Sie, ob die `url` keinen abschließenden Schrägstrich hat (wird automatisch entfernt, aber prüfen Sie doppelt)
- Bestätigen Sie die Gültigkeit des Bot-Tokens: `curl -H "Authorization: Bearer <token>" https://your-mm.com/api/v4/users/me`
- Stellen Sie sicher, dass der Bot zum Kanal hinzugefügt wurde

#### Antworten gehen an die falsche Stelle
- Wenn `thread_replies = true`, werden Antworten im `root_id` des Originalbeitrags gethreaded
- Wenn die Originalnachricht nicht in einem Thread ist, wird ein neuer Thread erstellt
- Setzen Sie `thread_replies = false`, um immer zum Kanalstamm zu posten

#### Bot antwortet auf alles im Kanal
- Setzen Sie `mention_only = true`, um nur bei @-Erwähnung zu antworten
- Alternativ beschränken Sie auf einen dedizierten Kanal mit `channel_id`

---

## Nextcloud Talk {#nextcloud-talk}

> PRX über die OCS-API und Webhook-basierte Nachrichtenzustellung für selbstgehostetes Team-Messaging mit Nextcloud Talk verbinden.

### Voraussetzungen

- Eine Nextcloud-Instanz (Version 25 oder neuer empfohlen) mit aktivierter Talk-App
- Ein Bot-App-Token für die OCS-API-Authentifizierung
- Webhook-Konfiguration für eingehende Nachrichtenzustellung

### Schnelleinrichtung

#### 1. Bot-App-Token erstellen

In Nextcloud ein App-Passwort generieren:
1. Gehen Sie zu **Einstellungen > Sicherheit > Geräte & Sitzungen**
2. Erstellen Sie ein neues App-Passwort mit einem beschreibenden Namen (z.B. "PRX Bot")
3. Kopieren Sie das generierte Token

Alternativ für die Nextcloud Talk Bot-API (Nextcloud 27+):
1. Verwenden Sie `occ` zum Registrieren eines Bots: `php occ talk:bot:setup "PRX" <secret> <webhook-url>`

#### 2. Konfigurieren

```toml
[channels_config.nextcloud_talk]
base_url = "https://cloud.example.com"
app_token = "xxxxx-xxxxx-xxxxx-xxxxx-xxxxx"
allowed_users = ["admin", "alice"]
```

#### 3. Webhooks einrichten

Konfigurieren Sie Ihren Nextcloud-Talk-Bot, um Webhook-Ereignisse an den Gateway-Endpunkt von PRX zu senden:

```
POST https://your-prx-domain.com/nextcloud-talk
```

#### 4. Überprüfen

```bash
prx channel doctor nextcloud_talk
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `base_url` | `String` | *erforderlich* | Nextcloud-Basis-URL (z.B. `"https://cloud.example.com"`) |
| `app_token` | `String` | *erforderlich* | Bot-App-Token für OCS-API-Bearer-Authentifizierung |
| `webhook_secret` | `String` | `null` | Gemeinsames Geheimnis für HMAC-SHA256-Webhook-Signaturverifizierung. Kann auch über `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET` Umgebungsvariable gesetzt werden |
| `allowed_users` | `[String]` | `[]` | Erlaubte Nextcloud-Actor-IDs. Leer = alle ablehnen. `"*"` = alle erlauben |

### Funktionen

- **Webhook-basierte Zustellung** -- empfängt Nachrichten über HTTP-Webhook-Push von Nextcloud Talk
- **OCS-API-Antworten** -- sendet Antworten über die Nextcloud Talk OCS REST-API
- **HMAC-SHA256-Verifizierung** -- optionale Webhook-Signaturvalidierung mit `webhook_secret`
- **Mehrere Payload-Formate** -- unterstützt sowohl Legacy/benutzerdefiniertes Format als auch Activity Streams 2.0-Format (Nextcloud Talk Bot-Webhooks)
- **Selbstgehostet** -- funktioniert mit jeder Nextcloud-Instanz, alle Daten bleiben auf Ihrer Infrastruktur

### Einschränkungen

- Erfordert einen öffentlich erreichbaren HTTPS-Endpunkt für die Webhook-Zustellung (oder einen Reverse-Proxy)
- Nextcloud Talk Bot-API ist ab Nextcloud 27+ verfügbar; ältere Versionen erfordern benutzerdefiniertes Webhook-Setup
- Der Bot muss im Talk-Raum registriert sein, um Nachrichten zu empfangen
- Datei- und Medienanhang-Verarbeitung wird derzeit nicht unterstützt
- Webhook-Payloads mit Millisekunden-Zeitstempeln werden automatisch auf Sekunden normalisiert

### Fehlerbehebung

#### Webhook-Ereignisse werden nicht empfangen
- Überprüfen Sie, ob die Webhook-URL öffentlich erreichbar ist und auf `https://your-domain/nextcloud-talk` zeigt
- Stellen Sie sicher, dass der Bot im Talk-Raum registriert ist
- Prüfen Sie Nextcloud-Server-Logs auf Webhook-Zustellungsfehler

#### Signaturverifizierung schlägt fehl
- Stellen Sie sicher, dass `webhook_secret` mit dem bei der Bot-Registrierung verwendeten Geheimnis übereinstimmt
- Das Geheimnis kann über die Konfiguration oder die `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET`-Umgebungsvariable gesetzt werden

#### Antworten werden nicht gepostet
- Überprüfen Sie, ob `base_url` korrekt und vom PRX-Server aus erreichbar ist
- Prüfen Sie, ob das `app_token` die Berechtigung hat, Nachrichten im Raum zu posten
- Prüfen Sie die OCS-API-Antwort auf Authentifizierungs- oder Berechtigungsfehler

---

## QQ {#qq}

> PRX über die offizielle Bot-API mit Unterstützung für Privatnachrichten, Gruppenchats, Gilden und Medienanhänge mit QQ verbinden.

### Voraussetzungen

- Ein QQ-Konto (privat oder geschäftlich)
- Eine Bot-Anwendung, registriert auf der [QQ Open Platform](https://q.qq.com/)
- Eine App-ID und ein App Secret von der Entwicklerkonsole
- Der Bot muss genehmigt und veröffentlicht sein (Sandbox-Modus zum Testen verfügbar)

### Schnelleinrichtung

#### 1. QQ-Bot erstellen

1. Gehen Sie zur [QQ Open Platform](https://q.qq.com/) und melden Sie sich mit Ihrem QQ-Konto an
2. Navigieren Sie zu "Applications" und erstellen Sie eine neue Bot-Anwendung
3. Geben Sie Bot-Name, Beschreibung und Avatar ein
4. Unter "Development Settings" kopieren Sie die **App ID** und das **App Secret**
5. Konfigurieren Sie die Intents des Bots (Nachrichtentypen, die der Bot empfangen soll)
6. Zum Testen aktivieren Sie den Sandbox-Modus, der den Bot auf eine bestimmte Test-Gilde beschränkt

#### 2. Konfigurieren

Fügen Sie Folgendes zu Ihrer PRX-Konfigurationsdatei hinzu:

```toml
[channels_config.qq]
app_id = "102012345"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["user_openid_1", "user_openid_2"]
sandbox = true
```

Setzen Sie `sandbox = false`, sobald der Bot für den Produktionseinsatz genehmigt wurde.

#### 3. Überprüfen

```bash
prx channel doctor qq
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `app_id` | `String` | *erforderlich* | Anwendungs-ID von der QQ Open Platform Entwicklerkonsole |
| `app_secret` | `String` | *erforderlich* | Anwendungsgeheimnis von der Entwicklerkonsole |
| `allowed_users` | `[String]` | `[]` | Erlaubte Benutzer-OpenIDs. Leer = Pairing-Modus. `"*"` = alle erlauben |
| `sandbox` | `bool` | `false` | Bei true Verbindung zum Sandbox-Gateway zum Testen |
| `intents` | `[String]` | `["guilds", "guild_messages", "direct_messages"]` | Ereignis-Intents zum Abonnieren |
| `stream_mode` | `String` | `"none"` | Streaming-Modus: `"none"` oder `"typing"`. Tipp-Modus sendet einen Tipp-Indikator während der Generierung |
| `interrupt_on_new_message` | `bool` | `false` | Bei true bricht eine neue Nachricht desselben Absenders die laufende Anfrage ab |
| `mention_only` | `bool` | `false` | Bei true nur auf @-Erwähnungen in Gruppen- oder Gildenkanälen antworten. DMs werden immer verarbeitet |
| `ack_reactions` | `bool` | *geerbt* | Überschreibung für die globale `ack_reactions`-Einstellung. Fällt auf `[channels_config].ack_reactions` zurück, wenn nicht gesetzt |

### Funktionsweise

PRX verbindet sich mit der QQ Bot-API über einen WebSocket-basierten Ereignisstrom. Der Verbindungslebenszyklus ist:

1. **Authentifizierung** -- PRX erhält ein Zugriffstoken über die App-ID und das App Secret via OAuth2 Client Credentials
2. **Gateway-Erkennung** -- der Bot fordert die WebSocket-Gateway-URL von der QQ-API an
3. **Sitzungsaufbau** -- eine WebSocket-Verbindung wird zum Gateway mit dem Zugriffstoken geöffnet
4. **Intent-Abonnement** -- der Bot deklariert, welche Ereignistypen er empfangen möchte
5. **Ereignisschleife** -- eingehende Nachrichten werden an die PRX-Agent-Schleife weitergeleitet; Antworten werden über die REST-API gesendet

```
QQ Gateway (WSS) ──► PRX Channel Handler ──► Agent Loop
                                                │
QQ REST API ◄───── Reply with message ◄────────┘
```

### Funktionen

- **Gilden- und Gruppen-Messaging** -- antwortet auf Nachrichten in QQ-Gilden (Kanälen) und Gruppenchats
- **Direktnachrichten** -- verarbeitet 1:1-Privatkonversationen mit Benutzern
- **Pairing-Modus** -- sichere einmalige Codebindung, wenn keine erlaubten Benutzer konfiguriert sind
- **Medienanhänge** -- unterstützt Senden und Empfangen von Bildern, Dateien und Rich-Media-Karten
- **Markdown-Antworten** -- QQ-Bots unterstützen eine Teilmenge der Markdown-Formatierung in Antworten
- **Bestätigungsreaktionen** -- reagiert auf eingehende Nachrichten zur Empfangsbestätigung, wenn aktiviert
- **Sandbox-Modus** -- Bot in einer isolierten Gildenumgebung testen, bevor er in die Produktion geht
- **Automatische Token-Erneuerung** -- Zugriffstoken werden automatisch vor Ablauf erneuert
- **Plattformübergreifend** -- funktioniert auf QQ Desktop, Mobil und QQ für Linux

### Nachrichtentypen

Die QQ Bot-API unterstützt mehrere Nachrichteninhaltstypen:

| Typ | Richtung | Beschreibung |
|-----|----------|-------------|
| Text | Senden / Empfangen | Klartextnachrichten, bis zu 2.048 Zeichen |
| Markdown | Senden | Formatierter Text mit QQs Markdown-Teilmenge |
| Bild | Senden / Empfangen | Bildanhänge (JPEG, PNG, GIF) |
| Datei | Empfangen | Dateianhänge von Benutzern |
| Rich Embed | Senden | Strukturierte Kartennachrichten mit Titel, Beschreibung und Vorschaubild |
| Ark-Vorlage | Senden | Vorlagenbasierte Rich-Nachrichten mit QQs Ark-System |

### Intents

Intents steuern, welche Ereignisse der Bot empfängt. Verfügbare Intents:

| Intent | Ereignisse | Hinweise |
|--------|-----------|---------|
| `guilds` | Gilde erstellen, aktualisieren, löschen | Gilden-Metadatenänderungen |
| `guild_members` | Mitglied hinzufügen, aktualisieren, entfernen | Erfordert erhöhte Berechtigungen |
| `guild_messages` | Nachrichten in Gilden-Textkanälen | Häufigster Intent |
| `guild_message_reactions` | Reaktion hinzufügen/entfernen in Gilden | Emoji-Reaktionen |
| `direct_messages` | Private DMs mit dem Bot | Immer empfohlen |
| `group_and_c2c` | Gruppenchats und C2C-Nachrichten | Erfordert separate Genehmigung |
| `interaction` | Button-Klicks und Interaktionen | Für interaktive Nachrichtenkomponenten |

### Einschränkungen

- Die QQ Bot-API ist regionsbeschränkt; Bots sind hauptsächlich in Festlandchina verfügbar
- Sandbox-Modus beschränkt den Bot auf eine einzelne Test-Gilde mit einer kleinen Anzahl von Mitgliedern
- Produktions-Bots erfordern eine Genehmigung vom QQ Open Platform Review-Team
- Gruppenchat und C2C-Messaging erfordern einen separaten Berechtigungsantrag
- Datei-Uploads sind auf 20 MB pro Anhang begrenzt
- Nachrichteninhaltsmoderation wird von QQ erzwungen; Nachrichten mit verbotenem Inhalt werden stillschweigend verworfen
- Ratenbegrenzungen gelten: ca. 5 Nachrichten pro Sekunde pro Gilde, 2 pro Sekunde für DMs
- Der Bot kann keine Konversationen initiieren; Benutzer oder Admins müssen den Bot zuerst hinzufügen

### Fehlerbehebung

#### Bot verbindet sich nicht mit dem QQ-Gateway

- Überprüfen Sie `app_id` und `app_secret` mit `prx channel doctor qq`
- Im Sandbox-Modus stellen Sie sicher, dass `sandbox = true` gesetzt ist (Sandbox und Produktion verwenden verschiedene Gateways)
- Prüfen Sie, ob ausgehende Verbindungen zu `api.sgroup.qq.com` und dem WebSocket-Gateway nicht blockiert sind

#### Bot verbindet sich, empfängt aber keine Nachrichten

- Überprüfen Sie, ob die richtigen `intents` für Ihren Anwendungsfall konfiguriert sind
- In Gildenkanälen muss dem Bot möglicherweise die Berechtigung "Nachrichten empfangen" von einem Gilden-Admin erteilt werden
- Prüfen Sie, ob die OpenID des sendenden Benutzers in `allowed_users` enthalten ist, oder setzen Sie `allowed_users = ["*"]`

#### Antworten werden nicht zugestellt

- QQ erzwingt Inhaltsmoderation; prüfen Sie die PRX-Logs auf Ablehnungsantworten von der API
- Stellen Sie sicher, dass der Bot die Berechtigung "Nachrichten senden" in der Ziel-Gilde oder -Gruppe hat
- Für DM-Antworten muss der Benutzer dem Bot zuerst geschrieben haben, um die Konversation zu öffnen

#### Token-Erneuerungsfehler

- Das App Secret wurde möglicherweise in der Entwicklerkonsole rotiert; aktualisieren Sie die Konfiguration mit dem neuen Secret
- Netzwerkprobleme können die Token-Erneuerung verhindern; prüfen Sie die Konnektivität zu `bots.qq.com`

### Verwandte Seiten

- [Kanalübersicht](/de/prx/channels/)
- [DingTalk](#dingtalk) -- ähnliches Setup für die DingTalk-Plattform
- [Lark](#lark) -- ähnliches Setup für Lark / Feishu
- [Sicherheit: Pairing](/de/prx/security/policy-engine#pairing) -- Details zum einmaligen Bindungscode-Pairing

---

## LINQ {#linq}

> PRX über die Linq Partner V3-API für Multi-Protokoll-Mobilnachrichten mit iMessage, RCS und SMS verbinden.

### Voraussetzungen

- Ein [Linq](https://linqapp.com) Partner-Konto mit API-Zugriff
- Ein Linq-API-Token
- Eine über Linq bereitgestellte Telefonnummer zum Senden von Nachrichten

### Schnelleinrichtung

#### 1. API-Zugangsdaten erhalten

1. Registrieren Sie sich für ein Linq Partner-Konto unter [linqapp.com](https://linqapp.com)
2. Erhalten Sie Ihr **API Token** vom Partner-Dashboard
3. Notieren Sie die Ihrem Konto zugewiesene **Telefonnummer** zum Senden

#### 2. Konfigurieren

```toml
[channels_config.linq]
api_token = "your-linq-api-token"
from_phone = "+15551234567"
allowed_senders = ["+1987654321"]
```

#### 3. Webhooks einrichten

Konfigurieren Sie Linq, um Webhook-Ereignisse an den Gateway-Endpunkt von PRX zu senden:

```
POST https://your-prx-domain.com/linq
```

#### 4. Überprüfen

```bash
prx channel doctor linq
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `api_token` | `String` | *erforderlich* | Linq Partner API-Token (wird als Bearer-Auth verwendet) |
| `from_phone` | `String` | *erforderlich* | Telefonnummer zum Senden (E.164-Format, z.B. `"+15551234567"`) |
| `signing_secret` | `String` | `null` | Webhook-Signierungsgeheimnis für HMAC-Signaturverifizierung |
| `allowed_senders` | `[String]` | `[]` | Erlaubte Absender-Telefonnummern im E.164-Format. `"*"` = alle erlauben |

### Funktionen

- **Multi-Protokoll-Messaging** -- Senden und Empfangen über iMessage, RCS und SMS durch eine einzige Integration
- **Webhook-basierte Zustellung** -- empfängt Nachrichten über HTTP-Webhook-Push von Linq
- **Bildunterstützung** -- verarbeitet eingehende Bildanhänge und rendert sie als Bildmarker
- **Ausgehend/Eingehend-Erkennung** -- filtert automatisch eigene ausgehende Nachrichten heraus
- **Signaturverifizierung** -- optionale HMAC-Webhook-Signaturvalidierung mit `signing_secret`
- **E.164-Telefonnummernfilterung** -- Zugriff auf bestimmte Absender-Telefonnummern beschränken

### Einschränkungen

- Erfordert einen öffentlich erreichbaren HTTPS-Endpunkt für die Webhook-Zustellung
- Linq Partner API-Zugriff erfordert ein Partner-Konto (kein Verbraucher-Konto)
- Nachrichtenzustellung hängt vom Messaging-Protokoll des Empfängers ab (iMessage, RCS oder SMS-Fallback)
- Nur Bild-MIME-Typen werden für Inline-Anhänge verarbeitet; andere Medientypen werden übersprungen
- API-Ratenbegrenzungen hängen von Ihrer Linq Partner-Stufe ab

### Fehlerbehebung

#### Webhook-Ereignisse werden nicht empfangen
- Überprüfen Sie, ob die Webhook-URL öffentlich erreichbar ist und auf `https://your-domain/linq` zeigt
- Prüfen Sie das Linq Partner-Dashboard auf Webhook-Zustellungsprotokolle und Fehler
- Stellen Sie sicher, dass das PRX-Gateway läuft und auf dem richtigen Port lauscht

#### Nachrichten werden gesendet, aber Antworten schlagen fehl
- Überprüfen Sie, ob das `api_token` gültig ist und nicht abgelaufen ist
- Prüfen Sie, ob `from_phone` eine gültige, bereitgestellte Telefonnummer in Ihrem Linq-Konto ist
- Prüfen Sie die Linq-API-Antwort auf Fehlerdetails

#### Bot antwortet auf eigene Nachrichten
- Dies sollte nicht passieren; PRX filtert ausgehende Nachrichten automatisch über die Felder `is_from_me` und `direction`
- Wenn es auftritt, prüfen Sie, ob das Webhook-Payload-Format der erwarteten Linq V3-Struktur entspricht

---

## Matrix {#matrix}

> PRX über die Client-Server-API mit optionaler Ende-zu-Ende-Verschlüsselung (E2EE) und raumbasiertem Messaging mit dem Matrix-Netzwerk verbinden.

### Voraussetzungen

- Ein Matrix-Homeserver (z.B. [matrix.org](https://matrix.org) oder selbstgehosteter Synapse/Dendrite)
- Ein Bot-Konto auf dem Homeserver mit einem Zugriffstoken
- Die Raum-ID, in der der Bot lauschen soll
- PRX mit dem `[channels_config]`-Feature-Flag kompiliert

### Schnelleinrichtung

#### 1. Bot-Konto erstellen

Erstellen Sie ein Konto auf Ihrem Matrix-Homeserver für den Bot. Sie können Element oder die Befehlszeile verwenden:

```bash
# Mit curl gegen die Homeserver-API
curl -X POST "https://matrix.org/_matrix/client/v3/register" \
  -H "Content-Type: application/json" \
  -d '{"username": "prx-bot", "password": "secure-password", "auth": {"type": "m.login.dummy"}}'
```

#### 2. Zugriffstoken abrufen

```bash
curl -X POST "https://matrix.org/_matrix/client/v3/login" \
  -H "Content-Type: application/json" \
  -d '{"type": "m.login.password", "user": "prx-bot", "password": "secure-password"}'
```

#### 3. Bot in einen Raum einladen

Laden Sie das Bot-Konto über Ihren Matrix-Client in den Raum ein, in dem es arbeiten soll. Notieren Sie die Raum-ID (Format: `!abc123:matrix.org`).

#### 4. Konfigurieren

```toml
[channels_config.matrix]
homeserver = "https://matrix.org"
access_token = "syt_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
room_id = "!abc123def456:matrix.org"
allowed_users = ["@alice:matrix.org", "@bob:matrix.org"]
```

#### 5. Überprüfen

```bash
prx channel doctor matrix
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `homeserver` | `String` | *erforderlich* | Matrix-Homeserver-URL (z.B. `"https://matrix.org"`) |
| `access_token` | `String` | *erforderlich* | Matrix-Zugriffstoken für das Bot-Konto |
| `user_id` | `String` | `null` | Matrix-Benutzer-ID (z.B. `"@bot:matrix.org"`). Wird für Sitzungswiederherstellung verwendet |
| `device_id` | `String` | `null` | Matrix-Geräte-ID. Wird für E2EE-Sitzungskontinuität verwendet |
| `room_id` | `String` | *erforderlich* | Raum-ID zum Lauschen (z.B. `"!abc123:matrix.org"`) |
| `allowed_users` | `[String]` | `[]` | Erlaubte Matrix-Benutzer-IDs. Leer = alle ablehnen. `"*"` = alle erlauben |

### Funktionen

- **Ende-zu-Ende-Verschlüsselung** -- unterstützt verschlüsselte Räume mit matrix-sdk und Vodozemac
- **Raumbasiertes Messaging** -- lauscht und antwortet in einem bestimmten Matrix-Raum
- **Nachrichtenreaktionen** -- reagiert auf Nachrichten zur Empfangs- und Abschlussbestätigung
- **Lesebestätigungen** -- sendet Lesebestätigungen für verarbeitete Nachrichten
- **Sitzungspersistenz** -- speichert Kryptositzungen lokal für E2EE-Kontinuität über Neustarts
- **Homeserver-unabhängig** -- funktioniert mit jedem Matrix-Homeserver (Synapse, Dendrite, Conduit usw.)

### Einschränkungen

- Lauscht derzeit in einem einzelnen Raum (über `room_id` gesetzt)
- Erfordert das `[channels_config]`-Feature-Flag zur Kompilierzeit
- E2EE-Schlüsselbackup und Cross-Signing-Verifizierung werden noch nicht unterstützt
- Große Räume mit hohem Nachrichtenaufkommen können den Ressourcenverbrauch erhöhen
- Der Bot muss in den Raum eingeladen werden, bevor er lauschen kann

### Fehlerbehebung

#### Bot antwortet nicht in verschlüsselten Räumen
- Stellen Sie sicher, dass `user_id` und `device_id` für korrektes E2EE-Sitzungsmanagement gesetzt sind
- Löschen Sie den lokalen Kryptospeicher und starten Sie neu, um Verschlüsselungssitzungen neu aufzubauen
- Überprüfen Sie, ob das Bot-Konto von Raummitgliedern verifiziert/vertraut wurde

#### "Room not found"-Fehler
- Bestätigen Sie das Raum-ID-Format (`!`-Präfix, `:homeserver`-Suffix)
- Stellen Sie sicher, dass der Bot eingeladen wurde und dem Raum beigetreten ist
- Raum-Aliase (z.B. `#room:matrix.org`) werden nicht unterstützt; verwenden Sie die Raum-ID

#### Zugriffstoken abgelehnt
- Zugriffstoken können ablaufen; generieren Sie ein neues über die Login-API
- Stellen Sie sicher, dass das Token zum richtigen Homeserver gehört

---

## E-Mail {#email}

> PRX über IMAP zum Empfangen und SMTP zum Senden mit jedem E-Mail-Anbieter verbinden -- mit IDLE-Push-Unterstützung für Echtzeitlieferung.

### Voraussetzungen

- Ein E-Mail-Konto mit aktiviertem IMAP- und SMTP-Zugriff
- IMAP/SMTP-Server-Hostnamen und -Ports
- E-Mail-Zugangsdaten (Benutzername und Passwort oder anwendungsspezifisches Passwort)

### Schnelleinrichtung

#### 1. IMAP-Zugriff aktivieren

Für die meisten E-Mail-Anbieter:
- **Gmail**: IMAP in Gmail-Einstellungen > Weiterleitung und POP/IMAP aktivieren, dann ein [App-Passwort](https://myaccount.google.com/apppasswords) generieren
- **Outlook**: IMAP ist standardmäßig aktiviert; verwenden Sie ein App-Passwort bei aktiver 2FA
- **Selbstgehostet**: Stellen Sie sicher, dass Ihr Mailserver IMAP aktiviert hat

#### 2. Konfigurieren

```toml
[channels_config.email]
imap_host = "imap.gmail.com"
imap_port = 993
smtp_host = "smtp.gmail.com"
smtp_port = 465
username = "your-bot@gmail.com"
password = "your-app-password"
from_address = "your-bot@gmail.com"
allowed_senders = ["trusted-user@example.com"]
```

#### 3. Überprüfen

```bash
prx channel doctor email
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `imap_host` | `String` | *erforderlich* | IMAP-Server-Hostname (z.B. `"imap.gmail.com"`) |
| `imap_port` | `u16` | `993` | IMAP-Server-Port (993 für TLS) |
| `imap_folder` | `String` | `"INBOX"` | IMAP-Ordner zum Polling auf neue Nachrichten |
| `smtp_host` | `String` | *erforderlich* | SMTP-Server-Hostname (z.B. `"smtp.gmail.com"`) |
| `smtp_port` | `u16` | `465` | SMTP-Server-Port (465 für implizites TLS, 587 für STARTTLS) |
| `smtp_tls` | `bool` | `true` | TLS für SMTP-Verbindungen verwenden |
| `username` | `String` | *erforderlich* | E-Mail-Benutzername für IMAP/SMTP-Authentifizierung |
| `password` | `String` | *erforderlich* | E-Mail-Passwort oder anwendungsspezifisches Passwort |
| `from_address` | `String` | *erforderlich* | Absenderadresse für ausgehende E-Mails |
| `idle_timeout_secs` | `u64` | `1740` | IDLE-Zeitlimit in Sekunden vor Wiederverbindung (Standard: 29 Minuten gemäß RFC 2177) |
| `allowed_senders` | `[String]` | `[]` | Erlaubte Absenderadressen oder Domänen. Leer = alle ablehnen. `"*"` = alle erlauben |
| `default_subject` | `String` | `"PRX Message"` | Standard-Betreffzeile für ausgehende E-Mails |

### Funktionen

- **IMAP IDLE** -- Echtzeit-Push-Benachrichtigungen für neue E-Mails (RFC 2177), keine Polling-Verzögerung
- **TLS-Verschlüsselung** -- Verbindungen zu IMAP- und SMTP-Servern sind per TLS verschlüsselt
- **MIME-Parsing** -- verarbeitet mehrteilige E-Mails, extrahiert Textinhalt und Anhänge
- **Domänenebene-Filterung** -- ganze Domänen erlauben (z.B. `"@company.com"`) in der Absender-Allowlist
- **Automatische Wiederverbindung** -- stellt IDLE-Verbindung nach dem 29-Minuten-Zeitlimit wieder her
- **Antwort-Threading** -- antwortet im ursprünglichen E-Mail-Thread mit korrekten `In-Reply-To`-Headern

### Einschränkungen

- Verarbeitet nur E-Mails im konfigurierten IMAP-Ordner (Standard: INBOX)
- HTML-E-Mails werden als Klartext verarbeitet (HTML-Tags werden entfernt)
- Große Anhänge werden je nach Speicherbeschränkungen möglicherweise nicht vollständig verarbeitet
- Einige E-Mail-Anbieter erfordern anwendungsspezifische Passwörter bei aktivierter 2FA
- IDLE-Unterstützung hängt vom IMAP-Server ab; die meisten modernen Server unterstützen sie

### Fehlerbehebung

#### Verbindung zum IMAP-Server nicht möglich
- Überprüfen Sie, ob `imap_host` und `imap_port` für Ihren Anbieter korrekt sind
- Stellen Sie sicher, dass IMAP-Zugriff in Ihren E-Mail-Kontoeinstellungen aktiviert ist
- Bei Gmail generieren Sie ein App-Passwort (reguläre Passwörter werden bei 2FA blockiert)
- Prüfen Sie, ob TLS nicht durch eine Firewall blockiert wird

#### E-Mails werden nicht erkannt
- Überprüfen Sie, ob `imap_folder` korrekt ist (Standard: `"INBOX"`)
- Prüfen Sie, ob die Absenderadresse oder Domäne in `allowed_senders` enthalten ist
- Einige Anbieter können eine Verzögerung haben, bevor E-Mails in IMAP erscheinen

#### Antworten werden nicht gesendet
- Überprüfen Sie `smtp_host`, `smtp_port` und `smtp_tls`-Einstellungen passend zu Ihrem Anbieter
- Prüfen Sie SMTP-Authentifizierungsdaten (gleicher `username`/`password` wie IMAP, oder separate SMTP-Zugangsdaten)
- Prüfen Sie Server-Logs auf SMTP-Ablehnungsgründe (z.B. SPF/DKIM-Fehler)

---

## IRC {#irc}

> PRX über TLS mit Internet Relay Chat (IRC)-Servern verbinden -- mit Unterstützung für Kanäle, DMs und mehrere Authentifizierungsmethoden.

### Voraussetzungen

- Ein IRC-Server zum Verbinden (z.B. Libera.Chat, OFTC oder ein privater Server)
- Ein Spitzname für den Bot
- TLS-aktivierter IRC-Server (Port 6697 ist der Standard)

### Schnelleinrichtung

#### 1. Server wählen und Spitznamen registrieren (optional)

Für öffentliche Netzwerke wie Libera.Chat möchten Sie möglicherweise den Spitznamen Ihres Bots bei NickServ registrieren:

```
/msg NickServ REGISTER <password> <email>
```

#### 2. Konfigurieren

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
channels = ["#my-channel"]
allowed_users = ["mynick", "*"]
```

Mit NickServ-Authentifizierung:

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
channels = ["#my-channel", "#another-channel"]
allowed_users = ["*"]
nickserv_password = "your-nickserv-password"
```

#### 3. Überprüfen

```bash
prx channel doctor irc
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `server` | `String` | *erforderlich* | IRC-Server-Hostname (z.B. `"irc.libera.chat"`) |
| `port` | `u16` | `6697` | IRC-Server-Port (6697 für TLS) |
| `nickname` | `String` | *erforderlich* | Bot-Spitzname im IRC-Netzwerk |
| `username` | `String` | *Spitzname* | IRC-Benutzername (Standard ist der Spitzname, wenn nicht gesetzt) |
| `channels` | `[String]` | `[]` | IRC-Kanäle, denen beim Verbinden beigetreten wird (z.B. `["#channel1", "#channel2"]`) |
| `allowed_users` | `[String]` | `[]` | Erlaubte Spitznamen (Groß-/Kleinschreibung wird ignoriert). Leer = alle ablehnen. `"*"` = alle erlauben |
| `server_password` | `String` | `null` | Server-Passwort (für Bouncer wie ZNC) |
| `nickserv_password` | `String` | `null` | NickServ IDENTIFY-Passwort für Spitznamen-Authentifizierung |
| `sasl_password` | `String` | `null` | SASL PLAIN-Passwort für IRCv3-Authentifizierung |
| `verify_tls` | `bool` | `true` | TLS-Zertifikat des Servers überprüfen |

### Funktionen

- **TLS-Verschlüsselung** -- alle Verbindungen verwenden TLS für Sicherheit
- **Mehrere Authentifizierungsmethoden** -- unterstützt Server-Passwort, NickServ IDENTIFY und SASL PLAIN (IRCv3)
- **Multi-Kanal-Unterstützung** -- gleichzeitiges Beitreten und Antworten in mehreren Kanälen
- **Kanal- und DM-Unterstützung** -- verarbeitet sowohl Kanal-PRIVMSG als auch Direktnachrichten
- **Klartextausgabe** -- Antworten werden automatisch für IRC angepasst (kein Markdown, keine Code-Blöcke)
- **Intelligente Nachrichtenaufteilung** -- lange Nachrichten werden unter Berücksichtigung der IRC-Zeilenlängenbegrenzungen aufgeteilt
- **Verbindungs-Keepalive** -- antwortet auf Server-PING-Nachrichten und erkennt tote Verbindungen (5-Minuten-Lesezeitlimit)
- **Monotone Nachrichten-IDs** -- stellt eindeutige Nachrichtenreihenfolge unter Burst-Verkehr sicher

### Einschränkungen

- IRC ist nur Klartext; Markdown, HTML und Rich-Formatierung werden nicht unterstützt
- Nachrichten unterliegen IRC-Zeilenlängenbegrenzungen (typischerweise 512 Bytes einschließlich Protokoll-Overhead)
- Keine integrierte Medien- oder Dateifreigabefähigkeit
- Verbindung kann abbrechen, wenn der Server keine Antwort auf PING innerhalb des Zeitlimits erhält
- Einige IRC-Netzwerke haben Anti-Flood-Maßnahmen, die den Bot ratenbegrenzen können
- Spitznamenwechsel und Wiederverbindung nach Netzwerk-Splits werden behandelt, können aber kurze Unterbrechungen verursachen

### Fehlerbehebung

#### Verbindung zum IRC-Server nicht möglich
- Überprüfen Sie, ob `server`-Hostname und `port` korrekt sind
- Stellen Sie sicher, dass Port 6697 (TLS) nicht durch eine Firewall blockiert wird
- Bei Verwendung eines selbstsignierten Zertifikats setzen Sie `verify_tls = false`

#### Bot tritt Kanälen bei, antwortet aber nicht
- Prüfen Sie, ob der Spitzname des Absenders in `allowed_users` enthalten ist (Groß-/Kleinschreibung wird ignoriert)
- Setzen Sie `allowed_users = ["*"]`, um alle Benutzer zum Testen zu erlauben
- Überprüfen Sie, ob der Bot die Berechtigung hat, im Kanal zu sprechen (nicht stummgeschaltet oder gebannt)

#### NickServ-Authentifizierung schlägt fehl
- Stellen Sie sicher, dass `nickserv_password` korrekt ist
- Der Bot-Spitzname muss bei NickServ registriert sein, bevor er sich identifizieren kann
- Einige Netzwerke erfordern SASL-Authentifizierung statt NickServ; verwenden Sie in dem Fall `sasl_password`
