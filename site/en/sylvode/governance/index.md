---
title: Governance Center
description: Sylvode's governance center provides proposals, voting rules, decision records, trust scores, veto and escalation, appeals, impact reviews and audit logs for transparent team decision-making.
---
# Governance Center

The governance center brings structured decision-making to project management. It provides proposals, voting, decision records, trust scores, veto and escalation, appeals, impact reviews and audit logs.

## Why Governance?

- **Decisions are documented.** Proposals, votes and decisions are stored, and governance actions are written to an audit log.
- **Rules are explicit.** Each proposal names its voting rule and its review cycle.
- **Power is distributed.** Vetoers can stop a proposal, and the proposal's author can escalate a veto to a vote of the domain's vetoers.
- **Participation is weighted by track record.** Trust scores per project and domain set each voter's vote weight.

## Governance Modules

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

| Module | Description |
|--------|-------------|
| [Proposals](#proposals) | Create, discuss, submit and vote on proposals |
| [Voting & Decisions](#voting) | Voting rules, weighted tallies, decision records, veto and escalation |
| [Trust Scores](#trust-scores) | Per-user scores per project and domain, levels, vote weights and appeals |
| Decision domains | Domains per project that proposals, vetoers and trust scores are scoped to |
| Impact reviews | Post-decision reviews with participants |
| Audit logs | Record of governance actions |

The web UI has **Proposals**, **Governance** (with **Config** and **Audit logs**), **Proposal templates**, **Impact reviews**, **Trust board** and **Decisions analytics** pages.

## Database Tables

The governance module stores its data in these tables:

| Table | Purpose |
|-------|---------|
| `proposals` | Proposal records |
| `proposal_templates` | Reusable proposal templates |
| `proposal_comments` | Discussion on proposals |
| `proposal_issue_links` | Links between proposals and issues |
| `votes` | Individual votes |
| `decisions` | Decision records |
| `decision_domains` | Decision domains |
| `decision_audit_reports` | Audit reports |
| `governance_configs` | Per-project governance settings |
| `governance_audit_logs` | Governance action log |
| `vetoers` | Users with veto power, per project and domain |
| `veto_events` | Vetoes and escalations |
| `appeals` | Appeals against trust score changes |
| `trust_scores` | Current trust scores |
| `trust_score_logs` | Trust score change history |
| `impact_reviews` | Impact reviews |
| `impact_metrics` | Impact review metrics |
| `review_participants` | Impact review participants |
| `feedback_loop_links` | Feedback loop links |

## API Endpoints

All paths are relative to `/api/v1`:

| Category | Paths | Operations |
|----------|-------|------------|
| Proposals | `/proposals`, `/proposals/{id}`, `/proposals/{id}/submit`, `/proposals/{id}/start-voting`, `/proposals/{id}/archive`, `/proposals/{id}/votes`, `/proposals/{id}/comments`, `/proposals/{id}/issues` | Create, update, submit, vote, comment, link issues, archive |
| Veto | `/proposals/{id}/veto`, `/proposals/{id}/veto/escalation`, `/proposals/{id}/veto/escalation/vote`, `/vetoers` | Veto, withdraw, escalate, vote on escalation, manage vetoers |
| Decisions | `/decisions`, `/decisions/{id}`, `/proposals/{id}/decision`, `/decisions/analytics` | Decision records |
| Governance | `/governance/config`, `/governance/audit-logs` | Per-project configuration, audit logs |
| Trust scores | `/trust-scores`, `/trust-scores/{user_id}`, `/trust-scores/{user_id}/history`, `/trust-scores/appeals` | Scores, history, appeals |
| Templates | `/proposal-templates` | Proposal templates |
| Impact reviews | `/proposals/{id}/impact-review`, `/impact-reviews` | Impact reviews and participants |
| Domains | `/projects/{project_id}/domains`, `/decision-domains` | Decision domains |

See the [Endpoints Reference](/en/sylvode/api/#endpoints) for the full list.

## MCP Tools

| Tool | Required parameters | Description |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | List proposals; optional `status`, `proposal_type`, `domain` filters |
| `proposals.get` | `proposal_id` | Get proposal details |
| `proposals.create` | `title`, `content`, `project_id` | Create a proposal in draft state |
| `proposals.create_from_result` | `check_result_id` | Create a proposal from a check result |
| `check_results.create` | `project_id`, `title`, `summary` | Record a check result for a high-risk action |
| `context.get_governance` | `project_id` | Governance and workflow context of a project |

## Next Steps

- [Proposals](#proposals) -- Create and manage proposals
- [Voting & Decisions](#voting) -- Voting rules and decisions
- [Trust Scores](#trust-scores) -- How trust scores work

---

## Proposals {#proposals}

Proposals are the entry point for governance decisions in Sylvode. A proposal describes a change or decision that needs the team's input and moves through a fixed lifecycle from draft through voting to a decision.

### Proposal Lifecycle

```mermaid
graph LR
    DRAFT["draft"] -->|submit| OPEN["open"]
    OPEN -->|start-voting or discussion window ends| VOTING["voting"]
    VOTING -->|voting window ends| APPROVED["approved"]
    VOTING -->|voting window ends| REJECTED["rejected"]
    OPEN -->|veto| VETOED["vetoed"]
    VOTING -->|veto| VETOED
```

| Status | How a proposal gets there |
|--------|---------------------------|
| `draft` | Created. Only drafts can be edited. |
| `open` | The author submits it (`POST /proposals/{id}/submit`). The discussion window starts. |
| `voting` | The author starts voting (`POST /proposals/{id}/start-voting`), or the worker moves it when the discussion window has passed. |
| `approved` / `rejected` | The worker settles the vote once the voting window has passed and records a decision. |
| `vetoed` | A vetoer of one of the proposal's domains vetoes it while it is `open` or `voting`. |
| `archived` | The author or an administrator archives it (`POST /proposals/{id}/archive`). |

#### Cycle Templates {#cycle-templates}

The cycle template sets the discussion and voting windows:

| `cycle_template` | Discussion | Voting |
|------------------|-----------:|-------:|
| `rapid` | 1 hour | 1 hour |
| `fast` | 24 hours | 24 hours |
| `standard` | 72 hours | 48 hours |
| `critical` | 168 hours | 72 hours |

When it is not given, the default depends on the proposal type: `standard` for `architecture` and `resource`, `critical` for `governance`, `rapid` for the others.

### Creating a Proposal

#### Via the Web UI

Open **Proposals** and create a new proposal with its title, type, content and domains.

#### Via the API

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

| Field | Required | Values |
|-------|----------|--------|
| `title` | Yes | -- |
| `proposal_type` | Yes | `feature`, `architecture`, `priority`, `resource`, `governance`, `bugfix` |
| `content` | Yes | Proposal text |
| `domains` | Yes | At least one decision domain |
| `voting_rule` | No | `simple_majority` (default), `absolute_majority`, `consensus` |
| `cycle_template` | No | `rapid`, `fast`, `standard`, `critical` |
| `template_id` | No | A proposal template to fill the fields from |
| `workspace_id` | No | Needed only when it cannot be inferred from the template or from the author's single workspace |

#### Via MCP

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

### Proposal Templates

Templates standardize proposals per project. A template has a `name`, optional `description` and `template_type`, a JSON `content`, and `is_default` / `is_active` flags. They are managed under `/api/v1/proposal-templates` and on the **Proposal templates** page. An inactive template cannot be used to create a proposal.

### Linking Proposals to Issues

`POST /api/v1/proposals/{id}/issues` with an `issue_id` links an issue to a proposal; `GET` lists the linked issues and `DELETE /api/v1/proposals/{proposal_id}/issues/{issue_id}` removes a link. Links are stored in `proposal_issue_links`.

### Proposal Comments

Each proposal has its own discussion thread, separate from issue comments. A comment has `content` and a `comment_type`: `support`, `concern`, `objection`, `amendment` or `general`.

```bash
curl -X POST http://localhost:8081/api/v1/proposals/<proposal_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"comment_type": "concern", "content": "What about the build time?"}'
```

### MCP Tools

| Tool | Required parameters | Description |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | List proposals; optional `status`, `proposal_type`, `domain` filters |
| `proposals.get` | `proposal_id` | Get proposal details |
| `proposals.create` | `title`, `content`, `project_id` | Create a proposal in draft state |
| `proposals.create_from_result` | `check_result_id` | Create a proposal from a check result |

### Next Steps

- [Voting & Decisions](#voting) -- How votes are counted and decisions recorded
- [Trust Scores](#trust-scores) -- How trust scores set vote weights
- [Governance Overview](/en/sylvode/governance/) -- All governance modules

---

## Voting & Decisions {#voting}

Voting decides the outcome of a governance proposal. Each proposal names its **voting rule**; votes are weighted by the voters' trust scores; and when the voting window ends, the worker settles the vote and records a **decision**.

### Voting Process

1. The proposal enters `voting`, either when its author starts voting or when the worker moves it after the discussion window (see [Proposals](#cycle-templates)).
2. Participants cast votes: `yes`, `no` or `abstain`, with an optional reason. A vote can be withdrawn while voting is open.
3. When the voting window has passed, the worker tallies the votes, applies the voting rule and sets the proposal to `approved` or `rejected`.
4. A decision record is created with the outcome.

Votes cast after the voting window has passed are rejected, even before the worker has settled the proposal.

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

### Voting Rules

| `voting_rule` | Approved when |
|---------------|---------------|
| `simple_majority` (default) | Weighted yes is greater than weighted no |
| `absolute_majority` | Weighted yes is at least 67% of weighted yes plus no |
| `consensus` | Weighted yes is at least 80% of weighted yes plus no |

Abstentions are counted but not weighted into the result. A proposal without any yes or no votes is rejected.

### Weighted Votes

Each vote counts with the voter's vote weight, taken from their trust score in the proposal's project (and domains), between 0.5 and 2.0. See [Trust Scores](#trust-scores) for how the weight is derived.

### Governance Configuration {#governance-configuration}

Governance settings are stored **per project** and read or written with `GET` / `PUT /api/v1/governance/config` (with `project_id`), or on the **Governance → Config** page:

| Field | Description |
|-------|-------------|
| `review_required` | Boolean review setting, also reported in the project's governance context |
| `auto_review_days` | Days after the end of voting at which a proposal's impact review becomes due (`>= 0`; `30` when no configuration exists) |
| `review_reminder_days` | Review reminder setting in days (`>= 0`) |
| `audit_report_cron` | Schedule of audit reports |
| `trust_update_mode` | Trust update mode, a string of at most 30 characters |
| `config` | Additional JSON settings |

```bash
curl -X PUT http://localhost:8081/api/v1/governance/config \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"project_id": "<project_uuid>", "review_required": true, "auto_review_days": 7}'
```

Voting thresholds are not configuration settings: they come from each proposal's `voting_rule` and `cycle_template`.

### Decision Records

When the worker settles a vote, it creates a **decision record** containing:

- the proposal
- the result (`approved` or `rejected`)
- the approval rate
- the total, yes, no and abstain vote counts
- the decision time

There are no endpoints to edit or delete a decision record.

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

### Veto and Escalation {#veto-and-escalation}

Vetoers are granted per project and decision domain (`POST /api/v1/vetoers` with `user_id`, `project_id`, `domain`).

1. **Veto.** A vetoer of one of the proposal's domains vetoes a proposal that is `open` or `voting`, with a reason (`POST /api/v1/proposals/{id}/veto`). The proposal becomes `vetoed`. The vetoer can withdraw an active veto (`DELETE`).
2. **Escalation.** Only the proposal's author can escalate an active veto (`POST /api/v1/proposals/{id}/veto/escalation`).
3. **Escalation vote.** Within 48 hours of the escalation, the vetoers of the veto's domain vote to overturn or uphold it (`POST /api/v1/proposals/{id}/veto/escalation/vote` with `{"overturn": true}` or `false`). When at least two thirds of that domain's vetoers have voted to overturn, the veto is overturned and the proposal returns to `voting` if its voting window is still open, otherwise to `open`.

### Audit Logs

Governance actions such as proposal and configuration changes are written to `governance_audit_logs` with the actor, action, resource and old and new values:

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/governance/audit-logs?project_id=<project_uuid>"
```

Filters: `project_id`, `action`, `resource_type`, `actor_id`, `start_at`, `end_at`, plus `page` and `per_page`.

### Decision Domains

Decision domains categorize proposals per project (for example "architecture" or "process"). Vetoers and trust scores are scoped to domains. Domains are managed under `/api/v1/projects/{project_id}/domains`.

### Next Steps

- [Trust Scores](#trust-scores) -- How vote weights are derived
- [Proposals](#proposals) -- The proposal lifecycle
- [Governance Overview](/en/sylvode/governance/) -- All governance modules

---

## Trust Scores {#trust-scores}

Trust scores record each participant's governance track record. A score is kept per user, per project and per domain (with `global` as the project-wide domain), for human and AI participants alike. The score determines a **trust level** and the **vote weight** used when votes are tallied.

### How Scores Change

New scores start at **100**. Scores change on these events:

| Event | Effect |
|-------|--------|
| A proposal is approved | The author gains 2 points |
| A proposal is rejected | The author loses 1 point |
| An appeal is accepted | The appealed change is reversed |
| An impact review is completed | The score changes by the review's delta |

A score never drops below 0. Every change is written to `trust_score_logs`.

### Levels and Vote Weight

| Score | Level |
|-------|-------|
| below 50 | `observer` |
| 50 to 99 | `advisor` |
| 100 to 199 | `voter` |
| 200 to 299 | `vetoer` |
| 300 and above | `autonomous` |

The level is a label of the score; veto power itself is granted per project and domain through `/api/v1/vetoers` (see [Veto and Escalation](#veto-and-escalation)).

The vote weight is `1 + (score - 100) / 200`, clamped to the range 0.5 to 2.0. A score of 100 gives a weight of 1.0, a score of 0 gives 0.5, and a score of 300 or more gives 2.0.

When a vote is settled, each voter's weight is looked up from their trust score in the proposal's project, using the proposal's domains when it has any and the `global` score otherwise. See [Voting & Decisions](#voting).

### Viewing Trust Scores

#### Via the Web UI

The **Trust board** page lists scores, and each user's trust page shows their score and history.

#### Via the API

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

`GET /api/v1/trust-scores/{user_id}/{domain}` returns the score in one domain.

### Trust Score History

Each entry in `trust_score_logs` records the user, the old and new score, the reason, and the time of the change. Appeals refer to these entries.

### Appeals

A participant who thinks a score change was wrong can appeal it:

1. Find the change in the score history; each entry has an id.
2. File an appeal with that `log_id`, a reason and optional evidence.
3. A reviewer sets the appeal to `accepted` or `rejected`, with an optional note. An accepted appeal reverses the appealed score change.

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

Appeals are listed with `GET /api/v1/trust-scores/appeals` (filters `status` and `mine`) and on the **Appeals** page.

### Impact Reviews

An impact review assesses a decided proposal after the fact. It becomes due a configurable number of days after voting ends (`auto_review_days` in the [governance configuration](#governance-configuration)), has participants and metrics, and its completion can change trust scores. Impact reviews are managed under `/api/v1/proposals/{id}/impact-review` and `/api/v1/impact-reviews`.

### Next Steps

- [Voting & Decisions](#voting) -- How weights are applied
- [Proposals](#proposals) -- The proposal lifecycle
- [Governance Overview](/en/sylvode/governance/) -- All governance modules
