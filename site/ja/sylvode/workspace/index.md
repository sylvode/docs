---
title: ワークスペース管理
description: ワークスペースはSylvodeの最上位の組織単位です。ワークスペースの作成、設定、管理方法を説明します。
---
# ワークスペース管理

**ワークスペース**はSylvodeの最上位の組織単位です。各ワークスペースは独自のプロジェクト、メンバー、ラベル、ボットトークン、Webhook、ワークフローを持ち、ユーザーは複数のワークスペースに所属できます。

## ワークスペースの作成

ログイン後、**Workspace** を開き、次の項目を指定してワークスペースを作成します：

| フィールド | 必須 | 説明 |
|-------|----------|-------------|
| 名前 | はい | 表示名（例：「Engineering Team」） |
| スラッグ | はい | URLに使える識別子。Web UIでは名前から自動生成されます |

作成したユーザーがワークスペースの **owner** になります。

## ワークスペースの構造

```mermaid
graph TB
    WS["Workspace"]
    WS --> P1["Project A<br/>(key: PROJ)"]
    WS --> P2["Project B<br/>(key: API)"]
    WS --> M["Members<br/>owner · admin · member"]
    WS --> BOT["Bot tokens<br/>(opr_ prefix)"]
    WS --> WH["Webhooks"]
    WS --> WF["Workflows"]
    WS --> LB["Labels"]

    P1 --> I1["Issues"]
    P1 --> S1["Sprints"]
    P2 --> I2["Issues"]
    P2 --> S2["Sprints"]
```

