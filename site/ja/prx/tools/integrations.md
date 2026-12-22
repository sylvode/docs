---
title: Web・メディア・外部連携
---

# Web・メディア・外部連携

---

## ブラウザツール {#browser}

ブラウザツールは、PRX エージェントにフル Web オートメーション機能を提供します -- ページナビゲーション、フォーム入力、要素クリック、コンテンツ抽出、スクリーンショットキャプチャ。3 つのオートメーションエンジンをサポートするプラガブルバックエンドアーキテクチャを使用し、無制限の Web アクセスを防ぐためにドメイン制限を強制します。

ブラウザツールはフィーチャーゲートされており、設定で `browser.enabled = true` が必要です。有効にすると、PRX はツールレジストリに `browser` と `browser_open` を登録します。ブラウザツールは複雑な複数ステップの Web ワークフローをサポートし、`browser_open` は URL を開いてコンテンツを抽出するためのシンプルなインターフェースを提供します。

PRX には、ビジュアルタスク用のブラウザツールを補完するビジョン関連ツール（`screenshot`、`image`、`image_info`）も含まれています。ブラウザツールでキャプチャしたスクリーンショットは、ビジュアル推論のためにビジョン対応 LLM に渡すことができます。

### 設定

```toml
[browser]
enabled = true
backend = "agent_browser"       # "agent_browser" | "rust_native" | "computer_use"
allowed_domains = ["github.com", "docs.rs", "*.sylvode.org", "stackoverflow.com"]
session_name = "default"        # 永続状態のための名前付きブラウザセッション
```

#### バックエンドオプション

| バックエンド | 説明 | 依存関係 | 最適な用途 |
|---------|------------|-------------|----------|
| `agent_browser` | 外部ヘッドレスブラウザツールの `agent-browser` CLI を呼び出す | PATH 上の `agent-browser` バイナリ | 一般的な Web オートメーション、JavaScript の多いサイト |
| `rust_native` | ヘッドレス Chrome/Chromium を使用する組み込み Rust ブラウザ実装 | Chromium がインストール済み | 軽量オートメーション、外部依存なし |
| `computer_use` | フルデスクトップ操作のための computer-use サイドカー | Anthropic computer-use サイドカー | OS レベルのインタラクション、複雑な GUI ワークフロー |

#### ドメイン制限

`allowed_domains` リストはブラウザがアクセスできるドメインを制御します。ドメインマッチングは以下をサポート:

- **完全一致**: `"github.com"` は `github.com` のみにマッチ
- **サブドメインワイルドカード**: `"*.sylvode.org"` は `docs.sylvode.org`、`api.sylvode.org` などにマッチ
- **ワイルドカードなし**: 空のリストはすべてのブラウザナビゲーションをブロック

```toml
[browser]
allowed_domains = [
  "github.com",
  "*.github.com",
  "docs.rs",
  "crates.io",
  "stackoverflow.com",
  "*.sylvode.org"
]
```

### 使用方法

#### browser ツール

メインの `browser` ツールは複雑な Web ワークフローのための複数のアクションをサポート:

**URL に移動:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "navigate",
    "url": "https://github.com/sylvode/prx"
  }
}
```

**フォームフィールドに入力:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "fill",
    "selector": "#search-input",
    "value": "PRX documentation"
  }
}
```

**要素をクリック:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "click",
    "selector": "button[type='submit']"
  }
}
```

**スクリーンショットを撮影:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "screenshot"
  }
}
```

**ページコンテンツを抽出:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "content"
  }
}
```

#### browser_open ツール

URL を開いてコンテンツを返すシンプル化されたツール:

```json
{
  "name": "browser_open",
  "arguments": {
    "url": "https://docs.rs/tokio/latest/tokio/"
  }
}
```

#### マルチステップワークフローの例

典型的なリサーチワークフローでは複数のブラウザアクションを連鎖:

1. 検索エンジンに移動
2. 検索ボックスにクエリを入力
3. 検索ボタンをクリック
4. ページから結果を抽出
5. 関連する結果に移動
6. 詳細コンテンツを抽出
7. 視覚参照用にスクリーンショットを撮影

### パラメーター

#### browser パラメーター

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `action` | `string` | はい | -- | 実行するアクション: `"navigate"`、`"fill"`、`"click"`、`"screenshot"`、`"content"`、`"scroll"`、`"wait"`、`"back"`、`"forward"` |
| `url` | `string` | 条件付き | -- | 移動先の URL（`"navigate"` アクションで必須） |
| `selector` | `string` | 条件付き | -- | ターゲット要素の CSS セレクター（`"fill"`、`"click"` で必須） |
| `value` | `string` | 条件付き | -- | 入力する値（`"fill"` アクションで必須） |
| `timeout_ms` | `integer` | いいえ | `30000` | アクション完了の最大待ち時間 |

#### browser_open パラメーター

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `url` | `string` | はい | -- | 開いてコンテンツを抽出する URL |

#### ビジョンツールパラメーター

**screenshot:**

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `target` | `string` | いいえ | `"screen"` | キャプチャ対象: `"screen"` またはウィンドウ識別子 |

**image:**

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `action` | `string` | はい | -- | 画像操作: `"resize"`、`"crop"`、`"convert"` |
| `path` | `string` | はい | -- | 画像ファイルのパス |

**image_info:**

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `path` | `string` | はい | -- | 検査する画像ファイルのパス |

### バックエンドの詳細

#### agent-browser

`agent_browser` バックエンドは外部の `agent-browser` CLI ツールに委任し、ヘッドレス Chrome ベースのオートメーション環境を提供します。通信は JSON-RPC メッセージを使用した stdio で行われます。

利点:
- 完全な JavaScript 実行
- Cookie とセッションの永続性
- 拡張機能のサポート

#### rust_native

`rust_native` バックエンドは Rust バインディングを使用してローカルの Chromium/Chrome インストールを直接制御します。Chrome DevTools Protocol（CDP）で通信します。

利点:
- 外部バイナリ依存なし（Chromium を除く）
- サブプロセス起動よりも低レイテンシ
- PRX 内部とのより緊密な統合

#### computer_use

`computer_use` バックエンドは Anthropic の computer-use サイドカーを活用し、マウス移動、キーボード入力、画面キャプチャを含む OS レベルのインタラクションを実行します。ブラウザオートメーションを超えてフルデスクトップ制御を提供します。

利点:
- ブラウザだけでなくネイティブアプリケーションとインタラクション可能
- 複雑な GUI ワークフローをサポート
- ポップアップ、ファイルダイアログ、システムプロンプトを処理

### セキュリティ

#### ドメインホワイトリスト

ブラウザツールは厳格なドメインホワイトリストを強制します。任意の URL に移動する前に:

1. URL がパースされ、ホスト名が抽出される
2. ホスト名が `allowed_domains` に対してチェックされる
3. 一致が見つからない場合、ナビゲーションがブロックされエラーが返される

これにより、エージェントが任意の Web サイトにアクセスすることを防ぎ、悪意のあるコンテンツへの露出や認証済みセッションでの意図しないアクションのトリガーを防止します。

#### セッション分離

ブラウザセッションは名前によって分離されます。異なるエージェントセッションやサブエージェントは、状態の漏洩（Cookie、localStorage、セッションデータ）を防ぐために別々のブラウザコンテキストを使用できます。

#### コンテンツ抽出制限

ページコンテンツの抽出は、過度に大きなページによるメモリ枯渇を防ぐために `web_search.fetch_max_chars` 制限の対象です。

#### ポリシーエンジン

ブラウザツールの呼び出しはセキュリティポリシーエンジンを通過します。ツールを完全に拒否するか、ナビゲーションごとに承認を要求する supervised にできます:

```toml
[security.tool_policy.tools]
browser = "supervised"
browser_open = "allow"
```

#### 資格情報の安全性

ブラウザツールはブラウザセッションに資格情報や認証トークンを注入しません。エージェントが Web サイトで認証する必要がある場合、ブラウザツールを使用してログインフォームに明示的に入力する必要があり、これは監視ポリシーの対象です。

### 関連

- [Web 検索](#web-search) -- ブラウザオートメーションなしで Web を検索
- [HTTP リクエスト](#http-request) -- API へのプログラマティック HTTP リクエスト
- [シェル実行](/ja/prx/tools/#shell) -- CLI ベースの Web インタラクション（curl、wget）の代替
- [セキュリティサンドボックス](/ja/prx/security/#sandbox) -- ツール実行のプロセス分離
- [設定リファレンス](/ja/prx/config/reference) -- `[browser]` 設定フィールド
- [ツール概要](/ja/prx/tools/) -- 全ツールとレジストリシステム

---

## Web 検索 {#web-search}

`web_search_tool` は、PRX エージェントが Web で最新情報を検索できるようにします。2 つの検索プロバイダー -- DuckDuckGo（無料、API キー不要）と Brave Search（API キー必要） -- をサポートし、最近のイベントに関する質問への回答、ドキュメントの検索、トピックの調査に使用できる構造化された検索結果を返します。

Web 検索はフィーチャーゲートされており、設定で `web_search.enabled = true` が必要です。有効にすると、PRX は検索結果で見つかった URL からフルページコンテンツを抽出するための `web_fetch` ツールもオプションで登録します。

`web_search_tool` と `web_fetch` の組み合わせにより、エージェントは完全な Web リサーチパイプラインを利用できます: 関連ページを検索し、最も有望な結果からコンテンツを取得して抽出します。

### 設定

```toml
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo"（無料）または "brave"（API キー必要）
max_results = 5              # 検索あたりの最大結果数（1-10）
timeout_secs = 10            # リクエストタイムアウト（秒）

# Brave Search（API キー必要）
# provider = "brave"
# brave_api_key = "BSA-xxxxxxxxxxxx"

