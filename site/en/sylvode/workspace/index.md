---
title: Workspace Management
description: Workspaces are the top-level organizational unit in Sylvode. Learn how to create, configure, and manage workspaces.
---
# Workspace Management

A **workspace** is the top-level organizational unit in Sylvode. Each workspace has its own projects, members, labels, bot tokens, webhooks and workflows, and users can belong to several workspaces.

## Creating a Workspace

After logging in, open **Workspace** and create a workspace with:

| Field | Required | Description |
|-------|----------|-------------|
| Name | Yes | Display name (for example "Engineering Team") |
| Slug | Yes | URL-friendly identifier; the web UI generates it from the name |

The creating user becomes the workspace **owner**.

## Workspace Structure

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

Labels are created per workspace; see [Labels](/en/sylvode/issues/#labels).

## Workspace Pages

The web UI groups workspace administration into these pages:

- **Projects** -- the workspace's projects. See [Projects](#projects).
- **Members** -- add existing users, change roles, remove members, and manage bot tokens. See [Members](#members).
- **Webhooks** -- outbound webhook endpoints for external integrations.
- **Workflows** -- custom workflow states. See [Workflow States](/en/sylvode/issues/#workflow).
- **Connections** -- the metadata-only operation records of the workspace's bots.
- **Flow** -- the Flow pages, navigators and Collections of the workspace.
- **Settings** -- rename the workspace (the slug is shown read-only) or delete it.

## API Access

```bash
# List workspaces
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces

# Get workspace details
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>
```

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/workspaces` | Create a workspace (`slug`, `name`) |
| GET | `/api/v1/workspaces` | List workspaces |
| GET | `/api/v1/workspaces/{id}` | Get a workspace |
| PUT | `/api/v1/workspaces/{id}` | Update `name` or `slug` |
| DELETE | `/api/v1/workspaces/{id}` | Delete a workspace |

## Webhooks {#webhooks}

Workspace webhooks deliver events to an HTTP endpoint, signed with HMAC-SHA256 in `X-Webhook-Signature: sha256=<hex>`. They are managed under `/api/v1/workspaces/{workspace_id}/webhooks`.

A webhook can subscribe to exactly these 14 events; the API refuses any other event name when a webhook is created or updated:

| Area | Events |
|------|--------|
| Issues | `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed` |
| Comments | `comment.created`, `comment.updated`, `comment.deleted` |
| Labels | `label.added`, `label.removed` |
| Sprints | `sprint.started`, `sprint.completed` |
| AI tasks | `ai.task_completed`, `ai.task_failed` |

The **Webhooks** page of the web UI offers `issue.created`, `issue.updated` and `comment.created`; use the API to subscribe to the others. Each delivery is sent once and recorded with its request headers, response status and body; there is no automatic retry. Delivery records are listed under `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries`.

Every delivery carries the headers `Content-Type: application/json`, `User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)`, `X-Webhook-Signature`, `X-Webhook-Event` and `X-Webhook-Delivery`. Endpoints that resolve to private or internal addresses are refused unless they are listed in [`[outbound]`](../configuration/#outbound-requests). Sylvode Webhook is a receiver that dispatches these deliveries to agents.

## MCP Access

The MCP server and the `sylvode` CLI act within the workspace set by `mcp.workspace_id` in the configuration file, and a bot token only works in its own workspace. MCP tools such as `projects.list` operate on that workspace; it cannot be chosen per call.

## Next Steps

- [Projects](#projects) -- Create and manage projects in a workspace
- [Members & Permissions](#members) -- Members, roles and bot tokens

---

## Project Management {#projects}

A **project** lives inside a workspace and contains issues, sprints, forms, resources and governance proposals. Each project has a **key** (for example `API`, `FRONT`, `OPS2`) that prefixes its issue identifiers.

### Creating a Project

In your workspace, open **Projects** and create a project:

| Field | Required | Description | Example |
|-------|----------|-------------|---------|
| Name | Yes | Display name | "Backend API" |
| Key | Yes | Uppercase letters and digits only | "API" |
| Project type | No | Scenario type such as `code_project` | `code_project` |
| Description | No | Project summary | "REST API and business logic" |

Issue identifiers combine the key with a per-project sequence number: `API-1`, `API-2`, and so on.

A project can also be created from a scenario template (`scenario_template_key`), which installs its workflow, forms and resources; `GET /api/v1/scenario-templates` lists them.

### Project Views

The web UI provides these views per project:

- **Issues** -- list view with filters and search.
- **Board** -- kanban view with one column per workflow state.
- **Cycles** -- sprint planning. See [Sprints](/en/sylvode/issues/#sprints).
- **Forms** -- universal business forms and their records.

### API Reference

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

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/projects` | Create a project (`key`, `name`; optional `description`, `type_key`, `type_settings`, `scenario_template_key`) |
| GET | `/api/v1/workspaces/{workspace_id}/projects` | List projects |
| GET | `/api/v1/projects/{id}` | Get a project |
| PUT | `/api/v1/projects/{id}` | Update a project |
| DELETE | `/api/v1/projects/{id}` | Delete a project |
| GET | `/api/v1/export/project/{id}` | Export a project |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | Import a project |

### MCP Tools

| Tool | Required parameters | Description |
|------|---------------------|-------------|
| `projects.list` | -- | List the projects of the bot's workspace |
| `projects.get` | `project_id` | Get project details |
| `projects.create` | `key`, `name` | Create a project |
| `projects.update` | `project_id` | Update name, key, description or type |
| `projects.delete` | `project_id` | Delete a project |

The `sylvode` CLI offers `projects list`, `projects get <ID>` and `projects create --key <KEY> --name <NAME>`; see [CLI](/en/sylvode/cli/).

### Next Steps

- [Issues](/en/sylvode/issues/) -- Create and manage issues in projects
- [Members](#members) -- Workspace roles

---

## Members & Permissions {#members}

Sylvode has two layers of roles:

- **System roles** on the user account: `admin` or `user`. The first account created becomes `admin`; system administrators manage user accounts under **Admin → Users**.
- **Workspace roles** on each membership: `owner`, `admin` or `member`.

### Workspace Roles

| Role | How it is assigned | What it can do |
|------|--------------------|----------------|
| **owner** | The user who created the workspace | Everything an admin can do, and assign or change `admin` roles. The owner's role cannot be changed and the owner cannot be removed. |
| **admin** | Chosen when a member is added or edited | Add and remove members, change `member` roles, create and revoke bot tokens, update workspace settings. An admin cannot assign the `admin` role or change another admin. |
| **member** | Chosen when a member is added or edited | Work in the workspace's projects. Members cannot add or remove members. |

### Adding Members

Members are existing user accounts; the web UI has no invitation by email. Open **Workspace → Members**, search for a user by name or email, choose `admin` or `member`, and add them. A user who has no account yet must first be created by a system administrator under **Admin → Users**.

### Managing Members

From the members list you can change a member's role between `admin` and `member` (subject to the rules above) and remove a member.

### User Types

User accounts have an entity type:

| Type | Description | Created by |
|------|-------------|------------|
| `human` | A person who logs in with email and password | The first registration, or a system administrator |
| `bot` | The identity behind a bot token | Creating a bot token |

Creating a bot token also creates a bot user with the token's display name. It appears in activity feeds and audit logs, and bot users cannot log in with a password.

### Bot Tokens {#bot-tokens}

Bot tokens let AI assistants, the MCP server, the `sylvode` CLI and other tools call the API. Each token:

- has the `opr_` prefix and is shown only once, when it is created;
- belongs to one workspace;
- carries **permissions**: `read` (safe HTTP methods), `write` (adds the unsafe methods) or `admin` (also counts as a workspace administrator); each implies the ones before it, and the default is `read`;
- is bound to one **transport surface**: `rest` (the default), `mcp_http`, `mcp_sse`, `mcp_stdio`, `cli` or `cli_tools_call`. The API refuses a token that is presented through a different transport than the one it was created for;
- may have an expiry time.

Only workspace owners and admins can create or revoke bot tokens.

#### Creating a Bot Token

In the web UI, **Workspace → Members** creates tokens with a display name and permissions. These tokens use the default `rest` surface, so they are for calling the REST API directly.

For the MCP server or the CLI, create the token through the API and choose the surface it will be used with -- `mcp_stdio` for a stdio MCP client, `mcp_http` or `mcp_sse` for a client of a shared MCP server, `cli` for the `sylvode` CLI:

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token of a workspace owner or admin>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
```

The response contains the raw `token` once. Copy it immediately.

#### Using Bot Tokens

A token for the MCP stdio transport or the CLI goes into the `[mcp]` section of the configuration file:

```toml
[mcp]
bot_token = "opr_your_token_here"
workspace_id = "your-workspace-uuid"
```

A client of a shared HTTP or SSE MCP server sends its own token in `Authorization: Bearer opr_...`. A `rest` token is used directly against the API:

```bash
curl -H "Authorization: Bearer opr_your_token_here" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

### API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | List members |
| POST | `/api/v1/workspaces/{workspace_id}/members` | Add a member (`user_id`, `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Change a member's role (`role`) |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Remove a member |
| GET | `/api/v1/workspaces/{workspace_id}/users` | Search users to add (`search`, `limit`) |
| GET | `/api/v1/workspaces/{workspace_id}/bots` | List bot tokens |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | Create a bot token (`name`; optional `permissions`, `transport_surface`, `expires_at`) |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | Revoke a bot token |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | List metadata-only bot operation records |

### MCP Tools

| Tool | Description |
|------|-------------|
| `members.list` | List workspace members and their roles |
| `bot_operation_logs.list` | List metadata-only bot operation records |

### Next Steps

- [Workspace Management](/en/sylvode/workspace/) -- Workspace configuration
- [MCP Server](/en/sylvode/mcp-server/) -- Use bot tokens with AI assistants
