---
title: الترحيل من OpenPR
description: كان اسم Sylvode سابقًا OpenPR. تسرد هذه الصفحة كل اسم تغيّر، والأسماء التي تبقى دون تغيير، وتحذيرات الإهمال، وقواعد التعارض، وتسلسل الترقية.
---

# الترحيل من OpenPR

كان اسم Sylvode سابقًا **OpenPR**. أصبح المنتج وأداة سطر الأوامر الخاصة به وملفات الإعدادات ومتغيرات compose ومعرّفات URI لموارد MCP وأرشيفات الإصدارات وترويسات البروتوكول وخدمة webhook المرافقة تحمل اسم Sylvode الآن. بياناتك لا تنتقل: تحتفظ REST API وأسماء أدوات MCP وكائنات قاعدة البيانات وواجهة ABI للإضافات بمعرّفاتها الحالية، ولا يلزم أي تغيير لاسم قاعدة البيانات أو دليل البيانات.

## فترة التوافق

- يبقى كل اسم قديم مذكور أدناه **عاملًا طوال سلسلة 1.x**، ويمر عبر مسار الشيفرة نفسه الذي يمر به اسمه الجديد.
- بدءًا من **v1.0**، يؤدي استخدام اسم قديم إلى **تحذير إهمال** يذكر الاسم القديم وبديله وأقرب إصدار قد يُزال فيه.
- لن تُزال الأسماء القديمة **قبل v2.0**، ولن يحدث ذلك إلا بعد قرار إزالة منفصل ومقبول. لا يزيل v1.0 أي شيء.

أين يظهر التحذير:

| الاسم القديم المستخدم | المكان | نص التحذير |
|---|---|---|
| `mcp-server <command>` لأي أمر باستثناء `serve` | stderr، مرة واحدة لكل عملية | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | لا يوجد | اسم الملف التنفيذي للخادم تسمية خدمة مستقرة ولا يُصدر تحذيرًا على أي بروتوكول نقل. |
| `config/openpr.toml` عُثر عليه عبر الاكتشاف الافتراضي | سطر سجل `warn` واحد لكل عملية في `api` و`worker` و`mcp-server` و`sylvode` | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `config/openpr.compose.toml` أو `config/openpr.compose.mcp.toml` اختاره `scripts/start.sh` | stderr، مرة واحدة لكل ملف في كل تشغيل | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| متغير compose من نوع `OPENPR_*` أو `MCP_SERVER_PORT` يقرؤه `scripts/start.sh` | stderr، مرة واحدة لكل متغير في كل تشغيل | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| معرّف URI لمورد MCP يبدأ بـ `openpr://` | نتيجة `resources/read` | `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}` بجانب `_meta.canonical_uri`، على كل بروتوكول نقل |

تعرض نصوص الأمثلة أمرًا أو ملفًا أو متغيرًا واحدًا؛ أما السطر الفعلي فيذكر ما استخدمته أنت. لا تظهر في تحذير CLI إلا أسماء الأوامر الفرعية، ولا تظهر قيم الوسائط أبدًا. لا يُصدر `--config config/openpr.toml` الصريح أي تحذير. لا تحمل قراءة `sylvode://` الحقل `_meta.deprecation`، ويبقى محتوى المورد دون تغيير، ولا تُعيد نقاط نهاية السرد إلا معرّفات `sylvode://`.

لا يغيّر التحذير أبدًا المخرجات القياسية أو رمز الخروج، ولا يؤدي الفشل في طباعة تحذير إلى فشل الأمر أبدًا.

## ما الذي تغيّر اسمه

### نقاط دخول المنتج

