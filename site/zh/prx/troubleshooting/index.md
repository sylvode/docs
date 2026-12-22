---
title: 故障排除
description: PRX 常见问题和解决方案，包括诊断工具和 FAQ。
---
# 故障排除

本节涵盖运行 PRX 时遇到的常见问题及其解决方法。

## 快速诊断

运行内置的 doctor 命令进行全面健康检查：

```bash
prx doctor
```

检查项：

- 配置文件有效性
- 提供商连接和认证
- 系统依赖
- 磁盘空间和权限
- 活跃守护进程状态

## 常见问题

### 守护进程无法启动

**症状**：`prx daemon` 立即退出或无法绑定端口。

**解决方案**：
- 检查是否有另一个实例在运行：`prx daemon status`
- 验证端口可用：`ss -tlnp | grep 3120`
- 查看日志：`prx daemon logs`
- 验证配置：`prx config check`

### 提供商认证失败

**症状**："Unauthorized" 或 "Invalid API key" 错误。

**解决方案**：
- 验证 API 密钥：`prx auth status`
- 重新认证：`prx auth login <provider>`
- 检查环境变量：`env | grep API_KEY`

### 高内存使用

**症状**：PRX 进程消耗过多内存。

**解决方案**：
- 减少并发会话：设置 `[agent.limits] max_concurrent_sessions`
- 启用记忆维护：`prx memory compact`
- 检查长时间运行的会话：`prx session list`

### 工具执行挂起

**症状**：Agent 在工具执行期间卡住。

**解决方案**：
- 检查沙箱配置
- 验证工具依赖已安装
- 设置超时：`[agent] session_timeout_secs = 300`
- 取消会话：`prx session cancel <id>`

## 获取帮助

- 查看[诊断](#diagnostics)页面了解详细诊断流程
- 在 GitHub 上提 issue：`https://github.com/sylvode/prx/issues`
- 加入社区 Discord 获取实时帮助

## 相关页面

- [诊断](#diagnostics)

---

## 诊断 {#diagnostics}

本页涵盖高级诊断流程，用于调查基本故障排除步骤无法解决的 PRX 问题。

### 诊断命令

#### prx doctor

全面健康检查：

```bash
prx doctor
```

输出包括：
- 配置验证结果
- 提供商连接测试
- 系统依赖检查
- 资源使用摘要

#### prx debug

启用 debug 级别日志以获取详细操作追踪：

```bash
PRX_LOG=debug prx daemon
```

或在配置中设置：

```toml
[observability]
log_level = "debug"
```

#### prx info

显示系统信息：

```bash
prx info
```

显示：
- PRX 版本和构建信息
- 操作系统和架构
- 已配置提供商及其状态
- 记忆后端类型和大小
- 插件数量和状态

### 日志分析

PRX 日志是结构化 JSON（当 `log_format = "json"` 时）。需要关注的关键字段：

| 字段 | 描述 |
|------|------|
| `level` | 日志级别（debug, info, warn, error） |
| `target` | Rust 模块路径 |
| `session_id` | 关联的会话 ID |
| `provider` | 涉及的 LLM 提供商 |
| `duration_ms` | 操作耗时 |
| `error` | 错误详情（如适用） |

### 网络诊断

测试提供商连接：

```bash
# 测试 Anthropic API
prx provider test anthropic

# 测试所有已配置的提供商
prx provider test --all

# 从沙箱内检查网络
prx sandbox test-network
```

### 性能分析

启用指标端点并使用 Prometheus/Grafana 进行性能分析：

```toml
[observability.metrics]
enabled = true
bind = "127.0.0.1:9090"
```

需要监控的关键指标：
- `prx_llm_request_duration_seconds` -- LLM 延迟
- `prx_sessions_active` -- 并发会话
- `prx_memory_usage_bytes` -- 内存消耗

### 相关页面

- [故障排除概览](/zh/prx/troubleshooting/)
- [可观测性](/zh/prx/observability/)
- [Prometheus 指标](/zh/prx/observability/#prometheus)
