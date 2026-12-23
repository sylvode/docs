---
title: クイックスタート
description: 5 分で PRX を起動します。インストール、LLM プロバイダーの設定、デーモンの起動、チャットまで。
---
# クイックスタート

このガイドでは、ゼロから PRX エージェントを起動するまでを 5 分以内で行います。

## ステップ 1: PRX のインストール

最新リリースをインストールします：

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/prx/main/install.sh | bash
```

インストールを確認します：

```bash
prx --version
```

::: tip
別のインストール方法（Cargo、ソースビルド、Docker）については、[インストールガイド](/ja/prx/getting-started/installation)を参照してください。
:::

## ステップ 2: オンボーディングウィザードの実行

オンボーディングウィザードが、LLM プロバイダー、API キー、初期設定を対話的に構成します：

```bash
prx init
```

ウィザードでは以下の手順を案内します：

1. **プロバイダーの選択** -- Anthropic、OpenAI、Ollama、OpenRouter など
2. **API キーの入力** -- 設定ファイルに安全に保存されます
3. **デフォルトモデルの選択** -- ウィザードがプロバイダーから利用可能なモデルを取得します
4. **メモリバックエンドの設定** -- Markdown（デフォルト）、SQLite、または PostgreSQL

ウィザード完了後、設定は `~/.openprx/config.toml` に保存されます。

::: info クイックセットアップ
プロバイダーとモデルが分かっている場合、対話型ウィザードをスキップできます：

```bash
prx init --provider anthropic --api-key sk-ant-... --model claude-sonnet-4-20250514
```

すべてのオプションについては、[オンボーディングウィザード](#onboarding)を参照してください。
:::

## ステップ 3: デーモンの起動

PRX デーモンをバックグラウンドで起動します。デーモンはエージェントランタイム、ゲートウェイ API、および設定済みのすべてのチャネルを管理します：

```bash
prx daemon
```

デフォルトでは、デーモンは `127.0.0.1:3120` でリッスンします。ホストとポートをカスタマイズできます：

```bash
prx daemon --host 0.0.0.0 --port 8080
```

::: tip サービスとして実行
本番環境のデプロイでは、PRX をシステムサービスとしてインストールして、起動時に自動的に開始されるようにします：

```bash
prx service install
```

これにより systemd ユニット（Linux）または launchd plist（macOS）が作成されます。詳細は [prx service](/ja/prx/cli/#service) を参照してください。
:::

## ステップ 4: PRX とチャット

ターミナルで直接対話型チャットセッションを開きます：

```bash
prx chat
```

これにより実行中のデーモンに接続し、設定済みの LLM と会話できる REPL が開きます。メッセージを入力して Enter を押してください：

```
You: What can you help me with?
PRX: I can help you with a wide range of tasks...
```

単一セッションのプロバイダーとモデルを指定することもできます：

```bash
prx chat --provider ollama --model llama3.2
```

`Ctrl+C` を押すか `/quit` と入力するとチャットを終了します。

## ステップ 5: チャネルの接続

PRX は 19 のメッセージングチャネルをサポートしています。接続するには、`~/.openprx/config.toml` ファイルにチャネルの設定を追加します。

例えば、Telegram ボットを接続する場合：

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["your_telegram_username"]
```

その後、デーモンを再起動して新しいチャネルを有効にします：

```bash
prx daemon
```

またはチャネル管理コマンドを使用します：

```bash
prx channel add telegram
```

対応するすべてのプラットフォームとその設定については、[チャネル概要](/ja/prx/channels/)を参照してください。

## ステップ 6: ステータスの確認

PRX インスタンスの現在の状態を確認します：

```bash
prx status
```

表示される情報：

- **バージョン** とバイナリパス
- **ワークスペース** ディレクトリ
- **設定** ファイルの場所
- **プロバイダー** と使用中のモデル
- **アクティブなチャネル** とその接続状態
- **メモリバックエンド** と統計情報
- **稼働時間** とリソース使用状況

出力例：

```
PRX Status

Version:     0.3.0
Workspace:   /home/user/.local/share/prx
Config:      /home/user/.openprx/config.toml
Provider:    anthropic (claude-sonnet-4-20250514)
Memory:      markdown (/home/user/.local/share/prx/memory)
Channels:    telegram (connected), cli (active)
Gateway:     http://127.0.0.1:3120
Uptime:      2h 15m
```

## 次のステップ

PRX が起動したら、残りのドキュメントを探索してください：

