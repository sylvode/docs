---
title: الأنفاق وتجاوز NAT
description: نظرة عامة على نظام الأنفاق في PRX لعرض نسخ الوكيل المحلية أمام webhooks والقنوات والخدمات الخارجية.
---
# الأنفاق وتجاوز NAT

غالبًا ما تحتاج وكلاء PRX إلى استقبال اتصالات واردة مثل webhook callbacks من GitHub، أو تحديثات Telegram، أو أحداث Slack، أو الاتصال بين العقد. عند التشغيل خلف NAT أو جدار ناري، يوفّر نظام الأنفاق دخولًا تلقائيًا عبر إنشاء اتصال صادر إلى مزوّد الأنفاق وربط عنوان URL عام بنسخة PRX المحلية.

## لماذا الأنفاق مهمة

تتطلب العديد من ميزات PRX نقطة نهاية يمكن الوصول إليها علنًا:

- **قنوات webhook** -- تقوم Telegram وDiscord وSlack وGitHub بإرسال الأحداث إلى URL تقدمه أنت. بدون نقطة نهاية عامة، لا يمكن لهذه القنوات تسليم الرسائل إلى وكيلك.
- **OAuth2 callbacks** -- تدفقات مصادقة المزوّد تعيد توجيه المتصفح إلى عنوان محلي. تجعل الأنفاق هذا يعمل حتى عندما يكون PRX على شبكة خاصة.
- **الاتصال بين العقد** -- تحتاج عمليات نشر PRX الموزعة إلى وصول العقد إلى بعضها البعض. تربط الأنفاق العقد عبر شبكات مختلفة.
- **استضافة MCP server** -- عندما يعمل PRX كخادم MCP لعملاء خارجيين، يوفّر النفق نقطة النهاية العامة.

## الخلفيات المدعومة

يوفّر PRX أربع خلفيات للأنفاق مع خيار تعطيل:

| الخلفية | المزوّد | خطة مجانية | نطاق مخصص | يتطلب مصادقة | انعدام الثقة |
|---------|----------|-----------|---------------|---------------|------------|
| [Cloudflare Tunnel](#cloudflare) | Cloudflare | نعم | نعم (مع zone) | نعم (`cloudflared`) | نعم |
| [Tailscale Funnel](#tailscale) | Tailscale | نعم (شخصي) | عبر MagicDNS | نعم (حساب Tailscale) | نعم |
| [ngrok](#ngrok) | ngrok | نعم (محدود) | نعم (مدفوع) | نعم (auth token) | لا |
| Custom command | Any | حسب المزود | حسب المزود | حسب المزود | حسب المزود |
| None | -- | -- | -- | -- | -- |

## البنية

يعتمد نظام الأنفاق على `Tunnel` trait:

```rust
#[async_trait]
pub trait Tunnel: Send + Sync {
    /// Start the tunnel and return the public URL.
    async fn start(&mut self) -> Result<String>;

    /// Stop the tunnel and clean up resources.
    async fn stop(&mut self) -> Result<()>;

    /// Check if the tunnel is healthy and the public URL is reachable.
    async fn health_check(&self) -> Result<bool>;
}
```

كل خلفية تطبق هذا الـ trait. تتولى بنية `TunnelProcess` إدارة عملية الابن الأساسية (مثل `cloudflared` و`tailscale` و`ngrok`) بما في ذلك التشغيل، والتقاط stdout/stderr، والإيقاف الهادئ، وإعادة التشغيل التلقائي عند الفشل.

```
┌─────────────────────────────────────────────┐
│                PRX Gateway                   │
│            (localhost:8080)                   │
└──────────────────┬──────────────────────────┘
                   │ (local)
┌──────────────────▼──────────────────────────┐
│              TunnelProcess                   │
│  ┌──────────────────────────────────┐       │
│  │  cloudflared / tailscale / ngrok │       │
│  │  (child process)                 │       │
│  └──────────────┬───────────────────┘       │
└─────────────────┼───────────────────────────┘
                  │ (outbound TLS)
┌─────────────────▼───────────────────────────┐
│         Tunnel Provider Edge Network         │
│    https://your-agent.example.com            │
└──────────────────────────────────────────────┘
```

## الإعداد

قم بإعداد النفق في `config.toml`:

```toml
[tunnel]
# Backend selection: "cloudflare" | "tailscale" | "ngrok" | "custom" | "none"
backend = "cloudflare"

# Local address that the tunnel will forward traffic to.
# This should match your gateway listen address.
local_addr = "127.0.0.1:8080"

# Health check interval in seconds. The tunnel is restarted if
# the health check fails consecutively for `max_failures` times.
health_check_interval_secs = 30
max_failures = 3

# Auto-detect: if backend = "auto", PRX probes for available
# tunnel binaries in order: cloudflared, tailscale, ngrok.
# Falls back to "none" with a warning if nothing is found.
```

### إعدادات خاصة بكل خلفية

لكل خلفية قسم إعداد خاص بها. راجع صفحات الخلفيات المنفصلة للتفاصيل:

- [Cloudflare Tunnel](#cloudflare) -- `[tunnel.cloudflare]`
- [Tailscale Funnel](#tailscale) -- `[tunnel.tailscale]`
- [ngrok](#ngrok) -- `[tunnel.ngrok]`

### خلفية Custom Command

لمزودي الأنفاق غير المدعومين بشكل أصلي، استخدم خلفية `custom`:

```toml
[tunnel]
backend = "custom"

[tunnel.custom]
# The command to run. Must accept traffic on local_addr and print
# the public URL to stdout within startup_timeout_secs.
command = "bore"
args = ["local", "8080", "--to", "bore.pub"]
startup_timeout_secs = 15

# Optional: regex to extract the public URL from stdout.
# The first capture group is used as the URL.
url_pattern = "listening at (https?://[\\S]+)"
```

## الاكتشاف التلقائي

عند `backend = "auto"`، يبحث PRX في `$PATH` عن ملفات الأنفاق التنفيذية بهذا الترتيب:

1. `cloudflared` -- مفضل لقدرات انعدام الثقة
2. `tailscale` -- مفضل للشبكات الخاصة المتشابكة
3. `ngrok` -- متوفر على نطاق واسع وسهل الإعداد

إذا لم يجد أيًا منها، يتم تعطيل النفق ويسجل PRX تحذيرًا. لن تعمل القنوات المعتمدة على webhook بدون نفق أو IP عام.

## دورة حياة TunnelProcess

تدير بنية `TunnelProcess` دورة حياة عملية الابن:

| المرحلة | الوصف |
|-------|-------------|
| **Spawn** | تشغيل ملف النفق التنفيذي بالوسائط المكوّنة |
| **URL extraction** | تحليل stdout لاستخراج الرابط العام (ضمن `startup_timeout_secs`) |
| **Monitoring** | فحوصات صحة دورية عبر HTTP GET إلى الرابط العام |
| **Restart** | عند فشل `max_failures` متتالية، يتم الإيقاف ثم إعادة التشغيل |
| **Shutdown** | إرسال SIGTERM، الانتظار 5 ثوانٍ، ثم SIGKILL إذا بقيت العملية تعمل |

## متغيرات البيئة

يمكن أيضًا ضبط إعدادات النفق عبر متغيرات البيئة، والتي لها أولوية على `config.toml`:

| المتغير | الوصف |
|----------|-------------|
| `PRX_TUNNEL_BACKEND` | تجاوز خلفية النفق |
| `PRX_TUNNEL_LOCAL_ADDR` | تجاوز عنوان التحويل المحلي |
| `PRX_TUNNEL_URL` | تخطّي تشغيل النفق واستخدام هذا الرابط مباشرة |
| `CLOUDFLARE_TUNNEL_TOKEN` | رمز Cloudflare Tunnel |
| `NGROK_AUTHTOKEN` | رمز مصادقة ngrok |

يُعد تعيين `PRX_TUNNEL_URL` مفيدًا عندما يكون لديك reverse proxy أو load balancer يعرّض PRX للعامة مسبقًا. عندها يتجاوز نظام الأنفاق إدارة العمليات ويستخدم الرابط المقدم مباشرة.

## اعتبارات أمنية

- **إنهاء TLS** -- تنهي جميع الخلفيات المدعومة TLS عند حافة المزوّد. وتنتقل الحركة بين المزوّد ونسخة PRX المحلية عبر نفق مشفر.
- **التحكم في الوصول** -- يدعم Cloudflare وTailscale سياسات وصول مبنية على الهوية. استخدمها عند تعريض نقاط نهاية حساسة.
- **تخزين بيانات الاعتماد** -- يتم تخزين رموز الأنفاق ومفاتيح المصادقة في مدير الأسرار في PRX. لا تقم بإيداعها في نظام إدارة الإصدارات.
- **عزل العمليات** -- يعمل `TunnelProcess` كعملية ابن منفصلة. ولا يشارك الذاكرة مع وقت تشغيل وكيل PRX.

## استكشاف الأخطاء وإصلاحها

| العرض | السبب | الحل |
|---------|-------|------------|
| يبدأ النفق لكن تفشل webhooks | لم يتم تمرير الرابط إلى إعدادات القناة | تحقّق من استخدام `tunnel.public_url` في القناة |
| النفق يعيد التشغيل باستمرار | فحص الصحة يصل إلى نقطة نهاية خاطئة | تأكد من أن `local_addr` يطابق عنوان استماع الـ gateway |
| خطأ "binary not found" | لم يتم تثبيت CLI الخاص بالنفق | ثبّت الملف التنفيذي المناسب (`cloudflared`, `tailscale`, `ngrok`) |
| مهلة أثناء استخراج الرابط | ملف النفق التنفيذي يستغرق وقتًا طويلًا لبدء التشغيل | زد قيمة `startup_timeout_secs` |

## صفحات ذات صلة

- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [إعدادات Gateway](/ar/prx/gateway/)
- [نظرة عامة على الأمان](/ar/prx/security/)

---

## نفق Cloudflare {#cloudflare}

يوفر Cloudflare Tunnel (المعروف سابقًا باسم Argo Tunnel) اتصالًا مشفرًا وصادرًا فقط من نسخة PRX الخاصة بك إلى شبكة الحافة الخاصة بـ Cloudflare. لا حاجة إلى IP عام أو فتح منافذ في الجدار الناري أو إعداد port forwarding. تقوم Cloudflare بإنهاء TLS وتوجيه الحركة إلى وكيلك المحلي عبر النفق.

### نظرة عامة

يُعد Cloudflare Tunnel الخيار الموصى به لعمليات نشر PRX الإنتاجية لأنه يوفر:

- **وصولًا وفق انعدام الثقة** -- التكامل مع Cloudflare Access لفرض التحقق من الهوية قبل الوصول إلى وكيلك
- **نطاقات مخصصة** -- استخدام نطاقك الخاص مع شهادات HTTPS تلقائية
- **حماية من DDoS** -- تمر الحركة عبر شبكة Cloudflare مما يحمي المصدر لديك
- **اعتمادية عالية** -- تحافظ Cloudflare على عدة اتصالات حافة لتحقيق التكرار
- **خطة مجانية** -- يتوفر Cloudflare Tunnels ضمن الخطة المجانية

### المتطلبات المسبقة

1. حساب Cloudflare (الخطة المجانية كافية)
2. تثبيت CLI `cloudflared` على الجهاز الذي يشغّل PRX
3. إضافة نطاق إلى حساب Cloudflare الخاص بك (للأنفاق المسماة)

#### تثبيت cloudflared

```bash
# Debian / Ubuntu
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg \
  | sudo tee /usr/share/keyrings/cloudflare-main.gpg > /dev/null
echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] \
  https://pkg.cloudflare.com/cloudflared $(lsb_release -cs) main" \
  | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt update && sudo apt install -y cloudflared

# macOS
brew install cloudflared

# Binary download (all platforms)
# https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
```

### الإعداد

#### Quick Tunnel (لا يتطلب نطاقًا)

أبسط إعداد يستخدم quick tunnel من Cloudflare، والذي يعيّن نطاقًا فرعيًا عشوائيًا `*.trycloudflare.com`. لا حاجة إلى إعدادات في حساب Cloudflare بخلاف تثبيت `cloudflared`:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
# Quick tunnel mode: no token, no named tunnel.
# A random trycloudflare.com URL is assigned on each start.
mode = "quick"
```

تعد quick tunnels مثالية للتطوير والاختبار. يتغير الرابط عند كل إعادة تشغيل، لذلك ستحتاج إلى تحديث تسجيلات webhook وفقًا لذلك.

#### Named Tunnel (نطاق ثابت)

للإنتاج، استخدم نفقًا مسمى مع اسم مضيف ثابت:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
mode = "named"

# The tunnel token obtained from `cloudflared tunnel create`.
# Can also be set via CLOUDFLARE_TUNNEL_TOKEN environment variable.
token = "eyJhIjoiNjY..."

# The public hostname that routes to this tunnel.
# Must be configured in the Cloudflare dashboard or via cloudflared CLI.
hostname = "agent.example.com"
```

#### إنشاء Named Tunnel

```bash
# 1. Authenticate cloudflared with your Cloudflare account
cloudflared tunnel login

# 2. Create a named tunnel
cloudflared tunnel create prx-agent
# Output: Created tunnel prx-agent with id <TUNNEL_ID>

# 3. Create a DNS record pointing to the tunnel
cloudflared tunnel route dns prx-agent agent.example.com

# 4. Get the tunnel token (for config.toml)
cloudflared tunnel token prx-agent
# Output: eyJhIjoiNjY...
```

### مرجع الإعداد

| المعامل | النوع | الافتراضي | الوصف |
|-----------|------|---------|-------------|
| `mode` | string | `"quick"` | `"quick"` لعناوين عشوائية، و`"named"` لأسماء مضيف ثابتة |
| `token` | string | -- | رمز النفق المسمى (مطلوب عند `mode = "named"`) |
| `hostname` | string | -- | اسم المضيف العام للنفق المسمى |
| `cloudflared_path` | string | `"cloudflared"` | المسار إلى ملف `cloudflared` التنفيذي |
| `protocol` | string | `"auto"` | بروتوكول النقل: `"auto"`, `"quic"`, `"http2"` |
| `edge_ip_version` | string | `"auto"` | إصدار IP لاتصالات الحافة: `"auto"`, `"4"`, `"6"` |
| `retries` | integer | `5` | عدد محاولات إعادة الاتصال قبل التوقف |
| `grace_period_secs` | integer | `30` | عدد الثواني قبل إغلاق الاتصالات النشطة |
| `metrics_port` | integer | -- | عند تعيينه، يعرّض مقاييس `cloudflared` على هذا المنفذ |
| `log_level` | string | `"info"` | مستوى سجل `cloudflared`: `"debug"`, `"info"`, `"warn"`, `"error"` |

### وصول انعدام الثقة

يضيف Cloudflare Access طبقة هوية أمام النفق. يجب على المستخدمين المصادقة (عبر SSO أو OTP بالبريد أو service tokens) قبل الوصول إلى نسخة PRX.

#### إعداد سياسات الوصول

1. انتقل إلى لوحة Cloudflare Zero Trust
2. أنشئ Access Application لاسم مضيف النفق
3. أضف Access Policy بمتطلبات الهوية المناسبة

```
Cloudflare Access Policy Example:
  Application: agent.example.com
  Rule: Allow
  Include:
    - Email ends with: @yourcompany.com
    - Service Token: prx-webhook-token
```

تعد service tokens مفيدة لمرسلي webhook الآليين (مثل GitHub وSlack) الذين لا يمكنهم تنفيذ مصادقة تفاعلية. قم بضبط الرمز في ترويسات مزوّد webhook:

```
CF-Access-Client-Id: <client-id>
CF-Access-Client-Secret: <client-secret>
```

### فحوصات الصحة

يراقب PRX صحة Cloudflare Tunnel عبر:

1. التحقق من أن عملية الابن `cloudflared` تعمل
2. إرسال طلب HTTP GET إلى الرابط العام والتحقق من استجابة 2xx
3. تحليل مقاييس `cloudflared` (إذا تم ضبط `metrics_port`) لحالة الاتصال

إذا أصبح النفق غير سليم، يسجل PRX تحذيرًا ويحاول إعادة تشغيل `cloudflared`. تتبع الإعادة استراتيجية exponential backoff: 5s ثم 10s ثم 20s ثم 40s، حتى حد أقصى 5 دقائق بين المحاولات.

### السجلات والتصحيح

يتم التقاط stdout وstderr الخاصين بـ `cloudflared` بواسطة `TunnelProcess` وكتابتهما في سجل PRX بمستوى `DEBUG`. لزيادة مستوى التفاصيل:

```toml
[tunnel.cloudflare]
log_level = "debug"
```

رسائل السجل الشائعة ومعانيها:

| رسالة السجل | المعنى |
|-------------|---------|
| `Connection registered` | تم إنشاء النفق إلى حافة Cloudflare |
| `Retrying connection` | انقطع اتصال الحافة، جارٍ إعادة المحاولة |
| `Serve tunnel error` | خطأ قاتل، سيُعاد تشغيل النفق |
| `Registered DNS record` | تم إنشاء مسار DNS بنجاح |

### مثال: إعداد إنتاجي كامل

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"
health_check_interval_secs = 30
max_failures = 3

[tunnel.cloudflare]
mode = "named"
token = "${CLOUDFLARE_TUNNEL_TOKEN}"
hostname = "agent.mycompany.com"
protocol = "quic"
retries = 5
grace_period_secs = 30
log_level = "info"
```

```bash
# Set the token via environment variable
export CLOUDFLARE_TUNNEL_TOKEN="eyJhIjoiNjY..."

# Start PRX -- tunnel starts automatically
prx start
```

### ملاحظات أمنية

- يمنح رمز النفق وصولًا كاملاً إلى النفق المسمى. خزّنه في مدير الأسرار في PRX أو مرّره عبر متغير بيئة. لا تقم بإيداعه في نظام إدارة الإصدارات.
- لا تدعم quick tunnels سياسات Access. استخدم named tunnels في بيئات الإنتاج.
- تعمل `cloudflared` كعملية ابن بنفس صلاحيات المستخدم الخاصة بـ PRX. فكّر في تشغيل PRX بحساب خدمة مخصص وبأقل صلاحيات ممكنة.
- كل الحركة بين `cloudflared` وحافة Cloudflare مشفرة باستخدام TLS 1.3 أو QUIC.

### صفحات ذات صلة

- [نظرة عامة على الأنفاق](/ar/prx/tunnel/)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [نظرة عامة على الأمان](/ar/prx/security/)
- [إدارة الأسرار](/ar/prx/security/#secrets)

---

## نفق Tailscale Funnel {#tailscale}

يتيح Tailscale Funnel لك تعريض نسخة PRX المحلية للإنترنت العام عبر بنية الترحيل في Tailscale. بخلاف النفق التقليدي الذي يتطلب شبكة حافة من طرف ثالث، يعتمد Funnel على شبكة Tailscale mesh لديك، ما يجعله خيارًا ممتازًا عندما تكون عقد PRX لديك تتواصل أصلًا عبر Tailscale.

### نظرة عامة

يوفّر Tailscale ميزتين متكاملتين لاتصال PRX:

| الميزة | النطاق | حالة الاستخدام |
|---------|-------|----------|
| **Tailscale Serve** | خاص (tailnet فقط) | تعريض PRX لأجهزة أخرى داخل شبكة Tailscale لديك |
| **Tailscale Funnel** | عام (الإنترنت) | تعريض PRX لخدمات وwebhooks خارجية |

يستخدم PRX خدمة Funnel لدخول webhooks، وServe للاتصال بين العقد داخل tailnet.

#### كيف يعمل Funnel

```
External Service (GitHub, Telegram, etc.)
         │
         ▼ HTTPS
┌─────────────────────┐
│  Tailscale DERP Relay│
│  (Tailscale infra)   │
└────────┬────────────┘
         │ WireGuard
┌────────▼────────────┐
│  tailscaled          │
│  (your machine)      │
└────────┬────────────┘
         │ localhost
┌────────▼────────────┐
│  PRX Gateway         │
│  (127.0.0.1:8080)   │
└─────────────────────┘
```

تصل الحركة إلى اسم مضيف MagicDNS الخاص بك في Tailscale (مثل `prx-host.tailnet-name.ts.net`)، ثم تُوجّه عبر شبكة DERP في Tailscale باستخدام WireGuard، ثم تُمرر إلى PRX gateway المحلي.

### المتطلبات المسبقة

1. تثبيت Tailscale وإتمام المصادقة على الجهاز الذي يشغّل PRX
2. تفعيل Tailscale Funnel لشبكة tailnet لديك (يتطلب موافقة مسؤول)
3. يجب أن تملك عقدة Tailscale في هذا الجهاز صلاحية Funnel ضمن سياسة ACL

#### تثبيت Tailscale

```bash
# Debian / Ubuntu
curl -fsSL https://tailscale.com/install.sh | sh

# macOS
brew install tailscale

# Authenticate
sudo tailscale up
```

#### تفعيل Funnel في سياسة ACL

يجب السماح بـ Funnel صراحةً في سياسة ACL لشبكة tailnet. أضف ما يلي إلى ملف ACL في Tailscale (عبر لوحة الإدارة):

```json
{
  "nodeAttrs": [
    {
      "target": ["autogroup:member"],
      "attr": ["funnel"]
    }
  ]
}
```

هذا يمنح صلاحية Funnel لجميع الأعضاء. للتحكم الأدق، استبدل `autogroup:member` بمستخدمين أو وسوم محددة:

```json
{
  "target": ["tag:prx-agent"],
  "attr": ["funnel"]
}
```

### الإعداد

#### إعداد Funnel الأساسي

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
# Funnel exposes the service to the public internet.
# Set to false to use Serve (tailnet-only access).
funnel = true

# Port to expose via Funnel. Tailscale Funnel supports
# ports 443, 8443, and 10000.
port = 443

# HTTPS is mandatory for Funnel. Tailscale provisions
# a certificate automatically via Let's Encrypt.
```

#### إعداد Tailnet-Only (Serve)

للاتصال الخاص بين العقد دون تعريض عام:

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
funnel = false
port = 443
```

### مرجع الإعداد

| المعامل | النوع | الافتراضي | الوصف |
|-----------|------|---------|-------------|
| `funnel` | boolean | `true` | `true` لـ Funnel العام، و`false` لـ Serve داخل tailnet فقط |
| `port` | integer | `443` | المنفذ العام (يدعم Funnel المنافذ 443 و8443 و10000) |
| `tailscale_path` | string | `"tailscale"` | المسار إلى ملف `tailscale` التنفيذي |
| `hostname` | string | auto-detected | تجاوز اسم مضيف MagicDNS |
| `reset_on_stop` | boolean | `true` | إزالة إعداد Funnel/Serve عند توقف PRX |
| `background` | boolean | `true` | تشغيل `tailscale serve` في وضع الخلفية |

### كيف يدير PRX خدمة Tailscale

عند بدء النفق، ينفذ PRX:

```bash
# For Funnel (public)
tailscale funnel --bg --https=443 http://127.0.0.1:8080

# For Serve (private)
tailscale serve --bg --https=443 http://127.0.0.1:8080
```

يشغّل الخيار `--bg` خدمة serve/funnel في الخلفية داخل daemon `tailscaled`. لا يحتاج PRX إلى الإبقاء على عملية ابن قيد التشغيل، لأن `tailscaled` يتولى التمرير.

عند توقف PRX، ينظّف الإعداد عبر تنفيذ:

```bash
tailscale funnel --https=443 off
# or
tailscale serve --https=443 off
```

يتحكم في هذا السلوك المعامل `reset_on_stop`.

### الرابط العام

يتبع الرابط العام لـ Funnel نمط MagicDNS:

```
https://<machine-name>.<tailnet-name>.ts.net
```

على سبيل المثال، إذا كان اسم جهازك `prx-host` وكانت tailnet باسم `example`، فسيكون الرابط:

```
https://prx-host.example.ts.net
```

يكتشف PRX اسم المضيف هذا تلقائيًا عبر تحليل إخراج `tailscale status --json` ثم يبني الرابط العام الكامل.

### فحوصات الصحة

يراقب PRX نفق Tailscale عبر فحصين:

1. **حالة Tailscale daemon** -- يجب أن يبلّغ `tailscale status --json` أن العقدة متصلة
2. **إمكانية الوصول إلى Funnel** -- يجب أن يُرجع طلب HTTP GET إلى الرابط العام استجابة 2xx

إذا فشلت فحوصات الصحة، يحاول PRX إعادة إنشاء Funnel عبر تنفيذ أمر `tailscale funnel` مرة أخرى. وإذا كان `tailscaled` نفسه متوقفًا، يسجل PRX خطأً ويعطّل النفق حتى يتعافى الـ daemon.

### اعتبارات ACL

تتحكم ACLs في Tailscale بالأجهزة التي يمكنها التواصل، وبالأجهزة التي يمكنها استخدام Funnel. اعتبارات رئيسية لعمليات نشر PRX:

#### تقييد Funnel على عقد PRX

قم بوسم أجهزة PRX لديك وقيد وصول Funnel:

```json
{
  "tagOwners": {
    "tag:prx-agent": ["autogroup:admin"]
  },
  "nodeAttrs": [
    {
      "target": ["tag:prx-agent"],
      "attr": ["funnel"]
    }
  ]
}
```

#### السماح بحركة المرور بين العقد

لعمليات نشر PRX الموزعة، اسمح بحركة المرور بين عقد PRX:

```json
{
  "acls": [
    {
      "action": "accept",
      "src": ["tag:prx-agent"],
      "dst": ["tag:prx-agent:443"]
    }
  ]
}
```

### استكشاف الأخطاء وإصلاحها

| العرض | السبب | الحل |
|---------|-------|------------|
| "Funnel not available" | سياسة ACL تفتقد funnel attr | أضف خاصية `funnel` إلى العقدة أو المستخدم في ACL |
| حالة "not connected" | `tailscaled` غير مشغل | شغّل Tailscale daemon: `sudo tailscale up` |
| خطأ شهادة | لم يكتمل نشر DNS | انتظر نشر MagicDNS (عادة أقل من دقيقة) |
| المنفذ مستخدم مسبقًا | Serve/Funnel آخر على نفس المنفذ | أزل الإعداد الحالي: `tailscale funnel --https=443 off` |
| 502 Bad Gateway | PRX gateway لا يستمع | تأكد من أن `local_addr` يطابق عنوان استماع الـ gateway |

### صفحات ذات صلة

- [نظرة عامة على الأنفاق](/ar/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [ngrok](#ngrok)
- [إقران العقد](/ar/prx/nodes/#pairing)
- [نظرة عامة على الأمان](/ar/prx/security/)

---

## تكامل ngrok {#ngrok}

ngrok خدمة أنفاق شائعة تنشئ دخولًا آمنًا إلى نسخة PRX المحلية لديك. وهي أسرع طريقة للبدء مع webhooks والتكاملات الخارجية، إذ يمنحك أمر واحد عنوان HTTPS عامًا يشير إلى وكيلك المحلي.

### نظرة عامة

ngrok مناسب أكثر لـ:

- **التطوير والاختبار** -- الحصول على رابط عام خلال ثوانٍ دون إعداد حساب معقد
- **نمذجة webhook بسرعة** -- اختبار تكاملات Telegram وDiscord وGitHub وSlack بسرعة
- **العروض التوضيحية والتقديمات** -- مشاركة رابط عام مؤقت لعرض وكيلك
- **البيئات التي لا يتوفر فيها Cloudflare أو Tailscale**

لعمليات النشر الإنتاجية، فكّر في [Cloudflare Tunnel](#cloudflare) أو [Tailscale Funnel](#tailscale) لما يقدمانه من اعتمادية أفضل، ونطاقات مخصصة، وضوابط وصول وفق انعدام الثقة.

### المتطلبات المسبقة

1. تثبيت ngrok CLI على الجهاز الذي يشغّل PRX
2. حساب ngrok مع auth token (الخطة المجانية كافية)

#### تثبيت ngrok

```bash
# Debian / Ubuntu (via snap)
sudo snap install ngrok

# macOS
brew install ngrok

# Binary download (all platforms)
# https://ngrok.com/download

# Authenticate (one-time setup)
ngrok config add-authtoken <YOUR_AUTH_TOKEN>
```

احصل على auth token من [لوحة ngrok](https://dashboard.ngrok.com/get-started/your-authtoken).

### الإعداد

#### إعداد أساسي

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
# Auth token. Can also be set via NGROK_AUTHTOKEN environment variable.
# If omitted, ngrok uses the token from its local config file.
authtoken = ""

# Region for the tunnel endpoint.
# Options: "us", "eu", "ap", "au", "sa", "jp", "in"
region = "us"
```

#### نطاق مخصص (الخطط المدفوعة)

تدعم الخطط المدفوعة في ngrok نطاقات مخصصة ثابتة:

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Custom domain (requires ngrok paid plan)
domain = "agent.example.com"

# Alternatively, use a static ngrok subdomain (free on some plans)
# subdomain = "my-prx-agent"
```

#### نطاق محجوز

للحصول على روابط ثابتة في الخطة المجانية، يقدم ngrok نطاقات محجوزة:

```toml
[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Reserved domain assigned by ngrok (e.g., "example-agent.ngrok-free.app")
domain = "example-agent.ngrok-free.app"
```

### مرجع الإعداد

| المعامل | النوع | الافتراضي | الوصف |
|-----------|------|---------|-------------|
| `authtoken` | string | -- | رمز مصادقة ngrok |
| `region` | string | `"us"` | منطقة النفق: `"us"`, `"eu"`, `"ap"`, `"au"`, `"sa"`, `"jp"`, `"in"` |
| `domain` | string | -- | نطاق مخصص أو نطاق محجوز (ميزة مدفوعة) |
| `subdomain` | string | -- | نطاق فرعي ثابت على `ngrok-free.app` |
| `ngrok_path` | string | `"ngrok"` | المسار إلى ملف `ngrok` التنفيذي |
| `inspect` | boolean | `true` | تفعيل لوحة فحص ngrok (`localhost:4040`) |
| `log_level` | string | `"info"` | مستوى سجل ngrok: `"debug"`, `"info"`, `"warn"`, `"error"` |
| `metadata` | string | -- | سلسلة بيانات وصفية مرتبطة بجلسة النفق |
| `basic_auth` | string | -- | مصادقة HTTP Basic بصيغة `user:password` |
| `ip_restrictions` | list | `[]` | قائمة نطاقات CIDR المسموح بها (مثل `["203.0.113.0/24"]`) |
| `circuit_breaker` | float | -- | عتبة معدل الخطأ (0.0-1.0) لتفعيل circuit breaker |
| `compression` | boolean | `false` | تفعيل ضغط الاستجابة |

### كيف يدير PRX خدمة ngrok

عند بدء النفق، يقوم PRX بتشغيل ngrok كعملية ابن:

```bash
ngrok http 127.0.0.1:8080 \
  --authtoken=<token> \
  --region=us \
  --log=stdout \
  --log-format=json
```

بعد ذلك يستعلم PRX واجهة ngrok المحلية (`http://127.0.0.1:4040/api/tunnels`) لاستخراج الرابط العام المعيّن. يتم تخزين هذا الرابط واستخدامه لتسجيل webhooks وإعداد القنوات.

#### استخراج الرابط

يوفّر ngrok واجهة API محلية على المنفذ 4040. يقوم PRX بالاستعلام عنها مع مهلة زمنية:

```
GET http://localhost:4040/api/tunnels
```

الاستجابة تحتوي على الرابط العام:

```json
{
  "tunnels": [
    {
      "public_url": "https://abc123.ngrok-free.app",
      "config": {
        "addr": "http://localhost:8080"
      }
    }
  ]
}
```

إذا لم تتوفر API خلال `startup_timeout_secs`، يعود PRX إلى تحليل stdout لاستخراج الرابط.

### قيود الخطة المجانية

تحتوي الخطة المجانية في ngrok على عدة قيود يجب الانتباه لها:

| القيد | الخطة المجانية | التأثير على PRX |
|------------|-----------|---------------|
| الأنفاق المتزامنة | 1 | يمكن تشغيل نسخة PRX واحدة فقط لكل حساب ngrok |
| الاتصالات في الدقيقة | 40 | قد يتم تقييد webhooks ذات الحركة العالية |
| النطاقات المخصصة | غير متاحة | يتغير الرابط عند كل إعادة تشغيل |
| قيود IP | غير متاحة | لا يمكن تقييد عناوين IP المصدر |
| عرض النطاق | محدود | قد يتم تقييد نقل الملفات الكبيرة |
| صفحة interstitial | تظهر في أول زيارة | قد تتعارض مع بعض مزودي webhook |

صفحة interstitial (صفحة تحذير المتصفح الخاصة بـ ngrok) لا تؤثر على حركة API/webhook، فهي تظهر فقط لطلبات المتصفح. ومع ذلك، قد يرفض بعض مزودي webhook الاستجابات التي تتضمنها. استخدم خطة مدفوعة أو خلفية مختلفة للإنتاج.

### لوحة فحص ngrok

عند `inspect = true` (القيمة الافتراضية)، يشغّل ngrok لوحة ويب محلية على `http://localhost:4040`. توفّر هذه اللوحة:

- **فاحص الطلبات** -- عرض جميع الطلبات الواردة مع الترويسات والمحتوى والاستجابة
- **إعادة التشغيل** -- إعادة تشغيل أي طلب لأغراض التصحيح
- **حالة النفق** -- صحة الاتصال والمنطقة والرابط العام

تعد هذه ميزة مهمة جدًا لتصحيح تكاملات webhook أثناء التطوير.

### اعتبارات أمنية

- **حماية auth token** -- يمنح رمز مصادقة ngrok صلاحية إنشاء الأنفاق ضمن حسابك. خزّنه في مدير الأسرار في PRX أو مرّره عبر متغير البيئة `NGROK_AUTHTOKEN`.
- **روابط الخطة المجانية عامة** -- أي شخص يملك الرابط يمكنه الوصول إلى وكيلك. استخدم `basic_auth` أو `ip_restrictions` (مدفوع) لتقييد الوصول.
- **تدوير الرابط** -- روابط الخطة المجانية تتغير بعد إعادة التشغيل. إذا احتفظ مزود webhook بالرابط القديم فسيفشل التسليم. استخدم نطاقات محجوزة أو خلفية مختلفة للحصول على رابط ثابت.
- **إنهاء TLS** -- يقوم ngrok بإنهاء TLS عند الحافة الخاصة به. وتنتقل الحركة بين ngrok وPRX المحلي عبر بنية ngrok التحتية.
- **فحص البيانات** -- تعرض لوحة الفحص في ngrok محتوى الطلب/الاستجابة. عطّلها في الإنتاج عبر `inspect = false` إذا كانت البيانات حساسة.

### نمط تكامل webhook

نمط شائع للتطوير: ابدأ PRX مع ngrok، سجّل رابط webhook، ثم اختبر:

```bash
# 1. Start PRX (tunnel starts automatically)
prx start

# 2. PRX logs the public URL
# [INFO] Tunnel started: https://abc123.ngrok-free.app

# 3. Register the webhook URL with your service
# Telegram: https://abc123.ngrok-free.app/webhook/telegram
# GitHub:   https://abc123.ngrok-free.app/webhook/github

# 4. Inspect requests at http://localhost:4040
```

### مقارنة مع الخلفيات الأخرى

| الميزة | ngrok | Cloudflare Tunnel | Tailscale Funnel |
|---------|-------|-------------------|------------------|
| وقت الإعداد | ثوانٍ | دقائق | دقائق |
| نطاق مخصص | مدفوع | مجاني (مع zone) | MagicDNS فقط |
| انعدام الثقة | لا | نعم (Access) | نعم (ACLs) |
| خطة مجانية | نعم (محدودة) | نعم | نعم (شخصي) |
| لوحة فحص | نعم | لا | لا |
| جاهز للإنتاج | الخطط المدفوعة | نعم | نعم |

### استكشاف الأخطاء وإصلاحها

| العرض | السبب | الحل |
|---------|-------|------------|
| "authentication failed" | auth token غير صالح أو مفقود | شغّل `ngrok config add-authtoken <token>` |
| لم يتم اكتشاف الرابط | واجهة ngrok API لا تستجيب على :4040 | تحقّق أن المنفذ 4040 غير مستخدم من عملية أخرى |
| "tunnel session limit" | الخطة المجانية تسمح بنفق واحد | أوقف جلسات ngrok الأخرى أو قم بالترقية |
| webhooks تعيد 502 | PRX gateway لا يستمع | تأكد من أن `local_addr` يطابق إعداد الـ gateway |
| ظهور صفحة interstitial | تحذير المتصفح في الخطة المجانية | استخدم `--domain` أو قم بالترقية لخطة مدفوعة |
