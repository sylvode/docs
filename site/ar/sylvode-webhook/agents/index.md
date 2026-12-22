# أنواع الوكلاء

الوكلاء هم وحدات التوزيع في Sylvode Webhook. يحدد كل وكيل كيفية التعامل مع مهمة بوت. يمكنك تهيئة عدة وكلاء في نشر واحد؛ وتُوزَّع كل مهمة بوت على وكيل واحد منهم تحديدًا، يُختار بناءً على `bot_context` (أو غلاف مهمة الذكاء الاصطناعي الصادر عن الـ worker) في الحمولة، وعلى قيود التوجيه الاختيارية للوكلاء.

## نظرة عامة

| النوع | حالة الاستخدام | يتطلب علامة ميزة |
|------|----------|----------------------|
| `openclaw` | إرسال الإشعارات عبر OpenClaw CLI (مثل Signal أو Telegram) | لا |
| `sylvode` | إرسال الرسائل عبر خدمة Sylvode Signal API أو CLI | لا |
| `webhook` | تمرير الأحداث إلى نقطة نهاية HTTP | لا |
| `custom` | تشغيل أمر مع تمرير الرسالة المُصيَّرة كآخر وسيط له | لا |
| `cli` | تشغيل وكلاء البرمجة بالذكاء الاصطناعي (`codex`، `claude-code`، `opencode`) | نعم (`cli_enabled`) |

## بنية إعدادات الوكيل

لكل وكيل الحقول المشتركة التالية:

```toml
[[agents]]
id = "unique-id"              # Matched exactly against the bot key
name = "Human-Readable Name"  # Matched against the bot key ignoring ASCII case; also used in logs
agent_type = "openclaw"       # One of: openclaw, sylvode, webhook, custom, cli
message_template = "..."      # Optional: message format for openclaw, sylvode and custom
```

ثم، وفقًا لـ `agent_type`، توفّر كتلة الإعدادات الخاصة بالنوع:

- `[agents.openclaw]` لوكلاء openclaw
- `[agents.sylvode]` لوكلاء sylvode
- `[agents.webhook]` لوكلاء webhook
- `[agents.custom]` لوكلاء custom
- `[agents.cli]` لوكلاء cli

إذا كانت الكتلة مفقودة، تكون نتيجة التوزيع `missing <type> config`. لا يُرفض `agent_type` غير المعروف عند بدء التشغيل؛ ويُعيد التوزيع إليه `unknown agent type: <type>`.

