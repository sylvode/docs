---
title: 嵌入、向量检索与 RAG
---

# 嵌入、向量检索与 RAG

---

## 向量嵌入记忆后端 {#embeddings}

向量嵌入后端将记忆存储为向量嵌入，实现语义相似度搜索。这是最强大的回忆机制，即使精确关键词不匹配，Agent 也能找到上下文相关的记忆。

### 概述

向量嵌入后端的工作方式：

- 将记忆文本转换为稠密向量表示
- 在本地或远程向量数据库中存储向量
- 通过与当前查询的余弦相似度检索记忆
- 支持多种嵌入提供商（Ollama、OpenAI 等）

### 工作原理

1. 存储记忆时，文本被发送到嵌入模型
2. 生成的向量与原始文本一起存储
3. 回忆时，当前上下文被嵌入并与存储的向量比较
4. 返回相似度最高的 Top-K 条记忆

### 配置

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
type = "sqlite-vec"  # 或 "pgvector"
path = "~/.local/share/prx/embeddings.db"
```

### 支持的嵌入提供商

| 提供商 | 模型 | 维度 |
|--------|------|------|
| Ollama | nomic-embed-text | 768 |
| OpenAI | text-embedding-3-small | 1536 |
| OpenAI | text-embedding-3-large | 3072 |

### 相关页面

- [记忆系统概览](/zh/prx/memory/)
- [SQLite 后端](/zh/prx/memory/#sqlite)
- [记忆维护](#hygiene)

---

## 向量搜索与文本处理 {#vector-search}

PRX 记忆系统使用基于 Embedding 的向量搜索实现语义检索，并配合智能文本处理流水线完成分块、主题提取和内容过滤。本页描述这些子系统的技术细节。

### 概述

向量搜索与文本处理由四个核心模块组成：

- **Embedding 搜索引擎** -- 将查询和记忆转换为向量，通过余弦相似度检索
- **文本分块器** -- 将长文本切分为适合 Embedding 的语义单元
- **主题提取器** -- 从记忆中自动提取关键主题和实体
- **内容过滤器** -- 判断哪些内容值得保存为长期记忆

### 向量搜索引擎

#### 工作原理

```
查询文本 → Embedding 模型 → 查询向量
                                │
                                ▼
                        余弦相似度计算
                                │
                                ▼
存储向量 ← Embedding 模型 ← 记忆文本    Top-K 结果
```

#### 混合搜索

PRX 默认使用混合搜索策略，结合向量相似度和关键词 BM25 评分：

```
最终得分 = vector_weight × 向量相似度 + keyword_weight × BM25 分数
```

#### 配置

```toml
[memory]
embedding_provider = "openai"
embedding_model = "text-embedding-3-small"
embedding_dimensions = 1536
vector_weight = 0.7
keyword_weight = 0.3
min_relevance_score = 0.4
embedding_cache_size = 10000
```

#### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `embedding_provider` | String | `"none"` | Embedding 提供商：`"none"` / `"openai"` / `"custom:URL"` |
| `embedding_model` | String | `"text-embedding-3-small"` | Embedding 模型名称 |
| `embedding_dimensions` | usize | `1536` | 向量维度 |
| `vector_weight` | f64 | `0.7` | 混合搜索中向量相似度权重（0.0 - 1.0） |
| `keyword_weight` | f64 | `0.3` | 混合搜索中关键词 BM25 权重（0.0 - 1.0） |
| `min_relevance_score` | f64 | `0.4` | 结果最低相关性分数阈值 |
| `embedding_cache_size` | usize | `10000` | Embedding 结果 LRU 缓存最大条目数 |

#### 支持的 Embedding 提供商

| 提供商 | 模型 | 维度 | 说明 |
|--------|------|------|------|
| OpenAI | text-embedding-3-small | 1536 | 高性价比，推荐默认 |
| OpenAI | text-embedding-3-large | 3072 | 更高精度 |
| Ollama | nomic-embed-text | 768 | 本地运行，无 API 费用 |
| Custom | 自定义 | 自定义 | 任何 OpenAI 兼容接口 |

### 文本分块策略

记忆在存储前需要切分为适合 Embedding 的语义单元。PRX 支持两种分块策略：

#### Token-Aware 分块

基于 Token 数量切分，保证每个块不超过 Embedding 模型的输入限制：

```toml
[memory.chunking]
strategy = "token_aware"
max_tokens = 512
overlap_tokens = 64
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `max_tokens` | usize | `512` | 每个块的最大 Token 数 |
| `overlap_tokens` | usize | `64` | 相邻块之间的重叠 Token 数，保留上下文连续性 |

