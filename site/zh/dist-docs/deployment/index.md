---
title: 部署与配置
---

# 部署与配置

---

## Docker 部署 {#docker}

Dist 以单个 Docker 镜像发布，包含内嵌前端的 Go 二进制文件。无需额外容器 -- 只需挂载卷实现数据持久化。

### 快速启动

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### Docker Compose

创建 `docker-compose.yml`：

```yaml
version: "3.8"

services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "127.0.0.1:8000:8000"
    environment:
      DIST_ADMIN_TOKEN: ${DIST_ADMIN_TOKEN}
      DIST_UPLOAD_TOKEN: ${DIST_UPLOAD_TOKEN}
      DIST_PRIMARY_DOMAIN: ${DIST_PRIMARY_DOMAIN:-http://localhost:8000}
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:8000/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s

volumes:
  dist-data:
  dist-uploads:
```

在 compose 文件旁创建 `.env` 文件：

```bash
DIST_ADMIN_TOKEN=your-secure-admin-token
DIST_UPLOAD_TOKEN=your-secure-upload-token
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

启动服务：

```bash
docker compose up -d
```

### 卷挂载

| 挂载点 | 用途 | 需要备份 |
|--------|------|----------|
| `/data` | SQLite 数据库 | 是 |
| `/app/uploads` | 上传的二进制文件 | 是（使用 S3 时除外） |
| `/app/config.json` | 配置文件（可选） | 是 |

::: warning 数据持久化
不挂载卷时，容器重建后所有数据都会丢失。生产环境务必挂载 `/data` 和 `/app/uploads`。
:::

### 使用配置文件

挂载配置文件实现完全控制：

```yaml
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
      - ./config.json:/app/config.json:ro
```

### 健康检查

Dist 在 `/healthz` 暴露健康检查端点：

```bash
curl http://localhost:8000/healthz
# {"ok": true}
```

上面的 Docker Compose 示例已包含健康检查配置。对于 Kubernetes 或 Nomad 等编排器，使用此端点作为存活和就绪探针。

### 多架构

Dist 的 Docker 镜像同时支持 `linux/amd64` 和 `linux/arm64`。Docker 自动拉取与宿主机匹配的架构。

自行构建多架构镜像：

```bash
./scripts/docker-build.sh
```

使用 Docker Buildx 为两种架构创建镜像。

### 资源需求

Dist 非常轻量：

| 资源 | 最低 | 推荐 |
|------|------|------|
| CPU | 1 核 | 2 核 |
| 内存 | 64 MB | 256 MB |
| 磁盘 | 100 MB（应用） | 取决于上传文件 |

SQLite 数据库和 Go 二进制文件开销极小。资源使用主要随上传存储和并发连接数增长。

### 日志

查看容器日志：

```bash
docker logs -f dist
```

Dist 输出到 stdout，使用结构化格式，兼容日志聚合工具。

### 更新

```bash
docker compose pull
docker compose up -d
```

::: tip 零停机更新
Dist 启动极快（< 1 秒）。要实现接近零停机的更新，使用反向代理健康检查，在新容器通过健康检查后自动路由流量到新容器。
:::

### 下一步

- [生产环境部署](#production) -- 反向代理、TLS 和安全配置
- [配置参考](#configuration) -- 所有配置选项
- [故障排除](/zh/dist/troubleshooting/) -- 常见 Docker 问题

---

## 生产环境部署 {#production}

本指南涵盖在生产环境运行 Dist 所需的一切：反向代理与 TLS、安全 Token 配置、备份策略和监控。

### 架构

```mermaid
graph LR
    USER["用户 / CI 流水线"]
    PROXY["反向代理<br/>Nginx / Caddy<br/>TLS 终结"]
    DIST["Dist 服务器<br/>:8000"]
    DB["SQLite<br/>/data/dist.db"]
    STORAGE["文件存储<br/>本地或 S3/R2"]

    USER -->|HTTPS :443| PROXY
    PROXY -->|HTTP :8000| DIST
    DIST --> DB
    DIST --> STORAGE
