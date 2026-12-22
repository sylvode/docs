---
title: ინსტალაცია
description: Email-ის ინსტალაცია source-დან, Cargo დამოკიდებულებად დამატება ან WASM plugin-ის კომპილაცია PRX runtime ინტეგრაციისთვის.
---
# ინსტალაცია

Email შეიძლება გამოყენებულ იქნეს Rust ბიბლიოთეკის დამოკიდებულებად, source-დან დაბილდული დამოუკიდებლად, ან WASM plugin-ად კომპილირებული PRX runtime-ისთვის.

::: tip სასურველია
უმეტეს მომხმარებლებისთვის Email-ის **Cargo დამოკიდებულებად** დამატება Rust პროექტში ელ.ფოსტის შესაძლებლობების ინტეგრაციის ყველაზე სწრაფი გზაა.
:::

## წინაპირობები

| მოთხოვნა | მინიმუმი | შენიშვნა |
|----------|---------|----------|
| Rust | 1.85.0 (2024 edition) | ყველა ინსტალაციის მეთოდი სჭირდება |
| Git | 2.30+ | საცავის clone-ისთვის |
| SQLite | bundled | `rusqlite` bundled ფუნქციის მეშვეობით; სისტემის SQLite არ სჭირდება |
| `wasm32-wasip1` target | latest | მხოლოდ WASM plugin-ის კომპილაციისთვის სჭირდება |

## მეთოდი 1: Cargo დამოკიდებულება (სასურველია)

დაამატეთ Email პროექტის `Cargo.toml`-ში:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

ეს ბიბლიოთეკასა და ყველა დეპენდენციას ამოიღებს, მათ შორის `rusqlite`-ს (bundled SQLite), `imap`-ს, `lettre`-ს და `mail-parser`-ს.

::: warning Build-ის დეპენდენციები
`rusqlite` bundled ფუნქცია SQLite-ს C source-დან compile-ს. Debian/Ubuntu-ზე შეიძლება დაგჭირდეთ:
```bash
sudo apt install -y build-essential pkg-config
```
macOS-ზე Xcode Command Line Tools სჭირდება:
```bash
xcode-select --install
```
:::

## მეთოდი 2: Source-დან Build

საცავის clone-ი და release რეჟიმში build:

```bash
git clone https://github.com/sylvode/email.git
cd email
cargo build --release
```

ტესტების გაშვება ყველაფრის მუშაობის გადასამოწმებლად:

```bash
cargo test
```

Clippy-ის გაშვება lint ვალიდაციისთვის:

```bash
cargo clippy -- -D warnings
```

## მეთოდი 3: WASM Plugin

WASM plugin-ი Email-ს PRX runtime-ში sandbox-ირებული WebAssembly მოდულის სახით გაშვების საშუალებას იძლევა. Plugin-ი WIT (WebAssembly Interface Types)-ს იყენებს host-call ინტერფეისების განსაზღვრისთვის.

### WASM Plugin-ის Build

```bash
cd prx_email

# Add the WASM target
rustup target add wasm32-wasip1

# Build the plugin
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

კომპილირებული plugin-ი მდებარეობს `wasm-plugin/target/wasm32-wasip1/release/prx_email_plugin.wasm`-ში.

ალტერნატიულად, გამოიყენეთ build სკრიპტი:

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### Plugin-ის კონფიგურაცია

WASM plugin-ი შეიცავს `plugin.toml` manifest-ს `wasm-plugin/` დირექტორიაში, რომელიც plugin-ის metadata-სა და შესაძლებლობებს განსაზღვრავს.

### ქსელის უსაფრთხოების გადამრთველი

ნაგულისხმევად WASM plugin-ი გაშვებულია **ჭეშმარიტი ქსელური ოპერაციების გამორთვით**. WASM კონტექსტიდან ჭეშმარიტი IMAP/SMTP კავშირების ჩასართავად:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

გამორთვისას ქსელ-დამოკიდებული ოპერაციები (`email.sync`, `email.send`, `email.reply`) კონტროლირებულ შეცდომას აბრუნებს guard მინიშნებით. ეს უსაფრთხოების ღონისძიებაა sandbox-ირებული plugin-ებიდან განუზრახველი ქსელის წვდომის თავიდან ასაცილებლად.

## დეპენდენციები

Email იყენებს ამ ძირითად დეპენდენციებს:

| Crate | ვერსია | მიზანი |
|-------|--------|--------|
| `rusqlite` | 0.31 | SQLite მონაცემთა ბაზა bundled C კომპილაციით |
| `imap` | 2.4 | IMAP კლიენტი inbox სინქ-ისთვის |
| `lettre` | 0.11 | SMTP კლიენტი ელ.ფოსტის გასაგზავნად |
| `mail-parser` | 0.10 | MIME შეტყობინებების parsing |
| `rustls` | 0.23 | TLS IMAP კავშირებისთვის |
| `rustls-connector` | 0.20 | TLS stream wrapper |
| `serde` / `serde_json` | 1.0 | Serialization მოდელებისა და API პასუხებისთვის |
| `sha2` | 0.10 | SHA-256 სარეზერვო message ID-ებისთვის |
| `base64` | 0.22 | Base64 კოდირება დანართებისთვის |
| `thiserror` | 1.0 | Error ტიპის derivation |

ყველა TLS კავშირი იყენებს `rustls`-ს (pure Rust) -- OpenSSL დეპენდენცია არ არის.

## ინსტალაციის გადამოწმება

Build-ის შემდეგ გადაამოწმეთ ბიბლიოთეკა compile-ს და ტესტები გადის:

```bash
cargo check
cargo test
```

მოსალოდნელი გამოტანა:

```
running 7 tests
test plugin::email_plugin::tests::parse_mime_extracts_text_html_and_attachments ... ok
test plugin::email_plugin::tests::references_chain_appends_parent_message_id ... ok
test plugin::email_plugin::tests::reply_sets_in_reply_to_header_on_outbox ... ok
test plugin::email_plugin::tests::parse_mime_fallback_message_id_is_stable_and_unique ... ok
test plugin::email_plugin::tests::list_search_reject_out_of_range_limit ... ok
test plugin::email_plugin::tests::run_sync_runner_respects_max_concurrency_cap ... ok
test plugin::email_plugin::tests::reload_auth_from_env_updates_tokens ... ok

