# 执行器参考

本页详细介绍全部 5 种执行器类型，包括配置字段、运行行为和示例。

所有执行器都不经过 shell：每条命令都直接带参数启动，因此 `command` 必须指向单个可执行文件（一个路径，或能在服务的 `PATH` 中找到的名称），不能附带额外参数或 shell 语法。

## openclaw

通过 OpenClaw CLI 向即时通讯平台（例如 Signal 或 Telegram）发送通知。

**工作原理：** 运行 `{command} --channel {channel} --target {target} --message {message}`，其中 `{message}` 是渲染后的 [`message_template`](index.md#message-templates)。子进程的超时时间取 `runtime.http_timeout_secs` 与 60 秒中的较大者。

**配置示例：**

```toml
[[agents]]
id = "my-openclaw"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {key}: {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"   # The OpenClaw executable
channel = "signal"                     # Passed as --channel
target = "+1234567890"                 # Passed as --target
```

**字段说明：**

| 字段 | 必填 | 说明 |
|------|------|------|
| `command` | 是 | OpenClaw 可执行文件 |
| `channel` | 是 | `--channel` 的值，原样传递 |
| `target` | 是 | `--target` 的值（手机号、群组 ID 等） |

**结果：** 退出码为 0 时返回 `ok: <stdout>`；退出码非 0 时返回 `error: <stderr>`；进程无法启动或超时时返回 `exec_error: <reason>`。

---

## sylvode

通过 Sylvode 消息基础设施发送消息。支持两种模式：HTTP API（Signal 守护进程）和 CLI 命令。设置了 `signal_api` 时使用该模式，`command` 会被忽略。

**模式一：Signal API**

向 Signal 守护进程的 HTTP API 发送 JSON POST 请求：

```toml
[[agents]]
id = "my-sylvode"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"  # Signal daemon HTTP API base URL
account = "+1234567890"                 # Sender account, part of the URL path
target = "+0987654321"                  # Recipient phone number or UUID
```

发送到 Signal API 的 HTTP 请求（超时为 `runtime.http_timeout_secs`）：

```
POST {signal_api}/api/v1/send/{account}
Content-Type: application/json

{
  "recipients": ["{target}"],
  "message": "..."
}
```

`signal_api` 末尾的 `/` 会被去掉；缺少 `account` 时，URL 中对应的路径段为空。

**模式二：CLI 命令**

未设置 `signal_api` 时使用。运行 `{command} --channel {channel} --target {target} --message {message}`，超时规则与 `openclaw` 相同：

```toml
[agents.sylvode]
command = "/usr/local/bin/sylvode-send"
channel = "signal"
target = "+0987654321"
```

**字段说明：**

| 字段 | 必填 | 说明 |
|------|------|------|
| `signal_api` | 否 | Signal 守护进程 HTTP API 基础 URL |
| `account` | 否 | 发送者账户（配合 `signal_api` 使用） |
| `target` | 是 | 接收者手机号或 UUID |
| `channel` | 否 | CLI 模式下 `--channel` 的值（默认：`signal`） |
| `command` | 否 | 未设置 `signal_api` 时使用的可执行文件 |

如果 `signal_api` 和 `command` 都未设置，分发结果为 `sylvode config needs either signal_api or command`。

**结果：** 成功时返回 `ok`；API 返回非 2xx 响应时返回 `error: <status> <body>`，请求失败或退出码非 0 时返回 `error: <reason>`；命令无法启动或超时时返回 `exec_error: <reason>`。

---

## webhook

将 Webhook 负载转发到 HTTP 端点。适合串联到另一个 Webhook 接收端或自定义 API。

**工作原理：** 以解析后的负载作为请求体，向配置的 URL 发送 JSON `POST` 请求（超时为 `runtime.http_timeout_secs`）。请求体经过重新序列化，因此 JSON 内容与收到的投递相同，但字节不一定相同（对象键按字母顺序输出）。不使用 `message_template`。请求不会重试。

```toml
[[agents]]
id = "hook-forward"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-signing-secret"  # Optional: sign outbound requests
```

**字段说明：**

| 字段 | 必填 | 说明 |
|------|------|------|
| `url` | 是 | 目标 URL |
| `secret` | 否 | 出站签名使用的 HMAC-SHA256 密钥 |

设置 `secret` 后，请求会携带 `X-Webhook-Signature: sha256=<hex>`，即对实际发送的请求体计算的 HMAC-SHA256，接收端可据此进行验证。

**结果：** 返回 `webhook: <status>` 及目标的 HTTP 状态，例如 `webhook: 200 OK`（任何状态，包括 `4xx` 和 `5xx`，都以这种方式报告）；请求无法发出时返回 `webhook_error: <reason>`。

---

## custom

运行一条命令，渲染后的消息作为其最后一个参数。适用于自定义集成、日志记录或触发外部脚本。

**工作原理：** 运行 `{command} {args...} {message}`，其中 `{message}` 是渲染后的 [`message_template`](index.md#message-templates)，作为单个参数传入，不做任何 shell 引用或转义。`args` 中的条目按字面传递，其中的占位符不会被替换。超时规则与 `openclaw` 相同。

```toml
[[agents]]
id = "custom-logger"
name = "Log to File"
agent_type = "custom"
message_template = "{event} | {key} | {title}"

[agents.custom]
command = "/usr/local/bin/log-event.sh"
args = ["--format", "text"]  # Optional arguments placed before the message
```

**字段说明：**

| 字段 | 必填 | 说明 |
|------|------|------|
| `command` | 是 | 要运行的可执行文件 |
| `args` | 否 | 放在消息之前的参数 |

**结果：** 无论退出码如何，都返回命令的 stdout；无法启动或超时时返回 `custom_error: <reason>`。

**安全提示：** 该命令以服务的权限运行，并以参数形式接收取自负载的文本。请确保可执行文件可信，且能安全处理这些输入。

---

## cli {#cli}

运行 AI 编码代理来处理工单。这是功能最强的执行器类型，专为自动化代码修改和工单解决而设计。

**前提条件：** `features.cli_enabled = true`。开启 `SYLVODE_WEBHOOK_SAFE_MODE` 时会被阻止，此时结果为 `cli disabled by feature flag or safe mode`。

**支持的执行器（白名单）：**

| 执行器 | 二进制文件 | 命令 |
|--------|-----------|------|
| `codex` | `codex` | `codex exec --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check <prompt>` |
| `claude-code` | `claude` | `claude -p <prompt> --permission-mode bypassPermissions [--mcp-config <mcp_config_path>]` |
| `opencode` | `opencode` | `opencode run <prompt>` |

其他任何执行器都会被拒绝，返回 `executor not allowed: <name>`。提示词作为单个参数传入。进程在 `workdir`（或服务的工作目录）中运行，stdin 关闭，环境中会加入 `env_vars`，并移除 `CLAUDECODE` / `CLAUDE_CODE_ENTRYPOINT`。这些命令会跳过代理自身的审批提示和沙箱，因此请用一个允许修改 `workdir` 的账户运行本服务。

**执行方式：** 对于发往 `POST /webhook` 的投递，代理在后台启动，HTTP 响应立即返回，结果形如：

```
cli agent spawned in background run_id=run-1791211547677 issue_id=42 executor=codex
```

运行结束状态为 `success`（退出码 0）、`failed`（退出码非 0，或进程无法启动）或 `timeout`（超过 `timeout_secs` 仍在运行，进程被终止）。结果会以 `CLI agent completed` 或 `CLI agent failed` 记入日志，并在启用时通过回调上报。`runtime.cli_max_concurrency` 只限制经由[隧道](../tunnel/index.md)到达的任务。

**配置示例：**

```toml
[features]
cli_enabled = true
callback_enabled = true  # Required for callbacks and state transitions

[[agents]]
id = "my-coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"               # One of: codex, claude-code, opencode
workdir = "/opt/projects/backend"      # Working directory for the CLI tool
timeout_secs = 900                     # Timeout in seconds (default: 900)
max_output_chars = 12000               # Characters kept from the end of stdout/stderr (default: 12000)
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"

# State transitions (requires callback_enabled and callback_url)
update_state_on_start = "in_progress"  # Set issue state when the task starts
update_state_on_success = "done"       # Set issue state on success (see the lifecycle below)
update_state_on_fail = "todo"          # Set issue state on failure or timeout

# Callback configuration
callback = "mcp"                       # Callback mode: "mcp" (default) or "api"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"             # Sent as Authorization: Bearer <token>

# MCP closed loop
skip_callback_state = false            # true: callbacks never set the issue state
# mcp_instructions = "..."            # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# Extra environment variables for the executor subprocess
# [agents.cli.env_vars]
# HTTPS_PROXY = "http://proxy.internal:3128"
```

**字段说明：**

| 字段 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `executor` | 是 | -- | `codex`、`claude-code` 或 `opencode` |
| `workdir` | 否 | 服务的工作目录 | 进程的工作目录 |
| `timeout_secs` | 否 | `900` | 进程超时时间（秒） |
| `max_output_chars` | 否 | `12000` | 分别从 stdout 和 stderr 末尾保留的字符数 |
| `prompt_template` | 否 | 见下文 | 传给 CLI 工具的提示词 |
| `update_state_on_start` | 否 | -- | 随开始回调发送的工单状态 |
| `update_state_on_success` | 否 | -- | 随成功回调发送的工单状态 |
| `update_state_on_fail` | 否 | -- | 随失败或超时回调发送的工单状态 |
| `callback` | 否 | `mcp` | 回调模式（`mcp` 或 `api`） |
| `callback_url` | 否 | -- | 回调 URL；未设置时不发送回调 |
| `callback_token` | 否 | -- | 回调使用的 Bearer Token |
| `skip_callback_state` | 否 | `false` | 回调从不携带状态（由 AI 通过 MCP 管理状态） |
| `mcp_instructions` | 否 | 内置 | 追加到提示词的 MCP 指令 |
| `mcp_config_path` | 否 | -- | 通过 `--mcp-config` 传给 `claude-code` 的 MCP 配置文件 |
| `env_vars` | 否 | `{}` | 执行器子进程的额外环境变量 |

**提示词模板占位符：**

| 占位符 | 来源 | 缺失时 |
|--------|------|--------|
| `{issue_id}` | `data.issue.id`，然后依次是 `payload.issue_id`、`issue_id`，或当 `reference_type` 为 `work_item` 时取 `reference_id` | `unknown` |
| `{title}` | `data.issue.title`，然后依次是 `payload.issue_title`、`issue_title`、`title` | `untitled` |
| `{reason}` | `bot_context.trigger_reason`，然后依次是 `trigger_kind`、`payload.trigger`、`task_type` | `unknown` |
| `{event}` | `event`，然后是[消息模板](index.md#message-templates)中列出的其他事件来源 | `unknown` |
| `{project_id}` | `project_id` 的各个来源，然后是 `project.id` | `<project_id>` |
| `{form_id}`、`{form_key}`、`{record_id}` | 负载中的表单字段 | `<form_id>`、`<form_key>`、`<record_id>` |

其他消息占位符（如 `{key}` 或 `{actor}`）在提示词中不会被替换。**务必设置 `prompt_template`：** 省略时，当前版本内置的默认值是字面文本 `Fix issue ISSUE_ID: TITLE` / `Context: REASON`，其中的标记不会被替换。

**回调：**

只有在 `features.callback_enabled = true` 且设置了 `callback_url` 时才会发送回调，否则静默跳过。回调失败会记入日志（`start callback failed: ...` 或 `final callback failed: ...`），不影响本次运行。请求使用 `runtime.http_timeout_secs` 作为超时。

当 `callback = "mcp"` 时，每次回调是一个或多个 JSON-RPC 2.0 `tools/call` 请求，以 `Authorization: Bearer <callback_token>` 发送到 `callback_url`：

- **开始：** 调用 `work_items.update`，带 `work_item_id` 和 `state`（仅在设置了开始状态时）
- **结果：** 调用 `comments.create`，带 `work_item_id` 和作为 `content` 的执行报告；需要设置状态时再调用 `work_items.update`

一次真实运行中捕获的开始回调：

```json
{"id":1,"jsonrpc":"2.0","method":"tools/call","params":{"arguments":{"state":"in_progress","work_item_id":"42"},"name":"work_items.update"}}
```

评论内容形如：

```
**Agent Execution Report**
- Executor: codex
- Status: failed
- Duration: 1ms
- Exit code: 1

**Output:**
<stdout tail>

**Stderr:**
<stderr tail>
```

非 2xx 响应、JSON-RPC `error`，或带 `isError: true` 的工具结果，都视为回调失败（JSON 和 SSE `data:` 两种响应体都会读取）。

当 `callback = "api"` 时，服务以 `Authorization: Bearer <callback_token>` 及请求头 `X-Sylvode-MCP-Surface: cli` 和 `X-OpenPR-MCP-Surface: cli`（旧版请求头，在整个 1.x 周期内以相同的值发送）向 `callback_url` 发送一个 JSON 对象。一个真实的结果回调：

```json
{"issue_id":"42","run_id":"run-1791211547677","executor":"codex","status":"failed","summary":"cli execution failed","exit_code":1,"duration_ms":2,"stdout_tail":"fake codex stdout\n","stderr_tail":"fake codex stderr\n","state":"todo"}
```

开始回调中为 `"status":"started"`、`"summary":"task started"`，`exit_code` 为 `null`，输出尾部为空。形如 `{"code": <non-zero>, "message": ...}` 的响应体视为回调失败。

**状态转换生命周期：**

对于经由 `POST /webhook` 到达的任务：

```
Event received
    |
    v
[update_state_on_start] --> start callback, issue state = "in_progress"
    |
    v
CLI tool runs in the background (up to timeout_secs)
    |
    +-- success --> no callback
    |
    +-- failure --> [update_state_on_fail] --> result callback, issue state = "todo"
    |
    +-- timeout --> [update_state_on_fail] --> result callback, issue state = "todo"
```

在这条路径上，成功的运行不发送回调，因此不会应用 `update_state_on_success`；代理应自行上报成功，例如通过 MCP。对于经由[隧道](../tunnel/index.md)到达的任务，每种结果都会发送结果回调，成功时携带 `update_state_on_success`。

当 `skip_callback_state = true` 时，所有回调都不携带状态：不发送开始回调；Webhook 路径的运行完全不发送结果回调；隧道路径的运行仍会发送结果回调，但不带状态。

---

### MCP 闭环自动化 {#mcp-closed-loop-automation}

当 AI 代理可以使用 Sylvode MCP 工具时，它可以自行读取完整的工单上下文、修复问题并写回结果，形成闭环。

**工作流程：**

1. sylvode-webhook 接收到一个机器人任务 Webhook 事件
2. 根据 `prompt_template` 构建提示词，并追加 MCP 指令（默认或自定义）
3. CLI 执行器使用自身的 MCP 客户端配置运行（对于 `claude-code`，可选使用 `mcp_config_path`）
4. AI 代理使用 MCP 工具读取工单详情、修改代码、发表评论并更新状态
5. 设置 `skip_callback_state = true` 后，回调从不设置工单状态，因此不会与代理相互冲突

**何时追加指令：** 配置了 `mcp_instructions`、`mcp_config_path` 或非空的 `env_vars` 时。默认指令如下：

```
## MCP Integration

You have Sylvode MCP tools available. Use them to get full issue context before working:

1. Call `work_items.get` with work_item_id="{issue_id}" to read full issue details (title, description, state, priority, assignee)
2. Call `comments.list` with work_item_id="{issue_id}" to read all comments and discussion
3. Call `work_items.list_labels` with work_item_id="{issue_id}" to read labels

After completing your work:

4. Call `comments.create` with work_item_id="{issue_id}" to post a summary of what you did
5. Call `work_items.update` with work_item_id="{issue_id}" and state="done" if the fix is complete
```

对于表单事件（带有表单键或表单 id 的负载，或以 `form.` 或 `print_job.` 开头的事件），会改用面向表单的默认指令，其中使用 `forms.get`、`form_records.get` 和 `events.tail`，并追加一个 "Universal Form Context" 小节。当负载带有项目 id 时（Sylvode 投递总是携带 `project.id`），会追加一个 "Project MCP Context" 小节，要求代理先调用 `context.get_project`。

可以用 `mcp_instructions` 替换默认指令；其中的 `{issue_id}`、`{project_id}`、`{form_id}`、`{form_key}`、`{record_id}` 和 `{event}` 会被替换。

**MCP 设置：**

Sylvode MCP 服务器从其自身配置文件的 `[mcp]` 段（`api_url`、`bot_token`、`workspace_id`、`transport`、`bind_addr`）读取 API URL、机器人令牌和工作区，而不是从环境变量读取。请用绝对路径将代理的 MCP 客户端指向它；参见 [Sylvode 仓库](https://github.com/sylvode/sylvode)中的 `config/sylvode.example.toml`。

对于 **Codex**，在 `~/.codex/config.toml` 中添加：

```toml
[mcp_servers.sylvode]
type = "stdio"
command = "/path/to/mcp-server"
args = ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
```

对于 **Claude Code**，在 `~/.claude.json` 中添加：

```json
"sylvode": {
  "type": "stdio",
  "command": "/path/to/mcp-server",
  "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
}
```

**MCP 配置路径**（`mcp_config_path`）：

对于 `claude-code` 执行器，可以为每个代理指定非全局的 MCP 配置：

```toml
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
```

这会向 `claude` 命令追加 `--mcp-config /etc/sylvode-webhook/mcp-config.json`。对于 `codex` 和 `opencode`，它只会开启 MCP 指令。

**MCP 回调：** `callback = "mcp"` 需要 MCP 服务器的 HTTP 传输（`transport = "http"`）；其 JSON-RPC 端点为 `bind_addr`（默认 `127.0.0.1:8090`）上的 `POST /mcp/rpc`。该传输上的每个请求都必须携带调用方自己的机器人令牌，因此请将 `callback_token` 设置为一个工作区机器人令牌（`opr_...`）。

**环境变量**（`env_vars`）：

执行器子进程的额外环境变量，例如代理服务器设置。它们不是配置 Sylvode MCP 服务器的方式。

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```
