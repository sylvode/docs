---
title: ツール概要
description: PRX は 12 カテゴリに整理された 46 以上の組み込みツールを提供します。ツールはエージェントがエージェンティックループ中に OS、ネットワーク、メモリ、外部サービスと対話するために呼び出せる機能です。
---
# ツール概要

ツールは PRX エージェントが推論ループ中に呼び出せる機能です。LLM がアクションの実行が必要だと判断した場合 -- コマンドの実行、ファイルの読み取り、Web 検索、メモリの保存 -- 構造化された JSON 引数でツールを名前で呼び出します。PRX はツールを実行し、セキュリティポリシーを適用し、次の推論ステップのために結果を LLM に返します。

PRX には基本的なファイル I/O からブラウザ自動化、マルチエージェント委任、MCP プロトコル統合まで、12 カテゴリにわたる **46 以上の組み込みツール**が同梱されています。

## ツールアーキテクチャ

すべてのツールは `Tool` トレイトを実装します:

```rust
#[async_trait]
pub trait Tool: Send + Sync {
    fn name(&self) -> &str;
    fn description(&self) -> &str;
    fn parameters_schema(&self) -> serde_json::Value;
    async fn execute(&self, args: serde_json::Value) -> Result<ToolResult>;
}
```

各ツールはパラメータの JSON Schema を提供し、関数定義として LLM に送信されます。LLM は構造化された呼び出しを生成し、PRX は実行前に引数をスキーマに対して検証します。

## ツールレジストリ: `default_tools()` vs `all_tools()`

PRX は 2 層のレジストリシステムを使用します:

### `default_tools()` -- 最小コア（3 ツール）

軽量または制限されたエージェント用の最小ツールセット。常に利用可能で、追加設定不要:

| ツール | 説明 |
|------|-------------|
| `shell` | サンドボックス分離付きシェルコマンド実行 |
| `file_read` | ファイルの内容を読み取り（ACL 対応） |
| `file_write` | ファイルの内容を書き込み |

### `all_tools()` -- フルレジストリ（46 以上のツール）

設定に基づいて組み立てられる完全なツールセット。有効化されている機能に応じてツールが条件的に登録されます:

- **常に登録**: コアツール、メモリ、cron、スケジューリング、git、ビジョン、ノード、pushover、canvas、プロキシ設定、スキーマ
- **条件付き登録**: ブラウザ（`browser.enabled` 必要）、HTTP リクエスト（`http_request.enabled` 必要）、Web 検索（`web_search.enabled` 必要）、Web フェッチ（`web_search.fetch_enabled` + `browser.allowed_domains` 必要）、MCP（`mcp.enabled` 必要）、Composio（API キー必要）、delegate/agents_list（エージェント定義必要）

## カテゴリリファレンス

### コア（3 ツール）-- 常に利用可能

`default_tools()` と `all_tools()` の両方に含まれる基盤ツール。

| ツール | 説明 |
|------|-------------|
| `shell` | 設定可能なサンドボックス分離（Landlock/Firejail/Bubblewrap/Docker）でシェルコマンドを実行。60 秒タイムアウト、1MB 出力制限、サニタイズされた環境。 |
| `file_read` | パス検証付きでファイルの内容を読み取り。メモリ ACL が有効な場合、アクセス制御を適用するためメモリ Markdown ファイルへのアクセスをブロック。 |
| `file_write` | ファイルにコンテンツを書き込み。セキュリティポリシーチェックの対象。 |

### メモリ（5 ツール）

エージェントの永続知識の保存、取得、管理のための長期メモリ操作。

| ツール | 説明 |
|------|-------------|
| `memory_store` | ファクト、好み、メモを長期メモリに保存。カテゴリをサポート: `core`（永久）、`daily`（セッション）、`conversation`（チャットコンテキスト）、またはカスタム。 |
| `memory_forget` | 長期メモリから特定のエントリを削除。 |
| `memory_get` | キーで特定のメモリエントリを取得。有効時は ACL 対応。 |
| `memory_recall` | キーワードまたはセマンティック類似度でメモリをリコール。メモリ ACL が有効な場合は無効化。 |
| `memory_search` | メモリエントリ全体の全文検索とベクトル検索。有効時は ACL 対応。 |

### cron / スケジューリング（9 ツール）

時間ベースのタスク自動化と Xin スケジューリングエンジン。

| ツール | 説明 |
|------|-------------|
| `cron` | レガシー cron エントリポイント -- スケジュールタスクの作成または管理。 |
| `cron_add` | cron 式、コマンド、オプションの説明で新しい cron ジョブを追加。 |
| `cron_list` | スケジュールとステータス付きで全登録 cron ジョブを一覧表示。 |
| `cron_remove` | ID で cron ジョブを削除。 |
| `cron_update` | 既存の cron ジョブのスケジュール、コマンド、設定を更新。 |
| `cron_run` | cron ジョブを手動で即座にトリガー。 |
| `cron_runs` | cron ジョブの実行履歴とログを表示。 |
| `schedule` | 自然言語の時間表現でワンショットまたは繰り返しタスクをスケジュール。 |
| `xin` | Xin スケジューリングエンジン -- 依存チェーンと条件付き実行を持つ高度なタスクスケジューリング。 |

### ブラウザ / ビジョン（5 ツール）

Web 自動化と画像処理。ブラウザツールには `[browser] enabled = true` が必要。

| ツール | 説明 |
|------|-------------|
| `browser` | プラガブルバックエンド（agent-browser CLI、Rust ネイティブ、computer-use サイドカー）を持つフルブラウザ自動化。ナビゲーション、フォーム入力、クリック、スクリーンショット、OS レベルアクションをサポート。 |
| `browser_open` | ブラウザで URL を簡単に開く。`browser.allowed_domains` でドメイン制限。 |
| `screenshot` | 現在の画面または特定のウィンドウのスクリーンショットをキャプチャ。 |
| `image` | 画像の処理と変換（リサイズ、クロップ、フォーマット変換）。 |
| `image_info` | 画像ファイルからメタデータと寸法を抽出。 |

### ネットワーク（4 ツール）

HTTP リクエスト、Web 検索、Web フェッチ、MCP プロトコル統合。

| ツール | 説明 |
|------|-------------|
| `http_request` | API に HTTP リクエストを送信。デフォルト拒否: `allowed_domains` のみ到達可能。タイムアウトと最大レスポンスサイズが設定可能。 |
| `web_search_tool` | DuckDuckGo（無料、キー不要）または Brave Search（API キー必要）で Web 検索。 |
| `web_fetch` | Web ページからコンテンツを取得・抽出。`web_search.fetch_enabled` と `browser.allowed_domains` の設定が必要。 |
| `mcp` | Model Context Protocol クライアント -- 外部 MCP サーバー（stdio または HTTP トランスポート）に接続してツールを呼び出し。ワークスペースローカルの `mcp.json` 検出をサポート。 |

### メッセージング（2 ツール）

通信チャネルを通じてメッセージを送信。

| ツール | 説明 |
|------|-------------|
| `message_send` | 設定された任意のチャネルと受信者にメッセージ（テキスト、メディア、音声）を送信。アクティブなチャネルに自動ルーティング。 |
| `gateway` | Axum HTTP/WebSocket ゲートウェイを通じた生メッセージ送信のための低レベルゲートウェイアクセス。 |

### セッション / エージェント（8 ツール）

マルチエージェントオーケストレーション: サブエージェントのスポーン、タスクの委任、同時セッションの管理。

| ツール | 説明 |
|------|-------------|
| `sessions_spawn` | バックグラウンドで実行される非同期サブエージェントをスポーン。実行 ID を即座に返し、完了時に結果を自動通知。`history` と `steer` アクションをサポート。 |
| `sessions_send` | 実行中のサブエージェントセッションにメッセージを送信。 |
| `sessions_list` | ステータス付きで全アクティブサブエージェントセッションを一覧表示。 |
| `sessions_history` | サブエージェント実行の会話ログを表示。 |
| `session_status` | 特定のセッションの状態を確認。 |
| `subagents` | サブエージェントプールの管理 -- サブエージェントの一覧表示、停止、検査。 |
| `agents_list` | モデルと機能を含む全設定済み委任エージェントを一覧表示。設定でエージェントが定義されている場合のみ登録。 |
| `delegate` | 独自のプロバイダー、モデル、ツールセットを持つ名前付きエージェントにタスクを委任。フォールバック認証情報と分離されたエージェンティックループをサポート。 |

