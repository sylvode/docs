---
title: نظرة عامة على واجهة برمجة التطبيقات
description: "مرجع REST API لـ Dist. المصادقة بالرمز واستجابات JSON ونقاط النهاية لرفع البنيات وإدارة المنتجات والاستعلام عن الإحصائيات."
---
# نظرة عامة على واجهة برمجة التطبيقات

يعرض Dist REST API لرفع البنيات وإدارة المنتجات والاستعلام عن الإحصائيات. جميع التفاعلات البرمجية -- من رفع CI/CD إلى عمليات لوحة الإدارة -- تمر عبر هذا API.

## URL الأساسي

جميع نقاط نهاية API نسبية إلى URL خادم Dist:

```
https://your-domain.com
```

## المصادقة

تتطلب نقاط النهاية المحمية رأس `X-Auth-Token`. يستخدم Dist نطاقَي رمز:

| النطاق | الصلاحيات | الرأس |
|--------|----------|-------|
| `upload` | رفع البنيات | `X-Auth-Token: YOUR_UPLOAD_TOKEN` |
| `admin` | وصول إدارة كامل (يشمل الرفع) | `X-Auth-Token: YOUR_ADMIN_TOKEN` |

تُعيَّن الرموز في `config.json` أو عبر متغيرات البيئة. راجع [الإعداد](/ar/dist/deployment/#configuration).

::: warning
الطلبات إلى نقاط النهاية المحمية بدون رمز صالح تستقبل استجابة `401 Unauthorized`.
:::

## تنسيق الاستجابة

جميع استجابات JSON تتبع بنية موحدة:

**نجاح:**

```json
{
  "ok": true,
  "data": { ... }
}
```

**خطأ:**

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

### رموز الأخطاء

| الرمز | حالة HTTP | الوصف |
|-------|----------|-------|
| `BAD_REQUEST` | 400 | معاملات طلب غير صالحة |
| `UNAUTHORIZED` | 401 | رمز مصادقة مفقود أو غير صالح |
| `FORBIDDEN` | 403 | الرمز يفتقر إلى النطاق المطلوب |
| `NOT_FOUND` | 404 | المورد غير موجود |
| `INTERNAL_ERROR` | 500 | خطأ في الخادم |

## ملخص نقاط النهاية

### نقاط النهاية العامة (بدون مصادقة)

| الطريقة | المسار | الوصف |
|---------|--------|-------|
| GET | `/products/:slug` | صفحة تنزيل المنتج (HTML) |
| GET | `/d/:releaseID` | تنزيل الملف مباشرةً |
| GET | `/ios/:releaseID/manifest.plist` | manifest iOS OTA |
| GET | `/udid/profile.mobileconfig?variant=:id` | ملف تعريف ربط UDID |
| POST | `/udid/callback` | رد UDID (من iOS) |
| GET | `/udid/status?variant=:id` | حالة ربط UDID |
| GET | `/healthz` | فحص الصحة |

### نقاط نهاية الرفع (رمز الرفع)

| الطريقة | المسار | الوصف |
|---------|--------|-------|
| POST | `/upload` | رفع ملف بناء |

### نقاط نهاية الإدارة (رمز الإدارة)

| الطريقة | المسار | الوصف |
|---------|--------|-------|
| POST | `/admin/api/smart-upload` | رفع ذكي مع كشف تلقائي |
| GET | `/admin/api/products` | قائمة المنتجات |
| POST | `/admin/api/products` | إنشاء منتج |
| GET | `/admin/api/products/:id` | الحصول على منتج مع متغيراته |
| PUT | `/admin/api/products/:id` | تحديث منتج |
| DELETE | `/admin/api/products/:id` | حذف منتج |
| POST | `/admin/api/products/:id/variants` | إنشاء متغير |
| PUT | `/admin/api/variants/:id` | تحديث متغير |
| DELETE | `/admin/api/variants/:id` | حذف متغير |
| GET | `/admin/api/variants/:id/stats` | إحصائيات المتغير |
| DELETE | `/admin/api/releases/:id` | حذف إصدار |
| PUT | `/admin/api/apps/:id/publish` | نشر تطبيق |
| PUT | `/admin/api/apps/:id/unpublish` | إلغاء نشر تطبيق |
| GET | `/admin/api/events` | استعلام الأحداث |
| GET | `/admin/api/ios_devices` | قائمة أجهزة iOS |
| POST | `/admin/api/devices/:id/register-apple` | تسجيل جهاز مع Apple |
| POST | `/admin/api/devices/register-apple` | تسجيل دفعي للأجهزة |
| GET | `/admin/api/settings` | الحصول على الإعدادات |
| PUT | `/admin/api/settings` | تحديث الإعدادات |
| GET | `/admin/api/upload-config` | الحصول على إعداد الرفع |
| GET | `/admin/api/apple/status` | حالة Apple API |
| GET | `/admin/api/apple/devices` | الأجهزة المسجّلة في Apple |

### نقاط نهاية التصدير (رمز الإدارة)

| الطريقة | المسار | الوصف |
|---------|--------|-------|
| GET | `/admin/exports/releases.csv` | تصدير الإصدارات |
| GET | `/admin/exports/events.csv` | تصدير الأحداث |
| GET | `/admin/exports/ios_devices.csv` | تصدير أجهزة iOS |

## تنسيق المعرف

جميع معرفات الموارد تستخدم تنسيق بادئة + سلسلة عشوائية:

| البادئة | المورد |
|--------|--------|
| `prd_` | المنتج |
| `var_` | المتغير |
| `rel_` | الإصدار |
| `app_` | التطبيق (قديم) |

## المراجع التفصيلية

- [واجهة برمجة تطبيقات الرفع](#upload) -- نقطة نهاية الرفع مع مرجع الحقول والأمثلة
- [واجهة برمجة تطبيقات الإدارة](#admin) -- توثيق كامل لنقاط نهاية الإدارة

---

## واجهة برمجة تطبيقات الرفع {#upload}

يوفر Dist نقطتَي رفع: رفع عادي للبيانات الوصفية الصريحة، ورفع ذكي يكتشف البيانات الوصفية تلقائياً من الحزمة المرفوعة.

### الرفع العادي

```
POST /upload
Content-Type: multipart/form-data
X-Auth-Token: <upload_token or admin_token>
```

#### حقول الطلب

| الحقل | مطلوب | النوع | الوصف |
|-------|-------|-------|-------|
| `variant_id` | نعم | string | معرف المتغير الهدف (مثلاً `var_def456`) |
| `app_file` | نعم | ملف | الملف الثنائي (IPA، APK، DMG، EXE، إلخ.) |
| `version` | لا | string | سلسلة الإصدار (مثلاً "1.2.0") |
| `build` | لا | integer | رقم البناء (مثلاً 120) |
| `channel` | لا | string | قناة التوزيع (مثلاً "internal", "beta") |
| `min_os` | لا | string | الحد الأدنى لإصدار نظام التشغيل (مثلاً "15.0") |
| `changelog` | لا | string | نص ملاحظات الإصدار |

#### مثال

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0" \
  -F "build=120" \
  -F "channel=beta" \
  -F "min_os=15.0" \
  -F "changelog=Bug fixes and performance improvements"
```

#### الاستجابة (201 Created)

```json
{
  "ok": true,
  "data": {
    "app": {
      "id": "app_xxx",
      "name": "MyApp",
      "platform": "ios",
      "bundle_id": "com.example.myapp"
    },
    "release": {
      "id": "rel_b1cqa",
      "version": "1.2.0",
      "build": 120
    },
    "urls": {
      "page": "https://dist.example.com/products/myapp",
      "download": "https://dist.example.com/d/rel_b1cqa",
      "ios_manifest": "https://dist.example.com/ios/rel_b1cqa/manifest.plist",
      "ios_install": "itms-services://?action=download-manifest&url=https://dist.example.com/ios/rel_b1cqa/manifest.plist"
    }
  }
}
```

كائن `urls` يوفر روابط جاهزة للاستخدام:
- `page` -- URL صفحة تنزيل المنتج
- `download` -- URL التنزيل المباشر للملف الثنائي
- `ios_manifest` -- URL ملف manifest plist لـ iOS (لمتغيرات iOS فقط)
- `ios_install` -- رابط التثبيت `itms-services://` الكامل (لمتغيرات iOS فقط)

### الرفع الذكي

```
POST /admin/api/smart-upload
Content-Type: multipart/form-data
X-Auth-Token: <admin_token>
```

يقبل الرفع الذكي نفس حقول الرفع العادي لكنه يكتشف البيانات الوصفية تلقائياً من الحزمة المرفوعة.

::: tip ما يُكتشف تلقائياً
لـ **ملفات IPA**: معرف الحزمة، الإصدار (`CFBundleShortVersionString`)، رقم البناء (`CFBundleVersion`)، أيقونة التطبيق، الحد الأدنى لإصدار iOS.

لـ **ملفات APK**: اسم الحزمة، اسم الإصدار، رمز الإصدار، أيقونة التطبيق، الحد الأدنى لإصدار SDK.

صيغ سطح المكتب (DMG وEXE وDEB إلخ.) لا تدعم الكشف التلقائي. أدخل version وbuild صراحةً.
:::

#### مثال

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

الحقول المصرّح بها صراحةً تتجاوز القيم المستخرجة تلقائياً:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0-rc1" \
  -F "changelog=Release candidate 1"
```

### استجابات الأخطاء

#### معرف متغير مفقود (400)

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

#### رمز غير صالح (401)

```json
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid or missing auth token"
  }
}
```

#### متغير غير موجود (404)

```json
{
  "ok": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "variant not found"
  }
}
```

### أمثلة CI/CD

#### GitHub Actions

```yaml
- name: Upload iOS build to Dist
  run: |
    RESPONSE=$(curl -s -X POST ${{ secrets.DIST_URL }}/upload \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "variant_id=${{ secrets.DIST_IOS_VARIANT }}" \
      -F "app_file=@build/MyApp.ipa" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}")
    echo "Upload response: $RESPONSE"
    echo "Download URL: $(echo $RESPONSE | jq -r '.data.urls.page')"
