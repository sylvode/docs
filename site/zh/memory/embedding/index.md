---
title: 嵌入引擎
description: Memory 嵌入引擎概述、供应商抽象以及语义向量如何驱动记忆检索。
---
# 嵌入引擎

嵌入引擎是 Memory 语义检索能力的基础。它将文本记忆转换为高维向量以捕获语义，实现超越关键词匹配的相似度搜索。

## 工作原理

当启用嵌入功能存储记忆时，Memory：

1. 将记忆文本发送到配置的嵌入供应商。
2. 接收向量表示（通常 768--3072 维）。
3. 将向量与记忆元数据一起存储。
4. 在召回时使用向量进行余弦相似度搜索。

```mermaid
graph LR
    TEXT["记忆文本"] --> PROVIDER["嵌入供应商<br/>Jina | OpenAI | Gemini"]
    PROVIDER --> VECTOR["浮点向量<br/>[0.012, -0.034, ...]"]
    VECTOR --> STORE["向量存储"]
    QUERY["召回查询"] --> QPROVIDER["同一供应商"]
    QPROVIDER --> QVECTOR["查询向量"]
    QVECTOR --> SEARCH["余弦相似度"]
    STORE --> SEARCH
    SEARCH --> RESULTS["排序结果"]
```

## 供应商架构

`prx-memory-embed` crate 定义了所有嵌入后端都实现的供应商 trait。这种设计允许在不更改应用代码的情况下切换供应商。

支持的供应商：

| 供应商 | 环境变量值 | 说明 |
|--------|-----------|------|
| OpenAI 兼容 | `PRX_EMBED_PROVIDER=openai-compatible` | 任何 OpenAI 兼容 API（OpenAI、Azure、本地服务器） |
| Jina | `PRX_EMBED_PROVIDER=jina` | Jina AI 嵌入模型 |
| Gemini | `PRX_EMBED_PROVIDER=gemini` | Google Gemini 嵌入模型 |

## 配置

通过环境变量设置供应商和凭证：

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_api_key
PRX_EMBED_MODEL=jina-embeddings-v3
PRX_EMBED_BASE_URL=https://api.jina.ai  # 可选，用于自定义端点
```

::: tip 供应商备用密钥
如果未设置 `PRX_EMBED_API_KEY`，系统会回退到供应商专用密钥：
- Jina：`JINA_API_KEY`
- Gemini：`GEMINI_API_KEY`
:::

## 何时启用嵌入

| 场景 | 是否需要嵌入？ |
|------|---------------|
| 小型记忆集（<100 条） | 可选——词法搜索可能已足够 |
| 大型记忆集（1000+ 条） | 推荐——向量相似度显著提高召回效果 |
| 自然语言查询 | 推荐——捕获语义含义 |
| 精确标签/作用域过滤 | 不需要——词法搜索即可处理 |
| 跨语言召回 | 推荐——多语言模型跨语言工作 |

## 性能特征

- **延迟：** 每次嵌入调用 50--200ms，取决于供应商和模型。
- **批量模式：** 将多个文本组合在单个 API 调用中以减少往返次数。
- **本地缓存：** 向量存储在本地并被复用；只有新增或更改的记忆需要嵌入调用。
- **100k 基准测试：** 在 100,000 条记忆上进行词法+重要性+时效性召回的 p95 延迟低于 123ms（不含网络调用）。

## 下一步

- [支持的模型](#embedding-models) -- 详细的模型对比
- [批量处理](#batch-processing) -- 高效的批量嵌入
- [重排序](#reranking) -- 第二阶段重排序以提高精度

---

## 支持的嵌入模型 {#embedding-models}

Memory 支持三个嵌入供应商系列。每个供应商通过 `prx-memory-embed` crate 的统一适配器接口连接。

### OpenAI 兼容

任何遵循 OpenAI 嵌入端点格式（`/v1/embeddings`）的 API 都可以使用。包括 OpenAI 本身、Azure OpenAI 和本地推理服务器。

```bash
PRX_EMBED_PROVIDER=openai-compatible
PRX_EMBED_API_KEY=your_openai_key
PRX_EMBED_MODEL=text-embedding-3-small
PRX_EMBED_BASE_URL=https://api.openai.com  # 可选
```

| 模型 | 维度 | 备注 |
|------|-----|------|
| `text-embedding-3-small` | 1536 | 质量和成本的良好平衡 |
| `text-embedding-3-large` | 3072 | 最高质量，成本较高 |
| `text-embedding-ada-002` | 1536 | 旧版模型 |

::: tip 本地推理
对于隐私敏感的部署，将 `PRX_EMBED_BASE_URL` 指向运行开源嵌入模型的本地推理服务器（例如通过 Ollama、vLLM 或 text-embeddings-inference）。
:::

### Jina AI

Jina 提供针对检索任务优化的高质量多语言嵌入模型。

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3
```

| 模型 | 维度 | 备注 |
|------|-----|------|
| `jina-embeddings-v3` | 1024 | 最新多语言模型 |
| `jina-embeddings-v2-base-en` | 768 | 英语优化 |
| `jina-embeddings-v2-base-code` | 768 | 代码优化 |

