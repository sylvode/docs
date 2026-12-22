---
title: 製品管理
description: "Distでマルチプラットフォーム製品を作成・管理します。製品は単一のダウンロードページの下にプラットフォームバリアントとリリースをグループ化するトップレベルのエンティティです。"
---
# 製品管理

製品はDistの最上位組織単位です。各製品は単一のアプリケーションを表し、複数のプラットフォームバリアント（iOS、Android、macOS、Windows、Linux）を含むことができます。製品には独自の公開ダウンロードページ、アイコン、スラッグURLがあります。

## コンセプト

```mermaid
graph TD
    PRODUCT["製品<br/>名前 · スラッグ · アイコン · 説明"]
    VAR1["バリアント: iOS<br/>com.example.app · ipa · arm64"]
    VAR2["バリアント: Android<br/>com.example.app · apk"]
    VAR3["バリアント: macOS<br/>dmg · arm64"]
    REL1["リリース v1.0.0"]
    REL2["リリース v1.1.0"]
    REL3["リリース v1.0.0"]

    PRODUCT --> VAR1
    PRODUCT --> VAR2
    PRODUCT --> VAR3
    VAR1 --> REL1
    VAR1 --> REL2
    VAR2 --> REL3
```

- **製品**: 論理的なアプリケーション。ダウンロードページのURL（`/products/:slug`）になるユニークなスラッグを持ちます。
- **バリアント**: 製品の下にあるプラットフォーム固有のビルドターゲット。[プラットフォームバリアント](#variants)を参照してください。
- **リリース**: バリアントの下にある特定のアップロードされたビルド。[リリース管理](#releases)を参照してください。

## 製品を作成する

### 管理パネルから

1. サイドバーの**製品**に移動します。
2. **製品を作成**をクリックします。
3. フィールドを入力します：

| フィールド | 必須 | 説明 |
|-------|----------|-------------|
| 名前 | はい | 表示名（例：「MyApp」） |
| スラッグ | はい | URL識別子（例：「myapp」）。ユニークでなければなりません。 |
| 説明 | いいえ | ダウンロードページに表示されるアプリの簡単な説明 |
| アイコン | いいえ | アプリアイコン（画像ファイルとしてアップロード） |

4. **保存**をクリックします。

### APIから

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp",
    "slug": "myapp",
    "description": "A cross-platform mobile app"
  }'
```

## 製品を一覧表示する

### 管理パネルから

管理パネルの**製品**ページには、バリアント数と総ダウンロード数を含むすべての製品が表示されます。

### APIから

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

レスポンス：

```json
{
  "ok": true,
  "data": [
    {
      "id": "prd_abc123",
      "name": "MyApp",
      "slug": "myapp",
      "description": "A cross-platform mobile app",
      "published": true,
      "created_at": "2025-01-15T10:30:00Z"
    }
  ]
}
```

## 製品を更新する

```bash
curl -X PUT http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp Pro",
    "description": "Updated description"
  }'
```

## 製品を削除する

::: danger カスケード削除
製品を削除すると、そのすべてのバリアント、リリース、アップロードされたファイルが永久に削除されます。
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## 公開と非公開

製品は公開または非公開にできます。非公開の製品はその公開ダウンロードページで404を返します。

```bash
# 非公開にする
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/unpublish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"

# 公開する
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/publish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## 公開ダウンロードページ

公開された各製品には以下の公開ダウンロードページがあります：

```
https://your-domain.com/products/:slug
```

ページの機能：
- アプリアイコン、名前、説明
- プラットフォーム固有のダウンロードボタン（訪問者のデバイスに基づいて自動検出）
- モバイルスキャン用QRコード
- バージョン番号とチェンジログを含むリリース履歴
- OTAインストール用のiOS `itms-services://`リンク

## IDフォーマット

製品IDはプレフィックス`prd_`とランダムな文字列を使用します（例：`prd_abc123`）。IDは自動生成され、変更できません。

## 次のステップ

