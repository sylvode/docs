---
title: REST API Overview
description: Sylvode exposes a REST API under /api/v1 for workspaces, projects, issues, governance, forms, Flow and more. Response envelope, error codes, pagination and health checks.
---
# REST API Overview

Sylvode provides a REST API built with **Rust** and **Axum**. Every route lives under `/api/v1`, plus the unversioned `/health` and `/ready`. Requests and responses are JSON, and requests authenticate with a JWT access token or a workspace bot token.

## Base URL

```
http://localhost:8081/api/v1
```

`8081` is the API port published by the bundled compose stack and the API's own default listen port. The frontend's nginx proxies `/api` to the API, so behind the frontend the same API is reachable at `http://localhost:3000/api/v1`; production deployments usually expose it through the frontend's URL.

## Response Format

Responses use one JSON envelope.

### Success

```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

### Error

```json
{
  "code": 400,
  "message": "Detailed error description"
}
```

::: warning HTTP status
Errors are reported in the envelope. The HTTP status of an API response is `200` both for successes and for errors, so check `code` rather than the HTTP status.
:::

Envelope error codes:

| Code | Meaning |
|------|---------|
| 400 | Bad request (validation error) |
| 401 | Unauthorized (missing or invalid token) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Not found |
| 409 | Conflict (for example, an email that is already registered) |
| 500 | Internal or database error |

Flow and other newer endpoints add a stable `error_code` string and, where relevant, a `details` object to the error envelope.

## API Categories

All paths are relative to `/api/v1`:

| Category | Paths | Description |
|----------|-------|-------------|
| [Authentication](#authentication) | `/auth/*` | Register, login, refresh, logout, current user |
| Admin | `/admin/*` | User management and statistics (system admins) |
| Workspaces and members | `/workspaces`, `/workspaces/{id}/members`, `/workspaces/{id}/users` | Workspaces, members, user search |
| Bot tokens | `/workspaces/{id}/bots`, `/workspaces/{id}/bot-operation-logs` | Bot token management and operation records |
| Projects | `/workspaces/{id}/projects`, `/projects/{id}` | Project CRUD, resources, context, plugins |
| Issues | `/projects/{id}/issues`, `/issues/{id}`, `/issues/by-identifier/{identifier}` | Issue CRUD, comments, labels, activities |
| Board | `/projects/{id}/board` | Kanban board data |
| Workflows | `/workspaces/{id}/workflows`, `/workflows/*`, `/workflow-states/*` | Custom workflows |
| Sprints | `/projects/{id}/sprints`, `/sprints/{id}` | Sprint CRUD |
| Labels | `/workspaces/{id}/labels`, `/labels/{id}` | Label CRUD |
| Search | `/search` | Substring search over issues, projects and comments |
| Governance | `/proposals/*`, `/decisions/*`, `/governance/*`, `/trust-scores/*`, `/vetoers`, `/impact-reviews/*`, `/proposal-templates/*` | Governance center |
| AI | `/projects/{id}/ai-participants/*`, `/projects/{id}/ai/tasks`, `/ai/callbacks/*` | AI participants, tasks and callbacks |
| Forms (v2) | `/field-types`, `/forms/*`, `/forms/{id}/field-options`, `/form-records/*`, `/form-views/*`, `/form-attachments/*` | Universal Forms v2 (`sv.field_contract.v2`, 44 field types including 12 industry types and `secret` fields) |
| Industry | `/projects/{project_id}/industry`, `/projects/{project_id}/industry/preview`, `/projects/{project_id}/industry/requests`, `/projects/{project_id}/industry/commands/{idempotency_key}` | Industry domain profiles, closed-set action preview/request, and command receipts |
| Public Plugin Index | `/workspaces/{id}/market/index/*` | Official plugin index (`sylvode/plugins`) browsing, verified imports, and audit events |
| Flow | `/workspaces/{id}/features/flow`, `/flow/*`, `/collab/*` | Flow objects and collaboration |
| Files | `/upload`, `/uploads/*` | File upload and download |
| Webhooks | `/workspaces/{id}/webhooks/*` | Webhook CRUD and delivery records |
| Notifications | `/notifications/*` | In-app notifications |

See the [Endpoints Reference](#endpoints) for the endpoints of the core modules.

## Content Type

`POST`, `PUT` and `PATCH` requests send `Content-Type: application/json`, except file uploads, which use `multipart/form-data`.

## Pagination

Paginated list endpoints take `page` and `per_page`:

```bash
curl "http://localhost:8081/api/v1/projects/<id>/issues?page=1&per_page=20" \
  -H "Authorization: Bearer <token>"
```

For issues, `per_page` defaults to 15 and is limited to 100.

## Search

The search endpoint matches issues, projects and comments with case-insensitive substring matching:

```bash
curl "http://localhost:8081/api/v1/search?q=authentication" \
  -H "Authorization: Bearer <token>"
```

## Health Checks

Two endpoints need no authentication:

```bash
# Liveness: {"code":0,"message":"success","data":{"status":"ok","service":"api"}}
curl http://localhost:8081/health

# Readiness: pings the database
curl http://localhost:8081/ready
```

## Next Steps

- [Authentication](#authentication) -- JWT authentication and bot tokens
- [Endpoints Reference](#endpoints) -- Endpoint list
- [MCP Server](/en/sylvode/mcp-server/) -- AI-friendly interface with 189 tools

---

## Authentication

Sylvode uses **JWT access and refresh tokens** for users and **bot tokens** for AI assistants, the MCP server, the `sylvode` CLI and other automation.

### User Authentication (JWT)

#### Register

`POST /api/v1/auth/register` takes `email`, `name` and `password` (at least 8 characters):

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "Jane Doe",
    "password": "SecurePassword123"
  }'
```

Response:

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

The response also sets the access and refresh tokens as cookies.

::: tip Who can register
While the database has no users, registration is open and the new account gets the system role `admin`. After that, the request must carry the access token of a system administrator, and the new account gets the role `user`. The web UI has no sign-up page; administrators create accounts under **Admin → Users**.
:::

#### Login

```bash
curl -X POST http://localhost:8081/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123"
  }'
```

The response has the same shape as the registration response: `user` with its `role`, and `tokens`. Bot users cannot log in.

#### Using the Access Token

Send the access token in the `Authorization` header:

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/workspaces
```

#### Token Refresh

When the access token expires, use the refresh token to get a new pair. The refresh token can be sent in the body or, from a browser, as the `refresh_token` cookie:

```bash
curl -X POST http://localhost:8081/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "eyJ..."}'
```

#### Current User

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/auth/me
```

Returns the current user, including `role` (`admin` or `user`).

### Token Configuration

Token signing and lifetimes are set in the `[auth]` section of the configuration file, not in environment variables:

| Key | Default | Description |
|-----|---------|-------------|
| `jwt_secret` | none; **required** | Signs every access and refresh token. At least 16 characters; 64 hex characters recommended |
| `access_ttl_seconds` | `1296000` (15 days) | Access token lifetime |
| `refresh_ttl_seconds` | `1728000` (20 days) | Refresh token lifetime |

```toml
[auth]
jwt_secret = "<output of openssl rand -hex 32>"
access_ttl_seconds = 86400
refresh_ttl_seconds = 1728000
```

::: danger Production security
Generate `jwt_secret` with `openssl rand -hex 32` and keep it secret. Rotating it invalidates every issued token. Placeholder values are rejected at startup.
:::

### Bot Token Authentication

Bot tokens authenticate AI assistants and automated tools. They belong to one workspace and use the `opr_` prefix.

#### Creating Bot Tokens

Workspace owners and admins create bot tokens in the web UI (**Workspace → Members**) or through the API:

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "rest"}'
```

The response contains the raw `token` once.

#### Using Bot Tokens

Bot tokens are sent like access tokens:

```bash
curl -H "Authorization: Bearer opr_abc123..." \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

#### Bot Token Properties

| Property | Description |
|----------|-------------|
| Prefix | `opr_` |
| Scope | One workspace |
| Permissions | `read` (safe HTTP methods; the default), `write` (adds unsafe methods), `admin` (also counts as a workspace administrator) |
| Transport surface | `rest` (default), `mcp_http`, `mcp_sse`, `mcp_stdio`, `cli` or `cli_tools_call`; the token is refused on any other transport |
| Expiry | Optional `expires_at` |
| Identity | Creates a bot user; actions are recorded under that bot |

Tokens created in the web UI use the `rest` surface. For the MCP server and the CLI, see [Bot Tokens](/en/sylvode/workspace/#bot-tokens).

### Auth Endpoints Summary

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/auth/register` | POST | Create an account; open while no user exists, afterwards requires a system administrator's token |
| `/api/v1/auth/login` | POST | Log in and get tokens |
| `/api/v1/auth/refresh` | POST | Refresh the token pair |
| `/api/v1/auth/logout` | POST | Log out |
| `/api/v1/auth/me` | GET | Current user |
| `/api/v1/auth/me/profile` | PUT | Update name, email and avatar |
| `/api/v1/auth/me/password` | PUT | Change password |
| `/api/v1/auth/me/preferences` | GET, PUT | Notification preferences |

### Next Steps

- [Endpoints Reference](#endpoints) -- Endpoint list
- [MCP Server](/en/sylvode/mcp-server/) -- Bot tokens with MCP
- [Members & Permissions](/en/sylvode/workspace/#members) -- Roles

---

## API Endpoints Reference {#endpoints}

This page lists the endpoints of the core modules. All paths are under `/api/v1` unless noted, and all require authentication except where marked. Forms, Flow, plugins, project types and scenario templates have further endpoints that are not listed here; `apps/api/src/main.rs` registers every route.

Path parameters are written as `{name}`.

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/v1/auth/register` | Create an account; open only while no user exists | Admin token after the first account |
| POST | `/api/v1/auth/login` | Log in and receive tokens | No |
| POST | `/api/v1/auth/refresh` | Refresh the token pair | No (refresh token) |
| POST | `/api/v1/auth/logout` | Log out | -- |
| GET | `/api/v1/auth/me` | Current user | Yes |
| PUT | `/api/v1/auth/me/profile` | Update profile | Yes |
| PUT | `/api/v1/auth/me/password` | Change password | Yes |
| GET, PUT | `/api/v1/auth/me/preferences` | Notification preferences | Yes |

### Workspaces

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/workspaces` | List the user's workspaces |
| POST | `/api/v1/workspaces` | Create a workspace (`slug`, `name`) |
| GET | `/api/v1/workspaces/{id}` | Get a workspace |
| PUT | `/api/v1/workspaces/{id}` | Update a workspace |
| DELETE | `/api/v1/workspaces/{id}` | Delete a workspace |
| GET | `/api/v1/workspaces/{workspace_id}/activities` | Workspace activity feed |

### Workspace Members

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | List members |
| POST | `/api/v1/workspaces/{workspace_id}/members` | Add a member (`user_id`, `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Change a member's role |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Remove a member |
| GET | `/api/v1/workspaces/{workspace_id}/users` | Search users to add |

### Bot Tokens

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/bots` | List bot tokens |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | Create a bot token |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | Revoke a bot token |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | Bot operation records |

### Projects

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/projects` | List projects |
| POST | `/api/v1/workspaces/{workspace_id}/projects` | Create a project |
| GET | `/api/v1/projects/{id}` | Get a project |
| PUT | `/api/v1/projects/{id}` | Update a project |
| DELETE | `/api/v1/projects/{id}` | Delete a project |
| GET | `/api/v1/projects/{project_id}/activities` | Project activity feed |
| GET | `/api/v1/projects/{project_id}/board` | Kanban board data |
| GET | `/api/v1/export/project/{id}` | Export a project |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | Import a project |

### Issues (Work Items)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/issues` | List issues (`page`, `per_page`, `state`, `assignee_id`, `priority`, `label_ids`, `sort_by`, `sort_order`) |
| POST | `/api/v1/projects/{project_id}/issues` | Create an issue |
| GET | `/api/v1/issues/{id}` | Get an issue by UUID |
| GET | `/api/v1/issues/by-identifier/{identifier}` | Get an issue by identifier, for example `API-42` |
| PUT | `/api/v1/issues/{id}` | Update an issue |
| DELETE | `/api/v1/issues/{id}` | Delete an issue |
| GET | `/api/v1/issues/{issue_id}/activities` | Issue activity feed |
| GET | `/api/v1/my/issues` | Issues of the current user |

#### Issue Fields (Create/Update)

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

### Comments

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/issues/{issue_id}/comments` | List comments on an issue |
| POST | `/api/v1/issues/{issue_id}/comments` | Create a comment (`content`, optional `mentions`) |
| PUT | `/api/v1/comments/{id}` | Update a comment |
| DELETE | `/api/v1/comments/{id}` | Delete a comment |

### Labels

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/labels` | List workspace labels |
| POST | `/api/v1/workspaces/{workspace_id}/labels` | Create a label |
| GET | `/api/v1/projects/{project_id}/labels` | Labels available to a project |
| PUT | `/api/v1/labels/{id}` | Update a label |
| DELETE | `/api/v1/labels/{id}` | Delete a label |
| GET | `/api/v1/issues/{issue_id}/labels` | List an issue's labels |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | Add a label to an issue |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | Add several labels (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | Remove a label from an issue |

### Sprints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/sprints` | List sprints |
| POST | `/api/v1/projects/{project_id}/sprints` | Create a sprint |
| PUT | `/api/v1/sprints/{id}` | Update a sprint |
| DELETE | `/api/v1/sprints/{id}` | Delete a sprint |

### Workflows

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET, POST | `/api/v1/workspaces/{workspace_id}/workflows` | List or create workflows |
| GET, PUT, DELETE | `/api/v1/workflows/{workflow_id}` | Read, update or delete a workflow |
| GET, POST | `/api/v1/workflows/{workflow_id}/states` | List or add states |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | Reorder states |
| PUT, DELETE | `/api/v1/workflow-states/{state_id}` | Update or delete a state |
| PUT | `/api/v1/projects/{project_id}/workflow` | Assign a workflow to a project |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | The project's effective workflow |

### Proposals

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/proposals` | List proposals (`status`, `proposal_type`, `domain`, `page`, `per_page`, `sort`) |
| POST | `/api/v1/proposals` | Create a proposal |
| GET, PATCH, DELETE | `/api/v1/proposals/{id}` | Read, update or delete a proposal (update and delete only in `draft`) |
| POST | `/api/v1/proposals/{id}/submit` | Submit a draft (author) |
| POST | `/api/v1/proposals/{id}/start-voting` | Start voting (author) |
| POST | `/api/v1/proposals/{id}/archive` | Archive (author or admin) |
| GET, POST | `/api/v1/proposals/{id}/votes` | List votes or cast a vote (`choice`, `reason`) |
| DELETE | `/api/v1/proposals/{id}/votes/mine` | Withdraw your vote |
| GET, POST | `/api/v1/proposals/{id}/comments` | List or add proposal comments |
| GET, POST | `/api/v1/proposals/{id}/issues` | List or link issues |
| DELETE | `/api/v1/proposals/{proposal_id}/issues/{issue_id}` | Unlink an issue |
| GET | `/api/v1/proposals/{id}/decision` | The proposal's decision |
| GET | `/api/v1/proposals/{id}/timeline`, `/api/v1/proposals/{id}/chain` | Timeline and chain |

### Veto

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET, POST, DELETE | `/api/v1/proposals/{id}/veto` | Read, exercise or withdraw a veto |
| POST | `/api/v1/proposals/{id}/veto/escalation` | Escalate a veto (proposal author) |
| POST | `/api/v1/proposals/{id}/veto/escalation/vote` | Vote on an escalation (`overturn`) |
| GET, POST, DELETE | `/api/v1/vetoers` | List, grant or revoke vetoers |

### Governance and Decisions

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET, PUT | `/api/v1/governance/config` | Per-project governance configuration (`project_id`) |
| GET | `/api/v1/governance/audit-logs` | Governance audit logs |
| GET | `/api/v1/decisions` | List decisions |
| GET | `/api/v1/decisions/{id}` | Get a decision |
| GET | `/api/v1/decisions/analytics` | Decision analytics |
| GET, POST, PATCH, DELETE | `/api/v1/proposals/{id}/impact-review` | Impact review of a proposal |
| GET | `/api/v1/impact-reviews` | List impact reviews |
| GET, POST, PUT, DELETE | `/api/v1/proposal-templates`, `/api/v1/proposal-templates/{id}` | Proposal templates |

### Trust Scores

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/trust-scores` | List trust scores |
| GET | `/api/v1/trust-scores/{user_id}` | A user's trust scores |
| GET | `/api/v1/trust-scores/{user_id}/history` | A user's score history |
| GET | `/api/v1/trust-scores/{user_id}/{domain}` | A user's score in one domain |
| GET, POST | `/api/v1/trust-scores/appeals` | List or file appeals (`log_id`, `reason`) |
| GET, PATCH, DELETE | `/api/v1/trust-scores/appeals/{id}` | Read, review or delete an appeal |

### AI Participants and Tasks

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET, POST | `/api/v1/projects/{project_id}/ai-participants` | List or register AI participants |
| GET, PATCH, DELETE | `/api/v1/projects/{project_id}/ai-participants/{id}` | Read, update or remove an AI participant |
| GET | `/api/v1/projects/{project_id}/ai-participants/{id}/stats` | AI participant statistics |
| GET, POST | `/api/v1/projects/{project_id}/ai/tasks` | List or create AI tasks |
| POST | `/api/v1/ai/callbacks/task/{task_id}/progress` | Report task progress |
| POST | `/api/v1/ai/callbacks/task/{task_id}/complete` | Complete a task |
| POST | `/api/v1/ai/callbacks/task/{task_id}/fail` | Fail a task |

### Universal Forms v2 (`sv.field_contract.v2`)

Sylvode supports **44 field types** under contract v2: 32 legacy types plus 12 industry types (`quantity`, `date_range`, `datetime_range`, `duration`, `coded_value`, `numeric_range`, `percentage`, `multi_currency`, `tree_select`, `resource`, `geometry`, `external_reference`), alongside write-only encrypted `secret` fields (configured via `[forms.secrets]`).

- **Contract negotiation**: Requests default to `contract=1` (32 legacy types). Send header `X-SV-Field-Contract: 2` (or `?contract=2` on `GET /api/v1/field-types`) for contract v2; writing to a v2 schema without negotiating contract 2 fails with `400 client_upgrade_required`.
- **Optimistic locking**: Pass `expected_schema_version` on form schema and record write requests to guard against concurrent schema changes.
- **Typed export**: Export form records with `format=typed_json` to preserve v2 typed values alongside legacy CSV/JSON exports.
- **`secret` fields**: Write-only fields encrypted outside the record payload with AES-256-GCM under `[forms.secrets]`. Reads return `secrets.<key>` status markers (`set`, `updated_at`, `updated_by`, `unavailable`) rather than plaintext values; plugins, imports, Flow conversions, and public sites cannot write `secret` fields.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/field-types?contract=1\|2` | Retrieve the field type catalog (32 legacy types for `1`, 44 types for `2`) |
| POST | `/api/v1/forms/{form_id}/field-options` | Query paginated, tenant-scoped selectable options for a form field (enforces `.no_plugin()` boundary) |
| POST | `/api/v1/forms/{form_id}/validate` | Dry-run validate record values against contract 1 or 2 (`validation_failed` returns structured `details.errors[]` keyed by `field_id` + `code`) |
| POST | `/api/v1/forms/{form_id}/records/query` | Run typed contract v2 filters, sorting, `group_by`, and metrics queries |

### Industry Domain & Packages (`sv.industry.v1`)

Sylvode ships **9 built-in `v2.0.0` industry packages** (`sv.industry.v1` contracts) with closed-set preview/request actions, transactional outbox execution, and the `industry_ref_connector` reference connector.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/industry` | Describe enabled industry profiles and closed-set actions for a project |
| POST | `/api/v1/projects/{project_id}/industry/preview` | Preview an industry action and receive a bound `preview_digest` |
| POST | `/api/v1/projects/{project_id}/industry/requests` | Request execution or human approval of a previewed industry action |
| GET | `/api/v1/projects/{project_id}/industry/commands/{idempotency_key}` | Fetch the idempotent command receipt for an industry action |
| POST | `/api/v1/workspaces/{workspace_id}/installations/preview` | Preview installing a signed package into a workspace or project |
| POST | `/api/v1/workspaces/{workspace_id}/installations` | Submit a signed package installation request |
| POST | `/api/v1/installations/{installation_id}/generations` | Request a generation upgrade for an installed package |

### Public Plugin Index

Configured via `[packages]` (defaulting to the official [sylvode/plugins](https://github.com/sylvode/plugins) registry), workspace owners and admins can browse and import signed packages with verified SHA-256 digests and publisher keys:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/market/index/sources` | List configured public index sources |
| GET | `/api/v1/workspaces/{workspace_id}/market/index/plugins` | Search and filter indexed plugins |
| GET | `/api/v1/workspaces/{workspace_id}/market/index/plugins/{source}/{publisher}/{name}` | Read indexed plugin metadata and versions |
| GET | `/api/v1/workspaces/{workspace_id}/market/index/assets/{source}/{publisher}/{name}/{*asset_path}` | Serve cached plugin icons and screenshots |
| POST | `/api/v1/workspaces/{workspace_id}/market/index/import` | Import a listed, verified plugin version (console owner/admin only) |
| POST | `/api/v1/workspaces/{workspace_id}/market/index/sources/{source}/refresh` | Trigger an index source refresh (owner only) |
| PUT | `/api/v1/workspaces/{workspace_id}/market/index/sources/{source}/hidden` | Hide or show a source in the workspace (owner only) |
| GET | `/api/v1/workspaces/{workspace_id}/market/index/events` | Read package index audit events |

### File Upload

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/upload` | Upload a file (`multipart/form-data`, field `file`, at most 50 MB) |
| GET | `/api/v1/uploads/{file_name}` | Download an uploaded file |

Accepted extensions: `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`.

### Webhooks

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/webhooks` | List webhooks |
| POST | `/api/v1/workspaces/{workspace_id}/webhooks` | Create a webhook (`url`, `events`; optional `name`, `secret`, `active`, `bot_user_id`) |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Get a webhook |
| PATCH | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Update a webhook |
| DELETE | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Delete a webhook |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` | Delivery records |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries/{delivery_id}` | One delivery record |

`events` accepts exactly these 14 names: `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`. See [Workspace webhooks](/en/sylvode/workspace/#webhooks).

### Notifications

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/notifications` | List notifications |
| GET | `/api/v1/notifications/unread-count` | Unread count |
| PATCH or PUT | `/api/v1/notifications/{id}/read` | Mark one as read |
| PATCH or PUT | `/api/v1/notifications/read-all` | Mark all as read |
| DELETE | `/api/v1/notifications/{id}` | Delete a notification |

### Search

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/search?q=<query>` | Substring search over issues, projects and comments (`type`, `limit`) |

### Admin

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET, POST | `/api/v1/admin/users` | List or create users (system admin) |
| GET, PUT, DELETE | `/api/v1/admin/users/{id}` | Read, update or delete a user (system admin) |
| PATCH | `/api/v1/admin/users/{id}/status` | Enable or disable a user |
| PUT | `/api/v1/admin/users/{id}/password` | Reset a user's password |
| GET | `/api/v1/admin/stats` | System statistics |

### Health

These two paths are outside `/api/v1`.

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/health` | Liveness | No |
| GET | `/ready` | Readiness, including a database ping | No |

### Next Steps

- [Authentication](#authentication) -- Tokens
- [API Overview](/en/sylvode/api/) -- Response format and conventions
- [MCP Server](/en/sylvode/mcp-server/) -- AI-friendly interface
