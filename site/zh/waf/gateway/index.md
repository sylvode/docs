---
title: 网关概述
description: WAF 基于 Pingora 的反向代理网关。支持 HTTP/1.1、HTTP/2、HTTP/3（QUIC）、负载均衡、响应缓存、WebSocket 隧道和 SSL 自动化。
---
# 网关

WAF 基于 [Pingora](https://github.com/cloudflare/pingora)（Cloudflare 的 Rust HTTP 代理库）构建。网关处理所有入站流量，将请求路由到上游后端，并在转发前应用 WAF 检测流水线。

## 协议支持

| 协议 | 状态 | 说明 |
|------|------|------|
| HTTP/1.1 | 已支持 | 默认 |
| HTTP/2 | 已支持 | 通过 ALPN 自动升级 |
| HTTP/3（QUIC） | 可选 | 通过 Quinn 库，需配置 `[http3]` |
| WebSocket | 已支持 | 全双工代理 |

## 核心功能

### 负载均衡

WAF 使用加权轮询算法将流量分发到多个上游后端。每个主机条目可以指定多个上游服务器及其权重：

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
guard_status = true
```

主机也可以通过管理界面或 REST API（`/api/hosts`）管理。

### 响应缓存

网关包含基于 moka 的 LRU 内存缓存，用于减少上游服务器负载：

```toml
[cache]
enabled          = true
max_size_mb      = 256       # 最大缓存大小
default_ttl_secs = 60        # 缓存响应的默认 TTL
max_ttl_secs     = 3600      # 最大 TTL 上限
```

缓存遵循标准 HTTP 缓存头（`Cache-Control`、`Expires`、`ETag`、`Last-Modified`），并支持通过管理 API 进行缓存失效。

### 反向隧道

WAF 可以创建基于 WebSocket 的反向隧道（类似 Cloudflare Tunnel），无需开放入站防火墙端口即可暴露内部服务：

```bash
# 列出活跃隧道
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/tunnels

# 创建隧道
curl -X POST -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"internal-api","target":"http://192.168.1.10:3000"}' \
  http://localhost:9527/api/tunnels
```

### 防盗链

网关支持基于 Referer 的防盗链保护。启用后，没有来自配置域名的有效 Referer 头的请求将被拦截。可在管理界面或通过 API 按主机配置。

## 架构

```mermaid
graph LR
    CLIENT["客户端"] --> LISTEN["Pingora 监听器<br/>TCP / TLS / QUIC"]
    LISTEN --> WAF["WAF 引擎<br/>16 阶段"]
    WAF -->|通过| CACHE{"缓存<br/>命中？"}
    CACHE -->|命中| RESP["响应"]
    CACHE -->|未命中| LB["负载均衡器<br/>加权轮询"]
    LB --> UP1["上游 1"]
    LB --> UP2["上游 2"]
    LB --> UP3["上游 N"]
    UP1 --> RESP
    UP2 --> RESP
    UP3 --> RESP
```

## 下一步

- [反向代理](#reverse-proxy) —— 详细的后端路由和负载均衡配置
- [SSL/TLS](#ssl-tls) —— HTTPS、Let's Encrypt 和 HTTP/3 设置
- [配置参考](/zh/waf/configuration/#reference) —— 所有网关配置项

---

## 反向代理配置 {#reverse-proxy}

WAF 作为反向代理运行，在请求通过 WAF 检测流水线后，将客户端请求转发到上游后端服务器。本页面介绍主机路由、负载均衡和代理配置。

### 主机配置

每个受保护的域名需要一个主机条目，将传入请求映射到上游后端。主机可以通过三种方式配置：

#### 通过 TOML 配置文件

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
ssl         = false
guard_status = true
```

#### 通过管理界面

1. 在侧边栏中点击 **主机**
2. 点击 **添加主机**
3. 填写主机详情
4. 点击 **保存**

#### 通过 REST API

```bash
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "10.0.0.1",
    "remote_port": 8080,
    "ssl": false,
    "guard_status": true
  }'
```

### 主机字段

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `host` | `string` | 是 | 要匹配的域名（如 `example.com`） |
| `port` | `integer` | 是 | 监听端口（通常为 `80` 或 `443`） |
| `remote_host` | `string` | 是 | 上游后端 IP 或主机名 |
| `remote_port` | `integer` | 是 | 上游后端端口 |
| `ssl` | `boolean` | 否 | 上游是否使用 HTTPS（默认：`false`） |
| `guard_status` | `boolean` | 否 | 是否启用 WAF 防护（默认：`true`） |

### 负载均衡

WAF 使用加权轮询算法在多个上游后端之间分发流量。当一个主机配置了多个后端时，流量按照权重比例分配。

::: info
每个主机的多后端配置可以通过管理界面或 API 管理。TOML 配置文件支持单后端主机条目。
:::

### 请求头

WAF 自动为转发的请求添加标准代理头：

| 请求头 | 值 |
|--------|------|
| `X-Real-IP` | 客户端原始 IP 地址 |
| `X-Forwarded-For` | 客户端 IP（追加到现有链） |
| `X-Forwarded-Proto` | `http` 或 `https` |
| `X-Forwarded-Host` | 原始 Host 头值 |

### 请求体大小限制

最大请求体大小由安全配置控制：

