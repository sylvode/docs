---
title: Docker 部署
description: 使用 Docker Compose 或 Podman 部署 Sylvode。介绍随附 docker-compose.yml 中的服务、配置文件、端口、卷、健康检查和常用操作。
---

# Docker 部署

Sylvode 随附一个 `docker-compose.yml`，用于运行 PostgreSQL、API、Worker、MCP 服务器和前端。`scripts/start.sh` 会准备好所需的一切并启动它们。

## 快速开始

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

首次运行时，脚本会写入 `.env` 以及 `config/sylvode.compose.toml`、`config/sylvode.compose.mcp.toml` 两个配置文件并加以校验，在宿主机上构建 release 二进制，然后运行 `docker compose up -d --build`。详细过程参见[安装](../getting-started/installation#method-1-docker-compose-recommended)，这些文件的说明参见[配置参考](../configuration/#docker-compose-files)。

## 镜像如何构建

`api`、`worker` 和 `mcp-server` 镜像使用 `Dockerfile.prebuilt`，它把宿主机 `target/release` 中的某个二进制（`APP_BIN`）复制进运行时镜像（`RUNTIME_BASE`，取自 `SYLVODE_RUNTIME_BASE`）。运行时镜像自带的 glibc 版本必须不低于宿主机；在 Debian 宿主机上，`scripts/start.sh` 会选择匹配的 `debian:<codename>-slim` 并写入 `.env`。

`frontend` 镜像由 `frontend/Dockerfile` 构建：在构建容器内用 Bun 编译，再由 nginx 提供服务。设置 `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` 则改为直接提供已有的 `frontend/build`。

## 服务架构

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

## 服务

### postgres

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

### api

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

### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

Worker 读取与 API 相同的文件，不发布任何端口。

### mcp-server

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

它的配置文件只包含 `[logging]` 和 `[mcp]`，其中 `api_url = "http://api:8080"`。每个 HTTP 请求都必须携带调用方自己的 Bot Token；参见 [MCP 服务器](../mcp-server/#authentication)。

### frontend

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

### webhook（可选） {#webhook}

`webhook` 服务运行一个 [Sylvode Webhook](/zh/sylvode-webhook/) 接收器，只在启用 `connectors` profile 时启动：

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

`ghcr.io/sylvode/sylvode-webhook` 这个镜像名从 0.3.3 之后的首个 Sylvode Webhook 版本起才存在。这些版本都会以旧镜像名再发布一次同一镜像，摘要相同，且镜像同时包含 `/app/sylvode-webhook` 和旧的可执行文件（参见[安装](/zh/sylvode-webhook/getting-started/installation)）。在该版本发布之前，用默认值启动该 profile 会因无法拉取镜像而失败。要运行更早的版本，请把 `SYLVODE_WEBHOOK_IMAGE` 设为旧镜像的固定标签，并用旧的可执行文件覆盖服务的 `command`，因为 0.3.3 及更早的镜像不包含 `/app/sylvode-webhook`；两个旧名称都列在[从 OpenPR 迁移](../getting-started/migrating-from-openpr)中。

启动服务前请先编辑配置文件。其中 `security.webhook_secrets` 的条目是占位符 `replace_with_webhook_secret`，必须替换为在 Sylvode 中创建的 webhook 订阅的 `secret`。Sylvode Webhook 遇到空密钥或其自身示例中的占位符会拒绝启动，但不认识这个占位符：不加修改就启动时，服务会接受用一个公开已知的值签名的请求。示例按容器的要求监听 `0.0.0.0:9090`，并设置 `security.allow_unsigned = false`；若在这个非回环地址上设置 `allow_unsigned = true`，除非同时设置 `security.allow_unsigned_non_loopback = true`，否则服务拒绝启动。被拒绝的配置以状态码 1 退出，`restart: unless-stopped` 会反复重启它，错误可通过 `docker compose logs webhook` 查看。所有启动拒绝情形见 webhook 的[升级检查](https://github.com/sylvode/sylvode#upgrade-checks)。

## 卷

| 卷 | 用途 |
|--------|---------|
| `pgdata` | PostgreSQL 数据 |
| `./uploads` | 上传的文件（生成的配置中为 `[storage] dir = "/app/uploads"`） |
| `./migrations` | 首次初始化数据库时使用的 SQL 迁移 |
| `./config/*.toml` | 配置文件，以只读方式挂载 |

容器以 uid 1000 运行；当 `./uploads` 或配置文件属于其他 uid 时，`scripts/start.sh` 会发出警告。

## 健康检查

| 服务 | 检查方式 | 间隔 |
|---------|-------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

## 常用操作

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

## Podman

`scripts/start.sh` 运行的是 `docker compose`；在 Podman 主机上，需要提供一个由 Podman 支撑的 `docker` 命令以及一个 compose provider。使用 podman-compose 时，`SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` 会先构建一次，再按依赖顺序启动各服务。前端的 nginx 在启动时从容器的 `/etc/resolv.conf` 获取 DNS 解析器，因此无需任何 Podman 专属的解析器设置。在 rootless Podman 下，按 `scripts/start.sh` 的提示用 `podman unshare chown -R 1000:1000 uploads` 修正 `./uploads` 的属主。

## 下一步

- [生产环境部署](./production) -- 反向代理、HTTPS 与安全
- [配置参考](../configuration/) -- 配置文件与 compose 变量
- [故障排除](../troubleshooting/) -- 常见问题
