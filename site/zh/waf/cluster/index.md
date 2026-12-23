---
title: 集群模式概述
description: WAF 集群模式用于水平扩展。基于 QUIC 的节点间通信、Raft 风格领导者选举、规则/配置自动同步和 mTLS 证书管理。
---
# 集群模式

WAF 支持多节点集群部署，实现水平扩展和高可用。集群模式使用基于 QUIC 的节点间通信、Raft 风格的领导者选举，以及规则、配置和安全事件在所有节点间的自动同步。

::: info
集群模式完全是可选的。默认情况下，WAF 以单机模式运行，没有任何集群开销。通过在配置文件中添加 `[cluster]` 节来启用。
:::

## 架构

WAF 集群由一个 **主节点（main）** 和一个或多个 **工作节点（worker）** 组成：

```mermaid
graph TB
    subgraph Cluster["WAF 集群"]
        MAIN["主节点（node-a）<br/>领导者选举 + 配置源"]
        WORKER1["工作节点（node-b）<br/>流量处理"]
        WORKER2["工作节点（node-c）<br/>流量处理"]
    end

    DB["PostgreSQL<br/>（共享或复制）"]

    MAIN <-->|QUIC + mTLS| WORKER1
    MAIN <-->|QUIC + mTLS| WORKER2
    MAIN --> DB
    WORKER1 --> DB
    WORKER2 --> DB
```

### 节点角色

| 角色 | 说明 |
|------|------|
| `main` | 持有权威配置和规则集。向工作节点推送更新。参与领导者选举。 |
| `worker` | 处理流量并应用 WAF 流水线。从主节点接收配置和规则更新。将安全事件推送回主节点。 |
| `auto` | 参与 Raft 风格的领导者选举。任何节点都可以成为主节点。 |

## 同步内容

| 数据 | 方向 | 间隔 |
|------|------|------|
| 规则 | 主节点到工作节点 | 每 10 秒（可配置） |
| 配置 | 主节点到工作节点 | 每 30 秒（可配置） |
| 安全事件 | 工作节点到主节点 | 每 5 秒或 100 条事件（以先到达者为准） |
| 统计数据 | 工作节点到主节点 | 每 10 秒 |

## 节点间通信

所有集群通信使用 QUIC（通过 Quinn）在 UDP 上进行，并启用双向 TLS（mTLS）：

- **端口：** `16851`（默认）
- **加密：** mTLS，支持自动生成或预配置证书
- **协议：** QUIC 流上的自定义二进制协议
- **连接：** 持久连接，自动重连

## 领导者选举

当配置 `role = "auto"` 时，节点使用 Raft 风格的选举协议：

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `timeout_min_ms` | `150` | 最小选举超时（随机范围） |
| `timeout_max_ms` | `300` | 最大选举超时（随机范围） |
| `heartbeat_interval_ms` | `50` | 主节点到工作节点的心跳间隔 |
| `phi_suspect` | `8.0` | Phi 累积故障检测器的疑似阈值 |
| `phi_dead` | `12.0` | Phi 累积故障检测器的死亡阈值 |

当主节点不可达时，工作节点在配置范围内的随机超时后发起选举。第一个获得多数票的节点成为新的主节点。

## 健康监控

集群健康检查器在每个节点上运行，监控对等节点的连接状态：

```toml
[cluster.health]
check_interval_secs   = 5    # 健康检查频率
max_missed_heartbeats = 3    # N 次未响应后标记为不健康
```

不健康的节点会被排除在集群外，直到恢复并重新同步。

## 证书管理

集群节点使用 mTLS 证书相互认证：

- **自动生成模式：** 主节点在首次启动时生成 CA 证书并签署节点证书。工作节点在加入过程中接收证书。
- **预配置模式：** 证书在离线状态下生成，启动前分发到每个节点。

```toml
[cluster.crypto]
ca_cert        = "/certs/cluster-ca.pem"
node_cert      = "/certs/node-a.pem"
node_key       = "/certs/node-a.key"
auto_generate  = true
ca_validity_days    = 3650   # 10 年
node_validity_days  = 365    # 1 年
renewal_before_days = 7      # 到期前 7 天自动续签
```

## 下一步

