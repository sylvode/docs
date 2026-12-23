---
title: النشر والتكوين
---

# النشر والتكوين

---

## نشر Docker {#docker}

يُشحن Dist كصورة Docker واحدة تشمل الثنائي Go مع الواجهة الأمامية المدمجة. لا يلزم وجود حاويات إضافية -- فقط ارفع أجزاءً للبيانات الدائمة.

### البدء السريع

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### Docker Compose

أنشئ `docker-compose.yml`:

```yaml
version: "3.8"

services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "127.0.0.1:8000:8000"
    environment:
      DIST_ADMIN_TOKEN: ${DIST_ADMIN_TOKEN}
      DIST_UPLOAD_TOKEN: ${DIST_UPLOAD_TOKEN}
      DIST_PRIMARY_DOMAIN: ${DIST_PRIMARY_DOMAIN:-http://localhost:8000}
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:8000/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s

volumes:
  dist-data:
  dist-uploads:
```

أنشئ ملف `.env` بجانب ملف Compose:

```bash
DIST_ADMIN_TOKEN=your-secure-admin-token
DIST_UPLOAD_TOKEN=your-secure-upload-token
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

ابدأ الخدمة:

```bash
docker compose up -d
```

### الأجزاء (Volumes)

| نقطة التثبيت | الغرض | يلزم نسخه احتياطياً |
|-------------|-------|---------------------|
| `/data` | قاعدة بيانات SQLite | نعم |
| `/app/uploads` | الملفات الثنائية المرفوعة | نعم (ما لم تستخدم S3) |
| `/app/config.json` | ملف الإعداد (اختياري) | نعم |

::: warning ديمومة البيانات
بدون تثبيت الأجزاء، تُفقد جميع البيانات عند إعادة إنشاء الحاوية. ارفع دائماً `/data` و`/app/uploads` للاستخدام الإنتاجي.
:::

### استخدام ملف إعداد

ارفع ملف إعداد للتحكم الكامل:

```yaml
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
      - ./config.json:/app/config.json:ro
```

### فحص الصحة

يعرض Dist نقطة نهاية صحة على `/healthz`:

```bash
curl http://localhost:8000/healthz
# {"ok": true}
```

يشمل مثال Docker Compose أعلاه إعداد فحص الصحة. لمنظّمي الحاويات مثل Kubernetes أو Nomad، استخدم هذه النقطة لفحوصات الحياة والجاهزية.

### متعدد المعماريات

تدعم صورة Docker لـ Dist كلاً من `linux/amd64` و`linux/arm64`. يسحب Docker تلقائياً المعمارية الصحيحة لمضيفك.

لبناء صور متعددة المعماريات بنفسك:

```bash
./scripts/docker-build.sh
```

يستخدم هذا Docker Buildx لإنشاء صور لكلا المعماريتين.

### متطلبات الموارد

Dist خفيف الوزن:

| المورد | الحد الأدنى | الموصى به |
|--------|------------|----------|
| CPU | 1 نواة | 2 نواة |
| RAM | 64 ميغابايت | 256 ميغابايت |
| قرص | 100 ميغابايت (التطبيق) | يعتمد على الملفات المرفوعة |

قاعدة بيانات SQLite والثنائي Go لهما عبء ضئيل. يتوسّع استخدام الموارد أساساً مع تخزين الرفعات والاتصالات المتزامنة.

### السجلات

عرض سجلات الحاوية:

```bash
docker logs -f dist
```

يُسجّل Dist على stdout بتنسيق منظم، متوافق مع أدوات تجميع السجلات.

### التحديث

```bash
docker compose pull
docker compose up -d
```

::: tip تحديثات بدون توقف
يبدأ Dist بسرعة (أقل من ثانية). للتحديثات شبه الخالية من التوقف، استخدم فحص صحة الوكيل العكسي الذي يوجّه حركة المرور تلقائياً إلى الحاوية الجديدة بمجرد اجتياز فحص الصحة.
:::

### الخطوات التالية

- [النشر الإنتاجي](#production) -- الوكيل العكسي وTLS والأمان
- [مرجع الإعداد](#configuration) -- جميع خيارات الإعداد
- [استكشاف الأخطاء](/ar/dist/troubleshooting/) -- مشكلات Docker الشائعة

---

## النشر الإنتاجي {#production}

يغطي هذا الدليل كل ما يلزم لتشغيل Dist في بيئة إنتاجية: الوكيل العكسي مع TLS وإعداد الرمز الآمن واستراتيجية النسخ الاحتياطي والمراقبة.

### الهندسة المعمارية

```mermaid
graph LR
    USER["Users / CI Pipeline"]
    PROXY["Reverse Proxy<br/>Nginx / Caddy<br/>TLS Termination"]
    DIST["Dist Server<br/>:8000"]
    DB["SQLite<br/>/data/dist.db"]
    STORAGE["File Storage<br/>Local or S3/R2"]

    USER -->|HTTPS :443| PROXY
    PROXY -->|HTTP :8000| DIST
    DIST --> DB
    DIST --> STORAGE
