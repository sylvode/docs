---
title: 정책 엔진
description: PRX에서 에이전트 도구 접근 및 데이터 흐름을 제어하기 위한 선언적 보안 정책 엔진입니다.
---
# 정책 엔진

정책 엔진은 에이전트가 사용할 수 있는 도구, 접근할 수 있는 파일, 수행할 수 있는 네트워크 요청을 제어하는 선언적 규칙 시스템입니다. 정책은 모든 도구 호출 전에 평가됩니다.

## 개요

정책은 조건과 작업이 있는 규칙으로 정의됩니다:

- **허용 규칙** -- 특정 작업을 명시적으로 허용
- **거부 규칙** -- 특정 작업을 명시적으로 차단
- **기본 동작** -- 어떤 규칙도 매칭되지 않을 때 적용 (기본적으로 거부)

## 정책 포맷

```toml
[security.policy]
default_action = "deny"

[[security.policy.rules]]
name = "allow-read-workspace"
action = "allow"
tools = ["fs_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-dirs"
action = "deny"
tools = ["fs_read", "fs_write"]
paths = ["/etc/**", "/root/**", "**/.ssh/**"]

[[security.policy.rules]]
name = "allow-http-approved-domains"
action = "allow"
tools = ["http_request"]
domains = ["api.github.com", "api.openai.com"]
```

## 규칙 평가

규칙은 순서대로 평가됩니다. 첫 번째 매칭 규칙이 동작을 결정합니다. 어떤 규칙도 매칭되지 않으면 기본 동작이 적용됩니다.

## 내장 정책

PRX는 다음과 같은 합리적인 기본 정책을 포함합니다:

- 시스템 디렉터리와 민감한 파일에 대한 접근 차단
- 파괴적 작업에 대한 명시적 승인 필요
- 네트워크 요청 레이트 리밋
- 감사를 위한 모든 도구 실행 로그

## 관련 페이지

