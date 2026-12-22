---
title: 本地与编程模型提供商
---

# 本地与编程模型提供商

---

## Ollama 本地部署 {#ollama}

> 通过 Ollama 在本地运行开源大语言模型，数据完全不出本机，无需 API Key。

### 前置条件

- [Ollama](https://ollama.com/) 已安装并运行
- 至少一个已下载的模型
- PRX 守护进程已运行

### 快速配置

#### 1. 安装 Ollama 并下载模型

```bash
# 安装 Ollama
curl -fsSL https://ollama.com/install.sh | sh

# 下载模型
ollama pull llama3.2
ollama pull qwen2.5:14b
```

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中设置：

```toml
default_provider = "ollama"
default_model = "llama3.2"
api_url = "http://localhost:11434"
```

::: tip 远程 Ollama
如果 Ollama 运行在其他机器上：
```toml
api_url = "http://10.0.0.100:11434"
```
:::

#### 3. 验证

```bash
prx status
```

### 可用模型

任何 Ollama 支持的模型均可使用。常见模型：

| 模型 | 参数量 | 上下文 | 视觉 | 工具调用 | 备注 |
|------|--------|--------|------|----------|------|
| `llama3.2` | 3B | 128K | 否 | 是 | Meta 最新轻量模型 |
| `llama3.2:70b` | 70B | 128K | 否 | 是 | 大参数版本 |
| `llama3.2-vision` | 11B | 128K | 是 | 是 | 视觉版本 |
| `qwen2.5:14b` | 14B | 128K | 否 | 是 | 阿里通义千问 |
| `qwen2.5-coder` | 7B | 128K | 否 | 是 | 代码专用 |
| `mistral` | 7B | 32K | 否 | 是 | Mistral AI |
| `mixtral:8x7b` | 47B | 32K | 否 | 是 | MoE 架构 |
| `deepseek-r1` | 7B | 128K | 否 | 是 | 推理模型 |
| `gemma2` | 9B | 8K | 否 | 是 | Google 开源 |
| `phi3` | 3.8B | 128K | 否 | 是 | Microsoft 小模型 |

使用 `ollama list` 查看已下载的模型。

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `default_provider` | String | - | 设为 `"ollama"` |
| `default_model` | String | - | 模型名称（如 `"llama3.2"`） |
| `api_url` | String? | `"http://localhost:11434"` | Ollama API 地址 |
| `api_key` | String? | `null` | 通常不需要（Ollama 默认无认证） |
| `default_temperature` | f64 | `0.7` | 生成温度 |

### 功能特性

- **完全本地** — 数据不出本机，无隐私顾虑
- **零成本** — 无 API 调用费用
- **离线可用** — 模型下载后无需网络连接
- **模型丰富** — 支持 Ollama 生态中所有 GGUF 格式模型
- **流式输出** — 支持流式传输
- **工具调用** — 部分模型支持 function calling

### 限制

- 运行速度取决于本机 GPU/CPU 性能
- 大模型（70B+）需要大量显存（建议 48GB+ VRAM）
- 工具调用能力取决于具体模型的训练数据
- 默认 `message_timeout_secs = 300`（本地模型较慢）

### 故障排除

**连接 Ollama 失败**

1. 确认 Ollama 正在运行：`ollama serve`
2. 检查端口 11434 是否被占用
3. 如果是远程 Ollama，确认 `OLLAMA_HOST` 环境变量设置正确

**响应速度很慢**

- 使用更小的模型（如 `llama3.2` 3B 而非 70B）
- 确认 GPU 加速已启用（`ollama ps` 查看）
- 减少上下文长度可以提升速度

**模型不支持工具调用**

- 部分旧模型不支持 function calling
- 推荐使用 `llama3.2`、`qwen2.5` 等较新模型

---

## OpenAI Codex {#openai-codex}

> 接入 OpenAI Codex 系列代码生成模型，通过 OAuth 认证方式连接。

### 前置条件

- OpenAI Codex 账号和 OAuth 认证
- PRX 守护进程已运行

### 快速配置

#### 1. 获取凭证

OpenAI Codex 使用 OAuth 认证流程：

```bash
# PRX 支持自动 OAuth 设备流认证
prx auth login --provider openai-codex
```

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中设置：

```toml
default_provider = "openai-codex"
default_model = "codex-mini"
```

别名：`openai_codex`、`codex`

#### 3. 验证

```bash
prx status
```

### 可用模型

| 模型 | 上下文 | 视觉 | 工具调用 | 备注 |
|------|--------|------|----------|------|
| `codex-mini` | 200K | 否 | 是 | 轻量代码模型 |
| `codex` | 200K | 否 | 是 | 标准代码模型 |

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `default_provider` | String | - | 设为 `"openai-codex"` 或 `"codex"` |
| `default_model` | String | - | 默认模型 |
| `api_key` | String? | `null` | OAuth Token（通常由 `prx auth login` 自动管理） |

### 功能特性

- **代码优化** — 专为代码生成和理解优化的模型
- **OAuth 认证** — 使用 OAuth 设备流，无需手动管理 API Key
- **工具调用** — 支持 function calling
- **流式输出** — 支持 SSE 流式传输

### 故障排除

**OAuth 认证失败**

- 重新运行 `prx auth login --provider openai-codex`
- 确认 OAuth Token 未过期

**模型不可用**

- 确认账号有权限访问 Codex 模型
- 检查 PRX 版本是否支持当前 Codex API

---

## GitHub Copilot {#github-copilot}

> 通过 GitHub Copilot Chat API 将 PRX 连接到 GitHub Copilot，使用 Device Flow OAuth 认证。

### 前置条件

- 有效的 GitHub Copilot 订阅（Individual、Business 或 Enterprise）
- GitHub 账号
- PRX 守护进程已运行

### 快速配置

#### 1. 认证

GitHub Copilot 使用 Device Flow OAuth 认证：

```bash
prx auth login --provider copilot
```

按提示在浏览器中完成 GitHub 授权。

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中设置：

```toml
default_provider = "copilot"
default_model = "gpt-4o"
```

别名：`github-copilot`

#### 3. 验证

```bash
prx status
```

### 可用模型

| 模型 | 上下文 | 视觉 | 工具调用 | 备注 |
|------|--------|------|----------|------|
| `gpt-4o` | 128K | 否 | 是 | Copilot Chat 默认模型 |
| `gpt-4` | 32K | 否 | 是 | GPT-4 基础版 |
| `gpt-3.5-turbo` | 16K | 否 | 是 | 轻量快速版 |

::: info
具体可用模型取决于你的 Copilot 订阅等级和 GitHub 的模型策略。
:::

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `default_provider` | String | - | 设为 `"copilot"` 或 `"github-copilot"` |
| `default_model` | String | - | 默认模型 |

### 功能特性

- **Device Flow OAuth** — 安全的浏览器授权流程，无需手动管理 Token
- **Copilot 订阅共用** — 使用已有的 Copilot 订阅，无需额外 API 费用
- **流式输出** — 支持 SSE 流式传输
- **工具调用** — 支持 function calling

### 限制

- 需要有效的 GitHub Copilot 订阅
- 可用模型受 GitHub 策略限制
- 速率限制取决于订阅等级
- OAuth Token 会定期过期，需要重新认证

### 故障排除

**OAuth 认证失败**

1. 确认 GitHub Copilot 订阅有效
2. 重新运行 `prx auth login --provider copilot`
3. 检查浏览器是否完成了授权流程

**Token 过期**

- PRX 会尝试自动刷新 Token
- 如果自动刷新失败，重新运行认证命令

---

## 自定义兼容端点 {#custom-compatible}

> 将任何兼容 OpenAI API 协议的端点接入 PRX，包括 LM Studio、vLLM、llama.cpp、LiteLLM、自建 API 代理等。

### 前置条件

- 一个运行中的 OpenAI 兼容 API 端点
- PRX 守护进程已运行

### 快速配置

#### 1. 确认端点

确保你的 API 端点支持 `/v1/chat/completions` 路由。

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中设置：

```toml
default_provider = "compatible"
default_model = "your-model-name"
api_url = "http://localhost:8080/v1"
api_key = "your-api-key"
```

#### 3. 验证

```bash
prx status
```

### 常见兼容端点

#### LM Studio

```toml
default_provider = "lmstudio"
default_model = "local-model"
api_url = "http://localhost:1234/v1"
```

别名：`lm-studio`

#### llama.cpp server

```toml
default_provider = "llamacpp"
default_model = "default"
api_url = "http://localhost:8080/v1"
```

别名：`llama.cpp`

#### vLLM

```toml
default_provider = "vllm"
default_model = "meta-llama/Llama-3-8b-instruct"
api_url = "http://localhost:8000/v1"
```

#### LiteLLM

```toml
default_provider = "litellm"
default_model = "gpt-4"
api_url = "http://localhost:4000/v1"
api_key = "your-litellm-key"
```

别名：`lite-llm`

#### Hugging Face Inference Endpoints

```toml
default_provider = "huggingface"
default_model = "tgi"
api_url = "https://xxxx.endpoints.huggingface.cloud/v1"
api_key = "hf_..."
```

环境变量：`HF_TOKEN` 或 `HUGGINGFACE_API_KEY`

#### 自定义代理

```toml
default_provider = "compatible"
default_model = "custom-model"
api_url = "https://your-proxy.example.com/v1"
api_key = "your-key"
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `default_provider` | String | - | 提供商名称（见各节） |
| `default_model` | String | - | 模型名称（取决于端点） |
| `api_url` | String | 必填 | API 端点 URL（需包含 `/v1`） |
| `api_key` | String? | `null` | API Key（如果端点需要认证） |
| `default_temperature` | f64 | `0.7` | 生成温度 |

### 可用模型

| 模型 | 上下文 | 视觉 | 工具调用 | 备注 |
|------|--------|------|----------|------|
| 取决于端点 | 取决于端点 | 取决于端点 | 取决于端点 | 由端点后端决定 |

### 功能特性

- **通用兼容** — 支持任何 OpenAI API 兼容端点
- **自托管** — 适合完全自托管、数据不出内网的场景
- **灵活配置** — 支持自定义 URL、认证方式
- **流式输出** — 如果端点支持 SSE 则自动启用
- **工具调用** — 如果端点支持 function calling 则自动启用

### 限制

- 功能支持完全取决于底层端点的实现
- 部分端点可能不支持流式输出或工具调用
- 错误格式可能与标准 OpenAI API 不同

### 故障排除

**连接失败**

1. 确认端点 URL 正确且可达
2. 确认 URL 包含 `/v1` 路径
3. 检查端点日志

**响应格式错误**

- 确认端点完全兼容 OpenAI Chat Completions API
- 某些端点（如旧版 llama.cpp）可能需要更新到最新版本

**工具调用不生效**

- 确认端点和底层模型支持 function calling
- 检查是否需要在端点配置中启用工具调用
