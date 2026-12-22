---
title: Kontoverwaltung
description: "E-Mail-Konten in Email erstellen, konfigurieren und verwalten. Unterstützt Multi-Konto-Setups mit unabhängigen IMAP/SMTP-Konfigurationen."
---
# Kontoverwaltung

Email unterstützt mehrere E-Mail-Konten, jedes mit eigener IMAP- und SMTP-Konfiguration, Authentifizierungsdaten und Feature-Flags. Konten werden in der SQLite-Datenbank gespeichert und durch eine eindeutige `account_id` identifiziert.

## Konto erstellen

Das `EmailRepository` verwenden, um ein neues Konto zu erstellen:

```rust
use prx_email::db::{EmailRepository, NewAccount};

let account_id = repo.create_account(&NewAccount {
    email: "alice@example.com".to_string(),
    display_name: Some("Alice".to_string()),
    now_ts: current_timestamp(),
})?;
```

### Kontofelder

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `id` | `i64` | Automatisch generierter Primärschlüssel |
| `email` | `String` | E-Mail-Adresse (als IMAP/SMTP-Benutzer verwendet) |
| `display_name` | `Option<String>` | Lesbarer Name für das Konto |
| `created_at` | `i64` | Unix-Zeitstempel der Erstellung |
| `updated_at` | `i64` | Unix-Zeitstempel der letzten Aktualisierung |

## Konto abrufen

```rust
let account = repo.get_account(account_id)?;
if let Some(acct) = account {
    println!("Email: {}", acct.email);
    println!("Name: {}", acct.display_name.unwrap_or_default());
}
```

## Multi-Konto-Setup

Jedes Konto arbeitet unabhängig mit eigenem:

- **IMAP-Verbindung** -- Separater Server, Port und Anmeldedaten
- **SMTP-Verbindung** -- Separater Server, Port und Anmeldedaten
- **Ordner** -- Synchronisierte Ordnerliste pro Konto
- **Synchronisationsstatus** -- Cursor-Tracking pro Konto/Ordner-Paar
- **Feature-Flags** -- Unabhängige Feature-Aktivierung
- **Postausgang** -- Separate Sendewarteschlange mit pro-Nachrichten-Tracking

```rust
// Konto 1: Gmail mit OAuth
let gmail_id = repo.create_account(&NewAccount {
    email: "alice@gmail.com".to_string(),
    display_name: Some("Alice (Gmail)".to_string()),
    now_ts: now,
})?;

// Konto 2: Arbeitsemail mit Passwort
let work_id = repo.create_account(&NewAccount {
    email: "alice@company.com".to_string(),
    display_name: Some("Alice (Work)".to_string()),
    now_ts: now,
})?;
```

## Feature-Flags

Email verwendet Feature-Flags, um zu steuern, welche Funktionen pro Konto aktiviert sind. Dies unterstützt schrittweises Rollout neuer Features.

### Verfügbare Feature-Flags

| Flag | Beschreibung |
|------|-------------|
| `inbox_read` | Nachrichten auflisten und lesen erlauben |
| `inbox_search` | Nachrichten durchsuchen erlauben |
| `email_send` | Neue E-Mails senden erlauben |
| `email_reply` | Auf E-Mails antworten erlauben |
| `outbox_retry` | Fehlgeschlagene Postausgangs-Nachrichten erneut versuchen erlauben |

### Feature-Flags verwalten

```rust
// Feature für ein bestimmtes Konto aktivieren
plugin.set_account_feature(account_id, "email_send", true, now)?;

// Feature deaktivieren
plugin.set_account_feature(account_id, "email_send", false, now)?;

// Globalen Standard für alle Konten setzen
plugin.set_feature_default("inbox_read", true, now)?;

// Prüfen, ob ein Feature aktiviert ist
let enabled = plugin.is_feature_enabled(account_id, "email_send")?;
```

### Prozentualer Rollout