test result: ok. 7 passed; 0 failed; 0 ignored
```

## შემდეგი ნაბიჯები

- [სწრაფი დაწყება](#quickstart) -- პირველი ელ.ფოსტის ანგარიშის კონფიგურაცია და შეტყობინების გაგზავნა
- [ანგარიშის მართვა](/ka/email/accounts/) -- IMAP, SMTP და OAuth-ის კონფიგურაცია
- [WASM Plugins](/ka/email/storage/#plugins) -- WASM plugin ინტერფეისის შესახებ

---

## სწრაფი დაწყება {#quickstart}

ეს სახელმძღვანელო მოგიყვანთ ნულიდან მოქმედ ელ.ფოსტის კონფიგურაციამდე 5 წუთზე ნაკლებ დროში. ბოლოს გექნებათ Email კონფიგურირებული ანგარიშით, inbox სინქ-ით და ტესტური ელ.ფოსტის გაგზავნით.

::: tip წინაპირობები
Rust 1.85+ ინსტალირებული გჭირდებათ. Build-ის დეპენდენციებისთვის იხილეთ [ინსტალაციის სახელმძღვანელო](/ka/email/getting-started/installation).
:::

### ნაბიჯი 1: Email-ის პროექტში დამატება

შექმენით ახალი Rust პროექტი ან დაამატეთ არსებულს:

```bash
cargo new my-email-app
cd my-email-app
```

დაამატეთ დამოკიდებულება `Cargo.toml`-ში:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

### ნაბიჯი 2: მონაცემთა ბაზის ინიციალიზება

Email SQLite-ს ყველა persistence-ისთვის იყენებს. გახსენით store და გაუშვით migration-ები:

```rust
use prx_email::db::{EmailStore, EmailRepository, NewAccount};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Open (or create) a SQLite database file
    let store = EmailStore::open("./email.db")?;

    // Run migrations to create all tables
    store.migrate()?;

    // Create a repository for database operations
    let repo = EmailRepository::new(&store);

    println!("Database initialized successfully.");
    Ok(())
}
```

მონაცემთა ბაზა ნაგულისხმევად WAL რეჟიმით, foreign key-ების ჩართვითა და 5-წამიანი busy timeout-ით იქმნება.

### ნაბიჯი 3: ელ.ფოსტის ანგარიშის შექმნა

```rust
let now = std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)?
    .as_secs() as i64;

let account_id = repo.create_account(&NewAccount {
    email: "you@example.com".to_string(),
    display_name: Some("Your Name".to_string()),
    now_ts: now,
})?;

println!("Created account ID: {}", account_id);
```

### ნაბიჯი 4: ტრანსპორტის კონფიგურაცია და Plugin-ის შექმნა

```rust
use prx_email::plugin::{
    EmailPlugin, EmailTransportConfig, ImapConfig, SmtpConfig,
    AuthConfig, AttachmentPolicy,
};

