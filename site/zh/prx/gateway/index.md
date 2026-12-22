---
title: 网关
description: PRX 网关层概览，提供 HTTP API、WebSocket 和 Webhook 接口。
---
# 网关

PRX 网关是面向网络的层，通过多种协议暴露 Agent 能力。它提供 HTTP REST API、用于实时流式传输的 WebSocket 连接，以及用于事件驱动集成的 Webhook 端点。

## 概述

网关作为 PRX 守护进程的一部分运行，处理：

- **HTTP API** -- 用于会话管理、工具执行和配置的 RESTful 端点
- **WebSocket** -- 用于实时 Agent 交互的双向流
- **Webhook** -- 用于集成的出站事件通知
- **中间件** -- 认证、速率限制、CORS 和请求日志

## 架构

```
┌─────────────────────────────────┐
│             网关                 │
│  ┌──────────┐  ┌─────────────┐  │
│  │ HTTP API │  │  WebSocket  │  │
│  └────┬─────┘  └──────┬──────┘  │
│       │               │         │
│  ┌────┴───────────────┴──────┐  │
│  │        中间件栈            │  │
│  └────────────┬──────────────┘  │
│               │                  │
│  ┌────────────┴──────────────┐  │
│  │       Agent 运行时         │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘
```

## 配置

```toml
[gateway]
bind = "127.0.0.1:3120"
tls_cert = ""
tls_key = ""

[gateway.cors]
allowed_origins = ["*"]
allowed_methods = ["GET", "POST", "PUT", "DELETE"]
```

## 相关页面

- [HTTP API](#http-api)
- [WebSocket](#websocket)
- [Webhook](#webhooks)
- [中间件](#middleware)

---

## HTTP API {#http-api}

PRX 网关暴露 RESTful HTTP API，用于管理 Agent 会话、发送消息和查询系统状态。

### 基础 URL

默认情况下，API 可在 `http://127.0.0.1:3120/api/v1` 访问。

### 端点

#### 会话

| 方法 | 路径 | 描述 |
|------|------|------|
| `POST` | `/sessions` | 创建新的 Agent 会话 |
| `GET` | `/sessions` | 列出活跃会话 |
| `GET` | `/sessions/:id` | 获取会话详情 |
| `DELETE` | `/sessions/:id` | 终止会话 |

#### 消息

| 方法 | 路径 | 描述 |
|------|------|------|
| `POST` | `/sessions/:id/messages` | 向 Agent 发送消息 |
| `GET` | `/sessions/:id/messages` | 获取消息历史 |

#### 系统

| 方法 | 路径 | 描述 |
|------|------|------|
| `GET` | `/health` | 健康检查 |
| `GET` | `/info` | 系统信息 |
| `GET` | `/metrics` | Prometheus 指标 |

### 认证

API 请求需要 Bearer Token：

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3120/api/v1/sessions
```

### 相关页面

- [网关概览](/zh/prx/gateway/)
- [WebSocket](#websocket)
- [中间件](#middleware)

---

## WebSocket {#websocket}

PRX 网关提供 WebSocket 端点，用于与 Agent 会话进行实时双向通信。这支持流式响应、实时工具执行更新和交互式对话。

### 连接

连接到 WebSocket 端点：

```
ws://127.0.0.1:3120/ws/sessions/:id
```

### 消息协议

消息以带 `type` 字段的 JSON 对象交换：

#### 客户端到服务端

- `message` -- 发送用户消息
- `cancel` -- 取消当前 Agent 操作
- `ping` -- 保活心跳

#### 服务端到客户端

- `token` -- 流式响应 token
- `tool_call` -- Agent 正在调用工具
- `tool_result` -- 工具执行完成
- `done` -- Agent 响应完成
- `error` -- 发生错误
- `pong` -- 保活响应

### 配置

```toml
[gateway.websocket]
max_connections = 100
ping_interval_secs = 30
max_message_size_kb = 1024
```

### 相关页面

- [网关概览](/zh/prx/gateway/)
- [HTTP API](#http-api)

---

## Webhook {#webhooks}

PRX 支持出站 Webhook，在 Agent 事件发生时通知外部服务。Webhook 支持与 CI/CD 系统、监控工具和自定义工作流的集成。

### 概述

配置后，PRX 在特定事件发生时向注册的 Webhook URL 发送 HTTP POST 请求：

- **session.created** -- 新的 Agent 会话已启动
- **session.completed** -- Agent 会话已完成
- **tool.executed** -- 工具已调用并完成
- **error.occurred** -- 遇到错误

### 配置

```toml
[[gateway.webhooks]]
url = "https://example.com/webhook"
secret = "your-webhook-secret"
events = ["session.completed", "error.occurred"]
timeout_secs = 10
max_retries = 3
```

### 负载格式

Webhook 负载是带有标准字段的 JSON 对象：

```json
{
  "event": "session.completed",
  "timestamp": "2026-03-21T10:00:00Z",
  "data": { }
}
```

### 签名验证

每个 Webhook 请求包含 `X-PRX-Signature` 头，其中包含使用配置密钥对负载的 HMAC-SHA256 签名。

### 相关页面

- [网关概览](/zh/prx/gateway/)
- [HTTP API](#http-api)

---

## 中间件 {#middleware}

PRX 网关使用可组合的中间件栈处理横切关注点，如认证、速率限制、CORS 和请求日志。

### 中间件栈

请求按顺序通过中间件栈：

1. **请求日志** -- 记录传入请求及耗时
2. **CORS** -- 处理跨域资源共享头
3. **认证** -- 验证 Bearer Token 或 API Key
4. **速率限制** -- 强制执行每客户端的请求限制
5. **请求路由** -- 分发到相应的处理器

### 认证中间件

```toml
[gateway.auth]
enabled = true
method = "bearer"  # "bearer" | "api_key" | "none"
token_secret = "your-secret-key"
```

### 速率限制

```toml
[gateway.rate_limit]
enabled = true
requests_per_minute = 60
burst_size = 10
```

### CORS

```toml
[gateway.cors]
allowed_origins = ["https://app.example.com"]
allowed_methods = ["GET", "POST", "PUT", "DELETE"]
allowed_headers = ["Authorization", "Content-Type"]
max_age_secs = 86400
```

### 请求日志

所有 API 请求记录方法、路径、状态码和响应时间。日志级别可配置：

```toml
[gateway.logging]
level = "info"  # "debug" | "info" | "warn" | "error"
format = "json"  # "json" | "pretty"
```

### 相关页面

- [网关概览](/zh/prx/gateway/)
- [HTTP API](#http-api)
- [安全](/zh/prx/security/)
