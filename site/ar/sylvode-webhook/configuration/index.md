# مرجع الإعدادات

يستخدم Sylvode Webhook ملف إعدادات TOML واحدًا. افتراضيًا يقرأ `config.toml` في دليل العمل الحالي؛ ومرّر مسارًا آخر بوصفه الوسيط الوحيد في سطر الأوامر. يُقرأ الملف مرة واحدة عند بدء التشغيل، لذا أعد تشغيل الخدمة بعد تغييره.

## المخطط الكامل

```toml
# ─── Server ───────────────────────────────────────────────
[server]
listen = "0.0.0.0:9090"               # Required. Bind address and port

# ─── Security (section required) ──────────────────────────
[security]
webhook_secrets = ["secret1", "secret2"]  # HMAC-SHA256 secrets, tried in order (default: [])
allow_unsigned = false                     # Skip signature verification (default: false)

# ─── Feature Flags ────────────────────────────────────────
[features]
tunnel_enabled = false                 # Enable the WSS tunnel subsystem (default: false)
cli_enabled = false                    # Enable the cli agent type (default: false)
callback_enabled = false               # Enable cli callbacks (default: false)

# ─── Runtime Tuning ───────────────────────────────────────
[runtime]
cli_max_concurrency = 1                # Max concurrent cli tasks from the tunnel (default: 1)
http_timeout_secs = 15                 # Outbound HTTP timeout (default: 15)
tunnel_reconnect_backoff_max_secs = 60 # Max tunnel reconnect backoff (default: 60)

# ─── WSS Tunnel (optional) ────────────────────────────────
[tunnel]
enabled = false                        # Enable this tunnel instance (default: false)
url = "wss://control.example.com/ws"   # ws:// or wss:// URL
agent_id = "my-agent"                  # Required when enabled; no default
auth_token = "bearer-token"            # Required when enabled; sent as Authorization: Bearer
reconnect_secs = 3                     # Base reconnect interval (default: 3, at least 1 is used)
heartbeat_secs = 20                    # Heartbeat interval (default: 20, at least 3 is used)
hmac_secret = "envelope-signing-key"   # Optional envelope HMAC secret
require_inbound_sig = false            # Reject inbound envelopes without sig (default: false)

# ─── Agents ───────────────────────────────────────────────

# --- OpenClaw Agent ---
[[agents]]
id = "notify-signal"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "signal"
target = "+1234567890"

# --- Sylvode Agent (HTTP API mode) ---
[[agents]]
id = "sylvode-signal"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"
account = "+1234567890"
target = "+0987654321"

# --- Sylvode Agent (CLI mode) ---
[[agents]]
id = "sylvode-cli"
name = "Sylvode CLI"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
command = "/usr/local/bin/sylvode-send"  # A single executable, see the Executor Reference
channel = "signal"
target = "+0987654321"

# --- Webhook Agent ---
[[agents]]
id = "forward-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-hmac-secret"        # Optional: sign outbound requests

# Optional route constraints for this agent; empty or omitted lists mean "no constraint"
[agents.route]
bot_agent_types = ["webhook"]
events = ["issue.assigned", "comment.created"]

# --- Custom Agent ---
[[agents]]
id = "custom-script"
name = "Custom Script"
agent_type = "custom"
message_template = "{event}|{key}|{title}"

[agents.custom]
command = "/usr/local/bin/handle-event.sh"
args = ["--format", "text"]            # The rendered message is appended as the last argument

# --- CLI Agent ---
[[agents]]
id = "ai-coder"
name = "AI Coder"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 900
max_output_chars = 12000
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
update_state_on_start = "in_progress"
update_state_on_success = "done"
update_state_on_fail = "todo"
callback = "mcp"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"
skip_callback_state = false               # Set true when the AI manages state via MCP
# mcp_instructions = "..."               # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# [agents.cli.env_vars]                   # Extra environment variables for the executor
# HTTPS_PROXY = "http://proxy.internal:3128"
```

## مرجع الأقسام

### `[server]`

| الحقل | النوع | مطلوب | الافتراضي | الوصف |
|-------|------|----------|---------|-------------|
| `listen` | سلسلة نصية | نعم | -- | عنوان ربط TCP بالصيغة `host:port` |