```

### 反向代理设置

#### Caddy（推荐）

Caddy 自动从 Let's Encrypt 获取和续期 TLS 证书：

```
dist.example.com {
    reverse_proxy localhost:8000
}
```

就这么简单。Caddy 自动处理 HTTPS、HTTP/2 和证书管理。

#### Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name dist.example.com;

    ssl_certificate /etc/letsencrypt/live/dist.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/dist.example.com/privkey.pem;

    client_max_body_size 2G;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # 大文件上传
        proxy_request_buffering off;
        proxy_read_timeout 600s;
    }
}

server {
    listen 80;
    server_name dist.example.com;
    return 301 https://$host$request_uri;
}
```

::: warning client_max_body_size
将 `client_max_body_size` 设置得足够大以容纳最大的构建文件。IPA 和 APK 文件可能有数百 MB。上面的示例允许最大 2 GB。
:::

#### 获取 TLS 证书

使用 Certbot 配合 Nginx：

```bash
sudo certbot --nginx -d dist.example.com
```

使用 Certbot standalone 模式：

```bash
sudo certbot certonly --standalone -d dist.example.com
```

### 安全检查清单

#### 1. 更改默认 Token

生成安全的随机 Token：

```bash
# 生成 32 字符的随机 Token
openssl rand -hex 16
```

通过环境变量或配置设置：

```bash
DIST_ADMIN_TOKEN=$(openssl rand -hex 16)
DIST_UPLOAD_TOKEN=$(openssl rand -hex 16)
```

#### 2. 绑定到 localhost

只通过反向代理暴露 Dist：

```yaml
ports:
  - "127.0.0.1:8000:8000"  # 不要用 0.0.0.0:8000
```

#### 3. 设置主域名

为 iOS manifest 和回调配置正确的公开域名：

```bash
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

::: danger iOS Manifest
如果 `primary_domain` 设置错误，iOS OTA 安装将失败。Manifest plist 包含 iOS 用来获取 IPA 文件的下载 URL。这些 URL 必须从用户设备可访问。
:::

#### 4. 分离上传 Token

为不同的 CI/CD 流水线或团队成员颁发不同的上传 Token：

```json
{
  "auth": {
    "upload_tokens": [
      "token-for-ios-pipeline",
      "token-for-android-pipeline",
      "token-for-desktop-pipeline"
    ],
    "admin_tokens": [
      "admin-token-for-ops-team"
    ]
  }
}
```

这样可以单独撤销 Token 而不影响其他流水线。

### 备份策略

#### 需要备份的内容

| 组件 | 路径 | 大小 | 频率 |
|------|------|------|------|
| SQLite 数据库 | `/data/dist.db` | 小（通常 < 100 MB） | 每日 |
| 上传文件 | `/app/uploads/` | 可能很大 | 每次上传后（或使用 S3） |
| 配置文件 | `config.json` | 很小 | 变更时 |

#### SQLite 备份

```bash
# 复制数据库文件（Dist 运行时安全 -- SQLite 使用 WAL 模式）
cp /data/dist.db /backups/dist-$(date +%Y%m%d).db
```

#### 自动备份脚本

```bash
#!/bin/bash
BACKUP_DIR="/backups/dist"
DATE=$(date +%Y%m%d-%H%M)

mkdir -p "$BACKUP_DIR"

# 数据库
cp /path/to/data/dist.db "$BACKUP_DIR/dist-$DATE.db"

# 上传文件（使用本地存储时）
tar czf "$BACKUP_DIR/uploads-$DATE.tar.gz" /path/to/uploads/

