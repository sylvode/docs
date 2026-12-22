---
title: 認証
description: OAuth2 フローとプロバイダープロファイルを含む PRX 認証システムの概要
---
# 認証

PRX は LLM プロバイダー、API アクセス、ノード間通信のために複数の認証メカニズムをサポートします。認証システムは OAuth2 フロー、API キー管理、プロバイダー固有の認証を処理します。

## 概要

PRX の認証は複数のレベルで動作します:

| レベル | メカニズム | 目的 |
|-------|-----------|---------|
| プロバイダー認証 | OAuth2 / API キー | LLM プロバイダーとの認証 |
| ゲートウェイ認証 | Bearer トークン | API クライアントの認証 |
| ノード認証 | Ed25519 ペアリング | 分散ノードの認証 |

## プロバイダー認証

各 LLM プロバイダーにはそれぞれの認証方式があります:

- **API キー** -- リクエストヘッダーで渡される静的キー（ほとんどのプロバイダー）
- **OAuth2** -- ブラウザベースの認可フロー（Anthropic、Google、GitHub Copilot）
- **AWS IAM** -- Bedrock 用のロールベース認証

## 設定

```toml
[auth]
default_method = "api_key"

[auth.oauth2]
redirect_port = 8400
token_cache_path = "~/.local/share/prx/tokens"
```

## 関連ページ

