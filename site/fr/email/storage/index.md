---
title: Stockage SQLite
description: "Schéma de la base de données SQLite de Email, configuration du mode WAL, optimisation des performances, planification de capacité et opérations de maintenance."
---
# Stockage SQLite

Email utilise SQLite comme seul backend de stockage, accessible via le crate `rusqlite` avec la compilation SQLite bundled. La base de données s'exécute en mode WAL avec les clés étrangères activées, fournissant des lectures concurrentes rapides et une isolation d'écriture fiable.

## Configuration de la base de données

### Paramètres par défaut

| Paramètre | Valeur | Description |
|---------|-------|-------------|
| `journal_mode` | WAL | Write-Ahead Logging pour les lectures concurrentes |
| `synchronous` | NORMAL | Durabilité/performance équilibrées |
| `foreign_keys` | ON | Appliquer l'intégrité référentielle |
| `busy_timeout` | 5000ms | Temps d'attente pour la base de données verrouillée |
| `wal_autocheckpoint` | 1000 pages | Seuil de checkpoint WAL automatique |

### Configuration personnalisée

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

### Modes synchrones

| Mode | Durabilité | Performance | Cas d'utilisation |
|------|-----------|-------------|----------|
| `Full` | Maximum | Écritures les plus lentes | Charges de travail financières ou de conformité |
| `Normal` | Bonne (défaut) | Équilibrée | Utilisation générale en production |
| `Off` | Minimale | Écritures les plus rapides | Développement et tests uniquement |

### Base de données en mémoire

Pour les tests, utilisez une base de données en mémoire :

```rust
let store = EmailStore::open_in_memory()?;
store.migrate()?;
```

## Schéma

Le schéma de la base de données est appliqué via des migrations incrémentielles. L'exécution de `store.migrate()` applique toutes les migrations en attente.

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

### Index

| Table | Index | Objectif |
|-------|-------|---------|
| `messages` | `(account_id)` | Filtrer les messages par compte |
| `messages` | `(folder_id)` | Filtrer les messages par dossier |
| `messages` | `(subject)` | Recherche LIKE sur les sujets |
| `messages` | `(account_id, message_id)` | Contrainte unique pour UPSERT |
| `outbox` | `(account_id)` | Filtrer la boîte d'envoi par compte |
| `outbox` | `(status, next_attempt_at)` | Revendiquer les enregistrements éligibles de la boîte d'envoi |
| `sync_state` | `(account_id, folder_id)` | Contrainte unique pour UPSERT |
| `account_feature_flags` | `(account_id)` | Recherches de flags de fonctionnalité |

## Migrations

Les migrations sont intégrées dans le binaire et appliquées dans l'ordre :

| Migration | Description |
|-----------|-------------|
| `0001_init.sql` | Tables comptes, dossiers, messages, sync_state |
| `0002_outbox.sql` | Table boîte d'envoi pour le pipeline d'envoi |
| `0003_rollout.sql` | Flags de fonctionnalité et flags de fonctionnalité par compte |
| `0005_m41.sql` | Raffinements du schéma M4.1 |
| `0006_m42_perf.sql` | Index de performance M4.2 |

Des colonnes supplémentaires (`body_html`, `attachments_json`, `references_header`) sont ajoutées via `ALTER TABLE` si elles ne sont pas présentes.

## Optimisation des performances

### Charges de travail à forte intensité de lecture

Pour les applications qui lisent beaucoup plus qu'elles n'écrivent (clients email typiques) :

```rust
let config = StoreConfig {
    enable_wal: true,              // Lectures concurrentes
    busy_timeout_ms: 10_000,       // Délai plus élevé pour la contention
    wal_autocheckpoint_pages: 2_000, // Checkpoints moins fréquents
    synchronous: SynchronousMode::Normal,
};
```

### Charges de travail à forte intensité d'écriture

Pour les opérations de synchronisation à volume élevé :

```rust
let config = StoreConfig {
    enable_wal: true,
    busy_timeout_ms: 5_000,
    wal_autocheckpoint_pages: 500, // Checkpoints plus fréquents
    synchronous: SynchronousMode::Normal,
};
```

### Analyse du plan de requête

Vérifiez les requêtes lentes avec `EXPLAIN QUERY PLAN` :

```sql
EXPLAIN QUERY PLAN
SELECT * FROM messages
WHERE account_id = 1 AND subject LIKE '%facture%'
ORDER BY received_at DESC LIMIT 50;
```

