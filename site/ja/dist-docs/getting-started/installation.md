---
title: インストール
description: "Docker、Docker Compose、またはGoとNode.jsでソースからビルドしてDistをインストールします。"
---
# インストール

Distは2つのインストール方法をサポートしています：Docker（推奨）とソースからのビルド。

::: tip 推奨
**Docker**は最も早く始める方法です。ビルドツールを必要とせず、単一のコマンドで完全に動作するDistインスタンスを取得できます。
:::

## 前提条件

| 要件 | 最低バージョン | 注意事項 |
|-------------|---------|-------|
| Docker | 20.10+ | またはPodman 3.0+ |
| Go（ソースビルドのみ） | 1.25+ | Dockerでは不要 |
| Node.js（ソースビルドのみ） | 20+ | フロントエンドのビルドに必要 |
| ディスクスペース | 100 MB | アップロードされたビルドのストレージは別途 |

## 方法1: Docker（推奨）

公式イメージをプルして実行します：

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  ghcr.io/sylvode/dist:latest
```

`http://localhost:8000/admin`にアクセスし、デフォルトトークン`dev-admin-token`でログインします。

::: warning セキュリティ
デフォルトトークンは開発用のみです。Distをインターネットに公開する前に、安全なトークンを設定するために[プロダクションデプロイ](/ja/dist/deployment/#production)を参照してください。
:::

### 永続ストレージを使用する場合

データベースとアップロードされたファイルのためにボリュームをマウントします：

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### カスタム設定を使用する場合

すべての設定を完全に制御するために`config.json`ファイルをマウントします：

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  -v ./config.json:/app/config.json:ro \
  ghcr.io/sylvode/dist:latest
```

利用可能なすべてのオプションについては[設定リファレンス](/ja/dist/deployment/#configuration)を参照してください。

### 環境変数

設定ファイルなしで設定値を上書きします：

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  -e DIST_ADMIN_TOKEN=your-secret-admin-token \
  -e DIST_UPLOAD_TOKEN=your-secret-upload-token \
  -e DIST_PRIMARY_DOMAIN=https://dist.example.com \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

| 変数 | 説明 | デフォルト |
|----------|-------------|---------|
| `DIST_PORT` | HTTPポート | `8000` |
| `DIST_DATA_DIR` | データベースディレクトリ | `data` |
| `DIST_PRIMARY_DOMAIN` | 公開ドメインURL | `http://localhost:8000` |
| `DIST_ADMIN_TOKEN` | 管理トークン | `dev-admin-token` |
| `DIST_UPLOAD_TOKEN` | アップロードトークン | `dev-upload-token` |

## 方法2: Docker Compose

`docker-compose.yml`を作成します：

```yaml
version: "3.8"
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "8000:8000"
    environment:
      DIST_ADMIN_TOKEN: your-secret-admin-token
      DIST_UPLOAD_TOKEN: your-secret-upload-token
      DIST_PRIMARY_DOMAIN: https://dist.example.com
    volumes:
      - ./data:/data
      - ./uploads:/app/uploads
```

サービスを起動します：

```bash
docker compose up -d
```

## 方法3: ソースからビルド

リポジトリをクローンします：

```bash
git clone https://github.com/sylvode/dist.git
cd dist
```

### Makeを使用する場合

Makefileがフルビルドを自動化します：

```bash
make build   # フロントエンド + バックエンドをビルド
make run     # サーバーを起動
```

### 手動ビルド

最初にフロントエンドアプリケーションをビルドし、次にGoバックエンドをビルドします：

```bash
# 公開ダウンロードページをビルド
cd web/front && npm ci && npm run build && cd ../..

# 管理パネルをビルド
cd web/admin && npm ci && npm run build && cd ../..

# Goバイナリをビルド
go build -o dist ./cmd/server
```

フロントエンドは`internal/web/dist/`にコンパイルされ、`go:embed`でGoバイナリに組み込まれます。出来上がった`dist`バイナリは完全に自己完結しています。

### バイナリを実行する

```bash
./dist
```

Distはデフォルトでポート8000で起動します。SQLiteデータベースは`data/`ディレクトリに自動的に作成されます。

## インストールの確認

ブラウザで`http://localhost:8000/admin`を開き、管理トークンでログインします。管理ダッシュボードが表示されるはずです。

ヘルスエンドポイントを確認します：

```bash
curl http://localhost:8000/healthz
```

期待されるレスポンス：

```json
{"ok": true}
```

## 次のステップ

- [クイックスタート](#quickstart) -- 5分で最初のビルドをアップロード
- [設定リファレンス](/ja/dist/deployment/#configuration) -- すべての設定オプション
- [Dockerデプロイ](/ja/dist/deployment/#docker) -- Docker Composeとマルチアーキテクチャビルド

---

## クイックスタート {#quickstart}

このガイドでは、Distの起動、製品の作成、ビルドのアップロード、ダウンロードページの共有を5分以内に実行する手順を説明します。

### ステップ1: Distを起動する

```bash
docker run -d --name dist -p 8000:8000 ghcr.io/sylvode/dist:latest
```

ブラウザで`http://localhost:8000/admin`を開きます。デフォルトの管理トークン`dev-admin-token`でログインします。

### ステップ2: 製品を作成する

1. 管理パネルのサイドバーで**製品**をクリックします。
2. **製品を作成**をクリックします。
3. 製品の詳細を入力します：
   - **名前**: アプリ名（例：「MyApp」）
   - **スラッグ**: URLフレンドリーな識別子（例：「myapp」）-- これがダウンロードページのURLになります
   - **説明**: アプリの簡単な説明
4. **保存**をクリックします。

### ステップ3: バリアントを追加する

バリアントはプラットフォーム固有のビルドターゲットを表します。各製品には複数のバリアント（iOS、Android、macOSなど）を持てます。

1. 作成した製品を開きます。
2. **バリアントを追加**をクリックします。
3. バリアントを設定します：
   - **プラットフォーム**: ターゲットプラットフォームを選択（例：「ios」）
   - **表示名**: 人間が読める名前（例：「iOS App Store」）
   - **識別子**: バンドルIDまたはパッケージ名（例：「com.example.myapp」）
   - **アーキテクチャ**: CPUアーキテクチャ（例：「arm64」）
   - **インストーラータイプ**: ファイルタイプ（例：「ipa」、「apk」、「dmg」）
4. **保存**をクリックします。

### ステップ4: ビルドをアップロードする

#### 管理パネルから

1. 作成したバリアントに移動します。
2. **リリースをアップロード**をクリックします。
3. ビルドファイル（IPA、APK、DMGなど）を選択します。
4. バージョンとチェンジログを入力します（オプション -- DistはIPA/APKメタデータから自動検出します）。
5. **アップロード**をクリックします。

#### APIから（CI/CD）

ビルドパイプラインから直接アップロードします：

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: dev-upload-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.0.0" \
  -F "changelog=Initial release"
```

::: tip スマートアップロード
自動メタデータ検出のためにスマートアップロードエンドポイントを使用します：
```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: dev-admin-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa"
```
これにより、アップロードされたパッケージからバンドルID、バージョン、ビルド番号、アイコンが自動的に抽出されます。
:::

### ステップ5: ダウンロードページを共有する

アプリは以下で利用可能になります：

```
http://localhost:8000/products/myapp
```

このページの機能：

- **プラットフォーム検出** -- 訪問者のデバイスに基づいて正しいダウンロードボタンを自動的に表示します。
- **QRコード** -- スキャンしてモバイルデバイスでダウンロードページを開きます。
- **リリースごとのチェンジログ** -- 各リリースにはバージョンとチェンジログが表示されます。
- **iOS OTAインストール** -- iOSビルドは直接インストールに`itms-services://`を使用します（プロダクションではHTTPSが必要）。

このURLまたはQRコードをテスターやステークホルダーと共有します。

### 次のステップ

| 目標 | ガイド |
|------|-------|
| UDIDバインディングを使用したiOSアドホック配布のセットアップ | [iOS配布](/ja/dist/distribution/#ios) |
| スケーラブルなファイルストレージのためのS3/R2設定 | [設定](/ja/dist/deployment/#configuration) |
| CI/CDからのアップロード自動化 | [アップロードAPI](/ja/dist/api/#upload) |
| HTTPSを使用したNginxへのデプロイ | [プロダクションデプロイ](/ja/dist/deployment/#production) |
| Android、macOS、Windowsバリアントの追加 | [プラットフォームバリアント](/ja/dist/products/#variants) |
