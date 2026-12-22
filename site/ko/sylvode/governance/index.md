---
title: 거버넌스 센터
description: Sylvode의 거버넌스 센터는 투명한 팀 의사결정을 위해 제안, 투표 규칙, 결정 기록, 신뢰 점수, 거부권과 에스컬레이션, 이의 신청, 영향 리뷰, 감사 로그를 제공합니다.
---
# 거버넌스 센터

거버넌스 센터는 프로젝트 관리에 구조화된 의사결정을 도입합니다. 제안, 투표, 결정 기록, 신뢰 점수, 거부권과 에스컬레이션, 이의 신청, 영향 리뷰, 감사 로그를 제공합니다.

## 거버넌스가 필요한 이유

- **결정이 문서화됩니다.** 제안, 투표, 결정이 저장되며, 거버넌스 작업은 감사 로그에 기록됩니다.
- **규칙이 명시적입니다.** 각 제안은 자신의 투표 규칙과 리뷰 주기를 지정합니다.
- **권한이 분산됩니다.** 거부권자는 제안을 멈출 수 있고, 제안 작성자는 거부권을 해당 도메인 거부권자들의 투표로 에스컬레이션할 수 있습니다.
- **참여는 실적에 따라 가중됩니다.** 프로젝트와 도메인별 신뢰 점수가 각 투표자의 투표 가중치를 정합니다.

## 거버넌스 모듈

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

