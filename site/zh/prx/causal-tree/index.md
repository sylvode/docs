---
title: 因果树引擎
description: PRX 因果树引擎 (CTE) 概览 — 投机性多分支预测，包含预演、评分和自动熔断器。
---
# 因果树引擎

因果树引擎 (Causal Tree Engine, CTE) 是一个投机执行系统，在提交最终响应之前并行评估多种响应策略。它集成在 PRX Agent 管线中，位于意图分类和 LLM 调用之间。

> **默认关闭。** CTE 是可选功能 — 在配置中设置 `causal_tree.enabled = true` 来启用。

## 工作流程

```text
快照 → 展开 → 预演 → 评分 → 选择 → 反馈
```

1. **快照 (Snapshot)** — 捕获当前因果状态（会话上下文、预算、约束条件）
2. **展开 (Expand)** — 生成候选分支（如：直接回答、工具调用、子代理委托）
3. **预演 (Rehearse)** — 对有潜力的分支进行轻量级"试运行"，默认只读模式
4. **评分 (Score)** — 通过置信度、成本、延迟的加权组合对分支排名
5. **选择 (Select)** — 如果最高分分支达到阈值则提交；否则回退
6. **反馈 (Feedback)** — 记录决策日志，用于可观测性和未来学习

## 何时启用 CTE

CTE 对复杂的多步骤 Agent 任务最有价值，在这些场景中选错策略会浪费大量 Token 或时间。对于简单问答场景，额外开销可能不值得。

| 场景 | 建议 |
|------|------|
| 简单问答、闲聊 | 保持 CTE **关闭** |
| 多步骤工具调用工作流 | 启用 CTE |
| 自主 Agent 任务（Xin / 自进化） | 启用 CTE |
| 成本敏感部署 | 启用 CTE 并收紧 `extra_token_ratio_limit` |

## 快速开始

在 PRX 配置文件（`~/.openprx/config.toml`）中添加：

```toml
[causal_tree]
enabled = true
```

