---
title: مرجع الإعدادات
description: يقرأ Sylvode كل إعداد من ملف TOML واحد (config/sylvode.toml) ولا يقرأ أي متغيرات بيئة. مرجع لكل قسم، ولملفات compose، ولمتغيرات compose، وللتسجيل.
---
# مرجع الإعدادات

**ملف TOML واحد، دون متغيرات بيئة.** تقرأ الملفات التنفيذية `api` و`worker` و`mcp-server` و`sylvode` كل إعداد من ملف إعدادات واحد، ولا تقرأ أي متغير بيئة على الإطلاق.

- يأتي المسار من `--config <PATH>`، وقيمته الافتراضية `config/sylvode.toml` نسبةً إلى دليل عمل العملية.
- يُستخدم الملف القديم `config/openpr.toml` عند غياب الملف الجديد، مع تحذير إهمال. وإذا وُجد الاثنان، يفشل بدء التشغيل حتى يختار `--config` أحدهما.
- غياب الملف خطأ عند بدء التشغيل. لا تختلق الملفات التنفيذية أبدًا عنوان URL لقاعدة بيانات أو مفتاح توقيع.
- تُرفض المفاتيح غير المعروفة، بحيث يؤدي إعداد مكتوب بشكل خاطئ إلى فشل بدء التشغيل بدلًا من تجاهله.
- يُتحقق من بنية كل قيمة موجودة عند بدء التشغيل؛ أما ما إذا كان يجب وجود قيمة مطلوبة فيقرره الملف التنفيذي الذي يحتاج إليها. لذلك لا يحتاج النشر الخاص بـ MCP وحده إلى قسم `[database]` ولا إلى قسم `[auth]`. يُبلغ التحقق عن جميع المشكلات في خطأ واحد.

الملف `config/sylvode.example.toml` في المستودع هو المرجع المشروح:

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

تُرفض القيم التي لا تزال تحتوي على `replace_with_`، والسلاسل الفارغة، وقوالب `${...}` غير الموسّعة.

## الأقسام

| القسم | يقرؤه | المفاتيح (القيم الافتراضية بين قوسين) |
|---------|---------|--------------------------------|
| `[server]` | api، worker | `app_name` (اسم الملف التنفيذي)، `bind_addr` (القيمة الافتراضية الخاصة بكل ملف تنفيذي؛ يستمع الـ API على `0.0.0.0:8081`) |
| `[database]` | api، worker | `url` (**مطلوب**؛ عنوان URL كامل يتضمن كلمة المرور، ولا يُسجَّل أبدًا)، `max_connections` (`20`)، `min_connections` (`2`)، `connect_timeout_seconds` (`5`)، `idle_timeout_seconds` (`30`)، `acquire_timeout_seconds` (`5`) |
| `[auth]` | api، worker | `jwt_secret` (**مطلوب**؛ 16 حرفًا على الأقل، ويوصى بـ 64 حرفًا ست عشريًا)، `access_ttl_seconds` (`1296000`، 15 يومًا)، `refresh_ttl_seconds` (`1728000`، 20 يومًا)، `default_author_id` (اختياري؛ معرّف UUID حقيقي غير صفري لمستخدم)، `allow_insecure_cookies` (`false`؛ لا يُقبل إلا عندما يكون `server.bind_addr` عنوان loopback) |
| `[logging]` | الجميع | `filter` (توجيهات `tracing`؛ الافتراضي `<service>=info,tower_http=info`)، `format` -- `json` أو `text` (`json`)، `output` -- `stderr` أو `stdout` (`stderr`) |
| `[storage]` | api، worker | `backend` -- `local` أو `s3` (`local`)، `dir` (`./uploads`)؛ و`[storage.s3]` مع `endpoint` و`bucket` و`region` (`us-east-1`) و`access_key_id` و`secret_access_key` و`session_token`، ولا يُطلب إلا عندما يكون `backend = "s3"` |
| `[audit]` | worker | `operation_log_retention_days` (`30`، النطاق من `1` إلى `3650`) |
| `[migrations]` | api | `replay` (`false`)، `continue_on_error` (`false`)؛ منافذ طوارئ لمشغّل الترحيل، تُفعَّل عن قصد ثم تُعطَّل مجددًا |
| `[outbound]` | api، worker | `allowed_hosts` -- مصفوفة من سلاسل `"host"` أو `"host:port"` (`[]`)، `allow_private` (`false`) |
| `[flow]` | api, worker | `dispatch_max_attempts` (`10`)، `collab_allowed_origins` -- مصفوفة من الأصول `scheme://host[:port]` المسموح لها بفتح جلسة تعاون في الوقت الفعلي (`[]`) |
| `[mcp]` | mcp-server، sylvode | `api_url` (`http://localhost:8081`)، `bot_token` (البادئة `opr_`؛ **مطلوب** لبروتوكول النقل stdio ولأداة CLI، ولا يستخدمه `http` و`sse`)، `workspace_id` (**مطلوب**؛ معرّف UUID حقيقي غير صفري)، `transport` -- `stdio` أو `http` أو `sse` (`stdio`)، `bind_addr` (`127.0.0.1:8090`) |

