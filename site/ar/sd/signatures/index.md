---
title: نظرة عامة على استخبارات التهديدات
description: بنية قاعدة بيانات توقيعات SD بما فيها توقيعات الهاش وقواعد YARA وموجات IOC وتكامل ClamAV.
---
# نظرة عامة على استخبارات التهديدات

يجمع SD استخبارات التهديدات من مصادر مفتوحة ومجتمعية متعددة في قاعدة بيانات محلية موحدة. يضمن هذا النهج متعدد الطبقات تغطية واسعة -- من هاشات البرامج الضارة المعروفة إلى قواعد الأنماط السلوكية إلى مؤشرات اختراق الشبكة.

## فئات التوقيعات

يُنظِّم SD استخبارات التهديدات في أربع فئات:

| الفئة | المصادر | العدد | سرعة البحث | التخزين |
|----------|---------|-------|-------------|---------|
| **توقيعات الهاش** | 7 مصادر | ملايين SHA-256/MD5 | O(1) عبر LMDB | ~500 MB |
| **قواعد YARA** | 8 مصادر | أكثر من 38,800 قاعدة | مطابقة الأنماط | ~15 MB |
| **موجات IOC** | 5 مصادر | أكثر من 585,000 مؤشر | Trie / خريطة هاش | ~25 MB |
| **قاعدة بيانات ClamAV** | مصدر واحد | أكثر من 11,000,000 توقيع | محرك ClamAV | ~300 MB |

### توقيعات الهاش

أسرع طبقة كشف. يُشفَّر كل ملف عند الفحص ويُفحص مقابل قاعدة بيانات LMDB المحلية التي تحتوي على هاشات الملفات الضارة المعروفة:

- **abuse.ch MalwareBazaar** -- هاشات SHA-256 لعينات البرامج الضارة الحديثة (نافذة متحركة 48 ساعة)
- **abuse.ch URLhaus** -- هاشات SHA-256 للملفات المُوزَّعة عبر URLs ضارة
- **abuse.ch Feodo Tracker** -- هاشات SHA-256 لأحصنة طروادة المصرفية (Emotet وDridex وTrickBot)
- **abuse.ch ThreatFox** -- IOCs SHA-256 من تقديمات المجتمع
- **abuse.ch SSL Blacklist** -- بصمات SHA-1 لشهادات SSL الضارة
- **VirusShare** -- أكثر من 20,000,000 هاش MD5 (متاح مع تحديث `--full`)
- **قائمة الحظر المدمجة** -- هاشات مُشفَّرة لملف اختبار EICAR وWannaCry وNotPetya وEmotey

### قواعد YARA

قواعد مطابقة الأنماط التي تحدد البرامج الضارة بأنماط الكود والسلاسل النصية والهيكل بدلاً من الهاشات الدقيقة. هذا يلتقط متغيرات وعائلات البرامج الضارة:

- **القواعد المدمجة** -- 64 قاعدة منتقاة لبرامج الفدية وأحصنة طروادة والباب الخلفي وrootkit وعمال المنجم والـ webshells
- **Yara-Rules/rules** -- قواعد يُصانها المجتمع لـ Emotet وTrickBot وCobaltStrike وMirai وLockBit
- **Neo23x0/signature-base** -- قواعد عالية الجودة لـ APT29 وLazarus وتعدين العملات المشفرة والـ webshells
- **ReversingLabs YARA** -- قواعد مفتوحة المصدر بمستوى تجاري لأحصنة طروادة وبرامج الفدية والباب الخلفي
- **ESET IOC** -- قواعد تتبع APT لـ Turla وInterception والتهديدات المتقدمة الأخرى
- **InQuest** -- قواعد متخصصة للمستندات الضارة (استغلالات OLE وDDE)
- **Elastic Security** -- قواعد الكشف من فريق أبحاث التهديدات في Elastic
- **Google GCTI** -- قواعد YARA من استخبارات تهديدات Google Cloud

### موجات IOC

مؤشرات اختراق الشبكة للكشف عن الاتصالات بالبنية التحتية الضارة المعروفة:

- **IPsum** -- قائمة سمعة IP الضارة المجمَّعة (تسجيل متعدد المصادر)
- **FireHOL** -- قوائم حظر IP منتقاة على مستويات تهديد متعددة
- **Emerging Threats** -- قواعد Suricata/Snort مُحوَّلة إلى IOCs IP/نطاق
- **SANS ISC** -- موجات IP المشبوهة اليومية من Internet Storm Center
- **URLhaus** -- URLs ضارة نشطة للتصيد الاحتيالي وتوزيع البرامج الضارة

### قاعدة بيانات ClamAV

تكامل اختياري مع قاعدة بيانات فيروسات ClamAV، التي توفر أكبر مجموعة توقيعات مفتوحة المصدر:

- **main.cvd** -- توقيعات الفيروسات الأساسية
- **daily.cvd** -- التوقيعات المُحدَّثة يومياً
- **bytecode.cvd** -- توقيعات كشف bytecode

