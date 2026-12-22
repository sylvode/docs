# პრობლემების მოგვარება

## გავრცელებული პრობლემები

### სერვისი არ ეშვება

**სიმპტომი:** პროცესი გაშვებისთანავე სრულდება, stdout-ზე `ERROR` ხაზით.

**მიზეზები:**

1. **კონფიგურაციის ფაილი ვერ მოიძებნა ან არავალიდურია.** ჟურნალში წერია `failed to load config from <path>: ...`. არგუმენტის გარეშე სერვისი კითხულობს `config.toml`-ს მიმდინარე სამუშაო დირექტორიაში. ორივე, `[server]` (`listen`-ით) და `[security]`, უნდა არსებობდეს; აკლებული სექცია აღიწერება, მაგალითად, როგორც ``missing field `security` ``.
2. **პორტი დაკავებულია.** ჟურნალში წერია `failed to bind <address>: ...`.
3. **კონფლიქტური უსაფრთხო რეჟიმის ცვლადები.** `SYLVODE_WEBHOOK_SAFE_MODE` და ძველი `OPENPR_WEBHOOK_SAFE_MODE` ორივე დაყენებულია და ერთმანეთს არ ემთხვევა; დააყენეთ მხოლოდ `SYLVODE_WEBHOOK_SAFE_MODE`.
4. **კონფლიქტური `RUST_LOG` დირექტივები.** ძველი `openpr_webhook=...` დირექტივა და `sylvode_webhook=...` დირექტივა სხვა დონით; ეს stderr-ზე აღიწერება როგორც `error: RUST_LOG directive ... disagree; use only sylvode_webhook directives`.

### 401 Unauthorized webhook POST-ზე

**სიმპტომი:** Webhook მოთხოვნები აბრუნებს HTTP 401-ს ცარიელი შიგთავსით.

**მიზეზები:**

1. **ხელმოწერის header აკლია.** `allow_unsigned = false`-ის შემთხვევაში მოთხოვნა უნდა შეიცავდეს `X-Webhook-Signature`-ს, `X-Sylvode-Signature`-ს ან ძველ `X-OpenPR-Signature`-ს, მნიშვნელობით `sha256=<hex-digest>` (პრეფიქსი არასავალდებულოა).

2. **არასწორი საიდუმლო.** HMAC-SHA256 digest უნდა ემთხვეოდეს `security.webhook_secrets`-ის ერთ-ერთ საიდუმლოს. შეამოწმეთ, რომ Sylvode-ს webhook-ის საიდუმლო და მიმღები მხარე ერთსა და იმავე სტრიქონს იყენებენ.

3. **შიგთავსის შეუსაბამობა.** ხელმოწერა მოთხოვნის დაუმუშავებელ შიგთავსზე გამოითვლება. თუ proxy ან შუალედური პროგრამა შიგთავსს ცვლის (მაგალითად, JSON-ის ხელახლა დაკოდირებით), ხელმოწერა აღარ ემთხვევა.

4. **ერთმანეთთან შეუსაბამო ხელმოწერის header-ები.** როცა რამდენიმე ხელმოწერის header არსებობს, ყველა ერთსა და იმავე ხელმოწერას უნდა შეიცავდეს; წინააღმდეგ შემთხვევაში მოთხოვნა უარყოფილია, მაშინაც კი, თუ ერთ-ერთი ვალიდურია. არა-ASCII მნიშვნელობაც უარყოფილია.

ჟურნალი აჩვენებს `Invalid webhook signature`-ს 1-3 მიზეზებისთვის და `Refused webhook signature headers: ...`-ს მე-4 მიზეზისთვის (ორივე `WARN`).

**დიაგნოსტიკა:**

```bash
# Compute the expected signature for a body
printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"

# Temporarily allow unsigned requests for testing
# (config.toml)
[security]
allow_unsigned = true
```

### 400 Bad Request

**სიმპტომი:** სწორად ხელმოწერილი მოთხოვნა აბრუნებს HTTP 400-ს ცარიელი შიგთავსით.

**მიზეზი:** შიგთავსი ვალიდური JSON არ არის.

