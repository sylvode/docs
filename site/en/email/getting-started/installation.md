---
title: Installation
description: Install Email from source, add as a Cargo dependency, or build the WASM plugin for PRX runtime integration.
---
# Installation

Email can be used as a Rust library dependency, built from source for standalone use, or compiled as a WASM plugin for the PRX runtime.

::: tip Recommended
For most users, adding Email as a **Cargo dependency** is the fastest way to integrate email capabilities into your Rust project.
:::

## Prerequisites

| Requirement | Minimum | Notes |
|-------------|---------|-------|
| Rust | 1.85.0 (2024 edition) | Required for all installation methods |
| Git | 2.30+ | For cloning the repository |
| SQLite | bundled | Included via `rusqlite` bundled feature; no system SQLite needed |
| `wasm32-wasip1` target | latest | Only needed for WASM plugin compilation |

## Method 1: Cargo Dependency (Recommended)

Add Email to your project's `Cargo.toml`:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

This pulls the library and all dependencies including `rusqlite` (bundled SQLite), `imap`, `lettre`, and `mail-parser`.

::: warning Build Dependencies
The `rusqlite` bundled feature compiles SQLite from C source. On Debian/Ubuntu you may need:
```bash
sudo apt install -y build-essential pkg-config
```
On macOS, Xcode Command Line Tools are required:
```bash
xcode-select --install
```
:::

## Method 2: Build from Source

Clone the repository and build in release mode:

```bash
git clone https://github.com/sylvode/email.git
cd email
cargo build --release
```

Run the test suite to verify everything works:

```bash
cargo test
```

Run clippy for lint validation:

```bash
cargo clippy -- -D warnings
```

## Method 3: WASM Plugin

The WASM plugin allows Email to run inside the PRX runtime as a sandboxed WebAssembly module. The plugin uses WIT (WebAssembly Interface Types) to define host-call interfaces.

### Build the WASM Plugin

```bash
cd prx_email

# Add the WASM target
rustup target add wasm32-wasip1

# Build the plugin
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

The compiled plugin is located at `wasm-plugin/target/wasm32-wasip1/release/prx_email_plugin.wasm`.

Alternatively, use the build script:

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### Plugin Configuration

The WASM plugin includes a `plugin.toml` manifest in the `wasm-plugin/` directory that defines the plugin metadata and capabilities.

### Network Safety Switch

By default, the WASM plugin runs with **real network operations disabled**. To enable actual IMAP/SMTP connections from the WASM context:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

When disabled, network-dependent operations (`email.sync`, `email.send`, `email.reply`) return a controlled error with a guard hint. This is a safety measure to prevent unintended network access from sandboxed plugins.

## Dependencies

Email uses the following key dependencies:

| Crate | Version | Purpose |
|-------|---------|---------|
| `rusqlite` | 0.31 | SQLite database with bundled C compilation |
| `imap` | 2.4 | IMAP client for inbox sync |
| `lettre` | 0.11 | SMTP client for sending email |
| `mail-parser` | 0.10 | MIME message parsing |
| `rustls` | 0.23 | TLS for IMAP connections |
| `rustls-connector` | 0.20 | TLS stream wrapper |
| `serde` / `serde_json` | 1.0 | Serialization for models and API responses |
| `sha2` | 0.10 | SHA-256 for fallback message IDs |
| `base64` | 0.22 | Base64 encoding for attachments |
| `thiserror` | 1.0 | Error type derivation |

All TLS connections use `rustls` (pure Rust) -- no OpenSSL dependency.

## Verify Installation

After building, verify that the library compiles and tests pass:

```bash
cargo check
cargo test
```

Expected output:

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

## Next Steps

- [Quick Start](#quickstart) -- Set up your first email account and send a message
- [Account Management](/en/email/accounts/) -- Configure IMAP, SMTP, and OAuth
- [WASM Plugins](/en/email/storage/#plugins) -- Learn about the WASM plugin interface

---

## Quick Start {#quickstart}

This guide takes you from zero to a working email setup in under 5 minutes. By the end, you will have Email configured with an account, inbox synced, and a test email sent.

::: tip Prerequisites
You need Rust 1.85+ installed. See the [Installation Guide](/en/email/getting-started/installation) for build dependencies.
:::

### Step 1: Add Email to Your Project

Create a new Rust project or add to an existing one:

```bash
cargo new my-email-app
cd my-email-app
```

Add the dependency to `Cargo.toml`:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

### Step 2: Initialize the Database

Email uses SQLite for all persistence. Open a store and run migrations:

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

The database is created with WAL mode, foreign keys enabled, and a 5-second busy timeout by default.

### Step 3: Create an Email Account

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

### Step 4: Configure Transport and Create the Plugin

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

### Step 5: Sync Your Inbox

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

### Step 6: List Messages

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

### Step 7: Send an Email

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

### Step 8: Check Metrics

```rust
let metrics = plugin.metrics_snapshot();
println!("Sync attempts: {}", metrics.sync_attempts);
println!("Sync success:  {}", metrics.sync_success);
println!("Sync failures: {}", metrics.sync_failures);
println!("Send failures: {}", metrics.send_failures);
println!("Retry count:   {}", metrics.retry_count);
```

### What You Have Now

After completing these steps, your application has:

| Component | Status |
|-----------|--------|
| SQLite database | Initialized with full schema |
| Email account | Created and configured |
| IMAP sync | Connected and fetching messages |
| SMTP outbox | Ready with atomic send pipeline |
| Metrics | Tracking sync and send operations |

### Common Provider Settings

| Provider | IMAP Host | IMAP Port | SMTP Host | SMTP Port | Auth |
|----------|-----------|-----------|-----------|-----------|------|
| Gmail | `imap.gmail.com` | 993 | `smtp.gmail.com` | 465 | App password or OAuth |
| Outlook | `outlook.office365.com` | 993 | `smtp.office365.com` | 587 | OAuth (recommended) |
| Yahoo | `imap.mail.yahoo.com` | 993 | `smtp.mail.yahoo.com` | 465 | App password |
| Fastmail | `imap.fastmail.com` | 993 | `smtp.fastmail.com` | 465 | App password |

::: warning Gmail
Gmail requires either an **App Password** (with 2FA enabled) or **OAuth 2.0**. Regular passwords do not work with IMAP/SMTP. See the [OAuth Guide](/en/email/accounts/#oauth) for setup instructions.
:::

### Next Steps

- [IMAP Configuration](/en/email/accounts/#imap) -- Advanced IMAP settings and multi-folder sync
- [SMTP Configuration](/en/email/accounts/#smtp) -- Outbox pipeline, retry logic, and attachment handling
- [OAuth Authentication](/en/email/accounts/#oauth) -- Set up OAuth for Gmail and Outlook
- [SQLite Storage](/en/email/storage/) -- Database tuning and capacity planning