# Web fetch（ページコンテンツ抽出）
fetch_enabled = true         # web_fetch ツールを有効化
fetch_max_chars = 50000      # web_fetch が返す最大文字数
```

#### プロバイダー比較

| 機能 | DuckDuckGo | Brave Search |
|---------|-----------|-------------|
| コスト | 無料 | 無料枠（月 2000 クエリ）、有料プランあり |
| API キー | 不要 | 必要（`brave_api_key`） |
| 結果品質 | 一般的なクエリに良好 | 高品質、より構造化 |
| レート制限 | 暗黙的（スロットリングの可能性あり） | 明示的（プランに基づく） |
| プライバシー | プライバシー重視 | プライバシー重視 |
| 構造化データ | 基本（タイトル、URL、スニペット） | リッチ（タイトル、URL、スニペット、追加説明） |

#### プロバイダーの選択

- **DuckDuckGo** がデフォルトで、`enabled = true` 以外の設定なしですぐに動作します。ほとんどのユースケースに適しており、アカウントや API キーを必要としません。
- **Brave Search** はより高品質な結果とリッチなメタデータを提供します。検索品質が重要な場合や、信頼性の高いコンテンツ抽出のために `web_fetch` ツールが必要な場合に使用してください。

### 使用方法

#### web_search_tool

検索ツールはタイトル、URL、スニペットを含む結果リストを返します:

```json
{
  "name": "web_search_tool",
  "arguments": {
    "query": "Rust async runtime comparison tokio vs async-std 2026",
    "max_results": 5
  }
}
```

**レスポンス例:**

```json
{
  "success": true,
  "output": "1. Comparing Tokio and async-std in 2026 - https://blog.example.com/rust-async\n   Snippet: A detailed comparison of the two main Rust async runtimes...\n\n2. Tokio documentation - https://docs.rs/tokio\n   Snippet: Tokio is an asynchronous runtime for Rust...\n\n..."
}
```

#### web_fetch

検索で関連 URL を見つけた後、エージェントはコンテンツを取得して抽出できます:

```json
{
  "name": "web_fetch",
  "arguments": {
    "url": "https://blog.example.com/rust-async"
  }
}
```

`web_fetch` ツールの処理:

1. `browser.allowed_domains` に対して URL ドメインを検証
2. ページコンテンツを取得
3. 読みやすいテキストを抽出（HTML、スクリプト、スタイルを除去）
4. `fetch_max_chars` に切り詰め
5. 抽出されたコンテンツを返す

::: warning
`web_fetch` には `web_search.fetch_enabled = true` **および** `browser.allowed_domains` の設定が必要です。取得する URL は許可されたドメインの 1 つに一致する必要があります。
:::

### パラメーター

#### web_search_tool パラメーター

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `query` | `string` | はい | -- | 検索クエリ文字列 |
| `max_results` | `integer` | いいえ | 設定値（`5`） | 返す結果の最大数（1-10） |

**戻り値:**

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `success` | `bool` | 検索が完了した場合 `true` |
| `output` | `string` | タイトル、URL、スニペットを含むフォーマット済み検索結果 |
| `error` | `string?` | 検索が失敗した場合のエラーメッセージ（タイムアウト、プロバイダーエラーなど） |

#### web_fetch パラメーター

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `url` | `string` | はい | -- | コンテンツを取得して抽出する URL |

**戻り値:**

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `success` | `bool` | ページが取得され解析された場合 `true` |
| `output` | `string` | 抽出されたテキストコンテンツ、`fetch_max_chars` に切り詰め |
| `error` | `string?` | 取得が失敗した場合のエラーメッセージ（ドメイン不許可、タイムアウトなど） |

### 典型的なリサーチワークフロー

完全な Web リサーチワークフローは通常以下のパターン:

1. **検索**: エージェントが `web_search_tool` で関連ページを検索
2. **評価**: エージェントが検索スニペットをレビューして最も関連性の高い結果を特定
3. **取得**: エージェントが `web_fetch` で選択したページからフルコンテンツを抽出
4. **統合**: エージェントが複数のソースからの情報を組み合わせてレスポンスを作成

```
エージェントの思考: ユーザーが最新の Rust リリース機能について質問した。
  1. [web_search_tool] query="Rust 1.82 release features changelog"
  2. [結果をレビューして上位 2 URL を選択]
  3. [web_fetch] url="https://blog.rust-lang.org/2026/..."
  4. [web_fetch] url="https://releases.rs/docs/1.82.0/"
  5. [取得したコンテンツからレスポンスを統合]
```

### セキュリティ

#### プロバイダー資格情報

- **DuckDuckGo**: 資格情報不要。クエリは DuckDuckGo の API エンドポイントに送信されます。
- **Brave Search**: `brave_api_key` は設定ファイルに保存されます。PRX の暗号化シークレットストアで保護してください:

```toml
[web_search]
brave_api_key = "enc:xxxxxxxxxxxxx"  # ChaCha20-Poly1305 で暗号化
```

#### web_fetch のドメイン制限

`web_fetch` ツールは `browser.allowed_domains` リストを尊重します。これにより、エージェントが任意の URL からコンテンツを取得することを防ぎ、以下を防止します:

- Web ページ経由でエージェントを悪意のあるコンテンツ（プロンプトインジェクション）にさらすこと
- エージェントが内部 URL を取得した場合のサーバーサイドリクエストフォージェリ（SSRF）
- 攻撃者が制御するドメインへの DNS または HTTP リクエストを通じた情報漏洩

```toml
[browser]
allowed_domains = ["docs.rs", "crates.io", "github.com", "*.rust-lang.org"]
```

#### タイムアウト保護

検索と取得の両操作には、遅い、または応答のないサーバーでのハングを防ぐための設定可能なタイムアウトがあります:

- `web_search.timeout_secs`（デフォルト: 10 秒） -- 検索クエリタイムアウト
- ネットワークレベルのタイムアウトは `web_fetch` にも適用

#### コンテンツサイズ制限

`fetch_max_chars` 設定（デフォルト: 50,000 文字）は、非常に大きな Web ページによるメモリ枯渇を防ぎます。この制限を超えるコンテンツは切り詰められます。

#### ポリシーエンジン

Web 検索ツールはセキュリティポリシーエンジンを通過します:

```toml
[security.tool_policy.tools]
web_search_tool = "allow"
web_fetch = "supervised"     # 取得前に承認を要求
```

### 関連

- [HTTP リクエスト](#http-request) -- API へのプログラマティック HTTP リクエスト
- [ブラウザツール](#browser) -- JavaScript の多いサイト向けフルブラウザオートメーション
- [設定リファレンス](/ja/prx/config/reference) -- `[web_search]` と `[browser]` フィールド
- [シークレット管理](/ja/prx/security/#secrets) -- API キーの暗号化ストレージ
- [ツール概要](/ja/prx/tools/) -- 全ツールとレジストリシステム

---

## HTTP リクエスト {#http-request}

`http_request` ツールは、PRX エージェントが外部 API に直接 HTTP リクエストを送信できるようにします。JSON データの取得、REST エンドポイントの呼び出し、Webhook の送信など、構造化された API インタラクション向けに設計されており、一般的な Web ブラウジング向けではありません。ツールは拒否デフォルトのドメインポリシーを強制し、`allowed_domains` に明示的にリストされたドメインのみが到達可能です。

HTTP リクエストはフィーチャーゲートされており、設定で `http_request.enabled = true` が必要です。Web ページをレンダリングするブラウザツールとは異なり、HTTP リクエストツールはプロトコルレベルで動作するため、より高速で API 統合に適しています。

ツールは標準のすべての HTTP メソッド（GET、POST、PUT、PATCH、DELETE、HEAD、OPTIONS）、カスタムヘッダー、リクエストボディ、設定可能なタイムアウトをサポートします。レスポンスボディはメモリ枯渇を防ぐために設定可能な最大サイズまでキャプチャされます。

### 設定

```toml
[http_request]
enabled = true
allowed_domains = [
  "api.github.com",
  "api.openai.com",
  "api.anthropic.com",
  "httpbin.org"
]
max_response_size = 1000000   # 最大レスポンスボディサイズ（バイト）（1 MB）
timeout_secs = 30             # リクエストタイムアウト（秒）
```

#### ドメインホワイトリスト

`allowed_domains` リストは HTTP リクエストツールの主要なセキュリティ制御です。このリストのドメインへのリクエストのみが許可されます。ドメインマッチングルール:

| パターン | 例 | マッチ |
|---------|---------|---------|
| 完全一致ドメイン | `"api.github.com"` | `api.github.com` のみ |
| ワイルドカードサブドメイン | `"*.github.com"` | `api.github.com`、`raw.github.com` など |
| トップレベルドメイン | `"github.com"` | `github.com` のみ（デフォルトではサブドメインを含まない） |

::: warning
空の `allowed_domains` リストはツールが有効でも HTTP リクエストが一切許可されないことを意味します。これはセキュアなデフォルトです。
:::

### 使用方法

#### GET リクエスト

REST API からデータを取得:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "GET",
    "url": "https://api.github.com/repos/sylvode/prx/releases/latest",
    "headers": {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer ghp_xxxxxxxxxxxx"
    }
  }
}
```

#### POST リクエスト

API エンドポイントにデータを送信:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "POST",
    "url": "https://api.example.com/webhooks",
    "headers": {
      "Content-Type": "application/json"
    },
    "body": "{\"event\": \"task_completed\", \"data\": {\"task_id\": 42}}"
  }
}
```

#### PUT リクエスト

リソースを更新:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "PUT",
    "url": "https://api.example.com/config/settings",
    "headers": {
      "Content-Type": "application/json",
      "Authorization": "Bearer token-here"
    },
    "body": "{\"theme\": \"dark\", \"language\": \"en\"}"
  }
}
```

#### DELETE リクエスト

リソースを削除:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "DELETE",
    "url": "https://api.example.com/items/42",
    "headers": {
      "Authorization": "Bearer token-here"
    }
  }
}
```

### パラメーター

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `method` | `string` | いいえ | `"GET"` | HTTP メソッド: `"GET"`、`"POST"`、`"PUT"`、`"PATCH"`、`"DELETE"`、`"HEAD"`、`"OPTIONS"` |
| `url` | `string` | はい | -- | リクエストする完全な URL。HTTPS または HTTP でなければならない。ドメインは `allowed_domains` に含まれている必要がある。 |
| `headers` | `object` | いいえ | `{}` | リクエストに含める HTTP ヘッダーのキーバリューマップ |
| `body` | `string` | いいえ | -- | リクエストボディ（POST、PUT、PATCH メソッド用） |
| `timeout_secs` | `integer` | いいえ | 設定値（`30`） | リクエストごとのタイムアウトオーバーライド（秒） |

**戻り値:**

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `success` | `bool` | リクエストが完了した場合 `true`（非 2xx ステータスコードでも） |
| `output` | `string` | レスポンスボディ（テキスト）、`max_response_size` に切り詰め。構造化出力にステータスコードとヘッダーを含む。 |
| `error` | `string?` | リクエストが失敗した場合のエラーメッセージ（ドメインブロック、タイムアウト、接続エラー） |

#### レスポンス形式

ツールは以下を含む構造化出力を返します:

```
Status: 200 OK
Content-Type: application/json

{
  "name": "prx",
  "version": "0.8.0",
  ...
}
```

非テキストレスポンス（バイナリデータ）の場合、ツールはボディを含めずにレスポンスサイズとコンテンツタイプを報告します。

### 一般的なパターン

#### API 統合

HTTP リクエストツールは外部サービスとの統合に一般的に使用されます:

```
エージェントの思考: ユーザーが PR の CI ステータスを確認したい。
  1. [http_request] GET https://api.github.com/repos/owner/repo/pulls/42/checks
  2. [JSON レスポンスをパース]
  3. [ステータスをユーザーに報告]
```

#### Webhook 配信

外部システムに通知を送信:

```
エージェントの思考: タスク完了、Webhook に通知する必要がある。
  1. [http_request] POST https://hooks.slack.com/services/T.../B.../xxx
     body: {"text": "Task #42 completed successfully"}
```

#### データ取得

分析用の構造化データを取得:

```
エージェントの思考: パッケージのメタデータを調べる必要がある。
  1. [http_request] GET https://crates.io/api/v1/crates/tokio
  2. [バージョン、ダウンロード数、依存関係を抽出]
