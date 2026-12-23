---
title: 因果ツリーエンジン
description: PRX 因果ツリーエンジン (CTE) の概要 — 投機的マルチブランチ予測、リハーサル、スコアリング、自動サーキットブレーカー。
---
# 因果ツリーエンジン

因果ツリーエンジン (Causal Tree Engine, CTE) は、最終応答をコミットする前に複数の応答戦略を並列評価する投機的実行システムです。PRX エージェントパイプラインのインテント分類と LLM 呼び出しの間に統合されます。

> **デフォルトで無効。** CTE はオプトイン機能です。設定ファイルで `causal_tree.enabled = true` を設定して有効にしてください。

## 動作フロー

```text
スナップショット → 展開 → リハーサル → スコアリング → 選択 → フィードバック
```

1. **スナップショット** — 現在の因果状態をキャプチャ（セッションコンテキスト、予算、制約）
2. **展開** — 候補ブランチを生成（直接回答、ツール使用、サブエージェント委任など）
3. **リハーサル** — 有望なブランチの軽量「ドライラン」を読み取り専用モードで実行
4. **スコアリング** — 信頼度、コスト、レイテンシの加重複合でブランチをランク付け
5. **選択** — 最高スコアのブランチが閾値を満たせばコミット、そうでなければフォールバック
6. **フィードバック** — オブザーバビリティと将来の学習のために決定をログ記録

## CTE を有効にすべきタイミング

| シナリオ | 推奨 |
|----------|------|
| シンプルな Q&A、カジュアルチャット | CTE を**無効**のまま |
| マルチステップツール使用ワークフロー | CTE を有効化 |
| 自律エージェントタスク（Xin / 自己進化） | CTE を有効化 |
| コスト重視のデプロイ | CTE を有効化し `extra_token_ratio_limit` を厳しく設定 |

## クイックスタート

PRX 設定ファイル（`~/.openprx/config.toml`）に追加：

```toml
[causal_tree]
enabled = true
```

その他のパラメータにはすべて適切なデフォルト値があります。完全なパラメータリストは[設定リファレンス](#configuration)を参照してください。

## サーキットブレーカー

CTE にはカスケード障害を防止する組み込みサーキットブレーカーがあります：

- `circuit_breaker_threshold` 回連続失敗後（デフォルト：5回）、CTE がトリップし全リクエストがバイパス
- `circuit_breaker_cooldown_secs`（デフォルト：60秒）経過後、サーキットブレーカーがリトライを許可
- 1回の成功で失敗カウンターがリセット

## メトリクス

| メトリクス | 説明 |
|-----------|------|
| `hit_at_1_ratio` | 第1位ブランチが正解だった割合 |
| `hit_at_3_ratio` | 正解ブランチがトップ3に含まれた割合 |
| `wasted_speculation_ratio` | 実行されたが使用されなかったリハーサルの割合 |
| `commit_success_rate` | コミット成功率 |
| `avg_extra_latency_ms` | 実行あたりの平均追加レイテンシ |
| `circuit_breaker_trips` | サーキットブレーカーがトリップした回数 |

## 関連ページ

- [設定リファレンス](#configuration)
- [エージェントランタイム](/ja/prx/agent/runtime)
- [LLM ルーター](/ja/prx/router/)
- [オブザーバビリティ](/ja/prx/observability/)

---

## CTE 設定リファレンス {#configuration}

因果ツリーエンジンは PRX 設定ファイルの `[causal_tree]` セクションで設定します。

> **CTE はデフォルトで無効です。** 以下のパラメータは `causal_tree.enabled = true` の場合のみ有効になります。

### 完全な設定例

```toml
[causal_tree]
enabled = true

w_confidence = 0.50
w_cost = 0.25
w_latency = 0.25

write_decision_log = true
write_metrics = true

[causal_tree.policy]
max_branches = 3
commit_threshold = 0.62
extra_token_ratio_limit = 0.35
extra_latency_budget_ms = 300
rehearsal_timeout_ms = 5000
default_side_effect_mode = "read_only"
circuit_breaker_threshold = 5
circuit_breaker_cooldown_secs = 60
```

### パラメータリファレンス

#### トップレベルパラメータ

| パラメータ | 型 | デフォルト | 説明 |
|-----------|-----|----------|------|
| `enabled` | bool | `false` | マスタースイッチ。`false` の場合、CTE は完全にバイパスされます。 |
| `w_confidence` | f32 | `0.50` | 信頼度次元のスコアリング重み。 |
| `w_cost` | f32 | `0.25` | コストペナルティのスコアリング重み。 |
| `w_latency` | f32 | `0.25` | レイテンシペナルティのスコアリング重み。 |
| `write_decision_log` | bool | `true` | 有効時、各 CTE 決定の構造化ログを出力。 |
| `write_metrics` | bool | `true` | 有効時、CTE パフォーマンスメトリクスを収集。 |

#### ポリシーパラメータ (`[causal_tree.policy]`)

| パラメータ | 型 | デフォルト | 説明 |
|-----------|-----|----------|------|
| `max_branches` | usize | `3` | リクエストあたりの最大候補ブランチ数。 |
| `commit_threshold` | f32 | `0.62` | ブランチをコミットするための最小複合スコア。 |
| `extra_token_ratio_limit` | f32 | `0.35` | ベースラインリクエストに対する CTE オーバーヘッドの最大トークン比率。 |
| `extra_latency_budget_ms` | u64 | `300` | CTE パイプラインの最大追加レイテンシ（ミリ秒）。 |
| `rehearsal_timeout_ms` | u64 | `5000` | 単一リハーサルのタイムアウト（ミリ秒）。 |
| `default_side_effect_mode` | string | `"read_only"` | リハーサルの副作用モード。`"read_only"` / `"dry_run"` / `"live"`。 |
| `circuit_breaker_threshold` | u32 | `5` | サーキットブレーカーがトリップするまでの連続失敗回数。 |
| `circuit_breaker_cooldown_secs` | u64 | `60` | サーキットブレーカーのクールダウン期間（秒）。 |

### 最小設定

```toml
[causal_tree]
enabled = true
```

### 関連ページ

- [因果ツリーエンジン概要](/ja/prx/causal-tree/)
- [完全な設定リファレンス](/ja/prx/config/reference)