### მოვლენა უგულებელყოფილია (not_bot_task)

**სიმპტომი:** პასუხია `{"reason":"not_bot_task","status":"ignored"}`.

**მიზეზი:** მონაცემები ბოტის ამოცანა არ არის. Sylvode Webhook ამუშავებს მხოლოდ ისეთ მონაცემებს, რომელთა `bot_context`-ს აქვს `is_bot_task = true` და არაცარიელი `bot_name` ან `bot_id`, ან worker-ის AI ამოცანის კონვერტებს `task_id`-ითა და `ai_participant_id`-ით.

**გამოსწორება:** Sylvode API `bot_context`-ს ავსებს მხოლოდ მაშინ, როცა webhook-ს აქვს ბოტ-მომხმარებელი (`bot_user_id`) და მოვლენის issue ამ ბოტ-მომხმარებელზეა მინიჭებული, ან, `comment.created`-ის შემთხვევაში, როცა კომენტარი მას მოიხსენიებს. სხვა მიწოდებები შეიცავს `"bot_context": null`-ს. ბოტის ამოცანა ასე გამოიყურება:

```json
{
  "event": "issue.assigned",
  "bot_context": {
    "is_bot_task": true,
    "bot_id": "...",
    "bot_name": "Code Agent",
    "bot_agent_type": "cli",
    "trigger_reason": "assigned",
    "webhook_id": "..."
  },
  "data": { ... }
}
```

`RUST_LOG=sylvode_webhook=debug`-ით თითოეული უგულებელყოფილი მოვლენა ჟურნალში იწერება როგორც `Webhook event dropped: is_bot_task=false`.

### აგენტი ვერ მოიძებნა

**სიმპტომი:** პასუხია `{"bot_key":"...","route":{...},"status":"no_agent"}`.

**მიზეზი:** არცერთი კონფიგურირებული აგენტი არ ემთხვევა ბოტის გასაღებს (`bot_name`, ან `bot_id`, როცა სახელი არ არის), ბოტის აგენტის ტიპს ან მარშრუტს.

**გამოსწორება:**

1. შეამოწმეთ, რომ აგენტის `id` ზუსტად ემთხვევა ბოტის გასაღებს, ან მისი `name` მას ემთხვევა ASCII რეგისტრის გაუთვალისწინებლად
2. შეამოწმეთ, რომ აგენტის `agent_type` ზუსტად ემთხვევა `bot_agent_type`-ს
3. შეადარეთ კანდიდატი აგენტების `[agents.route]` შეზღუდვები პასუხში არსებულ `route` ობიექტს; მარშრუტის მქონე აგენტი გამოიტოვება, როცა რომელიმე შეზღუდვა არ ემთხვევა

### CLI აგენტი აბრუნებს "disabled"-ს

**სიმპტომი:** შედეგია `"cli disabled by feature flag or safe mode"`.

**მიზეზები:**

1. `features.cli_enabled` არ არის დაყენებული `true`-ზე
2. უსაფრთხო რეჟიმი ჩართულია (`SYLVODE_WEBHOOK_SAFE_MODE` ან ძველი `OPENPR_WEBHOOK_SAFE_MODE` არის `1`, `true`, `yes` ან `on`)

**გამოსწორება:**

```toml
[features]
cli_enabled = true
```

და დარწმუნდით, რომ უსაფრთხო რეჟიმი აქტიური არ არის:

```bash
echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
# Should be empty, or values other than 1/true/yes/on
```

### CLI შემსრულებელი "not allowed"

**სიმპტომი:** გაშვება ჩავარდება შეტყობინებით `executor not allowed: <name>` (ჟურნალში იწერება როგორც `CLI agent failed` და შეცდომის callback-ში აისახება როგორც `stderr_tail`).

**მიზეზი:** CLI აგენტის `executor` ველი დაშვებულ სიაში არ არის.

**დაშვებული შემსრულებლები:**
- `codex`
- `claude-code`
- `opencode`

ნებისმიერი სხვა მნიშვნელობა უსაფრთხოების მიზეზებით უარყოფილია.

