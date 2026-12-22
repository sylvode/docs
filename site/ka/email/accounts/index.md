---
title: ანგარიშის მართვა
description: Email-ში ელ.ფოსტის ანგარიშების შექმნა, კონფიგურაცია და მართვა. მხარს უჭერს მრავალ-ანგარიშიან კონფიგურაციებს დამოუკიდებელი IMAP/SMTP კონფიგურაციებით.
---
# ანგარიშის მართვა

Email მხარს უჭერს მრავალ ელ.ფოსტის ანგარიშს, თითოეული საკუთარი IMAP და SMTP კონფიგურაციით, ავთენტიფიკაციის სერთიფიკატებითა და ფუნქციის ნიშნებით. ანგარიშები SQLite მონაცემთა ბაზაში ინახება და უნიკალური `account_id`-ით იდენტიფიცირდება.

## ანგარიშის შექმნა

გამოიყენეთ `EmailRepository` ახალი ანგარიშის შექმნისთვის:

```rust
use prx_email::db::{EmailRepository, NewAccount};

let account_id = repo.create_account(&NewAccount {
    email: "alice@example.com".to_string(),
    display_name: Some("Alice".to_string()),
    now_ts: current_timestamp(),
})?;
```

### ანგარიშის ველები

| ველი | ტიპი | აღწერა |
|------|------|--------|
| `id` | `i64` | ავტო-გენერირებული primary key |
| `email` | `String` | ელ.ფოსტის მისამართი (IMAP/SMTP მომხმარებლად გამოყენება) |
| `display_name` | `Option<String>` | ადამიანის-წასაკითხი სახელი ანგარიშისთვის |
| `created_at` | `i64` | შექმნის Unix timestamp |
| `updated_at` | `i64` | ბოლო განახლების Unix timestamp |

## ანგარიშის მიღება

```rust
let account = repo.get_account(account_id)?;
if let Some(acct) = account {
    println!("Email: {}", acct.email);
    println!("Name: {}", acct.display_name.unwrap_or_default());
}
```

## მრავალ-ანგარიშიანი კონფიგურაცია

ყოველი ანგარიში დამოუკიდებლად მუშაობს საკუთარით:

- **IMAP კავშირი** -- ცალკე სერვერი, პორტი და სერთიფიკატები
- **SMTP კავშირი** -- ცალკე სერვერი, პორტი და სერთიფიკატები
- **საქაღალდეები** -- ანგარიشش-ზე სინქ-ირებული საქაღალდეების სია
- **სინქ სტატუსი** -- Cursor-ის თვალყური ანგარიშ/საქაღალდის წყვილზე
- **ფუნქციის ნიშნები** -- დამოუკიდებელი ფუნქციის ჩართვა
- **Outbox** -- ცალკე გაგზავნის რიგი შეტყობინება-ზე თვალყურით

```rust
// Account 1: Gmail with OAuth
let gmail_id = repo.create_account(&NewAccount {
    email: "alice@gmail.com".to_string(),
    display_name: Some("Alice (Gmail)".to_string()),
    now_ts: now,
})?;

// Account 2: Work email with password
let work_id = repo.create_account(&NewAccount {
    email: "alice@company.com".to_string(),
    display_name: Some("Alice (Work)".to_string()),
    now_ts: now,
})?;
```

## ფუნქციის ნიშნები

Email ფუნქციის ნიშნებს იყენებს ანგარიშ-ზე ჩართული შესაძლებლობების კონტროლისთვის. ეს ახალი ფუნქციების ეტაპობრივ rollout-ს უჭერს მხარს.

### ხელმისაწვდომი ფუნქციის ნიშნები

| ნიშანი | აღწერა |
|--------|--------|
| `inbox_read` | შეტყობინებების ჩამოთვლა და წაკითხვა |
| `inbox_search` | შეტყობინებების ძიება |
| `email_send` | ახალი ელ.ფოსტის გაგზავნა |
| `email_reply` | ელ.ფოსტაზე პასუხი |
| `outbox_retry` | ვერ გაგზავნილი outbox შეტყობინებების retry |

### ფუნქციის ნიშნების მართვა

