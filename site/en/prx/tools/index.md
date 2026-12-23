---
title: Tools Overview
description: PRX provides 46+ built-in tools organized into 12 categories. Tools are capabilities that the agent can invoke during agentic loops to interact with the OS, network, memory, and external services.
---
# Tools Overview

Tools are the capabilities that a PRX agent can invoke during its reasoning loop. When the LLM decides it needs to perform an action -- run a command, read a file, search the web, store a memory -- it calls a tool by name with structured JSON arguments. PRX executes the tool, applies security policies, and returns the result to the LLM for the next reasoning step.

PRX ships with **46+ built-in tools** across 12 categories, from basic file I/O to browser automation, multi-agent delegation, and MCP protocol integration.

## Tool Architecture

Every tool implements the `Tool` trait:

```rust
#[async_trait]
pub trait Tool: Send + Sync {
    fn name(&self) -> &str;
    fn description(&self) -> &str;
    fn parameters_schema(&self) -> serde_json::Value;
    async fn execute(&self, args: serde_json::Value) -> Result<ToolResult>;
}
```

Each tool provides a JSON Schema for its parameters, which is sent to the LLM as a function definition. The LLM generates structured calls, and PRX validates arguments against the schema before execution.

## Tool Registry: `default_tools()` vs `all_tools()`

PRX uses a two-tier registry system:

### `default_tools()` -- Minimal Core (3 tools)

The minimal tool set for lightweight or restricted agents. Always available, no extra configuration required:

| Tool | Description |
|------|-------------|
| `shell` | Shell command execution with sandbox isolation |
| `file_read` | Read file contents (ACL-aware) |
| `file_write` | Write file contents |

### `all_tools()` -- Full Registry (46+ tools)

The complete tool set, assembled based on your configuration. Tools are conditionally registered depending on which features are enabled:

- **Always registered**: core tools, memory, cron, scheduling, git, vision, nodes, pushover, canvas, proxy config, schema
- **Conditionally registered**: browser (requires `browser.enabled`), HTTP requests (requires `http_request.enabled`), web search (requires `web_search.enabled`), web fetch (requires `web_search.fetch_enabled` + `browser.allowed_domains`), MCP (requires `mcp.enabled`), Composio (requires API key), delegate/agents_list (requires agent definitions)

## 1M-Context Deferred Tool Loading (`capability_search`)

To keep initial prompts compact even on 1M-context models and local runtimes, PRX supports deferred tool publication controlled by `[tool_tiering]` in `~/.openprx/config.toml`:

- **Automatic deferral (`defer_unlisted` unset, default)**: PRX estimates the tool schema token budget against the active model's context window (capping auto-deferral at `min(context_window / 4, 4096)` tokens, or `1536` tokens for local models). When schemas exceed the budget, only the core tool set plus `always_include` and `capability_search` are published initially; additional tools are discovered and admitted on demand via `capability_search`.
- **Explicit deferral (`defer_unlisted = true`)**: Always publish only core tools + `always_include` + `capability_search`.
- **Always publish (`defer_unlisted = false`)**: Publish every permitted tool upfront regardless of window size.

```toml
[tool_tiering]
always_include = ["task_plan", "build_diagnostics"]
always_exclude = []
channel_exclude = []
# defer_unlisted = true
```

## Autonomous Engineering Tools

In addition to basic shell and file operations, PRX ships pure-Rust, read-only and atomic autonomous engineering tools (default read-only concurrency window: `8`):

| Tool | Description |
|------|-------------|
| `task_plan` | Persistent in-session DAG planner (`<workspace>/self/plans/active_plan.json` or per-worker `plan_id`) supporting `depends_on`, `verify_cmd`, `action = "next"`, `parallel_batch`, and durable Xin bridging (`promote_to_xin`, `sync_from_xin`). |
| `code_outline` | Pure-Rust structural symbol extractor (`fn`, `struct`, `enum`, `trait`, `impl`, `class`, `def`, `func`, `type`) with 1-based line numbers across Rust, TypeScript/JavaScript, Python, Go, and C-style codebases. |
| `git_inspect` | Hardened, lock-free (`--no-optional-locks`) read-only Git inspection (`status`, `diff`, `log`, `show`, `branch`) with stripped environment and 32 KiB bounded output. |
| `build_diagnostics` | Pure-Rust structured compiler and test diagnostic parser (`cargo_json`, `rustc`, `tsc`, `pytest`, `go`, `auto`) with tail-window truncation metadata on large logs. |
| `code_search` / `find_files` | Pure-Rust regex/literal search and recursive file discovery that automatically skip `.git`, `target`, and `node_modules`. |
| `file_edit` | Atomic CAS multi-edit tool (`edits: [...]`) with bounded fuzzy closest-match line hints on mismatch. |
| `sessions_spawn` (`spawn_batch`) | Spawn isolated OS child processes for parallel DAG fan-out (`mode = "process"`), with per-worker plan isolation and live control via `prx tasks`. |

## Category Reference

### Core (3 tools) -- Always Available

The foundation tools present in both `default_tools()` and `all_tools()`.

| Tool | Description |
|------|-------------|
| `shell` | Execute shell commands with configurable sandbox isolation (Landlock/Firejail/Bubblewrap/Docker). 60s timeout, 1MB output cap, sanitized environment. |
| `file_read` | Read file contents with path validation. When memory ACL is enabled, blocks access to memory markdown files to enforce access control. |
| `file_write` | Write content to files. Subject to security policy checks. |

### Memory (5 tools)

Long-term memory operations for storing, retrieving, and managing the agent's persistent knowledge.

| Tool | Description |
|------|-------------|
| `memory_store` | Store facts, preferences, or notes in long-term memory. Supports categories: `core` (permanent), `daily` (session), `conversation` (chat context), or custom. |
| `memory_forget` | Remove specific entries from long-term memory. |
| `memory_get` | Retrieve a specific memory entry by key. ACL-aware when enabled. |
| `memory_recall` | Recall memories by keyword or semantic similarity. Disabled when memory ACL is enabled. |
| `memory_search` | Full-text and vector search across memory entries. ACL-aware when enabled. |

### Cron / Scheduling (9 tools)

Time-based task automation and the Xin scheduling engine.

| Tool | Description |
|------|-------------|
| `cron` | Legacy cron entry point -- create or manage scheduled tasks. |
| `cron_add` | Add a new cron job with cron expression, command, and optional description. |
| `cron_list` | List all registered cron jobs with their schedules and status. |
| `cron_remove` | Remove a cron job by ID. |
| `cron_update` | Update an existing cron job's schedule, command, or settings. |
| `cron_run` | Manually trigger a cron job immediately. |
| `cron_runs` | View execution history and logs of cron job runs. |
| `schedule` | Schedule a one-shot or recurring task with natural language time expressions. |
| `xin` | The Xin scheduling engine -- advanced task scheduling with dependency chains and conditional execution. |

### Browser / Vision (5 tools)

Web automation and image processing. Browser tools require `[browser] enabled = true`.

| Tool | Description |
|------|-------------|
| `browser` | Full browser automation with pluggable backends (agent-browser CLI, Rust-native, computer-use sidecar). Supports navigation, form filling, clicking, screenshots, and OS-level actions. |
| `browser_open` | Simple URL opening in the browser. Domain-restricted via `browser.allowed_domains`. |
| `screenshot` | Capture screenshots of the current screen or specific windows. |
| `image` | Process and transform images (resize, crop, convert formats). |
| `image_info` | Extract metadata and dimensions from image files. |

### Network (4 tools)

HTTP requests, web search, web fetching, and MCP protocol integration.

| Tool | Description |
|------|-------------|
| `http_request` | Make HTTP requests to APIs. Deny-by-default: only `allowed_domains` are reachable. Configurable timeout and max response size. |
| `web_search_tool` | Search the web via DuckDuckGo (free, no key) or Brave Search (requires API key). |
| `web_fetch` | Fetch and extract content from web pages. Requires `web_search.fetch_enabled` and `browser.allowed_domains` to be set. |
| `mcp` | Model Context Protocol client -- connect to external MCP servers (stdio or HTTP transports) and invoke their tools. Supports workspace-local `mcp.json` discovery. |

