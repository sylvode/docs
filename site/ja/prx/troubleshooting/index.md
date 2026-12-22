---
title: トラブルシューティング
description: 診断ツールと FAQ を含む PRX の一般的な問題と解決策
---
# トラブルシューティング

このセクションでは PRX の実行時に発生する一般的な問題とその解決方法を説明します。

## クイック診断

組み込みの doctor コマンドで包括的なヘルスチェックを実行:

```bash
prx doctor
```

チェック内容:

- 設定ファイルの妥当性
- プロバイダーの接続性と認証
- システム依存関係
- ディスク容量とパーミッション
- アクティブなデーモンの状態

## 一般的な問題

### デーモンが起動しない

**症状**: `prx daemon` が即座に終了するかバインドに失敗する。

**解決策**:
- 別のインスタンスが実行中でないか確認: `prx daemon status`
- ポートが利用可能か確認: `ss -tlnp | grep 3120`
- ログを確認: `prx daemon logs`
- 設定を検証: `prx config check`

### プロバイダー認証が失敗する

**症状**: 「Unauthorized」または「Invalid API key」エラー。

**解決策**:
- API キーを確認: `prx auth status`
- 再認証: `prx auth login <provider>`
- 環境変数を確認: `env | grep API_KEY`

### メモリ使用量が高い

**症状**: PRX プロセスが過剰なメモリを消費。

**解決策**:
- 同時セッション数を削減: `[agent.limits] max_concurrent_sessions` を設定
- メモリハイジーンを有効化: `prx memory compact`
- 長時間実行中のセッションを確認: `prx session list`

### ツール実行がハングする

**症状**: ツール実行中にエージェントが停止したように見える。

**解決策**:
- サンドボックス設定を確認
- ツールの依存関係がインストールされていることを確認
- タイムアウトを設定: `[agent] session_timeout_secs = 300`
- セッションをキャンセル: `prx session cancel <id>`

## ヘルプの取得

- 詳細な診断手順は [診断](#diagnostics) ページを確認
- GitHub で Issue を開く: `https://github.com/sylvode/prx/issues`
- リアルタイムヘルプはコミュニティ Discord に参加

## 関連ページ

- [診断](#diagnostics)

---

## 診断 {#diagnostics}

このページでは、基本的なトラブルシューティング手順で解決しない PRX の問題を調査するための高度な診断手順を説明します。

### 診断コマンド

#### prx doctor

包括的なヘルスチェック:

```bash
prx doctor
```

出力内容:
- 設定の検証結果
- プロバイダーの接続テスト
- システム依存関係のチェック
- リソース使用状況のサマリー

#### prx debug

詳細な操作トレースのためにデバッグレベルのログを有効化:

```bash
PRX_LOG=debug prx daemon
```

または設定で指定:

```toml
[observability]
log_level = "debug"
```

#### prx info

システム情報を表示:

```bash
prx info
```

表示内容:
- PRX のバージョンとビルド情報
- OS とアーキテクチャ
- 設定されたプロバイダーとそのステータス
- メモリバックエンドの種類とサイズ
- プラグインの数とステータス

### ログ分析

PRX のログは構造化 JSON です（`log_format = "json"` の場合）。注目すべきキーフィールド:

| フィールド | 説明 |
|-------|-------------|
| `level` | ログレベル（debug、info、warn、error） |
| `target` | Rust モジュールパス |
| `session_id` | 関連するセッション ID |
| `provider` | 関連する LLM プロバイダー |
| `duration_ms` | 操作の所要時間 |
| `error` | エラーの詳細（該当する場合） |

### ネットワーク診断

プロバイダーの接続テスト:

```bash
# Anthropic API のテスト
prx provider test anthropic

# 設定されたすべてのプロバイダーをテスト
prx provider test --all

# サンドボックスからのネットワークチェック
prx sandbox test-network
```

### パフォーマンスプロファイリング

メトリクスエンドポイントを有効化し、Prometheus/Grafana でパフォーマンス分析:

```toml
[observability.metrics]
enabled = true
bind = "127.0.0.1:9090"
```

監視すべき主要メトリクス:
- `prx_llm_request_duration_seconds` -- LLM レイテンシ
- `prx_sessions_active` -- 同時セッション数
- `prx_memory_usage_bytes` -- メモリ消費量

### 関連ページ

- [トラブルシューティング概要](/ja/prx/troubleshooting/)
- [可観測性](/ja/prx/observability/)
- [Prometheus メトリクス](/ja/prx/observability/#prometheus)