```

#### GitLab CI

```yaml
upload:
  stage: deploy
  script:
    - |
      curl -X POST ${DIST_URL}/upload \
        -H "X-Auth-Token: ${DIST_UPLOAD_TOKEN}" \
        -F "variant_id=${DIST_VARIANT_ID}" \
        -F "app_file=@build/output/app-release.apk" \
        -F "version=${CI_COMMIT_TAG}" \
        -F "build=${CI_PIPELINE_IID}" \
        -F "channel=beta"
  only:
    - tags
```

#### سكريبت Shell

```bash
#!/bin/bash
# upload.sh - Upload a build to Dist
DIST_URL="https://dist.example.com"
TOKEN="your-upload-token"
VARIANT="var_def456"
FILE="$1"
VERSION="$2"

if [ -z "$FILE" ] || [ -z "$VERSION" ]; then
  echo "Usage: ./upload.sh <file> <version>"
  exit 1
fi

curl -X POST "${DIST_URL}/upload" \
  -H "X-Auth-Token: ${TOKEN}" \
  -F "variant_id=${VARIANT}" \
  -F "app_file=@${FILE}" \
  -F "version=${VERSION}" \
  -F "build=$(date +%s)"
```

### الخطوات التالية

- [واجهة برمجة تطبيقات الإدارة](#admin) -- مرجع كامل لنقاط نهاية الإدارة
- [إدارة الإصدارات](/ar/dist/products/#releases) -- إدارة الإصدارات المرفوعة
- [نظرة عامة على التوزيع](/ar/dist/distribution/) -- كيف تصل الرفعات إلى المستخدمين النهائيين

---

## واجهة برمجة تطبيقات الإدارة {#admin}

جميع نقاط نهاية الإدارة تتطلب رأس `X-Auth-Token` مع رمز ذي نطاق admin. رموز الإدارة لها وصول كامل إلى جميع عمليات API بما فيها الرفع.

### المنتجات

#### قائمة المنتجات

```
GET /admin/api/products
```

يُعيد جميع المنتجات مع معلوماتها الأساسية.

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### إنشاء منتج

```
POST /admin/api/products
Content-Type: application/json
```

| الحقل | مطلوب | الوصف |
|-------|-------|-------|
| `name` | نعم | اسم عرض المنتج |
| `slug` | نعم | معرف URL (فريد) |
| `description` | لا | وصف المنتج |

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "MyApp", "slug": "myapp", "description": "Cross-platform app"}'
```

