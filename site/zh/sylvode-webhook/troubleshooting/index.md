# 故障排查

## 常见问题

### 服务无法启动

**现象：** 进程启动后立即退出，并在 stdout 输出一行 `ERROR`。

**可能原因：**

1. **找不到配置文件或配置无效。** 日志显示 `failed to load config from <path>: ...`。未传入参数时，服务读取当前工作目录下的 `config.toml`。`[server]`（含 `listen`）和 `[security]` 必须同时存在；缺少某一节时会报告例如 ``missing field `security` `` 的错误。
2. **端口被占用。** 日志显示 `failed to bind <address>: ...`。
3. **安全模式变量冲突。** `SYLVODE_WEBHOOK_SAFE_MODE` 与旧名称 `OPENPR_WEBHOOK_SAFE_MODE` 同时设置且含义不一致；请只设置 `SYLVODE_WEBHOOK_SAFE_MODE`。
4. **`RUST_LOG` 指令冲突。** 一条旧的 `openpr_webhook=...` 指令与一条级别不同的 `sylvode_webhook=...` 指令并存；stderr 中会报告 `error: RUST_LOG directive ... disagree; use only sylvode_webhook directives`。

### Webhook POST 返回 401 Unauthorized

**现象：** Webhook 请求返回 HTTP 401，响应体为空。

**可能原因：**

1. **缺少签名请求头。** 当 `allow_unsigned = false` 时，请求必须携带 `X-Webhook-Signature`、`X-Sylvode-Signature` 或旧名称 `X-OpenPR-Signature`，值为 `sha256=<hex-digest>`（前缀可省略）。

2. **密钥错误。** HMAC-SHA256 摘要必须与 `security.webhook_secrets` 中的某个密钥匹配。检查 Sylvode Webhook 的 secret 与接收端是否使用同一字符串。

3. **请求体不一致。** 签名基于原始请求体计算。如果代理或中间件修改了请求体（例如重新编码 JSON），签名将不再匹配。

4. **签名请求头互相不一致。** 当存在多个签名请求头时，它们必须携带相同的签名；否则即使其中一个有效，请求也会被拒绝。非 ASCII 的值同样会被拒绝。

对于原因 1-3，日志显示 `Invalid webhook signature`；对于原因 4，日志显示 `Refused webhook signature headers: ...`（均为 `WARN`）。

**排查方法：**

```bash
# Compute the expected signature for a body
printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"

# Temporarily allow unsigned requests for testing
# (config.toml)
[security]
allow_unsigned = true
```

### 400 Bad Request

**现象：** 签名正确的请求返回 HTTP 400，响应体为空。

**原因：** 请求体不是有效的 JSON。

### 事件被忽略 (not_bot_task)

**现象：** 响应为 `{"reason":"not_bot_task","status":"ignored"}`。

**原因：** 该负载不是 bot 任务。Sylvode Webhook 只处理两类负载：`bot_context` 中 `is_bot_task = true` 且 `bot_name` 或 `bot_id` 非空的负载，或者带有 `task_id` 和 `ai_participant_id` 的 worker AI 任务信封。

**解决方法：** 只有当 Webhook 设置了 bot 用户（`bot_user_id`），并且事件对应的工单指派给了该 bot 用户，或者对于 `comment.created`，评论中提及了该 bot 用户时，Sylvode API 才会填充 `bot_context`。其他投递携带的是 `"bot_context": null`。一个 bot 任务如下所示：

```json
{
  "event": "issue.assigned",
  "bot_context": {
    "is_bot_task": true,
    "bot_id": "...",
    "bot_name": "Code Agent",
    "bot_agent_type": "cli",
    "trigger_reason": "assigned",
    "webhook_id": "..."
  },
  "data": { ... }
}
```

启用 `RUST_LOG=sylvode_webhook=debug` 后，每个被忽略的事件都会记录为 `Webhook event dropped: is_bot_task=false`。

### 找不到匹配代理

**现象：** 响应为 `{"bot_key":"...","route":{...},"status":"no_agent"}`。

**原因：** 没有任何已配置的代理与 bot key（`bot_name`，没有名称时为 `bot_id`）、bot 代理类型或路由匹配。

**解决方法：**

1. 检查是否有代理的 `id` 与 bot key 完全相同，或其 `name` 在忽略 ASCII 大小写时与之相同
2. 检查是否有代理的 `agent_type` 与 `bot_agent_type` 完全相同
3. 将候选代理的 `[agents.route]` 约束与响应中的 `route` 对象逐一对照；带有路由的代理只要有任一约束不匹配就会被跳过

### CLI 代理返回 "disabled"

**现象：** 结果为 `"cli disabled by feature flag or safe mode"`。

