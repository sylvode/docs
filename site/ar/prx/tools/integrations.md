---
title: الويب والوسائط والتكاملات
---

# الويب والوسائط والتكاملات

---

## أداة المتصفح {#browser}

توفّر أداة المتصفح لوكلاء PRX قدرات أتمتة ويب كاملة: التنقّل بين الصفحات، وملء النماذج، والنقر على العناصر، واستخراج المحتوى، والتقاط لقطات الشاشة. وتعتمد على بنية واجهات خلفية قابلة للتبديل تدعم ثلاثة محركات أتمتة، مع فرض قيود النطاقات لمنع الوصول غير المقيّد إلى الويب.

أدوات المتصفح مقيّدة بميزة (feature-gated) وتتطلب تعيين `browser.enabled = true` في الإعدادات. عند التفعيل، يسجّل PRX الأداتين `browser` و`browser_open` في سجل الأدوات. تدعم أداة المتصفح تدفقات ويب متعددة الخطوات ومعقدة، بينما توفّر `browser_open` واجهة أبسط لفتح عنوان URL واستخراج محتواه.

يتضمن PRX أيضًا أدوات مرتبطة بالرؤية (`screenshot`, `image`, `image_info`) تُكمل أداة المتصفح في المهام البصرية. ويمكن تمرير لقطات الشاشة الملتقطة عبر أداة المتصفح إلى نماذج LLM الداعمة للرؤية للاستدلال البصري.

### الإعداد

```toml
[browser]
enabled = true
backend = "agent_browser"       # "agent_browser" | "rust_native" | "computer_use"
allowed_domains = ["github.com", "docs.rs", "*.sylvode.org", "stackoverflow.com"]
session_name = "default"        # Named browser session for persistent state
```

#### خيارات الواجهة الخلفية

| Backend | Description | Dependencies | Best For |
|---------|------------|-------------|----------|
| `agent_browser` | يستدعي أداة CLI خارجية باسم `agent-browser` لمتصفح دون واجهة | وجود ملف `agent-browser` التنفيذي في PATH | أتمتة ويب عامة، ومواقع كثيفة JavaScript |
| `rust_native` | تنفيذ متصفح مدمج في Rust باستخدام Chrome/Chromium دون واجهة | تثبيت Chromium | أتمتة خفيفة، دون اعتماديات خارجية |
| `computer_use` | Sidecar لاستخدام الحاسوب للتفاعل الكامل مع سطح المكتب | Anthropic computer-use sidecar | تفاعلات على مستوى نظام التشغيل، وتدفقات GUI معقدة |

#### قيود النطاقات

تتحكم قائمة `allowed_domains` في النطاقات التي يمكن للمتصفح الوصول إليها. ويدعم تطابق النطاق:

- **تطابق تام**: القيمة `"github.com"` تطابق `github.com` فقط
- **wildcard للنطاقات الفرعية**: القيمة `"*.sylvode.org"` تطابق `docs.sylvode.org` و`api.sylvode.org` وغيرها
- **بدون wildcard**: القائمة الفارغة تمنع كل تنقّل عبر المتصفح

```toml
[browser]
allowed_domains = [
  "github.com",
  "*.github.com",
  "docs.rs",
  "crates.io",
  "stackoverflow.com",
  "*.sylvode.org"
]
```

### الاستخدام

#### أداة browser

تدعم أداة `browser` الرئيسية عدة إجراءات لتدفقات الويب المعقدة:

**التنقل إلى URL:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "navigate",
    "url": "https://github.com/sylvode/prx"
  }
}
```

**ملء حقل في نموذج:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "fill",
    "selector": "#search-input",
    "value": "PRX documentation"
  }
}
```

**النقر على عنصر:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "click",
    "selector": "button[type='submit']"
  }
}
```

**التقاط لقطة شاشة:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "screenshot"
  }
}
```

**استخراج محتوى الصفحة:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "content"
  }
}
```

#### أداة browser_open

أداة مبسطة لفتح URL وإرجاع محتواه:

```json
{
  "name": "browser_open",
  "arguments": {
    "url": "https://docs.rs/tokio/latest/tokio/"
  }
}
```

#### مثال على تدفق متعدد الخطوات

قد يربط تدفق بحث نموذجي عدة إجراءات متصفح:

1. التنقل إلى محرك بحث
2. ملء مربع البحث باستعلام
3. النقر على زر البحث
4. استخراج النتائج من الصفحة
5. التنقل إلى نتيجة ذات صلة
6. استخراج المحتوى التفصيلي
7. التقاط لقطة شاشة كمرجع بصري

### المعاملات

#### معاملات browser

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Yes | -- | الإجراء المطلوب: `"navigate"`, `"fill"`, `"click"`, `"screenshot"`, `"content"`, `"scroll"`, `"wait"`, `"back"`, `"forward"` |
| `url` | `string` | Conditional | -- | عنوان URL للتنقل (مطلوب لإجراء `"navigate"`) |
| `selector` | `string` | Conditional | -- | محدد CSS للعنصر الهدف (مطلوب لإجرائي `"fill"`, `"click"`) |
| `value` | `string` | Conditional | -- | القيمة المراد تعبئتها (مطلوبة لإجراء `"fill"`) |
| `timeout_ms` | `integer` | No | `30000` | أقصى مدة انتظار لإكمال الإجراء |

#### معاملات browser_open

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `url` | `string` | Yes | -- | عنوان URL المراد فتحه واستخراج المحتوى منه |

#### معاملات أدوات الرؤية

**screenshot:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `target` | `string` | No | `"screen"` | ما يجب التقاطه: `"screen"` أو معرّف نافذة |

**image:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Yes | -- | عملية الصورة: `"resize"`, `"crop"`, `"convert"` |
| `path` | `string` | Yes | -- | مسار ملف الصورة |

**image_info:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `path` | `string` | Yes | -- | مسار ملف الصورة المراد فحصه |

### تفاصيل الواجهة الخلفية

#### agent-browser

تعتمد واجهة `agent_browser` الخلفية على تفويض التنفيذ إلى أداة CLI خارجية `agent-browser`، والتي توفّر بيئة أتمتة قائمة على Chrome دون واجهة. يتم التواصل عبر stdio برسائل JSON-RPC.

المزايا:
- تنفيذ كامل لـ JavaScript
- استمرارية ملفات تعريف الارتباط (cookies) والجلسات
- دعم الامتدادات

#### rust_native

تستخدم واجهة `rust_native` الخلفية ربطيات Rust للتحكم مباشرةً في تثبيت Chromium/Chrome محليًا. ويتم التواصل عبر بروتوكول Chrome DevTools (CDP).

المزايا:
- لا حاجة لاعتماد على ملف تنفيذي خارجي (باستثناء Chromium)
- زمن استجابة أقل من تشغيل عملية فرعية
- تكامل أوثق مع مكوّنات PRX الداخلية

#### computer_use

تستخدم واجهة `computer_use` الخلفية sidecar الخاص بـ Anthropic للتفاعل على مستوى نظام التشغيل، بما يشمل حركة الفأرة، وإدخال لوحة المفاتيح، والتقاط الشاشة. وهذا يتجاوز أتمتة المتصفح إلى تحكم كامل بسطح المكتب.

المزايا:
- يمكنها التفاعل مع التطبيقات الأصلية وليس المتصفحات فقط
- تدعم تدفقات GUI معقدة
- تتعامل مع النوافذ المنبثقة، وحوارات الملفات، وتنبيهات النظام

### الأمان

#### قائمة سماح النطاقات

تفرض أداة المتصفح قائمة سماح صارمة للنطاقات. قبل التنقل إلى أي URL:

1. يُحلَّل عنوان URL ويُستخرج اسم المضيف
2. يُفحَص اسم المضيف مقابل `allowed_domains`
3. إذا لم يوجد تطابق، يُمنع التنقل وتُعاد رسالة خطأ

يمنع ذلك الوكيل من الوصول إلى مواقع عشوائية، ما قد يعرّضه لمحتوى خبيث أو يطلق إجراءات غير مقصودة ضمن جلسات مصادقة.

#### عزل الجلسات

تُعزل جلسات المتصفح بحسب الاسم. ويمكن لجلسات الوكلاء المختلفة أو الوكلاء الفرعيين استخدام سياقات متصفح منفصلة لتجنب تسرب الحالة (cookies, localStorage, session data).

#### حدود استخراج المحتوى

يخضع استخراج محتوى الصفحة لحد `web_search.fetch_max_chars` لمنع استنزاف الذاكرة بسبب الصفحات كبيرة الحجم جدًا.

#### محرك السياسات

تمر استدعاءات أداة المتصفح عبر محرك سياسات الأمان. ويمكن رفض الأداة كليًا، أو جعلها تحت الإشراف لتتطلب موافقة لكل عملية تنقل:

```toml
[security.tool_policy.tools]
browser = "supervised"
browser_open = "allow"
```

#### أمان بيانات الاعتماد

لا تقوم أداة المتصفح بحقن بيانات اعتماد أو رموز مصادقة داخل جلسات المتصفح. إذا احتاج الوكيل إلى المصادقة على موقع، فعليه استخدام أداة المتصفح لملء نماذج تسجيل الدخول صراحةً، وذلك يخضع لسياسات الإشراف.

### مرتبط

- [Web Search](#web-search) -- البحث في الويب دون أتمتة المتصفح
- [HTTP Request](#http-request) -- طلبات HTTP برمجية إلى واجهات API
- [Shell Execution](/ar/prx/tools/#shell) -- بديل للتفاعلات القائمة على CLI مع الويب (`curl`, `wget`)
- [Security Sandbox](/ar/prx/security/#sandbox) -- عزل العمليات لتنفيذ الأدوات
- [Configuration Reference](/ar/prx/config/reference) -- حقول إعداد `[browser]`
- [Tools Overview](/ar/prx/tools/) -- جميع الأدوات ونظام السجل

---

## البحث على الويب {#web-search}

تتيح أداة `web_search_tool` لوكلاء PRX البحث في الويب للحصول على معلومات حديثة. وهي تدعم مزودين للبحث: DuckDuckGo (مجاني ولا يتطلب مفتاح API) وBrave Search (يتطلب مفتاح API)، وتعيد نتائج بحث منظمة يمكن للوكيل استخدامها للإجابة عن الأسئلة المتعلقة بالأحداث الحديثة، أو البحث عن التوثيق، أو إجراء أبحاث موضوعية.

البحث على الويب مقيّد بميزة ويتطلب `web_search.enabled = true` في الإعداد. وعند التفعيل، يسجّل PRX اختياريًا أداة `web_fetch` لاستخراج محتوى الصفحة الكامل من عناوين URL الموجودة في نتائج البحث.

يوفّر الجمع بين `web_search_tool` و`web_fetch` خط بحث ويب كاملًا: البحث عن الصفحات ذات الصلة ثم جلب واستخراج المحتوى من أفضل النتائج.

### الإعداد

```toml
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo" (free) or "brave" (API key required)
max_results = 5              # Maximum results per search (1-10)
timeout_secs = 10            # Request timeout in seconds

# Brave Search (requires API key)
# provider = "brave"
# brave_api_key = "BSA-xxxxxxxxxxxx"

