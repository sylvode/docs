---
title: インストール
description: "Docker Compose、Cargo、またはソースからのビルドでWAFをインストール。前提条件、プラットフォームの注意事項、インストール後の確認を含む。"
---
# インストール

WAFは3つのインストール方法をサポートしています。ワークフローに最適な方法を選択してください。

::: tip 推奨
**Docker Compose**は最も素早く始める方法です。WAF、PostgreSQL、管理UIを1つのコマンドで起動します。
:::

## 前提条件

| 要件 | 最小バージョン | 備考 |
|-------------|---------|-------|
| オペレーティングシステム | Linux（x86_64、aarch64）、macOS（12+） | WindowsはWSL2経由 |
| PostgreSQL | 16+ | Docker Composeに含まれる |
| Rust（ソースビルドのみ） | 1.95 | Dockerインストールでは不要 |
| Node.js（管理UIビルドのみ） | 18+ | Dockerインストールでは不要 |
| Docker | 20.10+ | またはPodman 3.0+ |
| ディスクスペース | 500 MB | バイナリ約100 MB + PostgreSQLデータ約400 MB |
| RAM | 512 MB | 本番環境では2 GB以上を推奨 |

## 方法1：Docker Compose（推奨）

リポジトリをクローンしてDocker Composeですべてのサービスを起動：

```bash
git clone https://github.com/sylvode/waf
cd waf

# Review and edit environment variables in docker-compose.yml
# (database password, admin credentials, listen ports)
docker compose up -d
```

3つのコンテナが起動します：

| コンテナ | ポート | 説明 |
|-----------|------|-------------|
| `waf` | `80`、`443` | リバースプロキシ（HTTP + HTTPS） |
| `waf` | `9527` | 管理API + Vue 3 UI |
| `postgres` | `5432` | PostgreSQL 16データベース |

デプロイメントを確認：

```bash
# Check container status
docker compose ps

# Check health endpoint
curl http://localhost:9527/health
```

`http://localhost:9527`で管理UIを開き、デフォルト認証情報`admin` / `admin`でログインします。

::: warning デフォルトパスワードの変更
初回ログイン後すぐにデフォルト管理者パスワードを変更してください。管理UI の**設定 > アカウント**またはAPIを使用してください。
:::

### PodmanでのDocker Compose

DockerではなくPodmanを使用している場合：

```bash
podman-compose up -d --build
```

::: info Podman DNS
Podmanを使用する場合、コンテナ間通信のDNSリゾルバーアドレスはDockerの`127.0.0.11`ではなく`10.89.0.1`です。付属の`docker-compose.yml`はこれを自動的に処理します。
:::

## 方法2：Cargoインストール

Rustがインストールされている場合、リポジトリからWAFをインストールできます：

```bash
git clone https://github.com/sylvode/waf
cd waf
cargo build --release
```

バイナリは`target/release/prx-waf`に配置されます。PATHにコピー：

```bash
sudo cp target/release/prx-waf /usr/local/bin/prx-waf
```

::: warning ビルド依存関係
Cargoビルドはネイティブ依存関係をコンパイルします。Debian/Ubuntuでは以下が必要な場合があります：
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
macOSでは、Xcode Command Line Toolsが必要です：
```bash
xcode-select --install
```
:::

### データベースのセットアップ

WAFにはPostgreSQL 16以上のデータベースが必要です：

```bash
# Create database and user
createdb prx_waf
createuser prx_waf

# Run migrations
./target/release/prx-waf -c configs/default.toml migrate

# Create default admin user (admin/admin)
./target/release/prx-waf -c configs/default.toml seed-admin
```

### サーバーの起動

```bash
./target/release/prx-waf -c configs/default.toml run
```

これによりポート80/443でリバースプロキシが起動し、ポート9527で管理APIが起動します。

## 方法3：ソースからビルド（開発）

管理UIのライブリロードを伴う開発向け：

```bash
git clone https://github.com/sylvode/waf
cd waf

# Build the Rust backend
cargo build

# Build the admin UI
cd web/admin-ui
npm install
npm run build
cd ../..

# Start the development server
cargo run -- -c configs/default.toml run
```

### 本番用管理UIのビルド

```bash
cd web/admin-ui
npm install
npm run build
```

ビルドされたファイルはコンパイル時にRustバイナリに埋め込まれ、APIサーバーによって提供されます。

## systemdサービス

ベアメタルでの本番デプロイメントのために、systemdサービスを作成：

```ini
# /etc/systemd/system/prx-waf.service
[Unit]
Description=WAF Web Application Firewall
After=network.target postgresql.service

[Service]
Type=simple
User=waf
ExecStart=/usr/local/bin/prx-waf -c /etc/waf/config.toml run
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now prx-waf
sudo systemctl status prx-waf
```

## インストールの確認

インストール後、WAFが実行中であることを確認：

```bash
# Check health endpoint
curl http://localhost:9527/health

# Check admin UI
curl -s http://localhost:9527 | head -5
```

`http://localhost:9527`の管理UIにログインして、ダッシュボードが正しく読み込まれることを確認します。

## 次のステップ

