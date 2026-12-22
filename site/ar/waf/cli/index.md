---
title: مرجع أوامر CLI
description: "مرجع كامل لجميع أوامر CLI الخاصة بـ WAF وأوامرها الفرعية. إدارة الخادم وعمليات القواعد وتكامل CrowdSec وكشف الروبوتات."
---
# مرجع أوامر CLI

توفر واجهة سطر أوامر `waf` أوامر لإدارة الخادم وعمليات القواعد وتكامل CrowdSec وكشف الروبوتات.

## الخيارات العامة

| العلم | الافتراضي | الوصف |
|------|---------|-------------|
| `-c, --config <FILE>` | `configs/default.toml` | المسار إلى ملف إعداد TOML |

```bash
waf -c /etc/waf/config.toml <COMMAND>
```

## أوامر الخادم

| الأمر | الوصف |
|---------|-------------|
| `waf run` | بدء الوكيل العكسي + API الإدارة (يحجب إلى الأبد) |
| `waf migrate` | تشغيل ترحيلات قاعدة البيانات فقط |
| `waf seed-admin` | إنشاء مستخدم المسؤول الافتراضي (admin/admin) |

```bash
# بدء الخادم
waf -c configs/default.toml run

# تشغيل الترحيلات قبل أول تشغيل
waf -c configs/default.toml migrate

# إنشاء مستخدم المسؤول
waf -c configs/default.toml seed-admin
```

::: tip
للإعداد الأول، شغِّل `migrate` و`seed-admin` قبل `run`. البدءات اللاحقة تحتاج فقط `run` -- يُتحقق من الترحيلات تلقائياً.
:::

## إدارة القواعد

أوامر لإدارة قواعد الكشف. تعمل جميع أوامر القواعد على دليل القواعد المُهيَّأ.

| الأمر | الوصف |
|---------|-------------|
| `waf rules list` | سرد جميع القواعد المحمَّلة |
| `waf rules list --category <CAT>` | تصفية القواعد حسب الفئة |
| `waf rules list --source <SRC>` | تصفية القواعد حسب المصدر |
| `waf rules info <RULE-ID>` | عرض معلومات تفصيلية عن قاعدة |
| `waf rules enable <RULE-ID>` | تفعيل قاعدة مُعطَّلة |
| `waf rules disable <RULE-ID>` | تعطيل قاعدة |
| `waf rules reload` | إعادة التحميل الساخنة لجميع القواعد من القرص |
| `waf rules validate <PATH>` | التحقق من صحة ملف قاعدة |
| `waf rules import <PATH\|URL>` | استيراد قواعد من ملف أو URL |
| `waf rules export [--format yaml]` | تصدير مجموعة القواعد الحالية |
| `waf rules update` | جلب أحدث القواعد من المصادر البعيدة |
| `waf rules search <QUERY>` | البحث في القواعد حسب الاسم أو الوصف |
| `waf rules stats` | عرض إحصاءات القواعد |

### أمثلة

```bash
# سرد جميع قواعد حقن SQL
waf rules list --category sqli

# سرد قواعد OWASP CRS
waf rules list --source owasp

# عرض تفاصيل قاعدة محددة
waf rules info CRS-942100

# تعطيل قاعدة تسبب نتائج إيجابية خاطئة
waf rules disable CRS-942100

# إعادة التحميل الساخنة بعد تعديل القواعد
waf rules reload

# التحقق من القواعد المخصصة قبل النشر
waf rules validate rules/custom/myapp.yaml

# استيراد قواعد من URL
waf rules import https://example.com/rules/custom.yaml

# تصدير جميع القواعد بصيغة YAML
waf rules export --format yaml > all-rules.yaml

# عرض الإحصاءات
waf rules stats
```

## إدارة مصادر القواعد

أوامر لإدارة مصادر القواعد البعيدة.

| الأمر | الوصف |
|---------|-------------|
| `waf sources list` | سرد مصادر القواعد المُهيَّأة |
| `waf sources add <NAME> <URL>` | إضافة مصدر قاعدة بعيد |
| `waf sources remove <NAME>` | إزالة مصدر قاعدة |
| `waf sources update [NAME]` | جلب أحدث من مصدر محدد (أو الكل) |
| `waf sources sync` | مزامنة جميع المصادر البعيدة |

### أمثلة

```bash
# سرد جميع المصادر
waf sources list

# إضافة مصدر مخصص
waf sources add my-rules https://example.com/rules/latest.yaml

# مزامنة جميع المصادر
waf sources sync

# تحديث مصدر محدد
waf sources update owasp-crs
```

## تكامل CrowdSec

أوامر لإدارة تكامل استخبارات التهديدات مع CrowdSec.

| الأمر | الوصف |
|---------|-------------|
| `waf crowdsec status` | عرض حالة تكامل CrowdSec |
| `waf crowdsec decisions` | سرد القرارات النشطة من LAPI |
| `waf crowdsec test` | اختبار الاتصال بـ LAPI |
| `waf crowdsec setup` | معالج إعداد CrowdSec التفاعلي |

### أمثلة

```bash
# التحقق من حالة التكامل
waf crowdsec status

# سرد قرارات الحجب/captcha النشطة
waf crowdsec decisions

# اختبار الاتصال بـ CrowdSec LAPI
waf crowdsec test

# تشغيل معالج الإعداد
waf crowdsec setup
```

## كشف الروبوتات

أوامر لإدارة قواعد كشف الروبوتات.

| الأمر | الوصف |
|---------|-------------|
| `waf bot list` | سرد توقيعات الروبوت المعروفة |
| `waf bot add <PATTERN> [--action ACTION]` | إضافة نمط كشف روبوت |
| `waf bot remove <PATTERN>` | إزالة نمط كشف روبوت |
| `waf bot test <USER-AGENT>` | اختبار وكيل مستخدم مقابل قواعد الروبوت |

### أمثلة

```bash
# سرد جميع توقيعات الروبوت
waf bot list

# إضافة نمط روبوت جديد
waf bot add "(?i)my-bad-bot" --action block

# إضافة نمط روبوت في وضع التسجيل فقط
waf bot add "(?i)suspicious-crawler" --action log

# اختبار سلسلة وكيل مستخدم
waf bot test "Mozilla/5.0 (compatible; Googlebot/2.1)"

# إزالة نمط روبوت
waf bot remove "(?i)my-bad-bot"
```

## أنماط الاستخدام

### الإعداد الأول

```bash
# 1. تشغيل الترحيلات
waf -c configs/default.toml migrate

# 2. إنشاء مستخدم المسؤول
waf -c configs/default.toml seed-admin

# 3. بدء الخادم
waf -c configs/default.toml run
```

### سير عمل صيانة القواعد

```bash
# 1. التحقق من تحديثات القواعد الخارجية
waf rules update

# 2. التحقق بعد التحديث
waf rules validate rules/

# 3. مراجعة التغييرات
waf rules stats

# 4. إعادة التحميل الساخنة
waf rules reload
```

### إعداد تكامل CrowdSec

```bash
# 1. تشغيل معالج الإعداد
waf crowdsec setup

# 2. اختبار الاتصال
waf crowdsec test

# 3. التحقق من تدفق القرارات
waf crowdsec decisions
```

## الخطوات التالية

- [البدء السريع](/ar/waf/getting-started/installation#quickstart) -- البدء مع WAF
- [محرك القواعد](/ar/waf/rules/) -- فهم خط أنابيب الكشف
- [مرجع الإعداد](/ar/waf/configuration/#reference) -- جميع مفاتيح الإعداد
