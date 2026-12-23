---
title: CLI Reference
description: Complete reference for the prx command-line interface.
---
# CLI Reference

The `prx` binary is the single entry point for all PRX operations -- interactive chat, daemon management, channel administration, and system diagnostics.

## Global Flags

These flags are accepted by every subcommand (place them before the subcommand):

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--config-dir <PATH>` | | `~/.openprx` | Override the configuration directory (`~/.openprx` and `OPENPRX_*` env vars are preserved for compatibility) |
| `--lang <TAG>` | | `auto` | UI language tag (`auto`, `en`, `zh-CN`, `zh-TW`, `ja`, `ko`, `es`, `fr`, `de`, `pt-BR`, `ru`, `ar`, `hi`, `id`, `tr`, `it`) |
| `--help` | `-h` | | Print help information |
| `--version` | `-V` | | Print version |

## Commands

| Command | Description |
|---------|-------------|
| [`prx init`](#onboard) | Initialize or repair `~/.openprx/config.toml`, channels, and agent identity (replaces removed `prx onboard`) |
| [`prx go`](#go) | Zero-configuration instant start — provide an API key and chat immediately without writing config files |
| [`prx chat`](#chat) | Interactive fullscreen TUI chat or single-turn query (`--message` / `-q`, replaces removed `prx agent`) |
| [`prx daemon`](#daemon) | Start the full PRX runtime (gateway + channels + heartbeat + scheduler + evolution) |
| [`prx gateway`](#gateway) | Standalone HTTP/WebSocket gateway server (`/api/*`, `/pair`, `/webhook`, `/mcp/v1/*`, `/a2a/v1/*`) |
| [`prx tasks`](#tasks) | Inspect, steer, and terminate live work items, subagents, and `spawn_batch` fan-outs (`list`, `kill`, `send`, `pools`) |
| [`prx memory`](#memory) | Memory index maintenance (`prx memory reindex [--json]`) |
| [`prx research`](#research) | Scientific research pipeline (`plan`, `freeze`, `run`, `review`, `reproduce`, `report`, `revoke`, `verify-contracts`, `dashboard`, `joint-regression`) |
| [`prx skydive`](#skydive) | Edge control contract (`mcp`, `replay-telemetry`, `probe-tv-tcp`, `status`) with `tv-tcp/v1`, `aura-companion/v1`, and 1M MCP initialize gate |
| [`prx audit`](#audit) | EU AI Act attestation (`attest-eu-ai-act`), Article 47 declarations (`generate-eu-declaration`), and Article 73 incident lifecycle |
| [`prx approval`](#approval) | Runtime approval grant management (`list`, `verify`, `revoke`) |
| [`prx decision-engine`](#decision-engine) | Inspect and configure the advisory decision engine (`status`, `config`, etc.; replaces retired `prx causal`) |
| [`prx a2a`](#a2a) | Manage pinned mTLS Agent-to-Agent identities and peers |
| `prx status` | System status dashboard (`--json`) |
| `prx providers` | List, inspect, configure, and test AI providers (`show`, `add`, `credential`, `test`) |
| `prx models` | Manage provider model catalogs (`prx models refresh`, etc.) |
| `prx routes` | Manage model routes (`hint:<name>` selections) |
| [`prx channel`](#channel) | Channel management (`list`, `add`, `remove`, `start`, `doctor`) |
| [`prx cron`](#cron) / `prx xin` | Scheduled tasks and durable Xin Goal/Step workflows |
| [`prx evolution`](#evolution) | Self-evolution operations (`lessons`, `negatives`, `distill`, `replay`, `benchmark-gate`, `s8-loop`, `autopilot-tick`) |
| [`prx auth`](#auth) / `prx token` | Provider auth profiles (`paste-token`, OAuth) and install-owner bearer token issuance |
| [`prx config`](#config) | Configuration operations (`show`, `schema`, `split`, `merge`, `autonomy`, `brave-key`, `plan`) |
| [`prx doctor`](#doctor) | System diagnostics (daemon health, channel status, model availability) |
| [`prx service`](#service) | OS service management (`systemd`, `launchd`, `openrc`) |
| [`prx skills`](#skills) / `prx plugin` | User skills lifecycle and trusted WASM plugin management |
| `prx cost` / `prx fitness` / `prx integrations` / `prx migrate` / `prx permissions` / `prx project` / `prx completions` | Cost reporting, daily fitness snapshots, integration catalog, migration, OS permissions, project trust, and shell completions |

## Quick Examples

```bash
# First-time setup (interactive wizard or quick mode)
prx init --interactive
prx init --provider tensvode --model <served-model-id> --native-tools

# Zero-config instant chat
prx go --from-env ANTHROPIC_API_KEY

# Interactive fullscreen TUI chat or single-turn scriptable query
prx chat
prx chat --message "Summarize this repository"

# Start the daemon with all services
prx daemon

# Check system health and live tasks
prx doctor
prx tasks list
```

## Shell Completions

Generate completions for your shell and add them to your profile:

```bash
# Bash
prx completions bash > ~/.local/share/bash-completion/completions/prx

# Zsh
prx completions zsh > ~/.zfunc/_prx

# Fish
prx completions fish > ~/.config/fish/completions/prx.fish
```

## Environment Variables

PRX preserves `OPENPRX_*` environment variables and `~/.openprx` for backward compatibility:

| Variable | Description |
|----------|-------------|
| `OPENPRX_CONFIG_DIR` | Override configuration directory (same as `--config-dir`) |
| `OPENPRX_WORKSPACE` | Override workspace directory (default: `~/.openprx/workspace`) |
| `PRX_TENSVODE_BASE_URL` | Override local Tensvode base URL (default: `http://127.0.0.1:18080/v1`) |
| `PRX_TUI` | Set to `0` to use the plain reedline fallback instead of the fullscreen TUI |
| `RUST_LOG` | Control tracing verbosity (foreground commands default to `warn` on stderr; daemon/gateway default to `info`) |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GOOGLE_API_KEY` | Provider API keys |

## Related

- [Configuration Overview](/en/prx/config/) -- config file format and options
- [Getting Started](/en/prx/getting-started/installation) -- installation instructions
- [Troubleshooting](/en/prx/troubleshooting/) -- common errors and solutions

---

## prx init {#onboard}

Initialize or repair `~/.openprx/config.toml`, channels, and agent identity. `prx init` replaced the removed `prx onboard` command.

### Usage

```bash
prx init [OPTIONS]
```

### Options

| Flag | Default | Description |
|------|---------|-------------|
| `--interactive` | `false` | Run the full interactive setup wizard (default is quick mode) |
| `--spec <PRESET>` | `minimal` | Configuration preset |
| `--dir <PATH>` / `--activate` | `~/.openprx` | Target configuration directory; `--activate` persists it to `~/.openprx/active_workspace.toml` |
| `--provider <NAME>` | | Provider name (quick mode: `tensvode`, `anthropic`, `openai`, `ollama`, `openrouter`, etc.) |
| `--model <ID>` (`-m`) | | Default model ID override |
| `--from-env <VAR>` / `--from-stdin` | | Read the API key safely from an environment variable or stdin |
| `--native-tools` / `--no-native-tools` | | Declare native tool calling for models outside the release catalog |
| `--memory <BACKEND>` | `sqlite` | Memory backend (`sqlite`, `lucid`, `markdown`, `none`) |
| `--decision-backend <KIND>` | | Advisory decision engine backend (`builtin`, `compatible_http`), paired with `--decision-enable` |
| `--channels-only` | `false` | Reconfigure channels only (fast repair flow) |
| `--force` | `false` | Repair existing configuration while preserving explicit operator settings |

### Examples

```bash
# Full interactive wizard
prx init --interactive

# Quick setup using environment variable
export ANTHROPIC_API_KEY="sk-ant-..."
prx init --provider anthropic --from-env ANTHROPIC_API_KEY --model claude-sonnet-4-20250514

# Connect to a local Tensvode server
prx init --provider tensvode --model <served-model-id> --native-tools

# Initialize a custom config directory
prx init --dir /etc/prx --provider ollama --model llama3.3
```

---

## prx go {#go}

Zero-configuration instant start. Uses an explicit key, existing auth-profiles, or `config.toml` in a temporary workspace without writing permanent config files.

### Usage & Examples

```bash
prx go --from-env ANTHROPIC_API_KEY
prx go --from-env OPENAI_API_KEY --model gpt-4o --message "Summarize this diff"
printf '%s\n' "$ANTHROPIC_API_KEY" | prx go --from-stdin --message "What is 6 * 7?"
prx go --provider tensvode --model <served-model-id>
```

---

## prx chat {#chat}

Start an interactive fullscreen Ratatui terminal session or execute a single-turn query (`--message` / `-q`, replacing the removed `prx agent` command).

### Usage

```bash
prx chat [OPTIONS]
```

### Options

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--provider <NAME>` | `-p` | config default | LLM provider (`tensvode`, `anthropic`, `openai`, `ollama`, `openrouter`, etc.) |
| `--model <ID>` | `-m` | provider default | Model identifier |
| `--temperature <FLOAT>` | `-t` | `0.7` | Sampling temperature (`0.0` – `2.0`) |
| `--plain` | | `false` | Plain text reedline fallback without fullscreen TUI (`PRX_TUI=0`) |
| `--message <TEXT>` | `-q` | | Run a single turn, print only the reply on stdout, and exit (`0` answered, `2` policy refusal, `1` error) |
| `--save` | | `false` | With `--message`, persist the turn as a resumable session |
| `--detach` | | `false` | With `--message`, exit immediately instead of waiting for spawned Xin work |
| `--session <ID>` | `-s` | | Resume a session by ID or `"last"` |
| `--continue` | | `false` | Resume the most recent saved session |
| `--list-sessions` | | `false` | List all saved sessions and exit |
| `--transcript <SESSION>` | | | Print the stored JSON transcript of a session (`last`, ID, or `spawn:<run_id>`) and exit |
| `--workdir <PATH>` | | current dir | Absolute existing working directory for shell, file, and git tools |

### Examples

```bash
# Fullscreen interactive session
prx chat

# Single-turn scriptable query (clean stdout reply)
prx chat --message "What is 2+2?"
prx chat -q "Summarize recent changes" --save

# Resume last session or export transcript JSON
prx chat --continue
prx chat --transcript last
```

---

## Live Runtime, Research, Edge Control & Compliance Subcommands

### `prx tasks` {#tasks}

Inspect, steer, and terminate live work items, subagents, and `spawn_batch` fan-outs owned by a running gateway/daemon:

```bash
prx tasks list [--json]
prx tasks kill <run-id|work-id|batch-id> [--no-cascade]
prx tasks send <run-id> "also check error handling"
prx tasks pools
```

### `prx memory` {#memory}

Rebuild memory/document indexes and backfill stale embeddings:

```bash
prx memory reindex [--json]
```

### `prx research` {#research}

End-to-end scientific research workflow with preregistered frozen manifests, signed execution grants, Tensvode J1 FormalEval binding, versioned `tv.tune.event.v1` telemetry adaptation, clean-directory reproduction, and HTML reporting:

```bash
prx research plan --source sources.json --protocol draft.json --out plan.json
prx research freeze --plan plan.json --out frozen.json
prx research run --plan frozen.json --grant grant.json --tv-endpoint http://127.0.0.1:18080/v1 --out ./run_out
prx research review --plan frozen.json --receipts ./run_out --out review.json
prx research reproduce --review review.json --grant replay_grant.json --out ./repro_out
prx research report --review review.json --repro ./repro_out --out ./report_out
prx research dashboard --dir ./report_out --out ./dashboard.html
prx research verify-contracts --dir ./contracts_dir
prx research revoke --ledger ./report_out/claims_ledger.json --target <sha256> --reason "..." --out ./ledger_revoked.json
```

### `prx skydive` {#skydive}

Decoupled edge perception, fail-closed `EnvelopeFence` safety control, Six-Clocks telemetry replay, `tv-tcp/v1` probe, `aura-companion/v1` envelope bridge, and 1M-context MCP initialize gate:

```bash
prx skydive mcp --mode dry-run --telemetry-path ./six_clocks.jsonl
prx skydive probe-tv-tcp --addr 127.0.0.1:18080 --model <model-id>
prx skydive replay-telemetry --path ./six_clocks.jsonl
prx skydive status
```

### `prx audit` & `prx approval` {#audit}

EU AI Act local implementation attestation, Article 47 / Annex V declarations, Article 73 serious-incident records, and runtime approval grants:

```bash
prx audit attest-eu-ai-act --format markdown --verbose
prx audit generate-eu-declaration --signature-reference <ref>
prx audit incident-create --input incident.json
prx audit incident-export <incident-id> --output ./incident_bundle.json

prx approval list
prx approval verify --all
prx approval revoke <grant-id> --reason "operator revoked"
```

### `prx decision-engine` & `prx a2a` {#decision-engine}

```bash
# Advisory decision engine (off by default; replaces retired `prx causal`)
prx decision-engine status --json

# Pinned mTLS Agent-to-Agent identity & peers
prx a2a --help

# Provider, model catalog, and route management
prx providers
prx providers test tensvode --live
prx models refresh
prx routes --help
```

### Session Management

Chat sessions are automatically saved when you exit. Each session records:

- Conversation messages (user + assistant)
- Tool calls and results
- Provider and model used
- Timestamp and duration

Sessions are stored in the PRX data directory (`~/.local/share/prx/sessions/` by default).

```bash
# List all sessions
prx chat --session ""  # empty name lists sessions

# Resume by name
prx chat --session my-project
```

### Multi-line Input

For longer prompts, use multi-line mode. Press `Shift+Enter` to insert a newline without sending. The prompt indicator changes from `>` to `...` to show you are in multi-line mode.

Alternatively, pipe input from a file:

```bash
# The chat still opens interactively, with the file content as the first message
prx chat < prompt.txt
```

### Provider and Model Override

The `--provider` and `--model` flags override the defaults from your config file for the duration of the session. You can also switch mid-session using slash commands.

```bash
# Start with OpenAI, switch to Anthropic mid-conversation
prx chat --provider openai
# In chat: /provider anthropic
# In chat: /model claude-sonnet-4-20250514
```

### Related

- [prx chat](#agent) -- non-interactive single-turn mode
- [Providers Overview](/en/prx/providers/) -- supported LLM providers
- [Memory Overview](/en/prx/memory/) -- how memory works in conversations
- [Tools Overview](/en/prx/tools/) -- available tools during chat

---

## prx daemon {#daemon}

Start the full PRX runtime. The daemon process manages all long-running subsystems: the HTTP/WebSocket gateway, messaging channel connections, the cron scheduler, and the self-evolution engine.

### Usage

```bash
prx daemon [OPTIONS]
```

### Options

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--config-dir` | | `~/.openprx` | Path to configuration file |
| `--port` | `-p` | `3120` | Gateway listen port |
| `--host` | `-H` | `127.0.0.1` | Gateway bind address |
| `--log-level` | `-l` | `info` | Log verbosity: `trace`, `debug`, `info`, `warn`, `error` |
| `--no-evolution` | | `false` | Disable the self-evolution engine |
| `--no-cron` | | `false` | Disable the cron scheduler |
| `--no-gateway` | | `false` | Disable the HTTP/WS gateway |
| `--pid-file` | | | Write PID to the specified file |

### What the Daemon Starts

When launched, `prx daemon` initializes the following subsystems in order:

1. **Configuration loader** -- reads and validates the config file
2. **Memory backend** -- connects to the configured memory store (markdown, SQLite, or PostgreSQL)
3. **Gateway server** -- starts the HTTP/WebSocket server on the configured host and port
4. **Channel manager** -- connects all enabled messaging channels (Telegram, Discord, Slack, etc.)
5. **Cron scheduler** -- loads and activates scheduled tasks
6. **Self-evolution engine** -- starts the L1/L2/L3 evolution pipeline (if enabled)

### Examples

```bash
# Start with default settings
prx daemon

# Bind to all interfaces on port 8080
prx daemon --host 0.0.0.0 --port 8080

# Start with debug logging
prx daemon --log-level debug

# Start without evolution (useful for debugging)
prx daemon --no-evolution

# Use a custom config file
prx daemon --config-dir /etc/prx
```

### Signals

The daemon responds to Unix signals for runtime control:

| Signal | Behavior |
|--------|----------|
| `SIGHUP` | Reload configuration file without restarting. Channels and cron tasks are reconciled with the new config. |
| `SIGTERM` | Graceful shutdown. Finishes in-flight requests, disconnects channels cleanly, and flushes pending memory writes. |
| `SIGINT` | Same as `SIGTERM` (Ctrl+C). |

```bash
# Reload config without restart
kill -HUP $(cat /var/run/prx.pid)

# Graceful shutdown
kill -TERM $(cat /var/run/prx.pid)
```

### Running as a systemd Service

The recommended way to run the daemon in production is via systemd. Use [`prx service install`](#service) to generate and install the unit file automatically, or create one manually:

```ini
[Unit]
Description=PRX AI Agent Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/prx daemon --config-dir /etc/prx
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
User=prx
Group=prx
RuntimeDirectory=prx
StateDirectory=prx

# Hardening
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/prx /var/log/prx

[Install]
WantedBy=multi-user.target
```

```bash
# Install and start the service
prx service install
prx service start

# Or manually
sudo systemctl enable --now prx
```

### Logging

The daemon logs to stderr by default. In a systemd environment, logs are captured by the journal:

```bash
# Follow daemon logs
journalctl -u prx -f

# Show logs from the last hour
journalctl -u prx --since "1 hour ago"
```

Set structured JSON logging by adding `log_format = "json"` to the config file for integration with log aggregators.

### Health Check

While the daemon is running, use [`prx doctor`](#doctor) or query the gateway health endpoint:

```bash
# CLI diagnostics
prx doctor

# HTTP health endpoint
curl http://127.0.0.1:3120/health
```

### Related

- [prx gateway](#gateway) -- standalone gateway without channels or cron
- [prx service](#service) -- systemd/OpenRC service management
- [prx doctor](#doctor) -- daemon diagnostics
- [Configuration Overview](/en/prx/config/) -- config file reference
- [Self-Evolution Overview](/en/prx/self-evolution/) -- evolution engine details

---

## prx gateway {#gateway}

Start the HTTP/WebSocket gateway server as a standalone process. Unlike [`prx daemon`](#daemon), this command only starts the gateway -- no channels, cron scheduler, or evolution engine.

This is useful for deployments where you want to expose the PRX API without the full daemon, or when running channels and scheduling as separate processes.

### Usage

```bash
prx gateway [OPTIONS]
```

### Options

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--config-dir` | | `~/.openprx` | Path to configuration file |
| `--port` | `-p` | `3120` | Listen port |
| `--host` | `-H` | `127.0.0.1` | Bind address |
| `--log-level` | `-l` | `info` | Log verbosity: `trace`, `debug`, `info`, `warn`, `error` |
| `--cors-origin` | | `*` | Allowed CORS origins (comma-separated) |
| `--tls-cert` | | | Path to TLS certificate file |
| `--tls-key` | | | Path to TLS private key file |

### Endpoints

The gateway exposes the following endpoint groups:

| Path | Method | Description |
|------|--------|-------------|
| `/health` | GET | Health check (returns `200 OK`) |
| `/api/chat` | POST | Send a chat message |
| `/api/chat/stream` | POST | Send a chat message (streaming SSE) |
| `/api/sessions` | GET, POST | Session management |
| `/api/sessions/:id` | GET, DELETE | Single session operations |
| `/api/tools` | GET | List available tools |
| `/api/memory` | GET, POST | Memory operations |
| `/ws` | WS | WebSocket endpoint for real-time communication |
| `/webhooks/:channel` | POST | Incoming webhook receiver for channels |

See [Gateway HTTP API](/en/prx/gateway/#http-api) and [Gateway WebSocket](/en/prx/gateway/#websocket) for full API documentation.

### Examples

```bash
# Start on default port
prx gateway

# Bind to all interfaces on port 8080
prx gateway --host 0.0.0.0 --port 8080

# With TLS
prx gateway --tls-cert /etc/prx/cert.pem --tls-key /etc/prx/key.pem

# Restrict CORS
prx gateway --cors-origin "https://app.example.com,https://admin.example.com"

# Debug logging
prx gateway --log-level debug
```

### Behind a Reverse Proxy

In production, place the gateway behind a reverse proxy (Nginx, Caddy, etc.) for TLS termination and load balancing:

```
# Caddy example
api.example.com {
    reverse_proxy localhost:3120
}
```

```nginx
# Nginx example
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

### Signals

| Signal | Behavior |
|--------|----------|
| `SIGHUP` | Reload configuration |
| `SIGTERM` | Graceful shutdown (finishes in-flight requests) |

### Related

- [prx daemon](#daemon) -- full runtime (gateway + channels + cron + evolution)
- [Gateway Overview](/en/prx/gateway/) -- gateway architecture
- [Gateway HTTP API](/en/prx/gateway/#http-api) -- REST API reference
- [Gateway WebSocket](/en/prx/gateway/#websocket) -- WebSocket protocol

---

## prx channel {#channel}

Manage the messaging channels that PRX connects to. Channels are the bridges between messaging platforms (Telegram, Discord, Slack, etc.) and the PRX agent runtime.

### Usage

```bash
prx channel <SUBCOMMAND> [OPTIONS]
```

### Subcommands

#### `prx channel list`

List all configured channels and their current status.

```bash
prx channel list [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--json` | `-j` | `false` | Output as JSON |
| `--verbose` | `-v` | `false` | Show detailed connection info |

**Example output:**

```
 Name         Type       Status      Uptime
 telegram-main  telegram   connected   3d 14h
 discord-dev    discord    connected   3d 14h
 slack-team     slack      error       --
 cli            cli        stopped     --
```

#### `prx channel add`

Add a new channel configuration interactively or from flags.

```bash
prx channel add [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--type` | `-t` | | Channel type (e.g., `telegram`, `discord`, `slack`) |
| `--name` | `-n` | auto-generated | Display name for the channel |
| `--token` | | | Bot token or API key |
| `--enabled` | | `true` | Enable the channel immediately |
| `--interactive` | `-i` | `true` | Use the interactive wizard |

```bash
# Interactive mode (guided prompts)
prx channel add

# Non-interactive with flags
prx channel add --type telegram --name my-bot --token "123456:ABC-DEF"
```

#### `prx channel remove`

Remove a channel configuration.

```bash
prx channel remove <NAME> [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--force` | `-f` | `false` | Skip confirmation prompt |

```bash
prx channel remove slack-team
prx channel remove slack-team --force
```

#### `prx channel start`

Start (or restart) a specific channel without restarting the daemon.

```bash
prx channel start <NAME>
```

```bash
# Restart a channel that errored
prx channel start slack-team
```

This command sends a control message to the running daemon. The daemon must be running for this command to work.

#### `prx channel doctor`

Run diagnostics on channel connections. Checks token validity, network connectivity, webhook URLs, and permissions.

```bash
prx channel doctor [NAME]
```

If `NAME` is omitted, all channels are checked.

```bash
# Check all channels
prx channel doctor

# Check a specific channel
prx channel doctor telegram-main
```

**Example output:**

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

### Examples

```bash
# Full workflow: add, verify, start
prx channel add --type discord --name dev-server --token "MTIz..."
prx channel doctor dev-server
prx channel start dev-server

# List channels as JSON for scripting
prx channel list --json | jq '.[] | select(.status == "error")'
```

### Related

- [Channels Overview](/en/prx/channels/) -- detailed channel documentation
- [prx daemon](#daemon) -- the daemon that runs channel connections
- [prx doctor](#doctor) -- full system diagnostics including channels

---

## prx cron {#cron}

Manage scheduled tasks that execute on the PRX cron scheduler. Cron tasks can run LLM prompts, shell commands, or tool invocations on a defined schedule.

### Usage

```bash
prx cron <SUBCOMMAND> [OPTIONS]
```

### Subcommands

#### `prx cron list`

List all configured cron tasks and their status.

```bash
prx cron list [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--json` | `-j` | `false` | Output as JSON |
| `--verbose` | `-v` | `false` | Show full task details including schedule expression |

**Example output:**

```
 ID   Name               Schedule       Status    Last Run           Next Run
 1    daily-summary      0 9 * * *      active    2026-03-20 09:00   2026-03-21 09:00
 2    backup-memory      0 */6 * * *    active    2026-03-21 06:00   2026-03-21 12:00
 3    weekly-report      0 10 * * 1     paused    2026-03-17 10:00   --
