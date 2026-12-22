---
title: Embeddings, recherche vectorielle et RAG
---

# Embeddings, recherche vectorielle et RAG

---

## Embeddings Memory Backend {#embeddings}

The embeddings backend stocke memories as vector embeddings, enabling semantic similarity search. This est le plus powerful recall mechanism, allowing agents to find contextually relevant memories even when exact keywords ne faites pas match.

### Apercu

The embeddings backend:

- Converts memory text into dense vector representations
- Stores vectors in a local or remote vector database
- Retrieves memories by cosine similarity vers le current query
- Supports multiple embedding fournisseurs (Ollama, OpenAI, etc.)

### Fonctionnement

1. When a memory is stored, its text est envoye a an embedding model
2. Le resultating vector is stored alongside the original text
3. During recall, the current context is embedded and compared against stored vectors
4. The top-K most similar memories are retournes

### Configuration

```toml
[memory]
backend = "embeddings"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768
top_k = 10
similarity_threshold = 0.5

[memory.embeddings.store]
type = "sqlite-vec"  # or "pgvector"
path = "~/.local/share/prx/embeddings.db"
```

### Supported Embedding Providers

| Provider | Model | Dimensions |
|----------|-------|-----------|
| Ollama | nomic-embed-text | 768 |
| OpenAI | text-embedding-3-small | 1536 |
| OpenAI | text-embedding-3-large | 3072 |

### Voir aussi Pages

