---
title: Account Management
description: Create, configure, and manage email accounts in Email. Supports multi-account setups with independent IMAP/SMTP configurations.
---
# Account Management

Email supports multiple email accounts, each with its own IMAP and SMTP configuration, authentication credentials, and feature flags. Accounts are stored in the SQLite database and identified by a unique `account_id`.

## Creating an Account

Use the `EmailRepository` to create a new account:

```rust
use prx_email::db::{EmailRepository, NewAccount};

let account_id = repo.create_account(&NewAccount {
    email: "alice@example.com".to_string(),
    display_name: Some("Alice".to_string()),
    now_ts: current_timestamp(),
})?;
```

### Account Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | `i64` | Auto-generated primary key |
| `email` | `String` | Email address (used as IMAP/SMTP user) |
| `display_name` | `Option<String>` | Human-readable name for the account |
| `created_at` | `i64` | Unix timestamp of creation |
| `updated_at` | `i64` | Unix timestamp of last update |

## Retrieving an Account

```rust
let account = repo.get_account(account_id)?;
if let Some(acct) = account {
    println!("Email: {}", acct.email);
    println!("Name: {}", acct.display_name.unwrap_or_default());
}
```

## Multi-Account Setup

Each account operates independently with its own:

- **IMAP connection** -- Separate server, port, and credentials
- **SMTP connection** -- Separate server, port, and credentials
- **Folders** -- Synced folder list per account
- **Sync state** -- Cursor tracking per account/folder pair
- **Feature flags** -- Independent feature enablement
- **Outbox** -- Separate send queue with per-message tracking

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

## Feature Flags

Email uses feature flags to control which capabilities are enabled per account. This supports staged rollout of new features.

### Available Feature Flags

| Flag | Description |
|------|-------------|
| `inbox_read` | Allow listing and reading messages |
| `inbox_search` | Allow searching messages |
| `email_send` | Allow sending new emails |
| `email_reply` | Allow replying to emails |
| `outbox_retry` | Allow retrying failed outbox messages |

### Managing Feature Flags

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

### Percentage-Based Rollout

Roll out features to a percentage of accounts:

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

The rollout uses `account_id % 100` to deterministically assign accounts to buckets, ensuring consistent behavior across restarts.

## Folder Management

Folders are created automatically during IMAP sync, or you can create them manually:

```rust
use prx_email::db::NewFolder;

let folder_id = repo.create_folder(&NewFolder {
    account_id,
    name: "INBOX".to_string(),
    path: "INBOX".to_string(),
    now_ts: now,
})?;
```

### Listing Folders

```rust
let folders = repo.list_folders(account_id)?;
for folder in &folders {
    println!("{}: {} ({})", folder.id, folder.name, folder.path);
}
```

## Next Steps

