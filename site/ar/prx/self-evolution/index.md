---
title: نظام التطور الذاتي
description: نظرة عامة على نظام PRX للتطور الذاتي متعدد الطبقات (3 طبقات) لتحسين الوكلاء بشكل مستقل.
---
# نظام التطور الذاتي

يتضمن PRX نظام تطور ذاتي من 3 طبقات يمكّن الوكلاء من تحسين سلوكهم بشكل مستقل مع مرور الوقت. يحلل النظام أداء الوكيل باستمرار ويطبق تحسينات متدرجة، من تحسين الذاكرة إلى ضبط المطالبات ثم تغييرات السياسات الاستراتيجية.

## نظرة عامة

يُنظَّم التطور الذاتي في ثلاث طبقات، تعمل كل منها على مستوى مختلف من التجريد:

| الطبقة | النطاق | التكرار | المخاطر |
|-------|--------|---------|---------|
| [L1: الذاكرة](#l1-memory) | ضغط الذاكرة، تجميع المواضيع | كل جلسة | منخفض |
| [L2: المطالبة](#l2-prompt) | تحسين مطالبة النظام، A/B testing | يومي/أسبوعي | متوسط |
| [L3: الاستراتيجية](#l3-strategy) | سياسات الأدوات، قواعد التوجيه، الحوكمة | أسبوعي/شهري | مرتفع |

## المعمارية

```
┌───────────────────────────────────────┐
│         Self-Evolution Engine          │
│                                        │
│  L3: Strategy    ← Low frequency       │
│    ├── Tool policy tuning              │
│    ├── Routing optimization            │
│    └── Governance adjustments          │
│                                        │
│  L2: Prompt      ← Medium frequency    │
│    ├── System prompt refinement        │
│    └── A/B testing framework           │
│                                        │
│  L1: Memory      ← High frequency      │
│    ├── Memory compaction               │
│    └── Topic clustering                │
└───────────────────────────────────────┘
```

## السلامة أولًا

يمر كل مقترح تطور عبر خط أنابيب أمان قبل التنفيذ. راجع [السلامة](/ar/prx/self-evolution/pipeline#safety) للتفاصيل حول حماية rollback وفحوصات sanity.

## الإعداد

```toml
[self_evolution]
enabled = false  # opt-in only
auto_apply = false  # require manual approval by default

[self_evolution.l1]
enabled = true
schedule = "after_session"

[self_evolution.l2]
enabled = false
schedule = "weekly"

[self_evolution.l3]
enabled = false
schedule = "monthly"
require_approval = true
```

## صفحات ذات صلة

- [L1: ضغط الذاكرة](#l1-memory)
- [L2: تحسين المطالبة](#l2-prompt)
- [L3: ضبط الاستراتيجية](#l3-strategy)
- [خط أنابيب التطور](/ar/prx/self-evolution/pipeline)
- [السلامة وRollback](/ar/prx/self-evolution/pipeline#safety)

---

## L1: تطور الذاكرة {#l1-memory}

الطبقة 1 هي طبقة التطور الذاتي الأكثر تكرارًا والأقل مخاطرة. تعمل على نظام ذاكرة الوكيل عبر ضغط الإدخالات المكررة تلقائيًا وتجميع الذكريات المرتبطة حسب الموضوع.

### نظرة عامة

يعمل تطور L1 بعد كل جلسة (أو وفق جدول قابل للضبط) وينفذ:

- **Compaction** -- دمج عدة إدخالات ذاكرة مرتبطة في ملخصات موجزة
- **Topic clustering** -- تجميع الذكريات حسب التشابه الدلالي
- **Relevance scoring** -- ضبط أوزان الذاكرة بناءً على تكرار الوصول
- **Pruning** -- إزالة الذكريات التي أصبحت قديمة أو متناقضة

### آلية العمل

1. بعد انتهاء الجلسة، يحلل L1 الذكريات المخزنة حديثًا
2. يحدد مجموعات الإدخالات المرتبطة باستخدام تشابه embeddings
3. تُضغط المجموعات التي تتجاوز حد الحجم إلى ملخصات
4. تُحدّث درجات صلة الذاكرة بناءً على تكرار الاستدعاء

### الإعداد

```toml
[self_evolution.l1]
enabled = true
schedule = "after_session"  # or "hourly", "daily"
compaction_threshold = 10
cluster_similarity = 0.8
min_access_count = 2
```

### صفحات ذات صلة

- [نظرة عامة على التطور الذاتي](/ar/prx/self-evolution/)
- [نظافة الذاكرة](/ar/prx/memory/retrieval#hygiene)
- [L2: تحسين المطالبة](#l2-prompt)

---

## L2: تطور المطالبة {#l2-prompt}

تعمل الطبقة 2 بتكرار متوسط لتحسين مطالبات النظام الخاصة بالوكيل. تحلل مؤشرات جودة المحادثة وتقترح تعديلات على المطالبة، ثم تختبرها عبر إطار A/B قبل الاعتماد الدائم.

### نظرة عامة

يعالج تطور L2 ما يلي:

- **System prompt refinement** -- تحسين وضوح التعليمات وتغطية المهام
- **Persona tuning** -- ضبط النبرة والإسهاب وأسلوب التواصل
- **Tool usage instructions** -- تحسين طريقة وصف الأدوات إلى LLM
- **A/B testing** -- التحقق إحصائيًا من تغييرات المطالبة قبل الإطلاق

### إطار A/B testing

عند اقتراح تعديل على المطالبة، يشغّل L2 كلًا من المطالبة الأصلية والمعدلة بالتوازي لفترة تقييم قابلة للضبط:

1. **Split traffic** -- التناوب بين المطالبات الأصلية والمرشحة
2. **Collect metrics** -- تتبع إنجاز المهام ورضا المستخدم وكفاءة استخدام الأدوات
3. **Statistical test** -- تطبيق اختبار الدلالة لتحديد الفائز
4. **Promote or rollback** -- اعتماد الفائز أو الإبقاء على الأصل

### الإعداد

```toml
[self_evolution.l2]
enabled = false
schedule = "weekly"
min_samples = 50
confidence_level = 0.95
max_concurrent_experiments = 2
```

### صفحات ذات صلة

- [نظرة عامة على التطور الذاتي](/ar/prx/self-evolution/)
- [L1: تطور الذاكرة](#l1-memory)
- [L3: ضبط الاستراتيجية](#l3-strategy)
- [السلامة وRollback](/ar/prx/self-evolution/pipeline#safety)

---

## L3: تطور الاستراتيجية {#l3-strategy}

الطبقة 3 هي طبقة التطور الأعلى أثرًا والأقل تكرارًا. تُعدّل السلوك الاستراتيجي للوكيل: سياسات الوصول إلى الأدوات، وقواعد توجيه LLM، ومعلمات الحوكمة. بسبب أثرها الواسع، تتطلب تغييرات L3 دائمًا موافقة صريحة.

### نظرة عامة

يعالج تطور L3 ما يلي:

- **Tool policy tuning** -- ضبط الأدوات المتاحة ومستويات أذوناتها
- **Routing optimization** -- تحسين إرشادات اختيار النموذج بناءً على بيانات الأداء
- **Governance parameters** -- ضبط حدود الأمان وتحديد المعدل وسير عمل الموافقة
- **Cost optimization** -- موازنة الجودة مقابل استهلاك الموارد

### آلية العمل

1. يجمع L3 بيانات أداء مجمّعة على مدى أسابيع/أشهر
2. يحدد الأنماط (مثلًا: نموذج أرخص يتعامل مع 80% من الاستفسارات بشكل كافٍ)
3. يقترح تغييرات استراتيجية مع تحليل أثر متوقع
4. تُدرج التغييرات في قائمة انتظار الموافقة البشرية
5. تُطبّق التغييرات المعتمدة مع إمكانية rollback تلقائي

### الإعداد

```toml
[self_evolution.l3]
enabled = false
schedule = "monthly"
require_approval = true
rollback_window_hours = 168  # 7 days
max_policy_changes_per_cycle = 3
```

### صفحات ذات صلة

- [نظرة عامة على التطور الذاتي](/ar/prx/self-evolution/)
- [L2: تحسين المطالبة](#l2-prompt)
- [خط أنابيب التطور](/ar/prx/self-evolution/pipeline)
- [السلامة وRollback](/ar/prx/self-evolution/pipeline#safety)
