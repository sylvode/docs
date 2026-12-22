---
title: MCP 服务器
description: Sylvode MCP 服务器通过 HTTP、stdio 和 SSE 提供 140 个工具、4 个静态资源和 22 个资源模板。每个 HTTP 和 SSE 请求都以调用方自己的工作区 Bot 身份执行。
---
# MCP 服务器

Sylvode 内置 **MCP (Model Context Protocol) 服务器**，让 AI 助手可以操作项目、Issue、Sprint、标签、评论、提案、表单、插件、Flow 对象等。它提供 **140 个工具**；工具数量和排序后工具名的哈希固定在 `apps/mcp-server/tool-registry-baseline.json` 中，并与运行时注册表进行比对。

服务器就是以 `serve` 启动的 `mcp-server` 二进制。它不持有数据库连接，也不持有签名密钥：每次调用都会转发给 Sylvode API。

## 传输协议

| 协议 | 命令 | 端点 |
|-----------|---------|-----------|
| **HTTP** | `mcp-server serve --transport http` | `POST /mcp/rpc`, `GET /sse`, `POST /messages`, `GET /health` |
| **stdio** | `mcp-server serve --transport stdio` | stdin/stdout 上的 JSON-RPC |
| **SSE** | `mcp-server serve --transport sse` | `GET /sse`, `POST /messages`, `GET /health` -- 没有 `/mcp/rpc` |

传输协议和监听地址取自配置文件中的 `mcp.transport`（默认 `stdio`）和 `mcp.bind_addr`（默认 `127.0.0.1:8090`），也可以用 `--transport` 和 `--bind-addr` 覆盖配置文件。只有 HTTP 传输会在同一端口上提供全部端点。自带的 compose 栈以 `serve --transport http --bind-addr 0.0.0.0:8090` 运行，并发布端口 `8090`。

## 认证 {#authentication}

**每个 HTTP 或 SSE 请求都以其自身调用方的身份发出。** `/mcp/rpc`、`/sse` 和 `/messages` 要求携带 `Authorization: Bearer <opr_ bot token>`，其他任何请求都返回 `401`；只有 `/health` 是开放的，以便健康检查继续可用。服务器把请求出示的 token 原样转发给 API，由 API 完成认证，因此每次调用都由一个具名 Bot 发出，审计记录中也会记下这个 Bot。不存在共享的入站密钥，也没有任何配置可以放宽这一要求。

stdio 传输和 CLI 没有逐请求的请求头，因此它们以配置文件中的 `mcp.bot_token` 身份执行。

