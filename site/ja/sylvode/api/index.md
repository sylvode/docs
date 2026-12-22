---
title: REST API 概要
description: "Sylvodeはワークスペース、プロジェクト、イシュー、ガバナンス、フォーム、Flowなどを扱うREST APIを/api/v1以下で公開しています。レスポンスエンベロープ、エラーコード、ページネーション、ヘルスチェックについて説明します。"
---
# REST API 概要

Sylvodeは**Rust**と**Axum**で構築されたREST APIを提供します。すべてのルートは`/api/v1`以下にあり、これに加えてバージョンなしの`/health`と`/ready`があります。リクエストとレスポンスはJSONで、リクエストはJWTアクセストークンまたはワークスペースのボットトークンで認証します。

## ベースURL

```
http://localhost:8081/api/v1
```

`8081`は同梱のcomposeスタックが公開するAPIポートであり、API自身のデフォルトのリッスンポートでもあります。フロントエンドのnginxが`/api`をAPIにプロキシするため、フロントエンド経由では同じAPIに`http://localhost:3000/api/v1`でアクセスできます。プロダクションデプロイメントでは通常、フロントエンドのURLを通じて公開します。

## レスポンスフォーマット

レスポンスは1種類のJSONエンベロープを使用します。

### 成功

```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

### エラー

```json
{
  "code": 400,
  "message": "Detailed error description"
}
```

::: warning HTTPステータス
エラーはエンベロープ内で報告されます。APIレスポンスのHTTPステータスは成功時もエラー時も`200`なので、HTTPステータスではなく`code`を確認してください。
:::

エンベロープのエラーコード：

| コード | 意味 |
|------|---------|
| 400 | 不正なリクエスト（バリデーションエラー） |
| 401 | 未認証（トークンがないか無効） |
| 403 | 禁止（権限不足） |
| 404 | 見つからない |
| 409 | 競合（例：登録済みのメールアドレス） |
| 500 | 内部エラーまたはデータベースエラー |

Flowやその他の新しいエンドポイントは、エラーエンベロープに安定した`error_code`文字列と、必要に応じて`details`オブジェクトを追加します。

## APIカテゴリ

すべてのパスは`/api/v1`からの相対パスです：

| カテゴリ | パス | 説明 |
|----------|-------|-------------|
| [認証](#authentication) | `/auth/*` | 登録、ログイン、リフレッシュ、ログアウト、現在のユーザー |
| 管理 | `/admin/*` | ユーザー管理と統計（システム管理者） |
| ワークスペースとメンバー | `/workspaces`, `/workspaces/{id}/members`, `/workspaces/{id}/users` | ワークスペース、メンバー、ユーザー検索 |
| ボットトークン | `/workspaces/{id}/bots`, `/workspaces/{id}/bot-operation-logs` | ボットトークン管理と操作記録 |
| プロジェクト | `/workspaces/{id}/projects`, `/projects/{id}` | プロジェクトCRUD、リソース、コンテキスト、プラグイン |
| イシュー | `/projects/{id}/issues`, `/issues/{id}`, `/issues/by-identifier/{identifier}` | イシューCRUD、コメント、ラベル、アクティビティ |
| ボード | `/projects/{id}/board` | カンバンボードのデータ |
| ワークフロー | `/workspaces/{id}/workflows`, `/workflows/*`, `/workflow-states/*` | カスタムワークフロー |
| スプリント | `/projects/{id}/sprints`, `/sprints/{id}` | スプリントCRUD |
| ラベル | `/workspaces/{id}/labels`, `/labels/{id}` | ラベルCRUD |
| 検索 | `/search` | イシュー、プロジェクト、コメントを対象とした部分文字列検索 |
| ガバナンス | `/proposals/*`, `/decisions/*`, `/governance/*`, `/trust-scores/*`, `/vetoers`, `/impact-reviews/*`, `/proposal-templates/*` | ガバナンスセンター |
| AI | `/projects/{id}/ai-participants/*`, `/projects/{id}/ai/tasks`, `/ai/callbacks/*` | AI参加者、タスク、コールバック |
| フォーム | `/forms/*`, `/form-records/*`, `/form-views/*`, `/form-attachments/*` | 万能フォーム |
| Flow | `/workspaces/{id}/features/flow`, `/flow/*`, `/collab/*` | Flowオブジェクトとコラボレーション |
| ファイル | `/upload`, `/uploads/*` | ファイルのアップロードとダウンロード |
| Webhook | `/workspaces/{id}/webhooks/*` | Webhook CRUDと配信記録 |
| 通知 | `/notifications/*` | アプリ内通知 |

コアモジュールのエンドポイントについては[エンドポイントリファレンス](#endpoints)を参照してください。

## コンテンツタイプ

`POST`、`PUT`、`PATCH`リクエストは`Content-Type: application/json`を送信します。ただし、ファイルアップロードは`multipart/form-data`を使用します。

## ページネーション

ページネーション対応のリストエンドポイントは`page`と`per_page`を受け取ります：

```bash
curl "http://localhost:8081/api/v1/projects/<id>/issues?page=1&per_page=20" \
  -H "Authorization: Bearer <token>"
```

イシューの場合、`per_page`のデフォルトは15で、上限は100です。

## 検索

検索エンドポイントは、大文字と小文字を区別しない部分文字列マッチでイシュー、プロジェクト、コメントを検索します：

```bash
curl "http://localhost:8081/api/v1/search?q=authentication" \
  -H "Authorization: Bearer <token>"
```

## ヘルスチェック

次の2つのエンドポイントは認証を必要としません：

```bash
# Liveness: {"code":0,"message":"success","data":{"status":"ok","service":"api"}}
curl http://localhost:8081/health

# Readiness: pings the database
curl http://localhost:8081/ready
```

## 次のステップ

- [認証](#authentication) -- JWT認証とボットトークン
- [エンドポイントリファレンス](#endpoints) -- エンドポイント一覧
- [MCPサーバー](/ja/sylvode/mcp-server/) -- 140ツールを備えたAIフレンドリーなインターフェース

---

## 認証 {#authentication}

Sylvodeはユーザー向けに**JWTのアクセストークンとリフレッシュトークン**を、AIアシスタント、MCPサーバー、`sylvode` CLI、その他の自動化向けに**ボットトークン**を使用します。

### ユーザー認証（JWT）

#### 登録

`POST /api/v1/auth/register`は`email`、`name`、`password`（8文字以上）を受け取ります：

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "Jane Doe",
    "password": "SecurePassword123"
  }'
```

レスポンス：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "Jane Doe",
      "role": "admin"
    },
    "tokens": {
      "access_token": "eyJ...",
      "refresh_token": "eyJ...",
      "token_type": "Bearer",
      "access_expires_in": 1296000,
      "refresh_expires_in": 1728000
    }
  }
}
```

レスポンスはアクセストークンとリフレッシュトークンをCookieとしても設定します。

::: tip 登録できるユーザー
データベースにユーザーが1人もいない間は登録が開放されており、新しいアカウントにはシステムロール`admin`が付与されます。それ以降は、リクエストにシステム管理者のアクセストークンが必要になり、新しいアカウントにはロール`user`が付与されます。Web UIにはサインアップページがなく、管理者が**Admin → Users**でアカウントを作成します。
:::

#### ログイン

```bash
curl -X POST http://localhost:8081/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123"
  }'
```

レスポンスは登録時のレスポンスと同じ形式で、`role`を含む`user`と`tokens`を返します。ボットユーザーはログインできません。

#### アクセストークンの使用

アクセストークンは`Authorization`ヘッダーで送信します：

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/workspaces
```

#### トークンのリフレッシュ

アクセストークンの期限が切れたら、リフレッシュトークンを使って新しいペアを取得します。リフレッシュトークンはリクエストボディで送るか、ブラウザからは`refresh_token` Cookieとして送ることができます：

```bash
curl -X POST http://localhost:8081/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "eyJ..."}'
```

#### 現在のユーザー

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/auth/me
```

`role`（`admin`または`user`）を含む現在のユーザーを返します。

### トークン設定

トークンの署名と有効期間は、環境変数ではなく設定ファイルの`[auth]`セクションで設定します：

| キー | デフォルト | 説明 |
|-----|---------|-------------|
| `jwt_secret` | なし（**必須**） | すべてのアクセストークンとリフレッシュトークンに署名します。16文字以上で、64文字の16進数を推奨 |
| `access_ttl_seconds` | `1296000`（15日） | アクセストークンの有効期間 |
| `refresh_ttl_seconds` | `1728000`（20日） | リフレッシュトークンの有効期間 |

```toml
[auth]
jwt_secret = "<output of openssl rand -hex 32>"
access_ttl_seconds = 86400
refresh_ttl_seconds = 1728000
```

::: danger プロダクションセキュリティ
`jwt_secret`は`openssl rand -hex 32`で生成し、秘密にしてください。変更すると発行済みのすべてのトークンが無効になります。プレースホルダーの値は起動時に拒否されます。
:::

### ボットトークン認証

ボットトークンはAIアシスタントと自動化ツールを認証します。1つのワークスペースに属し、`opr_`プレフィックスを使用します。

#### ボットトークンの作成

ワークスペースのオーナーと管理者は、Web UI（**Workspace → Members**）またはAPIでボットトークンを作成します：

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "rest"}'
```

レスポンスには生の`token`が一度だけ含まれます。

#### ボットトークンの使用

ボットトークンはアクセストークンと同じ方法で送信します：

```bash
curl -H "Authorization: Bearer opr_abc123..." \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

#### ボットトークンのプロパティ

| プロパティ | 説明 |
|----------|-------------|
| プレフィックス | `opr_` |
| スコープ | 1つのワークスペース |
| 権限 | `read`（安全なHTTPメソッド。デフォルト）、`write`（安全でないメソッドを追加）、`admin`（ワークスペース管理者としても扱われる） |
| トランスポートサーフェス | `rest`（デフォルト）、`mcp_http`、`mcp_sse`、`mcp_stdio`、`cli`、`cli_tools_call`のいずれか。それ以外のトランスポートではトークンは拒否されます |
| 有効期限 | 任意の`expires_at` |
| アイデンティティ | ボットユーザーを作成し、操作はそのボットの名前で記録されます |

Web UIで作成したトークンは`rest`サーフェスを使用します。MCPサーバーとCLIについては[ボットトークン](/ja/sylvode/workspace/#bot-tokens)を参照してください。

### 認証エンドポイントまとめ

| エンドポイント | メソッド | 説明 |
|----------|--------|-------------|
| `/api/v1/auth/register` | POST | アカウントを作成。ユーザーが 1 人も存在しない間は誰でも利用でき、それ以降はシステム管理者のトークンが必要 |
| `/api/v1/auth/login` | POST | ログインしてトークンを取得 |
| `/api/v1/auth/refresh` | POST | トークンペアをリフレッシュ |
| `/api/v1/auth/logout` | POST | ログアウト |
| `/api/v1/auth/me` | GET | 現在のユーザー |
| `/api/v1/auth/me/profile` | PUT | 名前、メールアドレス、アバターを更新 |
| `/api/v1/auth/me/password` | PUT | パスワードを変更 |
| `/api/v1/auth/me/preferences` | GET, PUT | 通知設定 |

### 次のステップ

- [エンドポイントリファレンス](#endpoints) -- エンドポイント一覧
- [MCPサーバー](/ja/sylvode/mcp-server/) -- MCPでのボットトークン
- [メンバーと権限](/ja/sylvode/workspace/#members) -- ロール

---

## APIエンドポイントリファレンス {#endpoints}

このページではコアモジュールのエンドポイントを一覧にしています。特に記載がない限り、すべてのパスは`/api/v1`以下にあり、明記したものを除きすべて認証が必要です。フォーム、Flow、プラグイン、プロジェクトタイプ、シナリオテンプレートにはここに載っていない追加のエンドポイントがあります。すべてのルートは`apps/api/src/main.rs`で登録されています。

パスパラメーターは`{name}`の形式で表記します。

### 認証

| メソッド | エンドポイント | 説明 | 認証 |
|--------|----------|-------------|------|
| POST | `/api/v1/auth/register` | アカウントを作成。ユーザーが存在しない間のみ開放 | 最初のアカウント以降は管理者トークン |
| POST | `/api/v1/auth/login` | ログインしてトークンを取得 | 不要 |
| POST | `/api/v1/auth/refresh` | トークンペアをリフレッシュ | 不要（リフレッシュトークン） |
| POST | `/api/v1/auth/logout` | ログアウト | -- |
| GET | `/api/v1/auth/me` | 現在のユーザー | 必要 |
| PUT | `/api/v1/auth/me/profile` | プロフィールを更新 | 必要 |
| PUT | `/api/v1/auth/me/password` | パスワードを変更 | 必要 |
| GET, PUT | `/api/v1/auth/me/preferences` | 通知設定 | 必要 |

### ワークスペース

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces` | ユーザーのワークスペースを一覧表示 |
| POST | `/api/v1/workspaces` | ワークスペースを作成（`slug`、`name`） |
| GET | `/api/v1/workspaces/{id}` | ワークスペースを取得 |
| PUT | `/api/v1/workspaces/{id}` | ワークスペースを更新 |
| DELETE | `/api/v1/workspaces/{id}` | ワークスペースを削除 |
| GET | `/api/v1/workspaces/{workspace_id}/activities` | ワークスペースのアクティビティフィード |

### ワークスペースメンバー

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | メンバーを一覧表示 |
| POST | `/api/v1/workspaces/{workspace_id}/members` | メンバーを追加（`user_id`、`role`） |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | メンバーのロールを変更 |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | メンバーを削除 |
| GET | `/api/v1/workspaces/{workspace_id}/users` | 追加するユーザーを検索 |

### ボットトークン

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/bots` | ボットトークンを一覧表示 |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | ボットトークンを作成 |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | ボットトークンを失効 |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | ボットの操作記録 |

### プロジェクト

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/projects` | プロジェクトを一覧表示 |
| POST | `/api/v1/workspaces/{workspace_id}/projects` | プロジェクトを作成 |
| GET | `/api/v1/projects/{id}` | プロジェクトを取得 |
| PUT | `/api/v1/projects/{id}` | プロジェクトを更新 |
| DELETE | `/api/v1/projects/{id}` | プロジェクトを削除 |
| GET | `/api/v1/projects/{project_id}/activities` | プロジェクトのアクティビティフィード |
| GET | `/api/v1/projects/{project_id}/board` | カンバンボードのデータ |
| GET | `/api/v1/export/project/{id}` | プロジェクトをエクスポート |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | プロジェクトをインポート |

### イシュー（ワークアイテム）

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/issues` | イシューを一覧表示（`page`、`per_page`、`state`、`assignee_id`、`priority`、`label_ids`、`sort_by`、`sort_order`） |
| POST | `/api/v1/projects/{project_id}/issues` | イシューを作成 |
| GET | `/api/v1/issues/{id}` | UUIDでイシューを取得 |
| GET | `/api/v1/issues/by-identifier/{identifier}` | 識別子（例：`API-42`）でイシューを取得 |
| PUT | `/api/v1/issues/{id}` | イシューを更新 |
| DELETE | `/api/v1/issues/{id}` | イシューを削除 |
| GET | `/api/v1/issues/{issue_id}/activities` | イシューのアクティビティフィード |
| GET | `/api/v1/my/issues` | 現在のユーザーのイシュー |

#### イシューのフィールド（作成/更新）

```json
{
  "title": "string (required on create)",
  "description": "string",
  "state": "a state key of the project's effective workflow",
  "priority": "low | medium | high | urgent",
  "assignee_id": "uuid",
  "sprint_id": "uuid",
  "due_at": "date-time"
}
```

### コメント

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/issues/{issue_id}/comments` | イシューのコメントを一覧表示 |
| POST | `/api/v1/issues/{issue_id}/comments` | コメントを作成（`content`、任意で`mentions`） |
| PUT | `/api/v1/comments/{id}` | コメントを更新 |
| DELETE | `/api/v1/comments/{id}` | コメントを削除 |

### ラベル

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/labels` | ワークスペースのラベルを一覧表示 |
| POST | `/api/v1/workspaces/{workspace_id}/labels` | ラベルを作成 |
| GET | `/api/v1/projects/{project_id}/labels` | プロジェクトで使用できるラベル |
| PUT | `/api/v1/labels/{id}` | ラベルを更新 |
| DELETE | `/api/v1/labels/{id}` | ラベルを削除 |
| GET | `/api/v1/issues/{issue_id}/labels` | イシューのラベルを一覧表示 |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | イシューにラベルを追加 |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | 複数のラベルを追加（`label_ids`） |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | イシューからラベルを削除 |

### スプリント

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/sprints` | スプリントを一覧表示 |
| POST | `/api/v1/projects/{project_id}/sprints` | スプリントを作成 |
| PUT | `/api/v1/sprints/{id}` | スプリントを更新 |
| DELETE | `/api/v1/sprints/{id}` | スプリントを削除 |

### ワークフロー

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET, POST | `/api/v1/workspaces/{workspace_id}/workflows` | ワークフローの一覧表示または作成 |
| GET, PUT, DELETE | `/api/v1/workflows/{workflow_id}` | ワークフローの取得、更新、削除 |
| GET, POST | `/api/v1/workflows/{workflow_id}/states` | 状態の一覧表示または追加 |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | 状態の並べ替え |
| PUT, DELETE | `/api/v1/workflow-states/{state_id}` | 状態の更新または削除 |
| PUT | `/api/v1/projects/{project_id}/workflow` | プロジェクトにワークフローを割り当て |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | プロジェクトの有効なワークフロー |

### 提案

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/proposals` | 提案を一覧表示（`status`、`proposal_type`、`domain`、`page`、`per_page`、`sort`） |
| POST | `/api/v1/proposals` | 提案を作成 |
| GET, PATCH, DELETE | `/api/v1/proposals/{id}` | 提案の取得、更新、削除（更新と削除は`draft`の間のみ） |
| POST | `/api/v1/proposals/{id}/submit` | 下書きを提出（作成者） |
| POST | `/api/v1/proposals/{id}/start-voting` | 投票を開始（作成者） |
| POST | `/api/v1/proposals/{id}/archive` | アーカイブ（作成者または管理者） |
| GET, POST | `/api/v1/proposals/{id}/votes` | 投票の一覧表示または投票（`choice`、`reason`） |
| DELETE | `/api/v1/proposals/{id}/votes/mine` | 自分の投票を取り消す |
| GET, POST | `/api/v1/proposals/{id}/comments` | 提案コメントの一覧表示または追加 |
| GET, POST | `/api/v1/proposals/{id}/issues` | イシューの一覧表示またはリンク |
| DELETE | `/api/v1/proposals/{proposal_id}/issues/{issue_id}` | イシューのリンクを解除 |
| GET | `/api/v1/proposals/{id}/decision` | 提案の決定 |
| GET | `/api/v1/proposals/{id}/timeline`, `/api/v1/proposals/{id}/chain` | タイムラインとチェーン |

### 拒否権

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET, POST, DELETE | `/api/v1/proposals/{id}/veto` | 拒否権の取得、行使、取り下げ |
| POST | `/api/v1/proposals/{id}/veto/escalation` | 拒否権をエスカレーション（提案の作成者） |
| POST | `/api/v1/proposals/{id}/veto/escalation/vote` | エスカレーションに投票（`overturn`） |
| GET, POST, DELETE | `/api/v1/vetoers` | 拒否権保持者の一覧表示、付与、取り消し |

### ガバナンスと決定

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET, PUT | `/api/v1/governance/config` | プロジェクトごとのガバナンス設定（`project_id`） |
| GET | `/api/v1/governance/audit-logs` | ガバナンスの監査ログ |
| GET | `/api/v1/decisions` | 決定を一覧表示 |
| GET | `/api/v1/decisions/{id}` | 決定を取得 |
| GET | `/api/v1/decisions/analytics` | 決定の分析 |
| GET, POST, PATCH, DELETE | `/api/v1/proposals/{id}/impact-review` | 提案の影響レビュー |
| GET | `/api/v1/impact-reviews` | 影響レビューを一覧表示 |
| GET, POST, PUT, DELETE | `/api/v1/proposal-templates`, `/api/v1/proposal-templates/{id}` | 提案テンプレート |

### 信頼スコア

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/trust-scores` | 信頼スコアを一覧表示 |
| GET | `/api/v1/trust-scores/{user_id}` | ユーザーの信頼スコア |
| GET | `/api/v1/trust-scores/{user_id}/history` | ユーザーのスコア履歴 |
| GET | `/api/v1/trust-scores/{user_id}/{domain}` | 1つのドメインにおけるユーザーのスコア |
| GET, POST | `/api/v1/trust-scores/appeals` | 異議申し立ての一覧表示または提出（`log_id`、`reason`） |
| GET, PATCH, DELETE | `/api/v1/trust-scores/appeals/{id}` | 異議申し立ての取得、審査、削除 |

### AI参加者とタスク

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET, POST | `/api/v1/projects/{project_id}/ai-participants` | AI参加者の一覧表示または登録 |
| GET, PATCH, DELETE | `/api/v1/projects/{project_id}/ai-participants/{id}` | AI参加者の取得、更新、削除 |
| GET | `/api/v1/projects/{project_id}/ai-participants/{id}/stats` | AI参加者の統計 |
| GET, POST | `/api/v1/projects/{project_id}/ai/tasks` | AIタスクの一覧表示または作成 |
| POST | `/api/v1/ai/callbacks/task/{task_id}/progress` | タスクの進捗を報告 |
| POST | `/api/v1/ai/callbacks/task/{task_id}/complete` | タスクを完了 |
| POST | `/api/v1/ai/callbacks/task/{task_id}/fail` | タスクを失敗にする |

### ファイルアップロード

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| POST | `/api/v1/upload` | ファイルをアップロード（`multipart/form-data`、フィールド`file`、最大50 MB） |
| GET | `/api/v1/uploads/{file_name}` | アップロード済みファイルをダウンロード |

使用できる拡張子：`png`、`jpg`、`jpeg`、`gif`、`webp`、`mp4`、`webm`、`mov`、`avi`、`zip`、`gz`、`tar.gz`、`log`、`txt`、`pdf`、`json`、`csv`、`xml`。

### Webhook

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/webhooks` | Webhookを一覧表示 |
| POST | `/api/v1/workspaces/{workspace_id}/webhooks` | Webhookを作成（`url`、`events`。任意で`name`、`secret`、`active`、`bot_user_id`） |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Webhookを取得 |
| PATCH | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Webhookを更新 |
| DELETE | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Webhookを削除 |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` | 配信記録 |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries/{delivery_id}` | 1件の配信記録 |

`events`が受け付けるのは次の14個の名前のみです：`issue.created`、`issue.updated`、`issue.assigned`、`issue.deleted`、`issue.state_changed`、`comment.created`、`comment.updated`、`comment.deleted`、`label.added`、`label.removed`、`sprint.started`、`sprint.completed`、`ai.task_completed`、`ai.task_failed`。[ワークスペースのWebhook](/ja/sylvode/workspace/#webhooks)を参照してください。

### 通知

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/notifications` | 通知を一覧表示 |
| GET | `/api/v1/notifications/unread-count` | 未読件数 |
| PATCH or PUT | `/api/v1/notifications/{id}/read` | 1件を既読にする |
| PATCH or PUT | `/api/v1/notifications/read-all` | すべて既読にする |
| DELETE | `/api/v1/notifications/{id}` | 通知を削除 |

### 検索

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET | `/api/v1/search?q=<query>` | イシュー、プロジェクト、コメントを対象とした部分文字列検索（`type`、`limit`） |

### 管理

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| GET, POST | `/api/v1/admin/users` | ユーザーの一覧表示または作成（システム管理者） |
| GET, PUT, DELETE | `/api/v1/admin/users/{id}` | ユーザーの取得、更新、削除（システム管理者） |
| PATCH | `/api/v1/admin/users/{id}/status` | ユーザーの有効化または無効化 |
| PUT | `/api/v1/admin/users/{id}/password` | ユーザーのパスワードをリセット |
| GET | `/api/v1/admin/stats` | システム統計 |

### ヘルス

次の2つのパスは`/api/v1`の外にあります。

| メソッド | エンドポイント | 説明 | 認証 |
|--------|----------|-------------|------|
| GET | `/health` | Liveness（生存確認） | 不要 |
| GET | `/ready` | Readiness（データベースへのpingを含む） | 不要 |

### 次のステップ

- [認証](#authentication) -- トークン
- [API概要](/ja/sylvode/api/) -- レスポンスフォーマットと規約
- [MCPサーバー](/ja/sylvode/mcp-server/) -- AIフレンドリーなインターフェース
