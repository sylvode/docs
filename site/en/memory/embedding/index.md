---
title: Embedding Engine
description: Memory embedding engine overview, provider abstraction, and how semantic vectors power memory retrieval.
---
# Embedding Engine

The embedding engine is the foundation of Memory's semantic retrieval capability. It converts text memories into high-dimensional vectors that capture meaning, enabling similarity-based search that goes beyond keyword matching.

## How It Works

When a memory is stored with embedding enabled, Memory:

1. Sends the memory text to the configured embedding provider.
2. Receives a vector representation (typically 768--3072 dimensions).
3. Stores the vector alongside the memory metadata.
4. Uses the vector for cosine similarity search during recall.

```mermaid
graph LR
    TEXT["Memory Text"] --> PROVIDER["Embedding Provider<br/>Jina | OpenAI | Gemini"]
    PROVIDER --> VECTOR["Float Vector<br/>[0.012, -0.034, ...]"]
    VECTOR --> STORE["Vector Storage"]
    QUERY["Recall Query"] --> QPROVIDER["Same Provider"]
    QPROVIDER --> QVECTOR["Query Vector"]
    QVECTOR --> SEARCH["Cosine Similarity"]
    STORE --> SEARCH
    SEARCH --> RESULTS["Ranked Results"]
```

## Provider Architecture

The `prx-memory-embed` crate defines a provider trait that all embedding backends implement. This design allows switching providers without changing application code.

Supported providers:

| Provider | Environment Key | Description |
|----------|----------------|-------------|
| OpenAI-compatible | `PRX_EMBED_PROVIDER=openai-compatible` | Any OpenAI-compatible API (OpenAI, Azure, local servers) |
| Jina | `PRX_EMBED_PROVIDER=jina` | Jina AI embedding models |
| Gemini | `PRX_EMBED_PROVIDER=gemini` | Google Gemini embedding models |

## Configuration

Set the provider and credentials through environment variables:

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_api_key
PRX_EMBED_MODEL=jina-embeddings-v3
PRX_EMBED_BASE_URL=https://api.jina.ai  # optional, for custom endpoints
```

::: tip Provider Fallback Keys
If `PRX_EMBED_API_KEY` is not set, the system falls back to provider-specific keys:
- Jina: `JINA_API_KEY`
- Gemini: `GEMINI_API_KEY`
:::

## When to Enable Embeddings

| Scenario | Embeddings Needed? |
|----------|--------------------|
| Small memory set (<100 entries) | Optional -- lexical search may suffice |
| Large memory set (1000+ entries) | Recommended -- vector similarity greatly improves recall |
| Natural language queries | Recommended -- captures semantic meaning |
| Exact tag/scope filtering | Not required -- lexical search handles this |
| Cross-language recall | Recommended -- multilingual models work across languages |

## Performance Characteristics

- **Latency:** 50--200ms per embedding call depending on provider and model.
- **Batch mode:** Group multiple texts in a single API call to reduce round trips.
- **Local caching:** Vectors are stored locally and reused; only new or changed memories require embedding calls.
- **100k benchmark:** p95 retrieval under 123ms for lexical+importance+recency recall on 100,000 entries (without network calls).

## Next Steps

- [Supported Models](#embedding-models) -- Detailed model comparison
- [Batch Processing](#batch-processing) -- Efficient bulk embedding
- [Reranking](#reranking) -- Second-stage reranking for better precision

---

## Supported Embedding Models {#embedding-models}

Memory supports three embedding provider families. Each provider connects through the `prx-memory-embed` crate's unified adapter interface.

### OpenAI-Compatible

Any API that follows the OpenAI embedding endpoint format (`/v1/embeddings`) can be used. This includes OpenAI itself, Azure OpenAI, and local inference servers.

```bash
PRX_EMBED_PROVIDER=openai-compatible
PRX_EMBED_API_KEY=your_openai_key
PRX_EMBED_MODEL=text-embedding-3-small
PRX_EMBED_BASE_URL=https://api.openai.com  # optional
```

| Model | Dimensions | Notes |
|-------|-----------|-------|
| `text-embedding-3-small` | 1536 | Good balance of quality and cost |
| `text-embedding-3-large` | 3072 | Highest quality, higher cost |
| `text-embedding-ada-002` | 1536 | Legacy model |

::: tip Local Inference
For privacy-sensitive deployments, point `PRX_EMBED_BASE_URL` to a local inference server running an open-source embedding model (e.g., via Ollama, vLLM, or text-embeddings-inference).
:::

### Jina AI

Jina provides high-quality multilingual embedding models optimized for retrieval tasks.

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3
```

| Model | Dimensions | Notes |
|-------|-----------|-------|
| `jina-embeddings-v3` | 1024 | Latest multilingual model |
| `jina-embeddings-v2-base-en` | 768 | English-optimized |
| `jina-embeddings-v2-base-code` | 768 | Code-optimized |

