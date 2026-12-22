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
| Rustツールチェーン | Composeでのインストールとソースビルド | `scripts/start.sh` はホスト上で `cargo build --workspace --release` を実行し、`Dockerfile.prebuilt` がそのバイナリをイメージにコピーする。`rust-toolchain.toml` でRust 1.97.1に固定されている |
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
| `webhook` | `9090`（`connectors` プロファイル指定時のみ） | 任意の [Sylvode Webhook](/ja/sylvode-webhook/) レシーバー |

`SYLVODE_BIND_HOST` で別途指定しない限り、ポートは `127.0.0.1` で公開されます。Compose変数については [設定](../configuration/#docker-compose-variables) を参照してください。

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
Web UIにはサインアップページがありません。最初のアカウントは、データベースにユーザーが存在しない間に `POST /api/v1/auth/register` で作成し、そのアカウントがシステム管理者になります。APIに他者がアクセスできるようになる前に実行してください。[クイックスタート](./quickstart) を参照してください。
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

APIとワーカー向けには少なくとも `database.url` と `auth.jwt_secret` を、MCPサーバー向けには `[mcp]` セクションを設定してください。ホスト上で実行する場合は公開ポートを通じてPostgreSQLに接続するため、`database.url` にはComposeのホスト名 `postgres` ではなく `localhost` を指定する必要があります。[設定リファレンス](../configuration/) を参照してください。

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

- [クイックスタート](./quickstart) -- 最初の管理者、ワークスペース、プロジェクトを作成する
- [Dockerデプロイメント](../deployment/docker) -- Composeスタックの詳細
- [プロダクションデプロイメント](../deployment/production) -- リバースプロキシ、シークレット、バックアップ
