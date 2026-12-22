# შემსრულებლების ცნობარი

ამ გვერდზე დეტალურად არის აღწერილი შემსრულებლის 5-ვე ტიპი, მათი კონფიგურაციის ველების, ქცევისა და მაგალითების ჩათვლით.

არცერთი შემსრულებელი shell-ს არ იყენებს: ყოველი ბრძანება პირდაპირ ეშვება თავისი არგუმენტებით, ამიტომ `command` უნდა ასახელებდეს ერთ შესრულებად ფაილს (გზას, ან სახელს, რომელიც სერვისის `PATH`-ში მოიძებნება) და ვერ შეიცავს დამატებით არგუმენტებს ან shell-ის სინტაქსს.

## openclaw

აგზავნის შეტყობინებებს შეტყობინებების პლატფორმებით (მაგალითად Signal ან Telegram) OpenClaw CLI-ის მეშვეობით.

**როგორ მუშაობს:** უშვებს `{command} --channel {channel} --target {target} --message {message}`-ს, სადაც `{message}` დამუშავებული [`message_template`](index.md#message-templates)-ია. ქვეპროცესის ვადა ამოიწურება `runtime.http_timeout_secs`-ის ან 60 წამის შემდეგ, იმის მიხედვით, რომელი მეტია.

**კონფიგურაცია:**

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

**ველები:**

| ველი | სავალდებულო | აღწერა |
|-------|----------|-------------|
| `command` | დიახ | OpenClaw-ის შესრულებადი ფაილი |
| `channel` | დიახ | `--channel`-ის მნიშვნელობა, გადაეცემა უცვლელად |
| `target` | დიახ | `--target`-ის მნიშვნელობა (ტელეფონის ნომერი, ჯგუფის ID და ა.შ.) |

**შედეგი:** `ok: <stdout>` დასრულების კოდით 0, `error: <stderr>` არანულოვანი დასრულების კოდით, `exec_error: <reason>`, როცა პროცესის გაშვება ვერ მოხერხდა ან მისი ვადა ამოიწურა.

---

## sylvode

აგზავნის შეტყობინებებს Sylvode-ის შეტყობინებების ინფრასტრუქტურით. მხარს უჭერს ორ რეჟიმს: HTTP API (Signal დემონი) ან CLI ბრძანება. როცა `signal_api` დაყენებულია, გამოიყენება ის, ხოლო `command` უგულებელყოფილია.

**რეჟიმი 1: Signal API**

აგზავნის JSON POST-ს Signal დემონის HTTP API-ზე:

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

Signal API-ზე გაგზავნილი HTTP მოთხოვნა (ვადა `runtime.http_timeout_secs`):

```
POST {signal_api}/api/v1/send/{account}
Content-Type: application/json

{
  "recipients": ["{target}"],
  "message": "..."
}
```

`signal_api`-ის ბოლოს არსებული `/` შორდება; თუ `account` აკლია, გზის ეს სეგმენტი ცარიელი რჩება.

**რეჟიმი 2: CLI ბრძანება**

გამოიყენება, როცა `signal_api` დაყენებული არ არის. უშვებს `{command} --channel {channel} --target {target} --message {message}`-ს, ვადის იმავე წესით, რაც `openclaw`-ს აქვს:

```toml
[agents.sylvode]
command = "/usr/local/bin/sylvode-send"
channel = "signal"
target = "+0987654321"
```

**ველები:**

| ველი | სავალდებულო | აღწერა |
|-------|----------|-------------|
| `signal_api` | არა | Signal დემონის HTTP API-ს საბაზო URL |
| `account` | არა | გამგზავნის ანგარიში (გამოიყენება `signal_api`-სთან ერთად) |
| `target` | დიახ | მიმღების ტელეფონის ნომერი ან UUID |
| `channel` | არა | `--channel`-ის მნიშვნელობა CLI რეჟიმში (ნაგულისხმევი: `signal`) |
| `command` | არა | შესრულებადი ფაილი, რომელიც გამოიყენება, როცა `signal_api` დაყენებული არ არის |

თუ არც `signal_api` და არც `command` არ არის დაყენებული, განაწილების შედეგია `sylvode config needs either signal_api or command`.

**შედეგი:** `ok` წარმატებისას; `error: <status> <body>` API-ს არა-2xx პასუხისას, `error: <reason>` ჩავარდნილი მოთხოვნისას ან არანულოვანი დასრულების კოდისას; `exec_error: <reason>`, როცა ბრძანების გაშვება ვერ მოხერხდა ან მისი ვადა ამოიწურა.

---

## webhook

webhook-ის მონაცემებს HTTP endpoint-ზე გადაგზავნის. სასარგებლოა სხვა webhook მიმღებთან ან საკუთარ API-სთან ჯაჭვის შესაქმნელად.

**როგორ მუშაობს:** აგზავნის JSON `POST`-ს კონფიგურირებულ URL-ზე, სადაც შიგთავსი დამუშავებული მონაცემებია (ვადა `runtime.http_timeout_secs`). შიგთავსი ხელახლა სერიალიზდება, ამიტომ ის იმავე JSON-ს შეიცავს, მაგრამ არა აუცილებლად იმავე ბაიტებს, რაც შემოსულ მიწოდებას ჰქონდა (ობიექტის გასაღებები ანბანური თანმიმდევრობით გამოდის). `message_template` არ გამოიყენება. მოთხოვნები არ მეორდება.

```toml
[[agents]]
id = "hook-forward"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-signing-secret"  # Optional: sign outbound requests
```

**ველები:**

| ველი | სავალდებულო | აღწერა |
|-------|----------|-------------|
| `url` | დიახ | დანიშნულების URL |
| `secret` | არა | HMAC-SHA256 საიდუმლო გამავალი ხელმოწერისთვის |

როცა `secret` დაყენებულია, მოთხოვნა შეიცავს `X-Webhook-Signature: sha256=<hex>`-ს, HMAC-SHA256-ს ზუსტად იმ შიგთავსზე, რომელიც იგზავნება, რათა მიმღებმა მისი შემოწმება შეძლოს.

**შედეგი:** `webhook: <status>` სამიზნის HTTP სტატუსით, მაგალითად `webhook: 200 OK` (ნებისმიერი სტატუსი, `4xx`-ისა და `5xx`-ის ჩათვლით, ასე აისახება), ან `webhook_error: <reason>`, როცა მოთხოვნის გაგზავნა ვერ მოხერხდა.

---

## custom

უშვებს ბრძანებას, სადაც დამუშავებული შეტყობინება ბოლო არგუმენტია. სასარგებლოა საკუთარი ინტეგრაციებისთვის, ჟურნალირებისთვის ან გარე სკრიპტების გასაშვებად.

**როგორ მუშაობს:** უშვებს `{command} {args...} {message}`-ს, სადაც `{message}` დამუშავებული [`message_template`](index.md#message-templates)-ია, გადაცემული ერთ არგუმენტად, shell-ის ბრჭყალების ან ეკრანირების გარეშე. `args`-ის ჩანაწერები სიტყვასიტყვით გადაეცემა; მათში ჩანაცვლების ველები არ იცვლება. ვადის წესი იგივეა, რაც `openclaw`-ისთვის.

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

**ველები:**

| ველი | სავალდებულო | აღწერა |
|-------|----------|-------------|
| `command` | დიახ | გასაშვები შესრულებადი ფაილი |
| `args` | არა | შეტყობინების წინ განთავსებული არგუმენტები |

**შედეგი:** ბრძანების stdout, დასრულების კოდის მიუხედავად; `custom_error: <reason>`, როცა მისი გაშვება ვერ მოხერხდა ან მისი ვადა ამოიწურა.

**უსაფრთხოების შენიშვნა:** ბრძანება სერვისის პრივილეგიებით ეშვება და არგუმენტად იღებს მონაცემებიდან აღებულ ტექსტს. დარწმუნდით, რომ შესრულებადი ფაილი სანდოა და ამ შემავალ მონაცემებს უსაფრთხოდ ამუშავებს.

---

## cli {#cli}

უშვებს AI კოდირების აგენტს issue-ზე. ეს შემსრულებლის ყველაზე მძლავრი ტიპია, შექმნილი კოდის ავტომატური ცვლილებებისა და issue-ების გადაწყვეტისთვის.

**მოითხოვს:** `features.cli_enabled = true`. დაბლოკილია, როცა `SYLVODE_WEBHOOK_SAFE_MODE` ჩართულია; მაშინ შედეგია `cli disabled by feature flag or safe mode`.

**მხარდაჭერილი შემსრულებლები (დაშვებული სია):**

| შემსრულებელი | ბინარული | ბრძანება |
|----------|--------|---------|
| `codex` | `codex` | `codex exec --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check <prompt>` |
| `claude-code` | `claude` | `claude -p <prompt> --permission-mode bypassPermissions [--mcp-config <mcp_config_path>]` |
| `opencode` | `opencode` | `opencode run <prompt>` |

ნებისმიერი სხვა შემსრულებელი უარყოფილია შეტყობინებით `executor not allowed: <name>`. Prompt ერთ არგუმენტად გადაეცემა. პროცესი ეშვება დახურული stdin-ით, `workdir`-ში (ან სერვისის სამუშაო დირექტორიაში), დამატებული `env_vars`-ით და მისი გარემოდან წაშლილი `CLAUDECODE` / `CLAUDE_CODE_ENTRYPOINT`-ით. ეს ბრძანებები აგენტების საკუთარ დადასტურების მოთხოვნებსა და sandbox-ებს გამოტოვებენ, ამიტომ სერვისი გაუშვით ისეთი ანგარიშით, რომელსაც `workdir`-ის შეცვლის უფლება აქვს.

**შესრულება:** `POST /webhook`-ზე მიწოდებისას აგენტი ფონურ რეჟიმში ეშვება და HTTP პასუხი მაშინვე ბრუნდება ისეთი შედეგით, როგორიცაა:

```
cli agent spawned in background run_id=run-1791211547677 issue_id=42 executor=codex
```

გაშვება სრულდება როგორც `success` (დასრულების კოდი 0), `failed` (არანულოვანი დასრულების კოდი, ან პროცესის გაშვება ვერ მოხერხდა) ან `timeout` (ჯერ კიდევ მუშაობს `timeout_secs`-ის შემდეგ; პროცესი იკვლება). შედეგი ჟურნალში იწერება როგორც `CLI agent completed` ან `CLI agent failed` და, თუ ჩართულია, callback-ით აისახება. `runtime.cli_max_concurrency` ზღუდავს მხოლოდ იმ ამოცანებს, რომლებიც [გვირაბით](../tunnel/index.md) მოდის.

**კონფიგურაცია:**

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

**ველები:**

| ველი | სავალდებულო | ნაგულისხმევი | აღწერა |
|-------|----------|---------|-------------|
| `executor` | დიახ | -- | `codex`, `claude-code` ან `opencode` |
| `workdir` | არა | სერვისის სამუშაო დირექტორია | პროცესის სამუშაო დირექტორია |
| `timeout_secs` | არა | `900` | პროცესის ვადა წამებში |
| `max_output_chars` | არა | `12000` | stdout-ისა და stderr-ის ბოლოდან შენახული სიმბოლოები |
| `prompt_template` | არა | იხილეთ ქვემოთ | CLI ინსტრუმენტისთვის გადაცემული prompt |
| `update_state_on_start` | არა | -- | Issue-ის მდგომარეობა, რომელიც დაწყების callback-თან ერთად იგზავნება |
| `update_state_on_success` | არა | -- | Issue-ის მდგომარეობა, რომელიც წარმატების callback-თან ერთად იგზავნება |
| `update_state_on_fail` | არა | -- | Issue-ის მდგომარეობა, რომელიც შეცდომის ან ვადის ამოწურვის callback-თან ერთად იგზავნება |
| `callback` | არა | `mcp` | Callback-ის რეჟიმი (`mcp` ან `api`) |
| `callback_url` | არა | -- | Callback-ის URL; მის გარეშე callback არ იგზავნება |
| `callback_token` | არა | -- | Callback-ის bearer ტოკენი |
| `skip_callback_state` | არა | `false` | callback-ებთან ერთად მდგომარეობა არასოდეს გაიგზავნოს (AI მდგომარეობას MCP-ით მართავს) |
| `mcp_instructions` | არა | ჩაშენებული | Prompt-ზე დამატებული MCP ინსტრუქციები |
| `mcp_config_path` | არა | -- | MCP კონფიგურაციის ფაილი, რომელიც `claude-code`-ს `--mcp-config`-ით გადაეცემა |
| `env_vars` | არა | `{}` | დამატებითი გარემოს ცვლადები შემსრულებლის ქვეპროცესისთვის |

**Prompt-ის შაბლონის ჩანაცვლების ველები:**

| ჩანაცვლების ველი | წყარო | თუ აკლია |
|-------------|--------|------------|
| `{issue_id}` | `data.issue.id`, შემდეგ `payload.issue_id`, `issue_id`, ან `reference_id`, როცა `reference_type` არის `work_item` | `unknown` |
| `{title}` | `data.issue.title`, შემდეგ `payload.issue_title`, `issue_title`, `title` | `untitled` |
| `{reason}` | `bot_context.trigger_reason`, შემდეგ `trigger_kind`, `payload.trigger`, `task_type` | `unknown` |
| `{event}` | `event`, შემდეგ [შეტყობინებების შაბლონებში](index.md#message-templates) ჩამოთვლილი მოვლენის სხვა წყაროები | `unknown` |
| `{project_id}` | `project_id`-ის წყაროები, შემდეგ `project.id` | `<project_id>` |
| `{form_id}`, `{form_key}`, `{record_id}` | მონაცემების ფორმის ველები | `<form_id>`, `<form_key>`, `<record_id>` |

შეტყობინების სხვა ჩანაცვლების ველები, როგორიცაა `{key}` ან `{actor}`, prompt-ებში არ იცვლება. **ყოველთვის დააყენეთ `prompt_template`:** როცა ის გამოტოვებულია, მიმდინარე რელიზში ჩაშენებული ნაგულისხმევი მნიშვნელობა არის სიტყვასიტყვითი ტექსტი `Fix issue ISSUE_ID: TITLE` / `Context: REASON`, რომლის მარკერებიც არ იცვლება.

**Callback-ები:**

Callback იგზავნება მხოლოდ მაშინ, როცა `features.callback_enabled = true` და `callback_url` დაყენებულია; წინააღმდეგ შემთხვევაში ის ჩუმად გამოიტოვება. ჩავარდნილი callback ჟურნალში იწერება (`start callback failed: ...` ან `final callback failed: ...`) და გაშვებაზე გავლენას არ ახდენს. მოთხოვნები იყენებენ `runtime.http_timeout_secs`-ს.

როცა `callback = "mcp"`, თითოეული callback არის ერთი ან მეტი JSON-RPC 2.0 `tools/call` მოთხოვნა, გაგზავნილი `callback_url`-ზე `Authorization: Bearer <callback_token>`-ით:

- **დაწყება:** `work_items.update` `work_item_id`-ითა და `state`-ით (მხოლოდ მაშინ, როცა დაწყების მდგომარეობა დაყენებულია)
- **შედეგი:** `comments.create` `work_item_id`-ით და შესრულების ანგარიშით `content`-ის სახით, შემდეგ `work_items.update`, როცა მდგომარეობა გამოიყენება

რეალური გაშვებიდან აღებული დაწყების callback:

```json
{"id":1,"jsonrpc":"2.0","method":"tools/call","params":{"arguments":{"state":"in_progress","work_item_id":"42"},"name":"work_items.update"}}
```

კომენტარის შიგთავსი ასე გამოიყურება:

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

არა-2xx პასუხი, JSON-RPC `error`, ან ინსტრუმენტის შედეგი `isError: true`-ით ჩავარდნილ callback-ად ითვლება (იკითხება როგორც JSON, ისე SSE `data:` პასუხის შიგთავსი).

როცა `callback = "api"`, სერვისი JSON ობიექტს აგზავნის `callback_url`-ზე `Authorization: Bearer <callback_token>`-ით და header-ებით `X-Sylvode-MCP-Surface: cli` და `X-OpenPR-MCP-Surface: cli` (ძველი header, რომელიც მთელი 1.x-ის განმავლობაში იმავე მნიშვნელობით იგზავნება). რეალური შედეგის callback:

```json
{"issue_id":"42","run_id":"run-1791211547677","executor":"codex","status":"failed","summary":"cli execution failed","exit_code":1,"duration_ms":2,"stdout_tail":"fake codex stdout\n","stderr_tail":"fake codex stderr\n","state":"todo"}
```

დაწყების callback-ს აქვს `"status":"started"`, `"summary":"task started"`, `exit_code` `null` და ცარიელი ბოლოები. `{"code": <non-zero>, "message": ...}` ფორმის პასუხის შიგთავსი ჩავარდნილ callback-ად ითვლება.

**მდგომარეობის გადასვლის სასიცოცხლო ციკლი:**

ამოცანისთვის, რომელიც `POST /webhook`-ით მოდის:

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

ამ გზაზე წარმატებული გაშვება callback-ს არ აგზავნის, ამიტომ `update_state_on_success` არ გამოიყენება; მოსალოდნელია, რომ აგენტი წარმატებას თავად შეატყობინებს, მაგალითად MCP-ით. ამოცანისთვის, რომელიც [გვირაბით](../tunnel/index.md) მოდის, შედეგის callback ყოველი შედეგისთვის იგზავნება, წარმატებისას -- `update_state_on_success`-ით.

როცა `skip_callback_state = true`, არცერთი callback არ შეიცავს მდგომარეობას: დაწყების callback არ იგზავნება, webhook-ის გზით გაშვება შედეგის callback-ს საერთოდ არ აგზავნის, ხოლო გვირაბით გაშვება კვლავ აგზავნის თავის შედეგის callback-ს მდგომარეობის გარეშე.

---

### MCP-ით დახურული ციკლის ავტომატიზაცია {#mcp-closed-loop-automation}

როცა AI აგენტისთვის Sylvode-ს MCP ინსტრუმენტებია ხელმისაწვდომი, მას შეუძლია წაიკითხოს issue-ის სრული კონტექსტი, გაასწოროს პრობლემა და შედეგები თავად ჩაწეროს უკან, რითაც დახურული ციკლი იქმნება.

**როგორ მუშაობს:**

1. sylvode-webhook იღებს ბოტის ამოცანის webhook მოვლენას
2. ის `prompt_template`-იდან აგებს prompt-ს და ამატებს MCP ინსტრუქციებს (ნაგულისხმევს ან საკუთარს)
3. CLI შემსრულებელი ეშვება თავისი საკუთარი MCP კლიენტის კონფიგურაციით (`claude-code`-ისთვის, სურვილისამებრ, `mcp_config_path`)
4. AI აგენტი MCP ინსტრუმენტებს იყენებს issue-ის დეტალების წასაკითხად, კოდის შესაცვლელად, კომენტარების გამოსაქვეყნებლად და მდგომარეობის განსაახლებლად
5. `skip_callback_state = true`-ით callback-ები issue-ის მდგომარეობას არასოდეს აყენებენ, ამიტომ ისინი აგენტს არ ეჯიბრებიან

**როდის ემატება ინსტრუქციები:** როცა კონფიგურირებულია `mcp_instructions`, `mcp_config_path` ან არაცარიელი `env_vars`. ნაგულისხმევი ინსტრუქციებია:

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

ფორმის მოვლენისთვის (მონაცემები ფორმის გასაღებით ან ფორმის id-ით, ან მოვლენა, რომელიც `form.`-ით ან `print_job.`-ით იწყება) ნაცვლად ამისა გამოიყენება ფორმებზე ორიენტირებული ნაგულისხმევი, რომელიც `forms.get`-ს, `form_records.get`-სა და `events.tail`-ს იყენებს, და ემატება სექცია "Universal Form Context". როცა მონაცემებს პროექტის id აქვს (Sylvode-ს მიწოდება ყოველთვის შეიცავს `project.id`-ს), ემატება სექცია "Project MCP Context", რომელიც აგენტს სთხოვს, ჯერ `context.get_project` გამოიძახოს.

ნაგულისხმევის ჩანაცვლება შეგიძლიათ `mcp_instructions`-ით; მასში იცვლება `{issue_id}`, `{project_id}`, `{form_id}`, `{form_key}`, `{record_id}` და `{event}`.

**MCP-ის მომართვა:**

Sylvode-ს MCP სერვერი თავის API URL-ს, ბოტ-ტოკენსა და სამუშაო სივრცეს საკუთარი კონფიგურაციის ფაილის `[mcp]` სექციიდან კითხულობს (`api_url`, `bot_token`, `workspace_id`, `transport`, `bind_addr`) და არა გარემოს ცვლადებიდან. მიუთითეთ აგენტის MCP კლიენტს ის აბსოლუტური გზით; იხილეთ `config/sylvode.example.toml` [Sylvode-ს რეპოზიტორიაში](https://github.com/sylvode/sylvode).

**Codex**-ისთვის დაამატეთ `~/.codex/config.toml`-ში:

```toml
[mcp_servers.sylvode]
type = "stdio"
command = "/path/to/mcp-server"
args = ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
```

**Claude Code**-ისთვის დაამატეთ `~/.claude.json`-ში:

```json
"sylvode": {
  "type": "stdio",
  "command": "/path/to/mcp-server",
  "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
}
```

**MCP კონფიგურაციის გზა** (`mcp_config_path`):

`claude-code` შემსრულებლისთვის არაგლობალური MCP კონფიგურაციის მითითება აგენტის დონეზე შეიძლება:

```toml
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
```

ეს `claude` ბრძანებას ამატებს `--mcp-config /etc/sylvode-webhook/mcp-config.json`-ს. `codex`-ისა და `opencode`-ისთვის ის მხოლოდ MCP ინსტრუქციებს რთავს.

**MCP callback-ები:** `callback = "mcp"`-ს სჭირდება MCP სერვერის HTTP ტრანსპორტი (`transport = "http"`); მისი JSON-RPC endpoint არის `POST /mcp/rpc` `bind_addr`-ზე (ნაგულისხმევად `127.0.0.1:8090`). ამ ტრანსპორტზე ყოველი მოთხოვნა უნდა შეიცავდეს გამომძახებლის საკუთარ ბოტ-ტოკენს, ამიტომ `callback_token` დააყენეთ სამუშაო სივრცის ბოტ-ტოკენზე (`opr_...`).

**გარემოს ცვლადები** (`env_vars`):

დამატებითი ცვლადები შემსრულებლის ქვეპროცესისთვის, მაგალითად proxy. ისინი Sylvode-ს MCP სერვერის კონფიგურირების საშუალება არ არის.

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```
