# 에이전트 타입

에이전트는 Sylvode Webhook의 디스패치 단위입니다. 각 에이전트는 봇 작업을 처리하는 방법을 정의합니다. 하나의 배포에 여러 에이전트를 설정할 수 있으며, 각 봇 작업은 그중 정확히 하나의 에이전트로 디스패치됩니다. 어떤 에이전트가 선택될지는 페이로드의 `bot_context`(또는 worker AI 작업 envelope)와 각 에이전트의 선택적 라우트 제약 조건에 따라 결정됩니다.

## 개요

| 타입 | 사용 사례 | 기능 플래그 필요 |
|------|----------|----------------------|
| `openclaw` | OpenClaw CLI를 통해 알림 전송(예: Signal 또는 Telegram) | 아니요 |
| `sylvode` | Sylvode Signal API 데몬 또는 CLI를 통해 메시지 전송 | 아니요 |
| `webhook` | HTTP 엔드포인트로 이벤트 전달 | 아니요 |
| `custom` | 렌더링된 메시지를 마지막 인수로 하여 명령 실행 | 아니요 |
| `cli` | AI 코딩 에이전트(`codex`, `claude-code`, `opencode`) 실행 | 예 (`cli_enabled`) |

## 에이전트 설정 구조

모든 에이전트에는 다음 공통 필드가 있습니다.

```toml
[[agents]]
id = "unique-id"              # Matched exactly against the bot key
name = "Human-Readable Name"  # Matched against the bot key ignoring ASCII case; also used in logs
agent_type = "openclaw"       # One of: openclaw, sylvode, webhook, custom, cli
message_template = "..."      # Optional: message format for openclaw, sylvode and custom
```

그런 다음 `agent_type`에 따라 타입별 설정 블록을 제공합니다.

- openclaw 에이전트의 경우 `[agents.openclaw]`
- sylvode 에이전트의 경우 `[agents.sylvode]`
- webhook 에이전트의 경우 `[agents.webhook]`
- custom 에이전트의 경우 `[agents.custom]`
- cli 에이전트의 경우 `[agents.cli]`

블록이 없으면 디스패치 결과는 `missing <type> config`입니다. 알 수 없는 `agent_type`은 시작 시점에 거부되지 않으며, 해당 에이전트로 디스패치하면 `unknown agent type: <type>`이 반환됩니다.

