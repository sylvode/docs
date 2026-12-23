---
title: Quick Start
description: Get PRX running in 5 minutes. Install, configure an LLM provider, start the daemon, and chat.
---
# Quick Start

This guide gets you from zero to a running PRX agent in under 5 minutes.

## Step 1: Install PRX

Install the latest release:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/prx/main/install.sh | bash
```

Verify the installation:

```bash
prx --version
```

::: tip
See the [Installation Guide](/en/prx/getting-started/installation) for alternative methods (Cargo, source build, Docker).
:::

## Step 2: Initialize Configuration (`prx init`) or Instant Start (`prx go`)

Run the interactive setup wizard to configure your LLM provider, credential, and initial settings:

```bash
prx init --interactive
```

Or skip the wizard with quick setup (reads credentials from an environment variable or stdin rather than passing keys in the process list):

```bash
# Cloud provider via environment variable
export ANTHROPIC_API_KEY="sk-ant-..."
prx init --provider anthropic --from-env ANTHROPIC_API_KEY --model claude-sonnet-4-20250514

# Local Tensvode server (zero cloud keys required)
prx init --provider tensvode --model <served-model-id> --native-tools
```

Configuration is written to `~/.openprx/config.toml` (`~/.openprx` and `OPENPRX_*` environment variables are preserved for backward compatibility).

::: tip Zero-Config Instant Start (`prx go`)
Want to chat immediately without writing permanent config files? Use `prx go`:

```bash
prx go --from-env ANTHROPIC_API_KEY
prx go --from-env OPENAI_API_KEY --message "Summarize this repo"
```
:::

## Step 3: Start the Daemon

Start the PRX daemon in the background. The daemon manages the agent runtime, gateway API, and all configured channels:

```bash
prx daemon
```

By default, the daemon listens on `127.0.0.1:3120`. You can customize the host and port:

```bash
prx daemon --host 0.0.0.0 --port 8080
```

::: tip Running as a Service
For production deployments, install PRX as a system service so it starts automatically on boot:

```bash
prx service install
```

This creates a systemd unit (Linux) or launchd plist (macOS). See [prx service](/en/prx/cli/#service) for details.
:::

## Step 4: Chat with PRX

Open an interactive chat session directly in your terminal:

```bash
prx chat
```

This connects to the running daemon and opens a REPL where you can talk to your configured LLM. Type your message and press Enter:

```
You: What can you help me with?
PRX: I can help you with a wide range of tasks...
```

You can also specify a provider and model for a single session:

```bash
prx chat --provider ollama --model llama3.2
```

Press `Ctrl+C` or type `/quit` to exit the chat.

## Step 5: Connect a Channel

PRX supports 19 messaging channels. To connect one, add its configuration to your `~/.openprx/config.toml` file.

For example, to connect a Telegram bot:

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["your_telegram_username"]
```

Then restart the daemon to pick up the new channel:

```bash
prx daemon
```

Or use the channel management command:

```bash
prx channel add telegram
```

See the [Channels Overview](/en/prx/channels/) for the full list of supported platforms and their configuration.

## Step 6: Check Status

View the current state of your PRX instance:

```bash
prx status
```

This displays:

- **Version** and binary path
- **Workspace** directory
- **Config** file location
- **Provider** and model in use
- **Active channels** and their connection status
- **Memory backend** and statistics
- **Uptime** and resource usage

Example output:

```
PRX Status

Version:     0.3.0
Workspace:   /home/user/.local/share/prx
Config:      /home/user/.openprx/config.toml
Provider:    anthropic (claude-sonnet-4-20250514)
Memory:      markdown (/home/user/.local/share/prx/memory)
Channels:    telegram (connected), cli (active)
Gateway:     http://127.0.0.1:3120
Uptime:      2h 15m
```

## What Next?

Now that PRX is running, explore the rest of the documentation:

