---
title: Storage Backends
description: Memory storage backend overview, including JSON file-based storage, SQLite with vector extensions, and optional LanceDB.
---
# Storage Backends

Memory supports multiple storage backends for persisting memories and their vector embeddings. The `prx-memory-storage` crate provides a unified interface that all backends implement.

## Available Backends

| Backend | Config Value | Vector Support | Persistence | Best For |
|---------|-------------|----------------|-------------|----------|
| JSON | `json` | Embedded in entries | File-based | Development, small datasets |
| SQLite | `sqlite` | Built-in vector columns | File-based | Production, medium datasets |
| LanceDB | `lancedb` | Native vector index | Directory-based | Large datasets, fast ANN search |

::: tip Default Backend
The default backend is JSON (`PRX_MEMORY_BACKEND=json`), which requires no additional setup. For production deployments, SQLite is recommended.
:::

## JSON Backend

The simplest backend stores all memories in a single JSON file. It is ideal for development, testing, and small memory sets (under 10,000 entries).

```bash
PRX_MEMORY_BACKEND=json
PRX_MEMORY_DB=./data/memory-db.json
```

**Advantages:**
- Zero setup -- just specify a file path.
- Human-readable -- inspect and edit with any text editor.
- Portable -- copy the file to move your entire memory database.

**Limitations:**
- Entire file is loaded into memory on startup.
- Write operations rewrite the full file.
- No indexed vector search -- brute-force scan for similarity.

## SQLite Backend

SQLite provides ACID transactions, indexed queries, and built-in vector column support for efficient similarity search.

```bash
PRX_MEMORY_BACKEND=sqlite
PRX_MEMORY_DB=./data/memory.db
```

