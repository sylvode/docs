---
title: 存储后端
description: Memory 存储后端概述，包括基于 JSON 文件的存储、带向量扩展的 SQLite 和可选的 LanceDB。
---
# 存储后端

Memory 支持多种存储后端用于持久化记忆及其向量嵌入。`prx-memory-storage` crate 提供所有后端都实现的统一接口。

## 可用后端

| 后端 | 配置值 | 向量支持 | 持久化方式 | 最适合 |
|------|-------|---------|-----------|--------|
| JSON | `json` | 内嵌在条目中 | 基于文件 | 开发、小数据集 |
| SQLite | `sqlite` | 内置向量列 | 基于文件 | 生产、中等数据集 |
| LanceDB | `lancedb` | 原生向量索引 | 基于目录 | 大数据集、快速 ANN 搜索 |

::: tip 默认后端
默认后端是 JSON（`PRX_MEMORY_BACKEND=json`），无需额外设置。生产部署推荐使用 SQLite。
:::

## JSON 后端

最简单的后端将所有记忆存储在单个 JSON 文件中。适合开发、测试和小型记忆集（10,000 条以下）。

```bash
PRX_MEMORY_BACKEND=json
PRX_MEMORY_DB=./data/memory-db.json
```

**优势：**
- 零设置——只需指定文件路径。
- 人类可读——可以用任何文本编辑器查看和编辑。
- 可移植——复制文件即可迁移整个记忆数据库。

**局限：**
- 启动时将整个文件加载到内存中。
- 写操作重写整个文件。
- 无索引向量搜索——暴力扫描进行相似度计算。

## SQLite 后端

SQLite 提供 ACID 事务、索引查询和内置向量列支持，实现高效的相似度搜索。

```bash
PRX_MEMORY_BACKEND=sqlite
PRX_MEMORY_DB=./data/memory.db
```

