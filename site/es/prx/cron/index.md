---
title: Sistema cron
description: Vision general del sistema cron de PRX para ejecucion de tareas programadas y monitoreo de heartbeat.
---
# Sistema cron

El sistema cron de PRX proporciona ejecucion de tareas programadas para el daemon. Maneja tareas de mantenimiento recurrentes, monitoreo de heartbeat y tareas programadas definidas por el usuario.

## Vision general

El sistema cron se ejecuta como parte del daemon de PRX y gestiona:

- **Heartbeat** -- verificaciones periodicas de salud e informes de estado
- **Tareas de mantenimiento** -- higiene de memoria, rotacion de logs, limpieza de cache
- **Tareas de usuario** -- acciones programadas personalizadas del agente

## Arquitectura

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

## Configuracion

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

## Paginas relacionadas

- [Heartbeat](#heartbeat)
- [Tareas integradas](#tasks)

---

## Heartbeat {#heartbeat}

El heartbeat es una verificacion periodica de salud que monitorea el estado operativo del daemon de PRX. Se ejecuta a un intervalo configurable (por defecto: 30 segundos) e informa sobre la salud del sistema.

### Que verifica

- **Proceso daemon** -- si el daemon esta respondiendo
- **Conectividad de proveedores** -- si los proveedores LLM configurados son alcanzables
- **Uso de memoria** -- si el consumo de memoria esta dentro de los limites
- **Espacio en disco** -- si hay suficiente espacio en disco disponible para almacenamiento de datos
- **Sesiones activas** -- cantidad y estado de las sesiones de agente en ejecucion

### Estado de salud

El heartbeat publica el estado a traves de:

- Entradas de log a nivel debug
- El endpoint de API `/health`
- Metricas de Prometheus (cuando estan habilitadas)
- URL opcional de verificacion de salud externa

### Configuracion

```toml
[cron.heartbeat]
interval_secs = 30
check_providers = true
check_disk_space = true
disk_space_threshold_mb = 100
external_health_url = ""  # optional: POST status to external URL
```

### Paginas relacionadas

- [Vision general del sistema cron](/es/prx/cron/)
- [Observabilidad](/es/prx/observability/)
- [Metricas de Prometheus](/es/prx/observability/#prometheus)

---

## Tareas integradas {#tasks}

PRX incluye varias tareas cron integradas que manejan el mantenimiento rutinario. Estas tareas se ejecutan automaticamente cuando el sistema cron esta habilitado.

### Referencia de tareas

| Tarea | Programacion por defecto | Descripcion |
|-------|-------------------------|-------------|
| `heartbeat` | Cada 30s | Verificacion de salud del sistema |
| `memory-hygiene` | Diariamente a las 3:00 | Compactar y podar entradas de memoria |
| `log-rotation` | Diariamente a las 0:00 | Rotar y comprimir archivos de log antiguos |
| `cache-cleanup` | Cada hora | Eliminar entradas de cache expiradas |
| `metrics-export` | Cada 5m | Exportar metricas a los backends configurados |
| `signature-update` | Cada 6h | Actualizar firmas de amenazas (si la integracion SD esta habilitada) |

### Configuracion

Cada tarea integrada puede habilitarse/deshabilitarse individualmente y reprogramarse:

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

### Tareas personalizadas

Ademas de las tareas integradas, puedes definir tareas de agente personalizadas que ejecutan un prompt segun un horario:

```toml
[[cron.tasks]]
name = "weekly-cleanup"
schedule = "0 2 * * 0"  # Sundays at 2:00 AM
action = "agent"
prompt = "Review and archive old conversation logs"
timeout_secs = 300
```

### Paginas relacionadas

- [Vision general del sistema cron](/es/prx/cron/)
- [Heartbeat](#heartbeat)
- [Higiene de memoria](/es/prx/memory/retrieval#hygiene)
