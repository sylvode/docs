---
title: ポリシーエンジン
description: PRX でエージェントのツールアクセスとデータフローを制御する宣言的セキュリティポリシーエンジン
---
# ポリシーエンジン

ポリシーエンジンは、エージェントが使用できるツール、アクセスできるファイル、実行できるネットワークリクエストを制御する宣言的ルールシステムです。ポリシーはすべてのツール呼び出しの前に評価されます。

## 概要

ポリシーは条件とアクションを持つルールとして定義されます:

- **Allow ルール** -- 特定の操作を明示的に許可
- **Deny ルール** -- 特定の操作を明示的にブロック
- **デフォルトアクション** -- ルールが一致しない場合に適用（デフォルトは拒否）

## ポリシー形式

```toml
[security.policy]
default_action = "deny"

[[security.policy.rules]]
name = "allow-read-workspace"
action = "allow"
tools = ["fs_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-dirs"
action = "deny"
tools = ["fs_read", "fs_write"]
paths = ["/etc/**", "/root/**", "**/.ssh/**"]

[[security.policy.rules]]
name = "allow-http-approved-domains"
action = "allow"
tools = ["http_request"]
domains = ["api.github.com", "api.openai.com"]
```

## ルール評価

ルールは順序通りに評価されます。最初に一致したルールがアクションを決定します。ルールが一致しない場合、デフォルトアクションが適用されます。

## 組み込みポリシー

PRX には、以下を実現する適切なデフォルトポリシーが同梱されています:

- システムディレクトリと機密ファイルへのアクセスをブロック
- 破壊的操作には明示的な承認を要求
- ネットワークリクエストをレート制限
- 監査のためにすべてのツール実行をログ記録

## 関連ページ

