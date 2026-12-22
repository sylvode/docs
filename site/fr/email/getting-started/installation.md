---
title: Installation
description: "Installer Email depuis les sources, ajouter comme dépendance Cargo, ou compiler le plugin WASM pour l'intégration au runtime PRX."
---
# Installation

Email peut être utilisé comme dépendance de bibliothèque Rust, compilé depuis les sources pour une utilisation autonome, ou compilé comme plugin WASM pour le runtime PRX.

::: tip Recommandé
Pour la plupart des utilisateurs, ajouter Email comme **dépendance Cargo** est le moyen le plus rapide d'intégrer des capacités email dans votre projet Rust.
:::

## Prérequis

| Exigence | Minimum | Notes |
|-------------|---------|-------|
| Rust | 1.85.0 (édition 2024) | Requis pour toutes les méthodes d'installation |
| Git | 2.30+ | Pour cloner le dépôt |
| SQLite | bundled | Inclus via la fonctionnalité bundled de `rusqlite` ; aucun SQLite système nécessaire |
| Cible `wasm32-wasip1` | latest | Nécessaire uniquement pour la compilation du plugin WASM |

## Méthode 1 : Dépendance Cargo (recommandée)

Ajoutez Email au `Cargo.toml` de votre projet :

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

Cela récupère la bibliothèque et toutes les dépendances incluant `rusqlite` (SQLite bundled), `imap`, `lettre` et `mail-parser`.

::: warning Dépendances de compilation
La fonctionnalité bundled de `rusqlite` compile SQLite depuis les sources C. Sur Debian/Ubuntu, vous pouvez avoir besoin de :
```bash
sudo apt install -y build-essential pkg-config
```
Sur macOS, les Xcode Command Line Tools sont requis :
```bash
xcode-select --install
```
:::

## Méthode 2 : Compiler depuis les sources

Clonez le dépôt et compilez en mode release :

```bash
git clone https://github.com/sylvode/email.git
cd email
cargo build --release
```

Exécutez la suite de tests pour vérifier que tout fonctionne :

```bash
cargo test
```

Exécutez clippy pour la validation des lints :

```bash
cargo clippy -- -D warnings
```

## Méthode 3 : Plugin WASM

Le plugin WASM permet à Email de s'exécuter dans le runtime PRX comme module WebAssembly en bac à sable. Le plugin utilise WIT (WebAssembly Interface Types) pour définir les interfaces de host-calls.

### Compiler le plugin WASM

```bash
cd prx_email

# Ajouter la cible WASM
rustup target add wasm32-wasip1

# Compiler le plugin
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

Le plugin compilé se trouve à `wasm-plugin/target/wasm32-wasip1/release/prx_email_plugin.wasm`.

Alternativement, utilisez le script de compilation :

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### Configuration du plugin

Le plugin WASM inclut un manifeste `plugin.toml` dans le répertoire `wasm-plugin/` qui définit les métadonnées et capacités du plugin.

### Commutateur de sécurité réseau

Par défaut, le plugin WASM s'exécute avec les **opérations réseau réelles désactivées**. Pour activer les connexions IMAP/SMTP réelles depuis le contexte WASM :

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

Lorsque désactivé, les opérations dépendantes du réseau (`email.sync`, `email.send`, `email.reply`) retournent une erreur contrôlée avec un indice de garde. C'est une mesure de sécurité pour éviter les accès réseau non intentionnels depuis les plugins en bac à sable.

## Dépendances

Email utilise les dépendances clés suivantes :

| Crate | Version | Objectif |
|-------|---------|---------|
| `rusqlite` | 0.31 | Base de données SQLite avec compilation C bundled |
| `imap` | 2.4 | Client IMAP pour la synchronisation de la boîte de réception |
| `lettre` | 0.11 | Client SMTP pour l'envoi d'emails |
| `mail-parser` | 0.10 | Analyse des messages MIME |
| `rustls` | 0.23 | TLS pour les connexions IMAP |
| `rustls-connector` | 0.20 | Wrapper de flux TLS |
| `serde` / `serde_json` | 1.0 | Sérialisation pour les modèles et réponses API |
| `sha2` | 0.10 | SHA-256 pour les Message-IDs de fallback |
| `base64` | 0.22 | Encodage base64 pour les pièces jointes |
| `thiserror` | 1.0 | Dérivation des types d'erreur |

Toutes les connexions TLS utilisent `rustls` (Rust pur) -- aucune dépendance OpenSSL.

## Vérifier l'installation

Après la compilation, vérifiez que la bibliothèque compile et que les tests passent :

```bash
cargo check
cargo test
```

Sortie attendue :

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

## Étapes suivantes

- [Démarrage rapide](#quickstart) -- Configurer votre premier compte email et envoyer un message
- [Gestion des comptes](/fr/email/accounts/) -- Configurer IMAP, SMTP et OAuth
- [Plugins WASM](/fr/email/storage/#plugins) -- En savoir plus sur l'interface de plugin WASM

---

## Démarrage rapide {#quickstart}

Ce guide vous amène de zéro à une configuration email fonctionnelle en moins de 5 minutes. À la fin, vous aurez Email configuré avec un compte, la boîte de réception synchronisée et un email de test envoyé.

::: tip Prérequis
Vous avez besoin de Rust 1.85+ installé. Consultez le [Guide d'installation](/fr/email/getting-started/installation) pour les dépendances de compilation.
:::

### Étape 1 : Ajouter Email à votre projet

Créez un nouveau projet Rust ou ajoutez-le à un existant :

```bash
cargo new my-email-app
cd my-email-app
```

Ajoutez la dépendance au `Cargo.toml` :

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

### Étape 2 : Initialiser la base de données

Email utilise SQLite pour toute la persistance. Ouvrez un store et exécutez les migrations :

```rust
use prx_email::db::{EmailStore, EmailRepository, NewAccount};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Ouvrir (ou créer) un fichier de base de données SQLite
    let store = EmailStore::open("./email.db")?;

    // Exécuter les migrations pour créer toutes les tables
    store.migrate()?;

    // Créer un référentiel pour les opérations de base de données
    let repo = EmailRepository::new(&store);

    println!("Base de données initialisée avec succès.");
    Ok(())
}
```

La base de données est créée avec le mode WAL, les clés étrangères activées et un délai d'expiration d'occupation de 5 secondes par défaut.

### Étape 3 : Créer un compte email

```rust
let now = std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)?
    .as_secs() as i64;

