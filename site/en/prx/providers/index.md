---
title: LLM Providers
description: Overview of the 9+ LLM providers supported by PRX, including capability matrix, configuration, fallback chains, and routing.
---
# LLM Providers

PRX connects to large language models through **providers** -- pluggable backends that implement the `Provider` trait. Each provider handles authentication, request formatting, streaming, and error classification for a specific LLM API.

PRX ships with 9 built-in providers, an OpenAI-compatible endpoint for third-party services, and infrastructure for fallback chains and intelligent routing.

## Capability Matrix

| Provider | Key Models | Streaming | Vision | Tool Use | OAuth | Self-hosted |
|----------|-----------|-----------|--------|----------|-------|-------------|
| [Tensvode](#tensvode) | Local `tv serve` models (`Inkling-2`, `Qwen4`, `DeepSeek-V4.1`, GGUF/SafeTensors/`TVQPACK v5`) | Yes | Depends on model | Yes | No (local) | Yes |
| [Anthropic](#anthropic) | Claude Opus 4, Claude Sonnet 4 | Yes | Yes | Yes | Yes (Claude Code) | No |
| [OpenAI](#openai) | GPT-4o, o1, o3 | Yes | Yes | Yes | No | No |
| [Google Gemini](#google-gemini) | Gemini 2.0 Flash, Gemini 1.5 Pro | Yes | Yes | Yes | Yes (Gemini CLI) | No |
| [OpenAI Codex](/en/prx/providers/local-and-coding#openai-codex) | Codex models | Yes | No | Yes | Yes | No |
| [GitHub Copilot](/en/prx/providers/local-and-coding#github-copilot) | Copilot Chat models | Yes | No | Yes | Yes (Device Flow) | No |
| [Ollama](/en/prx/providers/local-and-coding#ollama) | Llama 3, Mistral, Qwen, any GGUF | Yes | Depends on model | Yes | No | Yes |
| [AWS Bedrock](#aws-bedrock) | Claude, Titan, Llama | Yes | Depends on model | Depends on model | AWS IAM | No |
| [GLM](#glm) | GLM-4, Zhipu, Minimax, Moonshot, Qwen, Z.AI | Yes | Depends on model | Depends on model | Yes (Minimax/Qwen) | No |
| [OpenRouter](#openrouter) | 200+ models from multiple vendors | Yes | Depends on model | Depends on model | No | No |
| [Custom Compatible](/en/prx/providers/local-and-coding#custom-compatible) | Any OpenAI-compatible API | Yes | Depends on endpoint | Depends on endpoint | No | Yes |

## Quick Configuration

Providers are configured in `~/.openprx/config.toml` (or `~/.openprx/config.toml`). At minimum, set the default provider and supply an API key:

```toml
# Select the default provider and model
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# API key (can also be set via ANTHROPIC_API_KEY env var)
api_key = "sk-ant-..."
```

For self-hosted providers like Tensvode or Ollama, specify the endpoint:

```toml
# First-class local Tensvode provider (default endpoint: http://127.0.0.1:18080/v1)
default_provider = "tensvode"
default_model = "inkling2-mini"
api_url = "http://127.0.0.1:18080/v1"
```

### Tensvode Local Provider {#tensvode}

PRX includes a dedicated `tensvode` provider (`--provider tensvode`) for connecting to local or private-mesh [Tensvode](/en/tensvode/) (`tv serve`) servers:

- **Endpoint resolution**: `api_url` > `PRX_TENSVODE_BASE_URL` > `TENSVODE_BASE_URL` > `http://127.0.0.1:18080/v1`.
- **J1 Model-Identity Handshake**: Verifies live `/health`, `/v1/models`, and `/v1/tensvode/receipt` digests (`base_sha256`, `adapter_sha256`, `tokenizer_sha256`, `template_sha256`) and rejects silent demo/Tier0 fallbacks during formal evaluation.
- **Loop-1 Decision & Research Integration**: Supports Tensvode `/v1/decisions` and structured `tv.tune.event.v1` telemetry events for `prx research`.

```bash
tv serve --model /path/to/model --require-real-model --host 127.0.0.1 --port 18080
prx init --provider tensvode --model <served-model-id> --native-tools
prx chat
```

For Ollama:

```toml
default_provider = "ollama"
default_model = "llama3:70b"
api_url = "http://localhost:11434"
```

Each provider resolves its API key from (in order):

1. The `api_key` field in `config.toml`
2. Provider-specific environment variable (e.g., `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`)
3. The generic `API_KEY` environment variable

See [Environment Variables](/en/prx/config/#environment) for the full list of supported variables.

## Fallback Chains with ReliableProvider

PRX wraps provider calls in a `ReliableProvider` layer that provides:

- **Automatic retry** with exponential backoff for transient failures (5xx, 429 rate limits, network timeouts)
- **Fallback chains** -- when the primary provider fails, requests are automatically routed to the next provider in the chain
- **Non-retryable error detection** -- client errors like invalid API keys (401/403) and unknown models (404) fail fast without wasting retries

Configure reliability in the `[reliability]` section:

```toml
[reliability]
max_retries = 3
fallback_providers = ["openai", "gemini"]
```

When the primary provider (e.g., Anthropic) returns a transient error, PRX retries up to `max_retries` times with backoff. If all retries are exhausted, it falls through to the first fallback provider. The fallback chain continues until a successful response or all providers are exhausted.

### Error Classification

The ReliableProvider classifies errors into two categories:

- **Retryable**: HTTP 5xx, 429 (rate limit), 408 (timeout), network errors
- **Non-retryable**: HTTP 4xx (except 429/408), invalid API keys, unknown models, malformed responses

Non-retryable errors skip retries and immediately fall through to the next provider, avoiding wasted latency.

## Router Integration

For advanced multi-model setups, PRX supports a heuristic LLM router that selects the optimal provider and model per request based on:

- **Capability scoring** -- matches query complexity to model strengths
- **Elo rating** -- tracks model performance over time
- **Cost optimization** -- prefers cheaper models for simple queries
- **Latency weighting** -- factors in response time
- **KNN semantic routing** -- uses historical query embeddings for similarity-based routing
- **Automix escalation** -- starts with a cheap model and escalates to a premium model when confidence is low

```toml
[router]
enabled = true
knn_enabled = true

[router.automix]
enabled = true
confidence_threshold = 0.7
premium_model_id = "anthropic/claude-sonnet-4-6"
```

See [Router Configuration](/en/prx/router/) for full details.

## Provider Pages

- [Anthropic (Claude)](#anthropic)
- [OpenAI](#openai)
- [Google Gemini](#google-gemini)
- [OpenAI Codex](/en/prx/providers/local-and-coding#openai-codex)
- [GitHub Copilot](/en/prx/providers/local-and-coding#github-copilot)
- [Ollama](/en/prx/providers/local-and-coding#ollama)
- [AWS Bedrock](#aws-bedrock)
- [GLM (Zhipu / Minimax / Moonshot / Qwen / Z.AI)](#glm)
- [OpenRouter](#openrouter)
- [Custom Compatible Endpoint](/en/prx/providers/local-and-coding#custom-compatible)

---

## Anthropic {#anthropic}

> Access Claude models (Opus, Sonnet, Haiku) via the Anthropic Messages API with native tool use, vision, prompt caching, and OAuth token auto-refresh.

### Prerequisites

- An Anthropic API key from [console.anthropic.com](https://console.anthropic.com/), **or**
- A Claude Code OAuth token (auto-detected from `~/.claude/.credentials.json`)

### Quick Setup

#### 1. Get API Key

1. Sign up at [console.anthropic.com](https://console.anthropic.com/)
2. Navigate to **API Keys** in the dashboard
3. Click **Create Key** and copy the key (starts with `sk-ant-`)

#### 2. Configure

```toml
[default]
provider = "anthropic"
model = "claude-sonnet-4-20250514"

[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
```

Or set the environment variable:

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

#### 3. Verify

```bash
prx doctor models
```

### Available Models

| Model | Context | Vision | Tool Use | Notes |
|-------|---------|--------|----------|-------|
| `claude-opus-4-20250514` | 200K | Yes | Yes | Most capable, best for complex reasoning |
| `claude-sonnet-4-20250514` | 200K | Yes | Yes | Best balance of speed and capability |
| `claude-haiku-3-5-20241022` | 200K | Yes | Yes | Fastest, most cost-effective |
| `claude-sonnet-4-6` | 200K | Yes | Yes | Latest Sonnet release |
| `claude-opus-4-6` | 200K | Yes | Yes | Latest Opus release |

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `api_key` | string | required | Anthropic API key (`sk-ant-...`) or OAuth token |
| `api_url` | string | `https://api.anthropic.com` | Custom API base URL (for proxies) |
| `model` | string | `claude-sonnet-4-20250514` | Default model to use |

### Features

#### Native Tool Calling

PRX sends tool definitions in Anthropic's native format with `input_schema`, avoiding lossy OpenAI-to-Anthropic format conversion. Tool results are properly wrapped as `tool_result` content blocks.

#### Vision (Image Analysis)

Images embedded in messages as `[IMAGE:data:image/png;base64,...]` markers are automatically converted to Anthropic's native `image` content blocks with proper `media_type` and `source_type` fields. Images up to 20 MB are supported (a warning is logged for payloads exceeding this size).

#### Prompt Caching

PRX automatically applies Anthropic's ephemeral prompt caching to reduce costs and latency:

- **System prompts** larger than ~1024 tokens (3 KB) receive a `cache_control` block
- **Conversations** with more than 4 non-system messages have the last message cached
- **Tool definitions** have the last tool marked with `cache_control: ephemeral`

No configuration is required; caching is applied transparently.

#### OAuth Token Auto-Refresh

When using Claude Code credentials, PRX automatically:

1. Detects cached OAuth tokens from `~/.claude/.credentials.json`
2. Proactively refreshes tokens 90 seconds before expiry
3. Retries on 401 responses with a fresh token
4. Persists refreshed credentials back to disk

This means `prx` can piggyback on an existing Claude Code login with zero additional configuration.

#### Claude Code Integration

PRX recognizes the following as Anthropic authentication sources:

| Source | Detection |
|--------|-----------|
| Direct API key | `sk-ant-api-...` prefix, sent via `x-api-key` header |
| OAuth setup token | `sk-ant-oat01-...` prefix, sent via `Authorization: Bearer` with `anthropic-beta` header |
| Claude Code cached credential | `~/.claude/.credentials.json` with `access_token` + `refresh_token` |
| Environment variable | `ANTHROPIC_API_KEY` |

#### Custom Base URL

To route through a proxy or alternative endpoint:

```toml
[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
api_url = "https://my-proxy.example.com"
```

### Provider Aliases

The following names all resolve to the Anthropic provider:

- `anthropic`
- `claude-code`
- `claude-cli`

### Troubleshooting

#### "Anthropic credentials not set"

PRX could not find any authentication. Ensure one of these is configured:

1. `ANTHROPIC_API_KEY` environment variable
2. `api_key` in `config.toml` under `[providers.anthropic]`
3. A valid `~/.claude/.credentials.json` from Claude Code

#### 401 Unauthorized

- **API key**: Verify it starts with `sk-ant-api-` and is not expired
- **OAuth token**: Run `prx auth login --provider anthropic` to re-authenticate, or restart Claude Code to refresh the token
- **Proxy issue**: If using a custom `api_url`, confirm the proxy forwards the `x-api-key` or `Authorization` header correctly

#### Image payload too large

Anthropic recommends images under 20 MB in base64-encoded form. Resize or compress large images before sending.

#### Prompt caching not working

Caching is automatic but requires:
- System prompt > 3 KB to trigger system-level caching
- More than 4 non-system messages to trigger conversation caching
- API version `2023-06-01` (set automatically by PRX)

---

## OpenAI {#openai}

> Access GPT models via the OpenAI Chat Completions API with native function calling, vision, and reasoning model support.

### Prerequisites

- An OpenAI API key from [platform.openai.com](https://platform.openai.com/)

### Quick Setup

#### 1. Get API Key

1. Sign up at [platform.openai.com](https://platform.openai.com/)
2. Navigate to **API Keys** in the left sidebar
3. Click **Create new secret key** and copy it (starts with `sk-`)

#### 2. Configure

```toml
[default]
provider = "openai"
model = "gpt-4o"

[providers.openai]
api_key = "${OPENAI_API_KEY}"
```

Or set the environment variable:

```bash
export OPENAI_API_KEY="sk-..."
```

#### 3. Verify

```bash
prx doctor models
```

### Available Models

| Model | Context | Vision | Tool Use | Notes |
|-------|---------|--------|----------|-------|
| `gpt-4o` | 128K | Yes | Yes | Best general-purpose model |
| `gpt-4o-mini` | 128K | Yes | Yes | Smaller, faster, cheaper |
| `gpt-4-turbo` | 128K | Yes | Yes | Previous generation flagship |
| `o3` | 128K | Yes | Yes | Reasoning model |
| `o4-mini` | 128K | Yes | Yes | Smaller reasoning model |
| `gpt-4` | 8K | No | Yes | Original GPT-4 |

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `api_key` | string | required | OpenAI API key (`sk-...`) |
| `api_url` | string | `https://api.openai.com/v1` | Custom API base URL |
| `model` | string | `gpt-4o` | Default model to use |

### Features

#### Native Function Calling

PRX sends tools in OpenAI's native `function` format. Tool definitions include `name`, `description`, and `parameters` (JSON Schema). The provider supports `tool_choice: "auto"` for automatic tool selection.

#### Vision

Vision-capable models (GPT-4o, GPT-4o-mini) can analyze images included in the conversation. Images are sent inline through the standard message format.

#### Reasoning Model Support

For reasoning models (o1, o3, o4-mini), PRX automatically handles the `reasoning_content` fallback. When the model returns output in `reasoning_content` instead of `content`, PRX extracts the reasoning text transparently.

#### Multi-turn Conversations

Full conversation history is preserved and sent to the API, including system prompts, user messages, assistant responses, and tool call/result pairs in OpenAI's native structured format.

#### Custom Base URL

To use a proxy, Azure OpenAI, or any OpenAI-compatible endpoint:

```toml
[providers.openai]
api_key = "${OPENAI_API_KEY}"
api_url = "https://my-proxy.example.com/v1"
```

#### Connection Warmup

On startup, PRX sends a lightweight `GET /models` request to establish TLS and HTTP/2 connection pooling, reducing latency on the first real request.

### Troubleshooting

#### "OpenAI API key not set"

Set the `OPENAI_API_KEY` environment variable or add `api_key` to `[providers.openai]` in your `config.toml`.

#### 429 Rate Limit

OpenAI enforces per-minute token and request limits. Solutions:
- Wait and retry (PRX handles this automatically with the reliable provider wrapper)
- Upgrade your OpenAI plan for higher rate limits
- Use `fallback_providers` to fall back to another provider during rate limiting

#### Empty response from reasoning models

If using o1/o3/o4-mini and getting empty responses, this is expected behavior when the model's output is entirely in `reasoning_content`. PRX automatically falls back to `reasoning_content` when `content` is empty.

---

## Google Gemini {#google-gemini}

> Access Gemini models via the Google Generative Language API with support for API keys, Gemini CLI OAuth tokens, and long context windows up to 2M tokens.

### Prerequisites

- A Google AI Studio API key from [aistudio.google.com](https://aistudio.google.com/app/apikey), **or**
- Gemini CLI installed and authenticated (`gemini` command), **or**
- A `GEMINI_API_KEY` or `GOOGLE_API_KEY` environment variable

### Quick Setup

#### 1. Get API Key

**Option A: API Key (recommended for most users)**

1. Visit [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Click **Create API key**
3. Copy the key

**Option B: Gemini CLI (zero-config for existing users)**

If you already use the Gemini CLI, PRX automatically detects your OAuth token from `~/.gemini/oauth_creds.json`. No additional configuration needed.

#### 2. Configure

```toml
[default]
provider = "gemini"
model = "gemini-2.5-flash"

[providers.gemini]
api_key = "${GEMINI_API_KEY}"
```

Or set the environment variable:

```bash
export GEMINI_API_KEY="AIza..."
```

#### 3. Verify

```bash
prx doctor models
```

### Available Models

| Model | Context | Vision | Tool Use | Notes |
|-------|---------|--------|----------|-------|
| `gemini-2.5-pro` | 1M | Yes | Yes | Most capable Gemini model |
| `gemini-2.5-flash` | 1M | Yes | Yes | Fast and cost-effective |
| `gemini-2.0-flash` | 1M | Yes | Yes | Previous generation flash |
| `gemini-1.5-pro` | 2M | Yes | Yes | Longest context window |
| `gemini-1.5-flash` | 1M | Yes | Yes | Previous generation |

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `api_key` | string | optional | Google AI API key (`AIza...`) |
| `model` | string | `gemini-2.5-flash` | Default model to use |

### Features

#### Multiple Authentication Methods

PRX resolves Gemini credentials in this priority order:

| Priority | Source | How it works |
|----------|--------|--------------|
| 1 | Explicit API key in config | Sent as `?key=` query parameter to public API |
| 2 | `GEMINI_API_KEY` env var | Same as above |
| 3 | `GOOGLE_API_KEY` env var | Same as above |
| 4 | Gemini CLI OAuth token | Sent as `Authorization: Bearer` to internal Code Assist API |

#### Gemini CLI OAuth Integration

If you have authenticated with the Gemini CLI (`gemini` command), PRX automatically:

1. Reads `~/.gemini/oauth_creds.json`
2. Checks token expiry (skips expired tokens with a warning)
3. Routes requests to Google's internal Code Assist API (`cloudcode-pa.googleapis.com`) using the proper envelope format

This means existing Gemini CLI users can use PRX with zero additional setup.

#### Long Context Windows

Gemini models support extremely long context windows (up to 2M tokens for Gemini 1.5 Pro). PRX sets `maxOutputTokens` to 8192 by default. The full conversation history is sent as `contents` with proper role mapping (`user`/`model`).

#### System Instructions

System prompts are sent using Gemini's native `systemInstruction` field (not as a regular message), ensuring they are handled correctly by the model.

#### Automatic Model Name Formatting

PRX automatically prepends `models/` to model names when needed. Both `gemini-2.5-flash` and `models/gemini-2.5-flash` work correctly.

### Provider Aliases

The following names all resolve to the Gemini provider:

- `gemini`
- `google`
- `google-gemini`

### Troubleshooting

#### "Gemini API key not found"

PRX could not find any authentication. Options:

1. Set `GEMINI_API_KEY` environment variable
2. Run the `gemini` CLI to authenticate (tokens will be reused automatically)
3. Get an API key from [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
4. Run `prx init` to configure interactively

#### "400 Bad Request: API key not valid" with Gemini CLI

This occurs when OAuth tokens from the Gemini CLI are sent to the public API endpoint. PRX handles this by routing OAuth tokens to the internal `cloudcode-pa.googleapis.com` endpoint automatically. If you see this error, ensure you are using the latest version of PRX.

#### "Gemini CLI OAuth token expired"

Re-run the `gemini` CLI to refresh your token. PRX does not refresh Gemini CLI tokens automatically (unlike Anthropic OAuth tokens).

#### 403 Forbidden

Your API key may not have the Generative Language API enabled. Go to the [Google Cloud Console](https://console.cloud.google.com/) and enable the **Generative Language API** for your project.

---

## AWS Bedrock {#aws-bedrock}

> Access foundation models (Claude, Titan, Llama, Mistral, and more) through AWS Bedrock's Converse API with SigV4 authentication, native tool calling, and prompt caching.

### Prerequisites

- An AWS account with Bedrock model access enabled
- AWS credentials (Access Key ID + Secret Access Key) with `bedrock:InvokeModel` permissions

### Quick Setup

#### 1. Enable Model Access

1. Open the [AWS Bedrock Console](https://console.aws.amazon.com/bedrock/)
2. Navigate to **Model access** in the left sidebar
3. Request access to the models you want to use (e.g., Anthropic Claude, Meta Llama)

#### 2. Configure AWS Credentials

```bash
export AWS_ACCESS_KEY_ID="AKIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_REGION="us-east-1"  # optional, defaults to us-east-1
```

#### 3. Configure PRX

```toml
[default]
provider = "bedrock"
model = "anthropic.claude-sonnet-4-20250514-v1:0"
```

#### 4. Verify

```bash
prx doctor models
```

### Available Models

Model IDs follow the Bedrock format `<provider>.<model>-<version>`:

| Model ID | Provider | Context | Vision | Tool Use | Notes |
|----------|----------|---------|--------|----------|-------|
| `anthropic.claude-sonnet-4-20250514-v1:0` | Anthropic | 200K | Yes | Yes | Claude Sonnet 4 |
| `anthropic.claude-sonnet-4-6-v1:0` | Anthropic | 200K | Yes | Yes | Latest Claude Sonnet |
| `anthropic.claude-opus-4-6-v1:0` | Anthropic | 200K | Yes | Yes | Claude Opus |
| `anthropic.claude-3-5-haiku-20241022-v1:0` | Anthropic | 200K | Yes | Yes | Fast Claude model |
| `meta.llama3-1-70b-instruct-v1:0` | Meta | 128K | No | Yes | Llama 3.1 70B |
| `mistral.mistral-large-2407-v1:0` | Mistral | 128K | No | Yes | Mistral Large |
| `amazon.titan-text-premier-v1:0` | Amazon | 32K | No | No | Amazon Titan |

Check [AWS Bedrock documentation](https://docs.aws.amazon.com/bedrock/latest/userguide/models-supported.html) for the full list of available models in your region.

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `model` | string | required | Bedrock model ID (e.g., `anthropic.claude-sonnet-4-6`) |

Authentication is handled entirely through AWS environment variables:

| Environment Variable | Required | Description |
|---------------------|----------|-------------|
| `AWS_ACCESS_KEY_ID` | Yes | AWS access key ID |
| `AWS_SECRET_ACCESS_KEY` | Yes | AWS secret access key |
| `AWS_SESSION_TOKEN` | No | Temporary session token (for assumed roles) |
| `AWS_REGION` | No | AWS region (default: `us-east-1`) |
| `AWS_DEFAULT_REGION` | No | Fallback region if `AWS_REGION` is not set |

### Features

#### Zero-Dependency SigV4 Signing

PRX implements AWS SigV4 request signing using only `hmac` and `sha2` crates, with no dependency on the AWS SDK. This keeps the binary small and avoids SDK version conflicts. The signing includes:

- HMAC-SHA256 key derivation chain
- Canonical request construction with sorted headers
- `x-amz-security-token` support for temporary credentials

#### Converse API

PRX uses Bedrock's Converse API (not the legacy InvokeModel API), which provides:
- A unified message format across all model providers
- Structured tool calling with `toolUse` and `toolResult` blocks
- System prompt support
- Consistent response format

#### Native Tool Calling

Tools are sent using Bedrock's native `toolConfig` format with `toolSpec` definitions including `name`, `description`, and `inputSchema`. Tool results are wrapped as `toolResult` content blocks within `user` messages.

#### Prompt Caching

PRX applies Bedrock's prompt caching heuristics (using the same thresholds as the Anthropic provider):
- System prompts > 3 KB receive a `cachePoint` block
- Conversations with > 4 non-system messages have the last message annotated with a `cachePoint`

#### URL Encoding for Model IDs

Bedrock model IDs containing colons (e.g., `v1:0`) require special handling. PRX:
- Sends raw colons in the HTTP URL (as reqwest does)
- Encodes colons as `%3A` in the canonical URI for SigV4 signing
- This dual approach ensures both HTTP routing and signature verification succeed

### Provider Aliases

The following names resolve to the Bedrock provider:

- `bedrock`
- `aws-bedrock`

### Troubleshooting

#### "AWS Bedrock credentials not set"

Ensure both `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` are set as environment variables. PRX does not read from `~/.aws/credentials` or `~/.aws/config`.

#### 403 AccessDeniedException

Common causes:
- The IAM user/role does not have `bedrock:InvokeModel` permission
- You have not requested access to the model in the Bedrock console
- The model is not available in your configured region

#### SignatureDoesNotMatch

This usually indicates clock skew. Ensure your system clock is synchronized:
```bash
# Linux
sudo ntpdate pool.ntp.org
# macOS
sudo sntp -sS pool.ntp.org
```

#### Model not available in region

Not all models are available in all regions. Check the [Bedrock model availability matrix](https://docs.aws.amazon.com/bedrock/latest/userguide/models-regions.html) and adjust `AWS_REGION` accordingly.

#### Using temporary credentials (STS)

If you are using AWS STS (assumed roles, SSO), set all three variables:
```bash
export AWS_ACCESS_KEY_ID="ASIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_SESSION_TOKEN="..."
```

The session token is automatically included in the SigV4 signature as the `x-amz-security-token` header.

---

## GLM (Zhipu AI) {#glm}

> Access Zhipu GLM models and a family of Chinese AI providers through a unified configuration. Includes aliases for Minimax, Moonshot (Kimi), Qwen (DashScope), and Z.AI.

### Prerequisites

- A Zhipu AI API key from [open.bigmodel.cn](https://open.bigmodel.cn/) (for GLM models), **or**
- API keys for the specific provider you want to use (Minimax, Moonshot, Qwen, etc.)

### Quick Setup

#### 1. Get API Key

1. Sign up at [open.bigmodel.cn](https://open.bigmodel.cn/)
2. Navigate to the API Keys section
3. Create a new key (format: `id.secret`)

#### 2. Configure

```toml
[default]
provider = "glm"
model = "glm-4-plus"

[providers.glm]
api_key = "${GLM_API_KEY}"
```

Or set the environment variable:

```bash
export GLM_API_KEY="abc123.secretXYZ"
```

#### 3. Verify

```bash
prx doctor models
```

### Available Models

#### GLM Models

| Model | Context | Vision | Tool Use | Notes |
|-------|---------|--------|----------|-------|
| `glm-4-plus` | 128K | Yes | Yes | Most capable GLM model |
| `glm-4` | 128K | Yes | Yes | Standard GLM-4 |
| `glm-4-flash` | 128K | Yes | Yes | Fast and cost-effective |
| `glm-4v` | 128K | Yes | Yes | Vision-optimized |

#### Aliased Providers

PRX also supports these providers as aliases that route through the OpenAI-compatible interface:

| Provider | Alias Names | Base URL | Key Models |
|----------|-------------|----------|------------|
| **Minimax** | `minimax`, `minimax-intl`, `minimax-cn` | `api.minimax.io/v1` (intl), `api.minimaxi.com/v1` (CN) | `MiniMax-Text-01`, `abab6.5s` |
| **Moonshot** | `moonshot`, `kimi`, `moonshot-intl`, `kimi-cn` | `api.moonshot.ai/v1` (intl), `api.moonshot.cn/v1` (CN) | `moonshot-v1-128k`, `moonshot-v1-32k` |
| **Qwen** | `qwen`, `dashscope`, `qwen-intl`, `qwen-us` | `dashscope.aliyuncs.com` (CN), `dashscope-intl.aliyuncs.com` (intl) | `qwen-max`, `qwen-plus`, `qwen-turbo` |
| **Z.AI** | `zai`, `z.ai`, `zai-cn` | `api.z.ai/api/coding/paas/v4` (global), `open.bigmodel.cn/api/coding/paas/v4` (CN) | Z.AI coding models |

### Configuration Reference

#### GLM (Native Provider)

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `api_key` | string | required | GLM API key in `id.secret` format |
| `model` | string | required | GLM model name |

#### Aliased Providers (OpenAI-Compatible)

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `api_key` | string | required | Provider-specific API key |
| `api_url` | string | auto-detected | Override the default base URL |
| `model` | string | required | Model name |

### Features

#### JWT Authentication

GLM uses JWT-based authentication rather than plain API keys. PRX automatically:

1. Splits the API key into `id` and `secret` components
2. Generates a JWT token with:
   - Header: `{"alg":"HS256","typ":"JWT","sign_type":"SIGN"}`
   - Payload: `{"api_key":"<id>","exp":<expiry_ms>,"timestamp":<now_ms>}`
   - Signature: HMAC-SHA256 with the secret key
3. Caches the JWT for 3 minutes (token expires at 3.5 minutes)
4. Sends it as `Authorization: Bearer <jwt>`

#### Regional Endpoints

Most aliased providers offer both international and China-mainland endpoints:

```toml
# International (default for most)
provider = "moonshot-intl"

# China mainland
provider = "moonshot-cn"

# Explicit regional variants
provider = "qwen-us"      # US region
provider = "qwen-intl"    # International
provider = "qwen-cn"      # China mainland
```

#### Minimax OAuth Support

Minimax supports OAuth token authentication:

```bash
export MINIMAX_OAUTH_TOKEN="..."
export MINIMAX_OAUTH_REFRESH_TOKEN="..."
```

Set `provider = "minimax-oauth"` or `provider = "minimax-oauth-cn"` to use OAuth instead of API key authentication.

#### Qwen OAuth and Coding Modes

Qwen offers additional access modes:

- **Qwen OAuth**: `provider = "qwen-oauth"` or `provider = "qwen-code"` for OAuth-based access
- **Qwen Coding**: `provider = "qwen-coding"` or `provider = "dashscope-coding"` for the coding-specialized API endpoint

### Provider Aliases Reference

| Alias | Resolves To | Endpoint |
|-------|-------------|----------|
| `glm`, `zhipu`, `glm-global`, `zhipu-global` | GLM (global) | `api.z.ai/api/paas/v4` |
| `glm-cn`, `zhipu-cn`, `bigmodel` | GLM (CN) | `open.bigmodel.cn/api/paas/v4` |
| `minimax`, `minimax-intl`, `minimax-global` | MiniMax (intl) | `api.minimax.io/v1` |
| `minimax-cn`, `minimaxi` | MiniMax (CN) | `api.minimaxi.com/v1` |
| `moonshot`, `kimi`, `moonshot-cn`, `kimi-cn` | Moonshot (CN) | `api.moonshot.cn/v1` |
| `moonshot-intl`, `kimi-intl`, `kimi-global` | Moonshot (intl) | `api.moonshot.ai/v1` |
| `qwen`, `dashscope`, `qwen-cn` | Qwen (CN) | `dashscope.aliyuncs.com` |
| `qwen-intl`, `dashscope-intl` | Qwen (intl) | `dashscope-intl.aliyuncs.com` |
| `qwen-us`, `dashscope-us` | Qwen (US) | `dashscope-us.aliyuncs.com` |
| `zai`, `z.ai` | Z.AI (global) | `api.z.ai/api/coding/paas/v4` |
| `zai-cn`, `z.ai-cn` | Z.AI (CN) | `open.bigmodel.cn/api/coding/paas/v4` |

### Troubleshooting

#### "GLM API key not set or invalid format"

The GLM API key must be in `id.secret` format (contains exactly one dot). Verify your key format:
```
abc123.secretXYZ  # correct
abc123secretXYZ   # wrong - missing dot
```

#### JWT generation fails

Ensure your system clock is accurate. JWT tokens include a timestamp and expire after 3.5 minutes.

#### MiniMax "role: system" rejected

MiniMax does not accept `role: system` messages. PRX automatically merges system message content into the first user message when using MiniMax providers.

#### Qwen/DashScope timeout

Qwen's DashScope API requires HTTP/1.1 (not HTTP/2). PRX automatically forces HTTP/1.1 for DashScope endpoints. If you experience timeouts, ensure your network allows HTTP/1.1 connections.

#### Regional endpoint errors

If you get connection errors, try switching between regional endpoints:
- China users: Use `*-cn` variants
- International users: Use `*-intl` or base variants
- US-based users: Try `qwen-us` for Qwen

---

## OpenRouter {#openrouter}

> Access 200+ models from multiple providers (OpenAI, Anthropic, Google, Meta, Mistral, and more) through a single API key and unified interface.

### Prerequisites

- An OpenRouter API key from [openrouter.ai](https://openrouter.ai/)

### Quick Setup

#### 1. Get API Key

1. Sign up at [openrouter.ai](https://openrouter.ai/)
2. Go to **Keys** in your dashboard
3. Click **Create Key** and copy it (starts with `sk-or-`)

#### 2. Configure

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[providers.openrouter]
api_key = "${OPENROUTER_API_KEY}"
```

Or set the environment variable:

```bash
export OPENROUTER_API_KEY="sk-or-..."
```

#### 3. Verify

```bash
prx doctor models
```

### Available Models

OpenRouter provides access to hundreds of models. Some popular options:

| Model | Provider | Context | Vision | Tool Use | Notes |
|-------|----------|---------|--------|----------|-------|
| `anthropic/claude-sonnet-4` | Anthropic | 200K | Yes | Yes | Claude Sonnet 4 |
| `anthropic/claude-opus-4` | Anthropic | 200K | Yes | Yes | Claude Opus 4 |
| `openai/gpt-4o` | OpenAI | 128K | Yes | Yes | GPT-4o |
| `openai/o3` | OpenAI | 128K | Yes | Yes | Reasoning model |
| `google/gemini-2.5-pro` | Google | 1M | Yes | Yes | Gemini Pro |
| `google/gemini-2.5-flash` | Google | 1M | Yes | Yes | Gemini Flash |
| `meta-llama/llama-3.1-405b-instruct` | Meta | 128K | No | Yes | Largest open model |
| `deepseek/deepseek-chat` | DeepSeek | 128K | No | Yes | DeepSeek V3 |
| `mistralai/mistral-large` | Mistral | 128K | No | Yes | Mistral Large |
| `x-ai/grok-2` | xAI | 128K | No | Yes | Grok 2 |

Browse the full model list at [openrouter.ai/models](https://openrouter.ai/models).

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `api_key` | string | required | OpenRouter API key (`sk-or-...`) |
| `model` | string | required | Model ID in `provider/model` format |

### Features

#### Unified Multi-Provider Access

With a single OpenRouter API key, you can access models from OpenAI, Anthropic, Google, Meta, Mistral, Cohere, and many more. This eliminates the need to manage multiple API keys.

#### OpenAI-Compatible API

OpenRouter exposes an OpenAI-compatible Chat Completions API at `https://openrouter.ai/api/v1/chat/completions`. PRX sends requests with:

- `Authorization: Bearer <key>` for authentication
- `HTTP-Referer: https://github.com/theonlyhennygod/prx` for app identification
- `X-Title: PRX` for app name attribution

#### Native Tool Calling

Tools are sent in OpenAI's native function-calling format. The provider supports `tool_choice: "auto"` and properly handles structured tool call responses including `tool_call_id` mapping for multi-turn tool interactions.

#### Multi-Turn Conversation History

Full conversation history is preserved with proper structured formatting:
- Assistant messages with tool calls are serialized with `tool_calls` arrays
- Tool result messages include `tool_call_id` references
- System, user, and assistant messages are passed through directly

#### Connection Warmup

On startup, PRX sends a lightweight request to `https://openrouter.ai/api/v1/auth/key` to verify the API key and establish TLS/HTTP2 connection pooling.

#### Model Routing

OpenRouter supports model routing and fallback at the API level. You can also use PRX's built-in `fallback_providers` for client-side fallback:

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[reliability]
fallback_providers = ["openai"]
```

### Default Provider

OpenRouter is PRX's default provider. If no `provider` is specified in your configuration, PRX defaults to OpenRouter.

### Troubleshooting

#### "OpenRouter API key not set"

Set the `OPENROUTER_API_KEY` environment variable or add `api_key` under `[providers.openrouter]` in your `config.toml`. You can also run `prx init` for interactive setup.

#### 402 Payment Required

Your OpenRouter account has insufficient credits. Add credits at [openrouter.ai/credits](https://openrouter.ai/credits).

#### Model-specific errors

Different models on OpenRouter have different capabilities and rate limits. If a specific model returns errors:
- Check if the model supports tool calling (not all do)
- Verify the model is not deprecated on OpenRouter
- Try a different model variant

#### Slow responses

OpenRouter routes to the underlying provider. Response time depends on:
- The model provider's current load
- Your geographic distance from the provider
- The model size and context length

Consider using `fallback_providers` to fail over to a direct provider connection if OpenRouter is slow.

#### Rate limiting

OpenRouter has its own rate limits in addition to underlying provider limits. If rate-limited:
- Check your usage at [openrouter.ai/usage](https://openrouter.ai/usage)
- Upgrade your plan for higher limits
- Use PRX's reliable provider wrapper for automatic retry with backoff
