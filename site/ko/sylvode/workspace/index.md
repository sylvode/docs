---
title: 워크스페이스 관리
description: "워크스페이스는 Sylvode의 최상위 조직 단위입니다. 워크스페이스를 생성, 설정, 관리하는 방법을 알아봅니다."
---
# 워크스페이스 관리

**워크스페이스**는 Sylvode의 최상위 조직 단위입니다. 각 워크스페이스는 자체 프로젝트, 멤버, 레이블, 봇 토큰, 웹훅, 워크플로우를 가지며, 사용자는 여러 워크스페이스에 속할 수 있습니다.

## 워크스페이스 생성

로그인한 뒤 **워크스페이스**를 열고 다음 항목으로 워크스페이스를 생성합니다:

| 필드 | 필수 | 설명 |
|-------|----------|-------------|
| 이름 | 예 | 표시 이름 (예: "Engineering Team") |
| 슬러그 | 예 | URL 친화적 식별자. 웹 UI가 이름으로부터 생성합니다 |

워크스페이스를 생성한 사용자가 워크스페이스 **owner**가 됩니다.

## 워크스페이스 구조

```mermaid
graph TB
    WS["Workspace"]
    WS --> P1["Project A<br/>(key: PROJ)"]
    WS --> P2["Project B<br/>(key: API)"]
    WS --> M["Members<br/>owner · admin · member"]
    WS --> BOT["Bot tokens<br/>(opr_ prefix)"]
    WS --> WH["Webhooks"]
    WS --> WF["Workflows"]
    WS --> LB["Labels"]

    P1 --> I1["Issues"]
    P1 --> S1["Sprints"]
    P2 --> I2["Issues"]
    P2 --> S2["Sprints"]
```

