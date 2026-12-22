---
title: مركز الحوكمة
description: يوفر مركز الحوكمة في Sylvode المقترحات وقواعد التصويت وسجلات القرارات ودرجات الثقة وحق النقض والتصعيد والاستئنافات ومراجعات التأثير وسجلات التدقيق من أجل اتخاذ قرارات شفافة داخل الفريق.
---
# مركز الحوكمة

يضيف مركز الحوكمة اتخاذ قرارات منظَّمًا إلى إدارة المشاريع. يوفر المقترحات والتصويت وسجلات القرارات ودرجات الثقة وحق النقض والتصعيد والاستئنافات ومراجعات التأثير وسجلات التدقيق.

## لماذا الحوكمة؟

- **القرارات موثّقة.** تُخزَّن المقترحات والأصوات والقرارات، وتُكتب إجراءات الحوكمة في سجل تدقيق.
- **القواعد صريحة.** يحدد كل مقترح قاعدة التصويت الخاصة به ودورة المراجعة الخاصة به.
- **السلطة موزّعة.** يستطيع أصحاب حق النقض إيقاف مقترح، ويستطيع كاتب المقترح تصعيد النقض إلى تصويت بين أصحاب حق النقض في ذلك المجال.
- **المشاركة موزونة بالسجل السابق.** تحدد درجات الثقة لكل مشروع ومجال وزن صوت كل مصوّت.

## وحدات الحوكمة

```mermaid
graph TB
    GOV["Governance Center"]
    GOV --> PROP["Proposals<br/>Draft · Open · Voting"]
    GOV --> VOTE["Voting<br/>Rules · Weighted tally"]
    GOV --> DEC["Decision Records"]
    GOV --> VETO["Veto & Escalation"]
    GOV --> TRUST["Trust Scores<br/>Levels · History · Appeals"]
    GOV --> AUDIT["Audit Logs"]

    PROP --> VOTE
    VOTE --> DEC
    VETO --> PROP
    TRUST --> VOTE
```

