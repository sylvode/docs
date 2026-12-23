---
title: LLM 提供商概述
description: PRX 支持的 9 个 LLM 提供商及其能力矩阵、故障转移链与路由集成。
---
# LLM 提供商

**提供商** 是 PRX 连接到大语言模型推理后端的抽象层。每个提供商实现统一的 `Provider` trait，通过工厂模式注册，PRX 在运行时根据配置动态创建对应实例。

PRX 目前支持 **9 个原生提供商** 和一个 **OpenAI 兼容适配器**（可对接任意兼容端点），共计覆盖数百个模型。

## 能力矩阵

| 提供商 | 代表模型 | 流式输出 | 视觉理解 | 工具调用 | OAuth 支持 | 自托管 |
|--------|----------|:--------:|:--------:|:--------:|:----------:|:------:|
| [Tensvode](#tensvode) | 本地 `tv serve` 模型（`Inkling-2`、`Qwen4`、`DeepSeek-V4.1`、GGUF/SafeTensors/`TVQPACK v5`） | 是 | 视模型 | 原生 | 否（本地） | 是 |
| [Anthropic (Claude)](#anthropic) | claude-sonnet-4-6, claude-opus-4 | 是 | 是 | 原生 | 是 (Claude Code) | 否 |
| [OpenAI](#openai) | gpt-4o, o3 | 是 | 是 | 原生 | 否 | 否 |
| [Google Gemini](#google-gemini) | gemini-2.5-pro, gemini-2.5-flash | 是 | 是 | 原生 | 是 | 否 |
| [OpenAI Codex](/zh/prx/providers/local-and-coding#openai-codex) | codex-mini | 是 | 是 | 原生 | 否 | 否 |
| [GitHub Copilot](/zh/prx/providers/local-and-coding#github-copilot) | gpt-4o (via Copilot) | 是 | 是 | 原生 | 是 | 否 |
| [Ollama](/zh/prx/providers/local-and-coding#ollama) | llama3, qwen2.5, deepseek | 是 | 是 | 原生 | 否 | 是 |
| [AWS Bedrock](#aws-bedrock) | claude-3.5-sonnet, titan | 是 | 是 | 原生 | 否 | 否 |
| [GLM (智谱)](#glm) | glm-4, glm-4-flash | 是 | 是 | 原生 | 否 | 否 |
| [OpenRouter](#openrouter) | 聚合 300+ 模型 | 是 | 是 | 原生 | 否 | 否 |
| [自定义兼容](/zh/prx/providers/local-and-coding#custom-compatible) | 任意 OpenAI 兼容端点 | 是 | 自动检测 | 原生 | 否 | 视端点 |

::: tip 所有提供商均支持原生工具调用
PRX 的 `ProviderCapabilities` 结构体统一声明 `native_tool_calling` 和 `vision` 能力。所有内置提供商均已实现原生工具调用支持。
:::

## 快速配置

在 `~/.openprx/config.toml` 中设置默认提供商和模型：

```toml
# 默认提供商与模型
default_provider = "anthropic"
default_model = "claude-sonnet-4-6"
default_temperature = 0.7
api_key = "sk-ant-..."
```

也可以通过环境变量覆盖 API Key（优先级高于配置文件）：

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
export OPENAI_API_KEY="sk-..."
export GEMINI_API_KEY="AIza..."
```

使用初始化命令完成配置：

```bash
prx init --interactive
```

### Tensvode 本地提供商 {#tensvode}

PRX 内置一等 `tensvode` 提供商（`--provider tensvode`），用于直连本机或私有网格中的 [Tensvode](/zh/tensvode/)（`tv serve`）推理服务：

- **端点解析优先级**：`api_url` > `PRX_TENSVODE_BASE_URL` > `TENSVODE_BASE_URL` > `http://127.0.0.1:18080/v1`。
- **J1 模型身份握手校验**：通过 `/health`、`/v1/models` 与 `/v1/tensvode/receipt` 校验模型与适配器 SHA-256 摘要，并在正式评估阶段拒绝 demo/Tier0 静默回退。
- **决策与科研联动**：支持对接 Tensvode `/v1/decisions` 决策头以及面向 `prx research` 的版本化 `tv.tune.event.v1` 事件契约。

```bash
tv serve --model /path/to/model --require-real-model --host 127.0.0.1 --port 18080
prx init --provider tensvode --model <served-model-id> --native-tools
prx chat
```

## 故障转移链 (ReliableProvider)

PRX 通过 `ReliableProvider` 包装器实现多提供商故障转移链。当主提供商请求失败时，自动切换到备用提供商，支持自动重试和指数退避。

**错误分类机制：**

- **可重试错误**：HTTP 429（限速）、408（超时）、5xx（服务端错误）、网络连接中断
- **不可重试错误**：HTTP 4xx（认证失败、模型不存在、请求格式错误）

```toml
[reliability]
max_retries = 3
fallback_providers = ["openai", "gemini"]
```

当配置了 `fallback_providers` 时，PRX 会按顺序尝试备用提供商，直到请求成功或所有提供商均已耗尽。

**工作流程：**

```
请求 → 主提供商 (anthropic)
         │ 失败 (可重试)
         ↓
       重试 (指数退避)
         │ 仍然失败
         ↓
       备用提供商 1 (openai)
         │ 失败
         ↓
       备用提供商 2 (gemini)
         │ 成功
         ↓
       返回结果
```

## 路由集成

`ReliableProvider` 与 [LLM 路由器](/zh/prx/router/) 深度集成。路由器根据任务类型、模型能力、成本和延迟等维度，智能选择最优的提供商和模型组合。

```toml
[router]
enabled = true
knn_enabled = true

[router.automix]
enabled = true
confidence_threshold = 0.7
```

路由器支持三种模式：

- **启发式路由**：基于加权评分（能力、成本、延迟、Elo 评分）选择模型
- **KNN 路由**：基于历史查询的语义相似度投票
- **Automix**：从低成本模型开始，根据置信度自适应升级

详见 [LLM 路由概述](/zh/prx/router/)。

## 各提供商专页

- [Anthropic (Claude)](#anthropic) - Claude 系列模型，原生工具调用
- [OpenAI](#openai) - GPT-4o / o3 系列
- [Google Gemini](#google-gemini) - Gemini 2.5 Pro/Flash，支持 API Key 和 OAuth
- [OpenAI Codex](/zh/prx/providers/local-and-coding#openai-codex) - Codex 推理模型
- [GitHub Copilot](/zh/prx/providers/local-and-coding#github-copilot) - 通过 Copilot OAuth 接入 GPT-4o
- [Ollama](/zh/prx/providers/local-and-coding#ollama) - 本地自托管，零 API Key
- [AWS Bedrock](#aws-bedrock) - AWS 托管，IAM 认证
- [GLM (智谱)](#glm) - 智谱 GLM-4 系列，支持国际/国内端点
- [OpenRouter](#openrouter) - 聚合路由，统一接入 300+ 模型
- [自定义兼容](/zh/prx/providers/local-and-coding#custom-compatible) - 对接任意 OpenAI 兼容端点

## 扩展新提供商

要添加新的提供商，需要：

1. 在 `src/providers/` 下创建新子模块
2. 实现 `Provider` trait（`capabilities`、`chat`、`stream` 等方法）
3. 在 `create_provider_with_url` 工厂函数中注册

详见项目 `AGENTS.md` 第 7.1 节。

---

## Anthropic (Claude) {#anthropic}

> Anthropic 是 Claude 系列大语言模型的开发商，PRX 支持通过 API Key 和 OAuth（Claude Code 认证）两种方式接入。

### 前置条件

- 一个 [Anthropic Console](https://console.anthropic.com/) 账号
- API Key 或 Claude Code OAuth 认证
- PRX 守护进程已运行

### 快速配置

#### 1. 获取 API Key

1. 登录 [Anthropic Console](https://console.anthropic.com/)
2. 进入 **API Keys** 页面
3. 点击 **Create Key** 生成新的 API Key

#### 2. 编辑配置

在 `~/.openprx/config.toml` 中设置：

```toml
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
api_key = "sk-ant-api03-..."
```

也可以通过环境变量设置：

```bash
export ANTHROPIC_API_KEY="sk-ant-api03-..."
```

::: tip OAuth 认证
如果你使用 Claude Code，PRX 可以复用其 OAuth Token：
```toml
default_provider = "anthropic"
# api_key 留空，PRX 自动查找 ANTHROPIC_OAUTH_TOKEN
```
环境变量查找顺序：`ANTHROPIC_OAUTH_TOKEN` > `ANTHROPIC_API_KEY` > `API_KEY`
:::

#### 3. 验证

```bash
prx status
# 应显示: Provider: anthropic (claude-sonnet-4-6) ● ready
```

### 可用模型

| 模型 | 上下文 | 视觉 | 工具调用 | 备注 |
|------|--------|------|----------|------|
| `claude-opus-4-6` | 200K | 是 | 是 | 最强推理模型 |
| `claude-sonnet-4-6` | 200K | 是 | 是 | 平衡性能与成本（推荐） |
| `claude-sonnet-4-20250514` | 200K | 是 | 是 | Sonnet 4 初始版本 |
| `claude-haiku-3-5-20241022` | 200K | 是 | 是 | 极速响应，低成本 |
| `claude-3-5-sonnet-20241022` | 200K | 是 | 是 | Claude 3.5 Sonnet |

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `default_provider` | String | `"openrouter"` | 设为 `"anthropic"` 选择此提供商 |
| `default_model` | String | - | 默认模型（如 `"anthropic/claude-sonnet-4-6"`） |
| `api_key` | String? | `null` | API Key（也可通过环境变量设置） |
| `default_temperature` | f64 | `0.7` | 生成温度（0.0-2.0） |

### 功能特性

- **流式输出** — 支持 SSE 流式传输，实时显示响应
- **视觉理解** — 支持图片输入，可分析截图、图表等
- **工具调用** — 原生支持 function calling
- **OAuth 集成** — 可复用 Claude Code 的 OAuth Token
- **自动重试** — 通过 ReliableProvider 自动处理速率限制和临时错误

### 故障排除

**401 Unauthorized**

- 检查 API Key 是否正确且未过期
- 确认 API Key 对应的组织有足够的额度

**429 Rate Limited**

- PRX 会自动重试并使用指数退避
- 配置 `[reliability]` 中的 `fallback_providers` 可在限速时切换到其他提供商

**模型不可用**

- 确认账号有权访问指定的模型（部分模型需要申请）
- 使用 `prx status` 检查当前配置

---

## OpenAI {#openai}

> 接入 OpenAI 的 GPT、o 系列模型，支持流式输出、视觉理解和工具调用。

### 前置条件

- 一个 [OpenAI Platform](https://platform.openai.com/) 账号
- API Key
- PRX 守护进程已运行

### 快速配置

#### 1. 获取 API Key

1. 登录 [OpenAI Platform](https://platform.openai.com/)
2. 进入 **API Keys** 页面
3. 点击 **Create new secret key**

#### 2. 编辑配置

在 `~/.openprx/config.toml` 中设置：

```toml
default_provider = "openai"
default_model = "gpt-4o"
api_key = "sk-..."
```

也可以通过环境变量设置：

```bash
export OPENAI_API_KEY="sk-..."
```

#### 3. 验证

```bash
prx status
```

### 可用模型

| 模型 | 上下文 | 视觉 | 工具调用 | 备注 |
|------|--------|------|----------|------|
| `gpt-4o` | 128K | 是 | 是 | 多模态旗舰模型 |
| `gpt-4o-mini` | 128K | 是 | 是 | 轻量快速版 |
| `o3` | 200K | 是 | 是 | 推理模型 |
| `o3-mini` | 200K | 否 | 是 | 推理模型轻量版 |
| `o1` | 200K | 是 | 是 | 推理模型（上一代） |
| `o1-mini` | 128K | 否 | 是 | 推理模型轻量版（上一代） |
| `gpt-4-turbo` | 128K | 是 | 是 | GPT-4 Turbo |

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `default_provider` | String | - | 设为 `"openai"` 选择此提供商 |
| `default_model` | String | - | 默认模型（如 `"gpt-4o"`） |
| `api_key` | String? | `null` | API Key（也可通过 `OPENAI_API_KEY` 环境变量设置） |
| `api_url` | String? | `null` | 自定义 API 端点 URL（用于代理或兼容端点） |
| `default_temperature` | f64 | `0.7` | 生成温度（0.0-2.0） |

### 功能特性

- **流式输出** — SSE 流式传输
- **视觉理解** — GPT-4o 系列支持图片输入
- **工具调用** — 原生 function calling 支持
- **推理模型** — o 系列提供增强推理能力

### 故障排除

**401 Unauthorized**

- 确认 API Key 正确
- 检查账号余额是否充足

**模型响应缓慢**

- o 系列推理模型本身需要更多处理时间
- 检查是否触发了速率限制
- 考虑配置 fallback provider 提高可用性

---

## Google Gemini {#google-gemini}

> 接入 Google 的 Gemini 系列多模态模型，支持 API Key 和 Gemini CLI OAuth 两种认证方式。

### 前置条件

- 一个 [Google AI Studio](https://aistudio.google.com/) 账号
- Gemini API Key 或 Gemini CLI OAuth Token
- PRX 守护进程已运行

### 快速配置

#### 1. 获取 API Key

1. 登录 [Google AI Studio](https://aistudio.google.com/)
2. 点击 **Get API Key** 生成密钥

#### 2. 编辑配置

在 `~/.openprx/config.toml` 中设置：

```toml
default_provider = "gemini"
default_model = "gemini-2.0-flash"
api_key = "AIza..."
```

也可以通过环境变量设置：

```bash
export GEMINI_API_KEY="AIza..."
```

::: tip Gemini CLI OAuth
如果你使用 Gemini CLI，PRX 会自动从 `~/.gemini/` 目录读取 OAuth 凭证。
:::

#### 3. 验证

```bash
prx status
```

### 可用模型

| 模型 | 上下文 | 视觉 | 工具调用 | 备注 |
|------|--------|------|----------|------|
| `gemini-2.5-pro` | 1M | 是 | 是 | 最强 Gemini 模型 |
| `gemini-2.5-flash` | 1M | 是 | 是 | 平衡性能（推荐） |
| `gemini-2.0-flash` | 1M | 是 | 是 | 极速响应 |
| `gemini-2.0-flash-lite` | 1M | 是 | 是 | 轻量版本 |
| `gemini-1.5-pro` | 2M | 是 | 是 | 超长上下文 |
| `gemini-1.5-flash` | 1M | 是 | 是 | 上一代快速模型 |

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `default_provider` | String | - | 设为 `"gemini"` 或 `"google"` 或 `"google-gemini"` |
| `default_model` | String | - | 默认模型（如 `"gemini-2.0-flash"`） |
| `api_key` | String? | `null` | API Key（也可通过 `GEMINI_API_KEY` 环境变量设置） |
| `default_temperature` | f64 | `0.7` | 生成温度 |

### 功能特性

- **超长上下文** — Gemini 1.5 Pro 支持最高 200 万 Token 上下文
- **多模态** — 支持文本、图片、音频、视频输入
- **工具调用** — 原生 function calling 支持
- **OAuth 集成** — 可复用 Gemini CLI 的 OAuth 凭证
- **免费额度** — Google AI Studio 提供免费 API 调用额度

### 故障排除

**API Key 无效**

- 确认密钥以 `AIza` 开头
- 检查是否在 Google Cloud Console 中启用了 Gemini API

**地区限制**

- 部分地区可能无法直接访问 Gemini API
- 可通过 `[proxy]` 配置代理访问

---

## AWS Bedrock {#aws-bedrock}

> 通过 Amazon Bedrock 访问多种基础模型，使用 AWS IAM 认证，适合企业级部署。

### 前置条件

- 一个 AWS 账号
- 已在 Bedrock 控制台中启用所需模型
- 配置好 AWS 凭证（IAM 用户或角色）
- PRX 守护进程已运行

### 快速配置

#### 1. 启用模型

1. 登录 [AWS Console](https://console.aws.amazon.com/bedrock/)
2. 进入 **Model access** 页面
3. 申请并启用所需的模型（如 Claude、Llama 等）

#### 2. 配置 AWS 凭证

确保 AWS CLI 凭证已配置：

```bash
aws configure
# 或设置环境变量
export AWS_ACCESS_KEY_ID="AKIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_DEFAULT_REGION="us-east-1"
```

#### 3. 编辑配置

在 `~/.openprx/config.toml` 中设置：

```toml
default_provider = "bedrock"
default_model = "anthropic.claude-sonnet-4-6-v1"
```

别名：`aws-bedrock`

#### 4. 验证

```bash
prx status
```

### 可用模型

| 模型 ID | 提供商 | 上下文 | 视觉 | 工具调用 | 备注 |
|---------|--------|--------|------|----------|------|
| `anthropic.claude-sonnet-4-6-v1` | Anthropic | 200K | 是 | 是 | Claude Sonnet 4 |
| `anthropic.claude-3-5-sonnet-20241022-v2:0` | Anthropic | 200K | 是 | 是 | Claude 3.5 Sonnet |
| `anthropic.claude-3-haiku-20240307-v1:0` | Anthropic | 200K | 是 | 是 | Claude 3 Haiku |
| `amazon.titan-text-express-v1` | Amazon | 8K | 否 | 否 | Titan Text Express |
| `meta.llama3-70b-instruct-v1:0` | Meta | 8K | 否 | 是 | Llama 3 70B |

::: info
可用模型取决于所选 AWS Region 和你的模型访问权限。
:::

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `default_provider` | String | - | 设为 `"bedrock"` 或 `"aws-bedrock"` |
| `default_model` | String | - | Bedrock 模型 ID |
| `api_url` | String? | `null` | 自定义 Bedrock 端点（通常不需要） |

AWS 凭证通过标准 AWS SDK 凭证链解析：

1. 环境变量（`AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`）
2. AWS 凭证文件（`~/.aws/credentials`）
3. IAM 角色（EC2 / ECS / Lambda 自动获取）

### 功能特性

- **企业级安全** — 使用 AWS IAM 认证，集成企业安全体系
- **多模型选择** — 在同一平台访问多个提供商的模型
- **私有网络** — 支持 VPC 端点，流量不经公网
- **流式输出** — 支持流式传输
- **按量计费** — 按使用量付费，无需预付费

### 限制

- 不同 Region 可用的模型不同
- 模型需要先在控制台中申请启用
- 部分模型的 API 与原生 API 有细微差异
- 计费方式和价格与直接使用模型提供商不同

### 故障排除

**AccessDeniedException**

1. 确认 IAM 用户/角色有 `bedrock:InvokeModel` 权限
2. 检查模型是否已在 Bedrock 控制台启用
3. 确认 AWS Region 正确

**模型不可用**

- 检查当前 Region 是否支持所选模型
- 部分模型需要额外申请

---

## 智谱 GLM / MiniMax / 月之暗面 / 通义千问 {#glm}

> PRX 支持多个中国大陆的 LLM 提供商，包括智谱 GLM、MiniMax、月之暗面（Moonshot/Kimi）、通义千问（DashScope）和 Z.AI，均通过 OpenAI 兼容协议接入。

### 智谱 GLM

#### 前置条件

- 一个 [智谱 AI 开放平台](https://open.bigmodel.cn/) 账号
- API Key

#### 配置

```toml
default_provider = "glm"
default_model = "glm-4-plus"
api_key = "your-glm-api-key"
```

```bash
export GLM_API_KEY="your-glm-api-key"
```

别名：`zhipu`

#### 可用模型

| 模型 | 上下文 | 视觉 | 工具调用 | 备注 |
|------|--------|------|----------|------|
| `glm-4-plus` | 128K | 否 | 是 | 旗舰模型 |
| `glm-4` | 128K | 否 | 是 | 标准版 |
| `glm-4-flash` | 128K | 否 | 是 | 快速版 |
| `glm-4v-plus` | 8K | 是 | 是 | 视觉旗舰 |
| `glm-4v` | 8K | 是 | 是 | 视觉标准 |

---

### MiniMax

#### 前置条件

- 一个 [MiniMax 开放平台](https://www.minimaxi.com/) 账号
- API Key 或 OAuth Token

#### 配置

```toml
default_provider = "minimax"
default_model = "abab6.5s-chat"
api_key = "your-minimax-api-key"
```

```bash
export MINIMAX_API_KEY="your-minimax-api-key"
# 或 OAuth 模式
export MINIMAX_OAUTH_TOKEN="your-oauth-token"
```

别名：`minimax-intl`、`minimax-io`、`minimax-global`、`minimax-cn`、`minimaxi`、`minimax-oauth`

#### 可用模型

| 模型 | 上下文 | 视觉 | 工具调用 | 备注 |
|------|--------|------|----------|------|
| `abab6.5s-chat` | 245K | 否 | 是 | 旗舰对话模型 |
| `abab6.5-chat` | 8K | 否 | 是 | 标准版 |
| `abab5.5-chat` | 16K | 否 | 是 | 轻量版 |

---

### 月之暗面 (Moonshot / Kimi)

#### 前置条件

- 一个 [Moonshot AI 平台](https://platform.moonshot.cn/) 账号
- API Key

#### 配置

```toml
default_provider = "moonshot"
default_model = "moonshot-v1-128k"
api_key = "your-moonshot-api-key"
```

```bash
export MOONSHOT_API_KEY="your-moonshot-api-key"
```

别名：`kimi`

#### 可用模型

| 模型 | 上下文 | 视觉 | 工具调用 | 备注 |
|------|--------|------|----------|------|
| `moonshot-v1-128k` | 128K | 否 | 是 | 超长上下文 |
| `moonshot-v1-32k` | 32K | 否 | 是 | 标准版 |
| `moonshot-v1-8k` | 8K | 否 | 是 | 轻量版 |

---

### 通义千问 (DashScope / Qwen)

#### 前置条件

- 一个 [阿里云 DashScope 平台](https://dashscope.aliyun.com/) 账号
- API Key

#### 配置

```toml
default_provider = "qwen"
default_model = "qwen-max"
api_key = "your-dashscope-api-key"
```

```bash
export DASHSCOPE_API_KEY="your-dashscope-api-key"
```

别名：`dashscope`、`qwen-intl`、`dashscope-intl`、`qwen-code`、`qwen-oauth`

#### 可用模型

| 模型 | 上下文 | 视觉 | 工具调用 | 备注 |
|------|--------|------|----------|------|
| `qwen-max` | 32K | 否 | 是 | 旗舰模型 |
| `qwen-plus` | 128K | 否 | 是 | 增强版 |
| `qwen-turbo` | 128K | 否 | 是 | 极速版 |
| `qwen-vl-max` | 32K | 是 | 是 | 视觉旗舰 |
| `qwen2.5-coder-32b` | 128K | 否 | 是 | 代码专用 |

---

### Z.AI

#### 配置

```toml
default_provider = "zai"
api_key = "your-zai-api-key"
```

```bash
export ZAI_API_KEY="your-zai-api-key"
```

别名：`z.ai`

---

### 通用配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `default_provider` | String | - | 提供商名称（见各节别名） |
| `default_model` | String | - | 模型名称 |
| `api_key` | String? | `null` | API Key（也可通过环境变量设置） |
| `api_url` | String? | `null` | 自定义 API 端点 |
| `default_temperature` | f64 | `0.7` | 生成温度 |

### 功能特性

- **OpenAI 兼容协议** — 所有提供商均通过 OpenAI 兼容 API 接入
- **流式输出** — 支持 SSE 流式传输
- **工具调用** — 主流模型均支持 function calling
- **中国大陆直连** — 无需代理即可访问

### 故障排除

**API 调用失败**

1. 确认 API Key 正确且账号有余额
2. 检查网络连接（是否能访问对应的 API 端点）
3. 部分模型需要在控制台中单独启用

---

## OpenRouter {#openrouter}

> OpenRouter 是一个统一的 LLM 网关，提供 200+ 模型的统一 API 接入，一个 Key 访问所有主流提供商。

### 前置条件

- 一个 [OpenRouter](https://openrouter.ai/) 账号
- API Key
- PRX 守护进程已运行

### 快速配置

#### 1. 获取 API Key

1. 登录 [OpenRouter](https://openrouter.ai/)
2. 进入 **API Keys** 页面
3. 创建新的 API Key

#### 2. 编辑配置

在 `~/.openprx/config.toml` 中设置：

```toml
default_provider = "openrouter"
default_model = "anthropic/claude-sonnet-4-6"
api_key = "sk-or-..."
```

也可以通过环境变量设置：

```bash
export OPENROUTER_API_KEY="sk-or-..."
```

#### 3. 验证

```bash
prx status
```

### 可用模型

OpenRouter 聚合了 200+ 模型，以下为常用模型示例：

| 模型 | 提供商 | 上下文 | 视觉 | 工具调用 | 备注 |
|------|--------|--------|------|----------|------|
| `anthropic/claude-sonnet-4-6` | Anthropic | 200K | 是 | 是 | Claude Sonnet 4 |
| `anthropic/claude-opus-4-6` | Anthropic | 200K | 是 | 是 | Claude Opus 4 |
| `openai/gpt-4o` | OpenAI | 128K | 是 | 是 | GPT-4o |
| `google/gemini-2.5-flash` | Google | 1M | 是 | 是 | Gemini 2.5 Flash |
| `meta-llama/llama-3.3-70b-instruct` | Meta | 128K | 否 | 是 | Llama 3.3 70B |
| `deepseek/deepseek-r1` | DeepSeek | 128K | 否 | 是 | DeepSeek R1 |
| `mistralai/mistral-large` | Mistral | 128K | 否 | 是 | Mistral Large |

完整模型列表请访问 [openrouter.ai/models](https://openrouter.ai/models)。

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `default_provider` | String | `"openrouter"` | PRX 的默认提供商就是 OpenRouter |
| `default_model` | String | - | 模型 ID（格式 `provider/model`） |
| `api_key` | String? | `null` | OpenRouter API Key |
| `default_temperature` | f64 | `0.7` | 生成温度 |

### 功能特性

- **统一接入** — 一个 API Key 访问 200+ 模型
- **自动路由** — OpenRouter 自动选择最优的底层提供商
- **成本透明** — 每个模型的定价清晰可见
- **流式输出** — 支持 SSE 流式传输
- **Fallback** — OpenRouter 自身有故障转移机制
- **PRX 默认提供商** — OpenRouter 是 PRX 的默认提供商

### 限制

- 相比直接调用提供商 API，可能有轻微延迟增加
- 价格包含 OpenRouter 的服务费
- 部分模型的高级功能（如 Anthropic 的 caching）可能不完全支持

### 故障排除

**API Key 无效**

- 确认 Key 以 `sk-or-` 开头
- 检查账号余额

**模型不可用**

- 确认模型 ID 格式正确（`provider/model-name`）
- 访问 [openrouter.ai/models](https://openrouter.ai/models) 查看最新可用模型
