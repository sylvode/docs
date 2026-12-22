---
title: بنية وقت تشغيل الوكيل
description: نظرة عامة على وقت تشغيل الوكيل في PRX، بما في ذلك نموذج التنفيذ، وعزل العمليات، وإدارة دورة الحياة.
---
# بنية وقت تشغيل الوكيل

يُعد وقت تشغيل الوكيل في PRX محرك التنفيذ الأساسي الذي يدير كل سلوك الوكيل المستقل. وهو يدير دورة حياة جلسات الوكيل، وينسّق توزيع الأدوات، ويتعامل مع الاستجابات المتدفقة، ويفرض حدود الموارد.

## نظرة عامة على البنية

بُني وقت التشغيل حول بنية معتمدة على الأحداث حيث تعمل كل جلسة وكيل في سياق تنفيذ معزول. المكوّنات الرئيسية هي:

- **مدير الجلسات** -- ينشئ جلسات الوكيل النشطة ويتتبعها
- **حلقة الوكيل** -- حلقة التوزيع المركزية التي تعالج استجابات LLM وتنفذ استدعاءات الأدوات
- **طبقة الذاكرة** -- توفّر استرجاع السياق وضغطه عبر المنعطفات
- **سجل الأدوات** -- يدير الأدوات المتاحة وسياسات صلاحياتها

```
┌─────────────────────────────────────────┐
│              Session Manager             │
│  ┌───────────┐  ┌───────────┐           │
│  │ Session A  │  │ Session B  │  ...     │
│  │ ┌───────┐  │  │ ┌───────┐  │         │
│  │ │ Loop  │  │  │ │ Loop  │  │         │
│  │ │ Memory│  │  │ │ Memory│  │         │
│  │ │ Tools │  │  │ │ Tools │  │         │
│  │ └───────┘  │  │ └───────┘  │         │
│  └───────────┘  └───────────┘           │
└─────────────────────────────────────────┘
```

## نموذج التنفيذ

تتبع كل جلسة وكيل دورة طلب-استجابة:

1. **استلام إدخال المستخدم** -- رسالة نصية، أو نتيجة أداة، أو حدث نظام
2. **بناء السياق** -- تجميع prompt النظام، والذاكرة، وسجل المحادثة
3. **استدلال LLM** -- بث الاستجابة من المزوّد المُعد
4. **توزيع الأدوات** -- إذا أخرج LLM استدعاءات أدوات، تُنفذ داخل sandbox
5. **تكرار أو إرجاع** -- متابعة الحلقة إذا تم استدعاء أدوات، أو إرجاع الاستجابة النهائية

## الإعدادات

يمكن ضبط سلوك وقت التشغيل في `config.toml`:

```toml
[agent]
max_turns = 50
max_tool_calls_per_turn = 10
session_timeout_secs = 3600
stream_buffer_size = 64

[agent.limits]
max_concurrent_sessions = 8
max_memory_mb = 512
```

## عزل العمليات

