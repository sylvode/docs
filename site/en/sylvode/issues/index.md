---
title: Issues & Tracking
description: Sylvode issues (work items) are the core work unit. Track tasks, bugs and features with states, priorities, assignees, sprints, labels and comments.
---
# Issues & Tracking

Issues, also called work items, are the core work unit in Sylvode. They represent tasks, bugs, features or any other trackable piece of work within a project.

## Issue Fields

| Field | API name | Required | Description |
|-------|----------|----------|-------------|
| Title | `title` | Yes | Short description of the work |
| Description | `description` | No | Longer description |
| State | `state` | No | A state of the project's effective workflow (see [Workflow](#workflow)); defaults to the project's default state |
| Priority | `priority` | No | `low`, `medium`, `high` or `urgent`; defaults to `medium` |
| Assignee | `assignee_id` | No | User responsible for the issue, human or bot |
| Sprint | `sprint_id` | No | Sprint the issue belongs to |
| Due date | `due_at` | No | Target completion date |
| Labels | -- | No | Added through the label endpoints (see [Labels](#labels)) |

## Issue Identifiers

Each issue has a human-readable identifier made of the project key and a per-project sequence number:

```
API-1, API-2, API-3, ...
FRONT-1, FRONT-2, ...
```

`GET /api/v1/issues/by-identifier/{identifier}` and the MCP tool `work_items.get_by_identifier` look an issue up by identifier.

## Creating Issues

### Via the Web UI

1. Open your project's **Issues** view.
2. Create an issue and fill in the title and optional fields.
3. Save.

### Via the REST API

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

### Via MCP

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

### Via the CLI

```bash
sylvode work-items create --project <project_uuid> --title "Implement user settings page" --state todo
```

## Comments

```bash
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"content": "Fixed in commit abc123. Ready for review."}'
```

Comments can carry `mentions` (user UUIDs). They are also available through the MCP tools `comments.create`, `comments.list` and `comments.delete`, and through `sylvode comments list|create`.

## Activity Feed

Changes are recorded in activity feeds, readable per issue, per project and per workspace:

| Endpoint | Scope |
|----------|-------|
| `GET /api/v1/issues/{issue_id}/activities` | One issue |
| `GET /api/v1/projects/{project_id}/activities` | One project |
| `GET /api/v1/workspaces/{workspace_id}/activities` | One workspace |

## File Uploads

`POST /api/v1/upload` accepts `multipart/form-data` with a `file` field, up to 50 MB:

```bash
curl -X POST http://localhost:8081/api/v1/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@screenshot.png"
```

Or via MCP, with the content base64-encoded:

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

Accepted extensions: `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`. The MCP tools `work_items.create`, `work_items.update` and `comments.create` accept an `attachments` argument.

## Search

`GET /api/v1/search` matches issues (title and description), projects (name, key and description) and comments with case-insensitive substring matching:

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/search?q=authentication&type=issue&limit=20"
```

`type` is `issue`, `project` or `comment` (all three when omitted), and `limit` defaults to 50 with a maximum of 100. The MCP tool `search.all` and `sylvode search <QUERY>` use the same search; `work_items.search` searches work items across the projects the caller can access.

## MCP Tools

| Tool | Required parameters | Description |
|------|---------------------|-------------|
| `work_items.list` | `project_id` | List issues in a project, with filters and pagination |
| `work_items.get` | `work_item_id` | Get an issue by UUID |
| `work_items.get_by_identifier` | `identifier` | Get an issue by identifier (for example `API-42`) |
| `work_items.create` | `project_id`, `title` | Create an issue |
| `work_items.update` | `work_item_id` | Update an issue |
| `work_items.delete` | `work_item_id` | Delete an issue |
| `work_items.search` | `query` | Search issues |
| `comments.create` | `work_item_id`, `content` | Add a comment |
| `comments.list` | `work_item_id` | List comments |
| `comments.delete` | `comment_id` | Delete a comment |
| `files.upload` | `filename`, `content_base64` | Upload a file |

## Next Steps

- [Workflow States](#workflow) -- The issue lifecycle
- [Sprint Planning](#sprints) -- Organize issues into sprints
- [Labels](#labels) -- Categorize issues

---

## Workflow States {#workflow}

Every issue in Sylvode has a **state** that represents its position in a workflow. The kanban board shows one column per state.

Sylvode ships with a built-in system workflow of four states and supports custom workflows. The workflow that applies to a project -- its **effective workflow** -- is resolved from the project, then the workspace, then the system default.

### Built-in States

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> DN["Done"]
```

| State | Key | Category | Initial | Terminal |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `active` | yes | no |
| Todo | `todo` | `active` | no | no |
| In Progress | `in_progress` | `active` | no | no |
| Done | `done` | `done` | no | yes |

The system default workflow cannot be modified. Create a custom workflow to change states. Its `done` category is set by the migration that creates it; states you create choose from the categories listed under [Custom Workflows](#custom-workflows).

### State Changes

The API checks only that the new state belongs to the project's effective workflow; it does not restrict which state may follow which. Any state can be set from any other.

If a state that is not part of the effective workflow is sent, the request is rejected with an error envelope whose `code` is `400` and whose message lists the allowed states (`state must be one of: ...`).

### Custom Workflows {#custom-workflows}

The effective workflow of a project is resolved in this order:

```
Project workflow  >  Workspace workflow  >  System default
```

Workflows are created per workspace and assigned to projects; the REST API has no endpoint that assigns a workflow to a whole workspace. Custom workflows are stored in the `workflows` and `workflow_states` tables (migration `0024_workflow_config.sql`).

Each state has these properties:

| Field | Type | Description |
|-------|------|-------------|
| `key` | string | Machine-readable identifier (for example `in_review`), unique within the workflow |
| `display_name` | string | Human-readable name (for example "In Review") |
| `category` | string | `unstarted`, `active`, `completed` or `cancelled` (default `active`) |
| `position` | integer | Display order, unique within the workflow |
| `color` | string | Color of the state badge |
| `is_initial` | boolean | Whether this is the default state for new issues |
| `is_terminal` | boolean | Whether this state represents completion |

#### Creating a Custom Workflow via API

**Step 1 -- Create a workflow in the workspace:**

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/workflows \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Engineering Flow",
    "description": "Adds review and QA states"
  }'
```

**Step 2 -- Add states to the workflow:**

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

**Step 3 -- Assign the workflow to a project:**

```bash
curl -X PUT http://localhost:8081/api/v1/projects/<project_id>/workflow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"workflow_id": "<workflow_id>"}'
```

Sending `"workflow_id": null` removes the project's own workflow, so the workspace or system workflow applies again.

#### Workflow Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/workflows` | Create a workflow (`name`, optional `description`) |
| GET | `/api/v1/workspaces/{workspace_id}/workflows` | List workflows |
| GET / PUT / DELETE | `/api/v1/workflows/{workflow_id}` | Read, update or delete a workflow |
| GET / POST | `/api/v1/workflows/{workflow_id}/states` | List or add states |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | Reorder states (`state_ids`) |
| PUT / DELETE | `/api/v1/workflow-states/{state_id}` | Update or delete a state |
| PUT | `/api/v1/projects/{project_id}/workflow` | Assign a workflow to a project (`workflow_id`) |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | Read the project's effective workflow |

The web UI manages workflows under **Workspace → Workflows**.

#### Example: 6-State Engineering Workflow

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> IR["In Review"]
    IR --> QA["QA"]
    QA --> DN["Done"]
```

| State | Key | Category | Initial | Terminal |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `unstarted` | yes | no |
| Todo | `todo` | `unstarted` | no | no |
| In Progress | `in_progress` | `active` | no | no |
| In Review | `in_review` | `active` | no | no |
| QA | `qa` | `active` | no | no |
| Done | `done` | `completed` | no | yes |

### Kanban Board

The project's **Board** view shows the issues as cards in one column per state of the effective workflow, in state order. `GET /api/v1/projects/{project_id}/board` returns the board data.

### Updating State via API

```bash
# Move an issue to "in_progress"
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"state": "in_progress"}'
```

### Updating State via MCP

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

### Priority Levels

| Priority | Value |
|----------|-------|
| Low | `low` |
| Medium | `medium` (default) |
| High | `high` |
| Urgent | `urgent` |

### Next Steps

- [Sprint Planning](#sprints) -- Organize issues into sprints
- [Labels](#labels) -- Categorize issues
- [Issues Overview](/en/sylvode/issues/) -- Issue fields

---

## Sprint Management {#sprints}

Sprints are time-boxed iterations for organizing and tracking work. Each sprint belongs to a project and has a name, optional dates and a status. In the web UI, sprints are managed in the project's **Cycles** view.

### Creating a Sprint

#### Via the API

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

#### Via MCP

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

### Sprint Fields

| Field | API name | Required | Description |
|-------|----------|----------|-------------|
| Name | `name` | Yes | Sprint name (for example "Sprint 1") |
| Description | `description` | No | Sprint goal or notes |
| Start date | `start_date` | No | Sprint start date |
| End date | `end_date` | No | Sprint end date |
| Status | `status` | No | `planned` (default), `active`, `completed` or `cancelled` |

The status is set explicitly when creating or updating a sprint. Changing a sprint's status to `active` emits the webhook event `sprint.started`, and changing it to `completed` emits `sprint.completed`.

### Assigning Issues to Sprints

Set the issue's `sprint_id`:

```bash
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"sprint_id": "<sprint_uuid>"}'
```

The MCP tools `work_items.create` and `work_items.update` accept `sprint_id` as well.

### Sprint Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/projects/{project_id}/sprints` | Create a sprint |
| GET | `/api/v1/projects/{project_id}/sprints` | List the project's sprints |
| PUT | `/api/v1/sprints/{id}` | Update a sprint, including its status |
| DELETE | `/api/v1/sprints/{id}` | Delete a sprint |

