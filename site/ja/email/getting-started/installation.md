---
title: インストール
description: "ソースからのインストール、Cargo依存関係としての追加、またはPRXランタイム統合のためのWASMプラグインのビルド。"
---
# インストール

EmailはRustライブラリ依存関係として使用するか、スタンドアロン使用のためにソースからビルドするか、PRXランタイム用のWASMプラグインとしてコンパイルできます。

::: tip 推奨
ほとんどのユーザーにとって、Emailを**Cargo依存関係**として追加することがRustプロジェクトにメール機能を統合する最も速い方法です。
:::

## 前提条件

| 要件 | 最小 | 備考 |
|------|------|------|
| Rust | 1.85.0 (2024 edition) | すべてのインストール方法に必要 |
| Git | 2.30+ | リポジトリをクローンするため |
| SQLite | bundled | `rusqlite` bundledフィーチャーで含まれる。システムSQLiteは不要 |
| `wasm32-wasip1`ターゲット | latest | WASMプラグインのコンパイルにのみ必要 |

## 方法1：Cargo依存関係（推奨）

プロジェクトの`Cargo.toml`にEmailを追加します：

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

これはライブラリとすべての依存関係（`rusqlite`（bundled SQLite）、`imap`、`lettre`、`mail-parser`）を取得します。

::: warning ビルド依存関係
`rusqlite` bundledフィーチャーはCソースからSQLiteをコンパイルします。Debian/Ubuntuでは以下が必要な場合があります：
```bash
sudo apt install -y build-essential pkg-config
```
macOSではXcode Command Line Toolsが必要です：
```bash
xcode-select --install
```
:::

## 方法2：ソースからビルド

リポジトリをクローンしてリリースモードでビルドします：

```bash
git clone https://github.com/sylvode/email.git
cd email
cargo build --release
```

すべてが動作することを確認するためにテストスイートを実行します：

```bash
cargo test
```

lint検証のためにclippyを実行します：

```bash
cargo clippy -- -D warnings
```

## 方法3：WASMプラグイン

WASMプラグインにより、EmailはPRXランタイム内でサンドボックス化されたWebAssemblyモジュールとして実行できます。プラグインはWIT（WebAssembly Interface Types）を使用してホスト呼び出しインターフェースを定義します。

### WASMプラグインをビルドする

```bash
cd prx_email

# Add the WASM target
rustup target add wasm32-wasip1

# Build the plugin
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

コンパイルされたプラグインは`wasm-plugin/target/wasm32-wasip1/release/prx_email_plugin.wasm`にあります。

または、ビルドスクリプトを使用します：

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### プラグイン設定

WASMプラグインには`wasm-plugin/`ディレクトリにプラグインメタデータと機能を定義する`plugin.toml`マニフェストが含まれています。

### ネットワーク安全スイッチ

デフォルトでは、WASMプラグインは**実際のネットワーク操作が無効**な状態で実行されます。WASMコンテキストから実際のIMAP/SMTP接続を有効にするには：

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

無効な場合、ネットワーク依存の操作（`email.sync`、`email.send`、`email.reply`）はガードヒント付きの制御されたエラーを返します。これはサンドボックス化されたプラグインからの意図しないネットワークアクセスを防ぐための安全措置です。

## 依存関係

Emailは以下の主要な依存関係を使用します：

| クレート | バージョン | 目的 |
|---------|---------|------|
| `rusqlite` | 0.31 | bundled Cコンパイルを持つSQLiteデータベース |
| `imap` | 2.4 | 受信トレイ同期用IMAPクライアント |
| `lettre` | 0.11 | メール送信用SMTPクライアント |
| `mail-parser` | 0.10 | MIMEメッセージパース |
| `rustls` | 0.23 | IMAP接続用TLS |
| `rustls-connector` | 0.20 | TLSストリームラッパー |
| `serde` / `serde_json` | 1.0 | モデルとAPIレスポンスのシリアライゼーション |
| `sha2` | 0.10 | フォールバックメッセージIDのためのSHA-256 |
| `base64` | 0.22 | 添付ファイルのBase64エンコード |
| `thiserror` | 1.0 | エラー型の導出 |

すべてのTLS接続は`rustls`（Pure Rust）を使用します。OpenSSLの依存関係なし。

## インストールの確認

ビルド後、ライブラリがコンパイルされてテストが通ることを確認します：

```bash
cargo check
cargo test
```

期待される出力：

```
running 7 tests
test plugin::email_plugin::tests::parse_mime_extracts_text_html_and_attachments ... ok
test plugin::email_plugin::tests::references_chain_appends_parent_message_id ... ok
test plugin::email_plugin::tests::reply_sets_in_reply_to_header_on_outbox ... ok
test plugin::email_plugin::tests::parse_mime_fallback_message_id_is_stable_and_unique ... ok
test plugin::email_plugin::tests::list_search_reject_out_of_range_limit ... ok
test plugin::email_plugin::tests::run_sync_runner_respects_max_concurrency_cap ... ok
test plugin::email_plugin::tests::reload_auth_from_env_updates_tokens ... ok