- [IMAP Configuration](#imap) -- Set up IMAP server connections
- [SMTP Configuration](#smtp) -- Configure the SMTP send pipeline
- [OAuth Authentication](#oauth) -- Set up OAuth for Gmail and Outlook

---

## IMAP Configuration {#imap}

Email connects to IMAP servers over TLS using the `rustls` library. It supports password authentication and XOAUTH2 for Gmail and Outlook. Inbox sync is UID-based and incremental, with cursor persistence in the SQLite database.

### Basic IMAP Setup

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

#### Configuration Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `host` | `String` | Yes | IMAP server hostname (must not be empty) |
| `port` | `u16` | Yes | IMAP server port (typically 993 for TLS) |
| `user` | `String` | Yes | IMAP username (usually the email address) |
| `auth.password` | `Option<String>` | One of | App password for IMAP LOGIN |
| `auth.oauth_token` | `Option<String>` | One of | OAuth access token for XOAUTH2 |

::: warning Authentication
Exactly one of `password` or `oauth_token` must be set. Setting both or neither will result in a validation error.
:::

### Common Provider Settings

| Provider | Host | Port | Auth Method |
|----------|------|------|-------------|
| Gmail | `imap.gmail.com` | 993 | App password or XOAUTH2 |
| Outlook / Office 365 | `outlook.office365.com` | 993 | XOAUTH2 (recommended) |
| Yahoo | `imap.mail.yahoo.com` | 993 | App password |
| Fastmail | `imap.fastmail.com` | 993 | App password |
| ProtonMail Bridge | `127.0.0.1` | 1143 | Bridge password |

### Syncing the Inbox

The `sync` method connects to the IMAP server, selects a folder, fetches new messages by UID, and stores them in SQLite:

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

#### Sync Flow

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

#### Incremental Sync

Email uses UID-based cursors to avoid re-fetching messages. After each sync:

1. The highest UID seen is saved as the cursor
2. The next sync starts from `cursor + 1`
3. Messages with existing `(account_id, message_id)` pairs are updated (UPSERT)

The cursor is stored in the `sync_state` table with the compound key `(account_id, folder_id)`.

### Multi-Folder Sync

Sync multiple folders for the same account:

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

### Sync Scheduler

For periodic syncing, use the built-in sync runner:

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

#### Scheduler Behavior

- **Concurrency cap**: At most `max_concurrency` jobs run per tick
- **Failure backoff**: Exponential backoff with `base * 2^failures` formula, capped at `max_backoff_seconds`
- **Due check**: Jobs are skipped if their backoff window has not elapsed
- **State tracking**: Per `account::folder` key, tracks `(next_allowed_at, failure_count)`

### Message Parsing

Incoming messages are parsed using the `mail-parser` crate with the following extraction:

| Field | Source | Notes |
|-------|--------|-------|
| `message_id` | `Message-ID` header | Falls back to SHA-256 of raw bytes |
| `subject` | `Subject` header | |
| `sender` | First address from `From` header | |
| `recipients` | All addresses from `To` header | Comma-separated |
| `body_text` | First `text/plain` part | |
| `body_html` | First `text/html` part | Fallback: raw section extraction |
| `snippet` | First 120 chars of body_text or body_html | |
| `references_header` | `References` header | For threading |
| `attachments` | MIME attachment parts | JSON-serialized metadata |

### TLS

All IMAP connections use TLS via `rustls` with the `webpki-roots` certificate bundle. There is no option to disable TLS or use STARTTLS -- connections are always encrypted from the start.

### Next Steps

- [SMTP Configuration](#smtp) -- Configure email sending
- [OAuth Authentication](#oauth) -- Set up XOAUTH2 for Gmail and Outlook
- [SQLite Storage](/en/email/storage/) -- Understand the database schema

---

## SMTP Configuration {#smtp}

Email sends email through SMTP using the `lettre` crate with `rustls` TLS. The outbox pipeline uses an atomic claim-send-finalize workflow to prevent duplicate sends, with exponential backoff retry and deterministic Message-ID idempotency keys.

### Basic SMTP Setup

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

#### Configuration Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `host` | `String` | Yes | SMTP server hostname (must not be empty) |
| `port` | `u16` | Yes | SMTP server port (465 for implicit TLS, 587 for STARTTLS) |
| `user` | `String` | Yes | SMTP username (usually the email address) |
| `auth.password` | `Option<String>` | One of | Password for SMTP AUTH PLAIN/LOGIN |
| `auth.oauth_token` | `Option<String>` | One of | OAuth access token for XOAUTH2 |

### Common Provider Settings

| Provider | Host | Port | Auth Method |
|----------|------|------|-------------|
| Gmail | `smtp.gmail.com` | 465 | App password or XOAUTH2 |
| Outlook / Office 365 | `smtp.office365.com` | 587 | XOAUTH2 |
| Yahoo | `smtp.mail.yahoo.com` | 465 | App password |
| Fastmail | `smtp.fastmail.com` | 465 | App password |

### Sending Email

#### Basic Send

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

#### Reply to a Message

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

Replies automatically:
- Set the `In-Reply-To` header
- Build the `References` chain from the parent message
- Derive the recipient from the parent message's sender
- Prefix the subject with `Re:`

### Outbox Pipeline

The outbox pipeline ensures reliable email delivery through an atomic state machine:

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

#### State Machine Rules

| Transition | Condition | Guard |
|-----------|-----------|-------|
| `pending` -> `sending` | `claim_outbox_for_send()` | `status IN ('pending','failed') AND next_attempt_at <= now` |
| `sending` -> `sent` | Provider accepted | `update_outbox_status_if_current(status='sending')` |
| `sending` -> `failed` | Provider rejected or network error | `update_outbox_status_if_current(status='sending')` |
| `failed` -> `sending` | `retry_outbox()` | `status IN ('pending','failed') AND next_attempt_at <= now` |

#### Idempotency

Each outbox message gets a deterministic Message-ID:

```
<outbox-{id}-{retries}@email.local>
```

This ensures that retries are distinguishable from the original send, and providers that de-duplicate by Message-ID will accept each retry.

#### Retry Backoff

Failed sends use exponential backoff:

```
next_attempt_at = now + base_backoff * 2^retries
```

With a base backoff of 5 seconds:

| Retry | Backoff |
|-------|---------|
| 1 | 10s |
| 2 | 20s |
| 3 | 40s |
| 4 | 80s |
| 5 | 160s |
| 6 | 320s |
| 7 | 640s |
| 10 | 5,120s (~85 min) |

#### Manual Retry

```rust
use prx_email::plugin::RetryOutboxRequest;

let response = plugin.retry_outbox(RetryOutboxRequest {
    outbox_id: 42,
    now_ts: now,
    failure_mode: None,
});
```

Retry is rejected if:
- The outbox status is `sent` or `sending` (non-retriable)
- The `next_attempt_at` has not been reached yet (`retry_not_due`)

### Attachments

#### Sending with an Attachment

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

#### Attachment Policy

The `AttachmentPolicy` enforces size and MIME type restrictions:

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

| Rule | Behavior |
|------|----------|
| Size exceeds `max_size_bytes` | Rejected with `attachment exceeds size limit` |
| MIME type not in `allowed_content_types` | Rejected with `attachment content type is not allowed` |
| Path-based attachment without `attachment_store` | Rejected with `attachment store not configured` |
| Path escapes storage root (`../` traversal) | Rejected with `attachment path escapes storage root` |

#### Path-Based Attachments

For attachments stored on disk, configure the attachment store:

```rust
use prx_email::plugin::AttachmentStoreConfig;

let store = AttachmentStoreConfig {
    enabled: true,
    dir: "/var/lib/email/attachments".to_string(),
};
```

Path resolution includes directory traversal guards -- any path that resolves outside the configured storage root is rejected, including symlink-based escapes.

### API Response Format

All send operations return an `ApiResponse<SendResult>`:

```rust
pub struct SendResult {
    pub outbox_id: i64,
    pub status: String,          // "sent" or "failed"
    pub retries: i64,
    pub provider_message_id: Option<String>,
    pub next_attempt_at: i64,
}
```

### Next Steps

- [OAuth Authentication](#oauth) -- Set up XOAUTH2 for providers that require it
- [Configuration Reference](/en/email/configuration/) -- All settings and environment variables
- [Troubleshooting](/en/email/troubleshooting/) -- Common SMTP issues and solutions

---

## OAuth Authentication {#oauth}

Email supports OAuth 2.0 authentication via the XOAUTH2 mechanism for both IMAP and SMTP. This is required for Outlook/Office 365 and recommended for Gmail. The plugin provides token expiry tracking, pluggable refresh providers, and environment-based hot-reload.

### How XOAUTH2 Works

XOAUTH2 replaces traditional password authentication with an OAuth access token. The client sends a specially formatted string during IMAP AUTHENTICATE or SMTP AUTH:

```
user=<email>\x01auth=Bearer <access_token>\x01\x01
```

Email handles this automatically when `auth.oauth_token` is set.

### Gmail OAuth Setup

#### 1. Create Google Cloud Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project or select an existing one
3. Enable the Gmail API
4. Create OAuth 2.0 credentials (Desktop application type)
5. Note the **Client ID** and **Client Secret**

#### 2. Obtain an Access Token

Use Google's OAuth playground or your own OAuth flow to obtain an access token with the following scopes:

- `https://mail.google.com/` (full IMAP/SMTP access)

#### 3. Configure Email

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

### Outlook OAuth Setup

Email includes a bootstrap script for Outlook/Office 365 OAuth that handles the entire authorization code flow.

#### 1. Register an Azure App

1. Go to [Azure Portal App Registrations](https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)
2. Register a new application
3. Set a redirect URI (e.g., `http://localhost:53682/callback`)
4. Note the **Application (client) ID** and **Directory (tenant) ID**
5. Under API Permissions, add:
   - `offline_access`
   - `https://outlook.office.com/IMAP.AccessAsUser.All`
   - `https://outlook.office.com/SMTP.Send`

#### 2. Run the Bootstrap Script

```bash
cd /path/to/prx_email
chmod +x scripts/outlook_oauth_bootstrap.sh

CLIENT_ID='your-azure-client-id' \
TENANT='your-tenant-id-or-common' \
REDIRECT_URI='http://localhost:53682/callback' \
./scripts/outlook_oauth_bootstrap.sh
```

The script will:
1. Print an authorization URL -- open it in your browser
2. Wait for you to paste the callback URL or authorization code
3. Exchange the code for access and refresh tokens
4. Save tokens to `./outlook_oauth.local.env` with `chmod 600`

#### Script Options

| Flag | Description |
|------|-------------|
| `--output <file>` | Custom output path (default: `./outlook_oauth.local.env`) |
| `--dry-run` | Print the authorization URL and exit |
| `-h`, `--help` | Show usage information |

#### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `CLIENT_ID` | Yes | Azure application client ID |
| `TENANT` | Yes | Tenant ID, or `common`/`organizations`/`consumers` |
| `REDIRECT_URI` | Yes | Redirect URI registered in Azure app |
| `SCOPE` | No | Custom scopes (default: IMAP + SMTP + offline_access) |

::: warning Security
Never commit the generated token file. Add `*.local.env` to your `.gitignore`.
:::

#### 3. Load Tokens

After the bootstrap script generates tokens, source the env file and configure Email:

```bash
source ./outlook_oauth.local.env
```

```rust
let auth = AuthConfig {
    password: None,
    oauth_token: Some(std::env::var("OUTLOOK_ACCESS_TOKEN")?),
};
```

### Token Lifecycle Management

#### Expiry Tracking

Email tracks OAuth token expiry timestamps per protocol (IMAP/SMTP):

```rust
// Set expiry via environment
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800000000");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800000000");
```

Before each operation, the plugin checks if the token expires within 60 seconds. If it does, a refresh is attempted.

#### Pluggable Refresh Provider

Implement the `OAuthRefreshProvider` trait to handle automatic token refresh:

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

Attach the provider when creating the plugin:

```rust
let plugin = EmailPlugin::new_with_config(repo, config)
    .with_refresh_provider(Box::new(MyRefreshProvider {
        client_id: "...".to_string(),
        client_secret: "...".to_string(),
        refresh_token: "...".to_string(),
    }));
```

#### Hot-Reload from Environment

Reload OAuth tokens at runtime without restarting:

```rust
// Set new tokens in environment
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_TOKEN", "new-imap-token");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_TOKEN", "new-smtp-token");
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800003600");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800003600");

// Trigger reload
plugin.reload_auth_from_env("PRX_EMAIL");
```

The `reload_auth_from_env` method reads environment variables with the given prefix and updates the IMAP/SMTP OAuth tokens and expiry timestamps. When an OAuth token is loaded, the corresponding password is cleared to maintain the one-of-two-auth invariant.

#### Full Config Reload

For a complete transport reconfiguration:

```rust
plugin.reload_config(new_transport_config)?;
```

This validates the new config and replaces the entire transport configuration atomically.

### OAuth Environment Variables

| Variable | Description |
|----------|-------------|
| `{PREFIX}_IMAP_OAUTH_TOKEN` | IMAP OAuth access token |
| `{PREFIX}_SMTP_OAUTH_TOKEN` | SMTP OAuth access token |
| `{PREFIX}_IMAP_OAUTH_EXPIRES_AT` | IMAP token expiry (Unix seconds) |
| `{PREFIX}_SMTP_OAUTH_EXPIRES_AT` | SMTP token expiry (Unix seconds) |

The prefix is passed to `reload_auth_from_env()`. For the default Email configuration, use `PRX_EMAIL` as the prefix.

### Security Best Practices

1. **Never log tokens.** Email sanitizes debug messages and redacts authorization-related content.
2. **Use refresh tokens.** Access tokens expire; always implement a refresh provider for production use.
3. **Store tokens securely.** Use file permissions (`chmod 600`) and never commit token files to version control.
4. **Rotate tokens regularly.** Even with automatic refresh, periodically verify that tokens are being rotated.

### Next Steps

- [Account Management](/en/email/accounts/) -- Manage accounts and feature flags
- [Configuration Reference](/en/email/configuration/) -- All environment variables and settings
- [Troubleshooting](/en/email/troubleshooting/) -- OAuth-related error resolution