::: info Fallback Key
If `PRX_EMBED_API_KEY` is not set, the system checks `JINA_API_KEY` as a fallback.
:::

### Google Gemini

Gemini embedding models are available through the Google AI API.

```bash
PRX_EMBED_PROVIDER=gemini
PRX_EMBED_API_KEY=your_gemini_key
PRX_EMBED_MODEL=text-embedding-004
```

| Model | Dimensions | Notes |
|-------|-----------|-------|
| `text-embedding-004` | 768 | Current recommended model |
| `embedding-001` | 768 | Legacy model |

::: info Fallback Key
If `PRX_EMBED_API_KEY` is not set, the system checks `GEMINI_API_KEY` as a fallback.
:::

### Choosing a Model

| Priority | Recommended Model | Provider |
|----------|-------------------|----------|
| Best quality | `text-embedding-3-large` | OpenAI-compatible |
| Best for code | `jina-embeddings-v2-base-code` | Jina |
| Multilingual | `jina-embeddings-v3` | Jina |
| Privacy / local | Any local model via `openai-compatible` | Self-hosted |
| Cost-effective | `text-embedding-3-small` | OpenAI-compatible |

### Switching Models

When switching embedding models, existing vectors become incompatible with the new model's vector space. Use the `memory_reembed` tool to re-embed all stored memories with the new model:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

::: warning
Re-embedding requires API calls for every stored memory. For large databases, this may take significant time and incur API costs. Plan re-embedding during low-usage periods.
:::

### Next Steps

- [Batch Processing](#batch-processing) -- Efficient bulk embedding
- [Reranking Models](#reranking-models) -- Second-stage reranking model options
- [Configuration Reference](/en/memory/configuration/) -- All environment variables

---

## Batch Processing {#batch-processing}

When working with large memory sets, embedding one text at a time is inefficient. Memory supports batch embedding to reduce API round trips and improve throughput.

### How Batch Embedding Works

Instead of making individual API calls for each memory, batch processing groups multiple texts into a single request. Most embedding providers support batch sizes of 100--2048 texts per call.

```mermaid
graph LR
    subgraph Individual["Individual (slow)"]
        T1["Text 1"] --> API1["API Call 1"]
        T2["Text 2"] --> API2["API Call 2"]
        T3["Text 3"] --> API3["API Call 3"]
    end

    subgraph Batch["Batch (fast)"]
        B1["Text 1"] --> BATCH["Single API Call"]
        B2["Text 2"] --> BATCH
        B3["Text 3"] --> BATCH
    end
```

### Use Cases

#### Initial Import

When importing a large set of existing knowledge, use `memory_import` to load memories and trigger batch embedding:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_import",
    "arguments": {
      "data": "... exported memory JSON ..."
    }
  }
}
```

#### Re-embedding After Model Change

When switching to a new embedding model, the `memory_reembed` tool processes all stored memories in batches:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

#### Storage Compaction

The `memory_compact` tool optimizes storage and can trigger re-embedding for entries with outdated or missing vectors:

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

### Performance Tips

| Tip | Description |
|-----|-------------|
| Use batch-friendly providers | Jina and OpenAI-compatible endpoints support large batch sizes |
| Schedule during low usage | Batch operations compete for the same API quota as real-time queries |
| Monitor via metrics | Use the `/metrics` endpoint to track embedding call counts and latencies |
| Choose efficient models | Smaller models (768 dimensions) embed faster than larger ones (3072 dimensions) |

### Rate Limiting

Most embedding providers enforce rate limits. Memory handles rate limit responses (HTTP 429) with automatic backoff. If you encounter persistent rate limiting:

- Reduce the batch size by processing fewer memories at a time.
- Use a provider with higher rate limits.
- Spread batch operations over a longer time window.

::: tip
For large-scale re-embedding operations, consider using a local inference server to avoid rate limits entirely. Set `PRX_EMBED_PROVIDER=openai-compatible` and point `PRX_EMBED_BASE_URL` to your local server.
:::

### Next Steps

- [Supported Models](#embedding-models) -- Choose the right embedding model
- [Storage Backends](/en/memory/storage/) -- Where vectors are stored
- [Configuration Reference](/en/memory/configuration/) -- All environment variables

---

## Reranking Engine {#reranking}

Reranking is an optional second-stage retrieval step that reorders candidate results using a dedicated cross-encoder model. While embedding-based retrieval is fast, it operates on pre-computed vectors that may not capture fine-grained relevance. Reranking applies a more powerful model to a smaller candidate set, significantly improving precision.

### How It Works

1. **First stage (retrieval):** Vector similarity search returns a broad set of candidates (e.g., top 50).
2. **Second stage (reranking):** A cross-encoder model scores each candidate against the query, producing a refined ranking.
3. **Final result:** The top-k reranked results are returned to the caller.

```mermaid
graph LR
    QUERY["Recall Query"] --> EMBED["Embedding Search<br/>Top 50 Candidates"]
    EMBED --> RERANK["Reranker<br/>Cross-Encoder Scoring"]
    RERANK --> RESULTS["Reranked Top-K"]
