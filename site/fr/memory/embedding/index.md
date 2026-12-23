---
title: Moteur d'embedding
description: "Présentation du moteur d'embedding Memory, abstraction du fournisseur et comment les vecteurs sémantiques alimentent la récupération de mémoire."
---
# Moteur d'embedding

Le moteur d'embedding est le fondement de la capacité de récupération sémantique de Memory. Il convertit les textes de mémoire en vecteurs de haute dimension qui capturent le sens, permettant une recherche basée sur la similarité qui va au-delà de la correspondance par mots-clés.

## Fonctionnement

Lorsqu'une mémoire est stockée avec l'embedding activé, Memory :

1. Envoie le texte de la mémoire au fournisseur d'embedding configuré.
2. Reçoit une représentation vectorielle (typiquement 768--3072 dimensions).
3. Stocke le vecteur aux côtés des métadonnées de la mémoire.
4. Utilise le vecteur pour la recherche par similarité cosinus lors du rappel.

```mermaid
graph LR
    TEXT["Texte de mémoire"] --> PROVIDER["Fournisseur d'embedding<br/>Jina | OpenAI | Gemini"]
    PROVIDER --> VECTOR["Vecteur flottant<br/>[0.012, -0.034, ...]"]
    VECTOR --> STORE["Stockage vectoriel"]
    QUERY["Requête de rappel"] --> QPROVIDER["Même fournisseur"]
    QPROVIDER --> QVECTOR["Vecteur de requête"]
    QVECTOR --> SEARCH["Similarité cosinus"]
    STORE --> SEARCH
    SEARCH --> RESULTS["Résultats classés"]
```

## Architecture du fournisseur

Le crate `prx-memory-embed` définit un trait de fournisseur que tous les backends d'embedding implémentent. Cette conception permet de changer de fournisseur sans modifier le code de l'application.

Fournisseurs pris en charge :

| Fournisseur | Clé d'environnement | Description |
|----------|----------------|-------------|
| Compatible OpenAI | `PRX_EMBED_PROVIDER=openai-compatible` | Toute API compatible OpenAI (OpenAI, Azure, serveurs locaux) |
| Jina | `PRX_EMBED_PROVIDER=jina` | Modèles d'embedding Jina AI |
| Gemini | `PRX_EMBED_PROVIDER=gemini` | Modèles d'embedding Google Gemini |

## Configuration

Définissez le fournisseur et les identifiants via des variables d'environnement :

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_api_key
PRX_EMBED_MODEL=jina-embeddings-v3
PRX_EMBED_BASE_URL=https://api.jina.ai  # optionnel, pour les points de terminaison personnalisés
```

::: tip Clés de fallback du fournisseur
Si `PRX_EMBED_API_KEY` n'est pas défini, le système revient aux clés spécifiques au fournisseur :
- Jina : `JINA_API_KEY`
- Gemini : `GEMINI_API_KEY`
:::

## Quand activer les embeddings

| Scénario | Embeddings nécessaires ? |
|----------|--------------------|
| Petit ensemble de mémoire (<100 entrées) | Optionnel -- la recherche lexicale peut suffire |
| Grand ensemble de mémoire (1000+ entrées) | Recommandé -- la similarité vectorielle améliore grandement le rappel |
| Requêtes en langage naturel | Recommandé -- capture le sens sémantique |
| Filtrage exact par étiquette/portée | Non requis -- la recherche lexicale gère cela |
| Rappel multilingue | Recommandé -- les modèles multilingues fonctionnent dans plusieurs langues |

## Caractéristiques de performance

- **Latence :** 50--200ms par appel d'embedding selon le fournisseur et le modèle.
- **Mode batch :** Regroupez plusieurs textes dans un seul appel API pour réduire les allers-retours.
- **Mise en cache locale :** Les vecteurs sont stockés localement et réutilisés ; seules les mémoires nouvelles ou modifiées nécessitent des appels d'embedding.
- **Benchmark 100k :** Récupération p95 sous 123ms pour rappel lexical+importance+récence sur 100 000 entrées (sans appels réseau).

## Étapes suivantes

- [Modèles pris en charge](#embedding-models) -- Comparaison détaillée des modèles
- [Traitement par lots](#batch-processing) -- Embedding en masse efficace
- [Reranking](#reranking) -- Reranking en deuxième étape pour une meilleure précision

---

## Modèles d'embedding pris en charge {#embedding-models}

Memory prend en charge trois familles de fournisseurs d'embedding. Chaque fournisseur se connecte via l'interface d'adaptateur unifiée du crate `prx-memory-embed`.

### Compatible OpenAI

Toute API qui suit le format de point de terminaison d'embedding OpenAI (`/v1/embeddings`) peut être utilisée. Cela inclut OpenAI lui-même, Azure OpenAI et les serveurs d'inférence locaux.

```bash
PRX_EMBED_PROVIDER=openai-compatible
PRX_EMBED_API_KEY=your_openai_key
PRX_EMBED_MODEL=text-embedding-3-small
PRX_EMBED_BASE_URL=https://api.openai.com  # optionnel
```

| Modèle | Dimensions | Notes |
|-------|-----------|-------|
| `text-embedding-3-small` | 1536 | Bon équilibre qualité/coût |
| `text-embedding-3-large` | 3072 | Meilleure qualité, coût plus élevé |
| `text-embedding-ada-002` | 1536 | Modèle hérité |

::: tip Inférence locale
Pour les déploiements sensibles à la confidentialité, pointez `PRX_EMBED_BASE_URL` vers un serveur d'inférence local exécutant un modèle d'embedding open source (par exemple, via Ollama, vLLM ou text-embeddings-inference).
:::

### Jina AI

Jina propose des modèles d'embedding multilingues de haute qualité optimisés pour les tâches de récupération.

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3
```