يمكن أن يكون للوكيل أيضًا جدول `[agents.route]` اختياري؛ راجع [قيود التوجيه](#route-constraints).

## قوالب الرسائل {#message-templates}

يستخدم الوكلاء `openclaw` و`sylvode` و`custom` الحقل `message_template`. أما وكيل `webhook` فيمرّر الحمولة نفسها ويتجاهله؛ ويستخدم وكيل `cli` الحقل `prompt_template` بدلًا منه (راجع [مرجع المنفّذين](executors.md#cli)).

تُستبدل العناصر النائبة بقيم من الحمولة. يُستخدم أول مصدر يحتوي على قيمة غير فارغة؛ ويسرد الجدول أولًا المصدر الرئيسي لتسليم webhook من Sylvode:

| العنصر النائب | المصدر | في حال الغياب | مثال |
|-------------|--------|------------|---------|
| `{event}` | `event`، ثم `event_type`، `payload.event`، `payload.event_type`، `payload.envelope.event_type`، `task_type` | `unknown` | `issue.updated` |
| `{title}` | `data.issue.title`، ثم `payload.issue_title`، `issue_title`، `title` | `untitled` | `Fix login bug` |
| `{key}` | `data.issue.key`، ثم `payload.issue_key`، `issue_key` | فارغ | `PROJ-42` |
| `{issue_id}` | `data.issue.id`، ثم `payload.issue_id`، `issue_id`، أو `reference_id` عندما يكون `reference_type` هو `work_item` | فارغ | `42` |
| `{reason}` | `bot_context.trigger_reason`، ثم `trigger_kind`، `payload.trigger`، `task_type` | `unknown` | `assigned` |
| `{actor}` | `actor.name` | `unknown` | `alice` |
| `{project}` | `project.name` | فارغ | `backend` |
| `{project_id}` | `project_id`، `payload.project_id`، `payload.envelope.project_id` (أو `metadata` / `payload` الخاصين به)، ثم `project.id` | فارغ | `0b6c...` |
| `{workspace}` | `workspace.name` | فارغ | `Acme` |
| `{state}` | `data.issue.state`، ثم `payload.issue_state`، `issue_state` | فارغ | `todo` |
| `{priority}` | `data.issue.priority`، ثم `payload.issue_priority`، `issue_priority` | فارغ | `high` |
| `{form_id}`، `{form_key}`، `{record_id}` | `form_id` / `form_key` / `record_id` في المستوى الأعلى، أو تحت `payload` أو `metadata` أو `payload.envelope` | فارغ | `order` |
| `{url}` | مشتق: `issue/` متبوعًا بمعرّف المهمة | `issue/` | `issue/42` |

يرسل Sylvode API قيم `trigger_reason` التالية: `created` و`status_changed` و`mentioned` و`completed` و`failed` و`assigned`.

**عيّن `message_template` دائمًا.** عند حذفه، تكون القيمة الافتراضية المدمجة في الإصدار الحالي هي النص الحرفي أدناه، الذي لا تُستبدل علاماته بقيم من الحمولة:

```
[TPL_PROJECT] TPL_EVENT: TPL_KEY TPL_TITLE
TPL_ACTOR | Trigger: TPL_REASON
```

القالب المكافئ للقيمة الافتراضية المقصودة هو:

```toml
message_template = "[{project}] {event}: {key} {title}\n{actor} | Trigger: {reason}"
```

مع تسليم المهمة المستخدم في [البدء السريع](../getting-started/quickstart.md)، يُصيَّر ذلك القالب على النحو التالي:

```
[backend] issue.updated: PROJ-42 Fix login bug
alice | Trigger: unknown
```

## منطق مطابقة الوكلاء {#agent-matching-logic}

يكون الطلب مهمة بوت في إحدى الحالتين:

- `bot_context.is_bot_task` قيمته `true` ويحتوي `bot_context` على `bot_name` أو `bot_id` غير فارغ -- و**مفتاح البوت** هو `bot_name`، أو `bot_id` عند عدم وجود اسم؛ أو
- الحمولة غلاف مهمة ذكاء اصطناعي صادر عن الـ worker مع `task_id` و`ai_participant_id` غير فارغين -- ومفتاح البوت (ومعرّف البوت) هو `ai_participant_id`، ويأتي نوع الوكيل من `agent_type` أو `ai_participant_agent_type` أو `payload.bot_agent_type` أو `payload.agent_type`.

يُردّ على أي شيء آخر بـ `{"status":"ignored","reason":"not_bot_task"}`.

ثم تختار الخدمة أول وكيل، بترتيب الإعدادات، يطابق وفق هذا التسلسل:

1. **حسب الهوية** -- يساوي `id` مفتاح البوت تمامًا، أو يساويه `name` مع تجاهل حالة أحرف ASCII
2. **حسب النوع** -- يساوي `agent_type` نوع وكيل البوت (`bot_context.bot_agent_type`) تمامًا
3. **حسب التوجيه** -- لدى الوكيل جدول `[agents.route]`

في كل خطوة، لا يكون الوكيل الذي لديه جدول `[agents.route]` مؤهلًا إلا عندما يتطابق توجيهه؛ أما الوكيل الذي ليس لديه جدول فلا يُستبعد بسبب التوجيه أبدًا. عندما لا يتطابق أي شيء، تكون الاستجابة:

```json
{"bot_key":"Unknown Bot","route":{"agent_type":"cli","bot_id":null,"bot_key":"Unknown Bot","bot_name":"Unknown Bot","event":"issue.assigned","form_key":null,"project_type":null,"trigger_kind":null},"status":"no_agent"}
```

بالنسبة لتسليم من Sylvode API، يكون مفتاح البوت هو اسم مستخدم البوت، ونوع وكيل البوت هو نوع وكيل ذلك المستخدم (`custom` عندما لا يُعيَّن أي نوع). لذا فإن أبسط إعداد هو وكيل يكون `name` الخاص به هو اسم مستخدم البوت.

## قيود التوجيه {#route-constraints}

يقيّد `[agents.route]` متى يمكن اختيار وكيل. كل قائمة اختيارية؛ والقائمة الفارغة أو المحذوفة تعني عدم وجود قيد على ذلك البُعد. تتطابق القائمة غير الفارغة عندما تكون القيمة المقروءة من الحمولة موجودة وتساوي أحد إدخالاتها، مع تجاهل حالة أحرف ASCII والمسافات البيضاء المحيطة.

| المفتاح | يطابق |
|-----|---------|
| `bot_names` | اسم البوت (أو مفتاح البوت عند عدم وجود اسم) |
| `bot_ids` | معرّف البوت (أو مفتاح البوت عند عدم وجود معرّف) |
| `bot_agent_types` | `bot_context.bot_agent_type` (أو نوع الوكيل في الغلاف) |
| `project_types` | `bot_context.project_type`، ثم `project_type` / `type_key` في المستوى الأعلى، أو تحت `payload` أو `payload.envelope`، أو تحت `project`، أو تحت `data.project` |
| `trigger_kinds` | `bot_context.trigger_kind`، ثم `bot_context.trigger_reason`، ثم `trigger_kind`، `payload.trigger_kind`، `payload.trigger`، `task_type` |
| `events` | `event`، ثم `event_type`، `payload.event`، `payload.event_type`، `payload.envelope.event_type` |
| `form_keys` | `form_key` في المستوى الأعلى، أو تحت `payload` أو `metadata` أو `payload.envelope`، أو الجزء الذي يلي `form.` في `payload.envelope.aggregate.type` |

يعمل `bot_names` و`bot_ids` معًا: عندما يُعيَّن أيٌّ منهما، يتطابق الوكيل إذا كان الاسم في `bot_names` **أو** كان المعرّف في `bot_ids`. ويجب أن تتطابق جميع الأبعاد الأخرى في الوقت نفسه.

بالنسبة لتسليم webhook من Sylvode، يطابق `trigger_kinds` قيم `trigger_reason` المذكورة أعلاه، ويطابق `events` اسم الحدث المشترَك فيه. لا يحمل الكائن `project` في التسليم إلا `id` و`name` و`key`، لذا لا يطابق `project_types` و`form_keys` إلا الحمولات التي تحمل تلك الحقول.

يعرض الكائن `route` في كل استجابة `dispatched` و`no_agent` القيم التي قُرئت، مما يساعد عند كتابة القيود.

## مثال متعدد الوكلاء

```toml
# Agent 1: notification through OpenClaw
[[agents]]
id = "notify-tg"
name = "Telegram Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "telegram"
target = "@my-channel"

# Agent 2: forward comment mentions of any webhook-type bot
[[agents]]
id = "notify-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"

[agents.route]
bot_agent_types = ["webhook"]
trigger_kinds = ["mentioned"]

# Agent 3: AI coding agent, selected by the bot user name "Code Agent"
# (needs cli_enabled = true under [features])
[[agents]]
id = "coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 600
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
skip_callback_state = true  # The AI updates state via MCP directly
```

في هذا الإعداد يوجّه Sylvode المهمة إلى وكيل عبر مستخدم البوت الذي تستهدفه: يختار اسم مستخدم البوت الوكيلَ حسب الهوية، ويختاره نوع وكيل مستخدم البوت والمشغّل حسب النوع أو التوجيه.

## الخطوات التالية

- [مرجع المنفّذين](executors.md) -- توثيق مفصّل لكل نوع من المنفّذين
- [مرجع الإعدادات](../configuration/index.md) -- مخطط TOML الكامل
