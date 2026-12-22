---
title: Web, Media & Integrations
---

# Web, Media & Integrations

---

## Browser Tool {#browser}

The browser tool provides PRX agents with full web automation capabilities -- navigating pages, filling forms, clicking elements, extracting content, and capturing screenshots. It uses a pluggable backend architecture supporting three automation engines and enforces domain restrictions to prevent unrestricted web access.

Browser tools are feature-gated and require `browser.enabled = true` in the configuration. When enabled, PRX registers `browser` and `browser_open` in the tool registry. The browser tool supports complex multi-step web workflows, while `browser_open` provides a simpler interface for opening a URL and extracting its content.

PRX also includes vision-related tools (`screenshot`, `image`, `image_info`) that complement the browser tool for visual tasks. Screenshots captured by the browser tool can be passed to vision-capable LLMs for visual reasoning.

### Configuration

```toml
[browser]
enabled = true
backend = "agent_browser"       # "agent_browser" | "rust_native" | "computer_use"
allowed_domains = ["github.com", "docs.rs", "*.sylvode.org", "stackoverflow.com"]
session_name = "default"        # Named browser session for persistent state
```

#### Backend Options

| Backend | Description | Dependencies | Best For |
|---------|------------|-------------|----------|
| `agent_browser` | Calls the `agent-browser` CLI, an external headless browser tool | `agent-browser` binary in PATH | General web automation, JavaScript-heavy sites |
| `rust_native` | Built-in Rust browser implementation using headless Chrome/Chromium | Chromium installed | Lightweight automation, no external dependencies |
| `computer_use` | Computer-use sidecar for full desktop interaction | Anthropic computer-use sidecar | OS-level interactions, complex GUI workflows |

#### Domain Restrictions

The `allowed_domains` list controls which domains the browser can access. Domain matching supports:

- **Exact match**: `"github.com"` matches only `github.com`
- **Subdomain wildcard**: `"*.sylvode.org"` matches `docs.sylvode.org`, `api.sylvode.org`, etc.
- **No wildcard**: An empty list blocks all browser navigation

```toml
[browser]
allowed_domains = [
  "github.com",
  "*.github.com",
  "docs.rs",
  "crates.io",
  "stackoverflow.com",
  "*.sylvode.org"
]
```

### Usage

#### browser Tool

The main `browser` tool supports multiple actions for complex web workflows:

**Navigate to a URL:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "navigate",
    "url": "https://github.com/sylvode/prx"
  }
}
```

**Fill a form field:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "fill",
    "selector": "#search-input",
    "value": "PRX documentation"
  }
}
```

**Click an element:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "click",
    "selector": "button[type='submit']"
  }
}
```

**Take a screenshot:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "screenshot"
  }
}
```

**Extract page content:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "content"
  }
}
```

#### browser_open Tool

A simplified tool for opening a URL and returning its content:

```json
{
  "name": "browser_open",
  "arguments": {
    "url": "https://docs.rs/tokio/latest/tokio/"
  }
}
```

#### Multi-Step Workflow Example

A typical research workflow might chain multiple browser actions:

1. Navigate to a search engine
2. Fill the search box with a query
3. Click the search button
4. Extract results from the page
5. Navigate to a relevant result
6. Extract the detailed content
7. Take a screenshot for visual reference

### Parameters

#### browser Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Yes | -- | Action to perform: `"navigate"`, `"fill"`, `"click"`, `"screenshot"`, `"content"`, `"scroll"`, `"wait"`, `"back"`, `"forward"` |
| `url` | `string` | Conditional | -- | URL to navigate to (required for `"navigate"` action) |
| `selector` | `string` | Conditional | -- | CSS selector for the target element (required for `"fill"`, `"click"`) |
| `value` | `string` | Conditional | -- | Value to fill (required for `"fill"` action) |
| `timeout_ms` | `integer` | No | `30000` | Maximum wait time for the action to complete |

#### browser_open Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `url` | `string` | Yes | -- | URL to open and extract content from |

#### Vision Tool Parameters

**screenshot:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `target` | `string` | No | `"screen"` | What to capture: `"screen"` or a window identifier |

**image:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Yes | -- | Image operation: `"resize"`, `"crop"`, `"convert"` |
| `path` | `string` | Yes | -- | Path to the image file |

**image_info:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `path` | `string` | Yes | -- | Path to the image file to inspect |

### Backend Details

#### agent-browser

The `agent_browser` backend delegates to the external `agent-browser` CLI tool, which provides a headless Chrome-based automation environment. Communication happens over stdio with JSON-RPC messages.

Advantages:
- Full JavaScript execution
- Cookie and session persistence
- Extension support

#### rust_native

The `rust_native` backend uses Rust bindings to control a local Chromium/Chrome installation directly. It communicates via the Chrome DevTools Protocol (CDP).

Advantages:
- No external binary dependency (beyond Chromium)
- Lower latency than spawning a subprocess
- Tighter integration with PRX internals

#### computer_use

The `computer_use` backend leverages Anthropic's computer-use sidecar to perform OS-level interactions including mouse movement, keyboard input, and screen capture. This goes beyond browser automation to full desktop control.

Advantages:
- Can interact with native applications, not just browsers
- Supports complex GUI workflows
- Handles popups, file dialogs, and system prompts

### Security

#### Domain Allowlist

The browser tool enforces a strict domain allowlist. Before navigating to any URL:

1. The URL is parsed and the hostname is extracted
2. The hostname is checked against `allowed_domains`
3. If no match is found, the navigation is blocked and an error is returned

This prevents the agent from accessing arbitrary websites, which could expose it to malicious content or trigger unintended actions on authenticated sessions.

#### Session Isolation

Browser sessions are isolated by name. Different agent sessions or sub-agents can use separate browser contexts to prevent state leakage (cookies, localStorage, session data).

#### Content Extraction Limits

Page content extraction is subject to the `web_search.fetch_max_chars` limit to prevent memory exhaustion from excessively large pages.

#### Policy Engine

Browser tool calls pass through the security policy engine. The tool can be denied entirely, or supervised to require approval for each navigation:

```toml
[security.tool_policy.tools]
browser = "supervised"
browser_open = "allow"
```

#### Credential Safety

The browser tool does not inject credentials or authentication tokens into browser sessions. If the agent needs to authenticate on a website, it must use the browser tool to fill login forms explicitly, which is subject to supervision policies.

### Related

- [Web Search](#web-search) -- search the web without browser automation
- [HTTP Request](#http-request) -- programmatic HTTP requests to APIs
- [Shell Execution](/en/prx/tools/#shell) -- alternative for CLI-based web interactions (curl, wget)
- [Security Sandbox](/en/prx/security/#sandbox) -- process isolation for tool execution
- [Configuration Reference](/en/prx/config/reference) -- `[browser]` configuration fields
- [Tools Overview](/en/prx/tools/) -- all tools and registry system

---

## Web Search {#web-search}

The `web_search_tool` enables PRX agents to search the web for current information. It supports two search providers -- DuckDuckGo (free, no API key required) and Brave Search (requires an API key) -- and returns structured search results that the agent can use to answer questions about recent events, look up documentation, or research topics.

Web search is feature-gated and requires `web_search.enabled = true` in the configuration. When enabled, PRX also optionally registers the `web_fetch` tool for extracting full page content from URLs found in search results.

The combination of `web_search_tool` and `web_fetch` gives agents a complete web research pipeline: search for relevant pages, then fetch and extract content from the most promising results.

### Configuration

```toml
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo" (free) or "brave" (API key required)
max_results = 5              # Maximum results per search (1-10)
timeout_secs = 10            # Request timeout in seconds

# Brave Search (requires API key)
# provider = "brave"
# brave_api_key = "BSA-xxxxxxxxxxxx"

# Web fetch (page content extraction)
fetch_enabled = true         # Enable the web_fetch tool
fetch_max_chars = 50000      # Maximum characters returned by web_fetch
```

#### Provider Comparison

| Feature | DuckDuckGo | Brave Search |
|---------|-----------|-------------|
| Cost | Free | Free tier (2000 queries/month), paid plans available |
| API key | Not required | Required (`brave_api_key`) |
| Result quality | Good for general queries | Higher quality, better structured |
| Rate limits | Implicit (may throttle) | Explicit (based on plan) |
| Privacy | Privacy-focused | Privacy-focused |
| Structured data | Basic (title, URL, snippet) | Rich (title, URL, snippet, extra descriptions) |

#### Choosing a Provider

- **DuckDuckGo** is the default and works out of the box with no configuration beyond `enabled = true`. It is suitable for most use cases and does not require any account or API key.
- **Brave Search** provides higher-quality results and richer metadata. Use it when search quality is critical or when you need the `web_fetch` tool for reliable content extraction.

### Usage

#### web_search_tool

The search tool returns a list of results with titles, URLs, and snippets:

```json
{
  "name": "web_search_tool",
  "arguments": {
    "query": "Rust async runtime comparison tokio vs async-std 2026",
    "max_results": 5
  }
}
```

**Example response:**

```json
{
  "success": true,
  "output": "1. Comparing Tokio and async-std in 2026 - https://blog.example.com/rust-async\n   Snippet: A detailed comparison of the two main Rust async runtimes...\n\n2. Tokio documentation - https://docs.rs/tokio\n   Snippet: Tokio is an asynchronous runtime for Rust...\n\n..."
}
```

#### web_fetch

After finding relevant URLs via search, the agent can fetch and extract content:

```json
{
  "name": "web_fetch",
  "arguments": {
    "url": "https://blog.example.com/rust-async"
  }
}
```

The `web_fetch` tool:

1. Validates the URL domain against `browser.allowed_domains`
2. Fetches the page content
3. Extracts readable text (stripping HTML, scripts, styles)
4. Truncates to `fetch_max_chars`
5. Returns the extracted content

::: warning
`web_fetch` requires both `web_search.fetch_enabled = true` **and** `browser.allowed_domains` to be set. The fetched URL must match one of the allowed domains.
:::

### Parameters

#### web_search_tool Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `query` | `string` | Yes | -- | The search query string |
| `max_results` | `integer` | No | Config value (`5`) | Maximum number of results to return (1-10) |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` if the search completed |
| `output` | `string` | Formatted search results with titles, URLs, and snippets |
| `error` | `string?` | Error message if the search failed (timeout, provider error, etc.) |

