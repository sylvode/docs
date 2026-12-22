---
title: LLM プロバイダー
description: 機能マトリックス、設定、フォールバックチェーン、ルーティングを含む PRX がサポートする 9 以上の LLM プロバイダーの概要
---
# LLM プロバイダー

PRX は**プロバイダー**を通じて大規模言語モデルに接続します。プロバイダーは `Provider` トレイトを実装するプラガブルなバックエンドで、特定の LLM API に対する認証、リクエストフォーマット、ストリーミング、エラー分類を処理します。

PRX には 9 つの組み込みプロバイダー、サードパーティサービス用の OpenAI 互換エンドポイント、フォールバックチェーンとインテリジェントルーティングのインフラが同梱されています。

## 機能マトリックス

| プロバイダー | 主要モデル | ストリーミング | ビジョン | ツール使用 | OAuth | セルフホスト |
|----------|-----------|-----------|--------|----------|-------|-------------|
| [Anthropic](#anthropic) | Claude Opus 4, Claude Sonnet 4 | あり | あり | あり | あり（Claude Code） | なし |
| [OpenAI](#openai) | GPT-4o, o1, o3 | あり | あり | あり | なし | なし |
| [Google Gemini](#google-gemini) | Gemini 2.0 Flash, Gemini 1.5 Pro | あり | あり | あり | あり（Gemini CLI） | なし |
| [OpenAI Codex](/ja/prx/providers/local-and-coding#openai-codex) | Codex モデル | あり | なし | あり | あり | なし |
| [GitHub Copilot](/ja/prx/providers/local-and-coding#github-copilot) | Copilot Chat モデル | あり | なし | あり | あり（Device Flow） | なし |
| [Ollama](/ja/prx/providers/local-and-coding#ollama) | Llama 3, Mistral, Qwen, 任意の GGUF | あり | モデル依存 | あり | なし | あり |
| [AWS Bedrock](#aws-bedrock) | Claude, Titan, Llama | あり | モデル依存 | モデル依存 | AWS IAM | なし |
| [GLM](#glm) | GLM-4, Zhipu, Minimax, Moonshot, Qwen, Z.AI | あり | モデル依存 | モデル依存 | あり（Minimax/Qwen） | なし |
| [OpenRouter](#openrouter) | 複数ベンダーの 200 以上のモデル | あり | モデル依存 | モデル依存 | なし | なし |
| [カスタム互換](/ja/prx/providers/local-and-coding#custom-compatible) | 任意の OpenAI 互換 API | あり | エンドポイント依存 | エンドポイント依存 | なし | あり |

## クイック設定

プロバイダーは `~/.config/prx/config.toml`（または `~/.prx/config.toml`）で設定します。最低限、デフォルトプロバイダーを設定し API キーを提供します:

```toml
# デフォルトプロバイダーとモデルを選択
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# API キー（ANTHROPIC_API_KEY 環境変数でも設定可能）
api_key = "sk-ant-..."
```

Ollama のようなセルフホストプロバイダーの場合、エンドポイントを指定します:

```toml
default_provider = "ollama"
default_model = "llama3:70b"
api_url = "http://localhost:11434"
```

各プロバイダーは以下の順序で API キーを解決します:

1. `config.toml` の `api_key` フィールド
2. プロバイダー固有の環境変数（例: `ANTHROPIC_API_KEY`、`OPENAI_API_KEY`）
3. 汎用の `API_KEY` 環境変数

サポートされる変数の完全なリストは[環境変数](/ja/prx/config/#environment)を参照してください。

## ReliableProvider によるフォールバックチェーン

PRX はプロバイダー呼び出しを `ReliableProvider` レイヤーでラップし、以下を提供します:

- **自動リトライ** -- 一時的な障害（5xx、429 レート制限、ネットワークタイムアウト）に対する指数バックオフ付きリトライ
- **フォールバックチェーン** -- プライマリプロバイダーが失敗した場合、リクエストは自動的にチェーン内の次のプロバイダーにルーティング
- **リトライ不要エラーの検出** -- 無効な API キー（401/403）や不明なモデル（404）などのクライアントエラーはリトライを無駄にせず即座に失敗

信頼性を `[reliability]` セクションで設定:

```toml
[reliability]
max_retries = 3
fallback_providers = ["openai", "gemini"]
```

プライマリプロバイダー（例: Anthropic）が一時的なエラーを返した場合、PRX はバックオフ付きで最大 `max_retries` 回リトライします。すべてのリトライが尽きると、最初のフォールバックプロバイダーに移行します。成功するレスポンスが得られるかすべてのプロバイダーが尽きるまでフォールバックチェーンは続行されます。

### エラー分類

ReliableProvider はエラーを 2 つのカテゴリに分類します:

- **リトライ可能**: HTTP 5xx、429（レート制限）、408（タイムアウト）、ネットワークエラー
- **リトライ不可**: HTTP 4xx（429/408 を除く）、無効な API キー、不明なモデル、不正なレスポンス

リトライ不可エラーはリトライをスキップし、即座に次のプロバイダーに移行して、レイテンシの無駄を回避します。

## ルーター統合

高度なマルチモデルセットアップのために、PRX はリクエストごとに最適なプロバイダーとモデルを選択するヒューリスティック LLM ルーターをサポートします:

- **機能スコアリング** -- クエリの複雑さとモデルの強みをマッチング
- **Elo レーティング** -- 時間経過に伴うモデルパフォーマンスを追跡
- **コスト最適化** -- シンプルなクエリにはより安価なモデルを優先
- **レイテンシ重み付け** -- レスポンス時間を考慮
- **KNN セマンティックルーティング** -- 類似度ベースのルーティングのために過去のクエリエンベディングを使用
- **Automix エスカレーション** -- 安価なモデルで開始し、信頼度が低い場合にプレミアムモデルにエスカレーション

```toml
[router]
enabled = true
knn_enabled = true

[router.automix]
enabled = true
confidence_threshold = 0.7
premium_model_id = "anthropic/claude-sonnet-4-6"
```

詳細は[ルーター設定](/ja/prx/router/)を参照してください。

## プロバイダーページ

- [Anthropic（Claude）](#anthropic)
- [OpenAI](#openai)
- [Google Gemini](#google-gemini)
- [OpenAI Codex](/ja/prx/providers/local-and-coding#openai-codex)
- [GitHub Copilot](/ja/prx/providers/local-and-coding#github-copilot)
- [Ollama](/ja/prx/providers/local-and-coding#ollama)
- [AWS Bedrock](#aws-bedrock)
- [GLM（Zhipu / Minimax / Moonshot / Qwen / Z.AI）](#glm)
- [OpenRouter](#openrouter)
- [カスタム互換エンドポイント](/ja/prx/providers/local-and-coding#custom-compatible)

---

## Anthropic {#anthropic}

> Anthropic Messages API を通じて Claude モデル（Opus、Sonnet、Haiku）にアクセスします。ネイティブツール使用、ビジョン、プロンプトキャッシング、OAuth トークン自動更新をサポートしています。

### 前提条件

- [console.anthropic.com](https://console.anthropic.com/) から取得した Anthropic API キー、**または**
- Claude Code OAuth トークン（`~/.claude/.credentials.json` から自動検出）

### クイックセットアップ

#### 1. API キーの取得

1. [console.anthropic.com](https://console.anthropic.com/) でサインアップ
2. ダッシュボードの **API Keys** に移動
3. **Create Key** をクリックしてキーをコピー（`sk-ant-` で始まります）

#### 2. 設定

```toml
[default]
provider = "anthropic"
model = "claude-sonnet-4-20250514"

[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
```

または環境変数を設定:

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

#### 3. 検証

```bash
prx doctor models
```

### 利用可能なモデル

| モデル | コンテキスト | ビジョン | ツール使用 | 備考 |
|-------|---------|--------|----------|-------|
| `claude-opus-4-20250514` | 200K | あり | あり | 最も高性能、複雑な推論に最適 |
| `claude-sonnet-4-20250514` | 200K | あり | あり | 速度と性能の最適なバランス |
| `claude-haiku-3-5-20241022` | 200K | あり | あり | 最速、最もコスト効率が高い |
| `claude-sonnet-4-6` | 200K | あり | あり | 最新の Sonnet リリース |
| `claude-opus-4-6` | 200K | あり | あり | 最新の Opus リリース |

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `api_key` | string | 必須 | Anthropic API キー（`sk-ant-...`）または OAuth トークン |
| `api_url` | string | `https://api.anthropic.com` | カスタム API ベース URL（プロキシ用） |
| `model` | string | `claude-sonnet-4-20250514` | 使用するデフォルトモデル |

### 機能

#### ネイティブツール呼び出し

PRX はツール定義を Anthropic のネイティブ形式で `input_schema` 付きで送信し、OpenAI から Anthropic への形式変換による損失を回避します。ツール結果は `tool_result` コンテンツブロックとして適切にラップされます。

#### ビジョン（画像分析）

メッセージに `[IMAGE:data:image/png;base64,...]` マーカーとして埋め込まれた画像は、適切な `media_type` と `source_type` フィールドを持つ Anthropic ネイティブの `image` コンテンツブロックに自動変換されます。最大 20 MB の画像がサポートされます（このサイズを超えるペイロードに対しては警告がログに記録されます）。

#### プロンプトキャッシング

PRX は Anthropic のエフェメラルプロンプトキャッシングを自動的に適用し、コストとレイテンシを削減します:

- 約 1024 トークン（3 KB）以上の**システムプロンプト**は `cache_control` ブロックを受け取ります
- 4 つ以上の非システムメッセージを含む**会話**では、最後のメッセージがキャッシュされます
- **ツール定義**では、最後のツールに `cache_control: ephemeral` が付与されます

設定は不要で、キャッシングは透過的に適用されます。

#### OAuth トークン自動更新

Claude Code 認証情報を使用する場合、PRX は自動的に:

1. `~/.claude/.credentials.json` からキャッシュされた OAuth トークンを検出
2. 有効期限の 90 秒前にトークンをプロアクティブに更新
3. 401 レスポンス時に新しいトークンでリトライ
4. 更新された認証情報をディスクに永続化

これにより、`prx` は追加設定なしで既存の Claude Code ログインを利用できます。

#### Claude Code 統合

PRX は以下を Anthropic 認証ソースとして認識します:

| ソース | 検出方法 |
|--------|-----------|
| 直接 API キー | `sk-ant-api-...` プレフィックス、`x-api-key` ヘッダーで送信 |
| OAuth セットアップトークン | `sk-ant-oat01-...` プレフィックス、`anthropic-beta` ヘッダー付き `Authorization: Bearer` で送信 |
| Claude Code キャッシュ認証情報 | `~/.claude/.credentials.json` の `access_token` + `refresh_token` |
| 環境変数 | `ANTHROPIC_API_KEY` |

#### カスタムベース URL

プロキシまたは代替エンドポイントを経由する場合:

```toml
[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
api_url = "https://my-proxy.example.com"
```

### プロバイダーエイリアス

以下の名前はすべて Anthropic プロバイダーに解決されます:

- `anthropic`
- `claude-code`
- `claude-cli`

### トラブルシューティング

#### 「Anthropic credentials not set」

PRX が認証情報を見つけられませんでした。以下のいずれかが設定されていることを確認してください:

1. `ANTHROPIC_API_KEY` 環境変数
2. `config.toml` の `[providers.anthropic]` セクションの `api_key`
3. Claude Code の有効な `~/.claude/.credentials.json`

#### 401 Unauthorized

- **API キー**: `sk-ant-api-` で始まり、有効期限が切れていないことを確認
- **OAuth トークン**: `prx auth login --provider anthropic` を実行して再認証するか、Claude Code を再起動してトークンを更新
- **プロキシの問題**: カスタム `api_url` を使用している場合、プロキシが `x-api-key` または `Authorization` ヘッダーを正しく転送していることを確認

#### 画像ペイロードが大きすぎる

Anthropic では base64 エンコード形式で 20 MB 以下の画像を推奨しています。送信前に大きな画像をリサイズまたは圧縮してください。

#### プロンプトキャッシングが機能しない

キャッシングは自動ですが、以下の条件が必要です:
- システムレベルキャッシングをトリガーするには、システムプロンプトが 3 KB 以上
- 会話キャッシングをトリガーするには、非システムメッセージが 4 つ以上
- API バージョン `2023-06-01`（PRX が自動的に設定）

---

## OpenAI {#openai}

> OpenAI Chat Completions API を通じて GPT モデルにアクセスします。ネイティブ関数呼び出し、ビジョン、推論モデルをサポートしています。

### 前提条件

- [platform.openai.com](https://platform.openai.com/) から取得した OpenAI API キー

### クイックセットアップ

#### 1. API キーの取得

1. [platform.openai.com](https://platform.openai.com/) でサインアップ
2. 左サイドバーの **API Keys** に移動
3. **Create new secret key** をクリックしてコピー（`sk-` で始まります）

#### 2. 設定

```toml
[default]
provider = "openai"
model = "gpt-4o"

[providers.openai]
api_key = "${OPENAI_API_KEY}"
```

または環境変数を設定:

```bash
export OPENAI_API_KEY="sk-..."
```

#### 3. 検証

```bash
prx doctor models
```

### 利用可能なモデル

| モデル | コンテキスト | ビジョン | ツール使用 | 備考 |
|-------|---------|--------|----------|-------|
| `gpt-4o` | 128K | あり | あり | 最高の汎用モデル |
| `gpt-4o-mini` | 128K | あり | あり | 小型、高速、低コスト |
| `gpt-4-turbo` | 128K | あり | あり | 前世代のフラッグシップ |
| `o3` | 128K | あり | あり | 推論モデル |
| `o4-mini` | 128K | あり | あり | 小型推論モデル |
| `gpt-4` | 8K | なし | あり | オリジナル GPT-4 |

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `api_key` | string | 必須 | OpenAI API キー（`sk-...`） |
| `api_url` | string | `https://api.openai.com/v1` | カスタム API ベース URL |
| `model` | string | `gpt-4o` | 使用するデフォルトモデル |

### 機能

#### ネイティブ関数呼び出し

PRX はツールを OpenAI のネイティブ `function` 形式で送信します。ツール定義には `name`、`description`、`parameters`（JSON Schema）が含まれます。プロバイダーは自動ツール選択のための `tool_choice: "auto"` をサポートしています。

#### ビジョン

ビジョン対応モデル（GPT-4o、GPT-4o-mini）は、会話に含まれる画像を分析できます。画像は標準的なメッセージ形式でインラインで送信されます。

#### 推論モデルサポート

推論モデル（o1、o3、o4-mini）の場合、PRX は `reasoning_content` フォールバックを自動的に処理します。モデルが `content` の代わりに `reasoning_content` で出力を返した場合、PRX は推論テキストを透過的に抽出します。

#### マルチターン会話

システムプロンプト、ユーザーメッセージ、アシスタントレスポンス、ツール呼び出し/結果ペアを含む完全な会話履歴が、OpenAI のネイティブ構造化形式で保持され API に送信されます。

#### カスタムベース URL

プロキシ、Azure OpenAI、または任意の OpenAI 互換エンドポイントを使用する場合:

```toml
[providers.openai]
api_key = "${OPENAI_API_KEY}"
api_url = "https://my-proxy.example.com/v1"
```

#### コネクションウォームアップ

起動時に PRX は軽量な `GET /models` リクエストを送信して TLS と HTTP/2 コネクションプーリングを確立し、最初の実際のリクエストのレイテンシを削減します。

### トラブルシューティング

#### 「OpenAI API key not set」

`OPENAI_API_KEY` 環境変数を設定するか、`config.toml` の `[providers.openai]` に `api_key` を追加してください。

#### 429 レート制限

OpenAI は分あたりのトークン数とリクエスト数に制限を設けています。対処法:
- 待ってリトライ（PRX はリライアブルプロバイダーラッパーで自動的に処理）
- OpenAI プランをアップグレードしてレート制限を引き上げ
- `fallback_providers` を使用して、レート制限時に別のプロバイダーにフォールバック

#### 推論モデルからの空レスポンス

o1/o3/o4-mini を使用して空のレスポンスが返される場合、これはモデルの出力が完全に `reasoning_content` にある場合の想定される動作です。PRX は `content` が空の場合、自動的に `reasoning_content` にフォールバックします。

---

## Google Gemini {#google-gemini}

> Google Generative Language API を通じて Gemini モデルにアクセスします。API キー、Gemini CLI OAuth トークン、最大 200 万トークンのロングコンテキストウィンドウをサポートしています。

### 前提条件

- [aistudio.google.com](https://aistudio.google.com/app/apikey) から取得した Google AI Studio API キー、**または**
- Gemini CLI がインストール済みで認証済み（`gemini` コマンド）、**または**
- `GEMINI_API_KEY` または `GOOGLE_API_KEY` 環境変数

### クイックセットアップ

#### 1. API キーの取得

**オプション A: API キー（ほとんどのユーザーに推奨）**

1. [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) にアクセス
2. **Create API key** をクリック
3. キーをコピー

**オプション B: Gemini CLI（既存ユーザーはゼロコンフィグ）**

すでに Gemini CLI を使用している場合、PRX は `~/.gemini/oauth_creds.json` から OAuth トークンを自動検出します。追加設定は不要です。

#### 2. 設定

```toml
[default]
provider = "gemini"
model = "gemini-2.5-flash"

[providers.gemini]
api_key = "${GEMINI_API_KEY}"
```

または環境変数を設定:

```bash
export GEMINI_API_KEY="AIza..."
```

#### 3. 検証

```bash
prx doctor models
```

### 利用可能なモデル

| モデル | コンテキスト | ビジョン | ツール使用 | 備考 |
|-------|---------|--------|----------|-------|
| `gemini-2.5-pro` | 1M | あり | あり | 最も高性能な Gemini モデル |
| `gemini-2.5-flash` | 1M | あり | あり | 高速かつコスト効率が高い |
| `gemini-2.0-flash` | 1M | あり | あり | 前世代の Flash |
| `gemini-1.5-pro` | 2M | あり | あり | 最長のコンテキストウィンドウ |
| `gemini-1.5-flash` | 1M | あり | あり | 前世代 |

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `api_key` | string | 任意 | Google AI API キー（`AIza...`） |
| `model` | string | `gemini-2.5-flash` | 使用するデフォルトモデル |

### 機能

#### 複数の認証方法

PRX は以下の優先順位で Gemini 認証情報を解決します:

| 優先度 | ソース | 仕組み |
|----------|--------|--------------|
| 1 | 設定内の明示的 API キー | `?key=` クエリパラメーターとしてパブリック API に送信 |
| 2 | `GEMINI_API_KEY` 環境変数 | 上記と同じ |
| 3 | `GOOGLE_API_KEY` 環境変数 | 上記と同じ |
| 4 | Gemini CLI OAuth トークン | 内部 Code Assist API に `Authorization: Bearer` として送信 |

#### Gemini CLI OAuth 統合

Gemini CLI（`gemini` コマンド）で認証済みの場合、PRX は自動的に:

1. `~/.gemini/oauth_creds.json` を読み取り
2. トークンの有効期限を確認（期限切れトークンは警告と共にスキップ）
3. 適切なエンベロープ形式を使用して、Google 内部の Code Assist API（`cloudcode-pa.googleapis.com`）にリクエストをルーティング

これにより、既存の Gemini CLI ユーザーは追加設定なしで PRX を使用できます。

#### ロングコンテキストウィンドウ

Gemini モデルは非常に長いコンテキストウィンドウ（Gemini 1.5 Pro で最大 200 万トークン）をサポートしています。PRX はデフォルトで `maxOutputTokens` を 8192 に設定します。完全な会話履歴は適切なロールマッピング（`user`/`model`）で `contents` として送信されます。

#### システムインストラクション

システムプロンプトは Gemini のネイティブ `systemInstruction` フィールドを使用して送信されます（通常のメッセージとしてではなく）。これにより、モデルによって正しく処理されることが保証されます。

#### 自動モデル名フォーマット

PRX は必要に応じてモデル名に `models/` を自動的に付加します。`gemini-2.5-flash` と `models/gemini-2.5-flash` の両方が正しく動作します。

### プロバイダーエイリアス

以下の名前はすべて Gemini プロバイダーに解決されます:

- `gemini`
- `google`
- `google-gemini`

### トラブルシューティング

#### 「Gemini API key not found」

PRX が認証情報を見つけられませんでした。対処法:

1. `GEMINI_API_KEY` 環境変数を設定
2. `gemini` CLI を実行して認証（トークンは自動的に再利用されます）
3. [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) から API キーを取得
4. `prx onboard` を実行してインタラクティブに設定

#### 「400 Bad Request: API key not valid」（Gemini CLI 使用時）

Gemini CLI からの OAuth トークンがパブリック API エンドポイントに送信された場合に発生します。PRX は OAuth トークンを内部の `cloudcode-pa.googleapis.com` エンドポイントに自動的にルーティングして処理します。このエラーが表示された場合、最新バージョンの PRX を使用していることを確認してください。

#### 「Gemini CLI OAuth token expired」

`gemini` CLI を再実行してトークンを更新してください。PRX は Gemini CLI トークンを自動更新しません（Anthropic OAuth トークンとは異なります）。

#### 403 Forbidden

API キーで Generative Language API が有効になっていない可能性があります。[Google Cloud Console](https://console.cloud.google.com/) に移動し、プロジェクトの **Generative Language API** を有効にしてください。

---

## AWS Bedrock {#aws-bedrock}

> AWS Bedrock の Converse API を通じて基盤モデル（Claude、Titan、Llama、Mistral など）にアクセスします。SigV4 認証、ネイティブツール呼び出し、プロンプトキャッシングをサポートしています。

### 前提条件

- Bedrock モデルアクセスが有効化された AWS アカウント
- `bedrock:InvokeModel` 権限を持つ AWS 認証情報（アクセスキー ID + シークレットアクセスキー）

### クイックセットアップ

#### 1. モデルアクセスの有効化

1. [AWS Bedrock コンソール](https://console.aws.amazon.com/bedrock/) を開く
2. 左サイドバーの **Model access** に移動
3. 使用するモデル（例: Anthropic Claude、Meta Llama）へのアクセスをリクエスト

#### 2. AWS 認証情報の設定

```bash
export AWS_ACCESS_KEY_ID="AKIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_REGION="us-east-1"  # 任意、デフォルトは us-east-1
```

#### 3. PRX の設定

```toml
[default]
provider = "bedrock"
model = "anthropic.claude-sonnet-4-20250514-v1:0"
```

#### 4. 検証

```bash
prx doctor models
```

### 利用可能なモデル

モデル ID は Bedrock の `<provider>.<model>-<version>` 形式に従います:

| モデル ID | プロバイダー | コンテキスト | ビジョン | ツール使用 | 備考 |
|----------|----------|---------|--------|----------|-------|
| `anthropic.claude-sonnet-4-20250514-v1:0` | Anthropic | 200K | あり | あり | Claude Sonnet 4 |
| `anthropic.claude-sonnet-4-6-v1:0` | Anthropic | 200K | あり | あり | 最新の Claude Sonnet |
| `anthropic.claude-opus-4-6-v1:0` | Anthropic | 200K | あり | あり | Claude Opus |
| `anthropic.claude-3-5-haiku-20241022-v1:0` | Anthropic | 200K | あり | あり | 高速 Claude モデル |
| `meta.llama3-1-70b-instruct-v1:0` | Meta | 128K | なし | あり | Llama 3.1 70B |
| `mistral.mistral-large-2407-v1:0` | Mistral | 128K | なし | あり | Mistral Large |
| `amazon.titan-text-premier-v1:0` | Amazon | 32K | なし | なし | Amazon Titan |

リージョンで利用可能なモデルの完全なリストは [AWS Bedrock ドキュメント](https://docs.aws.amazon.com/bedrock/latest/userguide/models-supported.html) を参照してください。

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `model` | string | 必須 | Bedrock モデル ID（例: `anthropic.claude-sonnet-4-6`） |

認証は完全に AWS 環境変数で処理されます:

| 環境変数 | 必須 | 説明 |
|---------------------|----------|-------------|
| `AWS_ACCESS_KEY_ID` | はい | AWS アクセスキー ID |
| `AWS_SECRET_ACCESS_KEY` | はい | AWS シークレットアクセスキー |
| `AWS_SESSION_TOKEN` | いいえ | 一時セッショントークン（引き受けたロール用） |
| `AWS_REGION` | いいえ | AWS リージョン（デフォルト: `us-east-1`） |
| `AWS_DEFAULT_REGION` | いいえ | `AWS_REGION` が設定されていない場合のフォールバックリージョン |

### 機能

#### 依存関係ゼロの SigV4 署名

PRX は `hmac` と `sha2` クレートのみを使用して AWS SigV4 リクエスト署名を実装しており、AWS SDK への依存がありません。これによりバイナリサイズが小さく保たれ、SDK バージョンの競合を回避します。署名には以下が含まれます:

- HMAC-SHA256 キー導出チェーン
- ソートされたヘッダーによるカノニカルリクエスト構築
- 一時認証情報用の `x-amz-security-token` サポート

#### Converse API

PRX は Bedrock の Converse API（レガシーの InvokeModel API ではなく）を使用し、以下を提供します:
- すべてのモデルプロバイダーで統一されたメッセージ形式
- `toolUse` と `toolResult` ブロックによる構造化ツール呼び出し
- システムプロンプトサポート
- 一貫したレスポンス形式

#### ネイティブツール呼び出し

ツールは Bedrock のネイティブ `toolConfig` 形式で `name`、`description`、`inputSchema` を含む `toolSpec` 定義として送信されます。ツール結果は `user` メッセージ内の `toolResult` コンテンツブロックとしてラップされます。

#### プロンプトキャッシング

PRX は Bedrock のプロンプトキャッシングヒューリスティクスを適用します（Anthropic プロバイダーと同じしきい値を使用）:
- 3 KB 以上のシステムプロンプトは `cachePoint` ブロックを受け取ります
- 4 つ以上の非システムメッセージを含む会話は、最後のメッセージに `cachePoint` が付与されます

#### モデル ID の URL エンコーディング

コロンを含む Bedrock モデル ID（例: `v1:0`）には特別な処理が必要です。PRX は:
- HTTP URL では生のコロンを送信（reqwest のデフォルト動作）
- SigV4 署名のカノニカル URI ではコロンを `%3A` としてエンコード
- この二重アプローチにより、HTTP ルーティングと署名検証の両方が成功します

### プロバイダーエイリアス

以下の名前は Bedrock プロバイダーに解決されます:

- `bedrock`
- `aws-bedrock`

### トラブルシューティング

#### 「AWS Bedrock credentials not set」

`AWS_ACCESS_KEY_ID` と `AWS_SECRET_ACCESS_KEY` の両方が環境変数として設定されていることを確認してください。PRX は `~/.aws/credentials` や `~/.aws/config` を読み取りません。

#### 403 AccessDeniedException

一般的な原因:
- IAM ユーザー/ロールに `bedrock:InvokeModel` 権限がない
- Bedrock コンソールでモデルへのアクセスをリクエストしていない
- 設定されたリージョンでモデルが利用できない

#### SignatureDoesNotMatch

通常、クロックスキューを示します。システムクロックが同期されていることを確認してください:
```bash
# Linux
sudo ntpdate pool.ntp.org
# macOS
sudo sntp -sS pool.ntp.org
```

#### リージョンでモデルが利用できない

すべてのモデルがすべてのリージョンで利用できるわけではありません。[Bedrock モデル可用性マトリックス](https://docs.aws.amazon.com/bedrock/latest/userguide/models-regions.html) を確認し、`AWS_REGION` を適切に調整してください。

#### 一時認証情報（STS）の使用

AWS STS（引き受けたロール、SSO）を使用している場合、3 つすべての変数を設定してください:
```bash
export AWS_ACCESS_KEY_ID="ASIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_SESSION_TOKEN="..."
```

セッショントークンは `x-amz-security-token` ヘッダーとして SigV4 署名に自動的に含まれます。

---

## GLM（智譜 AI） {#glm}

> 統一された設定を通じて Zhipu GLM モデルおよび中国 AI プロバイダーファミリーにアクセスします。Minimax、Moonshot（Kimi）、Qwen（DashScope）、Z.AI のエイリアスを含みます。

### 前提条件

- [open.bigmodel.cn](https://open.bigmodel.cn/) から取得した Zhipu AI API キー（GLM モデル用）、**または**
- 使用する特定のプロバイダー（Minimax、Moonshot、Qwen など）の API キー

### クイックセットアップ

#### 1. API キーの取得

1. [open.bigmodel.cn](https://open.bigmodel.cn/) でサインアップ
2. API Keys セクションに移動
3. 新しいキーを作成（形式: `id.secret`）

#### 2. 設定

```toml
[default]
provider = "glm"
model = "glm-4-plus"

[providers.glm]
api_key = "${GLM_API_KEY}"
```

または環境変数を設定:

```bash
export GLM_API_KEY="abc123.secretXYZ"
```

#### 3. 検証

```bash
prx doctor models
```

### 利用可能なモデル

#### GLM モデル

| モデル | コンテキスト | ビジョン | ツール使用 | 備考 |
|-------|---------|--------|----------|-------|
| `glm-4-plus` | 128K | あり | あり | 最も高性能な GLM モデル |
| `glm-4` | 128K | あり | あり | 標準 GLM-4 |
| `glm-4-flash` | 128K | あり | あり | 高速かつコスト効率が高い |
| `glm-4v` | 128K | あり | あり | ビジョン最適化 |

#### エイリアスプロバイダー

PRX は OpenAI 互換インターフェースを通じてルーティングされるエイリアスとして、以下のプロバイダーもサポートしています:

| プロバイダー | エイリアス名 | ベース URL | 主要モデル |
|----------|-------------|----------|------------|
| **Minimax** | `minimax`, `minimax-intl`, `minimax-cn` | `api.minimax.io/v1`（国際）、`api.minimaxi.com/v1`（中国） | `MiniMax-Text-01`, `abab6.5s` |
| **Moonshot** | `moonshot`, `kimi`, `moonshot-intl`, `kimi-cn` | `api.moonshot.ai/v1`（国際）、`api.moonshot.cn/v1`（中国） | `moonshot-v1-128k`, `moonshot-v1-32k` |
| **Qwen** | `qwen`, `dashscope`, `qwen-intl`, `qwen-us` | `dashscope.aliyuncs.com`（中国）、`dashscope-intl.aliyuncs.com`（国際） | `qwen-max`, `qwen-plus`, `qwen-turbo` |
| **Z.AI** | `zai`, `z.ai`, `zai-cn` | `api.z.ai/api/coding/paas/v4`（グローバル）、`open.bigmodel.cn/api/coding/paas/v4`（中国） | Z.AI コーディングモデル |

### 設定リファレンス

#### GLM（ネイティブプロバイダー）

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `api_key` | string | 必須 | `id.secret` 形式の GLM API キー |
| `model` | string | 必須 | GLM モデル名 |

#### エイリアスプロバイダー（OpenAI 互換）

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `api_key` | string | 必須 | プロバイダー固有の API キー |
| `api_url` | string | 自動検出 | デフォルトベース URL の上書き |
| `model` | string | 必須 | モデル名 |

### 機能

#### JWT 認証

GLM はプレーンな API キーではなく JWT ベースの認証を使用します。PRX は自動的に:

1. API キーを `id` と `secret` コンポーネントに分割
2. 以下を含む JWT トークンを生成:
   - ヘッダー: `{"alg":"HS256","typ":"JWT","sign_type":"SIGN"}`
   - ペイロード: `{"api_key":"<id>","exp":<expiry_ms>,"timestamp":<now_ms>}`
   - 署名: シークレットキーによる HMAC-SHA256
3. JWT を 3 分間キャッシュ（トークンは 3.5 分で期限切れ）
4. `Authorization: Bearer <jwt>` として送信

#### リージョナルエンドポイント

ほとんどのエイリアスプロバイダーは国際版と中国大陸版の両方のエンドポイントを提供しています:

```toml
# 国際版（ほとんどのデフォルト）
provider = "moonshot-intl"

# 中国大陸
provider = "moonshot-cn"

# 明示的なリージョナルバリアント
provider = "qwen-us"      # 米国リージョン
provider = "qwen-intl"    # 国際
provider = "qwen-cn"      # 中国大陸
```

#### Minimax OAuth サポート

Minimax は OAuth トークン認証をサポートしています:

```bash
export MINIMAX_OAUTH_TOKEN="..."
export MINIMAX_OAUTH_REFRESH_TOKEN="..."
```

API キー認証の代わりに OAuth を使用するには `provider = "minimax-oauth"` または `provider = "minimax-oauth-cn"` を設定してください。

#### Qwen OAuth およびコーディングモード

Qwen は追加のアクセスモードを提供しています:

- **Qwen OAuth**: OAuth ベースのアクセスには `provider = "qwen-oauth"` または `provider = "qwen-code"`
- **Qwen コーディング**: コーディング特化 API エンドポイントには `provider = "qwen-coding"` または `provider = "dashscope-coding"`

### プロバイダーエイリアスリファレンス

| エイリアス | 解決先 | エンドポイント |
|-------|-------------|----------|
| `glm`, `zhipu`, `glm-global`, `zhipu-global` | GLM（グローバル） | `api.z.ai/api/paas/v4` |
| `glm-cn`, `zhipu-cn`, `bigmodel` | GLM（中国） | `open.bigmodel.cn/api/paas/v4` |
| `minimax`, `minimax-intl`, `minimax-global` | MiniMax（国際） | `api.minimax.io/v1` |
| `minimax-cn`, `minimaxi` | MiniMax（中国） | `api.minimaxi.com/v1` |
| `moonshot`, `kimi`, `moonshot-cn`, `kimi-cn` | Moonshot（中国） | `api.moonshot.cn/v1` |
| `moonshot-intl`, `kimi-intl`, `kimi-global` | Moonshot（国際） | `api.moonshot.ai/v1` |
| `qwen`, `dashscope`, `qwen-cn` | Qwen（中国） | `dashscope.aliyuncs.com` |
| `qwen-intl`, `dashscope-intl` | Qwen（国際） | `dashscope-intl.aliyuncs.com` |
| `qwen-us`, `dashscope-us` | Qwen（米国） | `dashscope-us.aliyuncs.com` |
| `zai`, `z.ai` | Z.AI（グローバル） | `api.z.ai/api/coding/paas/v4` |
| `zai-cn`, `z.ai-cn` | Z.AI（中国） | `open.bigmodel.cn/api/coding/paas/v4` |

### トラブルシューティング

#### 「GLM API key not set or invalid format」

GLM API キーは `id.secret` 形式（正確に 1 つのドットを含む）でなければなりません。キーの形式を確認してください:
```
abc123.secretXYZ  # 正しい
abc123secretXYZ   # 間違い - ドットがない
```

#### JWT 生成の失敗

システムクロックが正確であることを確認してください。JWT トークンにはタイムスタンプが含まれ、3.5 分後に期限切れとなります。

#### MiniMax「role: system」が拒否される

MiniMax は `role: system` メッセージを受け付けません。PRX は MiniMax プロバイダー使用時に、システムメッセージの内容を最初のユーザーメッセージに自動的にマージします。

#### Qwen/DashScope のタイムアウト

Qwen の DashScope API は HTTP/1.1（HTTP/2 ではなく）を必要とします。PRX は DashScope エンドポイントに対して HTTP/1.1 を自動的に強制します。タイムアウトが発生する場合は、ネットワークが HTTP/1.1 接続を許可していることを確認してください。

#### リージョナルエンドポイントのエラー

接続エラーが発生する場合は、リージョナルエンドポイントの切り替えを試してください:
- 中国のユーザー: `*-cn` バリアントを使用
- 国際ユーザー: `*-intl` またはベースバリアントを使用
- 米国のユーザー: Qwen には `qwen-us` を試す

---

## OpenRouter {#openrouter}

> 単一の API キーと統一されたインターフェースを通じて、複数のプロバイダー（OpenAI、Anthropic、Google、Meta、Mistral など）から 200 以上のモデルにアクセスします。

### 前提条件

- [openrouter.ai](https://openrouter.ai/) から取得した OpenRouter API キー

### クイックセットアップ

#### 1. API キーの取得

1. [openrouter.ai](https://openrouter.ai/) でサインアップ
2. ダッシュボードの **Keys** に移動
3. **Create Key** をクリックしてコピー（`sk-or-` で始まります）

#### 2. 設定

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[providers.openrouter]
api_key = "${OPENROUTER_API_KEY}"
```

または環境変数を設定:

```bash
export OPENROUTER_API_KEY="sk-or-..."
```

#### 3. 検証

```bash
prx doctor models
```

### 利用可能なモデル

OpenRouter は数百のモデルへのアクセスを提供します。人気のある選択肢:

| モデル | プロバイダー | コンテキスト | ビジョン | ツール使用 | 備考 |
|-------|----------|---------|--------|----------|-------|
| `anthropic/claude-sonnet-4` | Anthropic | 200K | あり | あり | Claude Sonnet 4 |
| `anthropic/claude-opus-4` | Anthropic | 200K | あり | あり | Claude Opus 4 |
| `openai/gpt-4o` | OpenAI | 128K | あり | あり | GPT-4o |
| `openai/o3` | OpenAI | 128K | あり | あり | 推論モデル |
| `google/gemini-2.5-pro` | Google | 1M | あり | あり | Gemini Pro |
| `google/gemini-2.5-flash` | Google | 1M | あり | あり | Gemini Flash |
| `meta-llama/llama-3.1-405b-instruct` | Meta | 128K | なし | あり | 最大のオープンモデル |
| `deepseek/deepseek-chat` | DeepSeek | 128K | なし | あり | DeepSeek V3 |
| `mistralai/mistral-large` | Mistral | 128K | なし | あり | Mistral Large |
| `x-ai/grok-2` | xAI | 128K | なし | あり | Grok 2 |

完全なモデルリストは [openrouter.ai/models](https://openrouter.ai/models) でブラウズできます。

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `api_key` | string | 必須 | OpenRouter API キー（`sk-or-...`） |
| `model` | string | 必須 | `provider/model` 形式のモデル ID |

### 機能

#### 統一されたマルチプロバイダーアクセス

単一の OpenRouter API キーで、OpenAI、Anthropic、Google、Meta、Mistral、Cohere などのモデルにアクセスできます。複数の API キーを管理する必要がなくなります。

#### OpenAI 互換 API

OpenRouter は `https://openrouter.ai/api/v1/chat/completions` で OpenAI 互換の Chat Completions API を公開しています。PRX は以下を含めてリクエストを送信します:

- 認証用の `Authorization: Bearer <key>`
- アプリ識別用の `HTTP-Referer: https://github.com/theonlyhennygod/prx`
- アプリ名帰属用の `X-Title: PRX`

#### ネイティブツール呼び出し

ツールは OpenAI のネイティブ関数呼び出し形式で送信されます。プロバイダーは `tool_choice: "auto"` をサポートし、マルチターンツールインタラクションの `tool_call_id` マッピングを含む構造化ツール呼び出しレスポンスを適切に処理します。

#### マルチターン会話履歴

完全な会話履歴が適切な構造化フォーマットで保持されます:
- ツール呼び出しを含むアシスタントメッセージは `tool_calls` 配列でシリアライズされます
- ツール結果メッセージには `tool_call_id` 参照が含まれます
- システム、ユーザー、アシスタントメッセージはそのまま渡されます

#### コネクションウォームアップ

起動時に PRX は `https://openrouter.ai/api/v1/auth/key` に軽量リクエストを送信して API キーを検証し、TLS/HTTP2 コネクションプーリングを確立します。

#### モデルルーティング

OpenRouter は API レベルでのモデルルーティングとフォールバックをサポートしています。また、PRX の組み込み `fallback_providers` を使用してクライアントサイドのフォールバックも可能です:

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[reliability]
fallback_providers = ["openai"]
```

### デフォルトプロバイダー

OpenRouter は PRX のデフォルトプロバイダーです。設定で `provider` が指定されていない場合、PRX はデフォルトで OpenRouter を使用します。

### トラブルシューティング

#### 「OpenRouter API key not set」

`OPENROUTER_API_KEY` 環境変数を設定するか、`config.toml` の `[providers.openrouter]` に `api_key` を追加してください。`prx onboard` を実行してインタラクティブにセットアップすることもできます。

#### 402 Payment Required

OpenRouter アカウントのクレジットが不足しています。[openrouter.ai/credits](https://openrouter.ai/credits) でクレジットを追加してください。

#### モデル固有のエラー

OpenRouter 上の異なるモデルは、異なる機能とレート制限を持っています。特定のモデルがエラーを返す場合:
- モデルがツール呼び出しをサポートしているか確認（すべてのモデルがサポートしているわけではありません）
- モデルが OpenRouter で非推奨になっていないか確認
- 別のモデルバリアントを試す

#### 遅いレスポンス

OpenRouter は基盤となるプロバイダーにルーティングします。レスポンス時間は以下に依存します:
- モデルプロバイダーの現在の負荷
- プロバイダーからの地理的距離
- モデルサイズとコンテキスト長

OpenRouter が遅い場合は、`fallback_providers` を使用して直接プロバイダー接続にフェイルオーバーすることを検討してください。

#### レート制限

OpenRouter には基盤プロバイダーの制限に加えて、独自のレート制限があります。レート制限された場合:
- [openrouter.ai/usage](https://openrouter.ai/usage) で使用量を確認
- プランをアップグレードしてより高い制限を取得
- PRX のリライアブルプロバイダーラッパーを使用してバックオフ付き自動リトライ
