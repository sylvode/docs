---
title: نظرة عامة على الأدوات
description: يوفر PRX أكثر من 46 أداة مدمجة منظّمة ضمن 12 فئة. الأدوات هي قدرات يمكن للوكيل استدعاؤها أثناء حلقات العمل للتفاعل مع نظام التشغيل والشبكة والذاكرة والخدمات الخارجية.
---
# نظرة عامة على الأدوات

الأدوات هي القدرات التي يستطيع وكيل PRX استدعاءها أثناء حلقة الاستدلال. عندما يقرر LLM أنه يحتاج تنفيذ إجراء، مثل تشغيل أمر أو قراءة ملف أو البحث في الويب أو تخزين ذاكرة، فإنه يستدعي أداة بالاسم مع معاملات JSON منظّمة. ينفذ PRX الأداة، ويطبق سياسات الأمان، ثم يعيد النتيجة إلى LLM للخطوة التالية.

يأتي PRX مع **46+ أداة مدمجة** ضمن 12 فئة، من إدخال/إخراج الملفات الأساسي إلى أتمتة المتصفح وتفويض المهام متعددة الوكلاء وتكامل بروتوكول MCP.

## معمارية الأدوات

كل أداة تطبق trait باسم `Tool`:

```rust
#[async_trait]
pub trait Tool: Send + Sync {
    fn name(&self) -> &str;
    fn description(&self) -> &str;
    fn parameters_schema(&self) -> serde_json::Value;
    async fn execute(&self, args: serde_json::Value) -> Result<ToolResult>;
}
```

كل أداة توفّر JSON Schema لمعلماتها، ويُرسل هذا المخطط إلى LLM كتعريف دالة. ينشئ LLM استدعاءات منظّمة، ويتحقق PRX من صحة المعاملات مقابل المخطط قبل التنفيذ.

## سجل الأدوات: `default_tools()` مقابل `all_tools()`

يستخدم PRX نظام تسجيل بطبقتين:

### `default_tools()` -- النواة الدنيا (3 أدوات)

مجموعة الأدوات الدنيا للوكلاء الخفيفين أو المقيّدين. متاحة دائمًا دون إعداد إضافي:

| الأداة | الوصف |
|------|-------------|
| `shell` | تنفيذ أوامر shell داخل sandbox |
| `file_read` | قراءة محتوى الملفات (مع مراعاة ACL) |
| `file_write` | كتابة المحتوى إلى الملفات |

### `all_tools()` -- السجل الكامل (46+ أداة)

مجموعة الأدوات الكاملة المبنية حسب إعدادك. تُسجّل الأدوات بشكل شرطي بناءً على الميزات المفعّلة:

- **تُسجّل دائمًا**: الأدوات الأساسية، الذاكرة، cron، الجدولة، git، الرؤية، nodes، pushover، canvas، proxy config، schema.
- **تُسجّل بشروط**: browser (يتطلب `browser.enabled`) وHTTP requests (يتطلب `http_request.enabled`) وweb search (يتطلب `web_search.enabled`) وweb fetch (يتطلب `web_search.fetch_enabled` + `browser.allowed_domains`) وMCP (يتطلب `mcp.enabled`) وComposio (يتطلب API key) و`delegate`/`agents_list` (يتطلب تعريفات وكلاء).

## مرجع الفئات

### Core (3 أدوات) -- متاحة دائمًا

أدوات الأساس الموجودة في `default_tools()` و`all_tools()`.

| الأداة | الوصف |
|------|-------------|
| `shell` | تنفيذ أوامر shell بعزل sandbox قابل للتهيئة (Landlock/Firejail/Bubblewrap/Docker) مع مهلة 60 ثانية وحد إخراج 1MB وتنقية للبيئة. |
| `file_read` | قراءة الملفات مع التحقق من المسار. عند تفعيل ACL للذاكرة يتم حظر ملفات markdown الخاصة بالذاكرة. |
| `file_write` | كتابة المحتوى إلى الملفات مع تطبيق فحوص سياسة الأمان. |

### Memory (5 أدوات)

عمليات الذاكرة طويلة الأمد لتخزين معرفة الوكيل واسترجاعها وإدارتها.

| الأداة | الوصف |
|------|-------------|
| `memory_store` | تخزين حقائق أو تفضيلات أو ملاحظات في الذاكرة طويلة الأمد. يدعم `core` و`daily` و`conversation` أو فئات مخصصة. |
| `memory_forget` | حذف إدخالات محددة من الذاكرة طويلة الأمد. |
| `memory_get` | استرجاع إدخال ذاكرة محدد بالمفتاح (مع مراعاة ACL عند التفعيل). |
| `memory_recall` | استرجاع ذكريات بالكلمات المفتاحية أو التشابه الدلالي. تُعطل عند تفعيل ACL للذاكرة. |
| `memory_search` | بحث نصي ومتجهي عبر إدخالات الذاكرة (مع مراعاة ACL عند التفعيل). |

### Cron / Scheduling (9 أدوات)

أتمتة المهام الزمنية ومحرك جدولة Xin.

| الأداة | الوصف |
|------|-------------|
| `cron` | نقطة دخول cron القديمة لإنشاء وإدارة المهام المجدولة. |
| `cron_add` | إضافة وظيفة cron جديدة بتعبير cron وأمر ووصف اختياري. |
| `cron_list` | عرض جميع وظائف cron المسجلة مع الجداول والحالة. |
| `cron_remove` | حذف وظيفة cron عبر المعرف. |
| `cron_update` | تحديث جدول وظيفة cron أو أمرها أو إعداداتها. |
| `cron_run` | تشغيل وظيفة cron يدويًا فورًا. |
| `cron_runs` | عرض سجل التنفيذ والـ logs الخاصة بتشغيلات cron. |
| `schedule` | جدولة مهمة لمرة واحدة أو متكررة بتعابير زمنية بلغة طبيعية. |
| `xin` | محرك جدولة Xin لجدولة متقدمة بسلاسل اعتماد وتنفيذ شرطي. |

### Browser / Vision (5 أدوات)

أتمتة الويب ومعالجة الصور. أدوات المتصفح تتطلب `[browser] enabled = true`.

| الأداة | الوصف |
|------|-------------|
| `browser` | أتمتة متصفح كاملة مع backends قابلة للتبديل (agent-browser CLI وRust-native وcomputer-use sidecar). |
| `browser_open` | فتح URL في المتصفح بشكل بسيط مع تقييد النطاق عبر `browser.allowed_domains`. |
| `screenshot` | التقاط لقطات شاشة للشاشة الحالية أو نوافذ محددة. |
| `image` | معالجة وتحويل الصور (تغيير الحجم، القص، تحويل الصيغ). |
| `image_info` | استخراج بيانات metadata وأبعاد ملفات الصور. |

### Network (4 أدوات)

طلبات HTTP، والبحث في الويب، وجلب صفحات الويب، وتكامل بروتوكول MCP.

| الأداة | الوصف |
|------|-------------|
| `http_request` | تنفيذ طلبات HTTP إلى APIs. الوصول مرفوض افتراضيًا إلا للنطاقات ضمن `allowed_domains`. |
| `web_search_tool` | البحث في الويب عبر DuckDuckGo (مجاني) أو Brave Search (يتطلب API key). |
| `web_fetch` | جلب واستخراج محتوى صفحات الويب. يتطلب `web_search.fetch_enabled` و`browser.allowed_domains`. |
| `mcp` | عميل Model Context Protocol للاتصال بخوادم MCP الخارجية واستدعاء أدواتها مع دعم `mcp.json` المحلي. |

### Messaging (2 أدوات)

إرسال الرسائل عبر قنوات التواصل.

| الأداة | الوصف |
|------|-------------|
| `message_send` | إرسال رسالة (نص/وسائط/صوت) إلى قناة ومُستلم مهيأين مع توجيه تلقائي للقناة النشطة. |
| `gateway` | وصول منخفض المستوى لإرسال رسائل خام عبر Axum HTTP/WebSocket gateway. |

### Sessions / Agents (8 أدوات)

تنسيق متعدد الوكلاء: إنشاء وكلاء فرعيين، تفويض المهام، وإدارة الجلسات المتزامنة.

| الأداة | الوصف |
|------|-------------|
| `sessions_spawn` | إنشاء وكيل فرعي async يعمل في الخلفية ويعيد run ID فورًا مع إعلان النتيجة عند الاكتمال. |
| `sessions_send` | إرسال رسالة إلى جلسة وكيل فرعي قيد التشغيل. |
| `sessions_list` | عرض الجلسات النشطة مع الحالة. |
| `sessions_history` | عرض سجل المحادثة لتشغيل وكيل فرعي. |
| `session_status` | فحص حالة جلسة محددة. |
| `subagents` | إدارة مجموعة الوكلاء الفرعيين (عرض، إيقاف، فحص). |
| `agents_list` | عرض وكلاء التفويض المعرّفين بنماذجهم وقدراتهم (يُسجل عند تعريف الوكلاء). |
| `delegate` | تفويض مهمة إلى وكيل مسمى بمزوّد/نموذج/مجموعة أدوات خاصة. |

### Remote Devices (2 أدوات)

التفاعل مع العقد البعيدة والإشعارات الدفعية.

| الأداة | الوصف |
|------|-------------|
| `nodes` | إدارة والتواصل مع عقد PRX البعيدة ضمن نشر موزع. |
| `pushover` | إرسال إشعارات Push عبر خدمة Pushover. |

### Git (1 أداة)

عمليات التحكم في الإصدارات.

| الأداة | الوصف |
|------|-------------|
| `git_operations` | تنفيذ عمليات Git (status/diff/commit/push/pull/log/branch) على مستودع مساحة العمل. |

### Config (2 أدوات)

إدارة الإعداد وقت التشغيل.

| الأداة | الوصف |
|------|-------------|
| `config_reload` | إعادة تحميل إعداد PRX مباشرةً دون إعادة تشغيل العملية. |
| `proxy_config` | عرض وتعديل إعدادات الشبكة/الوكيل أثناء التشغيل. |

