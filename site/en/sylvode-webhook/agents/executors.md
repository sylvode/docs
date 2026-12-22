# Executor Reference

This page documents all 5 executor types in detail, including their configuration fields, behavior, and examples.

No executor goes through a shell: every command is started directly with its arguments, so `command` must name a single executable (a path, or a name found on the service's `PATH`) and cannot carry extra arguments or shell syntax.

## openclaw

Sends notifications through messaging platforms (for example Signal or Telegram) via the OpenClaw CLI.

**How it works:** Runs `{command} --channel {channel} --target {target} --message {message}`, where `{message}` is the rendered [`message_template`](index.md#message-templates). The subprocess times out after `runtime.http_timeout_secs` or 60 seconds, whichever is larger.

**Configuration:**

```toml
[[agents]]
id = "my-openclaw"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {key}: {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"   # The OpenClaw executable
channel = "signal"                     # Passed as --channel
target = "+1234567890"                 # Passed as --target
```

**Fields:**

| Field | Required | Description |
|-------|----------|-------------|
| `command` | Yes | The OpenClaw executable |
| `channel` | Yes | Value of `--channel`, passed through unchanged |
| `target` | Yes | Value of `--target` (phone number, group ID, etc.) |

**Result:** `ok: <stdout>` on exit code 0, `error: <stderr>` on a non-zero exit code, `exec_error: <reason>` when the process could not be started or timed out.

---

## sylvode

Sends messages via the Sylvode messaging infrastructure. Supports two modes: HTTP API (Signal daemon) or CLI command. When `signal_api` is set it is used and `command` is ignored.

**Mode 1: Signal API**

Sends a JSON POST to a Signal daemon HTTP API:

```toml
[[agents]]
id = "my-sylvode"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"  # Signal daemon HTTP API base URL
account = "+1234567890"                 # Sender account, part of the URL path
target = "+0987654321"                  # Recipient phone number or UUID
```

The HTTP request sent to the Signal API (timeout `runtime.http_timeout_secs`):

```
POST {signal_api}/api/v1/send/{account}
Content-Type: application/json

{
  "recipients": ["{target}"],
  "message": "..."
}
```

A trailing `/` on `signal_api` is removed; a missing `account` leaves that path segment empty.

**Mode 2: CLI command**

Used when `signal_api` is not set. Runs `{command} --channel {channel} --target {target} --message {message}`, with the same timeout rule as `openclaw`:

```toml
[agents.sylvode]
command = "/usr/local/bin/sylvode-send"
channel = "signal"
target = "+0987654321"
```

**Fields:**

| Field | Required | Description |
|-------|----------|-------------|
| `signal_api` | No | Signal daemon HTTP API base URL |
| `account` | No | Sender account (used with `signal_api`) |
| `target` | Yes | Recipient phone number or UUID |
| `channel` | No | Value of `--channel` in CLI mode (default: `signal`) |
| `command` | No | Executable used when `signal_api` is not set |

If neither `signal_api` nor `command` is set, the dispatch result is `sylvode config needs either signal_api or command`.

**Result:** `ok` on success; `error: <status> <body>` for a non-2xx API response, `error: <reason>` for a failed request or a non-zero exit code; `exec_error: <reason>` when the command could not be started or timed out.

---

## webhook

Forwards the webhook payload to an HTTP endpoint. Useful for chaining to another webhook receiver or a custom API.

**How it works:** Sends a JSON `POST` to the configured URL with the parsed payload as the body (timeout `runtime.http_timeout_secs`). The body is re-serialized, so it carries the same JSON but not necessarily the same bytes as the delivery that came in (object keys come out in alphabetical order). `message_template` is not used. Requests are not retried.

```toml
[[agents]]
id = "hook-forward"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-signing-secret"  # Optional: sign outbound requests
```

**Fields:**

| Field | Required | Description |
|-------|----------|-------------|
| `url` | Yes | Destination URL |
| `secret` | No | HMAC-SHA256 secret for the outbound signature |

When `secret` is set, the request carries `X-Webhook-Signature: sha256=<hex>`, an HMAC-SHA256 over the exact body that is sent, so the receiver can verify it.

**Result:** `webhook: <status>` with the target's HTTP status, for example `webhook: 200 OK` (any status, including `4xx` and `5xx`, is reported this way), or `webhook_error: <reason>` when the request could not be sent.

---

## custom

Runs a command with the rendered message as its last argument. Useful for custom integrations, logging, or triggering external scripts.

**How it works:** Runs `{command} {args...} {message}`, where `{message}` is the rendered [`message_template`](index.md#message-templates), passed as one argument without any shell quoting or escaping. Entries in `args` are passed literally; placeholders in them are not replaced. The timeout rule is the same as for `openclaw`.

```toml
[[agents]]
id = "custom-logger"
name = "Log to File"
agent_type = "custom"
message_template = "{event} | {key} | {title}"

[agents.custom]
command = "/usr/local/bin/log-event.sh"
args = ["--format", "text"]  # Optional arguments placed before the message
```

**Fields:**

| Field | Required | Description |
|-------|----------|-------------|
| `command` | Yes | The executable to run |
| `args` | No | Arguments placed before the message |

**Result:** the command's stdout, whatever its exit code; `custom_error: <reason>` when it could not be started or timed out.

**Security note:** The command runs with the service's privileges and receives text taken from the payload as an argument. Make sure the executable is trusted and handles that input safely.

---

## cli {#cli}

Runs an AI coding agent on the issue. This is the most powerful executor type, designed for automated code changes and issue resolution.

**Requires:** `features.cli_enabled = true`. Blocked when `SYLVODE_WEBHOOK_SAFE_MODE` is on; then the result is `cli disabled by feature flag or safe mode`.

**Supported executors (whitelist):**

| Executor | Binary | Command |
|----------|--------|---------|
| `codex` | `codex` | `codex exec --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check <prompt>` |
| `claude-code` | `claude` | `claude -p <prompt> --permission-mode bypassPermissions [--mcp-config <mcp_config_path>]` |
| `opencode` | `opencode` | `opencode run <prompt>` |

Any other executor is rejected with `executor not allowed: <name>`. The prompt is passed as a single argument. The process runs with stdin closed, in `workdir` (or the service's working directory), with `env_vars` added and `CLAUDECODE` / `CLAUDE_CODE_ENTRYPOINT` removed from its environment. These commands skip the agents' own approval prompts and sandboxes, so run the service under an account that may change `workdir`.

**Execution:** For a delivery to `POST /webhook`, the agent is started in the background and the HTTP response returns at once with a result such as:

```
cli agent spawned in background run_id=run-1791211547677 issue_id=42 executor=codex
```

The run ends as `success` (exit code 0), `failed` (non-zero exit code, or the process could not be started) or `timeout` (still running after `timeout_secs`; the process is killed). The outcome is logged as `CLI agent completed` or `CLI agent failed` and, when enabled, reported through the callback. `runtime.cli_max_concurrency` limits only tasks that come through the [tunnel](../tunnel/index.md).

**Configuration:**

```toml
[features]
cli_enabled = true
callback_enabled = true  # Required for callbacks and state transitions

[[agents]]
id = "my-coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"               # One of: codex, claude-code, opencode
workdir = "/opt/projects/backend"      # Working directory for the CLI tool
timeout_secs = 900                     # Timeout in seconds (default: 900)
max_output_chars = 12000               # Characters kept from the end of stdout/stderr (default: 12000)
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"

# State transitions (requires callback_enabled and callback_url)
update_state_on_start = "in_progress"  # Set issue state when the task starts
update_state_on_success = "done"       # Set issue state on success (see the lifecycle below)
update_state_on_fail = "todo"          # Set issue state on failure or timeout

# Callback configuration
callback = "mcp"                       # Callback mode: "mcp" (default) or "api"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"             # Sent as Authorization: Bearer <token>

# MCP closed loop
skip_callback_state = false            # true: callbacks never set the issue state
# mcp_instructions = "..."            # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# Extra environment variables for the executor subprocess
# [agents.cli.env_vars]
# HTTPS_PROXY = "http://proxy.internal:3128"
```

**Fields:**

| Field | Required | Default | Description |
|-------|----------|---------|-------------|
| `executor` | Yes | -- | `codex`, `claude-code` or `opencode` |
| `workdir` | No | service working directory | Working directory of the process |
| `timeout_secs` | No | `900` | Process timeout in seconds |
| `max_output_chars` | No | `12000` | Characters kept from the end of stdout and of stderr |
| `prompt_template` | No | see below | Prompt passed to the CLI tool |
| `update_state_on_start` | No | -- | Issue state sent with the start callback |
| `update_state_on_success` | No | -- | Issue state sent with a success callback |
| `update_state_on_fail` | No | -- | Issue state sent with a failure or timeout callback |
| `callback` | No | `mcp` | Callback mode (`mcp` or `api`) |
| `callback_url` | No | -- | Callback URL; no callback is sent without it |
| `callback_token` | No | -- | Bearer token for the callback |
| `skip_callback_state` | No | `false` | Never send a state with callbacks (the AI manages state via MCP) |
| `mcp_instructions` | No | built-in | MCP instructions appended to the prompt |
| `mcp_config_path` | No | -- | MCP config file passed to `claude-code` via `--mcp-config` |
| `env_vars` | No | `{}` | Extra environment variables for the executor subprocess |

**Prompt template placeholders:**

| Placeholder | Source | If missing |
|-------------|--------|------------|
| `{issue_id}` | `data.issue.id`, then `payload.issue_id`, `issue_id`, or `reference_id` when `reference_type` is `work_item` | `unknown` |
| `{title}` | `data.issue.title`, then `payload.issue_title`, `issue_title`, `title` | `untitled` |
| `{reason}` | `bot_context.trigger_reason`, then `trigger_kind`, `payload.trigger`, `task_type` | `unknown` |
| `{event}` | `event`, then the other event sources listed under [Message Templates](index.md#message-templates) | `unknown` |
| `{project_id}` | `project_id` sources, then `project.id` | `<project_id>` |
| `{form_id}`, `{form_key}`, `{record_id}` | form fields of the payload | `<form_id>`, `<form_key>`, `<record_id>` |

Other message placeholders such as `{key}` or `{actor}` are not replaced in prompts. **Always set `prompt_template`:** when it is omitted, the built-in default in the current release is the literal text `Fix issue ISSUE_ID: TITLE` / `Context: REASON`, whose markers are not replaced.

**Callbacks:**

A callback is sent only when `features.callback_enabled = true` and `callback_url` is set; otherwise it is skipped silently. A failed callback is logged (`start callback failed: ...` or `final callback failed: ...`) and does not affect the run. Requests use `runtime.http_timeout_secs`.

When `callback = "mcp"`, each callback is one or more JSON-RPC 2.0 `tools/call` requests posted to `callback_url` with `Authorization: Bearer <callback_token>`:

- **Start:** `work_items.update` with `work_item_id` and `state` (only when a start state is set)
- **Result:** `comments.create` with `work_item_id` and an execution report as `content`, then `work_items.update` when a state applies

A start callback captured from a real run:

```json
{"id":1,"jsonrpc":"2.0","method":"tools/call","params":{"arguments":{"state":"in_progress","work_item_id":"42"},"name":"work_items.update"}}
```

The comment content looks like:

```
**Agent Execution Report**
- Executor: codex
- Status: failed
- Duration: 1ms
- Exit code: 1

**Output:**
<stdout tail>

**Stderr:**
<stderr tail>
```

A non-2xx response, a JSON-RPC `error`, or a tool result with `isError: true` counts as a failed callback (JSON and SSE `data:` response bodies are both read).

When `callback = "api"`, the service posts a JSON object to `callback_url` with `Authorization: Bearer <callback_token>` and the headers `X-Sylvode-MCP-Surface: cli` and `X-OpenPR-MCP-Surface: cli` (the legacy header, sent with the same value throughout 1.x). A real result callback:

```json
{"issue_id":"42","run_id":"run-1791211547677","executor":"codex","status":"failed","summary":"cli execution failed","exit_code":1,"duration_ms":2,"stdout_tail":"fake codex stdout\n","stderr_tail":"fake codex stderr\n","state":"todo"}
```

A start callback has `"status":"started"`, `"summary":"task started"`, `exit_code` `null` and empty tails. A response body of the form `{"code": <non-zero>, "message": ...}` counts as a failed callback.

**State transition lifecycle:**

For a task that arrives through `POST /webhook`:

```
Event received
    |
    v
[update_state_on_start] --> start callback, issue state = "in_progress"
    |
    v
CLI tool runs in the background (up to timeout_secs)
    |
    +-- success --> no callback
    |
    +-- failure --> [update_state_on_fail] --> result callback, issue state = "todo"
    |
    +-- timeout --> [update_state_on_fail] --> result callback, issue state = "todo"
```

On this path a successful run sends no callback, so `update_state_on_success` is not applied; the agent is expected to report success itself, for example through MCP. For a task that arrives through the [tunnel](../tunnel/index.md), a result callback is sent for every outcome, with `update_state_on_success` on success.

When `skip_callback_state = true`, no callback carries a state: the start callback is not sent, a webhook-path run sends no result callback at all, and a tunnel run still sends its result callback without a state.

---

### MCP Closed-Loop Automation {#mcp-closed-loop-automation}

When the AI agent has Sylvode MCP tools available, it can read the full issue context, fix the problem, and write results back itself, forming a closed loop.

**How it works:**

1. sylvode-webhook receives a bot-task webhook event
2. It builds the prompt from `prompt_template` and appends MCP instructions (default or custom)
3. The CLI executor runs with its own MCP client configuration (for `claude-code`, optionally `mcp_config_path`)
4. The AI agent uses MCP tools to read issue details, change the code, post comments, and update state
5. With `skip_callback_state = true`, callbacks never set the issue state, so they do not compete with the agent

**When instructions are appended:** when `mcp_instructions`, `mcp_config_path` or a non-empty `env_vars` is configured. The default instructions are:

```
## MCP Integration

You have Sylvode MCP tools available. Use them to get full issue context before working:

1. Call `work_items.get` with work_item_id="{issue_id}" to read full issue details (title, description, state, priority, assignee)
2. Call `comments.list` with work_item_id="{issue_id}" to read all comments and discussion
3. Call `work_items.list_labels` with work_item_id="{issue_id}" to read labels

After completing your work:

4. Call `comments.create` with work_item_id="{issue_id}" to post a summary of what you did
5. Call `work_items.update` with work_item_id="{issue_id}" and state="done" if the fix is complete
```

For a form event (a payload with a form key or form id, or an event starting with `form.` or `print_job.`), a form-oriented default that uses `forms.get`, `form_records.get` and `events.tail` is used instead, and a "Universal Form Context" section is added. When the payload has a project id (a Sylvode delivery always carries `project.id`), a "Project MCP Context" section is added that asks the agent to call `context.get_project` first.

You can replace the default with `mcp_instructions`; in it, `{issue_id}`, `{project_id}`, `{form_id}`, `{form_key}`, `{record_id}` and `{event}` are replaced.

**MCP setup:**

The Sylvode MCP server reads its API URL, bot token and workspace from the `[mcp]` section of its own configuration file (`api_url`, `bot_token`, `workspace_id`, `transport`, `bind_addr`), not from environment variables. Point the agent's MCP client at it with an absolute path; see `config/sylvode.example.toml` in the [Sylvode repository](https://github.com/sylvode/sylvode).

For **Codex**, add to `~/.codex/config.toml`:

```toml
[mcp_servers.sylvode]
type = "stdio"
command = "/path/to/mcp-server"
args = ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
```

For **Claude Code**, add to `~/.claude.json`:

```json
"sylvode": {
  "type": "stdio",
  "command": "/path/to/mcp-server",
  "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
}
```

**MCP config path** (`mcp_config_path`):

For the `claude-code` executor, a non-global MCP configuration can be given per agent:

```toml
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
```

This adds `--mcp-config /etc/sylvode-webhook/mcp-config.json` to the `claude` command. For `codex` and `opencode` it only turns on the MCP instructions.

**MCP callbacks:** `callback = "mcp"` needs the MCP server's HTTP transport (`transport = "http"`); its JSON-RPC endpoint is `POST /mcp/rpc` on `bind_addr` (default `127.0.0.1:8090`). Every request on that transport must carry the caller's own bot token, so set `callback_token` to a workspace bot token (`opr_...`).

**Environment variables** (`env_vars`):

Extra variables for the executor subprocess, for example a proxy. They are not a way to configure the Sylvode MCP server.

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```