- [보안 개요](/ko/prx/security/)
- [샌드박스](/ko/prx/security/#sandbox)
- [위협 모델](/ko/prx/security/#threat-model)

---

## 디바이스 페어링 {#pairing}

PRX는 에이전트 인스턴스를 인증하고 노드 간 신뢰를 확립하기 위해 디바이스 페어링 모델을 사용합니다. 페어링은 인가된 디바이스만 에이전트에 연결하고 제어할 수 있도록 합니다.

### 개요

페어링 프로세스:

1. 고유한 디바이스 신원 생성 (Ed25519 키 쌍)
2. 컨트롤러와 에이전트 간 공개키 교환
3. 챌린지-응답 프로토콜을 통한 신원 확인
4. 암호화된 통신 채널 수립

### 페어링 흐름

```
Controller                    Agent
    │                           │
    │──── Pairing Request ─────►│
    │                           │
    │◄─── Challenge ───────────│
    │                           │
    │──── Signed Response ─────►│
    │                           │
    │◄─── Pairing Confirmed ───│
```

### 설정

```toml
[security.pairing]
require_pairing = true
max_paired_devices = 5
challenge_timeout_secs = 30
```

### 페어링된 디바이스 관리

```bash
prx pair list          # 페어링된 디바이스 목록
prx pair add           # 페어링 흐름 시작
prx pair remove <id>   # 페어링된 디바이스 제거
prx pair revoke-all    # 모든 페어링 해제
```

### 관련 페이지

- [보안 개요](/ko/prx/security/)
- [노드](/ko/prx/nodes/)
- [시크릿 관리](/ko/prx/security/#secrets)

---

## 승인 워크플로우 {#approval}

도구의 보안 정책이 `"supervised"`로 설정되면 PRX는 실행을 일시 중지하고 도구 호출을 실행하기 전에 사람의 승인을 기다립니다. 이는 셸 명령, 파일 쓰기, 네트워크 요청 또는 되돌릴 수 없는 결과를 초래할 수 있는 모든 작업에 대한 중요한 안전 레이어를 제공합니다.

### 개요

승인 워크플로우는 에이전트 루프와 도구 실행 사이에 위치합니다:

```
Agent Loop
    │
    ├── LLM emits tool call: shell("rm -rf /tmp/data")
    │
    ▼
┌───────────────────────────────────┐
│        Policy Engine              │
│                                   │
│  Tool: "shell"                    │
│  Policy: "supervised"             │
│  Action: REQUIRE APPROVAL         │
└───────────────┬───────────────────┘
                │
                ▼
┌───────────────────────────────────┐
│      Approval Request             │
│                                   │
│  Pending...                       │
│  ├── Notify supervisor            │
│  ├── Wait for response            │
│  └── Timeout after N seconds      │
└───────────────┬───────────────────┘
                │
         ┌──────┴──────┐
         │             │
    ┌────▼────┐   ┌────▼────┐
    │ Approved│   │ Denied  │
    │         │   │         │
    │ Execute │   │ Return  │
    │ tool    │   │ error   │
    └─────────┘   └─────────┘
```

### 설정

#### 도구 정책 설정

`config.toml`에서 승인이 필요한 도구를 설정합니다:

```toml
[security.tool_policy]
# 모든 도구의 기본 정책.
# "allow" -- 즉시 실행
# "deny" -- 실행 완전 차단
# "supervised" -- 실행 전 승인 필요
default = "allow"

# 도구별 정책 재정의.
[security.tool_policy.tools]
shell = "supervised"
file_write = "supervised"
http_request = "supervised"
git_operations = "allow"
memory_store = "allow"
browser = "deny"

# 그룹 수준 정책.
[security.tool_policy.groups]
sessions = "allow"
automation = "supervised"
```

#### 승인 설정

```toml
[security.approval]
# 응답을 기다리는 타임아웃 (초).
timeout_secs = 300

# 승인 타임아웃 시 조치: "deny" 또는 "allow".
# "deny"가 안전한 기본값 -- 응답 없는 요청은 거부됩니다.
on_timeout = "deny"

# 승인 요청을 위한 알림 채널.
# 감독자에게 이 채널을 통해 알림이 전송됩니다.
notify_channel = "telegram"

# 감독자 사용자 ID 또는 식별자.
# 이 사용자만 요청을 승인하거나 거부할 수 있습니다.
supervisor_id = "admin"

# 자동 승인 패턴: 이 패턴과 일치하는 도구 호출은
# 사람의 개입 없이 자동으로 승인됩니다.
# 주의하여 사용하세요.
[[security.approval.auto_approve]]
tool = "shell"
command_pattern = "^(ls|cat|head|tail|wc|grep|find|echo) "

[[security.approval.auto_approve]]
tool = "file_write"
path_pattern = "^/tmp/"
```

### 승인 흐름

#### 단계 1: 정책 확인

에이전트가 도구 호출을 발생시키면 정책 엔진이 평가합니다:

1. 도구별 정책 확인 (`security.tool_policy.tools.<name>`)
2. 도구별 정책이 없으면 그룹 정책 확인 (`security.tool_policy.groups.<group>`)
3. 그룹 정책이 없으면 기본 정책 사용 (`security.tool_policy.default`)

해석된 정책이 `"supervised"`이면 승인 흐름이 트리거됩니다.

#### 단계 2: 자동 승인 확인

감독자에게 알리기 전에 PRX는 요청이 `auto_approve` 패턴과 일치하는지 확인합니다. 자동 승인 규칙은 정규식 패턴을 사용하여 도구 인수와 매칭합니다:

| 필드 | 설명 |
|------|------|
| `tool` | 규칙이 적용되는 도구명 |
| `command_pattern` | 셸 명령에 대해 매칭되는 정규식 패턴 (`shell` 도구용) |
| `path_pattern` | 파일 경로에 대해 매칭되는 정규식 패턴 (`file_write`, `file_read`용) |
| `url_pattern` | URL에 대해 매칭되는 정규식 패턴 (`http_request`용) |
| `args_pattern` | 전체 JSON 인수에 대해 매칭되는 정규식 패턴 |

일치하는 항목이 발견되면 요청이 자동 승인되고 실행이 즉시 진행됩니다. 이는 과도한 승인 피로를 유발하는 안전한 읽기 전용 명령에 유용합니다.

#### 단계 3: 알림

자동 승인 규칙이 일치하지 않으면 PRX는 승인 요청을 생성하고 감독자에게 알립니다:

```
[APPROVAL REQUIRED]

Tool: shell
Arguments: {"command": "rm -rf /tmp/data"}
Session: abc-123
Agent: default
Time: 2026-03-21 14:30:22 UTC

Reply with:
  /approve -- execute the tool call
  /deny -- reject the tool call
  /deny reason: <explanation> -- reject with reason
```

알림은 설정된 `notify_channel`을 통해 전송됩니다. 지원되는 채널:

| 채널 | 알림 방법 |
|------|----------|
| Telegram | 감독자의 채팅으로 메시지 |
| Discord | 감독자에게 DM |
| Slack | 감독자에게 DM |
| CLI | 터미널 프롬프트 (stdin) |
| Email | 설정된 주소로 이메일 |
| Webhook | 설정된 URL로 HTTP POST |

#### 단계 4: 대기

감독자의 응답을 기다리는 동안 에이전트 루프가 일시 중지됩니다. 이 시간 동안:

- 에이전트는 도구를 실행할 수 없습니다 (현재 도구 호출이 차단)
- 다른 세션은 독립적으로 계속 운영됩니다
- 승인 요청에는 추적을 위한 고유 ID가 있습니다

#### 단계 5: 해결

감독자는 다음 중 하나로 응답합니다:

| 응답 | 효과 |
|------|------|
| **승인** | 도구 호출이 정상적으로 실행되고 결과가 에이전트에 반환됩니다 |
| **거부** | 도구 호출이 거부되고 에이전트에 오류 메시지가 반환됩니다 |
| **사유와 함께 거부** | 거부와 동일하지만 에이전트가 적응할 수 있도록 오류 메시지에 사유가 포함됩니다 |
| **타임아웃** | `on_timeout` 조치가 적용됩니다 (기본값: deny) |

### 요청 생명주기

각 승인 요청은 다음 상태를 거칩니다:

```
PENDING → APPROVED → EXECUTED
       → DENIED
       → TIMED_OUT
       → CANCELLED (해결 전에 세션이 종료된 경우)
```

| 상태 | 설명 |
|------|------|
| `PENDING` | 감독자 응답 대기 중 |
| `APPROVED` | 감독자가 승인, 도구 실행 중 |
| `EXECUTED` | 승인 후 도구 실행 완료 |
| `DENIED` | 감독자가 명시적으로 요청 거부 |
| `TIMED_OUT` | `timeout_secs` 내에 응답 없음 |
| `CANCELLED` | 해결 전에 세션 종료 |

### 승인 인터페이스

CLI 모드에서는 승인 요청이 도구명, 인수, 위험 수준이 포함된 대화형 터미널 프롬프트로 나타납니다. 프로그래밍 방식 접근을 위해 PRX는 REST API를 노출합니다:

```bash
# 대기 중인 요청 목록 / 승인 / 거부
curl http://localhost:8080/api/approvals?status=pending
curl -X POST http://localhost:8080/api/approvals/{id}/approve
curl -X POST http://localhost:8080/api/approvals/{id}/deny \
  -d '{"reason": "Not permitted"}'
```

### 감사 추적

모든 승인 결정은 활동 로그에 기록됩니다. 필드: `request_id`, `tool`, `arguments`, `session_id`, `decision`, `decided_by`, `decided_at`, `reason`, `execution_result`. `prx audit approvals --last 50`으로 접근하거나 `--format json`으로 내보냅니다.

### 보안 참고

- **타임아웃 시 기본 거부** -- 프로덕션에서는 항상 `on_timeout = "deny"`를 설정하세요. 응답 없는 요청을 허용하면 감독의 목적이 무력화됩니다.
- **자동 승인은 신중하게** -- 지나치게 넓은 자동 승인 패턴은 승인 워크플로우를 우회할 수 있습니다. 구체적인 정규식 패턴을 사용하고 정기적으로 검토하세요.
- **감독자 인증** -- `notify_channel`이 감독자를 인증하는지 확인하세요. 손상된 알림 채널은 무단 승인을 허용할 수 있습니다.
- **레이트 리밋** -- 에이전트가 동일한 작업에 대해 반복적으로 승인 요청을 트리거하면 해당 도구의 정책을 `"deny"`로 업데이트하거나 더 구체적인 자동 승인 규칙을 추가하는 것을 고려하세요.
- **다중 감독자** -- 팀 배포에서는 여러 감독자를 설정하는 것을 고려하세요. 그 중 누구든 승인하거나 거부할 수 있습니다.

### 관련 페이지

- [보안 개요](/ko/prx/security/)
- [정책 엔진](/ko/prx/security/policy-engine)
- [샌드박스](/ko/prx/security/#sandbox)
- [감사 로깅](#audit)
- [도구 개요](/ko/prx/tools/)

---

## 감사 로깅 {#audit}

PRX에는 모든 보안 관련 작업을 기록하는 내장 감사 로깅 시스템이 포함되어 있습니다. `AuditLogger`는 누가 무엇을 언제 했는지, 성공했는지 여부를 추적하여 컴플라이언스, 인시던트 대응, 포렌식 분석을 위한 변조 방지 추적 기록을 제공합니다.

### 개요

감사 시스템은 모든 보안에 민감한 작업에 대한 구조화된 이벤트를 캡처합니다:

- 인증 시도 (성공 및 실패)
- 권한 부여 결정 (허용 및 거부)
- 설정 변경
- 도구 실행 및 샌드박스 이벤트
- 메모리 접근 및 수정
- 채널 연결 및 연결 해제
- 진화 제안 및 적용
- 플러그인 생명주기 이벤트

모든 감사 이벤트에는 타임스탬프, 행위자 신원, 작업 설명, 대상 리소스, 결과가 포함됩니다.

### 감사 이벤트 구조

각 감사 이벤트는 다음 필드를 가진 구조화된 레코드입니다:

| 필드 | 타입 | 설명 |
|------|------|------|
| `timestamp` | `DateTime<Utc>` | 이벤트 발생 시점 (UTC, 나노초 정밀도) |
| `event_id` | `String` | 이벤트의 고유 식별자 (UUIDv7, 시간 순서) |
| `actor` | `Actor` | 작업을 수행한 주체 (사용자, 에이전트, 시스템 또는 플러그인) |
| `action` | `String` | 수행된 작업 (예: `auth.login`, `tool.execute`, `config.update`) |
| `target` | `String` | 작업 대상 리소스 (예: 세션 ID, 설정 키, 파일 경로) |
| `outcome` | `Outcome` | 결과: `success`, `failure` 또는 `denied` |
| `metadata` | `Map<String, Value>` | 추가 컨텍스트 (IP 주소, 거부 사유 등) |
| `session_id` | `Option<String>` | 연관된 에이전트 세션 (있는 경우) |
| `severity` | `Severity` | 이벤트 심각도: `info`, `warning`, `critical` |

#### 행위자 유형

| 행위자 유형 | 설명 | 예시 |
|------------|------|------|
| `user` | 채널 또는 API 인증으로 식별된 사람 | `user:telegram:123456789` |
| `agent` | PRX 에이전트 자체 | `agent:default` |
| `system` | 내부 시스템 프로세스 (크론, 진화) | `system:evolution` |
| `plugin` | WASM 플러그인 | `plugin:my-plugin:v1.2.0` |

#### 작업 카테고리

작업은 점 구분 네임스페이스 규칙을 따릅니다:

| 카테고리 | 작업 | 심각도 |
|---------|------|--------|
| `auth.*` | `auth.login`, `auth.logout`, `auth.token_refresh`, `auth.pairing` | info / warning |
| `authz.*` | `authz.allow`, `authz.deny`, `authz.policy_check` | info / warning |
| `config.*` | `config.update`, `config.reload`, `config.hot_reload` | warning |
| `tool.*` | `tool.execute`, `tool.sandbox_escape_attempt`, `tool.timeout` | info / critical |
| `memory.*` | `memory.store`, `memory.recall`, `memory.delete`, `memory.compact` | info |
| `channel.*` | `channel.connect`, `channel.disconnect`, `channel.error` | info / warning |
| `evolution.*` | `evolution.propose`, `evolution.apply`, `evolution.rollback` | warning / critical |
| `plugin.*` | `plugin.load`, `plugin.unload`, `plugin.error`, `plugin.permission_denied` | info / warning |
| `session.*` | `session.create`, `session.terminate`, `session.timeout` | info |

### 설정

```toml
[security.audit]
enabled = true
min_severity = "info"           # 기록할 최소 심각도: "info", "warning", "critical"

[security.audit.file]
enabled = true
path = "~/.local/share/prx/audit.log"
format = "jsonl"                # "jsonl" 또는 "csv"
max_size_mb = 100               # 이 크기 초과 시 로테이션
max_files = 10                  # 최대 10개 로테이션 파일 유지
compress_rotated = true         # 로테이션된 파일 gzip 압축

[security.audit.database]
enabled = false
backend = "sqlite"              # "sqlite" 또는 "postgres"
path = "~/.local/share/prx/audit.db"
retention_days = 90             # 90일 이상 된 이벤트 자동 삭제
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `enabled` | `bool` | `true` | 감사 로깅 전역 활성화 또는 비활성화 |
| `min_severity` | `String` | `"info"` | 기록할 최소 심각도 레벨 |
| `file.enabled` | `bool` | `true` | 감사 이벤트를 로그 파일에 기록 |
| `file.path` | `String` | `"~/.local/share/prx/audit.log"` | 감사 로그 파일 경로 |
| `file.format` | `String` | `"jsonl"` | 로그 포맷: `"jsonl"` (라인당 하나의 JSON 객체) 또는 `"csv"` |
| `file.max_size_mb` | `u64` | `100` | 로테이션 전 최대 파일 크기 (MB) |
| `file.max_files` | `u32` | `10` | 보관할 로테이션 파일 수 |
| `file.compress_rotated` | `bool` | `true` | 로테이션된 로그 파일을 gzip으로 압축 |
| `database.enabled` | `bool` | `false` | 감사 이벤트를 데이터베이스에 기록 |
| `database.backend` | `String` | `"sqlite"` | 데이터베이스 백엔드: `"sqlite"` 또는 `"postgres"` |
| `database.path` | `String` | `""` | 데이터베이스 경로 (SQLite) 또는 연결 URL (PostgreSQL) |
| `database.retention_days` | `u64` | `90` | N일 이상 된 이벤트 자동 삭제. 0 = 영구 보관 |

### 저장 백엔드

#### 파일 (JSONL)

기본 백엔드는 라인당 하나의 JSON 객체를 로그 파일에 기록합니다. 이 포맷은 표준 로그 분석 도구 (jq, grep, Elasticsearch ingest)와 호환됩니다.

로그 항목 예시:

```json
{
  "timestamp": "2026-03-21T10:15:30.123456789Z",
  "event_id": "019520a8-1234-7000-8000-000000000001",
  "actor": {"type": "user", "id": "user:telegram:123456789"},
  "action": "tool.execute",
  "target": "shell:ls -la /tmp",
  "outcome": "success",
  "metadata": {"sandbox": "bubblewrap", "duration_ms": 45},
  "session_id": "sess_abc123",
  "severity": "info"
}
```

#### 데이터베이스 (SQLite / PostgreSQL)

데이터베이스 백엔드는 효율적인 쿼리를 위해 `timestamp`, `actor`, `action`, `severity`에 인덱스가 있는 구조화된 테이블에 이벤트를 저장합니다.

### 감사 추적 쿼리

#### CLI 쿼리

```bash
# 최근 감사 이벤트 보기
prx audit log --tail 50

# 작업 카테고리별 필터링
prx audit log --action "auth.*" --last 24h

# 심각도별 필터링
prx audit log --severity critical --last 7d

# 행위자별 필터링
prx audit log --actor "user:telegram:123456789"

# JSON으로 내보내기
prx audit log --last 30d --format json > audit_export.json
```

#### 데이터베이스 쿼리

데이터베이스 백엔드를 사용하면 SQL로 직접 쿼리할 수 있습니다:

```sql
-- 최근 24시간의 실패한 인증 시도
SELECT * FROM audit_events
WHERE action LIKE 'auth.%'
  AND outcome = 'failure'
  AND timestamp > datetime('now', '-24 hours')
ORDER BY timestamp DESC;

-- 특정 사용자의 도구 실행
SELECT action, target, outcome, timestamp
FROM audit_events
WHERE actor_id = 'user:telegram:123456789'
  AND action LIKE 'tool.%'
ORDER BY timestamp DESC
LIMIT 100;

-- 심각한 이벤트 요약
SELECT action, COUNT(*) as count
FROM audit_events
WHERE severity = 'critical'
  AND timestamp > datetime('now', '-7 days')
GROUP BY action
ORDER BY count DESC;
```

### 컴플라이언스

감사 로깅 시스템은 컴플라이언스 요구 사항을 지원하도록 설계되었습니다:

- **불변성** -- 로그 파일은 추가 전용; 로테이션된 파일은 체크섬으로 무결성 검증 가능
- **완전성** -- 모든 보안 관련 작업이 기본적으로 `info` 레벨에서 로그됨
- **보존** -- 자동 로테이션 및 삭제가 포함된 설정 가능한 보존 기간
- **부인 방지** -- 모든 이벤트에 행위자 신원과 타임스탬프 포함
- **가용성** -- 이중 출력 (파일 + 데이터베이스)으로 하나의 백엔드가 실패해도 이벤트가 손실되지 않음

#### 컴플라이언스를 위한 권장 설정

```toml
[security.audit]
enabled = true
min_severity = "info"

[security.audit.file]
enabled = true
format = "jsonl"
max_size_mb = 500
max_files = 50
compress_rotated = true

[security.audit.database]
enabled = true
backend = "postgres"
path = "postgresql://audit_user:password@localhost/prx_audit"
retention_days = 365
```

### 성능

감사 로거는 최소한의 오버헤드를 위해 설계되었습니다:

- 이벤트는 바운드 채널 (기본 용량: 10,000 이벤트)을 통해 비동기적으로 기록됩니다
- 파일 쓰기는 버퍼링되고 주기적으로 플러시됩니다 (1초마다 또는 100 이벤트마다)
- 데이터베이스 쓰기는 배치됩니다 (기본 배치 크기: 50 이벤트)
- 이벤트 채널이 가득 차면 경고 카운터와 함께 이벤트가 드롭됩니다 (메인 에이전트 루프를 차단하지 않음)

### 제한 사항

- 파일 백엔드는 내장 변조 감지를 제공하지 않습니다 (고보안 배포의 경우 외부 무결성 모니터링 고려)
- 플러그인 코드의 감사 이벤트는 호스트에 의해 로그됩니다; 플러그인은 감사 시스템을 우회할 수 없습니다
- CSV 포맷은 중첩 메타데이터 필드를 지원하지 않습니다 (완전한 충실도를 위해 JSONL 사용)
- 데이터베이스 보존 정리는 시간당 한 번 실행됩니다; 설정된 보존 기간을 약간 초과하여 이벤트가 유지될 수 있습니다

### 관련 페이지

- [보안 개요](/ko/prx/security/)
- [정책 엔진](/ko/prx/security/policy-engine) -- 감사 이벤트를 생성하는 권한 부여 결정
- [샌드박스](/ko/prx/security/#sandbox) -- 도구 실행 격리
- [위협 모델](/ko/prx/security/#threat-model) -- 보안 아키텍처와 신뢰 경계
