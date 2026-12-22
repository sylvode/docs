---
title: REST API 개요
description: "Sylvode는 워크스페이스, 프로젝트, 이슈, 거버넌스, 폼, Flow 등을 위한 REST API를 /api/v1 아래에 제공합니다. 응답 엔벨로프, 오류 코드, 페이지네이션, 헬스 체크를 다룹니다."
---
# REST API 개요

Sylvode는 **Rust**와 **Axum**으로 구축된 REST API를 제공합니다. 모든 라우트는 `/api/v1` 아래에 있으며, 버전이 없는 `/health`와 `/ready`만 예외입니다. 요청과 응답은 JSON이며, 요청은 JWT 액세스 토큰 또는 워크스페이스 봇 토큰으로 인증합니다.

## 기본 URL

```
http://localhost:8081/api/v1
```

`8081`은 번들 compose 스택이 공개하는 API 포트이자 API 자체의 기본 리슨 포트입니다. 프론트엔드의 nginx가 `/api`를 API로 프록시하므로, 프론트엔드를 거치면 같은 API에 `http://localhost:3000/api/v1`로 접근할 수 있습니다. 프로덕션 배포에서는 보통 프론트엔드 URL을 통해 API를 노출합니다.

## 응답 형식

응답은 하나의 JSON 엔벨로프를 사용합니다.

### 성공

