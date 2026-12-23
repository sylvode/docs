---
title: デプロイと設定
---

# デプロイと設定

---

## Dockerデプロイ {#docker}

Distは組み込みフロントエンドを持つGoバイナリを含む単一のDockerイメージとして提供されます。追加のコンテナは不要です -- 永続データのためにボリュームをマウントするだけです。

### クイックスタート

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### Docker Compose

`docker-compose.yml`を作成します：

```yaml
version: "3.8"

services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "127.0.0.1:8000:8000"
    environment:
      DIST_ADMIN_TOKEN: ${DIST_ADMIN_TOKEN}
      DIST_UPLOAD_TOKEN: ${DIST_UPLOAD_TOKEN}
      DIST_PRIMARY_DOMAIN: ${DIST_PRIMARY_DOMAIN:-http://localhost:8000}
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:8000/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s

volumes:
  dist-data:
  dist-uploads:
```

composeファイルと並んで`.env`ファイルを作成します：

```bash
DIST_ADMIN_TOKEN=your-secure-admin-token
DIST_UPLOAD_TOKEN=your-secure-upload-token
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

サービスを起動します：

```bash
docker compose up -d
```

### ボリューム

| マウントポイント | 目的 | バックアップ必須 |
|-------------|---------|-----------------|
| `/data` | SQLiteデータベース | はい |
| `/app/uploads` | アップロードされたバイナリファイル | はい（S3使用時を除く） |
| `/app/config.json` | 設定ファイル（オプション） | はい |

::: warning データの永続性
ボリュームマウントなしでは、コンテナが再作成されるとすべてのデータが失われます。プロダクション使用では常に`/data`と`/app/uploads`をマウントしてください。
:::

### 設定ファイルを使用する

完全な制御のために設定ファイルをマウントします：

```yaml
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
      - ./config.json:/app/config.json:ro
```

### ヘルスチェック

Distは`/healthz`でヘルスエンドポイントを公開しています：

```bash
curl http://localhost:8000/healthz
# {"ok": true}
```

上記のDocker Composeの例にはヘルスチェック設定が含まれています。KubernetesやNomadなどのオーケストレーターでは、このエンドポイントをライブネスとレディネスプローブに使用します。

### マルチアーキテクチャ

DistのDockerイメージは`linux/amd64`と`linux/arm64`の両方をサポートしています。Dockerはホストに適したアーキテクチャを自動的にプルします。

マルチアーキテクチャイメージを自分でビルドするには：

```bash
./scripts/docker-build.sh
```

これはDocker Buildxを使用して両方のアーキテクチャのイメージを作成します。

### リソース要件

Distは軽量です：

| リソース | 最低 | 推奨 |
|----------|---------|-------------|
| CPU | 1コア | 2コア |
| RAM | 64 MB | 256 MB |
| ディスク | 100 MB（アプリ） | アップロードファイルに依存 |

SQLiteデータベースとGoバイナリのオーバーヘッドは最小限です。リソース使用量は主にアップロードストレージと同時接続数によってスケールします。

### ログ

コンテナログを表示します：

```bash
docker logs -f dist
```

Distはログ集約ツールに対応した構造化フォーマットでstdoutにログを出力します。

### アップデート

```bash
docker compose pull
docker compose up -d
```

::: tip ゼロダウンタイムアップデート
Distは素早く起動します（1秒未満）。ほぼゼロのダウンタイムアップデートのために、ヘルスチェックを通過した新しいコンテナに自動的にトラフィックをルーティングするリバースプロキシヘルスチェックを使用します。
:::

### 次のステップ

- [プロダクションデプロイ](#production) -- リバースプロキシ、TLS、セキュリティ
- [設定リファレンス](#configuration) -- すべての設定オプション
- [トラブルシューティング](/ja/dist/troubleshooting/) -- よくあるDockerの問題

---

## プロダクションデプロイ {#production}

このガイドでは、Distをプロダクション環境で実行するために必要なすべてをカバーします：TLSを使用したリバースプロキシ、安全なトークン設定、バックアップ戦略、監視。

### アーキテクチャ

```mermaid
graph LR
    USER["ユーザー / CIパイプライン"]
    PROXY["リバースプロキシ<br/>Nginx / Caddy<br/>TLS終端"]
    DIST["Distサーバー<br/>:8000"]
    DB["SQLite<br/>/data/dist.db"]
    STORAGE["ファイルストレージ<br/>ローカルまたはS3/R2"]

    USER -->|HTTPS :443| PROXY
    PROXY -->|HTTP :8000| DIST
    DIST --> DB
    DIST --> STORAGE
