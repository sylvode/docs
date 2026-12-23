---
title: 安装
description: 通过 Docker Compose、Cargo 或源码编译安装 WAF。包括前置要求、平台说明和安装后验证。
---
# 安装

WAF（`v0.4.2`）支持通过 `ghcr.io/sylvode/waf` 容器镜像部署、使用 Cargo 从源码编译安装以及裸机 systemd 服务部署。

::: info 平滑升级兼容标识
编译后的二进制文件（`prx-waf`）、crate（`prx-waf`）、systemd 服务单元（`prx-waf.service`）和环境变量前缀（`PRXWAF_*`、`PRX_WAF_*`）保持不变，便于直接原地升级。
:::

::: tip 推荐
**Docker Compose** 是最快的入门方式，可直接拉取带签名的多架构 `ghcr.io/sylvode/waf` 镜像并同时启动 PostgreSQL 16 与管理界面。
:::

## 前置要求

| 要求 | 最低版本 | 说明 |
|------|----------|------|
| 操作系统 | Linux（x86_64、aarch64）、macOS（12+） | Windows 可通过 WSL2 |
| PostgreSQL | 16+ | Docker Compose 中已包含 |
| Rust（仅源码编译） | 1.95 | Docker 安装无需 |
| Node.js（仅管理界面编译） | 20+ | Docker 安装无需 |
| Docker | 20.10+ | 或 Podman 3.0+ |
| 磁盘空间 | 500 MB | ~100 MB 二进制 + ~400 MB PostgreSQL 数据 |
| 内存 | 512 MB | 生产环境建议 2 GB+ |

## 方式一：Docker Compose 与 `ghcr.io/sylvode/waf`（推荐）

每个标记版本均会发布多架构（`linux/amd64`、`linux/arm64`）镜像至 `ghcr.io/sylvode/waf`。克隆仓库以获取 `docker-compose.yml`、`configs/` 和 `rules/`，配置 `.env` 后启动服务：

```bash
git clone https://github.com/sylvode/waf
cd waf

cp .env.example .env
# 设置 JWT_SECRET、MASTER_KEY（均需 >= 32 字符）、POSTGRES_PASSWORD 与 PRXWAF_DB_PASSWORD
docker compose up -d
```

生产环境显式固定 `v0.4.2`：

```bash
PRX_WAF_VERSION=v0.4.2 docker compose up -d
```

也可以直接拉取并校验镜像签名：

```bash
docker pull ghcr.io/sylvode/waf:v0.4.2
cosign verify ghcr.io/sylvode/waf:v0.4.2 \
  --certificate-identity-regexp '^https://github\.com/sylvode/waf/\.github/workflows/release\.yml@refs/tags/v.*$' \
  --certificate-oidc-issuer 'https://token.actions.githubusercontent.com'
```

启动后包含以下服务：

| 服务 | 端口 | 说明 |
|------|------|------|
| `waf`（`ghcr.io/sylvode/waf`） | `80`、`443` | 反向代理（HTTP + HTTPS / HTTP/3） |
| `waf`（`ghcr.io/sylvode/waf`） | `9527`（Compose 宿主机映射 `16827`） | 管理 API + Vue 3 界面 |
| `postgres` | `5432` | PostgreSQL 16 数据库 |

使用分离的存活探针（`/health`）和就绪探针（`/ready`）验证部署：

```bash
# 检查容器状态
docker compose ps

# 存活探针
curl -fsS http://localhost:9527/health

# 就绪探针（验证数据库连接与 CRS 规则包完整加载）
curl -fsS http://localhost:9527/ready
```

打开管理界面 `http://localhost:9527`，使用默认凭据登录：`admin` / `admin`。

::: warning 修改默认密码
首次登录后请立即修改默认管理员密码。在管理界面中进入 **设置 > 账户** 或通过 API 修改。
:::

### 使用 Podman 的 Docker Compose

如果使用 Podman 而非 Docker：

```bash
podman-compose up -d --build
```

