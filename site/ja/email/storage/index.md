---
title: SQLiteストレージ
description: "EmailのSQLiteデータベーススキーマ、WALモード設定、パフォーマンスチューニング、容量計画、メンテナンス操作。"
---
# SQLiteストレージ

Emailは、bundled SQLiteコンパイルを持つ`rusqlite`クレートを通じてアクセスされるSQLiteを唯一のストレージバックエンドとして使用します。データベースはWALモードで実行され、外部キーが有効になっており、高速な並行読み取りと信頼性の高い書き込み分離を提供します。

## データベース設定

### デフォルト設定

| 設定 | 値 | 説明 |
|-----|---|------|
| `journal_mode` | WAL | 並行読み取りのための先行書き込みログ |
| `synchronous` | NORMAL | バランスの取れた耐久性/パフォーマンス |
| `foreign_keys` | ON | 参照整合性を適用 |
| `busy_timeout` | 5000ms | ロックされたデータベースの待機時間 |
| `wal_autocheckpoint` | 1000ページ | 自動WALチェックポイントしきい値 |

### カスタム設定

```rust
use prx_email::db::{EmailStore, StoreConfig, SynchronousMode};

let config = StoreConfig {
    enable_wal: true,
    busy_timeout_ms: 5_000,
    wal_autocheckpoint_pages: 1_000,
    synchronous: SynchronousMode::Normal,
};

let store = EmailStore::open_with_config("./email.db", &config)?;
```

### 同期モード

| モード | 耐久性 | パフォーマンス | ユースケース |
|------|------|------------|---------|
| `Full` | 最大 | 書き込みが最も遅い | 金融またはコンプライアンスワークロード |
| `Normal` | 良好（デフォルト） | バランス | 一般的なプロダクション使用 |
| `Off` | 最小 | 書き込みが最も速い | 開発とテストのみ |

### インメモリデータベース

テスト用にインメモリデータベースを使用します：

```rust
let store = EmailStore::open_in_memory()?;
store.migrate()?;
```

## スキーマ

データベーススキーマは増分マイグレーションを通じて適用されます。`store.migrate()`を実行すると保留中のすべてのマイグレーションが適用されます。

### テーブル

```mermaid
erDiagram
    accounts {
        int id PK
        text email
        text display_name
        int created_at
        int updated_at
    }

    folders {
        int id PK
        int account_id FK
        text name
        text path
        int created_at
        int updated_at
    }

    messages {
        int id PK
        int account_id FK
        int folder_id FK
        text message_id UK
        text subject
        text sender
        text recipients
        text snippet
        text body_text
        text body_html
        text attachments_json
        text references_header
        int received_at
        int created_at
        int updated_at
    }

    outbox {
        int id PK
        int account_id FK
        text to_recipients
        text subject
        text body_text
        text in_reply_to_message_id
        text provider_message_id
        text status
        int retries
        text last_error
        int next_attempt_at
        int created_at
        int updated_at
    }

    sync_state {
        int id PK
        int account_id FK
        int folder_id FK
        text cursor
        int last_synced_at
        text status
        int updated_at
    }

    feature_flags {
        text key PK
        text description
        int default_enabled
        text risk_level
        int updated_at
    }

    account_feature_flags {
        int account_id FK
        text feature_key FK
        int enabled
        int updated_at
    }

    accounts ||--o{ folders : has
    accounts ||--o{ messages : has
    accounts ||--o{ outbox : has
    accounts ||--o{ sync_state : has
    accounts ||--o{ account_feature_flags : has
    folders ||--o{ messages : contains
    feature_flags ||--o{ account_feature_flags : overrides
```

### インデックス

| テーブル | インデックス | 目的 |
|---------|-----------|------|
| `messages` | `(account_id)` | アカウントでメッセージをフィルタ |
| `messages` | `(folder_id)` | フォルダでメッセージをフィルタ |
| `messages` | `(subject)` | 件名のLIKE検索 |
| `messages` | `(account_id, message_id)` | UPSERTのユニーク制約 |
| `outbox` | `(account_id)` | アカウントでアウトボックスをフィルタ |
| `outbox` | `(status, next_attempt_at)` | 対象アウトボックスレコードをクレーム |
| `sync_state` | `(account_id, folder_id)` | UPSERTのユニーク制約 |
| `account_feature_flags` | `(account_id)` | フィーチャーフラグの検索 |

## マイグレーション

マイグレーションはバイナリに埋め込まれて順番に適用されます：

| マイグレーション | 説明 |
|-------------|------|
| `0001_init.sql` | アカウント、フォルダ、メッセージ、sync_stateテーブル |
| `0002_outbox.sql` | 送信パイプライン用アウトボックステーブル |
| `0003_rollout.sql` | フィーチャーフラグとアカウントフィーチャーフラグ |
| `0005_m41.sql` | M4.1スキーマの改良 |
| `0006_m42_perf.sql` | M4.2パフォーマンスインデックス |

追加カラム（`body_html`、`attachments_json`、`references_header`）は存在しない場合`ALTER TABLE`で追加されます。

