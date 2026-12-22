# مرجع المنفّذين

توثّق هذه الصفحة أنواع المنفّذين الخمسة كلها بالتفصيل، بما في ذلك حقول إعداداتها وسلوكها وأمثلة عليها.

لا يمر أي منفّذ عبر صدفة (shell): يُشغَّل كل أمر مباشرة مع وسائطه، لذا يجب أن يسمّي `command` ملفًا تنفيذيًا واحدًا (مسارًا، أو اسمًا يُعثر عليه في `PATH` الخاص بالخدمة) ولا يمكنه حمل وسائط إضافية أو صياغة صدفة.

## openclaw

يرسل الإشعارات عبر منصات المراسلة (مثل Signal أو Telegram) من خلال OpenClaw CLI.

**كيف يعمل:** يشغّل `{command} --channel {channel} --target {target} --message {message}`، حيث `{message}` هو [`message_template`](index.md#message-templates) بعد تصييره. تنتهي مهلة العملية الفرعية بعد `runtime.http_timeout_secs` أو 60 ثانية، أيهما أكبر.

**الإعدادات:**

```toml
[[agents]]
id = "my-openclaw"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {key}: {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"   # The OpenClaw executable
channel = "signal"                     # Passed as --channel
target = "+1234567890"                 # Passed as --target
```

**الحقول:**

| الحقل | مطلوب | الوصف |
|-------|----------|-------------|
| `command` | نعم | الملف التنفيذي لـ OpenClaw |
| `channel` | نعم | قيمة `--channel`، تُمرَّر دون تغيير |
| `target` | نعم | قيمة `--target` (رقم هاتف، معرّف مجموعة، إلخ) |

**النتيجة:** `ok: <stdout>` عند رمز الخروج 0، و`error: <stderr>` عند رمز خروج غير صفري، و`exec_error: <reason>` عندما يتعذر بدء العملية أو تنتهي مهلتها.

---

## sylvode

يرسل الرسائل عبر بنية المراسلة التحتية لـ Sylvode. يدعم وضعين: HTTP API (خدمة Signal) أو أمر CLI. عند تعيين `signal_api` يُستخدم ويُتجاهل `command`.

**الوضع 1: Signal API**

يرسل طلب POST بصيغة JSON إلى HTTP API لخدمة Signal:

```toml
[[agents]]
id = "my-sylvode"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"  # Signal daemon HTTP API base URL
account = "+1234567890"                 # Sender account, part of the URL path
target = "+0987654321"                  # Recipient phone number or UUID
```

طلب HTTP المُرسَل إلى Signal API (المهلة `runtime.http_timeout_secs`):

```
POST {signal_api}/api/v1/send/{account}
Content-Type: application/json

{
  "recipients": ["{target}"],
  "message": "..."
}
```

تُزال الشرطة المائلة `/` اللاحقة في `signal_api`؛ ويؤدي غياب `account` إلى ترك ذلك الجزء من المسار فارغًا.

**الوضع 2: أمر CLI**

يُستخدم عندما لا يكون `signal_api` معيَّنًا. يشغّل `{command} --channel {channel} --target {target} --message {message}`، بقاعدة المهلة نفسها المطبَّقة على `openclaw`:

```toml
[agents.sylvode]
command = "/usr/local/bin/sylvode-send"
channel = "signal"
target = "+0987654321"
```

**الحقول:**

| الحقل | مطلوب | الوصف |
|-------|----------|-------------|
| `signal_api` | لا | عنوان URL الأساسي لـ HTTP API لخدمة Signal |
| `account` | لا | حساب المُرسِل (يُستخدم مع `signal_api`) |
| `target` | نعم | رقم هاتف المستلم أو UUID الخاص به |
| `channel` | لا | قيمة `--channel` في وضع CLI (الافتراضي: `signal`) |
| `command` | لا | الملف التنفيذي المستخدم عندما لا يكون `signal_api` معيَّنًا |

إذا لم يُعيَّن `signal_api` ولا `command`، تكون نتيجة التوزيع `sylvode config needs either signal_api or command`.

**النتيجة:** `ok` عند النجاح؛ و`error: <status> <body>` لاستجابة API بحالة غير 2xx، و`error: <reason>` لطلب فاشل أو رمز خروج غير صفري؛ و`exec_error: <reason>` عندما يتعذر بدء الأمر أو تنتهي مهلته.

---

## webhook

يمرّر حمولة webhook إلى نقطة نهاية HTTP. مفيد للربط المتسلسل مع مستقبِل webhook آخر أو API مخصص.

**كيف يعمل:** يرسل طلب `POST` بصيغة JSON إلى عنوان URL المُهيّأ مع الحمولة المحلَّلة كمحتوى (المهلة `runtime.http_timeout_secs`). يُعاد تسلسل المحتوى، لذا يحمل JSON نفسه لكن ليس بالضرورة البايتات نفسها التي وصل بها التسليم (تخرج مفاتيح الكائنات بترتيب أبجدي). لا يُستخدم `message_template`. لا تُعاد محاولة الطلبات.

```toml
[[agents]]
id = "hook-forward"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-signing-secret"  # Optional: sign outbound requests
```

**الحقول:**

| الحقل | مطلوب | الوصف |
|-------|----------|-------------|
| `url` | نعم | عنوان URL الوجهة |
| `secret` | لا | سر HMAC-SHA256 للتوقيع الصادر |

عند تعيين `secret`، يحمل الطلب `X-Webhook-Signature: sha256=<hex>`، وهو HMAC-SHA256 على المحتوى المُرسَل بالضبط، حتى يتمكن المستقبِل من التحقق منه.

**النتيجة:** `webhook: <status>` مع حالة HTTP الخاصة بالهدف، مثل `webhook: 200 OK` (يُبلَّغ عن أي حالة بهذه الطريقة، بما في ذلك `4xx` و`5xx`)، أو `webhook_error: <reason>` عندما يتعذر إرسال الطلب.

---

## custom

يشغّل أمرًا مع تمرير الرسالة المُصيَّرة كآخر وسيط له. مفيد للتكاملات المخصصة أو التسجيل أو تشغيل سكربتات خارجية.

**كيف يعمل:** يشغّل `{command} {args...} {message}`، حيث `{message}` هو [`message_template`](index.md#message-templates) بعد تصييره، ويُمرَّر كوسيط واحد دون أي اقتباس أو تهريب خاص بالصدفة. تُمرَّر إدخالات `args` حرفيًا؛ ولا تُستبدل العناصر النائبة فيها. قاعدة المهلة هي نفسها المطبَّقة على `openclaw`.

```toml
[[agents]]
id = "custom-logger"
name = "Log to File"
agent_type = "custom"
message_template = "{event} | {key} | {title}"

[agents.custom]
command = "/usr/local/bin/log-event.sh"
args = ["--format", "text"]  # Optional arguments placed before the message
```

**الحقول:**

| الحقل | مطلوب | الوصف |
|-------|----------|-------------|
| `command` | نعم | الملف التنفيذي المراد تشغيله |
| `args` | لا | وسائط توضع قبل الرسالة |

**النتيجة:** stdout الخاص بالأمر، أيًّا كان رمز خروجه؛ و`custom_error: <reason>` عندما يتعذر بدؤه أو تنتهي مهلته.

**ملاحظة أمنية:** يعمل الأمر بصلاحيات الخدمة ويتلقى نصًا مأخوذًا من الحمولة كوسيط. تأكد من أن الملف التنفيذي موثوق ويتعامل مع تلك المدخلات بأمان.

---

## cli {#cli}

يشغّل وكيل برمجة بالذكاء الاصطناعي على المهمة. هذا هو أقوى أنواع المنفّذين، وهو مصمم لتغييرات الشيفرة المؤتمتة وحل المهام.

**يتطلب:** `features.cli_enabled = true`. ويُحظر عندما يكون `SYLVODE_WEBHOOK_SAFE_MODE` مفعّلًا؛ وتكون النتيجة حينئذ `cli disabled by feature flag or safe mode`.

**المنفّذون المدعومون (القائمة البيضاء):**

| المنفّذ | الملف التنفيذي | الأمر |
|----------|--------|---------|
| `codex` | `codex` | `codex exec --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check <prompt>` |
| `claude-code` | `claude` | `claude -p <prompt> --permission-mode bypassPermissions [--mcp-config <mcp_config_path>]` |
| `opencode` | `opencode` | `opencode run <prompt>` |

يُرفض أي منفّذ آخر بـ `executor not allowed: <name>`. يُمرَّر الموجّه كوسيط واحد. تعمل العملية مع إغلاق stdin، في `workdir` (أو دليل عمل الخدمة)، مع إضافة `env_vars` وإزالة `CLAUDECODE` / `CLAUDE_CODE_ENTRYPOINT` من بيئتها. تتخطى هذه الأوامر مطالبات الموافقة وبيئات العزل الخاصة بالوكلاء أنفسهم، لذا شغّل الخدمة بحساب يُسمح له بتغيير `workdir`.

**التنفيذ:** بالنسبة لتسليم إلى `POST /webhook`، يُشغَّل الوكيل في الخلفية وتُعاد استجابة HTTP فورًا بنتيجة مثل:

```
cli agent spawned in background run_id=run-1791211547677 issue_id=42 executor=codex
```

ينتهي التشغيل بـ `success` (رمز الخروج 0)، أو `failed` (رمز خروج غير صفري، أو تعذّر بدء العملية)، أو `timeout` (لا تزال تعمل بعد `timeout_secs`؛ فتُقتل العملية). تُسجَّل النتيجة بـ `CLI agent completed` أو `CLI agent failed`، ويُبلَّغ عنها عبر رد النداء عند تفعيله. لا يقيّد `runtime.cli_max_concurrency` إلا المهام الواردة عبر [النفق](../tunnel/index.md).

**الإعدادات:**

```toml
[features]
cli_enabled = true
callback_enabled = true  # Required for callbacks and state transitions

[[agents]]
id = "my-coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"               # One of: codex, claude-code, opencode
workdir = "/opt/projects/backend"      # Working directory for the CLI tool
timeout_secs = 900                     # Timeout in seconds (default: 900)
max_output_chars = 12000               # Characters kept from the end of stdout/stderr (default: 12000)
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"

# State transitions (requires callback_enabled and callback_url)
update_state_on_start = "in_progress"  # Set issue state when the task starts
update_state_on_success = "done"       # Set issue state on success (see the lifecycle below)
update_state_on_fail = "todo"          # Set issue state on failure or timeout

# Callback configuration
callback = "mcp"                       # Callback mode: "mcp" (default) or "api"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"             # Sent as Authorization: Bearer <token>

# MCP closed loop
skip_callback_state = false            # true: callbacks never set the issue state
# mcp_instructions = "..."            # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# Extra environment variables for the executor subprocess
# [agents.cli.env_vars]
# HTTPS_PROXY = "http://proxy.internal:3128"
```

**الحقول:**

| الحقل | مطلوب | الافتراضي | الوصف |
|-------|----------|---------|-------------|
| `executor` | نعم | -- | `codex` أو `claude-code` أو `opencode` |
| `workdir` | لا | دليل عمل الخدمة | دليل عمل العملية |
| `timeout_secs` | لا | `900` | مهلة العملية بالثواني |
| `max_output_chars` | لا | `12000` | عدد الأحرف المحتفَظ بها من نهاية stdout ومن نهاية stderr |
| `prompt_template` | لا | انظر أدناه | الموجّه المُمرَّر إلى أداة CLI |
| `update_state_on_start` | لا | -- | حالة المهمة المُرسَلة مع رد نداء البدء |
| `update_state_on_success` | لا | -- | حالة المهمة المُرسَلة مع رد نداء النجاح |
| `update_state_on_fail` | لا | -- | حالة المهمة المُرسَلة مع رد نداء الفشل أو انتهاء المهلة |
| `callback` | لا | `mcp` | وضع رد النداء (`mcp` أو `api`) |
| `callback_url` | لا | -- | عنوان URL لرد النداء؛ لا يُرسل أي رد نداء بدونه |
| `callback_token` | لا | -- | رمز Bearer لرد النداء |
| `skip_callback_state` | لا | `false` | عدم إرسال أي حالة مع ردود النداء أبدًا (يدير الذكاء الاصطناعي الحالة عبر MCP) |
| `mcp_instructions` | لا | مدمجة | تعليمات MCP المُلحقة بالموجّه |
| `mcp_config_path` | لا | -- | ملف إعدادات MCP المُمرَّر إلى `claude-code` عبر `--mcp-config` |
| `env_vars` | لا | `{}` | متغيرات بيئة إضافية للعملية الفرعية للمنفّذ |

**العناصر النائبة في قالب الموجّه:**

| العنصر النائب | المصدر | في حال الغياب |
|-------------|--------|------------|
| `{issue_id}` | `data.issue.id`، ثم `payload.issue_id`، `issue_id`، أو `reference_id` عندما يكون `reference_type` هو `work_item` | `unknown` |
| `{title}` | `data.issue.title`، ثم `payload.issue_title`، `issue_title`، `title` | `untitled` |
| `{reason}` | `bot_context.trigger_reason`، ثم `trigger_kind`، `payload.trigger`، `task_type` | `unknown` |
| `{event}` | `event`، ثم مصادر الأحداث الأخرى المدرجة تحت [قوالب الرسائل](index.md#message-templates) | `unknown` |
| `{project_id}` | مصادر `project_id`، ثم `project.id` | `<project_id>` |
| `{form_id}`، `{form_key}`، `{record_id}` | حقول النموذج في الحمولة | `<form_id>`، `<form_key>`، `<record_id>` |

لا تُستبدل العناصر النائبة الأخرى الخاصة بالرسائل مثل `{key}` أو `{actor}` في الموجّهات. **عيّن `prompt_template` دائمًا:** عند حذفه، تكون القيمة الافتراضية المدمجة في الإصدار الحالي هي النص الحرفي `Fix issue ISSUE_ID: TITLE` / `Context: REASON`، الذي لا تُستبدل علاماته.

**ردود النداء:**

لا يُرسل رد النداء إلا عندما يكون `features.callback_enabled = true` و`callback_url` معيَّنًا؛ وإلا يُتخطى بصمت. يُسجَّل رد النداء الفاشل (`start callback failed: ...` أو `final callback failed: ...`) ولا يؤثر في التشغيل. تستخدم الطلبات `runtime.http_timeout_secs`.

عندما يكون `callback = "mcp"`، يكون كل رد نداء طلبًا واحدًا أو أكثر من طلبات JSON-RPC 2.0 من نوع `tools/call` تُرسل إلى `callback_url` مع `Authorization: Bearer <callback_token>`:

- **البدء:** `work_items.update` مع `work_item_id` و`state` (فقط عند تعيين حالة بدء)
- **النتيجة:** `comments.create` مع `work_item_id` وتقرير تنفيذ بوصفه `content`، ثم `work_items.update` عندما تنطبق حالة

رد نداء بدء التُقط من تشغيل حقيقي:

```json
{"id":1,"jsonrpc":"2.0","method":"tools/call","params":{"arguments":{"state":"in_progress","work_item_id":"42"},"name":"work_items.update"}}
```

يبدو محتوى التعليق هكذا:

```
**Agent Execution Report**
- Executor: codex
- Status: failed
- Duration: 1ms
- Exit code: 1

**Output:**
<stdout tail>

**Stderr:**
<stderr tail>
```

تُحتسب الاستجابة بحالة غير 2xx، أو `error` من JSON-RPC، أو نتيجة أداة مع `isError: true`، رد نداء فاشلًا (يُقرأ محتوى الاستجابة بصيغة JSON وبصيغة SSE `data:` كلتيهما).

عندما يكون `callback = "api"`، ترسل الخدمة كائن JSON إلى `callback_url` مع `Authorization: Bearer <callback_token>` والترويستين `X-Sylvode-MCP-Surface: cli` و`X-OpenPR-MCP-Surface: cli` (الترويسة القديمة، وتُرسل بالقيمة نفسها طوال 1.x). رد نداء نتيجة حقيقي:

```json
{"issue_id":"42","run_id":"run-1791211547677","executor":"codex","status":"failed","summary":"cli execution failed","exit_code":1,"duration_ms":2,"stdout_tail":"fake codex stdout\n","stderr_tail":"fake codex stderr\n","state":"todo"}
```

يحمل رد نداء البدء `"status":"started"` و`"summary":"task started"` و`exit_code` بقيمة `null` وأذيالًا فارغة. ويُحتسب محتوى الاستجابة بالصيغة `{"code": <non-zero>, "message": ...}` رد نداء فاشلًا.

**دورة حياة انتقالات الحالة:**

بالنسبة لمهمة تصل عبر `POST /webhook`:

```
Event received
    |
    v
[update_state_on_start] --> start callback, issue state = "in_progress"
    |
    v
CLI tool runs in the background (up to timeout_secs)
    |
    +-- success --> no callback
    |
    +-- failure --> [update_state_on_fail] --> result callback, issue state = "todo"
    |
    +-- timeout --> [update_state_on_fail] --> result callback, issue state = "todo"
```

على هذا المسار لا يرسل التشغيل الناجح أي رد نداء، لذا لا يُطبَّق `update_state_on_success`؛ ويُتوقع من الوكيل أن يُبلغ عن النجاح بنفسه، مثلًا عبر MCP. أما بالنسبة لمهمة تصل عبر [النفق](../tunnel/index.md)، فيُرسل رد نداء بالنتيجة لكل نتيجة، مع `update_state_on_success` عند النجاح.

عندما يكون `skip_callback_state = true`، لا يحمل أي رد نداء حالة: لا يُرسل رد نداء البدء، ولا يرسل التشغيل عبر مسار webhook أي رد نداء بالنتيجة على الإطلاق، ولا يزال التشغيل عبر النفق يرسل رد نداء النتيجة الخاص به دون حالة.

---

### أتمتة MCP ذات الحلقة المغلقة {#mcp-closed-loop-automation}

عندما تكون أدوات MCP الخاصة بـ Sylvode متاحة لوكيل الذكاء الاصطناعي، يستطيع قراءة سياق المهمة الكامل، وإصلاح المشكلة، وكتابة النتائج بنفسه، مكوّنًا حلقة مغلقة.

**كيف يعمل:**

1. يستقبل sylvode-webhook حدث webhook لمهمة بوت
2. يبني الموجّه من `prompt_template` ويُلحق به تعليمات MCP (الافتراضية أو المخصصة)
3. يعمل منفّذ CLI بإعدادات عميل MCP الخاصة به (بالنسبة لـ `claude-code`، مع `mcp_config_path` اختياريًا)
4. يستخدم وكيل الذكاء الاصطناعي أدوات MCP لقراءة تفاصيل المهمة، وتغيير الشيفرة، ونشر التعليقات، وتحديث الحالة
5. مع `skip_callback_state = true`، لا تعيّن ردود النداء حالة المهمة أبدًا، لذا لا تتنافس مع الوكيل

**متى تُلحق التعليمات:** عند تهيئة `mcp_instructions` أو `mcp_config_path` أو `env_vars` غير فارغ. التعليمات الافتراضية هي:

```
## MCP Integration

You have Sylvode MCP tools available. Use them to get full issue context before working:

1. Call `work_items.get` with work_item_id="{issue_id}" to read full issue details (title, description, state, priority, assignee)
2. Call `comments.list` with work_item_id="{issue_id}" to read all comments and discussion
3. Call `work_items.list_labels` with work_item_id="{issue_id}" to read labels

After completing your work:

4. Call `comments.create` with work_item_id="{issue_id}" to post a summary of what you did
5. Call `work_items.update` with work_item_id="{issue_id}" and state="done" if the fix is complete
```

بالنسبة لحدث نموذج (حمولة تحمل مفتاح نموذج أو معرّف نموذج، أو حدث يبدأ بـ `form.` أو `print_job.`)، تُستخدم بدلًا من ذلك تعليمات افتراضية موجّهة للنماذج تستخدم `forms.get` و`form_records.get` و`events.tail`، ويُضاف قسم "Universal Form Context". وعندما تحمل الحمولة معرّف مشروع (يحمل تسليم Sylvode دائمًا `project.id`)، يُضاف قسم "Project MCP Context" يطلب من الوكيل استدعاء `context.get_project` أولًا.

يمكنك استبدال التعليمات الافتراضية بـ `mcp_instructions`؛ وتُستبدل فيها `{issue_id}` و`{project_id}` و`{form_id}` و`{form_key}` و`{record_id}` و`{event}`.

**إعداد MCP:**

يقرأ خادم MCP في Sylvode عنوان API الخاص به ورمز البوت ومساحة العمل من القسم `[mcp]` في ملف الإعدادات الخاص به (`api_url`، `bot_token`، `workspace_id`، `transport`، `bind_addr`)، وليس من متغيرات البيئة. وجّه عميل MCP الخاص بالوكيل إليه بمسار مطلق؛ راجع `config/sylvode.example.toml` في [مستودع Sylvode](https://github.com/sylvode/sylvode).

بالنسبة لـ **Codex**، أضف إلى `~/.codex/config.toml`:

```toml
[mcp_servers.sylvode]
type = "stdio"
command = "/path/to/mcp-server"
args = ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
```

بالنسبة لـ **Claude Code**، أضف إلى `~/.claude.json`:

```json
"sylvode": {
  "type": "stdio",
  "command": "/path/to/mcp-server",
  "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
}
```

**مسار إعدادات MCP** (`mcp_config_path`):

بالنسبة للمنفّذ `claude-code`، يمكن إعطاء إعدادات MCP غير عامة لكل وكيل:

```toml
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
```

يضيف هذا `--mcp-config /etc/sylvode-webhook/mcp-config.json` إلى الأمر `claude`. أما بالنسبة لـ `codex` و`opencode` فهو يفعّل تعليمات MCP فقط.

**ردود نداء MCP:** يحتاج `callback = "mcp"` إلى بروتوكول النقل HTTP لخادم MCP (`transport = "http"`)؛ ونقطة نهاية JSON-RPC الخاصة به هي `POST /mcp/rpc` على `bind_addr` (الافتراضي `127.0.0.1:8090`). يجب أن يحمل كل طلب على بروتوكول النقل ذلك رمز البوت الخاص بالمستدعي نفسه، لذا عيّن `callback_token` إلى رمز بوت لمساحة العمل (`opr_...`).

**متغيرات البيئة** (`env_vars`):

متغيرات إضافية للعملية الفرعية للمنفّذ، مثل وكيل (proxy). وهي ليست وسيلة لتهيئة خادم MCP في Sylvode.

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```
