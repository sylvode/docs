---
title: Installation
description: "Installer Memory depuis les sources avec Cargo, ou compiler le binaire démon pour les transports stdio et HTTP."
---
# Installation

Memory est distribué comme un workspace Rust. L'artefact principal est le binaire démon `prx-memoryd` du crate `prx-memory-mcp`.

::: tip Recommandé
Compiler depuis les sources vous donne les dernières fonctionnalités et vous permet d'activer des backends optionnels comme LanceDB.
:::

## Prérequis

| Exigence | Minimum | Notes |
|-------------|---------|-------|
| Rust | chaîne d'outils stable | Installez via [rustup](https://rustup.rs/) |
| Système d'exploitation | Linux, macOS, Windows (WSL2) | Toute plateforme supportée par Rust |
| Git | 2.30+ | Pour cloner le dépôt |
| Espace disque | 100 Mo | Binaire + dépendances |
| RAM | 256 Mo | Plus recommandé pour les grandes bases de mémoire |

## Méthode 1 : Compiler depuis les sources (recommandée)

Clonez le dépôt et compilez en mode release :

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build --release -p prx-memory-mcp --bin prx-memoryd
```

Le binaire se trouve à `target/release/prx-memoryd`. Copiez-le dans votre PATH :

```bash
sudo cp target/release/prx-memoryd /usr/local/bin/prx-memoryd
```

### Options de compilation

| Flag de fonctionnalité | Défaut | Description |
|-------------|---------|-------------|
| `lancedb-backend` | désactivé | Backend de stockage vectoriel LanceDB |

Pour compiler avec le support LanceDB :

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

::: warning Dépendances de compilation
Sur Debian/Ubuntu, vous pouvez avoir besoin de :
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
Sur macOS, les Xcode Command Line Tools sont requis :
```bash
xcode-select --install
```
:::

## Méthode 2 : Installation via Cargo

Si Rust est installé, vous pouvez installer directement :

```bash
cargo install --git https://github.com/sylvode/memory.git prx-memory-mcp --bin prx-memoryd
```

Cela compile depuis les sources et place le binaire `prx-memoryd` dans `~/.cargo/bin/`.

## Méthode 3 : Utilisation comme bibliothèque

Pour utiliser les crates Memory comme dépendances dans votre propre projet Rust, ajoutez-les à votre `Cargo.toml` :

```toml
[dependencies]
prx-memory-core = "0.1"
prx-memory-embed = "0.1"
prx-memory-rerank = "0.1"
prx-memory-storage = "0.1"
```

## Vérifier l'installation

Après la compilation, vérifiez que le binaire fonctionne :

```bash
prx-memoryd --help
```

Testez une session stdio de base :

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

Testez une session HTTP :

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

Vérifiez le point de terminaison de santé :

```bash
curl -sS http://127.0.0.1:8787/health
```

## Configuration pour le développement

Pour le développement et les tests, utilisez le flux de travail Rust standard :

```bash
# Formater
cargo fmt --all

# Linter
cargo clippy --all-targets --all-features -- -D warnings

# Tester
cargo test --all-targets --all-features

# Vérifier (retour rapide)
cargo check --all-targets --all-features
```

## Désinstallation

```bash
# Supprimer le binaire
sudo rm /usr/local/bin/prx-memoryd
# Ou si installé via Cargo
cargo uninstall prx-memory-mcp

# Supprimer les fichiers de données
rm -rf ./data/memory-db.json
```

## Étapes suivantes

- [Démarrage rapide](#quickstart) -- Mettre Memory en route en 5 minutes
- [Configuration](/fr/memory/configuration/) -- Toutes les variables d'environnement et profils
- [Intégration MCP](/fr/memory/mcp/) -- Connecter à votre client MCP

---

## Démarrage rapide {#quickstart}

Ce guide vous accompagne dans la compilation de Memory, l'exécution du démon et la réalisation de vos premières opérations de stockage et de rappel.

### 1. Compiler le démon

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build -p prx-memory-mcp --bin prx-memoryd
```

### 2. Démarrer le serveur

#### Option A : Transport stdio

Pour une intégration directe avec un client MCP :

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

#### Option B : Transport HTTP

Pour un accès réseau avec vérifications de santé et métriques :

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

Vérifiez que le serveur est en cours d'exécution :

```bash
curl -sS http://127.0.0.1:8787/health
```

### 3. Configurer votre client MCP

Ajoutez Memory à la configuration de votre client MCP. Par exemple, dans Claude Code ou Codex :

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/memory/target/release/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/memory/data/memory-db.json"
      }
    }
  }
}
```

::: tip
Remplacez `/path/to/memory` par le chemin réel où vous avez cloné le dépôt.
:::

### 4. Stocker une mémoire

Envoyez un appel d'outil `memory_store` via votre client MCP ou directement via JSON-RPC :

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_store",
    "arguments": {
      "text": "Always use parameterized queries for SQL to prevent injection attacks",
      "scope": "global",
      "tags": ["security", "sql", "best-practice"]
    }
  }
}
```

### 5. Rappeler des mémoires

Récupérez les mémoires pertinentes avec `memory_recall` :

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "memory_recall",
    "arguments": {
      "query": "SQL security best practices",
      "scope": "global",
      "limit": 5
    }
  }
}
```

Le système retourne les mémoires classées par pertinence en combinant la correspondance lexicale, le scoring d'importance et la récence.

### 6. Activer la recherche sémantique (optionnel)

Pour le rappel sémantique basé sur les vecteurs, configurez un fournisseur d'embedding :

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_jina_api_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

Avec les embeddings activés, les requêtes de rappel utilisent la similarité vectorielle en plus de la correspondance lexicale, améliorant significativement la qualité de récupération pour les requêtes en langage naturel.

### 7. Activer le reranking (optionnel)

Ajoutez un rerankeur pour améliorer davantage la précision de récupération :

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_embed_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_RERANK_PROVIDER=cohere \
PRX_RERANK_API_KEY=your_cohere_key \
PRX_RERANK_MODEL=rerank-v3.5 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

### Outils MCP disponibles

| Outil | Description |
|------|-------------|
| `memory_store` | Stocker une nouvelle entrée de mémoire |
| `memory_recall` | Rappeler des mémoires par requête |
| `memory_update` | Mettre à jour une entrée de mémoire existante |
| `memory_forget` | Supprimer une entrée de mémoire |
| `memory_export` | Exporter toutes les mémoires |
| `memory_import` | Importer des mémoires depuis un export |
| `memory_migrate` | Migrer le format de stockage |
| `memory_reembed` | Ré-embéder les mémoires avec un nouveau modèle |
| `memory_compact` | Compacter et optimiser le stockage |
| `memory_evolve` | Faire évoluer la mémoire avec validation par validation croisée |
| `memory_skill_manifest` | Découvrir les compétences disponibles |

### Étapes suivantes

- [Moteur d'embedding](/fr/memory/embedding/) -- Explorer les fournisseurs d'embedding et le traitement par lots
- [Reranking](/fr/memory/embedding/#reranking) -- Configurer le reranking en deuxième étape
- [Backends de stockage](/fr/memory/storage/) -- Choisir entre le stockage JSON et SQLite
- [Référence de configuration](/fr/memory/configuration/) -- Toutes les variables d'environnement
