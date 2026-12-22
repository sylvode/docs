# აგენტის ტიპები

აგენტები Sylvode Webhook-ის განაწილების ერთეულებია. თითოეული აგენტი განსაზღვრავს, როგორ დამუშავდეს ბოტის ამოცანა. ერთ განთავსებაში შეგიძლიათ რამდენიმე აგენტის კონფიგურირება; ბოტის თითოეული ამოცანა ზუსტად ერთ მათგანზე ნაწილდება, რომელიც აირჩევა მონაცემებში არსებული `bot_context`-ის (ან worker-ის AI ამოცანის კონვერტის) და აგენტების არასავალდებულო მარშრუტის შეზღუდვების მიხედვით.

## მიმოხილვა

| ტიპი | გამოყენების შემთხვევა | სჭირდება ფუნქციის ალამი |
|------|----------|----------------------|
| `openclaw` | შეტყობინებების გაგზავნა OpenClaw CLI-ით (მაგალითად Signal ან Telegram) | არა |
| `sylvode` | შეტყობინებების გაგზავნა Sylvode Signal API დემონით ან CLI-ით | არა |
| `webhook` | მოვლენების გადაგზავნა HTTP endpoint-ზე | არა |
| `custom` | ბრძანების გაშვება, სადაც დამუშავებული შეტყობინება ბოლო არგუმენტია | არა |
| `cli` | AI კოდირების აგენტების გაშვება (`codex`, `claude-code`, `opencode`) | დიახ (`cli_enabled`) |

## აგენტის კონფიგურაციის სტრუქტურა

ყოველ აგენტს აქვს შემდეგი საერთო ველები:

```toml
[[agents]]
id = "unique-id"              # Matched exactly against the bot key
name = "Human-Readable Name"  # Matched against the bot key ignoring ASCII case; also used in logs
agent_type = "openclaw"       # One of: openclaw, sylvode, webhook, custom, cli
message_template = "..."      # Optional: message format for openclaw, sylvode and custom
```

შემდეგ, `agent_type`-ის მიხედვით, მიუთითებთ ტიპისთვის სპეციფიკურ კონფიგურაციის ბლოკს:

- `[agents.openclaw]` openclaw აგენტებისთვის
- `[agents.sylvode]` sylvode აგენტებისთვის
- `[agents.webhook]` webhook აგენტებისთვის
- `[agents.custom]` custom აგენტებისთვის
- `[agents.cli]` cli აგენტებისთვის

თუ ბლოკი აკლია, განაწილების შედეგია `missing <type> config`. უცნობი `agent_type` გაშვებისას არ უარყოფილია; მასზე განაწილება აბრუნებს `unknown agent type: <type>`-ს.