### Third-party Integration (1 أداة)

تكاملات منصات خارجية.

| الأداة | الوصف |
|------|-------------|
| `composio` | الاتصال بأكثر من 250 تطبيقًا عبر منصة Composio (يتطلب API key). |

### Rendering (2 أدوات)

توليد المحتوى وتنسيق الإخراج.

| الأداة | الوصف |
|------|-------------|
| `canvas` | عرض محتوى منظم (جداول، مخططات، رسوم) للإخراج المرئي. |
| `tts` | تحويل النص إلى رسالة صوتية وإرسالها للمحادثة الحالية مع توليد MP3 والتحويل لـ M4A والتسليم تلقائيًا. |

### Admin (1 أداة)

أدوات داخلية للمخططات والتشخيص.

| الأداة | الوصف |
|------|-------------|
| `schema` | تنظيف وتطبيع JSON Schema لتوافق مزودي LLM عبر حل `$ref` وتبسيط unions وإزالة الكلمات غير المدعومة. |

## مصفوفة الأدوات الكاملة

| Tool | Category | Default | Condition |
|------|----------|---------|-----------|
| `shell` | Core | نعم | دائمًا |
| `file_read` | Core | نعم | دائمًا |
| `file_write` | Core | نعم | دائمًا |
| `memory_store` | Memory | -- | `all_tools()` |
| `memory_forget` | Memory | -- | `all_tools()` |
| `memory_get` | Memory | -- | `all_tools()` |
| `memory_recall` | Memory | -- | `all_tools()`، ومعطلة عند `memory.acl_enabled = true` |
| `memory_search` | Memory | -- | `all_tools()` |
| `cron` | Cron | -- | `all_tools()` |
| `cron_add` | Cron | -- | `all_tools()` |
| `cron_list` | Cron | -- | `all_tools()` |
| `cron_remove` | Cron | -- | `all_tools()` |
| `cron_update` | Cron | -- | `all_tools()` |
| `cron_run` | Cron | -- | `all_tools()` |
| `cron_runs` | Cron | -- | `all_tools()` |
| `schedule` | Scheduling | -- | `all_tools()` |
| `xin` | Scheduling | -- | `all_tools()` |
| `browser` | Browser | -- | `browser.enabled = true` |
| `browser_open` | Browser | -- | `browser.enabled = true` |
| `screenshot` | Vision | -- | `all_tools()` |
| `image` | Vision | -- | `all_tools()` (ضمنيًا عبر ImageTool) |
| `image_info` | Vision | -- | `all_tools()` |
| `http_request` | Network | -- | `http_request.enabled = true` |
| `web_search_tool` | Network | -- | `web_search.enabled = true` |
| `web_fetch` | Network | -- | `web_search.fetch_enabled = true` + `browser.allowed_domains` |
| `mcp` | Network | -- | `mcp.enabled = true` + تعريف الخوادم |
| `message_send` | Messaging | -- | قناة نشطة (تسجيل على مستوى gateway) |
| `gateway` | Messaging | -- | `all_tools()` |
| `sessions_spawn` | Sessions | -- | `all_tools()` |
| `sessions_send` | Sessions | -- | `all_tools()` |
| `sessions_list` | Sessions | -- | `all_tools()` |
| `sessions_history` | Sessions | -- | `all_tools()` |
| `session_status` | Sessions | -- | `all_tools()` |
| `subagents` | Sessions | -- | `all_tools()` |
| `agents_list` | Agents | -- | تعريف أقسام `[agents.*]` |
| `delegate` | Agents | -- | تعريف أقسام `[agents.*]` |
| `nodes` | Remote | -- | `all_tools()` |
| `pushover` | Remote | -- | `all_tools()` |
| `git_operations` | Git | -- | `all_tools()` |
| `config_reload` | Config | -- | `all_tools()` |
| `proxy_config` | Config | -- | `all_tools()` |
| `composio` | Third-party | -- | ضبط `composio.api_key` |
| `canvas` | Rendering | -- | `all_tools()` |
| `tts` | Rendering | -- | قناة نشطة (تسجيل على مستوى gateway) |
| `schema` | Admin | -- | داخلي (وحدة تطبيع schema) |

## تفعيل وتعطيل الأدوات

### أدوات مفعّلة بالميزات

كثير من الأدوات تُفعّل عبر أقسام الإعداد المقابلة. أضف التالي إلى `config.toml`:

```toml
# ── Browser tools ──────────────────────────────────────────────
[browser]
enabled = true
allowed_domains = ["github.com", "stackoverflow.com", "*.sylvode.org"]
backend = "agent_browser"   # "agent_browser" | "rust_native" | "computer_use"

# ── HTTP request tool ─────────────────────────────────────────
[http_request]
enabled = true
allowed_domains = ["api.github.com", "api.openai.com"]
max_response_size = 1000000  # 1MB
timeout_secs = 30

# ── Web search tool ───────────────────────────────────────────
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo" (free) or "brave" (requires API key)
# brave_api_key = "..."
max_results = 5
timeout_secs = 10

# Also enable web_fetch for page content extraction:
fetch_enabled = true
fetch_max_chars = 50000

# ── Composio integration ──────────────────────────────────────
[composio]
enabled = true
api_key = "your-composio-key"
entity_id = "default"
```

### مسار سياسة الأدوات

لتحكم دقيق، استخدم قسم `[security.tool_policy]` للسماح أو المنع أو الإشراف على أدوات منفردة أو مجموعات:

```toml
[security.tool_policy]
# Default policy: "allow", "deny", or "supervised"
default = "allow"

# Group-level policies
[security.tool_policy.groups]
sessions = "allow"
automation = "allow"
hardware = "deny"

# Per-tool overrides (highest priority)
[security.tool_policy.tools]
shell = "supervised"     # Requires approval before execution
gateway = "allow"
composio = "deny"        # Disable Composio even if API key is set
```

ترتيب حل السياسات (من الأعلى أولوية):

1. سياسة الأداة المفردة (`security.tool_policy.tools.<name>`)
2. سياسة المجموعة (`security.tool_policy.groups.<group>`)
3. السياسة الافتراضية (`security.tool_policy.default`)

### تقييد أدوات وكلاء التفويض

عند إعداد وكلاء التفويض، يمكن تقييد الأدوات التي يسمح لهم بالوصول إليها:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]
```

## تكامل أداة MCP

ينفذ PRX عميل Model Context Protocol (MCP)، مما يسمح له بالاتصال بخوادم MCP خارجية وإتاحة أدواتها للوكيل.

### الإعداد

عرّف خوادم MCP داخل `config.toml`:

```toml
[mcp]
enabled = true

[mcp.servers.filesystem]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
transport = "stdio"

[mcp.servers.github]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
transport = "stdio"
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_..." }

[mcp.servers.remote-api]
url = "https://mcp.example.com/sse"
transport = "streamable_http"
```

### ملف `mcp.json` المحلي

يمكن لـ PRX أيضًا اكتشاف خوادم MCP من ملف `mcp.json` محلي في مساحة العمل، بنفس صيغة VS Code وClaude Desktop:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["./my-mcp-server/index.js"],
      "env": { "API_KEY": "..." }
    }
  }
}
```

الأوامر داخل `mcp.json` مقيّدة بقائمة بيضاء من launchers الآمنة: `npx`, `node`, `python`, `python3`, `uvx`, `uv`, `deno`, `bun`, `docker`, `cargo`, `go`, `ruby`, `php`, `dotnet`, `java`.

### اكتشاف الأدوات ديناميكيًا

تُكتشف أدوات MCP وقت التشغيل عبر method البروتوكول `tools/list`. يتم وضع namespace لأدوات كل خادم MCP وإتاحتها لـ LLM كدوال قابلة للاستدعاء. تدعم أداة `mcp` hook باسم `refresh()` لإعادة الاكتشاف قبل كل دور للوكيل.

تُزال تلقائيًا متغيرات البيئة الخطرة (`LD_PRELOAD` و`DYLD_INSERT_LIBRARIES` و`NODE_OPTIONS` و`PYTHONPATH` وغيرها) من عمليات خادم MCP.

## الأمان: العزل و ACL

### عزل الأدوات

أداة `shell` تنفذ الأوامر داخل sandbox قابل للتهيئة. يدعم PRX أربعة backends للعزل بالإضافة إلى وضع no-op:

```toml
[security.sandbox]
enabled = true           # None = auto-detect, true/false = explicit
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# Custom Firejail arguments (when backend = "firejail")
firejail_args = ["--net=none", "--noroot"]
```

| Backend | Platform | Isolation Level | Notes |
|---------|----------|-----------------|-------|
| Landlock | Linux (kernel LSM) | Filesystem | مدمج في النواة دون تبعيات إضافية |
| Firejail | Linux | Full (network, filesystem, PID) | مساحة مستخدم ومتوافر على نطاق واسع |
| Bubblewrap | Linux, macOS | Namespace-based | user namespaces وخفيف |
| Docker | Any | Container | عزل كامل بالحاويات |
| None | Any | Application-layer only | بدون عزل على مستوى نظام التشغيل |

وضع الاكتشاف التلقائي (`backend = "auto"`) يفحص backends بالترتيب: Landlock ثم Firejail ثم Bubblewrap ثم Docker ثم يرجع إلى None مع تحذير.

### تنقية بيئة shell

أداة `shell` تمرر قائمة بيضاء محددة من متغيرات البيئة فقط: `PATH` و`HOME` و`TERM` و`LANG` و`LC_ALL` و`LC_CTYPE` و`USER` و`SHELL` و`TMPDIR`. لا تُكشف مفاتيح API أو الرموز أو الأسرار.

### Memory ACL

عند `memory.acl_enabled = true` يطبق التحكم في الوصول على عمليات الذاكرة:

