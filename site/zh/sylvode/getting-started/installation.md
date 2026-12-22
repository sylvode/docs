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
| Rust 工具链 | Compose 安装与源码构建 | `scripts/start.sh` 在宿主机上运行 `cargo build --workspace --release`，`Dockerfile.prebuilt` 再把这些二进制复制进镜像。`rust-toolchain.toml` 将 Rust 固定为 1.97.1 |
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
| `webhook` | `9090`，仅在启用 `connectors` profile 时 | 可选的 [Sylvode Webhook](/zh/sylvode-webhook/) 接收器 |

除非 `SYLVODE_BIND_HOST` 另有设置，端口都发布在 `127.0.0.1` 上；compose 变量见[配置参考](../configuration/#docker-compose-variables)。

检查服务状态：

```bash
docker compose ps
```

脚本还可接受以下选项之一：

| 选项 | 作用 |
|--------|--------|
| `--check-config` | 生成缺失的文件，校验配置文件和 `.env`，然后退出，不启动任何服务 |
| `--pull` | 构建前先运行 `docker compose pull` |
| `--no-build` | 跳过 `cargo build`，使用 `target/release` 中已有的二进制（`api`、`worker`、`mcp-server`） |

::: warning 首个账号
Web 界面没有注册页面。首个账号需在数据库中尚无用户时通过 `POST /api/v1/auth/register` 创建，它会成为系统管理员。请在 API 对他人可达之前完成这一步；参见[快速上手](./quickstart)。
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
- `worker` -- 后台 Worker
- `mcp-server` -- MCP 服务器（同时也是旧版 CLI 名称）
- `sylvode` -- 命令行工具
- `list-tools` -- 打印 MCP 工具注册表

### 数据库

`scripts/dev-up.sh` 只启动 compose 中的 PostgreSQL 服务，并将其发布在 `127.0.0.1:5432`。你也可以使用自己的 PostgreSQL 16，并创建名为 `openpr` 的数据库和角色。

`migrations/` 中的 SQL 文件会编译进 API 二进制，API 启动时会按顺序应用所有缺失的迁移，无需手动执行迁移步骤。

### 配置

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

至少要为 API 和 Worker 设置 `database.url` 与 `auth.jwt_secret`，并为 MCP 服务器设置 `[mcp]` 段。在宿主机上运行时通过发布端口访问 PostgreSQL，因此 `database.url` 必须写 `localhost`，而不是 compose 内的主机名 `postgres`。参见[配置参考](../configuration/)。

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

- [快速上手](./quickstart) -- 创建首个管理员、工作区和项目
- [Docker 部署](../deployment/docker) -- Compose 栈详解
- [生产环境部署](../deployment/production) -- 反向代理、密钥与备份