| الاسم القديم | الاسم الجديد |
|---|---|
| `mcp-server` مستخدمًا كأداة CLI (`projects`، `work-items`، `comments`، `labels`، `sprints`، `search`، `files`، `operation-logs`، `tools`) | `sylvode` بالأوامر نفسها؛ المخرجات القياسية ورموز الخروج متطابقة تحت الاسمين |
| `config/openpr.toml`، `config/openpr.compose.toml`، `config/openpr.compose.mcp.toml` (الاكتشاف الافتراضي) | `config/sylvode.toml`، `config/sylvode.compose.toml`، `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`، `OPENPR_API_PORT`، `OPENPR_FRONTEND_PORT`، `MCP_SERVER_PORT`، `OPENPR_RUNTIME_BASE`، `OPENPR_FRONTEND_DOCKERFILE`، `OPENPR_WEBHOOK_PORT`، `OPENPR_WEBHOOK_IMAGE`، `OPENPR_WEBHOOK_CONFIG` (متغيرات compose) | `SYLVODE_BIND_HOST`، `SYLVODE_API_PORT`، `SYLVODE_FRONTEND_PORT`، `SYLVODE_MCP_PORT`، `SYLVODE_RUNTIME_BASE`، `SYLVODE_FRONTEND_DOCKERFILE`، `SYLVODE_WEBHOOK_PORT`، `SYLVODE_WEBHOOK_IMAGE`، `SYLVODE_WEBHOOK_CONFIG` |
| معرّفات URI لموارد MCP بالصيغة `openpr://` | `sylvode://` |
| أرشيفات الإصدارات `openpr-<target>` | `sylvode-<target>` (يحتوي الأرشيف `openpr-<target>` على الملفات التنفيذية نفسها) |
| المستودع `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`؛ يعيد GitHub توجيه العنوان القديم لعمليات الاستنساخ والجلب وروابط الويب، لذا تظل النسخ المستنسخة الحالية تعمل. شغّل `git remote set-url origin https://github.com/sylvode/sylvode.git` لتوجيه النسخة المستنسخة إلى العنوان الجديد |

لا يقرأ متغيرات compose أعلاه إلا `docker compose` و`scripts/start.sh`: لا تقرأ `api` و`worker` و`mcp-server` أي متغيرات بيئة على الإطلاق، وتأخذ كل إعداد من ملف إعدادات TOML. الإعدادات التطبيقية التي كانت الإصدارات الأقدم تأخذها من متغيرات البيئة، مثل عنوان URL لقاعدة البيانات وسر JWT وعنوان API الخاص بخادم MCP ورمز البوت ومساحة العمل، أصبحت الآن مفاتيح في ذلك الملف؛ راجع [مرجع الإعدادات](../configuration/).

أوامر Flow (`features`، `objects`، `collections`، `records`، `collab`، `deliveries`) موجودة فقط تحت `sylvode`، و`serve` موجود فقط تحت `mcp-server`.

### خدمة Webhook

| الاسم القديم | الاسم الجديد |
|---|---|
| اسم العرض OpenPR Webhook | Sylvode Webhook |
| الملف التنفيذي `openpr-webhook` | `sylvode-webhook` |
| الصورة `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook` (البصمة نفسها) |
| الأرشيف `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| ترويسة التوقيع الواردة `X-OpenPR-Signature` | `X-Sylvode-Signature` (أو `X-Webhook-Signature`) |
| متغير البيئة `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| هدف `RUST_LOG` المسمى `openpr_webhook` | `sylvode_webhook` |
| الخدمة `openpr-webhook.service` / وكيل التشغيل `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

يكتب كل اسم webhook قديم سطر إهمال واحدًا إلى stderr لكل عملية عند استخدامه. راجع [Sylvode Webhook](/ar/sylvode-webhook/) للتفاصيل.

### ترويسات البروتوكول

| السطح | المعرّف الجديد | التوافق |
|---|---|---|
| ترويسات الإسناد من MCP إلى الـ API | `X-Sylvode-MCP-Tool`، `X-Sylvode-MCP-Surface` | يرسل `mcp-server` أيضًا `X-OpenPR-MCP-Tool` و`X-OpenPR-MCP-Surface` بالقيم نفسها طوال 1.x، بحيث يُسند `mcp-server` الجديد الاستدعاءات بشكل صحيح مع API أقدم؛ ويقبل الـ API أيًّا من المجموعتين منفردة. |
| ترويسات تنزيل حزمة المرفقات | `X-Sylvode-Attachment-Count`، `X-Sylvode-Attachment-File-Count` | يُعيد الـ API أيضًا `X-OpenPR-Attachment-Count` و`X-OpenPR-Attachment-File-Count` بالقيم نفسها. |
| ترويسة `User-Agent` لـ webhook الصادر | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | يبقى الرمز القديم في جزء التعليق. راجع [تغيير السلوك](#user-agent) أدناه. |

## ما الذي يبقى كما هو

هذه معرّفات مستقرة. لا يتغيّر اسمها ولا توجد خطة لإزالتها:

- بادئة REST API `/api/v1` ومعرّفات المخطط الخاصة بها
- أسماء أدوات MCP ومخططات مدخلاتها ومخرجاتها
- أسماء قاعدة البيانات والدور والجداول والأعمدة وسجل الترحيل، مثل قاعدة البيانات والدور `openpr`
- واجهة ABI للإضافات: `openpr_alloc` و`openpr_invoke` و`openpr_plugin_abi_version` و`openpr-plugin-v1.wit`
- بادئة رمز البوت `opr_`
- تسميات خدمات compose `api` و`worker` و`mcp-server` و`frontend`، واسم شبكة compose `openpr-network`
- الملف التنفيذي للخدمة `mcp-server serve`
- `OPENPR_TEST_DATABASE_URL`، وهو متغير للتطوير وCI
- مستودع webhook `https://github.com/sylvode/sylvode`

