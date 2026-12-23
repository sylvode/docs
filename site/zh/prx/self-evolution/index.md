---
title: 自进化系统
description: PRX 三层自进化系统概览，实现 Agent 自主改进。
---
# 自进化系统

PRX 包含一个三层自进化系统，使 Agent 能够随时间自主改善其行为。系统持续分析 Agent 性能并应用渐进式改进 -- 从记忆优化到提示词调优再到策略级策略变更。

## 概述

自进化分为三个层次，每个层次在不同的抽象级别上运作：

| 层级 | 范围 | 频率 | 风险 |
|------|------|------|------|
| [L1: 记忆](#l1-memory) | 记忆压缩、主题聚类 | 每次会话 | 低 |
| [L2: 提示词](#l2-prompt) | 系统提示词优化、A/B 测试 | 每天/每周 | 中 |
| [L3: 策略](#l3-strategy) | 工具策略、路由规则、治理调优 | 每周/每月 | 高 |

## 架构

```
┌───────────────────────────────────────┐
│           自进化引擎                    │
│                                        │
│  L3: 策略层    ← 低频率                 │
│    ├── 工具策略调优                     │
│    ├── 路由优化                         │
│    └── 治理参数调整                     │
│                                        │
│  L2: 提示词层  ← 中频率                 │
│    ├── 系统提示词精炼                   │
│    └── A/B 测试框架                     │
│                                        │
│  L1: 记忆层    ← 高频率                 │
│    ├── 记忆压缩                         │
│    └── 主题聚类                         │
└───────────────────────────────────────┘
```

## 回合结束自动蒸馏（`auto-distill`）与 `autopilot-tick`

除 L1/L2/L3 自进化层外，PRX 还内置了回合级与守护进程级自动运维学习机制：

- **回合结束 `auto-distill`**：每轮对话结束时，`maybe_distill_turn_outcome` 会检查本轮工具失败与恢复轨迹（在截断前先执行密钥脱敏，并基于原始规范用户消息生成幂等任务指纹），自动沉淀至：
  - **统一运维经验层**（`<workspace>/self/evolve/lessons.json`，可通过 `prx evolution lessons {list,add,feedback,context}` 管理）
  - **负结果台账**（`<workspace>/self/evolve/negative_results.jsonl`，可通过 `prx evolution negatives {list,add}` 查看）
- **守护进程自动巡检（`prx evolution autopilot-tick`）**：扫描 `NegativeResultLedger` 中的高频失败聚类，运行严格绑定历史通过基线（`gate_passed == true`）的留出集 `benchmark-gate` 评测，按需在隔离 git worktree 中启动 `s8-loop` 提案验证（`--use-model --repo`），并将结果写入 `autopilot_last.json` 与 `autopilot_history.jsonl`。
- **本地私有权重蒸馏**：经校验的 PRX 轨迹与 `auto-distill` 恢复记录可直接输入 [Tensvode `tv-train`](/zh/tensvode/cli-and-server) 执行本地 LoRA / 4-bit NF4 QLoRA 微调。

## 安全优先

每个进化提案在执行前都会通过安全流水线。详见 [安全](/zh/prx/self-evolution/pipeline#safety) 了解回滚保护和完整性检查。

## 配置

```toml
[self_evolution]
enabled = false  # 仅 opt-in
auto_apply = false  # 默认需要手动批准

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

## 相关页面

- [L1: 记忆压缩](#l1-memory)
- [L2: 提示词优化](#l2-prompt)
- [L3: 策略调优](#l3-strategy)
- [进化流水线](/zh/prx/self-evolution/pipeline)
- [安全与回滚](/zh/prx/self-evolution/pipeline#safety)

---

## L1: 记忆进化 {#l1-memory}

L1 是频率最高、风险最低的自进化层。它作用于 Agent 的记忆系统，自动压缩冗余条目并按主题聚类相关记忆。

### 概述

L1 进化在每次会话后（或按可配置的计划）运行，执行以下操作：

- **压缩** -- 将多个相关记忆条目合并为简洁摘要
- **主题聚类** -- 按语义相似度对记忆进行分组
- **相关性评分** -- 根据访问频率调整记忆权重
- **清理** -- 移除已过期或被矛盾的记忆

### 工作原理

1. 会话结束后，L1 分析新存储的记忆
2. 使用嵌入相似度识别相关条目的集群
3. 超过大小阈值的集群被压缩为摘要
4. 根据回忆频率更新记忆相关性分数

### 配置

```toml
[self_evolution.l1]
enabled = true
schedule = "after_session"  # 或 "hourly", "daily"
compaction_threshold = 10
cluster_similarity = 0.8
min_access_count = 2
```

### 相关页面

- [自进化概览](/zh/prx/self-evolution/)
- [记忆维护](/zh/prx/memory/retrieval#hygiene)
- [L2: 提示词优化](#l2-prompt)

---

## L2: 提示词进化 {#l2-prompt}

L2 以中等频率运行，精炼 Agent 的系统提示词。它分析对话质量指标并提出提示词修改建议，通过 A/B 测试框架在永久采用前进行验证。

### 概述

L2 进化处理：

- **系统提示词精炼** -- 提高指令清晰度和任务覆盖面
- **人格调优** -- 调整语调、详细程度和沟通风格
- **工具使用说明** -- 优化向 LLM 描述工具的方式
- **A/B 测试** -- 在推广前统计验证提示词变更

### A/B 测试框架

当提出提示词修改时，L2 在可配置的评估期内并行运行原始和修改后的提示词：

1. **分流** -- 在原始和候选提示词之间交替
2. **收集指标** -- 追踪任务完成率、用户满意度、工具使用效率
3. **统计检验** -- 应用显著性检验确定优胜者
4. **推广或回滚** -- 采用优胜者或保留原始版本

### 配置

```toml
[self_evolution.l2]
enabled = false
schedule = "weekly"
min_samples = 50
confidence_level = 0.95
max_concurrent_experiments = 2
```

### 相关页面

- [自进化概览](/zh/prx/self-evolution/)
- [L1: 记忆进化](#l1-memory)
- [L3: 策略调优](#l3-strategy)
- [安全与回滚](/zh/prx/self-evolution/pipeline#safety)

---

## L3: 策略进化 {#l3-strategy}

L3 是影响最大、频率最低的进化层。它修改 Agent 的战略行为 -- 工具访问策略、LLM 路由规则和治理参数。由于影响范围广，L3 变更始终需要显式批准。

### 概述

L3 进化处理：

- **工具策略调优** -- 调整可用工具及其权限级别
- **路由优化** -- 根据性能数据精炼模型选择启发式
- **治理参数** -- 调优安全阈值、速率限制和审批工作流
- **成本优化** -- 在质量和资源使用之间取得平衡

### 工作原理

1. L3 在数周/数月内收集聚合性能数据
2. 识别模式（例如，更便宜的模型可以充分处理 80% 的查询）
3. 提出带有预期影响分析的策略变更
4. 变更排队等待人工批准
5. 批准的变更带有自动回滚能力地应用

### 配置

```toml
[self_evolution.l3]
enabled = false
schedule = "monthly"
require_approval = true
rollback_window_hours = 168  # 7 天
max_policy_changes_per_cycle = 3
```

### 相关页面

- [自进化概览](/zh/prx/self-evolution/)
- [L2: 提示词优化](#l2-prompt)
- [进化流水线](/zh/prx/self-evolution/pipeline)
- [安全与回滚](/zh/prx/self-evolution/pipeline#safety)
