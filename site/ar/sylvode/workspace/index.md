---
title: إدارة مساحة العمل
description: مساحات العمل هي الوحدة التنظيمية العليا في Sylvode. تعرّف على كيفية إنشاء مساحات العمل وتهيئتها وإدارتها.
---
# إدارة مساحة العمل

**مساحة العمل** هي الوحدة التنظيمية العليا في Sylvode. لكل مساحة عمل مشاريعها وأعضاؤها ووسومها ورموز البوت وwebhooks وسير العمل الخاصة بها، ويمكن للمستخدمين الانتماء إلى عدة مساحات عمل.

## إنشاء مساحة عمل

بعد تسجيل الدخول، افتح **Workspace** وأنشئ مساحة عمل بالحقول التالية:

| الحقل | مطلوب | الوصف |
|-------|----------|-------------|
| الاسم | نعم | اسم العرض (مثل "Engineering Team") |
| الـ Slug | نعم | معرّف مناسب لعناوين URL؛ تولّده واجهة الويب من الاسم |

يصبح المستخدم المُنشئ **مالك** (owner) مساحة العمل.

## بنية مساحة العمل

```mermaid
graph TB
    WS["Workspace"]
    WS --> P1["Project A<br/>(key: PROJ)"]
    WS --> P2["Project B<br/>(key: API)"]
    WS --> M["Members<br/>owner · admin · member"]
    WS --> BOT["Bot tokens<br/>(opr_ prefix)"]
    WS --> WH["Webhooks"]
    WS --> WF["Workflows"]
    WS --> LB["Labels"]

    P1 --> I1["Issues"]
    P1 --> S1["Sprints"]
    P2 --> I2["Issues"]
    P2 --> S2["Sprints"]
```

