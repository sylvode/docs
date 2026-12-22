---
title: SQLite Storage
description: Email SQLite database schema, WAL mode configuration, performance tuning, capacity planning, and maintenance operations.
---
# SQLite Storage

Email uses SQLite as its sole storage backend, accessed through the `rusqlite` crate with the bundled SQLite compilation. The database runs in WAL mode with foreign keys enabled, providing fast concurrent reads and reliable write isolation.

## Database Configuration

### Default Settings

| Setting | Value | Description |
|---------|-------|-------------|
| `journal_mode` | WAL | Write-Ahead Logging for concurrent reads |
| `synchronous` | NORMAL | Balanced durability/performance |
| `foreign_keys` | ON | Enforce referential integrity |
| `busy_timeout` | 5000ms | Wait time for locked database |
| `wal_autocheckpoint` | 1000 pages | Automatic WAL checkpoint threshold |

### Custom Configuration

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

### Synchronous Modes

| Mode | Durability | Performance | Use Case |
|------|-----------|-------------|----------|
| `Full` | Maximum | Slowest writes | Financial or compliance workloads |
| `Normal` | Good (default) | Balanced | General production use |
| `Off` | Minimal | Fastest writes | Development and testing only |

### In-Memory Database

For testing, use an in-memory database:

```rust
let store = EmailStore::open_in_memory()?;
store.migrate()?;
```

## Schema

The database schema is applied through incremental migrations. Running `store.migrate()` applies all pending migrations.

### Tables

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

### Indexes

| Table | Index | Purpose |
|-------|-------|---------|
| `messages` | `(account_id)` | Filter messages by account |
| `messages` | `(folder_id)` | Filter messages by folder |
| `messages` | `(subject)` | LIKE search on subjects |
| `messages` | `(account_id, message_id)` | Unique constraint for UPSERT |
| `outbox` | `(account_id)` | Filter outbox by account |
| `outbox` | `(status, next_attempt_at)` | Claim eligible outbox records |
| `sync_state` | `(account_id, folder_id)` | Unique constraint for UPSERT |
| `account_feature_flags` | `(account_id)` | Feature flag lookups |

## Migrations

Migrations are embedded in the binary and applied in order:

| Migration | Description |
|-----------|-------------|
| `0001_init.sql` | Accounts, folders, messages, sync_state tables |
| `0002_outbox.sql` | Outbox table for send pipeline |
| `0003_rollout.sql` | Feature flags and account feature flags |
| `0005_m41.sql` | M4.1 schema refinements |
| `0006_m42_perf.sql` | M4.2 performance indexes |

Additional columns (`body_html`, `attachments_json`, `references_header`) are added via `ALTER TABLE` if not present.

## Performance Tuning

### Read-Heavy Workloads

For applications that read much more than they write (typical email clients):

```rust
let config = StoreConfig {
    enable_wal: true,              // Concurrent reads
    busy_timeout_ms: 10_000,       // Higher timeout for contention
    wal_autocheckpoint_pages: 2_000, // Less frequent checkpoints
    synchronous: SynchronousMode::Normal,
};
```

### Write-Heavy Workloads

For high-volume sync operations:

```rust
let config = StoreConfig {
    enable_wal: true,
    busy_timeout_ms: 5_000,
    wal_autocheckpoint_pages: 500, // More frequent checkpoints
    synchronous: SynchronousMode::Normal,
};
```

### Query Plan Analysis

Check slow queries with `EXPLAIN QUERY PLAN`:

```sql
EXPLAIN QUERY PLAN
SELECT * FROM messages
WHERE account_id = 1 AND subject LIKE '%invoice%'
ORDER BY received_at DESC LIMIT 50;
```

## Capacity Planning

### Growth Drivers

| Table | Growth Pattern | Retention Strategy |
|-------|---------------|-------------------|
| `messages` | Dominant table; grows with each sync | Purge old messages periodically |
| `outbox` | Accumulates sent + failed history | Delete old sent records |
| WAL file | Spikes during write bursts | Automatic checkpoint |

### Monitoring Thresholds

- Track DB file size and WAL size independently
- Alert when WAL remains large over multiple checkpoints
- Alert when outbox failed backlog exceeds operational SLO

## Data Maintenance

### Cleanup Helpers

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

### Maintenance SQL

Check outbox status distribution:

```sql
SELECT status, COUNT(*) FROM outbox GROUP BY status;
```

Message age distribution:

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

WAL checkpoint and compaction:

```sql
PRAGMA wal_checkpoint(TRUNCATE);
VACUUM;
```

::: warning VACUUM
`VACUUM` rebuilds the entire database file and requires free disk space equal to the database size. Run it in a maintenance window after large deletes.
:::

## SQL Safety

