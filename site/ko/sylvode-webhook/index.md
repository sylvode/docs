# Sylvode Webhook

Sylvode Webhook은 [Sylvode](https://github.com/sylvode/sylvode)를 위한 웹훅 수신기이자 에이전트 디스패처입니다. Sylvode 배포로부터 웹훅 전달을 수신하고, 봇을 대상으로 한 것만 남긴 뒤, 각각을 설정된 에이전트 하나로 라우팅하여 처리합니다.

> Sylvode Webhook은 Sylvode와 함께 이름이 바뀌었습니다. 이전 실행 파일, 이미지, 서명 헤더 이름은 1.x 전체 기간 동안 계속 동작합니다. 자세한 내용은 [마이그레이션 가이드](/ko/sylvode/getting-started/migrating-from-openpr)를 참고하세요.

## 하는 일

Sylvode에서 이벤트가 발생하면(예: 이슈가 봇 사용자에게 할당되거나, 댓글에서 봇 사용자가 멘션된 경우) Sylvode API가 이 서비스로 서명된 웹훅 `POST`를 보냅니다. 그러면 Sylvode Webhook은 다음을 수행합니다:

1. **요청 검증** -- 원시 본문에 대한 HMAC-SHA256 서명을 설정된 시크릿과 대조하여 확인합니다
2. **이벤트 필터링** -- 봇 태스크만 처리합니다. 즉 `bot_context.is_bot_task = true`이고 `bot_name` 또는 `bot_id`가 있는 페이로드, 또는 `task_id`와 `ai_participant_id`를 담은 워커 AI 태스크 엔벨로프입니다. 그 밖의 모든 것에는 `{"status":"ignored","reason":"not_bot_task"}`로 응답합니다
3. **에이전트 선택** -- 에이전트 `id` 또는 `name`으로, 그다음 에이전트 타입으로 선택하며, 선택적으로 에이전트별 `[agents.route]` 규칙으로 제약할 수 있습니다
4. **디스패치** -- 에이전트의 액션(메시지 전송, 명령 실행, 페이로드 전달, AI 코딩 CLI 시작)을 실행하고 결과를 HTTP 응답으로 반환합니다

## 아키텍처 개요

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

## 주요 기능

- 수신 웹훅에 대한 **HMAC-SHA256 서명 검증**. 순환을 위해 여러 시크릿을 설정할 수 있습니다
- **봇 태스크 필터링** -- 봇을 대상으로 하지 않은 이벤트는 수신 확인 후 무시합니다
- **5가지 에이전트 타입** -- `openclaw`, `sylvode`, `webhook`, `custom`, `cli`
- **라우트 제약** -- 에이전트를 특정 봇 이름 또는 id, 봇 에이전트 타입, 프로젝트 타입, 트리거 종류, 이벤트, 폼 키로 제한합니다
- 메시지 기반 에이전트를 위한 플레이스홀더가 있는 **메시지 템플릿**
- **상태 콜백** -- CLI 에이전트가 Sylvode MCP 서버 또는 일반 HTTP 엔드포인트를 통해 태스크의 시작과 결과를 Sylvode에 보고하고 이슈 상태를 설정할 수 있습니다
- **WSS 터널** -- CLI 에이전트에 태스크를 푸시하는 컨트롤 플레인으로의 아웃바운드 WebSocket 연결
- **MCP 폐루프 자동화** -- AI 코딩 에이전트가 Sylvode MCP 도구로 이슈를 읽고 결과를 기록합니다
- CLI 실행기를 위한 **에이전트별 환경 변수** (`[agents.cli.env_vars]`)
- **안전 우선 기본값** -- 터널, CLI, 콜백 경로는 기능 플래그로 활성화하지 않는 한 꺼져 있으며, `SYLVODE_WEBHOOK_SAFE_MODE`는 세 가지를 모두 강제로 끕니다

## 지원 에이전트 타입

| 타입 | 용도 | 메커니즘 |
|------|------|----------|
| `openclaw` | OpenClaw CLI를 통해 알림 전송 (예: Signal 또는 Telegram) | 서브프로세스 |
| `sylvode` | Sylvode Signal API 데몬 또는 CLI 명령을 통해 메시지 전송 | HTTP API / 서브프로세스 |
| `webhook` | 이벤트 페이로드를 HTTP 엔드포인트로 전달 (선택적으로 서명) | HTTP POST |
| `custom` | 렌더링된 메시지를 마지막 인수로 하여 명령 실행 | 서브프로세스 |
| `cli` | 이슈에 대해 AI 코딩 에이전트(`codex`, `claude-code`, `opencode`) 실행 | 서브프로세스, 백그라운드 |

## 바로가기

- [설치](getting-started/installation.md)
- [빠른 시작](getting-started/quickstart.md)
- [에이전트 타입](agents/index.md)
- [실행기 레퍼런스](agents/executors.md)
- [WSS 터널](tunnel/index.md)
- [설정 레퍼런스](configuration/index.md)
- [문제 해결](troubleshooting/index.md)

## 저장소

소스 코드: [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)

라이선스: MIT OR Apache-2.0
