---
title: Applications de messagerie
---

# Applications de messagerie

---

## Telegram {#telegram}

> Connectez PRX a Telegram en utilisant le Bot API officiel avec prise en charge des messages prives, des groupes, des reponses en streaming et des pieces jointes media.

### Prerequis

- Un compte Telegram
- Un token de bot obtenu aupres de [@BotFather](https://t.me/BotFather)
- Les IDs utilisateur Telegram ou noms d'utilisateur des utilisateurs autorises

### Configuration rapide

#### 1. Creer un bot

1. Ouvrez Telegram et envoyez un message a [@BotFather](https://t.me/BotFather)
2. Envoyez `/newbot` et suivez les instructions pour nommer votre bot
3. Copiez le token du bot (format : `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11`)

#### 2. Configurer

Ajoutez les elements suivants a votre fichier de configuration PRX :

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
allowed_users = ["123456789", "your_username"]
```

Si `allowed_users` est laisse vide, PRX entre en **mode appairage** et genere un code d'association unique. Envoyez `/bind <code>` depuis votre compte Telegram pour vous appairer.

#### 3. Verifier

```bash
prx channel doctor telegram
```

### Reference de la configuration

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `bot_token` | `String` | *requis* | Token Bot API Telegram obtenu de @BotFather |
| `allowed_users` | `[String]` | `[]` | IDs utilisateur ou noms d'utilisateur Telegram. Vide = mode appairage. `"*"` = autoriser tous |
| `stream_mode` | `String` | `"none"` | Mode streaming : `"none"`, `"edit"` ou `"typing"`. Le mode edit met a jour progressivement le message de reponse |
| `draft_update_interval_ms` | `u64` | `500` | Intervalle minimum (ms) entre les modifications de message brouillon pour eviter les limites de debit |
| `interrupt_on_new_message` | `bool` | `false` | Quand active, un nouveau message du meme expediteur annule la requete en cours |
| `mention_only` | `bool` | `false` | Quand active, ne repond qu'aux @-mentions dans les groupes. Les MP sont toujours traites |
| `ack_reactions` | `bool` | *herite* | Remplacement du parametre global `ack_reactions`. Se rabat sur `[channels_config].ack_reactions` si non defini |

### Fonctionnalites

- **Messages prives et discussions de groupe** -- repond aux MP et aux conversations de groupe
- **Reponses en streaming** -- les modifications progressives de message montrent la reponse au fur et a mesure de sa generation
- **Mode appairage** -- association par code unique securise lorsqu'aucun utilisateur autorise n'est configure
- **Pieces jointes media** -- gere les documents, photos et legendes
- **Decoupage des longs messages** -- decoupe automatiquement les reponses depassant la limite de 4096 caracteres de Telegram aux limites de mots
- **Reactions d'accuse de reception** -- reagit aux messages entrants pour confirmer la reception
- **Transcription vocale** -- transcrit les messages vocaux lorsque la STT est configuree

### Limitations

- Telegram limite les messages texte a 4 096 caracteres (PRX decoupe automatiquement les messages plus longs)
- Le polling du Bot API introduit une legere latence par rapport au mode webhook
- Les bots ne peuvent pas initier de conversations ; les utilisateurs devrez d'abord envoyer un message au bot
- Les envois de fichiers sont limites a 50 Mo via le Bot API

### Depannage

#### Le bot ne repond pas aux messages
- Verifiez que le token du bot est correct avec `prx channel doctor telegram`
- Verifiez que l'ID utilisateur ou le nom d'utilisateur de l'expediteur est dans `allowed_users`
- Si `allowed_users` est vide, utilisez d'abord `/bind <code>` pour vous appairer

#### Erreurs de limite de debit en streaming
- Augmentez `draft_update_interval_ms` (par ex. a `1000` ou plus)
- Telegram impose des limites de debit par chat sur les modifications de messages

#### Le bot repond en MP mais pas dans les groupes
- Assurez-vous que `mention_only` est defini a `false`, ou mentionnez le bot avec @
- Dans BotFather, desactivez le mode "Group Privacy" pour que le bot puisse voir tous les messages de groupe

---

## Discord {#discord}

> Connectez PRX a Discord en utilisant une application bot avec Gateway WebSocket pour la messagerie en temps reel dans les serveurs et les MP.

### Prerequis

- Un compte Discord
- Une application Discord avec un utilisateur bot cree dans le [Developer Portal](https://discord.com/developers/applications)
- Le bot invite sur votre serveur avec les permissions appropriees

### Configuration rapide

#### 1. Creer une application bot

1. Allez sur le [Discord Developer Portal](https://discord.com/developers/applications)
2. Cliquez sur "New Application" et donnez-lui un nom
3. Naviguez vers la section "Bot" et cliquez sur "Add Bot"
4. Copiez le token du bot
5. Sous "Privileged Gateway Intents", activez **Message Content Intent**

#### 2. Inviter le bot

Generez une URL d'invitation sous "OAuth2 > URL Generator" :
- Portees : `bot`
- Permissions : `Send Messages`, `Read Message History`, `Add Reactions`, `Attach Files`

#### 3. Configurer

```toml
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXXXXXXXXXXXXXXXXXXXX"
allowed_users = ["123456789012345678"]
```

#### 4. Verifier

```bash
prx channel doctor discord
```

### Reference de la configuration

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `bot_token` | `String` | *requis* | Token de bot Discord depuis le Developer Portal |
| `guild_id` | `String` | `null` | ID de guilde (serveur) optionnel pour restreindre le bot a un seul serveur |
| `allowed_users` | `[String]` | `[]` | IDs utilisateur Discord. Vide = refuser tous. `"*"` = autoriser tous |
| `listen_to_bots` | `bool` | `false` | Quand active, traite les messages des autres bots (ignore toujours ses propres messages) |
| `mention_only` | `bool` | `false` | Quand active, ne repond qu'aux messages qui @mentionnent le bot |

### Fonctionnalites

- **Gateway WebSocket** -- livraison de messages en temps reel via l'API Gateway de Discord
- **Support serveur et MP** -- repond dans les canaux de guilde et les messages prives
- **Traitement des pieces jointes texte** -- recupere et integre automatiquement les pieces jointes de type `text/*`
- **Restriction de guilde** -- optionnellement limiter le bot a un seul serveur avec `guild_id`
- **Communication bot-a-bot** -- activez `listen_to_bots` pour les workflows multi-bots
- **Indicateurs de saisie** -- affiche l'etat de saisie pendant la generation des reponses

### Limitations

- Les messages Discord sont limites a 2 000 caracteres (PRX decoupe automatiquement les reponses plus longues)
- Seules les pieces jointes de type MIME `text/*` sont recuperees et integrees ; les autres types de fichiers sont ignores
- Le "Message Content Intent" doit etre active pour que le bot puisse lire le texte des messages
- Necessite une connexion WebSocket stable au Gateway de Discord

### Depannage

#### Le bot est en ligne mais ne repond pas
- Assurez-vous que "Message Content Intent" est active dans le Developer Portal sous les parametres du Bot
- Verifiez que l'ID utilisateur Discord de l'expediteur est dans `allowed_users`
- Verifiez que le bot a les permissions `Send Messages` et `Read Message History` dans le canal

#### Le bot ne fonctionne que dans certains canaux
- Si `guild_id` est defini, le bot ne repond que dans ce serveur specifique
- Verifiez que le bot a ete invite avec les permissions correctes pour chaque canal

#### Les messages des autres bots sont ignores
- Definissez `listen_to_bots = true` pour traiter les messages des autres comptes bot
- Le bot ignore toujours ses propres messages pour eviter les boucles de retour

---

## Slack {#slack}

> Connecter PRX a Slack en utilisant un bot avec des tokens OAuth, Socket Mode pour les evenements en temps reel, and le support des conversations par fil.

### Prerequis

- Un espace de travail Slack ou vous avez la permission d'installer des applications
- A Slack app created at [api.slack.com/apps](https://api.slack.com/apps)
- A bot token (`xoxb-...`) and optionally an app-level token (`xapp-...`) for Socket Mode

### Quick Setup

#### 1. Create a Slack App

1. Go to [api.slack.com/apps](https://api.slack.com/apps) and click "Create New App"
2. Choose "From scratch" et selectionnez votre espace de travail
3. Under "OAuth & Permissions", add these bot scopes:
   - `chat:write`, `channels:history`, `groups:history`, `im:history`, `mpim:history`
   - `files:read`, `files:write`, `reactions:write`, `users:read`
4. Installez l'application dans votre espace de travail and copy the **Bot User OAuth Token** (`xoxb-...`)

#### 2. Enable Socket Mode (recommended)

1. Under "Socket Mode", enable it and generate an app-level token (`xapp-...`) avec le `connections:write` scope
2. Under "Event Subscriptions", subscribe to: `message.channels`, `message.groups`, `message.im`, `message.mpim`

#### 3. Configure

```toml
[channels_config.slack]
bot_token = "xoxb-your-bot-token-here"
app_token = "xapp-your-app-token-here"
allowed_users = ["U01ABCDEF"]
```

#### 4. Verify

```bash
prx channel doctor slack
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `bot_token` | `String` | *required* | Slack bot OAuth token (`xoxb-...`) |
| `app_token` | `String` | `null` | App-level token (`xapp-...`) for Socket Mode. Without this, falls back to polling |
| `channel_id` | `String` | `null` | Restrict le bot to un seul channel. Omit or set `"*"` to listen pour tous les channels |
| `allowed_users` | `[String]` | `[]` | Slack user IDs. Empty = deny all. `"*"` = allow all |
| `interrupt_on_new_message` | `bool` | `false` | When true, un nouveau message depuis le same sender cancels the in-flight request |
| `thread_replies` | `bool` | `true` | When true, replies stay in the originating thread. When false, replies go vers le channel root |
| `mention_only` | `bool` | `false` | When true, only respond to @-mentions. DMs are always processed |

### Fonctionnalites

- **Socket Mode** -- en temps reel event delivery without a public URL (requires `app_token`)
- **Threaded replies** -- automatically replies within the originating thread
- **File attachments** -- downloads and inlines text files; processes images jusqu'a 5 MB
- **User display names** -- resolves Slack user IDs to display names with caching (6-hour TTL)
- **Multi-channel support** -- listen a travers plusieurs channels or restrict to one
- **Typing indicators** -- shows typing status tandis que generating responses
- **Interrupt support** -- cancel in-flight requests when l'utilisateur sends a follow-up

### Limiteations

- Slack messages are limited to 40,000 characters (rarely an issue)
- File downloads are limited to 256 KB for text and 5 MB for images
- Maximum 8 pieces jointes processed per message
- Socket Mode necessite the `connections:write` scope on an app-level token
- Without Socket Mode (`app_token`), the channel falls back to polling with higher latency

### Depannage

#### Bot ne fait pas receive messages
- Verify Socket Mode est active and the `app_token` is correct
- Verifiez que "Event Subscriptions" include the necessary `message.*` events
- Ensure le bot a ete invited vers le channel (`/invite @botname`)

#### Replies go vers le channel au lieu de the thread
- Verifiez que `thread_replies` n'est pas defini to `false`
- Thread replies require the original message to have a `thread_ts`

#### File attachments are not processed
- Ensure le bot dispose des `files:read` scope
- Only `text/*` and common image MIME types sont pris en charge
- Files larger than the size limits are silently skipped

---

## WhatsApp (Cloud API) {#whatsapp}

> Connecter PRX a WhatsApp en utilisant le Meta Business Cloud API for webhook-based messaging avec le WhatsApp Business platform.

### Prerequis

- A [Meta Business account](https://business.facebook.com/)
- A WhatsApp Business API application set up in the [Meta Developer Portal](https://developers.facebook.com/)
- A phone number ID and access token depuis le WhatsApp Business API
- A publicly accessible HTTPS endpoint for webhooks

### Quick Setup

#### 1. Set Up WhatsApp Business API

1. Go vers le [Meta Developer Portal](https://developers.facebook.com/) and create an app
2. Add the "WhatsApp" product to your app
3. Under "WhatsApp > API Setup", note your **Phone Number ID** and generate a **Permanent Access Token**

#### 2. Configure PRX

```toml
[channels_config.whatsapp]
access_token = "EAAxxxxxxxxxxxxxxxxxxxxxxxx"
phone_number_id = "123456789012345"
verify_token = "my-secret-verify-token"
allowed_numbers = ["+1234567890"]
```

#### 3. Set Up Webhooks

1. In the Meta Developer Portal, go to "WhatsApp > Configuration"
2. Set the webhook URL to `https://your-domain.com/whatsapp`
3. Enter the same `verify_token` you configure dans PRX
4. Subscribe vers le `messages` webhook field

#### 4. Verify

```bash
prx channel doctor whatsapp
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `access_token` | `String` | *required* | Permanent access token from Meta Business API |
| `phone_number_id` | `String` | *required* | Phone number ID from Meta Business API. Presence of ce champ selects Cloud API mode |
| `verify_token` | `String` | *required* | Shared secret for webhook verification handshake |
| `app_secret` | `String` | `null` | App secret for webhook signature verification (HMAC-SHA256). Can also be set via `ZEROCLAW_WHATSAPP_APP_SECRET` env var |
| `allowed_numbers` | `[String]` | `[]` | Allowed phone numbers in E.164 format (e.g., `"+1234567890"`). `"*"` = allow all |

### Fonctionnalites

- **Webhook-based messaging** -- receives messages via Meta webhook push notifications
- **E.164 phone number filtering** -- restrict access to specific phone numbers
- **HTTPS enforcement** -- refuses to transmit data over non-HTTPS URLs
- **Webhook signature verification** -- optional HMAC-SHA256 validation with `app_secret`
- **Text and media messages** -- handles incoming text, images, and other media types

### Limiteations

- Requires a publicly accessible HTTPS endpoint for webhook delivery
- Meta's Cloud API has rate limits based on your business tier
- 24-hour messaging window: you ne peut que reply within 24 hours of l'utilisateur's last message (unless using message templates)
- Phone numbers doit etre in E.164 format pour le allowlist

### Depannage

#### Webhook verification fails
- Ensure `verify_token` in PRX config matches exactly what you entered in the Meta Developer Portal
- The webhook endpoint must respond to GET requests avec le `hub.challenge` parameter

#### Messages are not received
- Verifiez que the webhook subscription includes the `messages` field
- Verify the webhook URL is publicly accessible over HTTPS
- Review webhook delivery logs in the Meta Developer Portal

#### "Refusing to transmit over non-HTTPS" error
- All WhatsApp Cloud API communication necessite HTTPS
- Ensure your PRX gateway is behind a TLS-terminating proxy (e.g., Caddy, Nginx with SSL)

::: tip WhatsApp Web Mode
For a native WhatsApp Web client that ne fait pas require Meta Business API setup, see [WhatsApp Web](#whatsapp-web).
:::

---

## WhatsApp Web {#whatsapp-web}

> Connecter PRX a WhatsApp using a native Rust Web client (wa-rs) with de bout en bout encryption, QR code or pair code linking, and full media support.

### Prerequis

- A WhatsApp account avec unn active phone number
- PRX built avec le `whatsapp-web` feature flag
- Non Meta Business API account required

### Quick Setup

#### 1. Enable the Feature Flag

Build PRX with WhatsApp Web support:

```bash
cargo build --release --features whatsapp-web
```

#### 2. Configure

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session.db"
allowed_numbers = ["+1234567890", "*"]
```

For pair code linking (au lieu de QR code):

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session.db"
pair_phone = "15551234567"
allowed_numbers = ["*"]
```

#### 3. Link Your Account

Start PRX. On first run, it will display either:
- A **QR code** in the terminal to scan with your WhatsApp mobile app, or
- A **pair code** if `pair_phone` is set (enter the code in WhatsApp > Linked Devices)

#### 4. Verify

```bash
prx channel doctor whatsapp
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `session_path` | `String` | *required* | Path vers le session SQLite database. Presence of ce champ selects Web mode |
| `pair_phone` | `String` | `null` | Phone number for pair code linking (format: country code + number, e.g., `"15551234567"`). If unset, appairage par code QR is used |
| `pair_code` | `String` | `null` | Custom pair code for linking. Leave empty to let WhatsApp generate one |
| `allowed_numbers` | `[String]` | `[]` | Allowed phone numbers in E.164 format (e.g., `"+1234567890"`). `"*"` = allow all |

### Fonctionnalites

- **Non Meta Business API required** -- se connecte directly comme un linked device en utilisant le WhatsApp Web protocol
- **End-to-end encryption** -- messages are encrypted via Signal Protocol, same comme le official WhatsApp clients
- **QR code and pair code linking** -- two ways to link your WhatsApp account
- **Persistent sessions** -- session state stocke dans a local SQLite database, survives restarts
- **Groups and DMs** -- prend en charge les deux les conversations privees et les discussions de groupe
- **Media messages** -- handles images, documents, and other media types
- **Voice note support** -- transcrit les notes vocales entrantes (lorsque la STT est configuree) et optionnellement replies with voice notes (when TTS is configured)
- **Presence and reactions** -- supports typing indicators and message reactions

### Limiteations

- Requires the `whatsapp-web` feature flag a la compilation
- Only one linked device session est pris en charge per phone number (WhatsApp limitation)
- Session may expire if not used for an extended period; re-linking est requis
- macOS, Linux, and Windows WSL2 only (same as PRX itself)
- WhatsApp may occasionally require re-authentication

### Depannage

#### QR code ne fait pcomme unppear
- Ensure `session_path` is set and the directory is writable
- Verifiez que PRX was built with `--features whatsapp-web`
- Remove the session database and restart to force un nouveau pairing

#### Session expired or disconnected
- Delete the session database au configured `session_path`
- Restart PRX to trigger un nouveau QR code or pair code flow

#### Voice notes are not transcribed
- Configure the `[transcription]` section in your PRX config pour activer STT
- Supported STT backends: OpenAI Whisper, Deepgram, AssemblyAI, Google STT

::: tip Cloud API Mode
Si vous have a Meta Business account and prefer webhook-based messaging, see [WhatsApp (Cloud API)](#whatsapp).
:::

---

## Signal {#signal}

> Connecter PRX a Signal en utilisant le signal-cli daemon's JSON-RPC and SSE API for encrypted messaging in DMs and groups.

### Prerequis

- A phone number registered with Signal
- [signal-cli](https://github.com/AsamK/signal-cli) installed and registered
- signal-cli running in daemon mode with HTTP API enabled

### Quick Setup

#### 1. Install and Register signal-cli

```bash
# Install signal-cli (see https://github.com/AsamK/signal-cli for latest)
# Register your phone number
signal-cli -u +1234567890 register
signal-cli -u +1234567890 verify <verification-code>
```

#### 2. Start the signal-cli Daemon

```bash
signal-cli -u +1234567890 daemon --http localhost:8686
```

#### 3. Configure

```toml
[channels_config.signal]
http_url = "http://127.0.0.1:8686"
account = "+1234567890"
allowed_from = ["+1987654321", "*"]
```

#### 4. Verify

```bash
prx channel doctor signal
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `http_url` | `String` | *required* | Base URL pour le signal-cli HTTP daemon (e.g., `"http://127.0.0.1:8686"`) |
| `account` | `String` | *required* | E.164 phone number of the signal-cli account (e.g., `"+1234567890"`) |
| `group_id` | `String` | `null` | Filter messages by group. `null` = accept all (DMs and groups). `"dm"` = only accept DMs. Specific group ID = only that group |
| `allowed_from` | `[String]` | `[]` | Allowed sender phone numbers in E.164 format. `"*"` = allow all |
| `ignore_attachments` | `bool` | `false` | Skip messages that are attachment-only (no text body) |
| `ignore_stories` | `bool` | `false` | Skip incoming story messages |

### Fonctionnalites

- **End-to-end encryption** -- all messages are encrypted via the Signal Protocol
- **DM and group support** -- handle both direct messages and group conversations
- **SSE event stream** -- listens via Server-Sent Events at `/api/v1/events` for en temps reel delivery
- **JSON-RPC sending** -- sends replies via JSON-RPC at `/api/v1/rpc`
- **Flexible group filtering** -- accept all messages, DMs only, ou un specific group
- **Attachment handling** -- optionally process or skip attachment-only messages

### Limiteations

- Requires signal-cli to be running comme un separate daemon process
- signal-cli doit etre registered and verified avec un valid phone number
- One signal-cli instance supports one phone number
- Group message sending necessite the signal-cli account to be a member of the group
- signal-cli is a Java application with its own resource requirements

### Depannage

#### Cannot connect to signal-cli
- Verify signal-cli daemon is running: `curl http://127.0.0.1:8686/api/v1/about`
- Check the `http_url` matches le daemon's bind address and port
- Ensure no firewall rules are blocking la connexion

#### Messages from groups are ignored
- Check the `group_id` filter -- si defini to `"dm"`, group messages are excluded
- Si defini vers un specific group ID, uniquement messages from that group are accepted
- Set `group_id` to `null` (or omit it) to accept all messages

#### Attachment-only messages are skipped
- This is the expected behavior when `ignore_attachments = true`
- Set `ignore_attachments = false` to process attachment-only messages

---

## iMessage {#imessage}

> Connecter PRX a iMessage en utilisant le macOS Messages database and AppleScript bridge for native iMessage integration.

### Prerequis

- **macOS only** -- iMessage integration necessite macOS (Monterey 12.0 or later recommended)
- An active iMessage account signed dans le Messages app
- Full Disk Access granted vers le PRX process (for reading the Messages database)

### Quick Setup

#### 1. Grant Full Disk Access

1. Open **System Settings > Privacy & Security > Full Disk Access**
2. Add the terminal application or PRX binary to la liste
3. Restart the terminal or PRX process

#### 2. Configure

```toml
[channels_config.imessage]
allowed_contacts = ["+1234567890", "user@icloud.com"]
```

#### 3. Verify

```bash
prx channel doctor imessage
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `allowed_contacts` | `[String]` | *required* | Allowed iMessage contacts: phone numbers (E.164) or email addresses. Empty = deny all |

### Fonctionnalites

- **Native macOS integration** -- reads directly depuis le Messages SQLite database
- **AppleScript bridge** -- sends replies via `osascript` for reliable message delivery
- **Phone and email contacts** -- filter by phone numbers or Apple ID email addresses
- **Modern macOS support** -- handles `attributedBody` typedstream format used in macOS Ventura and later
- **Polling-based** -- periodically checks the Messages database for new messages

### Limiteations

- **macOS only** -- not available on Linux or Windows
- Requires Full Disk Access for reading `~/Library/Messages/chat.db`
- The Messages app doit etre running (or au moins signed in)
- Cannot initiate conversations with new contacts; the contact doit avoir an existing conversation
- Group iMessage chats are not currently supported
- Polling interval introduces slight latency compared to push-based channels
- AppleScript-based sending ne peut pas work in headless (SSH-only) macOS environments

### Depannage

#### "Permission denied" reading Messages database
- Ensure Full Disk Access is granted vers le PRX process or its parent terminal
- On macOS Ventura+, verify under **System Settings > Privacy & Security > Full Disk Access**
- Restart the terminal after granting permissions

#### Messages are not detected
- Verify the Messages app is signed in with your Apple ID
- Verifiez que the contact is in `allowed_contacts` (phone number in E.164 format or email)
- New messages may take a polling cycle to be detected

#### Replies are not sent
- Ensure the Messages app is running (not just signed in)
- AppleScript sending necessite GUI access; SSH-only sessions may fail
- Check macOS Console.app for AppleScript errors