### リモートデバイス（2 ツール）

リモートノードとプッシュ通知との対話。

| ツール | 説明 |
|------|-------------|
| `nodes` | 分散デプロイメントでリモート PRX ノードを管理・通信。 |
| `pushover` | Pushover サービス経由でプッシュ通知を送信。 |

### Git（1 ツール）

バージョン管理操作。

| ツール | 説明 |
|------|-------------|
| `git_operations` | ワークスペースリポジトリで Git 操作（status、diff、commit、push、pull、log、branch）を実行。 |

### 設定（2 ツール）

ランタイム設定管理。

| ツール | 説明 |
|------|-------------|
| `config_reload` | プロセスを再起動せずに PRX 設定ファイルをホットリロード。 |
| `proxy_config` | ランタイムでプロキシ/ネットワーク設定を表示・変更。 |

### サードパーティ統合（1 ツール）

外部プラットフォームコネクター。

| ツール | 説明 |
|------|-------------|
| `composio` | Composio プラットフォーム経由で 250 以上のアプリとサービスに接続。Composio API キーが必要。 |

### レンダリング（2 ツール）

コンテンツ生成と出力フォーマット。

| ツール | 説明 |
|------|-------------|
| `canvas` | ビジュアル出力用の構造化コンテンツ（テーブル、チャート、ダイアグラム）をレンダリング。 |
| `tts` | テキスト読み上げ -- テキストを音声メッセージに変換し、現在の会話に送信。MP3 生成、M4A 変換、配信を自動処理。 |

### 管理（1 ツール）

内部スキーマと診断。

| ツール | 説明 |
|------|-------------|
| `schema` | クロスプロバイダー LLM 互換性のための JSON Schema クリーニングと正規化。`$ref` の解決、ユニオンの平坦化、サポートされていないキーワードの除去。 |

## ツールの有効化と無効化

### 機能ゲート付きツール

多くのツールはそれぞれの設定セクションで有効化されます。`config.toml` に以下を追加:

```toml
# -- ブラウザツール --
[browser]
enabled = true
allowed_domains = ["github.com", "stackoverflow.com", "*.sylvode.org"]
backend = "agent_browser"   # "agent_browser" | "rust_native" | "computer_use"

# -- HTTP リクエストツール --
[http_request]
enabled = true
allowed_domains = ["api.github.com", "api.openai.com"]
max_response_size = 1000000  # 1MB
timeout_secs = 30

# -- Web 検索ツール --
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo"（無料）or "brave"（API キー必要）
max_results = 5
timeout_secs = 10

# web_fetch でページコンテンツ抽出も有効化:
fetch_enabled = true
fetch_max_chars = 50000

# -- Composio 統合 --
[composio]
enabled = true
api_key = "your-composio-key"
entity_id = "default"
```

### ツールポリシーパイプライン

きめ細かい制御には、`[security.tool_policy]` セクションで個々のツールやグループを許可、拒否、監視に設定:

```toml
[security.tool_policy]
# デフォルトポリシー: "allow", "deny", or "supervised"
default = "allow"

# グループレベルポリシー
[security.tool_policy.groups]
sessions = "allow"
automation = "allow"
hardware = "deny"

# ツールごとのオーバーライド（最高優先度）
[security.tool_policy.tools]
shell = "supervised"     # 実行前に承認が必要
gateway = "allow"
composio = "deny"        # API キーが設定されていても Composio を無効化
```

ポリシー解決順序（最高優先度順）:
1. ツールごとのポリシー（`security.tool_policy.tools.<name>`）
2. グループポリシー（`security.tool_policy.groups.<group>`）
3. デフォルトポリシー（`security.tool_policy.default`）

## MCP ツール統合

PRX は Model Context Protocol（MCP）クライアントを実装し、外部 MCP サーバーに接続してそのツールをエージェントに公開できます。

### 設定

`config.toml` で MCP サーバーを定義:

```toml
[mcp]
enabled = true

[mcp.servers.filesystem]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
transport = "stdio"

[mcp.servers.github]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
transport = "stdio"
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_..." }

[mcp.servers.remote-api]
url = "https://mcp.example.com/sse"
transport = "streamable_http"
```

### ワークスペースローカル `mcp.json`

PRX はワークスペースローカルの `mcp.json` ファイルからも MCP サーバーを検出します（VS Code や Claude Desktop と同じフォーマット）:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["./my-mcp-server/index.js"],
      "env": { "API_KEY": "..." }
    }
  }
}
```

`mcp.json` のコマンドは安全なランチャーのホワイトリストに制限されます: `npx`、`node`、`python`、`python3`、`uvx`、`uv`、`deno`、`bun`、`docker`、`cargo`、`go`、`ruby`、`php`、`dotnet`、`java`。

## セキュリティ: サンドボックスと ACL

### ツールサンドボックス

`shell` ツールは設定可能なサンドボックス内でコマンドを実行します。PRX は 4 つのサンドボックスバックエンドと no-op フォールバックをサポート:

```toml
[security.sandbox]
enabled = true
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"
```

| バックエンド | プラットフォーム | 分離レベル | 備考 |
|---------|----------|-----------------|-------|
| Landlock | Linux（カーネル LSM） | ファイルシステム | カーネルネイティブ、追加依存関係なし |
| Firejail | Linux | フル（ネットワーク、ファイルシステム、PID） | ユーザースペース、広く利用可能 |
| Bubblewrap | Linux、macOS | ネームスペースベース | ユーザーネームスペース、軽量 |
| Docker | 任意 | コンテナ | フルコンテナ分離 |
| None | 任意 | アプリケーション層のみ | OS レベルの分離なし |

自動検出モード（`backend = "auto"`）は利用可能なバックエンドを順にプローブします: Landlock、Firejail、Bubblewrap、Docker、見つからない場合は警告付きで None にフォールバック。

## 関連ページ

- [シェルツール](#shell)
- [ファイル操作](#file-operations)
- [Web 検索](/ja/prx/tools/integrations#web-search)
- [ブラウザツール](/ja/prx/tools/integrations#browser)
- [MCP 統合](/ja/prx/tools/integrations#mcp)
- [セッション管理](#sessions)

---

## シェル実行 {#shell}

`shell` ツールは PRX の 3 つのコアツールの 1 つで、`default_tools()` と `all_tools()` の両方のレジストリで利用可能です。設定可能なサンドボックス内で OS レベルのコマンド実行を提供し、エージェントが起動するコマンドが厳格な分離、時間制限、出力制約の下で実行されることを保証します。

LLM がシェルコマンドの実行が必要と判断したとき -- パッケージのインストール、コードのコンパイル、システム状態のクエリ、スクリプトの実行 -- コマンド文字列を指定して `shell` ツールを呼び出します。PRX は設定されたサンドボックスバックエンドで実行をラップし、デフォルト 60 秒のタイムアウトを強制し、出力を 1 MB に制限し、子プロセスを起動する前に機密性の高い環境変数を除去します。

シェルツールは通常、PRX のツール群の中で最も強力かつ最も制限されるツールです。セキュリティポリシーエンジンの主要なターゲットであり、多くのデプロイメントでは実行前に人間の承認を要求する `supervised` としてマークされています。

### 設定

シェルツール自体には専用の設定セクションがありません。その動作はセキュリティサンドボックスとリソース制限を通じて制御されます:

```toml
[security.sandbox]
enabled = true
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# カスタム Firejail 引数（backend = "firejail" の場合）
firejail_args = ["--net=none", "--noroot"]