- `file_read` يمنع الوصول إلى ملفات markdown الخاصة بالذاكرة.
- `memory_recall` تُعطّل بالكامل (تزال من سجل الأدوات).
- `memory_get` و`memory_search` يفرضان قيود وصول لكل principal.

### سياسة الأمان

يمر كل استدعاء أداة عبر طبقة `SecurityPolicy` قبل التنفيذ. يستطيع محرك السياسة:

- حظر العمليات حسب قواعد سياسة الأدوات.
- طلب موافقة المشرف للأدوات في وضع `supervised`.
- تدقيق كل استدعاءات الأدوات.
- فرض حدود المعدل والموارد.

```toml
[security.resources]
max_memory_mb = 512
max_cpu_percent = 80
max_open_files = 256
```

## التوسعة: كتابة أدوات مخصصة

لإضافة أداة جديدة:

1. أنشئ وحدة جديدة في `src/tools/` تطبق trait `Tool`.
2. سجّلها في `all_tools_with_runtime_ext()` داخل `src/tools/mod.rs`.
3. أضف إدخالات `pub mod` و`pub use` في `mod.rs`.

مثال:

```rust
use super::traits::{Tool, ToolResult};
use async_trait::async_trait;
use serde_json::json;

pub struct MyTool { /* ... */ }

#[async_trait]
impl Tool for MyTool {
    fn name(&self) -> &str { "my_tool" }

    fn description(&self) -> &str {
        "Does something useful."
    }

    fn parameters_schema(&self) -> serde_json::Value {
        json!({
            "type": "object",
            "properties": {
                "input": { "type": "string", "description": "The input value" }
            },
            "required": ["input"]
        })
    }

    async fn execute(&self, args: serde_json::Value) -> anyhow::Result<ToolResult> {
        let input = args["input"].as_str().unwrap_or_default();
        Ok(ToolResult {
            success: true,
            output: format!("Processed: {input}"),
            error: None,
        })
    }
}
```

راجع القسم 7.3 في `AGENTS.md` لخطوات التغيير الكاملة.

---

## تنفيذ Shell {#shell}

تُعد أداة `shell` واحدة من الأدوات الأساسية الثلاث في PRX، ومتاحة في سجلي `default_tools()` و`all_tools()`. وهي توفّر تنفيذ أوامر على مستوى نظام التشغيل داخل sandbox قابل للتهيئة، بحيث تعمل الأوامر التي يطلقها الوكيل ضمن عزل صارم وحدود زمنية وقيود على حجم الإخراج.

عندما يقرر LLM أنه يحتاج إلى تنفيذ أمر shell، مثل تثبيت حزمة أو بناء كود أو الاستعلام عن حالة النظام أو تشغيل سكربت، فإنه يستدعي أداة `shell` بسلسلة الأمر. يقوم PRX بتغليف التنفيذ ضمن backend العزل المُعد، ويفرض مهلة افتراضية 60 ثانية، ويحد الإخراج إلى 1 MB، ويزيل متغيرات البيئة الحساسة قبل تشغيل العملية الفرعية.

عادةً ما تكون أداة shell الأقوى والأكثر تقييدًا ضمن PRX. وهي الهدف الرئيسي لمحرك سياسة الأمان، ومعظم النشرات تضبطها كـ `supervised` لتتطلب موافقة بشرية قبل التنفيذ.

### الإعداد

أداة shell نفسها لا تملك قسم إعداد مستقلًا. سلوكها يُضبط عبر sandbox الأمان وحدود الموارد:

```toml
[security.sandbox]
enabled = true
backend = "auto"            # auto | landlock | firejail | bubblewrap | docker | none

[security.resources]
max_cpu_time_seconds = 60
max_memory_mb = 512
max_subprocesses = 10
```

لجعل shell في وضع `supervised` (طلب موافقة لكل استدعاء):

```toml
[security.tool_policy.tools]
shell = "supervised"
```

### Backends العزل

يدعم PRX خمسة backends للعزل. عندما `backend = "auto"` يفحص PRX الـ backends المتاحة حسب الأولوية التالية ويختار أول backend متوفر:

| Backend | المنصة | مستوى العزل | الكلفة | ملاحظات |
|---------|----------|----------------|----------|-------|
| **Landlock** | Linux (5.13+) | LSM لنظام الملفات | منخفضة جدًا | مدمج في النواة دون تبعيات إضافية، ويقيد مسارات الملفات على مستوى النواة. |
| **Firejail** | Linux | عزل كامل (شبكة، ملفات، PID) | منخفضة | sandbox مستخدم يدعم `--net=none` لعزل الشبكة وPID namespace وفلترة seccomp. |
| **Bubblewrap** | Linux, macOS | عزل مبني على namespaces | منخفضة | يستخدم user namespaces مع قوائم مسارات قابلة للكتابة/للقراءة فقط. |
| **Docker** | أي منصة | حاوية كاملة | مرتفعة | يشغّل الأوامر داخل حاوية مؤقتة. أعلى عزل وأعلى زمن تنفيذ. |
| **None** | أي منصة | طبقة التطبيق فقط | بلا كلفة | بدون عزل على مستوى النظام. يظل PRX يفرض المهلة وحد الإخراج، لكن العملية تملك وصولًا كاملًا للنظام. |

#### Landlock

Landlock هو Linux Security Module متاح من نواة 5.13+. يقيد الوصول إلى نظام الملفات على مستوى النواة دون الحاجة إلى صلاحيات root. يستخدمه PRX لتحديد المسارات التي يمكن لأمر shell القراءة والكتابة منها وإليها.

#### Firejail

يوفّر Firejail عزلًا شاملًا عبر Linux namespaces وseccomp. يمكن تمرير وسائط مخصصة عبر `firejail_args`:

```toml
[security.sandbox]
backend = "firejail"
firejail_args = ["--net=none", "--noroot", "--nosound", "--no3d"]
```

#### Bubblewrap

يستخدم Bubblewrap (`bwrap`) user namespaces لإنشاء بيئات عزل مصغّرة. وهو أخف من Firejail ويعمل في بعض إعدادات macOS:

```toml
[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp", "/home/user/workspace"]
readonly_paths = ["/usr", "/lib", "/bin"]
```

#### Docker

يوفّر Docker عزلًا كاملًا بالحاويات. كل أمر يعمل داخل حاوية جديدة اعتمادًا على الصورة المُعدّة:

```toml
[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"
```

### الاستخدام

يتم استدعاء أداة shell من قبل LLM أثناء الحلقات الوكيلية. في محادثات الوكيل يولّد LLM استدعاء أداة كالتالي:

```json
{
  "name": "shell",
  "arguments": {
    "command": "ls -la /home/user/project"
  }
}
```

من CLI يمكنك ملاحظة استدعاءات shell في مخرجات الوكيل. يُظهر استدعاء الأداة الأمر المُنفذ وbackend العزل المستخدم.

#### تدفق التنفيذ

1. يولّد LLM استدعاء `shell` مع معامل `command`.
2. يتحقق محرك سياسة الأمان مما إذا كان الاستدعاء مسموحًا أو مرفوضًا أو يحتاج إشرافًا.
3. عند الإشراف، يطلب PRX موافقة المستخدم قبل المتابعة.
4. يغلف backend العزل الأمر بطبقة العزل المناسبة.
5. تُنقّى متغيرات البيئة (انظر أدناه).
6. ينفّذ الأمر مع مهلة 60 ثانية.
7. يتم التقاط stdout وstderr مع قصهما إلى 1 MB عند الحاجة.
8. تُعاد النتيجة إلى LLM كـ `ToolResult` بحالة نجاح/فشل.

### المعاملات

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `command` | `string` | نعم | -- | أمر shell المراد تنفيذه. يُمرر إلى `/bin/sh -c` (أو ما يعادله). |

تعيد الأداة `ToolResult` يحتوي على:

| الحقل | النوع | الوصف |
|-------|------|-------------|
| `success` | `bool` | `true` إذا خرج الأمر بكود 0 |
| `output` | `string` | دمج stdout وstderr، مقصوص إلى 1 MB |
| `error` | `string?` | رسالة خطأ إذا فشل الأمر أو تجاوز المهلة |

### تنقية البيئة

تمرير متغيرات البيئة إلى العمليات الفرعية يقتصر على قائمة بيضاء صارمة. الهدف منع تسريب مفاتيح API أو الرموز السرية الموجودة في بيئة daemon.

**متغيرات البيئة المسموح بها:**

| المتغير | الغرض |
|----------|---------|
| `PATH` | مسار البحث عن الملفات التنفيذية |
| `HOME` | مجلد المستخدم |
| `TERM` | نوع الطرفية |
| `LANG` | لغة locale |
| `LC_ALL` | تجاوز locale |
| `LC_CTYPE` | locale لنوع المحارف |
| `USER` | اسم المستخدم الحالي |
| `SHELL` | مسار shell الافتراضي |
| `TMPDIR` | المجلد المؤقت |

كل المتغيرات الأخرى، بما فيها `API_KEY` و`AWS_SECRET_ACCESS_KEY` و`GITHUB_TOKEN` و`OPENAI_API_KEY` وأي متغيرات مخصصة، تُزال من بيئة العملية الفرعية. هذا حد أمان ثابت لا يمكن تجاوزه عبر الإعداد.

### حدود الموارد

| الحد | الافتراضي | قابل للضبط | الوصف |
|-------|---------|-------------|-------------|
| المهلة | 60 ثانية | `security.resources.max_cpu_time_seconds` | أقصى زمن فعلي لكل أمر |
| حجم الإخراج | 1 MB | -- | أقصى حجم مدمج لـ stdout + stderr |
| الذاكرة | 512 MB | `security.resources.max_memory_mb` | أقصى استهلاك ذاكرة لكل أمر |
| العمليات الفرعية | 10 | `security.resources.max_subprocesses` | أقصى عدد عمليات فرعية |

عندما يتجاوز الأمر المهلة، يرسل PRX إشارة SIGTERM ثم SIGKILL بعد فترة سماح. وتعرض نتيجة الأداة خطأ مهلة.

