---
title: 安装
description: 通过 Docker Compose（scripts/start.sh）、Podman 安装 Sylvode，或从源码构建 Rust 二进制与 SvelteKit 前端。
---
# 安装

Sylvode 可以通过 `scripts/start.sh` 以 Docker Compose 方式安装，也可以使用 Podman 或从源码安装。Compose 方式是获得完整实例的最快途径。

::: tip 推荐
`scripts/start.sh` 会生成配置、构建 release 二进制，并用 `docker compose` 启动所有服务（PostgreSQL、API、Worker、MCP 服务器、前端）。
:::

## 前置要求 {#prerequisites}

| 要求 | 用于 | 说明 |
|-------------|------------|-------|
| 带 `docker compose` 插件的 Docker，或 Podman | Compose 安装 | `scripts/start.sh` 调用 `docker compose` |
| Rust 工具链 | Compose 安装与源码构建 | `scripts/start.sh` 在宿主机上运行 `cargo build --workspace --release`，`Dockerfile.prebuilt` 再把这些二进制复制进镜像。`rust-toolchain.toml` 将 Rust 固定为 1.100.1 |
| 带 `tomllib` 的 Python 3（3.11+） | Compose 安装 | `scripts/start.sh` 用它校验生成的文件 |
| `curl` | Compose 安装 | 用于等待各服务开始响应 |
| Bun | 前端源码构建 | Compose 的前端镜像在容器内用 Bun 构建 |
| PostgreSQL 16 | 源码构建 | Compose 栈运行的是 `postgres:16` 镜像 |

## 方式一：Docker Compose（推荐） {#method-1-docker-compose-recommended}

克隆仓库并运行启动脚本：

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

脚本首次运行时会：

1. 从 `.env.example` 创建 `.env`，并生成随机的 `POSTGRES_PASSWORD`。该文件只由 `docker compose` 和 PostgreSQL 镜像读取。
2. 生成 `config/sylvode.compose.toml`（由 API 和 Worker 读取）与 `config/sylvode.compose.mcp.toml`（由 MCP 服务器读取），其中包含随机的本地引导密钥，且不会打印出来。
3. 校验这两个文件以及 `.env`。
4. 构建 release 二进制并运行 `docker compose up -d --build`。
5. 等待 API、MCP 服务器和前端开始响应，然后打印它们的 URL。

生成的文件包含真实密钥：投入生产前请替换这些引导值，且切勿提交到仓库。

Compose 文件定义了以下服务：

| 服务 | 发布端口 | 说明 |
|---------|----------------|-------------|
| `postgres` | 无（仅 compose 网络内） | PostgreSQL 16；数据库和角色均为 `openpr` |
| `api` | `8081`（容器端口 `8080`） | REST API |
| `worker` | 无 | 后台流水线 |
| `mcp-server` | `8090` | MCP 服务器，HTTP 传输 |
| `frontend` | `3000`（容器端口 `80`） | nginx 上的 Web 界面；将 `/api` 代理到 API |
| `webhook` | `9090`，仅在启用 `connectors` profile 时 | 可选的 Sylvode Webhook 接收器 |

