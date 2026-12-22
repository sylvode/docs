---
title: LLM Router
description: Overview of the PRX intelligent LLM router for model selection, cost optimization, and quality balancing.
---
# LLM Router

The PRX router is an intelligent model selection system that automatically chooses the best LLM provider and model for each request. It balances quality, cost, and latency using multiple routing strategies.

## Overview

Instead of always using a single model, the router dynamically selects from configured models based on:

- Query complexity and type
- Model capability scores and Elo ratings
- Cost constraints
- Latency requirements
- Historical performance data

## Routing Strategies

| Strategy | Description | Best For |
|----------|-------------|---------|
| [Heuristic](#heuristic) | Rule-based scoring using query features | Simple setups, predictable behavior |
| [KNN](#knn) | Semantic similarity to past successful queries | Learned routing, high accuracy |
| [Automix](#automix) | Start cheap, escalate on low confidence | Cost optimization |

## Configuration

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

## Related Pages

- [Heuristic Router](#heuristic)
- [KNN Router](#knn)
- [Automix Router](#automix)
- [LLM Providers](/en/prx/providers/)

---

## Heuristic Router {#heuristic}

The heuristic router uses a rule-based scoring system to select the optimal model for each query. It analyzes query features (length, complexity, tool requirements) and matches them against model capability profiles.

### How It Works

1. **Feature extraction** -- analyze the query for length, keyword patterns, and tool requirements
2. **Capability scoring** -- score each model's suitability based on extracted features
3. **Cost weighting** -- apply cost preferences to favor cheaper models for simple queries
4. **Selection** -- choose the highest-scoring model that meets minimum quality thresholds

### Scoring Factors

| Factor | Weight | Description |
|--------|--------|-------------|
| Capability match | 0.4 | Model's ability to handle the query type |
| Elo rating | 0.2 | Historical model performance |
| Cost efficiency | 0.2 | Tokens per dollar |
| Latency | 0.1 | Average response time |
| Context window | 0.1 | Fits the conversation context |

### Configuration

```toml
[router]
strategy = "heuristic"

[router.heuristic]
complexity_threshold = 0.6
prefer_cheap_below = 0.4
elo_weight = 0.2
cost_weight = 0.2
```

### Related Pages

- [Router Overview](/en/prx/router/)
- [KNN Router](#knn)
- [Automix Router](#automix)

---

## KNN Router {#knn}

The KNN (K-Nearest Neighbors) router uses semantic similarity to match incoming queries against a database of historical queries with known optimal model assignments. This enables learned routing that improves over time.

### How It Works

1. **Embed query** -- convert the incoming query to a vector embedding
2. **KNN search** -- find the K most similar past queries in the embedding store
3. **Vote** -- aggregate the model assignments of the K neighbors
4. **Select** -- choose the model with the most votes (weighted by similarity)

### Training Data

The KNN router builds its dataset from:

- Agent session logs with quality ratings
- A/B test results from prompt evolution
- Manual feedback and corrections

### Configuration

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

### Cold Start

When insufficient training data is available (below `min_dataset_size`), the KNN router falls back to the heuristic strategy.

### Related Pages

- [Router Overview](/en/prx/router/)
- [Heuristic Router](#heuristic)
- [Automix Router](#automix)
- [Embeddings Memory](/en/prx/memory/retrieval#embeddings)

---

## Automix Router {#automix}

The Automix router optimizes for cost by starting every query with a cheap model and only escalating to a premium model when the initial response's confidence is below a threshold.

### How It Works

1. **Initial query** -- send the query to the cheap model
2. **Confidence check** -- evaluate the response confidence score
3. **Escalate if needed** -- if confidence is below threshold, re-query with premium model
4. **Return** -- return the first confident response

### Confidence Scoring

Confidence is assessed based on:

- Self-reported confidence in the response
- Presence of hedging language ("I'm not sure", "might be")
- Token-level entropy of the response
- Tool call success rate

### Configuration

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

### Cost Savings

In typical usage, Automix routes 60-80% of queries to the cheap model, achieving significant cost savings while maintaining quality for complex queries.

### Related Pages

- [Router Overview](/en/prx/router/)
- [Heuristic Router](#heuristic)
- [KNN Router](#knn)
