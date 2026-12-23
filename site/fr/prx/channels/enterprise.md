---
title: Entreprise et protocoles ouverts
---

# Entreprise et protocoles ouverts

---

## Lark / Feishu {#lark}

> Connecter PRX a Lark (international) or Feishu (China mainland) en utilisant le Open Plateforme API with WebSocket long-connection or HTTP webhook event delivery.

### Prerequis

- A Lark or Feishu tenant (organization)
- An app created in the [Lark Developer Console](https://open.larksuite.com/app) or [Feishu Developer Console](https://open.feishu.cn/app)
- App ID, App Secret, and Verification Token depuis le developer console

### Quick Setup

#### 1. Create a Bot App

1. Go vers le developer console and create un nouveau Custom App
2. Under "Credentials", copy the **App ID** and **App Secret**
3. Under "Event Subscriptions", copy the **Verification Token**
4. Add le bot capability and configure permissions:
   - `im:message`, `im:message.group_at_msg`, `im:message.p2p_msg`

#### 2. Configure

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
verification_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["ou_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"]
```

For Feishu (China):

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
verification_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
use_feishu = true
allowed_users = ["*"]
```

#### 3. Verify

```bash
prx channel doctor lark
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `app_id` | `String` | *required* | App ID depuis le Lark/Feishu developer console |
| `app_secret` | `String` | *required* | App Secret depuis le developer console |
| `verification_token` | `String` | `null` | Verification token for webhook validation |
| `encrypt_key` | `String` | `null` | Encrypt key for webhook message decryption |
| `allowed_users` | `[String]` | `[]` | Allowed user IDs or union IDs. Empty = deny all. `"*"` = allow all |
| `mention_only` | `bool` | `false` | When true, only respond to @-mentions in groups. DMs are always processed |
| `use_feishu` | `bool` | `false` | When true, use Feishu (CN) API endpoints au lieu de Lark (international) |
| `receive_mode` | `String` | `"websocket"` | Event receive mode: `"websocket"` (default, no public URL needed) or `"webhook"` |
| `port` | `u16` | `null` | HTTP port for webhook mode only. Requis when `receive_mode = "webhook"`, ignored for websocket |

### Fonctionnalites

- **WebSocket long-connection** -- persistent WSS connection for en temps reel events without a public URL (default mode)
- **HTTP webhook mode** -- alternative event delivery via HTTP callbacks for environments that require it
- **Support Lark et Feishu** -- bascule automatiquement API endpoints between Lark (international) and Feishu (China)
- **Acknowledgement reactions** -- reacts to incoming messages with locale-appropriate reactions (zh-CN, zh-TW, en, ja)
- **Messagerie directe et de groupe** -- gere a la fois les conversations privees et les discussions de groupe
- **Tenant access token management** -- automatically obtains and refreshes tenant access tokens
- **Message deduplication** -- empeche double-dispatch of WebSocket messages within a 30-minute window

### Limiteations

- WebSocket mode necessite a stable outbound connection to Lark/Feishu servers
- Webhook mode necessite a publicly accessible HTTPS endpoint
- Le bot doit etre added vers un group before it can receive group messages
- Feishu and Lark use different API domains; ensure `use_feishu` matches your tenant region
- Enterprise app approval peut etre required en fonction de your tenant's admin policies

### Depannage

#### Bot ne fait pas receive messages
- In websocket mode, check that outbound connections to `open.larksuite.com` (or `open.feishu.cn`) are allowed
- Verify the app dispose des required `im:message` permissions and a ete approved/published
- Ensure le bot a ete added vers le group or l'utilisateur has started a DM with it

#### "Verification failed" on webhook events
- Verifiez que `verification_token` matches la valeur in the developer console
- If using `encrypt_key`, ensure it matches the console setting exactly

#### Wrong API region
- If using a Feishu (China) tenant, set `use_feishu = true`
- If using a Lark (international) tenant, ensure `use_feishu = false` (la valeur par defaut)

---

## DingTalk {#dingtalk}

> Connecter PRX a DingTalk en utilisant le Stream Mode WebSocket API for en temps reel bot messaging in the Alibaba workplace platform.

### Prerequis

- A DingTalk organization (enterprise or team)
- A bot application created in the [DingTalk Developer Console](https://open-dev.dingtalk.com/)
- Client ID (AppKey) and Client Secret (AppSecret) depuis le developer console

### Quick Setup

#### 1. Create a DingTalk Bot

1. Go vers le [DingTalk Open Plateforme](https://open-dev.dingtalk.com/) and sign in
2. Create un nouveau "Enterprise Internal Application" (or "H5 Micro Application")
3. Add the "Robot" capability to your application
4. Under "Credentials", copy the **Client ID** (AppKey) and **Client Secret** (AppSecret)
5. Enable "Stream Mode" under le bot configuration

#### 2. Configure

```toml
[channels_config.dingtalk]
client_id = "dingxxxxxxxxxxxxxxxxxx"
client_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["manager1234"]
```

#### 3. Verify

```bash
prx channel doctor dingtalk
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `client_id` | `String` | *required* | Client ID (AppKey) depuis le DingTalk developer console |
| `client_secret` | `String` | *required* | Client Secret (AppSecret) depuis le developer console |
| `allowed_users` | `[String]` | `[]` | Allowed DingTalk staff IDs. Empty = deny all. `"*"` = allow all |

### Fonctionnalites

- **Stream Mode WebSocket** -- persistent WebSocket connection to DingTalk's gateway for en temps reel message delivery
- **Non public URL required** -- Stream Mode establishes an outbound connection, no inbound webhook setup needed
- **Private and discussions de groupe** -- gere a la fois 1:1 conversations and group chat messages
- **Session webhooks** -- replies via per-message session webhook URLs fourni par DingTalk
- **Automatic gateway registration** -- registers with DingTalk's gateway to obtain a WebSocket endpoint and ticket
- **Conversation type detection** -- distinguishes between les conversations privees et les discussions de groupe

### Limiteations

- Stream Mode necessite a stable outbound WebSocket connection to DingTalk servers
- Replies use per-message session webhooks, which may expire if not used promptly
- Bot doit etre added vers un group chat by an admin before it can receive group messages
- Les API DingTalk sont principalement documentees en chinois; le support international est limite
- Enterprise admin approval peut etre required to deploy internal applications

### Depannage

#### Bot ne fait pas connect to DingTalk
- Verify `client_id` and `client_secret` are correct
- Ensure "Stream Mode" est active in the DingTalk developer console under bot settings
- Verifiez que outbound connections to DingTalk servers are not blocked par un firewall

#### Messages are received but replies fail
- Session webhooks are per-message and may expire; ensure replies sont envoyes promptly
- Verifiez que le bot dispose des necessary API permissions in the developer console

#### Group messages are not received
- Le bot doit etre explicitly added vers le group by an admin
- Verify the sender's staff ID is in `allowed_users`, or set `allowed_users = ["*"]`

---

## Mattermost {#mattermost}

> Connecter PRX a Mattermost en utilisant le REST API v4 for messaging in this open-source, self-hosted Slack alternative.

### Prerequis

- A Mattermost server (self-hosted or cloud)
- A bot account created in Mattermost avec un personal access token
- Le bot invited vers le channels where it should operate

### Quick Setup

#### 1. Create a Bot Account

1. Go to **System Console > Integrations > Bot Accounts** and enable bot accounts
2. Go to **Integrations > Bot Accounts > Add Bot Account**
3. Set a username, display name, and role
4. Copy the generated **Access Token**

Alternatively, create a regular user account and generate a personal access token under **Profile > Security > Personal Access Tokens**.

#### 2. Configure

```toml
[channels_config.mattermost]
url = "https://mattermost.example.com"
bot_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
channel_id = "abc123def456ghi789"
allowed_users = ["user123456"]
```

#### 3. Verify

```bash
prx channel doctor mattermost
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `url` | `String` | *required* | Mattermost server URL (e.g., `"https://mattermost.example.com"`) |
| `bot_token` | `String` | *required* | Bot access token or personal access token |
| `channel_id` | `String` | `null` | Optionnel channel ID to restrict le bot to un seul channel |
| `allowed_users` | `[String]` | `[]` | Allowed Mattermost user IDs. Empty = deny all. `"*"` = allow all |
| `thread_replies` | `bool` | `true` | When true, replies thread sur le original post. When false, replies go vers le channel root |
| `mention_only` | `bool` | `false` | When true, only respond to messages that @-mention le bot |

### Fonctionnalites

- **REST API v4** -- uses the standard Mattermost API for sending and receiving messages
- **Threaded replies** -- automatically replies within the originating thread
- **Typing indicators** -- shows typing status tandis que generating responses
- **Self-hosted friendly** -- works avec unny Mattermost deployment, no external dependencies
- **Channel restriction** -- optionally limit le bot to un seul channel with `channel_id`
- **Mention filtering** -- only respond to @-mentions in busy channels

### Limiteations

- Uses polling plutot que WebSocket for message delivery, introducing slight latency
- Le bot doit etre a member of the channel to read and send messages
- Bot accounts require System Admin pour activer in Mattermost System Console
- File attachment processing is not currently supported
- Trailing slashes in l'URL sont automatiquement stripped

### Depannage

#### Bot ne fait pas respond
- Verify the `url` n'a pas de a trailing slash (elle est automatiquement supprimee, mais verifiez)
- Confirm le bot token is valid: `curl -H "Authorization: Bearer <token>" https://your-mm.com/api/v4/users/me`
- Ensure le bot a ete added vers le channel

#### Replies go vers le wrong place
- If `thread_replies = true`, replies thread sur le original post's `root_id`
- Si le original message is not in a thread, un nouveau thread is created
- Set `thread_replies = false` to always post vers le channel root

#### Bot responds to everything in the channel
- Set `mention_only = true` to only respond when @-mentioned
- Alternatively, restrict vers un dedicated channel with `channel_id`

---

## Nextcloud Talk {#nextcloud-talk}

> Connecter PRX a Nextcloud Talk en utilisant le OCS API and webhook-based message delivery for self-hosted team messaging.

### Prerequis

- A Nextcloud instance (version 25 or later recommended) avec le Talk app enabled
- A bot app token for OCS API authentication
- Webhook configuration for incoming message delivery

### Quick Setup

#### 1. Create a Bot App Token

In Nextcloud, generate an app password:
1. Go to **Settings > Security > Devices & Sessions**
2. Create un nouveau app password avec un descriptive name (e.g., "PRX Bot")
3. Copy the generated token

Alternatively, for Nextcloud Talk Bot API (Nextcloud 27+):
1. Use `occ` to register un bot: `php occ talk:bot:setup "PRX" <secret> <webhook-url>`

#### 2. Configure

```toml
[channels_config.nextcloud_talk]
base_url = "https://cloud.example.com"
app_token = "xxxxx-xxxxx-xxxxx-xxxxx-xxxxx"
allowed_users = ["admin", "alice"]
```

#### 3. Set Up Webhooks

Configure your Nextcloud Talk bot to send webhook events to PRX's gateway endpoint:

```
POST https://your-prx-domain.com/nextcloud-talk
```

#### 4. Verify

```bash
prx channel doctor nextcloud_talk
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `base_url` | `String` | *required* | Nextcloud base URL (e.g., `"https://cloud.example.com"`) |
| `app_token` | `String` | *required* | Bot app token for OCS API bearer authentication |
| `webhook_secret` | `String` | `null` | Shared secret for HMAC-SHA256 webhook signature verification. Can also be set via `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET` env var |
| `allowed_users` | `[String]` | `[]` | Allowed Nextcloud actor IDs. Empty = deny all. `"*"` = allow all |

### Fonctionnalites

- **Webhook-based delivery** -- receives messages via HTTP webhook push from Nextcloud Talk
- **OCS API replies** -- sends responses via le Nextcloud Talk OCS REST API
- **HMAC-SHA256 verification** -- optional webhook signature validation with `webhook_secret`
- **Multiple payload formats** -- prend en charge les deux legacy/custom format and Activity Streams 2.0 format (Nextcloud Talk bot webhooks)
- **Self-hosted** -- works avec unny Nextcloud instance, keeping all data on your infrastructure

### Limiteations

- Requires a publicly accessible HTTPS endpoint for webhook delivery (or a reverse proxy)
- Nextcloud Talk bot API est disponible from Nextcloud 27+; older versions require custom webhook setup
- Le bot doit etre registered in the Talk room to receive messages
- File and media attachment handling is not currently supported
- Webhook payloads using millisecond timestamps sont automatiquement normalized to seconds

### Depannage

#### Webhook events are not received
- Verify the webhook URL is publicly accessible and points to `https://your-domain/nextcloud-talk`
- Ensure le bot est enregistre in the Talk room
- Check Nextcloud server logs for webhook delivery errors

#### Signature verification fails
- Ensure `webhook_secret` matches the secret used when registering le bot
- The secret peut etre set via config ou le `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET` variable d'environnement

#### Replies are not posted
- Verify `base_url` is correct and accessible depuis le PRX server
- Verifiez que the `app_token` has permission to post messages in the room
- Review the OCS API response for authentication or permissien cas d'erreurs

---

## QQ {#qq}

> Connecter PRX a QQ en utilisant le official Bot API avec prise en charge de messages prives, discussions de groupe, guilds, and media attachments.

### Prerequis

- A QQ account (personal or enterprise)
- A bot application registered sur le [QQ Open Plateforme](https://q.qq.com/)
- An App ID and App Secret depuis le developer console
- Le bot doit etre approved and published (sandbox mode available for testing)

### Quick Setup

#### 1. Create a QQ Bot

1. Go vers le [QQ Open Plateforme](https://q.qq.com/) and sign in with your QQ account
2. Navigate to "Applications" and create un nouveau bot application
3. Fill in le bot name, description, and avatar
4. Under "Development Settings", copy the **App ID** and **App Secret**
5. Configure le bot's intents (message types le bot should receive)
6. For testing, enable sandbox mode which limits le bot vers un designated test guild

#### 2. Configure

Add les elements suivants to your PRX config file:

```toml
[channels_config.qq]
app_id = "102012345"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["user_openid_1", "user_openid_2"]
sandbox = true
```

Set `sandbox = false` once le bot a ete approved for production use.

#### 3. Verify

```bash
prx channel doctor qq
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `app_id` | `String` | *required* | Application ID depuis le QQ Open Plateforme developer console |
| `app_secret` | `String` | *required* | Application secret depuis le developer console |
| `allowed_users` | `[String]` | `[]` | Allowed user OpenIDs. Empty = pairing mode. `"*"` = allow all |
| `sandbox` | `bool` | `false` | When true, connect to le sandbox gateway for testing |
| `intents` | `[String]` | `["guilds", "guild_messages", "direct_messages"]` | Event intents to subscribe to |
| `stream_mode` | `String` | `"none"` | Streaming mode: `"none"` or `"typing"`. Typing mode sends a typing indicator tandis que generating |
| `interrupt_on_new_message` | `bool` | `false` | When true, un nouveau message depuis le same sender cancels the in-flight request |
| `mention_only` | `bool` | `false` | When true, only respond to @-mentions in group or guild channels. DMs are always processed |
| `ack_reactions` | `bool` | *herite* | Override pour le global `ack_reactions` setting. Falls back to `[channels_config].ack_reactions` if unset |

### Fonctionnement

PRX se connecte vers le QQ Bot API using a WebSocket-based event stream. La connexion lifecycle is:

1. **Authentication** -- PRX obtains an access token en utilisant le App ID and App Secret via OAuth2 client credentials
2. **Gateway discovery** -- le bot requests the WebSocket gateway URL depuis le QQ API
3. **Session establishment** -- a WebSocket connection is opened vers le gateway avec le access token
4. **Intent subscription** -- le bot declares which event types it wants to receive
5. **Event loop** -- incoming messages are dispatched vers le PRX boucle de l'agent; replies sont envoyes via the REST API

```
QQ Gateway (WSS) ──► PRX Channel Handler ──► Agent Loop
                                                │
QQ REST API ◄───── Reply with message ◄────────┘
```

### Fonctionnalites

- **Guild and group messaging** -- responds to messages in QQ guilds (channels) and discussions de groupe
- **Direct messages** -- handles 1:1 private conversations with users
- **Pairing mode** -- secure one-time code binding when no allowed users sont configures
- **Media attachments** -- prend en charge l'envoi et la reception images, files, and media enrichis cards
- **Markdown responses** -- QQ bots support a subset of Markdown formatting in replies
- **Acknowledgement reactions** -- reacts to incoming messages to confirm receipt lorsqu'active
- **Sandbox mode** -- test le bot in an isolated guild environment before production deployment
- **Automatic token refresh** -- access tokens are refreshed automatically before expiration
- **Cross-platform** -- works on QQ desktop, mobile, and QQ for Linux

### Message Types

The QQ Bot API supports several message content types:

| Type | Direction | Description |
|------|-----------|-------------|
| Text | Send / Receive | Plain text messages, jusqu'a 2,048 characters |
| Markdown | Send | Formatted text with QQ's Markdown subset |
| Image | Send / Receive | Image attachments (JPEG, PNG, GIF) |
| File | Receive | File attachments from users |
| Rich embed | Send | Structured card messages with title, description, and thumbnail |
| Ark template | Send | Template-based rich messages using QQ's Ark system |

### Intents

Intents control which events le bot receives. Available intents:

| Intent | Events | Nontes |
|--------|--------|-------|
| `guilds` | Guild create, update, delete | Guild metadata changes |
| `guild_members` | Member add, update, remove | Requires elevated permissions |
| `guild_messages` | Messages in guild text channels | Most common intent |
| `guild_message_reactions` | Reaction add/remove in guilds | Emoji reactions |
| `direct_messages` | Private DMs with le bot | Always recommended |
| `group_and_c2c` | Group chats and C2C messages | Requires separate approval |
| `interaction` | Button clicks and interactions | For interactive message components |

### Limiteations

- The QQ Bot API is region-restricted; bots are principalement disponible dans mainland China
- Sandbox mode limits le bot to un seul test guild avec un small number of members
- Production bots require approval depuis le QQ Open Plateforme review team
- Group chat and C2C messaging require un separe permission application
- File uploads are limited to 20 MB per attachment
- Message content moderation is enforced by QQ; messages containing prohibited content are silently dropped
- Rate limits apply: approximately 5 messages per second per guild, 2 per second for DMs
- Le bot ne peut pas initiate conversations; users or admins must add le bot first

### Depannage

#### Bot ne fait pas connect vers le QQ gateway

- Verify `app_id` and `app_secret` are correct with `prx channel doctor qq`
- If using sandbox mode, ensure `sandbox = true` is set (sandbox et production use different gateways)
- Verifiez que outbound connections to `api.sgroup.qq.com` and the WebSocket gateway are not blocked

#### Bot se connecte but ne fait pas receive messages

- Verifiez que the correct `intents` sont configures for your cas d'utilisation
- In guild channels, le bot may devrez be granted the "Receive Messages" permission par un guild admin
- Verifiez que the sending user's OpenID is in `allowed_users`, or set `allowed_users = ["*"]`

#### Replies are not delivered

- QQ applique content moderation; check the PRX logs for rejection responses from l'API
- Ensure le bot has "Send Messages" permission in the target guild or group
- For DM replies, l'utilisateur doit avoir messaged le bot first to open the conversation

#### Token refresh failures

- The App Secret may ont ete rotated in the developer console; update the config avec le new secret
- Network issues can prevent token refresh; check connectivity to `bots.qq.com`

### Voir aussi Pages

- [Channels Overview](/fr/prx/channels/)
- [DingTalk](#dingtalk) -- similar setup pour le DingTalk platform
- [Lark](#lark) -- similar setup for Lark / Feishu
- [Security: Pairing](/fr/prx/security/policy-engine#pairing) -- details on one-time bind code pairing

---

## LINQ {#linq}

> Connecter PRX a iMessage, RCS, and SMS messaging via le Linq Partner V3 API for multi-protocol mobile messaging.

### Prerequis

- A [Linq](https://linqapp.com) Partner account with API access
- A Linq API token
- A phone number provisioned through Linq for sending messages

### Quick Setup

#### 1. Get API Credentials

1. Sign up pour un Linq Partner account at [linqapp.com](https://linqapp.com)
2. Obtain your **API Token** depuis le partner dashboard
3. Nonte the **phone number** assigned to your account for sending

#### 2. Configure

```toml
[channels_config.linq]
api_token = "your-linq-api-token"
from_phone = "+15551234567"
allowed_senders = ["+1987654321"]
```

#### 3. Set Up Webhooks

Configure Linq to send webhook events to PRX's gateway endpoint:

```
POST https://your-prx-domain.com/linq
```

#### 4. Verify

```bash
prx channel doctor linq
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `api_token` | `String` | *required* | Linq Partner API token (used as Bearer auth) |
| `from_phone` | `String` | *required* | Phone number to send from (E.164 format, e.g., `"+15551234567"`) |
| `signing_secret` | `String` | `null` | Webhook signing secret for HMAC signature verification |
| `allowed_senders` | `[String]` | `[]` | Allowed sender phone numbers in E.164 format. `"*"` = allow all |

### Fonctionnalites

- **Messagerie multi-protocole** -- send and receive via iMessage, RCS, and SMS via un single integration
- **Webhook-based delivery** -- receives messages via HTTP webhook push from Linq
- **Image support** -- traite les pieces jointes d'images entrantes et les affiche comme marqueurs d'images
- **Outbound/inbound detection** -- automatically filters out your own outbound messages
- **Signature verification** -- optional HMAC webhook signature validation with `signing_secret`
- **E.164 phone number filtering** -- restrict access to specific sender phone numbers

### Limiteations

- Requires a publicly accessible HTTPS endpoint for webhook delivery
- Linq Partner API access necessite a partner account (not a consumer account)
- Message delivery depend de the recipient's messaging protocol (iMessage, RCS, or SMS fallback)
- Only image MIME types are processed for inline attachments; other media types are skipped
- API rate limits depend on your Linq Partner tier

### Depannage

#### Webhook events are not received
- Verify the webhook URL is publicly accessible and points to `https://your-domain/linq`
- Check the Linq partner dashboard for webhook delivery logs and errors
- Ensure the PRX gateway is running and listening sur le correct port

#### Messages sont envoyes but replies fail
- Verifiez que le `api_token` est valide et n'a pas expire
- Verifiez que `from_phone` is a valid, provisioned phone number on your Linq account
- Review the Linq API response for error details

#### Bot replies to its own messages
- This ne devrait pas happen; PRX automatiquement filters outbound messages using `is_from_me` and `direction` fields
- If it occurs, check that the webhook payload format matches the expected Linq V3 structure

---

## Matrix {#matrix}

> Connecter PRX a the Matrix network en utilisant le Client-Server API with optional de bout en bout encryption (E2EE) and room-based messaging.

### Prerequis

- A Matrix homeserver (e.g., [matrix.org](https://matrix.org), or self-hosted Synapse/Dendrite)
- A bot account sur le homeserver avec unn access token
- The room ID where le bot should listen
- PRX built avec le `[channels_config]` feature flag

### Quick Setup

#### 1. Create a Bot Account

Create an account on your Matrix homeserver for le bot. You can use Element or la commande line:

```bash
# Using curl against the homeserver API
curl -X POST "https://matrix.org/_matrix/client/v3/register" \
  -H "Content-Type: application/json" \
  -d '{"username": "prx-bot", "password": "secure-password", "auth": {"type": "m.login.dummy"}}'
```

#### 2. Get an Access Token

```bash
curl -X POST "https://matrix.org/_matrix/client/v3/login" \
  -H "Content-Type: application/json" \
  -d '{"type": "m.login.password", "user": "prx-bot", "password": "secure-password"}'
```

#### 3. Invite the Bot vers un Room

From your Matrix client, invite le bot account vers le room where it should operate. Nonte the room ID (format: `!abc123:matrix.org`).

#### 4. Configure

```toml
[channels_config.matrix]
homeserver = "https://matrix.org"
access_token = "syt_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
room_id = "!abc123def456:matrix.org"
allowed_users = ["@alice:matrix.org", "@bob:matrix.org"]
```

#### 5. Verify

```bash
prx channel doctor matrix
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `homeserver` | `String` | *required* | Matrix homeserver URL (e.g., `"https://matrix.org"`) |
| `access_token` | `String` | *required* | Matrix access token for le bot account |
| `user_id` | `String` | `null` | Matrix user ID (e.g., `"@bot:matrix.org"`). Used for session restoration |
| `device_id` | `String` | `null` | Matrix device ID. Used for E2EE session continuity |
| `room_id` | `String` | *required* | Room ID to listen in (e.g., `"!abc123:matrix.org"`) |
| `allowed_users` | `[String]` | `[]` | Allowed Matrix user IDs. Empty = deny all. `"*"` = allow all |

### Fonctionnalites

- **End-to-end encryption** -- supports encrypted rooms using matrix-sdk with Vodozemac
- **Room-based messaging** -- listens and responds in a specific Matrix room
- **Message reactions** -- reacts to messages to acknowledge receipt and completion
- **Read receipts** -- sends read receipts for processed messages
- **Session persistence** -- stocke crypto sessions locally for E2EE continuity across restarts
- **Homeserver agnostic** -- works avec unny Matrix homeserver (Synapse, Dendrite, Conduit, etc.)

### Limiteations

- Currently listens in un seul room (set via `room_id`)
- Requires the `[channels_config]` feature flag a la compilation
- E2EE key backup and cross-signing verification are not yet supported
- Large rooms with high message volume may increase resource usage
- Le bot doit etre invited vers le room before it can listen

### Depannage

#### Bot ne fait pas respond in encrypted rooms
- Ensure `user_id` and `device_id` are set for proper E2EE session management
- Delete the local crypto store and restart to re-establish encryption sessions
- Verify le bot account a ete verified/trusted by room members

#### "Room not found" error
- Confirm the room ID format is correct (`!` prefix, `:homeserver` suffix)
- Ensure le bot a ete invited to and has joined the room
- Room aliases (e.g., `#room:matrix.org`) ne sont pas pris en charge; use the room ID

#### Access token rejected
- Access tokens can expire; generate un nouveau one via le journalin API
- Ensure le token belongs vers le correct homeserver

---

## Email {#email}

> Connecter PRX a n'importe quel fournisseur email en utilisant IMAP pour la reception et SMTP pour l'envoi, with IDLE push support for en temps reel delivery.

### Prerequis

- An email account with IMAP and SMTP access enabled
- IMAP/SMTP server hostnames and ports
- Email credentials (username and password or app-specific password)

### Quick Setup

#### 1. Enable IMAP Access

For most email fournisseurs:
- **Gmail**: Enable IMAP in Gmail Settings > Forwarding and POP/IMAP, then generate an [App Password](https://myaccount.google.com/apppasswords)
- **Outlook**: IMAP est active par defaut; use an app password if 2FA is active
- **Self-hosted**: Ensure your mail server has IMAP enabled

#### 2. Configure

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

#### 3. Verify

```bash
prx channel doctor email
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `imap_host` | `String` | *required* | IMAP server hostname (e.g., `"imap.gmail.com"`) |
| `imap_port` | `u16` | `993` | IMAP server port (993 for TLS) |
| `imap_folder` | `String` | `"INBOX"` | IMAP folder to poll for new messages |
| `smtp_host` | `String` | *required* | SMTP server hostname (e.g., `"smtp.gmail.com"`) |
| `smtp_port` | `u16` | `465` | SMTP server port (465 for implicit TLS, 587 for STARTTLS) |
| `smtp_tls` | `bool` | `true` | Use TLS for SMTP connections |
| `username` | `String` | *required* | Email username for IMAP/SMTP authentication |
| `password` | `String` | *required* | Email password or app-specific password |
| `from_address` | `String` | *required* | From address for outgoing emails |
| `idle_timeout_secs` | `u64` | `1740` | IDLE timeout in seconds before reconnecting (par defaut : 29 minutes per RFC 2177) |
| `allowed_senders` | `[String]` | `[]` | Allowed sender addresses or domains. Empty = deny all. `"*"` = allow all |
| `default_subject` | `String` | `"PRX Message"` | Defaut subject line for outgoing emails |

### Fonctionnalites

- **IMAP IDLE** -- en temps reel push notifications for new emails (RFC 2177), no polling delay
- **TLS encryption** -- connections to IMAP and SMTP servers are encrypted via TLS
- **MIME parsing** -- handles multipart emails, extracts text content and attachments
- **Domain-level filtering** -- allow entire domains (e.g., `"@company.com"`) in the sender allowlist
- **Automatic reconnection** -- re-establishes IDLE connection after the 29-minute timeout
- **Reply threading** -- responds vers le original email thread with proper `In-Reply-To` headers

### Limiteations

- Only processes emails in the configured IMAP folder (par defaut : INBOX)
- HTML emails are processed as plain text (HTML tags sont supprimees)
- Large attachments ne peut pas be fully processed en fonction de memory constraints
- Some email fournisseurs require app-specific passwords when 2FA est active
- IDLE support depend de the IMAP server; most modern servers support it

### Depannage

#### Cannot connect to IMAP server
- Verify `imap_host` and `imap_port` are correct for your fournisseur
- Ensure IMAP access est active in your email account settings
- Si vous utilisez Gmail, generez un mot de passe d'application (regular passwords sont bloques with 2FA)
- Verifiez que TLS n'est pas bloque par un pare-feu

#### Emails are not detected
- Verify the `imap_folder` is correct (par defaut : `"INBOX"`)
- Verifiez que the sender's address or domain is in `allowed_senders`
- Certains fournisseurs peuvent avoir un delai avant que les emails n'apparaissent dans IMAP

#### Replies are not sent
- Verify `smtp_host`, `smtp_port`, and `smtp_tls` settings match your fournisseur
- Check SMTP authentication credentials (same `username`/`password` as IMAP, or separate SMTP credentials)
- Review server logs for SMTP rejection reasons (e.g., SPF/DKIM failures)

---

## IRC {#irc}

> Connecter PRX a Internet Relay Chat (IRC) servers over TLS avec prise en charge de channels, DMs, and multiple authentication methods.

### Prerequis

- An IRC server to connect to (e.g., Libera.Chat, OFTC, ou un private server)
- A nickname for le bot
- TLS-enabled IRC server (port 6697 is the standard)

### Quick Setup

#### 1. Choose a Server and Register a Nickname (optional)

For public networks like Libera.Chat, you may want to register your bot's nickname with NickServ:

```
/msg NickServ REGISTER <password> <email>
```

#### 2. Configure

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
channels = ["#my-channel"]
allowed_users = ["mynick", "*"]
```

With NickServ authentication:

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
channels = ["#my-channel", "#another-channel"]
allowed_users = ["*"]
nickserv_password = "your-nickserv-password"
```

#### 3. Verify

```bash
prx channel doctor irc
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `server` | `String` | *required* | IRC server hostname (e.g., `"irc.libera.chat"`) |
| `port` | `u16` | `6697` | IRC server port (6697 for TLS) |
| `nickname` | `String` | *required* | Bot nickname sur le IRC network |
| `username` | `String` | *nickname* | IRC username (par defaut the nickname si non defini) |
| `channels` | `[String]` | `[]` | IRC channels to join on connect (e.g., `["#channel1", "#channel2"]`) |
| `allowed_users` | `[String]` | `[]` | Allowed nicknames (case-insensitive). Empty = deny all. `"*"` = allow all |
| `server_password` | `String` | `null` | Server password (for bouncers like ZNC) |
| `nickserv_password` | `String` | `null` | NickServ IDENTIFY password for nickname authentication |
| `sasl_password` | `String` | `null` | SASL PLAIN password for IRCv3 authentication |
| `verify_tls` | `bool` | `true` | Verify le serveur's TLS certificate |

### Fonctionnalites

- **TLS encryption** -- all connections use TLS for security
- **Multiple authentication methods** -- supports server password, NickServ IDENTIFY, and SASL PLAIN (IRCv3)
- **Multi-channel support** -- join and respond in multiple channels simultaneously
- **Support des canaux et des MP** -- gere a la fois channel PRIVMSG and direct messages
- **Plain text output** -- responses sont automatiquement adapted for IRC (no markdown, no code fences)
- **Smart message splitting** -- long messages are split respecting IRC's line length limits
- **Connection keepalive** -- responds to server PING messages and detects dead connections (5-minute read timeout)
- **Monotonic message IDs** -- garantit unique message ordering under burst traffic

### Limiteations

- IRC est en texte brut uniquement; le markdown, le HTML et la mise en forme enrichie ne sont pas pris en charge
- Messages sont soumis a IRC line length limits (typically 512 bytes including protocol overhead)
- Non built-in media or file sharing capability
- Connection may drop if le serveur ne fait pas receive a response to PING within the timeout
- Some IRC networks have anti-flood measures that may rate-limit le bot
- Nick changes and reconnection after network splits are handled but may cause brief interruptions

### Depannage

#### Cannot connect to IRC server
- Verify the `server` hostname and `port` are correct
- Ensure port 6697 (TLS) n'est pas bloque par un pare-feu
- If using a self-signed certificate, set `verify_tls = false`

#### Bot joins channels but ne fait pas respond
- Verifiez que the sender's nickname is in `allowed_users` (case-insensitive matching)
- Set `allowed_users = ["*"]` to allow all users for testing
- Verify le bot has permission to speak in the channel (not muted or banned)

#### NickServ authentication fails
- Ensure `nickserv_password` is correct
- Le bot nickname doit etre registered with NickServ before it can identify
- Some networks require SASL authentication au lieu de NickServ; use `sasl_password` in that case