## パフォーマンスチューニング

### 読み取り集中型ワークロード

書き込みよりも読み取りが多いアプリケーション（典型的なメールクライアント）の場合：

```rust
let config = StoreConfig {
    enable_wal: true,              // Concurrent reads
    busy_timeout_ms: 10_000,       // Higher timeout for contention
    wal_autocheckpoint_pages: 2_000, // Less frequent checkpoints
    synchronous: SynchronousMode::Normal,
};
```

### 書き込み集中型ワークロード

高ボリュームの同期操作の場合：

```rust
let config = StoreConfig {
    enable_wal: true,
    busy_timeout_ms: 5_000,
    wal_autocheckpoint_pages: 500, // More frequent checkpoints
    synchronous: SynchronousMode::Normal,
};
```

### クエリプラン分析

`EXPLAIN QUERY PLAN`で遅いクエリを確認します：

```sql
EXPLAIN QUERY PLAN
SELECT * FROM messages
WHERE account_id = 1 AND subject LIKE '%invoice%'
ORDER BY received_at DESC LIMIT 50;
```

## 容量計画

### 増加要因

| テーブル | 増加パターン | 保持戦略 |
|---------|-----------|--------|
| `messages` | 支配的なテーブル。同期ごとに増加 | 古いメッセージを定期的に削除 |
| `outbox` | 送信済み + 失敗履歴が蓄積 | 古い送信済みレコードを削除 |
| WALファイル | 書き込みバースト中にスパイク | 自動チェックポイント |

### 監視しきい値

- DBファイルサイズとWALサイズを個別に追跡する
- 複数のチェックポイントにわたってWALが大きいままの場合にアラートする
- アウトボックスの失敗バックログが運用SLOを超えた場合にアラートする

## データメンテナンス

### クリーンアップヘルパー

```rust
// Delete sent outbox records older than 30 days
let cutoff = now - 30 * 86400;
let deleted = repo.delete_sent_outbox_before(cutoff)?;
println!("Deleted {} old sent records", deleted);

// Delete messages older than 90 days
let cutoff = now - 90 * 86400;
let deleted = repo.delete_old_messages_before(cutoff)?;
println!("Deleted {} old messages", deleted);
```

### メンテナンスSQL

アウトボックスのステータス分布を確認します：

```sql
SELECT status, COUNT(*) FROM outbox GROUP BY status;
```

メッセージの年齢分布：

```sql
SELECT
  CASE
    WHEN received_at >= strftime('%s','now') - 86400 THEN 'lt_1d'
    WHEN received_at >= strftime('%s','now') - 604800 THEN 'lt_7d'
    ELSE 'ge_7d'
  END AS age_bucket,
  COUNT(*)
FROM messages
GROUP BY age_bucket;
```

WALチェックポイントとコンパクション：

```sql
PRAGMA wal_checkpoint(TRUNCATE);
VACUUM;
```

::: warning VACUUM
`VACUUM`はデータベースファイル全体を再構築し、データベースサイズと同等の空きディスク容量が必要です。大規模な削除後はメンテナンスウィンドウで実行してください。
:::

## SQL安全性

すべてのデータベースクエリはSQLインジェクションを防ぐためにパラメータ化文を使用します：

```rust
// Safe: parameterized query
conn.execute(
    "SELECT * FROM messages WHERE account_id = ?1 AND message_id = ?2",
    params![account_id, message_id],
)?;
```

動的な識別子（テーブル名、カラム名）はSQL文字列で使用する前に`^[a-zA-Z_][a-zA-Z0-9_]{0,62}$`に対して検証されます。

## 次のステップ