```

### إعداد الوكيل العكسي

#### Caddy (موصى به)

يحصل Caddy تلقائياً على شهادات TLS من Let's Encrypt ويجدّدها:

```
dist.example.com {
    reverse_proxy localhost:8000
}
```

هذا كل شيء. يتولى Caddy HTTPS وHTTP/2 وإدارة الشهادات تلقائياً.

#### Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name dist.example.com;

    ssl_certificate /etc/letsencrypt/live/dist.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/dist.example.com/privkey.pem;

    client_max_body_size 2G;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Large file uploads
        proxy_request_buffering off;
        proxy_read_timeout 600s;
    }
}

server {
    listen 80;
    server_name dist.example.com;
    return 301 https://$host$request_uri;
}
```

::: warning client_max_body_size
اضبط `client_max_body_size` بحجم كافٍ لأكبر بنيات لديك. يمكن أن تكون ملفات IPA وAPK مئات الميغابايتات. يسمح المثال أعلاه بما يصل إلى 2 غيغابايت.
:::

#### الحصول على شهادة TLS

باستخدام Certbot مع Nginx:

```bash
sudo certbot --nginx -d dist.example.com
```

باستخدام Certbot المستقل:

```bash
sudo certbot certonly --standalone -d dist.example.com
```

### قائمة تدقيق الأمان

#### 1. تغيير الرموز الافتراضية

أنشئ رموزاً عشوائية آمنة:

```bash
# إنشاء رمز عشوائي من 32 حرفاً
openssl rand -hex 16
```

اضبطها عبر متغيرات البيئة أو الإعداد:

```bash
DIST_ADMIN_TOKEN=$(openssl rand -hex 16)
DIST_UPLOAD_TOKEN=$(openssl rand -hex 16)
```

#### 2. الربط بـ localhost

قدّم Dist فقط عبر الوكيل العكسي:

```yaml
ports:
  - "127.0.0.1:8000:8000"  # Not 0.0.0.0:8000
```

#### 3. تعيين النطاق الأساسي

أعدّ النطاق العام الصحيح لـ manifests iOS والردود:

```bash
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

::: danger Manifests iOS
إذا كان `primary_domain` خاطئاً، سيفشل تثبيت iOS OTA. يحتوي ملف manifest plist على روابط تنزيل يستخدمها iOS لجلب ملف IPA. يجب أن تكون هذه الروابط قابلة للوصول من جهاز المستخدم.
:::

#### 4. رموز رفع منفصلة

أصدر رموز رفع مختلفة لخطوط CI/CD أو أعضاء الفريق المختلفين:

```json
{
  "auth": {
    "upload_tokens": [
      "token-for-ios-pipeline",
      "token-for-android-pipeline",
      "token-for-desktop-pipeline"
    ],
    "admin_tokens": [
      "admin-token-for-ops-team"
    ]
  }
}
```

يتيح هذا إلغاء رموز فردية دون تعطيل خطوط أخرى.

### استراتيجية النسخ الاحتياطي

#### ما يجب نسخه احتياطياً

| المكوّن | المسار | الحجم | التكرار |
|---------|--------|-------|---------|
| قاعدة بيانات SQLite | `/data/dist.db` | صغير (أقل من 100 ميغابايت عادةً) | يومي |
| الملفات المرفوعة | `/app/uploads/` | قد يكون كبيراً | بعد كل رفع (أو استخدم S3) |
| ملف الإعداد | `config.json` | صغير جداً | عند التغيير |

#### نسخ SQLite احتياطياً

```bash
# نسخ ملف قاعدة البيانات (آمن أثناء تشغيل Dist -- SQLite يستخدم وضع WAL)
cp /data/dist.db /backups/dist-$(date +%Y%m%d).db
```

#### سكريبت نسخ احتياطي آلي

```bash
#!/bin/bash
BACKUP_DIR="/backups/dist"
DATE=$(date +%Y%m%d-%H%M)

mkdir -p "$BACKUP_DIR"

# Database
cp /path/to/data/dist.db "$BACKUP_DIR/dist-$DATE.db"

# Uploads (if using local storage)
tar czf "$BACKUP_DIR/uploads-$DATE.tar.gz" /path/to/uploads/

