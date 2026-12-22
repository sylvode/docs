---
title: النشر
---

# النشر

---

## النشر عبر Docker {#docker}

يأتي Sylvode مع ملف `docker-compose.yml` يشغّل PostgreSQL والـ API والـ worker وخادم MCP والواجهة الأمامية. يجهّز `scripts/start.sh` كل ما يحتاجه ثم يشغّله.

### البدء السريع

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

في التشغيل الأول، يكتب السكربت `.env` وملفَي الإعدادات `config/sylvode.compose.toml` و`config/sylvode.compose.mcp.toml`، ويتحقق منها، ويبني الملفات التنفيذية بنمط release على المضيف، ثم يشغّل `docker compose up -d --build`. راجع [التثبيت](/ar/sylvode/getting-started/installation#method-1-docker-compose-recommended) للتفاصيل و[الإعدادات](/ar/sylvode/configuration/#docker-compose-files) للملفات.

### كيف تُبنى الصور

تستخدم الصور `api` و`worker` و`mcp-server` الملف `Dockerfile.prebuilt`، الذي ينسخ ملفًا تنفيذيًا من `target/release` على المضيف (`APP_BIN`) إلى صورة تشغيل (`RUNTIME_BASE`، المأخوذة من `SYLVODE_RUNTIME_BASE`). يجب أن تتضمن صورة التشغيل glibc لا يقل حداثة عن الموجود على المضيف؛ وعلى مضيفات Debian يختار `scripts/start.sh` صورة `debian:<codename>-slim` مطابقة ويخزّنها في `.env`.

تُبنى صورة `frontend` من `frontend/Dockerfile` باستخدام Bun داخل حاوية البناء، ويقدّمها nginx. يؤدي `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` إلى تقديم مجلد `frontend/build` موجود مسبقًا بدلًا من ذلك.

### بنية الخدمات

```mermaid
graph LR
    subgraph Docker["Compose network openpr-network"]
        PG["postgres<br/>:5432"]
        API["api<br/>:8080"]
        WORKER["worker"]
        MCP["mcp-server<br/>:8090"]
        FE["frontend<br/>nginx :80"]
    end

    API --> PG
    WORKER --> PG
    MCP --> API
    FE -->|"/api"| API

    USER["Browser"] -->|"host :3000"| FE
    AIBOT["AI assistants"] -->|"host :8090"| MCP
    CLIENT["API clients"] -->|"host :8081"| API
```

المنافذ داخل المربعات هي منافذ الحاويات. تُنشر منافذ المضيف على `${SYLVODE_BIND_HOST:-127.0.0.1}`؛ ولا يُنشر PostgreSQL.

### الخدمات

#### postgres

```yaml
postgres:
  image: postgres:16
  environment:
    POSTGRES_DB: openpr
    POSTGRES_USER: openpr
    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD for PostgreSQL}
  expose:
    - "5432"
  volumes:
    - pgdata:/var/lib/postgresql/data
    - ./migrations:/docker-entrypoint-initdb.d
```

عند أول تشغيل لوحدة تخزين `pgdata` فارغة، تهيّئ صورة PostgreSQL قاعدة البيانات وتشغّل الملفات الموجودة في `migrations/`. ويطبّق الـ API أيضًا أي ترحيل ناقص عند بدء تشغيله.

#### api

```yaml
api:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      RUNTIME_BASE: ${SYLVODE_RUNTIME_BASE:-debian:bookworm-slim}
      APP_BIN: api
  command: ["/app/api", "--config", "/app/config/sylvode.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_API_PORT:-8081}:8080"
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
  depends_on:
    postgres:
      condition: service_healthy
```

يعيّن الملف المُنشأ `config/sylvode.compose.toml` القيمة `bind_addr = "0.0.0.0:8080"` لأن nginx الخاص بالواجهة الأمامية يمرّر الطلبات إلى `api:8080`.

#### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

يقرأ الـ worker الملف نفسه الذي يقرؤه الـ API ولا ينشر أي منفذ.

#### mcp-server

```yaml
mcp-server:
  command:
    - "/app/mcp-server"
    - "serve"
    - "--config"
    - "/app/config/sylvode.toml"
    - "--transport"
    - "http"
    - "--bind-addr"
    - "0.0.0.0:8090"
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_MCP_PORT:-8090}:8090"
  volumes:
    - ${SYLVODE_MCP_CONFIG_PATH:-./config/sylvode.compose.mcp.toml}:/app/config/sylvode.toml:ro
  depends_on:
    api:
      condition: service_healthy
```

لا يحمل ملفه إلا `[logging]` و`[mcp]`، مع `api_url = "http://api:8080"`. يجب أن يحمل كل طلب HTTP رمز البوت الخاص بالمستدعي نفسه؛ راجع [خادم MCP](/ar/sylvode/mcp-server/#authentication).

#### frontend

```yaml
frontend:
  build:
    context: ./frontend
    dockerfile: ${SYLVODE_FRONTEND_DOCKERFILE:-Dockerfile}
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_FRONTEND_PORT:-3000}:80"
  depends_on:
    api:
      condition: service_healthy
```

#### webhook (اختياري) {#webhook}

تشغّل الخدمة `webhook` مستقبِل Sylvode Webhook ولا تبدأ إلا مع الملف الشخصي `connectors`:

```bash
docker compose --profile connectors up -d webhook
```

تعريف الخدمة في `docker-compose.yml`:

```yaml
webhook:
  profiles:
    - connectors
  image: ${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}
  volumes:
    - ${SYLVODE_WEBHOOK_CONFIG:-./config/sylvode-webhook.example.toml}:/etc/sylvode-webhook/config.toml:ro
  command: ["/app/sylvode-webhook", "/etc/sylvode-webhook/config.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}:9090"
  restart: unless-stopped
```

يتجاوز `SYLVODE_WEBHOOK_IMAGE` و`SYLVODE_WEBHOOK_CONFIG` الصورة وملف الإعداد؛ ويحوّل `scripts/start.sh` إليهما أيضًا المتغيرين القديمين `OPENPR_WEBHOOK_IMAGE` و`OPENPR_WEBHOOK_CONFIG`، مع تحذير إهمال.

لا يوجد اسم الصورة `ghcr.io/sylvode/sylvode-webhook` إلا بدءًا من أول إصدار من Sylvode Webhook بعد 0.3.3. ينشر كل إصدار من هذه الإصدارات الصورة نفسها أيضًا باسم الصورة القديم وبالملخّص (digest) نفسه، وتحتوي الصورة على `/app/sylvode-webhook` وعلى الملف التنفيذي القديم معًا (راجع التثبيت). وإلى أن يُنشر ذلك الإصدار، يفشل تشغيل الملف الشخصي بالقيم الافتراضية في سحب الصورة. لتشغيل إصدار أقدم، عيّن `SYLVODE_WEBHOOK_IMAGE` إلى وسم مثبّت من الصورة القديمة واستبدل `command` الخاص بالخدمة بالملف التنفيذي القديم، لأن الصور حتى 0.3.3 لا تحتوي على `/app/sylvode-webhook`؛ والاسمان القديمان مذكوران في [الترحيل من OpenPR](/ar/sylvode/getting-started/installation#migrating-from-openpr).

عدّل ملف الإعداد قبل تشغيل الخدمة. إدخال `security.webhook_secrets` فيه هو العنصر النائب `replace_with_webhook_secret`، ويجب استبداله بقيمة `secret` لاشتراك webhook المُنشأ في Sylvode. يرفض Sylvode Webhook البدء بسرّ فارغ أو بالعناصر النائبة الموجودة في أمثلته الخاصة، لكنه لا يتعرّف على هذا العنصر النائب: إذا شُغّلت الخدمة دون تغييره فإنها تقبل الطلبات الموقّعة بقيمة معروفة للجميع. يستمع المثال على `0.0.0.0:9090` مع `security.allow_unsigned = false` كما تتطلب الحاوية؛ ومع `allow_unsigned = true` على هذا العنوان، وهو ليس عنوان loopback، ترفض الخدمة البدء ما لم يُعيَّن أيضًا `security.allow_unsigned_non_loopback = true`. ينتهي الإعداد المرفوض برمز الحالة 1، ويعيد `restart: unless-stopped` تشغيله مرارًا، ويعرض `docker compose logs webhook` الخطأ. جميع حالات رفض البدء مذكورة في [فحوصات الترقية](https://github.com/sylvode/sylvode#upgrade-checks) الخاصة بخدمة webhook.

### وحدات التخزين

| وحدة التخزين | الغرض |
|--------|---------|
| `pgdata` | بيانات PostgreSQL |
| `./uploads` | الملفات المرفوعة (`[storage] dir = "/app/uploads"` في الملف المُنشأ) |
| `./migrations` | ترحيلات SQL للتهيئة الأولى لقاعدة البيانات |
| `./config/*.toml` | ملفات الإعدادات، مركّبة للقراءة فقط |

تعمل الحاويات بالمعرّف uid 1000؛ ويحذّر `scripts/start.sh` عندما يكون `./uploads` أو ملفات الإعدادات مملوكة لمعرّف uid آخر.

### فحوص السلامة

| الخدمة | الفحص | الفاصل الزمني |
|---------|-------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

### العمليات الشائعة

```bash
# View logs
docker compose logs -f api
docker compose logs -f mcp-server

# Restart a service
docker compose restart api

# Rebuild the binaries and restart
cargo build --workspace --release
docker compose up -d --build api

# Stop all services
docker compose down

# Stop and remove volumes (WARNING: deletes the database)
docker compose down -v

# Open psql in the database container
docker compose exec postgres psql -U openpr -d openpr

# Validate the configuration files without starting anything
bash scripts/start.sh --check-config
```

### Podman

يشغّل `scripts/start.sh` الأمر `docker compose`؛ على مضيف Podman، وفّر أمر `docker` مدعومًا بـ Podman ومزوّد compose. مع podman-compose، يبني `SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` مرة واحدة ويشغّل الخدمات وفق ترتيب الاعتماديات. يأخذ nginx الخاص بالواجهة الأمامية محلّل DNS الخاص به من ملف `/etc/resolv.conf` في الحاوية عند البدء، لذا لا حاجة إلى أي إعداد محلّل خاص بـ Podman. في Podman بدون صلاحيات الجذر، أصلح ملكية `./uploads` باستخدام `podman unshare chown -R 1000:1000 uploads`، كما يقترح `scripts/start.sh`.

### الخطوات التالية

- [النشر في بيئة الإنتاج](#production) -- الوكيل العكسي وHTTPS والأمان
- [الإعدادات](/ar/sylvode/configuration/) -- ملف الإعدادات ومتغيرات compose
- [استكشاف الأخطاء وإصلاحها](/ar/sylvode/troubleshooting/) -- المشكلات الشائعة

---

## النشر في بيئة الإنتاج {#production}

يغطي هذا الدليل تشغيل مكدس compose المرفق في بيئة الإنتاج مع HTTPS ووكيل عكسي وأسرار حقيقية ونسخ احتياطية.

### البنية المعمارية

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

### المتطلبات المسبقة

- مضيف مع Docker والإضافة `docker compose` (أو Podman)، وسلسلة أدوات Rust، وPython 3.11+، كما هو مذكور في [التثبيت](/ar/sylvode/getting-started/installation#prerequisites)
- اسم نطاق يشير إلى المضيف

### الخطوة 1: إنشاء الإعدادات ومراجعتها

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

### الخطوة 2: تشغيل المكدس

```bash
bash scripts/start.sh
```

يبني السكربت الملفات التنفيذية، ويشغّل الخدمات، وينتظر حتى يستجيب الـ API وخادم MCP والواجهة الأمامية على `127.0.0.1`.

### الخطوة 3: إعداد الوكيل العكسي

باستخدام Caddy على المضيف:

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

يحصل Caddy على شهادات TLS ويجددها تلقائيًا. مع nginx، مرّر اسم المضيف إلى `127.0.0.1:3000` واحصل على الشهادات بأداتك المعتادة.

### الخطوة 4: إنشاء المدير

يُنشأ الحساب الأول عبر `POST /api/v1/auth/register` ما دام لا يوجد أي مستخدم؛ ويصبح مدير النظام. افعل ذلك مباشرة بعد التشغيل الأول، قبل مشاركة عنوان URL:

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

بعد ذلك، يتطلب التسجيل رمز مدير.

### كشف خادم MCP

يُنشر خادم MCP على `127.0.0.1:8090`. إذا احتاج إليه عملاء ذكاء اصطناعي بعيدون، فضعه خلف الوكيل العكسي على اسم مضيف أو مسار خاص به. يجب أن يحمل كل طلب باستثناء `/health` رمز `Authorization: Bearer opr_...` الخاص بالمستدعي نفسه، ولا يحمل الخادم أي هوية خاصة به، لذا لا يصل المستدعي غير المصادَق إلى أي شيء سوى `/health`.

بالنسبة لـ SSE عبر وكيل، عطّل التخزين المؤقت للاستجابة على `/sse`، مثلًا باستخدام `flush_interval -1` في Caddy.

### قائمة التحقق الأمنية

#### المصادقة

- [ ] `auth.jwt_secret` قيمة عشوائية من 16 حرفًا على الأقل (يوصى بـ 64 حرفًا ست عشريًا)
- [ ] مدد صلاحية الرموز (`access_ttl_seconds`، `refresh_ttl_seconds`) تلائم سياستك
- [ ] أُنشئ حساب المدير الأول فور النشر
- [ ] لرموز البوت أضيق الأذونات الممكنة (`read`، `write`، `admin`) وسطح النقل الصحيح

#### قاعدة البيانات

- [ ] `POSTGRES_PASSWORD` قوية، ومطابقة لكلمة المرور في `database.url`
- [ ] PostgreSQL غير منشور (يكتفي ملف compose بـ `expose` له على شبكة compose)
- [ ] نسخ احتياطية منتظمة (أدناه)

#### الشبكة

- [ ] HTTPS عبر الوكيل العكسي
- [ ] إبقاء `SYLVODE_BIND_HOST` على `127.0.0.1` ما لم يكن هناك شيء خارج المضيف يجب أن يصل إلى المنافذ مباشرة
- [ ] جدار حماية لا يسمح إلا بمنافذ الوكيل
- [ ] لا يسرد `[outbound] allowed_hosts` إلا مستقبِلات webhook الداخلية التي تحتاج إليها، ويبقى `allow_private` على `false`

#### التطبيق

- [ ] `[logging] filter` دون توجيهات `debug` أو `trace` في بيئة الإنتاج
- [ ] مراقبة استخدام القرص لـ `./uploads`، أو `[storage] backend = "s3"`
- [ ] تهيئة تدوير سجلات الحاويات

### النسخ الاحتياطي لقاعدة البيانات

يكتب `scripts/backup-db.sh` ناتج `pg_dump` مضغوطًا بـ gzip لقاعدة البيانات `openpr` إلى `backups/openpr_backup_<timestamp>.sql.gz` ويحتفظ بآخر 7 نسخ احتياطية:

```bash
bash scripts/backup-db.sh
```

شغّله من cron، مثلًا يوميًا في الساعة 2 صباحًا:

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

يستعيد `scripts/restore-db.sh` نسخة احتياطية: فهو يحذف قاعدة البيانات `openpr` ويعيد إنشاءها، لذا أعد تشغيل `api` و`worker` و`mcp-server` بعد ذلك.

### المراقبة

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

### اعتبارات التوسع

- **الـ Worker**: تختار خطوط المعالجة المدعومة بالطوابير الصفوف باستخدام `SELECT ... FOR UPDATE SKIP LOCKED`، ويأخذ حسم الحوكمة قفلًا استشاريًا (advisory lock) في قاعدة البيانات، لذا يمكن لعدة نسخ من الـ worker مشاركة قاعدة بيانات واحدة.
- **خادم MCP**: لا يحتفظ بأي اتصال بقاعدة البيانات ولا بأي هوية خاصة به؛ ويُمرَّر كل استدعاء إلى الـ API.
- **PostgreSQL**: للتوافرية العالية، استخدم النسخ المتماثل في PostgreSQL أو قاعدة بيانات مُدارة، ووجّه `database.url` إليها.

### التحديث

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

يحتفظ `scripts/start.sh` بملفات الإعدادات الحالية، ويعيد بناء الملفات التنفيذية، ويعيد إنشاء الحاويات. يطبّق الـ API الترحيلات الجديدة عند بدء تشغيله. عند الترقية من إصدار يحمل اسم OpenPR، اقرأ [الترحيل من OpenPR](/ar/sylvode/getting-started/installation#migrating-from-openpr) أولًا.

### الخطوات التالية

- [النشر عبر Docker](#docker) -- مكدس compose بالتفصيل
- [الإعدادات](/ar/sylvode/configuration/) -- كل مفتاح من مفاتيح الإعدادات
- [استكشاف الأخطاء وإصلاحها](/ar/sylvode/troubleshooting/) -- المشكلات الشائعة
