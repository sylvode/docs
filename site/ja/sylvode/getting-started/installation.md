---
title: インストール
description: "Docker Compose（scripts/start.sh）、Podman、またはRustバイナリとSvelteKitフロントエンドのソースビルドでSylvodeをインストールします。"
---
# インストール

Sylvodeは、`scripts/start.sh` を使ったDocker Compose、Podman、またはソースからインストールできます。Composeを使う方法が、完全なインスタンスを最も素早く立ち上げる方法です。

::: tip 推奨
`scripts/start.sh` は設定を生成し、リリースバイナリをビルドして、`docker compose` ですべてのサービス（PostgreSQL、API、ワーカー、MCPサーバー、フロントエンド）を起動します。
:::

## 前提条件 {#prerequisites}

| 要件 | 必要になる場面 | 備考 |
|-------------|------------|-------|
| `docker compose` プラグイン付きのDocker、またはPodman | Composeでのインストール | `scripts/start.sh` は `docker compose` を呼び出す |
| Rustツールチェーン | Composeでのインストールとソースビルド | `scripts/start.sh` はホスト上で `cargo build --workspace --release` を実行し、`Dockerfile.prebuilt` がそのバイナリをイメージにコピーする。`rust-toolchain.toml` でRust 1.100.1に固定されている |
| `tomllib` 付きのPython 3（3.11+） | Composeでのインストール | `scripts/start.sh` が生成したファイルの検証に使用する |
| `curl` | Composeでのインストール | サービスの応答を待つために使用する |
| Bun | フロントエンドのソースビルド | ComposeのフロントエンドイメージはコンテナでBunを使ってビルドする |
| PostgreSQL 16 | ソースビルド | Composeスタックは `postgres:16` イメージを実行する |

## 方法1：Docker Compose（推奨） {#method-1-docker-compose-recommended}

リポジトリをクローンして起動スクリプトを実行します：

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

初回実行時、スクリプトは次の処理を行います：

1. `.env.example` から、ランダムな `POSTGRES_PASSWORD` を含む `.env` を作成します。このファイルは `docker compose` とPostgreSQLイメージだけが読み込みます。
2. ランダムなローカル用の初期シークレットを含む `config/sylvode.compose.toml`（APIとワーカーが読み込む）と `config/sylvode.compose.mcp.toml`（MCPサーバーが読み込む）を、内容を表示せずに生成します。
3. 両ファイルと `.env` を検証します。
4. リリースバイナリをビルドし、`docker compose up -d --build` を実行します。
5. API、MCPサーバー、フロントエンドが応答するまで待機し、それぞれのURLを表示します。

生成されたファイルには本物のシークレットが含まれます。プロダクションで使用する前に初期値を置き換え、決してコミットしないでください。

Composeファイルでは次のサービスが定義されています：

| サービス | 公開ポート | 説明 |
|---------|----------------|-------------|
| `postgres` | なし（Composeネットワーク内のみ） | PostgreSQL 16。データベースとロールは `openpr` |
| `api` | `8081`（コンテナポート `8080`） | REST API |
| `worker` | なし | バックグラウンドパイプライン |
| `mcp-server` | `8090` | MCPサーバー（HTTPトランスポート） |
| `frontend` | `3000`（コンテナポート `80`） | nginx上のWeb UI。`/api` をAPIへプロキシする |
| `webhook` | `9090`（`connectors` プロファイル指定時のみ） | 任意の Sylvode Webhook レシーバー |