أنشئ مفتاح توقيع باستخدام:

```bash
openssl rand -hex 32
```

يؤدي تدوير `auth.jwt_secret` إلى إبطال كل رمز وصول وتحديث صادر.

::: warning مفتاح متقاعد
أُزيل `mcp.auth_token`، وهو السر الوارد المشترك القديم لخادم MCP. يُرفض عند بدء التشغيل أي ملف لا يزال يحتوي عليه: احذف السطر. يصادق مستدعو HTTP وSSE الآن برمز البوت الخاص بكل منهم (راجع [خادم MCP](/ar/sylvode/mcp-server/#authentication)).
:::

### مثال: الـ API والـ worker

```toml
[server]
bind_addr = "0.0.0.0:8081"

[database]
url = "postgres://openpr:<password>@localhost:5432/openpr"

[auth]
jwt_secret = "<64 hex characters>"

[logging]
format = "text"

[storage]
backend = "local"
dir = "./uploads"
```

### مثال: خادم MCP فقط

إعدادات MCP الكاملة وحدها تتكون من ثلاثة أسطر:

```toml
[mcp]
bot_token = "opr_..."
workspace_id = "..."
```

يجب أن يكون `mcp.api_url` قابلًا للوصول من مكان تشغيل خادم MCP: `http://localhost:8081` من المضيف، و`http://api:8080` من داخل شبكة compose.

### الطلبات الصادرة {#outbound-requests}

يُتحقق من تسليمات webhook ومهام الذكاء الاصطناعي عند تهيئة نقطة نهاية، ومرة أخرى قبل كل تسليم. تُرفض نقطة النهاية التي يُحَل مضيفها إلى عنوان loopback أو خاص أو link-local أو داخلي بأي شكل آخر، ولا تُتبَع عمليات إعادة التوجيه. يسرد `outbound.allowed_hosts` الاستثناءات، وتُطابَق حرفيًا ودون حساسية لحالة الأحرف؛ وتُرفض أحرف البدل وعناوين URL والمسارات عند بدء التشغيل. يعطّل `outbound.allow_private = true` الفحص، وهو مخصص فقط لشبكة مغلقة تتحكم فيها.

```toml
[outbound]
allowed_hosts = ["webhook:9090", "api:8080", "mcp-server:8090", "frontend:80"]
allow_private = false
```

## التجاوزات عبر سطر الأوامر

ملف الإعدادات هو المصدر الوحيد للإعدادات، لكن بعض خيارات سطر الأوامر تتجاوزه:

| الملف التنفيذي | الخيارات |
|--------|-------|
| `api` | `--config`، `--build-info` (يطبع مصدر البناء بصيغة JSON ثم يخرج) |
| `worker` | `--config`، `--concurrency` (الافتراضي `4`؛ مُضاعِف لحجم الدفعة في كل استطلاع) |
| `mcp-server` | `--config`، `--api-url`، `--bot-token`، `--workspace-id`، `--format`؛ ويضيف `serve` الخيارين `--transport` و`--bind-addr` |
| `sylvode` | `--config`، `--api-url`، `--bot-token`، `--format`؛ وتضيف أوامر مساحة العمل `--workspace-id` |

الرمز الممرَّر عبر سطر الأوامر يمكن للعمليات المحلية الأخرى قراءته؛ احتفظ بالأسرار في الملف.

## ملفات Docker Compose {#docker-compose-files}

يُنشئ `scripts/start.sh` ملفَي إعدادات لمكدس compose ويركّب كلًّا منهما للقراءة فقط على `/app/config/sylvode.toml` في حاوياته:

| الملف | يُركَّب في | المحتوى |
|------|--------------|----------|
| `config/sylvode.compose.toml` | `api`، `worker` | `[server] bind_addr = "0.0.0.0:8080"`، و`[database]` يشير إلى الخدمة `postgres`، و`[auth] jwt_secret` عشوائي، و`[logging]`، و`[storage] dir = "/app/uploads"`، و`[migrations]`، و`[outbound]` |
| `config/sylvode.compose.mcp.toml` | `mcp-server` | `[logging]` و`[mcp]` فقط، مع `api_url = "http://api:8080"`؛ دون عنوان URL لقاعدة بيانات ودون مفتاح توقيع |

يحتوي الملفان على أسرار مُولَّدة. يُكتبان بالوضع `644` حتى يتمكن مستخدم الحاوية من قراءتهما؛ لذا احمِ دليل النشر بدلًا من ذلك، ولا تودعهما في المستودع أبدًا.

يشغّل ملف compose خادم MCP مع `--transport http --bind-addr 0.0.0.0:8090`، وهما يتجاوزان الملف.

يتحقق `scripts/start.sh` من الملفين مقابل المفاتيح التي يعرفها قبل تشغيل المكدس (يشغّل `bash scripts/start.sh --check-config` التحقق فقط). لا يقبل فحصه بعد القسم `[flow]` ولا `auth.allow_insecure_cookies`، لذا يفشل ملف compose الذي يستخدمهما في ذلك الفحص رغم أن الملفات التنفيذية تقبلهما.

## متغيرات Docker Compose {#docker-compose-variables}

لا يقرأ `.env` إلا `docker compose` وصورة PostgreSQL. وهو ليس إعدادات للتطبيق.

| المتغير | الافتراضي | الغرض |
|----------|---------|---------|
| `POSTGRES_PASSWORD` | يولّده `scripts/start.sh` | كلمة مرور تمهيد PostgreSQL؛ يجب أن تطابق كلمة المرور في `database.url` |
| `SYLVODE_BIND_HOST` | `127.0.0.1` | واجهة المضيف التي تُنشر عليها المنافذ |
| `SYLVODE_API_PORT` | `8081` | منفذ الـ API المنشور (منفذ الحاوية `8080`) |
| `SYLVODE_FRONTEND_PORT` | `3000` | منفذ الواجهة الأمامية المنشور (منفذ الحاوية `80`) |
| `SYLVODE_MCP_PORT` | `8090` | منفذ MCP المنشور |
| `SYLVODE_RUNTIME_BASE` | `debian:bookworm-slim`؛ ويطابقه `scripts/start.sh` مع مضيف Debian | صورة التشغيل الأساسية لـ `Dockerfile.prebuilt`؛ يجب أن تتضمن glibc لا يقل حداثة عن الموجود على المضيف |
| `SYLVODE_FRONTEND_DOCKERFILE` | `Dockerfile` | يقدّم `Dockerfile.prebuilt` مجلد `frontend/build` موجودًا مسبقًا بدلًا من البناء |
| `SYLVODE_APP_CONFIG_PATH`، `SYLVODE_MCP_CONFIG_PATH` | `./config/sylvode.compose.toml`، `./config/sylvode.compose.mcp.toml` | ملفات الإعدادات المراد تركيبها؛ يعيّنها `scripts/start.sh` |
| `SYLVODE_WEBHOOK_PORT`، `SYLVODE_WEBHOOK_IMAGE`، `SYLVODE_WEBHOOK_CONFIG` | `9090`، `ghcr.io/sylvode/sylvode-webhook:latest`، `./config/sylvode-webhook.example.toml` | الخدمة الاختيارية `webhook` ضمن الملف الشخصي `connectors`؛ لا يوجد اسم الصورة هذا إلا بدءًا من أول إصدار من Sylvode Webhook بعد 0.3.3، راجع [النشر باستخدام Docker](/ar/sylvode/deployment/#webhook) |
| `SYLVODE_COMPOSE_STAGED` | `0` | القيمة `1` تجعل `scripts/start.sh` يشغّل الخدمات واحدة تلو الأخرى (لـ podman-compose) |

لا يزال `scripts/start.sh` يقرأ الأسماء القديمة `OPENPR_*` و`MCP_SERVER_PORT`، مع تحذير إهمال؛ راجع [الترحيل من OpenPR](/ar/sylvode/getting-started/installation#migrating-from-openpr).

## التسجيل

يحل `[logging]` محل `RUST_LOG`: المستوى جزء من ملف الإعدادات، وليس من الصدفة (shell) المحيطة.

```toml
[logging]
filter = "api=debug,tower_http=info,sea_orm=warn"
format = "text"
output = "stderr"
```

يأخذ `filter` توجيهات `tracing-subscriber` ويُتحقق منه عند بدء التشغيل. يستخدم بروتوكول النقل stdio في خادم MCP المخرج stdout لـ JSON-RPC، لذا يسجّل دائمًا إلى stderr ويُبلغ بأن `output = "stdout"` قد تم تجاوزه.

## الخطوات التالية

- [النشر عبر Docker](/ar/sylvode/deployment/#docker) -- مكدس compose
- [النشر في بيئة الإنتاج](/ar/sylvode/deployment/#production) -- الوكيل العكسي والأسرار والنسخ الاحتياطية
- [التثبيت](/ar/sylvode/getting-started/installation) -- البدء