- [設定リファレンス](/ja/email/configuration/) -- すべてのランタイム設定
- [トラブルシューティング](/ja/email/troubleshooting/) -- データベース関連の問題
- [IMAP設定](/ja/email/accounts/#imap) -- 同期データフローを理解する

---

## WASMプラグイン {#plugins}

EmailにはPRXランタイム内でのサンドボックス実行のためにメールクライアントをWebAssemblyにコンパイルするWASMプラグインが含まれています。プラグインはWIT（WebAssembly Interface Types）を使用してホスト呼び出しインターフェースを定義し、WASMホスト型コードが同期、一覧表示、取得、検索、送信、返信などのメール操作を呼び出せるようにします。

### アーキテクチャ

```
PRX Runtime (Host)
  |
  +-- WASM Plugin (email-plugin)
        |
        +-- WIT Host-Calls
        |     email.sync    --> Host IMAP sync
        |     email.list    --> Host inbox list
        |     email.get     --> Host message get
        |     email.search  --> Host inbox search
        |     email.send    --> Host SMTP send
        |     email.reply   --> Host SMTP reply
        |
        +-- email.execute   --> Dispatcher
              (forwards to host-calls above)
```

#### 実行モデル

WASMプラグインが`email.execute`を呼び出すと、プラグインは呼び出しを適切なホスト呼び出し関数にディスパッチします。ホストランタイムが実際のIMAP/SMTP操作を処理し、結果はWITインターフェースを通じて返されます。

### ネットワーク安全スイッチ

WASMコンテキストからの実際のIMAP/SMTP実行は**デフォルトで無効**です。これはサンドボックス化されたプラグインからの意図しないネットワーク接続を防ぎます。

#### ネットワーク操作を有効にする

PRXランタイムを開始する前に環境変数を設定します：

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

#### 無効時の動作

| 操作 | 動作 |
|-----|------|
| `email.sync` | `EMAIL_NETWORK_GUARD`エラーを返す |
| `email.send` | `EMAIL_NETWORK_GUARD`エラーを返す |
| `email.reply` | `EMAIL_NETWORK_GUARD`エラーを返す |
| `email.list` | 動作する（ローカルSQLiteから読み取り） |
| `email.get` | 動作する（ローカルSQLiteから読み取り） |
| `email.search` | 動作する（ローカルSQLiteから読み取り） |

::: tip
読み取り専用操作（list、get、search）はネットワークアクセスなしにローカルSQLiteデータベースを照会するため、常に動作します。IMAP/SMTP接続が必要な操作のみがゲートされます。
:::

#### ホスト機能が利用できない場合

ホストランタイムがメール機能を提供しない場合（非WASM実行パス）、操作は`EMAIL_HOST_CAPABILITY_UNAVAILABLE`を返します。

### プラグイン構造

```
wasm-plugin/
  Cargo.toml          # Plugin crate configuration
  plugin.toml         # Plugin manifest
  plugin.wasm         # Pre-compiled WASM binary
  src/
    lib.rs            # Plugin entry point and dispatcher
    bindings.rs       # WIT-generated bindings
  wit/                # WIT interface definitions
    deps/
      prx-host/       # Host-provided interfaces
```

#### Cargo設定

```toml
[package]
name = "email-plugin"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib", "rlib"]

[dependencies]
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
wit-bindgen = { version = "0.51", features = ["macros"] }

[package.metadata.component]
package = "prx:plugin"

[package.metadata.component.target.dependencies]
"prx:host" = { path = "wit/deps/prx-host" }
```

### プラグインのビルド

#### 前提条件

- Rustツールチェーン
- `wasm32-wasip1`ターゲット

#### ビルドステップ

```bash
# Add WASM target
rustup target add wasm32-wasip1

# Build the plugin
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### ビルドスクリプトの使用

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### WITインターフェース

プラグインはWIT定義インターフェースを通じてホストと通信します。`prx:host`パッケージは以下のホスト呼び出し関数を提供します：

#### 利用可能なホスト呼び出し

| 関数 | 説明 | ネットワーク必要 |
|-----|------|:----------:|
| `email.sync` | アカウント/フォルダのIMAP受信トレイを同期 | はい |
| `email.list` | ローカルデータベースからメッセージを一覧表示 | いいえ |
| `email.get` | IDで特定のメッセージを取得 | いいえ |
| `email.search` | クエリでメッセージを検索 | いいえ |
| `email.send` | SMTP経由で新しいメールを送信 | はい |
| `email.reply` | 既存のメールに返信 | はい |

#### リクエスト/レスポンス形式

ホスト呼び出しはリクエストとレスポンスのペイロードにJSONシリアライゼーションを使用します：

```rust
// Example: list messages
let request = serde_json::json!({
    "account_id": 1,
    "limit": 10
});

let response = host_call("email.list", &request)?;
```

### 開発ワークフロー

#### 1. プラグインコードを変更する

`wasm-plugin/src/lib.rs`を編集してカスタムロジックを追加します：

```rust
// Add pre-processing before email operations
fn before_send(request: &SendRequest) -> Result<(), PluginError> {
    // Custom validation, logging, or transformation
    Ok(())
}
```

#### 2. リビルドする

```bash
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### 3. ローカルでテストする

ネットワーク安全スイッチを無効にしてテストします：

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
# Run your PRX runtime with the updated plugin
```

#### 4. デプロイする

コンパイルされた`.wasm`ファイルをPRXランタイムのプラグインディレクトリにコピーします。

### セキュリティモデル

| 制約 | 適用 |
|-----|------|
| ネットワークアクセス | デフォルトで無効。`PRX_EMAIL_ENABLE_REAL_NETWORK=1`が必要 |
| ファイルシステムアクセス | WASMからの直接ファイルシステムアクセスなし |
| メモリ | WASMリニアメモリ制限で境界付け |
| 実行時間 | フェルメータリングで境界付け |
| トークン安全性 | OAuthトークンはホストが管理し、WASMに公開されない |

::: warning
WASMプラグインはOAuthトークンや認証情報に直接アクセスできません。すべての認証はホストランタイムが処理します。プラグインは操作結果のみを受け取り、生の認証情報は受け取りません。
:::

### 次のステップ

- [インストール](/ja/email/getting-started/installation) -- WASMプラグインのビルド手順
- [設定リファレンス](/ja/email/configuration/) -- ネットワーク安全スイッチとランタイム設定
- [トラブルシューティング](/ja/email/troubleshooting/) -- プラグイン関連の問題