عند تجاوز الإخراج 1 MB يتم قصه مع إضافة ملاحظة تفيد بحدوث القص.

### الأمان

- **عزل sandbox**: الأوامر تعمل داخل backend العزل المهيأ لتقييد الوصول إلى الملفات والشبكة والعمليات.
- **تنقية البيئة**: تمرير 9 متغيرات بيئة فقط من القائمة البيضاء.
- **محرك السياسات**: كل استدعاء `shell` يمر عبر سياسة الأمان قبل التنفيذ.
- **سجل التدقيق**: جميع أوامر shell ونتائجها تسجّل في audit log عند `security.audit.enabled = true`.
- **وضع الإشراف**: يمكن وسم أداة shell بـ `supervised` لطلب موافقة صريحة قبل كل تنفيذ.
- **حدود الموارد**: حدود صارمة للمهلة والذاكرة وحجم الإخراج وعدد العمليات تمنع استنزاف الموارد.

#### تخفيف التهديدات

أداة shell هي المسار الأساسي لهجمات حقن المطالبات. إذا تمكّن مهاجم من التأثير على تفكير LLM (مثلًا عبر محتوى مستند خبيث)، فغالبًا سيحاول استخدام shell لتنفيذ أوامر. يخفف PRX هذا الخطر عبر:

1. **حصر داخل sandbox**: حتى مع تنفيذ أمر خبيث، يبقى ضمن وصول مقيد للملفات والشبكة.
2. **تجريد البيئة**: مفاتيح API والأسرار لا تُتاح للعملية الفرعية.
3. **وضع الإشراف**: يمكن للإنسان مراجعة كل أمر قبل التنفيذ.
4. **أثر تدقيقي**: جميع الأوامر مسجلة للمراجعة والتحليل الجنائي.

### مرتبط

- [Security Sandbox](/ar/prx/security/#sandbox) -- توثيق backends العزل بالتفصيل
- [Policy Engine](/ar/prx/security/policy-engine) -- قواعد التحكم في الوصول للأدوات
- [Configuration Reference](/ar/prx/config/reference) -- حقول `security.sandbox` و`security.resources`
- [نظرة عامة على الأدوات](/ar/prx/tools/) -- جميع الأدوات ونظام التسجيل

---

## عمليات الملفات {#file-operations}

يوفّر PRX أداتي عمليات ملفات أساسيتين: `file_read` و`file_write` ضمن مجموعة `default_tools()` الدنيا. هاتان الأداتان متاحتان دائمًا، ولا تتطلبان إعدادًا إضافيًا، وتمثلان أساس قدرة الوكيل على التفاعل مع نظام الملفات المحلي.

تخضع الأداتان لمحرك سياسات الأمان. ويضمن التحقق من المسار أن الوكيل لا يصل إلا إلى الملفات داخل الأدلة المسموح بها. وعند تفعيل ACL للذاكرة، تمنع `file_read` أيضًا الوصول إلى ملفات markdown الخاصة بالذاكرة لمنع تجاوز التحكم بالوصول عبر قراءة تخزين الذاكرة مباشرة.

وعلى عكس أداة `shell`، لا تُنشئ عمليات الملفات عمليات خارجية. إذ تُنفَّذ كعمليات Rust I/O مباشرة داخل عملية PRX، ما يجعلها أسرع وأسهل تدقيقًا من أوامر shell المكافئة مثل `cat` أو `echo >`.

### الإعداد

لا تمتلك عمليات الملفات قسم إعدادات مخصصًا. ويتحكم في سلوكها محرك سياسات الأمان وإعدادات ACL للذاكرة:

```toml
# Memory ACL affects file_read behavior
[memory]
acl_enabled = false    # When true, file_read blocks access to memory files

# Security policy can restrict file access paths
[security.tool_policy.tools]
file_read = "allow"    # "allow" | "deny" | "supervised"
file_write = "allow"

# Path-based policy rules
[[security.policy.rules]]
name = "allow-workspace-read"
action = "allow"
tools = ["file_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "allow-workspace-write"
action = "allow"
tools = ["file_write"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-paths"
action = "deny"
tools = ["file_read", "file_write"]
paths = ["/etc/shadow", "/root/**", "**/.ssh/**", "**/.env"]
```

### الاستخدام

#### file_read

تقرأ أداة `file_read` محتوى الملف وتعيده كسلسلة نصية. وهي الطريقة الأساسية التي يستخدمها الوكيل لفحص الملفات أثناء حلقة الاستدلال.

```json
{
  "name": "file_read",
  "arguments": {
    "path": "/home/user/project/src/main.rs"
  }
}
```

يستخدم الوكيل `file_read` عادةً من أجل:

- فحص الشيفرة المصدرية قبل إجراء تعديلات
- قراءة ملفات الإعداد لفهم حالة النظام
- التحقق من ملفات السجل للبحث عن رسائل الأخطاء
- مراجعة ملفات التوثيق أو README

#### file_write

تكتب أداة `file_write` محتوى في ملف، مع إنشائه إذا لم يكن موجودًا أو استبدال محتواه إن كان موجودًا.

```json
{
  "name": "file_write",
  "arguments": {
    "path": "/home/user/project/src/config.toml",
    "content": "[server]\nport = 8080\nhost = \"0.0.0.0\"\n"
  }
}
```

يستخدم الوكيل `file_write` عادةً من أجل:

- إنشاء ملفات مصدر جديدة أو ملفات إعداد
- تعديل الملفات الموجودة (بعد قراءتها بـ `file_read`)
- كتابة تقارير أو ملخصات مولّدة
- حفظ البيانات المعالجة على القرص

### المعاملات

#### معاملات file_read

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `path` | `string` | Yes | -- | مسار مطلق أو نسبي للملف المراد قراءته |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` إذا تمت قراءة الملف بنجاح |
| `output` | `string` | محتوى الملف كسلسلة UTF-8 |
| `error` | `string?` | رسالة خطأ إذا فشلت القراءة (الملف غير موجود، رفض صلاحية، حظر ACL، إلخ) |

#### معاملات file_write

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `path` | `string` | Yes | -- | مسار مطلق أو نسبي للملف المراد الكتابة إليه |
| `content` | `string` | Yes | -- | المحتوى المراد كتابته في الملف |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` إذا تمت كتابة الملف بنجاح |
| `output` | `string` | رسالة تأكيد (مثل: `"File written: /path/to/file"`) |
| `error` | `string?` | رسالة خطأ إذا فشلت الكتابة (رفض صلاحية، حظر مسار، إلخ) |

### التحقق من المسارات

تُجري الأداتان التحقق من المسار قبل تنفيذ عملية I/O:

1. **تطبيع المسار**: تُحل المسارات النسبية مقابل دليل العمل الحالي. وتُحل الروابط الرمزية لاكتشاف اجتياز المسار.
2. **فحص السياسة**: يُفحص المسار المحلول مقابل قواعد سياسة الأمان. إذا لم تسمح أي قاعدة بالمسار صراحة وكان الإجراء الافتراضي `deny`، تُحظر العملية.
3. **حظر مسارات خاصة**: بعض المسارات محظورة دائمًا بغض النظر عن السياسة:
   - `/proc/`, `/sys/` (واجهات نواة Linux)
   - ملفات الأجهزة في `/dev/` (باستثناء `/dev/null`, `/dev/urandom`)
   - ملفات تخزين الذاكرة عندما `memory.acl_enabled = true`

#### منع اجتياز المسار

تقوم الأدوات بحل الروابط الرمزية وتطبيع مكونات `..` قبل فحص السياسات. وهذا يمنع المهاجم من استخدام حيل الروابط الرمزية أو المسارات النسبية للهروب من الأدلة المسموح بها:

```
# These are all resolved and checked:
/home/user/workspace/../../../etc/passwd  →  /etc/passwd  →  DENIED
/home/user/workspace/link-to-etc          →  /etc/        →  DENIED (if symlink)
```

### تطبيق ACL للذاكرة

عند ضبط `memory.acl_enabled = true` في الإعدادات، تطبّق أداة `file_read` قيودًا إضافية:

- **حظر ملفات الذاكرة**: ترفض `file_read` قراءة ملفات markdown المخزنة في دليل الذاكرة (عادةً `~/.local/share/prx/memory/`). هذا يمنع الوكيل من تجاوز التحكم بالوصول إلى الذاكرة عبر قراءة ملفات التخزين الخام.
- **تعطيل memory_recall**: تُزال أداة `memory_recall` بالكامل من سجل الأدوات عند تفعيل ACL.
- **وصول موجّه فقط**: يجب على الوكيل استخدام `memory_get` أو `memory_search` مع فحوص ACL الصحيحة للوصول إلى محتوى الذاكرة.

```toml
[memory]
acl_enabled = true    # Activates file_read restrictions on memory paths
```

يضمن هذا الفصل أنه حتى لو عرف الوكيل الموقع الفعلي لملفات الذاكرة، فلن يتمكن من قراءتها خارج واجهة API المضبوطة للذاكرة.

### الأمان

#### التكامل مع محرك السياسات

تمر كل استدعاءات `file_read` و`file_write` عبر محرك سياسات الأمان قبل التنفيذ. ويقيّم محرك السياسات القواعد بالترتيب:

1. سياسة خاصة بالأداة (`security.tool_policy.tools.file_read`)
2. قواعد قائمة على المسار (`security.policy.rules` مع أنماط `paths` المطابقة)
3. الإجراء الافتراضي (`security.policy.default_action`)

#### سجلات التدقيق

عند تفعيل تسجيل التدقيق، تُسجَّل كل عملية ملفات مع:

- الطابع الزمني
- اسم الأداة (`file_read` أو `file_write`)
- مسار الملف بعد الحل
- حالة النجاح/الفشل
- سبب الخطأ (إذا تم الرفض أو الفشل)

```toml
[security.audit]
enabled = true
log_path = "audit.log"
```

#### حماية الملفات الحساسة

تحظر سياسة الأمان الافتراضية الوصول إلى مسارات حساسة شائعة:

- مفاتيح SSH (`~/.ssh/`)
- ملفات البيئة (`.env`, `.env.local`)
- بيانات اعتماد Git (`.git-credentials`)
- سجل shell (`.bash_history`, `.zsh_history`)
- ملفات كلمات مرور النظام (`/etc/shadow`)

يمكن تجاوز هذه الافتراضيات بقواعد سماح صريحة، لكن يُنصح بشدة بعدم ذلك في بيئات الإنتاج.

#### التعامل مع الملفات الثنائية

تقرأ أداة `file_read` الملفات كسلاسل UTF-8. وقد تنتج الملفات الثنائية مخرجات مشوهة أو أخطاء ترميز. ومن المتوقع أن يستخدم الوكيل أداة `shell` مع أوامر مناسبة (مثل `xxd`, `file`, `hexdump`) لفحص الملفات الثنائية.

### مرتبط

- [Shell Execution](#shell) -- أداة تنفيذ الأوامر (بديل لفحص الملفات الثنائية)
- [Memory Tools](#memory) -- وصول مضبوط إلى الذاكرة مع ACL
- [Policy Engine](/ar/prx/security/policy-engine) -- قواعد التحكم بالوصول المعتمدة على المسار
- [Configuration Reference](/ar/prx/config/reference) -- إعدادات الذاكرة والأمان
- [Tools Overview](/ar/prx/tools/) -- جميع الأدوات ونظام السجل

---

## عمليات Git {#git}

توفّر أداة `git_operations` لوكلاء PRX قدرات التحكم بالإصدارات عبر واجهة موحّدة. بدلًا من مطالبة الوكيل باستدعاء أوامر `git` عبر أداة shell (والتي تخضع لقيود sandbox)، تقدّم `git_operations` واجهة API منظّمة وآمنة لأكثر تدفقات Git شيوعًا: فحص الحالة، وعرض الفروقات، وإنشاء commits، وpush، وpull، وعرض السجل، وإدارة الفروع.

تعمل الأداة على مستودع مساحة العمل، والذي يكون عادة دليل المشروع الذي يعمل فيه الوكيل. وهي مسجّلة في سجل `all_tools()` ومتاحة دائمًا عندما يعمل الوكيل بمجموعة الأدوات الكاملة.

من خلال تقديم Git كأداة من الدرجة الأولى بدلًا من أمر shell، يستطيع PRX تطبيق سياسات أمان دقيقة، والتحقق من المعاملات، وإنتاج مخرجات منظّمة يمكن لنموذج LLM تحليلها بثبات.

### الإعداد

لا تمتلك أداة `git_operations` قسم إعدادات مخصصًا. ويتحكم في سلوكها مسار مساحة العمل وسياسة الأمان:

```toml
# Tool policy for git operations
[security.tool_policy.tools]
git_operations = "allow"    # "allow" | "deny" | "supervised"
```

يُحدَّد مستودع مساحة العمل بواسطة دليل العمل الحالي لجلسة الوكيل. إذا أُطلق الوكيل من داخل مستودع Git فسيُستخدم هذا المستودع. وإلا تُعيد الأداة خطأ يفيد بعدم العثور على مستودع.

### الاستخدام

تقبل أداة `git_operations` معامل `operation` الذي يحدد إجراء Git المطلوب:

#### status

التحقق من حالة المستودع الحالية (ملفات staged وunstaged وuntracked):

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "status"
  }
}
```

تعيد مخرجات منظّمة توضح:
- اسم الفرع الحالي
- الملفات المضافة للـ commit
- الملفات المعدلة غير المضافة
- الملفات غير المتتبعة
- حالة التتبع مع upstream

#### diff

عرض التغييرات في شجرة العمل أو بين commits:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff",
    "args": ["--staged"]
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff",
    "args": ["HEAD~3..HEAD"]
  }
}
```

#### commit

إنشاء commit مع رسالة:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "commit",
    "message": "fix: resolve race condition in session cleanup"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "commit",
    "message": "feat: add web search provider selection",
    "args": ["--all"]
  }
}
```

#### push

دفع commits إلى المستودع البعيد:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "push"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "push",
    "args": ["origin", "feature/web-search"]
  }
}
```

