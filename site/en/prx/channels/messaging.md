---
title: Messaging Apps
---

# Messaging Apps

---

## Telegram {#telegram}

> Connect PRX to Telegram using the official Bot API with support for DMs, groups, streaming responses, and media attachments.

### Prerequisites

- A Telegram account
- A bot token from [@BotFather](https://t.me/BotFather)
- The Telegram user IDs or usernames of allowed users

### Quick Setup

#### 1. Create a Bot

1. Open Telegram and message [@BotFather](https://t.me/BotFather)
2. Send `/newbot` and follow the prompts to name your bot
3. Copy the bot token (format: `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11`)

#### 2. Configure

Add the following to your PRX config file:

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
allowed_users = ["123456789", "your_username"]
```

If `allowed_users` is left empty, PRX enters **pairing mode** and generates a one-time bind code. Send `/bind <code>` from your Telegram account to pair.

#### 3. Verify

```bash
prx channel doctor telegram
```

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `bot_token` | `String` | *required* | Telegram Bot API token from @BotFather |
| `allowed_users` | `[String]` | `[]` | Telegram user IDs or usernames. Empty = pairing mode. `"*"` = allow all |
| `stream_mode` | `String` | `"none"` | Streaming mode: `"none"`, `"edit"`, or `"typing"`. Edit mode progressively updates the response message |
| `draft_update_interval_ms` | `u64` | `500` | Minimum interval (ms) between draft message edits to avoid rate limits |
| `interrupt_on_new_message` | `bool` | `false` | When true, a new message from the same sender cancels the in-flight request |
| `mention_only` | `bool` | `false` | When true, only respond to @-mentions in groups. DMs are always processed |
| `ack_reactions` | `bool` | *inherited* | Override for the global `ack_reactions` setting. Falls back to `[channels_config].ack_reactions` if unset |

### Features

- **Direct messages and group chats** -- responds to DMs and group conversations
- **Streaming responses** -- progressive message edits show the response as it's generated
- **Pairing mode** -- secure one-time code binding when no allowed users are configured
- **Media attachments** -- handles documents, photos, and captions
- **Long message splitting** -- automatically splits responses exceeding Telegram's 4096 character limit at word boundaries
- **Acknowledgement reactions** -- reacts to incoming messages to confirm receipt
- **Voice transcription** -- transcribes voice messages when STT is configured

### Limitations

- Telegram limits text messages to 4,096 characters (PRX auto-splits longer messages)
- Bot API polling introduces slight latency compared to webhook mode
- Bots cannot initiate conversations; users must message the bot first
- File uploads are limited to 50 MB via the Bot API

### Troubleshooting

#### Bot does not respond to messages
- Verify the bot token is correct with `prx channel doctor telegram`
- Check that the sender's user ID or username is in `allowed_users`
- If `allowed_users` is empty, use `/bind <code>` to pair first

#### Rate limit errors on streaming
- Increase `draft_update_interval_ms` (e.g., to `1000` or higher)
- Telegram enforces per-chat rate limits on message edits

#### Bot responds in DMs but not in groups
- Ensure `mention_only` is set to `false`, or @-mention the bot
- In BotFather, disable "Group Privacy" mode so the bot can see all group messages

---

## Discord {#discord}

> Connect PRX to Discord using a bot application with Gateway WebSocket for real-time messaging in servers and DMs.

### Prerequisites

- A Discord account
- A Discord application with a bot user created in the [Developer Portal](https://discord.com/developers/applications)
- The bot invited to your server with appropriate permissions

### Quick Setup

#### 1. Create a Bot Application

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application" and give it a name
3. Navigate to the "Bot" section and click "Add Bot"
4. Copy the bot token
5. Under "Privileged Gateway Intents", enable **Message Content Intent**

#### 2. Invite the Bot

Generate an invite URL under "OAuth2 > URL Generator":
- Scopes: `bot`
- Permissions: `Send Messages`, `Read Message History`, `Add Reactions`, `Attach Files`

#### 3. Configure

```toml
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXXXXXXXXXXXXXXXXXXXX"
allowed_users = ["123456789012345678"]
```

#### 4. Verify

```bash
prx channel doctor discord
```

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `bot_token` | `String` | *required* | Discord bot token from the Developer Portal |
| `guild_id` | `String` | `null` | Optional guild (server) ID to restrict the bot to a single server |
| `allowed_users` | `[String]` | `[]` | Discord user IDs. Empty = deny all. `"*"` = allow all |
| `listen_to_bots` | `bool` | `false` | When true, process messages from other bots (still ignores its own messages) |
| `mention_only` | `bool` | `false` | When true, only respond to messages that @-mention the bot |

### Features

- **Gateway WebSocket** -- real-time message delivery via Discord's Gateway API
- **Server and DM support** -- responds in guild channels and direct messages
- **Text attachment processing** -- automatically fetches and inlines `text/*` attachments
- **Guild restriction** -- optionally limit the bot to a single server with `guild_id`
- **Bot-to-bot communication** -- enable `listen_to_bots` for multi-bot workflows
- **Typing indicators** -- shows typing status while generating responses

### Limitations

- Discord messages are limited to 2,000 characters (PRX auto-splits longer responses)
- Only `text/*` MIME type attachments are fetched and inlined; other file types are skipped
- The "Message Content Intent" must be enabled for the bot to read message text
- Requires a stable WebSocket connection to Discord's Gateway

### Troubleshooting

#### Bot is online but does not respond
- Ensure "Message Content Intent" is enabled in the Developer Portal under Bot settings
- Verify the sender's Discord user ID is in `allowed_users`
- Check that the bot has `Send Messages` and `Read Message History` permissions in the channel

#### Bot only works in some channels
- If `guild_id` is set, the bot only responds in that specific server
- Verify the bot has been invited with the correct permissions for each channel

#### Messages from other bots are ignored
- Set `listen_to_bots = true` to process messages from other bot accounts
- The bot always ignores its own messages to prevent feedback loops

---

## Slack {#slack}

> Connect PRX to Slack using a bot with OAuth tokens, Socket Mode for real-time events, and threaded conversation support.

### Prerequisites

- A Slack workspace where you have permission to install apps
- A Slack app created at [api.slack.com/apps](https://api.slack.com/apps)
- A bot token (`xoxb-...`) and optionally an app-level token (`xapp-...`) for Socket Mode

### Quick Setup

#### 1. Create a Slack App

1. Go to [api.slack.com/apps](https://api.slack.com/apps) and click "Create New App"
2. Choose "From scratch" and select your workspace
3. Under "OAuth & Permissions", add these bot scopes:
   - `chat:write`, `channels:history`, `groups:history`, `im:history`, `mpim:history`
   - `files:read`, `files:write`, `reactions:write`, `users:read`
4. Install the app to your workspace and copy the **Bot User OAuth Token** (`xoxb-...`)

#### 2. Enable Socket Mode (recommended)

1. Under "Socket Mode", enable it and generate an app-level token (`xapp-...`) with the `connections:write` scope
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

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `bot_token` | `String` | *required* | Slack bot OAuth token (`xoxb-...`) |
| `app_token` | `String` | `null` | App-level token (`xapp-...`) for Socket Mode. Without this, falls back to polling |
| `channel_id` | `String` | `null` | Restrict the bot to a single channel. Omit or set `"*"` to listen across all channels |
| `allowed_users` | `[String]` | `[]` | Slack user IDs. Empty = deny all. `"*"` = allow all |
| `interrupt_on_new_message` | `bool` | `false` | When true, a new message from the same sender cancels the in-flight request |
| `thread_replies` | `bool` | `true` | When true, replies stay in the originating thread. When false, replies go to the channel root |
| `mention_only` | `bool` | `false` | When true, only respond to @-mentions. DMs are always processed |

### Features

- **Socket Mode** -- real-time event delivery without a public URL (requires `app_token`)
- **Threaded replies** -- automatically replies within the originating thread
- **File attachments** -- downloads and inlines text files; processes images up to 5 MB
- **User display names** -- resolves Slack user IDs to display names with caching (6-hour TTL)
- **Multi-channel support** -- listen across multiple channels or restrict to one
- **Typing indicators** -- shows typing status while generating responses
- **Interrupt support** -- cancel in-flight requests when the user sends a follow-up

### Limitations

- Slack messages are limited to 40,000 characters (rarely an issue)
- File downloads are limited to 256 KB for text and 5 MB for images
- Maximum 8 file attachments processed per message
- Socket Mode requires the `connections:write` scope on an app-level token
- Without Socket Mode (`app_token`), the channel falls back to polling with higher latency

### Troubleshooting

#### Bot does not receive messages
- Verify Socket Mode is enabled and the `app_token` is correct
- Check that "Event Subscriptions" include the necessary `message.*` events
- Ensure the bot has been invited to the channel (`/invite @botname`)

#### Replies go to the channel instead of the thread
- Check that `thread_replies` is not set to `false`
- Thread replies require the original message to have a `thread_ts`

#### File attachments are not processed
- Ensure the bot has the `files:read` scope
- Only `text/*` and common image MIME types are supported
- Files larger than the size limits are silently skipped

---

## WhatsApp (Cloud API) {#whatsapp}

> Connect PRX to WhatsApp using the Meta Business Cloud API for webhook-based messaging with the WhatsApp Business platform.

### Prerequisites

- A [Meta Business account](https://business.facebook.com/)
- A WhatsApp Business API application set up in the [Meta Developer Portal](https://developers.facebook.com/)
- A phone number ID and access token from the WhatsApp Business API
- A publicly accessible HTTPS endpoint for webhooks

### Quick Setup

#### 1. Set Up WhatsApp Business API

1. Go to the [Meta Developer Portal](https://developers.facebook.com/) and create an app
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
3. Enter the same `verify_token` you configured in PRX
4. Subscribe to the `messages` webhook field

#### 4. Verify

```bash
prx channel doctor whatsapp
```

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `access_token` | `String` | *required* | Permanent access token from Meta Business API |
| `phone_number_id` | `String` | *required* | Phone number ID from Meta Business API. Presence of this field selects Cloud API mode |
| `verify_token` | `String` | *required* | Shared secret for webhook verification handshake |
| `app_secret` | `String` | `null` | App secret for webhook signature verification (HMAC-SHA256). Can also be set via `ZEROCLAW_WHATSAPP_APP_SECRET` env var |
| `allowed_numbers` | `[String]` | `[]` | Allowed phone numbers in E.164 format (e.g., `"+1234567890"`). `"*"` = allow all |

### Features

- **Webhook-based messaging** -- receives messages via Meta webhook push notifications
- **E.164 phone number filtering** -- restrict access to specific phone numbers
- **HTTPS enforcement** -- refuses to transmit data over non-HTTPS URLs
- **Webhook signature verification** -- optional HMAC-SHA256 validation with `app_secret`
- **Text and media messages** -- handles incoming text, images, and other media types

### Limitations

- Requires a publicly accessible HTTPS endpoint for webhook delivery
- Meta's Cloud API has rate limits based on your business tier
- 24-hour messaging window: you can only reply within 24 hours of the user's last message (unless using message templates)
- Phone numbers must be in E.164 format for the allowlist

### Troubleshooting

#### Webhook verification fails
- Ensure `verify_token` in PRX config matches exactly what you entered in the Meta Developer Portal
- The webhook endpoint must respond to GET requests with the `hub.challenge` parameter

#### Messages are not received
- Check that the webhook subscription includes the `messages` field
- Verify the webhook URL is publicly accessible over HTTPS
- Review webhook delivery logs in the Meta Developer Portal

#### "Refusing to transmit over non-HTTPS" error
- All WhatsApp Cloud API communication requires HTTPS
- Ensure your PRX gateway is behind a TLS-terminating proxy (e.g., Caddy, Nginx with SSL)

::: tip WhatsApp Web Mode
For a native WhatsApp Web client that does not require Meta Business API setup, see [WhatsApp Web](#whatsapp-web).
:::

---

## WhatsApp Web {#whatsapp-web}

> Connect PRX to WhatsApp using a native Rust Web client (wa-rs) with end-to-end encryption, QR code or pair code linking, and full media support.

### Prerequisites

- A WhatsApp account with an active phone number
- PRX built with the `whatsapp-web` feature flag
- No Meta Business API account required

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

For pair code linking (instead of QR code):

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

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `session_path` | `String` | *required* | Path to the session SQLite database. Presence of this field selects Web mode |
| `pair_phone` | `String` | `null` | Phone number for pair code linking (format: country code + number, e.g., `"15551234567"`). If unset, QR code pairing is used |
| `pair_code` | `String` | `null` | Custom pair code for linking. Leave empty to let WhatsApp generate one |
| `allowed_numbers` | `[String]` | `[]` | Allowed phone numbers in E.164 format (e.g., `"+1234567890"`). `"*"` = allow all |

### Features

- **No Meta Business API required** -- connects directly as a linked device using the WhatsApp Web protocol
- **End-to-end encryption** -- messages are encrypted via Signal Protocol, same as the official WhatsApp clients
- **QR code and pair code linking** -- two ways to link your WhatsApp account
- **Persistent sessions** -- session state stored in a local SQLite database, survives restarts
- **Groups and DMs** -- supports both private chats and group conversations
- **Media messages** -- handles images, documents, and other media types
- **Voice note support** -- transcribes incoming voice notes (when STT is configured) and optionally replies with voice notes (when TTS is configured)
- **Presence and reactions** -- supports typing indicators and message reactions

### Limitations

- Requires the `whatsapp-web` feature flag at compile time
- Only one linked device session is supported per phone number (WhatsApp limitation)
- Session may expire if not used for an extended period; re-linking is required
- macOS, Linux, and Windows WSL2 only (same as PRX itself)
- WhatsApp may occasionally require re-authentication

### Troubleshooting

#### QR code does not appear
- Ensure `session_path` is set and the directory is writable
- Check that PRX was built with `--features whatsapp-web`
- Remove the session database and restart to force a fresh pairing

#### Session expired or disconnected
- Delete the session database at the configured `session_path`
- Restart PRX to trigger a new QR code or pair code flow

#### Voice notes are not transcribed
- Configure the `[transcription]` section in your PRX config to enable STT
- Supported STT backends: OpenAI Whisper, Deepgram, AssemblyAI, Google STT

::: tip Cloud API Mode
If you have a Meta Business account and prefer webhook-based messaging, see [WhatsApp (Cloud API)](#whatsapp).
:::

---

## Signal {#signal}

> Connect PRX to Signal using the signal-cli daemon's JSON-RPC and SSE API for encrypted messaging in DMs and groups.

### Prerequisites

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

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `http_url` | `String` | *required* | Base URL for the signal-cli HTTP daemon (e.g., `"http://127.0.0.1:8686"`) |
| `account` | `String` | *required* | E.164 phone number of the signal-cli account (e.g., `"+1234567890"`) |
| `group_id` | `String` | `null` | Filter messages by group. `null` = accept all (DMs and groups). `"dm"` = only accept DMs. Specific group ID = only that group |
| `allowed_from` | `[String]` | `[]` | Allowed sender phone numbers in E.164 format. `"*"` = allow all |
| `ignore_attachments` | `bool` | `false` | Skip messages that are attachment-only (no text body) |
| `ignore_stories` | `bool` | `false` | Skip incoming story messages |

### Features

- **End-to-end encryption** -- all messages are encrypted via the Signal Protocol
- **DM and group support** -- handle both direct messages and group conversations
- **SSE event stream** -- listens via Server-Sent Events at `/api/v1/events` for real-time delivery
- **JSON-RPC sending** -- sends replies via JSON-RPC at `/api/v1/rpc`
- **Flexible group filtering** -- accept all messages, DMs only, or a specific group
- **Attachment handling** -- optionally process or skip attachment-only messages

### Limitations

- Requires signal-cli to be running as a separate daemon process
- signal-cli must be registered and verified with a valid phone number
- One signal-cli instance supports one phone number
- Group message sending requires the signal-cli account to be a member of the group
- signal-cli is a Java application with its own resource requirements

### Troubleshooting

#### Cannot connect to signal-cli
- Verify signal-cli daemon is running: `curl http://127.0.0.1:8686/api/v1/about`
- Check the `http_url` matches the daemon's bind address and port
- Ensure no firewall rules are blocking the connection

#### Messages from groups are ignored
- Check the `group_id` filter -- if set to `"dm"`, group messages are excluded
- If set to a specific group ID, only messages from that group are accepted
- Set `group_id` to `null` (or omit it) to accept all messages

#### Attachment-only messages are skipped
- This is the expected behavior when `ignore_attachments = true`
- Set `ignore_attachments = false` to process attachment-only messages

---

## iMessage {#imessage}

> Connect PRX to iMessage using the macOS Messages database and AppleScript bridge for native iMessage integration.

### Prerequisites

- **macOS only** -- iMessage integration requires macOS (Monterey 12.0 or later recommended)
- An active iMessage account signed into the Messages app
- Full Disk Access granted to the PRX process (for reading the Messages database)

### Quick Setup

#### 1. Grant Full Disk Access

1. Open **System Settings > Privacy & Security > Full Disk Access**
2. Add the terminal application or PRX binary to the list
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

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `allowed_contacts` | `[String]` | *required* | Allowed iMessage contacts: phone numbers (E.164) or email addresses. Empty = deny all |

### Features

- **Native macOS integration** -- reads directly from the Messages SQLite database
- **AppleScript bridge** -- sends replies via `osascript` for reliable message delivery
- **Phone and email contacts** -- filter by phone numbers or Apple ID email addresses
- **Modern macOS support** -- handles `attributedBody` typedstream format used in macOS Ventura and later
- **Polling-based** -- periodically checks the Messages database for new messages

### Limitations

- **macOS only** -- not available on Linux or Windows
- Requires Full Disk Access for reading `~/Library/Messages/chat.db`
- The Messages app must be running (or at least signed in)
- Cannot initiate conversations with new contacts; the contact must have an existing conversation
- Group iMessage chats are not currently supported
- Polling interval introduces slight latency compared to push-based channels
- AppleScript-based sending may not work in headless (SSH-only) macOS environments

### Troubleshooting

#### "Permission denied" reading Messages database
- Ensure Full Disk Access is granted to the PRX process or its parent terminal
- On macOS Ventura+, verify under **System Settings > Privacy & Security > Full Disk Access**
- Restart the terminal after granting permissions

#### Messages are not detected
- Verify the Messages app is signed in with your Apple ID
- Check that the contact is in `allowed_contacts` (phone number in E.164 format or email)
- New messages may take a polling cycle to be detected

#### Replies are not sent
- Ensure the Messages app is running (not just signed in)
- AppleScript sending requires GUI access; SSH-only sessions may fail
- Check macOS Console.app for AppleScript errors
