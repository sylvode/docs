---
title: خط أنابيب التطور
description: "خط أنابيب التطور الذاتي في PRX المكوّن من 4 مراحل: gate، analyze، judge، execute."
---
# خط أنابيب التطور

يمر كل مقترح تطور ذاتي في PRX عبر خط أنابيب من 4 مراحل: gate وanalyze وjudge وexecute. يضمن هذا الخط أن التغييرات مدروسة جيدًا وآمنة وقابلة للعكس.

## مراحل خط الأنابيب

```
┌────────┐    ┌─────────┐    ┌────────┐    ┌─────────┐
│  Gate  │───►│ Analyze │───►│ Judge  │───►│ Execute │
└────────┘    └─────────┘    └────────┘    └─────────┘
```

### 1. Gate

تحدد مرحلة gate ما إذا كانت دورة التطور يجب أن تبدأ. وتتحقق من:

- شروط الجدولة (محفزات مبنية على الوقت)
- كفاية البيانات (عينات كافية للتحليل)
- صحة النظام (لا توجد حوادث نشطة)
- حدود المعدل (الحد الأقصى للتغييرات لكل نافذة زمنية)

### 2. Analyze

تفحص مرحلة التحليل البيانات المجمعة لتحديد فرص التحسين:

- تجميع مؤشرات الأداء
- اكتشاف الأنماط وتحديد الشذوذ
- المقارنة مقابل خطوط الأساس
- توليد مقترحات مع تقديرات الأثر المتوقع

### 3. Judge

تقيّم مرحلة الحكم المقترحات من حيث السلامة والصحة:

- فحوصات sanity مقابل invariants معرّفة مسبقًا
- تقييم المخاطر عبر scoring
- كشف التعارض مع السياسات الحالية
- توجيه الموافقة (تلقائي لـ L1، يدوي لـ L3)

### 4. Execute

تطبق مرحلة التنفيذ التغييرات المعتمدة:

- إنشاء snapshot للـ rollback
- تطبيق التغيير بشكل atomic
- مراقبة إشارات التراجع
- rollback تلقائي إذا فشلت فحوصات sanity

## الإعداد

```toml
[self_evolution.pipeline]
gate_check_interval_secs = 3600
min_data_points = 100
health_check_url = "http://localhost:3120/health"
```

## صفحات ذات صلة