| Topic | Description |
|-------|-------------|
| [Onboarding Wizard](#onboarding) | Deep-dive into all onboarding options |
| [Channels](/en/prx/channels/) | Connect Telegram, Discord, Slack, and 16 more |
| [Providers](/en/prx/providers/) | Configure and switch between LLM providers |
| [Tools](/en/prx/tools/) | Explore 46+ built-in tools |
| [Self-Evolution](/en/prx/self-evolution/) | Learn about the L1/L2/L3 evolution system |
| [Configuration](/en/prx/config/) | Full config reference with all options |
| [CLI Reference](/en/prx/cli/) | Complete command reference |

---

## Initial Setup (`prx init`) {#onboarding}

The `prx init` command (which replaced the removed `prx onboard` command) creates or repairs your initial configuration in `~/.openprx/config.toml`.

### Interactive Mode

```bash
prx init --interactive
```

### Quick Setup Flags

`prx init` runs in quick mode by default and accepts non-interactive flags:

```bash
# Read credential from environment variable (recommended over --api-key)
prx init --provider anthropic --from-env ANTHROPIC_API_KEY --model claude-sonnet-4-20250514

# Read credential from stdin
printf '%s\n' "$OPENAI_API_KEY" | prx init --provider openai --from-stdin --model gpt-4o

# Local Tensvode server (default endpoint http://127.0.0.1:18080/v1)
prx init --provider tensvode --model <served-model-id> --native-tools

# Reconfigure channels only
prx init --channels-only
```

Key flags:

| Flag | Description | Example |
|------|-------------|---------|
| `--interactive` | Run the full interactive setup wizard | (no value) |
| `--spec <PRESET>` | Configuration preset (`minimal`, etc.) | `--spec minimal` |
| `--dir <PATH>` / `--activate` | Target config directory and optionally persist in `~/.openprx/active_workspace.toml` | `--dir /etc/prx --activate` |
| `--provider <NAME>` | LLM provider name | `tensvode`, `anthropic`, `openai`, `ollama`, `openrouter` |
| `--from-env <VAR>` / `--from-stdin` | Read provider credential safely without exposing it in process arguments | `--from-env ANTHROPIC_API_KEY` |
| `--model <ID>` | Default model identifier | `claude-sonnet-4-20250514` |
| `--native-tools` / `--no-native-tools` | Declare native tool calling for a custom or local model | `--native-tools` |
| `--memory <BACKEND>` | Memory backend (`sqlite`, `lucid`, `markdown`, `none`) | `sqlite` |
| `--decision-backend <KIND>` | Advisory decision engine backend (`builtin`, `compatible_http`) | `--decision-backend builtin --decision-enable` |
| `--channels-only` | Reconfigure channels only | (no value) |
| `--force` | Repair existing configuration while preserving explicit operator settings | (no value) |

### Config File

`prx init` writes the configuration to `~/.openprx/config.toml` (override with global `--config-dir <path>` or `OPENPRX_CONFIG_DIR`).

#### Example Generated Config

After running `prx init --provider anthropic --model claude-sonnet-4-20250514`, the generated config looks like this:

```toml
# PRX Configuration
# Generated by: prx init

# ── Provider ──────────────────────────────────────────────
default_provider = "anthropic"
default_model = "claude-sonnet-4-20250514"
default_temperature = 0.7
api_key = "sk-ant-api03-xxxxxxxxxxxx"

# ── Workspace ─────────────────────────────────────────────
workspace_dir = "~/.local/share/prx"

# ── Memory ────────────────────────────────────────────────
[memory]
backend = "markdown"
# path defaults to workspace_dir/memory

# ── Gateway ───────────────────────────────────────────────
[gateway]
host = "127.0.0.1"
port = 3120

# ── Channels ──────────────────────────────────────────────
[channels_config]
cli = true

# ── Security ──────────────────────────────────────────────
[security]
autonomy = "supervised"
```

You can edit this file at any time. PRX supports [hot-reload](/en/prx/config/#hot-reload) -- most changes take effect without restarting the daemon.

#### Config Sections

The config file supports the following top-level sections:

| Section | Purpose |
|---------|---------|
| `default_provider` | LLM provider to use by default |
| `default_model` | Model to use by default |
| `api_key` | Provider API credential |
| `[memory]` | Memory backend and storage settings |
| `[gateway]` | HTTP/WebSocket gateway configuration |
| `[channels_config]` | Messaging channel configurations |
| `[channels_config.telegram]` | Telegram bot settings |
| `[channels_config.discord]` | Discord bot settings |
| `[security]` | Autonomy level, sandbox, policies |
| `[router]` | LLM routing strategy |
| `[self_system]` | Self-evolution pipeline settings |
| `[observability]` | Metrics, tracing, logging |
| `[cron]` | Scheduled task configuration |
| `[plugins]` | WASM plugin paths and settings |

See the [Full Configuration Reference](/en/prx/config/reference) for every available option.

### Post-Onboard Verification

After onboarding, run the diagnostic command to verify everything is configured correctly:

```bash
prx doctor
```

The doctor checks:

- **Config file** -- Validates TOML syntax and required fields
- **Provider connectivity** -- Tests the API key by querying the provider
- **Model availability** -- Confirms the selected model is accessible
- **Memory backend** -- Verifies the storage backend is writable
- **System dependencies** -- Checks for optional tools (git, docker, etc.)
- **Network** -- Tests connectivity to configured services

Example output:

```
PRX Doctor

  Config file .............. OK  (~/.openprx/config.toml)
  Provider (anthropic) ..... OK  (authenticated)
  Model .................... OK  (claude-sonnet-4-20250514)
  Memory (markdown) ........ OK  (writable)
  Gateway port (3120) ...... OK  (available)
  Git ...................... OK  (2.43.0)
  Docker ................... WARN (not installed -- sandbox features limited)

All critical checks passed.
```

#### Doctor Subcommands

The doctor also has subcommands for targeted diagnostics:

```bash
# Probe model catalogs across all providers
prx doctor models

# Probe models for a specific provider
prx doctor models --provider anthropic
```

### Channel Repair Wizard

If you have already completed onboarding and want to add or fix channel configurations, use the `--channels-only` flag:

```bash
prx init --channels-only
```

This skips provider and model setup and goes directly to channel configuration.

### Re-running Onboard

You can run `prx init` again at any time. The wizard detects your existing configuration and offers to update it rather than overwriting from scratch. Your existing channel configurations, memory data, and custom settings are preserved.

### Next Steps

- [Quick Start](/en/prx/getting-started/quickstart) -- Start the daemon and chat
- [Channels](/en/prx/channels/) -- Connect messaging platforms
- [Configuration Reference](/en/prx/config/reference) -- Full list of all config options
