---
title: CLIリファレンス
description: "sylvodeコマンドラインツール -- Flowコマンドとワークスペースコマンド、グローバルオプション、設定、出力フォーマット、終了コード -- と、従来のmcp-server CLI名について説明します。"
---
# CLIリファレンス

`sylvode`はSylvodeのコマンドラインツールです。2つのコマンド群を備えています：

- **Flowコマンド** -- `features`、`objects`、`collections`、`records`、`collab`、`deliveries` -- Flowオブジェクト、Collection、レコード、コラボレーション診断を扱います。
- **ワークスペースコマンド** -- `projects`、`work-items`、`comments`、`labels`、`sprints`、`search`、`files`、`operation-logs`、`tools` -- プロジェクト、イシュー、その他のワークスペースの要素を扱います。

すべてのコマンドは稼働中のSylvode APIに接続し、CLIはローカルに状態を保持しません。`sylvode`には`serve`コマンドはありません。MCPサーバーは`mcp-server serve`で起動します（[MCPサーバー](/ja/sylvode/mcp-server/)を参照）。

## インストール

`sylvode`はSylvodeリポジトリの`mcp-server`パッケージに含まれるバイナリです：

```bash
cargo build --release -p mcp-server --bin sylvode
# -> target/release/sylvode
```

`cargo build --workspace --release`を実行すると、他のバイナリと一緒にビルドされます。

## 設定

`sylvode`はSylvode設定ファイルの`[mcp]`セクションを読み込み、環境変数は一切読みません：

```toml
[mcp]
api_url = "http://localhost:8081"        # default: http://localhost:8081
bot_token = "opr_your_token_here"        # required: the CLI always acts as this bot
workspace_id = "your-workspace-uuid"     # required
```

`--config`で別のファイルを指定しない限り、作業ディレクトリからの相対パスで`config/sylvode.toml`が使われます。新しいファイルが存在しない場合は従来の`config/openpr.toml`が使われ、stderrに非推奨の警告が出力されます。両方が存在する場合は、`--config`でどちらかを選ぶまでコマンドは失敗します。