```

### リバースプロキシのセットアップ

#### Caddy（推奨）

CaddyはLet's EncryptからTLS証明書を自動的に取得して更新します：

```
dist.example.com {
    reverse_proxy localhost:8000
}
```

これだけです。CaddyはHTTPS、HTTP/2、証明書管理を自動的に処理します。

#### Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name dist.example.com;

    ssl_certificate /etc/letsencrypt/live/dist.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/dist.example.com/privkey.pem;

    client_max_body_size 2G;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # 大容量ファイルのアップロード
        proxy_request_buffering off;
        proxy_read_timeout 600s;
    }
}

server {
    listen 80;
    server_name dist.example.com;
    return 301 https://$host$request_uri;
}
```

::: warning client_max_body_size
最大ビルドサイズに十分な`client_max_body_size`を設定してください。IPAおよびAPKファイルは数百メガバイトになる場合があります。上記の例では最大2 GBを許可しています。
:::

#### TLS証明書の取得

NginxでCertbotを使用する：

```bash
sudo certbot --nginx -d dist.example.com
```

Certbotスタンドアロンを使用する：

```bash
sudo certbot certonly --standalone -d dist.example.com
```

### セキュリティチェックリスト

#### 1. デフォルトトークンを変更する

安全なランダムトークンを生成します：

```bash
# ランダムな32文字のトークンを生成
openssl rand -hex 16
```

環境変数または設定を通じて設定します：

```bash
DIST_ADMIN_TOKEN=$(openssl rand -hex 16)
DIST_UPLOAD_TOKEN=$(openssl rand -hex 16)
```

#### 2. ローカルホストにバインドする

リバースプロキシを通じてのみDistを公開します：

```yaml
ports:
  - "127.0.0.1:8000:8000"  # 0.0.0.0:8000ではない
```

#### 3. プライマリドメインを設定する

iOSマニフェストとコールバックのために正しい公開ドメインを設定します：

```bash
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

::: danger iOSマニフェスト
`primary_domain`が間違っていると、iOS OTAインストールは失敗します。マニフェストplistにはiOSがIPAファイルを取得するために使用するダウンロードURLが含まれています。これらのURLはユーザーのデバイスから到達可能でなければなりません。
:::

#### 4. アップロードトークンを分離する

異なるCI/CDパイプラインやチームメンバーに異なるアップロードトークンを発行します：

```json
{
  "auth": {
    "upload_tokens": [
      "token-for-ios-pipeline",
      "token-for-android-pipeline",
      "token-for-desktop-pipeline"
    ],
    "admin_tokens": [
      "admin-token-for-ops-team"
    ]
  }
}
```

これにより、他のパイプラインを中断することなく個別のトークンを取り消せます。

### バックアップ戦略

#### バックアップするもの

| コンポーネント | パス | サイズ | 頻度 |
|-----------|------|------|-----------|
| SQLiteデータベース | `/data/dist.db` | 小（通常100 MB未満） | 毎日 |
| アップロードされたファイル | `/app/uploads/` | 大きくなる可能性あり | 各アップロード後（またはS3を使用） |
| 設定ファイル | `config.json` | 非常に小さい | 変更時 |

#### SQLiteバックアップ

```bash
# データベースファイルをコピー（Distの実行中も安全 -- SQLiteはWALモードを使用）
cp /data/dist.db /backups/dist-$(date +%Y%m%d).db
```

#### 自動バックアップスクリプト

```bash
#!/bin/bash
BACKUP_DIR="/backups/dist"
DATE=$(date +%Y%m%d-%H%M)

mkdir -p "$BACKUP_DIR"

# データベース
cp /path/to/data/dist.db "$BACKUP_DIR/dist-$DATE.db"

# アップロード（ローカルストレージを使用する場合）
tar czf "$BACKUP_DIR/uploads-$DATE.tar.gz" /path/to/uploads/