```

### セキュリティ

#### 拒否デフォルト

HTTP リクエストツールは拒否デフォルトのセキュリティモデルを使用します。ドメインが `allowed_domains` に明示的にリストされていない場合、ネットワーク接続が行われる前にリクエストがブロックされます。これにより以下を防止します:

- **サーバーサイドリクエストフォージェリ（SSRF）**: 明示的に許可されない限り、エージェントは内部ネットワークアドレス（`localhost`、`10.x.x.x`、`192.168.x.x`）にリクエストできない
- **データ流出**: エージェントは任意の外部サーバーにデータを送信できない
- **DNS リバインディング**: ドメインは DNS 解決時だけでなくリクエスト時にチェックされる

#### 資格情報の処理

HTTP リクエストツールは自動的に資格情報を注入しません。エージェントが API で認証する必要がある場合、ツール呼び出しの引数に認証ヘッダーを明示的に含める必要があります。これは以下を意味します:

- API キーはツール呼び出し（および監査ログ）で可視
- エージェントは与えられた、またはメモリから取得した資格情報のみ使用可能
- ドメインホワイトリストにより未承認ドメインへの資格情報漏洩を防止

機密性の高い API 呼び出しには `http_request` を supervised としてマークすることを検討:

```toml
[security.tool_policy.tools]
http_request = "supervised"
```

#### レスポンスサイズ制限

`max_response_size` 設定（デフォルト: 1 MB）は、予想外に大きなレスポンスによるメモリ枯渇を防ぎます。この制限を超えるレスポンスは切り詰められ、出力にメモが付加されます。

#### タイムアウト保護

`timeout_secs` 設定（デフォルト: 30 秒）は、遅い、または応答のないサーバーでエージェントがハングすることを防ぎます。タイムアウトは接続レベルで強制されます。

#### プロキシサポート

`[proxy]` が設定されている場合、HTTP リクエストは設定されたプロキシを経由:

```toml
[proxy]
enabled = true
https_proxy = "socks5://127.0.0.1:1080"
no_proxy = ["localhost", "127.0.0.1"]
```

#### 監査ログ

有効な場合、すべての HTTP リクエストが監査ログに記録されます:

- リクエストメソッドと URL
- リクエストヘッダー（機密値はリダクト）
- レスポンスステータスコード
- レスポンスサイズ
- 成功/失敗ステータス

### 関連

- [Web 検索](#web-search) -- Web の検索とページコンテンツの取得
- [ブラウザツール](#browser) -- Web ページのフルブラウザオートメーション
- [MCP 統合](#mcp) -- MCP プロトコル経由で外部ツールに接続
- [設定リファレンス](/ja/prx/config/reference) -- `[http_request]` 設定フィールド
- [プロキシ設定](/ja/prx/config/reference#proxy) -- アウトバウンドプロキシ設定
- [ツール概要](/ja/prx/tools/) -- 全ツールとレジストリシステム

---

## メッセージング {#messaging}

PRX は、エージェントがコミュニケーションチャネルを通じてメッセージを送り返すための 2 つのメッセージングツールを提供します。`message_send` ツールは、設定された任意のチャネルにテキスト、メディア、音声メッセージを送信するための高レベルインターフェースで、`gateway` ツールは生のメッセージ配信のための Axum HTTP/WebSocket ゲートウェイへの低レベルアクセスを提供します。

メッセージングツールはゲートウェイレベルで登録され、チャネルがアクティブな場合に利用可能です。`message_send` ツールはアクティブなチャネル（Telegram、Discord、Slack、CLI など）にメッセージを自動ルーティングし、`gateway` ツールは高度なユースケース向けに直接ゲートウェイプロトコルアクセスを提供します。

これらのツールはインバウンドチャネルシステムを補完します。チャネルがユーザーからのメッセージの受信とエージェントへのルーティングを処理する一方、メッセージングツールはアウトバウンド方向 -- エージェント生成コンテンツのユーザーへの送信 -- を処理します。

### 設定

メッセージングツールには専用の設定セクションがありません。その利用可能性はチャネルとゲートウェイの設定に依存します:

```toml
# ゲートウェイ設定（メッセージングツールはこれに依存）
[gateway]
host = "127.0.0.1"
port = 16830

# チャネル設定（message_send はアクティブなチャネルにルーティング）
[channels_config]
cli = true
message_timeout_secs = 300

[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["alice", "bob"]
stream_mode = "partial"
```

`message_send` ツールは少なくとも 1 つのチャネルがアクティブな場合に利用可能です。`gateway` ツールは常に `all_tools()` に登録されています。

### ツールリファレンス

#### message_send

設定された任意のチャネルと受信者にメッセージを送信します。ツールはアクティブなチャネル -- 現在の会話が行われているチャネル -- に自動ルーティングします。

**テキストメッセージを送信:**

```json
{
  "name": "message_send",
  "arguments": {
    "text": "The build completed successfully. All 42 tests passed.",
    "channel": "telegram"
  }
}
```

**メディア（画像/ファイル）を送信:**

```json
{
  "name": "message_send",
  "arguments": {
    "media_path": "/tmp/screenshot.png",
    "caption": "Current dashboard state",
    "channel": "telegram"
  }
}
```

**音声メッセージを送信:**

```json
{
  "name": "message_send",
  "arguments": {
    "voice_path": "/tmp/summary.mp3",
    "channel": "telegram"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `text` | `string` | 条件付き | -- | テキストメッセージの内容（メディア/音声がない場合必須） |
| `channel` | `string` | いいえ | アクティブチャネル | ターゲットチャネル名（省略時は自動検出） |
| `recipient` | `string` | いいえ | 現在のユーザー | 受信者識別子（ユーザー ID、チャット ID など） |
| `media_path` | `string` | いいえ | -- | メディアファイルのパス（画像、ドキュメント、動画） |
| `caption` | `string` | いいえ | -- | メディアメッセージのキャプション |
| `voice_path` | `string` | いいえ | -- | 音声/オーディオファイルのパス |
| `reply_to` | `string` | いいえ | -- | 返信先のメッセージ ID（プラットフォーム固有） |

#### gateway

生メッセージを Axum HTTP/WebSocket ゲートウェイ経由で送信するための低レベルゲートウェイアクセス。`message_send` では不十分な高度なユースケース向けです。

```json
{
  "name": "gateway",
  "arguments": {
    "action": "send",
    "payload": {
      "type": "text",
      "content": "Raw gateway message",
      "target": "ws://localhost:16830/ws"
    }
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `action` | `string` | はい | -- | ゲートウェイアクション: `"send"`、`"broadcast"`、`"status"` |
| `payload` | `object` | 条件付き | -- | メッセージペイロード（`"send"` と `"broadcast"` で必須） |

### 使用方法

#### 自動チャネルルーティング

ほとんどの場合、エージェントはチャネルを指定する必要がありません。ユーザーが Telegram でメッセージを送信すると、エージェントの応答は自動的に Telegram にルーティングされます:

```
ユーザー（Telegram 経由）: 天気はどうですか？
エージェント: [message_send を呼び出し: text="現在上海は 22 度で晴れです。"]
       → 自動的に同じチャットの Telegram に送信
```

#### クロスチャネルメッセージング

エージェントは会話が行われているのとは異なるチャネルにメッセージを送信できます:

```json
{
  "name": "message_send",
  "arguments": {
    "text": "Build failed! Check CI logs.",
    "channel": "discord",
    "recipient": "111222333"
  }
}
```

これは、エージェントが 1 つのチャネルを監視し、別のチャネルにアラートを送信する通知ワークフローに便利です。

#### メディア配信

エージェントはメッセージングチャネルを通じてファイル、画像、オーディオを送信できます:

1. メディアファイルを生成またはダウンロード
2. 一時パスに保存
3. `media_path` 付きの `message_send` で送信

```
エージェントの思考: ユーザーがデータのチャートを求めている。
  1. [shell] python3 generate_chart.py --output /tmp/chart.png
  2. [message_send] media_path="/tmp/chart.png", caption="Monthly revenue chart"
```

#### 音声メッセージ

音声をサポートするチャネル（Telegram、WhatsApp、Discord）では、エージェントはオーディオメッセージを送信できます:

```
エージェントの思考: ユーザーが音声要約を求めている。
  1. [tts] text="Here is your daily summary..." output="/tmp/summary.mp3"
  2. [message_send] voice_path="/tmp/summary.mp3"
```

### チャネルルーティングの詳細

`message_send` が明示的な `channel` パラメーターなしで呼び出された場合、PRX は以下のロジックでターゲットチャネルを決定します:

1. **アクティブセッションチャネル**: 現在のエージェントセッションに関連付けられたチャネル（受信メッセージによってセッションが作成されたときに設定）
2. **デフォルトチャネル**: セッションチャネルが設定されていない場合、最初のアクティブチャネルにフォールバック
3. **CLI フォールバック**: チャネルが設定されていない場合、出力は stdout に

#### サポートされるチャネルトランスポート

| チャネル | テキスト | メディア | 音声 | 返信 |
|---------|:----:|:-----:|:-----:|:-----:|
| Telegram | 可 | 可 | 可 | 可 |
| Discord | 可 | 可 | 可 | 可 |
| Slack | 可 | 可 | 不可 | 可 |
| WhatsApp | 可 | 可 | 可 | 可 |
| Signal | 可 | 可 | 不可 | 可 |
| Matrix | 可 | 可 | 不可 | 可 |
| Email | 可 | 可（添付） | 不可 | 可 |
| CLI | 可 | 不可 | 不可 | 不可 |

### セキュリティ

#### チャネル認可

アウトバウンドメッセージはインバウンドメッセージと同じチャネルポリシーの対象です。エージェントは設定済みでアクティブなチャネルにのみメッセージを送信できます。未設定のチャネルへの送信を試みるとエラーが返されます。

#### 受信者検証

`recipient` が指定された場合、PRX はターゲットチャネルを通じて受信者が到達可能であることを検証します。`allowed_users` リストを持つチャネルでは、リストにない受信者へのアウトバウンドメッセージはブロックされます。

#### レート制限

アウトバウンドメッセージはチャネルのレート制限（プラットフォームごとに設定）の対象です。例えば、Telegram は PRX が自動バックオフで尊重する API レート制限を強制します。

#### ポリシーエンジン

メッセージングツールはセキュリティポリシーで制御できます:

```toml
[security.tool_policy.tools]
message_send = "allow"
gateway = "supervised"     # 生ゲートウェイアクセスには承認を要求
```

#### 監査ログ

すべてのアウトバウンドメッセージが監査ログに記録されます:

- ターゲットチャネルと受信者
- メッセージタイプ（テキスト、メディア、音声）
- タイムスタンプ
- 配信ステータス

メディアファイルパスはログに記録されますが、ファイル内容は監査ログに保存されません。

### 関連

- [チャネル概要](/ja/prx/channels/) -- 全 19 サポートメッセージングプラットフォーム
- [ゲートウェイ](/ja/prx/gateway/) -- HTTP API と WebSocket アーキテクチャ
- [ゲートウェイ HTTP API](/ja/prx/gateway/#http-api) -- REST API エンドポイント
- [ゲートウェイ WebSocket](/ja/prx/gateway/#websocket) -- リアルタイムストリーミング
- [レンダリングツール（TTS）](#media) -- 音声メッセージ用テキスト読み上げ
- [ツール概要](/ja/prx/tools/) -- 全ツールとレジストリシステム

---

## リモートノード {#nodes}

`nodes` ツールは、PRX エージェントが分散デプロイメントでリモートの PRX インスタンスとインタラクションできるようにします。ノードとは、別のマシンで実行されている別の PRX デーモン -- 異なるハードウェア機能、ネットワークアクセス、ツール設定を持つ可能性がある -- で、コントローラーインスタンスとペアリングされたものです。

`nodes` ツールを通じて、エージェントは利用可能なノードを検出し、ヘルスチェックを行い、特殊な機能（例: GPU アクセス）を持つノードにタスクをルーティングし、結果を取得できます。これにより、ワークロード分散、環境の特化、エージェントタスクの地理的分散が可能になります。

`nodes` ツールは `all_tools()` レジストリに登録されており、常に利用可能です。実際の機能はノード設定とリモートピアがペアリングされているかどうかに依存します。

### 設定

#### コントローラーモード

コントローラーはノード間の作業をオーケストレーションするプライマリ PRX インスタンスです:

```toml
[node]
mode = "controller"
node_id = "primary"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"          # "static" | "mdns"
peers = [
  "192.168.1.101:3121",   # GPU ホスト
  "192.168.1.102:3121",   # ステージング環境
]
```

#### ノードモード

ノードはコントローラーから委任された作業を受け入れる PRX インスタンスです:

```toml
[node]
mode = "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.101:3121"
controller = "192.168.1.100:3121"
```

#### 検出方法

| 方法 | 説明 | ユースケース |
|--------|------------|----------|
| `static` | 設定内のピアアドレスの明示的なリスト | 既知で安定したインフラ |
| `mdns` | ローカルネットワーク上のマルチキャスト DNS による自動検出 | 動的環境、開発用途 |

```toml
# mDNS 検出
[node.discovery]
method = "mdns"
service_name = "_prx._tcp.local."
```

### 使用方法

#### 利用可能なノードをリスト

ペアリングされたすべてのリモートノードをステータスとともに検出してリスト:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "list"
  }
}
```

**レスポンス例:**

```
Nodes:
  1. gpu-host-01 (192.168.1.101:3121) - ONLINE
     Capabilities: gpu, cuda, python
     Load: 23%

  2. staging-01 (192.168.1.102:3121) - ONLINE
     Capabilities: docker, network-access
     Load: 5%
```

#### ノードのヘルスチェック

特定のノードのヘルスと機能をクエリ:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "health",
    "node_id": "gpu-host-01"
  }
}
```

#### ノードにタスクを送信

特定のリモートノードにタスクをルーティングして実行:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "send",
    "node_id": "gpu-host-01",
    "task": "Run the ML inference pipeline on the uploaded dataset."
  }
}
```

#### ノードの結果を取得

以前に送信したタスクの結果を取得:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "result",
    "task_id": "task_xyz789"
  }
}
```

### パラメーター

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `action` | `string` | はい | -- | ノードアクション: `"list"`、`"health"`、`"send"`、`"result"`、`"capabilities"` |
| `node_id` | `string` | 条件付き | -- | ターゲットノード識別子（`"health"`、`"send"` で必須） |
| `task` | `string` | 条件付き | -- | タスク説明（`"send"` で必須） |
| `task_id` | `string` | 条件付き | -- | タスク識別子（`"result"` で必須） |

**戻り値:**

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `success` | `bool` | 操作が完了した場合 `true` |
| `output` | `string` | 操作結果（ノードリスト、ヘルスステータス、タスク結果など） |
| `error` | `string?` | 操作が失敗した場合のエラーメッセージ（ノード到達不能、タスク未検出など） |

### アーキテクチャ

PRX ノードシステムはコントローラー-ノードトポロジーを使用:

```
┌──────────────────┐         ┌──────────────────┐
│   コントローラー  │         │   ノード A        │
│   (プライマリ PRX)│◄──────► │   (gpu-host-01)  │
│                  │  mTLS   │   GPU, CUDA      │
│   エージェント    │         │   ローカルツール   │
│   ├── nodes ツール│         └──────────────────┘
│   └── delegate   │
│                  │         ┌──────────────────┐
│                  │◄──────► │   ノード B        │
│                  │  mTLS   │   (staging-01)   │
│                  │         │   Docker, Net    │
└──────────────────┘         └──────────────────┘
```

#### 通信プロトコル

ノードは相互 TLS（mTLS）認証を備えた TCP 上のカスタムプロトコルで通信:

1. **ペアリング**: ノードはチャレンジ-レスポンスハンドシェイクでコントローラーとペアリング（[ノードペアリング](/ja/prx/nodes/#pairing)を参照）
2. **ハートビート**: ペアリングされたノードはヘルスと機能を報告するために定期的にハートビートを送信
3. **タスクディスパッチ**: コントローラーはシリアライズされたコンテキストとともにノードにタスクを送信
4. **結果返却**: ノードは構造化出力とともにタスク結果を返す

#### 機能アドバタイズ

各ノードは機能をアドバタイズし、コントローラーはそれをインテリジェントなタスクルーティングに使用:

- **ハードウェア**: `gpu`、`cuda`、`tpu`、`high-memory`
- **ソフトウェア**: `docker`、`python`、`rust`、`nodejs`
- **ネットワーク**: `network-access`、`vpn-connected`、`internal-network`
- **ツール**: ノード上で利用可能な PRX ツールのリスト

### 一般的なパターン

#### GPU 加速タスク

ML や計算集約型タスクを GPU 搭載ノードにルーティング:

```
エージェント: ユーザーが画像分類を実行したい。
  1. [nodes] action="list" → CUDA を持つ gpu-host-01 を発見
  2. [nodes] action="send", node_id="gpu-host-01", task="Run image classification on /data/images/"
  3. [完了を待つ]
  4. [nodes] action="result", task_id="task_abc123"
