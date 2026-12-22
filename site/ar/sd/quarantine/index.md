---
title: إدارة العزل
description: إدارة التهديدات المعزولة باستخدام قبو مشفر بـ AES-256-GCM واستعادة الملفات ومراجعة إحصاءات العزل.
---
# إدارة العزل

عندما يكتشف SD تهديداً، يمكنه عزل الملف في قبو عزل مشفر. الملفات المعزولة مشفرة بـ AES-256-GCM ومُعاد تسميتها ومنقولة إلى دليل آمن حيث لا يمكن تنفيذها عن طريق الخطأ. يُحفَظ جميع البيانات الوصفية الأصلية للتحليل الجنائي.

## كيف يعمل العزل

```
تم اكتشاف تهديد
  1. توليد مفتاح AES-256-GCM عشوائي
  2. تشفير محتويات الملف
  3. تخزين blob مشفر في vault.bin
  4. حفظ البيانات الوصفية (المسار الأصلي، الهاش، معلومات الكشف) بتنسيق JSON
  5. حذف الملف الأصلي من القرص
  6. تسجيل حدث العزل
```

يُخزَّن قبو العزل في `~/.sd/quarantine/`:

```
~/.sd/quarantine/
  vault.bin                    # مخزن الملفات المشفرة (للإلحاق فقط)
  index.json                   # فهرس العزل مع البيانات الوصفية
  entries/
    a1b2c3d4.json             # البيانات الوصفية لكل إدخال
    e5f6g7h8.json
```

كل إدخال عزل يحتوي على:

```json
{
  "id": "a1b2c3d4",
  "original_path": "/tmp/payload.exe",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
  "file_size": 245760,
  "detection": {
    "engine": "yara",
    "rule": "Win_Trojan_AgentTesla",
    "severity": "malicious"
  },
  "quarantined_at": "2026-03-21T10:15:32Z",
  "vault_offset": 1048576,
  "vault_length": 245792
}
```

::: tip
يستخدم قبو العزل تشفيراً مصادقاً (AES-256-GCM). هذا يمنع كلاً من التنفيذ العرضي للبرامج الضارة المعزولة والتلاعب بالأدلة.
:::

## سرد الملفات المعزولة

```bash
sd quarantine list [OPTIONS]
```

| العلم | المختصر | الافتراضي | الوصف |
|------|-------|---------|-------------|
| `--json` | | `false` | المخرجات بتنسيق JSON |
| `--sort` | `-s` | `date` | الترتيب حسب: `date`، `name`، `size`، `severity` |
| `--filter` | `-f` | | الفلترة حسب الخطورة: `malicious`، `suspicious` |
| `--limit` | `-n` | الكل | الحد الأقصى للإدخالات المعروضة |

### مثال

```bash
sd quarantine list
```

```
Quarantine Vault (4 entries, 1.2 MB)

ID        Date                 Size     Severity   Detection              Original Path
a1b2c3d4  2026-03-21 10:15:32  240 KB   malicious  Win_Trojan_AgentTesla  /tmp/payload.exe
e5f6g7h8  2026-03-20 14:22:01  512 KB   malicious  Ransom_LockBit3       /home/user/doc.pdf.lockbit
c9d0e1f2  2026-03-19 09:45:18  32 KB    suspicious  Suspicious_Script     /var/www/upload/shell.php
b3a4c5d6  2026-03-18 16:30:55  384 KB   malicious  SHA256_Match          /tmp/dropper.bin
```

## استعادة الملفات

استعادة ملف معزول إلى موقعه الأصلي أو مسار محدد:

```bash
sd quarantine restore <ID> [OPTIONS]
```

| العلم | المختصر | الافتراضي | الوصف |
|------|-------|---------|-------------|
| `--to` | `-t` | المسار الأصلي | الاستعادة إلى موقع مختلف |
| `--force` | `-f` | `false` | الكتابة فوق الملف إذا كان الوجهة موجودة |