### `[security]`

القسم نفسه مطلوب، حتى لو احتفظ الحقلان كلاهما بقيمتيهما الافتراضيتين.

| الحقل | النوع | مطلوب | الافتراضي | الوصف |
|-------|------|----------|---------|-------------|
| `webhook_secrets` | مصفوفة من السلاسل النصية | لا | `[]` | أسرار HMAC-SHA256 الصالحة للتحقق من الطلبات الواردة. يُجرَّب كل سر بالترتيب حتى يتطابق أحدها، لذا يمكن تهيئة عدة أسرار أثناء تدوير المفاتيح. |
| `allow_unsigned` | قيمة منطقية | لا | `false` | عندما تكون `true`، لا تُقرأ ترويسات التوقيع إطلاقًا ويُقبل كل طلب. **للتطوير فقط.** |

**التحقق من التوقيع.** التوقيع هو HMAC-SHA256 لمحتوى الطلب الخام، ويُرسل بالصيغة `sha256=<hex>` (البادئة `sha256=` اختيارية). ويُقبل في أيٍّ من هذه الترويسات:

| الترويسة | الحالة |
|--------|--------|
| `X-Sylvode-Signature` | قياسية |
| `X-Webhook-Signature` | قياسية؛ وهي الترويسة التي يرسلها Sylvode API |
| `X-OpenPR-Signature` | قديمة؛ تُقبل مع إشعار إهمال على stderr، ولن تُزال قبل v2.0 |

لا توجد أسبقية بينها: تُقرأ كل ترويسة توقيع موجودة، ويجب أن تكون جميع القيم متطابقة بعد إزالة البادئة `sha256=`. إذا اختلفت (أو تكررت ترويسة واحدة بقيم مختلفة)، أو لم تكن قيمة ما من أحرف ASCII المرئية، يُرفض الطلب بـ `401` حتى لو كانت إحدى القيم صالحة. ويُرفض الطلب الذي لا يحمل أي ترويسة توقيع بـ `401` ما لم يكن `allow_unsigned = true`.

### `[features]`

القيمة الافتراضية لجميع علامات الميزات هي `false`، لذا يجب الاشتراك في المسارات الأكثر خطورة صراحةً.

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `tunnel_enabled` | قيمة منطقية | `false` | تفعيل نظام نفق WSS الفرعي (يتطلب أيضًا `[tunnel] enabled = true`) |
| `cli_enabled` | قيمة منطقية | `false` | تفعيل نوع الوكيل `cli`؛ وإلا فإنه يُعيد `cli disabled by feature flag or safe mode` |
| `callback_enabled` | قيمة منطقية | `false` | تفعيل ردود نداء البدء والنتيجة لوكلاء `cli` |

لا تخضع أنواع الوكلاء الأخرى (`openclaw` و`sylvode` و`webhook` و`custom`) لأي علامة.

### `[runtime]`

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `cli_max_concurrency` | عدد صحيح | `1` | الحد الأقصى لعدد مهام `cli` التي يشغّلها النفق في وقت واحد (يُستخدم 1 على الأقل). لا تُقيَّد به المهام الواصلة عبر `POST /webhook`. |
| `http_timeout_secs` | عدد صحيح | `15` | مهلة طلبات HTTP الصادرة (تمرير webhook وSignal API وردود النداء). تنتهي مهلة العمليات الفرعية لوكلاء `openclaw` و`sylvode` و`custom` بعد هذه القيمة أو بعد 60 ثانية، أيهما أكبر. |
| `tunnel_reconnect_backoff_max_secs` | عدد صحيح | `60` | الحد الأعلى للتراجع في إعادة اتصال النفق (لا يقل أبدًا عن `reconnect_secs`) |

### `[tunnel]`

راجع [نفق WSS](../tunnel/index.md) للتوثيق المفصّل.

### `[[agents]]`

راجع [أنواع الوكلاء](../agents/index.md) و[مرجع المنفّذين](../agents/executors.md) للتوثيق المفصّل.

## متغيرات البيئة