| トピック | 説明 |
|-------|-------------|
| [オンボーディングウィザード](#onboarding) | すべてのオンボーディングオプションの詳細 |
| [チャネル](/ja/prx/channels/) | Telegram、Discord、Slack、その他 16 のプラットフォームへの接続 |
| [プロバイダー](/ja/prx/providers/) | LLM プロバイダーの設定と切り替え |
| [ツール](/ja/prx/tools/) | 46 以上の組み込みツールの紹介 |
| [自己進化](/ja/prx/self-evolution/) | L1/L2/L3 進化システムについて |
| [設定](/ja/prx/config/) | すべてのオプションを含む完全な設定リファレンス |
| [CLI リファレンス](/ja/prx/cli/) | 完全なコマンドリファレンス |

---

## オンボーディングウィザード {#onboarding}

`prx init` コマンドは、プロバイダー選択、API キー入力、モデル選択、メモリバックエンドのセットアップを案内して、初期設定ファイルを作成します。PRX を初めて設定する際に推奨される方法です。

### オンボーディングの動作

`prx init` を実行すると、ウィザードは以下のステップを実行します：

1. **LLM プロバイダーの選択** -- サポートされている 9 つのプロバイダー（Anthropic、OpenAI、Google Gemini、Ollama、OpenRouter など）から選択するよう案内します
2. **API キーの保存** -- プロバイダーの認証情報を設定ファイルに安全に書き込みます
3. **利用可能なモデルの取得** -- プロバイダー API にクエリして、アクセス可能なモデルの一覧を表示します
4. **デフォルトモデルの設定** -- デフォルトで使用するモデルを選択できます
5. **メモリバックエンドの設定** -- Markdown（ファイルベース）、SQLite、PostgreSQL から選択します
6. **設定ファイルの書き込み** -- 設定を反映した `~/.openprx/config.toml` を作成します

オンボーディング後、`prx daemon` または `prx chat` で PRX を実行する準備が整います。

### 対話型モード

デフォルトのオンボーディングは必要最小限の質問のみを行うクイックセットアップです。すべての設定セクションを案内する完全な対話型ウィザードを実行するには、`--interactive` フラグを使用します：

```bash
prx init --interactive
```

対話型ウィザードには以下の追加設定が含まれます：

- ゲートウェイのホストとポート設定
- チャネルの事前設定（Telegram、Discord など）
- セキュリティと自律性レベル
- ワークスペースディレクトリ
- 可観測性の設定

### クイックセットアップ（デフォルト）

デフォルトの `prx init` は簡略化されたクイックセットアップを実行します：

```bash
prx init
```

プロバイダー、API キー、モデルのみを質問します。その他の設定はすべてデフォルト値が使用されます。

#### フラグ付きクイックセットアップ

フラグを指定して対話型プロンプトを完全にスキップできます：

```bash
prx init \
  --provider anthropic \
  --api-key sk-ant-api03-xxxxxxxxxxxx \
  --model claude-sonnet-4-20250514
```

利用可能なフラグ：

| フラグ | 説明 | 例 |
|------|-------------|---------|
| `--provider` | LLM プロバイダー名 | `anthropic`, `openai`, `ollama`, `openrouter` |
| `--api-key` | プロバイダーの API キーまたは認証情報 | `sk-ant-...`, `sk-...` |
| `--model` | デフォルトモデルの識別子 | `claude-sonnet-4-20250514`, `gpt-4o` |
| `--memory` | メモリバックエンド | `markdown`, `sqlite`, `postgres` |
| `--interactive` | 完全な対話型ウィザードを実行 | （値なし） |
| `--channels-only` | チャネル修復ウィザードのみ再実行 | （値なし） |

#### 使用例

**Anthropic Claude（デフォルト設定）：**

```bash
prx init --provider anthropic --api-key "$ANTHROPIC_API_KEY"
```

**ローカル Ollama（API キー不要）：**

```bash
prx init --provider ollama --model llama3.2
```

**OpenRouter で特定のモデルを指定：**

```bash
prx init --provider openrouter --api-key "$OPENROUTER_API_KEY" --model anthropic/claude-sonnet-4-20250514
```

**OpenAI と SQLite メモリ：**

```bash
prx init --provider openai --api-key "$OPENAI_API_KEY" --model gpt-4o --memory sqlite
```

### 設定ファイル

オンボーディングウィザードは以下に設定を書き込みます：

```
~/.openprx/config.toml
```

Linux では XDG Base Directory 仕様に従います。macOS では `XDG_CONFIG_HOME` が設定されていない限り `~/Library/Application Support/prx/prx.toml` を使用します。

#### 生成される設定ファイルの例

`prx init --provider anthropic --model claude-sonnet-4-20250514` を実行した後、生成される設定は以下のようになります：

```toml
# PRX Configuration
# Generated by: prx init

# ── Provider ──────────────────────────────────────────────
default_provider = "anthropic"
default_model = "claude-sonnet-4-20250514"
default_temperature = 0.7
api_key = "sk-ant-api03-xxxxxxxxxxxx"

# ── Workspace ─────────────────────────────────────────────
workspace_dir = "~/.local/share/prx"

# ── Memory ────────────────────────────────────────────────
[memory]
backend = "markdown"
# path defaults to workspace_dir/memory

# ── Gateway ───────────────────────────────────────────────
[gateway]
host = "127.0.0.1"
port = 3120

# ── Channels ──────────────────────────────────────────────
[channels_config]
cli = true

# ── Security ──────────────────────────────────────────────
[security]
autonomy = "supervised"
```

このファイルはいつでも編集できます。PRX は[ホットリロード](/ja/prx/config/#hot-reload)をサポートしています -- ほとんどの変更はデーモンを再起動することなく反映されます。

#### 設定セクション

設定ファイルは以下のトップレベルセクションをサポートしています：

| セクション | 目的 |
|---------|---------|
| `default_provider` | デフォルトで使用する LLM プロバイダー |
| `default_model` | デフォルトで使用するモデル |
| `api_key` | プロバイダーの API 認証情報 |
| `[memory]` | メモリバックエンドとストレージ設定 |
| `[gateway]` | HTTP/WebSocket ゲートウェイ設定 |
| `[channels_config]` | メッセージングチャネル設定 |
| `[channels_config.telegram]` | Telegram ボット設定 |
| `[channels_config.discord]` | Discord ボット設定 |
| `[security]` | 自律性レベル、サンドボックス、ポリシー |
| `[router]` | LLM ルーティング戦略 |
| `[self_system]` | 自己進化パイプライン設定 |
| `[observability]` | メトリクス、トレーシング、ロギング |
| `[cron]` | スケジュールタスク設定 |
| `[plugins]` | WASM プラグインのパスと設定 |

利用可能なすべてのオプションについては、[完全な設定リファレンス](/ja/prx/config/reference)を参照してください。

### オンボーディング後の検証

オンボーディング後、診断コマンドを実行してすべてが正しく設定されているか確認します：

```bash
prx doctor
```

doctor コマンドは以下をチェックします：

- **設定ファイル** -- TOML 構文と必須フィールドの検証
- **プロバイダー接続** -- プロバイダーへのクエリで API キーをテスト
- **モデルの利用可能性** -- 選択したモデルがアクセス可能であることを確認
- **メモリバックエンド** -- ストレージバックエンドが書き込み可能であることを検証
- **システム依存関係** -- オプションのツール（git、docker など）を確認
- **ネットワーク** -- 設定されたサービスへの接続をテスト

出力例：

```
PRX Doctor

  Config file .............. OK  (~/.openprx/config.toml)
  Provider (anthropic) ..... OK  (authenticated)
  Model .................... OK  (claude-sonnet-4-20250514)
  Memory (markdown) ........ OK  (writable)
  Gateway port (3120) ...... OK  (available)
  Git ...................... OK  (2.43.0)
  Docker ................... WARN (not installed -- sandbox features limited)

All critical checks passed.
```

#### doctor サブコマンド

doctor にはターゲットを絞った診断のためのサブコマンドもあります：

```bash
# すべてのプロバイダーのモデルカタログを調査
prx doctor models

# 特定のプロバイダーのモデルを調査
prx doctor models --provider anthropic
```

### チャネル修復ウィザード

既にオンボーディングを完了しており、チャネル設定の追加や修正を行いたい場合は、`--channels-only` フラグを使用します：

```bash
prx init --channels-only
```

これによりプロバイダーとモデルの設定をスキップし、直接チャネル設定に進みます。

### オンボーディングの再実行

`prx init` はいつでも再実行できます。ウィザードは既存の設定を検出し、ゼロからの上書きではなく更新を提案します。既存のチャネル設定、メモリデータ、カスタム設定は保持されます。

### 次のステップ

- [クイックスタート](/ja/prx/getting-started/quickstart) -- デーモンの起動とチャット
- [チャネル](/ja/prx/channels/) -- メッセージングプラットフォームの接続
- [設定リファレンス](/ja/prx/config/reference) -- すべての設定オプションの完全なリスト
