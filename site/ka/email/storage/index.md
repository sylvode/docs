---
title: SQLite შენახვა
description: "Email SQLite მონაცემთა ბაზის სქემა, WAL რეჟიმის კონფიგურაცია, შესრულების tuning, მოცულობის დაგეგმვა და ტექნიკური მომსახურების ოპერაციები."
---
# SQLite შენახვა

Email SQLite-ს გამოიყენებს ერთადერთ storage backend-ად, `rusqlite` crate-ის მეშვეობით bundled SQLite კომპილაციით. მონაცემთა ბაზა WAL რეჟიმში გაშვებულია foreign key-ების ჩართვით, სწრაფი კონკურენტული წაკითხვებისა და საიმედო ჩაწერის იზოლაციისთვის.

## მონაცემთა ბაზის კონფიგურაცია

### ნაგულისხმევი პარამეტრები

| პარამეტრი | მნიშვნელობა | აღწერა |
|-----------|-------------|--------|
| `journal_mode` | WAL | Write-Ahead Logging კონკურენტული წაკითხვებისთვის |
| `synchronous` | NORMAL | დაბალანსებული გამძლეობა/შესრულება |
| `foreign_keys` | ON | referential integrity-ის შესრულება |
| `busy_timeout` | 5000ms | ჩაკეტილი მონაცემთა ბაზის ლოდინის დრო |
| `wal_autocheckpoint` | 1000 გვერდი | ავტომატური WAL checkpoint-ის ზღვარი |

### Custom კონფიგურაცია

```rust
use prx_email::db::{EmailStore, StoreConfig, SynchronousMode};

let config = StoreConfig {
    enable_wal: true,
    busy_timeout_ms: 5_000,
    wal_autocheckpoint_pages: 1_000,
    synchronous: SynchronousMode::Normal,
};

let store = EmailStore::open_with_config("./email.db", &config)?;
```

### სინქრონული რეჟიმები

| რეჟიმი | გამძლეობა | შესრულება | გამოყენების შემთხვევა |
|--------|-----------|-----------|----------------------|
| `Full` | მაქსიმალური | ყველაზე ნელი ჩაწერა | ფინანსური ან compliance დატვირთვები |
| `Normal` | კარგი (ნაგულისხმევი) | დაბალანსებული | ზოგადი სამუშაო გამოყენება |
| `Off` | მინიმალური | ყველაზე სწრაფი ჩაწერა | მხოლოდ განვითარება და ტესტირება |

### მეხსიერებაში მონაცემთა ბაზა

ტესტირებისთვის გამოიყენეთ მეხსიერებაში მონაცემთა ბაზა:

```rust
let store = EmailStore::open_in_memory()?;
store.migrate()?;
```

## სქემა

მონაცემთა ბაზის სქემა ინკრემენტული migration-ების მეშვეობით გამოიყენება. `store.migrate()` გაშვება ყველა მოლოდინში migration-ს გამოიყენებს.

### ცხრილები

```mermaid
erDiagram
    accounts {
        int id PK
        text email
        text display_name
        int created_at
        int updated_at
    }

    folders {
        int id PK
        int account_id FK
        text name
        text path
        int created_at
        int updated_at
    }

    messages {
        int id PK
        int account_id FK
        int folder_id FK
        text message_id UK
        text subject
        text sender
        text recipients
        text snippet
        text body_text
        text body_html
        text attachments_json
        text references_header
        int received_at
        int created_at
        int updated_at
    }

    outbox {
        int id PK
        int account_id FK
        text to_recipients
        text subject
        text body_text
        text in_reply_to_message_id
        text provider_message_id
        text status
        int retries
        text last_error
        int next_attempt_at
        int created_at
        int updated_at
    }

    sync_state {
        int id PK
        int account_id FK
        int folder_id FK
        text cursor
        int last_synced_at
        text status
        int updated_at
    }

    feature_flags {
        text key PK
        text description
        int default_enabled
        text risk_level
        int updated_at
    }

    account_feature_flags {
        int account_id FK
        text feature_key FK
        int enabled
        int updated_at
    }

    accounts ||--o{ folders : has
    accounts ||--o{ messages : has
    accounts ||--o{ outbox : has
    accounts ||--o{ sync_state : has
    accounts ||--o{ account_feature_flags : has
    folders ||--o{ messages : contains
    feature_flags ||--o{ account_feature_flags : overrides
```

### ინდექსები