| المتغير | الوصف |
|----------|-------------|
| `SYLVODE_WEBHOOK_SAFE_MODE` | القيم `1` أو `true` أو `yes` أو `on` (بأي حالة أحرف) تفرض تعطيل مسارات النفق وCLI وردود النداء بغض النظر عن الإعدادات. وأي قيمة أخرى تُبقي الوضع الآمن معطّلًا. |
| `OPENPR_WEBHOOK_SAFE_MODE` | الاسم القديم لـ `SYLVODE_WEBHOOK_SAFE_MODE`؛ لا يزال يُقرأ، مع إشعار إهمال على stderr. إذا عُيِّن الاثنان واختلفا، ترفض الخدمة البدء. |
| `RUST_LOG` | مرشح السجلات. هدف هذه الخدمة هو `sylvode_webhook`؛ والقيمة الافتراضية `sylvode_webhook=info`. أمثلة: `sylvode_webhook=debug`، `sylvode_webhook=trace`. تُعاد كتابة التوجيهات الخاصة بالهدف القديم `openpr_webhook` إلى `sylvode_webhook` مع إشعار إهمال. |

تذهب السجلات إلى stdout؛ وتذهب إشعارات الإهمال إلى stderr، بحد أقصى مرة واحدة لكل إشعار في كل عملية.

### متغيرات البيئة لكل وكيل

يستطيع وكلاء CLI تمرير متغيرات بيئة إضافية إلى العملية الفرعية لمنفّذهم عبر `[agents.cli.env_vars]`، مثل وكيل (proxy):

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```

لا يقرأ خادم MCP في Sylvode متغيرات البيئة؛ إذ يأتي عنوان API الخاص به ورمز البوت ومساحة العمل من ملف الإعدادات الخاص به. راجع [إعداد MCP](../agents/executors.md#mcp-closed-loop-automation). لاحظ أن جدول `env_vars` غير الفارغ يفعّل أيضًا تعليمات MCP الافتراضية في الموجّه.

## الوضع الآمن

يؤدي تعيين `SYLVODE_WEBHOOK_SAFE_MODE=1` إلى تعطيل:

- تنفيذ وكلاء CLI (يُعامَل `cli_enabled` على أنه `false`)
- إرسال ردود النداء (يُعامَل `callback_enabled` على أنه `false`)
- نفق WSS (يُعامَل `tunnel_enabled` على أنه `false`)

تستمر أنواع الوكلاء الأخرى (`openclaw` و`sylvode` و`webhook` و`custom`) في العمل. يقصر هذا الخدمة على سلوك webhook فقط دون تعديل ملف الإعدادات.

```bash
SYLVODE_WEBHOOK_SAFE_MODE=1 ./sylvode-webhook config.toml
```

إذا عُيِّن المتغيران بمعنيين مختلفين، يفشل بدء التشغيل مع:

```
ERROR sylvode_webhook::app: SYLVODE_WEBHOOK_SAFE_MODE="1" and the legacy OPENPR_WEBHOOK_SAFE_MODE="0" disagree; set only SYLVODE_WEBHOOK_SAFE_MODE
```

## الإعدادات الدنيا

أصغر إعدادات صالحة:

```toml
[server]
listen = "127.0.0.1:9090"

[security]
allow_unsigned = true
```

يشغّل هذا الخدمة دون وكلاء ودون تحقق من التوقيع، لذا يُردّ على كل مهمة بوت بـ `no_agent`. مفيد للتطوير فقط.

## قائمة التحقق لبيئة الإنتاج

- [ ] عيّن إدخالًا واحدًا على الأقل في `webhook_secrets`
- [ ] أبقِ `allow_unsigned = false`
- [ ] هيّئ وكيلًا واحدًا على الأقل، وعيّن `message_template` / `prompt_template` صراحةً
- [ ] إذا كنت تستخدم وكلاء CLI: عيّن `cli_enabled = true` وراجع القائمة البيضاء للمنفّذين
- [ ] إذا كنت تستخدم النفق: استخدم `wss://` (وليس `ws://`) وعيّن `hmac_secret`
- [ ] أبقِ `RUST_LOG=sylvode_webhook=info` (المستويان `debug`/`trace` مسهبان)
- [ ] فكّر في البدء مع `SYLVODE_WEBHOOK_SAFE_MODE=1` للتحقق من المسارات غير الخاصة بـ CLI أولًا
