---
title: 配布概要
description: "DistがiOS、Android、macOS、Windows、Linuxプラットフォーム全体でエンドユーザーにアプリを配布する方法。"
---
# 配布概要

Distはすべてのプラットフォームに統一された配布エクスペリエンスを提供します。各製品には、訪問者のプラットフォームを自動検出して適切なダウンロードボタンを表示する公開ダウンロードページがあります。

## 配布の仕組み

```mermaid
sequenceDiagram
    participant User as エンドユーザー
    participant Page as 製品ページ
    participant Dist as Distサーバー
    participant Storage as ファイルストレージ

    User->>Page: /products/:slug にアクセス
    Page->>Page: プラットフォームを検出 (iOS/Android/デスクトップ)
    Page->>User: プラットフォーム固有のダウンロードボタンを表示

    alt iOS
        User->>Dist: インストールをタップ
        Dist->>User: itms-services:// リダイレクト
        User->>Dist: GET /ios/:id/manifest.plist
        Dist->>User: マニフェストXMLを返す
        User->>Storage: IPAをダウンロード
    else Android
        User->>Dist: ダウンロードをタップ
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: APKをダウンロード
    else デスクトップ
        User->>Dist: ダウンロードをクリック
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: バイナリをダウンロード
    end
```

## 製品ダウンロードページ

公開された各製品には`/products/:slug`の公開ページがあります。ページには以下が含まれます：

- **アプリアイコンと名前** -- 製品設定から
- **プラットフォーム検出** -- ページはブラウザのUser-Agentを使用して最初に正しいダウンロードボタンを表示します
- **QRコード** -- モバイルで簡単にスキャンできるように自動生成
- **リリース履歴** -- 選択したバリアントのすべてのリリース（新しい順）
- **チェンジログ** -- リリースごとのノートがインラインで表示
- **複数バリアント** -- 製品が複数のプラットフォーム向けバリアントを持つ場合、ユーザーはそれらを切り替えられます

## プラットフォーム固有の配布

| プラットフォーム | 方法 | 詳細 |
|----------|--------|---------|
| iOS | `itms-services://`経由のOTA | マニフェストplist + 直接IPAダウンロード。HTTPSが必要。 |
| Android | 直接APKダウンロード | ブラウザがAPKをダウンロードします。ユーザーは「不明なソースからのインストール」を有効にします。 |
| macOS | 直接ダウンロード | DMG、PKG、またはZIPファイルをブラウザ経由でダウンロード。 |
| Windows | 直接ダウンロード | EXE、MSI、またはZIPファイルをブラウザ経由でダウンロード。 |
| Linux | 直接ダウンロード | DEB、RPM、AppImage、またはtar.gzファイルをブラウザ経由でダウンロード。 |

## 直接ダウンロードリンク

すべてのリリースには直接ダウンロードURLがあります：

```
https://your-domain.com/d/:releaseID
```

このURL：
- 正しい`Content-Type`と`Content-Disposition`ヘッダーでバイナリファイルを返します
- 再開可能なダウンロードのためにHTTP Rangeリクエストをサポートします
- ダウンロードカウンターをインクリメントします
- 任意のHTTPクライアント（curl、wget、ブラウザ）で動作します

## イベント追跡

Distは3種類のイベントを追跡します：

| イベント | トリガー | 追跡データ |
|-------|---------|-------------|
| `visit` | ユーザーが製品ページを開く | IP、User-Agent、バリアント |
| `click` | ユーザーがダウンロードボタンをクリック | IP、User-Agent、リリースID |
| `download` | ファイルが実際にダウンロードされる | IP、User-Agent、リリースID |

イベントは管理パネルで表示するか、CSVとしてエクスポートできます：

