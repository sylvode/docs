---
title: メッセージングアプリ
---

# メッセージングアプリ

---

## Telegram {#telegram}

> 公式 Bot API を使用して PRX を Telegram に接続します。DM、グループ、ストリーミングレスポンス、メディア添付に対応。

### 前提条件

- Telegram アカウント
- [@BotFather](https://t.me/BotFather) から取得したボットトークン
- 許可するユーザーの Telegram ユーザー ID またはユーザー名

### クイックセットアップ

#### 1. ボットの作成

1. Telegram を開き、[@BotFather](https://t.me/BotFather) にメッセージを送信
2. `/newbot` を送信し、プロンプトに従ってボットに名前を付ける
3. ボットトークンをコピー（形式: `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11`）

#### 2. 設定

PRX 設定ファイルに以下を追加：

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
allowed_users = ["123456789", "your_username"]
```

`allowed_users` を空のままにすると、PRX は**ペアリングモード**に入り、ワンタイムバインドコードを生成します。Telegram アカウントから `/bind <code>` を送信してペアリングします。

#### 3. 検証

```bash
prx channel doctor telegram
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `bot_token` | `String` | *必須* | @BotFather からの Telegram Bot API トークン |
| `allowed_users` | `[String]` | `[]` | Telegram ユーザー ID またはユーザー名。空 = ペアリングモード。`"*"` = すべて許可 |
| `stream_mode` | `String` | `"none"` | ストリーミングモード: `"none"`, `"edit"`, `"typing"`。edit モードはレスポンスメッセージを段階的に更新 |
| `draft_update_interval_ms` | `u64` | `500` | レート制限回避のためのドラフトメッセージ編集の最小間隔（ms） |
| `interrupt_on_new_message` | `bool` | `false` | true の場合、同じ送信者からの新しいメッセージで処理中のリクエストをキャンセル |
| `mention_only` | `bool` | `false` | true の場合、グループでは @メンションにのみ応答。DM は常に処理 |
| `ack_reactions` | `bool` | *継承* | グローバル `ack_reactions` 設定のオーバーライド。未設定の場合は `[channels_config].ack_reactions` にフォールバック |

### 機能

- **ダイレクトメッセージとグループチャット** -- DM とグループ会話に応答
- **ストリーミングレスポンス** -- 段階的なメッセージ編集で生成中のレスポンスを表示
- **ペアリングモード** -- 許可ユーザーが未設定の場合のセキュアなワンタイムコードバインディング
- **メディア添付** -- ドキュメント、写真、キャプションを処理
- **長文メッセージ分割** -- Telegram の 4096 文字制限を超えるレスポンスを単語境界で自動分割
- **確認リアクション** -- 受信確認のために受信メッセージにリアクション
- **音声文字起こし** -- STT 設定時にボイスメッセージを文字起こし

### 制限事項

- Telegram はテキストメッセージを 4,096 文字に制限（PRX は長いメッセージを自動分割）
- Bot API ポーリングは Webhook モードと比較してわずかなレイテンシあり
- ボットは会話を開始できない；ユーザーが先にボットにメッセージを送信する必要がある
- Bot API 経由のファイルアップロードは 50 MB に制限

### トラブルシューティング

#### ボットがメッセージに応答しない
- `prx channel doctor telegram` でボットトークンが正しいか確認
- 送信者のユーザー ID またはユーザー名が `allowed_users` に含まれているか確認
- `allowed_users` が空の場合、まず `/bind <code>` でペアリング

#### ストリーミング時のレート制限エラー
- `draft_update_interval_ms` を増加（例: `1000` 以上に）
- Telegram はチャットごとにメッセージ編集のレート制限を適用

#### ボットが DM では応答するがグループでは応答しない
- `mention_only` が `false` に設定されていることを確認するか、ボットを @メンション
- BotFather で「Group Privacy」モードを無効にして、ボットがすべてのグループメッセージを参照できるように設定

---

## Discord {#discord}

> ボットアプリケーションと Gateway WebSocket を使用して PRX を Discord に接続し、サーバーと DM でのリアルタイムメッセージングを実現します。

### 前提条件

- Discord アカウント
- [Developer Portal](https://discord.com/developers/applications) でボットユーザーを作成した Discord アプリケーション
- 適切なパーミッションでサーバーに招待されたボット

### クイックセットアップ

#### 1. ボットアプリケーションの作成

1. [Discord Developer Portal](https://discord.com/developers/applications) にアクセス
2. 「New Application」をクリックして名前を付ける
3. 「Bot」セクションに移動して「Add Bot」をクリック
4. ボットトークンをコピー
5. 「Privileged Gateway Intents」で **Message Content Intent** を有効化

#### 2. ボットの招待

「OAuth2 > URL Generator」で招待 URL を生成：
- スコープ: `bot`
- パーミッション: `Send Messages`, `Read Message History`, `Add Reactions`, `Attach Files`

#### 3. 設定

```toml
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXXXXXXXXXXXXXXXXXXXX"
allowed_users = ["123456789012345678"]
```

#### 4. 検証

```bash
prx channel doctor discord
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `bot_token` | `String` | *必須* | Developer Portal からの Discord ボットトークン |
| `guild_id` | `String` | `null` | ボットを単一のギルド（サーバー）に制限するオプションの ID |
| `allowed_users` | `[String]` | `[]` | Discord ユーザー ID。空 = すべて拒否。`"*"` = すべて許可 |
| `listen_to_bots` | `bool` | `false` | true の場合、他のボットからのメッセージを処理（自身のメッセージは常に無視） |
| `mention_only` | `bool` | `false` | true の場合、ボットを @メンションしたメッセージにのみ応答 |

### 機能

- **Gateway WebSocket** -- Discord の Gateway API によるリアルタイムメッセージ配信
- **サーバーと DM サポート** -- ギルドチャネルとダイレクトメッセージで応答
- **テキスト添付処理** -- `text/*` 添付ファイルを自動取得しインライン化
- **ギルド制限** -- `guild_id` で単一サーバーにボットをオプションで制限
- **ボット間通信** -- マルチボットワークフロー用に `listen_to_bots` を有効化
- **入力中インジケーター** -- レスポンス生成中に入力中ステータスを表示

### 制限事項

- Discord メッセージは 2,000 文字に制限（PRX は長いレスポンスを自動分割）
- `text/*` MIME タイプの添付ファイルのみ取得・インライン化、他のファイルタイプはスキップ
- ボットがメッセージテキストを読むには「Message Content Intent」を有効にする必要あり
- Discord の Gateway への安定した WebSocket 接続が必要

### トラブルシューティング

#### ボットがオンラインだが応答しない
- Developer Portal の Bot 設定で「Message Content Intent」が有効になっていることを確認
- 送信者の Discord ユーザー ID が `allowed_users` に含まれていることを確認
- チャネルでボットが `Send Messages` と `Read Message History` パーミッションを持っていることを確認

#### ボットが一部のチャネルでのみ動作する
- `guild_id` が設定されている場合、ボットはその特定のサーバーでのみ応答
- 各チャネルで正しいパーミッションでボットが招待されていることを確認

#### 他のボットからのメッセージが無視される
- 他のボットアカウントからのメッセージを処理するには `listen_to_bots = true` に設定
- ボットはフィードバックループ防止のため自身のメッセージは常に無視

---

## Slack {#slack}

> OAuth トークンを使用したボット、リアルタイムイベント用の Socket Mode、スレッド会話サポートにより PRX を Slack に接続します。

### 前提条件

- アプリをインストールする権限を持つ Slack ワークスペース
- [api.slack.com/apps](https://api.slack.com/apps) で作成した Slack アプリ
- ボットトークン（`xoxb-...`）、およびオプションで Socket Mode 用のアプリレベルトークン（`xapp-...`）

### クイックセットアップ

#### 1. Slack アプリの作成

1. [api.slack.com/apps](https://api.slack.com/apps) にアクセスし、「Create New App」をクリック
2. 「From scratch」を選択し、ワークスペースを選択
3. 「OAuth & Permissions」で以下のボットスコープを追加：
   - `chat:write`, `channels:history`, `groups:history`, `im:history`, `mpim:history`
   - `files:read`, `files:write`, `reactions:write`, `users:read`
4. ワークスペースにアプリをインストールし、**Bot User OAuth Token**（`xoxb-...`）をコピー

#### 2. Socket Mode の有効化（推奨）

1. 「Socket Mode」で有効化し、`connections:write` スコープでアプリレベルトークン（`xapp-...`）を生成
2. 「Event Subscriptions」で以下をサブスクライブ: `message.channels`, `message.groups`, `message.im`, `message.mpim`

#### 3. 設定

```toml
[channels_config.slack]
bot_token = "xoxb-your-bot-token-here"
app_token = "xapp-your-app-token-here"
allowed_users = ["U01ABCDEF"]
```

#### 4. 検証

```bash
prx channel doctor slack
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `bot_token` | `String` | *必須* | Slack ボット OAuth トークン（`xoxb-...`） |
| `app_token` | `String` | `null` | Socket Mode 用のアプリレベルトークン（`xapp-...`）。未設定の場合はポーリングにフォールバック |
| `channel_id` | `String` | `null` | 単一チャネルに制限。省略または `"*"` ですべてのチャネルをリッスン |
| `allowed_users` | `[String]` | `[]` | Slack ユーザー ID。空 = すべて拒否。`"*"` = すべて許可 |
| `interrupt_on_new_message` | `bool` | `false` | true の場合、同じ送信者からの新しいメッセージで処理中のリクエストをキャンセル |
| `thread_replies` | `bool` | `true` | true の場合、元のスレッド内で返信。false の場合、チャネルルートに返信 |
| `mention_only` | `bool` | `false` | true の場合、@メンションにのみ応答。DM は常に処理 |

### 機能

- **Socket Mode** -- パブリック URL なしでリアルタイムイベント配信（`app_token` が必要）
- **スレッド返信** -- 元のスレッド内で自動的に返信
- **ファイル添付** -- テキストファイルをダウンロードしてインライン化、5 MB までの画像を処理
- **ユーザー表示名** -- Slack ユーザー ID をキャッシュ付き（6 時間 TTL）で表示名に解決
- **マルチチャネルサポート** -- 複数チャネルをリッスンまたは単一に制限
- **入力中インジケーター** -- レスポンス生成中に入力中ステータスを表示
- **中断サポート** -- ユーザーがフォローアップを送信した場合に処理中のリクエストをキャンセル

### 制限事項

- Slack メッセージは 40,000 文字に制限（まれに問題になる）
- ファイルダウンロードはテキスト 256 KB、画像 5 MB に制限
- メッセージあたり最大 8 ファイル添付を処理
- Socket Mode にはアプリレベルトークンの `connections:write` スコープが必要
- Socket Mode なし（`app_token`）の場合、高レイテンシのポーリングにフォールバック

### トラブルシューティング

#### ボットがメッセージを受信しない
- Socket Mode が有効で `app_token` が正しいことを確認
- 「Event Subscriptions」に必要な `message.*` イベントが含まれていることを確認
- ボットがチャネルに招待されていることを確認（`/invite @botname`）

#### 返信がスレッドではなくチャネルに送信される
- `thread_replies` が `false` に設定されていないことを確認
- スレッド返信には元のメッセージに `thread_ts` が必要

#### ファイル添付が処理されない
- ボットに `files:read` スコープがあることを確認
- `text/*` と一般的な画像 MIME タイプのみサポート
- サイズ制限を超えるファイルは無視される

---

## WhatsApp (Cloud API) {#whatsapp}

> Meta Business Cloud API を使用した Webhook ベースのメッセージングで PRX を WhatsApp Business プラットフォームに接続します。

### 前提条件

- [Meta Business アカウント](https://business.facebook.com/)
- [Meta Developer Portal](https://developers.facebook.com/) でセットアップした WhatsApp Business API アプリケーション
- WhatsApp Business API からの電話番号 ID とアクセストークン
- Webhook 用の公開アクセス可能な HTTPS エンドポイント

### クイックセットアップ

#### 1. WhatsApp Business API のセットアップ

1. [Meta Developer Portal](https://developers.facebook.com/) でアプリを作成
2. アプリに「WhatsApp」製品を追加
3. 「WhatsApp > API Setup」で **Phone Number ID** をメモし、**Permanent Access Token** を生成

#### 2. PRX の設定

```toml
[channels_config.whatsapp]
access_token = "EAAxxxxxxxxxxxxxxxxxxxxxxxx"
phone_number_id = "123456789012345"
verify_token = "my-secret-verify-token"
allowed_numbers = ["+1234567890"]
```

#### 3. Webhook のセットアップ

1. Meta Developer Portal で「WhatsApp > Configuration」に移動
2. Webhook URL を `https://your-domain.com/whatsapp` に設定
3. PRX で設定した同じ `verify_token` を入力
4. `messages` Webhook フィールドをサブスクライブ

#### 4. 検証

```bash
prx channel doctor whatsapp
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `access_token` | `String` | *必須* | Meta Business API からの永続アクセストークン |
| `phone_number_id` | `String` | *必須* | Meta Business API からの電話番号 ID。このフィールドの存在で Cloud API モードが選択される |
| `verify_token` | `String` | *必須* | Webhook 検証ハンドシェイク用の共有シークレット |
| `app_secret` | `String` | `null` | Webhook 署名検証（HMAC-SHA256）用のアプリシークレット。`ZEROCLAW_WHATSAPP_APP_SECRET` 環境変数でも設定可能 |
| `allowed_numbers` | `[String]` | `[]` | E.164 形式の許可電話番号（例: `"+1234567890"`）。`"*"` = すべて許可 |

### 機能

- **Webhook ベースメッセージング** -- Meta Webhook プッシュ通知でメッセージを受信
- **E.164 電話番号フィルタリング** -- 特定の電話番号へのアクセスを制限
- **HTTPS 強制** -- 非 HTTPS URL での データ送信を拒否
- **Webhook 署名検証** -- `app_secret` によるオプションの HMAC-SHA256 検証
- **テキストとメディアメッセージ** -- テキスト、画像、その他のメディアタイプを処理

### 制限事項

- Webhook 配信のために公開アクセス可能な HTTPS エンドポイントが必要
- Meta の Cloud API にはビジネスティアに基づくレート制限あり
- 24 時間メッセージングウィンドウ: ユーザーの最後のメッセージから 24 時間以内にのみ返信可能（メッセージテンプレートを使用する場合を除く）
- 許可リストの電話番号は E.164 形式である必要あり

### トラブルシューティング

#### Webhook 検証が失敗する
- PRX 設定の `verify_token` が Meta Developer Portal で入力したものと完全に一致することを確認
- Webhook エンドポイントは `hub.challenge` パラメータ付きの GET リクエストに応答する必要あり

#### メッセージが受信されない
- Webhook サブスクリプションに `messages` フィールドが含まれていることを確認
- Webhook URL が HTTPS 経由で公開アクセス可能であることを確認
- Meta Developer Portal で Webhook 配信ログを確認

#### 「Refusing to transmit over non-HTTPS」エラー
- すべての WhatsApp Cloud API 通信には HTTPS が必要
- PRX ゲートウェイが TLS 終端プロキシ（Caddy、SSL 付き Nginx など）の背後にあることを確認

::: tip WhatsApp Web モード
Meta Business API のセットアップが不要なネイティブ WhatsApp Web クライアントについては、[WhatsApp Web](#whatsapp-web) を参照してください。
:::

---

## WhatsApp Web {#whatsapp-web}

> ネイティブ Rust Web クライアント (wa-rs) を使用して PRX を WhatsApp に接続します。エンドツーエンド暗号化、QR コードまたはペアコードリンク、完全なメディアサポートに対応。

### 前提条件

- 有効な電話番号を持つ WhatsApp アカウント
- `whatsapp-web` フィーチャーフラグでビルドされた PRX
- Meta Business API アカウントは不要

### クイックセットアップ

#### 1. フィーチャーフラグの有効化

WhatsApp Web サポート付きで PRX をビルド：

```bash
cargo build --release --features whatsapp-web
```

#### 2. 設定

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session.db"
allowed_numbers = ["+1234567890", "*"]
```

ペアコードリンク（QR コードの代わり）の場合：

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session.db"
pair_phone = "15551234567"
allowed_numbers = ["*"]
```

#### 3. アカウントのリンク

PRX を起動します。初回実行時に以下のいずれかが表示されます：
- WhatsApp モバイルアプリでスキャンする**QR コード**
- `pair_phone` が設定されている場合は**ペアコード**（WhatsApp > リンクされたデバイスでコードを入力）

#### 4. 検証

```bash
prx channel doctor whatsapp
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `session_path` | `String` | *必須* | セッション SQLite データベースのパス。このフィールドの存在で Web モードが選択される |
| `pair_phone` | `String` | `null` | ペアコードリンク用の電話番号（形式: 国番号 + 番号、例: `"15551234567"`）。未設定の場合は QR コードペアリング |
| `pair_code` | `String` | `null` | リンク用のカスタムペアコード。空のままにすると WhatsApp が生成 |
| `allowed_numbers` | `[String]` | `[]` | E.164 形式の許可電話番号（例: `"+1234567890"`）。`"*"` = すべて許可 |

### 機能

- **Meta Business API 不要** -- WhatsApp Web プロトコルを使用してリンクデバイスとして直接接続
- **エンドツーエンド暗号化** -- Signal Protocol によるメッセージ暗号化、公式 WhatsApp クライアントと同等
- **QR コードとペアコードリンク** -- WhatsApp アカウントをリンクする 2 つの方法
- **永続セッション** -- セッション状態をローカル SQLite データベースに保存、再起動後も保持
- **グループと DM** -- プライベートチャットとグループ会話の両方をサポート
- **メディアメッセージ** -- 画像、ドキュメント、その他のメディアタイプを処理
- **ボイスノートサポート** -- STT 設定時に受信ボイスノートを文字起こし、TTS 設定時にオプションでボイスノートで返信
- **プレゼンスとリアクション** -- 入力中インジケーターとメッセージリアクションをサポート

### 制限事項

- コンパイル時に `whatsapp-web` フィーチャーフラグが必要
- 電話番号あたり 1 つのリンクデバイスセッションのみサポート（WhatsApp の制限）
- 長期間使用しないとセッションが期限切れになる可能性あり、再リンクが必要
- macOS、Linux、Windows WSL2 のみ対応（PRX 本体と同じ）
- WhatsApp が再認証を要求する場合あり

### トラブルシューティング

#### QR コードが表示されない
- `session_path` が設定されディレクトリが書き込み可能であることを確認
- PRX が `--features whatsapp-web` でビルドされていることを確認
- セッションデータベースを削除して再起動し、新しいペアリングを強制

#### セッションの期限切れまたは切断
- 設定された `session_path` のセッションデータベースを削除
- PRX を再起動して新しい QR コードまたはペアコードフローをトリガー

#### ボイスノートが文字起こしされない
- PRX 設定の `[transcription]` セクションを設定して STT を有効化
- サポートされる STT バックエンド: OpenAI Whisper, Deepgram, AssemblyAI, Google STT

::: tip Cloud API モード
Meta Business アカウントがあり Webhook ベースのメッセージングを好む場合は、[WhatsApp (Cloud API)](#whatsapp) を参照してください。
:::

---

## Signal {#signal}

> signal-cli デーモンの JSON-RPC と SSE API を使用して PRX を Signal に接続し、DM とグループでの暗号化メッセージングを実現します。

### 前提条件

- Signal に登録された電話番号
- [signal-cli](https://github.com/AsamK/signal-cli) がインストールおよび登録済み
- HTTP API を有効にしたデーモンモードで実行中の signal-cli

### クイックセットアップ

#### 1. signal-cli のインストールと登録

```bash
# signal-cli をインストール（最新版は https://github.com/AsamK/signal-cli を参照）
# 電話番号を登録
signal-cli -u +1234567890 register
signal-cli -u +1234567890 verify <verification-code>
```

#### 2. signal-cli デーモンの起動

```bash
signal-cli -u +1234567890 daemon --http localhost:8686
```

#### 3. 設定

```toml
[channels_config.signal]
http_url = "http://127.0.0.1:8686"
account = "+1234567890"
allowed_from = ["+1987654321", "*"]
```

#### 4. 検証

```bash
prx channel doctor signal
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `http_url` | `String` | *必須* | signal-cli HTTP デーモンのベース URL（例: `"http://127.0.0.1:8686"`） |
| `account` | `String` | *必須* | signal-cli アカウントの E.164 電話番号（例: `"+1234567890"`） |
| `group_id` | `String` | `null` | グループでメッセージをフィルタ。`null` = すべて受け入れ（DM とグループ）。`"dm"` = DM のみ。特定のグループ ID = そのグループのみ |
| `allowed_from` | `[String]` | `[]` | E.164 形式の許可送信者電話番号。`"*"` = すべて許可 |
| `ignore_attachments` | `bool` | `false` | 添付ファイルのみ（テキスト本文なし）のメッセージをスキップ |
| `ignore_stories` | `bool` | `false` | 受信ストーリーメッセージをスキップ |

### 機能

- **エンドツーエンド暗号化** -- すべてのメッセージは Signal Protocol で暗号化
- **DM とグループサポート** -- ダイレクトメッセージとグループ会話の両方を処理
- **SSE イベントストリーム** -- リアルタイム配信のため `/api/v1/events` で Server-Sent Events をリッスン
- **JSON-RPC 送信** -- `/api/v1/rpc` で JSON-RPC を使用して返信を送信
- **柔軟なグループフィルタリング** -- すべてのメッセージ、DM のみ、特定のグループを受け入れ可能
- **添付ファイル処理** -- 添付ファイルのみのメッセージをオプションで処理またはスキップ

### 制限事項

- signal-cli を別のデーモンプロセスとして実行する必要あり
- signal-cli は有効な電話番号で登録・認証済みである必要あり
- 1 つの signal-cli インスタンスは 1 つの電話番号をサポート
- グループメッセージの送信には signal-cli アカウントがグループのメンバーである必要あり
- signal-cli は独自のリソース要件を持つ Java アプリケーション

### トラブルシューティング

#### signal-cli に接続できない
- signal-cli デーモンが実行中であることを確認: `curl http://127.0.0.1:8686/api/v1/about`
- `http_url` がデーモンのバインドアドレスとポートに一致することを確認
- ファイアウォールルールが接続をブロックしていないことを確認

#### グループからのメッセージが無視される
- `group_id` フィルタを確認 -- `"dm"` に設定するとグループメッセージが除外される
- 特定のグループ ID に設定した場合、そのグループからのメッセージのみ受け入れ
- `group_id` を `null`（または省略）にすると、すべてのメッセージを受け入れ

#### 添付ファイルのみのメッセージがスキップされる
- `ignore_attachments = true` の場合は期待される動作
- 添付ファイルのみのメッセージを処理するには `ignore_attachments = false` に設定

---

## iMessage {#imessage}

> macOS の Messages データベースと AppleScript ブリッジを使用して、PRX を iMessage にネイティブ統合します。

### 前提条件

- **macOS のみ** -- iMessage 統合には macOS が必要（Monterey 12.0 以降推奨）
- Messages アプリにサインイン済みのアクティブな iMessage アカウント
- PRX プロセスにフルディスクアクセスが付与されていること（Messages データベースの読み取りのため）

### クイックセットアップ

#### 1. フルディスクアクセスの付与

1. **システム設定 > プライバシーとセキュリティ > フルディスクアクセス** を開く
2. ターミナルアプリケーションまたは PRX バイナリをリストに追加
3. ターミナルまたは PRX プロセスを再起動

#### 2. 設定

```toml
[channels_config.imessage]
allowed_contacts = ["+1234567890", "user@icloud.com"]
```

#### 3. 検証

```bash
prx channel doctor imessage
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `allowed_contacts` | `[String]` | *必須* | 許可する iMessage 連絡先: 電話番号（E.164）またはメールアドレス。空 = すべて拒否 |

### 機能

- **ネイティブ macOS 統合** -- Messages の SQLite データベースから直接読み取り
- **AppleScript ブリッジ** -- 信頼性の高いメッセージ配信のため `osascript` 経由で返信を送信
- **電話番号とメール連絡先** -- 電話番号または Apple ID メールアドレスでフィルタ
- **最新 macOS サポート** -- macOS Ventura 以降で使用される `attributedBody` typedstream 形式に対応
- **ポーリングベース** -- Messages データベースを定期的にチェックして新着メッセージを検出

### 制限事項

- **macOS のみ** -- Linux や Windows では利用不可
- `~/Library/Messages/chat.db` の読み取りにフルディスクアクセスが必要
- Messages アプリが実行中（少なくともサインイン済み）である必要あり
- 新しい連絡先との会話を開始することはできない。既存の会話がある連絡先のみ対応
- グループ iMessage チャットは現在サポートされていない
- ポーリング間隔により、プッシュベースのチャネルと比較してわずかな遅延が発生
- AppleScript ベースの送信はヘッドレス（SSH のみ）の macOS 環境では動作しない場合あり

### トラブルシューティング

#### Messages データベースの読み取りで「Permission denied」
- PRX プロセスまたはその親ターミナルにフルディスクアクセスが付与されていることを確認
- macOS Ventura 以降では、**システム設定 > プライバシーとセキュリティ > フルディスクアクセス** で確認
- 権限付与後にターミナルを再起動

#### メッセージが検出されない
- Messages アプリに Apple ID でサインインしていることを確認
- 連絡先が `allowed_contacts` に含まれていることを確認（E.164 形式の電話番号またはメール）
- 新着メッセージの検出にはポーリングサイクルが必要な場合あり

#### 返信が送信されない
- Messages アプリが実行中であることを確認（サインインだけでは不十分）
- AppleScript の送信には GUI アクセスが必要。SSH のみのセッションでは失敗する場合あり
- macOS のコンソール.app で AppleScript エラーを確認
