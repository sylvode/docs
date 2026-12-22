---
title: 工作区管理
description: 工作区是 Sylvode 的顶级组织单元。了解如何创建、配置和管理工作区。
---
# 工作区管理

**工作区**是 Sylvode 的顶级组织单元。每个工作区拥有自己的项目、成员、标签、Bot Token、Webhook 和工作流，用户可以属于多个工作区。

## 创建工作区

登录后，打开 **Workspace**，填写以下字段创建工作区：

| 字段 | 必填 | 说明 |
|-------|----------|-------------|
| 名称 | 是 | 显示名称（例如"工程团队"） |
| 标识（Slug） | 是 | URL 友好的标识符；Web 界面会根据名称自动生成 |

创建者成为该工作区的 **owner**。

## 工作区结构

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

标签按工作区创建；参见[标签](/zh/sylvode/issues/#labels)。

## 工作区页面

Web 界面把工作区管理分为以下页面：

- **Projects** -- 工作区的项目。参见[项目](#projects)。
- **Members** -- 添加已有用户、更改角色、移除成员以及管理 Bot Token。参见[成员](#members)。
- **Webhooks** -- 用于外部集成的出站 Webhook 端点。
- **Workflows** -- 自定义工作流状态。参见[工作流状态](/zh/sylvode/issues/#workflow)。
- **Connections** -- 工作区内各 Bot 的操作记录（仅含元数据）。
- **Flow** -- 工作区的 Flow 页面、导航器和 Collection。
- **Settings** -- 重命名工作区（标识只读显示）或删除工作区。

## API 访问

```bash
# List workspaces
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces

# Get workspace details
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>
```

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| POST | `/api/v1/workspaces` | 创建工作区（`slug`、`name`） |
| GET | `/api/v1/workspaces` | 列出工作区 |
| GET | `/api/v1/workspaces/{id}` | 获取工作区 |
| PUT | `/api/v1/workspaces/{id}` | 更新 `name` 或 `slug` |
| DELETE | `/api/v1/workspaces/{id}` | 删除工作区 |

## Webhook {#webhooks}

工作区 Webhook 把事件投递到一个 HTTP 端点，并在 `X-Webhook-Signature: sha256=<hex>` 中附带 HMAC-SHA256 签名。它们在 `/api/v1/workspaces/{workspace_id}/webhooks` 下管理。

Webhook 只能订阅以下 14 种事件；创建或更新 Webhook 时，API 会拒绝其他任何事件名：

| 领域 | 事件 |
|------|--------|
| Issue | `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed` |
| 评论 | `comment.created`, `comment.updated`, `comment.deleted` |
| 标签 | `label.added`, `label.removed` |
| Sprint | `sprint.started`, `sprint.completed` |
| AI 任务 | `ai.task_completed`, `ai.task_failed` |

Web 界面的 **Webhooks** 页面提供 `issue.created`、`issue.updated` 和 `comment.created`；订阅其他事件请使用 API。每次投递只发送一次，并记录其请求头、响应状态和响应体；没有自动重试。投递记录列在 `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` 下。

每次投递都携带请求头 `Content-Type: application/json`、`User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)`、`X-Webhook-Signature`、`X-Webhook-Event` 和 `X-Webhook-Delivery`。解析到私有或内部地址的端点会被拒绝，除非它们列在 [`[outbound]`](../configuration/#outbound-requests) 中。Sylvode Webhook 是一个接收端，负责把这些投递分发给代理。

## MCP 访问

MCP 服务器和 `sylvode` CLI 在配置文件中 `mcp.workspace_id` 指定的工作区内操作，Bot Token 也只在其所属的工作区内有效。`projects.list` 等 MCP 工具作用于该工作区；无法在单次调用中另行选择。

## 下一步

- [项目](#projects) -- 在工作区内创建和管理项目
- [成员与权限](#members) -- 成员、角色与 Bot Token

---

## 项目管理 {#projects}

**项目**存在于工作区内，包含 Issue、Sprint、表单、资源和治理提案。每个项目有一个 **键**（例如 `API`、`FRONT`、`OPS2`），作为其 Issue 标识符的前缀。

### 创建项目

在工作区中打开 **Projects** 并创建项目：

| 字段 | 必填 | 说明 | 示例 |
|-------|----------|-------------|---------|
| 名称 | 是 | 显示名称 | "Backend API" |
| 键 | 是 | 只能包含大写字母和数字 | "API" |
| 项目类型 | 否 | 场景类型，例如 `code_project` | `code_project` |
| 描述 | 否 | 项目摘要 | "REST API and business logic" |

Issue 标识符由键和项目内的序号组成：`API-1`、`API-2`，依此类推。

项目也可以从场景模板（`scenario_template_key`）创建，模板会安装其工作流、表单和资源；`GET /api/v1/scenario-templates` 列出所有场景模板。

### 项目视图

Web 界面为每个项目提供以下视图：

- **Issues** -- 列表视图，支持筛选和搜索。
- **Board** -- 看板视图，每个工作流状态一列。
- **Cycles** -- Sprint 计划。参见 [Sprint](/zh/sylvode/issues/#sprints)。
- **Forms** -- 万能业务表单及其记录。

### API 参考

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

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/projects` | 创建项目（`key`、`name`；可选 `description`、`type_key`、`type_settings`、`scenario_template_key`） |
| GET | `/api/v1/workspaces/{workspace_id}/projects` | 列出项目 |
| GET | `/api/v1/projects/{id}` | 获取项目 |
| PUT | `/api/v1/projects/{id}` | 更新项目 |
| DELETE | `/api/v1/projects/{id}` | 删除项目 |
| GET | `/api/v1/export/project/{id}` | 导出项目 |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | 导入项目 |

### MCP 工具

| 工具 | 必需参数 | 说明 |
|------|---------------------|-------------|
| `projects.list` | -- | 列出 Bot 所在工作区的项目 |
| `projects.get` | `project_id` | 获取项目详情 |
| `projects.create` | `key`, `name` | 创建项目 |
| `projects.update` | `project_id` | 更新名称、键、描述或类型 |
| `projects.delete` | `project_id` | 删除项目 |

`sylvode` CLI 提供 `projects list`、`projects get <ID>` 和 `projects create --key <KEY> --name <NAME>`；参见 [CLI](/zh/sylvode/cli/)。

### 下一步

- [Issue](/zh/sylvode/issues/) -- 在项目内创建和管理 Issue
- [成员](#members) -- 工作区角色

---

## 成员与权限 {#members}

Sylvode 的角色分为两层：

- 用户账号上的**系统角色**：`admin` 或 `user`。第一个创建的账号成为 `admin`；系统管理员在 **Admin → Users** 下管理用户账号。
- 每个成员关系上的**工作区角色**：`owner`、`admin` 或 `member`。

### 工作区角色

| 角色 | 如何分配 | 权限 |
|------|--------------------|----------------|
| **owner** | 创建工作区的用户 | 拥有 admin 的全部权限，并可分配或更改 `admin` 角色。owner 的角色不可更改，owner 也不能被移除。 |
| **admin** | 在添加或编辑成员时选择 | 添加和移除成员、更改 `member` 角色、创建和吊销 Bot Token、更新工作区设置。admin 不能分配 `admin` 角色，也不能更改其他 admin。 |
| **member** | 在添加或编辑成员时选择 | 在工作区的项目中工作。member 不能添加或移除成员。 |

### 添加成员

成员必须是已有的用户账号；Web 界面不提供邮件邀请。打开 **Workspace → Members**，按名称或邮箱搜索用户，选择 `admin` 或 `member`，然后添加。尚无账号的用户需要先由系统管理员在 **Admin → Users** 下创建。

### 管理成员

在成员列表中，你可以在 `admin` 和 `member` 之间更改成员的角色（遵循上述规则），也可以移除成员。

### 用户类型

用户账号带有一个实体类型：

| 类型 | 说明 | 创建方式 |
|------|-------------|------------|
| `human` | 使用邮箱和密码登录的人 | 首次注册，或由系统管理员创建 |
| `bot` | Bot Token 背后的身份 | 创建 Bot Token |

创建 Bot Token 时会同时创建一个以该 token 显示名称命名的 Bot 用户。它会出现在活动流和审计日志中，Bot 用户不能用密码登录。

### Bot Token {#bot-tokens}

Bot Token 让 AI 助手、MCP 服务器、`sylvode` CLI 和其他工具调用 API。每个 token：

- 带有 `opr_` 前缀，只在创建时显示一次；
- 属于一个工作区；
- 携带**权限**：`read`（安全的 HTTP 方法）、`write`（增加不安全的方法）或 `admin`（同时视为工作区管理员）；后者包含前者的全部权限，默认为 `read`；
- 绑定到一个**传输面**：`rest`（默认）、`mcp_http`、`mcp_sse`、`mcp_stdio`、`cli` 或 `cli_tools_call`。如果 token 通过与创建时不同的传输面出示，API 会拒绝它；
- 可以设置过期时间。

只有工作区 owner 和 admin 可以创建或吊销 Bot Token。

#### 创建 Bot Token

在 Web 界面中，**Workspace → Members** 可以创建带显示名称和权限的 token。这些 token 使用默认的 `rest` 传输面，因此用于直接调用 REST API。

对于 MCP 服务器或 CLI，请通过 API 创建 token，并选择它将使用的传输面 -- stdio MCP 客户端用 `mcp_stdio`，共享 MCP 服务器的客户端用 `mcp_http` 或 `mcp_sse`，`sylvode` CLI 用 `cli`：

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token of a workspace owner or admin>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
```

响应中只包含一次原始 `token`。请立即复制。

#### 使用 Bot Token

用于 MCP stdio 传输或 CLI 的 token 写在配置文件的 `[mcp]` 段中：

```toml
[mcp]
bot_token = "opr_your_token_here"
workspace_id = "your-workspace-uuid"
```

共享 HTTP 或 SSE MCP 服务器的客户端在 `Authorization: Bearer opr_...` 中发送自己的 token。`rest` token 直接用于调用 API：

```bash
curl -H "Authorization: Bearer opr_your_token_here" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

### API 参考

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | 列出成员 |
| POST | `/api/v1/workspaces/{workspace_id}/members` | 添加成员（`user_id`、`role`） |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | 更改成员角色（`role`） |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | 移除成员 |
| GET | `/api/v1/workspaces/{workspace_id}/users` | 搜索可添加的用户（`search`、`limit`） |
| GET | `/api/v1/workspaces/{workspace_id}/bots` | 列出 Bot Token |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | 创建 Bot Token（`name`；可选 `permissions`、`transport_surface`、`expires_at`） |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | 吊销 Bot Token |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | 列出 Bot 操作记录（仅含元数据） |

### MCP 工具

| 工具 | 说明 |
|------|-------------|
| `members.list` | 列出工作区成员及其角色 |
| `bot_operation_logs.list` | 列出 Bot 操作记录（仅含元数据） |

### 下一步

- [工作区管理](/zh/sylvode/workspace/) -- 工作区配置
- [MCP 服务器](/zh/sylvode/mcp-server/) -- 在 AI 助手中使用 Bot Token
