---
title: Causal Tree Engine
description: Overview of the PRX Causal Tree Engine (CTE) — speculative multi-branch prediction with rehearsal, scoring, and automatic circuit breaker.
---
# Causal Tree Engine

The Causal Tree Engine (CTE) is a speculative execution system that evaluates multiple response strategies in parallel before committing to the best one. It integrates into the PRX agent pipeline between intent classification and LLM invocation.

> **Disabled by default.** The CTE is opt-in — set `causal_tree.enabled = true` in your config to activate it.

## How It Works

```text
snapshot → expand → rehearse → score → select → feedback
```

1. **Snapshot** — Captures the current causal state (session context, budget, constraints)
2. **Expand** — Generates candidate branches (e.g., direct answer, tool use, sub-agent delegation)
3. **Rehearse** — Runs lightweight "dry runs" of promising branches in read-only mode
4. **Score** — Ranks branches by a weighted composite of confidence, cost, and latency
5. **Select** — Commits the top-scoring branch if it meets the threshold; otherwise falls back
6. **Feedback** — Logs the decision for observability and future learning

## When to Enable CTE

The CTE adds value for complex, multi-step agent tasks where choosing the wrong approach wastes significant tokens or time. For simple Q&A workloads, the overhead may not be justified.

| Scenario | Recommendation |
|----------|---------------|
| Simple Q&A, casual chat | Leave CTE **disabled** |
| Multi-step tool use workflows | Enable CTE |
| Autonomous agent tasks (Xin/evolution) | Enable CTE |
| Cost-sensitive deployments | Enable CTE with tight `extra_token_ratio_limit` |

## Quick Start

Add to your PRX config file (`~/.openprx/config.toml`):

```toml
[causal_tree]
enabled = true
```

