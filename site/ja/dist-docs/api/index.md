---
title: API概要
description: "Dist REST APIリファレンス。トークンベースの認証、JSONレスポンス、ビルドのアップロード、製品の管理、分析のクエリのためのエンドポイント。"
---
# API概要

Distはビルドのアップロード、製品の管理、分析のクエリのためのREST APIを公開しています。CI/CDアップロードから管理パネル操作まで、すべてのプログラム的なやり取りはこのAPIを通じて行われます。

## ベースURL

すべてのAPIエンドポイントはDistサーバーURLに対する相対パスです：

```
https://your-domain.com
```

## 認証

保護されたエンドポイントには`X-Auth-Token`ヘッダーが必要です。Distは2つのトークンスコープを使用します：

| スコープ | 可能な操作 | ヘッダー |
|-------|--------|--------|
| `upload` | ビルドのアップロード | `X-Auth-Token: YOUR_UPLOAD_TOKEN` |
| `admin` | 完全な管理アクセス（アップロードを含む） | `X-Auth-Token: YOUR_ADMIN_TOKEN` |

トークンは`config.json`または環境変数で設定します。[設定](/ja/dist/deployment/#configuration)を参照してください。

::: warning
有効なトークンなしに保護されたエンドポイントへのリクエストは`401 Unauthorized`レスポンスを受け取ります。
:::

## レスポンス形式

すべてのJSONレスポンスは統一された構造に従います：

**成功：**

```json
{
  "ok": true,
  "data": { ... }
}
```

**エラー：**

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

### エラーコード

| コード | HTTPステータス | 説明 |
|------|-------------|-------------|
| `BAD_REQUEST` | 400 | 無効なリクエストパラメータ |
| `UNAUTHORIZED` | 401 | 認証トークンが不足または無効 |
| `FORBIDDEN` | 403 | トークンに必要なスコープがない |
| `NOT_FOUND` | 404 | リソースが見つからない |
| `INTERNAL_ERROR` | 500 | サーバーエラー |

## エンドポイントサマリー

### 公開エンドポイント（認証不要）

| メソッド | パス | 説明 |
|--------|------|-------------|
| GET | `/products/:slug` | 製品ダウンロードページ（HTML） |
| GET | `/d/:releaseID` | 直接ファイルダウンロード |
| GET | `/ios/:releaseID/manifest.plist` | iOS OTAマニフェスト |
| GET | `/udid/profile.mobileconfig?variant=:id` | UDIDバインディングプロファイル |
| POST | `/udid/callback` | UDIDコールバック（iOSから） |
| GET | `/udid/status?variant=:id` | UDIDバインディングステータス |
| GET | `/healthz` | ヘルスチェック |

### アップロードエンドポイント（アップロードトークン）

| メソッド | パス | 説明 |
|--------|------|-------------|
| POST | `/upload` | ビルドファイルをアップロード |

### 管理エンドポイント（管理トークン）

| メソッド | パス | 説明 |
|--------|------|-------------|
| POST | `/admin/api/smart-upload` | 自動検出付きスマートアップロード |
| GET | `/admin/api/products` | 製品一覧 |
| POST | `/admin/api/products` | 製品を作成 |
| GET | `/admin/api/products/:id` | バリアント付きの製品を取得 |
| PUT | `/admin/api/products/:id` | 製品を更新 |
| DELETE | `/admin/api/products/:id` | 製品を削除 |
| POST | `/admin/api/products/:id/variants` | バリアントを作成 |
| PUT | `/admin/api/variants/:id` | バリアントを更新 |
| DELETE | `/admin/api/variants/:id` | バリアントを削除 |
| GET | `/admin/api/variants/:id/stats` | バリアント統計 |
| DELETE | `/admin/api/releases/:id` | リリースを削除 |
| PUT | `/admin/api/apps/:id/publish` | アプリを公開 |
| PUT | `/admin/api/apps/:id/unpublish` | アプリを非公開 |
| GET | `/admin/api/events` | イベントをクエリ |
| GET | `/admin/api/ios_devices` | iOSデバイス一覧 |
| POST | `/admin/api/devices/:id/register-apple` | Appleにデバイスを登録 |
| POST | `/admin/api/devices/register-apple` | デバイスをバッチ登録 |
| GET | `/admin/api/settings` | 設定を取得 |
| PUT | `/admin/api/settings` | 設定を更新 |
| GET | `/admin/api/upload-config` | アップロード設定を取得 |
| GET | `/admin/api/apple/status` | Apple APIステータス |
| GET | `/admin/api/apple/devices` | Apple登録デバイス |

### エクスポートエンドポイント（管理トークン）

| メソッド | パス | 説明 |
|--------|------|-------------|
| GET | `/admin/exports/releases.csv` | リリースをエクスポート |
| GET | `/admin/exports/events.csv` | イベントをエクスポート |
| GET | `/admin/exports/ios_devices.csv` | iOSデバイスをエクスポート |

## IDフォーマット

すべてのリソースIDはプレフィックス + ランダム文字列形式を使用します：

| プレフィックス | リソース |
|--------|----------|
| `prd_` | 製品 |
| `var_` | バリアント |
| `rel_` | リリース |
| `app_` | アプリ（レガシー） |

## 詳細リファレンス

- [アップロードAPI](#upload) -- フィールドリファレンスと例を含むアップロードエンドポイント
- [管理API](#admin) -- 完全な管理エンドポイントドキュメント

---

## アップロードAPI {#upload}

Distは2つのアップロードエンドポイントを提供します：明示的なメタデータのための標準アップロードと、アップロードされたパッケージからメタデータを自動検出するスマートアップロードです。

### 標準アップロード

```
POST /upload
Content-Type: multipart/form-data
X-Auth-Token: <upload_token or admin_token>
```

#### リクエストフィールド

| フィールド | 必須 | タイプ | 説明 |
|-------|----------|------|-------------|
| `variant_id` | はい | string | ターゲットバリアントID（例：`var_def456`） |
| `app_file` | はい | file | バイナリファイル（IPA、APK、DMGなど） |
| `version` | いいえ | string | バージョン文字列（例：「1.2.0」） |
| `build` | いいえ | integer | ビルド番号（例：120） |
| `channel` | いいえ | string | 配布チャンネル（例：「internal」、「beta」） |
| `min_os` | いいえ | string | 最低OSバージョン（例：「15.0」） |
| `changelog` | いいえ | string | リリースノートテキスト |

#### 例

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0" \
  -F "build=120" \
  -F "channel=beta" \
  -F "min_os=15.0" \
  -F "changelog=Bug fixes and performance improvements"
```

#### レスポンス（201 Created）

```json
{
  "ok": true,
  "data": {
    "app": {
      "id": "app_xxx",
      "name": "MyApp",
      "platform": "ios",
      "bundle_id": "com.example.myapp"
    },
    "release": {
      "id": "rel_b1cqa",
      "version": "1.2.0",
      "build": 120
    },
    "urls": {
      "page": "https://dist.example.com/products/myapp",
      "download": "https://dist.example.com/d/rel_b1cqa",
      "ios_manifest": "https://dist.example.com/ios/rel_b1cqa/manifest.plist",
      "ios_install": "itms-services://?action=download-manifest&url=https://dist.example.com/ios/rel_b1cqa/manifest.plist"
    }
  }
}
```

`urls`オブジェクトには使用準備ができたリンクが含まれます：
- `page` -- 製品ダウンロードページURL
- `download` -- 直接バイナリダウンロードURL
- `ios_manifest` -- iOS マニフェストplist URL（iOSバリアントのみ）
- `ios_install` -- 完全な`itms-services://`インストールURL（iOSバリアントのみ）

### スマートアップロード

```
POST /admin/api/smart-upload
Content-Type: multipart/form-data
X-Auth-Token: <admin_token>
```

スマートアップロードは標準アップロードと同じフィールドを受け入れますが、アップロードされたパッケージからメタデータを自動検出します。

::: tip 自動検出される内容
**IPAファイル**: バンドルID、バージョン（CFBundleShortVersionString）、ビルド番号（CFBundleVersion）、アプリアイコン、最低iOSバージョン。

**APKファイル**: パッケージ名、バージョン名、バージョンコード、アプリアイコン、最低SDKバージョン。

デスクトップフォーマット（DMG、EXE、DEBなど）は自動検出をサポートしていません。バージョンとビルドを明示的に指定してください。
:::

#### 例

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

明示的に指定されたフィールドは自動検出された値を上書きします：

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0-rc1" \
  -F "changelog=Release candidate 1"
```

### エラーレスポンス

#### バリアントIDが不足（400）

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

#### 無効なトークン（401）

```json
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid or missing auth token"
  }
}
```

#### バリアントが見つからない（404）

```json
{
  "ok": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "variant not found"
  }
}
```

### CI/CD例

#### GitHub Actions

```yaml
- name: Upload iOS build to Dist
  run: |
    RESPONSE=$(curl -s -X POST ${{ secrets.DIST_URL }}/upload \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "variant_id=${{ secrets.DIST_IOS_VARIANT }}" \
      -F "app_file=@build/MyApp.ipa" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}")
    echo "Upload response: $RESPONSE"
    echo "Download URL: $(echo $RESPONSE | jq -r '.data.urls.page')"