| 모듈 | 설명 |
|--------|-------------|
| [제안](#proposals) | 제안 생성, 토론, 제출, 투표 |
| [투표 및 결정](#voting) | 투표 규칙, 가중 집계, 결정 기록, 거부권과 에스컬레이션 |
| [신뢰 점수](#trust-scores) | 프로젝트와 도메인별 사용자 점수, 레벨, 투표 가중치, 이의 신청 |
| 결정 도메인 | 제안, 거부권자, 신뢰 점수의 범위가 되는 프로젝트별 도메인 |
| 영향 리뷰 | 참여자가 함께하는 결정 이후 리뷰 |
| 감사 로그 | 거버넌스 작업 기록 |

웹 UI에는 **Proposals**, **Governance**(**Config** 및 **Audit logs** 포함), **Proposal templates**, **Impact reviews**, **Trust board**, **Decisions analytics** 페이지가 있습니다.

## 데이터베이스 테이블

거버넌스 모듈은 다음 테이블에 데이터를 저장합니다:

| 테이블 | 용도 |
|-------|---------|
| `proposals` | 제안 기록 |
| `proposal_templates` | 재사용 가능한 제안 템플릿 |
| `proposal_comments` | 제안에 대한 토론 |
| `proposal_issue_links` | 제안과 이슈 간의 링크 |
| `votes` | 개별 투표 |
| `decisions` | 결정 기록 |
| `decision_domains` | 결정 도메인 |
| `decision_audit_reports` | 감사 보고서 |
| `governance_configs` | 프로젝트별 거버넌스 설정 |
| `governance_audit_logs` | 거버넌스 작업 로그 |
| `vetoers` | 프로젝트와 도메인별 거부권을 가진 사용자 |
| `veto_events` | 거부권 행사 및 에스컬레이션 |
| `appeals` | 신뢰 점수 변동에 대한 이의 신청 |
| `trust_scores` | 현재 신뢰 점수 |
| `trust_score_logs` | 신뢰 점수 변동 이력 |
| `impact_reviews` | 영향 리뷰 |
| `impact_metrics` | 영향 리뷰 지표 |
| `review_participants` | 영향 리뷰 참여자 |
| `feedback_loop_links` | 피드백 루프 링크 |

## API 엔드포인트

모든 경로는 `/api/v1` 기준 상대 경로입니다:

| 분류 | 경로 | 작업 |
|----------|-------|------------|
| 제안 | `/proposals`, `/proposals/{id}`, `/proposals/{id}/submit`, `/proposals/{id}/start-voting`, `/proposals/{id}/archive`, `/proposals/{id}/votes`, `/proposals/{id}/comments`, `/proposals/{id}/issues` | 생성, 수정, 제출, 투표, 댓글, 이슈 연결, 보관 |
| 거부권 | `/proposals/{id}/veto`, `/proposals/{id}/veto/escalation`, `/proposals/{id}/veto/escalation/vote`, `/vetoers` | 거부권 행사, 철회, 에스컬레이션, 에스컬레이션 투표, 거부권자 관리 |
| 결정 | `/decisions`, `/decisions/{id}`, `/proposals/{id}/decision`, `/decisions/analytics` | 결정 기록 |
| 거버넌스 | `/governance/config`, `/governance/audit-logs` | 프로젝트별 설정, 감사 로그 |
| 신뢰 점수 | `/trust-scores`, `/trust-scores/{user_id}`, `/trust-scores/{user_id}/history`, `/trust-scores/appeals` | 점수, 이력, 이의 신청 |
| 템플릿 | `/proposal-templates` | 제안 템플릿 |
| 영향 리뷰 | `/proposals/{id}/impact-review`, `/impact-reviews` | 영향 리뷰와 참여자 |
| 도메인 | `/projects/{project_id}/domains`, `/decision-domains` | 결정 도메인 |

전체 목록은 [엔드포인트 레퍼런스](/ko/sylvode/api/#endpoints)를 참조하세요.

## MCP 도구

| 도구 | 필수 파라미터 | 설명 |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | 제안 목록 조회. 선택 필터 `status`, `proposal_type`, `domain` |
| `proposals.get` | `proposal_id` | 제안 상세 조회 |
| `proposals.create` | `title`, `content`, `project_id` | 초안 상태로 제안 생성 |
| `proposals.create_from_result` | `check_result_id` | 검사 결과로부터 제안 생성 |
| `check_results.create` | `project_id`, `title`, `summary` | 고위험 작업에 대한 검사 결과 기록 |
| `context.get_governance` | `project_id` | 프로젝트의 거버넌스 및 워크플로우 컨텍스트 |

## 다음 단계

- [제안](#proposals) -- 제안 생성 및 관리
- [투표 및 결정](#voting) -- 투표 규칙과 결정
- [신뢰 점수](#trust-scores) -- 신뢰 점수의 작동 방식

---

## 제안 {#proposals}

제안은 Sylvode에서 거버넌스 결정의 진입점입니다. 제안은 팀의 의견이 필요한 변경이나 결정을 설명하며, 초안에서 투표를 거쳐 결정에 이르는 고정된 생명주기를 따릅니다.

### 제안 생명주기

```mermaid
graph LR
    DRAFT["draft"] -->|submit| OPEN["open"]
    OPEN -->|start-voting or discussion window ends| VOTING["voting"]
    VOTING -->|voting window ends| APPROVED["approved"]
    VOTING -->|voting window ends| REJECTED["rejected"]
    OPEN -->|veto| VETOED["vetoed"]
    VOTING -->|veto| VETOED
```

| 상태 | 제안이 이 상태가 되는 경우 |
|--------|---------------------------|
| `draft` | 생성된 직후입니다. 초안만 편집할 수 있습니다. |
| `open` | 작성자가 제출합니다(`POST /proposals/{id}/submit`). 논의 기간이 시작됩니다. |
| `voting` | 작성자가 투표를 시작하거나(`POST /proposals/{id}/start-voting`), 논의 기간이 지나면 워커가 이 상태로 전환합니다. |
| `approved` / `rejected` | 투표 기간이 지나면 워커가 투표를 집계하고 결정을 기록합니다. |
| `vetoed` | 제안이 `open` 또는 `voting` 상태일 때 제안 도메인 중 하나의 거부권자가 거부권을 행사합니다. |
| `archived` | 작성자 또는 관리자가 보관합니다(`POST /proposals/{id}/archive`). |

#### 사이클 템플릿 {#cycle-templates}

사이클 템플릿은 논의 기간과 투표 기간을 정합니다:

| `cycle_template` | 논의 | 투표 |
|------------------|-----------:|-------:|
| `rapid` | 1시간 | 1시간 |
| `fast` | 24시간 | 24시간 |
| `standard` | 72시간 | 48시간 |
| `critical` | 168시간 | 72시간 |

지정하지 않으면 기본값은 제안 유형에 따라 달라집니다. `architecture`와 `resource`는 `standard`, `governance`는 `critical`, 나머지는 `rapid`입니다.

### 제안 생성

#### 웹 UI를 통해

**제안**을 열고 제목, 유형, 내용, 도메인을 입력해 새 제안을 생성합니다.

#### API를 통해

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

| 필드 | 필수 | 값 |
|-------|----------|--------|
| `title` | 예 | -- |
| `proposal_type` | 예 | `feature`, `architecture`, `priority`, `resource`, `governance`, `bugfix` |
| `content` | 예 | 제안 본문 |
| `domains` | 예 | 결정 도메인 최소 1개 |
| `voting_rule` | 아니요 | `simple_majority`(기본값), `absolute_majority`, `consensus` |
| `cycle_template` | 아니요 | `rapid`, `fast`, `standard`, `critical` |
| `template_id` | 아니요 | 필드를 채울 제안 템플릿 |
| `workspace_id` | 아니요 | 템플릿이나 작성자의 단일 워크스페이스에서 추론할 수 없을 때만 필요 |

#### MCP를 통해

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

### 제안 템플릿

템플릿은 프로젝트별로 제안 형식을 표준화합니다. 템플릿에는 `name`, 선택 항목인 `description`과 `template_type`, JSON 형식의 `content`, 그리고 `is_default` / `is_active` 플래그가 있습니다. 템플릿은 `/api/v1/proposal-templates`와 **제안 템플릿** 페이지에서 관리합니다. 비활성 템플릿으로는 제안을 생성할 수 없습니다.

### 제안을 이슈에 연결

`issue_id`와 함께 `POST /api/v1/proposals/{id}/issues`를 호출하면 이슈가 제안에 연결됩니다. `GET`은 연결된 이슈 목록을 반환하고, `DELETE /api/v1/proposals/{proposal_id}/issues/{issue_id}`는 연결을 제거합니다. 연결은 `proposal_issue_links`에 저장됩니다.

### 제안 댓글

각 제안에는 이슈 댓글과 별개인 자체 논의 스레드가 있습니다. 댓글에는 `content`와 `comment_type`이 있으며, `comment_type`은 `support`, `concern`, `objection`, `amendment`, `general` 중 하나입니다.

```bash
curl -X POST http://localhost:8081/api/v1/proposals/<proposal_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"comment_type": "concern", "content": "What about the build time?"}'
```

### MCP 도구

| 도구 | 필수 파라미터 | 설명 |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | 제안 목록 조회. 선택적 `status`, `proposal_type`, `domain` 필터 |
| `proposals.get` | `proposal_id` | 제안 상세 조회 |
| `proposals.create` | `title`, `content`, `project_id` | 초안 상태의 제안 생성 |
| `proposals.create_from_result` | `check_result_id` | 검사 결과로부터 제안 생성 |

### 다음 단계

- [투표 및 결정](#voting) -- 투표 집계 방식과 결정 기록
- [신뢰 점수](#trust-scores) -- 신뢰 점수가 투표 가중치를 정하는 방식
- [거버넌스 개요](/ko/sylvode/governance/) -- 모든 거버넌스 모듈

---

## 투표 및 결정 {#voting}

투표는 거버넌스 제안의 결과를 결정합니다. 각 제안은 자신의 **투표 규칙**을 지정하고, 투표는 투표자의 신뢰 점수에 따라 가중되며, 투표 기간이 끝나면 워커가 투표를 확정하고 **결정**을 기록합니다.

### 투표 프로세스

1. 제안이 `voting` 상태에 들어갑니다. 작성자가 투표를 시작하거나, 토론 기간이 지난 뒤 워커가 상태를 옮깁니다([제안](#cycle-templates) 참조).
2. 참여자가 `yes`, `no` 또는 `abstain`으로 투표하며, 이유를 선택적으로 덧붙일 수 있습니다. 투표가 열려 있는 동안에는 투표를 철회할 수 있습니다.
3. 투표 기간이 지나면 워커가 표를 집계하고 투표 규칙을 적용하여 제안을 `approved` 또는 `rejected`로 설정합니다.
4. 결과와 함께 결정 기록이 생성됩니다.

투표 기간이 지난 뒤에 던진 표는 워커가 제안을 확정하기 전이라도 거부됩니다.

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

### 투표 규칙

| `voting_rule` | 승인 조건 |
|---------------|---------------|
| `simple_majority`(기본값) | 가중 찬성이 가중 반대보다 많음 |
| `absolute_majority` | 가중 찬성이 가중 찬성과 반대 합계의 67% 이상 |
| `consensus` | 가중 찬성이 가중 찬성과 반대 합계의 80% 이상 |

기권은 집계되지만 결과에는 가중 반영되지 않습니다. 찬성이나 반대 표가 하나도 없는 제안은 거부됩니다.

### 가중 투표

각 표는 투표자의 투표 가중치만큼 계산됩니다. 가중치는 제안의 프로젝트(및 도메인)에서의 투표자 신뢰 점수에서 가져오며, 0.5에서 2.0 사이입니다. 가중치가 산출되는 방식은 [신뢰 점수](#trust-scores)를 참조하세요.

### 거버넌스 설정 {#governance-configuration}

거버넌스 설정은 **프로젝트별로** 저장되며, `GET` / `PUT /api/v1/governance/config`(`project_id` 포함) 또는 **Governance → Config** 페이지에서 읽고 쓸 수 있습니다:

| 필드 | 설명 |
|-------|-------------|
| `review_required` | 불리언 리뷰 설정, 프로젝트의 거버넌스 컨텍스트에도 보고됨 |
| `auto_review_days` | 투표 종료 후 제안의 영향 리뷰 기한이 되는 일수(`>= 0`, 설정이 없으면 `30`) |
| `review_reminder_days` | 일 단위 리뷰 알림 설정(`>= 0`) |
| `audit_report_cron` | 감사 보고서 일정 |
| `trust_update_mode` | 신뢰 업데이트 모드, 최대 30자의 문자열 |
| `config` | 추가 JSON 설정 |

```bash
curl -X PUT http://localhost:8081/api/v1/governance/config \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"project_id": "<project_uuid>", "review_required": true, "auto_review_days": 7}'
```

투표 임계값은 설정 항목이 아닙니다. 임계값은 각 제안의 `voting_rule`과 `cycle_template`에서 결정됩니다.

### 결정 기록

워커가 투표를 확정하면 다음을 담은 **결정 기록**을 생성합니다:

- 제안
- 결과(`approved` 또는 `rejected`)
- 승인율
- 전체, 찬성, 반대, 기권 표 수
- 결정 시각

결정 기록을 수정하거나 삭제하는 엔드포인트는 없습니다.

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

### 거부권과 에스컬레이션 {#veto-and-escalation}

거부권자는 프로젝트와 결정 도메인별로 지정됩니다(`user_id`, `project_id`, `domain`과 함께 `POST /api/v1/vetoers`).

1. **거부권 행사.** 제안의 도메인 중 하나에 대한 거부권자가 `open` 또는 `voting` 상태인 제안에 이유와 함께 거부권을 행사합니다(`POST /api/v1/proposals/{id}/veto`). 제안은 `vetoed` 상태가 됩니다. 거부권자는 유효한 거부권을 철회할 수 있습니다(`DELETE`).
2. **에스컬레이션.** 제안 작성자만 유효한 거부권을 에스컬레이션할 수 있습니다(`POST /api/v1/proposals/{id}/veto/escalation`).
3. **에스컬레이션 투표.** 에스컬레이션 후 48시간 이내에 해당 거부권 도메인의 거부권자들이 거부권을 뒤집을지 유지할지 투표합니다(`{"overturn": true}` 또는 `false`와 함께 `POST /api/v1/proposals/{id}/veto/escalation/vote`). 그 도메인 거부권자의 3분의 2 이상이 뒤집기에 투표하면 거부권이 무효화되고, 제안은 투표 기간이 아직 열려 있으면 `voting`으로, 그렇지 않으면 `open`으로 돌아갑니다.

### 감사 로그

제안 및 설정 변경과 같은 거버넌스 작업은 행위자, 작업, 리소스, 이전 값과 새 값과 함께 `governance_audit_logs`에 기록됩니다:

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/governance/audit-logs?project_id=<project_uuid>"
```

필터: `project_id`, `action`, `resource_type`, `actor_id`, `start_at`, `end_at`, 그리고 `page`와 `per_page`.

### 결정 도메인

결정 도메인은 프로젝트별로 제안을 분류합니다(예: "architecture" 또는 "process"). 거부권자와 신뢰 점수는 도메인 범위로 적용됩니다. 도메인은 `/api/v1/projects/{project_id}/domains`에서 관리합니다.

### 다음 단계

- [신뢰 점수](#trust-scores) -- 투표 가중치가 산출되는 방식
- [제안](#proposals) -- 제안 수명 주기
- [거버넌스 개요](/ko/sylvode/governance/) -- 모든 거버넌스 모듈

---

## 신뢰 점수 {#trust-scores}

신뢰 점수는 각 참여자의 거버넌스 이력을 기록합니다. 점수는 사용자별, 프로젝트별, 도메인별로 관리되며(`global`은 프로젝트 전체 도메인), 사람 참여자와 AI 참여자 모두에게 동일하게 적용됩니다. 점수는 **신뢰 레벨**과 투표 집계에 쓰이는 **투표 가중치**를 결정합니다.

### 점수 변동 방식

새 점수는 **100**에서 시작합니다. 점수는 다음 이벤트에서 변동됩니다:

| 이벤트 | 효과 |
|-------|--------|
| 제안이 승인됨 | 작성자가 2점 획득 |
| 제안이 거부됨 | 작성자가 1점 감점 |
| 이의 신청이 수락됨 | 이의 신청된 변동이 취소됨 |
| 영향 검토가 완료됨 | 검토의 변동값만큼 점수 변동 |

점수는 0 아래로 내려가지 않습니다. 모든 변동은 `trust_score_logs`에 기록됩니다.

### 레벨과 투표 가중치

| 점수 | 레벨 |
|-------|-------|
| 50 미만 | `observer` |
| 50~99 | `advisor` |
| 100~199 | `voter` |
| 200~299 | `vetoer` |
| 300 이상 | `autonomous` |

레벨은 점수에 붙는 이름일 뿐이며, 거부권 자체는 `/api/v1/vetoers`를 통해 프로젝트와 도메인별로 부여됩니다([거부권과 에스컬레이션](#veto-and-escalation) 참조).

투표 가중치는 `1 + (score - 100) / 200`이며, 0.5~2.0 범위로 제한됩니다. 점수 100은 가중치 1.0, 점수 0은 0.5, 점수 300 이상은 2.0이 됩니다.

투표가 집계될 때 각 투표자의 가중치는 제안이 속한 프로젝트에서의 신뢰 점수로 조회합니다. 제안에 도메인이 있으면 해당 도메인의 점수를, 없으면 `global` 점수를 사용합니다. [투표 및 결정](#voting)을 참조하세요.

### 신뢰 점수 조회

#### 웹 UI를 통해

**신뢰 보드** 페이지에서 점수 목록을 볼 수 있으며, 각 사용자의 신뢰 페이지에는 해당 사용자의 점수와 이력이 표시됩니다.

#### API를 통해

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

`GET /api/v1/trust-scores/{user_id}/{domain}`은 한 도메인의 점수를 반환합니다.

### 신뢰 점수 이력

`trust_score_logs`의 각 항목에는 사용자, 이전 점수와 새 점수, 사유, 변동 시각이 기록됩니다. 이의 신청은 이 항목을 참조합니다.

### 이의 신청

점수 변동이 잘못되었다고 생각하는 참여자는 이의를 신청할 수 있습니다:

1. 점수 이력에서 해당 변동을 찾습니다. 각 항목에는 id가 있습니다.
2. 해당 `log_id`, 사유, 선택적 증거와 함께 이의 신청을 제출합니다.
3. 검토자가 선택적 메모와 함께 이의 신청을 `accepted` 또는 `rejected`로 설정합니다. 수락된 이의 신청은 해당 점수 변동을 취소합니다.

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

이의 신청 목록은 `GET /api/v1/trust-scores/appeals`(필터 `status`, `mine`)와 **이의 신청** 페이지에서 조회합니다.

### 영향 검토

영향 검토는 결정된 제안을 사후에 평가합니다. 투표 종료 후 설정 가능한 일수가 지나면 검토 기한이 되며(`auto_review_days`, [거버넌스 설정](#governance-configuration) 참조), 참여자와 지표를 가지고, 검토 완료 시 신뢰 점수가 변동될 수 있습니다. 영향 검토는 `/api/v1/proposals/{id}/impact-review`와 `/api/v1/impact-reviews` 아래에서 관리합니다.

### 다음 단계

- [투표 및 결정](#voting) -- 가중치가 적용되는 방식
- [제안](#proposals) -- 제안 생명주기
- [거버넌스 개요](/ko/sylvode/governance/) -- 모든 거버넌스 모듈
