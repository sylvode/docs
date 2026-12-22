---
title: 進化パイプライン
description: PRX の 4 ステージ自己進化パイプライン -- ゲート、分析、判断、実行
---
# 進化パイプライン

PRX のすべての自己進化提案は、4 ステージのパイプライン（ゲート、分析、判断、実行）を通過します。このパイプラインにより、変更が十分に根拠があり、安全で、元に戻せることが保証されます。

## パイプラインステージ

```
┌────────┐    ┌─────────┐    ┌────────┐    ┌─────────┐
│ ゲート  │───►│  分析   │───►│  判断  │───►│  実行   │
└────────┘    └─────────┘    └────────┘    └─────────┘
```

### 1. ゲート

ゲートステージは進化サイクルをトリガーすべきかどうかを判断します。以下をチェックします:

- スケジュール条件（時間ベースのトリガー）
- データの十分性（分析に十分なサンプル）
- システムの健全性（アクティブなインシデントがない）
- レート制限（時間ウィンドウあたりの最大変更数）

### 2. 分析

分析ステージは収集データを検査して改善機会を特定します:

- パフォーマンスメトリクスの集約
- パターン検出と異常の特定
- ベースラインとの比較
- 予想される影響推定を含む提案の生成

### 3. 判断

判断ステージは安全性と正確性に関して提案を評価します:

- 事前定義された不変条件に対するサニティチェック
- リスク評価スコアリング
- 既存ポリシーとの競合検出
- 承認ルーティング（L1 は自動、L3 は手動）

### 4. 実行

実行ステージは承認された変更を適用します:

- ロールバックスナップショットを作成
- 変更をアトミックに適用
- リグレッションシグナルを監視
- サニティチェック失敗時に自動ロールバック

## 設定

```toml
[self_evolution.pipeline]
gate_check_interval_secs = 3600
min_data_points = 100
health_check_url = "http://localhost:3120/health"
```

## 関連ページ

