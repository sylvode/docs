---
title: 进化流水线
description: PRX 四阶段自进化流水线 -- 门控、分析、判断、执行。
---
# 进化流水线

PRX 中的每个自进化提案都通过四阶段流水线：门控、分析、判断和执行。此流水线确保变更经过充分论证、安全且可逆。

## 流水线阶段

```
┌────────┐    ┌─────────┐    ┌────────┐    ┌─────────┐
│  门控  │───►│  分析   │───►│  判断  │───►│  执行   │
└────────┘    └─────────┘    └────────┘    └─────────┘
```

### 1. 门控

门控阶段确定是否应触发进化周期。它检查：

- 计划条件（基于时间的触发器）
- 数据充分性（足够的分析样本）
- 系统健康状态（无活跃事件）
- 速率限制（每个时间窗口的最大变更数）

### 2. 分析

分析阶段检查收集的数据以识别改进机会：

- 性能指标聚合
- 模式检测和异常识别
- 与基线的比较
- 带预期影响估计的提案生成

### 3. 判断

判断阶段评估提案的安全性和正确性：

- 针对预定义不变量的完整性检查
- 风险评估评分
- 与现有策略的冲突检测
- 审批路由（L1 自动，L3 手动）

### 4. 执行

执行阶段应用已批准的变更：

- 创建回滚快照
- 原子性地应用变更
- 监控回归信号
- 完整性检查失败时自动回滚

## 配置

```toml
[self_evolution.pipeline]
gate_check_interval_secs = 3600
min_data_points = 100
health_check_url = "http://localhost:3120/health"
```

## 相关页面

