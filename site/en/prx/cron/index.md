---
title: Cron System
description: Overview of the PRX cron system for scheduled task execution and heartbeat monitoring.
---
# Cron System

The PRX cron system provides scheduled task execution for the daemon. It handles recurring maintenance tasks, heartbeat monitoring, and user-defined scheduled jobs.

## Overview

The cron system runs as part of the PRX daemon and manages:

- **Heartbeat** -- periodic health checks and status reporting
- **Maintenance tasks** -- memory hygiene, log rotation, cache cleanup
- **User tasks** -- custom scheduled agent actions

## Architecture

```
┌─────────────────────────┐
│     Cron Scheduler       │
│                          │
│  ┌────────────────────┐  │
│  │  Heartbeat (30s)   │  │
│  ├────────────────────┤  │
│  │  Memory Hygiene    │  │
│  ├────────────────────┤  │
│  │  Log Rotation      │  │
│  ├────────────────────┤  │
│  │  User Tasks        │  │
│  └────────────────────┘  │
└─────────────────────────┘
```

## Configuration

```toml
[cron]
enabled = true
timezone = "UTC"

[[cron.tasks]]
name = "daily-report"
schedule = "0 9 * * *"  # cron expression
action = "agent"
prompt = "Generate a daily summary report"
```

## Related Pages

- [Heartbeat](#heartbeat)
- [Built-in Tasks](#tasks)

---

## Heartbeat {#heartbeat}

The heartbeat is a periodic health check that monitors the PRX daemon's operational status. It runs at a configurable interval (default: 30 seconds) and reports system health.

### What It Checks

- **Daemon process** -- is the daemon responsive
- **Provider connectivity** -- can the configured LLM providers be reached
- **Memory usage** -- is memory consumption within limits
- **Disk space** -- is sufficient disk space available for data storage
- **Active sessions** -- count and status of running agent sessions

### Health Status

The heartbeat publishes status through:

- Log entries at debug level
- The `/health` API endpoint
- Prometheus metrics (when enabled)
- Optional external health check URL

### Configuration

```toml
[cron.heartbeat]
interval_secs = 30
check_providers = true
check_disk_space = true
disk_space_threshold_mb = 100
external_health_url = ""  # optional: POST status to external URL
```

### Related Pages

- [Cron System Overview](/en/prx/cron/)
- [Observability](/en/prx/observability/)
- [Prometheus Metrics](/en/prx/observability/#prometheus)

---

## Built-in Tasks {#tasks}

PRX includes several built-in cron tasks that handle routine maintenance. These tasks run automatically when the cron system is enabled.

### Task Reference

| Task | Default Schedule | Description |
|------|-----------------|-------------|
| `heartbeat` | Every 30s | System health check |
| `memory-hygiene` | Daily at 3:00 | Compact and prune memory entries |
| `log-rotation` | Daily at 0:00 | Rotate and compress old log files |
| `cache-cleanup` | Hourly | Remove expired cache entries |
| `metrics-export` | Every 5m | Export metrics to configured backends |
| `signature-update` | Every 6h | Update threat signatures (if SD integration enabled) |

### Configuration

Each built-in task can be individually enabled/disabled and rescheduled:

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

### Custom Tasks

In addition to built-in tasks, you can define custom agent tasks that execute a prompt on a schedule:

```toml
[[cron.tasks]]
name = "weekly-cleanup"
schedule = "0 2 * * 0"  # Sundays at 2:00 AM
action = "agent"
prompt = "Review and archive old conversation logs"
timeout_secs = 300
```

### Related Pages

- [Cron System Overview](/en/prx/cron/)
- [Heartbeat](#heartbeat)
- [Memory Hygiene](/en/prx/memory/retrieval#hygiene)
