---
title: نظرة عامة على REST API
description: يوفّر Sylvode واجهة REST API تحت /api/v1 لمساحات العمل والمشاريع والمهام والحوكمة والنماذج وFlow وغيرها. غلاف الاستجابة ورموز الأخطاء والتقسيم إلى صفحات وفحوص السلامة.
---
# نظرة عامة على REST API

يوفّر Sylvode واجهة REST API مبنية بـ **Rust** و**Axum**. يقع كل مسار تحت `/api/v1`، بالإضافة إلى `/health` و`/ready` غير المرقّمين بإصدار. الطلبات والاستجابات بصيغة JSON، وتُصادَق الطلبات برمز وصول JWT أو برمز بوت لمساحة العمل.

## عنوان URL الأساسي

```
http://localhost:8081/api/v1
```

`8081` هو منفذ الـ API الذي ينشره مكدس compose المرفق، وهو أيضًا منفذ الاستماع الافتراضي للـ API نفسه. يمرّر nginx الخاص بالواجهة الأمامية `/api` إلى الـ API، لذا يمكن الوصول إلى الـ API نفسه خلف الواجهة الأمامية على `http://localhost:3000/api/v1`؛ وعادةً ما تكشفه عمليات النشر في بيئة الإنتاج عبر عنوان URL الخاص بالواجهة الأمامية.

## صيغة الاستجابة

تستخدم الاستجابات غلاف JSON واحدًا.

### النجاح

