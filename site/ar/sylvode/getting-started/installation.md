---
title: التثبيت
description: ثبّت Sylvode باستخدام Docker Compose (scripts/start.sh)، أو باستخدام Podman، أو ببناء ملفات Rust التنفيذية والواجهة الأمامية SvelteKit من المصدر.
---
# التثبيت

يمكن تثبيت Sylvode باستخدام Docker Compose عبر `scripts/start.sh`، أو باستخدام Podman، أو من المصدر. مسار compose هو أسرع طريق للحصول على نسخة كاملة.

::: tip الطريقة الموصى بها
يُنشئ `scripts/start.sh` الإعدادات، ويبني الملفات التنفيذية بنمط release، ويشغّل جميع الخدمات (PostgreSQL والـ API والـ worker وخادم MCP والواجهة الأمامية) باستخدام `docker compose`.
:::

## المتطلبات المسبقة {#prerequisites}

| المتطلب | مطلوب من أجل | ملاحظات |
|-------------|------------|-------|
| Docker مع الإضافة `docker compose`، أو Podman | التثبيت عبر compose | يستدعي `scripts/start.sh` الأمر `docker compose` |
| سلسلة أدوات Rust | التثبيت عبر compose والبناء من المصدر | يشغّل `scripts/start.sh` الأمر `cargo build --workspace --release` على المضيف، وينسخ `Dockerfile.prebuilt` تلك الملفات التنفيذية إلى الصور. يثبّت `rust-toolchain.toml` إصدار Rust 1.100.1 |
| Python 3 مع `tomllib` (3.11+) | التثبيت عبر compose | يتحقق `scripts/start.sh` به من صحة الملفات المُنشأة |
| `curl` | التثبيت عبر compose | يُستخدم لانتظار استجابة الخدمات |
| Bun | بناء الواجهة الأمامية من المصدر | تُبنى صورة الواجهة الأمامية في compose باستخدام Bun داخل الحاوية |
| PostgreSQL 16 | البناء من المصدر | يشغّل مكدس compose الصورة `postgres:16` |

## الطريقة 1: Docker Compose (موصى بها) {#method-1-docker-compose-recommended}

استنسخ المستودع وشغّل سكربت البدء:

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

في التشغيل الأول، يقوم السكربت بما يلي:

1. يُنشئ `.env` من `.env.example` مع قيمة عشوائية لـ `POSTGRES_PASSWORD`. لا يقرأ هذا الملف سوى `docker compose` وصورة PostgreSQL.
2. يُنشئ `config/sylvode.compose.toml` (يقرؤه الـ API والـ worker) و`config/sylvode.compose.mcp.toml` (يقرؤه خادم MCP) مع أسرار تمهيد محلية عشوائية، دون طباعتها.
3. يتحقق من صحة الملفين ومن `.env`.
4. يبني الملفات التنفيذية بنمط release ويشغّل `docker compose up -d --build`.
5. ينتظر حتى يستجيب الـ API وخادم MCP والواجهة الأمامية، ثم يطبع عناوين URL الخاصة بها.

تحتوي الملفات المُنشأة على أسرار حقيقية: استبدل قيم التمهيد قبل الاستخدام في بيئة الإنتاج ولا تودعها أبدًا في المستودع.

يعرّف ملف compose الخدمات التالية:

| الخدمة | المنفذ المنشور | الوصف |
|---------|----------------|-------------|
| `postgres` | لا يوجد (شبكة compose فقط) | PostgreSQL 16؛ قاعدة البيانات والدور `openpr` |
| `api` | `8081` (منفذ الحاوية `8080`) | REST API |
| `worker` | لا يوجد | خطوط المعالجة في الخلفية |
| `mcp-server` | `8090` | خادم MCP، بروتوكول نقل HTTP |
| `frontend` | `3000` (منفذ الحاوية `80`) | واجهة الويب على nginx؛ تمرّر `/api` إلى الـ API |
| `webhook` | `9090`، فقط مع الملف الشخصي `connectors` | مستقبِل Sylvode Webhook اختياري |