# Cleanup old backups (keep 30 days)
find "$BACKUP_DIR" -name "*.db" -mtime +30 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete
```

::: tip تخزين S3
إذا كنت تستخدم تخزيناً متوافقاً مع S3 (R2 أو AWS S3 أو MinIO)، فالملفات المرفوعة موجودة بالفعل على وحدة تخزين خلفية متكررة. تحتاج فقط إلى نسخ قاعدة بيانات SQLite احتياطياً.
:::

### المراقبة

#### فحص الصحة

راقب نقطة نهاية `/healthz`:

```bash
curl -sf http://localhost:8000/healthz || echo "Dist is down"
```

#### مع مراقبة وقت التشغيل

وجّه خدمة مراقبة وقت التشغيل (UptimeRobot وHetrix إلخ.) إلى:

```
https://dist.example.com/healthz
```

الاستجابة المتوقعة: `{"ok": true}` مع HTTP 200.

#### مراقبة السجلات

يُسجّل Dist على stdout. استخدم برنامج تشغيل السجل لوقت تشغيل حاويتك لإعادة توجيه السجلات إلى نظام التجميع:

```yaml
services:
  dist:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### Docker Compose الإنتاجي الكامل

```yaml
version: "3.8"

services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "127.0.0.1:8000:8000"
    environment:
      DIST_ADMIN_TOKEN: ${DIST_ADMIN_TOKEN}
      DIST_UPLOAD_TOKEN: ${DIST_UPLOAD_TOKEN}
      DIST_PRIMARY_DOMAIN: https://dist.example.com
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:8000/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
    deploy:
      resources:
        limits:
          memory: 512M

volumes:
  dist-data:
  dist-uploads:
```

### الخطوات التالية