```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

### الخطأ

```json
{
  "code": 400,
  "message": "Detailed error description"
}
```

::: warning حالة HTTP
تُبلَّغ الأخطاء داخل الغلاف. حالة HTTP لاستجابة الـ API هي `200` في حالتَي النجاح والخطأ على حد سواء، لذا تحقق من `code` بدلًا من حالة HTTP.
:::

رموز الأخطاء في الغلاف:

| الرمز | المعنى |
|------|---------|
| 400 | طلب غير صالح (خطأ في التحقق) |
| 401 | غير مصرّح (رمز مفقود أو غير صالح) |
| 403 | محظور (أذونات غير كافية) |
| 404 | غير موجود |
| 409 | تعارض (مثل بريد إلكتروني مسجّل مسبقًا) |
| 500 | خطأ داخلي أو خطأ في قاعدة البيانات |

تضيف Flow ونقاط النهاية الأحدث الأخرى إلى غلاف الخطأ سلسلة `error_code` ثابتة، وكائن `details` عند الاقتضاء.

## فئات الـ API

جميع المسارات نسبية إلى `/api/v1`:

| الفئة | المسارات | الوصف |
|----------|-------|-------------|
| [المصادقة](#authentication) | `/auth/*` | التسجيل، تسجيل الدخول، التحديث، تسجيل الخروج، المستخدم الحالي |
| الإدارة | `/admin/*` | إدارة المستخدمين والإحصاءات (مديرو النظام) |
| مساحات العمل والأعضاء | `/workspaces`، `/workspaces/{id}/members`، `/workspaces/{id}/users` | مساحات العمل، الأعضاء، البحث عن المستخدمين |
| رموز البوت | `/workspaces/{id}/bots`، `/workspaces/{id}/bot-operation-logs` | إدارة رموز البوت وسجلات العمليات |
| المشاريع | `/workspaces/{id}/projects`، `/projects/{id}` | عمليات CRUD على المشاريع، الموارد، السياق، الإضافات |
| المهام | `/projects/{id}/issues`، `/issues/{id}`، `/issues/by-identifier/{identifier}` | عمليات CRUD على المهام، التعليقات، الوسوم، الأنشطة |
| اللوحة | `/projects/{id}/board` | بيانات لوحة الكانبان |
| سير العمل | `/workspaces/{id}/workflows`، `/workflows/*`، `/workflow-states/*` | سير العمل المخصص |
| السبرينت | `/projects/{id}/sprints`، `/sprints/{id}` | عمليات CRUD على السبرينت |
| الوسوم | `/workspaces/{id}/labels`، `/labels/{id}` | عمليات CRUD على الوسوم |
| البحث | `/search` | بحث بالسلاسل الفرعية في المهام والمشاريع والتعليقات |
| الحوكمة | `/proposals/*`، `/decisions/*`، `/governance/*`، `/trust-scores/*`، `/vetoers`، `/impact-reviews/*`، `/proposal-templates/*` | مركز الحوكمة |
| الذكاء الاصطناعي | `/projects/{id}/ai-participants/*`، `/projects/{id}/ai/tasks`، `/ai/callbacks/*` | المشاركون من الذكاء الاصطناعي والمهام وردود النداء |
| النماذج | `/forms/*`، `/form-records/*`، `/form-views/*`، `/form-attachments/*` | النماذج الشاملة |
| Flow | `/workspaces/{id}/features/flow`، `/flow/*`، `/collab/*` | كائنات Flow والتعاون |
| الملفات | `/upload`، `/uploads/*` | رفع الملفات وتنزيلها |
| Webhooks | `/workspaces/{id}/webhooks/*` | عمليات CRUD على webhooks وسجلات التسليم |
| الإشعارات | `/notifications/*` | الإشعارات داخل التطبيق |

راجع [مرجع نقاط النهاية](#endpoints) لنقاط نهاية الوحدات الأساسية.

## نوع المحتوى

ترسل طلبات `POST` و`PUT` و`PATCH` الترويسة `Content-Type: application/json`، باستثناء رفع الملفات الذي يستخدم `multipart/form-data`.

## التقسيم إلى صفحات

تأخذ نقاط نهاية السرد المقسّمة إلى صفحات المعاملين `page` و`per_page`:

```bash
curl "http://localhost:8081/api/v1/projects/<id>/issues?page=1&per_page=20" \
  -H "Authorization: Bearer <token>"
```

بالنسبة للمهام، القيمة الافتراضية لـ `per_page` هي 15 وحدّها الأقصى 100.

## البحث

تطابق نقطة نهاية البحث المهام والمشاريع والتعليقات بمطابقة سلاسل فرعية غير حساسة لحالة الأحرف:

```bash
curl "http://localhost:8081/api/v1/search?q=authentication" \
  -H "Authorization: Bearer <token>"
```

## فحوص السلامة

نقطتا نهاية لا تحتاجان إلى مصادقة:

```bash
# Liveness: {"code":0,"message":"success","data":{"status":"ok","service":"api"}}
curl http://localhost:8081/health

# Readiness: pings the database
curl http://localhost:8081/ready
```

## الخطوات التالية

- [المصادقة](#authentication) -- مصادقة JWT ورموز البوت
- [مرجع نقاط النهاية](#endpoints) -- قائمة نقاط النهاية
- [خادم MCP](/ar/sylvode/mcp-server/) -- واجهة ملائمة للذكاء الاصطناعي تضم 189 أداة

---

## المصادقة {#authentication}

يستخدم Sylvode **رموز وصول وتحديث JWT** للمستخدمين، و**رموز البوت** لمساعدي الذكاء الاصطناعي وخادم MCP وأداة `sylvode` CLI وغيرها من أدوات الأتمتة.

### مصادقة المستخدم (JWT)

#### التسجيل

يأخذ `POST /api/v1/auth/register` الحقول `email` و`name` و`password` (8 أحرف على الأقل):

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "Jane Doe",
    "password": "SecurePassword123"
  }'
```

الاستجابة:

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "Jane Doe",
      "role": "admin"
    },
    "tokens": {
      "access_token": "eyJ...",
      "refresh_token": "eyJ...",
      "token_type": "Bearer",
      "access_expires_in": 1296000,
      "refresh_expires_in": 1728000
    }
  }
}
```

تعيّن الاستجابة أيضًا رمزَي الوصول والتحديث كملفات تعريف ارتباط (cookies).

::: tip من يستطيع التسجيل
ما دامت قاعدة البيانات خالية من المستخدمين، يكون التسجيل مفتوحًا ويحصل الحساب الجديد على دور النظام `admin`. بعد ذلك، يجب أن يحمل الطلب رمز وصول لمدير نظام، ويحصل الحساب الجديد على الدور `user`. لا تحتوي واجهة الويب على صفحة تسجيل؛ يُنشئ المديرون الحسابات ضمن **Admin → Users**.
:::

#### تسجيل الدخول

```bash
curl -X POST http://localhost:8081/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123"
  }'
```

للاستجابة البنية نفسها التي لاستجابة التسجيل: `user` مع `role` الخاص به، و`tokens`. لا يستطيع مستخدمو البوت تسجيل الدخول.

#### استخدام رمز الوصول

أرسل رمز الوصول في ترويسة `Authorization`:

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/workspaces
```

#### تحديث الرمز

عند انتهاء صلاحية رمز الوصول، استخدم رمز التحديث للحصول على زوج جديد. يمكن إرسال رمز التحديث في محتوى الطلب، أو من المتصفح كملف تعريف الارتباط `refresh_token`:

```bash
curl -X POST http://localhost:8081/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "eyJ..."}'
```

#### المستخدم الحالي

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/auth/me
```

يُعيد المستخدم الحالي، بما في ذلك `role` (`admin` أو `user`).

### إعدادات الرموز

يُعيَّن توقيع الرموز ومدد صلاحيتها في القسم `[auth]` من ملف الإعدادات، وليس في متغيرات البيئة:

| المفتاح | الافتراضي | الوصف |
|-----|---------|-------------|
| `jwt_secret` | لا يوجد؛ **مطلوب** | يوقّع كل رمز وصول وتحديث. 16 حرفًا على الأقل؛ ويوصى بـ 64 حرفًا ست عشريًا |
| `access_ttl_seconds` | `1296000` (15 يومًا) | مدة صلاحية رمز الوصول |
| `refresh_ttl_seconds` | `1728000` (20 يومًا) | مدة صلاحية رمز التحديث |

```toml
[auth]
jwt_secret = "<output of openssl rand -hex 32>"
access_ttl_seconds = 86400
refresh_ttl_seconds = 1728000
```

::: danger أمان بيئة الإنتاج
أنشئ `jwt_secret` باستخدام `openssl rand -hex 32` واحتفظ به سرًا. يؤدي تدويره إلى إبطال كل رمز صادر. تُرفض القيم النائبة عند بدء التشغيل.
:::

### مصادقة رمز البوت

تصادق رموز البوت مساعدي الذكاء الاصطناعي والأدوات المؤتمتة. تنتمي إلى مساحة عمل واحدة وتستخدم البادئة `opr_`.

#### إنشاء رموز البوت

يُنشئ مالكو مساحة العمل ومديروها رموز البوت في واجهة الويب (**Workspace → Members**) أو عبر الـ API:

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "rest"}'
```

تحتوي الاستجابة على `token` الخام مرة واحدة.

#### استخدام رموز البوت

تُرسل رموز البوت كما تُرسل رموز الوصول:

```bash
curl -H "Authorization: Bearer opr_abc123..." \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

#### خصائص رمز البوت

| الخاصية | الوصف |
|----------|-------------|
| البادئة | `opr_` |
| النطاق | مساحة عمل واحدة |
| الأذونات | `read` (طرق HTTP الآمنة؛ الافتراضي)، `write` (يضيف الطرق غير الآمنة)، `admin` (يُحتسب أيضًا مديرًا لمساحة العمل) |
| سطح النقل | `rest` (الافتراضي) أو `mcp_http` أو `mcp_sse` أو `mcp_stdio` أو `cli` أو `cli_tools_call`؛ ويُرفض الرمز على أي بروتوكول نقل آخر |
| انتهاء الصلاحية | `expires_at` اختياري |
| الهوية | يُنشئ مستخدم بوت؛ وتُسجَّل الإجراءات باسم ذلك البوت |

تستخدم الرموز المُنشأة في واجهة الويب السطح `rest`. لخادم MCP وأداة CLI، راجع [رموز البوت](/ar/sylvode/workspace/#bot-tokens).

### ملخص نقاط نهاية المصادقة

| نقطة النهاية | الطريقة | الوصف |
|----------|--------|-------------|
| `/api/v1/auth/register` | POST | إنشاء حساب؛ مفتوح ما دام لا يوجد أي مستخدم، وبعدها يتطلب رمز مدير نظام |
| `/api/v1/auth/login` | POST | تسجيل الدخول والحصول على الرموز |
| `/api/v1/auth/refresh` | POST | تحديث زوج الرموز |
| `/api/v1/auth/logout` | POST | تسجيل الخروج |
| `/api/v1/auth/me` | GET | المستخدم الحالي |
| `/api/v1/auth/me/profile` | PUT | تحديث الاسم والبريد الإلكتروني والصورة الرمزية |
| `/api/v1/auth/me/password` | PUT | تغيير كلمة المرور |
| `/api/v1/auth/me/preferences` | GET، PUT | تفضيلات الإشعارات |

### الخطوات التالية

- [مرجع نقاط النهاية](#endpoints) -- قائمة نقاط النهاية
- [خادم MCP](/ar/sylvode/mcp-server/) -- رموز البوت مع MCP
- [الأعضاء والأذونات](/ar/sylvode/workspace/#members) -- الأدوار

---

## مرجع نقاط نهاية الـ API {#endpoints}

تسرد هذه الصفحة نقاط نهاية الوحدات الأساسية. تقع جميع المسارات تحت `/api/v1` ما لم يُذكر خلاف ذلك، وتتطلب جميعها مصادقة باستثناء ما هو مُشار إليه. للنماذج وFlow والإضافات وأنواع المشاريع وقوالب السيناريوهات نقاط نهاية إضافية غير مدرجة هنا؛ ويسجّل `apps/api/src/main.rs` كل مسار.

تُكتب معاملات المسار بالصيغة `{name}`.

### المصادقة

| الطريقة | نقطة النهاية | الوصف | المصادقة |
|--------|----------|-------------|------|
| POST | `/api/v1/auth/register` | إنشاء حساب؛ مفتوح فقط ما دام لا يوجد أي مستخدم | رمز مدير بعد الحساب الأول |
| POST | `/api/v1/auth/login` | تسجيل الدخول واستلام الرموز | لا |
| POST | `/api/v1/auth/refresh` | تحديث زوج الرموز | لا (رمز التحديث) |
| POST | `/api/v1/auth/logout` | تسجيل الخروج | -- |
| GET | `/api/v1/auth/me` | المستخدم الحالي | نعم |
| PUT | `/api/v1/auth/me/profile` | تحديث الملف الشخصي | نعم |
| PUT | `/api/v1/auth/me/password` | تغيير كلمة المرور | نعم |
| GET، PUT | `/api/v1/auth/me/preferences` | تفضيلات الإشعارات | نعم |

### مساحات العمل

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/workspaces` | سرد مساحات عمل المستخدم |
| POST | `/api/v1/workspaces` | إنشاء مساحة عمل (`slug`، `name`) |
| GET | `/api/v1/workspaces/{id}` | جلب مساحة عمل |
| PUT | `/api/v1/workspaces/{id}` | تحديث مساحة عمل |
| DELETE | `/api/v1/workspaces/{id}` | حذف مساحة عمل |
| GET | `/api/v1/workspaces/{workspace_id}/activities` | خلاصة نشاط مساحة العمل |

### أعضاء مساحة العمل

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | سرد الأعضاء |
| POST | `/api/v1/workspaces/{workspace_id}/members` | إضافة عضو (`user_id`، `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | تغيير دور عضو |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | إزالة عضو |
| GET | `/api/v1/workspaces/{workspace_id}/users` | البحث عن مستخدمين لإضافتهم |

### رموز البوت

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/bots` | سرد رموز البوت |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | إنشاء رمز بوت |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | إلغاء رمز بوت |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | سجلات عمليات البوت |

### المشاريع

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/projects` | سرد المشاريع |
| POST | `/api/v1/workspaces/{workspace_id}/projects` | إنشاء مشروع |
| GET | `/api/v1/projects/{id}` | جلب مشروع |
| PUT | `/api/v1/projects/{id}` | تحديث مشروع |
| DELETE | `/api/v1/projects/{id}` | حذف مشروع |
| GET | `/api/v1/projects/{project_id}/activities` | خلاصة نشاط المشروع |
| GET | `/api/v1/projects/{project_id}/board` | بيانات لوحة الكانبان |
| GET | `/api/v1/export/project/{id}` | تصدير مشروع |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | استيراد مشروع |

### المهام (عناصر العمل)

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/issues` | سرد المهام (`page`، `per_page`، `state`، `assignee_id`، `priority`، `label_ids`، `sort_by`، `sort_order`) |
| POST | `/api/v1/projects/{project_id}/issues` | إنشاء مهمة |
| GET | `/api/v1/issues/{id}` | جلب مهمة بمعرّف UUID |
| GET | `/api/v1/issues/by-identifier/{identifier}` | جلب مهمة بالمعرّف، مثل `API-42` |
| PUT | `/api/v1/issues/{id}` | تحديث مهمة |
| DELETE | `/api/v1/issues/{id}` | حذف مهمة |
| GET | `/api/v1/issues/{issue_id}/activities` | خلاصة نشاط المهمة |
| GET | `/api/v1/my/issues` | مهام المستخدم الحالي |

#### حقول المهمة (الإنشاء/التحديث)

```json
{
  "title": "string (required on create)",
  "description": "string",
  "state": "a state key of the project's effective workflow",
  "priority": "low | medium | high | urgent",
  "assignee_id": "uuid",
  "sprint_id": "uuid",
  "due_at": "date-time"
}
```

### التعليقات

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/issues/{issue_id}/comments` | سرد التعليقات على مهمة |
| POST | `/api/v1/issues/{issue_id}/comments` | إنشاء تعليق (`content`، و`mentions` اختياريًا) |
| PUT | `/api/v1/comments/{id}` | تحديث تعليق |
| DELETE | `/api/v1/comments/{id}` | حذف تعليق |

### الوسوم

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/labels` | سرد وسوم مساحة العمل |
| POST | `/api/v1/workspaces/{workspace_id}/labels` | إنشاء وسم |
| GET | `/api/v1/projects/{project_id}/labels` | الوسوم المتاحة لمشروع |
| PUT | `/api/v1/labels/{id}` | تحديث وسم |
| DELETE | `/api/v1/labels/{id}` | حذف وسم |
| GET | `/api/v1/issues/{issue_id}/labels` | سرد وسوم مهمة |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | إضافة وسم إلى مهمة |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | إضافة عدة وسوم (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | إزالة وسم من مهمة |

### السبرينت

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/sprints` | سرد السبرينتات |
| POST | `/api/v1/projects/{project_id}/sprints` | إنشاء سبرينت |
| PUT | `/api/v1/sprints/{id}` | تحديث سبرينت |
| DELETE | `/api/v1/sprints/{id}` | حذف سبرينت |

### سير العمل

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET، POST | `/api/v1/workspaces/{workspace_id}/workflows` | سرد مسارات سير العمل أو إنشاؤها |
| GET، PUT، DELETE | `/api/v1/workflows/{workflow_id}` | قراءة سير عمل أو تحديثه أو حذفه |
| GET، POST | `/api/v1/workflows/{workflow_id}/states` | سرد الحالات أو إضافتها |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | إعادة ترتيب الحالات |
| PUT، DELETE | `/api/v1/workflow-states/{state_id}` | تحديث حالة أو حذفها |
| PUT | `/api/v1/projects/{project_id}/workflow` | إسناد سير عمل إلى مشروع |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | سير العمل الفعلي للمشروع |

### المقترحات

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/proposals` | سرد المقترحات (`status`، `proposal_type`، `domain`، `page`، `per_page`، `sort`) |
| POST | `/api/v1/proposals` | إنشاء مقترح |
| GET، PATCH، DELETE | `/api/v1/proposals/{id}` | قراءة مقترح أو تحديثه أو حذفه (التحديث والحذف فقط في الحالة `draft`) |
| POST | `/api/v1/proposals/{id}/submit` | تقديم مسودة (الكاتب) |
| POST | `/api/v1/proposals/{id}/start-voting` | بدء التصويت (الكاتب) |
| POST | `/api/v1/proposals/{id}/archive` | الأرشفة (الكاتب أو مدير) |
| GET، POST | `/api/v1/proposals/{id}/votes` | سرد الأصوات أو الإدلاء بصوت (`choice`، `reason`) |
| DELETE | `/api/v1/proposals/{id}/votes/mine` | سحب صوتك |
| GET، POST | `/api/v1/proposals/{id}/comments` | سرد تعليقات المقترح أو إضافتها |
| GET، POST | `/api/v1/proposals/{id}/issues` | سرد المهام أو ربطها |
| DELETE | `/api/v1/proposals/{proposal_id}/issues/{issue_id}` | إلغاء ربط مهمة |
| GET | `/api/v1/proposals/{id}/decision` | قرار المقترح |
| GET | `/api/v1/proposals/{id}/timeline`، `/api/v1/proposals/{id}/chain` | الخط الزمني والسلسلة |

### النقض

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET، POST، DELETE | `/api/v1/proposals/{id}/veto` | قراءة نقض أو ممارسته أو سحبه |
| POST | `/api/v1/proposals/{id}/veto/escalation` | تصعيد نقض (كاتب المقترح) |
| POST | `/api/v1/proposals/{id}/veto/escalation/vote` | التصويت على تصعيد (`overturn`) |
| GET، POST، DELETE | `/api/v1/vetoers` | سرد أصحاب حق النقض أو منح الحق أو سحبه |

### الحوكمة والقرارات

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET، PUT | `/api/v1/governance/config` | إعدادات الحوكمة لكل مشروع (`project_id`) |
| GET | `/api/v1/governance/audit-logs` | سجلات تدقيق الحوكمة |
| GET | `/api/v1/decisions` | سرد القرارات |
| GET | `/api/v1/decisions/{id}` | جلب قرار |
| GET | `/api/v1/decisions/analytics` | تحليلات القرارات |
| GET، POST، PATCH، DELETE | `/api/v1/proposals/{id}/impact-review` | مراجعة تأثير مقترح |
| GET | `/api/v1/impact-reviews` | سرد مراجعات التأثير |
| GET، POST، PUT، DELETE | `/api/v1/proposal-templates`، `/api/v1/proposal-templates/{id}` | قوالب المقترحات |

### درجات الثقة

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/trust-scores` | سرد درجات الثقة |
| GET | `/api/v1/trust-scores/{user_id}` | درجات ثقة مستخدم |
| GET | `/api/v1/trust-scores/{user_id}/history` | سجل درجات مستخدم |
| GET | `/api/v1/trust-scores/{user_id}/{domain}` | درجة مستخدم في مجال واحد |
| GET، POST | `/api/v1/trust-scores/appeals` | سرد الاستئنافات أو تقديمها (`log_id`، `reason`) |
| GET، PATCH، DELETE | `/api/v1/trust-scores/appeals/{id}` | قراءة استئناف أو مراجعته أو حذفه |

### المشاركون من الذكاء الاصطناعي ومهامه

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET، POST | `/api/v1/projects/{project_id}/ai-participants` | سرد المشاركين من الذكاء الاصطناعي أو تسجيلهم |
| GET، PATCH، DELETE | `/api/v1/projects/{project_id}/ai-participants/{id}` | قراءة مشارك من الذكاء الاصطناعي أو تحديثه أو إزالته |
| GET | `/api/v1/projects/{project_id}/ai-participants/{id}/stats` | إحصاءات المشارك من الذكاء الاصطناعي |
| GET، POST | `/api/v1/projects/{project_id}/ai/tasks` | سرد مهام الذكاء الاصطناعي أو إنشاؤها |
| POST | `/api/v1/ai/callbacks/task/{task_id}/progress` | الإبلاغ عن تقدم المهمة |
| POST | `/api/v1/ai/callbacks/task/{task_id}/complete` | إكمال مهمة |
| POST | `/api/v1/ai/callbacks/task/{task_id}/fail` | إفشال مهمة |

### رفع الملفات

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| POST | `/api/v1/upload` | رفع ملف (`multipart/form-data`، الحقل `file`، بحد أقصى 50 MB) |
| GET | `/api/v1/uploads/{file_name}` | تنزيل ملف مرفوع |

الامتدادات المقبولة: `png` و`jpg` و`jpeg` و`gif` و`webp` و`mp4` و`webm` و`mov` و`avi` و`zip` و`gz` و`tar.gz` و`log` و`txt` و`pdf` و`json` و`csv` و`xml`.

### Webhooks

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/webhooks` | سرد webhooks |
| POST | `/api/v1/workspaces/{workspace_id}/webhooks` | إنشاء webhook (`url`، `events`؛ واختياريًا `name` و`secret` و`active` و`bot_user_id`) |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | جلب webhook |
| PATCH | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | تحديث webhook |
| DELETE | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | حذف webhook |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` | سجلات التسليم |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries/{delivery_id}` | سجل تسليم واحد |

يقبل `events` هذه الأسماء الـ 14 تحديدًا: `issue.created` و`issue.updated` و`issue.assigned` و`issue.deleted` و`issue.state_changed` و`comment.created` و`comment.updated` و`comment.deleted` و`label.added` و`label.removed` و`sprint.started` و`sprint.completed` و`ai.task_completed` و`ai.task_failed`. راجع [webhooks مساحة العمل](/ar/sylvode/workspace/#webhooks).

### الإشعارات

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/notifications` | سرد الإشعارات |
| GET | `/api/v1/notifications/unread-count` | عدد غير المقروء |
| PATCH أو PUT | `/api/v1/notifications/{id}/read` | تعليم إشعار واحد كمقروء |
| PATCH أو PUT | `/api/v1/notifications/read-all` | تعليم الكل كمقروء |
| DELETE | `/api/v1/notifications/{id}` | حذف إشعار |

### البحث

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/search?q=<query>` | بحث بالسلاسل الفرعية في المهام والمشاريع والتعليقات (`type`، `limit`) |

### الإدارة

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET، POST | `/api/v1/admin/users` | سرد المستخدمين أو إنشاؤهم (مدير النظام) |
| GET، PUT، DELETE | `/api/v1/admin/users/{id}` | قراءة مستخدم أو تحديثه أو حذفه (مدير النظام) |
| PATCH | `/api/v1/admin/users/{id}/status` | تفعيل مستخدم أو تعطيله |
| PUT | `/api/v1/admin/users/{id}/password` | إعادة تعيين كلمة مرور مستخدم |
| GET | `/api/v1/admin/stats` | إحصاءات النظام |

### السلامة

يقع هذان المساران خارج `/api/v1`.

| الطريقة | نقطة النهاية | الوصف | المصادقة |
|--------|----------|-------------|------|
| GET | `/health` | الحيوية (liveness) | لا |
| GET | `/ready` | الجاهزية (readiness)، بما في ذلك فحص اتصال بقاعدة البيانات | لا |

### الخطوات التالية

- [المصادقة](#authentication) -- الرموز
- [نظرة عامة على الـ API](/ar/sylvode/api/) -- صيغة الاستجابة والاصطلاحات
- [خادم MCP](/ar/sylvode/mcp-server/) -- واجهة ملائمة للذكاء الاصطناعي