Features für einen Prozentsatz der Konten ausrollen:

```rust
// email_send für 50% der Konten aktivieren
let enabled = plugin.apply_percentage_rollout(
    account_id,
    "email_send",
    50,  // Prozentsatz
    now,
)?;
println!("Feature enabled for this account: {}", enabled);
```

Der Rollout verwendet `account_id % 100`, um Konten deterministisch Buckets zuzuweisen, wodurch konsistentes Verhalten über Neustarts hinweg gewährleistet wird.

## Ordnerverwaltung

Ordner werden automatisch während der IMAP-Synchronisation erstellt, oder manuell erstellt werden:

```rust
use prx_email::db::NewFolder;

let folder_id = repo.create_folder(&NewFolder {
    account_id,
    name: "INBOX".to_string(),
    path: "INBOX".to_string(),
    now_ts: now,
})?;
```

### Ordner auflisten

```rust
let folders = repo.list_folders(account_id)?;
for folder in &folders {
    println!("{}: {} ({})", folder.id, folder.name, folder.path);
}
```

## Nächste Schritte

- [IMAP-Konfiguration](#imap) -- IMAP-Server-Verbindungen einrichten
- [SMTP-Konfiguration](#smtp) -- SMTP-Sende-Pipeline konfigurieren
- [OAuth-Authentifizierung](#oauth) -- OAuth für Gmail und Outlook einrichten

---

## IMAP-Konfiguration {#imap}

Email verbindet sich über TLS mit der `rustls`-Bibliothek mit IMAP-Servern. Es unterstützt Passwort-Authentifizierung und XOAUTH2 für Gmail und Outlook. Die Posteingangs-Synchronisation ist UID-basiert und inkrementell, mit Cursor-Persistenz in der SQLite-Datenbank.

### Grundlegendes IMAP-Setup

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

#### Konfigurationsfelder

| Feld | Typ | Erforderlich | Beschreibung |
|------|-----|-------------|-------------|
| `host` | `String` | Ja | IMAP-Server-Hostname (darf nicht leer sein) |
| `port` | `u16` | Ja | IMAP-Server-Port (typischerweise 993 für TLS) |
| `user` | `String` | Ja | IMAP-Benutzername (normalerweise die E-Mail-Adresse) |
| `auth.password` | `Option<String>` | Eines von | App-Passwort für IMAP LOGIN |
| `auth.oauth_token` | `Option<String>` | Eines von | OAuth-Zugriffstoken für XOAUTH2 |

::: warning Authentifizierung
Genau eines von `password` oder `oauth_token` muss gesetzt sein. Beides oder keines zu setzen führt zu einem Validierungsfehler.
:::

### Häufige Provider-Einstellungen

| Provider | Host | Port | Auth-Methode |
|----------|------|------|-------------|
| Gmail | `imap.gmail.com` | 993 | App-Passwort oder XOAUTH2 |
| Outlook / Office 365 | `outlook.office365.com` | 993 | XOAUTH2 (empfohlen) |
| Yahoo | `imap.mail.yahoo.com` | 993 | App-Passwort |
| Fastmail | `imap.fastmail.com` | 993 | App-Passwort |
| ProtonMail Bridge | `127.0.0.1` | 1143 | Bridge-Passwort |

### Posteingang synchronisieren

Die `sync`-Methode verbindet sich mit dem IMAP-Server, wählt einen Ordner aus, ruft neue Nachrichten nach UID ab und speichert sie in SQLite:

```rust
use prx_email::plugin::SyncRequest;

plugin.sync(SyncRequest {
    account_id: 1,
    folder: Some("INBOX".to_string()),
    cursor: None,        // Ab letztem gespeichertem Cursor fortsetzen
    now_ts: now,
    max_messages: 100,   // Maximal 100 Nachrichten pro Synchronisation abrufen
})?;
```

#### Synchronisationsablauf

```mermaid
sequenceDiagram
    participant Plugin as EmailPlugin
    participant DB as SQLite
    participant IMAP as IMAP-Server

    Plugin->>DB: Sync-Cursor für Konto/Ordner laden
    Plugin->>IMAP: TLS-Verbindung + Login/XOAUTH2
    Plugin->>IMAP: Ordner auswählen
    Plugin->>IMAP: UID SEARCH (ab Cursor+1)
    IMAP-->>Plugin: UID-Liste
    loop Jede UID
        Plugin->>IMAP: UID FETCH (RFC822)
        IMAP-->>Plugin: Rohe Nachricht
        Plugin->>Plugin: MIME parsen (Headers, Body, Anhänge)
        Plugin->>DB: Nachricht UPSERT
    end
    Plugin->>DB: Sync-Cursor aktualisieren
    Plugin->>IMAP: LOGOUT
```

#### Inkrementelle Synchronisation

Email verwendet UID-basierte Cursor, um das erneute Abrufen von Nachrichten zu vermeiden. Nach jeder Synchronisation:

1. Die höchste gesehene UID wird als Cursor gespeichert
2. Die nächste Synchronisation startet ab `Cursor + 1`
3. Nachrichten mit vorhandenen `(account_id, message_id)`-Paaren werden aktualisiert (UPSERT)

Der Cursor wird in der `sync_state`-Tabelle mit dem zusammengesetzten Schlüssel `(account_id, folder_id)` gespeichert.

### Multi-Ordner-Synchronisation

Mehrere Ordner für dasselbe Konto synchronisieren:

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

### Synchronisationsplaner

Für periodische Synchronisation den eingebauten Sync-Runner verwenden:

```rust
use prx_email::plugin::{SyncJob, SyncRunnerConfig};

let jobs = vec![
    SyncJob { account_id: 1, folder: "INBOX".into(), max_messages: 100 },
    SyncJob { account_id: 1, folder: "Sent".into(), max_messages: 50 },
    SyncJob { account_id: 2, folder: "INBOX".into(), max_messages: 100 },
];

let config = SyncRunnerConfig {
    max_concurrency: 4,         // Max. Jobs pro Runner-Tick
    base_backoff_seconds: 10,   // Anfänglicher Backoff bei Fehler
    max_backoff_seconds: 300,   // Maximaler Backoff (5 Minuten)
};

let report = plugin.run_sync_runner(&jobs, now, &config);
println!(
    "Run {}: attempted={}, succeeded={}, failed={}",
    report.run_id, report.attempted, report.succeeded, report.failed
);
```

#### Planer-Verhalten

- **Parallelitätslimit**: Maximal `max_concurrency` Jobs pro Tick
- **Fehler-Backoff**: Exponentieller Backoff mit `base * 2^failures`-Formel, begrenzt auf `max_backoff_seconds`
- **Fälligkeitsprüfung**: Jobs werden übersprungen, wenn ihr Backoff-Fenster noch nicht abgelaufen ist
- **Statusverfolgung**: Pro `account::folder`-Schlüssel werden `(next_allowed_at, failure_count)` verfolgt

### Nachrichtenanalyse

Eingehende Nachrichten werden mit dem `mail-parser`-Crate analysiert:

| Feld | Quelle | Hinweise |
|------|--------|---------|
| `message_id` | `Message-ID`-Header | Fallback auf SHA-256 der rohen Bytes |
| `subject` | `Subject`-Header | |
| `sender` | Erste Adresse aus `From`-Header | |
| `recipients` | Alle Adressen aus `To`-Header | Kommagetrennt |
| `body_text` | Erster `text/plain`-Teil | |
| `body_html` | Erster `text/html`-Teil | Fallback: Rohabschnitt-Extraktion |
| `snippet` | Erste 120 Zeichen von body_text oder body_html | |
| `references_header` | `References`-Header | Für Threading |
| `attachments` | MIME-Anhangsteile | JSON-serialisierte Metadaten |

### TLS

Alle IMAP-Verbindungen verwenden TLS über `rustls` mit dem `webpki-roots`-Zertifikatsbündel. Es gibt keine Option, TLS zu deaktivieren oder STARTTLS zu verwenden -- Verbindungen sind immer von Anfang an verschlüsselt.

### Nächste Schritte

- [SMTP-Konfiguration](#smtp) -- E-Mail-Versand konfigurieren
- [OAuth-Authentifizierung](#oauth) -- XOAUTH2 für Gmail und Outlook einrichten
- [SQLite-Speicher](/de/email/storage/) -- Datenbankschema verstehen

---

## SMTP-Konfiguration {#smtp}

Email sendet E-Mails über SMTP mit dem `lettre`-Crate und `rustls` TLS. Die Postausgangs-Pipeline verwendet einen atomaren Claim-Send-Finalize-Workflow, um doppeltes Senden zu verhindern, mit exponentiellem Backoff-Wiederholungsversuch und deterministischen Message-ID-Idempotenzschlüsseln.

### Grundlegendes SMTP-Setup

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

#### Konfigurationsfelder

| Feld | Typ | Erforderlich | Beschreibung |
|------|-----|-------------|-------------|
| `host` | `String` | Ja | SMTP-Server-Hostname (darf nicht leer sein) |
| `port` | `u16` | Ja | SMTP-Server-Port (465 für implizites TLS, 587 für STARTTLS) |
| `user` | `String` | Ja | SMTP-Benutzername (normalerweise die E-Mail-Adresse) |
| `auth.password` | `Option<String>` | Eines von | Passwort für SMTP AUTH PLAIN/LOGIN |
| `auth.oauth_token` | `Option<String>` | Eines von | OAuth-Zugriffstoken für XOAUTH2 |

### Häufige Provider-Einstellungen

| Provider | Host | Port | Auth-Methode |
|----------|------|------|-------------|
| Gmail | `smtp.gmail.com` | 465 | App-Passwort oder XOAUTH2 |
| Outlook / Office 365 | `smtp.office365.com` | 587 | XOAUTH2 |
| Yahoo | `smtp.mail.yahoo.com` | 465 | App-Passwort |
| Fastmail | `smtp.fastmail.com` | 465 | App-Passwort |

### E-Mail senden

#### Einfaches Senden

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

#### Auf eine Nachricht antworten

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

Antworten setzen automatisch:
- Den `In-Reply-To`-Header
- Die `References`-Kette aus der Elternnachricht
- Den Empfänger aus dem Absender der Elternnachricht
- Den Betreff mit dem Präfix `Re:`

### Postausgangs-Pipeline

Die Postausgangs-Pipeline gewährleistet zuverlässige E-Mail-Zustellung durch eine atomare Zustandsmaschine:

```mermaid
stateDiagram-v2
    [*] --> pending: send() / reply()
    pending --> sending: Claim (atomar)
    sending --> sent: Finalize (Erfolg)
    sending --> failed: Finalize (Fehler)
    failed --> sending: Wiederholung (Claim)
    failed --> sending: retry_outbox()
    pending --> sending: retry_outbox()
```

#### Zustandsmaschinen-Regeln

| Übergang | Bedingung | Guard |
|---------|-----------|-------|
| `pending` -> `sending` | `claim_outbox_for_send()` | `status IN ('pending','failed') AND next_attempt_at <= now` |
| `sending` -> `sent` | Provider akzeptiert | `update_outbox_status_if_current(status='sending')` |
| `sending` -> `failed` | Provider abgelehnt oder Netzwerkfehler | `update_outbox_status_if_current(status='sending')` |
| `failed` -> `sending` | `retry_outbox()` | `status IN ('pending','failed') AND next_attempt_at <= now` |

#### Idempotenz

Jede Postausgangs-Nachricht erhält eine deterministische Message-ID:

```
<outbox-{id}-{retries}@email.local>
```

Dies stellt sicher, dass Wiederholungsversuche von der ursprünglichen Sendung unterscheidbar sind, und Provider, die nach Message-ID deduplizieren, jeden Wiederholungsversuch akzeptieren.

#### Wiederholungs-Backoff

Fehlgeschlagene Sendungen verwenden exponentiellen Backoff:

```
next_attempt_at = now + base_backoff * 2^retries
```

Mit einem Basis-Backoff von 5 Sekunden:

| Wiederholung | Backoff |
|-------------|---------|
| 1 | 10s |
| 2 | 20s |
| 3 | 40s |
| 4 | 80s |
| 5 | 160s |
| 6 | 320s |
| 7 | 640s |
| 10 | 5.120s (~85 Min.) |

#### Manuelle Wiederholung

```rust
use prx_email::plugin::RetryOutboxRequest;

let response = plugin.retry_outbox(RetryOutboxRequest {
    outbox_id: 42,
    now_ts: now,
    failure_mode: None,
});
```

Wiederholung wird abgelehnt, wenn:
- Der Postausgangsstatus `sent` oder `sending` ist (nicht wiederholbar)
- `next_attempt_at` noch nicht erreicht wurde (`retry_not_due`)

### Anhänge

#### Senden mit Anhang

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

#### Anhang-Richtlinie

Die `AttachmentPolicy` setzt Größen- und MIME-Typ-Einschränkungen durch:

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

| Regel | Verhalten |
|-------|----------|
| Größe überschreitet `max_size_bytes` | Abgelehnt mit `attachment exceeds size limit` |
| MIME-Typ nicht in `allowed_content_types` | Abgelehnt mit `attachment content type is not allowed` |
| Pfadbasierter Anhang ohne `attachment_store` | Abgelehnt mit `attachment store not configured` |
| Pfad verlässt Speicherwurzel (`../`-Traversal) | Abgelehnt mit `attachment path escapes storage root` |

#### Pfadbasierte Anhänge

Für auf der Festplatte gespeicherte Anhänge den Anhang-Speicher konfigurieren:

```rust
use prx_email::plugin::AttachmentStoreConfig;

let store = AttachmentStoreConfig {
    enabled: true,
    dir: "/var/lib/email/attachments".to_string(),
};
```

Die Pfadauflösung enthält Directory-Traversal-Schutz -- jeder Pfad, der außerhalb des konfigurierten Speicherwurzels aufgelöst wird, wird abgelehnt, einschließlich symlink-basierter Ausbrüche.

### API-Antwortformat

Alle Sendeoperationen geben eine `ApiResponse<SendResult>` zurück:

```rust
pub struct SendResult {
    pub outbox_id: i64,
    pub status: String,          // "sent" oder "failed"
    pub retries: i64,
    pub provider_message_id: Option<String>,
    pub next_attempt_at: i64,
}
```

### Nächste Schritte

- [OAuth-Authentifizierung](#oauth) -- XOAUTH2 für Provider einrichten, die es erfordern
- [Konfigurationsreferenz](/de/email/configuration/) -- Alle Einstellungen und Umgebungsvariablen
- [Fehlerbehebung](/de/email/troubleshooting/) -- Häufige SMTP-Probleme und Lösungen

---

## OAuth-Authentifizierung {#oauth}

Email unterstützt OAuth 2.0-Authentifizierung über den XOAUTH2-Mechanismus für IMAP und SMTP. Dies ist für Outlook/Office 365 erforderlich und für Gmail empfohlen. Das Plugin bietet Token-Ablauf-Tracking, austauschbare Refresh-Provider und umgebungsbasiertes Hot-Reload.

### Wie XOAUTH2 funktioniert

XOAUTH2 ersetzt herkömmliche Passwort-Authentifizierung durch einen OAuth-Zugriffstoken. Der Client sendet während IMAP AUTHENTICATE oder SMTP AUTH einen speziell formatierten String:

```
user=<email>\x01auth=Bearer <access_token>\x01\x01
```

Email verarbeitet dies automatisch, wenn `auth.oauth_token` gesetzt ist.

### Gmail OAuth-Setup

#### 1. Google Cloud-Anmeldedaten erstellen

1. [Google Cloud Console](https://console.cloud.google.com/) aufrufen
2. Ein Projekt erstellen oder ein vorhandenes auswählen
3. Gmail API aktivieren
4. OAuth 2.0-Anmeldedaten erstellen (Desktop-Anwendungstyp)
5. **Client-ID** und **Client-Secret** notieren

#### 2. Zugriffstoken abrufen

Google's OAuth-Playground oder einen eigenen OAuth-Flow verwenden, um einen Zugriffstoken mit folgenden Scopes zu erhalten:

- `https://mail.google.com/` (vollständiger IMAP/SMTP-Zugriff)

#### 3. Email konfigurieren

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

### Outlook OAuth-Setup

Email enthält ein Bootstrap-Skript für Outlook/Office 365 OAuth, das den gesamten Autorisierungscode-Flow übernimmt.

#### 1. Azure-App registrieren

1. [Azure-Portal App-Registrierungen](https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade) aufrufen
2. Eine neue Anwendung registrieren
3. Eine Redirect-URI festlegen (z.B. `http://localhost:53682/callback`)
4. **Anwendungs-(Client-)ID** und **Verzeichnis-(Tenant-)ID** notieren
5. Unter API-Berechtigungen hinzufügen:
   - `offline_access`
   - `https://outlook.office.com/IMAP.AccessAsUser.All`
   - `https://outlook.office.com/SMTP.Send`

#### 2. Bootstrap-Skript ausführen

```bash
cd /path/to/prx_email
chmod +x scripts/outlook_oauth_bootstrap.sh

CLIENT_ID='your-azure-client-id' \
TENANT='your-tenant-id-or-common' \
REDIRECT_URI='http://localhost:53682/callback' \
./scripts/outlook_oauth_bootstrap.sh
```

Das Skript:
1. Gibt eine Autorisierungs-URL aus -- diese im Browser öffnen
2. Wartet, bis die Callback-URL oder der Autorisierungscode eingefügt wird
3. Tauscht den Code gegen Zugriffs- und Refresh-Token aus
4. Speichert Token in `./outlook_oauth.local.env` mit `chmod 600`

#### Skript-Optionen

| Flag | Beschreibung |
|------|-------------|
| `--output <file>` | Benutzerdefinierter Ausgabepfad (Standard: `./outlook_oauth.local.env`) |
| `--dry-run` | Autorisierungs-URL ausgeben und beenden |
| `-h`, `--help` | Nutzungsinformationen anzeigen |

#### Umgebungsvariablen

| Variable | Erforderlich | Beschreibung |
|----------|-------------|-------------|
| `CLIENT_ID` | Ja | Azure-Anwendungs-Client-ID |
| `TENANT` | Ja | Tenant-ID oder `common`/`organizations`/`consumers` |
| `REDIRECT_URI` | Ja | In der Azure-App registrierte Redirect-URI |
| `SCOPE` | Nein | Benutzerdefinierte Scopes (Standard: IMAP + SMTP + offline_access) |

::: warning Sicherheit
Die generierte Token-Datei niemals committen. `*.local.env` zur `.gitignore` hinzufügen.
:::

#### 3. Token laden

Nachdem das Bootstrap-Skript Token generiert hat, die env-Datei sourcen und Email konfigurieren:

```bash
source ./outlook_oauth.local.env
```

```rust
let auth = AuthConfig {
    password: None,
    oauth_token: Some(std::env::var("OUTLOOK_ACCESS_TOKEN")?),
};
```

### Token-Lebenszyklus-Management

#### Ablauf-Tracking

Email verfolgt OAuth-Token-Ablauf-Zeitstempel pro Protokoll (IMAP/SMTP):

```rust
// Ablauf über Umgebung setzen
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800000000");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800000000");
```

Vor jeder Operation prüft das Plugin, ob der Token innerhalb von 60 Sekunden abläuft. Falls ja, wird eine Aktualisierung versucht.

#### Austauschbarer Refresh-Provider

Den `OAuthRefreshProvider`-Trait implementieren, um automatische Token-Aktualisierung zu handhaben:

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
        // Token-Endpunkt des OAuth-Providers aufrufen
        // Neuen Zugriffstoken und optionalen Ablauf zurückgeben
        Ok(RefreshedOAuthToken {
            token: "new-access-token".to_string(),
            expires_at: Some(now + 3600),
        })
    }
}
```

Provider beim Erstellen des Plugins anhängen:

```rust
let plugin = EmailPlugin::new_with_config(repo, config)
    .with_refresh_provider(Box::new(MyRefreshProvider {
        client_id: "...".to_string(),
        client_secret: "...".to_string(),
        refresh_token: "...".to_string(),
    }));
```

#### Hot-Reload aus Umgebung

OAuth-Token zur Laufzeit ohne Neustart neu laden:

```rust
// Neue Token in Umgebung setzen
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_TOKEN", "new-imap-token");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_TOKEN", "new-smtp-token");
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800003600");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800003600");

// Neu laden auslösen
plugin.reload_auth_from_env("PRX_EMAIL");
```

Die `reload_auth_from_env`-Methode liest Umgebungsvariablen mit dem angegebenen Präfix und aktualisiert die IMAP/SMTP-OAuth-Token und Ablauf-Zeitstempel. Wenn ein OAuth-Token geladen wird, wird das entsprechende Passwort gelöscht, um die Ein-von-zwei-Auth-Invariante aufrechtzuerhalten.

#### Vollständiges Konfigurations-Reload

Für eine vollständige Transport-Neukonfiguration:

```rust
plugin.reload_config(new_transport_config)?;
```

Damit wird die neue Konfiguration validiert und die gesamte Transport-Konfiguration atomar ersetzt.

### OAuth-Umgebungsvariablen

| Variable | Beschreibung |
|----------|-------------|
| `{PREFIX}_IMAP_OAUTH_TOKEN` | IMAP-OAuth-Zugriffstoken |
| `{PREFIX}_SMTP_OAUTH_TOKEN` | SMTP-OAuth-Zugriffstoken |
| `{PREFIX}_IMAP_OAUTH_EXPIRES_AT` | IMAP-Token-Ablauf (Unix-Sekunden) |
| `{PREFIX}_SMTP_OAUTH_EXPIRES_AT` | SMTP-Token-Ablauf (Unix-Sekunden) |

Das Präfix wird an `reload_auth_from_env()` übergeben. Für die Standard-Email-Konfiguration `PRX_EMAIL` als Präfix verwenden.

### Sicherheits-Best-Practices

1. **Token niemals protokollieren.** Email bereinigt Debug-Nachrichten und schwärzt autorisierungsbezogene Inhalte.
2. **Refresh-Token verwenden.** Zugriffs-Token laufen ab; immer einen Refresh-Provider für den Produktionseinsatz implementieren.
3. **Token sicher speichern.** Dateiberechtigungen (`chmod 600`) verwenden und Token-Dateien niemals in die Versionskontrolle committen.
4. **Token regelmäßig rotieren.** Auch bei automatischer Aktualisierung regelmäßig verifizieren, dass Token rotiert werden.

### Nächste Schritte

- [Kontoverwaltung](/de/email/accounts/) -- Konten und Feature-Flags verwalten
- [Konfigurationsreferenz](/de/email/configuration/) -- Alle Umgebungsvariablen und Einstellungen
- [Fehlerbehebung](/de/email/troubleshooting/) -- OAuth-bezogene Fehlerbehebung