- [Memory System Overview](/fr/prx/memory/)
- [SQLite Backend](/fr/prx/memory/#sqlite)
- [Memory Hygiene](#hygiene)

---

## Vector Search & Text Processing

PRX inclut a text processing pipeline that powers semantic memory retrieval. This pipeline handles text chunking, vector embedding, topic extraction, et content filtering -- transforming raw conversation text into searchable, organized memory entries.

### Architecture

The text processing pipeline consists of four stages, each configurable independently:

```
Raw Text
  │
  ▼
┌──────────┐    ┌───────────┐    ┌───────────┐    ┌──────────┐
│ Chunker  │───►│ Embedder  │───►│  Topic    │───►│ Filter   │
│          │    │           │    │ Extractor │    │          │
└──────────┘    └───────────┘    └───────────┘    └──────────┘
  Split text      Vectorize       Classify         Decide if
  into chunks     each chunk      by topic         worth saving
```

### Vector Search

Vector search enables semantic similarity retrieval -- finding memories that are conceptually related vers un query even lorsque le exact words differ.

#### Fonctionnement

1. **Indexing** -- each memory chunk is embedded dans un dense vector (e.g., 768 dimensions)
2. **Storage** -- vectors are stocke dans a vector index (sqlite-vec, pgvector, or in-memory)
3. **Query** -- the search query is embedded en utilisant le same model
4. **Retrieval** -- the index retourne le top-K vectors by cosine similarity
5. **Reranking** -- optionally, results are reranked using a cross-encoder for higher precision

#### Configuration

```toml
[memory.vector]
enabled = true
index_type = "sqlite-vec"       # "sqlite-vec", "pgvector", or "memory"
similarity_metric = "cosine"    # "cosine", "dot_product", or "euclidean"
top_k = 10
similarity_threshold = 0.5
rerank = false
rerank_model = "cross-encoder/ms-marco-MiniLM-L-6-v2"
```

#### Index Types

| Index Type | Storage | Persistence | Best For |
|-----------|---------|-------------|----------|
| `sqlite-vec` | Local file | Oui | Single-user, local deployments |
| `pgvector` | PostgreSQL | Oui | Multi-user, production deployments |
| `memory` | In-process | Non (session only) | Testing and ephemeral sessions |

#### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | Enable or disable vector search |
| `index_type` | `String` | `"sqlite-vec"` | Vector index backend |
| `similarity_metric` | `String` | `"cosine"` | Distance metric for similarity comparison |
| `top_k` | `usize` | `10` | Number of results to retour per query |
| `similarity_threshold` | `f64` | `0.5` | Minimum similarity score (0.0--1.0) to include in results |
| `rerank` | `bool` | `false` | Enable cross-encoder reranking for improved precision |
| `rerank_model` | `String` | `""` | Cross-encoder model name (only used when `rerank = true`) |
| `ef_search` | `usize` | `64` | HNSW search parameter (higher = more accurate, slower) |

### Text Chunking

Before embedding, les textes longs devrez etre decoupes en morceaux plus petits. PRX fournit two chunking strategies: token-aware and semantic.

#### Token-Aware Chunking

Token-aware chunking splits text at token boundaries pour garantir each chunk fits within the embedding model's context window. It respecte word and sentence boundaries pour eviter cutting mid-word.

```toml
[memory.chunker]
strategy = "token"
max_tokens = 512
overlap_tokens = 64
tokenizer = "cl100k_base"     # OpenAI-compatible tokenizer
```

The algorithm:

1. Tokenize l'entree text en utilisant le configured tokenizer
2. Split into chunks of au plus `max_tokens` tokens
3. Each chunk overlaps avec le previous by `overlap_tokens` to preserve context at boundaries
4. Les limites des morceaux sont ajustees pour s'aligner avec les fins de phrases ou de paragraphes lorsque possible

#### Semantic Chunking

Semantic chunking uses embedding similarity to find natural topic boundaries in the text. Instead of splitting at fixed token counts, it detects where the topic shifts.

```toml
[memory.chunker]
strategy = "semantic"
max_tokens = 1024
min_tokens = 64
breakpoint_threshold = 0.3
```

The algorithm:

1. Split the text into sentences
2. Compute embeddings for each sentence
3. Calculate cosine similarity between consecutive sentences
4. When similarity drops below `breakpoint_threshold`, insert a chunk boundary
5. Merge small chunks (below `min_tokens`) avec undjacent chunks

#### Chunking Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `strategy` | `String` | `"token"` | Chunking strategy: `"token"` or `"semantic"` |
| `max_tokens` | `usize` | `512` | Maximum tokens per chunk |
| `overlap_tokens` | `usize` | `64` | Overlap between consecutive chunks (token strategy only) |
| `tokenizer` | `String` | `"cl100k_base"` | Tokenizer name for token counting |
| `min_tokens` | `usize` | `64` | Minimum tokens per chunk (semantic strategy only) |
| `breakpoint_threshold` | `f64` | `0.3` | Similarity drop threshold for topic boundaries (semantic strategy only) |

#### Choosing a Strategy

| Criterion | Token-Aware | Semantic |
|-----------|-------------|----------|
| Speed | Fast (no embedding calls during chunking) | Slower (requires per-sentence embedding) |
| Quality | Good for uniform content | Better for multi-topic documents |
| Predictability | Consistent chunk sizes | Variable chunk sizes |
| Use case | Chat logs, short messages | Long documents, meeting notes |

### Topic Extraction

PRX automatiquement extracts topics depuis la memoire entries to organize them into categories. Topics improve retrieval by enabling filtered search within specific domains.

#### Fonctionnement

1. After chunking, each chunk is analyzed for topic keywords and semantic content
2. The topic extractor assigns one ou plus topic labels depuis un configurable taxonomy
3. Topics sont stockes alongside the memory entry as metadata
4. During recall, interroge can optionally filter by topic to narrow results

#### Configuration

```toml
[memory.topics]
enabled = true
max_topics_per_entry = 3
taxonomy = "auto"               # "auto", "fixed", or "hybrid"
custom_topics = []              # only used when taxonomy = "fixed" or "hybrid"
min_confidence = 0.6
```

#### Taxonomy Modes

| Mode | Description |
|------|-------------|
| `auto` | Topics are generated dynamically depuis le content. New topics are created as needed. |
| `fixed` | Only topics from `custom_topics` are assigned. Content that ne fait pas match any topic is left uncategorized. |
| `hybrid` | Prefers `custom_topics` but creates new topics when content ne fait pas match any existing label. |

#### Topic Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | Enable or disable topic extraction |
| `max_topics_per_entry` | `usize` | `3` | Maximum topic labels per memory entry |
| `taxonomy` | `String` | `"auto"` | Taxonomy mode: `"auto"`, `"fixed"`, or `"hybrid"` |
| `custom_topics` | `[String]` | `[]` | Custom topic labels for fixed/hybrid taxonomies |
| `min_confidence` | `f64` | `0.6` | Minimum confidence score (0.0--1.0) to assign a topic |

### Content Filtering

Nont every message is worth saving to long-term memory. The content filter applies autosave heuristics to decide which content devrait etre persisted et which devrait etre discarded.

#### Autosave Heuristics

The filter evaluates each candidate memory entry against several criteria:

| Heuristic | Description | Weight |
|-----------|-------------|--------|
| **Information density** | Ratio of unique tokens to total tokens. Low-density text (e.g., "ok", "thanks") is filtered out | High |
| **Nonvelty** | Similarity to existing memories. Content too similar to what is already stored is skipped | High |
| **Relevance** | Semantic similarity to l'utilisateur's known interests and active topics | Medium |
| **Actionability** | Presence of action items, decisions, or commitments (e.g., "I will...", "let's do...") | Medium |
| **Recency bias** | Recent context is weighted higher for short-term relevance | Low |

A composite score is computed comme un weighted sum. Entries scoring below the `autosave_threshold` are not persisted.

#### Configuration

```toml
[memory.filter]
enabled = true
autosave_threshold = 0.4
novelty_threshold = 0.85        # skip if >85% similar to existing memory
min_length = 20                 # skip entries shorter than 20 characters
max_length = 10000              # truncate entries longer than 10,000 characters
exclude_patterns = [
    "^(ok|thanks|got it|sure)$",
    "^\\s*$",
]
```

#### Filter Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | Enable or disable content filtering |
| `autosave_threshold` | `f64` | `0.4` | Minimum composite score (0.0--1.0) to persist a memory |
| `novelty_threshold` | `f64` | `0.85` | Maximum similarity to existing memories before deduplication |
| `min_length` | `usize` | `20` | Minimum character length pour un memory entry |
| `max_length` | `usize` | `10000` | Maximum character length (longer entries are tronque) |
| `exclude_patterns` | `[String]` | `[]` | Regex patterns for content that should never be saved |

### Full Pipeline Example

A complete configuration combining all four stages:

```toml
[memory]
backend = "embeddings"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768

[memory.vector]
enabled = true
index_type = "sqlite-vec"
top_k = 10
similarity_threshold = 0.5

[memory.chunker]
strategy = "semantic"
max_tokens = 1024
min_tokens = 64
breakpoint_threshold = 0.3

[memory.topics]
enabled = true
taxonomy = "hybrid"
custom_topics = ["coding", "architecture", "debugging", "planning"]

[memory.filter]
enabled = true
autosave_threshold = 0.4
novelty_threshold = 0.85
```

### Voir aussi Pages

- [Memory System Overview](/fr/prx/memory/)
- [Embeddings Backend](#embeddings) -- embedding fournisseur configuration
- [SQLite Backend](/fr/prx/memory/#sqlite) -- local storage for sqlite-vec index
- [PostgreSQL Backend](/fr/prx/memory/#postgres) -- storage for pgvector index
- [Memory Hygiene](#hygiene) -- compaction and cleanup strategies

---

## Retrieval-Augmented Generation (RAG) {#rag}

PRX implemente Retrieval-Augmented Generation (RAG) to enhance LLM responses with relevant context from la reponse de l'agent memory and knowledge stores. Instead of relying solely on le LLM's parametric knowledge, RAG recupere pertinent documents and injects them dans le prompt -- reducing hallucinations and grounding responses in factual, up-to-date information.

### Apercu

The RAG pipeline runs before every LLM call in la boucle de l'agent:

```
User Message
    │
    ▼
┌──────────────────────────┐
│  1. Query Formulation     │  Extract search terms from the
│                           │  user message + conversation context
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  2. Embedding Generation  │  Convert query to a vector using
│                           │  the configured embedding provider
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  3. Memory Search         │  Search across memory backends:
│                           │  vector similarity + full-text
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  4. Relevance Filtering   │  Score and filter results above
│                           │  the relevance threshold
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  5. Context Injection     │  Format results and inject into
│                           │  the system prompt / context window
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  6. LLM Generation        │  Model generates response with
│                           │  full context available
└──────────────────────────┘
```

### Configuration

Enable RAG in `config.toml`:

```toml
[memory]
backend = "embeddings"  # RAG requires the embeddings backend

[memory.embeddings]
# Embedding provider: "openai" | "ollama" | "local"
provider = "openai"
model = "text-embedding-3-small"
dimensions = 1536

# Vector store backend
vector_store = "sqlite"  # "sqlite" | "postgres" | "qdrant"

[rag]
enabled = true

# Maximum number of retrieved chunks to inject into context.
max_results = 10

# Minimum relevance score (0.0 to 1.0) for a chunk to be included.
relevance_threshold = 0.3

# Maximum total tokens allocated for RAG context.
# Prevents context window overflow.
max_context_tokens = 4000

# Strategy for selecting which chunks to include when
# max_context_tokens would be exceeded.
# "top_k" -- highest relevance scores first
# "mmr" -- maximal marginal relevance (diversity + relevance)
selection_strategy = "top_k"
```

#### Embedding Providers

PRX prend en charge multiple embedding fournisseurs:

| Provider | Model | Dimensions | Nontes |
|----------|-------|------------|-------|
| OpenAI | text-embedding-3-small | 1536 | Best quality/cost ratio |
| OpenAI | text-embedding-3-large | 3072 | Highest quality |
| Ollama | nomic-embed-text | 768 | Local, no API cost |
| Ollama | mxbai-embed-large | 1024 | Local, higher quality |
| Local | fastembed | 384 | Bundled, no network |

Configure the embedding fournisseur:

```toml
# OpenAI embeddings
[memory.embeddings]
provider = "openai"
model = "text-embedding-3-small"
api_key = "${OPENAI_API_KEY}"

# Ollama embeddings (local)
[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
endpoint = "http://localhost:11434"

# Built-in local embeddings (no external service)
[memory.embeddings]
provider = "local"
model = "fastembed"
```

### Chunking Strategies

Avant que les documents puissent etre integres et recherches, ils devrez etre decoupes en morceaux. PRX prend en charge several chunking strategies:

| Strategy | Description | Best For |
|----------|-------------|----------|
| `fixed_size` | Split at fixed token counts with overlap | Uniform documents |
| `sentence` | Split at sentence boundaries | Prose and natural text |
| `paragraph` | Split at paragraph boundaries | Structured documents |
| `semantic` | Split at topic boundaries using embeddings | Long, varied documents |
| `recursive` | Hierarchical splitting (heading > paragraph > sentence) | Markdown/code |

```toml
[rag.chunking]
strategy = "recursive"

# Target chunk size in tokens.
chunk_size = 512

# Overlap between adjacent chunks (prevents losing context at boundaries).
chunk_overlap = 64

# For recursive strategy: separators in priority order.
separators = ["\n## ", "\n### ", "\n\n", "\n", ". "]
```

### Retrieval Pipeline

#### Steps 1-3: Query, Embed, Search

Le module RAG extrait une requete de recherche du dernier message de l'utilisateur (optionnellement reformulee via le LLM with `query_reformulation = true`), converts it vers un vector en utilisant le embedding fournisseur, et recherche pour tous les backend memoires simultaneously -- vector similarity (cosine) et full-text search (FTS5/pg_trgm). Results are merged et deduplicated.

#### Step 4: Relevance Filtering

Chaque resultat recoit un score de pertinence entre 0.0 et 1.0. Les resultats en dessous de `relevance_threshold` sont ecartes. The scoring envisagezs:

- Vector cosine similarity (primary signal)
- Full-text match score (boost factor)
- Recency (newer memories get a slight boost)
- Source priority (core memories ranked higher than conversation)

#### Step 5: Context Injection

Filtered results are formatted with structured XML tags (`<context><memory source="..." relevance="...">`) et injected into le LLM prompt. The total injected context is capped at `max_context_tokens` pour empecher context window overflow.

### Selection Strategies

#### Top-K

La valeur par defaut strategy. Selects the K highest-scoring chunks that fit within `max_context_tokens`. Simple and predictable, but may retour redundant results when multiple chunks cover the same topic.

#### Maximal Marginal Relevance (MMR)

MMR balances relevance with diversity. It iteratively selects chunks that are both relevant vers le query et different depuis unlready-selected chunks:

```toml
[rag]
selection_strategy = "mmr"

# Lambda controls the relevance-diversity tradeoff.
# 1.0 = pure relevance (same as top_k)
# 0.0 = pure diversity
mmr_lambda = 0.7
```

MMR est recommande lorsque le knowledge base contains overlapping or redundant information.

### Indexing Documents

#### Automatic Indexing

Memories stored via the `memory_store` tool sont automatiquement embedded and indexed. Non additional configuration est requis.

#### Manual Document Ingestion

For bulk document ingestion, use le CLI:

```bash
# Index a single file or directory
prx rag index /path/to/document.md
prx rag index /path/to/docs/ --recursive

# Re-index all documents (rebuilds embeddings)
prx rag reindex
```

Formats pris en charge: Markdown (`.md`), plain text (`.txt`), PDF (`.pdf`), HTML (`.html`), and source code (`.rs`, `.py`, `.js`).

### Performance Tuning

| Parameter | Recommendation |
|-----------|----------------|
| `chunk_size` | 256-512 tokens for Q&A, 512-1024 for summarization |
| `chunk_overlap` | 10-20% of chunk_size |
| `max_results` | 5-15 for most cas d'utilisations |
| `relevance_threshold` | 0.3-0.5 (tune based on quality) |

### Securite Nontes

- RAG context is injected into le LLM prompt. Assurez-vous que stored documents ne faites pas contain sensitive data unless l'agent is authorized to access it.
- When `memory.acl_enabled = true`, RAG respecte access control lists. Only memories accessible vers le current principal are retrieved.
- Embedding API calls transmit document content vers le embedding fournisseur. For sensitive data, use a local embedding fournisseur (`ollama` or `local`).

### Voir aussi Pages

- [Memory System](/fr/prx/memory/)
- [Embeddings](#embeddings)
- [Vector Search](#vector-search)
- [SQLite Backend](/fr/prx/memory/#sqlite)
- [PostgreSQL Backend](/fr/prx/memory/#postgres)

---

## Memory Hygiene {#hygiene}

Memory hygiene refers vers le automatic maintenance processes that keep the systeme de memoire healthy, relevant, and within size budgets. PRX runs hygiene tasks periodically to compact, deduplicate, and prune memories.

### Apercu

Without hygiene, memory stocke grow unbounded and recall quality degrades as irrelevant entries dilute search results. The hygiene system addresses this through:

- **Compaction** -- summarize groups of related memories into concise entries
- **Deduplication** -- merge semantically duplicate entries
- **Pruning** -- remove stale or low-relevance memories
- **Archival** -- move old memories to cold storage

### Hygiene Pipeline

```
Trigger (schedule or threshold)
    │
    ▼
┌──────────────┐
│ Deduplication │──── Merge near-duplicates
└──────┬───────┘
       ▼
┌──────────────┐
│  Compaction   │──── Summarize related entries
└──────┬───────┘
       ▼
┌──────────────┐
│   Pruning     │──── Remove stale entries
└──────┬───────┘
       ▼
┌──────────────┐
│   Archival    │──── Move to cold storage
└──────────────┘
```

### Configuration

```toml
[memory.hygiene]
enabled = true
schedule = "daily"  # "hourly" | "daily" | "weekly"
max_entries = 10000
compaction_threshold = 100  # compact when group exceeds this size
prune_after_days = 90
dedup_similarity_threshold = 0.95
```

### Manual Triggers

You can manually trigger hygiene from le CLI:

```bash
prx memory compact
prx memory prune --older-than 90d
prx memory stats
```

### Voir aussi Pages

- [Memory System Overview](/fr/prx/memory/)
- [Self-Evolution L1](/fr/prx/self-evolution/#l1-memory) -- Memory compaction in self-evolution
