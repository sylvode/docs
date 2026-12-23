---
title: 部署指南
---

# 部署指南

---

## Docker 部署 {#docker}

Sylvode 随附一个 `docker-compose.yml`，用于运行 PostgreSQL、API、Worker、MCP 服务器和前端。`scripts/start.sh` 会准备好所需的一切并启动它们。

### 快速开始

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

首次运行时，脚本会写入 `.env` 以及 `config/sylvode.compose.toml`、`config/sylvode.compose.mcp.toml` 两个配置文件并加以校验，在宿主机上构建 release 二进制，然后运行 `docker compose up -d --build`。详细过程参见[安装](/zh/sylvode/getting-started/installation#method-1-docker-compose-recommended)，这些文件的说明参见[配置参考](/zh/sylvode/configuration/#docker-compose-files)。

### 镜像如何构建

`api`、`worker` 和 `mcp-server` 镜像使用 `Dockerfile.prebuilt`，它把宿主机 `target/release` 中的某个二进制（`APP_BIN`）复制进运行时镜像（`RUNTIME_BASE`，取自 `SYLVODE_RUNTIME_BASE`）。运行时镜像自带的 glibc 版本必须不低于宿主机；在 Debian 宿主机上，`scripts/start.sh` 会选择匹配的 `debian:<codename>-slim` 并写入 `.env`。

`frontend` 镜像由 `frontend/Dockerfile` 构建：在构建容器内用 Bun 编译，再由 nginx 提供服务。设置 `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` 则改为直接提供已有的 `frontend/build`。

### 服务架构

```mermaid
graph LR
    subgraph Docker["Compose network openpr-network"]
        PG["postgres<br/>:5432"]
        API["api<br/>:8080"]
        WORKER["worker"]
        MCP["mcp-server<br/>:8090"]
        FE["frontend<br/>nginx :80"]
    end

    API --> PG
    WORKER --> PG
    MCP --> API
    FE -->|"/api"| API

    USER["Browser"] -->|"host :3000"| FE
    AIBOT["AI assistants"] -->|"host :8090"| MCP
    CLIENT["API clients"] -->|"host :8081"| API
```

方框内的端口是容器端口。主机端口发布在 `${SYLVODE_BIND_HOST:-127.0.0.1}` 上；PostgreSQL 不对外发布。

### 服务

#### postgres

```yaml
postgres:
  image: postgres:16
  environment:
    POSTGRES_DB: openpr
    POSTGRES_USER: openpr
    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD for PostgreSQL}
  expose:
    - "5432"
  volumes:
    - pgdata:/var/lib/postgresql/data
    - ./migrations:/docker-entrypoint-initdb.d
```

在空的 `pgdata` 卷上首次启动时，PostgreSQL 镜像会初始化数据库并运行 `migrations/` 中的文件。API 启动时也会应用所有缺失的迁移。

#### api

```yaml
api:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      RUNTIME_BASE: ${SYLVODE_RUNTIME_BASE:-debian:bookworm-slim}
      APP_BIN: api
  command: ["/app/api", "--config", "/app/config/sylvode.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_API_PORT:-8081}:8080"
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
  depends_on:
    postgres:
      condition: service_healthy
```

生成的 `config/sylvode.compose.toml` 设置了 `bind_addr = "0.0.0.0:8080"`，因为前端的 nginx 会代理到 `api:8080`。

#### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

Worker 读取与 API 相同的文件，不发布任何端口。

#### mcp-server

```yaml
mcp-server:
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
  depends_on:
    api:
      condition: service_healthy
```

它的配置文件只包含 `[logging]` 和 `[mcp]`，其中 `api_url = "http://api:8080"`。每个 HTTP 请求都必须携带调用方自己的 Bot Token；参见 [MCP 服务器](/zh/sylvode/mcp-server/#authentication)。

#### frontend

```yaml
frontend:
  build:
    context: ./frontend
    dockerfile: ${SYLVODE_FRONTEND_DOCKERFILE:-Dockerfile}
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_FRONTEND_PORT:-3000}:80"
  depends_on:
    api:
      condition: service_healthy
```

#### webhook（可选） {#webhook}

`webhook` 服务运行一个 Sylvode Webhook 接收器，只在启用 `connectors` profile 时启动：

```bash
docker compose --profile connectors up -d webhook
```

`docker-compose.yml` 中的服务定义：

```yaml
webhook:
  profiles:
    - connectors
  image: ${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}
  volumes:
    - ${SYLVODE_WEBHOOK_CONFIG:-./config/sylvode-webhook.example.toml}:/etc/sylvode-webhook/config.toml:ro
  command: ["/app/sylvode-webhook", "/etc/sylvode-webhook/config.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}:9090"
  restart: unless-stopped
```

`SYLVODE_WEBHOOK_IMAGE` 和 `SYLVODE_WEBHOOK_CONFIG` 用于覆盖镜像和配置文件；`scripts/start.sh` 也会把遗留的 `OPENPR_WEBHOOK_IMAGE` 和 `OPENPR_WEBHOOK_CONFIG` 映射到它们上，并输出弃用警告。

`ghcr.io/sylvode/sylvode-webhook` 这个镜像名从 0.3.3 之后的首个 Sylvode Webhook 版本起才存在。这些版本都会以旧镜像名再发布一次同一镜像，摘要相同，且镜像同时包含 `/app/sylvode-webhook` 和旧的可执行文件（参见安装）。在该版本发布之前，用默认值启动该 profile 会因无法拉取镜像而失败。要运行更早的版本，请把 `SYLVODE_WEBHOOK_IMAGE` 设为旧镜像的固定标签，并用旧的可执行文件覆盖服务的 `command`，因为 0.3.3 及更早的镜像不包含 `/app/sylvode-webhook`；两个旧名称都列在[从 OpenPR 迁移](/zh/sylvode/getting-started/installation#migrating-from-openpr)中。

启动服务前请先编辑配置文件。其中 `security.webhook_secrets` 的条目是占位符 `replace_with_webhook_secret`，必须替换为在 Sylvode 中创建的 webhook 订阅的 `secret`。Sylvode Webhook 遇到空密钥或其自身示例中的占位符会拒绝启动，但不认识这个占位符：不加修改就启动时，服务会接受用一个公开已知的值签名的请求。示例按容器的要求监听 `0.0.0.0:9090`，并设置 `security.allow_unsigned = false`；若在这个非回环地址上设置 `allow_unsigned = true`，除非同时设置 `security.allow_unsigned_non_loopback = true`，否则服务拒绝启动。被拒绝的配置以状态码 1 退出，`restart: unless-stopped` 会反复重启它，错误可通过 `docker compose logs webhook` 查看。关于 Webhook 启动校验与升级变更，请参阅 [Sylvode Releases](https://github.com/sylvode/sylvode/releases)。

#### 发布二进制布局与 `sylvode-runner` {#runner-and-binaries}

- **`collab-isolated-apply-worker`**：`api` 二进制在每次 Flow 协作写入和对象 diff 时都会拉起 `collab-isolated-apply-worker`。在发布归档（`sylvode-linux-amd64.tar.gz`、`sylvode-linux-arm64.tar.gz`）、容器镜像以及手动部署中，`collab-isolated-apply-worker` **必须与 `api` 位于同一目录**。在 Linux 上需要允许 `timer_create`、`timer_settime` 和 `timer_delete` 系统调用。
- **`sylvode-runner`**：可选的代理任务执行器，用于接收任务投递并为 Bot 运行编码代理 CLI 或受控代理。获取方式：
  - 容器镜像：`ghcr.io/sylvode/sylvode-runner:<version>`
  - 预构建归档：`sylvode-runner-<platform>.tar.gz`（Linux 与 macOS，amd64 与 arm64，见 [GitHub Releases](https://github.com/sylvode/sylvode/releases)）
  - 一键安装脚本：`scripts/install-runner.sh`（安装 `sylvode-runner` 及可选的 `mcp-server`，并注册 `systemd` 或 `launchd` 服务）

### 卷

| 卷 | 用途 |
|--------|---------|
| `pgdata` | PostgreSQL 数据 |
| `./uploads` | 上传的文件（生成的配置中为 `[storage] dir = "/app/uploads"`） |
| `./migrations` | 首次初始化数据库时使用的 SQL 迁移 |
| `./config/*.toml` | 配置文件，以只读方式挂载 |

容器以 uid 1000 运行；当 `./uploads` 或配置文件属于其他 uid 时，`scripts/start.sh` 会发出警告。

### 健康检查

| 服务 | 检查方式 | 间隔 |
|---------|-------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

### 常用操作

```bash
# View logs
docker compose logs -f api
docker compose logs -f mcp-server

# Restart a service
docker compose restart api

# Rebuild the binaries and restart
cargo build --workspace --release
docker compose up -d --build api

# Stop all services
docker compose down

# Stop and remove volumes (WARNING: deletes the database)
docker compose down -v

# Open psql in the database container
docker compose exec postgres psql -U openpr -d openpr

# Validate the configuration files without starting anything
bash scripts/start.sh --check-config
```

### Podman

`scripts/start.sh` 运行的是 `docker compose`；在 Podman 主机上，需要提供一个由 Podman 支撑的 `docker` 命令以及一个 compose provider。使用 podman-compose 时，`SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` 会先构建一次，再按依赖顺序启动各服务。前端的 nginx 在启动时从容器的 `/etc/resolv.conf` 获取 DNS 解析器，因此无需任何 Podman 专属的解析器设置。在 rootless Podman 下，按 `scripts/start.sh` 的提示用 `podman unshare chown -R 1000:1000 uploads` 修正 `./uploads` 的属主。

### 下一步

- [生产环境部署](#production) -- 反向代理、HTTPS 与安全
- [配置参考](/zh/sylvode/configuration/) -- 配置文件与 compose 变量
- [故障排除](/zh/sylvode/troubleshooting/) -- 常见问题

---

## 生产环境部署 {#production}

本指南介绍如何在生产环境中运行随附的 compose 栈，包括 HTTPS、反向代理、真实密钥和备份。

### 架构

```mermaid
graph LR
    INTERNET["Internet<br/>:443"] --> PROXY["Reverse proxy<br/>(Caddy or nginx), TLS"]
    PROXY --> FE["frontend<br/>127.0.0.1:3000"]
    FE -->|"/api"| API["api<br/>container :8080"]
    PROXY -.->|"optional"| MCP["mcp-server<br/>127.0.0.1:8090"]
    MCP --> API
    API --> PG["postgres"]
    WORKER["worker"] --> PG
```

前端的 nginx 提供 Web 界面，并把 `/api` 代理到 API，因此在端口 `3000` 前只需一个公网主机名即可同时提供两者。compose 栈默认把端口发布在 `127.0.0.1` 上，这样它们只能通过同一主机上的反向代理访问。

### 前置要求

- 一台装有 Docker 和 `docker compose` 插件（或 Podman）、Rust 工具链和 Python 3.11+ 的主机，详见[安装](/zh/sylvode/getting-started/installation#prerequisites)
- 一个指向该主机的域名

### 第一步：生成并检查配置

```bash
git clone https://github.com/sylvode/sylvode.git /opt/sylvode
cd /opt/sylvode
bash scripts/start.sh --check-config
```

该命令会用随机的引导值写入 `.env`、`config/sylvode.compose.toml` 和 `config/sylvode.compose.mcp.toml` 并加以校验，但不启动任何服务。上线之前：

- 检查 `config/sylvode.compose.toml`：`[auth] jwt_secret` 是一个随机的 64 位十六进制值；如需指定值可以替换（`openssl rand -hex 32`）。日后轮换它会使所有已签发的令牌失效。
- `.env` 中的 `POSTGRES_PASSWORD` 必须与 `database.url` 中的密码保持一致；两者不同时 `scripts/start.sh` 会拒绝继续。PostgreSQL 镜像只在初始化空卷时应用该密码。
- `config/sylvode.compose.mcp.toml` 中的 `bot_token` 和 `workspace_id` 是占位值，仅用于通过校验。工作区创建后，请把 `workspace_id` 替换为你的工作区 UUID；HTTP 传输以调用方自己的 Bot Token 处理每个请求，因此那里不会用到 `bot_token`。
- 为日志采集器设置 `[logging] format = "json"`（生成的默认值即如此）。

::: danger 密钥
生成的文件包含密钥，不会被提交。它们的权限为 `644`，以便容器读取；请改为限制部署目录的权限（例如 `chmod 750 /opt/sylvode`）。
:::

### 第二步：启动服务栈

```bash
bash scripts/start.sh
```

脚本会构建二进制、启动服务，并等待 API、MCP 服务器和前端在 `127.0.0.1` 上开始响应。

### 第三步：设置反向代理

在宿主机上使用 Caddy：

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy 会自动获取并续签 TLS 证书。如果使用 nginx，请把该主机名代理到 `127.0.0.1:3000`，并用你惯用的工具获取证书。

### 第四步：创建管理员

首个账号在尚无任何用户时通过 `POST /api/v1/auth/register` 创建，它会成为系统管理员。请在首次启动后、分享 URL 之前立即完成：

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

此后，注册需要管理员的令牌。

### 对外暴露 MCP 服务器

MCP 服务器发布在 `127.0.0.1:8090`。如果远程 AI 客户端需要访问，请把它放到反向代理之后，使用独立的主机名或路径。除 `/health` 外，每个请求都必须携带调用方自己的 `Authorization: Bearer opr_...` 令牌，而服务器本身不持有任何身份，因此未认证的调用方除 `/health` 外什么也访问不到。

通过代理使用 SSE 时，请对 `/sse` 关闭响应缓冲，例如使用 Caddy 的 `flush_interval -1`。

### 安全检查清单

#### 认证

- [ ] `auth.jwt_secret` 是至少 16 个字符的随机值（建议 64 位十六进制）
- [ ] 令牌有效期（`access_ttl_seconds`、`refresh_ttl_seconds`）符合你的策略
- [ ] 部署后立即创建了首个管理员账号
- [ ] Bot Token 使用最小权限（`read`、`write`、`admin`）和正确的传输面

#### 数据库

- [ ] 使用强 `POSTGRES_PASSWORD`，并与 `database.url` 中的密码一致
- [ ] PostgreSQL 未对外发布（compose 文件只在 compose 网络内 `expose` 它）
- [ ] 定期备份（见下文）

#### 网络

- [ ] 通过反向代理启用 HTTPS
- [ ] 除非宿主机外部需要直接访问这些端口，否则保持 `SYLVODE_BIND_HOST` 为 `127.0.0.1`
- [ ] 防火墙只放行代理的端口
- [ ] `[outbound] allowed_hosts` 只列出你需要的内部 Webhook 接收器，且 `allow_private` 保持 `false`

#### 应用

- [ ] 生产环境的 `[logging] filter` 中不含 `debug` 或 `trace` 指令
- [ ] 监控 `./uploads` 的磁盘占用，或使用 `[storage] backend = "s3"`
- [ ] 配置容器日志轮转

### 数据库备份

`scripts/backup-db.sh` 会把 `openpr` 数据库的 `pg_dump` 经 gzip 压缩后写入 `backups/openpr_backup_<timestamp>.sql.gz`，并保留最近 7 份备份：

```bash
bash scripts/backup-db.sh
```

通过 cron 运行，例如每天凌晨 2 点：

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` 用于恢复备份：它会删除并重建 `openpr` 数据库，因此恢复后请重启 `api`、`worker` 和 `mcp-server`。

### 监控

```bash
# API liveness and readiness (readiness pings the database)
curl -f http://127.0.0.1:8081/health
curl -f http://127.0.0.1:8081/ready

# MCP server
curl -f http://127.0.0.1:8090/health

# Logs
docker compose logs -f
docker compose logs -f api --tail=100
```

### 扩展考虑

- **Worker**：基于队列的流水线用 `SELECT ... FOR UPDATE SKIP LOCKED` 领取行，治理结算会获取数据库 advisory lock，因此多个 Worker 实例可以共享同一个数据库。
- **MCP 服务器**：不持有数据库连接，也没有自己的身份；每次调用都转发给 API。
- **PostgreSQL**：如需高可用，可使用 PostgreSQL 复制或托管数据库，并让 `database.url` 指向它。

### 更新

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` 会保留现有配置文件，重新构建二进制并重建容器。API 启动时会应用新的迁移。从以 OpenPR 命名的版本升级时，请先阅读[从 OpenPR 迁移](/zh/sylvode/getting-started/installation#migrating-from-openpr)。

### 下一步

- [Docker 部署](#docker) -- Compose 栈详解
- [配置参考](/zh/sylvode/configuration/) -- 全部配置键
- [故障排除](/zh/sylvode/troubleshooting/) -- 常见问题