```toml
[security]
max_request_body_bytes = 10485760  # 10 MB
```

超过此限制的请求在到达 WAF 流水线之前，会被以 413 Payload Too Large 响应拒绝。

### 管理主机

#### 列出所有主机

```bash
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/hosts
```

#### 更新主机

```bash
curl -X PUT http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"guard_status": false}'
```

#### 删除主机

```bash
curl -X DELETE http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN"
```

### 基于 IP 的规则

WAF 支持在检测流水线第 1-4 阶段评估的 IP 黑白名单规则：

```bash
# 添加 IP 白名单规则
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "10.0.0.0/8", "action": "allow"}'

# 添加 IP 黑名单规则
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "203.0.113.50", "action": "block"}'
```

### 下一步

- [SSL/TLS](#ssl-tls) —— 启用 HTTPS 和 Let's Encrypt
- [网关概述](/zh/waf/gateway/) —— 响应缓存和反向隧道
- [配置参考](/zh/waf/configuration/#reference) —— 所有代理配置项

---

## SSL/TLS 配置 {#ssl-tls}

WAF 支持通过 Let's Encrypt（ACME v2）自动管理 TLS 证书、手动证书配置和通过 QUIC 的 HTTP/3。本页面涵盖所有与 HTTPS 相关的配置。

### 自动证书（Let's Encrypt）

WAF 使用 `instant-acme` 库从 Let's Encrypt 自动获取和续签 TLS 证书。当主机配置了 SSL 后，WAF 会：

1. 在端口 80 上响应 ACME HTTP-01 挑战
2. 从 Let's Encrypt 获取证书
3. 将证书存储在数据库中
4. 到期前自动续签

::: tip
要使自动证书正常工作，端口 80 必须从互联网可达，以便进行 ACME HTTP-01 挑战验证。
:::

### 手动证书

对于不适合自动 ACME 的环境，可以手动配置证书：

```toml
[http3]
cert_pem = "/etc/waf/tls/cert.pem"
key_pem  = "/etc/waf/tls/key.pem"
```

也可以通过管理界面上传证书：

1. 在侧边栏中点击 **SSL 证书**
2. 点击 **上传证书**
3. 提供证书链（PEM）和私钥（PEM）
4. 将证书关联到主机

或通过 API：

```bash
curl -X POST http://localhost:9527/api/certificates \
  -H "Authorization: Bearer $TOKEN" \
  -F "cert=@/path/to/cert.pem" \
  -F "key=@/path/to/key.pem" \
  -F "host=example.com"
```

### TLS 监听器

WAF 在配置的 TLS 地址上监听 HTTPS 流量：

```toml
[proxy]
listen_addr     = "0.0.0.0:80"      # HTTP
listen_addr_tls = "0.0.0.0:443"     # HTTPS
```

### HTTP/3（QUIC）

WAF 通过 Quinn QUIC 库支持 HTTP/3。在配置中启用：

```toml
[http3]
enabled     = true
listen_addr = "0.0.0.0:443"
cert_pem    = "/etc/waf/tls/cert.pem"
key_pem     = "/etc/waf/tls/key.pem"
```

::: warning
HTTP/3 需要有效的 TLS 证书。启用 `enabled = true` 时必须提供 cert 和 key 路径。HTTP/3 也支持 Let's Encrypt 自动证书。
:::

HTTP/3 在与 HTTPS 相同的端口（443）上通过 UDP 运行。支持 QUIC 的客户端会自动升级，其他客户端则回退到基于 TCP 的 HTTP/2 或 HTTP/1.1。

### 证书存储

所有证书（自动和手动）存储在 PostgreSQL 数据库中。`certificates` 表（迁移 `0003`）包含：

- 证书链（PEM）
- 私钥（使用 AES-256-GCM 加密）
- 域名
- 过期日期
- ACME 账户信息（用于自动续签）

::: info
私钥使用 AES-256-GCM 进行静态加密。加密密钥从配置派生。切勿在数据库中存储未加密的私钥。
:::

### Docker 中使用 HTTPS

在 Docker 中运行时，映射 443 端口用于 TLS 流量：

```yaml
# docker-compose.yml
services:
  waf:
    ports:
      - "80:80"
      - "443:443"
      - "9527:9527"
```

对于 HTTP/3，还需映射 UDP 端口：

```yaml
    ports:
      - "80:80"
      - "443:443/tcp"
      - "443:443/udp"  # HTTP/3 QUIC
      - "9527:9527"
```

### 最佳实践

1. **生产环境务必使用 HTTPS。** HTTP 应仅用于 ACME 挑战响应和重定向到 HTTPS。

2. **启用 HTTP/3** 为支持的客户端提供更快的连接建立和更好的弱网络性能。

3. **尽可能使用自动证书。** Let's Encrypt 证书免费、受所有浏览器信任，且 WAF 自动续签。

4. **限制管理 API 访问。** 管理 API 应仅从可信网络访问：

```toml
[security]
admin_ip_allowlist = ["10.0.0.0/8", "172.16.0.0/12"]
```

### 下一步

- [反向代理](#reverse-proxy) —— 后端路由和主机配置
- [网关概述](/zh/waf/gateway/) —— 响应缓存和隧道
- [集群模式](/zh/waf/cluster/) —— 多节点 TLS 和 mTLS 证书