## Planification de capacité

### Facteurs de croissance

| Table | Modèle de croissance | Stratégie de rétention |
|-------|---------------|-------------------|
| `messages` | Table dominante ; croît à chaque synchronisation | Purger les anciens messages périodiquement |
| `outbox` | Accumule l'historique des envoyés + échoués | Supprimer les anciens enregistrements envoyés |
| Fichier WAL | Pics lors des rafales d'écriture | Checkpoint automatique |

### Seuils de surveillance

- Suivre séparément la taille du fichier DB et la taille du WAL
- Alerter lorsque le WAL reste grand sur plusieurs checkpoints
- Alerter lorsque le backlog d'échecs de la boîte d'envoi dépasse le SLO opérationnel

## Maintenance des données

### Helpers de nettoyage

```rust
// Supprimer les enregistrements de boîte d'envoi envoyés de plus de 30 jours
let cutoff = now - 30 * 86400;
let deleted = repo.delete_sent_outbox_before(cutoff)?;
println!("Supprimé {} anciens enregistrements envoyés", deleted);

// Supprimer les messages de plus de 90 jours
let cutoff = now - 90 * 86400;
let deleted = repo.delete_old_messages_before(cutoff)?;
println!("Supprimé {} anciens messages", deleted);
```

### SQL de maintenance

Vérifier la distribution des statuts de la boîte d'envoi :

```sql
SELECT status, COUNT(*) FROM outbox GROUP BY status;
```

Distribution de l'âge des messages :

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

Checkpoint WAL et compactage :

```sql
PRAGMA wal_checkpoint(TRUNCATE);
VACUUM;
```

::: warning VACUUM
`VACUUM` reconstruit tout le fichier de base de données et nécessite un espace disque libre égal à la taille de la base de données. Exécutez-le dans une fenêtre de maintenance après de grandes suppressions.
:::

## Sécurité SQL

Toutes les requêtes de base de données utilisent des instructions paramétrées pour prévenir l'injection SQL :

```rust
// Sécurisé : requête paramétrée
conn.execute(
    "SELECT * FROM messages WHERE account_id = ?1 AND message_id = ?2",
    params![account_id, message_id],
)?;
```

Les identifiants dynamiques (noms de tables, noms de colonnes) sont validés contre `^[a-zA-Z_][a-zA-Z0-9_]{0,62}$` avant utilisation dans les chaînes SQL.

## Étapes suivantes