- [プラットフォームバリアント](#variants) -- 製品にiOS、Android、デスクトップバリアントを追加
- [リリース管理](#releases) -- ビルドのアップロードと管理
- [配布概要](/ja/dist/distribution/) -- エンドユーザーがアプリをインストールする方法

---

## プラットフォームバリアント {#variants}

バリアントは製品の下にあるプラットフォーム固有のビルドターゲットを表します。各バリアントには独自のプラットフォーム、識別子（バンドルIDまたはパッケージ名）、アーキテクチャ、インストーラータイプがあります。リリースは特定のバリアントにアップロードされます。

### サポートされるプラットフォーム

| プラットフォーム | 識別子の例 | インストーラータイプ | アーキテクチャ |
|----------|--------------------|----------------|--------------|
| `ios` | `com.example.myapp` | `ipa` | `arm64` |
| `android` | `com.example.myapp` | `apk` | `universal`、`arm64-v8a`、`armeabi-v7a` |
| `macos` | `com.example.myapp` | `dmg`、`pkg`、`zip` | `arm64`、`x86_64`、`universal` |
| `windows` | `com.example.myapp` | `exe`、`msi`、`zip` | `x64`、`arm64` |
| `linux` | `com.example.myapp` | `deb`、`rpm`、`appimage`、`tar.gz` | `x86_64`、`aarch64` |

### バリアントを作成する

#### 管理パネルから

1. バリアントを追加したい製品を開きます。
2. **バリアントを追加**をクリックします。
3. フィールドを入力します：

| フィールド | 必須 | 説明 |
|-------|----------|-------------|
| プラットフォーム | はい | ターゲットプラットフォーム（`ios`、`android`、`macos`、`windows`、`linux`） |
| 表示名 | はい | 人間が読める名前（例：「iOS」、「Android ARM64」） |
| 識別子 | はい | バンドルIDまたはパッケージ名 |
| アーキテクチャ | いいえ | CPUアーキテクチャ |
| インストーラータイプ | いいえ | ファイルタイプ（`ipa`、`apk`、`dmg`など） |
| 最低OS | いいえ | 最低OSバージョン要件 |
| 表示順序 | いいえ | ダウンロードページでの表示順序（低い値が先） |

4. **保存**をクリックします。

#### APIから

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "ios",
    "display_name": "iOS",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "ipa",
    "min_os": "15.0"
  }'
```

レスポンス：

```json
{
  "ok": true,
  "data": {
    "id": "var_def456",
    "product_id": "prd_abc123",
    "platform": "ios",
    "display_name": "iOS",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "ipa",
    "min_os": "15.0",
    "published": true,
    "sort_order": 0
  }
}
```

### 典型的な製品セットアップ

典型的なマルチプラットフォーム製品には次のバリアントが含まれる場合があります：

```
MyApp (製品)
├── iOS (com.example.myapp, ipa, arm64)
├── Android (com.example.myapp, apk, universal)
├── macOS Apple Silicon (com.example.myapp, dmg, arm64)
├── macOS Intel (com.example.myapp, dmg, x86_64)
├── Windows (com.example.myapp, exe, x64)
└── Linux (com.example.myapp, appimage, x86_64)
```

::: tip 単一アーキテクチャと複数アーキテクチャ
ユニバーサルバイナリをサポートするプラットフォーム（AndroidやmacOSなど）では、`universal`アーキテクチャで単一のバリアントを作成できます。アーキテクチャごとに別のバイナリを提供するプラットフォームでは、アーキテクチャごとに1つのバリアントを作成します。
:::

### バリアントを更新する

```bash
curl -X PUT http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "display_name": "iOS (Ad-Hoc)",
    "min_os": "16.0"
  }'
```

### バリアントを削除する

::: danger カスケード削除
バリアントを削除すると、そのすべてのリリースとアップロードされたファイルが永久に削除されます。
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### バリアント統計

特定のバリアントのダウンロード統計を取得します：

```bash
curl http://localhost:8000/admin/api/variants/var_def456/stats \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### IDフォーマット

バリアントIDはプレフィックス`var_`とランダムな文字列を使用します（例：`var_def456`）。

### 次のステップ