تُنشأ الوسوم لكل مساحة عمل؛ راجع [الوسوم](/ar/sylvode/issues/#labels).

## صفحات مساحة العمل

تجمع واجهة الويب إدارة مساحة العمل في الصفحات التالية:

- **Projects** -- مشاريع مساحة العمل. راجع [المشاريع](#projects).
- **Members** -- إضافة مستخدمين موجودين، وتغيير الأدوار، وإزالة الأعضاء، وإدارة رموز البوت. راجع [الأعضاء](#members).
- **Webhooks** -- نقاط نهاية webhook الصادرة للتكاملات الخارجية.
- **Workflows** -- حالات سير العمل المخصصة. راجع [حالات سير العمل](/ar/sylvode/issues/#workflow).
- **Connections** -- سجلات العمليات (البيانات الوصفية فقط) الخاصة ببوتات مساحة العمل.
- **Flow** -- صفحات Flow ومتصفحاته ومجموعاته (Collections) الخاصة بمساحة العمل.
- **Settings** -- إعادة تسمية مساحة العمل (يُعرض الـ slug للقراءة فقط) أو حذفها.

## الوصول عبر الـ API

```bash
# List workspaces
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces

# Get workspace details
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>
```

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| POST | `/api/v1/workspaces` | إنشاء مساحة عمل (`slug`، `name`) |
| GET | `/api/v1/workspaces` | سرد مساحات العمل |
| GET | `/api/v1/workspaces/{id}` | جلب مساحة عمل |
| PUT | `/api/v1/workspaces/{id}` | تحديث `name` أو `slug` |
| DELETE | `/api/v1/workspaces/{id}` | حذف مساحة عمل |

## Webhooks {#webhooks}

تسلّم webhooks مساحة العمل الأحداث إلى نقطة نهاية HTTP، موقّعة بـ HMAC-SHA256 في `X-Webhook-Signature: sha256=<hex>`. تُدار تحت `/api/v1/workspaces/{workspace_id}/webhooks`.

يمكن لـ webhook الاشتراك في هذه الأحداث الـ 14 تحديدًا؛ ويرفض الـ API أي اسم حدث آخر عند إنشاء webhook أو تحديثه:

| المجال | الأحداث |
|------|--------|
| المهام | `issue.created`، `issue.updated`، `issue.assigned`، `issue.deleted`، `issue.state_changed` |
| التعليقات | `comment.created`، `comment.updated`، `comment.deleted` |
| الوسوم | `label.added`، `label.removed` |
| السبرينت | `sprint.started`، `sprint.completed` |
| مهام الذكاء الاصطناعي | `ai.task_completed`، `ai.task_failed` |

تعرض صفحة **Webhooks** في واجهة الويب الأحداث `issue.created` و`issue.updated` و`comment.created`؛ استخدم الـ API للاشتراك في البقية. يُرسل كل تسليم مرة واحدة ويُسجَّل مع ترويسات الطلب وحالة الاستجابة ومحتواها؛ لا توجد إعادة محاولة تلقائية. تُسرد سجلات التسليم تحت `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries`.

يحمل كل تسليم الترويسات `Content-Type: application/json` و`User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` و`X-Webhook-Signature` و`X-Webhook-Event` و`X-Webhook-Delivery`. تُرفض نقاط النهاية التي تُحَل إلى عناوين خاصة أو داخلية ما لم تكن مدرجة في [`[outbound]`](../configuration/#outbound-requests). Sylvode Webhook مستقبِل يوزّع هذه التسليمات على الوكلاء.

## الوصول عبر MCP

يعمل خادم MCP وأداة `sylvode` CLI ضمن مساحة العمل المحددة بـ `mcp.workspace_id` في ملف الإعدادات، ولا يعمل رمز البوت إلا في مساحة العمل الخاصة به. تعمل أدوات MCP مثل `projects.list` على تلك المساحة؛ ولا يمكن اختيارها لكل استدعاء على حدة.

## الخطوات التالية

- [المشاريع](#projects) -- إنشاء المشاريع وإدارتها في مساحة عمل
- [الأعضاء والأذونات](#members) -- الأعضاء والأدوار ورموز البوت

---

## إدارة المشاريع {#projects}

يعيش **المشروع** داخل مساحة عمل ويحتوي على المهام والسبرينت والنماذج والموارد ومقترحات الحوكمة. لكل مشروع **مفتاح** (مثل `API` و`FRONT` و`OPS2`) يُستخدم بادئةً لمعرّفات مهامه.

### إنشاء مشروع

في مساحة العمل، افتح **Projects** وأنشئ مشروعًا:

| الحقل | مطلوب | الوصف | مثال |
|-------|----------|-------------|---------|
| الاسم | نعم | اسم العرض | "Backend API" |
| المفتاح | نعم | أحرف إنجليزية كبيرة وأرقام فقط | "API" |
| نوع المشروع | لا | نوع السيناريو مثل `code_project` | `code_project` |
| الوصف | لا | ملخص المشروع | "REST API and business logic" |

تجمع معرّفات المهام بين المفتاح ورقم تسلسلي خاص بكل مشروع: `API-1` و`API-2` وهكذا.

يمكن أيضًا إنشاء مشروع من قالب سيناريو (`scenario_template_key`)، فيثبّت سير العمل والنماذج والموارد الخاصة به؛ ويسرد `GET /api/v1/scenario-templates` هذه القوالب.

### عروض المشروع

توفر واجهة الويب العروض التالية لكل مشروع:

- **Issues** -- عرض القائمة مع المرشحات والبحث.
- **Board** -- عرض الكانبان مع عمود واحد لكل حالة من حالات سير العمل.
- **Cycles** -- تخطيط السبرينت. راجع [السبرينت](/ar/sylvode/issues/#sprints).
- **Forms** -- نماذج الأعمال الشاملة وسجلاتها.

### مرجع الـ API

```bash
# List projects in a workspace
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects

# Create a project
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"name": "Backend API", "key": "API"}'

# Get a project
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/projects/<project_id>
```

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/projects` | إنشاء مشروع (`key`، `name`؛ واختياريًا `description` و`type_key` و`type_settings` و`scenario_template_key`) |
| GET | `/api/v1/workspaces/{workspace_id}/projects` | سرد المشاريع |
| GET | `/api/v1/projects/{id}` | جلب مشروع |
| PUT | `/api/v1/projects/{id}` | تحديث مشروع |
| DELETE | `/api/v1/projects/{id}` | حذف مشروع |
| GET | `/api/v1/export/project/{id}` | تصدير مشروع |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | استيراد مشروع |

### أدوات MCP

| الأداة | المعاملات المطلوبة | الوصف |
|------|---------------------|-------------|
| `projects.list` | -- | سرد مشاريع مساحة عمل البوت |
| `projects.get` | `project_id` | جلب تفاصيل المشروع |
| `projects.create` | `key`، `name` | إنشاء مشروع |
| `projects.update` | `project_id` | تحديث الاسم أو المفتاح أو الوصف أو النوع |
| `projects.delete` | `project_id` | حذف مشروع |

توفر أداة `sylvode` CLI الأوامر `projects list` و`projects get <ID>` و`projects create --key <KEY> --name <NAME>`؛ راجع [CLI](/ar/sylvode/cli/).

### الخطوات التالية

- [المهام](/ar/sylvode/issues/) -- إنشاء المهام وإدارتها في المشاريع
- [الأعضاء](#members) -- أدوار مساحة العمل

---

## الأعضاء والأذونات {#members}

في Sylvode طبقتان من الأدوار:

- **أدوار النظام** على حساب المستخدم: `admin` أو `user`. يصبح أول حساب يُنشأ `admin`؛ ويدير مديرو النظام حسابات المستخدمين ضمن **Admin → Users**.
- **أدوار مساحة العمل** على كل عضوية: `owner` أو `admin` أو `member`.

### أدوار مساحة العمل

| الدور | كيفية إسناده | ما يمكنه فعله |
|------|--------------------|----------------|
| **owner** | المستخدم الذي أنشأ مساحة العمل | كل ما يستطيعه المدير، بالإضافة إلى إسناد أدوار `admin` أو تغييرها. لا يمكن تغيير دور المالك ولا إزالته. |
| **admin** | يُختار عند إضافة عضو أو تعديله | إضافة الأعضاء وإزالتهم، وتغيير أدوار `member`، وإنشاء رموز البوت وإلغاؤها، وتحديث إعدادات مساحة العمل. لا يستطيع المدير إسناد دور `admin` ولا تغيير مدير آخر. |
| **member** | يُختار عند إضافة عضو أو تعديله | العمل في مشاريع مساحة العمل. لا يستطيع الأعضاء إضافة أعضاء أو إزالتهم. |

### إضافة الأعضاء

الأعضاء هم حسابات مستخدمين موجودة؛ ولا توفر واجهة الويب دعوة عبر البريد الإلكتروني. افتح **Workspace → Members**، وابحث عن مستخدم بالاسم أو البريد الإلكتروني، واختر `admin` أو `member`، ثم أضفه. المستخدم الذي ليس لديه حساب بعد يجب أن يُنشئه أولًا مدير نظام ضمن **Admin → Users**.

### إدارة الأعضاء

من قائمة الأعضاء يمكنك تغيير دور عضو بين `admin` و`member` (وفقًا للقواعد أعلاه) وإزالة عضو.

### أنواع المستخدمين

لحسابات المستخدمين نوع كيان:

| النوع | الوصف | يُنشئه |
|------|-------------|------------|
| `human` | شخص يسجّل الدخول بالبريد الإلكتروني وكلمة المرور | التسجيل الأول، أو مدير نظام |
| `bot` | الهوية التي تقف خلف رمز بوت | إنشاء رمز بوت |

يؤدي إنشاء رمز بوت أيضًا إلى إنشاء مستخدم بوت يحمل اسم العرض الخاص بالرمز. يظهر في خلاصات النشاط وسجلات التدقيق، ولا يمكن لمستخدمي البوت تسجيل الدخول بكلمة مرور.

### رموز البوت {#bot-tokens}

تتيح رموز البوت لمساعدي الذكاء الاصطناعي وخادم MCP وأداة `sylvode` CLI وغيرها من الأدوات استدعاء الـ API. كل رمز:

- يحمل البادئة `opr_` ولا يُعرض إلا مرة واحدة عند إنشائه؛
- ينتمي إلى مساحة عمل واحدة؛
- يحمل **أذونات**: `read` (طرق HTTP الآمنة)، أو `write` (يضيف الطرق غير الآمنة)، أو `admin` (يُحتسب أيضًا مديرًا لمساحة العمل)؛ كل إذن يتضمن ما قبله، والقيمة الافتراضية `read`؛
- يرتبط بـ **سطح نقل** واحد: `rest` (الافتراضي) أو `mcp_http` أو `mcp_sse` أو `mcp_stdio` أو `cli` أو `cli_tools_call`. يرفض الـ API الرمز المقدَّم عبر بروتوكول نقل مختلف عن الذي أُنشئ له؛
- قد يكون له وقت انتهاء صلاحية.

لا يستطيع إنشاء رموز البوت أو إلغاءها إلا مالكو مساحة العمل ومديروها.

#### إنشاء رمز بوت

في واجهة الويب، تُنشئ **Workspace → Members** الرموز باسم عرض وأذونات. تستخدم هذه الرموز السطح الافتراضي `rest`، لذا فهي مخصصة لاستدعاء REST API مباشرة.

لخادم MCP أو لأداة CLI، أنشئ الرمز عبر الـ API واختر السطح الذي سيُستخدم معه -- `mcp_stdio` لعميل MCP عبر stdio، و`mcp_http` أو `mcp_sse` لعميل خادم MCP مشترك، و`cli` لأداة `sylvode` CLI:

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token of a workspace owner or admin>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
```

تحتوي الاستجابة على `token` الخام مرة واحدة. انسخه فورًا.

#### استخدام رموز البوت

يوضع الرمز الخاص ببروتوكول نقل MCP stdio أو بأداة CLI في القسم `[mcp]` من ملف الإعدادات:

```toml
[mcp]
bot_token = "opr_your_token_here"
workspace_id = "your-workspace-uuid"
```

يرسل عميل خادم MCP المشترك عبر HTTP أو SSE رمزه الخاص في `Authorization: Bearer opr_...`. أما رمز `rest` فيُستخدم مباشرة مع الـ API:

```bash
curl -H "Authorization: Bearer opr_your_token_here" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

### مرجع الـ API

| الطريقة | نقطة النهاية | الوصف |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | سرد الأعضاء |
| POST | `/api/v1/workspaces/{workspace_id}/members` | إضافة عضو (`user_id`، `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | تغيير دور عضو (`role`) |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | إزالة عضو |
| GET | `/api/v1/workspaces/{workspace_id}/users` | البحث عن مستخدمين لإضافتهم (`search`، `limit`) |
| GET | `/api/v1/workspaces/{workspace_id}/bots` | سرد رموز البوت |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | إنشاء رمز بوت (`name`؛ واختياريًا `permissions` و`transport_surface` و`expires_at`) |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | إلغاء رمز بوت |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | سرد سجلات عمليات البوت (البيانات الوصفية فقط) |

### أدوات MCP

| الأداة | الوصف |
|------|-------------|
| `members.list` | سرد أعضاء مساحة العمل وأدوارهم |
| `bot_operation_logs.list` | سرد سجلات عمليات البوت (البيانات الوصفية فقط) |

### الخطوات التالية

- [إدارة مساحة العمل](/ar/sylvode/workspace/) -- إعدادات مساحة العمل
- [خادم MCP](/ar/sylvode/mcp-server/) -- استخدام رموز البوت مع مساعدي الذكاء الاصطناعي