### Messaging (2 tools)

Send messages back through communication channels.

| Tool | Description |
|------|-------------|
| `message_send` | Send a message (text, media, voice) to any configured channel and recipient. Automatically routes to the active channel. |
| `gateway` | Low-level gateway access for sending raw messages through the Axum HTTP/WebSocket gateway. |

### Sessions / Agents (8 tools)

Multi-agent orchestration: spawn sub-agents, delegate tasks, and manage concurrent sessions.

| Tool | Description |
|------|-------------|
| `sessions_spawn` | Spawn an async sub-agent that runs in the background. Returns immediately with a run ID; result is auto-announced on completion. Supports `history` and `steer` actions. |
| `sessions_send` | Send a message to a running sub-agent session. |
| `sessions_list` | List all active sub-agent sessions with status. |
| `sessions_history` | View the conversation log of a sub-agent run. |
| `session_status` | Check the status of a specific session. |
| `subagents` | Manage the sub-agent pool -- list, stop, or inspect sub-agents. |
| `agents_list` | List all configured delegate agents with their models and capabilities. Only registered when agents are defined in config. |
| `delegate` | Delegate a task to a named agent with its own provider, model, and tool set. Supports fallback credentials and isolated agentic loops. |

### Remote Devices (2 tools)

Interact with remote nodes and push notifications.

| Tool | Description |
|------|-------------|
| `nodes` | Manage and communicate with remote PRX nodes in a distributed deployment. |
| `pushover` | Send push notifications via the Pushover service. |

### Git (1 tool)

Version control operations.

| Tool | Description |
|------|-------------|
| `git_operations` | Perform Git operations (status, diff, commit, push, pull, log, branch) on the workspace repository. |

### Config (2 tools)

Runtime configuration management.

| Tool | Description |
|------|-------------|
| `config_reload` | Hot-reload the PRX configuration file without restarting the process. |
| `proxy_config` | View and modify proxy/network configuration at runtime. |

### Third-party Integration (1 tool)

External platform connectors.

| Tool | Description |
|------|-------------|
| `composio` | Connect to 250+ apps and services via the Composio platform. Requires a Composio API key. |

### Rendering (2 tools)

Content generation and output formatting.

| Tool | Description |
|------|-------------|
| `canvas` | Render structured content (tables, charts, diagrams) for visual output. |
| `tts` | Text-to-Speech -- convert text to a voice message and send it to the current conversation. Handles MP3 generation, M4A conversion, and delivery automatically. |

### Admin (1 tool)

Internal schema and diagnostics.

| Tool | Description |
|------|-------------|
| `schema` | JSON Schema cleaning and normalization for cross-provider LLM compatibility. Resolves `$ref`, flattens unions, strips unsupported keywords. |

## Full Tools Matrix

| Tool | Category | Default | Condition |
|------|----------|---------|-----------|
| `shell` | Core | Yes | Always |
| `file_read` | Core | Yes | Always |
| `file_write` | Core | Yes | Always |
| `memory_store` | Memory | -- | `all_tools()` |
| `memory_forget` | Memory | -- | `all_tools()` |
| `memory_get` | Memory | -- | `all_tools()` |
| `memory_recall` | Memory | -- | `all_tools()`, disabled when `memory.acl_enabled = true` |
| `memory_search` | Memory | -- | `all_tools()` |
| `cron` | Cron | -- | `all_tools()` |
| `cron_add` | Cron | -- | `all_tools()` |
| `cron_list` | Cron | -- | `all_tools()` |
| `cron_remove` | Cron | -- | `all_tools()` |
| `cron_update` | Cron | -- | `all_tools()` |
| `cron_run` | Cron | -- | `all_tools()` |
| `cron_runs` | Cron | -- | `all_tools()` |
| `schedule` | Scheduling | -- | `all_tools()` |
| `xin` | Scheduling | -- | `all_tools()` |
| `browser` | Browser | -- | `browser.enabled = true` |
| `browser_open` | Browser | -- | `browser.enabled = true` |
| `screenshot` | Vision | -- | `all_tools()` |
| `image` | Vision | -- | `all_tools()` (implicit, via ImageTool) |
| `image_info` | Vision | -- | `all_tools()` |
| `http_request` | Network | -- | `http_request.enabled = true` |
| `web_search_tool` | Network | -- | `web_search.enabled = true` |
| `web_fetch` | Network | -- | `web_search.fetch_enabled = true` + `browser.allowed_domains` |
| `mcp` | Network | -- | `mcp.enabled = true` + servers defined |
| `message_send` | Messaging | -- | Channel active (registered at gateway level) |
| `gateway` | Messaging | -- | `all_tools()` |
| `sessions_spawn` | Sessions | -- | `all_tools()` |
| `sessions_send` | Sessions | -- | `all_tools()` |
| `sessions_list` | Sessions | -- | `all_tools()` |
| `sessions_history` | Sessions | -- | `all_tools()` |
| `session_status` | Sessions | -- | `all_tools()` |
| `subagents` | Sessions | -- | `all_tools()` |
| `agents_list` | Agents | -- | `[agents.*]` sections defined |
| `delegate` | Agents | -- | `[agents.*]` sections defined |
| `nodes` | Remote | -- | `all_tools()` |
| `pushover` | Remote | -- | `all_tools()` |
| `git_operations` | Git | -- | `all_tools()` |
| `config_reload` | Config | -- | `all_tools()` |
| `proxy_config` | Config | -- | `all_tools()` |
| `composio` | Third-party | -- | `composio.api_key` set |
| `canvas` | Rendering | -- | `all_tools()` |
| `tts` | Rendering | -- | Channel active (registered at gateway level) |
| `schema` | Admin | -- | Internal (schema normalization module) |

## Enabling and Disabling Tools

### Feature-gated Tools

Many tools are enabled through their respective config sections. Add these to your `config.toml`:

```toml
# ── Browser tools ──────────────────────────────────────────────
[browser]
enabled = true
allowed_domains = ["github.com", "stackoverflow.com", "*.sylvode.org"]
backend = "agent_browser"   # "agent_browser" | "rust_native" | "computer_use"

# ── HTTP request tool ─────────────────────────────────────────
[http_request]
enabled = true
allowed_domains = ["api.github.com", "api.openai.com"]
max_response_size = 1000000  # 1MB
timeout_secs = 30

# ── Web search tool ───────────────────────────────────────────
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo" (free) or "brave" (requires API key)
# brave_api_key = "..."
max_results = 5
timeout_secs = 10

# Also enable web_fetch for page content extraction:
fetch_enabled = true
fetch_max_chars = 50000

# ── Composio integration ──────────────────────────────────────
[composio]
enabled = true
api_key = "your-composio-key"
entity_id = "default"
```

### Tool Policy Pipeline

For fine-grained control, use the `[security.tool_policy]` section to allow, deny, or supervise individual tools or groups:

```toml
[security.tool_policy]
# Default policy: "allow", "deny", or "supervised"
default = "allow"

# Group-level policies
[security.tool_policy.groups]
sessions = "allow"
automation = "allow"
hardware = "deny"

# Per-tool overrides (highest priority)
[security.tool_policy.tools]
shell = "supervised"     # Requires approval before execution
gateway = "allow"
composio = "deny"        # Disable Composio even if API key is set
```

Policy resolution order (highest priority first):
1. Per-tool policy (`security.tool_policy.tools.<name>`)
2. Group policy (`security.tool_policy.groups.<group>`)
3. Default policy (`security.tool_policy.default`)

### Delegate Agent Tool Restrictions

