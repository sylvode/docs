---
title: التثبيت
description: تثبيت SD على لينكس أو ماك أو إس أو ويندوز WSL2 باستخدام سكريبت التثبيت أو Cargo أو البناء من المصدر أو Docker.
---
# التثبيت

يدعم SD أربع طرق للتثبيت. اختر الطريقة الأنسب لسير عملك.

::: tip موصى به
**سكريبت التثبيت** هو أسرع طريقة للبدء. يكشف منصتك ويُنزّل الملف الثنائي الصحيح ويضعه في مسار PATH.
:::

## المتطلبات المسبقة

| المتطلب | الحد الأدنى | ملاحظات |
|-------------|---------|-------|
| نظام التشغيل | لينكس (x86_64، aarch64)، ماك أو إس (12+)، ويندوز (WSL2) | لينكس الأصلي غير مدعوم |
| مساحة القرص | 200 MB | ~50 MB ملف ثنائي + ~150 MB قاعدة بيانات التوقيعات |
| الذاكرة العشوائية | 512 MB | يُوصى بـ 2 GB+ لفحص الأدلة الكبيرة |
| Rust (للبناء من المصدر فقط) | 1.98 | غير مطلوب للسكريبت أو تثبيت Docker |
| Git (للبناء من المصدر فقط) | 2.30+ | لاستنساخ المستودع |
| Docker (لـ Docker فقط) | 20.10+ | أو Podman 3.0+ |

## الطريقة 1: سكريبت التثبيت (موصى به)

يُنزّل سكريبت التثبيت أحدث إصدار ثنائي لمنصتك ويضعه في `/usr/local/bin`.

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

لتثبيت إصدار محدد:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash -s -- --version v0.3.0
```

يدعم السكريبت متغيرات البيئة التالية:

| المتغير | الافتراضي | الوصف |
|----------|---------|-------------|
| `INSTALL_DIR` | `/usr/local/bin` | دليل التثبيت المخصص |
| `VERSION` | `latest` | إصدار محدد |
| `ARCH` | يُكشف تلقائياً | تجاوز المعمارية (`x86_64`، `aarch64`) |

## الطريقة 2: تثبيت Cargo

إذا كان Rust مثبتاً، يمكنك التثبيت مباشرةً من crates.io:

```bash
# Homebrew (macOS/Linux)
brew install sylvode/tap/sd

# Scoop (Windows)
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd

# Or build from source (do not use crates.io `sd`)
git clone https://github.com/sylvode/sd.git && cd sd && cargo build --release
```

هذا يُجمع من المصدر ويضع الملف الثنائي `sd` في `~/.cargo/bin/`.

::: warning تبعيات البناء
يُجمع تثبيت Cargo تبعيات أصلية. على Debian/Ubuntu قد تحتاج إلى:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
على ماك أو إس، يلزم وجود Xcode Command Line Tools:
```bash
xcode-select --install
```
:::

## الطريقة 3: البناء من المصدر

استنسخ المستودع وابنه في وضع الإصدار:

```bash
git clone https://github.com/sylvode/sd.git
cd sd
cargo build --release
```

الملف الثنائي موجود في `target/release/sd`. انسخه إلى مسار PATH:

```bash
sudo cp target/release/sd /usr/local/bin/sd
```

### خيارات البناء

| علم الميزة | الافتراضي | الوصف |
|-------------|---------|-------------|
| *(default)* | enabled | YARA-X, hash/heuristic scan, `sd tui` terminal UI |
| `ebpf` | optional (Linux) | eBPF kernel runtime monitoring (`--features ebpf`) |

للبناء مع دعم استنتاج التعلم الآلي:

```bash
cargo build --release --features ebpf
# Note: ONNX ML is a library feature in prx-sd-heuristic (`onnx`), not a CLI flag.
```

لبناء واجهة المستخدم الرسومية:

```bash
# Terminal UI is built into the default `sd` binary:
sd tui
```

## الطريقة 4: Docker

اسحب صورة Docker الرسمية:

```bash
docker pull ghcr.io/sylvode/sd:latest
```

شغّل فحصاً بتثبيت دليل الهدف:

```bash
docker run --rm -v /path/to/scan:/scan ghcr.io/sylvode/sd:latest scan /scan --recursive
```

للمراقبة في الوقت الفعلي، شغّل كوحيد خدمة:

```bash
docker run -d \
  --name sd \
  --restart unless-stopped \
  -v /home:/watch/home:ro \
  -v /tmp:/watch/tmp:ro \
  ghcr.io/sylvode/sd:latest \
  monitor /watch/home /watch/tmp
