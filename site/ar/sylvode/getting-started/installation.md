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
| سلسلة أدوات Rust | التثبيت عبر compose والبناء من المصدر | يشغّل `scripts/start.sh` الأمر `cargo build --workspace --release` على المضيف، وينسخ `Dockerfile.prebuilt` تلك الملفات التنفيذية إلى الصور. يثبّت `rust-toolchain.toml` إصدار Rust 1.97.1 |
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
| `webhook` | `9090`، فقط مع الملف الشخصي `connectors` | مستقبِل [Sylvode Webhook](/ar/sylvode-webhook/) اختياري |

تُنشر المنافذ على `127.0.0.1` ما لم يحدد `SYLVODE_BIND_HOST` غير ذلك؛ راجع [الإعدادات](../configuration/#docker-compose-variables) لمتغيرات compose.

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
لا تحتوي واجهة الويب على صفحة تسجيل. يُنشأ الحساب الأول عبر `POST /api/v1/auth/register` ما دامت قاعدة البيانات خالية من المستخدمين، ويصبح مدير النظام. افعل ذلك قبل أن يصبح الـ API متاحًا للآخرين؛ راجع [البدء السريع](./quickstart).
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

عيّن على الأقل `database.url` و`auth.jwt_secret` للـ API والـ worker، والقسم `[mcp]` لخادم MCP. التشغيل على المضيف يصل إلى PostgreSQL عبر المنفذ المنشور، لذا يجب أن يشير `database.url` إلى `localhost` وليس إلى اسم مضيف compose `postgres`. راجع [مرجع الإعدادات](../configuration/).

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

- [البدء السريع](./quickstart) -- إنشاء أول مدير ومساحة عمل ومشروع
- [النشر عبر Docker](../deployment/docker) -- مكدس compose بالتفصيل
- [النشر في بيئة الإنتاج](../deployment/production) -- الوكيل العكسي والأسرار والنسخ الاحتياطية
