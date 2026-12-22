---
title: محرك السياسات
description: محرك سياسات أمان تصريحي للتحكم في وصول الوكيل إلى الأدوات وتدفق البيانات في PRX.
---
# محرك السياسات

محرك السياسات هو نظام قواعد تصريحي يتحكم في الأدوات التي يمكن للوكيل استخدامها، والملفات التي يمكنه الوصول إليها، وطلبات الشبكة التي يمكنه تنفيذها. تُقيّم السياسات قبل كل استدعاء أداة.

## نظرة عامة

تُعرَّف السياسات كقواعد تحتوي على شروط وإجراءات:

- **قواعد السماح** -- تسمح صراحة بعمليات محددة
- **قواعد الرفض** -- تحظر صراحة عمليات محددة
- **الإجراء الافتراضي** -- يُطبّق عندما لا تطابق أي قاعدة (الرفض افتراضيًا)

## صيغة السياسة

```toml
[security.policy]
default_action = "deny"

[[security.policy.rules]]
name = "allow-read-workspace"
action = "allow"
tools = ["fs_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-dirs"
action = "deny"
tools = ["fs_read", "fs_write"]
paths = ["/etc/**", "/root/**", "**/.ssh/**"]

[[security.policy.rules]]
name = "allow-http-approved-domains"
action = "allow"
tools = ["http_request"]
domains = ["api.github.com", "api.openai.com"]
```

## تقييم القواعد

تُقيَّم القواعد بالترتيب. أول قاعدة مطابقة تحدد الإجراء. إذا لم تُطابق أي قاعدة، يُطبَّق الإجراء الافتراضي.

## السياسات المدمجة

يوفّر PRX سياسات افتراضية مناسبة تقوم بما يلي:

- حظر الوصول إلى أدلة النظام والملفات الحساسة
- طلب موافقة صريحة للعمليات التدميرية
- تحديد معدل طلبات الشبكة
- تسجيل جميع عمليات تنفيذ الأدوات لأغراض التدقيق

## صفحات ذات صلة