```bash
curl -o events.csv http://localhost:8000/admin/exports/events.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## HTTPS要件

::: warning iOSはHTTPSが必要
`itms-services://`経由のiOS OTAインストールには、有効なTLS証明書を使用したHTTPSが必要です。自己署名証明書は動作しません。ローカルテストには`ngrok`や`mkcert`などのツールを使用してください。プロダクションにはLet's Encryptを使用したリバースプロキシを使用してください。[プロダクションデプロイ](/ja/dist/deployment/#production)を参照してください。
:::

## プラットフォームガイド

- [iOS配布](#ios) -- OTAインストール、マニフェスト生成、UDIDデバイスバインディング
- [Android配布](#android) -- APK配布とインストール
- [デスクトップ配布](#desktop) -- macOS、Windows、Linux配布

---

## iOS配布 {#ios}

DistはiOSのフルOTA（Over-The-Air）配布サポートを提供します。`itms-services://`マニフェスト生成、アドホックプロビジョニングのためのUDIDデバイスバインディング、デバイス自動登録のためのオプションのApple Developer API統合が含まれます。

### iOS OTAの仕組み

```mermaid
sequenceDiagram
    participant User as iOSユーザー
    participant Safari as Safariブラウザ
    participant Dist as Distサーバー
    participant Apple as Appleインストールサービス

    User->>Safari: 製品ページを開く
    Safari->>Dist: GET /products/:slug
    Dist->>Safari: インストールボタンを表示
    User->>Safari: 「インストール」をタップ
    Safari->>Apple: itms-services://?action=download-manifest&url=...
    Apple->>Dist: GET /ios/:releaseID/manifest.plist
    Dist->>Apple: マニフェストXMLを返す
    Apple->>Dist: GET /d/:releaseID (IPAをダウンロード)
    Dist->>Apple: IPAバイナリを返す
    Apple->>User: デバイスにアプリをインストール
```

iOSは`itms-services://`プロトコルを使用してWebページから直接アプリをインストールします。ユーザーがインストールボタンをタップすると、Safariがシステムインストーラーに処理を引き渡し、以下を実行します：

1. DistからマニフェストPlistを取得
2. IPAファイルをダウンロード
3. デバイスにアプリをインストール

::: warning HTTPSが必要
iOS OTAインストールには有効なTLS証明書を使用したHTTPSが必要です。自己署名証明書は動作しません。ローカルテストには`ngrok`を使用して一時的なHTTPSトンネルを作成してください。
:::

### マニフェスト生成

Distは各iOSリリースの`manifest.plist`ファイルを自動生成します。マニフェストは以下で提供されます：

```
GET /ios/:releaseID/manifest.plist
```

マニフェストには以下が含まれます：
- バンドル識別子（バリアントの識別子フィールドから）
- バンドルバージョン（リリースバージョンから）
- ダウンロードURL（`/d/:releaseID`を指す）
- アプリタイトル

`itms-services://`インストールリンク：

```
itms-services://?action=download-manifest&url=https://your-domain.com/ios/rel_xxx/manifest.plist
```

このリンクはアップロードAPIレスポンスに自動的に含まれ、製品ページに表示されます。

### UDIDデバイスバインディング

アドホック配布の場合、iOSデバイスはアプリのプロビジョニングプロファイルに登録されている必要があります。Distはユーザーからデバイス識別子を収集するUDIDバインディングフローを提供します。

#### UDIDバインディングの仕組み

```mermaid
sequenceDiagram
    participant User as iOSユーザー
    participant Safari as Safari
    participant Dist as Distサーバー
    participant Settings as iOS設定

    User->>Safari: 製品ページにアクセス
    Safari->>Dist: GET /udid/profile.mobileconfig?variant=var_xxx
    Dist->>Safari: モバイル設定プロファイルを返す
    Safari->>Settings: 設定にリダイレクト
    Settings->>User: 「プロファイルをインストール」プロンプト
    User->>Settings: 「インストール」をタップ
    Settings->>Dist: POST /udid/callback (UDIDペイロードを含む)
    Dist->>Dist: UDID + デバイス情報を保存
    Dist->>Settings: ステータスページにリダイレクト
    User->>Safari: GET /udid/status?variant=var_xxx
    Safari->>Dist: バインディングステータスを確認
    Dist->>User: 「デバイスが登録されました」確認
```

#### UDIDエンドポイント

| エンドポイント | メソッド | 説明 |
|----------|--------|-------------|
| `/udid/profile.mobileconfig?variant=:variantID` | GET | モバイル設定プロファイルをダウンロード |
| `/udid/callback` | POST | プロファイルインストール後のiOSからのコールバック（UDIDを含む） |
| `/udid/status?variant=:variantID` | GET | 現在のデバイスがバインドされているかどうかを確認 |

#### セキュリティ

UDIDバインディングフローはリプレイ攻撃を防ぐためにワンタイムノンスを使用します：
- 各プロファイルダウンロードは一意のノンスを生成します
- ノンスはコールバックURLに埋め込まれます
- 一度使用されると、ノンスは再使用できません
- ノンスは設定可能なタイムアウト後に期限切れになります

### Apple Developer API統合

Distはデバイスを自動的にApple Developerアカウントに登録できるため、Apple Developer PortalでUDIDを手動で追加する手順を排除できます。

#### セットアップ

1. **管理パネル > 設定 > Apple Developer API**に移動します。
2. App Store Connect APIの認証情報を入力します：

| フィールド | 説明 |
|-------|-------------|
| キーID | APIキーID（例：「ABC123DEF4」） |
| 発行者ID | 発行者ID（UUID形式） |
| 秘密鍵 | PEM形式の秘密鍵コンテンツ |
| チームID | Apple DeveloperチームID |

::: tip APIキーの作成
[Apple Developer Portal](https://developer.apple.com/account/resources/authkeys/list)で「デバイス」権限を持つAPIキーを作成します。`.p8`秘密鍵ファイルをダウンロードします -- 一度のみダウンロードできます。
:::

#### デバイスの登録

設定が完了したら、管理パネルからAppleにデバイスを登録できます：

**単一デバイス：**

```bash
curl -X POST http://localhost:8000/admin/api/devices/DEVICE_ID/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

**バッチ登録：**

```bash
curl -X POST http://localhost:8000/admin/api/devices/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Apple APIステータスの確認

```bash
curl http://localhost:8000/admin/api/apple/status \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Apple登録デバイスの一覧表示

```bash
curl http://localhost:8000/admin/api/apple/devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### アドホック配布ワークフロー

iOSアドホック配布の完全なワークフロー：

1. **ユーザーがデバイスをバインドする** -- 製品ページにアクセスし、mobileconfigプロファイルをインストールし、UDIDが取得されます。
2. **管理者がデバイスを登録する** -- 管理パネルで、Appleにデバイスを登録します（またはバッチ登録を使用）。
3. **開発者がIPAを再署名する** -- 新しいデバイスを含むようにプロビジョニングプロファイルを更新し、IPAを再署名します。
4. **新しいビルドをアップロードする** -- 再署名されたIPAをDistにアップロードします。
5. **ユーザーがインストールする** -- ユーザーは製品ページからアプリをインストールできます。

::: info エンタープライズ配布
Apple Enterprise Developerアカウントをお持ちの場合は、UDIDバインディングを完全にスキップできます。エンタープライズプロファイルはすべてのデバイスへのインストールを許可します。バリアントを適切に設定し、エンタープライズ署名済みのIPAをアップロードします。
:::

### iOSデバイスの管理

管理パネルまたはAPIで、バインドされたすべてのデバイスを表示します：

```bash
curl http://localhost:8000/admin/api/ios_devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

デバイスをCSVとしてエクスポートします：

```bash
curl -o devices.csv http://localhost:8000/admin/exports/ios_devices.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### 次のステップ

- [Android配布](#android) -- Android APK配布
- [アップロードAPI](/ja/dist/api/#upload) -- CI/CDからのiOSアップロードの自動化
- [プロダクションデプロイ](/ja/dist/deployment/#production) -- iOS OTAのためのHTTPS設定

---

## Android配布 {#android}

DistでのAndroid配布はシンプルです：APKファイルをアップロードすると、ユーザーは製品ページから直接ダウンロードできます。DistはAndroidデバイスを自動検出し、適切なダウンロードボタンを表示します。

### 仕組み

```mermaid
sequenceDiagram
    participant User as Androidユーザー
    participant Browser as モバイルブラウザ
    participant Dist as Distサーバー
    participant Storage as ファイルストレージ

    User->>Browser: 製品ページを開く
    Browser->>Dist: GET /products/:slug
    Dist->>Browser: Androidを検出、APKダウンロードを表示
    User->>Browser: 「ダウンロード」をタップ
    Browser->>Dist: GET /d/:releaseID
    Dist->>Storage: APKファイルを提供
    Storage->>Browser: APKをダウンロード
    Browser->>User: 「開く」/ インストールプロンプト
```

iOSとは異なり、Androidはインストールに特別なプロトコルを必要としません。APKファイルはHTTP(S)経由で直接ダウンロードされ、ユーザーはシステムパッケージインストーラーを使用してインストールします。

### Androidバリアントの設定

製品のAndroidバリアントを作成します：

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "android",
    "display_name": "Android",
    "identifier": "com.example.myapp",
    "arch": "universal",
    "installer_type": "apk"
  }'
```

::: tip アーキテクチャバリアント
アーキテクチャごとに別のAPKをビルドする場合は、複数のバリアントを作成します：
- `Android ARM64`（arch: `arm64-v8a`）
- `Android ARM`（arch: `armeabi-v7a`）
- `Android x86_64`（arch: `x86_64`）

ユニバーサルAPKまたはAABを提供する場合は、`universal`アーキテクチャの単一バリアントで十分です。
:::

### APKファイルのアップロード

#### 標準アップロード

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk" \
  -F "version=2.1.0" \
  -F "build=210" \
  -F "changelog=Added dark mode support"
```

#### スマートアップロード

スマートアップロードはAPKファイルからメタデータを自動抽出します：

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk"
```

抽出されたメタデータには以下が含まれます：
- パッケージ名（`com.example.myapp`）
- バージョン名（`2.1.0`）
- バージョンコード（`210`）
- アプリアイコン
- 最低SDKバージョン

### ユーザーインストール

ユーザーがAndroidデバイスで製品ページにアクセスすると：

1. ページがAndroidプラットフォームを自動検出します。
2. ユーザーが**ダウンロード**ボタンをタップします。
3. ブラウザがAPKファイルをダウンロードします。
4. AndroidがユーザーにAPKのインストールを促します。

::: warning 不明なソース
DistからのAPKをインストールする前に、ユーザーはデバイス設定で「不明なソースからのインストール」（または新しいAndroidバージョンでは「不明なアプリをインストール」）を有効にする必要があります。これはサイドローディングされたアプリの標準的なAndroid要件です。
:::

### 直接ダウンロードリンク

各リリースには任意のHTTPクライアントで動作する直接ダウンロードURLがあります：

```bash
# curlでダウンロード
curl -LO http://localhost:8000/d/rel_xxx

# wgetでダウンロード
wget http://localhost:8000/d/rel_xxx
```

このURLは低速接続での再開可能なダウンロードのためにHTTP Rangeリクエストをサポートします。

### 次のステップ

- [デスクトップ配布](#desktop) -- macOS、Windows、Linux配布
- [リリース管理](/ja/dist/products/#releases) -- APKリリースのバージョン管理と管理
- [アップロードAPI](/ja/dist/api/#upload) -- CI/CDからのAPKアップロードの自動化

---

## デスクトップ配布 {#desktop}

Distは直接ファイルダウンロードを通じてデスクトップアプリケーション（macOS、Windows、Linux）を配布します。デスクトップユーザーは製品ページにアクセスし、ダウンロードボタンをクリックして、自分のプラットフォームのインストーラーファイルを受け取ります。

### サポートされるフォーマット

| プラットフォーム | 一般的なフォーマット | 注意事項 |
|----------|---------------|-------|
| macOS | `.dmg`、`.pkg`、`.zip` | ディスクイメージにはDMG、インストーラーにはPKG、アプリバンドルにはZIP |
| Windows | `.exe`、`.msi`、`.zip` | インストーラーにはEXE、Windows InstallerにはMSI、ポータブルにはZIP |
| Linux | `.deb`、`.rpm`、`.appimage`、`.tar.gz` | Debian/UbuntuにはDEB、Fedora/RHELにはRPM、ユニバーサルにはAppImage |

### デスクトップバリアントの設定

サポートする各プラットフォームとアーキテクチャの組み合わせのバリアントを作成します：

#### macOS

```bash
# Apple Silicon
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "macos",
    "display_name": "macOS (Apple Silicon)",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "dmg",
    "min_os": "12.0"
  }'

# Intel
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "macos",
    "display_name": "macOS (Intel)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "dmg",
    "min_os": "12.0"
  }'
```

::: tip ユニバーサルバイナリ
macOSユニバーサルバイナリをビルドする場合は、arm64とx86_64の別々のバリアントではなく、`arch: "universal"`の単一バリアントを作成します。
:::

#### Windows

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "windows",
    "display_name": "Windows",
    "identifier": "com.example.myapp",
    "arch": "x64",
    "installer_type": "exe",
    "min_os": "10"
  }'
```

#### Linux

```bash
# Debian/Ubuntu向けDEB
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "linux",
    "display_name": "Linux (DEB)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "deb"
  }'

# AppImage（ユニバーサル）
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "linux",
    "display_name": "Linux (AppImage)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "appimage"
  }'
```

### プラットフォーム検出

DistのProduct PageはUser-Agentを通じて訪問者のOSを検出し、一致するダウンロードボタンをハイライトします。デスクトップユーザーにはプラットフォームのバリアントが先頭に表示され、その他のプラットフォームは下に表示されます。

### デスクトップビルドのアップロード

アップロードはモバイルプラットフォームと同様に機能します：

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_macos_arm64" \
  -F "app_file=@MyApp-arm64.dmg" \
  -F "version=2.0.0" \
  -F "build=200" \
  -F "changelog=Native Apple Silicon support"
```

::: info デスクトップは自動検出なし
iOS IPAやAndroid APKファイルとは異なり、デスクトップバイナリ（DMG、EXE、DEBなど）にはDistが自動抽出できる標準化されたメタデータが含まれていません。デスクトップビルドをアップロードするときは常に`version`と`build`を明示的に指定してください。
:::

### CI/CD統合例

すべてのデスクトッププラットフォームのビルドをアップロードするGitHub Actionsワークフロー：

```yaml
jobs:
  upload:
    strategy:
      matrix:
        include:
          - platform: macos
            variant_id: var_macos_arm64
            file: dist/MyApp-arm64.dmg
          - platform: windows
            variant_id: var_windows_x64
            file: dist/MyApp-Setup.exe
          - platform: linux
            variant_id: var_linux_x64
            file: dist/MyApp.AppImage
    steps:
      - name: Upload to Dist
        run: |
          curl -X POST ${{ secrets.DIST_URL }}/upload \
            -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
            -F "variant_id=${{ matrix.variant_id }}" \
            -F "app_file=@${{ matrix.file }}" \
            -F "version=${{ github.ref_name }}" \
            -F "build=${{ github.run_number }}"
```

### 次のステップ

- [iOS配布](#ios) -- iOS OTAインストールとUDIDバインディング
- [Android配布](#android) -- Android APK配布
- [アップロードAPI](/ja/dist/api/#upload) -- 完全なアップロードエンドポイントリファレンス
