# Troubleshooting

## Common Issues

### Service Does Not Start

**Symptom:** The process exits right after starting, with an `ERROR` line on stdout.

**Causes:**

1. **Config file not found or invalid.** The log reads `failed to load config from <path>: ...`. Without an argument the service reads `config.toml` in the current working directory. Both `[server]` (with `listen`) and `[security]` must be present; a missing section is reported as, for example, ``missing field `security` ``.
2. **Port in use.** The log reads `failed to bind <address>: ...`.
3. **Conflicting safe-mode variables.** `SYLVODE_WEBHOOK_SAFE_MODE` and the legacy `OPENPR_WEBHOOK_SAFE_MODE` are both set and disagree; set only `SYLVODE_WEBHOOK_SAFE_MODE`.
4. **Conflicting `RUST_LOG` directives.** A legacy `openpr_webhook=...` directive and a `sylvode_webhook=...` directive with a different level; this is reported on stderr as `error: RUST_LOG directive ... disagree; use only sylvode_webhook directives`.

### 401 Unauthorized on Webhook POST

**Symptom:** Webhook requests return HTTP 401 with an empty body.

**Causes:**

1. **Missing signature header.** With `allow_unsigned = false` the request must carry `X-Webhook-Signature`, `X-Sylvode-Signature` or the legacy `X-OpenPR-Signature`, with the value `sha256=<hex-digest>` (the prefix is optional).

2. **Wrong secret.** The HMAC-SHA256 digest must match one of the secrets in `security.webhook_secrets`. Check that the Sylvode webhook's secret and the receiving side use the same string.

3. **Body mismatch.** The signature is computed over the raw request body. If a proxy or middleware modifies the body (for example re-encoding JSON), the signature no longer matches.

4. **Disagreeing signature headers.** When several signature headers are present, they must all carry the same signature; otherwise the request is refused even if one is valid. A non-ASCII value is refused too.

The log shows `Invalid webhook signature` for causes 1-3 and `Refused webhook signature headers: ...` for cause 4 (both `WARN`).

**Debug:**

```bash
# Compute the expected signature for a body
printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"

# Temporarily allow unsigned requests for testing
# (config.toml)
[security]
allow_unsigned = true
```

### 400 Bad Request

**Symptom:** A correctly signed request returns HTTP 400 with an empty body.

**Cause:** The body is not valid JSON.

### Event is Ignored (not_bot_task)

**Symptom:** The response is `{"reason":"not_bot_task","status":"ignored"}`.

**Cause:** The payload is not a bot task. Sylvode Webhook only processes payloads whose `bot_context` has `is_bot_task = true` and a non-empty `bot_name` or `bot_id`, or worker AI-task envelopes with `task_id` and `ai_participant_id`.

**Fix:** The Sylvode API fills `bot_context` only when the webhook has a bot user (`bot_user_id`) and the event's issue is assigned to that bot user, or, for `comment.created`, when the comment mentions it. Other deliveries carry `"bot_context": null`. A bot task looks like this:

```json
{
  "event": "issue.assigned",
  "bot_context": {
    "is_bot_task": true,
    "bot_id": "...",
    "bot_name": "Code Agent",
    "bot_agent_type": "cli",
    "trigger_reason": "assigned",
    "webhook_id": "..."
  },
  "data": { ... }
}
```

With `RUST_LOG=sylvode_webhook=debug` each ignored event is logged as `Webhook event dropped: is_bot_task=false`.

### No Agent Found

**Symptom:** The response is `{"bot_key":"...","route":{...},"status":"no_agent"}`.

**Cause:** No configured agent matches the bot key (`bot_name`, or `bot_id` when there is no name), the bot agent type, or a route.

**Fix:**

1. Check that an agent's `id` equals the bot key exactly, or its `name` equals it ignoring ASCII case
2. Check that an agent's `agent_type` equals `bot_agent_type` exactly
3. Check the `[agents.route]` constraints of the candidate agents against the `route` object in the response; an agent with a route is skipped when any constraint does not match

### CLI Agent Returns "disabled"

**Symptom:** The result is `"cli disabled by feature flag or safe mode"`.

**Causes:**