- [自进化概览](/zh/prx/self-evolution/)
- [安全与回滚](#safety)

---

## 进化安全 {#safety}

安全是自进化系统的首要优先级。每个变更都包含回滚能力、前/后完整性检查和自动回归检测，以防止有害修改。

### 安全机制

#### 回滚保护

每个进化变更在应用前创建快照。如果检测到问题，系统可以立即恢复到之前的状态：

- **自动回滚** -- 变更后完整性检查失败时触发
- **手动回滚** -- 通过 CLI 提供人工发起的回滚
- **基于时间的回滚** -- 如果在回滚窗口内未被显式确认，变更自动恢复

#### 完整性检查

每次变更前后，系统验证：

- 核心功能仍然正常（冒烟测试）
- 安全不变量得到维护（例如，不削弱安全策略）
- 性能指标保持在可接受范围内
- 无循环依赖或冲突规则

#### 回归检测

变更应用后，系统在可配置的期间内监控关键指标：

- 任务完成率
- 错误率
- 平均响应质量
- 用户满意度信号

如果任何指标退化超过阈值，变更将自动回滚。

### 配置

```toml
[self_evolution.safety]
rollback_enabled = true
rollback_window_hours = 168  # 7 天
sanity_check_timeout_secs = 30
regression_monitoring_hours = 24
max_regression_threshold = 0.1  # 10% 退化触发回滚
```

### CLI 命令

```bash
prx evolution status          # 查看活跃的进化状态
prx evolution rollback        # 回滚最后一次变更
prx evolution history         # 查看进化历史
prx evolution approve <id>    # 批准待处理的提案
```

### 相关页面

- [自进化概览](/zh/prx/self-evolution/)
- [进化流水线](/zh/prx/self-evolution/pipeline)
- [安全策略引擎](/zh/prx/security/policy-engine)

---

## 决策日志 {#decision-log}

自进化系统中的每个提案和操作都会生成详细的决策日志。决策日志记录了系统为何做出特定变更、变更的效果如何、以及是否需要回滚，为运维和调试提供完整的可追溯性。

### 概述

决策日志服务于三个核心目的：

- **透明性** -- 完整记录每次进化决策的推理过程，解释"为什么"
- **可追溯性** -- 将每次变更与其提案、审批和执行结果关联
- **可逆性** -- 保存足够的信息以支持精确回滚到任意历史状态

### 日志内容

每条决策日志包含以下结构化信息：

#### 决策记录结构

```json
{
  "decision_id": "evo_2026032101_001",
  "timestamp": "2026-03-21T08:00:00Z",
  "layer": "L2",
  "phase": "executed",
  "proposal": {
    "title": "优化代码分析提示词",
    "description": "基于近 7 天对话分析，代码审查场景中用户满意度评分低于基线。提议调整系统提示词以改善代码建议的具体性。",
    "trigger": "scheduled",
    "data_points": 342,
    "confidence": 0.78
  },
  "analysis": {
    "baseline_metric": 0.72,
    "expected_improvement": 0.08,
    "risk_assessment": "low",
    "conflict_check": "passed",
    "invariants_verified": true
  },
  "execution": {
    "applied_at": "2026-03-21T08:01:23Z",
    "snapshot_id": "snap_20260321_080000",
    "changes": [
      {
        "type": "prompt_update",
        "target": "system_prompt.code_review",
        "diff": "- Provide general code suggestions\n+ Provide specific, actionable code suggestions with examples"
      }
    ]
  },
  "outcome": {
    "monitored_until": "2026-03-22T08:01:23Z",
    "final_metric": 0.79,
    "improvement": 0.07,
    "status": "confirmed",
    "rollback_triggered": false
  }
}
```

#### 字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| `decision_id` | String | 唯一决策标识符 |
| `timestamp` | String | 决策生成时间（UTC） |
| `layer` | String | 进化层级：`L1` / `L2` / `L3` |
| `phase` | String | 当前阶段：`proposed` / `approved` / `executed` / `confirmed` / `rolled_back` |
| `proposal` | Object | 提案详情（标题、描述、触发器、置信度） |
| `analysis` | Object | 分析结果（基线、预期提升、风险评估） |
| `execution` | Object | 执行信息（时间、快照 ID、变更内容） |
| `outcome` | Object | 结果（监控期、最终指标、是否回滚） |

### 决策阶段流转

```
proposed → approved → executed → confirmed
    │          │          │
    ▼          ▼          ▼
 rejected   rejected   rolled_back
```

每个阶段转换都会追加一条日志记录，完整保留决策的生命周期。

### 日志格式

决策日志以 JSON Lines 格式存储在数据目录中：

```
~/.local/share/prx/evolution/decisions.jsonl
```

每行一条完整的决策记录。日志文件按月自动轮转。

### 配置

```toml
[self_evolution.decision_log]
enabled = true
log_path = "evolution/decisions.jsonl"
retention_days = 365
include_diffs = true
include_snapshots = true
max_log_size_mb = 500
```

#### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enabled` | bool | `true` | 启用决策日志（自进化开启时默认启用） |
| `log_path` | String | `"evolution/decisions.jsonl"` | 日志文件路径（相对于 PRX 数据目录） |
| `retention_days` | u32 | `365` | 日志保留天数 |
| `include_diffs` | bool | `true` | 是否在日志中包含变更的 diff 内容 |
| `include_snapshots` | bool | `true` | 是否记录回滚快照的引用 |
| `max_log_size_mb` | u64 | `500` | 单个日志文件最大大小（MB），超出后轮转 |

### 查询与分析

#### CLI 查询

```bash
# 查看最近的决策日志
prx evolution decisions --tail 10

# 按层级过滤
prx evolution decisions --layer L2

# 按状态过滤
prx evolution decisions --status rolled_back

# 按时间范围
prx evolution decisions --since "2026-03-01" --until "2026-03-21"

# 查看特定决策详情
prx evolution decision evo_2026032101_001

# 导出决策历史
prx evolution decisions --export decisions-q1.json
```

#### 分析决策趋势

```bash
# 查看各层级的决策统计
prx evolution stats

# 输出示例:
# Layer  | Total | Confirmed | Rolled Back | Rejected
# -------|-------|-----------|-------------|--------
# L1     | 142   | 139       | 3           | 0
# L2     | 28    | 22        | 4           | 2
# L3     | 5     | 3         | 1           | 1
```

### 回滚决策

当决策日志记录了 `rolled_back` 状态时，包含完整的回滚信息：

```json
{
  "outcome": {
    "status": "rolled_back",
    "rollback_triggered": true,
    "rollback_reason": "regression_detected",
    "rollback_details": {
      "metric_name": "user_satisfaction",
      "threshold": 0.1,
      "actual_degradation": 0.15,
      "restored_snapshot": "snap_20260321_080000",
      "rolled_back_at": "2026-03-22T04:30:00Z"
    }
  }
}
```

#### 手动回滚

基于决策日志中的快照 ID 可以手动回滚到任意历史状态：

```bash
# 回滚最近一次变更
prx evolution rollback

# 回滚到特定快照
prx evolution rollback --snapshot snap_20260321_080000

# 回滚特定决策
prx evolution rollback --decision evo_2026032101_001
```

### 与审计日志的关系

决策日志专注于自进化决策，而[审计日志](/zh/prx/security/policy-engine#audit)覆盖所有安全事件。两者通过 `decision_id` 关联：

- 审计日志中的 `evolution.proposed` / `evolution.applied` / `evolution.rollback` 事件包含对应的 `decision_id`
- 可通过 `decision_id` 在两个日志系统间交叉查询

### 相关文档

- [自进化概览](/zh/prx/self-evolution/)
- [进化流水线](/zh/prx/self-evolution/pipeline) -- 四阶段流水线详解
- [安全与回滚](#safety) -- 回滚保护和完整性检查
- [实验追踪与适应度](#experiments) -- A/B 测试和指标评估
- [审计日志](/zh/prx/security/policy-engine#audit) -- 全局安全事件追踪

---

## 实验追踪与适应度 {#experiments}

PRX 自进化系统使用实验框架来验证变更效果。每个进化提案在正式采纳前都通过 A/B 测试评估，使用适应度评分量化效果，并基于统计收敛判断是否保留变更。

### 概述

实验追踪系统由三个核心组件构成：

- **A/B 测试引擎** -- 将流量分配到对照组和实验组，收集对比数据
- **适应度评分器** -- 基于多维指标计算提案的综合适应度分数
- **收敛判断器** -- 使用统计检验判断实验结果是否显著

### A/B 测试

#### 工作原理

进化提案通过 A/B 测试验证效果。系统维护当前版本（对照组 A）和提案版本（实验组 B），将请求随机分配到两组：

```
用户请求
    │
    ├─── 50% ──► 对照组 A (当前版本)
    │                 │
    │                 ├─► 收集指标
    │                 │
    └─── 50% ──► 实验组 B (提案版本)
                      │
                      ├─► 收集指标
                      │
                      ▼
                 统计比较 → 判断收敛 → 采纳/回滚
```

#### 流量分配

| 策略 | 说明 | 适用场景 |
|------|------|----------|
| `random` | 完全随机分配 | 默认，适合大多数场景 |
| `sticky` | 同一用户始终分配到同一组 | 需要一致体验时 |
| `gradual` | 实验组流量从小逐步增大 | 高风险变更，渐进验证 |

#### 配置

```toml
[self_evolution.experiments]
enabled = true
traffic_split = 0.5
split_strategy = "random"
min_sample_size = 100
max_duration_hours = 168
auto_conclude = true
```

#### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enabled` | bool | `true` | 启用实验框架（自进化开启时默认启用） |
| `traffic_split` | f64 | `0.5` | 实验组流量比例（0.0 - 1.0） |
| `split_strategy` | String | `"random"` | 分配策略：`"random"` / `"sticky"` / `"gradual"` |
| `min_sample_size` | usize | `100` | 每组最少样本数才进行统计检验 |
| `max_duration_hours` | u64 | `168` | 实验最长持续时间（小时），超时自动结束 |
| `auto_conclude` | bool | `true` | 达到统计显著性时自动结束实验 |

### 适应度评分

适应度评分是一个综合指标，量化进化提案的整体效果。分数范围为 0.0（最差）到 1.0（最佳）。

#### 评分维度

适应度由多个加权维度组合计算：

```
fitness = w1 × quality + w2 × efficiency + w3 × satisfaction + w4 × safety
```

| 维度 | 默认权重 | 指标来源 | 说明 |
|------|----------|----------|------|
| `quality` | 0.35 | 任务完成率、回答准确度 | Agent 输出质量 |
| `efficiency` | 0.25 | 平均响应时间、Token 消耗 | 资源利用效率 |
| `satisfaction` | 0.25 | 用户反馈信号、会话持续率 | 用户满意度 |
| `safety` | 0.15 | 策略违规率、错误率 | 安全与稳定性 |

#### 指标采集

| 指标 | 类型 | 采集方式 |
|------|------|----------|
| `task_completion_rate` | f64 | 工具调用成功完成的比例 |
| `response_accuracy` | f64 | LLM 自评 + 用户反馈加权 |
| `avg_response_time_ms` | u64 | 从接收消息到发送回复的平均耗时 |
| `tokens_per_task` | f64 | 每次任务消耗的平均 Token 数 |
| `session_continue_rate` | f64 | 用户在同一会话中继续对话的比例 |
| `user_feedback_score` | f64 | 显式用户反馈（如 thumbs up/down） |
| `policy_violation_rate` | f64 | 策略引擎拒绝操作的频率 |
| `error_rate` | f64 | 工具执行和 LLM 调用的错误率 |

#### 配置

```toml
[self_evolution.fitness]
quality_weight = 0.35
efficiency_weight = 0.25
satisfaction_weight = 0.25
safety_weight = 0.15
baseline_window_hours = 168
min_data_points = 50
```

#### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `quality_weight` | f64 | `0.35` | 质量维度权重 |
| `efficiency_weight` | f64 | `0.25` | 效率维度权重 |
| `satisfaction_weight` | f64 | `0.25` | 满意度维度权重 |
| `safety_weight` | f64 | `0.15` | 安全维度权重 |
| `baseline_window_hours` | u64 | `168` | 基线计算的时间窗口（小时） |
| `min_data_points` | usize | `50` | 计算适应度所需的最少数据点 |

### 收敛判断

实验需要在统计上显著才能做出采纳或拒绝的决策。PRX 使用以下方法判断收敛：

#### 统计检验

- **Welch t-test** -- 比较两组适应度分数的均值差异
- **显著性水平** -- 默认 p-value 阈值为 0.05
- **效应量** -- 使用 Cohen's d 评估实际差异大小

#### 收敛条件

实验在满足以下所有条件时自动结束：

1. 两组均达到最小样本量（`min_sample_size`）
2. p-value 低于显著性阈值
3. 效应量超过最小效应阈值

#### 决策规则

| 条件 | 决策 |
|------|------|
| 实验组显著优于对照组 | 采纳提案（`confirmed`） |
| 实验组显著劣于对照组 | 拒绝提案并回滚（`rolled_back`） |
| 无显著差异且超时 | 拒绝提案（`rejected`，保守策略） |

#### 配置

```toml
[self_evolution.convergence]
significance_level = 0.05
min_effect_size = 0.2
early_stop_on_regression = true
regression_threshold = -0.1
```

#### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `significance_level` | f64 | `0.05` | 统计显著性 p-value 阈值 |
| `min_effect_size` | f64 | `0.2` | 最小 Cohen's d 效应量 |
| `early_stop_on_regression` | bool | `true` | 检测到退化时提前终止实验 |
| `regression_threshold` | f64 | `-0.1` | 退化阈值，低于此值触发提前终止 |

### CLI 操作

```bash
# 查看正在运行的实验
prx evolution experiments --active

# 查看实验详情
prx evolution experiment exp_20260321_001

# 手动结束实验
prx evolution experiment exp_20260321_001 --conclude

# 查看适应度报告
prx evolution fitness --layer L2 --last 30d

# 查看收敛状态
prx evolution convergence exp_20260321_001
```

### 使用方法

#### 启用实验追踪

确保自进化系统已开启：

```toml
[self_evolution]
enabled = true

[self_evolution.experiments]
enabled = true
```

#### 观察实验进展

```bash
# 实时监控实验指标
prx evolution watch exp_20260321_001

# 查看两组的指标对比
prx evolution compare exp_20260321_001
```

#### 调优建议

- **低流量场景** -- 增大 `max_duration_hours`，降低 `min_sample_size`
- **高风险变更** -- 使用 `gradual` 分配策略，设置较大的 `min_effect_size`
- **快速迭代** -- 降低 `significance_level` 到 0.1（接受更高的假阳性风险）

### 相关文档

- [自进化概览](/zh/prx/self-evolution/)
- [进化流水线](/zh/prx/self-evolution/pipeline) -- 四阶段流水线详解
- [决策日志](#decision-log) -- 决策记录与回滚
- [安全与回滚](#safety) -- 回滚保护和完整性检查
- [L2: 提示词优化](/zh/prx/self-evolution/#l2-prompt) -- 提示词层进化（A/B 测试的主要用户）