[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"

[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp"]
readonly_paths = ["/usr", "/lib"]

[security.resources]
max_memory_mb = 512
max_cpu_time_seconds = 60
max_subprocesses = 10
memory_monitoring = true
```

シェルを supervised としてマークする（呼び出しごとに承認を要求する）場合:

```toml
[security.tool_policy.tools]
shell = "supervised"
```

### サンドボックスバックエンド

PRX は 5 つのサンドボックスバックエンドをサポートしています。`backend = "auto"` の場合、PRX は以下の優先順位で利用可能なバックエンドを探索し、最初に見つかったものを選択します:

| バックエンド | プラットフォーム | 分離レベル | オーバーヘッド | 備考 |
|---------|----------|----------------|----------|-------|
| **Landlock** | Linux (5.13+) | ファイルシステム LSM | 最小 | カーネルネイティブ、追加依存なし。カーネルレベルでファイルシステムパスを制限。 |
| **Firejail** | Linux | フル（ネットワーク、ファイルシステム、PID） | 低 | ユーザー空間サンドボックス。ネットワーク分離の `--net=none`、PID ネームスペース、seccomp フィルタリングをサポート。 |
| **Bubblewrap** | Linux, macOS | ネームスペースベース | 低 | ユーザーネームスペースを使用。書き込み可能/読み取り専用パスリストを設定可能。 |
| **Docker** | 全て | フルコンテナ | 高 | 使い捨てコンテナ内でコマンドを実行。最大の分離だが最大のレイテンシ。 |
| **None** | 全て | アプリケーション層のみ | なし | OS レベルの分離なし。PRX はタイムアウトと出力制限を引き続き強制するが、プロセスは完全な OS アクセスを持つ。 |

#### Landlock

Landlock はカーネル 5.13+ で利用可能な Linux Security Module です。root 権限を必要とせずにカーネルレベルでファイルシステムアクセスを制限します。PRX は Landlock を使用して、シェルコマンドが読み書きできるパスを制限します。

#### Firejail

Firejail は Linux ネームスペースと seccomp による包括的なサンドボックスを提供します。カスタム引数は `firejail_args` で渡すことができます:

```toml
[security.sandbox]
backend = "firejail"
firejail_args = ["--net=none", "--noroot", "--nosound", "--no3d"]
```

#### Bubblewrap

Bubblewrap (`bwrap`) はユーザーネームスペースを使用して最小限のサンドボックス環境を作成します。Firejail より軽量で、一部の macOS 設定でも動作します:

```toml
[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp", "/home/user/workspace"]
readonly_paths = ["/usr", "/lib", "/bin"]
```

#### Docker

Docker はフルコンテナ分離を提供します。各コマンドは設定されたイメージに基づくフレッシュなコンテナで実行されます:

```toml
[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"
```

### 使用方法

シェルツールはエージェンティックループ中に LLM によって呼び出されます。エージェントの会話で、LLM は以下のようなツール呼び出しを生成します:

```json
{
  "name": "shell",
  "arguments": {
    "command": "ls -la /home/user/project"
  }
}
```

CLI では、エージェント出力でシェルツールの呼び出しを確認できます。ツール呼び出しには、実行されるコマンドと使用中のサンドボックスバックエンドが表示されます。

#### 実行フロー

1. LLM が `command` 引数を持つ `shell` ツール呼び出しを生成
2. セキュリティポリシーエンジンが呼び出しの許可、拒否、または監視要否を確認
3. supervised の場合、PRX は続行前にユーザーの承認を求める
4. サンドボックスバックエンドが適切な分離レイヤーでコマンドをラップ
5. 環境変数がサニタイズされる（下記参照）
6. コマンドが 60 秒のタイムアウトで実行
7. stdout と stderr がキャプチャされ、必要に応じて 1 MB に切り詰め
8. 結果が成功/失敗ステータスを含む `ToolResult` として LLM に返される

### パラメーター

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `command` | `string` | はい | -- | 実行するシェルコマンド。`/bin/sh -c`（または同等のもの）に渡される。 |

ツールは以下を含む `ToolResult` を返します:

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `success` | `bool` | コマンドがコード 0 で終了した場合 `true` |
| `output` | `string` | stdout と stderr の結合出力、1 MB に切り詰め |
| `error` | `string?` | コマンドが失敗またはタイムアウトした場合のエラーメッセージ |

### 環境変数サニタイズ

シェルツールは子プロセスに厳密なホワイトリストの環境変数のみを渡します。これにより、デーモンの環境に存在する可能性のある API キー、トークン、シークレットの偶発的な漏洩を防ぎます。

**許可される環境変数:**

| 変数 | 目的 |
|----------|---------|
| `PATH` | 実行可能ファイルの検索パス |
| `HOME` | ユーザーホームディレクトリ |
| `TERM` | ターミナルタイプ |
| `LANG` | ロケール言語 |
| `LC_ALL` | ロケールオーバーライド |
| `LC_CTYPE` | 文字タイプロケール |
| `USER` | 現在のユーザー名 |
| `SHELL` | デフォルトシェルパス |
| `TMPDIR` | 一時ディレクトリ |

その他のすべての変数 -- `API_KEY`、`AWS_SECRET_ACCESS_KEY`、`GITHUB_TOKEN`、`OPENAI_API_KEY`、およびカスタム変数を含む -- は子プロセスの環境から除去されます。これは設定で上書きできないハードコードされたセキュリティ境界です。

### リソース制限

| 制限 | デフォルト | 設定可能 | 説明 |
|-------|---------|-------------|-------------|
| タイムアウト | 60 秒 | `security.resources.max_cpu_time_seconds` | コマンドあたりの最大ウォールクロック時間 |
| 出力サイズ | 1 MB | -- | stdout + stderr の最大結合サイズ |
| メモリ | 512 MB | `security.resources.max_memory_mb` | コマンドあたりの最大メモリ使用量 |
| サブプロセス | 10 | `security.resources.max_subprocesses` | 生成される子プロセスの最大数 |

コマンドがタイムアウトを超過した場合、PRX は SIGTERM を送信し、猶予期間後に SIGKILL を送信します。ツール結果はタイムアウトをエラーとして報告します。

出力が 1 MB を超過した場合、出力は切り詰められ、切り詰めを示すメモが付加されます。

### セキュリティ

- **サンドボックス分離**: コマンドは設定されたサンドボックスバックエンド内で実行され、ファイルシステム、ネットワーク、プロセスアクセスを制限
- **環境変数サニタイズ**: ホワイトリストに登録された 9 つの環境変数のみが子プロセスに渡される
- **ポリシーエンジン**: すべてのシェル呼び出しは実行前にセキュリティポリシーエンジンを通過
- **監査ログ**: `security.audit.enabled = true` の場合、すべてのシェルコマンドとその結果が監査ログに記録
- **監視モード**: シェルツールはツールポリシーで `supervised` としてマークでき、各実行前にユーザーの明示的な承認が必要
- **リソース制限**: タイムアウト、メモリ、出力サイズ、サブプロセス数のハード制限によりリソース枯渇を防止

#### 脅威の軽減

シェルツールはプロンプトインジェクション攻撃の主要なベクトルです。攻撃者が LLM の推論に影響を与えることができた場合（例えば悪意のあるドキュメントコンテンツを通じて）、コマンドを実行するためにシェルツールが使用されます。PRX は以下の方法でこれを軽減します:

1. **サンドボックス隔離** -- 悪意のあるコマンドが実行されても、制限されたファイルシステムとネットワークアクセスで実行される
2. **環境変数除去** -- API キーとシークレットは子プロセスで利用不可
3. **監視モード** -- ヒューマンインザループが各コマンドを実行前にレビュー可能
4. **監査証跡** -- すべてのコマンドがフォレンジックレビュー用に記録

### 関連

- [セキュリティサンドボックス](/ja/prx/security/#sandbox) -- サンドボックスバックエンドの詳細ドキュメント
- [ポリシーエンジン](/ja/prx/security/policy-engine) -- ツールアクセス制御ルール
- [設定リファレンス](/ja/prx/config/reference) -- `security.sandbox` と `security.resources` フィールド
- [ツール概要](/ja/prx/tools/) -- 全 46+ ツールとレジストリシステム

---

## ファイル操作 {#file-operations}

PRX は 2 つのコアファイル操作ツール -- `file_read` と `file_write` -- を提供しており、最小限の `default_tools()` セットの一部です。これらのツールは常に利用可能で、追加の設定を必要とせず、エージェントがローカルファイルシステムと対話するための基盤を形成します。

両ツールはセキュリティポリシーエンジンの対象です。パス検証により、エージェントは許可されたディレクトリ内のファイルにのみアクセスできます。メモリ ACL が有効な場合、`file_read` はメモリマークダウンファイルへのアクセスを追加でブロックし、エージェントがメモリストレージを直接読み取ってアクセス制御をバイパスすることを防ぎます。

`shell` ツールとは異なり、ファイル操作は外部プロセスを起動しません。PRX プロセス内の直接 Rust I/O 操作として実装されており、`cat` や `echo >` などの同等のシェルコマンドよりも高速で監査が容易です。

### 設定

ファイル操作には専用の設定セクションがありません。その動作はセキュリティポリシーエンジンとメモリ ACL 設定を通じて制御されます:

```toml
# メモリ ACL が file_read の動作に影響
[memory]
acl_enabled = false    # true の場合、file_read がメモリファイルへのアクセスをブロック

# セキュリティポリシーでファイルアクセスパスを制限
[security.tool_policy.tools]
file_read = "allow"    # "allow" | "deny" | "supervised"
file_write = "allow"

# パスベースのポリシールール
[[security.policy.rules]]
name = "allow-workspace-read"
action = "allow"
tools = ["file_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "allow-workspace-write"
action = "allow"
tools = ["file_write"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-paths"
action = "deny"
tools = ["file_read", "file_write"]
paths = ["/etc/shadow", "/root/**", "**/.ssh/**", "**/.env"]
```

### 使用方法

#### file_read

`file_read` ツールはファイルの内容を読み取り、文字列として返します。エージェントが推論ループ中にファイルを検査する主要な方法です。

```json
{
  "name": "file_read",
  "arguments": {
    "path": "/home/user/project/src/main.rs"
  }
}
```

エージェントは通常 `file_read` を以下の目的で使用します:

- 変更前にソースコードを検査
- 設定ファイルを読み取ってシステム状態を理解
- ログファイルでエラーメッセージを確認
- ドキュメントや README ファイルをレビュー

#### file_write

`file_write` ツールはファイルにコンテンツを書き込みます。存在しない場合は作成し、存在する場合はコンテンツを上書きします。

```json
{
  "name": "file_write",
  "arguments": {
    "path": "/home/user/project/src/config.toml",
    "content": "[server]\nport = 8080\nhost = \"0.0.0.0\"\n"
  }
}
```

エージェントは通常 `file_write` を以下の目的で使用します:

- 新しいソースファイルや設定ファイルを作成
- 既存ファイルを変更（`file_read` で読み取った後）
- 生成されたレポートや要約を書き込み
- 処理済みデータをディスクに保存

### パラメーター

#### file_read パラメーター

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `path` | `string` | はい | -- | 読み取るファイルの絶対パスまたは相対パス |

**戻り値:**

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `success` | `bool` | ファイルが正常に読み取られた場合 `true` |
| `output` | `string` | UTF-8 文字列としてのファイル内容 |
| `error` | `string?` | 読み取りに失敗した場合のエラーメッセージ（ファイルが見つからない、権限拒否、ACL ブロックなど） |

#### file_write パラメーター

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `path` | `string` | はい | -- | 書き込むファイルの絶対パスまたは相対パス |
| `content` | `string` | はい | -- | ファイルに書き込む内容 |

**戻り値:**

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `success` | `bool` | ファイルが正常に書き込まれた場合 `true` |
| `output` | `string` | 確認メッセージ（例: "File written: /path/to/file"） |
| `error` | `string?` | 書き込みに失敗した場合のエラーメッセージ（権限拒否、パスブロックなど） |

### パス検証

両ツールは I/O 操作を実行する前にパス検証を行います:

1. **パス正規化** -- 相対パスはカレントワーキングディレクトリに対して解決されます。シンボリックリンクはパストラバーサルを検出するために解決されます。
2. **ポリシーチェック** -- 解決されたパスがセキュリティポリシールールに対してチェックされます。パスを明示的に許可するルールがなく、デフォルトアクションが `deny` の場合、操作はブロックされます。
3. **特殊パスブロック** -- ポリシーに関係なく、特定のパスは常にブロックされます:
   - `/proc/`、`/sys/`（Linux カーネルインターフェース）
   - `/dev/` のデバイスファイル（`/dev/null`、`/dev/urandom` を除く）
   - `memory.acl_enabled = true` の場合のメモリストレージファイル

#### パストラバーサル防止

ツールはポリシーチェック前にシンボリックリンクを解決し `..` コンポーネントを正規化します。これにより、攻撃者がシンボリックリンクや相対パスのトリックを使用して許可されたディレクトリから脱出することを防ぎます:

```
# これらはすべて解決されチェックされます:
/home/user/workspace/../../../etc/passwd  →  /etc/passwd  →  拒否
/home/user/workspace/link-to-etc          →  /etc/        →  拒否（シンボリックリンクの場合）
```

### メモリ ACL 強制

設定で `memory.acl_enabled = true` の場合、`file_read` ツールは追加の制限を強制します:

- **メモリファイルブロック**: `file_read` はメモリディレクトリ（通常 `~/.local/share/prx/memory/`）に保存されたマークダウンファイルの読み取りを拒否します。これにより、エージェントが生のストレージファイルを読み取ってメモリアクセス制御をバイパスすることを防ぎます。
- **メモリリコール無効化**: ACL が有効な場合、`memory_recall` ツールはツールレジストリから完全に削除されます。
- **ターゲットアクセスのみ**: エージェントはメモリコンテンツにアクセスするために、適切な ACL チェック付きの `memory_get` または `memory_search` を使用する必要があります。

```toml
[memory]
acl_enabled = true    # メモリパスに対する file_read 制限を有効化
```

この分離により、エージェントがメモリファイルの物理的な場所を知っていても、制御されたメモリ API 外からそれらを読み取ることができないことが保証されます。

### セキュリティ

#### ポリシーエンジン統合

すべての `file_read` と `file_write` 呼び出しは実行前にセキュリティポリシーエンジンを通過します。ポリシーエンジンはルールを順番に評価します:

1. ツール別ポリシー（`security.tool_policy.tools.file_read`）
2. パスベースルール（一致する `paths` パターンを持つ `security.policy.rules`）
3. デフォルトアクション（`security.policy.default_action`）

#### 監査ログ

監査ログが有効な場合、すべてのファイル操作が以下とともに記録されます:

- タイムスタンプ
- ツール名（`file_read` または `file_write`）
- 解決されたファイルパス
- 成功/失敗ステータス
- エラー理由（拒否または失敗の場合）

```toml
[security.audit]
enabled = true
log_path = "audit.log"
```

#### 機密ファイル保護

デフォルトのセキュリティポリシーは一般的な機密パスへのアクセスをブロックします:

- SSH 鍵（`~/.ssh/`）
- 環境ファイル（`.env`、`.env.local`）
- Git 資格情報（`.git-credentials`）
- シェル履歴（`.bash_history`、`.zsh_history`）
- システムパスワードファイル（`/etc/shadow`）

これらのデフォルトは明示的な allow ルールで上書きできますが、本番環境ではこれを強く推奨しません。

#### バイナリファイルの処理

`file_read` ツールはファイルを UTF-8 文字列として読み取ります。バイナリファイルは文字化けした出力やエンコーディングエラーを生成します。エージェントはバイナリファイルの検査には `shell` ツールと適切なコマンド（例: `xxd`、`file`、`hexdump`）を使用することが期待されます。

### 関連

- [シェル実行](#shell) -- コマンド実行ツール（バイナリファイルの代替）
- [メモリツール](#memory) -- ACL によるメモリアクセス制御
- [ポリシーエンジン](/ja/prx/security/policy-engine) -- パスベースのアクセス制御ルール
- [設定リファレンス](/ja/prx/config/reference) -- メモリとセキュリティ設定
- [ツール概要](/ja/prx/tools/) -- 全ツールとレジストリシステム

---

## Git 操作 {#git}

`git_operations` ツールは、PRX エージェントに統一されたインターフェースを通じてバージョン管理機能を提供します。エージェントがシェルツールを通じて `git` コマンドを呼び出す（サンドボックス制限の対象となる）代わりに、`git_operations` は最も一般的な Git ワークフロー -- ステータス確認、差分表示、コミット作成、プッシュ、プル、履歴表示、ブランチ管理 -- のための構造化された安全な API を提供します。

このツールはワークスペースリポジトリ（通常はエージェントが作業しているプロジェクトディレクトリ）で動作します。`all_tools()` レジストリに登録されており、エージェントがフルツールセットで実行されている場合は常に利用可能です。

Git をシェルコマンドではなくファーストクラスのツールとして提供することで、PRX はきめ細かいセキュリティポリシーの適用、引数の検証、LLM が確実にパースできる構造化出力の生成が可能になります。

### 設定

`git_operations` ツールには専用の設定セクションがありません。その動作はワークスペースパスとセキュリティポリシーによって制御されます:

```toml
# git 操作のツールポリシー
[security.tool_policy.tools]
git_operations = "allow"    # "allow" | "deny" | "supervised"
```

ワークスペースリポジトリはエージェントセッションのカレントワーキングディレクトリによって決定されます。エージェントが Git リポジトリ内から起動された場合、そのリポジトリが使用されます。そうでない場合、ツールはリポジトリが見つからないことを示すエラーを返します。

### 使用方法

`git_operations` ツールは実行する Git アクションを指定する `operation` パラメーターを受け取ります:

#### status

現在のリポジトリの状態（ステージ済み、未ステージ、追跡されていないファイル）を確認:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "status"
  }
}
```

構造化出力として以下を返します:
- 現在のブランチ名
- コミット用にステージされたファイル
- 変更済みだが未ステージのファイル
- 追跡されていないファイル
- アップストリームトラッキング状態

#### diff

ワーキングツリーの変更またはコミット間の差分を表示:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff",
    "args": ["--staged"]
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff",
    "args": ["HEAD~3..HEAD"]
  }
}
```

#### commit

メッセージ付きでコミットを作成:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "commit",
    "message": "fix: resolve race condition in session cleanup"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "commit",
    "message": "feat: add web search provider selection",
    "args": ["--all"]
  }
}
```

#### push

リモートリポジトリにコミットをプッシュ:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "push"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "push",
    "args": ["origin", "feature/web-search"]
  }
}
```

#### pull

リモートリポジトリから変更をプル:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "pull"
  }
}
```

#### log

コミット履歴を表示:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "log",
    "args": ["--oneline", "-20"]
  }
}
```

#### branch

ブランチの一覧表示、作成、または切り替え:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "branch"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "branch",
    "args": ["feature/new-tool"]
  }
}
```

