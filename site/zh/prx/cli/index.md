---
title: CLI 参考
description: PRX 命令行工具完整参考手册，涵盖所有子命令、全局选项和用法示例。
---
# CLI 参考

`prx` 是 PRX 的唯一入口二进制，所有功能均通过子命令暴露。

## 全局选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--config-dir <PATH>` | — | `~/.openprx` | 指定配置目录，覆盖默认路径（保留 `~/.openprx` 与 `OPENPRX_*` 兼容旧版） |
| `--lang <TAG>` | — | `auto` | 界面语言标签（`auto`、`en`、`zh-CN`、`zh-TW`、`ja`、`ko` 等） |
| `--version` | `-V` | — | 显示版本号并退出 |
| `--help` | `-h` | — | 显示帮助信息 |

`--config-dir` 与 `--lang` 为全局选项，可放在任何子命令之前：

```bash
prx --config-dir /etc/prx daemon
```

## 命令总览

### 初始化与对话

| 命令 | 说明 | 文档 |
|------|------|------|
| [`prx init`](#onboard) | 初始化或修复 `~/.openprx/config.toml`、渠道与身份（取代已移除的 `prx onboard`） | [详情](#onboard) |
| [`prx go`](#go) | 零配置即时启动，传入 API Key 即可直接对话而不写入永久配置 | [详情](#go) |
| [`prx chat`](#chat) | 全屏 Ratatui 终端对话，并支持 `--message` (`-q`) 单轮模式（取代已移除的 `prx agent`） | [详情](#chat) |

### 运行时与任务控制

| 命令 | 说明 | 文档 |
|------|------|------|
| [`prx daemon`](#daemon) | 启动完整守护进程：网关 + 渠道 + 心跳 + 调度 + 自进化 | [详情](#daemon) |
| [`prx gateway`](#gateway) | 启动独立 HTTP/WebSocket 网关（`/api/*`、`/pair`、`/webhook`、`/mcp/v1/*`、`/a2a/v1/*`） | [详情](#gateway) |
| [`prx tasks`](#tasks) | 查看、中途引导或终止运行中的工具调用、子进程与 `spawn_batch`（`list`/`kill`/`send`/`pools`） | [详情](#tasks) |
| [`prx service`](#service) | 管理 OS 系统服务（systemd/launchd/OpenRC） | [详情](#service) |
| `prx status` | 显示系统状态（支持 `--json`） | 见下文 |

### 渠道、记忆与调度

| 命令 | 说明 | 文档 |
|------|------|------|
| [`prx channel`](#channel) | 管理消息渠道（添加/删除/列出/诊断/启动） | [详情](#channel) |
| [`prx memory`](#memory) | 记忆与文档索引维护（`prx memory reindex [--json]`） | [详情](#memory) |
| [`prx cron`](#cron) / `prx xin` | 管理定时任务与持久化 Xin Goal/Step 工作流 | [详情](#cron) |

### 自进化、科研与边缘控制

| 命令 | 说明 | 文档 |
|------|------|------|
| [`prx evolution`](#evolution) | 自进化操作（`lessons`、`negatives`、`distill`、`replay`、`benchmark-gate`、`s8-loop`、`autopilot-tick`） | [详情](#evolution) |
| [`prx research`](#research) | 科学实验流水线（`plan`/`freeze`/`run`/`review`/`reproduce`/`report`/`revoke`/`verify-contracts`/`dashboard`/`joint-regression`） | [详情](#research) |
| [`prx skydive`](#skydive) | 边缘控制与安全状态机（`mcp`/`replay-telemetry`/`probe-tv-tcp`/`status`，支持 `tv-tcp/v1`、`aura-companion/v1` 与 1M MCP 初始化门禁） | [详情](#skydive) |

### 治理、合规与互联

| 命令 | 说明 | 文档 |
|------|------|------|
| [`prx audit`](#audit) | EU AI Act 实施证明（`attest-eu-ai-act`）、第 47 条声明与第 73 条事件记录 | [详情](#audit) |
| [`prx approval`](#approval) | 运行时审批授权管理（`list`/`verify`/`revoke`） | [详情](#approval) |
| [`prx decision-engine`](#decision-engine) | 检查和配置顾问决策引擎（取代已退役的 `prx causal`） | [详情](#decision-engine) |
| [`prx a2a`](#a2a) | 管理固定 mTLS 的 A2A 节点身份与对等体 | [详情](#a2a) |

### 提供商、配置与扩展

| 命令 | 说明 |
|------|------|
| `prx providers` / `prx models` / `prx routes` | 管理提供商凭据与连通测试、刷新模型目录、管理 `hint:<name>` 路由 |
| [`prx auth`](#auth) / `prx token` | OAuth/Token 凭据管理与 install-owner bearer 签发 |
| [`prx config`](#config) | 配置操作（`show`/`schema`/`split`/`merge`/`autonomy`/`brave-key`/`plan`） |
| [`prx doctor`](#doctor) / [`prx skills`](#skills) / `prx plugin` | 系统诊断、技能生命周期与可信 WASM 插件管理 |
| `prx cost` / `prx fitness` / `prx integrations` / `prx migrate` / `prx permissions` / `prx project` / `prx completions` | 成本、每日适应度、集成目录、迁移、系统权限、项目信任与 Shell 补全 |

## prx status

显示当前 PRX 实例的完整状态，包括版本、工作区路径、提供商、模型、可观测性后端、自治级别、运行时、心跳、记忆后端和渠道配置情况。

```bash
prx status
```

输出示例：

```
PRX Status

Version:     0.2.1
Workspace:   /home/user/.openprx/workspace
Config:      /home/user/.openprx/config.toml

Provider:      openrouter
   Model:         (default)
Observability:  otlp
Autonomy:      Supervised
Runtime:       tokio

Heartbeat:      every 60min
Memory:         sqlite (auto-save: on)

Security:
  Workspace only:    true
  Allowed commands:  git, ls, cat, grep
  Max actions/hour:  100
  Max cost/day:      $5.00

Channels:
  CLI:      always
  Telegram  configured
  Discord   not configured
  Slack     not configured
```

## prx completions

生成 Shell 自动补全脚本，支持 Bash、Zsh、Fish、PowerShell 和 Elvish。

```bash
# Bash — 即时加载
source <(prx completions bash)

# Bash — 持久化
prx completions bash > ~/.local/share/bash-completion/completions/prx

# Zsh
prx completions zsh > ~/.zfunc/_prx

# Fish
prx completions fish > ~/.config/fish/completions/prx.fish

# PowerShell
prx completions powershell >> $PROFILE
```

## 环境变量

| 变量 | 说明 |
|------|------|
| `OPENPRX_CONFIG_DIR` | 等效于 `--config-dir`，指定配置目录 |
| `PRX_EVOLUTION_CONFIG` | 覆盖自进化配置文件路径 |
| `PRX_AUTOSTART_CHANNELS` | 设为 `1` 时，onboard 完成后自动启动渠道 |
| `RUST_LOG` | 控制日志级别，默认 `info`，支持 `debug`/`trace`/模块级过滤 |

## 相关链接

- [安装指南](/zh/prx/getting-started/installation)
- [快速开始](/zh/prx/getting-started/quickstart)
- [配置参考](/zh/prx/config/)
- [消息渠道](/zh/prx/channels/)

---

## prx init {#onboard}

初始化或修复 `~/.openprx/config.toml`、工作区与渠道配置。`prx init` 已取代旧版 `prx onboard`。

```bash
# 完整交互式向导
prx init --interactive

# 快速设置（通过环境变量或标准输入安全传入密钥）
prx init --provider anthropic --from-env ANTHROPIC_API_KEY --model claude-sonnet-4-20250514 --memory sqlite

# 连接本地 Tensvode 服务
prx init --provider tensvode --model <served-model-id> --native-tools

# 仅重新配置渠道
prx init --channels-only
```

主要选项：`--interactive`、`--spec <PRESET>`、`--dir <PATH>`、`--activate`、`--force`、`--channels-only`、`--provider <NAME>`、`--model <ID>`、`--from-env <VAR>`、`--from-stdin`、`--native-tools`、`--no-native-tools`、`--memory <sqlite|lucid|markdown|none>`、`--decision-backend <builtin|compatible_http>`、`--decision-enable`。

---

## prx go {#go}

零配置即时启动。在临时工作区中直接使用传入的密钥、已有 `auth-profiles` 或 `config.toml` 对话，不写入永久配置文件：

```bash
prx go --from-env ANTHROPIC_API_KEY
prx go --from-env OPENAI_API_KEY -m gpt-4o --message "总结这段日志"
prx go --provider tensvode --model <served-model-id>
```

---

## prx chat {#chat}

启动全屏 Ratatui 终端交互式对话，或使用 `--message`（`-q`）执行单轮无交互查询（取代已移除的 `prx agent`）。

### 用法与核心选项

```bash
prx chat [OPTIONS]
```

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--provider <NAME>` | `-p` | 配置文件值 | 指定 LLM 提供商（`tensvode`/`anthropic`/`openai`/`ollama`/`openrouter` 等） |
| `--model <ID>` | `-m` | 配置文件值 | 指定模型 ID |
| `--temperature <FLOAT>` | `-t` | `0.7` | 采样温度（`0.0` – `2.0`） |
| `--plain` | — | `false` | 纯文本 reedline 回退模式（等效于 `PRX_TUI=0`） |
| `--message <TEXT>` | `-q` | — | 单轮查询，仅在 stdout 输出回复后退出（`0` 成功、`2` 策略拒绝、`1` 错误） |
| `--save` | — | `false` | 搭配 `--message` 保存为可恢复会话 |
| `--detach` | — | `false` | 搭配 `--message` 立即退出而不等待派生的 Xin 任务完成 |
| `--session <ID>` | `-s` | — | 恢复指定会话（传 `last` 恢复最近会话） |
| `--continue` | — | `false` | 恢复最近一次已保存会话 |
| `--list-sessions` | — | `false` | 列出所有已保存会话后退出 |
| `--transcript <SESSION>` | — | — | 以 JSON 输出指定会话（`last`、ID 或 `spawn:<run_id>`）的完整记录并退出 |
| `--workdir <PATH>` | — | 当前目录 | 指定 Shell、文件与 Git 工具的工作目录 |

---

## 运行时控制、科研、边缘与合规子命令

### `prx tasks` {#tasks}

通过运行中的网关查看、中途引导或终止任务、子 Agent 与 `spawn_batch` 扇出：

```bash
prx tasks list [--json]
prx tasks kill <run-id|work-id|batch-id> [--no-cascade]
prx tasks send <run-id> "同时检查边界错误"
prx tasks pools
```

### `prx memory` {#memory}

重建记忆/文档索引并回填过期向量：

```bash
prx memory reindex [--json]
```

### `prx research` {#research}

面向科学研究的预注册实验流水线（支持 Tensvode J1 正式评估绑定、`tv.tune.event.v1` 事件契约、隔离目录复现、契约链校验与 HTML 仪表盘）：

```bash
prx research plan --source sources.json --protocol draft.json --out plan.json
prx research freeze --plan plan.json --out frozen.json
prx research run --plan frozen.json --grant grant.json --tv-endpoint http://127.0.0.1:18080/v1 --out ./run_out
prx research review --plan frozen.json --receipts ./run_out --out review.json
prx research reproduce --review review.json --grant replay_grant.json --out ./repro_out
prx research report --review review.json --repro ./repro_out --out ./report_out
prx research dashboard --dir ./report_out --out ./dashboard.html
prx research verify-contracts --dir ./contracts_dir
```

### `prx skydive` {#skydive}

解耦的边缘感知与安全控制桥接（支持 `tv-tcp/v1`、`aura-companion/v1`、Six-Clocks 遥测回放与 1M 上下文 MCP 初始化门禁）：

```bash
prx skydive mcp --mode dry-run --telemetry-path ./six_clocks.jsonl
prx skydive probe-tv-tcp --addr 127.0.0.1:18080 --model <model-id>
prx skydive replay-telemetry --path ./six_clocks.jsonl
prx skydive status
```

### `prx audit` 与 `prx approval` {#audit}

EU AI Act 本地合规证明、第 47 条声明生成、第 73 条严重事件记录与运行时审批授权管理：

```bash
prx audit attest-eu-ai-act --format markdown --verbose
prx audit generate-eu-declaration --signature-reference <ref>
prx audit incident-create --input incident.json
prx audit incident-export <incident-id> --output ./incident_bundle.json

prx approval list
prx approval verify --all
prx approval revoke <grant-id> --reason "operator revoked"
```

### `prx decision-engine`、`prx a2a` 与提供商路由 {#decision-engine}

```bash
# 顾问决策引擎（默认关闭，取代已退役的 `prx causal`）
prx decision-engine status --json

# 固定 mTLS 的 A2A 身份与对等节点
prx a2a --help

# 提供商、模型目录与路由管理
prx providers
prx providers test tensvode --live
prx models refresh
prx routes --help
```

### 示例

#### 开始新对话

```bash
prx chat
```

#### 使用本地模型

```bash
prx chat -p ollama --model llama3.3
```

#### 使用 Anthropic Claude

```bash
prx chat -p anthropic
```

#### 纯文本模式

```bash
prx chat --plain
```

禁用所有 ANSI 颜色和格式化，适合将输出通过管道传递给其他程序。

#### 恢复上一次会话

```bash
prx chat --session last
```

#### 恢复指定会话

```bash
prx chat --session abc123
```

#### 查看所有历史会话

```bash
prx chat --list-sessions
```

列出所有已保存的会话 ID 和摘要信息后退出，不进入对话。

### 会话管理

`prx chat` 会自动保存每次对话的完整历史记录。会话数据存储在工作区目录下。

- 使用 `--session last` 快速恢复最近一次对话的上下文
- 使用 `--session <ID>` 恢复指定的历史会话
- 使用 `--list-sessions` 查看所有可恢复的会话

恢复会话后，之前的对话上下文（包括工具调用结果）会被完整加载，可以继续之前的讨论。

### 流式输出

默认情况下，`prx chat` 使用流式输出，LLM 的响应会逐 token 显示在终端。工具调用的过程也会实时展示，包括：

- 工具名称和参数
- 执行状态（运行中/完成/失败）
- 工具返回结果

使用 `--plain` 可禁用所有富文本格式化。

### 相关链接

- [prx chat](#agent) — 轻量级单轮交互
- [LLM 提供商](/zh/prx/providers/) — 支持的提供商列表
- [工具](/zh/prx/tools/) — 内置工具文档
- [记忆系统](/zh/prx/memory/) — 会话记忆与持久化

---

## prx daemon {#daemon}

启动 PRX 长运行守护进程。这是生产环境和持久运行推荐的启动方式，会同时启动以下组件：

- **Gateway 网关** — Axum HTTP/WebSocket 服务器，接收 webhook 和 WebSocket 连接
- **Channels 渠道** — 所有已配置的消息渠道（Telegram/Discord/Slack 等）
- **Heartbeat 心跳** — 系统健康监控
- **Scheduler 调度器** — Cron 定时任务执行引擎

### 用法

```bash
prx daemon [OPTIONS]
```

### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--port <PORT>` | `-p` | 配置文件 `gateway.port` | 网关监听端口，设为 `0` 使用随机可用端口 |
| `--host <HOST>` | — | 配置文件 `gateway.host` | 网关绑定地址 |

### 示例

#### 使用配置默认值启动

```bash
prx daemon
```

#### 指定端口

```bash
prx daemon -p 9090
```

#### 仅监听本地

```bash
prx daemon --host 127.0.0.1
```

#### 绑定到所有接口

```bash
prx daemon --host 0.0.0.0 -p 8080
```

#### 后台运行（配合 nohup）

```bash
nohup prx daemon > /var/log/prx.log 2>&1 &
```

推荐使用 `prx service install` 注册为系统服务，而非手动后台运行。

### 生产部署

#### 注册为系统服务

```bash
# 安装 systemd/launchd 服务单元
prx service install

# 启动服务
prx service start

# 查看状态
prx service status
```

注册为系统服务后，守护进程会在系统启动时自动运行，并在崩溃时自动重启。

#### 运行流程

```
prx daemon
  |
  +-- 加载配置 (config.toml + config.d/*.toml)
  +-- 应用环境变量覆盖
  +-- 启动 Gateway (HTTP/WS)
  +-- 启动所有已配置的 Channels
  +-- 启动 Heartbeat 监控
  +-- 启动 Cron 调度器
  +-- 进入事件循环（持续运行）
```

#### 配置热重载

守护进程支持配置文件热重载。修改 `config.toml` 后，变更会被自动检测并应用，无需重启进程。底层使用 `arc-swap` + 文件系统监听实现。

### 与 prx gateway 的区别

| 特性 | `prx daemon` | `prx gateway` |
|------|-------------|---------------|
| HTTP/WS 网关 | 包含 | 包含 |
| 消息渠道 | 全部启动 | 不启动 |
| 心跳监控 | 包含 | 不包含 |
| 定时调度 | 包含 | 不包含 |
| 适用场景 | 生产/持久运行 | 仅需 HTTP API |

### 相关链接

- [prx gateway](#gateway) — 独立网关模式
- [prx service](#service) — 系统服务管理
- [prx channel](#channel) — 渠道管理
- [prx cron](#cron) — 定时任务
- [配置参考](/zh/prx/config/) — 完整配置文档

---

## prx gateway {#gateway}

启动独立的 HTTP/WebSocket 网关服务器。基于 Axum 构建，接收外部 webhook 事件和 WebSocket 连接。

与 `prx daemon` 不同，`prx gateway` 仅启动网关服务器，不启动消息渠道、心跳监控和定时调度。适合只需要 HTTP API 端点的场景。

### 用法

```bash
prx gateway [OPTIONS]
```

### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--port <PORT>` | `-p` | 配置文件 `gateway.port` | 监听端口，设为 `0` 使用随机可用端口 |
| `--host <HOST>` | — | 配置文件 `gateway.host` | 绑定地址 |

### 示例

#### 使用配置默认值

```bash
prx gateway
```

#### 指定端口

```bash
prx gateway -p 8080
```

#### 绑定到所有接口

```bash
prx gateway --host 0.0.0.0
```

#### 随机端口（用于测试）

```bash
prx gateway -p 0
```

启动时日志会输出实际分配的端口号。

### 网关功能

Gateway 提供以下端点类型：

- **Webhook 接收** — 接收来自 Telegram/Discord/Slack 等平台的 webhook 推送
- **WebSocket** — 双向实时通信，用于 Web Console 等客户端
- **REST API** — Agent 交互、状态查询等 HTTP 接口
- **健康检查** — 用于负载均衡器和监控系统探测

### 反向代理配置

生产环境建议在 Gateway 前放置反向代理（Caddy/Nginx/Traefik）处理 TLS。

#### Caddy 示例

```
prx.example.com {
    reverse_proxy localhost:8080
}
```

#### Nginx 示例

```nginx
server {
    listen 443 ssl;
    server_name prx.example.com;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

注意：WebSocket 需要 `Upgrade` 和 `Connection` 头转发。

### 相关链接

- [prx daemon](#daemon) — 完整守护进程（包含网关）
- [prx channel](#channel) — 渠道管理
- [安全](/zh/prx/security/) — 策略引擎与访问控制

---

## prx channel {#channel}

管理 PRX 的消息渠道。渠道是连接 PRX 到各消息平台（Telegram/Discord/Slack/WhatsApp/Matrix/iMessage/Email 等）的桥梁。

### 用法

```bash
prx channel <COMMAND>
```

### 子命令

| 子命令 | 说明 |
|--------|------|
| `list` | 列出所有已配置的渠道 |
| `start` | 启动所有已配置的渠道 |
| `doctor` | 对所有已配置的渠道运行健康检查 |
| `add <TYPE> <CONFIG>` | 添加新渠道 |
| `remove <NAME>` | 删除指定渠道 |
| `bind-telegram <IDENTITY>` | 将 Telegram 身份绑定到允许列表 |

### prx channel list

列出所有已配置的渠道及其状态。

```bash
prx channel list
```

### prx channel start

启动所有已配置的渠道连接。通常不需要手动调用，`prx daemon` 会自动启动所有渠道。

```bash
prx channel start
```

### prx channel doctor

对所有已配置的渠道运行健康检查，验证 Token 有效性、网络连通性等。

```bash
prx channel doctor
```

### prx channel add

添加新的消息渠道。

```bash
prx channel add <TYPE> <CONFIG>
```

#### 参数

| 参数 | 说明 |
|------|------|
| `TYPE` | 渠道类型：telegram/discord/slack/whatsapp/matrix/imessage/email |
| `CONFIG` | JSON 格式的渠道配置 |

#### 示例

##### 添加 Telegram 渠道

```bash
prx channel add telegram '{"bot_token":"123456:ABC-DEF","name":"my-bot"}'
```

##### 添加 Discord 渠道

```bash
prx channel add discord '{"bot_token":"MTIz...","name":"my-discord-bot"}'
```

##### 添加 Slack 渠道

```bash
prx channel add slack '{"bot_token":"xoxb-...","app_token":"xapp-...","name":"my-slack-bot"}'
```

### prx channel remove

删除已配置的渠道。

```bash
prx channel remove <NAME>
```

#### 示例

```bash
prx channel remove my-bot
```

### prx channel bind-telegram

将 Telegram 用户身份（用户名或数字 ID）添加到允许列表。只有在允许列表中的用户才能与 Bot 交互。

```bash
prx channel bind-telegram <IDENTITY>
```

#### 参数

| 参数 | 说明 |
|------|------|
| `IDENTITY` | Telegram 用户名（不含 `@`）或数字用户 ID |

#### 示例

```bash
# 按用户名绑定
prx channel bind-telegram john_doe

# 按数字 ID 绑定
prx channel bind-telegram 123456789
```

### 支持的渠道类型

| 类型 | 说明 | 配置要点 |
|------|------|----------|
| `telegram` | Telegram Bot | `bot_token` |
| `discord` | Discord Bot | `bot_token` |
| `slack` | Slack App | `bot_token` + `app_token` |
| `whatsapp` | WhatsApp Business | 需 Cloud API 配置 |
| `matrix` | Matrix/Element | homeserver + token |
| `imessage` | iMessage | macOS 专用 |
| `email` | 邮件 | IMAP/SMTP 配置 |

完整渠道配置说明请参阅 [消息渠道](/zh/prx/channels/) 文档。

### 相关链接

- [消息渠道](/zh/prx/channels/) — 19 个渠道的详细配置指南
- [prx daemon](#daemon) — 守护进程（自动启动渠道）
- [prx init](#onboard) — 通过向导配置渠道
- [prx doctor](#doctor) — 系统诊断

---

## prx cron {#cron}

配置和管理定时任务。支持四种调度方式：

- **Cron 表达式** — 标准 5 字段格式（分 时 日 月 周），适合周期性任务
- **一次性定时** (`add-at`) — RFC 3339 时间戳，适合精确时间点任务
- **固定间隔** (`add-every`) — 毫秒间隔，适合心跳/轮询类任务
- **延迟执行** (`once`) — 人类可读的延迟时间（如 30m/2h/1d），适合临时提醒

### 用法

```bash
prx cron <COMMAND>
```

### 子命令

| 子命令 | 说明 |
|--------|------|
| `list` | 列出所有定时任务 |
| `add <EXPR> <CMD>` | 添加 cron 定时任务 |
| `add-at <TIME> <CMD>` | 添加一次性定时任务 |
| `add-every <MS> <CMD>` | 添加固定间隔任务 |
| `once <DELAY> <CMD>` | 添加延迟执行任务 |
| `remove <ID>` | 删除定时任务 |
| `update <ID>` | 更新定时任务 |
| `pause <ID>` | 暂停定时任务 |
| `resume <ID>` | 恢复暂停的任务 |

### prx cron list

列出所有已配置的定时任务及其状态。

```bash
prx cron list
```

### prx cron add

使用 cron 表达式添加周期性定时任务。

```bash
prx cron add <EXPRESSION> <COMMAND> [OPTIONS]
```

#### 参数

| 参数 | 说明 |
|------|------|
| `EXPRESSION` | 标准 5 字段 cron 表达式：`分 时 日 月 周` |
| `COMMAND` | 要执行的命令/消息 |

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--tz <TIMEZONE>` | — | `UTC` | IANA 时区名称（如 `Asia/Shanghai`、`America/New_York`） |

#### 示例

```bash
# 工作日每天上午 9 点发送消息（纽约时间）
prx cron add '0 9 * * 1-5' 'Good morning' --tz America/New_York

# 每 30 分钟检查系统健康
prx cron add '*/30 * * * *' 'Check system health'

# 每天午夜运行备份
prx cron add '0 0 * * *' 'Run daily backup' --tz Asia/Shanghai
```

### prx cron add-at

在指定时间点执行一次性任务。

```bash
prx cron add-at <TIMESTAMP> <COMMAND>
```

#### 参数

| 参数 | 说明 |
|------|------|
| `TIMESTAMP` | RFC 3339 格式的时间戳（如 `2025-01-15T14:00:00Z`） |
| `COMMAND` | 要执行的命令/消息 |

#### 示例

```bash
prx cron add-at 2025-01-15T14:00:00Z 'Send reminder'
```

### prx cron add-every

添加固定间隔重复执行的任务。

```bash
prx cron add-every <INTERVAL_MS> <COMMAND>
```

#### 参数

| 参数 | 说明 |
|------|------|
| `INTERVAL_MS` | 间隔时间（毫秒） |
| `COMMAND` | 要执行的命令/消息 |

#### 示例

```bash
# 每 60 秒（60000 毫秒）发送心跳
prx cron add-every 60000 'Ping heartbeat'

# 每 5 分钟检查一次
prx cron add-every 300000 'Check status'
```

### prx cron once

延迟指定时间后执行一次性任务。

```bash
prx cron once <DELAY> <COMMAND>
```

#### 参数

| 参数 | 说明 |
|------|------|
| `DELAY` | 人类可读的延迟时间，如 `30m`（30 分钟）、`2h`（2 小时）、`1d`（1 天） |
| `COMMAND` | 要执行的命令/消息 |

#### 示例

```bash
# 30 分钟后运行备份
prx cron once 30m 'Run backup in 30 minutes'

# 2 小时后发送提醒
prx cron once 2h 'Meeting reminder'
```

### prx cron remove

删除指定的定时任务。

```bash
prx cron remove <ID>
```

### prx cron update

更新已有定时任务的配置。所有选项均为可选，仅更新指定的字段。

```bash
prx cron update <ID> [OPTIONS]
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--expression <EXPR>` | — | — | 新的 cron 表达式 |
| `--tz <TIMEZONE>` | — | — | 新的 IANA 时区 |
| `--command <CMD>` | — | — | 新的执行命令 |
| `--name <NAME>` | — | — | 新的任务名称 |

#### 示例

```bash
# 修改 cron 表达式和时区
prx cron update task-abc --expression '0 8 * * *' --tz Europe/London

# 仅修改命令
prx cron update task-abc --command 'Updated health check'
```

### prx cron pause / resume

暂停或恢复指定的定时任务。

```bash
prx cron pause <ID>
prx cron resume <ID>
```

暂停后任务不会触发，直到调用 `resume` 恢复。

### Cron 表达式格式

使用标准 5 字段格式：

```
┌───────── 分 (0-59)
│ ┌─────── 时 (0-23)
│ │ ┌───── 日 (1-31)
│ │ │ ┌─── 月 (1-12)
│ │ │ │ ┌─ 周 (0-7, 0 和 7 均为周日)
│ │ │ │ │
* * * * *
```

常用示例：

| 表达式 | 含义 |
|--------|------|
| `*/5 * * * *` | 每 5 分钟 |
| `0 * * * *` | 每小时整点 |
| `0 9 * * 1-5` | 工作日每天 9:00 |
| `0 0 1 * *` | 每月 1 日午夜 |
| `30 2 * * 0` | 每周日 2:30 |

### 相关链接

- [prx daemon](#daemon) — 守护进程（自动运行调度器）
- [工具](/zh/prx/tools/) — 定时任务可调用的工具

---

## prx evolution {#evolution}

自进化仪表盘和操作入口。PRX 的三层自进化系统包括：

- **L1 记忆进化** — 自动整理、归纳和优化长期记忆
- **L2 提示词进化** — 根据对话效果自动调优系统提示词
- **L3 策略进化** — 自主发现并优化行为策略，带安全回滚

### 用法

```bash
prx evolution [--json] <COMMAND>
```

### 全局选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--json` | — | `false` | 输出机器可读的 JSON 格式 |

### 子命令

| 子命令 | 说明 |
|--------|------|
| `status` | 显示进化运行时状态仪表盘 |
| `history` | 显示进化历史记录 |
| `digest` | 显示指定日期的每日摘要 |
| `config` | 显示当前进化配置 |
| `trigger` | 手动触发一次进化循环 |

### prx evolution status

显示进化系统的运行时状态，包括运行模式、数据进度、最近的进化循环、熔断器状态和层冻结状态。

```bash
prx evolution status
```

输出包含：

- **Mode** — 当前运行模式
- **DecisionLog** — 决策日志数量 / 阈值
- **MemoryAccess** — 记忆访问日志数量 / 阈值
- **CircuitBreaker** — 熔断器状态（Closed/Open/HalfOpen）
- **Recent Cycles** — 最近 3 次进化循环的时间、层级、变更类型和结果
- **Layer Freeze** — 各层是否处于冻结状态

#### JSON 输出

```bash
prx evolution status --json
```

### prx evolution history

显示进化历史记录，从 JSONL 日志中读取。

```bash
prx evolution history [OPTIONS]
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--limit <N>` | — | `20` | 最多显示的记录数 |

#### 示例

```bash
# 显示最近 20 条记录（默认）
prx evolution history

# 显示最近 50 条
prx evolution history --limit 50

# JSON 格式输出
prx evolution history --json
```

### prx evolution digest

显示指定日期的每日进化摘要。

```bash
prx evolution digest [OPTIONS]
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--date <YYYY-MM-DD>` | — | 今天 (UTC) | 目标日期 |

#### 示例

```bash
# 查看今天的摘要
prx evolution digest

# 查看指定日期
prx evolution digest --date 2025-03-15
```

### prx evolution config

显示当前解析后的进化配置（来自 `evolution_config.toml`）。

```bash
prx evolution config
```

配置文件查找顺序：

1. 环境变量 `PRX_EVOLUTION_CONFIG` 指定的路径
2. `<workspace>/evolution_config.toml`
3. `./evolution_config.toml`
4. `./config/evolution_config.toml`

如果配置文件不存在，显示默认配置。

### prx evolution trigger

手动触发一次进化循环。

```bash
prx evolution trigger [OPTIONS]
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--layer <LAYER>` | — | `L1` | 进化层级：`L1`（记忆）/ `L2`（提示词）/ `L3`（策略） |

#### 示例

```bash
# 触发 L1 记忆进化（默认）
prx evolution trigger

# 触发 L2 提示词进化
prx evolution trigger --layer L2

# 触发 L3 策略进化并输出 JSON
prx evolution trigger --layer L3 --json
```

触发后输出包含：

- **config** — 使用的配置文件路径
- **layer** — 执行的进化层级
- **id** — 实验 ID
- **shadow** — 是否在影子模式下运行
- **rolled** — 是否发生了回滚
- **errors** — 错误信息（如有）

### 安全机制

#### 熔断器

当连续进化失败次数达到阈值时，熔断器自动打开（Open），冻结所有进化层。冷却时间过后进入半开（HalfOpen）状态，允许试探性进化。

#### 回滚

每次进化变更都会记录快照。如果变更导致回归（Regressed），系统会自动回滚到变更前的状态。

#### 影子模式

新的进化变更可以先在影子模式下运行，评估效果后再正式应用。

### 相关链接

- [自进化系统](/zh/prx/self-evolution/) — L1/L2/L3 三层自进化详解
- [prx daemon](#daemon) — 守护进程（自动运行进化循环）
- [配置参考](/zh/prx/config/) — evolution_config.toml 配置项

---

## prx auth {#auth}

管理提供商的认证配置文件（auth profiles）。支持 OAuth 设备码流程、浏览器回调流程和手动 Token 粘贴。每个提供商可以有多个认证配置文件，通过 `use` 切换活跃配置。

### 用法

```bash
prx auth <COMMAND>
```

### 子命令

| 子命令 | 说明 |
|--------|------|
| `login` | 启动 OAuth 登录流程 |
| `paste-redirect` | 粘贴 OAuth 回调 URL 完成登录 |
| `paste-token` | 粘贴 API Token 或授权令牌 |
| `setup-token` | 交互式粘贴令牌（`paste-token` 的别名） |
| `refresh` | 刷新 OAuth 访问令牌 |
| `logout` | 删除认证配置文件 |
| `use` | 切换活跃的认证配置文件 |
| `list` | 列出所有认证配置文件 |
| `status` | 显示认证状态和令牌过期信息 |

### prx auth login

启动 OAuth 登录流程。目前支持 OpenAI Codex 提供商。

```bash
prx auth login --provider <PROVIDER> [OPTIONS]
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--provider <NAME>` | — | **必填** | 提供商名称（目前仅支持 `openai-codex`） |
| `--profile <NAME>` | — | `default` | 认证配置文件名称 |
| `--device-code` | — | `false` | 使用 OAuth 设备码流程（无需浏览器回调） |

#### 示例

##### 浏览器回调流程（默认）

```bash
prx auth login --provider openai-codex
```

命令会：
1. 生成 PKCE 授权 URL 并打印
2. 在 `http://localhost:1455/auth/callback` 等待回调
3. 交换授权码为访问令牌
4. 保存并激活配置文件

##### 设备码流程

```bash
prx auth login --provider openai-codex --device-code
```

适合无法接收回调的环境（如 SSH 远程终端）。命令会显示设备码和验证 URL，在浏览器中完成授权后自动获取令牌。

##### 指定配置文件名称

```bash
prx auth login --provider openai-codex --profile work
```

### prx auth paste-redirect

当浏览器回调捕获失败时，手动粘贴重定向 URL 或授权码完成 OAuth 流程。

```bash
prx auth paste-redirect --provider <PROVIDER> [OPTIONS]
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--provider <NAME>` | — | **必填** | 提供商名称 |
| `--profile <NAME>` | — | `default` | 配置文件名称 |
| `--input <URL_OR_CODE>` | — | — | 重定向 URL 或授权码（省略时交互式输入） |

#### 示例

```bash
prx auth paste-redirect --provider openai-codex --input "http://localhost:1455/auth/callback?code=abc123&state=xyz"
```

### prx auth paste-token

直接粘贴 API Token 或授权令牌。适用于不使用 OAuth 的提供商（如 Anthropic）。

```bash
prx auth paste-token --provider <PROVIDER> [OPTIONS]
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--provider <NAME>` | — | **必填** | 提供商名称 |
| `--profile <NAME>` | — | `default` | 配置文件名称 |
| `--token <VALUE>` | — | — | Token 值（省略时交互式隐藏输入） |
| `--auth-kind <KIND>` | — | 自动检测 | 认证类型：`authorization` 或 `api-key` |

#### 示例

```bash
# 交互式输入（推荐，Token 不会出现在 shell 历史中）
prx auth paste-token --provider anthropic

# 直接传入
prx auth paste-token --provider anthropic --token sk-ant-xxxx
```

### prx auth setup-token

`paste-token` 的别名，默认使用 `authorization` 类型。适合 Anthropic 订阅认证场景。

```bash
prx auth setup-token --provider <PROVIDER> [OPTIONS]
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--provider <NAME>` | — | **必填** | 提供商名称 |
| `--profile <NAME>` | — | `default` | 配置文件名称 |

### prx auth refresh

使用 refresh token 刷新访问令牌。

```bash
prx auth refresh --provider <PROVIDER> [OPTIONS]
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--provider <NAME>` | — | **必填** | 提供商名称（目前仅支持 `openai-codex`） |
| `--profile <NAME>` | — | — | 配置文件名称或 ID |

#### 示例

```bash
prx auth refresh --provider openai-codex
prx auth refresh --provider openai-codex --profile work
```

### prx auth logout

删除指定的认证配置文件。

```bash
prx auth logout --provider <PROVIDER> [OPTIONS]
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--provider <NAME>` | — | **必填** | 提供商名称 |
| `--profile <NAME>` | — | `default` | 配置文件名称 |

#### 示例

```bash
prx auth logout --provider openai-codex
prx auth logout --provider anthropic --profile work
```

### prx auth use

切换某个提供商的活跃认证配置文件。

```bash
prx auth use --provider <PROVIDER> --profile <NAME>
```

#### 示例

```bash
prx auth use --provider openai-codex --profile work
```

### prx auth list

列出所有认证配置文件。活跃的配置文件前会显示 `*` 标记。

```bash
prx auth list
```

### prx auth status

显示所有认证配置文件的详细状态，包括认证类型、账户 ID 和令牌过期时间。

```bash
prx auth status
```

### 安全说明

- 认证令牌使用 ChaCha20 加密存储在本地，文件权限设为 `0600`（仅所有者可读写）
- 交互式输入令牌时使用密码模式，输入不会回显在终端
- 建议避免在命令行中直接传入 `--token` 参数，因为 Token 会记录在 shell 历史中

### 相关链接

- [LLM 提供商](/zh/prx/providers/) — 支持的提供商列表
- [安全](/zh/prx/security/) — 密钥管理与加密
- [prx init](#onboard) — 安装向导（含认证配置）

---

## prx config {#config}

管理 PRX 配置文件。支持导出完整的 JSON Schema、将单一配置文件拆分为模块化片段，以及将片段合并回单一文件。

### 用法

```bash
prx config <COMMAND>
```

### 子命令

| 子命令 | 说明 |
|--------|------|
| `schema` | 将完整的配置 JSON Schema 输出到 stdout |
| `split` | 将 config.toml 拆分为 config.d/*.toml 片段文件 |
| `merge` | 将 config.d/*.toml 片段合并回单一 config.toml |

### prx config schema

输出 PRX 配置文件的完整 JSON Schema。Schema 文档化了每个可用的配置键、类型和默认值。

```bash
prx config schema
```

#### 示例

```bash
# 打印到终端
prx config schema

# 保存为文件
prx config schema > schema.json

# 配合 jq 查看特定字段
prx config schema | jq '.properties.gateway'
```

输出的 JSON Schema 可用于编辑器的自动补全和校验（如 VS Code + TOML 插件）。

### prx config split

将单一的 `config.toml` 文件拆分为 `config.d/` 目录下的多个 TOML 片段文件。每个顶级配置节（如 `gateway`、`memory`、`autonomy`）会生成一个独立文件。

```bash
prx config split [OPTIONS]
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--dry-run` | — | `false` | 仅预览生成的文件内容，不实际写入 |

#### 示例

```bash
# 预览拆分结果
prx config split --dry-run

# 执行拆分
prx config split
```

拆分后的目录结构示例：

```
~/.openprx/
  config.toml          # 保留基础配置
  config.d/
    gateway.toml       # 网关配置
    memory.toml        # 记忆配置
    autonomy.toml      # 自治/安全配置
    channels.toml      # 渠道配置
    ...
```

#### 使用场景

- **团队协作** — 不同成员管理不同的配置片段
- **版本控制** — 更细粒度的 diff 和合并
- **环境差异** — 通过替换特定片段适配不同环境

### prx config merge

将 `config.d/` 目录下的所有 TOML 片段文件合并回单一的 `config.toml`。

```bash
prx config merge
```

#### 示例

```bash
prx config merge
```

合并完成后输出目标文件路径。

### 配置加载顺序

PRX 加载配置的优先级（从低到高）：

1. 内置默认值
2. `config.toml` 主配置文件
3. `config.d/*.toml` 片段文件（按文件名字母顺序）
4. 环境变量覆盖

### 相关链接

- [配置参考](/zh/prx/config/) — 完整配置项文档
- [prx init](#onboard) — 通过向导生成初始配置
- [prx doctor](#doctor) — 配置健康检查

---

## prx doctor {#doctor}

运行系统诊断检查。不带子命令时执行全局诊断；使用 `models` 子命令可专门检查模型可用性。

### 用法

```bash
prx doctor [COMMAND]
```

### 子命令

| 子命令 | 说明 |
|--------|------|
| （无） | 运行全局诊断检查 |
| `models` | 探测各提供商的模型目录并报告可用性 |

### prx doctor（全局诊断）

运行全面的系统诊断，包括：

- 配置文件完整性检查
- 守护进程状态
- 调度器状态
- 渠道连接健康度
- 记忆后端连通性
- 依赖项检查

```bash
prx doctor
```

### prx doctor models

探测各 LLM 提供商的模型目录，报告每个模型的可用性状态。

```bash
prx doctor models [OPTIONS]
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--provider <NAME>` | — | 所有提供商 | 仅探测指定提供商 |
| `--use-cache` | — | `false` | 优先使用已缓存的目录（跳过实时刷新） |

#### 示例

```bash
# 探测所有已配置提供商的模型
prx doctor models

# 仅探测 Anthropic
prx doctor models --provider anthropic

# 使用缓存（更快，但可能不是最新）
prx doctor models --use-cache
```

#### 输出说明

`prx doctor models` 会为每个提供商列出：

- 提供商名称和 API 端点
- 可用模型列表
- 每个模型的状态（available/unavailable/rate-limited）
- 缓存时间（如使用缓存）

### 典型工作流

```bash
# 1. 运行全局诊断
prx doctor

# 2. 如果模型相关问题，深入检查
prx doctor models

# 3. 如果渠道相关问题，使用渠道诊断
prx channel doctor

# 4. 如果仍有问题，查看详细日志
RUST_LOG=debug prx doctor
```

### 相关链接

- [prx channel doctor](#channel) — 渠道健康检查
- [prx status](#prx-status) — 系统状态概览
- [故障排除](/zh/prx/troubleshooting/) — 常见问题排查指南

---

## prx service {#service}

管理 OS 系统服务的生命周期。将 PRX 守护进程注册为 systemd（Linux）、launchd（macOS）或 OpenRC（Alpine/Gentoo）用户服务，实现开机自启动和崩溃自动重启。

### 用法

```bash
prx service [OPTIONS] <COMMAND>
```

### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--service-init <TYPE>` | — | `auto` | 初始化系统类型：`auto`（自动检测）、`systemd`、`openrc` |

### 子命令

| 子命令 | 说明 |
|--------|------|
| `install` | 安装服务单元文件，注册开机自启和自动重启 |
| `start` | 启动守护进程服务 |
| `stop` | 停止守护进程服务 |
| `restart` | 重启守护进程服务以应用最新配置 |
| `status` | 查看守护进程服务状态 |
| `uninstall` | 卸载服务单元文件 |

### prx service install

安装系统服务单元文件。安装后守护进程会在系统启动时自动运行。

```bash
prx service install
```

#### 各平台行为

**Linux (systemd)**：
- 生成 `~/.config/systemd/user/prx.service` 用户服务文件
- 启用 `loginctl enable-linger` 确保用户登出后服务继续运行
- 配置 `Restart=always` 实现崩溃自动重启

**Linux (OpenRC)**：
- 生成适用于 OpenRC 的 init 脚本

**macOS (launchd)**：
- 生成 `~/Library/LaunchAgents/dev.prx.daemon.plist` 文件
- 配置 `KeepAlive` 实现自动重启

### prx service start

启动守护进程服务。

```bash
prx service start
```

### prx service stop

停止守护进程服务。

```bash
prx service stop
```

### prx service restart

重启守护进程服务。修改配置后使用此命令使变更生效。

```bash
prx service restart
```

虽然 `prx daemon` 支持配置热重载，但某些底层变更（如网关绑定地址变更）仍需要完整重启。

### prx service status

查看当前守护进程服务的运行状态。

```bash
prx service status
```

### prx service uninstall

卸载服务单元文件，取消开机自启。

```bash
prx service uninstall
```

### 示例工作流

```bash
# 1. 完成初始配置
prx init --api-key sk-xxxx --provider openrouter

# 2. 安装为系统服务
prx service install

# 3. 启动服务
prx service start

# 4. 检查状态
prx service status

# 5. 修改配置后重启
prx service restart

# 6. 不再需要时卸载
prx service stop
prx service uninstall
```

### 强制指定初始化系统

自动检测通常能正确识别当前系统，但在容器或特殊环境中可能需要手动指定：

```bash
# 强制使用 systemd
prx service --service-init systemd install

# 强制使用 OpenRC
prx service --service-init openrc install
```

### 相关链接

- [prx daemon](#daemon) — 守护进程详解
- [安装指南](/zh/prx/getting-started/installation) — 安装 PRX
- [配置参考](/zh/prx/config/) — 配置文件说明

---

## prx skills {#skills}

管理用户自定义技能（Skills）。技能是可复用的能力单元，扩展 Agent 的行为和知识。

### 用法

```bash
prx skills <COMMAND>
```

### 子命令

| 子命令 | 说明 |
|--------|------|
| `list` | 列出所有已安装的技能 |
| `install <SOURCE>` | 从 Git URL 或本地路径安装技能 |
| `remove <NAME>` | 删除已安装的技能 |

### prx skills list

列出所有已安装的技能及其状态信息。

```bash
prx skills list
```

### prx skills install

从 Git 仓库（HTTPS/SSH）或本地路径安装技能。

```bash
prx skills install <SOURCE>
```

#### 参数

| 参数 | 说明 |
|------|------|
| `SOURCE` | Git URL（HTTPS 或 SSH）或本地目录路径 |

#### 示例

##### 从 HTTPS Git 仓库安装

```bash
prx skills install https://github.com/sylvode/skill-web-search.git
```

##### 从 SSH Git 仓库安装

```bash
prx skills install git@github.com:prx/skill-code-review.git
```

##### 从本地路径安装

```bash
prx skills install /path/to/my-custom-skill
```

### prx skills remove

删除已安装的技能。

```bash
prx skills remove <NAME>
```

#### 参数

| 参数 | 说明 |
|------|------|
| `NAME` | 技能名称（通过 `prx skills list` 查看） |

#### 示例

```bash
prx skills remove web-search
```

### 技能与插件的区别

| 特性 | 技能（Skills） | 插件（Plugins） |
|------|---------------|-----------------|
| 运行方式 | 脚本/配置 | WASM 沙箱 |
| 安装来源 | Git/本地路径 | 编译的 .wasm 文件 |
| 安全隔离 | 依赖文件系统权限 | WASM 沙箱隔离 |
| 开发难度 | 低（配置/脚本） | 中（需编译为 WASM） |
| 适用场景 | 自定义工作流/提示词 | 高安全性/高性能扩展 |

### 相关链接

- [插件 (WASM)](/zh/prx/plugins/) — WebAssembly 插件开发指南
- [工具](/zh/prx/tools/) — 内置工具文档
- [prx chat](#agent) — Agent 交互（使用已安装的技能）