`SYLVODE_BIND_HOST` で別途指定しない限り、ポートは `127.0.0.1` で公開されます。Compose変数については [設定](/ja/sylvode/configuration/#docker-compose-variables) を参照してください。

サービスを確認します：

```bash
docker compose ps
```

スクリプトは次のいずれかのオプションも受け付けます：

| オプション | 効果 |
|--------|--------|
| `--check-config` | 不足しているファイルを生成し、設定ファイルと `.env` を検証して、何も起動せずに終了する |
| `--pull` | ビルド前に `docker compose pull` を実行する |
| `--no-build` | `cargo build` をスキップし、`target/release` に既にあるバイナリ（`api`、`worker`、`mcp-server`）を使用する |

::: warning 最初のアカウント
Web UIにはサインアップページがありません。最初のアカウントは、データベースにユーザーが存在しない間に `POST /api/v1/auth/register` で作成し、そのアカウントがシステム管理者になります。APIに他者がアクセスできるようになる前に実行してください。[クイックスタート](#quickstart) を参照してください。
:::

## 方法2：Podman

`scripts/start.sh` は `docker compose` を実行するため、Podmanホストでは、Podmanを操作する `docker` コマンド（例えば `podman-docker` 互換パッケージ）とComposeプロバイダーを用意してください。podman-composeでは、`SYLVODE_COMPOSE_STAGED=1` を設定すると、スクリプトは一度だけビルドしてから、依存関係の順にサービスを1つずつ起動します：

```bash
SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh
```

::: tip フロントエンドコンテナ内のDNS
フロントエンドのnginxは、リクエスト時に `api` サービスを名前解決します。リゾルバーはコンテナ起動時にコンテナ自身の `/etc/resolv.conf` から書き込まれるため、イメージを編集しなくてもDockerとPodmanのどちらのネットワークでも動作します。
:::

rootless Podmanでは、コンテナ内で `./uploads` がuid 1000の所有になっていない場合、`scripts/start.sh` が警告を出し、それを修正する `podman unshare chown` コマンドを表示します。

## 方法3：ソースからビルド

### バックエンド

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
cargo build --workspace --release
```

バイナリは `target/release/` に配置されます：

- `api` -- REST APIサーバー
- `worker` -- バックグラウンドワーカー
- `mcp-server` -- MCPサーバー（および旧来のCLI名）
- `sylvode` -- コマンドラインツール
- `list-tools` -- MCPツールレジストリを表示する

### データベース

`scripts/dev-up.sh` はComposeのPostgreSQLサービスだけを起動し、`127.0.0.1:5432` で公開します。`openpr` という名前のデータベースとロールを持つ独自のPostgreSQL 16を使うこともできます。

`migrations/` 内のSQLファイルはAPIバイナリに組み込まれており、APIは起動時に未適用のものを順番に適用します。手動でマイグレーションを実行する必要はありません。

### 設定

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

APIとワーカー向けには少なくとも `database.url` と `auth.jwt_secret` を、MCPサーバー向けには `[mcp]` セクションを設定してください。ホスト上で実行する場合は公開ポートを通じてPostgreSQLに接続するため、`database.url` にはComposeのホスト名 `postgres` ではなく `localhost` を指定する必要があります。[設定リファレンス](/ja/sylvode/configuration/) を参照してください。

### フロントエンド

```bash
cd frontend
bun install
bun run build
```

ビルド成果物は `frontend/build/` 内の静的なシングルページアプリです。同梱の `frontend/nginx.conf` と同様に、`/api` をAPIへプロキシするWebサーバーで配信してください。

### サービスの起動

```bash
# Terminal 1: API server (listens on server.bind_addr, default 0.0.0.0:8081)
./target/release/api --config config/sylvode.toml

# Terminal 2: worker
./target/release/worker --config config/sylvode.toml

# Terminal 3: MCP server over HTTP (default bind address 127.0.0.1:8090)
./target/release/mcp-server serve --config config/sylvode.toml --transport http
```

`--config` は省略可能です。各バイナリは作業ディレクトリからの相対パスで `config/sylvode.toml` を探します。

## インストールの確認

```bash
# API health check
curl http://localhost:8081/health

# MCP server health check (the only MCP path that needs no bot token)
curl http://localhost:8090/health

# Frontend
curl -s http://localhost:3000 | head -5
```

その後、ブラウザで `http://localhost:3000` を開きます。

## アンインストール

### Docker Compose

```bash
cd sylvode
bash scripts/stop.sh     # docker compose down
bash scripts/clean.sh    # docker compose down -v: also deletes the database volume, asks for confirmation
```

### ソースビルド

```bash
# Stop the running processes, then remove the build output
cargo clean
```

## 次のステップ

- [クイックスタート](#quickstart) -- 最初の管理者、ワークスペース、プロジェクトを作成する
- [Dockerデプロイメント](/ja/sylvode/deployment/#docker) -- Composeスタックの詳細
- [プロダクションデプロイメント](/ja/sylvode/deployment/#production) -- リバースプロキシ、シークレット、バックアップ

---

## クイックスタート {#quickstart}

このガイドでは、Sylvodeを起動し、最初のワークスペース、プロジェクト、イシューを作成する手順を案内します。Docker Composeでの [インストール](/ja/sylvode/getting-started/installation) を完了しており、APIが `http://localhost:8081`、Web UIが `http://localhost:3000` で公開されていることを前提としています。

### ステップ1：Sylvodeを起動する

リポジトリのディレクトリで次を実行します：

```bash
bash scripts/start.sh
```

スクリプトはAPI、MCPサーバー、フロントエンドが応答するまで待機し、サービスのURLと `docker compose ps` の出力を表示します。サービスの状態はいつでも再確認できます：

```bash
docker compose ps
```

### ステップ2：最初の管理者を作成する

Web UIにはログインページはありますが、サインアップページはありません。データベースにユーザーが1人も存在しない間は、`POST /api/v1/auth/register` が認証なしで最初のアカウントを作成し、システムの `admin` ロールを付与します：

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "name": "Admin",
    "password": "a-long-password"
  }'
```

`email`、`name`、`password` は必須で、パスワードは8文字以上である必要があります。

::: warning 開放されているのは最初のアカウントのみ
ユーザーが1人存在すると、同じエンドポイントはシステム管理者のBearerトークンを要求し、通常の `user` アカウントを作成するようになります。APIに他の誰かがアクセスできるようになる前に、最初のアカウントを作成してください。それ以降のアカウントは、管理者がWeb UIの **Admin → Users** で作成します。
:::

代わりにデータ入りのデモを使いたい場合は、`scripts/bootstrap-restaurant-demo.sh` がデモアカウント、ワークスペース、サンプルレコード付きの `restaurant_ordering_default` プロジェクト、ワークスペースのボットトークンを作成します。`OPENPR_DEMO_ALLOW_REMOTE=1` が設定されていない限り、ローカル以外のAPI URLは拒否されます。

### ステップ3：ログインしてワークスペースを作成する

`http://localhost:3000` を開き、ステップ2のアカウントでログインして、ワークスペースを作成します：

1. **Workspace** を開き、ワークスペースの作成を選択します。
2. 名前を入力します。スラッグは名前から生成され、編集できます。
3. 確定します。

ワークスペースは、プロジェクト、メンバー、ラベル、ボットトークンを格納する最上位のコンテナです。作成したユーザーがその **owner** になります。

### ステップ4：プロジェクトを作成する

ワークスペース内でプロジェクトを作成します：

1. 名前とプロジェクトキー（例：`API`）を入力します。キーには英大文字と数字のみ使用できます。
2. プロジェクトタイプを選択します。
3. 確定します。

イシューの識別子は、プロジェクトキーとプロジェクトごとの連番を組み合わせたものです（例：`API-1`、`API-2`）。

### ステップ5：イシューを作成する

プロジェクトを開き、タイトルと、必要に応じて説明、状態、優先度、担当者、期日を指定してイシューを作成します。イシューはREST APIからも作成できます：

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "title": "Set up CI pipeline",
    "state": "todo",
    "priority": "high"
  }'
```

`access_token` は `POST /api/v1/auth/login` から返されます（[認証](/ja/sylvode/api/#authentication) を参照）。`state` を省略するとプロジェクトのデフォルト状態が使われ、`priority` を省略すると `medium` になります。

### ステップ6：カンバンボードを使う

プロジェクトの **Board** ビューを開きます。イシューはワークフローの状態ごとに1列ずつ並べられます。組み込みのワークフローでは次のとおりです：

| 列 | 状態 |
|--------|-------|
| Backlog | `backlog` |
| Todo | `todo` |
| In Progress | `in_progress` |
| Done | `done` |

プロジェクトでは代わりにカスタムワークフローを使うこともできます。[ワークフロー状態](/ja/sylvode/issues/#workflow) を参照してください。

### ステップ7：チームメンバーを追加する

メンバーは既存のユーザーアカウントです。**Workspace → Members** を開き、ユーザーを検索してロールを選び、追加します。

| ロール | 割り当て方法 |
|------|--------------|
| `owner` | ワークスペースの作成者。ownerのロールは変更できない。 |
| `admin` | メンバーの追加時または編集時に選択する。adminはメンバーとワークスペース設定を管理する。 |
| `member` | メンバーの追加時または編集時に選択する。 |

正確なルールについては [メンバーと権限](/ja/sylvode/workspace/#members) を参照してください。

### ステップ8：AIアシスタントを接続する（任意）

1. MCP stdioトランスポート用のボットトークンを作成します。ボットトークンは使用するトランスポートに紐付けられ、Web UIで作成したトークンはREST直接利用向けです。そのため、このトークンはワークスペースのownerまたはadminとしてAPIで作成してください：

   ```bash
   curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <access_token>" \
     -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
   ```

   レスポンスには生の `token` が一度だけ含まれるので、コピーしておきます。
2. トークンとワークスペースIDを、Sylvode設定ファイルの `[mcp]` セクションに記入します：

   ```toml
   [mcp]
   api_url = "http://localhost:8081"
   bot_token = "opr_your_token_here"
   workspace_id = "your-workspace-uuid"
   ```

3. MCPクライアントが、その設定ファイルを指定して `mcp-server` バイナリを起動するように設定します。Claude Desktopの場合：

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

`mcp-server` バイナリは環境変数を一切読み込まないため、`env` ブロックはありません。作業ディレクトリはクライアントが決めるため、絶対パスを使用してください。これでアシスタントはプロジェクトの一覧表示、イシューの作成、スプリントの管理、その他のMCPツールの呼び出しができるようになります。HTTPおよびSSEトランスポートについては [MCPサーバー](/ja/sylvode/mcp-server/) を参照してください。

### 次のステップ

- [ワークスペース管理](/ja/sylvode/workspace/) -- ワークスペース、プロジェクト、メンバー
- [イシューとワークフロー](/ja/sylvode/issues/) -- イシューのフィールドと状態
- [スプリント計画](/ja/sylvode/issues/#sprints) -- スプリント
- [ガバナンスセンター](/ja/sylvode/governance/) -- 提案、投票、信頼スコア
- [APIリファレンス](/ja/sylvode/api/) -- REST API
- [MCPサーバー](/ja/sylvode/mcp-server/) -- MCPトランスポートとツール
- [CLI](/ja/sylvode/cli/) -- `sylvode` コマンドラインツール

---

## OpenPR からの移行 {#migrating-from-openpr}

Sylvode の旧名称は **OpenPR** です。製品本体、コマンドラインツール、設定ファイル、compose 変数、MCP リソース URI、リリースアーカイブ、プロトコルヘッダー、付属の Webhook サービスは、現在 Sylvode の名称を使用しています。データの移行は不要です。REST API、MCP ツール名、データベースオブジェクト、プラグイン ABI は既存の識別子のままで、データベースやデータディレクトリの名前を変更する必要もありません。

### 互換性の期間

- 以下に挙げる旧名称は**1.x 系列の間はすべて引き続き動作**し、対応する新名称と同じコードパスを通ります。
- **v1.0** 以降、旧名称を使用すると**非推奨警告**が出力されます。警告には旧名称、代替名称、最も早い削除バージョンが記載されます。
- 旧名称の削除は**早くても v2.0** であり、それも別途承認された削除の決定があった場合に限ります。v1.0 では何も削除されません。

警告が出る場所：

| 使用した旧名称 | 出力先 | 警告文 |
|---|---|---|
| `serve` 以外の任意のコマンドでの `mcp-server <command>` | stderr、プロセスごとに 1 回 | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | なし | サーバーの実行ファイル名は安定したサービスラベルであり、どのトランスポートでも警告しません。 |
| デフォルト探索で見つかった `config/openpr.toml` | `api`、`worker`、`mcp-server`、`sylvode` で、プロセスごとに `warn` ログを 1 行 | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `scripts/start.sh` が選択した `config/openpr.compose.toml` または `config/openpr.compose.mcp.toml` | stderr、実行ごと・ファイルごとに 1 回 | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| `scripts/start.sh` が読み込んだ `OPENPR_*` または `MCP_SERVER_PORT` の compose 変数 | stderr、実行ごと・変数ごとに 1 回 | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| `openpr://` の MCP リソース URI | `resources/read` の結果 | すべてのトランスポートで、`_meta.canonical_uri` の隣に `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}` |

例の文面は一つのコマンド、ファイル、変数を示したものです。実際の行には、使用したものの名前が入ります。CLI の警告に出るのはサブコマンド名だけで、引数の値は出ません。`--config config/openpr.toml` を明示的に指定した場合は警告しません。`sylvode://` での読み込みには `_meta.deprecation` が付かず、リソース本文は変わらず、list エンドポイントは `sylvode://` の URI のみを返します。

警告によって標準出力や終了コードが変わることはなく、警告の出力に失敗してもコマンドは失敗しません。

### 名称が変わったもの

#### 製品のエントリーポイント

| 旧名称 | 新名称 |
|---|---|
| CLI として使う `mcp-server`（`projects`、`work-items`、`comments`、`labels`、`sprints`、`search`、`files`、`operation-logs`、`tools`） | 同じコマンドを持つ `sylvode`。標準出力と終了コードはどちらの名前でも同一です |
| `config/openpr.toml`、`config/openpr.compose.toml`、`config/openpr.compose.mcp.toml`（デフォルト探索） | `config/sylvode.toml`、`config/sylvode.compose.toml`、`config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`、`OPENPR_API_PORT`、`OPENPR_FRONTEND_PORT`、`MCP_SERVER_PORT`、`OPENPR_RUNTIME_BASE`、`OPENPR_FRONTEND_DOCKERFILE`、`OPENPR_WEBHOOK_PORT`、`OPENPR_WEBHOOK_IMAGE`、`OPENPR_WEBHOOK_CONFIG`（compose 変数） | `SYLVODE_BIND_HOST`、`SYLVODE_API_PORT`、`SYLVODE_FRONTEND_PORT`、`SYLVODE_MCP_PORT`、`SYLVODE_RUNTIME_BASE`、`SYLVODE_FRONTEND_DOCKERFILE`、`SYLVODE_WEBHOOK_PORT`、`SYLVODE_WEBHOOK_IMAGE`、`SYLVODE_WEBHOOK_CONFIG` |
| `openpr://` の MCP リソース URI | `sylvode://` |
| `openpr-<target>` のリリースアーカイブ | `sylvode-<target>`（`openpr-<target>` アーカイブにも同じバイナリが入っています） |
| リポジトリ `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`。GitHub は旧 URL へのクローン、フェッチ、Web リンクをリダイレクトするため、既存のクローンはそのまま動作します。クローンの参照先を新しい URL に変更するには `git remote set-url origin https://github.com/sylvode/sylvode.git` を実行してください |

上記の compose 変数を読むのは `docker compose` と `scripts/start.sh` だけです。`api`、`worker`、`mcp-server` は環境変数を一切読まず、すべての設定を TOML 設定ファイルから取得します。以前のリリースで環境変数から取得していたアプリケーション設定（データベース URL、JWT シークレット、MCP サーバーの API URL・ボットトークン・ワークスペースなど）は、現在はこのファイルのキーになっています。[設定リファレンス](/ja/sylvode/configuration/) を参照してください。

Flow 系のコマンド（`features`、`objects`、`collections`、`records`、`collab`、`deliveries`）は `sylvode` にのみ存在し、`serve` は `mcp-server` にのみ存在します。

#### Webhook サービス

| 旧名称 | 新名称 |
|---|---|
| 表示名 OpenPR Webhook | Sylvode Webhook |
| 実行ファイル `openpr-webhook` | `sylvode-webhook` |
| イメージ `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook`（同じダイジェスト） |
| アーカイブ `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| 受信署名ヘッダー `X-OpenPR-Signature` | `X-Sylvode-Signature`（または `X-Webhook-Signature`） |
| 環境変数 `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| `RUST_LOG` のターゲット `openpr_webhook` | `sylvode_webhook` |
| サービス `openpr-webhook.service` / launch agent `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

旧 Webhook 名称はそれぞれ、使用されるとプロセスごとに stderr へ非推奨の行を 1 行出力します。詳しくは Sylvode Webhook を参照してください。

#### プロトコルヘッダー

| 対象 | 新しい識別子 | 互換性 |
|---|---|---|
| MCP から API への帰属ヘッダー | `X-Sylvode-MCP-Tool`、`X-Sylvode-MCP-Surface` | 1.x 系列の間、`mcp-server` は同じ値の `X-OpenPR-MCP-Tool` と `X-OpenPR-MCP-Surface` も送信するため、新しい `mcp-server` は古い API に対しても正しく帰属されます。API はどちらか一方のセットだけでも受け付けます。 |
| 添付パッケージのダウンロードヘッダー | `X-Sylvode-Attachment-Count`、`X-Sylvode-Attachment-File-Count` | API は同じ値の `X-OpenPR-Attachment-Count` と `X-OpenPR-Attachment-File-Count` も返します。 |
| 送信 Webhook の `User-Agent` | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | 旧トークンはコメント部分に残ります。後述の[動作の変更](#user-agent)を参照してください。 |

### 変わらないもの

以下は安定した識別子です。名称は変わらず、削除の予定もありません。

- REST API のプレフィックス `/api/v1` とそのスキーマ識別子
- MCP ツール名とその入力・出力スキーマ
- データベース、ロール、テーブル、カラムの名前とマイグレーション履歴（例：`openpr` データベースとロール）
- プラグイン ABI：`openpr_alloc`、`openpr_invoke`、`openpr_plugin_abi_version`、`openpr-plugin-v1.wit`
- ボットトークンのプレフィックス `opr_`
- compose のサービスラベル `api`、`worker`、`mcp-server`、`frontend` と、compose ネットワーク名 `openpr-network`
- サービス用実行ファイル `mcp-server serve`
- 開発・CI 用の変数 `OPENPR_TEST_DATABASE_URL`
- Webhook のリポジトリ `https://github.com/sylvode/sylvode`

### 競合時のルール

新旧の入力が食い違う場合、Sylvode は推測せずに拒否します。

- **設定ファイルが両方存在する。** `config/sylvode.toml` と `config/openpr.toml` が両方ある場合、起動は失敗します。両方を残しておく間は `--config <path>` でどちらかを明示的に指定してください。
- **compose 変数の競合。** `SYLVODE_*` 変数と対応する旧変数の両方が異なる値で設定されている場合、`scripts/start.sh` はエラーで停止します。値が同じなら受け付けます。
- **帰属ヘッダーの競合。** 同じフィールドの正式ヘッダーと旧ヘッダー、またはいずれかの重複出現が異なる値を持つ場合、API はどちらかを選ぶのではなく、エンベロープコード `401` でリクエストを拒否します。
- **Webhook 署名ヘッダーの競合。** 署名ヘッダーが異なる署名を持つ場合、たとえ一方が有効であっても、Sylvode Webhook は `401` でリクエストを拒否します。
- **セーフモード変数の競合。** `SYLVODE_WEBHOOK_SAFE_MODE` と `OPENPR_WEBHOOK_SAFE_MODE` の値が食い違う場合、Sylvode Webhook は起動を拒否します。

### 動作の変更：Webhook の User-Agent {#user-agent}

`User-Agent` ヘッダーは 1 つの値しか持てないため、新旧両方の名前で送ることはできません。送信 Webhook は現在、次の値を送ります。

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

各配信レコードと一緒に保存される `request_headers` にも同じ値が入ります。

- ヘッダーの**どこかに** `OpenPR-Webhook/1.0` が含まれるかを調べる受信側は、そのまま動作します。
- ヘッダーを `OpenPR-Webhook/1.0` と**完全一致**で比較する受信側や、`OpenPR-Webhook/` で**始まるか**を確認する受信側は一致しなくなります。送信側をアップグレードする前に、`Sylvode-Webhook/` を受け付けるよう受信側を更新してください。

### アップグレード手順

1. データベースと既存の設定をバックアップします。
2. 新しいバイナリをインストールします。既存の `mcp-server` の呼び出しと旧設定ファイルは引き続き動作しますが、上記の非推奨警告が出力されるようになります。
3. スクリプト内の `mcp-server <command>` を `sylvode <command>` に置き換えます。出力と終了コードは同一です。
4. 旧設定を Sylvode のファイル名にコピーし（例：`config/openpr.toml` を `config/sylvode.toml` に）、両者を比較してから、デフォルト探索に頼る前に旧ファイルを削除またはアーカイブします。
5. compose 変数を `SYLVODE_*` の名前に移行します。競合する値は定義しないでください。データディレクトリやデータベースの名前変更は不要です。
6. `User-Agent` を完全一致または前方一致で照合している Webhook 受信側を更新します。
7. MCP リソースは `sylvode://` の URI で読み込みます。

以前のリリースへのロールバックは安全です。以前のリリースは旧名称をすべて保持しており、新しいヘッダー、警告、`_meta.deprecation` を無視します。
