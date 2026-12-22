---
title: Installation
description: "Email aus dem Quellcode installieren, als Cargo-Abhängigkeit hinzufügen oder das WASM-Plugin für die PRX-Laufzeitintegration kompilieren."
---
# Installation

Email kann als Rust-Bibliotheksabhängigkeit verwendet, aus dem Quellcode für den eigenständigen Einsatz gebaut oder als WASM-Plugin für die PRX-Laufzeitumgebung kompiliert werden.

::: tip Empfohlen
Für die meisten Benutzer ist das Hinzufügen von Email als **Cargo-Abhängigkeit** der schnellste Weg, E-Mail-Funktionen in ein Rust-Projekt zu integrieren.
:::

## Voraussetzungen

| Anforderung | Minimum | Hinweise |
|-------------|---------|---------|
| Rust | 1.85.0 (2024 Edition) | Für alle Installationsmethoden erforderlich |
| Git | 2.30+ | Zum Klonen des Repositorys |
| SQLite | bundled | Enthalten über `rusqlite` bundled Feature; kein System-SQLite benötigt |
| `wasm32-wasip1`-Target | aktuell | Nur für WASM-Plugin-Kompilierung benötigt |

## Methode 1: Cargo-Abhängigkeit (Empfohlen)

Email zur `Cargo.toml` des Projekts hinzufügen:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

Damit werden die Bibliothek und alle Abhängigkeiten einschließlich `rusqlite` (gebündeltes SQLite), `imap`, `lettre` und `mail-parser` heruntergeladen.

::: warning Build-Abhängigkeiten
Das `rusqlite` bundled Feature kompiliert SQLite aus C-Quellcode. Auf Debian/Ubuntu wird möglicherweise Folgendes benötigt:
```bash
sudo apt install -y build-essential pkg-config
```
Auf macOS sind Xcode Command Line Tools erforderlich:
```bash
xcode-select --install
```
:::

## Methode 2: Aus dem Quellcode bauen

Repository klonen und im Release-Modus bauen:

```bash
git clone https://github.com/sylvode/email.git
cd email
cargo build --release
```

Test-Suite ausführen, um zu verifizieren, dass alles funktioniert:

```bash
cargo test
```

Clippy für Lint-Validierung ausführen:

```bash
cargo clippy -- -D warnings
```

## Methode 3: WASM-Plugin

Das WASM-Plugin ermöglicht es Email, innerhalb der PRX-Laufzeitumgebung als sandboxed WebAssembly-Modul zu laufen. Das Plugin verwendet WIT (WebAssembly Interface Types), um Host-Call-Schnittstellen zu definieren.

### WASM-Plugin bauen

