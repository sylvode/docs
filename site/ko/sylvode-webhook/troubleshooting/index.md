# 문제 해결

## 일반적인 문제

### 서비스가 시작되지 않음

**증상:** 프로세스가 시작 직후 stdout에 `ERROR` 줄을 남기고 종료됩니다.

**원인:**

1. **설정 파일이 없거나 잘못됨.** 로그에 `failed to load config from <path>: ...`가 표시됩니다. 인수가 없으면 서비스는 현재 작업 디렉토리의 `config.toml`을 읽습니다. `[server]`(`listen` 포함)와 `[security]`가 모두 있어야 하며, 섹션이 없으면 예를 들어 ``missing field `security` ``로 보고됩니다.
2. **포트가 사용 중.** 로그에 `failed to bind <address>: ...`가 표시됩니다.
3. **세이프 모드 변수 충돌.** `SYLVODE_WEBHOOK_SAFE_MODE`와 이전 이름인 `OPENPR_WEBHOOK_SAFE_MODE`가 모두 설정되어 있고 값이 서로 다릅니다. `SYLVODE_WEBHOOK_SAFE_MODE`만 설정하세요.
4. **`RUST_LOG` 지시어 충돌.** 이전 `openpr_webhook=...` 지시어와 레벨이 다른 `sylvode_webhook=...` 지시어가 함께 있는 경우로, stderr에 `error: RUST_LOG directive ... disagree; use only sylvode_webhook directives`로 보고됩니다.

### 웹훅 POST에서 401 Unauthorized

**증상:** 웹훅 요청이 빈 본문과 함께 HTTP 401을 반환합니다.

**원인:**

1. **서명 헤더 누락.** `allow_unsigned = false`이면 요청에 `X-Webhook-Signature`, `X-Sylvode-Signature` 또는 이전 이름인 `X-OpenPR-Signature`가 `sha256=<hex-digest>` 값으로 포함되어야 합니다(접두사는 선택 사항).

2. **잘못된 시크릿.** HMAC-SHA256 다이제스트가 `security.webhook_secrets`의 시크릿 중 하나와 일치해야 합니다. Sylvode 웹훅의 시크릿과 수신 측이 같은 문자열을 사용하는지 확인하세요.

3. **본문 불일치.** 서명은 원시 요청 본문에 대해 계산됩니다. 프록시나 미들웨어가 본문을 수정하면(예: JSON 재인코딩) 서명이 더 이상 일치하지 않습니다.

4. **서명 헤더 불일치.** 서명 헤더가 여러 개 있으면 모두 같은 서명을 담아야 합니다. 그렇지 않으면 그중 하나가 유효하더라도 요청이 거부됩니다. ASCII가 아닌 값도 거부됩니다.

원인 1-3의 경우 로그에 `Invalid webhook signature`가, 원인 4의 경우 `Refused webhook signature headers: ...`가 표시됩니다(둘 다 `WARN`).

**디버그:**

```bash
# Compute the expected signature for a body
printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"

# Temporarily allow unsigned requests for testing
# (config.toml)
[security]
allow_unsigned = true
```

### 400 Bad Request

**증상:** 올바르게 서명된 요청이 빈 본문과 함께 HTTP 400을 반환합니다.

**원인:** 본문이 유효한 JSON이 아닙니다.

### 이벤트가 무시됨 (not_bot_task)

**증상:** 응답이 `{"reason":"not_bot_task","status":"ignored"}`입니다.

**원인:** 페이로드가 봇 태스크가 아닙니다. Sylvode Webhook은 `bot_context`에 `is_bot_task = true`와 비어 있지 않은 `bot_name` 또는 `bot_id`가 있는 페이로드, 또는 `task_id`와 `ai_participant_id`가 있는 워커 AI 태스크 엔벨로프만 처리합니다.

**해결:** Sylvode API는 웹훅에 봇 사용자(`bot_user_id`)가 있고 이벤트의 이슈가 그 봇 사용자에게 할당된 경우, 또는 `comment.created`에서 댓글이 그 봇 사용자를 멘션한 경우에만 `bot_context`를 채웁니다. 그 밖의 전달에는 `"bot_context": null`이 담깁니다. 봇 태스크는 다음과 같습니다:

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

