---
title: Channels Overview
description: PRX connects to 19 messaging platforms. Overview of all channels, comparison matrix, configuration patterns, and DM policies.
---
# Channels

Channels are messaging platform integrations that connect PRX to the outside world. Each channel implements a unified interface for sending and receiving messages, handling media, managing typing indicators, and performing health checks. PRX can run multiple channels simultaneously from a single daemon process.

## Supported Channels

PRX supports 19 messaging channels spanning consumer platforms, enterprise tools, open-source protocols, and developer interfaces.

### Channel Comparison Matrix

| Channel | DM | Group | Media | Voice | E2EE | Platform | Status |
|---------|:--:|:-----:|:-----:|:-----:|:----:|----------|:------:|
| [Ramflux](#ramflux) | Yes | Yes | Yes | No | Yes | Local Unix socket (E2EE) | Stable |
| [Telegram](/en/prx/channels/messaging#telegram) | Yes | Yes | Yes | No | No | Cross-platform | Stable |
| [Discord](/en/prx/channels/messaging#discord) | Yes | Yes | Yes | No | No | Cross-platform | Stable |
| [Slack](/en/prx/channels/messaging#slack) | Yes | Yes | Yes | No | No | Cross-platform | Stable |
| [WhatsApp](/en/prx/channels/messaging#whatsapp) | Yes | Yes | Yes | No | Yes | Cloud API | Stable |
| [WhatsApp Web](/en/prx/channels/messaging#whatsapp-web) | Yes | Yes | Yes | No | Yes | Multi-device | Beta |
| [Signal](/en/prx/channels/messaging#signal) | Yes | Yes | Yes | No | Yes | Cross-platform | Stable |
| [iMessage](/en/prx/channels/messaging#imessage) | Yes | Yes | Yes | No | Yes | macOS only | Beta |
| [Matrix](/en/prx/channels/enterprise#matrix) | Yes | Yes | Yes | No | Yes | Federated | Stable |
| [Email](/en/prx/channels/enterprise#email) | Yes | No | Yes | No | No | IMAP/SMTP | Stable |
| [Lark / Feishu](/en/prx/channels/enterprise#lark) | Yes | Yes | Yes | No | No | Cross-platform | Stable |
| [DingTalk](/en/prx/channels/enterprise#dingtalk) | Yes | Yes | Yes | No | No | Cross-platform | Stable |
| [QQ](/en/prx/channels/enterprise#qq) | Yes | Yes | Yes | No | No | Cross-platform | Beta |
| [Mattermost](/en/prx/channels/enterprise#mattermost) | Yes | Yes | Yes | No | No | Self-hosted | Stable |
| [Nextcloud Talk](/en/prx/channels/enterprise#nextcloud-talk) | Yes | Yes | Yes | No | No | Self-hosted | Beta |
| [IRC](/en/prx/channels/enterprise#irc) | Yes | Yes | No | No | No | Federated | Stable |
| [LINQ](/en/prx/channels/enterprise#linq) | Yes | Yes | Yes | No | No | Partner API | Alpha |
| [CLI](#cli) | Yes | No | No | No | N/A | Terminal | Stable |
| Terminal | Yes | No | No | No | N/A | Terminal | Stable |
| Wacli | Yes | Yes | Yes | No | Yes | JSON-RPC | Beta |

**Legend:**
- **Stable** -- Production-ready, fully tested
- **Beta** -- Functional with known limitations
- **Alpha** -- Experimental, API may change

## Common Configuration Pattern

All channels are configured under the `[channels_config]` section of `~/.openprx/config.toml`. Each channel has its own subsection with platform-specific settings.

### Basic Structure

```toml
[channels_config]
# Enable the built-in CLI channel (default: true)
cli = true

# Per-message processing timeout in seconds (default: 300)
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
guild_id = "1234567890"         # optional: restrict to one server
allowed_users = []              # empty = allow all
listen_to_bots = false
mention_only = false

# ── Slack ─────────────────────────────────────────────────
[channels_config.slack]
bot_token = "xoxb-..."
app_token = "xapp-..."
allowed_users = []
mention_only = true
```

### Channel-Specific Examples

**Ramflux (E2EE Agent-Host Bridge):** {#ramflux}

PRX connects to [Ramflux](https://ramflux.org) over a local same-user Unix domain socket (`<workspace>/ramflux/run/<sha256(account_id)>.sock`, mode `0700`) for end-to-end encrypted direct and group messaging, paginated `group.peers` member rosters, `@mention` coordination, and rich A2UI interactive surfaces:

```toml
[channels_config.ramflux]
authorization_mode = "full"
max_in_flight_per_conversation = 1
max_bot_hops = 3
on_new_message = "queue"
encrypt_at_rest = true
```

**Lark / Feishu:**

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = []
use_feishu = false              # true for Feishu (China), false for Lark (International)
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

**Matrix (with E2EE):**

```toml
[channels_config.matrix]
homeserver_url = "https://matrix.org"
username = "@prx-bot:matrix.org"
password = "secure-password"
allowed_users = ["@alice:matrix.org"]
```

**Email (IMAP/SMTP):**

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

## DM Policies

PRX provides fine-grained control over who can send direct messages to your agent. The DM policy is configured per-channel and determines how incoming direct messages are handled.

### Policy Types

| Policy | Behavior |
|--------|----------|
| `pairing` | Requires a pairing handshake before the sender is accepted. The user must complete a challenge-response flow to authenticate. Future feature -- currently falls back to `allowlist`. |
| `allowlist` | **(Default)** Only senders listed in the channel's `allowed_users` array can interact with the agent. Messages from unlisted senders are silently ignored. |
| `open` | Any user can send direct messages to the agent. Use with caution in production. |
| `disabled` | All direct messages are ignored. Useful when PRX should only respond in groups. |

### Configuration

DM policies are set at the top level of the channels config:

```toml
[channels_config]
dm_policy = "allowlist"         # "pairing" | "allowlist" | "open" | "disabled"
```

Each channel's `allowed_users` array is the allowlist for that channel:

```toml
[channels_config.telegram]
bot_token = "..."
allowed_users = ["alice", "bob"]  # Only these users can DM
```

When `dm_policy = "open"`, the `allowed_users` field is ignored and all senders are accepted.

## Group Policies

Similar to DM policies, PRX controls which group conversations the agent participates in:

| Policy | Behavior |
|--------|----------|
| `allowlist` | **(Default)** Only groups listed in the channel's group allowlist are monitored. |
| `open` | The agent responds in any group it is added to. |
| `disabled` | All group messages are ignored. |

```toml
[channels_config]
group_policy = "allowlist"

[channels_config.telegram]
bot_token = "..."
# Group allowlist is configured per-channel
```

## Mention-Only Mode

Most channels support a `mention_only` flag. When enabled, the agent only responds to messages that explicitly mention it (via @mention, reply, or platform-specific trigger). This is useful in group chats to avoid the agent responding to every message.

```toml
[channels_config.discord]
bot_token = "..."
mention_only = true   # Only respond when @mentioned
```

## Stream Mode

Some channels support streaming LLM responses in real-time. The `stream_mode` setting controls how streaming output is displayed:

| Mode | Behavior |
|------|----------|
| `edit` | Edits the same message as tokens arrive (Telegram, Discord) |
| `append` | Appends new text to the message |
| `none` | Waits for the full response before sending |

```toml
[channels_config.telegram]
bot_token = "..."
stream_mode = "edit"
draft_update_interval_ms = 1000   # How often to update the draft (ms)
```

## Adding a New Channel

PRX channels are based on the `Channel` trait. To connect a new channel:

1. Add the channel configuration to your `prx.toml`
2. Restart the daemon: `prx daemon`

Alternatively, use the interactive channel wizard:

```bash
prx channel add telegram
```

To list active channels:

```bash
prx channel list
```

To diagnose channel connectivity issues:

```bash
prx channel doctor
```

## Channel Architecture

Under the hood, each channel:

1. **Listens** for incoming messages from the platform (via polling, webhooks, or WebSocket)
2. **Filters** messages based on DM/group policies and allowlists
3. **Routes** accepted messages into the agent loop for processing
4. **Sends** the agent's response back through the platform's API
5. **Reports** health status and reconnects automatically with exponential backoff

All channels run concurrently within the daemon process, sharing the agent runtime, memory, and tool subsystems.

## Next Steps

Choose a channel to learn about its specific setup:

- [Telegram](/en/prx/channels/messaging#telegram) -- Bot API integration
- [Discord](/en/prx/channels/messaging#discord) -- Bot with slash commands
- [Slack](/en/prx/channels/messaging#slack) -- Slack app with Socket Mode
- [WhatsApp](/en/prx/channels/messaging#whatsapp) -- Cloud API integration
- [Signal](/en/prx/channels/messaging#signal) -- Signal CLI bridge
- [Matrix](/en/prx/channels/enterprise#matrix) -- Federated chat with E2EE
- [Lark / Feishu](/en/prx/channels/enterprise#lark) -- Enterprise messaging
- [Email](/en/prx/channels/enterprise#email) -- IMAP/SMTP integration

---

## CLI {#cli}

> Use PRX directly from the terminal with stdin/stdout for interactive conversations without any external service dependencies.

### Prerequisites

- PRX installed and configured with at least one LLM provider
- A terminal with stdin/stdout support

### Quick Setup

#### 1. Configure

The CLI channel is enabled by default. No additional configuration is needed.

```toml
[channels_config]
cli = true  # default, can be omitted
```

#### 2. Start

```bash
prx
```

PRX will start in interactive mode, reading from stdin and writing responses to stdout.

#### 3. Usage

Type your message and press Enter. Special commands:

```
> Hello, how are you?
[PRX responds...]

> /quit    # Exit the session
> /exit    # Exit the session (alternative)
```

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `cli` | `bool` | `true` | Enable or disable the CLI interactive channel |

### Features

- **Zero dependencies** -- no external accounts, tokens, or APIs needed beyond the LLM provider
- **Always available** -- enabled by default; works out of the box after installation
- **stdin/stdout interface** -- standard Unix I/O for easy scripting and piping
- **Empty line filtering** -- blank lines are silently ignored
- **Graceful exit** -- type `/quit` or `/exit` to end the session cleanly
- **Full tool access** -- all configured tools (shell, file, browser, memory, etc.) are available

### Limitations

- Single-user, single-session only
- No persistent conversation history across sessions (unless session persistence is enabled globally)
- No media or file attachment support (text-only input)
- No streaming/progressive output (responses are printed in full after generation)
- Cannot run concurrently with other channels in the same process unless explicitly configured

### Troubleshooting

#### PRX does not start in CLI mode
- Ensure `cli = true` (or omit it, as it defaults to `true`) in `[channels_config]`
- If other channels are configured, PRX may prioritize them; check the startup logs
- Verify that at least one LLM provider is configured

#### Input is not processed
- Ensure you are typing in the terminal where PRX is running (not a backgrounded process)
- Empty lines are ignored; type a non-empty message
- Check that stdin is connected (not redirected from `/dev/null`)

#### How to use CLI with pipes
- PRX reads from stdin line by line, so you can pipe input:
  ```bash
  echo "What is 2 + 2?" | prx
  ```
- For multi-turn conversations via scripts, use a FIFO or `expect`-based approach
