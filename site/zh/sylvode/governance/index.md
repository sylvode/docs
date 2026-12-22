---
title: 治理中心
description: Sylvode 的治理中心提供提案、投票规则、决策记录、信任分、否决与升级、申诉、影响评审和审计日志，实现透明的团队决策。
---
# 治理中心

治理中心为项目管理带来结构化的决策机制。它提供提案、投票、决策记录、信任分、否决与升级、申诉、影响评审和审计日志。

## 为什么需要治理？

- **决策有记录。** 提案、投票和决策都会被保存，治理操作会写入审计日志。
- **规则明确。** 每个提案都会写明其投票规则和评审周期。
- **权力分散。** 否决权人可以阻止提案，提案作者可以将否决升级为由该域否决权人参与的投票。
- **参与权重取决于过往表现。** 按项目和域计算的信任分决定每位投票者的投票权重。

## 治理模块

```mermaid
graph TB
    GOV["Governance Center"]
    GOV --> PROP["Proposals<br/>Draft · Open · Voting"]
    GOV --> VOTE["Voting<br/>Rules · Weighted tally"]
    GOV --> DEC["Decision Records"]
    GOV --> VETO["Veto & Escalation"]
    GOV --> TRUST["Trust Scores<br/>Levels · History · Appeals"]
    GOV --> AUDIT["Audit Logs"]

    PROP --> VOTE
    VOTE --> DEC
    VETO --> PROP
    TRUST --> VOTE
```