When configuring delegate agents, you can restrict which tools they can access:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]
```

## MCP Tool Integration

PRX implements the Model Context Protocol (MCP) client, allowing it to connect to external MCP servers and expose their tools to the agent.

### Configuration

Define MCP servers in `config.toml`:

```toml
[mcp]
enabled = true

[mcp.servers.filesystem]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
transport = "stdio"

[mcp.servers.github]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
transport = "stdio"
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_..." }

[mcp.servers.remote-api]
url = "https://mcp.example.com/sse"
transport = "streamable_http"
```

### Workspace-local `mcp.json`

PRX also discovers MCP servers from a workspace-local `mcp.json` file, following the same format as VS Code and Claude Desktop:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["./my-mcp-server/index.js"],
      "env": { "API_KEY": "..." }
    }
  }
}
```

Commands in `mcp.json` are restricted to a whitelist of safe launchers: `npx`, `node`, `python`, `python3`, `uvx`, `uv`, `deno`, `bun`, `docker`, `cargo`, `go`, `ruby`, `php`, `dotnet`, `java`.

### Dynamic Tool Discovery

MCP tools are discovered at runtime via the `tools/list` protocol method. Each MCP server's tools are namespaced and exposed to the LLM as callable functions. The `mcp` tool supports a `refresh()` hook that re-discovers tools before each agent turn.

Dangerous environment variables (`LD_PRELOAD`, `DYLD_INSERT_LIBRARIES`, `NODE_OPTIONS`, `PYTHONPATH`, etc.) are automatically stripped from MCP server processes.

## Security: Sandboxing and ACL

### Tool Sandboxing

The `shell` tool executes commands inside a configurable sandbox. PRX supports 4 sandbox backends plus a no-op fallback:

```toml
[security.sandbox]
enabled = true           # None = auto-detect, true/false = explicit
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# Custom Firejail arguments (when backend = "firejail")
firejail_args = ["--net=none", "--noroot"]
```

| Backend | Platform | Isolation Level | Notes |
|---------|----------|-----------------|-------|
| Landlock | Linux (kernel LSM) | Filesystem | Kernel-native, no extra dependencies |
| Firejail | Linux | Full (network, filesystem, PID) | User-space, widely available |
| Bubblewrap | Linux, macOS | Namespace-based | User namespaces, lightweight |
| Docker | Any | Container | Full container isolation |
| None | Any | Application-layer only | No OS-level isolation |

Auto-detect mode (`backend = "auto"`) probes for available backends in order: Landlock, Firejail, Bubblewrap, Docker, then falls back to None with a warning.

### Shell Environment Sanitization

The `shell` tool only passes a strict whitelist of environment variables to child processes: `PATH`, `HOME`, `TERM`, `LANG`, `LC_ALL`, `LC_CTYPE`, `USER`, `SHELL`, `TMPDIR`. API keys, tokens, and secrets are never exposed.

### Memory ACL

When `memory.acl_enabled = true`, access control is enforced on memory operations:

- `file_read` blocks access to memory markdown files
- `memory_recall` is completely disabled (removed from tool registry)
- `memory_get` and `memory_search` enforce per-principal access restrictions

### Security Policy

Every tool call passes through the `SecurityPolicy` layer before execution. The policy engine can:

- Block operations based on tool policy rules
- Require supervisor approval for `supervised` tools
- Audit all tool invocations
- Enforce rate limits and resource constraints

```toml
[security.resources]
max_memory_mb = 512
max_cpu_percent = 80
max_open_files = 256
```

## Extending: Writing Custom Tools

To add a new tool:

1. Create a new module in `src/tools/` implementing the `Tool` trait
2. Register it in `all_tools_with_runtime_ext()` in `src/tools/mod.rs`
3. Add the `pub mod` and `pub use` entries in `mod.rs`

Example:

```rust
use super::traits::{Tool, ToolResult};
use async_trait::async_trait;
use serde_json::json;

pub struct MyTool { /* ... */ }

#[async_trait]
impl Tool for MyTool {
    fn name(&self) -> &str { "my_tool" }

    fn description(&self) -> &str {
        "Does something useful."
    }

    fn parameters_schema(&self) -> serde_json::Value {
        json!({
            "type": "object",
            "properties": {
                "input": { "type": "string", "description": "The input value" }
            },
            "required": ["input"]
        })
    }

    async fn execute(&self, args: serde_json::Value) -> anyhow::Result<ToolResult> {
        let input = args["input"].as_str().unwrap_or_default();
        Ok(ToolResult {
            success: true,
            output: format!("Processed: {input}"),
            error: None,
        })
    }
}
```

See `AGENTS.md` section 7.3 for the full change playbook.

---

## Shell Execution {#shell}

The `shell` tool is one of the three core tools in PRX, available in both `default_tools()` and `all_tools()` registries. It provides OS-level command execution inside a configurable sandbox, ensuring that agent-initiated commands run under strict isolation, time limits, and output constraints.

When the LLM determines it needs to run a shell command -- installing a package, compiling code, querying system state, or running a script -- it invokes the `shell` tool with the command string. PRX wraps the execution in the configured sandbox backend, enforces a 60-second default timeout, caps output at 1 MB, and strips sensitive environment variables before spawning the child process.

The shell tool is typically the most powerful and most restricted tool in the PRX arsenal. It is the primary target of the security policy engine, and most deployments mark it as `supervised` to require human approval before execution.

### Configuration

The shell tool itself has no dedicated configuration section. Its behavior is controlled through the security sandbox and resource limits:

```toml
[security.sandbox]
enabled = true
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# Custom Firejail arguments (when backend = "firejail")
firejail_args = ["--net=none", "--noroot"]

[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"

[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp"]
readonly_paths = ["/usr", "/lib"]

[security.resources]
max_memory_mb = 512
max_cpu_time_seconds = 60
max_subprocesses = 10
memory_monitoring = true
```

To mark the shell as supervised (requiring approval per invocation):

```toml
[security.tool_policy.tools]
shell = "supervised"
```

### Sandbox Backends

PRX supports five sandbox backends. When `backend = "auto"`, PRX probes for available backends in the following priority order and selects the first one found:

| Backend | Platform | Isolation Level | Overhead | Notes |
|---------|----------|----------------|----------|-------|
| **Landlock** | Linux (5.13+) | Filesystem LSM | Minimal | Kernel-native, no extra dependencies. Restricts filesystem paths at the kernel level. |
| **Firejail** | Linux | Full (network, filesystem, PID) | Low | User-space sandbox. Supports `--net=none` for network isolation, PID namespace, seccomp filtering. |
| **Bubblewrap** | Linux, macOS | Namespace-based | Low | Uses user namespaces. Configurable writable/readonly path lists. |
| **Docker** | Any | Full container | High | Runs commands inside a disposable container. Maximum isolation but highest latency. |
| **None** | Any | Application-layer only | None | No OS-level isolation. PRX still enforces timeout and output caps, but the process has full OS access. |

#### Landlock

Landlock is a Linux Security Module available in kernel 5.13+. It restricts filesystem access at the kernel level without requiring root privileges. PRX uses Landlock to limit which paths the shell command can read from and write to.

#### Firejail

Firejail provides comprehensive sandboxing via Linux namespaces and seccomp. Custom arguments can be passed through `firejail_args`:

```toml
[security.sandbox]
backend = "firejail"
firejail_args = ["--net=none", "--noroot", "--nosound", "--no3d"]
```

#### Bubblewrap

Bubblewrap (`bwrap`) uses user namespaces to create minimal sandboxed environments. It is lighter than Firejail and works on some macOS configurations:

```toml
[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp", "/home/user/workspace"]
readonly_paths = ["/usr", "/lib", "/bin"]
```

#### Docker

Docker provides full container isolation. Each command runs in a fresh container based on the configured image:

```toml
[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"
```

### Usage

The shell tool is invoked by the LLM during agentic loops. In agent conversations, the LLM generates a tool call like:

```json
{
  "name": "shell",
  "arguments": {
    "command": "ls -la /home/user/project"
  }
}
```

