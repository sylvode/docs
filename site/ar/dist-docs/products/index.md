---
title: إدارة المنتجات
description: إنشاء منتجات Dist وتحديثها ونشرها. المنتجات هي الكيانات العلوية التي تحتوي على المتغيرات والإصدارات.
---
# إدارة المنتجات

المنتج هو الكيان العلوي في Dist. يمثل تطبيقاً ويحتوي على متغيرات المنصة (مثل iOS وAndroid وmacOS) وإصداراتها.

## التسلسل الهرمي

```mermaid
graph TD
    P["المنتج<br/>MyApp"] --> V1["المتغير: iOS<br/>com.example.myapp"]
    P --> V2["المتغير: Android<br/>com.example.myapp"]
    P --> V3["المتغير: macOS<br/>com.example.myapp"]
    V1 --> R1["الإصدار 1.2.0"]
    V1 --> R2["الإصدار 1.1.0"]
    V2 --> R3["الإصدار 1.2.0"]
```

## إنشاء منتج

### عبر لوحة الإدارة

1. افتح لوحة الإدارة على `http://localhost:8000`
2. اذهب إلى **المنتجات > منتج جديد**
3. أدخل حقول المنتج:

| الحقل | مطلوب | الوصف |
|-------|-------|-------|
| `name` | نعم | اسم العرض للمنتج |
| `slug` | نعم | معرف URL (فريد، أحرف صغيرة وشرطات) |
| `description` | لا | وصف المنتج |
| `icon` | لا | أيقونة التطبيق (تُستخرج تلقائياً من IPA/APK) |

### عبر API

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp",
    "slug": "myapp",
    "description": "تطبيق متعدد المنصات"
  }'
```

**استجابة:**

```json
{
  "ok": true,
  "data": {
    "id": "prd_abc123",
    "name": "MyApp",
    "slug": "myapp",
    "description": "تطبيق متعدد المنصات",
    "published": false
  }
}
```

## قائمة المنتجات

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## تحديث منتج

```bash
curl -X PUT http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "MyApp 2.0", "description": "الإصدار المحدث"}'
```

## حذف منتج

```bash
curl -X DELETE http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

::: danger حذف متتالٍ
يؤدي حذف منتج إلى حذف نهائي لجميع متغيراته وإصداراته والملفات المرفوعة. هذه العملية لا يمكن التراجع عنها.
:::

## نشر منتج وإلغاء نشره

تتحكم حالة النشر في ظهور المنتج في صفحة التنزيل العامة.

### النشر

```bash
curl -X PUT http://localhost:8000/admin/api/apps/app_xxx/publish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### إلغاء النشر

```bash
curl -X PUT http://localhost:8000/admin/api/apps/app_xxx/unpublish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## صفحة التنزيل العامة

كل منتج منشور له صفحة عامة على `/products/:slug` تتضمن:

- **الأيقونة والاسم** من إعداد المنتج
- **كشف المنصة** -- تستخدم الصفحة User-Agent للمتصفح لعرض زر التنزيل المناسب أولاً
- **رمز QR** -- يُولَّد تلقائياً لسهولة المسح من الهاتف
- **تاريخ الإصدارات** -- جميع إصدارات المتغير المحدد، الأحدث أولاً
- **سجلات التغييرات** -- ملاحظات كل إصدار تُعرض بشكل مدمج
- **متغيرات متعددة** -- إذا كان المنتج يحتوي على متغيرات لمنصات متعددة، يمكن للمستخدمين التبديل بينها

## تنسيق المعرف

معرفات المنتجات تستخدم البادئة `prd_` متبوعة بسلسلة عشوائية (مثلاً `prd_abc123`).

## الخطوات التالية