```bash
cd prx_email

# WASM-Target hinzufügen
rustup target add wasm32-wasip1

# Plugin bauen
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

Das kompilierte Plugin befindet sich unter `wasm-plugin/target/wasm32-wasip1/release/prx_email_plugin.wasm`.

Alternativ das Build-Skript verwenden:

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### Plugin-Konfiguration

Das WASM-Plugin enthält ein `plugin.toml`-Manifest im Verzeichnis `wasm-plugin/`, das die Plugin-Metadaten und -Fähigkeiten definiert.

### Netzwerk-Sicherheitsschalter

Standardmäßig läuft das WASM-Plugin mit **deaktivierten echten Netzwerkoperationen**. Um echte IMAP/SMTP-Verbindungen aus dem WASM-Kontext zu aktivieren:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

Wenn deaktiviert, geben netzwerkabhängige Operationen (`email.sync`, `email.send`, `email.reply`) einen kontrollierten Fehler mit einem Guard-Hinweis zurück. Dies ist eine Sicherheitsmaßnahme, um unbeabsichtigten Netzwerkzugriff aus sandboxed Plugins zu verhindern.

## Abhängigkeiten

Email verwendet folgende wichtige Abhängigkeiten:

| Crate | Version | Zweck |
|-------|---------|-------|
| `rusqlite` | 0.31 | SQLite-Datenbank mit gebündelter C-Kompilierung |
| `imap` | 2.4 | IMAP-Client für Posteingangs-Synchronisation |
| `lettre` | 0.11 | SMTP-Client für E-Mail-Versand |
| `mail-parser` | 0.10 | MIME-Nachrichtenanalyse |
| `rustls` | 0.23 | TLS für IMAP-Verbindungen |
| `rustls-connector` | 0.20 | TLS-Stream-Wrapper |
| `serde` / `serde_json` | 1.0 | Serialisierung für Modelle und API-Antworten |
| `sha2` | 0.10 | SHA-256 für Fallback-Message-IDs |
| `base64` | 0.22 | Base64-Kodierung für Anhänge |
| `thiserror` | 1.0 | Fehlertyp-Ableitung |

Alle TLS-Verbindungen verwenden `rustls` (reines Rust) -- keine OpenSSL-Abhängigkeit.

## Installation verifizieren

Nach dem Build verifizieren, dass die Bibliothek kompiliert und Tests bestehen:

```bash
cargo check
cargo test
```

Erwartete Ausgabe:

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

## Nächste Schritte

- [Schnellstart](#quickstart) -- Erstes E-Mail-Konto einrichten und eine Nachricht senden
- [Kontoverwaltung](/de/email/accounts/) -- IMAP, SMTP und OAuth konfigurieren
- [WASM-Plugins](/de/email/storage/#plugins) -- Mehr über die WASM-Plugin-Schnittstelle erfahren

---

## Schnellstart {#quickstart}

Diese Anleitung führt in weniger als 5 Minuten von null zu einem funktionierenden E-Mail-Setup. Am Ende ist Email mit einem Konto konfiguriert, der Posteingang synchronisiert und eine Test-E-Mail gesendet.

::: tip Voraussetzungen
Rust 1.85+ muss installiert sein. Build-Abhängigkeiten finden sich im [Installationshandbuch](/de/email/getting-started/installation).
:::

### Schritt 1: Email zum Projekt hinzufügen

Ein neues Rust-Projekt erstellen oder zu einem bestehenden hinzufügen:

```bash
cargo new my-email-app
cd my-email-app
```

Die Abhängigkeit zur `Cargo.toml` hinzufügen:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

### Schritt 2: Datenbank initialisieren

Email verwendet SQLite für alle Persistenz. Einen Store öffnen und Migrationen ausführen:

```rust
use prx_email::db::{EmailStore, EmailRepository, NewAccount};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // SQLite-Datenbankdatei öffnen (oder erstellen)
    let store = EmailStore::open("./email.db")?;

    // Migrationen ausführen, um alle Tabellen zu erstellen
    store.migrate()?;

    // Repository für Datenbankoperationen erstellen
    let repo = EmailRepository::new(&store);

    println!("Database initialized successfully.");
    Ok(())
}
```

Die Datenbank wird standardmäßig mit WAL-Modus, aktivierten Fremdschlüsseln und einem 5-Sekunden-Busy-Timeout erstellt.

### Schritt 3: E-Mail-Konto erstellen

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

### Schritt 4: Transport konfigurieren und Plugin erstellen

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

### Schritt 5: Posteingang synchronisieren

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

### Schritt 6: Nachrichten auflisten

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

### Schritt 7: E-Mail senden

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

### Schritt 8: Metriken prüfen

```rust
let metrics = plugin.metrics_snapshot();
println!("Sync attempts: {}", metrics.sync_attempts);
println!("Sync success:  {}", metrics.sync_success);
println!("Sync failures: {}", metrics.sync_failures);
println!("Send failures: {}", metrics.send_failures);
println!("Retry count:   {}", metrics.retry_count);
```

### Was jetzt vorhanden ist

Nach Abschluss dieser Schritte verfügt die Anwendung über:

| Komponente | Status |
|-----------|--------|
| SQLite-Datenbank | Initialisiert mit vollständigem Schema |
| E-Mail-Konto | Erstellt und konfiguriert |
| IMAP-Synchronisation | Verbunden und Nachrichten abrufend |
| SMTP-Postausgang | Bereit mit atomarer Sende-Pipeline |
| Metriken | Verfolgt Sync- und Sendeoperationen |

### Häufige Provider-Einstellungen

| Provider | IMAP-Host | IMAP-Port | SMTP-Host | SMTP-Port | Auth |
|----------|-----------|-----------|-----------|-----------|------|
| Gmail | `imap.gmail.com` | 993 | `smtp.gmail.com` | 465 | App-Passwort oder OAuth |
| Outlook | `outlook.office365.com` | 993 | `smtp.office365.com` | 587 | OAuth (empfohlen) |
| Yahoo | `imap.mail.yahoo.com` | 993 | `smtp.mail.yahoo.com` | 465 | App-Passwort |
| Fastmail | `imap.fastmail.com` | 993 | `smtp.fastmail.com` | 465 | App-Passwort |

::: warning Gmail
Gmail erfordert entweder ein **App-Passwort** (mit aktivierter 2FA) oder **OAuth 2.0**. Normale Passwörter funktionieren nicht mit IMAP/SMTP. Setup-Anweisungen finden sich im [OAuth-Handbuch](/de/email/accounts/#oauth).
:::

### Nächste Schritte

- [IMAP-Konfiguration](/de/email/accounts/#imap) -- Erweiterte IMAP-Einstellungen und Multi-Ordner-Synchronisation
- [SMTP-Konfiguration](/de/email/accounts/#smtp) -- Postausgangs-Pipeline, Wiederholungslogik und Anhangverarbeitung
- [OAuth-Authentifizierung](/de/email/accounts/#oauth) -- OAuth für Gmail und Outlook einrichten
- [SQLite-Speicher](/de/email/storage/) -- Datenbankoptimierung und Kapazitätsplanung
