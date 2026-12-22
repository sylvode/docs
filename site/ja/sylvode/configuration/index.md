---
title: 設定リファレンス
description: "Sylvodeはすべての設定を1つのTOMLファイル（config/sylvode.toml）から読み込み、環境変数は一切使用しません。各セクション、Composeファイル、Compose変数、ロギングのリファレンスです。"
---
# 設定リファレンス

**TOMLファイル1つ、環境変数なし。** `api`、`worker`、`mcp-server`、`sylvode` の各バイナリは、すべての設定を単一の設定ファイルから読み込み、環境変数は一切参照しません。

- パスは `--config <PATH>` で指定し、デフォルトはプロセスの作業ディレクトリからの相対パス `config/sylvode.toml` です。
- 新しいファイルが存在しない場合は、旧来の `config/openpr.toml` が非推奨の警告付きで使用されます。両方が存在する場合は、`--config` でどちらかを選ぶまで起動に失敗します。
- ファイルが存在しないことは起動エラーになります。バイナリがデータベースURLや署名鍵を勝手に生成することはありません。
- 未知のキーは拒否されるため、設定名のスペルミスは無視されずに起動失敗となります。
- 存在する値はすべて起動時に形式がチェックされます。必須の値が存在しなければならないかどうかは、その値を必要とするバイナリが判断します。そのため、MCPのみのデプロイメントには `[database]` セクションも `[auth]` セクションも不要です。検証はすべての問題を1つのエラーにまとめて報告します。

リポジトリ内の `config/sylvode.example.toml` が注釈付きのリファレンスです：

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

`replace_with_` を含んだままの値、空文字列、展開されていない `${...}` テンプレートは拒否されます。

## セクション

| セクション | 読み込むバイナリ | キー（括弧内はデフォルト） |
|---------|---------|--------------------------------|
| `[server]` | api、worker | `app_name`（バイナリ名）、`bind_addr`（各バイナリ固有のデフォルト。APIは `0.0.0.0:8081` でリッスン） |
| `[database]` | api、worker | `url`（**必須**。パスワードを含む完全なURL。ログには出力されない）、`max_connections`（`20`）、`min_connections`（`2`）、`connect_timeout_seconds`（`5`）、`idle_timeout_seconds`（`30`）、`acquire_timeout_seconds`（`5`） |
| `[auth]` | api、worker | `jwt_secret`（**必須**。16文字以上、16進数64文字を推奨）、`access_ttl_seconds`（`1296000`、15日）、`refresh_ttl_seconds`（`1728000`、20日）、`default_author_id`（任意。実在する非nilのユーザーUUID）、`allow_insecure_cookies`（`false`。`server.bind_addr` がループバックアドレスの場合のみ受け付けられる） |
| `[logging]` | すべて | `filter`（`tracing` ディレクティブ。デフォルトは `<service>=info,tower_http=info`）、`format` -- `json` または `text`（`json`）、`output` -- `stderr` または `stdout`（`stderr`） |
| `[storage]` | api、worker | `backend` -- `local` または `s3`（`local`）、`dir`（`./uploads`）。`[storage.s3]` には `endpoint`、`bucket`、`region`（`us-east-1`）、`access_key_id`、`secret_access_key`、`session_token` があり、`backend = "s3"` の場合のみ必須 |
| `[audit]` | worker | `operation_log_retention_days`（`30`、範囲は `1` から `3650`） |
| `[migrations]` | api | `replay`（`false`）、`continue_on_error`（`false`）。マイグレーションランナーの非常手段であり、意図的に有効化し、終わったら再び無効化すること |
| `[outbound]` | api、worker | `allowed_hosts` -- `"host"` または `"host:port"` 文字列の配列（`[]`）、`allow_private`（`false`） |
| `[flow]` | api, worker | `dispatch_max_attempts`（`10`）、`collab_allowed_origins` -- リアルタイム共同編集セッションの開始を許可する `scheme://host[:port]` 形式のオリジンの配列（`[]`） |
| `[mcp]` | mcp-server、sylvode | `api_url`（`http://localhost:8081`）、`bot_token`（`opr_` プレフィックス。stdioトランスポートとCLIでは**必須**、`http` と `sse` では未使用）、`workspace_id`（**必須**。実在する非nilのUUID）、`transport` -- `stdio`、`http`、`sse` のいずれか（`stdio`）、`bind_addr`（`127.0.0.1:8090`） |

