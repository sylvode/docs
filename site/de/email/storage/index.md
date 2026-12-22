---
title: SQLite-Speicher
description: "Email SQLite-Datenbankschema, WAL-Modus-Konfiguration, Leistungsoptimierung, Kapazitätsplanung und Wartungsoperationen."
---
# SQLite-Speicher

Email verwendet SQLite als einziges Speicher-Backend, zugänglich über das `rusqlite`-Crate mit gebündelter SQLite-Kompilierung. Die Datenbank läuft im WAL-Modus mit aktivierten Fremdschlüsseln und bietet schnelle gleichzeitige Lesevorgänge und zuverlässige Schreib-Isolation.

## Datenbankkonfiguration

### Standardeinstellungen

| Einstellung | Wert | Beschreibung |
|------------|------|-------------|
| `journal_mode` | WAL | Write-Ahead Logging für gleichzeitige Lesevorgänge |
| `synchronous` | NORMAL | Ausgewogene Haltbarkeit/Leistung |
| `foreign_keys` | ON | Referenzielle Integrität erzwingen |
| `busy_timeout` | 5000ms | Wartezeit bei gesperrter Datenbank |
| `wal_autocheckpoint` | 1000 Seiten | Automatischer WAL-Prüfpunkt-Schwellenwert |

### Benutzerdefinierte Konfiguration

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

### Synchronisationsmodi

| Modus | Haltbarkeit | Leistung | Anwendungsfall |
|-------|------------|---------|--------------|
| `Full` | Maximum | Langsamste Schreibvorgänge | Finanz- oder Compliance-Workloads |
| `Normal` | Gut (Standard) | Ausgewogen | Allgemeiner Produktionseinsatz |
| `Off` | Minimal | Schnellste Schreibvorgänge | Nur Entwicklung und Tests |

### In-Memory-Datenbank

Für Tests eine In-Memory-Datenbank verwenden:

```rust
let store = EmailStore::open_in_memory()?;
store.migrate()?;
```

## Schema

Das Datenbankschema wird durch inkrementelle Migrationen angewendet. `store.migrate()` ausführen, um alle ausstehenden Migrationen anzuwenden.

