---
title: نشر Docker
description: "نشر Dist بـ Docker وDocker Compose. إعداد الحاوية والأجزاء وبنيات متعددة المعماريات وفحوصات الصحة."
---

# نشر Docker

يُشحن Dist كصورة Docker واحدة تشمل الثنائي Go مع الواجهة الأمامية المدمجة. لا يلزم وجود حاويات إضافية -- فقط ارفع أجزاءً للبيانات الدائمة.

## البدء السريع

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  dist/dist:latest
```

## Docker Compose

أنشئ `docker-compose.yml`:

```yaml
version: "3.8"

services:
  dist:
    image: dist/dist:latest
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

## الأجزاء (Volumes)

| نقطة التثبيت | الغرض | يلزم نسخه احتياطياً |
|-------------|-------|---------------------|
| `/data` | قاعدة بيانات SQLite | نعم |
| `/app/uploads` | الملفات الثنائية المرفوعة | نعم (ما لم تستخدم S3) |
| `/app/config.json` | ملف الإعداد (اختياري) | نعم |

::: warning ديمومة البيانات
بدون تثبيت الأجزاء، تُفقد جميع البيانات عند إعادة إنشاء الحاوية. ارفع دائماً `/data` و`/app/uploads` للاستخدام الإنتاجي.
:::

## استخدام ملف إعداد

ارفع ملف إعداد للتحكم الكامل:

```yaml
services:
  dist:
    image: dist/dist:latest
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
      - ./config.json:/app/config.json:ro
```

## فحص الصحة

يعرض Dist نقطة نهاية صحة على `/healthz`:

```bash
curl http://localhost:8000/healthz
# {"ok": true}
```

يشمل مثال Docker Compose أعلاه إعداد فحص الصحة. لمنظّمي الحاويات مثل Kubernetes أو Nomad، استخدم هذه النقطة لفحوصات الحياة والجاهزية.

## متعدد المعماريات

تدعم صورة Docker لـ Dist كلاً من `linux/amd64` و`linux/arm64`. يسحب Docker تلقائياً المعمارية الصحيحة لمضيفك.

لبناء صور متعددة المعماريات بنفسك:

```bash
./scripts/docker-build.sh
```

يستخدم هذا Docker Buildx لإنشاء صور لكلا المعماريتين.

## متطلبات الموارد

Dist خفيف الوزن:

| المورد | الحد الأدنى | الموصى به |
|--------|------------|----------|
| CPU | 1 نواة | 2 نواة |
| RAM | 64 ميغابايت | 256 ميغابايت |
| قرص | 100 ميغابايت (التطبيق) | يعتمد على الملفات المرفوعة |

قاعدة بيانات SQLite والثنائي Go لهما عبء ضئيل. يتوسّع استخدام الموارد أساساً مع تخزين الرفعات والاتصالات المتزامنة.

## السجلات

عرض سجلات الحاوية:

```bash
docker logs -f dist
```

يُسجّل Dist على stdout بتنسيق منظم، متوافق مع أدوات تجميع السجلات.

## التحديث

```bash
docker compose pull
docker compose up -d
```

::: tip تحديثات بدون توقف
يبدأ Dist بسرعة (أقل من ثانية). للتحديثات شبه الخالية من التوقف، استخدم فحص صحة الوكيل العكسي الذي يوجّه حركة المرور تلقائياً إلى الحاوية الجديدة بمجرد اجتياز فحص الصحة.
:::

## الخطوات التالية

- [النشر الإنتاجي](./production) -- الوكيل العكسي وTLS والأمان
- [مرجع الإعداد](../configuration/) -- جميع خيارات الإعداد
- [استكشاف الأخطاء](../troubleshooting/) -- مشكلات Docker الشائعة
