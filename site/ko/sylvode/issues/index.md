---
title: 이슈 및 추적
description: Sylvode 이슈(작업 항목)는 핵심 작업 단위입니다. 상태, 우선순위, 담당자, 스프린트, 레이블, 댓글로 작업, 버그, 기능을 추적합니다.
---
# 이슈 및 추적

이슈(작업 항목이라고도 함)는 Sylvode의 핵심 작업 단위입니다. 프로젝트 내의 작업, 버그, 기능 또는 추적 가능한 모든 작업을 나타냅니다.

## 이슈 필드

| 필드 | API 이름 | 필수 | 설명 |
|-------|----------|----------|-------------|
| 제목 | `title` | 예 | 작업에 대한 간단한 설명 |
| 설명 | `description` | 아니요 | 상세 설명 |
| 상태 | `state` | 아니요 | 프로젝트 유효 워크플로우의 상태([워크플로우](#workflow) 참조). 기본값은 프로젝트의 기본 상태 |
| 우선순위 | `priority` | 아니요 | `low`, `medium`, `high` 또는 `urgent`. 기본값은 `medium` |
| 담당자 | `assignee_id` | 아니요 | 이슈를 담당하는 사용자(사람 또는 봇) |
| 스프린트 | `sprint_id` | 아니요 | 이슈가 속한 스프린트 |
| 마감일 | `due_at` | 아니요 | 목표 완료 날짜 |
| 레이블 | -- | 아니요 | 레이블 엔드포인트로 추가([레이블](#labels) 참조) |

## 이슈 식별자

각 이슈는 프로젝트 키와 프로젝트별 순차 번호로 구성된, 사람이 읽을 수 있는 식별자를 가집니다:

```
API-1, API-2, API-3, ...
FRONT-1, FRONT-2, ...
```

`GET /api/v1/issues/by-identifier/{identifier}`와 MCP 도구 `work_items.get_by_identifier`로 식별자를 통해 이슈를 조회할 수 있습니다.

## 이슈 생성

### 웹 UI를 통해

1. 프로젝트의 **Issues** 뷰를 엽니다.
2. 이슈를 만들고 제목과 선택 필드를 입력합니다.
3. 저장합니다.

### REST API를 통해

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "title": "Implement user settings page",
    "description": "Add a settings page where users can update their profile.",
    "state": "todo",
    "priority": "medium",
    "assignee_id": "<user_uuid>"
  }'
```

### MCP를 통해

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "title": "Implement user settings page",
      "state": "todo",
      "priority": "medium"
    }
  }
}
```

### CLI를 통해

```bash
sylvode work-items create --project <project_uuid> --title "Implement user settings page" --state todo
```

## 댓글

```bash
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"content": "Fixed in commit abc123. Ready for review."}'
```

댓글에는 `mentions`(사용자 UUID)를 담을 수 있습니다. 댓글은 MCP 도구 `comments.create`, `comments.list`, `comments.delete`와 `sylvode comments list|create`로도 사용할 수 있습니다.

## 활동 피드

변경 사항은 활동 피드에 기록되며, 이슈별, 프로젝트별, 워크스페이스별로 조회할 수 있습니다:

| 엔드포인트 | 범위 |
|----------|-------|
| `GET /api/v1/issues/{issue_id}/activities` | 하나의 이슈 |
| `GET /api/v1/projects/{project_id}/activities` | 하나의 프로젝트 |
| `GET /api/v1/workspaces/{workspace_id}/activities` | 하나의 워크스페이스 |

## 파일 업로드

`POST /api/v1/upload`는 `file` 필드가 있는 `multipart/form-data`를 최대 50 MB까지 받습니다:

```bash
curl -X POST http://localhost:8081/api/v1/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@screenshot.png"
```

또는 내용을 base64로 인코딩하여 MCP로 업로드할 수 있습니다:

```json
{
  "method": "tools/call",
  "params": {
    "name": "files.upload",
    "arguments": {
      "filename": "screenshot.png",
      "content_base64": "<base64_encoded_content>"
    }
  }
}
```

허용되는 확장자: `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`. MCP 도구 `work_items.create`, `work_items.update`, `comments.create`는 `attachments` 인수를 받습니다.

## 검색

`GET /api/v1/search`는 대소문자를 구분하지 않는 부분 문자열 일치로 이슈(제목과 설명), 프로젝트(이름, 키, 설명), 댓글을 검색합니다:

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/search?q=authentication&type=issue&limit=20"
```

`type`은 `issue`, `project` 또는 `comment`이며(생략하면 세 가지 모두), `limit`의 기본값은 50, 최댓값은 100입니다. MCP 도구 `search.all`과 `sylvode search <QUERY>`도 같은 검색을 사용합니다. `work_items.search`는 호출자가 접근할 수 있는 프로젝트 전체에서 작업 항목을 검색합니다.

## MCP 도구

| 도구 | 필수 파라미터 | 설명 |
|------|---------------------|-------------|
| `work_items.list` | `project_id` | 필터와 페이지네이션으로 프로젝트의 이슈 목록 조회 |
| `work_items.get` | `work_item_id` | UUID로 이슈 조회 |
| `work_items.get_by_identifier` | `identifier` | 식별자로 이슈 조회(예: `API-42`) |
| `work_items.create` | `project_id`, `title` | 이슈 생성 |
| `work_items.update` | `work_item_id` | 이슈 수정 |
| `work_items.delete` | `work_item_id` | 이슈 삭제 |
| `work_items.search` | `query` | 이슈 검색 |
| `comments.create` | `work_item_id`, `content` | 댓글 추가 |
| `comments.list` | `work_item_id` | 댓글 목록 조회 |
| `comments.delete` | `comment_id` | 댓글 삭제 |
| `files.upload` | `filename`, `content_base64` | 파일 업로드 |

## 다음 단계

- [워크플로우 상태](#workflow) -- 이슈 수명 주기
- [스프린트 계획](#sprints) -- 이슈를 스프린트로 구성
- [레이블](#labels) -- 이슈 분류

---

## 워크플로우 상태 {#workflow}

Sylvode의 모든 이슈는 워크플로우에서의 위치를 나타내는 **상태**를 가집니다. 칸반 보드는 상태마다 하나의 열을 표시합니다.

Sylvode는 4개 상태로 이루어진 내장 시스템 워크플로우를 기본으로 제공하며, 커스텀 워크플로우도 지원합니다. 프로젝트에 적용되는 워크플로우, 즉 **유효 워크플로우**는 프로젝트, 워크스페이스, 시스템 기본값 순으로 결정됩니다.

### 기본 상태

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> DN["Done"]
```

| 상태 | 키 | 카테고리 | 초기 상태 | 종료 상태 |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `active` | 예 | 아니요 |
| Todo | `todo` | `active` | 아니요 | 아니요 |
| In Progress | `in_progress` | `active` | 아니요 | 아니요 |
| Done | `done` | `done` | 아니요 | 예 |

시스템 기본 워크플로우는 수정할 수 없습니다. 상태를 바꾸려면 커스텀 워크플로우를 만드세요. 이 워크플로우의 `done` 카테고리는 이를 생성하는 마이그레이션이 설정하며, 직접 만드는 상태는 [커스텀 워크플로우](#custom-workflows)에 나열된 카테고리 중에서 고릅니다.

### 상태 변경

API는 새 상태가 프로젝트의 유효 워크플로우에 속하는지만 확인하며, 어떤 상태 다음에 어떤 상태가 올 수 있는지는 제한하지 않습니다. 어떤 상태에서든 다른 어떤 상태로든 설정할 수 있습니다.

유효 워크플로우에 속하지 않는 상태를 보내면 요청이 거부되며, `code`가 `400`이고 메시지에 허용되는 상태 목록(`state must be one of: ...`)이 담긴 오류 엔벨로프가 반환됩니다.

### 커스텀 워크플로우 {#custom-workflows}

프로젝트의 유효 워크플로우는 다음 순서로 결정됩니다:

```
Project workflow  >  Workspace workflow  >  System default
```

워크플로우는 워크스페이스 단위로 생성되어 프로젝트에 할당됩니다. REST API에는 워크스페이스 전체에 워크플로우를 할당하는 엔드포인트가 없습니다. 커스텀 워크플로우는 `workflows` 및 `workflow_states` 테이블에 저장됩니다(마이그레이션 `0024_workflow_config.sql`).

각 상태에는 다음 속성이 있습니다:

| 필드 | 타입 | 설명 |
|-------|------|-------------|
| `key` | string | 기계가 읽을 수 있는 식별자(예: `in_review`), 워크플로우 내에서 고유 |
| `display_name` | string | 사람이 읽을 수 있는 이름(예: "In Review") |
| `category` | string | `unstarted`, `active`, `completed` 또는 `cancelled`(기본값 `active`) |
| `position` | integer | 표시 순서, 워크플로우 내에서 고유 |
| `color` | string | 상태 배지 색상 |
| `is_initial` | boolean | 새 이슈의 기본 상태인지 여부 |
| `is_terminal` | boolean | 이 상태가 완료를 나타내는지 여부 |

#### API로 커스텀 워크플로우 만들기

**1단계 -- 워크스페이스에 워크플로우 생성:**

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/workflows \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Engineering Flow",
    "description": "Adds review and QA states"
  }'
```

**2단계 -- 워크플로우에 상태 추가:**

```bash
curl -X POST http://localhost:8081/api/v1/workflows/<workflow_id>/states \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "key": "in_review",
    "display_name": "In Review",
    "category": "active",
    "position": 4,
    "color": "#f59e0b",
    "is_initial": false,
    "is_terminal": false
  }'
```

**3단계 -- 프로젝트에 워크플로우 할당:**

```bash
curl -X PUT http://localhost:8081/api/v1/projects/<project_id>/workflow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"workflow_id": "<workflow_id>"}'
```

`"workflow_id": null`을 보내면 프로젝트 자체 워크플로우가 제거되어 다시 워크스페이스 또는 시스템 워크플로우가 적용됩니다.

#### 워크플로우 엔드포인트

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/workflows` | 워크플로우 생성(`name`, 선택 사항 `description`) |
| GET | `/api/v1/workspaces/{workspace_id}/workflows` | 워크플로우 목록 조회 |
| GET / PUT / DELETE | `/api/v1/workflows/{workflow_id}` | 워크플로우 조회, 수정 또는 삭제 |
| GET / POST | `/api/v1/workflows/{workflow_id}/states` | 상태 목록 조회 또는 추가 |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | 상태 순서 변경(`state_ids`) |
| PUT / DELETE | `/api/v1/workflow-states/{state_id}` | 상태 수정 또는 삭제 |
| PUT | `/api/v1/projects/{project_id}/workflow` | 프로젝트에 워크플로우 할당(`workflow_id`) |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | 프로젝트의 유효 워크플로우 조회 |

웹 UI에서는 **Workspace → Workflows**에서 워크플로우를 관리합니다.

#### 예시: 6단계 엔지니어링 워크플로우

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> IR["In Review"]
    IR --> QA["QA"]
    QA --> DN["Done"]
```

| 상태 | 키 | 카테고리 | 초기 상태 | 종료 상태 |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `unstarted` | 예 | 아니요 |
| Todo | `todo` | `unstarted` | 아니요 | 아니요 |
| In Progress | `in_progress` | `active` | 아니요 | 아니요 |
| In Review | `in_review` | `active` | 아니요 | 아니요 |
| QA | `qa` | `active` | 아니요 | 아니요 |
| Done | `done` | `completed` | 아니요 | 예 |

### 칸반 보드

프로젝트의 **Board** 뷰는 유효 워크플로우의 상태마다 하나의 열을 상태 순서대로 두고 이슈를 카드로 표시합니다. `GET /api/v1/projects/{project_id}/board`가 보드 데이터를 반환합니다.

### API로 상태 업데이트

```bash
# Move an issue to "in_progress"
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"state": "in_progress"}'
```

### MCP로 상태 업데이트

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.update",
    "arguments": {
      "work_item_id": "<issue_uuid>",
      "state": "in_progress"
    }
  }
}
```

### 우선순위 수준

| 우선순위 | 값 |
|----------|-------|
| 낮음 | `low` |
| 보통 | `medium`(기본값) |
| 높음 | `high` |
| 긴급 | `urgent` |

### 다음 단계

- [스프린트 계획](#sprints) -- 이슈를 스프린트로 구성
- [레이블](#labels) -- 이슈 분류
- [이슈 개요](/ko/sylvode/issues/) -- 이슈 필드

---

## 스프린트 관리 {#sprints}

스프린트는 작업을 구성하고 추적하기 위한 시간 제한 반복입니다. 각 스프린트는 프로젝트에 속하며 이름, 선택적 날짜, 상태를 가집니다. 웹 UI에서는 프로젝트의 **사이클** 뷰에서 스프린트를 관리합니다.

### 스프린트 생성

#### API를 통해

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/sprints \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Sprint 1",
    "start_date": "2026-03-24",
    "end_date": "2026-04-07"
  }'
```

#### MCP를 통해

```json
{
  "method": "tools/call",
  "params": {
    "name": "sprints.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "name": "Sprint 1",
      "start_date": "2026-03-24",
      "end_date": "2026-04-07"
    }
  }
}
```

### 스프린트 필드

| 필드 | API 이름 | 필수 | 설명 |
|-------|----------|----------|-------------|
| 이름 | `name` | 예 | 스프린트 이름 (예: "Sprint 1") |
| 설명 | `description` | 아니요 | 스프린트 목표 또는 메모 |
| 시작 날짜 | `start_date` | 아니요 | 스프린트 시작 날짜 |
| 종료 날짜 | `end_date` | 아니요 | 스프린트 종료 날짜 |
| 상태 | `status` | 아니요 | `planned`(기본값), `active`, `completed`, `cancelled` |

상태는 스프린트를 생성하거나 수정할 때 명시적으로 설정합니다. 스프린트 상태를 `active`로 바꾸면 웹훅 이벤트 `sprint.started`가 발생하고, `completed`로 바꾸면 `sprint.completed`가 발생합니다.

### 스프린트에 이슈 할당

이슈의 `sprint_id`를 설정합니다:

```bash
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"sprint_id": "<sprint_uuid>"}'
```

MCP 도구 `work_items.create`와 `work_items.update`도 `sprint_id`를 받습니다.

### 스프린트 엔드포인트

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| POST | `/api/v1/projects/{project_id}/sprints` | 스프린트 생성 |
| GET | `/api/v1/projects/{project_id}/sprints` | 프로젝트의 스프린트 목록 조회 |
| PUT | `/api/v1/sprints/{id}` | 스프린트 수정 (상태 포함) |
| DELETE | `/api/v1/sprints/{id}` | 스프린트 삭제 |

### 스프린트 계획 워크플로우

일반적인 사이클:

1. 시작 날짜와 종료 날짜를 지정해 **스프린트를 생성**합니다. 처음 상태는 `planned`입니다.
2. **백로그를 검토**하고 포함할 이슈에 `sprint_id`를 설정합니다.
3. 스프린트 이슈의 **우선순위와 담당자를 설정**합니다.
4. 상태를 `active`로 설정해 **스프린트를 시작**합니다.
5. 보드에서 **진행 상황을 추적**합니다.
6. 상태를 `completed`로 설정해 **스프린트를 완료**합니다.

### MCP 도구

| 도구 | 필수 파라미터 | 설명 |
|------|---------------------|-------------|
| `sprints.list` | `project_id` | 프로젝트의 스프린트 목록 조회 |
| `sprints.create` | `project_id`, `name` | 스프린트 생성. 선택적 `description`, `start_date`, `end_date`, `status` |
| `sprints.update` | `sprint_id` | 이름, 날짜 또는 상태 수정 |
| `sprints.delete` | `sprint_id` | 스프린트 삭제 |

CLI는 `sylvode sprints list --project <PROJECT>`를 제공합니다.

### 다음 단계

- [워크플로우 상태](#workflow) -- 이슈 상태
- [레이블](#labels) -- 이슈 분류
- [이슈 개요](/ko/sylvode/issues/) -- 이슈 필드

---

## 레이블 {#labels}

레이블은 이슈를 분류하고 필터링합니다. 각 레이블에는 이름, 색상, 선택적 설명이 있습니다. 레이블은 **워크스페이스**에 속합니다. 워크스페이스의 모든 프로젝트가 레이블을 사용할 수 있으며, 프로젝트의 레이블 목록을 조회하면 해당 워크스페이스의 레이블이 반환됩니다.

### 레이블 생성

#### API를 통해

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/labels \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "bug",
    "color": "#ef4444",
    "description": "Something is not working"
  }'
```

