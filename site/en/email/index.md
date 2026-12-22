---
title: Email Overview
description: Email is a self-hosted email client plugin written in Rust. Supports IMAP/SMTP, OAuth authentication (Gmail/Outlook), SQLite storage, WASM plugin integration, and production-hardened outbox with retry logic.
---
# Email

**Email** is a self-hosted email client plugin written in Rust with SQLite persistence and production-hardened primitives. It provides IMAP inbox sync, SMTP sending with an atomic outbox pipeline, OAuth 2.0 authentication for Gmail and Outlook, attachment governance, and a WASM plugin interface for integration into the PRX ecosystem.

Email is designed for developers and teams who need a reliable, embeddable email backend -- one that handles multi-account sync scheduling, safe outbox delivery with retry and backoff, OAuth token lifecycle management, and feature flag rollout -- all without depending on third-party SaaS email APIs.

## Why Email?

Most email integrations rely on vendor-specific APIs or fragile IMAP/SMTP wrappers that ignore production concerns like duplicate sends, token expiry, and attachment safety. Email takes a different approach:

- **Production-hardened outbox.** Atomic claim-and-finalize state machine prevents duplicate sends. Exponential backoff and deterministic Message-ID idempotency keys ensure safe retries.
- **OAuth-first authentication.** Native XOAUTH2 support for both IMAP and SMTP with token expiry tracking, pluggable refresh providers, and hot-reload from environment variables.
- **SQLite-native storage.** WAL mode, bounded checkpointing, and parameterized queries provide fast, reliable local persistence with zero external database dependencies.
- **Extensible via WASM.** The plugin compiles to WebAssembly and exposes email operations through WIT host-calls, with a network safety switch that disables real IMAP/SMTP by default.

## Key Features

<div class="vp-features">

- **IMAP Inbox Sync** -- Connect to any IMAP server with TLS. Sync multiple accounts and folders with UID-based incremental fetching and cursor persistence.

- **SMTP Outbox Pipeline** -- Atomic claim-send-finalize workflow prevents duplicate sends. Failed messages retry with exponential backoff and configurable limits.

- **OAuth 2.0 Authentication** -- XOAUTH2 for Gmail and Outlook. Token expiry tracking, pluggable refresh providers, and environment-based hot-reload without restarts.

- **Multi-Account Sync Scheduler** -- Periodic polling by account and folder with configurable concurrency, failure backoff, and per-run hard caps.

- **SQLite Persistence** -- WAL mode, NORMAL synchronous, 5s busy timeout. Full schema with accounts, folders, messages, outbox, sync state, and feature flags.

- **Attachment Governance** -- Max size limits, MIME whitelist enforcement, and directory traversal guards protect against oversized or malicious attachments.

- **Feature Flag Rollout** -- Per-account feature flags with percentage-based rollout. Control inbox read, search, send, reply, and retry capabilities independently.

- **WASM Plugin Interface** -- Compile to WebAssembly for sandboxed execution in the PRX runtime. Host-calls provide email.sync, list, get, search, send, and reply operations.

- **Observability** -- In-memory runtime metrics (sync attempts/success/failures, send failures, retry count) and structured log payloads with account, folder, message_id, run_id, and error_code.

</div>

## Architecture

```mermaid
graph TB
    subgraph Clients["Client Layer"]
        WASM["WASM Plugin<br/>WIT Host-Calls"]
        API["Rust API<br/>EmailPlugin"]
    end

    subgraph Core["Core Engine"]
        SYNC["Sync Runner<br/>Multi-Account Scheduler"]
        OUTBOX["Outbox Pipeline<br/>Claim → Send → Finalize"]
        AUTH["Auth Manager<br/>OAuth Refresh + Hot-Reload"]
        FLAGS["Feature Flags<br/>Per-Account Rollout"]
    end

    subgraph Transport["Transport Layer"]
        IMAP["IMAP Client<br/>TLS + XOAUTH2"]
        SMTP["SMTP Client<br/>TLS + XOAUTH2"]
    end

    subgraph Storage["Storage Layer"]
        SQLITE["SQLite<br/>WAL Mode"]
        ATTACH["Attachment Store<br/>Safe Path Resolution"]
    end

    WASM --> API
    API --> SYNC
    API --> OUTBOX
    API --> AUTH
    API --> FLAGS
    SYNC --> IMAP
    OUTBOX --> SMTP
    IMAP --> SQLITE
    SMTP --> SQLITE
    OUTBOX --> ATTACH
    SYNC --> ATTACH
```

## Quick Install

Clone the repository and build:

```bash
git clone https://github.com/sylvode/email.git
cd email
cargo build --release
```

Or add as a dependency in your `Cargo.toml`:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

See the [Installation Guide](/en/email/getting-started/installation) for full setup instructions including WASM plugin compilation.

## Documentation Sections

| Section | Description |
|---------|-------------|
| [Installation](/en/email/getting-started/installation) | Install Email, configure dependencies, and build the WASM plugin |
| [Quick Start](/en/email/getting-started/installation#quickstart) | Set up your first account and send an email in 5 minutes |
| [Account Management](/en/email/accounts/) | Add, configure, and manage email accounts |
| [IMAP Configuration](/en/email/accounts/#imap) | IMAP server settings, TLS, and folder sync |
| [SMTP Configuration](/en/email/accounts/#smtp) | SMTP server settings, TLS, and send pipeline |
| [OAuth Authentication](/en/email/accounts/#oauth) | OAuth 2.0 setup for Gmail and Outlook |
| [SQLite Storage](/en/email/storage/) | Database schema, WAL mode, performance tuning, and maintenance |
| [WASM Plugins](/en/email/storage/#plugins) | Build and deploy the WASM plugin with WIT host-calls |
| [Configuration Reference](/en/email/configuration/) | All environment variables, runtime settings, and policy options |
| [Troubleshooting](/en/email/troubleshooting/) | Common issues and solutions |

## Project Info

- **License:** MIT OR Apache-2.0
- **Language:** Rust (2024 edition)
- **Repository:** [github.com/sylvode/email](https://github.com/sylvode/email)
- **Storage:** SQLite (rusqlite with bundled feature)
- **IMAP:** `imap` crate with rustls TLS
- **SMTP:** `lettre` crate with rustls TLS
