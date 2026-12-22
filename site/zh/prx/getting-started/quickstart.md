---
title: 快速开始
description: 5 分钟从安装到与 PRX 进行第一次对话，覆盖安装、引导配置、启动守护进程、对话和接入消息渠道。
---
# 5 分钟快速开始

本指南带你在 5 分钟内完成从安装到与 PRX 进行第一次对话的全部流程。

## 前提

确保你已经准备好以下内容之一：

- 一个 LLM 提供商的 API Key（如 Anthropic、OpenAI 等）
- 或一个本地运行的 Ollama 实例

## 步骤 1: 安装 PRX

```bash
curl -fsSL https://get.sylvode.org | bash
```

安装完成后验证：

```bash
prx --version
# prx 0.3.0
```

::: tip 其他安装方式
如果你偏好其他安装方式（cargo install、源码编译、Docker），请参阅 [安装指南](/zh/prx/getting-started/installation)。
:::

## 步骤 2: 运行引导向导

PRX 提供交互式向导，帮助你完成初始配置：

```bash
prx onboard
```

向导会引导你：

1. 选择 LLM 提供商（如 Anthropic、OpenAI、Ollama 等）
2. 选择默认模型（如 `claude-sonnet-4-6`）
3. 输入 API Key
4. 配置网关端口（默认 `8300`）
5. 生成配置文件

如果你想跳过交互式向导，可以使用快速模式：

```bash
# 使用 Anthropic Claude
prx onboard --quick --provider anthropic --model claude-sonnet-4-6

# 使用本地 Ollama
prx onboard --quick --provider ollama --model llama3
```

完成后，配置文件会写入 `~/.config/prx/prx.toml`。

::: details 最小配置文件示例
```toml
[agent]
default_provider = "anthropic"
default_model = "claude-sonnet-4-6"

[providers.anthropic]
api_key_env = "ANTHROPIC_API_KEY"

[gateway]
host = "127.0.0.1"
port = 8300
```
:::

