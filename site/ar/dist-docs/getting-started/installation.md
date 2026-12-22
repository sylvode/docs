---
title: التثبيت
description: "تشغيل Dist بـ Docker أو البناء من المصدر. خيارات الإعداد ومتغيرات البيئة والتحقق من التثبيت."
---

# التثبيت

## Docker (موصى به)

أسرع طريقة لتشغيل Dist:

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  -e DIST_ADMIN_TOKEN=your-admin-token \
  -e DIST_UPLOAD_TOKEN=your-upload-token \
  -e DIST_PRIMARY_DOMAIN=https://your-domain.com \
  dist/dist:latest
```

## متغيرات البيئة

| المتغير | مطلوب | الوصف |
|---------|-------|-------|
| `DIST_ADMIN_TOKEN` | نعم | رمز مصادقة الإدارة |
| `DIST_UPLOAD_TOKEN` | نعم | رمز مصادقة رفع الملفات |
| `DIST_PRIMARY_DOMAIN` | نعم لـ iOS | URL العام للمنشورات وروابط التنزيل |
| `DIST_PORT` | لا | منفذ HTTP (الافتراضي: `8000`) |
| `DIST_DATA_DIR` | لا | دليل SQLite (الافتراضي: `data`) |

::: warning أمان الرموز
غيّر دائماً الرموز الافتراضية (`dev-admin-token` و`dev-upload-token`) قبل النشر الإنتاجي. استخدم `openssl rand -hex 16` لإنشاء رموز آمنة.
:::

## Docker Compose

أنشئ ملف `docker-compose.yml`:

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

## البناء من المصدر

### المتطلبات الأساسية

- Go 1.21+
- Node.js 18+ و npm
- make (اختياري)

### خطوات البناء

```bash
# البناء بالكامل (الواجهة الأمامية + الثنائي)
make build

# أو يدوياً:

# بناء الواجهة العامة
cd web/front && npm ci && npm run build && cd ../..

# بناء لوحة الإدارة
cd web/admin && npm ci && npm run build && cd ../..

# بناء الثنائي Go (يضم الواجهة الأمامية)
go build -o dist ./cmd/dist
```

### تشغيل الثنائي

```bash
DIST_ADMIN_TOKEN=admin-token \
DIST_UPLOAD_TOKEN=upload-token \
DIST_PRIMARY_DOMAIN=http://localhost:8000 \
./dist
```

## التحقق من التثبيت

تحقق من أن Dist يعمل:

```bash
curl http://localhost:8000/healthz
# {"ok": true}
```

افتح `http://localhost:8000` للوصول إلى لوحة الإدارة.

## الخطوات التالية

- [البدء السريع](./quickstart) -- إنشاء أول منتج وتحميل بناء
- [مرجع الإعداد](../configuration/) -- جميع خيارات الإعداد
- [النشر الإنتاجي](../deployment/production) -- إعداد HTTPS والأمان
