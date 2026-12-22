---
title: 隧道 / NAT 穿透
description: PRX 隧道系统概览，支持将本地 Agent 暴露给外部 webhook 回调。
---
# 隧道 / NAT 穿透

PRX 内置隧道系统，让运行在 NAT / 防火墙后的 Agent 能够接收来自外部服务（GitHub webhook、Telegram Bot API、Slack Events 等）的 HTTP 回调。系统抽象了多种隧道后端，提供统一的生命周期管理。

## 概述

许多消息渠道和集成服务需要通过 webhook 将事件推送到 Agent。当 Agent 运行在本地开发机或无公网 IP 的服务器上时，隧道系统会自动建立从公网到本地的安全通道。

### 支持的后端

| 后端 | 免费额度 | 自定义域名 | 零信任 | 适用场景 |
|------|---------|-----------|--------|---------|
| [Cloudflare Tunnel](#cloudflare) | 无限 | 需要域名托管在 Cloudflare | Access 集成 | 生产部署、团队使用 |
| [Tailscale Funnel](#tailscale) | 个人免费 | Tailscale 域名 | WireGuard | 内网协作、开发环境 |
| [ngrok](#ngrok) | 有限 | 付费计划 | OAuth/OIDC | 快速原型、临时测试 |
| 自定义命令 | -- | -- | -- | 任意隧道工具 |

## 核心架构

### `Tunnel` trait

所有隧道后端都实现统一的 `Tunnel` trait：

```rust
#[async_trait]
pub trait Tunnel: Send + Sync {
    /// 启动隧道，返回公网 URL
    async fn start(&mut self) -> Result<TunnelInfo>;

    /// 停止隧道并释放资源
    async fn stop(&mut self) -> Result<()>;

    /// 健康检查，验证隧道连通性
    async fn health_check(&self) -> Result<TunnelHealth>;

    /// 获取当前隧道状态
    fn status(&self) -> TunnelStatus;
}
```

### `TunnelInfo` 结构体

```rust
pub struct TunnelInfo {
    /// 公网可访问的 URL
    pub public_url: Url,
    /// 隧道后端标识
    pub backend: String,
    /// 本地监听端口
    pub local_port: u16,
    /// 启动时间
    pub started_at: DateTime<Utc>,
}
```

### 状态枚举

```rust
pub enum TunnelStatus {
    /// 未启动
    Idle,
    /// 正在建立连接
    Connecting,
    /// 已连接，正常服务
    Connected(TunnelInfo),
    /// 连接断开，等待重连
    Reconnecting { attempt: u32 },
    /// 已停止
    Stopped,
    /// 错误状态
    Error(String),
}
```

## 配置

在 `config.toml` 中配置隧道：

```toml
[tunnel]
# 选择后端: "cloudflare" | "tailscale" | "ngrok" | "custom"
backend = "cloudflare"

# 本地 HTTP 服务监听端口（Agent gateway 端口）
local_port = 3000

# 自动启动：Agent 启动时自动建立隧道
auto_start = true

# 健康检查间隔（秒）
health_check_interval = 30

# 断线重连
[tunnel.reconnect]
enabled = true
max_attempts = 10
backoff_base_ms = 1000
backoff_max_ms = 60000
```

### 后端配置

各后端的详细配置请参考各自的文档页面：

```toml
# Cloudflare Tunnel
[tunnel.cloudflare]
token = "${CLOUDFLARE_TUNNEL_TOKEN}"
hostname = "agent.example.com"

# Tailscale Funnel
[tunnel.tailscale]
funnel_port = 443

# ngrok
[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"
domain = "my-agent.ngrok-free.app"

# 自定义命令
[tunnel.custom]
command = "bore local 3000 --to bore.pub"
url_pattern = "bore.pub"
```

## 使用方法

### CLI 命令

```bash
# 手动启动隧道
prx tunnel start

# 查看隧道状态
prx tunnel status

# 停止隧道
prx tunnel stop

# 使用指定后端临时启动
prx tunnel start --backend ngrok

# 健康检查
prx tunnel health
```

### 自动模式

当 `auto_start = true` 时，Agent 启动会自动建立隧道：

```bash
# Agent 启动时自动建立隧道
prx start
# [INFO] Tunnel connected: https://agent.example.com -> localhost:3000
```

## 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `backend` | string | `"cloudflare"` | 隧道后端选择 |
| `local_port` | u16 | `3000` | 本地转发端口 |
| `auto_start` | bool | `true` | Agent 启动时自动建立隧道 |
| `health_check_interval` | u64 | `30` | 健康检查间隔秒数 |
| `reconnect.enabled` | bool | `true` | 是否启用断线重连 |
| `reconnect.max_attempts` | u32 | `10` | 最大重连次数 |
| `reconnect.backoff_base_ms` | u64 | `1000` | 退避基础时间（毫秒） |
| `reconnect.backoff_max_ms` | u64 | `60000` | 退避最大时间（毫秒） |

## 安全性

- **最小暴露原则** -- 隧道仅转发到指定的本地端口，不暴露其他服务
- **TLS 终止** -- 所有支持的后端都使用 HTTPS，流量在传输层加密
- **Token 保护** -- 隧道凭据通过环境变量注入，不硬编码在配置文件中
- **健康检查** -- 定期检查连通性，异常时自动断开防止僵尸隧道
- **访问控制** -- Cloudflare Access 和 Tailscale ACL 提供额外的身份验证层

## 故障排除

| 问题 | 可能原因 | 解决方案 |
|------|---------|---------|
| 隧道启动失败 | 后端二进制未安装 | 安装 `cloudflared` / `tailscale` / `ngrok` |
| 连接超时 | 防火墙阻止出站连接 | 允许 443 端口出站 |
| webhook 不可达 | `local_port` 与 gateway 端口不匹配 | 检查 `[gateway]` 和 `[tunnel]` 配置一致 |
| 频繁重连 | 网络不稳定 | 增大 `backoff_max_ms` |

## 相关文档

- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [Gateway 配置](/zh/prx/gateway/)
- [安全策略](/zh/prx/security/)

---

## Cloudflare Tunnel {#cloudflare}

Cloudflare Tunnel（原 Argo Tunnel）通过 Cloudflare 全球网络在本地 Agent 和公网之间建立加密隧道，无需开放任何入站端口。这是 PRX 推荐的生产环境隧道方案。

### 概述

Cloudflare Tunnel 的核心优势：

- **免费无限流量** -- 无带宽或请求数量限制
- **全球加速** -- 通过 Cloudflare CDN 边缘节点路由
- **零信任集成** -- 与 Cloudflare Access 无缝配合，支持身份验证
- **自定义域名** -- 使用自有域名（需托管在 Cloudflare DNS）
- **自动 TLS** -- 由 Cloudflare 管理证书

### 前置要求

1. 一个 Cloudflare 账户（免费计划即可）
2. 一个域名（DNS 托管在 Cloudflare）
3. 安装 `cloudflared` CLI

#### 安装 cloudflared

```bash
# macOS
brew install cloudflared

# Linux (Debian/Ubuntu)
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg \
  | sudo tee /usr/share/keyrings/cloudflare-main.gpg > /dev/null
echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] \
  https://pkg.cloudflare.com/cloudflared $(lsb_release -cs) main" \
  | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt update && sudo apt install cloudflared

# 验证
cloudflared --version
```

### 配置

#### 创建 Tunnel

首先通过 Cloudflare Dashboard 或 CLI 创建隧道：

```bash
# 登录 Cloudflare
cloudflared tunnel login

# 创建隧道
cloudflared tunnel create prx-agent

# 记录隧道 ID 和 token
# 隧道凭据保存在 ~/.cloudflared/
```

#### PRX 配置

在 `config.toml` 中配置 Cloudflare 后端：

```toml
[tunnel]
backend = "cloudflare"
local_port = 3000
auto_start = true

[tunnel.cloudflare]
# 方式一：使用 Tunnel Token（推荐，适合远程管理）
token = "${CLOUDFLARE_TUNNEL_TOKEN}"

# 方式二：使用凭据文件（本地管理）
# credentials_file = "~/.cloudflared/<TUNNEL_ID>.json"
# tunnel_id = "<TUNNEL_ID>"

# 自定义域名绑定
hostname = "agent.example.com"

# 可选：指定协议
protocol = "quic"  # "quic" | "http2" | "auto"

# 可选：指标端口
metrics_port = 20241
```

#### 环境变量

```bash
# 推荐通过环境变量管理 Token
export CLOUDFLARE_TUNNEL_TOKEN="eyJhIjoiNjQ..."
```

### 零信任配置

通过 Cloudflare Access 添加身份验证层：

#### 配置 Access 应用

1. 在 Cloudflare Dashboard 进入 **Zero Trust** > **Access** > **Applications**
2. 创建 Self-hosted 应用
3. 设置应用域名为 `agent.example.com`
4. 配置 Access Policy（例如：仅允许特定邮箱域名）

#### PRX 配置 Access 验证

```toml
[tunnel.cloudflare.access]
# 启用 Access 验证
enabled = true

# Access 应用的 AUD tag（Application Audience）
aud = "32eafc7c..."

# Cloudflare 团队域名
team_domain = "myteam.cloudflareaccess.com"

# 允许 Service Token 访问（用于 CI/CD 或 API 调用）
allow_service_tokens = true
```

### 参数说明

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `token` | string | 否* | -- | Cloudflare Tunnel Token |
| `credentials_file` | string | 否* | -- | 凭据文件路径 |
| `tunnel_id` | string | 否* | -- | 隧道 ID（配合凭据文件） |
| `hostname` | string | 是 | -- | 公网访问域名 |
| `protocol` | string | 否 | `"auto"` | 传输协议 |
| `metrics_port` | u16 | 否 | -- | 本地指标端口 |
| `access.enabled` | bool | 否 | `false` | 启用 Access 验证 |
| `access.aud` | string | 否 | -- | Access 应用 AUD |
| `access.team_domain` | string | 否 | -- | 团队域名 |

> \* `token` 和 `credentials_file` + `tunnel_id` 二选一

### 健康检查

PRX 会定期验证 Cloudflare Tunnel 连通性：

```
[2026-03-21T10:00:00Z INFO  prx::tunnel::cloudflare]
  Tunnel health: connected
  Public URL: https://agent.example.com
  Protocol: quic
  Edge location: HKG (Hong Kong)
  Uptime: 2h 15m
```

健康检查包含：

- **进程存活** -- `cloudflared` 进程是否运行
- **连接状态** -- 是否有活跃的 Edge 连接
- **延迟测试** -- 通过公网 URL 自测往返延迟

### 安全性

- **出站连接** -- 所有连接由 `cloudflared` 主动建立到 Cloudflare Edge，无需入站端口
- **加密传输** -- 本地到 Edge 使用 TLS/QUIC 加密
- **Token 隔离** -- Tunnel Token 应通过环境变量或 secrets manager 注入
- **Access 策略** -- 建议为生产环境启用 Access，避免公开暴露 Agent
- **审计日志** -- Cloudflare Dashboard 提供完整的访问审计记录

### 故障排除

| 问题 | 可能原因 | 解决方案 |
|------|---------|---------|
| `ERR No tunnel token` | Token 未配置或为空 | 检查环境变量 `CLOUDFLARE_TUNNEL_TOKEN` |
| `ERR register tunnel` | Token 无效或已过期 | 在 Dashboard 重新生成 Token |
| DNS 解析失败 | 域名未绑定到隧道 | 在 Dashboard 配置 CNAME 或使用 `cloudflared tunnel route dns` |
| 502 Bad Gateway | 本地服务未启动 | 确保 `local_port` 对应的 gateway 正在运行 |
| QUIC 连接失败 | 网络不支持 UDP | 设置 `protocol = "http2"` 回退到 TCP |

### 相关文档

- [隧道概览](/zh/prx/tunnel/)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [Gateway 配置](/zh/prx/gateway/)
- [安全策略](/zh/prx/security/)

---

## Tailscale Funnel {#tailscale}

Tailscale Funnel 允许将 Tailscale 网络中的服务暴露到公网。PRX 利用 Funnel 为运行在 Tailnet 内的 Agent 提供公网可达性，同时保持 WireGuard 级别的安全性。

### 概述

Tailscale Funnel 的特点：

- **WireGuard 加密** -- 所有流量通过 WireGuard 协议加密
- **零配置网络** -- 无需手动管理 IP、端口映射或防火墙规则
- **身份驱动** -- 基于 Tailscale 身份而非 IP 地址的访问控制
- **自动 TLS** -- Tailscale 自动为 `*.ts.net` 域名签发证书
- **个人免费** -- 个人使用免费，支持最多 100 台设备

### 前置要求

1. Tailscale 账户
2. 本机已安装并登录 Tailscale
3. Tailnet 已启用 Funnel 功能

#### 安装 Tailscale

```bash
# macOS
brew install tailscale

# Linux (Debian/Ubuntu)
curl -fsSL https://tailscale.com/install.sh | sh

# 启动并登录
sudo tailscale up

# 验证连接
tailscale status
```

#### 启用 Funnel

Funnel 需要在 Tailscale Admin Console 中明确启用：

1. 访问 [Tailscale Admin Console](https://login.tailscale.com/admin/acls)
2. 在 ACL 配置中添加 Funnel 策略
3. 允许目标节点使用 Funnel

ACL 策略示例：

```json
{
  "nodeAttrs": [
    {
      "target": ["autogroup:member"],
      "attr": ["funnel"]
    }
  ]
}
```

### 配置

#### PRX 配置

在 `config.toml` 中配置 Tailscale Funnel：

```toml
[tunnel]
backend = "tailscale"
local_port = 3000
auto_start = true

[tunnel.tailscale]
# Funnel 公网端口（仅支持 443、8443、10000）
funnel_port = 443

# 可选：指定 tailscale 二进制路径
# tailscale_bin = "/usr/bin/tailscale"

# 可选：使用 Serve（仅 Tailnet 内可达，不暴露公网）
# funnel = false  # 设为 false 则使用 Tailscale Serve
```

#### 完整 TOML 配置示例

```toml
[tunnel]
backend = "tailscale"
local_port = 3000
auto_start = true
health_check_interval = 60

[tunnel.tailscale]
funnel_port = 443

[tunnel.reconnect]
enabled = true
max_attempts = 5
backoff_base_ms = 2000
backoff_max_ms = 30000
```

### 使用方法

#### 手动管理

```bash
# 启动 Funnel
prx tunnel start --backend tailscale

# 查看状态
prx tunnel status
# Tunnel: tailscale (connected)
# Public URL: https://your-machine.tail1234.ts.net:443
# Local: http://localhost:3000

# 停止
prx tunnel stop
```

#### Tailscale CLI 直接操作

```bash
# 查看 Funnel 状态
tailscale funnel status

# 手动启动（PRX 自动调用，通常不需要手动）
tailscale funnel 3000

# 关闭 Funnel
tailscale funnel off
```

### Tailscale Serve vs Funnel

| 特性 | Serve | Funnel |
|------|-------|--------|
| 可达性 | 仅 Tailnet 内 | 公网任意访问 |
| 域名 | `machine.tailnet.ts.net` | 相同，但公网可解析 |
| 认证 | Tailscale 身份 | 无（需应用层认证） |
| 端口 | 任意 | 443、8443、10000 |
| 用途 | 团队内部协作 | 接收外部 webhook |

PRX 默认使用 **Funnel**（公网可达），因为大多数 webhook 源不在 Tailnet 内。

### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `funnel_port` | u16 | `443` | Funnel 公网端口（443/8443/10000） |
| `tailscale_bin` | string | `"tailscale"` | tailscale CLI 路径 |
| `funnel` | bool | `true` | `true` 使用 Funnel，`false` 使用 Serve |

### ACL 注意事项

#### 最小权限 ACL

建议为运行 PRX 的节点设置最小权限：

```json
{
  "acls": [
    {
      "action": "accept",
      "src": ["autogroup:member"],
      "dst": ["tag:prx-agent:443"]
    }
  ],
  "nodeAttrs": [
    {
      "target": ["tag:prx-agent"],
      "attr": ["funnel"]
    }
  ],
  "tagOwners": {
    "tag:prx-agent": ["autogroup:admin"]
  }
}
```

#### 关键限制

- Funnel 仅支持 **HTTPS**（443、8443、10000 端口）
- 单个节点最多暴露 **一个 Funnel 端口**
- Funnel 流量 **不经过 Tailnet**，直接到 Tailscale DERP relay
- 公网访问者 **无 Tailscale 身份**，需应用层认证

### 安全性

- **传输加密** -- WireGuard 加密 + TLS 双重保护
- **ACL 控制** -- 通过 Tailscale ACL 精细控制谁可以使用 Funnel
- **Tag 隔离** -- 使用 Tag 将 PRX Agent 节点与其他节点隔离
- **审计追踪** -- Tailscale Admin Console 记录所有 Funnel 配置变更
- **应用层认证** -- Funnel 公网请求无 Tailscale 身份，务必在 PRX 侧启用 webhook 签名验证

### 故障排除

| 问题 | 可能原因 | 解决方案 |
|------|---------|---------|
| `Funnel not available` | ACL 未授权 | 在 Admin Console 添加 `funnel` nodeAttr |
| `port not allowed` | 使用了不支持的端口 | 仅支持 443、8443、10000 |
| 公网无法访问 | DNS 传播延迟 | 等待几分钟或刷新 DNS 缓存 |
| `tailscale not logged in` | 节点未认证 | 运行 `tailscale up` 重新登录 |
| TLS 证书错误 | MagicDNS 未启用 | 在 Admin Console 启用 MagicDNS |

### 相关文档

- [隧道概览](/zh/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [ngrok](#ngrok)
- [安全策略](/zh/prx/security/)

---

## ngrok {#ngrok}

ngrok 提供即开即用的公网隧道服务，几秒钟内即可获得一个公网 URL。这是 PRX 最简单的隧道方案，特别适合开发调试和临时演示。

### 概述

ngrok 的特点：

- **即开即用** -- 一行命令获得公网 URL
- **Web Inspector** -- 内置请求检查面板，方便调试 webhook
- **多协议** -- 支持 HTTP、HTTPS、TCP、TLS
- **全球覆盖** -- 多区域边缘节点
- **免费层可用** -- 免费计划足够开发使用

### 前置要求

1. 注册 ngrok 账户（免费）
2. 安装 ngrok CLI
3. 配置认证 Token

#### 安装

```bash
# macOS
brew install ngrok

# Linux
curl -fsSL https://ngrok-agent.s3.amazonaws.com/ngrok-v3-stable-linux-amd64.tgz \
  | sudo tar xz -C /usr/local/bin

# 验证
ngrok version
```

#### 配置 Authtoken

```bash
# 从 https://dashboard.ngrok.com/get-started/your-authtoken 获取 Token
ngrok config add-authtoken <YOUR_TOKEN>
```

### 配置

#### PRX 配置

在 `config.toml` 中配置 ngrok：

```toml
[tunnel]
backend = "ngrok"
local_port = 3000
auto_start = true

[tunnel.ngrok]
# 认证 Token（推荐通过环境变量）
authtoken = "${NGROK_AUTHTOKEN}"

# 可选：使用自定义域名（付费计划）
# domain = "my-agent.ngrok-free.app"

# 可选：指定区域
# region = "ap"  # "us" | "eu" | "ap" | "au" | "sa" | "jp" | "in"

# 可选：启用 Web Inspector
inspect = true
inspect_port = 4040

# 可选：基础认证（保护 Agent 端点）
# basic_auth = "user:password"
```

#### 完整 TOML 示例

```toml
[tunnel]
backend = "ngrok"
local_port = 3000
auto_start = true
health_check_interval = 30

[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"
domain = "my-agent.ngrok-free.app"
region = "ap"
inspect = true
inspect_port = 4040

[tunnel.reconnect]
enabled = true
max_attempts = 10
backoff_base_ms = 1000
backoff_max_ms = 60000
```

#### 环境变量

```bash
# 认证 Token
export NGROK_AUTHTOKEN="2abcdef..."

# 可选：API Key（用于 ngrok API 管理）
export NGROK_API_KEY="..."
```

### 使用方法

#### 通过 PRX CLI

```bash
# 启动 ngrok 隧道
prx tunnel start --backend ngrok

# 查看状态
prx tunnel status
# Tunnel: ngrok (connected)
# Public URL: https://a1b2-203-0-113-1.ngrok-free.app
# Inspector: http://localhost:4040
# Local: http://localhost:3000

# 停止
prx tunnel stop
```

#### Web Inspector

当 `inspect = true` 时，ngrok 提供请求检查界面：

```
http://localhost:4040
```

Inspector 功能：

- 查看所有经过隧道的请求和响应
- 请求回放（Replay）
- 查看 webhook payload 详情
- 响应时间分析

### 免费层限制

| 限制项 | 免费计划 | 付费计划 |
|--------|---------|---------|
| 并发隧道 | 1 | 按计划 |
| 自定义域名 | 1 (ngrok-free.app) | 多个 |
| 每分钟连接数 | 40 | 按计划 |
| 持久 URL | 1 个静态域名 | 多个 |
| Inspector 请求保留 | 500 条 | 更多 |
| IP 限制 | 不支持 | 支持 |

::: warning 注意
免费计划的随机 URL 在重启后会变更。如果 webhook 源不支持动态更新 URL，请使用自定义域名或静态域名。
:::

### 参数说明

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `authtoken` | string | 是 | -- | ngrok 认证 Token |
| `domain` | string | 否 | -- | 自定义域名 |
| `region` | string | 否 | `"us"` | 边缘节点区域 |
| `inspect` | bool | 否 | `true` | 启用 Web Inspector |
| `inspect_port` | u16 | 否 | `4040` | Inspector 端口 |
| `basic_auth` | string | 否 | -- | 基础认证（格式：`user:pass`） |

### 安全性

- **TLS 加密** -- ngrok 边缘节点自动终止 TLS
- **Authtoken 保护** -- 通过环境变量管理，避免泄露
- **基础认证** -- 为开发环境添加简单的访问保护
- **请求检查** -- Inspector 仅监听 localhost，不暴露到网络
- **生产建议** -- 生产环境建议使用 Cloudflare Tunnel 替代 ngrok

::: danger 安全提醒
免费计划的 ngrok URL 虽然随机，但 **任何知道 URL 的人都可以访问**。请勿在未保护的 ngrok 隧道上暴露包含敏感数据的 Agent。
:::

### 与其他后端对比

| 特性 | ngrok | Cloudflare Tunnel | Tailscale Funnel |
|------|-------|-------------------|-----------------|
| 上手难度 | 最简单 | 中等 | 中等 |
| 自定义域名 | 付费 | 免费（需 CF DNS） | 固定 ts.net |
| 零信任 | 付费 | 免费 | 内置 |
| 请求调试 | Inspector | 无 | 无 |
| 适用场景 | 开发调试 | 生产部署 | 团队内部 |

### 故障排除

| 问题 | 可能原因 | 解决方案 |
|------|---------|---------|
| `ERR_NGROK_108` | Authtoken 无效 | 重新配置 `ngrok config add-authtoken` |
| `ERR_NGROK_226` | 免费账户并发隧道超限 | 关闭其他 ngrok 隧道 |
| 随机 URL 变更 | 免费计划重启后 URL 变化 | 使用 `domain` 配置静态域名 |
| 请求被拦截 | ngrok 免费层的浏览器警告页 | 添加 `ngrok-skip-browser-warning: true` Header |
| Inspector 打不开 | 端口冲突 | 修改 `inspect_port` |

### 相关文档

- [隧道概览](/zh/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [Gateway 配置](/zh/prx/gateway/)