# Web fetch (page content extraction)
fetch_enabled = true         # Enable the web_fetch tool
fetch_max_chars = 50000      # Maximum characters returned by web_fetch
```

#### مقارنة المزودين

| Feature | DuckDuckGo | Brave Search |
|---------|-----------|-------------|
| Cost | مجاني | شريحة مجانية (2000 استعلام/شهر) مع خطط مدفوعة |
| API key | غير مطلوب | مطلوب (`brave_api_key`) |
| Result quality | جيد للاستعلامات العامة | جودة أعلى وبنية أفضل |
| Rate limits | ضمنية (قد يحدث throttling) | صريحة (حسب الخطة) |
| Privacy | يركز على الخصوصية | يركز على الخصوصية |
| Structured data | أساسي (title, URL, snippet) | غني (title, URL, snippet, extra descriptions) |

#### اختيار المزود

- **DuckDuckGo** هو الافتراضي ويعمل مباشرة دون إعداد إضافي سوى `enabled = true`. مناسب لمعظم الحالات ولا يتطلب حسابًا أو مفتاح API.
- **Brave Search** يقدّم نتائج أعلى جودة وبيانات وصفية أغنى. استخدمه عندما تكون جودة البحث حرجة أو عند الحاجة إلى `web_fetch` لاستخراج محتوى أكثر موثوقية.

### الاستخدام

#### web_search_tool

تعيد أداة البحث قائمة نتائج مع العناوين وURL والملخصات:

```json
{
  "name": "web_search_tool",
  "arguments": {
    "query": "Rust async runtime comparison tokio vs async-std 2026",
    "max_results": 5
  }
}
```

**Example response:**

```json
{
  "success": true,
  "output": "1. Comparing Tokio and async-std in 2026 - https://blog.example.com/rust-async\n   Snippet: A detailed comparison of the two main Rust async runtimes...\n\n2. Tokio documentation - https://docs.rs/tokio\n   Snippet: Tokio is an asynchronous runtime for Rust...\n\n..."
}
```

#### web_fetch

بعد العثور على عناوين URL ذات صلة عبر البحث، يمكن للوكيل جلب المحتوى واستخراجه:

```json
{
  "name": "web_fetch",
  "arguments": {
    "url": "https://blog.example.com/rust-async"
  }
}
```

أداة `web_fetch`:

1. تتحقق من نطاق URL مقابل `browser.allowed_domains`
2. تجلب محتوى الصفحة
3. تستخرج النص القابل للقراءة (مع إزالة HTML وscripts وstyles)
4. تقتطع إلى `fetch_max_chars`
5. تعيد المحتوى المستخرج

::: warning
تتطلب `web_fetch` كِلا `web_search.fetch_enabled = true` **و** ضبط `browser.allowed_domains`. ويجب أن يطابق URL المطلوب جلبه أحد النطاقات المسموح بها.
:::

### المعاملات

#### معاملات web_search_tool

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `query` | `string` | Yes | -- | نص استعلام البحث |
| `max_results` | `integer` | No | قيمة الإعداد (`5`) | الحد الأقصى لعدد النتائج المعادة (1-10) |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` إذا اكتمل البحث |
| `output` | `string` | نتائج بحث منسقة مع العنوان وURL والملخص |
| `error` | `string?` | رسالة خطأ إذا فشل البحث (مهلة، خطأ مزود، إلخ) |

#### معاملات web_fetch

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `url` | `string` | Yes | -- | عنوان URL المراد جلب المحتوى واستخراجه منه |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` إذا تم جلب الصفحة وتحليلها |
| `output` | `string` | النص المستخرج مع اقتطاع إلى `fetch_max_chars` |
| `error` | `string?` | رسالة خطأ إذا فشل الجلب (النطاق غير مسموح، مهلة، إلخ) |

### تدفق بحث نموذجي

عادةً يتبع تدفق بحث ويب كامل النمط التالي:

1. **Search**: يستخدم الوكيل `web_search_tool` للعثور على صفحات ذات صلة
2. **Evaluate**: يراجع الوكيل الملخصات لتحديد النتائج الأكثر صلة
3. **Fetch**: يستخدم الوكيل `web_fetch` لاستخراج المحتوى الكامل من الصفحات المختارة
4. **Synthesize**: يدمج الوكيل المعلومات من مصادر متعددة في إجابة واحدة

```
Agent thinking: The user asked about the latest Rust release features.
  1. [web_search_tool] query="Rust 1.82 release features changelog"
  2. [reviews results, selects top 2 URLs]
  3. [web_fetch] url="https://blog.rust-lang.org/2026/..."
  4. [web_fetch] url="https://releases.rs/docs/1.82.0/"
  5. [synthesizes response from fetched content]
```

### الأمان

#### بيانات اعتماد المزود

- **DuckDuckGo**: لا يتطلب بيانات اعتماد. تُرسل الاستعلامات إلى نقاط API الخاصة بـ DuckDuckGo.
- **Brave Search**: يُخزن `brave_api_key` في ملف الإعداد. استخدم مخزن الأسرار المشفر في PRX لحمايته:

```toml
[web_search]
brave_api_key = "enc:xxxxxxxxxxxxx"  # Encrypted with ChaCha20-Poly1305
```

#### قيود النطاق لـ web_fetch

تحترم أداة `web_fetch` قائمة `browser.allowed_domains`. وهذا يمنع الوكيل من جلب محتوى من URLs عشوائية قد:

- تعرّض الوكيل لمحتوى خبيث (prompt injection عبر صفحات الويب)
- تسبب SSRF إذا جلب الوكيل عناوين داخلية
- تسرّب معلومات عبر DNS أو طلبات HTTP إلى نطاقات يتحكم بها مهاجم

```toml
[browser]
allowed_domains = ["docs.rs", "crates.io", "github.com", "*.rust-lang.org"]
```

#### الحماية بالمهلة

لكل من البحث والجلب مهل زمنية قابلة للضبط لمنع التعليق على خوادم بطيئة أو غير مستجيبة:

- `web_search.timeout_secs` (الافتراضي: 10 ثوانٍ) -- مهلة استعلام البحث
- تنطبق مهل على مستوى الشبكة على `web_fetch` أيضًا

#### حدود حجم المحتوى

إعداد `fetch_max_chars` (الافتراضي: 50,000 حرف) يمنع استنزاف الذاكرة بسبب صفحات كبيرة جدًا. ويُقتطع المحتوى بعد هذا الحد.

#### محرك السياسات

تمر أدوات البحث على الويب عبر محرك سياسات الأمان:

```toml
[security.tool_policy.tools]
web_search_tool = "allow"
web_fetch = "supervised"     # Require approval before fetching
```

### مرتبط

- [HTTP Request](#http-request) -- طلبات HTTP برمجية إلى APIs
- [Browser Tool](#browser) -- أتمتة متصفح كاملة للمواقع كثيفة JavaScript
- [Configuration Reference](/ar/prx/config/reference) -- حقول `[web_search]` و`[browser]`
- [Secrets Management](/ar/prx/security/#secrets) -- تخزين مشفر لمفاتيح API
- [Tools Overview](/ar/prx/tools/) -- جميع الأدوات ونظام السجل

---

## HTTP Request {#http-request}

تتيح أداة `http_request` لوكلاء PRX تنفيذ طلبات HTTP مباشرة إلى واجهات API الخارجية. وقد صُممت للتكاملات المنظمة مع API، مثل جلب بيانات JSON، واستدعاء نقاط REST، وإرسال webhooks، وليست للتصفح العام للويب. وتفرض الأداة سياسة نطاقات افتراضيًا على الرفض: لا يمكن الوصول إلا إلى النطاقات المذكورة صراحة في `allowed_domains`.

أداة HTTP request مقيّدة بميزة وتتطلب `http_request.enabled = true` في الإعدادات. وعلى عكس أداة المتصفح التي تعرض صفحات ويب، تعمل أداة HTTP request على مستوى البروتوكول، ما يجعلها أسرع وأكثر ملاءمة لتكاملات API.

تدعم الأداة جميع طرق HTTP القياسية (GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS)، مع رؤوس مخصصة، وأجسام طلب، ومهل زمنية قابلة للضبط. ويتم التقاط جسم الاستجابة حتى حد أقصى قابل للضبط لمنع استنزاف الذاكرة.

### الإعداد

```toml
[http_request]
enabled = true
allowed_domains = [
  "api.github.com",
  "api.openai.com",
  "api.anthropic.com",
  "httpbin.org"
]
max_response_size = 1000000   # Maximum response body size in bytes (1 MB)
timeout_secs = 30             # Request timeout in seconds
```

#### قائمة سماح النطاقات

قائمة `allowed_domains` هي عنصر الأمان الأساسي لأداة HTTP request. لا يُسمح إلا بالطلبات إلى النطاقات الموجودة في هذه القائمة. قواعد مطابقة النطاق:

| Pattern | Example | Matches |
|---------|---------|---------|
| Exact domain | `"api.github.com"` | `api.github.com` فقط |
| Wildcard subdomain | `"*.github.com"` | `api.github.com`, `raw.github.com`, ... |
| Top-level domain | `"github.com"` | `github.com` فقط (لا يشمل النطاقات الفرعية افتراضيًا) |

::: warning
قائمة `allowed_domains` الفارغة تعني عدم السماح بأي طلبات HTTP، حتى عند تفعيل الأداة. وهذا هو الافتراضي الآمن.
:::

### الاستخدام

#### طلب GET

جلب بيانات من REST API:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "GET",
    "url": "https://api.github.com/repos/sylvode/prx/releases/latest",
    "headers": {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer ghp_xxxxxxxxxxxx"
    }
  }
}
```

#### طلب POST

إرسال بيانات إلى نقطة API:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "POST",
    "url": "https://api.example.com/webhooks",
    "headers": {
      "Content-Type": "application/json"
    },
    "body": "{\"event\": \"task_completed\", \"data\": {\"task_id\": 42}}"
  }
}
```

#### طلب PUT

تحديث مورد:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "PUT",
    "url": "https://api.example.com/config/settings",
    "headers": {
      "Content-Type": "application/json",
      "Authorization": "Bearer token-here"
    },
    "body": "{\"theme\": \"dark\", \"language\": \"en\"}"
  }
}
```

#### طلب DELETE

حذف مورد:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "DELETE",
    "url": "https://api.example.com/items/42",
    "headers": {
      "Authorization": "Bearer token-here"
    }
  }
}
```

### المعاملات

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `method` | `string` | No | `"GET"` | طريقة HTTP: `"GET"`, `"POST"`, `"PUT"`, `"PATCH"`, `"DELETE"`, `"HEAD"`, `"OPTIONS"` |
| `url` | `string` | Yes | -- | عنوان URL الكامل للطلب. يجب أن يكون HTTPS أو HTTP. ويجب أن يكون النطاق ضمن `allowed_domains`. |
| `headers` | `object` | No | `{}` | خريطة key-value لرؤوس HTTP التي ستُضمَّن في الطلب |
| `body` | `string` | No | -- | جسم الطلب (لطُرق POST وPUT وPATCH) |
| `timeout_secs` | `integer` | No | قيمة الإعداد (`30`) | تجاوز المهلة الزمنية لكل طلب بالثواني |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` إذا اكتمل الطلب (حتى مع رموز حالة غير 2xx) |
| `output` | `string` | جسم الاستجابة (نصي)، مع اقتطاع إلى `max_response_size`. ويتضمن رمز الحالة والرؤوس في مخرجات منظمة. |
| `error` | `string?` | رسالة خطأ إذا فشل الطلب (حظر نطاق، مهلة، خطأ اتصال) |

#### صيغة الاستجابة

تعيد الأداة مخرجات منظمة تحتوي:

```
Status: 200 OK
Content-Type: application/json

{
  "name": "prx",
  "version": "0.8.0",
  ...
}
```

بالنسبة للاستجابات غير النصية (بيانات ثنائية)، تُبلغ الأداة عن حجم الاستجابة ونوع المحتوى دون تضمين الجسم.

### أنماط شائعة

#### التكامل مع API

تُستخدم أداة HTTP request عادةً للتكامل مع خدمات خارجية:

```
Agent thinking: The user wants to check the CI status of their PR.
  1. [http_request] GET https://api.github.com/repos/owner/repo/pulls/42/checks
  2. [parses JSON response]
  3. [reports status to user]
```

#### إرسال Webhook

إرسال إشعارات إلى أنظمة خارجية:

```
Agent thinking: Task completed, need to notify the webhook.
  1. [http_request] POST https://hooks.slack.com/services/T.../B.../xxx
     body: {"text": "Task #42 completed successfully"}
```

#### جلب البيانات

استرجاع بيانات منظمة للتحليل:

```
Agent thinking: Need to look up package metadata.
  1. [http_request] GET https://crates.io/api/v1/crates/tokio
  2. [extracts version, download count, dependencies]
```

### الأمان

#### الرفض الافتراضي

تستخدم أداة HTTP request نموذج أمان قائمًا على الرفض الافتراضي. إذا لم يكن النطاق مدرجًا صراحة في `allowed_domains`، يُحظر الطلب قبل إنشاء أي اتصال شبكي. وهذا يمنع:

- **Server-Side Request Forgery (SSRF)**: لا يمكن للوكيل إجراء طلبات إلى عناوين الشبكة الداخلية (`localhost`, `10.x.x.x`, `192.168.x.x`) إلا إذا سُمِح بها صراحة
- **تسريب البيانات**: لا يمكن للوكيل إرسال بيانات إلى خوادم خارجية عشوائية
- **DNS rebinding**: يُفحص النطاق وقت الطلب وليس فقط عند حل DNS