所有其他参数都有合理的默认值。完整参数列表请参阅[配置参考](#configuration)。

## 架构

```text
                    ┌──────────────────────────────┐
                    │       CausalTreeEngine        │
                    │       (管线编排器)              │
                    └──┬───┬───┬───┬───┬───┬───────┘
                       │   │   │   │   │   │
                    快照 展开 预演 评分 选择 反馈
                       │   │   │   │   │   │
                       ▼   ▼   ▼   ▼   ▼   ▼
                    State Expander Engine Scorer Selector Writer
```

所有组件通过 `Arc<dyn Trait>` 注入，支持运行时多态。引擎使用**组合模式**而非超级 trait，避免"上帝对象"反模式。

## 熔断器

CTE 内置熔断器防止级联故障：

- 连续 `circuit_breaker_threshold` 次失败后（默认：5 次），CTE 触发熔断，所有请求绕过它
- 经过 `circuit_breaker_cooldown_secs`（默认：60 秒）后，熔断器允许重试
- 单次成功运行即可重置失败计数器

## 指标

CTE 跟踪关键性能指标：

| 指标 | 描述 |
|------|------|
| `hit_at_1_ratio` | 首选分支正确的比例 |
| `hit_at_3_ratio` | 正确分支在前 3 候选中的比例 |
| `wasted_speculation_ratio` | 执行了但未使用的预演比例 |
| `commit_success_rate` | 成功提交百分比 |
| `avg_extra_latency_ms` | 每次运行的平均额外延迟 |
| `circuit_breaker_trips` | 熔断器触发次数 |

通过 `causal_tree.write_metrics = true`（默认启用）开启指标收集。

## 相关页面

- [配置参考](#configuration)
- [Agent 运行时](/zh/prx/agent/runtime)
- [LLM 路由器](/zh/prx/router/)
- [可观测性](/zh/prx/observability/)

---

## CTE 配置参考 {#configuration}

因果树引擎通过 PRX 配置文件中的 `[causal_tree]` 段落进行配置。

> **CTE 默认关闭。** 以下所有参数仅在 `causal_tree.enabled = true` 时生效。

### 完整示例

```toml
[causal_tree]
enabled = true                  # 主开关（默认：false）

# 评分权重（三者之和应为 1.0）
w_confidence = 0.50             # 置信度维度权重
w_cost = 0.25                   # 成本惩罚权重
w_latency = 0.25                # 延迟惩罚权重

# 日志
write_decision_log = true       # 记录每次 CTE 决策（默认：true）
write_metrics = true            # 收集 CTE 指标（默认：true）

[causal_tree.policy]
max_branches = 3                # 最大候选分支数
commit_threshold = 0.62         # 提交分支的最低分数
extra_token_ratio_limit = 0.35  # CTE 开销与基准 Token 的最大比率
extra_latency_budget_ms = 300   # 最大额外延迟预算（毫秒）
rehearsal_timeout_ms = 5000     # 单次预演超时（毫秒）
default_side_effect_mode = "read_only"  # 预演副作用模式
circuit_breaker_threshold = 5   # 触发熔断的连续失败次数
circuit_breaker_cooldown_secs = 60  # 熔断后冷却时间（秒）
```

### 参数详解

#### 顶层参数

| 参数 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| `enabled` | bool | `false` | 主开关。设为 `false` 时 CTE 完全跳过。 |
| `w_confidence` | f32 | `0.50` | 置信度维度的评分权重。值越高，越偏向模型有把握的分支。 |
| `w_cost` | f32 | `0.25` | 成本惩罚的评分权重。值越高，对昂贵分支的惩罚越重。 |
| `w_latency` | f32 | `0.25` | 延迟惩罚的评分权重。值越高，对慢分支的惩罚越重。 |
| `write_decision_log` | bool | `true` | 启用后，每次 CTE 决策会通过 `tracing::info!` 输出结构化日志。 |
| `write_metrics` | bool | `true` | 启用后，收集 CTE 性能指标（命中率、延迟等）。 |

#### 策略参数 (`[causal_tree.policy]`)

| 参数 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| `max_branches` | usize | `3` | 展开器每次请求生成的最大候选分支数。 |
| `commit_threshold` | f32 | `0.62` | 提交分支所需的最低综合分数。低于此分数的分支将被拒绝。 |
| `extra_token_ratio_limit` | f32 | `0.35` | CTE 额外消耗的 Token 与基准请求 Token 的最大比率。超过此值触发降级。 |
| `extra_latency_budget_ms` | u64 | `300` | CTE 管线允许增加的最大延迟（毫秒）。 |
| `rehearsal_timeout_ms` | u64 | `5000` | 单次预演运行的超时时间（毫秒）。 |
| `default_side_effect_mode` | string | `"read_only"` | 预演的副作用模式。可选值：`"read_only"`、`"dry_run"`、`"live"`。 |
| `circuit_breaker_threshold` | u32 | `5` | CTE 连续失败多少次后触发熔断器。 |
| `circuit_breaker_cooldown_secs` | u64 | `60` | 熔断器保持开启状态的持续时间（秒），之后允许重试。 |

#### 评分权重

三个评分权重（`w_confidence`、`w_cost`、`w_latency`）之和应为 `1.0`。每个分支的综合分数计算公式：

```
score = w_confidence * confidence - w_cost * normalized_cost - w_latency * normalized_latency
```

**调优建议：**

- **成本敏感** — 提高 `w_cost`（如 `0.40`），降低 `w_confidence`（如 `0.40`）
- **延迟敏感** — 提高 `w_latency`（如 `0.40`）
- **质量优先** — 提高 `w_confidence`（如 `0.70`），降低其他权重

#### 副作用模式

| 模式 | 描述 |
|------|------|
| `read_only` | 预演不能执行任何写操作。最安全的选项。 |
| `dry_run` | 预演模拟写操作但不持久化。 |
| `live` | 预演可以执行真实写操作。谨慎使用。 |

### 最简配置

仅启用 CTE，使用全部默认值：

```toml
[causal_tree]
enabled = true
```

### 相关页面

- [因果树引擎概述](/zh/prx/causal-tree/)
- [完整配置参考](/zh/prx/config/reference)