特点：

- 切分精确，保证不超限
- 可能在句子中间切断
- 计算开销低

#### 语义分块

基于文本的语义边界切分，优先在段落、句子或主题切换处分割：

```toml
[memory.chunking]
strategy = "semantic"
target_tokens = 256
max_tokens = 512
similarity_threshold = 0.5
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `target_tokens` | usize | `256` | 每个块的目标 Token 数 |
| `max_tokens` | usize | `512` | 每个块的硬上限 Token 数 |
| `similarity_threshold` | f64 | `0.5` | 相邻句子语义相似度阈值，低于此值时切分 |

特点：

- 块内容语义完整
- 需要额外的 Embedding 计算来判断边界
- 检索质量通常更高

#### 策略选择建议

| 场景 | 推荐策略 | 原因 |
|------|----------|------|
| 对话记忆 | Token-Aware | 对话通常较短，分块需求简单 |
| 长文档/知识库 | 语义分块 | 保持段落完整性，检索更准确 |
| 低延迟场景 | Token-Aware | 计算开销更低 |
| 高精度场景 | 语义分块 | 语义完整性带来更好的检索质量 |

### 主题提取

PRX 自动从记忆条目中提取主题标签，用于分类、聚合和辅助检索。

#### 提取方式

- **关键词提取** -- 基于 TF-IDF 提取高频关键词
- **实体识别** -- 识别人名、地名、组织名等命名实体
- **LLM 辅助** -- 可选使用 LLM 生成更准确的主题摘要

#### 配置

```toml
[memory.topics]
enabled = true
method = "keyword"
max_topics_per_memory = 5
min_frequency = 2
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enabled` | bool | `true` | 启用主题提取 |
| `method` | String | `"keyword"` | 提取方式：`"keyword"` / `"entity"` / `"llm"` |
| `max_topics_per_memory` | usize | `5` | 每条记忆的最大主题数 |
| `min_frequency` | usize | `2` | 关键词模式下的最小词频阈值 |

### 内容过滤与自动保存

并非所有对话内容都应保存为长期记忆。PRX 使用启发式规则判断内容是否值得持久化。

#### 过滤规则

自动保存启发式基于以下信号判断：

| 信号 | 权重 | 说明 |
|------|------|------|
| 事实性陈述 | 高 | 包含具体事实、偏好、数据点 |
| 指令/偏好 | 高 | "我喜欢..." "请总是..." 等用户偏好 |
| 闲聊/问候 | 低 | "你好" "谢谢" 等无实质内容 |
| 重复内容 | 跳过 | 与已有记忆语义重复的内容 |
| 过短内容 | 跳过 | 低于最小长度阈值的消息 |

#### 配置

```toml
[memory]
auto_save = true

[memory.filter]
min_content_length = 20
dedup_similarity_threshold = 0.9
exclude_patterns = ["^(hi|hello|thanks|ok)$"]
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `min_content_length` | usize | `20` | 自动保存的最小内容字符数 |
| `dedup_similarity_threshold` | f64 | `0.9` | 去重相似度阈值，超过此值视为重复 |
| `exclude_patterns` | Vec\<String\> | `[]` | 排除匹配的正则表达式模式列表 |

### 使用方法

#### 启用向量搜索

1. 配置 Embedding 提供商（需要 API Key 或本地 Ollama）
2. 设置 `embedding_provider` 为所选提供商
3. 重启 PRX 守护进程

```bash
# 验证向量搜索是否工作
prx memory search "上次讨论的项目进展"
```

#### 手动触发重索引

当切换 Embedding 模型或维度后，需要重新索引现有记忆：

```bash
prx memory reindex
```

#### 调试搜索质量

```bash
# 显示搜索过程中的评分细节
prx memory search "查询内容" --verbose
```

### 相关文档

