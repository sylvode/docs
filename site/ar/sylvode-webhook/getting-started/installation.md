# التثبيت

يُوزَّع Sylvode Webhook كأرشيفات إصدارات وصورة حاوية وشيفرة مصدرية. يحتوي كل شكل منها على ملفين تنفيذيين: `sylvode-webhook` والملف القديم `openpr-webhook`، الذي يشغّل البرنامج نفسه ويكتب سطر إهمال واحدًا إلى stderr لكل عملية (ولن يُزال قبل v2.0).

## المتطلبات المسبقة

- نسخة Sylvode قيد التشغيل تستطيع إرسال تسليمات webhook إلى هذه الخدمة
- للبناء من المصدر: سلسلة أدوات Rust تدعم إصدار 2024 (Rust 1.85 أو أحدث)

## أرشيفات الإصدارات

ينشر كل إصدار `sylvode-webhook-<platform>.tar.gz` مع ملف `.sha256` مطابق للمنصات التالية:

- `linux-amd64`
- `linux-arm64`
- `macos-amd64`
- `macos-arm64`

يحتوي كل أرشيف على الملفين التنفيذيين `sylvode-webhook` و`openpr-webhook` كليهما. ويُنشر الأرشيف نفسه أيضًا باسم `openpr-webhook-<platform>.tar.gz` مع ملف `.sha256` خاص به. نزّل من [صفحة الإصدارات](https://github.com/sylvode/sylvode/releases).

## صورة الحاوية

```bash
docker run -v ./config.toml:/etc/sylvode-webhook/config.toml:ro -p 9090:9090 \
  ghcr.io/sylvode/sylvode-webhook:latest
```

تشغّل الصورة `/app/sylvode-webhook /etc/sylvode-webhook/config.toml` بمستخدم غير جذري وتكشف المنفذ `9090`؛ يجب أن يستخدم عنوان `listen` في إعداداتك ذلك المنفذ وأن يرتبط بـ `0.0.0.0` حتى يكون قابلًا للوصول من خارج الحاوية. تحتوي الصورة أيضًا على `/app/openpr-webhook`، وتُنشر تحت الاسم القديم `ghcr.io/sylvode/openpr-webhook` بالبصمة نفسها. لا يوجد `ENTRYPOINT`، لذا يستبدل `command` في compose أمر البدء بالكامل.

يتضمن ملف `docker-compose.yml` في مستودع Sylvode هذه الخدمة باسم `webhook` ضمن الملف الشخصي الاختياري `connectors` في compose. تستخدم الصورة `${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}`، وتشغّل `/app/sylvode-webhook /etc/sylvode-webhook/config.toml`، وتركّب الملف الذي يحدده `SYLVODE_WEBHOOK_CONFIG` (الافتراضي `./config/sylvode-webhook.example.toml`) للقراءة فقط على `/etc/sylvode-webhook/config.toml`، وتُنشر على `${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}`:

```bash
docker compose --profile connectors up -d webhook
```

كان اسم ملف المثال `./config/openpr-webhook.example.toml` قبل إعادة تسميته؛ ولم يعد هذا الملف موجودًا، لذا يجب تحديث أي `SYLVODE_WEBHOOK_CONFIG` لا يزال يشير إليه. عند تشغيل الحزمة عبر `scripts/start.sh` يظل يقبل المتغيرات القديمة `OPENPR_WEBHOOK_IMAGE` و`OPENPR_WEBHOOK_CONFIG` و`OPENPR_WEBHOOK_PORT` كبدائل مهملة، مع تحذير؛ ويُرفض متغير قديم ومتغير قياسي معيّنان بقيمتين مختلفتين. متى يتوفر اسم الصورة وما الذي يجب تغييره في إعداد المثال قبل التشغيل موضّح في [النشر باستخدام Docker](/ar/sylvode/deployment/docker#webhook).

## البناء من المصدر

استنسخ المستودع وابنِه بنمط release:

```bash
git clone https://github.com/sylvode/sylvode.git
cd openpr-webhook
cargo build --release
```

تُنتَج الملفات التنفيذية في `target/release/sylvode-webhook` و`target/release/openpr-webhook`.

### الاعتماديات

يُبنى Sylvode Webhook على المكتبات الأساسية التالية:

| الحزمة (Crate) | الغرض |
|-------|---------|
| `axum` 0.8 | إطار عمل خادم HTTP |
| `tokio` 1 | بيئة التشغيل غير المتزامنة |
| `reqwest` 0.12 (rustls) | عميل HTTP لتمرير webhook وSignal API وردود النداء |
| `hmac` 0.12 + `sha2` 0.10 | توقيعات HMAC-SHA256 |
| `toml` 0.8 | تحليل الإعدادات |
| `tokio-tungstenite` 0.28 | عميل WebSocket للنفق |
| `tracing` 0.1 + `tracing-subscriber` 0.3 | التسجيل |

## ملف الإعدادات

أنشئ ملف `config.toml`. تقرؤه الخدمة مرة واحدة عند بدء التشغيل. راجع [مرجع الإعدادات](../configuration/index.md) للمخطط الكامل؛ والملف `config.example.toml` في المستودع نقطة بداية مشروحة بالتعليقات.

مثال أدنى:

```toml
[server]
listen = "0.0.0.0:9090"

[security]
webhook_secrets = ["your-hmac-secret"]

[[agents]]
id = "notify"
name = "Notification Bot"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
```

يجب وجود `[server]` و`[security]` كليهما؛ وإلا ترفض الخدمة البدء.

## التشغيل

```bash
# Default: reads config.toml from the current working directory
./target/release/sylvode-webhook

# Explicit config path
./target/release/sylvode-webhook /etc/sylvode-webhook/config.toml
```

طريقة الاستخدام، كما يطبعها `sylvode-webhook --help`:

```
Sylvode Webhook (formerly OpenPR Webhook): receives Sylvode webhook deliveries and dispatches them to agents.

Usage: sylvode-webhook [CONFIG]
       sylvode-webhook --help | --version

Arguments:
  [CONFIG]       Path to the TOML configuration file [default: config.toml]

Options:
  -h, --help     Print this help and exit
  -V, --version  Print the version and exit

The legacy executable name openpr-webhook runs the same program and is not removed before v2.0.
```

يطبع `sylvode-webhook --version` الاسم والإصدار، مثل `sylvode-webhook 0.3.9`. تتوقف الخدمة بشكل نظيف عند `SIGINT` أو `SIGTERM`.

## التسجيل

تُكتب السجلات إلى stdout. يأتي المرشح من متغير البيئة `RUST_LOG`؛ وهدف السجل لهذه الخدمة هو `sylvode_webhook`، والمرشح الافتراضي `sylvode_webhook=info`.

```bash
# Debug logging
RUST_LOG=sylvode_webhook=debug ./target/release/sylvode-webhook

# Trace-level logging (very verbose)
RUST_LOG=sylvode_webhook=trace ./target/release/sylvode-webhook
```

لا تزال التوجيهات الخاصة بالهدف القديم `openpr_webhook` محترمة (إذ يُعاد كتابتها إلى `sylvode_webhook`) وتُنتج سطر إهمال على stderr. ويُرفض عند بدء التشغيل التوجيه القديم الذي يسمّي الهدف نفسه الذي يسمّيه توجيه `sylvode_webhook` بمستوى مختلف.

## فحص السلامة

يُعيد `GET /health` الرمز `200` مع المحتوى النصي `ok` ما دام الخادم قيد التشغيل:

```bash
curl http://localhost:9090/health
# ok
```

## التشغيل كخدمة

### المثبّت (systemd / launchd)

يسجّل مثبّت المستودع خدمة لكل مستخدم:

```bash
./scripts/install.sh --binary-path /usr/local/bin/sylvode-webhook --config-dir /etc/sylvode-webhook
./scripts/uninstall.sh
```

- القيمة الافتراضية لـ `--binary-path` هي `./sylvode-webhook`، ثم `./target/release/sylvode-webhook` (ويُجرَّب الاسم القديم `openpr-webhook` أخيرًا).
- يجب أن يحتوي `--config-dir` على `config.toml` ويصبح دليل العمل؛ وقيمته الافتراضية الدليل الحالي.
- على Linux يثبّت وحدة systemd للمستخدم `~/.config/systemd/user/sylvode-webhook.service` (أدِرها باستخدام `systemctl --user start|enable|stop sylvode-webhook`، والسجلات عبر `journalctl --user -u sylvode-webhook -f`).
- على macOS يثبّت وكيل التشغيل `dev.sylvode.webhook` ويحمّله (`~/Library/LaunchAgents/dev.sylvode.webhook.plist`)، مع السجلات في `~/Library/Logs/sylvode-webhook.log` و`sylvode-webhook.error.log`.
- تُحدَّث الخدمة القديمة الموجودة `openpr-webhook.service` أو `dev.openpr.webhook` في مكانها تحت اسمها القديم؛ ويُعدّ تثبيت القديمة والجديدة معًا خطأً. يزيل برنامج إلغاء التثبيت الاسمين كليهما.

### وحدة systemd مكتوبة يدويًا

```ini
[Unit]
Description=Sylvode Webhook Receiver
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sylvode-webhook /etc/sylvode-webhook/config.toml
WorkingDirectory=/etc/sylvode-webhook
Restart=always
RestartSec=5
Environment=RUST_LOG=sylvode_webhook=info

[Install]
WantedBy=multi-user.target
```

## الخطوات التالية

- [البدء السريع](quickstart.md) -- إعداد أول وكيل واختباره من البداية إلى النهاية
- [مرجع الإعدادات](../configuration/index.md) -- توثيق مخطط TOML الكامل
