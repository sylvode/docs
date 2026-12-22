---
title: プロダクションデプロイメント
description: "Sylvodeをプロダクション環境でデプロイします。HTTPS付きのリバースプロキシの背後に配置し、設定ファイルに本番用のシークレットを設定し、PostgreSQLのバックアップとセキュリティチェックリストを用意します。"
---

# プロダクションデプロイメント

このガイドでは、同梱のComposeスタックをHTTPS、リバースプロキシ、本番用のシークレット、バックアップとともにプロダクション環境で運用する方法を説明します。

## アーキテクチャ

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

## 前提条件

- [インストール](../getting-started/installation#prerequisites) に記載のとおり、Dockerと `docker compose` プラグイン（またはPodman）、Rustツールチェーン、Python 3.11+ を備えたホスト
- ホストを指すドメイン名

## ステップ1：設定の生成と確認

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

## ステップ2：スタックの起動

```bash
bash scripts/start.sh
```

スクリプトはバイナリをビルドし、サービスを起動して、API、MCPサーバー、フロントエンドが `127.0.0.1` で応答するまで待機します。

## ステップ3：リバースプロキシの設定

ホスト上でCaddyを使う場合：

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

CaddyはTLS証明書を自動的に取得・更新します。nginxの場合は、ホスト名を `127.0.0.1:3000` へプロキシし、普段使っているツールで証明書を取得してください。

## ステップ4：管理者の作成

最初のアカウントは、ユーザーが1人も存在しない間に `POST /api/v1/auth/register` で作成し、そのアカウントがシステム管理者になります。URLを共有する前に、初回起動直後に実行してください：

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

それ以降、登録には管理者のトークンが必要になります。

## MCPサーバーの公開

MCPサーバーは `127.0.0.1:8090` で公開されます。リモートのAIクライアントが必要とする場合は、専用のホスト名またはパスでリバースプロキシの背後に配置してください。`/health` を除くすべてのリクエストには呼び出し元自身の `Authorization: Bearer opr_...` トークンが必要で、サーバー自身は独自のIDを持たないため、認証されていない呼び出し元は `/health` 以外には何も到達できません。

プロキシ経由でSSEを使う場合は、`/sse` でレスポンスのバッファリングを無効にしてください（例：Caddyの `flush_interval -1`）。

## セキュリティチェックリスト

### 認証

- [ ] `auth.jwt_secret` が16文字以上のランダムな値である（16進数64文字を推奨）
- [ ] トークンの有効期間（`access_ttl_seconds`、`refresh_ttl_seconds`）がポリシーに合っている
- [ ] デプロイ直後に最初の管理者アカウントを作成した
- [ ] ボットトークンに最小限の権限（`read`、`write`、`admin`）と適切なトランスポート範囲が設定されている

### データベース

- [ ] 強力な `POSTGRES_PASSWORD` を使い、`database.url` 内のパスワードと同一である
- [ ] PostgreSQLが公開されていない（ComposeファイルはComposeネットワーク上で `expose` するだけ）
- [ ] 定期的なバックアップ（後述）

### ネットワーク

- [ ] リバースプロキシ経由のHTTPS
- [ ] ホスト外部から直接ポートに到達する必要がない限り、`SYLVODE_BIND_HOST` を `127.0.0.1` のままにしている
- [ ] プロキシのポートのみを許可するファイアウォール
- [ ] `[outbound] allowed_hosts` には必要な内部Webhookレシーバーのみを列挙し、`allow_private` は `false` のまま

### アプリケーション

- [ ] プロダクションでは `[logging] filter` に `debug` や `trace` のディレクティブを含めない
- [ ] `./uploads` のディスク使用量を監視している、または `[storage] backend = "s3"` を使用している
- [ ] コンテナのログローテーションを設定している

## データベースのバックアップ

`scripts/backup-db.sh` は `openpr` データベースのgzip圧縮した `pg_dump` を `backups/openpr_backup_<timestamp>.sql.gz` に書き出し、直近7件のバックアップを保持します：

```bash
bash scripts/backup-db.sh
```

cronで実行します。例えば毎日午前2時に実行する場合：

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` はバックアップを復元します。`openpr` データベースを削除して再作成するため、実行後に `api`、`worker`、`mcp-server` を再起動してください。

## 監視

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

## スケーリングの考慮事項

- **ワーカー**：キューを利用するパイプラインは `SELECT ... FOR UPDATE SKIP LOCKED` で行を取得し、ガバナンスの決済処理はデータベースのアドバイザリーロックを取得するため、複数のワーカーインスタンスで1つのデータベースを共有できます。
- **MCPサーバー**：データベース接続も独自のIDも持たず、すべての呼び出しをAPIへ転送します。
- **PostgreSQL**：高可用性が必要な場合は、PostgreSQLのレプリケーションまたはマネージドデータベースを使用し、`database.url` をそこに向けてください。

## アップデート

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` は既存の設定ファイルを保持したまま、バイナリを再ビルドしてコンテナを再作成します。APIは起動時に新しいマイグレーションを適用します。OpenPRという名前のリリースからアップグレードする場合は、先に [OpenPR からの移行](../getting-started/migrating-from-openpr) を読んでください。

## 次のステップ

- [Dockerデプロイメント](./docker) -- Composeスタックの詳細
- [設定](../configuration/) -- すべての設定キー
- [トラブルシューティング](../troubleshooting/) -- よくある問題