From the CLI, you can observe shell tool invocations in the agent output. The tool call shows the command being executed and the sandbox backend in use.

#### Execution Flow

1. The LLM generates a `shell` tool call with a `command` argument
2. The security policy engine checks whether the call is allowed, denied, or requires supervision
3. If supervised, PRX prompts the user for approval before proceeding
4. The sandbox backend wraps the command in the appropriate isolation layer
5. Environment variables are sanitized (see below)
6. The command executes with a 60-second timeout
7. stdout and stderr are captured, truncated to 1 MB if necessary
8. The result is returned to the LLM as a `ToolResult` with success/failure status

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `command` | `string` | Yes | -- | The shell command to execute. Passed to `/bin/sh -c` (or equivalent). |

The tool returns a `ToolResult` containing:

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` if the command exited with code 0 |
| `output` | `string` | Combined stdout and stderr, truncated to 1 MB |
| `error` | `string?` | Error message if the command failed or timed out |

### Environment Sanitization

The shell tool only passes a strict whitelist of environment variables to child processes. This prevents accidental leakage of API keys, tokens, and secrets that may be present in the daemon's environment.

**Allowed environment variables:**

| Variable | Purpose |
|----------|---------|
| `PATH` | Executable search path |
| `HOME` | User home directory |
| `TERM` | Terminal type |
| `LANG` | Locale language |
| `LC_ALL` | Locale override |
| `LC_CTYPE` | Character type locale |
| `USER` | Current username |
| `SHELL` | Default shell path |
| `TMPDIR` | Temporary directory |

All other variables -- including `API_KEY`, `AWS_SECRET_ACCESS_KEY`, `GITHUB_TOKEN`, `OPENAI_API_KEY`, and any custom variables -- are stripped from the child process environment. This is a hard-coded security boundary that cannot be overridden through configuration.

### Resource Limits

| Limit | Default | Configurable | Description |
|-------|---------|-------------|-------------|
| Timeout | 60 seconds | `security.resources.max_cpu_time_seconds` | Maximum wall-clock time per command |
| Output size | 1 MB | -- | Maximum combined stdout + stderr |
| Memory | 512 MB | `security.resources.max_memory_mb` | Maximum memory usage per command |
| Subprocesses | 10 | `security.resources.max_subprocesses` | Maximum child processes spawned |

When a command exceeds the timeout, PRX sends SIGTERM followed by SIGKILL after a grace period. The tool result reports the timeout as an error.

When output exceeds 1 MB, it is truncated and a note is appended indicating the truncation.

### Security

- **Sandbox isolation**: Commands run inside the configured sandbox backend, limiting filesystem, network, and process access
- **Environment sanitization**: Only 9 whitelisted environment variables are passed to child processes
- **Policy engine**: Every shell invocation passes through the security policy engine before execution
- **Audit logging**: All shell commands and their results are logged to the audit log when `security.audit.enabled = true`
- **Supervised mode**: The shell tool can be marked as `supervised` in the tool policy, requiring explicit user approval before each execution
- **Resource limits**: Hard limits on timeout, memory, output size, and subprocess count prevent resource exhaustion

#### Threat Mitigation

The shell tool is the primary vector for prompt injection attacks. If an attacker can influence the LLM's reasoning (through malicious document content, for example), the shell tool is what they would use to execute commands. PRX mitigates this through:

1. **Sandbox confinement** -- even if a malicious command executes, it runs with restricted filesystem and network access
2. **Environment stripping** -- API keys and secrets are not available to the child process
3. **Supervision mode** -- a human-in-the-loop can review each command before execution
4. **Audit trail** -- all commands are logged for forensic review

### Related

- [Security Sandbox](/en/prx/security/#sandbox) -- detailed sandbox backend documentation
- [Policy Engine](/en/prx/security/policy-engine) -- tool access control rules
- [Configuration Reference](/en/prx/config/reference) -- `security.sandbox` and `security.resources` fields
- [Tools Overview](/en/prx/tools/) -- all 46+ tools and registry system

---

## File Operations {#file-operations}

PRX provides two core file operation tools -- `file_read` and `file_write` -- that are part of the minimal `default_tools()` set. These tools are always available, require no additional configuration, and form the foundation of the agent's ability to interact with the local filesystem.

Both tools are subject to the security policy engine. Path validation ensures the agent can only access files within allowed directories. When memory ACL is enabled, `file_read` additionally blocks access to memory markdown files to prevent the agent from bypassing access control by reading memory storage directly.

Unlike the `shell` tool, file operations do not spawn external processes. They are implemented as direct Rust I/O operations within the PRX process, making them faster and easier to audit than equivalent shell commands like `cat` or `echo >`.

### Configuration

File operations do not have a dedicated configuration section. Their behavior is controlled through the security policy engine and memory ACL settings:

```toml
# Memory ACL affects file_read behavior
[memory]
acl_enabled = false    # When true, file_read blocks access to memory files

# Security policy can restrict file access paths
[security.tool_policy.tools]
file_read = "allow"    # "allow" | "deny" | "supervised"
file_write = "allow"