## هيكل دليل البيانات

تُخزَّن جميع بيانات التوقيعات تحت `~/.sd/signatures/`:

```
~/.sd/signatures/
  hashes/
    malware_bazaar.lmdb       # MalwareBazaar SHA-256
    urlhaus.lmdb              # URLhaus SHA-256
    feodo.lmdb                # Feodo Tracker SHA-256
    threatfox.lmdb            # ThreatFox IOCs
    virusshare.lmdb           # VirusShare MD5 (--full فقط)
    custom.lmdb               # هاشات مستوردة من المستخدم
  yara/
    builtin/                  # القواعد المدمجة (مشحونة مع الملف الثنائي)
    community/                # قواعد المجتمع المُنزَّلة
    custom/                   # القواعد المخصصة من المستخدم
    compiled.yarc             # ذاكرة مؤقت للقواعد المُجمَّعة مسبقاً
  ioc/
    ipsum.dat                 # سمعة IP لـ IPsum
    firehol.dat               # قوائم حظر FireHOL
    et_compromised.dat        # IPs Emerging Threats
    sans_isc.dat              # IPs مشبوهة SANS ISC
    urlhaus_urls.dat          # URLs ضارة URLhaus
  clamav/
    main.cvd                  # توقيعات ClamAV الرئيسية
    daily.cvd                 # تحديثات ClamAV اليومية
    bytecode.cvd              # توقيعات ClamAV bytecode
  metadata.json               # طوابع زمنية للتحديث ومعلومات الإصدار
```

::: tip
استخدم `sd info` لعرض الحالة الحالية لجميع قواعد بيانات التوقيعات، بما فيها أعداد المصادر وأوقات آخر تحديث واستخدام القرص.
:::

## الاستعلام عن حالة التوقيعات

```bash
sd info
```

```
SD Signature Database
  Hash signatures:    1,247,832 entries (7 sources)
  YARA rules:         38,847 rules (8 sources, 64 built-in)
  IOC indicators:     585,221 entries (5 sources)
  ClamAV signatures:  not installed
  Last updated:       2026-03-21 08:00:12 UTC
  Database version:   2026.0321.1
  Disk usage:         542 MB
```

## الخطوات التالية

