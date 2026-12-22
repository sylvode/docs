# კონფიგურაციის ცნობარი

Sylvode Webhook ერთ TOML კონფიგურაციის ფაილს იყენებს. ნაგულისხმევად ის კითხულობს `config.toml`-ს მიმდინარე სამუშაო დირექტორიაში; სხვა გზა გადაეცით ბრძანების ხაზის ერთადერთ არგუმენტად. ფაილი გაშვებისას ერთხელ იკითხება, ამიტომ მისი შეცვლის შემდეგ სერვისი გადატვირთეთ.

## სრული სქემა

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

## სექციების ცნობარი

### `[server]`

| ველი | ტიპი | სავალდებულო | ნაგულისხმევი | აღწერა |
|-------|------|----------|---------|-------------|
| `listen` | String | დიახ | -- | TCP მიბმის მისამართი `host:port` ფორმატში |

### `[security]`

თავად სექცია სავალდებულოა, მაშინაც კი, თუ ორივე ველი ნაგულისხმევ მნიშვნელობებს ინარჩუნებს.

| ველი | ტიპი | სავალდებულო | ნაგულისხმევი | აღწერა |
|-------|------|----------|---------|-------------|
| `webhook_secrets` | სტრიქონების მასივი | არა | `[]` | ვალიდური HMAC-SHA256 საიდუმლოებები შემომავალი მოთხოვნების შესამოწმებლად. თითოეული თანმიმდევრობით მოწმდება, სანამ ერთ-ერთი არ დაემთხვევა, ამიტომ გასაღების როტაციისას შესაძლებელია რამდენიმეს კონფიგურირება. |
| `allow_unsigned` | Boolean | არა | `false` | როცა `true`-ა, ხელმოწერის header-ები საერთოდ არ იკითხება და ყოველი მოთხოვნა მიიღება. **მხოლოდ დეველოპმენტისთვის.** |

**ხელმოწერის შემოწმება.** ხელმოწერა არის მოთხოვნის დაუმუშავებელი შიგთავსის HMAC-SHA256, გაგზავნილი როგორც `sha256=<hex>` (`sha256=` პრეფიქსი არასავალდებულოა). ის მიიღება ნებისმიერ შემდეგ header-ში:

| Header | სტატუსი |
|--------|--------|
| `X-Sylvode-Signature` | კანონიკური |
| `X-Webhook-Signature` | კანონიკური; header, რომელსაც Sylvode API აგზავნის |
| `X-OpenPR-Signature` | ძველი; მიიღება stderr-ში მოძველების შეტყობინებით, v2.0-მდე არ წაიშლება |

მათ შორის პრიორიტეტი არ არსებობს: ყოველი არსებული ხელმოწერის header იკითხება და ყველა მნიშვნელობა იდენტური უნდა იყოს `sha256=` პრეფიქსის მოცილების შემდეგ. თუ ისინი განსხვავდება (ან ერთი header მეორდება სხვადასხვა მნიშვნელობით), ან მნიშვნელობა ხილული ASCII არ არის, მოთხოვნა `401`-ით უარყოფილია, მაშინაც კი, როცა ერთ-ერთი მნიშვნელობა ვალიდურია. მოთხოვნა ხელმოწერის header-ის გარეშე `401`-ით უარყოფილია, თუ `allow_unsigned = true` არ არის.

### `[features]`

ფუნქციის ყველა ალამი ნაგულისხმევად `false`-ია, ამიტომ უფრო სარისკო გზები ცხადად უნდა ჩაირთოს.

| ველი | ტიპი | ნაგულისხმევი | აღწერა |
|-------|------|---------|-------------|
| `tunnel_enabled` | Boolean | `false` | WSS გვირაბის ქვესისტემის ჩართვა (ასევე სჭირდება `[tunnel] enabled = true`) |
| `cli_enabled` | Boolean | `false` | `cli` აგენტის ტიპის ჩართვა; წინააღმდეგ შემთხვევაში ის აბრუნებს `cli disabled by feature flag or safe mode`-ს |
| `callback_enabled` | Boolean | `false` | `cli` აგენტების დაწყებისა და შედეგის callback-ების ჩართვა |

აგენტის სხვა ტიპები (`openclaw`, `sylvode`, `webhook`, `custom`) არცერთი ალმით არ იზღუდება.

### `[runtime]`

| ველი | ტიპი | ნაგულისხმევი | აღწერა |
|-------|------|---------|-------------|
| `cli_max_concurrency` | Integer | `1` | `cli` ამოცანების მაქსიმალური რაოდენობა, რომელსაც გვირაბი ერთდროულად უშვებს (გამოიყენება სულ მცირე 1). `POST /webhook`-ით შემოსული ამოცანები მისით არ იზღუდება. |
| `http_timeout_secs` | Integer | `15` | გამავალი HTTP მოთხოვნების ვადა (webhook-ის გადაგზავნა, Signal API, callback-ები). `openclaw`, `sylvode` და `custom` აგენტების ქვეპროცესების ვადა ამოიწურება ამ მნიშვნელობის ან 60 წამის შემდეგ, იმის მიხედვით, რომელი მეტია. |
| `tunnel_reconnect_backoff_max_secs` | Integer | `60` | გვირაბის ხელახალი დაკავშირების backoff-ის ზედა ზღვარი (არასოდეს ნაკლები `reconnect_secs`-ზე) |