| Modèle | Dimensions | Notes |
|-------|-----------|-------|
| `jina-embeddings-v3` | 1024 | Dernier modèle multilingue |
| `jina-embeddings-v2-base-en` | 768 | Optimisé pour l'anglais |
| `jina-embeddings-v2-base-code` | 768 | Optimisé pour le code |

::: info Clé de fallback
Si `PRX_EMBED_API_KEY` n'est pas défini, le système vérifie `JINA_API_KEY` en fallback.
:::

### Google Gemini

Les modèles d'embedding Gemini sont disponibles via l'API Google AI.

```bash
PRX_EMBED_PROVIDER=gemini
PRX_EMBED_API_KEY=your_gemini_key
PRX_EMBED_MODEL=text-embedding-004
```

| Modèle | Dimensions | Notes |
|-------|-----------|-------|
| `text-embedding-004` | 768 | Modèle actuel recommandé |
| `embedding-001` | 768 | Modèle hérité |

::: info Clé de fallback
Si `PRX_EMBED_API_KEY` n'est pas défini, le système vérifie `GEMINI_API_KEY` en fallback.
:::

### Choisir un modèle

| Priorité | Modèle recommandé | Fournisseur |
|----------|-------------------|----------|
| Meilleure qualité | `text-embedding-3-large` | Compatible OpenAI |
| Meilleur pour le code | `jina-embeddings-v2-base-code` | Jina |
| Multilingue | `jina-embeddings-v3` | Jina |
| Confidentialité / local | Tout modèle local via `openai-compatible` | Auto-hébergé |
| Rentable | `text-embedding-3-small` | Compatible OpenAI |

### Changer de modèle

Lors du changement de modèle d'embedding, les vecteurs existants deviennent incompatibles avec l'espace vectoriel du nouveau modèle. Utilisez l'outil `memory_reembed` pour ré-embéder toutes les mémoires stockées avec le nouveau modèle :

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
Le ré-embedding nécessite des appels API pour chaque mémoire stockée. Pour les grandes bases de données, cela peut prendre un temps significatif et entraîner des coûts API. Planifiez le ré-embedding pendant les périodes de faible utilisation.
:::

### Étapes suivantes