```

::: tip Docker Compose
يتوفر ملف `docker-compose.yml` في جذر المستودع لعمليات النشر الإنتاجية مع تحديثات تلقائية للتوقيعات.
:::

## ملاحظات المنصة

### لينكس

يعمل SD على أي توزيعة لينكس حديثة. للمراقبة في الوقت الفعلي، يُستخدم نظام الفرعي `inotify`. قد تحتاج إلى زيادة حد المراقبة لشجرات الأدلة الكبيرة:

```bash
echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

يتطلب كشف Rootkit وفحص الذاكرة صلاحيات الجذر.

### ماك أو إس

يستخدم SD FSEvents للمراقبة في الوقت الفعلي على ماك أو إس. كلٌّ من Apple Silicon (aarch64) وIntel (x86_64) مدعومان. يكشف سكريبت التثبيت معماريتك تلقائياً.

::: warning macOS Gatekeeper
إذا حجب macOS الملف الثنائي، أزل سمة الحجر الصحي:
```bash
xattr -d com.apple.quarantine /usr/local/bin/sd
```
:::

### ويندوز (WSL2)

يعمل SD داخل WSL2 باستخدام الملف الثنائي للينكس. ثبّت WSL2 مع توزيعة لينكس أولاً، ثم اتبع خطوات تثبيت لينكس. دعم ويندوز الأصلي مخطط لإصدار مستقبلي.

## التحقق من التثبيت

بعد التثبيت، تحقق من عمل `sd`:

```bash
sd --version
```

المخرجات المتوقعة:

```
sd 0.3.0
```

تحقق من حالة النظام الكاملة بما فيها قاعدة بيانات التوقيعات:

```bash
sd info
```

يعرض هذا الإصدار المثبت وعدد التوقيعات وعدد قواعد YARA ومسارات قاعدة البيانات.

## إلغاء التثبيت

### سكريبت / تثبيت Cargo

```bash
# إزالة الملف الثنائي
sudo rm /usr/local/bin/sd
# أو إذا ثُبِّت عبر Cargo
rm -f ~/.local/bin/sd

# إزالة قاعدة بيانات التوقيعات والإعدادات
rm -rf ~/.config/sd
rm -rf ~/.local/share/sd
```

### Docker

```bash
docker stop sd && docker rm sd
docker rmi ghcr.io/sylvode/sd:latest
```

## الخطوات التالية