**可能原因：**

1. `features.cli_enabled` 未设置为 `true`
2. 安全模式已开启（`SYLVODE_WEBHOOK_SAFE_MODE` 或旧名称 `OPENPR_WEBHOOK_SAFE_MODE` 的值为 `1`、`true`、`yes` 或 `on`）

**解决方法：**

```toml
[features]
cli_enabled = true
```

并确认安全模式未开启：

```bash
echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
# Should be empty, or values other than 1/true/yes/on
```

### CLI 执行器 "not allowed"

**现象：** 运行失败并报 `executor not allowed: <name>`（日志记为 `CLI agent failed`，并在失败回调中作为 `stderr_tail` 上报）。

**原因：** CLI 代理的 `executor` 字段不在白名单中。

**允许的执行器：**
- `codex`
- `claude-code`
- `opencode`

其他任何值都会出于安全原因被拒绝。

### CLI 代理收到字面量提示词或消息

**现象：** AI 代理收到的是 `Fix issue ISSUE_ID: TITLE`，或通知内容为 `[TPL_PROJECT] TPL_EVENT: ...`。

**原因：** 未设置 `prompt_template` 或 `message_template`，而当前版本的内置默认模板不会被填充。

**解决方法：** 显式设置它们，例如 `prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"`。参见[消息模板](../agents/index.md#message-templates)。

### 隧道未启动

**现象：** 启动日志显示 `tunnel subsystem disabled (feature flag or safe mode)`，或 `tunnel enabled but url is missing`（或 `agent_id` / `auth_token`），且没有尝试建立连接。

**解决方法：** 同时设置 `features.tunnel_enabled = true` 和 `tunnel.enabled = true`，确认安全模式已关闭，并设置 `tunnel.url`、`tunnel.agent_id` 和 `tunnel.auth_token`。缺少任一字段时，隧道在服务重启前都不会启动。

### 隧道连接失败

**现象：** 日志反复出现 `tunnel connect failed: ...`。

**可能原因：**

1. **网络问题。** 确认控制面服务器可达。
2. **认证失败。** 检查 `tunnel.auth_token` 是否正确。
3. **TLS 问题。** 使用 `wss://` 时，服务器证书必须有效。

如果 URL 不以 `ws://` 或 `wss://` 开头，日志记录的则是 `tunnel url must start with ws:// or wss://: <url>`。

**排查方法：**

```bash
# Test WebSocket connectivity manually (requires wscat)
wscat -c wss://control.example.com/ws -H "Authorization: Bearer your-token"
```

### 隧道持续重连

**现象：** 日志循环出现 `tunnel disconnected, reconnecting in Ns`。

**正常行为：** 隧道会以指数退避方式重连（上限为 `tunnel_reconnect_backoff_max_secs`）。请查看控制面日志确认断开原因。

**调优：**

```toml
[tunnel]
reconnect_secs = 3        # Base retry interval
heartbeat_secs = 20       # Keep-alive interval

[runtime]
tunnel_reconnect_backoff_max_secs = 120  # Max backoff
```

### 回调失败或缺失

**现象：** 日志显示 `start callback failed: ...` 或 `final callback failed: ...`，或者根本没有收到回调。

**可能原因：**

1. **callback_enabled 为 false 或 callback_url 为空。** 此时回调会被跳过，且不记录日志。
2. **期望收到成功回调。** 对于来自 `POST /webhook` 的任务，运行成功时不发送回调；只有失败和超时才会发送。参见[状态转换生命周期](../agents/executors.md#cli)。
3. **skip_callback_state 为 true。** 此时不发送开始回调，Webhook 路径上的运行也不发送结果回调。
4. **callback_url 无效。** 确认 URL 可达；对于 `callback = "mcp"`，它应是 MCP server HTTP 传输上的 `POST /mcp/rpc` 端点。
5. **认证失败。** 设置 `callback_token`；Sylvode MCP server 的 HTTP 传输要求每个请求都携带 bot token（`opr_...`）。
6. **调用被拒绝。** 响应中出现 JSON-RPC `error`、带 `isError: true` 的工具结果，或（在 `api` 模式下）非零的 `code`，都会记录为回调失败。
7. **超时。** 默认 HTTP 超时为 15 秒，可通过 `runtime.http_timeout_secs` 调大。

### Sylvode 未向本服务投递

**现象：** 服务收不到任何请求，或 Sylvode 拒绝保存 Webhook URL。

**可能原因：**

1. **私有地址。** Sylvode API 会检查 Webhook URL 是否指向私有地址或回环地址。如需投递到私有网络中的主机，请在 Sylvode 配置的 `[outbound] allowed_hosts` 中列出该主机（`allow_private = true` 会关闭该检查；仅限封闭网络使用）。
2. **未订阅事件。** Webhook 必须订阅该事件，且只能订阅以下事件：`issue.created`、`issue.updated`、`issue.assigned`、`issue.deleted`、`issue.state_changed`、`comment.created`、`comment.updated`、`comment.deleted`、`label.added`、`label.removed`、`sprint.started`、`sprint.completed`、`ai.task_completed`、`ai.task_failed`。
3. **投递失败。** 投递不会重试。Sylvode 会记录每次投递的响应状态和错误；可通过 `GET /api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` 列出。

### OpenClaw/Sylvode/Custom 代理执行错误

**现象：** 结果包含 `exec_error: ...`、`error: ...` 或 `custom_error: ...`。

**可能原因：**

1. **找不到二进制文件。** 确认 `command` 存在且可执行。`command` 必须是单个可执行文件；像 `openclaw message send` 这样带空格的值会被当作一个文件名查找，因而失败。
2. **权限不足。** sylvode-webhook 进程必须拥有执行权限。
3. **超时。** 这些命令会在 `runtime.http_timeout_secs` 与 60 秒中较大者到期后被终止。
4. **非零退出码。** 对于 `openclaw` 和 `sylvode`，结果为 `error: <stderr>`。`custom` 代理无论退出码如何都返回其 stdout。

**排查方法：**

```bash
# Test the command manually with the same arguments the service uses
/usr/local/bin/openclaw --channel signal --target "+1234567890" --message "test"
```

## 诊断清单

1. **检查服务健康状态：**
   ```bash
   curl http://localhost:9090/health
   # Should return: ok
   ```

2. **检查已加载的代理：**
   查看启动日志中的 `Loaded N agent(s)`。

3. **启用调试日志：**
   ```bash
   RUST_LOG=sylvode_webhook=debug ./sylvode-webhook config.toml
   ```

4. **手动验证签名：**
   ```bash
   printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"
   ```

5. **使用未签名请求测试（仅限开发环境）：**
   ```toml
   [security]
   allow_unsigned = true
   ```

6. **检查安全模式状态：**
   ```bash
   # If on, tunnel/cli/callback are force-disabled
   echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
   ```

7. **检查 stderr 中的弃用提示：** 以 `warning: the ... is deprecated` 开头的行会指出正在使用的旧名称及其替代名称。

## 日志消息参考

日志行写入 stdout，格式为 `<timestamp>  <LEVEL> sylvode_webhook::<module>: <message>`。

| 日志级别 | 消息 | 含义 |
|----------|------|------|
| INFO | `Loaded N agent(s)` | 配置加载成功 |
| INFO | `tunnel subsystem disabled (feature flag or safe mode)` | 隧道未启动 |
| INFO | `sylvode-webhook listening on ...` | 服务正在监听地址上启动 |
| INFO | `Received webhook event: ...` | 已签名的请求已解析 |
| INFO | `Dispatching to agent: <name> (<type>)` | 已选中代理，正在分发 |
| INFO | `CLI agent spawned` / `CLI agent completed` | CLI 运行已启动 / 已成功 |
| INFO | `tunnel connected: ...` | WSS 隧道已建立 |
| INFO | `received SIGTERM, shutting down` / `sylvode-webhook stopped` | 正常关闭 |
| DEBUG | `Webhook event dropped: is_bot_task=false` | 事件不是 bot 任务 |
| WARN | `Invalid webhook signature` | 签名缺失或不匹配 |
| WARN | `Refused webhook signature headers: ...` | 签名请求头互相不一致或格式错误 |
| WARN | `No agent for bot task` | 未找到匹配的代理 |
| WARN | `start callback failed: ...` / `final callback failed: ...` | 回调未被接受 |
| WARN | `tunnel enabled but ... is missing` | 隧道配置不完整；隧道未启动 |
| WARN | `tunnel connect failed: ...` | WebSocket 连接错误 |
| WARN | `tunnel disconnected, reconnecting in Ns` | 隧道连接断开 |
| WARN | `tunnel using insecure ws:// transport; prefer wss:// in production` | 未使用 TLS |
| WARN | `tunnel signature verify failed for msg_id=...` | 入站信封被拒绝 |
| ERROR | `failed to load config from ...` | 配置缺失或无效 |
| ERROR | `failed to bind ...` | 监听地址不可用 |
| ERROR | `CLI agent failed` | CLI 运行失败或超时 |
| ERROR | `tunnel url must start with ws:// or wss://: ...` | 隧道 URL 无效 |
| ERROR | `openclaw failed: ...` | OpenClaw 命令返回非零退出码 |
