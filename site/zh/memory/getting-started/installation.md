---
title: 安装
description: 通过 Cargo 从源码安装 Memory，或构建用于 stdio 和 HTTP 传输的守护进程二进制文件。
---
# 安装

Memory 以 Rust 工作区形式分发。主要产出物是来自 `prx-memory-mcp` crate 的 `prx-memoryd` 守护进程二进制文件。

::: tip 推荐方式
从源码构建可以获得最新功能，并允许你启用 LanceDB 等可选后端。
:::

## 前置条件

| 需求 | 最低版本 | 备注 |
|------|---------|------|
| Rust | stable 工具链 | 通过 [rustup](https://rustup.rs/) 安装 |
| 操作系统 | Linux、macOS、Windows（WSL2） | 任何 Rust 支持的平台 |
| Git | 2.30+ | 用于克隆仓库 |
| 磁盘空间 | 100 MB | 二进制文件 + 依赖 |
| 内存 | 256 MB | 大型记忆数据库建议更多内存 |

## 方式一：从源码构建（推荐）

克隆仓库并以 release 模式构建：

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build --release -p prx-memory-mcp --bin prx-memoryd
```

二进制文件位于 `target/release/prx-memoryd`。将其复制到 PATH 中：

```bash
sudo cp target/release/prx-memoryd /usr/local/bin/prx-memoryd
```

### 构建选项

| 特性标志 | 默认值 | 说明 |
|---------|-------|------|
| `lancedb-backend` | 禁用 | LanceDB 向量存储后端 |

启用 LanceDB 支持的构建：

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

::: warning 构建依赖
在 Debian/Ubuntu 上可能需要：
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
在 macOS 上需要 Xcode 命令行工具：
```bash
xcode-select --install
```
:::

## 方式二：Cargo 安装

如果已安装 Rust，可以直接安装：

```bash
cargo install --git https://github.com/sylvode/memory.git prx-memory-mcp --bin prx-memoryd
```

这将从源码编译并将 `prx-memoryd` 二进制文件放入 `~/.cargo/bin/`。

## 方式三：作为库使用

要在你自己的 Rust 项目中将 Memory crate 作为依赖使用，在 `Cargo.toml` 中添加：

```toml
[dependencies]
prx-memory-core = "0.1"
prx-memory-embed = "0.1"
prx-memory-rerank = "0.1"
prx-memory-storage = "0.1"
```

## 验证安装

构建完成后，验证二进制文件可以运行：

```bash
prx-memoryd --help
```

测试基本的 stdio 会话：

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

测试 HTTP 会话：

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

检查健康端点：

```bash
curl -sS http://127.0.0.1:8787/health
```

## 开发环境设置

开发和测试使用标准 Rust 工作流：

```bash
# 格式化
cargo fmt --all

# 代码检查
cargo clippy --all-targets --all-features -- -D warnings

# 测试
cargo test --all-targets --all-features

# 快速检查
cargo check --all-targets --all-features
```

## 卸载

```bash
# 删除二进制文件
sudo rm /usr/local/bin/prx-memoryd
# 或如果通过 Cargo 安装
cargo uninstall prx-memory-mcp

# 删除数据文件
rm -rf ./data/memory-db.json
```

## 下一步

- [快速上手](#quickstart) -- 5 分钟内运行 Memory
- [配置参考](/zh/memory/configuration/) -- 所有环境变量和配置文件
- [MCP 集成](/zh/memory/mcp/) -- 连接到你的 MCP 客户端

---

## 快速上手 {#quickstart}

本指南将带你完成构建 Memory、运行守护进程以及执行首次存储和召回操作的全过程。

### 1. 构建守护进程

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build -p prx-memory-mcp --bin prx-memoryd
```

### 2. 启动服务器

#### 选项 A：stdio 传输

用于直接 MCP 客户端集成：

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

#### 选项 B：HTTP 传输

用于带有健康检查和指标的网络访问：

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

验证服务器正在运行：

```bash
curl -sS http://127.0.0.1:8787/health
```

### 3. 配置你的 MCP 客户端

将 Memory 添加到你的 MCP 客户端配置中。例如，在 Claude Code 或 Codex 中：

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
将 `/path/to/memory` 替换为你克隆仓库的实际路径。
:::

### 4. 存储一条记忆

通过 MCP 客户端或直接通过 JSON-RPC 发送 `memory_store` 工具调用：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_store",
    "arguments": {
      "text": "SQL 查询必须使用参数化查询以防止注入攻击",
      "scope": "global",
      "tags": ["security", "sql", "best-practice"]
    }
  }
}
```

### 5. 召回记忆

使用 `memory_recall` 检索相关记忆：

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "memory_recall",
    "arguments": {
      "query": "SQL 安全最佳实践",
      "scope": "global",
      "limit": 5
    }
  }
}
```

系统使用词法匹配、重要性评分和时效性的组合返回按相关性排序的记忆。

### 6. 启用语义搜索（可选）

要使用基于向量的语义召回，配置嵌入供应商：

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_jina_api_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

启用嵌入后，召回查询除了词法匹配外还使用向量相似度，显著提高自然语言查询的检索质量。

### 7. 启用重排序（可选）

添加重排器以进一步提高检索精度：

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

### 可用的 MCP 工具

| 工具 | 说明 |
|------|------|
| `memory_store` | 存储一条新的记忆条目 |
| `memory_recall` | 通过查询召回记忆 |
| `memory_update` | 更新已有的记忆条目 |
| `memory_forget` | 删除一条记忆条目 |
| `memory_export` | 导出所有记忆 |
| `memory_import` | 从导出数据导入记忆 |
| `memory_migrate` | 迁移存储格式 |
| `memory_reembed` | 使用新模型重新嵌入记忆 |
| `memory_compact` | 压缩和优化存储 |
| `memory_evolve` | 通过保留集验证进化记忆 |
| `memory_skill_manifest` | 发现可用的技能 |

### 下一步

- [嵌入引擎](/zh/memory/embedding/) -- 探索嵌入供应商和批量处理
- [重排序](/zh/memory/embedding/#reranking) -- 配置第二阶段重排序
- [存储后端](/zh/memory/storage/) -- 在 JSON 和 SQLite 存储之间选择
- [配置参考](/zh/memory/configuration/) -- 所有环境变量