let config = EmailTransportConfig {
    imap: ImapConfig {
        host: "imap.example.com".to_string(),
        port: 993,
        user: "you@example.com".to_string(),
        auth: AuthConfig {
            password: Some("your-app-password".to_string()),
            oauth_token: None,
        },
    },
    smtp: SmtpConfig {
        host: "smtp.example.com".to_string(),
        port: 465,
        user: "you@example.com".to_string(),
        auth: AuthConfig {
            password: Some("your-app-password".to_string()),
            oauth_token: None,
        },
    },
    attachment_store: None,
    attachment_policy: AttachmentPolicy::default(),
};

let plugin = EmailPlugin::new_with_config(repo, config);
```

### ნაბიჯი 5: Inbox-ის სინქ

```rust
use prx_email::plugin::SyncRequest;

let result = plugin.sync(SyncRequest {
    account_id,
    folder: Some("INBOX".to_string()),
    cursor: None,
    now_ts: now,
    max_messages: 50,
});

match result {
    Ok(()) => println!("Inbox synced successfully."),
    Err(e) => eprintln!("Sync failed: {:?}", e),
}
```

### ნაბიჯი 6: შეტყობინებების ჩამოთვლა

```rust
use prx_email::plugin::ListMessagesRequest;

let messages = plugin.list(ListMessagesRequest {
    account_id,
    limit: 10,
})?;

for msg in &messages {
    println!(
        "[{}] {} - {}",
        msg.message_id,
        msg.sender.as_deref().unwrap_or("unknown"),
        msg.subject.as_deref().unwrap_or("(no subject)"),
    );
}
```

### ნაბიჯი 7: ელ.ფოსტის გაგზავნა

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id,
    to: "recipient@example.com".to_string(),
    subject: "Hello from Email".to_string(),
    body_text: "This is a test email sent via Email.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});

if response.ok {
    let result = response.data.as_ref().unwrap();
    println!("Sent! Outbox ID: {}, Status: {}", result.outbox_id, result.status);
} else {
    let error = response.error.as_ref().unwrap();
    eprintln!("Send failed: {:?} - {}", error.code, error.message);
}
```

### ნაბიჯი 8: მეტრიკების შემოწმება

```rust
let metrics = plugin.metrics_snapshot();
println!("Sync attempts: {}", metrics.sync_attempts);
println!("Sync success:  {}", metrics.sync_success);
println!("Sync failures: {}", metrics.sync_failures);
println!("Send failures: {}", metrics.send_failures);
println!("Retry count:   {}", metrics.retry_count);
```

### რა გაქვთ ახლა

ამ ნაბიჯების სრულდების შემდეგ, თქვენი აპლიკაცია:

| კომპონენტი | სტატუსი |
|-----------|---------|
| SQLite მონაცემთა ბაზა | ინიციალიზებული სრული სქემით |
| ელ.ფოსტის ანგარიში | შექმნილი და კონფიგურირებული |
| IMAP სინქ | დაკავშირებული და შეტყობინებებს იღებს |
| SMTP outbox | მზადაა ატომური გაგზავნის pipeline-ით |
| მეტრიკები | სინქ-ისა და გაგზავნის ოპერაციების თვალყური |

### გავრცელებული პროვაიდერის პარამეტრები

| პროვაიდერი | IMAP Host | IMAP Port | SMTP Host | SMTP Port | Auth |
|-----------|-----------|-----------|-----------|-----------|------|
| Gmail | `imap.gmail.com` | 993 | `smtp.gmail.com` | 465 | App password ან OAuth |
| Outlook | `outlook.office365.com` | 993 | `smtp.office365.com` | 587 | OAuth (სასურველია) |
| Yahoo | `imap.mail.yahoo.com` | 993 | `smtp.mail.yahoo.com` | 465 | App password |
| Fastmail | `imap.fastmail.com` | 993 | `smtp.fastmail.com` | 465 | App password |

::: warning Gmail
Gmail-ს სჭირდება **App Password** (2FA ჩართვით) ან **OAuth 2.0**. ჩვეულებრივი პაროლები IMAP/SMTP-ით არ მუშაობს. კონფიგურაციის ინსტრუქციებისთვის იხილეთ [OAuth სახელმძღვანელო](/ka/email/accounts/#oauth).
:::

### შემდეგი ნაბიჯები

- [IMAP კონფიგურაცია](/ka/email/accounts/#imap) -- IMAP-ის გაფართოებული პარამეტრები და მრავალ-საქაღალდიანი სინქ
- [SMTP კონფიგურაცია](/ka/email/accounts/#smtp) -- Outbox pipeline, retry ლოგიკა და დანართების დამუშავება
- [OAuth ავთენტიფიკაცია](/ka/email/accounts/#oauth) -- Gmail-ისა და Outlook-ისთვის OAuth-ის კონფიგურაცია
- [SQLite შენახვა](/ka/email/storage/) -- მონაცემთა ბაზის tuning და მოცულობის დაგეგმვა