See [SQLite Storage](#sqlite) for detailed configuration.

## LanceDB Backend (Optional)

LanceDB provides native approximate nearest neighbor (ANN) vector search with columnar storage. Enable it with the `lancedb-backend` feature flag:

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

```bash
PRX_MEMORY_BACKEND=lancedb
PRX_MEMORY_DB=./data/lancedb
```

::: warning Feature Flag Required
LanceDB support is not included in the default build. You must enable the `lancedb-backend` feature flag at compile time.
:::

## Choosing a Backend

| Scenario | Recommended Backend |
|----------|-------------------|
| Local development | JSON |
| Production with <100k entries | SQLite |
| Production with >100k entries | LanceDB |
| Need human-readable storage | JSON |
| Need ACID transactions | SQLite |
| Need fast ANN vector search | LanceDB |

## Storage Operations

Memory provides tools for storage maintenance:

| Tool | Description |
|------|-------------|
| `memory_export` | Export all memories to a portable format |
| `memory_import` | Import memories from an export |
| `memory_migrate` | Migrate between storage backends |
| `memory_compact` | Optimize storage and reclaim space |
| `memory_reembed` | Re-embed all memories with a new model |

## Next Steps

- [SQLite Storage](#sqlite) -- SQLite configuration and tuning
- [Vector Search](#vector-search) -- How vector similarity search works
- [Configuration Reference](/en/memory/configuration/) -- All environment variables

---

## SQLite Storage {#sqlite}

The SQLite backend provides a robust, file-based storage engine with ACID transactions, indexed queries, and built-in vector column support. It is the recommended backend for production deployments with up to 100,000 memories.

### Configuration

```bash
PRX_MEMORY_BACKEND=sqlite
PRX_MEMORY_DB=./data/memory.db
```

The database file is created automatically on first run. All tables, indexes, and vector columns are initialized by Memory.

### Schema Overview

The SQLite backend stores memories in a structured schema:

| Column | Type | Description |
|--------|------|-------------|
| `id` | TEXT | Unique memory identifier |
| `text` | TEXT | Memory content |
| `scope` | TEXT | Memory scope (global, project, etc.) |
| `tags` | TEXT | JSON array of tags |
| `importance` | REAL | Importance score (0.0--1.0) |
| `created_at` | TEXT | ISO 8601 timestamp |
| `updated_at` | TEXT | ISO 8601 timestamp |
| `embedding` | BLOB | Vector embedding (if enabled) |
| `metadata` | TEXT | Additional JSON metadata |

### Vector Storage

When embedding is enabled, vector data is stored as BLOB columns in the same table as the memory entry. This co-location simplifies queries and avoids join overhead.

Vector similarity search uses brute-force cosine similarity computation over the stored vectors. For datasets under 100,000 entries, this provides sub-second query times (p95 under 123ms based on benchmarks).

### Maintenance

#### Compaction

Over time, deletions and updates can leave fragmented space. Use `memory_compact` to reclaim space:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_compact",
    "arguments": {}
  }
}
```

#### Backup

The SQLite database file can be backed up by simply copying the file while the server is stopped:

```bash
cp ./data/memory.db ./data/memory.db.backup
```

::: warning
Do not copy the database file while the server is running. SQLite uses write-ahead logging (WAL) and a file copy during writes may produce a corrupt backup. Stop the server first or use the `memory_export` tool for a safe export.
:::

#### Migration from JSON

To migrate from the JSON backend to SQLite:

1. Export your memories using `memory_export`.
2. Change the backend configuration to SQLite.
3. Import the exported data using `memory_import`.

Or use the `memory_migrate` tool for a direct migration.

### Next Steps

- [Vector Search](#vector-search) -- How similarity search works internally
- [Storage Overview](/en/memory/storage/) -- Compare all backends
- [Configuration Reference](/en/memory/configuration/) -- All environment variables

---

## Vector Search {#vector-search}

Vector search is the core mechanism that enables semantic memory retrieval in Memory. Instead of matching keywords, vector search compares the mathematical similarity between query and memory embeddings to find conceptually related results.

### How It Works

1. **Query embedding:** The recall query is sent to the configured embedding provider, producing a vector.
2. **Similarity computation:** The query vector is compared against all stored memory vectors using cosine similarity.
3. **Scoring:** Each memory receives a similarity score between -1.0 and 1.0 (higher is more similar).
4. **Ranking:** Results are sorted by score and combined with other signals (lexical match, importance, recency).

```mermaid
graph TB
    QUERY["Recall Query<br/>'SQL injection prevention'"]
    QEMBED["Query Embedding<br/>[0.12, -0.03, 0.87, ...]"]

    subgraph Storage["Stored Memory Vectors"]
        M1["Memory 1<br/>[0.11, -0.02, 0.85, ...]<br/>similarity: 0.97"]
        M2["Memory 2<br/>[0.45, 0.12, -0.33, ...]<br/>similarity: 0.23"]
        M3["Memory 3<br/>[0.09, -0.05, 0.82, ...]<br/>similarity: 0.94"]
    end

    RESULTS["Ranked Results<br/>1. Memory 1 (0.97)<br/>2. Memory 3 (0.94)<br/>3. Memory 2 (0.23)"]

    QUERY --> QEMBED
    QEMBED --> M1
    QEMBED --> M2
    QEMBED --> M3
    M1 --> RESULTS
    M2 --> RESULTS
    M3 --> RESULTS
```

### Cosine Similarity

Memory uses cosine similarity as the distance metric. Cosine similarity measures the angle between two vectors, ignoring magnitude:

```
similarity(A, B) = (A . B) / (|A| * |B|)
```

| Score | Meaning |
|-------|---------|
| 0.95--1.0 | Near-identical meaning |
| 0.80--0.95 | Highly related |
| 0.60--0.80 | Somewhat related |
| < 0.60 | Likely unrelated |

### Combined Ranking

Vector similarity is one signal in Memory's multi-signal ranking. The final score combines:

| Signal | Weight | Description |
|--------|--------|-------------|
| Vector similarity | High | Semantic relevance from embedding comparison |
| Lexical match | Medium | Keyword overlap between query and memory text |
| Importance score | Medium | User-assigned or system-computed importance |
| Recency | Low | More recent memories get a small boost |

The exact weighting depends on the recall configuration and whether embeddings and reranking are enabled.

### Performance

The 100k-entry benchmark shows:

| Metric | Value |
|--------|-------|
| Dataset size | 100,000 entries |
| p95 latency | 122.683ms |
| Threshold | < 300ms |
| Method | Lexical + importance + recency (without network calls) |

::: info
This benchmark measures the retrieval ranking path only, without network embedding or rerank calls. End-to-end latency depends on provider response times.
:::

### Scaling Considerations

| Dataset Size | Recommended Approach |
|-------------|---------------------|
| < 10,000 | Brute-force cosine similarity (JSON or SQLite backend) |
| 10,000--100,000 | SQLite with in-memory vector scan |
| > 100,000 | LanceDB with ANN indexing |

For datasets exceeding 100,000 entries, enable the LanceDB backend for approximate nearest neighbor (ANN) search, which provides sub-linear query time.

### Next Steps

- [Embedding Engine](/en/memory/embedding/) -- How vectors are generated
- [Reranking](/en/memory/embedding/#reranking) -- Second-stage precision improvement
- [Storage Backends](/en/memory/storage/) -- Choose the right storage backend
