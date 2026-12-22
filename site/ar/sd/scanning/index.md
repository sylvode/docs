---
title: الفحص
---

# الفحص

---

## فحص الملفات والأدلة {#file-scan}

أمر `sd scan` هو الطريقة الأساسية للتحقق من الملفات والأدلة بحثاً عن البرامج الضارة. يمرر كل ملف من خلال خط أنابيب الكشف متعدد الطبقات -- مطابقة الهاش وقواعد YARA والتحليل الاكتشافي -- ويبلغ عن حكم لكل ملف.

### الاستخدام الأساسي

فحص ملف واحد:

```bash
sd scan /path/to/file
```

فحص دليل (غير متكرر بشكل افتراضي):

```bash
sd scan /home/user/downloads
```

فحص دليل وجميع الأدلة الفرعية:

```bash
sd scan /home --recursive
```

### خيارات الأمر

| الخيار | المختصر | الافتراضي | الوصف |
|--------|-------|---------|-------------|
| `--recursive` | `-r` | إيقاف | التكرار في الأدلة الفرعية |
| `--json` | `-j` | إيقاف | مخرجات النتائج بتنسيق JSON |
| `--threads` | `-t` | أنوية المعالج | عدد خيوط الفحص المتوازية |
| `--auto-quarantine` | `-q` | إيقاف | عزل التهديدات المكتشفة تلقائياً |
| `--remediate` | | إيقاف | محاولة المعالجة التلقائية (حذف/عزل استناداً إلى السياسة) |
| `--exclude` | `-e` | لا شيء | نمط glob لاستبعاد الملفات أو الأدلة |
| `--report` | | لا شيء | كتابة تقرير الفحص إلى مسار ملف |
| `--max-size-mb` | | 100 | تخطي الملفات الأكبر من هذا الحجم بالميغابايت |
| `--no-yara` | | إيقاف | تخطي فحص قواعد YARA |
| `--no-heuristics` | | إيقاف | تخطي التحليل الاكتشافي |
| `--min-severity` | | `suspicious` | الحد الأدنى للخطورة للإبلاغ (`suspicious` أو `malicious`) |

### تدفق الكشف

عندما يعالج `sd scan` ملفاً، يمر عبر خط أنابيب الكشف بالترتيب:

```
ملف → كشف الرقم السحري → تحديد نوع الملف
  │
  ├─ الطبقة 1: بحث هاش SHA-256 (LMDB)
  │   تطابق → MALICIOUS (فوري، ~1μs لكل ملف)
  │
  ├─ الطبقة 2: فحص قواعد YARA-X (أكثر من 38,800 قاعدة)
  │   تطابق → MALICIOUS مع اسم القاعدة
  │
  ├─ الطبقة 3: التحليل الاكتشافي (مدرك لنوع الملف)
  │   نتيجة ≥ 60 → MALICIOUS
  │   نتيجة 30-59 → SUSPICIOUS
  │   نتيجة < 30 → CLEAN
  │
  └─ تجميع النتائج → أعلى خطورة تفوز
```

يعمل خط الأنابيب بدائرة قصر: إذا وُجد تطابق هاش، يُتجاوز تحليل YARA والاستدلاليات لذلك الملف. هذا يجعل فحص الأدلة الكبيرة سريعاً -- معظم الملفات النظيفة تُحَل في طبقة الهاش في ميكروثوانٍ.

### تنسيقات المخرجات

#### قابل للقراءة البشرية (الافتراضي)

```bash
sd scan /home/user/downloads --recursive
```