| ცხრილი | ინდექსი | მიზანი |
|--------|---------|--------|
| `messages` | `(account_id)` | შეტყობინებების ფილტრაცია ანგარიشش-ის მიხედვით |
| `messages` | `(folder_id)` | შეტყობინებების ფილტრაცია საქაღალდის მიხედვით |
| `messages` | `(subject)` | LIKE ძიება subject-ებზე |
| `messages` | `(account_id, message_id)` | UPSERT-ისთვის unique შეზღუდვა |
| `outbox` | `(account_id)` | outbox-ის ფილტრაცია ანგარიشش-ის მიხედვით |
| `outbox` | `(status, next_attempt_at)` | შესაფერისი outbox ჩანაწერების claim |
| `sync_state` | `(account_id, folder_id)` | UPSERT-ისთვის unique შეზღუდვა |
| `account_feature_flags` | `(account_id)` | ფუნქციის ნიშნების ძიება |

## Migration-ები

Migration-ები ბინარში ჩაშენებულია და თანმიმდევრობით გამოიყენება:

| Migration | აღწერა |
|-----------|--------|
| `0001_init.sql` | Accounts, folders, messages, sync_state ცხრილები |
| `0002_outbox.sql` | Outbox ცხრილი send pipeline-ისთვის |
| `0003_rollout.sql` | Feature flags და account feature flags |
| `0005_m41.sql` | M4.1 სქემის დახვეწა |
| `0006_m42_perf.sql` | M4.2 შესრულების ინდექსები |

დამატებითი სვეტები (`body_html`, `attachments_json`, `references_header`) `ALTER TABLE`-ის მეშვეობით ემატება, თუ არ არსებობს.

## შესრულების Tuning

### წაკითხვაზე ინტენსიური დატვირთვები

ბევრად მეტი წაკითხვა ვიდრე ჩაწერა მქონე აპლიკაციებისთვის (ტიპიური ელ.ფოსტის კლიენტები):

```rust
let config = StoreConfig {
    enable_wal: true,              // Concurrent reads
    busy_timeout_ms: 10_000,       // Higher timeout for contention
    wal_autocheckpoint_pages: 2_000, // Less frequent checkpoints
    synchronous: SynchronousMode::Normal,
};
```

### ჩაწერაზე ინტენსიური დატვირთვები

მაღალი მოცულობის სინქ ოპერაციებისთვის:

```rust
let config = StoreConfig {
    enable_wal: true,
    busy_timeout_ms: 5_000,
    wal_autocheckpoint_pages: 500, // More frequent checkpoints
    synchronous: SynchronousMode::Normal,
};
```

### მოთხოვნის გეგმის ანალიზი

ნელი შეკითხვების შემოწმება `EXPLAIN QUERY PLAN`-ით:

```sql
EXPLAIN QUERY PLAN
SELECT * FROM messages
WHERE account_id = 1 AND subject LIKE '%invoice%'
ORDER BY received_at DESC LIMIT 50;
```

## მოცულობის დაგეგმვა

### ზრდის მამოძრავებლები

| ცხრილი | ზრდის ნიმუში | შენარჩუნების სტრატეგია |
|--------|-------------|----------------------|
| `messages` | დომინანტური ცხრილი; ყოველ სინქ-თან ერთად იზრდება | ძველი შეტყობინებების პერიოდული გაწმენდა |
| `outbox` | გაგზავნილი + ვერ გაგზავნილი ისტორია გროვდება | ძველი გაგზავნილი ჩანაწერების წაშლა |
| WAL ფაილი | ჩაწერის სიჭარბის დროს სპაიკი | ავტომატური checkpoint |

### მონიტორინგის ზღვრები

- DB ფაილის ზომისა და WAL ზომის დამოუკიდებლად თვალყური
- გაფრთხილება, თუ WAL რამდენიმე checkpoint-ის შემდეგ დიდი რჩება
- გაფრთხილება, თუ outbox-ის ვერ გაგზავნილი backlog ოპერაციულ SLO-ს აჭარბებს

## მონაცემების ტექნიკური მომსახურება

### გასუფთავების დამხმარეები

```rust
// Delete sent outbox records older than 30 days
let cutoff = now - 30 * 86400;
let deleted = repo.delete_sent_outbox_before(cutoff)?;
println!("Deleted {} old sent records", deleted);

// Delete messages older than 90 days
let cutoff = now - 90 * 86400;
let deleted = repo.delete_old_messages_before(cutoff)?;
println!("Deleted {} old messages", deleted);
```

### ტექნიკური მომსახურების SQL

Outbox სტატუსის განაწილების შემოწმება:

```sql
SELECT status, COUNT(*) FROM outbox GROUP BY status;
```

შეტყობინებების ასაკის განაწილება:

```sql
SELECT
  CASE
    WHEN received_at >= strftime('%s','now') - 86400 THEN 'lt_1d'
    WHEN received_at >= strftime('%s','now') - 604800 THEN 'lt_7d'
    ELSE 'ge_7d'
  END AS age_bucket,
  COUNT(*)
FROM messages
GROUP BY age_bucket;
```

WAL checkpoint და კომპაქცია:

