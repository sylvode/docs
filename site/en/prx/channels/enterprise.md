---
title: Enterprise & Open Protocols
---

# Enterprise & Open Protocols

---

## Lark / Feishu {#lark}

> Connect PRX to Lark (international) or Feishu (China mainland) using the Open Platform API with WebSocket long-connection or HTTP webhook event delivery.

### Prerequisites

- A Lark or Feishu tenant (organization)
- An app created in the [Lark Developer Console](https://open.larksuite.com/app) or [Feishu Developer Console](https://open.feishu.cn/app)
- App ID, App Secret, and Verification Token from the developer console

### Quick Setup

#### 1. Create a Bot App

1. Go to the developer console and create a new Custom App
2. Under "Credentials", copy the **App ID** and **App Secret**
3. Under "Event Subscriptions", copy the **Verification Token**
4. Add the bot capability and configure permissions:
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

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `app_id` | `String` | *required* | App ID from the Lark/Feishu developer console |
| `app_secret` | `String` | *required* | App Secret from the developer console |
| `verification_token` | `String` | `null` | Verification token for webhook validation |
| `encrypt_key` | `String` | `null` | Encrypt key for webhook message decryption |
| `allowed_users` | `[String]` | `[]` | Allowed user IDs or union IDs. Empty = deny all. `"*"` = allow all |
| `mention_only` | `bool` | `false` | When true, only respond to @-mentions in groups. DMs are always processed |
| `use_feishu` | `bool` | `false` | When true, use Feishu (CN) API endpoints instead of Lark (international) |
| `receive_mode` | `String` | `"websocket"` | Event receive mode: `"websocket"` (default, no public URL needed) or `"webhook"` |
| `port` | `u16` | `null` | HTTP port for webhook mode only. Required when `receive_mode = "webhook"`, ignored for websocket |

### Features

- **WebSocket long-connection** -- persistent WSS connection for real-time events without a public URL (default mode)
- **HTTP webhook mode** -- alternative event delivery via HTTP callbacks for environments that require it
- **Lark and Feishu support** -- automatically switches API endpoints between Lark (international) and Feishu (China)
- **Acknowledgement reactions** -- reacts to incoming messages with locale-appropriate reactions (zh-CN, zh-TW, en, ja)
- **DM and group messaging** -- handles both private chats and group conversations
- **Tenant access token management** -- automatically obtains and refreshes tenant access tokens
- **Message deduplication** -- prevents double-dispatch of WebSocket messages within a 30-minute window

### Limitations

- WebSocket mode requires a stable outbound connection to Lark/Feishu servers
- Webhook mode requires a publicly accessible HTTPS endpoint
- The bot must be added to a group before it can receive group messages
- Feishu and Lark use different API domains; ensure `use_feishu` matches your tenant region
- Enterprise app approval may be required depending on your tenant's admin policies

### Troubleshooting

#### Bot does not receive messages
- In websocket mode, check that outbound connections to `open.larksuite.com` (or `open.feishu.cn`) are allowed
- Verify the app has the required `im:message` permissions and has been approved/published
- Ensure the bot has been added to the group or the user has started a DM with it

#### "Verification failed" on webhook events
- Check that `verification_token` matches the value in the developer console
- If using `encrypt_key`, ensure it matches the console setting exactly

#### Wrong API region
- If using a Feishu (China) tenant, set `use_feishu = true`
- If using a Lark (international) tenant, ensure `use_feishu = false` (the default)

---

## DingTalk {#dingtalk}

> Connect PRX to DingTalk using the Stream Mode WebSocket API for real-time bot messaging in the Alibaba workplace platform.

### Prerequisites

- A DingTalk organization (enterprise or team)
- A bot application created in the [DingTalk Developer Console](https://open-dev.dingtalk.com/)
- Client ID (AppKey) and Client Secret (AppSecret) from the developer console

### Quick Setup

#### 1. Create a DingTalk Bot

1. Go to the [DingTalk Open Platform](https://open-dev.dingtalk.com/) and sign in
2. Create a new "Enterprise Internal Application" (or "H5 Micro Application")
3. Add the "Robot" capability to your application
4. Under "Credentials", copy the **Client ID** (AppKey) and **Client Secret** (AppSecret)
5. Enable "Stream Mode" under the bot configuration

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

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `client_id` | `String` | *required* | Client ID (AppKey) from the DingTalk developer console |
| `client_secret` | `String` | *required* | Client Secret (AppSecret) from the developer console |
| `allowed_users` | `[String]` | `[]` | Allowed DingTalk staff IDs. Empty = deny all. `"*"` = allow all |

### Features

- **Stream Mode WebSocket** -- persistent WebSocket connection to DingTalk's gateway for real-time message delivery
- **No public URL required** -- Stream Mode establishes an outbound connection, no inbound webhook setup needed
- **Private and group chats** -- handles both 1:1 conversations and group chat messages
- **Session webhooks** -- replies via per-message session webhook URLs provided by DingTalk
- **Automatic gateway registration** -- registers with DingTalk's gateway to obtain a WebSocket endpoint and ticket
- **Conversation type detection** -- distinguishes between private chats and group conversations

### Limitations

- Stream Mode requires a stable outbound WebSocket connection to DingTalk servers
- Replies use per-message session webhooks, which may expire if not used promptly
- Bot must be added to a group chat by an admin before it can receive group messages
- DingTalk APIs are primarily documented in Chinese; international support is limited
- Enterprise admin approval may be required to deploy internal applications

### Troubleshooting

#### Bot does not connect to DingTalk
- Verify `client_id` and `client_secret` are correct
- Ensure "Stream Mode" is enabled in the DingTalk developer console under bot settings
- Check that outbound connections to DingTalk servers are not blocked by a firewall

#### Messages are received but replies fail
- Session webhooks are per-message and may expire; ensure replies are sent promptly
- Check that the bot has the necessary API permissions in the developer console

#### Group messages are not received
- The bot must be explicitly added to the group by an admin
- Verify the sender's staff ID is in `allowed_users`, or set `allowed_users = ["*"]`

---

## Mattermost {#mattermost}

> Connect PRX to Mattermost using the REST API v4 for messaging in this open-source, self-hosted Slack alternative.

### Prerequisites

- A Mattermost server (self-hosted or cloud)
- A bot account created in Mattermost with a personal access token
- The bot invited to the channels where it should operate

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

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `url` | `String` | *required* | Mattermost server URL (e.g., `"https://mattermost.example.com"`) |
| `bot_token` | `String` | *required* | Bot access token or personal access token |
| `channel_id` | `String` | `null` | Optional channel ID to restrict the bot to a single channel |
| `allowed_users` | `[String]` | `[]` | Allowed Mattermost user IDs. Empty = deny all. `"*"` = allow all |
| `thread_replies` | `bool` | `true` | When true, replies thread on the original post. When false, replies go to the channel root |
| `mention_only` | `bool` | `false` | When true, only respond to messages that @-mention the bot |

### Features

- **REST API v4** -- uses the standard Mattermost API for sending and receiving messages
- **Threaded replies** -- automatically replies within the originating thread
- **Typing indicators** -- shows typing status while generating responses
- **Self-hosted friendly** -- works with any Mattermost deployment, no external dependencies
- **Channel restriction** -- optionally limit the bot to a single channel with `channel_id`
- **Mention filtering** -- only respond to @-mentions in busy channels

### Limitations

- Uses polling rather than WebSocket for message delivery, introducing slight latency
- The bot must be a member of the channel to read and send messages
- Bot accounts require System Admin to enable in Mattermost System Console
- File attachment processing is not currently supported
- Trailing slashes in the URL are automatically stripped

### Troubleshooting

#### Bot does not respond
- Verify the `url` does not have a trailing slash (it is auto-stripped, but double-check)
- Confirm the bot token is valid: `curl -H "Authorization: Bearer <token>" https://your-mm.com/api/v4/users/me`
- Ensure the bot has been added to the channel

#### Replies go to the wrong place
- If `thread_replies = true`, replies thread on the original post's `root_id`
- If the original message is not in a thread, a new thread is created
- Set `thread_replies = false` to always post to the channel root

#### Bot responds to everything in the channel
- Set `mention_only = true` to only respond when @-mentioned
- Alternatively, restrict to a dedicated channel with `channel_id`

---

## Nextcloud Talk {#nextcloud-talk}

> Connect PRX to Nextcloud Talk using the OCS API and webhook-based message delivery for self-hosted team messaging.

### Prerequisites

- A Nextcloud instance (version 25 or later recommended) with the Talk app enabled
- A bot app token for OCS API authentication
- Webhook configuration for incoming message delivery

### Quick Setup

#### 1. Create a Bot App Token

In Nextcloud, generate an app password:
1. Go to **Settings > Security > Devices & Sessions**
2. Create a new app password with a descriptive name (e.g., "PRX Bot")
3. Copy the generated token

Alternatively, for Nextcloud Talk Bot API (Nextcloud 27+):
1. Use `occ` to register a bot: `php occ talk:bot:setup "PRX" <secret> <webhook-url>`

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

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `base_url` | `String` | *required* | Nextcloud base URL (e.g., `"https://cloud.example.com"`) |
| `app_token` | `String` | *required* | Bot app token for OCS API bearer authentication |
| `webhook_secret` | `String` | `null` | Shared secret for HMAC-SHA256 webhook signature verification. Can also be set via `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET` env var |
| `allowed_users` | `[String]` | `[]` | Allowed Nextcloud actor IDs. Empty = deny all. `"*"` = allow all |

### Features

- **Webhook-based delivery** -- receives messages via HTTP webhook push from Nextcloud Talk
- **OCS API replies** -- sends responses through the Nextcloud Talk OCS REST API
- **HMAC-SHA256 verification** -- optional webhook signature validation with `webhook_secret`
- **Multiple payload formats** -- supports both legacy/custom format and Activity Streams 2.0 format (Nextcloud Talk bot webhooks)
- **Self-hosted** -- works with any Nextcloud instance, keeping all data on your infrastructure

### Limitations

- Requires a publicly accessible HTTPS endpoint for webhook delivery (or a reverse proxy)
- Nextcloud Talk bot API is available from Nextcloud 27+; older versions require custom webhook setup
- The bot must be registered in the Talk room to receive messages
- File and media attachment handling is not currently supported
- Webhook payloads using millisecond timestamps are automatically normalized to seconds

### Troubleshooting

#### Webhook events are not received
- Verify the webhook URL is publicly accessible and points to `https://your-domain/nextcloud-talk`
- Ensure the bot is registered in the Talk room
- Check Nextcloud server logs for webhook delivery errors

#### Signature verification fails
- Ensure `webhook_secret` matches the secret used when registering the bot
- The secret can be set via config or the `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET` environment variable

#### Replies are not posted
- Verify `base_url` is correct and accessible from the PRX server
- Check that the `app_token` has permission to post messages in the room
- Review the OCS API response for authentication or permission errors

---

## QQ {#qq}

> Connect PRX to QQ using the official Bot API with support for private messages, group chats, guilds, and media attachments.

### Prerequisites

- A QQ account (personal or enterprise)
- A bot application registered on the [QQ Open Platform](https://q.qq.com/)
- An App ID and App Secret from the developer console
- The bot must be approved and published (sandbox mode available for testing)

### Quick Setup

#### 1. Create a QQ Bot

1. Go to the [QQ Open Platform](https://q.qq.com/) and sign in with your QQ account
2. Navigate to "Applications" and create a new bot application
3. Fill in the bot name, description, and avatar
4. Under "Development Settings", copy the **App ID** and **App Secret**
5. Configure the bot's intents (message types the bot should receive)
6. For testing, enable sandbox mode which limits the bot to a designated test guild

#### 2. Configure

Add the following to your PRX config file:

```toml
[channels_config.qq]
app_id = "102012345"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["user_openid_1", "user_openid_2"]
sandbox = true
```

Set `sandbox = false` once the bot has been approved for production use.

#### 3. Verify

```bash
prx channel doctor qq
```

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `app_id` | `String` | *required* | Application ID from the QQ Open Platform developer console |
| `app_secret` | `String` | *required* | Application secret from the developer console |
| `allowed_users` | `[String]` | `[]` | Allowed user OpenIDs. Empty = pairing mode. `"*"` = allow all |
| `sandbox` | `bool` | `false` | When true, connect to the sandbox gateway for testing |
| `intents` | `[String]` | `["guilds", "guild_messages", "direct_messages"]` | Event intents to subscribe to |
| `stream_mode` | `String` | `"none"` | Streaming mode: `"none"` or `"typing"`. Typing mode sends a typing indicator while generating |
| `interrupt_on_new_message` | `bool` | `false` | When true, a new message from the same sender cancels the in-flight request |
| `mention_only` | `bool` | `false` | When true, only respond to @-mentions in group or guild channels. DMs are always processed |
| `ack_reactions` | `bool` | *inherited* | Override for the global `ack_reactions` setting. Falls back to `[channels_config].ack_reactions` if unset |

### How It Works

PRX connects to the QQ Bot API using a WebSocket-based event stream. The connection lifecycle is:

1. **Authentication** -- PRX obtains an access token using the App ID and App Secret via OAuth2 client credentials
2. **Gateway discovery** -- the bot requests the WebSocket gateway URL from the QQ API
3. **Session establishment** -- a WebSocket connection is opened to the gateway with the access token
4. **Intent subscription** -- the bot declares which event types it wants to receive
5. **Event loop** -- incoming messages are dispatched to the PRX agent loop; replies are sent via the REST API

```
QQ Gateway (WSS) ──► PRX Channel Handler ──► Agent Loop
                                                │
QQ REST API ◄───── Reply with message ◄────────┘
```

### Features

- **Guild and group messaging** -- responds to messages in QQ guilds (channels) and group chats
- **Direct messages** -- handles 1:1 private conversations with users
- **Pairing mode** -- secure one-time code binding when no allowed users are configured
- **Media attachments** -- supports sending and receiving images, files, and rich media cards
- **Markdown responses** -- QQ bots support a subset of Markdown formatting in replies
- **Acknowledgement reactions** -- reacts to incoming messages to confirm receipt when enabled
- **Sandbox mode** -- test the bot in an isolated guild environment before production deployment
- **Automatic token refresh** -- access tokens are refreshed automatically before expiration
- **Cross-platform** -- works on QQ desktop, mobile, and QQ for Linux

### Message Types

The QQ Bot API supports several message content types:

| Type | Direction | Description |
|------|-----------|-------------|
| Text | Send / Receive | Plain text messages, up to 2,048 characters |
| Markdown | Send | Formatted text with QQ's Markdown subset |
| Image | Send / Receive | Image attachments (JPEG, PNG, GIF) |
| File | Receive | File attachments from users |
| Rich embed | Send | Structured card messages with title, description, and thumbnail |
| Ark template | Send | Template-based rich messages using QQ's Ark system |

### Intents

Intents control which events the bot receives. Available intents:

| Intent | Events | Notes |
|--------|--------|-------|
| `guilds` | Guild create, update, delete | Guild metadata changes |
| `guild_members` | Member add, update, remove | Requires elevated permissions |
| `guild_messages` | Messages in guild text channels | Most common intent |
| `guild_message_reactions` | Reaction add/remove in guilds | Emoji reactions |
| `direct_messages` | Private DMs with the bot | Always recommended |
| `group_and_c2c` | Group chats and C2C messages | Requires separate approval |
| `interaction` | Button clicks and interactions | For interactive message components |

### Limitations

- The QQ Bot API is region-restricted; bots are primarily available in mainland China
- Sandbox mode limits the bot to a single test guild with a small number of members
- Production bots require approval from the QQ Open Platform review team
- Group chat and C2C messaging require a separate permission application
- File uploads are limited to 20 MB per attachment
- Message content moderation is enforced by QQ; messages containing prohibited content are silently dropped
- Rate limits apply: approximately 5 messages per second per guild, 2 per second for DMs
- The bot cannot initiate conversations; users or admins must add the bot first

### Troubleshooting

#### Bot does not connect to the QQ gateway

- Verify `app_id` and `app_secret` are correct with `prx channel doctor qq`
- If using sandbox mode, ensure `sandbox = true` is set (sandbox and production use different gateways)
- Check that outbound connections to `api.sgroup.qq.com` and the WebSocket gateway are not blocked

#### Bot connects but does not receive messages

- Verify that the correct `intents` are configured for your use case
- In guild channels, the bot may need to be granted the "Receive Messages" permission by a guild admin
- Check that the sending user's OpenID is in `allowed_users`, or set `allowed_users = ["*"]`

#### Replies are not delivered

- QQ enforces content moderation; check the PRX logs for rejection responses from the API
- Ensure the bot has "Send Messages" permission in the target guild or group
- For DM replies, the user must have messaged the bot first to open the conversation

#### Token refresh failures

- The App Secret may have been rotated in the developer console; update the config with the new secret
- Network issues can prevent token refresh; check connectivity to `bots.qq.com`

### Related Pages

- [Channels Overview](/en/prx/channels/)
- [DingTalk](#dingtalk) -- similar setup for the DingTalk platform
- [Lark](#lark) -- similar setup for Lark / Feishu
- [Security: Pairing](/en/prx/security/policy-engine#pairing) -- details on one-time bind code pairing

---

## LINQ {#linq}

> Connect PRX to iMessage, RCS, and SMS messaging through the Linq Partner V3 API for multi-protocol mobile messaging.

### Prerequisites

- A [Linq](https://linqapp.com) Partner account with API access
- A Linq API token
- A phone number provisioned through Linq for sending messages

### Quick Setup

#### 1. Get API Credentials

1. Sign up for a Linq Partner account at [linqapp.com](https://linqapp.com)
2. Obtain your **API Token** from the partner dashboard
3. Note the **phone number** assigned to your account for sending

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

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `api_token` | `String` | *required* | Linq Partner API token (used as Bearer auth) |
| `from_phone` | `String` | *required* | Phone number to send from (E.164 format, e.g., `"+15551234567"`) |
| `signing_secret` | `String` | `null` | Webhook signing secret for HMAC signature verification |
| `allowed_senders` | `[String]` | `[]` | Allowed sender phone numbers in E.164 format. `"*"` = allow all |

### Features

- **Multi-protocol messaging** -- send and receive via iMessage, RCS, and SMS through a single integration
- **Webhook-based delivery** -- receives messages via HTTP webhook push from Linq
- **Image support** -- processes incoming image attachments and renders them as image markers
- **Outbound/inbound detection** -- automatically filters out your own outbound messages
- **Signature verification** -- optional HMAC webhook signature validation with `signing_secret`
- **E.164 phone number filtering** -- restrict access to specific sender phone numbers

### Limitations

- Requires a publicly accessible HTTPS endpoint for webhook delivery
- Linq Partner API access requires a partner account (not a consumer account)
- Message delivery depends on the recipient's messaging protocol (iMessage, RCS, or SMS fallback)
- Only image MIME types are processed for inline attachments; other media types are skipped
- API rate limits depend on your Linq Partner tier

### Troubleshooting

#### Webhook events are not received
- Verify the webhook URL is publicly accessible and points to `https://your-domain/linq`
- Check the Linq partner dashboard for webhook delivery logs and errors
- Ensure the PRX gateway is running and listening on the correct port

#### Messages are sent but replies fail
- Verify the `api_token` is valid and has not expired
- Check that `from_phone` is a valid, provisioned phone number on your Linq account
- Review the Linq API response for error details

#### Bot replies to its own messages
- This should not happen; PRX automatically filters outbound messages using `is_from_me` and `direction` fields
- If it occurs, check that the webhook payload format matches the expected Linq V3 structure

---

## Matrix {#matrix}

> Connect PRX to the Matrix network using the Client-Server API with optional end-to-end encryption (E2EE) and room-based messaging.

### Prerequisites

- A Matrix homeserver (e.g., [matrix.org](https://matrix.org), or self-hosted Synapse/Dendrite)
- A bot account on the homeserver with an access token
- The room ID where the bot should listen
- PRX built with the `[channels_config]` feature flag

### Quick Setup

#### 1. Create a Bot Account

Create an account on your Matrix homeserver for the bot. You can use Element or the command line:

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

#### 3. Invite the Bot to a Room

From your Matrix client, invite the bot account to the room where it should operate. Note the room ID (format: `!abc123:matrix.org`).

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

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `homeserver` | `String` | *required* | Matrix homeserver URL (e.g., `"https://matrix.org"`) |
| `access_token` | `String` | *required* | Matrix access token for the bot account |
| `user_id` | `String` | `null` | Matrix user ID (e.g., `"@bot:matrix.org"`). Used for session restoration |
| `device_id` | `String` | `null` | Matrix device ID. Used for E2EE session continuity |
| `room_id` | `String` | *required* | Room ID to listen in (e.g., `"!abc123:matrix.org"`) |
| `allowed_users` | `[String]` | `[]` | Allowed Matrix user IDs. Empty = deny all. `"*"` = allow all |

### Features

- **End-to-end encryption** -- supports encrypted rooms using matrix-sdk with Vodozemac
- **Room-based messaging** -- listens and responds in a specific Matrix room
- **Message reactions** -- reacts to messages to acknowledge receipt and completion
- **Read receipts** -- sends read receipts for processed messages
- **Session persistence** -- stores crypto sessions locally for E2EE continuity across restarts
- **Homeserver agnostic** -- works with any Matrix homeserver (Synapse, Dendrite, Conduit, etc.)

### Limitations

- Currently listens in a single room (set via `room_id`)
- Requires the `[channels_config]` feature flag at compile time
- E2EE key backup and cross-signing verification are not yet supported
- Large rooms with high message volume may increase resource usage
- The bot must be invited to the room before it can listen

### Troubleshooting

#### Bot does not respond in encrypted rooms
- Ensure `user_id` and `device_id` are set for proper E2EE session management
- Delete the local crypto store and restart to re-establish encryption sessions
- Verify the bot account has been verified/trusted by room members

#### "Room not found" error
- Confirm the room ID format is correct (`!` prefix, `:homeserver` suffix)
- Ensure the bot has been invited to and has joined the room
- Room aliases (e.g., `#room:matrix.org`) are not supported; use the room ID

#### Access token rejected
- Access tokens can expire; generate a fresh one via the login API
- Ensure the token belongs to the correct homeserver

---

## Email {#email}

> Connect PRX to any email provider using IMAP for receiving and SMTP for sending, with IDLE push support for real-time delivery.

### Prerequisites

- An email account with IMAP and SMTP access enabled
- IMAP/SMTP server hostnames and ports
- Email credentials (username and password or app-specific password)

### Quick Setup

#### 1. Enable IMAP Access

For most email providers:
- **Gmail**: Enable IMAP in Gmail Settings > Forwarding and POP/IMAP, then generate an [App Password](https://myaccount.google.com/apppasswords)
- **Outlook**: IMAP is enabled by default; use an app password if 2FA is active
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

| Field | Type | Default | Description |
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
| `idle_timeout_secs` | `u64` | `1740` | IDLE timeout in seconds before reconnecting (default: 29 minutes per RFC 2177) |
| `allowed_senders` | `[String]` | `[]` | Allowed sender addresses or domains. Empty = deny all. `"*"` = allow all |
| `default_subject` | `String` | `"PRX Message"` | Default subject line for outgoing emails |

### Features

- **IMAP IDLE** -- real-time push notifications for new emails (RFC 2177), no polling delay
- **TLS encryption** -- connections to IMAP and SMTP servers are encrypted via TLS
- **MIME parsing** -- handles multipart emails, extracts text content and attachments
- **Domain-level filtering** -- allow entire domains (e.g., `"@company.com"`) in the sender allowlist
- **Automatic reconnection** -- re-establishes IDLE connection after the 29-minute timeout
- **Reply threading** -- responds to the original email thread with proper `In-Reply-To` headers

### Limitations

- Only processes emails in the configured IMAP folder (default: INBOX)
- HTML emails are processed as plain text (HTML tags are stripped)
- Large attachments may not be fully processed depending on memory constraints
- Some email providers require app-specific passwords when 2FA is enabled
- IDLE support depends on the IMAP server; most modern servers support it

### Troubleshooting

#### Cannot connect to IMAP server
- Verify `imap_host` and `imap_port` are correct for your provider
- Ensure IMAP access is enabled in your email account settings
- If using Gmail, generate an App Password (regular passwords are blocked with 2FA)
- Check that TLS is not being blocked by a firewall

#### Emails are not detected
- Verify the `imap_folder` is correct (default: `"INBOX"`)
- Check that the sender's address or domain is in `allowed_senders`
- Some providers may have a delay before emails appear in IMAP

#### Replies are not sent
- Verify `smtp_host`, `smtp_port`, and `smtp_tls` settings match your provider
- Check SMTP authentication credentials (same `username`/`password` as IMAP, or separate SMTP credentials)
- Review server logs for SMTP rejection reasons (e.g., SPF/DKIM failures)

---

## IRC {#irc}

> Connect PRX to Internet Relay Chat (IRC) servers over TLS with support for channels, DMs, and multiple authentication methods.

### Prerequisites

- An IRC server to connect to (e.g., Libera.Chat, OFTC, or a private server)
- A nickname for the bot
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

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `server` | `String` | *required* | IRC server hostname (e.g., `"irc.libera.chat"`) |
| `port` | `u16` | `6697` | IRC server port (6697 for TLS) |
| `nickname` | `String` | *required* | Bot nickname on the IRC network |
| `username` | `String` | *nickname* | IRC username (defaults to the nickname if not set) |
| `channels` | `[String]` | `[]` | IRC channels to join on connect (e.g., `["#channel1", "#channel2"]`) |
| `allowed_users` | `[String]` | `[]` | Allowed nicknames (case-insensitive). Empty = deny all. `"*"` = allow all |
| `server_password` | `String` | `null` | Server password (for bouncers like ZNC) |
| `nickserv_password` | `String` | `null` | NickServ IDENTIFY password for nickname authentication |
| `sasl_password` | `String` | `null` | SASL PLAIN password for IRCv3 authentication |
| `verify_tls` | `bool` | `true` | Verify the server's TLS certificate |

### Features

- **TLS encryption** -- all connections use TLS for security
- **Multiple authentication methods** -- supports server password, NickServ IDENTIFY, and SASL PLAIN (IRCv3)
- **Multi-channel support** -- join and respond in multiple channels simultaneously
- **Channel and DM support** -- handles both channel PRIVMSG and direct messages
- **Plain text output** -- responses are automatically adapted for IRC (no markdown, no code fences)
- **Smart message splitting** -- long messages are split respecting IRC's line length limits
- **Connection keepalive** -- responds to server PING messages and detects dead connections (5-minute read timeout)
- **Monotonic message IDs** -- ensures unique message ordering under burst traffic

### Limitations

- IRC is plain text only; markdown, HTML, and rich formatting are not supported
- Messages are subject to IRC line length limits (typically 512 bytes including protocol overhead)
- No built-in media or file sharing capability
- Connection may drop if the server does not receive a response to PING within the timeout
- Some IRC networks have anti-flood measures that may rate-limit the bot
- Nick changes and reconnection after network splits are handled but may cause brief interruptions

### Troubleshooting

#### Cannot connect to IRC server
- Verify the `server` hostname and `port` are correct
- Ensure port 6697 (TLS) is not blocked by a firewall
- If using a self-signed certificate, set `verify_tls = false`

#### Bot joins channels but does not respond
- Check that the sender's nickname is in `allowed_users` (case-insensitive matching)
- Set `allowed_users = ["*"]` to allow all users for testing
- Verify the bot has permission to speak in the channel (not muted or banned)

#### NickServ authentication fails
- Ensure `nickserv_password` is correct
- The bot nickname must be registered with NickServ before it can identify
- Some networks require SASL authentication instead of NickServ; use `sasl_password` in that case
