---
title: 定时任务系统
description: PRX 定时任务系统概览，用于计划任务执行和心跳监控。
---
# 定时任务系统

PRX 定时任务系统为守护进程提供计划任务执行。它处理周期性维护任务、心跳监控和用户自定义的计划任务。

## 概述

定时任务系统作为 PRX 守护进程的一部分运行，管理：

- **心跳** -- 定期健康检查和状态报告
- **维护任务** -- 记忆维护、日志轮转、缓存清理
- **用户任务** -- 自定义的计划 Agent 操作

## 架构

```
┌─────────────────────────┐
│      定时调度器           │
│                          │
│  ┌────────────────────┐  │
│  │  心跳 (30s)        │  │
│  ├────────────────────┤  │
│  │  记忆维护          │  │
│  ├────────────────────┤  │
│  │  日志轮转          │  │
│  ├────────────────────┤  │
│  │  用户任务          │  │
│  └────────────────────┘  │
└─────────────────────────┘
```

## 配置

```toml
[cron]
enabled = true
timezone = "UTC"

[[cron.tasks]]
name = "daily-report"
schedule = "0 9 * * *"  # cron 表达式
action = "agent"
prompt = "生成每日摘要报告"
```

## 相关页面

- [心跳](#heartbeat)
- [内置任务](#tasks)

---

## 心跳 {#heartbeat}

心跳是监控 PRX 守护进程运行状态的定期健康检查。它以可配置的间隔（默认：30 秒）运行并报告系统健康状况。

### 检查内容

- **守护进程** -- 守护进程是否响应
- **提供商连接** -- 配置的 LLM 提供商是否可达
- **内存使用** -- 内存消耗是否在限制范围内
- **磁盘空间** -- 数据存储是否有足够的磁盘空间
- **活跃会话** -- 运行中的 Agent 会话计数和状态

### 健康状态

心跳通过以下方式发布状态：

- Debug 级别的日志条目
- `/health` API 端点
- Prometheus 指标（启用时）
- 可选的外部健康检查 URL

### 配置

```toml
[cron.heartbeat]
interval_secs = 30
check_providers = true
check_disk_space = true
disk_space_threshold_mb = 100
external_health_url = ""  # 可选：向外部 URL POST 状态
```

### 相关页面

- [定时任务系统概览](/zh/prx/cron/)
- [可观测性](/zh/prx/observability/)
- [Prometheus 指标](/zh/prx/observability/#prometheus)

---

## 内置任务 {#tasks}

PRX 包含多个内置定时任务，处理常规维护。启用定时任务系统后，这些任务会自动运行。

### 任务参考

| 任务 | 默认计划 | 描述 |
|------|---------|------|
| `heartbeat` | 每 30 秒 | 系统健康检查 |
| `memory-hygiene` | 每天 3:00 | 压缩和清理记忆条目 |
| `log-rotation` | 每天 0:00 | 轮转和压缩旧日志文件 |
| `cache-cleanup` | 每小时 | 移除过期缓存条目 |
| `metrics-export` | 每 5 分钟 | 导出指标到配置的后端 |
| `signature-update` | 每 6 小时 | 更新威胁签名（SD 集成启用时） |

### 配置

每个内置任务可以单独启用/禁用和重新调度：

```toml
[cron.builtin.memory_hygiene]
enabled = true
schedule = "0 3 * * *"

[cron.builtin.log_rotation]
enabled = true
schedule = "0 0 * * *"
max_log_age_days = 30

[cron.builtin.cache_cleanup]
enabled = true
schedule = "0 * * * *"
```

### 自定义任务

除了内置任务外，你还可以定义自定义 Agent 任务，按计划执行提示词：

```toml
[[cron.tasks]]
name = "weekly-cleanup"
schedule = "0 2 * * 0"  # 每周日凌晨 2:00
action = "agent"
prompt = "审查并归档旧对话日志"
timeout_secs = 300
```

### 相关页面

- [定时任务系统概览](/zh/prx/cron/)
- [心跳](#heartbeat)
- [记忆维护](/zh/prx/memory/retrieval#hygiene)
