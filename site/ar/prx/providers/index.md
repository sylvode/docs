---
title: مزوّدو LLM
description: نظرة عامة على أكثر من 9 مزوّدين لـ LLM يدعمهم PRX، بما في ذلك مصفوفة القدرات والإعداد وسلاسل الرجوع والتوجيه.
---
# مزوّدو LLM

يرتبط PRX بنماذج اللغة الكبيرة عبر **المزوّدين** -- وهي واجهات خلفية قابلة للتركيب تنفّذ السمة `Provider`. يتولى كل مزوّد المصادقة، وتنسيق الطلبات، والبث، وتصنيف الأخطاء لواجهة LLM API محددة.

يوفّر PRX تسعة مزوّدين مدمجين، ونقطة نهاية متوافقة مع OpenAI لخدمات الجهات الخارجية، وبنية تحتية لسلاسل الرجوع والتوجيه الذكي.

## مصفوفة القدرات

| المزوّد | النماذج الأساسية | البث | الرؤية | استخدام الأدوات | OAuth | استضافة ذاتية |
|----------|-----------|-----------|--------|----------|-------|-------------|
| [Anthropic](#anthropic) | Claude Opus 4, Claude Sonnet 4 | نعم | نعم | نعم | نعم (Claude Code) | لا |
| [OpenAI](#openai) | GPT-4o, o1, o3 | نعم | نعم | نعم | لا | لا |
| [Google Gemini](#google-gemini) | Gemini 2.0 Flash, Gemini 1.5 Pro | نعم | نعم | نعم | نعم (Gemini CLI) | لا |
| [OpenAI Codex](/ar/prx/providers/local-and-coding#openai-codex) | Codex models | نعم | لا | نعم | نعم | لا |
| [GitHub Copilot](/ar/prx/providers/local-and-coding#github-copilot) | Copilot Chat models | نعم | لا | نعم | نعم (Device Flow) | لا |
| [Ollama](/ar/prx/providers/local-and-coding#ollama) | Llama 3, Mistral, Qwen, any GGUF | نعم | حسب النموذج | نعم | لا | نعم |
| [AWS Bedrock](#aws-bedrock) | Claude, Titan, Llama | نعم | حسب النموذج | حسب النموذج | AWS IAM | لا |
| [GLM](#glm) | GLM-4, Zhipu, Minimax, Moonshot, Qwen, Z.AI | نعم | حسب النموذج | حسب النموذج | نعم (Minimax/Qwen) | لا |
| [OpenRouter](#openrouter) | 200+ model from multiple vendors | نعم | حسب النموذج | حسب النموذج | لا | لا |
| [Custom Compatible](/ar/prx/providers/local-and-coding#custom-compatible) | أي API متوافق مع OpenAI | نعم | حسب نقطة النهاية | حسب نقطة النهاية | لا | نعم |

## إعداد سريع

يتم إعداد المزوّدين في `~/.config/prx/config.toml` (أو `~/.prx/config.toml`). كحد أدنى، اضبط المزوّد الافتراضي ومرّر مفتاح API:

```toml
# Select the default provider and model
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# API key (can also be set via ANTHROPIC_API_KEY env var)
api_key = "sk-ant-..."
```

لمزوّدات الاستضافة الذاتية مثل Ollama، حدّد نقطة النهاية:

```toml
default_provider = "ollama"
default_model = "llama3:70b"
api_url = "http://localhost:11434"
```

يحل كل مزوّد مفتاح API من (بالترتيب):

1. الحقل `api_key` في `config.toml`
2. متغير بيئة خاص بالمزوّد (مثل `ANTHROPIC_API_KEY` و`OPENAI_API_KEY`)
3. متغير البيئة العام `API_KEY`

راجع [متغيرات البيئة](/ar/prx/config/#environment) للاطلاع على القائمة الكاملة للمتغيرات المدعومة.

## سلاسل الرجوع عبر ReliableProvider

يلف PRX استدعاءات المزوّد داخل طبقة `ReliableProvider` التي توفر:

- **إعادة المحاولة تلقائيًا** مع تراجع أسي للأخطاء المؤقتة (5xx، وحدود المعدل 429، مهلات الشبكة)
- **سلاسل رجوع** -- عند فشل المزوّد الأساسي، يتم توجيه الطلبات تلقائيًا إلى المزوّد التالي في السلسلة
- **كشف الأخطاء غير القابلة لإعادة المحاولة** -- أخطاء العميل مثل مفاتيح API غير الصالحة (401/403) والنماذج غير المعروفة (404) تفشل مباشرة دون إهدار محاولات

اضبط الموثوقية في قسم `[reliability]`:

```toml
[reliability]
max_retries = 3
fallback_providers = ["openai", "gemini"]
```

عندما يُرجع المزوّد الأساسي (مثل Anthropic) خطأً مؤقتًا، يعيد PRX المحاولة حتى `max_retries` مع تراجع. وإذا استُنفدت كل المحاولات، ينتقل إلى أول مزوّد رجوع. تستمر السلسلة حتى استجابة ناجحة أو استنفاد كل المزوّدين.

### تصنيف الأخطاء

يصنّف ReliableProvider الأخطاء إلى فئتين:

- **قابلة لإعادة المحاولة**: HTTP 5xx، و429 (تحديد معدل)، و408 (مهلة)، وأخطاء الشبكة
- **غير قابلة لإعادة المحاولة**: HTTP 4xx (باستثناء 429/408)، مفاتيح API غير الصالحة، النماذج غير المعروفة، الاستجابات غير الصالحة

الأخطاء غير القابلة لإعادة المحاولة تتجاوز إعادة المحاولة وتنتقل مباشرة إلى المزوّد التالي، ما يتجنب زمن انتظار غير ضروري.

## تكامل الموجّه

لإعدادات متعددة النماذج المتقدمة، يدعم PRX موجّه LLM استدلالي يختار المزوّد والنموذج الأمثل لكل طلب بناءً على:

- **تقييم القدرات** -- مطابقة تعقيد الاستعلام مع نقاط قوة النموذج
- **تصنيف Elo** -- تتبع أداء النموذج بمرور الوقت
- **تحسين التكلفة** -- تفضيل النماذج الأرخص للاستعلامات البسيطة
- **وزن زمن الاستجابة** -- احتساب زمن الاستجابة ضمن القرار
- **توجيه دلالي KNN** -- استخدام تضمينات الاستعلامات التاريخية للتوجيه المبني على التشابه
- **تصعيد Automix** -- البدء بنموذج منخفض التكلفة ثم التصعيد إلى نموذج أعلى عند انخفاض الثقة

```toml
[router]
enabled = true
knn_enabled = true

[router.automix]
enabled = true
confidence_threshold = 0.7
premium_model_id = "anthropic/claude-sonnet-4-6"
```

راجع [إعداد الموجّه](/ar/prx/router/) للتفاصيل الكاملة.

## صفحات المزوّدين

- [Anthropic (Claude)](#anthropic)
- [OpenAI](#openai)
- [Google Gemini](#google-gemini)
- [OpenAI Codex](/ar/prx/providers/local-and-coding#openai-codex)
- [GitHub Copilot](/ar/prx/providers/local-and-coding#github-copilot)
- [Ollama](/ar/prx/providers/local-and-coding#ollama)
- [AWS Bedrock](#aws-bedrock)
- [GLM (Zhipu / Minimax / Moonshot / Qwen / Z.AI)](#glm)
- [OpenRouter](#openrouter)
- [Custom Compatible Endpoint](/ar/prx/providers/local-and-coding#custom-compatible)

---

## Anthropic {#anthropic}

> يمكنك الوصول إلى نماذج Claude ‏(Opus، Sonnet، Haiku) عبر Anthropic Messages API مع استخدام الأدوات بشكل أصلي، ودعم الرؤية، وتخزين المطالبات مؤقتًا، والتجديد التلقائي لرموز OAuth.

### المتطلبات المسبقة

- مفتاح Anthropic API من [console.anthropic.com](https://console.anthropic.com/)، **أو**
- رمز OAuth لـ Claude Code (يتم اكتشافه تلقائيًا من `~/.claude/.credentials.json`)

### إعداد سريع

#### 1. الحصول على مفتاح API

1. سجّل في [console.anthropic.com](https://console.anthropic.com/)
2. انتقل إلى **API Keys** في لوحة التحكم
3. انقر **Create Key** ثم انسخ المفتاح (يبدأ بـ `sk-ant-`)

#### 2. الإعداد

```toml
[default]
provider = "anthropic"
model = "claude-sonnet-4-20250514"

[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
```

أو اضبط متغير البيئة:

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

#### 3. التحقق

```bash
prx doctor models
```

### النماذج المتاحة

| النموذج | السياق | الرؤية | استخدام الأدوات | ملاحظات |
|-------|---------|--------|----------|-------|
| `claude-opus-4-20250514` | 200K | نعم | نعم | الأعلى قدرة، الأفضل للاستدلال المعقّد |
| `claude-sonnet-4-20250514` | 200K | نعم | نعم | أفضل توازن بين السرعة والقدرة |
| `claude-haiku-3-5-20241022` | 200K | نعم | نعم | الأسرع والأكثر كفاءة من حيث التكلفة |
| `claude-sonnet-4-6` | 200K | نعم | نعم | أحدث إصدار Sonnet |
| `claude-opus-4-6` | 200K | نعم | نعم | أحدث إصدار Opus |

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `api_key` | string | مطلوب | مفتاح Anthropic API ‏(`sk-ant-...`) أو رمز OAuth |
| `api_url` | string | `https://api.anthropic.com` | عنوان API أساسي مخصص (للوكيل) |
| `model` | string | `claude-sonnet-4-20250514` | النموذج الافتراضي للاستخدام |

### الميزات

#### الاستدعاء الأصلي للأدوات

يرسل PRX تعريفات الأدوات بصيغة Anthropic الأصلية باستخدام `input_schema`، ما يتجنب التحويل غير الدقيق من صيغة OpenAI إلى Anthropic. يتم تغليف نتائج الأدوات بشكل صحيح ككتل محتوى `tool_result`.

#### الرؤية (تحليل الصور)

الصور المضمّنة في الرسائل بعلامات `[IMAGE:data:image/png;base64,...]` تُحوَّل تلقائيًا إلى كتل محتوى `image` الأصلية في Anthropic مع حقول `media_type` و`source_type` الصحيحة. يتم دعم الصور حتى 20 MB (ويتم تسجيل تحذير للحمولات التي تتجاوز هذا الحجم).

#### التخزين المؤقت للمطالبات

يطبّق PRX تلقائيًا التخزين المؤقت الفوري (ephemeral) الخاص بـ Anthropic لتقليل التكلفة وزمن الاستجابة:

- **مطالبات النظام** الأكبر من ~1024 رمزًا (3 KB) تحصل على كتلة `cache_control`
- **المحادثات** التي تحتوي على أكثر من 4 رسائل غير نظامية يتم فيها تخزين آخر رسالة مؤقتًا
- **تعريفات الأدوات** يتم وضع علامة `cache_control: ephemeral` على آخر أداة

لا يلزم أي إعداد؛ يتم تطبيق التخزين المؤقت بشكل شفاف.

#### التجديد التلقائي لرمز OAuth

عند استخدام بيانات اعتماد Claude Code، يقوم PRX تلقائيًا بما يلي:

1. يكتشف رموز OAuth المخزنة مؤقتًا من `~/.claude/.credentials.json`
2. يجدّد الرموز استباقيًا قبل انتهاء الصلاحية بـ 90 ثانية
3. يعيد المحاولة عند استجابات 401 باستخدام رمز جديد
4. يحفظ بيانات الاعتماد المحدَّثة مرة أخرى على القرص

وهذا يعني أن `prx` يمكنه الاستفادة من تسجيل دخول Claude Code الحالي دون أي إعداد إضافي.

#### تكامل Claude Code

يتعرف PRX على المصادر التالية لمصادقة Anthropic:

| المصدر | الاكتشاف |
|--------|-----------|
| مفتاح API مباشر | بادئة `sk-ant-api-...`، يُرسل عبر ترويسة `x-api-key` |
| رمز إعداد OAuth | بادئة `sk-ant-oat01-...`، يُرسل عبر `Authorization: Bearer` مع ترويسة `anthropic-beta` |
| بيانات اعتماد Claude Code المخزنة | `~/.claude/.credentials.json` مع `access_token` + `refresh_token` |
| متغير بيئة | `ANTHROPIC_API_KEY` |

#### عنوان أساسي مخصص

للتوجيه عبر وكيل أو نقطة نهاية بديلة:

```toml
[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
api_url = "https://my-proxy.example.com"
```

### الأسماء المستعارة للمزوّد

كل الأسماء التالية تُحل إلى مزوّد Anthropic:

- `anthropic`
- `claude-code`
- `claude-cli`

### استكشاف الأخطاء وإصلاحها

#### "Anthropic credentials not set"

لم يتمكن PRX من العثور على أي مصادقة. تأكد من ضبط أحد الخيارات التالية:

1. متغير البيئة `ANTHROPIC_API_KEY`
2. `api_key` في `config.toml` تحت `[providers.anthropic]`
3. ملف `~/.claude/.credentials.json` صالح من Claude Code

#### 401 Unauthorized

- **مفتاح API**: تحقق أنه يبدأ بـ `sk-ant-api-` ولم تنتهِ صلاحيته
- **رمز OAuth**: شغّل `prx auth login --provider anthropic` لإعادة المصادقة، أو أعد تشغيل Claude Code لتحديث الرمز
- **مشكلة وكيل**: إذا كنت تستخدم `api_url` مخصصًا، تأكد أن الوكيل يمرر ترويسة `x-api-key` أو `Authorization` بشكل صحيح

#### حمولة الصورة كبيرة جدًا

توصي Anthropic بأن تكون الصور أقل من 20 MB بصيغة base64. غيّر حجم الصور الكبيرة أو اضغطها قبل الإرسال.

#### التخزين المؤقت للمطالبات لا يعمل

التخزين المؤقت تلقائي لكنه يتطلب:
- مطالبة نظام أكبر من 3 KB لتفعيل التخزين المؤقت على مستوى النظام
- أكثر من 4 رسائل غير نظامية لتفعيل التخزين المؤقت للمحادثة
- إصدار API `2023-06-01` (يضبطه PRX تلقائيًا)

---

## OpenAI {#openai}

> الوصول إلى نماذج GPT عبر OpenAI Chat Completions API مع استدعاء الدوال الأصلي، ودعم الرؤية، ودعم نماذج الاستدلال.

### المتطلبات المسبقة

- مفتاح OpenAI API من [platform.openai.com](https://platform.openai.com/)

### إعداد سريع

#### 1. الحصول على مفتاح API

1. سجّل في [platform.openai.com](https://platform.openai.com/)
2. انتقل إلى **API Keys** في الشريط الجانبي الأيسر
3. انقر **Create new secret key** وانسخه (يبدأ بـ `sk-`)

#### 2. الإعداد

```toml
[default]
provider = "openai"
model = "gpt-4o"

[providers.openai]
api_key = "${OPENAI_API_KEY}"
```

أو اضبط متغير البيئة:

```bash
export OPENAI_API_KEY="sk-..."
```

#### 3. التحقق

```bash
prx doctor models
```

### النماذج المتاحة

| النموذج | السياق | الرؤية | استخدام الأدوات | ملاحظات |
|-------|---------|--------|----------|-------|
| `gpt-4o` | 128K | نعم | نعم | أفضل نموذج للأغراض العامة |
| `gpt-4o-mini` | 128K | نعم | نعم | أصغر وأسرع وأرخص |
| `gpt-4-turbo` | 128K | نعم | نعم | النموذج الرائد من الجيل السابق |
| `o3` | 128K | نعم | نعم | نموذج استدلال |
| `o4-mini` | 128K | نعم | نعم | نموذج استدلال أصغر |
| `gpt-4` | 8K | لا | نعم | GPT-4 الأصلي |

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `api_key` | string | مطلوب | مفتاح OpenAI API ‏(`sk-...`) |
| `api_url` | string | `https://api.openai.com/v1` | عنوان API أساسي مخصص |
| `model` | string | `gpt-4o` | النموذج الافتراضي للاستخدام |

### الميزات

#### الاستدعاء الأصلي للدوال

يرسل PRX الأدوات بصيغة `function` الأصلية في OpenAI. تتضمن تعريفات الأدوات `name` و`description` و`parameters` (JSON Schema). يدعم المزود `tool_choice: "auto"` للاختيار التلقائي للأدوات.

#### الرؤية

يمكن للنماذج الداعمة للرؤية (GPT-4o وGPT-4o-mini) تحليل الصور المدرجة في المحادثة. تُرسل الصور inline عبر صيغة الرسائل القياسية.

#### دعم نماذج الاستدلال

بالنسبة لنماذج الاستدلال (o1 وo3 وo4-mini)، يتعامل PRX تلقائيًا مع الرجوع إلى `reasoning_content`. عندما يعيد النموذج المخرجات في `reasoning_content` بدلًا من `content`، يستخرج PRX نص الاستدلال بشكل شفاف.

#### المحادثات متعددة الأدوار

يُحفَظ كامل سجل المحادثة ويُرسل إلى API، بما في ذلك مطالبات النظام، ورسائل المستخدم، وردود المساعد، وأزواج استدعاء/نتائج الأدوات بصيغة OpenAI المهيكلة الأصلية.

#### عنوان أساسي مخصص

لاستخدام وكيل أو Azure OpenAI أو أي نقطة نهاية متوافقة مع OpenAI:

```toml
[providers.openai]
api_key = "${OPENAI_API_KEY}"
api_url = "https://my-proxy.example.com/v1"
```

#### تدفئة الاتصال

عند بدء التشغيل، يرسل PRX طلب `GET /models` خفيفًا لإنشاء تجمعات اتصال TLS وHTTP/2، ما يقلل زمن الاستجابة لأول طلب فعلي.

### استكشاف الأخطاء وإصلاحها

#### "OpenAI API key not set"

اضبط متغير البيئة `OPENAI_API_KEY` أو أضف `api_key` إلى `[providers.openai]` في `config.toml`.

#### 429 Rate Limit

تفرض OpenAI حدودًا للدقائق على عدد الرموز والطلبات. الحلول:
- انتظر وأعد المحاولة (PRX يعالج هذا تلقائيًا باستخدام غلاف المزوّد الموثوق)
- رقِّ خطة OpenAI الخاصة بك لحدود أعلى
- استخدم `fallback_providers` للرجوع إلى مزوّد آخر أثناء تحديد المعدل

#### استجابة فارغة من نماذج الاستدلال

إذا كنت تستخدم o1/o3/o4-mini وتحصل على استجابات فارغة، فهذا سلوك متوقع عندما يكون خرج النموذج بالكامل في `reasoning_content`. يرجع PRX تلقائيًا إلى `reasoning_content` عندما يكون `content` فارغًا.

---

## Google Gemini {#google-gemini}

> الوصول إلى نماذج Gemini عبر Google Generative Language API مع دعم مفاتيح API، ورموز Gemini CLI OAuth، ونوافذ سياق طويلة تصل إلى 2M رمز.

### المتطلبات المسبقة

- مفتاح Google AI Studio API من [aistudio.google.com](https://aistudio.google.com/app/apikey)، **أو**
- تثبيت Gemini CLI مع إتمام المصادقة (`gemini` command)، **أو**
- متغير بيئة `GEMINI_API_KEY` أو `GOOGLE_API_KEY`

### إعداد سريع

#### 1. الحصول على مفتاح API

**الخيار A: مفتاح API (موصى به لمعظم المستخدمين)**

1. زر [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. انقر **Create API key**
3. انسخ المفتاح

**الخيار B: Gemini CLI (إعداد صفري للمستخدمين الحاليين)**

إذا كنت تستخدم Gemini CLI بالفعل، يكتشف PRX رمز OAuth تلقائيًا من `~/.gemini/oauth_creds.json`. لا حاجة إلى أي إعداد إضافي.

#### 2. الإعداد

```toml
[default]
provider = "gemini"
model = "gemini-2.5-flash"

[providers.gemini]
api_key = "${GEMINI_API_KEY}"
```

أو اضبط متغير البيئة:

```bash
export GEMINI_API_KEY="AIza..."
```

#### 3. التحقق

```bash
prx doctor models
```

### النماذج المتاحة

| النموذج | السياق | الرؤية | استخدام الأدوات | ملاحظات |
|-------|---------|--------|----------|-------|
| `gemini-2.5-pro` | 1M | نعم | نعم | أقوى نموذج Gemini |
| `gemini-2.5-flash` | 1M | نعم | نعم | سريع وفعّال من ناحية التكلفة |
| `gemini-2.0-flash` | 1M | نعم | نعم | جيل فلاش السابق |
| `gemini-1.5-pro` | 2M | نعم | نعم | أطول نافذة سياق |
| `gemini-1.5-flash` | 1M | نعم | نعم | الجيل السابق |

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `api_key` | string | اختياري | مفتاح Google AI API ‏(`AIza...`) |
| `model` | string | `gemini-2.5-flash` | النموذج الافتراضي للاستخدام |

### الميزات

#### طرق مصادقة متعددة

يحل PRX بيانات اعتماد Gemini وفق أولوية الترتيب التالية:

| الأولوية | المصدر | آلية العمل |
|----------|--------|--------------|
| 1 | مفتاح API صريح في الإعداد | يُرسل كمعامل استعلام `?key=` إلى API العامة |
| 2 | متغير البيئة `GEMINI_API_KEY` | كما سبق |
| 3 | متغير البيئة `GOOGLE_API_KEY` | كما سبق |
| 4 | رمز Gemini CLI OAuth | يُرسل كـ `Authorization: Bearer` إلى Code Assist API الداخلي |

#### تكامل Gemini CLI OAuth

إذا أجريت المصادقة عبر Gemini CLI (`gemini` command)، يقوم PRX تلقائيًا بما يلي:

1. يقرأ `~/.gemini/oauth_creds.json`
2. يتحقق من انتهاء صلاحية الرمز (ويتخطى الرموز المنتهية مع تحذير)
3. يوجّه الطلبات إلى Code Assist API الداخلي من Google (`cloudcode-pa.googleapis.com`) باستخدام صيغة الغلاف الصحيحة

هذا يعني أن مستخدمي Gemini CLI الحاليين يمكنهم استخدام PRX دون إعداد إضافي.

#### نوافذ سياق طويلة

تدعم نماذج Gemini نوافذ سياق طويلة جدًا (حتى 2M رمز في Gemini 1.5 Pro). يضبط PRX قيمة `maxOutputTokens` إلى 8192 افتراضيًا. ويُرسل كامل سجل المحادثة كـ `contents` مع تعيين صحيح للأدوار (`user`/`model`).

#### تعليمات النظام

تُرسل مطالبات النظام باستخدام الحقل الأصلي `systemInstruction` في Gemini (وليس كرسالة عادية)، لضمان التعامل معها بالشكل الصحيح من النموذج.

#### تنسيق تلقائي لاسم النموذج

يقوم PRX تلقائيًا بإضافة `models/` إلى أسماء النماذج عند الحاجة. يعمل كل من `gemini-2.5-flash` و`models/gemini-2.5-flash` بشكل صحيح.

### الأسماء المستعارة للمزوّد

كل الأسماء التالية تُحل إلى مزود Gemini:

- `gemini`
- `google`
- `google-gemini`

### استكشاف الأخطاء وإصلاحها

#### "Gemini API key not found"

تعذر على PRX العثور على مصادقة. الخيارات:

1. اضبط متغير البيئة `GEMINI_API_KEY`
2. شغّل Gemini CLI (`gemini`) لإتمام المصادقة (سيتم إعادة استخدام الرموز تلقائيًا)
3. احصل على مفتاح API من [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
4. شغّل `prx onboard` للإعداد التفاعلي

#### "400 Bad Request: API key not valid" مع Gemini CLI

يحدث هذا عندما تُرسل رموز OAuth من Gemini CLI إلى نقطة نهاية API العامة. يتعامل PRX مع هذا بتوجيه رموز OAuth تلقائيًا إلى نقطة النهاية الداخلية `cloudcode-pa.googleapis.com`. إذا ظهر هذا الخطأ، تأكد أنك تستخدم أحدث إصدار من PRX.

#### "Gemini CLI OAuth token expired"

أعد تشغيل Gemini CLI (`gemini`) لتحديث الرمز. لا يقوم PRX بتحديث رموز Gemini CLI تلقائيًا (على عكس رموز Anthropic OAuth).

#### 403 Forbidden

قد لا يكون مفتاح API لديك مفعّلًا لـ Generative Language API. انتقل إلى [Google Cloud Console](https://console.cloud.google.com/) وفعّل **Generative Language API** لمشروعك.

---

## AWS Bedrock {#aws-bedrock}

> الوصول إلى نماذج الأساس (Claude، Titan، Llama، Mistral والمزيد) عبر Converse API في AWS Bedrock مع مصادقة SigV4، واستدعاء الأدوات الأصلي، وتخزين المطالبات مؤقتًا.

### المتطلبات المسبقة

- حساب AWS مع تفعيل الوصول إلى نماذج Bedrock
- بيانات اعتماد AWS ‏(Access Key ID + Secret Access Key) مع صلاحيات `bedrock:InvokeModel`

### إعداد سريع

#### 1. تفعيل الوصول إلى النموذج

1. افتح [AWS Bedrock Console](https://console.aws.amazon.com/bedrock/)
2. انتقل إلى **Model access** في الشريط الجانبي الأيسر
3. اطلب الوصول إلى النماذج التي تريد استخدامها (مثل Anthropic Claude وMeta Llama)

#### 2. إعداد بيانات اعتماد AWS

```bash
export AWS_ACCESS_KEY_ID="AKIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_REGION="us-east-1"  # optional, defaults to us-east-1
```

#### 3. إعداد PRX

```toml
[default]
provider = "bedrock"
model = "anthropic.claude-sonnet-4-20250514-v1:0"
```

#### 4. التحقق

```bash
prx doctor models
```

### النماذج المتاحة

تتبع معرفات النماذج في Bedrock الصيغة `<provider>.<model>-<version>`:

| Model ID | Provider | Context | Vision | Tool Use | Notes |
|----------|----------|---------|--------|----------|-------|
| `anthropic.claude-sonnet-4-20250514-v1:0` | Anthropic | 200K | Yes | Yes | Claude Sonnet 4 |
| `anthropic.claude-sonnet-4-6-v1:0` | Anthropic | 200K | Yes | Yes | Latest Claude Sonnet |
| `anthropic.claude-opus-4-6-v1:0` | Anthropic | 200K | Yes | Yes | Claude Opus |
| `anthropic.claude-3-5-haiku-20241022-v1:0` | Anthropic | 200K | Yes | Yes | Fast Claude model |
| `meta.llama3-1-70b-instruct-v1:0` | Meta | 128K | No | Yes | Llama 3.1 70B |
| `mistral.mistral-large-2407-v1:0` | Mistral | 128K | No | Yes | Mistral Large |
| `amazon.titan-text-premier-v1:0` | Amazon | 32K | No | No | Amazon Titan |

راجع [توثيق AWS Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/models-supported.html) للحصول على القائمة الكاملة للنماذج المتاحة في منطقتك.

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `model` | string | مطلوب | معرّف نموذج Bedrock (مثل `anthropic.claude-sonnet-4-6`) |

تتم المصادقة بالكامل عبر متغيرات بيئة AWS:

| متغير البيئة | مطلوب | الوصف |
|---------------------|----------|-------------|
| `AWS_ACCESS_KEY_ID` | نعم | معرّف مفتاح وصول AWS |
| `AWS_SECRET_ACCESS_KEY` | نعم | مفتاح AWS السري |
| `AWS_SESSION_TOKEN` | لا | رمز جلسة مؤقت (للأدوار المفترضة) |
| `AWS_REGION` | لا | منطقة AWS ‏(الافتراضي: `us-east-1`) |
| `AWS_DEFAULT_REGION` | لا | منطقة احتياطية إذا لم يتم ضبط `AWS_REGION` |

### الميزات

#### توقيع SigV4 بدون تبعيات

ينفّذ PRX توقيع طلبات AWS SigV4 باستخدام مكتبات `hmac` و`sha2` فقط، دون الاعتماد على AWS SDK. هذا يُبقي الحزمة صغيرة ويتجنب تعارضات إصدارات SDK. يشمل التوقيع:

- سلسلة اشتقاق مفتاح HMAC-SHA256
- بناء طلب canonical مع ترويسات مرتبة
- دعم `x-amz-security-token` لبيانات الاعتماد المؤقتة

#### Converse API

يستخدم PRX واجهة Converse API في Bedrock (وليس واجهة InvokeModel القديمة)، والتي توفر:
- صيغة رسائل موحدة عبر جميع مزودي النماذج
- استدعاء أدوات منظّمًا باستخدام كتل `toolUse` و`toolResult`
- دعم مطالبات النظام
- صيغة استجابة متسقة

#### الاستدعاء الأصلي للأدوات

تُرسل الأدوات باستخدام صيغة `toolConfig` الأصلية في Bedrock مع تعريفات `toolSpec` التي تتضمن `name` و`description` و`inputSchema`. تُلف نتائج الأدوات ككتل محتوى `toolResult` داخل رسائل `user`.

#### التخزين المؤقت للمطالبات

يطبّق PRX آليات Bedrock للتخزين المؤقت للمطالبات (بنفس الحدود المستخدمة في مزود Anthropic):
- مطالبات النظام الأكبر من 3 KB تحصل على كتلة `cachePoint`
- المحادثات التي تحتوي على أكثر من 4 رسائل غير نظامية يتم وسم آخر رسالة فيها بـ `cachePoint`

#### ترميز URL لمعرفات النماذج

معرفات نماذج Bedrock التي تحتوي على النقطتين (مثل `v1:0`) تحتاج معالجة خاصة. PRX:
- يرسل النقطتين كما هي في رابط HTTP (كما يفعل reqwest)
- يرمّز النقطتين إلى `%3A` في canonical URI لتوقيع SigV4
- يضمن هذا النهج المزدوج نجاح التوجيه عبر HTTP والتحقق من التوقيع معًا

### الأسماء المستعارة للمزوّد

الأسماء التالية تُحل إلى مزود Bedrock:

- `bedrock`
- `aws-bedrock`

### استكشاف الأخطاء وإصلاحها

#### "AWS Bedrock credentials not set"

تأكد من ضبط كل من `AWS_ACCESS_KEY_ID` و`AWS_SECRET_ACCESS_KEY` كمتغيرات بيئة. لا يقرأ PRX من `~/.aws/credentials` أو `~/.aws/config`.

#### 403 AccessDeniedException

الأسباب الشائعة:
- مستخدم/دور IAM لا يملك صلاحية `bedrock:InvokeModel`
- لم تطلب الوصول إلى النموذج من وحدة تحكم Bedrock
- النموذج غير متاح في المنطقة المضبوطة

#### SignatureDoesNotMatch

يشير هذا غالبًا إلى انحراف في ساعة النظام. تأكد من مزامنة ساعة النظام:
```bash
# Linux
sudo ntpdate pool.ntp.org
# macOS
sudo sntp -sS pool.ntp.org
```

#### النموذج غير متاح في المنطقة

ليست كل النماذج متاحة في كل المناطق. راجع [مصفوفة توافر نماذج Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/models-regions.html) واضبط `AWS_REGION` وفقًا لذلك.

#### استخدام بيانات اعتماد مؤقتة (STS)

إذا كنت تستخدم AWS STS (أدوار مفترضة، SSO)، اضبط المتغيرات الثلاثة:
```bash
export AWS_ACCESS_KEY_ID="ASIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_SESSION_TOKEN="..."
```

يتم تضمين رمز الجلسة تلقائيًا في توقيع SigV4 كترويسة `x-amz-security-token`.

---

## GLM (Zhipu AI) {#glm}

> الوصول إلى نماذج Zhipu GLM وعائلة من مزودي الذكاء الاصطناعي الصينيين عبر إعداد موحّد. يتضمن أسماء مستعارة لـ Minimax وMoonshot ‏(Kimi) وQwen ‏(DashScope) وZ.AI.

### المتطلبات المسبقة

- مفتاح Zhipu AI API من [open.bigmodel.cn](https://open.bigmodel.cn/) (لنماذج GLM)، **أو**
- مفاتيح API للمزوّد المحدد الذي تريد استخدامه (Minimax، Moonshot، Qwen، إلخ)

### إعداد سريع

#### 1. الحصول على مفتاح API

1. سجّل في [open.bigmodel.cn](https://open.bigmodel.cn/)
2. انتقل إلى قسم API Keys
3. أنشئ مفتاحًا جديدًا (الصيغة: `id.secret`)

#### 2. الإعداد

```toml
[default]
provider = "glm"
model = "glm-4-plus"

[providers.glm]
api_key = "${GLM_API_KEY}"
```

أو اضبط متغير البيئة:

```bash
export GLM_API_KEY="abc123.secretXYZ"
```

#### 3. التحقق

```bash
prx doctor models
```

### النماذج المتاحة

#### نماذج GLM

| Model | Context | Vision | Tool Use | Notes |
|-------|---------|--------|----------|-------|
| `glm-4-plus` | 128K | Yes | Yes | Most capable GLM model |
| `glm-4` | 128K | Yes | Yes | Standard GLM-4 |
| `glm-4-flash` | 128K | Yes | Yes | Fast and cost-effective |
| `glm-4v` | 128K | Yes | Yes | Vision-optimized |

#### المزوّدات ذات الأسماء المستعارة

يدعم PRX أيضًا هؤلاء المزوّدين كأسماء مستعارة يتم توجيهها عبر الواجهة المتوافقة مع OpenAI:

| Provider | Alias Names | Base URL | Key Models |
|----------|-------------|----------|------------|
| **Minimax** | `minimax`, `minimax-intl`, `minimax-cn` | `api.minimax.io/v1` (intl), `api.minimaxi.com/v1` (CN) | `MiniMax-Text-01`, `abab6.5s` |
| **Moonshot** | `moonshot`, `kimi`, `moonshot-intl`, `kimi-cn` | `api.moonshot.ai/v1` (intl), `api.moonshot.cn/v1` (CN) | `moonshot-v1-128k`, `moonshot-v1-32k` |
| **Qwen** | `qwen`, `dashscope`, `qwen-intl`, `qwen-us` | `dashscope.aliyuncs.com` (CN), `dashscope-intl.aliyuncs.com` (intl) | `qwen-max`, `qwen-plus`, `qwen-turbo` |
| **Z.AI** | `zai`, `z.ai`, `zai-cn` | `api.z.ai/api/coding/paas/v4` (global), `open.bigmodel.cn/api/coding/paas/v4` (CN) | Z.AI coding models |

### مرجع الإعدادات

#### GLM (المزوّد الأصلي)

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `api_key` | string | مطلوب | مفتاح GLM API بصيغة `id.secret` |
| `model` | string | مطلوب | اسم نموذج GLM |

#### المزوّدات ذات الأسماء المستعارة (متوافقة مع OpenAI)

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `api_key` | string | مطلوب | مفتاح API خاص بالمزوّد |
| `api_url` | string | auto-detected | تجاوز عنوان الأساس الافتراضي |
| `model` | string | مطلوب | اسم النموذج |

### الميزات

#### مصادقة JWT

يستخدم GLM مصادقة JWT بدل مفاتيح API النصية. يقوم PRX تلقائيًا بما يلي:

1. يقسم مفتاح API إلى جزأي `id` و`secret`
2. ينشئ رمز JWT يحتوي على:
   - Header: `{"alg":"HS256","typ":"JWT","sign_type":"SIGN"}`
   - Payload: `{"api_key":"<id>","exp":<expiry_ms>,"timestamp":<now_ms>}`
   - Signature: HMAC-SHA256 باستخدام المفتاح السري
3. يخزن JWT مؤقتًا لمدة 3 دقائق (تنتهي صلاحيته بعد 3.5 دقائق)
4. يرسله كـ `Authorization: Bearer <jwt>`

#### نقاط نهاية حسب المنطقة

توفّر معظم المزوّدات ذات الأسماء المستعارة نقاط نهاية دولية وأخرى للصين القارية:

```toml
# International (default for most)
provider = "moonshot-intl"

# China mainland
provider = "moonshot-cn"

# Explicit regional variants
provider = "qwen-us"      # US region
provider = "qwen-intl"    # International
provider = "qwen-cn"      # China mainland
```

#### دعم Minimax OAuth

يدعم Minimax مصادقة رمز OAuth:

```bash
export MINIMAX_OAUTH_TOKEN="..."
export MINIMAX_OAUTH_REFRESH_TOKEN="..."
```

اضبط `provider = "minimax-oauth"` أو `provider = "minimax-oauth-cn"` لاستخدام OAuth بدل مصادقة مفتاح API.

#### أوضاع Qwen OAuth والبرمجة

يوفّر Qwen أوضاع وصول إضافية:

- **Qwen OAuth**: `provider = "qwen-oauth"` أو `provider = "qwen-code"` للوصول عبر OAuth
- **Qwen Coding**: `provider = "qwen-coding"` أو `provider = "dashscope-coding"` لنقطة نهاية API المتخصصة بالبرمجة

### مرجع الأسماء المستعارة للمزوّد

| Alias | Resolves To | Endpoint |
|-------|-------------|----------|
| `glm`, `zhipu`, `glm-global`, `zhipu-global` | GLM (global) | `api.z.ai/api/paas/v4` |
| `glm-cn`, `zhipu-cn`, `bigmodel` | GLM (CN) | `open.bigmodel.cn/api/paas/v4` |
| `minimax`, `minimax-intl`, `minimax-global` | MiniMax (intl) | `api.minimax.io/v1` |
| `minimax-cn`, `minimaxi` | MiniMax (CN) | `api.minimaxi.com/v1` |
| `moonshot`, `kimi`, `moonshot-cn`, `kimi-cn` | Moonshot (CN) | `api.moonshot.cn/v1` |
| `moonshot-intl`, `kimi-intl`, `kimi-global` | Moonshot (intl) | `api.moonshot.ai/v1` |
| `qwen`, `dashscope`, `qwen-cn` | Qwen (CN) | `dashscope.aliyuncs.com` |
| `qwen-intl`, `dashscope-intl` | Qwen (intl) | `dashscope-intl.aliyuncs.com` |
| `qwen-us`, `dashscope-us` | Qwen (US) | `dashscope-us.aliyuncs.com` |
| `zai`, `z.ai` | Z.AI (global) | `api.z.ai/api/coding/paas/v4` |
| `zai-cn`, `z.ai-cn` | Z.AI (CN) | `open.bigmodel.cn/api/coding/paas/v4` |

### استكشاف الأخطاء وإصلاحها

#### "GLM API key not set or invalid format"

يجب أن يكون مفتاح GLM API بصيغة `id.secret` (يحتوي على نقطة واحدة تمامًا). تحقّق من صيغة المفتاح:
```
abc123.secretXYZ  # correct
abc123secretXYZ   # wrong - missing dot
```

#### فشل إنشاء JWT

تأكد أن ساعة النظام دقيقة. رموز JWT تتضمن طابعًا زمنيًا وتنتهي صلاحيتها بعد 3.5 دقائق.

#### MiniMax "role: system" rejected

لا يقبل MiniMax رسائل `role: system`. يقوم PRX تلقائيًا بدمج محتوى رسالة النظام في أول رسالة مستخدم عند استخدام مزودات MiniMax.

#### مهلة Qwen/DashScope

تتطلب DashScope API في Qwen استخدام HTTP/1.1 (وليس HTTP/2). يفرض PRX تلقائيًا HTTP/1.1 لنقاط نهاية DashScope. إذا واجهت مهلات، تأكد أن الشبكة تسمح باتصالات HTTP/1.1.

#### أخطاء نقاط النهاية الإقليمية

إذا ظهرت أخطاء اتصال، جرّب التبديل بين نقاط النهاية الإقليمية:
- مستخدمو الصين: استخدم متغيرات `*-cn`
- المستخدمون الدوليون: استخدم متغيرات `*-intl` أو المتغيرات الأساسية
- المستخدمون في الولايات المتحدة: جرّب `qwen-us` مع Qwen

---

## OpenRouter {#openrouter}

> الوصول إلى أكثر من 200 نموذج من عدة مزوّدين (OpenAI وAnthropic وGoogle وMeta وMistral وغيرهم) عبر مفتاح API واحد وواجهة موحّدة.

### المتطلبات المسبقة

- مفتاح OpenRouter API من [openrouter.ai](https://openrouter.ai/)

### إعداد سريع

#### 1. الحصول على مفتاح API

1. سجّل في [openrouter.ai](https://openrouter.ai/)
2. اذهب إلى **Keys** في لوحة التحكم
3. انقر **Create Key** ثم انسخه (يبدأ بـ `sk-or-`)

#### 2. الإعداد

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[providers.openrouter]
api_key = "${OPENROUTER_API_KEY}"
```

أو اضبط متغير البيئة:

```bash
export OPENROUTER_API_KEY="sk-or-..."
```

#### 3. التحقق

```bash
prx doctor models
```

### النماذج المتاحة

يوفر OpenRouter الوصول إلى مئات النماذج. بعض الخيارات الشائعة:

| Model | Provider | Context | Vision | Tool Use | Notes |
|-------|----------|---------|--------|----------|-------|
| `anthropic/claude-sonnet-4` | Anthropic | 200K | Yes | Yes | Claude Sonnet 4 |
| `anthropic/claude-opus-4` | Anthropic | 200K | Yes | Yes | Claude Opus 4 |
| `openai/gpt-4o` | OpenAI | 128K | Yes | Yes | GPT-4o |
| `openai/o3` | OpenAI | 128K | Yes | Yes | Reasoning model |
| `google/gemini-2.5-pro` | Google | 1M | Yes | Yes | Gemini Pro |
| `google/gemini-2.5-flash` | Google | 1M | Yes | Yes | Gemini Flash |
| `meta-llama/llama-3.1-405b-instruct` | Meta | 128K | No | Yes | Largest open model |
| `deepseek/deepseek-chat` | DeepSeek | 128K | No | Yes | DeepSeek V3 |
| `mistralai/mistral-large` | Mistral | 128K | No | Yes | Mistral Large |
| `x-ai/grok-2` | xAI | 128K | No | Yes | Grok 2 |

تصفّح قائمة النماذج الكاملة على [openrouter.ai/models](https://openrouter.ai/models).

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `api_key` | string | مطلوب | مفتاح OpenRouter API ‏(`sk-or-...`) |
| `model` | string | مطلوب | معرّف النموذج بصيغة `provider/model` |

### الميزات

#### وصول موحّد لمزوّدين متعددين

باستخدام مفتاح OpenRouter API واحد، يمكنك الوصول إلى نماذج من OpenAI وAnthropic وGoogle وMeta وMistral وCohere وغيرهم. هذا يلغي الحاجة إلى إدارة مفاتيح API متعددة.

#### API متوافق مع OpenAI

يوفّر OpenRouter واجهة Chat Completions API متوافقة مع OpenAI على `https://openrouter.ai/api/v1/chat/completions`. يرسل PRX الطلبات مع:

- `Authorization: Bearer <key>` للمصادقة
- `HTTP-Referer: https://github.com/theonlyhennygod/prx` لتعريف التطبيق
- `X-Title: PRX` لإسناد اسم التطبيق

#### الاستدعاء الأصلي للأدوات

تُرسل الأدوات بصيغة استدعاء الدوال الأصلية في OpenAI. يدعم المزوّد `tool_choice: "auto"` ويتعامل بشكل صحيح مع استجابات استدعاء الأدوات المهيكلة بما فيها ربط `tool_call_id` في تفاعلات الأدوات متعددة الأدوار.

#### سجل محادثة متعدد الأدوار

يُحفَظ سجل المحادثة كاملًا بصيغة مهيكلة صحيحة:
- رسائل المساعد مع استدعاءات الأدوات تُسلسل بمصفوفات `tool_calls`
- رسائل نتائج الأدوات تتضمن مراجع `tool_call_id`
- رسائل النظام والمستخدم والمساعد تُمرَّر مباشرة

#### تدفئة الاتصال

عند البدء، يرسل PRX طلبًا خفيفًا إلى `https://openrouter.ai/api/v1/auth/key` للتحقق من مفتاح API وإنشاء تجمعات اتصال TLS/HTTP2.

#### توجيه النماذج

يدعم OpenRouter توجيه النماذج والرجوع على مستوى API. يمكنك أيضًا استخدام `fallback_providers` المدمجة في PRX للرجوع من جهة العميل:

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[reliability]
fallback_providers = ["openai"]
```

### المزوّد الافتراضي

OpenRouter هو المزوّد الافتراضي في PRX. إذا لم يتم تحديد `provider` في إعدادك، يستخدم PRX OpenRouter تلقائيًا.

### استكشاف الأخطاء وإصلاحها

#### "OpenRouter API key not set"

اضبط متغير البيئة `OPENROUTER_API_KEY` أو أضف `api_key` تحت `[providers.openrouter]` في `config.toml`. يمكنك أيضًا تشغيل `prx onboard` للإعداد التفاعلي.

#### 402 Payment Required

لا يحتوي حساب OpenRouter على رصيد كافٍ. أضف رصيدًا من [openrouter.ai/credits](https://openrouter.ai/credits).

#### أخطاء خاصة بالنموذج

للنماذج المختلفة على OpenRouter قدرات وحدود معدل مختلفة. إذا أرجع نموذج معيّن أخطاء:
- تحقق من أن النموذج يدعم استدعاء الأدوات (ليس جميعها يدعم)
- تأكد أن النموذج غير موقوف على OpenRouter
- جرّب متغيرًا آخر للنموذج

#### استجابات بطيئة

يقوم OpenRouter بالتوجيه إلى المزوّد الأساسي. يعتمد وقت الاستجابة على:
- الحمل الحالي لدى مزوّد النموذج
- بُعد موقعك الجغرافي عن المزوّد
- حجم النموذج وطول السياق

فكّر في استخدام `fallback_providers` للتحويل إلى اتصال مباشر مع مزوّد آخر إذا كان OpenRouter بطيئًا.

#### تحديد المعدل

لدى OpenRouter حدود معدل خاصة به إضافةً إلى حدود المزوّد الأساسي. عند مواجهة تحديد معدل:
- راقب الاستخدام على [openrouter.ai/usage](https://openrouter.ai/usage)
- رقِّ خطتك لحدود أعلى
- استخدم غلاف المزوّد الموثوق في PRX لإعادة المحاولة تلقائيًا مع التراجع