```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

### 오류

```json
{
  "code": 400,
  "message": "Detailed error description"
}
```

::: warning HTTP 상태
오류는 엔벨로프 안에서 보고됩니다. API 응답의 HTTP 상태는 성공이든 오류든 `200`이므로, HTTP 상태가 아니라 `code`를 확인하세요.
:::

엔벨로프 오류 코드:

| 코드 | 의미 |
|------|---------|
| 400 | 잘못된 요청 (유효성 검사 오류) |
| 401 | 미인증 (토큰이 없거나 유효하지 않음) |
| 403 | 금지됨 (권한 부족) |
| 404 | 찾을 수 없음 |
| 409 | 충돌 (예: 이미 등록된 이메일) |
| 500 | 내부 오류 또는 데이터베이스 오류 |

Flow 및 기타 최신 엔드포인트는 오류 엔벨로프에 안정적인 `error_code` 문자열과, 필요한 경우 `details` 객체를 추가합니다.

## API 카테고리

모든 경로는 `/api/v1` 기준 상대 경로입니다:

| 카테고리 | 경로 | 설명 |
|----------|-------|-------------|
| [인증](#authentication) | `/auth/*` | 등록, 로그인, 토큰 갱신, 로그아웃, 현재 사용자 |
| 관리자 | `/admin/*` | 사용자 관리 및 통계 (시스템 관리자) |
| 워크스페이스 및 멤버 | `/workspaces`, `/workspaces/{id}/members`, `/workspaces/{id}/users` | 워크스페이스, 멤버, 사용자 검색 |
| 봇 토큰 | `/workspaces/{id}/bots`, `/workspaces/{id}/bot-operation-logs` | 봇 토큰 관리 및 작업 기록 |
| 프로젝트 | `/workspaces/{id}/projects`, `/projects/{id}` | 프로젝트 CRUD, 리소스, 컨텍스트, 플러그인 |
| 이슈 | `/projects/{id}/issues`, `/issues/{id}`, `/issues/by-identifier/{identifier}` | 이슈 CRUD, 댓글, 레이블, 활동 |
| 보드 | `/projects/{id}/board` | 칸반 보드 데이터 |
| 워크플로우 | `/workspaces/{id}/workflows`, `/workflows/*`, `/workflow-states/*` | 커스텀 워크플로우 |
| 스프린트 | `/projects/{id}/sprints`, `/sprints/{id}` | 스프린트 CRUD |
| 레이블 | `/workspaces/{id}/labels`, `/labels/{id}` | 레이블 CRUD |
| 검색 | `/search` | 이슈, 프로젝트, 댓글에 대한 부분 문자열 검색 |
| 거버넌스 | `/proposals/*`, `/decisions/*`, `/governance/*`, `/trust-scores/*`, `/vetoers`, `/impact-reviews/*`, `/proposal-templates/*` | 거버넌스 센터 |
| AI | `/projects/{id}/ai-participants/*`, `/projects/{id}/ai/tasks`, `/ai/callbacks/*` | AI 참여자, 작업, 콜백 |
| 폼 | `/forms/*`, `/form-records/*`, `/form-views/*`, `/form-attachments/*` | 유니버설 폼 |
| Flow | `/workspaces/{id}/features/flow`, `/flow/*`, `/collab/*` | Flow 객체 및 협업 |
| 파일 | `/upload`, `/uploads/*` | 파일 업로드 및 다운로드 |
| 웹훅 | `/workspaces/{id}/webhooks/*` | 웹훅 CRUD 및 전달 기록 |
| 알림 | `/notifications/*` | 앱 내 알림 |

핵심 모듈의 엔드포인트는 [엔드포인트 레퍼런스](#endpoints)를 참조하세요.

## 콘텐츠 유형

`POST`, `PUT`, `PATCH` 요청은 `Content-Type: application/json`을 보냅니다. 단, 파일 업로드는 `multipart/form-data`를 사용합니다.

## 페이지네이션

페이지네이션을 지원하는 목록 엔드포인트는 `page`와 `per_page`를 받습니다:

```bash
curl "http://localhost:8081/api/v1/projects/<id>/issues?page=1&per_page=20" \
  -H "Authorization: Bearer <token>"
```

이슈의 경우 `per_page`의 기본값은 15이고 최대 100까지입니다.

## 검색

검색 엔드포인트는 대소문자를 구분하지 않는 부분 문자열 일치로 이슈, 프로젝트, 댓글을 찾습니다:

```bash
curl "http://localhost:8081/api/v1/search?q=authentication" \
  -H "Authorization: Bearer <token>"
```

## 헬스 체크

다음 두 엔드포인트는 인증이 필요 없습니다:

```bash
# Liveness: {"code":0,"message":"success","data":{"status":"ok","service":"api"}}
curl http://localhost:8081/health

# Readiness: pings the database
curl http://localhost:8081/ready
```

## 다음 단계

- [인증](#authentication) -- JWT 인증과 봇 토큰
- [엔드포인트 레퍼런스](#endpoints) -- 엔드포인트 목록
- [MCP 서버](/ko/sylvode/mcp-server/) -- 140개 도구를 갖춘 AI 친화적 인터페이스

---

## 인증 {#authentication}

Sylvode는 사용자에게 **JWT 액세스 토큰과 리프레시 토큰**을, AI 어시스턴트, MCP 서버, `sylvode` CLI 및 기타 자동화에는 **봇 토큰**을 사용합니다.

### 사용자 인증 (JWT)

#### 등록

`POST /api/v1/auth/register`는 `email`, `name`, `password`(8자 이상)를 받습니다:

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "Jane Doe",
    "password": "SecurePassword123"
  }'
```

응답:

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "Jane Doe",
      "role": "admin"
    },
    "tokens": {
      "access_token": "eyJ...",
      "refresh_token": "eyJ...",
      "token_type": "Bearer",
      "access_expires_in": 1296000,
      "refresh_expires_in": 1728000
    }
  }
}
```

응답은 액세스 토큰과 리프레시 토큰을 쿠키로도 설정합니다.

::: tip 등록할 수 있는 사람
데이터베이스에 사용자가 없는 동안에는 등록이 열려 있으며, 새 계정은 시스템 역할 `admin`을 받습니다. 그 이후에는 요청에 시스템 관리자의 액세스 토큰이 있어야 하며, 새 계정은 역할 `user`를 받습니다. 웹 UI에는 가입 페이지가 없으며, 관리자가 **Admin → Users**에서 계정을 만듭니다.
:::

#### 로그인

```bash
curl -X POST http://localhost:8081/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123"
  }'
```

응답은 등록 응답과 같은 형태로, `role`이 포함된 `user`와 `tokens`를 담고 있습니다. 봇 사용자는 로그인할 수 없습니다.

#### 액세스 토큰 사용

액세스 토큰을 `Authorization` 헤더에 담아 보냅니다:

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/workspaces
```

#### 토큰 갱신

액세스 토큰이 만료되면 리프레시 토큰으로 새 토큰 쌍을 받습니다. 리프레시 토큰은 요청 본문에 담거나, 브라우저에서는 `refresh_token` 쿠키로 보낼 수 있습니다:

```bash
curl -X POST http://localhost:8081/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "eyJ..."}'
```

#### 현재 사용자

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/auth/me
```

`role`(`admin` 또는 `user`)을 포함한 현재 사용자를 반환합니다.

### 토큰 설정

토큰 서명과 유효 기간은 환경 변수가 아니라 설정 파일의 `[auth]` 섹션에서 지정합니다:

| 키 | 기본값 | 설명 |
|-----|---------|-------------|
| `jwt_secret` | 없음, **필수** | 모든 액세스 토큰과 리프레시 토큰에 서명합니다. 16자 이상이며, 16진수 64자를 권장합니다 |
| `access_ttl_seconds` | `1296000`(15일) | 액세스 토큰 유효 기간 |
| `refresh_ttl_seconds` | `1728000`(20일) | 리프레시 토큰 유효 기간 |

```toml
[auth]
jwt_secret = "<output of openssl rand -hex 32>"
access_ttl_seconds = 86400
refresh_ttl_seconds = 1728000
```

::: danger 프로덕션 보안
`jwt_secret`은 `openssl rand -hex 32`로 생성하고 비밀로 유지하세요. 이 값을 교체하면 발급된 모든 토큰이 무효화됩니다. 플레이스홀더 값은 시작 시 거부됩니다.
:::

### 봇 토큰 인증

봇 토큰은 AI 어시스턴트와 자동화 도구를 인증합니다. 봇 토큰은 하나의 워크스페이스에 속하며 `opr_` 접두사를 사용합니다.

#### 봇 토큰 생성

워크스페이스 소유자와 관리자는 웹 UI(**Workspace → Members**) 또는 API로 봇 토큰을 만듭니다:

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "rest"}'
```

응답에는 원본 `token`이 한 번만 포함됩니다.

#### 봇 토큰 사용

봇 토큰은 액세스 토큰과 같은 방식으로 보냅니다:

```bash
curl -H "Authorization: Bearer opr_abc123..." \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

#### 봇 토큰 속성

| 속성 | 설명 |
|----------|-------------|
| 접두사 | `opr_` |
| 범위 | 하나의 워크스페이스 |
| 권한 | `read`(안전한 HTTP 메서드, 기본값), `write`(안전하지 않은 메서드 추가), `admin`(워크스페이스 관리자로도 간주) |
| 전송 표면 | `rest`(기본값), `mcp_http`, `mcp_sse`, `mcp_stdio`, `cli` 또는 `cli_tools_call`. 그 외의 전송에서는 토큰이 거부됩니다 |
| 만료 | 선택 사항 `expires_at` |
| 신원 | 봇 사용자를 생성하며, 작업은 해당 봇 이름으로 기록됩니다 |

웹 UI에서 만든 토큰은 `rest` 표면을 사용합니다. MCP 서버와 CLI에 대해서는 [봇 토큰](/ko/sylvode/workspace/#bot-tokens)을 참조하세요.

### 인증 엔드포인트 요약

| 엔드포인트 | 메서드 | 설명 |
|----------|--------|-------------|
| `/api/v1/auth/register` | POST | 계정 생성. 사용자가 없는 동안에는 공개되며, 이후에는 시스템 관리자의 토큰이 필요 |
| `/api/v1/auth/login` | POST | 로그인 및 토큰 발급 |
| `/api/v1/auth/refresh` | POST | 토큰 쌍 갱신 |
| `/api/v1/auth/logout` | POST | 로그아웃 |
| `/api/v1/auth/me` | GET | 현재 사용자 |
| `/api/v1/auth/me/profile` | PUT | 이름, 이메일, 아바타 수정 |
| `/api/v1/auth/me/password` | PUT | 비밀번호 변경 |
| `/api/v1/auth/me/preferences` | GET, PUT | 알림 환경설정 |

### 다음 단계

- [엔드포인트 레퍼런스](#endpoints) -- 엔드포인트 목록
- [MCP 서버](/ko/sylvode/mcp-server/) -- MCP에서 봇 토큰 사용
- [멤버 및 권한](/ko/sylvode/workspace/#members) -- 역할

---

## API 엔드포인트 레퍼런스 {#endpoints}

이 페이지는 핵심 모듈의 엔드포인트를 나열합니다. 별도로 명시하지 않는 한 모든 경로는 `/api/v1` 아래에 있으며, 표시된 경우를 제외하고 모두 인증이 필요합니다. 폼(Forms), Flow, 플러그인, 프로젝트 타입, 시나리오 템플릿에는 여기에 나열되지 않은 추가 엔드포인트가 있습니다. 모든 라우트는 `apps/api/src/main.rs`에서 등록됩니다.

경로 매개변수는 `{name}` 형식으로 표기합니다.

### 인증

| 메서드 | 엔드포인트 | 설명 | 인증 |
|--------|----------|-------------|------|
| POST | `/api/v1/auth/register` | 계정 생성. 사용자가 한 명도 없을 때만 공개됨 | 첫 계정 이후에는 관리자 토큰 |
| POST | `/api/v1/auth/login` | 로그인 및 토큰 받기 | 없음 |
| POST | `/api/v1/auth/refresh` | 토큰 쌍 갱신 | 없음 (리프레시 토큰) |
| POST | `/api/v1/auth/logout` | 로그아웃 | -- |
| GET | `/api/v1/auth/me` | 현재 사용자 | 예 |
| PUT | `/api/v1/auth/me/profile` | 프로필 업데이트 | 예 |
| PUT | `/api/v1/auth/me/password` | 비밀번호 변경 | 예 |
| GET, PUT | `/api/v1/auth/me/preferences` | 알림 환경설정 | 예 |

### 워크스페이스

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces` | 사용자의 워크스페이스 나열 |
| POST | `/api/v1/workspaces` | 워크스페이스 생성 (`slug`, `name`) |
| GET | `/api/v1/workspaces/{id}` | 워크스페이스 조회 |
| PUT | `/api/v1/workspaces/{id}` | 워크스페이스 업데이트 |
| DELETE | `/api/v1/workspaces/{id}` | 워크스페이스 삭제 |
| GET | `/api/v1/workspaces/{workspace_id}/activities` | 워크스페이스 활동 피드 |

### 워크스페이스 멤버

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | 멤버 나열 |
| POST | `/api/v1/workspaces/{workspace_id}/members` | 멤버 추가 (`user_id`, `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | 멤버 역할 변경 |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | 멤버 제거 |
| GET | `/api/v1/workspaces/{workspace_id}/users` | 추가할 사용자 검색 |

### 봇 토큰

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/bots` | 봇 토큰 나열 |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | 봇 토큰 생성 |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | 봇 토큰 폐기 |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | 봇 작업 기록 |

### 프로젝트

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/projects` | 프로젝트 나열 |
| POST | `/api/v1/workspaces/{workspace_id}/projects` | 프로젝트 생성 |
| GET | `/api/v1/projects/{id}` | 프로젝트 조회 |
| PUT | `/api/v1/projects/{id}` | 프로젝트 업데이트 |
| DELETE | `/api/v1/projects/{id}` | 프로젝트 삭제 |
| GET | `/api/v1/projects/{project_id}/activities` | 프로젝트 활동 피드 |
| GET | `/api/v1/projects/{project_id}/board` | 칸반 보드 데이터 |
| GET | `/api/v1/export/project/{id}` | 프로젝트 내보내기 |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | 프로젝트 가져오기 |

### 이슈 (작업 항목)

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/issues` | 이슈 나열 (`page`, `per_page`, `state`, `assignee_id`, `priority`, `label_ids`, `sort_by`, `sort_order`) |
| POST | `/api/v1/projects/{project_id}/issues` | 이슈 생성 |
| GET | `/api/v1/issues/{id}` | UUID로 이슈 조회 |
| GET | `/api/v1/issues/by-identifier/{identifier}` | 식별자(예: `API-42`)로 이슈 조회 |
| PUT | `/api/v1/issues/{id}` | 이슈 업데이트 |
| DELETE | `/api/v1/issues/{id}` | 이슈 삭제 |
| GET | `/api/v1/issues/{issue_id}/activities` | 이슈 활동 피드 |
| GET | `/api/v1/my/issues` | 현재 사용자의 이슈 |

#### 이슈 필드 (생성/업데이트)

```json
{
  "title": "string (required on create)",
  "description": "string",
  "state": "a state key of the project's effective workflow",
  "priority": "low | medium | high | urgent",
  "assignee_id": "uuid",
  "sprint_id": "uuid",
  "due_at": "date-time"
}
```

### 댓글

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/issues/{issue_id}/comments` | 이슈의 댓글 나열 |
| POST | `/api/v1/issues/{issue_id}/comments` | 댓글 생성 (`content`, 선택적 `mentions`) |
| PUT | `/api/v1/comments/{id}` | 댓글 업데이트 |
| DELETE | `/api/v1/comments/{id}` | 댓글 삭제 |

### 레이블

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/labels` | 워크스페이스 레이블 나열 |
| POST | `/api/v1/workspaces/{workspace_id}/labels` | 레이블 생성 |
| GET | `/api/v1/projects/{project_id}/labels` | 프로젝트에서 사용할 수 있는 레이블 |
| PUT | `/api/v1/labels/{id}` | 레이블 업데이트 |
| DELETE | `/api/v1/labels/{id}` | 레이블 삭제 |
| GET | `/api/v1/issues/{issue_id}/labels` | 이슈의 레이블 나열 |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | 이슈에 레이블 추가 |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | 여러 레이블 추가 (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | 이슈에서 레이블 제거 |

### 스프린트

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/sprints` | 스프린트 나열 |
| POST | `/api/v1/projects/{project_id}/sprints` | 스프린트 생성 |
| PUT | `/api/v1/sprints/{id}` | 스프린트 업데이트 |
| DELETE | `/api/v1/sprints/{id}` | 스프린트 삭제 |

### 워크플로우

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET, POST | `/api/v1/workspaces/{workspace_id}/workflows` | 워크플로우 나열 또는 생성 |
| GET, PUT, DELETE | `/api/v1/workflows/{workflow_id}` | 워크플로우 조회, 업데이트 또는 삭제 |
| GET, POST | `/api/v1/workflows/{workflow_id}/states` | 상태 나열 또는 추가 |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | 상태 순서 변경 |
| PUT, DELETE | `/api/v1/workflow-states/{state_id}` | 상태 업데이트 또는 삭제 |
| PUT | `/api/v1/projects/{project_id}/workflow` | 프로젝트에 워크플로우 할당 |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | 프로젝트의 유효 워크플로우 |

### 제안

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/proposals` | 제안 나열 (`status`, `proposal_type`, `domain`, `page`, `per_page`, `sort`) |
| POST | `/api/v1/proposals` | 제안 생성 |
| GET, PATCH, DELETE | `/api/v1/proposals/{id}` | 제안 조회, 업데이트 또는 삭제 (업데이트와 삭제는 `draft` 상태에서만 가능) |
| POST | `/api/v1/proposals/{id}/submit` | 초안 제출 (작성자) |
| POST | `/api/v1/proposals/{id}/start-voting` | 투표 시작 (작성자) |
| POST | `/api/v1/proposals/{id}/archive` | 보관 (작성자 또는 관리자) |
| GET, POST | `/api/v1/proposals/{id}/votes` | 투표 나열 또는 투표 행사 (`choice`, `reason`) |
| DELETE | `/api/v1/proposals/{id}/votes/mine` | 내 투표 철회 |
| GET, POST | `/api/v1/proposals/{id}/comments` | 제안 댓글 나열 또는 추가 |
| GET, POST | `/api/v1/proposals/{id}/issues` | 이슈 나열 또는 연결 |
| DELETE | `/api/v1/proposals/{proposal_id}/issues/{issue_id}` | 이슈 연결 해제 |
| GET | `/api/v1/proposals/{id}/decision` | 제안의 결정 |
| GET | `/api/v1/proposals/{id}/timeline`, `/api/v1/proposals/{id}/chain` | 타임라인과 체인 |

### 거부권

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET, POST, DELETE | `/api/v1/proposals/{id}/veto` | 거부권 조회, 행사 또는 철회 |
| POST | `/api/v1/proposals/{id}/veto/escalation` | 거부권 에스컬레이션 (제안 작성자) |
| POST | `/api/v1/proposals/{id}/veto/escalation/vote` | 에스컬레이션 투표 (`overturn`) |
| GET, POST, DELETE | `/api/v1/vetoers` | 거부권자 나열, 부여 또는 회수 |

### 거버넌스와 결정

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET, PUT | `/api/v1/governance/config` | 프로젝트별 거버넌스 설정 (`project_id`) |
| GET | `/api/v1/governance/audit-logs` | 거버넌스 감사 로그 |
| GET | `/api/v1/decisions` | 결정 나열 |
| GET | `/api/v1/decisions/{id}` | 결정 조회 |
| GET | `/api/v1/decisions/analytics` | 결정 분석 |
| GET, POST, PATCH, DELETE | `/api/v1/proposals/{id}/impact-review` | 제안의 영향 검토 |
| GET | `/api/v1/impact-reviews` | 영향 검토 나열 |
| GET, POST, PUT, DELETE | `/api/v1/proposal-templates`, `/api/v1/proposal-templates/{id}` | 제안 템플릿 |

### 신뢰 점수

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/trust-scores` | 신뢰 점수 나열 |
| GET | `/api/v1/trust-scores/{user_id}` | 사용자의 신뢰 점수 |
| GET | `/api/v1/trust-scores/{user_id}/history` | 사용자의 점수 이력 |
| GET | `/api/v1/trust-scores/{user_id}/{domain}` | 한 도메인에서의 사용자 점수 |
| GET, POST | `/api/v1/trust-scores/appeals` | 이의 신청 나열 또는 제출 (`log_id`, `reason`) |
| GET, PATCH, DELETE | `/api/v1/trust-scores/appeals/{id}` | 이의 신청 조회, 검토 또는 삭제 |

### AI 참여자와 작업

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET, POST | `/api/v1/projects/{project_id}/ai-participants` | AI 참여자 나열 또는 등록 |
| GET, PATCH, DELETE | `/api/v1/projects/{project_id}/ai-participants/{id}` | AI 참여자 조회, 업데이트 또는 제거 |
| GET | `/api/v1/projects/{project_id}/ai-participants/{id}/stats` | AI 참여자 통계 |
| GET, POST | `/api/v1/projects/{project_id}/ai/tasks` | AI 작업 나열 또는 생성 |
| POST | `/api/v1/ai/callbacks/task/{task_id}/progress` | 작업 진행 상황 보고 |
| POST | `/api/v1/ai/callbacks/task/{task_id}/complete` | 작업 완료 처리 |
| POST | `/api/v1/ai/callbacks/task/{task_id}/fail` | 작업 실패 처리 |

### 파일 업로드

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| POST | `/api/v1/upload` | 파일 업로드 (`multipart/form-data`, 필드 `file`, 최대 50 MB) |
| GET | `/api/v1/uploads/{file_name}` | 업로드된 파일 다운로드 |

허용되는 확장자: `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`.

### 웹훅

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/webhooks` | 웹훅 나열 |
| POST | `/api/v1/workspaces/{workspace_id}/webhooks` | 웹훅 생성 (`url`, `events`, 선택적으로 `name`, `secret`, `active`, `bot_user_id`) |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | 웹훅 조회 |
| PATCH | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | 웹훅 업데이트 |
| DELETE | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | 웹훅 삭제 |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` | 전달 기록 |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries/{delivery_id}` | 단일 전달 기록 |

`events`는 정확히 다음 14개 이름만 허용합니다: `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`. [워크스페이스 웹훅](/ko/sylvode/workspace/#webhooks)을 참조하세요.

### 알림

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/notifications` | 알림 나열 |
| GET | `/api/v1/notifications/unread-count` | 읽지 않은 알림 수 |
| PATCH 또는 PUT | `/api/v1/notifications/{id}/read` | 하나를 읽음으로 표시 |
| PATCH 또는 PUT | `/api/v1/notifications/read-all` | 모두 읽음으로 표시 |
| DELETE | `/api/v1/notifications/{id}` | 알림 삭제 |

### 검색

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/search?q=<query>` | 이슈, 프로젝트, 댓글에 대한 부분 문자열 검색 (`type`, `limit`) |

### 관리

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET, POST | `/api/v1/admin/users` | 사용자 나열 또는 생성 (시스템 관리자) |
| GET, PUT, DELETE | `/api/v1/admin/users/{id}` | 사용자 조회, 업데이트 또는 삭제 (시스템 관리자) |
| PATCH | `/api/v1/admin/users/{id}/status` | 사용자 활성화 또는 비활성화 |
| PUT | `/api/v1/admin/users/{id}/password` | 사용자 비밀번호 재설정 |
| GET | `/api/v1/admin/stats` | 시스템 통계 |

### 상태 확인

이 두 경로는 `/api/v1` 바깥에 있습니다.

| 메서드 | 엔드포인트 | 설명 | 인증 |
|--------|----------|-------------|------|
| GET | `/health` | 활성 상태(Liveness) | 없음 |
| GET | `/ready` | 준비 상태(Readiness), 데이터베이스 핑 포함 | 없음 |

### 다음 단계

- [인증](#authentication) -- 토큰
- [API 개요](/ko/sylvode/api/) -- 응답 형식 및 규칙
- [MCP 서버](/ko/sylvode/mcp-server/) -- AI 친화적 인터페이스