- [نظرة عامة على التطور الذاتي](/ar/prx/self-evolution/)
- [السلامة وRollback](#safety)

---

## سلامة التطور {#safety}

السلامة هي الأولوية القصوى في نظام التطور الذاتي. يتضمن كل تغيير إمكانية rollback، وفحوصات sanity قبل/بعد التنفيذ، واكتشافًا تلقائيًا للتراجع لمنع التعديلات الضارة.

### آليات السلامة

#### حماية Rollback

ينشئ كل تغيير تطوري snapshot قبل التطبيق. إذا تم اكتشاف مشكلات، يمكن للنظام الرجوع فورًا إلى الحالة السابقة:

- **Automatic rollback** -- يُفعّل عندما تفشل فحوصات sanity بعد التغيير
- **Manual rollback** -- متاح عبر CLI للتراجع الذي يبدأه الإنسان
- **Time-based rollback** -- تُعكس التغييرات تلقائيًا إذا لم يتم تأكيدها صراحة ضمن نافذة rollback

#### فحوصات Sanity

قبل وبعد كل تغيير، يتحقق النظام من:

- استمرار عمل الوظائف الأساسية (smoke tests)
- الحفاظ على invariants الأمان (مثلًا: عدم إضعاف سياسة الأمان)
- بقاء مؤشرات الأداء ضمن حدود مقبولة
- عدم وجود تبعيات دائرية أو قواعد متعارضة

#### اكتشاف التراجع

بعد تطبيق التغيير، يراقب النظام المؤشرات الأساسية لفترة قابلة للضبط:

- معدل إكمال المهام
- معدل الأخطاء
- متوسط جودة الاستجابة
- إشارات رضا المستخدم

إذا تدهور أي مؤشر بما يتجاوز حدًا معيّنًا، يتم rollback للتغيير تلقائيًا.

### الإعداد

```toml
[self_evolution.safety]
rollback_enabled = true
rollback_window_hours = 168  # 7 days
sanity_check_timeout_secs = 30
regression_monitoring_hours = 24
max_regression_threshold = 0.1  # 10% degradation triggers rollback
```

### أوامر CLI

```bash
prx evolution status          # View active evolution state
prx evolution rollback        # Rollback the last change
prx evolution history         # View evolution history
prx evolution approve <id>    # Approve a pending proposal
```

### صفحات ذات صلة

- [نظرة عامة على التطور الذاتي](/ar/prx/self-evolution/)
- [خط أنابيب التطور](/ar/prx/self-evolution/pipeline)
- [محرك سياسات الأمان](/ar/prx/security/policy-engine)

---

## سجل القرارات {#decision-log}

يتم تسجيل كل قرار يُتخذ أثناء دورة التطور الذاتي في سجل قرارات منظّم. يوفّر هذا السجل مسار تدقيق كاملًا لما قرره نظام التطور، ولماذا قرره، وما الذي حدث نتيجة لذلك، مما يتيح التحليل اللاحق والتصحيح وrollback الآمن.

### نظرة عامة

يلتقط سجل القرارات دورة الحياة الكاملة لقرارات التطور:

- **توليد المقترح** -- ما التحسين المقترح ولماذا
- **التقييم** -- كيف جرى تقييم المقترح مقابل معايير السلامة والملاءمة
- **الحكم** -- هل تمت الموافقة على المقترح أو رفضه أو تأجيله
- **التنفيذ** -- ما التغييرات التي طُبقت وآثارها المباشرة
- **النتيجة** -- النتائج المقاسة بعد التغيير، بما في ذلك أي تراجعات

بخلاف سجل تدقيق الأمان (الذي يسجل جميع الأحداث الأمنية)، يركّز سجل القرارات تحديدًا على عملية الاستدلال الخاصة بنظام التطور الذاتي.

### بنية سجل القرار

يُخزن كل قرار كسجل منظّم:

| الحقل | النوع | الوصف |
|-------|------|-------|
| `decision_id` | `String` | معرف فريد (UUIDv7 مرتب زمنيًا) |
| `cycle_id` | `String` | دورة التطور التي أنتجت هذا القرار |
| `layer` | `Layer` | طبقة التطور: `L1` (memory) أو `L2` (prompt) أو `L3` (strategy) |
| `timestamp` | `DateTime<Utc>` | وقت تسجيل القرار |
| `proposal` | `Proposal` | التغيير المقترح (النوع، الوصف، المعلمات) |
| `rationale` | `String` | تفسير سبب اقتراح هذا التغيير |
| `data_points` | `usize` | عدد عينات البيانات التي استند إليها القرار |
| `fitness_before` | `f64` | درجة fitness قبل التغيير |
| `fitness_after` | `Option<f64>` | درجة fitness بعد التغيير (تُملأ بعد التنفيذ) |
| `verdict` | `Verdict` | `approved` أو `rejected` أو `deferred` أو `auto_approved` |
| `verdict_reason` | `String` | سبب الوصول للحكم (مثل نتيجة فحص السلامة) |
| `executed` | `bool` | هل تم تطبيق التغيير فعليًا |
| `rollback_id` | `Option<String>` | مرجع snapshot الخاص بالـ rollback، إن تم إنشاؤه |
| `outcome` | `Option<Outcome>` | نتيجة ما بعد التنفيذ: `improved` أو `neutral` أو `regressed` أو `rolled_back` |

#### أنواع الأحكام

| الحكم | الوصف | المُشغّل |
|------|-------|----------|
| `auto_approved` | موافقة تلقائية من خط الأنابيب | تغييرات L1 بدرجة مخاطر أقل من الحد |
| `approved` | تمت الموافقة بعد التقييم | تغييرات L2/L3 التي تتجاوز فحوصات السلامة |
| `rejected` | رُفض من خط أنابيب السلامة | فشل فحوصات sanity، أو مخاطر عالية، أو تعارضات مكتشفة |
| `deferred` | أُجّل لتقييم لاحق | بيانات غير كافية أو مخاوف متعلقة بصحة النظام |

### الإعداد

```toml
[self_evolution.decision_log]
enabled = true
storage = "file"                # "file" or "database"
path = "~/.local/share/prx/decisions/"
format = "jsonl"                # "jsonl" or "json" (pretty-printed)
retention_days = 180            # auto-delete entries older than 180 days
max_entries = 10000             # maximum entries before rotation

[self_evolution.decision_log.database]
backend = "sqlite"
path = "~/.local/share/prx/decisions.db"
```

### مرجع الإعداد

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|-----------|-------|
| `enabled` | `bool` | `true` | تفعيل أو تعطيل تسجيل القرارات |
| `storage` | `String` | `"file"` | واجهة التخزين الخلفية: `"file"` أو `"database"` |
| `path` | `String` | `"~/.local/share/prx/decisions/"` | الدليل الخاص بملفات السجل (وضع الملف) |
| `format` | `String` | `"jsonl"` | تنسيق الملف: `"jsonl"` (مضغوط) أو `"json"` (مقروء بشريًا) |
| `retention_days` | `u64` | `180` | حذف تلقائي للإدخالات الأقدم من N يومًا. 0 = الاحتفاظ دائمًا |
| `max_entries` | `usize` | `10000` | أقصى عدد إدخالات لكل ملف قبل التدوير |
| `database.backend` | `String` | `"sqlite"` | واجهة قاعدة البيانات: `"sqlite"` أو `"postgres"` |
| `database.path` | `String` | `""` | مسار قاعدة البيانات (SQLite) أو عنوان الاتصال (PostgreSQL) |

### مثال على سجل قرار

```json
{
  "decision_id": "019520b0-5678-7000-8000-000000000042",
  "cycle_id": "cycle_2026-03-21T03:00:00Z",
  "layer": "L2",
  "timestamp": "2026-03-21T03:05:12.345Z",
  "proposal": {
    "type": "prompt_refinement",
    "description": "Shorten system prompt preamble by 15% to reduce token usage",
    "parameters": {
      "target": "system_prompt.preamble",
      "old_token_count": 320,
      "new_token_count": 272
    }
  },
  "rationale": "Analysis of 500 sessions shows the preamble consumes 8% of context window with low recall contribution. A/B test variant with shortened preamble showed 3% improvement in response relevance.",
  "data_points": 500,
  "fitness_before": 0.72,
  "fitness_after": 0.75,
  "verdict": "approved",
  "verdict_reason": "Passed all safety checks. Risk score 0.12 (threshold: 0.5). No conflicts with existing policies.",
  "executed": true,
  "rollback_id": "snap_019520b0-5678-7000-8000-000000000043",
  "outcome": "improved"
}
```

### الاستعلام عن سجل القرارات

#### أوامر CLI

```bash
# View recent decisions
prx evolution decisions --tail 20

# Filter by layer
prx evolution decisions --layer L2 --last 30d

# Filter by verdict
prx evolution decisions --verdict rejected --last 7d

# Filter by outcome
prx evolution decisions --outcome regressed

# Show a specific decision with full details
prx evolution decisions --id 019520b0-5678-7000-8000-000000000042

# Export decisions for analysis
prx evolution decisions --last 90d --format json > decisions_q1.json
```

#### الوصول البرمجي

يمكن الوصول إلى سجل القرارات عبر Gateway API:

```bash
# List recent decisions
curl -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/v1/evolution/decisions?limit=20

# Get a specific decision
curl -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/v1/evolution/decisions/019520b0-5678-7000-8000-000000000042
```

### تحليل أنماط القرارات

يتيح سجل القرارات عدة أنواع من التحليل:

#### معدل الموافقة حسب الطبقة

تابع نسبة المقترحات الموافق عليها في كل طبقة لفهم فعالية نظام التطور:

```bash
prx evolution stats --last 90d
```

مثال على المخرجات:

```
Layer   Proposed  Approved  Rejected  Deferred  Approval Rate
L1      142       138       2         2         97.2%
L2      28        19        6         3         67.9%
L3      5         2         3         0         40.0%
```

#### اكتشاف التراجع

حدد القرارات التي أدت إلى تراجعات:

```bash
prx evolution decisions --outcome regressed --last 90d
```

يتضمن كل قرار متراجع القيمتين `fitness_before` و`fitness_after`، ما يجعل قياس الأثر والربط مع التغيير مباشرًا.

#### تتبع Rollback

عند تنفيذ rollback لقرار ما، يسجل السجل ما يلي:

1. القرار الأصلي مع `outcome = "rolled_back"`
2. سجل قرار جديد لعملية rollback نفسها
3. `rollback_id` يعود إلى snapshot الذي تمت استعادته

تتيح هذه السلسلة تتبع دورة الحياة كاملة: المقترح، التنفيذ، اكتشاف التراجع، ثم rollback.

### تنفيذ Rollback من سجل القرارات

لإجراء rollback يدوي لقرار محدد:

```bash
# View the decision and its rollback snapshot
prx evolution decisions --id <decision_id>

# Restore the snapshot
prx evolution rollback --snapshot <rollback_id>
```

تنشئ عملية rollback سجل قرار جديدًا يوثّق التدخل اليدوي.

### التكامل مع نظام السلامة

يتكامل سجل القرارات مع خط أنابيب السلامة:

- **قبل التنفيذ** -- يقرأ خط أنابيب السلامة القرارات السابقة لاكتشاف الأنماط (مثل الإخفاقات المتكررة في المنطقة نفسها)
- **بعد التنفيذ** -- إشارات التراجع تُفعّل rollback تلقائيًا، ويُسجل ذلك في السجل
- **تحديد المعدل** -- يفحص خط الأنابيب السجل لفرض الحد الأقصى للتغييرات لكل نافذة زمنية

### القيود

- سجلات القرارات محلية لمثيل PRX؛ النشرات متعددة العقد تتطلب تجميع سجلات خارجي
- واجهة الملفات لا تدعم الاستعلامات المفهرسة؛ استخدم واجهة قاعدة البيانات للتحليل واسع النطاق
- درجات fitness لا تُملأ إلا بعد اكتمال نافذة الملاحظة (قابلة للضبط حسب الطبقة)
- قد لا تُحل القرارات المؤجلة أبدًا إذا لم يُعد تقييم شرط التأجيل

### صفحات ذات صلة

- [نظرة عامة على التطور الذاتي](/ar/prx/self-evolution/)
- [خط أنابيب التطور](/ar/prx/self-evolution/pipeline) -- خط الأنابيب المكون من 4 مراحل الذي ينتج القرارات
- [التجارب وتقييم Fitness](#experiments) -- A/B testing وتقييم fitness
- [السلامة وRollback](#safety) -- فحوصات السلامة وrollback التلقائي

---

## التجارب وتقييم Fitness {#experiments}

يستخدم نظام التطور الذاتي في PRX تجارب مضبوطة وتقييم fitness لقياس ما إذا كانت التغييرات المقترحة تحسّن أداء الوكيل فعليًا. كل مقترح تطور فوق L1 يُختبر عبر تجربة A/B قبل الاعتماد الدائم.

### نظرة عامة

يوفّر نظام التجارب:

- **A/B testing** -- تشغيل نسختي control وtreatment جنبًا إلى جنب
- **Fitness scoring** -- قياس أداء الوكيل عبر درجة مركبة
- **Statistical validation** -- ضمان أن التحسينات ذات دلالة وليست ضوضاء عشوائية
- **Automatic convergence** -- ترقية الفائز وإحالة الخاسر للتقاعد عندما تكون النتائج حاسمة

### دورة حياة التجربة

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌───────────┐
│  Create  │───►│  Run     │───►│ Evaluate │───►│ Converge  │
│          │    │          │    │          │    │           │
│ Define   │    │ Split    │    │ Compare  │    │ Promote   │
│ variants │    │ traffic  │    │ fitness  │    │ or reject │
└──────────┘    └──────────┘    └──────────┘    └───────────┘
```

#### 1. Create

تُنشأ التجربة عندما يولد خط أنابيب التطور مقترحًا:

- نسخة **control** تمثل الإعداد الحالي
- نسخة **treatment** تمثل التغيير المقترح
- معلمات التجربة: المدة، حجم العينة، تقسيم الحركة

#### 2. Run

أثناء التجربة، تُسند الجلسات إلى النسخ:

- تُسند الجلسات عشوائيًا حسب نسبة تقسيم الحركة
- كل جلسة تعمل بالكامل تحت نسخة واحدة (دون تبديل أثناء الجلسة)
- تُراقَب النسختان وفق مجموعة مؤشرات fitness نفسها

#### 3. Evaluate

بعد الوصول إلى الحد الأدنى للمدة أو حجم العينة:

- تُحسب درجات fitness لكلا النسختين
- يُختبر مستوى الدلالة الإحصائية (الافتراضي: ثقة 95%)
- يُحسب حجم الأثر لقياس الدلالة العملية

#### 4. Converge

بناءً على نتائج التقييم:

- **Treatment wins** -- يُرقّى التغيير المقترح إلى الإعداد الافتراضي
- **Control wins** -- يُرفض التغيير المقترح وتبقى نسخة control
- **Inconclusive** -- تُمدد التجربة أو يُؤجل التغيير

### الإعداد

```toml
[self_evolution.experiments]
enabled = true
default_duration_hours = 168       # 1 week default
min_sample_size = 100              # minimum sessions per variant
traffic_split = 0.5                # 50/50 split between control and treatment
confidence_level = 0.95            # 95% statistical confidence required
min_effect_size = 0.02             # minimum 2% improvement to accept

[self_evolution.experiments.auto_converge]
enabled = true
check_interval_hours = 24          # evaluate results every 24 hours
max_duration_hours = 720           # force convergence after 30 days
```

### مرجع الإعداد

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|-----------|-------|
| `enabled` | `bool` | `true` | تفعيل أو تعطيل نظام التجارب |
| `default_duration_hours` | `u64` | `168` | مدة التجربة الافتراضية بالساعات (أسبوع واحد) |
| `min_sample_size` | `usize` | `100` | الحد الأدنى للجلسات لكل نسخة قبل التقييم |
| `traffic_split` | `f64` | `0.5` | نسبة الجلسات المسندة إلى نسخة treatment (من 0.0 إلى 1.0) |
| `confidence_level` | `f64` | `0.95` | مستوى الثقة الإحصائية المطلوب |
| `min_effect_size` | `f64` | `0.02` | الحد الأدنى لتحسن fitness (كنسبة) لقبول treatment |
| `auto_converge.enabled` | `bool` | `true` | الترقية/الرفض تلقائيًا عندما تكون النتائج حاسمة |
| `auto_converge.check_interval_hours` | `u64` | `24` | عدد مرات التحقق من النتائج |
| `auto_converge.max_duration_hours` | `u64` | `720` | فرض convergence بعد هذه المدة (30 يومًا افتراضيًا) |

### بنية سجل التجربة

تُتبع كل تجربة كسجل منظَّم:

| الحقل | النوع | الوصف |
|-------|------|-------|
| `experiment_id` | `String` | معرف فريد (UUIDv7) |
| `decision_id` | `String` | رابط إلى القرار الأصلي |
| `layer` | `Layer` | طبقة التطور: `L1` أو `L2` أو `L3` |
| `status` | `Status` | `running` أو `evaluating` أو `converged` أو `cancelled` |
| `created_at` | `DateTime<Utc>` | وقت إنشاء التجربة |
| `converged_at` | `Option<DateTime<Utc>>` | وقت انتهاء التجربة |
| `control` | `Variant` | وصف نسخة control |
| `treatment` | `Variant` | وصف نسخة treatment |
| `control_sessions` | `usize` | عدد الجلسات المسندة إلى control |
| `treatment_sessions` | `usize` | عدد الجلسات المسندة إلى treatment |
| `control_fitness` | `FitnessScore` | fitness المجمّع لنسخة control |
| `treatment_fitness` | `FitnessScore` | fitness المجمّع لنسخة treatment |
| `p_value` | `Option<f64>` | الدلالة الإحصائية (كلما انخفضت كانت الدلالة أعلى) |
| `winner` | `Option<String>` | `"control"` أو `"treatment"` أو `null` إذا كانت النتيجة غير حاسمة |

### تقييم Fitness

يقيس Fitness أداء الوكيل عبر عدة أبعاد. تُستخدم درجة fitness المركبة للمقارنة بين نسخ التجارب وتتبع تقدم التطور عبر الزمن.

#### أبعاد Fitness

| البعد | الوزن | الوصف | طريقة القياس |
|------|-------|-------|--------------|
| `response_relevance` | 0.30 | مدى ارتباط استجابات الوكيل باستفسارات المستخدم | LLM-as-judge scoring |
| `task_completion` | 0.25 | نسبة المهام المكتملة بنجاح | Tool call success rate |
| `response_latency` | 0.15 | الزمن من رسالة المستخدم إلى أول رمز استجابة | Percentile-based (p50, p95) |
| `token_efficiency` | 0.10 | الرموز المستهلكة لكل مهمة ناجحة | الأقل أفضل |
| `memory_precision` | 0.10 | صلة الذكريات المسترجعة | Recall relevance scoring |
| `user_satisfaction` | 0.10 | إشارات رضا المستخدم الصريحة | Thumbs up/down, corrections |

#### الدرجة المركبة

درجة fitness المركبة هي مجموع موزون:

```
fitness = sum(dimension_score * dimension_weight)
```

يتم تطبيع كل بعد إلى نطاق 0.0--1.0 قبل الوزن. كما تكون الدرجة المركبة أيضًا ضمن 0.0--1.0، وكلما ارتفعت كانت أفضل.

#### إعداد Fitness

```toml
[self_evolution.fitness]
evaluation_window_hours = 24       # aggregate metrics over this window
min_sessions_for_score = 10        # require at least 10 sessions for a valid score

[self_evolution.fitness.weights]
response_relevance = 0.30
task_completion = 0.25
response_latency = 0.15
token_efficiency = 0.10
memory_precision = 0.10
user_satisfaction = 0.10

[self_evolution.fitness.thresholds]
minimum_acceptable = 0.50          # fitness below this triggers an alert
regression_delta = 0.05            # fitness drop > 5% triggers rollback
```

#### مرجع إعداد Fitness

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|-----------|-------|
| `evaluation_window_hours` | `u64` | `24` | نافذة الزمن لتجميع مؤشرات fitness |
| `min_sessions_for_score` | `usize` | `10` | الحد الأدنى للجلسات اللازمة لحساب درجة صالحة |
| `weights.*` | `f64` | *(انظر الجدول أعلاه)* | وزن كل بُعد من أبعاد fitness (يجب أن يساوي المجموع 1.0) |
| `thresholds.minimum_acceptable` | `f64` | `0.50` | حد التنبيه لانخفاض fitness |
| `thresholds.regression_delta` | `f64` | `0.05` | أقصى هبوط fitness قبل rollback تلقائي |

### أوامر CLI

```bash
# List active experiments
prx evolution experiments --status running

# View a specific experiment
prx evolution experiments --id <experiment_id>

# View experiment results with fitness breakdown
prx evolution experiments --id <experiment_id> --details

# Cancel a running experiment (reverts to control)
prx evolution experiments cancel <experiment_id>

# View current fitness score
prx evolution fitness

# View fitness history over time
prx evolution fitness --history --last 30d

# View fitness breakdown by dimension
prx evolution fitness --breakdown
```

#### مثال مخرجات Fitness

```
Current Fitness Score: 0.74

Dimension            Score   Weight  Contribution
response_relevance   0.82    0.30    0.246
task_completion      0.78    0.25    0.195
response_latency     0.69    0.15    0.104
token_efficiency     0.65    0.10    0.065
memory_precision     0.71    0.10    0.071
user_satisfaction    0.60    0.10    0.060

Trend (last 7 days): +0.03 (improving)
```

### أمثلة التجارب

#### L2 Prompt Optimization

تجربة L2 نموذجية تختبر تغييرًا في مطالبة النظام:

- **Control**: مطالبة النظام الحالية (320 token)
- **Treatment**: مطالبة نظام محسنة (272 token، أقصر بنسبة 15%)
- **Hypothesis**: تقصير المطالبة يحرر نافذة السياق، مما يحسن صلة الاستجابة
- **Duration**: 7 أيام، 100 جلسة لكل نسخة
- **Result**: fitness للـ treatment يساوي 0.75 مقابل 0.72 للـ control (p = 0.03)، تمت ترقية treatment

#### L3 Strategy Change

تجربة L3 تختبر تغييرًا في سياسة التوجيه:

- **Control**: توجيه جميع مهام البرمجة إلى Claude Opus
- **Treatment**: توجيه مهام البرمجة البسيطة إلى Claude Sonnet والمعقدة إلى Opus
- **Hypothesis**: توجيه أكثر كفاءة من حيث التكلفة بدون فقد الجودة
- **Duration**: 14 يومًا، 200 جلسة لكل نسخة
- **Result**: fitness للـ treatment يساوي 0.73 مقابل 0.74 للـ control (p = 0.42)، النتيجة غير حاسمة -- تم تمديد التجربة

### الأساليب الإحصائية

يستخدم نظام التجارب الأساليب الإحصائية التالية:

- **Two-sample t-test** لمقارنة متوسط درجات fitness بين النسخ
- **Mann-Whitney U test** كبديل لا معلمي عندما تكون توزيعات fitness منحرفة
- **Bonferroni correction** عند مقارنة عدة أبعاد fitness في الوقت نفسه
- **Sequential analysis** مع alpha-spending للسماح بالإيقاف المبكر عندما تكون النتائج ذات دلالة واضحة

### القيود

- تتطلب التجارب حجم جلسات كافيًا؛ النشرات منخفضة الحركة قد تحتاج أسابيع للوصول إلى دلالة
- إشارات رضا المستخدم تعتمد على تغذية راجعة صريحة، وقد تكون قليلة
- استخدام LLM-as-judge لتقييم صلة الاستجابة يضيف زمنًا وتكلفة إلى خط أنابيب التقييم
- يمكن تشغيل تجربة واحدة فقط لكل طبقة تطور في الوقت نفسه لتجنب التشويش
- درجات fitness نسبية للنشرة المحددة؛ ولا يمكن مقارنتها بين مثيلات PRX المختلفة

### صفحات ذات صلة

- [نظرة عامة على التطور الذاتي](/ar/prx/self-evolution/)
- [سجل القرارات](#decision-log) -- القرارات التي تُطلق التجارب
- [خط أنابيب التطور](/ar/prx/self-evolution/pipeline) -- خط الأنابيب الذي يولد المقترحات
- [السلامة وRollback](#safety) -- rollback تلقائي عند التراجع
