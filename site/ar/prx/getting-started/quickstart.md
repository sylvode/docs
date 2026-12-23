---
title: البدء السريع
description: شغّل PRX في 5 دقائق. ثبّت، واضبط مزود النماذج اللغوية، وشغّل الخادم، وابدأ المحادثة.
---
# البدء السريع

يأخذك هذا الدليل من الصفر إلى وكيل PRX عامل في أقل من 5 دقائق.

## الخطوة 1: تثبيت PRX

ثبّت أحدث إصدار:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/prx/main/install.sh | bash
```

تحقق من التثبيت:

```bash
prx --version
```

::: tip
راجع [دليل التثبيت](/ar/prx/getting-started/installation) لطرق بديلة (Cargo، البناء من المصدر، Docker).
:::

## الخطوة 2: تشغيل معالج الإعداد الأولي

يضبط معالج الإعداد الأولي مزود النماذج اللغوية ومفتاح API والإعدادات الأولية بشكل تفاعلي:

```bash
prx init
```

يرشدك المعالج عبر:

1. **اختيار مزود** -- Anthropic، OpenAI، Ollama، OpenRouter، والمزيد
2. **إدخال مفتاح API** -- يُخزَّن بأمان في ملف الإعدادات
3. **اختيار نموذج افتراضي** -- يجلب المعالج النماذج المتاحة من مزودك
4. **تعيين واجهة الذاكرة** -- Markdown (افتراضي)، SQLite، أو PostgreSQL

بعد اكتمال المعالج، تُحفظ إعداداتك في `~/.openprx/config.toml`.

::: info إعداد سريع
إذا كنت تعرف مزودك ونموذجك مسبقًا، تجاوز المعالج التفاعلي:

```bash
prx init --provider anthropic --api-key sk-ant-... --model claude-sonnet-4-20250514
```

راجع [معالج الإعداد الأولي](#onboarding) لجميع الخيارات.
:::

## الخطوة 3: تشغيل الخادم

شغّل خادم PRX في الخلفية. يدير الخادم بيئة تشغيل الوكيل وواجهة البوابة البرمجية وجميع القنوات المضبوطة:

```bash
prx daemon
```

افتراضيًا، يستمع الخادم على `127.0.0.1:3120`. يمكنك تخصيص المضيف والمنفذ:

```bash
prx daemon --host 0.0.0.0 --port 8080
```

::: tip التشغيل كخدمة
لنشرات الإنتاج، ثبّت PRX كخدمة نظام ليبدأ تلقائيًا عند الإقلاع:

```bash
prx service install
```

ينشئ هذا وحدة systemd (Linux) أو ملف launchd plist (macOS). راجع [prx service](/ar/prx/cli/#service) للتفاصيل.
:::

## الخطوة 4: محادثة مع PRX

افتح جلسة محادثة تفاعلية مباشرة في الطرفية:

```bash
prx chat
```

يتصل هذا بالخادم العامل ويفتح واجهة REPL حيث يمكنك التحدث مع النموذج اللغوي المضبوط. اكتب رسالتك واضغط Enter:

```
You: What can you help me with?
PRX: I can help you with a wide range of tasks...
```

يمكنك أيضًا تحديد مزود ونموذج لجلسة واحدة:

```bash
prx chat --provider ollama --model llama3.2
```

اضغط `Ctrl+C` أو اكتب `/quit` للخروج من المحادثة.

## الخطوة 5: ربط قناة

يدعم PRX 19 قناة مراسلة. لربط واحدة، أضف إعداداتها إلى ملف `~/.openprx/config.toml`.

على سبيل المثال، لربط بوت Telegram:

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["your_telegram_username"]
```

ثم أعد تشغيل الخادم لتطبيق القناة الجديدة:

```bash
prx daemon
```

أو استخدم أمر إدارة القنوات:

```bash
prx channel add telegram
```

راجع [نظرة عامة على القنوات](/ar/prx/channels/) للقائمة الكاملة للمنصات المدعومة وإعداداتها.

## الخطوة 6: التحقق من الحالة

اعرض الحالة الحالية لنسخة PRX الخاصة بك:

```bash
prx status
```

يعرض هذا:

- **الإصدار** ومسار الملف التنفيذي
- **مساحة العمل** (المجلد)
- **ملف الإعدادات** (الموقع)
- **المزود** والنموذج المستخدم
- **القنوات النشطة** وحالة اتصالها
- **واجهة الذاكرة** والإحصائيات
- **وقت التشغيل** واستخدام الموارد

مثال على المخرج:

```
PRX Status

Version:     0.3.0
Workspace:   /home/user/.local/share/prx
Config:      /home/user/.openprx/config.toml
Provider:    anthropic (claude-sonnet-4-20250514)
Memory:      markdown (/home/user/.local/share/prx/memory)
Channels:    telegram (connected), cli (active)
Gateway:     http://127.0.0.1:3120
Uptime:      2h 15m
```

## ماذا بعد؟

الآن بعد أن PRX يعمل، استكشف بقية التوثيق:

| الموضوع | الوصف |
|---------|-------|
| [معالج الإعداد الأولي](#onboarding) | تعمق في جميع خيارات الإعداد |
| [القنوات](/ar/prx/channels/) | ربط Telegram وDiscord وSlack و16 منصة أخرى |
| [المزودون](/ar/prx/providers/) | ضبط والتبديل بين مزودي النماذج اللغوية |
| [الأدوات](/ar/prx/tools/) | استكشاف أكثر من 46 أداة مدمجة |
| [التطور الذاتي](/ar/prx/self-evolution/) | تعرّف على نظام التطور L1/L2/L3 |
| [الإعدادات](/ar/prx/config/) | مرجع الإعدادات الكامل مع جميع الخيارات |
| [مرجع سطر الأوامر](/ar/prx/cli/) | مرجع الأوامر الكامل |

---

## معالج الإعداد الأولي {#onboarding}

ينشئ أمر `prx init` ملف الإعدادات الأولي من خلال إرشادك عبر اختيار المزود وإدخال مفتاح API واختيار النموذج وإعداد واجهة الذاكرة. وهو الطريقة الموصى بها لضبط PRX لأول مرة.

### ما يفعله الإعداد الأولي

عند تشغيل `prx init`، ينفذ المعالج الخطوات التالية:

1. **اختيار مزود النماذج اللغوية** -- يطلب منك الاختيار من بين 9 مزودين مدعومين (Anthropic، OpenAI، Google Gemini، Ollama، OpenRouter، إلخ.)
2. **تخزين مفتاح API** -- يكتب بيانات اعتماد المزود بأمان في ملف الإعدادات
3. **جلب النماذج المتاحة** -- يستعلم واجهة API الخاصة بالمزود لعرض النماذج التي يمكنك الوصول إليها
4. **تعيين نموذج افتراضي** -- يتيح لك اختيار النموذج المستخدم افتراضيًا
5. **ضبط واجهة الذاكرة** -- الاختيار بين Markdown (قائم على الملفات) أو SQLite أو PostgreSQL
6. **كتابة ملف الإعدادات** -- ينشئ `~/.openprx/config.toml` بإعداداتك

بعد الإعداد الأولي، يصبح PRX جاهزًا للتشغيل باستخدام `prx daemon` أو `prx chat`.

### الوضع التفاعلي

تجربة الإعداد الافتراضية هي الإعداد السريع الذي يطرح الأسئلة الأساسية فقط. للحصول على معالج تفاعلي كامل يمر عبر كل قسم من أقسام الإعدادات، استخدم الراية `--interactive`:

```bash
prx init --interactive
```

يتضمن المعالج التفاعلي إعدادات إضافية لـ:

- إعدادات مضيف ومنفذ البوابة
- الإعداد المسبق للقنوات (Telegram، Discord، إلخ.)
- مستوى الأمان والاستقلالية
- مجلد مساحة العمل
- إعدادات المراقبة

### الإعداد السريع (الافتراضي)

يشغّل أمر `prx init` الافتراضي إعدادًا سريعًا مبسطًا:

```bash
prx init
```

يسأل فقط عن المزود ومفتاح API والنموذج -- لا شيء أكثر. جميع الإعدادات الأخرى تستخدم قيمًا افتراضية معقولة.

#### الإعداد السريع باستخدام الرايات

تجاوز الأسئلة التفاعلية تمامًا بتمرير الرايات:

```bash
prx init \
  --provider anthropic \
  --api-key sk-ant-api03-xxxxxxxxxxxx \
  --model claude-sonnet-4-20250514
```

الرايات المتاحة:

| الراية | الوصف | مثال |
|--------|-------|------|
| `--provider` | اسم مزود النماذج اللغوية | `anthropic`، `openai`، `ollama`، `openrouter` |
| `--api-key` | مفتاح API أو بيانات اعتماد المزود | `sk-ant-...`، `sk-...` |
| `--model` | معرّف النموذج الافتراضي | `claude-sonnet-4-20250514`، `gpt-4o` |
| `--memory` | واجهة الذاكرة | `markdown`، `sqlite`، `postgres` |
| `--interactive` | تشغيل المعالج التفاعلي الكامل | (بدون قيمة) |
| `--channels-only` | إعادة تشغيل معالج إصلاح القنوات فقط | (بدون قيمة) |

#### أمثلة

**Anthropic Claude مع الإعدادات الافتراضية:**

```bash
prx init --provider anthropic --api-key "$ANTHROPIC_API_KEY"
```

**Ollama محلي (لا حاجة لمفتاح API):**

```bash
prx init --provider ollama --model llama3.2
```

**OpenRouter مع نموذج محدد:**

```bash
prx init --provider openrouter --api-key "$OPENROUTER_API_KEY" --model anthropic/claude-sonnet-4-20250514
```

**OpenAI مع ذاكرة SQLite:**

```bash
prx init --provider openai --api-key "$OPENAI_API_KEY" --model gpt-4o --memory sqlite
```

### ملف الإعدادات

يكتب معالج الإعداد الأولي الإعدادات في:

```
~/.openprx/config.toml
```

على Linux، يتبع هذا مواصفة XDG Base Directory. على macOS، يستخدم `~/Library/Application Support/prx/prx.toml` ما لم يكن `XDG_CONFIG_HOME` معيّنًا.

#### مثال على الإعدادات المولّدة

بعد تشغيل `prx init --provider anthropic --model claude-sonnet-4-20250514`، تبدو الإعدادات المولّدة هكذا:

```toml
# PRX Configuration
# Generated by: prx init

# ── Provider ──────────────────────────────────────────────
default_provider = "anthropic"
default_model = "claude-sonnet-4-20250514"
default_temperature = 0.7
api_key = "sk-ant-api03-xxxxxxxxxxxx"

# ── Workspace ─────────────────────────────────────────────
workspace_dir = "~/.local/share/prx"

# ── Memory ────────────────────────────────────────────────
[memory]
backend = "markdown"
# path defaults to workspace_dir/memory

# ── Gateway ───────────────────────────────────────────────
[gateway]
host = "127.0.0.1"
port = 3120

# ── Channels ──────────────────────────────────────────────
[channels_config]
cli = true

# ── Security ──────────────────────────────────────────────
[security]
autonomy = "supervised"
```

يمكنك تعديل هذا الملف في أي وقت. يدعم PRX [إعادة التحميل الفوري](/ar/prx/config/#hot-reload) -- معظم التغييرات تسري دون إعادة تشغيل الخادم.

#### أقسام الإعدادات

يدعم ملف الإعدادات الأقسام الرئيسية التالية:

| القسم | الغرض |
|-------|-------|
| `default_provider` | مزود النماذج اللغوية المستخدم افتراضيًا |
| `default_model` | النموذج المستخدم افتراضيًا |
| `api_key` | بيانات اعتماد API للمزود |
| `[memory]` | واجهة الذاكرة وإعدادات التخزين |
| `[gateway]` | إعدادات بوابة HTTP/WebSocket |
| `[channels_config]` | إعدادات قنوات المراسلة |
| `[channels_config.telegram]` | إعدادات بوت Telegram |
| `[channels_config.discord]` | إعدادات بوت Discord |
| `[security]` | مستوى الاستقلالية، صندوق الرمل، السياسات |
| `[router]` | استراتيجية توجيه النماذج اللغوية |
| `[self_system]` | إعدادات أنبوب التطور الذاتي |
| `[observability]` | المقاييس، التتبع، التسجيل |
| `[cron]` | إعدادات المهام المجدولة |
| `[plugins]` | مسارات وإعدادات إضافات WASM |

راجع [مرجع الإعدادات الكامل](/ar/prx/config/reference) لكل خيار متاح.

### التحقق بعد الإعداد

بعد الإعداد الأولي، شغّل أمر التشخيص للتحقق من صحة كل شيء:

```bash
prx doctor
```

يتحقق الفاحص من:

- **ملف الإعدادات** -- يتحقق من صحة بنية TOML والحقول المطلوبة
- **اتصال المزود** -- يختبر مفتاح API بالاستعلام من المزود
- **توفر النموذج** -- يؤكد إمكانية الوصول إلى النموذج المختار
- **واجهة الذاكرة** -- يتحقق من قابلية الكتابة على واجهة التخزين
- **اعتماديات النظام** -- يتحقق من الأدوات الاختيارية (git، docker، إلخ.)
- **الشبكة** -- يختبر الاتصال بالخدمات المضبوطة

مثال على المخرج:

```
PRX Doctor

  Config file .............. OK  (~/.openprx/config.toml)
  Provider (anthropic) ..... OK  (authenticated)
  Model .................... OK  (claude-sonnet-4-20250514)
  Memory (markdown) ........ OK  (writable)
  Gateway port (3120) ...... OK  (available)
  Git ...................... OK  (2.43.0)
  Docker ................... WARN (not installed -- sandbox features limited)

All critical checks passed.
```

#### أوامر الفاحص الفرعية

يحتوي الفاحص أيضًا على أوامر فرعية للتشخيص الموجّه:

```bash
# استعراض كتالوجات النماذج عبر جميع المزودين
prx doctor models

# استعراض نماذج مزود محدد
prx doctor models --provider anthropic
```

### معالج إصلاح القنوات

إذا أكملت الإعداد الأولي بالفعل وتريد إضافة أو إصلاح إعدادات القنوات، استخدم الراية `--channels-only`:

```bash
prx init --channels-only
```

يتجاوز هذا إعداد المزود والنموذج وينتقل مباشرة إلى إعدادات القنوات.

### إعادة تشغيل الإعداد الأولي

يمكنك تشغيل `prx init` مرة أخرى في أي وقت. يكتشف المعالج إعداداتك الحالية ويعرض تحديثها بدلاً من الكتابة فوقها من الصفر. تُحفظ إعدادات القنوات الحالية وبيانات الذاكرة والإعدادات المخصصة.

### الخطوات التالية

- [البدء السريع](/ar/prx/getting-started/quickstart) -- تشغيل الخادم والمحادثة
- [القنوات](/ar/prx/channels/) -- ربط منصات المراسلة
- [مرجع الإعدادات](/ar/prx/config/reference) -- القائمة الكاملة لجميع خيارات الإعدادات
