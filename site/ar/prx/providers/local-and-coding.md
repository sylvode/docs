---
title: المزودون المحليون ومزودو البرمجة
---

# المزودون المحليون ومزودو البرمجة

---

## Ollama {#ollama}

> شغّل نماذج LLM محليًا أو على بنية تحتية مستضافة ذاتيًا باستخدام Ollama. يدعم الرؤية، واستدعاء الأدوات الأصلي، ونماذج الاستدلال، والتوجيه السحابي الاختياري عبر Ollama Cloud.

### المتطلبات المسبقة

- [Ollama](https://ollama.com/) مثبت ويعمل محليًا، **أو**
- نسخة Ollama بعيدة مع إمكانية الوصول عبر الشبكة

### إعداد سريع

#### 1. تثبيت Ollama

```bash
# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh

# Start the server
ollama serve
```

#### 2. سحب نموذج

```bash
ollama pull qwen3
```

#### 3. الإعداد

```toml
[default]
provider = "ollama"
model = "qwen3"
```

لا يلزم مفتاح API للاستخدام المحلي.

#### 4. التحقق

```bash
prx doctor models
```

### النماذج المتاحة

يمكن استخدام أي نموذج متاح عبر Ollama. من الخيارات الشائعة:

| النموذج | المعلمات | الرؤية | استخدام الأدوات | ملاحظات |
|-------|-----------|--------|----------|-------|
| `qwen3` | 8B | لا | نعم | نموذج ترميز متعدد اللغات ممتاز |
| `qwen2.5-coder` | 7B | لا | نعم | متخصص للبرمجة |
| `llama3.1` | 8B/70B/405B | لا | نعم | عائلة نماذج Meta المفتوحة |
| `mistral-nemo` | 12B | لا | نعم | استدلال فعّال |
| `deepseek-r1` | 7B/14B/32B | لا | نعم | نموذج استدلال |
| `llava` | 7B/13B | نعم | لا | رؤية + لغة |
| `gemma2` | 9B/27B | لا | نعم | نموذج Google المفتوح |
| `codellama` | 7B/13B/34B | لا | لا | Llama متخصص للبرمجة |

شغّل `ollama list` لرؤية النماذج المثبتة لديك.

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `api_key` | string | اختياري | مفتاح API لنسخ Ollama البعيدة/السحابية |
| `api_url` | string | `http://localhost:11434` | عنوان أساس خادم Ollama |
| `model` | string | مطلوب | اسم النموذج (مثل `qwen3` أو `llama3.1:70b`) |
| `reasoning` | bool | اختياري | تفعيل وضع `think` لنماذج الاستدلال |

### الميزات

#### إعداد صفري للاستخدام المحلي

عند تشغيل Ollama محليًا، لا يلزم مفتاح API أو إعداد خاص. يتصل PRX تلقائيًا بـ `http://localhost:11434`.

#### الاستدعاء الأصلي للأدوات

يستخدم PRX دعم استدعاء الأدوات الأصلي في Ollama عبر `/api/chat`. تُرسل تعريفات الأدوات داخل جسم الطلب، وتُرجع النماذج المتوافقة (qwen2.5 وllama3.1 وmistral-nemo وغيرها) `tool_calls` مهيكلة.

يتعامل PRX أيضًا مع سلوكيات نماذج غير اعتيادية:
- **استدعاءات أدوات متداخلة**: `{"name": "tool_call", "arguments": {"name": "shell", ...}}` يتم فكّها تلقائيًا
- **أسماء مسبوقة**: `tool.shell` تُطبّع إلى `shell`
- **ربط نتائج الأدوات**: يتم تتبّع معرفات استدعاء الأدوات وربطها بحقوق `tool_name` في رسائل النتائج اللاحقة

#### دعم الرؤية

النماذج القادرة على الرؤية (مثل LLaVA) تستقبل الصور عبر الحقل الأصلي `images` في Ollama. يستخرج PRX تلقائيًا بيانات الصور base64 من علامات `[IMAGE:...]` ويرسلها كمدخلات صور منفصلة.

#### وضع الاستدلال

لنماذج الاستدلال (QwQ وDeepSeek-R1 وغيرها)، فعّل المعامل `think`:

```toml
[providers.ollama]
reasoning = true
```

يرسل هذا `"think": true` في الطلب، ما يفعّل عملية الاستدلال الداخلية للنموذج. إذا أعاد النموذج حقل `thinking` فقط مع محتوى فارغ، يوفر PRX رسالة رجوع ملائمة.

#### النسخ البعيدة والسحابية

للاتصال بخادم Ollama بعيد:

```toml
[providers.ollama]
api_url = "https://my-ollama-server.example.com:11434"
api_key = "${OLLAMA_API_KEY}"
```

تُرسل المصادقة فقط لنقاط النهاية غير المحلية (عندما لا يكون المضيف `localhost` أو `127.0.0.1` أو `::1`).

#### التوجيه السحابي

أضف `:cloud` إلى اسم النموذج لفرض التوجيه عبر نسخة Ollama بعيدة:

```bash
prx chat --model "qwen3:cloud"
```

يتطلب التوجيه السحابي:
- `api_url` غير محلي
- إعداد `api_key`

#### مهلة ممتدة

تستخدم طلبات Ollama مهلة 300 ثانية (مقارنة بـ 120 ثانية لمزوّدي السحابة)، مراعاةً لاحتمال بطء الاستدلال على العتاد المحلي.

### استكشاف الأخطاء وإصلاحها

#### "Is Ollama running?"

الخطأ الأكثر شيوعًا. الحلول:
- شغّل الخادم: `ollama serve`
- تحقق من إتاحة المنفذ: `curl http://localhost:11434`
- إذا كنت تستخدم منفذًا مخصصًا، حدّث `api_url` في الإعداد

#### لم يتم العثور على النموذج

اسحب النموذج أولًا:
```bash
ollama pull qwen3
```

#### استجابات فارغة

قد تُرجع بعض نماذج الاستدلال محتوى `thinking` فقط دون استجابة نهائية. هذا يعني غالبًا أن النموذج توقف مبكرًا. جرّب:
- إرسال الطلب مرة أخرى
- استخدام نموذج مختلف
- تعطيل وضع الاستدلال إذا كان النموذج لا يدعمه جيدًا

#### استدعاءات الأدوات لا تعمل

ليست كل نماذج Ollama تدعم استدعاء الأدوات. النماذج المعروفة بجودة الدعم:
- `qwen2.5` / `qwen3`
- `llama3.1`
- `mistral-nemo`
- `command-r`

#### أخطاء التوجيه السحابي

- "requested cloud routing, but Ollama endpoint is local": اضبط `api_url` إلى خادم بعيد
- "requested cloud routing, but no API key is configured": اضبط `api_key` أو `OLLAMA_API_KEY`

---

## OpenAI Codex {#openai-codex}

> الوصول إلى نماذج Codex من OpenAI عبر ChatGPT Responses API باستخدام تدفق مصادقة OAuth2 الخاص بـ GitHub Copilot. يوفّر الوصول إلى نماذج GPT-5.x Codex مع قدرات الاستدلال واستدعاء الأدوات الأصلي.

### المتطلبات المسبقة

- اشتراك ChatGPT Plus أو Team أو Enterprise
- رمز OAuth2 موجود من Codex CLI أو GitHub Copilot، **أو** الاستعداد لتشغيل تدفق `prx auth login`

### إعداد سريع

#### 1. المصادقة

```bash
prx auth login --provider openai-codex
```

يبدأ هذا تدفق جهاز GitHub OAuth ويخزن الرموز في `~/.openprx/`.

#### 2. الإعداد

```toml
[default]
provider = "openai-codex"
model = "gpt-5.3-codex"
```

#### 3. التحقق

```bash
prx doctor models
```

### النماذج المتاحة

| النموذج | السياق | الرؤية | استخدام الأدوات | ملاحظات |
|-------|---------|--------|----------|-------|
| `gpt-5.3-codex` | 128K | نعم | نعم | أحدث نموذج Codex، أعلى قدرة |
| `gpt-5.2-codex` | 128K | نعم | نعم | جيل Codex السابق |
| `gpt-5.1-codex` | 128K | نعم | نعم | إصدار Codex مستقر |
| `gpt-5.1-codex-mini` | 128K | نعم | نعم | نسخة Codex أصغر وأسرع |
| `gpt-5-codex` | 128K | نعم | نعم | أول جيل Codex 5 |
| `o3` | 128K | نعم | نعم | نموذج OpenAI للاستدلال |
| `o4-mini` | 128K | نعم | نعم | نموذج استدلال أصغر |

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `model` | string | `gpt-5.3-codex` | نموذج Codex الافتراضي للاستخدام |

لا حاجة إلى مفتاح API في الإعداد. تتم المصادقة عبر تدفق OAuth المخزّن في `~/.openprx/`.

### الميزات

#### Responses API

بخلاف مزوّد OpenAI القياسي الذي يستخدم Chat Completions API، يستخدم مزوّد Codex واجهة Responses API الأحدث (`/codex/responses`) مع:

- بث SSE بأحداث نص delta آنية
- عناصر خرج `function_call` مهيكلة لاستخدام الأدوات
- التحكم في جهد الاستدلال (`minimal` / `low` / `medium` / `high` / `xhigh`)
- ملخصات الاستدلال في بيانات الاستجابة الوصفية

#### ضبط تلقائي لجهد الاستدلال

يضبط PRX جهد الاستدلال تلقائيًا حسب النموذج:

| Model | `minimal` | `xhigh` |
|-------|-----------|---------|
| `gpt-5.2-codex` / `gpt-5.3-codex` | Clamped to `low` | Allowed |
| `gpt-5.1` | Allowed | Clamped to `high` |
| `gpt-5.1-codex-mini` | Clamped to `medium` | Clamped to `high` |

يمكنك التجاوز عبر متغير البيئة `ZEROCLAW_CODEX_REASONING_EFFORT`.

#### الاستدعاء الأصلي للأدوات

تُرسل تعريفات الأدوات بصيغة Responses API مع `type: "function"` و`name` و`description` و`parameters`. أسماء الأدوات التي تحتوي على نقاط (مثل `email.execute`) تُحوَّل تلقائيًا إلى شرطات سفلية (`email_execute`) مع خريطة عكسية لاستعادة الأسماء الأصلية في النتائج.

#### إدارة رموز OAuth2

يدير PRX دورة حياة OAuth2 كاملة:

1. **تسجيل الدخول**: `prx auth login --provider openai-codex` يبدأ تدفق رمز الجهاز
2. **تخزين الرموز**: تُخزن الرموز مشفّرة في `~/.openprx/`
3. **تحديث تلقائي**: يتم تحديث رموز الوصول المنتهية تلقائيًا باستخدام رمز التحديث المخزّن
4. **استيراد Codex CLI**: إذا كان لديك تثبيت Codex CLI موجود، يستطيع PRX استيراد رموزه تلقائيًا

#### معالجة البث

يتعامل المزوّد مع بث SSE عبر:
- مهلة خمول (45 ثانية افتراضيًا، قابلة للضبط عبر `ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS`)
- حجم استجابة أقصى (4 MB)
- تعامل سلس مع علامة `[DONE]` وأحداث النهاية
- اكتشاف تلقائي لنوع المحتوى (SSE مقابل JSON)

### متغيرات البيئة

| المتغير | الوصف |
|----------|-------------|
| `ZEROCLAW_CODEX_REASONING_EFFORT` | تجاوز جهد الاستدلال (`minimal` / `low` / `medium` / `high` / `xhigh`) |
| `ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS` | مهلة خمول البث بالثواني (الافتراضي: 45، الحد الأدنى: 5) |

### استكشاف الأخطاء وإصلاحها

#### "OpenAI Codex auth profile not found"

شغّل `prx auth login --provider openai-codex` لإتمام المصادقة. يتطلب هذا اشتراك ChatGPT.

#### "OpenAI Codex account id not found"

رمز JWT لا يحتوي على معرّف حساب. أعد المصادقة عبر `prx auth login --provider openai-codex`.

#### أخطاء مهلة البث

إذا ظهر `provider_response_timeout kind=stream_idle_timeout` فهذا يعني أن النموذج يستغرق وقتًا أطول من المتوقع للرد. الخيارات:
- زد المهلة: `export ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS=120`
- استخدم نموذجًا أسرع مثل `gpt-5.1-codex-mini`

#### خطأ "payload_too_large"

تجاوزت الاستجابة 4 MB. يشير هذا عادةً إلى استجابة نموذج كبيرة بشكل غير معتاد. جرّب تقسيم الطلب إلى أجزاء أصغر.

---

## GitHub Copilot {#github-copilot}

> الوصول إلى نماذج GitHub Copilot Chat عبر Copilot API مع مصادقة OAuth بتدفق رمز الجهاز تلقائيًا وإدارة الرموز.

### المتطلبات المسبقة

- حساب GitHub مع اشتراك فعّال **Copilot Individual** أو **Copilot Business** أو **Copilot Enterprise**
- اختياريًا، رمز وصول شخصي من GitHub (وإلا سيُستخدم تسجيل الدخول التفاعلي بتدفق الجهاز)

### إعداد سريع

#### 1. المصادقة

عند أول استخدام، سيطلب PRX المصادقة عبر device code flow الخاص بـ GitHub:

```
GitHub Copilot authentication is required.
Visit: https://github.com/login/device
Code: XXXX-XXXX
Waiting for authorization...
```

بدلًا من ذلك، يمكنك تمرير رمز GitHub مباشرة:

```bash
export GITHUB_TOKEN="ghp_..."
```

#### 2. الإعداد

```toml
[default]
provider = "copilot"
model = "gpt-4o"
```

#### 3. التحقق

```bash
prx doctor models
```

### النماذج المتاحة

يوفر GitHub Copilot الوصول إلى مجموعة منتقاة من النماذج. تعتمد النماذج المتاحة على مستوى اشتراك Copilot لديك:

| النموذج | السياق | الرؤية | استخدام الأدوات | ملاحظات |
|-------|---------|--------|----------|-------|
| `gpt-4o` | 128K | نعم | نعم | نموذج Copilot الافتراضي |
| `gpt-4o-mini` | 128K | نعم | نعم | أسرع وأوفر تكلفة |
| `claude-sonnet-4` | 200K | نعم | نعم | متاح في Copilot Enterprise |
| `o3-mini` | 128K | لا | نعم | نموذج استدلال |

قد يختلف توفر النماذج بحسب خطة GitHub Copilot لديك وعروض النماذج الحالية في GitHub.

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `api_key` | string | اختياري | رمز وصول شخصي من GitHub ‏(`ghp_...` أو `gho_...`) |
| `model` | string | `gpt-4o` | النموذج الافتراضي للاستخدام |

### الميزات

#### مصادقة دون إعداد مسبق

ينفذ مزود Copilot نفس OAuth device-code flow المستخدم في إضافة Copilot داخل VS Code:

1. **طلب رمز الجهاز**: يطلب PRX رمز جهاز من GitHub
2. **تفويض المستخدم**: تزور `github.com/login/device` وتدخل الرمز
3. **تبادل الرمز**: يتم استبدال رمز GitHub OAuth بمفتاح Copilot API قصير العمر
4. **تخزين مؤقت تلقائي**: تُخزَّن الرموز في `~/.openprx/copilot/` بصلاحيات ملفات آمنة (0600)
5. **تحديث تلقائي**: مفاتيح Copilot API المنتهية يتم إعادة تبادلها تلقائيًا دون إعادة المصادقة

#### تخزين آمن للرموز

تُخزّن الرموز بمعايير أمان صارمة:
- المجلد: `~/.openprx/copilot/` بصلاحيات 0700
- الملفات: `access-token` و`api-key.json` بصلاحيات 0600
- على الأنظمة غير Unix، يُستخدم إنشاء الملفات القياسي

#### نقطة نهاية API ديناميكية

استجابة مفتاح Copilot API تتضمن الحقل `endpoints.api` الذي يحدد نقطة نهاية API الفعلية. يحترم PRX ذلك، مع الرجوع إلى `https://api.githubcopilot.com` عندما لا تكون نقطة النهاية محددة.

#### الاستدعاء الأصلي للأدوات

تُرسل الأدوات بصيغة متوافقة مع OpenAI عبر Copilot Chat Completions API ‏(`/chat/completions`). يدعم المزوّد `tool_choice: "auto"` للاختيار التلقائي للأدوات.

#### ترويسات المحرر

تتضمن الطلبات ترويسات تعريف محرر Copilot القياسية:
- `Editor-Version: vscode/1.85.1`
- `Editor-Plugin-Version: copilot/1.155.0`
- `User-Agent: GithubCopilot/1.155.0`

### استكشاف الأخطاء وإصلاحها

#### "Failed to get Copilot API key (401/403)"

قد يكون رمز GitHub OAuth منتهيًا أو اشتراك Copilot غير نشط:
- تأكد أن حساب GitHub لديك يملك اشتراك Copilot فعّال
- يقوم PRX تلقائيًا بمسح رمز الوصول المخزّن عند 401/403 وسيطلب تسجيل الدخول بتدفق الجهاز مجددًا

#### "Timed out waiting for GitHub authorization"

تدفق رمز الجهاز له مهلة 15 دقيقة. إذا انتهت:
- شغّل أمر PRX مرة أخرى للحصول على رمز جديد
- تأكد من زيارة الرابط الصحيح وإدخال الرمز المعروض كما هو

#### "GitHub device authorization expired"

انتهت صلاحية رمز الجهاز. أعد تنفيذ الأمر لبدء تدفق تفويض جديد.

#### النماذج غير متاحة

تعتمد النماذج المتاحة على مستوى اشتراك Copilot لديك:
- **Copilot Individual**: GPT-4o، GPT-4o-mini
- **Copilot Business/Enterprise**: قد تتضمن نماذج إضافية مثل Claude

تحقق من اشتراكك على [github.com/settings/copilot](https://github.com/settings/copilot).

#### تحديد المعدل

لدى GitHub Copilot حدود معدل خاصة به منفصلة عن OpenAI. إذا واجهت تحديد معدل، استخدم `fallback_providers` في إعداد PRX للرجوع إلى مزوّد آخر.

---

## توافق مخصص {#custom-compatible}

> صِل PRX بأي واجهة LLM API تتبع صيغة OpenAI Chat Completions. يعمل مع LiteLLM وvLLM وGroq وMistral وxAI وVenice وVercel AI وCloudflare AI وHuggingFace Inference وأي خدمة أخرى متوافقة مع OpenAI.

### المتطلبات المسبقة

- واجهة LLM API قيد التشغيل وتنفذ صيغة OpenAI Chat Completions ‏(`/v1/chat/completions` أو `/chat/completions`)
- مفتاح API (إذا كانت الخدمة تتطلبه)

### إعداد سريع

#### 1. تحديد نقطة النهاية

حدّد عنوان URL الأساسي وطريقة المصادقة لواجهة API لديك. على سبيل المثال:

- Groq: `https://api.groq.com/openai/v1`
- Mistral: `https://api.mistral.ai/v1`
- xAI: `https://api.x.ai/v1`
- Local vLLM: `http://localhost:8000/v1`
- LiteLLM proxy: `http://localhost:4000`

#### 2. الإعداد

```toml
[default]
provider = "compatible"
model = "your-model-name"

[providers.compatible]
api_key = "${YOUR_API_KEY}"
api_url = "https://api.your-provider.com/v1"
```

#### 3. التحقق

```bash
prx doctor models
```

### مزوّدات التوافق المدمجة

يتضمن PRX أسماء مستعارة مُعدّة مسبقًا لخدمات شائعة متوافقة مع OpenAI:

| Provider Name | Aliases | Base URL | Auth Style |
|--------------|---------|----------|------------|
| Venice | `venice` | `https://api.venice.ai` | Bearer |
| Vercel AI | `vercel`, `vercel-ai` | `https://api.vercel.ai` | Bearer |
| Cloudflare AI | `cloudflare`, `cloudflare-ai` | `https://gateway.ai.cloudflare.com/v1` | Bearer |
| Groq | `groq` | `https://api.groq.com/openai/v1` | Bearer |
| Mistral | `mistral` | `https://api.mistral.ai/v1` | Bearer |
| xAI | `xai`, `grok` | `https://api.x.ai/v1` | Bearer |
| Qianfan | `qianfan`, `baidu` | `https://aip.baidubce.com` | Bearer |
| Synthetic | `synthetic` | `https://api.synthetic.com` | Bearer |
| OpenCode Zen | `opencode`, `opencode-zen` | `https://opencode.ai/zen/v1` | Bearer |
| LiteLLM | `litellm`, `lite-llm` | configurable | Bearer |
| vLLM | `vllm`, `v-llm` | configurable | Bearer |
| HuggingFace | `huggingface`, `hf` | configurable | Bearer |

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `api_key` | string | اختياري | مفتاح مصادقة API |
| `api_url` | string | مطلوب | عنوان URL الأساسي لنقطة نهاية API |
| `model` | string | مطلوب | اسم/معرّف النموذج للاستخدام |
| `auth_style` | string | `"bearer"` | نمط ترويسة المصادقة (انظر أدناه) |

#### أنماط المصادقة

| النمط | صيغة الترويسة | الاستخدام |
|-------|---------------|-------|
| `bearer` | `Authorization: Bearer <key>` | أغلب المزوّدين (الافتراضي) |
| `x-api-key` | `x-api-key: <key>` | بعض المزوّدين الصينيين |
| `custom` | اسم ترويسة مخصص | حالات خاصة |

### الميزات

#### اكتشاف تلقائي لنقطة النهاية

يقوم PRX تلقائيًا بإضافة `/chat/completions` إلى عنوان URL الأساسي. لا تحتاج إلى تضمين مسار نقطة النهاية:

```toml
# Correct - PRX appends /chat/completions
api_url = "https://api.groq.com/openai/v1"

# Also correct - explicit path works too
api_url = "https://api.groq.com/openai/v1/chat/completions"
```

#### الرجوع إلى Responses API

بالنسبة للمزوّدين الذين يدعمون Responses API الأحدث من OpenAI، يمكن لـ PRX الرجوع إلى `/v1/responses` عندما يُرجع `/v1/chat/completions` خطأ 404. هذا مفعّل افتراضيًا، ويمكن تعطيله للمزوّدين الذين لا يدعمونه (مثل GLM/Zhipu).

#### الاستدعاء الأصلي للأدوات

تُرسل الأدوات بصيغة استدعاء الدوال القياسية في OpenAI:

```json
{
  "type": "function",
  "function": {
    "name": "tool_name",
    "description": "Tool description",
    "parameters": { "type": "object", "properties": {...} }
  }
}
```

يدعم المزوّد `tool_choice: "auto"` ويقوم بإلغاء تسلسل استجابات `tool_calls` المهيكلة بشكل صحيح.

#### دعم الرؤية

للنماذج القادرة على الرؤية، تُحوَّل الصور المضمّنة في الرسائل بعلامات `[IMAGE:data:image/png;base64,...]` تلقائيًا إلى صيغة الرؤية الخاصة بـ OpenAI مع كتل محتوى `image_url`.

#### دعم البث

يدعم مزود التوافق بث SSE لإرسال الرموز في الزمن الحقيقي. يتم تحليل أحداث البث تدريجيًا مع دعم:
- مقاطع النص `delta.content`
- `delta.tool_calls` للبناء التدريجي لاستدعاءات الأدوات
- اكتشاف علامة `[DONE]`
- التعامل السلس مع انتهاء المهلة

#### دمج رسالة النظام

بعض المزوّدين (مثل MiniMax) يرفضون رسائل `role: system`. يمكن لـ PRX دمج محتوى رسالة النظام تلقائيًا داخل أول رسالة مستخدم. هذا مفعّل افتراضيًا للمزوّدين المعروفين بعدم التوافق.

#### فرض وضع HTTP/1.1

بعض المزوّدين (خصوصًا DashScope/Qwen) يتطلبون HTTP/1.1 بدلًا من HTTP/2. يكتشف PRX هذه النقاط تلقائيًا ويجبر استخدام HTTP/1.1 لتحسين موثوقية الاتصال.

#### الرجوع إلى محتوى الاستدلال

للنماذج الاستدلالية التي تُرجع المخرجات في `reasoning_content` بدلًا من `content`، يرجع PRX تلقائيًا لاستخراج نص الاستدلال.

### إعدادات متقدمة

#### خادم LLM محلي (vLLM، llama.cpp، إلخ)

```toml
[default]
provider = "compatible"
model = "meta-llama/Llama-3.1-8B-Instruct"

[providers.compatible]
api_url = "http://localhost:8000/v1"
# No api_key needed for local servers
```

#### LiteLLM Proxy

```toml
[default]
provider = "litellm"
model = "gpt-4o"

[providers.litellm]
api_key = "${LITELLM_API_KEY}"
api_url = "http://localhost:4000"
```

#### عدة مزوّدين مخصصين

استخدم موجّه النماذج لإعداد عدة مزوّدين متوافقين:

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[[model_routes]]
pattern = "groq/*"
provider = "compatible"
api_url = "https://api.groq.com/openai/v1"
api_key = "${GROQ_API_KEY}"

[[model_routes]]
pattern = "mistral/*"
provider = "compatible"
api_url = "https://api.mistral.ai/v1"
api_key = "${MISTRAL_API_KEY}"
```

### استكشاف الأخطاء وإصلاحها

#### Connection refused

تأكد أن نقطة نهاية API قابلة للوصول:
```bash
curl -v https://api.your-provider.com/v1/models
```

#### 401 Unauthorized

- تحقق من صحة مفتاح API
- تأكد أن نمط المصادقة يطابق مزوّدك (Bearer مقابل x-api-key)
- بعض المزوّدين يتطلبون ترويسات إضافية؛ استخدم اسمًا مستعارًا معروفًا للمزوّد إذا كان متاحًا

#### تم رفض "role: system"

إذا كان مزوّدك لا يدعم رسائل النظام، يفترض أن PRX يعالج ذلك تلقائيًا للمزوّدين المعروفين. بالنسبة لنقاط النهاية المخصصة، فهذا قيد في المزوّد. الحل المؤقت: ضمّن تعليمات النظام في أول رسالة مستخدم.

#### البث لا يعمل

ليست كل واجهات OpenAI المتوافقة تدعم البث. إذا فشل البث، يرجع PRX تلقائيًا إلى وضع غير البث.

#### لم يتم العثور على النموذج

تحقق من اسم/معرّف النموذج الدقيق الذي يتوقعه مزودك. تختلف اصطلاحات التسمية بين المزوّدين:
- Groq: `llama-3.3-70b-versatile`
- Mistral: `mistral-large-latest`
- xAI: `grok-2`

راجع توثيق مزوّدك لمعرفة معرّفات النماذج الصحيحة.
