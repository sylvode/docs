---
title: cron 概要
description: スケジュールタスク実行とハートビート監視のための PRX cron システムの概要
---
# cron システム

PRX の cron システムはデーモン用のスケジュールタスク実行を提供します。定期的なメンテナンスタスク、ハートビート監視、ユーザー定義のスケジュールジョブを処理します。

## 概要

cron システムは PRX デーモンの一部として実行され、以下を管理します:

- **ハートビート** -- 定期的なヘルスチェックとステータスレポート
- **メンテナンスタスク** -- メモリハイジーン、ログローテーション、キャッシュクリーンアップ
- **ユーザータスク** -- カスタムのスケジュール済みエージェントアクション

## アーキテクチャ

```
┌─────────────────────────┐
│     Cron Scheduler       │
│                          │
│  ┌────────────────────┐  │
│  │  Heartbeat (30s)   │  │
│  ├────────────────────┤  │
│  │  Memory Hygiene    │  │
│  ├────────────────────┤  │
│  │  Log Rotation      │  │
│  ├────────────────────┤  │
│  │  User Tasks        │  │
│  └────────────────────┘  │
└─────────────────────────┘
```

## 設定

```toml
[cron]
enabled = true
timezone = "UTC"

[[cron.tasks]]
name = "daily-report"
schedule = "0 9 * * *"  # cron expression
action = "agent"
prompt = "Generate a daily summary report"
```

## 関連ページ

- [ハートビート](#heartbeat)
- [組み込みタスク](#tasks)

---

## ハートビート {#heartbeat}

ハートビートは PRX デーモンの稼働状態を監視する定期的なヘルスチェックです。設定可能な間隔（デフォルト: 30 秒）で実行され、システムヘルスを報告します。

### チェック内容

- **デーモンプロセス** -- デーモンが応答可能か
- **プロバイダー接続性** -- 設定された LLM プロバイダーに到達可能か
- **メモリ使用量** -- メモリ消費が制限内か
- **ディスク容量** -- データ保存に十分なディスク容量があるか
- **アクティブセッション** -- 実行中のエージェントセッションの数とステータス

### ヘルスステータス

ハートビートは以下を通じてステータスを公開します:

- デバッグレベルのログエントリ
- `/health` API エンドポイント
- Prometheus メトリクス（有効時）
- オプションの外部ヘルスチェック URL

### 設定

```toml
[cron.heartbeat]
interval_secs = 30
check_providers = true
check_disk_space = true
disk_space_threshold_mb = 100
external_health_url = ""  # optional: POST status to external URL
```

### 関連ページ

- [cron システム概要](/ja/prx/cron/)
- [可観測性](/ja/prx/observability/)
- [Prometheus メトリクス](/ja/prx/observability/#prometheus)

---

## 組み込みタスク {#tasks}

PRX にはルーチンメンテナンスを処理するいくつかの組み込み cron タスクが含まれています。これらのタスクは cron システムが有効な場合に自動的に実行されます。

### タスクリファレンス

| タスク | デフォルトスケジュール | 説明 |
|------|-----------------|-------------|
| `heartbeat` | 30 秒ごと | システムヘルスチェック |
| `memory-hygiene` | 毎日 3:00 | メモリエントリの圧縮と剪定 |
| `log-rotation` | 毎日 0:00 | 古いログファイルのローテーションと圧縮 |
| `cache-cleanup` | 毎時 | 期限切れキャッシュエントリの削除 |
| `metrics-export` | 5 分ごと | 設定されたバックエンドへのメトリクスエクスポート |
| `signature-update` | 6 時間ごと | 脅威シグネチャの更新（SD 統合が有効な場合） |

### 設定

各組み込みタスクは個別に有効/無効化およびスケジュール変更が可能です:

```toml
[cron.builtin.memory_hygiene]
enabled = true
schedule = "0 3 * * *"

[cron.builtin.log_rotation]
enabled = true
schedule = "0 0 * * *"
max_log_age_days = 30

[cron.builtin.cache_cleanup]
enabled = true
schedule = "0 * * * *"
```

### カスタムタスク

組み込みタスクに加えて、スケジュールに従ってプロンプトを実行するカスタムエージェントタスクを定義できます:

```toml
[[cron.tasks]]
name = "weekly-cleanup"
schedule = "0 2 * * 0"  # 日曜日 2:00 AM
action = "agent"
prompt = "Review and archive old conversation logs"
timeout_secs = 300
```

### 関連ページ

- [cron システム概要](/ja/prx/cron/)
- [ハートビート](#heartbeat)
- [メモリハイジーン](/ja/prx/memory/retrieval#hygiene)