```

### Why Reranking Matters

| Metric | Without Reranking | With Reranking |
|--------|-------------------|----------------|
| Recall coverage | High (broad retrieval) | Same (unchanged) |
| Precision at top-5 | Moderate | Significantly improved |
| Latency | Lower (~50ms) | Higher (~150ms additional) |
| API cost | Embedding only | Embedding + reranking |

Reranking is most valuable when:

- Your memory database is large (1000+ entries).
- Queries are ambiguous or natural language.
- Precision at the top of the result list matters more than latency.

### Supported Providers

| Provider | Config Value | Description |
|----------|-------------|-------------|
| Jina | `PRX_RERANK_PROVIDER=jina` | Jina AI reranker models |
| Cohere | `PRX_RERANK_PROVIDER=cohere` | Cohere rerank API |
| Pinecone | `PRX_RERANK_PROVIDER=pinecone` | Pinecone rerank service |
| Pinecone-compatible | `PRX_RERANK_PROVIDER=pinecone-compatible` | Custom Pinecone-compatible endpoints |
| None | `PRX_RERANK_PROVIDER=none` | Disable reranking |

### Configuration

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

::: tip Provider Fallback Keys
If `PRX_RERANK_API_KEY` is not set, the system falls back to provider-specific keys:
- Jina: `JINA_API_KEY`
- Cohere: `COHERE_API_KEY`
- Pinecone: `PINECONE_API_KEY`
:::

### Disabling Reranking

To run without reranking, either omit the `PRX_RERANK_PROVIDER` variable or set it explicitly:

```bash
PRX_RERANK_PROVIDER=none
```

Recall still functions using lexical matching and vector similarity without the reranking stage.

### Next Steps

- [Reranking Models](#reranking-models) -- Detailed model comparison
- [Embedding Engine](/en/memory/embedding/) -- First-stage retrieval
- [Configuration Reference](/en/memory/configuration/) -- All environment variables

---

## Reranking Models {#reranking-models}

Memory supports multiple reranking providers through the `prx-memory-rerank` crate. Each provider implements the same adapter trait, allowing seamless switching.

### Jina AI

Jina offers cross-encoder reranking models with multilingual support.

```bash
PRX_RERANK_PROVIDER=jina
PRX_RERANK_API_KEY=your_jina_key
PRX_RERANK_MODEL=jina-reranker-v2-base-multilingual
```

| Model | Notes |
|-------|-------|
| `jina-reranker-v2-base-multilingual` | Multilingual cross-encoder |
| `jina-reranker-v1-base-en` | English-optimized |

::: info
Jina reranking can use the same API key as Jina embedding. Set `JINA_API_KEY` once to cover both.
:::

### Cohere

Cohere provides high-quality reranking through their Rerank API.

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

| Model | Notes |
|-------|-------|
| `rerank-v3.5` | Latest model, best quality |
| `rerank-english-v3.0` | English-optimized |
| `rerank-multilingual-v3.0` | Multilingual support |

### Pinecone

Pinecone offers reranking as part of their inference API.

```bash
PRX_RERANK_PROVIDER=pinecone
PRX_RERANK_API_KEY=your_pinecone_key
PRX_RERANK_MODEL=bge-reranker-v2-m3
```

For custom Pinecone-compatible endpoints:

```bash
PRX_RERANK_PROVIDER=pinecone-compatible
PRX_RERANK_API_KEY=your_key
PRX_RERANK_ENDPOINT=https://your-endpoint.example.com
PRX_RERANK_API_VERSION=2025-01
```

### Choosing a Reranker

| Priority | Recommended Provider | Model |
|----------|---------------------|-------|
| Best quality | Cohere | `rerank-v3.5` |
| Multilingual | Jina | `jina-reranker-v2-base-multilingual` |
| Integrated with Pinecone | Pinecone | `bge-reranker-v2-m3` |
| No reranking needed | -- | `PRX_RERANK_PROVIDER=none` |

### Combining Embedding and Reranking

A common high-quality configuration pairs Jina embeddings with Cohere reranking:

```bash
# Embedding
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3

# Reranking
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

This setup leverages Jina's fast multilingual embeddings for broad retrieval and Cohere's high-precision reranker for final ordering.

### Next Steps

- [Embedding Models](#embedding-models) -- First-stage embedding model options
- [Configuration Reference](/en/memory/configuration/) -- All environment variables