CLIは`cli`トランスポートを通じてトークンを提示します。ボットトークンは作成時に指定したトランスポートサーフェスでのみ機能します。トークンは`POST /api/v1/workspaces/{workspace_id}/bots`に`"transport_surface": "cli"`を指定して作成してください。[ボットトークン](/ja/sylvode/workspace/#bot-tokens)を参照してください。

## グローバルオプション

| オプション | 説明 | デフォルト |
|--------|-------------|---------|
| `--config <PATH>` | 設定ファイル | `config/sylvode.toml`（従来の`config/openpr.toml`にフォールバック） |
| `--format <FORMAT>` | `json`（安定した機械向けの契約）または`table`（人間向けの表示） | `json` |
| `--api-url <API_URL>` | `mcp.api_url`を上書き | -- |
| `--bot-token <BOT_TOKEN>` | `mcp.bot_token`を上書き | -- |

ワークスペースコマンドは`--workspace-id <WORKSPACE_ID>`も受け付け、これは`mcp.workspace_id`を上書きします。トークンは設定ファイルで指定することを推奨します。`argv`で渡した値はローカルの他のプロセスから読み取れるためです。

コマンドのオプションは`sylvode <COMMAND> --help`で確認できます。`sylvode`には`--version`オプションはありません。

## 出力と終了コード

2つのコマンド群は異なる出力規約に従います：

| | Flowコマンド | ワークスペースコマンド |
|---|---|---|
| `--format json`の出力 | `schema_version`、`ok`、`command`、`data`または`error`、`request_id`を含むコンパクトな`sylvode.cli.v1`エンベロープ | MCPツール層から返されたツールのテキスト（整形されたAPIエンベロープ）。`sylvode.cli.v1`のラッパーはなし |
| 失敗時 | stdoutに失敗エンベロープ | stderrにメッセージ、stdoutは空 |
| 終了コード | 下記の完全な表 | `0`成功、`1`失敗、`2`無効な引数 |
| ワークスペースの選択 | 必要なコマンドではコマンドごとの`--workspace <ID>` | グローバルの`--workspace-id`。デフォルトは`mcp.workspace_id` |
| リクエスト経路 | REST APIに直接 | MCPツール層を経由（プロジェクトのポリシーチェックとツール監査を含む） |

Flowの成功時と失敗時の出力は次のとおりです：

```json
{"schema_version":"sylvode.cli.v1","ok":true,"command":"objects.get","data":{},"request_id":"uuid"}
{"schema_version":"sylvode.cli.v1","ok":false,"command":"objects.get","error":{"code":"not_found","message":"...","recoverable":false,"details":{}},"request_id":"uuid"}
```

Flowコマンドの終了コード：

| コード | 意味 |
|-----:|---------|
| 0 | 成功 |
| 2 | ローカルの引数、JSON、またはファイルが無効。リクエストは送信されていない |
| 3 | 未認証 |
| 4 | 禁止、または機能やポリシーが無効 |
| 5 | 見つからない |
| 6 | 古い状態または競合する状態。再読み込みしてリトライ |
| 7 | 無効なプロトコルまたはリモートのペイロード |
| 8 | クォータ、レート、サイズ、または複雑さの制限 |
| 9 | 一時的な障害（ドレイン中、ネットワーク、競合）。安全にリトライ可能 |
| 10 | verifyまたは整合性コマンドが実行され、不整合を検出した |
| 11 | サーバー側での恒久的な拒否。リトライしても解決しない |

## ワークスペースコマンド

| コマンド | 書式 |
|---------|----------|
| `projects list` | ワークスペース内のすべてのプロジェクトを一覧表示 |
| `projects get <ID>` | UUIDでプロジェクトを取得 |
| `projects create --key <KEY> --name <NAME> [--description <TEXT>]` | プロジェクトを作成。キーには大文字と数字のみ使用可能 |
| `work-items list --project <PROJECT> [--state <STATE>]` | プロジェクト内のワークアイテムを一覧表示 |
| `work-items get <ID>` | UUIDまたは識別子（例：`PRX-42`）でワークアイテムを取得 |
| `work-items create --project <PROJECT> --title <TITLE> [--state <STATE>] [--priority <PRIORITY>] [--description <TEXT>]` | ワークアイテムを作成。`--state`のデフォルトは`backlog`、`--priority`のデフォルトは`medium` |
| `work-items search --query <QUERY>` | ワークアイテムを検索 |
| `work-items update <ID> [--state <STATE>] [--priority <PRIORITY>] [--title <TITLE>]` | ワークアイテムを更新 |
| `comments list --work-item <WORK_ITEM>` | ワークアイテムのコメントを一覧表示 |
| `comments create --work-item <WORK_ITEM> --content <CONTENT>` | コメントを作成 |
| `labels list [--project <PROJECT>]` | ワークスペースのラベル、または1つのプロジェクトのラベルを一覧表示 |
| `sprints list --project <PROJECT>` | プロジェクトのスプリントを一覧表示 |
| `search <QUERY>` | ワークスペース全体の検索 |
| `files upload --file <FILE>` | ディスク上のファイルをアップロード |
| `operation-logs list [--bot-id <ID>] [--tool-name <NAME>] [--outcome <OUTCOME>] [--cursor <CURSOR>] [--limit <N>]` | メタデータのみのボット操作記録を新しい順に一覧表示（`--limit`のデフォルトは50） |
| `tools call --name <NAME> [--args-json <JSON>]` | 任意のMCPツールを名前で呼び出し、引数をJSONオブジェクトで渡す（デフォルトは`{}`） |

`tools call`はすべてのMCPツールに到達できるため、専用のサブコマンドがない操作もカバーします。他のツール呼び出しと同じスキーマ検証、ポリシー、監査を経由します。

```bash
sylvode projects list --format table
sylvode projects create --key API --name "Backend API"
sylvode work-items create --project <project-uuid> --title "Fix login" --priority high
sylvode work-items get API-42
sylvode comments create --work-item <work-item-uuid> --content "Fixed in commit abc123"
sylvode files upload --file ./report.pdf
sylvode operation-logs list --outcome error --limit 50
sylvode tools call --name forms.list --args-json '{"project_id":"<project-uuid>"}'
```

## Flowコマンド

状態を変更するコマンドには`--idempotency-key`が必須です。同じキーでコマンドを繰り返すと、二重に適用されるのではなく元の結果が再生されます。

| コマンド | 書式 |
|---------|----------|
| `features flow get` | `--workspace <ID>`。`flow_enabled`、`default_member_level`、`authz_epoch`を読み取る |
| `features flow set` | `--workspace <ID> [--enabled <BOOL>] [--default-member-level <LEVEL>] --idempotency-key <K>`。ワークスペース管理者のみ |
| `objects create` | `--workspace <ID> [--project <ID>] --type <TYPE> --title <TITLE> [--parent <ID>] [--embed-page <ID>] [--schema-file <FILE>] --idempotency-key <K>`。ページ、ナビゲーター、Collectionを作成 |
| `objects get <ID>` | `[--at-seq <N>] [--render semantic-json\|markdown]` |
| `objects query` | `--workspace <ID> [--project <ID>] [--unprojected] [--type <TYPE>] [--query <Q>] [--cursor <C>] [--limit <N>]` |
| `objects history <ID>` | `[--before-seq <N>] [--limit <N>]` |
| `objects patch <ID>` | `--patch-file <FILE> [--expected-frontier <F>] --idempotency-key <K>` |
| `objects move <ID>` | `--parent <ID> [--after <ID>] [--expected-target-frontier <F>] [--confirm-self-lockout] --idempotency-key <K>` |
| `objects grants get <ID>` / `objects grants set <ID>` | `set`：`--grant <KIND:ID=LEVEL>...` `[--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects inheritance set <ID>` | `--inherit <BOOL> [--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects link <SOURCE> <TARGET>` / `objects unlink <SOURCE>` | `link`：`--kind <TYPE>`、`unlink`：`--relation <ID>`。どちらも`--idempotency-key <K>` |
| `objects reference <SOURCE>` / `objects unreference <SOURCE>` | `reference`：`--target-type <TYPE> --target <ID> [--display-file <FILE>]`、`unreference`：`--reference <ID>`。どちらも`--idempotency-key <K>` |
| `objects convert-preview <SOURCE>` | `--frontier <F> --to <TYPE> --mapping <FILE> --idempotency-key <K>` |
| `objects convert-commit` | `--preview <ID> --frontier <F> --schema-version <N> [--confirm] --idempotency-key <K>` |
| `objects convert-status <JOB>` / `objects convert-retry <JOB>` | `convert-retry`：`[--confirm] --idempotency-key <K>` |
| `objects diff <ID>` | `--from <SEQ> --to <SEQ> [--render semantic-json\|markdown]` |
| `objects relations <ID>` | `[--direction outgoing\|incoming\|both] [--kind <TYPE>] [--cursor <C>] [--limit <N>]` |
| `objects search` | `--workspace <ID> [--project <ID>] [--unprojected] --query <Q> [--type <TYPE>] [--freshness allow-stale\|require-current] [--cursor <C>] [--limit <N>]` |
| `objects export <ID>` | `--render <RENDER> [--at-seq <N>] [--wait] --idempotency-key <K>` |
| `collections describe <ID>` / `collections query <ID>` | `query`：`--query-file <FILE> [--cursor <C>]` |
| `records create` / `records patch <ID>` | `create`：`--collection <ID>`。どちらも`--values-file <FILE> [--body <BODY>] --idempotency-key <K>` |
| `collab status` | `--workspace <ID>`。ワークスペースのヘルス、遅延、整合性のサマリー |
| `collab inspect <ID>` | 1つのオブジェクトのドキュメントメタデータ。生のバイト列は返さない |
| `collab verify <ID>` | `[--deep] [--expected-head <N>]` |
| `collab projection-lag` | `--workspace <ID> [--project <ID>] [--cursor <C>] [--limit <N>]` |
| `collab compact <ID>` / `collab rebuild-projection <ID>` | `--dry-run`または`--execute`、`--expected-head <N> [--confirm <ID>] --idempotency-key <K>` |
| `collab export <ID>` | `--idempotency-key <K>`。1つのオブジェクトの履歴付きパッケージ |
| `collab export-workspace` | `--workspace <ID> [--include-history] --idempotency-key <K>` |
| `collab import-preview` | `--workspace <ID> --package <FILE> --mapping <FILE> --idempotency-key <K>` |
| `collab import-commit` | `--workspace <ID> --import <ID> --package-hash <H> --mapping-hash <H> --conflict-policy <P> [--confirm] --idempotency-key <K>` |
| `collab import-status` | `--workspace <ID> --import <ID> [--wait]` |
| `deliveries replay` | `--workspace <ID> --mode <MODE> --from <TIME> --to <TIME> [--event-type <E>] [--subscriber <S>] --dry-run\|--execute [--confirm] --idempotency-key <K>` |

各コマンドの引数の正式な一覧は、そのコマンドの`--help`出力です。

## 従来の`mcp-server` CLI

`mcp-server`実行ファイルは引き続き9つのワークスペースコマンドを受け付けます。コマンド定義とハンドラーは`sylvode`と同一で、標準出力と終了コードもバイト単位で同一です。プロセスごとにstderrへ非推奨の警告を1行出力します：

```
warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)
```

`mcp-server serve`は警告を出しません。Flowコマンドは`sylvode`にのみ存在します。従来のCLI名はSylvode v2.0より前には削除されません。[OpenPRからの移行](/ja/sylvode/getting-started/installation#migrating-from-openpr)を参照してください。

## スクリプトの例

```bash
# Machine-readable output for jq
sylvode work-items list --project <project-uuid> --state in_progress --format json

# A Flow command reports failures in its envelope and exit code
sylvode objects get <object-uuid>
echo "exit code: $?"
```

## 関連項目

- [MCPサーバー](/ja/sylvode/mcp-server/) -- ワークスペースコマンドが呼び出すMCPツール
- [設定](/ja/sylvode/configuration/) -- `[mcp]`セクション
- [APIリファレンス](/ja/sylvode/api/) -- REST API