- [نشر Docker](#docker) -- أساسيات Docker والإعداد
- [مرجع الإعداد](#configuration) -- جميع الإعدادات
- [استكشاف الأخطاء](/ar/dist/troubleshooting/) -- مشكلات الإنتاج الشائعة

---

## مرجع الإعداد {#configuration}

يمكن إعداد Dist من خلال ملف `config.json` أو متغيرات البيئة أو لوحة الإدارة (للإعدادات في وقت التشغيل مثل التخزين و Apple API).

### أولوية الإعداد

1. **متغيرات البيئة** -- الأولوية القصوى، تتجاوز كل شيء
2. **ملف config.json** -- يُحمَّل عند بدء التشغيل
3. **القيم الافتراضية** -- تُستخدم عند عدم تحديد أي شيء

### ملف الإعداد

أنشئ `config.json` في دليل العمل (أو ارفعه في Docker):

```json
{
  "server": {
    "port": "8000",
    "primary_domain": "https://dist.example.com",
    "secondary_domains": [
      "https://cdn1.example.com",
      "https://cdn2.example.com"
    ],
    "organization": "Your Company Name",
    "bundle_id_prefix": "com.yourcompany.dist",
    "data_dir": "data",
    "db_path": "data/dist.db",
    "dev_proxy_front": "",
    "dev_proxy_admin": ""
  },
  "auth": {
    "upload_tokens": ["your-upload-token"],
    "admin_tokens": ["your-admin-token"]
  }
}
```

### إعدادات الخادم

| المفتاح | النوع | الافتراضي | الوصف |
|---------|-------|----------|-------|
| `server.port` | string | `"8000"` | منفذ استماع HTTP |
| `server.primary_domain` | string | `"http://localhost:8000"` | URL العام المستخدم في المنشورات والردود وروابط التنزيل |
| `server.secondary_domains` | string[] | `[]` | نطاقات إضافية (CDN أو وصول بديل) |
| `server.organization` | string | `"Dist Distribution"` | اسم المؤسسة في ملفات تعريف iOS |
| `server.bundle_id_prefix` | string | `""` | بادئة معرف الحزمة للملفات الشخصية المولَّدة |
| `server.data_dir` | string | `"data"` | دليل قاعدة بيانات SQLite |
| `server.db_path` | string | `"data/dist.db"` | مسار ملف قاعدة البيانات الصريح |
| `server.dev_proxy_front` | string | `""` | URL خادم Vite dev للصفحة العامة (للتطوير فقط) |
| `server.dev_proxy_admin` | string | `""` | URL خادم Vite dev للوحة الإدارة (للتطوير فقط) |

::: warning النطاق الأساسي
إعداد `primary_domain` ضروري لتوزيع iOS OTA. يجب أن يكون URL الـ HTTPS الذي يصل إليه المستخدمون النهائيون. تستخدم ملفات manifest لـ iOS هذا الـ URL لروابط التنزيل، وردود UDID تُعاد توجيهها إلى هذا النطاق.
:::

### المصادقة

| المفتاح | النوع | الافتراضي | الوصف |
|---------|-------|----------|-------|
| `auth.upload_tokens` | string[] | `["dev-upload-token"]` | رموز لـ API الرفع |
| `auth.admin_tokens` | string[] | `["dev-admin-token"]` | رموز لـ admin API (تشمل إذن الرفع) |

::: danger تغيير الرموز الافتراضية
الرموز الافتراضية (`dev-upload-token` و`dev-admin-token`) للتطوير فقط. غيّرها دائماً قبل النشر الإنتاجي.
:::

رموز متعددة مدعومة لكل نطاق، مما يتيح إصدار رموز مختلفة لخطوط CI/CD أو أعضاء الفريق المختلفين وإلغاؤها بشكل فردي.

### متغيرات البيئة

تجاوز أي قيمة إعداد بمتغيرات البيئة:

| المتغير | مكافئ الإعداد | الوصف |
|---------|--------------|-------|
| `DIST_PORT` | `server.port` | منفذ استماع HTTP |
| `DIST_DATA_DIR` | `server.data_dir` | دليل قاعدة البيانات |
| `DIST_PRIMARY_DOMAIN` | `server.primary_domain` | URL النطاق العام |
| `DIST_ADMIN_TOKEN` | `auth.admin_tokens[0]` | رمز الإدارة (يستبدل الرمز الأول) |
| `DIST_UPLOAD_TOKEN` | `auth.upload_tokens[0]` | رمز الرفع (يستبدل الرمز الأول) |

مثال:

```bash
DIST_PORT=9000 \
DIST_PRIMARY_DOMAIN=https://dist.example.com \
DIST_ADMIN_TOKEN=secure-random-token \
./dist
```

### إعداد التخزين

#### التخزين المحلي (الافتراضي)

تُخزَّن الملفات على `uploads/{product_id}/{variant_id}/{release_id}/filename.ext` بالنسبة لدليل العمل. لا يلزم إعداد إضافي.

#### التخزين المتوافق مع S3

أعدّ تخزين S3 في لوحة الإدارة تحت **الإعدادات > التخزين**، أو عبر API:

```bash
curl -X PUT http://localhost:8000/admin/api/settings \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "storage_type": "s3",
    "s3_endpoint": "https://account-id.r2.cloudflarestorage.com",
    "s3_bucket": "dist-uploads",
    "s3_access_key": "your-access-key",
    "s3_secret_key": "your-secret-key",
    "s3_public_url": "https://cdn.example.com"
  }'
```

المزوّدون المدعومون:
- **Cloudflare R2** -- لا رسوم تدفق للخارج، متوافق مع S3
- **AWS S3** -- S3 القياسي
- **MinIO** -- تخزين متوافق مع S3 ذاتي الاستضافة
- أي مزوّد متوافق مع S3

::: tip نطاق الرفع
إذا كان نطاقك الأساسي له قيود على CDN لحجم الملف، أعدّ `upload_domain` كنطاق منفصل يتجاوز قيود CDN لرفع الملفات الكبيرة.
:::

### Apple Developer API

أعدّ بيانات اعتماد Apple Developer API للتسجيل التلقائي للأجهزة. اضبطها في لوحة الإدارة تحت **الإعدادات > Apple Developer API**، أو عبر API:

| الحقل | الوصف |
|-------|-------|
| `apple_key_id` | معرف مفتاح API من App Store Connect |
| `apple_issuer_id` | معرف المُصدِر (بتنسيق UUID) |
| `apple_private_key` | محتوى المفتاح الخاص بتنسيق PEM |
| `apple_team_id` | معرف فريق Apple Developer |

راجع [توزيع iOS](/ar/dist/distribution/#ios) لتعليمات الإعداد.

### قاعدة البيانات

يستخدم Dist SQLite عبر GORM. يُنشأ ملف قاعدة البيانات تلقائياً في المسار المُعيَّن `db_path`. تعمل عمليات الترحيل تلقائياً عند بدء التشغيل.

::: info النسخ الاحتياطي
لنسخ Dist احتياطياً، انسخ ملف قاعدة بيانات SQLite ودليل `uploads/`. للتخزين S3، يلزم النسخ الاحتياطي المحلي لملف قاعدة البيانات فقط.
:::

### إعدادات التطوير

للتطوير المحلي مع إعادة التحميل الساخن:

```json
{
  "server": {
    "dev_proxy_front": "http://localhost:5173",
    "dev_proxy_admin": "http://localhost:5174"
  }
}
```

عند ضبط `dev_proxy_front` أو `dev_proxy_admin`، يُوكّل Dist الطلبات إلى خادم Vite للتطوير بدلاً من تقديم الواجهة الأمامية المدمجة. يتيح هذا استبدال الوحدات الساخن أثناء التطوير.

### الخطوات التالية

- [نشر Docker](#docker) -- إعداد Docker والأجزاء
- [النشر الإنتاجي](#production) -- الوكيل العكسي وتقوية الأمان
- [نظرة عامة على API](/ar/dist/api/) -- تفاصيل مصادقة API