#### الحصول على منتج

```
GET /admin/api/products/:productID
```

يُعيد المنتج مع جميع متغيراته.

#### تحديث منتج

```
PUT /admin/api/products/:productID
Content-Type: application/json
```

#### حذف منتج

```
DELETE /admin/api/products/:productID
```

::: danger حذف متتالٍ
يؤدي حذف منتج إلى حذف نهائي لجميع متغيراته وإصداراته والملفات المرفوعة.
:::

### المتغيرات

#### إنشاء متغير

```
POST /admin/api/products/:productID/variants
Content-Type: application/json
```

| الحقل | مطلوب | الوصف |
|-------|-------|-------|
| `platform` | نعم | `ios`، `android`، `macos`، `windows`، `linux` |
| `display_name` | نعم | الاسم القابل للقراءة |
| `identifier` | نعم | معرف الحزمة أو اسم الحزمة |
| `arch` | لا | معمارية CPU |
| `installer_type` | لا | نوع الملف (`ipa`، `apk`، `dmg`، إلخ.) |
| `min_os` | لا | الحد الأدنى لإصدار نظام التشغيل |
| `sort_order` | لا | ترتيب العرض (الأصغر = الأول) |

#### تحديث متغير

```
PUT /admin/api/variants/:variantID
Content-Type: application/json
```