### パラメーター

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `operation` | `string` | はい | -- | Git 操作: `"status"`、`"diff"`、`"commit"`、`"push"`、`"pull"`、`"log"`、`"branch"` |
| `message` | `string` | 条件付き | -- | コミットメッセージ（`"commit"` 操作で必須） |
| `args` | `array` | いいえ | `[]` | Git コマンドに渡される追加引数 |

**戻り値:**

| フィールド | 型 | 説明 |
|-------|------|-------------|
| `success` | `bool` | Git 操作が正常に完了した場合 `true` |
| `output` | `string` | Git コマンド出力（ステータステキスト、diff 内容、ログエントリなど） |
| `error` | `string?` | 操作が失敗した場合のエラーメッセージ |

### 一般的なワークフロー

#### フィーチャーブランチワークフロー

典型的なエージェント駆動のフィーチャーブランチワークフロー:

```
1. [git_operations] operation="branch", args=["feature/add-search"]
2. [file_write] 新しいファイルを書き込み
3. [git_operations] operation="status"  -- 変更を確認
4. [git_operations] operation="diff"    -- 変更をレビュー
5. [git_operations] operation="commit", message="feat: add search functionality", args=["--all"]
6. [git_operations] operation="push", args=["-u", "origin", "feature/add-search"]
```

