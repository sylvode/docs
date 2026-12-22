---
title: Gestion des comptes
description: "Créer, configurer et gérer les comptes email dans Email. Prend en charge les configurations multi-comptes avec des configurations IMAP/SMTP indépendantes."
---
# Gestion des comptes

Email prend en charge plusieurs comptes email, chacun avec sa propre configuration IMAP et SMTP, ses identifiants d'authentification et ses flags de fonctionnalité. Les comptes sont stockés dans la base de données SQLite et identifiés par un `account_id` unique.

## Créer un compte

Utilisez `EmailRepository` pour créer un nouveau compte :

```rust
use prx_email::db::{EmailRepository, NewAccount};

let account_id = repo.create_account(&NewAccount {
    email: "alice@example.com".to_string(),
    display_name: Some("Alice".to_string()),
    now_ts: current_timestamp(),
})?;
```

### Champs du compte

| Champ | Type | Description |
|-------|------|-------------|
| `id` | `i64` | Clé primaire auto-générée |
| `email` | `String` | Adresse email (utilisée comme utilisateur IMAP/SMTP) |
| `display_name` | `Option<String>` | Nom lisible par l'homme pour le compte |
| `created_at` | `i64` | Horodatage Unix de la création |
| `updated_at` | `i64` | Horodatage Unix de la dernière mise à jour |

## Récupérer un compte

```rust
let account = repo.get_account(account_id)?;
if let Some(acct) = account {
    println!("Email : {}", acct.email);
    println!("Nom : {}", acct.display_name.unwrap_or_default());
}
```

## Configuration multi-comptes

Chaque compte fonctionne indépendamment avec ses propres :

- **Connexion IMAP** -- Serveur, port et identifiants séparés
- **Connexion SMTP** -- Serveur, port et identifiants séparés
- **Dossiers** -- Liste des dossiers synchronisés par compte
- **État de synchronisation** -- Suivi des curseurs par paire compte/dossier
- **Flags de fonctionnalité** -- Activation indépendante des fonctionnalités
- **Boîte d'envoi** -- File d'envoi séparée avec suivi par message

```rust
// Compte 1 : Gmail avec OAuth
let gmail_id = repo.create_account(&NewAccount {
    email: "alice@gmail.com".to_string(),
    display_name: Some("Alice (Gmail)".to_string()),
    now_ts: now,
})?;

// Compte 2 : Email professionnel avec mot de passe
let work_id = repo.create_account(&NewAccount {
    email: "alice@company.com".to_string(),
    display_name: Some("Alice (Travail)".to_string()),
    now_ts: now,
})?;
```

## Flags de fonctionnalité

Email utilise des flags de fonctionnalité pour contrôler quelles capacités sont activées par compte. Cela supporte le déploiement progressif des nouvelles fonctionnalités.

### Flags de fonctionnalité disponibles

| Flag | Description |
|------|-------------|
| `inbox_read` | Autoriser la liste et la lecture des messages |
| `inbox_search` | Autoriser la recherche dans les messages |
| `email_send` | Autoriser l'envoi de nouveaux emails |
| `email_reply` | Autoriser la réponse aux emails |
| `outbox_retry` | Autoriser la relance des messages de boîte d'envoi échoués |

### Gérer les flags de fonctionnalité

```rust
// Activer une fonctionnalité pour un compte spécifique
plugin.set_account_feature(account_id, "email_send", true, now)?;

// Désactiver une fonctionnalité
plugin.set_account_feature(account_id, "email_send", false, now)?;

// Définir le défaut global pour tous les comptes
plugin.set_feature_default("inbox_read", true, now)?;

// Vérifier si une fonctionnalité est activée
let enabled = plugin.is_feature_enabled(account_id, "email_send")?;
```

### Déploiement basé sur pourcentage

Déployez des fonctionnalités à un pourcentage de comptes :

```rust
// Activer email_send pour 50% des comptes
let enabled = plugin.apply_percentage_rollout(
    account_id,
    "email_send",
    50,  // pourcentage
    now,
)?;
println!("Fonctionnalité activée pour ce compte : {}", enabled);
```

Le déploiement utilise `account_id % 100` pour assigner les comptes à des buckets de façon déterministe, garantissant un comportement cohérent entre les redémarrages.

## Gestion des dossiers

Les dossiers sont créés automatiquement lors de la synchronisation IMAP, ou vous pouvez les créer manuellement :