#### التعامل مع بيانات الاعتماد

لا تحقن أداة HTTP request بيانات الاعتماد تلقائيًا. إذا احتاج الوكيل المصادقة مع API، فعليه تضمين رؤوس المصادقة صراحةً في معاملات استدعاء الأداة. وهذا يعني:

- مفاتيح API مرئية في استدعاء الأداة (وسجل التدقيق)
- لا يمكن للوكيل استخدام إلا بيانات اعتماد مُنحت له أو استرجعها من الذاكرة
- يمنع تسرب بيانات الاعتماد إلى نطاقات غير مصرح بها عبر قائمة سماح النطاقات

فكّر باستخدام `[security.tool_policy]` لجعل `http_request` تحت الإشراف لاستدعاءات API الحساسة:

```toml
[security.tool_policy.tools]
http_request = "supervised"
```

#### حدود حجم الاستجابة

إعداد `max_response_size` (الافتراضي: 1 MB) يمنع استنزاف الذاكرة من الاستجابات كبيرة الحجم غير المتوقعة. وتُقتطع الاستجابات التي تتجاوز هذا الحد مع إضافة ملاحظة في المخرجات.

#### الحماية بالمهلة

إعداد `timeout_secs` (الافتراضي: 30 ثانية) يمنع تعليق الوكيل على خوادم بطيئة أو غير مستجيبة. وتُفرض المهلة على مستوى الاتصال.

#### دعم Proxy

عند ضبط `[proxy]`، تُمرر طلبات HTTP عبر الـ proxy المحدد:

```toml
[proxy]
enabled = true
https_proxy = "socks5://127.0.0.1:1080"
no_proxy = ["localhost", "127.0.0.1"]
```

#### سجلات التدقيق

تُسجَّل جميع طلبات HTTP في سجل التدقيق عند التفعيل، بما في ذلك:

- طريقة الطلب وURL
- رؤوس الطلب (مع إخفاء القيم الحساسة)
- رمز حالة الاستجابة
- حجم الاستجابة
- حالة النجاح/الفشل

### مرتبط