- [المتغيرات](#variants) -- إضافة متغيرات المنصة إلى منتجك
- [الإصدارات](#releases) -- رفع إصدارات التطبيق وإدارتها
- [نظرة عامة على التوزيع](/ar/dist/distribution/) -- كيف يصل المستخدمون إلى منتجك

---

## المتغيرات {#variants}

المتغير يمثل إصداراً محدداً للمنصة من منتجك. كل منتج يمكن أن يحتوي على عدة متغيرات -- على سبيل المثال iOS وAndroid وmacOS.

### المنصات المدعومة

| المنصة | المعرف | أنواع المثبّت | المعماريات الشائعة |
|--------|--------|---------------|-------------------|
| iOS | `ios` | `ipa` | `arm64`, `universal` |
| Android | `android` | `apk`, `aab` | `arm64-v8a`, `armeabi-v7a`, `x86_64`, `universal` |
| macOS | `macos` | `dmg`, `pkg`, `zip` | `arm64`, `x86_64`, `universal` |
| Windows | `windows` | `exe`, `msi`, `zip` | `x64`, `x86`, `arm64` |
| Linux | `linux` | `deb`, `rpm`, `appimage`, `tar.gz` | `x86_64`, `arm64` |

### إنشاء متغير

#### عبر لوحة الإدارة

اذهب إلى **المنتجات > [منتجك] > متغيرات > متغير جديد**.

#### عبر API

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "ios",
    "display_name": "iOS",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "ipa"
  }'
```

#### حقول المتغير

| الحقل | مطلوب | الوصف |
|-------|-------|-------|
| `platform` | نعم | `ios`, `android`, `macos`, `windows`, `linux` |
| `display_name` | نعم | اسم قابل للقراءة (يُعرض في لوحة الإدارة والصفحة العامة) |
| `identifier` | نعم | معرف الحزمة أو اسم الحزمة (مثلاً `com.example.myapp`) |
| `arch` | لا | معمارية CPU (مثلاً `arm64`, `x86_64`, `universal`) |
| `installer_type` | لا | نوع الملف (مثلاً `ipa`, `apk`, `dmg`) |
| `min_os` | لا | الحد الأدنى لإصدار نظام التشغيل (مثلاً `"15.0"` لـ iOS) |
| `sort_order` | لا | ترتيب العرض (الأصغر = الأول) |

### الإعداد النموذجي للمنتج

```
MyApp (prd_abc123)
├── iOS (var_ios)              platform=ios, arch=arm64, installer=ipa
├── Android (var_android)      platform=android, arch=universal, installer=apk
├── macOS Apple Silicon        platform=macos, arch=arm64, installer=dmg
├── macOS Intel                platform=macos, arch=x86_64, installer=dmg
└── Windows (var_win)          platform=windows, arch=x64, installer=exe
```

::: tip معمارية واحدة مقابل متعددة
إذا بنيت ثنائي عالمي (مثل iOS FAT binary أو Android universal APK)، استخدم `arch: "universal"` بدلاً من إنشاء متغيرات منفصلة.

إذا كنت ترسل ثنائيات لكل معمارية منفصلة (مثل macOS ARM64 وx86_64)، أنشئ متغيراً لكل منها.
:::

### تحديث متغير

```bash
curl -X PUT http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"display_name": "iOS (iPhone / iPad)", "min_os": "16.0"}'
```

### حذف متغير

```bash
curl -X DELETE http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

::: danger حذف متتالٍ
يؤدي حذف متغير إلى حذف نهائي لجميع إصداراته والملفات المرفوعة.
:::

### إحصائيات المتغير