# Path-based policy rules
[[security.policy.rules]]
name = "allow-workspace-read"
action = "allow"
tools = ["file_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "allow-workspace-write"
action = "allow"
tools = ["file_write"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-paths"
action = "deny"
tools = ["file_read", "file_write"]
paths = ["/etc/shadow", "/root/**", "**/.ssh/**", "**/.env"]
```

### Usage

#### file_read

The `file_read` tool reads file contents and returns them as a string. It is the primary way the agent inspects files during its reasoning loop.

```json
{
  "name": "file_read",
  "arguments": {
    "path": "/home/user/project/src/main.rs"
  }
}
```

The agent typically uses `file_read` to:

- Inspect source code before making modifications
- Read configuration files to understand system state
- Check log files for error messages
- Review documentation or README files

#### file_write

The `file_write` tool writes content to a file, creating it if it does not exist or overwriting its contents if it does.

```json
{
  "name": "file_write",
  "arguments": {
    "path": "/home/user/project/src/config.toml",
    "content": "[server]\nport = 8080\nhost = \"0.0.0.0\"\n"
  }
}
```

The agent typically uses `file_write` to:

- Create new source files or configuration files
- Modify existing files (after reading them with `file_read`)
- Write generated reports or summaries
- Save processed data to disk

### Parameters

#### file_read Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `path` | `string` | Yes | -- | Absolute or relative path to the file to read |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` if the file was read successfully |
| `output` | `string` | The file contents as a UTF-8 string |
| `error` | `string?` | Error message if the read failed (file not found, permission denied, ACL blocked, etc.) |

#### file_write Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `path` | `string` | Yes | -- | Absolute or relative path to the file to write |
| `content` | `string` | Yes | -- | The content to write to the file |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` if the file was written successfully |
| `output` | `string` | Confirmation message (e.g., "File written: /path/to/file") |
| `error` | `string?` | Error message if the write failed (permission denied, path blocked, etc.) |

### Path Validation

Both tools perform path validation before executing the I/O operation:

1. **Path normalization** -- relative paths are resolved against the current working directory. Symlinks are resolved to detect path traversal.
2. **Policy check** -- the resolved path is checked against the security policy rules. If no rule explicitly allows the path and the default action is `deny`, the operation is blocked.
3. **Special path blocking** -- certain paths are always blocked regardless of policy:
   - `/proc/`, `/sys/` (Linux kernel interfaces)
   - Device files in `/dev/` (except `/dev/null`, `/dev/urandom`)
   - Memory storage files when `memory.acl_enabled = true`

#### Path Traversal Prevention

The tools resolve symlinks and normalize `..` components before checking policies. This prevents an attacker from using symlinks or relative path tricks to escape allowed directories:

```
# These are all resolved and checked:
/home/user/workspace/../../../etc/passwd  →  /etc/passwd  →  DENIED
/home/user/workspace/link-to-etc          →  /etc/        →  DENIED (if symlink)
```

### Memory ACL Enforcement

When `memory.acl_enabled = true` in the configuration, the `file_read` tool enforces additional restrictions:

- **Memory files blocked**: `file_read` refuses to read markdown files stored in the memory directory (typically `~/.local/share/prx/memory/`). This prevents the agent from bypassing memory access control by reading the raw storage files.
- **Memory recall disabled**: The `memory_recall` tool is removed from the tool registry entirely when ACL is enabled.
- **Targeted access only**: The agent must use `memory_get` or `memory_search` with proper ACL checks to access memory content.

```toml
[memory]
acl_enabled = true    # Activates file_read restrictions on memory paths
```

This separation ensures that even if the agent knows the physical location of memory files, it cannot read them outside the controlled memory API.

### Security

#### Policy Engine Integration

Every `file_read` and `file_write` call passes through the security policy engine before execution. The policy engine evaluates rules in order:

1. Per-tool policy (`security.tool_policy.tools.file_read`)
2. Path-based rules (`security.policy.rules` with matching `paths` patterns)
3. Default action (`security.policy.default_action`)

#### Audit Logging

When audit logging is enabled, every file operation is recorded with:

- Timestamp
- Tool name (`file_read` or `file_write`)
- Resolved file path
- Success/failure status
- Error reason (if denied or failed)

```toml
[security.audit]
enabled = true
log_path = "audit.log"
```

#### Sensitive File Protection

The default security policy blocks access to common sensitive paths:

- SSH keys (`~/.ssh/`)
- Environment files (`.env`, `.env.local`)
- Git credentials (`.git-credentials`)
- Shell history (`.bash_history`, `.zsh_history`)
- System password files (`/etc/shadow`)

These defaults can be overridden with explicit allow rules, but this is strongly discouraged in production.

#### Binary File Handling

The `file_read` tool reads files as UTF-8 strings. Binary files will produce garbled output or encoding errors. The agent is expected to use the `shell` tool with appropriate commands (e.g., `xxd`, `file`, `hexdump`) for binary file inspection.

### Related

- [Shell Execution](#shell) -- command execution tool (alternative for binary files)
- [Memory Tools](#memory) -- controlled memory access with ACL
- [Policy Engine](/en/prx/security/policy-engine) -- path-based access control rules
- [Configuration Reference](/en/prx/config/reference) -- memory and security settings
- [Tools Overview](/en/prx/tools/) -- all tools and registry system

---

## Git Operations {#git}

The `git_operations` tool provides PRX agents with version control capabilities through a unified interface. Rather than requiring the agent to invoke `git` commands through the shell tool (which is subject to sandbox restrictions), `git_operations` offers a structured, safe API for the most common Git workflows: checking status, viewing diffs, creating commits, pushing, pulling, viewing history, and managing branches.

The tool operates on the workspace repository, which is typically the project directory where the agent is working. It is registered in the `all_tools()` registry and is always available when the agent runs with the full tool set.

By providing Git as a first-class tool rather than a shell command, PRX can apply fine-grained security policies, validate arguments, and produce structured output that the LLM can parse reliably.

### Configuration

The `git_operations` tool does not have a dedicated configuration section. Its behavior is controlled by the workspace path and the security policy:

```toml
# Tool policy for git operations
[security.tool_policy.tools]
git_operations = "allow"    # "allow" | "deny" | "supervised"
```

The workspace repository is determined by the current working directory of the agent session. If the agent is launched from within a Git repository, that repository is used. Otherwise, the tool returns an error indicating no repository is found.

### Usage

The `git_operations` tool accepts an `operation` parameter that specifies the Git action to perform:

#### status

Check the current repository status (staged, unstaged, untracked files):

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "status"
  }
}
```

Returns structured output showing:
- Current branch name
- Files staged for commit
- Modified but unstaged files
- Untracked files
- Upstream tracking status

#### diff

View changes in the working tree or between commits:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff",
    "args": ["--staged"]
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff",
    "args": ["HEAD~3..HEAD"]
  }
}
```

#### commit

Create a commit with a message:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "commit",
    "message": "fix: resolve race condition in session cleanup"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "commit",
    "message": "feat: add web search provider selection",
    "args": ["--all"]
  }
}
```

#### push

Push commits to the remote repository:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "push"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "push",
    "args": ["origin", "feature/web-search"]
  }
}
```

#### pull

Pull changes from the remote repository:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "pull"
  }
}
```

#### log

View commit history:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "log",
    "args": ["--oneline", "-20"]
  }
}
```

#### branch

List, create, or switch branches:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "branch"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "branch",
    "args": ["feature/new-tool"]
  }
}
```

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `operation` | `string` | Yes | -- | Git operation: `"status"`, `"diff"`, `"commit"`, `"push"`, `"pull"`, `"log"`, `"branch"` |
| `message` | `string` | Conditional | -- | Commit message (required for `"commit"` operation) |
| `args` | `array` | No | `[]` | Additional arguments passed to the Git command |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` if the Git operation completed successfully |
| `output` | `string` | Git command output (status text, diff content, log entries, etc.) |
| `error` | `string?` | Error message if the operation failed |

### Common Workflows

#### Feature Branch Workflow

A typical agent-driven feature branch workflow:

```
1. [git_operations] operation="branch", args=["feature/add-search"]
2. [file_write] write new files
3. [git_operations] operation="status"  -- verify changes
4. [git_operations] operation="diff"    -- review changes
5. [git_operations] operation="commit", message="feat: add search functionality", args=["--all"]
6. [git_operations] operation="push", args=["-u", "origin", "feature/add-search"]
```

#### Code Review Preparation

Inspect changes before committing:

```
1. [git_operations] operation="status"
2. [git_operations] operation="diff", args=["--staged"]
3. [git_operations] operation="log", args=["--oneline", "-5"]
4. Agent reviews the diff and suggests improvements
```

#### Conflict Resolution

Check for and resolve merge conflicts:

```
1. [git_operations] operation="pull"
2. If conflicts: [git_operations] operation="status"
3. [file_read] read conflicted files
4. [file_write] resolve conflicts
5. [git_operations] operation="commit", message="merge: resolve conflicts in config.toml"
```

### Security

#### Compared to Shell

Using `git_operations` instead of running `git` through the `shell` tool provides several security advantages:

- **Argument validation**: Parameters are validated before execution, preventing injection attacks
- **Structured output**: Results are parsed and returned in a predictable format
- **No shell expansion**: Arguments are passed directly to Git without shell interpretation
- **Fine-grained policy**: `git_operations` can be allowed while `shell` is denied or supervised

#### Destructive Operation Protection

The tool includes safeguards against common destructive operations:

- **Force push**: `--force` and `--force-with-lease` arguments are logged with warnings
- **Branch deletion**: `-D` (force delete) operations are flagged in the audit log
- **Reset operations**: Hard resets are not directly exposed through the tool

For maximum safety, mark `git_operations` as supervised:

```toml
[security.tool_policy.tools]
git_operations = "supervised"
```

#### Credential Handling

The `git_operations` tool uses the system's Git credential storage (credential helper, SSH keys, etc.). It does not expose or log credentials. Remote operations (push, pull) rely on the pre-configured Git credentials on the host.

#### Audit Logging

All Git operations are recorded in the audit log when enabled:

- Operation type (status, commit, push, etc.)
- Arguments
- Success/failure status
- Commit SHA (for commit operations)

### Related

- [Shell Execution](#shell) -- alternative for advanced Git commands
- [File Operations](#file-operations) -- read/write files in the repository
- [Sessions & Agents](#sessions) -- delegate Git tasks to specialized agents
- [Policy Engine](/en/prx/security/policy-engine) -- access control for Git operations
- [Tools Overview](/en/prx/tools/) -- all tools and registry system

---

## Memory Tools {#memory}

PRX provides five memory tools that give agents the ability to persist knowledge across conversations, recall relevant context, and manage their long-term memory store. These tools bridge the gap between ephemeral LLM context windows and persistent agent knowledge.

The memory system supports three built-in categories -- `core` (permanent facts), `daily` (session-scoped notes), and `conversation` (chat context) -- plus custom user-defined categories. Each tool is ACL-aware: when memory access control is enabled, operations are restricted based on per-principal access rules.

Memory tools are registered in the `all_tools()` registry and are always available when the agent is running with the full tool set. They work with any of the five memory storage backends (Markdown, SQLite, PostgreSQL, Embeddings, or in-memory).

### Configuration

Memory tools are configured through the `[memory]` section:

```toml
[memory]
backend = "sqlite"              # "markdown" | "sqlite" | "postgres" | "embeddings" | "memory"
auto_save = true                # Auto-save conversation input to memory
acl_enabled = false             # Enable access control lists
max_recall_items = 20           # Maximum items returned by recall/search
recall_relevance_threshold = 0.3  # Minimum relevance score for recall