::: warning
استعادة ملف معزول تضع ملفاً ضاراً أو مشبوهاً معروفاً على القرص. استعد الملفات فقط إذا تأكدت من أنها نتائج إيجابية كاذبة أو تحتاجها للتحليل في بيئة معزولة.
:::

### أمثلة

```bash
# الاستعادة إلى الموقع الأصلي
sd quarantine restore a1b2c3d4

# الاستعادة إلى دليل محدد للتحليل
sd quarantine restore a1b2c3d4 --to /tmp/analysis/

# الكتابة فوق الملف إذا كان موجوداً في الوجهة
sd quarantine restore a1b2c3d4 --to /tmp/analysis/ --force
```

## حذف الملفات المعزولة

حذف الإدخالات المعزولة نهائياً:

```bash
# حذف إدخال واحد
sd quarantine delete <ID>

# حذف جميع الإدخالات
sd quarantine delete-all

# حذف الإدخالات الأقدم من 30 يوماً
sd quarantine delete --older-than 30d

# حذف جميع الإدخالات بخطورة محددة
sd quarantine delete --filter malicious
```

عند الحذف، تُكتب البيانات المشفرة فوقها بأصفار قبل إزالتها من القبو.

::: warning
الحذف دائم. بيانات الملف المشفرة والبيانات الوصفية غير قابلة للاسترداد بعد الحذف. فكّر في تصدير الإدخالات للأرشفة قبل الحذف.
:::

## إحصاءات العزل

عرض إحصاءات مجمَّعة عن قبو العزل:

```bash
sd quarantine stats
```

```
Quarantine Statistics
  Total entries:       47
  Total size:          28.4 MB (encrypted)
  Oldest entry:        2026-02-15
  Newest entry:        2026-03-21

  By severity:
    Malicious:         31 (65.9%)
    Suspicious:        16 (34.1%)

  By detection engine:
    YARA rules:        22 (46.8%)
    Hash match:        15 (31.9%)
    Heuristic:          7 (14.9%)
    Ransomware:         3 (6.4%)

  Top detections:
    Win_Trojan_Agent    8 entries
    Ransom_LockBit3     5 entries
    SHA256_Match        5 entries
    Suspicious_Script   4 entries
```

## العزل التلقائي

تمكين العزل التلقائي أثناء الفحوصات أو المراقبة:

```bash
# فحص مع عزل تلقائي
sd scan /tmp --auto-quarantine

# مراقبة مع عزل تلقائي
sd monitor --auto-quarantine /home /tmp

# وحيد خدمة مع عزل تلقائي
sd daemon start --auto-quarantine
```

أو تعيينها كسياسة افتراضية:

```toml
[policy]
on_malicious = "quarantine"
on_suspicious = "report"
```

## تصدير بيانات العزل

تصدير بيانات وصفية العزل للتقارير أو تكامل SIEM:

```bash
# تصدير جميع البيانات الوصفية بتنسيق JSON
sd quarantine list --json > quarantine_report.json

# تصدير الإحصاءات بتنسيق JSON
sd quarantine stats --json > quarantine_stats.json
```

## الخطوات التالية

