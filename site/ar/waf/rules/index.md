---
title: نظرة عامة على محرك القواعد
description: "كيفية عمل محرك قواعد WAF. قواعد YAML تصريحية ومصادر قواعد متعددة ومستويات الذعر وإعادة التحميل الساخنة وخط أنابيب الكشف من 16 مرحلة."
---
# محرك القواعد

يستخدم WAF محرك قواعد تصريحياً يعتمد على YAML لكشف هجمات الويب وحجبها. تصف القواعد ما يجب فحصه وكيفية المطابقة والإجراء الواجب اتخاذه. يُقيِّم المحرك كل طلب وارد مقابل جميع القواعد المُفعَّلة عبر 16 مرحلة كشف متسلسلة.

## كيف تعمل القواعد

تتكون كل قاعدة من أربعة مكوِّنات رئيسية:

1. **الحقل** -- أي جزء من الطلب يتم فحصه (المسار والاستعلام والجسم والرؤوس وغيرها)
2. **العامل** -- كيفية مطابقة القيمة (regex وcontains وdetect_sqli وغيرها)
3. **القيمة** -- النمط أو العتبة للمطابقة
4. **الإجراء** -- ما يجب فعله عند تطابق القاعدة (حجب أو تسجيل أو سماح)

```yaml
- id: "CUSTOM-001"
  name: "Block admin path from external IPs"
  category: "access-control"
  severity: "high"
  field: "path"
  operator: "regex"
  value: "(?i)^/admin"
  action: "block"
```

## مصادر القواعد

يُشحن WAF مع 398 قاعدة عبر أربع فئات:

| المصدر | الملفات | القواعد | الوصف |
|--------|-------|-------|-------------|
| OWASP CRS | 21 | 310 | مجموعة القواعد الأساسية لـ OWASP ModSecurity الإصدار 4 (مُحوَّلة إلى YAML) |
| ModSecurity | 4 | 46 | قواعد مجتمعية لسمعة IP وDoS وتسريب البيانات |
| تصحيحات CVE | 7 | 39 | تصحيحات افتراضية مستهدفة لـ Log4Shell وSpring4Shell وMOVEit وغيرها |
| مخصصة | 1 | 3 | قوالب أمثلة لقواعد خاصة بالتطبيق |

بالإضافة إلى ذلك، يتضمن WAF أكثر من 10 أدوات كشف مدمجة مُجمَّعة في الملف الثنائي:

- حقن SQL (libinjection + regex)
- البرمجة النصية عبر المواقع (libinjection + regex)
- تنفيذ الأوامر عن بُعد / حقن الأوامر
- تضمين الملفات المحلي/البعيد
- تزوير الطلبات من جانب الخادم (SSRF)
- تجاوز المسار/الدليل
- كشف الماسحات (Nmap وNikto وغيرها)
- كشف الروبوتات (الروبوتات الضارة وزاحفات الذكاء الاصطناعي والمتصفحات بلا رأس)
- كشف انتهاكات البروتوكول
- كشف الكلمات الحساسة (مطابقة متعددة الأنماط بـ Aho-Corasick)

## تنسيقات القواعد

يدعم WAF ثلاثة تنسيقات لملفات القواعد:

| التنسيق | الامتداد | الوصف |
|--------|-----------|-------------|
| YAML | `.yaml`، `.yml` | التنسيق الأصلي لـ WAF (موصى به) |
| ModSecurity | `.conf` | توجيهات SecRule (مجموعة فرعية أساسية: ARGS وREQUEST_HEADERS وREQUEST_URI وREQUEST_BODY) |
| JSON | `.json` | مصفوفة JSON من كائنات القواعد |

