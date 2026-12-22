---
title: التنبيهات والجدولة
---

# التنبيهات والجدولة

---

## تنبيهات Webhook {#webhook}

يمكن لـ SD إرسال إشعارات في الوقت الفعلي إلى نقاط نهاية webhook عند اكتشاف التهديدات أو عزل الملفات أو اكتمال الفحوصات. تتكامل Webhooks مع Slack وDiscord وMicrosoft Teams وPagerDuty أو أي نقطة نهاية HTTP مخصصة.

### الاستخدام

```bash
sd webhook <SUBCOMMAND> [OPTIONS]
```

#### الأوامر الفرعية

| الأمر الفرعي | الوصف |
|------------|-------------|
| `add` | تسجيل نقطة نهاية webhook جديدة |
| `remove` | إزالة webhook مسجَّل |
| `list` | سرد جميع webhooks المسجَّلة |
| `test` | إرسال إشعار اختبار إلى webhook |

### إضافة Webhooks

```bash
sd webhook add [OPTIONS] <URL>
```

| العلم | المختصر | الافتراضي | الوصف |
|------|-------|---------|-------------|
| `--format` | `-f` | `generic` | تنسيق الحمولة: `slack`, `discord`, `teams`, `generic` |
| `--name` | `-n` | تلقائي | اسم قابل للقراءة لهذا الـ webhook |
| `--events` | `-e` | الكل | أحداث مفصولة بفواصل للإشعار بها |
| `--secret` | `-s` | | سر توقيع HMAC-SHA256 للتحقق من الحمولة |
| `--min-severity` | | `suspicious` | الحد الأدنى للخطورة للتشغيل: `suspicious`, `malicious` |

#### الأحداث المدعومة

| الحدث | الوصف |
|-------|-------------|
| `threat_detected` | اكتشاف ملف ضار أو مشبوه |
| `file_quarantined` | نقل ملف إلى العزل |
| `scan_completed` | اكتمال مهمة فحص |
| `update_completed` | اكتمال تحديث التوقيعات |
| `ransomware_alert` | اكتشاف سلوك برامج الفدية |
| `daemon_status` | بدء أو إيقاف الـ daemon أو حدوث خطأ |

#### أمثلة

```bash
# إضافة webhook لـ Slack
sd webhook add --format slack --name "security-alerts" \
  "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"

# إضافة webhook لـ Discord
sd webhook add --format discord --name "av-alerts" \
  "https://discord.com/api/webhooks/1234567890/abcdefg"

# إضافة webhook عام مع توقيع HMAC
sd webhook add --format generic --secret "my-signing-secret" \
  --name "siem-ingest" "https://siem.example.com/api/v1/alerts"

# إضافة webhook لتنبيهات التهديدات الضارة فقط
sd webhook add --format slack --min-severity malicious \
  --events threat_detected,ransomware_alert \
  "https://hooks.slack.com/services/T00000/B00000/CRITICAL"
```

### سرد Webhooks

```bash
sd webhook list
```

```
Registered Webhooks (3)

Name              Format    Events              Min Severity  URL
security-alerts   slack     all                 suspicious    https://hooks.slack.com/...XXXX
av-alerts         discord   all                 suspicious    https://discord.com/...defg
siem-ingest       generic   all                 suspicious    https://siem.example.com/...
```

### إزالة Webhooks

```bash
# إزالة بالاسم
sd webhook remove security-alerts

# إزالة بالـ URL
sd webhook remove "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
```

### اختبار Webhooks

إرسال إشعار اختبار للتحقق من الاتصال:

```bash
# اختبار webhook محدد
sd webhook test security-alerts

# اختبار جميع Webhooks
sd webhook test --all
```

يرسل الاختبار حمولة نموذجية لاكتشاف تهديد حتى تتمكن من التحقق من التنسيق والتسليم.

### تنسيقات الحمولة

#### التنسيق العام

يرسل التنسيق الافتراضي `generic` حمولة JSON عبر HTTP POST:

```json
{
  "event": "threat_detected",
  "timestamp": "2026-03-21T10:15:32Z",
  "hostname": "web-server-01",
  "threat": {
    "file": "/tmp/payload.exe",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
    "size": 245760,
    "severity": "malicious",
    "detection": {
      "engine": "yara",
      "rule": "Win_Trojan_AgentTesla",
      "source": "neo23x0/signature-base"
    }
  },
  "action_taken": "quarantined",
  "quarantine_id": "a1b2c3d4"
}
```

الترويسات المُدرَجة مع الحمولات العامة:

```
Content-Type: application/json
User-Agent: SD/1.0
X-SD-Event: threat_detected
X-SD-Signature: sha256=<HMAC signature>  (if secret configured)
```

#### تنسيق Slack

تستقبل webhooks Slack رسالة مُنسَّقة مع خطورة مرمَّزة بالألوان:

```json
{
  "attachments": [{
    "color": "#ff0000",
    "title": "Threat Detected: Win_Trojan_AgentTesla",
    "fields": [
      {"title": "File", "value": "/tmp/payload.exe", "short": false},
      {"title": "Severity", "value": "MALICIOUS", "short": true},
      {"title": "Action", "value": "Quarantined", "short": true},
      {"title": "Host", "value": "web-server-01", "short": true},
      {"title": "SHA-256", "value": "`e3b0c44298fc...`", "short": false}
    ],
    "ts": 1742554532
  }]
}
```

#### تنسيق Discord

تستخدم webhooks Discord تنسيق embeds:

```json
{
  "embeds": [{
    "title": "Threat Detected",
    "description": "**Win_Trojan_AgentTesla** found in `/tmp/payload.exe`",
    "color": 16711680,
    "fields": [
      {"name": "Severity", "value": "MALICIOUS", "inline": true},
      {"name": "Action", "value": "Quarantined", "inline": true},
      {"name": "Host", "value": "web-server-01", "inline": true}
    ],
    "timestamp": "2026-03-21T10:15:32Z"
  }]
}
```

### ملف الإعدادات

يمكن أيضاً تهيئة Webhooks في `~/.sd/config.toml`:

```toml
[[webhook]]
name = "security-alerts"
url = "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
format = "slack"
events = ["threat_detected", "ransomware_alert", "file_quarantined"]
min_severity = "suspicious"

[[webhook]]
name = "siem-ingest"
url = "https://siem.example.com/api/v1/alerts"
format = "generic"
secret = "my-hmac-secret"
events = ["threat_detected"]
min_severity = "malicious"
```

::: tip
تُخزَّن أسرار الـ Webhook مُشفَّرة في ملف الإعدادات. استخدم `sd webhook add --secret` لضبطها بأمان بدلاً من تحرير ملف الإعدادات مباشرةً.
:::

### سلوك إعادة المحاولة

تُعاد محاولة تسليمات Webhook الفاشلة بتراجع أسي:

| المحاولة | التأخير |
|---------|-------|
| المحاولة الأولى | 5 ثوانٍ |
| المحاولة الثانية | 30 ثانية |
| المحاولة الثالثة | 5 دقائق |
| المحاولة الرابعة | 30 دقيقة |
| (التوقف) | تُسجَّل الحدث كغير قابل للتسليم |

### الخطوات التالية