```bash
curl http://localhost:8000/admin/api/variants/var_def456/stats \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

يُعيد عداد التنزيل وإحصائيات أخرى للمتغير.

### تنسيق المعرف

معرفات المتغيرات تستخدم البادئة `var_` (مثلاً `var_def456`).

### الخطوات التالية

- [الإصدارات](#releases) -- رفع البنيات لمتغيراتك
- [توزيع iOS](/ar/dist/distribution/#ios) -- التثبيت عبر الهواء وربط UDID
- [توزيع Android](/ar/dist/distribution/#android) -- توزيع ملفات APK
- [توزيع سطح المكتب](/ar/dist/distribution/#desktop) -- macOS وWindows وLinux

---

## الإصدارات {#releases}

الإصدار يمثل بناءً محدداً مرفوعاً لمتغير. في كل مرة ترفع فيها IPA أو APK أو مثبّت سطح مكتب، يُنشئ Dist سجل إصدار.

### حقول الإصدار

| الحقل | الوصف |
|-------|-------|
| `id` | معرف الإصدار (`rel_` + سلسلة عشوائية) |
| `variant_id` | المتغير الذي ينتمي إليه هذا الإصدار |
| `version` | سلسلة الإصدار (مثلاً "1.2.0") |
| `build` | رقم البناء (عدد صحيح) |
| `changelog` | ملاحظات الإصدار |
| `min_os` | الحد الأدنى لإصدار نظام التشغيل |
| `channel` | قناة التوزيع (مثلاً "internal", "beta") |
| `size_bytes` | حجم الملف بالبايتات |
| `sha256` | مجموع SHA-256 للملف |
| `download_count` | إجمالي عدد التنزيلات |
| `file_name` | اسم الملف الأصلي |
| `file_ext` | امتداد الملف |
| `created_at` | طابع زمني للرفع |

### رفع إصدار

#### الرفع العادي

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0" \
  -F "build=120" \
  -F "channel=beta" \
  -F "min_os=15.0" \
  -F "changelog=إصلاح الأخطاء وتحسينات الأداء"
```

#### الرفع الذكي

يستخرج الرفع الذكي البيانات الوصفية تلقائياً من ملفات IPA وAPK:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

البيانات المستخرجة تشمل:
- **IPA**: معرف الحزمة، الإصدار (`CFBundleShortVersionString`)، رقم البناء (`CFBundleVersion`)، الأيقونة، الحد الأدنى لإصدار iOS
- **APK**: اسم الحزمة، اسم الإصدار، رمز الإصدار، الأيقونة، الحد الأدنى لإصدار SDK

::: tip أولوية الحقول المصرّح بها
الحقول المصرّح بها صراحةً تتجاوز القيم المستخرجة تلقائياً. هذا يسمح لك بتجاوز البيانات الوصفية للحزمة عند الحاجة.
:::

#### حقول الرفع

| الحقل | مطلوب | النوع | الوصف |
|-------|-------|-------|-------|
| `variant_id` | نعم | string | معرف المتغير الهدف |
| `app_file` | نعم | ملف | الملف الثنائي (IPA، APK، DMG، EXE، إلخ.) |
| `version` | لا | string | سلسلة الإصدار |
| `build` | لا | integer | رقم البناء |
| `channel` | لا | string | قناة التوزيع |
| `min_os` | لا | string | الحد الأدنى لإصدار نظام التشغيل |
| `changelog` | لا | string | نص ملاحظات الإصدار |

### بنية مسار تخزين الملفات

```
uploads/
  {product_id}/
    {variant_id}/
      {release_id}/
        filename.ipa
```

### روابط التنزيل

| URL | الوصف |
|-----|-------|
| `/d/:releaseID` | رابط التنزيل المباشر للملف |
| `/ios/:releaseID/manifest.plist` | ملف manifest XML لـ iOS OTA |
| `/products/:slug` | صفحة تنزيل المنتج العامة |

### حذف إصدار

```bash
curl -X DELETE http://localhost:8000/admin/api/releases/rel_b1cqa \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

يحذف الإصدار وملفه الثنائي المرفوع.

### تصدير CSV

```bash
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### مثال تكامل CI/CD

خطوة GitHub Actions لرفع iOS بعد البناء الناجح:

```yaml
- name: Upload to Dist
  run: |
    RESPONSE=$(curl -s -X POST ${{ secrets.DIST_URL }}/upload \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "variant_id=${{ secrets.DIST_IOS_VARIANT }}" \
      -F "app_file=@build/MyApp.ipa" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}")
    echo "Download URL: $(echo $RESPONSE | jq -r '.data.urls.page')"
```

### الخطوات التالية

- [نظرة عامة على التوزيع](/ar/dist/distribution/) -- كيف تصل الإصدارات إلى المستخدمين
- [واجهة برمجة تطبيقات الرفع](/ar/dist/api/#upload) -- مرجع كامل لنقطة نهاية الرفع
- [توزيع iOS](/ar/dist/distribution/#ios) -- التثبيت عبر الهواء