- [自己進化概要](/ja/prx/self-evolution/)
- [安全性とロールバック](#safety)

---

## 進化の安全性 {#safety}

安全性は自己進化システムの最優先事項です。すべての変更にはロールバック機能、変更前後のサニティチェック、および有害な変更を防止する自動リグレッション検出が含まれます。

### 安全メカニズム

#### ロールバック保護

すべての進化変更は適用前にスナップショットを作成します。問題が検出された場合、システムは即座に以前の状態に戻すことができます:

- **自動ロールバック** -- 変更後のサニティチェック失敗時にトリガー
- **手動ロールバック** -- 人間が開始する復元のために CLI で利用可能
- **時間ベースロールバック** -- ロールバックウィンドウ内に明示的に確認されない場合、変更は自動的に元に戻される

#### サニティチェック

すべての変更の前後に、システムは以下を検証します:

- コア機能が依然として動作している（スモークテスト）
- 安全性の不変条件が維持されている（例: セキュリティポリシーの弱体化なし）
- パフォーマンスメトリクスが許容範囲内
- 循環依存や競合ルールがない

#### リグレッション検出

変更が適用された後、システムは設定可能な期間、主要メトリクスを監視します:

- タスク完了率
- エラー率
- 平均レスポンス品質
- ユーザー満足度シグナル

メトリクスがしきい値を超えて低下した場合、変更は自動的にロールバックされます。

### 設定

```toml
[self_evolution.safety]
rollback_enabled = true
rollback_window_hours = 168  # 7 日間
sanity_check_timeout_secs = 30
regression_monitoring_hours = 24
max_regression_threshold = 0.1  # 10% の低下でロールバックがトリガー
```

### CLI コマンド

```bash
prx evolution status          # アクティブな進化状態を表示
prx evolution rollback        # 最後の変更をロールバック
prx evolution history         # 進化履歴を表示
prx evolution approve <id>    # 保留中の提案を承認
```

### 関連ページ

- [自己進化概要](/ja/prx/self-evolution/)
- [進化パイプライン](/ja/prx/self-evolution/pipeline)
- [セキュリティポリシーエンジン](/ja/prx/security/policy-engine)

---

## 決定ログ {#decision-log}

自己進化サイクル中に下されたすべての決定は、構造化された決定ログに記録されます。このログは、進化システムが何を決定し、なぜ決定し、結果として何が起こったかの完全な監査証跡を提供し、事後分析、デバッグ、安全なロールバックを可能にします。

### 概要

決定ログは進化決定の完全なライフサイクルをキャプチャします:

- **提案生成** -- どのような改善が提案され、なぜか
- **評価** -- 安全性とフィットネス基準に対して提案がどのようにスコアリングされたか
- **判定** -- 提案が承認、却下、または延期されたか
- **実行** -- どのような変更が適用され、その直接的な効果
- **結果** -- 変更後の測定結果（リグレッションを含む）

セキュリティ監査ログ（すべてのセキュリティイベントを記録）とは異なり、決定ログは自己進化システムの推論プロセスに特化しています。

### 決定レコード構造

各決定は構造化レコードとして保存されます:

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `decision_id` | `String` | 一意識別子（UUIDv7、時間順） |
| `cycle_id` | `String` | この決定を生成した進化サイクル |
| `layer` | `Layer` | 進化レイヤー: `L1`（メモリ）、`L2`（プロンプト）、または `L3`（戦略） |
| `timestamp` | `DateTime<Utc>` | 決定が記録された日時 |
| `proposal` | `Proposal` | 提案された変更（タイプ、説明、パラメーター） |
| `rationale` | `String` | この変更が提案された理由の説明 |
| `data_points` | `usize` | 決定に使用されたデータサンプル数 |
| `fitness_before` | `f64` | 変更前のフィットネススコア |
| `fitness_after` | `Option<f64>` | 変更後のフィットネススコア（実行後に入力） |
| `verdict` | `Verdict` | `approved`、`rejected`、`deferred`、または `auto_approved` |
| `verdict_reason` | `String` | 判定に至った理由（例: 安全性チェック結果） |
| `executed` | `bool` | 変更が実際に適用されたか |
| `rollback_id` | `Option<String>` | ロールバックスナップショットへの参照（作成された場合） |
| `outcome` | `Option<Outcome>` | 実行後の結果: `improved`、`neutral`、`regressed`、または `rolled_back` |

#### 判定タイプ

| 判定 | 説明 | トリガー |
|---------|-------------|---------|
| `auto_approved` | パイプラインにより自動承認 | リスクスコアがしきい値以下の L1 変更 |
| `approved` | 評価後に承認 | 安全性チェックに合格した L2/L3 変更 |
| `rejected` | 安全性パイプラインにより却下 | サニティチェック失敗、リスクが高すぎる、または競合検出 |
| `deferred` | 後の評価のために延期 | データ不足またはシステム健全性の懸念 |

### 設定

```toml
[self_evolution.decision_log]
enabled = true
storage = "file"                # "file" または "database"
path = "~/.local/share/prx/decisions/"
format = "jsonl"                # "jsonl" または "json"（整形表示）
retention_days = 180            # 180 日以上古いエントリを自動削除
max_entries = 10000             # ローテーション前の最大エントリ数

[self_evolution.decision_log.database]
backend = "sqlite"
path = "~/.local/share/prx/decisions.db"
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | 決定ログの有効/無効化 |
| `storage` | `String` | `"file"` | ストレージバックエンド: `"file"` または `"database"` |
| `path` | `String` | `"~/.local/share/prx/decisions/"` | ログファイルのディレクトリ（ファイルモード） |
| `format` | `String` | `"jsonl"` | ファイル形式: `"jsonl"`（コンパクト）または `"json"`（人間可読） |
| `retention_days` | `u64` | `180` | N 日以上古いエントリを自動削除。0 = 永久保持 |
| `max_entries` | `usize` | `10000` | ローテーション前のファイルあたり最大エントリ数 |
| `database.backend` | `String` | `"sqlite"` | データベースバックエンド: `"sqlite"` または `"postgres"` |
| `database.path` | `String` | `""` | データベースパス（SQLite）または接続 URL（PostgreSQL） |

### 決定レコードの例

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

### 決定ログのクエリ

#### CLI コマンド

```bash
# 最近の決定を表示
prx evolution decisions --tail 20

# レイヤーでフィルタ
prx evolution decisions --layer L2 --last 30d

# 判定でフィルタ
prx evolution decisions --verdict rejected --last 7d

# 結果でフィルタ
prx evolution decisions --outcome regressed

# 特定の決定の全詳細を表示
prx evolution decisions --id 019520b0-5678-7000-8000-000000000042

# 分析用に決定をエクスポート
prx evolution decisions --last 90d --format json > decisions_q1.json
```

#### プログラマティックアクセス

決定ログはゲートウェイ API 経由でアクセスできます:

```bash
# 最近の決定を一覧表示
curl -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/v1/evolution/decisions?limit=20

# 特定の決定を取得
curl -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/v1/evolution/decisions/019520b0-5678-7000-8000-000000000042
```

### 決定パターンの分析

#### レイヤー別承認率

各レイヤーで提案の何パーセントが承認されているかを追跡し、進化システムの有効性を理解します:

```bash
prx evolution stats --last 90d
```

出力例:

```
Layer   Proposed  Approved  Rejected  Deferred  Approval Rate
L1      142       138       2         2         97.2%
L2      28        19        6         3         67.9%
L3      5         2         3         0         40.0%
```

#### リグレッション検出

リグレッションにつながった決定を特定:

```bash
prx evolution decisions --outcome regressed --last 90d
```

リグレッションした各決定には `fitness_before` と `fitness_after` の値が含まれており、影響の測定と変更との相関が容易です。

#### ロールバック追跡

決定がロールバックされると、ログは以下を記録します:

1. `outcome = "rolled_back"` の元の決定
2. ロールバックアクション自体の新しい決定レコード
3. 復元されたスナップショットにリンクする `rollback_id`

このチェーンにより、提案、実行、リグレッション検出、ロールバックの完全なライフサイクルを追跡できます。

### 決定ログからのロールバック

特定の決定を手動でロールバックするには:

```bash
# 決定とそのロールバックスナップショットを表示
prx evolution decisions --id <decision_id>

# スナップショットを復元
prx evolution rollback --snapshot <rollback_id>
```

ロールバック操作は手動介入を文書化する新しい決定レコードを作成します。

### 安全性システムとの統合

決定ログは安全性パイプラインと統合しています:

- **実行前** -- 安全性パイプラインが過去の決定を読み取ってパターンを検出（例: 同じ領域での繰り返し失敗）
- **実行後** -- リグレッションシグナルが自動ロールバックをトリガーし、ログに記録
- **レート制限** -- パイプラインがログを確認して時間ウィンドウあたりの最大変更数を強制

### 制限事項

- 決定ログは PRX インスタンスにローカル。マルチノードデプロイメントでは外部ログ集約が必要
- ファイルバックエンドはインデックス付きクエリをサポートしない。大規模分析にはデータベースバックエンドを使用
- フィットネススコアは観測ウィンドウの完了後にのみ入力される（レイヤーごとに設定可能）
- 延期された決定は、延期条件が再評価されない場合、永久に解決されない可能性がある

### 関連ページ

- [自己進化概要](/ja/prx/self-evolution/)
- [進化パイプライン](/ja/prx/self-evolution/pipeline) -- 決定を生成する 4 ステージパイプライン
- [実験とフィットネス](#experiments) -- A/B テストとフィットネススコアリング
- [安全性とロールバック](#safety) -- 安全性チェックと自動ロールバック

---

## 実験とフィットネス評価 {#experiments}

PRX の自己進化システムは、提案された変更が実際にエージェントのパフォーマンスを改善するかどうかを測定するために、制御された実験とフィットネス評価を使用します。L1 を超えるすべての進化提案は、恒久的な採用前に A/B 実験を通じてテストされます。

### 概要

実験システムは以下を提供します:

- **A/B テスト** -- コントロールとトリートメントのバリアントを並行して実行
- **フィットネススコアリング** -- 複合スコアでエージェントパフォーマンスを定量化
- **統計的検証** -- 改善がランダムノイズではなく有意であることを確認
- **自動収束** -- 結果が決定的な場合に勝者を昇格し、敗者を廃止

### 実験のライフサイクル

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌───────────┐
│  作成    │───►│  実行    │───►│  評価    │───►│  収束     │
│          │    │          │    │          │    │           │
│ バリアント│    │ トラフィック│    │ フィット │    │ 昇格      │
│ 定義     │    │ 分割     │    │ ネス比較 │    │ または棄却│
└──────────┘    └──────────┘    └──────────┘    └───────────┘
```

#### 1. 作成

進化パイプラインが提案を生成すると、実験が作成されます:

- 現在の設定を表す**コントロール**バリアント
- 提案された変更を表す**トリートメント**バリアント
- 実験パラメーター: 期間、サンプルサイズ、トラフィック分割

#### 2. 実行

実験中、セッションがバリアントに割り当てられます:

- セッションはトラフィック分割比率に基づいてランダムに割り当て
- 各セッションは完全に 1 つのバリアント下で実行（セッション中の切り替えなし）
- 両バリアントが同じフィットネスメトリクスセットで監視

#### 3. 評価

最小期間またはサンプルサイズに達した後:

- 両バリアントのフィットネススコアが計算
- 統計的有意性がテスト（デフォルト: 95% 信頼度）
- 実用的有意性を測定するために効果サイズが計算

#### 4. 収束

評価結果に基づいて:

- **トリートメント勝利** -- 提案された変更がデフォルト設定に昇格
- **コントロール勝利** -- 提案された変更が棄却、コントロールが維持
- **判定不能** -- 実験が延長されるか、変更が延期

### 設定

```toml
[self_evolution.experiments]
enabled = true
default_duration_hours = 168       # デフォルト 1 週間
min_sample_size = 100              # バリアントあたりの最小セッション数
traffic_split = 0.5                # コントロールとトリートメントの 50/50 分割
confidence_level = 0.95            # 95% の統計的信頼度が必要
min_effect_size = 0.02             # 受け入れるために最低 2% の改善

[self_evolution.experiments.auto_converge]
enabled = true
check_interval_hours = 24          # 24 時間ごとに結果を評価
max_duration_hours = 720           # 30 日後に収束を強制
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | 実験システムの有効/無効化 |
| `default_duration_hours` | `u64` | `168` | デフォルト実験期間（時間）（1 週間） |
| `min_sample_size` | `usize` | `100` | 評価前のバリアントあたり最小セッション数 |
| `traffic_split` | `f64` | `0.5` | トリートメントバリアントに割り当てるセッションの割合（0.0〜1.0） |
| `confidence_level` | `f64` | `0.95` | 必要な統計的信頼度レベル |
| `min_effect_size` | `f64` | `0.02` | トリートメントを受け入れるための最小フィットネス改善（割合） |
| `auto_converge.enabled` | `bool` | `true` | 結果が決定的な場合に自動的に昇格/棄却 |
| `auto_converge.check_interval_hours` | `u64` | `24` | 実験結果を確認する頻度 |
| `auto_converge.max_duration_hours` | `u64` | `720` | この期間後に収束を強制（デフォルト 30 日） |

### 実験レコード構造

各実験は構造化レコードとして追跡されます:

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `experiment_id` | `String` | 一意識別子（UUIDv7） |
| `decision_id` | `String` | 元の決定へのリンク |
| `layer` | `Layer` | 進化レイヤー: `L1`、`L2`、または `L3` |
| `status` | `Status` | `running`、`evaluating`、`converged`、`cancelled` |
| `created_at` | `DateTime<Utc>` | 実験作成日時 |
| `converged_at` | `Option<DateTime<Utc>>` | 実験終了日時 |
| `control` | `Variant` | コントロールバリアントの説明 |
| `treatment` | `Variant` | トリートメントバリアントの説明 |
| `control_sessions` | `usize` | コントロールに割り当てられたセッション数 |
| `treatment_sessions` | `usize` | トリートメントに割り当てられたセッション数 |
| `control_fitness` | `FitnessScore` | コントロールバリアントの集約フィットネス |
| `treatment_fitness` | `FitnessScore` | トリートメントバリアントの集約フィットネス |
| `p_value` | `Option<f64>` | 統計的有意性（低いほど有意） |
| `winner` | `Option<String>` | `"control"`、`"treatment"`、判定不能の場合は `null` |

### フィットネス評価

フィットネススコアリングは、複数のディメンションにわたるエージェントパフォーマンスを定量化します。複合フィットネススコアは、実験バリアントの比較と進化の進捗追跡に使用されます。

#### フィットネスディメンション

| ディメンション | 重み | 説明 | 測定方法 |
|-----------|--------|-------------|-------------|
| `response_relevance` | 0.30 | ユーザークエリに対するエージェントレスポンスの関連性 | LLM による判定スコアリング |
| `task_completion` | 0.25 | タスクが正常に完了した割合 | ツール呼び出し成功率 |
| `response_latency` | 0.15 | ユーザーメッセージから最初のレスポンストークンまでの時間 | パーセンタイルベース（p50、p95） |
| `token_efficiency` | 0.10 | 成功タスクあたりの消費トークン数 | 低いほど良い |
| `memory_precision` | 0.10 | リコールされたメモリの関連性 | リコール関連性スコアリング |
| `user_satisfaction` | 0.10 | 明示的なユーザーフィードバックシグナル | サムズアップ/ダウン、修正 |

#### 複合スコア

複合フィットネススコアは重み付き和です:

```
fitness = sum(dimension_score * dimension_weight)
```

各ディメンションは重み付け前に 0.0〜1.0 の範囲に正規化されます。複合スコアも 0.0〜1.0 の範囲で、高いほど良いです。

#### フィットネス設定

```toml
[self_evolution.fitness]
evaluation_window_hours = 24       # このウィンドウでメトリクスを集約
min_sessions_for_score = 10        # 有効なスコアには最低 10 セッション必要

[self_evolution.fitness.weights]
response_relevance = 0.30
task_completion = 0.25
response_latency = 0.15
token_efficiency = 0.10
memory_precision = 0.10
user_satisfaction = 0.10

[self_evolution.fitness.thresholds]
minimum_acceptable = 0.50          # これ以下のフィットネスでアラートをトリガー
regression_delta = 0.05            # 5% 以上のフィットネス低下でロールバック
```

#### フィットネス設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `evaluation_window_hours` | `u64` | `24` | フィットネスメトリクスを集約する時間ウィンドウ |
| `min_sessions_for_score` | `usize` | `10` | 有効なスコアを計算するために必要な最小セッション数 |
| `weights.*` | `f64` | *（上表参照）* | 各フィットネスディメンションの重み（合計 1.0） |
| `thresholds.minimum_acceptable` | `f64` | `0.50` | 低フィットネスのアラートしきい値 |
| `thresholds.regression_delta` | `f64` | `0.05` | 自動ロールバック前の最大フィットネス低下 |

### CLI コマンド

```bash
# アクティブな実験を一覧表示
prx evolution experiments --status running

# 特定の実験を表示
prx evolution experiments --id <experiment_id>

# フィットネスの内訳付きで実験結果を表示
prx evolution experiments --id <experiment_id> --details

# 実行中の実験をキャンセル（コントロールに戻す）
prx evolution experiments cancel <experiment_id>

# 現在のフィットネススコアを表示
prx evolution fitness

# 時間経過のフィットネス履歴を表示
prx evolution fitness --history --last 30d

# ディメンション別フィットネスの内訳を表示
prx evolution fitness --breakdown
```

#### フィットネス出力の例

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

### 実験の例

#### L2 プロンプト最適化

典型的な L2 実験はシステムプロンプトの変更をテストします:

- **コントロール**: 現在のシステムプロンプト（320 トークン）
- **トリートメント**: 改良されたシステムプロンプト（272 トークン、15% 短縮）
- **仮説**: 短いプロンプトがコンテキストウィンドウを解放し、レスポンスの関連性を改善
- **期間**: 7 日間、バリアントあたり 100 セッション
- **結果**: トリートメントのフィットネス 0.75 vs コントロール 0.72（p = 0.03）、トリートメントが昇格

#### L3 戦略変更

L3 実験はルーティングポリシーの変更をテストします:

- **コントロール**: すべてのコーディングタスクを Claude Opus にルーティング
- **トリートメント**: シンプルなコーディングタスクを Claude Sonnet に、複雑なものを Opus にルーティング
- **仮説**: 品質を損なわないコスト効率の良いルーティング
- **期間**: 14 日間、バリアントあたり 200 セッション
- **結果**: トリートメントのフィットネス 0.73 vs コントロール 0.74（p = 0.42）、判定不能 -- 実験を延長

### 統計手法

実験システムは以下の統計手法を使用します:

- **二標本 t 検定** -- バリアント間の平均フィットネススコアの比較
- **マン・ホイットニー U 検定** -- フィットネス分布が歪んでいる場合のノンパラメトリック代替
- **ボンフェローニ補正** -- 複数のフィットネスディメンションが同時に比較される場合
- **逐次分析** -- 結果が明確に有意な場合の早期停止を許可するアルファ消費

### 制限事項

- 実験には十分なセッション量が必要。低トラフィックのデプロイメントでは有意に達するまで数週間かかる場合があります
- ユーザー満足度シグナルは明示的なフィードバックに依存しており、まばらになる可能性があります
- レスポンス関連性の LLM による判定スコアリングは評価パイプラインにレイテンシとコストを追加します
- 交絡を避けるため、進化レイヤーあたり同時に実行できる実験は 1 つのみ
- フィットネススコアは特定のデプロイメントに対する相対値です。異なる PRX インスタンス間での比較はできません

### 関連ページ

- [自己進化概要](/ja/prx/self-evolution/)
- [決定ログ](#decision-log) -- 実験をトリガーする決定
- [進化パイプライン](/ja/prx/self-evolution/pipeline) -- 提案を生成するパイプライン
- [安全性とロールバック](#safety) -- リグレッション時の自動ロールバック