### Tabellen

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

    accounts ||--o{ folders : hat
    accounts ||--o{ messages : hat
    accounts ||--o{ outbox : hat
    accounts ||--o{ sync_state : hat
    accounts ||--o{ account_feature_flags : hat
    folders ||--o{ messages : enthält
    feature_flags ||--o{ account_feature_flags : überschreibt
```

### Indizes

| Tabelle | Index | Zweck |
|---------|-------|-------|
| `messages` | `(account_id)` | Nachrichten nach Konto filtern |
| `messages` | `(folder_id)` | Nachrichten nach Ordner filtern |
| `messages` | `(subject)` | LIKE-Suche auf Betreffs |
| `messages` | `(account_id, message_id)` | Eindeutigkeitsbeschränkung für UPSERT |
| `outbox` | `(account_id)` | Postausgang nach Konto filtern |
| `outbox` | `(status, next_attempt_at)` | Berechtigte Postausgangs-Datensätze claimen |
| `sync_state` | `(account_id, folder_id)` | Eindeutigkeitsbeschränkung für UPSERT |
| `account_feature_flags` | `(account_id)` | Feature-Flag-Suchen |

## Migrationen

Migrationen sind in das Binary eingebettet und werden der Reihe nach angewendet:

| Migration | Beschreibung |
|-----------|-------------|
| `0001_init.sql` | Accounts-, Folders-, Messages-, Sync_state-Tabellen |
| `0002_outbox.sql` | Outbox-Tabelle für Sende-Pipeline |
| `0003_rollout.sql` | Feature-Flags und Account-Feature-Flags |
| `0005_m41.sql` | M4.1-Schema-Verfeinerungen |
| `0006_m42_perf.sql` | M4.2-Leistungsindizes |

Zusätzliche Spalten (`body_html`, `attachments_json`, `references_header`) werden über `ALTER TABLE` hinzugefügt, falls nicht vorhanden.

## Leistungsoptimierung

### Leselastige Workloads

Für Anwendungen, die viel mehr lesen als schreiben (typische E-Mail-Clients):

```rust
let config = StoreConfig {
    enable_wal: true,              // Gleichzeitige Lesevorgänge
    busy_timeout_ms: 10_000,       // Höheres Timeout für Contention
    wal_autocheckpoint_pages: 2_000, // Weniger häufige Prüfpunkte
    synchronous: SynchronousMode::Normal,
};
```

### Schreiblastige Workloads

Für hochvolumige Synchronisationsoperationen:

```rust
let config = StoreConfig {
    enable_wal: true,
    busy_timeout_ms: 5_000,
    wal_autocheckpoint_pages: 500, // Häufigere Prüfpunkte
    synchronous: SynchronousMode::Normal,
};
```

### Abfrageplan-Analyse

Langsame Abfragen mit `EXPLAIN QUERY PLAN` prüfen:

```sql
EXPLAIN QUERY PLAN
SELECT * FROM messages
WHERE account_id = 1 AND subject LIKE '%invoice%'
ORDER BY received_at DESC LIMIT 50;
```

## Kapazitätsplanung

### Wachstumstreiber

| Tabelle | Wachstumsmuster | Aufbewahrungsstrategie |
|---------|----------------|----------------------|
| `messages` | Dominante Tabelle; wächst mit jeder Synchronisation | Alte Nachrichten regelmäßig bereinigen |
| `outbox` | Akkumuliert gesendete + fehlgeschlagene Historie | Alte gesendete Datensätze löschen |
| WAL-Datei | Spitzen bei Schreib-Bursts | Automatischer Prüfpunkt |

### Überwachungsschwellenwerte

- DB-Dateigröße und WAL-Größe unabhängig verfolgen
- Alarm, wenn WAL über mehrere Prüfpunkte hinweg groß bleibt
- Alarm, wenn fehlgeschlagener Postausgangs-Rückstand operatives SLO überschreitet

## Datenwartung

### Bereinigungshilfen

```rust
// Gesendete Postausgangs-Datensätze älter als 30 Tage löschen
let cutoff = now - 30 * 86400;
let deleted = repo.delete_sent_outbox_before(cutoff)?;
println!("Deleted {} old sent records", deleted);

// Nachrichten älter als 90 Tage löschen
let cutoff = now - 90 * 86400;
let deleted = repo.delete_old_messages_before(cutoff)?;
println!("Deleted {} old messages", deleted);
```

### Wartungs-SQL

Postausgangs-Status-Verteilung prüfen:

```sql
SELECT status, COUNT(*) FROM outbox GROUP BY status;
```

Nachrichten-Altersverteilung:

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

WAL-Prüfpunkt und Komprimierung:

```sql
PRAGMA wal_checkpoint(TRUNCATE);
VACUUM;
```

::: warning VACUUM
`VACUUM` baut die gesamte Datenbankdatei neu auf und benötigt freien Speicherplatz in Höhe der Datenbankgröße. In einem Wartungsfenster nach großen Löschvorgängen ausführen.
:::

## SQL-Sicherheit

Alle Datenbankabfragen verwenden parametrisierte Anweisungen, um SQL-Injection zu verhindern:

```rust
// Sicher: parametrisierte Abfrage
conn.execute(
    "SELECT * FROM messages WHERE account_id = ?1 AND message_id = ?2",
    params![account_id, message_id],
)?;
```

Dynamische Bezeichner (Tabellennamen, Spaltennamen) werden gegen `^[a-zA-Z_][a-zA-Z0-9_]{0,62}$` validiert, bevor sie in SQL-Strings verwendet werden.

## Nächste Schritte

- [Konfigurationsreferenz](/de/email/configuration/) -- Alle Laufzeiteinstellungen
- [Fehlerbehebung](/de/email/troubleshooting/) -- Datenbankbezogene Probleme
- [IMAP-Konfiguration](/de/email/accounts/#imap) -- Synchronisations-Datenfluss verstehen

---

## WASM-Plugins {#plugins}

Email enthält ein WASM-Plugin, das den E-Mail-Client zu WebAssembly für sandboxed Ausführung innerhalb der PRX-Laufzeitumgebung kompiliert. Das Plugin verwendet WIT (WebAssembly Interface Types), um Host-Call-Schnittstellen zu definieren, sodass WASM-gehosteter Code E-Mail-Operationen wie sync, list, get, search, send und reply aufrufen kann.

### Architektur

```
PRX-Laufzeitumgebung (Host)
  |
  +-- WASM-Plugin (email-plugin)
        |
        +-- WIT-Host-Calls
        |     email.sync    --> Host-IMAP-Synchronisation
        |     email.list    --> Host-Posteingang-Liste
        |     email.get     --> Host-Nachrichten-Abruf
        |     email.search  --> Host-Posteingang-Suche
        |     email.send    --> Host-SMTP-Senden
        |     email.reply   --> Host-SMTP-Antworten
        |
        +-- email.execute   --> Dispatcher
              (leitet an Host-Calls oben weiter)
```

#### Ausführungsmodell

Wenn ein WASM-Plugin `email.execute` aufruft, leitet das Plugin den Aufruf an die entsprechende Host-Call-Funktion weiter. Die Host-Laufzeit verarbeitet die eigentlichen IMAP/SMTP-Operationen, und Ergebnisse werden durch die WIT-Schnittstelle zurückgegeben.

### Netzwerk-Sicherheitsschalter

Echte IMAP/SMTP-Ausführung aus dem WASM-Kontext ist **standardmäßig deaktiviert**. Dies verhindert, dass sandboxed Plugins unbeabsichtigte Netzwerkverbindungen herstellen.

#### Netzwerkoperationen aktivieren

Die Umgebungsvariable vor dem Start der PRX-Laufzeit setzen:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

#### Verhalten bei Deaktivierung

| Operation | Verhalten |
|-----------|----------|
| `email.sync` | Gibt `EMAIL_NETWORK_GUARD`-Fehler zurück |
| `email.send` | Gibt `EMAIL_NETWORK_GUARD`-Fehler zurück |
| `email.reply` | Gibt `EMAIL_NETWORK_GUARD`-Fehler zurück |
| `email.list` | Funktioniert (liest aus lokalem SQLite) |
| `email.get` | Funktioniert (liest aus lokalem SQLite) |
| `email.search` | Funktioniert (liest aus lokalem SQLite) |

::: tip
Nur-Lese-Operationen (list, get, search) funktionieren immer, da sie die lokale SQLite-Datenbank ohne Netzwerkzugriff abfragen. Nur Operationen, die IMAP/SMTP-Verbindungen erfordern, werden gesperrt.
:::

#### Host-Fähigkeit nicht verfügbar

Wenn die Host-Laufzeit die E-Mail-Fähigkeit überhaupt nicht bereitstellt (Nicht-WASM-Ausführungspfad), geben Operationen `EMAIL_HOST_CAPABILITY_UNAVAILABLE` zurück.

### Plugin-Struktur

```
wasm-plugin/
  Cargo.toml          # Plugin-Crate-Konfiguration
  plugin.toml         # Plugin-Manifest
  plugin.wasm         # Vorkompiliertes WASM-Binary
  src/
    lib.rs            # Plugin-Einstiegspunkt und Dispatcher
    bindings.rs       # WIT-generierte Bindungen
  wit/                # WIT-Schnittstellendefinitionen
    deps/
      prx-host/       # Host-bereitgestellte Schnittstellen
```

#### Cargo-Konfiguration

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

### Plugin bauen

#### Voraussetzungen

- Rust-Toolchain
- `wasm32-wasip1`-Target

#### Build-Schritte

```bash
# WASM-Target hinzufügen
rustup target add wasm32-wasip1

# Plugin bauen
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### Build-Skript verwenden

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### WIT-Schnittstelle

Das Plugin kommuniziert mit dem Host über WIT-definierte Schnittstellen. Das `prx:host`-Paket stellt folgende Host-Call-Funktionen bereit:

#### Verfügbare Host-Calls

| Funktion | Beschreibung | Netzwerk erforderlich |
|----------|-------------|:--------------------:|
| `email.sync` | IMAP-Posteingang für ein Konto/Ordner synchronisieren | Ja |
| `email.list` | Nachrichten aus lokaler Datenbank auflisten | Nein |
| `email.get` | Eine bestimmte Nachricht nach ID abrufen | Nein |
| `email.search` | Nachrichten nach Abfrage durchsuchen | Nein |
| `email.send` | Neue E-Mail über SMTP senden | Ja |
| `email.reply` | Auf eine vorhandene E-Mail antworten | Ja |

#### Anfrage/Antwort-Format

Host-Calls verwenden JSON-Serialisierung für Anfrage- und Antwort-Nutzdaten:

```rust
// Beispiel: Nachrichten auflisten
let request = serde_json::json!({
    "account_id": 1,
    "limit": 10
});

let response = host_call("email.list", &request)?;
```

### Entwicklungs-Workflow

#### 1. Plugin-Code anpassen

`wasm-plugin/src/lib.rs` bearbeiten, um benutzerdefinierte Logik hinzuzufügen:

```rust
// Vorverarbeitung vor E-Mail-Operationen hinzufügen
fn before_send(request: &SendRequest) -> Result<(), PluginError> {
    // Benutzerdefinierte Validierung, Protokollierung oder Transformation
    Ok(())
}
```

#### 2. Neu bauen

```bash
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### 3. Lokal testen

Mit deaktiviertem Netzwerk-Sicherheitsschalter testen:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
# PRX-Laufzeit mit dem aktualisierten Plugin ausführen
```

#### 4. Bereitstellen

Die kompilierte `.wasm`-Datei in das Plugin-Verzeichnis der PRX-Laufzeit kopieren.

### Sicherheitsmodell

| Einschränkung | Durchsetzung |
|--------------|-------------|
| Netzwerkzugriff | Standardmäßig deaktiviert; erfordert `PRX_EMAIL_ENABLE_REAL_NETWORK=1` |
| Dateisystemzugriff | Kein direkter Dateisystemzugriff aus WASM |
| Arbeitsspeicher | Begrenzt durch WASM-Linear-Memory-Limits |
| Ausführungszeit | Begrenzt durch Fuel-Metering |
| Token-Sicherheit | OAuth-Token werden vom Host verwaltet, nicht dem WASM ausgesetzt |

::: warning
Das WASM-Plugin hat keinen direkten Zugriff auf OAuth-Token oder Anmeldedaten. Die gesamte Authentifizierung wird von der Host-Laufzeit verarbeitet. Das Plugin empfängt nur Operationsergebnisse, niemals rohe Anmeldedaten.
:::

### Nächste Schritte

- [Installation](/de/email/getting-started/installation) -- Build-Anweisungen für das WASM-Plugin
- [Konfigurationsreferenz](/de/email/configuration/) -- Netzwerk-Sicherheitsschalter und Laufzeiteinstellungen
- [Fehlerbehebung](/de/email/troubleshooting/) -- Plugin-bezogene Probleme
