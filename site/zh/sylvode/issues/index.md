---
title: Issue 与跟踪
description: Sylvode 的 Issue（工作项）是核心工作单元。通过状态、优先级、负责人、Sprint、标签和评论跟踪任务、Bug 和功能。
---
# Issue 与跟踪

Issue（也称为工作项）是 Sylvode 的核心工作单元。它们代表项目中的任务、Bug、功能或任何其他可跟踪的工作。

## Issue 字段

| 字段 | API 名称 | 必填 | 说明 |
|------|----------|------|------|
| 标题 | `title` | 是 | 工作的简短描述 |
| 描述 | `description` | 否 | 详细描述 |
| 状态 | `state` | 否 | 项目生效工作流中的某个状态（参阅 [工作流](#workflow)）；默认为项目的默认状态 |
| 优先级 | `priority` | 否 | `low`、`medium`、`high` 或 `urgent`；默认为 `medium` |
| 负责人 | `assignee_id` | 否 | 负责该 Issue 的用户，可以是人或 bot |
| Sprint | `sprint_id` | 否 | Issue 所属的 Sprint |
| 截止日期 | `due_at` | 否 | 目标完成日期 |
| 标签 | -- | 否 | 通过标签端点添加（参阅 [标签](#labels)） |

## Issue 标识符

每个 Issue 都有一个可读标识符，由项目键和项目内的序号组成：

```
API-1, API-2, API-3, ...
FRONT-1, FRONT-2, ...
```

`GET /api/v1/issues/by-identifier/{identifier}` 和 MCP 工具 `work_items.get_by_identifier` 可以按标识符查找 Issue。

## 创建 Issue

### 通过网页 UI

1. 打开项目的 **Issues** 视图。
2. 创建 Issue，填写标题和可选字段。
3. 保存。

### 通过 REST API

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

### 通过 MCP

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

### 通过 CLI

```bash
sylvode work-items create --project <project_uuid> --title "Implement user settings page" --state todo
```

## 评论

```bash
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"content": "Fixed in commit abc123. Ready for review."}'
```

评论可以携带 `mentions`（用户 UUID）。评论也可以通过 MCP 工具 `comments.create`、`comments.list` 和 `comments.delete`，以及 `sylvode comments list|create` 操作。

## 活动流

变更会记录在活动流中，可按 Issue、项目和工作区查看：

| 端点 | 范围 |
|------|------|
| `GET /api/v1/issues/{issue_id}/activities` | 单个 Issue |
| `GET /api/v1/projects/{project_id}/activities` | 单个项目 |
| `GET /api/v1/workspaces/{workspace_id}/activities` | 单个工作区 |

## 文件上传

`POST /api/v1/upload` 接受带 `file` 字段的 `multipart/form-data`，最大 50 MB：

```bash
curl -X POST http://localhost:8081/api/v1/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@screenshot.png"
```

也可以通过 MCP 上传，内容需经过 base64 编码：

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

支持的扩展名：`png`、`jpg`、`jpeg`、`gif`、`webp`、`mp4`、`webm`、`mov`、`avi`、`zip`、`gz`、`tar.gz`、`log`、`txt`、`pdf`、`json`、`csv`、`xml`。MCP 工具 `work_items.create`、`work_items.update` 和 `comments.create` 接受 `attachments` 参数。

## 搜索

`GET /api/v1/search` 以不区分大小写的子串匹配方式搜索 Issue（标题和描述）、项目（名称、键和描述）以及评论：

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/search?q=authentication&type=issue&limit=20"
```

`type` 取值为 `issue`、`project` 或 `comment`（省略时三者都搜），`limit` 默认为 50，最大为 100。MCP 工具 `search.all` 和 `sylvode search <QUERY>` 使用同一套搜索；`work_items.search` 在调用方有权访问的所有项目中搜索工作项。

## MCP 工具

| 工具 | 必填参数 | 说明 |
|------|----------|------|
| `work_items.list` | `project_id` | 列出项目中的 Issue，支持筛选和分页 |
| `work_items.get` | `work_item_id` | 通过 UUID 获取 Issue |
| `work_items.get_by_identifier` | `identifier` | 通过标识符获取 Issue（如 `API-42`） |
| `work_items.create` | `project_id`, `title` | 创建 Issue |
| `work_items.update` | `work_item_id` | 更新 Issue |
| `work_items.delete` | `work_item_id` | 删除 Issue |
| `work_items.search` | `query` | 搜索 Issue |
| `comments.create` | `work_item_id`, `content` | 添加评论 |
| `comments.list` | `work_item_id` | 列出评论 |
| `comments.delete` | `comment_id` | 删除评论 |
| `files.upload` | `filename`, `content_base64` | 上传文件 |

## 下一步

- [工作流状态](#workflow) -- Issue 生命周期
- [Sprint 计划](#sprints) -- 将 Issue 组织到 Sprint 中
- [标签](#labels) -- 为 Issue 分类

---

## 工作流状态 {#workflow}

Sylvode 中的每个 Issue 都有一个 **状态**，表示其在工作流中的位置。看板面板为每个状态显示一列。

Sylvode 内置一个包含四个状态的系统工作流，并支持自定义工作流。适用于某个项目的工作流（即其 **生效工作流**）按项目、工作区、系统默认的顺序解析。

### 内置状态

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> DN["Done"]
```

| 状态 | Key | 类别 | 初始状态 | 终止状态 |
|------|-----|------|----------|----------|
| Backlog | `backlog` | `active` | 是 | 否 |
| Todo | `todo` | `active` | 否 | 否 |
| In Progress | `in_progress` | `active` | 否 | 否 |
| Done | `done` | `done` | 否 | 是 |

系统默认工作流不可修改。如需更改状态，请创建自定义工作流。其中的 `done` 类别由创建该工作流的迁移设定；你自己创建的状态只能从 [自定义工作流](#custom-workflows) 中列出的类别里选择。

### 状态变更

API 只检查新状态是否属于项目的生效工作流，不限制状态之间的先后顺序。任何状态都可以切换到其他任何状态。

如果提交的状态不属于生效工作流，请求会被拒绝，返回的错误信封中 `code` 为 `400`，消息会列出允许的状态（`state must be one of: ...`）。

### 自定义工作流 {#custom-workflows}

项目的生效工作流按以下顺序解析：

```
Project workflow  >  Workspace workflow  >  System default
```

工作流按工作区创建，再分配给项目；REST API 没有将工作流分配给整个工作区的端点。自定义工作流存储在 `workflows` 和 `workflow_states` 表中（迁移 `0024_workflow_config.sql`）。

每个状态具有以下属性：

| 字段 | 类型 | 说明 |
|------|------|------|
| `key` | 字符串 | 机器可读标识符（如 `in_review`），在工作流内唯一 |
| `display_name` | 字符串 | 人类可读名称（如 "In Review"） |
| `category` | 字符串 | `unstarted`、`active`、`completed` 或 `cancelled`（默认 `active`） |
| `position` | 整数 | 显示顺序，在工作流内唯一 |
| `color` | 字符串 | 状态徽章的颜色 |
| `is_initial` | 布尔值 | 是否为新 Issue 的默认状态 |
| `is_terminal` | 布尔值 | 是否表示完成状态 |

#### 通过 API 创建自定义工作流

**第一步 -- 在工作区中创建工作流：**

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/workflows \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Engineering Flow",
    "description": "Adds review and QA states"
  }'
```

**第二步 -- 向工作流添加状态：**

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

**第三步 -- 将工作流分配给项目：**

```bash
curl -X PUT http://localhost:8081/api/v1/projects/<project_id>/workflow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"workflow_id": "<workflow_id>"}'
```

发送 `"workflow_id": null` 会移除项目自身的工作流，使工作区或系统工作流重新生效。

#### 工作流端点

| 方法 | 端点 | 说明 |
|------|------|------|
| POST | `/api/v1/workspaces/{workspace_id}/workflows` | 创建工作流（`name`，可选 `description`） |
| GET | `/api/v1/workspaces/{workspace_id}/workflows` | 列出工作流 |
| GET / PUT / DELETE | `/api/v1/workflows/{workflow_id}` | 读取、更新或删除工作流 |
| GET / POST | `/api/v1/workflows/{workflow_id}/states` | 列出或添加状态 |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | 调整状态顺序（`state_ids`） |
| PUT / DELETE | `/api/v1/workflow-states/{state_id}` | 更新或删除状态 |
| PUT | `/api/v1/projects/{project_id}/workflow` | 将工作流分配给项目（`workflow_id`） |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | 读取项目的生效工作流 |

网页 UI 在 **Workspace → Workflows** 下管理工作流。

#### 示例：6 状态工程工作流

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> IR["In Review"]
    IR --> QA["QA"]
    QA --> DN["Done"]
```

| 状态 | Key | 类别 | 初始状态 | 终止状态 |
|------|-----|------|----------|----------|
| Backlog | `backlog` | `unstarted` | 是 | 否 |
| Todo | `todo` | `unstarted` | 否 | 否 |
| In Progress | `in_progress` | `active` | 否 | 否 |
| In Review | `in_review` | `active` | 否 | 否 |
| QA | `qa` | `active` | 否 | 否 |
| Done | `done` | `completed` | 否 | 是 |

### 看板面板

项目的 **Board** 视图将 Issue 显示为卡片，按生效工作流的状态顺序每个状态一列。`GET /api/v1/projects/{project_id}/board` 返回面板数据。

### 通过 API 更新状态

```bash
# Move an issue to "in_progress"
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"state": "in_progress"}'
```

### 通过 MCP 更新状态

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

### 优先级

| 优先级 | 值 |
|--------|-----|
| 低 | `low` |
| 中 | `medium`（默认） |
| 高 | `high` |
| 紧急 | `urgent` |

### 下一步

- [Sprint 计划](#sprints) -- 将 Issue 组织到 Sprint 中
- [标签](#labels) -- 为 Issue 分类
- [Issue 概述](/zh/sylvode/issues/) -- Issue 字段

---

## Sprint 管理 {#sprints}

Sprint 是用于组织和跟踪工作的时间盒迭代。每个 Sprint 属于一个项目，包含名称、可选的日期和状态。在网页 UI 中，Sprint 在项目的 **Cycles** 视图中管理。

### 创建 Sprint

#### 通过 API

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

#### 通过 MCP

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

### Sprint 字段

| 字段 | API 名称 | 必填 | 说明 |
|------|----------|------|------|
| 名称 | `name` | 是 | Sprint 名称（如 "Sprint 1"） |
| 描述 | `description` | 否 | Sprint 目标或备注 |
| 开始日期 | `start_date` | 否 | Sprint 开始日期 |
| 结束日期 | `end_date` | 否 | Sprint 结束日期 |
| 状态 | `status` | 否 | `planned`（默认）、`active`、`completed` 或 `cancelled` |

状态需要在创建或更新 Sprint 时显式设置。将 Sprint 状态改为 `active` 会触发 webhook 事件 `sprint.started`，改为 `completed` 会触发 `sprint.completed`。

### 分配 Issue 到 Sprint

设置 Issue 的 `sprint_id`：

```bash
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"sprint_id": "<sprint_uuid>"}'
```

MCP 工具 `work_items.create` 和 `work_items.update` 同样接受 `sprint_id`。

### Sprint 端点

| 方法 | 端点 | 说明 |
|------|------|------|
| POST | `/api/v1/projects/{project_id}/sprints` | 创建 Sprint |
| GET | `/api/v1/projects/{project_id}/sprints` | 列出项目的 Sprint |
| PUT | `/api/v1/sprints/{id}` | 更新 Sprint，包括其状态 |
| DELETE | `/api/v1/sprints/{id}` | 删除 Sprint |

### Sprint 计划流程

典型的周期：

1. **创建 Sprint**，设置开始和结束日期；初始状态为 `planned`。
2. **梳理 Backlog**，为要纳入的 Issue 设置 `sprint_id`。
3. **为 Sprint 中的 Issue 设置优先级和负责人**。
4. **开始 Sprint**，将其状态设为 `active`。
5. **在面板上跟踪进度**。
6. **完成 Sprint**，将其状态设为 `completed`。

### MCP 工具

| 工具 | 必填参数 | 说明 |
|------|----------|------|
| `sprints.list` | `project_id` | 列出项目中的 Sprint |
| `sprints.create` | `project_id`, `name` | 创建 Sprint；可选 `description`、`start_date`、`end_date`、`status` |
| `sprints.update` | `sprint_id` | 更新名称、日期或状态 |
| `sprints.delete` | `sprint_id` | 删除 Sprint |

CLI 提供 `sylvode sprints list --project <PROJECT>`。

### 下一步

- [工作流状态](#workflow) -- Issue 状态
- [标签](#labels) -- 为 Issue 分类
- [Issue 概述](/zh/sylvode/issues/) -- Issue 字段

---

## 标签 {#labels}

标签用于对 Issue 进行分类和筛选。每个标签有名称、颜色和可选描述。标签属于 **工作区**：工作区内的每个项目都可以使用，列出某个项目的标签时返回的是其所属工作区的标签。

### 创建标签

#### 通过 API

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

`name` 为必填；`color` 和 `description` 为可选。

#### 通过 MCP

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

### 标签方案示例

以下仅为建议；Sylvode 不会自动为你创建任何标签。

#### 按类型

| 标签 | 颜色 | 说明 |
|------|------|------|
| `bug` | `#ef4444`（红色） | 有东西坏了 |
| `feature` | `#3b82f6`（蓝色） | 新功能请求 |
| `enhancement` | `#8b5cf6`（紫色） | 对现有功能的改进 |
| `documentation` | `#06b6d4`（青色） | 文档更新 |
| `refactor` | `#f59e0b`（琥珀色） | 代码重构 |

#### 按优先级

| 标签 | 颜色 | 说明 |
|------|------|------|
| `P0-critical` | `#dc2626`（红色） | 生产环境宕机 |
| `P1-high` | `#ea580c`（橙色） | 主要功能损坏 |
| `P2-medium` | `#eab308`（黄色） | 非关键问题 |
| `P3-low` | `#22c55e`（绿色） | 锦上添花 |

### 为 Issue 添加标签

#### 通过 API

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

#### 通过 MCP

| 工具 | 必填参数 | 说明 |
|------|----------|------|
| `work_items.add_label` | `work_item_id`, `label_id` | 添加一个标签 |
| `work_items.add_labels` | `work_item_id`, `label_ids` | 添加多个标签 |
| `work_items.remove_label` | `work_item_id`, `label_id` | 移除标签 |
| `work_items.list_labels` | `work_item_id` | 列出 Issue 的标签 |

### 标签端点

| 方法 | 端点 | 说明 |
|------|------|------|
| POST | `/api/v1/workspaces/{workspace_id}/labels` | 创建标签 |
| GET | `/api/v1/workspaces/{workspace_id}/labels` | 列出工作区标签 |
| GET | `/api/v1/projects/{project_id}/labels` | 列出项目可用的标签 |
| PUT | `/api/v1/labels/{id}` | 更新标签 |
| DELETE | `/api/v1/labels/{id}` | 删除标签 |
| GET | `/api/v1/issues/{issue_id}/labels` | 列出 Issue 的标签 |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | 为 Issue 添加标签 |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | 添加多个标签（`label_ids`） |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | 从 Issue 移除标签 |

### 标签管理 MCP 工具

| 工具 | 必填参数 | 说明 |
|------|----------|------|
| `labels.list` | -- | 列出工作区标签 |
| `labels.list_by_project` | `project_id` | 列出项目可用的标签 |
| `labels.create` | `name` | 创建标签；`color` 为可选 |
| `labels.update` | `label_id` | 更新名称、颜色或描述 |
| `labels.delete` | `label_id` | 删除标签 |

CLI 提供 `sylvode labels list [--project <PROJECT>]`。

### 下一步

- [Issue 概述](/zh/sylvode/issues/) -- Issue 字段
- [工作流状态](#workflow) -- Issue 生命周期
- [Sprint 计划](#sprints) -- 将带标签的 Issue 组织到 Sprint 中