# 古いバックアップをクリーンアップ（30日間保持）
find "$BACKUP_DIR" -name "*.db" -mtime +30 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete
```

::: tip S3ストレージ
S3互換ストレージ（R2、AWS S3、MinIO）を使用する場合、アップロードされたファイルはすでに冗長なストレージバックエンドにあります。SQLiteデータベースのみをバックアップする必要があります。
:::

### 監視

#### ヘルスチェック

`/healthz`エンドポイントを監視します：

```bash
curl -sf http://localhost:8000/healthz || echo "Dist is down"
```

#### アップタイム監視

アップタイム監視サービス（UptimeRobot、Hetrixなど）を以下に向けます：

```
https://dist.example.com/healthz
```

期待されるレスポンス：HTTP 200で`{"ok": true}`。

#### ログ監視

Distはstdoutにログを出力します。コンテナランタイムのログドライバーを使用してログを集約システムに転送します：

```yaml
services:
  dist:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### フルプロダクションDocker Compose

```yaml
version: "3.8"

services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "127.0.0.1:8000:8000"
    environment:
      DIST_ADMIN_TOKEN: ${DIST_ADMIN_TOKEN}
      DIST_UPLOAD_TOKEN: ${DIST_UPLOAD_TOKEN}
      DIST_PRIMARY_DOMAIN: https://dist.example.com
    volumes:
      - dist-data:/data
      - dist-uploads:/app/uploads
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:8000/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
    deploy:
      resources:
        limits:
          memory: 512M

volumes:
  dist-data:
  dist-uploads:
```

### 次のステップ