更多关于引导向导的细节，请参阅 [引导向导详解](#onboarding)。

## 步骤 3: 启动守护进程

PRX 以守护进程模式在后台运行，管理所有渠道连接、工具调用和 Agent 生命周期：

```bash
prx daemon
```

你会看到类似如下的启动输出：

```
 INFO  prx::daemon > PRX daemon starting...
 INFO  prx::gateway > Gateway listening on 127.0.0.1:8300
 INFO  prx::providers > Provider "anthropic" ready (claude-sonnet-4-6)
 INFO  prx::daemon > PRX daemon ready
```

::: tip 后台运行
在生产环境中，建议使用 systemd 服务管理 PRX：
```bash
prx service install
sudo systemctl enable --now prx
```
:::

## 步骤 4: 开始对话

守护进程启动后，打开一个新终端，使用 CLI 渠道与 PRX 对话：

```bash
prx chat
```

这会打开一个交互式终端界面。直接输入消息开始对话：

```
你: 你好，介绍一下你自己
PRX: 你好！我是 PRX，一个运行在你本地的 AI 助手。我可以帮助你执行各种任务，
     包括运行命令、搜索网页、管理文件、操作浏览器等。

     我目前接入了 Anthropic 的 Claude 模型，拥有 46 种以上的工具能力。
     需要我做什么？

你: 查看一下当前目录有什么文件
PRX: 我来查看一下...
     [调用 shell 工具: ls -la]
     当前目录包含以下文件：
     ...
```

按 `Ctrl+D` 或输入 `/quit` 退出对话。

## 步骤 5: 接入消息渠道

CLI 对话验证成功后，你可以接入真正的消息平台。以 Telegram 为例：

### 5.1 获取 Telegram Bot Token

1. 在 Telegram 中搜索 `@BotFather`
2. 发送 `/newbot` 创建新 bot
3. 记录返回的 Bot Token

### 5.2 配置渠道

编辑 `~/.config/prx/prx.toml`，添加 Telegram 渠道配置：

```toml
[channels.telegram]
enabled = true
token_env = "TELEGRAM_BOT_TOKEN"

# DM 策略：pairing 需要配对码才能使用
dm_policy = "pairing"
```

设置环境变量：

```bash
export TELEGRAM_BOT_TOKEN="你的Bot Token"
```

### 5.3 重启守护进程

```bash
# PRX 支持热重载，修改配置后会自动生效
# 如果没有自动生效，手动重启：
prx daemon restart
```

### 5.4 配对

启用 `pairing` 策略后，首次对话需要配对：

```bash
# 生成配对码
prx channel pair telegram

# 输出: 配对码: A3F7-K9X2
# 在 Telegram 中向 bot 发送: /pair A3F7-K9X2
```

配对成功后即可在 Telegram 中正常对话。

::: info 支持的渠道
PRX 支持 19 个消息渠道，包括 Telegram、Discord、Slack、WhatsApp、Signal、iMessage、Matrix、飞书、钉钉等。完整列表和配置方法请参阅 [消息渠道](/zh/prx/channels/)。
:::

## 步骤 6: 检查状态

随时可以检查 PRX 的运行状态：

```bash
prx status
```

输出示例：

```
PRX Status
──────────────────────────────────
  Daemon:     running (PID 12345, uptime 2h 15m)
  Gateway:    127.0.0.1:8300

  Providers:
    anthropic   ● ready    claude-sonnet-4-6

  Channels:
    cli         ● active
    telegram    ● active   @my_prx_bot

  Memory:
    backend     sqlite
    entries     128
    last sync   2 minutes ago

  Evolution:
    L1 memory   enabled    last run: 1h ago
    L2 prompt   enabled    last run: 6h ago
    L3 strategy disabled

  Plugins:      0 loaded
  Active chats: 1
──────────────────────────────────
```

其他有用的状态命令：

```bash
# 详细诊断（检查配置、连接、依赖）
prx doctor

# 查看实时日志
prx daemon logs --follow

# 查看活跃会话
prx chat list
```

## 下一步

你已经成功运行了 PRX 并完成了第一次对话。接下来可以：

- **[引导向导详解](#onboarding)** — 深入了解 `prx onboard` 的全部选项
- **[消息渠道](/zh/prx/channels/)** — 接入更多平台（Discord、Slack、飞书等）
- **[LLM 提供商](/zh/prx/providers/)** — 配置多个提供商，启用 LLM 路由
- **[工具](/zh/prx/tools/)** — 了解 46+ 内置工具的能力
- **[配置参考](/zh/prx/config/)** — 完整的配置项说明
- **[自进化](/zh/prx/self-evolution/)** — 让 PRX 自主进化，越用越好

---

## 引导向导 {#onboarding}

`prx onboard` 是 PRX 的交互式配置向导，帮助你在首次使用时完成所有必要的初始化设置。本文详细说明向导的每个步骤、可用选项以及生成的配置内容。

### 向导做了什么

`prx onboard` 完成以下工作：

1. **配置 LLM 提供商** — 选择提供商、模型，设置 API Key
2. **配置网关** — 设置 HTTP/WebSocket 监听地址和端口
3. **初始化记忆后端** — 选择并初始化记忆存储（默认 SQLite）
4. **创建数据目录** — 初始化 `~/.local/share/prx/` 下的数据结构
5. **生成配置文件** — 写入 `~/.config/prx/prx.toml`
6. **运行连通性检查** — 验证 API Key 有效、模型可用

### 交互模式

默认运行方式，适合首次使用：

```bash
prx onboard
```

向导会逐步引导你完成配置：

```
Welcome to PRX! Let's get you set up.

? Select your LLM provider:
  > Anthropic (Claude)
    OpenAI (GPT)
    Google (Gemini)
    Ollama (Local)
    AWS Bedrock
    GitHub Copilot
    GLM (Zhipu)
    OpenRouter
    Custom Compatible

? Select default model:
  > claude-sonnet-4-6
    claude-opus-4-6
    claude-haiku-3-5

? Enter your Anthropic API Key:
  > sk-ant-api03-****

  ✓ API Key validated successfully

? Gateway listen address [127.0.0.1]:
  >

? Gateway port [8300]:
  >

? Memory backend:
  > SQLite (recommended)
    PostgreSQL
    Markdown (file-based)

  ✓ Configuration written to ~/.config/prx/prx.toml
  ✓ Data directory initialized at ~/.local/share/prx/
  ✓ Memory backend (sqlite) ready

All done! Run `prx daemon` to start, then `prx chat` to talk.
```

### 快速模式

跳过交互式提示，通过命令行参数直接配置：

```bash
# Anthropic Claude
prx onboard --quick \
  --provider anthropic \
  --model claude-sonnet-4-6

# 需要先设置环境变量
export ANTHROPIC_API_KEY="sk-ant-api03-..."
```

```bash
# OpenAI GPT
prx onboard --quick \
  --provider openai \
  --model gpt-4o

export OPENAI_API_KEY="sk-..."
```

```bash
# 本地 Ollama（无需 API Key）
prx onboard --quick \
  --provider ollama \
  --model llama3 \
  --ollama-url http://localhost:11434
```

```bash
# 自定义兼容端点
prx onboard --quick \
  --provider custom-compatible \
  --model my-model \
  --base-url https://my-llm.example.com/v1

export CUSTOM_API_KEY="..."
```

#### 快速模式可用参数

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `--quick` | 启用快速模式，跳过交互 | - |
| `--provider <name>` | LLM 提供商名称 | 必填 |
| `--model <name>` | 默认模型 | 必填 |
| `--gateway-host <host>` | 网关监听地址 | `127.0.0.1` |
| `--gateway-port <port>` | 网关监听端口 | `8300` |
| `--memory-backend <type>` | 记忆后端 (`sqlite`/`postgres`/`markdown`) | `sqlite` |
| `--ollama-url <url>` | Ollama 服务地址 | `http://localhost:11434` |
| `--base-url <url>` | 自定义兼容端点 URL | - |
| `--data-dir <path>` | 数据目录 | `~/.local/share/prx` |
| `--config-dir <path>` | 配置目录 | `~/.config/prx` |

### 配置文件位置

引导向导生成的主配置文件位于：

```
~/.config/prx/prx.toml
```

完整的目录结构：

```
~/.config/prx/
├── prx.toml           # 主配置文件
├── channels/              # 渠道专属配置（可选）
│   ├── telegram.toml
│   └── discord.toml
└── policies/              # 策略规则（可选）
    └── default.toml

~/.local/share/prx/
├── memory/                # 记忆数据
│   └── memory.db          # SQLite 记忆数据库
├── plugins/               # WASM 插件
├── evolution/             # 自进化数据
│   ├── prompts/
│   └── strategies/
├── secrets.enc            # 加密密钥存储 (ChaCha20)
└── logs/                  # 日志
```

### 生成的配置文件详解

以下是一个典型的 `prx onboard` 生成的配置文件：

```toml
# ~/.config/prx/prx.toml
# 由 prx onboard 生成

# ─── Agent 核心配置 ─────────────────────────
[agent]
# 默认使用的 LLM 提供商
default_provider = "anthropic"
# 默认模型
default_model = "claude-sonnet-4-6"
# 系统提示词（留空使用内置默认值）
system_prompt = ""
# 安全自治等级: supervised | approved | autonomous | jailbroken
autonomy_level = "supervised"

# ─── LLM 提供商 ────────────────────────────
[providers.anthropic]
# API Key 通过环境变量引用（不明文存储）
api_key_env = "ANTHROPIC_API_KEY"
# 可用模型列表
models = [
  "claude-sonnet-4-6",
  "claude-opus-4-6",
  "claude-haiku-3-5",
]
# 请求超时（秒）
timeout_secs = 120
# 最大重试次数
max_retries = 3

# ─── 网关 ──────────────────────────────────
[gateway]
host = "127.0.0.1"
port = 8300
# 是否启用 CORS
cors = false

# ─── 记忆 ──────────────────────────────────
[memory]
# 后端类型: sqlite | postgres | markdown
backend = "sqlite"
# SQLite 数据库路径
sqlite_path = "~/.local/share/prx/memory/memory.db"

# ─── 自进化 ────────────────────────────────
[evolution]
# 是否启用自进化
enabled = true
# L1 记忆进化
l1_memory = true
# L2 提示词进化
l2_prompt = true
# L3 策略进化（默认关闭，需手动启用）
l3_strategy = false

# ─── 安全 ──────────────────────────────────
[security]
# 沙箱后端: docker | firejail | bubblewrap | landlock | none
sandbox = "none"
# 工具执行是否需要确认（supervised 模式下生效）
require_confirmation = true

# ─── 日志 ──────────────────────────────────
[logging]
# 日志级别: trace | debug | info | warn | error
level = "info"
# 日志文件路径（留空输出到 stderr）
file = ""
```

::: warning API Key 安全
配置文件中使用 `api_key_env` 引用环境变量，而不是直接写入 API Key 明文。你需要在 shell 配置文件（如 `~/.bashrc`、`~/.zshrc`）中 export 对应的环境变量。

也可以使用 PRX 的加密密钥存储：
```bash
prx config set-secret anthropic_api_key "sk-ant-api03-..."
```
然后在配置中使用 `api_key_secret = "anthropic_api_key"` 代替 `api_key_env`。
:::

### 验证配置

完成引导后，使用 `prx doctor` 全面检查配置和环境：

```bash
prx doctor
```

输出示例：

```
PRX Doctor — System Diagnostics
────────────────────────────────

Configuration
  ✓ Config file found at ~/.config/prx/prx.toml
  ✓ Config syntax valid
  ✓ Data directory exists

Providers
  ✓ anthropic: API key present
  ✓ anthropic: connection OK (claude-sonnet-4-6)

Memory
  ✓ sqlite backend: initialized
  ✓ database writable

Channels
  ○ No channels configured (add in prx.toml)

Security
  ✓ Secrets store initialized
  ○ Sandbox: none (consider enabling for production)

System
  ✓ Disk space: 45 GB available
  ✓ Memory: 3.2 GB available

Result: 8 passed, 0 failed, 2 informational
```

### 重新运行向导

如果需要修改配置，可以随时重新运行：

```bash
# 重新运行（会提示是否覆盖已有配置）
prx onboard

# 强制覆盖（不提示）
prx onboard --force

# 仅添加新的提供商（不修改其他配置）
prx onboard --add-provider openai
```

### 多提供商配置

你可以配置多个 LLM 提供商，并通过 LLM 路由器自动选择最优模型：

```toml
[agent]
default_provider = "anthropic"
default_model = "claude-sonnet-4-6"

[providers.anthropic]
api_key_env = "ANTHROPIC_API_KEY"
models = ["claude-sonnet-4-6", "claude-opus-4-6", "claude-haiku-3-5"]

[providers.openai]
api_key_env = "OPENAI_API_KEY"
models = ["gpt-4o", "gpt-4o-mini"]

[providers.ollama]
base_url = "http://localhost:11434"
models = ["llama3", "codellama"]

# 启用 LLM 路由器
[router]
enabled = true
# 路由策略: heuristic | knn | automix
strategy = "heuristic"
# 回退提供商
fallback_provider = "ollama"
```

### 下一步

- **[快速开始](/zh/prx/getting-started/quickstart)** — 启动 PRX 并进行第一次对话
- **[配置参考](/zh/prx/config/)** — 查看完整的配置项说明
- **[LLM 提供商](/zh/prx/providers/)** — 各提供商的详细配置文档
- **[安全](/zh/prx/security/)** — 了解沙箱、策略引擎和密钥管理
