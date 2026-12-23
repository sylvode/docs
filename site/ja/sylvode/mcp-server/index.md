---
title: MCPサーバー
description: SylvodeのMCPサーバーは、HTTP、stdio、SSEで189のツール、4つの静的リソース、22のリソーステンプレートを公開します。HTTPとSSEのリクエストはすべて、呼び出し元自身のワークスペースボットとして実行されます。
---
# MCPサーバー

Sylvodeには組み込みの**MCP（Model Context Protocol）サーバー**が含まれており、AIアシスタントはプロジェクト、イシュー、スプリント、ラベル、コメント、提案、フォーム、プラグイン、Flowオブジェクトなどを扱えます。公開されるツールは**189個**です。ツール数とソート済みツール名のハッシュは `apps/mcp-server/tool-registry-baseline.json` に固定されており、実際のレジストリと照合されます。

サーバーは `mcp-server` バイナリを `serve` で起動したものです。データベース接続も署名鍵も持たず、すべての呼び出しをSylvode APIに転送します。

## トランスポート

| トランスポート | コマンド | エンドポイント |
|-----------|---------|-----------|
| **HTTP** | `mcp-server serve --transport http` | `POST /mcp/rpc`, `GET /sse`, `POST /messages`, `GET /health` |
| **stdio** | `mcp-server serve --transport stdio` | stdin/stdout上のJSON-RPC |
| **SSE** | `mcp-server serve --transport sse` | `GET /sse`, `POST /messages`, `GET /health` -- `/mcp/rpc` はなし |

トランスポートと待ち受けアドレスは、設定ファイルの `mcp.transport`（デフォルト `stdio`）と `mcp.bind_addr`（デフォルト `127.0.0.1:8090`）、または設定ファイルより優先される `--transport` と `--bind-addr` で指定します。1つのポートですべてのエンドポイントを提供するのはHTTPトランスポートだけです。同梱のcomposeスタックは `serve --transport http --bind-addr 0.0.0.0:8090` を実行し、ポート `8090` を公開します。

## 認証 {#authentication}

**HTTPまたはSSEのリクエストは、そのリクエスト自身の呼び出し元として実行されます。** `/mcp/rpc`、`/sse`、`/messages` は `Authorization: Bearer <opr_ bot token>` を必須とし、それ以外には `401` を返します。オープンなのは `/health` だけなので、ヘルスチェックは引き続き機能します。サーバーはリクエストが提示したトークンをそのままAPIに転送し、APIがそれを認証します。そのため、すべての呼び出しは名前の付いたボットによって行われ、監査証跡にはそのボットが記録されます。共有のインバウンドシークレットはなく、この制約を緩める設定もありません。

stdioトランスポートとCLIにはリクエストごとのヘッダーがないため、設定ファイルの `mcp.bot_token` として動作します。