```

#### 環境分離

特定の環境を必要とするタスクにノードを使用:

```
エージェント: ステージング環境でデプロイスクリプトをテストする必要がある。
  1. [nodes] action="send", node_id="staging-01", task="Run deploy.sh and verify all services start"
  2. [nodes] action="result", task_id="task_def456"
```

#### 負荷分散

並列実行のために複数のノードに作業を分散:

```
エージェント: 3 つのデータセットを同時に処理。
  1. [nodes] action="send", node_id="node-a", task="Process dataset-1.csv"
  2. [nodes] action="send", node_id="node-b", task="Process dataset-2.csv"
  3. [nodes] action="send", node_id="node-c", task="Process dataset-3.csv"
  4. [3 つすべてから結果を収集]
```

### セキュリティ

#### 相互 TLS 認証

すべてのノード通信は mTLS を使用します。TLS ハンドシェイク中にコントローラーとノードの両方が有効な証明書を提示する必要があります。証明書はペアリングプロセス中に交換されます。

#### ペアリング要件

ノードはタスクを交換する前にペアリングハンドシェイクを完了する必要があります。ペアリングされていないノードは接続レベルで拒否されます。ペアリングプロトコルについては[ノードペアリング](/ja/prx/nodes/#pairing)を参照。

#### タスク分離

リモートノードに送信されたタスクはノードのセキュリティポリシー内で実行されます。ノードのサンドボックス設定、ツール制限、リソース制限がコントローラーの設定とは独立して適用されます。

#### ネットワークセキュリティ

- ノード通信ポートは既知のコントローラー/ノードアドレスのみ許可するようにファイアウォール設定すべき
- mDNS 検出はローカルネットワークセグメントに限定
- 本番デプロイメントには静的ピアリストを推奨

#### ポリシーエンジン

`nodes` ツールはセキュリティポリシーの管理下にあります:

```toml
[security.tool_policy.tools]
nodes = "supervised"       # リモートノードへのタスク送信前に承認を要求
```

### 関連

- [リモートノード](/ja/prx/nodes/) -- ノードシステムアーキテクチャ
- [ノードペアリング](/ja/prx/nodes/#pairing) -- ペアリングプロトコルと証明書交換
- [通信プロトコル](/ja/prx/nodes/#protocol) -- ワイヤプロトコルの詳細
- [セキュリティペアリング](/ja/prx/security/policy-engine#pairing) -- デバイスペアリングのセキュリティモデル
- [セッションとエージェント](/ja/prx/tools/#sessions) -- ローカルマルチエージェント実行の代替
- [ツール概要](/ja/prx/tools/) -- 全ツールとレジストリシステム

---

## メディアツール {#media}

PRX には、画像処理、画面キャプチャ、テキスト読み上げ合成、構造化コンテンツレンダリングにわたる 5 つのメディア関連ツールが含まれています。これらのツールにより、エージェントはビジュアルおよびオーディオコンテンツを扱えます -- 画像のリサイズ、ビジュアル推論のためのスクリーンショットキャプチャ、音声メッセージの生成、チャートやダイアグラムのレンダリング。

メディアツールはツールレジストリの 2 つのカテゴリに分散しています。ビジョンツール（`image`、`image_info`、`screenshot`）は常に `all_tools()` に登録されています。レンダリングツール（`tts`、`canvas`）はチャネルがアクティブな場合に登録されるか、無条件で登録されます。

これらのツールにより、PRX エージェントはテキスト応答とともに画像、オーディオ、ビジュアルアーティファクトを生成するマルチモーダル出力機能を得られます。

### 設定

メディアツールの設定は最小限です。ほとんどの設定はチャネルレベル（配信用）または LLM プロバイダー（ビジョンモデル機能用）で制御されます:

```toml
# ブラウザ設定がスクリーンショット機能に影響
[browser]
enabled = true
backend = "rust_native"

# チャネル設定が TTS 配信に影響
[channels_config.telegram]
bot_token = "..."
stream_mode = "partial"

