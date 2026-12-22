---
title: Systeme Cron
description: Apercu du systeme cron de PRX pour l'execution de taches planifiees et la surveillance par heartbeat.
---
# Systeme Cron

Le systeme cron de PRX fournit l'execution de taches planifiees pour le daemon. Il gere les taches de maintenance recurrentes, la surveillance par heartbeat et les taches planifiees definies par l'utilisateur.

## Apercu

Le systeme cron s'execute dans le cadre du daemon PRX et gere :

- **Heartbeat** -- verifications de sante periodiques et rapports d'etat
- **Taches de maintenance** -- hygiene de la memoire, rotation des journaux, nettoyage du cache
- **Taches utilisateur** -- actions planifiees personnalisees de l'agent

## Architecture

```
┌─────────────────────────────┐
│    Planificateur Cron        │
│                              │
│  ┌────────────────────────┐  │
│  │  Heartbeat (30s)       │  │
│  ├────────────────────────┤  │
│  │  Hygiene memoire       │  │
│  ├────────────────────────┤  │
│  │  Rotation des journaux │  │
│  ├────────────────────────┤  │
│  │  Taches utilisateur    │  │
│  └────────────────────────┘  │
└─────────────────────────────┘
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

## Pages associees

- [Heartbeat](#heartbeat)
- [Taches integrees](#tasks)

---

## Heartbeat {#heartbeat}

The heartbeat is a periodic health check qui surveille the PRX daemon's operational status. It runs at a configurable interval (par defaut : 30 seconds) and reports system health.

### What It Checks

- **Daemon process** -- is le daemon responsive
- **Provider connectivity** -- can the configured LLM fournisseurs be reached
- **Memory usage** -- is memory consumption within limits
- **Disk space** -- is sufficient disk space available for data storage
- **Active sessions** -- count and status of running session d'agents

### Health Status

The heartbeat publishes status through:

- Log entries at debug level
- The `/health` API endpoint
- Prometheus metrics (lorsqu'active)
- Optionnel external health check URL

### Configuration

```toml
[cron.heartbeat]
interval_secs = 30
check_providers = true
check_disk_space = true
disk_space_threshold_mb = 100
external_health_url = ""  # optional: POST status to external URL
```

### Voir aussi Pages

- [Cron System Overview](/fr/prx/cron/)
- [Observability](/fr/prx/observability/)
- [Prometheus Metrics](/fr/prx/observability/#prometheus)

---

## Built-in Tasks {#tasks}

PRX inclut several built-in cron tasks that handle routine maintenance. These tasks run automatiquement lorsque le cron system est active.

### Task Reference

| Task | Defaut Schedule | Description |
|------|-----------------|-------------|
| `heartbeat` | Every 30s | System health check |
| `memory-hygiene` | Daily at 3:00 | Compact and prune memory entries |
| `log-rotation` | Daily at 0:00 | Rotate and compress old log files |
| `cache-cleanup` | Hourly | Remove expired cache entries |
| `metrics-export` | Every 5m | Export metrics pour configurerd backends |
| `signature-update` | Every 6h | Update threat signatures (if SD integration enabled) |

### Configuration

Each built-in task peut etre individually enabled/disabled and rescheduled:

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

En plus de built-in tasks, you can define custom agent tasks that execute a prompt sur un schedule:

```toml
[[cron.tasks]]
name = "weekly-cleanup"
schedule = "0 2 * * 0"  # Sundays at 2:00 AM
action = "agent"
prompt = "Review and archive old conversation logs"
timeout_secs = 300
```

### Voir aussi Pages

- [Cron System Overview](/fr/prx/cron/)
- [Heartbeat](#heartbeat)
- [Memory Hygiene](/fr/prx/memory/retrieval#hygiene)