레이블은 워크스페이스별로 생성됩니다. [레이블](/ko/sylvode/issues/#labels)을 참조하세요.

## 워크스페이스 페이지

웹 UI는 워크스페이스 관리를 다음 페이지로 나눕니다:

- **프로젝트** -- 워크스페이스의 프로젝트. [프로젝트](#projects)를 참조하세요.
- **멤버** -- 기존 사용자 추가, 역할 변경, 멤버 제거, 봇 토큰 관리. [멤버](#members)를 참조하세요.
- **웹훅** -- 외부 연동을 위한 아웃바운드 웹훅 엔드포인트.
- **워크플로우** -- 커스텀 워크플로우 상태. [워크플로우 상태](/ko/sylvode/issues/#workflow)를 참조하세요.
- **연결** -- 워크스페이스 봇의 메타데이터 전용 작업 기록.
- **Flow** -- 워크스페이스의 Flow 페이지, 내비게이터, Collection.
- **설정** -- 워크스페이스 이름 변경(슬러그는 읽기 전용으로 표시됨) 또는 삭제.

## API 접근

```bash
# List workspaces
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces

# Get workspace details
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>
```

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| POST | `/api/v1/workspaces` | 워크스페이스 생성 (`slug`, `name`) |
| GET | `/api/v1/workspaces` | 워크스페이스 목록 조회 |
| GET | `/api/v1/workspaces/{id}` | 워크스페이스 조회 |
| PUT | `/api/v1/workspaces/{id}` | `name` 또는 `slug` 수정 |
| DELETE | `/api/v1/workspaces/{id}` | 워크스페이스 삭제 |

## 웹훅 {#webhooks}

워크스페이스 웹훅은 이벤트를 HTTP 엔드포인트로 전달하며, `X-Webhook-Signature: sha256=<hex>`에 HMAC-SHA256 서명을 담습니다. 웹훅은 `/api/v1/workspaces/{workspace_id}/webhooks` 아래에서 관리합니다.

웹훅은 정확히 다음 14개 이벤트만 구독할 수 있으며, 웹훅을 생성하거나 수정할 때 그 외의 이벤트 이름은 API가 거부합니다:

| 영역 | 이벤트 |
|------|--------|
| 이슈 | `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed` |
| 댓글 | `comment.created`, `comment.updated`, `comment.deleted` |
| 레이블 | `label.added`, `label.removed` |
| 스프린트 | `sprint.started`, `sprint.completed` |
| AI 작업 | `ai.task_completed`, `ai.task_failed` |

웹 UI의 **웹훅** 페이지에서는 `issue.created`, `issue.updated`, `comment.created`를 선택할 수 있으며, 나머지 이벤트를 구독하려면 API를 사용하세요. 각 전달은 한 번만 전송되며 요청 헤더, 응답 상태, 응답 본문과 함께 기록됩니다. 자동 재시도는 없습니다. 전달 기록은 `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` 아래에서 조회합니다.

모든 전달에는 `Content-Type: application/json`, `User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)`, `X-Webhook-Signature`, `X-Webhook-Event`, `X-Webhook-Delivery` 헤더가 포함됩니다. 사설 주소나 내부 주소로 해석되는 엔드포인트는 [`[outbound]`](../configuration/#outbound-requests)에 등록되어 있지 않으면 거부됩니다. Sylvode Webhook은 이러한 전달을 받아 에이전트로 분배하는 수신기입니다.

## MCP 접근

MCP 서버와 `sylvode` CLI는 설정 파일의 `mcp.workspace_id`로 지정된 워크스페이스 안에서 동작하며, 봇 토큰은 자신이 속한 워크스페이스에서만 작동합니다. `projects.list` 같은 MCP 도구는 해당 워크스페이스를 대상으로 동작하며, 호출마다 워크스페이스를 선택할 수는 없습니다.

## 다음 단계

- [프로젝트](#projects) -- 워크스페이스에서 프로젝트 생성 및 관리
- [멤버 및 권한](#members) -- 멤버, 역할, 봇 토큰

---

## 프로젝트 관리 {#projects}

**프로젝트**는 워크스페이스 안에 있으며 이슈, 스프린트, 폼, 리소스, 거버넌스 제안을 담습니다. 각 프로젝트에는 이슈 식별자의 접두사가 되는 **키**(예: `API`, `FRONT`, `OPS2`)가 있습니다.

### 프로젝트 생성

워크스페이스에서 **프로젝트**를 열고 프로젝트를 생성합니다:

| 필드 | 필수 | 설명 | 예시 |
|-------|----------|-------------|---------|
| 이름 | 예 | 표시 이름 | "Backend API" |
| 키 | 예 | 대문자와 숫자만 허용 | "API" |
| 프로젝트 유형 | 아니요 | `code_project` 같은 시나리오 유형 | `code_project` |
| 설명 | 아니요 | 프로젝트 요약 | "REST API and business logic" |

이슈 식별자는 키와 프로젝트별 일련번호를 조합합니다: `API-1`, `API-2` 등.

프로젝트는 시나리오 템플릿(`scenario_template_key`)으로도 생성할 수 있으며, 이 경우 템플릿의 워크플로우, 폼, 리소스가 설치됩니다. `GET /api/v1/scenario-templates`로 템플릿 목록을 조회합니다.

### 프로젝트 뷰

웹 UI는 프로젝트마다 다음 뷰를 제공합니다:

- **이슈** -- 필터와 검색을 갖춘 목록 뷰.
- **보드** -- 워크플로우 상태마다 열 하나가 있는 칸반 뷰.
- **사이클** -- 스프린트 계획. [스프린트](/ko/sylvode/issues/#sprints)를 참조하세요.
- **폼** -- 유니버설 비즈니스 폼과 그 레코드.

### API 레퍼런스

```bash
# List projects in a workspace
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects

# Create a project
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"name": "Backend API", "key": "API"}'

# Get a project
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/projects/<project_id>
```

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/projects` | 프로젝트 생성 (`key`, `name`, 선택적 `description`, `type_key`, `type_settings`, `scenario_template_key`) |
| GET | `/api/v1/workspaces/{workspace_id}/projects` | 프로젝트 목록 조회 |
| GET | `/api/v1/projects/{id}` | 프로젝트 조회 |
| PUT | `/api/v1/projects/{id}` | 프로젝트 수정 |
| DELETE | `/api/v1/projects/{id}` | 프로젝트 삭제 |
| GET | `/api/v1/export/project/{id}` | 프로젝트 내보내기 |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | 프로젝트 가져오기 |

### MCP 도구

| 도구 | 필수 파라미터 | 설명 |
|------|---------------------|-------------|
| `projects.list` | -- | 봇이 속한 워크스페이스의 프로젝트 목록 조회 |
| `projects.get` | `project_id` | 프로젝트 상세 조회 |
| `projects.create` | `key`, `name` | 프로젝트 생성 |
| `projects.update` | `project_id` | 이름, 키, 설명 또는 유형 수정 |
| `projects.delete` | `project_id` | 프로젝트 삭제 |

`sylvode` CLI는 `projects list`, `projects get <ID>`, `projects create --key <KEY> --name <NAME>`을 제공합니다. [CLI](/ko/sylvode/cli/)를 참조하세요.

### 다음 단계

- [이슈](/ko/sylvode/issues/) -- 프로젝트에서 이슈 생성 및 관리
- [멤버](#members) -- 워크스페이스 역할

---

## 멤버 및 권한 {#members}

Sylvode에는 두 계층의 역할이 있습니다:

- 사용자 계정의 **시스템 역할**: `admin` 또는 `user`. 처음 생성된 계정이 `admin`이 되며, 시스템 관리자는 **Admin → Users**에서 사용자 계정을 관리합니다.
- 각 멤버십의 **워크스페이스 역할**: `owner`, `admin` 또는 `member`.

### 워크스페이스 역할

| 역할 | 지정 방식 | 할 수 있는 일 |
|------|--------------------|----------------|
| **owner** | 워크스페이스를 만든 사용자 | admin이 할 수 있는 모든 일과 함께 `admin` 역할을 지정하거나 변경할 수 있습니다. owner의 역할은 변경할 수 없으며 owner는 제거할 수 없습니다. |
| **admin** | 멤버를 추가하거나 수정할 때 선택 | 멤버 추가 및 제거, `member` 역할 변경, 봇 토큰 생성 및 폐기, 워크스페이스 설정 수정. admin은 `admin` 역할을 지정하거나 다른 admin을 변경할 수 없습니다. |
| **member** | 멤버를 추가하거나 수정할 때 선택 | 워크스페이스의 프로젝트에서 작업합니다. member는 멤버를 추가하거나 제거할 수 없습니다. |

### 멤버 추가

멤버는 기존 사용자 계정이며, 웹 UI에는 이메일 초대 기능이 없습니다. **Workspace → Members**를 열고 이름이나 이메일로 사용자를 검색한 뒤 `admin` 또는 `member`를 선택하여 추가합니다. 아직 계정이 없는 사용자는 먼저 시스템 관리자가 **Admin → Users**에서 만들어야 합니다.

### 멤버 관리

멤버 목록에서 멤버의 역할을 `admin`과 `member` 사이에서 변경하거나(위 규칙에 따름) 멤버를 제거할 수 있습니다.

### 사용자 유형

사용자 계정에는 엔티티 유형이 있습니다:

| 유형 | 설명 | 생성 주체 |
|------|-------------|------------|
| `human` | 이메일과 비밀번호로 로그인하는 사람 | 최초 등록 또는 시스템 관리자 |
| `bot` | 봇 토큰 뒤의 신원 | 봇 토큰 생성 |

봇 토큰을 만들면 토큰의 표시 이름을 가진 봇 사용자도 함께 생성됩니다. 봇 사용자는 활동 피드와 감사 로그에 나타나며, 비밀번호로 로그인할 수 없습니다.

### 봇 토큰 {#bot-tokens}

봇 토큰을 사용하면 AI 어시스턴트, MCP 서버, `sylvode` CLI 및 기타 도구가 API를 호출할 수 있습니다. 각 토큰은:

- `opr_` 접두사를 가지며, 생성 시 한 번만 표시됩니다.
- 하나의 워크스페이스에 속합니다.
- **권한**을 가집니다: `read`(안전한 HTTP 메서드), `write`(안전하지 않은 메서드 추가) 또는 `admin`(워크스페이스 관리자로도 간주). 각 권한은 앞의 권한을 포함하며, 기본값은 `read`입니다.
- 하나의 **전송 표면**에 묶입니다: `rest`(기본값), `mcp_http`, `mcp_sse`, `mcp_stdio`, `cli` 또는 `cli_tools_call`. API는 토큰이 생성될 때 지정된 것과 다른 전송으로 제시되면 해당 토큰을 거부합니다.
- 만료 시각을 가질 수 있습니다.

워크스페이스 owner와 admin만 봇 토큰을 생성하거나 폐기할 수 있습니다.

#### 봇 토큰 생성

웹 UI에서는 **Workspace → Members**에서 표시 이름과 권한을 지정하여 토큰을 만듭니다. 이 토큰은 기본 `rest` 표면을 사용하므로 REST API를 직접 호출하는 용도입니다.

MCP 서버나 CLI용으로는 API로 토큰을 만들고 사용할 표면을 선택합니다. stdio MCP 클라이언트에는 `mcp_stdio`, 공유 MCP 서버의 클라이언트에는 `mcp_http` 또는 `mcp_sse`, `sylvode` CLI에는 `cli`를 사용합니다:

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token of a workspace owner or admin>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
```

응답에는 원본 `token`이 한 번만 포함됩니다. 즉시 복사하세요.

#### 봇 토큰 사용

MCP stdio 전송이나 CLI용 토큰은 설정 파일의 `[mcp]` 섹션에 넣습니다:

```toml
[mcp]
bot_token = "opr_your_token_here"
workspace_id = "your-workspace-uuid"
```

공유 HTTP 또는 SSE MCP 서버의 클라이언트는 자신의 토큰을 `Authorization: Bearer opr_...`로 보냅니다. `rest` 토큰은 API에 직접 사용합니다:

```bash
curl -H "Authorization: Bearer opr_your_token_here" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

### API 레퍼런스

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | 멤버 목록 조회 |
| POST | `/api/v1/workspaces/{workspace_id}/members` | 멤버 추가(`user_id`, `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | 멤버 역할 변경(`role`) |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | 멤버 제거 |
| GET | `/api/v1/workspaces/{workspace_id}/users` | 추가할 사용자 검색(`search`, `limit`) |
| GET | `/api/v1/workspaces/{workspace_id}/bots` | 봇 토큰 목록 조회 |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | 봇 토큰 생성(`name`, 선택 사항 `permissions`, `transport_surface`, `expires_at`) |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | 봇 토큰 폐기 |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | 메타데이터만 담은 봇 작업 기록 목록 조회 |

### MCP 도구

| 도구 | 설명 |
|------|-------------|
| `members.list` | 워크스페이스 멤버와 역할 목록 조회 |
| `bot_operation_logs.list` | 메타데이터만 담은 봇 작업 기록 목록 조회 |

### 다음 단계

- [워크스페이스 관리](/ko/sylvode/workspace/) -- 워크스페이스 설정
- [MCP 서버](/ko/sylvode/mcp-server/) -- AI 어시스턴트에서 봇 토큰 사용
