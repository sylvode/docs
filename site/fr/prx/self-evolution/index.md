---
title: Systeme d'auto-evolution
description: Apercu du systeme d'auto-evolution a 3 couches de PRX pour l'amelioration autonome des agents.
---
# Systeme d'auto-evolution

PRX inclut un systeme d'auto-evolution a 3 couches qui permet aux agents d'ameliorer leur comportement de maniere autonome au fil du temps. Le systeme analyse en continu les performances de l'agent et applique des ameliorations graduees -- de l'optimisation de la memoire au reglage des prompts en passant par les changements de politique strategique.

## Apercu

L'auto-evolution est organisee en trois couches, chacune operant a un niveau d'abstraction different :

| Couche | Portee | Frequence | Risque |
|--------|--------|-----------|--------|
| [L1 : Memoire](#l1-memory) | Compactage de memoire, regroupement par sujet | Chaque session | Faible |
| [L2 : Prompt](#l2-prompt) | Optimisation du prompt systeme, tests A/B | Quotidien/hebdomadaire | Moyen |
| [L3 : Strategie](#l3-strategy) | Politiques d'outils, regles de routage, gouvernance | Hebdomadaire/mensuel | Eleve |

## Architecture

```
┌───────────────────────────────────────┐
│      Moteur d'auto-evolution          │
│                                        │
│  L3 : Strategie  ← Frequence basse    │
│    ├── Reglage des politiques d'outils │
│    ├── Optimisation du routage         │
│    └── Ajustements de gouvernance      │
│                                        │
│  L2 : Prompt     ← Frequence moyenne   │
│    ├── Affinement du prompt systeme    │
│    └── Framework de tests A/B          │
│                                        │
│  L1 : Memoire    ← Frequence elevee    │
│    ├── Compactage de memoire           │
│    └── Regroupement par sujet          │
└───────────────────────────────────────┘
```

## La securite d'abord

Chaque proposition d'evolution passe par un pipeline de securite avant execution. Consultez [Securite](/fr/prx/self-evolution/pipeline#safety) pour les details sur la protection par rollback et les verifications de coherence.

## Configuration

```toml
[self_evolution]
enabled = false  # opt-in only
auto_apply = false  # require manual approval by default

[self_evolution.l1]
enabled = true
schedule = "after_session"

[self_evolution.l2]
enabled = false
schedule = "weekly"

[self_evolution.l3]
enabled = false
schedule = "monthly"
require_approval = true
```

## Pages associees

- [L1 : Compactage de memoire](#l1-memory)
- [L2 : Optimisation des prompts](#l2-prompt)
- [L3 : Reglage strategique](#l3-strategy)
- [Pipeline d'evolution](/fr/prx/self-evolution/pipeline)
- [Securite et rollback](/fr/prx/self-evolution/pipeline#safety)

---

## L1: Memory Evolution {#l1-memory}

Layer 1 est le plus frequent and lowest-risk self-evolution layer. It opere on la reponse de l'agent systeme de memoire, automatically compacting redundant entries and clustering related memories by topic.

### Apercu

L'evolution L1 s'execute apres chaque session (or sur un configurable schedule) et effectue :

- **Compaction** -- merge multiple related memory entries into concise summaries
- **Topic clustering** -- group memories by semantic similarity
- **Relevance scoring** -- adjust memory weights based on access frequency
- **Pruning** -- supprimer les souvenirs devenus obsoletes ou contredits

### Fonctionnement

1. After a session ends, L1 analyzes the newly stored memories
2. It identifies clusters of related entries using embedding similarity
3. Clusters that exceed a size threshold are compacted into summaries
4. Memory relevance scores are updated based on recall frequency

### Configuration

```toml
[self_evolution.l1]
enabled = true
schedule = "after_session"  # or "hourly", "daily"
compaction_threshold = 10
cluster_similarity = 0.8
min_access_count = 2
```

### Voir aussi Pages

- [Self-Evolution Overview](/fr/prx/self-evolution/)
- [Memory Hygiene](/fr/prx/memory/retrieval#hygiene)
- [L2: Prompt Optimization](#l2-prompt)

---

## L2: Prompt Evolution {#l2-prompt}

Layer 2 opere at medium frequency to refine la reponse de l'agent system prompts. It analyzes conversation quality metrics and proposes prompt modifications, testing them via unn A/B framework before permanent adoption.

### Apercu

L2 evolution addresses:

- **System prompt refinement** -- improve instruction clarity and task coverage
- **Persona tuning** -- adjust tone, verbosity, and communication style
- **Tool usage instructions** -- optimize how tools are described to le LLM
- **A/B testing** -- statistically validate prompt changes before rollout

### A/B Testing Framework

When a prompt modification is proposed, L2 runs both the original and modified prompts in parallel pour un configurable evaluation period:

1. **Split traffic** -- alternate between original and candidate prompts
2. **Collect metrics** -- track task completion, user satisfaction, tool usage efficiency
3. **Statistical test** -- apply significance testing to determine the winner
4. **Promote or rollback** -- adopt the winner or keep the original

### Configuration

```toml
[self_evolution.l2]
enabled = false
schedule = "weekly"
min_samples = 50
confidence_level = 0.95
max_concurrent_experiments = 2
```

### Voir aussi Pages

- [Self-Evolution Overview](/fr/prx/self-evolution/)
- [L1: Memory Evolution](#l1-memory)
- [L3: Strategy Tuning](#l3-strategy)
- [Safety & Rollback](/fr/prx/self-evolution/pipeline#safety)

---

## L3: Strategy Evolution {#l3-strategy}

Layer 3 is the highest-impact and lowest-frequency evolution layer. It modifies la reponse de l'agent strategic behavior -- tool access policies, LLM routing rules, and governance parameters. Due to its broad impact, L3 changes always require explicit approval.

### Apercu

L3 evolution addresses:

- **Tool policy tuning** -- adjust which tools sont disponibles and their permission levels
- **Routing optimization** -- refine model selection heuristics based on performance data
- **Governance parameters** -- tune safety thresholds, rate limits, and approval workflows
- **Cost optimization** -- balance quality against resource usage

### Fonctionnement

1. L3 collects aggregate performance data over weeks/months
2. It identifies patterns (e.g., a cheaper model handles 80% of interroge adequately)
3. It proposes strategic changes with expected impact analysis
4. Changes are queued for approbation humaine
5. Approved changes are applied avec unutomatic rollback capability

### Configuration

```toml
[self_evolution.l3]
enabled = false
schedule = "monthly"
require_approval = true
rollback_window_hours = 168  # 7 days
max_policy_changes_per_cycle = 3
```

### Voir aussi Pages

- [Self-Evolution Overview](/fr/prx/self-evolution/)
- [L2: Prompt Optimization](#l2-prompt)
- [Evolution Pipeline](/fr/prx/self-evolution/pipeline)
- [Safety & Rollback](/fr/prx/self-evolution/pipeline#safety)