```
SD Scan Report
==================
Scanned: 3,421 files (1.2 GB)
Skipped: 14 files (exceeded max size)
Threats: 3 (2 malicious, 1 suspicious)

  [MALICIOUS] /home/user/downloads/invoice.exe
    Layer:   Hash match (SHA-256)
    Source:  MalwareBazaar
    Family:  Emotet
    SHA-256: e3b0c44298fc1c149afbf4c8996fb924...

  [MALICIOUS] /home/user/downloads/patch.scr
    Layer:   YARA rule
    Rule:    win_ransomware_lockbit3
    Source:  ReversingLabs

  [SUSPICIOUS] /home/user/downloads/updater.bin
    Layer:   Heuristic analysis
    Score:   42/100
    Findings:
      - High section entropy: 7.91 (packed)
      - Suspicious API imports: VirtualAllocEx, WriteProcessMemory
      - Non-standard PE timestamp

Duration: 5.8s (589 files/s)
```

#### مخرجات JSON

```bash
sd scan /path --recursive --json
```

```json
{
  "scan_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "timestamp": "2026-03-21T14:30:00Z",
  "files_scanned": 3421,
  "files_skipped": 14,
  "total_bytes": 1288490188,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
      "md5": "d41d8cd98f00b204e9800998ecf8427e"
    }
  ],
  "duration_ms": 5800,
  "throughput_files_per_sec": 589
}
```

#### ملف التقرير

كتابة النتائج إلى ملف للأرشفة:

```bash
sd scan /srv/web --recursive --report /var/log/sd/scan-report.json
```

### أنماط الاستثناء

استخدم `--exclude` لتخطي الملفات أو الأدلة المطابقة لأنماط glob. يمكن تحديد أنماط متعددة:

```bash
sd scan /home --recursive \
  --exclude "*.log" \
  --exclude "node_modules/**" \
  --exclude ".git/**" \
  --exclude "/home/user/VMs/**"
```

::: tip الأداء
استبعاد الأدلة الكبيرة مثل `node_modules` و`.git` وصور الأجهزة الافتراضية يحسن سرعة الفحص بشكل كبير.
:::

### العزل التلقائي

يُنقل علم `--auto-quarantine` التهديدات المكتشفة إلى قبو العزل أثناء الفحص:

```bash
sd scan /tmp --recursive --auto-quarantine
```

```
[MALICIOUS] /tmp/dropper.exe → Quarantined (QR-20260321-007)
```

الملفات المعزولة مشفرة بـ AES-256 ومخزنة في `~/.local/share/sd/quarantine/`. لا يمكن تنفيذها عن طريق الخطأ. انظر [توثيق العزل](/ar/sd/quarantine/) للتفاصيل.

### سيناريوهات مثال

#### فحص خط CI/CD

فحص مخرجات البناء قبل النشر:

```bash
sd scan ./dist --recursive --json --min-severity suspicious
```

استخدم رمز الخروج للأتمتة: `0` = نظيف، `1` = تهديدات موجودة، `2` = خطأ في الفحص.

#### فحص خادم الويب اليومي

جدولة فحص ليلي لأدلة الويب المُتاحة:

```bash
sd scan /var/www /srv/uploads --recursive \
  --auto-quarantine \
  --report /var/log/sd/daily-$(date +%Y%m%d).json \
  --exclude "*.log"
```

#### التحقيق الجنائي

فحص صورة قرص مثبتة للقراءة فقط:

```bash
sudo mount -o ro /dev/sdb1 /mnt/evidence
sd scan /mnt/evidence --recursive --json --threads 1 --max-size-mb 500
```

::: warning الفحوصات الكبيرة
عند فحص ملايين الملفات، استخدم `--threads` للتحكم في استخدام الموارد و`--max-size-mb` لتخطي الملفات الكبيرة جداً التي قد تُبطئ الفحص.
:::

#### فحص سريع للدليل الرئيسي

فحص سريع لمواقع التهديدات الشائعة:

```bash
sd scan ~/Downloads ~/Desktop /tmp --recursive
```

### ضبط الأداء

