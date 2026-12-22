---
title: 远程节点
description: PRX 远程节点系统概览，用于跨机器的分布式 Agent 执行。
---
# 远程节点

PRX 通过远程节点支持分布式 Agent 执行。节点是运行在独立机器上的 PRX 实例，可以与控制器配对进行委派任务执行。

## 概述

节点系统支持：

- **分布式执行** -- 在远程机器上运行 Agent 任务
- **专用环境** -- 具有 GPU 访问、特定工具或网络位置的节点
- **负载分配** -- 将 Agent 工作负载分布到多台机器
- **无头运行** -- 节点作为守护进程运行，无需本地用户界面

## 架构

```
┌──────────────┐         ┌──────────────┐
│    控制器    │◄──────► │   节点 A     │
│  （主要）    │         │  （GPU 主机）│
│              │         └──────────────┘
│              │         ┌──────────────┐
│              │◄──────► │   节点 B     │
│              │         │  （预发布）  │
└──────────────┘         └──────────────┘
```

## 配置

```toml
[node]
mode = "controller"  # "controller" | "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"  # "static" | "mdns"
peers = ["192.168.1.101:3121"]
```

## 相关页面

- [节点配对](#pairing)
- [通信协议](#protocol)
- [安全配对](/zh/prx/security/policy-engine#pairing)

---

## 节点配对 {#pairing}

在节点接收控制器的任务之前，它们必须进行配对。配对通过加密身份验证建立相互信任。

### 配对流程

1. 以配对模式启动节点：`prx node pair`
2. 节点显示配对码（6 位 PIN）
3. 在控制器上发起配对：`prx pair add --address <node-ip>:3121`
4. 按提示输入配对码
5. 双方交换并验证 Ed25519 公钥

### 配置

```toml
[node.pairing]
auto_accept = false
pairing_timeout_secs = 120
max_paired_controllers = 3
```

### 管理节点

```bash
# 在控制器上
prx node list              # 列出配对节点
prx node status <node-id>  # 检查节点状态
prx node unpair <node-id>  # 移除节点配对

# 在节点上
prx node pair              # 进入配对模式
prx node info              # 显示节点身份
```

### 相关页面

- [节点概览](/zh/prx/nodes/)
- [通信协议](#protocol)
- [设备配对](/zh/prx/security/policy-engine#pairing)

---

## 节点通信协议 {#protocol}

PRX 节点使用基于 TCP 的加密认证协议进行通信。本页描述线路格式和消息类型。

### 传输层

- **协议**：TCP + TLS 1.3（通过配对密钥的双向认证）
- **序列化**：长度前缀的 MessagePack 帧
- **压缩**：可选 LZ4 帧压缩

### 消息类型

| 类型 | 方向 | 描述 |
|------|------|------|
| `TaskRequest` | 控制器 -> 节点 | 分配任务给节点 |
| `TaskResult` | 节点 -> 控制器 | 返回任务执行结果 |
| `StatusQuery` | 控制器 -> 节点 | 请求节点状态 |
| `StatusReport` | 节点 -> 控制器 | 报告节点健康和容量 |
| `Heartbeat` | 双向 | 保活和延迟测量 |
| `Cancel` | 控制器 -> 节点 | 取消运行中的任务 |

### 配置

```toml
[node.protocol]
tls_version = "1.3"
compression = "lz4"  # "lz4" | "none"
max_frame_size_kb = 4096
heartbeat_interval_secs = 15
connection_timeout_secs = 10
```

### 连接生命周期

1. **连接** -- 建立 TCP 连接
2. **TLS 握手** -- 使用配对密钥的双向认证
3. **协议协商** -- 确认版本和压缩方式
4. **活跃** -- 交换消息
5. **优雅关闭** -- 发送断开消息并关闭

### 相关页面

- [节点概览](/zh/prx/nodes/)
- [节点配对](#pairing)
