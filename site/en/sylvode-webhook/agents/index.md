# Agent Types

Agents are the dispatch units of Sylvode Webhook. Each agent defines how to handle a bot task. You can configure several agents in one deployment; each bot task is dispatched to exactly one of them, chosen from the `bot_context` (or worker AI-task envelope) in the payload and from the agents' optional route constraints.

## Overview

| Type | Use Case | Requires Feature Flag |
|------|----------|----------------------|
| `openclaw` | Send notifications through the OpenClaw CLI (for example Signal or Telegram) | No |
| `sylvode` | Send messages through an Sylvode Signal API daemon or CLI | No |
| `webhook` | Forward events to an HTTP endpoint | No |
| `custom` | Run a command with the rendered message as its last argument | No |
| `cli` | Run AI coding agents (`codex`, `claude-code`, `opencode`) | Yes (`cli_enabled`) |

## Agent Configuration Structure

Every agent has these common fields:

```toml
[[agents]]
id = "unique-id"              # Matched exactly against the bot key
name = "Human-Readable Name"  # Matched against the bot key ignoring ASCII case; also used in logs
agent_type = "openclaw"       # One of: openclaw, sylvode, webhook, custom, cli
message_template = "..."      # Optional: message format for openclaw, sylvode and custom
```

Then, depending on `agent_type`, you provide the type-specific configuration block:

- `[agents.openclaw]` for openclaw agents
- `[agents.sylvode]` for sylvode agents
- `[agents.webhook]` for webhook agents
- `[agents.custom]` for custom agents
- `[agents.cli]` for cli agents

If the block is missing, the dispatch result is `missing <type> config`. An unknown `agent_type` is not rejected at startup; dispatching to it returns `unknown agent type: <type>`.