| الوحدة | الوصف |
|--------|-------------|
| [المقترحات](#proposals) | إنشاء المقترحات ومناقشتها وتقديمها والتصويت عليها |
| [التصويت والقرارات](#voting) | قواعد التصويت، والفرز الموزون، وسجلات القرارات، والنقض والتصعيد |
| [درجات الثقة](#trust-scores) | درجات لكل مستخدم حسب المشروع والمجال، والمستويات، وأوزان الأصوات، والاستئنافات |
| مجالات القرار | مجالات لكل مشروع تُحصر فيها المقترحات وأصحاب حق النقض ودرجات الثقة |
| مراجعات التأثير | مراجعات لاحقة للقرار مع مشاركين |
| سجلات التدقيق | سجل إجراءات الحوكمة |

تحتوي واجهة الويب على الصفحات **Proposals** و**Governance** (مع **Config** و**Audit logs**) و**Proposal templates** و**Impact reviews** و**Trust board** و**Decisions analytics**.

## جداول قاعدة البيانات

تخزّن وحدة الحوكمة بياناتها في الجداول التالية:

| الجدول | الغرض |
|-------|---------|
| `proposals` | سجلات المقترحات |
| `proposal_templates` | قوالب مقترحات قابلة لإعادة الاستخدام |
| `proposal_comments` | النقاش حول المقترحات |
| `proposal_issue_links` | الروابط بين المقترحات والمهام |
| `votes` | الأصوات الفردية |
| `decisions` | سجلات القرارات |
| `decision_domains` | مجالات القرار |
| `decision_audit_reports` | تقارير التدقيق |
| `governance_configs` | إعدادات الحوكمة لكل مشروع |
| `governance_audit_logs` | سجل إجراءات الحوكمة |
| `vetoers` | المستخدمون أصحاب حق النقض، لكل مشروع ومجال |
| `veto_events` | حالات النقض والتصعيد |
| `appeals` | الاستئنافات على تغييرات درجات الثقة |
| `trust_scores` | درجات الثقة الحالية |
| `trust_score_logs` | سجل تغييرات درجات الثقة |
| `impact_reviews` | مراجعات التأثير |
| `impact_metrics` | مقاييس مراجعات التأثير |
| `review_participants` | المشاركون في مراجعات التأثير |
| `feedback_loop_links` | روابط حلقة التغذية الراجعة |

## نقاط نهاية الـ API

جميع المسارات نسبية إلى `/api/v1`:

| الفئة | المسارات | العمليات |
|----------|-------|------------|
| المقترحات | `/proposals`، `/proposals/{id}`، `/proposals/{id}/submit`، `/proposals/{id}/start-voting`، `/proposals/{id}/archive`، `/proposals/{id}/votes`، `/proposals/{id}/comments`، `/proposals/{id}/issues` | الإنشاء، التحديث، التقديم، التصويت، التعليق، ربط المهام، الأرشفة |
| النقض | `/proposals/{id}/veto`، `/proposals/{id}/veto/escalation`، `/proposals/{id}/veto/escalation/vote`، `/vetoers` | النقض، السحب، التصعيد، التصويت على التصعيد، إدارة أصحاب حق النقض |
| القرارات | `/decisions`، `/decisions/{id}`، `/proposals/{id}/decision`، `/decisions/analytics` | سجلات القرارات |
| الحوكمة | `/governance/config`، `/governance/audit-logs` | الإعدادات لكل مشروع، سجلات التدقيق |
| درجات الثقة | `/trust-scores`، `/trust-scores/{user_id}`، `/trust-scores/{user_id}/history`، `/trust-scores/appeals` | الدرجات، السجل، الاستئنافات |
| القوالب | `/proposal-templates` | قوالب المقترحات |
| مراجعات التأثير | `/proposals/{id}/impact-review`، `/impact-reviews` | مراجعات التأثير والمشاركون |
| المجالات | `/projects/{project_id}/domains`، `/decision-domains` | مجالات القرار |

راجع [مرجع نقاط النهاية](/ar/sylvode/api/#endpoints) للقائمة الكاملة.

## أدوات MCP

| الأداة | المعاملات المطلوبة | الوصف |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | سرد المقترحات؛ مع المرشحات الاختيارية `status` و`proposal_type` و`domain` |
| `proposals.get` | `proposal_id` | جلب تفاصيل المقترح |
| `proposals.create` | `title`، `content`، `project_id` | إنشاء مقترح في حالة المسودة |
| `proposals.create_from_result` | `check_result_id` | إنشاء مقترح من نتيجة فحص |
| `check_results.create` | `project_id`، `title`، `summary` | تسجيل نتيجة فحص لإجراء عالي المخاطر |
| `context.get_governance` | `project_id` | سياق الحوكمة وسير العمل لمشروع |

## الخطوات التالية

- [المقترحات](#proposals) -- إنشاء المقترحات وإدارتها
- [التصويت والقرارات](#voting) -- قواعد التصويت والقرارات
- [درجات الثقة](#trust-scores) -- كيف تعمل درجات الثقة

---

## المقترحات {#proposals}

المقترحات هي نقطة الدخول لقرارات الحوكمة في Sylvode. يصف المقترح تغييرًا أو قرارًا يحتاج إلى رأي الفريق، ويمر بدورة حياة ثابتة من المسودة مرورًا بالتصويت وصولًا إلى القرار.

### دورة حياة المقترح

```mermaid
graph LR
    DRAFT["draft"] -->|submit| OPEN["open"]
    OPEN -->|start-voting or discussion window ends| VOTING["voting"]
    VOTING -->|voting window ends| APPROVED["approved"]
    VOTING -->|voting window ends| REJECTED["rejected"]
    OPEN -->|veto| VETOED["vetoed"]
    VOTING -->|veto| VETOED
```

| الحالة | كيف يصل المقترح إليها |
|--------|---------------------------|
| `draft` | عند الإنشاء. لا يمكن تعديل إلا المسودات. |
| `open` | يقدّمه الكاتب (`POST /proposals/{id}/submit`). تبدأ نافذة النقاش. |
| `voting` | يبدأ الكاتب التصويت (`POST /proposals/{id}/start-voting`)، أو ينقله الـ worker عند انقضاء نافذة النقاش. |
| `approved` / `rejected` | يحسم الـ worker التصويت بعد انقضاء نافذة التصويت ويسجّل قرارًا. |
| `vetoed` | ينقضه صاحب حق نقض في أحد مجالات المقترح وهو في الحالة `open` أو `voting`. |
| `archived` | يؤرشفه الكاتب أو مدير (`POST /proposals/{id}/archive`). |

#### قوالب الدورات {#cycle-templates}

يحدد قالب الدورة نافذتَي النقاش والتصويت:

| `cycle_template` | النقاش | التصويت |
|------------------|-----------:|-------:|
| `rapid` | 1 ساعة | 1 ساعة |
| `fast` | 24 ساعة | 24 ساعة |
| `standard` | 72 ساعة | 48 ساعة |
| `critical` | 168 ساعة | 72 ساعة |

عندما لا يُحدَّد، تعتمد القيمة الافتراضية على نوع المقترح: `standard` لـ `architecture` و`resource`، و`critical` لـ `governance`، و`rapid` للأنواع الأخرى.

### إنشاء مقترح

#### عبر واجهة الويب

افتح **Proposals** وأنشئ مقترحًا جديدًا بعنوانه ونوعه ومحتواه ومجالاته.

#### عبر الـ API

```bash
curl -X POST http://localhost:8081/api/v1/proposals \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "title": "Adopt TypeScript for frontend modules",
    "proposal_type": "architecture",
    "content": "Migrate frontend modules from JavaScript to TypeScript for better type safety.",
    "domains": ["frontend"],
    "voting_rule": "simple_majority"
  }'
```

| الحقل | مطلوب | القيم |
|-------|----------|--------|
| `title` | نعم | -- |
| `proposal_type` | نعم | `feature`، `architecture`، `priority`، `resource`، `governance`، `bugfix` |
| `content` | نعم | نص المقترح |
| `domains` | نعم | مجال قرار واحد على الأقل |
| `voting_rule` | لا | `simple_majority` (الافتراضي)، `absolute_majority`، `consensus` |
| `cycle_template` | لا | `rapid`، `fast`، `standard`، `critical` |
| `template_id` | لا | قالب مقترح تُملأ الحقول منه |
| `workspace_id` | لا | مطلوب فقط عندما يتعذر استنتاجه من القالب أو من مساحة العمل الوحيدة للكاتب |

#### عبر MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "proposals.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "title": "Adopt TypeScript for frontend modules",
      "content": "Migrate frontend modules from JavaScript to TypeScript."
    }
  }
}
```

### قوالب المقترحات

توحّد القوالب المقترحات لكل مشروع. للقالب `name`، و`description` و`template_type` اختياريان، و`content` بصيغة JSON، والعلامتان `is_default` / `is_active`. تُدار تحت `/api/v1/proposal-templates` وفي صفحة **Proposal templates**. لا يمكن استخدام قالب غير نشط لإنشاء مقترح.

### ربط المقترحات بالمهام

يربط `POST /api/v1/proposals/{id}/issues` مع `issue_id` مهمةً بمقترح؛ ويسرد `GET` المهام المرتبطة، ويزيل `DELETE /api/v1/proposals/{proposal_id}/issues/{issue_id}` رابطًا. تُخزَّن الروابط في `proposal_issue_links`.

### تعليقات المقترحات

لكل مقترح سلسلة نقاش خاصة به، منفصلة عن تعليقات المهام. للتعليق `content` و`comment_type`: `support` أو `concern` أو `objection` أو `amendment` أو `general`.

```bash
curl -X POST http://localhost:8081/api/v1/proposals/<proposal_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"comment_type": "concern", "content": "What about the build time?"}'
```

### أدوات MCP

| الأداة | المعاملات المطلوبة | الوصف |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | سرد المقترحات؛ مع المرشحات الاختيارية `status` و`proposal_type` و`domain` |
| `proposals.get` | `proposal_id` | جلب تفاصيل المقترح |
| `proposals.create` | `title`، `content`، `project_id` | إنشاء مقترح في حالة المسودة |
| `proposals.create_from_result` | `check_result_id` | إنشاء مقترح من نتيجة فحص |

### الخطوات التالية

- [التصويت والقرارات](#voting) -- كيف تُحتسب الأصوات وتُسجَّل القرارات
- [درجات الثقة](#trust-scores) -- كيف تحدد درجات الثقة أوزان الأصوات
- [نظرة عامة على الحوكمة](/ar/sylvode/governance/) -- جميع وحدات الحوكمة

---

## التصويت والقرارات {#voting}

يحسم التصويت نتيجة مقترح الحوكمة. يحدد كل مقترح **قاعدة التصويت** الخاصة به؛ وتُوزن الأصوات بدرجات ثقة المصوّتين؛ وعند انتهاء نافذة التصويت، يحسم الـ worker التصويت ويسجّل **قرارًا**.

### عملية التصويت

1. يدخل المقترح الحالة `voting`، إما عندما يبدأ كاتبه التصويت أو عندما ينقله الـ worker بعد نافذة النقاش (راجع [المقترحات](#cycle-templates)).
2. يدلي المشاركون بأصواتهم: `yes` أو `no` أو `abstain`، مع سبب اختياري. يمكن سحب الصوت ما دام التصويت مفتوحًا.
3. عند انقضاء نافذة التصويت، يفرز الـ worker الأصوات، ويطبّق قاعدة التصويت، ويعيّن المقترح إلى `approved` أو `rejected`.
4. يُنشأ سجل قرار يتضمن النتيجة.

تُرفض الأصوات المُدلى بها بعد انقضاء نافذة التصويت، حتى قبل أن يحسم الـ worker المقترح.

```bash
# Cast a vote
curl -X POST http://localhost:8081/api/v1/proposals/<proposal_id>/votes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"choice": "yes", "reason": "Improves type safety"}'

# Withdraw your vote
curl -X DELETE http://localhost:8081/api/v1/proposals/<proposal_id>/votes/mine \
  -H "Authorization: Bearer <token>"
```

### قواعد التصويت

| `voting_rule` | تتم الموافقة عندما |
|---------------|---------------|
| `simple_majority` (الافتراضي) | تكون أصوات yes الموزونة أكبر من أصوات no الموزونة |
| `absolute_majority` | تبلغ أصوات yes الموزونة 67% على الأقل من مجموع yes وno الموزونة |
| `consensus` | تبلغ أصوات yes الموزونة 80% على الأقل من مجموع yes وno الموزونة |

تُحتسب حالات الامتناع لكنها لا تدخل بوزنها في النتيجة. يُرفض المقترح الذي لا يحصل على أي صوت yes أو no.

### الأصوات الموزونة

يُحتسب كل صوت بوزن صوت المصوّت، المأخوذ من درجة ثقته في مشروع المقترح (ومجالاته)، بين 0.5 و2.0. راجع [درجات الثقة](#trust-scores) لمعرفة كيفية اشتقاق الوزن.

### إعدادات الحوكمة {#governance-configuration}

تُخزَّن إعدادات الحوكمة **لكل مشروع**، وتُقرأ أو تُكتب عبر `GET` / `PUT /api/v1/governance/config` (مع `project_id`)، أو في صفحة **Governance → Config**:

| الحقل | الوصف |
|-------|-------------|
| `review_required` | إعداد مراجعة منطقي، يُذكر أيضًا في سياق الحوكمة الخاص بالمشروع |
| `auto_review_days` | عدد الأيام بعد انتهاء التصويت التي تستحق عندها مراجعة تأثير المقترح (`>= 0`؛ و`30` عند عدم وجود إعدادات) |
| `review_reminder_days` | إعداد تذكير المراجعة بالأيام (`>= 0`) |
| `audit_report_cron` | جدول تقارير التدقيق |
| `trust_update_mode` | وضع تحديث الثقة، وهو سلسلة لا تتجاوز 30 حرفًا |
| `config` | إعدادات JSON إضافية |

```bash
curl -X PUT http://localhost:8081/api/v1/governance/config \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"project_id": "<project_uuid>", "review_required": true, "auto_review_days": 7}'
```

عتبات التصويت ليست إعدادات قابلة للتهيئة: بل تأتي من `voting_rule` و`cycle_template` الخاصين بكل مقترح.

### سجلات القرارات

عندما يحسم الـ worker تصويتًا، يُنشئ **سجل قرار** يحتوي على:

- المقترح
- النتيجة (`approved` أو `rejected`)
- نسبة الموافقة
- إجمالي عدد الأصوات وأعداد أصوات yes وno والامتناع
- وقت القرار

لا توجد نقاط نهاية لتعديل سجل قرار أو حذفه.

```bash
# List decisions
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/decisions

# Get a specific decision
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/decisions/<decision_id>

# The decision of one proposal
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/proposals/<proposal_id>/decision
```

### النقض والتصعيد {#veto-and-escalation}

يُمنح حق النقض لكل مشروع ومجال قرار (`POST /api/v1/vetoers` مع `user_id` و`project_id` و`domain`).

1. **النقض.** ينقض صاحب حق نقض في أحد مجالات المقترح مقترحًا في الحالة `open` أو `voting`، مع ذكر سبب (`POST /api/v1/proposals/{id}/veto`). يصبح المقترح `vetoed`. يستطيع صاحب حق النقض سحب نقض نشط (`DELETE`).
2. **التصعيد.** لا يستطيع تصعيد نقض نشط إلا كاتب المقترح (`POST /api/v1/proposals/{id}/veto/escalation`).
3. **التصويت على التصعيد.** خلال 48 ساعة من التصعيد، يصوّت أصحاب حق النقض في مجال النقض على إلغائه أو تأييده (`POST /api/v1/proposals/{id}/veto/escalation/vote` مع `{"overturn": true}` أو `false`). عندما يصوّت ثلثا أصحاب حق النقض في ذلك المجال على الأقل لصالح الإلغاء، يُلغى النقض ويعود المقترح إلى `voting` إذا كانت نافذة التصويت لا تزال مفتوحة، وإلا فإلى `open`.

### سجلات التدقيق

تُكتب إجراءات الحوكمة، مثل تغييرات المقترحات والإعدادات، في `governance_audit_logs` مع الفاعل والإجراء والمورد والقيم القديمة والجديدة:

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/governance/audit-logs?project_id=<project_uuid>"
```

المرشحات: `project_id` و`action` و`resource_type` و`actor_id` و`start_at` و`end_at`، بالإضافة إلى `page` و`per_page`.

### مجالات القرار

تصنّف مجالات القرار المقترحات لكل مشروع (مثل "architecture" أو "process"). يُحصر أصحاب حق النقض ودرجات الثقة في المجالات. تُدار المجالات تحت `/api/v1/projects/{project_id}/domains`.

### الخطوات التالية

- [درجات الثقة](#trust-scores) -- كيف تُشتق أوزان الأصوات
- [المقترحات](#proposals) -- دورة حياة المقترح
- [نظرة عامة على الحوكمة](/ar/sylvode/governance/) -- جميع وحدات الحوكمة

---

## درجات الثقة {#trust-scores}

تسجّل درجات الثقة السجل السابق لكل مشارك في الحوكمة. تُحفظ الدرجة لكل مستخدم ولكل مشروع ولكل مجال (مع `global` بوصفه المجال الشامل للمشروع)، للمشاركين من البشر والذكاء الاصطناعي على حد سواء. تحدد الدرجة **مستوى الثقة** و**وزن الصوت** المستخدم عند فرز الأصوات.

### كيف تتغيّر الدرجات

تبدأ الدرجات الجديدة عند **100**. تتغيّر الدرجات عند الأحداث التالية:

| الحدث | التأثير |
|-------|--------|
| الموافقة على مقترح | يكسب الكاتب نقطتين |
| رفض مقترح | يخسر الكاتب نقطة واحدة |
| قبول استئناف | يُلغى التغيير المستأنَف |
| اكتمال مراجعة تأثير | تتغيّر الدرجة بمقدار الفرق المحدد في المراجعة |

لا تنخفض الدرجة أبدًا عن 0. يُكتب كل تغيير في `trust_score_logs`.

### المستويات ووزن الصوت

| الدرجة | المستوى |
|-------|-------|
| أقل من 50 | `observer` |
| من 50 إلى 99 | `advisor` |
| من 100 إلى 199 | `voter` |
| من 200 إلى 299 | `vetoer` |
| 300 فأكثر | `autonomous` |

المستوى مجرد تسمية للدرجة؛ أما حق النقض نفسه فيُمنح لكل مشروع ومجال عبر `/api/v1/vetoers` (راجع [النقض والتصعيد](#veto-and-escalation)).

وزن الصوت هو `1 + (score - 100) / 200`، مقيدًا ضمن النطاق من 0.5 إلى 2.0. تعطي الدرجة 100 وزنًا قدره 1.0، وتعطي الدرجة 0 وزنًا قدره 0.5، وتعطي الدرجة 300 أو أكثر وزنًا قدره 2.0.

عند حسم تصويت، يُستخرج وزن كل مصوّت من درجة ثقته في مشروع المقترح، باستخدام مجالات المقترح إن وُجدت، وإلا فدرجة `global`. راجع [التصويت والقرارات](#voting).

### عرض درجات الثقة

#### عبر واجهة الويب

تسرد صفحة **Trust board** الدرجات، وتعرض صفحة الثقة الخاصة بكل مستخدم درجته وسجله.

#### عبر الـ API

```bash
# List trust scores
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/trust-scores

# One user's trust scores
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/trust-scores/<user_id>

# One user's score history
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/trust-scores/<user_id>/history
```

يُعيد `GET /api/v1/trust-scores/{user_id}/{domain}` الدرجة في مجال واحد.

### سجل درجات الثقة

يسجّل كل إدخال في `trust_score_logs` المستخدمَ والدرجة القديمة والجديدة والسبب ووقت التغيير. تشير الاستئنافات إلى هذه الإدخالات.

### الاستئنافات

يستطيع المشارك الذي يرى أن تغيير درجة كان خاطئًا أن يستأنفه:

1. ابحث عن التغيير في سجل الدرجات؛ لكل إدخال معرّف.
2. قدّم استئنافًا بذلك `log_id` مع سبب وأدلة اختيارية.
3. يعيّن المراجع الاستئناف إلى `accepted` أو `rejected`، مع ملاحظة اختيارية. يؤدي قبول الاستئناف إلى إلغاء تغيير الدرجة المستأنَف.

```bash
# File an appeal
curl -X POST http://localhost:8081/api/v1/trust-scores/appeals \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"log_id": 123, "reason": "The rejected proposal was a test entry."}'

# Review an appeal
curl -X PATCH http://localhost:8081/api/v1/trust-scores/appeals/<appeal_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"status": "accepted", "review_note": "Confirmed."}'
```

تُسرد الاستئنافات عبر `GET /api/v1/trust-scores/appeals` (بالمرشحين `status` و`mine`) وفي صفحة **Appeals**.

### مراجعات التأثير

تقيّم مراجعة التأثير مقترحًا تم البت فيه بعد وقوعه. تستحق بعد عدد قابل للتهيئة من الأيام من انتهاء التصويت (`auto_review_days` في [إعدادات الحوكمة](#governance-configuration))، ولها مشاركون ومقاييس، ويمكن أن يؤدي اكتمالها إلى تغيير درجات الثقة. تُدار مراجعات التأثير تحت `/api/v1/proposals/{id}/impact-review` و`/api/v1/impact-reviews`.

### الخطوات التالية

- [التصويت والقرارات](#voting) -- كيف تُطبَّق الأوزان
- [المقترحات](#proposals) -- دورة حياة المقترح
- [نظرة عامة على الحوكمة](/ar/sylvode/governance/) -- جميع وحدات الحوكمة
