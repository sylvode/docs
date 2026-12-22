# 代理类型

代理（Agent）是 Sylvode Webhook 的分发单元。每个代理定义了如何处理一个机器人任务。你可以在一个部署中配置多个代理；每个机器人任务恰好分发给其中一个代理，具体由负载中的 `bot_context`（或 worker AI 任务信封）以及各代理可选的路由约束决定。

## 概览

| 类型 | 应用场景 | 是否需要特性标志 |
|------|----------|-----------------|
| `openclaw` | 通过 OpenClaw CLI 发送通知（例如 Signal 或 Telegram） | 否 |
| `sylvode` | 通过 Sylvode Signal API 守护进程或 CLI 发送消息 | 否 |
| `webhook` | 将事件转发到 HTTP 端点 | 否 |
| `custom` | 运行一条命令，渲染后的消息作为其最后一个参数 | 否 |
| `cli` | 运行 AI 编码代理（`codex`、`claude-code`、`opencode`） | 是（`cli_enabled`） |

## 代理配置结构

每个代理都有以下通用字段：

```toml
[[agents]]
id = "unique-id"              # Matched exactly against the bot key
name = "Human-Readable Name"  # Matched against the bot key ignoring ASCII case; also used in logs
agent_type = "openclaw"       # One of: openclaw, sylvode, webhook, custom, cli
message_template = "..."      # Optional: message format for openclaw, sylvode and custom
```

然后根据 `agent_type` 提供对应类型的配置块：

- `[agents.openclaw]` -- openclaw 代理
- `[agents.sylvode]` -- sylvode 代理
- `[agents.webhook]` -- webhook 代理
- `[agents.custom]` -- custom 代理
- `[agents.cli]` -- cli 代理

如果缺少该配置块，分发结果为 `missing <type> config`。未知的 `agent_type` 在启动时不会被拒绝；分发到该代理时返回 `unknown agent type: <type>`。

