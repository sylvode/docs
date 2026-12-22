---
title: ガバナンスセンター
description: Sylvode のガバナンスセンターは、透明なチームの意思決定のために、提案、投票ルール、決定記録、信頼スコア、拒否権とエスカレーション、異議申し立て、影響レビュー、監査ログを提供します。
---
# ガバナンスセンター

ガバナンスセンターは、プロジェクト管理に構造化された意思決定をもたらします。提案、投票、決定記録、信頼スコア、拒否権とエスカレーション、異議申し立て、影響レビュー、監査ログを提供します。

## なぜガバナンスが必要なのか？

- **決定が文書化される。** 提案、投票、決定は保存され、ガバナンス操作は監査ログに記録されます。
- **ルールが明示される。** 各提案には、その投票ルールとレビューサイクルが明記されます。
- **権限が分散される。** 拒否権保持者は提案を止めることができ、提案の作成者はその拒否権を、ドメインの拒否権保持者による投票へエスカレーションできます。
- **参加は実績で重み付けされる。** プロジェクトとドメインごとの信頼スコアが、各投票者の投票の重みを決めます。

## ガバナンスモジュール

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

| モジュール | 説明 |
|--------|-------------|
| [提案](#proposals) | 提案の作成、議論、提出、投票 |
| [投票と決定](#voting) | 投票ルール、重み付き集計、決定記録、拒否権とエスカレーション |
| [信頼スコア](#trust-scores) | プロジェクトとドメインごとのユーザー別スコア、レベル、投票の重み、異議申し立て |
| 決定ドメイン | 提案、拒否権保持者、信頼スコアのスコープとなる、プロジェクトごとのドメイン |
| 影響レビュー | 参加者による決定後のレビュー |
| 監査ログ | ガバナンス操作の記録 |

Web UI には **Proposals**、**Governance**（**Config** と **Audit logs** を含む）、**Proposal templates**、**Impact reviews**、**Trust board**、**Decisions analytics** の各ページがあります。

## データベーステーブル

ガバナンスモジュールは、次のテーブルにデータを保存します。

| テーブル | 目的 |
|-------|---------|
| `proposals` | 提案レコード |
| `proposal_templates` | 再利用可能な提案テンプレート |
| `proposal_comments` | 提案に関するディスカッション |
| `proposal_issue_links` | 提案とイシューのリンク |
| `votes` | 個々の投票 |
| `decisions` | 決定記録 |
| `decision_domains` | 決定ドメイン |
| `decision_audit_reports` | 監査レポート |
| `governance_configs` | プロジェクトごとのガバナンス設定 |
| `governance_audit_logs` | ガバナンス操作ログ |
| `vetoers` | プロジェクトとドメインごとの拒否権を持つユーザー |
| `veto_events` | 拒否権とエスカレーション |
| `appeals` | 信頼スコアの変更に対する異議申し立て |
| `trust_scores` | 現在の信頼スコア |
| `trust_score_logs` | 信頼スコアの変更履歴 |
| `impact_reviews` | 影響レビュー |
| `impact_metrics` | 影響レビューのメトリクス |
| `review_participants` | 影響レビューの参加者 |
| `feedback_loop_links` | フィードバックループのリンク |

## API エンドポイント

すべてのパスは `/api/v1` からの相対パスです。

| カテゴリ | パス | 操作 |
|----------|-------|------------|
| 提案 | `/proposals`、`/proposals/{id}`、`/proposals/{id}/submit`、`/proposals/{id}/start-voting`、`/proposals/{id}/archive`、`/proposals/{id}/votes`、`/proposals/{id}/comments`、`/proposals/{id}/issues` | 作成、更新、提出、投票、コメント、イシューのリンク、アーカイブ |
| 拒否権 | `/proposals/{id}/veto`、`/proposals/{id}/veto/escalation`、`/proposals/{id}/veto/escalation/vote`、`/vetoers` | 拒否権の行使、取り下げ、エスカレーション、エスカレーションへの投票、拒否権保持者の管理 |
| 決定 | `/decisions`、`/decisions/{id}`、`/proposals/{id}/decision`、`/decisions/analytics` | 決定記録 |
| ガバナンス | `/governance/config`、`/governance/audit-logs` | プロジェクトごとの設定、監査ログ |
| 信頼スコア | `/trust-scores`、`/trust-scores/{user_id}`、`/trust-scores/{user_id}/history`、`/trust-scores/appeals` | スコア、履歴、異議申し立て |
| テンプレート | `/proposal-templates` | 提案テンプレート |
| 影響レビュー | `/proposals/{id}/impact-review`、`/impact-reviews` | 影響レビューと参加者 |
| ドメイン | `/projects/{project_id}/domains`、`/decision-domains` | 決定ドメイン |

全一覧は [エンドポイントリファレンス](/ja/sylvode/api/#endpoints) を参照してください。

## MCP ツール

| ツール | 必須パラメータ | 説明 |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | 提案を一覧表示。任意で `status`、`proposal_type`、`domain` でフィルタ |
| `proposals.get` | `proposal_id` | 提案の詳細を取得 |
| `proposals.create` | `title`、`content`、`project_id` | 下書き状態で提案を作成 |
| `proposals.create_from_result` | `check_result_id` | チェック結果から提案を作成 |
| `check_results.create` | `project_id`、`title`、`summary` | 高リスク操作のチェック結果を記録 |
| `context.get_governance` | `project_id` | プロジェクトのガバナンスとワークフローのコンテキスト |

## 次のステップ

- [提案](#proposals) -- 提案の作成と管理
- [投票と決定](#voting) -- 投票ルールと決定
- [信頼スコア](#trust-scores) -- 信頼スコアの仕組み

---

## 提案 {#proposals}

提案は、Sylvode におけるガバナンス決定の入り口です。提案はチームの意見を必要とする変更や決定を記述し、下書きから投票を経て決定に至るまで、決められたライフサイクルを進みます。

### 提案のライフサイクル

```mermaid
graph LR
    DRAFT["draft"] -->|submit| OPEN["open"]
    OPEN -->|start-voting or discussion window ends| VOTING["voting"]
    VOTING -->|voting window ends| APPROVED["approved"]
    VOTING -->|voting window ends| REJECTED["rejected"]
    OPEN -->|veto| VETOED["vetoed"]
    VOTING -->|veto| VETOED
```

| ステータス | その状態になる条件 |
|--------|---------------------------|
| `draft` | 作成された状態。編集できるのは下書きだけです。 |
| `open` | 作成者が提出した状態（`POST /proposals/{id}/submit`）。議論期間が始まります。 |
| `voting` | 作成者が投票を開始する（`POST /proposals/{id}/start-voting`）か、議論期間が過ぎた時点でワーカーが移行させます。 |
| `approved` / `rejected` | 投票期間が過ぎると、ワーカーが投票を確定し、決定を記録します。 |
| `vetoed` | 提案が `open` または `voting` の間に、提案のいずれかのドメインの拒否権保持者が拒否権を行使した状態。 |
| `archived` | 作成者または管理者がアーカイブした状態（`POST /proposals/{id}/archive`）。 |

#### サイクルテンプレート {#cycle-templates}

サイクルテンプレートは、議論期間と投票期間を設定します。

| `cycle_template` | 議論 | 投票 |
|------------------|-----------:|-------:|
| `rapid` | 1 時間 | 1 時間 |
| `fast` | 24 時間 | 24 時間 |
| `standard` | 72 時間 | 48 時間 |
| `critical` | 168 時間 | 72 時間 |

指定しない場合のデフォルトは提案タイプによって決まります。`architecture` と `resource` は `standard`、`governance` は `critical`、それ以外は `rapid` です。

### 提案の作成

#### Web UI から

**Proposals** を開き、タイトル、タイプ、内容、ドメインを指定して新しい提案を作成します。

#### API から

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

| フィールド | 必須 | 値 |
|-------|----------|--------|
| `title` | はい | -- |
| `proposal_type` | はい | `feature`、`architecture`、`priority`、`resource`、`governance`、`bugfix` |
| `content` | はい | 提案の本文 |
| `domains` | はい | 少なくとも 1 つの決定ドメイン |
| `voting_rule` | いいえ | `simple_majority`（デフォルト）、`absolute_majority`、`consensus` |
| `cycle_template` | いいえ | `rapid`、`fast`、`standard`、`critical` |
| `template_id` | いいえ | フィールドの値を埋めるための提案テンプレート |
| `workspace_id` | いいえ | テンプレートや作成者が所属する唯一のワークスペースから推定できない場合にのみ必要 |

#### MCP から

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

### 提案テンプレート

テンプレートは、プロジェクトごとに提案の形式を標準化します。テンプレートは `name`、任意の `description` と `template_type`、JSON 形式の `content`、そして `is_default` / `is_active` フラグを持ちます。テンプレートは `/api/v1/proposal-templates` と **Proposal templates** ページで管理します。無効なテンプレートは提案の作成に使用できません。

### 提案をイシューにリンク

`issue_id` を指定して `POST /api/v1/proposals/{id}/issues` を呼ぶと、イシューが提案にリンクされます。`GET` でリンクされたイシューを一覧表示し、`DELETE /api/v1/proposals/{proposal_id}/issues/{issue_id}` でリンクを削除します。リンクは `proposal_issue_links` に保存されます。

### 提案コメント

各提案には、イシューのコメントとは別に独自のディスカッションスレッドがあります。コメントは `content` と `comment_type`（`support`、`concern`、`objection`、`amendment`、`general` のいずれか）を持ちます。

```bash
curl -X POST http://localhost:8081/api/v1/proposals/<proposal_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"comment_type": "concern", "content": "What about the build time?"}'
```

### MCP ツール

| ツール | 必須パラメータ | 説明 |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | 提案を一覧表示。任意で `status`、`proposal_type`、`domain` でフィルタ |
| `proposals.get` | `proposal_id` | 提案の詳細を取得 |
| `proposals.create` | `title`、`content`、`project_id` | 下書き状態で提案を作成 |
| `proposals.create_from_result` | `check_result_id` | チェック結果から提案を作成 |

### 次のステップ

- [投票と決定](#voting) -- 投票の集計方法と決定の記録
- [信頼スコア](#trust-scores) -- 信頼スコアが投票の重みを決める仕組み
- [ガバナンス概要](/ja/sylvode/governance/) -- すべてのガバナンスモジュール

---

## 投票と決定 {#voting}

投票はガバナンス提案の結果を決めます。各提案は自身の**投票ルール**を指定し、票は投票者の信頼スコアで重み付けされ、投票期間が終わるとワーカーが投票を確定して**決定**を記録します。

### 投票プロセス

1. 提案が `voting` に入ります。作成者が投票を開始したとき、または議論期間の後にワーカーが移行させたときです（[提案](#cycle-templates) を参照）。
2. 参加者は `yes`、`no`、`abstain` のいずれかで投票し、任意で理由を付けられます。投票受付中であれば票を取り下げることができます。
3. 投票期間が過ぎると、ワーカーが票を集計し、投票ルールを適用して、提案を `approved` または `rejected` に設定します。
4. 結果を含む決定記録が作成されます。

投票期間が過ぎた後の投票は、ワーカーがまだ提案を確定していなくても拒否されます。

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

### 投票ルール

| `voting_rule` | 承認される条件 |
|---------------|---------------|
| `simple_majority`（デフォルト） | 重み付きの賛成が重み付きの反対より多い |
| `absolute_majority` | 重み付きの賛成が、重み付きの賛成と反対の合計の 67% 以上 |
| `consensus` | 重み付きの賛成が、重み付きの賛成と反対の合計の 80% 以上 |

棄権は数えられますが、結果の重み付け計算には含まれません。賛成票も反対票もない提案は否決されます。

### 重み付き投票

各票は投票者の投票の重みで数えられます。この重みは、提案のプロジェクト（およびドメイン）における投票者の信頼スコアから求められ、0.5 から 2.0 の範囲です。重みの算出方法は [信頼スコア](#trust-scores) を参照してください。

### ガバナンス設定 {#governance-configuration}

ガバナンス設定は**プロジェクトごと**に保存され、`GET` / `PUT /api/v1/governance/config`（`project_id` を指定）、または **Governance → Config** ページで読み書きします。

| フィールド | 説明 |
|-------|-------------|
| `review_required` | 真偽値のレビュー設定。プロジェクトのガバナンスコンテキストにも表示されます |
| `auto_review_days` | 投票終了から提案の影響レビューの期限が来るまでの日数（`>= 0`。設定が存在しない場合は `30`） |
| `review_reminder_days` | 日数で指定するレビューリマインダー設定（`>= 0`） |
| `audit_report_cron` | 監査レポートのスケジュール |
| `trust_update_mode` | 信頼スコアの更新モード。最大 30 文字の文字列 |
| `config` | 追加の JSON 設定 |

```bash
curl -X PUT http://localhost:8081/api/v1/governance/config \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"project_id": "<project_uuid>", "review_required": true, "auto_review_days": 7}'
```

投票のしきい値は設定項目ではありません。各提案の `voting_rule` と `cycle_template` によって決まります。

### 決定記録

ワーカーが投票を確定すると、次の内容を含む**決定記録**が作成されます。

- 提案
- 結果（`approved` または `rejected`）
- 承認率
- 総数、賛成、反対、棄権の各票数
- 決定日時

決定記録を編集または削除するエンドポイントはありません。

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

### 拒否権とエスカレーション {#veto-and-escalation}

拒否権保持者は、プロジェクトと決定ドメインごとに付与されます（`user_id`、`project_id`、`domain` を指定して `POST /api/v1/vetoers`）。

1. **拒否権。** 提案のいずれかのドメインの拒否権保持者は、`open` または `voting` の提案に対し、理由を付けて拒否権を行使できます（`POST /api/v1/proposals/{id}/veto`）。提案は `vetoed` になります。拒否権保持者は有効な拒否権を取り下げることができます（`DELETE`）。
2. **エスカレーション。** 有効な拒否権をエスカレーションできるのは提案の作成者だけです（`POST /api/v1/proposals/{id}/veto/escalation`）。
3. **エスカレーション投票。** エスカレーションから 48 時間以内に、拒否権のドメインの拒否権保持者が、拒否権を覆すか維持するかを投票します（`{"overturn": true}` または `false` を指定して `POST /api/v1/proposals/{id}/veto/escalation/vote`）。そのドメインの拒否権保持者の 3 分の 2 以上が覆すことに投票すると、拒否権は覆され、提案は投票期間がまだ終わっていなければ `voting` に、終わっていれば `open` に戻ります。

### 監査ログ

提案や設定の変更などのガバナンス操作は、実行者、操作、リソース、変更前後の値とともに `governance_audit_logs` に記録されます。

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/governance/audit-logs?project_id=<project_uuid>"
```

フィルタ：`project_id`、`action`、`resource_type`、`actor_id`、`start_at`、`end_at`、および `page` と `per_page`。

### 決定ドメイン

決定ドメインは、プロジェクトごとに提案を分類します（例：「architecture」や「process」）。拒否権保持者と信頼スコアはドメイン単位でスコープされます。ドメインは `/api/v1/projects/{project_id}/domains` で管理します。

### 次のステップ

- [信頼スコア](#trust-scores) -- 投票の重みの算出方法
- [提案](#proposals) -- 提案のライフサイクル
- [ガバナンス概要](/ja/sylvode/governance/) -- すべてのガバナンスモジュール

---

## 信頼スコア {#trust-scores}

信頼スコアは、各参加者のガバナンス実績を記録します。スコアはユーザーごと、プロジェクトごと、ドメインごと（プロジェクト全体のドメインは `global`）に保持され、人間の参加者にも AI の参加者にも同じように適用されます。スコアによって**信頼レベル**と、票の集計時に使われる**投票の重み**が決まります。

### スコアの変化

新しいスコアは **100** から始まります。スコアは次のイベントで変化します。

| イベント | 効果 |
|-------|--------|
| 提案が承認された | 作成者に 2 ポイント加算 |
| 提案が否決された | 作成者から 1 ポイント減算 |
| 異議申し立てが受理された | 異議の対象となった変更が取り消される |
| 影響レビューが完了した | レビューの差分値だけスコアが変化 |

スコアが 0 を下回ることはありません。すべての変更は `trust_score_logs` に記録されます。

### レベルと投票の重み

| スコア | レベル |
|-------|-------|
| 50 未満 | `observer` |
| 50〜99 | `advisor` |
| 100〜199 | `voter` |
| 200〜299 | `vetoer` |
| 300 以上 | `autonomous` |

レベルはスコアに付けられたラベルにすぎません。拒否権そのものは、`/api/v1/vetoers` を通じてプロジェクトとドメインごとに付与されます（[拒否権とエスカレーション](#veto-and-escalation) を参照）。

投票の重みは `1 + (score - 100) / 200` で、0.5 から 2.0 の範囲に収められます。スコア 100 なら重みは 1.0、スコア 0 なら 0.5、スコア 300 以上なら 2.0 です。

投票が確定するとき、各投票者の重みは、提案のプロジェクトにおけるその投票者の信頼スコアから求められます。提案にドメインがあればそのドメインのスコアを、なければ `global` のスコアを使います。[投票と決定](#voting) を参照してください。

### 信頼スコアの確認

#### Web UI から

**Trust board** ページにスコアの一覧が表示され、各ユーザーの信頼ページにはそのユーザーのスコアと履歴が表示されます。

#### API から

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

`GET /api/v1/trust-scores/{user_id}/{domain}` は、一つのドメインにおけるスコアを返します。

### 信頼スコアの履歴

`trust_score_logs` の各エントリには、ユーザー、変更前と変更後のスコア、理由、変更日時が記録されます。異議申し立てはこれらのエントリを参照します。

### 異議申し立て

スコアの変更が誤っていると考える参加者は、異議を申し立てることができます。

1. スコア履歴で該当する変更を探します。各エントリには id があります。
2. その `log_id`、理由、任意の証拠を添えて異議申し立てを提出します。
3. レビュー担当者が、任意のメモを付けて異議申し立てを `accepted` または `rejected` に設定します。受理された異議申し立ては、対象のスコア変更を取り消します。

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

異議申し立ての一覧は `GET /api/v1/trust-scores/appeals`（フィルタ `status` と `mine`）と **Appeals** ページで確認できます。

### 影響レビュー

影響レビューは、決定済みの提案を事後に評価するものです。投票終了から設定可能な日数（[ガバナンス設定](#governance-configuration) の `auto_review_days`）が経過すると期限を迎え、参加者とメトリクスを持ち、その完了によって信頼スコアが変化することがあります。影響レビューは `/api/v1/proposals/{id}/impact-review` と `/api/v1/impact-reviews` で管理します。

### 次のステップ

- [投票と決定](#voting) -- 重みの適用方法
- [提案](#proposals) -- 提案のライフサイクル
- [ガバナンス概要](/ja/sylvode/governance/) -- すべてのガバナンスモジュール