#### コードレビュー準備

コミット前に変更を検査:

```
1. [git_operations] operation="status"
2. [git_operations] operation="diff", args=["--staged"]
3. [git_operations] operation="log", args=["--oneline", "-5"]
4. エージェントが diff をレビューして改善を提案
```

#### コンフリクト解消

マージコンフリクトの確認と解消:

```
1. [git_operations] operation="pull"
2. コンフリクトがある場合: [git_operations] operation="status"
3. [file_read] コンフリクトのあるファイルを読み取り
4. [file_write] コンフリクトを解消
5. [git_operations] operation="commit", message="merge: resolve conflicts in config.toml"
```

### セキュリティ

#### シェルとの比較

`shell` ツールで `git` を実行する代わりに `git_operations` を使用することで、いくつかのセキュリティ上の利点があります:

- **引数の検証**: パラメーターが実行前に検証され、インジェクション攻撃を防止
- **構造化出力**: 結果がパースされ、予測可能な形式で返される
- **シェル展開なし**: 引数はシェル解釈なしで直接 Git に渡される
- **きめ細かいポリシー**: `shell` が拒否または supervised でも `git_operations` を許可可能

#### 破壊的操作の保護

ツールには一般的な破壊的操作に対するセーフガードが含まれています:

- **フォースプッシュ**: `--force` と `--force-with-lease` 引数は警告付きでログに記録
- **ブランチ削除**: `-D`（強制削除）操作は監査ログでフラグ付け
- **リセット操作**: ハードリセットはツールを通じて直接公開されていない

最大限の安全性のために、`git_operations` を supervised としてマーク:

```toml
[security.tool_policy.tools]
git_operations = "supervised"
```

#### 資格情報の処理

`git_operations` ツールはシステムの Git 資格情報ストレージ（クレデンシャルヘルパー、SSH 鍵など）を使用します。資格情報を公開したりログに記録したりすることはありません。リモート操作（push、pull）はホスト上の事前設定された Git 資格情報に依存します。

#### 監査ログ

有効な場合、すべての Git 操作が監査ログに記録されます:

- 操作タイプ（status、commit、push など）
- 引数
- 成功/失敗ステータス
- コミット SHA（コミット操作の場合）

### 関連