| 模块 | 说明 |
|------|------|
| [提案](#proposals) | 创建、讨论、提交提案并对其投票 |
| [投票与决策](#voting) | 投票规则、加权计票、决策记录、否决与升级 |
| [信任分](#trust-scores) | 按项目和域计算的用户评分、等级、投票权重和申诉 |
| 决策域 | 按项目划分的域，提案、否决权人和信任分都限定在域内 |
| 影响评审 | 决策后的评审，包含参与者 |
| 审计日志 | 治理操作记录 |

网页 UI 提供 **Proposals**、**Governance**（含 **Config** 和 **Audit logs**）、**Proposal templates**、**Impact reviews**、**Trust board** 和 **Decisions analytics** 页面。

## 数据库表

治理模块将数据存储在以下表中：

| 表 | 用途 |
|----|------|
| `proposals` | 提案记录 |
| `proposal_templates` | 可复用的提案模板 |
| `proposal_comments` | 提案讨论 |
| `proposal_issue_links` | 提案与 Issue 的关联 |
| `votes` | 单条投票 |
| `decisions` | 决策记录 |
| `decision_domains` | 决策域 |
| `decision_audit_reports` | 审计报告 |
| `governance_configs` | 按项目的治理设置 |
| `governance_audit_logs` | 治理操作日志 |
| `vetoers` | 拥有否决权的用户，按项目和域划分 |
| `veto_events` | 否决与升级 |
| `appeals` | 针对信任分变更的申诉 |
| `trust_scores` | 当前信任分 |
| `trust_score_logs` | 信任分变更历史 |
| `impact_reviews` | 影响评审 |
| `impact_metrics` | 影响评审指标 |
| `review_participants` | 影响评审参与者 |
| `feedback_loop_links` | 反馈环关联 |

## API 端点

所有路径均相对于 `/api/v1`：

| 类别 | 路径 | 操作 |
|------|------|------|
| 提案 | `/proposals`, `/proposals/{id}`, `/proposals/{id}/submit`, `/proposals/{id}/start-voting`, `/proposals/{id}/archive`, `/proposals/{id}/votes`, `/proposals/{id}/comments`, `/proposals/{id}/issues` | 创建、更新、提交、投票、评论、关联 Issue、归档 |
| 否决 | `/proposals/{id}/veto`, `/proposals/{id}/veto/escalation`, `/proposals/{id}/veto/escalation/vote`, `/vetoers` | 否决、撤回、升级、对升级投票、管理否决权人 |
| 决策 | `/decisions`, `/decisions/{id}`, `/proposals/{id}/decision`, `/decisions/analytics` | 决策记录 |
| 治理 | `/governance/config`, `/governance/audit-logs` | 按项目配置、审计日志 |
| 信任分 | `/trust-scores`, `/trust-scores/{user_id}`, `/trust-scores/{user_id}/history`, `/trust-scores/appeals` | 评分、历史、申诉 |
| 模板 | `/proposal-templates` | 提案模板 |
| 影响评审 | `/proposals/{id}/impact-review`, `/impact-reviews` | 影响评审及参与者 |
| 域 | `/projects/{project_id}/domains`, `/decision-domains` | 决策域 |

完整列表见 [端点参考](/zh/sylvode/api/#endpoints)。

## MCP 工具

| 工具 | 必填参数 | 说明 |
|------|----------|------|
| `proposals.list` | `project_id` | 列出提案；可选 `status`、`proposal_type`、`domain` 筛选 |
| `proposals.get` | `proposal_id` | 获取提案详情 |
| `proposals.create` | `title`, `content`, `project_id` | 以草稿状态创建提案 |
| `proposals.create_from_result` | `check_result_id` | 从检查结果创建提案 |
| `check_results.create` | `project_id`, `title`, `summary` | 为高风险操作记录检查结果 |
| `context.get_governance` | `project_id` | 项目的治理与工作流上下文 |

## 下一步

- [提案](#proposals) -- 创建和管理提案
- [投票与决策](#voting) -- 投票规则与决策
- [信任分](#trust-scores) -- 信任分的工作原理

---

## 提案 {#proposals}

提案是 Sylvode 治理决策的入口。提案描述一项需要团队参与的变更或决策，并沿着固定的生命周期推进：从草稿到投票，再到形成决策。

### 提案生命周期

```mermaid
graph LR
    DRAFT["draft"] -->|submit| OPEN["open"]
    OPEN -->|start-voting or discussion window ends| VOTING["voting"]
    VOTING -->|voting window ends| APPROVED["approved"]
    VOTING -->|voting window ends| REJECTED["rejected"]
    OPEN -->|veto| VETOED["vetoed"]
    VOTING -->|veto| VETOED
```

| 状态 | 如何进入该状态 |
|------|----------------|
| `draft` | 创建后即处于此状态。只有草稿可以编辑。 |
| `open` | 作者提交提案（`POST /proposals/{id}/submit`），讨论窗口开始。 |
| `voting` | 作者开启投票（`POST /proposals/{id}/start-voting`），或讨论窗口结束后由 worker 推进。 |
| `approved` / `rejected` | 投票窗口结束后，worker 结算投票并记录决策。 |
| `vetoed` | 提案处于 `open` 或 `voting` 时，被其某个域的否决权人否决。 |
| `archived` | 作者或管理员将其归档（`POST /proposals/{id}/archive`）。 |

#### 周期模板 {#cycle-templates}

周期模板设定讨论窗口和投票窗口：

| `cycle_template` | 讨论 | 投票 |
|------------------|-----:|-----:|
| `rapid` | 1 小时 | 1 小时 |
| `fast` | 24 小时 | 24 小时 |
| `standard` | 72 小时 | 48 小时 |
| `critical` | 168 小时 | 72 小时 |

未指定时，默认值取决于提案类型：`architecture` 和 `resource` 为 `standard`，`governance` 为 `critical`，其余类型为 `rapid`。

### 创建提案

#### 通过网页 UI

打开 **Proposals**，新建提案并填写标题、类型、内容和域。

#### 通过 API

```bash
curl -X POST http://localhost:8081/api/v1/proposals \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "title": "Adopt TypeScript for frontend modules",
    "proposal_type": "architecture",
    "content": "Migrate frontend modules from JavaScript to TypeScript for better type safety.",
    "domains": ["frontend"],
    "voting_rule": "simple_majority"
  }'
```

| 字段 | 必填 | 取值 |
|------|------|------|
| `title` | 是 | -- |
| `proposal_type` | 是 | `feature`, `architecture`, `priority`, `resource`, `governance`, `bugfix` |
| `content` | 是 | 提案正文 |
| `domains` | 是 | 至少一个决策域 |
| `voting_rule` | 否 | `simple_majority`（默认）、`absolute_majority`、`consensus` |
| `cycle_template` | 否 | `rapid`, `fast`, `standard`, `critical` |
| `template_id` | 否 | 用于填充字段的提案模板 |
| `workspace_id` | 否 | 仅当无法从模板或作者唯一所属的工作区推断时才需要 |

#### 通过 MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "proposals.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "title": "Adopt TypeScript for frontend modules",
      "content": "Migrate frontend modules from JavaScript to TypeScript."
    }
  }
}
```

### 提案模板

模板用于按项目统一提案格式。模板包含 `name`、可选的 `description` 和 `template_type`、JSON 格式的 `content`，以及 `is_default` / `is_active` 标志。模板通过 `/api/v1/proposal-templates` 和 **Proposal templates** 页面管理。未启用的模板不能用于创建提案。

### 关联提案到 Issue

向 `POST /api/v1/proposals/{id}/issues` 提交 `issue_id` 即可将 Issue 关联到提案；`GET` 列出已关联的 Issue，`DELETE /api/v1/proposals/{proposal_id}/issues/{issue_id}` 删除关联。关联关系存储在 `proposal_issue_links` 中。

### 提案评论

每个提案都有独立的讨论线程，与 Issue 评论分开。评论包含 `content` 和 `comment_type`：`support`、`concern`、`objection`、`amendment` 或 `general`。

```bash
curl -X POST http://localhost:8081/api/v1/proposals/<proposal_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"comment_type": "concern", "content": "What about the build time?"}'
```

### MCP 工具

| 工具 | 必填参数 | 说明 |
|------|----------|------|
| `proposals.list` | `project_id` | 列出提案；可选 `status`、`proposal_type`、`domain` 筛选 |
| `proposals.get` | `proposal_id` | 获取提案详情 |
| `proposals.create` | `title`, `content`, `project_id` | 以草稿状态创建提案 |
| `proposals.create_from_result` | `check_result_id` | 从检查结果创建提案 |

### 下一步

- [投票与决策](#voting) -- 如何计票以及如何记录决策
- [信任分](#trust-scores) -- 信任分如何决定投票权重
- [治理概述](/zh/sylvode/governance/) -- 全部治理模块

---

## 投票与决策 {#voting}

投票决定治理提案的结果。每个提案都写明其 **投票规则**；投票按投票者的信任分加权；投票窗口结束后，worker 结算投票并记录 **决策**。

### 投票流程

1. 提案进入 `voting`：由作者开启投票，或在讨论窗口结束后由 worker 推进（参见 [提案](#cycle-templates)）。
2. 参与者投票：`yes`、`no` 或 `abstain`，可附理由。投票开放期间可以撤回投票。
3. 投票窗口结束后，worker 统计票数、应用投票规则，并将提案设为 `approved` 或 `rejected`。
4. 创建记录结果的决策记录。

投票窗口结束后提交的投票会被拒绝，即使 worker 尚未结算该提案。

```bash
# Cast a vote
curl -X POST http://localhost:8081/api/v1/proposals/<proposal_id>/votes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"choice": "yes", "reason": "Improves type safety"}'

# Withdraw your vote
curl -X DELETE http://localhost:8081/api/v1/proposals/<proposal_id>/votes/mine \
  -H "Authorization: Bearer <token>"
```

### 投票规则

| `voting_rule` | 通过条件 |
|---------------|----------|
| `simple_majority`（默认） | 加权赞成票大于加权反对票 |
| `absolute_majority` | 加权赞成票至少占加权赞成票与反对票之和的 67% |
| `consensus` | 加权赞成票至少占加权赞成票与反对票之和的 80% |

弃权票会被计数，但不按权重计入结果。没有任何赞成或反对票的提案会被拒绝。

### 加权投票

每张票按投票者的投票权重计算，权重取自其在提案所属项目（及域）中的信任分，范围在 0.5 到 2.0 之间。权重的计算方式见 [信任分](#trust-scores)。

### 治理配置 {#governance-configuration}

治理设置 **按项目** 保存，可通过 `GET` / `PUT /api/v1/governance/config`（带 `project_id`）读写，也可在 **Governance → Config** 页面设置：

| 字段 | 说明 |
|------|------|
| `review_required` | 布尔型评审设置，也会出现在项目的治理上下文中 |
| `auto_review_days` | 投票结束后经过多少天提案的影响评审到期（`>= 0`；不存在配置时为 `30`） |
| `review_reminder_days` | 评审提醒设置，单位为天（`>= 0`） |
| `audit_report_cron` | 审计报告的调度计划 |
| `trust_update_mode` | 信任分更新模式，最多 30 个字符的字符串 |
| `config` | 其他 JSON 设置 |

```bash
curl -X PUT http://localhost:8081/api/v1/governance/config \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"project_id": "<project_uuid>", "review_required": true, "auto_review_days": 7}'
```

投票阈值不是配置项：它们来自每个提案的 `voting_rule` 和 `cycle_template`。

### 决策记录

worker 结算投票时会创建一条 **决策记录**，包含：

- 提案
- 结果（`approved` 或 `rejected`）
- 赞成率
- 总票数以及赞成、反对、弃权票数
- 决策时间

没有用于编辑或删除决策记录的端点。

```bash
# List decisions
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/decisions

# Get a specific decision
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/decisions/<decision_id>

# The decision of one proposal
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/proposals/<proposal_id>/decision
```

### 否决与升级 {#veto-and-escalation}

否决权按项目和决策域授予（`POST /api/v1/vetoers`，带 `user_id`、`project_id`、`domain`）。

1. **否决。** 提案某个域的否决权人可以对处于 `open` 或 `voting` 的提案说明理由并否决（`POST /api/v1/proposals/{id}/veto`），提案变为 `vetoed`。否决权人可以撤回仍然有效的否决（`DELETE`）。
2. **升级。** 只有提案作者可以升级有效的否决（`POST /api/v1/proposals/{id}/veto/escalation`）。
3. **升级投票。** 升级后 48 小时内，该否决所属域的否决权人投票决定推翻或维持否决（`POST /api/v1/proposals/{id}/veto/escalation/vote`，带 `{"overturn": true}` 或 `false`）。当该域至少三分之二的否决权人投票推翻时，否决被推翻：若提案的投票窗口仍未结束，提案回到 `voting`，否则回到 `open`。

### 审计日志

提案变更、配置变更等治理操作会写入 `governance_audit_logs`，记录操作者、操作、资源以及变更前后的值：

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/governance/audit-logs?project_id=<project_uuid>"
```

筛选参数：`project_id`、`action`、`resource_type`、`actor_id`、`start_at`、`end_at`，以及 `page` 和 `per_page`。

### 决策域

决策域按项目对提案进行分类（例如 "architecture" 或 "process"）。否决权人和信任分都限定在域内。域通过 `/api/v1/projects/{project_id}/domains` 管理。

### 下一步

- [信任分](#trust-scores) -- 投票权重如何得出
- [提案](#proposals) -- 提案生命周期
- [治理概述](/zh/sylvode/governance/) -- 全部治理模块

---

## 信任分 {#trust-scores}

信任分记录每位参与者的治理表现。分数按用户、按项目、按域分别保存（其中 `global` 表示项目级的全局域），人类和 AI 参与者同样适用。分数决定 **信任等级**，以及计票时使用的 **投票权重**。

### 分数如何变化

新分数从 **100** 开始。以下事件会改变分数：

| 事件 | 影响 |
|------|------|
| 提案通过 | 作者加 2 分 |
| 提案被拒绝 | 作者减 1 分 |
| 申诉被接受 | 撤销被申诉的那次变更 |
| 影响评审完成 | 分数按评审给出的差值变化 |

分数不会低于 0。每次变更都会写入 `trust_score_logs`。

### 等级与投票权重

| 分数 | 等级 |
|------|------|
| 低于 50 | `observer` |
| 50 到 99 | `advisor` |
| 100 到 199 | `voter` |
| 200 到 299 | `vetoer` |
| 300 及以上 | `autonomous` |

等级只是分数的标签；否决权本身通过 `/api/v1/vetoers` 按项目和域授予（参见 [否决与升级](#veto-and-escalation)）。

投票权重为 `1 + (score - 100) / 200`，并限定在 0.5 到 2.0 之间。分数 100 对应权重 1.0，分数 0 对应 0.5，分数 300 及以上对应 2.0。

结算投票时，每位投票者的权重取自其在提案所属项目中的信任分：提案有域时使用这些域的分数，否则使用 `global` 分数。参见 [投票与决策](#voting)。

### 查看信任分

#### 通过网页 UI

**Trust board** 页面列出各项分数，每个用户的信任页面显示其分数和历史。

#### 通过 API

```bash
# List trust scores
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/trust-scores

# One user's trust scores
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/trust-scores/<user_id>

# One user's score history
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/trust-scores/<user_id>/history
```

`GET /api/v1/trust-scores/{user_id}/{domain}` 返回某一个域中的分数。

### 信任分历史

`trust_score_logs` 中的每条记录包含用户、变更前后的分数、原因以及变更时间。申诉会引用这些记录。

### 申诉

参与者如果认为某次分数变更有误，可以提出申诉：

1. 在分数历史中找到该次变更；每条记录都有一个 id。
2. 使用该 `log_id` 提交申诉，附上理由和可选的证据。
3. 审核人将申诉设为 `accepted` 或 `rejected`，可附备注。申诉被接受后，被申诉的分数变更会被撤销。

```bash
# File an appeal
curl -X POST http://localhost:8081/api/v1/trust-scores/appeals \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"log_id": 123, "reason": "The rejected proposal was a test entry."}'

# Review an appeal
curl -X PATCH http://localhost:8081/api/v1/trust-scores/appeals/<appeal_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"status": "accepted", "review_note": "Confirmed."}'
```

申诉可通过 `GET /api/v1/trust-scores/appeals`（筛选参数 `status` 和 `mine`）和 **Appeals** 页面查看。

### 影响评审

影响评审在提案形成决策后对其进行事后评估。评审在投票结束后经过可配置的天数到期（[治理配置](#governance-configuration) 中的 `auto_review_days`），包含参与者和指标，评审完成后可能改变信任分。影响评审通过 `/api/v1/proposals/{id}/impact-review` 和 `/api/v1/impact-reviews` 管理。

### 下一步

- [投票与决策](#voting) -- 权重如何应用
- [提案](#proposals) -- 提案生命周期
- [治理概述](/zh/sylvode/governance/) -- 全部治理模块