::: info 备用密钥
如果未设置 `PRX_EMBED_API_KEY`，系统会检查 `JINA_API_KEY` 作为备用。
:::

### Google Gemini

Gemini 嵌入模型通过 Google AI API 提供。

```bash
PRX_EMBED_PROVIDER=gemini
PRX_EMBED_API_KEY=your_gemini_key
PRX_EMBED_MODEL=text-embedding-004
```

| 模型 | 维度 | 备注 |
|------|-----|------|
| `text-embedding-004` | 768 | 当前推荐模型 |
| `embedding-001` | 768 | 旧版模型 |

::: info 备用密钥
如果未设置 `PRX_EMBED_API_KEY`，系统会检查 `GEMINI_API_KEY` 作为备用。
:::

### 选择模型

| 优先级 | 推荐模型 | 供应商 |
|--------|---------|--------|
| 最佳质量 | `text-embedding-3-large` | OpenAI 兼容 |
| 最适合代码 | `jina-embeddings-v2-base-code` | Jina |
| 多语言 | `jina-embeddings-v3` | Jina |
| 隐私/本地部署 | 任何本地模型通过 `openai-compatible` | 自托管 |
| 性价比 | `text-embedding-3-small` | OpenAI 兼容 |

### 切换模型

切换嵌入模型时，现有向量与新模型的向量空间不兼容。使用 `memory_reembed` 工具将所有存储的记忆用新模型重新嵌入：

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
重新嵌入需要对每条存储的记忆进行 API 调用。对于大型数据库，这可能需要较长时间并产生 API 费用。请在低使用率时段计划重新嵌入。
:::

### 下一步

- [批量处理](#batch-processing) -- 高效的批量嵌入
- [重排序模型](#reranking-models) -- 第二阶段重排序模型选项
- [配置参考](/zh/memory/configuration/) -- 所有环境变量

---

## 批量处理 {#batch-processing}

处理大型记忆集时，逐条嵌入效率很低。Memory 支持批量嵌入以减少 API 往返次数并提高吞吐量。

### 批量嵌入的工作原理

批量处理不再为每条记忆单独发起 API 调用，而是将多个文本组合到单个请求中。大多数嵌入供应商支持每次调用 100--2048 条文本的批量大小。

```mermaid
graph LR
    subgraph Individual["逐条处理（慢）"]
        T1["文本 1"] --> API1["API 调用 1"]
        T2["文本 2"] --> API2["API 调用 2"]
        T3["文本 3"] --> API3["API 调用 3"]
    end

    subgraph Batch["批量处理（快）"]
        B1["文本 1"] --> BATCH["单次 API 调用"]
        B2["文本 2"] --> BATCH
        B3["文本 3"] --> BATCH
    end
```

### 使用场景

#### 初始导入

导入大量现有知识时，使用 `memory_import` 加载记忆并触发批量嵌入：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_import",
    "arguments": {
      "data": "... 导出的记忆 JSON ..."
    }
  }
}
```

#### 模型切换后重新嵌入

切换到新的嵌入模型时，`memory_reembed` 工具以批量方式处理所有存储的记忆：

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

#### 存储压缩

`memory_compact` 工具优化存储，并可以为过时或缺失向量的条目触发重新嵌入：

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

### 性能提示

| 提示 | 说明 |
|------|------|
| 使用支持批量的供应商 | Jina 和 OpenAI 兼容端点支持大批量大小 |
| 在低使用率时段调度 | 批量操作与实时查询竞争相同的 API 配额 |
| 通过指标监控 | 使用 `/metrics` 端点跟踪嵌入调用次数和延迟 |
| 选择高效模型 | 较小的模型（768 维）比较大的模型（3072 维）嵌入更快 |

### 速率限制

大多数嵌入供应商实施速率限制。Memory 通过自动退避处理速率限制响应（HTTP 429）。如果遇到持续的速率限制：

- 减少批量大小，每次处理更少的记忆。
- 使用具有更高速率限制的供应商。
- 将批量操作分散在更长的时间窗口内。

::: tip
对于大规模重新嵌入操作，考虑使用本地推理服务器以完全避免速率限制。设置 `PRX_EMBED_PROVIDER=openai-compatible` 并将 `PRX_EMBED_BASE_URL` 指向你的本地服务器。
:::

### 下一步

- [支持的模型](#embedding-models) -- 选择合适的嵌入模型
- [存储后端](/zh/memory/storage/) -- 向量存储的位置
- [配置参考](/zh/memory/configuration/) -- 所有环境变量

---

## 重排序引擎 {#reranking}

重排序是一个可选的第二阶段检索步骤，使用专用的交叉编码器模型对候选结果进行重新排序。虽然基于嵌入的检索速度快，但它基于预计算的向量运作，可能无法捕获细粒度的相关性。重排序对较小的候选集应用更强大的模型，显著提高精度。

### 工作原理

1. **第一阶段（检索）：** 向量相似度搜索返回广泛的候选集（例如，前 50 个）。
2. **第二阶段（重排序）：** 交叉编码器模型对每个候选项与查询进行评分，产生精细排序。
3. **最终结果：** 返回重排序后的 top-k 结果。

```mermaid
graph LR
    QUERY["召回查询"] --> EMBED["嵌入搜索<br/>前 50 个候选"]
    EMBED --> RERANK["重排器<br/>交叉编码器评分"]
    RERANK --> RESULTS["重排序后的 Top-K"]
