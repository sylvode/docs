---
title: Quick Start
description: Get PRX running in 5 minutes. Install, configure an LLM provider, start the daemon, and chat.
---
# Quick Start

This guide gets you from zero to a running PRX agent in under 5 minutes.

## Step 1: Install PRX

Install the latest release:

```bash
curl -fsSL https://sylvode.org/install.sh | bash
```

Verify the installation:

```bash
prx --version
```

::: tip
See the [Installation Guide](/en/prx/getting-started/installation) for alternative methods (Cargo, source build, Docker).
:::

## Step 2: Run the Onboarding Wizard

The onboarding wizard configures your LLM provider, API key, and initial settings interactively:

```bash
prx onboard
```

The wizard walks you through:

1. **Selecting a provider** -- Anthropic, OpenAI, Ollama, OpenRouter, and more
2. **Entering your API key** -- stored securely in the config file
3. **Choosing a default model** -- the wizard fetches available models from your provider
4. **Setting a memory backend** -- Markdown (default), SQLite, or PostgreSQL

After the wizard completes, your configuration is saved to `~/.config/prx/prx.toml`.

::: info Quick Setup
If you already know your provider and model, skip the interactive wizard:

```bash
prx onboard --provider anthropic --api-key sk-ant-... --model claude-sonnet-4-20250514
```

See [Onboarding Wizard](#onboarding) for all options.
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

PRX supports 19 messaging channels. To connect one, add its configuration to your `~/.config/prx/prx.toml` file.

For example, to connect a Telegram bot:

```toml
[channels.telegram]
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
Config:      /home/user/.config/prx/prx.toml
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

## Onboarding Wizard {#onboarding}

The `prx onboard` command creates your initial configuration file by walking you through provider selection, API key entry, model choice, and memory backend setup. It is the recommended way to configure PRX for the first time.

### What Onboard Does

When you run `prx onboard`, the wizard performs the following steps:

1. **Selects an LLM provider** -- Prompts you to choose from the 9 supported providers (Anthropic, OpenAI, Google Gemini, Ollama, OpenRouter, etc.)
2. **Stores your API key** -- Securely writes your provider credential into the config file
3. **Fetches available models** -- Queries the provider API to list models you have access to
4. **Sets a default model** -- Lets you pick the model to use by default
5. **Configures memory backend** -- Chooses between Markdown (file-based), SQLite, or PostgreSQL
6. **Writes the config file** -- Creates `~/.config/prx/prx.toml` with your settings

After onboarding, PRX is ready to run with `prx daemon` or `prx chat`.

### Interactive Mode

The default onboarding experience is the quick setup, which asks only essential questions. For a full interactive wizard that walks through every configuration section, use the `--interactive` flag:

```bash
prx onboard --interactive
```

The interactive wizard includes additional configuration for:

- Gateway host and port settings
- Channel pre-configuration (Telegram, Discord, etc.)
- Security and autonomy level
- Workspace directory
- Observability settings

### Quick Setup (Default)

The default `prx onboard` runs a streamlined quick setup:

```bash
prx onboard
```

This asks for your provider, API key, and model -- nothing more. All other settings use sensible defaults.

#### Quick Setup with Flags

Skip the interactive prompts entirely by passing flags:

```bash
prx onboard \
  --provider anthropic \
  --api-key sk-ant-api03-xxxxxxxxxxxx \
  --model claude-sonnet-4-20250514
```

Available flags:

| Flag | Description | Example |
|------|-------------|---------|
| `--provider` | LLM provider name | `anthropic`, `openai`, `ollama`, `openrouter` |
| `--api-key` | Provider API key or credential | `sk-ant-...`, `sk-...` |
| `--model` | Default model identifier | `claude-sonnet-4-20250514`, `gpt-4o` |
| `--memory` | Memory backend | `markdown`, `sqlite`, `postgres` |
| `--interactive` | Run the full interactive wizard | (no value) |
| `--channels-only` | Re-run only the channel repair wizard | (no value) |

#### Examples

**Anthropic Claude with defaults:**

```bash
prx onboard --provider anthropic --api-key "$ANTHROPIC_API_KEY"
```

**Local Ollama (no API key needed):**

```bash
prx onboard --provider ollama --model llama3.2
```

**OpenRouter with a specific model:**

```bash
prx onboard --provider openrouter --api-key "$OPENROUTER_API_KEY" --model anthropic/claude-sonnet-4-20250514
```

**OpenAI with SQLite memory:**

```bash
prx onboard --provider openai --api-key "$OPENAI_API_KEY" --model gpt-4o --memory sqlite
```

### Config File

The onboarding wizard writes the configuration to:

```
~/.config/prx/prx.toml
```

On Linux, this follows the XDG Base Directory specification. On macOS, it uses `~/Library/Application Support/prx/prx.toml` unless `XDG_CONFIG_HOME` is set.

#### Example Generated Config

After running `prx onboard --provider anthropic --model claude-sonnet-4-20250514`, the generated config looks like this:

```toml
# PRX Configuration
# Generated by: prx onboard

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
[channels]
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
| `[channels]` | Messaging channel configurations |
| `[channels.telegram]` | Telegram bot settings |
| `[channels.discord]` | Discord bot settings |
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

  Config file .............. OK  (~/.config/prx/prx.toml)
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
prx onboard --channels-only
```

This skips provider and model setup and goes directly to channel configuration.

### Re-running Onboard

You can run `prx onboard` again at any time. The wizard detects your existing configuration and offers to update it rather than overwriting from scratch. Your existing channel configurations, memory data, and custom settings are preserved.

### Next Steps

- [Quick Start](/en/prx/getting-started/quickstart) -- Start the daemon and chat
- [Channels](/en/prx/channels/) -- Connect messaging platforms
- [Configuration Reference](/en/prx/config/reference) -- Full list of all config options
