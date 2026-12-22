# Configuration Reference

Sylvode Webhook uses a single TOML configuration file. By default it reads `config.toml` in the current working directory; pass another path as the only command-line argument. The file is read once at startup, so restart the service after changing it.

## Full Schema

```toml
# ─── Server ───────────────────────────────────────────────
[server]
listen = "0.0.0.0:9090"               # Required. Bind address and port

# ─── Security (section required) ──────────────────────────
[security]
webhook_secrets = ["secret1", "secret2"]  # HMAC-SHA256 secrets, tried in order (default: [])
allow_unsigned = false                     # Skip signature verification (default: false)

# ─── Feature Flags ────────────────────────────────────────
[features]
tunnel_enabled = false                 # Enable the WSS tunnel subsystem (default: false)
cli_enabled = false                    # Enable the cli agent type (default: false)
callback_enabled = false               # Enable cli callbacks (default: false)

# ─── Runtime Tuning ───────────────────────────────────────
[runtime]
cli_max_concurrency = 1                # Max concurrent cli tasks from the tunnel (default: 1)
http_timeout_secs = 15                 # Outbound HTTP timeout (default: 15)
tunnel_reconnect_backoff_max_secs = 60 # Max tunnel reconnect backoff (default: 60)

# ─── WSS Tunnel (optional) ────────────────────────────────
[tunnel]
enabled = false                        # Enable this tunnel instance (default: false)
url = "wss://control.example.com/ws"   # ws:// or wss:// URL
agent_id = "my-agent"                  # Required when enabled; no default
auth_token = "bearer-token"            # Required when enabled; sent as Authorization: Bearer
reconnect_secs = 3                     # Base reconnect interval (default: 3, at least 1 is used)
heartbeat_secs = 20                    # Heartbeat interval (default: 20, at least 3 is used)
hmac_secret = "envelope-signing-key"   # Optional envelope HMAC secret
require_inbound_sig = false            # Reject inbound envelopes without sig (default: false)

# ─── Agents ───────────────────────────────────────────────

# --- OpenClaw Agent ---
[[agents]]
id = "notify-signal"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "signal"
target = "+1234567890"

# --- Sylvode Agent (HTTP API mode) ---
[[agents]]
id = "sylvode-signal"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"
account = "+1234567890"
target = "+0987654321"

# --- Sylvode Agent (CLI mode) ---
[[agents]]
id = "sylvode-cli"
name = "Sylvode CLI"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
command = "/usr/local/bin/sylvode-send"  # A single executable, see the Executor Reference
channel = "signal"
target = "+0987654321"

# --- Webhook Agent ---
[[agents]]
id = "forward-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-hmac-secret"        # Optional: sign outbound requests

# Optional route constraints for this agent; empty or omitted lists mean "no constraint"
[agents.route]
bot_agent_types = ["webhook"]
events = ["issue.assigned", "comment.created"]

# --- Custom Agent ---
[[agents]]
id = "custom-script"
name = "Custom Script"
agent_type = "custom"
message_template = "{event}|{key}|{title}"

[agents.custom]
command = "/usr/local/bin/handle-event.sh"
args = ["--format", "text"]            # The rendered message is appended as the last argument

# --- CLI Agent ---
[[agents]]
id = "ai-coder"
name = "AI Coder"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 900
max_output_chars = 12000
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
update_state_on_start = "in_progress"
update_state_on_success = "done"
update_state_on_fail = "todo"
callback = "mcp"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"
skip_callback_state = false               # Set true when the AI manages state via MCP
# mcp_instructions = "..."               # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# [agents.cli.env_vars]                   # Extra environment variables for the executor
# HTTPS_PROXY = "http://proxy.internal:3128"
```

## Section Reference

### `[server]`

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `listen` | String | Yes | -- | TCP bind address in `host:port` format |

### `[security]`

The section itself is required, even if both fields keep their defaults.

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `webhook_secrets` | Array of strings | No | `[]` | Valid HMAC-SHA256 secrets for inbound verification. Each is tried in order until one matches, so several can be configured during key rotation. |
| `allow_unsigned` | Boolean | No | `false` | When `true`, signature headers are not read at all and every request is accepted. **Development only.** |

**Signature verification.** The signature is an HMAC-SHA256 of the raw request body, sent as `sha256=<hex>` (the `sha256=` prefix is optional). It is accepted in any of these headers:

| Header | Status |
|--------|--------|
| `X-Sylvode-Signature` | Canonical |
| `X-Webhook-Signature` | Canonical; the header the Sylvode API sends |
| `X-OpenPR-Signature` | Legacy; accepted with a deprecation notice on stderr, not removed before v2.0 |