ラベルはワークスペースごとに作成します。[ラベル](/ja/sylvode/issues/#labels)を参照してください。

## ワークスペースのページ

Web UIでは、ワークスペースの管理機能が次のページにまとめられています：

- **Projects** -- ワークスペースのプロジェクト。[プロジェクト](#projects)を参照。
- **Members** -- 既存ユーザーの追加、ロールの変更、メンバーの削除、ボットトークンの管理。[メンバー](#members)を参照。
- **Webhooks** -- 外部連携用の送信Webhookエンドポイント。
- **Workflows** -- カスタムワークフロー状態。[ワークフロー状態](/ja/sylvode/issues/#workflow)を参照。
- **Connections** -- ワークスペースのボットによる操作の記録（メタデータのみ）。
- **Flow** -- ワークスペースのFlowページ、ナビゲーター、Collections。
- **Settings** -- ワークスペースの名前変更（スラッグは読み取り専用で表示）または削除。

## APIアクセス

```bash
# List workspaces
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces

# Get workspace details
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>
```

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| POST | `/api/v1/workspaces` | ワークスペースを作成（`slug`、`name`） |
| GET | `/api/v1/workspaces` | ワークスペースを一覧表示 |
| GET | `/api/v1/workspaces/{id}` | ワークスペースを取得 |
| PUT | `/api/v1/workspaces/{id}` | `name` または `slug` を更新 |
| DELETE | `/api/v1/workspaces/{id}` | ワークスペースを削除 |

## Webhook {#webhooks}

ワークスペースのWebhookは、イベントをHTTPエンドポイントに配信します。配信には `X-Webhook-Signature: sha256=<hex>` でHMAC-SHA256の署名が付きます。Webhookは `/api/v1/workspaces/{workspace_id}/webhooks` で管理します。

Webhookが購読できるのは次の14イベントのみです。Webhookの作成時または更新時に、それ以外のイベント名はAPIによって拒否されます：

| 領域 | イベント |
|------|--------|
| イシュー | `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed` |
| コメント | `comment.created`, `comment.updated`, `comment.deleted` |
| ラベル | `label.added`, `label.removed` |
| スプリント | `sprint.started`, `sprint.completed` |
| AIタスク | `ai.task_completed`, `ai.task_failed` |

Web UIの **Webhooks** ページで選択できるのは `issue.created`、`issue.updated`、`comment.created` です。それ以外を購読するにはAPIを使用してください。各配信は1回だけ送信され、リクエストヘッダー、レスポンスステータス、ボディとともに記録されます。自動リトライはありません。配信記録は `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` で一覧表示できます。

すべての配信には、ヘッダー `Content-Type: application/json`、`User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)`、`X-Webhook-Signature`、`X-Webhook-Event`、`X-Webhook-Delivery` が付与されます。プライベートアドレスや内部アドレスに解決されるエンドポイントは、[`[outbound]`](../configuration/#outbound-requests) に記載されていない限り拒否されます。Sylvode Webhook は、これらの配信を受信してエージェントにディスパッチするレシーバーです。

## MCPアクセス

MCPサーバーと `sylvode` CLI は、設定ファイルの `mcp.workspace_id` で指定されたワークスペース内で動作し、ボットトークンは自身のワークスペースでのみ機能します。`projects.list` などのMCPツールはそのワークスペースを対象に動作し、呼び出しごとにワークスペースを選ぶことはできません。

## 次のステップ

- [プロジェクト](#projects) -- ワークスペースでプロジェクトを作成・管理
- [メンバーと権限](#members) -- メンバー、ロール、ボットトークン

---

## プロジェクト管理 {#projects}

**プロジェクト**はワークスペース内に存在し、イシュー、スプリント、フォーム、リソース、ガバナンス提案を含みます。各プロジェクトには**キー**（例：`API`、`FRONT`、`OPS2`）があり、イシュー識別子のプレフィックスになります。

### プロジェクトの作成

ワークスペースで **Projects** を開き、プロジェクトを作成します：

| フィールド | 必須 | 説明 | 例 |
|-------|----------|-------------|---------|
| 名前 | はい | 表示名 | 「Backend API」 |
| キー | はい | 英大文字と数字のみ | 「API」 |
| プロジェクトタイプ | いいえ | `code_project` などのシナリオタイプ | `code_project` |
| 説明 | いいえ | プロジェクトの概要 | 「REST API and business logic」 |

イシュー識別子は、キーとプロジェクトごとの連番を組み合わせたものです：`API-1`、`API-2` など。

プロジェクトはシナリオテンプレート（`scenario_template_key`）から作成することもでき、その場合はテンプレートのワークフロー、フォーム、リソースがインストールされます。`GET /api/v1/scenario-templates` でテンプレートを一覧表示できます。

### プロジェクトビュー

Web UIでは、プロジェクトごとに次のビューが用意されています：

- **Issues** -- フィルタと検索を備えたリストビュー。
- **Board** -- ワークフロー状態ごとに1つのカラムを持つカンバンビュー。
- **Cycles** -- スプリント計画。[スプリント](/ja/sylvode/issues/#sprints)を参照。
- **Forms** -- 汎用ビジネスフォームとそのレコード。

### APIリファレンス

```bash
# List projects in a workspace
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects

# Create a project
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"name": "Backend API", "key": "API"}'

# Get a project
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/projects/<project_id>
```

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/projects` | プロジェクトを作成（`key`、`name`。任意で `description`、`type_key`、`type_settings`、`scenario_template_key`） |
| GET | `/api/v1/workspaces/{workspace_id}/projects` | プロジェクトを一覧表示 |
| GET | `/api/v1/projects/{id}` | プロジェクトを取得 |
| PUT | `/api/v1/projects/{id}` | プロジェクトを更新 |
| DELETE | `/api/v1/projects/{id}` | プロジェクトを削除 |
| GET | `/api/v1/export/project/{id}` | プロジェクトをエクスポート |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | プロジェクトをインポート |

### MCPツール

| ツール | 必須パラメータ | 説明 |
|------|---------------------|-------------|
| `projects.list` | -- | ボットのワークスペースのプロジェクトを一覧表示 |
| `projects.get` | `project_id` | プロジェクトの詳細を取得 |
| `projects.create` | `key`, `name` | プロジェクトを作成 |
| `projects.update` | `project_id` | 名前、キー、説明、タイプを更新 |
| `projects.delete` | `project_id` | プロジェクトを削除 |

`sylvode` CLI では `projects list`、`projects get <ID>`、`projects create --key <KEY> --name <NAME>` を使用できます。[CLI](/ja/sylvode/cli/)を参照してください。

### 次のステップ

- [イシュー](/ja/sylvode/issues/) -- プロジェクトでイシューを作成・管理
- [メンバー](#members) -- ワークスペースロール

---

## メンバーと権限 {#members}

Sylvodeには2層のロールがあります：

- ユーザーアカウントの**システムロール**：`admin` または `user`。最初に作成されたアカウントが `admin` になります。システム管理者は **Admin → Users** でユーザーアカウントを管理します。
- 各メンバーシップの**ワークスペースロール**：`owner`、`admin`、`member` のいずれか。

### ワークスペースロール

| ロール | 割り当て方法 | できること |
|------|--------------------|----------------|
| **owner** | ワークスペースを作成したユーザー | adminができることすべてに加え、`admin` ロールの割り当てと変更。ownerのロールは変更できず、ownerを削除することもできません。 |
| **admin** | メンバーの追加時または編集時に選択 | メンバーの追加と削除、`member` ロールの変更、ボットトークンの作成と取り消し、ワークスペース設定の更新。adminは `admin` ロールを割り当てることも、他のadminを変更することもできません。 |
| **member** | メンバーの追加時または編集時に選択 | ワークスペースのプロジェクトでの作業。メンバーの追加や削除はできません。 |

### メンバーの追加

メンバーとして追加できるのは既存のユーザーアカウントです。Web UIにはメールによる招待機能はありません。**Workspace → Members** を開き、名前またはメールアドレスでユーザーを検索し、`admin` または `member` を選んで追加します。まだアカウントを持っていないユーザーは、先にシステム管理者が **Admin → Users** で作成する必要があります。

### メンバーの管理

メンバー一覧から、メンバーのロールを `admin` と `member` の間で変更したり（上記のルールに従います）、メンバーを削除したりできます。

### ユーザータイプ

ユーザーアカウントにはエンティティタイプがあります：

| タイプ | 説明 | 作成元 |
|------|-------------|------------|
| `human` | メールアドレスとパスワードでログインする人 | 最初の登録、またはシステム管理者 |
| `bot` | ボットトークンの背後にあるアイデンティティ | ボットトークンの作成 |

ボットトークンを作成すると、トークンの表示名を持つボットユーザーも作成されます。ボットユーザーはアクティビティフィードや監査ログに表示され、パスワードでログインすることはできません。

### ボットトークン {#bot-tokens}

ボットトークンを使うと、AIアシスタント、MCPサーバー、`sylvode` CLI、その他のツールからAPIを呼び出せます。各トークンは次の特徴を持ちます：

- `opr_` プレフィックスを持ち、作成時に一度だけ表示される
- 1つのワークスペースに属する
- **権限**を持つ：`read`（安全なHTTPメソッド）、`write`（安全でないメソッドを追加）、`admin`（ワークスペース管理者としても扱われる）。各権限はそれより前の権限を含み、デフォルトは `read`
- 1つの**トランスポートサーフェス**に紐付く：`rest`（デフォルト）、`mcp_http`、`mcp_sse`、`mcp_stdio`、`cli`、`cli_tools_call` のいずれか。作成時と異なるトランスポートで提示されたトークンはAPIによって拒否される
- 有効期限を設定できる

ボットトークンを作成・取り消しできるのは、ワークスペースのownerとadminのみです。

#### ボットトークンの作成

Web UIでは、**Workspace → Members** で表示名と権限を指定してトークンを作成します。これらのトークンはデフォルトの `rest` サーフェスを使うため、REST APIを直接呼び出すためのものです。

MCPサーバーやCLI用には、APIからトークンを作成し、使用するサーフェスを選びます。stdio MCPクライアントには `mcp_stdio`、共有MCPサーバーのクライアントには `mcp_http` または `mcp_sse`、`sylvode` CLI には `cli` を指定します：

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token of a workspace owner or admin>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
```

レスポンスには生の `token` が一度だけ含まれます。すぐにコピーしてください。

#### ボットトークンの使用

MCP stdioトランスポートまたはCLI用のトークンは、設定ファイルの `[mcp]` セクションに記載します：

```toml
[mcp]
bot_token = "opr_your_token_here"
workspace_id = "your-workspace-uuid"
```

共有HTTPまたはSSE MCPサーバーのクライアントは、自身のトークンを `Authorization: Bearer opr_...` で送信します。`rest` トークンはAPIに対して直接使用します：

```bash
curl -H "Authorization: Bearer opr_your_token_here" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

### APIリファレンス

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | メンバーを一覧表示 |
| POST | `/api/v1/workspaces/{workspace_id}/members` | メンバーを追加（`user_id`、`role`） |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | メンバーのロールを変更（`role`） |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | メンバーを削除 |
| GET | `/api/v1/workspaces/{workspace_id}/users` | 追加するユーザーを検索（`search`、`limit`） |
| GET | `/api/v1/workspaces/{workspace_id}/bots` | ボットトークンを一覧表示 |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | ボットトークンを作成（`name`。任意で `permissions`、`transport_surface`、`expires_at`） |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | ボットトークンを取り消し |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | ボット操作の記録（メタデータのみ）を一覧表示 |

### MCPツール

| ツール | 説明 |
|------|-------------|
| `members.list` | ワークスペースのメンバーとそのロールを一覧表示 |
| `bot_operation_logs.list` | ボット操作の記録（メタデータのみ）を一覧表示 |

### 次のステップ

- [ワークスペース管理](/ja/sylvode/workspace/) -- ワークスペースの設定
- [MCPサーバー](/ja/sylvode/mcp-server/) -- AIアシスタントでボットトークンを使用
