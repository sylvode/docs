---
title: 生产环境部署
description: 在生产环境中部署 Sylvode：使用带 HTTPS 的反向代理、在配置文件中设置真实密钥、备份 PostgreSQL，并附安全检查清单。
---

# 生产环境部署

本指南介绍如何在生产环境中运行随附的 compose 栈，包括 HTTPS、反向代理、真实密钥和备份。

## 架构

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

## 前置要求

- 一台装有 Docker 和 `docker compose` 插件（或 Podman）、Rust 工具链和 Python 3.11+ 的主机，详见[安装](../getting-started/installation#prerequisites)
- 一个指向该主机的域名

## 第一步：生成并检查配置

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

## 第二步：启动服务栈

```bash
bash scripts/start.sh
```

脚本会构建二进制、启动服务，并等待 API、MCP 服务器和前端在 `127.0.0.1` 上开始响应。

## 第三步：设置反向代理

在宿主机上使用 Caddy：

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy 会自动获取并续签 TLS 证书。如果使用 nginx，请把该主机名代理到 `127.0.0.1:3000`，并用你惯用的工具获取证书。

## 第四步：创建管理员

首个账号在尚无任何用户时通过 `POST /api/v1/auth/register` 创建，它会成为系统管理员。请在首次启动后、分享 URL 之前立即完成：

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

此后，注册需要管理员的令牌。

## 对外暴露 MCP 服务器

MCP 服务器发布在 `127.0.0.1:8090`。如果远程 AI 客户端需要访问，请把它放到反向代理之后，使用独立的主机名或路径。除 `/health` 外，每个请求都必须携带调用方自己的 `Authorization: Bearer opr_...` 令牌，而服务器本身不持有任何身份，因此未认证的调用方除 `/health` 外什么也访问不到。

通过代理使用 SSE 时，请对 `/sse` 关闭响应缓冲，例如使用 Caddy 的 `flush_interval -1`。

## 安全检查清单

### 认证

- [ ] `auth.jwt_secret` 是至少 16 个字符的随机值（建议 64 位十六进制）
- [ ] 令牌有效期（`access_ttl_seconds`、`refresh_ttl_seconds`）符合你的策略
- [ ] 部署后立即创建了首个管理员账号
- [ ] Bot Token 使用最小权限（`read`、`write`、`admin`）和正确的传输面

### 数据库

- [ ] 使用强 `POSTGRES_PASSWORD`，并与 `database.url` 中的密码一致
- [ ] PostgreSQL 未对外发布（compose 文件只在 compose 网络内 `expose` 它）
- [ ] 定期备份（见下文）

### 网络

- [ ] 通过反向代理启用 HTTPS
- [ ] 除非宿主机外部需要直接访问这些端口，否则保持 `SYLVODE_BIND_HOST` 为 `127.0.0.1`
- [ ] 防火墙只放行代理的端口
- [ ] `[outbound] allowed_hosts` 只列出你需要的内部 Webhook 接收器，且 `allow_private` 保持 `false`

### 应用

- [ ] 生产环境的 `[logging] filter` 中不含 `debug` 或 `trace` 指令
- [ ] 监控 `./uploads` 的磁盘占用，或使用 `[storage] backend = "s3"`
- [ ] 配置容器日志轮转

## 数据库备份

`scripts/backup-db.sh` 会把 `openpr` 数据库的 `pg_dump` 经 gzip 压缩后写入 `backups/openpr_backup_<timestamp>.sql.gz`，并保留最近 7 份备份：

```bash
bash scripts/backup-db.sh
```

通过 cron 运行，例如每天凌晨 2 点：

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` 用于恢复备份：它会删除并重建 `openpr` 数据库，因此恢复后请重启 `api`、`worker` 和 `mcp-server`。

## 监控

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

## 扩展考虑

- **Worker**：基于队列的流水线用 `SELECT ... FOR UPDATE SKIP LOCKED` 领取行，治理结算会获取数据库 advisory lock，因此多个 Worker 实例可以共享同一个数据库。
- **MCP 服务器**：不持有数据库连接，也没有自己的身份；每次调用都转发给 API。
- **PostgreSQL**：如需高可用，可使用 PostgreSQL 复制或托管数据库，并让 `database.url` 指向它。

## 更新

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` 会保留现有配置文件，重新构建二进制并重建容器。API 启动时会应用新的迁移。从以 OpenPR 命名的版本升级时，请先阅读[从 OpenPR 迁移](../getting-started/migrating-from-openpr)。

## 下一步

- [Docker 部署](./docker) -- Compose 栈详解
- [配置参考](../configuration/) -- 全部配置键
- [故障排除](../troubleshooting/) -- 常见问题