代理还可以带一个可选的 `[agents.route]` 表，参见[路由约束](#route-constraints)。

## 消息模板 {#message-templates}

`message_template` 用于 `openclaw`、`sylvode` 和 `custom` 代理。`webhook` 代理直接转发负载本身，会忽略该字段；`cli` 代理则改用 `prompt_template`（参见[执行器参考](executors.md#cli)）。

占位符会被替换为负载中的值，取第一个含非空值的来源；下表中，每一行先列出 Sylvode Webhook 投递中的主要来源：

| 占位符 | 来源 | 缺失时 | 示例 |
|--------|------|--------|------|
| `{event}` | `event`，然后依次是 `event_type`、`payload.event`、`payload.event_type`、`payload.envelope.event_type`、`task_type` | `unknown` | `issue.updated` |
| `{title}` | `data.issue.title`，然后依次是 `payload.issue_title`、`issue_title`、`title` | `untitled` | `Fix login bug` |
| `{key}` | `data.issue.key`，然后依次是 `payload.issue_key`、`issue_key` | 空 | `PROJ-42` |
| `{issue_id}` | `data.issue.id`，然后依次是 `payload.issue_id`、`issue_id`，或当 `reference_type` 为 `work_item` 时取 `reference_id` | 空 | `42` |
| `{reason}` | `bot_context.trigger_reason`，然后依次是 `trigger_kind`、`payload.trigger`、`task_type` | `unknown` | `assigned` |
| `{actor}` | `actor.name` | `unknown` | `alice` |
| `{project}` | `project.name` | 空 | `backend` |
| `{project_id}` | `project_id`、`payload.project_id`、`payload.envelope.project_id`（或其 `metadata` / `payload`），然后是 `project.id` | 空 | `0b6c...` |
| `{workspace}` | `workspace.name` | 空 | `Acme` |
| `{state}` | `data.issue.state`，然后依次是 `payload.issue_state`、`issue_state` | 空 | `todo` |
| `{priority}` | `data.issue.priority`，然后依次是 `payload.issue_priority`、`issue_priority` | 空 | `high` |
| `{form_id}`、`{form_key}`、`{record_id}` | 顶层、`payload`、`metadata` 或 `payload.envelope` 下的 `form_id` / `form_key` / `record_id` | 空 | `order` |
| `{url}` | 派生值：`issue/` 后接工单 id | `issue/` | `issue/42` |

Sylvode API 发送的 `trigger_reason` 取值有 `created`、`status_changed`、`mentioned`、`completed`、`failed` 和 `assigned`。

**务必设置 `message_template`。** 省略时，当前版本内置的默认值是下面这段字面文本，其中的标记不会被替换为负载中的值：

```
[TPL_PROJECT] TPL_EVENT: TPL_KEY TPL_TITLE
TPL_ACTOR | Trigger: TPL_REASON
```

与预期默认值等效的模板如下：

```toml
message_template = "[{project}] {event}: {key} {title}\n{actor} | Trigger: {reason}"
```

以[快速上手](../getting-started/quickstart.md)中使用的工单投递为例，该模板渲染结果为：

```
[backend] issue.updated: PROJ-42 Fix login bug
alice | Trigger: unknown
```

## 代理匹配逻辑 {#agent-matching-logic}

满足以下任一条件的请求即为机器人任务：

- `bot_context.is_bot_task` 为 `true`，且 `bot_context` 带有非空的 `bot_name` 或 `bot_id` -- 此时**机器人键**为 `bot_name`，没有名称时为 `bot_id`；或
- 负载是带有非空 `task_id` 和 `ai_participant_id` 的 worker AI 任务信封 -- 此时机器人键（以及机器人 id）为 `ai_participant_id`，代理类型取自 `agent_type`、`ai_participant_agent_type`、`payload.bot_agent_type` 或 `payload.agent_type`。

其余请求一律返回 `{"status":"ignored","reason":"not_bot_task"}`。

随后，服务按配置顺序、依以下次序选出第一个匹配的代理：

1. **按身份** -- `id` 与机器人键完全相同，或 `name` 在忽略 ASCII 大小写的情况下与之相同
2. **按类型** -- `agent_type` 与机器人代理类型（`bot_context.bot_agent_type`）完全相同
3. **按路由** -- 代理带有 `[agents.route]` 表

在每一步中，带有 `[agents.route]` 表的代理只有在路由匹配时才有资格被选中；没有路由表的代理永远不会因路由而被排除。如果没有任何代理匹配，响应为：

```json
{"bot_key":"Unknown Bot","route":{"agent_type":"cli","bot_id":null,"bot_key":"Unknown Bot","bot_name":"Unknown Bot","event":"issue.assigned","form_key":null,"project_type":null,"trigger_kind":null},"status":"no_agent"}
```

对于来自 Sylvode API 的投递，机器人键是机器人用户的名称，机器人代理类型是该用户的代理类型（未设置时为 `custom`）。因此最简单的配置就是让代理的 `name` 等于机器人用户的名称。

## 路由约束 {#route-constraints}

`[agents.route]` 用于限制代理可被选中的时机。每个列表都是可选的；列表为空或省略表示该维度不受约束。非空列表在从负载读取到的值存在、且（忽略 ASCII 大小写和首尾空白）等于其中某一项时匹配。

| 键 | 匹配对象 |
|----|----------|
| `bot_names` | 机器人名称（没有名称时为机器人键） |
| `bot_ids` | 机器人 id（没有 id 时为机器人键） |
| `bot_agent_types` | `bot_context.bot_agent_type`（或信封中的代理类型） |
| `project_types` | `bot_context.project_type`，然后是顶层、`payload` 或 `payload.envelope` 下、`project` 下或 `data.project` 下的 `project_type` / `type_key` |
| `trigger_kinds` | `bot_context.trigger_kind`，然后是 `bot_context.trigger_reason`，再依次是 `trigger_kind`、`payload.trigger_kind`、`payload.trigger`、`task_type` |
| `events` | `event`，然后依次是 `event_type`、`payload.event`、`payload.event_type`、`payload.envelope.event_type` |
| `form_keys` | 顶层、`payload`、`metadata` 或 `payload.envelope` 下的 `form_key`，或 `payload.envelope.aggregate.type` 中 `form.` 之后的部分 |

`bot_names` 和 `bot_ids` 共同起作用：只要设置了其中任意一个，名称在 `bot_names` 中**或** id 在 `bot_ids` 中即可匹配。其他所有维度必须同时匹配。

对于 Sylvode Webhook 投递，`trigger_kinds` 匹配上文列出的 `trigger_reason` 取值，`events` 匹配所订阅的事件名。投递中的 `project` 对象只包含 `id`、`name` 和 `key`，因此 `project_types` 和 `form_keys` 只能匹配携带了这些字段的负载。

每个 `dispatched` 和 `no_agent` 响应中的 `route` 对象都会显示实际读取到的值，便于编写约束。

## 多代理配置示例

```toml
# Agent 1: notification through OpenClaw
[[agents]]
id = "notify-tg"
name = "Telegram Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "telegram"
target = "@my-channel"

# Agent 2: forward comment mentions of any webhook-type bot
[[agents]]
id = "notify-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"

[agents.route]
bot_agent_types = ["webhook"]
trigger_kinds = ["mentioned"]

# Agent 3: AI coding agent, selected by the bot user name "Code Agent"
# (needs cli_enabled = true under [features])
[[agents]]
id = "coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 600
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
skip_callback_state = true  # The AI updates state via MCP directly
```

在此配置中，Sylvode 通过任务所指向的机器人用户将其路由到代理：机器人用户的名称按身份选中代理，机器人用户的代理类型和触发方式则按类型或路由选中代理。

## 下一步

- [执行器参考](executors.md) -- 每种执行器类型的详细文档
- [配置参考](../configuration/index.md) -- 完整的 TOML 配置结构
