---
title: الحماية في الوقت الفعلي
---

# الحماية في الوقت الفعلي

---

## مراقبة الملفات {#monitor}

يراقب الأمر `sd monitor` الدلائل بحثاً عن نشاط نظام الملفات ويفحص الملفات الجديدة أو المعدَّلة في الوقت الفعلي. هذه هي الطريقة الرئيسية لاكتشاف البرامج الضارة في اللحظة التي تصل فيها إلى القرص، قبل أن تتاح لها الفرصة للتنفيذ.

### الاستخدام

```bash
sd monitor [OPTIONS] [PATHS...]
```

إذا لم تُحدَّد مسارات، يراقب `sd monitor` دليل العمل الحالي.

### الخيارات

| العلم | المختصر | الافتراضي | الوصف |
|------|-------|---------|-------------|
| `--recursive` | `-r` | `true` | مراقبة الدلائل بشكل متكرر |
| `--block` | `-b` | `false` | حظر تنفيذ الملف حتى اكتمال الفحص (لينكس فقط) |
| `--daemon` | `-d` | `false` | التشغيل في الخلفية كعملية daemon |
| `--pid-file` | | | كتابة PID إلى الملف المحدد (يستلزم `--daemon`) |
| `--exclude` | `-e` | | أنماط glob للاستثناء (قابل للتكرار) |
| `--log-file` | | | كتابة مخرجات السجل إلى ملف بدلاً من stderr |
| `--auto-quarantine` | `-q` | `false` | عزل التهديدات المكتشفة تلقائياً |
| `--events` | | الكل | قائمة مفصولة بفواصل من الأحداث للمراقبة |
| `--json` | | `false` | مخرجات الأحداث بتنسيق JSON |

### آليات المنصة

يستخدم SD أكثر واجهات برمجة نظام الملفات فاعليةً المتاحة على كل منصة:

| المنصة | الواجهة البرمجية | القدرات |
|----------|-----|-------------|
| **لينكس** | fanotify (النواة 5.1+) | مراقبة على مستوى النظام، التحكم في إذن التنفيذ، تمرير واصف الملف |
| **لينكس (احتياطي)** | inotify | مراقبة لكل دليل، بدون دعم الحظر |
| **macOS** | FSEvents | مراقبة متكررة منخفضة الكمون، إعادة تشغيل الأحداث التاريخية |
| **ويندوز** | ReadDirectoryChangesW | مراقبة غير متزامنة لكل دليل مع منافذ الاكتمال |

::: tip
على لينكس، يتطلب `sd monitor` قدرة `CAP_SYS_ADMIN` (أو الجذر) لاستخدام fanotify. إذا لم تكن متاحة، يعود تلقائياً إلى inotify مع تحذير.
:::

### الأحداث المُراقَبة

الأحداث التالية لنظام الملفات تُشغِّل فحصاً:

| الحدث | الوصف | المنصات |
|-------|-------------|-----------|
| `Create` | يُنشأ ملف جديد | الكل |
| `Modify` | تُكتب محتويات الملف | الكل |
| `CloseWrite` | الملف مُغلَق بعد الكتابة (يتجنب الفحوصات الجزئية) | لينكس |
| `Delete` | حذف ملف | الكل |
| `Rename` | إعادة تسمية ملف أو نقله | الكل |
| `Open` | فتح ملف للقراءة | لينكس (fanotify) |
| `Execute` | على وشك تنفيذ ملف | لينكس (fanotify) |

فلترة الأحداث التي تُشغِّل الفحوصات باستخدام `--events`:

```bash
# الفحص فقط عند الملفات الجديدة والتعديلات
sd monitor --events Create,CloseWrite /home
```

### وضع الحظر

على لينكس مع fanotify، يُمكِّن `--block` وضع `FAN_OPEN_EXEC_PERM`. في هذا الوضع، تُوقِف النواة تنفيذ العملية حتى يُعيد SD حكمه:

```bash
sudo sd monitor --block /usr/local/bin /tmp
```

::: warning
يُضيف وضع الحظر زمن انتظار لكل إطلاق برنامج في المسارات المُراقَبة. استخدمه فقط في الدلائل عالية المخاطر مثل `/tmp` أو مجلدات التنزيل، وليس على مسارات النظام الواسعة مثل `/usr` أو `/lib`.
:::

عند اكتشاف تهديد في وضع الحظر:

1. يُرفض فتح الملف/تنفيذه من قِبل النواة
2. تُسجَّل الحدث مع حكم `BLOCKED`
3. إذا كان `--auto-quarantine` مُضبَّطاً، يُنقل الملف إلى قبو العزل

### وضع Daemon

استخدم `--daemon` لفصل الشاشة عن الطرفية:

```bash
sd monitor --daemon --pid-file /var/run/sd-monitor.pid /home /tmp /var/www
```

إيقاف الـ daemon بإرسال `SIGTERM`:

```bash
kill $(cat /var/run/sd-monitor.pid)
```

أو استخدم `sd daemon stop` إذا كان يعمل عبر مدير الـ daemon. انظر [الـ Daemon](#daemon) لمزيد من التفاصيل.

### أمثلة

```bash
# مراقبة دلائل home وtmp
sd monitor /home /tmp

# مراقبة مع عزل تلقائي
sd monitor --auto-quarantine /home/downloads

# وضع الحظر على لينكس لدليل حساس
sudo sd monitor --block --auto-quarantine /tmp

# استثناء مخرجات البناء وnode_modules
sd monitor -e "*.o" -e "node_modules/**" /home/dev/projects

# التشغيل كـ daemon مع تسجيل JSON
sd monitor --daemon --json --log-file /var/log/sd-monitor.json /home

# المراقبة مع أحداث محددة فقط
sd monitor --events Create,Modify,Rename /var/www
```

### مخرجات JSON

عند تمكين `--json`، كل حدث يُنتج سطر JSON واحداً:

```json
{
  "timestamp": "2026-03-21T10:15:32.456Z",
  "event": "CloseWrite",
  "path": "/tmp/payload.exe",
  "verdict": "malicious",
  "threat": "Win.Trojan.Agent-123456",
  "action": "quarantined",
  "scan_ms": 12
}
```

### الخطوات التالية

- [الـ Daemon](#daemon) -- تشغيل المراقبة كخدمة خلفية مُدارة
- [حماية برامج الفدية](#ransomware) -- الكشف السلوكي المتخصص لبرامج الفدية
- [إدارة العزل](/ar/sd/quarantine/) -- إدارة الملفات المعزولة
- [الاستجابة للتهديدات](/ar/sd/quarantine/#remediation) -- تهيئة سياسات الاستجابة التلقائية

---

## عملية Daemon {#daemon}

يبدأ الأمر `sd daemon` تشغيل SD كعملية خلفية طويلة الأمد تجمع بين مراقبة الملفات في الوقت الفعلي وتحديثات التوقيعات التلقائية. هذه هي الطريقة الموصى بها لتشغيل SD على الخوادم ومحطات العمل التي تحتاج إلى حماية مستمرة.

### الاستخدام

```bash
sd daemon [SUBCOMMAND] [OPTIONS]
```

#### الأوامر الفرعية

| الأمر الفرعي | الوصف |
|------------|-------------|
| `start` | بدء الـ daemon (الافتراضي إذا لم يُعطَ أمر فرعي) |
| `stop` | إيقاف الـ daemon الجاري |
| `restart` | إيقاف وإعادة تشغيل الـ daemon |
| `status` | عرض حالة الـ daemon وإحصاءاته |

### الخيارات (start)

| العلم | المختصر | الافتراضي | الوصف |
|------|-------|---------|-------------|
| `--watch` | `-w` | `/home,/tmp` | مسارات مفصولة بفواصل للمراقبة |
| `--update-hours` | `-u` | `6` | فترة تحديث التوقيعات التلقائية بالساعات |
| `--no-update` | | `false` | تعطيل تحديثات التوقيعات التلقائية |
| `--block` | `-b` | `false` | تمكين وضع الحظر (Linux fanotify) |
| `--auto-quarantine` | `-q` | `false` | عزل التهديدات تلقائياً |
| `--pid-file` | | `~/.sd/sd.pid` | موقع ملف PID |
| `--log-file` | | `~/.sd/daemon.log` | موقع ملف السجل |
| `--log-level` | `-l` | `info` | تفصيل السجل: `trace`, `debug`, `info`, `warn`, `error` |
| `--config` | `-c` | `~/.sd/config.toml` | مسار ملف الإعدادات |

### ما يُديره الـ Daemon

عند بدء التشغيل، يُطلق `sd daemon` نظامَيْن فرعيَّيْن:

1. **شاشة الملفات** -- يراقب المسارات المُهيَّأة لأحداث نظام الملفات ويفحص الملفات الجديدة أو المعدَّلة. يعادل تشغيل `sd monitor` بنفس المسارات.
2. **جدول التحديثات** -- يتحقق دورياً ويُنزِّل توقيعات التهديدات الجديدة (قواعد بيانات الهاش وقواعد YARA وموجات IOC). يعادل تشغيل `sd update` بالفترة الزمنية المُهيَّأة.

### المسارات المُراقَبة الافتراضية

عندما لا يُحدَّد `--watch`، يراقب الـ daemon:

| المنصة | المسارات الافتراضية |
|----------|--------------|
| لينكس | `/home`, `/tmp` |
| macOS | `/Users`, `/tmp`, `/private/tmp` |
| ويندوز | `C:\Users`, `C:\Windows\Temp` |

تجاوز هذه الافتراضيات في ملف الإعدادات أو عبر `--watch`:

```bash
sd daemon start --watch /home,/tmp,/var/www,/opt
```

### فحص الحالة

استخدم `sd daemon status` (أو الاختصار `sd status`) لعرض حالة الـ daemon:

```bash
sd status
```

```
SD Daemon Status
  State:          running (PID 48231)
  Uptime:         3 days, 14 hours, 22 minutes
  Watched paths:  /home, /tmp
  Files scanned:  12,847
  Threats found:  3 (2 quarantined, 1 reported)
  Last update:    2026-03-21 08:00:12 UTC (signatures v2026.0321.1)
  Next update:    2026-03-21 14:00:12 UTC
  Memory usage:   42 MB
```

### تكامل systemd (لينكس)

إنشاء خدمة systemd للتشغيل التلقائي:

```ini
[Unit]
Description=SD Antivirus Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=forking
ExecStart=/usr/local/bin/sd daemon start
ExecStop=/usr/local/bin/sd daemon stop
ExecReload=/bin/kill -HUP $MAINPID
PIDFile=/var/lib/sd/sd.pid
Restart=on-failure
RestartSec=10
User=root

# Security hardening
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=/var/lib/sd /home /tmp

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now sd
sudo systemctl status sd
sudo journalctl -u sd -f
```

::: tip
يتطلب الـ daemon الجذر لاستخدام وضع حظر fanotify. للمراقبة غير الحاجبة، يمكنك تشغيله كمستخدم غير متميز مع وصول القراءة إلى المسارات المُراقَبة.
:::

### تكامل launchd (macOS)

إنشاء plist خدمة إطلاق في `/Library/LaunchDaemons/com.sylvode.sd.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.sylvode.sd</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/local/bin/sd</string>
        <string>daemon</string>
        <string>start</string>
        <string>--watch</string>
        <string>/Users,/tmp</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/var/log/sd.log</string>
    <key>StandardErrorPath</key>
    <string>/var/log/sd.log</string>
</dict>
</plist>
```

```bash
sudo launchctl load /Library/LaunchDaemons/com.sylvode.sd.plist
sudo launchctl list | grep sylvode
```

### الإشارات

| الإشارة | السلوك |
|--------|----------|
| `SIGHUP` | إعادة تحميل الإعدادات وإعادة تشغيل الشاشات بدون إعادة تشغيل كاملة |
| `SIGTERM` | إيقاف تشغيل لطيف -- إنهاء الفحص الحالي، تفريغ السجلات |
| `SIGINT` | نفس `SIGTERM` |
| `SIGUSR1` | تشغيل تحديث توقيعات فوري |

```bash
# تشغيل تحديث فوري
kill -USR1 $(cat ~/.sd/sd.pid)
```

### أمثلة

```bash
# بدء الـ daemon بالإعدادات الافتراضية
sd daemon start

# بدء بمسارات مراقبة مخصصة ودورة تحديث 4 ساعات
sd daemon start --watch /home,/tmp,/var/www --update-hours 4

# بدء مع وضع الحظر والعزل التلقائي
sudo sd daemon start --block --auto-quarantine

# فحص حالة الـ daemon
sd status

# إعادة تشغيل الـ daemon
sd daemon restart

# إيقاف الـ daemon
sd daemon stop
```

::: warning
إيقاف الـ daemon يُعطِّل جميع الحماية في الوقت الفعلي. أحداث نظام الملفات التي تحدث أثناء توقف الـ daemon لن تُفحص بأثر رجعي.
:::

### الخطوات التالية

- [مراقبة الملفات](#monitor) -- تهيئة مراقبة تفصيلية
- [حماية برامج الفدية](#ransomware) -- الكشف السلوكي لبرامج الفدية
- [تحديث التوقيعات](/ar/sd/signatures/#update) -- تحديثات التوقيعات اليدوية
- [تنبيهات Webhook](/ar/sd/alerts/#webhook) -- الحصول على إشعارات عند اكتشاف التهديدات

---

## حماية برامج الفدية {#ransomware}

يتضمن SD محرك `RansomwareDetector` مخصصاً يُحدِّد سلوك برامج الفدية في الوقت الفعلي. على عكس الكشف المستند إلى التوقيعات الذي يتطلب عينات معروفة، يستخدم كاشف برامج الفدية الاكتشافيات السلوكية للكشف عن برامج الفدية صفرية اليوم قبل أن تُنهي تشفير ملفاتك.

### كيف يعمل

يعمل كاشف برامج الفدية كجزء من شاشة الوقت الفعلي ويُحلِّل أحداث نظام الملفات بحثاً عن أنماط تدل على تشفير نشط. يعمل على ثلاثة محاور كشف:

#### 1. الكشف عن التشفير الدفعي

يتتبع الكاشف معدلات تعديل الملفات لكل عملية ولكل دليل. عندما تُعدِّل عملية واحدة عدداً كبيراً بشكل غير طبيعي من الملفات في نافذة زمنية قصيرة، يُشغِّل تنبيهاً.

| المعامل | الافتراضي | الوصف |
|-----------|---------|-------------|
| `batch_threshold` | `20` | عدد تعديلات الملفات لتشغيل الكشف |
| `batch_window_secs` | `10` | النافذة الزمنية بالثواني لعد الدُّفعات |
| `min_files_affected` | `5` | الحد الأدنى للملفات المتميزة قبل التنبيه |

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
```

#### 2. مراقبة تغيير الامتدادات

تقوم برامج الفدية عادةً بإعادة تسمية الملفات بامتداد جديد بعد التشفير. يراقب الكاشف تغييرات الامتدادات الجماعية، وخاصةً الامتدادات المعروفة لبرامج الفدية:

```
.encrypted, .enc, .locked, .crypto, .crypt, .crypted,
.ransomware, .ransom, .rans, .pay, .pay2key,
.locky, .zepto, .cerber, .cerber3, .dharma, .wallet,
.onion, .wncry, .wcry, .wannacry, .petya, .notpetya,
.ryuk, .conti, .lockbit, .revil, .sodinokibi,
.maze, .egregor, .darkside, .blackmatter, .hive,
.deadbolt, .akira, .alphv, .blackcat, .royal,
.rhysida, .medusa, .bianlian, .clop, .8base
```

::: warning
مراقبة الامتدادات وحدها ليست كافية -- قد تستخدم برامج الفدية المتطورة امتدادات عشوائية أو ذات مظهر شرعي. يجمع SD بين تغييرات الامتداد وتحليل الإنتروبيا للكشف الموثوق.
:::

#### 3. كشف الإنتروبيا العالية

الملفات المشفرة لها إنتروبيا Shannon قريبة من الحد الأقصى (قريبة من 8.0 لتحليل مستوى البايت). يقارن الكاشف إنتروبيا الملف قبل التعديل وبعده:

| المقياس | العتبة | المعنى |
|--------|-----------|---------|
| إنتروبيا الملف | > 7.8 | محتوى الملف مشفَّر على الأرجح أو مضغوط |
| دلتا الإنتروبيا | > 3.0 | الملف تغيَّر من إنتروبيا منخفضة إلى عالية (تشفير) |
| إنتروبيا الترويسة | > 7.5 | أول 4 كيلوبايت ذات إنتروبيا عالية (بايتات السحر الأصلية مُدمَّرة) |

عندما تقفز إنتروبيا ملف بشكل ملحوظ بعد التعديل، وكان الملف سابقاً نوعاً معروفاً من المستندات (PDF، DOCX، صورة)، فهذا مؤشر قوي على التشفير.

### تسجيل درجة الكشف

كل محور كشف يُسهم في درجة برامج الفدية المركبة:

| الإشارة | الوزن | الوصف |
|--------|--------|-------------|
| تعديل ملفات دفعي | 40 | تعديل ملفات كثيرة بسرعة من قِبل عملية واحدة |
| تغيير الامتداد إلى امتداد فدية معروف | 30 | إعادة تسمية الملف بامتداد برامج الفدية |
| تغيير الامتداد إلى امتداد غير معروف | 15 | إعادة تسمية الملف بامتداد جديد غير عادي |
| دلتا إنتروبيا عالية | 25 | ازدادت إنتروبيا الملف بشكل كبير |
| إنتروبيا مطلقة عالية | 10 | الملف ذو إنتروبيا قريبة من الحد الأقصى |
| إنشاء مذكرة فدية | 35 | اكتشاف ملفات تطابق أنماط مذكرات الفدية |
| حذف نسخ الظل | 50 | محاولة حذف نسخ ظل وحدة التخزين |

درجة مركبة فوق **60** تُشغِّل حكم `MALICIOUS`. الدرجات بين **30-59** تُنتج تنبيه `SUSPICIOUS`.

### الكشف عن مذكرات الفدية

يراقب الكاشف إنشاء الملفات التي تطابق أنماط مذكرات الفدية الشائعة:

```
README_RESTORE_FILES.txt, HOW_TO_DECRYPT.txt,
DECRYPT_INSTRUCTIONS.html, YOUR_FILES_ARE_ENCRYPTED.txt,
RECOVER_YOUR_FILES.txt, !README!.txt, _readme.txt,
HELP_DECRYPT.html, RANSOM_NOTE.txt, #DECRYPT#.txt
```

::: tip
الكشف عن مذكرات الفدية مستند إلى الأنماط ولا يتطلب أن يكون ملف المذكرة ضاراً في حد ذاته. مجرد إنشاء ملف يطابق هذه الأنماط، مقترناً بإشارات أخرى، يُسهم في درجة برامج الفدية.
:::

### الاستجابة التلقائية

عند اكتشاف برامج الفدية، تعتمد الاستجابة على السياسة المُهيَّأة:

| الإجراء | الوصف |
|--------|-------------|
| **التنبيه** | تسجيل الحدث وإرسال الإشعارات (webhook، بريد إلكتروني) |
| **الحظر** | رفض عملية الملف (وضع حظر Linux fanotify فقط) |
| **الإنهاء** | إنهاء العملية المخالفة |
| **العزل** | نقل الملفات المتأثرة إلى قبو العزل المشفر |
| **العزل الكامل** | حظر جميع وصول الشبكة للجهاز (طارئ) |

تهيئة الاستجابة في `config.toml`:

```toml
[ransomware.response]
on_detection = "kill"           # alert | block | kill | quarantine | isolate
quarantine_affected = true      # quarantine modified files as evidence
notify_webhook = true           # send webhook notification
notify_email = true             # send email alert
snapshot_process_tree = true    # capture process tree for forensics
```

### الإعدادات

إعدادات كاشف برامج الفدية الكاملة:

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
entropy_threshold = 7.8
entropy_delta_threshold = 3.0
score_threshold_malicious = 60
score_threshold_suspicious = 30

# Directories to protect with higher sensitivity
protected_dirs = [
    "~/Documents",
    "~/Pictures",
    "~/Desktop",
    "/var/www",
]

# Processes exempt from monitoring (e.g., backup software)
exempt_processes = [
    "borgbackup",
    "restic",
    "rsync",
]

[ransomware.response]
on_detection = "kill"
quarantine_affected = true
notify_webhook = true
notify_email = false
```

### أمثلة

```bash
# بدء المراقبة مع حماية برامج الفدية
sd monitor --auto-quarantine /home

# كاشف برامج الفدية مُمكَّن افتراضياً في وضع daemon
sd daemon start

# فحص حالة كاشف برامج الفدية
sd status --verbose
```

### الخطوات التالية

- [مراقبة الملفات](#monitor) -- تهيئة المراقبة في الوقت الفعلي
- [الـ Daemon](#daemon) -- التشغيل كخدمة خلفية
- [الاستجابة للتهديدات](/ar/sd/quarantine/#remediation) -- تهيئة سياسة المعالجة الكاملة
- [تنبيهات Webhook](/ar/sd/alerts/#webhook) -- الحصول على إشعارات فورية
