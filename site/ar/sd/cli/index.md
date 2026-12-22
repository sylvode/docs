---
title: مرجع أوامر CLI
description: "مرجع كامل لجميع الأوامر الفرعية الـ 27 لـ sd CLI، مُنظَّمة حسب الفئة، مع الخيارات العامة وأمثلة الاستخدام السريع."
---
# مرجع أوامر CLI

توفر واجهة سطر الأوامر `sd` سبعة وعشرين أمراً فرعياً مُنظَّمة في عشر فئات. تعمل هذه الصفحة كفهرس مرجعي سريع. يرتبط كل أمر بصفحة توثيق تفصيلية حيثما كانت متاحة.

## الخيارات العامة

يمكن تمرير هذه الأعلام إلى أي أمر فرعي:

| العلم | الافتراضي | الوصف |
|------|---------|-------------|
| `--log-level <LEVEL>` | `warn` | تفصيل التسجيل: `trace`، `debug`، `info`، `warn`، `error` |
| `--data-dir <PATH>` | `~/.sd` | دليل البيانات الأساسي للتوقيعات والعزل والإعدادات والإضافات |
| `--help` | -- | عرض مساعدة لأي أمر أو أمر فرعي |
| `--version` | -- | عرض إصدار المحرك |

```bash
# تمكين تسجيل التصحيح
sd --log-level debug scan /tmp

# استخدام دليل بيانات مخصص
sd --data-dir /opt/sd scan /home
```

## الفحص

أوامر للفحص الفوري للملفات والنظام.

| الأمر | الوصف |
|---------|-------------|
| `sd scan <PATH>` | فحص ملف أو دليل بحثاً عن التهديدات |
| `sd scan-memory` | فحص ذاكرة العملية الجارية (لينكس فقط، يتطلب root) |
| `sd scan-usb [DEVICE]` | فحص أجهزة USB/القابلة للإزالة |
| `sd check-rootkit` | التحقق من مؤشرات rootkit (لينكس فقط) |

```bash
# فحص دليل بشكل متكرر مع عزل تلقائي
sd scan /home --auto-quarantine

# فحص مع مخرجات JSON للأتمتة
sd scan /tmp --json

# فحص بـ 4 خيوط وتقرير HTML
sd scan /var --threads 4 --report /tmp/report.html

# استثناء الأنماط
sd scan /home --exclude "*.log" --exclude "/home/user/.cache"

# فحص ومعالجة تلقائية (إيقاف العملية والعزل وتنظيف الاستمرارية)
sd scan /tmp --remediate

# فحص ذاكرة العملية
sudo sd scan-memory
sudo sd scan-memory --pid 1234

# فحص أجهزة USB
sd scan-usb
sd scan-usb /dev/sdb1 --auto-quarantine

# التحقق من وجود rootkit
sudo sd check-rootkit
sudo sd check-rootkit --json
```

## المراقبة في الوقت الفعلي

أوامر للمراقبة المستمرة لنظام الملفات وتشغيل وحيد الخدمة في الخلفية.

| الأمر | الوصف |
|---------|-------------|
| `sd monitor <PATHS...>` | بدء مراقبة نظام الملفات في الوقت الفعلي |
| `sd daemon [PATHS...]` | التشغيل كوحيد خدمة في الخلفية مع المراقبة والتحديثات التلقائية |

```bash
# مراقبة /home و/tmp للتغييرات
sd monitor /home /tmp

# مراقبة في وضع الحجب (fanotify، يتطلب root)
sudo sd monitor /home --block

# تشغيل كوحيد خدمة مع المسارات الافتراضية (/home، /tmp)
sd daemon

# وحيد خدمة مع فترة تحديث مخصصة (كل ساعتين)
sd daemon /home /tmp /var --update-hours 2
```

## إدارة العزل

أوامر لإدارة قبو العزل المشفر بـ AES-256-GCM.

| الأمر | الوصف |
|---------|-------------|
| `sd quarantine list` | سرد جميع الملفات المعزولة |
| `sd quarantine restore <ID>` | استعادة ملف معزول إلى موقعه الأصلي |
| `sd quarantine delete <ID>` | حذف ملف معزول نهائياً |
| `sd quarantine delete-all` | حذف جميع الملفات المعزولة نهائياً |
| `sd quarantine stats` | عرض إحصاءات قبو العزل |