- [セキュリティ概要](/ja/prx/security/)
- [サンドボックス](/ja/prx/security/#sandbox)
- [脅威モデル](/ja/prx/security/#threat-model)

---

## デバイスペアリング {#pairing}

PRX はデバイスペアリングモデルを使用してエージェントインスタンスを認証し、ノード間の信頼を確立します。ペアリングにより、認可されたデバイスのみがエージェントに接続して制御できることが保証されます。

### 概要

ペアリングプロセス:

1. 一意のデバイス ID を生成（Ed25519 キーペア）
2. コントローラーとエージェント間で公開鍵を交換
3. チャレンジ-レスポンスプロトコルで ID を検証
4. 暗号化された通信チャネルを確立

### ペアリングフロー

```
コントローラー                  エージェント
    │                           │
    │──── ペアリングリクエスト ──►│
    │                           │
    │◄─── チャレンジ ──────────│
    │                           │
    │──── 署名付きレスポンス ───►│
    │                           │
    │◄─── ペアリング確認 ──────│
```

### 設定

```toml
[security.pairing]
require_pairing = true
max_paired_devices = 5
challenge_timeout_secs = 30
```

### ペアリング済みデバイスの管理

```bash
prx pair list          # ペアリング済みデバイスの一覧
prx pair add           # ペアリングフローを開始
prx pair remove <id>   # ペアリング済みデバイスを削除
prx pair revoke-all    # すべてのペアリングを取り消し
```

### 関連ページ

- [セキュリティ概要](/ja/prx/security/)
- [ノード](/ja/prx/nodes/)
- [シークレット管理](/ja/prx/security/#secrets)

---

## 承認ワークフロー {#approval}

ツールのセキュリティポリシーが `"supervised"` に設定されている場合、PRX はツール呼び出しを実行する前に実行を一時停止し、人間の承認を待ちます。これにより、高リスクな操作 -- シェルコマンド、ファイル書き込み、ネットワークリクエスト、または不可逆的な結果をもたらす可能性のあるアクション -- に対する重要な安全レイヤーが提供されます。

### 概要

承認ワークフローはエージェントループとツール実行の間に位置します:

```
エージェントループ
    │
    ├── LLM がツール呼び出しを発行: shell("rm -rf /tmp/data")
    │
    ▼
┌───────────────────────────────────┐
│        ポリシーエンジン            │
│                                   │
│  ツール: "shell"                  │
│  ポリシー: "supervised"           │
│  アクション: 承認が必要           │
└───────────────┬───────────────────┘
                │
                ▼
┌───────────────────────────────────┐
│      承認リクエスト                │
│                                   │
│  保留中...                        │
│  ├── スーパーバイザーに通知       │
│  ├── レスポンスを待機             │
│  └── N 秒後にタイムアウト        │
└───────────────┬───────────────────┘
                │
         ┌──────┴──────┐
         │             │
    ┌────▼────┐   ┌────▼────┐
    │ 承認    │   │ 拒否    │
    │         │   │         │
    │ ツール  │   │ エラーを│
    │ 実行    │   │ 返却    │
    └─────────┘   └─────────┘
```

### 設定

#### ツールポリシーの設定

`config.toml` で承認が必要なツールを設定します:

```toml
[security.tool_policy]
# すべてのツールのデフォルトポリシー
# "allow" -- 即座に実行
# "deny" -- 実行を完全にブロック
# "supervised" -- 実行前に承認が必要
default = "allow"

# ツールごとのポリシー上書き
[security.tool_policy.tools]
shell = "supervised"
file_write = "supervised"
http_request = "supervised"
git_operations = "allow"
memory_store = "allow"
browser = "deny"

# グループレベルのポリシー
[security.tool_policy.groups]
sessions = "allow"
automation = "supervised"
```

#### 承認設定

```toml
[security.approval]
# レスポンスを待つ時間（秒）
timeout_secs = 300

# 承認がタイムアウトした場合のアクション: "deny" または "allow"
# "deny" が安全なデフォルト -- 未回答のリクエストは拒否される
on_timeout = "deny"

# 承認リクエストの通知チャネル
notify_channel = "telegram"

# スーパーバイザーのユーザー ID
supervisor_id = "admin"

# 自動承認パターン: これらのパターンに一致するツール呼び出しは
# 人間の介入なしに自動的に承認される
[[security.approval.auto_approve]]
tool = "shell"
command_pattern = "^(ls|cat|head|tail|wc|grep|find|echo) "

[[security.approval.auto_approve]]
tool = "file_write"
path_pattern = "^/tmp/"
```

### 承認フロー

#### ステップ 1: ポリシーチェック

エージェントがツール呼び出しを発行すると、ポリシーエンジンが評価します:

1. ツールごとのポリシーを確認（`security.tool_policy.tools.<name>`）
2. ツールごとのポリシーがない場合、グループポリシーを確認（`security.tool_policy.groups.<group>`）
3. グループポリシーもない場合、デフォルトポリシーを使用（`security.tool_policy.default`）

解決されたポリシーが `"supervised"` の場合、承認フローがトリガーされます。

#### ステップ 2: 自動承認チェック

スーパーバイザーに通知する前に、PRX はリクエストが `auto_approve` パターンに一致するかチェックします。自動承認ルールは正規表現パターンを使用してツール引数を照合します:

| フィールド | 説明 |
|-------|-------------|
| `tool` | ルールが適用されるツール名 |
| `command_pattern` | シェルコマンドに対して照合される正規表現パターン（`shell` ツール用） |
| `path_pattern` | ファイルパスに対して照合される正規表現パターン（`file_write`、`file_read` 用） |
| `url_pattern` | URL に対して照合される正規表現パターン（`http_request` 用） |
| `args_pattern` | 完全な JSON 引数に対して照合される正規表現パターン |

一致が見つかった場合、リクエストは自動承認され、実行が即座に進行します。これは、過度な承認疲れを引き起こす安全な読み取り専用コマンドに役立ちます。

#### ステップ 3: 通知

自動承認ルールが一致しない場合、PRX は承認リクエストを作成し、スーパーバイザーに通知します:

```
[APPROVAL REQUIRED]

Tool: shell
Arguments: {"command": "rm -rf /tmp/data"}
Session: abc-123
Agent: default
Time: 2026-03-21 14:30:22 UTC

Reply with:
  /approve -- ツール呼び出しを実行
  /deny -- ツール呼び出しを拒否
  /deny reason: <説明> -- 理由付きで拒否
```

通知は設定された `notify_channel` を通じて送信されます。サポートされるチャネル:

| チャネル | 通知方法 |
|---------|-------------------|
| Telegram | スーパーバイザーのチャットにメッセージ |
| Discord | スーパーバイザーに DM |
| Slack | スーパーバイザーに DM |
| CLI | ターミナルプロンプト（stdin） |
| Email | 設定されたアドレスにメール |
| Webhook | 設定された URL に HTTP POST |

#### ステップ 4: 待機

エージェントループはスーパーバイザーのレスポンスを待つ間一時停止します。この間:

- エージェントはツールを実行できません（現在のツール呼び出しがブロック）
- 他のセッションは独立して動作を継続
- 承認リクエストには追跡用の一意の ID があります

#### ステップ 5: 解決

スーパーバイザーは以下のいずれかで応答します:

| レスポンス | 効果 |
|----------|--------|
| **承認** | ツール呼び出しが通常通り実行され、結果がエージェントに返される |
| **拒否** | ツール呼び出しが拒否され、エラーメッセージがエージェントに返される |
| **理由付き拒否** | 拒否と同じだが、エージェントが適応できるように理由がエラーメッセージに含まれる |
| **タイムアウト** | `on_timeout` アクションが適用される（デフォルト: 拒否） |

### リクエストのライフサイクル

各承認リクエストは以下の状態を遷移します:

```
PENDING → APPROVED → EXECUTED
       → DENIED
       → TIMED_OUT
       → CANCELLED（解決前にセッションが終了した場合）
```

| 状態 | 説明 |
|-------|-------------|
| `PENDING` | スーパーバイザーのレスポンスを待機中 |
| `APPROVED` | スーパーバイザーが承認、ツール実行中 |
| `EXECUTED` | 承認後にツール実行が完了 |
| `DENIED` | スーパーバイザーがリクエストを明示的に拒否 |
| `TIMED_OUT` | `timeout_secs` 以内にレスポンスなし |
| `CANCELLED` | 解決前にセッションが終了 |

### 承認インターフェース

CLI モードでは、承認リクエストはツール名、引数、リスクレベルを含むインタラクティブなターミナルプロンプトとして表示されます。プログラマティックアクセスの場合、PRX は REST API を公開しています:

```bash
# 保留中のリクエスト一覧 / 承認 / 拒否
curl http://localhost:8080/api/approvals?status=pending
curl -X POST http://localhost:8080/api/approvals/{id}/approve
curl -X POST http://localhost:8080/api/approvals/{id}/deny \
  -d '{"reason": "Not permitted"}'
```

### 監査証跡

すべての承認決定は、以下のフィールドでアクティビティログに記録されます: `request_id`、`tool`、`arguments`、`session_id`、`decision`、`decided_by`、`decided_at`、`reason`、`execution_result`。`prx audit approvals --last 50` でアクセスするか、`--format json` でエクスポートできます。

### セキュリティに関する注意事項

- **タイムアウト時はデフォルト拒否** -- 本番環境では常に `on_timeout = "deny"` を設定してください。未回答のリクエストの進行を許可すると、監視の目的が無効になります。
- **自動承認は慎重に** -- 過度に広範な自動承認パターンは承認ワークフローをバイパスする可能性があります。具体的な正規表現パターンを使用し、定期的にレビューしてください。
- **スーパーバイザー認証** -- `notify_channel` がスーパーバイザーを認証することを確認してください。侵害された通知チャネルは不正な承認を許可する可能性があります。
- **レート制限** -- エージェントが同じ操作に対して承認リクエストを繰り返しトリガーする場合、そのツールのポリシーを `"deny"` に更新するか、より具体的な自動承認ルールを追加することを検討してください。
- **マルチスーパーバイザー** -- チームデプロイメントでは、複数のスーパーバイザーの設定を検討してください。いずれかが承認または拒否できます。

### 関連ページ

- [セキュリティ概要](/ja/prx/security/)
- [ポリシーエンジン](/ja/prx/security/policy-engine)
- [サンドボックス](/ja/prx/security/#sandbox)
- [監査ログ](#audit)
- [ツール概要](/ja/prx/tools/)

---

## 監査ログ {#audit}

PRX には、すべてのセキュリティ関連操作を記録する組み込みの監査ログシステムが含まれています。`AuditLogger` は誰が何をいつ行い、成功したかどうかを追跡し、コンプライアンス、インシデント対応、フォレンジック分析のための改ざん検知可能な証跡を提供します。

### 概要

監査システムは、すべてのセキュリティ上重要なアクションに対して構造化イベントをキャプチャします:

- 認証試行（成功と失敗）
- 認可決定（許可と拒否）
- 設定変更
- ツール実行とサンドボックスイベント
- メモリアクセスと変更
- チャネル接続と切断
- 進化提案と適用
- プラグインライフサイクルイベント

すべての監査イベントには、タイムスタンプ、アクター ID、アクション説明、対象リソース、結果が含まれます。

### 監査イベント構造

各監査イベントは以下のフィールドを持つ構造化レコードです:

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `timestamp` | `DateTime<Utc>` | イベント発生時刻（UTC、ナノ秒精度） |
| `event_id` | `String` | イベントの一意識別子（UUIDv7、時間順） |
| `actor` | `Actor` | アクションの実行者（ユーザー、エージェント、システム、またはプラグイン） |
| `action` | `String` | 実行内容（例: `auth.login`、`tool.execute`、`config.update`） |
| `target` | `String` | 操作対象リソース（例: セッション ID、設定キー、ファイルパス） |
| `outcome` | `Outcome` | 結果: `success`、`failure`、または `denied` |
| `metadata` | `Map<String, Value>` | 追加コンテキスト（IP アドレス、拒否理由など） |
| `session_id` | `Option<String>` | 関連するエージェントセッション（ある場合） |
| `severity` | `Severity` | イベント重要度: `info`、`warning`、`critical` |

#### アクタータイプ

| アクタータイプ | 説明 | 例 |
|-----------|-------------|---------|
| `user` | チャネルまたは API 認証で識別される人間ユーザー | `user:telegram:123456789` |
| `agent` | PRX エージェント自体 | `agent:default` |
| `system` | 内部システムプロセス（cron、進化） | `system:evolution` |
| `plugin` | WASM プラグイン | `plugin:my-plugin:v1.2.0` |

#### アクションカテゴリ

アクションはドット区切りの名前空間規則に従います:

| カテゴリ | アクション | 重要度 |
|----------|---------|----------|
| `auth.*` | `auth.login`、`auth.logout`、`auth.token_refresh`、`auth.pairing` | info / warning |
| `authz.*` | `authz.allow`、`authz.deny`、`authz.policy_check` | info / warning |
| `config.*` | `config.update`、`config.reload`、`config.hot_reload` | warning |
| `tool.*` | `tool.execute`、`tool.sandbox_escape_attempt`、`tool.timeout` | info / critical |
| `memory.*` | `memory.store`、`memory.recall`、`memory.delete`、`memory.compact` | info |
| `channel.*` | `channel.connect`、`channel.disconnect`、`channel.error` | info / warning |
| `evolution.*` | `evolution.propose`、`evolution.apply`、`evolution.rollback` | warning / critical |
| `plugin.*` | `plugin.load`、`plugin.unload`、`plugin.error`、`plugin.permission_denied` | info / warning |
| `session.*` | `session.create`、`session.terminate`、`session.timeout` | info |

### 設定

```toml
[security.audit]
enabled = true
min_severity = "info"           # ログ記録する最小重要度: "info"、"warning"、"critical"

[security.audit.file]
enabled = true
path = "~/.local/share/prx/audit.log"
format = "jsonl"                # "jsonl" または "csv"
max_size_mb = 100               # このサイズを超えたらローテーション
max_files = 10                  # 最大 10 個のローテーションファイルを保持
compress_rotated = true         # ローテーションファイルを gzip 圧縮

[security.audit.database]
enabled = false
backend = "sqlite"              # "sqlite" または "postgres"
path = "~/.local/share/prx/audit.db"
retention_days = 90             # 90 日以上古いイベントを自動削除
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | 監査ログをグローバルに有効/無効化 |
| `min_severity` | `String` | `"info"` | 記録する最小重要度レベル |
| `file.enabled` | `bool` | `true` | 監査イベントをログファイルに書き込み |
| `file.path` | `String` | `"~/.local/share/prx/audit.log"` | 監査ログファイルのパス |
| `file.format` | `String` | `"jsonl"` | ログ形式: `"jsonl"`（1 行 1 JSON オブジェクト）または `"csv"` |
| `file.max_size_mb` | `u64` | `100` | ローテーション前の最大ファイルサイズ（MB） |
| `file.max_files` | `u32` | `10` | 保持するローテーションファイル数 |
| `file.compress_rotated` | `bool` | `true` | ローテーションログファイルを gzip で圧縮 |
| `database.enabled` | `bool` | `false` | 監査イベントをデータベースに書き込み |
| `database.backend` | `String` | `"sqlite"` | データベースバックエンド: `"sqlite"` または `"postgres"` |
| `database.path` | `String` | `""` | データベースパス（SQLite）または接続 URL（PostgreSQL） |
| `database.retention_days` | `u64` | `90` | N 日以上古いイベントを自動削除。0 = 永久保持 |

### ストレージバックエンド

#### ファイル（JSONL）

デフォルトバックエンドはログファイルに 1 行 1 JSON オブジェクトを書き込みます。この形式は標準的なログ分析ツール（jq、grep、Elasticsearch インジェスト）と互換性があります。

ログエントリの例:

```json
{
  "timestamp": "2026-03-21T10:15:30.123456789Z",
  "event_id": "019520a8-1234-7000-8000-000000000001",
  "actor": {"type": "user", "id": "user:telegram:123456789"},
  "action": "tool.execute",
  "target": "shell:ls -la /tmp",
  "outcome": "success",
  "metadata": {"sandbox": "bubblewrap", "duration_ms": 45},
  "session_id": "sess_abc123",
  "severity": "info"
}
```

#### データベース（SQLite / PostgreSQL）

データベースバックエンドはイベントを構造化テーブルに保存し、効率的なクエリのために `timestamp`、`actor`、`action`、`severity` にインデックスを作成します。

### 監査証跡のクエリ

#### CLI クエリ

```bash
# 最近の監査イベントを表示
prx audit log --tail 50

# アクションカテゴリでフィルタ
prx audit log --action "auth.*" --last 24h

# 重要度でフィルタ
prx audit log --severity critical --last 7d

# アクターでフィルタ
prx audit log --actor "user:telegram:123456789"

# JSON にエクスポート
prx audit log --last 30d --format json > audit_export.json
```

#### データベースクエリ

データベースバックエンドを使用する場合、SQL で直接クエリできます:

```sql
-- 過去 24 時間の認証失敗試行
SELECT * FROM audit_events
WHERE action LIKE 'auth.%'
  AND outcome = 'failure'
  AND timestamp > datetime('now', '-24 hours')
ORDER BY timestamp DESC;

-- 特定ユーザーのツール実行
SELECT action, target, outcome, timestamp
FROM audit_events
WHERE actor_id = 'user:telegram:123456789'
  AND action LIKE 'tool.%'
ORDER BY timestamp DESC
LIMIT 100;

-- クリティカルイベントのサマリー
SELECT action, COUNT(*) as count
FROM audit_events
WHERE severity = 'critical'
  AND timestamp > datetime('now', '-7 days')
GROUP BY action
ORDER BY count DESC;
```

### コンプライアンス

監査ログシステムはコンプライアンス要件をサポートするよう設計されています:

- **不変性** -- ログファイルは追加専用。ローテーションファイルはチェックサムで整合性検証可能
- **完全性** -- すべてのセキュリティ関連操作がデフォルトで `info` レベルでログ記録
- **保持** -- 自動ローテーションと削除による設定可能な保持期間
- **否認不可** -- すべてのイベントにアクター ID とタイムスタンプが含まれる
- **可用性** -- デュアル出力（ファイル + データベース）により、一方のバックエンドが失敗してもイベントが失われない

#### コンプライアンス推奨設定

```toml
[security.audit]
enabled = true
min_severity = "info"

[security.audit.file]
enabled = true
format = "jsonl"
max_size_mb = 500
max_files = 50
compress_rotated = true

[security.audit.database]
enabled = true
backend = "postgres"
path = "postgresql://audit_user:password@localhost/prx_audit"
retention_days = 365
```

### パフォーマンス

監査ロガーは最小限のオーバーヘッドで設計されています:

- イベントはバウンドチャネル経由で非同期に書き込まれます（デフォルト容量: 10,000 イベント）
- ファイル書き込みはバッファリングされ、定期的にフラッシュされます（1 秒ごとまたは 100 イベントごと）
- データベース書き込みはバッチ処理されます（デフォルトバッチサイズ: 50 イベント）
- イベントチャネルが満杯の場合、イベントは警告カウンター付きでドロップされます（メインエージェントループをブロックしません）

### 制限事項

- ファイルバックエンドは組み込みの改ざん検出を提供しません（高セキュリティデプロイメントでは外部整合性監視を検討）
- プラグインコードからの監査イベントはホストによってログ記録されます。プラグインは監査システムをバイパスできません
- CSV 形式はネストされたメタデータフィールドをサポートしません（完全な忠実性には JSONL を使用）
- データベース保持クリーンアップは 1 時間に 1 回実行されます。設定された保持期間をわずかに超えてイベントが存続する場合があります

### 関連ページ

- [セキュリティ概要](/ja/prx/security/)
- [ポリシーエンジン](/ja/prx/security/policy-engine) -- 監査イベントを生成する認可決定
- [サンドボックス](/ja/prx/security/#sandbox) -- ツール実行の分離
- [脅威モデル](/ja/prx/security/#threat-model) -- セキュリティアーキテクチャと信頼境界