test result: ok. 7 passed; 0 failed; 0 ignored
```

## 次のステップ

- [クイックスタート](#quickstart) -- 最初のメールアカウントを設定してメッセージを送信
- [アカウント管理](/ja/email/accounts/) -- IMAP、SMTP、OAuthを設定
- [WASMプラグイン](/ja/email/storage/#plugins) -- WASMプラグインインターフェースについて学ぶ

---

## クイックスタート {#quickstart}

このガイドでは5分以内にゼロから動作するメールセットアップを構築します。最終的にはEmailがアカウントで設定され、受信トレイが同期され、テストメールが送信された状態になります。

::: tip 前提条件
Rust 1.85+がインストールされている必要があります。ビルド依存関係については[インストールガイド](/ja/email/getting-started/installation)を参照してください。
:::

### ステップ1：Emailをプロジェクトに追加する

新しいRustプロジェクトを作成するか、既存のプロジェクトに追加します：

```bash
cargo new my-email-app
cd my-email-app
```

`Cargo.toml`に依存関係を追加します：

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

### ステップ2：データベースを初期化する

Emailはすべての永続化にSQLiteを使用します。ストアを開いてマイグレーションを実行します：

```rust
use prx_email::db::{EmailStore, EmailRepository, NewAccount};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Open (or create) a SQLite database file
    let store = EmailStore::open("./email.db")?;

    // Run migrations to create all tables
    store.migrate()?;

    // Create a repository for database operations
    let repo = EmailRepository::new(&store);

    println!("Database initialized successfully.");
    Ok(())
}
```

データベースはデフォルトでWALモード、外部キー有効、5秒のビジータイムアウトで作成されます。

### ステップ3：メールアカウントを作成する

```rust
let now = std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)?
    .as_secs() as i64;

let account_id = repo.create_account(&NewAccount {
    email: "you@example.com".to_string(),
    display_name: Some("Your Name".to_string()),
    now_ts: now,
})?;

println!("Created account ID: {}", account_id);
```

### ステップ4：トランスポートを設定してプラグインを作成する

```rust
use prx_email::plugin::{
    EmailPlugin, EmailTransportConfig, ImapConfig, SmtpConfig,
    AuthConfig, AttachmentPolicy,
};

let config = EmailTransportConfig {
    imap: ImapConfig {
        host: "imap.example.com".to_string(),
        port: 993,
        user: "you@example.com".to_string(),
        auth: AuthConfig {
            password: Some("your-app-password".to_string()),
            oauth_token: None,
        },
    },
    smtp: SmtpConfig {
        host: "smtp.example.com".to_string(),
        port: 465,
        user: "you@example.com".to_string(),
        auth: AuthConfig {
            password: Some("your-app-password".to_string()),
            oauth_token: None,
        },
    },
    attachment_store: None,
    attachment_policy: AttachmentPolicy::default(),
};

