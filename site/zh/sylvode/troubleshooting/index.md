---
title: 故障排除
description: Sylvode 常见问题的解决方案，涵盖配置错误、数据库连接、认证、Bot Token、Docker 与 Podman、MCP 服务器和前端。
---
# 故障排除

本页涵盖运行 Sylvode 时的常见问题及其解决方案。

## 配置

### "configuration file not found"

```
Error: configuration file not found at /path/./config/sylvode.toml. Sylvode is configured by file only and reads no environment variables: ...
```

各二进制只读取自己的 TOML 文件；除非指定 `--config`，否则路径相对于工作目录解析。数据库 URL 之类的环境变量会被忽略。

**解决方案**：将 `config/sylvode.example.toml` 复制为 `config/sylvode.toml`，替换所有 `replace_with_*` 占位符，然后在包含 `config/` 的目录中启动二进制，或传入 `--config /absolute/path/to/sylvode.toml`。

### "both config/sylvode.toml and legacy config/openpr.toml exist"

新文件和旧版文件同时存在，Sylvode 不会悄悄地选择其中之一。

**解决方案**：删除或归档其中一个，或显式传入 `--config`。参见[从 OpenPR 迁移](/zh/sylvode/getting-started/installation#migrating-from-openpr)。

### 启动失败，报 "unknown field" 或列出一组不可用的值

未知的键会被拒绝，校验会在一条错误中报告所有缺失或无效的值。仍包含已移除的 `mcp.auth_token` 的文件会被拒绝，并附带说明。

**解决方案**：以 `config/sylvode.example.toml` 为参考，一次性修正所有报告的值。对于 compose 配置文件，`bash scripts/start.sh --check-config` 会报告问题而不启动任何服务。

## 数据库连接

### API 启动失败，报 "connection refused"

**解决方案**：在 compose 栈中，API 会等待 PostgreSQL 健康检查通过（`depends_on` 配合 `condition: service_healthy`）。在宿主机上运行时，`database.url` 必须指向 `localhost` 和发布的端口，而不是 compose 主机名 `postgres`；`scripts/dev-up.sh` 会把 compose 中的 PostgreSQL 发布到 `127.0.0.1:5432`。

### 所有查询都报认证错误

`database.url` 中的密码与 PostgreSQL 卷初始化时使用的密码不一致。PostgreSQL 镜像只在初始化空卷时才会应用 `POSTGRES_PASSWORD`。

**解决方案**：让 `config/sylvode.compose.toml` 中的 `database.url` 使用创建卷时的密码。当 `.env` 与 `database.url` 不一致时，`scripts/start.sh` 会拒绝启动。

### 迁移

API 启动时会应用缺失的迁移，并记录到其迁移台账中；迁移失败会使 API 停止。`[migrations] replay` 和 `continue_on_error` 用于故障恢复，恢复后应再次关闭。

## 认证

### 重启后 "Invalid token"

令牌使用 `auth.jwt_secret` 签名。如果该值发生变化，所有已有令牌都会失效。

**解决方案**：在配置文件中保持 `auth.jwt_secret` 固定不变；轮换后需要重新登录。

### 注册返回 "admin access required"

只有在系统中还没有任何用户时才开放注册。第一个账号创建之后，`POST /api/v1/auth/register` 需要系统管理员的令牌。

**解决方案**：以管理员身份创建其他账号（**Admin → Users**）。如果第一个账号是别人创建的，可以在数据库中提升你的账号：

```bash
docker compose exec postgres psql -U openpr -d openpr \
  -c "UPDATE users SET role = 'admin' WHERE email = 'your@email.com';"
```

### Bot Token 被拒绝，报 "bot credential is not valid for the presented transport"

Bot Token 绑定到一个传输面。在 Web 界面中创建的 token 使用 `rest`，通过 MCP 服务器或 CLI 出示时会被拒绝。

**解决方案**：创建带有正确 `transport_surface`（`mcp_stdio`、`mcp_http`、`mcp_sse` 或 `cli`）的 token；参见 [Bot Token](/zh/sylvode/workspace/#bot-tokens)。

## Docker / Podman

### `scripts/start.sh` 报告某个配置路径是目录

当 `docker compose` 挂载一个尚不存在的配置文件时，会创建一个同名目录。

**解决方案**：删除该目录（`rmdir config/sylvode.compose.toml`），然后重新运行 `scripts/start.sh`。

### 容器因 glibc 错误退出

二进制在宿主机上构建，然后复制到 `SYLVODE_RUNTIME_BASE` 中，该镜像自带的 glibc 版本必须不低于宿主机。

**解决方案**：在 `.env` 中把 `SYLVODE_RUNTIME_BASE` 设为匹配的镜像，例如 Debian 13 宿主机使用 `debian:trixie-slim`。在 Debian 宿主机上，`scripts/start.sh` 会自动完成这一设置。

### 上传失败，返回 500

容器以 uid 1000 运行，无法写入 `./uploads`。

**解决方案**：执行 `sudo chown -R 1000:1000 uploads`；在 rootless Podman 下执行 `podman unshare chown -R 1000:1000 uploads`。

### 前端显示 "502 Bad Gateway"

前端的 nginx 无法连接到 API。

**解决方案**：检查：
1. API 容器正在运行：`docker compose ps`
2. API 在其容器内能正常响应：`docker compose exec api curl -f http://localhost:8080/health`
3. API 在容器内监听 `0.0.0.0:8080`（`config/sylvode.compose.toml` 中的 `[server] bind_addr`），因为 nginx 代理到 `api:8080`

### 端口冲突

另一个服务已占用某个发布端口。

**解决方案**：在 `.env` 中修改宿主机端口，而不是编辑 `docker-compose.yml`：

```bash
SYLVODE_API_PORT=8082
SYLVODE_FRONTEND_PORT=3001
SYLVODE_MCP_PORT=8091
```

## MCP 服务器

### 所有请求都返回 401

`/mcp/rpc`、`/sse` 和 `/messages` 要求携带 `Authorization: Bearer <opr_ bot token>`；只有 `/health` 是开放的。

**解决方案**：在请求头中发送你自己的工作区 Bot Token；对于共享服务器，该 token 需以 `transport_surface` 为 `mcp_http` 或 `mcp_sse` 创建。

### 服务器在运行，但工具调用失败

MCP 服务器把每次调用转发到 `mcp.api_url` 指向的 API。

**解决方案**：检查服务器所读取文件中的 `[mcp]` 段：

- `api_url` 必须能从服务器运行的位置访问：compose 网络内使用 `http://api:8080`，宿主机上使用 `http://localhost:8081`
- `workspace_id` 必须是你的 Bot Token 所属工作区的 UUID
- 使用 stdio 时，`bot_token` 必须是为 `mcp_stdio` 创建的有效 `opr_` token

### stdio 传输不工作

**解决方案**：二进制和 `--config` 都使用绝对路径，因为工作目录由 MCP 客户端决定：

```json
{
  "mcpServers": {
    "sylvode": {
      "command": "/absolute/path/to/mcp-server",
      "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
    }
  }
}
```

服务器的日志输出到 stderr；stdout 只承载 JSON-RPC。

### SSE 连接断开

反向代理可能会缓冲 SSE 流或使其超时。

**解决方案**：为 SSE 端点关闭缓冲，例如：

```
# Caddy
reverse_proxy /sse localhost:8090 {
    flush_interval -1
}
```

## 前端

### 登录成功但页面为空

API 请求失败了。在浏览器控制台（F12）中查看失败的 `/api` 请求。

**解决方案**：通过前端自带的 nginx（或其他代理）提供前端，使 `/api` 在同源下到达 API，与 compose 栈的做法一致。

## 性能

### 搜索缓慢

搜索在 Issue 标题和描述、项目名称和 key 以及评论正文上使用不区分大小写的子串匹配（`ILIKE`）。

**解决方案**：用 `type` 和 `limit` 缩小搜索范围，或使用 `work_items.list` 及其筛选条件在单个项目内搜索。

## 获取帮助

如果你的问题未在此列出：

1. 查看 [GitHub Issues](https://github.com/sylvode/sylvode/issues) 了解已知问题。
2. 查看 API、worker 和 MCP 服务器的日志（`docker compose logs`）。
3. 提交新 Issue，附上错误输出、环境信息和复现步骤。