All other parameters have sensible defaults. See [Configuration Reference](#configuration) for the full parameter list.

## Architecture

```text
                    ┌──────────────────────────────┐
                    │       CausalTreeEngine        │
                    │      (pipeline orchestrator)   │
                    └──┬───┬───┬───┬───┬───┬───────┘
                       │   │   │   │   │   │
              Snapshot Expand Rehearse Score Select Feedback
                 │      │      │      │     │      │
                 ▼      ▼      ▼      ▼     ▼      ▼
              State  Expander  Engine Scorer Selector Writer
```

All components are injected via `Arc<dyn Trait>` for runtime polymorphism. The engine uses **composition** rather than a super-trait to avoid a "God Object" pattern.

## Circuit Breaker

The CTE includes a built-in circuit breaker to prevent cascading failures:

- After `circuit_breaker_threshold` consecutive failures (default: 5), the CTE trips and all requests bypass it
- After `circuit_breaker_cooldown_secs` (default: 60s), the circuit breaker allows a retry
- A single successful run resets the failure counter

## Metrics

The CTE tracks key performance indicators:

| Metric | Description |
|--------|-------------|
| `hit_at_1_ratio` | Fraction of runs where the first-ranked branch was correct |
| `hit_at_3_ratio` | Fraction where the correct branch was in top-3 |
| `wasted_speculation_ratio` | Rehearsals performed but not used |
| `commit_success_rate` | Successful commit percentage |
| `avg_extra_latency_ms` | Average additional latency per run |
| `circuit_breaker_trips` | Number of times the circuit breaker tripped |

Enable metrics with `causal_tree.write_metrics = true` (default).

## Related Pages

- [Configuration Reference](#configuration)
- [Agent Runtime](/en/prx/agent/runtime)
- [LLM Router](/en/prx/router/)
- [Observability](/en/prx/observability/)

---

## CTE Configuration Reference {#configuration}

The Causal Tree Engine is configured via the `[causal_tree]` section in your PRX config file.

> **The CTE is disabled by default.** All parameters below only take effect when `causal_tree.enabled = true`.

### Full Example

```toml
[causal_tree]
enabled = true                  # Master switch (default: false)

# Scoring weights (must sum to 1.0)
w_confidence = 0.50             # Weight for confidence dimension
w_cost = 0.25                   # Weight for cost penalty
w_latency = 0.25                # Weight for latency penalty

# Logging
write_decision_log = true       # Log every CTE decision (default: true)
write_metrics = true            # Collect CTE metrics (default: true)

[causal_tree.policy]
max_branches = 3                # Max candidate branches to expand
commit_threshold = 0.62         # Minimum score to commit a branch
extra_token_ratio_limit = 0.35  # Max CTE overhead as ratio of baseline tokens
extra_latency_budget_ms = 300   # Max additional latency budget (ms)
rehearsal_timeout_ms = 5000     # Per-rehearsal timeout (ms)
default_side_effect_mode = "read_only"  # Rehearsal side-effect mode
circuit_breaker_threshold = 5   # Consecutive failures to trip breaker
circuit_breaker_cooldown_secs = 60  # Cooldown before retry (seconds)
```

### Parameter Reference

#### Top-Level Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `enabled` | bool | `false` | Master switch. When `false`, the CTE is completely bypassed. |
| `w_confidence` | f32 | `0.50` | Scoring weight for the confidence dimension. Higher values favor branches the model is more confident about. |
| `w_cost` | f32 | `0.25` | Scoring weight for cost penalty. Higher values penalize expensive branches more. |
| `w_latency` | f32 | `0.25` | Scoring weight for latency penalty. Higher values penalize slow branches more. |
| `write_decision_log` | bool | `true` | When enabled, emits a structured log entry for every CTE decision via `tracing::info!`. |
| `write_metrics` | bool | `true` | When enabled, collects CTE performance metrics (hit ratios, latency, etc.). |

#### Policy Parameters (`[causal_tree.policy]`)

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `max_branches` | usize | `3` | Maximum number of candidate branches the expander will generate per request. |
| `commit_threshold` | f32 | `0.62` | Minimum composite score required to commit a branch. Branches below this score are rejected. |
| `extra_token_ratio_limit` | f32 | `0.35` | Maximum ratio of extra tokens consumed by CTE overhead relative to the baseline request. Exceeding this triggers degradation. |
| `extra_latency_budget_ms` | u64 | `300` | Maximum additional latency (in milliseconds) the CTE pipeline is allowed to add. |
| `rehearsal_timeout_ms` | u64 | `5000` | Timeout for a single rehearsal run in milliseconds. |
| `default_side_effect_mode` | string | `"read_only"` | Side-effect mode for rehearsals. Options: `"read_only"`, `"dry_run"`, `"live"`. |
| `circuit_breaker_threshold` | u32 | `5` | Number of consecutive CTE failures before the circuit breaker trips. |
| `circuit_breaker_cooldown_secs` | u64 | `60` | Duration in seconds the circuit breaker stays open before allowing a retry. |

#### Scoring Weights

The three scoring weights (`w_confidence`, `w_cost`, `w_latency`) should sum to `1.0`. The composite score for each branch is calculated as:

```
score = w_confidence * confidence - w_cost * normalized_cost - w_latency * normalized_latency
```

**Tuning tips:**

- **Cost-sensitive** — Increase `w_cost` (e.g., `0.40`) and decrease `w_confidence` (e.g., `0.40`)
- **Latency-sensitive** — Increase `w_latency` (e.g., `0.40`)
- **Quality-first** — Increase `w_confidence` (e.g., `0.70`) and decrease others

#### Side-Effect Modes

| Mode | Description |
|------|-------------|
| `read_only` | Rehearsals cannot perform any write operations. Safest option. |
| `dry_run` | Rehearsals simulate writes but don't persist them. |
| `live` | Rehearsals can perform real writes. Use with caution. |

### Minimal Configuration

To enable CTE with all defaults:

```toml
[causal_tree]
enabled = true
```

### Related Pages

- [Causal Tree Engine Overview](/en/prx/causal-tree/)
- [Full Configuration Reference](/en/prx/config/reference)
