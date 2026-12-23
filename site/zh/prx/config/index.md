---
title: 配置概述
description: PRX 配置系统：TOML 文件结构、配置节、编辑方式与热重载。
---
# 配置概述

PRX 使用 TOML 格式的配置文件管理所有运行时行为。配置系统支持分层加载、环境变量覆盖、密钥加密存储和运行时热重载。

## 配置文件位置

PRX 的配置文件存储在用户目录下：

```
~/.openprx/
  config.toml          # 主配置文件
  workspace/           # 工作区目录（记忆、日志等）
  active_workspace.toml # 活跃工作区指针（可选）
```

**解析优先级（从高到低；为兼容旧版，PRX 保留 `~/.openprx` 目录与 `OPENPRX_*` 环境变量）：**

1. 全局选项 `--config-dir <path>`
2. `OPENPRX_CONFIG_DIR` 环境变量 - 完全覆盖配置目录
3. `OPENPRX_WORKSPACE` 环境变量 - 指定工作区路径
4. `active_workspace.toml` 标记文件 - 持久化的工作区切换
5. `~/.openprx/config.toml` - 默认位置

## TOML 格式说明

PRX 使用 [TOML v1.0](https://toml.io/cn/) 作为配置格式。TOML 语法简洁、类型明确，适合机器解析和人工编辑。

```toml
# 字符串
default_provider = "anthropic"

# 数值
default_temperature = 0.7

# 布尔值
[router]
enabled = true

# 数组
[channels_config.telegram]
allowed_users = ["12345678", "username"]

# 嵌套表
[memory]
backend = "sqlite"
auto_save = true
```

## 主要配置节

PRX 配置文件由以下主要节组成：

| 配置节 | 说明 | 文档 |
|--------|------|------|
| 顶层字段 | `default_provider`、`default_model`、`default_temperature`、`api_key` | [完整参考](/zh/prx/config/reference) |
| `[gateway]` | 网关服务器：主机、端口、配对认证、速率限制 | [完整参考](/zh/prx/config/reference#gateway) |
| `[channels_config]` | 消息渠道：Ramflux E2EE、Telegram、Discord、Slack、WhatsApp 等 | [完整参考](/zh/prx/config/reference#channels-config) |
| `[channels_config.ramflux]` | 本地 Ramflux E2EE 桥接（`max_bot_hops`、`encrypt_at_rest`、A2UI 限制） | [消息渠道](/zh/prx/channels/) |
| `[tool_tiering]` | 1M 上下文延迟工具加载（`defer_unlisted`、`always_include`、`always_exclude`、`channel_exclude`） | [工具概览](/zh/prx/tools/) |
| `[decision_engine]` | 顾问决策引擎（默认 `enabled = false`，取代已退役的 `[causal_tree]`） | [完整参考](/zh/prx/config/reference) |
| `[memory]` | 记忆后端：SQLite/Markdown/PostgreSQL、嵌入向量、清理策略 | [完整参考](/zh/prx/config/reference#memory) |
| `[router]` | LLM 路由器：启发式权重、KNN、Automix | [完整参考](/zh/prx/config/reference#router) |
| `[security]` | 安全策略：沙箱、资源限制、审计日志、工具策略 | [完整参考](/zh/prx/config/reference#security) |
| `[observability]` | 可观测性：日志、Prometheus、OpenTelemetry | [完整参考](/zh/prx/config/reference#observability) |
| `[mcp]` | Model Context Protocol：外部 MCP 服务器集成 | [完整参考](/zh/prx/config/reference#mcp) |
| `[browser]` | 浏览器自动化：后端选择、域名白名单 | [完整参考](/zh/prx/config/reference#browser) |
| `[web_search]` | 网页搜索：搜索引擎、结果数量限制 | [完整参考](/zh/prx/config/reference#web-search) |
| `[xin]` | 心 - 自主任务引擎：定时调度、并发控制 | [完整参考](/zh/prx/config/reference#xin) |
| `[agent]` | Agent 运行时：工具迭代上限、历史消息、并行执行 | [完整参考](/zh/prx/config/reference#agent) |
| `[autonomy]` | 自主权控制：作用域规则、工具白/黑名单 | [完整参考](/zh/prx/config/reference#autonomy) |
| `[reliability]` | 可靠性：重试次数、备用提供商链 | [完整参考](/zh/prx/config/reference#reliability) |
| `[cost]` | 成本控制：预算上限、费用追踪 | [完整参考](/zh/prx/config/reference#cost) |
| `[proxy]` | 代理设置：HTTP/HTTPS/SOCKS5 出站代理 | [完整参考](/zh/prx/config/reference#proxy) |

## 编辑方式

### 交互式向导

首次使用推荐通过引导向导完成配置，它会交互式引导你选择提供商、设置 API Key、配置渠道：

```bash
prx init
```

### CLI 命令

使用 `prx config` 子命令查看和修改配置：

```bash
# 查看当前配置
prx config show

# 设置单个字段
prx config set default_provider anthropic
prx config set default_temperature 0.5

# 重载配置（热重载）
prx config reload
```

### 直接编辑

用任意文本编辑器打开配置文件：

```bash
# 使用默认编辑器
$EDITOR ~/.openprx/config.toml

# 或者直接编辑
nano ~/.openprx/config.toml
vim ~/.openprx/config.toml
```

## Schema 导出

PRX 支持导出 JSON Schema，可用于编辑器自动补全和校验：

```bash
prx config schema > prx-schema.json
```

在 VS Code 中配置 TOML 语言服务器（如 Even Better TOML）关联此 Schema，即可获得智能提示。

## 热重载

PRX 支持部分配置项的运行时热重载，无需重启守护进程。修改 `config.toml` 后，通过以下方式触发重载：

```bash
prx config reload
```

或让 Agent 调用内置的 `config_reload` 工具。

**可热重载的配置项：**
- `default_temperature`
- `agent.*`（工具迭代上限、历史消息、并行工具、上下文压缩等）
- `heartbeat.enabled`、`heartbeat.interval_minutes`
- `cron.enabled`、`cron.max_run_history`
- `web_search.enabled`、`web_search.max_results`

**需要重启的配置项：**
- `api_key`、`api_url`、`default_provider`、`default_model`
- `channels_config`（所有消息渠道配置）
- `memory`、`storage`（后端切换）
- `autonomy`（安全策略）
- `gateway.host`、`gateway.port`

详见 [热重载](#hot-reload) 和 [环境变量](#environment)。

## 密钥加密

PRX 使用 ChaCha20-Poly1305 对配置文件中的敏感字段进行加密存储：

```toml
[secrets]
encrypt = true
```

启用后，`api_key`、`bot_token` 等敏感字段在写入 `config.toml` 时会自动加密，运行时自动解密。密钥文件存储在 `~/.openprx/` 目录下。

## 最小配置示例

以下是一个最小可用的配置文件：

```toml
default_provider = "anthropic"
default_model = "claude-sonnet-4-6"
api_key = "sk-ant-..."

[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["your_telegram_id"]
```

这将启动一个连接 Anthropic Claude 的 Telegram 机器人。

---

## 热重载 {#hot-reload}

PRX 支持在不重启守护进程的情况下动态更新部分配置项。配置变更通过原子存储（ArcSwap）生效，无需加锁，对运行中的请求无影响。

### 触发方式

#### CLI 命令

```bash
prx config reload
```

#### Agent 工具调用

PRX 内置 `config_reload` 工具，Agent 可以在对话中自动触发配置重载：

```
用户: 把温度调到 0.3
Agent: [调用 config_reload 工具]
       配置已重载，temperature: 0.70 -> 0.30
```

#### 工作流程

```
修改 config.toml → 触发 reload → 读取并解析文件
  → 校验 TOML 格式 → 对比差异 → 原子更新内存中的配置
  → 返回变更列表
```

### 可热重载的配置项

以下配置修改后，执行 `prx config reload` 即可**立即生效**，无需重启：

#### 模型参数

| 配置项 | 说明 |
|--------|------|
| `default_temperature` | 模型温度参数 |

#### Agent 运行时 (`[agent]`)

| 配置项 | 说明 |
|--------|------|
| `agent.max_tool_iterations` | 单轮最大工具调用迭代数 |
| `agent.max_history_messages` | 上下文中保留的最大历史消息数 |
| `agent.parallel_tools` | 是否启用并行工具执行 |
| `agent.compact_context` | 是否启用上下文压缩 |
| `agent.read_only_tool_concurrency_window` | 只读工具并发窗口大小 |
| `agent.read_only_tool_timeout_secs` | 只读工具超时时间 |
| `agent.priority_scheduling_enabled` | 优先级调度开关 |
| `agent.low_priority_tools` | 低优先级工具列表 |
| `agent.concurrency_kill_switch_force_serial` | 并发紧急熔断开关 |
| `agent.concurrency_rollout_stage` | 并发滚动发布阶段 |
| `agent.concurrency_rollout_sample_percent` | 滚动发布采样百分比 |
| `agent.concurrency_rollout_channels` | 滚动发布渠道列表 |
| `agent.concurrency_auto_rollback_enabled` | 自动回滚开关 |
| `agent.concurrency_rollback_timeout_rate_threshold` | 超时率回滚阈值 |
| `agent.concurrency_rollback_cancel_rate_threshold` | 取消率回滚阈值 |
| `agent.concurrency_rollback_error_rate_threshold` | 错误率回滚阈值 |

#### 心跳 (`[heartbeat]`)

| 配置项 | 说明 |
|--------|------|
| `heartbeat.enabled` | 心跳检测开关 |
| `heartbeat.interval_minutes` | 心跳间隔（分钟） |

#### 定时任务 (`[cron]`)

| 配置项 | 说明 |
|--------|------|
| `cron.enabled` | 定时任务开关 |
| `cron.max_run_history` | 最大运行历史记录数 |

#### 网页搜索 (`[web_search]`)

| 配置项 | 说明 |
|--------|------|
| `web_search.enabled` | 网页搜索工具开关 |
| `web_search.max_results` | 每次搜索最大结果数 |

### 需要重启的配置项

以下配置修改后**必须重启** PRX 才能生效：

#### 提供商与认证

| 配置项 | 原因 |
|--------|------|
| `api_key` | API 客户端在启动时初始化 |
| `api_url` | Base URL 绑定到 HTTP 客户端 |
| `default_provider` | 提供商实例在启动时创建 |
| `default_model` | 模型选择与提供商实例绑定 |

#### 消息渠道

| 配置项 | 原因 |
|--------|------|
| `channels_config.*` | 渠道连接（WebSocket、轮询）在启动时建立 |

所有渠道（Telegram、Discord、Slack、Signal、WhatsApp、Matrix、iMessage、Lark、DingTalk 等）的配置变更都需要重启。

#### 记忆与存储

| 配置项 | 原因 |
|--------|------|
| `memory.backend` | 后端切换需要重新初始化数据库连接 |
| `memory.acl_enabled` | ACL 状态在启动时加载，热重载时会忽略此变更 |
| `storage.*` | 存储提供商在启动时初始化 |

#### 安全策略

| 配置项 | 原因 |
|--------|------|
| `autonomy.*` | 安全策略在启动时编译 |

#### 网关绑定

| 配置项 | 原因 |
|--------|------|
| `gateway.host` | TCP 监听地址在启动时绑定 |
| `gateway.port` | TCP 监听端口在启动时绑定 |

::: warning 网关绑定地址和端口无法热重载
修改 `gateway.host` 或 `gateway.port` 后必须完全重启 PRX。这是因为 TCP 监听器在进程启动时绑定，无法在运行时更换。
:::

### 重载行为细节

#### 原子更新

PRX 使用 `ArcSwap` 进行无锁原子配置更新。重载过程中：

1. 异步读取并解析 `config.toml`
2. 逐字段对比新旧配置
3. 保留运行时路径（`config_path`、`workspace_dir`）
4. 通过 `arc_swap::ArcSwap::store()` 原子替换
5. 正在进行的请求继续使用旧配置引用，新请求使用新配置

#### 变更报告

重载完成后，PRX 会报告所有检测到的变更：

```
Config reloaded from `/home/user/.openprx/config.toml`.

Changes applied:
  - temperature: 0.70 -> 0.30
  - agent.max_tool_iterations: 50 -> 100
  - web_search.enabled: false -> true
```

如果没有检测到可热重载的变更，会提示：

```
Config reloaded from `/home/user/.openprx/config.toml` -- no hot-reloadable changes detected.
```

#### 错误处理

- **文件不存在**：返回错误提示，保持当前配置不变
- **TOML 语法错误**：返回解析错误信息，保持当前配置不变
- **配置路径为空**：返回错误，提示配置路径未设置

重载失败不会影响正在运行的服务，当前配置保持不变。

### 典型使用场景

#### 动态调整模型温度

```bash
# 编辑配置
sed -i 's/default_temperature = 0.7/default_temperature = 0.3/' ~/.openprx/config.toml

# 热重载
prx config reload
```

#### 紧急关闭并行工具

如果并行工具执行导致问题，可以通过热重载立即关闭：

```toml
# config.toml
[agent]
parallel_tools = false
concurrency_kill_switch_force_serial = true
```

```bash
prx config reload
```

#### 调整搜索结果数量

```toml
# config.toml
[web_search]
max_results = 10
```

```bash
prx config reload
```

---

## 环境变量 {#environment}

PRX 支持通过环境变量覆盖配置文件中的设置。环境变量的优先级高于 `config.toml` 中的对应值。

### 系统级环境变量

#### 配置目录

| 环境变量 | 说明 | 示例 |
|----------|------|------|
| `OPENPRX_CONFIG_DIR` | 完全覆盖配置目录路径（config.toml 所在目录） | `/opt/prx/config` |
| `OPENPRX_WORKSPACE` | 指定工作区路径（workspace 子目录） | `/data/prx-workspace` |

**解析优先级（从高到低）：**

1. `OPENPRX_CONFIG_DIR` - 最高优先级，完全覆盖
2. `OPENPRX_WORKSPACE` - 指定工作区，配置目录自动推导
3. `active_workspace.toml` - 持久化的工作区切换标记
4. `~/.openprx/` - 默认位置

```bash
# 使用自定义配置目录
export PRX_CONFIG_DIR="/opt/prx/config"

# 或指定工作区
export PRX_WORKSPACE="/data/prx-workspace"
```

#### 通用 API Key

| 环境变量 | 说明 |
|----------|------|
| `PRX_API_KEY` | 覆盖 `config.toml` 中的 `api_key` 字段 |
| `API_KEY` | 备用 API Key 环境变量 |

### 提供商 API Key

每个提供商有对应的环境变量名称。设置后会覆盖 `config.toml` 中配置的 `api_key`：

#### 云端提供商

| 环境变量 | 提供商 | 说明 |
|----------|--------|------|
| `ANTHROPIC_API_KEY` | Anthropic | Claude 系列模型（`sk-ant-...`） |
| `OPENAI_API_KEY` | OpenAI | GPT / o 系列模型（`sk-...`） |
| `GEMINI_API_KEY` | Google Gemini | Gemini 模型（`AIza...`） |
| `GOOGLE_API_KEY` | Google Gemini | `GEMINI_API_KEY` 的别名 |
| `OPENROUTER_API_KEY` | OpenRouter | OpenRouter 聚合路由 |
| `GLM_API_KEY` | 智谱 GLM | GLM-4 系列 |
| `AWS_ACCESS_KEY_ID` | AWS Bedrock | AWS IAM 凭据（配合 `AWS_SECRET_ACCESS_KEY`） |
| `AWS_SECRET_ACCESS_KEY` | AWS Bedrock | AWS IAM 密钥 |

#### 第三方兼容提供商

| 环境变量 | 提供商 | 说明 |
|----------|--------|------|
| `GROQ_API_KEY` | Groq | Groq 推理加速 |
| `MISTRAL_API_KEY` | Mistral | Mistral AI |
| `DEEPSEEK_API_KEY` | DeepSeek | DeepSeek 系列 |
| `XAI_API_KEY` | xAI / Grok | Grok 系列（别名 `grok`） |
| `TOGETHER_API_KEY` | Together AI | Together 推理平台 |
| `FIREWORKS_API_KEY` | Fireworks AI | Fireworks 推理平台 |
| `PERPLEXITY_API_KEY` | Perplexity | Perplexity 搜索增强 |
| `COHERE_API_KEY` | Cohere | Cohere 系列 |
| `NVIDIA_API_KEY` | NVIDIA NIM | NVIDIA NIM 推理 |

#### 中国区提供商

| 环境变量 | 提供商 | 说明 |
|----------|--------|------|
| `DASHSCOPE_API_KEY` | 通义千问 (Qwen) | 阿里云 DashScope |
| `MOONSHOT_API_KEY` | Moonshot / Kimi | Moonshot AI |
| `MINIMAX_API_KEY` | MiniMax | MiniMax 模型 |
| `QIANFAN_API_KEY` | 百度千帆 | 百度千帆平台 |
| `ZAI_API_KEY` | Z.AI (智谱编码) | 智谱编码平台 |

#### 本地提供商

| 环境变量 | 提供商 | 说明 |
|----------|--------|------|
| `OLLAMA_API_KEY` | Ollama | 通常不需要设置（本地无认证） |
| `LLAMACPP_API_KEY` | llama.cpp | 通常不需要设置 |

#### OAuth 相关

| 环境变量 | 说明 |
|----------|------|
| `CLAUDE_CODE_ACCESS_TOKEN` | Claude Code OAuth 访问令牌 |
| `CLAUDE_CODE_REFRESH_TOKEN` | Claude Code OAuth 刷新令牌 |
| `QWEN_OAUTH_TOKEN` | 通义千问 OAuth 令牌 |
| `QWEN_OAUTH_REFRESH_TOKEN` | 通义千问 OAuth 刷新令牌 |
| `QWEN_OAUTH_CLIENT_ID` | 通义千问 OAuth 客户端 ID |
| `MINIMAX_OAUTH_TOKEN` | MiniMax OAuth 令牌 |
| `MINIMAX_OAUTH_REFRESH_TOKEN` | MiniMax OAuth 刷新令牌 |
| `MINIMAX_OAUTH_REGION` | MiniMax OAuth 区域 |
| `MINIMAX_OAUTH_CLIENT_ID` | MiniMax OAuth 客户端 ID |

### 工具相关环境变量

| 环境变量 | 说明 |
|----------|------|
| `BRAVE_API_KEY` | Brave Search API Key（网页搜索使用） |
| `COMPOSIO_API_KEY` | Composio 集成 API Key |

### 在配置文件中使用环境变量

::: info 注意
PRX 当前版本不支持在 `config.toml` 中直接使用 `${VAR_NAME}` 语法进行变量替换。API Key 等敏感信息应通过以下方式管理：

1. **环境变量**（推荐）：设置对应的环境变量，PRX 自动读取
2. **加密存储**：启用 `secrets.encrypt = true`，PRX 自动加密配置文件中的敏感字段
3. **密钥管理器**：通过系统 keychain 或 vault 导出环境变量
:::

### .env 文件支持

你可以在 shell 配置中加载 `.env` 文件，或使用 systemd 服务的 `EnvironmentFile` 指令：

#### Shell 方式

```bash
# ~/.openprx/.env
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
GEMINI_API_KEY=AIza...
BRAVE_API_KEY=BSA...
```

```bash
# 在 ~/.bashrc 或 ~/.zshrc 中加载
set -a
source ~/.openprx/.env
set +a
```

#### systemd 服务方式

```ini
# /etc/systemd/system/prx.service
[Service]
EnvironmentFile=/etc/prx/env
ExecStart=/usr/local/bin/prx daemon
```

```bash
# /etc/prx/env
ANTHROPIC_API_KEY=sk-ant-...
PRX_CONFIG_DIR=/opt/prx/config
```

#### Docker / Podman 方式

```bash
podman run -d \
  --env-file ~/.openprx/.env \
  -v ~/.prx:/home/prx/.prx \
  sylvode/prx:latest daemon
```

### 优先级总结

对于 API Key，优先级从高到低为：

```
环境变量 (如 ANTHROPIC_API_KEY)
  ↓ 如果为空
PRX_API_KEY / API_KEY
  ↓ 如果为空
config.toml 中的 api_key 字段
```

对于配置目录：

```
PRX_CONFIG_DIR
  ↓ 如果未设置
PRX_WORKSPACE
  ↓ 如果未设置
active_workspace.toml 标记
  ↓ 如果不存在
~/.openprx/ (默认)
```

### 安全建议

::: warning 不要将 API Key 提交到版本控制
建议将 `.env` 文件添加到 `.gitignore`，并使用环境变量或加密存储管理敏感凭据。
:::

- 使用 `secrets.encrypt = true` 加密配置文件中的敏感字段
- 在 CI/CD 中使用 secrets manager（如 GitHub Secrets、Vault）注入环境变量
- 生产环境中限制 `config.toml` 的文件权限为 `600`
- 定期轮换 API Key
