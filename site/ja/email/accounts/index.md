---
title: アカウント管理
description: "Emailでメールアカウントを作成、設定、管理します。独立したIMAP/SMTP設定を持つマルチアカウントセットアップをサポートします。"
---
# アカウント管理

Emailは複数のメールアカウントをサポートします。各アカウントは独自のIMAPとSMTP設定、認証情報、フィーチャーフラグを持ちます。アカウントはSQLiteデータベースに保存され、一意の`account_id`で識別されます。

## アカウントの作成

`EmailRepository`を使用して新しいアカウントを作成します：

```rust
use prx_email::db::{EmailRepository, NewAccount};

let account_id = repo.create_account(&NewAccount {
    email: "alice@example.com".to_string(),
    display_name: Some("Alice".to_string()),
    now_ts: current_timestamp(),
})?;
```

### アカウントフィールド

| フィールド | タイプ | 説明 |
|---------|------|------|
| `id` | `i64` | 自動生成の主キー |
| `email` | `String` | メールアドレス（IMAP/SMTPユーザーとして使用） |
| `display_name` | `Option<String>` | アカウントの人間が読める名前 |
| `created_at` | `i64` | 作成のUnixタイムスタンプ |
| `updated_at` | `i64` | 最終更新のUnixタイムスタンプ |

## アカウントの取得

```rust
let account = repo.get_account(account_id)?;
if let Some(acct) = account {
    println!("Email: {}", acct.email);
    println!("Name: {}", acct.display_name.unwrap_or_default());
}
```

## マルチアカウントセットアップ

各アカウントは独立して動作します：

- **IMAP接続** -- 別のサーバー、ポート、認証情報
- **SMTP接続** -- 別のサーバー、ポート、認証情報
- **フォルダ** -- アカウントごとの同期フォルダリスト
- **同期状態** -- アカウント/フォルダのペアごとのカーソル追跡
- **フィーチャーフラグ** -- 独立したフィーチャー有効化
- **アウトボックス** -- メッセージごとの追跡を持つ別の送信キュー

```rust
// Account 1: Gmail with OAuth
let gmail_id = repo.create_account(&NewAccount {
    email: "alice@gmail.com".to_string(),
    display_name: Some("Alice (Gmail)".to_string()),
    now_ts: now,
})?;

// Account 2: Work email with password
let work_id = repo.create_account(&NewAccount {
    email: "alice@company.com".to_string(),
    display_name: Some("Alice (Work)".to_string()),
    now_ts: now,
})?;
```

## フィーチャーフラグ

Emailはアカウントごとに有効な機能を制御するためにフィーチャーフラグを使用します。これにより新機能の段階的なロールアウトをサポートします。

### 利用可能なフィーチャーフラグ

| フラグ | 説明 |
|-------|------|
| `inbox_read` | メッセージの一覧表示と読み取りを許可 |
| `inbox_search` | メッセージの検索を許可 |
| `email_send` | 新しいメールの送信を許可 |
| `email_reply` | メールへの返信を許可 |
| `outbox_retry` | 失敗したアウトボックスメッセージのリトライを許可 |

### フィーチャーフラグの管理

```rust
// Enable a feature for a specific account
plugin.set_account_feature(account_id, "email_send", true, now)?;

// Disable a feature
plugin.set_account_feature(account_id, "email_send", false, now)?;

// Set the global default for all accounts
plugin.set_feature_default("inbox_read", true, now)?;

// Check if a feature is enabled
let enabled = plugin.is_feature_enabled(account_id, "email_send")?;
```

### パーセンテージベースのロールアウト

アカウントの一定割合にフィーチャーをロールアウトします：

```rust
// Enable email_send for 50% of accounts
let enabled = plugin.apply_percentage_rollout(
    account_id,
    "email_send",
    50,  // percentage
    now,
)?;
println!("Feature enabled for this account: {}", enabled);
```

ロールアウトは`account_id % 100`を使用してアカウントをバケットに決定論的に割り当て、再起動時でも一貫した動作を保証します。

