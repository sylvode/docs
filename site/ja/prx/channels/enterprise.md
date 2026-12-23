---
title: エンタープライズ・オープンプロトコル
---

# エンタープライズ・オープンプロトコル

---

## Lark / 飛書 {#lark}

> Open Platform API を使用して、WebSocket ロングコネクションまたは HTTP Webhook イベント配信により、PRX を Lark（国際版）または飛書（中国本土版）に接続します。

### 前提条件

- Lark または飛書のテナント（組織）
- [Lark デベロッパーコンソール](https://open.larksuite.com/app)または[飛書デベロッパーコンソール](https://open.feishu.cn/app)で作成されたアプリ
- デベロッパーコンソールから取得した App ID、App Secret、Verification Token

### クイックセットアップ

#### 1. ボットアプリの作成

1. デベロッパーコンソールで新しいカスタムアプリを作成
2. 「資格情報」で **App ID** と **App Secret** をコピー
3. 「イベントサブスクリプション」で **Verification Token** をコピー
4. ボット機能を追加し、権限を設定:
   - `im:message`、`im:message.group_at_msg`、`im:message.p2p_msg`

#### 2. 設定

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
verification_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["ou_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"]
```

飛書（中国版）の場合:

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
verification_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
use_feishu = true
allowed_users = ["*"]
```

#### 3. 検証

```bash
prx channel doctor lark
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `app_id` | `String` | *必須* | Lark/飛書デベロッパーコンソールの App ID |
| `app_secret` | `String` | *必須* | デベロッパーコンソールの App Secret |
| `verification_token` | `String` | `null` | Webhook 検証用の Verification Token |
| `encrypt_key` | `String` | `null` | Webhook メッセージ復号用の Encrypt Key |
| `allowed_users` | `[String]` | `[]` | 許可するユーザー ID または Union ID。空 = すべて拒否。`"*"` = すべて許可 |
| `mention_only` | `bool` | `false` | true の場合、グループではメンション時のみ応答。DM は常に処理 |
| `use_feishu` | `bool` | `false` | true の場合、Lark（国際版）の代わりに飛書（中国版）の API エンドポイントを使用 |
| `receive_mode` | `String` | `"websocket"` | イベント受信モード: `"websocket"`（デフォルト、パブリック URL 不要）または `"webhook"` |
| `port` | `u16` | `null` | Webhook モード専用の HTTP ポート。`receive_mode = "webhook"` 時に必須、WebSocket では無視 |

### 機能

- **WebSocket ロングコネクション** -- パブリック URL 不要で、リアルタイムイベントのための永続 WSS 接続（デフォルトモード）
- **HTTP Webhook モード** -- 必要な環境向けの HTTP コールバックによる代替イベント配信
- **Lark と飛書サポート** -- Lark（国際版）と飛書（中国版）の API エンドポイントを自動切り替え
- **確認リアクション** -- ロケールに応じたリアクションで受信メッセージに反応（zh-CN、zh-TW、en、ja）
- **DM とグループメッセージング** -- プライベートチャットとグループ会話の両方を処理
- **テナントアクセストークン管理** -- テナントアクセストークンを自動取得・更新
- **メッセージ重複排除** -- 30 分間のウィンドウ内で WebSocket メッセージの二重ディスパッチを防止

### 制限事項

- WebSocket モードには Lark/飛書サーバーへの安定したアウトバウンド接続が必要
- Webhook モードにはパブリックにアクセス可能な HTTPS エンドポイントが必要
- ボットがグループメッセージを受信するには、事前にグループに追加されている必要あり
- 飛書と Lark は異なる API ドメインを使用。`use_feishu` がテナントリージョンに一致していることを確認
- テナントの管理ポリシーにより、エンタープライズアプリの承認が必要な場合あり

### トラブルシューティング

#### ボットがメッセージを受信しない
- WebSocket モードでは、`open.larksuite.com`（または `open.feishu.cn`）へのアウトバウンド接続が許可されていることを確認
- アプリに必要な `im:message` 権限があり、承認/公開されていることを確認
- ボットがグループに追加されているか、ユーザーがボットとの DM を開始していることを確認

#### Webhook イベントで「Verification failed」
- `verification_token` がデベロッパーコンソールの値と一致していることを確認
- `encrypt_key` を使用している場合、コンソールの設定と完全に一致していることを確認

#### API リージョンの誤り
- 飛書（中国版）テナントを使用する場合は `use_feishu = true` を設定
- Lark（国際版）テナントを使用する場合は `use_feishu = false`（デフォルト）であることを確認

---

## DingTalk {#dingtalk}

> DingTalk の Stream Mode WebSocket API を使用して PRX を接続し、Alibaba のワークプレースプラットフォームでリアルタイムボットメッセージングを実現します。

### 前提条件

- DingTalk 組織（企業またはチーム）
- [DingTalk デベロッパーコンソール](https://open-dev.dingtalk.com/)で作成されたボットアプリケーション
- デベロッパーコンソールから取得した Client ID（AppKey）と Client Secret（AppSecret）

### クイックセットアップ

#### 1. DingTalk ボットの作成

1. [DingTalk Open Platform](https://open-dev.dingtalk.com/) にアクセスしてサインイン
2. 新しい「企業内部アプリケーション」（または「H5 マイクロアプリケーション」）を作成
3. アプリケーションに「ロボット」機能を追加
4. 「資格情報」で **Client ID**（AppKey）と **Client Secret**（AppSecret）をコピー
5. ボット設定で「Stream Mode」を有効化

#### 2. 設定

```toml
[channels_config.dingtalk]
client_id = "dingxxxxxxxxxxxxxxxxxx"
client_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["manager1234"]
```

#### 3. 検証

```bash
prx channel doctor dingtalk
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `client_id` | `String` | *必須* | DingTalk デベロッパーコンソールの Client ID（AppKey） |
| `client_secret` | `String` | *必須* | デベロッパーコンソールの Client Secret（AppSecret） |
| `allowed_users` | `[String]` | `[]` | 許可する DingTalk スタッフ ID。空 = すべて拒否。`"*"` = すべて許可 |

### 機能

- **Stream Mode WebSocket** -- DingTalk のゲートウェイへの永続 WebSocket 接続でリアルタイムメッセージ配信
- **パブリック URL 不要** -- Stream Mode はアウトバウンド接続を確立するため、インバウンド Webhook の設定不要
- **プライベートチャットとグループチャット** -- 1:1 の会話とグループチャットメッセージの両方を処理
- **セッション Webhook** -- DingTalk が提供するメッセージごとのセッション Webhook URL を使用して返信
- **ゲートウェイ自動登録** -- DingTalk のゲートウェイに登録して WebSocket エンドポイントとチケットを取得
- **会話タイプ検出** -- プライベートチャットとグループ会話を区別

### 制限事項

- Stream Mode には DingTalk サーバーへの安定したアウトバウンド WebSocket 接続が必要
- 返信にはメッセージごとのセッション Webhook を使用するため、速やかに使用しないと期限切れの可能性あり
- ボットがグループメッセージを受信するには、管理者がグループチャットにボットを追加する必要あり
- DingTalk API は主に中国語でドキュメント化されており、国際サポートは限定的
- 内部アプリケーションの展開には企業管理者の承認が必要な場合あり

### トラブルシューティング

#### ボットが DingTalk に接続できない
- `client_id` と `client_secret` が正しいことを確認
- DingTalk デベロッパーコンソールのボット設定で「Stream Mode」が有効になっていることを確認
- DingTalk サーバーへのアウトバウンド接続がファイアウォールでブロックされていないことを確認

#### メッセージは受信するが返信に失敗する
- セッション Webhook はメッセージごとに発行され、期限切れの可能性あり。返信を速やかに送信すること
- デベロッパーコンソールでボットに必要な API 権限があることを確認

#### グループメッセージが受信されない
- ボットは管理者によって明示的にグループに追加される必要あり
- 送信者のスタッフ ID が `allowed_users` に含まれていることを確認、またはテスト用に `allowed_users = ["*"]` を設定

---

## Mattermost {#mattermost}

> REST API v4 を使用して PRX を Mattermost に接続し、このオープンソースのセルフホスト型 Slack 代替でメッセージングを行います。

### 前提条件

- Mattermost サーバー（セルフホストまたはクラウド）
- パーソナルアクセストークンを持つ Mattermost のボットアカウント
- ボットが運用するチャネルにボットが招待済み

### クイックセットアップ

#### 1. ボットアカウントの作成

1. **システムコンソール > インテグレーション > ボットアカウント** でボットアカウントを有効化
2. **インテグレーション > ボットアカウント > ボットアカウントの追加** に移動
3. ユーザー名、表示名、ロールを設定
4. 生成された**アクセストークン**をコピー

または、通常のユーザーアカウントを作成し、**プロフィール > セキュリティ > パーソナルアクセストークン** でパーソナルアクセストークンを生成します。

#### 2. 設定

```toml
[channels_config.mattermost]
url = "https://mattermost.example.com"
bot_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
channel_id = "abc123def456ghi789"
allowed_users = ["user123456"]
```

#### 3. 検証

```bash
prx channel doctor mattermost
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `url` | `String` | *必須* | Mattermost サーバー URL（例: `"https://mattermost.example.com"`） |
| `bot_token` | `String` | *必須* | ボットアクセストークンまたはパーソナルアクセストークン |
| `channel_id` | `String` | `null` | オプション。ボットを単一チャネルに制限するチャネル ID |
| `allowed_users` | `[String]` | `[]` | 許可する Mattermost ユーザー ID。空 = すべて拒否。`"*"` = すべて許可 |
| `thread_replies` | `bool` | `true` | true の場合、元の投稿のスレッドに返信。false の場合、チャネルルートに投稿 |
| `mention_only` | `bool` | `false` | true の場合、ボットをメンションしたメッセージにのみ応答 |

### 機能

- **REST API v4** -- メッセージの送受信に標準 Mattermost API を使用
- **スレッド返信** -- 元のスレッド内に自動的に返信
- **入力中インジケーター** -- レスポンス生成中に入力中ステータスを表示
- **セルフホストフレンドリー** -- 任意の Mattermost デプロイメントで動作、外部依存なし
- **チャネル制限** -- `channel_id` でオプションでボットを単一チャネルに制限
- **メンションフィルタリング** -- 繁忙なチャネルでメンション時のみ応答

### 制限事項

- メッセージ配信に WebSocket ではなくポーリングを使用するため、わずかな遅延が発生
- ボットがメッセージの読み書きを行うにはチャネルのメンバーである必要あり
- ボットアカウントの有効化にはシステム管理者が Mattermost システムコンソールで設定する必要あり
- ファイル添付の処理は現在サポートされていない
- URL の末尾スラッシュは自動的に除去

### トラブルシューティング

#### ボットが応答しない
- `url` に末尾スラッシュがないことを確認（自動除去されるが、念のため確認）
- ボットトークンが有効であることを確認: `curl -H "Authorization: Bearer <token>" https://your-mm.com/api/v4/users/me`
- ボットがチャネルに追加されていることを確認

#### 返信が間違った場所に投稿される
- `thread_replies = true` の場合、元の投稿の `root_id` のスレッドに返信
- 元のメッセージがスレッド内にない場合、新しいスレッドが作成される
- チャネルルートに常に投稿するには `thread_replies = false` を設定

#### ボットがチャネルのすべてのメッセージに応答する
- メンション時のみ応答するには `mention_only = true` を設定
- または、`channel_id` で専用チャネルに制限

---

## Nextcloud Talk {#nextcloud-talk}

> OCS API と Webhook ベースのメッセージ配信を使用して PRX を Nextcloud Talk に接続し、セルフホスト型チームメッセージングを実現します。

### 前提条件

- Talk アプリが有効な Nextcloud インスタンス（バージョン 25 以降推奨）
- OCS API 認証用のボットアプリトークン
- 受信メッセージ配信用の Webhook 設定

### クイックセットアップ

#### 1. ボットアプリトークンの作成

Nextcloud でアプリパスワードを生成:
1. **設定 > セキュリティ > デバイスとセッション** に移動
2. 説明的な名前（例: 「PRX Bot」）で新しいアプリパスワードを作成
3. 生成されたトークンをコピー

または、Nextcloud Talk Bot API（Nextcloud 27 以降）の場合:
1. `occ` を使用してボットを登録: `php occ talk:bot:setup "PRX" <secret> <webhook-url>`

#### 2. 設定

```toml
[channels_config.nextcloud_talk]
base_url = "https://cloud.example.com"
app_token = "xxxxx-xxxxx-xxxxx-xxxxx-xxxxx"
allowed_users = ["admin", "alice"]
```

#### 3. Webhook の設定

PRX のゲートウェイエンドポイントに Webhook イベントを送信するよう Nextcloud Talk ボットを設定:

```
POST https://your-prx-domain.com/nextcloud-talk
```

#### 4. 検証

```bash
prx channel doctor nextcloud_talk
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `base_url` | `String` | *必須* | Nextcloud ベース URL（例: `"https://cloud.example.com"`） |
| `app_token` | `String` | *必須* | OCS API Bearer 認証用のボットアプリトークン |
| `webhook_secret` | `String` | `null` | HMAC-SHA256 Webhook 署名検証用の共有シークレット。`ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET` 環境変数でも設定可能 |
| `allowed_users` | `[String]` | `[]` | 許可する Nextcloud アクター ID。空 = すべて拒否。`"*"` = すべて許可 |

### 機能

- **Webhook ベースの配信** -- Nextcloud Talk からの HTTP Webhook プッシュでメッセージを受信
- **OCS API 返信** -- Nextcloud Talk OCS REST API を通じてレスポンスを送信
- **HMAC-SHA256 検証** -- `webhook_secret` によるオプションの Webhook 署名検証
- **複数のペイロード形式** -- レガシー/カスタム形式と Activity Streams 2.0 形式（Nextcloud Talk ボット Webhook）の両方をサポート
- **セルフホスト** -- 任意の Nextcloud インスタンスで動作し、すべてのデータを自社インフラに保持

### 制限事項

- Webhook 配信にはパブリックにアクセス可能な HTTPS エンドポイントが必要（またはリバースプロキシ）
- Nextcloud Talk ボット API は Nextcloud 27 以降で利用可能。古いバージョンではカスタム Webhook 設定が必要
- ボットがメッセージを受信するには Talk ルームに登録されている必要あり
- ファイルおよびメディア添付ファイルの処理は現在サポートされていない
- ミリ秒タイムスタンプを使用する Webhook ペイロードは自動的に秒に正規化

### トラブルシューティング

#### Webhook イベントが受信されない
- Webhook URL がパブリックにアクセス可能で `https://your-domain/nextcloud-talk` を指していることを確認
- ボットが Talk ルームに登録されていることを確認
- Nextcloud サーバーログで Webhook 配信エラーを確認

#### 署名検証が失敗する
- `webhook_secret` がボット登録時に使用したシークレットと一致していることを確認
- シークレットは設定ファイルまたは `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET` 環境変数で設定可能

#### 返信が投稿されない
- `base_url` が正しく、PRX サーバーからアクセス可能であることを確認
- `app_token` がルームでメッセージを投稿する権限を持っていることを確認
- OCS API レスポンスで認証または権限エラーを確認

---

## QQ {#qq}

> 公式 Bot API を使用して PRX を QQ に接続し、プライベートメッセージ、グループチャット、ギルド、メディア添付ファイルをサポートします。

### 前提条件

- QQ アカウント（個人またはエンタープライズ）
- [QQ Open Platform](https://q.qq.com/) に登録されたボットアプリケーション
- デベロッパーコンソールから取得した App ID と App Secret
- ボットが承認・公開済み（テスト用にサンドボックスモードが利用可能）

### クイックセットアップ

#### 1. QQ ボットの作成

1. [QQ Open Platform](https://q.qq.com/) にアクセスし、QQ アカウントでサインイン
2. 「アプリケーション」に移動して新しいボットアプリケーションを作成
3. ボット名、説明、アバターを入力
4. 「開発設定」で **App ID** と **App Secret** をコピー
5. ボットのインテント（受信するメッセージタイプ）を設定
6. テスト用にはサンドボックスモードを有効化（ボットを指定テストギルドに制限）

#### 2. 設定

PRX 設定ファイルに以下を追加:

```toml
[channels_config.qq]
app_id = "102012345"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["user_openid_1", "user_openid_2"]
sandbox = true
```

ボットが本番使用に承認されたら `sandbox = false` に設定します。

#### 3. 検証

```bash
prx channel doctor qq
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `app_id` | `String` | *必須* | QQ Open Platform デベロッパーコンソールのアプリケーション ID |
| `app_secret` | `String` | *必須* | デベロッパーコンソールのアプリケーションシークレット |
| `allowed_users` | `[String]` | `[]` | 許可するユーザー OpenID。空 = ペアリングモード。`"*"` = すべて許可 |
| `sandbox` | `bool` | `false` | true の場合、テスト用のサンドボックスゲートウェイに接続 |
| `intents` | `[String]` | `["guilds", "guild_messages", "direct_messages"]` | サブスクライブするイベントインテント |
| `stream_mode` | `String` | `"none"` | ストリーミングモード: `"none"` または `"typing"`。typing モードでは生成中に入力中インジケーターを送信 |
| `interrupt_on_new_message` | `bool` | `false` | true の場合、同じ送信者からの新しいメッセージが処理中のリクエストをキャンセル |
| `mention_only` | `bool` | `false` | true の場合、グループまたはギルドチャネルではメンション時のみ応答。DM は常に処理 |
| `ack_reactions` | `bool` | *継承* | グローバル `ack_reactions` 設定のオーバーライド。未設定の場合は `[channels_config].ack_reactions` にフォールバック |

### 仕組み

PRX は WebSocket ベースのイベントストリームを使用して QQ Bot API に接続します。接続ライフサイクルは以下の通り:

1. **認証** -- PRX は App ID と App Secret を使用して OAuth2 クライアント資格情報でアクセストークンを取得
2. **ゲートウェイ検出** -- ボットが QQ API から WebSocket ゲートウェイ URL をリクエスト
3. **セッション確立** -- アクセストークンを使用してゲートウェイへの WebSocket 接続を開設
4. **インテントサブスクリプション** -- ボットが受信したいイベントタイプを宣言
5. **イベントループ** -- 受信メッセージが PRX エージェントループにディスパッチされ、返信は REST API で送信

```
QQ Gateway (WSS) ──► PRX Channel Handler ──► Agent Loop
                                                │
QQ REST API ◄───── Reply with message ◄────────┘
```

### 機能

- **ギルドとグループメッセージング** -- QQ ギルド（チャネル）とグループチャットのメッセージに応答
- **ダイレクトメッセージ** -- ユーザーとの 1:1 プライベート会話を処理
- **ペアリングモード** -- 許可ユーザーが未設定の場合のセキュアなワンタイムコードバインディング
- **メディア添付ファイル** -- 画像、ファイル、リッチメディアカードの送受信をサポート
- **Markdown レスポンス** -- QQ ボットは返信で Markdown フォーマットのサブセットをサポート
- **確認リアクション** -- 有効時に受信メッセージにリアクションで受信確認
- **サンドボックスモード** -- 本番デプロイ前に分離されたギルド環境でボットをテスト
- **自動トークン更新** -- アクセストークンは期限切れ前に自動更新
- **クロスプラットフォーム** -- QQ デスクトップ、モバイル、QQ for Linux で動作

### メッセージタイプ

QQ Bot API はいくつかのメッセージコンテンツタイプをサポート:

| タイプ | 方向 | 説明 |
|------|-----------|-------------|
| テキスト | 送受信 | プレーンテキストメッセージ、最大 2,048 文字 |
| Markdown | 送信 | QQ の Markdown サブセットによるフォーマットテキスト |
| 画像 | 送受信 | 画像添付ファイル（JPEG、PNG、GIF） |
| ファイル | 受信 | ユーザーからのファイル添付 |
| リッチエンベッド | 送信 | タイトル、説明、サムネイル付きの構造化カードメッセージ |
| Ark テンプレート | 送信 | QQ の Ark システムを使用したテンプレートベースのリッチメッセージ |

### インテント

インテントはボットが受信するイベントを制御します。利用可能なインテント:

| インテント | イベント | 備考 |
|--------|--------|-------|
| `guilds` | ギルドの作成・更新・削除 | ギルドメタデータの変更 |
| `guild_members` | メンバーの追加・更新・削除 | 昇格した権限が必要 |
| `guild_messages` | ギルドテキストチャネルのメッセージ | 最も一般的なインテント |
| `guild_message_reactions` | ギルドでのリアクション追加/削除 | 絵文字リアクション |
| `direct_messages` | ボットとのプライベート DM | 常に推奨 |
| `group_and_c2c` | グループチャットと C2C メッセージ | 別途承認が必要 |
| `interaction` | ボタンクリックとインタラクション | インタラクティブメッセージコンポーネント用 |

### 制限事項

- QQ Bot API はリージョン制限あり。ボットは主に中国本土で利用可能
- サンドボックスモードではボットが少数メンバーの単一テストギルドに制限される
- 本番ボットには QQ Open Platform レビューチームの承認が必要
- グループチャットと C2C メッセージングには別途権限申請が必要
- ファイルアップロードは添付ファイルあたり 20 MB に制限
- コンテンツモデレーションは QQ が実施。禁止コンテンツを含むメッセージはサイレントにドロップ
- レート制限あり: ギルドあたり約 5 メッセージ/秒、DM は 2 メッセージ/秒
- ボットは会話を開始できない。ユーザーまたは管理者がまずボットを追加する必要あり

### トラブルシューティング

#### ボットが QQ ゲートウェイに接続できない

- `prx channel doctor qq` で `app_id` と `app_secret` が正しいことを確認
- サンドボックスモードを使用する場合は `sandbox = true` が設定されていることを確認（サンドボックスと本番は異なるゲートウェイを使用）
- `api.sgroup.qq.com` と WebSocket ゲートウェイへのアウトバウンド接続がブロックされていないことを確認

#### ボットは接続するがメッセージを受信しない

- 使用ケースに対して正しい `intents` が設定されていることを確認
- ギルドチャネルでは、ボットにギルド管理者から「メッセージ受信」権限が付与されている必要がある場合あり
- 送信者の OpenID が `allowed_users` に含まれていることを確認、または `allowed_users = ["*"]` を設定

#### 返信が配信されない

- QQ はコンテンツモデレーションを実施。PRX ログで API からの拒否レスポンスを確認
- ボットが対象ギルドまたはグループで「メッセージ送信」権限を持っていることを確認
- DM の返信では、ユーザーがまずボットにメッセージを送信して会話を開いている必要あり

#### トークン更新の失敗

- デベロッパーコンソールで App Secret がローテーションされた可能性あり。設定を新しいシークレットで更新
- ネットワークの問題でトークン更新が妨げられる場合あり。`bots.qq.com` への接続を確認

### 関連ページ

- [チャネル概要](/ja/prx/channels/)
- [DingTalk](#dingtalk) -- DingTalk プラットフォーム向けの類似セットアップ
- [Lark](#lark) -- Lark / 飛書向けの類似セットアップ
- [セキュリティ: ペアリング](/ja/prx/security/policy-engine#pairing) -- ワンタイムバインドコードペアリングの詳細

---

## LINQ {#linq}

> Linq Partner V3 API を通じて PRX を iMessage、RCS、SMS メッセージングに接続し、マルチプロトコルモバイルメッセージングを実現します。

### 前提条件

- API アクセス付きの [Linq](https://linqapp.com) パートナーアカウント
- Linq API トークン
- Linq で割り当てられたメッセージ送信用の電話番号

### クイックセットアップ

#### 1. API 認証情報の取得

1. [linqapp.com](https://linqapp.com) で Linq パートナーアカウントに登録
2. パートナーダッシュボードから **API トークン** を取得
3. アカウントに割り当てられた送信用の **電話番号** を確認

#### 2. 設定

```toml
[channels_config.linq]
api_token = "your-linq-api-token"
from_phone = "+15551234567"
allowed_senders = ["+1987654321"]
```

#### 3. Webhook の設定

PRX のゲートウェイエンドポイントに Webhook イベントを送信するよう Linq を設定:

```
POST https://your-prx-domain.com/linq
```

#### 4. 検証

```bash
prx channel doctor linq
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `api_token` | `String` | *必須* | Linq Partner API トークン（Bearer 認証として使用） |
| `from_phone` | `String` | *必須* | 送信元電話番号（E.164 形式、例: `"+15551234567"`） |
| `signing_secret` | `String` | `null` | HMAC 署名検証用の Webhook 署名シークレット |
| `allowed_senders` | `[String]` | `[]` | E.164 形式の許可送信者電話番号。`"*"` = すべて許可 |

### 機能

- **マルチプロトコルメッセージング** -- 単一の統合で iMessage、RCS、SMS の送受信
- **Webhook ベースの配信** -- Linq からの HTTP Webhook プッシュでメッセージを受信
- **画像サポート** -- 受信画像添付ファイルを処理し、画像マーカーとしてレンダリング
- **送受信検出** -- 自身のアウトバウンドメッセージを自動フィルタ
- **署名検証** -- `signing_secret` によるオプションの HMAC Webhook 署名検証
- **E.164 電話番号フィルタリング** -- 特定の送信者電話番号にアクセスを制限

### 制限事項

- Webhook 配信にはパブリックにアクセス可能な HTTPS エンドポイントが必要
- Linq Partner API アクセスにはパートナーアカウントが必要（コンシューマーアカウントでは不可）
- メッセージ配信は受信者のメッセージングプロトコルに依存（iMessage、RCS、または SMS フォールバック）
- インライン添付ファイルとして処理されるのは画像 MIME タイプのみ。その他のメディアタイプはスキップ
- API レート制限は Linq パートナーティアに依存

### トラブルシューティング

#### Webhook イベントが受信されない
- Webhook URL がパブリックにアクセス可能で `https://your-domain/linq` を指していることを確認
- Linq パートナーダッシュボードで Webhook 配信ログとエラーを確認
- PRX ゲートウェイが正しいポートで実行・リッスンしていることを確認

#### メッセージは送信されるが返信に失敗する
- `api_token` が有効で期限切れでないことを確認
- `from_phone` が Linq アカウントで有効なプロビジョニング済み電話番号であることを確認
- Linq API レスポンスでエラーの詳細を確認

#### ボットが自身のメッセージに返信する
- これは発生しないはず。PRX は `is_from_me` と `direction` フィールドを使用してアウトバウンドメッセージを自動フィルタ
- 発生する場合は、Webhook ペイロード形式が期待される Linq V3 構造に一致しているか確認

---

## Matrix {#matrix}

> Client-Server API を使用して PRX を Matrix ネットワークに接続し、オプションのエンドツーエンド暗号化（E2EE）とルームベースのメッセージングをサポートします。

### 前提条件

- Matrix ホームサーバー（例: [matrix.org](https://matrix.org)、またはセルフホストの Synapse/Dendrite）
- アクセストークンを持つホームサーバー上のボットアカウント
- ボットがリッスンするルーム ID
- `[channels_config]` フィーチャーフラグでビルドされた PRX

### クイックセットアップ

#### 1. ボットアカウントの作成

ホームサーバーにボット用のアカウントを作成します。Element またはコマンドラインが使用可能:

```bash
# ホームサーバー API に対して curl を使用
curl -X POST "https://matrix.org/_matrix/client/v3/register" \
  -H "Content-Type: application/json" \
  -d '{"username": "prx-bot", "password": "secure-password", "auth": {"type": "m.login.dummy"}}'
```

#### 2. アクセストークンの取得

```bash
curl -X POST "https://matrix.org/_matrix/client/v3/login" \
  -H "Content-Type: application/json" \
  -d '{"type": "m.login.password", "user": "prx-bot", "password": "secure-password"}'
```

#### 3. ボットをルームに招待

Matrix クライアントから、ボットアカウントを運用するルームに招待します。ルーム ID（形式: `!abc123:matrix.org`）を記録します。

#### 4. 設定

```toml
[channels_config.matrix]
homeserver = "https://matrix.org"
access_token = "syt_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
room_id = "!abc123def456:matrix.org"
allowed_users = ["@alice:matrix.org", "@bob:matrix.org"]
```

#### 5. 検証

```bash
prx channel doctor matrix
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `homeserver` | `String` | *必須* | Matrix ホームサーバー URL（例: `"https://matrix.org"`） |
| `access_token` | `String` | *必須* | ボットアカウントの Matrix アクセストークン |
| `user_id` | `String` | `null` | Matrix ユーザー ID（例: `"@bot:matrix.org"`）。セッション復元に使用 |
| `device_id` | `String` | `null` | Matrix デバイス ID。E2EE セッションの継続性に使用 |
| `room_id` | `String` | *必須* | リッスンするルーム ID（例: `"!abc123:matrix.org"`） |
| `allowed_users` | `[String]` | `[]` | 許可する Matrix ユーザー ID。空 = すべて拒否。`"*"` = すべて許可 |

### 機能

- **エンドツーエンド暗号化** -- Vodozemac を使用した matrix-sdk で暗号化ルームをサポート
- **ルームベースのメッセージング** -- 特定の Matrix ルームでリッスンして応答
- **メッセージリアクション** -- 受信確認と完了を示すリアクションをメッセージに付与
- **既読レシート** -- 処理済みメッセージに既読レシートを送信
- **セッション永続化** -- E2EE の継続性のため暗号セッションをローカルに保存し、再起動後も保持
- **ホームサーバー非依存** -- 任意の Matrix ホームサーバー（Synapse、Dendrite、Conduit など）で動作

### 制限事項

- 現在は単一のルーム（`room_id` で設定）でのみリッスン
- コンパイル時に `[channels_config]` フィーチャーフラグが必要
- E2EE キーバックアップとクロスサイニング検証はまだサポートされていない
- メッセージ量の多い大規模ルームではリソース使用量が増加する可能性あり
- ボットがリッスンするにはルームに招待されている必要あり

### トラブルシューティング

#### 暗号化ルームでボットが応答しない
- 適切な E2EE セッション管理のため `user_id` と `device_id` が設定されていることを確認
- ローカルの暗号ストアを削除して再起動し、暗号化セッションを再確立
- ボットアカウントがルームメンバーによって検証/信頼されていることを確認

#### 「Room not found」エラー
- ルーム ID の形式が正しいことを確認（`!` プレフィックス、`:homeserver` サフィックス）
- ボットがルームに招待されて参加済みであることを確認
- ルームエイリアス（例: `#room:matrix.org`）はサポートされていない。ルーム ID を使用

#### アクセストークンが拒否される
- アクセストークンは期限切れの可能性あり。ログイン API で新しいトークンを生成
- トークンが正しいホームサーバーに属していることを確認

---

## Email {#email}

> IMAP で受信、SMTP で送信を行い、リアルタイム配信のための IDLE プッシュをサポートして、PRX を任意のメールプロバイダーに接続します。

### 前提条件

- IMAP と SMTP アクセスが有効なメールアカウント
- IMAP/SMTP サーバーのホスト名とポート
- メール認証情報（ユーザー名とパスワード、またはアプリ固有のパスワード）

### クイックセットアップ

#### 1. IMAP アクセスの有効化

主要なメールプロバイダーの場合:
- **Gmail**: Gmail 設定 > メール転送と POP/IMAP で IMAP を有効化し、[アプリパスワード](https://myaccount.google.com/apppasswords)を生成
- **Outlook**: IMAP はデフォルトで有効。2FA が有効な場合はアプリパスワードを使用
- **セルフホスト**: メールサーバーで IMAP が有効であることを確認

#### 2. 設定

```toml
[channels_config.email]
imap_host = "imap.gmail.com"
imap_port = 993
smtp_host = "smtp.gmail.com"
smtp_port = 465
username = "your-bot@gmail.com"
password = "your-app-password"
from_address = "your-bot@gmail.com"
allowed_senders = ["trusted-user@example.com"]
```

#### 3. 検証

```bash
prx channel doctor email
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `imap_host` | `String` | *必須* | IMAP サーバーのホスト名（例: `"imap.gmail.com"`） |
| `imap_port` | `u16` | `993` | IMAP サーバーポート（TLS の場合 993） |
| `imap_folder` | `String` | `"INBOX"` | 新着メッセージをポーリングする IMAP フォルダ |
| `smtp_host` | `String` | *必須* | SMTP サーバーのホスト名（例: `"smtp.gmail.com"`） |
| `smtp_port` | `u16` | `465` | SMTP サーバーポート（暗黙 TLS の場合 465、STARTTLS の場合 587） |
| `smtp_tls` | `bool` | `true` | SMTP 接続に TLS を使用 |
| `username` | `String` | *必須* | IMAP/SMTP 認証用のメールユーザー名 |
| `password` | `String` | *必須* | メールパスワードまたはアプリ固有のパスワード |
| `from_address` | `String` | *必須* | 送信メールの From アドレス |
| `idle_timeout_secs` | `u64` | `1740` | 再接続前の IDLE タイムアウト（秒）（デフォルト: RFC 2177 に準拠した 29 分） |
| `allowed_senders` | `[String]` | `[]` | 許可する送信者アドレスまたはドメイン。空 = すべて拒否。`"*"` = すべて許可 |
| `default_subject` | `String` | `"PRX Message"` | 送信メールのデフォルト件名 |

### 機能

- **IMAP IDLE** -- 新着メールのリアルタイムプッシュ通知（RFC 2177）、ポーリング遅延なし
- **TLS 暗号化** -- IMAP および SMTP サーバーへの接続は TLS で暗号化
- **MIME 解析** -- マルチパートメールを処理し、テキストコンテンツと添付ファイルを抽出
- **ドメインレベルフィルタリング** -- 送信者許可リストでドメイン全体を許可可能（例: `"@company.com"`）
- **自動再接続** -- 29 分のタイムアウト後に IDLE 接続を再確立
- **返信スレッディング** -- 適切な `In-Reply-To` ヘッダーで元のメールスレッドに返信

### 制限事項

- 設定された IMAP フォルダ内のメールのみ処理（デフォルト: INBOX）
- HTML メールはプレーンテキストとして処理（HTML タグは除去）
- 大きな添付ファイルはメモリ制約により完全に処理できない場合あり
- 一部のメールプロバイダーは 2FA 有効時にアプリ固有のパスワードが必要
- IDLE サポートは IMAP サーバーに依存。ほとんどの最新サーバーはサポート

### トラブルシューティング

#### IMAP サーバーに接続できない
- `imap_host` と `imap_port` がプロバイダーに対して正しいことを確認
- メールアカウント設定で IMAP アクセスが有効であることを確認
- Gmail を使用する場合、アプリパスワードを生成（2FA では通常のパスワードはブロックされる）
- ファイアウォールで TLS がブロックされていないことを確認

#### メールが検出されない
- `imap_folder` が正しいことを確認（デフォルト: `"INBOX"`）
- 送信者のアドレスまたはドメインが `allowed_senders` に含まれていることを確認
- 一部のプロバイダーではメールが IMAP に表示されるまでに遅延がある場合あり

#### 返信が送信されない
- `smtp_host`、`smtp_port`、`smtp_tls` の設定がプロバイダーに一致していることを確認
- SMTP 認証情報を確認（IMAP と同じ `username`/`password`、または別の SMTP 認証情報）
- サーバーログで SMTP 拒否理由を確認（例: SPF/DKIM の失敗）

---

## IRC {#irc}

> TLS 経由で Internet Relay Chat（IRC）サーバーに PRX を接続し、チャネル、DM、複数の認証方式をサポートします。

### 前提条件

- 接続先の IRC サーバー（例: Libera.Chat、OFTC、またはプライベートサーバー）
- ボット用のニックネーム
- TLS 対応の IRC サーバー（ポート 6697 が標準）

### クイックセットアップ

#### 1. サーバーの選択とニックネームの登録（任意）

Libera.Chat などのパブリックネットワークでは、ボットのニックネームを NickServ に登録することを推奨:

```
/msg NickServ REGISTER <password> <email>
```

#### 2. 設定

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
channels = ["#my-channel"]
allowed_users = ["mynick", "*"]
```

NickServ 認証を使用する場合:

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
channels = ["#my-channel", "#another-channel"]
allowed_users = ["*"]
nickserv_password = "your-nickserv-password"
```

#### 3. 検証

```bash
prx channel doctor irc
```

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `server` | `String` | *必須* | IRC サーバーのホスト名（例: `"irc.libera.chat"`） |
| `port` | `u16` | `6697` | IRC サーバーポート（TLS の場合 6697） |
| `nickname` | `String` | *必須* | IRC ネットワーク上のボットニックネーム |
| `username` | `String` | *nickname* | IRC ユーザー名（未設定の場合はニックネームがデフォルト） |
| `channels` | `[String]` | `[]` | 接続時に参加する IRC チャネル（例: `["#channel1", "#channel2"]`） |
| `allowed_users` | `[String]` | `[]` | 許可するニックネーム（大文字小文字区別なし）。空 = すべて拒否。`"*"` = すべて許可 |
| `server_password` | `String` | `null` | サーバーパスワード（ZNC などのバウンサー用） |
| `nickserv_password` | `String` | `null` | ニックネーム認証用の NickServ IDENTIFY パスワード |
| `sasl_password` | `String` | `null` | IRCv3 認証用の SASL PLAIN パスワード |
| `verify_tls` | `bool` | `true` | サーバーの TLS 証明書を検証 |

### 機能

- **TLS 暗号化** -- すべての接続はセキュリティのため TLS を使用
- **複数の認証方式** -- サーバーパスワード、NickServ IDENTIFY、SASL PLAIN（IRCv3）をサポート
- **マルチチャネルサポート** -- 複数のチャネルに同時に参加して応答
- **チャネルと DM サポート** -- チャネル PRIVMSG とダイレクトメッセージの両方を処理
- **プレーンテキスト出力** -- レスポンスは IRC 向けに自動調整（Markdown やコードフェンスなし）
- **スマートメッセージ分割** -- 長いメッセージは IRC の行長制限を尊重して分割
- **接続キープアライブ** -- サーバーの PING メッセージに応答し、デッド接続を検出（5 分の読み取りタイムアウト）
- **単調メッセージ ID** -- バーストトラフィック時のユニークなメッセージ順序付けを保証

### 制限事項

- IRC はプレーンテキストのみ。Markdown、HTML、リッチフォーマットはサポートされない
- メッセージは IRC の行長制限の対象（通常、プロトコルオーバーヘッドを含めて 512 バイト）
- 組み込みのメディアまたはファイル共有機能なし
- タイムアウト内にサーバーが PING への応答を受信しない場合、接続が切断される可能性あり
- 一部の IRC ネットワークにはアンチフラッド対策があり、ボットのレートが制限される場合あり
- ニック変更とネットワークスプリット後の再接続は処理されるが、一時的な中断が発生する場合あり

### トラブルシューティング

#### IRC サーバーに接続できない
- `server` ホスト名と `port` が正しいことを確認
- ポート 6697（TLS）がファイアウォールでブロックされていないことを確認
- 自己署名証明書を使用する場合は `verify_tls = false` を設定

#### ボットがチャネルに参加するが応答しない
- 送信者のニックネームが `allowed_users` に含まれていることを確認（大文字小文字区別なし）
- テスト用に `allowed_users = ["*"]` を設定してすべてのユーザーを許可
- ボットがチャネルで発言権限を持っていることを確認（ミュートまたはバンされていないこと）

#### NickServ 認証が失敗する
- `nickserv_password` が正しいことを確認
- ボットのニックネームは識別前に NickServ に登録されている必要あり
- 一部のネットワークでは NickServ の代わりに SASL 認証が必要。その場合は `sasl_password` を使用
