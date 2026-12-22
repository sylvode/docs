# 配置参考

Sylvode Webhook 使用单一 TOML 配置文件。默认读取当前工作目录下的 `config.toml`；如需使用其他路径，将其作为唯一的命令行参数传入。配置文件只在启动时读取一次，修改后需重启服务。

## 完整配置模板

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

## 各节详解

### `[server]`

| 字段 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `listen` | String | 是 | -- | TCP 绑定地址，格式为 `host:port` |

### `[security]`

即使两个字段都保持默认值，该节本身也必须存在。

| 字段 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `webhook_secrets` | 字符串数组 | 否 | `[]` | 用于入站验证的有效 HMAC-SHA256 密钥。服务会依次尝试每个密钥直到匹配，因此在密钥轮换期间可以同时配置多个。 |
| `allow_unsigned` | Boolean | 否 | `false` | 为 `true` 时完全不读取签名请求头，所有请求一律接受。**仅限开发环境。** |

**签名验证。** 签名是对原始请求体计算的 HMAC-SHA256，以 `sha256=<hex>` 格式发送（`sha256=` 前缀可省略）。以下任一请求头均可携带签名：

| 请求头 | 状态 |
|--------|------|
| `X-Sylvode-Signature` | 标准名称 |
| `X-Webhook-Signature` | 标准名称；Sylvode API 发送的就是这个请求头 |
| `X-OpenPR-Signature` | 旧名称；仍被接受，但会在 stderr 输出弃用提示，v2.0 之前不会移除 |

这些请求头之间没有优先级之分：所有出现的签名请求头都会被读取，去掉 `sha256=` 前缀后，它们的值必须完全一致。如果值不一致（或同一请求头重复出现且值不同），或者某个值不是可见 ASCII 字符，即使其中某个值是有效的，请求也会以 `401` 被拒绝。没有任何签名请求头的请求同样以 `401` 被拒绝，除非设置了 `allow_unsigned = true`。

### `[features]`

所有特性标志默认为 `false`，因此风险较高的路径必须显式启用。

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `tunnel_enabled` | Boolean | `false` | 启用 WSS 隧道子系统（还需要 `[tunnel] enabled = true`） |
| `cli_enabled` | Boolean | `false` | 启用 `cli` 代理类型；否则会返回 `cli disabled by feature flag or safe mode` |
| `callback_enabled` | Boolean | `false` | 启用 `cli` 代理的开始回调和结果回调 |

其他代理类型（`openclaw`、`sylvode`、`webhook`、`custom`）不受任何标志控制。

### `[runtime]`

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `cli_max_concurrency` | Integer | `1` | 隧道同时运行的 `cli` 任务数上限（实际至少为 1）。通过 `POST /webhook` 到达的任务不受此限制。 |
| `http_timeout_secs` | Integer | `15` | 出站 HTTP 请求的超时时间（Webhook 转发、Signal API、回调）。`openclaw`、`sylvode` 和 `custom` 代理的子进程超时取该值与 60 秒中的较大者。 |
| `tunnel_reconnect_backoff_max_secs` | Integer | `60` | 隧道重连退避的上限（不会低于 `reconnect_secs`） |

### `[tunnel]`

详细文档请参阅 [WSS 隧道](../tunnel/index.md)。

### `[[agents]]`

详细文档请参阅[代理类型](../agents/index.md)和[执行器详解](../agents/executors.md)。

## 环境变量

| 变量 | 说明 |
|------|------|
| `SYLVODE_WEBHOOK_SAFE_MODE` | 设为 `1`、`true`、`yes` 或 `on`（不区分大小写）时，无论配置如何，都会强制关闭隧道、CLI 和回调路径。其他任何值都不会开启安全模式。 |
| `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` 的旧名称；仍会被读取，并在 stderr 输出弃用提示。如果两者都已设置且含义不一致，服务将拒绝启动。 |
| `RUST_LOG` | 日志过滤器。本服务的 target 为 `sylvode_webhook`，默认值为 `sylvode_webhook=info`。示例：`sylvode_webhook=debug`、`sylvode_webhook=trace`。针对旧 target `openpr_webhook` 的指令会被改写为 `sylvode_webhook`，并输出弃用提示。 |

日志输出到 stdout；弃用提示输出到 stderr，每条在每个进程中最多出现一次。

### 代理级环境变量

CLI 代理可以通过 `[agents.cli.env_vars]` 向执行器子进程传递额外的环境变量，例如代理服务器：

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```

Sylvode MCP server 不读取环境变量；它的 API URL、bot token 和工作区都来自其自身的配置文件。参见 [MCP 配置](../agents/executors.md#mcp-closed-loop-automation)。注意：非空的 `env_vars` 表也会在提示词中启用默认的 MCP 指令。

## 安全模式

设置 `SYLVODE_WEBHOOK_SAFE_MODE=1` 后将禁用：

- CLI 代理执行（`cli_enabled` 视为 `false`）
- 回调发送（`callback_enabled` 视为 `false`）
- WSS 隧道（`tunnel_enabled` 视为 `false`）

其他代理类型（`openclaw`、`sylvode`、`webhook`、`custom`）继续正常工作。这样无需修改配置文件，就能把服务锁定为仅 Webhook 的行为。

```bash
SYLVODE_WEBHOOK_SAFE_MODE=1 ./sylvode-webhook config.toml
```

如果两个变量都已设置且含义不同，启动会失败并输出：

```
ERROR sylvode_webhook::app: SYLVODE_WEBHOOK_SAFE_MODE="1" and the legacy OPENPR_WEBHOOK_SAFE_MODE="0" disagree; set only SYLVODE_WEBHOOK_SAFE_MODE
```

## 最小配置

最小有效配置：

```toml
[server]
listen = "127.0.0.1:9090"

[security]
allow_unsigned = true
```

这会启动一个没有代理、也不做签名验证的服务，因此每个 bot 任务都会得到 `no_agent` 响应。仅适用于开发环境。

## 生产环境清单

- [ ] 在 `webhook_secrets` 中至少设置一个条目
- [ ] 保持 `allow_unsigned = false`
- [ ] 至少配置一个代理，并显式设置 `message_template` / `prompt_template`
- [ ] 如使用 CLI 代理：设置 `cli_enabled = true` 并检查执行器白名单
- [ ] 如使用隧道：使用 `wss://`（而非 `ws://`）并设置 `hmac_secret`
- [ ] 保持 `RUST_LOG=sylvode_webhook=info`（`debug`/`trace` 输出较为冗长）
- [ ] 可以考虑先以 `SYLVODE_WEBHOOK_SAFE_MODE=1` 启动，优先验证非 CLI 路径