`RUST_LOG=sylvode_webhook=debug`를 사용하면 무시된 각 이벤트가 `Webhook event dropped: is_bot_task=false`로 로그에 기록됩니다.

### 에이전트를 찾을 수 없음

**증상:** 응답이 `{"bot_key":"...","route":{...},"status":"no_agent"}`입니다.

**원인:** 봇 키(`bot_name`, 이름이 없으면 `bot_id`), 봇 에이전트 타입, 또는 라우트와 일치하는 설정된 에이전트가 없습니다.

**해결:**

1. 에이전트의 `id`가 봇 키와 정확히 같거나, `name`이 ASCII 대소문자를 무시하고 같은지 확인하세요
2. 에이전트의 `agent_type`이 `bot_agent_type`과 정확히 같은지 확인하세요
3. 후보 에이전트의 `[agents.route]` 제약을 응답의 `route` 객체와 비교하세요. 라우트가 있는 에이전트는 제약 중 하나라도 일치하지 않으면 건너뜁니다

### CLI 에이전트가 "disabled"를 반환함

**증상:** 결과가 `"cli disabled by feature flag or safe mode"`입니다.

**원인:**

1. `features.cli_enabled`가 `true`로 설정되지 않음
2. 세이프 모드가 켜져 있음(`SYLVODE_WEBHOOK_SAFE_MODE` 또는 이전 이름인 `OPENPR_WEBHOOK_SAFE_MODE`가 `1`, `true`, `yes` 또는 `on`)

**해결:**

```toml
[features]
cli_enabled = true
```

그리고 세이프 모드가 활성화되어 있지 않은지 확인하세요:

```bash
echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
# Should be empty, or values other than 1/true/yes/on
```

### CLI 실행기 "not allowed"

**증상:** 실행이 `executor not allowed: <name>`으로 실패합니다(`CLI agent failed`로 로그에 기록되고, 실패 콜백에서 `stderr_tail`로 보고됨).

**원인:** CLI 에이전트의 `executor` 필드가 화이트리스트에 없습니다.

**허용되는 실행기:**
- `codex`
- `claude-code`
- `opencode`

그 밖의 값은 보안상의 이유로 거부됩니다.

### CLI 에이전트가 문자 그대로의 프롬프트나 메시지를 받음

**증상:** AI 에이전트가 `Fix issue ISSUE_ID: TITLE`을 받거나, 알림이 `[TPL_PROJECT] TPL_EVENT: ...`로 표시됩니다.

**원인:** `prompt_template` 또는 `message_template`이 설정되지 않았고, 현재 릴리스의 내장 기본값은 값이 채워지지 않습니다.

