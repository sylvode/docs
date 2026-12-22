# Sylvode Webhook

Sylvode Webhook 是 [Sylvode](https://github.com/sylvode/sylvode) 的 Webhook 接收与代理分发服务。它接收 Sylvode 部署发来的 Webhook 投递，只保留发给机器人的那部分，并把每一条路由到一个已配置的代理（Agent）进行处理。

> Sylvode Webhook 随 Sylvode 一同改名。旧的可执行文件名、镜像名和签名请求头名在整个 1.x 周期内继续可用，详见[迁移指南](/zh/sylvode/getting-started/migrating-from-openpr)。

## 功能说明

当 Sylvode 中发生事件（例如工单被指派给机器人用户，或机器人用户在评论中被提及）时，Sylvode API 会向本服务发送一个带签名的 Webhook `POST` 请求。Sylvode Webhook 随后：

1. **验证请求** -- 对原始请求体计算 HMAC-SHA256 签名，并与已配置的密钥进行校验
2. **过滤事件** -- 只处理机器人任务：即 `bot_context.is_bot_task = true` 且带有 `bot_name` 或 `bot_id` 的负载，或者携带 `task_id` 与 `ai_participant_id` 的 worker AI 任务信封。其余请求一律返回 `{"status":"ignored","reason":"not_bot_task"}`
3. **选择代理** -- 先按代理 `id` 或 `name` 匹配，再按代理类型匹配，并可通过每个代理的 `[agents.route]` 规则加以限制
4. **执行分发** -- 执行代理的动作（发送消息、运行命令、转发负载、启动 AI 编码 CLI），并在 HTTP 响应中返回结果

## 架构概览

```
Sylvode API
    |
    | POST /webhook (X-Webhook-Signature: sha256=<hex>)
    v
+-------------------+
| sylvode-webhook   |
|                   |
| Signature verify  |
| Bot-task filter   |
| Agent selection   |
+-------------------+
    |          |          |          |          |
    v          v          v          v          v
 openclaw   sylvode    webhook    custom     cli agent
 (command)  (Signal    (HTTP      (command)  (codex /
            API or     forward)              claude-code /
            command)                         opencode)
```

## 核心特性

- **HMAC-SHA256 签名验证** -- 校验入站 Webhook；可配置多个密钥以便轮换
- **机器人任务过滤** -- 不是发给机器人的事件会被确认接收并忽略
- **5 种代理类型** -- `openclaw`、`sylvode`、`webhook`、`custom`、`cli`
- **路由约束** -- 可将代理限定于指定的机器人名称或 id、机器人代理类型、项目类型、触发类型、事件或表单键
- **消息模板** -- 基于消息的代理支持占位符
- **状态回调** -- CLI 代理可通过 Sylvode MCP 服务器或普通 HTTP 端点，将任务的开始与结果回报给 Sylvode，并设置工单状态
- **WSS 隧道** -- 向控制面建立出站 WebSocket 连接，由控制面向 CLI 代理推送任务
- **MCP 闭环自动化** -- AI 编码代理通过 Sylvode MCP 工具读取工单并写回结果
- **代理级环境变量** -- 为 CLI 执行器单独配置环境变量（`[agents.cli.env_vars]`）
- **安全优先的默认值** -- 隧道、CLI 和回调路径默认关闭，需通过特性标志开启；`SYLVODE_WEBHOOK_SAFE_MODE` 会强制关闭这三者

## 支持的代理类型

| 类型 | 用途 | 机制 |
|------|------|------|
| `openclaw` | 通过 OpenClaw CLI 发送通知（例如 Signal 或 Telegram） | 子进程 |
| `sylvode` | 通过 Sylvode Signal API 守护进程或 CLI 命令发送消息 | HTTP API / 子进程 |
| `webhook` | 将事件负载转发到 HTTP 端点，可选签名 | HTTP POST |
| `custom` | 运行一条命令，渲染后的消息作为其最后一个参数 | 子进程 |
| `cli` | 运行 AI 编码代理（`codex`、`claude-code`、`opencode`）处理工单 | 子进程，后台运行 |

## 快速导航

- [安装指南](getting-started/installation.md)
- [快速上手](getting-started/quickstart.md)
- [代理类型](agents/index.md)
- [执行器参考](agents/executors.md)
- [WSS 隧道](tunnel/index.md)
- [配置参考](configuration/index.md)
- [故障排查](troubleshooting/index.md)

## 代码仓库

源码地址: [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)

许可证: MIT OR Apache-2.0