There is no precedence between them: every signature header present is read, and all values must be identical once the `sha256=` prefix is removed. If they differ (or one header is repeated with different values), or a value is not visible ASCII, the request is refused with `401` even when one of the values is valid. A request with no signature header is refused with `401` unless `allow_unsigned = true`.

### `[features]`

All feature flags default to `false`, so the riskier paths must be opted into explicitly.

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `tunnel_enabled` | Boolean | `false` | Enable the WSS tunnel subsystem (also needs `[tunnel] enabled = true`) |
| `cli_enabled` | Boolean | `false` | Enable the `cli` agent type; otherwise it returns `cli disabled by feature flag or safe mode` |
| `callback_enabled` | Boolean | `false` | Enable the start and result callbacks of `cli` agents |

The other agent types (`openclaw`, `sylvode`, `webhook`, `custom`) are not gated by any flag.

### `[runtime]`

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `cli_max_concurrency` | Integer | `1` | Maximum number of `cli` tasks the tunnel runs at once (at least 1 is used). Tasks arriving through `POST /webhook` are not limited by it. |
| `http_timeout_secs` | Integer | `15` | Timeout for outbound HTTP requests (webhook forwarding, the Signal API, callbacks). Subprocesses of `openclaw`, `sylvode` and `custom` agents time out after this value or 60 seconds, whichever is larger. |
| `tunnel_reconnect_backoff_max_secs` | Integer | `60` | Upper limit of the tunnel reconnect backoff (never below `reconnect_secs`) |

### `[tunnel]`

See [WSS Tunnel](../tunnel/index.md) for detailed documentation.

### `[[agents]]`

See [Agent Types](../agents/index.md) and [Executor Reference](../agents/executors.md) for detailed documentation.

## Environment Variables

| Variable | Description |
|----------|-------------|
| `SYLVODE_WEBHOOK_SAFE_MODE` | `1`, `true`, `yes` or `on` (any case) forces the tunnel, CLI and callback paths off regardless of the config. Any other value leaves safe mode off. |
| `OPENPR_WEBHOOK_SAFE_MODE` | Legacy name of `SYLVODE_WEBHOOK_SAFE_MODE`; still read, with a deprecation notice on stderr. If both are set and disagree, the service refuses to start. |
| `RUST_LOG` | Log filter. This service's target is `sylvode_webhook`; the default is `sylvode_webhook=info`. Examples: `sylvode_webhook=debug`, `sylvode_webhook=trace`. Directives for the legacy target `openpr_webhook` are rewritten to `sylvode_webhook` with a deprecation notice. |

Logs go to stdout; deprecation notices go to stderr, at most once per process each.

### Per-Agent Environment Variables

CLI agents can pass extra environment variables to their executor subprocess through `[agents.cli.env_vars]`, for example a proxy:

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```

The Sylvode MCP server does not read environment variables; its API URL, bot token and workspace come from its own configuration file. See [MCP setup](../agents/executors.md#mcp-closed-loop-automation). Note that a non-empty `env_vars` table also turns on the default MCP instructions in the prompt.

## Safe Mode

Setting `SYLVODE_WEBHOOK_SAFE_MODE=1` disables:

- CLI agent execution (`cli_enabled` treated as `false`)
- Callback sending (`callback_enabled` treated as `false`)
- WSS tunnel (`tunnel_enabled` treated as `false`)

The other agent types (`openclaw`, `sylvode`, `webhook`, `custom`) keep working. This locks the service down to webhook-only behavior without editing the config file.

```bash
SYLVODE_WEBHOOK_SAFE_MODE=1 ./sylvode-webhook config.toml
```

If both variables are set with different meanings, startup fails with:

```
ERROR sylvode_webhook::app: SYLVODE_WEBHOOK_SAFE_MODE="1" and the legacy OPENPR_WEBHOOK_SAFE_MODE="0" disagree; set only SYLVODE_WEBHOOK_SAFE_MODE
```

## Minimal Configuration

The smallest valid configuration:

```toml
[server]
listen = "127.0.0.1:9090"

[security]
allow_unsigned = true
```

This starts the service with no agents and no signature verification, so every bot task is answered with `no_agent`. Useful only for development.

## Production Checklist

- [ ] Set at least one entry in `webhook_secrets`
- [ ] Keep `allow_unsigned = false`
- [ ] Configure at least one agent, and set `message_template` / `prompt_template` explicitly
- [ ] If using CLI agents: set `cli_enabled = true` and review the executor whitelist
- [ ] If using the tunnel: use `wss://` (not `ws://`) and set `hmac_secret`
- [ ] Keep `RUST_LOG=sylvode_webhook=info` (`debug`/`trace` are verbose)
- [ ] Consider starting with `SYLVODE_WEBHOOK_SAFE_MODE=1` to verify the non-CLI paths first