აგენტს ასევე შეიძლება ჰქონდეს არასავალდებულო `[agents.route]` ცხრილი; იხილეთ [მარშრუტის შეზღუდვები](#route-constraints).

## შეტყობინებების შაბლონები {#message-templates}

`message_template`-ს იყენებენ `openclaw`, `sylvode` და `custom` აგენტები. `webhook` აგენტი თავად მონაცემებს გადაგზავნის და მას უგულებელყოფს; `cli` აგენტი ნაცვლად ამისა `prompt_template`-ს იყენებს (იხილეთ [შემსრულებლების ცნობარი](executors.md#cli)).

ჩანაცვლების ველები მონაცემებიდან აღებული მნიშვნელობებით იცვლება. გამოიყენება პირველი წყარო, რომელიც არაცარიელ მნიშვნელობას შეიცავს; ცხრილში Sylvode-ს webhook მიწოდების ძირითადი წყარო პირველადაა მოცემული:

| ჩანაცვლების ველი | წყარო | თუ აკლია | მაგალითი |
|-------------|--------|------------|---------|
| `{event}` | `event`, შემდეგ `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type`, `task_type` | `unknown` | `issue.updated` |
| `{title}` | `data.issue.title`, შემდეგ `payload.issue_title`, `issue_title`, `title` | `untitled` | `Fix login bug` |
| `{key}` | `data.issue.key`, შემდეგ `payload.issue_key`, `issue_key` | ცარიელი | `PROJ-42` |
| `{issue_id}` | `data.issue.id`, შემდეგ `payload.issue_id`, `issue_id`, ან `reference_id`, როცა `reference_type` არის `work_item` | ცარიელი | `42` |
| `{reason}` | `bot_context.trigger_reason`, შემდეგ `trigger_kind`, `payload.trigger`, `task_type` | `unknown` | `assigned` |
| `{actor}` | `actor.name` | `unknown` | `alice` |
| `{project}` | `project.name` | ცარიელი | `backend` |
| `{project_id}` | `project_id`, `payload.project_id`, `payload.envelope.project_id` (ან მისი `metadata` / `payload`), შემდეგ `project.id` | ცარიელი | `0b6c...` |
| `{workspace}` | `workspace.name` | ცარიელი | `Acme` |
| `{state}` | `data.issue.state`, შემდეგ `payload.issue_state`, `issue_state` | ცარიელი | `todo` |
| `{priority}` | `data.issue.priority`, შემდეგ `payload.issue_priority`, `issue_priority` | ცარიელი | `high` |
| `{form_id}`, `{form_key}`, `{record_id}` | `form_id` / `form_key` / `record_id` ზედა დონეზე, `payload`-ის, `metadata`-ის ან `payload.envelope`-ის ქვეშ | ცარიელი | `order` |
| `{url}` | გამოთვლილი: `issue/`, რომელსაც issue-ის id მოსდევს | `issue/` | `issue/42` |

Sylvode API აგზავნის `trigger_reason`-ის მნიშვნელობებს `created`, `status_changed`, `mentioned`, `completed`, `failed` და `assigned`.

**ყოველთვის დააყენეთ `message_template`.** როცა ის გამოტოვებულია, მიმდინარე რელიზში ჩაშენებული ნაგულისხმევი მნიშვნელობა არის ქვემოთ მოცემული სიტყვასიტყვითი ტექსტი, რომლის მარკერებიც მონაცემების მნიშვნელობებით არ იცვლება:

```
[TPL_PROJECT] TPL_EVENT: TPL_KEY TPL_TITLE
TPL_ACTOR | Trigger: TPL_REASON
```

ჩაფიქრებული ნაგულისხმევის ეკვივალენტური შაბლონია:

```toml
message_template = "[{project}] {event}: {key} {title}\n{actor} | Trigger: {reason}"
```

[სწრაფ დაწყებაში](../getting-started/quickstart.md) გამოყენებული issue-ის მიწოდებით ეს შაბლონი ასე გამოიყურება:

```
[backend] issue.updated: PROJ-42 Fix login bug
alice | Trigger: unknown
```

## აგენტის შერჩევის ლოგიკა {#agent-matching-logic}

მოთხოვნა ბოტის ამოცანაა, როცა:

- `bot_context.is_bot_task` არის `true` და `bot_context`-ს აქვს არაცარიელი `bot_name` ან `bot_id` -- **ბოტის გასაღები** არის `bot_name`, ან `bot_id`, როცა სახელი არ არის; ან
- მონაცემები არის worker-ის AI ამოცანის კონვერტი არაცარიელი `task_id`-ითა და `ai_participant_id`-ით -- ბოტის გასაღები (და ბოტის id) არის `ai_participant_id`, ხოლო აგენტის ტიპი აიღება `agent_type`-იდან, `ai_participant_agent_type`-იდან, `payload.bot_agent_type`-იდან ან `payload.agent_type`-იდან.

ყველაფერ დანარჩენს პასუხად მიდის `{"status":"ignored","reason":"not_bot_task"}`.

შემდეგ სერვისი ირჩევს პირველ აგენტს, კონფიგურაციის თანმიმდევრობით, რომელიც ემთხვევა შემდეგი რიგით:

1. **იდენტობით** -- `id` ზუსტად ემთხვევა ბოტის გასაღებს, ან `name` მას ემთხვევა ASCII რეგისტრის გაუთვალისწინებლად
2. **ტიპით** -- `agent_type` ზუსტად ემთხვევა ბოტის აგენტის ტიპს (`bot_context.bot_agent_type`)
3. **მარშრუტით** -- აგენტს აქვს `[agents.route]` ცხრილი

ყოველ ნაბიჯზე `[agents.route]` ცხრილის მქონე აგენტი შესარჩევია მხოლოდ მაშინ, როცა მისი მარშრუტი ემთხვევა; აგენტი, რომელსაც ის არ აქვს, მარშრუტიზაციით არასოდეს გამოირიცხება. როცა არაფერი ემთხვევა, პასუხია:

```json
{"bot_key":"Unknown Bot","route":{"agent_type":"cli","bot_id":null,"bot_key":"Unknown Bot","bot_name":"Unknown Bot","event":"issue.assigned","form_key":null,"project_type":null,"trigger_kind":null},"status":"no_agent"}
```

Sylvode API-დან მიწოდებისას ბოტის გასაღები ბოტ-მომხმარებლის სახელია, ბოტის აგენტის ტიპი კი ამ მომხმარებლის აგენტის ტიპი (`custom`, როცა ის დაყენებული არ არის). ამიტომ უმარტივესი მომართვაა აგენტი, რომლის `name` ბოტ-მომხმარებლის სახელია.

## მარშრუტის შეზღუდვები {#route-constraints}

`[agents.route]` ზღუდავს, როდის შეიძლება აგენტის არჩევა. თითოეული სია არასავალდებულოა; ცარიელი ან გამოტოვებული სია ნიშნავს, რომ ამ განზომილებაზე შეზღუდვა არ არის. არაცარიელი სია ემთხვევა, როცა მონაცემებიდან წაკითხული მნიშვნელობა არსებობს და უდრის ერთ-ერთ ჩანაწერს, ASCII რეგისტრისა და გარშემო არსებული ჰარების გაუთვალისწინებლად.

| გასაღები | რას ემთხვევა |
|-----|---------|
| `bot_names` | ბოტის სახელს (ან ბოტის გასაღებს, როცა სახელი არ არის) |
| `bot_ids` | ბოტის id-ს (ან ბოტის გასაღებს, როცა id არ არის) |
| `bot_agent_types` | `bot_context.bot_agent_type`-ს (ან კონვერტის აგენტის ტიპს) |
| `project_types` | `bot_context.project_type`-ს, შემდეგ `project_type` / `type_key`-ს ზედა დონეზე, `payload`-ის ან `payload.envelope`-ის ქვეშ, `project`-ის ქვეშ, ან `data.project`-ის ქვეშ |
| `trigger_kinds` | `bot_context.trigger_kind`-ს, შემდეგ `bot_context.trigger_reason`-ს, შემდეგ `trigger_kind`-ს, `payload.trigger_kind`-ს, `payload.trigger`-ს, `task_type`-ს |
| `events` | `event`-ს, შემდეგ `event_type`-ს, `payload.event`-ს, `payload.event_type`-ს, `payload.envelope.event_type`-ს |
| `form_keys` | `form_key`-ს ზედა დონეზე, `payload`-ის, `metadata`-ის ან `payload.envelope`-ის ქვეშ, ან `form.`-ის შემდგომ ნაწილს `payload.envelope.aggregate.type`-ში |

`bot_names` და `bot_ids` ერთად მოქმედებენ: როცა რომელიმე მათგანი დაყენებულია, აგენტი ემთხვევა, თუ სახელი `bot_names`-შია **ან** id `bot_ids`-შია. ყველა სხვა განზომილება ერთდროულად უნდა ემთხვეოდეს.

Sylvode-ს webhook მიწოდებისთვის `trigger_kinds` ემთხვევა ზემოთ ჩამოთვლილ `trigger_reason` მნიშვნელობებს, ხოლო `events` -- გამოწერილი მოვლენის სახელს. მიწოდების `project` ობიექტი შეიცავს მხოლოდ `id`-ს, `name`-სა და `key`-ს, ამიტომ `project_types` და `form_keys` ემთხვევა მხოლოდ იმ მონაცემებს, რომლებიც ამ ველებს შეიცავს.

`route` ობიექტი ყოველ `dispatched` და `no_agent` პასუხში აჩვენებს წაკითხულ მნიშვნელობებს, რაც შეზღუდვების წერისას გეხმარებათ.

## მრავალაგენტიანი მაგალითი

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

ამ მომართვაში Sylvode ამოცანას აგენტზე მიმართავს იმ ბოტ-მომხმარებლის მეშვეობით, რომელსაც ის მიემართება: ბოტ-მომხმარებლის სახელი აგენტს იდენტობით ირჩევს, ხოლო ბოტ-მომხმარებლის აგენტის ტიპი და ტრიგერი -- ტიპით ან მარშრუტით.

## შემდეგი ნაბიჯები

- [შემსრულებლების ცნობარი](executors.md) -- თითოეული შემსრულებლის ტიპის დეტალური დოკუმენტაცია
- [კონფიგურაციის ცნობარი](../configuration/index.md) -- TOML-ის სრული სქემა
