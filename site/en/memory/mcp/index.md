---
title: MCP Integration
description: Memory MCP protocol integration, supported tools, resources, templates, and transport modes.
---
# MCP Integration

Memory is built as a native MCP (Model Context Protocol) server. It exposes memory operations as MCP tools, governance skills as MCP resources, and payload templates for standardized memory interactions.

## Transport Modes

### stdio

The stdio transport communicates over standard input/output, making it ideal for direct integration with MCP clients like Claude Code, Codex, and OpenClaw.

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

### HTTP

The HTTP transport provides a network-accessible server with additional operational endpoints.

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

HTTP-only endpoints:

| Endpoint | Description |
|----------|-------------|
| `GET /health` | Health check |
| `GET /metrics` | Prometheus metrics |
| `GET /metrics/summary` | JSON metrics summary |
| `POST /mcp/session/renew` | Renew streaming session |

## MCP Client Configuration

Add Memory to your MCP client's configuration file:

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
Use absolute paths for both `command` and `PRX_MEMORY_DB` to avoid path resolution issues.
:::

## MCP Tools

Memory exposes the following tools through the MCP `tools/call` interface:

### Core Memory Operations

| Tool | Description |
|------|-------------|
| `memory_store` | Store a new memory entry with text, scope, tags, and metadata |
| `memory_recall` | Recall memories matching a query using lexical, vector, and reranked search |
| `memory_update` | Update an existing memory entry |
| `memory_forget` | Delete a memory entry by ID |

### Bulk Operations

| Tool | Description |
|------|-------------|
| `memory_export` | Export all memories to a portable JSON format |
| `memory_import` | Import memories from an export |
| `memory_migrate` | Migrate between storage backends |
| `memory_reembed` | Re-embed all memories with the current embedding model |
| `memory_compact` | Compact and optimize storage |

### Evolution

| Tool | Description |
|------|-------------|
| `memory_evolve` | Evolve memory using train/holdout acceptance with constraint gating |

### Skill Discovery

| Tool | Description |
|------|-------------|
| `memory_skill_manifest` | Return the skill manifest for governance skills |

## MCP Resources

Memory exposes governance skill packages as MCP resources:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/list", "params": {}}
```

Read a specific resource:

```json
{"jsonrpc": "2.0", "id": 2, "method": "resources/read", "params": {"uri": "prx://skills/governance"}}
```

## Resource Templates

Payload templates help clients construct standardized memory operations:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/templates/list", "params": {}}
```

Use a template to generate a store payload:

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

## Streaming Sessions

The HTTP transport supports Server-Sent Events (SSE) for streaming responses. Sessions have a configurable TTL:

```bash
PRX_MEMORY_STREAM_SESSION_TTL_MS=300000  # 5 minutes
```

Renew a session before it expires:

```bash
curl -X POST "http://127.0.0.1:8787/mcp/session/renew?session=SESSION_ID"
```

## Standardization Profiles

Memory supports two standardization profiles that control how memory entries are tagged and validated:

| Profile | Description |
|---------|-------------|
| `zero-config` | Minimal constraints, accepts any tags and scopes (default) |
| `governed` | Strict tag normalization, ratio bounds, and quality constraints |

```bash
PRX_MEMORY_STANDARD_PROFILE=governed
PRX_MEMORY_DEFAULT_PROJECT_TAG=my-project
PRX_MEMORY_DEFAULT_TOOL_TAG=mcp
PRX_MEMORY_DEFAULT_DOMAIN_TAG=backend
```

## Next Steps

- [Quick Start](/en/memory/getting-started/installation#quickstart) -- First store and recall operations
- [Configuration Reference](/en/memory/configuration/) -- All environment variables
- [Troubleshooting](/en/memory/troubleshooting/) -- Common MCP issues

---

## Rust API Reference {#api}

Memory is organized as a Rust workspace with seven crates. Each crate provides a focused API that can be used independently or composed together.

### Crate Overview

#### prx-memory-core

Core domain primitives for scoring, evolution, and memory entry representation.

```toml
[dependencies]
prx-memory-core = "0.1"
```

Key types:
- Memory entry structs with text, scope, tags, importance, and metadata.
- Scoring primitives for relevance ranking.
- Evolution types for train/holdout acceptance testing.

#### prx-memory-embed

Embedding provider abstraction and adapters.

```toml
[dependencies]
prx-memory-embed = "0.1"
```

Provides an async trait that all embedding providers implement:

```rust
// Conceptual API (simplified)
#[async_trait]
pub trait EmbedProvider: Send + Sync {
    async fn embed(&self, texts: &[&str]) -> Result<Vec<Vec<f32>>, EmbedError>;
}
```

Built-in implementations:
- `OpenAiCompatibleProvider` -- Any OpenAI-compatible embedding API
- `JinaProvider` -- Jina AI embeddings
- `GeminiProvider` -- Google Gemini embeddings

#### prx-memory-rerank

Rerank provider abstraction and adapters.

```toml
[dependencies]
prx-memory-rerank = "0.1"
```

Provides an async trait for reranking:

```rust
// Conceptual API (simplified)
#[async_trait]
pub trait RerankProvider: Send + Sync {
    async fn rerank(
        &self,
        query: &str,
        documents: &[&str],
    ) -> Result<Vec<RerankResult>, RerankError>;
}
```

Built-in implementations:
- `JinaReranker`
- `CohereReranker`
- `PineconeReranker`

#### prx-memory-ai

Unified provider abstraction that composes embedding and reranking.

```toml
[dependencies]
prx-memory-ai = "0.1"
```

This crate provides a single entry point for configuring both embedding and reranking providers from environment variables.

#### prx-memory-skill

Built-in governance skill payloads for MCP resource distribution.

```toml
[dependencies]
prx-memory-skill = "0.1"
```

Provides static skill definitions and payload templates that are discoverable through the MCP resource protocol.

#### prx-memory-storage

Local persistent storage engine.

```toml
[dependencies]
prx-memory-storage = "0.1"

# With LanceDB support
[dependencies]
prx-memory-storage = { version = "0.1", features = ["lancedb-backend"] }
```

Provides storage trait implementations for:
- JSON file-based storage
- SQLite with vector columns
- LanceDB (optional, behind feature flag)

#### prx-memory-mcp

MCP server surface that combines all other crates into a runnable daemon.

```toml
[dependencies]
prx-memory-mcp = "0.1"
```

This crate is typically not used as a library dependency -- it provides the `prx-memoryd` binary.

### Error Handling

All crates use `thiserror` for typed error enums. Errors propagate using the `?` operator and are never converted to panics in production code.

```rust
// Example error pattern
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

### Concurrency

- Synchronous mutexes use `parking_lot::Mutex` (no poisoning).
- Asynchronous mutexes use `tokio::sync::Mutex`.
- `std::sync::Mutex` is banned in production code.
- Shared immutable data uses `Arc<str>` or `Arc<T>`.

### Dependencies

All network requests use `reqwest` with `rustls-tls` (no OpenSSL dependency). Serialization uses `serde` and `serde_json`.

### Next Steps

- [Embedding Models](/en/memory/embedding/#embedding-models) -- Provider-specific configuration
- [Storage Backends](/en/memory/storage/) -- Storage trait implementations
- [Configuration Reference](/en/memory/configuration/) -- Environment variable reference
