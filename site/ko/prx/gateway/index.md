---
title: 게이트웨이
description: HTTP API, WebSocket, 웹훅 인터페이스를 제공하는 PRX 게이트웨이 계층의 개요입니다.
---
# 게이트웨이

PRX 게이트웨이는 여러 프로토콜을 통해 에이전트 기능을 노출하는 네트워크 대면 계층입니다. HTTP REST API, 실시간 스트리밍을 위한 WebSocket 연결, 이벤트 기반 통합을 위한 웹훅 엔드포인트를 제공합니다.

## 개요

게이트웨이는 PRX 데몬의 일부로 실행되며 다음을 처리합니다:

- **HTTP API** -- 세션 관리, 도구 실행, 설정을 위한 RESTful 엔드포인트
- **WebSocket** -- 실시간 에이전트 상호 작용을 위한 양방향 스트리밍
- **웹훅** -- 통합을 위한 아웃바운드 이벤트 알림
- **미들웨어** -- 인증, 속도 제한, CORS, 요청 로깅

## 아키텍처

```
┌─────────────────────────────────┐
│           Gateway                │
│  ┌──────────┐  ┌─────────────┐  │
│  │ HTTP API │  │  WebSocket  │  │
│  └────┬─────┘  └──────┬──────┘  │
│       │               │         │
│  ┌────┴───────────────┴──────┐  │
│  │       Middleware Stack     │  │
│  └────────────┬──────────────┘  │
│               │                  │
│  ┌────────────┴──────────────┐  │
│  │      Agent Runtime         │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘
```

## 설정

```toml
[gateway]
bind = "127.0.0.1:3120"
tls_cert = ""
tls_key = ""

[gateway.cors]
allowed_origins = ["*"]
allowed_methods = ["GET", "POST", "PUT", "DELETE"]
```

## 관련 페이지

