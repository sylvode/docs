---
title: المهام والتتبع
description: المهام (عناصر العمل) في Sylvode هي وحدة العمل الأساسية. تتبّع المهام والأخطاء والميزات بالحالات والأولويات والمُسنَد إليهم والسبرينت والوسوم والتعليقات.
---
# المهام والتتبع

المهام، وتسمى أيضًا عناصر العمل، هي وحدة العمل الأساسية في Sylvode. تمثّل المهام والأخطاء والميزات أو أي جزء آخر من العمل قابل للتتبع داخل مشروع.

## حقول المهمة

| الحقل | الاسم في الـ API | مطلوب | الوصف |
|-------|----------|----------|-------------|
| العنوان | `title` | نعم | وصف قصير للعمل |
| الوصف | `description` | لا | وصف أطول |
| الحالة | `state` | لا | حالة من سير العمل الفعلي للمشروع (راجع [سير العمل](#workflow))؛ القيمة الافتراضية هي الحالة الافتراضية للمشروع |
| الأولوية | `priority` | لا | `low` أو `medium` أو `high` أو `urgent`؛ القيمة الافتراضية `medium` |
| المُسنَد إليه | `assignee_id` | لا | المستخدم المسؤول عن المهمة، بشريًا كان أو بوتًا |
| السبرينت | `sprint_id` | لا | السبرينت الذي تنتمي إليه المهمة |
| تاريخ الاستحقاق | `due_at` | لا | تاريخ الإنجاز المستهدف |
| الوسوم | -- | لا | تُضاف عبر نقاط نهاية الوسوم (راجع [الوسوم](#labels)) |

## معرّفات المهام

لكل مهمة معرّف مقروء للبشر يتكون من مفتاح المشروع ورقم تسلسلي خاص بكل مشروع:

```
API-1, API-2, API-3, ...
FRONT-1, FRONT-2, ...
```

يبحث `GET /api/v1/issues/by-identifier/{identifier}` وأداة MCP `work_items.get_by_identifier` عن مهمة بمعرّفها.

## إنشاء المهام

### عبر واجهة الويب

1. افتح عرض **Issues** الخاص بمشروعك.
2. أنشئ مهمة واملأ العنوان والحقول الاختيارية.
3. احفظ.

### عبر REST API

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "title": "Implement user settings page",
    "description": "Add a settings page where users can update their profile.",
    "state": "todo",
    "priority": "medium",
    "assignee_id": "<user_uuid>"
  }'
```

### عبر MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "title": "Implement user settings page",
      "state": "todo",
      "priority": "medium"
    }
  }
}
```

### عبر CLI

```bash
sylvode work-items create --project <project_uuid> --title "Implement user settings page" --state todo
```

## التعليقات

```bash
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"content": "Fixed in commit abc123. Ready for review."}'
```

يمكن أن تحمل التعليقات `mentions` (معرّفات UUID للمستخدمين). وهي متاحة أيضًا عبر أدوات MCP `comments.create` و`comments.list` و`comments.delete`، وعبر `sylvode comments list|create`.

## خلاصة النشاط

تُسجَّل التغييرات في خلاصات النشاط، ويمكن قراءتها لكل مهمة ولكل مشروع ولكل مساحة عمل:

| نقطة النهاية | النطاق |
|----------|-------|
| `GET /api/v1/issues/{issue_id}/activities` | مهمة واحدة |
| `GET /api/v1/projects/{project_id}/activities` | مشروع واحد |
| `GET /api/v1/workspaces/{workspace_id}/activities` | مساحة عمل واحدة |

## رفع الملفات

يقبل `POST /api/v1/upload` البيانات بصيغة `multipart/form-data` مع حقل `file`، بحجم يصل إلى 50 MB:

```bash
curl -X POST http://localhost:8081/api/v1/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@screenshot.png"
```

أو عبر MCP، مع ترميز المحتوى بـ base64:

```json
{
  "method": "tools/call",
  "params": {
    "name": "files.upload",
    "arguments": {
      "filename": "screenshot.png",
      "content_base64": "<base64_encoded_content>"
    }
  }
}
```

الامتدادات المقبولة: `png` و`jpg` و`jpeg` و`gif` و`webp` و`mp4` و`webm` و`mov` و`avi` و`zip` و`gz` و`tar.gz` و`log` و`txt` و`pdf` و`json` و`csv` و`xml`. تقبل أدوات MCP `work_items.create` و`work_items.update` و`comments.create` الوسيط `attachments`.

## البحث

يطابق `GET /api/v1/search` المهام (العنوان والوصف) والمشاريع (الاسم والمفتاح والوصف) والتعليقات بمطابقة سلاسل فرعية غير حساسة لحالة الأحرف:

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/search?q=authentication&type=issue&limit=20"
```

قيمة `type` هي `issue` أو `project` أو `comment` (الثلاثة جميعًا عند حذفه)، والقيمة الافتراضية لـ `limit` هي 50 بحد أقصى 100. تستخدم أداة MCP `search.all` والأمر `sylvode search <QUERY>` البحث نفسه؛ أما `work_items.search` فيبحث في عناصر العمل عبر المشاريع التي يستطيع المستدعي الوصول إليها.

## أدوات MCP

| الأداة | المعاملات المطلوبة | الوصف |
|------|---------------------|-------------|
| `work_items.list` | `project_id` | سرد المهام في مشروع، مع المرشحات والتقسيم إلى صفحات |
| `work_items.get` | `work_item_id` | جلب مهمة بمعرّف UUID |
| `work_items.get_by_identifier` | `identifier` | جلب مهمة بالمعرّف (مثل `API-42`) |
| `work_items.create` | `project_id`، `title` | إنشاء مهمة |
| `work_items.update` | `work_item_id` | تحديث مهمة |
| `work_items.delete` | `work_item_id` | حذف مهمة |
| `work_items.search` | `query` | البحث في المهام |
| `comments.create` | `work_item_id`، `content` | إضافة تعليق |
| `comments.list` | `work_item_id` | سرد التعليقات |
| `comments.delete` | `comment_id` | حذف تعليق |
| `files.upload` | `filename`، `content_base64` | رفع ملف |

## الخطوات التالية

- [حالات سير العمل](#workflow) -- دورة حياة المهمة
- [تخطيط السبرينت](#sprints) -- تنظيم المهام في سبرينتات
- [الوسوم](#labels) -- تصنيف المهام

---

## حالات سير العمل {#workflow}

لكل مهمة في Sylvode **حالة** تمثّل موقعها في سير العمل. تعرض لوحة الكانبان عمودًا واحدًا لكل حالة.

يأتي Sylvode مع سير عمل نظام مدمج من أربع حالات ويدعم سير العمل المخصص. يُحدَّد سير العمل المطبَّق على مشروع -- أي **سير العمل الفعلي** -- من المشروع، ثم من مساحة العمل، ثم من الافتراضي للنظام.

### الحالات المدمجة

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> DN["Done"]
```

| الحالة | المفتاح | الفئة | ابتدائية | نهائية |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `active` | نعم | لا |
| Todo | `todo` | `active` | لا | لا |
| In Progress | `in_progress` | `active` | لا | لا |
| Done | `done` | `done` | لا | نعم |

لا يمكن تعديل سير العمل الافتراضي للنظام. أنشئ سير عمل مخصصًا لتغيير الحالات. تُعيَّن فئته `done` بواسطة الترحيل الذي يُنشئه؛ أما الحالات التي تُنشئها أنت فتختار من الفئات المدرجة تحت [سير العمل المخصص](#custom-workflows).

### تغييرات الحالة

يتحقق الـ API فقط من أن الحالة الجديدة تنتمي إلى سير العمل الفعلي للمشروع؛ ولا يقيّد أي حالة يمكن أن تلي أي حالة أخرى. يمكن تعيين أي حالة انطلاقًا من أي حالة أخرى.

إذا أُرسلت حالة ليست جزءًا من سير العمل الفعلي، يُرفض الطلب بغلاف خطأ قيمة `code` فيه `400` وتسرد رسالته الحالات المسموح بها (`state must be one of: ...`).

### سير العمل المخصص {#custom-workflows}

يُحدَّد سير العمل الفعلي للمشروع بهذا الترتيب:

```
Project workflow  >  Workspace workflow  >  System default
```

يُنشأ سير العمل لكل مساحة عمل ويُسنَد إلى المشاريع؛ ولا توجد في REST API نقطة نهاية تُسند سير عمل إلى مساحة عمل كاملة. يُخزَّن سير العمل المخصص في الجدولين `workflows` و`workflow_states` (الترحيل `0024_workflow_config.sql`).

لكل حالة الخصائص التالية:

| الحقل | النوع | الوصف |
|-------|------|-------------|
| `key` | string | معرّف مقروء آليًا (مثل `in_review`)، فريد داخل سير العمل |
| `display_name` | string | اسم مقروء للبشر (مثل "In Review") |
| `category` | string | `unstarted` أو `active` أو `completed` أو `cancelled` (الافتراضي `active`) |
| `position` | integer | ترتيب العرض، فريد داخل سير العمل |
| `color` | string | لون شارة الحالة |
| `is_initial` | boolean | ما إذا كانت هذه هي الحالة الافتراضية للمهام الجديدة |
| `is_terminal` | boolean | ما إذا كانت هذه الحالة تمثّل الإنجاز |

#### إنشاء سير عمل مخصص عبر الـ API

**الخطوة 1 -- أنشئ سير عمل في مساحة العمل:**

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/workflows \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Engineering Flow",
    "description": "Adds review and QA states"
  }'
```

**الخطوة 2 -- أضف حالات إلى سير العمل:**

```bash
curl -X POST http://localhost:8081/api/v1/workflows/<workflow_id>/states \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "key": "in_review",
    "display_name": "In Review",
    "category": "active",
    "position": 4,
    "color": "#f59e0b",
    "is_initial": false,
    "is_terminal": false
  }'
```

**الخطوة 3 -- أسند سير العمل إلى مشروع:**

```bash
curl -X PUT http://localhost:8081/api/v1/projects/<project_id>/workflow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"workflow_id": "<workflow_id>"}'
```

يؤدي إرسال `"workflow_id": null` إلى إزالة سير العمل الخاص بالمشروع، فيُطبَّق سير عمل مساحة العمل أو النظام مجددًا.

#### نقاط نهاية سير العمل

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/workflows` | إنشاء سير عمل (`name`، و`description` اختياريًا) |
| GET | `/api/v1/workspaces/{workspace_id}/workflows` | سرد مسارات سير العمل |
| GET / PUT / DELETE | `/api/v1/workflows/{workflow_id}` | قراءة سير عمل أو تحديثه أو حذفه |
| GET / POST | `/api/v1/workflows/{workflow_id}/states` | سرد الحالات أو إضافتها |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | إعادة ترتيب الحالات (`state_ids`) |
| PUT / DELETE | `/api/v1/workflow-states/{state_id}` | تحديث حالة أو حذفها |
| PUT | `/api/v1/projects/{project_id}/workflow` | إسناد سير عمل إلى مشروع (`workflow_id`) |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | قراءة سير العمل الفعلي للمشروع |

تدير واجهة الويب مسارات سير العمل ضمن **Workspace → Workflows**.

#### مثال: سير عمل هندسي من 6 حالات

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> IR["In Review"]
    IR --> QA["QA"]
    QA --> DN["Done"]
```

| الحالة | المفتاح | الفئة | ابتدائية | نهائية |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `unstarted` | نعم | لا |
| Todo | `todo` | `unstarted` | لا | لا |
| In Progress | `in_progress` | `active` | لا | لا |
| In Review | `in_review` | `active` | لا | لا |
| QA | `qa` | `active` | لا | لا |
| Done | `done` | `completed` | لا | نعم |

### لوحة الكانبان

يعرض عرض **Board** الخاص بالمشروع المهام كبطاقات في عمود واحد لكل حالة من حالات سير العمل الفعلي، بترتيب الحالات. يُعيد `GET /api/v1/projects/{project_id}/board` بيانات اللوحة.

### تحديث الحالة عبر الـ API

```bash
# Move an issue to "in_progress"
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"state": "in_progress"}'
```

### تحديث الحالة عبر MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.update",
    "arguments": {
      "work_item_id": "<issue_uuid>",
      "state": "in_progress"
    }
  }
}
```

### مستويات الأولوية

| الأولوية | القيمة |
|----------|-------|
| منخفضة | `low` |
| متوسطة | `medium` (الافتراضي) |
| عالية | `high` |
| عاجلة | `urgent` |

### الخطوات التالية

- [تخطيط السبرينت](#sprints) -- تنظيم المهام في سبرينتات
- [الوسوم](#labels) -- تصنيف المهام
- [نظرة عامة على المهام](/ar/sylvode/issues/) -- حقول المهمة

---

## إدارة السبرينت {#sprints}

السبرينت تكرارات محددة زمنيًا لتنظيم العمل وتتبعه. ينتمي كل سبرينت إلى مشروع وله اسم وتواريخ اختيارية وحالة. في واجهة الويب، يُدار السبرينت في عرض **Cycles** الخاص بالمشروع.

### إنشاء سبرينت

#### عبر الـ API

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/sprints \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Sprint 1",
    "start_date": "2026-03-24",
    "end_date": "2026-04-07"
  }'
```

#### عبر MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "sprints.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "name": "Sprint 1",
      "start_date": "2026-03-24",
      "end_date": "2026-04-07"
    }
  }
}
```

### حقول السبرينت

| الحقل | الاسم في الـ API | مطلوب | الوصف |
|-------|----------|----------|-------------|
| الاسم | `name` | نعم | اسم السبرينت (مثل "Sprint 1") |
| الوصف | `description` | لا | هدف السبرينت أو ملاحظات |
| تاريخ البدء | `start_date` | لا | تاريخ بدء السبرينت |
| تاريخ الانتهاء | `end_date` | لا | تاريخ انتهاء السبرينت |
| الحالة | `status` | لا | `planned` (الافتراضي) أو `active` أو `completed` أو `cancelled` |

تُعيَّن الحالة صراحةً عند إنشاء سبرينت أو تحديثه. يؤدي تغيير حالة السبرينت إلى `active` إلى إطلاق حدث webhook `sprint.started`، ويؤدي تغييرها إلى `completed` إلى إطلاق `sprint.completed`.

### إسناد المهام إلى السبرينت

عيّن `sprint_id` للمهمة:

```bash
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"sprint_id": "<sprint_uuid>"}'
```

تقبل أداتا MCP `work_items.create` و`work_items.update` الحقل `sprint_id` أيضًا.

### نقاط نهاية السبرينت

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| POST | `/api/v1/projects/{project_id}/sprints` | إنشاء سبرينت |
| GET | `/api/v1/projects/{project_id}/sprints` | سرد سبرينتات المشروع |
| PUT | `/api/v1/sprints/{id}` | تحديث سبرينت، بما في ذلك حالته |
| DELETE | `/api/v1/sprints/{id}` | حذف سبرينت |

### سير عمل تخطيط السبرينت

دورة نموذجية:

1. **أنشئ السبرينت** بتاريخَي بدء وانتهاء؛ يبدأ بالحالة `planned`.
2. **راجع قائمة الأعمال المتراكمة** وعيّن `sprint_id` للمهام المراد تضمينها.
3. **حدّد الأولويات والمُسنَد إليهم** لمهام السبرينت.
4. **ابدأ السبرينت** بتعيين حالته إلى `active`.
5. **تتبّع التقدم** على اللوحة.
6. **أكمل السبرينت** بتعيين حالته إلى `completed`.

### أدوات MCP

| الأداة | المعاملات المطلوبة | الوصف |
|------|---------------------|-------------|
| `sprints.list` | `project_id` | سرد السبرينتات في مشروع |
| `sprints.create` | `project_id`، `name` | إنشاء سبرينت؛ واختياريًا `description` و`start_date` و`end_date` و`status` |
| `sprints.update` | `sprint_id` | تحديث الاسم أو التواريخ أو الحالة |
| `sprints.delete` | `sprint_id` | حذف سبرينت |

توفر أداة CLI الأمر `sylvode sprints list --project <PROJECT>`.

### الخطوات التالية

- [حالات سير العمل](#workflow) -- حالات المهام
- [الوسوم](#labels) -- تصنيف المهام
- [نظرة عامة على المهام](/ar/sylvode/issues/) -- حقول المهمة

---

## الوسوم {#labels}

تصنّف الوسوم المهام وتساعد على تصفيتها. لكل وسم اسم ولون ووصف اختياري. تنتمي الوسوم إلى **مساحة عمل**: يستطيع كل مشروع في مساحة العمل استخدامها، ويُعيد سرد وسوم مشروع ما وسوم مساحة العمل التي ينتمي إليها.

### إنشاء الوسوم

#### عبر الـ API

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/labels \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "bug",
    "color": "#ef4444",
    "description": "Something is not working"
  }'
```

الحقل `name` مطلوب؛ أما `color` و`description` فاختياريان.

#### عبر MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "labels.create",
    "arguments": {
      "name": "bug",
      "color": "#ef4444"
    }
  }
}
```

### أمثلة على مخططات الوسوم

هذه مجرد اقتراحات؛ لا يُنشئ Sylvode أي وسوم نيابةً عنك.

#### حسب النوع

| الوسم | اللون | الوصف |
|-------|-------|-------------|
| `bug` | `#ef4444` (أحمر) | شيء ما معطّل |
| `feature` | `#3b82f6` (أزرق) | طلب ميزة جديدة |
| `enhancement` | `#8b5cf6` (بنفسجي) | تحسين لميزة موجودة |
| `documentation` | `#06b6d4` (سماوي) | تحديثات التوثيق |
| `refactor` | `#f59e0b` (كهرماني) | إعادة هيكلة الشيفرة |

#### حسب الأولوية

| الوسم | اللون | الوصف |
|-------|-------|-------------|
| `P0-critical` | `#dc2626` (أحمر) | بيئة الإنتاج متوقفة |
| `P1-high` | `#ea580c` (برتقالي) | ميزة رئيسية معطّلة |
| `P2-medium` | `#eab308` (أصفر) | مشكلة غير حرجة |
| `P3-low` | `#22c55e` (أخضر) | من الجيد توفرها |

### إضافة الوسوم إلى المهام

#### عبر الـ API

```bash
# Add one label to an issue
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/<label_id> \
  -H "Authorization: Bearer <token>"

# Add several labels at once
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/batch \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"label_ids": ["<label_uuid>", "<label_uuid>"]}'
```

#### عبر MCP

| الأداة | المعاملات المطلوبة | الوصف |
|------|---------------------|-------------|
| `work_items.add_label` | `work_item_id`، `label_id` | إضافة وسم واحد |
| `work_items.add_labels` | `work_item_id`، `label_ids` | إضافة عدة وسوم |
| `work_items.remove_label` | `work_item_id`، `label_id` | إزالة وسم |
| `work_items.list_labels` | `work_item_id` | سرد وسوم مهمة |

### نقاط نهاية الوسوم

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/labels` | إنشاء وسم |
| GET | `/api/v1/workspaces/{workspace_id}/labels` | سرد وسوم مساحة العمل |
| GET | `/api/v1/projects/{project_id}/labels` | سرد الوسوم المتاحة لمشروع |
| PUT | `/api/v1/labels/{id}` | تحديث وسم |
| DELETE | `/api/v1/labels/{id}` | حذف وسم |
| GET | `/api/v1/issues/{issue_id}/labels` | سرد وسوم مهمة |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | إضافة وسم إلى مهمة |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | إضافة عدة وسوم (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | إزالة وسم من مهمة |

### أدوات MCP لإدارة الوسوم

| الأداة | المعاملات المطلوبة | الوصف |
|------|---------------------|-------------|
| `labels.list` | -- | سرد وسوم مساحة العمل |
| `labels.list_by_project` | `project_id` | سرد الوسوم المتاحة لمشروع |
| `labels.create` | `name` | إنشاء وسم؛ `color` اختياري |
| `labels.update` | `label_id` | تحديث الاسم أو اللون أو الوصف |
| `labels.delete` | `label_id` | حذف وسم |

توفر أداة CLI الأمر `sylvode labels list [--project <PROJECT>]`.

### الخطوات التالية

- [نظرة عامة على المهام](/ar/sylvode/issues/) -- حقول المهمة
- [حالات سير العمل](#workflow) -- دورة حياة المهمة
- [تخطيط السبرينت](#sprints) -- تنظيم المهام الموسومة في سبرينتات
