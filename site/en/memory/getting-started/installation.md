---
title: Installation
description: Install Memory from source using Cargo, or build the daemon binary for stdio and HTTP transports.
---
# Installation

Memory is distributed as a Rust workspace. The primary artifact is the `prx-memoryd` daemon binary from the `prx-memory-mcp` crate.

::: tip Recommended
Building from source gives you the latest features and allows you to enable optional backends like LanceDB.
:::

## Prerequisites

| Requirement | Minimum | Notes |
|-------------|---------|-------|
| Rust | stable toolchain | Install via [rustup](https://rustup.rs/) |
| Operating System | Linux, macOS, Windows (WSL2) | Any platform supported by Rust |
| Git | 2.30+ | For cloning the repository |
| Disk Space | 100 MB | Binary + dependencies |
| RAM | 256 MB | More recommended for large memory databases |

## Method 1: Build from Source (Recommended)

Clone the repository and build in release mode:

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build --release -p prx-memory-mcp --bin prx-memoryd
```

The binary is located at `target/release/prx-memoryd`. Copy it to your PATH:

```bash
sudo cp target/release/prx-memoryd /usr/local/bin/prx-memoryd
```

### Build Options

| Feature Flag | Default | Description |
|-------------|---------|-------------|
| `lancedb-backend` | disabled | LanceDB vector storage backend |

To build with LanceDB support:

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

::: warning Build Dependencies
On Debian/Ubuntu you may need:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
On macOS, Xcode Command Line Tools are required:
```bash
xcode-select --install
```
:::

## Method 2: Cargo Install

If you have Rust installed, you can install directly:

```bash
cargo install --git https://github.com/sylvode/memory.git prx-memory-mcp --bin prx-memoryd
```

This compiles from source and places the `prx-memoryd` binary in `~/.cargo/bin/`.

## Method 3: Use as Library

To use Memory crates as dependencies in your own Rust project, add them to your `Cargo.toml`:

```toml
[dependencies]
prx-memory-core = "0.1"
prx-memory-embed = "0.1"
prx-memory-rerank = "0.1"
prx-memory-storage = "0.1"
```

## Verify Installation

After building, verify the binary runs:

```bash
prx-memoryd --help
```

Test a basic stdio session:

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

Test an HTTP session:

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

Check the health endpoint:

```bash
curl -sS http://127.0.0.1:8787/health
```

## Development Setup

For development and testing, use the standard Rust workflow:

```bash
# Format
cargo fmt --all

# Lint
cargo clippy --all-targets --all-features -- -D warnings

# Test
cargo test --all-targets --all-features

# Check (fast feedback)
cargo check --all-targets --all-features
```

## Uninstalling

```bash
# Remove the binary
sudo rm /usr/local/bin/prx-memoryd
# Or if installed via Cargo
cargo uninstall prx-memory-mcp

# Remove data files
rm -rf ./data/memory-db.json
```

## Next Steps

- [Quick Start](#quickstart) -- Get Memory running in 5 minutes
- [Configuration](/en/memory/configuration/) -- All environment variables and profiles
- [MCP Integration](/en/memory/mcp/) -- Connect to your MCP client

---

## Quick Start {#quickstart}

This guide walks you through building Memory, running the daemon, and performing your first store and recall operations.

### 1. Build the Daemon

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build -p prx-memory-mcp --bin prx-memoryd
```

### 2. Start the Server

#### Option A: stdio Transport

For direct MCP client integration:

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

#### Option B: HTTP Transport

For network access with health checks and metrics:

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

Verify the server is running:

```bash
curl -sS http://127.0.0.1:8787/health
```

### 3. Configure Your MCP Client

Add Memory to your MCP client configuration. For example, in Claude Code or Codex:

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
Replace `/path/to/memory` with the actual path where you cloned the repository.
:::

### 4. Store a Memory

Send a `memory_store` tool call through your MCP client or directly via JSON-RPC:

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

### 5. Recall Memories

Retrieve relevant memories using `memory_recall`:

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

The system returns memories ranked by relevance using a combination of lexical matching, importance scoring, and recency.

### 6. Enable Semantic Search (Optional)

For vector-based semantic recall, configure an embedding provider:

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_jina_api_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

With embeddings enabled, recall queries use vector similarity in addition to lexical matching, significantly improving retrieval quality for natural language queries.

### 7. Enable Reranking (Optional)

Add a reranker to further improve retrieval precision:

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

### Available MCP Tools

| Tool | Description |
|------|-------------|
| `memory_store` | Store a new memory entry |
| `memory_recall` | Recall memories by query |
| `memory_update` | Update an existing memory |
| `memory_forget` | Delete a memory entry |
| `memory_export` | Export all memories |
| `memory_import` | Import memories from export |
| `memory_migrate` | Migrate storage format |
| `memory_reembed` | Re-embed memories with new model |
| `memory_compact` | Compact and optimize storage |
| `memory_evolve` | Evolve memory with holdout validation |
| `memory_skill_manifest` | Discover available skills |

### Next Steps

- [Embedding Engine](/en/memory/embedding/) -- Explore embedding providers and batch processing
- [Reranking](/en/memory/embedding/#reranking) -- Configure second-stage reranking
- [Storage Backends](/en/memory/storage/) -- Choose between JSON and SQLite storage
- [Configuration Reference](/en/memory/configuration/) -- All environment variables