## フォルダ管理

フォルダはIMAP同期中に自動的に作成されますが、手動で作成することもできます：

```rust
use prx_email::db::NewFolder;

let folder_id = repo.create_folder(&NewFolder {
    account_id,
    name: "INBOX".to_string(),
    path: "INBOX".to_string(),
    now_ts: now,
})?;
```

### フォルダの一覧表示

```rust
let folders = repo.list_folders(account_id)?;
for folder in &folders {
    println!("{}: {} ({})", folder.id, folder.name, folder.path);
}
```

## 次のステップ

- [IMAP設定](#imap) -- IMAPサーバー接続を設定
- [SMTP設定](#smtp) -- SMTP送信パイプラインを設定
- [OAuth認証](#oauth) -- GmailとOutlookのOAuthを設定

---

## IMAP設定 {#imap}

Emailは`rustls`ライブラリを使用してTLS経由でIMAPサーバーに接続します。パスワード認証とGmailおよびOutlook用のXOAUTH2をサポートします。受信トレイ同期はUIDベースで増分的に行われ、カーソルはSQLiteデータベースに永続化されます。

### 基本的なIMAP設定

```rust
use prx_email::plugin::{ImapConfig, AuthConfig};

let imap = ImapConfig {
    host: "imap.example.com".to_string(),
    port: 993,
    user: "you@example.com".to_string(),
    auth: AuthConfig {
        password: Some("your-app-password".to_string()),
        oauth_token: None,
    },
};
```

#### 設定フィールド

| フィールド | タイプ | 必須 | 説明 |
|---------|------|------|------|
| `host` | `String` | はい | IMAPサーバーホスト名（空であってはならない） |
| `port` | `u16` | はい | IMAPサーバーポート（TLSは通常993） |
| `user` | `String` | はい | IMAPユーザー名（通常はメールアドレス） |
| `auth.password` | `Option<String>` | いずれか | IMAP LOGINのアプリパスワード |
| `auth.oauth_token` | `Option<String>` | いずれか | XOAUTH2のOAuthアクセストークン |

::: warning 認証
`password`または`oauth_token`のいずれか一方のみを設定する必要があります。両方または両方なしの場合は検証エラーになります。
:::

### 一般的なプロバイダ設定

| プロバイダ | ホスト | ポート | 認証方式 |
|----------|------|------|--------|
| Gmail | `imap.gmail.com` | 993 | アプリパスワードまたはXOAUTH2 |
| Outlook / Office 365 | `outlook.office365.com` | 993 | XOAUTH2（推奨） |
| Yahoo | `imap.mail.yahoo.com` | 993 | アプリパスワード |
| Fastmail | `imap.fastmail.com` | 993 | アプリパスワード |
| ProtonMail Bridge | `127.0.0.1` | 1143 | Bridgeパスワード |

### 受信トレイの同期

`sync`メソッドはIMAPサーバーに接続し、フォルダを選択し、UIDで新しいメッセージを取得し、SQLiteに保存します：

```rust
use prx_email::plugin::SyncRequest;

plugin.sync(SyncRequest {
    account_id: 1,
    folder: Some("INBOX".to_string()),
    cursor: None,        // Resume from last saved cursor
    now_ts: now,
    max_messages: 100,   // Fetch at most 100 messages per sync
})?;
```

#### 同期フロー

```mermaid
sequenceDiagram
    participant Plugin as EmailPlugin
    participant DB as SQLite
    participant IMAP as IMAP Server

    Plugin->>DB: Load sync cursor for account/folder
    Plugin->>IMAP: TLS Connect + Login/XOAUTH2
    Plugin->>IMAP: SELECT folder
    Plugin->>IMAP: UID SEARCH (from cursor+1)
    IMAP-->>Plugin: UID list
    loop Each UID
        Plugin->>IMAP: UID FETCH (RFC822)
        IMAP-->>Plugin: Raw message
        Plugin->>Plugin: Parse MIME (headers, body, attachments)
        Plugin->>DB: UPSERT message
    end
    Plugin->>DB: Update sync cursor
    Plugin->>IMAP: LOGOUT
```

#### 増分同期

EmailはUIDベースのカーソルを使用してメッセージの再取得を防ぎます。各同期後：

1. 見た最高のUIDがカーソルとして保存されます
2. 次の同期は`cursor + 1`から始まります
3. 既存の`(account_id, message_id)`ペアを持つメッセージは更新されます（UPSERT）

カーソルは複合キー`(account_id, folder_id)`を持つ`sync_state`テーブルに保存されます。

### マルチフォルダ同期

同じアカウントの複数のフォルダを同期します：

```rust
for folder in &["INBOX", "Sent", "Drafts", "Archive"] {
    plugin.sync(SyncRequest {
        account_id,
        folder: Some(folder.to_string()),
        cursor: None,
        now_ts: now,
        max_messages: 100,
    })?;
}
```

### 同期スケジューラ

定期的な同期には組み込みの同期ランナーを使用します：

```rust
use prx_email::plugin::{SyncJob, SyncRunnerConfig};

let jobs = vec![
    SyncJob { account_id: 1, folder: "INBOX".into(), max_messages: 100 },
    SyncJob { account_id: 1, folder: "Sent".into(), max_messages: 50 },
    SyncJob { account_id: 2, folder: "INBOX".into(), max_messages: 100 },
];

let config = SyncRunnerConfig {
    max_concurrency: 4,         // Max jobs per runner tick
    base_backoff_seconds: 10,   // Initial backoff on failure
    max_backoff_seconds: 300,   // Maximum backoff (5 minutes)
};

let report = plugin.run_sync_runner(&jobs, now, &config);
println!(
    "Run {}: attempted={}, succeeded={}, failed={}",
    report.run_id, report.attempted, report.succeeded, report.failed
);
```

#### スケジューラの動作

- **並行性キャップ**: ティックごとに最大`max_concurrency`ジョブが実行される
- **失敗バックオフ**: `base * 2^failures`の計算式で指数バックオフ、`max_backoff_seconds`でキャップ
- **期限確認**: バックオフウィンドウが経過していない場合はジョブがスキップされる
- **状態追跡**: `account::folder`キーごとに`(next_allowed_at, failure_count)`を追跡

### メッセージパース

受信メッセージは`mail-parser`クレートを使用して以下の抽出を行います：

| フィールド | ソース | 備考 |
|---------|------|------|
| `message_id` | `Message-ID`ヘッダー | 生バイトのSHA-256にフォールバック |
| `subject` | `Subject`ヘッダー | |
| `sender` | `From`ヘッダーの最初のアドレス | |
| `recipients` | `To`ヘッダーのすべてのアドレス | カンマ区切り |
| `body_text` | 最初の`text/plain`パート | |
| `body_html` | 最初の`text/html`パート | フォールバック: 生セクション抽出 |
| `snippet` | body_textまたはbody_htmlの最初の120文字 | |
| `references_header` | `References`ヘッダー | スレッドのため |
| `attachments` | MIME添付ファイルパート | JSONシリアライズされたメタデータ |

### TLS

すべてのIMAP接続は`webpki-roots`証明書バンドルを持つ`rustls`経由でTLSを使用します。TLSを無効にするオプションやSTARTTLSを使用するオプションはありません。接続は常に最初から暗号化されます。

### 次のステップ

- [SMTP設定](#smtp) -- メール送信の設定
- [OAuth認証](#oauth) -- GmailとOutlookのXOAUTH2を設定
- [SQLiteストレージ](/ja/email/storage/) -- データベーススキーマを理解する

---

## SMTP設定 {#smtp}

Emailは`rustls` TLSを持つ`lettre`クレートを通じてSMTP経由でメールを送信します。アウトボックスパイプラインは重複送信を防ぐアトミックなクレーム・送信・ファイナライズワークフローを使用し、指数バックオフリトライと決定論的なMessage-IDべき等性キーを提供します。

### 基本的なSMTP設定

```rust
use prx_email::plugin::{SmtpConfig, AuthConfig};

let smtp = SmtpConfig {
    host: "smtp.example.com".to_string(),
    port: 465,
    user: "you@example.com".to_string(),
    auth: AuthConfig {
        password: Some("your-app-password".to_string()),
        oauth_token: None,
    },
};
```

#### 設定フィールド

| フィールド | タイプ | 必須 | 説明 |
|---------|------|------|------|
| `host` | `String` | はい | SMTPサーバーホスト名（空であってはならない） |
| `port` | `u16` | はい | SMTPサーバーポート（暗黙的TLSは465、STARTTLSは587） |
| `user` | `String` | はい | SMTPユーザー名（通常はメールアドレス） |
| `auth.password` | `Option<String>` | いずれか | SMTP AUTH PLAIN/LOGINのパスワード |
| `auth.oauth_token` | `Option<String>` | いずれか | XOAUTH2のOAuthアクセストークン |

### 一般的なプロバイダ設定

| プロバイダ | ホスト | ポート | 認証方式 |
|----------|------|------|--------|
| Gmail | `smtp.gmail.com` | 465 | アプリパスワードまたはXOAUTH2 |
| Outlook / Office 365 | `smtp.office365.com` | 587 | XOAUTH2 |
| Yahoo | `smtp.mail.yahoo.com` | 465 | アプリパスワード |
| Fastmail | `smtp.fastmail.com` | 465 | アプリパスワード |

### メールの送信

#### 基本的な送信

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Hello".to_string(),
    body_text: "Message body here.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

#### メッセージへの返信

```rust
use prx_email::plugin::ReplyEmailRequest;

let response = plugin.reply(ReplyEmailRequest {
    account_id: 1,
    in_reply_to_message_id: "<original-msg-id@example.com>".to_string(),
    body_text: "Thanks for your message!".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

返信は自動的に：
- `In-Reply-To`ヘッダーを設定する
- 親メッセージから`References`チェーンをビルドする
- 受信者を親メッセージの送信者から派生させる
- 件名に`Re:`のプレフィックスを付ける

### アウトボックスパイプライン

アウトボックスパイプラインはアトミックな状態マシンを通じて信頼性の高いメール配信を保証します：

```mermaid
stateDiagram-v2
    [*] --> pending: send() / reply()
    pending --> sending: claim (atomic)
    sending --> sent: finalize (success)
    sending --> failed: finalize (error)
    failed --> sending: retry (claim)
    failed --> sending: retry_outbox()
    pending --> sending: retry_outbox()
```

#### 状態マシンのルール

| 遷移 | 条件 | ガード |
|------|------|------|
| `pending` -> `sending` | `claim_outbox_for_send()` | `status IN ('pending','failed') AND next_attempt_at <= now` |
| `sending` -> `sent` | プロバイダが受け入れた | `update_outbox_status_if_current(status='sending')` |
| `sending` -> `failed` | プロバイダが拒否またはネットワークエラー | `update_outbox_status_if_current(status='sending')` |
| `failed` -> `sending` | `retry_outbox()` | `status IN ('pending','failed') AND next_attempt_at <= now` |

#### べき等性

各アウトボックスメッセージは決定論的なMessage-IDを取得します：

```
<outbox-{id}-{retries}@email.local>
```

これによりリトライが元の送信と区別でき、Message-IDで重複排除するプロバイダが各リトライを受け入れます。

#### リトライバックオフ

失敗した送信は指数バックオフを使用します：

```
next_attempt_at = now + base_backoff * 2^retries
```

ベースバックオフ5秒の場合：

| リトライ | バックオフ |
|--------|---------|
| 1 | 10秒 |
| 2 | 20秒 |
| 3 | 40秒 |
| 4 | 80秒 |
| 5 | 160秒 |
| 6 | 320秒 |
| 7 | 640秒 |
| 10 | 5,120秒（約85分） |

#### 手動リトライ

```rust
use prx_email::plugin::RetryOutboxRequest;

let response = plugin.retry_outbox(RetryOutboxRequest {
    outbox_id: 42,
    now_ts: now,
    failure_mode: None,
});
```

以下の場合にリトライは拒否されます：
- アウトボックスのステータスが`sent`または`sending`（リトライ不可）
- `next_attempt_at`にまだ達していない場合（`retry_not_due`）

### 添付ファイル

#### 添付ファイルで送信する

```rust
use prx_email::plugin::{SendEmailRequest, AttachmentInput};

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Report attached".to_string(),
    body_text: "Please find the report attached.".to_string(),
    now_ts: now,
    attachment: Some(AttachmentInput {
        filename: "report.pdf".to_string(),
        content_type: "application/pdf".to_string(),
        base64: Some(base64_encoded_content),
        path: None,
    }),
    failure_mode: None,
});
```

#### 添付ファイルポリシー

`AttachmentPolicy`はサイズとMIMEタイプの制限を適用します：

```rust
use prx_email::plugin::AttachmentPolicy;

let policy = AttachmentPolicy {
    max_size_bytes: 25 * 1024 * 1024,  // 25 MiB
    allowed_content_types: [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "text/plain",
        "application/zip",
    ].into_iter().map(String::from).collect(),
};
```

| ルール | 動作 |
|-------|------|
| サイズが`max_size_bytes`を超える | `attachment exceeds size limit`で拒否 |
| MIMEタイプが`allowed_content_types`にない | `attachment content type is not allowed`で拒否 |
| `attachment_store`なしのパスベース添付 | `attachment store not configured`で拒否 |
| パスがストレージルートを逸脱する（`../`トラバーサル） | `attachment path escapes storage root`で拒否 |

#### パスベース添付ファイル

ディスクに保存された添付ファイルには、添付ファイルストアを設定します：

```rust
use prx_email::plugin::AttachmentStoreConfig;

let store = AttachmentStoreConfig {
    enabled: true,
    dir: "/var/lib/email/attachments".to_string(),
};
```

パス解決にはディレクトリトラバーサルガードが含まれています。設定されたストレージルート外で解決されるパス（シンボリックリンクベースのエスケープを含む）はすべて拒否されます。

### APIレスポンス形式

すべての送信操作は`ApiResponse<SendResult>`を返します：

```rust
pub struct SendResult {
    pub outbox_id: i64,
    pub status: String,          // "sent" or "failed"
    pub retries: i64,
    pub provider_message_id: Option<String>,
    pub next_attempt_at: i64,
}
```

### 次のステップ

- [OAuth認証](#oauth) -- 必要なプロバイダのXOAUTH2を設定
- [設定リファレンス](/ja/email/configuration/) -- すべての設定と環境変数
- [トラブルシューティング](/ja/email/troubleshooting/) -- 一般的なSMTPの問題と解決策

---

## OAuth認証 {#oauth}

EmailはIMAPとSMTPの両方でXOAUTH2メカニズムを通じてOAuth 2.0認証をサポートします。これはOutlook/Office 365に必須で、Gmailに推奨されます。プラグインはトークン期限切れ追跡、プラガブルなリフレッシュプロバイダ、環境ベースのホットリロードを提供します。

### XOAUTH2の動作方法

XOAUTH2は従来のパスワード認証をOAuthアクセストークンに置き換えます。クライアントはIMAP AUTHENTICATEまたはSMTP AUTH中に特別なフォーマットの文字列を送信します：

```
user=<email>\x01auth=Bearer <access_token>\x01\x01
```

`auth.oauth_token`が設定されている場合、Emailはこれを自動的に処理します。

### Gmail OAuthセットアップ

#### 1. Google Cloudの認証情報を作成する

1. [Google Cloud Console](https://console.cloud.google.com/)にアクセスする
2. プロジェクトを作成するか既存のものを選択する
3. Gmail APIを有効にする
4. OAuth 2.0認証情報を作成する（デスクトップアプリケーションタイプ）
5. **クライアントID**と**クライアントシークレット**をメモする

#### 2. アクセストークンを取得する

GoogleのOAuthプレイグラウンドまたは独自のOAuthフローを使用して、以下のスコープでアクセストークンを取得します：

- `https://mail.google.com/`（完全なIMAP/SMTPアクセス）

#### 3. Emailを設定する

```rust
use prx_email::plugin::{AuthConfig, ImapConfig, SmtpConfig};

let auth = AuthConfig {
    password: None,
    oauth_token: Some("ya29.your-access-token-here".to_string()),
};

let imap = ImapConfig {
    host: "imap.gmail.com".to_string(),
    port: 993,
    user: "you@gmail.com".to_string(),
    auth: auth.clone(),
};

let smtp = SmtpConfig {
    host: "smtp.gmail.com".to_string(),
    port: 465,
    user: "you@gmail.com".to_string(),
    auth,
};
```

### Outlook OAuthセットアップ

EmailにはOutlook/Office 365 OAuthのブートストラップスクリプトが含まれており、認証コードフロー全体を処理します。

#### 1. Azureアプリを登録する

1. [Azureポータルのアプリ登録](https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)にアクセスする
2. 新しいアプリケーションを登録する
3. リダイレクトURIを設定する（例：`http://localhost:53682/callback`）
4. **アプリケーション（クライアント）ID**と**ディレクトリ（テナント）ID**をメモする
5. APIアクセス許可で以下を追加する：
   - `offline_access`
   - `https://outlook.office.com/IMAP.AccessAsUser.All`
   - `https://outlook.office.com/SMTP.Send`

#### 2. ブートストラップスクリプトを実行する

```bash
cd /path/to/prx_email
chmod +x scripts/outlook_oauth_bootstrap.sh

CLIENT_ID='your-azure-client-id' \
TENANT='your-tenant-id-or-common' \
REDIRECT_URI='http://localhost:53682/callback' \
./scripts/outlook_oauth_bootstrap.sh
```

スクリプトは以下を実行します：
1. 認証URLを印刷します -- ブラウザで開く
2. コールバックURLまたは認証コードの貼り付けを待機する
3. コードをアクセストークンとリフレッシュトークンに交換する
4. `chmod 600`で`./outlook_oauth.local.env`にトークンを保存する

#### スクリプトオプション

| フラグ | 説明 |
|-------|------|
| `--output <file>` | カスタム出力パス（デフォルト：`./outlook_oauth.local.env`） |
| `--dry-run` | 認証URLを印刷して終了 |
| `-h`、`--help` | 使用情報を表示 |

#### 環境変数

| 変数 | 必須 | 説明 |
|-----|------|------|
| `CLIENT_ID` | はい | Azureアプリケーションクライアント ID |
| `TENANT` | はい | テナントID、または`common`/`organizations`/`consumers` |
| `REDIRECT_URI` | はい | Azureアプリに登録されたリダイレクトURI |
| `SCOPE` | いいえ | カスタムスコープ（デフォルト：IMAP + SMTP + offline_access） |

::: warning セキュリティ
生成されたトークンファイルはコミットしないでください。`.gitignore`に`*.local.env`を追加してください。
:::

#### 3. トークンを読み込む

ブートストラップスクリプトがトークンを生成した後、envファイルをsourceしてEmailを設定します：

```bash
source ./outlook_oauth.local.env
```

```rust
let auth = AuthConfig {
    password: None,
    oauth_token: Some(std::env::var("OUTLOOK_ACCESS_TOKEN")?),
};
```

### トークンライフサイクル管理

#### 期限切れ追跡

EmailはプロトコルごとにOAuthトークンの期限切れタイムスタンプを追跡します（IMAP/SMTP）：

```rust
// Set expiry via environment
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800000000");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800000000");
```

各操作の前に、プラグインはトークンが60秒以内に期限切れになるかどうかを確認します。期限切れになる場合はリフレッシュが試みられます。

#### プラガブルなリフレッシュプロバイダ

自動トークンリフレッシュを処理するために`OAuthRefreshProvider`トレイトを実装します：

```rust
use prx_email::plugin::{
    OAuthRefreshProvider, RefreshedOAuthToken, ApiError, ErrorCode,
};

struct MyRefreshProvider {
    client_id: String,
    client_secret: String,
    refresh_token: String,
}

impl OAuthRefreshProvider for MyRefreshProvider {
    fn refresh_token(
        &self,
        protocol: &str,
        user: &str,
        current_token: &str,
    ) -> Result<RefreshedOAuthToken, ApiError> {
        // Call your OAuth provider's token endpoint
        // Return the new access token and optional expiry
        Ok(RefreshedOAuthToken {
            token: "new-access-token".to_string(),
            expires_at: Some(now + 3600),
        })
    }
}
```

プラグイン作成時にプロバイダをアタッチします：

```rust
let plugin = EmailPlugin::new_with_config(repo, config)
    .with_refresh_provider(Box::new(MyRefreshProvider {
        client_id: "...".to_string(),
        client_secret: "...".to_string(),
        refresh_token: "...".to_string(),
    }));
```

#### 環境からのホットリロード

再起動なしにランタイムでOAuthトークンをリロードします：

```rust
// Set new tokens in environment
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_TOKEN", "new-imap-token");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_TOKEN", "new-smtp-token");
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800003600");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800003600");

// Trigger reload
plugin.reload_auth_from_env("PRX_EMAIL");
```

`reload_auth_from_env`メソッドは指定されたプレフィックスの環境変数を読み取り、IMAPとSMTPのOAuthトークンと期限切れタイムスタンプを更新します。OAuthトークンが読み込まれると、2つの認証のうち1つという不変条件を維持するために対応するパスワードがクリアされます。

#### 完全な設定リロード

完全なトランスポート再設定のために：

```rust
plugin.reload_config(new_transport_config)?;
```

これは新しい設定を検証し、トランスポート設定全体をアトミックに置き換えます。

### OAuth環境変数

| 変数 | 説明 |
|-----|------|
| `{PREFIX}_IMAP_OAUTH_TOKEN` | IMAPのOAuthアクセストークン |
| `{PREFIX}_SMTP_OAUTH_TOKEN` | SMTPのOAuthアクセストークン |
| `{PREFIX}_IMAP_OAUTH_EXPIRES_AT` | IMAPトークンの期限切れ（Unix秒） |
| `{PREFIX}_SMTP_OAUTH_EXPIRES_AT` | SMTPトークンの期限切れ（Unix秒） |

プレフィックスは`reload_auth_from_env()`に渡されます。デフォルトのEmail設定では`PRX_EMAIL`をプレフィックスとして使用します。

### セキュリティのベストプラクティス

1. **トークンをログに記録しない。** Emailはデバッグメッセージをサニタイズし、認証関連のコンテンツを削除します。
2. **リフレッシュトークンを使用する。** アクセストークンは期限切れになります。プロダクション使用では常にリフレッシュプロバイダを実装してください。
3. **トークンを安全に保管する。** ファイルのアクセス許可（`chmod 600`）を使用し、トークンファイルをバージョン管理にコミットしないでください。
4. **トークンを定期的にローテーションする。** 自動リフレッシュがある場合でも、トークンがローテーションされていることを定期的に確認してください。

### 次のステップ

- [アカウント管理](/ja/email/accounts/) -- アカウントとフィーチャーフラグを管理
- [設定リファレンス](/ja/email/configuration/) -- すべての環境変数と設定
- [トラブルシューティング](/ja/email/troubleshooting/) -- OAuthに関するエラーの解決