يمكن تشغيل جلسات الوكيل اختياريًا في عمليات منفصلة لعزل الأعطال. راجع [عامل الجلسة](#session-worker) للتفاصيل حول نموذج التنفيذ المعزول على مستوى العمليات.

## صفحات ذات صلة

- [حلقة الوكيل](#loop) -- توزيع الأدوات، والبث، واسترجاع الذاكرة
- [الوكلاء الفرعيون](#subagents) -- إنشاء وكلاء أبناء مع التحكم بالتزامن
- [عامل الجلسة](#session-worker) -- تنفيذ الجلسات بعزل على مستوى العمليات

---

## حلقة الوكيل {#loop}

حلقة الوكيل هي دورة التنفيذ المركزية التي تدير كل جلسة وكيل في PRX. كل تكرار يعالج استجابة LLM، ويوزع استدعاءات الأدوات، ويدير الذاكرة، ويقرر ما إذا كان سيستمر أو يعيد إجابة نهائية.

### دورة حياة الحلقة

```
User Message
    │
    ▼
┌─────────────┐
│ Build Context│──── Memory Recall
└──────┬──────┘
       ▼
┌─────────────┐
│ LLM Inference│──── Streaming Response
└──────┬──────┘
       ▼
┌─────────────┐
│ Parse Output │──── Tool Calls / Text
└──────┬──────┘
       ▼
   Tool Calls?
   ├── Yes ──→ Execute Tools ──→ Loop Again
   └── No  ──→ Return Response
```

### توزيع الأدوات

عندما تحتوي استجابة LLM على استدعاءات أدوات، تقوم الحلقة بما يلي:

1. التحقق من كل استدعاء أداة مقابل سياسة الأمان
2. تنفيذ الاستدعاءات المعتمدة (وقد يتم ذلك بالتوازي)
3. جمع النتائج وإعادتها إلى LLM
4. متابعة الحلقة لخطوة الاستدلال التالية

### البث

يقوم PRX ببث استجابات LLM رمزًا برمز إلى العميل، مع التخزين المؤقت في الوقت نفسه لاكتشاف استدعاءات الأدوات. يدعم مسار البث ما يلي:

- تمرير الرموز لحظيًا إلى عملاء CLI أو WebSocket
- التعامل مع الضغط العكسي عندما يكون العميل بطيئًا
- الإلغاء السلس عبر Ctrl+C أو إشارات API

### استرجاع الذاكرة

قبل كل استدعاء إلى LLM، تسترجع الحلقة السياق المناسب من نظام الذاكرة:

- المنعطفات الحديثة للمحادثة (نافذة منزلقة)
- نتائج البحث الدلالي من مخزن التضمينات
- الحقائق المثبتة وتفضيلات المستخدم

### ضغط السياق

عندما تتجاوز المحادثة نافذة السياق الخاصة بالنموذج، تُفعِّل الحلقة عملية الضغط:

1. تلخيص المنعطفات الأقدم في تمثيل مكثف
2. الحفاظ على نتائج استدعاءات الأدوات التي لا تزال مشارًا إليها
3. إبقاء prompt النظام والذكريات المثبتة كما هي

### الإعدادات

```toml
[agent.loop]
max_iterations = 50
parallel_tool_calls = true
compaction_threshold_tokens = 80000
compaction_strategy = "summarize"  # or "truncate"
```

### صفحات ذات صلة

- [وقت تشغيل الوكيل](/ar/prx/agent/runtime) -- نظرة عامة على البنية
- [الوكلاء الفرعيون](#subagents) -- إنشاء وكلاء أبناء
- [نظام الذاكرة](/ar/prx/memory/) -- واجهات الذاكرة الخلفية والاسترجاع

---

## الوكلاء الفرعيون {#subagents}

يدعم PRX إنشاء وكلاء فرعيين (وكلاء أبناء) من داخل جلسة وكيل قيد التشغيل. يتيح ذلك تفكيك المهام بشكل متوازٍ، حيث يفوّض الوكيل الأب العمل إلى أبناء متخصصين يعملون بالتزامن.

### نظرة عامة

الوكلاء الفرعيون هم مثيلات وكيل خفيفة الوزن تقوم بما يلي:

- تشارك إعدادات المزوّد واعتمادات الوكيل الأب
- تمتلك سجل محادثة ونطاق ذاكرة خاصين بها
- تنفذ ضمن سياسة sandbox الخاصة بالوالد
- تعيد النتائج إلى الوكيل الأب عند الاكتمال

### نموذج الإنشاء

يمكن للوكيل الأب إنشاء وكلاء فرعيين عبر أداة `spawn_agent` المدمجة. يتلقى كل ابن:

- وصف مهمة (تجاوز لـ system prompt)
- مجموعة اختيارية من الأدوات المسموح بها (مجموعة فرعية من أدوات الوالد)
- ميزانية قصوى لعدد المنعطفات

```
Parent Agent
  ├── Sub-agent 1 (research task)
  ├── Sub-agent 2 (code generation)
  └── Sub-agent 3 (validation)
```

### حدود التزامن

لمنع استنزاف الموارد، يفرض PRX حدود تزامن:

```toml
[agent.subagents]
max_concurrent = 4
max_depth = 3
max_total_spawns = 20
child_timeout_secs = 300
```

- **max_concurrent** -- الحد الأقصى لعدد الوكلاء الأبناء الذين يعملون في الوقت نفسه
- **max_depth** -- أقصى عمق للتداخل (وكلاء فرعيون ينشئون وكلاء فرعيين)
- **max_total_spawns** -- إجمالي ميزانية الإنشاء لكل جلسة جذر
- **child_timeout_secs** -- مهلة تنفيذ كل وكيل ابن

### التحكم في العمق

يتتبع كل وكيل فرعي مستوى العمق الخاص به. عند الوصول إلى أقصى عمق، تتم إزالة أداة `spawn_agent` من الأدوات المتاحة للابن، ما يمنع المزيد من التداخل.

### تجميع النتائج

عند اكتمال جميع الأبناء، تُجمع نتائجهم وتُعرض على الوكيل الأب كنتائج استدعاءات أدوات. يمكن للوكيل الأب بعد ذلك تركيب المخرجات في استجابة نهائية.

### صفحات ذات صلة

- [وقت تشغيل الوكيل](/ar/prx/agent/runtime) -- نظرة عامة على البنية
- [حلقة الوكيل](#loop) -- دورة التنفيذ الأساسية
- [عامل الجلسة](#session-worker) -- عزل العمليات

---

## عامل الجلسة {#session-worker}

يوفر عامل الجلسة عزلًا على مستوى العمليات لجلسات الوكيل. بدلًا من تشغيل كل الجلسات في عملية واحدة، يستطيع PRX إنشاء عمليات عامل مخصصة تحتوي الأعطال وتفرض حدود الموارد على مستوى نظام التشغيل.

### الدافع

يوفر عزل العمليات عدة فوائد:

- **احتواء الأعطال** -- تعطل جلسة واحدة لا يؤثر في الجلسات الأخرى
- **حدود الموارد** -- فرض حدود ذاكرة وCPU لكل جلسة عبر cgroups أو آليات نظام التشغيل
- **حد أمني** -- الجلسات ذات مستويات الثقة المختلفة تعمل في مساحات عناوين منفصلة
- **تدهور سلس** -- يمكن للعملية الرئيسية إعادة تشغيل العمال المتعطلين

### البنية

```
┌──────────────┐
│  Main Process │
│  (Supervisor) │
│               │
│  ┌──────────┐ │    ┌─────────────┐
│  │ Session A ├─┼───►│ Worker Proc │
│  └──────────┘ │    └─────────────┘
│  ┌──────────┐ │    ┌─────────────┐
│  │ Session B ├─┼───►│ Worker Proc │
│  └──────────┘ │    └─────────────┘
└──────────────┘
```

تعمل العملية الرئيسية كمشرف، وتتواصل مع العمال عبر IPC (مقابس Unix domain أو pipes).

### بروتوكول الاتصال

يتواصل العمال مع المشرف باستخدام بروتوكول JSON مع بادئة طول عبر قناة IPC:

1. **Spawn** -- يرسل المشرف إعدادات الجلسة إلى العامل
2. **Messages** -- بث ثنائي الاتجاه لرسائل المستخدم/الوكيل
3. **Heartbeat** -- فحوصات دورية للحالة الصحية
4. **Shutdown** -- إشارة إنهاء سلس

### الإعدادات

```toml
[agent.worker]
enabled = false
ipc_socket_dir = "/tmp/prx-workers"
heartbeat_interval_secs = 10
max_restart_attempts = 3
```

### حدود الموارد

عند التشغيل على Linux، يمكن لعامل الجلسة تطبيق حدود موارد تعتمد على cgroup:

```toml
[agent.worker.limits]
memory_limit_mb = 256
cpu_shares = 512
```

### صفحات ذات صلة

- [وقت تشغيل الوكيل](/ar/prx/agent/runtime) -- نظرة عامة على البنية
- [حلقة الوكيل](#loop) -- دورة التنفيذ الأساسية
- [Sandbox الأمان](/ar/prx/security/#sandbox) -- الواجهات الخلفية لـ Sandbox

---

## الواجهات الخلفية لوقت التشغيل {#runtime-backends}

يدعم PRX عدة واجهات تنفيذ خلفية لتشغيل الأدوات والأوامر والعمليات الخارجية. يقوم نظام وقت التشغيل بتجريد بيئة التنفيذ خلف trait `RuntimeAdapter`، مما يتيح لك التبديل بين تنفيذ العمليات المحلية، وحاويات Docker، وبيئات WebAssembly المعزولة دون تغيير إعدادات الوكيل.

### نظرة عامة

عندما ينفّذ وكيل أداة تتطلب تشغيل أمر خارجي (سكريبتات shell، خوادم MCP، تكاملات skill)، تحدد الواجهة الخلفية لوقت التشغيل كيفية تنفيذ ذلك الأمر:

| Backend | Isolation | Overhead | Use Case |
|---------|-----------|----------|----------|
| **Native** | Process-level | Minimal | Development, trusted environments |
| **Docker** | Container-level | Moderate | Production, untrusted tools, reproducibility |
| **WASM** | Sandbox-level | Low | Portable skills, maximum isolation, plugin system |

```
Agent Loop
    │
    ├── Tool Call: "shell" with command "ls -la"
    │
    ▼
┌───────────────────────────────────┐
│         RuntimeAdapter            │
│  ┌─────────┬─────────┬─────────┐ │
│  │ Native  │ Docker  │  WASM   │ │
│  │ Runtime │ Runtime │ Runtime │ │
│  └────┬────┴────┬────┴────┬────┘ │
└───────┼─────────┼─────────┼──────┘
        │         │         │
   ┌────▼────┐ ┌──▼───┐ ┌──▼────┐
   │ Process │ │ ctr  │ │ wasmr │
   │ spawn   │ │ exec │ │ exec  │
   └─────────┘ └──────┘ └───────┘
```

### Trait ‏RuntimeAdapter

تُنفّذ كل الواجهات الخلفية trait `RuntimeAdapter`:

```rust
#[async_trait]
pub trait RuntimeAdapter: Send + Sync {
    async fn execute(&self, command: &str, args: &[String],
        env: &HashMap<String, String>, working_dir: Option<&Path>,
        timeout: Duration) -> Result<ExecutionOutput>;
    async fn is_available(&self) -> bool;
    fn name(&self) -> &str;
}
```

يحتوي `ExecutionOutput` على `stdout` و`stderr` و`exit_code` و`duration`.

### الإعدادات

اختر الواجهة الخلفية لوقت التشغيل واضبطها في `config.toml`:

```toml
[runtime]
# Backend selection: "native" | "docker" | "wasm" | "auto"
backend = "auto"

# Global execution timeout (can be overridden per-tool).
default_timeout_secs = 60

# Maximum output size captured from stdout/stderr.
max_output_bytes = 1048576  # 1 MB

# Environment variable whitelist. Only these variables are
# passed to child processes (all backends).
env_whitelist = ["PATH", "HOME", "TERM", "LANG", "USER"]
```

#### الاكتشاف التلقائي

عندما تكون قيمة `backend = "auto"`، يختار PRX وقت التشغيل بناءً على التوفر:

1. إذا كان Docker يعمل ويمكن الوصول إليه، استخدم Docker
2. إذا كان وقت تشغيل WASM متاحًا، استخدم WASM للأدوات المتوافقة
3. ارجع إلى Native

يعمل الاكتشاف التلقائي مرة واحدة عند بدء التشغيل ويسجل الواجهة الخلفية المختارة.

### وقت تشغيل Native

يقوم وقت تشغيل Native بتشغيل الأوامر كعمليات أبناء محلية باستخدام `tokio::process::Command`. وهو أبسط وأسرع واجهة خلفية، دون تبعيات إضافية.

#### الإعدادات

```toml
[runtime]
backend = "native"

[runtime.native]
# Shell to use for command execution.
shell = "/bin/bash"

# Additional environment variables to set.
[runtime.native.env]
RUSTFLAGS = "-D warnings"
```

#### الخصائص

| Property | Value |
|----------|-------|
| Isolation | Process-level only (inherits user permissions) |
| Startup time | < 10ms |
| Filesystem access | Full (limited by user permissions and sandbox) |
| Network access | Full (limited by sandbox) |
| Dependencies | None |
| Platform | All (Linux, macOS, Windows) |

#### اعتبارات الأمان

لا يوفر وقت تشغيل Native عزلًا يتجاوز حدود عمليات Unix القياسية. تعمل الأوامر بنفس صلاحيات عملية PRX. احرص دائمًا على دمجه مع [نظام sandbox الفرعي](/ar/prx/security/#sandbox) عند تشغيل أوامر غير موثوقة:

```toml
[runtime]
backend = "native"

[security.sandbox]
backend = "bubblewrap"
allow_network = false
writable_paths = ["/tmp"]
```

### وقت تشغيل Docker

ينفّذ وقت تشغيل Docker الأوامر داخل حاويات مؤقتة. ينشئ كل تنفيذ حاوية جديدة، وينفذ الأمر، ويلتقط المخرجات، ثم يدمر الحاوية.

#### الإعدادات

```toml
[runtime]
backend = "docker"

[runtime.docker]
image = "debian:bookworm-slim"
socket = "/var/run/docker.sock"
memory_limit = "256m"
cpu_limit = "1.0"
pids_limit = 100
network = "none"          # "none" | "bridge" | "host"
mount_workspace = true
workspace_mount_path = "/workspace"
auto_pull = true
auto_remove = true
```

زمن الإقلاع يتراوح بين 500ms و2s حسب الصورة. يكون الوصول إلى نظام الملفات محدودًا بالحاوية إضافةً إلى الأحجام المركبة صراحة.

#### الأمان

يوفر وقت تشغيل Docker عزلًا قويًا افتراضيًا: عزل شبكة (`network = "none"`)، وحدود موارد (ذاكرة/CPU/PID)، ونظام ملفات جذري للقراءة فقط، وعدم استخدام وضع privileged، وإزالة تلقائية للحاوية بعد التنفيذ. تُدعَم تجاوزات الصورة لكل أداة عبر `[runtime.docker.tool_images]`.

### وقت تشغيل WASM

ينفّذ وقت تشغيل WASM (WebAssembly) الأدوات المترجمة إلى وحدات `.wasm`. يوفر WASM تنفيذًا قابلًا للنقل ومعزولًا مع تحكم دقيق بالقدرات عبر WASI (WebAssembly System Interface).

#### الإعدادات

```toml
[runtime]
backend = "wasm"

[runtime.wasm]
# WASM runtime engine: "wasmtime" | "wasmer"
engine = "wasmtime"

# Directory containing .wasm modules.
module_path = "~/.local/share/prx/wasm/"

# WASI capabilities granted to WASM modules.
[runtime.wasm.capabilities]
filesystem_read = ["/workspace"]
filesystem_write = ["/tmp"]
network = false
env_vars = ["HOME", "USER"]

# Maximum execution time for a single WASM call.
timeout_secs = 30

# Maximum memory allocation for WASM modules.
max_memory_mb = 128
```

#### الخصائص

| Property | Value |
|----------|-------|
| Isolation | WASM sandbox (capability-based) |
| Startup time | 10-50ms |
| Filesystem access | WASI pre-opened directories only |
| Network access | Configurable via WASI |
| Dependencies | `wasmtime` or `wasmer` runtime (conditional compile) |
| Platform | All (WASM is platform-independent) |

#### الترجمة الشرطية

يتم ترجمة وقت تشغيل WASM شرطيًا خلف علامة ميزة:

```bash
# Build PRX with WASM support
cargo build --release --features wasm-runtime
```

بدون علامة الميزة، لا تكون الواجهة الخلفية WASM متاحة، وستتجاوزها قيمة `backend = "auto"`.

#### نظام الإضافات

يشغّل وقت تشغيل WASM نظام الإضافات في PRX. يمكن تحميل skills الموزعة كوحدات `.wasm` ديناميكيًا دون الثقة بكود أصلي. سجّل أدوات WASM في `config.toml` تحت `[tools.custom.<name>]` مع `type = "wasm"` ومسار `module`.

### دالة المصنع

يستخدم PRX دالة مصنع (`create_runtime`) لاختيار الواجهة الخلفية عند بدء التشغيل. تطابق الدالة سلسلة `backend` المُعدّة مع تنفيذ `RuntimeAdapter` المناسب، وتتحقق من توفر الواجهة الخلفية (مثل تشغيل Docker daemon أو ترجمة محرك WASM).

### مصفوفة المقارنة

| Feature | Native | Docker | WASM |
|---------|--------|--------|------|
| Setup complexity | None | Docker daemon | Feature flag + modules |
| Startup latency | < 10ms | 500ms - 2s | 10-50ms |
| Isolation strength | Low | High | High |
| Resource control | OS limits | cgroups | WASM memory limits |
| Network isolation | Via sandbox | Built-in | WASI capability |
| Filesystem isolation | Via sandbox | Built-in | WASI pre-opens |
| Portability | Platform-native | OCI images | Platform-independent |
| Tool compatibility | All | All (with image) | WASM-compiled only |

### ملاحظات أمنية

- الواجهة الخلفية لوقت التشغيل طبقة دفاع وليست بديلًا عن [sandbox](/ar/prx/security/#sandbox). يعمل النظامان معًا: وقت التشغيل يوفر بيئة التنفيذ، وsandbox يضيف قيودًا على مستوى نظام التشغيل.
- يتطلب وقت تشغيل Docker الوصول إلى Docker socket، وهو مورد ذو صلاحيات عالية بحد ذاته. شغّل PRX تحت حساب خدمة مخصص.
- وحدات WASM لا تمتلك صلاحيات ضمنية. يجب منح كل قدرة (نظام الملفات، الشبكة، البيئة) صراحة.
- إعداد `env_whitelist` يطبق على كل الواجهات الخلفية. لا يتم تمرير مفاتيح API والأسرار مطلقًا إلى بيئات تنفيذ الأدوات.

### صفحات ذات صلة

- [بنية وقت تشغيل الوكيل](/ar/prx/agent/runtime)
- [Sandbox](/ar/prx/security/#sandbox)
- [Skillforge](/ar/prx/tools/integrations#skillforge)
- [عامل الجلسة](#session-worker)
- [نظرة عامة على الأدوات](/ar/prx/tools/)

---

## التعامل مع المحتوى متعدد الوسائط {#multimodal}

يدعم PRX المحتوى متعدد الوسائط -- الصور والصوت والفيديو -- عبر قنواته ومزوّدي LLM. يتعامل نظام الوسائط المتعددة مع اكتشاف نوع المحتوى، والتحويل بين الصيغ، وفرض قيود الحجم، والتفاوض على القدرات بين القنوات والمزوّدين.

### نظرة عامة

عندما يرسل المستخدم مرفق وسائط (صورة، رسالة صوتية، مستند) عبر قناة، فإن خط أنابيب الوسائط المتعددة:

1. **يكتشف** نوع المحتوى باستخدام bytes السحرية وامتداد الملف
2. **يتحقق** من المحتوى مقابل قيود الحجم والصيغة
3. **يحوّل** المحتوى إذا كان المزوّد الهدف لا يدعم الصيغة المصدر
4. **يرسل** المحتوى إلى مزوّد LLM كجزء من سياق المحادثة
5. **يتعامل** مع الوسائط في الاستجابة إذا كان المزوّد يولّد صورًا أو صوتًا

```
Channel Input                    Provider Output
  │                                  │
  ▼                                  ▼
┌──────────────┐              ┌──────────────┐
│ Content Type │              │ Response     │
│ Detection    │              │ Media        │
└──────┬───────┘              └──────┬───────┘
       │                             │
       ▼                             ▼
┌──────────────┐              ┌──────────────┐
│ Validation   │              │ Transcoding  │
│ & Limits     │              │ (if needed)  │
└──────┬───────┘              └──────┬───────┘
       │                             │
       ▼                             ▼
┌──────────────┐              ┌──────────────┐
│ Transcoding  │              │ Channel      │
│ (if needed)  │              │ Delivery     │
└──────┬───────┘              └──────────────┘
       │
       ▼
┌──────────────┐
│ Provider     │
│ Dispatch     │
└──────────────┘
```

### أنواع المحتوى المدعومة

#### الصور

| Format | Detection | Send to Provider | Receive from Provider |
|--------|-----------|-----------------|----------------------|
| JPEG | Magic bytes `FF D8 FF` | Yes | Yes |
| PNG | Magic bytes `89 50 4E 47` | Yes | Yes |
| GIF | Magic bytes `47 49 46` | Yes (first frame) | No |
| WebP | RIFF header + `WEBP` | Yes | Yes |
| BMP | Magic bytes `42 4D` | Transcoded to PNG | No |
| TIFF | Magic bytes `49 49` or `4D 4D` | Transcoded to PNG | No |
| SVG | XML detection | Rasterized to PNG | No |

#### الصوت

| Format | Detection | Transcription | Provider Input |
|--------|-----------|--------------|----------------|
| OGG/Opus | OGG header | Yes (via STT) | Transcribed text |
| MP3 | ID3/sync header | Yes (via STT) | Transcribed text |
| WAV | RIFF + `WAVE` | Yes (via STT) | Transcribed text |
| M4A/AAC | ftyp box | Yes (via STT) | Transcribed text |
| WebM | EBML header | Yes (via STT) | Transcribed text |

#### الفيديو

| Format | Detection | Processing |
|--------|-----------|------------|
| MP4 | ftyp box | Extract keyframes + audio track |
| WebM | EBML header | Extract keyframes + audio track |
| MOV | ftyp box | Extract keyframes + audio track |

يتم تفكيك ملفات الفيديو إلى صور keyframes ومسار صوتي. تُرسل keyframes كصور ويتم تفريغ الصوت إلى نص.

### اكتشاف نوع المحتوى

يستخدم الاكتشاف أسلوبًا من مرحلتين:

1. **Magic bytes** -- يتم فحص أول 16 بايت من الملف مقابل تواقيع معروفة
2. **File extension** -- إذا كانت bytes السحرية غير حاسمة، يُستخدم امتداد الملف كخيار احتياطي
3. **MIME type header** -- للمحتوى المستلَم عبر HTTP، يتم الرجوع إلى ترويسة `Content-Type`

تحدد نتيجة الاكتشاف خط المعالجة الذي سيتعامل مع المحتوى.

### الإعدادات

```toml
[multimodal]
enabled = true

[multimodal.images]
max_size_bytes = 20_971_520      # 20 MB
max_resolution = "4096x4096"     # maximum width x height
auto_resize = true               # resize images exceeding max_resolution
resize_quality = 85              # JPEG quality for resized images (1-100)
strip_exif = true                # remove EXIF metadata for privacy

[multimodal.audio]
max_size_bytes = 26_214_400      # 25 MB
max_duration_secs = 300          # 5 minutes
stt_provider = "whisper"         # "whisper", "deepgram", or "provider" (use LLM provider's STT)
stt_model = "whisper-1"
stt_language = "auto"            # "auto" for language detection, or ISO 639-1 code

[multimodal.video]
max_size_bytes = 104_857_600     # 100 MB
max_duration_secs = 120          # 2 minutes
keyframe_interval_secs = 5       # extract one keyframe every 5 seconds
max_keyframes = 20               # maximum keyframes to extract
extract_audio = true             # transcribe audio track
```

### مرجع الإعدادات

#### الصور

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `max_size_bytes` | `u64` | `20971520` | Maximum image file size (20 MB) |
| `max_resolution` | `String` | `"4096x4096"` | Maximum image dimensions (WxH) |
| `auto_resize` | `bool` | `true` | Automatically resize oversized images |
| `resize_quality` | `u8` | `85` | JPEG quality for resized images (1--100) |
| `strip_exif` | `bool` | `true` | Remove EXIF metadata from images |

#### الصوت

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `max_size_bytes` | `u64` | `26214400` | Maximum audio file size (25 MB) |
| `max_duration_secs` | `u64` | `300` | Maximum audio duration (5 minutes) |
| `stt_provider` | `String` | `"whisper"` | Speech-to-text provider |
| `stt_model` | `String` | `"whisper-1"` | STT model name |
| `stt_language` | `String` | `"auto"` | Language hint for transcription |

#### الفيديو

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `max_size_bytes` | `u64` | `104857600` | Maximum video file size (100 MB) |
| `max_duration_secs` | `u64` | `120` | Maximum video duration (2 minutes) |
| `keyframe_interval_secs` | `u64` | `5` | Seconds between extracted keyframes |
| `max_keyframes` | `usize` | `20` | Maximum number of keyframes to extract |
| `extract_audio` | `bool` | `true` | Transcribe the video's audio track |

### قدرات المزوّدين

لا تدعم كل مزوّدات LLM أنواع الوسائط نفسها. يقوم PRX بالتفاوض على القدرات تلقائيًا:

| Provider | Image Input | Image Output | Audio Input | Native Multimodal |
|----------|------------|-------------|-------------|-------------------|
| Anthropic (Claude) | Yes | No | No (transcribe first) | Yes (vision) |
| OpenAI (GPT-4o) | Yes | Yes (DALL-E) | Yes (Whisper) | Yes |
| Google (Gemini) | Yes | Yes (Imagen) | Yes | Yes |
| Ollama (LLaVA) | Yes | No | No | Yes (vision) |
| AWS Bedrock | Varies by model | Varies | No | Varies |

عندما لا يدعم مزوّد نوع وسائط بشكل أصلي، يطبّق PRX معالجة احتياطية:

- **Image not supported** -- يتم وصف الصورة باستخدام نموذج يدعم الرؤية، ثم يُرسل الوصف كنص
- **Audio not supported** -- يتم تفريغ الصوت باستخدام مزوّد STT المُعد، ثم يُرسل النص المفرغ
- **Video not supported** -- تُرسل keyframes وتفريغ الصوت كرسالة مركبة

### حدود الوسائط في القنوات

كل قناة تفرض قيودها الخاصة على حجم الملفات والصيغ:

| Channel | Max Upload | Max Download | Supported Formats |
|---------|-----------|-------------|-------------------|
| Telegram | 50 MB | 20 MB | Images, audio, video, documents |
| Discord | 25 MB (free) | 25 MB | Images, audio, video, documents |
| WhatsApp | 16 MB (media) | 16 MB | JPEG, PNG, MP3, MP4, PDF |
| QQ | 20 MB | 20 MB | Images, audio, documents |
| DingTalk | 20 MB | 20 MB | Images, audio, documents |
| Lark | 25 MB | 25 MB | Images, audio, video, documents |
| Matrix | Homeserver dependent | Homeserver dependent | All common formats |
| Email | 25 MB (typical) | 25 MB | All via MIME attachments |
| CLI | Filesystem limit | Filesystem limit | All formats |

يفرض PRX حدود القناة قبل محاولة إرسال الاستجابة. إذا تجاوزت صورة أو ملف مولَّد حد القناة، يتم ضغطه أو تقديم رابط تنزيل بدلًا من ذلك.

### خط أنابيب التحويل بين الصيغ

عند الحاجة إلى تحويل الصيغة، يستخدم PRX خط الأنابيب التالي:

1. **Image transcoding** -- يتم التعامل معه بواسطة crate `image` (Rust خالص بلا تبعيات خارجية)
2. **Audio transcoding** -- يتم التعامل معه بواسطة FFmpeg إذا كان مثبتًا، وإلا يرجع إلى مفككات أصلية للصيغ الشائعة
3. **Video keyframe extraction** -- يتطلب FFmpeg

#### اكتشاف FFmpeg

يكتشف PRX وجود FFmpeg تلقائيًا عند بدء التشغيل:

```bash
prx doctor multimodal
```

Output:

```
Multimodal Support:
  Images: OK (native)
  Audio transcoding: OK (ffmpeg 6.1 detected)
  Video processing: OK (ffmpeg 6.1 detected)
  STT provider: OK (whisper-1 via OpenAI)
```

إذا لم يكن FFmpeg مثبتًا، فسيكون تحويل الصوت ومعالجة الفيديو محدودين بالصيغ المدعومة أصلاً.

### القيود

- تتطلب معالجة الفيديو تثبيت FFmpeg على النظام
- قد تزيد ملفات الوسائط الكبيرة استهلاك رموز LLM بشكل ملحوظ (خصوصًا عند تعدد keyframes)
- بعض المزوّدين يفرضون رسومًا إضافية على استدعاءات واجهات الرؤية/متعددة الوسائط
- البث الصوتي الآني (محادثة صوتية مباشرة) غير مدعوم بعد
- الصور المولدة من المزوّدين (DALL-E, Imagen) تخضع لسياسة المحتوى الخاصة بالمزوّد
- يستخدم تحويل SVG إلى صور نقطية مُصيّرًا أساسيًا؛ وقد لا تُعرض ملفات SVG المعقدة بدقة

### صفحات ذات صلة

- [وقت تشغيل الوكيل](/ar/prx/agent/runtime) -- كيف يتدفق محتوى الوسائط عبر حلقة الوكيل
- [نظرة عامة على القنوات](/ar/prx/channels/) -- التعامل مع الوسائط حسب القناة
- [نظرة عامة على المزوّدين](/ar/prx/providers/) -- قدرات الوسائط المتعددة لدى المزوّدين
- [واجهة التضمينات الخلفية](/ar/prx/memory/retrieval#embeddings) -- نماذج التضمين للذاكرة