- [シェル実行](#shell) -- 高度な Git コマンドの代替
- [ファイル操作](#file-operations) -- リポジトリ内のファイル読み書き
- [セッションとエージェント](#sessions) -- 専門エージェントへの Git タスクの委任
- [ポリシーエンジン](/ja/prx/security/policy-engine) -- Git 操作のアクセス制御
- [ツール概要](/ja/prx/tools/) -- 全ツールとレジストリシステム

---

## メモリツール {#memory}

PRX は、エージェントが会話を超えて知識を永続化し、関連するコンテキストをリコールし、長期メモリストアを管理するための 5 つのメモリツールを提供します。これらのツールは、短命な LLM コンテキストウィンドウと永続的なエージェント知識の間のギャップを埋めます。

メモリシステムは 3 つの組み込みカテゴリ -- `core`（永続的な事実）、`daily`（セッションスコープのメモ）、`conversation`（チャットコンテキスト） -- に加え、カスタムのユーザー定義カテゴリをサポートします。各ツールは ACL 対応です: メモリアクセス制御が有効な場合、操作はプリンシパルごとのアクセスルールに基づいて制限されます。

メモリツールは `all_tools()` レジストリに登録されており、エージェントがフルツールセットで実行されている場合は常に利用可能です。5 つのメモリストレージバックエンド（Markdown、SQLite、PostgreSQL、Embeddings、またはインメモリ）のいずれでも動作します。

### 設定

メモリツールは `[memory]` セクションで設定されます:

```toml
[memory]
backend = "sqlite"              # "markdown" | "sqlite" | "postgres" | "embeddings" | "memory"
auto_save = true                # 会話入力をメモリに自動保存
acl_enabled = false             # アクセス制御リストを有効化
max_recall_items = 20           # recall/search が返す最大アイテム数
recall_relevance_threshold = 0.3  # recall の最小関連性スコア

# オプション: エンベディングベースのセマンティック検索
embedding_provider = "openai"
embedding_model = "text-embedding-3-small"
embedding_dimensions = 1536
vector_weight = 0.7             # ハイブリッド検索でのベクトル類似度の重み
keyword_weight = 0.3            # BM25 キーワード検索の重み
min_relevance_score = 0.4       # 結果に含める最小スコア

# メモリハイジーン（自動クリーンアップ）
hygiene_enabled = true
archive_after_days = 7
purge_after_days = 30
conversation_retention_days = 3
daily_retention_days = 7
```

### ツールリファレンス

#### memory_store

事実、好み、メモ、知識を長期メモリに保存します。

```json
{
  "name": "memory_store",
  "arguments": {
    "key": "user_timezone",
    "value": "The user is located in UTC+8 (Asia/Shanghai)",
    "category": "core"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `key` | `string` | はい | -- | このメモリエントリの一意識別子 |
| `value` | `string` | はい | -- | 保存する内容 |
| `category` | `string` | いいえ | `"core"` | カテゴリ: `"core"`、`"daily"`、`"conversation"`、またはカスタム |

**カテゴリ:**

| カテゴリ | 保持期間 | 目的 |
|----------|-----------|---------|
| `core` | 永続（明示的に削除するまで） | 基本的な事実、ユーザーの好み、システム設定 |
| `daily` | セッションスコープ、`archive_after_days` 後にアーカイブ | 今日のタスク、コンテキスト、セッションメモ |
| `conversation` | 短命、`conversation_retention_days` 後に削除 | 現在のチャットコンテキスト、参照 |
| カスタム | `daily` の保持ルールに従う | ドメイン固有の知識用のユーザー定義カテゴリ |

#### memory_forget

キーによって長期メモリから特定のエントリを削除します。

```json
{
  "name": "memory_forget",
  "arguments": {
    "key": "user_timezone"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `key` | `string` | はい | -- | 削除するメモリエントリのキー |

#### memory_get

正確なキーによって特定のメモリエントリを取得します。有効な場合は ACL 対応です。

```json
{
  "name": "memory_get",
  "arguments": {
    "key": "user_timezone"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `key` | `string` | はい | -- | 検索する正確なキー |

見つかった場合は保存された値を返し、キーが存在しないか ACL によってアクセスが拒否された場合はエラーを返します。

#### memory_recall

キーワードまたはセマンティック類似度でメモリをリコールします。クエリに最も関連するエントリを返します。このツールは `memory.acl_enabled = true` の場合**完全に無効化**されます -- ツールレジストリから削除されます。

```json
{
  "name": "memory_recall",
  "arguments": {
    "query": "user preferences about coding style"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `query` | `string` | はい | -- | 検索クエリ（キーワードまたは自然言語） |
| `max_results` | `integer` | いいえ | `20` | 返すエントリの最大数 |

#### memory_search

全メモリエントリにわたるフルテキストおよびベクトル検索。`memory_recall` とは異なり、このツールは ACL が有効な場合でも利用可能ですが、結果にプリンシパルごとのアクセス制限を強制します。

```json
{
  "name": "memory_search",
  "arguments": {
    "query": "project deadlines",
    "category": "daily",
    "max_results": 10
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `query` | `string` | はい | -- | 検索クエリ |
| `category` | `string` | いいえ | -- | 結果を特定のカテゴリにフィルタ |
| `max_results` | `integer` | いいえ | `20` | 返すエントリの最大数 |

エンベディング検索が設定されている場合、`memory_search` は以下を組み合わせたハイブリッド検索を実行:

- **ベクトル類似度**（`vector_weight` で重み付け） -- エンベディングによるセマンティックマッチング
- **BM25 キーワード検索**（`keyword_weight` で重み付け） -- 従来のフルテキストマッチング

`min_relevance_score` 未満の結果はフィルタリングされます。

### 使用方法

#### 典型的なメモリワークフロー

会話中、エージェントは自然なサイクルでメモリツールを使用:

1. **開始時にリコール**: 応答前にシステムが関連メモリをリコールしてコンテキストを注入
2. **会話中に保存**: ユーザーが重要な情報を共有したとき、エージェントがそれを保存
3. **オンデマンドで検索**: エージェントが特定の過去の知識を必要とするとき、メモリを検索
4. **リクエストに応じて削除**: ユーザーが情報の削除を求めたとき、エージェントがそれを削除

#### CLI インタラクション

コマンドラインからメモリの状態を確認できます:

```bash
# メモリ統計を表示
prx memory stats

# カテゴリ内の全メモリエントリをリスト
prx memory list --category core

# CLI からメモリを検索
prx memory search "project deadlines"

# メモリをファイルにエクスポート
prx memory export --format json > memories.json
```

#### エージェント使用例

複数ターンの会話で:

```
ユーザー: コードはすべて 4 スペースインデントがいいです。
エージェント: [memory_store を呼び出し: key="code_style_indent", value="User prefers 4-space indentation", category="core"]
       了解しました。4 スペースインデントの好みを記憶します。

ユーザー: 私のコーディングの好みは何ですか？
エージェント: [memory_search を呼び出し: query="coding preferences"]
       記憶によると、すべてのコードで 4 スペースインデントを好まれています。
```

### セキュリティ

#### ACL 強制

`memory.acl_enabled = true` の場合、メモリシステムはアクセス制御を強制:

| ツール | ACL 動作 |
|------|-------------|
| `memory_store` | 現在のプリンシパルの所有権でエントリを保存 |
| `memory_forget` | 現在のプリンシパルが所有するエントリの削除のみ許可 |
| `memory_get` | 現在のプリンシパルがアクセス権を持つエントリのみ返す |
| `memory_recall` | **完全に無効化**（ツールレジストリから削除） |
| `memory_search` | 現在のプリンシパルがアクセス権を持つエントリのみ返す |

`memory_recall` ツールは ACL 下で無効化されます。これは、その広範なキーワードマッチングがプリンシパル境界を超えて情報を漏洩する可能性があるためです。より対象を絞った `memory_get` と `memory_search` ツールはエントリごとのアクセスチェックを強制します。

#### file_read との相互作用

ACL が有効な場合、`file_read` ツールはメモリストレージファイル（メモリディレクトリ内のマークダウンファイル）へのアクセスもブロックします。これにより、エージェントがディスクから生のメモリファイルを読み取って ACL をバイパスすることを防ぎます。

#### 機密データの取り扱い

メモリエントリにはユーザーの機密情報が含まれる可能性があります。以下のプラクティスを検討してください:

- 真に永続的な知識にのみ `core` カテゴリを慎重に使用
- 古いエントリの自動削除のために `hygiene_enabled` を有効化
- マルチユーザーデプロイメントでは `acl_enabled` を有効化
- `prx memory list` でメモリ内容を定期的にレビュー
- 不要になった機密エントリには `memory_forget` を使用

#### 監査証跡

`security.audit.enabled = true` の場合、すべてのメモリ操作がツール名、キー、カテゴリ、成功/失敗ステータスを含めて監査ログに記録されます。

### 関連

- [メモリシステム](/ja/prx/memory/) -- アーキテクチャとストレージバックエンド
- [Markdown バックエンド](/ja/prx/memory/#markdown) -- ファイルベースのメモリストレージ
- [SQLite バックエンド](/ja/prx/memory/#sqlite) -- ローカルデータベースストレージ
- [PostgreSQL バックエンド](/ja/prx/memory/#postgres) -- リモートデータベースストレージ
- [エンベディング](/ja/prx/memory/retrieval#embeddings) -- ベクトル検索設定
- [メモリハイジーン](/ja/prx/memory/retrieval#hygiene) -- 自動クリーンアップとアーカイブ
- [ファイル操作](#file-operations) -- file_read との ACL 相互作用
- [ツール概要](/ja/prx/tools/) -- 全ツールとレジストリシステム

---

## セッションとエージェント {#sessions}

PRX は、親エージェントが子エージェントを起動し、専門エージェントにタスクを委任し、並行セッションを管理するためのマルチエージェントオーケストレーション用 8 つのツールを提供します。これは PRX の並列タスク分解アーキテクチャの基盤であり、複雑なタスクが独立したエージェントインスタンスが処理するサブタスクに分解されます。

セッションツール（`sessions_spawn`、`sessions_send`、`sessions_list`、`sessions_history`、`session_status`、`subagents`）はサブエージェントセッションのライフサイクルを管理します。エージェント委任ツール（`delegate`、`agents_list`）は、独自のプロバイダー、モデル、ツール設定を持つ名前付きエージェントへのタスクルーティングを可能にします。

セッションツールは `all_tools()` レジストリに登録されており、常に利用可能です。`delegate` と `agents_list` ツールは設定にエージェント定義が存在する場合にのみ条件付きで登録されます。

### 設定

#### サブエージェント並行性

```toml
[agent.subagents]
max_concurrent = 4          # 最大同時サブエージェント数
max_depth = 3               # 最大ネスト深度（サブエージェントがサブエージェントを起動）
max_total_spawns = 20       # ルートセッションあたりの総起動バジェット
child_timeout_secs = 300    # 個々の子実行のタイムアウト
```

#### 委任エージェント定義

名前付きエージェントは `[agents.*]` セクションで定義:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant. Find accurate, up-to-date information."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]

[agents.coder]
provider = "openai"
model = "gpt-4o"
system_prompt = "You are a code generation specialist. Write clean, well-tested code."
agentic = true
max_iterations = 15
allowed_tools = ["shell", "file_read", "file_write", "git_operations"]

[agents.reviewer]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a code reviewer. Focus on correctness, security, and style."
agentic = true
max_iterations = 5
allowed_tools = ["file_read", "shell"]
```

### ツールリファレンス

#### sessions_spawn

バックグラウンドで実行される非同期サブエージェントを起動します。ラン ID とともに即座に返します。子が完了すると親に自動的に通知されます。

```json
{
  "name": "sessions_spawn",
  "arguments": {
    "task": "Research the latest Rust async runtime benchmarks and summarize the findings.",
    "action": "spawn"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `task` | `string` | はい | -- | サブエージェントのタスク説明/システムプロンプト |
| `action` | `string` | いいえ | `"spawn"` | アクション: `"spawn"`、`"history"`（ログ表示）、または `"steer"`（リダイレクト） |
| `allowed_tools` | `array` | いいえ | 親のツール | サブエージェントがアクセスできるツールのサブセット |

#### sessions_send

実行中のサブエージェントセッションにメッセージを送信し、親と子の間のインタラクティブな通信を可能にします。

```json
{
  "name": "sessions_send",
  "arguments": {
    "session_id": "run_abc123",
    "message": "Focus on performance comparisons, not API differences."
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `session_id` | `string` | はい | -- | ターゲットサブエージェントのラン ID |
| `message` | `string` | はい | -- | サブエージェントに送信するメッセージ |

#### sessions_list

すべてのアクティブなサブエージェントセッションをステータス、タスク説明、経過時間とともにリスト。

```json
{
  "name": "sessions_list",
  "arguments": {}
}
```

パラメーター不要。アクティブなセッションのリストを返します。

#### sessions_history

ツール呼び出しと LLM レスポンスを含む、サブエージェントランの会話ログを表示。

```json
{
  "name": "sessions_history",
  "arguments": {
    "session_id": "run_abc123"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `session_id` | `string` | はい | -- | 履歴を取得するラン ID |

#### session_status

特定のセッションのステータスを確認（実行中、完了、失敗、タイムアウト）。

```json
{
  "name": "session_status",
  "arguments": {
    "session_id": "run_abc123"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `session_id` | `string` | はい | -- | 確認するラン ID |

#### subagents

サブエージェントプールを管理 -- 実行中のサブエージェントのリスト、停止、検査。

```json
{
  "name": "subagents",
  "arguments": {
    "action": "list"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `action` | `string` | はい | -- | アクション: `"list"`、`"stop"`、`"inspect"` |
| `session_id` | `string` | 条件付き | -- | `"stop"` と `"inspect"` アクションで必須 |

#### agents_list

設定されたすべての委任エージェントをモデル、機能、許可ツールとともにリスト。`[agents.*]` セクションが定義されている場合のみ登録。

```json
{
  "name": "agents_list",
  "arguments": {}
}
```

パラメーター不要。設定からのエージェント定義を返します。

#### delegate

独自のプロバイダー、モデル、ツールセットを持つ名前付きエージェントにタスクを委任。委任エージェントは分離されたエージェンティックループを実行し、結果を返します。

```json
{
  "name": "delegate",
  "arguments": {
    "agent": "researcher",
    "task": "Find the top 5 Rust web frameworks by GitHub stars in 2026."
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `agent` | `string` | はい | -- | 設定されたエージェントの名前（`[agents.*]` から） |
| `task` | `string` | はい | -- | 委任エージェントへのタスク説明 |

### 使用パターン

#### 並列リサーチ

複数のサブエージェントを起動して異なるトピックを同時にリサーチ:

```
親: プロジェクト用に 3 つのデータベースエンジンの比較が必要。

  [sessions_spawn] task="Research PostgreSQL strengths, weaknesses, and use cases"
  [sessions_spawn] task="Research SQLite strengths, weaknesses, and use cases"
  [sessions_spawn] task="Research DuckDB strengths, weaknesses, and use cases"

  [3 つすべての完了を待つ]
  [結果を比較テーブルに統合]
```

#### 委任コードレビュー

特定のタスクに専門の委任エージェントを使用:

```
親: このプルリクエストのセキュリティ問題をレビュー。

  [delegate] agent="reviewer", task="Review the diff in /tmp/pr-42.patch for security vulnerabilities"

  [reviewer エージェントが file_read と shell ツールで実行]
  [詳細なセキュリティレビューを返す]
```

#### 階層的タスク分解

サブエージェントは独自のサブエージェントを起動可能（`max_depth` まで）:

```
親エージェント
  ├── リサーチエージェント
  │     ├── Web 検索サブエージェント
  │     └── ドキュメント分析サブエージェント
  ├── コード生成エージェント
  └── テストエージェント
```

### セキュリティ

#### 深度と並行性の制限

PRX はリソース枯渇を防ぐためにサブエージェント起動にハード制限を強制:

- **max_concurrent**: 同時実行サブエージェントを制限（デフォルト: 4）
- **max_depth**: ネスト深度を制限（デフォルト: 3）。最大深度では、子の利用可能ツールから `sessions_spawn` ツールが削除される。
- **max_total_spawns**: ルートセッションあたりの総起動数を制限（デフォルト: 20）
- **child_timeout_secs**: タイムアウトを超過したサブエージェントを強制終了（デフォルト: 300 秒）

#### ツール制限

サブエージェントは親のサンドボックスポリシーを継承しますが、制限されたツールセットを持つことができます:

```json
{
  "name": "sessions_spawn",
  "arguments": {
    "task": "Search the web for information",
    "allowed_tools": ["web_search_tool", "web_fetch"]
  }
}
```

委任エージェントはツールが設定で明示的に定義されています。`allowed_tools` リスト外のツールにはアクセスできません。

#### 資格情報の分離

委任エージェントは親とは異なるプロバイダーと API キーを使用可能:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
# プロバイダーの設定済み API キーを使用
```

これにより、タスク要件に基づいて異なる LLM プロバイダーにタスクをルーティングでき、各プロバイダーの資格情報は分離されます。

#### ポリシーエンジン

セッションとエージェントツールはポリシーエンジンの管理下にあります:

```toml
[security.tool_policy.groups]
sessions = "allow"

[security.tool_policy.tools]
delegate = "supervised"    # 委任に承認を要求
```

### 関連

- [サブエージェント](/ja/prx/agent/runtime#subagents) -- サブエージェントアーキテクチャと起動モデル
- [エージェントランタイム](/ja/prx/agent/runtime) -- エージェント実行アーキテクチャ
- [エージェントループ](/ja/prx/agent/runtime#loop) -- コア実行サイクル
- [セッションワーカー](/ja/prx/agent/runtime#session-worker) -- セッションのプロセス分離
- [設定リファレンス](/ja/prx/config/reference) -- エージェントとサブエージェント設定
- [ツール概要](/ja/prx/tools/) -- 全ツールとレジストリシステム

---

## cron ツール {#cron-tools}

PRX は、従来の cron ジョブ管理と高度な Xin スケジューリングエンジンにわたる、時間ベースのタスク自動化のための 9 つのツールを提供します。これらのツールにより、エージェントはスケジュールタスクの作成、ジョブ履歴の検査、手動トリガー、定期スケジュールでのバックグラウンド操作のオーケストレーションが可能です。

cron ツールは 2 つのシステムに分かれています: cron 式を使用する標準スケジュールジョブのための **cron サブシステム**と、依存チェーン、条件付き実行、自己進化パイプラインとの統合を備えた高度なタスクスケジューリングのための **Xin エンジン**です。

すべての cron およびスケジューリングツールは `all_tools()` レジストリに登録されており、デーモンが実行中であれば常に利用可能です。

### 設定

#### cron システム

```toml
[cron]
enabled = true
timezone = "UTC"           # cron 式のタイムゾーン

# 組み込みスケジュールタスクを定義
[[cron.tasks]]
name = "daily-report"
schedule = "0 9 * * *"     # 毎日 UTC 09:00
action = "agent"
prompt = "Generate a daily summary report and send it to the user."

[[cron.tasks]]
name = "memory-cleanup"
schedule = "0 3 * * *"     # 毎日 UTC 03:00
action = "agent"
prompt = "Run memory hygiene: archive old daily entries and compact core memories."

[[cron.tasks]]
name = "repo-check"
schedule = "*/30 * * * *"  # 30 分ごと
action = "shell"
command = "cd /home/user/project && git fetch --all"
```

#### Xin エンジン

```toml
[xin]
enabled = true
interval_minutes = 5            # ティック間隔（分）（最小 1）
max_concurrent = 4              # ティックあたりの最大同時タスク実行数
max_tasks = 128                 # ストア内の最大総タスク数
stale_timeout_minutes = 60      # 実行中タスクが古いとマークされるまでの分数
builtin_tasks = true            # 組み込みシステムタスクの自動登録
evolution_integration = false   # Xin に進化/フィットネスのスケジュールを管理させる
```

### ツールリファレンス

#### cron_add

cron 式、コマンドまたはプロンプト、オプションの説明で新しい cron ジョブを追加。

```json
{
  "name": "cron_add",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 2 * * *",
    "action": "shell",
    "command": "tar czf /tmp/workspace-$(date +%Y%m%d).tar.gz /home/user/workspace",
    "description": "Daily workspace backup at 2 AM"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `name` | `string` | はい | -- | cron ジョブの一意な名前 |
| `schedule` | `string` | はい | -- | cron 式（5 フィールド: 分 時 日 月 曜日） |
| `action` | `string` | はい | -- | アクションタイプ: `"shell"`（コマンド実行）または `"agent"`（エージェントプロンプト実行） |
| `command` | `string` | 条件付き | -- | シェルコマンド（`action = "shell"` の場合に必須） |
| `prompt` | `string` | 条件付き | -- | エージェントプロンプト（`action = "agent"` の場合に必須） |
| `description` | `string` | いいえ | -- | 人間可読な説明 |

#### cron_list

すべての登録済み cron ジョブをスケジュール、ステータス、次回実行時間とともにリスト。

```json
{
  "name": "cron_list",
  "arguments": {}
}
```

パラメーター不要。すべての cron ジョブのテーブルを返します。

#### cron_remove

名前または ID で cron ジョブを削除。

```json
{
  "name": "cron_remove",
  "arguments": {
    "name": "backup-workspace"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `name` | `string` | はい | -- | 削除する cron ジョブの名前または ID |

#### cron_update

既存の cron ジョブのスケジュール、コマンド、設定を更新。

```json
{
  "name": "cron_update",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 4 * * *",
    "description": "Daily workspace backup at 4 AM (shifted)"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `name` | `string` | はい | -- | 更新する cron ジョブの名前 |
| `schedule` | `string` | いいえ | -- | 新しい cron 式 |
| `command` | `string` | いいえ | -- | 新しいシェルコマンド |
| `prompt` | `string` | いいえ | -- | 新しいエージェントプロンプト |
| `description` | `string` | いいえ | -- | 新しい説明 |

#### cron_run

通常のスケジュール外で cron ジョブを即座に手動トリガー。

```json
{
  "name": "cron_run",
  "arguments": {
    "name": "daily-report"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `name` | `string` | はい | -- | トリガーする cron ジョブの名前 |

#### cron_runs

cron ジョブ実行の実行履歴とログを表示。タイムスタンプ、ステータス、出力を含む過去の実行を表示。

```json
{
  "name": "cron_runs",
  "arguments": {
    "name": "daily-report",
    "limit": 10
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `name` | `string` | いいえ | -- | ジョブ名でフィルタ。省略時はすべての最近の実行を表示。 |
| `limit` | `integer` | いいえ | `20` | 返す履歴エントリの最大数 |

#### schedule

自然言語の時間表現でワンショットまたは繰り返しタスクをスケジュール。生の cron 式より高レベルなインターフェース。

```json
{
  "name": "schedule",
  "arguments": {
    "when": "in 30 minutes",
    "action": "agent",
    "prompt": "Check if the deployment completed and report the status."
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `when` | `string` | はい | -- | 自然言語の時間表現（例: `"in 30 minutes"`、`"tomorrow at 9am"`、`"every Monday at 10:00"`） |
| `action` | `string` | はい | -- | アクションタイプ: `"shell"` または `"agent"` |
| `command` | `string` | 条件付き | -- | シェルコマンド（`"shell"` アクション用） |
| `prompt` | `string` | 条件付き | -- | エージェントプロンプト（`"agent"` アクション用） |

#### cron（レガシー）

後方互換性のためのレガシー cron エントリポイント。action 引数に基づいて適切な cron ツールにルーティング。

```json
{
  "name": "cron",
  "arguments": {
    "action": "list"
  }
}
```

#### xin

依存チェーンと条件付き実行を備えた高度なタスク自動化のための Xin スケジューリングエンジン。

```json
{
  "name": "xin",
  "arguments": {
    "action": "status"
  }
}
```

| パラメーター | 型 | 必須 | デフォルト | 説明 |
|-----------|------|----------|---------|-------------|
| `action` | `string` | はい | -- | アクション: `"status"`、`"tasks"`、`"run"`、`"pause"`、`"resume"` |

### cron 式のフォーマット

PRX は標準の 5 フィールド cron 式を使用:

```
┌───────────── 分 (0-59)
│ ┌───────────── 時 (0-23)
│ │ ┌───────────── 日 (1-31)
│ │ │ ┌───────────── 月 (1-12)
│ │ │ │ ┌───────────── 曜日 (0-7, 0 と 7 = 日曜)
│ │ │ │ │
* * * * *
```

**例:**

| 式 | 説明 |
|-----------|-------------|
| `0 9 * * *` | 毎日 9:00 AM |
| `*/15 * * * *` | 15 分ごと |
| `0 9 * * 1-5` | 平日の 9:00 AM |
| `0 0 1 * *` | 毎月 1 日の深夜 |
| `30 8,12,18 * * *` | 毎日 8:30、12:30、18:30 |

### Xin エンジン

Xin エンジンは単純な cron タイミングを超えた高度なタスクスケジューラーです:

- **依存チェーン**: タスクは他のタスクの正常完了に依存可能
- **条件付き実行**: 指定された条件が満たされた場合のみタスクを実行
- **組み込みタスク**: `builtin_tasks = true` の場合、システムメンテナンスタスク（ハートビート、メモリハイジーン、ログローテーション）が自動登録
- **進化統合**: `evolution_integration = true` の場合、Xin が自己進化とフィットネスチェックのスケジュールを管理
- **古いタスクの検出**: `stale_timeout_minutes` を超えて実行中のタスクは古いとマークされクリーンアップ可能
- **並行実行**: 複数タスクを並列実行可能、`max_concurrent` で制限

### 使用方法

#### CLI cron 管理

```bash
# すべての cron ジョブをリスト
prx cron list

# 新しい cron ジョブを追加
prx cron add --name "check-updates" --schedule "0 */6 * * *" --action agent --prompt "Check for package updates"

# ジョブを手動トリガー
prx cron run daily-report

# 実行履歴を表示
prx cron runs --name daily-report --limit 5

# ジョブを削除
prx cron remove check-updates
```

#### Xin ステータス

```bash
# Xin エンジンのステータスを確認
prx xin status

# すべての Xin タスクをリスト
prx xin tasks
```

### セキュリティ

#### シェルコマンドのサンドボックス

`action = "shell"` の cron ジョブは `shell` ツールと同じサンドボックスで実行されます。設定されたサンドボックスバックエンド（Landlock、Firejail、Bubblewrap、Docker）がスケジュールされたコマンドに適用されます。

#### エージェントプロンプトの安全性

`action = "agent"` の cron ジョブは設定されたプロンプトで新しいエージェントセッションを起動します。エージェントセッションはデーモンのセキュリティポリシー、ツール制限、リソース制限を継承します。

#### ポリシーエンジン

cron ツールはセキュリティポリシーエンジンの管理下にあります:

```toml
[security.tool_policy.groups]
automation = "allow"

[security.tool_policy.tools]
cron_add = "supervised"    # 新しいジョブの追加に承認を要求
cron_remove = "supervised" # ジョブの削除に承認を要求
cron_run = "allow"         # 手動トリガーを許可
```

#### 監査ログ

すべての cron 操作が監査ログに記録されます: ジョブの作成、変更、削除、手動トリガー、実行結果。

#### リソース制限

スケジュールタスクはデーモンのリソース制限を共有します。Xin エンジンの `max_concurrent` 設定により、同時タスクが多すぎることによるリソース枯渇を防ぎます。

### 関連

- [cron システム](/ja/prx/cron/) -- アーキテクチャと組み込みタスク
- [cron ハートビート](/ja/prx/cron/#heartbeat) -- ヘルスモニタリング
- [cron タスク](/ja/prx/cron/#tasks) -- 組み込みメンテナンスタスク
- [自己進化](/ja/prx/self-evolution/) -- Xin 進化統合
- [シェル実行](#shell) -- シェルベース cron ジョブのサンドボックス
- [設定リファレンス](/ja/prx/config/reference) -- `[cron]` と `[xin]` 設定
- [ツール概要](/ja/prx/tools/) -- 全ツールとレジストリシステム
