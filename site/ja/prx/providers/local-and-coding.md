---
title: ローカル・コーディングプロバイダー
---

# ローカル・コーディングプロバイダー

---

## Ollama {#ollama}

> Ollama を使用して LLM をローカルまたはセルフホストインフラストラクチャで実行します。ビジョン、ネイティブツール呼び出し、推論モデル、およびオプションの Ollama Cloud 経由クラウドルーティングをサポートしています。

### 前提条件

- ローカルにインストールして実行中の [Ollama](https://ollama.com/)、**または**
- ネットワークアクセス可能なリモート Ollama インスタンス

### クイックセットアップ

#### 1. Ollama のインストール

```bash
# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh

# サーバーを起動
ollama serve
```

#### 2. モデルのプル

```bash
ollama pull qwen3
```

#### 3. 設定

```toml
[default]
provider = "ollama"
model = "qwen3"
```

ローカル使用では API キーは不要です。

#### 4. 検証

```bash
prx doctor models
```

### 利用可能なモデル

Ollama で利用可能な任意のモデルが使用できます。人気のある選択肢:

| モデル | パラメータ | ビジョン | ツール使用 | 備考 |
|-------|-----------|--------|----------|-------|
| `qwen3` | 8B | なし | あり | 優れた多言語コーディングモデル |
| `qwen2.5-coder` | 7B | なし | あり | コード特化 |
| `llama3.1` | 8B/70B/405B | なし | あり | Meta のオープンモデルファミリー |
| `mistral-nemo` | 12B | なし | あり | 効率的な推論 |
| `deepseek-r1` | 7B/14B/32B | なし | あり | 推論モデル |
| `llava` | 7B/13B | あり | なし | ビジョン + 言語 |
| `gemma2` | 9B/27B | なし | あり | Google のオープンモデル |
| `codellama` | 7B/13B/34B | なし | なし | コード特化 Llama |

`ollama list` を実行してインストール済みモデルを確認できます。

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `api_key` | string | 任意 | リモート/クラウド Ollama インスタンス用 API キー |
| `api_url` | string | `http://localhost:11434` | Ollama サーバーベース URL |
| `model` | string | 必須 | モデル名（例: `qwen3`、`llama3.1:70b`） |
| `reasoning` | bool | 任意 | 推論モデルの `think` モードを有効化 |

### 機能

#### ローカル使用のゼロコンフィグ

Ollama をローカルで実行する場合、API キーや特別な設定は不要です。PRX は自動的に `http://localhost:11434` に接続します。

#### ネイティブツール呼び出し

PRX は Ollama のネイティブ `/api/chat` ツール呼び出しサポートを使用します。ツール定義はリクエストボディで送信され、互換モデル（qwen2.5、llama3.1、mistral-nemo など）から構造化 `tool_calls` が返されます。

PRX はモデル固有の挙動にも対応します:
- **ネストされたツール呼び出し**: `{"name": "tool_call", "arguments": {"name": "shell", ...}}` は自動的にアンラップされます
- **プレフィックス付き名前**: `tool.shell` は `shell` に正規化されます
- **ツール結果マッピング**: ツール呼び出し ID が追跡され、フォローアップのツール結果メッセージの `tool_name` フィールドにマッピングされます

#### ビジョンサポート

ビジョン対応モデル（例: LLaVA）は Ollama のネイティブ `images` フィールド経由で画像を受け取ります。PRX は `[IMAGE:...]` マーカーから base64 画像データを自動抽出し、個別の画像エントリとして送信します。

#### 推論モード

推論モデル（QwQ、DeepSeek-R1 など）の場合、`think` パラメーターを有効にします:

```toml
[providers.ollama]
reasoning = true
```

これによりリクエストに `"think": true` が送信され、モデルの内部推論プロセスが有効になります。モデルが `thinking` フィールドのみを空のコンテンツで返した場合、PRX は適切なフォールバックメッセージを提供します。

#### リモートおよびクラウドインスタンス

リモート Ollama サーバーに接続する場合:

```toml
[providers.ollama]
api_url = "https://my-ollama-server.example.com:11434"
api_key = "${OLLAMA_API_KEY}"
```

認証は非ローカルエンドポイント（ホストが `localhost`、`127.0.0.1`、`::1` でない場合）にのみ送信されます。

#### クラウドルーティング

モデル名に `:cloud` を追加して、リモート Ollama インスタンスを強制的に経由させます:

```bash
prx chat --model "qwen3:cloud"
```

クラウドルーティングには以下が必要です:
- 非ローカルの `api_url`
- 設定済みの `api_key`

#### 延長タイムアウト

Ollama リクエストは 300 秒のタイムアウトを使用します（クラウドプロバイダーの 120 秒に対して）。ローカルハードウェアでの潜在的に遅い推論を考慮しています。

### トラブルシューティング

#### 「Is Ollama running?」

最も一般的なエラーです。対処法:
- サーバーを起動: `ollama serve`
- ポートにアクセスできるか確認: `curl http://localhost:11434`
- カスタムポートを使用している場合は、設定の `api_url` を更新

#### モデルが見つからない

先にモデルをプルしてください:
```bash
ollama pull qwen3
```

#### 空のレスポンス

一部の推論モデルは最終レスポンスなしで `thinking` コンテンツのみを返す場合があります。通常、モデルが途中で停止したことを意味します。対処法:
- リクエストを再送信
- 別のモデルを使用
- モデルが推論モードを十分にサポートしていない場合は無効化

#### ツール呼び出しが機能しない

すべての Ollama モデルがツール呼び出しをサポートしているわけではありません。正常に動作することが確認されているモデル:
- `qwen2.5` / `qwen3`
- `llama3.1`
- `mistral-nemo`
- `command-r`

#### クラウドルーティングエラー

- 「requested cloud routing, but Ollama endpoint is local」: `api_url` をリモートサーバーに設定
- 「requested cloud routing, but no API key is configured」: `api_key` または `OLLAMA_API_KEY` を設定

---

## OpenAI Codex {#openai-codex}

> GitHub Copilot の OAuth2 認証フローを使用して、ChatGPT Responses API 経由で OpenAI の Codex モデルにアクセスします。推論機能とネイティブツール呼び出しを備えた GPT-5.x Codex モデルを利用できます。

### 前提条件

- ChatGPT Plus、Team、または Enterprise サブスクリプション
- 既存の Codex CLI または GitHub Copilot OAuth2 トークン、**または** `prx auth login` フローを実行する意思

### クイックセットアップ

#### 1. 認証

```bash
prx auth login --provider openai-codex
```

GitHub OAuth デバイスフローを開始し、トークンを `~/.openprx/` に保存します。

#### 2. 設定

```toml
[default]
provider = "openai-codex"
model = "gpt-5.3-codex"
```

#### 3. 検証

```bash
prx doctor models
```

### 利用可能なモデル

| モデル | コンテキスト | ビジョン | ツール使用 | 備考 |
|-------|---------|--------|----------|-------|
| `gpt-5.3-codex` | 128K | あり | あり | 最新 Codex モデル、最高性能 |
| `gpt-5.2-codex` | 128K | あり | あり | 前世代 Codex |
| `gpt-5.1-codex` | 128K | あり | あり | 安定版 Codex リリース |
| `gpt-5.1-codex-mini` | 128K | あり | あり | 小型、高速 Codex バリアント |
| `gpt-5-codex` | 128K | あり | あり | 第 1 世代 Codex 5 |
| `o3` | 128K | あり | あり | OpenAI 推論モデル |
| `o4-mini` | 128K | あり | あり | 小型推論モデル |

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `model` | string | `gpt-5.3-codex` | 使用するデフォルト Codex モデル |

設定に API キーは不要です。認証は `~/.openprx/` に保存された OAuth フローで処理されます。

### 機能

#### Responses API

Chat Completions API を使用する標準的な OpenAI プロバイダーとは異なり、Codex プロバイダーはより新しい Responses API（`/codex/responses`）を使用します:

- リアルタイムデルタテキストイベントによる SSE ストリーミング
- ツール使用のための構造化 `function_call` 出力アイテム
- 推論エフォート制御（`minimal` / `low` / `medium` / `high` / `xhigh`）
- レスポンスメタデータの推論サマリー

#### 自動推論エフォート

PRX はモデルに基づいて推論エフォートを自動調整します:

| モデル | `minimal` | `xhigh` |
|-------|-----------|---------|
| `gpt-5.2-codex` / `gpt-5.3-codex` | `low` にクランプ | 許可 |
| `gpt-5.1` | 許可 | `high` にクランプ |
| `gpt-5.1-codex-mini` | `medium` にクランプ | `high` にクランプ |

`ZEROCLAW_CODEX_REASONING_EFFORT` 環境変数で上書きできます。

#### ネイティブツール呼び出し

ツール定義は Responses API 形式で `type: "function"`、`name`、`description`、`parameters` を含めて送信されます。ドットを含むツール名（例: `email.execute`）は自動的にアンダースコア（`email_execute`）にサニタイズされ、結果で元の名前を復元する逆マッピングが行われます。

#### OAuth2 トークン管理

PRX は完全な OAuth2 ライフサイクルを管理します:

1. **ログイン**: `prx auth login --provider openai-codex` でデバイスコードフローを開始
2. **トークン保存**: トークンは暗号化されて `~/.openprx/` に保存
3. **自動更新**: 期限切れのアクセストークンは保存されたリフレッシュトークンを使用して自動更新
4. **Codex CLI インポート**: 既存の Codex CLI インストールがある場合、PRX はそのトークンを自動的にインポート可能

#### ストリーム処理

プロバイダーは以下の SSE ストリームを処理します:
- アイドルタイムアウト（デフォルト 45 秒、`ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS` で設定可能）
- 最大レスポンスサイズ（4 MB）
- `[DONE]` マーカーとターミナルレスポンスイベントの適切な処理
- 自動コンテンツタイプ検出（SSE vs JSON）

### 環境変数

| 変数 | 説明 |
|----------|-------------|
| `ZEROCLAW_CODEX_REASONING_EFFORT` | 推論エフォートの上書き（`minimal` / `low` / `medium` / `high` / `xhigh`） |
| `ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS` | ストリームアイドルタイムアウト（秒）（デフォルト: 45、最小: 5） |

### トラブルシューティング

#### 「OpenAI Codex auth profile not found」

`prx auth login --provider openai-codex` を実行して認証してください。ChatGPT サブスクリプションが必要です。

#### 「OpenAI Codex account id not found」

JWT トークンにアカウント ID が含まれていません。`prx auth login --provider openai-codex` で再認証してください。

#### ストリームタイムアウトエラー

`provider_response_timeout kind=stream_idle_timeout` が表示された場合、モデルの応答に時間がかかりすぎています。対処法:
- タイムアウトを延長: `export ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS=120`
- `gpt-5.1-codex-mini` などの高速モデルを使用

#### 「payload_too_large」エラー

レスポンスが 4 MB を超えました。通常、これは異常に大きなモデルレスポンスを示しています。リクエストを小さな部分に分割してください。

---

## GitHub Copilot {#github-copilot}

> Copilot API を通じて GitHub Copilot Chat モデルにアクセスします。OAuth デバイスフロー認証とトークン管理の自動化をサポートしています。

### 前提条件

- **Copilot Individual**、**Copilot Business**、または **Copilot Enterprise** サブスクリプションがアクティブな GitHub アカウント
- オプションで、GitHub パーソナルアクセストークン（それ以外の場合はインタラクティブなデバイスフローログインが使用されます）

### クイックセットアップ

#### 1. 認証

初回使用時、PRX は GitHub のデバイスコードフローによる認証を促します:

```
GitHub Copilot authentication is required.
Visit: https://github.com/login/device
Code: XXXX-XXXX
Waiting for authorization...
```

または、GitHub トークンを直接提供することもできます:

```bash
export GITHUB_TOKEN="ghp_..."
```

#### 2. 設定

```toml
[default]
provider = "copilot"
model = "gpt-4o"
```

#### 3. 検証

```bash
prx doctor models
```

### 利用可能なモデル

GitHub Copilot はキュレーションされたモデルセットへのアクセスを提供します。利用可能なモデルは Copilot サブスクリプションの種類によって異なります:

| モデル | コンテキスト | ビジョン | ツール使用 | 備考 |
|-------|---------|--------|----------|-------|
| `gpt-4o` | 128K | あり | あり | デフォルト Copilot モデル |
| `gpt-4o-mini` | 128K | あり | あり | 高速、コスト効率が高い |
| `claude-sonnet-4` | 200K | あり | あり | Copilot Enterprise で利用可能 |
| `o3-mini` | 128K | なし | あり | 推論モデル |

モデルの利用可否は GitHub Copilot プランと GitHub の現在のモデル提供状況によって異なる場合があります。

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `api_key` | string | 任意 | GitHub パーソナルアクセストークン（`ghp_...` または `gho_...`） |
| `model` | string | `gpt-4o` | 使用するデフォルトモデル |

### 機能

#### ゼロコンフィグ認証

Copilot プロバイダーは VS Code の Copilot 拡張機能と同じ OAuth デバイスコードフローを実装しています:

1. **デバイスコードリクエスト**: PRX が GitHub にデバイスコードをリクエスト
2. **ユーザー認証**: `github.com/login/device` にアクセスしてコードを入力
3. **トークン交換**: GitHub OAuth トークンが短期の Copilot API キーに交換
4. **自動キャッシング**: トークンは `~/.openprx/copilot/` にセキュアなファイルパーミッション（0600）で保存
5. **自動更新**: 期限切れの Copilot API キーは再認証なしで自動的に再交換

#### セキュアなトークン保存

トークンは厳格なセキュリティで保存されます:
- ディレクトリ: `~/.openprx/copilot/`（パーミッション 0700）
- ファイル: `access-token` と `api-key.json`（パーミッション 0600）
- 非 Unix プラットフォームでは、標準的なファイル作成が使用されます

#### 動的 API エンドポイント

Copilot API キーレスポンスには、実際の API エンドポイントを指定する `endpoints.api` フィールドが含まれています。PRX はこれを尊重し、エンドポイントが指定されていない場合は `https://api.githubcopilot.com` にフォールバックします。

#### ネイティブツール呼び出し

ツールは Copilot Chat Completions API（`/chat/completions`）を通じて OpenAI 互換形式で送信されます。プロバイダーは自動ツール選択のための `tool_choice: "auto"` をサポートしています。

#### エディターヘッダー

リクエストには標準的な Copilot エディター識別ヘッダーが含まれます:
- `Editor-Version: vscode/1.85.1`
- `Editor-Plugin-Version: copilot/1.155.0`
- `User-Agent: GithubCopilot/1.155.0`

### トラブルシューティング

#### 「Failed to get Copilot API key (401/403)」

GitHub OAuth トークンが期限切れか、Copilot サブスクリプションが無効です:
- GitHub アカウントにアクティブな Copilot サブスクリプションがあることを確認
- PRX は 401/403 でキャッシュされたアクセストークンを自動的にクリアし、デバイスフローログインの再プロンプトを行います

#### 「Timed out waiting for GitHub authorization」

デバイスコードフローには 15 分のタイムアウトがあります。期限切れの場合:
- PRX コマンドを再実行して新しいコードを取得
- 正しい URL にアクセスし、表示された正確なコードを入力していることを確認

#### 「GitHub device authorization expired」

デバイスコードが期限切れになりました。コマンドを再試行するだけで、新しい認証フローが開始されます。

#### モデルが利用できない

利用可能なモデルは Copilot サブスクリプションの種類によって異なります:
- **Copilot Individual**: GPT-4o、GPT-4o-mini
- **Copilot Business/Enterprise**: Claude などの追加モデルが含まれる場合があります

[github.com/settings/copilot](https://github.com/settings/copilot) でサブスクリプションを確認してください。

#### レート制限

GitHub Copilot には OpenAI とは別のレート制限があります。レート制限に遭遇した場合は、PRX 設定の `fallback_providers` を使用して別のプロバイダーにフォールバックすることを検討してください。

---

## カスタム互換エンドポイント {#custom-compatible}

> OpenAI Chat Completions 形式に準拠する任意の LLM API に PRX を接続します。LiteLLM、vLLM、Groq、Mistral、xAI、Venice、Vercel AI、Cloudflare AI、HuggingFace Inference、およびその他の OpenAI 互換サービスで動作します。

### 前提条件

- OpenAI Chat Completions 形式（`/v1/chat/completions` または `/chat/completions`）を実装する稼働中の LLM API
- API キー（サービスが要求する場合）

### クイックセットアップ

#### 1. エンドポイントの特定

API のベース URL と認証方法を確認します。例:

- Groq: `https://api.groq.com/openai/v1`
- Mistral: `https://api.mistral.ai/v1`
- xAI: `https://api.x.ai/v1`
- ローカル vLLM: `http://localhost:8000/v1`
- LiteLLM プロキシ: `http://localhost:4000`

#### 2. 設定

```toml
[default]
provider = "compatible"
model = "your-model-name"

[providers.compatible]
api_key = "${YOUR_API_KEY}"
api_url = "https://api.your-provider.com/v1"
```

#### 3. 検証

```bash
prx doctor models
```

### 組み込み互換プロバイダー

PRX には人気のある OpenAI 互換サービスの事前設定エイリアスが含まれています:

| プロバイダー名 | エイリアス | ベース URL | 認証スタイル |
|--------------|---------|----------|------------|
| Venice | `venice` | `https://api.venice.ai` | Bearer |
| Vercel AI | `vercel`, `vercel-ai` | `https://api.vercel.ai` | Bearer |
| Cloudflare AI | `cloudflare`, `cloudflare-ai` | `https://gateway.ai.cloudflare.com/v1` | Bearer |
| Groq | `groq` | `https://api.groq.com/openai/v1` | Bearer |
| Mistral | `mistral` | `https://api.mistral.ai/v1` | Bearer |
| xAI | `xai`, `grok` | `https://api.x.ai/v1` | Bearer |
| Qianfan | `qianfan`, `baidu` | `https://aip.baidubce.com` | Bearer |
| Synthetic | `synthetic` | `https://api.synthetic.com` | Bearer |
| OpenCode Zen | `opencode`, `opencode-zen` | `https://opencode.ai/zen/v1` | Bearer |
| LiteLLM | `litellm`, `lite-llm` | 設定可能 | Bearer |
| vLLM | `vllm`, `v-llm` | 設定可能 | Bearer |
| HuggingFace | `huggingface`, `hf` | 設定可能 | Bearer |

### 設定リファレンス

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `api_key` | string | 任意 | API 認証キー |
| `api_url` | string | 必須 | API エンドポイントのベース URL |
| `model` | string | 必須 | 使用するモデル名/ID |
| `auth_style` | string | `"bearer"` | 認証ヘッダースタイル（下記参照） |

#### 認証スタイル

| スタイル | ヘッダー形式 | 用途 |
|-------|---------------|-------|
| `bearer` | `Authorization: Bearer <key>` | ほとんどのプロバイダー（デフォルト） |
| `x-api-key` | `x-api-key: <key>` | 一部の中国系プロバイダー |
| `custom` | カスタムヘッダー名 | 特殊ケース |

### 機能

#### 自動エンドポイント検出

PRX はベース URL に `/chat/completions` を自動的に追加します。エンドポイントパスを含める必要はありません:

```toml
# 正しい - PRX が /chat/completions を追加
api_url = "https://api.groq.com/openai/v1"

# これも正しい - 明示的なパスも動作
api_url = "https://api.groq.com/openai/v1/chat/completions"
```

#### Responses API フォールバック

OpenAI のより新しい Responses API をサポートするプロバイダーの場合、PRX は `/v1/chat/completions` が 404 を返した時に `/v1/responses` にフォールバックできます。これはデフォルトで有効ですが、サポートしていないプロバイダー（例: GLM/Zhipu）では無効化できます。

#### ネイティブツール呼び出し

ツールは OpenAI の標準的な関数呼び出し形式で送信されます:

```json
{
  "type": "function",
  "function": {
    "name": "tool_name",
    "description": "Tool description",
    "parameters": { "type": "object", "properties": {...} }
  }
}
```

プロバイダーは `tool_choice: "auto"` をサポートし、構造化 `tool_calls` レスポンスを適切にデシリアライズします。

#### ビジョンサポート

ビジョン対応モデルの場合、メッセージに `[IMAGE:data:image/png;base64,...]` マーカーとして埋め込まれた画像は、`image_url` コンテンツブロックを含む OpenAI ビジョン形式に自動変換されます。

#### ストリーミングサポート

互換プロバイダーはリアルタイムトークン配信のための SSE ストリーミングをサポートしています。ストリームイベントは以下のサポートでインクリメンタルに解析されます:
- `delta.content` テキストチャンク
- `delta.tool_calls`（インクリメンタルなツール呼び出し構築用）
- `[DONE]` マーカー検出
- 適切なタイムアウト処理

#### システムメッセージマージ

一部のプロバイダー（例: MiniMax）は `role: system` メッセージを拒否します。PRX は既知の非互換プロバイダーに対して、システムメッセージの内容を最初のユーザーメッセージに自動マージできます。これは既知の非互換プロバイダーではデフォルトで有効です。

#### HTTP/1.1 強制モード

一部のプロバイダー（特に DashScope/Qwen）は HTTP/2 ではなく HTTP/1.1 を要求します。PRX はこれらのエンドポイントを自動検出し、接続の信頼性のために HTTP/1.1 を強制します。

#### 推論コンテンツフォールバック

`content` の代わりに `reasoning_content` で出力を返す推論モデルの場合、PRX は自動的にフォールバックして推論テキストを抽出します。

### 高度な設定

#### ローカル LLM サーバー（vLLM、llama.cpp など）

```toml
[default]
provider = "compatible"
model = "meta-llama/Llama-3.1-8B-Instruct"

[providers.compatible]
api_url = "http://localhost:8000/v1"
# ローカルサーバーでは api_key は不要
```

#### LiteLLM プロキシ

```toml
[default]
provider = "litellm"
model = "gpt-4o"

[providers.litellm]
api_key = "${LITELLM_API_KEY}"
api_url = "http://localhost:4000"
```

#### 複数のカスタムプロバイダー

モデルルーターを使用して複数の互換プロバイダーを設定:

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[[model_routes]]
pattern = "groq/*"
provider = "compatible"
api_url = "https://api.groq.com/openai/v1"
api_key = "${GROQ_API_KEY}"

[[model_routes]]
pattern = "mistral/*"
provider = "compatible"
api_url = "https://api.mistral.ai/v1"
api_key = "${MISTRAL_API_KEY}"
```

### トラブルシューティング

#### 接続拒否

API エンドポイントに到達可能か確認してください:
```bash
curl -v https://api.your-provider.com/v1/models
```

#### 401 Unauthorized

- API キーが正しいことを確認
- 認証スタイルがプロバイダーと一致しているか確認（Bearer vs x-api-key）
- 一部のプロバイダーは追加ヘッダーが必要です。利用可能な場合は名前付きプロバイダーエイリアスを使用

#### 「role: system」が拒否される

プロバイダーがシステムメッセージをサポートしていない場合、PRX は既知のプロバイダーに対して自動的に処理するはずです。カスタムエンドポイントの場合、これはプロバイダーの制限です。回避策: システム指示を最初のユーザーメッセージに含めてください。

#### ストリーミングが機能しない

すべての OpenAI 互換 API がストリーミングをサポートしているわけではありません。ストリーミングに失敗した場合、PRX は自動的に非ストリーミングモードにフォールバックします。

#### モデルが見つからない

プロバイダーが期待する正確なモデル名/ID を確認してください。異なるプロバイダーは異なる命名規則を使用しています:
- Groq: `llama-3.3-70b-versatile`
- Mistral: `mistral-large-latest`
- xAI: `grok-2`

正しいモデル識別子についてはプロバイダーのドキュメントを確認してください。