- [Dockerデプロイ](#docker) -- Docker基本と設定
- [設定リファレンス](#configuration) -- すべての設定
- [トラブルシューティング](/ja/dist/troubleshooting/) -- よくあるプロダクションの問題

---

## 設定リファレンス {#configuration}

Distは`config.json`ファイル、環境変数、または管理パネル（ストレージやApple APIなどのランタイム設定）を通じて設定できます。

### 設定の優先順位

1. **環境変数** -- 最高優先度、すべてを上書き
2. **config.jsonファイル** -- 起動時に読み込まれる
3. **デフォルト値** -- 何も指定されていない場合に使用

### 設定ファイル

作業ディレクトリに`config.json`を作成します（またはDockerでマウント）：

```json
{
  "server": {
    "port": "8000",
    "primary_domain": "https://dist.example.com",
    "secondary_domains": [
      "https://cdn1.example.com",
      "https://cdn2.example.com"
    ],
    "organization": "Your Company Name",
    "bundle_id_prefix": "com.yourcompany.dist",
    "data_dir": "data",
    "db_path": "data/dist.db",
    "dev_proxy_front": "",
    "dev_proxy_admin": ""
  },
  "auth": {
    "upload_tokens": ["your-upload-token"],
    "admin_tokens": ["your-admin-token"]
  }
}
```

### サーバー設定

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `server.port` | string | `"8000"` | HTTPリッスンポート |
| `server.primary_domain` | string | `"http://localhost:8000"` | マニフェスト、コールバック、ダウンロードリンクで使用される公開URL |
| `server.secondary_domains` | string[] | `[]` | 追加ドメイン（CDN、代替アクセス） |
| `server.organization` | string | `"Dist Distribution"` | iOSモバイル設定プロファイルに表示される組織名 |
| `server.bundle_id_prefix` | string | `""` | 生成されたプロファイルのバンドルIDプレフィックス |
| `server.data_dir` | string | `"data"` | SQLiteデータベース用ディレクトリ |
| `server.db_path` | string | `"data/dist.db"` | 明示的なデータベースファイルパス |
| `server.dev_proxy_front` | string | `""` | 公開ページ用Vite開発サーバーURL（開発時のみ） |
| `server.dev_proxy_admin` | string | `""` | 管理パネル用Vite開発サーバーURL（開発時のみ） |

::: warning プライマリドメイン
`primary_domain`設定はiOS OTA配布にとって重要です。エンドユーザーがアクセスするHTTPS URLでなければなりません。iOSマニフェストファイルはダウンロードリンクにこのURLを使用し、UDIDコールバックはこのドメインにリダイレクトします。
:::

### 認証

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `auth.upload_tokens` | string[] | `["dev-upload-token"]` | アップロードAPIのトークン |
| `auth.admin_tokens` | string[] | `["dev-admin-token"]` | 管理APIのトークン（アップロード権限を含む） |

::: danger デフォルトトークンを変更する
デフォルトトークン（`dev-upload-token`と`dev-admin-token`）は開発用のみです。プロダクションにデプロイする前に必ず変更してください。
:::

各スコープで複数のトークンがサポートされており、異なるCI/CDパイプラインやチームメンバーに異なるトークンを発行し、個別に取り消せます。

### 環境変数

環境変数で任意の設定値を上書きします：

| 変数 | 設定の同等物 | 説明 |
|----------|-------------------|-------------|
| `DIST_PORT` | `server.port` | HTTPリッスンポート |
| `DIST_DATA_DIR` | `server.data_dir` | データベースディレクトリ |
| `DIST_PRIMARY_DOMAIN` | `server.primary_domain` | 公開ドメインURL |
| `DIST_ADMIN_TOKEN` | `auth.admin_tokens[0]` | 管理トークン（最初のトークンを置き換え） |
| `DIST_UPLOAD_TOKEN` | `auth.upload_tokens[0]` | アップロードトークン（最初のトークンを置き換え） |

例：

```bash
DIST_PORT=9000 \
DIST_PRIMARY_DOMAIN=https://dist.example.com \
DIST_ADMIN_TOKEN=secure-random-token \
./dist
```

### ストレージ設定

#### ローカルストレージ（デフォルト）

ファイルは作業ディレクトリに対する相対パス`uploads/{product_id}/{variant_id}/{release_id}/filename.ext`に保存されます。追加設定は不要です。

#### S3互換ストレージ

管理パネルの**設定 > ストレージ**でS3ストレージを設定するか、APIを通じて設定します：

```bash
curl -X PUT http://localhost:8000/admin/api/settings \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "storage_type": "s3",
    "s3_endpoint": "https://account-id.r2.cloudflarestorage.com",
    "s3_bucket": "dist-uploads",
    "s3_access_key": "your-access-key",
    "s3_secret_key": "your-secret-key",
    "s3_public_url": "https://cdn.example.com"
  }'
```

サポートされるプロバイダー：
- **Cloudflare R2** -- 外部転送料金なし、S3互換
- **AWS S3** -- 標準S3
- **MinIO** -- セルフホスト型S3互換ストレージ
- その他のS3互換プロバイダー

::: tip アップロードドメイン
プライマリドメインにファイルサイズのCDN制限がある場合は、大容量ファイルのアップロード時にCDN制限をバイパスする別ドメインとして`upload_domain`を設定します。
:::

### Apple Developer API

デバイスの自動登録のためにApple Developer APIの認証情報を設定します。管理パネルの**設定 > Apple Developer API**または管理APIを通じて設定します：

| フィールド | 説明 |
|-------|-------------|
| `apple_key_id` | App Store ConnectのAPIキーID |
| `apple_issuer_id` | 発行者ID（UUID形式） |
| `apple_private_key` | PEM形式の秘密鍵コンテンツ |
| `apple_team_id` | Apple DeveloperチームID |

セットアップ手順については[iOS配布](/ja/dist/distribution/#ios)を参照してください。

### データベース

DistはGORMを通じてSQLiteを使用します。データベースファイルは設定された`db_path`に自動的に作成されます。マイグレーションは起動時に自動的に実行されます。

::: info バックアップ
Distをバックアップするには、SQLiteデータベースファイルと`uploads/`ディレクトリをコピーします。S3ストレージの場合、ローカルバックアップが必要なのはデータベースファイルのみです。
:::

### 開発設定

ホットリロードを使用したローカル開発の場合：

```json
{
  "server": {
    "dev_proxy_front": "http://localhost:5173",
    "dev_proxy_admin": "http://localhost:5174"
  }
}
```

`dev_proxy_front`または`dev_proxy_admin`が設定されている場合、DistはVite開発サーバーへのリクエストをプロキシし、組み込みフロントエンドを提供する代わりにホットモジュール置換を使用します。

### 次のステップ

- [Dockerデプロイ](#docker) -- Docker設定とボリューム
- [プロダクションデプロイ](#production) -- リバースプロキシとセキュリティ強化
- [API概要](/ja/dist/api/) -- API認証の詳細