let plugin = EmailPlugin::new_with_config(repo, config);
```

### ステップ5：受信トレイを同期する

```rust
use prx_email::plugin::SyncRequest;

let result = plugin.sync(SyncRequest {
    account_id,
    folder: Some("INBOX".to_string()),
    cursor: None,
    now_ts: now,
    max_messages: 50,
});

match result {
    Ok(()) => println!("Inbox synced successfully."),
    Err(e) => eprintln!("Sync failed: {:?}", e),
}
```

### ステップ6：メッセージを一覧表示する

```rust
use prx_email::plugin::ListMessagesRequest;

let messages = plugin.list(ListMessagesRequest {
    account_id,
    limit: 10,
})?;

for msg in &messages {
    println!(
        "[{}] {} - {}",
        msg.message_id,
        msg.sender.as_deref().unwrap_or("unknown"),
        msg.subject.as_deref().unwrap_or("(no subject)"),
    );
}
```

### ステップ7：メールを送信する

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id,
    to: "recipient@example.com".to_string(),
    subject: "Hello from Email".to_string(),
    body_text: "This is a test email sent via Email.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});

if response.ok {
    let result = response.data.as_ref().unwrap();
    println!("Sent! Outbox ID: {}, Status: {}", result.outbox_id, result.status);
} else {
    let error = response.error.as_ref().unwrap();
    eprintln!("Send failed: {:?} - {}", error.code, error.message);
}
```

### ステップ8：メトリクスを確認する

```rust
let metrics = plugin.metrics_snapshot();
println!("Sync attempts: {}", metrics.sync_attempts);
println!("Sync success:  {}", metrics.sync_success);
println!("Sync failures: {}", metrics.sync_failures);
println!("Send failures: {}", metrics.send_failures);
println!("Retry count:   {}", metrics.retry_count);
```

### これで何が得られたか

これらのステップを完了すると、アプリケーションには以下が整っています：

| コンポーネント | 状態 |
|------------|------|
| SQLiteデータベース | 完全なスキーマで初期化済み |
| メールアカウント | 作成・設定済み |
| IMAP同期 | 接続してメッセージを取得中 |
| SMTPアウトボックス | アトミックな送信パイプラインで準備完了 |
| メトリクス | 同期と送信操作を追跡中 |

### 一般的なプロバイダ設定

| プロバイダ | IMAPホスト | IMAPポート | SMTPホスト | SMTPポート | 認証 |
|----------|-----------|----------|-----------|----------|------|
| Gmail | `imap.gmail.com` | 993 | `smtp.gmail.com` | 465 | アプリパスワードまたはOAuth |
| Outlook | `outlook.office365.com` | 993 | `smtp.office365.com` | 587 | OAuth（推奨） |
| Yahoo | `imap.mail.yahoo.com` | 993 | `smtp.mail.yahoo.com` | 465 | アプリパスワード |
| Fastmail | `imap.fastmail.com` | 993 | `smtp.fastmail.com` | 465 | アプリパスワード |

::: warning Gmail
GmailはIMAP/SMTPに**アプリパスワード**（2FA有効時）または**OAuth 2.0**が必要です。通常のパスワードはIMAP/SMTPでは動作しません。セットアップ手順については[OAuthガイド](/ja/email/accounts/#oauth)を参照してください。
:::

### 次のステップ

- [IMAP設定](/ja/email/accounts/#imap) -- 高度なIMAP設定とマルチフォルダ同期
- [SMTP設定](/ja/email/accounts/#smtp) -- アウトボックスパイプライン、リトライロジック、添付ファイル処理
- [OAuth認証](/ja/email/accounts/#oauth) -- GmailとOutlookのOAuthを設定
- [SQLiteストレージ](/ja/email/storage/) -- データベースチューニングと容量計画
