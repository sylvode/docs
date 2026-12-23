---
title: الإعدادات
description: نظرة عامة على نظام إعدادات PRX -- إعدادات قائمة على TOML مع إعادة التحميل الفوري وملفات مقسّمة وأدوات سطر الأوامر وتصدير المخطط.
---
# الإعدادات

يستخدم PRX نظام إعدادات قائم على TOML مع دعم إعادة التحميل الفوري. تتواجد جميع الإعدادات في ملف واحد (مع أجزاء مقسّمة اختيارية)، ومعظم التغييرات تسري فورًا دون إعادة تشغيل الخادم.

## موقع ملف الإعدادات

ملف الإعدادات الرئيسي هو:

```
~/.openprx/config.toml
```

يحدد PRX مجلد الإعدادات بالترتيب التالي:

1. متغير البيئة `OPENPRX_CONFIG_DIR` (إذا كان معيّنًا)
2. متغير البيئة `OPENPRX_WORKSPACE` (إذا كان معيّنًا)
3. علامة مساحة العمل النشطة (`~/.openprx/active_workspace.toml`)
4. `~/.openprx/` (الافتراضي)

مجلد مساحة العمل (حيث تُخزّن الذاكرة والجلسات والبيانات) يكون افتراضيًا `~/.openprx/workspace/`.

## تنسيق TOML

