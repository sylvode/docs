---
title: النشر في بيئة الإنتاج
description: انشر Sylvode في بيئة الإنتاج خلف وكيل عكسي مع HTTPS، وبأسرار حقيقية في ملفات الإعدادات، ونسخ احتياطية لـ PostgreSQL، وقائمة تحقق أمنية.
---

# النشر في بيئة الإنتاج

يغطي هذا الدليل تشغيل مكدس compose المرفق في بيئة الإنتاج مع HTTPS ووكيل عكسي وأسرار حقيقية ونسخ احتياطية.

## البنية المعمارية

```mermaid
graph LR
    INTERNET["Internet<br/>:443"] --> PROXY["Reverse proxy<br/>(Caddy or nginx), TLS"]
    PROXY --> FE["frontend<br/>127.0.0.1:3000"]
    FE -->|"/api"| API["api<br/>container :8080"]
    PROXY -.->|"optional"| MCP["mcp-server<br/>127.0.0.1:8090"]
    MCP --> API
    API --> PG["postgres"]
    WORKER["worker"] --> PG
```

يقدّم nginx الخاص بالواجهة الأمامية واجهة الويب ويمرّر `/api` إلى الـ API، لذا يخدم اسم مضيف عام واحد أمام المنفذ `3000` كليهما. ينشر مكدس compose منافذه على `127.0.0.1` افتراضيًا، مما يبقيها قابلة للوصول فقط عبر الوكيل العكسي على المضيف نفسه.

## المتطلبات المسبقة