### CLI აგენტი იღებს სიტყვასიტყვით prompt-ს ან შეტყობინებას

**სიმპტომი:** AI აგენტი იღებს `Fix issue ISSUE_ID: TITLE`-ს, ან შეტყობინებაში წერია `[TPL_PROJECT] TPL_EVENT: ...`.

**მიზეზი:** `prompt_template` ან `message_template` დაყენებული არ არის, მიმდინარე რელიზის ჩაშენებული ნაგულისხმევი მნიშვნელობები კი არ ივსება.

**გამოსწორება:** დააყენეთ ისინი ცხადად, მაგალითად `prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"`. იხილეთ [შეტყობინებების შაბლონები](../agents/index.md#message-templates).

### გვირაბი არ ეშვება

**სიმპტომი:** გაშვების ჟურნალი აჩვენებს `tunnel subsystem disabled (feature flag or safe mode)`-ს, ან `tunnel enabled but url is missing`-ს (ან `agent_id` / `auth_token`), და დაკავშირების მცდელობა არ ხდება.

**გამოსწორება:** დააყენეთ როგორც `features.tunnel_enabled = true`, ისე `tunnel.enabled = true`, დარწმუნდით, რომ უსაფრთხო რეჟიმი გამორთულია, და დააყენეთ `tunnel.url`, `tunnel.agent_id` და `tunnel.auth_token`. აკლებული ველი გვირაბს აჩერებს სერვისის გადატვირთვამდე.

### გვირაბი ვერ უკავშირდება

**სიმპტომი:** ჟურნალები განმეორებით აჩვენებს `tunnel connect failed: ...`-ს.

**მიზეზები:**

1. **ქსელის პრობლემა.** შეამოწმეთ, რომ მართვის სიბრტყის სერვერი ხელმისაწვდომია.
2. **ავთენტიფიკაციის შეცდომა.** შეამოწმეთ, რომ `tunnel.auth_token` სწორია.
3. **TLS-ის პრობლემა.** `wss://`-ისთვის სერვერის სერტიფიკატი ვალიდური უნდა იყოს.

URL, რომელიც არ იწყება `ws://`-ით ან `wss://`-ით, ნაცვლად ამისა ჟურნალში იწერება როგორც `tunnel url must start with ws:// or wss://: <url>`.

**დიაგნოსტიკა:**

```bash
# Test WebSocket connectivity manually (requires wscat)
wscat -c wss://control.example.com/ws -H "Authorization: Bearer your-token"
```

### გვირაბი გამუდმებით ხელახლა უკავშირდება

**სიმპტომი:** ჟურნალები ციკლურად აჩვენებს `tunnel disconnected, reconnecting in Ns`-ს.

**ნორმალური ქცევა:** გვირაბი ხელახლა უკავშირდება ექსპონენციალური backoff-ით (`tunnel_reconnect_backoff_max_secs`-მდე). კავშირის გაწყვეტის მიზეზისთვის შეამოწმეთ მართვის სიბრტყის ჟურნალები.

**მორგება:**

```toml
[tunnel]
reconnect_secs = 3        # Base retry interval
heartbeat_secs = 20       # Keep-alive interval

[runtime]
tunnel_reconnect_backoff_max_secs = 120  # Max backoff
```

### Callback-ების შეცდომები ან აკლებული callback-ები

**სიმპტომი:** ჟურნალები აჩვენებს `start callback failed: ...`-ს ან `final callback failed: ...`-ს, ან callback საერთოდ არ მოდის.

**მიზეზები:**

1. **callback_enabled არის false ან callback_url ცარიელია.** მაშინ callback-ები ჟურნალის ხაზის გარეშე გამოიტოვება.
2. **მოსალოდნელი იყო წარმატების callback.** `POST /webhook`-იდან მოსული ამოცანებისთვის წარმატებული გაშვება callback-ს არ აგზავნის; ამას მხოლოდ შეცდომები და ვადის ამოწურვები აკეთებენ. იხილეთ [მდგომარეობის გადასვლის სასიცოცხლო ციკლი](../agents/executors.md#cli).
3. **skip_callback_state არის true.** მაშინ დაწყების callback არ იგზავნება, ხოლო webhook-ის გზით გაშვებები შედეგის callback-ს არ აგზავნიან.
4. **არავალიდური callback_url.** შეამოწმეთ, რომ URL ხელმისაწვდომია; `callback = "mcp"`-ისთვის ეს არის MCP სერვერის `POST /mcp/rpc` endpoint მის HTTP ტრანსპორტზე.
5. **ავთენტიფიკაციის შეცდომა.** დააყენეთ `callback_token`; Sylvode-ს MCP სერვერის HTTP ტრანსპორტი ყოველ მოთხოვნაზე ბოტ-ტოკენს (`opr_...`) მოითხოვს.
6. **უარყოფილი გამოძახება.** JSON-RPC `error`, ინსტრუმენტის შედეგი `isError: true`-ით, ან (`api` რეჟიმში) პასუხში არანულოვანი `code` ჟურნალში ჩავარდნილ callback-ად იწერება.
7. **ვადის ამოწურვა.** HTTP-ის ნაგულისხმევი ვადა 15 წამია. გაზარდეთ ის `runtime.http_timeout_secs`-ით.

### Sylvode სერვისს არ აწვდის

**სიმპტომი:** სერვისამდე არაფერი აღწევს, ან Sylvode უარს ამბობს webhook-ის URL-ის შენახვაზე.

**მიზეზები:**

1. **კერძო მისამართი.** Sylvode API webhook-ის URL-ებს კერძო და loopback მისამართებთან მიმართებით ამოწმებს. კერძო ქსელში მდებარე ჰოსტზე მისაწოდებლად ჩამოთვალეთ ის Sylvode-ს კონფიგურაციის `[outbound] allowed_hosts`-ში (`allow_private = true` შემოწმებას თიშავს; მხოლოდ დახურული ქსელებისთვის).
2. **არ არის გამოწერილი.** Webhook-მა უნდა გამოიწეროს მოვლენა, გამოწერა კი მხოლოდ ამ მოვლენებისაა შესაძლებელი: `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`.
3. **ჩავარდნილი მიწოდება.** მიწოდებები არ მეორდება. Sylvode თითოეულ მიწოდებას აღრიცხავს მისი პასუხის სტატუსითა და შეცდომით; ჩამოთვალეთ ისინი `GET /api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries`-ით.

### OpenClaw/Sylvode/Custom აგენტის შესრულების შეცდომები

**სიმპტომი:** შედეგი შეიცავს `exec_error: ...`-ს, `error: ...`-ს ან `custom_error: ...`-ს.

**მიზეზები:**

1. **ბინარული ვერ მოიძებნა.** შეამოწმეთ, რომ `command` არსებობს და შესრულებადია. `command` უნდა იყოს ერთი შესრულებადი ფაილი; ჰარებიანი მნიშვნელობა, როგორიცაა `openclaw message send`, ერთ ფაილის სახელად იძებნება და ჩავარდება.
2. **წვდომა აკრძალულია.** sylvode-webhook პროცესს შესრულების უფლება უნდა ჰქონდეს.
3. **ვადის ამოწურვა.** ეს ბრძანებები ჩერდება `runtime.http_timeout_secs`-ის ან 60 წამის შემდეგ, იმის მიხედვით, რომელი მეტია.
4. **არანულოვანი დასრულების კოდი.** `openclaw`-ისა და `sylvode`-ისთვის შედეგია `error: <stderr>`. `custom` აგენტი თავის stdout-ს აბრუნებს დასრულების კოდის მიუხედავად.

**დიაგნოსტიკა:**

```bash
# Test the command manually with the same arguments the service uses
/usr/local/bin/openclaw --channel signal --target "+1234567890" --message "test"
```

## დიაგნოსტიკის საკონტროლო სია

1. **შეამოწმეთ სერვისის ჯანმრთელობა:**
   ```bash
   curl http://localhost:9090/health
   # Should return: ok
   ```

2. **შეამოწმეთ ჩატვირთული აგენტები:**
   გაშვების ჟურნალში მოძებნეთ `Loaded N agent(s)`.

3. **ჩართეთ debug ჟურნალირება:**
   ```bash
   RUST_LOG=sylvode_webhook=debug ./sylvode-webhook config.toml
   ```

4. **შეამოწმეთ ხელმოწერა ხელით:**
   ```bash
   printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"
   ```

5. **შეამოწმეთ ხელმოუწერელი მოთხოვნებით (მხოლოდ დეველოპმენტისთვის):**
   ```toml
   [security]
   allow_unsigned = true
   ```

6. **შეამოწმეთ უსაფრთხო რეჟიმის სტატუსი:**
   ```bash
   # If on, tunnel/cli/callback are force-disabled
   echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
   ```

7. **შეამოწმეთ stderr მოძველების შეტყობინებებზე:** ხაზი, რომელიც `warning: the ... is deprecated`-ით იწყება, ასახელებს გამოყენებულ ძველ სახელსა და მის ჩანაცვლებას.

## ჟურნალის შეტყობინებების ცნობარი

ჟურნალის ხაზები stdout-ში იწერება ფორმით `<timestamp>  <LEVEL> sylvode_webhook::<module>: <message>`.

| ჟურნალის დონე | შეტყობინება | მნიშვნელობა |
|-----------|---------|---------|
| INFO | `Loaded N agent(s)` | კონფიგურაცია წარმატებით ჩაიტვირთა |
| INFO | `tunnel subsystem disabled (feature flag or safe mode)` | გვირაბი არ გაშვებულა |
| INFO | `sylvode-webhook listening on ...` | სერვერი მოსასმენ მისამართზე ეშვება |
| INFO | `Received webhook event: ...` | ხელმოწერილი მოთხოვნა დამუშავდა |
| INFO | `Dispatching to agent: <name> (<type>)` | აგენტი არჩეულია, მიმდინარეობს განაწილება |
| INFO | `CLI agent spawned` / `CLI agent completed` | CLI გაშვება დაიწყო / წარმატებით დასრულდა |
| INFO | `tunnel connected: ...` | WSS გვირაბი დამყარდა |
| INFO | `received SIGTERM, shutting down` / `sylvode-webhook stopped` | წესრიგში გამორთვა |
| DEBUG | `Webhook event dropped: is_bot_task=false` | მოვლენა ბოტის ამოცანა არ იყო |
| WARN | `Invalid webhook signature` | ხელმოწერა აკლია ან არ ემთხვევა |
| WARN | `Refused webhook signature headers: ...` | ხელმოწერის header-ები ერთმანეთს არ ემთხვევა ან არასწორი ფორმისაა |
| WARN | `No agent for bot task` | შესაბამისი აგენტი ვერ მოიძებნა |
| WARN | `start callback failed: ...` / `final callback failed: ...` | Callback არ იქნა მიღებული |
| WARN | `tunnel enabled but ... is missing` | გვირაბის კონფიგურაცია არასრულია; გვირაბი არ გაშვებულა |
| WARN | `tunnel connect failed: ...` | WebSocket კავშირის შეცდომა |
| WARN | `tunnel disconnected, reconnecting in Ns` | გვირაბის კავშირი დაიკარგა |
| WARN | `tunnel using insecure ws:// transport; prefer wss:// in production` | TLS არ გამოიყენება |
| WARN | `tunnel signature verify failed for msg_id=...` | შემომავალი კონვერტი უარყოფილია |
| ERROR | `failed to load config from ...` | კონფიგურაცია აკლია ან არავალიდურია |
| ERROR | `failed to bind ...` | მოსასმენი მისამართი მიუწვდომელია |
| ERROR | `CLI agent failed` | CLI გაშვება ჩავარდა ან მისი ვადა ამოიწურა |
| ERROR | `tunnel url must start with ws:// or wss://: ...` | გვირაბის არავალიდური URL |
| ERROR | `openclaw failed: ...` | OpenClaw-ის ბრძანებამ არანულოვანი კოდი დააბრუნა |