`name`은 필수이고 `color`와 `description`은 선택 사항입니다.

#### MCP를 통해

```json
{
  "method": "tools/call",
  "params": {
    "name": "labels.create",
    "arguments": {
      "name": "bug",
      "color": "#ef4444"
    }
  }
}
```

### 레이블 구성 예시

다음은 제안일 뿐이며, Sylvode가 레이블을 자동으로 만들어 주지는 않습니다.

#### 유형별

| 레이블 | 색상 | 설명 |
|-------|-------|-------------|
| `bug` | `#ef4444` (빨간색) | 무언가가 고장남 |
| `feature` | `#3b82f6` (파란색) | 새 기능 요청 |
| `enhancement` | `#8b5cf6` (보라색) | 기존 기능 개선 |
| `documentation` | `#06b6d4` (청록색) | 문서 업데이트 |
| `refactor` | `#f59e0b` (호박색) | 코드 리팩토링 |

#### 우선순위별

| 레이블 | 색상 | 설명 |
|-------|-------|-------------|
| `P0-critical` | `#dc2626` (빨간색) | 프로덕션 중단 |
| `P1-high` | `#ea580c` (주황색) | 주요 기능 고장 |
| `P2-medium` | `#eab308` (노란색) | 치명적이지 않은 문제 |
| `P3-low` | `#22c55e` (초록색) | 있으면 좋음 |

