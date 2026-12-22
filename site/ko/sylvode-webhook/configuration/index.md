# 설정 레퍼런스

Sylvode Webhook은 단일 TOML 설정 파일을 사용합니다. 기본적으로 현재 작업 디렉토리의 `config.toml`을 읽으며, 다른 경로는 유일한 커맨드라인 인수로 전달합니다. 파일은 시작 시 한 번만 읽으므로 변경한 후에는 서비스를 재시작하세요.

## 전체 스키마

```toml
# ─── Server ───────────────────────────────────────────────
[server]
listen = "0.0.0.0:9090"               # Required. Bind address and port

# ─── Security (section required) ──────────────────────────
[security]
webhook_secrets = ["secret1", "secret2"]  # HMAC-SHA256 secrets, tried in order (default: [])
allow_unsigned = false                     # Skip signature verification (default: false)

# ─── Feature Flags ────────────────────────────────────────
[features]
tunnel_enabled = false                 # Enable the WSS tunnel subsystem (default: false)
cli_enabled = false                    # Enable the cli agent type (default: false)
callback_enabled = false               # Enable cli callbacks (default: false)

# ─── Runtime Tuning ───────────────────────────────────────
[runtime]
cli_max_concurrency = 1                # Max concurrent cli tasks from the tunnel (default: 1)
http_timeout_secs = 15                 # Outbound HTTP timeout (default: 15)
tunnel_reconnect_backoff_max_secs = 60 # Max tunnel reconnect backoff (default: 60)

# ─── WSS Tunnel (optional) ────────────────────────────────
[tunnel]
enabled = false                        # Enable this tunnel instance (default: false)
url = "wss://control.example.com/ws"   # ws:// or wss:// URL
agent_id = "my-agent"                  # Required when enabled; no default
auth_token = "bearer-token"            # Required when enabled; sent as Authorization: Bearer
reconnect_secs = 3                     # Base reconnect interval (default: 3, at least 1 is used)
heartbeat_secs = 20                    # Heartbeat interval (default: 20, at least 3 is used)
hmac_secret = "envelope-signing-key"   # Optional envelope HMAC secret
require_inbound_sig = false            # Reject inbound envelopes without sig (default: false)

# ─── Agents ───────────────────────────────────────────────

# --- OpenClaw Agent ---
[[agents]]
id = "notify-signal"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "signal"
target = "+1234567890"

# --- Sylvode Agent (HTTP API mode) ---
[[agents]]
id = "sylvode-signal"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"
account = "+1234567890"
target = "+0987654321"

# --- Sylvode Agent (CLI mode) ---
[[agents]]
id = "sylvode-cli"
name = "Sylvode CLI"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
command = "/usr/local/bin/sylvode-send"  # A single executable, see the Executor Reference
channel = "signal"
target = "+0987654321"

# --- Webhook Agent ---
[[agents]]
id = "forward-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-hmac-secret"        # Optional: sign outbound requests

# Optional route constraints for this agent; empty or omitted lists mean "no constraint"
[agents.route]
bot_agent_types = ["webhook"]
events = ["issue.assigned", "comment.created"]

# --- Custom Agent ---
[[agents]]
id = "custom-script"
name = "Custom Script"
agent_type = "custom"
message_template = "{event}|{key}|{title}"

[agents.custom]
command = "/usr/local/bin/handle-event.sh"
args = ["--format", "text"]            # The rendered message is appended as the last argument

# --- CLI Agent ---
[[agents]]
id = "ai-coder"
name = "AI Coder"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 900
max_output_chars = 12000
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
update_state_on_start = "in_progress"
update_state_on_success = "done"
update_state_on_fail = "todo"
callback = "mcp"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"
skip_callback_state = false               # Set true when the AI manages state via MCP
# mcp_instructions = "..."               # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# [agents.cli.env_vars]                   # Extra environment variables for the executor
# HTTPS_PROXY = "http://proxy.internal:3128"
```

## 섹션 레퍼런스

### `[server]`