- [クイックスタート](#quickstart) -- 5分で最初のアプリケーションを保護
- [設定](/ja/waf/configuration/) -- WAF設定のカスタマイズ
- [ルールエンジン](/ja/waf/rules/) -- 検出パイプラインの理解

---

## クイックスタート {#quickstart}

このガイドでは、5分以内でゼロから完全に保護されたWebアプリケーションを構築します。完了時には、WAFがバックエンドへのトラフィックをプロキシし、一般的な攻撃をブロックし、セキュリティイベントをログに記録しています。

::: tip 前提条件
DockerとDocker Composeがインストールされている必要があります。他の方法については[インストールガイド](/ja/waf/getting-started/installation)を参照してください。
:::

### ステップ1：WAFの起動

リポジトリをクローンしてすべてのサービスを起動：

```bash
git clone https://github.com/sylvode/waf
cd waf
docker compose up -d
```

すべてのコンテナが実行中であることを確認：

```bash
docker compose ps
```

期待される出力：

```
NAME         SERVICE     STATUS
waf      waf     running
postgres     postgres    running
```

### ステップ2：管理UIへのログイン

ブラウザを開いて`http://localhost:9527`に移動します。デフォルト認証情報でログイン：

- **ユーザー名：** `admin`
- **パスワード：** `admin`

::: warning
初回ログイン後すぐにデフォルトパスワードを変更してください。
:::

### ステップ3：バックエンドホストの追加

管理UIまたはAPIで最初の保護済みホストを追加：

**管理UI経由：**
1. サイドバーの**ホスト**に移動
2. **ホストを追加**をクリック
3. 以下を入力：
   - **ホスト：** `example.com`（保護したいドメイン）
   - **リモートホスト：** `192.168.1.100`（バックエンドサーバーIP）
   - **リモートポート：** `8080`（バックエンドサーバーポート）
   - **ガードステータス：** 有効
4. **保存**をクリック

**API経由：**

```bash
# Obtain a JWT token
TOKEN=$(curl -s -X POST http://localhost:9527/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' | jq -r '.token')

# Add a host
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "192.168.1.100",
    "remote_port": 8080,
    "guard_status": true
  }'
```

### ステップ4：保護のテスト

プロキシ経由で正当なリクエストを送信：

```bash
curl -H "Host: example.com" http://localhost/
```

バックエンドの通常のレスポンスが返るはずです。次に、WAFがSQLインジェクションの試みをブロックすることをテスト：

```bash
curl -H "Host: example.com" "http://localhost/?id=1%20OR%201=1--"
```

期待されるレスポンス：**403 Forbidden**

XSSの試みをテスト：

```bash
curl -H "Host: example.com" "http://localhost/?q=<script>alert(1)</script>"
```

期待されるレスポンス：**403 Forbidden**

パストラバーサルの試みをテスト：

```bash
curl -H "Host: example.com" "http://localhost/../../etc/passwd"
```

期待されるレスポンス：**403 Forbidden**

### ステップ5：セキュリティイベントの監視

管理UIでブロックされた攻撃を表示：

1. サイドバーの**セキュリティイベント**に移動
2. ステップ4からブロックされたリクエストが表示されるはずです
3. 各イベントには攻撃タイプ、送信元IP、一致したルール、タイムスタンプが表示されます

またはAPIでイベントを照会：

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:9527/api/security-events
```

```json
{
  "events": [
    {
      "id": 1,
      "host": "example.com",
      "source_ip": "172.18.0.1",
      "attack_type": "sqli",
      "rule_id": "CRS-942100",
      "action": "block",
      "timestamp": "2026-03-21T10:05:32Z"
    }
  ]
}
```

### ステップ6：リアルタイム監視の有効化（オプション）

ライブセキュリティイベントのWebSocketエンドポイントに接続：

```bash
# Using websocat or similar WebSocket client
websocat ws://localhost:9527/ws/events
```

攻撃が検出・ブロックされるとイベントがリアルタイムでストリーミングされます。

### 現在の構成

以下のステップを完了すると、セットアップには次が含まれます：

| コンポーネント | ステータス |
|-----------|--------|
| リバースプロキシ | ポート80/443でリッスン中 |
| WAFエンジン | 16フェーズ検出パイプラインがアクティブ |
| 内蔵ルール | OWASP CRS（310以上のルール）が有効 |
| 管理UI | ポート9527で実行中 |
| PostgreSQL | 設定、ルール、イベントを保存 |
| リアルタイム監視 | WebSocketイベントストリームが利用可能 |

### 次のステップ

- [ルールエンジン](/ja/waf/rules/) -- YAMLルールエンジンの仕組みを理解する
- [YAML構文](/ja/waf/rules/#yaml-syntax) -- カスタムルールのルールスキーマを学ぶ
- [リバースプロキシ](/ja/waf/gateway/#reverse-proxy) -- 負荷分散と上流ルーティングを設定する
- [SSL/TLS](/ja/waf/gateway/#ssl-tls) -- Let's Encryptによる自動証明書でHTTPSを有効化する
- [設定リファレンス](/ja/waf/configuration/#reference) -- WAFのあらゆる側面を微調整する
