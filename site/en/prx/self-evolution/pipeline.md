---
title: Evolution Pipeline
description: The 4-stage self-evolution pipeline in PRX -- gate, analyze, judge, execute.
---
# Evolution Pipeline

Every self-evolution proposal in PRX passes through a 4-stage pipeline: gate, analyze, judge, and execute. This pipeline ensures that changes are well-reasoned, safe, and reversible.

## Pipeline Stages

```
┌────────┐    ┌─────────┐    ┌────────┐    ┌─────────┐
│  Gate  │───►│ Analyze │───►│ Judge  │───►│ Execute │
└────────┘    └─────────┘    └────────┘    └─────────┘
```

### 1. Gate

The gate stage determines whether an evolution cycle should trigger. It checks:

- Schedule conditions (time-based triggers)
- Data sufficiency (enough samples for analysis)
- System health (no active incidents)
- Rate limits (maximum changes per time window)

### 2. Analyze

The analysis stage examines collected data to identify improvement opportunities:

- Performance metrics aggregation
- Pattern detection and anomaly identification
- Comparison against baselines
- Proposal generation with expected impact estimates

### 3. Judge

The judgment stage evaluates proposals for safety and correctness:

- Sanity checks against predefined invariants
- Risk assessment scoring
- Conflict detection with existing policies
- Approval routing (automatic for L1, manual for L3)

### 4. Execute

The execution stage applies approved changes:

- Create a rollback snapshot
- Apply the change atomically
- Monitor for regression signals
- Auto-rollback if sanity checks fail

## Configuration

```toml
[self_evolution.pipeline]
gate_check_interval_secs = 3600
min_data_points = 100
health_check_url = "http://localhost:3120/health"
```

## Related Pages