# 清理旧备份（保留 30 天）
find "$BACKUP_DIR" -name "*.db" -mtime +30 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete
```

::: tip S3 存储
使用 S3 兼容存储（R2、AWS S3、MinIO）时，上传文件已在冗余存储后端上。只需备份 SQLite 数据库。
:::

### 监控

#### 健康检查

监控 `/healthz` 端点：

```bash
curl -sf http://localhost:8000/healthz || echo "Dist 已停止"
```

#### 使用在线监控服务

将 uptime 监控服务（UptimeRobot、Hetrix 等）指向：

```
https://dist.example.com/healthz
```

预期响应：HTTP 200，内容 `{"ok": true}`。

#### 日志监控

Dist 输出到 stdout。使用容器运行时的日志驱动将日志转发到聚合系统：

```yaml
services:
  dist:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### 完整生产 Docker Compose

```yaml
version: "3.8"

services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "127.0.0.1:8000:8000"
    environment:
      DIST_ADMIN_TOKEN: ${DIST_ADMIN_TOKEN}
      DIST_UPLOAD_TOKEN: ${DIST_UPLOAD_TOKEN}
      DIST_PRIMARY_DOMAIN: https://dist.example.com
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:8000/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
    deploy:
      resources:
        limits:
          memory: 512M

volumes:
  dist-data:
  dist-uploads:
```

### 下一步