```

#### GitLab CI

```yaml
upload:
  stage: deploy
  script:
    - |
      curl -X POST ${DIST_URL}/upload \
        -H "X-Auth-Token: ${DIST_UPLOAD_TOKEN}" \
        -F "variant_id=${DIST_VARIANT_ID}" \
        -F "app_file=@build/output/app-release.apk" \
        -F "version=${CI_COMMIT_TAG}" \
        -F "build=${CI_PIPELINE_IID}" \
        -F "channel=beta"
  only:
    - tags
```

#### シェルスクリプト

```bash
#!/bin/bash
# upload.sh - Distにビルドをアップロード
DIST_URL="https://dist.example.com"
TOKEN="your-upload-token"
VARIANT="var_def456"
FILE="$1"
VERSION="$2"

if [ -z "$FILE" ] || [ -z "$VERSION" ]; then
  echo "Usage: ./upload.sh <file> <version>"
  exit 1
fi

curl -X POST "${DIST_URL}/upload" \
  -H "X-Auth-Token: ${TOKEN}" \
  -F "variant_id=${VARIANT}" \
  -F "app_file=@${FILE}" \
  -F "version=${VERSION}" \
  -F "build=$(date +%s)"
```

### 次のステップ

- [管理API](#admin) -- 完全な管理エンドポイントリファレンス
- [リリース管理](/ja/dist/products/#releases) -- アップロードされたリリースを管理
- [配布概要](/ja/dist/distribution/) -- アップロードがエンドユーザーに届く方法

---

## 管理API {#admin}

すべての管理エンドポイントには管理スコープのトークンを持つ`X-Auth-Token`ヘッダーが必要です。管理トークンはアップロードを含むすべてのAPI操作への完全なアクセスを持ちます。

### 製品

#### 製品一覧

```
GET /admin/api/products
```

基本情報を含むすべての製品を返します。

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### 製品を作成

```
POST /admin/api/products
Content-Type: application/json
```

| フィールド | 必須 | 説明 |
|-------|----------|-------------|
| `name` | はい | 製品の表示名 |
| `slug` | はい | URL識別子（ユニーク） |
| `description` | いいえ | 製品説明 |

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "MyApp", "slug": "myapp", "description": "Cross-platform app"}'
```