ボットトークンは1つのワークスペースに属し、`opr_` プレフィックスを持ち、権限を持ちます：`read`（安全なHTTPメソッド）、`write`（安全でないメソッドを追加）、`admin`（ワークスペース管理者としても扱われる）。また、1つのトランスポートサーフェスに紐付いており、それ以外ではAPIに拒否されます。stdioクライアントには `mcp_stdio`、共有HTTPまたはSSEサーバーのクライアントには `mcp_http` または `mcp_sse` を使用してください。Web UIで作成したトークンは `rest` サーフェスを使うため、MCP用のトークンは `POST /api/v1/workspaces/{workspace_id}/bots` に `transport_surface` を指定して作成します。[ボットトークン](/ja/sylvode/workspace/#bot-tokens)を参照してください。生のトークンは作成時に一度だけ表示されます。

## 設定

サーバーはSylvode設定ファイルの `[mcp]` セクションを読み込み、環境変数は読み込みません：

```toml
[mcp]
api_url = "http://localhost:8081"     # default; use http://api:8080 inside the compose network
bot_token = "opr_your_token_here"     # required for stdio; unused by http and sse
workspace_id = "your-workspace-uuid"  # required
transport = "stdio"                   # stdio | http | sse
bind_addr = "127.0.0.1:8090"          # http and sse only
```

ファイル全体については[設定リファレンス](/ja/sylvode/configuration/)を参照してください。`--api-url`、`--bot-token`、`--workspace-id`、`--transport`、`--bind-addr` は設定ファイルより優先されます。`argv` に含まれる値は他のローカルプロセスから読み取れるため、トークンは設定ファイルに記載してください。

### Claude Desktop / Cursor / Codex（stdio）

```json
{
  "mcpServers": {
    "sylvode": {
      "command": "/path/to/mcp-server",
      "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
    }
  }
}
```

`env` ブロックはありません。`--config` には絶対パスを指定してください。デフォルトの `config/sylvode.toml` は、MCPクライアントがプロセスを起動したときの作業ディレクトリからの相対パスになります。

### HTTPクライアント

1つの共有サーバーが多くの呼び出し元に対応し、各クライアントは**自身の**ボットトークンを送信します：

```json
{
  "mcpServers": {
    "sylvode": {
      "type": "http",
      "url": "http://localhost:8090/mcp/rpc",
      "headers": { "Authorization": "Bearer opr_your_own_workspace_bot_token" }
    }
  }
}
```

### HTTPモード

```bash
# Start the MCP server
./target/release/mcp-server serve --config config/sylvode.toml --transport http --bind-addr 127.0.0.1:8090

# Health check (no token needed)
curl http://localhost:8090/health

# List the tools
curl -X POST http://localhost:8090/mcp/rpc \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

`tools/list` に `params.project_id` を渡すと、そのプロジェクトのケイパビリティで絞り込まれたツールセットが返されます。

### SSEモード

```bash
# 1. Open the stream; the first event names the session endpoint
curl -N -H "Accept: text/event-stream" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  http://localhost:8090/sse
# -> event: endpoint
# -> data: /messages?session_id=<uuid>

# 2. POST a request to that endpoint
curl -X POST "http://localhost:8090/messages?session_id=<uuid>" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"projects.list","arguments":{}}}'
# -> the response arrives on the stream as event: message
```

### Docker Compose

同梱の `docker-compose.yml` は、このサービスを次のように定義しています：

```yaml
mcp-server:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      APP_BIN: mcp-server
  command:
    - "/app/mcp-server"
    - "serve"
    - "--config"
    - "/app/config/sylvode.toml"
    - "--transport"
    - "http"
    - "--bind-addr"
    - "0.0.0.0:8090"
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_MCP_PORT:-8090}:8090"
  volumes:
    - ${SYLVODE_MCP_CONFIG_PATH:-./config/sylvode.compose.mcp.toml}:/app/config/sylvode.toml:ro