راجع [بنية YAML](#yaml-syntax) للحصول على مرجع المخطط الكامل.

## مستويات الذعر

تُعلن كل قاعدة عن مستوى ذعر (1-4) يتحكم في مدى عدوانية المطابقة. تلتقط المستويات الأعلى هجمات أكثر لكنها تزيد من خطر النتائج الإيجابية الخاطئة.

| المستوى | الاسم | الوصف | خطر النتائج الإيجابية الخاطئة |
|-------|------|-------------|---------------------|
| 1 | الافتراضي | قواعد عالية الثقة وآمنة للإنتاج | منخفض جداً |
| 2 | موصى به | تغطية أوسع مع مخاطر صغيرة للنتائج الخاطئة | منخفض |
| 3 | عدواني | استدلال مكثف يتطلب الضبط | متوسط |
| 4 | الحد الأقصى | كل شيء بما فيها الأنماط الافتراضية | عالٍ |

::: tip
ابدأ بمستوى الذعر 1 في الإنتاج. راقب السجلات واضبط الاستثناءات ثم فعِّل المستويات الأعلى تدريجياً.
:::

## إعادة التحميل الساخنة

يراقب WAF دليل `rules/` لتغييرات الملفات ويُعيد تحميل القواعد تلقائياً عند إنشاء ملف أو تعديله أو حذفه. تسري التغييرات خلال نافذة debounce المُهيَّأة (الافتراضي: 500 ميلي ثانية).

يمكنك أيضاً تشغيل إعادة التحميل يدوياً:

```bash
# عبر CLI
prx-waf rules reload

# عبر SIGHUP (Unix فقط)
kill -HUP $(pgrep waf)
```

إعادة تحميل القواعد ذرية -- تستمر مجموعة القواعد القديمة في خدمة الحركة حتى تُجمَّع المجموعة الجديدة وتصبح جاهزة.

## تخطيط الدليل

```
rules/
├── owasp-crs/          # OWASP CRS v4 (21 files, 310 rules)
│   ├── sqli.yaml       # SQL injection (CRS 942xxx)
│   ├── xss.yaml        # Cross-site scripting (CRS 941xxx)
│   ├── rce.yaml        # Remote code execution (CRS 932xxx)
│   └── ...
├── modsecurity/        # ModSecurity community rules
├── cve-patches/        # CVE virtual patches (Log4Shell, Spring4Shell, etc.)
├── custom/             # Your application-specific rules
└── tools/              # Rule validation and sync utilities
```

## الخطوات التالية

- [بنية YAML](#yaml-syntax) -- مرجع مخطط القاعدة الكامل
- [القواعد المدمجة](#builtin-rules) -- تغطية تفصيلية لـ OWASP CRS وتصحيحات CVE
- [القواعد المخصصة](#custom-rules) -- كتابة قواعد الكشف الخاصة بك

---

## بنية قاعدة YAML {#yaml-syntax}

توثِّق هذه الصفحة مخطط قاعدة YAML الكامل المستخدم في WAF. كل ملف قاعدة يتبع هذه البنية.

### بنية الملف

كل ملف قاعدة YAML لديه قسم بيانات وصفية على المستوى الأعلى يليه قائمة من القواعد:

```yaml
version: "1.0"                     # Schema version (required)
description: "Short description"   # Human-readable label (required)
source: "OWASP CRS v4.25.0"       # Origin of the rules (optional)
license: "Apache-2.0"             # SPDX license identifier (optional)

rules:
  - <rule>
  - <rule>
```

### مخطط القاعدة

كل قاعدة في قائمة `rules` لها الحقول التالية:

```yaml
- id: "CRS-942100"              # Unique string ID (REQUIRED)
  name: "SQL injection attack"  # Short description (REQUIRED)
  category: "sqli"              # Category tag (REQUIRED)
  severity: "critical"          # Severity level (REQUIRED)
  paranoia: 1                   # Paranoia level 1-4 (optional, default: 1)
  field: "all"                  # Request field to inspect (REQUIRED)
  operator: "regex"             # Match operator (REQUIRED)
  value: "(?i)select.+from"     # Pattern or threshold (REQUIRED)
  action: "block"               # Action on match (REQUIRED)
  tags:                         # String tags (optional)
    - "owasp-crs"
    - "sqli"
  crs_id: 942100                # Original CRS numeric ID (optional)
  reference: "https://..."      # CVE or documentation link (optional)
```

#### الحقول المطلوبة

| الحقل | النوع | الوصف |
|-------|------|-------------|
| `id` | `string` | معرِّف فريد عبر جميع ملفات القواعد. التنسيق: `<PREFIX>-<CATEGORY>-<NNN>` |
| `name` | `string` | وصف قصير قابل للقراءة (بحد أقصى ~120 حرفاً) |
| `category` | `string` | وسم الفئة للتصفية والإبلاغ |
| `severity` | `string` | أحد: `critical` وَ`high` وَ`medium` وَ`low` وَ`info` وَ`notice` وَ`warning` وَ`error` وَ`unknown` |
| `field` | `string` | أي جزء من الطلب يتم فحصه (انظر مرجع الحقول) |
| `operator` | `string` | كيفية مطابقة القيمة (انظر مرجع العوامل) |
| `value` | `string` | النمط أو العتبة أو اسم ملف قائمة الكلمات |
| `action` | `string` | ما يجب فعله عند تطابق القاعدة (انظر مرجع الإجراءات) |

#### الحقول الاختيارية

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `paranoia` | `integer` | `1` | مستوى الذعر 1-4 |
| `tags` | `string[]` | `[]` | وسوم للتصفية وعرض لوحة التحكم |
| `crs_id` | `integer` | -- | المعرِّف الرقمي الأصلي لـ OWASP CRS |
| `reference` | `string` | -- | URL للـ CVE أو مقالة OWASP أو المنطق |

### مرجع الحقول

تُحدِّد قيمة `field` أي جزء من طلب HTTP يتم فحصه:

| الحقل | يفحص |
|-------|----------|
| `path` | مسار URI للطلب (بدون سلسلة الاستعلام) |
| `query` | سلسلة الاستعلام (جميع المعاملات مُفككة الترميز) |
| `body` | جسم الطلب (مُفكَّك الترميز) |
| `headers` | جميع رؤوس الطلب (أزواج الاسم: القيمة) |
| `user_agent` | رأس User-Agent فقط |
| `cookies` | ملفات تعريف الارتباط في الطلب |
| `method` | أسلوب HTTP (GET وPOST وPUT وغيرها) |
| `content_type` | رأس Content-Type |
| `content_length` | قيمة Content-Length (للمقارنة الرقمية) |
| `path_length` | طول مسار URI (للمقارنة الرقمية) |
| `query_arg_count` | عدد معاملات الاستعلام (للمقارنة الرقمية) |
| `all` | جميع الحقول أعلاه مجتمعةً |

### مرجع العوامل

تُحدِّد قيمة `operator` كيفية مطابقة `value` مع الحقل المفحوص:

| العامل | الوصف | تنسيق القيمة |
|----------|-------------|--------------|
| `regex` | تعبير نمطي متوافق مع PCRE | نمط Regex |
| `contains` | الحقل يحتوي على السلسلة الحرفية | سلسلة حرفية |
| `equals` | الحقل يساوي القيمة تماماً (حساس لحالة الأحرف) | سلسلة حرفية |
| `not_in` | قيمة الحقل ليست في القائمة | قائمة مفصولة بفواصل |
| `gt` | قيمة الحقل (رقمية) أكبر من | سلسلة رقمية |
| `lt` | قيمة الحقل (رقمية) أصغر من | سلسلة رقمية |
| `ge` | قيمة الحقل (رقمية) أكبر من أو تساوي | سلسلة رقمية |
| `le` | قيمة الحقل (رقمية) أصغر من أو تساوي | سلسلة رقمية |
| `detect_sqli` | كشف حقن SQL عبر libinjection | `"true"` أو `""` |
| `detect_xss` | كشف XSS عبر libinjection | `"true"` أو `""` |
| `pm_from_file` | مطابقة عبارات مع ملف قائمة كلمات | اسم ملف في `owasp-crs/data/` |
| `pm` | مطابقة عبارات مع قائمة مضمَّنة | عبارات مفصولة بفواصل |

### مرجع الإجراءات

تُحدِّد قيمة `action` ما يحدث عند تطابق القاعدة:

| الإجراء | الوصف |
|--------|-------------|
| `block` | رفض الطلب باستجابة 403 Forbidden |
| `log` | السماح بالطلب لكن تسجيل التطابق (وضع المراقبة) |
| `allow` | السماح صراحةً بالطلب (يتجاوز القواعد الأخرى) |
| `deny` | اسم بديل لـ `block` |
| `redirect` | إعادة توجيه الطلب (إعداد خاص بالمحرك) |
| `drop` | إسقاط الاتصال بصمت |

::: tip
ابدأ القواعد الجديدة بـ `action: log` لمراقبة النتائج الإيجابية الخاطئة قبل التبديل إلى `action: block`.
:::

### اتفاقية مساحة الاسم للمعرِّفات

يجب أن تتبع معرِّفات القواعد اتفاقية البادئة المعتمدة:

| الدليل | بادئة المعرِّف | مثال |
|-----------|-----------|---------|
| `owasp-crs/` | `CRS-<number>` | `CRS-942100` |
| `modsecurity/` | `MODSEC-<CATEGORY>-<NNN>` | `MODSEC-IP-001` |
| `cve-patches/` | `CVE-<YEAR>-<SHORT>-<NNN>` | `CVE-2021-LOG4J-001` |
| `custom/` | `CUSTOM-<CATEGORY>-<NNN>` | `CUSTOM-API-001` |

### مثال كامل

```yaml
version: "1.0"
description: "Application-specific access control rules"
source: "custom"
license: "Apache-2.0"

rules:
  - id: "CUSTOM-API-001"
    name: "Block access to internal admin API"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/internal/"
    action: "block"
    tags: ["custom", "access-control"]

  - id: "CUSTOM-BOT-001"
    name: "Log suspicious automated tool user-agents"
    category: "scanner"
    severity: "medium"
    paranoia: 2
    field: "user_agent"
    operator: "regex"
    value: "(?i)(masscan|zgrab|python-requests/|go-http-client)"
    action: "log"
    tags: ["custom", "bot", "scanner"]

  - id: "CUSTOM-RATE-001"
    name: "Block requests with excessive query parameters"
    category: "dos"
    severity: "medium"
    paranoia: 1
    field: "query_arg_count"
    operator: "gt"
    value: "50"
    action: "block"
    tags: ["custom", "dos"]
```

### التحقق من القواعد

تحقق من ملفات قواعدك قبل النشر:

```bash
# التحقق من جميع القواعد
python rules/tools/validate.py rules/

# التحقق من ملف محدد
python rules/tools/validate.py rules/custom/myapp.yaml
```

يتحقق أداة التحقق من:
- وجود الحقول المطلوبة
- عدم تكرار معرِّفات القواعد عبر جميع الملفات
- صحة قيم الخطورة والإجراءات
- أن مستويات الذعر في النطاق 1-4
- أن التعابير النمطية تُجمَّع بشكل صحيح
- عدم استخدام العوامل الرقمية مع قيم سلسلة نصية

### الخطوات التالية

- [القواعد المدمجة](#builtin-rules) -- استكشاف قواعد OWASP CRS وتصحيحات CVE
- [القواعد المخصصة](#custom-rules) -- كتابة قواعدك الخاصة خطوة بخطوة
- [نظرة عامة على محرك القواعد](/ar/waf/rules/) -- كيف يُعالج خط الأنابيب القواعد

---

## القواعد المدمجة {#builtin-rules}

يُشحن WAF مع 398 قاعدة مبنية مسبقاً عبر ثلاث فئات، بالإضافة إلى أكثر من 10 أدوات كشف مُجمَّعة في الملف الثنائي. معاً توفر تغطية شاملة لـ OWASP Top 10 وثغرات CVE المعروفة.

### مجموعة القواعد الأساسية لـ OWASP (310 قاعدة)

قواعد OWASP CRS مُحوَّلة من [مجموعة القواعد الأساسية لـ OWASP ModSecurity الإصدار 4](https://github.com/coreruleset/coreruleset) إلى تنسيق YAML الأصلي لـ WAF. تغطي أكثر ناقلات هجمات الويب شيوعاً:

| الملف | معرِّفات CRS | القواعد | الفئة |
|------|---------|-------|----------|
| `sqli.yaml` | 942xxx | ~87 | حقن SQL |
| `xss.yaml` | 941xxx | ~41 | البرمجة النصية عبر المواقع |
| `rce.yaml` | 932xxx | ~30 | تنفيذ الأوامر عن بُعد |
| `lfi.yaml` | 930xxx | ~20 | تضمين الملفات المحلية |
| `rfi.yaml` | 931xxx | ~12 | تضمين الملفات البعيدة |
| `php-injection.yaml` | 933xxx | ~18 | حقن PHP |
| `java-injection.yaml` | 944xxx | ~15 | حقن Java / Expression Language |
| `generic-attack.yaml` | 934xxx | ~12 | Node.js وSSI وتقسيم HTTP |
| `scanner-detection.yaml` | 913xxx | ~10 | كشف وكيل المستخدم للماسح الأمني |
| `protocol-enforcement.yaml` | 920xxx | ~15 | امتثال بروتوكول HTTP |
| `protocol-attack.yaml` | 921xxx | ~10 | تهريب الطلبات وحقن CRLF |
| `multipart-attack.yaml` | 922xxx | ~8 | تجاوز متعدد الأجزاء |
| `method-enforcement.yaml` | 911xxx | ~5 | قائمة سماح أساليب HTTP |
| `session-fixation.yaml` | 943xxx | ~6 | تثبيت الجلسة |
| `web-shells.yaml` | 955xxx | ~8 | كشف قشور الويب |
| `response-*.yaml` | 950-956xxx | ~13 | فحص الاستجابة |

#### ملفات بيانات قائمة الكلمات

تستخدم قواعد OWASP CRS مطابقة العبارات (`pm_from_file`) مع أكثر من 20 ملف قائمة كلمات مخزَّن في `rules/owasp-crs/data/`:

- `scanners-user-agents.data` -- سلاسل وكيل مستخدم الماسح المعروفة
- `lfi-os-files.data` -- مسارات ملفات نظام التشغيل الحساسة
- `sql-errors.data` -- أنماط رسائل أخطاء قواعد البيانات
- والمزيد

### قواعد مجتمع ModSecurity (46 قاعدة)

قواعد مصنوعة يدوياً لفئات التهديدات غير المغطاة بالكامل في OWASP CRS:

| الملف | القواعد | الفئة |
|------|-------|----------|
| `ip-reputation.yaml` | ~15 | كشف IP للروبوتات والماسحات والوكلاء |
| `dos-protection.yaml` | ~12 | أنماط DoS والطلبات غير الطبيعية |
| `data-leakage.yaml` | ~10 | كشف تسريب المعلومات الشخصية وبيانات الاعتماد |
| `response-checks.yaml` | ~9 | فحص جسم الاستجابة |

### تصحيحات CVE الافتراضية (39 قاعدة)

قواعد كشف مستهدفة لثغرات CVE عالية الأثر. تعمل كتصحيحات افتراضية تحجب محاولات الاستغلال قبل وصولها إلى التطبيقات الضعيفة:

| الملف | CVE(s) | الوصف |
|------|--------|-------------|
| `2021-log4shell.yaml` | CVE-2021-44228، CVE-2021-45046 | RCE في Apache Log4j عبر بحث JNDI |
| `2022-spring4shell.yaml` | CVE-2022-22965، CVE-2022-22963 | RCE في Spring Framework |
| `2022-text4shell.yaml` | CVE-2022-42889 | RCE في Apache Commons Text |
| `2023-moveit.yaml` | CVE-2023-34362، CVE-2023-36934 | حقن SQL في MOVEit Transfer |
| `2024-xz-backdoor.yaml` | CVE-2024-3094 | كشف باب خلفي في XZ Utils |
| `2024-recent.yaml` | متعددة | CVEs بارزة في 2024 |
| `2025-recent.yaml` | متعددة | CVEs بارزة في 2025 |

::: tip
قواعد تصحيح CVE مُضبوطة على مستوى الذعر 1 افتراضياً، مما يعني أنها نشطة في جميع الإعدادات. لديها معدلات نتائج إيجابية خاطئة منخفضة جداً لأنها تستهدف حمولات استغلال محددة.
:::

### أدوات الكشف المدمجة

بالإضافة إلى قواعد YAML، يتضمن WAF أدوات كشف مُجمَّعة في الملف الثنائي. تعمل في مراحل مخصصة من خط أنابيب الكشف:

| المرحلة | أداة الكشف | الوصف |
|-------|---------|-------------|
| 1-4 | قائمة السماح/الحظر بالـ IP | تصفية IP المستندة إلى CIDR |
| 5 | محدِّد معدل CC/DDoS | تحديد معدل بنافذة منزلقة لكل IP |
| 6 | كشف الماسحات | بصمات ماسح الثغرات (Nmap وNikto وغيرها) |
| 7 | كشف الروبوتات | الروبوتات الضارة وزاحفات الذكاء الاصطناعي والمتصفحات بلا رأس |
| 8 | حقن SQL | libinjection + أنماط regex |
| 9 | XSS | libinjection + أنماط regex |
| 10 | تنفيذ الأوامر / حقن الأوامر | أنماط حقن أوامر نظام التشغيل |
| 11 | تجاوز الدليل | كشف تجاوز المسار (`../`) |
| 14 | البيانات الحساسة | كشف PII/بيانات الاعتماد بـ Aho-Corasick متعدد الأنماط |
| 15 | منع الارتباط الساخن | التحقق المستند إلى Referer لكل مضيف |
| 16 | CrowdSec | قرارات Bouncer + فحص AppSec |

### تحديث القواعد

يمكن مزامنة القواعد من مصادر المنبع باستخدام الأدوات المضمَّنة:

```bash
# التحقق من وجود تحديثات
python rules/tools/sync.py --check

# مزامنة OWASP CRS مع إصدار محدد
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/ --tag v4.10.0

# المزامنة مع الأحدث
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/

# إعادة التحميل الساخنة بعد التحديث
prx-waf rules reload
```

### إحصاءات القواعد

اعرض إحصاءات القواعد الحالية عبر CLI:

```bash
prx-waf rules stats
```

مثال على المخرجات:

```
Rule Statistics
===============
  OWASP CRS:    310 rules (21 files)
  ModSecurity:   46 rules (4 files)
  CVE Patches:   39 rules (7 files)
  Custom:         3 rules (1 file)
  ─────────────────────────
  Total:        398 rules (33 files)

  Enabled:      395
  Disabled:       3
  Paranoia 1:   280
  Paranoia 2:    78
  Paranoia 3:    30
  Paranoia 4:    10
```

### الخطوات التالية

- [القواعد المخصصة](#custom-rules) -- كتابة قواعدك الخاصة
- [بنية YAML](#yaml-syntax) -- مرجع مخطط القاعدة الكامل
- [نظرة عامة على محرك القواعد](/ar/waf/rules/) -- كيف يُقيِّم خط الأنابيب القواعد

---

## القواعد المخصصة {#custom-rules}

يُسهِّل WAF كتابة قواعد كشف مخصصة مصمَّمة لتطبيقك المحدد. تُكتب القواعد المخصصة بـ YAML وتُوضع في دليل `rules/custom/`.

### البدء

1. أنشئ ملف YAML جديداً في `rules/custom/`:

```bash
cp rules/custom/example.yaml rules/custom/myapp.yaml
```

2. حرِّر الملف متبعاً [مخطط قاعدة YAML](#yaml-syntax).

3. تحقق قبل النشر:

```bash
python rules/tools/validate.py rules/custom/myapp.yaml
```

4. تُعاد القواعد تلقائياً، أو شغِّل إعادة التحميل يدوياً:

```bash
prx-waf rules reload
```

### مثال: حجب الوصول إلى المسارات الداخلية

منع الوصول الخارجي إلى نقاط نهاية API الداخلية:

```yaml
version: "1.0"
description: "Block access to internal paths"

rules:
  - id: "CUSTOM-ACCESS-001"
    name: "Block internal API endpoints"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/(internal|_debug|_profiler|actuator)/"
    action: "block"
    tags: ["custom", "access-control"]
```

### مثال: كشف وكلاء المستخدم المشبوهة

تسجيل الطلبات من الأدوات الآلية للمراقبة:

```yaml
  - id: "CUSTOM-BOT-001"
    name: "Log suspicious automated tool user-agents"
    category: "scanner"
    severity: "medium"
    paranoia: 2
    field: "user_agent"
    operator: "regex"
    value: "(?i)(masscan|zgrab|python-requests/|go-http-client|curl/)"
    action: "log"
    tags: ["custom", "bot", "scanner"]
```

### مثال: تحديد المعدل بمعاملات الاستعلام

حجب الطلبات ذات عدد مفرط من معاملات الاستعلام (شائعة في هجمات DoS):

```yaml
  - id: "CUSTOM-DOS-001"
    name: "Block excessive query parameters"
    category: "dos"
    severity: "medium"
    paranoia: 1
    field: "query_arg_count"
    operator: "gt"
    value: "50"
    action: "block"
    tags: ["custom", "dos"]
```

### مثال: حجب امتدادات ملفات محددة

منع الوصول إلى ملفات النسخ الاحتياطية أو الإعداد:

```yaml
  - id: "CUSTOM-FILE-001"
    name: "Block access to backup and config files"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)\\.(bak|backup|old|orig|sql|tar|gz|zip|7z|rar|conf|env|ini|log)$"
    action: "block"
    tags: ["custom", "access-control", "file-extension"]
```

### مثال: كشف حشو بيانات الاعتماد

كشف محاولات تسجيل الدخول المتكررة السريعة (مفيد بجانب محدِّد المعدل المدمج):

```yaml
  - id: "CUSTOM-AUTH-001"
    name: "Log login endpoint access for monitoring"
    category: "access-control"
    severity: "low"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/(api/)?(login|signin|authenticate|auth/token)"
    action: "log"
    tags: ["custom", "authentication", "monitoring"]
```

### مثال: تصحيح CVE الافتراضي

إنشاء تصحيح افتراضي سريع لثغرة محددة:

```yaml
  - id: "CUSTOM-CVE-001"
    name: "Virtual patch for MyApp RCE (CVE-2026-XXXXX)"
    category: "rce"
    severity: "critical"
    paranoia: 1
    field: "body"
    operator: "regex"
    value: "(?i)\\$\\{jndi:(ldap|rmi|dns)://[^}]+\\}"
    action: "block"
    tags: ["custom", "cve", "rce"]
    reference: "https://nvd.nist.gov/vuln/detail/CVE-2026-XXXXX"
```

### استخدام نصوص Rhai للمنطق المعقد

للقواعد التي تتطلب أكثر من مجرد مطابقة أنماط، يدعم WAF نصوص Rhai في المرحلة 12:

```rhai
// rules/custom/scripts/geo-block.rhai
// Block requests from specific countries during maintenance
fn check(ctx) {
    let path = ctx.path;
    let country = ctx.geo_country;

    if path.starts_with("/maintenance") && country != "US" {
        return block("Maintenance mode: US-only access");
    }

    allow()
}
```

::: info
تعمل نصوص Rhai في بيئة محاطة. لا يمكنها الوصول إلى نظام الملفات أو الشبكة أو أي موارد نظام خارج سياق الطلب.
:::

### أفضل الممارسات

1. **ابدأ بـ `action: log`** -- راقب قبل الحجب للكشف المبكر عن النتائج الإيجابية الخاطئة.

2. **استخدم مراسي regex محددة** -- استخدم `^` و`$` لمنع التطابقات الجزئية التي تسبب نتائج إيجابية خاطئة.

3. **اضبط مستويات الذعر المناسبة** -- إذا كانت القاعدة قد تتطابق مع الحركة الشرعية، اضبط مستوى الذعر على 2 أو 3 بدلاً من الحجب في المستوى 1.

4. **استخدم المجموعات غير الالتقاطية** -- استخدم `(?:...)` بدلاً من `(...)` للوضوح والأداء.

5. **أضف وسوماً وصفية** -- تظهر الوسوم في واجهة المستخدم الإدارية وتساعد في تصفية أحداث الأمن.

6. **أضِف مراجع** -- أضِف URL لـ `reference` يربط بـ CVE ذات الصلة أو مقالة OWASP أو التوثيق الداخلي.

7. **اختبر التعبيرات النمطية** -- تحقق من أنماط regex قبل النشر:

```bash
python3 -c "import re; re.compile('your_pattern')"
```

8. **تحقق قبل النشر** -- شغِّل دائماً أداة التحقق:

```bash
python rules/tools/validate.py rules/custom/
```

### الاستيراد عبر CLI

يمكنك أيضاً استيراد القواعد من الملفات أو URLs باستخدام CLI:

```bash
# الاستيراد من ملف محلي
prx-waf rules import /path/to/rules.yaml

# الاستيراد من URL
prx-waf rules import https://example.com/rules/custom.yaml

# التحقق من ملف قاعدة
prx-waf rules validate /path/to/rules.yaml
```

### استيراد قواعد ModSecurity

تحويل قواعد ModSecurity الموجودة بصيغة `.conf` إلى تنسيق YAML لـ WAF:

```bash
python rules/tools/modsec2yaml.py input.conf output.yaml
```

::: warning
يدعم مُحوِّل ModSecurity مجموعة فرعية أساسية من توجيهات SecRule (ARGS وREQUEST_HEADERS وREQUEST_URI وREQUEST_BODY). قواعد ModSecurity المعقدة مع الربط أو نصوص Lua غير مدعومة وتحتاج إلى إعادة كتابة يدوية.
:::

### الخطوات التالية

- [بنية YAML](#yaml-syntax) -- مرجع مخطط القاعدة الكامل
- [القواعد المدمجة](#builtin-rules) -- مراجعة القواعد الموجودة قبل كتابة قواعد جديدة
- [نظرة عامة على محرك القواعد](/ar/waf/rules/) -- فهم كيفية تقييم القواعد في خط الأنابيب