1. `features.cli_enabled` is not set to `true`
2. Safe mode is on (`SYLVODE_WEBHOOK_SAFE_MODE` or the legacy `OPENPR_WEBHOOK_SAFE_MODE` is `1`, `true`, `yes` or `on`)

**Fix:**

```toml
[features]
cli_enabled = true
```

And verify safe mode is not active:

```bash
echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
# Should be empty, or values other than 1/true/yes/on
```

### CLI Executor "not allowed"

**Symptom:** The run fails with `executor not allowed: <name>` (logged as `CLI agent failed`, and reported as `stderr_tail` in a failure callback).

**Cause:** The `executor` field of the CLI agent is not in the whitelist.

**Allowed executors:**
- `codex`
- `claude-code`
- `opencode`

Any other value is rejected for security reasons.

### CLI Agent Gets a Literal Prompt or Message

**Symptom:** The AI agent receives `Fix issue ISSUE_ID: TITLE`, or a notification reads `[TPL_PROJECT] TPL_EVENT: ...`.

**Cause:** `prompt_template` or `message_template` is not set, and the built-in defaults of the current release are not filled in.

**Fix:** Set them explicitly, for example `prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"`. See [Message Templates](../agents/index.md#message-templates).

### Tunnel Does Not Start

**Symptom:** The startup log shows `tunnel subsystem disabled (feature flag or safe mode)`, or `tunnel enabled but url is missing` (or `agent_id` / `auth_token`), and no connection is attempted.

**Fix:** Set both `features.tunnel_enabled = true` and `tunnel.enabled = true`, make sure safe mode is off, and set `tunnel.url`, `tunnel.agent_id` and `tunnel.auth_token`. A missing field stops the tunnel until the service is restarted.

### Tunnel Fails to Connect

**Symptom:** Logs show `tunnel connect failed: ...` repeatedly.

**Causes:**

1. **Network issue.** Verify the control plane server is reachable.
2. **Auth failure.** Check that `tunnel.auth_token` is correct.
3. **TLS problem.** For `wss://`, the server certificate must be valid.

A URL that does not start with `ws://` or `wss://` is logged instead as `tunnel url must start with ws:// or wss://: <url>`.

**Debug:**

```bash
# Test WebSocket connectivity manually (requires wscat)
wscat -c wss://control.example.com/ws -H "Authorization: Bearer your-token"
```

### Tunnel Keeps Reconnecting

**Symptom:** Logs show `tunnel disconnected, reconnecting in Ns` in a loop.

**Normal behavior:** The tunnel reconnects with exponential backoff (up to `tunnel_reconnect_backoff_max_secs`). Check the control plane logs for the disconnect reason.

**Tuning:**

```toml
[tunnel]
reconnect_secs = 3        # Base retry interval
heartbeat_secs = 20       # Keep-alive interval

[runtime]
tunnel_reconnect_backoff_max_secs = 120  # Max backoff
```

### Callback Failures or Missing Callbacks

**Symptom:** Logs show `start callback failed: ...` or `final callback failed: ...`, or no callback arrives at all.

**Causes:**

1. **callback_enabled is false or callback_url is empty.** Callbacks are then skipped without a log line.
2. **Expected a success callback.** For tasks from `POST /webhook`, a successful run sends no callback; only failures and timeouts do. See the [state transition lifecycle](../agents/executors.md#cli).
3. **skip_callback_state is true.** Then no start callback is sent, and webhook-path runs send no result callback.
4. **Invalid callback_url.** Verify the URL is reachable; for `callback = "mcp"` it is the MCP server's `POST /mcp/rpc` endpoint on its HTTP transport.
5. **Auth failure.** Set `callback_token`; the Sylvode MCP server's HTTP transport requires a bot token (`opr_...`) on every request.
6. **Rejected call.** A JSON-RPC `error`, a tool result with `isError: true`, or (in `api` mode) a non-zero `code` in the response is logged as a failed callback.
7. **Timeout.** The default HTTP timeout is 15 seconds. Increase it with `runtime.http_timeout_secs`.

### Sylvode Does Not Deliver to the Service

**Symptom:** Nothing reaches the service, or Sylvode refuses to save the webhook URL.

**Causes:**

1. **Private address.** The Sylvode API checks webhook URLs against private and loopback addresses. To deliver to a host on a private network, list it in `[outbound] allowed_hosts` in the Sylvode configuration (`allow_private = true` disables the check; closed networks only).
2. **Not subscribed.** The webhook must subscribe to the event, and only these events can be subscribed: `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`.
3. **Failed delivery.** Deliveries are not retried. Sylvode records each delivery with its response status and error; list them with `GET /api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries`.

### OpenClaw/Sylvode/Custom Agent Execution Errors

**Symptom:** The result contains `exec_error: ...`, `error: ...` or `custom_error: ...`.

**Causes:**

1. **Binary not found.** Verify the `command` exists and is executable. `command` must be a single executable; a value with spaces such as `openclaw message send` is looked up as one file name and fails.
2. **Permission denied.** The sylvode-webhook process must have execute permission.
3. **Timeout.** These commands are stopped after `runtime.http_timeout_secs` or 60 seconds, whichever is larger.
4. **Non-zero exit code.** For `openclaw` and `sylvode` the result is `error: <stderr>`. A `custom` agent returns its stdout whatever the exit code.

**Debug:**

```bash
# Test the command manually with the same arguments the service uses
/usr/local/bin/openclaw --channel signal --target "+1234567890" --message "test"
```

## Diagnostic Checklist

1. **Check service health:**
   ```bash
   curl http://localhost:9090/health
   # Should return: ok
   ```

2. **Check loaded agents:**
   Look at the startup log for `Loaded N agent(s)`.

3. **Enable debug logging:**
   ```bash
   RUST_LOG=sylvode_webhook=debug ./sylvode-webhook config.toml
   ```

4. **Verify signature manually:**
   ```bash
   printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"
   ```

5. **Test with unsigned requests (development only):**
   ```toml
   [security]
   allow_unsigned = true
   ```

6. **Check safe mode status:**
   ```bash
   # If on, tunnel/cli/callback are force-disabled
   echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
   ```

7. **Check stderr for deprecation notices:** a line starting with `warning: the ... is deprecated` names a legacy name in use and its replacement.

## Log Messages Reference

Log lines are written to stdout in the form `<timestamp>  <LEVEL> sylvode_webhook::<module>: <message>`.

| Log Level | Message | Meaning |
|-----------|---------|---------|
| INFO | `Loaded N agent(s)` | Configuration loaded successfully |
| INFO | `tunnel subsystem disabled (feature flag or safe mode)` | Tunnel not started |
| INFO | `sylvode-webhook listening on ...` | Server starting on the listen address |
| INFO | `Received webhook event: ...` | Signed request parsed |
| INFO | `Dispatching to agent: <name> (<type>)` | Agent selected, dispatching |
| INFO | `CLI agent spawned` / `CLI agent completed` | CLI run started / succeeded |
| INFO | `tunnel connected: ...` | WSS tunnel established |
| INFO | `received SIGTERM, shutting down` / `sylvode-webhook stopped` | Graceful shutdown |
| DEBUG | `Webhook event dropped: is_bot_task=false` | Event was not a bot task |
| WARN | `Invalid webhook signature` | Signature missing or not matching |
| WARN | `Refused webhook signature headers: ...` | Signature headers disagree or are malformed |
| WARN | `No agent for bot task` | No matching agent found |
| WARN | `start callback failed: ...` / `final callback failed: ...` | Callback not accepted |
| WARN | `tunnel enabled but ... is missing` | Tunnel config incomplete; tunnel not started |
| WARN | `tunnel connect failed: ...` | WebSocket connection error |
| WARN | `tunnel disconnected, reconnecting in Ns` | Tunnel connection lost |
| WARN | `tunnel using insecure ws:// transport; prefer wss:// in production` | Not using TLS |
| WARN | `tunnel signature verify failed for msg_id=...` | Inbound envelope rejected |
| ERROR | `failed to load config from ...` | Config missing or invalid |
| ERROR | `failed to bind ...` | Listen address unavailable |
| ERROR | `CLI agent failed` | CLI run failed or timed out |
| ERROR | `tunnel url must start with ws:// or wss://: ...` | Invalid tunnel URL |
| ERROR | `openclaw failed: ...` | OpenClaw command returned non-zero |