### 이슈에 레이블 추가

#### API를 통해

```bash
# Add one label to an issue
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/<label_id> \
  -H "Authorization: Bearer <token>"

# Add several labels at once
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/batch \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"label_ids": ["<label_uuid>", "<label_uuid>"]}'
```

#### MCP를 통해

| 도구 | 필수 파라미터 | 설명 |
|------|---------------------|-------------|
| `work_items.add_label` | `work_item_id`, `label_id` | 레이블 하나 추가 |
| `work_items.add_labels` | `work_item_id`, `label_ids` | 여러 레이블 추가 |
| `work_items.remove_label` | `work_item_id`, `label_id` | 레이블 제거 |
| `work_items.list_labels` | `work_item_id` | 이슈의 레이블 목록 조회 |

### 레이블 엔드포인트

| 메서드 | 엔드포인트 | 설명 |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/labels` | 레이블 생성 |
| GET | `/api/v1/workspaces/{workspace_id}/labels` | 워크스페이스 레이블 목록 조회 |
| GET | `/api/v1/projects/{project_id}/labels` | 프로젝트에서 사용할 수 있는 레이블 목록 조회 |
| PUT | `/api/v1/labels/{id}` | 레이블 수정 |
| DELETE | `/api/v1/labels/{id}` | 레이블 삭제 |
| GET | `/api/v1/issues/{issue_id}/labels` | 이슈의 레이블 목록 조회 |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | 이슈에 레이블 추가 |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | 여러 레이블 추가 (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | 이슈에서 레이블 제거 |

### 레이블 관리 MCP 도구

| 도구 | 필수 파라미터 | 설명 |
|------|---------------------|-------------|
| `labels.list` | -- | 워크스페이스 레이블 목록 조회 |
| `labels.list_by_project` | `project_id` | 프로젝트에서 사용할 수 있는 레이블 목록 조회 |
| `labels.create` | `name` | 레이블 생성. `color`는 선택 사항 |
| `labels.update` | `label_id` | 이름, 색상 또는 설명 수정 |
| `labels.delete` | `label_id` | 레이블 삭제 |

CLI는 `sylvode labels list [--project <PROJECT>]`를 제공합니다.

### 다음 단계

- [이슈 개요](/ko/sylvode/issues/) -- 이슈 필드
- [워크플로우 상태](#workflow) -- 이슈 생명주기
- [스프린트 계획](#sprints) -- 레이블이 지정된 이슈를 스프린트로 구성
