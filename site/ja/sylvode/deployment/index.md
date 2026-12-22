---
title: デプロイ
---

# デプロイ

---

## Dockerデプロイメント {#docker}

Sylvodeには、PostgreSQL、API、ワーカー、MCPサーバー、フロントエンドを実行する `docker-compose.yml` が同梱されています。`scripts/start.sh` が必要なものをすべて準備し、起動します。

### クイックスタート

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

初回実行時、スクリプトは `.env` と2つの設定ファイル `config/sylvode.compose.toml`、`config/sylvode.compose.mcp.toml` を書き出して検証し、ホスト上でリリースバイナリをビルドしてから `docker compose up -d --build` を実行します。詳細は [インストール](/ja/sylvode/getting-started/installation#method-1-docker-compose-recommended) を、ファイルについては [設定](/ja/sylvode/configuration/#docker-compose-files) を参照してください。

### イメージのビルド方法

`api`、`worker`、`mcp-server` の各イメージは `Dockerfile.prebuilt` を使用します。これはホストの `target/release` にあるバイナリ（`APP_BIN`）をランタイムイメージ（`RUNTIME_BASE`、`SYLVODE_RUNTIME_BASE` から指定）にコピーするものです。ランタイムイメージにはホスト以上に新しいglibcが含まれている必要があります。Debianホストでは、`scripts/start.sh` が対応する `debian:<codename>-slim` を選んで `.env` に保存します。

`frontend` イメージは `frontend/Dockerfile` から、ビルドコンテナ内のBunでビルドされ、nginxで配信されます。`SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` を指定すると、代わりに既存の `frontend/build` を配信します。

### サービスアーキテクチャ

```mermaid
graph LR
    subgraph Docker["Compose network openpr-network"]
        PG["postgres<br/>:5432"]
        API["api<br/>:8080"]
        WORKER["worker"]
        MCP["mcp-server<br/>:8090"]
        FE["frontend<br/>nginx :80"]
    end

    API --> PG
    WORKER --> PG
    MCP --> API
    FE -->|"/api"| API

    USER["Browser"] -->|"host :3000"| FE
    AIBOT["AI assistants"] -->|"host :8090"| MCP
    CLIENT["API clients"] -->|"host :8081"| API
```

ボックス内のポートはコンテナポートです。ホストポートは `${SYLVODE_BIND_HOST:-127.0.0.1}` で公開されます。PostgreSQLは公開されません。

### サービス

#### postgres

```yaml
postgres:
  image: postgres:16
  environment:
    POSTGRES_DB: openpr
    POSTGRES_USER: openpr
    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD for PostgreSQL}
  expose:
    - "5432"
  volumes:
    - pgdata:/var/lib/postgresql/data
    - ./migrations:/docker-entrypoint-initdb.d
```

空の `pgdata` ボリュームで初めて起動すると、PostgreSQLイメージがデータベースを初期化し、`migrations/` 内のファイルを実行します。APIも起動時に未適用のマイグレーションを適用します。

#### api

```yaml
api:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      RUNTIME_BASE: ${SYLVODE_RUNTIME_BASE:-debian:bookworm-slim}
      APP_BIN: api
  command: ["/app/api", "--config", "/app/config/sylvode.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_API_PORT:-8081}:8080"
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
  depends_on:
    postgres:
      condition: service_healthy
```

フロントエンドのnginxが `api:8080` へプロキシするため、生成される `config/sylvode.compose.toml` は `bind_addr = "0.0.0.0:8080"` を設定します。

#### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

ワーカーはAPIと同じファイルを読み込み、ポートは公開しません。

#### mcp-server

```yaml
mcp-server:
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
  depends_on:
    api:
      condition: service_healthy
```

このファイルには `[logging]` と `[mcp]` のみが含まれ、`api_url = "http://api:8080"` が指定されています。すべてのHTTPリクエストには呼び出し元自身のボットトークンが必要です。[MCPサーバー](/ja/sylvode/mcp-server/#authentication) を参照してください。

#### frontend

```yaml
frontend:
  build:
    context: ./frontend
    dockerfile: ${SYLVODE_FRONTEND_DOCKERFILE:-Dockerfile}
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_FRONTEND_PORT:-3000}:80"
  depends_on:
    api:
      condition: service_healthy
```

#### webhook（任意） {#webhook}

`webhook` サービスは Sylvode Webhook レシーバーを実行し、`connectors` プロファイルを指定した場合のみ起動します：

```bash
docker compose --profile connectors up -d webhook
```

`docker-compose.yml` でのサービス定義：

```yaml
webhook:
  profiles:
    - connectors
  image: ${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}
  volumes:
    - ${SYLVODE_WEBHOOK_CONFIG:-./config/sylvode-webhook.example.toml}:/etc/sylvode-webhook/config.toml:ro
  command: ["/app/sylvode-webhook", "/etc/sylvode-webhook/config.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}:9090"
  restart: unless-stopped
```

`SYLVODE_WEBHOOK_IMAGE` と `SYLVODE_WEBHOOK_CONFIG` でイメージと設定ファイルを上書きできます。`scripts/start.sh` は旧来の `OPENPR_WEBHOOK_IMAGE` と `OPENPR_WEBHOOK_CONFIG` もこれらに対応付け、非推奨の警告を出力します。

`ghcr.io/sylvode/sylvode-webhook` というイメージ名は、0.3.3 より後の最初の Sylvode Webhook リリース以降にのみ存在します。これらの各リリースは同じイメージをレガシーのイメージ名でも同じダイジェストで公開し、イメージには `/app/sylvode-webhook` とレガシーの実行ファイルの両方が含まれます（インストール を参照）。そのリリースが公開されるまでは、既定値のままプロファイルを起動するとイメージの取得に失敗します。それより前のリリースを動かすには、`SYLVODE_WEBHOOK_IMAGE` にレガシーイメージの固定タグを設定し、サービスの `command` をレガシーの実行ファイルで上書きしてください。0.3.3 までのイメージには `/app/sylvode-webhook` が含まれないためです。両方のレガシー名は [OpenPR からの移行](/ja/sylvode/getting-started/installation#migrating-from-openpr) に記載されています。

サービスを起動する前に設定ファイルを編集してください。`security.webhook_secrets` のエントリはプレースホルダー `replace_with_webhook_secret` であり、Sylvode で作成した Webhook サブスクリプションの `secret` に置き換える必要があります。Sylvode Webhook は空のシークレットや自身のサンプルのプレースホルダーでは起動を拒否しますが、このプレースホルダーは認識しません。変更せずに起動すると、公開されている値で署名されたリクエストを受け付けてしまいます。サンプルはコンテナに必要なとおり `0.0.0.0:9090` で待ち受け、`security.allow_unsigned = false` です。ループバックではないこのアドレスで `allow_unsigned = true` にすると、`security.allow_unsigned_non_loopback = true` も設定しない限りサービスは起動を拒否します。拒否された設定はステータス 1 で終了し、`restart: unless-stopped` によって何度も再起動され、エラーは `docker compose logs webhook` で確認できます。起動時の拒否条件はすべて Webhook の [アップグレード時の確認事項](https://github.com/sylvode/sylvode#upgrade-checks) に記載されています。

### ボリューム

| ボリューム | 用途 |
|--------|---------|
| `pgdata` | PostgreSQLのデータ |
| `./uploads` | アップロードされたファイル（生成されるファイルでは `[storage] dir = "/app/uploads"`） |
| `./migrations` | データベース初回初期化用のSQLマイグレーション |
| `./config/*.toml` | 設定ファイル（読み取り専用でマウント） |

コンテナはuid 1000で実行されます。`./uploads` や設定ファイルが別のuidの所有になっている場合、`scripts/start.sh` が警告を出します。

### ヘルスチェック

| サービス | チェック | 間隔 |
|---------|-------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

### 一般的な操作

```bash
# View logs
docker compose logs -f api
docker compose logs -f mcp-server

# Restart a service
docker compose restart api

# Rebuild the binaries and restart
cargo build --workspace --release
docker compose up -d --build api

# Stop all services
docker compose down

# Stop and remove volumes (WARNING: deletes the database)
docker compose down -v

# Open psql in the database container
docker compose exec postgres psql -U openpr -d openpr

# Validate the configuration files without starting anything
bash scripts/start.sh --check-config
```

### Podman

`scripts/start.sh` は `docker compose` を実行します。Podmanホストでは、Podmanを基盤とする `docker` コマンドとComposeプロバイダーを用意してください。podman-composeでは、`SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` が一度だけビルドし、依存関係の順にサービスを起動します。フロントエンドのnginxは起動時にコンテナの `/etc/resolv.conf` からDNSリゾルバーを取得するため、Podman固有のリゾルバー設定は不要です。rootless Podmanでは、`scripts/start.sh` の提案どおり `podman unshare chown -R 1000:1000 uploads` で `./uploads` の所有権を修正してください。

### 次のステップ

- [プロダクションデプロイメント](#production) -- リバースプロキシ、HTTPS、セキュリティ
- [設定](/ja/sylvode/configuration/) -- 設定ファイルとCompose変数
- [トラブルシューティング](/ja/sylvode/troubleshooting/) -- よくある問題

---

## プロダクションデプロイメント {#production}

このガイドでは、同梱のComposeスタックをHTTPS、リバースプロキシ、本番用のシークレット、バックアップとともにプロダクション環境で運用する方法を説明します。

### アーキテクチャ

```mermaid
graph LR
    INTERNET["Internet<br/>:443"] --> PROXY["Reverse proxy<br/>(Caddy or nginx), TLS"]
    PROXY --> FE["frontend<br/>127.0.0.1:3000"]
    FE -->|"/api"| API["api<br/>container :8080"]
    PROXY -.->|"optional"| MCP["mcp-server<br/>127.0.0.1:8090"]
    MCP --> API
    API --> PG["postgres"]
    WORKER["worker"] --> PG
```

フロントエンドのnginxがWeb UIを配信し、`/api` をAPIへプロキシするため、ポート `3000` の前に公開ホスト名を1つ置くだけで両方を提供できます。Composeスタックはデフォルトでポートを `127.0.0.1` に公開するため、同じホスト上のリバースプロキシを経由しないと到達できません。

### 前提条件

- [インストール](/ja/sylvode/getting-started/installation#prerequisites) に記載のとおり、Dockerと `docker compose` プラグイン（またはPodman）、Rustツールチェーン、Python 3.11+ を備えたホスト
- ホストを指すドメイン名

### ステップ1：設定の生成と確認

```bash
git clone https://github.com/sylvode/sylvode.git /opt/sylvode
cd /opt/sylvode
bash scripts/start.sh --check-config
```

これにより、ランダムな初期値を持つ `.env`、`config/sylvode.compose.toml`、`config/sylvode.compose.mcp.toml` が書き出されて検証されますが、何も起動しません。本番稼働の前に：

- `config/sylvode.compose.toml` を確認します。`[auth] jwt_secret` はランダムな16進数64文字の値です。特定の値が必要な場合は置き換えてください（`openssl rand -hex 32`）。後からローテーションすると、発行済みのすべてのトークンが無効になります。
- `.env` 内の `POSTGRES_PASSWORD` と `database.url` 内のパスワードは同一に保つ必要があります。両者が異なる場合、`scripts/start.sh` は処理を続行しません。PostgreSQLイメージがパスワードを適用するのは、空のボリュームを初期化するときだけです。
- `config/sylvode.compose.mcp.toml` には、検証を通すためだけのプレースホルダーの `bot_token` と `workspace_id` の値が入っています。ワークスペースが作成されたら、`workspace_id` をそのUUIDに置き換えてください。HTTPトランスポートはすべてのリクエストを呼び出し元自身のボットトークンとして処理するため、そこでは `bot_token` は使用されません。
- ログ転送ツール向けに `[logging] format = "json"`（生成時のデフォルト）を設定します。

::: danger シークレット
生成されたファイルにはシークレットが含まれており、コミットされません。コンテナが読めるようにモード `644` になっているため、代わりにデプロイメントディレクトリへのアクセスを制限してください（例：`chmod 750 /opt/sylvode`）。
:::

### ステップ2：スタックの起動

```bash
bash scripts/start.sh
```

スクリプトはバイナリをビルドし、サービスを起動して、API、MCPサーバー、フロントエンドが `127.0.0.1` で応答するまで待機します。

### ステップ3：リバースプロキシの設定

ホスト上でCaddyを使う場合：

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

CaddyはTLS証明書を自動的に取得・更新します。nginxの場合は、ホスト名を `127.0.0.1:3000` へプロキシし、普段使っているツールで証明書を取得してください。

### ステップ4：管理者の作成

最初のアカウントは、ユーザーが1人も存在しない間に `POST /api/v1/auth/register` で作成し、そのアカウントがシステム管理者になります。URLを共有する前に、初回起動直後に実行してください：

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

それ以降、登録には管理者のトークンが必要になります。

### MCPサーバーの公開

MCPサーバーは `127.0.0.1:8090` で公開されます。リモートのAIクライアントが必要とする場合は、専用のホスト名またはパスでリバースプロキシの背後に配置してください。`/health` を除くすべてのリクエストには呼び出し元自身の `Authorization: Bearer opr_...` トークンが必要で、サーバー自身は独自のIDを持たないため、認証されていない呼び出し元は `/health` 以外には何も到達できません。

プロキシ経由でSSEを使う場合は、`/sse` でレスポンスのバッファリングを無効にしてください（例：Caddyの `flush_interval -1`）。

### セキュリティチェックリスト

#### 認証

- [ ] `auth.jwt_secret` が16文字以上のランダムな値である（16進数64文字を推奨）
- [ ] トークンの有効期間（`access_ttl_seconds`、`refresh_ttl_seconds`）がポリシーに合っている
- [ ] デプロイ直後に最初の管理者アカウントを作成した
- [ ] ボットトークンに最小限の権限（`read`、`write`、`admin`）と適切なトランスポート範囲が設定されている

#### データベース

- [ ] 強力な `POSTGRES_PASSWORD` を使い、`database.url` 内のパスワードと同一である
- [ ] PostgreSQLが公開されていない（ComposeファイルはComposeネットワーク上で `expose` するだけ）
- [ ] 定期的なバックアップ（後述）

#### ネットワーク

- [ ] リバースプロキシ経由のHTTPS
- [ ] ホスト外部から直接ポートに到達する必要がない限り、`SYLVODE_BIND_HOST` を `127.0.0.1` のままにしている
- [ ] プロキシのポートのみを許可するファイアウォール
- [ ] `[outbound] allowed_hosts` には必要な内部Webhookレシーバーのみを列挙し、`allow_private` は `false` のまま

#### アプリケーション

- [ ] プロダクションでは `[logging] filter` に `debug` や `trace` のディレクティブを含めない
- [ ] `./uploads` のディスク使用量を監視している、または `[storage] backend = "s3"` を使用している
- [ ] コンテナのログローテーションを設定している

### データベースのバックアップ

`scripts/backup-db.sh` は `openpr` データベースのgzip圧縮した `pg_dump` を `backups/openpr_backup_<timestamp>.sql.gz` に書き出し、直近7件のバックアップを保持します：

```bash
bash scripts/backup-db.sh
```

cronで実行します。例えば毎日午前2時に実行する場合：

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` はバックアップを復元します。`openpr` データベースを削除して再作成するため、実行後に `api`、`worker`、`mcp-server` を再起動してください。

### 監視

```bash
# API liveness and readiness (readiness pings the database)
curl -f http://127.0.0.1:8081/health
curl -f http://127.0.0.1:8081/ready

# MCP server
curl -f http://127.0.0.1:8090/health

# Logs
docker compose logs -f
docker compose logs -f api --tail=100
```

### スケーリングの考慮事項

- **ワーカー**：キューを利用するパイプラインは `SELECT ... FOR UPDATE SKIP LOCKED` で行を取得し、ガバナンスの決済処理はデータベースのアドバイザリーロックを取得するため、複数のワーカーインスタンスで1つのデータベースを共有できます。
- **MCPサーバー**：データベース接続も独自のIDも持たず、すべての呼び出しをAPIへ転送します。
- **PostgreSQL**：高可用性が必要な場合は、PostgreSQLのレプリケーションまたはマネージドデータベースを使用し、`database.url` をそこに向けてください。

### アップデート

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` は既存の設定ファイルを保持したまま、バイナリを再ビルドしてコンテナを再作成します。APIは起動時に新しいマイグレーションを適用します。OpenPRという名前のリリースからアップグレードする場合は、先に [OpenPR からの移行](/ja/sylvode/getting-started/installation#migrating-from-openpr) を読んでください。

### 次のステップ

- [Dockerデプロイメント](#docker) -- Composeスタックの詳細
- [設定](/ja/sylvode/configuration/) -- すべての設定キー
- [トラブルシューティング](/ja/sylvode/troubleshooting/) -- よくある問題
