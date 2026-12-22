---
title: Routeur LLM
description: Apercu du routeur LLM intelligent de PRX pour la selection de modeles, l'optimisation des couts et l'equilibrage de la qualite.
---
# Routeur LLM

Le routeur PRX est un systeme intelligent de selection de modeles qui choisit automatiquement le meilleur fournisseur et modele LLM pour chaque requete. Il equilibre qualite, cout et latence en utilisant plusieurs strategies de routage.

## Apercu

Au lieu d'utiliser toujours un seul modele, le routeur selectionne dynamiquement parmi les modeles configures en fonction de :

- La complexite et le type de la requete
- Les scores de capacite et classements Elo des modeles
- Les contraintes de cout
- Les exigences de latence
- Les donnees de performance historiques

## Strategies de routage

| Strategie | Description | Ideal pour |
|-----------|-------------|------------|
| [Heuristique](#heuristic) | Scoring base sur des regles utilisant les caracteristiques de la requete | Configurations simples, comportement previsible |
| [KNN](#knn) | Similarite semantique avec les requetes passees reussies | Routage appris, haute precision |
| [Automix](#automix) | Commencer economique, escalader en cas de faible confiance | Optimisation des couts |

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

## Pages associees

- [Routeur heuristique](#heuristic)
- [Routeur KNN](#knn)
- [Routeur Automix](#automix)
- [Fournisseurs LLM](/fr/prx/providers/)

---

## Heuristic Router {#heuristic}

The heuristic router uses a rule-based scoring system to select the optimal model for each query. It analyzes query features (length, complexity, tool requirements) and matches them against model capability profiles.

### Fonctionnement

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

### Voir aussi Pages

- [Router Overview](/fr/prx/router/)
- [KNN Router](#knn)
- [Automix Router](#automix)

---

## KNN Router {#knn}

The KNN (K-Nearest Neighbors) router uses semantic similarity to match incoming interroge against a database of historical interroge with known optimal model assignments. Cela permet learned routing that improves over time.

### Fonctionnement

1. **Embed query** -- convert the incoming query vers un vector embedding
2. **KNN search** -- find the K most similar past interroge in the embedding store
3. **Vote** -- aggregate the model assignments of the K neighbors
4. **Select** -- choose the model avec le most votes (weighted by similarity)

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

When insufficient training data est disponible (below `min_dataset_size`), the KNN router falls back vers le heuristic strategy.

### Voir aussi Pages

- [Router Overview](/fr/prx/router/)
- [Heuristic Router](#heuristic)
- [Automix Router](#automix)
- [Embeddings Memory](/fr/prx/memory/retrieval#embeddings)

---

## Automix Router {#automix}

The Automix router optimizes for cost by starting every query avec un cheap model and only escalating vers un premium model lorsque le initial response's confidence is below a threshold.

### Fonctionnement

1. **Initial query** -- send the query vers le cheap model
2. **Confidence check** -- evaluate la reponse confidence score
3. **Escalate if needed** -- if confidence is below threshold, re-query with premium model
4. **Retour** -- retour the first confident response

### Confidence Scoring

Confidence is assessed based on:

- Self-reported confidence in la reponse
- Presence of hedging language ("I'm not sure", "pourrait etre")
- Token-level entropy of la reponse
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

In typical usage, Automix route 60-80% of interroge vers le cheap model, achieving significant cost savings tandis que maintaining quality for complex queries.

### Voir aussi Pages

- [Router Overview](/fr/prx/router/)
- [Heuristic Router](#heuristic)
- [KNN Router](#knn)
