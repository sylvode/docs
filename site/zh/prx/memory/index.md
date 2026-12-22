---
title: 记忆系统
description: PRX 记忆系统概览，支持 5 种存储后端，实现 Agent 持久上下文。
---
# 记忆系统

PRX 提供灵活的记忆系统，使 Agent 能够在对话之间持久化和回忆上下文。记忆系统支持 5 种存储后端，每种都针对不同的部署场景进行了优化。

## 概述

记忆系统提供三个核心功能：

- **回忆** -- 在每次 LLM 调用前检索相关的历史交互和事实
- **存储** -- 持久化从对话中提取的重要信息
- **压缩** -- 总结和压缩旧记忆以适应上下文限制

## 存储后端

| 后端 | 持久性 | 搜索方式 | 最适场景 |
|------|--------|---------|---------|
| [Markdown](#markdown) | 文件存储 | 全文 grep | 单用户 CLI，版本控制记忆 |
| [SQLite](#sqlite) | 本地数据库 | FTS5 全文搜索 | 本地部署，小团队 |
| [PostgreSQL](#postgres) | 远程数据库 | pg_trgm + FTS | 多用户服务器部署 |
| [向量嵌入](/zh/prx/memory/retrieval#embeddings) | 向量存储 | 语义相似度 | RAG 检索，大型知识库 |
| 内存 | 无（仅会话期间） | 线性扫描 | 临时会话，测试 |

## 配置

在 `config.toml` 中选择和配置记忆后端：

```toml
[memory]
backend = "sqlite"  # "markdown" | "sqlite" | "postgres" | "embeddings" | "memory"
max_recall_items = 20
recall_relevance_threshold = 0.3

[memory.sqlite]
path = "~/.local/share/prx/memory.db"

[memory.postgres]
url = "postgresql://user:pass@localhost/prx"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768
```

## 记忆生命周期

1. **提取** -- 每个对话轮次后，系统提取关键事实
2. **去重** -- 新事实与现有记忆进行比较
3. **存储** -- 唯一的事实被持久化到配置的后端
4. **回忆** -- 每次 LLM 调用前，检索相关记忆
5. **维护** -- 定期维护压缩和清理过期条目

## 相关页面

- [Markdown 后端](#markdown)
- [SQLite 后端](#sqlite)
- [PostgreSQL 后端](#postgres)
- [向量嵌入后端](/zh/prx/memory/retrieval#embeddings)
- [记忆维护](/zh/prx/memory/retrieval#hygiene)

---

## Markdown 记忆后端 {#markdown}

Markdown 后端将记忆以结构化的 Markdown 文件形式存储在磁盘上。这是最简单的后端，适合需要记忆可读且可版本控制的单用户 CLI 场景。

### 概述

记忆以 Markdown 文件组织在可配置的目录中。每个记忆条目是文件内的一个章节，按主题或日期分组。格式设计为既可机器解析又可人工阅读。

### 文件结构

```
~/.local/share/prx/memory/
  ├── facts.md          # 提取的关键事实
  ├── preferences.md    # 用户偏好
  ├── projects/
  │   ├── project-a.md  # 项目特定记忆
  │   └── project-b.md
  └── archive/
      └── 2026-02.md    # 归档的旧记忆
```

### 配置

```toml
[memory]
backend = "markdown"

[memory.markdown]
directory = "~/.local/share/prx/memory"
max_file_size_kb = 512
auto_archive_days = 30
```

### 搜索

Markdown 后端使用简单的全文 grep 进行回忆。虽然不如语义搜索精确，但速度快且无需额外依赖。

### 限制

- 不支持语义相似度搜索
- 线性扫描检索（大型记忆存储时较慢）
- 没有文件锁定时并发写入不安全

### 相关页面

- [记忆系统概览](/zh/prx/memory/)
- [SQLite 后端](#sqlite) -- 更结构化的存储
- [记忆维护](/zh/prx/memory/retrieval#hygiene)

---

## SQLite 记忆后端 {#sqlite}

SQLite 后端将记忆存储在本地 SQLite 数据库中，并使用 FTS5 全文搜索索引。它在保持本地化的同时提供结构化存储和快速检索。

### 概述

SQLite 是 PRX 的默认记忆后端。它在性能、功能和简洁性之间提供了良好的平衡：

- 通过 FTS5 扩展实现全文搜索
- ACID 事务保证可靠写入
- 零配置（单文件数据库）
- 适合数万条记忆条目

### 数据表结构

SQLite 后端使用以下核心表：

- `memories` -- 存储带有元数据的个人记忆条目
- `memories_fts` -- FTS5 虚拟表用于全文搜索
- `topics` -- 记忆组织的主题分类

### 配置

```toml
[memory]
backend = "sqlite"

[memory.sqlite]
path = "~/.local/share/prx/memory.db"
journal_mode = "wal"
busy_timeout_ms = 5000
```

### 全文搜索

FTS5 索引支持跨所有记忆条目的排序全文搜索。查询支持：

- 布尔运算符（AND、OR、NOT）
- 引号内的短语匹配
- 星号前缀匹配
- 特定列搜索

### 相关页面

- [记忆系统概览](/zh/prx/memory/)
- [PostgreSQL 后端](#postgres) -- 用于多用户部署
- [记忆维护](/zh/prx/memory/retrieval#hygiene)

---

## PostgreSQL 记忆后端 {#postgres}

PostgreSQL 后端将记忆存储在远程 PostgreSQL 数据库中，支持多用户和多 Agent 实例共享记忆。这是服务器部署的推荐后端。

### 概述

PostgreSQL 后端提供：

- 多个 PRX 实例间的共享记忆
- 通过 `tsvector` 和 `pg_trgm` 实现全文搜索
- 行级安全实现多租户隔离
- 适合大规模部署的水平扩展能力

### 配置

```toml
[memory]
backend = "postgres"

[memory.postgres]
url = "postgresql://prx:password@localhost:5432/prx_memory"
max_connections = 5
schema = "memory"
```

### 多用户隔离

当多个用户共享 PostgreSQL 记忆后端时，每个用户的记忆通过用户 ID 隔离。后端对所有操作使用参数化查询以防止 SQL 注入。

### 迁移

PostgreSQL 后端包含自动模式迁移，在启动时运行。无需手动迁移步骤。

### 相关页面

- [记忆系统概览](/zh/prx/memory/)
- [SQLite 后端](#sqlite) -- 用于本地部署
- [记忆维护](/zh/prx/memory/retrieval#hygiene)

---

## Lucid 记忆后端 {#lucid}

Lucid 后端将记忆存储委托给 [Lucid.so](https://lucid.so) 云端 AI 记忆服务。相比本地后端，Lucid 提供托管式基础设施、跨设备同步和高级语义检索能力。

### 概述

Lucid 是一个专为 AI Agent 设计的外部记忆层服务。PRX 通过 Lucid REST API 与其集成，将记忆的存储、索引和检索操作委托给 Lucid 云端处理：

- **云端托管** -- 无需本地数据库维护，由 Lucid 管理存储和索引
- **语义检索** -- Lucid 内置 Embedding 模型，自动对记忆进行语义索引
- **跨设备同步** -- 同一账户下的多个 PRX 实例共享记忆
- **自动归类** -- Lucid 自动提取主题和实体，组织记忆结构
- **访问控制** -- 基于 API Key 的租户隔离

### 与本地后端对比

| 特性 | Lucid | SQLite | PostgreSQL | Embedding |
|------|-------|--------|------------|-----------|
| 部署方式 | 云端 SaaS | 本地文件 | 本地/远程数据库 | 本地/远程 |
| 语义搜索 | 内置 | 需配合 Embedding | 需 pgvector | 内置 |
| 跨设备同步 | 原生支持 | 不支持 | 需共享数据库 | 需共享存储 |
| 全文搜索 | 内置 | FTS5 | pg_trgm | 不支持 |
| 自动归类 | 内置 | 不支持 | 不支持 | 不支持 |
| 数据主权 | 第三方托管 | 完全本地 | 自主控制 | 自主控制 |
| 离线可用 | 否 | 是 | 视部署 | 视部署 |
| 配置复杂度 | 低（仅需 API Key） | 低（零配置） | 中 | 中 |

### 配置

#### 基础配置

```toml
[memory]
backend = "lucid"

[memory.lucid]
api_key = "luc_xxxxxxxxxxxxxxxxxxxx"
api_url = "https://api.lucid.so/v1"
namespace = "default"
```

#### 完整配置

```toml
[memory]
backend = "lucid"

[memory.lucid]
api_key = "luc_xxxxxxxxxxxxxxxxxxxx"
api_url = "https://api.lucid.so/v1"
namespace = "default"
timeout_secs = 30
max_retries = 3
batch_size = 50
sync_interval_secs = 60
```

也可以通过环境变量设置 API Key：

```bash
export PRX_LUCID_API_KEY="luc_xxxxxxxxxxxxxxxxxxxx"
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `api_key` | String | 必填 | Lucid API Key（从 Lucid 控制台获取） |
| `api_url` | String | `"https://api.lucid.so/v1"` | Lucid API 端点 URL |
| `namespace` | String | `"default"` | 记忆命名空间，用于隔离不同 Agent 的记忆 |
| `timeout_secs` | u64 | `30` | API 请求超时（秒） |
| `max_retries` | u32 | `3` | 请求失败时的最大重试次数 |
| `batch_size` | usize | `50` | 批量写入时每批记忆条目数 |
| `sync_interval_secs` | u64 | `60` | 本地缓存与云端同步的间隔（秒） |

### 使用方法

#### 获取 API Key

1. 访问 [Lucid.so](https://lucid.so) 并注册账户
2. 在控制台创建新项目
3. 在 **API Keys** 页面生成密钥（格式：`luc_...`）
4. 将密钥配置到 PRX

#### 命名空间隔离

使用命名空间可以在同一 Lucid 账户下隔离不同 Agent 或用途的记忆：

```toml
# 工作 Agent 记忆
[memory.lucid]
namespace = "work-agent"

# 个人助手记忆
# [memory.lucid]
# namespace = "personal-assistant"
```

#### 切换到 Lucid

从其他后端迁移到 Lucid：

```bash
# 导出现有记忆
prx memory export --format json > memories.json

# 切换后端配置到 lucid
# 然后导入
prx memory import memories.json
```

### API 交互流程

```
PRX Agent                     Lucid API
    │                            │
    ├─── POST /memories ────────►│  存储新记忆
    │◄── 200 {id, topics} ──────┤
    │                            │
    ├─── POST /recall ──────────►│  语义检索
    │    {query, top_k, filters} │
    │◄── 200 [{memory, score}] ──┤
    │                            │
    ├─── DELETE /memories/:id ──►│  删除记忆
    │◄── 204 ───────────────────┤
    │                            │
```

### 限制

- 需要网络连接，离线时无法访问记忆
- 记忆数据存储在第三方服务上，需评估数据隐私合规
- API 调用有速率限制（具体限制取决于 Lucid 订阅计划）
- 免费计划有存储容量上限
- 网络延迟高于本地后端（SQLite/Markdown）

### 故障排除

**连接失败**

1. 检查 `api_key` 是否有效
2. 确认网络可访问 `api.lucid.so`
3. 如果使用代理，在 `[proxy]` 中配置

**记忆未同步**

- 检查 `sync_interval_secs` 设置
- 确认 `namespace` 在多个实例间一致
- 查看 PRX 日志中的 Lucid 相关错误

**检索结果不理想**

- Lucid 语义搜索依赖其内置 Embedding 模型，无法自定义
- 尝试调整查询措辞以提高匹配质量
- 确认记忆已成功存储（检查 Lucid 控制台）

### 相关文档

- [记忆系统概览](/zh/prx/memory/)
- [SQLite 后端](#sqlite) -- 本地替代方案
- [PostgreSQL 后端](#postgres) -- 自托管数据库方案
- [向量嵌入后端](/zh/prx/memory/retrieval#embeddings) -- 本地语义搜索方案
- [向量搜索与文本处理](/zh/prx/memory/retrieval#vector-search)
- [记忆维护](/zh/prx/memory/retrieval#hygiene)