- [تنبيهات البريد الإلكتروني](#email) -- تهيئة إشعارات البريد الإلكتروني
- [الفحوصات المجدولة](#schedule) -- إعداد مهام فحص متكررة
- [الاستجابة للتهديدات](/ar/sd/quarantine/#remediation) -- تهيئة المعالجة الآلية
- [الـ Daemon](/ar/sd/realtime/#daemon) -- المراقبة الخلفية مع التنبيهات

---

## تنبيهات البريد الإلكتروني {#email}

يمكن لـ SD إرسال إشعارات بريد إلكتروني عند اكتشاف التهديدات أو اكتمال الفحوصات أو حدوث أحداث حرجة. تُكمِّل تنبيهات البريد الإلكتروني الـ webhooks للبيئات التي يكون فيها البريد الإلكتروني القناة الاتصالية الرئيسية أو للوصول إلى موظفي الاستدعاء.

### الاستخدام

```bash
sd email-alert <SUBCOMMAND> [OPTIONS]
```

#### الأوامر الفرعية

| الأمر الفرعي | الوصف |
|------------|-------------|
| `configure` | إعداد خادم SMTP وإعدادات المستلم |
| `test` | إرسال بريد إلكتروني اختباري للتحقق من الإعداد |
| `send` | إرسال بريد إلكتروني تنبيه يدوياً |
| `status` | عرض حالة إعداد البريد الإلكتروني الحالية |

### تهيئة البريد الإلكتروني

#### الإعداد التفاعلي

```bash
sd email-alert configure
```

يطلب معالج الإعداد التفاعلي:

```
SMTP Server: smtp.gmail.com
SMTP Port [587]: 587
Use TLS [yes]: yes
Username: alerts@example.com
Password: ********
From Address [alerts@example.com]: sd@example.com
From Name [SD]: SD Scanner
Recipients (comma-separated): security@example.com, oncall@example.com
Min Severity [suspicious]: malicious
```

#### الإعداد عبر سطر الأوامر

```bash
sd email-alert configure \
  --smtp-server smtp.gmail.com \
  --smtp-port 587 \
  --tls true \
  --username alerts@example.com \
  --password "app-password-here" \
  --from "sd@example.com" \
  --from-name "SD Scanner" \
  --to "security@example.com,oncall@example.com" \
  --min-severity malicious
```

#### ملف الإعدادات

تُخزَّن إعدادات البريد الإلكتروني في `~/.sd/config.toml`:

```toml
[email]
enabled = true
min_severity = "malicious"    # suspicious | malicious
events = ["threat_detected", "ransomware_alert", "scan_completed"]

[email.smtp]
server = "smtp.gmail.com"
port = 587
tls = true
username = "alerts@example.com"
# Password stored encrypted - use 'sd email-alert configure' to set

[email.message]
from_address = "sd@example.com"
from_name = "SD Scanner"
recipients = ["security@example.com", "oncall@example.com"]
subject_prefix = "[SD]"
```

::: tip
لـ Gmail، استخدم كلمة مرور التطبيق بدلاً من كلمة مرور حسابك. انتقل إلى حساب Google > الأمان > التحقق بخطوتين > كلمات مرور التطبيق لإنشاء واحدة.
:::

### اختبار البريد الإلكتروني

إرسال بريد إلكتروني اختباري للتحقق من إعدادك:

```bash
sd email-alert test
```

```
Sending test email to security@example.com, oncall@example.com...
  SMTP connection:  OK (smtp.gmail.com:587, TLS)
  Authentication:   OK
  Delivery:         OK (Message-ID: <sd-test-a1b2c3@example.com>)

Test email sent successfully.
```

### إرسال تنبيهات يدوية

تشغيل بريد إلكتروني تنبيه يدوياً (مفيد لاختبار التكاملات أو إعادة توجيه النتائج):

```bash
# إرسال تنبيه عن ملف محدد
sd email-alert send --file /tmp/suspicious_file --severity malicious \
  --message "Found during incident response investigation"

# إرسال ملخص فحص
sd email-alert send --scan-report /tmp/scan-results.json
```

### محتوى البريد الإلكتروني

#### بريد إلكتروني لاكتشاف التهديد

```
Subject: [SD] MALICIOUS: Win_Trojan_AgentTesla detected on web-server-01

SD Threat Detection Alert
==============================

Host:       web-server-01
Timestamp:  2026-03-21 10:15:32 UTC
Severity:   MALICIOUS

File:       /tmp/payload.exe
SHA-256:    e3b0c44298fc1c149afbf4c8996fb924...
Size:       240 KB
Type:       PE32 executable (GUI) Intel 80386, for MS Windows

Detection:  Win_Trojan_AgentTesla
Engine:     YARA (neo23x0/signature-base)

Action Taken: Quarantined (ID: a1b2c3d4)

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

#### بريد إلكتروني ملخص الفحص

```
Subject: [SD] Scan Complete: 3 threats found in /home

SD Scan Report
===================

Host:           web-server-01
Scan Path:      /home
Started:        2026-03-21 10:00:00 UTC
Completed:      2026-03-21 10:12:45 UTC
Duration:       12 minutes 45 seconds

Files Scanned:  45,231
Threats Found:  3

Detections:
  1. /home/user/downloads/crack.exe
     Severity: MALICIOUS | Detection: Win_Trojan_Agent
     Action: Quarantined

  2. /home/user/.cache/tmp/loader.sh
     Severity: MALICIOUS | Detection: Linux_Backdoor_Generic
     Action: Quarantined

  3. /home/user/scripts/util.py
     Severity: SUSPICIOUS | Detection: Heuristic_HighEntropy
     Action: Reported

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

### الأحداث المدعومة

| الحدث | مُضمَّن افتراضياً | الوصف |
|-------|-----------------|-------------|
| `threat_detected` | نعم | اكتشاف ملف ضار أو مشبوه |
| `ransomware_alert` | نعم | اكتشاف سلوك برامج الفدية |
| `scan_completed` | لا | اكتمال مهمة الفحص (فقط إذا وُجدت تهديدات) |
| `update_completed` | لا | اكتمال تحديث التوقيعات |
| `update_failed` | نعم | فشل تحديث التوقيعات |
| `daemon_error` | نعم | واجه الـ daemon خطأً حرجاً |

تهيئة الأحداث التي تُشغِّل رسائل البريد الإلكتروني:

```toml
[email]
events = ["threat_detected", "ransomware_alert", "daemon_error"]
```

### تحديد المعدل

لمنع إغراق البريد الإلكتروني أثناء حالات الاندلاع الكبيرة:

```toml
[email.rate_limit]
max_per_hour = 10            # Maximum emails per hour
digest_mode = true           # Batch multiple alerts into a single email
digest_interval_mins = 15    # Digest batch window
```

عند تمكين `digest_mode`، تُجمَّع التنبيهات ضمن نافذة الملخص في بريد إلكتروني ملخص واحد بدلاً من إرسال إشعارات فردية.

### فحص الحالة

```bash
sd email-alert status
```

```
Email Alert Status
  Enabled:      true
  SMTP Server:  smtp.gmail.com:587 (TLS)
  From:         sd@example.com
  Recipients:   security@example.com, oncall@example.com
  Min Severity: malicious
  Events:       threat_detected, ransomware_alert, daemon_error
  Last Sent:    2026-03-21 10:15:32 UTC
  Emails Today: 2
```

### الخطوات التالية

- [تنبيهات Webhook](#webhook) -- إشعارات webhook في الوقت الفعلي
- [الفحوصات المجدولة](#schedule) -- أتمتة الفحوصات المتكررة
- [الاستجابة للتهديدات](/ar/sd/quarantine/#remediation) -- سياسات المعالجة الآلية
- [الـ Daemon](/ar/sd/realtime/#daemon) -- الحماية الخلفية مع التنبيهات

---

## الفحوصات المجدولة {#schedule}

يُدير الأمر `sd schedule` مهام فحص متكررة تعمل على فترات زمنية محددة. تُكمِّل الفحوصات المجدولة المراقبة في الوقت الفعلي عن طريق إجراء فحوصات كاملة دورية للدلائل المحددة، واكتشاف التهديدات التي ربما فاتت أو أُدخِلت أثناء توقف المراقبة.

### الاستخدام

```bash
sd schedule <SUBCOMMAND> [OPTIONS]
```

#### الأوامر الفرعية

| الأمر الفرعي | الوصف |
|------------|-------------|
| `add` | إنشاء مهمة فحص مجدولة جديدة |
| `remove` | إزالة مهمة فحص مجدولة |
| `list` | سرد جميع مهام الفحص المجدولة |
| `status` | عرض حالة المهام المجدولة بما فيها آخر تشغيل وأوقات التشغيل التالي |
| `run` | تشغيل مهمة مجدولة يدوياً بشكل فوري |

### إضافة فحص مجدول

```bash
sd schedule add <PATH> [OPTIONS]
```

| العلم | المختصر | الافتراضي | الوصف |
|------|-------|---------|-------------|
| `--frequency` | `-f` | `daily` | تكرار الفحص: `hourly`, `4h`, `12h`, `daily`, `weekly` |
| `--name` | `-n` | مُولَّد تلقائياً | اسم قابل للقراءة لهذه المهمة |
| `--recursive` | `-r` | `true` | فحص الدلائل بشكل متكرر |
| `--auto-quarantine` | `-q` | `false` | عزل التهديدات المكتشفة |
| `--exclude` | `-e` | | أنماط glob للاستثناء (قابل للتكرار) |
| `--notify` | | `true` | إرسال تنبيهات عند الاكتشاف |
| `--time` | `-t` | عشوائي | وقت البدء المفضل (HH:MM، صيغة 24 ساعة) |
| `--day` | `-d` | `monday` | يوم الأسبوع للفحوصات الأسبوعية |

#### خيارات التكرار

| التكرار | الفترة | حالة الاستخدام |
|-----------|----------|----------|
| `hourly` | كل 60 دقيقة | الدلائل عالية المخاطر (رفع الملفات، المؤقت) |
| `4h` | كل 4 ساعات | الدلائل المشتركة، جذور الويب |
| `12h` | كل 12 ساعة | دلائل المنزل للمستخدم |
| `daily` | كل 24 ساعة | الفحوصات الكاملة للأغراض العامة |
| `weekly` | كل 7 أيام | الأرشيفات منخفضة المخاطر، التحقق من النسخ الاحتياطية |

#### أمثلة

```bash
# فحص يومي لدلائل المنزل
sd schedule add /home --frequency daily --name "home-daily"

# فحص ساعي لدليل الرفع مع عزل تلقائي
sd schedule add /var/www/uploads --frequency hourly --auto-quarantine \
  --name "uploads-hourly"

# فحص أسبوعي كامل باستثناء ملفات الوسائط الكبيرة
sd schedule add / --frequency weekly --name "full-weekly" \
  --exclude "*.iso" --exclude "*.vmdk" --exclude "/proc/*" --exclude "/sys/*"

# فحص كل 4 ساعات لدلائل temp
sd schedule add /tmp --frequency 4h --auto-quarantine --name "tmp-4h"

# فحص يومي في وقت محدد
sd schedule add /home --frequency daily --time 02:00 --name "home-nightly"

# فحص أسبوعي يوم الأحد
sd schedule add /var/www --frequency weekly --day sunday --time 03:00 \
  --name "webroot-weekly"
```

### سرد الفحوصات المجدولة

```bash
sd schedule list
```

```
Scheduled Scan Jobs (4)

Name              Path              Frequency  Auto-Q  Next Run
home-daily        /home             daily      no      2026-03-22 02:00
uploads-hourly    /var/www/uploads  hourly     yes     2026-03-21 11:00
tmp-4h            /tmp              4h         yes     2026-03-21 14:00
full-weekly       /                 weekly     no      2026-03-23 03:00 (Sun)
```

### فحص حالة المهمة

```bash
sd schedule status
```

```
Scheduled Scan Status

Name              Last Run              Duration  Files    Threats  Status
home-daily        2026-03-21 02:00:12   8m 32s    45,231   0        clean
uploads-hourly    2026-03-21 10:00:05   45s       1,247    1        threats found
tmp-4h            2026-03-21 10:00:08   2m 12s    3,891    0        clean
full-weekly       2026-03-16 03:00:00   1h 22m    892,451  3        threats found
```

الحصول على حالة مفصلة لمهمة محددة:

```bash
sd schedule status home-daily
```

```
Job: home-daily
  Path:           /home
  Frequency:      daily (every 24h)
  Preferred Time: 02:00
  Auto-Quarantine: no
  Recursive:      yes
  Excludes:       (none)

  Last Run:       2026-03-21 02:00:12 UTC
  Duration:       8 minutes 32 seconds
  Files Scanned:  45,231
  Threats Found:  0
  Result:         Clean

  Next Run:       2026-03-22 02:00 UTC
  Total Runs:     47
  Total Threats:  3 (across all runs)
```

### إزالة الفحوصات المجدولة

```bash
# إزالة بالاسم
sd schedule remove home-daily

# إزالة جميع الفحوصات المجدولة
sd schedule remove --all
```

### تشغيل فحص يدوياً

تشغيل مهمة مجدولة فوراً دون انتظار الفترة التالية:

```bash
sd schedule run home-daily
```

يُنفِّذ هذا الفحص بجميع الخيارات المُهيَّأة (العزل، الاستثناءات، الإشعارات) ويُحدِّث طابع وقت آخر تشغيل للمهمة.

### كيف يعمل الجدول الزمني

يستخدم SD جدولاً زمنياً داخلياً، وليس cron النظام. يعمل الجدول الزمني كجزء من عملية الـ daemon:

```
sd daemon start
  └── Scheduler thread
        ├── Check job intervals every 60 seconds
        ├── Launch scan jobs when interval elapsed
        ├── Serialize results to ~/.sd/schedule/
        └── Send notifications on completion
```

::: warning
تعمل الفحوصات المجدولة فقط عندما يكون الـ daemon نشطاً. إذا توقف الـ daemon، ستعمل الفحوصات الفائتة عند بدء الـ daemon التالي. استخدم `sd daemon start` لضمان الجدولة المستمرة.
:::

### ملف الإعدادات

تُحفظ المهام المجدولة في `~/.sd/schedule.json` ويمكن أيضاً تعريفها في `config.toml`:

```toml
[[schedule]]
name = "home-daily"
path = "/home"
frequency = "daily"
time = "02:00"
recursive = true
auto_quarantine = false
notify = true

[[schedule]]
name = "uploads-hourly"
path = "/var/www/uploads"
frequency = "hourly"
recursive = true
auto_quarantine = true
notify = true
exclude = ["*.tmp", "*.log"]

[[schedule]]
name = "full-weekly"
path = "/"
frequency = "weekly"
day = "sunday"
time = "03:00"
recursive = true
auto_quarantine = false
notify = true
exclude = ["*.iso", "*.vmdk", "/proc/*", "/sys/*", "/dev/*"]
```

### تقارير الفحص

كل فحص مجدول يُولِّد تقريراً مُخزَّناً في `~/.sd/reports/`:

```bash
# عرض أحدث تقرير لمهمة
sd schedule report home-daily

# تصدير التقرير بتنسيق JSON
sd schedule report home-daily --json > report.json

# سرد جميع التقارير
sd schedule report --list
```

::: tip
ادمج الفحوصات المجدولة مع تنبيهات البريد الإلكتروني للحصول على تقارير تلقائية. هيِّئ `scan_completed` في أحداث البريد الإلكتروني للحصول على ملخص بعد كل فحص مجدول.
:::

### الخطوات التالية

- [تنبيهات Webhook](#webhook) -- الحصول على إشعارات عندما تجد الفحوصات المجدولة تهديدات
- [تنبيهات البريد الإلكتروني](#email) -- تقارير البريد الإلكتروني من الفحوصات المجدولة
- [الـ Daemon](/ar/sd/realtime/#daemon) -- مطلوب لتنفيذ الفحص المجدول
- [الاستجابة للتهديدات](/ar/sd/quarantine/#remediation) -- تهيئة ما يحدث عند اكتشاف التهديدات