```sql
PRAGMA wal_checkpoint(TRUNCATE);
VACUUM;
```

::: warning VACUUM
`VACUUM` მთლიანი მონაცემთა ბაზის ფაილს ახალ-ახალ ააგებს და მონაცემთა ბაზის ზომის ტოლი თავისუფალი სადისკო სივრცე სჭირდება. გაუშვით ტექნიკური მომსახურების ფანჯარაში დიდი წაშლების შემდეგ.
:::

## SQL უსაფრთხოება

ყველა მონაცემთა ბაზის შეკითხვა SQL injection-ის თავიდან ასაცილებლად პარამეტრიზებულ განცხადებებს იყენებს:

```rust
// Safe: parameterized query
conn.execute(
    "SELECT * FROM messages WHERE account_id = ?1 AND message_id = ?2",
    params![account_id, message_id],
)?;
```

დინამიური იდენტიფიკატორები (ცხრილის სახელები, სვეტის სახელები) SQL სტრინგებში გამოყენებამდე `^[a-zA-Z_][a-zA-Z0-9_]{0,62}$`-ის მიმართ ვალიდაციას გადიან.

## შემდეგი ნაბიჯები

- [კონფიგურაციის ცნობარი](/ka/email/configuration/) -- ყველა runtime პარამეტრი
- [პრობლემების მოგვარება](/ka/email/troubleshooting/) -- მონაცემთა ბაზასთან დაკავშირებული პრობლემები
- [IMAP კონფიგურაცია](/ka/email/accounts/#imap) -- სინქ-ის მონაცემთა ნაკადის გაგება

---

## WASM Plugins {#plugins}

Email WASM plugin-ს მოიცავს, რომელიც ელ.ფოსტის კლიენტს WebAssembly-ად compile-ს PRX runtime-ში sandbox-ირებული შესრულებისთვის. Plugin-ი WIT (WebAssembly Interface Types)-ს იყენებს host-call ინტერფეისების განსაზღვრისთვის, WASM-ში hosted კოდს ელ.ფოსტის ოპერაციების გამოძახების საშუალებას იძლევა, მაგ. sync, list, get, search, send და reply.

### არქიტექტურა

```
PRX Runtime (Host)
  |
  +-- WASM Plugin (email-plugin)
        |
        +-- WIT Host-Calls
        |     email.sync    --> Host IMAP sync
        |     email.list    --> Host inbox list
        |     email.get     --> Host message get
        |     email.search  --> Host inbox search
        |     email.send    --> Host SMTP send
        |     email.reply   --> Host SMTP reply
        |
        +-- email.execute   --> Dispatcher
              (forwards to host-calls above)
```

#### შესრულების მოდელი

როდესაც WASM plugin `email.execute`-ს გამოძახებს, plugin-ი გამოძახებას შესაბამის host-call ფუნქციაზე გადაამისამართებს. Host runtime ამუშავებს ფაქტობრივ IMAP/SMTP ოპერაციებს, და შედეგები WIT ინტერფეისის მეშვეობით უბრუნდება.

### ქსელის უსაფრთხოების გადამრთველი

ფაქტობრივი IMAP/SMTP შესრულება WASM კონტექსტიდან ნაგულისხმევად **გამორთულია**. ეს sandbox-ირებულ plugin-ებს განუზრახველი ქსელური კავშირების გაკეთებისგან იცავს.

#### ქსელური ოპერაციების ჩართვა

PRX runtime-ის დაწყებამდე დააყენეთ გარემოს ცვლადი:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

#### ქცევა გამორთვისას

| ოპერაცია | ქცევა |
|---------|-------|
| `email.sync` | `EMAIL_NETWORK_GUARD` შეცდომას აბრუნებს |
| `email.send` | `EMAIL_NETWORK_GUARD` შეცდომას აბრუნებს |
| `email.reply` | `EMAIL_NETWORK_GUARD` შეცდომას აბრუნებს |
| `email.list` | მუშაობს (ლოკალური SQLite-დან კითხულობს) |
| `email.get` | მუშაობს (ლოკალური SQLite-დან კითხულობს) |
| `email.search` | მუშაობს (ლოკალური SQLite-დან კითხულობს) |

::: tip
მხოლოდ-წაკითხვის ოპერაციები (list, get, search) ყოველთვის მუშაობს, რადგან ლოკალური SQLite მონაცემთა ბაზიდან ქსელური წვდომის გარეშე მოიკითხავს. მხოლოდ IMAP/SMTP კავშირებს მოთხოვნი ოპერაციებია დაბლოკილი.
:::

#### Host Capability მიუწვდომელია

როდესაც host runtime ელ.ფოსტის შესაძლებლობას საერთოდ არ უზრუნველყოფს (WASM-გარეშე შესრულების გზა), ოპერაციები `EMAIL_HOST_CAPABILITY_UNAVAILABLE`-ს აბრუნებს.

### Plugin-ის სტრუქტურა

```
wasm-plugin/
  Cargo.toml          # Plugin crate configuration
  plugin.toml         # Plugin manifest
  plugin.wasm         # Pre-compiled WASM binary
  src/
    lib.rs            # Plugin entry point and dispatcher
    bindings.rs       # WIT-generated bindings
  wit/                # WIT interface definitions
    deps/
      prx-host/       # Host-provided interfaces
```

#### Cargo კონფიგურაცია

```toml
[package]
name = "email-plugin"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib", "rlib"]

[dependencies]
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
wit-bindgen = { version = "0.51", features = ["macros"] }

[package.metadata.component]
package = "prx:plugin"

[package.metadata.component.target.dependencies]
"prx:host" = { path = "wit/deps/prx-host" }
```

### Plugin-ის Build

#### წინაპირობები

- Rust toolchain
- `wasm32-wasip1` target

#### Build ნაბიჯები

```bash
# Add WASM target
rustup target add wasm32-wasip1

# Build the plugin
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### Build სკრიპტის გამოყენება

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### WIT ინტერფეისი

Plugin-ი host-თან WIT-განსაზღვრული ინტერფეისების მეშვეობით კომუნიკაციას ახდენს. `prx:host` package შემდეგ host-call ფუნქციებს უზრუნველყოფს:

#### ხელმისაწვდომი Host-Call-ები

| ფუნქცია | აღწერა | ქსელი საჭიროა |
|---------|--------|:-------------:|
| `email.sync` | IMAP inbox-ის სინქ ანგარიşş/საქაღალდისთვის | დიახ |
| `email.list` | შეტყობინებების ჩამოთვლა ლოკალური მონაცემთა ბაზიდან | არა |
| `email.get` | კონკრეტული შეტყობინების მიღება ID-ით | არა |
| `email.search` | შეტყობინებების ძიება მოთხოვნით | არა |
| `email.send` | ახალი ელ.ფოსტის გაგზავნა SMTP-ის მეშვეობით | დიახ |
| `email.reply` | არსებული ელ.ფოსტის პასუხი | დიახ |

#### მოთხოვნა/პასუხის ფორმატი

Host-call-ები მოთხოვნისა და პასუხის payload-ებისთვის JSON სერიალიზაციას იყენებს:

```rust
// Example: list messages
let request = serde_json::json!({
    "account_id": 1,
    "limit": 10
});

let response = host_call("email.list", &request)?;
```

### განვითარების სამუშაო ნაკადი

#### 1. Plugin კოდის შეცვლა

შეცვალეთ `wasm-plugin/src/lib.rs` custom ლოგიკის დასამატებლად:

```rust
// Add pre-processing before email operations
fn before_send(request: &SendRequest) -> Result<(), PluginError> {
    // Custom validation, logging, or transformation
    Ok(())
}
```

#### 2. ხელახლა Build

```bash
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### 3. ლოკალური ტესტირება

ქსელის უსაფრთხოების გადამრთველის გამორთვით ტესტირება:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
# Run your PRX runtime with the updated plugin
```

#### 4. განასახება

კომპილირებული `.wasm` ფაილი დააკოპირეთ PRX runtime-ის plugin დირექტორიაში.

### უსაფრთხოების მოდელი

| შეზღუდვა | შესრულება |
|---------|-----------|
| ქსელური წვდომა | ნაგულისხმევად გამორთული; `PRX_EMAIL_ENABLE_REAL_NETWORK=1` სჭირდება |
| ფაილური სისტემის წვდომა | WASM-დან პირდაპირი ფაილური სისტემის წვდომა არ არის |
| მეხსიერება | WASM linear memory ლიმიტებით შეზღუდული |
| შესრულების დრო | Fuel metering-ით შეზღუდული |
| Token-ის უსაფრთხოება | OAuth token-ებს host მართავს, WASM-ზე არ ექსპოზდება |

::: warning
WASM plugin-ს OAuth token-ებსა ან სერთიფიკატებზე პირდაპირი წვდომა არ აქვს. ყველა ავთენტიფიკაცია host runtime-ის მიერ მუშავდება. Plugin მხოლოდ ოპერაციის შედეგებს იღებს, არა raw სერთიფიკატებს.
:::

### შემდეგი ნაბიჯები

- [ინსტალაცია](/ka/email/getting-started/installation) -- WASM plugin-ის build ინსტრუქციები
- [კონფიგურაციის ცნობარი](/ka/email/configuration/) -- ქსელის უსაფრთხოების გადამრთველი და runtime პარამეტრები
- [პრობლემების მოგვარება](/ka/email/troubleshooting/) -- Plugin-თან დაკავშირებული პრობლემები