An agent can also have an optional `[agents.route]` table; see [Route Constraints](#route-constraints).

## Message Templates {#message-templates}

`message_template` is used by the `openclaw`, `sylvode` and `custom` agents. The `webhook` agent forwards the payload itself and ignores it; the `cli` agent uses `prompt_template` instead (see [Executor Reference](executors.md#cli)).

Placeholders are replaced with values from the payload. The first source that holds a non-empty value is used; the table lists the main source for a Sylvode webhook delivery first:

| Placeholder | Source | If missing | Example |
|-------------|--------|------------|---------|
| `{event}` | `event`, then `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type`, `task_type` | `unknown` | `issue.updated` |
| `{title}` | `data.issue.title`, then `payload.issue_title`, `issue_title`, `title` | `untitled` | `Fix login bug` |
| `{key}` | `data.issue.key`, then `payload.issue_key`, `issue_key` | empty | `PROJ-42` |
| `{issue_id}` | `data.issue.id`, then `payload.issue_id`, `issue_id`, or `reference_id` when `reference_type` is `work_item` | empty | `42` |
| `{reason}` | `bot_context.trigger_reason`, then `trigger_kind`, `payload.trigger`, `task_type` | `unknown` | `assigned` |
| `{actor}` | `actor.name` | `unknown` | `alice` |
| `{project}` | `project.name` | empty | `backend` |
| `{project_id}` | `project_id`, `payload.project_id`, `payload.envelope.project_id` (or its `metadata` / `payload`), then `project.id` | empty | `0b6c...` |
| `{workspace}` | `workspace.name` | empty | `Acme` |
| `{state}` | `data.issue.state`, then `payload.issue_state`, `issue_state` | empty | `todo` |
| `{priority}` | `data.issue.priority`, then `payload.issue_priority`, `issue_priority` | empty | `high` |
| `{form_id}`, `{form_key}`, `{record_id}` | `form_id` / `form_key` / `record_id` at the top level, under `payload`, `metadata`, or `payload.envelope` | empty | `order` |
| `{url}` | derived: `issue/` followed by the issue id | `issue/` | `issue/42` |

The Sylvode API sends `trigger_reason` values `created`, `status_changed`, `mentioned`, `completed`, `failed` and `assigned`.

**Always set `message_template`.** When it is omitted, the built-in default in the current release is the literal text below, whose markers are not replaced with payload values:

```
[TPL_PROJECT] TPL_EVENT: TPL_KEY TPL_TITLE
TPL_ACTOR | Trigger: TPL_REASON
```

A template equivalent to the intended default is:

```toml
message_template = "[{project}] {event}: {key} {title}\n{actor} | Trigger: {reason}"
```

With the issue delivery used in the [Quick Start](../getting-started/quickstart.md), that template renders as:

```
[backend] issue.updated: PROJ-42 Fix login bug
alice | Trigger: unknown
```

## Agent Matching Logic {#agent-matching-logic}

A request is a bot task when either:

- `bot_context.is_bot_task` is `true` and `bot_context` has a non-empty `bot_name` or `bot_id` -- the **bot key** is `bot_name`, or `bot_id` when there is no name; or
- the payload is a worker AI-task envelope with non-empty `task_id` and `ai_participant_id` -- the bot key (and bot id) is `ai_participant_id`, and the agent type comes from `agent_type`, `ai_participant_agent_type`, `payload.bot_agent_type` or `payload.agent_type`.

Anything else is answered with `{"status":"ignored","reason":"not_bot_task"}`.

The service then picks the first agent, in configuration order, that matches in this sequence:

1. **By identity** -- `id` equals the bot key exactly, or `name` equals it ignoring ASCII case
2. **By type** -- `agent_type` equals the bot agent type (`bot_context.bot_agent_type`) exactly
3. **By route** -- the agent has an `[agents.route]` table

In every step an agent that has an `[agents.route]` table is only eligible when its route matches; an agent without one is never excluded by routing. When nothing matches, the response is:

```json
{"bot_key":"Unknown Bot","route":{"agent_type":"cli","bot_id":null,"bot_key":"Unknown Bot","bot_name":"Unknown Bot","event":"issue.assigned","form_key":null,"project_type":null,"trigger_kind":null},"status":"no_agent"}
```

For a delivery from the Sylvode API, the bot key is the bot user's name and the bot agent type is that user's agent type (`custom` when none is set). So the simplest setup is an agent whose `name` is the bot user's name.

## Route Constraints {#route-constraints}

`[agents.route]` restricts when an agent may be selected. Each list is optional; an empty or omitted list means no constraint on that dimension. A non-empty list matches when the value read from the payload is present and equals one of the entries, ignoring ASCII case and surrounding whitespace.

| Key | Matches |
|-----|---------|
| `bot_names` | The bot name (or the bot key when there is no name) |
| `bot_ids` | The bot id (or the bot key when there is no id) |
| `bot_agent_types` | `bot_context.bot_agent_type` (or the envelope's agent type) |
| `project_types` | `bot_context.project_type`, then `project_type` / `type_key` at the top level, under `payload` or `payload.envelope`, under `project`, or under `data.project` |
| `trigger_kinds` | `bot_context.trigger_kind`, then `bot_context.trigger_reason`, then `trigger_kind`, `payload.trigger_kind`, `payload.trigger`, `task_type` |
| `events` | `event`, then `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type` |
| `form_keys` | `form_key` at the top level, under `payload`, `metadata` or `payload.envelope`, or the part after `form.` in `payload.envelope.aggregate.type` |

`bot_names` and `bot_ids` act together: when either is set, the agent matches if the name is in `bot_names` **or** the id is in `bot_ids`. All other dimensions must match at the same time.

For a Sylvode webhook delivery, `trigger_kinds` matches the `trigger_reason` values listed above, and `events` matches the subscribed event name. The delivery's `project` object carries only `id`, `name` and `key`, so `project_types` and `form_keys` only match payloads that carry those fields.

The `route` object in every `dispatched` and `no_agent` response shows the values that were read, which helps when writing constraints.

## Multi-Agent Example

```toml
# Agent 1: notification through OpenClaw
[[agents]]
id = "notify-tg"
name = "Telegram Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "telegram"
target = "@my-channel"

# Agent 2: forward comment mentions of any webhook-type bot
[[agents]]
id = "notify-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"

[agents.route]
bot_agent_types = ["webhook"]
trigger_kinds = ["mentioned"]

# Agent 3: AI coding agent, selected by the bot user name "Code Agent"
# (needs cli_enabled = true under [features])
[[agents]]
id = "coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 600
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
skip_callback_state = true  # The AI updates state via MCP directly
```

In this setup Sylvode routes a task to an agent through the bot user it targets: the bot user's name selects the agent by identity, and the bot user's agent type and the trigger select it by type or route.

## Next Steps

- [Executor Reference](executors.md) -- detailed documentation for each executor type
- [Configuration Reference](../configuration/index.md) -- full TOML schema
