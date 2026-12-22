---
title: نظام Cron
description: نظرة عامة على نظام cron في PRX لتنفيذ المهام المجدولة ومراقبة نبضة الحياة.
---
# نظام Cron

يوفر نظام cron في PRX تنفيذ المهام المجدولة للـ daemon. ويتعامل مع مهام الصيانة المتكررة، ومراقبة نبضة الحياة، والوظائف المجدولة المعرفة من المستخدم.

## نظرة عامة

يعمل نظام cron كجزء من PRX daemon ويدير:

- **نبضة الحياة** -- فحوصات صحة دورية وإبلاغ بالحالة
- **مهام الصيانة** -- نظافة الذاكرة، وتدوير السجلات، وتنظيف الذاكرة المؤقتة
- **مهام المستخدم** -- إجراءات وكيل مجدولة مخصصة

## البنية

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

## الإعدادات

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

## صفحات ذات صلة

- [نبضة الحياة](#heartbeat)
- [المهام المدمجة](#tasks)

---

## نبضة الحياة {#heartbeat}

نبضة الحياة هي فحص صحة دوري يراقب الحالة التشغيلية لخدمة PRX daemon. تعمل على فاصل زمني قابل للإعداد (الافتراضي: 30 ثانية) وتبلّغ عن صحة النظام.

### ما الذي يتم فحصه

- **عملية daemon** -- هل daemon يستجيب
- **اتصال المزوّدين** -- هل يمكن الوصول إلى مزوّدي LLM المُعدّين
- **استخدام الذاكرة** -- هل استهلاك الذاكرة ضمن الحدود
- **مساحة القرص** -- هل تتوفر مساحة قرص كافية لتخزين البيانات
- **الجلسات النشطة** -- عدد جلسات الوكيل العاملة وحالتها

### حالة الصحة

تنشر نبضة الحياة الحالة عبر:

- سجلات على مستوى debug
- نقطة نهاية API ‏`/health`
- مقاييس Prometheus (عند التمكين)
- عنوان URL خارجي اختياري لفحص الصحة

### الإعدادات

```toml
[cron.heartbeat]
interval_secs = 30
check_providers = true
check_disk_space = true
disk_space_threshold_mb = 100
external_health_url = ""  # optional: POST status to external URL
```

### صفحات ذات صلة

- [نظرة عامة على نظام Cron](/ar/prx/cron/)
- [القابلية للملاحظة](/ar/prx/observability/)
- [مقاييس Prometheus](/ar/prx/observability/#prometheus)

---

## المهام المدمجة {#tasks}

يتضمن PRX عدة مهام cron مدمجة تتعامل مع الصيانة الروتينية. تعمل هذه المهام تلقائيًا عند تمكين نظام cron.

### مرجع المهام

| Task | Default Schedule | Description |
|------|-----------------|-------------|
| `heartbeat` | Every 30s | System health check |
| `memory-hygiene` | Daily at 3:00 | Compact and prune memory entries |
| `log-rotation` | Daily at 0:00 | Rotate and compress old log files |
| `cache-cleanup` | Hourly | Remove expired cache entries |
| `metrics-export` | Every 5m | Export metrics to configured backends |
| `signature-update` | Every 6h | Update threat signatures (if SD integration enabled) |

### الإعدادات

يمكن تمكين/تعطيل كل مهمة مدمجة وإعادة جدولة كل منها بشكل مستقل:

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

### المهام المخصصة

بالإضافة إلى المهام المدمجة، يمكنك تعريف مهام وكيل مخصصة تنفذ prompt وفق جدول:

```toml
[[cron.tasks]]
name = "weekly-cleanup"
schedule = "0 2 * * 0"  # Sundays at 2:00 AM
action = "agent"
prompt = "Review and archive old conversation logs"
timeout_secs = 300
```

### صفحات ذات صلة

- [نظرة عامة على نظام Cron](/ar/prx/cron/)
- [نبضة الحياة](#heartbeat)
- [نظافة الذاكرة](/ar/prx/memory/retrieval#hygiene)