#### pull

سحب التغييرات من المستودع البعيد:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "pull"
  }
}
```

#### log

عرض سجل commits:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "log",
    "args": ["--oneline", "-20"]
  }
}
```

#### branch

سرد الفروع أو إنشاؤها أو التبديل بينها:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "branch"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "branch",
    "args": ["feature/new-tool"]
  }
}
```

### المعاملات

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `operation` | `string` | Yes | -- | عملية Git: `"status"`, `"diff"`, `"commit"`, `"push"`, `"pull"`, `"log"`, `"branch"` |
| `message` | `string` | Conditional | -- | رسالة commit (مطلوبة لعملية `"commit"`) |
| `args` | `array` | No | `[]` | معاملات إضافية تُمرّر إلى أمر Git |

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` إذا اكتملت عملية Git بنجاح |
| `output` | `string` | مخرجات أمر Git (نص الحالة، محتوى diff، عناصر log، إلخ) |
| `error` | `string?` | رسالة خطأ إذا فشلت العملية |

### تدفقات شائعة

#### تدفق فرع ميزة

تدفق نموذجي لفرع ميزة يقوده الوكيل:

```
1. [git_operations] operation="branch", args=["feature/add-search"]
2. [file_write] write new files
3. [git_operations] operation="status"  -- verify changes
4. [git_operations] operation="diff"    -- review changes
5. [git_operations] operation="commit", message="feat: add search functionality", args=["--all"]
6. [git_operations] operation="push", args=["-u", "origin", "feature/add-search"]
```

#### التحضير لمراجعة الكود

فحص التغييرات قبل عمل commit:

```
1. [git_operations] operation="status"
2. [git_operations] operation="diff", args=["--staged"]
3. [git_operations] operation="log", args=["--oneline", "-5"]
4. Agent reviews the diff and suggests improvements
```

#### حل التعارضات

التحقق من تعارضات الدمج وحلها:

```
1. [git_operations] operation="pull"
2. If conflicts: [git_operations] operation="status"
3. [file_read] read conflicted files
4. [file_write] resolve conflicts
5. [git_operations] operation="commit", message="merge: resolve conflicts in config.toml"
```

### الأمان

#### مقارنةً بـ Shell

يوفر استخدام `git_operations` بدل تشغيل `git` عبر أداة `shell` عدة مزايا أمنية:

- **التحقق من المعاملات**: يتم التحقق من المعاملات قبل التنفيذ لمنع هجمات الحقن
- **مخرجات منظّمة**: تُحلل النتائج وتُعاد بصيغة متوقعة
- **بدون توسيع shell**: تُمرّر المعاملات مباشرة إلى Git دون تفسير shell
- **سياسات دقيقة**: يمكن السماح لـ `git_operations` مع رفض `shell` أو جعله تحت إشراف

#### الحماية من العمليات المدمرة

تتضمن الأداة وسائل حماية ضد العمليات المدمرة الشائعة:

- **Force push**: يتم تسجيل معاملات `--force` و`--force-with-lease` مع تحذيرات
- **حذف الفروع**: تُعلَّم عمليات `-D` (حذف إجباري) في سجل التدقيق
- **عمليات reset**: إعادة الضبط الصلبة غير مكشوفة مباشرة عبر الأداة

لأقصى درجات الأمان، اجعل `git_operations` تحت الإشراف:

```toml
[security.tool_policy.tools]
git_operations = "supervised"
```

#### التعامل مع بيانات الاعتماد

تستخدم أداة `git_operations` تخزين بيانات الاعتماد الخاص بـ Git في النظام (credential helper، مفاتيح SSH، إلخ). ولا تقوم بكشف بيانات الاعتماد أو تسجيلها. تعتمد العمليات البعيدة (push, pull) على بيانات اعتماد Git المهيأة مسبقًا على المضيف.

#### سجلات التدقيق

تُسجَّل جميع عمليات Git في سجل التدقيق عند التفعيل:

- نوع العملية (status، commit، push، إلخ)
- المعاملات
- حالة النجاح/الفشل
- SHA الخاص بالـ commit (لعمليات commit)

### مرتبط