- [HTTP API](#http-api)
- [WebSocket](#websocket)
- [웹훅](#webhooks)
- [미들웨어](#middleware)

---

## HTTP API {#http-api}

PRX 게이트웨이는 에이전트 세션 관리, 메시지 전송, 시스템 상태 조회를 위한 RESTful HTTP API를 노출합니다.

### 기본 URL

기본적으로 API는 `http://127.0.0.1:3120/api/v1`에서 사용할 수 있습니다.

### 엔드포인트

#### 세션

| 메서드 | 경로 | 설명 |
|--------|------|------|
| `POST` | `/sessions` | 새 에이전트 세션 생성 |
| `GET` | `/sessions` | 활성 세션 목록 조회 |
| `GET` | `/sessions/:id` | 세션 상세 조회 |
| `DELETE` | `/sessions/:id` | 세션 종료 |

#### 메시지

| 메서드 | 경로 | 설명 |
|--------|------|------|
| `POST` | `/sessions/:id/messages` | 에이전트에 메시지 전송 |
| `GET` | `/sessions/:id/messages` | 메시지 기록 조회 |

#### 시스템

| 메서드 | 경로 | 설명 |
|--------|------|------|
| `GET` | `/health` | 상태 확인 |
| `GET` | `/info` | 시스템 정보 |
| `GET` | `/metrics` | Prometheus 메트릭 |

### 인증

API 요청은 Bearer 토큰이 필요합니다:

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3120/api/v1/sessions
```

### 관련 페이지

- [게이트웨이 개요](/ko/prx/gateway/)
- [WebSocket](#websocket)
- [미들웨어](#middleware)

---

## WebSocket {#websocket}

PRX 게이트웨이는 에이전트 세션과의 실시간 양방향 통신을 위한 WebSocket 엔드포인트를 제공합니다. 이를 통해 스트리밍 응답, 실시간 도구 실행 업데이트, 대화형 대화가 가능합니다.

### 연결

다음 WebSocket 엔드포인트에 연결합니다:

```
ws://127.0.0.1:3120/ws/sessions/:id
```

### 메시지 프로토콜

메시지는 `type` 필드를 포함하는 JSON 객체로 교환됩니다:

#### 클라이언트에서 서버로

- `message` -- 사용자 메시지 전송
- `cancel` -- 현재 에이전트 작업 취소
- `ping` -- 연결 유지 핑

#### 서버에서 클라이언트로

- `token` -- 스트리밍 응답 토큰
- `tool_call` -- 에이전트가 도구를 호출 중
- `tool_result` -- 도구 실행 완료
- `done` -- 에이전트 응답 완료
- `error` -- 오류 발생
- `pong` -- 연결 유지 응답

### 설정

```toml
[gateway.websocket]
max_connections = 100
ping_interval_secs = 30
max_message_size_kb = 1024
```

### 관련 페이지

- [게이트웨이 개요](/ko/prx/gateway/)
- [HTTP API](#http-api)

---

## 웹훅 {#webhooks}

PRX는 에이전트 이벤트를 외부 서비스에 알리기 위한 아웃바운드 웹훅을 지원합니다. 웹훅을 통해 CI/CD 시스템, 모니터링 도구, 사용자 정의 워크플로와 통합할 수 있습니다.

### 개요

설정되면 PRX는 특정 이벤트 발생 시 등록된 웹훅 URL로 HTTP POST 요청을 전송합니다:

- **session.created** -- 새 에이전트 세션이 시작됨
- **session.completed** -- 에이전트 세션이 완료됨
- **tool.executed** -- 도구가 호출되어 완료됨
- **error.occurred** -- 오류가 발생함

### 설정

```toml
[[gateway.webhooks]]
url = "https://example.com/webhook"
secret = "your-webhook-secret"
events = ["session.completed", "error.occurred"]
timeout_secs = 10
max_retries = 3
```

### 페이로드 형식

웹훅 페이로드는 표준 필드를 포함하는 JSON 객체입니다:

```json
{
  "event": "session.completed",
  "timestamp": "2026-03-21T10:00:00Z",
  "data": { }
}
```

### 서명 검증

각 웹훅 요청에는 설정된 시크릿으로 페이로드의 HMAC-SHA256 서명을 포함하는 `X-PRX-Signature` 헤더가 포함됩니다.

### 관련 페이지

- [게이트웨이 개요](/ko/prx/gateway/)
- [HTTP API](#http-api)

---

## 미들웨어 {#middleware}

PRX 게이트웨이는 인증, 속도 제한, CORS, 요청 로깅과 같은 횡단 관심사를 처리하기 위해 조합 가능한 미들웨어 스택을 사용합니다.

### 미들웨어 스택

요청은 순서대로 미들웨어 스택을 통과합니다:

1. **요청 로깅** -- 타이밍과 함께 수신 요청을 로깅합니다
2. **CORS** -- 교차 출처 리소스 공유 헤더를 처리합니다
3. **인증** -- Bearer 토큰 또는 API 키를 검증합니다
4. **속도 제한** -- 클라이언트별 요청 제한을 적용합니다
5. **요청 라우팅** -- 적절한 핸들러로 디스패치합니다

### 인증 미들웨어

```toml
[gateway.auth]
enabled = true
method = "bearer"  # "bearer" | "api_key" | "none"
token_secret = "your-secret-key"
```

### 속도 제한

```toml
[gateway.rate_limit]
enabled = true
requests_per_minute = 60
burst_size = 10
```

### CORS

```toml
[gateway.cors]
allowed_origins = ["https://app.example.com"]
allowed_methods = ["GET", "POST", "PUT", "DELETE"]
allowed_headers = ["Authorization", "Content-Type"]
max_age_secs = 86400
```

### 요청 로깅

모든 API 요청은 메서드, 경로, 상태 코드, 응답 시간과 함께 로깅됩니다. 로그 수준을 설정할 수 있습니다:

```toml
[gateway.logging]
level = "info"  # "debug" | "info" | "warn" | "error"
format = "json"  # "json" | "pretty"
```

### 관련 페이지

- [게이트웨이 개요](/ko/prx/gateway/)
- [HTTP API](#http-api)
- [보안](/ko/prx/security/)