- [Traitement par lots](#batch-processing) -- Embedding en masse efficace
- [Modèles de reranking](#reranking-models) -- Options de modèles de reranking en deuxième étape
- [Référence de configuration](/fr/memory/configuration/) -- Toutes les variables d'environnement

---

## Traitement par lots {#batch-processing}

Lorsque vous travaillez avec de grands ensembles de mémoire, embéder un texte à la fois est inefficace. Memory prend en charge l'embedding par lots pour réduire les allers-retours API et améliorer le débit.

### Fonctionnement de l'embedding par lots

Au lieu de faire des appels API individuels pour chaque mémoire, le traitement par lots regroupe plusieurs textes en une seule requête. La plupart des fournisseurs d'embedding prennent en charge des tailles de lot de 100--2048 textes par appel.

```mermaid
graph LR
    subgraph Individual["Individuel (lent)"]
        T1["Texte 1"] --> API1["Appel API 1"]
        T2["Texte 2"] --> API2["Appel API 2"]
        T3["Texte 3"] --> API3["Appel API 3"]
    end

    subgraph Batch["Par lots (rapide)"]
        B1["Texte 1"] --> BATCH["Appel API unique"]
        B2["Texte 2"] --> BATCH
        B3["Texte 3"] --> BATCH
    end
```

### Cas d'utilisation

#### Import initial

Lors de l'importation d'un grand ensemble de connaissances existantes, utilisez `memory_import` pour charger les mémoires et déclencher l'embedding par lots :

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_import",
    "arguments": {
      "data": "... JSON de mémoire exporté ..."
    }
  }
}
```

#### Ré-embedding après changement de modèle

Lors du passage à un nouveau modèle d'embedding, l'outil `memory_reembed` traite toutes les mémoires stockées en lots :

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

#### Compactage du stockage

L'outil `memory_compact` optimise le stockage et peut déclencher le ré-embedding pour les entrées avec des vecteurs obsolètes ou manquants :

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

### Conseils de performance

| Conseil | Description |
|-----|-------------|
| Utilisez des fournisseurs compatibles avec les lots | Jina et les points de terminaison compatibles OpenAI prennent en charge de grandes tailles de lot |
| Planifiez pendant les faibles utilisations | Les opérations par lots rivalisent pour le même quota API que les requêtes en temps réel |
| Surveillez via les métriques | Utilisez le point de terminaison `/metrics` pour suivre les comptages d'appels d'embedding et les latences |
| Choisissez des modèles efficaces | Les modèles plus petits (768 dimensions) s'embédent plus rapidement que les plus grands (3072 dimensions) |

### Limitation de débit

La plupart des fournisseurs d'embedding imposent des limites de débit. Memory gère les réponses de limite de débit (HTTP 429) avec un backoff automatique. Si vous rencontrez une limitation de débit persistante :

- Réduisez la taille des lots en traitant moins de mémoires à la fois.
- Utilisez un fournisseur avec des limites de débit plus élevées.
- Répartissez les opérations par lots sur une fenêtre de temps plus longue.

::: tip
Pour les opérations de ré-embedding à grande échelle, envisagez d'utiliser un serveur d'inférence local pour éviter entièrement les limites de débit. Définissez `PRX_EMBED_PROVIDER=openai-compatible` et pointez `PRX_EMBED_BASE_URL` vers votre serveur local.
:::

### Étapes suivantes

- [Modèles pris en charge](#embedding-models) -- Choisir le bon modèle d'embedding
- [Backends de stockage](/fr/memory/storage/) -- Où les vecteurs sont stockés
- [Référence de configuration](/fr/memory/configuration/) -- Toutes les variables d'environnement

---

## Moteur de reranking {#reranking}

Le reranking est une étape optionnelle de récupération en deuxième étape qui réordonne les résultats candidats à l'aide d'un modèle cross-encoder dédié. Bien que la récupération basée sur l'embedding soit rapide, elle opère sur des vecteurs pré-calculés qui peuvent ne pas capturer la pertinence fine. Le reranking applique un modèle plus puissant à un ensemble candidat plus petit, améliorant significativement la précision.

### Fonctionnement

1. **Première étape (récupération) :** La recherche par similarité vectorielle retourne un large ensemble de candidats (par exemple, le top 50).
2. **Deuxième étape (reranking) :** Un modèle cross-encoder score chaque candidat par rapport à la requête, produisant un classement raffiné.
3. **Résultat final :** Les top-k résultats rerankés sont retournés à l'appelant.

```mermaid
graph LR
    QUERY["Requête de rappel"] --> EMBED["Recherche par embedding<br/>Top 50 candidats"]
    EMBED --> RERANK["Rerankeur<br/>Scoring cross-encoder"]
    RERANK --> RESULTS["Top-K reranké"]
