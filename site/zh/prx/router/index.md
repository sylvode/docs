---
title: LLM 路由器
description: PRX 智能 LLM 路由器概览，用于模型选择、成本优化和质量平衡。
---
# LLM 路由器

PRX 路由器是一个智能模型选择系统，为每个请求自动选择最佳的 LLM 提供商和模型。它使用多种路由策略平衡质量、成本和延迟。

## 概述

路由器根据以下因素从配置的模型中动态选择，而不是始终使用单一模型：

- 查询复杂度和类型
- 模型能力评分和 Elo 排名
- 成本约束
- 延迟要求
- 历史性能数据

## 路由策略

| 策略 | 描述 | 最适场景 |
|------|------|---------|
| [启发式](#heuristic) | 基于查询特征的规则评分 | 简单设置，行为可预测 |
| [KNN](#knn) | 与历史成功查询的语义相似度 | 学习型路由，高准确率 |
| [Automix](#automix) | 先用便宜模型，低置信度时升级 | 成本优化 |

## 配置

```toml
[router]
enabled = true
strategy = "heuristic"  # "heuristic" | "knn" | "automix"
default_model = "anthropic/claude-sonnet-4-6"

[router.models]
cheap = "anthropic/claude-haiku"
standard = "anthropic/claude-sonnet-4-6"
premium = "anthropic/claude-opus-4-6"
```

## 相关页面

- [启发式路由](#heuristic)
- [KNN 路由](#knn)
- [Automix 路由](#automix)
- [LLM 提供商](/zh/prx/providers/)

---

## 启发式路由 {#heuristic}

启发式路由使用基于规则的评分系统为每个查询选择最优模型。它分析查询特征（长度、复杂度、工具需求）并与模型能力配置文件进行匹配。

### 工作原理

1. **特征提取** -- 分析查询的长度、关键词模式和工具需求
2. **能力评分** -- 根据提取的特征对每个模型的适用性进行评分
3. **成本加权** -- 应用成本偏好，简单查询优先使用便宜模型
4. **选择** -- 选择满足最低质量阈值的最高评分模型

### 评分因素

| 因素 | 权重 | 描述 |
|------|------|------|
| 能力匹配 | 0.4 | 模型处理查询类型的能力 |
| Elo 排名 | 0.2 | 历史模型性能 |
| 成本效率 | 0.2 | 每美元 token 数 |
| 延迟 | 0.1 | 平均响应时间 |
| 上下文窗口 | 0.1 | 适合对话上下文 |

### 配置

```toml
[router]
strategy = "heuristic"

[router.heuristic]
complexity_threshold = 0.6
prefer_cheap_below = 0.4
elo_weight = 0.2
cost_weight = 0.2
```

### 相关页面

- [路由器概览](/zh/prx/router/)
- [KNN 路由](#knn)
- [Automix 路由](#automix)

---

## KNN 路由 {#knn}

KNN（K 近邻）路由使用语义相似度将传入查询与已知最优模型分配的历史查询数据库进行匹配。这实现了随时间改进的学习型路由。

### 工作原理

1. **嵌入查询** -- 将传入查询转换为向量嵌入
2. **KNN 搜索** -- 在嵌入存储中找到 K 个最相似的历史查询
3. **投票** -- 聚合 K 个邻居的模型分配
4. **选择** -- 选择得票最多的模型（按相似度加权）

### 训练数据

KNN 路由器从以下来源构建数据集：

- 带有质量评分的 Agent 会话日志
- 提示词进化的 A/B 测试结果
- 手动反馈和更正

### 配置

```toml
[router]
strategy = "knn"

[router.knn]
k = 5
embedding_provider = "ollama"
embedding_model = "nomic-embed-text"
min_similarity = 0.6
min_dataset_size = 100
fallback_strategy = "heuristic"
```

### 冷启动

当训练数据不足（低于 `min_dataset_size`）时，KNN 路由器回退到启发式策略。

### 相关页面

- [路由器概览](/zh/prx/router/)
- [启发式路由](#heuristic)
- [Automix 路由](#automix)
- [向量嵌入记忆](/zh/prx/memory/retrieval#embeddings)

---

## Automix 路由 {#automix}

Automix 路由器通过先用便宜模型处理每个查询来优化成本，只在初始响应的置信度低于阈值时才升级到高级模型。

### 工作原理

1. **初始查询** -- 将查询发送到便宜模型
2. **置信度检查** -- 评估响应的置信度分数
3. **按需升级** -- 如果置信度低于阈值，使用高级模型重新查询
4. **返回** -- 返回第一个有置信度的响应

### 置信度评分

置信度基于以下因素评估：

- 响应中自报的置信度
- 犹豫性语言的存在（"我不确定"、"可能是"）
- 响应的 token 级熵
- 工具调用成功率

### 配置

```toml
[router]
strategy = "automix"

[router.automix]
enabled = true
confidence_threshold = 0.7
cheap_model = "anthropic/claude-haiku"
premium_model = "anthropic/claude-opus-4-6"
max_escalations = 1
```

### 成本节省

在典型使用中，Automix 将 60-80% 的查询路由到便宜模型，在保持复杂查询质量的同时实现显著的成本节省。

### 相关页面

- [路由器概览](/zh/prx/router/)
- [启发式路由](#heuristic)
- [KNN 路由](#knn)