```rust
use prx_email::db::NewFolder;

let folder_id = repo.create_folder(&NewFolder {
    account_id,
    name: "INBOX".to_string(),
    path: "INBOX".to_string(),
    now_ts: now,
})?;
```

### Lister les dossiers

```rust
let folders = repo.list_folders(account_id)?;
for folder in &folders {
    println!("{}: {} ({})", folder.id, folder.name, folder.path);
}
```

## Étapes suivantes

- [Configuration IMAP](#imap) -- Configurer les connexions au serveur IMAP
- [Configuration SMTP](#smtp) -- Configurer le pipeline d'envoi SMTP
- [Authentification OAuth](#oauth) -- Configurer OAuth pour Gmail et Outlook

---

## Configuration IMAP {#imap}

Email se connecte aux serveurs IMAP via TLS en utilisant la bibliothèque `rustls`. Il prend en charge l'authentification par mot de passe et XOAUTH2 pour Gmail et Outlook. La synchronisation de la boîte de réception est basée sur les UID et incrémentale, avec persistance des curseurs dans la base de données SQLite.

### Configuration IMAP de base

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

#### Champs de configuration

| Champ | Type | Requis | Description |
|-------|------|----------|-------------|
| `host` | `String` | Oui | Nom d'hôte du serveur IMAP (ne doit pas être vide) |
| `port` | `u16` | Oui | Port du serveur IMAP (typiquement 993 pour TLS) |
| `user` | `String` | Oui | Nom d'utilisateur IMAP (généralement l'adresse email) |
| `auth.password` | `Option<String>` | L'un des deux | Mot de passe d'application pour IMAP LOGIN |
| `auth.oauth_token` | `Option<String>` | L'un des deux | Jeton d'accès OAuth pour XOAUTH2 |

::: warning Authentification
Exactement l'un de `password` ou `oauth_token` doit être défini. Définir les deux ou aucun entraînera une erreur de validation.
:::

### Paramètres courants des fournisseurs

| Fournisseur | Hôte | Port | Méthode d'auth |
|----------|------|------|-------------|
| Gmail | `imap.gmail.com` | 993 | Mot de passe d'application ou XOAUTH2 |
| Outlook / Office 365 | `outlook.office365.com` | 993 | XOAUTH2 (recommandé) |
| Yahoo | `imap.mail.yahoo.com` | 993 | Mot de passe d'application |
| Fastmail | `imap.fastmail.com` | 993 | Mot de passe d'application |
| ProtonMail Bridge | `127.0.0.1` | 1143 | Mot de passe Bridge |

### Synchroniser la boîte de réception

La méthode `sync` se connecte au serveur IMAP, sélectionne un dossier, récupère les nouveaux messages par UID et les stocke dans SQLite :

```rust
use prx_email::plugin::SyncRequest;

plugin.sync(SyncRequest {
    account_id: 1,
    folder: Some("INBOX".to_string()),
    cursor: None,        // Reprendre depuis le dernier curseur sauvegardé
    now_ts: now,
    max_messages: 100,   // Récupérer au plus 100 messages par sync
})?;
```

#### Flux de synchronisation

```mermaid
sequenceDiagram
    participant Plugin as EmailPlugin
    participant DB as SQLite
    participant IMAP as Serveur IMAP

    Plugin->>DB: Charger le curseur de sync pour compte/dossier
    Plugin->>IMAP: Connexion TLS + Login/XOAUTH2
    Plugin->>IMAP: SELECT dossier
    Plugin->>IMAP: UID SEARCH (depuis curseur+1)
    IMAP-->>Plugin: Liste des UID
    loop Chaque UID
        Plugin->>IMAP: UID FETCH (RFC822)
        IMAP-->>Plugin: Message brut
        Plugin->>Plugin: Analyser MIME (en-têtes, corps, pièces jointes)
        Plugin->>DB: UPSERT message
    end
    Plugin->>DB: Mettre à jour le curseur de sync
    Plugin->>IMAP: LOGOUT
```

#### Synchronisation incrémentale

Email utilise des curseurs basés sur les UID pour éviter de re-récupérer des messages. Après chaque synchronisation :

1. Le UID le plus élevé vu est sauvegardé comme curseur
2. La prochaine synchronisation commence à `curseur + 1`
3. Les messages avec des paires `(account_id, message_id)` existantes sont mis à jour (UPSERT)

Le curseur est stocké dans la table `sync_state` avec la clé composée `(account_id, folder_id)`.

### Synchronisation multi-dossiers

Synchronisez plusieurs dossiers pour le même compte :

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

### Planificateur de synchronisation

Pour une synchronisation périodique, utilisez le sync runner intégré :

```rust
use prx_email::plugin::{SyncJob, SyncRunnerConfig};

let jobs = vec![
    SyncJob { account_id: 1, folder: "INBOX".into(), max_messages: 100 },
    SyncJob { account_id: 1, folder: "Sent".into(), max_messages: 50 },
    SyncJob { account_id: 2, folder: "INBOX".into(), max_messages: 100 },
];

let config = SyncRunnerConfig {
    max_concurrency: 4,         // Max tâches par tick du runner
    base_backoff_seconds: 10,   // Backoff initial en cas d'échec
    max_backoff_seconds: 300,   // Backoff maximum (5 minutes)
};

let report = plugin.run_sync_runner(&jobs, now, &config);
println!(
    "Exécution {} : tentatives={}, réussies={}, échouées={}",
    report.run_id, report.attempted, report.succeeded, report.failed
);
```

#### Comportement du planificateur

- **Plafond de concurrence** : Au plus `max_concurrency` tâches s'exécutent par tick
- **Backoff sur échec** : Backoff exponentiel avec formule `base * 2^failures`, limité par `max_backoff_seconds`
- **Vérification d'échéance** : Les tâches sont ignorées si leur fenêtre de backoff n'a pas expiré
- **Suivi de l'état** : Par clé `account::dossier`, suit `(next_allowed_at, failure_count)`

### Analyse des messages

Les messages entrants sont analysés avec le crate `mail-parser` avec les extractions suivantes :

| Champ | Source | Notes |
|-------|--------|-------|
| `message_id` | En-tête `Message-ID` | Fallback vers SHA-256 des octets bruts |
| `subject` | En-tête `Subject` | |
| `sender` | Première adresse de l'en-tête `From` | |
| `recipients` | Toutes les adresses de l'en-tête `To` | Séparées par des virgules |
| `body_text` | Première partie `text/plain` | |
| `body_html` | Première partie `text/html` | Fallback : extraction de section brute |
| `snippet` | 120 premiers caractères de body_text ou body_html | |
| `references_header` | En-tête `References` | Pour le threading |
| `attachments` | Parties de pièces jointes MIME | Métadonnées sérialisées en JSON |

### TLS

Toutes les connexions IMAP utilisent TLS via `rustls` avec le bundle de certificats `webpki-roots`. Il n'y a pas d'option pour désactiver TLS ou utiliser STARTTLS -- les connexions sont toujours chiffrées dès le début.

### Étapes suivantes

- [Configuration SMTP](#smtp) -- Configurer l'envoi d'emails
- [Authentification OAuth](#oauth) -- Configurer XOAUTH2 pour Gmail et Outlook
- [Stockage SQLite](/fr/email/storage/) -- Comprendre le schéma de la base de données

---

## Configuration SMTP {#smtp}

Email envoie des emails via SMTP en utilisant le crate `lettre` avec TLS `rustls`. Le pipeline de boîte d'envoi utilise un flux de travail atomique claim-send-finalize pour empêcher les envois dupliqués, avec une nouvelle tentative à backoff exponentiel et des clés d'idempotence déterministes de Message-ID.

### Configuration SMTP de base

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

#### Champs de configuration

| Champ | Type | Requis | Description |
|-------|------|----------|-------------|
| `host` | `String` | Oui | Nom d'hôte du serveur SMTP (ne doit pas être vide) |
| `port` | `u16` | Oui | Port du serveur SMTP (465 pour TLS implicite, 587 pour STARTTLS) |
| `user` | `String` | Oui | Nom d'utilisateur SMTP (généralement l'adresse email) |
| `auth.password` | `Option<String>` | L'un des deux | Mot de passe pour SMTP AUTH PLAIN/LOGIN |
| `auth.oauth_token` | `Option<String>` | L'un des deux | Jeton d'accès OAuth pour XOAUTH2 |

### Paramètres courants des fournisseurs

| Fournisseur | Hôte | Port | Méthode d'auth |
|----------|------|------|-------------|
| Gmail | `smtp.gmail.com` | 465 | Mot de passe d'application ou XOAUTH2 |
| Outlook / Office 365 | `smtp.office365.com` | 587 | XOAUTH2 |
| Yahoo | `smtp.mail.yahoo.com` | 465 | Mot de passe d'application |
| Fastmail | `smtp.fastmail.com` | 465 | Mot de passe d'application |

### Envoyer des emails

#### Envoi de base

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Bonjour".to_string(),
    body_text: "Corps du message ici.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

#### Répondre à un message

```rust
use prx_email::plugin::ReplyEmailRequest;

let response = plugin.reply(ReplyEmailRequest {
    account_id: 1,
    in_reply_to_message_id: "<original-msg-id@example.com>".to_string(),
    body_text: "Merci pour votre message !".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

Les réponses définissent automatiquement :
- L'en-tête `In-Reply-To`
- La chaîne `References` depuis le message parent
- Le destinataire déduit de l'expéditeur du message parent
- Le sujet préfixé par `Re:`

### Pipeline de boîte d'envoi

Le pipeline de boîte d'envoi garantit une livraison fiable des emails via une machine à états atomique :

```mermaid
stateDiagram-v2
    [*] --> pending: send() / reply()
    pending --> sending: claim (atomique)
    sending --> sent: finalize (succès)
    sending --> failed: finalize (erreur)
    failed --> sending: retry (claim)
    failed --> sending: retry_outbox()
    pending --> sending: retry_outbox()
```

#### Règles de la machine à états

| Transition | Condition | Garde |
|-----------|-----------|-------|
| `pending` -> `sending` | `claim_outbox_for_send()` | `status IN ('pending','failed') AND next_attempt_at <= now` |
| `sending` -> `sent` | Fournisseur a accepté | `update_outbox_status_if_current(status='sending')` |
| `sending` -> `failed` | Fournisseur a rejeté ou erreur réseau | `update_outbox_status_if_current(status='sending')` |
| `failed` -> `sending` | `retry_outbox()` | `status IN ('pending','failed') AND next_attempt_at <= now` |

#### Idempotence

Chaque message de boîte d'envoi obtient un Message-ID déterministe :

```
<outbox-{id}-{retries}@email.local>
```

Cela garantit que les nouvelles tentatives se distinguent de l'envoi original, et les fournisseurs qui dédupliquent par Message-ID accepteront chaque nouvelle tentative.

#### Backoff de nouvelle tentative

Les envois échoués utilisent un backoff exponentiel :

```
next_attempt_at = now + base_backoff * 2^retries
```

Avec un backoff de base de 5 secondes :

| Tentative | Backoff |
|-------|---------|
| 1 | 10s |
| 2 | 20s |
| 3 | 40s |
| 4 | 80s |
| 5 | 160s |
| 6 | 320s |
| 7 | 640s |
| 10 | 5 120s (~85 min) |

#### Nouvelle tentative manuelle

```rust
use prx_email::plugin::RetryOutboxRequest;

let response = plugin.retry_outbox(RetryOutboxRequest {
    outbox_id: 42,
    now_ts: now,
    failure_mode: None,
});
```

La nouvelle tentative est rejetée si :
- Le statut de la boîte d'envoi est `sent` ou `sending` (non relançable)
- `next_attempt_at` n'a pas encore été atteint (`retry_not_due`)

### Pièces jointes

#### Envoyer avec une pièce jointe

```rust
use prx_email::plugin::{SendEmailRequest, AttachmentInput};

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Rapport en pièce jointe".to_string(),
    body_text: "Veuillez trouver le rapport en pièce jointe.".to_string(),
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

#### Politique des pièces jointes

`AttachmentPolicy` applique des restrictions de taille et de type MIME :

```rust
use prx_email::plugin::AttachmentPolicy;

let policy = AttachmentPolicy {
    max_size_bytes: 25 * 1024 * 1024,  // 25 MiO
    allowed_content_types: [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "text/plain",
        "application/zip",
    ].into_iter().map(String::from).collect(),
};
```

| Règle | Comportement |
|------|----------|
| Taille dépasse `max_size_bytes` | Rejeté avec `attachment exceeds size limit` |
| Type MIME absent de `allowed_content_types` | Rejeté avec `attachment content type is not allowed` |
| Pièce jointe par chemin sans `attachment_store` | Rejeté avec `attachment store not configured` |
| Chemin échappant la racine de stockage (`../` traversal) | Rejeté avec `attachment path escapes storage root` |

#### Pièces jointes basées sur un chemin

Pour les pièces jointes stockées sur disque, configurez le stockage de pièces jointes :

```rust
use prx_email::plugin::AttachmentStoreConfig;

let store = AttachmentStoreConfig {
    enabled: true,
    dir: "/var/lib/email/attachments".to_string(),
};
```

La résolution des chemins inclut des gardes contre la traversée de répertoire -- tout chemin se résolvant hors de la racine de stockage configurée est rejeté, y compris les échappements basés sur les liens symboliques.

### Format de réponse de l'API

Toutes les opérations d'envoi retournent un `ApiResponse<SendResult>` :

```rust
pub struct SendResult {
    pub outbox_id: i64,
    pub status: String,          // "sent" ou "failed"
    pub retries: i64,
    pub provider_message_id: Option<String>,
    pub next_attempt_at: i64,
}
```

### Étapes suivantes

- [Authentification OAuth](#oauth) -- Configurer XOAUTH2 pour les fournisseurs qui l'exigent
- [Référence de configuration](/fr/email/configuration/) -- Tous les paramètres et variables d'environnement
- [Dépannage](/fr/email/troubleshooting/) -- Problèmes SMTP courants et solutions

---

## Authentification OAuth {#oauth}

Email prend en charge l'authentification OAuth 2.0 via le mécanisme XOAUTH2 pour IMAP et SMTP. Cela est requis pour Outlook/Office 365 et recommandé pour Gmail. Le plugin fournit le suivi de l'expiration des jetons, des fournisseurs de rafraîchissement extensibles et un rechargement à chaud basé sur les variables d'environnement.

### Fonctionnement de XOAUTH2

XOAUTH2 remplace l'authentification traditionnelle par mot de passe avec un jeton d'accès OAuth. Le client envoie une chaîne spécialement formatée lors de l'AUTHENTICATE IMAP ou SMTP AUTH :

```
user=<email>\x01auth=Bearer <access_token>\x01\x01
```

Email gère cela automatiquement lorsque `auth.oauth_token` est défini.

### Configuration OAuth Gmail

#### 1. Créer des identifiants Google Cloud

1. Allez sur [Google Cloud Console](https://console.cloud.google.com/)
2. Créez un projet ou sélectionnez-en un existant
3. Activez l'API Gmail
4. Créez des identifiants OAuth 2.0 (type Application de bureau)
5. Notez l'**ID client** et le **Secret client**

#### 2. Obtenir un jeton d'accès

Utilisez le playground OAuth de Google ou votre propre flux OAuth pour obtenir un jeton d'accès avec les portées suivantes :

- `https://mail.google.com/` (accès IMAP/SMTP complet)

#### 3. Configurer Email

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

### Configuration OAuth Outlook

Email inclut un script de bootstrap pour Outlook/Office 365 OAuth qui gère l'intégralité du flux de code d'autorisation.

#### 1. Enregistrer une application Azure

1. Allez sur [Azure Portal App Registrations](https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)
2. Enregistrez une nouvelle application
3. Définissez un URI de redirection (ex. `http://localhost:53682/callback`)
4. Notez l'**ID d'application (client)** et l'**ID du répertoire (locataire)**
5. Sous Permissions API, ajoutez :
   - `offline_access`
   - `https://outlook.office.com/IMAP.AccessAsUser.All`
   - `https://outlook.office.com/SMTP.Send`

#### 2. Exécuter le script de bootstrap

```bash
cd /path/to/prx_email
chmod +x scripts/outlook_oauth_bootstrap.sh

CLIENT_ID='your-azure-client-id' \
TENANT='your-tenant-id-or-common' \
REDIRECT_URI='http://localhost:53682/callback' \
./scripts/outlook_oauth_bootstrap.sh
```

Le script va :
1. Afficher une URL d'autorisation -- ouvrez-la dans votre navigateur
2. Attendre que vous colliez l'URL de callback ou le code d'autorisation
3. Échanger le code contre des jetons d'accès et de rafraîchissement
4. Sauvegarder les jetons dans `./outlook_oauth.local.env` avec `chmod 600`

#### Options du script

| Flag | Description |
|------|-------------|
| `--output <fichier>` | Chemin de sortie personnalisé (défaut : `./outlook_oauth.local.env`) |
| `--dry-run` | Afficher l'URL d'autorisation et quitter |
| `-h`, `--help` | Afficher les informations d'utilisation |

#### Variables d'environnement

| Variable | Requis | Description |
|----------|----------|-------------|
| `CLIENT_ID` | Oui | ID client de l'application Azure |
| `TENANT` | Oui | ID de locataire, ou `common`/`organizations`/`consumers` |
| `REDIRECT_URI` | Oui | URI de redirection enregistré dans l'application Azure |
| `SCOPE` | Non | Portées personnalisées (défaut : IMAP + SMTP + offline_access) |

::: warning Sécurité
Ne commitez jamais le fichier de jetons généré. Ajoutez `*.local.env` à votre `.gitignore`.
:::

#### 3. Charger les jetons

Après que le script de bootstrap génère les jetons, sourcez le fichier env et configurez Email :

```bash
source ./outlook_oauth.local.env
```

```rust
let auth = AuthConfig {
    password: None,
    oauth_token: Some(std::env::var("OUTLOOK_ACCESS_TOKEN")?),
};
```

### Gestion du cycle de vie des jetons

#### Suivi de l'expiration

Email suit les horodatages d'expiration des jetons OAuth par protocole (IMAP/SMTP) :

```rust
// Définir l'expiration via l'environnement
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800000000");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800000000");
```

Avant chaque opération, le plugin vérifie si le jeton expire dans les 60 secondes. Si c'est le cas, un rafraîchissement est tenté.

#### Fournisseur de rafraîchissement extensible

Implémentez le trait `OAuthRefreshProvider` pour gérer le rafraîchissement automatique des jetons :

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
        // Appelez le point de terminaison de jeton de votre fournisseur OAuth
        // Retournez le nouveau jeton d'accès et l'expiration optionnelle
        Ok(RefreshedOAuthToken {
            token: "new-access-token".to_string(),
            expires_at: Some(now + 3600),
        })
    }
}
```

Attachez le fournisseur lors de la création du plugin :

```rust
let plugin = EmailPlugin::new_with_config(repo, config)
    .with_refresh_provider(Box::new(MyRefreshProvider {
        client_id: "...".to_string(),
        client_secret: "...".to_string(),
        refresh_token: "...".to_string(),
    }));
```

#### Rechargement à chaud depuis l'environnement

Rechargez les jetons OAuth au runtime sans redémarrage :

```rust
// Définir de nouveaux jetons dans l'environnement
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_TOKEN", "new-imap-token");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_TOKEN", "new-smtp-token");
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800003600");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800003600");

// Déclencher le rechargement
plugin.reload_auth_from_env("PRX_EMAIL");
```

La méthode `reload_auth_from_env` lit les variables d'environnement avec le préfixe donné et met à jour les jetons OAuth IMAP/SMTP et les horodatages d'expiration. Lorsqu'un jeton OAuth est chargé, le mot de passe correspondant est effacé pour maintenir l'invariant un-des-deux-auth.

#### Rechargement complet de la configuration

Pour une reconfiguration complète du transport :

```rust
plugin.reload_config(new_transport_config)?;
```

Cela valide la nouvelle configuration et remplace atomiquement toute la configuration du transport.

### Variables d'environnement OAuth

| Variable | Description |
|----------|-------------|
| `{PREFIX}_IMAP_OAUTH_TOKEN` | Jeton d'accès OAuth IMAP |
| `{PREFIX}_SMTP_OAUTH_TOKEN` | Jeton d'accès OAuth SMTP |
| `{PREFIX}_IMAP_OAUTH_EXPIRES_AT` | Expiration du jeton IMAP (secondes Unix) |
| `{PREFIX}_SMTP_OAUTH_EXPIRES_AT` | Expiration du jeton SMTP (secondes Unix) |

Le préfixe est passé à `reload_auth_from_env()`. Pour la configuration Email par défaut, utilisez `PRX_EMAIL` comme préfixe.

### Bonnes pratiques de sécurité

1. **Ne journalisez jamais les jetons.** Email assainit les messages de débogage et redacte les contenus liés à l'autorisation.
2. **Utilisez les jetons de rafraîchissement.** Les jetons d'accès expirent ; implémentez toujours un fournisseur de rafraîchissement pour une utilisation en production.
3. **Stockez les jetons de façon sécurisée.** Utilisez les permissions de fichier (`chmod 600`) et ne commitez jamais les fichiers de jetons dans le contrôle de version.
4. **Faites tourner les jetons régulièrement.** Même avec le rafraîchissement automatique, vérifiez périodiquement que les jetons sont bien renouvelés.

### Étapes suivantes

- [Gestion des comptes](/fr/email/accounts/) -- Gérer les comptes et les flags de fonctionnalité
- [Référence de configuration](/fr/email/configuration/) -- Toutes les variables d'environnement et paramètres
- [Dépannage](/fr/email/troubleshooting/) -- Résolution des erreurs liées à OAuth