- [集群部署](#deployment) —— 分步多节点搭建指南
- [配置参考](/zh/waf/configuration/#reference) —— 所有集群配置项
- [故障排除](/zh/waf/troubleshooting/) —— 常见集群问题

---

## 集群部署 {#deployment}

本指南逐步介绍如何部署一个三节点 WAF 集群：一个主节点和两个工作节点。

### 前置要求

- 三台服务器（或 Docker 主机），网络连通 UDP 端口 `16851`
- 所有节点均可访问 PostgreSQL 16+（共享或复制）
- 每个节点已安装 WAF 二进制（或可用 Docker 镜像）

### 第 1 步：生成集群证书

使用 cert-init 容器或手动使用 OpenSSL 生成 CA 和节点证书。

**使用 Docker Compose（推荐）：**

仓库包含 `docker-compose.cluster.yml` 文件，可自动处理证书生成：

```bash
# 生成证书
docker compose -f docker-compose.cluster.yml run --rm cert-init
```

这将在共享卷中创建证书：

```
cluster_certs/
├── cluster-ca.pem      # CA 证书
├── cluster-ca.key      # CA 私钥（仅主节点）
├── node-a.pem          # 主节点证书
├── node-a.key          # 主节点私钥
├── node-b.pem          # 工作节点 B 证书
├── node-b.key          # 工作节点 B 私钥
├── node-c.pem          # 工作节点 C 证书
└── node-c.key          # 工作节点 C 私钥
```

**使用 auto_generate：**

或者在主节点上设置 `auto_generate = true`。工作节点将在加入过程中接收证书：

```toml
[cluster.crypto]
auto_generate = true
```

### 第 2 步：配置主节点

创建 `configs/cluster-node-a.toml`：

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-a"
role        = "main"
listen_addr = "0.0.0.0:16851"
seeds       = []                # 主节点没有种子节点

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
ca_key    = "/certs/cluster-ca.key"   # 主节点持有 CA 密钥
node_cert = "/certs/node-a.pem"
node_key  = "/certs/node-a.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5
stats_interval_secs        = 10
events_queue_size          = 10000

[cluster.election]
timeout_min_ms        = 150
timeout_max_ms        = 300
heartbeat_interval_ms = 50

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### 第 3 步：配置工作节点

创建 `configs/cluster-node-b.toml`（节点 C 类似）：

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-b"
role        = "worker"
listen_addr = "0.0.0.0:16851"
seeds       = ["node-a:16851"]    # 指向主节点

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
node_cert = "/certs/node-b.pem"
node_key  = "/certs/node-b.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### 第 4 步：启动集群

**使用 Docker Compose：**

```bash
docker compose -f docker-compose.cluster.yml up -d
```

**手动启动：**

按顺序启动：先数据库，然后主节点，最后工作节点：

```bash
# 在每个节点上
prx-waf -c /etc/waf/config.toml run
```

### 第 5 步：验证集群

从任意节点检查集群状态：

```bash
# 通过管理界面 — 导航到集群仪表板

# 通过 API
curl -H "Authorization: Bearer $TOKEN" http://node-a:9527/api/cluster/status
```

预期响应：

```json
{
  "cluster_enabled": true,
  "node_id": "node-a",
  "role": "main",
  "peers": [
    {"node_id": "node-b", "role": "worker", "status": "healthy"},
    {"node_id": "node-c", "role": "worker", "status": "healthy"}
  ],
  "sync": {
    "last_rule_sync": "2026-03-21T10:00:00Z",
    "last_config_sync": "2026-03-21T10:00:00Z"
  }
}
```

### 负载均衡器集成

在集群前放置外部负载均衡器（如 HAProxy、Nginx 或云 LB），将客户端流量分发到所有节点：

```
                    ┌──── node-a（主节点）  :80/:443
客户端 → LB ────────┼──── node-b（工作节点）:80/:443
                    └──── node-c（工作节点）:80/:443
```

每个节点独立通过 WAF 流水线处理流量。主节点也是流量处理节点 —— 它不仅限于协调职责。

::: tip
使用 `/health` 端点进行负载均衡器健康检查：
```
GET http://node-a/health → 200 OK
```
:::

### 扩展集群

添加新的工作节点：

1. 为新节点生成证书（或使用 `auto_generate`）
2. 配置新节点的 `seeds = ["node-a:16851"]`
3. 启动节点 —— 它会自动加入集群并同步

移除节点只需停止它。集群健康检查器会检测到离开并将其排除在同步之外。

### 下一步

- [集群模式概述](/zh/waf/cluster/) —— 架构和同步详情
- [配置参考](/zh/waf/configuration/#reference) —— 所有集群配置项
- [故障排除](/zh/waf/troubleshooting/) —— 常见集群部署问题