| الملفات | الوقت التقريبي | ملاحظات |
|-------|-------------------|-------|
| 1,000 | < 1 ثانية | طبقة الهاش تحل معظم الملفات |
| 10,000 | 2-5 ثوانٍ | قواعد YARA تضيف ~0.3 مللي ثانية لكل ملف |
| 100,000 | 20-60 ثانية | يعتمد على أحجام الملفات وأنواعها |
| 1,000,000+ | 5-15 دقيقة | استخدم `--threads` و`--exclude` |

عوامل تؤثر على سرعة الفحص:

- **إدخال/إخراج القرص** -- SSD أسرع 5-10x من HDD للقراءات العشوائية
- **توزيع حجم الملفات** -- الملفات الصغيرة الكثيرة أسرع من الملفات الكبيرة القليلة
- **طبقات الكشف** -- الفحوصات المستندة إلى الهاش فقط (`--no-yara --no-heuristics`) هي الأسرع
- **عدد الخيوط** -- المزيد من الخيوط تساعد على الأنظمة متعددة الأنوية مع تخزين سريع

### الخطوات التالية

- [فحص الذاكرة](#memory-scan) -- فحص ذاكرة العملية الجارية
- [كشف Rootkit](#rootkit) -- التحقق من التهديدات على مستوى النواة
- [فحص USB](#usb-scan) -- فحص الوسائط القابلة للإزالة
- [محرك الكشف](/ar/sd/detection/) -- كيف تعمل كل طبقة كشف

---

## فحص ذاكرة العملية {#memory-scan}

يفحص أمر `sd scan-memory` ذاكرة العمليات الجارية للكشف عن البرامج الضارة الخالية من الملفات والـ shellcode المُحقَّن والتهديدات الموجودة في الذاكرة التي لا تلمس القرص أبداً. هذا ضروري لالتقاط التهديدات المتقدمة التي تتهرب من الفحص التقليدي المستند إلى الملفات.

::: warning المتطلبات
- **صلاحيات الجذر مطلوبة** -- فحص الذاكرة يقرأ `/proc/<pid>/mem`، وهو يتطلب root أو `CAP_SYS_PTRACE`.
- **لينكس فقط** -- فحص ذاكرة العملية مدعوم حالياً على لينكس. دعم ماك أو إس مخطط له.
:::

### كيف يعمل

يقرأ فحص ذاكرة العملية تخطيطات الذاكرة الافتراضية للعملية الجارية ويطبق نفس خط أنابيب الكشف المستخدم لفحص الملفات:

1. **تعداد مناطق الذاكرة** -- تحليل `/proc/<pid>/maps` للعثور على مقاطع الذاكرة القابلة للقراءة (heap، stack، تخصيصات مجهولة، الملفات المرتبطة).
2. **قراءة محتويات الذاكرة** -- قراءة كل منطقة من `/proc/<pid>/mem`.
3. **فحص قواعد YARA** -- تطبيق قواعد YARA للذاكرة المحسَّنة للكشف عن أنماط shellcode والـ DLL المُحقَّنة وتوقيعات البرامج الضارة المعروفة في الذاكرة.
4. **تحليل الأنماط** -- التحقق من الأنماط المشبوهة مثل مناطق ذاكرة RWX ورؤوس PE في التخصيصات غير المرتبطة بملف وحمولات استغلال معروفة.

### الاستخدام الأساسي

فحص جميع العمليات الجارية:

```bash
sudo sd scan-memory
```

فحص عملية محددة بـ PID:

```bash
sudo sd scan-memory --pid 1234
```

فحص عمليات محددة متعددة:

```bash
sudo sd scan-memory --pid 1234 --pid 5678 --pid 9012
```

### خيارات الأمر

| الخيار | المختصر | الافتراضي | الوصف |
|--------|-------|---------|-------------|
| `--pid` | `-p` | الكل | فحص معرف العملية المحدد فقط (قابل للتكرار) |
| `--json` | `-j` | إيقاف | مخرجات النتائج بتنسيق JSON |
| `--exclude-pid` | | لا شيء | استبعاد PIDs محددة من الفحص |
| `--exclude-user` | | لا شيء | استبعاد العمليات المملوكة لمستخدم محدد |
| `--min-region-size` | | 4096 | الحد الأدنى لحجم منطقة الذاكرة للفحص (بايت) |
| `--skip-mapped-files` | | إيقاف | تخطي مناطق الذاكرة المرتبطة بملف |

### مثال على المخرجات

```bash
sudo sd scan-memory
```

```
SD Memory Scan Report
=========================
Processes scanned: 142
Memory regions scanned: 8,451
Total memory scanned: 4.2 GB

  [MALICIOUS] PID 3847 (svchost)
    Region:  0x7f4a00000000-0x7f4a00040000 (anon, RWX)
    Match:   YARA rule: memory_cobalt_strike_beacon
    Details: CobaltStrike Beacon shellcode detected in anonymous RWX mapping

  [SUSPICIOUS] PID 12045 (python3)
    Region:  0x7f8b10000000-0x7f8b10010000 (anon, RWX)
    Match:   Pattern analysis
    Details: Executable code in anonymous RWX region, possible shellcode injection

Duration: 12.4s
```

#### مخرجات JSON

```bash
sudo sd scan-memory --pid 3847 --json
```

```json
{
  "scan_type": "memory",
  "timestamp": "2026-03-21T15:00:00Z",
  "processes_scanned": 1,
  "regions_scanned": 64,
  "threats": [
    {
      "pid": 3847,
      "process_name": "svchost",
      "region_start": "0x7f4a00000000",
      "region_end": "0x7f4a00040000",
      "region_perms": "rwx",
      "region_type": "anonymous",
      "verdict": "malicious",
      "rule": "memory_cobalt_strike_beacon",
      "description": "CobaltStrike Beacon shellcode detected"
    }
  ]
}
```

### حالات الاستخدام

#### الاستجابة للحوادث

أثناء تحقيق نشط، افحص جميع العمليات للعثور على الخدمات المخترقة:

```bash
sudo sd scan-memory --json > /evidence/memory-scan-$(date +%s).json
```

#### كشف البرامج الضارة الخالية من الملفات

تنفذ البرامج الضارة الحديثة كلياً في الذاكرة دون الكتابة على القرص. التقنيات الشائعة تشمل:

- **حقن العملية** -- تُحقن البرامج الضارة كوداً في العمليات المشروعة باستخدام `ptrace` أو كتابات `/proc/pid/mem`
- **تحميل DLL الانعكاسي** -- يُحمَّل DLL من الذاكرة دون لمس نظام الملفات
- **تنفيذ Shellcode** -- يُخصَّص shellcode خام في ذاكرة RWX ويُنفَّذ مباشرةً

يكشف `sd scan-memory` هذه الأنماط بالبحث عن:

| المؤشر | الوصف |
|-----------|-------------|
| تخصيصات RWX مجهولة | كود قابل للتنفيذ في ذاكرة غير مرتبطة بملف |
| رؤوس PE في الذاكرة | هياكل Windows PE في ذاكرة عملية لينكس (حمولات متعددة المنصات) |
| توقيعات shellcode المعروفة | أنماط Metasploit وCobaltStrike وSliver beacon |
| مقاطع syscall مشبوهة | نقاط دخول syscall مربوطة أو مُرقَّعة |

#### فحص صحة الخادم

تشغيل فحوصات ذاكرة دورية على خوادم الإنتاج:

```bash
# إضافة إلى cron: فحص كل 6 ساعات
0 */6 * * * root /usr/local/bin/sd scan-memory --json --exclude-user nobody >> /var/log/sd/memory-scan.log 2>&1
```

::: tip تأثير الأداء
يقرأ فحص الذاكرة ذاكرة العملية وقد يزيد I/O بشكل مؤقت. على خوادم الإنتاج، فكّر في الفحص خلال فترات انخفاض حركة المرور أو استبعاد العمليات غير الحيوية.
:::

### القيود

- يقرأ فحص الذاكرة لقطة من ذاكرة العملية في وقت الفحص. قد تُنتج مناطق الذاكرة المتغيرة بسرعة نتائج غير مكتملة.
- لا تُفحص ذاكرة النواة بـ `scan-memory`. استخدم `sd check-rootkit` للكشف عن التهديدات على مستوى النواة.
- قد تتهرب الحمولات المُشوَّشة أو المشفرة بشدة في الذاكرة من قواعد YARA. توفر طبقة تحليل الأنماط آلية كشف ثانوية.

### الخطوات التالية

- [كشف Rootkit](#rootkit) -- كشف rootkit على مستوى النواة ومستوى المستخدم
- [فحص الملفات والأدلة](#file-scan) -- الفحص التقليدي المستند إلى الملفات
- [قواعد YARA](/ar/sd/detection/#yara-rules) -- فهم محرك القواعد المستخدم لفحص الذاكرة
- [محرك الكشف](/ar/sd/detection/) -- كيف تعمل جميع طبقات الكشف معاً

---

## كشف Rootkit {#rootkit}

يُجري أمر `sd check-rootkit` فحوصات عميقة لسلامة النظام للكشف عن rootkit على مستوى النواة ومستوى المستخدم. Rootkit من أخطر أنواع البرامج الضارة لأنها تُخفي وجودها عن أدوات النظام القياسية، مما يجعلها غير مرئية للماسحات التقليدية للملفات.

::: warning المتطلبات
- **صلاحيات الجذر مطلوبة** -- يقرأ كشف Rootkit هياكل بيانات النواة وداخليات النظام.
- **لينكس فقط** -- تعتمد هذه الميزة على `/proc` و`/sys` وواجهات النواة الخاصة بلينكس.
:::

### ما يكشفه

يتحقق SD من وجود rootkit عبر ناقلات متعددة:

#### فحوصات مستوى النواة

| الفحصة | الوصف |
|-------|-------------|
| وحدات النواة المخفية | مقارنة الوحدات المحملة من `/proc/modules` مقابل إدخالات `sysfs` للعثور على التناقضات |
| خطافات جدول استدعاءات النظام | التحقق من إدخالات جدول syscall مقابل رموز النواة المعروفة الجيدة |
| تناقضات `/proc` | كشف العمليات المخفية من `/proc` لكن المرئية عبر واجهات أخرى |
| التلاعب برموز النواة | التحقق من مؤشرات الدوال المعدلة في هياكل النواة الرئيسية |
| جدول واصف المقاطعات | التحقق من إدخالات IDT للتعديلات غير المتوقعة |

#### فحوصات مستوى المستخدم

| الفحصة | الوصف |
|-------|-------------|
| العمليات المخفية | المقارنة المتبادلة لنتائج `readdir(/proc)` مع تعداد PID بالقوة الغاشمة |
| حقن LD_PRELOAD | التحقق من المكتبات المشتركة الضارة المحملة عبر `LD_PRELOAD` أو `/etc/ld.so.preload` |
| استبدال الثنائيات | التحقق من سلامة الثنائيات الحيوية للنظام (`ls`، `ps`، `netstat`، `ss`، `lsof`) |
| الملفات المخفية | كشف الملفات المخفية باعتراض syscall `getdents` |
| إدخالات cron المشبوهة | فحص crontabs بحثاً عن الأوامر المُشوَّشة أو المُرمَّزة |
| التلاعب بخدمة systemd | التحقق من وحدات systemd غير المصرح بها أو المعدلة |
| الأبواب الخلفية SSH | البحث عن مفاتيح SSH غير مصرح بها وتعديلات `sshd_config` وثنائيات `sshd` مُغيَّرة |
| مستمعو الشبكة | تحديد مقابس الشبكة المخفية غير المُظهَرة بـ `ss`/`netstat` |

### الاستخدام الأساسي

تشغيل فحص rootkit كامل:

```bash
sudo sd check-rootkit
```

مثال على المخرجات:

```
SD Rootkit Check
====================
System: Linux 6.12.48 x86_64
Checks: 14 performed

Kernel Checks:
  [PASS] Kernel module list consistency
  [PASS] System call table integrity
  [PASS] /proc filesystem consistency
  [PASS] Kernel symbol verification
  [PASS] Interrupt descriptor table

Userspace Checks:
  [PASS] Hidden process detection
  [WARN] LD_PRELOAD check
    /etc/ld.so.preload exists with entry: /usr/lib/libfakeroot.so
  [PASS] Critical binary integrity
  [PASS] Hidden file detection
  [PASS] Cron entry audit
  [PASS] Systemd service audit
  [PASS] SSH configuration check
  [PASS] Network listener verification
  [PASS] /dev suspicious entries

Summary: 13 passed, 1 warning, 0 critical
```

### خيارات الأمر

| الخيار | المختصر | الافتراضي | الوصف |
|--------|-------|---------|-------------|
| `--json` | `-j` | إيقاف | مخرجات النتائج بتنسيق JSON |
| `--kernel-only` | | إيقاف | تشغيل فحوصات مستوى النواة فقط |
| `--userspace-only` | | إيقاف | تشغيل فحوصات مستوى المستخدم فقط |
| `--baseline` | | لا شيء | مسار ملف الخط الأساسي للمقارنة |
| `--save-baseline` | | لا شيء | حفظ الحالة الحالية كخط أساسي |

### مقارنة الخط الأساسي

للمراقبة المستمرة، أنشئ خطاً أساسياً لحالة النظام المعروفة الجيدة وقارن معه في الفحوصات المستقبلية:

```bash
# إنشاء خط أساسي على نظام معروف بأنه نظيف
sudo sd check-rootkit --save-baseline /etc/sd/rootkit-baseline.json

# الفحوصات المستقبلية تقارن مع الخط الأساسي
sudo sd check-rootkit --baseline /etc/sd/rootkit-baseline.json
```

يُسجّل الخط الأساسي قوائم وحدات النواة وهاشات جدول syscall وملخصات الثنائيات الحيوية وحالات مستمعي الشبكة. أي انحراف يُثير تنبيهاً.

### مخرجات JSON

```bash
sudo sd check-rootkit --json
```

```json
{
  "timestamp": "2026-03-21T16:00:00Z",
  "system": {
    "kernel": "6.12.48",
    "arch": "x86_64",
    "hostname": "web-server-01"
  },
  "checks": [
    {
      "name": "kernel_modules",
      "category": "kernel",
      "status": "pass",
      "details": "142 modules, all consistent"
    },
    {
      "name": "ld_preload",
      "category": "userspace",
      "status": "warning",
      "details": "/etc/ld.so.preload contains: /usr/lib/libfakeroot.so",
      "recommendation": "Verify this entry is expected. Remove if unauthorized."
    }
  ],
  "summary": {
    "total": 14,
    "passed": 13,
    "warnings": 1,
    "critical": 0
  }
}
```

### مثال: كشف Rootkit وحدة النواة

عندما يُخفي rootkit وحدة نواة، يكشف `sd check-rootkit` التناقض:

```
Kernel Checks:
  [CRITICAL] Kernel module list consistency
    Module found in /sys/module/ but missing from /proc/modules:
      - syskit (size: 45056, loaded at: 0xffffffffc0a00000)
    This is a strong indicator of a hidden kernel module rootkit.
    Recommendation: Boot from trusted media and investigate.
```

::: warning النتائج الحرجة
يجب التعامل مع نتيجة `CRITICAL` من فاحص rootkit بوصفها حادثة أمنية خطيرة. لا تحاول المعالجة على نظام يحتمل اختراقه. بدلاً من ذلك، عزل الجهاز والتحقق من الوسائط الموثوقة.
:::

### جدولة الفحوصات المنتظمة

أضف فحوصات rootkit إلى روتين مراقبتك:

```bash
# Cron: فحص كل 4 ساعات
0 */4 * * * root /usr/local/bin/sd check-rootkit --json >> /var/log/sd/rootkit-check.log 2>&1
```

### الخطوات التالية

- [فحص الذاكرة](#memory-scan) -- كشف التهديدات الموجودة في ذاكرة العمليات الجارية
- [فحص الملفات والأدلة](#file-scan) -- الفحص التقليدي المستند إلى الملفات
- [فحص USB](#usb-scan) -- فحص الوسائط القابلة للإزالة عند الاتصال
- [محرك الكشف](/ar/sd/detection/) -- نظرة عامة على جميع طبقات الكشف

---

## فحص أجهزة USB {#usb-scan}

يكشف أمر `sd scan-usb` عن أجهزة تخزين USB القابلة للإزالة المتصلة ويفحص محتوياتها بحثاً عن البرامج الضارة. هذا أمر بالغ الأهمية للبيئات التي تُعد فيها محركات USB ناقلاً شائعاً لتسليم البرامج الضارة، مثل الشبكات المعزولة عن الهواء ومحطات العمل المشتركة وأنظمة التحكم الصناعي.

### كيف يعمل

عند استدعائه، يُجري `sd scan-usb` الخطوات التالية:

1. **اكتشاف الجهاز** -- يُعدِّد الأجهزة الكتلية عبر `/sys/block/` ويحدد الأجهزة القابلة للإزالة (USB mass storage).
2. **كشف التثبيت** -- يتحقق مما إذا كان الجهاز مثبتاً بالفعل. إذا لم يكن، يمكنه تثبيته اختيارياً في وضع القراءة فقط في دليل مؤقت.
3. **الفحص الكامل** -- يُشغِّل خط أنابيب الكشف الكامل (مطابقة الهاش وقواعد YARA والتحليل الاكتشافي) على جميع الملفات على الجهاز.
4. **التقرير** -- يُنتج تقرير فحص مع أحكام لكل ملف.

::: tip التثبيت التلقائي
بشكل افتراضي، يفحص `sd scan-usb` الأجهزة المثبتة بالفعل. استخدم `--auto-mount` لتثبيت أجهزة USB غير المثبتة تلقائياً في وضع القراءة فقط للفحص.
:::

### الاستخدام الأساسي

فحص جميع أجهزة تخزين USB المتصلة:

```bash
sd scan-usb
```

مثال على المخرجات:

```
SD USB Scan
===============
Detected USB devices:
  /dev/sdb1 → /media/user/USB_DRIVE (vfat, 16 GB)

Scanning /media/user/USB_DRIVE...
Scanned: 847 files (2.1 GB)
Threats: 1

  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe
    Layer:   YARA rule
    Rule:    win_worm_usb_spreader
    Details: USB worm with autorun.inf exploitation

Duration: 4.2s
```

### خيارات الأمر

| الخيار | المختصر | الافتراضي | الوصف |
|--------|-------|---------|-------------|
| `--auto-quarantine` | `-q` | إيقاف | عزل التهديدات المكتشفة تلقائياً |
| `--auto-mount` | | إيقاف | تثبيت أجهزة USB غير المثبتة في وضع القراءة فقط |
| `--device` | `-d` | الكل | فحص جهاز محدد فقط (مثل `/dev/sdb1`) |
| `--json` | `-j` | إيقاف | مخرجات النتائج بتنسيق JSON |
| `--eject-after` | | إيقاف | إخراج الجهاز بأمان بعد الفحص |
| `--max-size-mb` | | 100 | تخطي الملفات الأكبر من هذا الحجم |

### العزل التلقائي

عزل التهديدات الموجودة على أجهزة USB تلقائياً:

```bash
sd scan-usb --auto-quarantine
```

```
Scanning /media/user/USB_DRIVE...
  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe → Quarantined (QR-20260321-012)
  [MALICIOUS] /media/user/USB_DRIVE/.hidden/payload.bin → Quarantined (QR-20260321-013)

Threats quarantined: 2
Safe to use: Review remaining files before opening.
```

::: warning مهم
عند استخدام `--auto-quarantine` مع فحص USB، تُنقل الملفات الضارة إلى قبو العزل المحلي على الجهاز المضيف، وليس حذفها من جهاز USB. تبقى الملفات الأصلية على USB ما لم تستخدم أيضاً `--remediate`.
:::

### فحص أجهزة محددة

إذا كانت أجهزة USB متعددة متصلة، افحص جهازاً محدداً:

```bash
sd scan-usb --device /dev/sdb1
```

سرد أجهزة USB المكتشفة بدون فحص:

```bash
sd scan-usb --list
```

```
Detected USB storage devices:
  1. /dev/sdb1  Kingston DataTraveler  16 GB  vfat  Mounted: /media/user/USB_DRIVE
  2. /dev/sdc1  SanDisk Ultra          64 GB  exfat Not mounted
```

### مخرجات JSON

```bash
sd scan-usb --json
```

```json
{
  "scan_type": "usb",
  "timestamp": "2026-03-21T17:00:00Z",
  "devices": [
    {
      "device": "/dev/sdb1",
      "label": "USB_DRIVE",
      "filesystem": "vfat",
      "size_gb": 16,
      "mount_point": "/media/user/USB_DRIVE",
      "files_scanned": 847,
      "threats": [
        {
          "path": "/media/user/USB_DRIVE/autorun.exe",
          "verdict": "malicious",
          "layer": "yara",
          "rule": "win_worm_usb_spreader"
        }
      ]
    }
  ]
}
```

### تهديدات USB الشائعة

تُستخدم أجهزة USB بشكل متكرر لتسليم الأنواع التالية من البرامج الضارة:

| نوع التهديد | الوصف | طبقة الكشف |
|-------------|-------------|-----------------|
| دودة autorun | استغلال `autorun.inf` للتنفيذ على ويندوز | قواعد YARA |
| محمّلات USB | ملفات قابلة للتنفيذ مُتنكِّرة (مثل `document.pdf.exe`) | الاستدلاليات + YARA |
| حمولات BadUSB | نصوص برمجية تستهدف هجمات محاكاة HID | تحليل الملفات |
| ناقلات برامج الفدية | حمولات مشفرة تُنشَّط عند النسخ | الهاش + YARA |
| أدوات استخراج البيانات | أدوات مصممة لجمع البيانات واستخراجها | التحليل الاكتشافي |

### التكامل مع المراقبة في الوقت الفعلي

يمكنك دمج فحص USB مع وحيد خدمة `sd monitor` لفحص أجهزة USB تلقائياً عند توصيلها:

```bash
sd monitor --watch-usb /home /tmp
```

يبدأ هذا شاشة الملفات في الوقت الفعلي ويضيف قدرة الفحص التلقائي لـ USB. عند اكتشاف جهاز USB جديد عبر udev، يُفحص تلقائياً.

::: tip وضع الكشك
للمحطات العامة أو محطات العمل المشتركة، ادمج `--watch-usb` مع `--auto-quarantine` لتحييد التهديدات من أجهزة USB تلقائياً بدون تدخل المستخدم.
:::

### الخطوات التالية

- [فحص الملفات والأدلة](#file-scan) -- مرجع كامل لـ `sd scan`
- [فحص الذاكرة](#memory-scan) -- فحص ذاكرة العملية الجارية
- [كشف Rootkit](#rootkit) -- التحقق من التهديدات على مستوى النظام
- [محرك الكشف](/ar/sd/detection/) -- كيف يعمل خط الأنابيب متعدد الطبقات