- [リリース管理](#releases) -- バリアントへのビルドのアップロード
- [iOS配布](/ja/dist/distribution/#ios) -- OTAとUDIDバインディングのためのiOS固有のバリアント設定
- [デスクトップ配布](/ja/dist/distribution/#desktop) -- macOS、Windows、Linux配布の考慮事項

---

## リリース管理 {#releases}

リリースはバリアントの下にある特定のアップロードされたビルドを表します。各リリースにはバージョン文字列、ビルド番号、チェンジログ、バイナリファイル自体があります。リリースは製品ダウンロードページで逆の時系列順に表示されます。

### リリースフィールド

| フィールド | タイプ | 説明 |
|-------|------|-------------|
| `id` | string | 自動生成ID（例：`rel_b1cqa`） |
| `variant_id` | string | 親バリアントID |
| `version` | string | バージョン文字列（例：「1.2.0」） |
| `build` | integer | ビルド番号（例：120） |
| `changelog` | text | リリースノート（ダウンロードページに表示） |
| `min_os` | string | 最低OSバージョン |
| `channel` | string | 配布チャンネル（例：「internal」、「beta」、「production」） |
| `size_bytes` | integer | ファイルサイズ（バイト） |
| `sha256` | string | アップロードされたファイルのSHA-256ハッシュ |
| `download_count` | integer | このリリースがダウンロードされた回数 |
| `file_name` | string | 元のファイル名 |
| `file_ext` | string | ファイル拡張子（例：「ipa」、「apk」） |
| `created_at` | datetime | アップロードタイムスタンプ |

### リリースをアップロードする

#### 標準アップロード

特定のバリアントにビルドファイルをアップロードします：

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0" \
  -F "build=120" \
  -F "channel=beta" \
  -F "changelog=Bug fixes and performance improvements"
```

レスポンス：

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
      "ios_install": "itms-services://..."
    }
  }
}
```

#### スマートアップロード

スマートアップロードエンドポイントはアップロードされたパッケージからメタデータを自動検出します：

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

::: tip 自動検出
スマートアップロードはIPAおよびAPKファイルから以下を抽出します：
- **バンドルID / パッケージ名**
- **バージョン文字列**（CFBundleShortVersionString / versionName）
- **ビルド番号**（CFBundleVersion / versionCode）
- **アプリアイコン**（抽出されて製品アイコンとして保存）
- **最低OSバージョン**

アップロードリクエストで明示的に指定することで、自動検出されたフィールドを上書きできます。
:::

#### アップロードフィールド

| フィールド | 必須 | 説明 |
|-------|----------|-------------|
| `variant_id` | はい | ターゲットバリアントID |
| `app_file` | はい | バイナリファイル（IPA、APK、DMGなど） |
| `version` | いいえ | バージョン文字列（IPA/APKでは自動検出） |
| `build` | いいえ | ビルド番号（IPA/APKでは自動検出） |
| `channel` | いいえ | 配布チャンネル |
| `min_os` | いいえ | 最低OSバージョン |
| `changelog` | いいえ | リリースノート |

### ファイルストレージ

アップロードされたファイルは以下に保存されます：

```
uploads/{product_id}/{variant_id}/{release_id}/filename.ext
```

各リリースには回復目的のための`meta.json`スナップショット（ローカルストレージのみ）もあります。

::: info S3ストレージ
S3互換ストレージが設定されている場合、ファイルは設定されたバケットにアップロードされます。ストレージパス構造は同じままです。S3セットアップについては[設定](/ja/dist/deployment/#configuration)を参照してください。
:::

### ダウンロードURL

各リリースにはいくつかのURLがあります：

| URL | 説明 |
|-----|-------------|
| `/d/:releaseID` | 直接バイナリダウンロード（HTTP Rangeリクエストをサポート） |
| `/ios/:releaseID/manifest.plist` | iOS OTAマニフェスト（`itms-services://`リンク用） |
| `/products/:slug` | 製品ダウンロードページ |
| `/products/:slug?r=:releaseID` | 特定のリリースがハイライトされた製品ページ |

### リリースを削除する

```bash
curl -X DELETE http://localhost:8000/admin/api/releases/rel_b1cqa \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

::: warning
リリースを削除すると、アップロードされたバイナリファイルとすべての関連メタデータが永久に削除されます。
:::

### リリースデータのエクスポート

レポート用にすべてのリリースをCSVとしてエクスポートします：

```bash
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### CI/CD統合

DistはCI/CDパイプラインから呼び出されるように設計されています。典型的なGitHub Actionsステップ：

```yaml
- name: Upload to Dist
  run: |
    curl -X POST ${{ secrets.DIST_URL }}/upload \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "variant_id=${{ secrets.DIST_VARIANT_ID }}" \
      -F "app_file=@build/output/MyApp.ipa" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}"
```

### 次のステップ

- [アップロードAPIリファレンス](/ja/dist/api/#upload) -- 完全なアップロードエンドポイントドキュメント
- [iOS配布](/ja/dist/distribution/#ios) -- iOS OTAマニフェストとインストール
- [配布概要](/ja/dist/distribution/) -- リリースがエンドユーザーに届く方法