- [الاستجابة للتهديدات](#remediation) -- تهيئة سياسات الاستجابة بما يتجاوز العزل
- [مراقبة الملفات](/ar/sd/realtime/#monitor) -- الحماية في الوقت الفعلي مع العزل التلقائي
- [تنبيهات Webhook](/ar/sd/alerts/#webhook) -- تلقي الإشعارات عند عزل الملفات
- [استخبارات التهديدات](/ar/sd/signatures/) -- نظرة عامة على قاعدة بيانات التوقيعات

---

## الاستجابة للتهديدات {#remediation}

يوفر محرك المعالجة في SD استجابة آلية للتهديدات تتخطى مجرد الكشف. عند تحديد تهديد، يمكن للمحرك اتخاذ إجراءات متدرجة تتراوح من التسجيل إلى العزل الكامل للشبكة، بحسب السياسة المُهيَّأة.

### أنواع الاستجابة

| الإجراء | الوصف | قابل للعكس | يتطلب الجذر |
|--------|-------------|-----------|--------------|
| **التبليغ** | تسجيل الاكتشاف والاستمرار. لا إجراء على الملف. | لا ينطبق | لا |
| **العزل** | تشفير ونقل الملف إلى قبو العزل. | نعم | لا |
| **الحظر** | رفض الوصول إلى الملف/تنفيذه عبر fanotify (الوقت الفعلي على لينكس فقط). | نعم | نعم |
| **الإنهاء** | إنهاء العملية التي أنشأت الملف الضار أو تستخدمه. | لا | نعم |
| **التنظيف** | إزالة المحتوى الضار من الملف مع الحفاظ على الأصل (مثل إزالة الماكرو من مستندات Office). | جزئي | لا |
| **الحذف** | حذف الملف الضار نهائياً من القرص. | لا | لا |
| **العزل الكامل** | حظر جميع وصول الشبكة للجهاز باستخدام قواعد جدار الحماية. | نعم | نعم |
| **قائمة الحظر** | إضافة هاش الملف إلى قائمة الحظر المحلية للفحوصات المستقبلية. | نعم | لا |

### تهيئة السياسة

#### استخدام أوامر sd policy

```bash
# عرض السياسة الحالية
sd policy show

# ضبط سياسة الاكتشافات الضارة
sd policy set on_malicious quarantine

# ضبط سياسة الاكتشافات المشبوهة
sd policy set on_suspicious report

# إعادة الضبط للافتراضيات
sd policy reset
```

#### مثال على المخرجات

```bash
sd policy show
```

```
Threat Response Policy
  on_malicious:    quarantine
  on_suspicious:   report
  blocklist_auto:  true
  notify_webhook:  true
  notify_email:    false
  clean_persistence: true
  network_isolate:   false
```

#### ملف الإعدادات

ضبط السياسات في `~/.sd/config.toml`:

```toml
[policy]
on_malicious = "quarantine"     # report | quarantine | block | kill | clean | delete
on_suspicious = "report"        # report | quarantine | block
blocklist_auto = true           # auto-add malicious hashes to local blocklist
clean_persistence = true        # remove persistence mechanisms on malicious detection
network_isolate = false         # enable network isolation for critical threats

[policy.notify]
webhook = true
email = false

[policy.escalation]
# Escalate to stronger action if same threat reappears
enabled = true
max_reappearances = 3
escalate_to = "delete"
```

::: tip
سياستا `on_malicious` و`on_suspicious` تقبلان مجموعات إجراءات مختلفة. الإجراءات المدمِّرة مثل `kill` و`delete` متاحة فقط لـ `on_malicious`.
:::

### تنظيف الثبات

عند تمكين `clean_persistence`، يفحص SD ويزيل آليات الثبات التي قد تكون البرامج الضارة قد ثبَّتتها. يعمل هذا تلقائياً بعد عزل التهديد أو حذفه.

#### نقاط الثبات على لينكس

| الموقع | التقنية | إجراء التنظيف |
|----------|-----------|----------------|
| `/etc/cron.d/`, `/var/spool/cron/` | مهام Cron | إزالة إدخالات cron الضارة |
| `/etc/systemd/system/` | خدمات systemd | تعطيل وإزالة الوحدات الضارة |
| `~/.config/systemd/user/` | خدمات systemd للمستخدم | تعطيل وإزالة |
| `~/.bashrc`, `~/.profile` | حقن Shell RC | إزالة الأسطر المحقونة |
| `~/.ssh/authorized_keys` | مفاتيح SSH للباب الخلفي | إزالة المفاتيح غير المصرح بها |
| `/etc/ld.so.preload` | اختطاف LD_PRELOAD | إزالة إدخالات preload الضارة |
| `/etc/init.d/` | سكريبتات init SysV | إزالة السكريبتات الضارة |

#### نقاط الثبات على macOS

| الموقع | التقنية | إجراء التنظيف |
|----------|-----------|----------------|
| `~/Library/LaunchAgents/` | ملفات plist لـ LaunchAgent | إلغاء التحميل والإزالة |
| `/Library/LaunchDaemons/` | ملفات plist لـ LaunchDaemon | إلغاء التحميل والإزالة |
| `~/Library/Application Support/` | عناصر تسجيل الدخول | إزالة العناصر الضارة |
| `/Library/StartupItems/` | عناصر بدء التشغيل | إزالة |
| `~/.zshrc`, `~/.bash_profile` | حقن Shell RC | إزالة الأسطر المحقونة |
| Keychain | إساءة استخدام Keychain | تنبيه (بدون تنظيف تلقائي) |

#### نقاط الثبات على ويندوز

| الموقع | التقنية | إجراء التنظيف |
|----------|-----------|----------------|
| `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` | مفاتيح Run في السجل | إزالة القيم الضارة |
| `HKLM\SYSTEM\CurrentControlSet\Services` | الخدمات الضارة | إيقاف وتعطيل وإزالة |
| مجلد `Startup` | اختصارات بدء التشغيل | إزالة الاختصارات الضارة |
| Task Scheduler | المهام المجدولة | حذف المهام الضارة |
| اشتراكات WMI | مستهلكو أحداث WMI | إزالة الاشتراكات الضارة |

::: warning
يُعدِّل تنظيف الثبات ملفات إعدادات النظام وإدخالات السجل. راجع سجل التنظيف في `~/.sd/remediation.log` بعد كل عملية للتحقق من إزالة الإدخالات الضارة فقط.
:::

### عزل الشبكة

للتهديدات الحرجة (برامج الفدية النشطة، استخراج البيانات)، يمكن لـ SD عزل الجهاز عن الشبكة:

#### لينكس (iptables)

```bash
# SD adds these rules automatically when isolating
iptables -I OUTPUT -j DROP
iptables -I INPUT -j DROP
iptables -I OUTPUT -d 127.0.0.1 -j ACCEPT
iptables -I INPUT -s 127.0.0.1 -j ACCEPT
```

#### macOS (pf)

```bash
# SD configures pf rules
echo "block all" | pfctl -f -
echo "pass on lo0" | pfctl -f -
pfctl -e
```

رفع العزل:

```bash
sd isolate lift
```

::: warning
يحظر عزل الشبكة جميع حركة مرور الشبكة بما فيها SSH. تأكد من وجود وصول فيزيائي أو عبر وحدة التحكم خارج النطاق قبل تمكين عزل الشبكة التلقائي.
:::

### سجل المعالجة

تُسجَّل جميع إجراءات المعالجة في `~/.sd/remediation.log`:

```json
{
  "timestamp": "2026-03-21T10:15:32Z",
  "threat_id": "a1b2c3d4",
  "file": "/tmp/payload.exe",
  "detection": "Win_Trojan_AgentTesla",
  "severity": "malicious",
  "actions_taken": [
    {"action": "quarantine", "status": "success"},
    {"action": "blocklist", "status": "success"},
    {"action": "clean_persistence", "status": "success", "items_removed": 2}
  ]
}
```

### أمثلة

```bash
# ضبط سياسة صارمة للخوادم
sd policy set on_malicious kill
sd policy set on_suspicious quarantine

# ضبط سياسة محافظة لمحطات العمل
sd policy set on_malicious quarantine
sd policy set on_suspicious report

# الفحص مع معالجة صريحة
sd scan /tmp --on-malicious delete --on-suspicious quarantine

# فحص ورفع عزل الشبكة
sd isolate status
sd isolate lift

# عرض سجل المعالجة
sd remediation log --last 50
sd remediation log --json > remediation_export.json
```

### الخطوات التالية

- [إدارة العزل](/ar/sd/quarantine/) -- إدارة الملفات المعزولة
- [حماية برامج الفدية](/ar/sd/realtime/#ransomware) -- استجابة متخصصة لبرامج الفدية
- [تنبيهات Webhook](/ar/sd/alerts/#webhook) -- إشعار بإجراءات المعالجة
- [تنبيهات البريد الإلكتروني](/ar/sd/alerts/#email) -- إشعارات البريد الإلكتروني للتهديدات