```bash
# سرد الملفات المعزولة
sd quarantine list

# استعادة ملف (استخدم أول 8 أحرف من المعرّف)
sd quarantine restore a1b2c3d4

# الاستعادة إلى مسار بديل
sd quarantine restore a1b2c3d4 --to /tmp/recovered/

# حذف إدخال محدد
sd quarantine delete a1b2c3d4

# حذف جميع الإدخالات (مع مطالبة بالتأكيد)
sd quarantine delete-all

# حذف الجميع بدون تأكيد
sd quarantine delete-all --yes

# عرض إحصاءات العزل
sd quarantine stats
```

## إدارة التوقيعات

أوامر لتحديث واستيراد توقيعات التهديدات.

| الأمر | الوصف |
|---------|-------------|
| `sd update` | التحقق من تحديثات قاعدة بيانات التوقيعات وتطبيقها |
| `sd import <FILE>` | استيراد توقيعات هاش من ملف قائمة حظر |
| `sd import-clamav <FILES...>` | استيراد ملفات توقيعات ClamAV (.cvd، .hdb، .hsb) |
| `sd info` | عرض إصدار المحرك وحالة التوقيعات ومعلومات النظام |

```bash
# تحديث التوقيعات
sd update

# التحقق من التحديثات بدون تنزيل
sd update --check-only

# إعادة التنزيل قسراً
sd update --force

# استيراد ملف هاش مخصص
sd import /path/to/hashes.txt

# استيراد توقيعات ClamAV
sd import-clamav main.cvd daily.cvd

# عرض معلومات المحرك
sd info
```

## الإعدادات

أوامر لإدارة إعدادات المحرك وسياسة المعالجة.

| الأمر | الوصف |
|---------|-------------|
| `sd config show` | عرض الإعدادات الحالية |
| `sd config set <KEY> <VALUE>` | تعيين قيمة إعداد |
| `sd config reset` | إعادة تعيين الإعدادات إلى الافتراضيات |
| `sd policy show` | عرض سياسة المعالجة |
| `sd policy set <KEY> <VALUE>` | تعيين قيمة سياسة المعالجة |
| `sd policy reset` | إعادة تعيين سياسة المعالجة إلى الافتراضيات |

```bash
# عرض الإعدادات
sd config show

# تعيين خيوط الفحص
sd config set scan.threads 8

# إعادة التعيين إلى الافتراضيات
sd config reset

# عرض سياسة المعالجة
sd policy show
```