```rust
// Enable a feature for a specific account
plugin.set_account_feature(account_id, "email_send", true, now)?;

// Disable a feature
plugin.set_account_feature(account_id, "email_send", false, now)?;

// Set the global default for all accounts
plugin.set_feature_default("inbox_read", true, now)?;

// Check if a feature is enabled
let enabled = plugin.is_feature_enabled(account_id, "email_send")?;
```

### პროცენტ-ზე დაფუძნებული Rollout

ფუნქციების ანგარიშების პროცენტზე rollout:

```rust
// Enable email_send for 50% of accounts
let enabled = plugin.apply_percentage_rollout(
    account_id,
    "email_send",
    50,  // percentage
    now,
)?;
println!("Feature enabled for this account: {}", enabled);
```

Rollout `account_id % 100`-ს იყენებს ანგარიშების bucket-ებად დეტერმინირებული მინიჭებისთვის, restart-ებში თანმიმდევრული ქცევის უზრუნველსაყოფად.

## საქაღალდის მართვა

საქაღალდეები ავტომატურად იქმნება IMAP სინქ-ის დროს, ან შეგიძლიათ ხელით შექმნათ:

```rust
use prx_email::db::NewFolder;

let folder_id = repo.create_folder(&NewFolder {
    account_id,
    name: "INBOX".to_string(),
    path: "INBOX".to_string(),
    now_ts: now,
})?;
```

### საქაღალდეების ჩამოთვლა

```rust
let folders = repo.list_folders(account_id)?;
for folder in &folders {
    println!("{}: {} ({})", folder.id, folder.name, folder.path);
}
```

## შემდეგი ნაბიჯები