# Optional: Embedding-based semantic search
embedding_provider = "openai"
embedding_model = "text-embedding-3-small"
embedding_dimensions = 1536
vector_weight = 0.7             # Weight for vector similarity in hybrid search
keyword_weight = 0.3            # Weight for BM25 keyword search
min_relevance_score = 0.4       # Minimum score to include in results

# Memory hygiene (automatic cleanup)
hygiene_enabled = true
archive_after_days = 7
purge_after_days = 30
conversation_retention_days = 3
daily_retention_days = 7
```

### Tool Reference

#### memory_store

Stores a fact, preference, note, or piece of knowledge in long-term memory.

```json
{
  "name": "memory_store",
  "arguments": {
    "key": "user_timezone",
    "value": "The user is located in UTC+8 (Asia/Shanghai)",
    "category": "core"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `key` | `string` | Yes | -- | Unique identifier for this memory entry |
| `value` | `string` | Yes | -- | The content to store |
| `category` | `string` | No | `"core"` | Category: `"core"`, `"daily"`, `"conversation"`, or custom |

**Categories:**

| Category | Retention | Purpose |
|----------|-----------|---------|
| `core` | Permanent (until explicitly forgotten) | Fundamental facts, user preferences, system configuration |
| `daily` | Session-scoped, archived after `archive_after_days` | Today's tasks, context, session notes |
| `conversation` | Short-lived, pruned after `conversation_retention_days` | Current chat context, references |
| Custom | Follows `daily` retention rules | User-defined categories for domain-specific knowledge |

#### memory_forget

Removes a specific entry from long-term memory by key.

```json
{
  "name": "memory_forget",
  "arguments": {
    "key": "user_timezone"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `key` | `string` | Yes | -- | The key of the memory entry to remove |

#### memory_get

Retrieves a specific memory entry by its exact key. ACL-aware when enabled.

```json
{
  "name": "memory_get",
  "arguments": {
    "key": "user_timezone"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `key` | `string` | Yes | -- | The exact key to look up |

Returns the stored value if found, or an error if the key does not exist or access is denied by ACL.

#### memory_recall

Recalls memories by keyword or semantic similarity. Returns the most relevant entries matching the query. This tool is **completely disabled** when `memory.acl_enabled = true` -- it is removed from the tool registry.

```json
{
  "name": "memory_recall",
  "arguments": {
    "query": "user preferences about coding style"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `query` | `string` | Yes | -- | The search query (keywords or natural language) |
| `max_results` | `integer` | No | `20` | Maximum number of entries to return |

#### memory_search

Full-text and vector search across all memory entries. Unlike `memory_recall`, this tool remains available when ACL is enabled, but it enforces per-principal access restrictions on the results.

```json
{
  "name": "memory_search",
  "arguments": {
    "query": "project deadlines",
    "category": "daily",
    "max_results": 10
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `query` | `string` | Yes | -- | The search query |
| `category` | `string` | No | -- | Filter results to a specific category |
| `max_results` | `integer` | No | `20` | Maximum number of entries to return |

When embedding search is configured, `memory_search` performs hybrid search combining:

- **Vector similarity** (weighted by `vector_weight`) -- semantic matching via embeddings
- **BM25 keyword search** (weighted by `keyword_weight`) -- traditional full-text matching

Results below `min_relevance_score` are filtered out.

### Usage

#### Typical Memory Workflow

During a conversation, the agent uses memory tools in a natural cycle:

1. **Recall at start**: Before responding, the system recalls relevant memories to inject context
2. **Store during conversation**: When the user shares important information, the agent stores it
3. **Search on demand**: When the agent needs specific past knowledge, it searches memory
4. **Forget on request**: When the user asks to remove information, the agent forgets it

#### CLI Interaction

Memory state can be inspected from the command line:

```bash
# View memory statistics
prx memory stats

# List all memory entries in a category
prx memory list --category core

# Search memory from CLI
prx memory search "project deadlines"

# Export memory to a file
prx memory export --format json > memories.json
```

#### Agent Usage Example

In a multi-turn conversation:

```
User: I prefer 4-space indentation in all my code.
Agent: [calls memory_store with key="code_style_indent", value="User prefers 4-space indentation", category="core"]
       Got it, I'll remember that you prefer 4-space indentation.

User: What are my coding preferences?
Agent: [calls memory_search with query="coding preferences"]
       Based on what I remember, you prefer 4-space indentation in all your code.
```

### Security

#### ACL Enforcement

When `memory.acl_enabled = true`, the memory system enforces access control:

| Tool | ACL Behavior |
|------|-------------|
| `memory_store` | Stores entries with the current principal's ownership |
| `memory_forget` | Only allows forgetting entries owned by the current principal |
| `memory_get` | Only returns entries the current principal has access to |
| `memory_recall` | **Completely disabled** (removed from tool registry) |
| `memory_search` | Returns only entries the current principal has access to |

The `memory_recall` tool is disabled under ACL because its broad keyword matching could leak information across principal boundaries. The more targeted `memory_get` and `memory_search` tools enforce per-entry access checks.

#### file_read Interaction

When ACL is enabled, the `file_read` tool also blocks access to memory storage files (markdown files in the memory directory). This prevents the agent from bypassing ACL by reading raw memory files from disk.

#### Sensitive Data Handling

Memory entries may contain sensitive user information. Consider these practices:

- Use `core` category sparingly for truly permanent knowledge
- Enable `hygiene_enabled` to automatically prune old entries
- Enable `acl_enabled` in multi-user deployments
- Review memory contents periodically via `prx memory list`
- Use `memory_forget` to remove sensitive entries when no longer needed

#### Audit Trail

All memory operations are recorded in the audit log when `security.audit.enabled = true`, including the tool name, key, category, and success/failure status.

### Related

- [Memory System](/en/prx/memory/) -- architecture and storage backends
- [Markdown Backend](/en/prx/memory/#markdown) -- file-based memory storage
- [SQLite Backend](/en/prx/memory/#sqlite) -- local database storage
- [PostgreSQL Backend](/en/prx/memory/#postgres) -- remote database storage
- [Embeddings](/en/prx/memory/retrieval#embeddings) -- vector search configuration
- [Memory Hygiene](/en/prx/memory/retrieval#hygiene) -- automatic cleanup and archival
- [File Operations](#file-operations) -- ACL interaction with file_read
- [Tools Overview](/en/prx/tools/) -- all tools and registry system

---

## Sessions & Agents {#sessions}

PRX provides eight tools for multi-agent orchestration, enabling a parent agent to spawn child agents, delegate tasks to specialized agents, and manage concurrent sessions. This is the foundation of PRX's parallel task decomposition architecture, where complex tasks are broken into subtasks handled by independent agent instances.

The sessions tools (`sessions_spawn`, `sessions_send`, `sessions_list`, `sessions_history`, `session_status`, `subagents`) manage the lifecycle of sub-agent sessions. The agent delegation tools (`delegate`, `agents_list`) enable task routing to named agents with their own provider, model, and tool configuration.

Sessions tools are registered in the `all_tools()` registry and are always available. The `delegate` and `agents_list` tools are conditionally registered only when agent definitions exist in the configuration.

### Configuration

#### Sub-agent Concurrency

```toml
[agent.subagents]
max_concurrent = 4          # Maximum simultaneous sub-agents
max_depth = 3               # Maximum nesting depth (sub-agents spawning sub-agents)
max_total_spawns = 20       # Total spawn budget per root session
child_timeout_secs = 300    # Timeout for individual child execution
```

#### Delegate Agent Definitions

Named agents are defined under `[agents.*]` sections:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant. Find accurate, up-to-date information."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]

[agents.coder]
provider = "openai"
model = "gpt-4o"
system_prompt = "You are a code generation specialist. Write clean, well-tested code."
agentic = true
max_iterations = 15
allowed_tools = ["shell", "file_read", "file_write", "git_operations"]

[agents.reviewer]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a code reviewer. Focus on correctness, security, and style."
agentic = true
max_iterations = 5
allowed_tools = ["file_read", "shell"]
```

### Tool Reference

#### sessions_spawn

Spawns an asynchronous sub-agent that runs in the background. Returns immediately with a run ID. The parent is automatically notified when the child completes.

```json
{
  "name": "sessions_spawn",
  "arguments": {
    "task": "Research the latest Rust async runtime benchmarks and summarize the findings.",
    "action": "spawn"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `task` | `string` | Yes | -- | Task description / system prompt for the sub-agent |
| `action` | `string` | No | `"spawn"` | Action: `"spawn"`, `"history"` (view log), or `"steer"` (redirect) |
| `allowed_tools` | `array` | No | Parent's tools | Subset of tools the sub-agent can access |

#### sessions_send

Sends a message to a running sub-agent session, enabling interactive communication between parent and child.

```json
{
  "name": "sessions_send",
  "arguments": {
    "session_id": "run_abc123",
    "message": "Focus on performance comparisons, not API differences."
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `session_id` | `string` | Yes | -- | The run ID of the target sub-agent |
| `message` | `string` | Yes | -- | Message to send to the sub-agent |

#### sessions_list

Lists all active sub-agent sessions with their status, task description, and elapsed time.

```json
{
  "name": "sessions_list",
  "arguments": {}
}
```

No parameters required. Returns a list of active sessions.

#### sessions_history

Views the conversation log of a sub-agent run, including all tool calls and LLM responses.

```json
{
  "name": "sessions_history",
  "arguments": {
    "session_id": "run_abc123"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `session_id` | `string` | Yes | -- | The run ID to retrieve history for |

#### session_status

Checks the status of a specific session (running, completed, failed, timed out).

```json
{
  "name": "session_status",
  "arguments": {
    "session_id": "run_abc123"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `session_id` | `string` | Yes | -- | The run ID to check |

#### subagents

Manages the sub-agent pool -- list, stop, or inspect running sub-agents.

```json
{
  "name": "subagents",
  "arguments": {
    "action": "list"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Yes | -- | Action: `"list"`, `"stop"`, `"inspect"` |
| `session_id` | `string` | Conditional | -- | Required for `"stop"` and `"inspect"` actions |

#### agents_list

Lists all configured delegate agents with their models, capabilities, and allowed tools. Only registered when `[agents.*]` sections are defined.

```json
{
  "name": "agents_list",
  "arguments": {}
}
```

No parameters required. Returns agent definitions from the configuration.

#### delegate

Delegates a task to a named agent with its own provider, model, and tool set. The delegate agent runs an isolated agentic loop and returns the result.

```json
{
  "name": "delegate",
  "arguments": {
    "agent": "researcher",
    "task": "Find the top 5 Rust web frameworks by GitHub stars in 2026."
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `agent` | `string` | Yes | -- | Name of the configured agent (from `[agents.*]`) |
| `task` | `string` | Yes | -- | Task description for the delegate agent |

### Usage Patterns

#### Parallel Research

Spawn multiple sub-agents to research different topics simultaneously:

```
Parent: I need a comparison of 3 database engines for our project.

  [sessions_spawn] task="Research PostgreSQL strengths, weaknesses, and use cases"
  [sessions_spawn] task="Research SQLite strengths, weaknesses, and use cases"
  [sessions_spawn] task="Research DuckDB strengths, weaknesses, and use cases"

  [waits for all three to complete]
  [synthesizes results into a comparison table]
```

#### Delegated Code Review

Use specialized delegate agents for specific tasks:

```
Parent: Review this pull request for security issues.

  [delegate] agent="reviewer", task="Review the diff in /tmp/pr-42.patch for security vulnerabilities"

  [reviewer agent runs with file_read and shell tools]
  [returns detailed security review]
```

#### Hierarchical Task Decomposition

Sub-agents can spawn their own sub-agents (up to `max_depth`):

```
Parent Agent
  ├── Research Agent
  │     ├── Web Search Sub-agent
  │     └── Document Analysis Sub-agent
  ├── Code Generation Agent
  └── Testing Agent
```

### Security

#### Depth and Concurrency Limits

PRX enforces hard limits on sub-agent spawning to prevent resource exhaustion:

- **max_concurrent**: Limits simultaneous running sub-agents (default: 4)
- **max_depth**: Limits nesting depth (default: 3). At maximum depth, the `sessions_spawn` tool is removed from the child's available tools.
- **max_total_spawns**: Limits the total number of spawns per root session (default: 20)
- **child_timeout_secs**: Kills sub-agents that exceed the timeout (default: 300 seconds)

#### Tool Restrictions

Sub-agents inherit the parent's sandbox policy but can have a restricted tool set:

```json
{
  "name": "sessions_spawn",
  "arguments": {
    "task": "Search the web for information",
    "allowed_tools": ["web_search_tool", "web_fetch"]
  }
}
```

Delegate agents have their tools explicitly defined in the configuration. They cannot access tools outside their `allowed_tools` list.

#### Credential Isolation

Delegate agents can use different providers and API keys from the parent:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
# Uses the provider's configured API key
```

This allows routing tasks to different LLM providers based on the task requirements, with each provider's credentials isolated.

#### Policy Engine

Session and agent tools are governed by the policy engine:

```toml
[security.tool_policy.groups]
sessions = "allow"

[security.tool_policy.tools]
delegate = "supervised"    # Require approval for delegation
```

### Related

- [Sub-agents](/en/prx/agent/runtime#subagents) -- sub-agent architecture and spawning model
- [Agent Runtime](/en/prx/agent/runtime) -- agent execution architecture
- [Agent Loop](/en/prx/agent/runtime#loop) -- core execution cycle
- [Session Worker](/en/prx/agent/runtime#session-worker) -- process isolation for sessions
- [Configuration Reference](/en/prx/config/reference) -- agent and subagent settings
- [Tools Overview](/en/prx/tools/) -- all tools and registry system

---

## Cron Tools {#cron-tools}

PRX provides nine tools for time-based task automation, spanning traditional cron job management and the advanced Xin scheduling engine. These tools let the agent create scheduled tasks, inspect job history, trigger manual runs, and orchestrate background operations on recurring schedules.

The cron tools are divided into two systems: the **cron subsystem** for standard scheduled jobs using cron expressions, and the **Xin engine** for advanced task scheduling with dependency chains, conditional execution, and integration with the self-evolution pipeline.

All cron and scheduling tools are registered in the `all_tools()` registry and are available whenever the daemon is running.

### Configuration

#### Cron System

```toml
[cron]
enabled = true
timezone = "UTC"           # Timezone for cron expressions

# Define built-in scheduled tasks
[[cron.tasks]]
name = "daily-report"
schedule = "0 9 * * *"     # Every day at 09:00 UTC
action = "agent"
prompt = "Generate a daily summary report and send it to the user."

[[cron.tasks]]
name = "memory-cleanup"
schedule = "0 3 * * *"     # Every day at 03:00 UTC
action = "agent"
prompt = "Run memory hygiene: archive old daily entries and compact core memories."

[[cron.tasks]]
name = "repo-check"
schedule = "*/30 * * * *"  # Every 30 minutes
action = "shell"
command = "cd /home/user/project && git fetch --all"
```

#### Xin Engine

```toml
[xin]
enabled = true
interval_minutes = 5            # Tick interval in minutes (minimum 1)
max_concurrent = 4              # Maximum concurrent task executions per tick
max_tasks = 128                 # Maximum total tasks in the store
stale_timeout_minutes = 60      # Minutes before a running task is marked stale
builtin_tasks = true            # Auto-register built-in system tasks
evolution_integration = false   # Let Xin manage evolution/fitness scheduling
```

### Tool Reference

#### cron_add

Adds a new cron job with a cron expression, command or prompt, and optional description.

```json
{
  "name": "cron_add",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 2 * * *",
    "action": "shell",
    "command": "tar czf /tmp/workspace-$(date +%Y%m%d).tar.gz /home/user/workspace",
    "description": "Daily workspace backup at 2 AM"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Yes | -- | Unique name for the cron job |
| `schedule` | `string` | Yes | -- | Cron expression (5-field: minute hour day month weekday) |
| `action` | `string` | Yes | -- | Action type: `"shell"` (run command) or `"agent"` (run agent prompt) |
| `command` | `string` | Conditional | -- | Shell command (required when `action = "shell"`) |
| `prompt` | `string` | Conditional | -- | Agent prompt (required when `action = "agent"`) |
| `description` | `string` | No | -- | Human-readable description |

#### cron_list

Lists all registered cron jobs with their schedules, status, and next run time.

```json
{
  "name": "cron_list",
  "arguments": {}
}
```

No parameters required. Returns a table of all cron jobs.

#### cron_remove

Removes a cron job by its name or ID.

```json
{
  "name": "cron_remove",
  "arguments": {
    "name": "backup-workspace"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Yes | -- | Name or ID of the cron job to remove |

#### cron_update

Updates an existing cron job's schedule, command, or settings.

```json
{
  "name": "cron_update",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 4 * * *",
    "description": "Daily workspace backup at 4 AM (shifted)"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Yes | -- | Name of the cron job to update |
| `schedule` | `string` | No | -- | New cron expression |
| `command` | `string` | No | -- | New shell command |
| `prompt` | `string` | No | -- | New agent prompt |
| `description` | `string` | No | -- | New description |

#### cron_run

Manually triggers a cron job immediately, outside its normal schedule.

```json
{
  "name": "cron_run",
  "arguments": {
    "name": "daily-report"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Yes | -- | Name of the cron job to trigger |

#### cron_runs

Views execution history and logs of cron job runs. Shows past executions with timestamps, status, and output.

```json
{
  "name": "cron_runs",
  "arguments": {
    "name": "daily-report",
    "limit": 10
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | No | -- | Filter by job name. If omitted, shows all recent runs. |
| `limit` | `integer` | No | `20` | Maximum number of history entries to return |

#### schedule

Schedules a one-shot or recurring task with natural language time expressions. This is a higher-level interface than raw cron expressions.

```json
{
  "name": "schedule",
  "arguments": {
    "when": "in 30 minutes",
    "action": "agent",
    "prompt": "Check if the deployment completed and report the status."
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `when` | `string` | Yes | -- | Natural language time expression (e.g., `"in 30 minutes"`, `"tomorrow at 9am"`, `"every Monday at 10:00"`) |
| `action` | `string` | Yes | -- | Action type: `"shell"` or `"agent"` |
| `command` | `string` | Conditional | -- | Shell command (for `"shell"` action) |
| `prompt` | `string` | Conditional | -- | Agent prompt (for `"agent"` action) |

#### cron (Legacy)

Legacy cron entry point for backward compatibility. Routes to the appropriate cron tool based on the action argument.

```json
{
  "name": "cron",
  "arguments": {
    "action": "list"
  }
}
```

#### xin

The Xin scheduling engine for advanced task automation with dependency chains and conditional execution.

```json
{
  "name": "xin",
  "arguments": {
    "action": "status"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Yes | -- | Action: `"status"`, `"tasks"`, `"run"`, `"pause"`, `"resume"` |

### Cron Expression Format

PRX uses standard 5-field cron expressions:

```
┌───────────── minute (0-59)
│ ┌───────────── hour (0-23)
│ │ ┌───────────── day of month (1-31)
│ │ │ ┌───────────── month (1-12)
│ │ │ │ ┌───────────── day of week (0-7, 0 and 7 = Sunday)
│ │ │ │ │
* * * * *
```

**Examples:**

| Expression | Description |
|-----------|-------------|
| `0 9 * * *` | Every day at 9:00 AM |
| `*/15 * * * *` | Every 15 minutes |
| `0 9 * * 1-5` | Weekdays at 9:00 AM |
| `0 0 1 * *` | First day of every month at midnight |
| `30 8,12,18 * * *` | At 8:30, 12:30, and 18:30 daily |

### Xin Engine

The Xin engine is an advanced task scheduler that goes beyond simple cron timing:

- **Dependency chains**: Tasks can depend on the successful completion of other tasks
- **Conditional execution**: Tasks run only when specified conditions are met
- **Built-in tasks**: System maintenance tasks (heartbeat, memory hygiene, log rotation) are auto-registered when `builtin_tasks = true`
- **Evolution integration**: When `evolution_integration = true`, Xin manages the self-evolution and fitness check schedule
- **Stale detection**: Tasks running longer than `stale_timeout_minutes` are marked as stale and can be cleaned up
- **Concurrent execution**: Multiple tasks can run in parallel, limited by `max_concurrent`

### Usage

#### CLI Cron Management

```bash
# List all cron jobs
prx cron list

# Add a new cron job
prx cron add --name "check-updates" --schedule "0 */6 * * *" --action agent --prompt "Check for package updates"

# Manually trigger a job
prx cron run daily-report

# View run history
prx cron runs --name daily-report --limit 5

# Remove a job
prx cron remove check-updates
```

#### Xin Status

```bash
# Check Xin engine status
prx xin status

# List all Xin tasks
prx xin tasks
```

### Security

#### Shell Command Sandboxing

Cron jobs with `action = "shell"` execute through the same sandbox as the `shell` tool. The configured sandbox backend (Landlock, Firejail, Bubblewrap, Docker) applies to scheduled commands.

#### Agent Prompt Safety

Cron jobs with `action = "agent"` spawn a new agent session with the configured prompt. The agent session inherits the daemon's security policies, tool restrictions, and resource limits.

#### Policy Engine

Cron tools are governed by the security policy engine:

```toml
[security.tool_policy.groups]
automation = "allow"

[security.tool_policy.tools]
cron_add = "supervised"    # Require approval to add new jobs
cron_remove = "supervised" # Require approval to remove jobs
cron_run = "allow"         # Allow manual triggers
```

#### Audit Logging

All cron operations are recorded in the audit log: job creation, modification, deletion, manual triggers, and execution results.

#### Resource Limits

Scheduled tasks share the daemon's resource limits. The `max_concurrent` setting in the Xin engine prevents resource exhaustion from too many simultaneous tasks.

### Related

- [Cron System](/en/prx/cron/) -- architecture and built-in tasks
- [Cron Heartbeat](/en/prx/cron/#heartbeat) -- health monitoring
- [Cron Tasks](/en/prx/cron/#tasks) -- built-in maintenance tasks
- [Self-Evolution](/en/prx/self-evolution/) -- Xin evolution integration
- [Shell Execution](#shell) -- sandbox for shell-based cron jobs
- [Configuration Reference](/en/prx/config/reference) -- `[cron]` and `[xin]` settings
- [Tools Overview](/en/prx/tools/) -- all tools and registry system