تستخدم إعدادات PRX تنسيق [TOML](https://toml.io/) -- تنسيق بسيط وقابل للقراءة البشرية. إليك إعدادات عمل بسيطة:

```toml
# اختيار المزود والنموذج
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# مفتاح API (أو استخدم متغير البيئة ANTHROPIC_API_KEY)
api_key = "sk-ant-..."

# واجهة الذاكرة
[memory]
backend = "sqlite"
auto_save = true

# خادم البوابة
[gateway]
port = 16830
host = "127.0.0.1"
```

## أقسام الإعدادات

تنتظم الإعدادات في الأقسام الرئيسية التالية:

| القسم | الغرض |
|-------|-------|
| *(المستوى الأعلى)* | المزود الافتراضي، النموذج، درجة الحرارة، مفتاح API |
| `[gateway]` | بوابة HTTP: المضيف، المنفذ، الاقتران، حدود الطلبات |
| `[channels_config]` | قنوات المراسلة: Telegram، Discord، Slack، إلخ. |
| `[channels_config.telegram]` | إعدادات بوت Telegram |
| `[channels_config.discord]` | إعدادات بوت Discord |
| `[memory]` | واجهة الذاكرة وإعدادات التضمينات |
| `[router]` | موجه النماذج اللغوية الإرشادي وAutomix |
| `[security]` | صندوق الرمل، حدود الموارد، تسجيل التدقيق |
| `[autonomy]` | مستويات الاستقلالية وقواعد نطاق الأدوات |
| `[observability]` | واجهة المقاييس والتتبع |
| `[mcp]` | تكامل خادم بروتوكول سياق النموذج |
| `[browser]` | إعدادات أداة أتمتة المتصفح |
| `[web_search]` | إعدادات أدوات البحث على الويب والجلب |
| `[xin]` | محرك المهام المستقلة Xin |
| `[reliability]` | سلاسل إعادة المحاولة والاحتياط |
| `[cost]` | حدود الإنفاق وتسعير النماذج |
| `[cron]` | تعريفات المهام المجدولة |
| `[self_system]` | عناصر التحكم في محرك التطور الذاتي |
| `[proxy]` | إعدادات وكيل HTTP/HTTPS/SOCKS5 |
| `[secrets]` | مخزن بيانات الاعتماد المشفرة |
| `[auth]` | استيراد بيانات الاعتماد الخارجية (Codex CLI، إلخ.) |
| `[storage]` | مزود التخزين الدائم |
| `[tunnel]` | كشف النفق العام |
| `[nodes]` | إعدادات وكيل العقد البعيدة |

راجع [مرجع الإعدادات](/ar/prx/config/reference) للتوثيق الكامل حقلًا بحقل.

## ملفات الإعدادات المقسّمة

لعمليات النشر المعقدة، يدعم PRX تقسيم الإعدادات إلى ملفات أجزاء ضمن مجلد `config.d/` بجانب `config.toml`:

```
~/.openprx/
  config.toml          # الإعدادات الرئيسية (المستوى الأعلى + التجاوزات)
  config.d/
    channels.toml      # قسم [channels_config]
    memory.toml        # قسما [memory] و[storage]
    security.toml      # قسما [security] و[autonomy]
    agents.toml        # قسما [agents] و[sessions_spawn]
    identity.toml      # قسما [identity] و[identity_bindings]
    network.toml       # أقسام [gateway] و[tunnel] و[proxy]
    scheduler.toml     # أقسام [scheduler] و[cron] و[heartbeat]
```

تُدمج ملفات الأجزاء فوق `config.toml` (الأجزاء لها الأولوية). تُحمّل الملفات أبجديًا.

## كيفية التعديل

### المعالج التفاعلي

يرشدك معالج الإعداد عبر اختيار المزود وإعداد القنوات وضبط الذاكرة:

```bash
prx init
```

### أوامر الإعدادات في سطر الأوامر

عرض وتعديل الإعدادات من سطر الأوامر:

```bash
# عرض الإعدادات الحالية
prx config show

# تعديل قيمة محددة
prx config set default_provider anthropic
prx config set default_model "anthropic/claude-sonnet-4-6"

# تشغيل إعادة تحميل يدوية
prx config reload
```

### التحرير المباشر

افتح `~/.openprx/config.toml` في أي محرر نصوص. يتم اكتشاف التغييرات تلقائيًا بواسطة مراقب الملفات وتُطبَّق خلال ثانية واحدة (راجع [إعادة التحميل الفوري](#hot-reload)).

### تصدير المخطط

صدّر مخطط الإعدادات الكامل كـ JSON Schema للإكمال التلقائي والتحقق من الصحة في المحرر:

```bash
prx config schema
```

ينتج هذا مستند JSON Schema يمكن استخدامه مع VS Code أو IntelliJ أو أي محرر يدعم التحقق من صحة مخطط TOML.

## إعادة التحميل الفوري

تُطبَّق معظم تغييرات الإعدادات فورًا دون إعادة تشغيل PRX. يستخدم مراقب الملفات نافذة تأخير مدتها ثانية واحدة ويستبدل الإعدادات الحية ذريًا عند نجاح التحليل. إذا احتوى الملف الجديد على أخطاء بنية، يُحتفظ بالإعدادات السابقة ويُسجَّل تحذير.

راجع [إعادة التحميل الفوري](#hot-reload) لتفاصيل ما يتطلب إعادة تشغيل.

## الخطوات التالية

- [مرجع الإعدادات](/ar/prx/config/reference) -- التوثيق الكامل حقلًا بحقل
- [إعادة التحميل الفوري](#hot-reload) -- ما يتغير فوريًا مقابل ما يتطلب إعادة تشغيل
- [متغيرات البيئة](#environment) -- متغيرات البيئة ومفاتيح API ودعم `.env`
- [مزودو النماذج اللغوية](/ar/prx/providers/) -- إعدادات خاصة بالمزود

---

## إعادة التحميل الفوري {#hot-reload}

يدعم PRX إعادة التحميل الفوري لمعظم تغييرات الإعدادات. عند تحرير `config.toml` (أو أي جزء في `config.d/`)، تُكتشف التغييرات وتُطبَّق خلال ثوانٍ -- بدون الحاجة لإعادة التشغيل.

### كيف يعمل

يستخدم PRX آلية من ثلاث طبقات لتحديثات الإعدادات الحية:

1. **مراقب الملفات** -- يراقب نظام ملفات `notify` مجلد الإعدادات (كلاً من `config.toml` وشجرة `config.d/` بالكامل) بحثًا عن أحداث الكتابة.

2. **التأخير** -- تُؤخَّر الأحداث بنافذة مدتها ثانية واحدة لدمج عمليات الكتابة المتتالية السريعة (مثل المحررات التي تكتب ثم تعيد التسمية).

3. **الاستبدال الذري** -- عند اكتشاف تغيير، يقوم PRX بـ:
   - حساب بصمة SHA-256 للإعدادات الجديدة
   - مقارنتها بآخر بصمة معروفة (يتخطى إذا كانت متطابقة)
   - تحليل TOML الجديد إلى بنية `Config`
   - عند النجاح: نشر الإعدادات الجديدة ذريًا عبر `ArcSwap` (بدون قفل)
   - عند الفشل: الاحتفاظ بالإعدادات السابقة وتسجيل تحذير

يضمن نوع `SharedConfig` (`Arc<ArcSwap<Config>>`) أن جميع المكونات التي تقرأ الإعدادات تحصل على لقطة متسقة بدون تنافس. تستدعي القراءات `.load_full()` للحصول على لقطة `Arc<Config>` تبقى صالحة حتى لو استُبدلت الإعدادات أثناء الاستخدام.

### ما هو قابل لإعادة التحميل الفوري

التغييرات التالية تسري فورًا (خلال ثانية واحدة تقريبًا):

| الفئة | أمثلة |
|-------|-------|
| **إعدادات المزود** | `default_provider`، `default_model`، `default_temperature`، `api_key`، `api_url` |
| **إعدادات القنوات** | `allowed_users` في Telegram، `mention_only` في Discord، `channel_id` في Slack، إلخ. |
| **إعدادات الذاكرة** | `backend`، `auto_save`، `embedding_provider`، فترات الاحتفاظ |
| **إعدادات الموجه** | `enabled`، الأوزان (`alpha`/`beta`/`gamma`/`delta`/`epsilon`)، عتبات Automix |
| **إعدادات الأمان** | واجهة صندوق الرمل، حدود الموارد، إعدادات التدقيق |
| **إعدادات الاستقلالية** | قواعد النطاق، مستويات الاستقلالية |
| **إعدادات MCP** | تعريفات الخوادم، المهل، قوائم سماح الأدوات |
| **إعدادات البحث على الويب** | `enabled`، `provider`، `max_results` |
| **إعدادات المتصفح** | `enabled`، `allowed_domains` |
| **إعدادات Xin** | `enabled`، `interval_minutes`، حدود المهام |
| **إعدادات التكلفة** | `daily_limit_usd`، `monthly_limit_usd`، التسعير |
| **إعدادات الموثوقية** | `max_retries`، `fallback_providers` |
| **إعدادات المراقبة** | `backend`، نقطة نهاية OTLP |
| **إعدادات الوكيل** | عناوين URL للوكيل، قوائم عدم الوكيل، النطاق |

### ما يتطلب إعادة تشغيل

عدد صغير من الإعدادات مرتبطة ببدء التشغيل ولا يمكن تغييرها أثناء التشغيل:

| الإعداد | السبب |
|---------|-------|
| `[gateway] host` | مستمع TCP يُربط مرة واحدة عند بدء التشغيل |
| `[gateway] port` | مستمع TCP يُربط مرة واحدة عند بدء التشغيل |
| إعدادات `[tunnel]` | اتصالات النفق تُنشأ عند بدء التشغيل |
| رموز بوتات القنوات | اتصالات البوتات (استطلاع Telegram الطويل، بوابة Discord، مقبس Slack) تُهيّأ مرة واحدة |

لهذه الإعدادات، يجب إعادة تشغيل خادم PRX:

```bash
# إذا كان يعمل كخدمة systemd
sudo systemctl restart prx

# إذا كان يعمل في المقدمة
# أوقفه بـ Ctrl+C، ثم شغّله مرة أخرى
prx
```

### أمر إعادة التحميل في سطر الأوامر

يمكنك تشغيل إعادة تحميل الإعدادات يدويًا دون تحرير الملف:

```bash
prx config reload
```

هذا مكافئ لاكتشاف مراقب الملفات لتغيير. يعيد قراءة وتحليل ملفات الإعدادات ويستبدل الإعدادات الحية ذريًا. هذا مفيد عندما:

- عدّلت الملف لكن المراقب فاتته الحدث (نادر)
- تريد فرض إعادة تحميل بعد تحديث متغيرات البيئة
- تكتب سكربتات لتغيير الإعدادات

### معالجة الأخطاء

إذا احتوى ملف الإعدادات الجديد على أخطاء:

- **أخطاء بنية TOML** -- يرفض المحلل الملف. تُحتفظ الإعدادات السابقة. يُسجَّل تحذير بتفاصيل خطأ التحليل.
- **قيم حقول غير صالحة** -- يكتشف التحقق مشاكل مثل `confidence_threshold > 1.0` أو `premium_model_id` فارغ عندما يكون Automix مفعّلاً. تُحتفظ الإعدادات السابقة.
- **ملف مفقود** -- إذا حُذف `config.toml`، يسجّل المراقب خطأ لكن الإعدادات في الذاكرة تستمر في العمل.

في جميع حالات الخطأ، يستمر PRX في العمل بآخر إعدادات صالحة معروفة. لا تُفقد أي بيانات ولا يحدث انقطاع في الخدمة.

### مراقبة إعادات التحميل

يحتفظ `HotReloadManager` بعداد `reload_version` أحادي الاتجاه يزداد مع كل إعادة تحميل ناجحة. يمكنك التحقق من الإصدار الحالي عبر نقطة نهاية حالة البوابة:

```bash
curl http://localhost:16830/api/status
```

تتضمن الاستجابة عدد إعادات التحميل الحالي، مما يساعدك في التحقق من تطبيق تغييراتك.

### إعادة تحميل الملفات المقسّمة

عند استخدام ملفات إعدادات مقسّمة (`config.d/*.toml`)، يراقب المراقب مجلد `config.d/` بالكامل بشكل متكرر. يؤدي التغيير في أي جزء `.toml` إلى إعادة دمج كاملة وإعادة تحميل لجميع الإعدادات. هذا يعني:

- تحرير `config.d/channels.toml` يعيد تحميل الإعدادات بالكامل (ليس فقط القنوات)
- إضافة أو إزالة ملف جزء يؤدي إلى إعادة تحميل
- ترتيب الدمج أبجدي حسب اسم الملف، مع أولوية الأجزاء على `config.toml`

---

## متغيرات البيئة {#environment}

يقرأ PRX متغيرات البيئة لمفاتيح API ومسارات الإعدادات وتجاوزات وقت التشغيل. تأخذ متغيرات البيئة الأولوية على القيم في `config.toml` للحقول الحساسة أمنيًا مثل مفاتيح API.

### مسارات الإعدادات

| المتغير | القيمة الافتراضية | الوصف |
|---------|-------------------|-------|
| `OPENPRX_CONFIG_DIR` | `~/.openprx` | تجاوز مجلد الإعدادات. يبحث PRX عن `config.toml` و`config.d/` داخل هذا المجلد |
| `OPENPRX_WORKSPACE` | `~/.openprx/workspace` | تجاوز مجلد مساحة العمل (الذاكرة، الجلسات، البيانات) |

عند تعيين `OPENPRX_CONFIG_DIR`، يأخذ الأولوية على `OPENPRX_WORKSPACE` وعلامة مساحة العمل النشطة.

ترتيب تحديد مجلد الإعدادات:

1. `OPENPRX_CONFIG_DIR` (الأولوية الأعلى)
2. `OPENPRX_WORKSPACE`
3. علامة مساحة العمل النشطة (`~/.openprx/active_workspace.toml`)
4. `~/.openprx/` (الافتراضي)

### مفاتيح API للمزودين

لكل مزود متغير بيئة مخصص. يتحقق PRX منها قبل الرجوع إلى حقل `api_key` في `config.toml`.

#### المزودون الأساسيون

| المتغير | المزود |
|---------|--------|
| `ANTHROPIC_API_KEY` | Anthropic (Claude) |
| `OPENAI_API_KEY` | OpenAI |
| `GEMINI_API_KEY` | Google Gemini |
| `GOOGLE_API_KEY` | Google Gemini (بديل) |
| `OPENROUTER_API_KEY` | OpenRouter |
| `OLLAMA_API_KEY` | Ollama (عادة غير مطلوب) |
| `GLM_API_KEY` | Zhipu GLM |
| `ZAI_API_KEY` | Z.AI |
| `MINIMAX_API_KEY` | Minimax |
| `MOONSHOT_API_KEY` | Moonshot |
| `DASHSCOPE_API_KEY` | Alibaba Qwen (DashScope) |

#### رموز OAuth

بعض المزودين يدعمون مصادقة OAuth بالإضافة إلى (أو بدلاً من) مفاتيح API:

| المتغير | المزود | الوصف |
|---------|--------|-------|
| `ANTHROPIC_OAUTH_TOKEN` | Anthropic | رمز OAuth لـ Claude Code |
| `CLAUDE_CODE_ACCESS_TOKEN` | Anthropic | رمز وصول Claude Code (بديل) |
| `CLAUDE_CODE_REFRESH_TOKEN` | Anthropic | رمز تحديث Claude Code للتجديد التلقائي |
| `MINIMAX_OAUTH_TOKEN` | Minimax | رمز وصول OAuth لـ Minimax |
| `MINIMAX_OAUTH_REFRESH_TOKEN` | Minimax | رمز تحديث OAuth لـ Minimax |
| `MINIMAX_OAUTH_CLIENT_ID` | Minimax | تجاوز معرّف عميل OAuth |
| `MINIMAX_OAUTH_REGION` | Minimax | منطقة OAuth (`global` أو `cn`) |
| `QWEN_OAUTH_TOKEN` | Qwen | رمز وصول OAuth لـ Qwen |
| `QWEN_OAUTH_REFRESH_TOKEN` | Qwen | رمز تحديث OAuth لـ Qwen |
| `QWEN_OAUTH_CLIENT_ID` | Qwen | تجاوز معرّف عميل OAuth لـ Qwen |
| `QWEN_OAUTH_RESOURCE_URL` | Qwen | تجاوز عنوان URL لمورد OAuth لـ Qwen |

#### المزودون المتوافقون / الطرف الثالث

| المتغير | المزود |
|---------|--------|
| `GROQ_API_KEY` | Groq |
| `MISTRAL_API_KEY` | Mistral |
| `DEEPSEEK_API_KEY` | DeepSeek |
| `XAI_API_KEY` | xAI (Grok) |
| `TOGETHER_API_KEY` | Together AI |
| `FIREWORKS_API_KEY` | Fireworks AI |
| `PERPLEXITY_API_KEY` | Perplexity |
| `COHERE_API_KEY` | Cohere |
| `NVIDIA_API_KEY` | NVIDIA NIM |
| `VENICE_API_KEY` | Venice |
| `LLAMACPP_API_KEY` | llama.cpp server |
| `KIMI_CODE_API_KEY` | Kimi Code (Moonshot) |
| `QIANFAN_API_KEY` | Baidu Qianfan |
| `CLOUDFLARE_API_KEY` | Cloudflare AI |
| `VERCEL_API_KEY` | Vercel AI |

#### الاحتياطي

| المتغير | الوصف |
|---------|-------|
| `API_KEY` | احتياطي عام يُستخدم عند عدم تعيين متغير خاص بالمزود |

### متغيرات الأدوات والقنوات

| المتغير | الوصف |
|---------|-------|
| `BRAVE_API_KEY` | مفتاح API لـ Brave Search (لـ `[web_search]` مع `provider = "brave"`) |
| `GITHUB_TOKEN` | رمز وصول شخصي لـ GitHub (يُستخدم من قبل المهارات والتكاملات) |
| `GOOGLE_APPLICATION_CREDENTIALS` | مسار ملف ADC لـ Google Cloud (Gemini عبر حساب الخدمة) |

### متغيرات وقت التشغيل

| المتغير | الوصف |
|---------|-------|
| `PRX_VERSION` | تجاوز سلسلة الإصدار المُبلغ عنها |
| `PRX_AUTOSTART_CHANNELS` | عيّن إلى `"1"` لبدء مستمعي القنوات تلقائيًا عند الإقلاع |
| `PRX_EVOLUTION_CONFIG` | تجاوز مسار إعدادات التطور |
| `PRX_EVOLUTION_DEBUG_RAW` | تفعيل تسجيل تصحيح التطور الخام |

### استبدال المتغيرات في الإعدادات

لا يوسّع PRX بنية `${VAR_NAME}` أصليًا داخل `config.toml`. ومع ذلك، يمكنك تحقيق استبدال متغيرات البيئة من خلال هذه الطرق:

#### 1. استخدام متغيرات البيئة مباشرة

بالنسبة لمفاتيح API، يتحقق PRX تلقائيًا من متغير البيئة المقابل. لا تحتاج لإشارتها في ملف الإعدادات:

```toml
# لا حاجة لـ api_key -- يتحقق PRX من ANTHROPIC_API_KEY تلقائيًا
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
```

#### 2. استخدام غلاف صدفة

أنشئ `config.toml` من قالب باستخدام `envsubst` أو ما شابه:

```bash
envsubst < config.toml.template > ~/.openprx/config.toml
```

#### 3. استخدام إعدادات مقسّمة مع الأسرار

احتفظ بالأسرار في ملف منفصل يُنشأ من متغيرات البيئة وقت النشر:

```bash
# إنشاء جزء الأسرار
cat > ~/.openprx/config.d/secrets.toml << EOF
api_key = "$ANTHROPIC_API_KEY"

[channels_config.telegram]
bot_token = "$TELEGRAM_BOT_TOKEN"
EOF
```

### دعم ملفات `.env`

لا يحمّل PRX ملفات `.env` تلقائيًا. إذا كنت تحتاج دعم ملفات `.env`، استخدم إحدى هذه الطرق:

#### مع systemd

أضف `EnvironmentFile` إلى وحدة الخدمة:

```ini
[Service]
EnvironmentFile=/opt/prx/.env
ExecStart=/usr/local/bin/prx
```

#### مع غلاف صدفة

حمّل ملف `.env` قبل تشغيل PRX:

```bash
#!/bin/bash
set -a
source /opt/prx/.env
set +a
exec prx
```

#### مع direnv

إذا كنت تستخدم [direnv](https://direnv.net/)، ضع ملف `.envrc` في مجلد العمل:

```bash
# .envrc
export ANTHROPIC_API_KEY="sk-ant-..."
export TELEGRAM_BOT_TOKEN="123456:ABC-DEF..."
```

### توصيات الأمان

- **لا تضع مفاتيح API أبدًا** في نظام التحكم بالإصدارات. استخدم متغيرات البيئة أو الأسرار المشفرة.
- يشفّر نظام `[secrets]` في PRX الحقول الحساسة في `config.toml` باستخدام ChaCha20-Poly1305. فعّله بـ `[secrets] encrypt = true` (مفعّل افتراضيًا).
- يستبعد `.dockerignore` المرفق مع PRX ملفات `.env` و`.env.*` من بناء الحاويات.
- تحجب سجلات التدقيق مفاتيح API والرموز تلقائيًا.
- عند استخدام `OPENPRX_CONFIG_DIR` للإشارة إلى مجلد مشترك، تأكد من الصلاحيات المناسبة (`chmod 600 config.toml`).