```

### Pourquoi le reranking est important

| Métrique | Sans reranking | Avec reranking |
|--------|-------------------|----------------|
| Couverture de rappel | Élevée (récupération large) | Identique (inchangée) |
| Précision au top-5 | Modérée | Significativement améliorée |
| Latence | Plus faible (~50ms) | Plus élevée (~150ms supplémentaires) |
| Coût API | Embedding uniquement | Embedding + reranking |

Le reranking est le plus utile quand :

- Votre base de mémoire est grande (1000+ entrées).
- Les requêtes sont ambiguës ou en langage naturel.
- La précision en tête de la liste de résultats est plus importante que la latence.

### Fournisseurs pris en charge

| Fournisseur | Valeur de config | Description |
|----------|-------------|-------------|
| Jina | `PRX_RERANK_PROVIDER=jina` | Modèles de rerankeur Jina AI |
| Cohere | `PRX_RERANK_PROVIDER=cohere` | API de reranking Cohere |
| Pinecone | `PRX_RERANK_PROVIDER=pinecone` | Service de reranking Pinecone |
| Compatible Pinecone | `PRX_RERANK_PROVIDER=pinecone-compatible` | Points de terminaison compatibles Pinecone personnalisés |
| Aucun | `PRX_RERANK_PROVIDER=none` | Désactiver le reranking |

### Configuration

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

::: tip Clés de fallback du fournisseur
Si `PRX_RERANK_API_KEY` n'est pas défini, le système revient aux clés spécifiques au fournisseur :
- Jina : `JINA_API_KEY`
- Cohere : `COHERE_API_KEY`
- Pinecone : `PINECONE_API_KEY`
:::

### Désactiver le reranking

Pour fonctionner sans reranking, omettez la variable `PRX_RERANK_PROVIDER` ou définissez-la explicitement :

```bash
PRX_RERANK_PROVIDER=none
```

Le rappel fonctionne toujours en utilisant la correspondance lexicale et la similarité vectorielle sans l'étape de reranking.

### Étapes suivantes

- [Modèles de reranking](#reranking-models) -- Comparaison détaillée des modèles
- [Moteur d'embedding](/fr/memory/embedding/) -- Récupération en première étape
- [Référence de configuration](/fr/memory/configuration/) -- Toutes les variables d'environnement

---

## Modèles de reranking {#reranking-models}

Memory prend en charge plusieurs fournisseurs de reranking via le crate `prx-memory-rerank`. Chaque fournisseur implémente le même trait d'adaptateur, permettant un changement transparent.

### Jina AI

Jina propose des modèles de reranking cross-encoder avec support multilingue.

```bash
PRX_RERANK_PROVIDER=jina
PRX_RERANK_API_KEY=your_jina_key
PRX_RERANK_MODEL=jina-reranker-v2-base-multilingual
```

| Modèle | Notes |
|-------|-------|
| `jina-reranker-v2-base-multilingual` | Cross-encoder multilingue |
| `jina-reranker-v1-base-en` | Optimisé pour l'anglais |

::: info
Le reranking Jina peut utiliser la même clé API que l'embedding Jina. Définissez `JINA_API_KEY` une fois pour couvrir les deux.
:::

### Cohere

Cohere propose un reranking de haute qualité via leur API Rerank.

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

| Modèle | Notes |
|-------|-------|
| `rerank-v3.5` | Dernier modèle, meilleure qualité |
| `rerank-english-v3.0` | Optimisé pour l'anglais |
| `rerank-multilingual-v3.0` | Support multilingue |

### Pinecone

Pinecone propose le reranking dans le cadre de leur API d'inférence.

```bash
PRX_RERANK_PROVIDER=pinecone
PRX_RERANK_API_KEY=your_pinecone_key
PRX_RERANK_MODEL=bge-reranker-v2-m3
```

Pour les points de terminaison compatibles Pinecone personnalisés :

```bash
PRX_RERANK_PROVIDER=pinecone-compatible
PRX_RERANK_API_KEY=your_key
PRX_RERANK_ENDPOINT=https://your-endpoint.example.com
PRX_RERANK_API_VERSION=2025-01
```

### Choisir un rerankeur

| Priorité | Fournisseur recommandé | Modèle |
|----------|---------------------|-------|
| Meilleure qualité | Cohere | `rerank-v3.5` |
| Multilingue | Jina | `jina-reranker-v2-base-multilingual` |
| Intégré avec Pinecone | Pinecone | `bge-reranker-v2-m3` |
| Pas de reranking nécessaire | -- | `PRX_RERANK_PROVIDER=none` |

### Combiner embedding et reranking

Une configuration haute qualité courante associe les embeddings Jina avec le reranking Cohere :

```bash
# Embedding
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3

# Reranking
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

Cette configuration exploite les embeddings multilingues rapides de Jina pour une récupération large et le rerankeur haute précision de Cohere pour l'ordonnancement final.

### Étapes suivantes

- [Modèles d'embedding](#embedding-models) -- Options de modèles d'embedding en première étape
- [Référence de configuration](/fr/memory/configuration/) -- Toutes les variables d'environnement