## قواعد التعارض

عندما تتعارض المدخلات القديمة والجديدة، يرفض Sylvode التخمين:

- **وجود ملفَي الإعدادات معًا.** إذا وُجد `config/sylvode.toml` و`config/openpr.toml` معًا، يفشل بدء التشغيل. مرّر `--config <path>` لاختيار أحدهما صراحةً ما دمت تحتفظ بالاثنين.
- **تعارض متغيرات compose.** إذا عُيِّن متغير `SYLVODE_*` ونظيره القديم كلاهما بقيمتين مختلفتين، يتوقف `scripts/start.sh` بخطأ. القيم المتساوية مقبولة.
- **تعارض ترويسات الإسناد.** إذا حملت الترويسة القياسية والترويسة القديمة لحقل واحد، أو تكرارات أيٍّ منهما، قيمًا مختلفة، يرفض الـ API الطلب برمز الغلاف `401` بدلًا من اختيار إحداها.
- **تعارض ترويسات توقيع webhook.** يرفض Sylvode Webhook الطلب بـ `401` عندما تحمل ترويسات التوقيع توقيعات مختلفة، حتى لو كان أحدها صالحًا.
- **تعارض متغيرات الوضع الآمن.** يرفض Sylvode Webhook البدء عندما يختلف `SYLVODE_WEBHOOK_SAFE_MODE` عن `OPENPR_WEBHOOK_SAFE_MODE`.

## تغيير السلوك: User-Agent في webhook {#user-agent}

لا يمكن لترويسة `User-Agent` أن تحمل إلا قيمة واحدة، لذا لا يمكن إرسالها تحت الاسمين معًا. ترسل webhooks الصادرة الآن:

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

تحمل `request_headers` المحفوظة مع كل سجل تسليم القيمة نفسها.

- المستقبِلات التي تبحث عن `OpenPR-Webhook/1.0` **في أي موضع** من الترويسة تستمر في العمل.
- المستقبِلات التي تقارن الترويسة **حرفيًا** بـ `OpenPR-Webhook/1.0`، أو تتحقق من أنها **تبدأ بـ** `OpenPR-Webhook/`، تتوقف عن المطابقة. حدّثها لتقبل `Sylvode-Webhook/` قبل ترقية المُرسِل.

## تسلسل الترقية

1. خذ نسخة احتياطية من قاعدة البيانات والإعدادات الحالية.
2. ثبّت الملفات التنفيذية الجديدة. تستمر استدعاءات `mcp-server` الحالية وملف الإعدادات القديم في العمل؛ لكنها تطبع الآن تحذيرات الإهمال المذكورة أعلاه.
3. استبدل `mcp-server <command>` بـ `sylvode <command>` في السكربتات. المخرجات ورموز الخروج متطابقة.
4. انسخ الإعدادات القديمة إلى اسم ملف Sylvode (مثلًا `config/openpr.toml` إلى `config/sylvode.toml`)، وقارن بين الملفين، ثم احذف الملف القديم أو أرشفه قبل الاعتماد على الاكتشاف الافتراضي.
5. انقل متغيرات compose إلى أسمائها `SYLVODE_*` دون تعريف قيم متعارضة. لا يلزم أي تغيير لاسم دليل البيانات أو قاعدة البيانات.
6. حدّث مستقبِلات webhook التي تطابق `User-Agent` حرفيًا أو كبادئة.
7. اقرأ موارد MCP عبر معرّفات `sylvode://`.

الرجوع إلى الإصدار السابق آمن: فهو يحتفظ بكل الأسماء القديمة، ويتجاهل الترويسات الجديدة والتحذيرات و`_meta.deprecation`.