Bot Token 属于一个工作区，带有 `opr_` 前缀，并携带权限：`read`（安全的 HTTP 方法）、`write`（增加不安全的方法）和 `admin`（同时视为工作区管理员）。它还绑定到一个传输面，API 会在其他传输面上拒绝它：stdio 客户端使用 `mcp_stdio`，共享 HTTP 或 SSE 服务器的客户端使用 `mcp_http` 或 `mcp_sse`。在 Web 界面中创建的 token 使用 `rest` 传输面，因此 MCP token 需要通过 `POST /api/v1/workspaces/{workspace_id}/bots` 并指定 `transport_surface` 来创建；参见 [Bot Token](/zh/sylvode/workspace/#bot-tokens)。原始 token 只在创建时显示一次。

## 配置

服务器读取 Sylvode 配置文件中的 `[mcp]` 段，不读取任何环境变量：

```toml
[mcp]
api_url = "http://localhost:8081"     # default; use http://api:8080 inside the compose network
bot_token = "opr_your_token_here"     # required for stdio; unused by http and sse
workspace_id = "your-workspace-uuid"  # required
transport = "stdio"                   # stdio | http | sse
bind_addr = "127.0.0.1:8090"          # http and sse only
```

完整文件参见[配置参考](/zh/sylvode/configuration/)。`--api-url`、`--bot-token`、`--workspace-id`、`--transport` 和 `--bind-addr` 会覆盖配置文件；请把 token 放在配置文件中，因为 `argv` 中的值可以被本机其他进程读取。

### Claude Desktop / Cursor / Codex（stdio）

```json
{
  "mcpServers": {
    "sylvode": {
      "command": "/path/to/mcp-server",
      "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
    }
  }
}
```

这里没有 `env` 块。请使用绝对路径的 `--config`：默认的 `config/sylvode.toml` 是相对于 MCP 客户端启动进程时所在的工作目录解析的。

### HTTP 客户端

一个共享服务器为多个调用方服务，每个客户端发送**自己的** Bot Token：

```json
{
  "mcpServers": {
    "sylvode": {
      "type": "http",
      "url": "http://localhost:8090/mcp/rpc",
      "headers": { "Authorization": "Bearer opr_your_own_workspace_bot_token" }
    }
  }
}
```

### HTTP 模式

```bash
# Start the MCP server
./target/release/mcp-server serve --config config/sylvode.toml --transport http --bind-addr 127.0.0.1:8090

# Health check (no token needed)
curl http://localhost:8090/health

# List the tools
curl -X POST http://localhost:8090/mcp/rpc \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

向 `tools/list` 传入 `params.project_id`，会返回按该项目能力过滤后的工具集。

### SSE 模式

```bash
# 1. Open the stream; the first event names the session endpoint
curl -N -H "Accept: text/event-stream" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  http://localhost:8090/sse
# -> event: endpoint
# -> data: /messages?session_id=<uuid>

# 2. POST a request to that endpoint
curl -X POST "http://localhost:8090/messages?session_id=<uuid>" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"projects.list","arguments":{}}}'
# -> the response arrives on the stream as event: message
```

### Docker Compose

自带的 `docker-compose.yml` 这样定义该服务：

```yaml
mcp-server:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      APP_BIN: mcp-server
  command:
    - "/app/mcp-server"
    - "serve"
    - "--config"
    - "/app/config/sylvode.toml"
    - "--transport"
    - "http"
    - "--bind-addr"
    - "0.0.0.0:8090"
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_MCP_PORT:-8090}:8090"
  volumes:
    - ${SYLVODE_MCP_CONFIG_PATH:-./config/sylvode.compose.mcp.toml}:/app/config/sylvode.toml:ro
