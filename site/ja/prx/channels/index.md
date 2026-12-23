---
title: チャネル概要
description: PRX は 19 のメッセージングプラットフォームに接続します。全チャネルの概要、比較マトリクス、設定パターン、DM ポリシー。
---
# チャネル

チャネルは、PRX を外部世界に接続するメッセージングプラットフォーム統合です。各チャネルは、メッセージの送受信、メディアの処理、入力中インジケーターの管理、ヘルスチェックの実行のための統一インターフェースを実装します。PRX は単一のデーモンプロセスから複数のチャネルを同時に実行できます。

## 対応チャネル

PRX は、コンシューマープラットフォーム、エンタープライズツール、オープンソースプロトコル、開発者インターフェースにまたがる 19 のメッセージングチャネルをサポートしています。

### チャネル比較マトリクス

| チャネル | DM | グループ | メディア | 音声 | E2EE | プラットフォーム | 状態 |
|---------|:--:|:-----:|:-----:|:-----:|:----:|----------|:------:|
| [Telegram](/ja/prx/channels/messaging#telegram) | 可 | 可 | 可 | 不可 | 不可 | クロスプラットフォーム | 安定 |
| [Discord](/ja/prx/channels/messaging#discord) | 可 | 可 | 可 | 不可 | 不可 | クロスプラットフォーム | 安定 |
| [Slack](/ja/prx/channels/messaging#slack) | 可 | 可 | 可 | 不可 | 不可 | クロスプラットフォーム | 安定 |
| [WhatsApp](/ja/prx/channels/messaging#whatsapp) | 可 | 可 | 可 | 不可 | 可 | Cloud API | 安定 |
| [WhatsApp Web](/ja/prx/channels/messaging#whatsapp-web) | 可 | 可 | 可 | 不可 | 可 | マルチデバイス | ベータ |
| [Signal](/ja/prx/channels/messaging#signal) | 可 | 可 | 可 | 不可 | 可 | クロスプラットフォーム | 安定 |
| [iMessage](/ja/prx/channels/messaging#imessage) | 可 | 可 | 可 | 不可 | 可 | macOS のみ | ベータ |
| [Matrix](/ja/prx/channels/enterprise#matrix) | 可 | 可 | 可 | 不可 | 可 | 連合型 | 安定 |
| [Email](/ja/prx/channels/enterprise#email) | 可 | 不可 | 可 | 不可 | 不可 | IMAP/SMTP | 安定 |
| [Lark / 飛書](/ja/prx/channels/enterprise#lark) | 可 | 可 | 可 | 不可 | 不可 | クロスプラットフォーム | 安定 |
| [DingTalk](/ja/prx/channels/enterprise#dingtalk) | 可 | 可 | 可 | 不可 | 不可 | クロスプラットフォーム | 安定 |
| [QQ](/ja/prx/channels/enterprise#qq) | 可 | 可 | 可 | 不可 | 不可 | クロスプラットフォーム | ベータ |
| [Mattermost](/ja/prx/channels/enterprise#mattermost) | 可 | 可 | 可 | 不可 | 不可 | セルフホスト | 安定 |
| [Nextcloud Talk](/ja/prx/channels/enterprise#nextcloud-talk) | 可 | 可 | 可 | 不可 | 不可 | セルフホスト | ベータ |
| [IRC](/ja/prx/channels/enterprise#irc) | 可 | 可 | 不可 | 不可 | 不可 | 連合型 | 安定 |
| [LINQ](/ja/prx/channels/enterprise#linq) | 可 | 可 | 可 | 不可 | 不可 | パートナー API | アルファ |
| [CLI](#cli) | 可 | 不可 | 不可 | 不可 | N/A | ターミナル | 安定 |
| Terminal | 可 | 不可 | 不可 | 不可 | N/A | ターミナル | 安定 |
| Wacli | 可 | 可 | 可 | 不可 | 可 | JSON-RPC | ベータ |

**凡例：**
- **安定** -- 本番環境対応、完全にテスト済み
- **ベータ** -- 機能するが既知の制限あり
- **アルファ** -- 実験的、API が変更される可能性あり

## 共通設定パターン

すべてのチャネルは `~/.openprx/config.toml` の `[channels_config]` セクションで設定します。各チャネルにはプラットフォーム固有の設定を持つ独自のサブセクションがあります。

### 基本構造

```toml
[channels_config]
# 組み込み CLI チャネルを有効化（デフォルト: true）
cli = true

# メッセージごとの処理タイムアウト（秒、デフォルト: 300）
message_timeout_secs = 300

# ── Telegram ──────────────────────────────────────────────
[channels_config.telegram]
bot_token = "123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
allowed_users = ["alice", "bob"]
stream_mode = "edit"            # "edit" | "append" | "none"
mention_only = false

# ── Discord ───────────────────────────────────────────────
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXX"
guild_id = "1234567890"         # オプション: 1 つのサーバーに制限
allowed_users = []              # 空 = すべて許可
listen_to_bots = false
mention_only = false

# ── Slack ─────────────────────────────────────────────────
[channels_config.slack]
bot_token = "xoxb-..."
app_token = "xapp-..."
allowed_users = []
mention_only = true
```

### チャネル固有の設定例

**Lark / 飛書：**

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = []
use_feishu = false              # true = 飛書（中国版）、false = Lark（国際版）
receive_mode = "websocket"      # "websocket" | "webhook"
mention_only = false
```

**Signal：**

```toml
[channels_config.signal]
phone_number = "+1234567890"
signal_cli_path = "/usr/local/bin/signal-cli"
allowed_users = ["+1987654321"]
```

**Matrix（E2EE 付き）：**

```toml
[channels_config.matrix]
homeserver_url = "https://matrix.org"
username = "@prx-bot:matrix.org"
password = "secure-password"
allowed_users = ["@alice:matrix.org"]
```

**Email（IMAP/SMTP）：**

```toml
[channels_config.email]
imap_host = "imap.gmail.com"
imap_port = 993
smtp_host = "smtp.gmail.com"
smtp_port = 587
username = "prx-bot@gmail.com"
password = "app-specific-password"
allowed_from = ["alice@example.com"]
```

**DingTalk：**

```toml
[channels_config.dingtalk]
app_key = "dingxxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
robot_code = "dingxxxxxxxxx"
allowed_users = []
```

## DM ポリシー

PRX は、エージェントにダイレクトメッセージを送信できるユーザーを細かく制御できます。DM ポリシーはチャネルごとに設定し、受信ダイレクトメッセージの処理方法を決定します。

### ポリシータイプ

| ポリシー | 動作 |
|--------|----------|
| `pairing` | 送信者が受け入れられる前にペアリングハンドシェイクが必要。ユーザーは認証のためにチャレンジレスポンスフローを完了する必要がある。将来の機能 -- 現在は `allowlist` にフォールバック。 |
| `allowlist` | **（デフォルト）** チャネルの `allowed_users` 配列にリストされた送信者のみがエージェントとやり取りできる。リストされていない送信者からのメッセージは無視される。 |
| `open` | 任意のユーザーがエージェントにダイレクトメッセージを送信できる。本番環境では注意して使用。 |
| `disabled` | すべてのダイレクトメッセージを無視。PRX がグループ内でのみ応答すべき場合に便利。 |

### 設定

DM ポリシーはチャネル設定のトップレベルで設定します：

```toml
[channels_config]
dm_policy = "allowlist"         # "pairing" | "allowlist" | "open" | "disabled"
```

各チャネルの `allowed_users` 配列がそのチャネルの許可リストになります：

```toml
[channels_config.telegram]
bot_token = "..."
allowed_users = ["alice", "bob"]  # これらのユーザーのみ DM 可能
```

`dm_policy = "open"` の場合、`allowed_users` フィールドは無視され、すべての送信者が受け入れられます。

## グループポリシー

DM ポリシーと同様に、PRX はエージェントが参加するグループ会話も制御します：

| ポリシー | 動作 |
|--------|----------|
| `allowlist` | **（デフォルト）** チャネルのグループ許可リストにリストされたグループのみ監視。 |
| `open` | エージェントが追加されたすべてのグループで応答。 |
| `disabled` | すべてのグループメッセージを無視。 |

```toml
[channels_config]
group_policy = "allowlist"

[channels_config.telegram]
bot_token = "..."
# グループの許可リストはチャネルごとに設定
```

## メンション限定モード

ほとんどのチャネルは `mention_only` フラグをサポートしています。有効にすると、エージェントは明示的にメンションされたメッセージ（@メンション、リプライ、プラットフォーム固有のトリガー）にのみ応答します。グループチャットで全メッセージに応答するのを避けるのに便利です。

```toml
[channels_config.discord]
bot_token = "..."
mention_only = true   # @メンション時のみ応答
```

## ストリームモード

一部のチャネルはリアルタイムでの LLM レスポンスストリーミングをサポートしています。`stream_mode` 設定はストリーミング出力の表示方法を制御します：

| モード | 動作 |
|------|----------|
| `edit` | トークンが到着するたびに同じメッセージを編集（Telegram、Discord） |
| `append` | メッセージに新しいテキストを追加 |
| `none` | 完全なレスポンスを待ってから送信 |

```toml
[channels_config.telegram]
bot_token = "..."
stream_mode = "edit"
draft_update_interval_ms = 1000   # ドラフト更新の頻度（ms）
```

## 新しいチャネルの追加

PRX チャネルは `Channel` トレイトに基づいています。新しいチャネルを接続するには：

1. `prx.toml` にチャネル設定を追加
2. デーモンを再起動: `prx daemon`

あるいは、対話型チャネルウィザードを使用：

```bash
prx channel add telegram
```

アクティブなチャネルの一覧：

```bash
prx channel list
```

チャネル接続の問題を診断：

```bash
prx channel doctor
```

## チャネルアーキテクチャ

内部的には、各チャネルは：

1. プラットフォームからの受信メッセージを**リッスン**（ポーリング、Webhook、WebSocket 経由）
2. DM/グループポリシーと許可リストに基づいてメッセージを**フィルタ**
3. 受け入れたメッセージを処理のためにエージェントループに**ルーティング**
4. プラットフォームの API を通じてエージェントの応答を**送信**
5. ヘルスステータスを**レポート**し、指数バックオフで自動再接続

すべてのチャネルはデーモンプロセス内で並行して実行され、エージェントランタイム、メモリ、ツールサブシステムを共有します。

## 次のステップ

チャネルを選択して、固有のセットアップについて学びましょう：

- [Telegram](/ja/prx/channels/messaging#telegram) -- Bot API 統合
- [Discord](/ja/prx/channels/messaging#discord) -- スラッシュコマンド付きボット
- [Slack](/ja/prx/channels/messaging#slack) -- Socket Mode 対応 Slack アプリ
- [WhatsApp](/ja/prx/channels/messaging#whatsapp) -- Cloud API 統合
- [Signal](/ja/prx/channels/messaging#signal) -- Signal CLI ブリッジ
- [Matrix](/ja/prx/channels/enterprise#matrix) -- E2EE 対応の連合型チャット
- [Lark / 飛書](/ja/prx/channels/enterprise#lark) -- エンタープライズメッセージング
- [Email](/ja/prx/channels/enterprise#email) -- IMAP/SMTP 統合

---

## CLI {#cli}

> ターミナルから stdin/stdout を使用して PRX を直接操作し、外部サービスに依存することなく対話的な会話を行います。

### 前提条件

- PRX がインストール済みで、少なくとも 1 つの LLM プロバイダーが設定済み
- stdin/stdout をサポートするターミナル

### クイックセットアップ

#### 1. 設定

CLI チャネルはデフォルトで有効です。追加の設定は不要です。

```toml
[channels_config]
cli = true  # default, can be omitted
```

#### 2. 起動

```bash
prx
```

PRX が対話モードで起動し、stdin から入力を読み取り、stdout にレスポンスを出力します。

#### 3. 使い方

メッセージを入力して Enter を押します。特殊コマンド:

```
> Hello, how are you?
[PRX responds...]

> /quit    # セッションを終了
> /exit    # セッションを終了（別名）
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `cli` | `bool` | `true` | CLI 対話チャネルの有効/無効を切り替え |

### 機能

- **ゼロ依存** -- LLM プロバイダー以外に外部アカウント、トークン、API は不要
- **常時利用可能** -- デフォルトで有効。インストール後すぐに動作
- **stdin/stdout インターフェース** -- 標準 Unix I/O でスクリプトやパイプに簡単に統合可能
- **空行フィルタリング** -- 空行はサイレントに無視
- **グレースフル終了** -- `/quit` または `/exit` でセッションをクリーンに終了
- **全ツールアクセス** -- 設定済みのすべてのツール（シェル、ファイル、ブラウザ、メモリなど）が利用可能

### 制限事項

- シングルユーザー、シングルセッションのみ
- セッション間で会話履歴は保持されない（グローバルでセッション永続化が有効な場合を除く）
- メディアやファイル添付のサポートなし（テキストのみの入力）
- ストリーミング/プログレッシブ出力なし（レスポンスは生成完了後に一括出力）
- 明示的に設定しない限り、同一プロセス内で他のチャネルと同時実行不可

### トラブルシューティング

#### PRX が CLI モードで起動しない
- `[channels_config]` で `cli = true` であることを確認（省略時はデフォルトで `true`）
- 他のチャネルが設定されている場合、PRX がそちらを優先する可能性あり。起動ログを確認
- 少なくとも 1 つの LLM プロバイダーが設定済みであることを確認

#### 入力が処理されない
- PRX が実行中のターミナルで入力していることを確認（バックグラウンドプロセスではないこと）
- 空行は無視される。空でないメッセージを入力
- stdin が接続されていることを確認（`/dev/null` からリダイレクトされていないこと）

#### CLI でパイプを使用する方法
- PRX は stdin から 1 行ずつ読み取るため、入力をパイプできる:
  ```bash
  echo "What is 2 + 2?" | prx
  ```
- スクリプトでマルチターン会話を行う場合は、FIFO または `expect` ベースのアプローチを使用