- [Shell Execution](#shell) -- بديل لأوامر Git المتقدمة
- [File Operations](#file-operations) -- قراءة/كتابة ملفات داخل المستودع
- [Sessions & Agents](#sessions) -- تفويض مهام Git إلى وكلاء متخصصين
- [Policy Engine](/ar/prx/security/policy-engine) -- التحكم بالوصول لعمليات Git
- [Tools Overview](/ar/prx/tools/) -- جميع الأدوات ونظام السجل

---

## أدوات الذاكرة {#memory}

يوفّر PRX خمس أدوات للذاكرة تمنح الوكيل القدرة على الاحتفاظ بالمعرفة عبر المحادثات، واسترجاع السياق ذي الصلة، وإدارة مخزن ذاكرة طويل الأمد. تسد هذه الأدوات الفجوة بين نافذة سياق LLM المؤقتة والمعرفة المستمرة للوكيل.

يدعم نظام الذاكرة ثلاث فئات مدمجة: `core` (حقائق دائمة)، و`daily` (ملاحظات على مستوى الجلسة)، و`conversation` (سياق المحادثة)، بالإضافة إلى فئات مخصصة يحددها المستخدم. جميع الأدوات واعية بـ ACL: عند تفعيل التحكم في الوصول للذاكرة، تُقيَّد العمليات وفق قواعد الوصول لكل principal.

تُسجَّل أدوات الذاكرة ضمن سجل `all_tools()` وتكون متاحة دائمًا عند تشغيل مجموعة الأدوات الكاملة. وهي تعمل مع أي من خمس واجهات تخزين: Markdown أو SQLite أو PostgreSQL أو Embeddings أو الذاكرة داخلية.

### الإعداد

تُضبط أدوات الذاكرة عبر قسم `[memory]`:

```toml
[memory]
enabled = true

# Storage backend: markdown | sqlite | postgres | embeddings | in_memory
backend = "markdown"

# Base directory for markdown backend
path = "~/.local/share/prx/memory"

# Hygiene / retention
hygiene_enabled = true
archive_after_days = 30
conversation_retention_days = 7

# Access control
acl_enabled = false

# Search tuning (for memory_search)
vector_weight = 0.6
keyword_weight = 0.4
min_relevance_score = 0.2
```

### مرجع الأدوات

#### memory_store

تُخزّن حقيقة أو تفضيلًا أو ملاحظة أو معرفة في الذاكرة طويلة الأمد.

```json
{
  "name": "memory_store",
  "arguments": {
    "key": "user_timezone",
    "value": "Asia/Shanghai",
    "category": "core"
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `key` | `string` | نعم | -- | معرّف فريد لإدخال الذاكرة |
| `value` | `string` | نعم | -- | المحتوى المراد تخزينه |
| `category` | `string` | لا | `"core"` | الفئة: `"core"` أو `"daily"` أو `"conversation"` أو فئة مخصصة |

**الفئات:**

| الفئة | الاحتفاظ | الغرض |
|----------|-----------|---------|
| `core` | دائم (حتى يتم نسيانه صراحةً) | حقائق أساسية، تفضيلات المستخدم، إعدادات النظام |
| `daily` | على مستوى الجلسة، ويُؤرشف بعد `archive_after_days` | مهام اليوم، سياق العمل، ملاحظات الجلسة |
| `conversation` | قصير العمر، ويُقلَّم بعد `conversation_retention_days` | سياق الدردشة الحالي، المراجع |
| مخصص | يتبع قواعد احتفاظ `daily` | فئات يعرّفها المستخدم لمعارف مجال محدد |

#### memory_forget

تحذف إدخالًا محددًا من الذاكرة طويلة الأمد باستخدام المفتاح.

```json
{
  "name": "memory_forget",
  "arguments": {
    "key": "temporary_project_note"
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `key` | `string` | نعم | -- | مفتاح إدخال الذاكرة المراد حذفه |

#### memory_get

تسترجع إدخال ذاكرة محددًا بالمفتاح المطابق تمامًا. تراعي ACL عند التفعيل.

```json
{
  "name": "memory_get",
  "arguments": {
    "key": "user_timezone"
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `key` | `string` | نعم | -- | المفتاح الدقيق المراد البحث عنه |

تعيد القيمة المخزنة إذا وُجدت، أو خطأ إذا لم يوجد المفتاح أو رُفض الوصول بسبب ACL.

#### memory_recall

تسترجع الذكريات بالكلمات المفتاحية أو التشابه الدلالي، وتعيد أكثر الإدخالات صلة بالاستعلام. هذه الأداة **معطلة بالكامل** عندما `memory.acl_enabled = true` إذ تُزال من سجل الأدوات.

```json
{
  "name": "memory_recall",
  "arguments": {
    "query": "user preferences for report format",
    "max_results": 10
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `query` | `string` | نعم | -- | استعلام البحث (كلمات مفتاحية أو لغة طبيعية) |
| `max_results` | `integer` | لا | `20` | الحد الأقصى لعدد الإدخالات المعادة |

#### memory_search

بحث نصي كامل ومتجهي عبر جميع إدخالات الذاكرة. بخلاف `memory_recall`، تبقى هذه الأداة متاحة عند تفعيل ACL لكنها تفرض قيود الوصول لكل principal على النتائج.

```json
{
  "name": "memory_search",
  "arguments": {
    "query": "deployment checklist",
    "category": "daily",
    "max_results": 15
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `query` | `string` | نعم | -- | استعلام البحث |
| `category` | `string` | لا | -- | تصفية النتائج إلى فئة محددة |
| `max_results` | `integer` | لا | `20` | الحد الأقصى لعدد الإدخالات المعادة |

عند إعداد البحث بالتضمينات، ينفذ `memory_search` بحثًا هجينًا يجمع بين:

- **تشابه المتجهات** (بوزن `vector_weight`) للمطابقة الدلالية.
- **بحث كلمات BM25** (بوزن `keyword_weight`) للمطابقة النصية التقليدية.

تتم تصفية النتائج الأقل من `min_relevance_score`.

### الاستخدام

#### سير عمل الذاكرة المعتاد

أثناء المحادثة يستخدم الوكيل أدوات الذاكرة ضمن دورة طبيعية:

1. **استرجاع عند البداية**: قبل الرد، يسترجع النظام الذكريات ذات الصلة لحقن السياق.
2. **تخزين أثناء المحادثة**: عند مشاركة المستخدم معلومات مهمة، يخزنها الوكيل.
3. **بحث عند الحاجة**: عندما يحتاج الوكيل معرفة سابقة محددة، يبحث في الذاكرة.
4. **نسيان عند الطلب**: عند طلب المستخدم حذف معلومات، يقوم الوكيل بنسيانها.

#### التفاعل عبر CLI

يمكن فحص حالة الذاكرة من سطر الأوامر:

```bash
# List all memory entries
prx memory list

# Search memory
prx memory search "deployment checklist"

# Show a specific key
prx memory get user_timezone

# Forget an entry
prx memory forget temporary_project_note
```

#### مثال استخدام داخل الوكيل

في محادثة متعددة الأدوار:

```
User: I prefer reports in Markdown with bullet points.
Agent:
  1. [memory_store] key="report_format", value="Markdown with bullet points", category="core"
  2. "Understood. I'll format future reports in Markdown bullets."

... later ...

User: Generate today's summary.
Agent:
  1. [memory_get] key="report_format"
  2. [formats response in Markdown with bullet points]
```

### الأمان

#### تطبيق ACL

عندما `memory.acl_enabled = true` يطبق نظام الذاكرة التحكم في الوصول:

| الأداة | سلوك ACL |
|------|---------------|
| `memory_store` | يخزن الإدخالات بملكية principal الحالي |
| `memory_forget` | يسمح بحذف الإدخالات المملوكة للـ principal الحالي فقط |
| `memory_get` | يعيد فقط الإدخالات التي يملك principal الحالي صلاحية الوصول إليها |
| `memory_recall` | **معطلة بالكامل** (تزال من سجل الأدوات) |
| `memory_search` | يعيد فقط الإدخالات التي يملك principal الحالي صلاحية الوصول إليها |

تُعطل أداة `memory_recall` تحت ACL لأن مطابقتها الواسعة بالكلمات المفتاحية قد تُسرّب معلومات عبر حدود الـ principal. أما `memory_get` و`memory_search` فيطبّقان فحوص وصول لكل إدخال.

#### التفاعل مع file_read

عند تفعيل ACL، تمنع أداة `file_read` أيضًا الوصول إلى ملفات تخزين الذاكرة (ملفات markdown داخل دليل الذاكرة). هذا يمنع الوكيل من تجاوز ACL عبر قراءة ملفات الذاكرة الخام مباشرة من القرص.

#### التعامل مع البيانات الحساسة

قد تحتوي إدخالات الذاكرة على معلومات مستخدم حساسة. يُنصح بالممارسات التالية:

- استخدم فئة `core` بحذر للمعرفة الدائمة فعلًا.
- فعّل `hygiene_enabled` لتنظيف الإدخالات القديمة تلقائيًا.
- فعّل `acl_enabled` في النشرات متعددة المستخدمين.
- راجع محتوى الذاكرة دوريًا عبر `prx memory list`.
- استخدم `memory_forget` لحذف الإدخالات الحساسة عند عدم الحاجة.

#### سجل التدقيق

تُسجل جميع عمليات الذاكرة في سجل التدقيق عند `security.audit.enabled = true`، بما في ذلك اسم الأداة والمفتاح والفئة وحالة النجاح/الفشل.

### مرتبط

- [نظام الذاكرة](/ar/prx/memory/) -- المعمارية وواجهات التخزين
- [واجهة Markdown](/ar/prx/memory/#markdown) -- تخزين ذاكرة قائم على الملفات
- [واجهة SQLite](/ar/prx/memory/#sqlite) -- تخزين قاعدة بيانات محلية
- [واجهة PostgreSQL](/ar/prx/memory/#postgres) -- تخزين قاعدة بيانات بعيدة
- [Embeddings](/ar/prx/memory/retrieval#embeddings) -- إعداد البحث المتجهي
- [Memory Hygiene](/ar/prx/memory/retrieval#hygiene) -- التنظيف والأرشفة التلقائية
- [عمليات الملفات](#file-operations) -- تفاعل ACL مع `file_read`
- [نظرة عامة على الأدوات](/ar/prx/tools/) -- جميع الأدوات ونظام التسجيل

---

## الجلسات والوكلاء {#sessions}

يوفّر PRX ثماني أدوات لتنسيق العمل متعدد الوكلاء، بما يسمح للوكيل الأب بإنشاء وكلاء أبناء، وتفويض المهام إلى وكلاء متخصصين، وإدارة جلسات متزامنة. هذا هو أساس معمارية تفكيك المهام المتوازية في PRX، حيث تُقسَّم المهام المعقدة إلى مهام فرعية تتولاها مثيلات مستقلة من الوكلاء.

أدوات الجلسات (`sessions_spawn` و`sessions_send` و`sessions_list` و`sessions_history` و`session_status` و`subagents`) تدير دورة حياة جلسات الوكلاء الفرعيين. أمّا أدوات التفويض (`delegate` و`agents_list`) فتمكّن من توجيه المهام إلى وكلاء مُسمّين لديهم مزوّد ونموذج وإعداد أدوات خاص.

تُسجَّل أدوات الجلسات ضمن سجل `all_tools()` وتكون متاحة دائمًا. بينما تُسجَّل أداتا `delegate` و`agents_list` بشكل شرطي فقط عند وجود تعريفات وكلاء في الإعداد.

### الإعداد

#### تزامن الوكلاء الفرعيين

```toml
[agent.subagents]
max_concurrent = 4          # Maximum simultaneous sub-agents
max_depth = 3               # Maximum nesting depth (sub-agents spawning sub-agents)
max_total_spawns = 20       # Total spawn budget per root session
child_timeout_secs = 300    # Timeout for individual child execution
```

#### تعريفات وكلاء التفويض

يتم تعريف الوكلاء المُسمّين ضمن أقسام `[agents.*]`:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant. Find accurate, up-to-date information."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]

[agents.coder]
provider = "openai"
model = "gpt-4o"
system_prompt = "You are a code generation specialist. Write clean, well-tested code."
agentic = true
max_iterations = 15
allowed_tools = ["shell", "file_read", "file_write", "git_operations"]

[agents.reviewer]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a code reviewer. Focus on correctness, security, and style."
agentic = true
max_iterations = 5
allowed_tools = ["file_read", "shell"]
```

### مرجع الأدوات

#### sessions_spawn

ينشئ وكيلًا فرعيًا غير متزامن يعمل في الخلفية. يعيد فورًا معرّف تشغيل (run ID)، ويُخطر الوكيل الأب تلقائيًا عند اكتمال التنفيذ.

```json
{
  "name": "sessions_spawn",
  "arguments": {
    "task": "Research the latest Rust async runtime benchmarks and summarize the findings.",
    "action": "spawn"
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `task` | `string` | نعم | -- | وصف المهمة / موجه النظام للوكيل الفرعي |
| `action` | `string` | لا | `"spawn"` | الإجراء: `"spawn"` أو `"history"` (عرض السجل) أو `"steer"` (إعادة التوجيه) |
| `allowed_tools` | `array` | لا | أدوات الأب | مجموعة فرعية من الأدوات المتاحة للوكيل الفرعي |

#### sessions_send

يرسل رسالة إلى جلسة وكيل فرعي قيد التشغيل، مما يتيح التواصل التفاعلي بين الأب والابن.

```json
{
  "name": "sessions_send",
  "arguments": {
    "session_id": "run_abc123",
    "message": "Focus on performance comparisons, not API differences."
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `session_id` | `string` | نعم | -- | معرّف التشغيل للجلسة الهدف |
| `message` | `string` | نعم | -- | الرسالة المراد إرسالها للوكيل الفرعي |

#### sessions_list

تعرض جميع جلسات الوكلاء الفرعيين النشطة مع الحالة ووصف المهمة والزمن المنقضي.

```json
{
  "name": "sessions_list",
  "arguments": {}
}
```

لا توجد معاملات مطلوبة. تعيد قائمة الجلسات النشطة.

#### sessions_history

تعرض سجل محادثة تشغيل وكيل فرعي، بما في ذلك جميع استدعاءات الأدوات واستجابات LLM.

```json
{
  "name": "sessions_history",
  "arguments": {
    "session_id": "run_abc123"
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `session_id` | `string` | نعم | -- | معرّف التشغيل المراد جلب تاريخه |

#### session_status

تفحص حالة جلسة محددة (قيد التشغيل، مكتملة، فاشلة، تجاوزت المهلة).

```json
{
  "name": "session_status",
  "arguments": {
    "session_id": "run_abc123"
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `session_id` | `string` | نعم | -- | معرّف التشغيل المراد فحصه |

#### subagents

تدير مجموعة الوكلاء الفرعيين: عرض، إيقاف، أو فحص الوكلاء الجاري تشغيلهم.

```json
{
  "name": "subagents",
  "arguments": {
    "action": "list"
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `action` | `string` | نعم | -- | الإجراء: `"list"` أو `"stop"` أو `"inspect"` |
| `session_id` | `string` | مشروط | -- | مطلوب لإجرائي `"stop"` و`"inspect"` |

#### agents_list

تعرض جميع وكلاء التفويض المُهيّئين مع نماذجهم وقدراتهم وأدواتهم المسموح بها. تُسجّل فقط عندما تكون أقسام `[agents.*]` معرفة.

```json
{
  "name": "agents_list",
  "arguments": {}
}
```

لا توجد معاملات مطلوبة. تعيد تعريفات الوكلاء من الإعداد.

#### delegate

تفوض مهمة إلى وكيل مُسمّى يمتلك مزودًا ونموذجًا ومجموعة أدوات خاصة به. يعمل وكيل التفويض ضمن حلقة وكيلية معزولة ويعيد النتيجة.

```json
{
  "name": "delegate",
  "arguments": {
    "agent": "researcher",
    "task": "Find the top 5 Rust web frameworks by GitHub stars in 2026."
  }
}
```

| المعامل | النوع | مطلوب | الافتراضي | الوصف |
|-----------|------|----------|---------|-------------|
| `agent` | `string` | نعم | -- | اسم الوكيل المُهيأ (من `[agents.*]`) |
| `task` | `string` | نعم | -- | وصف المهمة لوكيل التفويض |

### أنماط الاستخدام

#### بحث متوازي

أنشئ عدة وكلاء فرعيين للبحث في موضوعات مختلفة بالتزامن:

```
Parent: I need a comparison of 3 database engines for our project.

  [sessions_spawn] task="Research PostgreSQL strengths, weaknesses, and use cases"
  [sessions_spawn] task="Research SQLite strengths, weaknesses, and use cases"
  [sessions_spawn] task="Research DuckDB strengths, weaknesses, and use cases"

  [waits for all three to complete]
  [synthesizes results into a comparison table]
```

#### مراجعة كود مفوضة

استخدم وكلاء تفويض متخصصين لمهام محددة:

```
Parent: Review this pull request for security issues.

  [delegate] agent="reviewer", task="Review the diff in /tmp/pr-42.patch for security vulnerabilities"

  [reviewer agent runs with file_read and shell tools]
  [returns detailed security review]
```

#### تفكيك هرمي للمهام

يمكن للوكلاء الفرعيين إنشاء وكلاء فرعيين آخرين (حتى `max_depth`):

```
Parent Agent
  ├── Research Agent
  │     ├── Web Search Sub-agent
  │     └── Document Analysis Sub-agent
  ├── Code Generation Agent
  └── Testing Agent
```

### الأمان

#### حدود العمق والتزامن

يفرض PRX حدودًا صارمة على إنشاء الوكلاء الفرعيين لمنع استنزاف الموارد:

- **max_concurrent**: يحد عدد الوكلاء الفرعيين العاملين بالتوازي (الافتراضي: 4).
- **max_depth**: يحد عمق التداخل (الافتراضي: 3). عند بلوغ الحد الأقصى، تُزال أداة `sessions_spawn` من الأدوات المتاحة للطفل.
- **max_total_spawns**: يحد العدد الكلي لعمليات الإنشاء لكل جلسة جذر (الافتراضي: 20).
- **child_timeout_secs**: ينهي الوكلاء الفرعيين الذين يتجاوزون المهلة (الافتراضي: 300 ثانية).

#### قيود الأدوات

يرث الوكلاء الفرعيون سياسة العزل الخاصة بالأب، ويمكن تقييدهم بمجموعة أدوات أصغر:

```json
{
  "name": "sessions_spawn",
  "arguments": {
    "task": "Search the web for information",
    "allowed_tools": ["web_search_tool", "web_fetch"]
  }
}
```

أدوات وكلاء التفويض تُعرَّف صراحةً في الإعداد، ولا يمكنهم الوصول إلى أدوات خارج قائمة `allowed_tools`.

#### عزل بيانات الاعتماد

يمكن لوكلاء التفويض استخدام مزودين ومفاتيح API مختلفة عن الوكيل الأب:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
# Uses the provider's configured API key
```

يسمح ذلك بتوجيه المهام إلى مزودات LLM مختلفة حسب متطلبات المهمة، مع بقاء بيانات اعتماد كل مزود معزولة.

#### محرك السياسات

تخضع أدوات الجلسات والوكلاء لمحرك السياسات:

```toml
[security.tool_policy.groups]
sessions = "allow"

[security.tool_policy.tools]
delegate = "supervised"    # Require approval for delegation
```

### مرتبط

- [الوكلاء الفرعيون](/ar/prx/agent/runtime#subagents) -- معمارية الوكلاء الفرعيين ونموذج الإنشاء
- [بيئة تشغيل الوكيل](/ar/prx/agent/runtime) -- معمارية تنفيذ الوكيل
- [حلقة الوكيل](/ar/prx/agent/runtime#loop) -- دورة التنفيذ الأساسية
- [عامل الجلسة](/ar/prx/agent/runtime#session-worker) -- عزل العمليات للجلسات
- [مرجع الإعداد](/ar/prx/config/reference) -- إعدادات الوكلاء والوكلاء الفرعيين
- [نظرة عامة على الأدوات](/ar/prx/tools/) -- جميع الأدوات ونظام التسجيل

---

## أدوات Cron {#cron-tools}

يوفّر PRX تسع أدوات لأتمتة المهام المعتمدة على الوقت، وتشمل إدارة وظائف cron التقليدية ومحرك الجدولة المتقدم Xin. تتيح هذه الأدوات للوكيل إنشاء مهام مجدولة، وفحص سجل التشغيل، وتشغيل المهام يدويًا، وتنسيق العمليات الخلفية وفق جداول متكررة.

تنقسم أدوات cron إلى نظامين: **النظام الفرعي cron** للوظائف المجدولة القياسية باستخدام تعبيرات cron، و**محرك Xin** لجدولة المهام المتقدمة مع سلاسل الاعتماد، والتنفيذ الشرطي، والتكامل مع خط أنابيب التطور الذاتي.

تُسجَّل جميع أدوات cron والجدولة في سجل `all_tools()` وتكون متاحة كلما كان الـ daemon قيد التشغيل.

### الإعداد

#### نظام Cron

```toml
[cron]
enabled = true
timezone = "UTC"           # Timezone for cron expressions

# Define built-in scheduled tasks
[[cron.tasks]]
name = "daily-report"
schedule = "0 9 * * *"     # Every day at 09:00 UTC
action = "agent"
prompt = "Generate a daily summary report and send it to the user."

[[cron.tasks]]
name = "memory-cleanup"
schedule = "0 3 * * *"     # Every day at 03:00 UTC
action = "agent"
prompt = "Run memory hygiene: archive old daily entries and compact core memories."

[[cron.tasks]]
name = "repo-check"
schedule = "*/30 * * * *"  # Every 30 minutes
action = "shell"
command = "cd /home/user/project && git fetch --all"
```

#### محرك Xin

```toml
[xin]
enabled = true
interval_minutes = 5            # Tick interval in minutes (minimum 1)
max_concurrent = 4              # Maximum concurrent task executions per tick
max_tasks = 128                 # Maximum total tasks in the store
stale_timeout_minutes = 60      # Minutes before a running task is marked stale
builtin_tasks = true            # Auto-register built-in system tasks
evolution_integration = false   # Let Xin manage evolution/fitness scheduling
```

### مرجع الأدوات

#### cron_add

يضيف وظيفة cron جديدة مع تعبير cron، وأمر أو prompt، ووصف اختياري.

```json
{
  "name": "cron_add",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 2 * * *",
    "action": "shell",
    "command": "tar czf /tmp/workspace-$(date +%Y%m%d).tar.gz /home/user/workspace",
    "description": "Daily workspace backup at 2 AM"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Yes | -- | اسم فريد لوظيفة cron |
| `schedule` | `string` | Yes | -- | تعبير Cron (خمسة حقول: minute hour day month weekday) |
| `action` | `string` | Yes | -- | نوع الإجراء: `"shell"` (تشغيل أمر) أو `"agent"` (تشغيل prompt للوكيل) |
| `command` | `string` | Conditional | -- | أمر shell (مطلوب عندما `action = "shell"`) |
| `prompt` | `string` | Conditional | -- | prompt الوكيل (مطلوب عندما `action = "agent"`) |
| `description` | `string` | No | -- | وصف مقروء للبشر |

#### cron_list

يسرد جميع وظائف cron المسجلة مع الجداول والحالة وموعد التشغيل التالي.

```json
{
  "name": "cron_list",
  "arguments": {}
}
```

لا توجد معاملات مطلوبة. يعيد جدولًا بكل وظائف cron.

#### cron_remove

يزيل وظيفة cron بالاسم أو المعرّف.

```json
{
  "name": "cron_remove",
  "arguments": {
    "name": "backup-workspace"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Yes | -- | الاسم أو المعرّف لوظيفة cron المراد حذفها |

#### cron_update

يحدّث جدول وظيفة cron موجودة، أو أمرها، أو إعداداتها.

```json
{
  "name": "cron_update",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 4 * * *",
    "description": "Daily workspace backup at 4 AM (shifted)"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Yes | -- | اسم وظيفة cron المطلوب تحديثها |
| `schedule` | `string` | No | -- | تعبير cron الجديد |
| `command` | `string` | No | -- | أمر shell جديد |
| `prompt` | `string` | No | -- | prompt وكيل جديد |
| `description` | `string` | No | -- | وصف جديد |

#### cron_run

يشغّل وظيفة cron يدويًا فورًا خارج جدولها المعتاد.

```json
{
  "name": "cron_run",
  "arguments": {
    "name": "daily-report"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Yes | -- | اسم وظيفة cron المراد تشغيلها |

#### cron_runs

يعرض سجل التنفيذ وسجلات التشغيل لوظائف cron. ويظهر عمليات التنفيذ السابقة مع الطوابع الزمنية والحالة والمخرجات.

```json
{
  "name": "cron_runs",
  "arguments": {
    "name": "daily-report",
    "limit": 10
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | No | -- | التصفية حسب اسم الوظيفة. إذا لم يُمرَّر، تظهر جميع التشغيلات الحديثة. |
| `limit` | `integer` | No | `20` | الحد الأقصى لعدد عناصر السجل المعادة |

#### schedule

يجدول مهمة لمرة واحدة أو مهمة متكررة باستخدام تعبيرات زمنية باللغة الطبيعية. هذه واجهة أعلى مستوى من تعبيرات cron الخام.

```json
{
  "name": "schedule",
  "arguments": {
    "when": "in 30 minutes",
    "action": "agent",
    "prompt": "Check if the deployment completed and report the status."
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `when` | `string` | Yes | -- | تعبير زمني بلغة طبيعية (مثل `"in 30 minutes"`, `"tomorrow at 9am"`, `"every Monday at 10:00"`) |
| `action` | `string` | Yes | -- | نوع الإجراء: `"shell"` أو `"agent"` |
| `command` | `string` | Conditional | -- | أمر shell (لإجراء `"shell"`) |
| `prompt` | `string` | Conditional | -- | prompt الوكيل (لإجراء `"agent"`) |

#### cron (Legacy)

نقطة دخول cron قديمة للتوافق مع الإصدارات السابقة. توجّه الطلب إلى أداة cron المناسبة حسب معامل action.

```json
{
  "name": "cron",
  "arguments": {
    "action": "list"
  }
}
```

#### xin

محرك الجدولة Xin لأتمتة المهام المتقدمة مع سلاسل الاعتماد والتنفيذ الشرطي.

```json
{
  "name": "xin",
  "arguments": {
    "action": "status"
  }
}
```

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Yes | -- | الإجراء: `"status"`, `"tasks"`, `"run"`, `"pause"`, `"resume"` |

### صيغة تعبير Cron

يستخدم PRX تعبيرات cron القياسية ذات خمسة حقول:

```
┌───────────── minute (0-59)
│ ┌───────────── hour (0-23)
│ │ ┌───────────── day of month (1-31)
│ │ │ ┌───────────── month (1-12)
│ │ │ │ ┌───────────── day of week (0-7, 0 and 7 = Sunday)
│ │ │ │ │
* * * * *
```

**أمثلة:**

| Expression | Description |
|-----------|-------------|
| `0 9 * * *` | كل يوم الساعة 9:00 صباحًا |
| `*/15 * * * *` | كل 15 دقيقة |
| `0 9 * * 1-5` | أيام الأسبوع الساعة 9:00 صباحًا |
| `0 0 1 * *` | أول يوم من كل شهر عند منتصف الليل |
| `30 8,12,18 * * *` | يوميًا عند 8:30 و12:30 و18:30 |

### محرك Xin

محرك Xin هو مجدول مهام متقدم يتجاوز التوقيت البسيط في cron:

- **سلاسل الاعتماد**: يمكن أن تعتمد المهام على الإكمال الناجح لمهام أخرى
- **تنفيذ شرطي**: تعمل المهام فقط عند تحقق شروط محددة
- **مهام مدمجة**: تُسجّل مهام صيانة النظام (heartbeat, memory hygiene, log rotation) تلقائيًا عند `builtin_tasks = true`
- **تكامل التطور**: عند `evolution_integration = true` يدير Xin جدول التطور الذاتي وفحوص الملاءمة
- **اكتشاف المهام الراكدة**: المهام التي تتجاوز `stale_timeout_minutes` تُوسم كراكدة ويمكن تنظيفها
- **تنفيذ متوازٍ**: يمكن تشغيل عدة مهام بالتوازي، مع حد أقصى تحدده `max_concurrent`

### الاستخدام

#### إدارة Cron عبر CLI

```bash
# List all cron jobs
prx cron list

# Add a new cron job
prx cron add --name "check-updates" --schedule "0 */6 * * *" --action agent --prompt "Check for package updates"

# Manually trigger a job
prx cron run daily-report

# View run history
prx cron runs --name daily-report --limit 5

# Remove a job
prx cron remove check-updates
```

#### حالة Xin

```bash
# Check Xin engine status
prx xin status

# List all Xin tasks
prx xin tasks
```

### الأمان

#### عزل أوامر Shell

وظائف cron التي تستخدم `action = "shell"` تُنفَّذ عبر نفس sandbox الخاص بأداة `shell`. وتُطبَّق واجهة sandbox الخلفية المضبوطة (Landlock, Firejail, Bubblewrap, Docker) على الأوامر المجدولة.

#### أمان Prompt الوكيل

وظائف cron التي تستخدم `action = "agent"` تنشئ جلسة وكيل جديدة بالـ prompt المحدد. وترث الجلسة سياسات الأمان وقيود الأدوات وحدود الموارد الخاصة بالـ daemon.

#### محرك السياسات

تخضع أدوات cron لمحرك سياسات الأمان:

```toml
[security.tool_policy.groups]
automation = "allow"

[security.tool_policy.tools]
cron_add = "supervised"    # Require approval to add new jobs
cron_remove = "supervised" # Require approval to remove jobs
cron_run = "allow"         # Allow manual triggers
```

#### سجلات التدقيق

تُسجَّل جميع عمليات cron في سجل التدقيق: إنشاء الوظائف وتعديلها وحذفها، والتشغيل اليدوي، ونتائج التنفيذ.

#### حدود الموارد

تشارك المهام المجدولة حدود موارد الـ daemon. ويمنع إعداد `max_concurrent` في محرك Xin استنزاف الموارد بسبب كثرة المهام المتزامنة.

### مرتبط

- [Cron System](/ar/prx/cron/) -- البنية والمهام المدمجة
- [Cron Heartbeat](/ar/prx/cron/#heartbeat) -- مراقبة الصحة
- [Cron Tasks](/ar/prx/cron/#tasks) -- مهام الصيانة المدمجة
- [Self-Evolution](/ar/prx/self-evolution/) -- تكامل التطور في Xin
- [Shell Execution](#shell) -- sandbox لوظائف cron المعتمدة على shell
- [Configuration Reference](/ar/prx/config/reference) -- إعدادات `[cron]` و`[xin]`
- [Tools Overview](/ar/prx/tools/) -- جميع الأدوات ونظام السجل