에이전트에는 선택적으로 `[agents.route]` 테이블을 둘 수도 있습니다. [라우트 제약 조건](#route-constraints)을 참조하세요.

## 메시지 템플릿 {#message-templates}

`message_template`은 `openclaw`, `sylvode`, `custom` 에이전트에서 사용됩니다. `webhook` 에이전트는 페이로드 자체를 전달하므로 이 값을 무시하고, `cli` 에이전트는 대신 `prompt_template`을 사용합니다([실행기 레퍼런스](executors.md#cli) 참조).

플레이스홀더는 페이로드의 값으로 대체됩니다. 비어 있지 않은 값을 가진 첫 번째 출처가 사용되며, 아래 표에는 Sylvode 웹훅 전달 시의 주요 출처가 먼저 나열되어 있습니다.

| 플레이스홀더 | 출처 | 값이 없을 때 | 예시 |
|-------------|--------|------------|---------|
| `{event}` | `event`, 이어서 `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type`, `task_type` | `unknown` | `issue.updated` |
| `{title}` | `data.issue.title`, 이어서 `payload.issue_title`, `issue_title`, `title` | `untitled` | `Fix login bug` |
| `{key}` | `data.issue.key`, 이어서 `payload.issue_key`, `issue_key` | 빈 값 | `PROJ-42` |
| `{issue_id}` | `data.issue.id`, 이어서 `payload.issue_id`, `issue_id`, 또는 `reference_type`이 `work_item`일 때 `reference_id` | 빈 값 | `42` |
| `{reason}` | `bot_context.trigger_reason`, 이어서 `trigger_kind`, `payload.trigger`, `task_type` | `unknown` | `assigned` |
| `{actor}` | `actor.name` | `unknown` | `alice` |
| `{project}` | `project.name` | 빈 값 | `backend` |
| `{project_id}` | `project_id`, `payload.project_id`, `payload.envelope.project_id`(또는 그 `metadata` / `payload`), 이어서 `project.id` | 빈 값 | `0b6c...` |
| `{workspace}` | `workspace.name` | 빈 값 | `Acme` |
| `{state}` | `data.issue.state`, 이어서 `payload.issue_state`, `issue_state` | 빈 값 | `todo` |
| `{priority}` | `data.issue.priority`, 이어서 `payload.issue_priority`, `issue_priority` | 빈 값 | `high` |
| `{form_id}`, `{form_key}`, `{record_id}` | 최상위, `payload`, `metadata` 또는 `payload.envelope` 아래의 `form_id` / `form_key` / `record_id` | 빈 값 | `order` |
| `{url}` | 파생: `issue/` 뒤에 이슈 id를 붙인 값 | `issue/` | `issue/42` |

Sylvode API는 `trigger_reason` 값으로 `created`, `status_changed`, `mentioned`, `completed`, `failed`, `assigned`를 보냅니다.

**`message_template`은 항상 설정하세요.** 생략하면 현재 릴리스의 내장 기본값은 아래의 리터럴 텍스트이며, 그 안의 마커는 페이로드 값으로 대체되지 않습니다.

```
[TPL_PROJECT] TPL_EVENT: TPL_KEY TPL_TITLE
TPL_ACTOR | Trigger: TPL_REASON
```

의도된 기본값과 동등한 템플릿은 다음과 같습니다.

```toml
message_template = "[{project}] {event}: {key} {title}\n{actor} | Trigger: {reason}"
```

[빠른 시작](../getting-started/quickstart.md)에서 사용하는 이슈 전달에 이 템플릿을 적용하면 다음과 같이 렌더링됩니다.

```
[backend] issue.updated: PROJ-42 Fix login bug
alice | Trigger: unknown
```

## 에이전트 매칭 로직 {#agent-matching-logic}

다음 중 하나에 해당하면 요청은 봇 작업입니다.

- `bot_context.is_bot_task`가 `true`이고 `bot_context`에 비어 있지 않은 `bot_name` 또는 `bot_id`가 있는 경우 -- **봇 키**는 `bot_name`이며, 이름이 없으면 `bot_id`입니다. 또는
- 페이로드가 비어 있지 않은 `task_id`와 `ai_participant_id`를 가진 worker AI 작업 envelope인 경우 -- 봇 키(및 봇 id)는 `ai_participant_id`이고, 에이전트 타입은 `agent_type`, `ai_participant_agent_type`, `payload.bot_agent_type` 또는 `payload.agent_type`에서 가져옵니다.

그 밖의 요청에는 `{"status":"ignored","reason":"not_bot_task"}`로 응답합니다.

이후 서비스는 설정 순서대로 다음 단계에 따라 매칭되는 첫 번째 에이전트를 선택합니다.

1. **식별자 기준** -- `id`가 봇 키와 정확히 일치하거나, `name`이 ASCII 대소문자를 무시하고 일치
2. **타입 기준** -- `agent_type`이 봇 에이전트 타입(`bot_context.bot_agent_type`)과 정확히 일치
3. **라우트 기준** -- 에이전트에 `[agents.route]` 테이블이 있음

모든 단계에서 `[agents.route]` 테이블이 있는 에이전트는 라우트가 매칭될 때만 선택 대상이 되며, 이 테이블이 없는 에이전트는 라우팅 때문에 제외되는 일이 없습니다. 아무것도 매칭되지 않으면 응답은 다음과 같습니다.

```json
{"bot_key":"Unknown Bot","route":{"agent_type":"cli","bot_id":null,"bot_key":"Unknown Bot","bot_name":"Unknown Bot","event":"issue.assigned","form_key":null,"project_type":null,"trigger_kind":null},"status":"no_agent"}
```

Sylvode API에서 온 전달의 경우 봇 키는 봇 사용자의 이름이고, 봇 에이전트 타입은 해당 사용자의 에이전트 타입입니다(설정되지 않았으면 `custom`). 따라서 가장 간단한 설정은 `name`이 봇 사용자의 이름과 같은 에이전트를 두는 것입니다.

## 라우트 제약 조건 {#route-constraints}

`[agents.route]`는 에이전트가 선택될 수 있는 조건을 제한합니다. 각 목록은 선택 사항이며, 비어 있거나 생략된 목록은 해당 차원에 제약이 없음을 뜻합니다. 비어 있지 않은 목록은 페이로드에서 읽은 값이 존재하고, ASCII 대소문자와 앞뒤 공백을 무시했을 때 항목 중 하나와 같으면 매칭됩니다.

| 키 | 매칭 대상 |
|-----|---------|
| `bot_names` | 봇 이름(이름이 없으면 봇 키) |
| `bot_ids` | 봇 id(id가 없으면 봇 키) |
| `bot_agent_types` | `bot_context.bot_agent_type`(또는 envelope의 에이전트 타입) |
| `project_types` | `bot_context.project_type`, 이어서 최상위, `payload` 또는 `payload.envelope` 아래, `project` 아래, 또는 `data.project` 아래의 `project_type` / `type_key` |
| `trigger_kinds` | `bot_context.trigger_kind`, 이어서 `bot_context.trigger_reason`, 이어서 `trigger_kind`, `payload.trigger_kind`, `payload.trigger`, `task_type` |
| `events` | `event`, 이어서 `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type` |
| `form_keys` | 최상위, `payload`, `metadata` 또는 `payload.envelope` 아래의 `form_key`, 또는 `payload.envelope.aggregate.type`에서 `form.` 뒤의 부분 |

`bot_names`와 `bot_ids`는 함께 동작합니다. 둘 중 하나라도 설정되어 있으면, 이름이 `bot_names`에 있거나 **또는** id가 `bot_ids`에 있을 때 에이전트가 매칭됩니다. 나머지 차원은 모두 동시에 매칭되어야 합니다.

Sylvode 웹훅 전달의 경우 `trigger_kinds`는 위에 나열된 `trigger_reason` 값과 매칭되고, `events`는 구독한 이벤트 이름과 매칭됩니다. 전달의 `project` 객체에는 `id`, `name`, `key`만 들어 있으므로, `project_types`와 `form_keys`는 해당 필드를 담은 페이로드에서만 매칭됩니다.

모든 `dispatched` 및 `no_agent` 응답의 `route` 객체에는 읽어 들인 값이 표시되므로 제약 조건을 작성할 때 도움이 됩니다.

## 멀티 에이전트 예제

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

이 설정에서 Sylvode는 작업이 대상으로 하는 봇 사용자를 통해 작업을 에이전트로 라우팅합니다. 봇 사용자의 이름은 식별자 기준으로 에이전트를 선택하고, 봇 사용자의 에이전트 타입과 트리거는 타입 또는 라우트 기준으로 에이전트를 선택합니다.

## 다음 단계

- [실행기 레퍼런스](executors.md) -- 각 실행기 타입의 상세 문서
- [설정 레퍼런스](../configuration/index.md) -- 전체 TOML 스키마