### `[tunnel]`

დეტალური დოკუმენტაცია იხილეთ [WSS გვირაბში](../tunnel/index.md).

### `[[agents]]`

დეტალური დოკუმენტაცია იხილეთ [აგენტის ტიპებსა](../agents/index.md) და [შემსრულებლების ცნობარში](../agents/executors.md).

## გარემოს ცვლადები

| ცვლადი | აღწერა |
|----------|-------------|
| `SYLVODE_WEBHOOK_SAFE_MODE` | `1`, `true`, `yes` ან `on` (ნებისმიერ რეგისტრში) გვირაბის, CLI-ისა და callback-ის გზებს იძულებით თიშავს კონფიგურაციის მიუხედავად. ნებისმიერი სხვა მნიშვნელობა უსაფრთხო რეჟიმს გამორთულს ტოვებს. |
| `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE`-ის ძველი სახელი; ჯერ კიდევ იკითხება, stderr-ში მოძველების შეტყობინებით. თუ ორივე დაყენებულია და ერთმანეთს არ ემთხვევა, სერვისი გაშვებაზე უარს ამბობს. |
| `RUST_LOG` | ჟურნალის ფილტრი. ამ სერვისის სამიზნეა `sylvode_webhook`; ნაგულისხმევია `sylvode_webhook=info`. მაგალითები: `sylvode_webhook=debug`, `sylvode_webhook=trace`. ძველი სამიზნის `openpr_webhook` დირექტივები გადაიწერება `sylvode_webhook`-ად მოძველების შეტყობინებით. |

ჟურნალები stdout-ში მიდის; მოძველების შეტყობინებები stderr-ში, თითოეული პროცესზე მაქსიმუმ ერთხელ.

### აგენტის დონის გარემოს ცვლადები

CLI აგენტებს შეუძლიათ თავიანთ შემსრულებლის ქვეპროცესს დამატებითი გარემოს ცვლადები გადასცენ `[agents.cli.env_vars]`-ით, მაგალითად proxy:

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```

Sylvode-ს MCP სერვერი გარემოს ცვლადებს არ კითხულობს; მისი API URL, ბოტ-ტოკენი და სამუშაო სივრცე მისი საკუთარი კონფიგურაციის ფაილიდან მოდის. იხილეთ [MCP-ის მომართვა](../agents/executors.md#mcp-closed-loop-automation). გაითვალისწინეთ, რომ არაცარიელი `env_vars` ცხრილი prompt-ში ნაგულისხმევ MCP ინსტრუქციებსაც რთავს.

## უსაფრთხო რეჟიმი

`SYLVODE_WEBHOOK_SAFE_MODE=1`-ის დაყენება თიშავს:

- CLI აგენტის შესრულებას (`cli_enabled` განიხილება როგორც `false`)
- Callback-ების გაგზავნას (`callback_enabled` განიხილება როგორც `false`)
- WSS გვირაბს (`tunnel_enabled` განიხილება როგორც `false`)

აგენტის სხვა ტიპები (`openclaw`, `sylvode`, `webhook`, `custom`) მუშაობას აგრძელებენ. ეს სერვისს მხოლოდ webhook-ის ქცევამდე ზღუდავს კონფიგურაციის ფაილის რედაქტირების გარეშე.

```bash
SYLVODE_WEBHOOK_SAFE_MODE=1 ./sylvode-webhook config.toml
```

თუ ორივე ცვლადი სხვადასხვა მნიშვნელობით არის დაყენებული, გაშვება ჩავარდება შეტყობინებით:

```
ERROR sylvode_webhook::app: SYLVODE_WEBHOOK_SAFE_MODE="1" and the legacy OPENPR_WEBHOOK_SAFE_MODE="0" disagree; set only SYLVODE_WEBHOOK_SAFE_MODE
```

## მინიმალური კონფიგურაცია

უმცირესი ვალიდური კონფიგურაცია:

```toml
[server]
listen = "127.0.0.1:9090"

[security]
allow_unsigned = true
```

ეს სერვისს უშვებს აგენტებისა და ხელმოწერის შემოწმების გარეშე, ამიტომ ბოტის ყოველ ამოცანას პასუხად მიდის `no_agent`. სასარგებლოა მხოლოდ დეველოპმენტისთვის.

## საწარმოო საკონტროლო სია

- [ ] `webhook_secrets`-ში მიუთითეთ სულ მცირე ერთი ჩანაწერი
- [ ] დატოვეთ `allow_unsigned = false`
- [ ] მოამართეთ სულ მცირე ერთი აგენტი და ცხადად დააყენეთ `message_template` / `prompt_template`
- [ ] CLI აგენტების გამოყენებისას: დააყენეთ `cli_enabled = true` და გადახედეთ შემსრულებლების დაშვებულ სიას
- [ ] გვირაბის გამოყენებისას: გამოიყენეთ `wss://` (არა `ws://`) და დააყენეთ `hmac_secret`
- [ ] დატოვეთ `RUST_LOG=sylvode_webhook=info` (`debug`/`trace` ძალიან ვრცელია)
- [ ] განიხილეთ `SYLVODE_WEBHOOK_SAFE_MODE=1`-ით დაწყება, რათა ჯერ არა-CLI გზები შეამოწმოთ