#### web_fetch Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `url` | `string` | Yes | -- | The URL to fetch and extract content from |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` if the page was fetched and parsed |
| `output` | `string` | Extracted text content, truncated to `fetch_max_chars` |
| `error` | `string?` | Error message if the fetch failed (domain not allowed, timeout, etc.) |

### Typical Research Workflow

A complete web research workflow typically follows this pattern:

1. **Search**: The agent uses `web_search_tool` to find relevant pages
2. **Evaluate**: The agent reviews search snippets to identify the most relevant results
3. **Fetch**: The agent uses `web_fetch` to extract full content from selected pages
4. **Synthesize**: The agent combines information from multiple sources into a response

```
Agent thinking: The user asked about the latest Rust release features.
  1. [web_search_tool] query="Rust 1.82 release features changelog"
  2. [reviews results, selects top 2 URLs]
  3. [web_fetch] url="https://blog.rust-lang.org/2026/..."
  4. [web_fetch] url="https://releases.rs/docs/1.82.0/"
  5. [synthesizes response from fetched content]
```

### Security

#### Provider Credentials

- **DuckDuckGo**: No credentials required. Queries are sent to DuckDuckGo's API endpoints.
- **Brave Search**: The `brave_api_key` is stored in the configuration file. Use PRX's encrypted secrets store to protect it:

```toml
[web_search]
brave_api_key = "enc:xxxxxxxxxxxxx"  # Encrypted with ChaCha20-Poly1305
```

#### Domain Restrictions for web_fetch

The `web_fetch` tool respects the `browser.allowed_domains` list. This prevents the agent from fetching content from arbitrary URLs, which could:

- Expose the agent to malicious content (prompt injection via web pages)
- Trigger server-side request forgery (SSRF) if the agent fetches internal URLs
- Leak information through DNS or HTTP requests to attacker-controlled domains

```toml
[browser]
allowed_domains = ["docs.rs", "crates.io", "github.com", "*.rust-lang.org"]
```

#### Timeout Protection

Both search and fetch operations have configurable timeouts to prevent hanging on slow or unresponsive servers:

- `web_search.timeout_secs` (default: 10 seconds) -- search query timeout
- Network-level timeouts apply to `web_fetch` as well

#### Content Size Limits

The `fetch_max_chars` setting (default: 50,000 characters) prevents memory exhaustion from extremely large web pages. Content beyond this limit is truncated.

#### Policy Engine

Web search tools pass through the security policy engine:

```toml
[security.tool_policy.tools]
web_search_tool = "allow"
web_fetch = "supervised"     # Require approval before fetching
```

### Related

- [HTTP Request](#http-request) -- programmatic HTTP requests to APIs
- [Browser Tool](#browser) -- full browser automation for JavaScript-heavy sites
- [Configuration Reference](/en/prx/config/reference) -- `[web_search]` and `[browser]` fields
- [Secrets Management](/en/prx/security/#secrets) -- encrypted storage for API keys
- [Tools Overview](/en/prx/tools/) -- all tools and registry system

---

## HTTP Request {#http-request}

The `http_request` tool enables PRX agents to make direct HTTP requests to external APIs. It is designed for structured API interactions -- fetching JSON data, calling REST endpoints, posting webhooks -- rather than general web browsing. The tool enforces a deny-by-default domain policy: only domains explicitly listed in `allowed_domains` are reachable.

HTTP request is feature-gated and requires `http_request.enabled = true` in the configuration. Unlike the browser tool which renders web pages, the HTTP request tool works at the protocol level, making it faster and more suitable for API integrations.

The tool supports all standard HTTP methods (GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS), custom headers, request bodies, and configurable timeouts. Response bodies are captured up to a configurable maximum size to prevent memory exhaustion.

### Configuration

```toml
[http_request]
enabled = true
allowed_domains = [
  "api.github.com",
  "api.openai.com",
  "api.anthropic.com",
  "httpbin.org"
]
max_response_size = 1000000   # Maximum response body size in bytes (1 MB)
timeout_secs = 30             # Request timeout in seconds
```

#### Domain Allowlist

The `allowed_domains` list is the primary security control for the HTTP request tool. Only requests to domains in this list are permitted. Domain matching rules:

| Pattern | Example | Matches |
|---------|---------|---------|
| Exact domain | `"api.github.com"` | `api.github.com` only |
| Wildcard subdomain | `"*.github.com"` | `api.github.com`, `raw.github.com`, etc. |
| Top-level domain | `"github.com"` | `github.com` only (not subdomains by default) |

::: warning
An empty `allowed_domains` list means no HTTP requests are allowed, even if the tool is enabled. This is the secure default.
:::

### Usage

#### GET Request

Fetch data from a REST API:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "GET",
    "url": "https://api.github.com/repos/sylvode/prx/releases/latest",
    "headers": {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer ghp_xxxxxxxxxxxx"
    }
  }
}
```

#### POST Request

Send data to an API endpoint:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "POST",
    "url": "https://api.example.com/webhooks",
    "headers": {
      "Content-Type": "application/json"
    },
    "body": "{\"event\": \"task_completed\", \"data\": {\"task_id\": 42}}"
  }
}
```

#### PUT Request

Update a resource:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "PUT",
    "url": "https://api.example.com/config/settings",
    "headers": {
      "Content-Type": "application/json",
      "Authorization": "Bearer token-here"
    },
    "body": "{\"theme\": \"dark\", \"language\": \"en\"}"
  }
}
```

#### DELETE Request

Remove a resource:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "DELETE",
    "url": "https://api.example.com/items/42",
    "headers": {
      "Authorization": "Bearer token-here"
    }
  }
}
```

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `method` | `string` | No | `"GET"` | HTTP method: `"GET"`, `"POST"`, `"PUT"`, `"PATCH"`, `"DELETE"`, `"HEAD"`, `"OPTIONS"` |
| `url` | `string` | Yes | -- | The full URL to request. Must be HTTPS or HTTP. Domain must be in `allowed_domains`. |
| `headers` | `object` | No | `{}` | Key-value map of HTTP headers to include in the request |
| `body` | `string` | No | -- | Request body (for POST, PUT, PATCH methods) |
| `timeout_secs` | `integer` | No | Config value (`30`) | Per-request timeout override in seconds |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` if the request completed (even for non-2xx status codes) |
| `output` | `string` | Response body (text), truncated to `max_response_size`. Includes status code and headers in structured output. |
| `error` | `string?` | Error message if the request failed (domain blocked, timeout, connection error) |

#### Response Format

The tool returns a structured output containing:

```
Status: 200 OK
Content-Type: application/json

{
  "name": "prx",
  "version": "0.8.0",
  ...
}
```

For non-text responses (binary data), the tool reports the response size and content type without including the body.

### Common Patterns

#### API Integration

The HTTP request tool is commonly used to integrate with external services:

```
Agent thinking: The user wants to check the CI status of their PR.
  1. [http_request] GET https://api.github.com/repos/owner/repo/pulls/42/checks
  2. [parses JSON response]
  3. [reports status to user]
```

#### Webhook Delivery

Send notifications to external systems:

```
Agent thinking: Task completed, need to notify the webhook.
  1. [http_request] POST https://hooks.slack.com/services/T.../B.../xxx
     body: {"text": "Task #42 completed successfully"}
```

#### Data Fetching

Retrieve structured data for analysis:

```
Agent thinking: Need to look up package metadata.
  1. [http_request] GET https://crates.io/api/v1/crates/tokio
  2. [extracts version, download count, dependencies]