All database queries use parameterized statements to prevent SQL injection:

```rust
// Safe: parameterized query
conn.execute(
    "SELECT * FROM messages WHERE account_id = ?1 AND message_id = ?2",
    params![account_id, message_id],
)?;
```

Dynamic identifiers (table names, column names) are validated against `^[a-zA-Z_][a-zA-Z0-9_]{0,62}$` before use in SQL strings.

## Next Steps

- [Configuration Reference](/en/email/configuration/) -- All runtime settings
- [Troubleshooting](/en/email/troubleshooting/) -- Database-related issues
- [IMAP Configuration](/en/email/accounts/#imap) -- Understand sync data flow

---

## WASM Plugins {#plugins}

Email includes a WASM plugin that compiles the email client to WebAssembly for sandboxed execution inside the PRX runtime. The plugin uses WIT (WebAssembly Interface Types) to define host-call interfaces, allowing WASM-hosted code to invoke email operations like sync, list, get, search, send, and reply.

### Architecture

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

#### Execution Model

When a WASM plugin calls `email.execute`, the plugin dispatches the call to the appropriate host-call function. The host runtime handles the actual IMAP/SMTP operations, and results are returned back through the WIT interface.

### Network Safety Switch

Real IMAP/SMTP execution from the WASM context is **disabled by default**. This prevents sandboxed plugins from making unintended network connections.

#### Enabling Network Operations

Set the environment variable before starting the PRX runtime:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

#### Behavior When Disabled

| Operation | Behavior |
|-----------|----------|
| `email.sync` | Returns `EMAIL_NETWORK_GUARD` error |
| `email.send` | Returns `EMAIL_NETWORK_GUARD` error |
| `email.reply` | Returns `EMAIL_NETWORK_GUARD` error |
| `email.list` | Works (reads from local SQLite) |
| `email.get` | Works (reads from local SQLite) |
| `email.search` | Works (reads from local SQLite) |

::: tip
Read-only operations (list, get, search) always work because they query the local SQLite database without network access. Only operations that require IMAP/SMTP connections are gated.
:::

#### Host Capability Unavailable

When the host runtime does not provide the email capability at all (non-WASM execution path), operations return `EMAIL_HOST_CAPABILITY_UNAVAILABLE`.

### Plugin Structure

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

#### Cargo Configuration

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

### Building the Plugin

#### Prerequisites

- Rust toolchain
- `wasm32-wasip1` target

#### Build Steps

```bash
# Add WASM target
rustup target add wasm32-wasip1

# Build the plugin
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### Using the Build Script

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### WIT Interface

The plugin communicates with the host through WIT-defined interfaces. The `prx:host` package provides the following host-call functions:

#### Available Host-Calls

| Function | Description | Network Required |
|----------|-------------|:----------------:|
| `email.sync` | Sync IMAP inbox for an account/folder | Yes |
| `email.list` | List messages from local database | No |
| `email.get` | Get a specific message by ID | No |
| `email.search` | Search messages by query | No |
| `email.send` | Send a new email via SMTP | Yes |
| `email.reply` | Reply to an existing email | Yes |

#### Request/Response Format

Host-calls use JSON serialization for request and response payloads:

```rust
// Example: list messages
let request = serde_json::json!({
    "account_id": 1,
    "limit": 10
});

let response = host_call("email.list", &request)?;
```

### Development Workflow

#### 1. Modify Plugin Code

Edit `wasm-plugin/src/lib.rs` to add custom logic:

```rust
// Add pre-processing before email operations
fn before_send(request: &SendRequest) -> Result<(), PluginError> {
    // Custom validation, logging, or transformation
    Ok(())
}
```

#### 2. Rebuild

```bash
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### 3. Test Locally

Test with the network safety switch disabled:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
# Run your PRX runtime with the updated plugin
```

#### 4. Deploy

Copy the compiled `.wasm` file to your PRX runtime's plugin directory.

### Security Model

| Constraint | Enforcement |
|-----------|-------------|
| Network access | Disabled by default; requires `PRX_EMAIL_ENABLE_REAL_NETWORK=1` |
| Filesystem access | No direct filesystem access from WASM |
| Memory | Bounded by WASM linear memory limits |
| Execution time | Bounded by fuel metering |
| Token safety | OAuth tokens are managed by the host, not exposed to WASM |

::: warning
The WASM plugin has no direct access to OAuth tokens or credentials. All authentication is handled by the host runtime. The plugin only receives operation results, never raw credentials.
:::

### Next Steps

- [Installation](/en/email/getting-started/installation) -- Build instructions for the WASM plugin
- [Configuration Reference](/en/email/configuration/) -- Network safety switch and runtime settings
- [Troubleshooting](/en/email/troubleshooting/) -- Plugin-related issues