::: info Podman DNS
使用 Podman 时，容器间通信的 DNS 解析器地址为 `10.89.0.1`，而非 Docker 默认的 `127.0.0.11`。自带的 `docker-compose.yml` 已自动处理此差异。
:::

## 方式二：Cargo 安装

如果已安装 Rust，可以从仓库编译安装：

```bash
git clone https://github.com/sylvode/waf
cd waf
cargo build --release
```

二进制文件位于 `target/release/prx-waf`。将其复制到 PATH 中：

```bash
sudo cp target/release/prx-waf /usr/local/bin/prx-waf
```

::: warning 编译依赖
Cargo 编译需要原生依赖。在 Debian/Ubuntu 上可能需要：
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
在 macOS 上需要 Xcode 命令行工具：
```bash
xcode-select --install
```
:::

### 数据库设置

WAF 需要 PostgreSQL 16+ 数据库：

```bash
# 创建数据库和用户
createdb prx_waf
createuser prx_waf

# 运行迁移
./target/release/prx-waf -c configs/default.toml migrate

# 创建默认管理员用户（admin/admin）
./target/release/prx-waf -c configs/default.toml seed-admin
```

### 启动服务

```bash
./target/release/prx-waf -c configs/default.toml run
```

这将在 80/443 端口启动反向代理，在 9527 端口启动管理 API。

## 方式三：源码编译（开发）

用于开发环境，支持管理界面热重载：

```bash
git clone https://github.com/sylvode/waf
cd waf

# 编译 Rust 后端
cargo build

# 编译管理界面
cd web/admin-ui
npm install
npm run build
cd ../..

# 启动开发服务器
cargo run -- -c configs/default.toml run
```

## systemd 服务

生产环境裸机部署时，创建 systemd 服务：

```ini
# /etc/systemd/system/prx-waf.service
[Unit]
Description=WAF Web 应用防火墙
After=network.target postgresql.service

[Service]
Type=simple
User=waf
ExecStart=/usr/local/bin/prx-waf -c /etc/waf/config.toml run
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now prx-waf
sudo systemctl status prx-waf
```

## 验证安装

安装完成后，验证 `prx-waf` 正常运行并检查能力清单：

```bash
# 查看二进制版本与构建提交
prx-waf --version

# 输出五态能力清单（CRS 规则统计、Lane 2 模式、功能状态）
prx-waf -c configs/default.toml info

# 存活探针
curl -fsS http://localhost:9527/health

# 就绪探针
curl -fsS http://localhost:9527/ready
```

在浏览器中打开 `http://localhost:9527`（Docker Compose 默认为 `http://localhost:16827`），验证仪表板是否正常加载。

### 安全与运维接口（`v0.4.2`）

- **OIDC 与 TOTP：** `/api/auth/oidc`、`/api/auth/oidc/start`、`/api/auth/oidc/callback`、`/api/account/totp`、`/api/account/totp/setup`、`/api/account/totp/verify`、`/api/account/totp/disable` 及 `/api/admin/users/totp-reset`。
- **JWT 密码哈希撤销：** 修改账户密码后，旧密码签发的 JWT 会立即失效并返回 `401 Unauthorized`。
- **幂等键冲突强制校验：** 复用相同 `Idempotency-Key` 但请求体哈希不同时返回 `409 Conflict`。
- **按租户清理缓存：** `DELETE /api/cache/tenant/{tenant_id}` 仅清除指定租户的响应缓存。
- **规则包来源与变更回执：** `GET /api/rule-packs/sources` 列出已批准的规则包来源；`GET /api/operations` 与 `GET /api/operations/{id}` 返回跨重启与集群节点对账的持久化变更操作回执。

## 下一步

