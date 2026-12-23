---
title: Configuration
description: Overview of PRX configuration system -- TOML-based config with hot-reload, split files, CLI tools, and schema export.
---
# Configuration

PRX uses a TOML-based configuration system with hot-reload support. All settings live in a single file (with optional split fragments), and most changes take effect immediately without restarting the daemon.

## Config File Location

The primary configuration file is:

```
~/.openprx/config.toml
```

PRX resolves the configuration directory in the following order (preserving `~/.openprx` and `OPENPRX_*` environment variables for backward compatibility):

1. Global `--config-dir <path>` flag
2. `OPENPRX_CONFIG_DIR` environment variable (if set)
3. `OPENPRX_WORKSPACE` environment variable (if set)
4. Active workspace marker (`~/.openprx/active_workspace.toml`)
5. `~/.openprx/` (default)

The workspace directory (where memory, sessions, and data are stored) defaults to `~/.openprx/workspace/`.

## TOML Format

PRX configuration uses [TOML](https://toml.io/) -- a minimal, human-readable format. Here is a minimal working configuration:

```toml
# Provider and model selection
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# API key (or use ANTHROPIC_API_KEY env var)
api_key = "sk-ant-..."

# Memory backend
[memory]
backend = "sqlite"
auto_save = true

# Gateway server
[gateway]
port = 16830
host = "127.0.0.1"
```

## Configuration Sections

The configuration is organized into these top-level sections:

| Section | Purpose |
|---------|---------|
| *(top-level)* | Default provider, model, temperature, API key |
| `[gateway]` | HTTP gateway: host, port, pairing, rate limits |
| `[channels_config]` | Messaging channels: Ramflux E2EE, Telegram, Discord, Slack, etc. |
| `[channels_config.ramflux]` | Local Ramflux E2EE agent-host bridge (`max_bot_hops`, `encrypt_at_rest`, A2UI limits) |
| `[channels_config.telegram]` | Telegram bot configuration |
| `[channels_config.discord]` | Discord bot configuration |
| `[tool_tiering]` | 1M-context deferred tool loading (`defer_unlisted`, `always_include`, `always_exclude`, `channel_exclude`) |
| `[decision_engine]` | Advisory decision engine (`enabled = false` by default; replaces retired `[causal_tree]`) |
| `[memory]` | Memory backend and embedding settings |
| `[router]` | Heuristic LLM router and Automix |
| `[security]` | Sandbox, resource limits, audit logging |
| `[autonomy]` | Autonomy levels and tool scope rules |
| `[observability]` | Metrics and tracing backend |
| `[mcp]` | Model Context Protocol server integration |
| `[browser]` | Browser automation tool settings |
| `[web_search]` | Web search and fetch tool settings |
| `[xin]` | Xin autonomous task engine |
| `[reliability]` | Retry and fallback provider chains |
| `[cost]` | Spending limits and model pricing |
| `[cron]` | Scheduled job definitions |
| `[self_system]` | Self-evolution engine controls |
| `[proxy]` | HTTP/HTTPS/SOCKS5 proxy settings |
| `[secrets]` | Encrypted credential store |
| `[auth]` | External credential import (Codex CLI, etc.) |
| `[storage]` | Persistent storage provider |
| `[tunnel]` | Public tunnel exposure |
| `[nodes]` | Remote node proxy configuration |

See [Configuration Reference](/en/prx/config/reference) for the full field-by-field documentation.

## Split Configuration Files

For complex deployments, PRX supports splitting configuration into fragment files under a `config.d/` directory next to `config.toml`:

```
~/.openprx/
  config.toml          # Main config (top-level + overrides)
  config.d/
    channels.toml      # [channels_config] section
    memory.toml        # [memory] and [storage] sections
    security.toml      # [security] and [autonomy] sections
    agents.toml        # [agents] and [sessions_spawn] sections
    identity.toml      # [identity] and [identity_bindings] sections
    network.toml       # [gateway], [tunnel], and [proxy] sections
    scheduler.toml     # [scheduler], [cron], and [heartbeat] sections
```

Fragment files are merged on top of `config.toml` (fragments take precedence). Files are loaded alphabetically.

## How to Edit

### Interactive Wizard

The onboarding wizard walks through provider selection, channel setup, and memory configuration:

```bash
prx init
```

### CLI Config Commands

View and modify configuration from the command line:

```bash
# Show current configuration
prx config show

# Edit a specific value
prx config set default_provider anthropic
prx config set default_model "anthropic/claude-sonnet-4-6"

# Trigger a manual reload
prx config reload
```

### Direct Editing

Open `~/.openprx/config.toml` in any text editor. Changes are detected automatically by the file watcher and applied within 1 second (see [Hot Reload](#hot-reload)).

### Schema Export

Export the full configuration schema as JSON Schema for editor autocompletion and validation:

```bash
prx config schema
```

This outputs a JSON Schema document that can be used with VS Code, IntelliJ, or any editor that supports TOML schema validation.

## Next Steps

- [Configuration Reference](/en/prx/config/reference) -- full field-by-field documentation
- [Hot Reload](#hot-reload) -- what changes live vs. requires restart
- [Environment Variables](#environment) -- env vars, API keys, and `.env` support
- [LLM Providers](/en/prx/providers/) -- provider-specific configuration

---

## Hot Reload {#hot-reload}

PRX supports hot-reloading most configuration changes. When you edit `config.toml` (or any fragment in `config.d/`), the changes are detected and applied within seconds -- no restart required.

### How It Works

PRX uses a three-layer mechanism for live configuration updates:

1. **File Watcher** -- A `notify` file system watcher monitors the configuration directory (both `config.toml` and the entire `config.d/` tree) for write events.

2. **Debounce** -- Events are debounced with a 1-second window to coalesce rapid successive writes (e.g., from editors that write-then-rename).

3. **Atomic Swap** -- On detecting a change, PRX:
   - Computes a SHA-256 fingerprint of the new configuration
   - Compares it against the last known fingerprint (skips if identical)
   - Parses the new TOML into a `Config` struct
   - On success: atomically publishes the new config via `ArcSwap` (lock-free)
   - On failure: retains the previous config and logs a warning

The `SharedConfig` type (`Arc<ArcSwap<Config>>`) ensures that all components reading the config get a consistent snapshot with zero contention. Readers call `.load_full()` to get an `Arc<Config>` snapshot that remains valid even if the config is swapped during use.

### What Is Hot-Reloadable

The following changes take effect immediately (within ~1 second):

| Category | Examples |
|----------|---------|
| **Provider settings** | `default_provider`, `default_model`, `default_temperature`, `api_key`, `api_url` |
| **Channel settings** | Telegram `allowed_users`, Discord `mention_only`, Slack `channel_id`, etc. |
| **Memory settings** | `backend`, `auto_save`, `embedding_provider`, retention periods |
| **Router settings** | `enabled`, weights (`alpha`/`beta`/`gamma`/`delta`/`epsilon`), Automix thresholds |
| **Security settings** | Sandbox backend, resource limits, audit configuration |
| **Autonomy settings** | Scope rules, autonomy levels |
| **MCP settings** | Server definitions, timeouts, tool allowlists |
| **Web search settings** | `enabled`, `provider`, `max_results` |
| **Browser settings** | `enabled`, `allowed_domains` |
| **Xin settings** | `enabled`, `interval_minutes`, task limits |
| **Cost settings** | `daily_limit_usd`, `monthly_limit_usd`, pricing |
| **Reliability settings** | `max_retries`, `fallback_providers` |
| **Observability settings** | `backend`, OTLP endpoint |
| **Proxy settings** | Proxy URLs, no-proxy lists, scope |

### What Requires a Restart

A small number of settings are bound at startup and cannot be changed at runtime:

| Setting | Reason |
|---------|--------|
| `[gateway] host` | TCP listener is bound once at startup |
| `[gateway] port` | TCP listener is bound once at startup |
| `[tunnel]` settings | Tunnel connections are established at startup |
| Channel bot tokens | Bot connections (Telegram long-poll, Discord gateway, Slack socket) are initialized once |

For these settings, you must restart the PRX daemon:

```bash
# If running as a systemd service
sudo systemctl restart prx

# If running in foreground
# Stop with Ctrl+C, then start again
prx
```

### CLI Reload Command

You can manually trigger a configuration reload without editing the file:

```bash
prx config reload
```

This is equivalent to the file watcher detecting a change. It re-reads and re-parses the configuration files and atomically swaps the live config. This is useful when:

- You have modified the file but the watcher missed the event (rare)
- You want to force a reload after updating environment variables
- You are scripting configuration changes

### Error Handling

If the new configuration file contains errors:

- **TOML syntax errors** -- The parser rejects the file. The previous config is retained. A warning is logged with the parse error details.
- **Invalid field values** -- Validation catches issues like `confidence_threshold > 1.0` or empty `premium_model_id` when Automix is enabled. The previous config is retained.
- **Missing file** -- If `config.toml` is deleted, the watcher logs an error but the in-memory config continues to work.

In all error cases, PRX continues operating with the last known good configuration. No data is lost and no service interruption occurs.

### Monitoring Reloads

The `HotReloadManager` maintains a monotonic `reload_version` counter that increments on each successful reload. You can check the current version via the gateway status endpoint:

```bash
curl http://localhost:16830/api/status
```

The response includes the current reload count, helping you verify that your changes have been applied.

### Split File Reloads

When using split configuration files (`config.d/*.toml`), the watcher monitors the entire `config.d/` directory recursively. A change to any `.toml` fragment triggers a full re-merge and reload of all configuration. This means:

- Editing `config.d/channels.toml` reloads the entire config (not just channels)
- Adding or removing a fragment file triggers a reload
- The merge order is alphabetical by filename, with fragments taking precedence over `config.toml`

---

## Environment Variables {#environment}

PRX reads environment variables for API keys, configuration paths, and runtime overrides. Environment variables take precedence over values in `config.toml` for security-sensitive fields like API keys.

### Configuration Paths

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENPRX_CONFIG_DIR` | `~/.openprx` | Override the configuration directory. PRX looks for `config.toml` and `config.d/` inside this directory |
| `OPENPRX_WORKSPACE` | `~/.openprx/workspace` | Override the workspace directory (memory, sessions, data) |

When `OPENPRX_CONFIG_DIR` is set, it takes precedence over `OPENPRX_WORKSPACE` and the active workspace marker.

Resolution order for the config directory:

1. `OPENPRX_CONFIG_DIR` (highest priority)
2. `OPENPRX_WORKSPACE`
3. Active workspace marker (`~/.openprx/active_workspace.toml`)
4. `~/.openprx/` (default)

### Provider API Keys

Each provider has a dedicated environment variable. PRX checks these before falling back to the `api_key` field in `config.toml`.

#### Primary Providers

| Variable | Provider |
|----------|----------|
| `ANTHROPIC_API_KEY` | Anthropic (Claude) |
| `OPENAI_API_KEY` | OpenAI |
| `GEMINI_API_KEY` | Google Gemini |
| `GOOGLE_API_KEY` | Google Gemini (alternative) |
| `OPENROUTER_API_KEY` | OpenRouter |
| `OLLAMA_API_KEY` | Ollama (usually not needed) |
| `GLM_API_KEY` | Zhipu GLM |
| `ZAI_API_KEY` | Z.AI |
| `MINIMAX_API_KEY` | Minimax |
| `MOONSHOT_API_KEY` | Moonshot |
| `DASHSCOPE_API_KEY` | Alibaba Qwen (DashScope) |

#### OAuth Tokens

Some providers support OAuth authentication in addition to (or instead of) API keys:

| Variable | Provider | Description |
|----------|----------|-------------|
| `ANTHROPIC_OAUTH_TOKEN` | Anthropic | Claude Code OAuth token |
| `CLAUDE_CODE_ACCESS_TOKEN` | Anthropic | Claude Code access token (alternative) |
| `CLAUDE_CODE_REFRESH_TOKEN` | Anthropic | Claude Code refresh token for auto-renewal |
| `MINIMAX_OAUTH_TOKEN` | Minimax | Minimax OAuth access token |
| `MINIMAX_OAUTH_REFRESH_TOKEN` | Minimax | Minimax OAuth refresh token |
| `MINIMAX_OAUTH_CLIENT_ID` | Minimax | OAuth client ID override |
| `MINIMAX_OAUTH_REGION` | Minimax | OAuth region (`global` or `cn`) |
| `QWEN_OAUTH_TOKEN` | Qwen | Qwen OAuth access token |
| `QWEN_OAUTH_REFRESH_TOKEN` | Qwen | Qwen OAuth refresh token |
| `QWEN_OAUTH_CLIENT_ID` | Qwen | Qwen OAuth client ID override |
| `QWEN_OAUTH_RESOURCE_URL` | Qwen | Qwen OAuth resource URL override |

#### Compatible / Third-Party Providers

| Variable | Provider |
|----------|----------|
| `GROQ_API_KEY` | Groq |
| `MISTRAL_API_KEY` | Mistral |
| `DEEPSEEK_API_KEY` | DeepSeek |
| `XAI_API_KEY` | xAI (Grok) |
| `TOGETHER_API_KEY` | Together AI |
| `FIREWORKS_API_KEY` | Fireworks AI |
| `PERPLEXITY_API_KEY` | Perplexity |
| `COHERE_API_KEY` | Cohere |
| `NVIDIA_API_KEY` | NVIDIA NIM |
| `VENICE_API_KEY` | Venice |
| `LLAMACPP_API_KEY` | llama.cpp server |
| `KIMI_CODE_API_KEY` | Kimi Code (Moonshot) |
| `QIANFAN_API_KEY` | Baidu Qianfan |
| `CLOUDFLARE_API_KEY` | Cloudflare AI |
| `VERCEL_API_KEY` | Vercel AI |

#### Fallback

| Variable | Description |
|----------|-------------|
| `API_KEY` | Generic fallback used when no provider-specific variable is set |

### Tool and Channel Variables

| Variable | Description |
|----------|-------------|
| `BRAVE_API_KEY` | Brave Search API key (for `[web_search]` with `provider = "brave"`) |
| `GITHUB_TOKEN` | GitHub personal access token (used by skills and integrations) |
| `GOOGLE_APPLICATION_CREDENTIALS` | Google Cloud ADC file path (Gemini via service account) |

### Runtime Variables

| Variable | Description |
|----------|-------------|
| `PRX_VERSION` | Override the reported version string |
| `PRX_AUTOSTART_CHANNELS` | Set to `"1"` to auto-start channel listeners on boot |
| `PRX_EVOLUTION_CONFIG` | Override evolution configuration path |
| `PRX_EVOLUTION_DEBUG_RAW` | Enable raw evolution debug logging |

### Variable Substitution in Config

PRX does **not** natively expand `${VAR_NAME}` syntax inside `config.toml`. However, you can achieve environment variable substitution through these approaches:

#### 1. Use Environment Variables Directly

For API keys, PRX automatically checks the corresponding environment variable. You do not need to reference them in the config file:

```toml
# No api_key needed -- PRX checks ANTHROPIC_API_KEY automatically
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
```

#### 2. Use a Shell Wrapper

Generate `config.toml` from a template using `envsubst` or similar:

```bash
envsubst < config.toml.template > ~/.openprx/config.toml
```

#### 3. Use Split Config with Secrets

Keep secrets in a separate file that is generated from environment variables at deploy time:

```bash
# Generate secrets fragment
cat > ~/.openprx/config.d/secrets.toml << EOF
api_key = "$ANTHROPIC_API_KEY"

[channels_config.telegram]
bot_token = "$TELEGRAM_BOT_TOKEN"
EOF
```

### `.env` File Support

PRX does not load `.env` files automatically. If you need `.env` file support, use one of these approaches:

#### With systemd

Add `EnvironmentFile` to your service unit:

```ini
[Service]
EnvironmentFile=/opt/prx/.env
ExecStart=/usr/local/bin/prx
```

#### With a shell wrapper

Source the `.env` file before starting PRX:

```bash
#!/bin/bash
set -a
source /opt/prx/.env
set +a
exec prx
```

#### With direnv

If you use [direnv](https://direnv.net/), place a `.envrc` file in your working directory:

```bash
# .envrc
export ANTHROPIC_API_KEY="sk-ant-..."
export TELEGRAM_BOT_TOKEN="123456:ABC-DEF..."
```

### Security Recommendations

- **Never commit API keys** to version control. Use environment variables or encrypted secrets.
- PRX's `[secrets]` subsystem encrypts sensitive fields in `config.toml` with ChaCha20-Poly1305. Enable it with `[secrets] encrypt = true` (enabled by default).
- The `.dockerignore` shipped with PRX excludes `.env` and `.env.*` files from container builds.
- Audit logs redact API keys and tokens automatically.
- When using `OPENPRX_CONFIG_DIR` to point to a shared directory, ensure proper file permissions (`chmod 600 config.toml`).