# 専用のメディアツール設定セクションはありません
# ビジョンツールは always all_tools() で利用可能
```

### ツールリファレンス

#### image

画像の処理と変換。リサイズ、クロップ、フォーマット変換操作をサポート。

**画像のリサイズ:**

```json
{
  "name": "image",
  "arguments": {
    "action": "resize",
    "path": "/home/user/photo.png",
    "width": 800,
    "height": 600
  }
}
```

**画像のクロップ:**

```json
{
  "name": "image",
  "arguments": {
    "action": "crop",
    "path": "/home/user/photo.png",
    "x": 100,
    "y": 50,
    "width": 400,
    "height": 300
  }
}
```

**フォーマット変換:**

```json
{
  "name": "image",
  "arguments": {
    "action": "convert",
    "path": "/home/user/photo.png",
    "format": "jpeg",
    "output": "/home/user/photo.jpg"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `action` | `string` | はい | -- | 操作: `"resize"`、`"crop"`、`"convert"` |
| `path` | `string` | はい | -- | ソース画像ファイルのパス |
| `width` | `integer` | 条件付き | -- | ターゲット幅（resize と crop 用） |
| `height` | `integer` | 条件付き | -- | ターゲット高さ（resize と crop 用） |
| `x` | `integer` | 条件付き | -- | クロップ原点の X オフセット |
| `y` | `integer` | 条件付き | -- | クロップ原点の Y オフセット |
| `format` | `string` | 条件付き | -- | 変換先フォーマット: `"png"`、`"jpeg"`、`"webp"`、`"gif"` |
| `output` | `string` | いいえ | ソースを上書き | 出力ファイルパス |

#### image_info

画像ファイルを変更せずにメタデータと寸法を抽出。

```json
{
  "name": "image_info",
  "arguments": {
    "path": "/home/user/photo.png"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `path` | `string` | はい | -- | 画像ファイルのパス |

**返される情報:**

| フィールド | 説明 |
|-------|-------------|
| 幅 | 画像の幅（ピクセル） |
| 高さ | 画像の高さ（ピクセル） |
| フォーマット | 画像フォーマット（PNG、JPEG、WebP など） |
| 色空間 | RGB、RGBA、グレースケールなど |
| ファイルサイズ | ディスク上のサイズ |
| DPI | 解像度（メタデータに含まれる場合） |

#### screenshot

現在の画面または特定のウィンドウのスクリーンショットをキャプチャ。デスクトップやアプリケーションの現在の状態を観察するためのビジュアル推論タスクに有用。

```json
{
  "name": "screenshot",
  "arguments": {
    "target": "screen"
  }
}
```

```json
{
  "name": "screenshot",
  "arguments": {
    "target": "window",
    "window_name": "Firefox"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `target` | `string` | いいえ | `"screen"` | キャプチャ対象: `"screen"`（フルスクリーン）または `"window"`（特定のウィンドウ） |
| `window_name` | `string` | 条件付き | -- | キャプチャするウィンドウタイトル（`target = "window"` の場合に必須） |
| `output` | `string` | いいえ | 自動生成の一時パス | スクリーンショットの出力ファイルパス |

スクリーンショットは PNG ファイルとして保存されます。ビジョン対応 LLM（GPT-4o、Claude Sonnet など）と使用する場合、ビジュアル分析のために次のメッセージにスクリーンショットを含めることができます。

#### tts

テキスト読み上げ合成。テキストをオーディオファイルに変換し、現在の会話に音声メッセージとして送信します。ツールは MP3 生成、オプションの M4A 変換、アクティブなチャネルを通じた配信を処理します。

```json
{
  "name": "tts",
  "arguments": {
    "text": "Good morning! Here is your daily briefing. Three tasks are due today."
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `text` | `string` | はい | -- | 音声に変換するテキスト |
| `language` | `string` | いいえ | `"en"` | 音声合成の言語コード |
| `voice` | `string` | いいえ | プロバイダーデフォルト | 音声識別子（プロバイダー固有） |

TTS ツールは音声メッセージをサポートするアクティブなチャネル（Telegram、WhatsApp、Discord）が必要です。音声をサポートしないチャネルではツールはエラーを返します。

**TTS パイプライン:**

1. テキストが TTS プロバイダー（組み込みまたは外部）に送信
2. オーディオが MP3 として生成
3. チャネルが M4A を要求する場合（一部のモバイルクライアントなど）、自動変換を実行
4. オーディオファイルが `message_send` 経由で音声メッセージとして配信

#### canvas

ビジュアル出力のための構造化コンテンツをレンダリング。テーブル、チャート、ダイアグラム、フォーマット済みレイアウトをサポート。

```json
{
  "name": "canvas",
  "arguments": {
    "type": "table",
    "data": {
      "headers": ["Name", "Status", "Score"],
      "rows": [
        ["Module A", "Passed", "98"],
        ["Module B", "Failed", "45"],
        ["Module C", "Passed", "87"]
      ]
    }
  }
}
```

```json
{
  "name": "canvas",
  "arguments": {
    "type": "diagram",
    "content": "graph LR\n  A[Input] --> B[Process]\n  B --> C[Output]"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `type` | `string` | はい | -- | コンテンツタイプ: `"table"`、`"chart"`、`"diagram"`、`"code"` |
| `data` | `object` | 条件付き | -- | テーブルとチャートの構造化データ |
| `content` | `string` | 条件付き | -- | ダイアグラム（Mermaid 構文）とコードブロックのテキストコンテンツ |
| `format` | `string` | いいえ | `"png"` | 出力フォーマット: `"png"`、`"svg"`、`"html"` |
| `output` | `string` | いいえ | 自動生成の一時パス | 出力ファイルパス |

### 使用パターン

#### ビジュアル推論ワークフロー

ビジョン対応 LLM でスクリーンショットを使用して UI 状態を理解:

```
エージェントの思考: Web アプリケーションが正しく表示されるか確認する必要がある。
  1. [browser] action="navigate", url="https://app.example.com/dashboard"
  2. [screenshot] target="screen"
  3. [LLM によるスクリーンショットのビジョン分析]
  4. "ダッシュボードには 3 つのアクティブアラートと低下傾向のメトリクスチャートが表示されています..."
```

#### レポート生成

チャートとテーブルでビジュアルレポートを生成:

```
エージェントの思考: ユーザーがプロジェクトステータスレポートを求めている。
  1. [memory_search] query="project status"
  2. [canvas] type="table", data={プロジェクトステータスデータ}
  3. [canvas] type="chart", data={進捗チャートデータ}
  4. [message_send] media_path="/tmp/status_table.png", caption="Project Status"
  5. [message_send] media_path="/tmp/progress_chart.png", caption="Sprint Progress"
```

#### 音声インタラクション

ハンズフリーシナリオ向けにオーディオレスポンスを提供:

```
エージェントの思考: ユーザーが音声要約を求めている。
  1. [memory_recall] query="today's meetings and tasks"
  2. [tts] text="You have 3 meetings today. The first is at 10 AM with the engineering team..."
  → 音声メッセージが Telegram 経由で配信
```

### セキュリティ

#### ファイルシステムアクセス

画像とスクリーンショットツールはローカルファイルシステムでファイルの読み書きを行います。これらの操作は `file_read` と `file_write` と同じセキュリティポリシーの対象です:

- パス検証により許可されたディレクトリ外のアクセスを防止
- ファイル書き込み操作はセキュリティポリシールールを尊重
- 一時ファイルはデフォルトで `TMPDIR` に書き込み

#### TTS プライバシー

音声メッセージには会話からの機密情報が含まれる可能性があります。以下を考慮:

- TTS コンテンツは TTS プロバイダー（外部の可能性あり）に送信される
- 生成されたオーディオファイルはディスクに一時的に保存される
- 音声メッセージはチャネルを通じて配信され、プラットフォームのプライバシーポリシーの対象

#### キャンバスコンテンツの安全性

canvas ツールはユーザー提供データをレンダリングします。Mermaid 構文のダイアグラムをレンダリングする場合、コンテンツはローカルで処理され外部サービスは関与しません。

#### ポリシーエンジン

メディアツールは個別に制御可能:

```toml
[security.tool_policy.tools]
image = "allow"
image_info = "allow"
screenshot = "supervised"    # スクリーンショットに承認を要求
tts = "allow"
canvas = "allow"
```

### 関連

- [ブラウザツール](#browser) -- スクリーンショットサポート付き Web オートメーション
- [メッセージング](#messaging) -- チャネルを通じたメディアと音声の配信
- [チャネル概要](/ja/prx/channels/) -- チャネルのメディア機能マトリクス
- [ツール概要](/ja/prx/tools/) -- 全ツールとレジストリシステム

---

## MCP 統合 {#mcp}

PRX は、外部 MCP サーバーに接続し、それらのツールをエージェントに公開する Model Context Protocol（MCP）クライアントを実装しています。MCP は LLM アプリケーションが外部ツールプロバイダーとどのように通信するかを標準化するオープンプロトコルで、ファイルシステム、データベース、API など、MCP 互換サーバーの成長するエコシステムとの統合を PRX に可能にします。

`mcp` ツールはフィーチャーゲートされており、`mcp.enabled = true` と少なくとも 1 つのサーバー定義が必要です。PRX は stdio トランスポート（ローカルプロセス通信）と HTTP トランスポート（リモートサーバー通信）の両方をサポートします。MCP サーバーのツールは `tools/list` プロトコルメソッドを介してランタイムで動的に検出され、組み込みツールとの衝突を避けるためにネームスペース化されます。

PRX はワークスペースローカルの `mcp.json` 検出もサポートしており、VS Code や Claude Desktop と同じ形式に従うため、ツール間で MCP サーバー設定を簡単に共有できます。

### 設定

#### config.toml でのサーバー定義

`[mcp.servers]` セクションで MCP サーバーを定義:

```toml
[mcp]
enabled = true

# ── Stdio トランスポート（ローカルプロセス） ──────────────────────────
[mcp.servers.filesystem]
transport = "stdio"
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
enabled = true
startup_timeout_ms = 10000
request_timeout_ms = 30000
tool_name_prefix = "fs"

[mcp.servers.github]
transport = "stdio"
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_xxxxxxxxxxxx" }
tool_name_prefix = "gh"

[mcp.servers.sqlite]
transport = "stdio"
command = "uvx"
args = ["mcp-server-sqlite", "--db-path", "/home/user/data.db"]
tool_name_prefix = "sql"

# ── HTTP トランスポート（リモートサーバー） ───────────────────────────
[mcp.servers.remote-api]
transport = "http"
url = "https://mcp.example.com/sse"
request_timeout_ms = 60000
tool_name_prefix = "api"

[mcp.servers.streamable]
transport = "streamable_http"
url = "http://localhost:8090/mcp"
request_timeout_ms = 30000
```

#### サーバーごとの設定

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | このサーバーの有効/無効化 |
| `transport` | `string` | `"stdio"` | トランスポートタイプ: `"stdio"`、`"http"`、`"streamable_http"` |
| `command` | `string` | -- | stdio トランスポートのコマンド（例: `"npx"`、`"uvx"`、`"node"`） |
| `args` | `string[]` | `[]` | stdio コマンドの引数 |
| `url` | `string` | -- | HTTP トランスポートの URL |
| `env` | `map` | `{}` | stdio プロセスの環境変数 |
| `startup_timeout_ms` | `u64` | `10000` | サーバー起動の最大待ち時間 |
| `request_timeout_ms` | `u64` | `30000` | リクエストごとのタイムアウト |
| `tool_name_prefix` | `string` | `"mcp"` | ツール名のプレフィックス（例: `"fs"` は `"fs_read_file"` となる） |
| `allow_tools` | `string[]` | `[]` | ツール許可リスト（空 = 検出されたすべてのツールを許可） |
| `deny_tools` | `string[]` | `[]` | ツール拒否リスト（許可リストより優先） |

#### ワークスペースローカルの mcp.json

PRX はワークスペースローカルの `mcp.json` ファイルから MCP サーバーを検出します。VS Code や Claude Desktop と同じ形式:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["./my-mcp-server/index.js"],
      "env": { "API_KEY": "..." }
    },
    "python-tools": {
      "command": "python3",
      "args": ["-m", "my_mcp_module"],
      "env": {}
    }
  }
}
```

このファイルをワークスペースのルートディレクトリに配置します。PRX は起動時とツールリフレッシュ時に `mcp.json` をチェックします。

**安全なランチャーホワイトリスト**: `mcp.json` のコマンドは安全なランチャーのホワイトリストに制限されています:

| ランチャー | 言語/プラットフォーム |
|----------|-------------------|
| `npx` | Node.js (npm) |
| `node` | Node.js |
| `python` | Python |
| `python3` | Python 3 |
| `uvx` | Python (uv) |
| `uv` | Python (uv) |
| `deno` | Deno |
| `bun` | Bun |
| `docker` | Docker |
| `cargo` | Rust |
| `go` | Go |
| `ruby` | Ruby |
| `php` | PHP |
| `dotnet` | .NET |
| `java` | Java |

このホワイトリストにないコマンドは、`mcp.json` ファイルによる任意のコマンド実行を防ぐために拒否されます。

### 使用方法

#### 動的ツール検出

MCP ツールは MCP クライアントがサーバーに接続すると自動的に検出されます。エージェントはそれらをツールレジストリの通常のツールとして認識します:

```
利用可能な MCP ツール:
  fs_read_file          - ファイルの内容を読み取る
  fs_write_file         - ファイルにコンテンツを書き込む
  fs_list_directory     - ディレクトリの内容をリスト
  gh_create_issue       - GitHub Issue を作成
  gh_search_code        - GitHub でコードを検索
  sql_query             - SQL クエリを実行
  sql_list_tables       - データベーステーブルをリスト
```

#### ツールネームスペーシング

各 MCP サーバーのツールは名前の衝突を避けるために設定された `tool_name_prefix` でプレフィックス付与されます:

- サーバー `filesystem`（プレフィックス `"fs"`）は `fs_read_file`、`fs_write_file` などを公開
- サーバー `github`（プレフィックス `"gh"`）は `gh_create_issue`、`gh_search_code` などを公開
- サーバー `sqlite`（プレフィックス `"sql"`）は `sql_query`、`sql_list_tables` などを公開

2 つのサーバーが同じベース名のツールを公開する場合、プレフィックスがそれらを区別します。

#### ツールリフレッシュ

`mcp` ツールは各エージェントターン前にツールを再検出する `refresh()` フックをサポートします。これは以下を意味します:

- MCP サーバーに追加された新しいツールが PRX を再起動せずに利用可能になる
- 削除されたツールは LLM に提供されなくなる
- ツールスキーマの変更が即座に反映される

#### エージェント呼び出し

エージェントは組み込みツールと同じ方法で MCP ツールを呼び出します:

```json
{
  "name": "gh_create_issue",
  "arguments": {
    "owner": "prx",
    "repo": "prx",
    "title": "Add support for MCP resource subscriptions",
    "body": "PRX should support MCP resource change notifications..."
  }
}
```

PRX はこの呼び出しを適切な MCP サーバーにルーティングし、設定されたトランスポートでリクエストを送信し、結果を LLM に返します。

### トランスポートの詳細

#### Stdio トランスポート

stdio トランスポートは MCP サーバーを子プロセスとして起動し、JSON-RPC を使用して stdin/stdout で通信:

```
PRX プロセス
    │
    ├── stdin  ──→ MCP サーバープロセス
    └── stdout ←── MCP サーバープロセス
```

- サーバーは初回使用時（遅延初期化）またはデーモン起動時に開始
- プロセスライフサイクルは PRX が管理（クラッシュ時の自動再起動）
- サーバーの stderr 出力は診断用にキャプチャ

#### HTTP トランスポート

HTTP トランスポートは HTTP 経由でリモート MCP サーバーに接続:

```
PRX  ──HTTP/SSE──→  リモート MCP サーバー
```

- ストリーミングレスポンス用に Server-Sent Events（SSE）をサポート
- 接続は最初のツール呼び出し時に確立
- ヘッダーによる認証をサポート（サーバーごとに設定可能）

#### Streamable HTTP トランスポート

streamable HTTP トランスポートはより新しい MCP streamable HTTP プロトコルを使用:

```
PRX  ──HTTP POST──→  MCP サーバー（streamable）
     ←──ストリーミング──
```

このトランスポートは双方向通信で SSE より効率的で、新しい MCP サーバー実装に推奨されるトランスポートです。

### パラメーター

MCP ツール自体には固定パラメーターがありません。各 MCP サーバーは `tools/list` プロトコルメソッドで検出される独自のパラメータースキーマを持つ独自のツールを公開します。パラメーターは個々の MCP サーバー実装によって定義されます。

MCP メタツール（管理用）は以下をサポート:

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `action` | `string` | いいえ | -- | 管理アクション: `"status"`、`"refresh"`、`"servers"` |

### セキュリティ

#### 環境変数サニタイズ

PRX はインジェクション攻撃を防ぐために MCP サーバープロセスから危険な環境変数を自動的に除去します:

| 除去される変数 | リスク |
|------------------|------|
| `LD_PRELOAD` | ライブラリインジェクション（Linux） |
| `DYLD_INSERT_LIBRARIES` | ライブラリインジェクション（macOS） |
| `NODE_OPTIONS` | Node.js ランタイム操作 |
| `PYTHONPATH` | Python モジュールパスハイジャック |
| `PYTHONSTARTUP` | Python 起動スクリプトインジェクション |
| `RUBYOPT` | Ruby ランタイムオプションインジェクション |
| `PERL5OPT` | Perl ランタイムオプションインジェクション |

明示的に設定された `env` 変数と安全なシステム変数のみが子プロセスに渡されます。

#### mcp.json のコマンドホワイトリスト

`mcp.json` ファイル形式は便利ですが潜在的に危険です。PRX はコマンドを既知の安全なランチャーのホワイトリストに制限することでこれを軽減します。これにより、悪意のある `mcp.json` が任意のバイナリを実行することを防ぎます。

#### ツール許可/拒否リスト

サーバーごとのツールフィルタリングで、エージェントに公開されるツールを制御:

```toml
[mcp.servers.filesystem]
# これらのツールのみ公開
allow_tools = ["read_file", "list_directory"]
# 検出されてもこれらのツールをブロック
deny_tools = ["write_file", "delete_file"]
```

拒否リストは許可リストより優先されます。これにより、デフォルトですべてのツールを許可しながら危険なものを明示的にブロックする多層防御アプローチが可能になります。

#### ネットワーク分離

stdio トランスポートサーバーの場合、サーバープロセスはサンドボックス設定を継承します。サンドボックスがネットワークアクセスをブロックする場合、MCP サーバーもネットワークリクエストを行えません。

HTTP トランスポートサーバーの場合、リモートサーバーのセキュリティは PRX の制御外です。HTTP トランスポート URL が信頼できるサーバーのみを指すようにしてください。

#### ポリシーエンジン

MCP ツールはセキュリティポリシーエンジンの管理下にあります:

```toml
[security.tool_policy.tools]
mcp = "allow"           # すべての MCP ツールをグローバルに許可
fs_write_file = "deny"  # プレフィックス付き名前で特定の MCP ツールをブロック
```

#### 監査ログ

すべての MCP ツール呼び出しが監査ログに記録されます:

- サーバー名とツール名
- 引数（機密値はリダクト）
- レスポンスステータス
- 実行時間

### 関連

- [設定リファレンス](/ja/prx/config/reference) -- `[mcp]` と `[mcp.servers]` 設定
- [ツール概要](/ja/prx/tools/) -- 組み込みツールと MCP 統合の概要
- [セキュリティサンドボックス](/ja/prx/security/#sandbox) -- MCP サーバープロセスのサンドボックス
- [シークレット管理](/ja/prx/security/#secrets) -- MCP サーバー資格情報の暗号化ストレージ
- [シェル実行](/ja/prx/tools/#shell) -- シェルコマンドでツールを実行する代替

---

## Skillforge {#skillforge}

Skillforge は、外部ソースからの新しいスキル（ツール）の検出、評価、統合のための PRX の自動パイプラインです。すべてのツールを手動で設定する代わりに、Skillforge は GitHub リポジトリや Clawhub レジストリをスカウトし、検出されたスキルがエージェントのニーズに適合するかどうかを評価し、統合マニフェストを生成します -- すべて人間の介入なしに。

### 概要

Skillforge パイプラインは 3 つのステージで構成:

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│   スカウト    │────▶│   評価       │────▶│  統合        │
│              │     │              │     │              │
│ GitHub、     │     │ フィットネス  │     │ マニフェスト  │
│ Clawhub     │     │ スコアリング、│     │ 生成、       │
│ からスキルを  │     │ セキュリティ  │     │ 設定注入     │
│ 検出         │     │ レビュー     │     │              │
└─────────────┘     └──────────────┘     └──────────────┘
```

| ステージ | トレイト | 責任 |
|-------|-------|----------------|
| **スカウト** | `Scout` | 設定されたソースから候補スキルを検出 |
| **評価** | `Evaluator` | 各候補をフィットネス、セキュリティ、互換性でスコアリング |
| **統合** | `Integrator` | マニフェストを生成し、ツールレジストリにスキルを登録 |

### アーキテクチャ

Skillforge は 3 つのコア非同期トレイト上に構築されています: `Scout`（`SearchCriteria` に一致する候補を検出）、`Evaluator`（候補をフィットネスとセキュリティでスコアリング）、`Integrator`（マニフェストを生成しスキルを登録）。各トレイトには複数の実装が可能で、パイプラインオーケストレーターはそれらを順番に実行し、各ステージで候補をフィルタリングします。

### 設定

```toml
[skillforge]
enabled = true

# 自動検出: 定期的に新しいスキルをスカウト。
auto_discover = false
discover_interval_hours = 24

# スキルを統合するための最小評価スコア（0.0-1.0）。
min_fitness_score = 0.7

# 検出されたスキルを統合する前に手動承認を要求。
require_approval = true

# 検出実行あたりの評価候補の最大数。
max_candidates = 20
```

#### スカウトソース

Skillforge がスキルを探す場所を設定:

```toml
[skillforge.sources.github]
enabled = true

# 検索する GitHub リポジトリ。
# 組織/ユーザーパターンとトピックベースの検出をサポート。
search_topics = ["prx-skill", "mcp-server", "ai-tool"]
search_orgs = ["prx", "modelcontextprotocol"]

# GitHub API 呼び出しのレート制限。
max_requests_per_hour = 30

# 高レート制限のための GitHub トークン（オプション）。
# token = "${GITHUB_TOKEN}"

[skillforge.sources.clawhub]
enabled = true

# Clawhub レジストリエンドポイント。
registry_url = "https://registry.clawhub.dev"

# 検索するカテゴリ。
categories = ["tools", "integrations", "automation"]
```

### スカウトステージ

スカウトは設定されたソースから候補スキルを検出します。各ソースは `Scout` トレイトを異なる方法で実装:

#### GitHub スカウト

設定されたトピック、組織、検索クエリに一致する GitHub リポジトリを検索します。一致する各リポジトリについて、スカウトは以下を抽出:

- リポジトリメタデータ（名前、説明、スター数、最終更新日）
- README コンテンツ（機能分析用）
- マニフェストファイル（`prx-skill.toml`、`mcp.json`、`package.json`）
- ライセンス情報

#### Clawhub スカウト

Clawhub レジストリ API に公開済みスキルをクエリ。Clawhub は以下を含む構造化メタデータを提供:

- スキル名、バージョン、説明
- 入出力スキーマ
- 依存関係の要件
- 互換性タグ（PRX バージョン、OS、ランタイム）

#### 検索条件

```rust
pub struct SearchCriteria {
    /// 目的の機能を説明するキーワード。
    pub keywords: Vec<String>,

    /// 必要なランタイム: "native"、"docker"、"wasm"、または "any"。
    pub runtime: String,

    /// 最小リポジトリスター数（GitHub のみ）。
    pub min_stars: u32,

    /// 最終コミットからの最大経過日数。
    pub max_age_days: u32,

    /// 必要なライセンスタイプ（例: "MIT"、"Apache-2.0"）。
    pub licenses: Vec<String>,
}
```

### 評価ステージ

各候補は Evaluator を通過し、フィットネススコアとセキュリティ評価が生成されます:

#### 評価基準

| 基準 | 重み | 説明 |
|-----------|--------|-------------|
| **関連性** | 30% | スキルが検索条件にどれだけ一致するか |
| **品質** | 25% | コード品質のシグナル: テスト、CI、ドキュメント |
| **セキュリティ** | 25% | ライセンス互換性、依存関係の脆弱性監査、安全でないパターンなし |
| **メンテナンス** | 10% | 最近のコミット、アクティブなメンテナー、Issue の応答時間 |
| **互換性** | 10% | PRX バージョン互換性、ランタイム要件の充足 |

#### セキュリティチェック

Evaluator は自動セキュリティ分析を実行: ライセンス互換性スキャン、依存関係の脆弱性監査、危険なコードパターン検出（ネットワーク呼び出し、ファイルシステムアクセス、eval）、サンドボックス互換性の検証。

`Evaluation` 構造体には全体的な `fitness_score`（0.0-1.0）、基準ごとのスコア、`security_status`（`safe`/`caution`/`blocked`）、人間可読な要約、懸念事項リストが含まれます。

### 統合ステージ

評価しきい値を通過したスキルは統合ステージに入ります:

#### マニフェスト生成

Integrator はスキルのインストールと登録方法を記述する `Manifest` を生成:

```toml
# 生成されたマニフェスト: ~/.local/share/prx/skills/web-scraper/manifest.toml
[skill]
name = "web-scraper"
version = "1.2.0"
source = "github:example/web-scraper"
runtime = "docker"
fitness_score = 0.85
integrated_at = "2026-03-21T10:30:00Z"

[skill.tool]
name = "web_scrape"
description = "Scrape and extract structured data from web pages."

[skill.tool.parameters]
url = { type = "string", required = true, description = "URL to scrape" }
selector = { type = "string", required = false, description = "CSS selector" }
format = { type = "string", required = false, default = "text", description = "Output format" }

[skill.runtime]
image = "example/web-scraper:1.2.0"
network = "restricted"
timeout_secs = 30
```

#### 登録

マニフェストが生成されると、スキルは PRX ツールレジストリに登録されます。`require_approval = true` の場合、マニフェストはレビュー用にステージングされます:

```bash
# 保留中のスキル統合をリスト
prx skillforge pending

# 保留中のスキルをレビュー
prx skillforge review web-scraper

# 統合を承認
prx skillforge approve web-scraper

# 統合を拒否
prx skillforge reject web-scraper --reason "Security concerns"
```

### CLI コマンド

```bash
# 検出実行を手動トリガー
prx skillforge discover

# 特定のキーワードで検出
prx skillforge discover --keywords "web scraping" "data extraction"

# 特定のリポジトリを評価
prx skillforge evaluate github:example/web-scraper

# すべての統合済みスキルをリスト
prx skillforge list

# スキルの詳細を表示
prx skillforge info web-scraper

# 統合済みスキルを削除
prx skillforge remove web-scraper

# すべての統合済みスキルを再評価（更新、セキュリティ問題のチェック）
prx skillforge audit
```

### 自己進化との統合

Skillforge は PRX の[自己進化パイプライン](/ja/prx/self-evolution/pipeline)と統合しています。エージェントが機能のギャップを特定すると、自動的に検出実行をトリガーし -- 一致するスキルのスカウト、評価、（承認された場合の）統合を次のターンのために行います。

### セキュリティに関する注意

- **承認ゲート** -- 本番環境では常に `require_approval = true` を設定。信頼されていないコードの自動統合はセキュリティリスク。
- **サンドボックス強制** -- 統合されたスキルは組み込みツールと同じサンドボックス制約内で実行。サンドボックスバックエンドの設定が必要。
- **ソースの信頼** -- 信頼するスカウトソースのみを有効化。パブリック GitHub 検索は悪意のあるリポジトリを返す可能性がある。
- **マニフェストレビュー** -- 承認前に生成されたマニフェストをレビュー。`runtime`、`network`、`timeout_secs` 設定を確認。
- **監査証跡** -- すべての Skillforge 操作はコンプライアンスレビュー用にアクティビティログに記録。

### 関連ページ

- [ツール概要](/ja/prx/tools/)
- [自己進化パイプライン](/ja/prx/self-evolution/pipeline)
- [セキュリティポリシーエンジン](/ja/prx/security/policy-engine)
- [ランタイムバックエンド](/ja/prx/agent/runtime#runtime-backends)
- [MCP 統合](#mcp)

---

## フック {#hooks}

PRX フックは、エージェント実行中のライフサイクルイベントに反応するイベント駆動拡張システムを提供します。エージェントループのすべての重要な瞬間 -- ターンの開始、LLM の呼び出し、ツールの呼び出し、エラーの発生 -- がフックイベントを発行します。`hooks.json` 設定ファイル、WASM プラグインマニフェスト、または HTTP API を通じてこれらのイベントにアクションをアタッチします。

フックは設計上**ファイア・アンド・フォーゲット**です。エージェントループをブロックしたり、実行フローを変更したり、会話にデータを注入したりすることはありません。これにより、コアエージェントパイプラインにレイテンシやフェイルモードを導入することなく、監査ログ、メトリクス収集、外部通知、副作用の自動化に最適です。

3 つのフック実行バックエンドがあります:

- **シェルフック** -- イベントペイロードを環境変数、一時ファイル、または stdin で渡して外部コマンドを実行。`hooks.json` で設定。
- **WASM プラグインフック** -- WASM プラグインがエクスポートする `on-event` 関数を呼び出し。プラグインの `plugin.toml` マニフェストで宣言。
- **イベントバスフック** -- 内部イベントバスのトピック `prx.lifecycle.<event>` にパブリッシュ。常にアクティブ; 設定不要。

### フックイベント

PRX は 8 つのライフサイクルイベントを発行します。各イベントはコンテキスト固有のフィールドを持つ JSON ペイロードを運びます。

| イベント | 発行タイミング | ペイロードフィールド |
|-------|-------------|----------------|
| `agent_start` | エージェントループが新しいターンを開始 | `agent` (string), `session` (string) |
| `agent_end` | エージェントループがターンを完了 | `success` (bool), `messages_count` (number) |
| `llm_request` | LLM プロバイダーにリクエストを送信する前 | `provider` (string), `model` (string), `messages_count` (number) |
| `llm_response` | LLM レスポンスを受信した後 | `provider` (string), `model` (string), `duration_ms` (number), `success` (bool) |
| `tool_call_start` | ツールが実行を開始する前 | `tool` (string), `arguments` (object) |
| `tool_call` | ツールが実行を完了した後 | `tool` (string), `success` (bool), `output` (string) |
| `turn_complete` | フルターン完了（すべてのツールが解決） | _(空のオブジェクト)_ |
| `error` | 実行中の任意のエラー | `component` (string), `message` (string) |

#### ペイロードスキーマ

すべてのペイロードは JSON オブジェクトです。トップレベル構造がイベント固有のフィールドをラップします:

```json
{
  "event": "llm_response",
  "timestamp": "2026-03-21T08:15:30.123Z",
  "session_id": "sess_abc123",
  "payload": {
    "provider": "openai",
    "model": "gpt-4o",
    "duration_ms": 1842,
    "success": true
  }
}
```

`event`、`timestamp`、`session_id` フィールドはすべてのフックイベントに存在します。`payload` オブジェクトは上表に記載のとおりイベントタイプによって異なります。

### 設定

シェルフックはワークスペースディレクトリ（`config.toml` と同じディレクトリ）に配置する `hooks.json` ファイルで設定されます。PRX はこのファイルの変更を監視し、再起動なしで設定を**ホットリロード**します。

#### 基本構造

```json
{
  "hooks": {
    "<event_name>": [
      {
        "command": "/path/to/script",
        "args": ["--flag", "value"],
        "env": {
          "CUSTOM_VAR": "value"
        },
        "cwd": "/working/directory",
        "timeout_ms": 5000,
        "stdin_json": true
      }
    ]
  }
}
```

各イベント名はフックアクションの配列にマップされます。同じイベントに複数のアクションをアタッチ可能で、それらは並行して独立に実行されます。

#### 完全な例

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/usr/local/bin/notify",
        "args": ["--channel", "ops", "--title", "Agent Started"],
        "timeout_ms": 3000
      }
    ],
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/log_latency.py"],
        "stdin_json": true,
        "timeout_ms": 2000
      }
    ],
    "tool_call": [
      {
        "command": "/opt/hooks/audit_tool_usage.sh",
        "env": {
          "LOG_DIR": "/var/log/prx/audit"
        },
        "timeout_ms": 5000
      }
    ],
    "error": [
      {
        "command": "curl",
        "args": [
          "-X", "POST",
          "-H", "Content-Type: application/json",
          "-d", "@-",
          "https://hooks.slack.com/services/T00/B00/xxxxx"
        ],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

### フックアクションフィールド

各フックアクションオブジェクトは以下のフィールドをサポート:

| フィールド | 型 | 必須 | デフォルト | 説明 |
|-------|------|----------|---------|-------------|
| `command` | string | はい | -- | 実行可能ファイルの絶対パスまたはサニタイズされた PATH で見つかるコマンド名 |
| `args` | string[] | いいえ | `[]` | コマンドに渡される引数 |
| `env` | object | いいえ | `{}` | サニタイズされた実行環境にマージされる追加環境変数 |
| `cwd` | string | いいえ | ワークスペースディレクトリ | 起動されるプロセスの作業ディレクトリ |
| `timeout_ms` | number | いいえ | `30000` | 最大実行時間（ミリ秒）。この制限を超えるとプロセスは強制終了（SIGKILL） |
| `stdin_json` | bool | いいえ | `false` | `true` の場合、完全なイベントペイロード JSON が stdin 経由でプロセスにパイプされる |

#### `command` に関する注意

`command` フィールドは実行前にセキュリティ検証を受けます。シェルメタ文字（`;`、`|`、`&`、`` ` ``、`$()`）を含んではなりません -- シェルインジェクションを防ぐために拒否されます。シェル機能が必要な場合は、スクリプトファイルにラップして `command` でそのスクリプトを指定してください。

相対パスはワークスペースディレクトリに対して解決されます。ただし、予測可能性のために絶対パスの使用を推奨します。

### ペイロードの配信

フックアクションは 3 つのチャネルから同時にイベントペイロードを受け取ります。この冗長性により、あらゆる言語のスクリプトが最も便利な方法でデータにアクセスできます。

#### 1. 環境変数（`ZERO_HOOK_PAYLOAD`）

ペイロード JSON 文字列が `ZERO_HOOK_PAYLOAD` 環境変数として設定されます。シェルスクリプトにとって最もシンプルなアクセス方法です:

```bash
#!/bin/bash
# 環境変数からペイロードを読み取り
echo "$ZERO_HOOK_PAYLOAD" | jq '.payload.tool'
```

**サイズ制限**: 8 KB。シリアライズされたペイロードが 8 KB を超える場合、環境変数は**設定されず**、ペイロードは一時ファイルと stdin チャネルのみで利用可能です。

#### 2. 一時ファイル（`ZERO_HOOK_PAYLOAD_FILE`）

ペイロードは一時ファイルに書き込まれ、ファイルパスが `ZERO_HOOK_PAYLOAD_FILE` 環境変数に設定されます。一時ファイルはフックプロセスの終了後に自動削除されます。

```python
import os, json

payload_file = os.environ["ZERO_HOOK_PAYLOAD_FILE"]
with open(payload_file) as f:
    data = json.load(f)
print(f"Tool: {data['payload']['tool']}, Success: {data['payload']['success']}")
```

このチャネルにはサイズ制限がなく、大きくなる可能性のあるペイロード（例: 詳細な出力を持つ `tool_call`）に推奨される方法です。

#### 3. 標準入力（stdin）

フックアクションで `stdin_json` が `true` に設定されている場合、ペイロード JSON が stdin 経由でプロセスにパイプされます。`curl -d @-` や `jq` など、ネイティブに stdin から読み取るコマンドに便利です。

```bash
#!/bin/bash
# stdin から読み取り（フック設定で stdin_json: true が必要）
read -r payload
echo "$payload" | jq -r '.payload.message'
```

### 環境変数

すべてのフックプロセスは `ZERO_HOOK_PAYLOAD` と `ZERO_HOOK_PAYLOAD_FILE` に加えて以下の環境変数を受け取ります:

| 変数 | 説明 | 例 |
|----------|-------------|---------|
| `ZERO_HOOK_EVENT` | このフックをトリガーしたイベント名 | `tool_call` |
| `ZERO_HOOK_SESSION` | 現在のセッション識別子 | `sess_abc123` |
| `ZERO_HOOK_TIMESTAMP` | イベントの ISO 8601 タイムスタンプ | `2026-03-21T08:15:30.123Z` |
| `ZERO_HOOK_PAYLOAD` | JSON 文字列としてのフルペイロード（>8 KB の場合は省略） | `{"event":"tool_call",...}` |
| `ZERO_HOOK_PAYLOAD_FILE` | ペイロードを含む一時ファイルのパス | `/tmp/prx-hook-a1b2c3.json` |

実行環境はフックプロセス開始前に**サニタイズ**されます。機密性の高い危険な環境変数は除去され（下記[セキュリティ](#セキュリティ)を参照）、上記の変数とフックアクションからの `env` オーバーライドのみが利用可能です。

### WASM プラグインフック

WASM プラグインは PRX WIT（WebAssembly Interface Types）インターフェースで定義された `on-event` 関数をエクスポートすることでフックイベントをサブスクライブできます。

#### WIT インターフェース

```wit
interface hooks {
    /// サブスクライブされたイベントが発火したときに呼ばれる。
    /// 成功時は Ok(())、失敗時は Err(message) を返す。
    on-event: func(event: string, payload-json: string) -> result<_, string>;
}
```

`event` パラメーターはイベント名（例: `"tool_call"`）、`payload-json` はシェルフックが受け取るものと同一の JSON 文字列としてシリアライズされたフルペイロードです。

#### イベントサブスクリプションパターン

プラグインはパターンマッチングを使用して受け取りたいイベントを `plugin.toml` マニフェストで宣言:

| パターン | マッチ | 例 |
|---------|---------|---------|
| 完全一致 | 単一の特定イベント | `"tool_call"` |
| ワイルドカードサフィックス | プレフィックスに一致するすべてのイベント | `"prx.lifecycle.*"` |
| ユニバーサル | すべてのイベント | `"*"` |

#### プラグインマニフェストの例

```toml
[plugin]
name = "audit-logger"
version = "0.1.0"
description = "Logs all lifecycle events to an audit trail"

[[capabilities]]
type = "hook"
events = ["agent_start", "agent_end", "error"]

[[capabilities]]
type = "hook"
events = ["prx.lifecycle.*"]
```

単一のプラグインが異なるイベントパターンを持つ複数の `[[capabilities]]` ブロックを宣言できます。マッチしたすべてのイベントの和集合がプラグインが受け取るイベントを決定します。

#### 実行モデル

WASM プラグインフックは他のプラグイン関数と同じリソース制限を持つ WASM サンドボックス内で実行されます。以下の対象:

- **メモリ制限**: プラグインのリソース設定で定義（デフォルト 64 MB）
- **実行タイムアウト**: シェルフックの `timeout_ms` と同じ（デフォルト 30 秒）
- **ファイルシステムアクセスなし**: WASI 機能で明示的に付与されない限り
- **ネットワークアクセスなし**: 機能フラグで明示的に付与されない限り

WASM フックが `Err(message)` を返した場合、エラーはログに記録されますがエージェントループには影響しません。フックは常にファイア・アンド・フォーゲットです。

### イベントバス統合

すべてのフックイベントは自動的に内部イベントバスのトピック `prx.lifecycle.<event>` にパブリッシュされます。これはシェルまたは WASM フックが設定されているかどうかに関係なく発生します。

#### トピック形式

```
prx.lifecycle.agent_start
prx.lifecycle.agent_end
prx.lifecycle.llm_request
prx.lifecycle.llm_response
prx.lifecycle.tool_call_start
prx.lifecycle.tool_call
prx.lifecycle.turn_complete
prx.lifecycle.error
```

#### サブスクリプションタイプ

内部コンポーネントとプラグインは 3 つのパターンを使用してイベントバストピックをサブスクライブ可能:

- **完全一致**: `prx.lifecycle.tool_call` -- `tool_call` イベントのみ受信
- **ワイルドカード**: `prx.lifecycle.*` -- すべてのライフサイクルイベントを受信
- **階層的**: `prx.*` -- すべての PRX ドメインイベント（ライフサイクル、メトリクスなど）を受信

#### ペイロード制限

| 制約 | 値 |
|------------|-------|
| 最大ペイロードサイズ | 64 KB |
| 最大再帰深度 | 8 レベル |
| ディスパッチモデル | ファイア・アンド・フォーゲット（非同期） |
| 配信保証 | 最大 1 回 |

フックイベントが別のフックイベントをトリガーする場合（例: フックスクリプトがツールを呼び出して `tool_call` を発行）、再帰カウンターがインクリメントされます。8 レベルの深さで、以降のイベント発行は無限ループを防ぐためにサイレントにドロップされます。

### HTTP API

フックは HTTP API を通じてプログラマティックに管理できます。すべてのエンドポイントは認証が必要で、JSON レスポンスを返します。

#### すべてのフックをリスト

```
GET /api/hooks
```

レスポンス:

```json
{
  "hooks": [
    {
      "id": "hook_01",
      "event": "error",
      "action": {
        "command": "/opt/hooks/notify_error.sh",
        "args": [],
        "timeout_ms": 5000,
        "stdin_json": false
      },
      "enabled": true,
      "created_at": "2026-03-20T10:00:00Z",
      "updated_at": "2026-03-20T10:00:00Z"
    }
  ]
}
```

#### フックを作成

```
POST /api/hooks
Content-Type: application/json

{
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency.py"],
    "stdin_json": true,
    "timeout_ms": 3000
  },
  "enabled": true
}
```

レスポンス（201 Created）:

```json
{
  "id": "hook_02",
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency.py"],
    "stdin_json": true,
    "timeout_ms": 3000
  },
  "enabled": true,
  "created_at": "2026-03-21T08:00:00Z",
  "updated_at": "2026-03-21T08:00:00Z"
}
```

#### フックを更新

```
PUT /api/hooks/hook_02
Content-Type: application/json

{
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency_v2.py"],
    "stdin_json": true,
    "timeout_ms": 5000
  },
  "enabled": true
}
```

レスポンス（200 OK）: 更新されたフックオブジェクトを返す。

#### フックを削除

```
DELETE /api/hooks/hook_02
```

レスポンス（204 No Content）: 成功時は空ボディ。

#### フックの切り替え

```
PATCH /api/hooks/hook_01/toggle
```

レスポンス（200 OK）:

```json
{
  "id": "hook_01",
  "enabled": false
}
```

このエンドポイントは `enabled` 状態を切り替えます。無効化されたフックは設定に残りますが、イベント発火時に実行されません。

### セキュリティ

フックの実行には、権限昇格、データ流出、サービス拒否を防ぐためのいくつかのセキュリティ対策が適用されます。

#### ブロックされる環境変数

以下の環境変数はフック実行環境から除去され、フックアクションの `env` フィールドでオーバーライドできません:

| 変数 | 理由 |
|----------|--------|
| `LD_PRELOAD` | ライブラリインジェクション攻撃ベクトル |
| `LD_LIBRARY_PATH` | ライブラリ検索パス操作 |
| `DYLD_INSERT_LIBRARIES` | macOS ライブラリインジェクション |
| `DYLD_LIBRARY_PATH` | macOS ライブラリパス操作 |
| `PATH` | PATH ハイジャックを防止; 最小限の安全な PATH が提供される |
| `HOME` | ホームディレクトリのスプーフィングを防止 |

#### 入力検証

- **ヌルバイト拒否**: `command`、`args`、`env` キー、`env` 値にヌルバイト（`\0`）が含まれる場合は拒否。OS レベルで文字列を切り詰めるヌルバイトインジェクション攻撃を防止。
- **シェルメタ文字拒否**: `command` フィールドに `;`、`|`、`&`、`` ` ``、`$(`、その他のシェルメタ文字を含んではならない。コマンドが誤ってシェル経由で渡された場合でもシェルインジェクションを防止。
- **パストラバーサル**: `cwd` フィールドは `..` コンポーネントでワークスペースディレクトリから脱出しないことを検証。

#### タイムアウト強制

すべてのフックプロセスは設定された `timeout_ms`（デフォルト 30 秒）の対象です。プロセスがこの制限を超えた場合:

1. `SIGTERM` がプロセスに送信
2. 5 秒の猶予期間後に `SIGKILL` を送信
3. フックは内部メトリクスでタイムアウトとしてマーク
4. エージェントループは**影響を受けない**

#### リソース分離

フックプロセスは、サンドボックスバックエンドがアクティブな場合、シェルツール実行と同じ cgroup およびネームスペース制限を継承します。Docker サンドボックスモードでは、フックはデフォルトでネットワークアクセスのない別のコンテナで実行されます。

### 例

#### 監査ログフック

コンプライアンス監査のためにすべてのツール呼び出しをファイルに記録:

```json
{
  "hooks": {
    "tool_call": [
      {
        "command": "/opt/hooks/audit_log.sh",
        "env": {
          "AUDIT_LOG": "/var/log/prx/tool_audit.jsonl"
        },
        "timeout_ms": 2000
      }
    ]
  }
}
```

`/opt/hooks/audit_log.sh`:

```bash
#!/bin/bash
echo "$ZERO_HOOK_PAYLOAD" >> "$AUDIT_LOG"
```

#### エラー通知フック

エラーイベントを Slack チャネルに送信:

```json
{
  "hooks": {
    "error": [
      {
        "command": "curl",
        "args": [
          "-s", "-X", "POST",
          "-H", "Content-Type: application/json",
          "-d", "@-",
          "https://hooks.slack.com/services/T00/B00/xxxxx"
        ],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

#### LLM レイテンシメトリクスフック

監視ダッシュボード用に LLM レスポンス時間を追跡:

```json
{
  "hooks": {
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/metrics.py"],
        "stdin_json": true,
        "timeout_ms": 3000
      }
    ]
  }
}
```

`/opt/hooks/metrics.py`:

```python
import sys, json