```

その設定ファイルには `[logging]` と `[mcp]` だけが含まれ、データベースURLも署名鍵も含まれません。

## ツール（189）

レジストリのドメイン別の数：

| ドメイン | 数 | ツールの例 |
|--------|------:|---------------|
| Flow：オブジェクト、Collections、レコード、コラボレーション、配信、フィーチャーフラグ | 38 | `objects.create`, `objects.reference`, `collections.query`, `records.create`, `collab.status`, `flow.feature_get` |
| 汎用フォーム（フォーム、レコード、ビュー、権限、スキーマバージョン、添付ファイル） | 33 | `forms.create`, `forms.update_schema`, `form_records.create`, `form_attachments.list` |
| ワークアイテム | 11 | `work_items.create`, `work_items.get_by_identifier`, `work_items.search` |
| シナリオツール | 9 | `code.change_proposal.create`, `documents.review_risk`, `approval.request` |
| プロジェクト | 5 | `projects.list`, `projects.create` |
| ラベル | 5 | `labels.create`, `labels.list_by_project` |
| プラグイン | 5 | `plugins.install`, `plugins.invoke`, `plugin_invocations.list` |
| 提案とチェック結果 | 5 | `proposals.create`, `check_results.create` |
| プロジェクトタイプとリソース | 6 | `project_types.get`, `project_resources.create` |
| レガシーページのインポート | 4 | `legacy_pages.inventory`, `legacy_pages.import_preview` |
| スプリント | 4 | `sprints.create`, `sprints.update` |
| コメント | 3 | `comments.create`, `comments.list`, `comments.delete` |
| コンテキスト | 3 | `context.get_project`, `context.get_agent_policy` |
| シナリオテンプレート | 3 | `scenario_templates.list`, `scenario_templates.install` |
| 単独のツール | 6 | `events.tail`, `files.upload`, `members.list`, `search.all`, `release.readiness.get`, `bot_operation_logs.list` |

正確なパラメータスキーマを含む完全な一覧はコードから生成されます。転記された一覧には頼らないでください。`list-tools` バイナリ（APIの起動は不要）または `tools/list` 呼び出しで取得できます：

```bash
cargo run --bin list-tools
```

### よく使うツール

| ツール | 必須パラメータ | 説明 |
|------|---------------------|-------------|
| `projects.list` | -- | ボットのワークスペースのプロジェクトを一覧表示 |
| `projects.create` | `key`, `name` | プロジェクトを作成。キーには英大文字と数字のみ使用可能 |
| `work_items.list` | `project_id` | ワークアイテムを一覧表示（任意のフィルタ、ページネーション対応） |
| `work_items.get` | `work_item_id` | ワークアイテムを取得 |
| `work_items.get_by_identifier` | `identifier` | 識別子（例：`API-42`）でワークアイテムを取得 |
| `work_items.create` | `project_id`, `title` | ワークアイテムを作成。`state`、`priority`、`description`、`assignee_id`、`sprint_id`、`due_at`、`attachments` は任意 |
| `work_items.update` | `work_item_id` | ワークアイテムを更新 |
| `work_items.search` | `query` | 呼び出し元がアクセスできるプロジェクト全体からワークアイテムを検索 |
| `comments.create` | `work_item_id`, `content` | コメントを作成。内容中の `@mentions` は解決される |
| `labels.create` | `name` | ワークスペースのラベルを作成。`color` は任意 |
| `sprints.create` | `project_id`, `name` | スプリントを作成 |
| `proposals.create` | `title`, `content`, `project_id` | ガバナンス提案をドラフト状態で作成 |
| `files.upload` | `filename`, `content_base64` | ファイル（最大50 MB）をアップロードしてURLを返す |
| `members.list` | -- | ワークスペースのメンバーとロールを一覧表示 |
| `search.all` | `query` | プロジェクト、ワークアイテム、コメントを検索 |

プラグインは `tools/list` にエントリを追加しません。プラグインのロジックには `plugins.invoke` を通じてアクセスします。

## リソース

`resources/list` は4つの静的リソースを返します：

- `sylvode://skills/openpr-mcp`
- `sylvode://guides/agents`
- `sylvode://guides/workflows`
- `sylvode://scenario-templates`

`resources/templates/list` は22のリソーステンプレートを返します。これには、プロジェクト、フォーム、レコード、シナリオテンプレート、イシューのリソースと、Flowリソースである `sylvode://objects/{object_id}`、その履歴とスキーマ、Collectionのレコード、ワークスペースナビゲーターが含まれます。

`resources/read` は、すべてのURIについてレガシーの `openpr://` 形式も受け付けます。同じボディを返し、`_meta.canonical_uri` には `sylvode://` のURIが設定されます。`openpr://` で読み込んだ場合は、さらに `_meta.deprecation = {"replaced_by": "<sylvode:// URI>", "earliest_removal": "2.0"}` が設定されます。一覧系のエンドポイントは `sylvode://` のURIだけを返します。

## アトリビューションヘッダー

MCPサーバーまたはCLIがAPIを呼び出すときは、`X-Sylvode-MCP-Tool` と `X-Sylvode-MCP-Surface` に加え、同じ値を持つレガシーの `X-OpenPR-MCP-Tool` と `X-OpenPR-MCP-Surface` を送信します。APIはどちらのセットも受け付けます。同じフィールドの値が食い違う場合、リクエストはエンベロープコード `401` で拒否されます。

## エージェント統合

コーディングエージェント向けに、リポジトリには次のものが用意されています：

- **AGENTS.md**（`apps/mcp-server/AGENTS.md`）-- ワークフローパターンとツールの例。
- **スキルパッケージ**（`skills/openpr-mcp/SKILL.md`）-- ワークフローテンプレートを備えたガバナンス付きスキル。リソース `sylvode://skills/openpr-mcp` としても提供されます。

推奨ワークフロー：

1. ツールのセマンティクスについて `AGENTS.md` またはスキルリソースを読みます。
2. 実行時に `tools/list` を呼び出し、現在のツールとスキーマを取得します。
3. ワークフローパターン（検索、作成、ラベル付け、コメント）に従います。

## 次のステップ

- [CLI](/ja/sylvode/cli/) -- `sylvode` のワークスペースコマンドと `tools call`
- [API概要](/ja/sylvode/api/) -- REST API
- [メンバーと権限](/ja/sylvode/workspace/#members) -- ボットトークン
- [設定](/ja/sylvode/configuration/) -- `[mcp]` セクション