#### 製品を取得

```
GET /admin/api/products/:productID
```

すべてのバリアントを含む製品を返します。

#### 製品を更新

```
PUT /admin/api/products/:productID
Content-Type: application/json
```

#### 製品を削除

```
DELETE /admin/api/products/:productID
```

::: danger カスケード削除
製品を削除すると、そのすべてのバリアント、リリース、アップロードされたファイルが永久に削除されます。
:::

### バリアント

#### バリアントを作成

```
POST /admin/api/products/:productID/variants
Content-Type: application/json
```

| フィールド | 必須 | 説明 |
|-------|----------|-------------|
| `platform` | はい | `ios`、`android`、`macos`、`windows`、`linux` |
| `display_name` | はい | 人間が読める名前 |
| `identifier` | はい | バンドルIDまたはパッケージ名 |
| `arch` | いいえ | CPUアーキテクチャ |
| `installer_type` | いいえ | ファイルタイプ（`ipa`、`apk`、`dmg`など） |
| `min_os` | いいえ | 最低OSバージョン |
| `sort_order` | いいえ | 表示順序（低い値が先） |

#### バリアントを更新

```
PUT /admin/api/variants/:variantID
Content-Type: application/json
```

#### バリアントを削除

```
DELETE /admin/api/variants/:variantID
```