- [记忆系统概览](/zh/prx/memory/)
- [向量嵌入后端](#embeddings) -- Embedding 存储后端配置
- [Lucid 后端](/zh/prx/memory/#lucid) -- 云端语义记忆服务
- [记忆维护](#hygiene) -- 记忆清理与归档策略
- [完整配置参考](/zh/prx/config/reference)

---

## 检索增强生成 (RAG) {#rag}

PRX 内置 RAG（Retrieval-Augmented Generation）管道，在每次 LLM 调用前自动检索相关上下文并注入提示词。通过结合向量嵌入和记忆系统，Agent 能够利用大规模知识库回答问题，同时保持响应的准确性和时效性。

### 概述

RAG 解决 LLM 的两个核心限制：

- **知识截止** -- LLM 训练数据有截止日期，RAG 提供最新信息
- **上下文窗口** -- 无法将所有知识塞入 prompt，RAG 只检索相关片段

#### 工作流程

```
用户输入
  │
  ├─ 1. 查询理解
  │     提取关键词、意图、实体
  │
  ├─ 2. 检索阶段
  │     ├─ 向量检索：embedding similarity search (Top-K)
  │     ├─ 关键词检索：FTS5 / pg_trgm 全文搜索
  │     └─ 混合排序：RRF (Reciprocal Rank Fusion) 合并结果
  │
  ├─ 3. 重排序 (可选)
  │     使用 cross-encoder 或 LLM 对候选结果重新打分
  │
  ├─ 4. 上下文组装
  │     将检索到的文本片段格式化为 system prompt 的一部分
  │
  └─ 5. LLM 生成
        带有检索上下文的完整 prompt 发送给 LLM
```

### 分块策略

将文档拆分为适合检索的片段（chunk）是 RAG 的关键步骤。

#### 支持的分块方法

| 方法 | 适用场景 | 配置键 |
|------|---------|--------|
| 固定大小 | 通用文本 | `fixed_size` |
| 段落分割 | 结构化文档 | `paragraph` |
| 递归分割 | Markdown / 代码 | `recursive` |
| 语义分割 | 精确度优先 | `semantic` |

#### 分块配置

```toml
[memory.rag.chunking]
# 分块方法: "fixed_size" | "paragraph" | "recursive" | "semantic"
method = "recursive"

# 每个 chunk 的目标 token 数
chunk_size = 512

# chunk 之间的重叠 token 数（保持上下文连续性）
chunk_overlap = 64

# 递归分割的分隔符优先级
separators = ["\n## ", "\n### ", "\n\n", "\n", ". "]
```

### 检索管道

#### 向量检索

基于语义相似度的检索，利用 embedding 模型：

```toml
[memory.rag.retrieval]
# 主检索方式
method = "hybrid"  # "vector" | "keyword" | "hybrid"

[memory.rag.retrieval.vector]
# 返回的最大结果数
top_k = 10

# 相似度阈值（低于此值的结果被过滤）
similarity_threshold = 0.4

# embedding 提供商配置（复用 memory.embeddings）
# 参见 /zh/prx/memory/embeddings
```

#### 关键词检索

基于精确关键词匹配的补充检索：

```toml
[memory.rag.retrieval.keyword]
# 使用的搜索引擎（跟随 memory backend）
# sqlite -> FTS5, postgres -> pg_trgm + tsvector
enabled = true
top_k = 10
```

#### 混合检索与排序

```toml
[memory.rag.retrieval.hybrid]
# 向量检索权重
vector_weight = 0.7

# 关键词检索权重
keyword_weight = 0.3

# 合并算法: "rrf" (Reciprocal Rank Fusion) | "weighted_sum"
fusion_method = "rrf"

# RRF 参数 k
rrf_k = 60
```

### 重排序

对初步检索结果进行精细化排序：

```toml
[memory.rag.reranking]
enabled = false

# 重排序方法: "cross_encoder" | "llm" | "cohere"
method = "cross_encoder"

# Cross-encoder 模型
[memory.rag.reranking.cross_encoder]
provider = "ollama"
model = "bge-reranker-v2-m3"

# 重排序后保留的 Top-N
top_n = 5
```

### 上下文注入

检索到的内容如何注入 LLM 提示词：

```toml
[memory.rag.injection]
# 注入位置: "system" | "user" | "assistant"
position = "system"

# 上下文模板
template = """
以下是与用户问题相关的参考资料，请基于这些资料回答：

{context}

注意：如果参考资料中没有相关信息，请明确说明。
"""

# 最大注入 token 数（防止超出上下文窗口）
max_tokens = 4096

# 是否包含来源引用
include_sources = true
```

### 完整配置示例

```toml
[memory]
backend = "embeddings"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768

[memory.rag]
enabled = true

[memory.rag.chunking]
method = "recursive"
chunk_size = 512
chunk_overlap = 64

[memory.rag.retrieval]
method = "hybrid"

[memory.rag.retrieval.vector]
top_k = 10
similarity_threshold = 0.4

[memory.rag.retrieval.keyword]
enabled = true
top_k = 10

[memory.rag.retrieval.hybrid]
vector_weight = 0.7
keyword_weight = 0.3
fusion_method = "rrf"

[memory.rag.reranking]
enabled = false

[memory.rag.injection]
position = "system"
max_tokens = 4096
include_sources = true
```

### 使用方法

#### CLI 命令

```bash
# 导入文档到 RAG 知识库
prx rag ingest /path/to/docs/

# 导入单个文件
prx rag ingest README.md

# 查询测试（不经过 LLM，仅检索）
prx rag search "如何配置 webhook"

# 查看知识库统计
prx rag stats

# 清理过期的 chunk
prx rag prune --older-than 30d
```

#### 对话中使用

RAG 在对话中自动工作，无需手动触发：

```
用户: PRX 支持哪些消息渠道？

Agent: （自动检索相关文档片段）
根据参考资料，PRX 支持以下消息渠道：
- Telegram Bot
- Matrix
- Slack (webhook)
- Discord
- Email (IMAP/SMTP)
...
[来源: channels/index.md, channels/telegram.md]
```

### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `rag.enabled` | bool | `false` | 启用 RAG 管道 |
| `rag.chunking.method` | string | `"recursive"` | 分块方法 |
| `rag.chunking.chunk_size` | u32 | `512` | 每 chunk token 数 |
| `rag.chunking.chunk_overlap` | u32 | `64` | chunk 重叠 token 数 |
| `rag.retrieval.method` | string | `"hybrid"` | 检索方式 |
| `rag.retrieval.vector.top_k` | u32 | `10` | 向量检索返回数 |
| `rag.retrieval.vector.similarity_threshold` | f64 | `0.4` | 相似度阈值 |
| `rag.reranking.enabled` | bool | `false` | 启用重排序 |
| `rag.injection.position` | string | `"system"` | 注入位置 |
| `rag.injection.max_tokens` | u32 | `4096` | 最大注入 token 数 |

### 安全性

- **数据隔离** -- 每个工作区的知识库互相隔离，不会交叉检索
- **权限控制** -- 导入文档和查询统计受角色权限限制
- **本地处理** -- 使用本地 embedding 模型（如 Ollama）时，文档不离开本机
- **敏感过滤** -- 可配置正则表达式过滤包含密钥、密码等敏感内容的 chunk

### 相关文档

- [记忆系统概览](/zh/prx/memory/)
- [向量嵌入后端](#embeddings)
- [SQLite 后端](/zh/prx/memory/#sqlite)
- [PostgreSQL 后端](/zh/prx/memory/#postgres)
- [记忆维护](#hygiene)

---

## 记忆维护 {#hygiene}

记忆维护是指保持记忆系统健康、相关且在大小预算内的自动维护流程。PRX 定期运行维护任务来压缩、去重和清理记忆。

### 概述

没有维护的记忆存储会无限增长，随着不相关条目稀释搜索结果，回忆质量会下降。维护系统通过以下方式解决此问题：

- **压缩** -- 将相关记忆组总结为简洁条目
- **去重** -- 合并语义上重复的条目
- **清理** -- 移除过期或低相关性的记忆
- **归档** -- 将旧记忆移到冷存储

### 维护流水线

```
触发器（定时或阈值）
    │
    ▼
┌──────────────┐
│    去重      │──── 合并近似重复项
└──────┬───────┘
       ▼
┌──────────────┐
│    压缩      │──── 总结相关条目
└──────┬───────┘
       ▼
┌──────────────┐
│    清理      │──── 移除过期条目
└──────┬───────┘
       ▼
┌──────────────┐
│    归档      │──── 移到冷存储
└──────────────┘
```

### 配置

```toml
[memory.hygiene]
enabled = true
schedule = "daily"  # "hourly" | "daily" | "weekly"
max_entries = 10000
compaction_threshold = 100  # 当分组超过此大小时压缩
prune_after_days = 90
dedup_similarity_threshold = 0.95
```

### 手动触发

可以从 CLI 手动触发维护：

```bash
prx memory compact
prx memory prune --older-than 90d
prx memory stats
```

### 相关页面

- [记忆系统概览](/zh/prx/memory/)
- [自进化 L1](/zh/prx/self-evolution/#l1-memory) -- 自进化中的记忆压缩