- [快速开始](#quickstart) —— 5 分钟内保护你的应用
- [配置](/zh/waf/configuration/) —— 自定义 WAF 设置
- [规则引擎](/zh/waf/rules/) —— 了解检测流水线

---

## 快速开始 {#quickstart}

本指南将带你在 5 分钟内从零开始，完成 Web 应用的完整防护部署。完成后，WAF 将代理流量到你的后端，拦截常见攻击，并记录安全事件。

::: tip 前置要求
你需要安装 Docker 和 Docker Compose。其他安装方式请参阅[安装指南](/zh/waf/getting-started/installation)。
:::

### 第 1 步：启动 WAF

克隆仓库并启动所有服务：

```bash
git clone https://github.com/sylvode/waf
cd waf
docker compose up -d
```

验证容器是否正常运行：

```bash
docker compose ps
```

预期输出：

```
NAME         SERVICE     STATUS
waf      waf     running
postgres     postgres    running
```

### 第 2 步：登录管理界面

打开浏览器，访问 `http://localhost:9527`。使用默认凭据登录：

- **用户名：** `admin`
- **密码：** `admin`

::: warning
首次登录后请立即修改默认密码。
:::

### 第 3 步：添加后端主机

通过管理界面或 API 添加第一个受保护的主机：

**通过管理界面：**
1. 在侧边栏中点击 **主机**
2. 点击 **添加主机**
3. 填写信息：
   - **域名：** `example.com`（你要保护的域名）
   - **上游地址：** `192.168.1.100`（你的后端服务器 IP）
   - **上游端口：** `8080`（你的后端服务器端口）
   - **启用防护：** 开启
4. 点击 **保存**

**通过 API：**

```bash
# 获取 JWT 令牌
TOKEN=$(curl -s -X POST http://localhost:9527/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' | jq -r '.token')

# 添加主机
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "192.168.1.100",
    "remote_port": 8080,
    "guard_status": true
  }'
```

### 第 4 步：测试防护效果

发送正常请求通过代理：

```bash
curl -H "Host: example.com" http://localhost/
```

你应该收到后端的正常响应。现在测试 WAF 是否拦截 SQL 注入攻击：

```bash
curl -H "Host: example.com" "http://localhost/?id=1%20OR%201=1--"
```

预期响应：**403 Forbidden**

测试 XSS 攻击：

```bash
curl -H "Host: example.com" "http://localhost/?q=<script>alert(1)</script>"
```

预期响应：**403 Forbidden**

测试路径遍历攻击：

```bash
curl -H "Host: example.com" "http://localhost/../../etc/passwd"
```

预期响应：**403 Forbidden**

### 第 5 步：监控安全事件

在管理界面中查看被拦截的攻击：

1. 在侧边栏中点击 **安全事件**
2. 你应该能看到第 4 步中被拦截的请求
3. 每个事件显示攻击类型、来源 IP、匹配规则和时间戳

或通过 API 查询事件：

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:9527/api/security-events
```

```json
{
  "events": [
    {
      "id": 1,
      "host": "example.com",
      "source_ip": "172.18.0.1",
      "attack_type": "sqli",
      "rule_id": "CRS-942100",
      "action": "block",
      "timestamp": "2026-03-21T10:05:32Z"
    }
  ]
}
```

### 第 6 步：启用实时监控（可选）

连接 WebSocket 端点获取实时安全事件流：

```bash
# 使用 websocat 或其他 WebSocket 客户端
websocat ws://localhost:9527/ws/events
```

攻击被检测和拦截时，事件会实时推送。

### 当前部署状态

完成以上步骤后，你的环境包括：

| 组件 | 状态 |
|------|------|
| 反向代理 | 监听端口 80/443 |
| WAF 引擎 | 16 阶段检测流水线已激活 |
| 内置规则 | OWASP CRS（310+ 条规则）已启用 |
| 管理界面 | 运行在端口 9527 |
| PostgreSQL | 存储配置、规则和事件 |
| 实时监控 | WebSocket 事件流可用 |

### 下一步

- [规则引擎](/zh/waf/rules/) —— 了解 YAML 规则引擎的工作原理
- [YAML 语法](/zh/waf/rules/#yaml-syntax) —— 学习规则模式以编写自定义规则
- [反向代理](/zh/waf/gateway/#reverse-proxy) —— 配置负载均衡和上游路由
- [SSL/TLS](/zh/waf/gateway/#ssl-tls) —— 启用 HTTPS 和 Let's Encrypt 自动证书
- [配置参考](/zh/waf/configuration/#reference) —— 精细调优 WAF 的各项设置
