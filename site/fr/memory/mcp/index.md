---
title: Intégration MCP
description: "Intégration du protocole MCP de Memory, outils pris en charge, ressources, modèles et modes de transport."
---
# Intégration MCP

Memory est construit comme un serveur MCP (Model Context Protocol) natif. Il expose les opérations de mémoire comme outils MCP, les compétences de gouvernance comme ressources MCP, et des modèles de payload pour des interactions de mémoire standardisées.

## Modes de transport

### stdio

Le transport stdio communique via l'entrée/sortie standard, le rendant idéal pour une intégration directe avec des clients MCP comme Claude Code, Codex et OpenClaw.

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

### HTTP

Le transport HTTP fournit un serveur accessible réseau avec des points de terminaison opérationnels supplémentaires.

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

Points de terminaison uniquement HTTP :

| Point de terminaison | Description |
|----------|-------------|
| `GET /health` | Vérification de santé |
| `GET /metrics` | Métriques Prometheus |
| `GET /metrics/summary` | Résumé des métriques JSON |
| `POST /mcp/session/renew` | Renouveler la session en streaming |

## Configuration du client MCP

Ajoutez Memory au fichier de configuration de votre client MCP :

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/data/memory-db.json"
      }
    }
  }
}
```

::: tip
Utilisez des chemins absolus pour `command` et `PRX_MEMORY_DB` pour éviter les problèmes de résolution de chemin.
:::

## Outils MCP

Memory expose les outils suivants via l'interface MCP `tools/call` :

### Opérations de mémoire centrales

| Outil | Description |
|------|-------------|
| `memory_store` | Stocker une nouvelle entrée de mémoire avec texte, portée, étiquettes et métadonnées |
| `memory_recall` | Rappeler des mémoires correspondant à une requête en utilisant la recherche lexicale, vectorielle et rerankée |
| `memory_update` | Mettre à jour une entrée de mémoire existante |
| `memory_forget` | Supprimer une entrée de mémoire par ID |

### Opérations en masse

| Outil | Description |
|------|-------------|
| `memory_export` | Exporter toutes les mémoires dans un format JSON portable |
| `memory_import` | Importer des mémoires depuis un export |
| `memory_migrate` | Migrer entre les backends de stockage |
| `memory_reembed` | Ré-embéder toutes les mémoires avec le modèle d'embedding actuel |
| `memory_compact` | Compacter et optimiser le stockage |

### Évolution

| Outil | Description |
|------|-------------|
| `memory_evolve` | Faire évoluer la mémoire en utilisant l'acceptation entraînement/validation avec filtrage par contraintes |

### Découverte de compétences

| Outil | Description |
|------|-------------|
| `memory_skill_manifest` | Retourner le manifeste de compétences pour les compétences de gouvernance |

## Ressources MCP

Memory expose les packages de compétences de gouvernance comme ressources MCP :

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/list", "params": {}}
```

Lire une ressource spécifique :

```json
{"jsonrpc": "2.0", "id": 2, "method": "resources/read", "params": {"uri": "prx://skills/governance"}}
```

## Modèles de ressources

Les modèles de payload aident les clients à construire des opérations de mémoire standardisées :

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/templates/list", "params": {}}
```

Utiliser un modèle pour générer un payload de stockage :

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "resources/read",
  "params": {
    "uri": "prx://templates/memory-store?text=Pitfall:+always+handle+errors&scope=global"
  }
}
```

## Sessions en streaming

Le transport HTTP prend en charge les Server-Sent Events (SSE) pour les réponses en streaming. Les sessions ont un TTL configurable :

```bash
PRX_MEMORY_STREAM_SESSION_TTL_MS=300000  # 5 minutes
```

Renouveler une session avant son expiration :

```bash
curl -X POST "http://127.0.0.1:8787/mcp/session/renew?session=SESSION_ID"
```

## Profils de standardisation

Memory prend en charge deux profils de standardisation qui contrôlent comment les entrées de mémoire sont étiquetées et validées :

| Profil | Description |
|---------|-------------|
| `zero-config` | Contraintes minimales, accepte toutes les étiquettes et portées (défaut) |
| `governed` | Normalisation stricte des étiquettes, limites de ratio et contraintes de qualité |

```bash
PRX_MEMORY_STANDARD_PROFILE=governed
PRX_MEMORY_DEFAULT_PROJECT_TAG=my-project
PRX_MEMORY_DEFAULT_TOOL_TAG=mcp
PRX_MEMORY_DEFAULT_DOMAIN_TAG=backend
```

## Étapes suivantes