```

### Security

#### Deny-by-Default

The HTTP request tool uses a deny-by-default security model. If a domain is not explicitly listed in `allowed_domains`, the request is blocked before any network connection is made. This prevents:

- **Server-Side Request Forgery (SSRF)**: The agent cannot make requests to internal network addresses (`localhost`, `10.x.x.x`, `192.168.x.x`) unless explicitly allowed
- **Data exfiltration**: The agent cannot send data to arbitrary external servers
- **DNS rebinding**: The domain is checked at request time, not just at DNS resolution

#### Credential Handling

The HTTP request tool does not automatically inject credentials. If the agent needs to authenticate with an API, it must include authentication headers explicitly in the tool call arguments. This means:

- API keys are visible in the tool call (and audit log)
- The agent can only use credentials it has been given or retrieved from memory
- Credential leakage to unauthorized domains is prevented by the domain allowlist

Consider using the `[security.tool_policy]` to mark `http_request` as supervised for sensitive API calls:

```toml
[security.tool_policy.tools]
http_request = "supervised"
```

#### Response Size Limits

The `max_response_size` setting (default: 1 MB) prevents memory exhaustion from unexpectedly large responses. Responses exceeding this limit are truncated and a note is appended to the output.

#### Timeout Protection

The `timeout_secs` setting (default: 30 seconds) prevents the agent from hanging on slow or unresponsive servers. Timeouts are enforced at the connection level.

#### Proxy Support

When `[proxy]` is configured, HTTP requests route through the configured proxy:

```toml
[proxy]
enabled = true
https_proxy = "socks5://127.0.0.1:1080"
no_proxy = ["localhost", "127.0.0.1"]
```

#### Audit Logging

All HTTP requests are logged to the audit log when enabled, including:

- Request method and URL
- Request headers (with sensitive values redacted)
- Response status code
- Response size
- Success/failure status

### Related

- [Web Search](#web-search) -- search the web and fetch page content
- [Browser Tool](#browser) -- full browser automation for web pages
- [MCP Integration](#mcp) -- connect to external tools via MCP protocol
- [Configuration Reference](/en/prx/config/reference) -- `[http_request]` configuration fields
- [Proxy Configuration](/en/prx/config/reference#proxy) -- outbound proxy settings
- [Tools Overview](/en/prx/tools/) -- all tools and registry system

---

## Messaging {#messaging}

PRX provides two messaging tools that enable agents to send messages back through communication channels. The `message_send` tool is the high-level interface for sending text, media, and voice messages to any configured channel, while the `gateway` tool provides low-level access to the Axum HTTP/WebSocket gateway for raw message delivery.

Messaging tools are registered at the gateway level and are available when a channel is active. The `message_send` tool automatically routes messages to the active channel (Telegram, Discord, Slack, CLI, etc.), while the `gateway` tool offers direct gateway protocol access for advanced use cases.

These tools complement the inbound channel system. While channels handle receiving messages from users and routing them to the agent, messaging tools handle the outbound direction -- sending agent-generated content back to users.

### Configuration

Messaging tools do not have a dedicated configuration section. Their availability depends on channel and gateway configuration:

```toml
# Gateway configuration (messaging tools depend on this)
[gateway]
host = "127.0.0.1"
port = 16830

# Channel configuration (message_send routes to active channel)
[channels_config]
cli = true
message_timeout_secs = 300

[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["alice", "bob"]
stream_mode = "partial"
```

The `message_send` tool is available whenever at least one channel is active. The `gateway` tool is always registered in `all_tools()`.

### Tool Reference

#### message_send

Sends a message to any configured channel and recipient. The tool automatically routes to the active channel -- the channel through which the current conversation is happening.

**Send a text message:**

```json
{
  "name": "message_send",
  "arguments": {
    "text": "The build completed successfully. All 42 tests passed.",
    "channel": "telegram"
  }
}
```

**Send media (image/file):**

```json
{
  "name": "message_send",
  "arguments": {
    "media_path": "/tmp/screenshot.png",
    "caption": "Current dashboard state",
    "channel": "telegram"
  }
}
```

**Send a voice message:**

```json
{
  "name": "message_send",
  "arguments": {
    "voice_path": "/tmp/summary.mp3",
    "channel": "telegram"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `text` | `string` | Conditional | -- | Text message content (required if no media/voice) |
| `channel` | `string` | No | Active channel | Target channel name (auto-detected if omitted) |
| `recipient` | `string` | No | Current user | Recipient identifier (user ID, chat ID, etc.) |
| `media_path` | `string` | No | -- | Path to media file (image, document, video) |
| `caption` | `string` | No | -- | Caption for media messages |
| `voice_path` | `string` | No | -- | Path to voice/audio file |
| `reply_to` | `string` | No | -- | Message ID to reply to (platform-specific) |

#### gateway

Low-level gateway access for sending raw messages through the Axum HTTP/WebSocket gateway. This tool is intended for advanced use cases where `message_send` is insufficient.

```json
{
  "name": "gateway",
  "arguments": {
    "action": "send",
    "payload": {
      "type": "text",
      "content": "Raw gateway message",
      "target": "ws://localhost:16830/ws"
    }
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Yes | -- | Gateway action: `"send"`, `"broadcast"`, `"status"` |
| `payload` | `object` | Conditional | -- | Message payload (required for `"send"` and `"broadcast"`) |

### Usage

#### Automatic Channel Routing

In most cases, the agent does not need to specify a channel. When a user sends a message through Telegram, the agent's response is automatically routed back to Telegram:

```
User (via Telegram): What's the weather like?
Agent: [calls message_send with text="Currently 22C and sunny in Shanghai."]
       → Automatically sent to Telegram, to the same chat
```

#### Cross-Channel Messaging

The agent can send messages to a different channel than the one the conversation is happening on:

```json
{
  "name": "message_send",
  "arguments": {
    "text": "Build failed! Check CI logs.",
    "channel": "discord",
    "recipient": "111222333"
  }
}
```

This is useful for notification workflows where the agent monitors one channel and sends alerts to another.

#### Media Delivery

The agent can send files, images, and audio through messaging channels:

1. Generate or download the media file
2. Save it to a temporary path
3. Send it via `message_send` with `media_path`

```
Agent thinking: User asked for a chart of the data.
  1. [shell] python3 generate_chart.py --output /tmp/chart.png
  2. [message_send] media_path="/tmp/chart.png", caption="Monthly revenue chart"
```

#### Voice Messages

For channels that support voice (Telegram, WhatsApp, Discord), the agent can send audio messages:

```
Agent thinking: User asked for a voice summary.
  1. [tts] text="Here is your daily summary..." output="/tmp/summary.mp3"
  2. [message_send] voice_path="/tmp/summary.mp3"
```

### Channel Routing Details

When `message_send` is called without an explicit `channel` parameter, PRX determines the target channel using the following logic:

1. **Active session channel**: The channel associated with the current agent session (set when the session was created by an incoming message)
2. **Default channel**: If no session channel is set, falls back to the first active channel
3. **CLI fallback**: If no channels are configured, output goes to stdout

#### Supported Channel Transports

| Channel | Text | Media | Voice | Reply |
|---------|:----:|:-----:|:-----:|:-----:|
| Telegram | Yes | Yes | Yes | Yes |
| Discord | Yes | Yes | Yes | Yes |
| Slack | Yes | Yes | No | Yes |
| WhatsApp | Yes | Yes | Yes | Yes |
| Signal | Yes | Yes | No | Yes |
| Matrix | Yes | Yes | No | Yes |
| Email | Yes | Yes (attachment) | No | Yes |
| CLI | Yes | No | No | No |

### Security

#### Channel Authorization

Outbound messages are subject to the same channel policies as inbound messages. The agent can only send messages to channels that are configured and active. Attempting to send to an unconfigured channel returns an error.

#### Recipient Validation

When a `recipient` is specified, PRX validates that the recipient is reachable through the target channel. For channels with `allowed_users` lists, outbound messages to unlisted recipients are blocked.

#### Rate Limiting

Outbound messages are subject to the channel's rate limits (configured per-platform). For example, Telegram enforces API rate limits that PRX respects with automatic backoff.

#### Policy Engine

Messaging tools can be controlled through the security policy:

```toml
[security.tool_policy.tools]
message_send = "allow"
gateway = "supervised"     # Require approval for raw gateway access
```

#### Audit Logging

All outbound messages are recorded in the audit log:

- Target channel and recipient
- Message type (text, media, voice)
- Timestamp
- Delivery status

Media file paths are logged but file contents are not stored in the audit log.

### Related

- [Channels Overview](/en/prx/channels/) -- all 19 supported messaging platforms
- [Gateway](/en/prx/gateway/) -- HTTP API and WebSocket architecture
- [Gateway HTTP API](/en/prx/gateway/#http-api) -- REST API endpoints
- [Gateway WebSocket](/en/prx/gateway/#websocket) -- real-time streaming
- [Rendering Tools (TTS)](#media) -- text-to-speech for voice messages
- [Tools Overview](/en/prx/tools/) -- all tools and registry system

---

## Remote Nodes {#nodes}

The `nodes` tool enables PRX agents to interact with remote PRX instances in a distributed deployment. A node is a separate PRX daemon running on another machine -- potentially with different hardware capabilities, network access, or tool configurations -- that has been paired with the controller instance.

Through the `nodes` tool, an agent can discover available nodes, check their health, route tasks to nodes with specialized capabilities (e.g., GPU access), and retrieve results. This enables workload distribution, environment specialization, and geographic distribution of agent tasks.

The `nodes` tool is registered in the `all_tools()` registry and is always available. Actual functionality depends on the node configuration and whether remote peers have been paired.

### Configuration

#### Controller Mode

The controller is the primary PRX instance that orchestrates work across nodes:

```toml
[node]
mode = "controller"
node_id = "primary"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"          # "static" | "mdns"
peers = [
  "192.168.1.101:3121",   # GPU host
  "192.168.1.102:3121",   # Staging environment
]
```

#### Node Mode

A node is a PRX instance that accepts delegated work from a controller:

```toml
[node]
mode = "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.101:3121"
controller = "192.168.1.100:3121"
```

#### Discovery Methods

| Method | Description | Use Case |
|--------|------------|----------|
| `static` | Explicit list of peer addresses in configuration | Known, stable infrastructure |
| `mdns` | Automatic discovery via multicast DNS on the local network | Dynamic environments, development |

```toml
# mDNS discovery
[node.discovery]
method = "mdns"
service_name = "_prx._tcp.local."
```

### Usage

#### List Available Nodes

Discover and list all paired remote nodes with their status:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "list"
  }
}
```

**Example response:**

```
Nodes:
  1. gpu-host-01 (192.168.1.101:3121) - ONLINE
     Capabilities: gpu, cuda, python
     Load: 23%

  2. staging-01 (192.168.1.102:3121) - ONLINE
     Capabilities: docker, network-access
     Load: 5%
```

#### Check Node Health

Query a specific node's health and capabilities:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "health",
    "node_id": "gpu-host-01"
  }
}
```

#### Send Task to Node

Route a task to a specific remote node for execution:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "send",
    "node_id": "gpu-host-01",
    "task": "Run the ML inference pipeline on the uploaded dataset."
  }
}
```

#### Retrieve Node Results

Get results from a previously sent task:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "result",
    "task_id": "task_xyz789"
  }
}
```

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Yes | -- | Node action: `"list"`, `"health"`, `"send"`, `"result"`, `"capabilities"` |
| `node_id` | `string` | Conditional | -- | Target node identifier (required for `"health"`, `"send"`) |
| `task` | `string` | Conditional | -- | Task description (required for `"send"`) |
| `task_id` | `string` | Conditional | -- | Task identifier (required for `"result"`) |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` if the operation completed |
| `output` | `string` | Operation result (node list, health status, task result, etc.) |
| `error` | `string?` | Error message if the operation failed (node unreachable, task not found, etc.) |