**해결:** 명시적으로 설정하세요. 예: `prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"`. [메시지 템플릿](../agents/index.md#message-templates)을 참고하세요.

### 터널이 시작되지 않음

**증상:** 시작 로그에 `tunnel subsystem disabled (feature flag or safe mode)` 또는 `tunnel enabled but url is missing`(또는 `agent_id` / `auth_token`)이 표시되고 연결을 시도하지 않습니다.

**해결:** `features.tunnel_enabled = true`와 `tunnel.enabled = true`를 모두 설정하고, 세이프 모드가 꺼져 있는지 확인한 뒤 `tunnel.url`, `tunnel.agent_id`, `tunnel.auth_token`을 설정하세요. 필드가 하나라도 없으면 서비스를 재시작할 때까지 터널이 멈춰 있습니다.

### 터널 연결 실패

**증상:** 로그에 `tunnel connect failed: ...`가 반복해서 표시됩니다.

**원인:**

1. **네트워크 문제.** 컨트롤 플레인 서버에 연결할 수 있는지 확인하세요.
2. **인증 실패.** `tunnel.auth_token`이 올바른지 확인하세요.
3. **TLS 문제.** `wss://`의 경우 서버 인증서가 유효해야 합니다.

`ws://` 또는 `wss://`로 시작하지 않는 URL은 대신 `tunnel url must start with ws:// or wss://: <url>`로 로그에 기록됩니다.

**디버그:**

```bash
# Test WebSocket connectivity manually (requires wscat)
wscat -c wss://control.example.com/ws -H "Authorization: Bearer your-token"
```

### 터널이 계속 재연결됨

**증상:** 로그에 `tunnel disconnected, reconnecting in Ns`가 반복해서 표시됩니다.

**정상 동작:** 터널은 지수 백오프(최대 `tunnel_reconnect_backoff_max_secs`)로 재연결합니다. 연결이 끊긴 이유는 컨트롤 플레인 로그에서 확인하세요.

**튜닝:**

```toml
[tunnel]
reconnect_secs = 3        # Base retry interval
heartbeat_secs = 20       # Keep-alive interval

[runtime]
tunnel_reconnect_backoff_max_secs = 120  # Max backoff
```

### 콜백 실패 또는 콜백 누락

**증상:** 로그에 `start callback failed: ...` 또는 `final callback failed: ...`가 표시되거나, 콜백이 전혀 도착하지 않습니다.

**원인:**

1. **callback_enabled가 false이거나 callback_url이 비어 있음.** 이 경우 콜백은 로그 없이 건너뜁니다.
2. **성공 콜백을 기대함.** `POST /webhook`에서 온 태스크는 실행이 성공하면 콜백을 보내지 않으며, 실패와 타임아웃만 콜백을 보냅니다. [상태 전환 라이프사이클](../agents/executors.md#cli)을 참고하세요.
3. **skip_callback_state가 true임.** 이 경우 시작 콜백이 전송되지 않고, 웹훅 경로 실행은 결과 콜백을 보내지 않습니다.
4. **잘못된 callback_url.** URL에 연결할 수 있는지 확인하세요. `callback = "mcp"`의 경우 MCP 서버 HTTP 트랜스포트의 `POST /mcp/rpc` 엔드포인트입니다.
5. **인증 실패.** `callback_token`을 설정하세요. Sylvode MCP 서버의 HTTP 트랜스포트는 모든 요청에 봇 토큰(`opr_...`)을 요구합니다.
6. **호출 거부.** JSON-RPC `error`, `isError: true`인 도구 결과, 또는 (`api` 모드에서) 응답의 0이 아닌 `code`는 실패한 콜백으로 로그에 기록됩니다.
7. **타임아웃.** 기본 HTTP 타임아웃은 15초입니다. `runtime.http_timeout_secs`로 늘리세요.

### Sylvode가 서비스로 전달하지 않음

**증상:** 서비스에 아무것도 도착하지 않거나, Sylvode가 웹훅 URL 저장을 거부합니다.

**원인:**

1. **사설 주소.** Sylvode API는 웹훅 URL을 사설 주소와 루프백 주소에 대해 검사합니다. 사설 네트워크의 호스트로 전달하려면 Sylvode 설정의 `[outbound] allowed_hosts`에 해당 호스트를 등록하세요(`allow_private = true`는 검사를 끄며, 폐쇄망에서만 사용하세요).
2. **구독하지 않음.** 웹훅이 해당 이벤트를 구독해야 하며, 구독할 수 있는 이벤트는 다음뿐입니다: `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`.
3. **전달 실패.** 전달은 재시도하지 않습니다. Sylvode는 각 전달을 응답 상태 및 오류와 함께 기록하며, `GET /api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries`로 조회할 수 있습니다.

### OpenClaw/Sylvode/Custom 에이전트 실행 오류

**증상:** 결과에 `exec_error: ...`, `error: ...` 또는 `custom_error: ...`가 포함됩니다.

**원인:**

1. **바이너리를 찾을 수 없음.** `command`가 존재하고 실행 가능한지 확인하세요. `command`는 단일 실행 파일이어야 합니다. `openclaw message send`처럼 공백이 들어간 값은 하나의 파일 이름으로 조회되어 실패합니다.
2. **권한 거부.** sylvode-webhook 프로세스에 실행 권한이 있어야 합니다.
3. **타임아웃.** 이 명령들은 `runtime.http_timeout_secs`와 60초 중 더 큰 값이 지나면 중지됩니다.
4. **0이 아닌 종료 코드.** `openclaw`와 `sylvode`의 결과는 `error: <stderr>`입니다. `custom` 에이전트는 종료 코드와 관계없이 stdout을 반환합니다.

**디버그:**

```bash
# Test the command manually with the same arguments the service uses
/usr/local/bin/openclaw --channel signal --target "+1234567890" --message "test"
```

## 진단 체크리스트

1. **서비스 상태 확인:**
   ```bash
   curl http://localhost:9090/health
   # Should return: ok
   ```

2. **로드된 에이전트 확인:**
   시작 로그에서 `Loaded N agent(s)`를 확인하세요.

3. **디버그 로깅 활성화:**
   ```bash
   RUST_LOG=sylvode_webhook=debug ./sylvode-webhook config.toml
   ```

4. **서명 수동 검증:**
   ```bash
   printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"
   ```

5. **서명되지 않은 요청으로 테스트 (개발 전용):**
   ```toml
   [security]
   allow_unsigned = true
   ```

6. **세이프 모드 상태 확인:**
   ```bash
   # If on, tunnel/cli/callback are force-disabled
   echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
   ```

7. **stderr에서 지원 중단 알림 확인:** `warning: the ... is deprecated`로 시작하는 줄은 사용 중인 이전 이름과 그 대체 이름을 알려 줍니다.

## 로그 메시지 레퍼런스

로그 줄은 `<timestamp>  <LEVEL> sylvode_webhook::<module>: <message>` 형식으로 stdout에 기록됩니다.

| 로그 레벨 | 메시지 | 의미 |
|-----------|--------|------|
| INFO | `Loaded N agent(s)` | 설정이 성공적으로 로드됨 |
| INFO | `tunnel subsystem disabled (feature flag or safe mode)` | 터널이 시작되지 않음 |
| INFO | `sylvode-webhook listening on ...` | listen 주소에서 서버 시작 중 |
| INFO | `Received webhook event: ...` | 서명된 요청이 파싱됨 |
| INFO | `Dispatching to agent: <name> (<type>)` | 에이전트가 선택되어 디스패치 중 |
| INFO | `CLI agent spawned` / `CLI agent completed` | CLI 실행 시작 / 성공 |
| INFO | `tunnel connected: ...` | WSS 터널 연결됨 |
| INFO | `received SIGTERM, shutting down` / `sylvode-webhook stopped` | 정상 종료 |
| DEBUG | `Webhook event dropped: is_bot_task=false` | 이벤트가 봇 태스크가 아님 |
| WARN | `Invalid webhook signature` | 서명이 없거나 일치하지 않음 |
| WARN | `Refused webhook signature headers: ...` | 서명 헤더가 서로 다르거나 형식이 잘못됨 |
| WARN | `No agent for bot task` | 일치하는 에이전트를 찾지 못함 |
| WARN | `start callback failed: ...` / `final callback failed: ...` | 콜백이 수락되지 않음 |
| WARN | `tunnel enabled but ... is missing` | 터널 설정이 불완전하여 터널이 시작되지 않음 |
| WARN | `tunnel connect failed: ...` | WebSocket 연결 오류 |
| WARN | `tunnel disconnected, reconnecting in Ns` | 터널 연결이 끊어짐 |
| WARN | `tunnel using insecure ws:// transport; prefer wss:// in production` | TLS를 사용하지 않음 |
| WARN | `tunnel signature verify failed for msg_id=...` | 인바운드 엔벨로프가 거부됨 |
| ERROR | `failed to load config from ...` | 설정이 없거나 잘못됨 |
| ERROR | `failed to bind ...` | listen 주소를 사용할 수 없음 |
| ERROR | `CLI agent failed` | CLI 실행이 실패했거나 타임아웃됨 |
| ERROR | `tunnel url must start with ws:// or wss://: ...` | 잘못된 터널 URL |
| ERROR | `openclaw failed: ...` | OpenClaw 명령이 0이 아닌 값을 반환함 |