- [IMAP კონფიგურაცია](#imap) -- IMAP სერვერის კავშირების კონფიგურაცია
- [SMTP კონფიგურაცია](#smtp) -- SMTP გაგზავნის pipeline-ის კონფიგურაცია
- [OAuth ავთენტიფიკაცია](#oauth) -- Gmail-ისა და Outlook-ისთვის OAuth-ის კონფიგურაცია

---

## IMAP კონფიგურაცია {#imap}

Email IMAP სერვერებთან TLS-ზე `rustls` ბიბლიოთეკის გამოყენებით ერთვება. მხარს უჭერს პაროლის ავთენტიფიკაციას და XOAUTH2-ს Gmail-ისა და Outlook-ისთვის. Inbox სინქ UID-ზე დაფუძნებული და ინკრემენტულია, cursor persistence-ით SQLite მონაცემთა ბაზაში.

### IMAP-ის საბაზო კონფიგურაცია

```rust
use prx_email::plugin::{ImapConfig, AuthConfig};

let imap = ImapConfig {
    host: "imap.example.com".to_string(),
    port: 993,
    user: "you@example.com".to_string(),
    auth: AuthConfig {
        password: Some("your-app-password".to_string()),
        oauth_token: None,
    },
};
```

#### კონფიგურაციის ველები

| ველი | ტიპი | სავალდებულო | აღწერა |
|------|------|-------------|--------|
| `host` | `String` | დიახ | IMAP სერვერის hostname (ცარიელი არ უნდა იყოს) |
| `port` | `u16` | დიახ | IMAP სერვერის პორტი (ჩვეულებრივ 993 TLS-ისთვის) |
| `user` | `String` | დიახ | IMAP მომხმარებელი (ჩვეულებრივ ელ.ფოსტის მისამართი) |
| `auth.password` | `Option<String>` | ერთ-ერთი | IMAP LOGIN-ისთვის App password |
| `auth.oauth_token` | `Option<String>` | ერთ-ერთი | XOAUTH2-ისთვის OAuth access token |

::: warning ავთენტიფიკაცია
`password` ან `oauth_token`-ის ზუსტად ერთი უნდა იყოს დაყენებული. ორივე ან ვერც ერთი ვალიდაციის შეცდომას გამოიწვევს.
:::

### გავრცელებული პროვაიდერის პარამეტრები

| პროვაიდერი | Host | პორტი | Auth მეთოდი |
|-----------|------|-------|-------------|
| Gmail | `imap.gmail.com` | 993 | App password ან XOAUTH2 |
| Outlook / Office 365 | `outlook.office365.com` | 993 | XOAUTH2 (სასურველია) |
| Yahoo | `imap.mail.yahoo.com` | 993 | App password |
| Fastmail | `imap.fastmail.com` | 993 | App password |
| ProtonMail Bridge | `127.0.0.1` | 1143 | Bridge password |

### Inbox-ის სინქ

`sync` მეთოდი IMAP სერვერთან ერთვება, საქაღალდეს ირჩევს, ახალ შეტყობინებებს UID-ის მიხედვით იღებს და SQLite-ში ინახავს:

```rust
use prx_email::plugin::SyncRequest;

plugin.sync(SyncRequest {
    account_id: 1,
    folder: Some("INBOX".to_string()),
    cursor: None,        // Resume from last saved cursor
    now_ts: now,
    max_messages: 100,   // Fetch at most 100 messages per sync
})?;
```

#### სინქ-ის ნაკადი

```mermaid
sequenceDiagram
    participant Plugin as EmailPlugin
    participant DB as SQLite
    participant IMAP as IMAP Server

    Plugin->>DB: Load sync cursor for account/folder
    Plugin->>IMAP: TLS Connect + Login/XOAUTH2
    Plugin->>IMAP: SELECT folder
    Plugin->>IMAP: UID SEARCH (from cursor+1)
    IMAP-->>Plugin: UID list
    loop Each UID
        Plugin->>IMAP: UID FETCH (RFC822)
        IMAP-->>Plugin: Raw message
        Plugin->>Plugin: Parse MIME (headers, body, attachments)
        Plugin->>DB: UPSERT message
    end
    Plugin->>DB: Update sync cursor
    Plugin->>IMAP: LOGOUT
```

#### ინკრემენტული სინქ

Email UID-ზე დაფუძნებული cursor-ებს იყენებს შეტყობინებების ხელახალი მიღების თავიდან ასაცილებლად. ყოველი სინქ-ის შემდეგ:

1. ნანახი ყველაზე მაღალი UID cursor-ად ინახება
2. მომდევნო სინქ `cursor + 1`-დან იწყება
3. არსებული `(account_id, message_id)` წყვილის შეტყობინებები განახლდება (UPSERT)

Cursor `sync_state` ცხრილში ინახება `(account_id, folder_id)` კომპოზიტური გასაღებით.

### მრავალ-საქაღალდიანი სინქ

ერთი ანგარიშისთვის მრავალი საქაღალდის სინქ:

```rust
for folder in &["INBOX", "Sent", "Drafts", "Archive"] {
    plugin.sync(SyncRequest {
        account_id,
        folder: Some(folder.to_string()),
        cursor: None,
        now_ts: now,
        max_messages: 100,
    })?;
}
```

### სინქ Scheduler

პერიოდული სინქ-ისთვის გამოიყენეთ ჩაშენებული sync runner:

```rust
use prx_email::plugin::{SyncJob, SyncRunnerConfig};

let jobs = vec![
    SyncJob { account_id: 1, folder: "INBOX".into(), max_messages: 100 },
    SyncJob { account_id: 1, folder: "Sent".into(), max_messages: 50 },
    SyncJob { account_id: 2, folder: "INBOX".into(), max_messages: 100 },
];

let config = SyncRunnerConfig {
    max_concurrency: 4,         // Max jobs per runner tick
    base_backoff_seconds: 10,   // Initial backoff on failure
    max_backoff_seconds: 300,   // Maximum backoff (5 minutes)
};

let report = plugin.run_sync_runner(&jobs, now, &config);
println!(
    "Run {}: attempted={}, succeeded={}, failed={}",
    report.run_id, report.attempted, report.succeeded, report.failed
);
```

#### Scheduler-ის ქცევა

- **კონკურენტობის ზღვარი**: tick-ზე მაქსიმუმ `max_concurrency` ამოცანა
- **წარუმატებლობის backoff**: ექსპონენციური backoff `base * 2^failures` ფორმულით, `max_backoff_seconds`-ით შეზღუდული
- **ვალაგირების შემოწმება**: ამოცანები გამოტოვდება, თუ backoff ფანჯარა გასული არ არის
- **სტატუსის თვალყური**: `account::folder` გასაღებ-ზე, `(next_allowed_at, failure_count)` ინახება

### შეტყობინებების Parsing

შემომავალი შეტყობინებები `mail-parser` crate-ის გამოყენებით parse-ს:

| ველი | წყარო | შენიშვნა |
|------|-------|----------|
| `message_id` | `Message-ID` header | raw bytes-ის SHA-256-ზე სარეზერვო |
| `subject` | `Subject` header | |
| `sender` | `From` header-დან პირველი მისამართი | |
| `recipients` | `To` header-დან ყველა მისამართი | მძიმით გამოყოფილი |
| `body_text` | პირველი `text/plain` ნაწილი | |
| `body_html` | პირველი `text/html` ნაწილი | სარეზერვო: raw სექციის ამოღება |
| `snippet` | body_text ან body_html-ის პირველი 120 სიმბოლო | |
| `references_header` | `References` header | threading-ისთვის |
| `attachments` | MIME-ის დანართის ნაწილები | JSON-სერიალიზებული metadata |

### TLS

ყველა IMAP კავშირი TLS-ს იყენებს `rustls`-ის მეშვეობით `webpki-roots` სერთიფიკატის bundle-ით. TLS-ის გამორთვა ან STARTTLS-ის გამოყენების პარამეტრი არ არის -- კავშირები ყოველთვის თავიდანვე დაშიფრულია.

### შემდეგი ნაბიჯები

- [SMTP კონფიგურაცია](#smtp) -- ელ.ფოსტის გაგზავნის კონფიგურაცია
- [OAuth ავთენტიფიკაცია](#oauth) -- Gmail-ისა და Outlook-ისთვის XOAUTH2-ის კონფიგურაცია
- [SQLite შენახვა](/ka/email/storage/) -- მონაცემთა ბაზის სქემის გაგება

---

## SMTP კონფიგურაცია {#smtp}

Email ელ.ფოსტას SMTP-ის მეშვეობით `lettre` crate-ით და `rustls` TLS-ით აგზავნის. Outbox pipeline ატომური claim-send-finalize სამუშაო ნაკადს იყენებს დუბლიკატი გაგზავნების თავიდან ასაცილებლად, ექსპონენციური backoff retry-ით და დეტერმინირებული Message-ID idempotency გასაღებებით.

### SMTP-ის საბაზო კონფიგურაცია

```rust
use prx_email::plugin::{SmtpConfig, AuthConfig};

let smtp = SmtpConfig {
    host: "smtp.example.com".to_string(),
    port: 465,
    user: "you@example.com".to_string(),
    auth: AuthConfig {
        password: Some("your-app-password".to_string()),
        oauth_token: None,
    },
};
```

#### კონფიგურაციის ველები

| ველი | ტიპი | სავალდებულო | აღწერა |
|------|------|-------------|--------|
| `host` | `String` | დიახ | SMTP სერვერის hostname (ცარიელი არ უნდა იყოს) |
| `port` | `u16` | დიახ | SMTP სერვერის პორტი (465 implicit TLS-ისთვის, 587 STARTTLS-ისთვის) |
| `user` | `String` | დიახ | SMTP მომხმარებელი (ჩვეულებრივ ელ.ფოსტის მისამართი) |
| `auth.password` | `Option<String>` | ერთ-ერთი | SMTP AUTH PLAIN/LOGIN-ისთვის პაროლი |
| `auth.oauth_token` | `Option<String>` | ერთ-ერთი | XOAUTH2-ისთვის OAuth access token |

### გავრცელებული პროვაიდერის პარამეტრები

| პროვაიდერი | Host | პორტი | Auth მეთოდი |
|-----------|------|-------|-------------|
| Gmail | `smtp.gmail.com` | 465 | App password ან XOAUTH2 |
| Outlook / Office 365 | `smtp.office365.com` | 587 | XOAUTH2 |
| Yahoo | `smtp.mail.yahoo.com` | 465 | App password |
| Fastmail | `smtp.fastmail.com` | 465 | App password |

### ელ.ფოსტის გაგზავნა

#### საბაზო გაგზავნა

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Hello".to_string(),
    body_text: "Message body here.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

#### შეტყობინებაზე პასუხი

```rust
use prx_email::plugin::ReplyEmailRequest;

let response = plugin.reply(ReplyEmailRequest {
    account_id: 1,
    in_reply_to_message_id: "<original-msg-id@example.com>".to_string(),
    body_text: "Thanks for your message!".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

პასუხები ავტომატურად:
- `In-Reply-To` header-ს ადგენს
- `References` chain-ს მშობელი შეტყობინებიდან ააგებს
- მიმღებს მშობელი შეტყობინების გამგზავნისგან გამოიტანს
- subject-ს `Re:`-ის პრეფიქსით ამდიდრებს

### Outbox Pipeline

Outbox pipeline ატომური სასრული მდგომარეობის მანქანის მეშვეობით საიმედო ელ.ფოსტის მიწოდებას უზრუნველყოფს:

```mermaid
stateDiagram-v2
    [*] --> pending: send() / reply()
    pending --> sending: claim (atomic)
    sending --> sent: finalize (success)
    sending --> failed: finalize (error)
    failed --> sending: retry (claim)
    failed --> sending: retry_outbox()
    pending --> sending: retry_outbox()
```

#### სასრული მდგომარეობის მანქანის წესები

| გადასვლა | პირობა | Guard |
|---------|---------|-------|
| `pending` -> `sending` | `claim_outbox_for_send()` | `status IN ('pending','failed') AND next_attempt_at <= now` |
| `sending` -> `sent` | პროვაიდერი მიიღო | `update_outbox_status_if_current(status='sending')` |
| `sending` -> `failed` | პროვაიდერმა უარყო ან ქსელური შეცდომა | `update_outbox_status_if_current(status='sending')` |
| `failed` -> `sending` | `retry_outbox()` | `status IN ('pending','failed') AND next_attempt_at <= now` |

#### Idempotency

ყოველი outbox შეტყობინება იღებს დეტერმინირებულ Message-ID-ს:

```
<outbox-{id}-{retries}@email.local>
```

ეს უზრუნველყოფს, რომ retry-ები ორიგინალი გაგზავნისგან განასხვავებელია, და Message-ID-ით დუბლიკატების ამომვსებელი პროვაიდერები ყოველ retry-ს მიიღებს.

#### Retry Backoff

ვერ გაგზავნილი შეტყობინებები ექსპონენციური backoff-ს იყენებს:

```
next_attempt_at = now + base_backoff * 2^retries
```

5-წამიანი base backoff-ით:

| Retry | Backoff |
|-------|---------|
| 1 | 10s |
| 2 | 20s |
| 3 | 40s |
| 4 | 80s |
| 5 | 160s |
| 6 | 320s |
| 7 | 640s |
| 10 | 5,120s (~85 წთ) |

#### ხელით Retry

```rust
use prx_email::plugin::RetryOutboxRequest;

let response = plugin.retry_outbox(RetryOutboxRequest {
    outbox_id: 42,
    now_ts: now,
    failure_mode: None,
});
```

Retry-ი უარყოფილია, თუ:
- Outbox სტატუსი არის `sent` ან `sending` (retry-ს არ ექვემდებარება)
- `next_attempt_at` ჯერ არ მიღწეულა (`retry_not_due`)

### დანართები

#### დანართით გაგზავნა

```rust
use prx_email::plugin::{SendEmailRequest, AttachmentInput};

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Report attached".to_string(),
    body_text: "Please find the report attached.".to_string(),
    now_ts: now,
    attachment: Some(AttachmentInput {
        filename: "report.pdf".to_string(),
        content_type: "application/pdf".to_string(),
        base64: Some(base64_encoded_content),
        path: None,
    }),
    failure_mode: None,
});
```

#### დანართის Policy

`AttachmentPolicy` ზომისა და MIME ტიპის შეზღუდვებს ამოქმედებს:

```rust
use prx_email::plugin::AttachmentPolicy;

let policy = AttachmentPolicy {
    max_size_bytes: 25 * 1024 * 1024,  // 25 MiB
    allowed_content_types: [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "text/plain",
        "application/zip",
    ].into_iter().map(String::from).collect(),
};
```

| წესი | ქცევა |
|------|-------|
| ზომა `max_size_bytes`-ს აჭარბებს | უარყოფილია `attachment exceeds size limit`-ით |
| MIME ტიპი `allowed_content_types`-ში არ არის | უარყოფილია `attachment content type is not allowed`-ით |
| Path-ზე დაფუძნებული დანართი `attachment_store`-ის გარეშე | უარყოფილია `attachment store not configured`-ით |
| Path storage root-ის გარეთ გადის (`../` traversal) | უარყოფილია `attachment path escapes storage root`-ით |

#### Path-ზე დაფუძნებული დანართები

დისკზე შენახული დანართებისთვის, კონფიგურირეთ attachment store:

```rust
use prx_email::plugin::AttachmentStoreConfig;

let store = AttachmentStoreConfig {
    enabled: true,
    dir: "/var/lib/email/attachments".to_string(),
};
```

Path resolution-ი directory traversal guards-ებს მოიცავს -- კონფიგურირებული storage root-ის გარეთ გადამისამართებული ნებისმიერი path, სიმლინკ-ზე დაფუძნებული escape-ების ჩათვლით, უარყოფილია.

### API პასუხის ფორმატი

ყველა გაგზავნის ოპერაცია `ApiResponse<SendResult>`-ს აბრუნებს:

```rust
pub struct SendResult {
    pub outbox_id: i64,
    pub status: String,          // "sent" or "failed"
    pub retries: i64,
    pub provider_message_id: Option<String>,
    pub next_attempt_at: i64,
}
```

### შემდეგი ნაბიჯები

- [OAuth ავთენტიფიკაცია](#oauth) -- XOAUTH2-ის კონფიგურაცია მოთხოვნილი პროვაიდერებისთვის
- [კონფიგურაციის ცნობარი](/ka/email/configuration/) -- ყველა პარამეტრი და გარემოს ცვლადი
- [პრობლემების მოგვარება](/ka/email/troubleshooting/) -- SMTP-ის გავრცელებული პრობლემები და გადაწყვეტები

---

## OAuth ავთენტიფიკაცია {#oauth}

Email OAuth 2.0 ავთენტიფიკაციას XOAUTH2 მეკანიზმის მეშვეობით IMAP-ისა და SMTP-ისთვის მხარს უჭერს. ეს Outlook/Office 365-ისთვის სავალდებულოა და Gmail-ისთვის სასურველია. Plugin-ი ტოკენის ვადის გასვლის თვალყურს, pluggable refresh პროვაიდერებს და გარემო-ზე დაფუძნებულ hot-reload-ს უზრუნველყოფს.

### XOAUTH2-ის მოქმედების პრინციპი

XOAUTH2 ტრადიციულ პაროლის ავთენტიფიკაციას OAuth access token-ით ცვლის. კლიენტი სპეციალურ ფორმატირებულ სტრინგს აგზავნის IMAP AUTHENTICATE ან SMTP AUTH-ის დროს:

```
user=<email>\x01auth=Bearer <access_token>\x01\x01
```

Email ამას ავტომატურად ამუშავებს, როდესაც `auth.oauth_token` დაყენებულია.

### Gmail OAuth კონფიგურაცია

#### 1. Google Cloud სერთიფიკატების შექმნა

1. გადადით [Google Cloud Console](https://console.cloud.google.com/)-ზე
2. შექმენით პროექტი ან აირჩიეთ არსებული
3. ჩართეთ Gmail API
4. შექმენით OAuth 2.0 სერთიფიკატები (Desktop application ტიპი)
5. დაიმახსოვრეთ **Client ID** და **Client Secret**

#### 2. Access Token-ის მიღება

გამოიყენეთ Google-ის OAuth playground ან საკუთარი OAuth flow access token-ის მისაღებად შემდეგი scopes-ებით:

- `https://mail.google.com/` (სრული IMAP/SMTP წვდომა)

#### 3. Email-ის კონფიგურაცია

```rust
use prx_email::plugin::{AuthConfig, ImapConfig, SmtpConfig};

let auth = AuthConfig {
    password: None,
    oauth_token: Some("ya29.your-access-token-here".to_string()),
};

let imap = ImapConfig {
    host: "imap.gmail.com".to_string(),
    port: 993,
    user: "you@gmail.com".to_string(),
    auth: auth.clone(),
};

let smtp = SmtpConfig {
    host: "smtp.gmail.com".to_string(),
    port: 465,
    user: "you@gmail.com".to_string(),
    auth,
};
```

### Outlook OAuth კონფიგურაცია

Email Outlook/Office 365 OAuth-ისთვის bootstrap სკრიპტს მოიცავს, რომელიც ავტორიზაციის კოდის სრულ flow-ს ამუშავებს.

#### 1. Azure App-ის რეგისტრაცია

1. გადადით [Azure Portal App Registrations](https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)-ზე
2. დარეგისტრირეთ ახალი აპლიკაცია
3. დააყენეთ redirect URI (მაგ., `http://localhost:53682/callback`)
4. დაიმახსოვრეთ **Application (client) ID** და **Directory (tenant) ID**
5. API Permissions-ში დაამატეთ:
   - `offline_access`
   - `https://outlook.office.com/IMAP.AccessAsUser.All`
   - `https://outlook.office.com/SMTP.Send`

#### 2. Bootstrap სკრიპტის გაშვება

```bash
cd /path/to/prx_email
chmod +x scripts/outlook_oauth_bootstrap.sh

CLIENT_ID='your-azure-client-id' \
TENANT='your-tenant-id-or-common' \
REDIRECT_URI='http://localhost:53682/callback' \
./scripts/outlook_oauth_bootstrap.sh
```

სკრიპტი:
1. ავტორიზაციის URL-ს დაბეჭდავს -- გახსენით ბრაუზერში
2. callback URL-ის ან ავტორიზაციის კოდის ჩასვას დაელოდება
3. კოდს access და refresh token-ებად გაცვლის
4. Token-ებს `./outlook_oauth.local.env`-ში `chmod 600`-ით შეინახავს

#### სკრიპტის პარამეტრები

| ფლაგი | აღწერა |
|-------|--------|
| `--output <file>` | Custom output path (ნაგულისხმევი: `./outlook_oauth.local.env`) |
| `--dry-run` | ავტორიზაციის URL-ის დაბეჭდვა და გამოსვლა |
| `-h`, `--help` | გამოყენების ინფორმაციის ჩვენება |

#### გარემოს ცვლადები

| ცვლადი | სავალდებულო | აღწერა |
|--------|-------------|--------|
| `CLIENT_ID` | დიახ | Azure-ის აპლიკაციის client ID |
| `TENANT` | დიახ | Tenant ID ან `common`/`organizations`/`consumers` |
| `REDIRECT_URI` | დიახ | Azure app-ში რეგისტრირებული redirect URI |
| `SCOPE` | არა | Custom scopes (ნაგულისხმევი: IMAP + SMTP + offline_access) |

::: warning უსაფრთხოება
გენერირებული token ფაილი არასოდეს commit-ოთ. დაამატეთ `*.local.env` თქვენს `.gitignore`-ს.
:::

#### 3. Token-ების ჩატვირთვა

Bootstrap სკრიპტის მიერ token-ების გენერირების შემდეგ, source-ი env ფაილი და კონფიგურირეთ Email:

```bash
source ./outlook_oauth.local.env
```

```rust
let auth = AuthConfig {
    password: None,
    oauth_token: Some(std::env::var("OUTLOOK_ACCESS_TOKEN")?),
};
```

### ტოკენის Lifecycle მართვა

#### ვადის გასვლის თვალყური

Email OAuth token-ების ვადის გასვლის timestamp-ებს პროტოკოლის (IMAP/SMTP) მიხედვით თვალს ადევნებს:

```rust
// Set expiry via environment
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800000000");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800000000");
```

ყოველი ოპერაციის წინ plugin-ი ამოწმებს, ეწურება თუ არა token 60 წამში. თუ ეწურება, განახლების მცდელობა ხდება.

#### Pluggable Refresh Provider

განახორციელეთ `OAuthRefreshProvider` trait ავტომატური ტოკენის განახლებისთვის:

```rust
use prx_email::plugin::{
    OAuthRefreshProvider, RefreshedOAuthToken, ApiError, ErrorCode,
};

struct MyRefreshProvider {
    client_id: String,
    client_secret: String,
    refresh_token: String,
}

impl OAuthRefreshProvider for MyRefreshProvider {
    fn refresh_token(
        &self,
        protocol: &str,
        user: &str,
        current_token: &str,
    ) -> Result<RefreshedOAuthToken, ApiError> {
        // Call your OAuth provider's token endpoint
        // Return the new access token and optional expiry
        Ok(RefreshedOAuthToken {
            token: "new-access-token".to_string(),
            expires_at: Some(now + 3600),
        })
    }
}
```

პროვაიდერის plugin-ის შექმნისას მიმაგრება:

```rust
let plugin = EmailPlugin::new_with_config(repo, config)
    .with_refresh_provider(Box::new(MyRefreshProvider {
        client_id: "...".to_string(),
        client_secret: "...".to_string(),
        refresh_token: "...".to_string(),
    }));
```

#### გარემოდან Hot-Reload

OAuth token-ების runtime-ში გადატვირთვა გადატვირთვის გარეშე:

```rust
// Set new tokens in environment
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_TOKEN", "new-imap-token");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_TOKEN", "new-smtp-token");
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800003600");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800003600");

// Trigger reload
plugin.reload_auth_from_env("PRX_EMAIL");
```

`reload_auth_from_env` მეთოდი მოცემული პრეფიქსის გარემოს ცვლადებს კითხულობს და IMAP/SMTP OAuth token-ებსა და ვადის გასვლის timestamp-ებს განაახლებს. OAuth token-ის ჩატვირთვისას შესაბამისი პაროლი გაიწმინდება ორი-ავთენტიფიკაცია-ერთ-ერთის ინვარიანტის შესანარჩუნებლად.

#### სრული კონფიგურაციის Reload

ტრანსპორტის სრული რეკონფიგურაციისთვის:

```rust
plugin.reload_config(new_transport_config)?;
```

ეს ახალ კონფიგს ვალიდაციას გაუწევს და ტრანსპორტის მთლიანი კონფიგურაციას ატომურად შეცვლის.

### OAuth გარემოს ცვლადები

| ცვლადი | აღწერა |
|--------|--------|
| `{PREFIX}_IMAP_OAUTH_TOKEN` | IMAP OAuth access token |
| `{PREFIX}_SMTP_OAUTH_TOKEN` | SMTP OAuth access token |
| `{PREFIX}_IMAP_OAUTH_EXPIRES_AT` | IMAP token-ის ვადის გასვლა (Unix წამები) |
| `{PREFIX}_SMTP_OAUTH_EXPIRES_AT` | SMTP token-ის ვადის გასვლა (Unix წამები) |

პრეფიქსი `reload_auth_from_env()`-ს გადაეცემა. Email-ის ნაგულისხმევი კონფიგურაციისთვის გამოიყენეთ `PRX_EMAIL` პრეფიქსად.

### უსაფრთხოების საუკეთესო პრაქტიკა

1. **Token-ები არასოდეს დალოგოთ.** Email debug შეტყობინებებს სანიტაციას უწევს და ავტორიზაციასთან დაკავშირებულ კონტენტს ასახავს.
2. **გამოიყენეთ refresh token-ები.** Access token-ები ვადასრულდება; სამუშაო გამოყენებისთვის ყოველთვის განახორციელეთ refresh provider.
3. **Token-ები უსაფრთხოდ შეინახეთ.** გამოიყენეთ ფაილის ნებართვები (`chmod 600`) და token ფაილები version control-ში არასოდეს commit-ოთ.
4. **Token-ები რეგულარულად განაახლეთ.** ავტომატური განახლების მიუხედავად, პერიოდულად გადაამოწმეთ token-ების rotation.

### შემდეგი ნაბიჯები

- [ანგარიშის მართვა](/ka/email/accounts/) -- ანგარიშებისა და ფუნქციის ნიშნების მართვა
- [კონფიგურაციის ცნობარი](/ka/email/configuration/) -- ყველა გარემოს ცვლადი და პარამეტრი
- [პრობლემების მოგვარება](/ka/email/troubleshooting/) -- OAuth-თან დაკავშირებული შეცდომების მოგვარება
