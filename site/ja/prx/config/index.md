---
title: 設定
description: PRX の設定システムの概要 -- TOML ベースの設定、ホットリロード、分割ファイル、CLI ツール、スキーマエクスポート。
---
# 設定

PRX はホットリロード対応の TOML ベースの設定システムを使用しています。すべての設定は単一のファイル（オプションで分割フラグメント付き）に格納され、ほとんどの変更はデーモンを再起動することなく即座に反映されます。

## 設定ファイルの場所

主要な設定ファイルは以下の場所にあります：

```
~/.openprx/config.toml
```

PRX は以下の順序で設定ディレクトリを解決します：

1. `OPENPRX_CONFIG_DIR` 環境変数（設定されている場合）
2. `OPENPRX_WORKSPACE` 環境変数（設定されている場合）
3. アクティブワークスペースマーカー（`~/.openprx/active_workspace.toml`）
4. `~/.openprx/`（デフォルト）

ワークスペースディレクトリ（メモリ、セッション、データが保存される場所）はデフォルトで `~/.openprx/workspace/` です。

## TOML フォーマット

PRX の設定は [TOML](https://toml.io/) を使用します -- 最小限で人間が読みやすい形式です。以下は最小限の動作する設定です：

```toml
# プロバイダーとモデルの選択
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# API キー（または ANTHROPIC_API_KEY 環境変数を使用）
api_key = "sk-ant-..."

# メモリバックエンド
[memory]
backend = "sqlite"
auto_save = true

# ゲートウェイサーバー
[gateway]
port = 16830
host = "127.0.0.1"
```

## 設定セクション

設定は以下のトップレベルセクションで構成されています：

| セクション | 目的 |
|---------|---------|
| *（トップレベル）* | デフォルトプロバイダー、モデル、温度、API キー |
| `[gateway]` | HTTP ゲートウェイ: ホスト、ポート、ペアリング、レート制限 |
| `[channels_config]` | メッセージングチャネル: Telegram、Discord、Slack など |
| `[channels_config.telegram]` | Telegram ボット設定 |
| `[channels_config.discord]` | Discord ボット設定 |
| `[memory]` | メモリバックエンドとエンベディング設定 |
| `[router]` | ヒューリスティック LLM ルーターと Automix |
| `[security]` | サンドボックス、リソース制限、監査ログ |
| `[autonomy]` | 自律性レベルとツールスコープルール |
| `[observability]` | メトリクスとトレーシングバックエンド |
| `[mcp]` | Model Context Protocol サーバー統合 |
| `[browser]` | ブラウザ自動化ツール設定 |
| `[web_search]` | Web 検索とフェッチツール設定 |
| `[xin]` | Xin 自律タスクエンジン |
| `[reliability]` | リトライとフォールバックプロバイダーチェーン |
| `[cost]` | 支出制限とモデル料金 |
| `[cron]` | スケジュールジョブ定義 |
| `[self_system]` | 自己進化エンジン制御 |
| `[proxy]` | HTTP/HTTPS/SOCKS5 プロキシ設定 |
| `[secrets]` | 暗号化クレデンシャルストア |
| `[auth]` | 外部クレデンシャルインポート（Codex CLI など） |
| `[storage]` | 永続ストレージプロバイダー |
| `[tunnel]` | パブリックトンネル公開 |
| `[nodes]` | リモートノードプロキシ設定 |

フィールドごとの詳細なドキュメントについては、[設定リファレンス](/ja/prx/config/reference)を参照してください。

## 分割設定ファイル

複雑なデプロイメントの場合、PRX は `config.toml` の隣にある `config.d/` ディレクトリ内のフラグメントファイルへの設定分割をサポートしています：

```
~/.openprx/
  config.toml          # メイン設定（トップレベル + オーバーライド）
  config.d/
    channels.toml      # [channels_config] セクション
    memory.toml        # [memory] と [storage] セクション
    security.toml      # [security] と [autonomy] セクション
    agents.toml        # [agents] と [sessions_spawn] セクション
    identity.toml      # [identity] と [identity_bindings] セクション
    network.toml       # [gateway]、[tunnel]、[proxy] セクション
    scheduler.toml     # [scheduler]、[cron]、[heartbeat] セクション
```

フラグメントファイルは `config.toml` の上にマージされます（フラグメントが優先）。ファイルはアルファベット順に読み込まれます。

## 編集方法

### 対話型ウィザード

オンボーディングウィザードがプロバイダー選択、チャネルセットアップ、メモリ設定を案内します：

```bash
prx init
```

### CLI 設定コマンド

コマンドラインから設定を確認・変更します：

```bash
# 現在の設定を表示
prx config show

# 特定の値を編集
prx config set default_provider anthropic
prx config set default_model "anthropic/claude-sonnet-4-6"

# 手動リロードをトリガー
prx config reload
```

### 直接編集

任意のテキストエディターで `~/.openprx/config.toml` を開きます。変更はファイルウォッチャーによって自動的に検出され、1 秒以内に適用されます（[ホットリロード](#hot-reload)を参照）。

### スキーマエクスポート

エディターの自動補完と検証用に、完全な設定スキーマを JSON Schema としてエクスポートします：

```bash
prx config schema
```

これにより、VS Code、IntelliJ、または TOML スキーマ検証をサポートする任意のエディターで使用できる JSON Schema ドキュメントが出力されます。

## ホットリロード

ほとんどの設定変更は PRX を再起動せずに即座に適用されます。ファイルウォッチャーは 1 秒のデバウンスウィンドウを使用し、パースが成功するとライブ設定をアトミックにスワップします。新しいファイルに構文エラーがある場合、前の設定が保持され、警告がログに記録されます。

再起動が必要な項目の詳細については、[ホットリロード](#hot-reload)を参照してください。

## 次のステップ

- [設定リファレンス](/ja/prx/config/reference) -- フィールドごとの詳細なドキュメント
- [ホットリロード](#hot-reload) -- ライブで変更される項目と再起動が必要な項目
- [環境変数](#environment) -- 環境変数、API キー、`.env` サポート
- [LLM プロバイダー](/ja/prx/providers/) -- プロバイダー固有の設定

---

## ホットリロード {#hot-reload}

PRX はほとんどの設定変更のホットリロードをサポートしています。`config.toml`（または `config.d/` 内の任意のフラグメント）を編集すると、変更は数秒以内に検出・適用されます -- 再起動は不要です。

### 仕組み

PRX はライブ設定更新に 3 層のメカニズムを使用しています：

1. **ファイルウォッチャー** -- `notify` ファイルシステムウォッチャーが設定ディレクトリ（`config.toml` と `config.d/` ツリー全体の両方）の書き込みイベントを監視します。

2. **デバウンス** -- イベントは 1 秒のウィンドウでデバウンスされ、連続する高速な書き込み（例: 書き込み後にリネームするエディター）を統合します。

3. **アトミックスワップ** -- 変更を検出すると、PRX は：
   - 新しい設定の SHA-256 フィンガープリントを計算
   - 前回の既知のフィンガープリントと比較（同一の場合はスキップ）
   - 新しい TOML を `Config` 構造体にパース
   - 成功時: `ArcSwap` を介して新しい設定をアトミックに公開（ロックフリー）
   - 失敗時: 前の設定を保持し、警告をログに記録

`SharedConfig` 型（`Arc<ArcSwap<Config>>`）は、設定を読み取るすべてのコンポーネントが、競合ゼロで一貫性のあるスナップショットを取得することを保証します。リーダーは `.load_full()` を呼び出して `Arc<Config>` スナップショットを取得し、使用中に設定がスワップされても有効性が保たれます。

### ホットリロード可能な項目

以下の変更は即座に反映されます（約 1 秒以内）：

| カテゴリ | 例 |
|----------|---------|
| **プロバイダー設定** | `default_provider`, `default_model`, `default_temperature`, `api_key`, `api_url` |
| **チャネル設定** | Telegram の `allowed_users`、Discord の `mention_only`、Slack の `channel_id` など |
| **メモリ設定** | `backend`, `auto_save`, `embedding_provider`、保持期間 |
| **ルーター設定** | `enabled`、重み（`alpha`/`beta`/`gamma`/`delta`/`epsilon`）、Automix 閾値 |
| **セキュリティ設定** | サンドボックスバックエンド、リソース制限、監査設定 |
| **自律性設定** | スコープルール、自律性レベル |
| **MCP 設定** | サーバー定義、タイムアウト、ツール許可リスト |
| **Web 検索設定** | `enabled`, `provider`, `max_results` |
| **ブラウザ設定** | `enabled`, `allowed_domains` |
| **Xin 設定** | `enabled`, `interval_minutes`、タスク制限 |
| **コスト設定** | `daily_limit_usd`, `monthly_limit_usd`、料金 |
| **信頼性設定** | `max_retries`, `fallback_providers` |
| **可観測性設定** | `backend`、OTLP エンドポイント |
| **プロキシ設定** | プロキシ URL、no-proxy リスト、スコープ |

### 再起動が必要な項目

少数の設定は起動時にバインドされ、ランタイムで変更できません：

| 設定 | 理由 |
|---------|--------|
| `[gateway] host` | TCP リスナーは起動時に 1 回バインドされる |
| `[gateway] port` | TCP リスナーは起動時に 1 回バインドされる |
| `[tunnel]` 設定 | トンネル接続は起動時に確立される |
| チャネルボットトークン | ボット接続（Telegram ロングポーリング、Discord ゲートウェイ、Slack ソケット）は 1 回初期化される |

これらの設定では、PRX デーモンを再起動する必要があります：

```bash
# systemd サービスとして実行している場合
sudo systemctl restart prx

# フォアグラウンドで実行している場合
# Ctrl+C で停止し、再度起動
prx
```

### CLI リロードコマンド

ファイルを編集せずに設定の手動リロードをトリガーできます：

```bash
prx config reload
```

これはファイルウォッチャーが変更を検出するのと同等です。設定ファイルを再読み込み・再パースし、ライブ設定をアトミックにスワップします。以下の場合に便利です：

- ファイルを変更したがウォッチャーがイベントを見逃した場合（稀）
- 環境変数の更新後にリロードを強制したい場合
- 設定変更をスクリプト化している場合

### エラーハンドリング

新しい設定ファイルにエラーが含まれている場合：

- **TOML 構文エラー** -- パーサーがファイルを拒否します。前の設定が保持されます。パースエラーの詳細を含む警告がログに記録されます。
- **無効なフィールド値** -- バリデーションが `confidence_threshold > 1.0` や Automix 有効時の空の `premium_model_id` などの問題を検出します。前の設定が保持されます。
- **ファイルの欠落** -- `config.toml` が削除された場合、ウォッチャーはエラーをログに記録しますが、メモリ内の設定は引き続き動作します。

すべてのエラーケースで、PRX は最後の正常な設定で動作を継続します。データの損失やサービスの中断は発生しません。

### リロードの監視

`HotReloadManager` はリロード成功ごとにインクリメントされる単調な `reload_version` カウンターを保持しています。ゲートウェイのステータスエンドポイントで現在のバージョンを確認できます：

```bash
curl http://localhost:16830/api/status
```

レスポンスには現在のリロード回数が含まれ、変更が適用されたことを確認できます。

### 分割ファイルのリロード

分割設定ファイル（`config.d/*.toml`）を使用する場合、ウォッチャーは `config.d/` ディレクトリ全体を再帰的に監視します。任意の `.toml` フラグメントへの変更は、すべての設定の完全な再マージとリロードをトリガーします。つまり：

- `config.d/channels.toml` を編集すると、設定全体がリロードされます（チャネルだけではない）
- フラグメントファイルの追加や削除はリロードをトリガーします
- マージ順序はファイル名のアルファベット順で、フラグメントが `config.toml` より優先されます

---

## 環境変数 {#environment}

PRX は API キー、設定パス、ランタイムオーバーライドのために環境変数を読み取ります。環境変数は、API キーのようなセキュリティに敏感なフィールドについて `config.toml` の値より優先されます。

### 設定パス

| 変数 | デフォルト | 説明 |
|----------|---------|-------------|
| `OPENPRX_CONFIG_DIR` | `~/.openprx` | 設定ディレクトリをオーバーライド。PRX はこのディレクトリ内の `config.toml` と `config.d/` を参照 |
| `OPENPRX_WORKSPACE` | `~/.openprx/workspace` | ワークスペースディレクトリ（メモリ、セッション、データ）をオーバーライド |

`OPENPRX_CONFIG_DIR` が設定されている場合、`OPENPRX_WORKSPACE` とアクティブワークスペースマーカーより優先されます。

設定ディレクトリの解決順序：

1. `OPENPRX_CONFIG_DIR`（最高優先度）
2. `OPENPRX_WORKSPACE`
3. アクティブワークスペースマーカー（`~/.openprx/active_workspace.toml`）
4. `~/.openprx/`（デフォルト）

### プロバイダー API キー

各プロバイダーには専用の環境変数があります。PRX は `config.toml` の `api_key` フィールドにフォールバックする前にこれらをチェックします。

#### 主要プロバイダー

| 変数 | プロバイダー |
|----------|----------|
| `ANTHROPIC_API_KEY` | Anthropic (Claude) |
| `OPENAI_API_KEY` | OpenAI |
| `GEMINI_API_KEY` | Google Gemini |
| `GOOGLE_API_KEY` | Google Gemini（代替） |
| `OPENROUTER_API_KEY` | OpenRouter |
| `OLLAMA_API_KEY` | Ollama（通常は不要） |
| `GLM_API_KEY` | 智譜 GLM |
| `ZAI_API_KEY` | Z.AI |
| `MINIMAX_API_KEY` | Minimax |
| `MOONSHOT_API_KEY` | Moonshot |
| `DASHSCOPE_API_KEY` | Alibaba Qwen (DashScope) |

#### OAuth トークン

一部のプロバイダーは API キーに加えて（または代わりに）OAuth 認証をサポートしています：

| 変数 | プロバイダー | 説明 |
|----------|----------|-------------|
| `ANTHROPIC_OAUTH_TOKEN` | Anthropic | Claude Code OAuth トークン |
| `CLAUDE_CODE_ACCESS_TOKEN` | Anthropic | Claude Code アクセストークン（代替） |
| `CLAUDE_CODE_REFRESH_TOKEN` | Anthropic | 自動更新用の Claude Code リフレッシュトークン |
| `MINIMAX_OAUTH_TOKEN` | Minimax | Minimax OAuth アクセストークン |
| `MINIMAX_OAUTH_REFRESH_TOKEN` | Minimax | Minimax OAuth リフレッシュトークン |
| `MINIMAX_OAUTH_CLIENT_ID` | Minimax | OAuth クライアント ID オーバーライド |
| `MINIMAX_OAUTH_REGION` | Minimax | OAuth リージョン（`global` または `cn`） |
| `QWEN_OAUTH_TOKEN` | Qwen | Qwen OAuth アクセストークン |
| `QWEN_OAUTH_REFRESH_TOKEN` | Qwen | Qwen OAuth リフレッシュトークン |
| `QWEN_OAUTH_CLIENT_ID` | Qwen | Qwen OAuth クライアント ID オーバーライド |
| `QWEN_OAUTH_RESOURCE_URL` | Qwen | Qwen OAuth リソース URL オーバーライド |

#### 互換/サードパーティプロバイダー

| 変数 | プロバイダー |
|----------|----------|
| `GROQ_API_KEY` | Groq |
| `MISTRAL_API_KEY` | Mistral |
| `DEEPSEEK_API_KEY` | DeepSeek |
| `XAI_API_KEY` | xAI (Grok) |
| `TOGETHER_API_KEY` | Together AI |
| `FIREWORKS_API_KEY` | Fireworks AI |
| `PERPLEXITY_API_KEY` | Perplexity |
| `COHERE_API_KEY` | Cohere |
| `NVIDIA_API_KEY` | NVIDIA NIM |
| `VENICE_API_KEY` | Venice |
| `LLAMACPP_API_KEY` | llama.cpp server |
| `KIMI_CODE_API_KEY` | Kimi Code (Moonshot) |
| `QIANFAN_API_KEY` | Baidu Qianfan |
| `CLOUDFLARE_API_KEY` | Cloudflare AI |
| `VERCEL_API_KEY` | Vercel AI |

#### フォールバック

| 変数 | 説明 |
|----------|-------------|
| `API_KEY` | プロバイダー固有の変数が設定されていない場合に使用される汎用フォールバック |

### ツールとチャネルの変数

| 変数 | 説明 |
|----------|-------------|
| `BRAVE_API_KEY` | Brave Search API キー（`[web_search]` で `provider = "brave"` の場合） |
| `GITHUB_TOKEN` | GitHub パーソナルアクセストークン（スキルと統合で使用） |
| `GOOGLE_APPLICATION_CREDENTIALS` | Google Cloud ADC ファイルパス（サービスアカウント経由の Gemini） |

### ランタイム変数

| 変数 | 説明 |
|----------|-------------|
| `PRX_VERSION` | 報告されるバージョン文字列をオーバーライド |
| `PRX_AUTOSTART_CHANNELS` | `"1"` に設定すると起動時にチャネルリスナーを自動開始 |
| `PRX_EVOLUTION_CONFIG` | 進化設定パスをオーバーライド |
| `PRX_EVOLUTION_DEBUG_RAW` | 生の進化デバッグログを有効化 |

### 設定内の変数展開

PRX は `config.toml` 内で `${VAR_NAME}` 構文をネイティブに展開**しません**。ただし、以下のアプローチで環境変数の置換を実現できます：

#### 1. 環境変数を直接使用

API キーについて、PRX は対応する環境変数を自動的にチェックします。設定ファイルで参照する必要はありません：

```toml
# api_key 不要 -- PRX は ANTHROPIC_API_KEY を自動的にチェック
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
```

#### 2. シェルラッパーを使用

`envsubst` などを使用してテンプレートから `config.toml` を生成：

```bash
envsubst < config.toml.template > ~/.openprx/config.toml
```

#### 3. シークレット付き分割設定を使用

デプロイ時に環境変数から生成される別ファイルにシークレットを保持：

```bash
# シークレットフラグメントを生成
cat > ~/.openprx/config.d/secrets.toml << EOF
api_key = "$ANTHROPIC_API_KEY"

[channels_config.telegram]
bot_token = "$TELEGRAM_BOT_TOKEN"
EOF
```

### `.env` ファイルサポート

PRX は `.env` ファイルを自動的に読み込みません。`.env` ファイルサポートが必要な場合は、以下のアプローチのいずれかを使用してください：

#### systemd の場合

サービスユニットに `EnvironmentFile` を追加：

```ini
[Service]
EnvironmentFile=/opt/prx/.env
ExecStart=/usr/local/bin/prx
```

#### シェルラッパーの場合

PRX 起動前に `.env` ファイルをソース：

```bash
#!/bin/bash
set -a
source /opt/prx/.env
set +a
exec prx
```

#### direnv の場合

[direnv](https://direnv.net/) を使用する場合、作業ディレクトリに `.envrc` ファイルを配置：

```bash
# .envrc
export ANTHROPIC_API_KEY="sk-ant-..."
export TELEGRAM_BOT_TOKEN="123456:ABC-DEF..."
```

### セキュリティの推奨事項

- **API キーをバージョン管理にコミットしない**。環境変数または暗号化されたシークレットを使用してください。
- PRX の `[secrets]` サブシステムは `config.toml` 内の機密フィールドを ChaCha20-Poly1305 で暗号化します。`[secrets] encrypt = true` で有効化します（デフォルトで有効）。
- PRX に同梱される `.dockerignore` はコンテナビルドから `.env` と `.env.*` ファイルを除外します。
- 監査ログは API キーとトークンを自動的に秘匿化します。
- `OPENPRX_CONFIG_DIR` を共有ディレクトリに向ける場合、適切なファイルパーミッション（`chmod 600 config.toml`）を確認してください。