### Architecture

The PRX node system uses a controller-node topology:

```
┌──────────────────┐         ┌──────────────────┐
│   Controller     │         │   Node A         │
│   (primary PRX)  │◄──────► │   (gpu-host-01)  │
│                  │  mTLS   │   GPU, CUDA      │
│   Agent Loop     │         │   Local tools    │
│   ├── nodes tool │         └──────────────────┘
│   └── delegate   │
│                  │         ┌──────────────────┐
│                  │◄──────► │   Node B         │
│                  │  mTLS   │   (staging-01)   │
│                  │         │   Docker, Net    │
└──────────────────┘         └──────────────────┘
```

#### Communication Protocol

Nodes communicate using a custom protocol over TCP with mutual TLS (mTLS) authentication:

1. **Pairing**: A node is paired with a controller through a challenge-response handshake (see [Node Pairing](/en/prx/nodes/#pairing))
2. **Heartbeat**: Paired nodes send periodic heartbeats to report health and capabilities
3. **Task dispatch**: The controller sends tasks to nodes with serialized context
4. **Result return**: Nodes return task results with structured output

#### Capability Advertisement

Each node advertises its capabilities, which the controller uses for intelligent task routing:

- **Hardware**: `gpu`, `cuda`, `tpu`, `high-memory`
- **Software**: `docker`, `python`, `rust`, `nodejs`
- **Network**: `network-access`, `vpn-connected`, `internal-network`
- **Tools**: List of available PRX tools on the node

### Common Patterns

#### GPU-Accelerated Tasks

Route ML and compute-intensive tasks to GPU-equipped nodes:

```
Agent: The user wants to run image classification.
  1. [nodes] action="list" → finds gpu-host-01 with CUDA
  2. [nodes] action="send", node_id="gpu-host-01", task="Run image classification on /data/images/"
  3. [waits for completion]
  4. [nodes] action="result", task_id="task_abc123"
```

#### Environment Isolation

Use nodes for tasks that require specific environments:

```
Agent: Need to test the deployment script in a staging environment.
  1. [nodes] action="send", node_id="staging-01", task="Run deploy.sh and verify all services start"
  2. [nodes] action="result", task_id="task_def456"
```

#### Load Distribution

Spread work across multiple nodes for parallel execution:

```
Agent: Process 3 datasets simultaneously.
  1. [nodes] action="send", node_id="node-a", task="Process dataset-1.csv"
  2. [nodes] action="send", node_id="node-b", task="Process dataset-2.csv"
  3. [nodes] action="send", node_id="node-c", task="Process dataset-3.csv"
  4. [collect results from all three]
```

### Security

#### Mutual TLS Authentication

All node communication uses mTLS. Both the controller and node must present valid certificates during the TLS handshake. Certificates are exchanged during the pairing process.

#### Pairing Requirement

Nodes must complete a pairing handshake before they can exchange tasks. Unpaired nodes are rejected at the connection level. See [Node Pairing](/en/prx/nodes/#pairing) for the pairing protocol.

#### Task Isolation

Tasks sent to remote nodes execute within the node's security policy. The node's sandbox configuration, tool restrictions, and resource limits apply independently of the controller's settings.

#### Network Security

- Node communication ports should be firewalled to allow only known controller/node addresses
- mDNS discovery is limited to the local network segment
- Static peer lists are recommended for production deployments

#### Policy Engine

The `nodes` tool is governed by the security policy:

```toml
[security.tool_policy.tools]
nodes = "supervised"       # Require approval before sending tasks to remote nodes
```

### Related

- [Remote Nodes](/en/prx/nodes/) -- node system architecture
- [Node Pairing](/en/prx/nodes/#pairing) -- pairing protocol and certificate exchange
- [Communication Protocol](/en/prx/nodes/#protocol) -- wire protocol details
- [Security Pairing](/en/prx/security/policy-engine#pairing) -- security model for device pairing
- [Sessions & Agents](/en/prx/tools/#sessions) -- alternative for local multi-agent execution
- [Tools Overview](/en/prx/tools/) -- all tools and registry system

---

## Media Tools {#media}

PRX includes five media-related tools spanning image processing, screen capture, text-to-speech synthesis, and structured content rendering. These tools enable agents to work with visual and audio content -- resizing images, capturing screenshots for visual reasoning, generating voice messages, and rendering charts and diagrams.

Media tools are distributed across two categories in the tool registry. The vision tools (`image`, `image_info`, `screenshot`) are always registered in `all_tools()`. The rendering tools (`tts`, `canvas`) are registered when a channel is active or unconditionally, respectively.

Together, these tools give PRX agents multimodal output capabilities, allowing them to produce images, audio, and visual artifacts alongside text responses.

### Configuration

Media tools have minimal configuration. Most settings are controlled at the channel level (for delivery) or through the LLM provider (for vision model capabilities):

```toml
# Browser configuration affects screenshot capabilities
[browser]
enabled = true
backend = "rust_native"

# Channel configuration affects TTS delivery
[channels_config.telegram]
bot_token = "..."
stream_mode = "partial"

# No dedicated media tool configuration section
# Vision tools are always available in all_tools()
```

### Tool Reference

#### image

Processes and transforms images. Supports resize, crop, and format conversion operations.

**Resize an image:**

```json
{
  "name": "image",
  "arguments": {
    "action": "resize",
    "path": "/home/user/photo.png",
    "width": 800,
    "height": 600
  }
}
```

**Crop an image:**

```json
{
  "name": "image",
  "arguments": {
    "action": "crop",
    "path": "/home/user/photo.png",
    "x": 100,
    "y": 50,
    "width": 400,
    "height": 300
  }
}
```

**Convert format:**

```json
{
  "name": "image",
  "arguments": {
    "action": "convert",
    "path": "/home/user/photo.png",
    "format": "jpeg",
    "output": "/home/user/photo.jpg"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Yes | -- | Operation: `"resize"`, `"crop"`, `"convert"` |
| `path` | `string` | Yes | -- | Path to the source image file |
| `width` | `integer` | Conditional | -- | Target width (for resize and crop) |
| `height` | `integer` | Conditional | -- | Target height (for resize and crop) |
| `x` | `integer` | Conditional | -- | X offset for crop origin |
| `y` | `integer` | Conditional | -- | Y offset for crop origin |
| `format` | `string` | Conditional | -- | Target format for conversion: `"png"`, `"jpeg"`, `"webp"`, `"gif"` |
| `output` | `string` | No | Overwrites source | Output file path |

#### image_info

Extracts metadata and dimensions from image files without modifying them.

```json
{
  "name": "image_info",
  "arguments": {
    "path": "/home/user/photo.png"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `path` | `string` | Yes | -- | Path to the image file |

**Returns information including:**

| Field | Description |
|-------|-------------|
| Width | Image width in pixels |
| Height | Image height in pixels |
| Format | Image format (PNG, JPEG, WebP, etc.) |
| Color space | RGB, RGBA, Grayscale, etc. |
| File size | Size on disk |
| DPI | Resolution (if available in metadata) |

#### screenshot

Captures screenshots of the current screen or specific windows. Useful for visual reasoning tasks where the agent needs to observe the current state of the desktop or an application.

```json
{
  "name": "screenshot",
  "arguments": {
    "target": "screen"
  }
}
```

```json
{
  "name": "screenshot",
  "arguments": {
    "target": "window",
    "window_name": "Firefox"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `target` | `string` | No | `"screen"` | What to capture: `"screen"` (full screen) or `"window"` (specific window) |
| `window_name` | `string` | Conditional | -- | Window title to capture (required when `target = "window"`) |
| `output` | `string` | No | Auto-generated temp path | Output file path for the screenshot |

Screenshots are saved as PNG files. When used with vision-capable LLMs (GPT-4o, Claude Sonnet, etc.), the screenshot can be included in the next message for visual analysis.

#### tts

Text-to-Speech synthesis. Converts text to an audio file and sends it as a voice message to the current conversation. The tool handles MP3 generation, optional M4A conversion, and delivery through the active channel.

```json
{
  "name": "tts",
  "arguments": {
    "text": "Good morning! Here is your daily briefing. Three tasks are due today."
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `text` | `string` | Yes | -- | The text to convert to speech |
| `language` | `string` | No | `"en"` | Language code for speech synthesis |
| `voice` | `string` | No | Provider default | Voice identifier (provider-specific) |

The TTS tool requires an active channel that supports voice messages (Telegram, WhatsApp, Discord). On channels that do not support voice, the tool returns an error.

**TTS Pipeline:**

1. Text is sent to the TTS provider (built-in or external)
2. Audio is generated as MP3
3. If the channel requires M4A (e.g., some mobile clients), automatic conversion is performed
4. The audio file is delivered via `message_send` as a voice message

#### canvas

Renders structured content for visual output. Supports tables, charts, diagrams, and formatted layouts.

```json
{
  "name": "canvas",
  "arguments": {
    "type": "table",
    "data": {
      "headers": ["Name", "Status", "Score"],
      "rows": [
        ["Module A", "Passed", "98"],
        ["Module B", "Failed", "45"],
        ["Module C", "Passed", "87"]
      ]
    }
  }
}
```

```json
{
  "name": "canvas",
  "arguments": {
    "type": "diagram",
    "content": "graph LR\n  A[Input] --> B[Process]\n  B --> C[Output]"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `type` | `string` | Yes | -- | Content type: `"table"`, `"chart"`, `"diagram"`, `"code"` |
| `data` | `object` | Conditional | -- | Structured data for tables and charts |
| `content` | `string` | Conditional | -- | Text content for diagrams (Mermaid syntax) and code blocks |
| `format` | `string` | No | `"png"` | Output format: `"png"`, `"svg"`, `"html"` |
| `output` | `string` | No | Auto-generated temp path | Output file path |

### Usage Patterns

#### Visual Reasoning Workflow

Use screenshots with vision-capable LLMs for understanding UI state:

```
Agent thinking: Need to verify the web application looks correct.
  1. [browser] action="navigate", url="https://app.example.com/dashboard"
  2. [screenshot] target="screen"
  3. [LLM vision analysis of screenshot]
  4. "The dashboard shows 3 active alerts and a chart with declining metrics..."
```

#### Report Generation

Generate visual reports with charts and tables:

```
Agent thinking: User wants a project status report.
  1. [memory_search] query="project status"
  2. [canvas] type="table", data={project status data}
  3. [canvas] type="chart", data={progress chart data}
  4. [message_send] media_path="/tmp/status_table.png", caption="Project Status"
  5. [message_send] media_path="/tmp/progress_chart.png", caption="Sprint Progress"
```

#### Voice Interaction

Provide audio responses for hands-free scenarios:

```
Agent thinking: User asked for a voice summary.
  1. [memory_recall] query="today's meetings and tasks"
  2. [tts] text="You have 3 meetings today. The first is at 10 AM with the engineering team..."
  → Voice message delivered via Telegram
```

### Security

#### File System Access

Image and screenshot tools read and write files on the local filesystem. These operations are subject to the same security policy as `file_read` and `file_write`:

- Path validation prevents access outside allowed directories
- File write operations respect the security policy rules
- Temporary files are written to `TMPDIR` by default

#### TTS Privacy

Voice messages may contain sensitive information from the conversation. Consider:

- TTS content is sent to the TTS provider (potentially external)
- Generated audio files are stored temporarily on disk
- Voice messages are delivered through the channel and subject to the platform's privacy policy

#### Canvas Content Safety

The canvas tool renders user-provided data. When rendering diagrams with Mermaid syntax, the content is processed locally and does not involve external services.

#### Policy Engine

Media tools can be individually controlled:

```toml
[security.tool_policy.tools]
image = "allow"
image_info = "allow"
screenshot = "supervised"    # Require approval for screenshots
tts = "allow"
canvas = "allow"
```

### Related

- [Browser Tool](#browser) -- web automation with screenshot support
- [Messaging](#messaging) -- deliver media and voice through channels
- [Channels Overview](/en/prx/channels/) -- channel media capabilities matrix
- [Tools Overview](/en/prx/tools/) -- all tools and registry system

---

## MCP Integration {#mcp}

PRX implements a Model Context Protocol (MCP) client that connects to external MCP servers and exposes their tools to the agent. MCP is an open protocol that standardizes how LLM applications communicate with external tool providers, enabling PRX to integrate with a growing ecosystem of MCP-compatible servers for file systems, databases, APIs, and more.

The `mcp` tool is feature-gated and requires `mcp.enabled = true` with at least one server defined. PRX supports both stdio transport (local process communication) and HTTP transport (remote server communication). Tools from MCP servers are dynamically discovered at runtime via the `tools/list` protocol method and are namespaced to avoid collisions with built-in tools.

PRX also supports workspace-local `mcp.json` discovery, following the same format used by VS Code and Claude Desktop, making it easy to share MCP server configurations across tools.

### Configuration

#### Server Definitions in config.toml

Define MCP servers under the `[mcp.servers]` section:

```toml
[mcp]
enabled = true

# ── Stdio transport (local process) ──────────────────────────
[mcp.servers.filesystem]
transport = "stdio"
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
enabled = true
startup_timeout_ms = 10000
request_timeout_ms = 30000
tool_name_prefix = "fs"

[mcp.servers.github]
transport = "stdio"
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_xxxxxxxxxxxx" }
tool_name_prefix = "gh"

[mcp.servers.sqlite]
transport = "stdio"
command = "uvx"
args = ["mcp-server-sqlite", "--db-path", "/home/user/data.db"]
tool_name_prefix = "sql"

# ── HTTP transport (remote server) ───────────────────────────
[mcp.servers.remote-api]
transport = "http"
url = "https://mcp.example.com/sse"
request_timeout_ms = 60000
tool_name_prefix = "api"

[mcp.servers.streamable]
transport = "streamable_http"
url = "http://localhost:8090/mcp"
request_timeout_ms = 30000
```

#### Per-Server Configuration

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | Enable or disable this server |
| `transport` | `string` | `"stdio"` | Transport type: `"stdio"`, `"http"`, `"streamable_http"` |
| `command` | `string` | -- | Command for stdio transport (e.g., `"npx"`, `"uvx"`, `"node"`) |
| `args` | `string[]` | `[]` | Arguments for the stdio command |
| `url` | `string` | -- | URL for HTTP transport |
| `env` | `map` | `{}` | Environment variables for stdio process |
| `startup_timeout_ms` | `u64` | `10000` | Maximum time to wait for server startup |
| `request_timeout_ms` | `u64` | `30000` | Per-request timeout |
| `tool_name_prefix` | `string` | `"mcp"` | Prefix for tool names (e.g., `"fs"` results in `"fs_read_file"`) |
| `allow_tools` | `string[]` | `[]` | Tool allowlist (empty = allow all discovered tools) |
| `deny_tools` | `string[]` | `[]` | Tool denylist (takes precedence over allowlist) |

#### Workspace-local mcp.json

PRX discovers MCP servers from a workspace-local `mcp.json` file, following the same format as VS Code and Claude Desktop:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["./my-mcp-server/index.js"],
      "env": { "API_KEY": "..." }
    },
    "python-tools": {
      "command": "python3",
      "args": ["-m", "my_mcp_module"],
      "env": {}
    }
  }
}
```

Place this file in the workspace root directory. PRX checks for `mcp.json` on startup and when tools are refreshed.

**Safe launcher whitelist**: Commands in `mcp.json` are restricted to a whitelist of safe launchers:

| Launcher | Language / Platform |
|----------|-------------------|
| `npx` | Node.js (npm) |
| `node` | Node.js |
| `python` | Python |
| `python3` | Python 3 |
| `uvx` | Python (uv) |
| `uv` | Python (uv) |
| `deno` | Deno |
| `bun` | Bun |
| `docker` | Docker |
| `cargo` | Rust |
| `go` | Go |
| `ruby` | Ruby |
| `php` | PHP |
| `dotnet` | .NET |
| `java` | Java |

Commands not in this whitelist are rejected to prevent arbitrary command execution through `mcp.json` files.

### Usage

#### Dynamic Tool Discovery

MCP tools are discovered automatically when the MCP client connects to servers. The agent sees them as regular tools in its tool registry:

```
Available MCP tools:
  fs_read_file          - Read the contents of a file
  fs_write_file         - Write content to a file
  fs_list_directory     - List directory contents
  gh_create_issue       - Create a GitHub issue
  gh_search_code        - Search code on GitHub
  sql_query             - Execute a SQL query
  sql_list_tables       - List database tables
```

#### Tool Namespacing

Each MCP server's tools are prefixed with the configured `tool_name_prefix` to avoid name collisions:

- Server `filesystem` with prefix `"fs"` exposes `fs_read_file`, `fs_write_file`, etc.
- Server `github` with prefix `"gh"` exposes `gh_create_issue`, `gh_search_code`, etc.
- Server `sqlite` with prefix `"sql"` exposes `sql_query`, `sql_list_tables`, etc.

If two servers expose a tool with the same base name, the prefix distinguishes them.

#### Tool Refresh

The `mcp` tool supports a `refresh()` hook that re-discovers tools before each agent turn. This means:

- New tools added to an MCP server become available without restarting PRX
- Removed tools are no longer offered to the LLM
- Tool schema changes are reflected immediately

#### Agent Invocation

The agent invokes MCP tools the same way as built-in tools:

```json
{
  "name": "gh_create_issue",
  "arguments": {
    "owner": "prx",
    "repo": "prx",
    "title": "Add support for MCP resource subscriptions",
    "body": "PRX should support MCP resource change notifications..."
  }
}
```

PRX routes this call to the appropriate MCP server, sends the request via the configured transport, and returns the result to the LLM.

### Transport Details

#### Stdio Transport

The stdio transport spawns the MCP server as a child process and communicates via stdin/stdout using JSON-RPC:

```
PRX Process
    │
    ├── stdin  ──→ MCP Server Process
    └── stdout ←── MCP Server Process
```

- Server is started on first use (lazy initialization) or at daemon startup
- Process lifecycle is managed by PRX (auto-restart on crash)
- stderr output from the server is captured for diagnostics

#### HTTP Transport

The HTTP transport connects to a remote MCP server via HTTP:

```
PRX  ──HTTP/SSE──→  Remote MCP Server
```

- Supports Server-Sent Events (SSE) for streaming responses
- Connection is established on first tool call
- Supports authentication via headers (configurable per-server)

#### Streamable HTTP Transport

The streamable HTTP transport uses the newer MCP streamable HTTP protocol:

```
PRX  ──HTTP POST──→  MCP Server (streamable)
     ←──Streaming──
```

This transport is more efficient than SSE for bidirectional communication and is the recommended transport for new MCP server implementations.

### Parameters

The MCP tool itself does not have fixed parameters. Each MCP server exposes its own tools with their own parameter schemas, discovered via the `tools/list` protocol method. The parameters are defined by the individual MCP server implementations.

The MCP meta-tool (used for management) supports:

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | No | -- | Management action: `"status"`, `"refresh"`, `"servers"` |

### Security

#### Environment Variable Sanitization

PRX automatically strips dangerous environment variables from MCP server processes to prevent injection attacks:

| Stripped Variable | Risk |
|------------------|------|
| `LD_PRELOAD` | Library injection (Linux) |
| `DYLD_INSERT_LIBRARIES` | Library injection (macOS) |
| `NODE_OPTIONS` | Node.js runtime manipulation |
| `PYTHONPATH` | Python module path hijacking |
| `PYTHONSTARTUP` | Python startup script injection |
| `RUBYOPT` | Ruby runtime options injection |
| `PERL5OPT` | Perl runtime options injection |

Only the explicitly configured `env` variables plus safe system variables are passed to the child process.

#### Command Whitelist for mcp.json

The `mcp.json` file format is convenient but potentially dangerous. PRX mitigates this by restricting commands to a whitelist of known-safe launchers. This prevents a malicious `mcp.json` from executing arbitrary binaries.

#### Tool Allow/Deny Lists

Per-server tool filtering controls which tools are exposed to the agent:

```toml
[mcp.servers.filesystem]
# Only expose these tools
allow_tools = ["read_file", "list_directory"]
# Block these tools even if discovered
deny_tools = ["write_file", "delete_file"]
```

The deny list takes precedence over the allow list. This enables a defense-in-depth approach where you can allow all tools by default but explicitly block dangerous ones.

#### Network Isolation

For stdio transport servers, the server process inherits the sandbox configuration. If the sandbox blocks network access, the MCP server also cannot make network requests.

For HTTP transport servers, the remote server's security is outside PRX's control. Ensure HTTP transport URLs point to trusted servers only.

#### Policy Engine

MCP tools are governed by the security policy engine:

```toml
[security.tool_policy.tools]
mcp = "allow"           # Allow all MCP tools globally
fs_write_file = "deny"  # Block specific MCP tools by prefixed name
```

#### Audit Logging

All MCP tool invocations are recorded in the audit log, including:

- Server name and tool name
- Arguments (with sensitive values redacted)
- Response status
- Execution time

### Related

- [Configuration Reference](/en/prx/config/reference) -- `[mcp]` and `[mcp.servers]` settings
- [Tools Overview](/en/prx/tools/) -- built-in tools and MCP integration overview
- [Security Sandbox](/en/prx/security/#sandbox) -- sandbox for MCP server processes
- [Secrets Management](/en/prx/security/#secrets) -- encrypted storage for MCP server credentials
- [Shell Execution](/en/prx/tools/#shell) -- alternative for running tools via shell commands

---

## Skillforge {#skillforge}

Skillforge is PRX's automated pipeline for discovering, evaluating, and integrating new skills (tools) from external sources. Instead of manually configuring every tool, Skillforge can scout GitHub repositories and the Clawhub registry, evaluate whether a discovered skill fits your agent's needs, and generate the integration manifest -- all without human intervention.

### Overview

The Skillforge pipeline consists of three stages:

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│   Scout      │────▶│   Evaluate   │────▶│  Integrate   │
│              │     │              │     │              │
│ Discover     │     │ Fitness      │     │ Manifest     │
│ skills from  │     │ scoring,     │     │ generation,  │
│ GitHub,      │     │ security     │     │ config       │
│ Clawhub      │     │ review       │     │ injection    │
└─────────────┘     └──────────────┘     └──────────────┘
```

| Stage | Trait | Responsibility |
|-------|-------|----------------|
| **Scout** | `Scout` | Discover candidate skills from configured sources |
| **Evaluate** | `Evaluator` | Score each candidate for fitness, security, and compatibility |
| **Integrate** | `Integrator` | Generate manifests and register skills into the tool registry |

### Architecture

Skillforge is built on three core async traits: `Scout` (discovers candidates matching `SearchCriteria`), `Evaluator` (scores candidates for fitness and security), and `Integrator` (generates manifests and registers skills). Each trait can have multiple implementations, and the pipeline orchestrator runs them in sequence, filtering candidates at each stage.

### Configuration

```toml
[skillforge]
enabled = true

# Automatic discovery: periodically scout for new skills.
auto_discover = false
discover_interval_hours = 24

# Minimum evaluation score (0.0-1.0) for a skill to be integrated.
min_fitness_score = 0.7

# Require manual approval before integrating discovered skills.
require_approval = true

# Maximum number of skills to evaluate per discovery run.
max_candidates = 20
```

#### Scout Sources

Configure where Skillforge looks for skills:

```toml
[skillforge.sources.github]
enabled = true

# GitHub repositories to search.
# Supports org/user patterns and topic-based discovery.
search_topics = ["prx-skill", "mcp-server", "ai-tool"]
search_orgs = ["prx", "modelcontextprotocol"]

# Rate limiting for GitHub API calls.
max_requests_per_hour = 30

# GitHub token for higher rate limits (optional).
# token = "${GITHUB_TOKEN}"

[skillforge.sources.clawhub]
enabled = true

# Clawhub registry endpoint.
registry_url = "https://registry.clawhub.dev"

# Categories to search.
categories = ["tools", "integrations", "automation"]
```

### Scout Stage

The Scout discovers candidate skills from configured sources. Each source implements the `Scout` trait differently:

#### GitHub Scout

Searches GitHub for repositories matching configured topics, organizations, or search queries. For each matching repository, the scout extracts:

- Repository metadata (name, description, stars, last update)
- README content (for capability analysis)
- Manifest files (`prx-skill.toml`, `mcp.json`, `package.json`)
- License information

#### Clawhub Scout

Queries the Clawhub registry API for published skills. Clawhub provides structured metadata including:

- Skill name, version, and description
- Input/output schemas
- Dependency requirements
- Compatibility tags (PRX version, OS, runtime)

#### Search Criteria

```rust
pub struct SearchCriteria {
    /// Keywords describing the desired capability.
    pub keywords: Vec<String>,

    /// Required runtime: "native", "docker", "wasm", or "any".
    pub runtime: String,

    /// Minimum repository stars (GitHub only).
    pub min_stars: u32,

    /// Maximum age of last commit in days.
    pub max_age_days: u32,

    /// Required license types (e.g., "MIT", "Apache-2.0").
    pub licenses: Vec<String>,
}
```

### Evaluate Stage

Each candidate passes through the Evaluator, which produces a fitness score and security assessment:

#### Evaluation Criteria

| Criterion | Weight | Description |
|-----------|--------|-------------|
| **Relevance** | 30% | How well the skill matches the search criteria |
| **Quality** | 25% | Code quality signals: tests, CI, documentation |
| **Security** | 25% | License compatibility, dependency audit, no unsafe patterns |
| **Maintenance** | 10% | Recent commits, active maintainers, issue response time |
| **Compatibility** | 10% | PRX version compatibility, runtime requirements met |

#### Security Checks

The evaluator performs automated security analysis: license compatibility scanning, dependency vulnerability audit, dangerous code pattern detection (network calls, file system access, eval), and sandbox compatibility verification.

The `Evaluation` struct contains the overall `fitness_score` (0.0-1.0), per-criterion scores, a `security_status` (`safe`/`caution`/`blocked`), a human-readable summary, and a list of concerns.

### Integrate Stage

Skills that pass the evaluation threshold enter the integration stage:

#### Manifest Generation

The Integrator generates a `Manifest` that describes how to install and register the skill:

```toml
# Generated manifest: ~/.local/share/prx/skills/web-scraper/manifest.toml
[skill]
name = "web-scraper"
version = "1.2.0"
source = "github:example/web-scraper"
runtime = "docker"
fitness_score = 0.85
integrated_at = "2026-03-21T10:30:00Z"

[skill.tool]
name = "web_scrape"
description = "Scrape and extract structured data from web pages."

[skill.tool.parameters]
url = { type = "string", required = true, description = "URL to scrape" }
selector = { type = "string", required = false, description = "CSS selector" }
format = { type = "string", required = false, default = "text", description = "Output format" }

[skill.runtime]
image = "example/web-scraper:1.2.0"
network = "restricted"
timeout_secs = 30
```

#### Registration

Once the manifest is generated, the skill is registered in the PRX tool registry. If `require_approval = true`, the manifest is staged for review:

```bash
# List pending skill integrations
prx skillforge pending

# Review a pending skill
prx skillforge review web-scraper

# Approve integration
prx skillforge approve web-scraper

# Reject integration
prx skillforge reject web-scraper --reason "Security concerns"
```

### CLI Commands

```bash
# Manually trigger a discovery run
prx skillforge discover

# Discover with specific keywords
prx skillforge discover --keywords "web scraping" "data extraction"

# Evaluate a specific repository
prx skillforge evaluate github:example/web-scraper

# List all integrated skills
prx skillforge list

# Show skill details
prx skillforge info web-scraper

# Remove an integrated skill
prx skillforge remove web-scraper

# Re-evaluate all integrated skills (check for updates, security issues)
prx skillforge audit
```

### Integration with Self-Evolution

Skillforge integrates with PRX's [self-evolution pipeline](/en/prx/self-evolution/). When the agent identifies a capability gap, it can trigger a discovery run automatically -- scouting, evaluating, and (if approved) integrating a matching skill for the next turn.

### Security Notes

- **Approval gates** -- always set `require_approval = true` in production. Automated integration of untrusted code is a security risk.
- **Sandbox enforcement** -- integrated skills run within the same sandbox constraints as built-in tools. The sandbox backend must be configured.
- **Source trust** -- only enable scout sources that you trust. Public GitHub search can return malicious repositories.
- **Manifest review** -- review generated manifests before approval. Check the `runtime`, `network`, and `timeout_secs` settings.
- **Audit trail** -- all Skillforge operations are logged in the activity log for compliance review.

### Related Pages

- [Tools Overview](/en/prx/tools/)
- [Self-Evolution Pipeline](/en/prx/self-evolution/pipeline)
- [Security Policy Engine](/en/prx/security/policy-engine)
- [Runtime Backends](/en/prx/agent/runtime#runtime-backends)
- [MCP Integration](#mcp)

---

## Hooks {#hooks}

PRX hooks provide an event-driven extension system that lets you react to lifecycle events during agent execution. Every significant moment in the agent loop -- starting a turn, calling an LLM, invoking a tool, encountering an error -- emits a hook event. You attach actions to these events via a `hooks.json` configuration file, WASM plugin manifests, or the HTTP API.

Hooks are **fire-and-forget** by design. They never block the agent loop, never modify execution flow, and never inject data back into the conversation. This makes them ideal for audit logging, metrics collection, external notifications, and side-effect automation without introducing latency or failure modes into the core agent pipeline.

There are three hook execution backends:

- **Shell hooks** -- Run an external command with the event payload passed via environment variable, temp file, or stdin. Configured in `hooks.json`.
- **WASM plugin hooks** -- Call the `on-event` function exported by a WASM plugin. Declared in the plugin's `plugin.toml` manifest.
- **Event bus hooks** -- Publish to the internal event bus on topic `prx.lifecycle.<event>`. Always active; no configuration needed.

### Hook Events

PRX emits 8 lifecycle events. Each event carries a JSON payload with context-specific fields.

| Event | When Emitted | Payload Fields |
|-------|-------------|----------------|
| `agent_start` | Agent loop begins a new turn | `agent` (string), `session` (string) |
| `agent_end` | Agent loop completes a turn | `success` (bool), `messages_count` (number) |
| `llm_request` | Before sending a request to the LLM provider | `provider` (string), `model` (string), `messages_count` (number) |
| `llm_response` | After receiving the LLM response | `provider` (string), `model` (string), `duration_ms` (number), `success` (bool) |
| `tool_call_start` | Before a tool begins execution | `tool` (string), `arguments` (object) |
| `tool_call` | After a tool completes execution | `tool` (string), `success` (bool), `output` (string) |
| `turn_complete` | Full turn finished (all tools resolved) | _(empty object)_ |
| `error` | Any error during execution | `component` (string), `message` (string) |

#### Payload Schemas

All payloads are JSON objects. The top-level structure wraps the event-specific fields:

```json
{
  "event": "llm_response",
  "timestamp": "2026-03-21T08:15:30.123Z",
  "session_id": "sess_abc123",
  "payload": {
    "provider": "openai",
    "model": "gpt-4o",
    "duration_ms": 1842,
    "success": true
  }
}
```

The `event`, `timestamp`, and `session_id` fields are present on every hook event. The `payload` object varies by event type as described in the table above.

### Configuration

Shell hooks are configured in a `hooks.json` file placed in the workspace directory (the same directory as `config.toml`). PRX watches this file for changes and **hot-reloads** the configuration without requiring a restart.

#### Basic Structure

```json
{
  "hooks": {
    "<event_name>": [
      {
        "command": "/path/to/script",
        "args": ["--flag", "value"],
        "env": {
          "CUSTOM_VAR": "value"
        },
        "cwd": "/working/directory",
        "timeout_ms": 5000,
        "stdin_json": true
      }
    ]
  }
}
```

Each event name maps to an array of hook actions. Multiple actions can be attached to the same event; they execute concurrently and independently.

#### Full Example

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/usr/local/bin/notify",
        "args": ["--channel", "ops", "--title", "Agent Started"],
        "timeout_ms": 3000
      }
    ],
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/log_latency.py"],
        "stdin_json": true,
        "timeout_ms": 2000
      }
    ],
    "tool_call": [
      {
        "command": "/opt/hooks/audit_tool_usage.sh",
        "env": {
          "LOG_DIR": "/var/log/prx/audit"
        },
        "timeout_ms": 5000
      }
    ],
    "error": [
      {
        "command": "curl",
        "args": [
          "-X", "POST",
          "-H", "Content-Type: application/json",
          "-d", "@-",
          "https://hooks.slack.com/services/T00/B00/xxxxx"
        ],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

### Hook Action Fields

Each hook action object supports the following fields:

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `command` | string | Yes | -- | Absolute path to the executable or a command name found in the sanitized PATH |
| `args` | string[] | No | `[]` | Arguments passed to the command |
| `env` | object | No | `{}` | Additional environment variables merged into the sanitized execution environment |
| `cwd` | string | No | workspace dir | Working directory for the spawned process |
| `timeout_ms` | number | No | `30000` | Maximum execution time in milliseconds. The process is killed (SIGKILL) if it exceeds this limit |
| `stdin_json` | bool | No | `false` | When `true`, the full event payload JSON is piped to the process via stdin |

#### Notes on `command`

The `command` field undergoes security validation before execution. It must not contain shell metacharacters (`;`, `|`, `&`, `` ` ``, `$()`) -- these are rejected to prevent shell injection. If you need shell features, wrap them in a script file and point `command` to that script.

Relative paths are resolved against the workspace directory. However, using absolute paths is recommended for predictability.

### Payload Delivery

Hook actions receive the event payload through three channels simultaneously. This redundancy ensures scripts in any language can access the data through whichever method is most convenient.

#### 1. Environment Variable (`ZERO_HOOK_PAYLOAD`)

The payload JSON string is set as the `ZERO_HOOK_PAYLOAD` environment variable. This is the simplest access method for shell scripts:

```bash
#!/bin/bash
# Read payload from environment variable
echo "$ZERO_HOOK_PAYLOAD" | jq '.payload.tool'
```

**Size limit**: 8 KB. If the serialized payload exceeds 8 KB, the environment variable is **not set** and the payload is only available via the temp file and stdin channels.

#### 2. Temporary File (`ZERO_HOOK_PAYLOAD_FILE`)

The payload is written to a temporary file, and the file path is set in the `ZERO_HOOK_PAYLOAD_FILE` environment variable. The temp file is automatically deleted after the hook process exits.

```python
import os, json

payload_file = os.environ["ZERO_HOOK_PAYLOAD_FILE"]
with open(payload_file) as f:
    data = json.load(f)
print(f"Tool: {data['payload']['tool']}, Success: {data['payload']['success']}")
```

This channel has no size limit and is the recommended method for payloads that may be large (e.g., `tool_call` with verbose output).

#### 3. Standard Input (stdin)

When `stdin_json` is set to `true` in the hook action, the payload JSON is piped to the process via stdin. This is useful for commands that natively read from stdin, such as `curl -d @-` or `jq`.

```bash
#!/bin/bash
# Read from stdin (requires stdin_json: true in hook config)
read -r payload
echo "$payload" | jq -r '.payload.message'
```

### Environment Variables

Every hook process receives the following environment variables, in addition to `ZERO_HOOK_PAYLOAD` and `ZERO_HOOK_PAYLOAD_FILE`:

| Variable | Description | Example |
|----------|-------------|---------|
| `ZERO_HOOK_EVENT` | The event name that triggered this hook | `tool_call` |
| `ZERO_HOOK_SESSION` | Current session identifier | `sess_abc123` |
| `ZERO_HOOK_TIMESTAMP` | ISO 8601 timestamp of the event | `2026-03-21T08:15:30.123Z` |
| `ZERO_HOOK_PAYLOAD` | Full payload as JSON string (omitted if >8 KB) | `{"event":"tool_call",...}` |
| `ZERO_HOOK_PAYLOAD_FILE` | Path to temp file containing the payload | `/tmp/prx-hook-a1b2c3.json` |

The execution environment is **sanitized** before the hook process starts. Sensitive and dangerous environment variables are stripped (see [Security](#security) below), and only the variables listed above plus any `env` overrides from the hook action are available.

### WASM Plugin Hooks

WASM plugins can subscribe to hook events by exporting the `on-event` function defined in the PRX WIT (WebAssembly Interface Types) interface.

#### WIT Interface

```wit
interface hooks {
    /// Called when a subscribed event fires.
    /// Returns Ok(()) on success, Err(message) on failure.
    on-event: func(event: string, payload-json: string) -> result<_, string>;
}
```

The `event` parameter is the event name (e.g., `"tool_call"`), and `payload-json` is the full payload serialized as a JSON string, identical to what shell hooks receive.

#### Event Subscription Patterns

Plugins declare which events they want to receive in their `plugin.toml` manifest using pattern matching:

| Pattern | Matches | Example |
|---------|---------|---------|
| Exact match | A single specific event | `"tool_call"` |
| Wildcard suffix | All events matching a prefix | `"prx.lifecycle.*"` |
| Universal | Every event | `"*"` |

#### Plugin Manifest Example

```toml
[plugin]
name = "audit-logger"
version = "0.1.0"
description = "Logs all lifecycle events to an audit trail"

[[capabilities]]
type = "hook"
events = ["agent_start", "agent_end", "error"]

[[capabilities]]
type = "hook"
events = ["prx.lifecycle.*"]
```

A single plugin can declare multiple `[[capabilities]]` blocks with different event patterns. The union of all matched events determines which events the plugin receives.

#### Execution Model

WASM plugin hooks run inside the WASM sandbox with the same resource limits as other plugin functions. They are subject to:

- **Memory limit**: Defined in the plugin's resource configuration (default 64 MB)
- **Execution timeout**: Same as `timeout_ms` for shell hooks (default 30 seconds)
- **No filesystem access**: Unless explicitly granted via WASI capabilities
- **No network access**: Unless explicitly granted via capability flags

If a WASM hook returns `Err(message)`, the error is logged but does not affect the agent loop. Hooks are always fire-and-forget.

### Event Bus Integration

Every hook event is automatically published to the internal event bus on topic `prx.lifecycle.<event>`. This happens regardless of whether any shell or WASM hooks are configured.

#### Topic Format

```
prx.lifecycle.agent_start
prx.lifecycle.agent_end
prx.lifecycle.llm_request
prx.lifecycle.llm_response
prx.lifecycle.tool_call_start
prx.lifecycle.tool_call
prx.lifecycle.turn_complete
prx.lifecycle.error
```

#### Subscription Types

Internal components and plugins can subscribe to event bus topics using three patterns:

- **Exact**: `prx.lifecycle.tool_call` -- receives only `tool_call` events
- **Wildcard**: `prx.lifecycle.*` -- receives all lifecycle events
- **Hierarchical**: `prx.*` -- receives all PRX-domain events (lifecycle, metrics, etc.)

#### Payload Limits

| Constraint | Value |
|------------|-------|
| Maximum payload size | 64 KB |
| Maximum recursion depth | 8 levels |
| Dispatch model | Fire-and-forget (async) |
| Delivery guarantee | At-most-once |

If a hook event triggers another hook event (e.g., a hook script calls a tool that emits `tool_call`), the recursion counter increments. At 8 levels deep, further event emissions are silently dropped to prevent infinite loops.

### HTTP API

Hooks can be managed programmatically through the HTTP API. All endpoints require authentication and return JSON responses.

#### List All Hooks

```
GET /api/hooks
```

Response:

```json
{
  "hooks": [
    {
      "id": "hook_01",
      "event": "error",
      "action": {
        "command": "/opt/hooks/notify_error.sh",
        "args": [],
        "timeout_ms": 5000,
        "stdin_json": false
      },
      "enabled": true,
      "created_at": "2026-03-20T10:00:00Z",
      "updated_at": "2026-03-20T10:00:00Z"
    }
  ]
}
```

#### Create a Hook

```
POST /api/hooks
Content-Type: application/json

{
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency.py"],
    "stdin_json": true,
    "timeout_ms": 3000
  },
  "enabled": true
}
```

Response (201 Created):

```json
{
  "id": "hook_02",
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency.py"],
    "stdin_json": true,
    "timeout_ms": 3000
  },
  "enabled": true,
  "created_at": "2026-03-21T08:00:00Z",
  "updated_at": "2026-03-21T08:00:00Z"
}
```

#### Update a Hook

```
PUT /api/hooks/hook_02
Content-Type: application/json

{
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency_v2.py"],
    "stdin_json": true,
    "timeout_ms": 5000
  },
  "enabled": true
}
```

Response (200 OK): Returns the updated hook object.

#### Delete a Hook

```
DELETE /api/hooks/hook_02
```

Response (204 No Content): Empty body on success.

#### Toggle a Hook

```
PATCH /api/hooks/hook_01/toggle
```

Response (200 OK):

```json
{
  "id": "hook_01",
  "enabled": false
}
```

This endpoint flips the `enabled` state. Disabled hooks remain in the configuration but are not executed when their event fires.

### Security

Hook execution is subject to several security measures to prevent privilege escalation, data exfiltration, and denial-of-service.

#### Blocked Environment Variables

The following environment variables are stripped from the hook execution environment and cannot be overridden via the `env` field in hook actions:

| Variable | Reason |
|----------|--------|
| `LD_PRELOAD` | Library injection attack vector |
| `LD_LIBRARY_PATH` | Library search path manipulation |
| `DYLD_INSERT_LIBRARIES` | macOS library injection |
| `DYLD_LIBRARY_PATH` | macOS library path manipulation |
| `PATH` | Prevents PATH hijacking; a minimal safe PATH is provided |
| `HOME` | Prevents home directory spoofing |

#### Input Validation

- **Null byte rejection**: Any `command`, `args`, `env` key, or `env` value containing a null byte (`\0`) is rejected. This prevents null byte injection attacks that could truncate strings at the OS level.
- **Shell metacharacter rejection**: The `command` field must not contain `;`, `|`, `&`, `` ` ``, `$(`, or other shell metacharacters. This prevents shell injection even if the command is accidentally passed through a shell.
- **Path traversal**: The `cwd` field is validated to ensure it does not escape the workspace directory via `..` components.

#### Timeout Enforcement

Every hook process is subject to the configured `timeout_ms` (default 30 seconds). If the process exceeds this limit:

1. `SIGTERM` is sent to the process
2. After a 5-second grace period, `SIGKILL` is sent
3. The hook is marked as timed out in internal metrics
4. The agent loop is **not** affected

#### Resource Isolation

Hook processes inherit the same cgroup and namespace restrictions as shell tool executions when a sandbox backend is active. In Docker sandbox mode, hooks run in a separate container with no network access by default.

### Examples

#### Audit Logging Hook

Log every tool invocation to a file for compliance auditing:

```json
{
  "hooks": {
    "tool_call": [
      {
        "command": "/opt/hooks/audit_log.sh",
        "env": {
          "AUDIT_LOG": "/var/log/prx/tool_audit.jsonl"
        },
        "timeout_ms": 2000
      }
    ]
  }
}
```

`/opt/hooks/audit_log.sh`:

```bash
#!/bin/bash
echo "$ZERO_HOOK_PAYLOAD" >> "$AUDIT_LOG"
```

#### Error Notification Hook

Send error events to a Slack channel:

```json
{
  "hooks": {
    "error": [
      {
        "command": "curl",
        "args": [
          "-s", "-X", "POST",
          "-H", "Content-Type: application/json",
          "-d", "@-",
          "https://hooks.slack.com/services/T00/B00/xxxxx"
        ],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

#### LLM Latency Metrics Hook

Track LLM response times for monitoring dashboards:

```json
{
  "hooks": {
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/metrics.py"],
        "stdin_json": true,
        "timeout_ms": 3000
      }
    ]
  }
}
```

`/opt/hooks/metrics.py`:

```python
import sys, json

data = json.load(sys.stdin)
payload = data["payload"]
provider = payload["provider"]
model = payload["model"]
duration = payload["duration_ms"]
success = payload["success"]

# Push to StatsD, Prometheus pushgateway, or any metrics backend
print(f"prx.llm.duration,provider={provider},model={model} {duration}")
print(f"prx.llm.success,provider={provider},model={model} {1 if success else 0}")
```

#### Session Lifecycle Tracking

Track agent session start and end for usage analytics:

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/opt/hooks/session_tracker.sh",
        "args": ["start"],
        "timeout_ms": 2000
      }
    ],
    "agent_end": [
      {
        "command": "/opt/hooks/session_tracker.sh",
        "args": ["end"],
        "timeout_ms": 2000
      }
    ]
  }
}
```

### Related

- [Shell Execution](/en/prx/tools/#shell) -- Shell tool that hooks often wrap
- [MCP Integration](#mcp) -- External tool protocol that emits `tool_call` events
- [Plugins](/en/prx/plugins/) -- WASM plugin system including hook capabilities
- [Observability](/en/prx/observability/) -- Metrics and tracing that complement hooks
- [Security](/en/prx/security/) -- Sandbox and policy engine that governs hook execution