```

它的配置文件只包含 `[logging]` 和 `[mcp]`，没有数据库 URL，也没有签名密钥。

## 工具（140 个）

注册表按领域统计的数量：

| 领域 | 数量 | 示例工具 |
|--------|------:|---------------|
| Flow：对象、Collection、记录、协作、投递、功能开关 | 38 | `objects.create`, `objects.reference`, `collections.query`, `records.create`, `collab.status`, `flow.feature_get` |
| 万能表单（表单、记录、视图、权限、Schema 版本、附件） | 33 | `forms.create`, `forms.update_schema`, `form_records.create`, `form_attachments.list` |
| 工作项 | 11 | `work_items.create`, `work_items.get_by_identifier`, `work_items.search` |
| 场景工具 | 9 | `code.change_proposal.create`, `documents.review_risk`, `approval.request` |
| 项目 | 5 | `projects.list`, `projects.create` |
| 标签 | 5 | `labels.create`, `labels.list_by_project` |
| 插件 | 5 | `plugins.install`, `plugins.invoke`, `plugin_invocations.list` |
| 提案与检查结果 | 5 | `proposals.create`, `check_results.create` |
| 项目类型与资源 | 6 | `project_types.get`, `project_resources.create` |
| 旧版页面导入 | 4 | `legacy_pages.inventory`, `legacy_pages.import_preview` |
| Sprint | 4 | `sprints.create`, `sprints.update` |
| 评论 | 3 | `comments.create`, `comments.list`, `comments.delete` |
| 上下文 | 3 | `context.get_project`, `context.get_agent_policy` |
| 场景模板 | 3 | `scenario_templates.list`, `scenario_templates.install` |
| 单项工具 | 6 | `events.tail`, `files.upload`, `members.list`, `search.all`, `release.readiness.get`, `bot_operation_logs.list` |

包含精确参数 Schema 的完整列表由代码生成；不要依赖手工转录的版本。可以用 `list-tools` 二进制（无需运行 API）或调用 `tools/list` 获取：

```bash
cargo run --bin list-tools
```

### 常用工具

| 工具 | 必需参数 | 说明 |
|------|---------------------|-------------|
| `projects.list` | -- | 列出 Bot 所在工作区的项目 |
| `projects.create` | `key`, `name` | 创建项目；key 只能包含大写字母和数字 |
| `work_items.list` | `project_id` | 列出工作项，支持可选筛选和分页 |
| `work_items.get` | `work_item_id` | 获取一个工作项 |
| `work_items.get_by_identifier` | `identifier` | 通过标识符获取工作项，例如 `API-42` |
| `work_items.create` | `project_id`, `title` | 创建工作项；可选 `state`、`priority`、`description`、`assignee_id`、`sprint_id`、`due_at`、`attachments` |
| `work_items.update` | `work_item_id` | 更新工作项 |
| `work_items.search` | `query` | 在调用方可访问的项目中搜索工作项 |
| `comments.create` | `work_item_id`, `content` | 创建评论；内容中的 `@mentions` 会被解析 |
| `labels.create` | `name` | 创建工作区标签；`color` 可选 |
| `sprints.create` | `project_id`, `name` | 创建 Sprint |
| `proposals.create` | `title`, `content`, `project_id` | 创建处于草稿状态的治理提案 |
| `files.upload` | `filename`, `content_base64` | 上传文件（最大 50 MB）并返回其 URL |
| `members.list` | -- | 列出工作区成员和角色 |
| `search.all` | `query` | 搜索项目、工作项和评论 |

插件不会向 `tools/list` 添加条目；插件逻辑通过 `plugins.invoke` 调用。

## 资源

`resources/list` 返回四个静态资源：

- `sylvode://skills/openpr-mcp`
- `sylvode://guides/agents`
- `sylvode://guides/workflows`
- `sylvode://scenario-templates`

`resources/templates/list` 返回 22 个资源模板，包括项目、表单、记录、场景模板和 Issue 资源，以及 Flow 资源 `sylvode://objects/{object_id}` 及其历史和 Schema、Collection 记录和工作区导航器。

`resources/read` 也接受每个 URI 的旧版 `openpr://` 形式。它返回相同的内容，并把 `_meta.canonical_uri` 设为 `sylvode://` URI；对于 `openpr://` 读取，还会附带 `_meta.deprecation = {"replaced_by": "<sylvode:// URI>", "earliest_removal": "2.0"}`。列表端点只返回 `sylvode://` URI。

## 归属请求头

MCP 服务器或 CLI 调用 API 时，会发送 `X-Sylvode-MCP-Tool` 和 `X-Sylvode-MCP-Surface`，同时附带取值相同的旧版 `X-OpenPR-MCP-Tool` 和 `X-OpenPR-MCP-Surface`。API 接受其中任意一组；如果同一字段的两组取值不一致，请求会被拒绝，信封代码为 `401`。

## 代理集成

针对编码代理，仓库提供：

- **AGENTS.md**（`apps/mcp-server/AGENTS.md`）-- 工作流模式和工具示例。
- **技能包**（`skills/openpr-mcp/SKILL.md`）-- 带工作流模板的治理技能，同时以资源 `sylvode://skills/openpr-mcp` 的形式提供。

推荐工作流：

1. 阅读 `AGENTS.md` 或技能资源，了解工具语义。
2. 在运行时调用 `tools/list` 获取当前工具及其 Schema。
3. 遵循工作流模式：搜索、创建、打标签、评论。

## 下一步

- [CLI](/zh/sylvode/cli/) -- `sylvode` 工作区命令与 `tools call`
- [API 概述](/zh/sylvode/api/) -- REST API
- [成员与权限](/zh/sylvode/workspace/#members) -- Bot Token
- [配置](/zh/sylvode/configuration/) -- `[mcp]` 段