#### حذف متغير

```
DELETE /admin/api/variants/:variantID
```

::: danger حذف متتالٍ
يؤدي حذف متغير إلى حذف نهائي لجميع إصداراته والملفات المرفوعة.
:::

#### إحصائيات المتغير

```
GET /admin/api/variants/:variantID/stats
```

يُعيد عداد التنزيل وإحصائيات أخرى للمتغير.

### الإصدارات

#### حذف إصدار

```
DELETE /admin/api/releases/:releaseID
```

يحذف الإصدار وملفه الثنائي المرفوع.

### النشر

التحكم في ظهور منتج/تطبيق في صفحة التنزيل العامة.

#### النشر

```
PUT /admin/api/apps/:appID/publish
```

#### إلغاء النشر

```
PUT /admin/api/apps/:appID/unpublish
```

### الأحداث

#### استعلام الأحداث

```
GET /admin/api/events
```

يُعيد أحداث الزيارة والنقر والتنزيل. يدعم معاملات استعلام للتصفية.

| المعامل | الوصف |
|---------|-------|
| `type` | نوع الحدث (`visit`، `click`، `download`) |
| `variant_id` | التصفية حسب المتغير |
| `release_id` | التصفية حسب الإصدار |

### أجهزة iOS

#### قائمة الأجهزة

```
GET /admin/api/ios_devices
```

يُعيد جميع أجهزة iOS التي أكملت ربط UDID.

#### تسجيل جهاز مع Apple

```
POST /admin/api/devices/:deviceID/register-apple
```

يُسجّل جهازاً واحداً في حساب Apple Developer الخاص بك.

#### تسجيل دفعي للأجهزة

```
POST /admin/api/devices/register-apple
```

يُسجّل جميع الأجهزة غير المسجّلة مع Apple في عملية دفعية واحدة.

### Apple Developer API

#### التحقق من الحالة

```
GET /admin/api/apple/status
```

يُعيد ما إذا كانت بيانات اعتماد Apple Developer API مُعيَّنة وصالحة.

#### قائمة أجهزة Apple

```
GET /admin/api/apple/devices
```

يُعيد الأجهزة المسجّلة في حساب Apple Developer الخاص بك.

### الإعدادات

#### الحصول على الإعدادات

```
GET /admin/api/settings
```

يُعيد إعدادات النظام الحالية (النطاقات والمؤسسة ونوع التخزين).

#### تحديث الإعدادات

```
PUT /admin/api/settings
Content-Type: application/json
```

الحقول القابلة للتحديث تشمل:
- `primary_domain` -- URL العام للمنشورات والردود
- `secondary_domains` -- CDN أو نطاقات بديلة
- `organization` -- اسم المؤسسة في ملفات تعريف iOS
- `storage_type` -- `local` أو `s3`
- إعداد S3 (نقطة النهاية والحاوية والمفاتيح والـ URL العام)
- بيانات اعتماد Apple Developer API

#### الحصول على إعداد الرفع

```
GET /admin/api/upload-config
```

يُعيد إعداد الرفع الحالي بما فيه نوع التخزين والحدود.

### التصديرات

تصدير البيانات كملفات CSV للتحليل الخارجي:

| نقطة النهاية | البيانات |
|-------------|---------|
| `GET /admin/exports/releases.csv` | جميع الإصدارات مع البيانات الوصفية |
| `GET /admin/exports/events.csv` | جميع الأحداث |
| `GET /admin/exports/ios_devices.csv` | جميع أجهزة iOS |

```bash
# مثال: تصدير جميع الإصدارات
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### الخطوات التالية

- [واجهة برمجة تطبيقات الرفع](#upload) -- مرجع نقطة نهاية الرفع
- [الإعداد](/ar/dist/deployment/#configuration) -- خيارات إعداد الخادم
- [النشر الإنتاجي](/ar/dist/deployment/#production) -- تأمين admin API