- [Self-Evolution Overview](/en/prx/self-evolution/)
- [Safety & Rollback](#safety)

---

## Evolution Safety {#safety}

Safety is the top priority of the self-evolution system. Every change includes rollback capability, pre/post sanity checks, and automatic regression detection to prevent harmful modifications.

### Safety Mechanisms

#### Rollback Protection

Every evolution change creates a snapshot before application. If issues are detected, the system can instantly revert to the previous state:

- **Automatic rollback** -- triggered when post-change sanity checks fail
- **Manual rollback** -- available via CLI for human-initiated reversions
- **Time-based rollback** -- changes auto-revert if not explicitly confirmed within the rollback window

#### Sanity Checks

Before and after every change, the system validates:

- Core functionality still works (smoke tests)
- Safety invariants are maintained (e.g., no security policy weakening)
- Performance metrics remain within acceptable bounds
- No circular dependencies or conflicting rules

#### Regression Detection

After a change is applied, the system monitors key metrics for a configurable period:

- Task completion rate
- Error rate
- Average response quality
- User satisfaction signals

If any metric degrades beyond a threshold, the change is automatically rolled back.

### Configuration

```toml
[self_evolution.safety]
rollback_enabled = true
rollback_window_hours = 168  # 7 days
sanity_check_timeout_secs = 30
regression_monitoring_hours = 24
max_regression_threshold = 0.1  # 10% degradation triggers rollback
```

### CLI Commands

```bash
prx evolution status          # View active evolution state
prx evolution rollback        # Rollback the last change
prx evolution history         # View evolution history
prx evolution approve <id>    # Approve a pending proposal
```

### Related Pages

- [Self-Evolution Overview](/en/prx/self-evolution/)
- [Evolution Pipeline](/en/prx/self-evolution/pipeline)
- [Security Policy Engine](/en/prx/security/policy-engine)

---

## Decision Log {#decision-log}

Every decision made during a self-evolution cycle is recorded in a structured decision log. This log provides a complete audit trail of what the evolution system decided, why it decided it, and what happened as a result -- enabling post-hoc analysis, debugging, and safe rollback.

### Overview

The decision log captures the full lifecycle of evolution decisions:

- **Proposal generation** -- what improvement was proposed and why
- **Evaluation** -- how the proposal was scored against safety and fitness criteria
- **Verdict** -- whether the proposal was approved, rejected, or deferred
- **Execution** -- what changes were applied and their immediate effects
- **Outcome** -- measured results after the change, including any regressions

Unlike the security audit log (which records all security events), the decision log is specifically focused on the self-evolution system's reasoning process.

### Decision Record Structure

Each decision is stored as a structured record:

| Field | Type | Description |
|-------|------|-------------|
| `decision_id` | `String` | Unique identifier (UUIDv7, time-ordered) |
| `cycle_id` | `String` | The evolution cycle that produced this decision |
| `layer` | `Layer` | Evolution layer: `L1` (memory), `L2` (prompt), or `L3` (strategy) |
| `timestamp` | `DateTime<Utc>` | When the decision was recorded |
| `proposal` | `Proposal` | The proposed change (type, description, parameters) |
| `rationale` | `String` | Explanation of why this change was proposed |
| `data_points` | `usize` | Number of data samples that informed the decision |
| `fitness_before` | `f64` | Fitness score before the change |
| `fitness_after` | `Option<f64>` | Fitness score after the change (populated post-execution) |
| `verdict` | `Verdict` | `approved`, `rejected`, `deferred`, or `auto_approved` |
| `verdict_reason` | `String` | Why the verdict was reached (e.g., safety check result) |
| `executed` | `bool` | Whether the change was actually applied |
| `rollback_id` | `Option<String>` | Reference to the rollback snapshot, if one was created |
| `outcome` | `Option<Outcome>` | Post-execution outcome: `improved`, `neutral`, `regressed`, or `rolled_back` |

#### Verdict Types

| Verdict | Description | Trigger |
|---------|-------------|---------|
| `auto_approved` | Approved automatically by the pipeline | L1 changes with risk score below threshold |
| `approved` | Approved after evaluation | L2/L3 changes that pass safety checks |
| `rejected` | Rejected by the safety pipeline | Failed sanity checks, risk too high, or conflicts detected |
| `deferred` | Postponed for later evaluation | Insufficient data or system health concerns |

### Configuration

```toml
[self_evolution.decision_log]
enabled = true
storage = "file"                # "file" or "database"
path = "~/.local/share/prx/decisions/"
format = "jsonl"                # "jsonl" or "json" (pretty-printed)
retention_days = 180            # auto-delete entries older than 180 days
max_entries = 10000             # maximum entries before rotation

[self_evolution.decision_log.database]
backend = "sqlite"
path = "~/.local/share/prx/decisions.db"
```

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | Enable or disable decision logging |
| `storage` | `String` | `"file"` | Storage backend: `"file"` or `"database"` |
| `path` | `String` | `"~/.local/share/prx/decisions/"` | Directory for log files (file mode) |
| `format` | `String` | `"jsonl"` | File format: `"jsonl"` (compact) or `"json"` (human-readable) |
| `retention_days` | `u64` | `180` | Auto-delete entries older than N days. 0 = keep forever |
| `max_entries` | `usize` | `10000` | Maximum entries per file before rotation |
| `database.backend` | `String` | `"sqlite"` | Database backend: `"sqlite"` or `"postgres"` |
| `database.path` | `String` | `""` | Database path (SQLite) or connection URL (PostgreSQL) |

### Example Decision Record

```json
{
  "decision_id": "019520b0-5678-7000-8000-000000000042",
  "cycle_id": "cycle_2026-03-21T03:00:00Z",
  "layer": "L2",
  "timestamp": "2026-03-21T03:05:12.345Z",
  "proposal": {
    "type": "prompt_refinement",
    "description": "Shorten system prompt preamble by 15% to reduce token usage",
    "parameters": {
      "target": "system_prompt.preamble",
      "old_token_count": 320,
      "new_token_count": 272
    }
  },
  "rationale": "Analysis of 500 sessions shows the preamble consumes 8% of context window with low recall contribution. A/B test variant with shortened preamble showed 3% improvement in response relevance.",
  "data_points": 500,
  "fitness_before": 0.72,
  "fitness_after": 0.75,
  "verdict": "approved",
  "verdict_reason": "Passed all safety checks. Risk score 0.12 (threshold: 0.5). No conflicts with existing policies.",
  "executed": true,
  "rollback_id": "snap_019520b0-5678-7000-8000-000000000043",
  "outcome": "improved"
}
```

### Querying the Decision Log

#### CLI Commands

```bash
# View recent decisions
prx evolution decisions --tail 20

# Filter by layer
prx evolution decisions --layer L2 --last 30d

# Filter by verdict
prx evolution decisions --verdict rejected --last 7d

# Filter by outcome
prx evolution decisions --outcome regressed

# Show a specific decision with full details
prx evolution decisions --id 019520b0-5678-7000-8000-000000000042

# Export decisions for analysis
prx evolution decisions --last 90d --format json > decisions_q1.json
```

#### Programmatic Access

The decision log is accessible via the gateway API:

```bash
# List recent decisions
curl -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/v1/evolution/decisions?limit=20

# Get a specific decision
curl -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/v1/evolution/decisions/019520b0-5678-7000-8000-000000000042
```

### Analyzing Decision Patterns

The decision log enables several types of analysis:

#### Approval Rate by Layer

Track what percentage of proposals are approved at each layer to understand the evolution system's effectiveness:

```bash
prx evolution stats --last 90d
```

Example output:

```
Layer   Proposed  Approved  Rejected  Deferred  Approval Rate
L1      142       138       2         2         97.2%
L2      28        19        6         3         67.9%
L3      5         2         3         0         40.0%
```

#### Regression Detection

Identify decisions that led to regressions:

```bash
prx evolution decisions --outcome regressed --last 90d
```

Each regressed decision includes the `fitness_before` and `fitness_after` values, making it straightforward to measure the impact and correlate with the change.

#### Rollback Tracing

When a decision is rolled back, the log records:

1. The original decision with `outcome = "rolled_back"`
2. A new decision record for the rollback action itself
3. The `rollback_id` links back to the snapshot that was restored

This chain allows you to trace the full lifecycle: proposal, execution, regression detection, and rollback.

### Rollback from Decision Log

To manually roll back a specific decision:

```bash
# View the decision and its rollback snapshot
prx evolution decisions --id <decision_id>

# Restore the snapshot
prx evolution rollback --snapshot <rollback_id>
```

The rollback operation creates a new decision record documenting the manual intervention.

### Integration with Safety System

The decision log integrates with the safety pipeline:

- **Pre-execution** -- the safety pipeline reads past decisions to detect patterns (e.g., repeated failures in the same area)
- **Post-execution** -- regression signals trigger automatic rollback, which is recorded in the log
- **Rate limiting** -- the pipeline checks the log to enforce maximum changes per time window

### Limitations

- Decision logs are local to the PRX instance; multi-node deployments require external log aggregation
- The file backend does not support indexed queries; use the database backend for large-scale analysis
- Fitness scores are only populated after the observation window completes (configurable per layer)
- Deferred decisions may never resolve if the deferral condition is not re-evaluated

### Related Pages

- [Self-Evolution Overview](/en/prx/self-evolution/)
- [Evolution Pipeline](/en/prx/self-evolution/pipeline) -- the 4-stage pipeline that produces decisions
- [Experiments & Fitness](#experiments) -- A/B testing and fitness scoring
- [Safety & Rollback](#safety) -- safety checks and automatic rollback

---

## Experiments & Fitness Evaluation {#experiments}

The self-evolution system in PRX uses controlled experiments and fitness evaluation to measure whether proposed changes actually improve agent performance. Every evolution proposal above L1 is tested through an A/B experiment before permanent adoption.

### Overview

The experiment system provides:

- **A/B testing** -- run control and treatment variants side by side
- **Fitness scoring** -- quantify agent performance with a composite score
- **Statistical validation** -- ensure improvements are significant, not random noise
- **Automatic convergence** -- promote the winner and retire the loser when results are conclusive

### Experiment Lifecycle

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌───────────┐
│  Create  │───►│  Run     │───►│ Evaluate │───►│ Converge  │
│          │    │          │    │          │    │           │
│ Define   │    │ Split    │    │ Compare  │    │ Promote   │
│ variants │    │ traffic  │    │ fitness  │    │ or reject │
└──────────┘    └──────────┘    └──────────┘    └───────────┘
```

#### 1. Create

An experiment is created when the evolution pipeline generates a proposal:

- A **control** variant representing the current configuration
- A **treatment** variant representing the proposed change
- Experiment parameters: duration, sample size, traffic split

#### 2. Run

During the experiment, sessions are assigned to variants:

- Sessions are assigned randomly based on the traffic split ratio
- Each session runs entirely under one variant (no mid-session switching)
- Both variants are monitored for the same set of fitness metrics

#### 3. Evaluate

After the minimum duration or sample size is reached:

- Fitness scores are computed for both variants
- Statistical significance is tested (default: 95% confidence)
- Effect size is calculated to measure practical significance

#### 4. Converge

Based on evaluation results:

- **Treatment wins** -- the proposed change is promoted to the default configuration
- **Control wins** -- the proposed change is rejected; the control remains
- **Inconclusive** -- the experiment is extended or the change is deferred

### Configuration

```toml
[self_evolution.experiments]
enabled = true
default_duration_hours = 168       # 1 week default
min_sample_size = 100              # minimum sessions per variant
traffic_split = 0.5                # 50/50 split between control and treatment
confidence_level = 0.95            # 95% statistical confidence required
min_effect_size = 0.02             # minimum 2% improvement to accept

[self_evolution.experiments.auto_converge]
enabled = true
check_interval_hours = 24          # evaluate results every 24 hours
max_duration_hours = 720           # force convergence after 30 days
```

### Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | Enable or disable the experiment system |
| `default_duration_hours` | `u64` | `168` | Default experiment duration in hours (1 week) |
| `min_sample_size` | `usize` | `100` | Minimum sessions per variant before evaluation |
| `traffic_split` | `f64` | `0.5` | Fraction of sessions assigned to the treatment variant (0.0--1.0) |
| `confidence_level` | `f64` | `0.95` | Required statistical confidence level |
| `min_effect_size` | `f64` | `0.02` | Minimum fitness improvement (fraction) to accept the treatment |
| `auto_converge.enabled` | `bool` | `true` | Automatically promote/reject when results are conclusive |
| `auto_converge.check_interval_hours` | `u64` | `24` | How often to check experiment results |
| `auto_converge.max_duration_hours` | `u64` | `720` | Force convergence after this duration (30 days default) |

### Experiment Record Structure

Each experiment is tracked as a structured record:

| Field | Type | Description |
|-------|------|-------------|
| `experiment_id` | `String` | Unique identifier (UUIDv7) |
| `decision_id` | `String` | Link to the originating decision |
| `layer` | `Layer` | Evolution layer: `L1`, `L2`, or `L3` |
| `status` | `Status` | `running`, `evaluating`, `converged`, `cancelled` |
| `created_at` | `DateTime<Utc>` | When the experiment was created |
| `converged_at` | `Option<DateTime<Utc>>` | When the experiment concluded |
| `control` | `Variant` | Description of the control variant |
| `treatment` | `Variant` | Description of the treatment variant |
| `control_sessions` | `usize` | Number of sessions assigned to control |
| `treatment_sessions` | `usize` | Number of sessions assigned to treatment |
| `control_fitness` | `FitnessScore` | Aggregate fitness for the control variant |
| `treatment_fitness` | `FitnessScore` | Aggregate fitness for the treatment variant |
| `p_value` | `Option<f64>` | Statistical significance (lower = more significant) |
| `winner` | `Option<String>` | `"control"`, `"treatment"`, or `null` if inconclusive |

### Fitness Evaluation

Fitness scoring quantifies agent performance across multiple dimensions. The composite fitness score is used to compare experiment variants and track evolution progress over time.

#### Fitness Dimensions

| Dimension | Weight | Description | How Measured |
|-----------|--------|-------------|-------------|
| `response_relevance` | 0.30 | How relevant agent responses are to user queries | LLM-as-judge scoring |
| `task_completion` | 0.25 | Fraction of tasks completed successfully | Tool call success rate |
| `response_latency` | 0.15 | Time from user message to first response token | Percentile-based (p50, p95) |
| `token_efficiency` | 0.10 | Tokens consumed per successful task | Lower is better |
| `memory_precision` | 0.10 | Relevance of recalled memories | Recall relevance scoring |
| `user_satisfaction` | 0.10 | Explicit user feedback signals | Thumbs up/down, corrections |

#### Composite Score

The composite fitness score is a weighted sum:

```
fitness = sum(dimension_score * dimension_weight)
```

Each dimension is normalized to a 0.0--1.0 range before weighting. The composite score is also in the 0.0--1.0 range, where higher is better.

#### Fitness Configuration

```toml
[self_evolution.fitness]
evaluation_window_hours = 24       # aggregate metrics over this window
min_sessions_for_score = 10        # require at least 10 sessions for a valid score

[self_evolution.fitness.weights]
response_relevance = 0.30
task_completion = 0.25
response_latency = 0.15
token_efficiency = 0.10
memory_precision = 0.10
user_satisfaction = 0.10

[self_evolution.fitness.thresholds]
minimum_acceptable = 0.50          # fitness below this triggers an alert
regression_delta = 0.05            # fitness drop > 5% triggers rollback
```

#### Fitness Configuration Reference

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `evaluation_window_hours` | `u64` | `24` | Time window for aggregating fitness metrics |
| `min_sessions_for_score` | `usize` | `10` | Minimum sessions needed to compute a valid score |
| `weights.*` | `f64` | *(see table above)* | Weight for each fitness dimension (must sum to 1.0) |
| `thresholds.minimum_acceptable` | `f64` | `0.50` | Alert threshold for low fitness |
| `thresholds.regression_delta` | `f64` | `0.05` | Maximum fitness drop before automatic rollback |

### CLI Commands

```bash
# List active experiments
prx evolution experiments --status running

# View a specific experiment
prx evolution experiments --id <experiment_id>

# View experiment results with fitness breakdown
prx evolution experiments --id <experiment_id> --details

# Cancel a running experiment (reverts to control)
prx evolution experiments cancel <experiment_id>

# View current fitness score
prx evolution fitness

# View fitness history over time
prx evolution fitness --history --last 30d

# View fitness breakdown by dimension
prx evolution fitness --breakdown
```

#### Example Fitness Output

```
Current Fitness Score: 0.74

Dimension            Score   Weight  Contribution
response_relevance   0.82    0.30    0.246
task_completion      0.78    0.25    0.195
response_latency     0.69    0.15    0.104
token_efficiency     0.65    0.10    0.065
memory_precision     0.71    0.10    0.071
user_satisfaction    0.60    0.10    0.060

Trend (last 7 days): +0.03 (improving)
```

### Experiment Examples

#### L2 Prompt Optimization

A typical L2 experiment tests a system prompt change:

- **Control**: current system prompt (320 tokens)
- **Treatment**: refined system prompt (272 tokens, 15% shorter)
- **Hypothesis**: shorter prompt frees context window, improving response relevance
- **Duration**: 7 days, 100 sessions per variant
- **Result**: treatment fitness 0.75 vs control 0.72 (p = 0.03), treatment promoted

#### L3 Strategy Change

An L3 experiment tests a routing policy change:

- **Control**: route all coding tasks to Claude Opus
- **Treatment**: route simple coding tasks to Claude Sonnet, complex to Opus
- **Hypothesis**: cost-efficient routing without quality loss
- **Duration**: 14 days, 200 sessions per variant
- **Result**: treatment fitness 0.73 vs control 0.74 (p = 0.42), inconclusive -- experiment extended

### Statistical Methods

The experiment system uses the following statistical methods:

- **Two-sample t-test** for comparing mean fitness scores between variants
- **Mann-Whitney U test** as a non-parametric alternative when fitness distributions are skewed
- **Bonferroni correction** when multiple fitness dimensions are compared simultaneously
- **Sequential analysis** with alpha-spending to allow early stopping when results are clearly significant

### Limitations

- Experiments require sufficient session volume; low-traffic deployments may take weeks to reach significance
- User satisfaction signals depend on explicit feedback, which may be sparse
- LLM-as-judge scoring for response relevance adds latency and cost to the evaluation pipeline
- Only one experiment can run per evolution layer at a time to avoid confounding
- Fitness scores are relative to the specific deployment; they are not comparable across different PRX instances

### Related Pages

- [Self-Evolution Overview](/en/prx/self-evolution/)
- [Decision Log](#decision-log) -- decisions that trigger experiments
- [Evolution Pipeline](/en/prx/self-evolution/pipeline) -- the pipeline that generates proposals
- [Safety & Rollback](#safety) -- automatic rollback on regression