- [OAuth2 フロー](#oauth2)
- [プロバイダープロファイル](#profiles)
- [シークレット管理](/ja/prx/security/#secrets)

---

## OAuth2 フロー {#oauth2}

PRX はブラウザベースの認証をサポートするプロバイダー向けに OAuth2 認可フローを実装しています。これにより、ユーザーは API キーを手動で管理することなく認証できます。

### サポートされるフロー

#### 認可コードフロー

Anthropic（Claude Code）、Google Gemini CLI、Minimax で使用:

1. PRX がプロバイダーの認可 URL へブラウザを開く
2. ユーザーが権限を付与
3. プロバイダーが PRX のローカルコールバックサーバーにリダイレクト
4. PRX が認可コードをアクセストークンとリフレッシュトークンに交換
5. トークンがセキュアに保存されて将来使用

#### デバイスコードフロー

GitHub Copilot で使用:

1. PRX がプロバイダーにデバイスコードをリクエスト
2. ユーザーが URL にアクセスしてデバイスコードを入力
3. PRX が認可完了をポーリング
4. 認可されるとトークンを受信して保存

### トークン管理

PRX は以下を自動的に処理します:

- 繰り返しの認可を避けるためのトークンキャッシュ
- アクセストークン期限切れ時のリフレッシュトークンローテーション
- トークンのセキュア保存（保存時暗号化）

### 設定

```toml
[auth.oauth2]
redirect_port = 8400
token_cache_path = "~/.local/share/prx/tokens"
auto_refresh = true
```

### CLI コマンド

```bash
prx auth login anthropic    # Anthropic の OAuth2 フローを開始
prx auth login copilot      # Copilot のデバイスコードフローを開始
prx auth status              # すべてのプロバイダーの認証ステータスを表示
prx auth logout anthropic   # Anthropic のトークンを取り消し
```

### 関連ページ

- [認証概要](/ja/prx/auth/)
- [プロバイダープロファイル](#profiles)

---

## プロバイダープロファイル {#profiles}

プロバイダープロファイルを使用すると、同じプロバイダーに対して複数の認証コンテキストを設定できます。個人用と仕事用で別々のアカウントがある場合や、開発用と本番用の API キーを切り替える場合に便利です。

### 概要

プロファイルは以下を含む名前付き設定です:

- プロバイダー識別子
- 認証情報（API キーまたは OAuth2 トークン）
- モデルプリファレンス
- レート制限オーバーライド

### 設定

```toml
[[auth.profiles]]
name = "personal"
provider = "anthropic"
api_key = "sk-ant-personal-..."
default_model = "claude-haiku"

[[auth.profiles]]
name = "work"
provider = "anthropic"
api_key = "sk-ant-work-..."
default_model = "claude-sonnet-4-6"
```

### プロファイルの切り替え

```bash
# 特定のプロファイルを使用
prx chat --profile work

# デフォルトプロファイルを設定
prx auth set-default work

# プロファイル一覧
prx auth profiles
```

### 環境変数

プロファイルは認証情報に環境変数を参照できます:

```toml
[[auth.profiles]]
name = "ci"
provider = "anthropic"
api_key = "${ANTHROPIC_API_KEY}"
```

### 関連ページ

- [認証概要](/ja/prx/auth/)
- [OAuth2 フロー](#oauth2)
- [シークレット管理](/ja/prx/security/#secrets)

---

## アイデンティティ管理 {#identity}

PRX のアイデンティティシステムは、すべてのエージェント操作に対してワークスペースレベルとユーザーレベルのスコープを提供します。マルチテナントデプロイメントでは、アイデンティティコンテキストが特定のセッションがアクセスできるメモリ、設定、ツール、リソースを決定します。アイデンティティモジュールはアクセス制御、監査ログ、パーソナライゼーションの基盤です。

### 概要

すべての PRX セッションは以下を含むアイデンティティコンテキスト内で動作します:

| コンポーネント | 説明 |
|-----------|-------------|
| **ユーザー** | エージェントと対話する人間またはボット |
| **ワークスペース** | ユーザー、設定、データをグループ化する論理的な境界 |
| **セッション** | ユーザーとエージェント間の単一の会話 |
| **プリンシパル** | アクセス制御の決定に使用される有効なアイデンティティ |

```
┌─────────────────────────────────────────┐
│              Workspace: "acme"          │
│                                         │
│  ┌──────────┐  ┌──────────┐            │
│  │ User: A  │  │ User: B  │  ...       │
│  │          │  │          │            │
│  │ Sessions │  │ Sessions │            │
│  │ Memories │  │ Memories │            │
│  │ Config   │  │ Config   │            │
│  └──────────┘  └──────────┘            │
│                                         │
│  Shared: workspace config, tools, keys │
└─────────────────────────────────────────┘
```

### 設定

#### ワークスペースセットアップ

```toml
[identity]
# Enable multi-tenant identity scoping.
enabled = true

# Default workspace for sessions that do not specify one.
default_workspace = "default"

# Allow users to create new workspaces.
allow_workspace_creation = true

# Maximum workspaces per deployment.
max_workspaces = 100
```

#### ユーザープロファイル

ユーザープロファイルはユーザーごとのプリファレンスとメタデータを保存します:

```toml
[identity.profiles]
# Storage backend for user profiles: "memory" | "sqlite" | "postgres"
backend = "sqlite"
path = "~/.local/share/prx/identities.db"
```

#### ワークスペース設定

各ワークスペースは独自の設定オーバーレイを持つことができます:

```toml
# config.toml でのワークスペース固有のオーバーライド
[workspaces.acme]
display_name = "ACME Corp"
default_provider = "openai"
default_model = "gpt-4o"

[workspaces.acme.memory]
backend = "postgres"

[workspaces.acme.security.tool_policy]
default = "supervised"
```

### アイデンティティコンテキスト

`IdentityContext` 構造体はリクエストパイプライン全体を通じて伝播されます。含まれるフィールド: `user_id`、`display_name`、`workspace_id`、`session_id`、`role`（Owner/Admin/Member/Guest）、`channel`、任意の `metadata`。

アイデンティティコンテキストはすべてのレイヤーを通じて伝播します: ゲートウェイが受信リクエストからコンテキストを抽出し、エージェントループがメモリとツールアクセスのスコープに使用し、メモリシステムがワークスペースとユーザーでデータをネームスペース化し、コスト追跡が使用量を帰属させ、監査ログがアクターを記録します。

### マルチテナンシー

PRX は複数の組織が単一の PRX インスタンスを共有するマルチテナントデプロイメントをサポートします。テナント境界はワークスペースレベルで強制されます:

#### データ分離

| リソース | 分離レベル |
|----------|----------------|
| メモリ | ワークスペースごと + ユーザーごと |
| 設定 | グローバルデフォルト上のワークスペースごとオーバーレイ |
| ツールポリシー | ワークスペースごとのオーバーライド |
| シークレット | ワークスペースごとの vault |
| コスト予算 | ワークスペースごとの制限 |
| 監査ログ | ワークスペースごとのフィルタリング |

#### クロスワークスペースアクセス

デフォルトでは、ユーザーは自分のワークスペース内のリソースのみアクセスできます。クロスワークスペースアクセスには明示的な設定が必要です:

```toml
[identity.cross_workspace]
# Allow workspace admins to access other workspaces.
admin_cross_access = false

# Allow specific users to access multiple workspaces.
[[identity.cross_workspace.grants]]
user_id = "shared-bot"
workspaces = ["acme", "beta-corp"]
role = "member"
```

### ユーザー解決

PRX は通信チャネルに応じて異なる方法でユーザーアイデンティティを解決します:

| チャネル | アイデンティティソース | ユーザー ID 形式 |
|---------|----------------|----------------|
| Telegram | Telegram ユーザー ID | `telegram:<user_id>` |
| Discord | Discord ユーザー ID | `discord:<user_id>` |
| Slack | Slack ユーザー ID | `slack:<workspace_id>:<user_id>` |
| CLI | システムユーザー名 | `cli:<username>` |
| API/Gateway | Bearer トークン / API キー | `api:<key_hash>` |
| WeChat | WeChat OpenID | `wechat:<open_id>` |
| QQ | QQ 番号 | `qq:<qq_number>` |

#### 初回接触登録

新しいユーザーが PRX と初めて対話すると、アイデンティティレコードが自動的に作成されます: チャネルアダプターがユーザー識別子を抽出し、デフォルト設定でプロファイルを作成し、`Member` ロールで `default_workspace` にユーザーを割り当てます。

#### 手動ユーザー管理

```bash
# 既知の全ユーザーを一覧
prx identity list

# ユーザーの詳細を表示
prx identity info telegram:123456

# ユーザーをワークスペースに割り当て
prx identity assign telegram:123456 --workspace acme --role admin

# ワークスペースからユーザーを削除
prx identity remove telegram:123456 --workspace acme

# ユーザーメタデータを設定
prx identity set telegram:123456 --key language --value en
```

### ワークスペース管理

```bash
# 全ワークスペースを一覧
prx workspace list

# 新しいワークスペースを作成
prx workspace create acme --display-name "ACME Corp"

# ワークスペースの詳細を表示
prx workspace info acme

# ワークスペース設定を変更
prx workspace config acme --set default_provider=anthropic

# ワークスペースを削除（確認が必要）
prx workspace delete acme --confirm
```

### ユーザープロファイル

ユーザープロファイルはエージェントの動作をパーソナライズするプリファレンスを保存します:

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `user_id` | string | 一意の識別子 |
| `display_name` | string | 人が読める名前 |
| `language` | string | 優先言語（ISO 639-1） |
| `timezone` | string | 優先タイムゾーン（IANA 形式） |
| `role` | enum | ワークスペースロール（owner、admin、member、guest） |
| `preferences` | map | キーバリュープリファレンス（モデル、冗長度など） |
| `created_at` | datetime | 初回対話のタイムスタンプ |
| `last_seen_at` | datetime | 最新の対話タイムスタンプ |

#### システムプロンプトでのプロファイルアクセス

エージェントのシステムプロンプトにはテンプレート変数を通じてユーザープロファイル情報を含めることができます（例: <code v-pre>{{identity.display_name}}</code>、<code v-pre>{{identity.language}}</code>）。これらはプロンプトが LLM に送信される前にアイデンティティコンテキストから解決されます。

### ロールベースアクセス制御

ワークスペースロールはユーザーが実行できるアクションを決定します:

| 権限 | Owner | Admin | Member | Guest |
|------------|-------|-------|--------|-------|
| エージェント利用（チャット） | 可 | 可 | 可 | 可 |
| メモリ保存 | 可 | 可 | 可 | 不可 |
| ツール設定 | 可 | 可 | 不可 | 不可 |
| ユーザー管理 | 可 | 可 | 不可 | 不可 |
| ワークスペース管理 | 可 | 不可 | 不可 | 不可 |
| 監査ログ閲覧 | 可 | 可 | 不可 | 不可 |

### 統合ポイント

`identity.enabled = true` の場合、すべてのメモリ操作は `workspace:{workspace_id}:user:{user_id}:{key}` でスコープされ、データ分離を保証します。ツールポリシーはワークスペースごとにオーバーライドでき、トークン使用量はユーザーごとのコスト報告のためにアイデンティティコンテキストに帰属されます。

### セキュリティノート

- **アイデンティティ偽装** -- アイデンティティシステムはチャネルアダプターがユーザーを正しく識別することを信頼します。チャネル認証が適切に設定されていることを確認してください（ボットトークン、OAuth など）。
- **ワークスペース分離** -- ワークスペース境界はアプリケーションロジックで強制されます。基盤となるストレージ（SQLite、Postgres）はデータベースレベルの分離を提供しません。スコープロジックのバグはデータ漏洩の可能性があります。
- **ゲストアクセス** -- ゲストはデフォルトで最小限の権限を持ちます。公開エージェントを有効にする場合はゲストロールの設定を確認してください。
- **プロファイルデータ** -- ユーザープロファイルには個人情報が含まれる場合があります。プライバシーポリシーと適用される規制に従って取り扱ってください。
- **クロスワークスペース付与** -- クロスワークスペースアクセスは控えめに付与してください。各付与は侵害されたアカウントの影響範囲を拡大します。

### 関連ページ

- [認証概要](/ja/prx/auth/)
- [OAuth2 フロー](#oauth2)
- [プロバイダープロファイル](#profiles)
- [セキュリティ概要](/ja/prx/security/)
- [ポリシーエンジン](/ja/prx/security/policy-engine)
- [メモリシステム](/ja/prx/memory/)