```

### 为什么重排序很重要

| 指标 | 无重排序 | 有重排序 |
|------|---------|---------|
| 召回覆盖率 | 高（广泛检索） | 相同（不变） |
| Top-5 精度 | 中等 | 显著提升 |
| 延迟 | 较低（~50ms） | 较高（额外 ~150ms） |
| API 成本 | 仅嵌入 | 嵌入 + 重排序 |

重排序在以下场景最有价值：

- 记忆数据库较大（1000+ 条）。
- 查询是模糊的或自然语言形式。
- 结果列表顶部的精度比延迟更重要。

### 支持的供应商

| 供应商 | 配置值 | 说明 |
|--------|-------|------|
| Jina | `PRX_RERANK_PROVIDER=jina` | Jina AI 重排器模型 |
| Cohere | `PRX_RERANK_PROVIDER=cohere` | Cohere 重排 API |
| Pinecone | `PRX_RERANK_PROVIDER=pinecone` | Pinecone 重排服务 |
| Pinecone 兼容 | `PRX_RERANK_PROVIDER=pinecone-compatible` | 自定义 Pinecone 兼容端点 |
| 无 | `PRX_RERANK_PROVIDER=none` | 禁用重排序 |

### 配置

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

::: tip 供应商备用密钥
如果未设置 `PRX_RERANK_API_KEY`，系统会回退到供应商专用密钥：
- Jina：`JINA_API_KEY`
- Cohere：`COHERE_API_KEY`
- Pinecone：`PINECONE_API_KEY`
:::

### 禁用重排序

要在不使用重排序的情况下运行，省略 `PRX_RERANK_PROVIDER` 变量或显式设置：

```bash
PRX_RERANK_PROVIDER=none
```

召回仍然使用词法匹配和向量相似度，不经过重排序阶段。

### 下一步

- [重排序模型](#reranking-models) -- 详细的模型对比
- [嵌入引擎](/zh/memory/embedding/) -- 第一阶段检索
- [配置参考](/zh/memory/configuration/) -- 所有环境变量

---

## 重排序模型 {#reranking-models}

Memory 通过 `prx-memory-rerank` crate 支持多个重排序供应商。每个供应商都实现相同的适配器 trait，允许无缝切换。

### Jina AI

Jina 提供支持多语言的交叉编码器重排序模型。

```bash
PRX_RERANK_PROVIDER=jina
PRX_RERANK_API_KEY=your_jina_key
PRX_RERANK_MODEL=jina-reranker-v2-base-multilingual
```

| 模型 | 备注 |
|------|------|
| `jina-reranker-v2-base-multilingual` | 多语言交叉编码器 |
| `jina-reranker-v1-base-en` | 英语优化 |

::: info
Jina 重排序可以使用与 Jina 嵌入相同的 API 密钥。设置一次 `JINA_API_KEY` 即可覆盖两者。
:::

### Cohere

Cohere 通过其 Rerank API 提供高质量的重排序。

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

| 模型 | 备注 |
|------|------|
| `rerank-v3.5` | 最新模型，最佳质量 |
| `rerank-english-v3.0` | 英语优化 |
| `rerank-multilingual-v3.0` | 多语言支持 |

### Pinecone

Pinecone 作为其推理 API 的一部分提供重排序。

```bash
PRX_RERANK_PROVIDER=pinecone
PRX_RERANK_API_KEY=your_pinecone_key
PRX_RERANK_MODEL=bge-reranker-v2-m3
```

对于自定义 Pinecone 兼容端点：

```bash
PRX_RERANK_PROVIDER=pinecone-compatible
PRX_RERANK_API_KEY=your_key
PRX_RERANK_ENDPOINT=https://your-endpoint.example.com
PRX_RERANK_API_VERSION=2025-01
```

### 选择重排器

| 优先级 | 推荐供应商 | 模型 |
|--------|-----------|------|
| 最佳质量 | Cohere | `rerank-v3.5` |
| 多语言 | Jina | `jina-reranker-v2-base-multilingual` |
| 与 Pinecone 集成 | Pinecone | `bge-reranker-v2-m3` |
| 不需要重排序 | -- | `PRX_RERANK_PROVIDER=none` |

### 组合嵌入和重排序

一个常见的高质量配置是将 Jina 嵌入与 Cohere 重排序配对：

```bash
# 嵌入
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3

# 重排序
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

这种设置利用 Jina 快速的多语言嵌入进行广泛检索，并利用 Cohere 高精度的重排器进行最终排序。

### 下一步

- [嵌入模型](#embedding-models) -- 第一阶段嵌入模型选项
- [配置参考](/zh/memory/configuration/) -- 所有环境变量