data = json.load(sys.stdin)
payload = data["payload"]
provider = payload["provider"]
model = payload["model"]
duration = payload["duration_ms"]
success = payload["success"]

# StatsD、Prometheus pushgateway、その他のメトリクスバックエンドにプッシュ
print(f"prx.llm.duration,provider={provider},model={model} {duration}")
print(f"prx.llm.success,provider={provider},model={model} {1 if success else 0}")
```

#### セッションライフサイクル追跡

利用分析のためにエージェントセッションの開始と終了を追跡:

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/opt/hooks/session_tracker.sh",
        "args": ["start"],
        "timeout_ms": 2000
      }
    ],
    "agent_end": [
      {
        "command": "/opt/hooks/session_tracker.sh",
        "args": ["end"],
        "timeout_ms": 2000
      }
    ]
  }
}
```

### 関連

- [シェル実行](/ja/prx/tools/#shell) -- フックがよくラップするシェルツール
- [MCP 統合](#mcp) -- `tool_call` イベントを発行する外部ツールプロトコル
- [プラグイン](/ja/prx/plugins/) -- フック機能を含む WASM プラグインシステム
- [可観測性](/ja/prx/observability/) -- フックを補完するメトリクスとトレーシング
- [セキュリティ](/ja/prx/security/) -- フック実行を管理するサンドボックスとポリシーエンジン