let account_id = repo.create_account(&NewAccount {
    email: "you@example.com".to_string(),
    display_name: Some("Your Name".to_string()),
    now_ts: now,
})?;

println!("Compte créé avec l'ID : {}", account_id);
```

### Étape 4 : Configurer le transport et créer le plugin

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

### Étape 5 : Synchroniser votre boîte de réception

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
    Ok(()) => println!("Boîte de réception synchronisée avec succès."),
    Err(e) => eprintln!("Échec de la synchronisation : {:?}", e),
}
```

### Étape 6 : Lister les messages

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
        msg.sender.as_deref().unwrap_or("inconnu"),
        msg.subject.as_deref().unwrap_or("(pas de sujet)"),
    );
}
```

### Étape 7 : Envoyer un email

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id,
    to: "recipient@example.com".to_string(),
    subject: "Bonjour depuis Email".to_string(),
    body_text: "Ceci est un email de test envoyé via Email.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});

if response.ok {
    let result = response.data.as_ref().unwrap();
    println!("Envoyé ! ID boîte d'envoi : {}, Statut : {}", result.outbox_id, result.status);
} else {
    let error = response.error.as_ref().unwrap();
    eprintln!("Échec d'envoi : {:?} - {}", error.code, error.message);
}
```

### Étape 8 : Vérifier les métriques

```rust
let metrics = plugin.metrics_snapshot();
println!("Tentatives de sync : {}", metrics.sync_attempts);
println!("Syncs réussies :     {}", metrics.sync_success);
println!("Échecs de sync :     {}", metrics.sync_failures);
println!("Échecs d'envoi :     {}", metrics.send_failures);
println!("Nouvelles tentatives : {}", metrics.retry_count);
```

### Ce que vous avez maintenant

Après avoir complété ces étapes, votre application dispose de :

| Composant | Statut |
|-----------|--------|
| Base de données SQLite | Initialisée avec le schéma complet |
| Compte email | Créé et configuré |
| Synchronisation IMAP | Connectée et récupérant les messages |
| Boîte d'envoi SMTP | Prête avec pipeline d'envoi atomique |
| Métriques | Suivant les opérations de sync et d'envoi |

### Paramètres courants des fournisseurs

| Fournisseur | Hôte IMAP | Port IMAP | Hôte SMTP | Port SMTP | Auth |
|----------|-----------|-----------|-----------|-----------|------|
| Gmail | `imap.gmail.com` | 993 | `smtp.gmail.com` | 465 | Mot de passe d'application ou OAuth |
| Outlook | `outlook.office365.com` | 993 | `smtp.office365.com` | 587 | OAuth (recommandé) |
| Yahoo | `imap.mail.yahoo.com` | 993 | `smtp.mail.yahoo.com` | 465 | Mot de passe d'application |
| Fastmail | `imap.fastmail.com` | 993 | `smtp.fastmail.com` | 465 | Mot de passe d'application |

::: warning Gmail
Gmail nécessite soit un **Mot de passe d'application** (avec la 2FA activée) soit **OAuth 2.0**. Les mots de passe ordinaires ne fonctionnent pas avec IMAP/SMTP. Consultez le [Guide OAuth](/fr/email/accounts/#oauth) pour les instructions de configuration.
:::

### Étapes suivantes

- [Configuration IMAP](/fr/email/accounts/#imap) -- Paramètres IMAP avancés et synchronisation multi-dossiers
- [Configuration SMTP](/fr/email/accounts/#smtp) -- Pipeline de boîte d'envoi, logique de nouvelle tentative et gestion des pièces jointes
- [Authentification OAuth](/fr/email/accounts/#oauth) -- Configurer OAuth pour Gmail et Outlook
- [Stockage SQLite](/fr/email/storage/) -- Optimisation de la base de données et planification de capacité