- [Référence de configuration](/fr/email/configuration/) -- Tous les paramètres runtime
- [Dépannage](/fr/email/troubleshooting/) -- Problèmes liés à la base de données
- [Configuration IMAP](/fr/email/accounts/#imap) -- Comprendre le flux de données de synchronisation

---

## Plugins WASM {#plugins}

Email inclut un plugin WASM qui compile le client email en WebAssembly pour une exécution en bac à sable dans le runtime PRX. Le plugin utilise WIT (WebAssembly Interface Types) pour définir les interfaces de host-calls, permettant au code hébergé WASM d'invoquer des opérations email comme sync, list, get, search, send et reply.

### Architecture

```
Runtime PRX (Hôte)
  |
  +-- Plugin WASM (email-plugin)
        |
        +-- Host-Calls WIT
        |     email.sync    --> Sync IMAP de l'hôte
        |     email.list    --> Liste de boîte de réception de l'hôte
        |     email.get     --> Obtention de message de l'hôte
        |     email.search  --> Recherche de boîte de réception de l'hôte
        |     email.send    --> Envoi SMTP de l'hôte
        |     email.reply   --> Réponse SMTP de l'hôte
        |
        +-- email.execute   --> Dispatcher
              (transfère aux host-calls ci-dessus)
```

#### Modèle d'exécution

Lorsqu'un plugin WASM appelle `email.execute`, le plugin dispatche l'appel vers la fonction de host-call appropriée. Le runtime hôte gère les opérations IMAP/SMTP réelles, et les résultats sont retournés via l'interface WIT.

### Commutateur de sécurité réseau

L'exécution IMAP/SMTP réelle depuis le contexte WASM est **désactivée par défaut**. Cela empêche les plugins en bac à sable de faire des connexions réseau non intentionnelles.

#### Activer les opérations réseau

Définissez la variable d'environnement avant de démarrer le runtime PRX :

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

#### Comportement lorsque désactivé

| Opération | Comportement |
|-----------|----------|
| `email.sync` | Retourne une erreur `EMAIL_NETWORK_GUARD` |
| `email.send` | Retourne une erreur `EMAIL_NETWORK_GUARD` |
| `email.reply` | Retourne une erreur `EMAIL_NETWORK_GUARD` |
| `email.list` | Fonctionne (lit depuis le SQLite local) |
| `email.get` | Fonctionne (lit depuis le SQLite local) |
| `email.search` | Fonctionne (lit depuis le SQLite local) |

::: tip
Les opérations en lecture seule (list, get, search) fonctionnent toujours car elles interrogent la base de données SQLite locale sans accès réseau. Seules les opérations nécessitant des connexions IMAP/SMTP sont conditionnées.
:::

#### Capacité hôte non disponible

Lorsque le runtime hôte ne fournit pas du tout la capacité email (chemin d'exécution non-WASM), les opérations retournent `EMAIL_HOST_CAPABILITY_UNAVAILABLE`.

### Structure du plugin

```
wasm-plugin/
  Cargo.toml          # Configuration du crate de plugin
  plugin.toml         # Manifeste du plugin
  plugin.wasm         # Binaire WASM pré-compilé
  src/
    lib.rs            # Point d'entrée du plugin et dispatcher
    bindings.rs       # Liaisons générées par WIT
  wit/                # Définitions d'interface WIT
    deps/
      prx-host/       # Interfaces fournies par l'hôte
```

#### Configuration Cargo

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

### Compiler le plugin

#### Prérequis

- Chaîne d'outils Rust
- Cible `wasm32-wasip1`

#### Étapes de compilation

```bash
# Ajouter la cible WASM
rustup target add wasm32-wasip1

# Compiler le plugin
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### Utiliser le script de compilation

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### Interface WIT

Le plugin communique avec l'hôte via des interfaces définies par WIT. Le package `prx:host` fournit les fonctions de host-call suivantes :

#### Host-calls disponibles

| Fonction | Description | Réseau requis |
|----------|-------------|:----------------:|
| `email.sync` | Synchroniser la boîte de réception IMAP pour un compte/dossier | Oui |
| `email.list` | Lister les messages depuis la base de données locale | Non |
| `email.get` | Obtenir un message spécifique par ID | Non |
| `email.search` | Rechercher des messages par requête | Non |
| `email.send` | Envoyer un nouvel email via SMTP | Oui |
| `email.reply` | Répondre à un email existant | Oui |

#### Format requête/réponse

Les host-calls utilisent la sérialisation JSON pour les payloads de requête et de réponse :

```rust
// Exemple : lister les messages
let request = serde_json::json!({
    "account_id": 1,
    "limit": 10
});

let response = host_call("email.list", &request)?;
```

### Flux de travail de développement

#### 1. Modifier le code du plugin

Modifiez `wasm-plugin/src/lib.rs` pour ajouter une logique personnalisée :

```rust
// Ajouter du pré-traitement avant les opérations email
fn before_send(request: &SendRequest) -> Result<(), PluginError> {
    // Validation personnalisée, journalisation ou transformation
    Ok(())
}
```

#### 2. Recompiler

```bash
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### 3. Tester localement

Testez avec le commutateur de sécurité réseau désactivé :

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
# Exécutez votre runtime PRX avec le plugin mis à jour
```

#### 4. Déployer

Copiez le fichier `.wasm` compilé dans le répertoire de plugins de votre runtime PRX.

### Modèle de sécurité

| Contrainte | Application |
|-----------|-------------|
| Accès réseau | Désactivé par défaut ; nécessite `PRX_EMAIL_ENABLE_REAL_NETWORK=1` |
| Accès système de fichiers | Pas d'accès direct au système de fichiers depuis WASM |
| Mémoire | Limitée par les limites de mémoire linéaire WASM |
| Temps d'exécution | Limité par le comptage de carburant |
| Sécurité des jetons | Les jetons OAuth sont gérés par l'hôte, non exposés au WASM |

::: warning
Le plugin WASM n'a pas accès direct aux jetons OAuth ou identifiants. Toute l'authentification est gérée par le runtime hôte. Le plugin ne reçoit que les résultats des opérations, jamais les identifiants bruts.
:::

### Étapes suivantes

- [Installation](/fr/email/getting-started/installation) -- Instructions de compilation pour le plugin WASM
- [Référence de configuration](/fr/email/configuration/) -- Commutateur de sécurité réseau et paramètres runtime
- [Dépannage](/fr/email/troubleshooting/) -- Problèmes liés aux plugins
