# 실행기 레퍼런스

이 페이지는 5가지 실행기 타입 모두를 설정 필드, 동작, 예제와 함께 상세하게 설명합니다.

어떤 실행기도 셸을 거치지 않습니다. 모든 명령은 인수와 함께 직접 실행되므로 `command`에는 단일 실행 파일(경로 또는 서비스의 `PATH`에서 찾을 수 있는 이름)만 지정해야 하며, 추가 인수나 셸 구문을 넣을 수 없습니다.

## openclaw

OpenClaw CLI를 통해 메시징 플랫폼(예: Signal 또는 Telegram)으로 알림을 전송합니다.

**동작 방식:** `{command} --channel {channel} --target {target} --message {message}`를 실행합니다. 여기서 `{message}`는 렌더링된 [`message_template`](index.md#message-templates)입니다. 서브프로세스는 `runtime.http_timeout_secs`와 60초 중 더 큰 값이 지나면 타임아웃됩니다.

**설정:**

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

**필드:**

| 필드 | 필수 | 설명 |
|------|------|------|
| `command` | 예 | OpenClaw 실행 파일 |
| `channel` | 예 | `--channel`의 값으로, 그대로 전달됨 |
| `target` | 예 | `--target`의 값 (전화번호, 그룹 ID 등) |

**결과:** 종료 코드가 0이면 `ok: <stdout>`, 0이 아니면 `error: <stderr>`, 프로세스를 시작할 수 없거나 타임아웃되면 `exec_error: <reason>`입니다.

---

## sylvode

Sylvode 메시징 인프라를 통해 메시지를 전송합니다. HTTP API(Signal 데몬)와 CLI 명령의 두 가지 모드를 지원합니다. `signal_api`가 설정되어 있으면 이를 사용하고 `command`는 무시합니다.

**모드 1: Signal API**

Signal 데몬 HTTP API로 JSON POST를 전송합니다:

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

Signal API로 전송되는 HTTP 요청(타임아웃 `runtime.http_timeout_secs`):

```
POST {signal_api}/api/v1/send/{account}
Content-Type: application/json

{
  "recipients": ["{target}"],
  "message": "..."
}
```

`signal_api` 끝의 `/`는 제거되며, `account`가 없으면 해당 경로 세그먼트는 비어 있게 됩니다.

**모드 2: CLI 명령**

`signal_api`가 설정되지 않은 경우에 사용됩니다. `openclaw`와 같은 타임아웃 규칙으로 `{command} --channel {channel} --target {target} --message {message}`를 실행합니다:

```toml
[agents.sylvode]
command = "/usr/local/bin/sylvode-send"
channel = "signal"
target = "+0987654321"
```

**필드:**

| 필드 | 필수 | 설명 |
|------|------|------|
| `signal_api` | 아니오 | Signal 데몬 HTTP API 기본 URL |
| `account` | 아니오 | 발신자 계정 (`signal_api`와 함께 사용) |
| `target` | 예 | 수신자 전화번호 또는 UUID |
| `channel` | 아니오 | CLI 모드에서 `--channel`의 값 (기본값: `signal`) |
| `command` | 아니오 | `signal_api`가 설정되지 않은 경우 사용하는 실행 파일 |

`signal_api`와 `command`가 모두 설정되지 않으면 디스패치 결과는 `sylvode config needs either signal_api or command`입니다.

**결과:** 성공 시 `ok`, API 응답이 2xx가 아니면 `error: <status> <body>`, 요청이 실패하거나 종료 코드가 0이 아니면 `error: <reason>`, 명령을 시작할 수 없거나 타임아웃되면 `exec_error: <reason>`입니다.

---

## webhook

웹훅 페이로드를 HTTP 엔드포인트로 전달합니다. 다른 웹훅 수신기나 커스텀 API로 체이닝할 때 유용합니다.

**동작 방식:** 파싱된 페이로드를 본문으로 하여 설정된 URL로 JSON `POST`를 전송합니다(타임아웃 `runtime.http_timeout_secs`). 본문은 다시 직렬화되므로 수신된 전달과 같은 JSON을 담지만 바이트까지 같다고 보장되지는 않습니다(객체 키가 알파벳 순서로 출력됨). `message_template`은 사용하지 않습니다. 요청은 재시도하지 않습니다.

```toml
[[agents]]
id = "hook-forward"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-signing-secret"  # Optional: sign outbound requests
```

**필드:**

| 필드 | 필수 | 설명 |
|------|------|------|
| `url` | 예 | 대상 URL |
| `secret` | 아니오 | 아웃바운드 서명용 HMAC-SHA256 시크릿 |

`secret`이 설정되면 요청에 `X-Webhook-Signature: sha256=<hex>`가 포함됩니다. 이는 실제로 전송되는 본문 그대로에 대한 HMAC-SHA256이므로 수신 측에서 검증할 수 있습니다.

**결과:** 대상의 HTTP 상태를 담은 `webhook: <status>`(예: `webhook: 200 OK`, `4xx`와 `5xx`를 포함한 모든 상태가 이렇게 보고됨) 또는 요청을 보낼 수 없을 때 `webhook_error: <reason>`입니다.

---

## custom

렌더링된 메시지를 마지막 인수로 하여 명령을 실행합니다. 커스텀 통합, 로깅, 외부 스크립트 트리거에 유용합니다.

**동작 방식:** `{command} {args...} {message}`를 실행합니다. 여기서 `{message}`는 렌더링된 [`message_template`](index.md#message-templates)이며, 셸 인용이나 이스케이프 없이 하나의 인수로 전달됩니다. `args`의 항목은 문자 그대로 전달되며, 그 안의 플레이스홀더는 치환되지 않습니다. 타임아웃 규칙은 `openclaw`와 같습니다.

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

**필드:**

| 필드 | 필수 | 설명 |
|------|------|------|
| `command` | 예 | 실행할 실행 파일 |
| `args` | 아니오 | 메시지 앞에 놓이는 인수 |

**결과:** 종료 코드와 관계없이 명령의 stdout이며, 시작할 수 없거나 타임아웃되면 `custom_error: <reason>`입니다.

**보안 참고:** 명령은 서비스의 권한으로 실행되며, 페이로드에서 가져온 텍스트를 인수로 받습니다. 실행 파일이 신뢰할 수 있는 것이고 그 입력을 안전하게 처리하는지 확인하세요.

---

## cli {#cli}

이슈에 대해 AI 코딩 에이전트를 실행합니다. 자동화된 코드 변경과 이슈 해결을 위해 설계된, 가장 강력한 실행기 타입입니다.

**요구 사항:** `features.cli_enabled = true`. `SYLVODE_WEBHOOK_SAFE_MODE`가 켜져 있으면 차단되며, 이때 결과는 `cli disabled by feature flag or safe mode`입니다.

**지원 실행기 (화이트리스트):**

| 실행기 | 바이너리 | 명령 |
|--------|----------|------|
| `codex` | `codex` | `codex exec --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check <prompt>` |
| `claude-code` | `claude` | `claude -p <prompt> --permission-mode bypassPermissions [--mcp-config <mcp_config_path>]` |
| `opencode` | `opencode` | `opencode run <prompt>` |

그 밖의 실행기는 `executor not allowed: <name>`으로 거부됩니다. 프롬프트는 하나의 인수로 전달됩니다. 프로세스는 stdin이 닫힌 상태로 `workdir`(또는 서비스의 작업 디렉토리)에서 실행되며, 환경에 `env_vars`가 추가되고 `CLAUDECODE` / `CLAUDE_CODE_ENTRYPOINT`는 제거됩니다. 이 명령들은 에이전트 자체의 승인 프롬프트와 샌드박스를 건너뛰므로, `workdir`을 변경해도 되는 계정으로 서비스를 실행하세요.

**실행:** `POST /webhook`으로 들어온 전달의 경우 에이전트는 백그라운드에서 시작되고, HTTP 응답은 다음과 같은 결과와 함께 즉시 반환됩니다:

```
cli agent spawned in background run_id=run-1791211547677 issue_id=42 executor=codex
```

실행은 `success`(종료 코드 0), `failed`(종료 코드가 0이 아니거나 프로세스를 시작할 수 없음), `timeout`(`timeout_secs` 이후에도 실행 중이어서 프로세스가 강제 종료됨) 중 하나로 끝납니다. 결과는 `CLI agent completed` 또는 `CLI agent failed`로 로그에 기록되며, 활성화된 경우 콜백으로 보고됩니다. `runtime.cli_max_concurrency`는 [터널](../tunnel/index.md)을 통해 들어온 태스크만 제한합니다.

**설정:**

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

**필드:**

| 필드 | 필수 | 기본값 | 설명 |
|------|------|--------|------|
| `executor` | 예 | -- | `codex`, `claude-code` 또는 `opencode` |
| `workdir` | 아니오 | 서비스 작업 디렉토리 | 프로세스의 작업 디렉토리 |
| `timeout_secs` | 아니오 | `900` | 프로세스 타임아웃(초) |
| `max_output_chars` | 아니오 | `12000` | stdout과 stderr 각각의 끝에서 보존하는 문자 수 |
| `prompt_template` | 아니오 | 아래 참조 | CLI 도구에 전달되는 프롬프트 |
| `update_state_on_start` | 아니오 | -- | 시작 콜백과 함께 전송되는 이슈 상태 |
| `update_state_on_success` | 아니오 | -- | 성공 콜백과 함께 전송되는 이슈 상태 |
| `update_state_on_fail` | 아니오 | -- | 실패 또는 타임아웃 콜백과 함께 전송되는 이슈 상태 |
| `callback` | 아니오 | `mcp` | 콜백 모드 (`mcp` 또는 `api`) |
| `callback_url` | 아니오 | -- | 콜백 URL. 없으면 콜백을 보내지 않음 |
| `callback_token` | 아니오 | -- | 콜백용 Bearer 토큰 |
| `skip_callback_state` | 아니오 | `false` | 콜백에 상태를 절대 포함하지 않음 (AI가 MCP로 상태를 관리) |
| `mcp_instructions` | 아니오 | 내장 | 프롬프트에 덧붙이는 MCP 지침 |
| `mcp_config_path` | 아니오 | -- | `--mcp-config`로 `claude-code`에 전달되는 MCP 설정 파일 |
| `env_vars` | 아니오 | `{}` | 실행기 서브프로세스용 추가 환경 변수 |

**프롬프트 템플릿 플레이스홀더:**

| 플레이스홀더 | 출처 | 없을 때 |
|--------------|------|---------|
| `{issue_id}` | `data.issue.id`, 그다음 `payload.issue_id`, `issue_id`, 또는 `reference_type`이 `work_item`일 때 `reference_id` | `unknown` |
| `{title}` | `data.issue.title`, 그다음 `payload.issue_title`, `issue_title`, `title` | `untitled` |
| `{reason}` | `bot_context.trigger_reason`, 그다음 `trigger_kind`, `payload.trigger`, `task_type` | `unknown` |
| `{event}` | `event`, 그다음 [메시지 템플릿](index.md#message-templates)에 나열된 다른 이벤트 출처 | `unknown` |
| `{project_id}` | `project_id` 출처, 그다음 `project.id` | `<project_id>` |
| `{form_id}`, `{form_key}`, `{record_id}` | 페이로드의 폼 필드 | `<form_id>`, `<form_key>`, `<record_id>` |

`{key}`나 `{actor}` 같은 다른 메시지 플레이스홀더는 프롬프트에서 치환되지 않습니다. **`prompt_template`은 항상 설정하세요:** 생략하면 현재 릴리스의 내장 기본값은 `Fix issue ISSUE_ID: TITLE` / `Context: REASON`이라는 문자 그대로의 텍스트이며, 그 안의 마커는 치환되지 않습니다.

**콜백:**

콜백은 `features.callback_enabled = true`이고 `callback_url`이 설정된 경우에만 전송되며, 그렇지 않으면 아무 메시지 없이 건너뜁니다. 실패한 콜백은 로그에 기록되며(`start callback failed: ...` 또는 `final callback failed: ...`) 실행에는 영향을 주지 않습니다. 요청에는 `runtime.http_timeout_secs`가 적용됩니다.

`callback = "mcp"`인 경우 각 콜백은 `Authorization: Bearer <callback_token>`과 함께 `callback_url`로 전송되는 하나 이상의 JSON-RPC 2.0 `tools/call` 요청입니다:

- **시작:** `work_item_id`와 `state`를 담은 `work_items.update` (시작 상태가 설정된 경우에만)
- **결과:** `work_item_id`와 실행 보고서를 `content`로 담은 `comments.create`, 이어서 적용할 상태가 있으면 `work_items.update`

실제 실행에서 캡처한 시작 콜백:

```json
{"id":1,"jsonrpc":"2.0","method":"tools/call","params":{"arguments":{"state":"in_progress","work_item_id":"42"},"name":"work_items.update"}}
```

댓글 내용은 다음과 같습니다:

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

2xx가 아닌 응답, JSON-RPC `error`, 또는 `isError: true`인 도구 결과는 실패한 콜백으로 간주됩니다(JSON과 SSE `data:` 응답 본문을 모두 읽습니다).

`callback = "api"`인 경우 서비스는 `Authorization: Bearer <callback_token>`과 헤더 `X-Sylvode-MCP-Surface: cli` 및 `X-OpenPR-MCP-Surface: cli`(이전 헤더로, 1.x 전체 기간 동안 같은 값으로 전송됨)를 붙여 `callback_url`로 JSON 객체를 전송합니다. 실제 결과 콜백:

```json
{"issue_id":"42","run_id":"run-1791211547677","executor":"codex","status":"failed","summary":"cli execution failed","exit_code":1,"duration_ms":2,"stdout_tail":"fake codex stdout\n","stderr_tail":"fake codex stderr\n","state":"todo"}
```

시작 콜백은 `"status":"started"`, `"summary":"task started"`, `exit_code` `null`, 빈 tail 값을 가집니다. `{"code": <non-zero>, "message": ...}` 형태의 응답 본문은 실패한 콜백으로 간주됩니다.

**상태 전환 라이프사이클:**

`POST /webhook`으로 들어온 태스크의 경우:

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

이 경로에서는 실행이 성공하면 콜백을 보내지 않으므로 `update_state_on_success`가 적용되지 않습니다. 에이전트가 직접(예: MCP를 통해) 성공을 보고해야 합니다. [터널](../tunnel/index.md)을 통해 들어온 태스크는 모든 결과에 대해 결과 콜백을 보내며, 성공 시에는 `update_state_on_success`를 사용합니다.

`skip_callback_state = true`이면 어떤 콜백도 상태를 담지 않습니다. 시작 콜백은 전송되지 않고, 웹훅 경로의 실행은 결과 콜백을 전혀 보내지 않으며, 터널 실행은 상태 없이 결과 콜백만 보냅니다.

---

### MCP 폐루프 자동화 {#mcp-closed-loop-automation}

AI 에이전트가 Sylvode MCP 도구를 사용할 수 있으면 이슈의 전체 컨텍스트를 읽고, 문제를 수정하고, 결과를 직접 기록하여 폐루프를 형성할 수 있습니다.

**동작 방식:**

1. sylvode-webhook이 봇 태스크 웹훅 이벤트를 수신합니다
2. `prompt_template`으로 프롬프트를 만들고 MCP 지침(기본 또는 커스텀)을 덧붙입니다
3. CLI 실행기가 자체 MCP 클라이언트 설정으로 실행됩니다(`claude-code`의 경우 선택적으로 `mcp_config_path` 사용)
4. AI 에이전트가 MCP 도구로 이슈 상세 정보를 읽고, 코드를 변경하고, 댓글을 게시하고, 상태를 업데이트합니다
5. `skip_callback_state = true`이면 콜백이 이슈 상태를 설정하지 않으므로 에이전트와 충돌하지 않습니다

**지침이 덧붙여지는 경우:** `mcp_instructions`, `mcp_config_path` 또는 비어 있지 않은 `env_vars`가 설정된 경우입니다. 기본 지침은 다음과 같습니다:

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

폼 이벤트(폼 키나 폼 id가 있는 페이로드, 또는 `form.`나 `print_job.`로 시작하는 이벤트)의 경우 대신 `forms.get`, `form_records.get`, `events.tail`을 사용하는 폼 중심 기본값이 사용되며, "Universal Form Context" 섹션이 추가됩니다. 페이로드에 프로젝트 id가 있으면(Sylvode 전달에는 항상 `project.id`가 포함됨) 에이전트에게 먼저 `context.get_project`를 호출하도록 요청하는 "Project MCP Context" 섹션이 추가됩니다.

`mcp_instructions`로 기본값을 대체할 수 있으며, 그 안에서 `{issue_id}`, `{project_id}`, `{form_id}`, `{form_key}`, `{record_id}`, `{event}`가 치환됩니다.

**MCP 설정:**

Sylvode MCP 서버는 API URL, 봇 토큰, 워크스페이스를 환경 변수가 아니라 자체 설정 파일의 `[mcp]` 섹션(`api_url`, `bot_token`, `workspace_id`, `transport`, `bind_addr`)에서 읽습니다. 에이전트의 MCP 클라이언트가 절대 경로로 이를 가리키도록 설정하세요. [Sylvode 저장소](https://github.com/sylvode/sylvode)의 `config/sylvode.example.toml`을 참고하세요.

**Codex**의 경우 `~/.codex/config.toml`에 추가합니다:

```toml
[mcp_servers.sylvode]
type = "stdio"
command = "/path/to/mcp-server"
args = ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
```

**Claude Code**의 경우 `~/.claude.json`에 추가합니다:

```json
"sylvode": {
  "type": "stdio",
  "command": "/path/to/mcp-server",
  "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
}
```

**MCP 설정 경로** (`mcp_config_path`):

`claude-code` 실행기에서는 에이전트별로 전역이 아닌 MCP 설정을 지정할 수 있습니다:

```toml
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
```

이렇게 하면 `claude` 명령에 `--mcp-config /etc/sylvode-webhook/mcp-config.json`이 추가됩니다. `codex`와 `opencode`에서는 MCP 지침만 켭니다.

**MCP 콜백:** `callback = "mcp"`에는 MCP 서버의 HTTP 트랜스포트(`transport = "http"`)가 필요하며, 그 JSON-RPC 엔드포인트는 `bind_addr`(기본값 `127.0.0.1:8090`)의 `POST /mcp/rpc`입니다. 이 트랜스포트의 모든 요청에는 호출자 자신의 봇 토큰이 있어야 하므로 `callback_token`을 워크스페이스 봇 토큰(`opr_...`)으로 설정하세요.

**환경 변수** (`env_vars`):

실행기 서브프로세스용 추가 변수입니다(예: 프록시). Sylvode MCP 서버를 설정하는 수단이 아닙니다.

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```