署名鍵は次のコマンドで生成します：

```bash
openssl rand -hex 32
```

`auth.jwt_secret` をローテーションすると、発行済みのすべてのアクセストークンとリフレッシュトークンが無効になります。

::: warning 廃止されたキー
MCPサーバーの旧来の共有受信シークレットである `mcp.auth_token` は削除されました。このキーを含むファイルは起動時に拒否されるため、該当行を削除してください。HTTPおよびSSEの呼び出し元は、現在はそれぞれ自身のボットトークンで認証します（[MCPサーバー](/ja/sylvode/mcp-server/#authentication) を参照）。
:::

### 例：APIとワーカー

```toml
[server]
bind_addr = "0.0.0.0:8081"

[database]
url = "postgres://openpr:<password>@localhost:5432/openpr"

[auth]
jwt_secret = "<64 hex characters>"

[logging]
format = "text"

[storage]
backend = "local"
dir = "./uploads"
```

### 例：MCPサーバーのみ

MCPのみの完全な設定はわずか3行です：

```toml
[mcp]
bot_token = "opr_..."
workspace_id = "..."
```

`mcp.api_url` はMCPサーバーが動作する場所から到達可能でなければなりません。ホストからなら `http://localhost:8081`、Composeネットワーク内からなら `http://api:8080` です。

### 外向きリクエスト {#outbound-requests}

WebhookおよびAIタスクの配信先は、エンドポイントの設定時と、毎回の配信前に再度検証されます。ホストがループバック、プライベート、リンクローカル、その他の内部アドレスに解決されるエンドポイントは拒否され、リダイレクトは追跡されません。`outbound.allowed_hosts` には例外を列挙し、大文字小文字を区別せずにそのまま照合されます。ワイルドカード、URL、パスは起動時に拒否されます。`outbound.allow_private = true` はこのチェックを無効にするもので、自分で管理する閉じたネットワーク専用です。

```toml
[outbound]
allowed_hosts = ["webhook:9090", "api:8080", "mcp-server:8090", "frontend:80"]
allow_private = false
```

## コマンドラインによる上書き

設定ファイルが唯一の設定ソースですが、いくつかのコマンドラインフラグで上書きできます：

| バイナリ | フラグ |
|--------|-------|
| `api` | `--config`、`--build-info`（ビルドの来歴をJSONで出力して終了） |
| `worker` | `--config`、`--concurrency`（デフォルト `4`。ポーリングごとのバッチサイズの倍率） |
| `mcp-server` | `--config`、`--api-url`、`--bot-token`、`--workspace-id`、`--format`。`serve` では `--transport`、`--bind-addr` が追加 |
| `sylvode` | `--config`、`--api-url`、`--bot-token`、`--format`。ワークスペースコマンドでは `--workspace-id` が追加 |

コマンドラインで渡したトークンはローカルの他のプロセスから読み取れます。シークレットはファイルに保管してください。

## Docker Composeファイル {#docker-compose-files}

`scripts/start.sh` はComposeスタック用に2つの設定ファイルを生成し、それぞれを対応するコンテナ内の `/app/config/sylvode.toml` に読み取り専用でマウントします：

| ファイル | マウント先 | 内容 |
|------|--------------|----------|
| `config/sylvode.compose.toml` | `api`、`worker` | `[server] bind_addr = "0.0.0.0:8080"`、`postgres` サービスを指す `[database]`、ランダムな `[auth] jwt_secret`、`[logging]`、`[storage] dir = "/app/uploads"`、`[migrations]`、`[outbound]` |
| `config/sylvode.compose.mcp.toml` | `mcp-server` | `[logging]` と `[mcp]` のみ。`api_url = "http://api:8080"` を指定し、データベースURLも署名鍵も含まない |

どちらのファイルにも生成されたシークレットが含まれます。コンテナのユーザーが読めるようにモード `644` で書き込まれるため、代わりにデプロイメントディレクトリを保護し、決してコミットしないでください。

ComposeファイルはMCPサーバーを `--transport http --bind-addr 0.0.0.0:8090` 付きで実行し、これらがファイルの設定を上書きします。

`scripts/start.sh` はスタックを起動する前に、既知のキーに照らして両ファイルを検証します（`bash scripts/start.sh --check-config` は検証のみを実行します）。このチェックはまだ `[flow]` セクションと `auth.allow_insecure_cookies` を受け付けないため、バイナリ側では受け付けられる場合でも、これらを使うComposeファイルはこのチェックで失敗します。

## Docker Compose変数 {#docker-compose-variables}

`.env` は `docker compose` とPostgreSQLイメージだけが読み込みます。アプリケーションの設定ではありません。

| 変数 | デフォルト | 用途 |
|---------|---------|---------|
| `POSTGRES_PASSWORD` | `scripts/start.sh` が生成 | PostgreSQLの初期パスワード。`database.url` 内のパスワードと一致させる必要がある |
| `SYLVODE_BIND_HOST` | `127.0.0.1` | ポートを公開するホストのインターフェース |
| `SYLVODE_API_PORT` | `8081` | 公開するAPIポート（コンテナポート `8080`） |
| `SYLVODE_FRONTEND_PORT` | `3000` | 公開するフロントエンドポート（コンテナポート `80`） |
| `SYLVODE_MCP_PORT` | `8090` | 公開するMCPポート |
| `SYLVODE_RUNTIME_BASE` | `debian:bookworm-slim`。`scripts/start.sh` がDebianホストに合わせて調整 | `Dockerfile.prebuilt` のランタイムベースイメージ。ホスト以上に新しいglibcを含む必要がある |
| `SYLVODE_FRONTEND_DOCKERFILE` | `Dockerfile` | `Dockerfile.prebuilt` はビルドせずに既存の `frontend/build` を配信する |
| `SYLVODE_APP_CONFIG_PATH`、`SYLVODE_MCP_CONFIG_PATH` | `./config/sylvode.compose.toml`、`./config/sylvode.compose.mcp.toml` | マウントする設定ファイル。`scripts/start.sh` が設定する |
| `SYLVODE_WEBHOOK_PORT`、`SYLVODE_WEBHOOK_IMAGE`、`SYLVODE_WEBHOOK_CONFIG` | `9090`、`ghcr.io/sylvode/sylvode-webhook:latest`、`./config/sylvode-webhook.example.toml` | `connectors` プロファイルの任意の `webhook` サービス。このイメージ名は 0.3.3 より後の最初の Sylvode Webhook リリース以降にのみ存在します。[Docker デプロイ](/ja/sylvode/deployment/#webhook) を参照してください |
| `SYLVODE_COMPOSE_STAGED` | `0` | `1` にすると `scripts/start.sh` がサービスを1つずつ起動する（podman-compose向け） |

旧来の `OPENPR_*` および `MCP_SERVER_PORT` という名前も、非推奨の警告付きで引き続き `scripts/start.sh` に読み込まれます。[OpenPR からの移行](/ja/sylvode/getting-started/installation#migrating-from-openpr) を参照してください。

## ロギング

`[logging]` は `RUST_LOG` に代わるものです。ログレベルは周囲のシェルではなく、設定ファイルの一部です。

```toml
[logging]
filter = "api=debug,tower_http=info,sea_orm=warn"
format = "text"
output = "stderr"
```

`filter` は `tracing-subscriber` のディレクティブを受け取り、起動時に検証されます。MCPサーバーのstdioトランスポートはJSON-RPCにstdoutを使用するため、常にstderrにログを出力し、`output = "stdout"` は上書きされた旨を報告します。

## 次のステップ

- [Dockerデプロイメント](/ja/sylvode/deployment/#docker) -- Composeスタック
- [プロダクションデプロイメント](/ja/sylvode/deployment/#production) -- リバースプロキシ、シークレット、バックアップ
- [インストール](/ja/sylvode/getting-started/installation) -- はじめに