- مضيف مع Docker والإضافة `docker compose` (أو Podman)، وسلسلة أدوات Rust، وPython 3.11+، كما هو مذكور في [التثبيت](../getting-started/installation#prerequisites)
- اسم نطاق يشير إلى المضيف

## الخطوة 1: إنشاء الإعدادات ومراجعتها

```bash
git clone https://github.com/sylvode/sylvode.git /opt/sylvode
cd /opt/sylvode
bash scripts/start.sh --check-config
```

يكتب هذا `.env` و`config/sylvode.compose.toml` و`config/sylvode.compose.mcp.toml` بقيم تمهيد عشوائية ويتحقق منها، دون تشغيل أي شيء. قبل الإطلاق:

- راجع `config/sylvode.compose.toml`: القيمة `[auth] jwt_secret` قيمة عشوائية من 64 حرفًا ست عشريًا؛ استبدلها إذا كنت تحتاج إلى قيمة محددة (`openssl rand -hex 32`). يؤدي تدويرها لاحقًا إلى إبطال كل رمز صادر.
- يجب أن تبقى `POSTGRES_PASSWORD` في `.env` وكلمة المرور داخل `database.url` متطابقتين؛ ويرفض `scripts/start.sh` المتابعة عندما تختلفان. لا تطبّق صورة PostgreSQL كلمة المرور إلا عند تهيئة وحدة تخزين فارغة.
- يحتوي `config/sylvode.compose.mcp.toml` على قيم نائبة لـ `bot_token` و`workspace_id` لا تفعل سوى اجتياز التحقق. استبدل `workspace_id` بمعرّف UUID لمساحة عملك بمجرد وجودها؛ يقدّم بروتوكول النقل HTTP كل طلب باسم رمز البوت الخاص بالمستدعي نفسه، لذا لا يُستخدم `bot_token` هناك.
- عيّن `[logging] format = "json"` (القيمة الافتراضية المُنشأة) لأدوات شحن السجلات.

::: danger الأسرار
تحتوي الملفات المُنشأة على أسرار ولا تُودَع في المستودع. وضعها `644` حتى تتمكن الحاويات من قراءتها؛ لذا قيّد دليل النشر بدلًا من ذلك (مثل `chmod 750 /opt/sylvode`).
:::

## الخطوة 2: تشغيل المكدس

```bash
bash scripts/start.sh
```

يبني السكربت الملفات التنفيذية، ويشغّل الخدمات، وينتظر حتى يستجيب الـ API وخادم MCP والواجهة الأمامية على `127.0.0.1`.

## الخطوة 3: إعداد الوكيل العكسي

باستخدام Caddy على المضيف:

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

يحصل Caddy على شهادات TLS ويجددها تلقائيًا. مع nginx، مرّر اسم المضيف إلى `127.0.0.1:3000` واحصل على الشهادات بأداتك المعتادة.

## الخطوة 4: إنشاء المدير

يُنشأ الحساب الأول عبر `POST /api/v1/auth/register` ما دام لا يوجد أي مستخدم؛ ويصبح مدير النظام. افعل ذلك مباشرة بعد التشغيل الأول، قبل مشاركة عنوان URL:

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

بعد ذلك، يتطلب التسجيل رمز مدير.

## كشف خادم MCP

يُنشر خادم MCP على `127.0.0.1:8090`. إذا احتاج إليه عملاء ذكاء اصطناعي بعيدون، فضعه خلف الوكيل العكسي على اسم مضيف أو مسار خاص به. يجب أن يحمل كل طلب باستثناء `/health` رمز `Authorization: Bearer opr_...` الخاص بالمستدعي نفسه، ولا يحمل الخادم أي هوية خاصة به، لذا لا يصل المستدعي غير المصادَق إلى أي شيء سوى `/health`.

بالنسبة لـ SSE عبر وكيل، عطّل التخزين المؤقت للاستجابة على `/sse`، مثلًا باستخدام `flush_interval -1` في Caddy.

## قائمة التحقق الأمنية

### المصادقة

- [ ] `auth.jwt_secret` قيمة عشوائية من 16 حرفًا على الأقل (يوصى بـ 64 حرفًا ست عشريًا)
- [ ] مدد صلاحية الرموز (`access_ttl_seconds`، `refresh_ttl_seconds`) تلائم سياستك
- [ ] أُنشئ حساب المدير الأول فور النشر
- [ ] لرموز البوت أضيق الأذونات الممكنة (`read`، `write`، `admin`) وسطح النقل الصحيح

### قاعدة البيانات

- [ ] `POSTGRES_PASSWORD` قوية، ومطابقة لكلمة المرور في `database.url`
- [ ] PostgreSQL غير منشور (يكتفي ملف compose بـ `expose` له على شبكة compose)
- [ ] نسخ احتياطية منتظمة (أدناه)

### الشبكة

- [ ] HTTPS عبر الوكيل العكسي
- [ ] إبقاء `SYLVODE_BIND_HOST` على `127.0.0.1` ما لم يكن هناك شيء خارج المضيف يجب أن يصل إلى المنافذ مباشرة
- [ ] جدار حماية لا يسمح إلا بمنافذ الوكيل
- [ ] لا يسرد `[outbound] allowed_hosts` إلا مستقبِلات webhook الداخلية التي تحتاج إليها، ويبقى `allow_private` على `false`

### التطبيق

- [ ] `[logging] filter` دون توجيهات `debug` أو `trace` في بيئة الإنتاج
- [ ] مراقبة استخدام القرص لـ `./uploads`، أو `[storage] backend = "s3"`
- [ ] تهيئة تدوير سجلات الحاويات

## النسخ الاحتياطي لقاعدة البيانات

يكتب `scripts/backup-db.sh` ناتج `pg_dump` مضغوطًا بـ gzip لقاعدة البيانات `openpr` إلى `backups/openpr_backup_<timestamp>.sql.gz` ويحتفظ بآخر 7 نسخ احتياطية:

```bash
bash scripts/backup-db.sh
```

شغّله من cron، مثلًا يوميًا في الساعة 2 صباحًا:

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

يستعيد `scripts/restore-db.sh` نسخة احتياطية: فهو يحذف قاعدة البيانات `openpr` ويعيد إنشاءها، لذا أعد تشغيل `api` و`worker` و`mcp-server` بعد ذلك.

## المراقبة

```bash
# API liveness and readiness (readiness pings the database)
curl -f http://127.0.0.1:8081/health
curl -f http://127.0.0.1:8081/ready

# MCP server
curl -f http://127.0.0.1:8090/health

# Logs
docker compose logs -f
docker compose logs -f api --tail=100
```

## اعتبارات التوسع

- **الـ Worker**: تختار خطوط المعالجة المدعومة بالطوابير الصفوف باستخدام `SELECT ... FOR UPDATE SKIP LOCKED`، ويأخذ حسم الحوكمة قفلًا استشاريًا (advisory lock) في قاعدة البيانات، لذا يمكن لعدة نسخ من الـ worker مشاركة قاعدة بيانات واحدة.
- **خادم MCP**: لا يحتفظ بأي اتصال بقاعدة البيانات ولا بأي هوية خاصة به؛ ويُمرَّر كل استدعاء إلى الـ API.
- **PostgreSQL**: للتوافرية العالية، استخدم النسخ المتماثل في PostgreSQL أو قاعدة بيانات مُدارة، ووجّه `database.url` إليها.

## التحديث

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

يحتفظ `scripts/start.sh` بملفات الإعدادات الحالية، ويعيد بناء الملفات التنفيذية، ويعيد إنشاء الحاويات. يطبّق الـ API الترحيلات الجديدة عند بدء تشغيله. عند الترقية من إصدار يحمل اسم OpenPR، اقرأ [الترحيل من OpenPR](../getting-started/migrating-from-openpr) أولًا.

## الخطوات التالية

- [النشر عبر Docker](./docker) -- مكدس compose بالتفصيل
- [الإعدادات](../configuration/) -- كل مفتاح من مفاتيح الإعدادات
- [استكشاف الأخطاء وإصلاحها](../troubleshooting/) -- المشكلات الشائعة