انظر [نظرة عامة على الإعدادات](/ar/sd/configuration/) و[مرجع الإعدادات](/ar/sd/configuration/#reference) للتفاصيل.

## الفحوصات المجدولة

أوامر لإدارة الفحوصات المجدولة المتكررة عبر مؤقتات systemd أو cron.

| الأمر | الوصف |
|---------|-------------|
| `sd schedule add <PATH>` | تسجيل فحص مجدول متكرر |
| `sd schedule remove` | إزالة الفحص المجدول |
| `sd schedule status` | عرض حالة الجدول الحالية |

```bash
# جدولة فحص أسبوعي لـ /home
sd schedule add /home --frequency weekly

# جدولة فحص يومي
sd schedule add /var --frequency daily

# الترددات المتاحة: hourly، 4h، 12h، daily، weekly
sd schedule add /tmp --frequency 4h

# إزالة الجدول
sd schedule remove

# التحقق من حالة الجدول
sd schedule status
```

## التنبيهات والـ Webhooks

أوامر لتهيئة إشعارات التنبيه عبر webhooks والبريد الإلكتروني.

| الأمر | الوصف |
|---------|-------------|
| `sd webhook list` | سرد نقاط نهاية webhook المُهيَّأة |
| `sd webhook add <NAME> <URL>` | إضافة نقطة نهاية webhook |
| `sd webhook remove <NAME>` | إزالة نقطة نهاية webhook |
| `sd webhook test` | إرسال تنبيه اختبار لجميع webhooks |
| `sd email-alert configure` | تهيئة تنبيهات البريد الإلكتروني عبر SMTP |
| `sd email-alert test` | إرسال بريد إلكتروني اختباري |
| `sd email-alert send <NAME> <LEVEL> <PATH>` | إرسال بريد إلكتروني تنبيه مخصص |

```bash
# إضافة webhook Slack
sd webhook add my-slack https://hooks.slack.com/services/... --format slack

# إضافة webhook Discord
sd webhook add my-discord https://discord.com/api/webhooks/... --format discord

# إضافة webhook عام
sd webhook add my-webhook https://example.com/webhook

# سرد جميع webhooks
sd webhook list

# اختبار جميع webhooks
sd webhook test

# تهيئة تنبيهات البريد الإلكتروني
sd email-alert configure

# اختبار تنبيهات البريد الإلكتروني
sd email-alert test
```

## حماية الشبكة

أوامر لحجب الإعلانات والنطاقات الضارة على مستوى DNS.

| الأمر | الوصف |
|---------|-------------|
| `sd adblock enable` | تمكين حماية adblock عبر ملف hosts |
| `sd adblock disable` | تعطيل حماية adblock |
| `sd adblock sync` | إعادة تنزيل جميع قوائم الفلاتر |
| `sd adblock stats` | عرض إحصاءات محرك adblock |
| `sd adblock check <URL>` | التحقق مما إذا كان URL/النطاق محجوباً |
| `sd adblock log` | عرض الإدخالات المحجوبة الأخيرة |
| `sd adblock add <NAME> <URL>` | إضافة قائمة فلاتر مخصصة |
| `sd adblock remove <NAME>` | إزالة قائمة فلاتر |
| `sd dns-proxy` | بدء وكيل DNS محلي مع الفلترة |

```bash
# تمكين adblock
sudo sd adblock enable

# بدء وكيل DNS
sudo sd dns-proxy --listen 127.0.0.1:53 --upstream 1.1.1.1:53
```

انظر [Adblock](/ar/sd/network/#adblock) و[وكيل DNS](/ar/sd/network/#dns-proxy) للتفاصيل.

## التقارير

| الأمر | الوصف |
|---------|-------------|
| `sd report <OUTPUT>` | توليد تقرير HTML من نتائج فحص JSON |

```bash
# الفحص مع مخرجات JSON، ثم توليد تقرير HTML
sd scan /home --json > results.json
sd report report.html --input results.json

# أو استخدام علم --report مباشرةً
sd scan /home --report /tmp/scan-report.html
```

## النظام

أوامر لصيانة المحرك والتكامل والتحديث الذاتي.

| الأمر | الوصف |
|---------|-------------|
| `sd status` | عرض حالة وحيد الخدمة (يعمل/متوقف، PID، التهديدات المحجوبة) |
| `sd install-integration` | تثبيت تكامل النقر بالزر الأيمن في مدير الملفات |
| `sd self-update` | التحقق من تحديثات الملف الثنائي للمحرك وتطبيقها |

```bash
# التحقق من حالة وحيد الخدمة
sd status

# تثبيت تكامل سطح المكتب
sd install-integration

# التحقق من تحديثات المحرك
sd self-update --check-only

# تطبيق تحديث المحرك
sd self-update
```

## المجتمع

أوامر لمشاركة استخبارات تهديدات المجتمع.

| الأمر | الوصف |
|---------|-------------|
| `sd community status` | عرض إعداد مشاركة المجتمع |
| `sd community enroll` | تسجيل هذا الجهاز مع API المجتمع |
| `sd community disable` | تعطيل مشاركة المجتمع |

```bash
# التحقق من حالة التسجيل
sd community status

# التسجيل في مشاركة المجتمع
sd community enroll

# تعطيل المشاركة (يحتفظ ببيانات الاعتماد)
sd community disable
```

## الخطوات التالية

- ابدأ بـ [دليل البداية السريعة](/ar/sd/getting-started/installation#quickstart) لبدء الفحص في 5 دقائق
- استكشف [الإعدادات](/ar/sd/configuration/) لتخصيص سلوك المحرك
- إعداد [المراقبة في الوقت الفعلي](../realtime/) للحماية المستمرة
- تعلّم عن خط أنابيب [محرك الكشف](/ar/sd/detection/)

---

## تطوير إضافات WASM {#plugins}

يتضمن SD نظام إضافات مدعوم بـ [Wasmtime](https://wasmtime.dev/) يتيح لك توسيع محرك الكشف بماسحات مخصصة مكتوبة بأي لغة تُترجَم إلى WebAssembly (Rust وGo وC وAssemblyScript وغيرها). تعمل الإضافات في بيئة WASM آمنة بحدود موارد قابلة للتهيئة.

### البنية المعمارية

```
~/.sd/plugins/
  my-scanner/
    plugin.json          # Plugin manifest
    my_scanner.wasm      # Compiled WASM module
  another-plugin/
    plugin.json
    another_plugin.wasm
```

عند بدء تشغيل محرك الفحص، يمشي `PluginRegistry` عبر دليل الإضافات، ويُحمِّل كل دليل فرعي يحتوي على `plugin.json`، ويُجمِّع وحدة WASM، ويستدعي تصدير `on_load` للإضافة. أثناء الفحص، يُستدعى كل إضافة تتطابق `file_types` و`platforms` الخاصة بها مع الملف الحالي بالتسلسل.

#### تدفق التنفيذ

1. **الاكتشاف** -- يجد `PluginRegistry` ملفات `plugin.json` في `~/.sd/plugins/`
2. **التجميع** -- يُجمِّع Wasmtime وحدة `.wasm` مع قياس الوقود وحدود الذاكرة
3. **التهيئة** -- يُستدعى `on_load()`؛ تُقرأ `plugin_name()` و`plugin_version()`
4. **الفحص** -- لكل ملف، يُستدعى `scan(ptr, len) -> score` مع بيانات الملف
5. **التقرير** -- تستدعي الإضافات `report_finding()` لتسجيل التهديدات، أو تُعيد درجة غير صفرية

### بيان الإضافة (`plugin.json`)

يجب أن يحتوي كل دليل إضافة على `plugin.json` يصف الإضافة وقيود بيئتها الآمنة:

```json
{
  "name": "Example Scanner",
  "version": "0.1.0",
  "author": "sd",
  "description": "Example plugin that detects MALICIOUS_MARKER string",
  "wasm_file": "example_plugin.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
```

#### حقول البيان

| الحقل | النوع | مطلوب | الوصف |
|-------|------|----------|-------------|
| `name` | `string` | نعم | اسم الإضافة القابل للقراءة |
| `version` | `string` | نعم | الإصدار الدلالي للإضافة |
| `author` | `string` | نعم | مؤلف الإضافة أو المنظمة |
| `description` | `string` | نعم | وصف موجز لما تكتشفه الإضافة |
| `wasm_file` | `string` | نعم | اسم ملف وحدة WASM المُجمَّعة (نسبي لدليل الإضافة) |
| `platforms` | `string[]` | نعم | المنصات المستهدفة: `"linux"`، `"macos"`، `"windows"`، أو `"all"` |
| `file_types` | `string[]` | نعم | أنواع الملفات للفحص: `"pe"`، `"elf"`، `"macho"`، `"pdf"`، أو `"all"` |
| `min_engine_version` | `string` | نعم | الحد الأدنى لإصدار محرك SD المطلوب |
| `permissions.network` | `boolean` | لا | هل يمكن للإضافة الوصول إلى الشبكة (الافتراضي: `false`) |
| `permissions.filesystem` | `boolean` | لا | هل يمكن للإضافة الوصول إلى نظام الملفات المضيف عبر WASI (الافتراضي: `false`) |
| `permissions.max_memory_mb` | `integer` | لا | الحد الأقصى للذاكرة الخطية بالميجابايت (الافتراضي: `64`) |
| `permissions.max_exec_ms` | `integer` | لا | الحد الأقصى لوقت التنفيذ الجداري بالملليثانية (الافتراضي: `5000`) |

### صادرات WASM المطلوبة

يجب أن تُصدِّر وحدة WASM الوظائف التالية:

#### `scan(ptr: i32, len: i32) -> i32`

نقطة دخول الفحص الرئيسية. تستقبل مؤشراً وطولاً لبيانات الملف في ذاكرة الضيف. تُعيد درجة تهديد من 0 إلى 100:

- `0` = نظيف
- `1-29` = معلوماتي
- `30-59` = مشبوه
- `60-100` = ضار

#### `memory`

يجب أن تُصدِّر الوحدة ذاكرتها الخطية كـ `memory` حتى يتمكن المضيف من كتابة بيانات الملف وقراءة النتائج.

### صادرات WASM الاختيارية

| الصادر | التوقيع | الوصف |
|--------|-----------|-------------|
| `on_load() -> i32` | `() -> i32` | يُستدعى مرة واحدة بعد التجميع. أعِد `0` للنجاح. |
| `plugin_name(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | اكتب اسم الإضافة في المخزن المؤقت. أعِد الطول الفعلي. |
| `plugin_version(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | اكتب إصدار الإضافة في المخزن المؤقت. أعِد الطول الفعلي. |
| `alloc(size: i32) -> i32` | `(i32) -> i32` | خصِّص `size` بايت من ذاكرة الضيف. أعِد المؤشر. |

### وظائف المضيف المتاحة للإضافات

يوفر المضيف هذه الوظائف في مساحة الاسم `"env"`:

#### `report_finding(name_ptr, name_len, score, detail_ptr, detail_len)`

الإبلاغ عن نتيجة تهديد. يمكن استدعاؤها عدة مرات أثناء فحص واحد.

- `name_ptr` / `name_len` -- مؤشر وطول سلسلة اسم التهديد (مثل `"Trojan.Marker"`)
- `score` -- درجة التهديد (0-100، مقيَّدة)
- `detail_ptr` / `detail_len` -- مؤشر وطول سلسلة تفاصيل

#### `log_message(level, msg_ptr, msg_len)`

كتابة رسالة سجل إلى نظام التتبع الخاص بالمحرك.

- `level` -- `0`=trace، `1`=debug، `2`=info، `3`=warn، `4`=error
- `msg_ptr` / `msg_len` -- مؤشر وطول سلسلة الرسالة

#### `get_file_path(buf_ptr, buf_len) -> actual_len`

قراءة مسار الملف الجاري فحصه في مخزن مؤقت للضيف.

#### `get_file_type(buf_ptr, buf_len) -> actual_len`

قراءة نوع الملف المكتشف (مثل `"pe"`، `"elf"`، `"pdf"`) في مخزن مؤقت للضيف.

### هيكل PluginFinding

عندما تُبلِّغ إضافة عن نتيجة (إما عبر `report_finding()` أو بإعادة درجة غير صفرية)، يُنشئ المحرك `PluginFinding`:

```rust
pub struct PluginFinding {
    pub plugin_name: String,   // Name of the plugin
    pub threat_name: String,   // e.g. "Trojan.Marker"
    pub score: u32,            // 0-100
    pub detail: String,        // Free-form detail string
}
```

إذا أعادت الإضافة درجة غير صفرية ولم تستدعِ `report_finding()`، يُنشئ المحرك نتيجة تلقائياً:

```
threat_name: "Plugin.<plugin_name>"
detail: "Plugin '<name>' returned threat score <score>"
```

### سير عمل التطوير

#### 1. إنشاء دليل الإضافة

```bash
mkdir -p ~/.sd/plugins/my-scanner
```

#### 2. كتابة البيان

```bash
cat > ~/.sd/plugins/my-scanner/plugin.json << 'EOF'
{
  "name": "My Custom Scanner",
  "version": "0.1.0",
  "author": "your-name",
  "description": "Detects custom threat patterns",
  "wasm_file": "my_scanner.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
EOF
```

#### 3. كتابة الإضافة (مثال بـ Rust)

إنشاء مشروع مكتبة Rust جديد:

```bash
cargo new --lib my-scanner
cd my-scanner
```

إضافة إلى `Cargo.toml`:

```toml
[lib]
crate-type = ["cdylib"]

[profile.release]
opt-level = "s"
lto = true
```

كتابة `src/lib.rs`:

```rust
// Host function imports
extern "C" {
    fn report_finding(
        name_ptr: *const u8, name_len: u32,
        score: u32,
        detail_ptr: *const u8, detail_len: u32,
    );
    fn log_message(level: u32, msg_ptr: *const u8, msg_len: u32);
}

#[no_mangle]
pub extern "C" fn on_load() -> i32 {
    let msg = b"My Custom Scanner loaded";
    unsafe { log_message(2, msg.as_ptr(), msg.len() as u32) };
    0 // success
}

#[no_mangle]
pub extern "C" fn scan(ptr: *const u8, len: u32) -> i32 {
    let data = unsafe { core::slice::from_raw_parts(ptr, len as usize) };

    // Example: look for a known malicious marker
    let marker = b"MALICIOUS_MARKER";
    if data.windows(marker.len()).any(|w| w == marker) {
        let name = b"Custom.MaliciousMarker";
        let detail = b"Found MALICIOUS_MARKER string in file data";
        unsafe {
            report_finding(
                name.as_ptr(), name.len() as u32,
                85,
                detail.as_ptr(), detail.len() as u32,
            );
        }
        return 85;
    }

    0 // clean
}
```

#### 4. التجميع إلى WASM

```bash
rustup target add wasm32-wasip1
cargo build --release --target wasm32-wasip1
cp target/wasm32-wasip1/release/my_scanner.wasm ~/.sd/plugins/my-scanner/
```

#### 5. اختبار الإضافة

```bash
# إنشاء ملف اختبار مع العلامة
echo "MALICIOUS_MARKER" > /tmp/test-marker.txt

# الفحص مع تسجيل debug لرؤية نشاط الإضافة
sd --log-level debug scan /tmp/test-marker.txt
```

::: tip
استخدم `--log-level debug` لرؤية رسائل تحميل وتنفيذ تفصيلية للإضافة، بما فيها استهلاك الوقود واستخدام الذاكرة.
:::

### أمان البيئة الآمنة

تعمل الإضافات داخل بيئة Wasmtime الآمنة مع القيود التالية:

| القيد | التطبيق |
|-----------|-------------|
| **حد الذاكرة** | `max_memory_mb` في البيان؛ يُطبِّق Wasmtime حد الذاكرة الخطية |
| **حد CPU** | `max_exec_ms` مُحوَّل إلى وحدات وقود؛ يتوقف التنفيذ عند نفاد الوقود |
| **الشبكة** | مُعطَّلة افتراضياً؛ تتطلب `permissions.network: true` |
| **نظام الملفات** | مُعطَّل افتراضياً؛ يتطلب `permissions.filesystem: true` (WASI preopens) |
| **فحص المنصة** | تُتخطى الإضافات ذات `platforms` غير المتطابقة عند وقت التحميل |
| **مرشح نوع الملف** | تُتخطى الإضافات ذات `file_types` غير المتطابقة لكل ملف |

::: warning
حتى مع `network: true` أو `filesystem: true`، تقيِّد بيئة WASI الوصول إلى دلائل ونقاط نهاية محددة. هذه الأذونات إعلان عن نية، وليست منح وصول شاملة.
:::

### إعادة التحميل الساخن

أفلِت دليل إضافة جديدة في `~/.sd/plugins/` وسيلتقطه السجل في الفحص التالي. بالنسبة للـ daemon، شغِّل إعادة تحميل باستدعاء `sd update` أو إعادة تشغيل الـ daemon.

### الخطوات التالية

- راجع [إضافة المثال](https://github.com/sylvode/sd/tree/main/crates/plugins/examples/example-plugin) في المستودع
- تعرف على خط أنابيب [محرك الكشف](/ar/sd/detection/) لفهم كيفية تجميع نتائج الإضافة
- راجع [مرجع CLI](/ar/sd/cli/) لجميع الأوامر المتاحة

---

## تطبيق سطح المكتب (GUI) {#gui}

يتضمن SD تطبيق سطح مكتب متعدد المنصات مبني بـ **Tauri 2** (واجهة خلفية بـ Rust) و**Vue 3** (واجهة أمامية بـ TypeScript). يوفر واجهة المستخدم الرسومية واجهة مرئية لجميع ميزات المحرك الأساسية دون الحاجة إلى سطر الأوامر.

### البنية المعمارية

```
+----------------------------------------------+
|              SD Desktop App               |
|                                               |
|   Vue 3 Frontend          Tauri 2 Backend     |
|   (Vite + TypeScript)     (Rust + IPC)        |
|                                               |
|   +------------------+   +-----------------+  |
|   | Dashboard        |<->| scan_path()     |  |
|   | File Scanner     |   | scan_directory()|  |
|   | Quarantine Mgmt  |   | get_config()    |  |
|   | Config Editor    |   | save_config()   |  |
|   | Signature Update |   | update_sigs()   |  |
|   | Alert History    |   | get_alerts()    |  |
|   | Adblock Panel    |   | adblock_*()     |  |
|   | Monitor Control  |   | start/stop()    |  |
|   +------------------+   +-----------------+  |
|                                               |
|   System Tray Icon (32x32)                    |
+----------------------------------------------+
```

تُعرِض الواجهة الخلفية لـ Tauri 18 أمر IPC يستدعيها واجهة Vue الأمامية للتفاعل مع محرك الفحص وقبو العزل وقاعدة بيانات التوقيعات ومحرك تصفية adblock. كل الأعمال الثقيلة (الفحص ومطابقة YARA والبحث عن الهاشات) تعمل بـ Rust؛ الواجهة الأمامية تتولى فقط العرض.

### المميزات

#### لوحة التحكم في الوقت الفعلي

تُعرض لوحة التحكم حالة الأمان بلمحة سريعة:

- **إجمالي الفحوصات** المُجراة
- **عدد التهديدات المكتشفة**
- **عدد الملفات المعزولة**
- **آخر وقت فحص**
- **حالة المراقبة** (نشطة/غير نشطة)
- **مخطط سجل الفحص** (آخر 7 أيام)
- **قائمة التهديدات الأخيرة** مع المسارات وأسماء التهديدات ومستويات الخطورة

#### الفحص بالسحب والإفلات

اسحب الملفات أو المجلدات إلى نافذة التطبيق لبدء فحص فوري. تظهر النتائج في جدول قابل للفرز مع أعمدة للمسار ومستوى التهديد ونوع الكشف واسم التهديد ووقت الفحص.

#### إدارة العزل

عرض واسترداد وحذف الملفات المعزولة عبر واجهة مرئية:

- جدول قابل للفرز مع المعرف والمسار الأصلي واسم التهديد والتاريخ وحجم الملف
- استعادة بنقرة واحدة إلى الموقع الأصلي
- حذف نهائي بنقرة واحدة
- إحصاءات القبو (إجمالي الملفات، الحجم الإجمالي، الأقدم/الأحدث)

#### محرر الإعدادات

تحرير جميع إعدادات المحرك عبر واجهة قائمة على النماذج. تُكتب التغييرات في `~/.sd/config.json` وتدخل حيز التنفيذ عند الفحص التالي.

#### تحديثات التوقيعات

تشغيل تحديثات قاعدة بيانات التوقيعات من واجهة المستخدم الرسومية. تُنزِّل الواجهة الخلفية أحدث بيان، وتتحقق من تكامل SHA-256، وتثبِّت التحديث. يُعاد تهيئة المحرك تلقائياً بالتوقيعات الجديدة.

#### لوحة Adblock

إدارة حظر الإعلانات والنطاقات الضارة:

- تمكين/تعطيل حماية adblock
- مزامنة قوائم التصفية
- التحقق من النطاقات الفردية
- عرض سجل الحظر (آخر 50 إدخالاً)
- عرض إعداد القائمة والإحصاءات

#### علبة النظام

يوجد SD في علبة النظام مع أيقونة مستمرة، توفر وصولاً سريعاً إلى:

- فتح النافذة الرئيسية
- بدء/إيقاف المراقبة في الوقت الفعلي
- فحص حالة الـ daemon
- تشغيل فحص سريع
- الإغلاق من التطبيق

::: tip
أيقونة علبة النظام مُهيَّأة بحجم 32×32 بكسل. على الشاشات عالية الكثافة، يستخدم Tauri تلقائياً النسخة `128x128@2x.png`.
:::

### البناء من المصدر

#### المتطلبات الأولية

- **Rust** الإصدار 1.85.0 أو أحدث
- **Node.js** 18+ مع npm
- **تبعيات النظام** (لينكس):

```bash
# Debian/Ubuntu
sudo apt install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf

# Fedora
sudo dnf install -y webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel
```

#### وضع التطوير

تشغيل خادم تطوير الواجهة الأمامية والواجهة الخلفية لـ Tauri معاً مع إعادة التحميل الساخنة:

```bash
cd gui
npm install
npm run tauri dev
```

يبدأ هذا:
- خادم تطوير Vite على `http://localhost:1420`
- الواجهة الخلفية لـ Tauri التي تحمِّل URL التطوير

#### بناء الإنتاج

بناء حزمة التطبيق القابلة للتوزيع:

```bash
cd gui
npm install
npm run tauri build
```

يختلف مخرج البناء حسب المنصة:

| المنصة | المخرج |
|----------|--------|
| لينكس | `.deb`، `.AppImage`، `.rpm` في `src-tauri/target/release/bundle/` |
| macOS | `.dmg`، `.app` في `src-tauri/target/release/bundle/` |
| ويندوز | `.msi`، `.exe` في `src-tauri\target\release\bundle\` |

### إعداد التطبيق

يُهيَّأ تطبيق Tauri عبر `gui/src-tauri/tauri.conf.json`:

```json
{
  "productName": "SD",
  "version": "0.1.0",
  "identifier": "com.prxsd.app",
  "app": {
    "windows": [
      {
        "title": "SD Antivirus",
        "width": 1200,
        "height": 800,
        "minWidth": 900,
        "minHeight": 600,
        "center": true,
        "resizable": true
      }
    ],
    "trayIcon": {
      "id": "main-tray",
      "iconPath": "icons/32x32.png",
      "tooltip": "SD Antivirus"
    }
  }
}
```

### أوامر IPC

تُعرِض الواجهة الخلفية هذه أوامر Tauri للواجهة الأمامية:

| الأمر | الوصف |
|---------|-------------|
| `scan_path` | فحص ملف أو دليل، إرجاع النتائج |
| `scan_directory` | فحص دليل بشكل متكرر |
| `start_monitor` | التحقق من الصحة وبدء المراقبة في الوقت الفعلي |
| `stop_monitor` | إيقاف daemon المراقبة |
| `get_quarantine_list` | سرد جميع إدخالات العزل |
| `restore_quarantine` | استعادة ملف معزول بالمعرف |
| `delete_quarantine` | حذف إدخال عزل بالمعرف |
| `get_config` | قراءة إعداد الفحص الحالي |
| `save_config` | كتابة إعداد الفحص على القرص |
| `get_engine_info` | الحصول على إصدار المحرك وعدد التوقيعات وقواعد YARA |
| `update_signatures` | تنزيل وتثبيت أحدث التوقيعات |
| `get_alert_history` | قراءة سجل التنبيهات من سجلات التدقيق |
| `get_dashboard_stats` | إحصاءات لوحة التحكم المجمَّعة |
| `get_adblock_stats` | الحصول على حالة adblock وعدد القواعد |
| `adblock_enable` | تمكين حظر الإعلانات عبر ملف hosts |
| `adblock_disable` | تعطيل حظر الإعلانات عبر ملف hosts |
| `adblock_sync` | إعادة تنزيل قوائم التصفية |
| `adblock_check` | التحقق مما إذا كان نطاق محظوراً |
| `get_adblock_log` | قراءة إدخالات سجل الحظر الأخيرة |

### دليل البيانات

تستخدم واجهة المستخدم الرسومية نفس دليل البيانات `~/.sd/` كـ CLI. التغييرات في الإعدادات المُجراة في واجهة المستخدم الرسومية مرئية لأوامر `sd` والعكس صحيح.

::: warning
تشترك واجهة المستخدم الرسومية وواجهة CLI في نفس حالة محرك الفحص. إذا كان الـ daemon يعمل عبر `sd daemon`، يتحقق زر "بدء المراقبة" في واجهة المستخدم الرسومية من الاستعداد ولكن المراقبة الفعلية تتولاها عملية الـ daemon. تجنب تشغيل ماسح واجهة المستخدم الرسومية وماسح الـ daemon في نفس الوقت على نفس الملفات.
:::

### مكدس التقنيات

| المكوِّن | التقنية |
|-----------|-----------|
| الواجهة الخلفية | Tauri 2، Rust |
| الواجهة الأمامية | Vue 3، TypeScript، Vite 6 |
| IPC | بروتوكول أوامر Tauri |
| علبة النظام | إضافة علبة Tauri |
| أداة التجميع | Tauri bundler (deb/AppImage/dmg/msi) |
| روابط API | `@tauri-apps/api` الإصدار 2 |

### الخطوات التالية

- تثبيت SD باتباع [دليل التثبيت](/ar/sd/getting-started/installation)
- التعرف على [CLI](/ar/sd/cli/) للتكتابة والأتمتة
- تهيئة المحرك عبر [مرجع الإعدادات](/ar/sd/configuration/#reference)
- توسيع الكشف بـ [إضافات WASM](#plugins)