除非 `SYLVODE_BIND_HOST` 另有设置，端口都发布在 `127.0.0.1` 上；compose 变量见[配置参考](/zh/sylvode/configuration/#docker-compose-variables)。

检查服务状态：

```bash
docker compose ps
```

脚本还可接受以下选项之一：

| 选项 | 作用 |
|--------|--------|
| `--check-config` | 生成缺失的文件，校验配置文件和 `.env`，然后退出，不启动任何服务 |
| `--pull` | 构建前先运行 `docker compose pull` |
| `--no-build` | 跳过 `cargo build`，使用 `target/release` 中已有的二进制（`api`、`collab-isolated-apply-worker`、`worker`、`mcp-server`） |

::: warning 首个账号
Web 界面没有注册页面。首个账号需在数据库中尚无用户时通过 `POST /api/v1/auth/register` 创建，它会成为系统管理员。请在 API 对他人可达之前完成这一步；参见[快速上手](#quickstart)。
:::

## 方式二：Podman

`scripts/start.sh` 运行的是 `docker compose`，因此在 Podman 主机上需要提供一个驱动 Podman 的 `docker` 命令（例如 `podman-docker` 兼容包），并配一个 compose provider。使用 podman-compose 时，设置 `SYLVODE_COMPOSE_STAGED=1` 会让脚本先构建一次，再按依赖顺序逐个启动服务：

```bash
SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh
```

::: tip 前端容器内的 DNS
前端的 nginx 在请求时才解析 `api` 服务。它的解析器在容器启动时根据容器自身的 `/etc/resolv.conf` 写入，因此无需修改镜像即可在 Docker 和 Podman 网络上工作。
:::

在 rootless Podman 下，如果容器内的 `./uploads` 不属于 uid 1000，`scripts/start.sh` 会发出警告，并打印可修复该问题的 `podman unshare chown` 命令。

## 方式三：源码构建

### 后端

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
cargo build --workspace --release
```

二进制文件位于 `target/release/`：

- `api` -- REST API 服务器
- `collab-isolated-apply-worker` -- Flow 协作写入辅助进程；**必须与 `api` 保持在同一目录下**
- `worker` -- 后台 Worker
- `mcp-server` -- MCP 服务器（含 `doctor`、`service` 以及遗留 CLI 子命令）
- `sylvode` -- 命令行工具
- `sylvode-runner` -- 可选的 AI 代理任务执行器（同时发布为 `ghcr.io/sylvode/sylvode-runner:<version>` 和 `sylvode-runner-<platform>.tar.gz`）
- `list-tools` -- 打印 MCP 工具注册表

预构建发布归档（`sylvode-linux-amd64.tar.gz`、`sylvode-linux-arm64.tar.gz`）将 `api`、`collab-isolated-apply-worker`、`worker`、`mcp-server` 和 `sylvode` 打包在一起，确保 `collab-isolated-apply-worker` 位于 `api` 同级目录。

### 数据库

`scripts/dev-up.sh` 只启动 compose 中的 PostgreSQL 服务，并将其发布在 `127.0.0.1:5432`。你也可以使用自己的 PostgreSQL 16，并创建名为 `openpr` 的数据库和角色。

`migrations/` 中的 SQL 文件会编译进 API 二进制，API 启动时会按顺序应用所有缺失的迁移，无需手动执行迁移步骤。

### 配置

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

至少要为 API 和 Worker 设置 `database.url` 与 `auth.jwt_secret`，并为 MCP 服务器设置 `[mcp]` 段。在宿主机上运行时通过发布端口访问 PostgreSQL，因此 `database.url` 必须写 `localhost`，而不是 compose 内的主机名 `postgres`。参见[配置参考](/zh/sylvode/configuration/)。

### 前端

```bash
cd frontend
bun install
bun run build
```

构建产物是位于 `frontend/build/` 的静态单页应用。请用一个同时把 `/api` 代理到 API 的 Web 服务器来提供它，随附的 `frontend/nginx.conf` 就是这样做的。

### 启动服务

```bash
# Terminal 1: API server (listens on server.bind_addr, default 0.0.0.0:8081)
./target/release/api --config config/sylvode.toml

# Terminal 2: worker
./target/release/worker --config config/sylvode.toml

# Terminal 3: MCP server over HTTP (default bind address 127.0.0.1:8090)
./target/release/mcp-server serve --config config/sylvode.toml --transport http
```

`--config` 是可选的：每个二进制都会在其工作目录下查找 `config/sylvode.toml`。

## 验证安装

```bash
# API health check
curl http://localhost:8081/health

# MCP server health check (the only MCP path that needs no bot token)
curl http://localhost:8090/health

# Frontend
curl -s http://localhost:3000 | head -5
```

然后在浏览器中打开 `http://localhost:3000`。

## 卸载

### Docker Compose

```bash
cd sylvode
bash scripts/stop.sh     # docker compose down
bash scripts/clean.sh    # docker compose down -v: also deletes the database volume, asks for confirmation
```

### 源码构建

```bash
# Stop the running processes, then remove the build output
cargo clean
```

## 下一步

- [快速上手](#quickstart) -- 创建首个管理员、工作区和项目
- [Docker 部署](/zh/sylvode/deployment/#docker) -- Compose 栈详解
- [生产环境部署](/zh/sylvode/deployment/#production) -- 反向代理、密钥与备份

---

## 快速上手 {#quickstart}

本指南将带你启动 Sylvode，并创建第一个工作区、项目和 Issue。这里假设你已经用 Docker Compose 完成了[安装](/zh/sylvode/getting-started/installation)，即 API 发布在 `http://localhost:8081`，Web 界面发布在 `http://localhost:3000`。

### 第一步：启动 Sylvode

在仓库目录下运行：

```bash
bash scripts/start.sh
```

脚本会等待 API、MCP 服务器和前端开始响应，然后打印各服务的 URL 以及 `docker compose ps` 的输出。之后你随时可以再次检查服务状态：

```bash
docker compose ps
```

### 第二步：创建首个管理员

Web 界面有登录页，但没有注册页。在数据库中还没有任何用户时，`POST /api/v1/auth/register` 无需认证即可创建首个账号，并赋予它系统 `admin` 角色：

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "name": "Admin",
    "password": "a-long-password"
  }'
```

`email`、`name` 和 `password` 均为必填，密码至少 8 个字符。

::: warning 只有首个账号是开放注册的
一旦存在任意一个用户，同一端点就要求提供系统管理员的 Bearer Token，并且只会创建普通的 `user` 账号。请在 API 对其他人可达之前创建首个账号。之后的账号由管理员在 Web 界面的 **Admin → Users** 中创建。
:::

如果想要一个预置数据的演示实例，可以运行 `scripts/bootstrap-restaurant-demo.sh`：它会创建一个演示账号、一个工作区、一个带示例记录的 `restaurant_ordering_default` 项目，以及一个工作区 Bot Token。除非设置了 `OPENPR_DEMO_ALLOW_REMOTE=1`，它会拒绝非本地的 API URL。

### 第三步：登录并创建工作区

打开 `http://localhost:3000`，用第二步的账号登录，然后创建工作区：

1. 打开 **Workspace**，选择创建工作区。
2. 输入名称。标识（slug）会根据名称自动生成，也可以修改。
3. 确认。

工作区是项目、成员、标签和 Bot Token 的顶级容器。创建它的用户会成为它的 **owner**。

### 第四步：创建项目

在工作区内创建项目：

1. 输入名称和项目键（例如 `API`）。项目键只能包含大写字母和数字。
2. 选择项目类型。
3. 确认。

Issue 标识符由项目键加上项目内的序号组成，例如 `API-1`、`API-2`。

### 第五步：创建 Issue

打开项目，创建一个 Issue，填写标题，并可选填描述、状态、优先级、负责人和截止日期。Issue 也可以通过 REST API 创建：

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "title": "Set up CI pipeline",
    "state": "todo",
    "priority": "high"
  }'
```

`access_token` 由 `POST /api/v1/auth/login` 返回（参见[认证](/zh/sylvode/api/#authentication)）。省略 `state` 时使用项目的默认状态；省略 `priority` 时为 `medium`。

### 第六步：使用看板

打开项目的 **Board** 视图。Issue 按工作流状态分列排列，每个状态一列。使用内置工作流时，各列为：

| 列 | 状态 |
|--------|-------|
| Backlog | `backlog` |
| Todo | `todo` |
| In Progress | `in_progress` |
| Done | `done` |

项目也可以改用自定义工作流；参见[工作流状态](/zh/sylvode/issues/#workflow)。

### 第七步：添加团队成员

成员是已有的用户账号。打开 **Workspace → Members**，搜索用户，选择角色并添加。

| 角色 | 如何分配 |
|------|--------------|
| `owner` | 工作区的创建者。owner 的角色不能更改。 |
| `admin` | 在添加或编辑成员时选择。admin 可管理成员和工作区设置。 |
| `member` | 在添加或编辑成员时选择。 |

具体规则参见[成员与权限](/zh/sylvode/workspace/#members)。

### 第八步：连接 AI 助手（可选）

1. 为 MCP stdio 传输创建一个 Bot Token。Bot Token 会绑定到使用它的传输方式，而在 Web 界面创建的 Token 用于直接调用 REST，因此请以工作区 owner 或 admin 身份通过 API 创建这个 Token：

   ```bash
   curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <access_token>" \
     -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
   ```

   响应中会包含一次原始 `token`，请复制保存。
2. 把 Token 和工作区 ID 写入 Sylvode 配置文件的 `[mcp]` 段：

   ```toml
   [mcp]
   api_url = "http://localhost:8081"
   bot_token = "opr_your_token_here"
   workspace_id = "your-workspace-uuid"
   ```

3. 让你的 MCP 客户端以该文件启动 `mcp-server` 二进制。以 Claude Desktop 为例：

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

`mcp-server` 二进制不读取任何环境变量，因此没有 `env` 块；由于工作目录由客户端决定，请使用绝对路径。之后 AI 助手就能列出项目、创建 Issue、管理 Sprint 并调用其他 MCP 工具。HTTP 和 SSE 传输参见 [MCP 服务器](/zh/sylvode/mcp-server/)。

### 下一步

- [工作区管理](/zh/sylvode/workspace/) -- 工作区、项目和成员
- [Issue 与工作流](/zh/sylvode/issues/) -- Issue 字段与状态
- [Sprint 计划](/zh/sylvode/issues/#sprints) -- Sprint
- [治理中心](/zh/sylvode/governance/) -- 提案、投票和信任分
- [API 参考](/zh/sylvode/api/) -- REST API
- [MCP 服务器](/zh/sylvode/mcp-server/) -- MCP 传输方式与工具
- [CLI](/zh/sylvode/cli/) -- `sylvode` 命令行工具

---

## 从 OpenPR 迁移 {#migrating-from-openpr}

Sylvode 原名 **OpenPR**。产品本身、命令行工具、配置文件、compose 变量、MCP 资源 URI、发布归档、协议请求头以及配套的 Webhook 服务现在都使用 Sylvode 名称。你的数据不需要迁移：REST API、MCP 工具名、数据库对象和插件 ABI 保留原有标识，也不需要重命名数据库或数据目录。

### 兼容窗口

- 下文列出的所有旧名称在**整个 1.x 系列中继续可用**，与对应的新名称走同一条代码路径。
- 自 **v1.0** 起，使用旧名称会产生**弃用警告**，警告中写明旧名称、替代名称和最早移除版本。
- 旧名称的移除**不早于 v2.0**，并且必须另有一份获得通过的移除决策。v1.0 不移除任何名称。

警告出现的位置：

| 使用的旧名称 | 位置 | 警告文本 |
|---|---|---|
| 除 `serve` 以外的任意 `mcp-server <command>` | stderr，每个进程一次 | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | 无 | 服务器的可执行名是稳定的服务标签，在任何传输方式下都不告警。 |
| 默认发现到 `config/openpr.toml` | `api`、`worker`、`mcp-server` 和 `sylvode` 中每个进程一行 `warn` 日志 | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `scripts/start.sh` 选用了 `config/openpr.compose.toml` 或 `config/openpr.compose.mcp.toml` | stderr，每次运行每个文件一次 | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| `scripts/start.sh` 读到 `OPENPR_*` 或 `MCP_SERVER_PORT` compose 变量 | stderr，每次运行每个变量一次 | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| `openpr://` MCP 资源 URI | `resources/read` 的结果 | 在 `_meta.canonical_uri` 旁附带 `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}`，所有传输方式均如此 |

示例文本只展示了某一个命令、文件或变量；实际输出的那一行会写出你所用的那个。CLI 警告中只出现子命令名，从不出现参数值。显式传入 `--config config/openpr.toml` 不告警。读取 `sylvode://` 时不带 `_meta.deprecation`，资源正文不变，list 端点只返回 `sylvode://` URI。

警告从不改变标准输出或退出码，警告打印失败也不会导致命令失败。

### 改名项

#### 产品入口

| 旧名称 | 新名称 |
|---|---|
| 作为 CLI 使用的 `mcp-server`（`projects`、`work-items`、`comments`、`labels`、`sprints`、`search`、`files`、`operation-logs`、`tools`） | 提供相同命令的 `sylvode`；两个名称下的标准输出和退出码完全一致 |
| `config/openpr.toml`、`config/openpr.compose.toml`、`config/openpr.compose.mcp.toml`（默认发现） | `config/sylvode.toml`、`config/sylvode.compose.toml`、`config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`、`OPENPR_API_PORT`、`OPENPR_FRONTEND_PORT`、`MCP_SERVER_PORT`、`OPENPR_RUNTIME_BASE`、`OPENPR_FRONTEND_DOCKERFILE`、`OPENPR_WEBHOOK_PORT`、`OPENPR_WEBHOOK_IMAGE`、`OPENPR_WEBHOOK_CONFIG`（compose 变量） | `SYLVODE_BIND_HOST`、`SYLVODE_API_PORT`、`SYLVODE_FRONTEND_PORT`、`SYLVODE_MCP_PORT`、`SYLVODE_RUNTIME_BASE`、`SYLVODE_FRONTEND_DOCKERFILE`、`SYLVODE_WEBHOOK_PORT`、`SYLVODE_WEBHOOK_IMAGE`、`SYLVODE_WEBHOOK_CONFIG` |
| `openpr://` MCP 资源 URI | `sylvode://` |
| `openpr-<target>` 发布归档 | `sylvode-<target>`（`openpr-<target>` 归档包含相同的二进制） |
| 仓库 `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`；GitHub 会为克隆、拉取和网页链接重定向旧 URL，因此现有克隆可以继续使用。运行 `git remote set-url origin https://github.com/sylvode/sylvode.git` 将克隆指向新 URL |

上述 compose 变量只由 `docker compose` 和 `scripts/start.sh` 读取：`api`、`worker` 和 `mcp-server` 完全不读取环境变量，所有设置都来自 TOML 配置文件。旧版本从环境变量读取的应用设置，例如数据库 URL、JWT 密钥以及 MCP 服务器的 API URL、Bot Token 和工作区，现在都是该文件中的键；参见[配置参考](/zh/sylvode/configuration/)。

Flow 命令（`features`、`objects`、`collections`、`records`、`collab`、`deliveries`）只存在于 `sylvode` 下，`serve` 只存在于 `mcp-server` 下。

#### Webhook 服务

| 旧名称 | 新名称 |
|---|---|
| 显示名称 OpenPR Webhook | Sylvode Webhook |
| 可执行文件 `openpr-webhook` | `sylvode-webhook` |
| 镜像 `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook`（摘要相同） |
| 归档 `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| 入站签名请求头 `X-OpenPR-Signature` | `X-Sylvode-Signature`（或 `X-Webhook-Signature`） |
| 环境变量 `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| `RUST_LOG` target `openpr_webhook` | `sylvode_webhook` |
| 服务 `openpr-webhook.service` / launch agent `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

每个旧的 Webhook 名称在被使用时，每个进程会向 stderr 写一行弃用提示。详情参见 Sylvode Webhook。

#### 协议请求头

| 位置 | 新标识 | 兼容方式 |
|---|---|---|
| MCP 到 API 的归因请求头 | `X-Sylvode-MCP-Tool`、`X-Sylvode-MCP-Surface` | 整个 1.x 期间 `mcp-server` 还会同时发送值相同的 `X-OpenPR-MCP-Tool` 和 `X-OpenPR-MCP-Surface`，因此新版 `mcp-server` 对接旧版 API 时也能正确归因；API 单独接受任意一套。 |
| 附件包下载响应头 | `X-Sylvode-Attachment-Count`、`X-Sylvode-Attachment-File-Count` | API 还会同时返回值相同的 `X-OpenPR-Attachment-Count` 和 `X-OpenPR-Attachment-File-Count`。 |
| 出站 Webhook 的 `User-Agent` | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | 旧标记保留在注释部分。见下文的[行为变化](#user-agent)。 |

### 保持不变的名称

以下是稳定标识，不改名，也没有移除计划：

- REST API 前缀 `/api/v1` 及其 schema 标识
- MCP 工具名及其输入输出 schema
- 数据库、角色、表、列名称以及迁移历史，例如名为 `openpr` 的数据库和角色
- 插件 ABI：`openpr_alloc`、`openpr_invoke`、`openpr_plugin_abi_version` 和 `openpr-plugin-v1.wit`
- Bot Token 前缀 `opr_`
- compose 服务标签 `api`、`worker`、`mcp-server` 和 `frontend`，以及 compose 网络名 `openpr-network`
- 服务可执行文件 `mcp-server serve`
- 开发与 CI 变量 `OPENPR_TEST_DATABASE_URL`
- Webhook 仓库 `https://github.com/sylvode/sylvode`

### 冲突规则

当新旧输入不一致时，Sylvode 拒绝猜测：

- **两个配置文件同时存在。** 如果 `config/sylvode.toml` 和 `config/openpr.toml` 都存在，启动失败。在两者并存期间，用 `--config <path>` 显式选择其中一个。
- **compose 变量冲突。** 如果某个 `SYLVODE_*` 变量和对应的旧变量都已设置且值不同，`scripts/start.sh` 报错退出。值相同则接受。
- **归因请求头冲突。** 如果同一字段的规范请求头和旧请求头，或其中任一请求头的重复出现携带了不同的值，API 会以信封码 `401` 拒绝请求，而不是任选其一。
- **Webhook 签名请求头冲突。** 当签名请求头携带不同的签名时，即使其中一个有效，Sylvode Webhook 也会以 `401` 拒绝请求。
- **安全模式变量冲突。** 当 `SYLVODE_WEBHOOK_SAFE_MODE` 与 `OPENPR_WEBHOOK_SAFE_MODE` 不一致时，Sylvode Webhook 拒绝启动。

### 行为变化：Webhook User-Agent {#user-agent}

`User-Agent` 请求头只能有一个值，无法以新旧两个名称同时发送。出站 Webhook 现在发送：

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

每条投递记录中保存的 `request_headers` 也携带相同的值。

- 在请求头中**任意位置**查找 `OpenPR-Webhook/1.0` 的接收方继续可用。
- 将请求头与 `OpenPR-Webhook/1.0` **精确比较**，或检查其是否**以** `OpenPR-Webhook/` **开头**的接收方将不再匹配。请在升级发送方之前，把这些接收方改为接受 `Sylvode-Webhook/`。

### 升级顺序

1. 备份数据库和现有配置。
2. 安装新的二进制。现有的 `mcp-server` 调用和旧配置文件继续可用，只是现在会打印上文所述的弃用警告。
3. 在脚本中把 `mcp-server <command>` 替换为 `sylvode <command>`。输出和退出码完全一致。
4. 把旧配置复制为 Sylvode 文件名（例如从 `config/openpr.toml` 复制为 `config/sylvode.toml`），对比两者，然后在依赖默认发现之前删除或归档旧文件。
5. 把 compose 变量迁移到对应的 `SYLVODE_*` 名称，不要定义互相冲突的值。不需要重命名数据目录或数据库。
6. 更新那些精确匹配或按前缀匹配 `User-Agent` 的 Webhook 接收方。
7. 通过 `sylvode://` URI 读取 MCP 资源。

回滚到上一个版本是安全的：它保留所有旧名称，并会忽略新的请求头、警告和 `_meta.deprecation`。
