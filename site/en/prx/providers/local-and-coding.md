---
title: Local & Coding Providers
---

# Local & Coding Providers

---

## Ollama {#ollama}

> Run LLMs locally or on self-hosted infrastructure with Ollama. Supports vision, native tool calling, reasoning models, and optional cloud routing via Ollama Cloud.

### Prerequisites

- [Ollama](https://ollama.com/) installed and running locally, **or**
- A remote Ollama instance with network access

### Quick Setup

#### 1. Install Ollama

```bash
# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh

# Start the server
ollama serve
```

#### 2. Pull a Model

```bash
ollama pull qwen3
```

#### 3. Configure

```toml
[default]
provider = "ollama"
model = "qwen3"
```

No API key is required for local usage.

#### 4. Verify

```bash
prx doctor models
```

### Available Models

Any model available through Ollama can be used. Popular choices include:

| Model | Parameters | Vision | Tool Use | Notes |
|-------|-----------|--------|----------|-------|
| `qwen3` | 8B | No | Yes | Excellent multilingual coding model |
| `qwen2.5-coder` | 7B | No | Yes | Specialized for code |
| `llama3.1` | 8B/70B/405B | No | Yes | Meta's open model family |
| `mistral-nemo` | 12B | No | Yes | Efficient reasoning |
| `deepseek-r1` | 7B/14B/32B | No | Yes | Reasoning model |
| `llava` | 7B/13B | Yes | No | Vision + language |
| `gemma2` | 9B/27B | No | Yes | Google's open model |
| `codellama` | 7B/13B/34B | No | No | Code-specialized Llama |

Run `ollama list` to see your installed models.

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `api_key` | string | optional | API key for remote/cloud Ollama instances |
| `api_url` | string | `http://localhost:11434` | Ollama server base URL |
| `model` | string | required | Model name (e.g., `qwen3`, `llama3.1:70b`) |
| `reasoning` | bool | optional | Enable `think` mode for reasoning models |

### Features

#### Zero Configuration for Local Use

When running Ollama locally, no API key or special configuration is needed. PRX automatically connects to `http://localhost:11434`.

#### Native Tool Calling

PRX uses Ollama's native `/api/chat` tool-calling support. Tool definitions are sent in the request body and structured `tool_calls` are returned by compatible models (qwen2.5, llama3.1, mistral-nemo, etc.).

PRX also handles quirky model behaviors:
- **Nested tool calls**: `{"name": "tool_call", "arguments": {"name": "shell", ...}}` are automatically unwrapped
- **Prefixed names**: `tool.shell` is normalized to `shell`
- **Tool result mapping**: Tool call IDs are tracked and mapped to `tool_name` fields in follow-up tool result messages

#### Vision Support

Vision-capable models (e.g., LLaVA) receive images via Ollama's native `images` field. PRX automatically extracts base64 image data from `[IMAGE:...]` markers and sends them as separate image entries.

#### Reasoning Mode

For reasoning models (QwQ, DeepSeek-R1, etc.), enable the `think` parameter:

```toml
[providers.ollama]
reasoning = true
```

This sends `"think": true` in the request, enabling the model's internal reasoning process. If the model returns only a `thinking` field with empty content, PRX provides a graceful fallback message.

#### Remote and Cloud Instances

To connect to a remote Ollama server:

```toml
[providers.ollama]
api_url = "https://my-ollama-server.example.com:11434"
api_key = "${OLLAMA_API_KEY}"
```

Authentication is only sent for non-local endpoints (when the host is not `localhost`, `127.0.0.1`, or `::1`).

#### Cloud Routing

Append `:cloud` to a model name to force routing through a remote Ollama instance:

```bash
prx chat --model "qwen3:cloud"
```

Cloud routing requires:
- A non-local `api_url`
- An `api_key` configured

#### Extended Timeout

Ollama requests use a 300-second timeout (compared to 120 seconds for cloud providers), accounting for the potentially slower inference on local hardware.

### Troubleshooting

#### "Is Ollama running?"

The most common error. Solutions:
- Start the server: `ollama serve`
- Check if the port is accessible: `curl http://localhost:11434`
- If using a custom port, update `api_url` in your config

#### Model not found

Pull the model first:
```bash
ollama pull qwen3
```

#### Empty responses

Some reasoning models may return only `thinking` content without a final response. This usually means the model stopped prematurely. Try:
- Sending the request again
- Using a different model
- Disabling reasoning mode if the model does not support it well

#### Tool calls not working

Not all Ollama models support tool calling. Models known to work well:
- `qwen2.5` / `qwen3`
- `llama3.1`
- `mistral-nemo`
- `command-r`

#### Cloud routing errors

- "requested cloud routing, but Ollama endpoint is local": Set `api_url` to a remote server
- "requested cloud routing, but no API key is configured": Set `api_key` or `OLLAMA_API_KEY`

---

## OpenAI Codex {#openai-codex}

> Access OpenAI's Codex models via the ChatGPT Responses API using GitHub Copilot's OAuth2 authentication flow. Provides access to GPT-5.x Codex models with reasoning capabilities and native tool calling.

### Prerequisites

- A ChatGPT Plus, Team, or Enterprise subscription
- An existing Codex CLI or GitHub Copilot OAuth2 token, **or** willingness to run the `prx auth login` flow

### Quick Setup

#### 1. Authenticate

```bash
prx auth login --provider openai-codex
```

This initiates the GitHub OAuth device flow and stores tokens in `~/.openprx/`.

#### 2. Configure

```toml
[default]
provider = "openai-codex"
model = "gpt-5.3-codex"
```

#### 3. Verify

```bash
prx doctor models
```

### Available Models

| Model | Context | Vision | Tool Use | Notes |
|-------|---------|--------|----------|-------|
| `gpt-5.3-codex` | 128K | Yes | Yes | Latest Codex model, highest capability |
| `gpt-5.2-codex` | 128K | Yes | Yes | Previous generation Codex |
| `gpt-5.1-codex` | 128K | Yes | Yes | Stable Codex release |
| `gpt-5.1-codex-mini` | 128K | Yes | Yes | Smaller, faster Codex variant |
| `gpt-5-codex` | 128K | Yes | Yes | First generation Codex 5 |
| `o3` | 128K | Yes | Yes | OpenAI reasoning model |
| `o4-mini` | 128K | Yes | Yes | Smaller reasoning model |

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `model` | string | `gpt-5.3-codex` | Default Codex model to use |

No API key is needed in the config. Authentication is handled through the OAuth flow stored in `~/.openprx/`.

### Features

#### Responses API

Unlike the standard OpenAI provider which uses the Chat Completions API, the Codex provider uses the newer Responses API (`/codex/responses`) with:

- SSE streaming with real-time delta text events
- Structured `function_call` output items for tool use
- Reasoning effort control (`minimal` / `low` / `medium` / `high` / `xhigh`)
- Reasoning summaries in response metadata

#### Automatic Reasoning Effort

PRX automatically adjusts reasoning effort based on the model:

| Model | `minimal` | `xhigh` |
|-------|-----------|---------|
| `gpt-5.2-codex` / `gpt-5.3-codex` | Clamped to `low` | Allowed |
| `gpt-5.1` | Allowed | Clamped to `high` |
| `gpt-5.1-codex-mini` | Clamped to `medium` | Clamped to `high` |

Override with the `ZEROCLAW_CODEX_REASONING_EFFORT` environment variable.

#### Native Tool Calling

Tool definitions are sent in the Responses API format with `type: "function"`, `name`, `description`, and `parameters`. Tool names containing dots (e.g., `email.execute`) are automatically sanitized to underscores (`email_execute`) with a reverse mapping to restore original names in results.

#### OAuth2 Token Management

PRX manages the full OAuth2 lifecycle:

1. **Login**: `prx auth login --provider openai-codex` initiates the device code flow
2. **Token storage**: Tokens are stored encrypted in `~/.openprx/`
3. **Auto-refresh**: Expired access tokens are automatically refreshed using the stored refresh token
4. **Codex CLI import**: If you have an existing Codex CLI installation, PRX can import its tokens automatically

#### Stream Handling

The provider handles SSE streams with:
- Idle timeout (45 seconds by default, configurable via `ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS`)
- Maximum response size (4 MB)
- Graceful handling of `[DONE]` markers and terminal response events
- Automatic content-type detection (SSE vs JSON)

### Environment Variables

| Variable | Description |
|----------|-------------|
| `ZEROCLAW_CODEX_REASONING_EFFORT` | Override reasoning effort (`minimal` / `low` / `medium` / `high` / `xhigh`) |
| `ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS` | Stream idle timeout in seconds (default: 45, minimum: 5) |

### Troubleshooting

#### "OpenAI Codex auth profile not found"

Run `prx auth login --provider openai-codex` to authenticate. This requires a ChatGPT subscription.

#### "OpenAI Codex account id not found"

The JWT token does not contain an account ID. Re-authenticate with `prx auth login --provider openai-codex`.

#### Stream timeout errors

If you see `provider_response_timeout kind=stream_idle_timeout`, the model is taking too long to respond. Options:
- Increase the timeout: `export ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS=120`
- Use a faster model like `gpt-5.1-codex-mini`

#### "payload_too_large" error

The response exceeded 4 MB. This usually indicates an unusually large model response. Try breaking your request into smaller parts.

---

## GitHub Copilot {#github-copilot}

> Access GitHub Copilot Chat models via the Copilot API with automatic OAuth device-flow authentication and token management.

### Prerequisites

- A GitHub account with an active **Copilot Individual**, **Copilot Business**, or **Copilot Enterprise** subscription
- Optionally, a GitHub personal access token (otherwise, interactive device-flow login is used)

### Quick Setup

#### 1. Authenticate

On first use, PRX will prompt you to authenticate via GitHub's device code flow:

```
GitHub Copilot authentication is required.
Visit: https://github.com/login/device
Code: XXXX-XXXX
Waiting for authorization...
```

Alternatively, provide a GitHub token directly:

```bash
export GITHUB_TOKEN="ghp_..."
```

#### 2. Configure

```toml
[default]
provider = "copilot"
model = "gpt-4o"
```

#### 3. Verify

```bash
prx doctor models
```

### Available Models

GitHub Copilot provides access to a curated set of models. The exact models available depend on your Copilot subscription tier:

| Model | Context | Vision | Tool Use | Notes |
|-------|---------|--------|----------|-------|
| `gpt-4o` | 128K | Yes | Yes | Default Copilot model |
| `gpt-4o-mini` | 128K | Yes | Yes | Faster, cost-effective |
| `claude-sonnet-4` | 200K | Yes | Yes | Available on Copilot Enterprise |
| `o3-mini` | 128K | No | Yes | Reasoning model |

Model availability may vary based on your GitHub Copilot plan and GitHub's current model offerings.

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `api_key` | string | optional | GitHub personal access token (`ghp_...` or `gho_...`) |
| `model` | string | `gpt-4o` | Default model to use |

### Features

#### Zero-Config Authentication

The Copilot provider implements the same OAuth device-code flow used by VS Code's Copilot extension:

1. **Device code request**: PRX requests a device code from GitHub
2. **User authorization**: You visit `github.com/login/device` and enter the code
3. **Token exchange**: The GitHub OAuth token is exchanged for a short-lived Copilot API key
4. **Automatic caching**: Tokens are cached to `~/.openprx/copilot/` with secure file permissions (0600)
5. **Auto-refresh**: Expired Copilot API keys are automatically re-exchanged without re-authentication

#### Secure Token Storage

Tokens are stored with strict security:
- Directory: `~/.openprx/copilot/` with 0700 permissions
- Files: `access-token` and `api-key.json` with 0600 permissions
- On non-Unix platforms, standard file creation is used

#### Dynamic API Endpoint

The Copilot API key response includes an `endpoints.api` field that specifies the actual API endpoint. PRX respects this, falling back to `https://api.githubcopilot.com` when no endpoint is specified.

#### Native Tool Calling

Tools are sent in OpenAI-compatible format via the Copilot Chat Completions API (`/chat/completions`). The provider supports `tool_choice: "auto"` for automatic tool selection.

#### Editor Headers

Requests include standard Copilot editor identification headers:
- `Editor-Version: vscode/1.85.1`
- `Editor-Plugin-Version: copilot/1.155.0`
- `User-Agent: GithubCopilot/1.155.0`

### Troubleshooting

#### "Failed to get Copilot API key (401/403)"

Your GitHub OAuth token may be expired or your Copilot subscription is inactive:
- Ensure your GitHub account has an active Copilot subscription
- PRX automatically clears the cached access token on 401/403 and will re-prompt for device-flow login

#### "Timed out waiting for GitHub authorization"

The device code flow has a 15-minute timeout. If it expires:
- Run your PRX command again to get a new code
- Make sure you visit the correct URL and enter the exact code shown

#### "GitHub device authorization expired"

The device code has expired. Simply retry your command to start a new authorization flow.

#### Models not available

The available models depend on your Copilot subscription tier:
- **Copilot Individual**: GPT-4o, GPT-4o-mini
- **Copilot Business/Enterprise**: May include additional models like Claude

Check your subscription at [github.com/settings/copilot](https://github.com/settings/copilot).

#### Rate limiting

GitHub Copilot has its own rate limits separate from OpenAI. If you encounter rate limiting, consider using `fallback_providers` in your PRX configuration to fall back to another provider.

---

## Custom Compatible {#custom-compatible}

> Connect PRX to any LLM API that follows the OpenAI Chat Completions format. Works with LiteLLM, vLLM, Groq, Mistral, xAI, Venice, Vercel AI, Cloudflare AI, HuggingFace Inference, and any other OpenAI-compatible service.

### Prerequisites

- A running LLM API that implements the OpenAI Chat Completions format (`/v1/chat/completions` or `/chat/completions`)
- An API key (if required by the service)

### Quick Setup

#### 1. Identify Your Endpoint

Determine the base URL and authentication method for your API. For example:

- Groq: `https://api.groq.com/openai/v1`
- Mistral: `https://api.mistral.ai/v1`
- xAI: `https://api.x.ai/v1`
- Local vLLM: `http://localhost:8000/v1`
- LiteLLM proxy: `http://localhost:4000`

#### 2. Configure

```toml
[default]
provider = "compatible"
model = "your-model-name"

[providers.compatible]
api_key = "${YOUR_API_KEY}"
api_url = "https://api.your-provider.com/v1"
```

#### 3. Verify

```bash
prx doctor models
```

### Built-in Compatible Providers

PRX includes pre-configured aliases for popular OpenAI-compatible services:

| Provider Name | Aliases | Base URL | Auth Style |
|--------------|---------|----------|------------|
| Venice | `venice` | `https://api.venice.ai` | Bearer |
| Vercel AI | `vercel`, `vercel-ai` | `https://api.vercel.ai` | Bearer |
| Cloudflare AI | `cloudflare`, `cloudflare-ai` | `https://gateway.ai.cloudflare.com/v1` | Bearer |
| Groq | `groq` | `https://api.groq.com/openai/v1` | Bearer |
| Mistral | `mistral` | `https://api.mistral.ai/v1` | Bearer |
| xAI | `xai`, `grok` | `https://api.x.ai/v1` | Bearer |
| Qianfan | `qianfan`, `baidu` | `https://aip.baidubce.com` | Bearer |
| Synthetic | `synthetic` | `https://api.synthetic.com` | Bearer |
| OpenCode Zen | `opencode`, `opencode-zen` | `https://opencode.ai/zen/v1` | Bearer |
| LiteLLM | `litellm`, `lite-llm` | configurable | Bearer |
| vLLM | `vllm`, `v-llm` | configurable | Bearer |
| HuggingFace | `huggingface`, `hf` | configurable | Bearer |

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `api_key` | string | optional | API authentication key |
| `api_url` | string | required | Base URL of the API endpoint |
| `model` | string | required | Model name/ID to use |
| `auth_style` | string | `"bearer"` | Authentication header style (see below) |

#### Authentication Styles

| Style | Header Format | Usage |
|-------|---------------|-------|
| `bearer` | `Authorization: Bearer <key>` | Most providers (default) |
| `x-api-key` | `x-api-key: <key>` | Some Chinese providers |
| `custom` | Custom header name | Special cases |

### Features

#### Automatic Endpoint Detection

PRX automatically appends `/chat/completions` to your base URL. You do not need to include the endpoint path:

```toml
# Correct - PRX appends /chat/completions
api_url = "https://api.groq.com/openai/v1"

# Also correct - explicit path works too
api_url = "https://api.groq.com/openai/v1/chat/completions"
```

#### Responses API Fallback

For providers that support OpenAI's newer Responses API, PRX can fall back to `/v1/responses` when `/v1/chat/completions` returns a 404. This is enabled by default but can be disabled for providers that do not support it (e.g., GLM/Zhipu).

#### Native Tool Calling

Tools are sent in OpenAI's standard function-calling format:

```json
{
  "type": "function",
  "function": {
    "name": "tool_name",
    "description": "Tool description",
    "parameters": { "type": "object", "properties": {...} }
  }
}
```

The provider supports `tool_choice: "auto"` and properly deserializes structured `tool_calls` responses.

#### Vision Support

For vision-capable models, images embedded in messages as `[IMAGE:data:image/png;base64,...]` markers are automatically converted to the OpenAI vision format with `image_url` content blocks.

#### Streaming Support

The compatible provider supports SSE streaming for real-time token delivery. Stream events are parsed incrementally with support for:
- `delta.content` text chunks
- `delta.tool_calls` for incremental tool call construction
- `[DONE]` marker detection
- Graceful timeout handling

#### System Message Merging

Some providers (e.g., MiniMax) reject `role: system` messages. PRX can automatically merge system message content into the first user message. This is enabled by default for known incompatible providers.

#### HTTP/1.1 Forced Mode

Some providers (notably DashScope/Qwen) require HTTP/1.1 instead of HTTP/2. PRX automatically detects these endpoints and forces HTTP/1.1 for connection reliability.

#### Reasoning Content Fallback

For reasoning models that return output in `reasoning_content` instead of `content`, PRX automatically falls back to extract the reasoning text.

### Advanced Configuration

#### Local LLM Server (vLLM, llama.cpp, etc.)

```toml
[default]
provider = "compatible"
model = "meta-llama/Llama-3.1-8B-Instruct"

[providers.compatible]
api_url = "http://localhost:8000/v1"
# No api_key needed for local servers
```

#### LiteLLM Proxy

```toml
[default]
provider = "litellm"
model = "gpt-4o"

[providers.litellm]
api_key = "${LITELLM_API_KEY}"
api_url = "http://localhost:4000"
```

#### Multiple Custom Providers

Use the model router to configure multiple compatible providers:

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[[model_routes]]
pattern = "groq/*"
provider = "compatible"
api_url = "https://api.groq.com/openai/v1"
api_key = "${GROQ_API_KEY}"

[[model_routes]]
pattern = "mistral/*"
provider = "compatible"
api_url = "https://api.mistral.ai/v1"
api_key = "${MISTRAL_API_KEY}"
```

### Troubleshooting

#### Connection refused

Ensure the API endpoint is reachable:
```bash
curl -v https://api.your-provider.com/v1/models
```

#### 401 Unauthorized

- Verify your API key is correct
- Check the authentication style matches your provider (Bearer vs x-api-key)
- Some providers require additional headers; use a named provider alias if available

#### "role: system" rejected

If your provider does not support system messages, PRX should handle this automatically for known providers. For custom endpoints, this is a provider limitation. Workaround: include system instructions in the first user message.

#### Streaming not working

Not all OpenAI-compatible APIs support streaming. If streaming fails, PRX falls back to non-streaming mode automatically.

#### Model not found

Verify the exact model name/ID your provider expects. Different providers use different naming conventions:
- Groq: `llama-3.3-70b-versatile`
- Mistral: `mistral-large-latest`
- xAI: `grok-2`

Check your provider's documentation for the correct model identifiers.