- [Docker 部署](#docker) -- Docker 基础和配置
- [配置参考](#configuration) -- 所有设置
- [故障排除](/zh/dist/troubleshooting/) -- 常见生产环境问题

---

## 配置参考 {#configuration}

Dist 可通过 `config.json` 文件、环境变量或管理后台（用于存储和 Apple API 等运行时设置）进行配置。

### 配置优先级

1. **环境变量** -- 最高优先级，覆盖一切
2. **config.json 文件** -- 启动时加载
3. **默认值** -- 未指定时使用

### 配置文件

在工作目录创建 `config.json`（或在 Docker 中挂载）：

```json
{
  "server": {
    "port": "8000",
    "primary_domain": "https://dist.example.com",
    "secondary_domains": [
      "https://cdn1.example.com",
      "https://cdn2.example.com"
    ],
    "organization": "你的公司名称",
    "bundle_id_prefix": "com.yourcompany.dist",
    "data_dir": "data",
    "db_path": "data/dist.db",
    "dev_proxy_front": "",
    "dev_proxy_admin": ""
  },
  "auth": {
    "upload_tokens": ["your-upload-token"],
    "admin_tokens": ["your-admin-token"]
  }
}
```

### 服务器设置

| 键 | 类型 | 默认值 | 说明 |
|----|------|--------|------|
| `server.port` | string | `"8000"` | HTTP 监听端口 |
| `server.primary_domain` | string | `"http://localhost:8000"` | 用于 manifest、回调和下载链接的公开 URL |
| `server.secondary_domains` | string[] | `[]` | 附加域名（CDN、备用访问） |
| `server.organization` | string | `"Dist Distribution"` | iOS 移动配置描述文件中显示的组织名称 |
| `server.bundle_id_prefix` | string | `""` | 生成描述文件的 Bundle ID 前缀 |
| `server.data_dir` | string | `"data"` | SQLite 数据库目录 |
| `server.db_path` | string | `"data/dist.db"` | 数据库文件的明确路径 |
| `server.dev_proxy_front` | string | `""` | 公开页面的 Vite 开发服务器 URL（仅开发环境） |
| `server.dev_proxy_admin` | string | `""` | 管理后台的 Vite 开发服务器 URL（仅开发环境） |

::: warning 主域名
`primary_domain` 设置对 iOS OTA 分发至关重要。它必须是终端用户访问的 HTTPS URL。iOS manifest 文件使用此 URL 生成下载链接，UDID 回调也重定向到此域名。
:::

### 认证

| 键 | 类型 | 默认值 | 说明 |
|----|------|--------|------|
| `auth.upload_tokens` | string[] | `["dev-upload-token"]` | 上传 API 的 Token |
| `auth.admin_tokens` | string[] | `["dev-admin-token"]` | 管理 API 的 Token（包含上传权限） |

::: danger 更改默认 Token
默认 Token（`dev-upload-token` 和 `dev-admin-token`）仅用于开发环境。部署到生产环境前务必更改。
:::

每个权限范围支持多个 Token，允许为不同的 CI/CD 流水线或团队成员颁发不同的 Token，并可单独撤销。

### 环境变量

使用环境变量覆盖任何配置值：

| 变量 | 对应配置 | 说明 |
|------|----------|------|
| `DIST_PORT` | `server.port` | HTTP 监听端口 |
| `DIST_DATA_DIR` | `server.data_dir` | 数据库目录 |
| `DIST_PRIMARY_DOMAIN` | `server.primary_domain` | 公开域名 URL |
| `DIST_ADMIN_TOKEN` | `auth.admin_tokens[0]` | 管理 Token（替换第一个 Token） |
| `DIST_UPLOAD_TOKEN` | `auth.upload_tokens[0]` | 上传 Token（替换第一个 Token） |

示例：

```bash
DIST_PORT=9000 \
DIST_PRIMARY_DOMAIN=https://dist.example.com \
DIST_ADMIN_TOKEN=secure-random-token \
./dist
```

### 存储配置

#### 本地存储（默认）

文件存储在工作目录下的 `uploads/{product_id}/{variant_id}/{release_id}/filename.ext`。无需额外配置。

#### S3 兼容存储

在管理后台 **设置 > 存储** 中配置 S3 存储，或通过 API：

```bash
curl -X PUT http://localhost:8000/admin/api/settings \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "storage_type": "s3",
    "s3_endpoint": "https://account-id.r2.cloudflarestorage.com",
    "s3_bucket": "dist-uploads",
    "s3_access_key": "your-access-key",
    "s3_secret_key": "your-secret-key",
    "s3_public_url": "https://cdn.example.com"
  }'
```

支持的提供商：
- **Cloudflare R2** -- 无出口流量费用，S3 兼容
- **AWS S3** -- 标准 S3
- **MinIO** -- 自托管 S3 兼容存储
- 任何 S3 兼容提供商

::: tip 上传域名
如果主域名有 CDN 文件大小限制，可配置 `upload_domain` 作为独立域名，绕过 CDN 限制进行大文件上传。
:::

### Apple Developer API

配置 Apple Developer API 凭据以实现自动设备注册。在管理后台 **设置 > Apple Developer API** 中设置，或通过 API：

| 字段 | 说明 |
|------|------|
| `apple_key_id` | App Store Connect 的 API 密钥 ID |
| `apple_issuer_id` | 发行者 ID（UUID 格式） |
| `apple_private_key` | PEM 格式的私钥内容 |
| `apple_team_id` | Apple Developer Team ID |

详见 [iOS 分发](/zh/dist/distribution/#ios) 了解设置说明。

### 数据库

Dist 通过 GORM 使用 SQLite。数据库文件在配置的 `db_path` 路径自动创建。迁移在启动时自动执行。

::: info 备份
备份 Dist 只需复制 SQLite 数据库文件和 `uploads/` 目录。使用 S3 存储时，只需本地备份数据库文件。
:::

### 开发设置

本地开发热重载配置：

```json
{
  "server": {
    "dev_proxy_front": "http://localhost:5173",
    "dev_proxy_admin": "http://localhost:5174"
  }
}
```

设置 `dev_proxy_front` 或 `dev_proxy_admin` 后，Dist 将请求代理到 Vite 开发服务器，而不是提供内嵌的前端。这样在开发时可以使用热模块替换。

### 下一步

- [Docker 部署](#docker) -- Docker 配置和卷
- [生产环境部署](#production) -- 反向代理和安全加固
- [API 概述](/zh/dist/api/) -- API 认证详情