详见 [SQLite 存储](#sqlite) 了解详细配置。

## LanceDB 后端（可选）

LanceDB 提供原生的近似最近邻（ANN）向量搜索和列式存储。使用 `lancedb-backend` 特性标志启用：

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

```bash
PRX_MEMORY_BACKEND=lancedb
PRX_MEMORY_DB=./data/lancedb
```

::: warning 需要特性标志
LanceDB 支持未包含在默认构建中。你必须在编译时启用 `lancedb-backend` 特性标志。
:::

## 选择后端

| 场景 | 推荐后端 |
|------|---------|
| 本地开发 | JSON |
| 生产环境，<100k 条目 | SQLite |
| 生产环境，>100k 条目 | LanceDB |
| 需要人类可读的存储 | JSON |
| 需要 ACID 事务 | SQLite |
| 需要快速 ANN 向量搜索 | LanceDB |

## 存储操作

Memory 提供存储维护工具：

| 工具 | 说明 |
|------|------|
| `memory_export` | 将所有记忆导出为可移植格式 |
| `memory_import` | 从导出数据导入记忆 |
| `memory_migrate` | 在存储后端之间迁移 |
| `memory_compact` | 优化存储并回收空间 |
| `memory_reembed` | 使用新模型重新嵌入所有记忆 |

## 下一步

- [SQLite 存储](#sqlite) -- SQLite 配置和调优
- [向量搜索](#vector-search) -- 向量相似度搜索的工作原理
- [配置参考](/zh/memory/configuration/) -- 所有环境变量

---

## SQLite 存储 {#sqlite}

SQLite 后端提供健壮的基于文件的存储引擎，具备 ACID 事务、索引查询和内置向量列支持。它是适用于最多 100,000 条记忆的生产部署推荐后端。

### 配置

```bash
PRX_MEMORY_BACKEND=sqlite
PRX_MEMORY_DB=./data/memory.db
```

数据库文件在首次运行时自动创建。所有表、索引和向量列由 Memory 初始化。

### Schema 概览

SQLite 后端以结构化 schema 存储记忆：

| 列 | 类型 | 说明 |
|----|------|------|
| `id` | TEXT | 唯一记忆标识符 |
| `text` | TEXT | 记忆内容 |
| `scope` | TEXT | 记忆作用域（global、project 等） |
| `tags` | TEXT | 标签 JSON 数组 |
| `importance` | REAL | 重要性评分（0.0--1.0） |
| `created_at` | TEXT | ISO 8601 时间戳 |
| `updated_at` | TEXT | ISO 8601 时间戳 |
| `embedding` | BLOB | 向量嵌入（如果启用） |
| `metadata` | TEXT | 附加 JSON 元数据 |

### 向量存储

启用嵌入后，向量数据以 BLOB 列存储在与记忆条目相同的表中。这种共置简化了查询并避免了 JOIN 开销。

向量相似度搜索使用对存储向量的暴力余弦相似度计算。对于 100,000 条以下的数据集，这提供亚秒级查询时间（基于基准测试，p95 低于 123ms）。

### 维护

#### 压缩

随时间推移，删除和更新可能留下碎片空间。使用 `memory_compact` 回收空间：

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

#### 备份

SQLite 数据库文件可以在服务器停止时通过简单复制进行备份：

```bash
cp ./data/memory.db ./data/memory.db.backup
```

::: warning
不要在服务器运行时复制数据库文件。SQLite 使用预写日志（WAL），在写入过程中复制文件可能产生损坏的备份。请先停止服务器，或使用 `memory_export` 工具进行安全导出。
:::

#### 从 JSON 迁移

要从 JSON 后端迁移到 SQLite：

1. 使用 `memory_export` 导出你的记忆。
2. 将后端配置更改为 SQLite。
3. 使用 `memory_import` 导入导出的数据。

或使用 `memory_migrate` 工具进行直接迁移。

### 下一步

- [向量搜索](#vector-search) -- 相似度搜索的内部工作原理
- [存储概览](/zh/memory/storage/) -- 对比所有后端
- [配置参考](/zh/memory/configuration/) -- 所有环境变量

---

## 向量搜索 {#vector-search}

向量搜索是 Memory 实现语义记忆检索的核心机制。它不是匹配关键词，而是比较查询和记忆嵌入之间的数学相似度来找到概念相关的结果。

### 工作原理

1. **查询嵌入：** 召回查询被发送到配置的嵌入供应商，生成一个向量。
2. **相似度计算：** 查询向量使用余弦相似度与所有存储的记忆向量进行比较。
3. **评分：** 每条记忆获得一个 -1.0 到 1.0 之间的相似度分数（越高越相似）。
4. **排序：** 结果按分数排序，并与其他信号（词法匹配、重要性、时效性）结合。

```mermaid
graph TB
    QUERY["召回查询<br/>'SQL 注入防护'"]
    QEMBED["查询嵌入<br/>[0.12, -0.03, 0.87, ...]"]

    subgraph Storage["存储的记忆向量"]
        M1["记忆 1<br/>[0.11, -0.02, 0.85, ...]<br/>相似度: 0.97"]
        M2["记忆 2<br/>[0.45, 0.12, -0.33, ...]<br/>相似度: 0.23"]
        M3["记忆 3<br/>[0.09, -0.05, 0.82, ...]<br/>相似度: 0.94"]
    end

    RESULTS["排序结果<br/>1. 记忆 1 (0.97)<br/>2. 记忆 3 (0.94)<br/>3. 记忆 2 (0.23)"]

    QUERY --> QEMBED
    QEMBED --> M1
    QEMBED --> M2
    QEMBED --> M3
    M1 --> RESULTS
    M2 --> RESULTS
    M3 --> RESULTS
```

### 余弦相似度

Memory 使用余弦相似度作为距离度量。余弦相似度测量两个向量之间的角度，忽略幅度：

```
similarity(A, B) = (A . B) / (|A| * |B|)
```

| 分数 | 含义 |
|------|------|
| 0.95--1.0 | 几乎相同的含义 |
| 0.80--0.95 | 高度相关 |
| 0.60--0.80 | 有一定相关性 |
| < 0.60 | 可能不相关 |

### 组合排序

向量相似度是 Memory 多信号排序中的一个信号。最终分数结合了：

| 信号 | 权重 | 说明 |
|------|------|------|
| 向量相似度 | 高 | 来自嵌入比较的语义相关性 |
| 词法匹配 | 中 | 查询和记忆文本之间的关键词重叠 |
| 重要性评分 | 中 | 用户分配或系统计算的重要性 |
| 时效性 | 低 | 更近的记忆获得小幅加成 |

确切的权重取决于召回配置以及是否启用了嵌入和重排序。

### 性能

100k 条目基准测试结果：

| 指标 | 值 |
|------|-----|
| 数据集大小 | 100,000 条 |
| p95 延迟 | 122.683ms |
| 阈值 | < 300ms |
| 方法 | 词法 + 重要性 + 时效性（不含网络调用） |

::: info
此基准测试仅衡量检索排序路径，不包含网络嵌入或重排序调用。端到端延迟取决于供应商响应时间。
:::

### 扩展考虑

| 数据集大小 | 推荐方式 |
|-----------|---------|
| < 10,000 | 暴力余弦相似度（JSON 或 SQLite 后端） |
| 10,000--100,000 | SQLite 配合内存向量扫描 |
| > 100,000 | LanceDB 配合 ANN 索引 |

对于超过 100,000 条的数据集，启用 LanceDB 后端进行近似最近邻（ANN）搜索，提供亚线性查询时间。

### 下一步

- [嵌入引擎](/zh/memory/embedding/) -- 向量是如何生成的
- [重排序](/zh/memory/embedding/#reranking) -- 第二阶段精度提升
- [存储后端](/zh/memory/storage/) -- 选择合适的存储后端