::: danger カスケード削除
バリアントを削除すると、そのすべてのリリースとアップロードされたファイルが永久に削除されます。
:::

#### バリアント統計

```
GET /admin/api/variants/:variantID/stats
```

バリアントのダウンロード数とその他の統計を返します。

### リリース

#### リリースを削除

```
DELETE /admin/api/releases/:releaseID
```

リリースとそのアップロードされたバイナリファイルを削除します。

### 公開

公開ダウンロードページで製品/アプリが表示されるかどうかを制御します。

#### 公開する

```
PUT /admin/api/apps/:appID/publish
```

#### 非公開にする

```
PUT /admin/api/apps/:appID/unpublish
```

### イベント

#### イベントをクエリ

```
GET /admin/api/events
```

訪問、クリック、ダウンロードイベントを返します。フィルタリングのためのクエリパラメータをサポートします。

| パラメータ | 説明 |
|-----------|-------------|
| `type` | イベントタイプ（`visit`、`click`、`download`） |
| `variant_id` | バリアントでフィルタ |
| `release_id` | リリースでフィルタ |

### iOSデバイス

#### デバイス一覧

```
GET /admin/api/ios_devices
```

UDIDバインディングを完了したすべてのiOSデバイスを返します。

#### Appleにデバイスを登録

```
POST /admin/api/devices/:deviceID/register-apple
```

Apple Developerアカウントに単一のデバイスを登録します。

#### デバイスをバッチ登録

```
POST /admin/api/devices/register-apple
```

単一のバッチ操作で未登録のすべてのデバイスをAppleに登録します。

### Apple Developer API

#### ステータスを確認

```
GET /admin/api/apple/status
```

Apple Developer APIの認証情報が設定されて有効かどうかを返します。

#### Appleデバイスを一覧表示

```
GET /admin/api/apple/devices
```

Apple Developerアカウントに登録されたデバイスを返します。

### 設定

#### 設定を取得

```
GET /admin/api/settings
```

現在のシステム設定（ドメイン、組織、ストレージタイプ）を返します。

#### 設定を更新

```
PUT /admin/api/settings
Content-Type: application/json
```

更新可能なフィールドには以下が含まれます：
- `primary_domain` -- マニフェストとコールバックの公開URL
- `secondary_domains` -- CDNまたは代替ドメイン
- `organization` -- iOSプロファイルの組織名
- `storage_type` -- `local`または`s3`
- S3設定（エンドポイント、バケット、キー、公開URL）
- Apple Developer APIの認証情報

#### アップロード設定を取得

```
GET /admin/api/upload-config
```

ストレージタイプと制限を含む現在のアップロード設定を返します。

### エクスポート

外部分析のためにデータをCSVファイルとしてエクスポートします：

| エンドポイント | データ |
|----------|------|
| `GET /admin/exports/releases.csv` | メタデータを含むすべてのリリース |
| `GET /admin/exports/events.csv` | すべてのイベント |
| `GET /admin/exports/ios_devices.csv` | すべてのiOSデバイス |

```bash
# 例：すべてのリリースをエクスポート
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### 次のステップ

- [アップロードAPI](#upload) -- アップロードエンドポイントリファレンス
- [設定](/ja/dist/deployment/#configuration) -- サーバー設定オプション
- [プロダクションデプロイ](/ja/dist/deployment/#production) -- 管理APIを保護する