| 필드 | 타입 | 필수 | 기본값 | 설명 |
|------|------|------|--------|------|
| `listen` | String | 예 | -- | `host:port` 형식의 TCP 바인드 주소 |

### `[security]`

두 필드가 모두 기본값이더라도 섹션 자체는 반드시 있어야 합니다.

| 필드 | 타입 | 필수 | 기본값 | 설명 |
|------|------|------|--------|------|
| `webhook_secrets` | 문자열 배열 | 아니오 | `[]` | 인바운드 검증에 쓰는 유효한 HMAC-SHA256 시크릿. 하나가 일치할 때까지 순서대로 시도하므로 키 순환 중에는 여러 개를 설정할 수 있습니다. |
| `allow_unsigned` | Boolean | 아니오 | `false` | `true`이면 서명 헤더를 전혀 읽지 않고 모든 요청을 수락합니다. **개발 전용입니다.** |

**서명 검증.** 서명은 원시 요청 본문에 대한 HMAC-SHA256이며 `sha256=<hex>` 형식으로 전송됩니다(`sha256=` 접두사는 선택 사항). 다음 헤더 중 어느 것으로도 받을 수 있습니다:

| 헤더 | 상태 |
|------|------|
| `X-Sylvode-Signature` | 정식 |
| `X-Webhook-Signature` | 정식. Sylvode API가 보내는 헤더 |
| `X-OpenPR-Signature` | 이전 이름. stderr에 지원 중단 알림과 함께 허용되며, v2.0 이전에는 제거되지 않음 |

헤더 간 우선순위는 없습니다. 존재하는 모든 서명 헤더를 읽으며, `sha256=` 접두사를 제거한 뒤의 값이 모두 같아야 합니다. 값이 서로 다르거나(또는 한 헤더가 서로 다른 값으로 반복되거나) 값이 가시 ASCII가 아니면, 그중 하나가 유효하더라도 요청은 `401`로 거부됩니다. 서명 헤더가 없는 요청은 `allow_unsigned = true`가 아닌 한 `401`로 거부됩니다.

### `[features]`

모든 기능 플래그는 기본값이 `false`이므로 위험도가 높은 경로는 명시적으로 켜야 합니다.

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `tunnel_enabled` | Boolean | `false` | WSS 터널 서브시스템 활성화 (`[tunnel] enabled = true`도 필요) |
| `cli_enabled` | Boolean | `false` | `cli` 에이전트 타입 활성화. 꺼져 있으면 `cli disabled by feature flag or safe mode`를 반환 |
| `callback_enabled` | Boolean | `false` | `cli` 에이전트의 시작 및 결과 콜백 활성화 |

다른 에이전트 타입(`openclaw`, `sylvode`, `webhook`, `custom`)은 어떤 플래그로도 제한되지 않습니다.

### `[runtime]`

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `cli_max_concurrency` | Integer | `1` | 터널이 동시에 실행하는 `cli` 태스크의 최대 수(최소 1이 사용됨). `POST /webhook`으로 들어온 태스크는 이 값의 제한을 받지 않습니다. |
| `http_timeout_secs` | Integer | `15` | 아웃바운드 HTTP 요청(웹훅 전달, Signal API, 콜백)의 타임아웃. `openclaw`, `sylvode`, `custom` 에이전트의 서브프로세스는 이 값과 60초 중 더 큰 값이 지나면 타임아웃됩니다. |
| `tunnel_reconnect_backoff_max_secs` | Integer | `60` | 터널 재연결 백오프의 상한 (`reconnect_secs`보다 작아지지 않음) |

### `[tunnel]`

상세 문서는 [WSS 터널](../tunnel/index.md)을 참조하세요.

### `[[agents]]`

상세 문서는 [에이전트 타입](../agents/index.md) 및 [실행기 레퍼런스](../agents/executors.md)를 참조하세요.

## 환경 변수

