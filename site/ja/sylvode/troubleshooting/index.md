---
title: トラブルシューティング
description: Sylvode の一般的な問題（設定エラー、データベース接続、認証、ボットトークン、Docker と Podman、MCP サーバー、フロントエンド）の解決策。
---
# トラブルシューティング

このページでは、Sylvode の実行時によく発生する問題とその解決策を説明します。

## 設定

### 「configuration file not found」

```
Error: configuration file not found at /path/./config/sylvode.toml. Sylvode is configured by file only and reads no environment variables: ...
```

各バイナリは自身の TOML ファイルだけを読み込みます。`--config` を指定しない限り、パスは作業ディレクトリからの相対パスとして解決されます。データベース URL などの環境変数は無視されます。

**解決策**: `config/sylvode.example.toml` を `config/sylvode.toml` にコピーし、すべての `replace_with_*` プレースホルダーを置き換えてから、`config/` を含むディレクトリでバイナリを起動するか、`--config /absolute/path/to/sylvode.toml` を指定してください。

### 「both config/sylvode.toml and legacy config/openpr.toml exist」

新しいファイルとレガシーファイルの両方が存在しており、Sylvode はどちらかを黙って選ぶことはしません。

**解決策**: どちらか一方を削除またはアーカイブするか、`--config` を明示的に指定してください。[OpenPR からの移行](/ja/sylvode/getting-started/installation#migrating-from-openpr)を参照してください。

### 「unknown field」や使用できない値の一覧が表示されて起動に失敗する

未知のキーは拒否され、検証では欠けている値や無効な値がすべて 1 つのエラーにまとめて報告されます。削除済みの `mcp.auth_token` がまだ含まれているファイルは、説明付きで拒否されます。

**解決策**: `config/sylvode.example.toml` を参考に、報告された値を一度にすべて修正してください。compose ファイルについては、`bash scripts/start.sh --check-config` で何も起動せずに問題を報告できます。

## データベース接続

### API が「connection refused」で起動に失敗する

**解決策**: compose スタックでは、API は PostgreSQL のヘルスチェックを待ちます（`condition: service_healthy` 付きの `depends_on`）。ホスト側で実行する場合、`database.url` には compose のホスト名 `postgres` ではなく、`localhost` と公開ポートを指定する必要があります。`scripts/dev-up.sh` は compose の PostgreSQL を `127.0.0.1:5432` で公開します。

### すべてのクエリが認証エラーで失敗する

`database.url` のパスワードが、PostgreSQL ボリュームの初期化時に使われたパスワードと一致していません。PostgreSQL イメージが `POSTGRES_PASSWORD` を適用するのは、空のボリュームを初期化するときだけです。

**解決策**: `config/sylvode.compose.toml` の `database.url` を、ボリューム作成時のパスワードに合わせてください。`.env` と `database.url` が食い違っている場合、`scripts/start.sh` は起動を拒否します。

### マイグレーション

API は起動時に未適用のマイグレーションを適用し、マイグレーション台帳に記録します。マイグレーションに失敗すると API は停止します。`[migrations] replay` と `continue_on_error` は復旧用に用意されたもので、復旧後は再びオフにしてください。

## 認証

### 再起動後に「Invalid token」になる

トークンは `auth.jwt_secret` で署名されます。この値が変わると、既存のトークンはすべて無効になります。

**解決策**: 設定ファイルの `auth.jwt_secret` を固定し、ローテーションした後は再ログインしてください。

### 登録で「admin access required」が返される

登録が開放されているのは、ユーザーが 1 人も存在しない間だけです。最初のアカウントが作成された後は、`POST /api/v1/auth/register` にシステム管理者のトークンが必要です。

**解決策**: 追加のアカウントは管理者として作成してください（**Admin → Users**）。最初のアカウントを別の人が作成した場合は、データベースで自分のアカウントを昇格させます。

```bash
docker compose exec postgres psql -U openpr -d openpr \
  -c "UPDATE users SET role = 'admin' WHERE email = 'your@email.com';"
```

### ボットトークンが「bot credential is not valid for the presented transport」で拒否される

ボットトークンは 1 つのトランスポートサーフェスに紐付けられています。Web UI で作成したトークンは `rest` を使うため、MCP サーバーや CLI 経由で提示すると拒否されます。

**解決策**: 適切な `transport_surface`（`mcp_stdio`、`mcp_http`、`mcp_sse`、`cli`）でトークンを作成してください。[ボットトークン](/ja/sylvode/workspace/#bot-tokens)を参照してください。

## Docker / Podman

### `scripts/start.sh` が設定パスがディレクトリであると報告する

`docker compose` は、まだ存在しない設定ファイルをマウントするとディレクトリを作成してしまいます。

**解決策**: そのディレクトリを削除して（`rmdir config/sylvode.compose.toml`）、`scripts/start.sh` を再実行してください。

### コンテナが glibc エラーで終了する

バイナリはホスト上でビルドされて `SYLVODE_RUNTIME_BASE` にコピーされます。このイメージには、ホストと同じかそれより新しい glibc が含まれている必要があります。

**解決策**: `.env` の `SYLVODE_RUNTIME_BASE` を適合するイメージに設定してください。たとえば Debian 13 ホストでは `debian:trixie-slim` です。Debian ホストでは `scripts/start.sh` が自動的に設定します。

### アップロードが 500 で失敗する

コンテナは uid 1000 で実行されるため、`./uploads` に書き込めません。

**解決策**: `sudo chown -R 1000:1000 uploads` を実行するか、rootless Podman の場合は `podman unshare chown -R 1000:1000 uploads` を実行してください。

### フロントエンドに「502 Bad Gateway」が表示される

フロントエンドの nginx が API に到達できません。

**解決策**: 次を確認してください。
1. API コンテナが実行中であること：`docker compose ps`
2. API がコンテナ内で応答すること：`docker compose exec api curl -f http://localhost:8080/health`
3. API がコンテナ内で `0.0.0.0:8080` をリッスンしていること（`config/sylvode.compose.toml` の `[server] bind_addr`）。nginx は `api:8080` にプロキシするためです

### ポートの競合

公開ポートを別のサービスがすでに使用しています。

**解決策**: `docker-compose.yml` を編集するのではなく、`.env` でホストポートを変更してください。

```bash
SYLVODE_API_PORT=8082
SYLVODE_FRONTEND_PORT=3001
SYLVODE_MCP_PORT=8091
```

## MCP サーバー

### すべてのリクエストが 401 を返す

`/mcp/rpc`、`/sse`、`/messages` には `Authorization: Bearer <opr_ bot token>` が必要です。認証なしで使えるのは `/health` だけです。

**解決策**: 自分のワークスペースのボットトークンをヘッダーで送信してください。共有サーバーの場合は、`transport_surface` を `mcp_http` または `mcp_sse` にして作成したトークンを使います。

### サーバーは動いているのにツール呼び出しが失敗する

MCP サーバーは各呼び出しを `mcp.api_url` の API に転送します。

**解決策**: サーバーが読み込むファイルの `[mcp]` セクションを確認してください。

- `api_url` はサーバーの実行場所から到達できる必要があります。compose ネットワーク内では `http://api:8080`、ホストからは `http://localhost:8081` です
- `workspace_id` は、ボットトークンが属するワークスペースの UUID である必要があります
- stdio の場合、`bot_token` は `mcp_stdio` 用に作成された有効な `opr_` トークンである必要があります

### stdio トランスポートが機能しない

**解決策**: 作業ディレクトリは MCP クライアントが決めるため、バイナリと `--config` には絶対パスを使ってください。

```json
{
  "mcpServers": {
    "sylvode": {
      "command": "/absolute/path/to/mcp-server",
      "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
    }
  }
}
```

サーバーのログは stderr に出力され、stdout には JSON-RPC だけが流れます。

### SSE 接続が切断される

リバースプロキシが SSE ストリームをバッファリングしたり、タイムアウトさせたりすることがあります。

**解決策**: SSE エンドポイントのバッファリングを無効にしてください。例：

```
# Caddy
reverse_proxy /sse localhost:8090 {
    flush_interval -1
}
```

## フロントエンド

### ログインはできるがページが空のまま

API リクエストが失敗しています。ブラウザのコンソール（F12）で、失敗している `/api` リクエストを確認してください。

**解決策**: compose スタックと同様に、フロントエンドを nginx（または別のプロキシ）経由で配信し、`/api` が同一オリジンで API に届くようにしてください。

## パフォーマンス

### 検索が遅い

検索は、イシューのタイトルと説明、プロジェクトの名前とキー、コメント本文に対する、大文字小文字を区別しない部分一致（`ILIKE`）で行われます。

**解決策**: `type` と `limit` で検索を絞り込むか、`work_items.list` とそのフィルターを使って単一のプロジェクト内で検索してください。

## ヘルプの取得

ここで問題が解決しない場合：

1. 既知の問題について [GitHub の Issues](https://github.com/sylvode/sylvode/issues) を確認してください。
2. API、ワーカー、MCP サーバーのログ（`docker compose logs`）を確認してください。
3. エラー出力、環境、再現手順を添えて新しい issue を作成してください。