تُنشر المنافذ على `127.0.0.1` ما لم يحدد `SYLVODE_BIND_HOST` غير ذلك؛ راجع [الإعدادات](/ar/sylvode/configuration/#docker-compose-variables) لمتغيرات compose.

تحقق من الخدمات:

```bash
docker compose ps
```

يقبل السكربت أيضًا أحد الخيارات التالية:

| الخيار | التأثير |
|--------|--------|
| `--check-config` | يُنشئ الملفات الناقصة، ويتحقق من ملفات الإعدادات ومن `.env`، ثم يخرج دون تشغيل أي شيء |
| `--pull` | يشغّل `docker compose pull` قبل البناء |
| `--no-build` | يتخطى `cargo build` ويستخدم الملفات التنفيذية الموجودة مسبقًا في `target/release` (`api` و`worker` و`mcp-server`) |

::: warning الحساب الأول
لا تحتوي واجهة الويب على صفحة تسجيل. يُنشأ الحساب الأول عبر `POST /api/v1/auth/register` ما دامت قاعدة البيانات خالية من المستخدمين، ويصبح مدير النظام. افعل ذلك قبل أن يصبح الـ API متاحًا للآخرين؛ راجع [البدء السريع](#quickstart).
:::

## الطريقة 2: Podman

يشغّل `scripts/start.sh` الأمر `docker compose`، لذا وفّر على مضيف Podman أمر `docker` يقود Podman (مثل حزمة التوافق `podman-docker`) مع مزوّد compose. مع podman-compose، يؤدي تعيين `SYLVODE_COMPOSE_STAGED=1` إلى أن يبني السكربت مرة واحدة ثم يشغّل الخدمات واحدة تلو الأخرى وفق ترتيب الاعتماديات:

```bash
SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh
```

::: tip DNS داخل حاوية الواجهة الأمامية
يحلّ nginx الخاص بالواجهة الأمامية اسم الخدمة `api` وقت الطلب. يُكتب المحلّل (resolver) الخاص به عند بدء الحاوية من ملف `/etc/resolv.conf` الخاص بالحاوية نفسها، لذا يعمل على شبكات Docker وPodman دون تعديل الصورة.
:::

في Podman بدون صلاحيات الجذر (rootless)، يحذّر `scripts/start.sh` عندما لا يكون `./uploads` مملوكًا للمعرّف uid 1000 داخل الحاوية، ويطبع أمر `podman unshare chown` الذي يصلح ذلك.

## الطريقة 3: البناء من المصدر

### الخلفية

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
cargo build --workspace --release
```

توضع الملفات التنفيذية في `target/release/`:

- `api` -- خادم REST API
- `worker` -- عامل الخلفية
- `mcp-server` -- خادم MCP (واسم CLI القديم)
- `sylvode` -- أداة سطر الأوامر
- `list-tools` -- يطبع سجل أدوات MCP

### قاعدة البيانات

يشغّل `scripts/dev-up.sh` خدمة PostgreSQL الخاصة بـ compose فقط وينشرها على `127.0.0.1:5432`. يمكنك أيضًا استخدام PostgreSQL 16 الخاص بك مع قاعدة بيانات ودور باسم `openpr`.

تُضمَّن ملفات SQL الموجودة في `migrations/` داخل الملف التنفيذي للـ API، ويطبّق الـ API أي ملفات ناقصة منها بالترتيب عند بدء تشغيله. لا حاجة إلى أي خطوة ترحيل يدوية.

### الإعدادات

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

عيّن على الأقل `database.url` و`auth.jwt_secret` للـ API والـ worker، والقسم `[mcp]` لخادم MCP. التشغيل على المضيف يصل إلى PostgreSQL عبر المنفذ المنشور، لذا يجب أن يشير `database.url` إلى `localhost` وليس إلى اسم مضيف compose `postgres`. راجع [مرجع الإعدادات](/ar/sylvode/configuration/).

### الواجهة الأمامية

```bash
cd frontend
bun install
bun run build
```

ناتج البناء تطبيق ثابت أحادي الصفحة في `frontend/build/`. قدّمه بخادم ويب يمرّر أيضًا `/api` إلى الـ API، كما يفعل الملف المرفق `frontend/nginx.conf`.

### تشغيل الخدمات

```bash
# Terminal 1: API server (listens on server.bind_addr, default 0.0.0.0:8081)
./target/release/api --config config/sylvode.toml

# Terminal 2: worker
./target/release/worker --config config/sylvode.toml

# Terminal 3: MCP server over HTTP (default bind address 127.0.0.1:8090)
./target/release/mcp-server serve --config config/sylvode.toml --transport http
```

الخيار `--config` اختياري: يبحث كل ملف تنفيذي عن `config/sylvode.toml` نسبةً إلى دليل العمل الخاص به.

## التحقق من التثبيت

```bash
# API health check
curl http://localhost:8081/health

# MCP server health check (the only MCP path that needs no bot token)
curl http://localhost:8090/health

# Frontend
curl -s http://localhost:3000 | head -5
```

ثم افتح `http://localhost:3000` في متصفحك.

## إلغاء التثبيت

### Docker Compose

```bash
cd sylvode
bash scripts/stop.sh     # docker compose down
bash scripts/clean.sh    # docker compose down -v: also deletes the database volume, asks for confirmation
```

### البناء من المصدر

```bash
# Stop the running processes, then remove the build output
cargo clean
```

## الخطوات التالية

- [البدء السريع](#quickstart) -- إنشاء أول مدير ومساحة عمل ومشروع
- [النشر عبر Docker](/ar/sylvode/deployment/#docker) -- مكدس compose بالتفصيل
- [النشر في بيئة الإنتاج](/ar/sylvode/deployment/#production) -- الوكيل العكسي والأسرار والنسخ الاحتياطية

---

## البدء السريع {#quickstart}

يرشدك هذا الدليل خلال تشغيل Sylvode وإنشاء أول مساحة عمل ومشروع ومهام. يفترض أنك أكملت [التثبيت](/ar/sylvode/getting-started/installation) باستخدام Docker Compose، بحيث يكون الـ API منشورًا على `http://localhost:8081` وواجهة الويب على `http://localhost:3000`.

### الخطوة 1: تشغيل Sylvode

من دليل المستودع:

```bash
bash scripts/start.sh
```

ينتظر السكربت حتى يستجيب الـ API وخادم MCP والواجهة الأمامية، ثم يطبع عناوين URL للخدمات وناتج `docker compose ps`. يمكنك التحقق من الخدمات مجددًا في أي وقت:

```bash
docker compose ps
```

### الخطوة 2: إنشاء أول مدير

تحتوي واجهة الويب على صفحة تسجيل دخول لكن دون صفحة تسجيل. ما دامت قاعدة البيانات خالية تمامًا من المستخدمين، يُنشئ `POST /api/v1/auth/register` الحساب الأول دون مصادقة ويمنحه دور النظام `admin`:

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "name": "Admin",
    "password": "a-long-password"
  }'
```

الحقول `email` و`name` و`password` مطلوبة، ويجب ألا تقل كلمة المرور عن 8 أحرف.

::: warning الحساب الأول وحده مفتوح
بمجرد وجود مستخدم واحد، تتطلب نقطة النهاية نفسها رمز bearer لمدير نظام، وتُنشئ حسابات `user` عادية. أنشئ الحساب الأول قبل أن يصبح الـ API متاحًا لأي شخص آخر. يُنشئ المديرون الحسابات الإضافية في واجهة الويب ضمن **Admin → Users**.
:::

إذا أردت بدلًا من ذلك نسخة تجريبية مملوءة بالبيانات، فإن `scripts/bootstrap-restaurant-demo.sh` يُنشئ حسابًا تجريبيًا ومساحة عمل ومشروع `restaurant_ordering_default` مع سجلات نموذجية ورمز بوت لمساحة العمل. يرفض السكربت عناوين API غير المحلية ما لم يُعيَّن `OPENPR_DEMO_ALLOW_REMOTE=1`.

### الخطوة 3: تسجيل الدخول وإنشاء مساحة عمل

افتح `http://localhost:3000`، وسجّل الدخول بالحساب من الخطوة 2، ثم أنشئ مساحة عمل:

1. افتح **Workspace** واختر إنشاء مساحة عمل.
2. أدخل اسمًا. يُولَّد الـ slug من الاسم ويمكن تعديله.
3. أكّد.

مساحة العمل هي الحاوية العليا للمشاريع والأعضاء والوسوم ورموز البوت. يصبح المستخدم الذي يُنشئها **مالكها** (owner).

### الخطوة 4: إنشاء مشروع

داخل مساحة العمل، أنشئ مشروعًا:

1. أدخل اسمًا ومفتاح مشروع (مثل `API`). لا يجوز أن يحتوي المفتاح إلا على أحرف إنجليزية كبيرة وأرقام.
2. اختر نوع المشروع.
3. أكّد.

تجمع معرّفات المهام بين مفتاح المشروع ورقم تسلسلي خاص بكل مشروع، مثل `API-1` و`API-2`.

### الخطوة 5: إنشاء المهام

افتح المشروع وأنشئ مهمة بعنوان، ومع وصف وحالة وأولوية ومُسنَد إليه وتاريخ استحقاق اختياريًا. يمكن أيضًا إنشاء المهام عبر REST API:

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "title": "Set up CI pipeline",
    "state": "todo",
    "priority": "high"
  }'
```

يُعاد `access_token` من `POST /api/v1/auth/login` (راجع [المصادقة](/ar/sylvode/api/#authentication)). عند حذف `state` تُستخدم الحالة الافتراضية للمشروع؛ وعند حذف `priority` تكون قيمتها `medium`.

### الخطوة 6: استخدام لوحة الكانبان

افتح عرض **Board** الخاص بالمشروع. تُرتَّب المهام في عمود واحد لكل حالة من حالات سير العمل. في سير العمل المدمج تكون الأعمدة:

| العمود | الحالة |
|--------|-------|
| Backlog | `backlog` |
| Todo | `todo` |
| In Progress | `in_progress` |
| Done | `done` |

يمكن للمشاريع استخدام سير عمل مخصص بدلًا من ذلك؛ راجع [حالات سير العمل](/ar/sylvode/issues/#workflow).

### الخطوة 7: إضافة أعضاء الفريق

الأعضاء هم حسابات مستخدمين موجودة. افتح **Workspace → Members**، وابحث عن مستخدم، واختر دورًا ثم أضفه.

| الدور | كيفية إسناده |
|------|--------------|
| `owner` | مُنشئ مساحة العمل. لا يمكن تغيير دور المالك. |
| `admin` | يُختار عند إضافة عضو أو تعديله. يدير المديرون الأعضاء وإعدادات مساحة العمل. |
| `member` | يُختار عند إضافة عضو أو تعديله. |

راجع [الأعضاء والأذونات](/ar/sylvode/workspace/#members) للاطلاع على القواعد الدقيقة.

### الخطوة 8: ربط مساعد ذكاء اصطناعي (اختياري)

1. أنشئ رمز بوت لبروتوكول نقل MCP stdio. يرتبط رمز البوت ببروتوكول النقل الذي يُستخدم من خلاله، والرموز المُنشأة في واجهة الويب مخصصة للاستخدام المباشر عبر REST، لذا أنشئ هذا الرمز عبر الـ API بصفتك مالكًا لمساحة العمل أو مديرًا لها:

   ```bash
   curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <access_token>" \
     -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
   ```

   تحتوي الاستجابة على `token` الخام مرة واحدة فقط؛ انسخه.
2. ضع الرمز ومعرّف مساحة العمل في القسم `[mcp]` من ملف إعدادات Sylvode:

   ```toml
   [mcp]
   api_url = "http://localhost:8081"
   bot_token = "opr_your_token_here"
   workspace_id = "your-workspace-uuid"
   ```

3. وجّه عميل MCP الخاص بك إلى الملف التنفيذي `mcp-server` مع ذلك الملف. في Claude Desktop:

   ```json
   {
     "mcpServers": {
       "sylvode": {
         "command": "/path/to/mcp-server",
         "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
       }
     }
   }
   ```

لا يقرأ الملف التنفيذي `mcp-server` أي متغيرات بيئة، لذا لا توجد كتلة `env`؛ استخدم مسارًا مطلقًا لأن العميل هو من يحدد دليل العمل. يستطيع المساعد بعد ذلك سرد المشاريع وإنشاء المهام وإدارة السبرينت واستدعاء أدوات MCP الأخرى. راجع [خادم MCP](/ar/sylvode/mcp-server/) لبروتوكولي النقل HTTP وSSE.

### ما التالي؟

- [إدارة مساحة العمل](/ar/sylvode/workspace/) -- مساحات العمل والمشاريع والأعضاء
- [المهام وسير العمل](/ar/sylvode/issues/) -- حقول المهام وحالاتها
- [تخطيط السبرينت](/ar/sylvode/issues/#sprints) -- السبرينت
- [مركز الحوكمة](/ar/sylvode/governance/) -- المقترحات والتصويت ودرجات الثقة
- [مرجع الـ API](/ar/sylvode/api/) -- REST API
- [خادم MCP](/ar/sylvode/mcp-server/) -- بروتوكولات نقل MCP وأدواته
- [CLI](/ar/sylvode/cli/) -- أداة سطر الأوامر `sylvode`

---

## الترحيل من OpenPR {#migrating-from-openpr}

كان اسم Sylvode سابقًا **OpenPR**. أصبح المنتج وأداة سطر الأوامر الخاصة به وملفات الإعدادات ومتغيرات compose ومعرّفات URI لموارد MCP وأرشيفات الإصدارات وترويسات البروتوكول وخدمة webhook المرافقة تحمل اسم Sylvode الآن. بياناتك لا تنتقل: تحتفظ REST API وأسماء أدوات MCP وكائنات قاعدة البيانات وواجهة ABI للإضافات بمعرّفاتها الحالية، ولا يلزم أي تغيير لاسم قاعدة البيانات أو دليل البيانات.

### فترة التوافق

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

### ما الذي تغيّر اسمه

#### نقاط دخول المنتج

| الاسم القديم | الاسم الجديد |
|---|---|
| `mcp-server` مستخدمًا كأداة CLI (`projects`، `work-items`، `comments`، `labels`، `sprints`، `search`، `files`، `operation-logs`، `tools`) | `sylvode` بالأوامر نفسها؛ المخرجات القياسية ورموز الخروج متطابقة تحت الاسمين |
| `config/openpr.toml`، `config/openpr.compose.toml`، `config/openpr.compose.mcp.toml` (الاكتشاف الافتراضي) | `config/sylvode.toml`، `config/sylvode.compose.toml`، `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`، `OPENPR_API_PORT`، `OPENPR_FRONTEND_PORT`، `MCP_SERVER_PORT`، `OPENPR_RUNTIME_BASE`، `OPENPR_FRONTEND_DOCKERFILE`، `OPENPR_WEBHOOK_PORT`، `OPENPR_WEBHOOK_IMAGE`، `OPENPR_WEBHOOK_CONFIG` (متغيرات compose) | `SYLVODE_BIND_HOST`، `SYLVODE_API_PORT`، `SYLVODE_FRONTEND_PORT`، `SYLVODE_MCP_PORT`، `SYLVODE_RUNTIME_BASE`، `SYLVODE_FRONTEND_DOCKERFILE`، `SYLVODE_WEBHOOK_PORT`، `SYLVODE_WEBHOOK_IMAGE`، `SYLVODE_WEBHOOK_CONFIG` |
| معرّفات URI لموارد MCP بالصيغة `openpr://` | `sylvode://` |
| أرشيفات الإصدارات `openpr-<target>` | `sylvode-<target>` (يحتوي الأرشيف `openpr-<target>` على الملفات التنفيذية نفسها) |
| المستودع `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`؛ يعيد GitHub توجيه العنوان القديم لعمليات الاستنساخ والجلب وروابط الويب، لذا تظل النسخ المستنسخة الحالية تعمل. شغّل `git remote set-url origin https://github.com/sylvode/sylvode.git` لتوجيه النسخة المستنسخة إلى العنوان الجديد |

لا يقرأ متغيرات compose أعلاه إلا `docker compose` و`scripts/start.sh`: لا تقرأ `api` و`worker` و`mcp-server` أي متغيرات بيئة على الإطلاق، وتأخذ كل إعداد من ملف إعدادات TOML. الإعدادات التطبيقية التي كانت الإصدارات الأقدم تأخذها من متغيرات البيئة، مثل عنوان URL لقاعدة البيانات وسر JWT وعنوان API الخاص بخادم MCP ورمز البوت ومساحة العمل، أصبحت الآن مفاتيح في ذلك الملف؛ راجع [مرجع الإعدادات](/ar/sylvode/configuration/).

أوامر Flow (`features`، `objects`، `collections`، `records`، `collab`، `deliveries`) موجودة فقط تحت `sylvode`، و`serve` موجود فقط تحت `mcp-server`.

#### خدمة Webhook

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

يكتب كل اسم webhook قديم سطر إهمال واحدًا إلى stderr لكل عملية عند استخدامه. راجع Sylvode Webhook للتفاصيل.

#### ترويسات البروتوكول

| السطح | المعرّف الجديد | التوافق |
|---|---|---|
| ترويسات الإسناد من MCP إلى الـ API | `X-Sylvode-MCP-Tool`، `X-Sylvode-MCP-Surface` | يرسل `mcp-server` أيضًا `X-OpenPR-MCP-Tool` و`X-OpenPR-MCP-Surface` بالقيم نفسها طوال 1.x، بحيث يُسند `mcp-server` الجديد الاستدعاءات بشكل صحيح مع API أقدم؛ ويقبل الـ API أيًّا من المجموعتين منفردة. |
| ترويسات تنزيل حزمة المرفقات | `X-Sylvode-Attachment-Count`، `X-Sylvode-Attachment-File-Count` | يُعيد الـ API أيضًا `X-OpenPR-Attachment-Count` و`X-OpenPR-Attachment-File-Count` بالقيم نفسها. |
| ترويسة `User-Agent` لـ webhook الصادر | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | يبقى الرمز القديم في جزء التعليق. راجع [تغيير السلوك](#user-agent) أدناه. |

### ما الذي يبقى كما هو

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

### قواعد التعارض

عندما تتعارض المدخلات القديمة والجديدة، يرفض Sylvode التخمين:

- **وجود ملفَي الإعدادات معًا.** إذا وُجد `config/sylvode.toml` و`config/openpr.toml` معًا، يفشل بدء التشغيل. مرّر `--config <path>` لاختيار أحدهما صراحةً ما دمت تحتفظ بالاثنين.
- **تعارض متغيرات compose.** إذا عُيِّن متغير `SYLVODE_*` ونظيره القديم كلاهما بقيمتين مختلفتين، يتوقف `scripts/start.sh` بخطأ. القيم المتساوية مقبولة.
- **تعارض ترويسات الإسناد.** إذا حملت الترويسة القياسية والترويسة القديمة لحقل واحد، أو تكرارات أيٍّ منهما، قيمًا مختلفة، يرفض الـ API الطلب برمز الغلاف `401` بدلًا من اختيار إحداها.
- **تعارض ترويسات توقيع webhook.** يرفض Sylvode Webhook الطلب بـ `401` عندما تحمل ترويسات التوقيع توقيعات مختلفة، حتى لو كان أحدها صالحًا.
- **تعارض متغيرات الوضع الآمن.** يرفض Sylvode Webhook البدء عندما يختلف `SYLVODE_WEBHOOK_SAFE_MODE` عن `OPENPR_WEBHOOK_SAFE_MODE`.

### تغيير السلوك: User-Agent في webhook {#user-agent}

لا يمكن لترويسة `User-Agent` أن تحمل إلا قيمة واحدة، لذا لا يمكن إرسالها تحت الاسمين معًا. ترسل webhooks الصادرة الآن:

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

تحمل `request_headers` المحفوظة مع كل سجل تسليم القيمة نفسها.

- المستقبِلات التي تبحث عن `OpenPR-Webhook/1.0` **في أي موضع** من الترويسة تستمر في العمل.
- المستقبِلات التي تقارن الترويسة **حرفيًا** بـ `OpenPR-Webhook/1.0`، أو تتحقق من أنها **تبدأ بـ** `OpenPR-Webhook/`، تتوقف عن المطابقة. حدّثها لتقبل `Sylvode-Webhook/` قبل ترقية المُرسِل.

### تسلسل الترقية

1. خذ نسخة احتياطية من قاعدة البيانات والإعدادات الحالية.
2. ثبّت الملفات التنفيذية الجديدة. تستمر استدعاءات `mcp-server` الحالية وملف الإعدادات القديم في العمل؛ لكنها تطبع الآن تحذيرات الإهمال المذكورة أعلاه.
3. استبدل `mcp-server <command>` بـ `sylvode <command>` في السكربتات. المخرجات ورموز الخروج متطابقة.
4. انسخ الإعدادات القديمة إلى اسم ملف Sylvode (مثلًا `config/openpr.toml` إلى `config/sylvode.toml`)، وقارن بين الملفين، ثم احذف الملف القديم أو أرشفه قبل الاعتماد على الاكتشاف الافتراضي.
5. انقل متغيرات compose إلى أسمائها `SYLVODE_*` دون تعريف قيم متعارضة. لا يلزم أي تغيير لاسم دليل البيانات أو قاعدة البيانات.
6. حدّث مستقبِلات webhook التي تطابق `User-Agent` حرفيًا أو كبادئة.
7. اقرأ موارد MCP عبر معرّفات `sylvode://`.

الرجوع إلى الإصدار السابق آمن: فهو يحتفظ بكل الأسماء القديمة، ويتجاهل الترويسات الجديدة والتحذيرات و`_meta.deprecation`.
