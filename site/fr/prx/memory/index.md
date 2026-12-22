---
title: Systeme de memoire
description: Apercu du systeme de memoire de PRX avec 5 backends de stockage pour le contexte persistant de l'agent.
---
# Systeme de memoire

PRX fournit un systeme de memoire flexible qui permet aux agents de persister et de rappeler le contexte a travers les conversations. Le systeme de memoire prend en charge 5 backends de stockage, chacun optimise pour differents scenarios de deploiement.

## Apercu

Le systeme de memoire remplit trois fonctions principales :

- **Rappel** -- recuperer les interactions passees pertinentes et les faits avant chaque appel LLM
- **Stockage** -- persister les informations importantes extraites des conversations
- **Compactage** -- resumer et comprimer les anciens souvenirs pour tenir dans les limites de contexte

## Backends de stockage

| Backend | Persistance | Recherche | Ideal pour |
|---------|------------|-----------|------------|
| [Markdown](#markdown) | Fichiers | Grep texte integral | CLI mono-utilisateur, memoire sous controle de version |
| [SQLite](#sqlite) | Base locale | FTS5 texte integral | Deploiements locaux, petites equipes |
| [PostgreSQL](#postgres) | Base distante | pg_trgm + FTS | Deploiements serveur multi-utilisateurs |
| [Embeddings](/fr/prx/memory/retrieval#embeddings) | Stockage vectoriel | Similarite semantique | Recuperation de type RAG, grandes bases de connaissances |
| En memoire | Aucune (session uniquement) | Recherche lineaire | Sessions ephemeres, tests |

## Configuration

Selectionnez et configurez le backend de memoire dans `config.toml` :

```toml
[memory]
backend = "sqlite"  # "markdown" | "sqlite" | "postgres" | "embeddings" | "memory"
max_recall_items = 20
recall_relevance_threshold = 0.3

[memory.sqlite]
path = "~/.local/share/prx/memory.db"

[memory.postgres]
url = "postgresql://user:pass@localhost/prx"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768
```

## Cycle de vie de la memoire

1. **Extraction** -- apres chaque tour de conversation, le systeme extrait les faits cles
2. **Deduplication** -- les nouveaux faits sont compares aux memoires existantes
3. **Stockage** -- les faits uniques sont persistes dans le backend configure
4. **Rappel** -- avant chaque appel LLM, les memoires pertinentes sont recuperees
5. **Hygiene** -- une maintenance periodique compacte et elague les entrees obsoletes

## Pages associees

- [Backend Markdown](#markdown)
- [Backend SQLite](#sqlite)
- [Backend PostgreSQL](#postgres)
- [Backend Embeddings](/fr/prx/memory/retrieval#embeddings)
- [Hygiene de la memoire](/fr/prx/memory/retrieval#hygiene)

---

## Markdown Memory Backend {#markdown}

The Markdown backend stocke memories as structured Markdown files on disk. This est le plus simple backend et works well for single-user CLI setups where you want memories to be human-readable et version-controllable.

### Apercu

Les souvenirs sont organises sous forme de fichiers Markdown dans un repertoire configurable. Chaque entree de souvenir est une section within a file, grouped by topic or date. The format is designed to be both machine-parseable and human-readable.

### File Structure

```
~/.local/share/prx/memory/
  ├── facts.md          # Extracted key facts
  ├── preferences.md    # User preferences
  ├── projects/
  │   ├── project-a.md  # Project-specific memories
  │   └── project-b.md
  └── archive/
      └── 2026-02.md    # Archived older memories
```

### Configuration

```toml
[memory]
backend = "markdown"

[memory.markdown]
directory = "~/.local/share/prx/memory"
max_file_size_kb = 512
auto_archive_days = 30
```

### Search

Le backend Markdown utilise une simple recherche grep en texte integral pour le rappel. Bien que moins sophistiquee que la recherche semantique, it is fast and necessite no additional dependencies.

### Limiteations

- Non semantic similarity search
- Linear scan for retrieval (slower with large memory stores)
- Concurrent write access is not safe without file locking

### Voir aussi Pages

- [Memory System Overview](/fr/prx/memory/)
- [SQLite Backend](#sqlite) -- fou plus structured storage
- [Memory Hygiene](/fr/prx/memory/retrieval#hygiene)

---

## SQLite Memory Backend {#sqlite}

The SQLite backend stocke memories in a local SQLite database with FTS5 full-text search indexing. This provides structured storage with fast retrieval tandis que keeping everything local.

### Apercu

SQLite is la valeur par defaut backend memoire for PRX. It offers a good balance of performance, features, and simplicity:

- Full-text search via FTS5 extension
- ACID transactions for reliable writes
- Zero configuration (single file database)
- Efficient for jusqu'a tens of thousands of memory entries

### Schema

The SQLite backend uses les elements suivants core tables:

- `memories` -- stocke individual memory entries with metadata
- `memories_fts` -- FTS5 virtual table for full-text search
- `topics` -- topic categorization for memory organization

### Configuration

```toml
[memory]
backend = "sqlite"

[memory.sqlite]
path = "~/.local/share/prx/memory.db"
journal_mode = "wal"
busy_timeout_ms = 5000
```

### Full-Text Search

The FTS5 index enables ranked full-text search pour tous les memory entries. Queries support:

- Boolean operators (AND, OR, NOT)
- Phrase matching with quotes
- Prefix matching avec unsterisk
- Column-specific search

### Voir aussi Pages

- [Memory System Overview](/fr/prx/memory/)
- [PostgreSQL Backend](#postgres) -- for multi-user deployments
- [Memory Hygiene](/fr/prx/memory/retrieval#hygiene)

---

## PostgreSQL Memory Backend {#postgres}

The PostgreSQL backend stocke memories in a remote PostgreSQL database, enabling shared memory a travers plusieurs users and agent instances. This est le recommande backend for server deployments.

### Apercu

The PostgreSQL backend provides:

- Shared memory a travers plusieurs PRX instances
- Full-text search via `tsvector` and `pg_trgm`
- Row-level security for multi-tenant isolation
- Horizontal scalability for large deployments

### Configuration

```toml
[memory]
backend = "postgres"

[memory.postgres]
url = "postgresql://prx:password@localhost:5432/prx_memory"
max_connections = 5
schema = "memory"
```

### Multi-User Isolation

When multiple users share a PostgreSQL backend memoire, les souvenirs de chaque utilisateur sont isoles par ID utilisateur. Le backend uses parameterized interroge pour tous les operations pour empecher SQL injection.

### Migration

Le backend PostgreSQL inclut des migrations de schema automatiques qui s'executent au demarrage. Non manual migration steps are required.

### Voir aussi Pages

- [Memory System Overview](/fr/prx/memory/)
- [SQLite Backend](#sqlite) -- for local deployments
- [Memory Hygiene](/fr/prx/memory/retrieval#hygiene)

---

## Lucid.so Memory Backend {#lucid}

Le backend Lucid connecte PRX a [Lucid.so](https://lucid.so), un service de memoire alimente par l'IA qui fournit managed storage, semantic search, and automatic memory organization. It serves comme unn alternative vers le local SQLite and PostgreSQL backends for teams that prefer a hosted solution.

### Apercu

Lucid.so is a cloud-hosted memory platform designed for AI agents. It handles:

- Persistent memory storage avec unutomatic deduplication
- Semantic search powered by hosted embedding models
- Automatic topic clustering and memory organization
- Cross-session memory sharing a travers plusieurs agent instances
- Memory lifecycle management with configurable retention policies

Unlike the local backends (SQLite, PostgreSQL), Lucid necessite no database management. Memories are stocke dans Lucid's infrastructure and accessed via their REST API.

### When to Use Lucid

| Scenario | Recommended Backend |
|----------|-------------------|
| Single-user local agent | SQLite |
| Multi-user on-premise deployment | PostgreSQL |
| Cloud-first team, minimal ops overhead | **Lucid** |
| Cross-device memory sharing | **Lucid** |
| Air-gapped or offline environments | SQLite or PostgreSQL |
| Full control over data residency | SQLite or PostgreSQL |

### Prerequis

- A Lucid.so account (sign up at [lucid.so](https://lucid.so))
- An API key depuis le Lucid dashboard
- A espace de travail ID (created automatically a la premiere utilisation, or specify an existing one)

### Quick Setup

#### 1. Obtain API Credentials

1. Sign in vers le [Lucid Dashboard](https://app.lucid.so)
2. Navigate to "Settings" then "API Keys"
3. Create un nouveau API key with "Memory Read/Write" permissions
4. Copy l'API key and your espace de travail ID

#### 2. Configure

```toml
[memory]
backend = "lucid"

[memory.lucid]
api_key = "luc_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
workspace_id = "ws_abc123"
```

#### 3. Verify

```bash
prx doctor memory
```

Cela teste la connectivite avec l'API Lucid et verifie que la cle API dispose des permissions requises.

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `api_key` | `String` | *required* | Lucid.so API key with memory read/write permissions |
| `espace de travail_id` | `String` | *auto-created* | Workspace ID for memory isolation. Omit to auto-create a la premiere utilisation |
| `base_url` | `String` | `"https://api.lucid.so/v1"` | Lucid API base URL. Override for self-hosted or regional endpoints |
| `timeout_secs` | `u64` | `30` | HTTP request timeout in seconds |
| `max_retries` | `u32` | `3` | Maximum retry attempts for transient failures |
| `retry_backoff_ms` | `u64` | `500` | Initial backoff delay between retries (exponential) |
| `batch_size` | `usize` | `50` | Number of memories to send per batch write request |
| `top_k` | `usize` | `10` | Defaut number of results to retour for recall interroge |
| `similarity_threshold` | `f64` | `0.5` | Minimum similarity score (0.0--1.0) for recall results |
| `auto_topics` | `bool` | `true` | Enable Lucid's automatic topic clustering |
| `retention_days` | `u64` | `0` | Auto-delete memories older than N days. 0 = keep forever |

### Fonctionnement

#### Memory Storage

When l'agent stocke a memory, PRX envoie it vers le Lucid API:

1. Le texte et les metadonnees du souvenir sont envoyes dans une requete POST to `/memories`
2. Lucid embeds the text using its hosted embedding model
3. Le souvenir est indexe pour la recherche par mots-cles et semantique
4. If `auto_topics` est active, Lucid assigns topic labels automatically

#### Memory Recall

When l'agent needs context, PRX interroge Lucid:

1. The current conversation context is sent comme un recall query
2. Lucid performs a hybrid search (semantic similarity + keyword matching)
3. Results are ranked by relevance and filtered by `similarity_threshold`
4. Les K meilleurs resultats sont retournes avec leur texte, metadonnees et scores de pertinence

#### Memory Organization

Lucid provides server-side memory management:

- **Deduplication** -- near-duplicate memories are merged automatically
- **Topic clustering** -- memories are grouped into topics without manual categorization
- **Compaction** -- old or low-relevance memories peut etre summarized and consolidated
- **Retention** -- expired memories are purged according to `retention_days`

### Comparison with Local Backends

| Feature | SQLite | PostgreSQL | Lucid |
|---------|--------|-----------|-------|
| Setup complexity | Aucun | Moderate | Minimal (API key) |
| Data residency | Local | Self-hosted | Cloud (Lucid servers) |
| Semantic search | Via embeddings add-on | Via pgvector add-on | Built-in |
| Auto-deduplication | Non | Non | Oui |
| Auto-topic clustering | Non | Non | Oui |
| Cross-device sharing | Non | Oui (network) | Oui (cloud) |
| Offline operation | Oui | Oui | Non |
| Cost | Free | Free (self-hosted) | Free tier + paid plans |
| Scalability | ~100K memories | Millions | Millions (managed) |

### Environment Variables

For CI/CD or containerized deployments, credentials peut etre set via variables d'environnement:

```bash
export PRX_MEMORY_LUCID_API_KEY="luc_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
export PRX_MEMORY_LUCID_WORKSPACE_ID="ws_abc123"
```

Environment variables take precedence over config file values.

### Error Handling

The Lucid backend handles transient errors gracefully:

- **Network failures** -- retried jusqu'a `max_retries` times with exponential backoff
- **Rate limiting** -- 429 responses trigger automatic backoff en utilisant le `Retry-After` header
- **Authenticatien cas d'erreurs** -- logged as errors; l'agent continues without memory plutot que crashing
- **Timeout** -- requests exceeding `timeout_secs` are cancelled and retried

When Lucid is unreachable, PRX degrades gracefully: l'agent opere without memory recall until connectivity is restored. Non memories are lost -- pending writes are queued et flushed when la connexion recovers.

### Limiteations

- Requires internet connectivity; not suitable for air-gapped environments
- Memory data is stored on Lucid's infrastructure; review their data processing agreement for compliance
- The free tier has storage and query limits (check Lucid's pricing page for current details)
- Latency is higher than local backends en raison de network round-trips (typically 50--200ms per query)
- Self-hosted Lucid deployments require un separe license

### Depannage

#### "Authentication failed" error

- Verify l'API key is correct and has not been revoked in the Lucid dashboard
- Ensure l'API key has "Memory Read/Write" permissions
- Verifiez que the `base_url` points vers le correct Lucid endpoint

#### Memory recall retours no results

- Verifiez que memories ont ete stored by checking the Lucid dashboard
- Lower the `similarity_threshold` (e.g., to `0.3`) to see if results are being filtered
- Verifiez que the `espace de travail_id` matches the espace de travail where memories were stored

#### High latency on recall queries

- Reduce `top_k` to retour fewer results per query
- Check your network latency vers le Lucid API endpoint
- Consider using a regional `base_url` if Lucid offers endpoints closer to your deployment

#### Memories are not persisting across sessions

- Confirm that `backend = "lucid"` is set in the `[memory]` section
- Verify the `espace de travail_id` is consistent pour tous les agent instances
- Check PRX logs for write errors that may indicate failed persistence

### Voir aussi Pages

- [Memory System Overview](/fr/prx/memory/)
- [SQLite Backend](#sqlite) -- local single-file alternative
- [PostgreSQL Backend](#postgres) -- self-hosted multi-user alternative
- [Embeddings Backend](/fr/prx/memory/retrieval#embeddings) -- local vector-based semantic memory
- [Memory Hygiene](/fr/prx/memory/retrieval#hygiene) -- compaction and cleanup strategies
