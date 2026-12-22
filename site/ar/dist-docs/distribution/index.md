---
title: نظرة عامة على التوزيع
description: كيف يوزع Dist التطبيقات على المستخدمين النهائيين عبر iOS وAndroid وmacOS وWindows وLinux.
---
# نظرة عامة على التوزيع

يوفر Dist تجربة توزيع موحدة لجميع المنصات. كل منتج يحصل على صفحة تنزيل عامة تكشف تلقائياً منصة الزائر وتعرض زر التنزيل المناسب.

## كيف يعمل التوزيع

```mermaid
sequenceDiagram
    participant User as End User
    participant Page as Product Page
    participant Dist as Dist Server
    participant Storage as File Storage

    User->>Page: Visit /products/:slug
    Page->>Page: Detect platform (iOS/Android/Desktop)
    Page->>User: Show platform-specific download button

    alt iOS
        User->>Dist: Tap Install
        Dist->>User: itms-services:// redirect
        User->>Dist: GET /ios/:id/manifest.plist
        Dist->>User: Return manifest XML
        User->>Storage: Download IPA
    else Android
        User->>Dist: Tap Download
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: Download APK
    else Desktop
        User->>Dist: Click Download
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: Download binary
    end
```

## صفحة تنزيل المنتج

كل منتج منشور له صفحة عامة على `/products/:slug`. تتضمن الصفحة:

- **أيقونة التطبيق واسمه** من إعداد المنتج
- **كشف المنصة** -- تستخدم الصفحة User-Agent للمتصفح لعرض زر التنزيل الصحيح أولاً
- **رمز QR** -- يُولَّد تلقائياً لسهولة المسح من الهاتف
- **تاريخ الإصدارات** -- جميع إصدارات المتغير المحدد، الأحدث أولاً
- **سجلات التغييرات** -- ملاحظات كل إصدار تُعرض بشكل مدمج
- **متغيرات متعددة** -- إذا كان المنتج يحتوي على متغيرات لمنصات متعددة، يمكن للمستخدمين التبديل بينها

## التوزيع الخاص بكل منصة

| المنصة | الطريقة | التفاصيل |
|--------|---------|---------|
| iOS | OTA عبر `itms-services://` | ملف manifest plist + تنزيل IPA مباشر. يتطلب HTTPS. |
| Android | تنزيل APK مباشر | المتصفح يُنزّل ملف APK. يُفعّل المستخدم "التثبيت من مصادر مجهولة". |
| macOS | تنزيل مباشر | ملفات DMG أو PKG أو ZIP تُنزَّل عبر المتصفح. |
| Windows | تنزيل مباشر | ملفات EXE أو MSI أو ZIP تُنزَّل عبر المتصفح. |
| Linux | تنزيل مباشر | ملفات DEB أو RPM أو AppImage أو tar.gz تُنزَّل عبر المتصفح. |

## روابط التنزيل المباشر

لكل إصدار رابط تنزيل مباشر:

```
https://your-domain.com/d/:releaseID
```

هذا الرابط:
- يُعيد الملف الثنائي مع رؤوس `Content-Type` و`Content-Disposition` الصحيحة
- يدعم طلبات HTTP Range للتنزيلات القابلة للاستئناف
- يزيد عداد التنزيل
- يعمل مع أي عميل HTTP (curl وwget والمتصفحات)

## تتبع الأحداث

يتتبع Dist ثلاثة أنواع من الأحداث:

| الحدث | المُشغِّل | البيانات المُتبعَة |
|-------|---------|------------------|
| `visit` | يفتح المستخدم صفحة المنتج | IP، User-Agent، المتغير |
| `click` | يضغط المستخدم على زر التنزيل | IP، User-Agent، معرف الإصدار |
| `download` | يُنزَّل الملف فعلياً | IP، User-Agent، معرف الإصدار |

يمكن عرض الأحداث في لوحة الإدارة أو تصديرها بصيغة CSV:

```bash
curl -o events.csv http://localhost:8000/admin/exports/events.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## متطلب HTTPS

::: warning iOS يتطلب HTTPS
يتطلب تثبيت iOS OTA عبر `itms-services://` أن يستخدم الخادم HTTPS مع شهادة TLS صالحة. للاختبار المحلي، يمكنك استخدام أدوات مثل `ngrok` أو `mkcert`. للإنتاج، استخدم وكيلاً عكسياً مع Let's Encrypt. راجع [النشر الإنتاجي](/ar/dist/deployment/#production).
:::

## أدلة المنصات

- [توزيع iOS](#ios) -- التثبيت OTA وإنشاء manifest وربط UDID
- [توزيع Android](#android) -- توزيع APK والتثبيت
- [توزيع سطح المكتب](#desktop) -- macOS وWindows وLinux

---

## توزيع iOS {#ios}

يوفر Dist دعماً كاملاً لتوزيع iOS OTA (Over-The-Air)، بما في ذلك إنشاء manifest بـ `itms-services://` وربط أجهزة UDID للتوزيع ad-hoc والتكامل الاختياري مع Apple Developer API لتسجيل الأجهزة تلقائياً.

### كيف يعمل iOS OTA

```mermaid
sequenceDiagram
    participant User as iOS User
    participant Safari as Safari Browser
    participant Dist as Dist Server
    participant Apple as Apple Install Service

    User->>Safari: Open product page
    Safari->>Dist: GET /products/:slug
    Dist->>Safari: Show install button
    User->>Safari: Tap "Install"
    Safari->>Apple: itms-services://?action=download-manifest&url=...
    Apple->>Dist: GET /ios/:releaseID/manifest.plist
    Dist->>Apple: Return manifest XML
    Apple->>Dist: GET /d/:releaseID (download IPA)
    Dist->>Apple: Return IPA binary
    Apple->>User: Install app on device
```

يستخدم iOS بروتوكول `itms-services://` لتثبيت التطبيقات مباشرةً من صفحة ويب. عندما يضغط المستخدم على زر التثبيت، يُسلّم Safari العملية إلى مثبّت النظام الذي:

1. يجلب ملف manifest plist من Dist
2. يُنزّل ملف IPA
3. يُثبّت التطبيق على الجهاز

::: warning HTTPS مطلوب
يتطلب تثبيت iOS OTA HTTPS مع شهادة TLS صالحة. الشهادات الموقّعة ذاتياً لا تعمل. للاختبار المحلي، استخدم `ngrok` لإنشاء نفق HTTPS مؤقت.
:::

### إنشاء Manifest

يُنشئ Dist تلقائياً ملف `manifest.plist` لكل إصدار iOS. يُقدَّم manifest على:

```
GET /ios/:releaseID/manifest.plist
```

يحتوي manifest على:
- معرف الحزمة (من حقل identifier في المتغير)
- إصدار الحزمة (من إصدار الإصدار)
- رابط التنزيل (يشير إلى `/d/:releaseID`)
- عنوان التطبيق

رابط تثبيت `itms-services://` هو:

```
itms-services://?action=download-manifest&url=https://your-domain.com/ios/rel_xxx/manifest.plist
```

يُدرَج هذا الرابط تلقائياً في استجابة API الرفع ويُعرض في صفحة المنتج.

### ربط UDID

للتوزيع ad-hoc، يجب تسجيل أجهزة iOS في ملف التعريف (provisioning profile) للتطبيق. يوفر Dist سير عمل ربط UDID يجمع معرفات الأجهزة من المستخدمين.

#### كيف يعمل ربط UDID

```mermaid
sequenceDiagram
    participant User as iOS User
    participant Safari as Safari
    participant Dist as Dist Server
    participant Settings as iOS Settings

    User->>Safari: Visit product page
    Safari->>Dist: GET /udid/profile.mobileconfig?variant=var_xxx
    Dist->>Safari: Return mobile config profile
    Safari->>Settings: Redirect to Settings
    Settings->>User: "Install Profile" prompt
    User->>Settings: Tap "Install"
    Settings->>Dist: POST /udid/callback (with UDID payload)
    Dist->>Dist: Store UDID + device info
    Dist->>Settings: Redirect to status page
    User->>Safari: GET /udid/status?variant=var_xxx
    Safari->>Dist: Check binding status
    Dist->>User: "Device registered" confirmation
```

#### نقاط نهاية UDID

| نقطة النهاية | الطريقة | الوصف |
|-------------|---------|-------|
| `/udid/profile.mobileconfig?variant=:variantID` | GET | تنزيل ملف تكوين الجهاز |
| `/udid/callback` | POST | رد من iOS بعد تثبيت الملف (يحتوي على UDID) |
| `/udid/status?variant=:variantID` | GET | التحقق من حالة ربط الجهاز الحالي |

#### الأمان

يستخدم سير ربط UDID nonces لمرة واحدة للحماية من هجمات إعادة التشغيل:
- كل تنزيل لملف التعريف يُنشئ nonce فريداً
- يُضمَّن الـ nonce في رابط الرد
- بعد الاستخدام، لا يمكن إعادة استخدام الـ nonce
- تنتهي صلاحية الـ nonces بعد مهلة قابلة للتكوين

### تكامل Apple Developer API

يمكن لـ Dist تسجيل الأجهزة تلقائياً في حساب Apple Developer الخاص بك، مما يلغي الخطوة اليدوية لإضافة UDIDs في بوابة Apple Developer.

#### الإعداد

1. اذهب إلى **لوحة الإدارة > الإعدادات > Apple Developer API**.
2. أدخل بيانات اعتماد App Store Connect API:

| الحقل | الوصف |
|-------|-------|
| Key ID | معرف مفتاح API (مثلاً "ABC123DEF4") |
| Issuer ID | معرف المُصدِر (بتنسيق UUID) |
| Private Key | محتوى المفتاح الخاص بتنسيق PEM |
| Team ID | معرف فريق Apple Developer |

::: tip إنشاء مفاتيح API
في [بوابة Apple Developer](https://developer.apple.com/account/resources/authkeys/list)، أنشئ مفتاح API بإذن "Devices". حمّل ملف `.p8` للمفتاح الخاص -- يمكن تنزيله مرة واحدة فقط.
:::

#### تسجيل الأجهزة

بعد الإعداد، يمكنك تسجيل الأجهزة مع Apple من لوحة الإدارة:

**جهاز واحد:**

```bash
curl -X POST http://localhost:8000/admin/api/devices/DEVICE_ID/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

**تسجيل دفعي:**

```bash
curl -X POST http://localhost:8000/admin/api/devices/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### التحقق من حالة Apple API

```bash
curl http://localhost:8000/admin/api/apple/status \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### قائمة الأجهزة المسجّلة في Apple

```bash
curl http://localhost:8000/admin/api/apple/devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### سير عمل توزيع Ad-Hoc

سير العمل الكامل لتوزيع iOS ad-hoc:

1. **المستخدم يربط جهازه** -- يزور صفحة المنتج، يُثبّت ملف تكوين الجهاز، يُسجَّل UDID.
2. **المسؤول يُسجّل الجهاز** -- في لوحة الإدارة، يُسجّل الجهاز مع Apple (أو يستخدم التسجيل الدفعي).
3. **المطوّر يُعيد توقيع IPA** -- يُحدّث ملف التعريف ليشمل الجهاز الجديد، يُعيد توقيع IPA.
4. **رفع البناء الجديد** -- يرفع IPA الموقّع حديثاً إلى Dist.
5. **المستخدم يُثبّت** -- يمكن للمستخدم الآن تثبيت التطبيق عبر صفحة المنتج.

::: info التوزيع المؤسسي
إذا كنت تمتلك حساب Apple Enterprise Developer، يمكنك تخطي ربط UDID بالكامل. تسمح ملفات تعريف Enterprise بالتثبيت على أي جهاز. اضبط المتغير وفقاً لذلك وارفع IPAs الموقّعة بشهادة Enterprise.
:::

### إدارة أجهزة iOS

عرض جميع الأجهزة المرتبطة في لوحة الإدارة أو عبر API:

```bash
curl http://localhost:8000/admin/api/ios_devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

تصدير الأجهزة بصيغة CSV:

```bash
curl -o devices.csv http://localhost:8000/admin/exports/ios_devices.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### الخطوات التالية

- [توزيع Android](#android) -- توزيع APK لـ Android
- [واجهة برمجة تطبيقات الرفع](/ar/dist/api/#upload) -- أتمتة رفع iOS من CI/CD
- [النشر الإنتاجي](/ar/dist/deployment/#production) -- إعداد HTTPS لـ iOS OTA

---

## توزيع Android {#android}

توزيع Android في Dist بسيط: ارفع ملف APK، ويُنزّله المستخدمون مباشرةً من صفحة المنتج. يكتشف Dist أجهزة Android تلقائياً ويعرض زر التنزيل المناسب.

### كيف يعمل

```mermaid
sequenceDiagram
    participant User as Android User
    participant Browser as Mobile Browser
    participant Dist as Dist Server
    participant Storage as File Storage

    User->>Browser: Open product page
    Browser->>Dist: GET /products/:slug
    Dist->>Browser: Detect Android, show APK download
    User->>Browser: Tap "Download"
    Browser->>Dist: GET /d/:releaseID
    Dist->>Storage: Serve APK file
    Storage->>Browser: Download APK
    Browser->>User: "Open" / Install prompt
```

على عكس iOS، لا يتطلب Android بروتوكولاً خاصاً للتثبيت. يُنزَّل ملف APK مباشرةً عبر HTTP(S)، ويُثبّته المستخدم باستخدام مثبّت حزم النظام.

### إعداد متغير Android

أنشئ متغير Android لمنتجك:

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "android",
    "display_name": "Android",
    "identifier": "com.example.myapp",
    "arch": "universal",
    "installer_type": "apk"
  }'
```

::: tip متغيرات المعمارية
إذا كنت تبني ملفات APK منفصلة لكل معمارية، أنشئ عدة متغيرات:
- `Android ARM64` (arch: `arm64-v8a`)
- `Android ARM` (arch: `armeabi-v7a`)
- `Android x86_64` (arch: `x86_64`)

إذا كنت ترسل APK عالمي أو AAB، يكفي متغير واحد بمعمارية `universal`.
:::

### رفع ملفات APK

#### الرفع العادي

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk" \
  -F "version=2.1.0" \
  -F "build=210" \
  -F "changelog=Added dark mode support"
```

#### الرفع الذكي

يستخرج الرفع الذكي البيانات الوصفية تلقائياً من ملفات APK:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk"
```

البيانات المستخرجة تشمل:
- اسم الحزمة (`com.example.myapp`)
- اسم الإصدار (`2.1.0`)
- رمز الإصدار (`210`)
- أيقونة التطبيق
- الحد الأدنى لإصدار SDK

### تثبيت المستخدم

عندما يزور المستخدم صفحة المنتج من جهاز Android:

1. تكتشف الصفحة منصة Android تلقائياً.
2. يضغط المستخدم على زر **تنزيل**.
3. يُنزّل المتصفح ملف APK.
4. يطلب Android من المستخدم تثبيت ملف APK.

::: warning المصادر غير المعروفة
يجب على المستخدمين تفعيل "التثبيت من مصادر مجهولة" (أو "تثبيت التطبيقات غير المعروفة" في إصدارات Android الأحدث) في إعدادات أجهزتهم قبل تثبيت ملفات APK من Dist. هذا متطلب Android قياسي للتطبيقات المُثبَّتة جانبياً.
:::

### رابط التنزيل المباشر

كل إصدار له رابط تنزيل مباشر يعمل مع أي عميل HTTP:

```bash
# التنزيل عبر curl
curl -LO http://localhost:8000/d/rel_xxx

# التنزيل عبر wget
wget http://localhost:8000/d/rel_xxx
```

يدعم هذا الرابط طلبات HTTP Range للتنزيلات القابلة للاستئناف عبر اتصالات بطيئة.

### الخطوات التالية

- [توزيع سطح المكتب](#desktop) -- macOS وWindows وLinux
- [إدارة الإصدارات](/ar/dist/products/#releases) -- إصداراتك وإدارة APK
- [واجهة برمجة تطبيقات الرفع](/ar/dist/api/#upload) -- أتمتة رفع APK من CI/CD

---

## توزيع سطح المكتب {#desktop}

يوزع Dist تطبيقات سطح المكتب (macOS وWindows وLinux) عبر تنزيل الملفات مباشرةً. يزور مستخدمو سطح المكتب صفحة المنتج، يضغطون على زر التنزيل، ويحصلون على ملف المثبّت لمنصتهم.

### الصيغ المدعومة

| المنصة | الصيغ الشائعة | ملاحظات |
|--------|--------------|---------|
| macOS | `.dmg`، `.pkg`، `.zip` | DMG لصور الأقراص، PKG للمثبّتات، ZIP لحزم التطبيقات |
| Windows | `.exe`، `.msi`، `.zip` | EXE للمثبّتات، MSI لـ Windows Installer، ZIP للإصدار المحمول |
| Linux | `.deb`، `.rpm`، `.appimage`، `.tar.gz` | DEB لـ Debian/Ubuntu، RPM لـ Fedora/RHEL، AppImage للعالمي |

### إعداد متغيرات سطح المكتب

أنشئ متغيرات لكل مجموعة منصة ومعمارية تدعمها:

#### macOS

```bash
# Apple Silicon
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "macos",
    "display_name": "macOS (Apple Silicon)",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "dmg",
    "min_os": "12.0"
  }'

# Intel
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "macos",
    "display_name": "macOS (Intel)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "dmg",
    "min_os": "12.0"
  }'
```

::: tip الثنائي العالمي
إذا كنت تبني ثنائياً عالمياً لـ macOS، أنشئ متغيراً واحداً بـ `arch: "universal"` بدلاً من متغيرات منفصلة لـ arm64 وx86_64.
:::

#### Windows

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "windows",
    "display_name": "Windows",
    "identifier": "com.example.myapp",
    "arch": "x64",
    "installer_type": "exe",
    "min_os": "10"
  }'
```

#### Linux

```bash
# DEB لـ Debian/Ubuntu
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "linux",
    "display_name": "Linux (DEB)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "deb"
  }'

# AppImage (عالمي)
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "linux",
    "display_name": "Linux (AppImage)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "appimage"
  }'
```

### كشف المنصة

تكتشف صفحة المنتج في Dist نظام تشغيل الزائر عبر User-Agent وتُبرز زر التنزيل المطابق. يرى مستخدمو سطح المكتب متغير منصتهم في الأعلى، مع توفر المنصات الأخرى أدناه.

### رفع بنيات سطح المكتب

يعمل الرفع بنفس الطريقة كما للمنصات المحمولة:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_macos_arm64" \
  -F "app_file=@MyApp-arm64.dmg" \
  -F "version=2.0.0" \
  -F "build=200" \
  -F "changelog=Native Apple Silicon support"
```

::: info لا كشف تلقائي لسطح المكتب
على خلاف ملفات IPA لـ iOS وAPK لـ Android، لا تحتوي ثنائيات سطح المكتب (DMG وEXE وDEB إلخ.) على بيانات وصفية موحّدة يمكن لـ Dist استخراجها تلقائياً. أدخل دائماً `version` و`build` صراحةً عند رفع بنيات سطح المكتب.
:::

### مثال تكامل CI/CD

سير عمل GitHub Actions يرفع بنيات لجميع منصات سطح المكتب:

```yaml
jobs:
  upload:
    strategy:
      matrix:
        include:
          - platform: macos
            variant_id: var_macos_arm64
            file: dist/MyApp-arm64.dmg
          - platform: windows
            variant_id: var_windows_x64
            file: dist/MyApp-Setup.exe
          - platform: linux
            variant_id: var_linux_x64
            file: dist/MyApp.AppImage
    steps:
      - name: Upload to Dist
        run: |
          curl -X POST ${{ secrets.DIST_URL }}/upload \
            -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
            -F "variant_id=${{ matrix.variant_id }}" \
            -F "app_file=@${{ matrix.file }}" \
            -F "version=${{ github.ref_name }}" \
            -F "build=${{ github.run_number }}"
```

### الخطوات التالية

- [توزيع iOS](#ios) -- التثبيت OTA وربط UDID لـ iOS
- [توزيع Android](#android) -- توزيع APK لـ Android
- [واجهة برمجة تطبيقات الرفع](/ar/dist/api/#upload) -- مرجع كامل لنقطة نهاية الرفع
