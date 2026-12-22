# Sylvode Webhook

Sylvode Webhook is a webhook receiver and agent dispatcher for [Sylvode](https://github.com/sylvode/sylvode). It receives webhook deliveries from a Sylvode deployment, keeps only the ones addressed to a bot, and routes each of them to one configured agent for processing.

> Sylvode Webhook was renamed together with Sylvode. The old executable, image and signature header names keep working throughout 1.x; see the [migration guide](/en/sylvode/getting-started/migrating-from-openpr).

## What It Does

When an event occurs in Sylvode (for example an issue is assigned to a bot user, or a bot user is mentioned in a comment), the Sylvode API sends a signed webhook `POST` to this service. Sylvode Webhook then:

1. **Verifies the request** -- an HMAC-SHA256 signature over the raw body, checked against the configured secrets
2. **Filters events** -- only bot tasks are processed: payloads with `bot_context.is_bot_task = true` and a `bot_name` or `bot_id`, or worker AI-task envelopes that carry `task_id` and `ai_participant_id`. Everything else is answered with `{"status":"ignored","reason":"not_bot_task"}`
3. **Selects an agent** -- by agent `id` or `name`, then by agent type, optionally constrained by per-agent `[agents.route]` rules
4. **Dispatches** -- runs the agent's action (send a message, run a command, forward the payload, start an AI coding CLI) and returns the result in the HTTP response

## Architecture Overview

```
Sylvode API
    |
    | POST /webhook (X-Webhook-Signature: sha256=<hex>)
    v
+-------------------+
| sylvode-webhook   |
|                   |
| Signature verify  |
| Bot-task filter   |
| Agent selection   |
+-------------------+
    |          |          |          |          |
    v          v          v          v          v
 openclaw   sylvode    webhook    custom     cli agent
 (command)  (Signal    (HTTP      (command)  (codex /
            API or     forward)              claude-code /
            command)                         opencode)
```

## Key Features

- **HMAC-SHA256 signature verification** on incoming webhooks; several secrets can be configured for rotation
- **Bot-task filtering** -- events not addressed to a bot are acknowledged and ignored
- **5 agent types** -- `openclaw`, `sylvode`, `webhook`, `custom`, `cli`
- **Route constraints** -- restrict an agent to given bot names or ids, bot agent types, project types, trigger kinds, events or form keys
- **Message templates** with placeholders for the message-based agents
- **State callbacks** -- CLI agents can report a task's start and outcome back to Sylvode and set the issue state, through the Sylvode MCP server or a plain HTTP endpoint
- **WSS tunnel** -- an outbound WebSocket connection to a control plane that pushes tasks to the CLI agent
- **MCP closed-loop automation** -- AI coding agents read the issue and write results back through Sylvode MCP tools
- **Per-agent environment variables** for CLI executors (`[agents.cli.env_vars]`)
- **Safety-first defaults** -- the tunnel, CLI and callback paths are off unless enabled with feature flags, and `SYLVODE_WEBHOOK_SAFE_MODE` forces all three off

## Supported Agent Types

| Type | Purpose | Mechanism |
|------|---------|-----------|
| `openclaw` | Send notifications through the OpenClaw CLI (for example Signal or Telegram) | Subprocess |
| `sylvode` | Send messages through an Sylvode Signal API daemon or a CLI command | HTTP API / subprocess |
| `webhook` | Forward the event payload to an HTTP endpoint, optionally signed | HTTP POST |
| `custom` | Run a command with the rendered message as its last argument | Subprocess |
| `cli` | Run an AI coding agent (`codex`, `claude-code`, `opencode`) on the issue | Subprocess, in the background |

## Quick Links

- [Installation](getting-started/installation.md)
- [Quick Start](getting-started/quickstart.md)
- [Agent Types](agents/index.md)
- [Executor Reference](agents/executors.md)
- [WSS Tunnel](tunnel/index.md)
- [Configuration Reference](configuration/index.md)
- [Troubleshooting](troubleshooting/index.md)

## Repository

Source code: [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)

License: MIT OR Apache-2.0