- [تحديث التوقيعات](#update) -- الحفاظ على تحديث قواعد بياناتك
- [مصادر التوقيعات](#sources) -- معلومات تفصيلية عن كل مصدر
- [استيراد الهاشات](#import) -- إضافة قوائم هاش حظر خاصة بك
- [قواعد YARA المخصصة](#custom-rules) -- كتابة ونشر قواعد مخصصة

---

## تحديث التوقيعات {#update}

يُنزِّل الأمر `sd update` أحدث توقيعات التهديدات من جميع المصادر المُهيَّأة. التحديثات المنتظمة أمر بالغ الأهمية -- تظهر عينات البرامج الضارة الجديدة كل بضع دقائق، وقاعدة البيانات القديمة تترك ثغرات في الحماية.

### الاستخدام

```bash
sd update [OPTIONS]
```

### الخيارات

| العلم | المختصر | الافتراضي | الوصف |
|------|-------|---------|-------------|
| `--check-only` | | `false` | التحقق من التحديثات المتاحة دون تنزيلها |
| `--force` | `-f` | `false` | إجبار إعادة تنزيل جميع التوقيعات متجاهلاً الذاكرة المؤقتة |
| `--source` | `-s` | الكل | تحديث فئة مصدر محددة فقط: `hashes`, `yara`, `ioc`, `clamav` |
| `--full` | | `false` | تضمين مجموعات البيانات الكبيرة (VirusShare 20 مليون+ هاش MD5) |
| `--server-url` | | الرسمي | URL خادم تحديث مخصص |
| `--no-verify` | | `false` | تخطي التحقق من توقيع Ed25519 (غير موصى به) |
| `--timeout` | `-t` | `300` | مهلة التنزيل لكل مصدر بالثواني |
| `--parallel` | `-p` | `4` | عدد التنزيلات المتوازية |
| `--quiet` | `-q` | `false` | كتم مخرجات التقدم |

### كيف تعمل التحديثات

#### تدفق التحديث

```
sd update
  1. جلب metadata.json من خادم التحديث
  2. مقارنة الإصدارات المحلية مع الإصدارات البعيدة
  3. لكل مصدر قديم:
     a. تنزيل الفرق التدريجي (أو الملف الكامل إذا لم يكن هناك فرق متاح)
     b. التحقق من توقيع Ed25519
     c. تطبيقه على قاعدة البيانات المحلية
  4. إعادة تجميع قواعد YARA
  5. تحديث metadata.json المحلي
```

#### التحديثات التدريجية

يستخدم SD التحديثات التدريجية لتقليل استهلاك النطاق الترددي:

| نوع المصدر | طريقة التحديث | الحجم المعتاد |
|-------------|--------------|-------------|
| قواعد بيانات الهاش | فرق دلتا (إضافات + حذوفات) | 50-200 كيلوبايت |
| قواعد YARA | تصحيحات بأسلوب Git | 10-50 كيلوبايت |
| موجات IOC | استبدال كامل (ملفات صغيرة) | 1-5 ميجابايت |
| ClamAV | تحديثات cdiff تدريجية | 100-500 كيلوبايت |

عندما تكون التحديثات التدريجية غير متاحة (التثبيت الأول، أو التلف، أو `--force`)، يُنزَّل قاعدة البيانات الكاملة.

#### التحقق من توقيع Ed25519

يُتحقق من كل ملف مُنزَّل مقابل توقيع Ed25519 قبل تطبيقه. هذا يحمي من:

- **التلاعب** -- الملفات المُعدَّلة مرفوضة
- **الفساد** -- يُكشف عن التنزيلات غير المكتملة
- **هجمات إعادة التشغيل** -- لا يمكن إعادة تشغيل التوقيعات القديمة (التحقق من الطابع الزمني)

مفتاح التوقيع العام مُضمَّن في ملف `sd` الثنائي وقت التجميع.

::: warning
لا تستخدم `--no-verify` أبداً في الإنتاج. التحقق من التوقيع موجود لمنع هجمات سلسلة التوريد عبر خوادم تحديث مخترقة أو هجمات الرجل في المنتصف.
:::

### التحقق من التحديثات

لرؤية التحديثات المتاحة دون تنزيلها:

```bash
sd update --check-only
```

```
Checking for updates...
  MalwareBazaar:    update available (v2026.0321.2, +847 hashes)
  URLhaus:          up to date (v2026.0321.1)
  Feodo Tracker:    update available (v2026.0321.3, +12 hashes)
  ThreatFox:        up to date (v2026.0321.1)
  YARA Community:   update available (v2026.0320.1, +3 rules)
  IOC Feeds:        update available (v2026.0321.1, +1,204 indicators)
  ClamAV:           not configured

3 sources have updates available.
Run 'sd update' to download.
```

### خادم تحديث مخصص

للبيئات المعزولة عن الهواء أو المنظمات التي تُشغِّل مرآة خاصة:

```bash
sd update --server-url https://signatures.internal.corp/sd
```

ضبط الخادم بشكل دائم في `config.toml`:

```toml
[update]
server_url = "https://signatures.internal.corp/sd"
interval_hours = 6
auto_update = true
```

::: tip
استخدم أداة `sd-mirror` لإعداد مرآة توقيعات محلية. راجع [دليل الاستضافة الذاتية](https://github.com/Sylvode/sd-signatures) لمزيد من التفاصيل.
:::

### البديل بسكريبت Shell

للأنظمة التي لا يكون `sd` مثبتاً فيها، استخدم سكريبت Shell المرفق:

```bash
# تحديث قياسي (هاشات + YARA)
./tools/update-signatures.sh

# تحديث كامل يشمل VirusShare
./tools/update-signatures.sh --full

# تحديث الهاشات فقط
./tools/update-signatures.sh --source hashes

# تحديث قواعد YARA فقط
./tools/update-signatures.sh --source yara
```

### أمثلة

```bash
# تحديث قياسي
sd update

# إجبار إعادة تنزيل كامل لكل شيء
sd update --force

# تحديث قواعد YARA فقط
sd update --source yara

# تحديث كامل مع VirusShare (تنزيل كبير)
sd update --full

# الوضع الهادئ لمهام cron
sd update --quiet

# التحقق أولاً مما هو متاح
sd update --check-only

# استخدام خادم مخصص مع تزامن متوازٍ أعلى
sd update --server-url https://mirror.example.com --parallel 8
```

### أتمتة التحديثات

#### مع sd daemon

يتولى الـ daemon التحديثات تلقائياً. ضبط الفترة الزمنية:

```bash
sd daemon start --update-hours 4
```

#### مع cron

```bash
# تحديث التوقيعات كل 6 ساعات
0 */6 * * * /usr/local/bin/sd update --quiet 2>&1 | logger -t sd
```

#### مع systemd timer

```ini
# /etc/systemd/system/sd-update.timer
[Unit]
Description=SD Signature Update Timer

[Timer]
OnCalendar=*-*-* 00/6:00:00
RandomizedDelaySec=900
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl enable --now sd-update.timer
```

### الخطوات التالية

- [مصادر التوقيعات](#sources) -- تفاصيل حول كل مصدر استخبارات تهديدات
- [استيراد الهاشات](#import) -- إضافة قوائم هاش حظر مخصصة
- [الـ Daemon](/ar/sd/realtime/#daemon) -- التحديثات التلقائية في الخلفية
- [نظرة عامة على استخبارات التهديدات](/ar/sd/signatures/) -- نظرة عامة على بنية قاعدة البيانات

---

## مصادر التوقيعات {#sources}

يجمع SD استخبارات التهديدات من أكثر من 20 مصدراً مفتوحاً ومجتمعياً. توفر هذه الصفحة معلومات تفصيلية عن كل مصدر وتغطيته وتكرار تحديثه ونوع بياناته.

### مصادر abuse.ch

يوفر مشروع abuse.ch العديد من موجات التهديدات عالية الجودة والمتاحة مجاناً:

| المصدر | نوع البيانات | المحتوى | تكرار التحديث | الرخصة |
|--------|-----------|---------|-----------------|---------|
| **MalwareBazaar** | SHA-256 | عينات البرامج الضارة المُقدَّمة من باحثين حول العالم. نافذة متحركة لآخر 48 ساعة من أحدث التقديمات. | كل 5 دقائق | CC0 |
| **URLhaus** | SHA-256 | هاشات الملفات المرتبطة بـ URLs تُوزِّع البرامج الضارة. تغطي التنزيلات المُحرَّكة بالقيادة وحمولات التصيد الاحتيالي وإسقاط مجموعة الاستغلال. | كل ساعة | CC0 |
| **Feodo Tracker** | SHA-256 | أحصنة طروادة المصرفية والمحمِّلات: Emotet وDridex وTrickBot وQakBot وBazarLoader وIcedID. | كل 5 دقائق | CC0 |
| **ThreatFox** | SHA-256 | IOCs مُقدَّمة من المجتمع عبر عائلات برامج ضارة متعددة. تشمل هاشات الملفات والنطاقات وعناوين IP. | كل ساعة | CC0 |
| **SSL Blacklist** | SHA-1 (شهادة) | بصمات SHA-1 لشهادات SSL المستخدمة من قِبل خوادم C2 للـ botnet. تُستخدم لمطابقة IOC الشبكية. | يومياً | CC0 |

::: tip
جميع موجات abuse.ch متاحة دون تسجيل أو مفاتيح API. يُنزِّلها SD مباشرةً من نقاط نهاية API العامة.
:::

### VirusShare

| الحقل | التفاصيل |
|-------|---------|
| **نوع البيانات** | هاشات MD5 |
| **العدد** | أكثر من 20,000,000 |
| **المحتوى** | أحد أكبر مستودعات هاش البرامج الضارة العامة. يحتوي على هاشات MD5 مُنظَّمة في ملفات قائمة مُرقَّمة (VirusShare_00000.md5 حتى VirusShare_00500+.md5). |
| **تكرار التحديث** | تُضاف ملفات قائمة جديدة بشكل دوري |
| **الوصول** | مجاني (يتطلب علم `--full` بسبب حجم التنزيل) |
| **الرخصة** | مجاني للاستخدام غير التجاري |

::: warning
تنزيل VirusShare الكامل يبلغ حجمه حوالي 500 MB ويستغرق وقتاً طويلاً للاستيراد. استخدم `sd update --full` لتضمينه، أو `sd update` للتحديثات القياسية بدون VirusShare.
:::

### مصادر قواعد YARA

| المصدر | عدد القواعد | مجال التركيز | الجودة |
|--------|-----------|------------|---------|
| **القواعد المدمجة** | 64 | برامج الفدية وأحصنة طروادة والباب الخلفي وrootkit وعمال المنجم والـ webshells عبر لينكس وماك أو إس وويندوز | منتقاة من فريق SD |
| **Yara-Rules/rules** | مجتمعي | Emotet وTrickBot وCobaltStrike وMirai وLockBit والـ APTs | يُصانه المجتمع |
| **Neo23x0/signature-base** | حجم كبير | APT29 ومجموعة Lazarus وتعدين العملات المشفرة والـ webshells وعائلات برامج الفدية | جودة عالية، Florian Roth |
| **ReversingLabs YARA** | تجاري المستوى | أحصنة طروادة وبرامج الفدية والباب الخلفي وأدوات الاختراق وثغرات الاستغلال | مستوى احترافي، مفتوح المصدر |
| **Elastic Security** | متزايد | قواعد كشف نقطة النهاية تغطي تهديدات ويندوز ولينكس وماك أو إس | فريق أبحاث تهديدات Elastic |
| **Google GCTI** | انتقائي | قواعد عالية الثقة من استخبارات تهديدات Google Cloud | جودة عالية جداً |
| **ESET IOC** | انتقائي | تتبع APT: Turla وInterception وInvisiMole والتهديدات المتقدمة الأخرى | مركّز على APT |
| **InQuest** | متخصص | المستندات الضارة: استغلالات OLE وحقن DDE والبرامج الضارة المستندة إلى الماكرو | خاص بالمستندات |

#### فئات قواعد YARA

مجموعة القواعد المدمجة تغطي فئات البرامج الضارة التالية:

| الفئة | عائلات مثالية | تغطية المنصة |
|----------|-----------------|------------------|
| برامج الفدية | WannaCry وLockBit وConti وREvil وAkira وBlackCat | ويندوز، لينكس |
| أحصنة طروادة | Emotet وTrickBot وQakBot وAgent Tesla وRedLine | ويندوز |
| الباب الخلفي | CobaltStrike وMetasploit وShadowPad وPlugX | متعدد المنصات |
| Rootkit | Reptile وDiamorphine وHorse Pill | لينكس |
| عمال المنجم | XMRig ومتغيرات CCMiner | متعدد المنصات |
| Webshells | China Chopper وWSO وb374k وc99 وr57 | متعدد المنصات |
| APTs | APT29 وLazarus وTurla وSandworm وOceanLotus | متعدد المنصات |
| ثغرات الاستغلال | EternalBlue وPrintNightmare وحمولات Log4Shell | متعدد المنصات |
| أدوات الاختراق | Mimikatz وRubeus وBloodHound وImpacket | ويندوز |
| المستندات | ماكرو Office الضار واستغلالات PDF واستغلالات RTF | متعدد المنصات |

### مصادر موجات IOC

| المصدر | نوع المؤشر | العدد | المحتوى | تكرار التحديث |
|--------|---------------|-------|---------|-----------------|
| **IPsum** | عناوين IP | أكثر من 150,000 | سمعة IP الضارة المجمَّعة من أكثر من 50 قائمة حظر. تسجيل متعدد المستويات (المستوى 1-8 بناءً على عدد القوائم التي تستشهد بـ IP). | يومياً |
| **FireHOL** | عناوين IP | أكثر من 200,000 | قوائم حظر IP منتقاة مُنظَّمة حسب مستوى التهديد (المستوى 1 إلى 4). المستويات الأعلى لها معايير أكثر صرامة للإدراج. | كل 6 ساعات |
| **Emerging Threats** | عناوين IP | أكثر من 100,000 | IPs مستخرجة من قواعد IDS Suricata وSnort. تغطي C2 للـ botnet والمسح وإجبار كلمة المرور ومحاولات الاستغلال. | يومياً |
| **SANS ISC** | عناوين IP | أكثر من 50,000 | IPs مشبوهة من شبكة استشعار DShield الخاصة بـ Internet Storm Center. | يومياً |
| **URLhaus (URLs)** | URLs | أكثر من 85,000 | URLs ضارة نشطة تُستخدم لتوزيع البرامج الضارة والتصيد الاحتيالي وتسليم الاستغلال. | كل ساعة |

### قاعدة بيانات ClamAV

| الحقل | التفاصيل |
|-------|---------|
| **نوع البيانات** | توقيعات متعددة التنسيق (هاش، bytecode، regex، منطقي) |
| **العدد** | أكثر من 11,000,000 توقيع |
| **الملفات** | `main.cvd` (أساسي)، `daily.cvd` (تحديثات يومية)، `bytecode.cvd` (قواعد bytecode) |
| **المحتوى** | أكبر قاعدة بيانات توقيعات فيروسات مفتوحة المصدر. تغطي الفيروسات وأحصنة طروادة والديدان والتصيد الاحتيالي والـ PUAs. |
| **تكرار التحديث** | عدة مرات يومياً |
| **الوصول** | مجاني عبر freshclam أو التنزيل المباشر |

لتمكين تكامل ClamAV:

```bash
# استيراد قواعد بيانات ClamAV
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

انظر [استيراد الهاشات](#import) لتعليمات استيراد ClamAV التفصيلية.

### إعداد المصدر

تمكين أو تعطيل المصادر الفردية في `config.toml`:

```toml
[signatures.sources]
malware_bazaar = true
urlhaus = true
feodo_tracker = true
threatfox = true
ssl_blacklist = true
virusshare = false          # تمكين بـ sd update --full
builtin_rules = true
yara_community = true
neo23x0 = true
reversinglabs = true
elastic = true
gcti = true
eset = true
inquest = true
ipsum = true
firehol = true
emerging_threats = true
sans_isc = true
clamav = false              # تمكين بعد استيراد قواعد بيانات ClamAV
```

### الخطوات التالية

- [تحديث التوقيعات](#update) -- تنزيل وتحديث جميع المصادر
- [استيراد الهاشات](#import) -- إضافة هاشات مخصصة وقواعد بيانات ClamAV
- [قواعد YARA المخصصة](#custom-rules) -- كتابة قواعد الكشف الخاصة بك
- [نظرة عامة على استخبارات التهديدات](/ar/sd/signatures/) -- البنية المعمارية وتخطيط دليل البيانات

---

## استيراد الهاشات {#import}

يتيح لك SD استيراد قوائم هاش حظر مخصصة وقواعد بيانات توقيعات ClamAV لتوسيع تغطية الكشف باستخدام استخبارات التهديدات الخاصة بك أو قوائم الحظر التنظيمية.

### استيراد الهاشات المخصصة

#### الاستخدام

```bash
sd import [OPTIONS] <FILE>
```

#### الخيارات

| العلم | المختصر | الافتراضي | الوصف |
|------|-------|---------|-------------|
| `--format` | `-f` | اكتشاف تلقائي | تنسيق الهاش: `sha256`, `sha1`, `md5`, `auto` |
| `--label` | `-l` | اسم الملف | تسمية مجموعة الاستيراد |
| `--replace` | | `false` | استبدال الإدخالات الموجودة بنفس التسمية |
| `--dry-run` | | `false` | التحقق من الملف دون استيراد |
| `--quiet` | `-q` | `false` | كتم مخرجات التقدم |

#### تنسيقات ملفات الهاش المدعومة

يقبل SD عدة تنسيقات شائعة:

**قائمة عادية** -- هاش واحد لكل سطر:

```
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

**هاش مع تسمية** -- هاش متبوع بمسافة ووصف اختياري:

```
e3b0c44298fc1c149afbf4c8996fb924  empty_file
d7a8fbb307d7809469ca9abcb0082e4f  known_malware_sample
```

**تنسيق CSV** -- مفصول بفواصل مع ترويسات:

```csv
hash,family,source
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855,Emotet,internal
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592,TrickBot,partner
```

**أسطر التعليق** -- الأسطر التي تبدأ بـ `#` يتم تجاهلها:

```
# Custom blocklist - updated 2026-03-21
# Source: internal threat hunting team
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

::: tip
يُكتشف تنسيق الهاش تلقائياً بناءً على الطول: 32 حرفاً = MD5, 40 حرفاً = SHA-1, 64 حرفاً = SHA-256. استخدم `--format` للتجاوز في حالة فشل الاكتشاف.
:::

#### أمثلة الاستيراد

```bash
# استيراد قائمة هاش SHA-256
sd import threat_hashes.txt

# استيراد مع تنسيق صريح وتسمية
sd import --format md5 --label "partner-feed-2026Q1" partner_hashes.txt

# تشغيل جاف للتحقق من الملف
sd import --dry-run suspicious_hashes.csv

# استبدال مجموعة استيراد موجودة
sd import --replace --label "daily-feed" today_hashes.txt
```

#### مخرجات الاستيراد

```
Importing hashes from threat_hashes.txt...
  Format:    SHA-256 (auto-detected)
  Label:     threat_hashes
  Total:     1,247 lines
  Valid:     1,203 hashes
  Skipped:   44 (duplicates: 38, invalid: 6)
  Imported:  1,203 new entries
  Database:  ~/.sd/signatures/hashes/custom.lmdb
```

### استيراد قواعد بيانات ClamAV

#### الاستخدام

```bash
sd import-clamav [OPTIONS] <FILE>
```

#### الخيارات

| العلم | المختصر | الافتراضي | الوصف |
|------|-------|---------|-------------|
| `--type` | `-t` | اكتشاف تلقائي | نوع قاعدة البيانات: `cvd`, `cld`, `hdb`, `hsb`, `auto` |
| `--quiet` | `-q` | `false` | كتم مخرجات التقدم |

#### تنسيقات ClamAV المدعومة

| التنسيق | الامتداد | الوصف |
|--------|-----------|-------------|
| **CVD** | `.cvd` | قاعدة بيانات فيروسات ClamAV (مضغوطة، موقَّعة) |
| **CLD** | `.cld` | قاعدة بيانات ClamAV المحلية (تحديثات تدريجية) |
| **HDB** | `.hdb` | قاعدة بيانات هاش MD5 (نص عادي) |
| **HSB** | `.hsb` | قاعدة بيانات هاش SHA-256 (نص عادي) |
| **NDB** | `.ndb` | تنسيق توقيع مُوسَّع (مستند إلى المحتوى) |

::: warning
قد تكون ملفات CVD/CLD كبيرة جداً. ملف `main.cvd` وحده يحتوي على أكثر من 6 ملايين توقيع ويتطلب حوالي 300 ميجابايت من مساحة القرص بعد الاستيراد.
:::

#### أمثلة استيراد ClamAV

```bash
# استيراد قاعدة بيانات ClamAV الرئيسية
sd import-clamav /var/lib/clamav/main.cvd

# استيراد قاعدة بيانات التحديث اليومي
sd import-clamav /var/lib/clamav/daily.cvd

# استيراد قاعدة بيانات هاش نصية عادية
sd import-clamav custom_sigs.hdb

# استيراد قاعدة بيانات هاش SHA-256
sd import-clamav my_hashes.hsb
```

#### إعداد تكامل ClamAV

لاستخدام توقيعات ClamAV مع SD:

1. تثبيت freshclam (مُحدِّث ClamAV):

```bash
# Debian/Ubuntu
sudo apt install clamav

# macOS
brew install clamav

# Fedora/RHEL
sudo dnf install clamav-update
```

2. تنزيل قواعد البيانات:

```bash
sudo freshclam
```

3. الاستيراد إلى SD:

```bash
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

4. تمكين ClamAV في الإعدادات:

```toml
[signatures.sources]
clamav = true
```

### إدارة الهاشات المستوردة

عرض مجموعات الهاش المستوردة:

```bash
sd info --imports
```

```
Custom Hash Imports:
  threat_hashes       1,203 SHA-256  imported 2026-03-21
  partner-feed-2026Q1   847 MD5      imported 2026-03-15
  daily-feed          2,401 SHA-256  imported 2026-03-21

ClamAV Imports:
  main.cvd            6,234,109 sigs  imported 2026-03-20
  daily.cvd           1,847,322 sigs  imported 2026-03-21
```

إزالة مجموعة مستوردة:

```bash
sd import --remove --label "partner-feed-2026Q1"
```

### الخطوات التالية

- [قواعد YARA المخصصة](#custom-rules) -- كتابة قواعد كشف مستندة إلى الأنماط
- [مصادر التوقيعات](#sources) -- جميع مصادر استخبارات التهديدات المتاحة
- [تحديث التوقيعات](#update) -- الحفاظ على تحديث قواعد البيانات
- [نظرة عامة على استخبارات التهديدات](/ar/sd/signatures/) -- بنية قاعدة البيانات

---

## قواعد YARA المخصصة {#custom-rules}

YARA هي لغة مطابقة أنماط مصممة للكشف عن البرامج الضارة. يدعم SD تحميل قواعد YARA المخصصة إلى جانب القواعد المدمجة وقواعد المجتمع، مما يتيح لك إنشاء منطق كشف مُصمَّم خصيصاً لمشهد التهديدات الخاص بك.

### موقع ملفات القواعد

ضع قواعد YARA المخصصة في دليل `~/.sd/yara/`:

```
~/.sd/yara/
  custom_ransomware.yar
  internal_threats.yar
  compliance_checks.yar
```

يُحمِّل SD جميع ملفات `.yar` و`.yara` من هذا الدليل عند بدء التشغيل وأثناء تحديثات التوقيعات. تُجمَّع القواعد في ذاكرة مؤقت محسَّنة (`compiled.yarc`) للمسح السريع.

::: tip
الدلائل الفرعية مدعومة. نظِّم القواعد حسب الفئة لإدارة أسهل:
```
~/.sd/yara/
  ransomware/
    lockbit_variant.yar
    custom_encryptor.yar
  webshells/
    internal_webshell.yar
  compliance/
    pii_detection.yar
```
:::

### بنية قاعدة YARA

تتكون قاعدة YARA من ثلاثة أقسام: **meta** و**strings** و**condition**.

#### الهيكل الأساسي للقاعدة

```yara
rule Detect_CustomMalware : trojan
{
    meta:
        author = "Security Team"
        description = "Detects custom trojan used in targeted attack"
        severity = "high"
        date = "2026-03-21"
        reference = "https://internal.wiki/incident-2026-042"

    strings:
        $magic = { 4D 5A 90 00 }              // PE header (hex bytes)
        $str1 = "cmd.exe /c" ascii nocase      // ASCII string, case-insensitive
        $str2 = "powershell -enc" ascii nocase
        $str3 = "C:\\Users\\Public\\payload" wide  // UTF-16 string
        $mutex = "Global\\CustomMutex_12345"
        $regex = /https?:\/\/[a-z0-9]{8,12}\.onion/ // Regex pattern

    condition:
        $magic at 0 and
        (2 of ($str*)) and
        ($mutex or $regex)
}
```

#### عناصر البنية الأساسية

| العنصر | البنية | الوصف |
|---------|--------|-------------|
| سلاسل ست عشرية | `{ 4D 5A ?? 00 }` | أنماط بايت مع أحرف بدل (`??`) |
| سلاسل نصية | `"text" ascii` | سلاسل ASCII عادية |
| سلاسل عريضة | `"text" wide` | سلاسل مُرمَّزة بـ UTF-16LE |
| غير حساس للحالة | `"text" nocase` | مطابقة بغض النظر عن الحالة |
| تعبير منتظم | `/pattern/` | أنماط التعبيرات المنتظمة |
| وسوم | `rule Name : tag1 tag2` | وسوم التصنيف |
| حجم الملف | `filesize < 1MB` | شرط على حجم الملف |
| نقطة الدخول | `entrypoint` | إزاحة نقطة دخول PE/ELF |
| عند إزاحة | `$str at 0x100` | سلسلة عند إزاحة محددة |
| في نطاق | `$str in (0..1024)` | سلسلة ضمن نطاق بايت |
| عدد | `#str > 3` | عدد تكرارات السلسلة |

#### مستويات الخطورة

يقرأ SD حقل `severity` في meta لتحديد تصنيف التهديد:

| الخطورة | حكم SD |
|----------|---------------|
| `critical` | MALICIOUS |
| `high` | MALICIOUS |
| `medium` | SUSPICIOUS |
| `low` | SUSPICIOUS |
| (غير محددة) | SUSPICIOUS |

### أمثلة القواعد

#### كشف سكريبت مشبوه

```yara
rule Suspicious_PowerShell_Download : script
{
    meta:
        author = "Security Team"
        description = "PowerShell script downloading and executing remote content"
        severity = "high"

    strings:
        $dl1 = "Invoke-WebRequest" ascii nocase
        $dl2 = "Net.WebClient" ascii nocase
        $dl3 = "DownloadString" ascii nocase
        $dl4 = "DownloadFile" ascii nocase
        $exec1 = "Invoke-Expression" ascii nocase
        $exec2 = "iex(" ascii nocase
        $exec3 = "Start-Process" ascii nocase
        $enc = "-EncodedCommand" ascii nocase
        $bypass = "-ExecutionPolicy Bypass" ascii nocase

    condition:
        filesize < 5MB and
        (any of ($dl*)) and
        (any of ($exec*) or $enc or $bypass)
}
```

#### كشف عمال تعدين العملات المشفرة

```yara
rule Crypto_Miner_Strings : miner
{
    meta:
        author = "Security Team"
        description = "Detects cryptocurrency mining software"
        severity = "medium"

    strings:
        $pool1 = "stratum+tcp://" ascii
        $pool2 = "stratum+ssl://" ascii
        $pool3 = "pool.minexmr.com" ascii
        $pool4 = "xmrpool.eu" ascii
        $algo1 = "cryptonight" ascii nocase
        $algo2 = "randomx" ascii nocase
        $algo3 = "ethash" ascii nocase
        $wallet = /[48][0-9AB][1-9A-HJ-NP-Za-km-z]{93}/ ascii  // Monero address

    condition:
        (any of ($pool*)) or
        ((any of ($algo*)) and $wallet)
}
```

#### كشف Webshells

```yara
rule PHP_Webshell_Generic : webshell
{
    meta:
        author = "Security Team"
        description = "Generic PHP webshell detection"
        severity = "critical"

    strings:
        $php = "<?php" ascii nocase
        $eval1 = "eval(" ascii nocase
        $eval2 = "assert(" ascii nocase
        $eval3 = "preg_replace" ascii nocase
        $input1 = "$_GET[" ascii
        $input2 = "$_POST[" ascii
        $input3 = "$_REQUEST[" ascii
        $input4 = "$_COOKIE[" ascii
        $cmd1 = "system(" ascii nocase
        $cmd2 = "passthru(" ascii nocase
        $cmd3 = "shell_exec(" ascii nocase
        $cmd4 = "exec(" ascii nocase
        $obf1 = "base64_decode" ascii nocase
        $obf2 = "str_rot13" ascii nocase
        $obf3 = "gzinflate" ascii nocase

    condition:
        $php and
        (any of ($eval*)) and
        (any of ($input*)) and
        (any of ($cmd*) or any of ($obf*))
}
```

### اختبار القواعد

تحقق من قواعدك قبل نشرها:

```bash
# التحقق من تجميع ملف قاعدة (التحقق من البنية)
sd yara validate ~/.sd/yara/custom_ransomware.yar

# اختبار قاعدة مقابل ملف محدد
sd yara test ~/.sd/yara/custom_ransomware.yar /path/to/sample

# اختبار جميع القواعد المخصصة مقابل دليل من العينات
sd yara test ~/.sd/yara/ /path/to/samples/ --recursive

# مسح تجريبي باستخدام القواعد المخصصة فقط
sd scan --yara-only --yara-path ~/.sd/yara/ /path/to/test
```

::: warning
اختبر دائماً القواعد الجديدة مقابل مجموعة من الملفات النظيفة المعروفة للتحقق من النتائج الإيجابية الكاذبة قبل النشر في مراقبة الإنتاج.
:::

### إعادة تحميل القواعد

بعد إضافة أو تعديل القواعد، أعد التحميل دون إعادة تشغيل الـ daemon:

```bash
# إعادة تجميع وإعادة تحميل القواعد
sd yara reload

# إذا كان يعمل كـ daemon، أرسل SIGHUP
kill -HUP $(cat ~/.sd/sd.pid)
```

### المساهمة بالقواعد

شارك قواعدك مع مجتمع SD:

1. Fork مستودع [sd-signatures](https://github.com/Sylvode/sd-signatures)
2. أضف قاعدتك إلى دليل الفئة المناسب
3. أدرج حقول `meta` شاملة (author، description، severity، reference)
4. اختبر مقابل عينات ضارة وملفات نظيفة
5. قدِّم pull request مع هاشات العينات للتحقق

### الخطوات التالية

- [مصادر التوقيعات](#sources) -- مصادر قواعد YARA المجتمعية والخارجية
- [استيراد الهاشات](#import) -- إضافة قوائم حظر مستندة إلى الهاش
- [تحديث التوقيعات](#update) -- الحفاظ على تحديث جميع القواعد
- [نظرة عامة على استخبارات التهديدات](/ar/sd/signatures/) -- بنية التوقيعات الكاملة