- [البداية السريعة](#quickstart) -- ابدأ الفحص في 5 دقائق
- [فحص الملفات والأدلة](/ar/sd/scanning/#file-scan) -- مرجع كامل لأمر `sd scan`
- [نظرة عامة على محرك الكشف](/ar/sd/detection/) -- فهم خط الأنابيب متعدد الطبقات

---

## البداية السريعة {#quickstart}

يأخذك هذا الدليل من الصفر إلى فحصك الأول للبرامج الضارة في أقل من 5 دقائق. بحلول النهاية، ستكون قد ثبّتت SD وحدّثت التوقيعات وشغّلت المراقبة في الوقت الفعلي.

::: tip المتطلبات المسبقة
تحتاج إلى نظام لينكس أو ماك أو إس مع تثبيت `curl`. انظر [دليل التثبيت](/ar/sd/getting-started/installation) للطرق الأخرى وتفاصيل المنصة.
:::

### الخطوة 1: تثبيت SD

نزّل وثبّت أحدث إصدار باستخدام سكريبت التثبيت:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

تحقق من التثبيت:

```bash
sd --version
```

يجب أن ترى مخرجات مثل:

```
sd 0.3.0
```

### الخطوة 2: تحديث قاعدة بيانات التوقيعات

يأتي SD مع قائمة حظر مدمجة، لكنك تحتاج إلى تنزيل أحدث استخبارات التهديدات للحماية الكاملة. يجلب أمر `update` توقيعات الهاش وقواعد YARA من جميع المصادر المُهيَّأة:

```bash
sd update
```

المخرجات المتوقعة:

```
[INFO] Updating hash signatures...
[INFO]   MalwareBazaar: 12,847 hashes (last 48h)
[INFO]   URLhaus: 8,234 hashes
[INFO]   Feodo Tracker: 1,456 hashes
[INFO]   ThreatFox: 5,891 hashes
[INFO] Updating YARA rules...
[INFO]   Built-in rules: 64
[INFO]   Yara-Rules/rules: 12,400
[INFO]   Neo23x0/signature-base: 8,200
[INFO]   ReversingLabs: 9,500
[INFO]   ESET IOC: 3,800
[INFO]   InQuest: 4,836
[INFO] Signature database updated successfully.
[INFO] Total: 28,428 hashes, 38,800 YARA rules
```

::: tip التحديث الكامل
لتضمين قاعدة بيانات VirusShare الكاملة (أكثر من 20 مليون هاش MD5)، شغّل:
```bash
sd update --full
```
يستغرق هذا وقتاً أطول لكنه يوفر تغطية هاش قصوى.
:::

### الخطوة 3: فحص ملف أو دليل

فحص ملف مشبوه واحد:

```bash
sd scan /path/to/suspicious_file
```

فحص دليل كامل بشكل متكرر:

```bash
sd scan /home --recursive
```

مثال على مخرجات دليل نظيف:

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 0
Status:  CLEAN

Duration: 2.3s
```

مثال على مخرجات عند اكتشاف تهديدات:

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 2

  [MALICIOUS] /home/user/downloads/invoice.exe
    Match: SHA-256 hash (MalwareBazaar)
    Family: Emotet
    Action: None (use --auto-quarantine to isolate)

  [SUSPICIOUS] /home/user/downloads/tool.bin
    Match: Heuristic analysis
    Score: 45/100
    Findings: High entropy (7.8), UPX packed
    Action: None

Duration: 3.1s
```

### الخطوة 4: مراجعة النتائج واتخاذ الإجراء

للحصول على تقرير JSON تفصيلي مناسب للأتمتة أو استيعاب السجلات:

```bash
sd scan /home --recursive --json
```

```json
{
  "scan_id": "a1b2c3d4",
  "timestamp": "2026-03-21T10:00:00Z",
  "files_scanned": 1847,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "detection_layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924..."
    }
  ],
  "duration_ms": 3100
}
```

لعزل التهديدات المكتشفة تلقائياً أثناء الفحص:

```bash
sd scan /home --recursive --auto-quarantine
```

تُنقل الملفات المعزولة إلى دليل مشفر آمن. يمكنك سردها واستعادتها:

```bash
# سرد الملفات المعزولة
sd quarantine list

# استعادة ملف بمعرف العزل الخاص به
sd quarantine restore QR-20260321-001
```

::: warning العزل
الملفات المعزولة مشفرة ولا يمكن تنفيذها عن طريق الخطأ. استخدم `sd quarantine restore` فقط إذا كنت متأكداً من أن الملف نتيجة إيجابية كاذبة.
:::

### الخطوة 5: تمكين المراقبة في الوقت الفعلي

ابدأ شاشة الوقت الفعلي لمراقبة الأدلة بحثاً عن الملفات الجديدة أو المعدلة:

```bash
sd monitor /home /tmp /var/www
```

تعمل الشاشة في المقدمة وتفحص الملفات عند إنشائها أو تغييرها:

```
[INFO] Monitoring 3 directories...
[INFO] Press Ctrl+C to stop.
[2026-03-21 10:05:32] SCAN /home/user/downloads/update.bin → CLEAN
[2026-03-21 10:07:15] SCAN /tmp/payload.sh → [MALICIOUS] YARA: linux_backdoor_reverse_shell
```

لتشغيل الشاشة كخدمة في الخلفية:

```bash
# تثبيت وتشغيل خدمة systemd
sd service install
sd service start

# التحقق من حالة الخدمة
sd service status
```

### ما لديك الآن

بعد إتمام هذه الخطوات، يمتلك نظامك:

| المكوّن | الحالة |
|-----------|--------|
| الملف الثنائي `sd` | مثبّت في PATH |
| قاعدة بيانات الهاش | أكثر من 28,000 هاش SHA-256/MD5 في LMDB |
| قواعد YARA | أكثر من 38,800 قاعدة من 8 مصادر |
| شاشة الوقت الفعلي | تراقب الأدلة المحددة |

### الخطوات التالية

- [فحص الملفات والأدلة](/ar/sd/scanning/#file-scan) -- استكشاف جميع خيارات `sd scan` بما فيها الخيوط والاستثناءات وحدود الحجم
- [فحص الذاكرة](/ar/sd/scanning/#memory-scan) -- فحص ذاكرة العملية الجارية بحثاً عن التهديدات الموجودة في الذاكرة
- [كشف Rootkit](/ar/sd/scanning/#rootkit) -- التحقق من rootkit على مستوى النواة ومستوى المستخدم
- [محرك الكشف](/ar/sd/detection/) -- فهم كيفية عمل خط الأنابيب متعدد الطبقات
- [قواعد YARA](/ar/sd/detection/#yara-rules) -- تعلم عن مصادر القواعد والقواعد المخصصة