### Sprint Planning Workflow

A typical cycle:

1. **Create the sprint** with start and end dates; it starts as `planned`.
2. **Review the backlog** and set `sprint_id` on the issues to include.
3. **Set priorities and assignees** for the sprint's issues.
4. **Start the sprint** by setting its status to `active`.
5. **Track progress** on the board.
6. **Complete the sprint** by setting its status to `completed`.

### MCP Tools

| Tool | Required parameters | Description |
|------|---------------------|-------------|
| `sprints.list` | `project_id` | List sprints in a project |
| `sprints.create` | `project_id`, `name` | Create a sprint; optional `description`, `start_date`, `end_date`, `status` |
| `sprints.update` | `sprint_id` | Update name, dates or status |
| `sprints.delete` | `sprint_id` | Delete a sprint |

The CLI offers `sylvode sprints list --project <PROJECT>`.

### Next Steps

- [Workflow States](#workflow) -- Issue states
- [Labels](#labels) -- Categorize issues
- [Issues Overview](/en/sylvode/issues/) -- Issue fields

---

## Labels {#labels}

Labels categorize and filter issues. Each label has a name, a color and an optional description. Labels belong to a **workspace**: every project of the workspace can use them, and listing the labels of a project returns its workspace's labels.

### Creating Labels

#### Via the API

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

`name` is required; `color` and `description` are optional.

#### Via MCP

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

### Example Label Schemes

These are suggestions; Sylvode does not create any labels for you.

#### By Type

| Label | Color | Description |
|-------|-------|-------------|
| `bug` | `#ef4444` (red) | Something is broken |
| `feature` | `#3b82f6` (blue) | New feature request |
| `enhancement` | `#8b5cf6` (purple) | Improvement to an existing feature |
| `documentation` | `#06b6d4` (cyan) | Documentation updates |
| `refactor` | `#f59e0b` (amber) | Code refactoring |

#### By Priority

| Label | Color | Description |
|-------|-------|-------------|
| `P0-critical` | `#dc2626` (red) | Production down |
| `P1-high` | `#ea580c` (orange) | Major feature broken |
| `P2-medium` | `#eab308` (yellow) | Non-critical issue |
| `P3-low` | `#22c55e` (green) | Nice to have |

### Adding Labels to Issues

#### Via the API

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

#### Via MCP

| Tool | Required parameters | Description |
|------|---------------------|-------------|
| `work_items.add_label` | `work_item_id`, `label_id` | Add one label |
| `work_items.add_labels` | `work_item_id`, `label_ids` | Add several labels |
| `work_items.remove_label` | `work_item_id`, `label_id` | Remove a label |
| `work_items.list_labels` | `work_item_id` | List the labels of an issue |

### Label Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/labels` | Create a label |
| GET | `/api/v1/workspaces/{workspace_id}/labels` | List workspace labels |
| GET | `/api/v1/projects/{project_id}/labels` | List the labels available to a project |
| PUT | `/api/v1/labels/{id}` | Update a label |
| DELETE | `/api/v1/labels/{id}` | Delete a label |
| GET | `/api/v1/issues/{issue_id}/labels` | List an issue's labels |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | Add a label to an issue |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | Add several labels (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | Remove a label from an issue |

### Label Management MCP Tools

| Tool | Required parameters | Description |
|------|---------------------|-------------|
| `labels.list` | -- | List workspace labels |
| `labels.list_by_project` | `project_id` | List the labels available to a project |
| `labels.create` | `name` | Create a label; `color` is optional |
| `labels.update` | `label_id` | Update name, color or description |
| `labels.delete` | `label_id` | Delete a label |

The CLI offers `sylvode labels list [--project <PROJECT>]`.

### Next Steps

- [Issues Overview](/en/sylvode/issues/) -- Issue fields
- [Workflow States](#workflow) -- Issue lifecycle
- [Sprint Planning](#sprints) -- Organize labeled issues into sprints