| 변수 | 설명 |
|------|------|
| `SYLVODE_WEBHOOK_SAFE_MODE` | `1`, `true`, `yes` 또는 `on`(대소문자 무관)이면 설정과 관계없이 터널, CLI, 콜백 경로를 강제로 끕니다. 그 밖의 값이면 세이프 모드는 꺼진 상태로 유지됩니다. |
| `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE`의 이전 이름. stderr에 지원 중단 알림을 남기며 계속 읽습니다. 둘 다 설정되어 있고 값이 서로 다르면 서비스가 시작을 거부합니다. |
| `RUST_LOG` | 로그 필터. 이 서비스의 타깃은 `sylvode_webhook`이며 기본값은 `sylvode_webhook=info`입니다. 예시: `sylvode_webhook=debug`, `sylvode_webhook=trace`. 이전 타깃 `openpr_webhook`에 대한 지시어는 지원 중단 알림과 함께 `sylvode_webhook`으로 다시 작성됩니다. |

로그는 stdout으로, 지원 중단 알림은 stderr로 출력되며 각 알림은 프로세스당 최대 한 번만 출력됩니다.

### 에이전트별 환경 변수

CLI 에이전트는 `[agents.cli.env_vars]`를 통해 실행기 서브프로세스에 추가 환경 변수(예: 프록시)를 전달할 수 있습니다:

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```

Sylvode MCP 서버는 환경 변수를 읽지 않으며, API URL, 봇 토큰, 워크스페이스는 자체 설정 파일에서 가져옵니다. [MCP 설정](../agents/executors.md#mcp-closed-loop-automation)을 참고하세요. 비어 있지 않은 `env_vars` 테이블은 프롬프트의 기본 MCP 지침도 켠다는 점에 유의하세요.

## 세이프 모드

`SYLVODE_WEBHOOK_SAFE_MODE=1`을 설정하면 다음이 비활성화됩니다:

- CLI 에이전트 실행 (`cli_enabled`를 `false`로 취급)
- 콜백 전송 (`callback_enabled`를 `false`로 취급)
- WSS 터널 (`tunnel_enabled`를 `false`로 취급)

다른 에이전트 타입(`openclaw`, `sylvode`, `webhook`, `custom`)은 계속 동작합니다. 이를 통해 설정 파일을 수정하지 않고도 서비스를 웹훅 전용 동작으로 잠글 수 있습니다.

```bash
SYLVODE_WEBHOOK_SAFE_MODE=1 ./sylvode-webhook config.toml
```

두 변수가 서로 다른 의미로 설정되어 있으면 시작이 다음과 같이 실패합니다:

```
ERROR sylvode_webhook::app: SYLVODE_WEBHOOK_SAFE_MODE="1" and the legacy OPENPR_WEBHOOK_SAFE_MODE="0" disagree; set only SYLVODE_WEBHOOK_SAFE_MODE
```

## 최소 설정

가장 작은 유효한 설정:

```toml
[server]
listen = "127.0.0.1:9090"

[security]
allow_unsigned = true
```

이 설정은 에이전트도 서명 검증도 없이 서비스를 시작하므로 모든 봇 태스크에 `no_agent`로 응답합니다. 개발용으로만 유용합니다.

## 프로덕션 체크리스트

- [ ] `webhook_secrets`에 항목을 하나 이상 설정
- [ ] `allow_unsigned = false` 유지
- [ ] 에이전트를 하나 이상 설정하고 `message_template` / `prompt_template`을 명시적으로 설정
- [ ] CLI 에이전트를 사용하는 경우: `cli_enabled = true`를 설정하고 실행기 화이트리스트를 검토
- [ ] 터널을 사용하는 경우: `ws://`가 아닌 `wss://`를 사용하고 `hmac_secret`을 설정
- [ ] `RUST_LOG=sylvode_webhook=info` 유지 (`debug`/`trace`는 출력이 많음)
- [ ] 먼저 CLI 이외의 경로를 검증하기 위해 `SYLVODE_WEBHOOK_SAFE_MODE=1`로 시작하는 것을 고려
