---
title: Embeddings, Vector Search & RAG
---

# Embeddings, Vector Search & RAG

---

## Embeddings Memory Backend {#embeddings}

The embeddings backend stores memories as vector embeddings, enabling semantic similarity search. This is the most powerful recall mechanism, allowing agents to find contextually relevant memories even when exact keywords do not match.

### Overview

The embeddings backend:

- Converts memory text into dense vector representations
- Stores vectors in a local or remote vector database
- Retrieves memories by cosine similarity to the current query
- Supports multiple embedding providers (Ollama, OpenAI, etc.)

### How It Works

1. When a memory is stored, its text is sent to an embedding model
2. The resulting vector is stored alongside the original text
3. During recall, the current context is embedded and compared against stored vectors
4. The top-K most similar memories are returned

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

### Related Pages

- [Memory System Overview](/en/prx/memory/)
- [SQLite Backend](/en/prx/memory/#sqlite)
- [Memory Hygiene](#hygiene)

---

## Vector Search & Text Processing

PRX includes a text processing pipeline that powers semantic memory retrieval. This pipeline handles text chunking, vector embedding, topic extraction, and content filtering -- transforming raw conversation text into searchable, organized memory entries.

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

Vector search enables semantic similarity retrieval -- finding memories that are conceptually related to a query even when the exact words differ.

#### How It Works

1. **Indexing** -- each memory chunk is embedded into a dense vector (e.g., 768 dimensions)
2. **Storage** -- vectors are stored in a vector index (sqlite-vec, pgvector, or in-memory)
3. **Query** -- the search query is embedded using the same model
4. **Retrieval** -- the index returns the top-K vectors by cosine similarity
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
| `sqlite-vec` | Local file | Yes | Single-user, local deployments |
| `pgvector` | PostgreSQL | Yes | Multi-user, production deployments |
| `memory` | In-process | No (session only) | Testing and ephemeral sessions |

#### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | Enable or disable vector search |
| `index_type` | `String` | `"sqlite-vec"` | Vector index backend |
| `similarity_metric` | `String` | `"cosine"` | Distance metric for similarity comparison |
| `top_k` | `usize` | `10` | Number of results to return per query |
| `similarity_threshold` | `f64` | `0.5` | Minimum similarity score (0.0--1.0) to include in results |
| `rerank` | `bool` | `false` | Enable cross-encoder reranking for improved precision |
| `rerank_model` | `String` | `""` | Cross-encoder model name (only used when `rerank = true`) |
| `ef_search` | `usize` | `64` | HNSW search parameter (higher = more accurate, slower) |

### Text Chunking

Before embedding, long text must be split into smaller chunks. PRX provides two chunking strategies: token-aware and semantic.

#### Token-Aware Chunking

Token-aware chunking splits text at token boundaries to ensure each chunk fits within the embedding model's context window. It respects word and sentence boundaries to avoid cutting mid-word.

```toml
[memory.chunker]
strategy = "token"
max_tokens = 512
overlap_tokens = 64
tokenizer = "cl100k_base"     # OpenAI-compatible tokenizer
```

The algorithm:

1. Tokenize the input text using the configured tokenizer
2. Split into chunks of at most `max_tokens` tokens
3. Each chunk overlaps with the previous by `overlap_tokens` to preserve context at boundaries
4. Chunk boundaries are adjusted to align with sentence or paragraph breaks when possible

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
5. Merge small chunks (below `min_tokens`) with adjacent chunks

#### Chunking Configuration Reference

| Field | Type | Default | Description |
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

PRX automatically extracts topics from memory entries to organize them into categories. Topics improve retrieval by enabling filtered search within specific domains.

#### How It Works

1. After chunking, each chunk is analyzed for topic keywords and semantic content
2. The topic extractor assigns one or more topic labels from a configurable taxonomy
3. Topics are stored alongside the memory entry as metadata
4. During recall, queries can optionally filter by topic to narrow results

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
| `auto` | Topics are generated dynamically from the content. New topics are created as needed. |
| `fixed` | Only topics from `custom_topics` are assigned. Content that does not match any topic is left uncategorized. |
| `hybrid` | Prefers `custom_topics` but creates new topics when content does not match any existing label. |

#### Topic Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | Enable or disable topic extraction |
| `max_topics_per_entry` | `usize` | `3` | Maximum topic labels per memory entry |
| `taxonomy` | `String` | `"auto"` | Taxonomy mode: `"auto"`, `"fixed"`, or `"hybrid"` |
| `custom_topics` | `[String]` | `[]` | Custom topic labels for fixed/hybrid taxonomies |
| `min_confidence` | `f64` | `0.6` | Minimum confidence score (0.0--1.0) to assign a topic |

### Content Filtering

Not every message is worth saving to long-term memory. The content filter applies autosave heuristics to decide which content should be persisted and which should be discarded.

#### Autosave Heuristics

The filter evaluates each candidate memory entry against several criteria:

| Heuristic | Description | Weight |
|-----------|-------------|--------|
| **Information density** | Ratio of unique tokens to total tokens. Low-density text (e.g., "ok", "thanks") is filtered out | High |
| **Novelty** | Similarity to existing memories. Content too similar to what is already stored is skipped | High |
| **Relevance** | Semantic similarity to the user's known interests and active topics | Medium |
| **Actionability** | Presence of action items, decisions, or commitments (e.g., "I will...", "let's do...") | Medium |
| **Recency bias** | Recent context is weighted higher for short-term relevance | Low |

A composite score is computed as a weighted sum. Entries scoring below the `autosave_threshold` are not persisted.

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

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | Enable or disable content filtering |
| `autosave_threshold` | `f64` | `0.4` | Minimum composite score (0.0--1.0) to persist a memory |
| `novelty_threshold` | `f64` | `0.85` | Maximum similarity to existing memories before deduplication |
| `min_length` | `usize` | `20` | Minimum character length for a memory entry |
| `max_length` | `usize` | `10000` | Maximum character length (longer entries are truncated) |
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

### Related Pages

- [Memory System Overview](/en/prx/memory/)
- [Embeddings Backend](#embeddings) -- embedding provider configuration
- [SQLite Backend](/en/prx/memory/#sqlite) -- local storage for sqlite-vec index
- [PostgreSQL Backend](/en/prx/memory/#postgres) -- storage for pgvector index
- [Memory Hygiene](#hygiene) -- compaction and cleanup strategies

---

## Retrieval-Augmented Generation (RAG) {#rag}

PRX implements Retrieval-Augmented Generation (RAG) to enhance LLM responses with relevant context from the agent's memory and knowledge stores. Instead of relying solely on the LLM's parametric knowledge, RAG retrieves pertinent documents and injects them into the prompt -- reducing hallucinations and grounding responses in factual, up-to-date information.

### Overview

The RAG pipeline runs before every LLM call in the agent loop:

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

PRX supports multiple embedding providers:

| Provider | Model | Dimensions | Notes |
|----------|-------|------------|-------|
| OpenAI | text-embedding-3-small | 1536 | Best quality/cost ratio |
| OpenAI | text-embedding-3-large | 3072 | Highest quality |
| Ollama | nomic-embed-text | 768 | Local, no API cost |
| Ollama | mxbai-embed-large | 1024 | Local, higher quality |
| Local | fastembed | 384 | Bundled, no network |

Configure the embedding provider:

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

Before documents can be embedded and searched, they must be split into chunks. PRX supports several chunking strategies:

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

The RAG module extracts a search query from the user's latest message (optionally reformulated via LLM with `query_reformulation = true`), converts it to a vector using the embedding provider, and searches across all memory backends simultaneously -- vector similarity (cosine) and full-text search (FTS5/pg_trgm). Results are merged and deduplicated.

#### Step 4: Relevance Filtering

Each result receives a relevance score between 0.0 and 1.0. Results below `relevance_threshold` are discarded. The scoring considers:

- Vector cosine similarity (primary signal)
- Full-text match score (boost factor)
- Recency (newer memories get a slight boost)
- Source priority (core memories ranked higher than conversation)

#### Step 5: Context Injection

Filtered results are formatted with structured XML tags (`<context><memory source="..." relevance="...">`) and injected into the LLM prompt. The total injected context is capped at `max_context_tokens` to prevent context window overflow.

### Selection Strategies

#### Top-K

The default strategy. Selects the K highest-scoring chunks that fit within `max_context_tokens`. Simple and predictable, but may return redundant results when multiple chunks cover the same topic.

#### Maximal Marginal Relevance (MMR)

MMR balances relevance with diversity. It iteratively selects chunks that are both relevant to the query and different from already-selected chunks:

```toml
[rag]
selection_strategy = "mmr"

# Lambda controls the relevance-diversity tradeoff.
# 1.0 = pure relevance (same as top_k)
# 0.0 = pure diversity
mmr_lambda = 0.7
```

MMR is recommended when the knowledge base contains overlapping or redundant information.

### Indexing Documents

#### Automatic Indexing

Memories stored via the `memory_store` tool are automatically embedded and indexed. No additional configuration is required.

#### Manual Document Ingestion

For bulk document ingestion, use the CLI:

```bash
# Index a single file or directory
prx rag index /path/to/document.md
prx rag index /path/to/docs/ --recursive

# Re-index all documents (rebuilds embeddings)
prx rag reindex
```

Supported formats: Markdown (`.md`), plain text (`.txt`), PDF (`.pdf`), HTML (`.html`), and source code (`.rs`, `.py`, `.js`).

### Performance Tuning

| Parameter | Recommendation |
|-----------|----------------|
| `chunk_size` | 256-512 tokens for Q&A, 512-1024 for summarization |
| `chunk_overlap` | 10-20% of chunk_size |
| `max_results` | 5-15 for most use cases |
| `relevance_threshold` | 0.3-0.5 (tune based on quality) |

### Security Notes

- RAG context is injected into the LLM prompt. Ensure that stored documents do not contain sensitive data unless the agent is authorized to access it.
- When `memory.acl_enabled = true`, RAG respects access control lists. Only memories accessible to the current principal are retrieved.
- Embedding API calls transmit document content to the embedding provider. For sensitive data, use a local embedding provider (`ollama` or `local`).

### Related Pages

- [Memory System](/en/prx/memory/)
- [Embeddings](#embeddings)
- [Vector Search](#vector-search)
- [SQLite Backend](/en/prx/memory/#sqlite)
- [PostgreSQL Backend](/en/prx/memory/#postgres)

---

## Memory Hygiene {#hygiene}

Memory hygiene refers to the automatic maintenance processes that keep the memory system healthy, relevant, and within size budgets. PRX runs hygiene tasks periodically to compact, deduplicate, and prune memories.

### Overview

Without hygiene, memory stores grow unbounded and recall quality degrades as irrelevant entries dilute search results. The hygiene system addresses this through:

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

You can manually trigger hygiene from the CLI:

```bash
prx memory compact
prx memory prune --older-than 90d
prx memory stats
```

### Related Pages

- [Memory System Overview](/en/prx/memory/)
- [Self-Evolution L1](/en/prx/self-evolution/#l1-memory) -- Memory compaction in self-evolution