- [Démarrage rapide](/fr/memory/getting-started/installation#quickstart) -- Premières opérations de stockage et de rappel
- [Référence de configuration](/fr/memory/configuration/) -- Toutes les variables d'environnement
- [Dépannage](/fr/memory/troubleshooting/) -- Problèmes MCP courants

---

## Référence API Rust {#api}

Memory est organisé comme un workspace Rust avec sept crates. Chaque crate fournit une API ciblée qui peut être utilisée indépendamment ou composée avec les autres.

### Aperçu des crates

#### prx-memory-core

Primitives de domaine centrales pour le scoring, l'évolution et la représentation des entrées de mémoire.

```toml
[dependencies]
prx-memory-core = "0.1"
```

Types clés :
- Structs d'entrée de mémoire avec texte, portée, étiquettes, importance et métadonnées.
- Primitives de scoring pour le classement par pertinence.
- Types d'évolution pour les tests d'acceptation entraînement/validation.

#### prx-memory-embed

Abstraction et adaptateurs du fournisseur d'embedding.

```toml
[dependencies]
prx-memory-embed = "0.1"
```

Fournit un trait async que tous les fournisseurs d'embedding implémentent :

```rust
// API conceptuelle (simplifiée)
#[async_trait]
pub trait EmbedProvider: Send + Sync {
    async fn embed(&self, texts: &[&str]) -> Result<Vec<Vec<f32>>, EmbedError>;
}
```

Implémentations intégrées :
- `OpenAiCompatibleProvider` -- Toute API d'embedding compatible OpenAI
- `JinaProvider` -- Embeddings Jina AI
- `GeminiProvider` -- Embeddings Google Gemini

#### prx-memory-rerank

Abstraction et adaptateurs du fournisseur de reranking.

```toml
[dependencies]
prx-memory-rerank = "0.1"
```

Fournit un trait async pour le reranking :

```rust
// API conceptuelle (simplifiée)
#[async_trait]
pub trait RerankProvider: Send + Sync {
    async fn rerank(
        &self,
        query: &str,
        documents: &[&str],
    ) -> Result<Vec<RerankResult>, RerankError>;
}
```

Implémentations intégrées :
- `JinaReranker`
- `CohereReranker`
- `PineconeReranker`

#### prx-memory-ai

Abstraction de fournisseur unifiée qui compose l'embedding et le reranking.

```toml
[dependencies]
prx-memory-ai = "0.1"
```

Ce crate fournit un point d'entrée unique pour configurer les fournisseurs d'embedding et de reranking à partir des variables d'environnement.

#### prx-memory-skill

Payloads de compétences de gouvernance intégrés pour la distribution de ressources MCP.

```toml
[dependencies]
prx-memory-skill = "0.1"
```

Fournit des définitions de compétences statiques et des modèles de payload découvrables via le protocole de ressources MCP.

#### prx-memory-storage

Moteur de stockage persistant local.

```toml
[dependencies]
prx-memory-storage = "0.1"

# Avec support LanceDB
[dependencies]
prx-memory-storage = { version = "0.1", features = ["lancedb-backend"] }
```

Fournit des implémentations du trait de stockage pour :
- Stockage basé sur fichier JSON
- SQLite avec colonnes vectorielles
- LanceDB (optionnel, derrière un flag de fonctionnalité)

#### prx-memory-mcp

Surface du serveur MCP qui combine tous les autres crates en un démon exécutable.

```toml
[dependencies]
prx-memory-mcp = "0.1"
```

Ce crate n'est généralement pas utilisé comme dépendance bibliothèque -- il fournit le binaire `prx-memoryd`.

### Gestion des erreurs

Tous les crates utilisent `thiserror` pour les enums d'erreurs typées. Les erreurs se propagent avec l'opérateur `?` et ne sont jamais converties en panics dans le code de production.

```rust
// Exemple de pattern d'erreur
use thiserror::Error;

#[derive(Error, Debug)]
pub enum EmbedError {
    #[error("API request failed: {0}")]
    Request(#[from] reqwest::Error),
    #[error("API key not configured")]
    MissingApiKey,
    #[error("Unexpected response: {0}")]
    Response(String),
}
```

### Concurrence

- Les mutex synchrones utilisent `parking_lot::Mutex` (sans empoisonnement).
- Les mutex asynchrones utilisent `tokio::sync::Mutex`.
- `std::sync::Mutex` est interdit dans le code de production.
- Les données immuables partagées utilisent `Arc<str>` ou `Arc<T>`.

### Dépendances

Toutes les requêtes réseau utilisent `reqwest` avec `rustls-tls` (sans dépendance OpenSSL). La sérialisation utilise `serde` et `serde_json`.

### Étapes suivantes

- [Modèles d'embedding](/fr/memory/embedding/#embedding-models) -- Configuration spécifique au fournisseur
- [Backends de stockage](/fr/memory/storage/) -- Implémentations du trait de stockage
- [Référence de configuration](/fr/memory/configuration/) -- Référence des variables d'environnement