- [نظرة عامة على الأمان](/ar/prx/security/)
- [Sandbox](/ar/prx/security/#sandbox)
- [نموذج التهديد](/ar/prx/security/#threat-model)

---

## اقتران الأجهزة {#pairing}

يستخدم PRX نموذج اقتران الأجهزة لمصادقة مثيلات الوكيل وبناء الثقة بين العقد. يضمن الاقتران أن الأجهزة المصرح بها فقط يمكنها الاتصال بالوكيل والتحكم فيه.

### نظرة عامة

عملية الاقتران:

1. إنشاء هوية جهاز فريدة (زوج مفاتيح Ed25519)
2. تبادل المفاتيح العامة بين وحدة التحكم والوكيل
3. التحقق من الهوية عبر بروتوكول challenge-response
4. إنشاء قناة اتصال مشفرة

### تدفق الاقتران

```
Controller                    Agent
    │                           │
    │──── Pairing Request ─────►│
    │                           │
    │◄─── Challenge ───────────│
    │                           │
    │──── Signed Response ─────►│
    │                           │
    │◄─── Pairing Confirmed ───│
```

### الإعداد

```toml
[security.pairing]
require_pairing = true
max_paired_devices = 5
challenge_timeout_secs = 30
```

### إدارة الأجهزة المقترنة

```bash
prx pair list          # List paired devices
prx pair add           # Start pairing flow
prx pair remove <id>   # Remove a paired device
prx pair revoke-all    # Revoke all pairings
```

### صفحات ذات صلة

- [نظرة عامة على الأمان](/ar/prx/security/)
- [العقد](/ar/prx/nodes/)
- [إدارة الأسرار](/ar/prx/security/#secrets)

---

## سير عمل الموافقة {#approval}

عندما تُضبط سياسة أمان الأداة على `"supervised"`، يوقف PRX التنفيذ مؤقتًا وينتظر موافقة بشرية قبل تشغيل استدعاء الأداة. يوفّر ذلك طبقة أمان حرجة للعمليات عالية الخطورة، مثل أوامر shell، وعمليات كتابة الملفات، وطلبات الشبكة، أو أي إجراء قد تكون له عواقب غير قابلة للعكس.

### نظرة عامة

يقع سير عمل الموافقة بين حلقة الوكيل وتنفيذ الأدوات:

```
Agent Loop
    │
    ├── LLM emits tool call: shell("rm -rf /tmp/data")
    │
    ▼
┌───────────────────────────────────┐
│        Policy Engine              │
│                                   │
│  Tool: "shell"                    │
│  Policy: "supervised"             │
│  Action: REQUIRE APPROVAL         │
└───────────────┬───────────────────┘
                │
                ▼
┌───────────────────────────────────┐
│      Approval Request             │
│                                   │
│  Pending...                       │
│  ├── Notify supervisor            │
│  ├── Wait for response            │
│  └── Timeout after N seconds      │
└───────────────┬───────────────────┘
                │
         ┌──────┴──────┐
         │             │
    ┌────▼────┐   ┌────▼────┐
    │ Approved│   │ Denied  │
    │         │   │         │
    │ Execute │   │ Return  │
    │ tool    │   │ error   │
    └─────────┘   └─────────┘
```

### الإعداد

#### ضبط سياسات الأدوات

اضبط الأدوات التي تتطلب موافقة في `config.toml`:

```toml
[security.tool_policy]
# Default policy for all tools.
# "allow" -- execute immediately
# "deny" -- block execution entirely
# "supervised" -- require approval before execution
default = "allow"

# Per-tool policy overrides.
[security.tool_policy.tools]
shell = "supervised"
file_write = "supervised"
http_request = "supervised"
git_operations = "allow"
memory_store = "allow"
browser = "deny"

# Group-level policies.
[security.tool_policy.groups]
sessions = "allow"
automation = "supervised"
```

#### إعدادات الموافقة

```toml
[security.approval]
# How long to wait for a response before timing out (seconds).
timeout_secs = 300

# Action when approval times out: "deny" or "allow".
# "deny" is the safe default -- unanswered requests are rejected.
on_timeout = "deny"

# Notification channel for approval requests.
# The supervisor is notified through this channel.
notify_channel = "telegram"

# Supervisor user ID or identifier.
# Only this user can approve or deny requests.
supervisor_id = "admin"

# Auto-approve patterns: tool calls matching these patterns
# are approved automatically without human intervention.
# Use with caution.
[[security.approval.auto_approve]]
tool = "shell"
command_pattern = "^(ls|cat|head|tail|wc|grep|find|echo) "

[[security.approval.auto_approve]]
tool = "file_write"
path_pattern = "^/tmp/"
```

### تدفق الموافقة

#### الخطوة 1: التحقق من السياسة

عندما يصدر الوكيل استدعاء أداة، تقوم محرك السياسات بتقييمه:

1. فحص سياسة الأداة المحددة (`security.tool_policy.tools.<name>`)
2. إذا لم توجد سياسة للأداة، فحص سياسة المجموعة (`security.tool_policy.groups.<group>`)
3. إذا لم توجد سياسة للمجموعة، استخدام السياسة الافتراضية (`security.tool_policy.default`)

إذا كانت السياسة النهائية هي `"supervised"`، يتم تشغيل تدفق الموافقة.

#### الخطوة 2: التحقق من الموافقة التلقائية

قبل إخطار المشرف، يتحقق PRX مما إذا كان الطلب يطابق أي نمط `auto_approve`. تستخدم قواعد الموافقة التلقائية أنماط regex لمطابقة وسيطات الأداة:

| الحقل | الوصف |
|-------|-------|
| `tool` | اسم الأداة التي تنطبق عليها القاعدة |
| `command_pattern` | نمط Regex يُطابق أمر shell (لأداة `shell`) |
| `path_pattern` | نمط Regex يُطابق مسارات الملفات (لأداتي `file_write`, `file_read`) |
| `url_pattern` | نمط Regex يُطابق عناوين URL (لأداة `http_request`) |
| `args_pattern` | نمط Regex يُطابق وسيطات JSON كاملة |

إذا تم العثور على تطابق، يُوافق على الطلب تلقائيًا ويستمر التنفيذ فورًا. يفيد هذا مع الأوامر الآمنة للقراءة فقط التي قد تسبب إرهاقًا من كثرة طلبات الموافقة.

#### الخطوة 3: الإشعار

إذا لم تُطابق أي قاعدة موافقة تلقائية، ينشئ PRX طلب موافقة ويخطر المشرف:

```
[APPROVAL REQUIRED]

Tool: shell
Arguments: {"command": "rm -rf /tmp/data"}
Session: abc-123
Agent: default
Time: 2026-03-21 14:30:22 UTC

Reply with:
  /approve -- execute the tool call
  /deny -- reject the tool call
  /deny reason: <explanation> -- reject with reason
```

يتم إرسال الإشعار عبر `notify_channel` المضبوطة. القنوات المدعومة:

| القناة | طريقة الإشعار |
|--------|---------------|
| Telegram | رسالة إلى دردشة المشرف |
| Discord | رسالة خاصة إلى المشرف |
| Slack | رسالة خاصة إلى المشرف |
| CLI | مطالبة في الطرفية (stdin) |
| Email | بريد إلكتروني إلى العنوان المضبوط |
| Webhook | طلب HTTP POST إلى عنوان URL المضبوط |

#### الخطوة 4: الانتظار

تتوقف حلقة الوكيل مؤقتًا أثناء انتظار رد المشرف. خلال هذه الفترة:

- لا يمكن للوكيل تنفيذ أي أدوات (استدعاء الأداة الحالي يحجب التنفيذ)
- تستمر الجلسات الأخرى بالعمل بشكل مستقل
- يمتلك طلب الموافقة معرفًا فريدًا للتتبع

#### الخطوة 5: الحسم

يرد المشرف بأحد الخيارات التالية:

| الاستجابة | التأثير |
|-----------|---------|
| **Approve** | يُنفذ استدعاء الأداة بشكل طبيعي وتُعاد النتيجة إلى الوكيل |
| **Deny** | يُرفض استدعاء الأداة وتُعاد رسالة خطأ إلى الوكيل |
| **Deny with reason** | مثل الرفض، لكن يُضمَّن السبب في رسالة الخطأ ليتمكن الوكيل من التكيف |
| **Timeout** | يُطبَّق إجراء `on_timeout` (الافتراضي: deny) |

### دورة حياة الطلب

ينتقل كل طلب موافقة عبر هذه الحالات:

```
PENDING → APPROVED → EXECUTED
       → DENIED
       → TIMED_OUT
       → CANCELLED (if the session ends before resolution)
```

| الحالة | الوصف |
|--------|-------|
| `PENDING` | انتظار رد المشرف |
| `APPROVED` | وافق المشرف، وجارٍ تنفيذ الأداة |
| `EXECUTED` | اكتمل تنفيذ الأداة بعد الموافقة |
| `DENIED` | رفض المشرف الطلب صراحةً |
| `TIMED_OUT` | لا يوجد رد خلال `timeout_secs` |
| `CANCELLED` | انتهت الجلسة قبل الحسم |

### واجهات الموافقة

في وضع CLI، تظهر طلبات الموافقة كمطالبات طرفية تفاعلية تتضمن اسم الأداة والوسيطات ومستوى المخاطر. وللوصول البرمجي، يوفّر PRX واجهة REST API:

```bash
# List pending requests / approve / deny
curl http://localhost:8080/api/approvals?status=pending
curl -X POST http://localhost:8080/api/approvals/{id}/approve
curl -X POST http://localhost:8080/api/approvals/{id}/deny \
  -d '{"reason": "Not permitted"}'
```

### مسار التدقيق

تُسجَّل جميع قرارات الموافقة في سجل النشاط مع الحقول: `request_id`, `tool`, `arguments`, `session_id`, `decision`, `decided_by`, `decided_at`, `reason`, و`execution_result`. يمكن الوصول إليها عبر `prx audit approvals --last 50` أو تصديرها باستخدام `--format json`.

### ملاحظات أمنية

- **الرفض الافتراضي عند انتهاء المهلة** -- اضبط دائمًا `on_timeout = "deny"` في الإنتاج. السماح للطلبات غير المُجاب عليها بالاستمرار يلغي هدف الإشراف.
- **استخدم الموافقة التلقائية بحذر** -- أنماط الموافقة التلقائية الواسعة بشكل مفرط قد تتجاوز سير عمل الموافقة. استخدم أنماط regex محددة وراجعها دوريًا.
- **مصادقة المشرف** -- تأكد من أن `notify_channel` تتحقق من هوية المشرف. قد تسمح قناة إشعارات مخترَقة بموافقات غير مصرح بها.
- **تحديد المعدل** -- إذا كان الوكيل يثير طلبات موافقة متكررة للعملية نفسها، ففكّر في تحديث السياسة إلى `"deny"` لتلك الأداة أو إضافة قاعدة موافقة تلقائية أكثر تحديدًا.
- **تعدد المشرفين** -- في بيئات الفرق، فكّر في ضبط عدة مشرفين. يمكن لأيٍّ منهم الموافقة أو الرفض.

### صفحات ذات صلة

- [نظرة عامة على الأمان](/ar/prx/security/)
- [محرك السياسات](/ar/prx/security/policy-engine)
- [Sandbox](/ar/prx/security/#sandbox)
- [تسجيل التدقيق](#audit)
- [نظرة عامة على الأدوات](/ar/prx/tools/)

---

## تسجيل التدقيق {#audit}

يتضمن PRX نظام تسجيل تدقيق مدمجًا يسجل جميع العمليات المرتبطة بالأمان. يتتبع `AuditLogger` من قام بماذا، ومتى، وما إذا كانت العملية نجحت، مما يوفّر أثرًا مقاومًا للعبث للامتثال، والاستجابة للحوادث، والتحليل الجنائي.

### نظرة عامة

يلتقط نظام التدقيق أحداثًا منظَّمة لكل إجراء حساس أمنيًا:

- محاولات المصادقة (النجاح والفشل)
- قرارات التفويض (السماح والرفض)
- تغييرات الإعدادات
- تنفيذ الأدوات وأحداث sandbox
- الوصول إلى الذاكرة وتعديلها
- اتصالات القنوات وانفصالاتها
- مقترحات التطور وتطبيقها
- أحداث دورة حياة الإضافات

يتضمن كل حدث تدقيق طابعًا زمنيًا، وهوية الجهة المنفذة، ووصف الإجراء، والهدف، والنتيجة.

### بنية حدث التدقيق

كل حدث تدقيق هو سجل منظَّم بالحقول التالية:

| الحقل | النوع | الوصف |
|-------|------|-------|
| `timestamp` | `DateTime<Utc>` | وقت حدوث الحدث (UTC بدقة نانوثانية) |
| `event_id` | `String` | معرف فريد للحدث (UUIDv7 مرتب زمنيًا) |
| `actor` | `Actor` | من نفّذ الإجراء (مستخدم، وكيل، نظام، أو إضافة) |
| `action` | `String` | ما الذي تم تنفيذه (مثل `auth.login`, `tool.execute`, `config.update`) |
| `target` | `String` | المورد الذي تم التعامل معه (مثل معرف جلسة، مفتاح إعداد، مسار ملف) |
| `outcome` | `Outcome` | النتيجة: `success` أو `failure` أو `denied` |
| `metadata` | `Map<String, Value>` | سياق إضافي (عنوان IP، سبب الرفض، إلخ) |
| `session_id` | `Option<String>` | جلسة الوكيل المرتبطة إن وُجدت |
| `severity` | `Severity` | شدة الحدث: `info` أو `warning` أو `critical` |

#### أنواع الجهات المنفذة

| نوع الجهة | الوصف | مثال |
|-----------|-------|------|
| `user` | مستخدم بشري محدد عبر القناة أو مصادقة API | `user:telegram:123456789` |
| `agent` | وكيل PRX نفسه | `agent:default` |
| `system` | عمليات النظام الداخلية (cron, evolution) | `system:evolution` |
| `plugin` | إضافة WASM | `plugin:my-plugin:v1.2.0` |

#### فئات الإجراءات

تتبع الإجراءات اصطلاح مساحة أسماء مفصولة بنقطة:

| الفئة | الإجراءات | الشدة |
|-------|-----------|-------|
| `auth.*` | `auth.login`, `auth.logout`, `auth.token_refresh`, `auth.pairing` | info / warning |
| `authz.*` | `authz.allow`, `authz.deny`, `authz.policy_check` | info / warning |
| `config.*` | `config.update`, `config.reload`, `config.hot_reload` | warning |
| `tool.*` | `tool.execute`, `tool.sandbox_escape_attempt`, `tool.timeout` | info / critical |
| `memory.*` | `memory.store`, `memory.recall`, `memory.delete`, `memory.compact` | info |
| `channel.*` | `channel.connect`, `channel.disconnect`, `channel.error` | info / warning |
| `evolution.*` | `evolution.propose`, `evolution.apply`, `evolution.rollback` | warning / critical |
| `plugin.*` | `plugin.load`, `plugin.unload`, `plugin.error`, `plugin.permission_denied` | info / warning |
| `session.*` | `session.create`, `session.terminate`, `session.timeout` | info |

### الإعداد

```toml
[security.audit]
enabled = true
min_severity = "info"           # minimum severity to log: "info", "warning", "critical"

[security.audit.file]
enabled = true
path = "~/.local/share/prx/audit.log"
format = "jsonl"                # "jsonl" or "csv"
max_size_mb = 100               # rotate when file exceeds this size
max_files = 10                  # keep up to 10 rotated files
compress_rotated = true         # gzip rotated files

[security.audit.database]
enabled = false
backend = "sqlite"              # "sqlite" or "postgres"
path = "~/.local/share/prx/audit.db"
retention_days = 90             # auto-delete events older than 90 days
```

### مرجع الإعداد

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|-----------|-------|
| `enabled` | `bool` | `true` | تفعيل أو تعطيل تسجيل التدقيق عالميًا |
| `min_severity` | `String` | `"info"` | الحد الأدنى لمستوى الشدة الذي يتم تسجيله |
| `file.enabled` | `bool` | `true` | كتابة أحداث التدقيق إلى ملف سجل |
| `file.path` | `String` | `"~/.local/share/prx/audit.log"` | مسار ملف سجل التدقيق |
| `file.format` | `String` | `"jsonl"` | تنسيق السجل: `"jsonl"` (كائن JSON واحد لكل سطر) أو `"csv"` |
| `file.max_size_mb` | `u64` | `100` | الحجم الأقصى للملف قبل التدوير (MB) |
| `file.max_files` | `u32` | `10` | عدد الملفات المدورة المحتفظ بها |
| `file.compress_rotated` | `bool` | `true` | ضغط ملفات السجل المدورة باستخدام gzip |
| `database.enabled` | `bool` | `false` | كتابة أحداث التدقيق إلى قاعدة بيانات |
| `database.backend` | `String` | `"sqlite"` | الواجهة الخلفية لقاعدة البيانات: `"sqlite"` أو `"postgres"` |
| `database.path` | `String` | `""` | مسار قاعدة البيانات (SQLite) أو عنوان اتصال (PostgreSQL) |
| `database.retention_days` | `u64` | `90` | حذف تلقائي للأحداث الأقدم من N يومًا. 0 = الاحتفاظ دائمًا |

### واجهات التخزين الخلفية

#### ملف (JSONL)

الواجهة الافتراضية تكتب كائن JSON واحدًا لكل سطر في ملف سجل. هذا التنسيق متوافق مع أدوات تحليل السجلات الشائعة (jq, grep, Elasticsearch ingest).

مثال على إدخال سجل:

```json
{
  "timestamp": "2026-03-21T10:15:30.123456789Z",
  "event_id": "019520a8-1234-7000-8000-000000000001",
  "actor": {"type": "user", "id": "user:telegram:123456789"},
  "action": "tool.execute",
  "target": "shell:ls -la /tmp",
  "outcome": "success",
  "metadata": {"sandbox": "bubblewrap", "duration_ms": 45},
  "session_id": "sess_abc123",
  "severity": "info"
}
```

#### قاعدة بيانات (SQLite / PostgreSQL)

تخزّن واجهة قاعدة البيانات الأحداث في جدول منظَّم مع فهارس على `timestamp` و`actor` و`action` و`severity` للاستعلام بكفاءة.

### الاستعلام عن مسارات التدقيق

#### استعلامات CLI

```bash
# View recent audit events
prx audit log --tail 50

# Filter by action category
prx audit log --action "auth.*" --last 24h

# Filter by severity
prx audit log --severity critical --last 7d

# Filter by actor
prx audit log --actor "user:telegram:123456789"

# Export to JSON
prx audit log --last 30d --format json > audit_export.json
```

#### استعلامات قاعدة البيانات

عند استخدام واجهة قاعدة البيانات، يمكنك الاستعلام مباشرة باستخدام SQL:

```sql
-- Failed authentication attempts in the last 24 hours
SELECT * FROM audit_events
WHERE action LIKE 'auth.%'
  AND outcome = 'failure'
  AND timestamp > datetime('now', '-24 hours')
ORDER BY timestamp DESC;

-- Tool execution by a specific user
SELECT action, target, outcome, timestamp
FROM audit_events
WHERE actor_id = 'user:telegram:123456789'
  AND action LIKE 'tool.%'
ORDER BY timestamp DESC
LIMIT 100;

-- Critical events summary
SELECT action, COUNT(*) as count
FROM audit_events
WHERE severity = 'critical'
  AND timestamp > datetime('now', '-7 days')
GROUP BY action
ORDER BY count DESC;
```

### الامتثال

صُمم نظام تسجيل التدقيق لدعم متطلبات الامتثال:

- **عدم القابلية للتغيير** -- ملفات السجل بإلحاق فقط؛ ويمكن التحقق من سلامة الملفات المدورة عبر checksums
- **الاكتمال** -- تُسجَّل جميع العمليات المرتبطة بالأمان افتراضيًا عند مستوى `info`
- **الاحتفاظ** -- فترات احتفاظ قابلة للضبط مع تدوير وحذف تلقائيين
- **عدم الإنكار** -- كل حدث يتضمن هوية الجهة المنفذة وطابعًا زمنيًا
- **الإتاحة** -- مخرجات مزدوجة (ملف + قاعدة بيانات) لضمان عدم فقدان الأحداث عند فشل إحدى الواجهات

#### الإعدادات الموصى بها للامتثال

```toml
[security.audit]
enabled = true
min_severity = "info"

[security.audit.file]
enabled = true
format = "jsonl"
max_size_mb = 500
max_files = 50
compress_rotated = true

[security.audit.database]
enabled = true
backend = "postgres"
path = "postgresql://audit_user:password@localhost/prx_audit"
retention_days = 365
```

### الأداء

صُمم مسجل التدقيق لتقليل الحمل إلى الحد الأدنى:

- تُكتب الأحداث بشكل غير متزامن عبر قناة محدودة (السعة الافتراضية: 10,000 حدث)
- تُخزَّن كتابات الملفات مؤقتًا وتُفرَّغ دوريًا (كل ثانية واحدة أو كل 100 حدث)
- تُكتب قاعدة البيانات على دفعات (الحجم الافتراضي للدفعة: 50 حدثًا)
- إذا كانت قناة الأحداث ممتلئة، تُسقط الأحداث مع عداد تحذير (دون حجب حلقة الوكيل الرئيسية)

### القيود

- واجهة الملف لا توفّر كشف عبث مدمجًا (فكّر في مراقبة سلامة خارجية للنشرات عالية الأمان)
- أحداث التدقيق القادمة من كود الإضافات تُسجَّل بواسطة المضيف؛ لا يمكن للإضافات تجاوز نظام التدقيق
- تنسيق CSV لا يدعم حقول metadata المتداخلة (استخدم JSONL لدقة كاملة)
- تنظيف الاحتفاظ في قاعدة البيانات يعمل مرة كل ساعة؛ قد تبقى الأحداث لفترة تتجاوز قليلًا فترة الاحتفاظ المضبوطة

### صفحات ذات صلة

- [نظرة عامة على الأمان](/ar/prx/security/)
- [محرك السياسات](/ar/prx/security/policy-engine) -- قرارات التفويض التي تولد أحداث تدقيق
- [Sandbox](/ar/prx/security/#sandbox) -- عزل تنفيذ الأدوات
- [نموذج التهديد](/ar/prx/security/#threat-model) -- معمارية الأمان وحدود الثقة