- [Web Search](#web-search) -- البحث في الويب وجلب محتوى الصفحات
- [Browser Tool](#browser) -- أتمتة متصفح كاملة لصفحات الويب
- [MCP Integration](#mcp) -- الاتصال بأدوات خارجية عبر بروتوكول MCP
- [Configuration Reference](/ar/prx/config/reference) -- حقول إعداد `[http_request]`
- [Proxy Configuration](/ar/prx/config/reference#proxy) -- إعدادات outbound proxy
- [Tools Overview](/ar/prx/tools/) -- جميع الأدوات ونظام السجل

---

## المراسلة {#messaging}

يوفّر PRX أداتي مراسلة تُمكّنان الوكلاء من إرسال الرسائل عبر قنوات التواصل. أداة `message_send` هي الواجهة عالية المستوى لإرسال النصوص والوسائط والرسائل الصوتية إلى أي قناة مهيأة، بينما توفّر أداة `gateway` وصولًا منخفض المستوى إلى بوابة Axum عبر HTTP/WebSocket لإرسال الرسائل الخام.

تُسجَّل أدوات المراسلة على مستوى البوابة وتكون متاحة عند وجود قناة نشطة. تقوم `message_send` بتوجيه الرسائل تلقائيًا إلى القناة النشطة (Telegram وDiscord وSlack وCLI وغيرها)، بينما تمنح `gateway` وصولًا مباشرًا لبروتوكول البوابة لحالات الاستخدام المتقدمة.

تكمل هذه الأدوات نظام القنوات الواردة. فالقنوات تتولى استقبال رسائل المستخدمين وتوجيهها إلى الوكيل، بينما تتولى أدوات المراسلة الاتجاه الصادر، أي إعادة إرسال المحتوى الذي يولّده الوكيل إلى المستخدمين.

### الإعداد

لا تحتوي أدوات المراسلة على قسم إعداد مستقل. يعتمد توفرها على إعدادات القنوات والبوابة:

```toml
# Gateway configuration (messaging tools depend on this)
[gateway]
host = "127.0.0.1"
port = 16830

# Channel configuration (message_send routes to active channel)
[channels_config]
cli = true
message_timeout_secs = 300

[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["alice", "bob"]
stream_mode = "partial"
```

تكون أداة `message_send` متاحة كلما كانت هناك قناة نشطة واحدة على الأقل. أمّا أداة `gateway` فتُسجَّل دائمًا ضمن `all_tools()`.

### مرجع الأدوات

#### message_send

ترسل رسالة إلى أي قناة ومُستلم مُهيأين. وتقوم الأداة تلقائيًا بالتوجيه إلى القناة النشطة، أي القناة التي تتم عبرها المحادثة الحالية.

**إرسال رسالة نصية:**

```json
{
  "name": "message_send",
  "arguments": {
    "text": "The build completed successfully. All 42 tests passed.",
    "channel": "telegram"
  }
}
```

**إرسال وسائط (صورة/ملف):**

```json
{
  "name": "message_send",
  "arguments": {
    "media_path": "/tmp/screenshot.png",
    "caption": "Current dashboard state",
    "channel": "telegram"
  }
}
```

**إرسال رسالة صوتية:**

```json
{
  "name": "message_send",
  "arguments": {
    "voice_path": "/tmp/summary.mp3",
    "channel": "telegram"
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `text` | `string` | مشروط | -- | محتوى الرسالة النصية (مطلوب إذا لم تُرسل وسائط/صوت) |
| `channel` | `string` | لا | القناة النشطة | اسم القناة الهدف (يُكتشف تلقائيًا عند الإهمال) |
| `recipient` | `string` | لا | المستخدم الحالي | معرّف المستلم (user ID أو chat ID وغيرها) |
| `media_path` | `string` | لا | -- | مسار ملف الوسائط (صورة، مستند، فيديو) |
| `caption` | `string` | لا | -- | تعليق رسائل الوسائط |
| `voice_path` | `string` | لا | -- | مسار ملف الصوت |
| `reply_to` | `string` | لا | -- | معرّف الرسالة المراد الرد عليها (بحسب المنصة) |

#### gateway

وصول منخفض المستوى إلى البوابة لإرسال رسائل خام عبر Axum HTTP/WebSocket. هذه الأداة مخصصة لحالات الاستخدام المتقدمة عندما لا تكون `message_send` كافية.

```json
{
  "name": "gateway",
  "arguments": {
    "action": "send",
    "payload": {
      "type": "text",
      "content": "Raw gateway message",
      "target": "ws://localhost:16830/ws"
    }
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `action` | `string` | نعم | -- | إجراء البوابة: `"send"` أو `"broadcast"` أو `"status"` |
| `payload` | `object` | مشروط | -- | حمولة الرسالة (مطلوبة في `"send"` و`"broadcast"`) |

### الاستخدام

#### التوجيه التلقائي للقناة

في أغلب الحالات لا يحتاج الوكيل لتحديد قناة صراحةً. عندما يرسل المستخدم رسالة عبر Telegram، يُوجَّه رد الوكيل تلقائيًا إلى Telegram:

```
User (via Telegram): What's the weather like?
Agent: [calls message_send with text="Currently 22C and sunny in Shanghai."]
       → Automatically sent to Telegram, to the same chat
```

#### المراسلة بين قنوات مختلفة

يمكن للوكيل الإرسال إلى قناة مختلفة عن القناة الجارية للمحادثة:

```json
{
  "name": "message_send",
  "arguments": {
    "text": "Build failed! Check CI logs.",
    "channel": "discord",
    "recipient": "111222333"
  }
}
```

يفيد ذلك في تدفقات الإشعارات عندما يراقب الوكيل قناة ويرسل التنبيهات إلى قناة أخرى.

#### تسليم الوسائط

يمكن للوكيل إرسال الملفات والصور والصوت عبر قنوات المراسلة:

1. توليد ملف الوسائط أو تنزيله.
2. حفظه في مسار مؤقت.
3. إرساله عبر `message_send` باستخدام `media_path`.

```
Agent thinking: User asked for a chart of the data.
  1. [shell] python3 generate_chart.py --output /tmp/chart.png
  2. [message_send] media_path="/tmp/chart.png", caption="Monthly revenue chart"
```

#### الرسائل الصوتية

للقنوات التي تدعم الصوت (Telegram وWhatsApp وDiscord)، يمكن للوكيل إرسال رسائل صوتية:

```
Agent thinking: User asked for a voice summary.
  1. [tts] text="Here is your daily summary..." output="/tmp/summary.mp3"
  2. [message_send] voice_path="/tmp/summary.mp3"
```

### تفاصيل توجيه القناة

عند استدعاء `message_send` دون تحديد `channel` صراحةً، يحدد PRX القناة الهدف وفق المنطق التالي:

1. **قناة الجلسة النشطة**: القناة المرتبطة بجلسة الوكيل الحالية (تُحدد عند إنشاء الجلسة من رسالة واردة).
2. **القناة الافتراضية**: إذا لم تُضبط قناة للجلسة، يتم الرجوع إلى أول قناة نشطة.
3. **الرجوع إلى CLI**: إذا لم تُضبط أي قنوات، يذهب الإخراج إلى stdout.

#### القنوات المدعومة

| القناة | نص | وسائط | صوت | رد |
|---------|:----:|:-----:|:-----:|:-----:|
| Telegram | نعم | نعم | نعم | نعم |
| Discord | نعم | نعم | نعم | نعم |
| Slack | نعم | نعم | لا | نعم |
| WhatsApp | نعم | نعم | نعم | نعم |
| Signal | نعم | نعم | لا | نعم |
| Matrix | نعم | نعم | لا | نعم |
| Email | نعم | نعم (مرفق) | لا | نعم |
| CLI | نعم | لا | لا | لا |

### الأمان

#### صلاحيات القناة

الرسائل الصادرة تخضع لنفس سياسات القنوات الواردة. لا يستطيع الوكيل الإرسال إلا إلى القنوات المُهيأة والنشطة. محاولة الإرسال إلى قناة غير مهيأة تُرجع خطأ.

#### التحقق من المستلم

عند تحديد `recipient`، يتحقق PRX من إمكانية الوصول إلى المستلم عبر القناة الهدف. وفي القنوات التي تحتوي على قوائم `allowed_users` يتم حظر الإرسال إلى مستلمين غير مدرجين.

#### تحديد المعدل

تخضع الرسائل الصادرة لحدود المعدل الخاصة بالقناة (حسب المنصة). على سبيل المثال، يفرض Telegram حدود API يتعامل معها PRX عبر تراجع تلقائي.

#### محرك السياسات

يمكن التحكم في أدوات المراسلة عبر سياسة الأمان:

```toml
[security.tool_policy.tools]
message_send = "allow"
gateway = "supervised"     # Require approval for raw gateway access
```

#### سجل التدقيق

تُسجَّل جميع الرسائل الصادرة في سجل التدقيق:

- القناة والمستلم الهدف.
- نوع الرسالة (نص، وسائط، صوت).
- الطابع الزمني.
- حالة التسليم.

تُسجَّل مسارات ملفات الوسائط، لكن لا يتم تخزين محتوى الملفات في سجل التدقيق.

### مرتبط

- [نظرة عامة على القنوات](/ar/prx/channels/) -- جميع منصات المراسلة الـ 19 المدعومة
- [البوابة](/ar/prx/gateway/) -- معمارية HTTP API وWebSocket
- [Gateway HTTP API](/ar/prx/gateway/#http-api) -- نقاط REST API
- [Gateway WebSocket](/ar/prx/gateway/#websocket) -- البث اللحظي
- [أدوات الوسائط (TTS)](#media) -- تحويل النص إلى كلام للرسائل الصوتية
- [نظرة عامة على الأدوات](/ar/prx/tools/) -- جميع الأدوات ونظام التسجيل

---

## العُقد البعيدة {#nodes}

تُمكّن أداة `nodes` وكلاء PRX من التفاعل مع مثيلات PRX بعيدة ضمن نشر موزّع. العقدة هي خدمة PRX منفصلة تعمل على جهاز آخر، وقد تمتلك قدرات عتادية مختلفة أو وصولًا شبكيًا مختلفًا أو إعدادات أدوات مختلفة، وتم إقرانها مع مثيل المتحكم.

من خلال أداة `nodes` يستطيع الوكيل اكتشاف العقد المتاحة، فحص حالتها الصحية، توجيه المهام إلى عقد متخصصة (مثل عقد GPU)، ثم استرجاع النتائج. هذا يتيح توزيع الأحمال، وتخصيص البيئات، والتوزيع الجغرافي للمهام.

تُسجَّل أداة `nodes` ضمن سجل `all_tools()` وتكون متاحة دائمًا. لكن الوظائف الفعلية تعتمد على إعدادات العقد وما إذا تم إقران الأقران البعيدين.

### الإعداد

#### وضع المتحكم

المتحكم هو مثيل PRX الأساسي الذي ينسق العمل عبر العقد:

```toml
[node]
mode = "controller"
node_id = "primary"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"          # "static" | "mdns"
peers = [
  "192.168.1.101:3121",   # GPU host
  "192.168.1.102:3121",   # Staging environment
]
```

#### وضع العقدة

العقدة هي مثيل PRX يقبل أعمالًا مُفوّضة من المتحكم:

```toml
[node]
mode = "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.101:3121"
controller = "192.168.1.100:3121"
```

#### طرق الاكتشاف

| الطريقة | الوصف | حالة الاستخدام |
|--------|------------|----------|
| `static` | قائمة صريحة لعناوين الأقران في الإعداد | بنية تحتية معروفة وثابتة |
| `mdns` | اكتشاف تلقائي عبر multicast DNS على الشبكة المحلية | بيئات ديناميكية والتطوير |

```toml
# mDNS discovery
[node.discovery]
method = "mdns"
service_name = "_prx._tcp.local."
```

### الاستخدام

#### عرض العقد المتاحة

اكتشف جميع العقد البعيدة المقترنة واعرض حالتها:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "list"
  }
}
```

**مثال على الاستجابة:**

```
Nodes:
  1. gpu-host-01 (192.168.1.101:3121) - ONLINE
     Capabilities: gpu, cuda, python
     Load: 23%

  2. staging-01 (192.168.1.102:3121) - ONLINE
     Capabilities: docker, network-access
     Load: 5%
```

#### فحص صحة العقدة

استعلم عن صحة عقدة معينة وقدراتها:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "health",
    "node_id": "gpu-host-01"
  }
}
```

#### إرسال مهمة إلى عقدة

وجّه مهمة إلى عقدة بعيدة محددة للتنفيذ:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "send",
    "node_id": "gpu-host-01",
    "task": "Run the ML inference pipeline on the uploaded dataset."
  }
}
```

#### استرجاع نتائج العقدة

احصل على نتائج مهمة أُرسلت مسبقًا:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "result",
    "task_id": "task_xyz789"
  }
}
```

### المعاملات

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `action` | `string` | نعم | -- | إجراء العقدة: `"list"` أو `"health"` أو `"send"` أو `"result"` أو `"capabilities"` |
| `node_id` | `string` | مشروط | -- | معرّف العقدة الهدف (مطلوب لـ `"health"` و`"send"`) |
| `task` | `string` | مشروط | -- | وصف المهمة (مطلوب لـ `"send"`) |
| `task_id` | `string` | مشروط | -- | معرّف المهمة (مطلوب لـ `"result"`) |

**القيمة المرجعة:**

| الحقل | النوع | الوصف |
|-------|------|-------------|
| `success` | `bool` | `true` إذا اكتملت العملية |
| `output` | `string` | نتيجة العملية (قائمة العقد، حالة الصحة، نتيجة المهمة، إلخ) |
| `error` | `string?` | رسالة خطأ إذا فشلت العملية (تعذر الوصول للعقدة، مهمة غير موجودة، إلخ) |

### المعمارية

يستخدم نظام العقد في PRX بنية متحكم-عقدة:

```
┌──────────────────┐         ┌──────────────────┐
│   Controller     │         │   Node A         │
│   (primary PRX)  │◄──────► │   (gpu-host-01)  │
│                  │  mTLS   │   GPU, CUDA      │
│   Agent Loop     │         │   Local tools    │
│   ├── nodes tool │         └──────────────────┘
│   └── delegate   │
│                  │         ┌──────────────────┐
│                  │◄──────► │   Node B         │
│                  │  mTLS   │   (staging-01)   │
│                  │         │   Docker, Net    │
└──────────────────┘         └──────────────────┘
```

#### بروتوكول الاتصال

تتواصل العقد عبر بروتوكول مخصص فوق TCP مع مصادقة TLS متبادلة (mTLS):

1. **الإقران**: تُقرَن العقدة مع المتحكم عبر مصافحة تحدٍّ/استجابة (راجع [إقران العقد](/ar/prx/nodes/#pairing)).
2. **نبضات الحياة**: ترسل العقد المقترنة نبضات دورية للإبلاغ عن الصحة والقدرات.
3. **توجيه المهمة**: يرسل المتحكم المهام إلى العقد مع سياق متسلسل.
4. **إرجاع النتيجة**: تعيد العقد نتائج المهام بإخراج منظّم.

#### إعلان القدرات

تعلن كل عقدة عن قدراتها، ويستخدم المتحكم هذه المعلومات للتوجيه الذكي للمهام:

- **العتاد**: `gpu` و`cuda` و`tpu` و`high-memory`.
- **البرمجيات**: `docker` و`python` و`rust` و`nodejs`.
- **الشبكة**: `network-access` و`vpn-connected` و`internal-network`.
- **الأدوات**: قائمة أدوات PRX المتاحة على العقدة.

### أنماط شائعة

#### مهام معجّلة بـ GPU

وجّه مهام تعلم الآلة والحوسبة الثقيلة إلى العقد المجهزة بـ GPU:

```
Agent: The user wants to run image classification.
  1. [nodes] action="list" → finds gpu-host-01 with CUDA
  2. [nodes] action="send", node_id="gpu-host-01", task="Run image classification on /data/images/"
  3. [waits for completion]
  4. [nodes] action="result", task_id="task_abc123"
```

#### عزل البيئة

استخدم العقد للمهام التي تتطلب بيئات محددة:

```
Agent: Need to test the deployment script in a staging environment.
  1. [nodes] action="send", node_id="staging-01", task="Run deploy.sh and verify all services start"
  2. [nodes] action="result", task_id="task_def456"
```

#### توزيع الأحمال

وزّع العمل عبر عدة عقد للتنفيذ المتوازي:

```
Agent: Process 3 datasets simultaneously.
  1. [nodes] action="send", node_id="node-a", task="Process dataset-1.csv"
  2. [nodes] action="send", node_id="node-b", task="Process dataset-2.csv"
  3. [nodes] action="send", node_id="node-c", task="Process dataset-3.csv"
  4. [collect results from all three]
```

### الأمان

#### مصادقة TLS المتبادلة

تستخدم جميع اتصالات العقد mTLS. يجب أن يقدّم كل من المتحكم والعقدة شهادات صالحة أثناء مصافحة TLS. يتم تبادل الشهادات أثناء عملية الإقران.

#### شرط الإقران

يجب أن تُكمل العقد مصافحة الإقران قبل تبادل المهام. يتم رفض العقد غير المقترنة على مستوى الاتصال. راجع [إقران العقد](/ar/prx/nodes/#pairing) لبروتوكول الإقران.

#### عزل المهام

تُنفَّذ المهام المرسلة إلى العقد البعيدة ضمن سياسة أمان العقدة نفسها. إعدادات sandbox وقيود الأدوات وحدود الموارد في العقدة تطبّق بشكل مستقل عن إعدادات المتحكم.

#### أمان الشبكة

- يجب حماية منافذ اتصال العقد بجدار ناري يسمح فقط بعناوين المتحكم/العقد المعروفة.
- اكتشاف mDNS محصور في مقطع الشبكة المحلية.
- يُنصح بقوائم أقران ثابتة في بيئات الإنتاج.

#### محرك السياسات

تخضع أداة `nodes` لسياسة الأمان:

```toml
[security.tool_policy.tools]
nodes = "supervised"       # Require approval before sending tasks to remote nodes
```

### مرتبط

- [العُقد البعيدة](/ar/prx/nodes/) -- معمارية نظام العقد
- [إقران العقد](/ar/prx/nodes/#pairing) -- بروتوكول الإقران وتبادل الشهادات
- [بروتوكول الاتصال](/ar/prx/nodes/#protocol) -- تفاصيل بروتوكول النقل
- [إقران الأمان](/ar/prx/security/policy-engine#pairing) -- نموذج الأمان لإقران الأجهزة
- [الجلسات والوكلاء](/ar/prx/tools/#sessions) -- بديل للتنفيذ المحلي متعدد الوكلاء
- [نظرة عامة على الأدوات](/ar/prx/tools/) -- جميع الأدوات ونظام التسجيل

---

## أدوات الوسائط {#media}

يتضمن PRX خمس أدوات مرتبطة بالوسائط تغطي معالجة الصور، والتقاط الشاشة، وتحويل النص إلى كلام، وعرض المحتوى المنظم. تُمكّن هذه الأدوات الوكلاء من العمل مع المحتوى البصري والصوتي: تغيير حجم الصور، والتقاط لقطات للشاشة للاستدلال البصري، وإنشاء رسائل صوتية، وعرض المخططات والرسوم.

تتوزع أدوات الوسائط عبر فئتين في سجل الأدوات. أدوات الرؤية (`image`, `image_info`, `screenshot`) تُسجل دائمًا في `all_tools()`. أما أدوات العرض (`tts`, `canvas`) فتُسجل عند تفعيل قناة (للأولى) أو بشكل غير مشروط (للثانية).

معًا، تمنح هذه الأدوات وكلاء PRX قدرات إخراج متعددة الوسائط لإنتاج صور وصوت ومخرجات بصرية إلى جانب الردود النصية.

### الإعداد

لأدوات الوسائط إعدادات محدودة. وتتحكم معظم الإعدادات على مستوى القناة (للتسليم) أو عبر مزود LLM (لقدرات نماذج الرؤية):

```toml
# Browser configuration affects screenshot capabilities
[browser]
enabled = true
backend = "rust_native"

# Channel configuration affects TTS delivery
[channels_config.telegram]
bot_token = "..."
stream_mode = "partial"

# No dedicated media tool configuration section
# Vision tools are always available in all_tools()
```

### مرجع الأدوات

#### image

تعالج الصور وتحولها. تدعم عمليات resize وcrop وتحويل الصيغ.

**Resize an image:**

```json
{
  "name": "image",
  "arguments": {
    "action": "resize",
    "path": "/home/user/photo.png",
    "width": 800,
    "height": 600
  }
}
```

**Crop an image:**

```json
{
  "name": "image",
  "arguments": {
    "action": "crop",
    "path": "/home/user/photo.png",
    "x": 100,
    "y": 50,
    "width": 400,
    "height": 300
  }
}
```

**Convert format:**

```json
{
  "name": "image",
  "arguments": {
    "action": "convert",
    "path": "/home/user/photo.png",
    "format": "jpeg",
    "output": "/home/user/photo.jpg"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Yes | -- | العملية: `"resize"`, `"crop"`, `"convert"` |
| `path` | `string` | Yes | -- | مسار ملف الصورة المصدر |
| `width` | `integer` | Conditional | -- | العرض الهدف (للـ resize والـ crop) |
| `height` | `integer` | Conditional | -- | الارتفاع الهدف (للـ resize والـ crop) |
| `x` | `integer` | Conditional | -- | إزاحة X لبداية القص |
| `y` | `integer` | Conditional | -- | إزاحة Y لبداية القص |
| `format` | `string` | Conditional | -- | الصيغة الهدف للتحويل: `"png"`, `"jpeg"`, `"webp"`, `"gif"` |
| `output` | `string` | No | Overwrites source | مسار ملف الإخراج |

#### image_info

تستخرج بيانات التعريف والأبعاد من ملفات الصور دون تعديلها.

```json
{
  "name": "image_info",
  "arguments": {
    "path": "/home/user/photo.png"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `path` | `string` | Yes | -- | مسار ملف الصورة |

**تعيد معلومات تشمل:**

| Field | Description |
|-------|-------------|
| Width | عرض الصورة بالبكسل |
| Height | ارتفاع الصورة بالبكسل |
| Format | صيغة الصورة (PNG, JPEG, WebP, ...) |
| Color space | RGB, RGBA, Grayscale, ... |
| File size | الحجم على القرص |
| DPI | الدقة (إن توفرت في البيانات الوصفية) |

#### screenshot

تلتقط لقطات شاشة للشاشة الحالية أو لنوافذ محددة. مفيدة لمهام الاستدلال البصري عندما يحتاج الوكيل لمعاينة الحالة الحالية لسطح المكتب أو تطبيق ما.

```json
{
  "name": "screenshot",
  "arguments": {
    "target": "screen"
  }
}
```

```json
{
  "name": "screenshot",
  "arguments": {
    "target": "window",
    "window_name": "Firefox"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `target` | `string` | No | `"screen"` | ما سيتم التقاطه: `"screen"` (كامل الشاشة) أو `"window"` (نافذة محددة) |
| `window_name` | `string` | Conditional | -- | عنوان النافذة المطلوب التقاطها (مطلوب عندما `target = "window"`) |
| `output` | `string` | No | Auto-generated temp path | مسار ملف الإخراج للقطة الشاشة |

تُحفظ لقطات الشاشة بصيغة PNG. وعند الاستخدام مع نماذج LLM الداعمة للرؤية (GPT-4o, Claude Sonnet, ...)، يمكن إدراج اللقطة في الرسالة التالية للتحليل البصري.

#### tts

تحويل النص إلى كلام. يحول النص إلى ملف صوتي ويرسله كرسالة صوتية إلى المحادثة الحالية. تتولى الأداة توليد MP3، والتحويل الاختياري إلى M4A، والتسليم عبر القناة النشطة.

```json
{
  "name": "tts",
  "arguments": {
    "text": "Good morning! Here is your daily briefing. Three tasks are due today."
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `text` | `string` | Yes | -- | النص المراد تحويله إلى كلام |
| `language` | `string` | No | `"en"` | رمز اللغة للتخليق الصوتي |
| `voice` | `string` | No | Provider default | معرّف الصوت (يعتمد على المزود) |

تتطلب أداة TTS قناة نشطة تدعم الرسائل الصوتية (Telegram, WhatsApp, Discord). وعلى القنوات التي لا تدعم الصوت، تُرجع الأداة خطأ.

**مسار TTS:**

1. يُرسل النص إلى مزود TTS (مدمج أو خارجي)
2. يُولّد الصوت بصيغة MP3
3. إذا كانت القناة تتطلب M4A (مثل بعض عملاء الهاتف)، يتم التحويل تلقائيًا
4. يُسلَّم ملف الصوت عبر `message_send` كرسالة صوتية

#### canvas

تعرض محتوى منظمًا لمخرجات بصرية. تدعم الجداول والرسوم البيانية والمخططات والتنسيقات المنسقة.

```json
{
  "name": "canvas",
  "arguments": {
    "type": "table",
    "data": {
      "headers": ["Name", "Status", "Score"],
      "rows": [
        ["Module A", "Passed", "98"],
        ["Module B", "Failed", "45"],
        ["Module C", "Passed", "87"]
      ]
    }
  }
}
```

```json
{
  "name": "canvas",
  "arguments": {
    "type": "diagram",
    "content": "graph LR\n  A[Input] --> B[Process]\n  B --> C[Output]"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `type` | `string` | Yes | -- | نوع المحتوى: `"table"`, `"chart"`, `"diagram"`, `"code"` |
| `data` | `object` | Conditional | -- | بيانات منظمة للجداول والرسوم |
| `content` | `string` | Conditional | -- | محتوى نصي للمخططات (صيغة Mermaid) وكتل الكود |
| `format` | `string` | No | `"png"` | صيغة الإخراج: `"png"`, `"svg"`, `"html"` |
| `output` | `string` | No | Auto-generated temp path | مسار ملف الإخراج |

### أنماط الاستخدام

#### تدفق الاستدلال البصري

استخدام لقطات الشاشة مع نماذج LLM الداعمة للرؤية لفهم حالة الواجهة:

```
Agent thinking: Need to verify the web application looks correct.
  1. [browser] action="navigate", url="https://app.example.com/dashboard"
  2. [screenshot] target="screen"
  3. [LLM vision analysis of screenshot]
  4. "The dashboard shows 3 active alerts and a chart with declining metrics..."
```

#### توليد التقارير

إنشاء تقارير بصرية بالجداول والرسوم:

```
Agent thinking: User wants a project status report.
  1. [memory_search] query="project status"
  2. [canvas] type="table", data={project status data}
  3. [canvas] type="chart", data={progress chart data}
  4. [message_send] media_path="/tmp/status_table.png", caption="Project Status"
  5. [message_send] media_path="/tmp/progress_chart.png", caption="Sprint Progress"
```

#### التفاعل الصوتي

تقديم ردود صوتية لسيناريوهات الاستخدام بدون استخدام اليدين:

```
Agent thinking: User asked for a voice summary.
  1. [memory_recall] query="today's meetings and tasks"
  2. [tts] text="You have 3 meetings today. The first is at 10 AM with the engineering team..."
  → Voice message delivered via Telegram
```

### الأمان

#### الوصول لنظام الملفات

أدوات الصور ولقطات الشاشة تقرأ وتكتب ملفات على نظام الملفات المحلي. وتخضع هذه العمليات لنفس سياسة الأمان الخاصة بـ `file_read` و`file_write`:

- التحقق من المسار يمنع الوصول خارج الأدلة المسموح بها
- عمليات الكتابة تحترم قواعد سياسة الأمان
- الملفات المؤقتة تُكتب إلى `TMPDIR` افتراضيًا

#### خصوصية TTS

قد تحتوي الرسائل الصوتية على معلومات حساسة من المحادثة. ضع في الاعتبار:

- محتوى TTS يُرسل إلى مزود TTS (قد يكون خارجيًا)
- ملفات الصوت المولدة تُخزن مؤقتًا على القرص
- الرسائل الصوتية تُسلَّم عبر القناة وتخضع لسياسة خصوصية المنصة

#### أمان محتوى Canvas

تعرض أداة canvas بيانات يقدّمها المستخدم. وعند عرض المخططات بصيغة Mermaid، تتم معالجة المحتوى محليًا دون خدمات خارجية.

#### محرك السياسات

يمكن التحكم في أدوات الوسائط بشكل منفصل:

```toml
[security.tool_policy.tools]
image = "allow"
image_info = "allow"
screenshot = "supervised"    # Require approval for screenshots
tts = "allow"
canvas = "allow"
```

### مرتبط

- [Browser Tool](#browser) -- أتمتة الويب مع دعم لقطات الشاشة
- [Messaging](#messaging) -- تسليم الوسائط والصوت عبر القنوات
- [Channels Overview](/ar/prx/channels/) -- مصفوفة قدرات الوسائط في القنوات
- [Tools Overview](/ar/prx/tools/) -- جميع الأدوات ونظام السجل

---

## تكامل MCP {#mcp}

ينفّذ PRX عميل Model Context Protocol (MCP) يتصل بخوادم MCP خارجية ويعرض أدواتها للوكيل. MCP هو بروتوكول مفتوح يوحّد طريقة تواصل تطبيقات LLM مع مزودي الأدوات الخارجية، ما يتيح لـ PRX الاندماج مع منظومة متنامية من خوادم متوافقة مع MCP لأنظمة الملفات وقواعد البيانات وواجهات API وغيرها.

أداة `mcp` مقيّدة بميزة وتتطلب `mcp.enabled = true` مع تعريف خادم واحد على الأقل. يدعم PRX كلًا من نقل stdio (تواصل مع عملية محلية) ونقل HTTP (تواصل مع خادم بعيد). تُكتشف أدوات خوادم MCP ديناميكيًا وقت التشغيل عبر طريقة البروتوكول `tools/list`، وتُوزّع ضمن مساحات أسماء لتجنب التعارض مع الأدوات المدمجة.

يدعم PRX أيضًا اكتشاف ملف `mcp.json` المحلي داخل مساحة العمل بنفس التنسيق المستخدم في VS Code وClaude Desktop، ما يسهل مشاركة إعدادات خوادم MCP عبر الأدوات.

### الإعداد

#### تعريف الخوادم في config.toml

عرّف خوادم MCP تحت القسم `[mcp.servers]`:

```toml
[mcp]
enabled = true

# ── Stdio transport (local process) ──────────────────────────
[mcp.servers.filesystem]
transport = "stdio"
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
enabled = true
startup_timeout_ms = 10000
request_timeout_ms = 30000
tool_name_prefix = "fs"

[mcp.servers.github]
transport = "stdio"
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_xxxxxxxxxxxx" }
tool_name_prefix = "gh"

[mcp.servers.sqlite]
transport = "stdio"
command = "uvx"
args = ["mcp-server-sqlite", "--db-path", "/home/user/data.db"]
tool_name_prefix = "sql"

# ── HTTP transport (remote server) ───────────────────────────
[mcp.servers.remote-api]
transport = "http"
url = "https://mcp.example.com/sse"
request_timeout_ms = 60000
tool_name_prefix = "api"

[mcp.servers.streamable]
transport = "streamable_http"
url = "http://localhost:8090/mcp"
request_timeout_ms = 30000
```

#### إعداد كل خادم

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | تفعيل أو تعطيل هذا الخادم |
| `transport` | `string` | `"stdio"` | نوع النقل: `"stdio"`, `"http"`, `"streamable_http"` |
| `command` | `string` | -- | الأمر لنقل stdio (مثل `"npx"`, `"uvx"`, `"node"`) |
| `args` | `string[]` | `[]` | معاملات أمر stdio |
| `url` | `string` | -- | URL لنقل HTTP |
| `env` | `map` | `{}` | متغيرات البيئة لعملية stdio |
| `startup_timeout_ms` | `u64` | `10000` | أقصى وقت انتظار لبدء الخادم |
| `request_timeout_ms` | `u64` | `30000` | مهلة كل طلب |
| `tool_name_prefix` | `string` | `"mcp"` | بادئة أسماء الأدوات (مثل `"fs"` ينتج `"fs_read_file"`) |
| `allow_tools` | `string[]` | `[]` | قائمة سماح الأدوات (الفارغة = السماح بكل الأدوات المكتشفة) |
| `deny_tools` | `string[]` | `[]` | قائمة حظر الأدوات (لها أولوية على قائمة السماح) |

#### mcp.json المحلي في مساحة العمل

يكتشف PRX خوادم MCP من ملف `mcp.json` محلي في مساحة العمل، بنفس تنسيق VS Code وClaude Desktop:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["./my-mcp-server/index.js"],
      "env": { "API_KEY": "..." }
    },
    "python-tools": {
      "command": "python3",
      "args": ["-m", "my_mcp_module"],
      "env": {}
    }
  }
}
```

ضع هذا الملف في جذر مساحة العمل. يفحص PRX وجود `mcp.json` عند بدء التشغيل وعند تحديث الأدوات.

**قائمة السماح للمشغلات الآمنة**: الأوامر في `mcp.json` مقيّدة بقائمة سماح لمشغلات آمنة:

| Launcher | Language / Platform |
|----------|-------------------|
| `npx` | Node.js (npm) |
| `node` | Node.js |
| `python` | Python |
| `python3` | Python 3 |
| `uvx` | Python (uv) |
| `uv` | Python (uv) |
| `deno` | Deno |
| `bun` | Bun |
| `docker` | Docker |
| `cargo` | Rust |
| `go` | Go |
| `ruby` | Ruby |
| `php` | PHP |
| `dotnet` | .NET |
| `java` | Java |

تُرفض الأوامر غير الموجودة في هذه القائمة لمنع تنفيذ أوامر عشوائية عبر ملفات `mcp.json`.

### الاستخدام

#### الاكتشاف الديناميكي للأدوات

تُكتشف أدوات MCP تلقائيًا عندما يتصل عميل MCP بالخوادم. ويراها الوكيل كأدوات عادية في سجل الأدوات:

```
Available MCP tools:
  fs_read_file          - Read the contents of a file
  fs_write_file         - Write content to a file
  fs_list_directory     - List directory contents
  gh_create_issue       - Create a GitHub issue
  gh_search_code        - Search code on GitHub
  sql_query             - Execute a SQL query
  sql_list_tables       - List database tables
```

#### مساحات أسماء الأدوات

تُضاف بادئة `tool_name_prefix` لكل خادم MCP إلى أدواته لتجنب تعارض الأسماء:

- الخادم `filesystem` مع البادئة `"fs"` يعرض `fs_read_file`, `fs_write_file`, ...
- الخادم `github` مع البادئة `"gh"` يعرض `gh_create_issue`, `gh_search_code`, ...
- الخادم `sqlite` مع البادئة `"sql"` يعرض `sql_query`, `sql_list_tables`, ...

إذا كشف خادمان أداة بالاسم الأساسي نفسه، تفصل البادئة بينهما.

#### تحديث الأدوات

تدعم أداة `mcp` خطاف `refresh()` لإعادة اكتشاف الأدوات قبل كل دور للوكيل. وهذا يعني:

- الأدوات الجديدة التي تُضاف إلى خادم MCP تصبح متاحة دون إعادة تشغيل PRX
- الأدوات المحذوفة لا تُعرض بعد الآن على LLM
- تغييرات مخطط الأدوات تنعكس فورًا

#### استدعاء الوكيل

يستدعي الوكيل أدوات MCP بالطريقة نفسها للأدوات المدمجة:

```json
{
  "name": "gh_create_issue",
  "arguments": {
    "owner": "prx",
    "repo": "prx",
    "title": "Add support for MCP resource subscriptions",
    "body": "PRX should support MCP resource change notifications..."
  }
}
```

يوجّه PRX هذا الاستدعاء إلى خادم MCP المناسب، ويرسل الطلب عبر النقل المهيأ، ثم يعيد النتيجة إلى LLM.

### تفاصيل النقل

#### نقل Stdio

ينشئ نقل stdio خادم MCP كعملية فرعية ويتواصل عبر stdin/stdout باستخدام JSON-RPC:

```
PRX Process
    │
    ├── stdin  ──→ MCP Server Process
    └── stdout ←── MCP Server Process
```

- يُبدأ الخادم عند أول استخدام (تهيئة كسولة) أو عند بدء daemon
- دورة حياة العملية تُدار بواسطة PRX (إعادة تشغيل تلقائية عند التعطل)
- تُلتقط مخرجات stderr من الخادم لأغراض التشخيص

#### نقل HTTP

يتصل نقل HTTP بخادم MCP بعيد عبر HTTP:

```
PRX  ──HTTP/SSE──→  Remote MCP Server
```

- يدعم Server-Sent Events (SSE) للاستجابات المتدفقة
- يُنشأ الاتصال عند أول استدعاء أداة
- يدعم المصادقة عبر الرؤوس (قابلة للضبط لكل خادم)

#### نقل Streamable HTTP

يستخدم نقل streamable HTTP بروتوكول MCP streamable HTTP الأحدث:

```
PRX  ──HTTP POST──→  MCP Server (streamable)
     ←──Streaming──
```

هذا النقل أكثر كفاءة من SSE للتواصل ثنائي الاتجاه، وهو الموصى به لتطبيقات خوادم MCP الجديدة.

### المعاملات

أداة MCP نفسها لا تحتوي معاملات ثابتة. كل خادم MCP يعرض أدواته الخاصة بمخططات معاملات خاصة به، وتُكتشف عبر طريقة البروتوكول `tools/list`. وتُعرّف المعاملات من قبل تطبيقات خوادم MCP الفردية.

أداة MCP الوصفية (للإدارة) تدعم:

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | No | -- | إجراء إداري: `"status"`, `"refresh"`, `"servers"` |

### الأمان

#### تنقية متغيرات البيئة

يقوم PRX تلقائيًا بإزالة متغيرات بيئة خطرة من عمليات خوادم MCP لمنع هجمات الحقن:

| Stripped Variable | Risk |
|------------------|------|
| `LD_PRELOAD` | حقن مكتبات (Linux) |
| `DYLD_INSERT_LIBRARIES` | حقن مكتبات (macOS) |
| `NODE_OPTIONS` | التلاعب ببيئة تشغيل Node.js |
| `PYTHONPATH` | اختطاف مسار وحدات Python |
| `PYTHONSTARTUP` | حقن سكربت بدء Python |
| `RUBYOPT` | حقن خيارات تشغيل Ruby |
| `PERL5OPT` | حقن خيارات تشغيل Perl |

لا يُمرر إلى العملية الفرعية إلا متغيرات `env` المضبوطة صراحةً إضافةً إلى متغيرات نظام آمنة.

#### قائمة أوامر سماح لـ mcp.json

تنسيق `mcp.json` مريح لكنه قد يكون خطيرًا. يخفف PRX ذلك عبر تقييد الأوامر بقائمة سماح من مشغلات معروفة وآمنة. وهذا يمنع ملف `mcp.json` خبيثًا من تنفيذ ملفات تنفيذية عشوائية.

#### قوائم سماح/حظر الأدوات

تتحكم تصفية الأدوات لكل خادم في الأدوات التي تُعرض للوكيل:

```toml
[mcp.servers.filesystem]
# Only expose these tools
allow_tools = ["read_file", "list_directory"]
# Block these tools even if discovered
deny_tools = ["write_file", "delete_file"]
```

تتقدم قائمة الحظر على قائمة السماح. وهذا يتيح نهج دفاع متعدد الطبقات حيث يمكنك السماح افتراضيًا بكل الأدوات مع حظر الأدوات الخطرة صراحة.

#### عزل الشبكة

في خوادم نقل stdio، ترث عملية الخادم إعدادات sandbox. إذا كان sandbox يحظر الشبكة، فلن يتمكن خادم MCP أيضًا من إجراء طلبات شبكة.

في خوادم نقل HTTP، يكون أمان الخادم البعيد خارج سيطرة PRX. احرص على أن تشير عناوين نقل HTTP إلى خوادم موثوقة فقط.

#### محرك السياسات

تخضع أدوات MCP لمحرك سياسات الأمان:

```toml
[security.tool_policy.tools]
mcp = "allow"           # Allow all MCP tools globally
fs_write_file = "deny"  # Block specific MCP tools by prefixed name
```

#### سجلات التدقيق

تُسجَّل جميع استدعاءات أدوات MCP في سجل التدقيق، بما يشمل:

- اسم الخادم واسم الأداة
- المعاملات (مع إخفاء القيم الحساسة)
- حالة الاستجابة
- زمن التنفيذ

### مرتبط

- [Configuration Reference](/ar/prx/config/reference) -- إعدادات `[mcp]` و`[mcp.servers]`
- [Tools Overview](/ar/prx/tools/) -- نظرة عامة على الأدوات المدمجة وتكامل MCP
- [Security Sandbox](/ar/prx/security/#sandbox) -- sandbox لعمليات خوادم MCP
- [Secrets Management](/ar/prx/security/#secrets) -- تخزين مشفر لبيانات اعتماد خوادم MCP
- [Shell Execution](/ar/prx/tools/#shell) -- بديل لتشغيل الأدوات عبر أوامر shell

---

## Skillforge {#skillforge}

Skillforge هو المسار الآلي في PRX لاكتشاف المهارات الجديدة (الأدوات) من مصادر خارجية وتقييمها ودمجها. بدل إعداد كل أداة يدويًا، يستطيع Skillforge استكشاف مستودعات GitHub وسجل Clawhub، ثم تقييم ملاءمة المهارة لاحتياجات وكيلك، ثم توليد manifest الدمج تلقائيًا.

### نظرة عامة

يتكوّن مسار Skillforge من ثلاث مراحل:

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│   Scout      │────▶│   Evaluate   │────▶│  Integrate   │
│              │     │              │     │              │
│ Discover     │     │ Fitness      │     │ Manifest     │
│ skills from  │     │ scoring,     │     │ generation,  │
│ GitHub,      │     │ security     │     │ config       │
│ Clawhub      │     │ review       │     │ injection    │
└─────────────┘     └──────────────┘     └──────────────┘
```

| المرحلة | Trait | المسؤولية |
|-------|-------|----------------|
| **Scout** | `Scout` | اكتشاف المهارات المرشحة من المصادر المهيأة |
| **Evaluate** | `Evaluator` | تقييم كل مرشح من حيث الملاءمة والأمان والتوافق |
| **Integrate** | `Integrator` | توليد manifests وتسجيل المهارات في سجل الأدوات |

### المعمارية

يبنى Skillforge على ثلاثة async traits أساسية: `Scout` (لاكتشاف المرشحين المطابقين لـ `SearchCriteria`) و`Evaluator` (لتقييم الملاءمة والأمان) و`Integrator` (لتوليد manifests وتسجيل المهارات). يمكن أن يكون لكل trait عدة تطبيقات، ويشغّل المنسّق هذه المراحل بالتسلسل مع تصفية المرشحين في كل مرحلة.

### الإعداد

```toml
[skillforge]
enabled = true

# Automatic discovery: periodically scout for new skills.
auto_discover = false
discover_interval_hours = 24

# Minimum evaluation score (0.0-1.0) for a skill to be integrated.
min_fitness_score = 0.7

# Require manual approval before integrating discovered skills.
require_approval = true

# Maximum number of skills to evaluate per discovery run.
max_candidates = 20
```

#### مصادر Scout

اضبط الأماكن التي يبحث فيها Skillforge عن المهارات:

```toml
[skillforge.sources.github]
enabled = true

# GitHub repositories to search.
# Supports org/user patterns and topic-based discovery.
search_topics = ["prx-skill", "mcp-server", "ai-tool"]
search_orgs = ["prx", "modelcontextprotocol"]

# Rate limiting for GitHub API calls.
max_requests_per_hour = 30

# GitHub token for higher rate limits (optional).
# token = "${GITHUB_TOKEN}"

[skillforge.sources.clawhub]
enabled = true

# Clawhub registry endpoint.
registry_url = "https://registry.clawhub.dev"

# Categories to search.
categories = ["tools", "integrations", "automation"]
```

### مرحلة Scout

تكتشف مرحلة Scout المهارات المرشحة من المصادر المهيأة. كل مصدر يطبق `Scout` بطريقة مختلفة:

#### GitHub Scout

يبحث في GitHub عن مستودعات تطابق الموضوعات أو المنظمات أو استعلامات البحث المضبوطة. ولكل مستودع مطابق يستخرج:

- بيانات المستودع (الاسم، الوصف، النجوم، آخر تحديث)
- محتوى README (لتحليل القدرات)
- ملفات manifest (`prx-skill.toml` و`mcp.json` و`package.json`)
- معلومات الترخيص

#### Clawhub Scout

يستعلم واجهة Clawhub registry API عن المهارات المنشورة. يوفر Clawhub بيانات مهيكلة تشمل:

- اسم المهارة وإصدارها ووصفها
- مخططات الإدخال/الإخراج
- متطلبات الاعتماديات
- وسوم التوافق (إصدار PRX ونظام التشغيل وبيئة التشغيل)

#### معايير البحث

```rust
pub struct SearchCriteria {
    /// Keywords describing the desired capability.
    pub keywords: Vec<String>,

    /// Required runtime: "native", "docker", "wasm", or "any".
    pub runtime: String,

    /// Minimum repository stars (GitHub only).
    pub min_stars: u32,

    /// Maximum age of last commit in days.
    pub max_age_days: u32,

    /// Required license types (e.g., "MIT", "Apache-2.0").
    pub licenses: Vec<String>,
}
```

### مرحلة Evaluate

يمر كل مرشح عبر Evaluator الذي ينتج درجة ملاءمة وتقييمًا أمنيًا:

#### معايير التقييم

| المعيار | الوزن | الوصف |
|-----------|--------|-------------|
| **الملاءمة** | 30% | مدى تطابق المهارة مع معايير البحث |
| **الجودة** | 25% | إشارات جودة الكود: اختبارات، CI، توثيق |
| **الأمان** | 25% | توافق التراخيص، تدقيق الاعتماديات، عدم وجود أنماط غير آمنة |
| **الصيانة** | 10% | حداثة الالتزامات، نشاط المشرفين، زمن الاستجابة للمشكلات |
| **التوافق** | 10% | توافق إصدار PRX وتلبية متطلبات runtime |

#### فحوص الأمان

ينفذ المقيم تحليلًا أمنيًا آليًا: فحص توافق التراخيص، وتدقيق ثغرات الاعتماديات، واكتشاف أنماط كود خطرة (استدعاءات الشبكة، وصول نظام الملفات، `eval`)، والتحقق من توافق sandbox.

تحتوي بنية `Evaluation` على `fitness_score` الكلي (من 0.0 إلى 1.0)، ودرجات فرعية لكل معيار، وحالة أمان `security_status` (`safe`/`caution`/`blocked`)، وملخص مقروء، وقائمة بالمخاوف.

### مرحلة Integrate

المهارات التي تتجاوز حد التقييم تنتقل إلى مرحلة الدمج:

#### توليد Manifest

يولّد Integrator ملف `Manifest` يصف طريقة تثبيت المهارة وتسجيلها:

```toml
# Generated manifest: ~/.local/share/prx/skills/web-scraper/manifest.toml
[skill]
name = "web-scraper"
version = "1.2.0"
source = "github:example/web-scraper"
runtime = "docker"
fitness_score = 0.85
integrated_at = "2026-03-21T10:30:00Z"

[skill.tool]
name = "web_scrape"
description = "Scrape and extract structured data from web pages."

[skill.tool.parameters]
url = { type = "string", required = true, description = "URL to scrape" }
selector = { type = "string", required = false, description = "CSS selector" }
format = { type = "string", required = false, default = "text", description = "Output format" }

[skill.runtime]
image = "example/web-scraper:1.2.0"
network = "restricted"
timeout_secs = 30
```

#### التسجيل

بعد توليد الـ manifest، تُسجَّل المهارة في سجل أدوات PRX. إذا كانت `require_approval = true` يتم وضع manifest للمراجعة قبل الاعتماد:

```bash
# List pending skill integrations
prx skillforge pending

# Review a pending skill
prx skillforge review web-scraper

# Approve integration
prx skillforge approve web-scraper

# Reject integration
prx skillforge reject web-scraper --reason "Security concerns"
```

### أوامر CLI

```bash
# Manually trigger a discovery run
prx skillforge discover

# Discover with specific keywords
prx skillforge discover --keywords "web scraping" "data extraction"

# Evaluate a specific repository
prx skillforge evaluate github:example/web-scraper

# List all integrated skills
prx skillforge list

# Show skill details
prx skillforge info web-scraper

# Remove an integrated skill
prx skillforge remove web-scraper

# Re-evaluate all integrated skills (check for updates, security issues)
prx skillforge audit
```

### التكامل مع التطور الذاتي

يتكامل Skillforge مع [مسار التطور الذاتي](/ar/prx/self-evolution/). عندما يكتشف الوكيل فجوة في القدرات، يمكنه تشغيل اكتشاف تلقائيًا، ثم تقييم ودمج المهارة المناسبة (عند الموافقة) للجولات التالية.

### ملاحظات الأمان

- **بوابات الموافقة**: اضبط `require_approval = true` دائمًا في الإنتاج. الدمج الآلي لكود غير موثوق يمثل خطرًا أمنيًا.
- **فرض sandbox**: المهارات المدمجة تعمل تحت نفس قيود sandbox المطبقة على الأدوات المدمجة.
- **الثقة بالمصدر**: فعّل فقط مصادر Scout التي تثق بها. بحث GitHub العام قد يعيد مستودعات خبيثة.
- **مراجعة manifest**: راجع manifests المولدة قبل الاعتماد، خصوصًا `runtime` و`network` و`timeout_secs`.
- **أثر تدقيقي**: جميع عمليات Skillforge تُسجّل في سجل النشاط لأغراض الامتثال.

### صفحات مرتبطة

- [نظرة عامة على الأدوات](/ar/prx/tools/)
- [مسار التطور الذاتي](/ar/prx/self-evolution/pipeline)
- [محرك سياسة الأمان](/ar/prx/security/policy-engine)
- [بيئات التشغيل](/ar/prx/agent/runtime#runtime-backends)
- [تكامل MCP](#mcp)

---

## Hooks {#hooks}

توفّر Hooks في PRX نظام توسعة قائمًا على الأحداث يتيح لك التفاعل مع أحداث دورة الحياة أثناء تنفيذ الوكيل. كل لحظة مهمة في حلقة الوكيل، مثل بدء الدور، أو استدعاء LLM، أو استدعاء أداة، أو حدوث خطأ، تُنتج حدث hook. ويمكنك إرفاق إجراءات بهذه الأحداث عبر ملف إعداد `hooks.json`، أو ملفات manifest لإضافات WASM، أو HTTP API.

صُممت Hooks بأسلوب **fire-and-forget**. فهي لا تحجب حلقة الوكيل، ولا تعدّل تدفق التنفيذ، ولا تعيد حقن بيانات إلى المحادثة. وهذا يجعلها مناسبة جدًا لسجلات التدقيق، وجمع المقاييس، والإشعارات الخارجية، وأتمتة الآثار الجانبية دون إدخال زمن انتظار أو أنماط فشل في خط الوكيل الأساسي.

هناك ثلاث واجهات خلفية لتنفيذ hooks:

- **Shell hooks** -- تشغيل أمر خارجي مع تمرير payload الحدث عبر متغير بيئة، أو ملف مؤقت، أو stdin. تُضبط في `hooks.json`.
- **WASM plugin hooks** -- استدعاء الدالة `on-event` المصدّرة من إضافة WASM. تُعرّف في manifest الإضافة `plugin.toml`.
- **Event bus hooks** -- نشر إلى ناقل الأحداث الداخلي على الموضوع `prx.lifecycle.<event>`. فعّالة دائمًا ولا تحتاج إعدادًا.

### أحداث Hook

يصدر PRX عدد 8 أحداث لدورة الحياة. ويحمل كل حدث payload بصيغة JSON مع حقول خاصة بالسياق.

| Event | When Emitted | Payload Fields |
|-------|-------------|----------------|
| `agent_start` | عندما تبدأ حلقة الوكيل دورًا جديدًا | `agent` (string), `session` (string) |
| `agent_end` | عندما تكمل حلقة الوكيل دورًا | `success` (bool), `messages_count` (number) |
| `llm_request` | قبل إرسال طلب إلى مزود LLM | `provider` (string), `model` (string), `messages_count` (number) |
| `llm_response` | بعد استلام استجابة LLM | `provider` (string), `model` (string), `duration_ms` (number), `success` (bool) |
| `tool_call_start` | قبل أن تبدأ الأداة التنفيذ | `tool` (string), `arguments` (object) |
| `tool_call` | بعد اكتمال تنفيذ الأداة | `tool` (string), `success` (bool), `output` (string) |
| `turn_complete` | عند اكتمال الدور بالكامل (بعد حل كل الأدوات) | _(empty object)_ |
| `error` | عند أي خطأ أثناء التنفيذ | `component` (string), `message` (string) |

#### مخططات Payload

جميع الـ payloads هي كائنات JSON. البنية العليا تغلف الحقول الخاصة بالحدث:

```json
{
  "event": "llm_response",
  "timestamp": "2026-03-21T08:15:30.123Z",
  "session_id": "sess_abc123",
  "payload": {
    "provider": "openai",
    "model": "gpt-4o",
    "duration_ms": 1842,
    "success": true
  }
}
```

توجد الحقول `event` و`timestamp` و`session_id` في كل حدث hook. بينما يتغير كائن `payload` حسب نوع الحدث كما في الجدول أعلاه.

### الإعداد

تُضبط Shell hooks في ملف `hooks.json` يوضع في دليل مساحة العمل (نفس دليل `config.toml`). ويراقب PRX هذا الملف ويعيد تحميل الإعدادات **hot-reload** دون حاجة لإعادة التشغيل.

#### البنية الأساسية

```json
{
  "hooks": {
    "<event_name>": [
      {
        "command": "/path/to/script",
        "args": ["--flag", "value"],
        "env": {
          "CUSTOM_VAR": "value"
        },
        "cwd": "/working/directory",
        "timeout_ms": 5000,
        "stdin_json": true
      }
    ]
  }
}
```

يرتبط كل اسم حدث بمصفوفة من إجراءات hook. ويمكن إرفاق عدة إجراءات بالحدث نفسه؛ وتُنفَّذ بشكل متزامن ومستقل.

#### مثال كامل

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/usr/local/bin/notify",
        "args": ["--channel", "ops", "--title", "Agent Started"],
        "timeout_ms": 3000
      }
    ],
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/log_latency.py"],
        "stdin_json": true,
        "timeout_ms": 2000
      }
    ],
    "tool_call": [
      {
        "command": "/opt/hooks/audit_tool_usage.sh",
        "env": {
          "LOG_DIR": "/var/log/prx/audit"
        },
        "timeout_ms": 5000
      }
    ],
    "error": [
      {
        "command": "curl",
        "args": [
          "-X", "POST",
          "-H", "Content-Type: application/json",
          "-d", "@-",
          "https://hooks.slack.com/services/T00/B00/xxxxx"
        ],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

### حقول إجراء Hook

يدعم كل كائن إجراء hook الحقول التالية:

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `command` | string | Yes | -- | مسار مطلق للملف التنفيذي أو اسم أمر موجود في PATH المنقّى |
| `args` | string[] | No | `[]` | المعاملات الممررة إلى الأمر |
| `env` | object | No | `{}` | متغيرات بيئة إضافية تُدمج في بيئة تنفيذ منقّاة |
| `cwd` | string | No | workspace dir | دليل العمل للعملية المُشغّلة |
| `timeout_ms` | number | No | `30000` | أقصى زمن تنفيذ بالميلي ثانية. تُقتل العملية (SIGKILL) عند تجاوز الحد |
| `stdin_json` | bool | No | `false` | عند `true` يُمرَّر payload JSON الكامل إلى العملية عبر stdin |

#### ملاحظات حول `command`

يخضع حقل `command` لتحقق أمني قبل التنفيذ. ويجب ألا يحتوي محارف shell الوصفية (`;`, `|`, `&`, `` ` ``, `$()`) إذ تُرفض لمنع حقن shell. إذا احتجت ميزات shell، ضعها داخل ملف script واجعل `command` يشير إلى ذلك الملف.

تُحل المسارات النسبية مقابل دليل مساحة العمل. ومع ذلك يُنصح باستخدام المسارات المطلقة لثبات السلوك.

### تسليم Payload

تتلقى إجراءات hook الـ payload عبر ثلاث قنوات بالتزامن. يضمن هذا التكرار أن تتمكن scripts بأي لغة من الوصول للبيانات بالطريقة الأنسب.

#### 1. متغير البيئة (`ZERO_HOOK_PAYLOAD`)

تُضبط سلسلة JSON الخاصة بالـ payload في متغير البيئة `ZERO_HOOK_PAYLOAD`. وهذه أبسط طريقة وصول لسكربتات shell:

```bash
#!/bin/bash
# Read payload from environment variable
echo "$ZERO_HOOK_PAYLOAD" | jq '.payload.tool'
```

**حد الحجم**: 8 KB. إذا تجاوز الـ payload المُسلسل 8 KB، **لن يُضبط** متغير البيئة ويصبح payload متاحًا فقط عبر الملف المؤقت وقنوات stdin.

#### 2. ملف مؤقت (`ZERO_HOOK_PAYLOAD_FILE`)

يُكتب payload في ملف مؤقت، ويُضبط مسار الملف في متغير البيئة `ZERO_HOOK_PAYLOAD_FILE`. ويُحذف الملف المؤقت تلقائيًا بعد خروج عملية hook.

```python
import os, json

payload_file = os.environ["ZERO_HOOK_PAYLOAD_FILE"]
with open(payload_file) as f:
    data = json.load(f)
print(f"Tool: {data['payload']['tool']}, Success: {data['payload']['success']}")
```

لا يوجد حد حجم لهذه القناة، وهي الطريقة الموصى بها عندما يحتمل أن يكون payload كبيرًا (مثل `tool_call` مع مخرجات مطولة).

#### 3. الإدخال القياسي (stdin)

عندما يُضبط `stdin_json` إلى `true` في إجراء hook، يُمرَّر payload JSON إلى العملية عبر stdin. وهذا مفيد للأوامر التي تقرأ stdin أصلًا مثل `curl -d @-` أو `jq`.

```bash
#!/bin/bash
# Read from stdin (requires stdin_json: true in hook config)
read -r payload
echo "$payload" | jq -r '.payload.message'
```

### متغيرات البيئة

تتلقى كل عملية hook متغيرات البيئة التالية، إضافةً إلى `ZERO_HOOK_PAYLOAD` و`ZERO_HOOK_PAYLOAD_FILE`:

| Variable | Description | Example |
|----------|-------------|---------|
| `ZERO_HOOK_EVENT` | اسم الحدث الذي فعّل هذا hook | `tool_call` |
| `ZERO_HOOK_SESSION` | معرّف الجلسة الحالي | `sess_abc123` |
| `ZERO_HOOK_TIMESTAMP` | طابع زمني ISO 8601 للحدث | `2026-03-21T08:15:30.123Z` |
| `ZERO_HOOK_PAYLOAD` | payload الكامل كسلسلة JSON (يُحذف إذا >8 KB) | `{"event":"tool_call",...}` |
| `ZERO_HOOK_PAYLOAD_FILE` | مسار ملف مؤقت يحتوي payload | `/tmp/prx-hook-a1b2c3.json` |

تُمنقّى بيئة التنفيذ **sanitized** قبل بدء عملية hook. وتُزال متغيرات البيئة الحساسة والخطرة (انظر [Security](#security) أدناه)، ولا تتاح إلا المتغيرات المذكورة أعلاه مع أي تجاوزات `env` من إجراء hook.

### WASM Plugin Hooks

يمكن لإضافات WASM الاشتراك في أحداث hook عبر تصدير الدالة `on-event` المعرفة في واجهة PRX WIT (WebAssembly Interface Types).

#### واجهة WIT

```wit
interface hooks {
    /// Called when a subscribed event fires.
    /// Returns Ok(()) on success, Err(message) on failure.
    on-event: func(event: string, payload-json: string) -> result<_, string>;
}
```

معامل `event` هو اسم الحدث (مثلًا `"tool_call"`)، و`payload-json` هو payload الكامل مُسلسلًا كسلسلة JSON، ومطابق لما تستلمه shell hooks.

#### أنماط الاشتراك بالأحداث

تصرّح الإضافات بالأحداث المراد استقبالها داخل manifest `plugin.toml` باستخدام مطابقة الأنماط:

| Pattern | Matches | Example |
|---------|---------|---------|
| Exact match | حدث محدد واحد | `"tool_call"` |
| Wildcard suffix | كل الأحداث المطابقة لبادئة | `"prx.lifecycle.*"` |
| Universal | كل الأحداث | `"*"` |

#### مثال Plugin Manifest

```toml
[plugin]
name = "audit-logger"
version = "0.1.0"
description = "Logs all lifecycle events to an audit trail"

[[capabilities]]
type = "hook"
events = ["agent_start", "agent_end", "error"]

[[capabilities]]
type = "hook"
events = ["prx.lifecycle.*"]
```

يمكن لإضافة واحدة التصريح بعدة كتل `[[capabilities]]` بأنماط أحداث مختلفة. ويحدد اتحاد كل الأحداث المطابقة مجموعة الأحداث التي تستلمها الإضافة.

#### نموذج التنفيذ

تعمل WASM plugin hooks داخل sandbox الخاص بـ WASM مع نفس حدود الموارد لباقي وظائف الإضافات. وتخضع إلى:

- **حد الذاكرة**: محدد في إعدادات موارد الإضافة (الافتراضي 64 MB)
- **مهلة التنفيذ**: نفس `timeout_ms` الخاص بـ shell hooks (الافتراضي 30 ثانية)
- **بدون وصول لنظام الملفات**: إلا إذا مُنح صراحة عبر قدرات WASI
- **بدون وصول للشبكة**: إلا إذا مُنح صراحة عبر capability flags

إذا أعاد WASM hook القيمة `Err(message)`، يُسجّل الخطأ لكنه لا يؤثر على حلقة الوكيل. فالـ hooks دائمًا fire-and-forget.

### تكامل Event Bus

يُنشر كل حدث hook تلقائيًا إلى ناقل الأحداث الداخلي على الموضوع `prx.lifecycle.<event>`. يحدث ذلك سواء وُجدت shell hooks أو WASM hooks أم لا.

#### صيغة الموضوع

```
prx.lifecycle.agent_start
prx.lifecycle.agent_end
prx.lifecycle.llm_request
prx.lifecycle.llm_response
prx.lifecycle.tool_call_start
prx.lifecycle.tool_call
prx.lifecycle.turn_complete
prx.lifecycle.error
```

#### أنواع الاشتراك

يمكن للمكونات الداخلية والإضافات الاشتراك في مواضيع event bus باستخدام ثلاثة أنماط:

- **Exact**: `prx.lifecycle.tool_call` -- يستقبل أحداث `tool_call` فقط
- **Wildcard**: `prx.lifecycle.*` -- يستقبل جميع أحداث دورة الحياة
- **Hierarchical**: `prx.*` -- يستقبل كل أحداث نطاق PRX (lifecycle, metrics, ...)

#### حدود Payload

| Constraint | Value |
|------------|-------|
| Maximum payload size | 64 KB |
| Maximum recursion depth | 8 levels |
| Dispatch model | Fire-and-forget (async) |
| Delivery guarantee | At-most-once |

إذا أدى حدث hook إلى تفعيل حدث hook آخر (مثلًا script hook يستدعي أداة تنتج `tool_call`)، يزيد عداد التكرار. وعند عمق 8 مستويات، يتم إسقاط أي أحداث إضافية بصمت لمنع الحلقات اللانهائية.

### HTTP API

يمكن إدارة Hooks برمجيًا عبر HTTP API. جميع المسارات تتطلب مصادقة وتُرجع استجابات JSON.

#### عرض كل Hooks

```
GET /api/hooks
```

Response:

```json
{
  "hooks": [
    {
      "id": "hook_01",
      "event": "error",
      "action": {
        "command": "/opt/hooks/notify_error.sh",
        "args": [],
        "timeout_ms": 5000,
        "stdin_json": false
      },
      "enabled": true,
      "created_at": "2026-03-20T10:00:00Z",
      "updated_at": "2026-03-20T10:00:00Z"
    }
  ]
}
```

#### إنشاء Hook

```
POST /api/hooks
Content-Type: application/json

{
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency.py"],
    "stdin_json": true,
    "timeout_ms": 3000
  },
  "enabled": true
}
```

Response (201 Created):

```json
{
  "id": "hook_02",
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency.py"],
    "stdin_json": true,
    "timeout_ms": 3000
  },
  "enabled": true,
  "created_at": "2026-03-21T08:00:00Z",
  "updated_at": "2026-03-21T08:00:00Z"
}
```

#### تحديث Hook

```
PUT /api/hooks/hook_02
Content-Type: application/json

{
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency_v2.py"],
    "stdin_json": true,
    "timeout_ms": 5000
  },
  "enabled": true
}
```

Response (200 OK): يعيد كائن hook بعد التحديث.

#### حذف Hook

```
DELETE /api/hooks/hook_02
```

Response (204 No Content): جسم فارغ عند النجاح.

#### تبديل حالة Hook

```
PATCH /api/hooks/hook_01/toggle
```

Response (200 OK):

```json
{
  "id": "hook_01",
  "enabled": false
}
```

هذا المسار يبدّل قيمة `enabled`. وتبقى hooks المعطلة موجودة في الإعداد لكنها لا تُنفّذ عند تفعيل الحدث.

### الأمان

يخضع تنفيذ hooks لعدة إجراءات أمان لمنع تصعيد الصلاحيات، وتسريب البيانات، وهجمات حجب الخدمة.

#### متغيرات بيئة محظورة

تُزال متغيرات البيئة التالية من بيئة تنفيذ hook ولا يمكن تجاوزها عبر حقل `env` في إجراءات hook:

| Variable | Reason |
|----------|--------|
| `LD_PRELOAD` | متجه هجوم لحقن المكتبات |
| `LD_LIBRARY_PATH` | التلاعب بمسار البحث عن المكتبات |
| `DYLD_INSERT_LIBRARIES` | حقن مكتبات في macOS |
| `DYLD_LIBRARY_PATH` | التلاعب بمسار المكتبات في macOS |
| `PATH` | منع اختطاف PATH؛ يتم توفير PATH آمن ومصغّر |
| `HOME` | منع انتحال دليل المنزل |

#### التحقق من المدخلات

- **رفض null byte**: أي `command` أو `args` أو مفتاح `env` أو قيمة `env` تحتوي null byte (`\0`) تُرفض. هذا يمنع هجمات حقن null byte التي قد تقطع السلاسل على مستوى نظام التشغيل.
- **رفض محارف shell الوصفية**: يجب ألا يحتوي حقل `command` على `;`, `|`, `&`, `` ` ``, `$(` أو غيرها من محارف shell الوصفية. هذا يمنع حقن shell حتى لو مُرّر الأمر بالخطأ عبر shell.
- **اجتياز المسار**: يُتحقق من حقل `cwd` لضمان عدم الخروج من دليل مساحة العمل عبر مكونات `..`.

#### فرض المهلة

كل عملية hook تخضع لـ `timeout_ms` المُعدّة (الافتراضي 30 ثانية). إذا تجاوزت العملية هذا الحد:

1. يُرسل `SIGTERM` إلى العملية
2. بعد مهلة سماح 5 ثوانٍ، يُرسل `SIGKILL`
3. يُوسم hook كمنتهي مهلة في المقاييس الداخلية
4. **لا** تتأثر حلقة الوكيل

#### عزل الموارد

ترث عمليات hook نفس قيود cgroup وnamespace الخاصة بتنفيذ أداة shell عند تفعيل واجهة sandbox خلفية. وفي وضع Docker sandbox، تعمل hooks داخل حاوية منفصلة وبدون وصول للشبكة افتراضيًا.

### أمثلة

#### Hook لتسجيل التدقيق

تسجيل كل استدعاء أداة في ملف لتدقيق الامتثال:

```json
{
  "hooks": {
    "tool_call": [
      {
        "command": "/opt/hooks/audit_log.sh",
        "env": {
          "AUDIT_LOG": "/var/log/prx/tool_audit.jsonl"
        },
        "timeout_ms": 2000
      }
    ]
  }
}
```

`/opt/hooks/audit_log.sh`:

```bash
#!/bin/bash
echo "$ZERO_HOOK_PAYLOAD" >> "$AUDIT_LOG"
```

#### Hook لإشعارات الأخطاء

إرسال أحداث الخطأ إلى قناة Slack:

```json
{
  "hooks": {
    "error": [
      {
        "command": "curl",
        "args": [
          "-s", "-X", "POST",
          "-H", "Content-Type: application/json",
          "-d", "@-",
          "https://hooks.slack.com/services/T00/B00/xxxxx"
        ],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

#### Hook لمقاييس زمن استجابة LLM

تتبع أزمنة استجابة LLM للوحات المراقبة:

```json
{
  "hooks": {
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/metrics.py"],
        "stdin_json": true,
        "timeout_ms": 3000
      }
    ]
  }
}
```

`/opt/hooks/metrics.py`:

```python
import sys, json

data = json.load(sys.stdin)
payload = data["payload"]
provider = payload["provider"]
model = payload["model"]
duration = payload["duration_ms"]
success = payload["success"]

# Push to StatsD, Prometheus pushgateway, or any metrics backend
print(f"prx.llm.duration,provider={provider},model={model} {duration}")
print(f"prx.llm.success,provider={provider},model={model} {1 if success else 0}")
```

#### تتبع دورة حياة الجلسة

تتبع بداية ونهاية جلسات الوكيل لتحليلات الاستخدام:

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/opt/hooks/session_tracker.sh",
        "args": ["start"],
        "timeout_ms": 2000
      }
    ],
    "agent_end": [
      {
        "command": "/opt/hooks/session_tracker.sh",
        "args": ["end"],
        "timeout_ms": 2000
      }
    ]
  }
}
```

### مرتبط

- [Shell Execution](/ar/prx/tools/#shell) -- أداة shell التي تُغلّفها hooks غالبًا
- [MCP Integration](#mcp) -- بروتوكول أدوات خارجي يُنتج أحداث `tool_call`
- [Plugins](/ar/prx/plugins/) -- نظام إضافات WASM بما في ذلك قدرات hooks
- [Observability](/ar/prx/observability/) -- المقاييس والتتبع المكملان لـ hooks
- [Security](/ar/prx/security/) -- sandbox ومحرك السياسات اللذان يحكمان تنفيذ hooks
