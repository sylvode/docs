---
title: REST API 概述
description: Sylvode 在 /api/v1 下提供 REST API，用于工作区、项目、Issue、治理、表单、Flow 等。涵盖响应包装格式、错误码、分页和健康检查。
---
# REST API 概述

Sylvode 提供使用 **Rust** 和 **Axum** 构建的 REST API。所有路由都位于 `/api/v1` 下，另有不带版本前缀的 `/health` 和 `/ready`。请求和响应均为 JSON，请求通过 JWT 访问令牌或工作区 Bot Token 认证。

## 基础 URL

```
http://localhost:8081/api/v1
```

`8081` 既是内置 compose 栈对外发布的 API 端口，也是 API 自身的默认监听端口。前端的 nginx 会把 `/api` 代理到 API，因此通过前端也可以在 `http://localhost:3000/api/v1` 访问同一个 API；生产部署通常通过前端的 URL 对外提供 API。

## 响应格式

响应使用统一的 JSON 包装格式。

### 成功

```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

### 错误

```json
{
  "code": 400,
  "message": "Detailed error description"
}
```

::: warning HTTP 状态码
错误通过包装格式返回。无论成功还是出错，API 响应的 HTTP 状态码都是 `200`，因此请检查 `code`，而不是 HTTP 状态码。
:::

包装格式中的错误码：

| 错误码 | 含义 |
|------|---------|
| 400 | 请求错误（验证错误） |
| 401 | 未授权（缺少令牌或令牌无效） |
| 403 | 禁止访问（权限不足） |
| 404 | 未找到 |
| 409 | 冲突（例如邮箱已被注册） |
| 500 | 内部错误或数据库错误 |

Flow 及其他较新的端点会在错误包装中额外加入稳定的 `error_code` 字符串，必要时还会附带 `details` 对象。

## API 分类

所有路径均相对于 `/api/v1`：

| 类别 | 路径 | 说明 |
|----------|-------|-------------|
| [认证](#authentication) | `/auth/*` | 注册、登录、刷新、登出、当前用户 |
| 管理 | `/admin/*` | 用户管理和统计（系统管理员） |
| 工作区与成员 | `/workspaces`, `/workspaces/{id}/members`, `/workspaces/{id}/users` | 工作区、成员、用户搜索 |
| Bot Token | `/workspaces/{id}/bots`, `/workspaces/{id}/bot-operation-logs` | Bot Token 管理和操作记录 |
| 项目 | `/workspaces/{id}/projects`, `/projects/{id}` | 项目 CRUD、资源、上下文、插件 |
| Issue | `/projects/{id}/issues`, `/issues/{id}`, `/issues/by-identifier/{identifier}` | Issue CRUD、评论、标签、动态 |
| 看板 | `/projects/{id}/board` | 看板数据 |
| 工作流 | `/workspaces/{id}/workflows`, `/workflows/*`, `/workflow-states/*` | 自定义工作流 |
| Sprint | `/projects/{id}/sprints`, `/sprints/{id}` | Sprint CRUD |
| 标签 | `/workspaces/{id}/labels`, `/labels/{id}` | 标签 CRUD |
| 搜索 | `/search` | 在 Issue、项目和评论中按子串搜索 |
| 治理 | `/proposals/*`, `/decisions/*`, `/governance/*`, `/trust-scores/*`, `/vetoers`, `/impact-reviews/*`, `/proposal-templates/*` | 治理中心 |
| AI | `/projects/{id}/ai-participants/*`, `/projects/{id}/ai/tasks`, `/ai/callbacks/*` | AI 参与者、任务和回调 |
| 表单 | `/forms/*`, `/form-records/*`, `/form-views/*`, `/form-attachments/*` | 万能表单 |
| Flow | `/workspaces/{id}/features/flow`, `/flow/*`, `/collab/*` | Flow 对象与协作 |
| 文件 | `/upload`, `/uploads/*` | 文件上传和下载 |
| Webhook | `/workspaces/{id}/webhooks/*` | Webhook CRUD 和投递记录 |
| 通知 | `/notifications/*` | 站内通知 |

核心模块的端点请参阅[端点参考](#endpoints)。

## Content Type

`POST`、`PUT` 和 `PATCH` 请求使用 `Content-Type: application/json`，文件上传除外，它使用 `multipart/form-data`。

## 分页

分页的列表端点接收 `page` 和 `per_page`：

```bash
curl "http://localhost:8081/api/v1/projects/<id>/issues?page=1&per_page=20" \
  -H "Authorization: Bearer <token>"
```

对于 Issue，`per_page` 默认为 15，上限为 100。

## 搜索

搜索端点以不区分大小写的子串匹配方式匹配 Issue、项目和评论：

```bash
curl "http://localhost:8081/api/v1/search?q=authentication" \
  -H "Authorization: Bearer <token>"
```

## 健康检查

以下两个端点不需要认证：

```bash
# Liveness: {"code":0,"message":"success","data":{"status":"ok","service":"api"}}
curl http://localhost:8081/health

# Readiness: pings the database
curl http://localhost:8081/ready
```

## 下一步

- [认证](#authentication) -- JWT 认证和 Bot Token
- [端点参考](#endpoints) -- 端点列表
- [MCP 服务器](/zh/sylvode/mcp-server/) -- 提供 140 个工具的 AI 友好接口

---

## 认证 {#authentication}

Sylvode 对用户使用 **JWT 访问令牌和刷新令牌**，对 AI 助手、MCP 服务器、`sylvode` CLI 及其他自动化工具使用 **Bot Token**。

### 用户认证（JWT）

#### 注册

`POST /api/v1/auth/register` 接收 `email`、`name` 和 `password`（至少 8 个字符）：

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "Jane Doe",
    "password": "SecurePassword123"
  }'
```

响应：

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

响应还会把访问令牌和刷新令牌写入 Cookie。

::: tip 谁可以注册
数据库中还没有任何用户时，注册是开放的，新账号获得系统角色 `admin`。此后，请求必须携带系统管理员的访问令牌，新账号获得角色 `user`。Web 界面没有注册页面，由管理员在 **Admin → Users** 中创建账号。
:::

#### 登录

```bash
curl -X POST http://localhost:8081/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123"
  }'
```

响应结构与注册响应相同：包含带 `role` 的 `user`，以及 `tokens`。Bot 用户无法登录。

#### 使用访问令牌

在 `Authorization` 头部中携带访问令牌：

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/workspaces
```

#### 令牌刷新

访问令牌过期后，使用刷新令牌获取新的令牌对。刷新令牌可以放在请求体中发送，在浏览器中也可以通过 `refresh_token` Cookie 发送：

```bash
curl -X POST http://localhost:8081/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "eyJ..."}'
```

#### 获取当前用户

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/auth/me
```

返回当前用户，包含 `role`（`admin` 或 `user`）。

### 令牌配置

令牌签名和有效期在配置文件的 `[auth]` 段中设置，而不是通过环境变量：

| 键 | 默认值 | 说明 |
|-----|---------|-------------|
| `jwt_secret` | 无；**必填** | 用于签名所有访问令牌和刷新令牌。至少 16 个字符，建议使用 64 个十六进制字符 |
| `access_ttl_seconds` | `1296000`（15 天） | 访问令牌有效期 |
| `refresh_ttl_seconds` | `1728000`（20 天） | 刷新令牌有效期 |

```toml
[auth]
jwt_secret = "<output of openssl rand -hex 32>"
access_ttl_seconds = 86400
refresh_ttl_seconds = 1728000
```

::: danger 生产安全
使用 `openssl rand -hex 32` 生成 `jwt_secret` 并妥善保密。轮换该值会使所有已签发的令牌失效。占位值会在启动时被拒绝。
:::

### Bot Token 认证

Bot Token 用于 AI 助手和自动化工具的认证。每个 Bot Token 属于一个工作区，使用 `opr_` 前缀。

#### 创建 Bot Token

工作区所有者和管理员可以在 Web 界面（**Workspace → Members**）或通过 API 创建 Bot Token：

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "rest"}'
```

响应中只会返回一次原始 `token`。

#### 使用 Bot Token

Bot Token 的发送方式与访问令牌相同：

```bash
curl -H "Authorization: Bearer opr_abc123..." \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

#### Bot Token 属性

| 属性 | 说明 |
|----------|-------------|
| 前缀 | `opr_` |
| 范围 | 单个工作区 |
| 权限 | `read`（安全 HTTP 方法；默认值）、`write`（增加非安全方法）、`admin`（同时视为工作区管理员） |
| 传输面 | `rest`（默认）、`mcp_http`、`mcp_sse`、`mcp_stdio`、`cli` 或 `cli_tools_call`；在其他传输方式上使用会被拒绝 |
| 过期 | 可选的 `expires_at` |
| 身份 | 创建一个 Bot 用户；操作记录在该 Bot 名下 |

在 Web 界面中创建的令牌使用 `rest` 传输面。MCP 服务器和 CLI 的用法见 [Bot Token](/zh/sylvode/workspace/#bot-tokens)。

### 认证端点汇总

| 端点 | 方法 | 说明 |
|----------|--------|-------------|
| `/api/v1/auth/register` | POST | 创建账号；系统中尚无用户时开放注册，之后需要系统管理员的 token |
| `/api/v1/auth/login` | POST | 登录并获取令牌 |
| `/api/v1/auth/refresh` | POST | 刷新令牌对 |
| `/api/v1/auth/logout` | POST | 登出 |
| `/api/v1/auth/me` | GET | 当前用户 |
| `/api/v1/auth/me/profile` | PUT | 更新姓名、邮箱和头像 |
| `/api/v1/auth/me/password` | PUT | 修改密码 |
| `/api/v1/auth/me/preferences` | GET, PUT | 通知偏好 |

### 下一步

- [端点参考](#endpoints) -- 端点列表
- [MCP 服务器](/zh/sylvode/mcp-server/) -- 在 MCP 中使用 Bot Token
- [成员与权限](/zh/sylvode/workspace/#members) -- 角色

---

## API 端点参考 {#endpoints}

本页列出核心模块的端点。除特别注明外，所有路径都位于 `/api/v1` 下，且除标注项外均需要认证。表单、Flow、插件、项目类型和场景模板还有更多端点，此处未列出；所有路由都在 `apps/api/src/main.rs` 中注册。

路径参数写作 `{name}`。

### 认证

| 方法 | 端点 | 说明 | 需要认证 |
|--------|----------|-------------|------|
| POST | `/api/v1/auth/register` | 创建账号；仅在尚无任何用户时开放 | 第一个账号之后需要管理员令牌 |
| POST | `/api/v1/auth/login` | 登录并获取令牌 | 否 |
| POST | `/api/v1/auth/refresh` | 刷新令牌对 | 否（使用刷新令牌） |
| POST | `/api/v1/auth/logout` | 登出 | -- |
| GET | `/api/v1/auth/me` | 当前用户 | 是 |
| PUT | `/api/v1/auth/me/profile` | 更新个人资料 | 是 |
| PUT | `/api/v1/auth/me/password` | 修改密码 | 是 |
| GET, PUT | `/api/v1/auth/me/preferences` | 通知偏好 | 是 |

### 工作区

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces` | 列出用户的工作区 |
| POST | `/api/v1/workspaces` | 创建工作区（`slug`、`name`） |
| GET | `/api/v1/workspaces/{id}` | 获取工作区 |
| PUT | `/api/v1/workspaces/{id}` | 更新工作区 |
| DELETE | `/api/v1/workspaces/{id}` | 删除工作区 |
| GET | `/api/v1/workspaces/{workspace_id}/activities` | 工作区动态 |

### 工作区成员

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | 列出成员 |
| POST | `/api/v1/workspaces/{workspace_id}/members` | 添加成员（`user_id`、`role`） |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | 修改成员角色 |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | 移除成员 |
| GET | `/api/v1/workspaces/{workspace_id}/users` | 搜索可添加的用户 |

### Bot Token

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/bots` | 列出 Bot Token |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | 创建 Bot Token |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | 吊销 Bot Token |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | Bot 操作记录 |

### 项目

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/projects` | 列出项目 |
| POST | `/api/v1/workspaces/{workspace_id}/projects` | 创建项目 |
| GET | `/api/v1/projects/{id}` | 获取项目 |
| PUT | `/api/v1/projects/{id}` | 更新项目 |
| DELETE | `/api/v1/projects/{id}` | 删除项目 |
| GET | `/api/v1/projects/{project_id}/activities` | 项目动态 |
| GET | `/api/v1/projects/{project_id}/board` | 看板数据 |
| GET | `/api/v1/export/project/{id}` | 导出项目 |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | 导入项目 |

### Issue（工作项）

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/issues` | 列出 Issue（`page`、`per_page`、`state`、`assignee_id`、`priority`、`label_ids`、`sort_by`、`sort_order`） |
| POST | `/api/v1/projects/{project_id}/issues` | 创建 Issue |
| GET | `/api/v1/issues/{id}` | 通过 UUID 获取 Issue |
| GET | `/api/v1/issues/by-identifier/{identifier}` | 通过标识符获取 Issue，例如 `API-42` |
| PUT | `/api/v1/issues/{id}` | 更新 Issue |
| DELETE | `/api/v1/issues/{id}` | 删除 Issue |
| GET | `/api/v1/issues/{issue_id}/activities` | Issue 动态 |
| GET | `/api/v1/my/issues` | 当前用户的 Issue |

#### Issue 字段（创建/更新）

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

### 评论

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/issues/{issue_id}/comments` | 列出 Issue 的评论 |
| POST | `/api/v1/issues/{issue_id}/comments` | 创建评论（`content`，可选 `mentions`） |
| PUT | `/api/v1/comments/{id}` | 更新评论 |
| DELETE | `/api/v1/comments/{id}` | 删除评论 |

### 标签

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/labels` | 列出工作区标签 |
| POST | `/api/v1/workspaces/{workspace_id}/labels` | 创建标签 |
| GET | `/api/v1/projects/{project_id}/labels` | 项目可用的标签 |
| PUT | `/api/v1/labels/{id}` | 更新标签 |
| DELETE | `/api/v1/labels/{id}` | 删除标签 |
| GET | `/api/v1/issues/{issue_id}/labels` | 列出 Issue 的标签 |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | 为 Issue 添加标签 |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | 批量添加标签（`label_ids`） |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | 移除 Issue 的标签 |

### Sprint

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/sprints` | 列出 Sprint |
| POST | `/api/v1/projects/{project_id}/sprints` | 创建 Sprint |
| PUT | `/api/v1/sprints/{id}` | 更新 Sprint |
| DELETE | `/api/v1/sprints/{id}` | 删除 Sprint |

### 工作流

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET, POST | `/api/v1/workspaces/{workspace_id}/workflows` | 列出或创建工作流 |
| GET, PUT, DELETE | `/api/v1/workflows/{workflow_id}` | 读取、更新或删除工作流 |
| GET, POST | `/api/v1/workflows/{workflow_id}/states` | 列出或添加状态 |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | 调整状态顺序 |
| PUT, DELETE | `/api/v1/workflow-states/{state_id}` | 更新或删除状态 |
| PUT | `/api/v1/projects/{project_id}/workflow` | 为项目指定工作流 |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | 项目的生效工作流 |

### 提案

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/proposals` | 列出提案（`status`、`proposal_type`、`domain`、`page`、`per_page`、`sort`） |
| POST | `/api/v1/proposals` | 创建提案 |
| GET, PATCH, DELETE | `/api/v1/proposals/{id}` | 读取、更新或删除提案（更新和删除仅限 `draft` 状态） |
| POST | `/api/v1/proposals/{id}/submit` | 提交草稿（作者） |
| POST | `/api/v1/proposals/{id}/start-voting` | 开始投票（作者） |
| POST | `/api/v1/proposals/{id}/archive` | 归档（作者或管理员） |
| GET, POST | `/api/v1/proposals/{id}/votes` | 列出投票或投票（`choice`、`reason`） |
| DELETE | `/api/v1/proposals/{id}/votes/mine` | 撤回自己的投票 |
| GET, POST | `/api/v1/proposals/{id}/comments` | 列出或添加提案评论 |
| GET, POST | `/api/v1/proposals/{id}/issues` | 列出或关联 Issue |
| DELETE | `/api/v1/proposals/{proposal_id}/issues/{issue_id}` | 取消关联 Issue |
| GET | `/api/v1/proposals/{id}/decision` | 提案的决策 |
| GET | `/api/v1/proposals/{id}/timeline`, `/api/v1/proposals/{id}/chain` | 时间线和链路 |

### 否决

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET, POST, DELETE | `/api/v1/proposals/{id}/veto` | 读取、行使或撤回否决 |
| POST | `/api/v1/proposals/{id}/veto/escalation` | 升级否决（提案作者） |
| POST | `/api/v1/proposals/{id}/veto/escalation/vote` | 对升级投票（`overturn`） |
| GET, POST, DELETE | `/api/v1/vetoers` | 列出、授予或撤销否决者 |

### 治理与决策

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET, PUT | `/api/v1/governance/config` | 按项目的治理配置（`project_id`） |
| GET | `/api/v1/governance/audit-logs` | 治理审计日志 |
| GET | `/api/v1/decisions` | 列出决策 |
| GET | `/api/v1/decisions/{id}` | 获取决策 |
| GET | `/api/v1/decisions/analytics` | 决策分析 |
| GET, POST, PATCH, DELETE | `/api/v1/proposals/{id}/impact-review` | 提案的影响评审 |
| GET | `/api/v1/impact-reviews` | 列出影响评审 |
| GET, POST, PUT, DELETE | `/api/v1/proposal-templates`, `/api/v1/proposal-templates/{id}` | 提案模板 |

### 信任分

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/trust-scores` | 列出信任分 |
| GET | `/api/v1/trust-scores/{user_id}` | 某用户的信任分 |
| GET | `/api/v1/trust-scores/{user_id}/history` | 某用户的评分历史 |
| GET | `/api/v1/trust-scores/{user_id}/{domain}` | 某用户在单个领域的评分 |
| GET, POST | `/api/v1/trust-scores/appeals` | 列出或提出申诉（`log_id`、`reason`） |
| GET, PATCH, DELETE | `/api/v1/trust-scores/appeals/{id}` | 读取、审核或删除申诉 |

### AI 参与者与任务

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET, POST | `/api/v1/projects/{project_id}/ai-participants` | 列出或注册 AI 参与者 |
| GET, PATCH, DELETE | `/api/v1/projects/{project_id}/ai-participants/{id}` | 读取、更新或移除 AI 参与者 |
| GET | `/api/v1/projects/{project_id}/ai-participants/{id}/stats` | AI 参与者统计 |
| GET, POST | `/api/v1/projects/{project_id}/ai/tasks` | 列出或创建 AI 任务 |
| POST | `/api/v1/ai/callbacks/task/{task_id}/progress` | 上报任务进度 |
| POST | `/api/v1/ai/callbacks/task/{task_id}/complete` | 完成任务 |
| POST | `/api/v1/ai/callbacks/task/{task_id}/fail` | 标记任务失败 |

### 文件上传

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| POST | `/api/v1/upload` | 上传文件（`multipart/form-data`，字段 `file`，最大 50 MB） |
| GET | `/api/v1/uploads/{file_name}` | 下载已上传的文件 |

允许的扩展名：`png`、`jpg`、`jpeg`、`gif`、`webp`、`mp4`、`webm`、`mov`、`avi`、`zip`、`gz`、`tar.gz`、`log`、`txt`、`pdf`、`json`、`csv`、`xml`。

### Webhook

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/webhooks` | 列出 Webhook |
| POST | `/api/v1/workspaces/{workspace_id}/webhooks` | 创建 Webhook（`url`、`events`；可选 `name`、`secret`、`active`、`bot_user_id`） |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | 获取 Webhook |
| PATCH | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | 更新 Webhook |
| DELETE | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | 删除 Webhook |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` | 投递记录 |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries/{delivery_id}` | 单条投递记录 |

`events` 只接受以下 14 个名称：`issue.created`、`issue.updated`、`issue.assigned`、`issue.deleted`、`issue.state_changed`、`comment.created`、`comment.updated`、`comment.deleted`、`label.added`、`label.removed`、`sprint.started`、`sprint.completed`、`ai.task_completed`、`ai.task_failed`。参见[工作区 Webhook](/zh/sylvode/workspace/#webhooks)。

### 通知

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/notifications` | 列出通知 |
| GET | `/api/v1/notifications/unread-count` | 未读数量 |
| PATCH 或 PUT | `/api/v1/notifications/{id}/read` | 标记单条为已读 |
| PATCH 或 PUT | `/api/v1/notifications/read-all` | 全部标记为已读 |
| DELETE | `/api/v1/notifications/{id}` | 删除通知 |

### 搜索

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET | `/api/v1/search?q=<query>` | 在 Issue、项目和评论中按子串搜索（`type`、`limit`） |

### 管理

| 方法 | 端点 | 说明 |
|--------|----------|-------------|
| GET, POST | `/api/v1/admin/users` | 列出或创建用户（系统管理员） |
| GET, PUT, DELETE | `/api/v1/admin/users/{id}` | 读取、更新或删除用户（系统管理员） |
| PATCH | `/api/v1/admin/users/{id}/status` | 启用或禁用用户 |
| PUT | `/api/v1/admin/users/{id}/password` | 重置用户密码 |
| GET | `/api/v1/admin/stats` | 系统统计 |

### 健康检查

以下两个路径不在 `/api/v1` 下。

| 方法 | 端点 | 说明 | 需要认证 |
|--------|----------|-------------|------|
| GET | `/health` | 存活检查 | 否 |
| GET | `/ready` | 就绪检查，包含一次数据库 ping | 否 |

### 下一步

- [认证](#authentication) -- 令牌
- [API 概述](/zh/sylvode/api/) -- 响应格式和约定
- [MCP 服务器](/zh/sylvode/mcp-server/) -- AI 友好接口
