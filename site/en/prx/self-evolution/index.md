---
title: Self-Evolution System
description: Overview of the PRX 3-layer self-evolution system for autonomous agent improvement.
---
# Self-Evolution System

PRX includes a 3-layer self-evolution system that enables agents to autonomously improve their behavior over time. The system continuously analyzes agent performance and applies graduated improvements -- from memory optimization to prompt tuning to strategic policy changes.

## Overview

Self-evolution is organized into three layers, each operating at a different level of abstraction:

| Layer | Scope | Frequency | Risk |
|-------|-------|-----------|------|
| [L1: Memory](#l1-memory) | Memory compaction, topic clustering | Every session | Low |
| [L2: Prompt](#l2-prompt) | System prompt optimization, A/B testing | Daily/weekly | Medium |
| [L3: Strategy](#l3-strategy) | Tool policies, routing rules, governance | Weekly/monthly | High |

## Architecture

```
┌───────────────────────────────────────┐
│         Self-Evolution Engine          │
│                                        │
│  L3: Strategy    ← Low frequency       │
│    ├── Tool policy tuning              │
│    ├── Routing optimization            │
│    └── Governance adjustments          │
│                                        │
│  L2: Prompt      ← Medium frequency    │
│    ├── System prompt refinement        │
│    └── A/B testing framework           │
│                                        │
│  L1: Memory      ← High frequency      │
│    ├── Memory compaction               │
│    └── Topic clustering                │
└───────────────────────────────────────┘
```

## Hands-Free Turn-End `auto-distill` & `autopilot-tick`

Alongside the L1/L2/L3 evolution layers, PRX runs lightweight turn-end and daemon-scheduled operational learning:

- **Turn-End `auto-distill`**: At turn completion, `maybe_distill_turn_outcome` inspects bounded in-turn tool failure and recovery sequences. Secrets are redacted before truncation, task fingerprints are derived from un-enriched canonical user messages for idempotent deduplication, and results are persisted into:
  - **Unified Operational Lessons** (`<workspace>/self/evolve/lessons.json`, inspected via `prx evolution lessons {list,add,feedback,context}`)
  - **Negative-Result Ledger** (`<workspace>/self/evolve/negative_results.jsonl`, inspected via `prx evolution negatives {list,add}`)
- **Daemon Autopilot (`prx evolution autopilot-tick`)**: Scans recurring failure clusters in the `NegativeResultLedger`, runs isolated holdout `benchmark-gate` suites pinned strictly to previously passing baselines (`gate_passed == true`), optionally stages detached git-worktree `s8-loop` proposals (`--use-model --repo`), and records `autopilot_last.json` and `autopilot_history.jsonl`.
- **Private Local Weight Distillation**: Verified PRX trajectories and `auto-distill` recovery records can be exported directly into [Tensvode `tv-train`](/en/tensvode/cli-and-server) for local LoRA / 4-bit NF4 QLoRA fine-tuning.

## Safety First

Every evolution proposal passes through a safety pipeline before execution. See [Safety](/en/prx/self-evolution/pipeline#safety) for details on rollback protection and sanity checks.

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

## Related Pages

- [L1: Memory Compaction](#l1-memory)
- [L2: Prompt Optimization](#l2-prompt)
- [L3: Strategy Tuning](#l3-strategy)
- [Evolution Pipeline](/en/prx/self-evolution/pipeline)
- [Safety & Rollback](/en/prx/self-evolution/pipeline#safety)

---

## L1: Memory Evolution {#l1-memory}

Layer 1 is the most frequent and lowest-risk self-evolution layer. It operates on the agent's memory system, automatically compacting redundant entries and clustering related memories by topic.

### Overview

L1 evolution runs after every session (or on a configurable schedule) and performs:

- **Compaction** -- merge multiple related memory entries into concise summaries
- **Topic clustering** -- group memories by semantic similarity
- **Relevance scoring** -- adjust memory weights based on access frequency
- **Pruning** -- remove memories that have become stale or contradicted

### How It Works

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

### Related Pages

- [Self-Evolution Overview](/en/prx/self-evolution/)
- [Memory Hygiene](/en/prx/memory/retrieval#hygiene)
- [L2: Prompt Optimization](#l2-prompt)

---

## L2: Prompt Evolution {#l2-prompt}

Layer 2 operates at medium frequency to refine the agent's system prompts. It analyzes conversation quality metrics and proposes prompt modifications, testing them through an A/B framework before permanent adoption.

### Overview

L2 evolution addresses:

- **System prompt refinement** -- improve instruction clarity and task coverage
- **Persona tuning** -- adjust tone, verbosity, and communication style
- **Tool usage instructions** -- optimize how tools are described to the LLM
- **A/B testing** -- statistically validate prompt changes before rollout

### A/B Testing Framework

When a prompt modification is proposed, L2 runs both the original and modified prompts in parallel for a configurable evaluation period:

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

### Related Pages

- [Self-Evolution Overview](/en/prx/self-evolution/)
- [L1: Memory Evolution](#l1-memory)
- [L3: Strategy Tuning](#l3-strategy)
- [Safety & Rollback](/en/prx/self-evolution/pipeline#safety)

---

## L3: Strategy Evolution {#l3-strategy}

Layer 3 is the highest-impact and lowest-frequency evolution layer. It modifies the agent's strategic behavior -- tool access policies, LLM routing rules, and governance parameters. Due to its broad impact, L3 changes always require explicit approval.

### Overview

L3 evolution addresses:

- **Tool policy tuning** -- adjust which tools are available and their permission levels
- **Routing optimization** -- refine model selection heuristics based on performance data
- **Governance parameters** -- tune safety thresholds, rate limits, and approval workflows
- **Cost optimization** -- balance quality against resource usage

### How It Works

1. L3 collects aggregate performance data over weeks/months
2. It identifies patterns (e.g., a cheaper model handles 80% of queries adequately)
3. It proposes strategic changes with expected impact analysis
4. Changes are queued for human approval
5. Approved changes are applied with automatic rollback capability

### Configuration

```toml
[self_evolution.l3]
enabled = false
schedule = "monthly"
require_approval = true
rollback_window_hours = 168  # 7 days
max_policy_changes_per_cycle = 3
```

### Related Pages

- [Self-Evolution Overview](/en/prx/self-evolution/)
- [L2: Prompt Optimization](#l2-prompt)
- [Evolution Pipeline](/en/prx/self-evolution/pipeline)
- [Safety & Rollback](/en/prx/self-evolution/pipeline#safety)