```

#### `prx cron add`

Add a new cron task.

```bash
prx cron add [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--name` | `-n` | required | Task name |
| `--schedule` | `-s` | required | Cron expression (5 or 6 fields) |
| `--prompt` | `-p` | | LLM prompt to execute |
| `--command` | `-c` | | Shell command to execute |
| `--channel` | | | Channel to send output to |
| `--provider` | `-P` | config default | LLM provider for prompt tasks |
| `--model` | `-m` | provider default | Model for prompt tasks |
| `--enabled` | | `true` | Enable task immediately |

Either `--prompt` or `--command` must be provided.

```bash
# Schedule a daily summary
prx cron add \
  --name "daily-summary" \
  --schedule "0 9 * * *" \
  --prompt "Summarize the most important news today" \
  --channel telegram-main

# Schedule a backup command
prx cron add \
  --name "backup-memory" \
  --schedule "0 */6 * * *" \
  --command "prx memory export --format json > /backup/memory-$(date +%Y%m%d%H%M).json"

# Weekly report every Monday at 10am
prx cron add \
  --name "weekly-report" \
  --schedule "0 10 * * 1" \
  --prompt "Generate a weekly activity report from memory" \
  --channel slack-team
```

#### `prx cron remove`

Remove a cron task by ID or name.

```bash
prx cron remove <ID|NAME> [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--force` | `-f` | `false` | Skip confirmation prompt |

```bash
prx cron remove daily-summary
prx cron remove 1 --force
```

#### `prx cron pause`

Pause a cron task. The task remains configured but will not execute until resumed.

```bash
prx cron pause <ID|NAME>
```

```bash
prx cron pause weekly-report
```

#### `prx cron resume`

Resume a paused cron task.

```bash
prx cron resume <ID|NAME>
```

```bash
prx cron resume weekly-report
```

### Cron Expression Format

PRX uses standard 5-field cron expressions:

```
 ┌───────── minute (0-59)
 │ ┌───────── hour (0-23)
 │ │ ┌───────── day of month (1-31)
 │ │ │ ┌───────── month (1-12)
 │ │ │ │ ┌───────── day of week (0-7, 0 and 7 = Sunday)
 │ │ │ │ │
 * * * * *
```

Common examples:

| Expression | Description |
|------------|-------------|
| `0 9 * * *` | Every day at 9:00 AM |
| `*/15 * * * *` | Every 15 minutes |
| `0 */6 * * *` | Every 6 hours |
| `0 10 * * 1` | Every Monday at 10:00 AM |
| `0 0 1 * *` | First day of every month at midnight |

### Related

- [Scheduling Overview](/en/prx/cron/) -- cron architecture and heartbeat
- [Cron Tasks](/en/prx/cron/#tasks) -- task types and execution details
- [prx daemon](#daemon) -- the daemon that runs the cron scheduler

---

## prx evolution {#evolution}

Inspect and control the self-evolution engine. PRX supports three levels of autonomous evolution: L1 (memory), L2 (prompts), and L3 (strategies). This command lets you check evolution status, review history, update configuration, and trigger manual evolution cycles.

### Usage

```bash
prx evolution <SUBCOMMAND> [OPTIONS]
```

### Subcommands

#### `prx evolution status`

Display the current state of the evolution engine.

```bash
prx evolution status [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--json` | `-j` | `false` | Output as JSON |

**Example output:**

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

Show the evolution history log.

```bash
prx evolution history [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--limit` | `-n` | `20` | Number of entries to show |
| `--level` | `-l` | all | Filter by level: `l1`, `l2`, `l3` |
| `--json` | `-j` | `false` | Output as JSON |

```bash
# Show last 10 L2 evolutions
prx evolution history --limit 10 --level l2
```

**Example output:**

```
 Time                Level  Action                          Status
 2026-03-21 08:00    L1     memory consolidation            success
 2026-03-20 20:00    L1     memory consolidation            success
 2026-03-20 09:00    L2     prompt refinement (system)      success
 2026-03-19 14:22    L2     prompt refinement (tool-use)    rolled back
```

#### `prx evolution config`

View or update evolution configuration.

```bash
prx evolution config [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--set` | | | Set a config value (e.g., `--set l1.enabled=true`) |
| `--json` | `-j` | `false` | Output as JSON |

```bash
# View current config
prx evolution config

# Enable L3 strategy evolution
prx evolution config --set l3.enabled=true

# Set L1 interval to 2 hours
prx evolution config --set l1.interval=7200
```

#### `prx evolution trigger`

Manually trigger an evolution cycle.

```bash
prx evolution trigger [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--level` | `-l` | `l1` | Evolution level to trigger: `l1`, `l2`, `l3` |
| `--dry-run` | | `false` | Preview the evolution without applying changes |

```bash
# Trigger L1 memory evolution
prx evolution trigger --level l1

# Preview a L2 prompt evolution
prx evolution trigger --level l2 --dry-run
```

### Evolution Levels

| Level | Target | Description |
|-------|--------|-------------|
| **L1** | Memory | Consolidates, deduplicates, and organizes memory entries |
| **L2** | Prompts | Refines system prompts and tool-use instructions based on interaction patterns |
| **L3** | Strategies | Adapts high-level behavioral strategies (requires explicit opt-in) |

All evolution changes are reversible. The engine maintains a rollback history and will automatically revert changes that cause degraded performance.

### Related

- [Self-Evolution Overview](/en/prx/self-evolution/) -- architecture and concepts
- [L1: Memory Evolution](/en/prx/self-evolution/#l1-memory) -- memory consolidation details
- [L2: Prompt Evolution](/en/prx/self-evolution/#l2-prompt) -- prompt refinement pipeline
- [L3: Strategy Evolution](/en/prx/self-evolution/#l3-strategy) -- strategy adaptation
- [Evolution Safety](/en/prx/self-evolution/pipeline#safety) -- rollback and safety mechanisms

---

## prx auth {#auth}

Manage OAuth authentication profiles. PRX uses OAuth2 flows for providers and services that support them (GitHub Copilot, Google Gemini, etc.). Auth profiles store tokens securely in the PRX secrets store.

### Usage

```bash
prx auth <SUBCOMMAND> [OPTIONS]
```

### Subcommands

#### `prx auth login`

Authenticate with a provider or service.

```bash
prx auth login [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--provider` | `-P` | | Provider to authenticate with (e.g., `github-copilot`, `google-gemini`) |
| `--profile` | | `default` | Named profile for multiple accounts |
| `--browser` | | `true` | Open browser for OAuth flow |
| `--device-code` | | `false` | Use device code flow (for headless environments) |

```bash
# Login to GitHub Copilot
prx auth login --provider github-copilot

# Device code flow (no browser)
prx auth login --provider github-copilot --device-code

# Login with a named profile
prx auth login --provider google-gemini --profile work
```

The login flow:

1. PRX opens a browser (or displays a device code) for the provider's OAuth consent page
2. You authorize PRX in the browser
3. PRX receives and securely stores the access and refresh tokens
4. The token is automatically used for subsequent API calls

#### `prx auth refresh`

Manually refresh an expired access token.

```bash
prx auth refresh [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--provider` | `-P` | all | Provider to refresh (refreshes all if omitted) |
| `--profile` | | `default` | Named profile to refresh |

```bash
# Refresh all provider tokens
prx auth refresh

# Refresh a specific provider
prx auth refresh --provider github-copilot
```

::: tip
Token refresh happens automatically during normal operation. Use this command only when troubleshooting authentication issues.
:::

#### `prx auth logout`

Remove stored credentials for a provider.

```bash
prx auth logout [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--provider` | `-P` | | Provider to log out from (required) |
| `--profile` | | `default` | Named profile to log out |
| `--all` | | `false` | Log out from all providers and profiles |

```bash
# Log out from GitHub Copilot
prx auth logout --provider github-copilot

# Log out from everything
prx auth logout --all
```

### Auth Profiles

Profiles allow multiple accounts for the same provider. This is useful when you have separate work and personal accounts.

```bash
# Login with two different Google accounts
prx auth login --provider google-gemini --profile personal
prx auth login --provider google-gemini --profile work

# Use a specific profile in chat
prx chat --provider google-gemini  # uses "default" profile
```

Set the active profile per provider in the config file:

```toml
[providers.google-gemini]
auth_profile = "work"
```

### Token Storage

Tokens are encrypted using the ChaCha20-Poly1305 cipher and stored in the PRX secrets store at `~/.local/share/prx/secrets/`. The encryption key is derived from the machine identity.

### Related

- [Authentication Overview](/en/prx/auth/) -- auth architecture
- [OAuth2 Flow](/en/prx/auth/#oauth2) -- detailed OAuth2 flow documentation
- [Auth Profiles](/en/prx/auth/#profiles) -- profile management
- [Secrets Store](/en/prx/security/#secrets) -- how tokens are stored securely

---

## prx config {#config}

Read, write, validate, and transform the PRX configuration file without editing TOML by hand.

### Usage

```bash
prx config <SUBCOMMAND> [OPTIONS]
```

### Subcommands

#### `prx config get`

Read a configuration value by its dotted key path.

```bash
prx config get <KEY> [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--config-dir` | | `~/.openprx` | Config file path |
| `--json` | `-j` | `false` | Output value as JSON |

```bash
# Get the default provider
prx config get providers.default

# Get the gateway port
prx config get gateway.port

# Get an entire section as JSON
prx config get providers --json
```

#### `prx config set`

Set a configuration value.

```bash
prx config set <KEY> <VALUE> [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--config-dir` | | `~/.openprx` | Config file path |

```bash
# Change the default provider
prx config set providers.default "anthropic"

# Change the gateway port
prx config set gateway.port 8080

# Set a boolean
prx config set evolution.l1.enabled true

# Set a nested value
prx config set providers.anthropic.default_model "claude-sonnet-4-20250514"
```

#### `prx config schema`

Print the full configuration JSON schema. Useful for editor autocompletion and validation.

```bash
prx config schema [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--output` | `-o` | stdout | Write schema to a file |
| `--format` | | `json` | Output format: `json` or `yaml` |

```bash
# Print schema to stdout
prx config schema

# Save schema for editor integration
prx config schema --output ~/.openprx/schema.json
```

#### `prx config split`

Split a monolithic config file into per-section files. This creates a config directory with separate files for providers, channels, cron, etc.

```bash
prx config split [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--config-dir` | | `~/.openprx` | Source config file |
| `--output-dir` | `-o` | `~/.openprx/config.d/` | Output directory |

```bash
prx config split

# Result:
# ~/.openprx/config.d/
#   providers.toml
#   channels.toml
#   cron.toml
#   memory.toml
#   evolution.toml
#   gateway.toml
#   security.toml
```

#### `prx config merge`

Merge a split config directory back into a single file.

```bash
prx config merge [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--input-dir` | `-i` | `~/.openprx/config.d/` | Source directory |
| `--output` | `-o` | `~/.openprx/config.toml` | Output file |
| `--force` | `-f` | `false` | Overwrite existing output file |

```bash
prx config merge --output /etc/prx/config.toml --force
```

### Examples

```bash
# Quick config inspection
prx config get .  # print entire config

# Update provider key
prx config set providers.anthropic.api_key "sk-ant-..."

# Generate schema for VS Code
prx config schema --output ~/.openprx/schema.json
# Then in VS Code settings.json:
# "json.schemas": [{"fileMatch": ["**/prx/config.toml"], "url": "./schema.json"}]

# Backup and split for version control
cp ~/.openprx/config.toml ~/.openprx/config.toml.bak
prx config split
cd ~/.openprx/config.d && git init && git add . && git commit -m "initial config"
```

### Related

- [Configuration Overview](/en/prx/config/) -- config file format and structure
- [Full Reference](/en/prx/config/reference) -- all configuration options
- [Hot Reload](/en/prx/config/#hot-reload) -- runtime config reloading
- [Environment Variables](/en/prx/config/#environment) -- env var overrides

---

## prx doctor {#doctor}

Run comprehensive diagnostics on the PRX installation. Checks configuration validity, daemon connectivity, channel health, provider API access, and model availability.

### Usage

```bash
prx doctor [SUBCOMMAND] [OPTIONS]
```

### Options

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--config-dir` | | `~/.openprx` | Config file path |
| `--json` | `-j` | `false` | Output as JSON |
| `--verbose` | `-v` | `false` | Show detailed check output |
| `--fix` | | `false` | Attempt to auto-fix common issues |

### Subcommands

#### `prx doctor` (no subcommand)

Run all diagnostic checks.

```bash
prx doctor
```

**Example output:**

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

Check model availability across all configured providers.

```bash
prx doctor models [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--provider` | `-P` | all | Check a specific provider only |

```bash
# Check all provider models
prx doctor models

# Check only Ollama models
prx doctor models --provider ollama
```

**Example output:**

```
 Provider     Model                        Status    Latency
 anthropic    claude-sonnet-4-20250514              OK        245ms
 anthropic    claude-haiku-4-20250514               OK        189ms
 ollama       llama3                       OK        12ms
 ollama       codellama                    OK        15ms
 openai       gpt-4o                       SKIP (no key)
```

### Diagnostic Checks

The doctor runs the following checks:

| Category | Check | Description |
|----------|-------|-------------|
| Config | File exists | Config file is present at the expected path |
| Config | Valid syntax | TOML parses without errors |
| Config | Schema valid | All values match expected types and ranges |
| Daemon | Process running | Daemon PID is alive |
| Daemon | Gateway reachable | HTTP health endpoint responds |
| Providers | API key set | Required API keys are configured |
| Providers | API reachable | Provider API responds to a test request |
| Channels | Token valid | Channel bot tokens are accepted |
| Channels | Connected | Channel is actively connected |
| Memory | Backend available | Memory store is accessible |
| Evolution | Engine running | Evolution engine is active |

### Auto-Fix

The `--fix` flag attempts to resolve common issues automatically:

- Creates missing data directories
- Refreshes expired OAuth tokens
- Restarts disconnected channels
- Removes invalid cache entries

```bash
prx doctor --fix
```

### Related

- [prx daemon](#daemon) -- start the daemon if it is not running
- [prx channel doctor](#channel) -- detailed channel diagnostics
- [Troubleshooting](/en/prx/troubleshooting/) -- common errors and solutions
- [Diagnostics Guide](/en/prx/troubleshooting/#diagnostics) -- in-depth diagnostics

---

## prx service {#service}

Install, start, stop, and check the status of PRX as a system service. Supports both systemd (most Linux distributions) and OpenRC (Alpine, Gentoo).

### Usage

```bash
prx service <SUBCOMMAND> [OPTIONS]
```

### Subcommands

#### `prx service install`

Generate and install a service unit file for the current init system.

```bash
prx service install [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--config-dir` | | `~/.openprx` | Config file path for the service |
| `--user` | `-u` | current user | User to run the service as |
| `--group` | `-g` | current group | Group to run the service as |
| `--bin-path` | | auto-detected | Path to the `prx` binary |
| `--enable` | | `false` | Enable the service to start on boot |
| `--user-service` | | `false` | Install as a user-level systemd service (no sudo required) |

```bash
# Install as a system service (requires sudo)
sudo prx service install --user prx --group prx --enable

# Install as a user service (no sudo)
prx service install --user-service --enable

# Install with a custom config path
sudo prx service install --config-dir /etc/prx --user prx
```

The install command:

1. Detects the init system (systemd or OpenRC)
2. Generates the appropriate service file
3. Installs it to the correct location (`/etc/systemd/system/prx.service` or `/etc/init.d/prx`)
4. Optionally enables the service for boot

#### `prx service start`

Start the PRX service.

```bash
prx service start
```

```bash
# System service
sudo prx service start

# User service
prx service start
```

#### `prx service stop`

Stop the PRX service gracefully.

```bash
prx service stop
```

```bash
sudo prx service stop
```

#### `prx service status`

Show the current service status.

```bash
prx service status [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--json` | `-j` | `false` | Output as JSON |

**Example output:**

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

### Generated Unit Files

#### systemd

The generated systemd unit file includes production-hardening directives:

```ini
[Unit]
Description=PRX AI Agent Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/prx daemon --config-dir /etc/prx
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
command_args="daemon --config-dir /etc/prx"
command_user="prx:prx"
pidfile="/run/prx.pid"
start_stop_daemon_args="--background --make-pidfile"

depend() {
    need net
    after firewall
}
```

### User-Level Service

For single-user deployments, install as a systemd user service. This does not require root privileges:

```bash
prx service install --user-service --enable

# Manage with systemctl --user
systemctl --user status prx
systemctl --user restart prx
journalctl --user -u prx -f
```

### Related

- [prx daemon](#daemon) -- daemon configuration and signals
- [prx doctor](#doctor) -- verify service health
- [Configuration Overview](/en/prx/config/) -- config file reference

---

## prx skills {#skills}

Manage skills -- modular capability packages that extend what the PRX agent can do. Skills bundle prompts, tool configurations, and WASM plugins into installable units.

### Usage

```bash
prx skills <SUBCOMMAND> [OPTIONS]
```

### Subcommands

#### `prx skills list`

List installed skills and available skills from the registry.

```bash
prx skills list [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--installed` | | `false` | Show only installed skills |
| `--available` | | `false` | Show only available (not yet installed) skills |
| `--json` | `-j` | `false` | Output as JSON |

**Example output:**

```
 Name              Version   Status      Description
 code-review       1.2.0     installed   Automated code review with context
 web-research      1.0.3     installed   Deep web research with source citing
 image-gen         0.9.1     available   Image generation via DALL-E / Stable Diffusion
 data-analysis     1.1.0     available   CSV/JSON data analysis and visualization
 git-workflow      1.0.0     installed   Git branch management and PR creation
```

#### `prx skills install`

Install a skill from the registry or a local path.

```bash
prx skills install <NAME|PATH> [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--version` | `-v` | latest | Specific version to install |
| `--force` | `-f` | `false` | Reinstall even if already installed |

```bash
# Install from registry
prx skills install code-review

# Install a specific version
prx skills install web-research --version 1.0.2

# Install from local path
prx skills install ./my-custom-skill/

# Force reinstall
prx skills install code-review --force
```

#### `prx skills remove`

Uninstall a skill.

```bash
prx skills remove <NAME> [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--force` | `-f` | `false` | Skip confirmation prompt |

```bash
prx skills remove image-gen
prx skills remove image-gen --force
```

### Skill Structure

A skill package contains:

```
my-skill/
  skill.toml          # Skill metadata and configuration
  system_prompt.md    # Additional system prompt instructions
  tools.toml          # Tool definitions and permissions
  plugin.wasm         # Optional WASM plugin binary
```

The `skill.toml` manifest:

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

### Skill Directory

Installed skills are stored in:

```
~/.local/share/prx/skills/
  code-review/
  web-research/
  git-workflow/
```

### Related

- [Plugins Overview](/en/prx/plugins/) -- WASM plugin system
- [Tools Overview](/en/prx/tools/) -- built-in tools
- [Developer Guide](/en/prx/plugins/developer-guide) -- building custom plugins
