---
title: MCP統合
description: MemoryのMCPプロトコル統合、サポートされるツール、リソース、テンプレート、トランスポートモード。
---
# MCP統合

MemoryはネイティブのMCP（Model Context Protocol）サーバーとして構築されています。メモリ操作をMCPツールとして、ガバナンススキルをMCPリソースとして、標準化されたメモリインタラクションのためのペイロードテンプレートを公開します。

## トランスポートモード

### stdio

stdioトランスポートは標準入出力を通じて通信します。Claude Code、Codex、OpenClawなどのMCPクライアントとの直接統合に理想的です。

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

### HTTP

HTTPトランスポートは追加の運用エンドポイントを持つネットワークアクセス可能なサーバーを提供します。

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

HTTP専用エンドポイント：

| エンドポイント | 説明 |
|------------|------|
| `GET /health` | ヘルスチェック |
| `GET /metrics` | Prometheusメトリクス |
| `GET /metrics/summary` | JSONメトリクスサマリー |
| `POST /mcp/session/renew` | ストリーミングセッションを更新 |

## MCPクライアント設定

MCPクライアントの設定ファイルにMemoryを追加します：

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/data/memory-db.json"
      }
    }
  }
}
```

::: tip
パス解決の問題を避けるために、`command`と`PRX_MEMORY_DB`の両方に絶対パスを使用してください。
:::

## MCPツール

MemoryはMCPの`tools/call`インターフェースを通じて以下のツールを公開します：

### コアメモリ操作

| ツール | 説明 |
|-------|------|
| `memory_store` | テキスト、スコープ、タグ、メタデータで新しいメモリエントリを保存 |
| `memory_recall` | 語彙、ベクトル、リランク検索を使用してクエリにマッチするメモリを呼び出す |
| `memory_update` | 既存のメモリエントリを更新 |
| `memory_forget` | IDでメモリエントリを削除 |

### バルク操作

| ツール | 説明 |
|-------|------|
| `memory_export` | すべてのメモリを移植可能なJSON形式でエクスポート |
| `memory_import` | エクスポートからメモリをインポート |
| `memory_migrate` | ストレージバックエンド間を移行 |
| `memory_reembed` | 現在の埋め込みモデルですべてのメモリを再埋め込み |
| `memory_compact` | ストレージをコンパクト化・最適化 |

### 進化

| ツール | 説明 |
|-------|------|
| `memory_evolve` | トレイン/ホールドアウト受け入れと制約ゲーティングでメモリを進化させる |

### スキル検索

| ツール | 説明 |
|-------|------|
| `memory_skill_manifest` | ガバナンススキルのスキルマニフェストを返す |

## MCPリソース

MemoryはガバナンスキルパッケージをMCPリソースとして公開します：

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/list", "params": {}}
```

特定のリソースを読み込みます：

```json
{"jsonrpc": "2.0", "id": 2, "method": "resources/read", "params": {"uri": "prx://skills/governance"}}
```

## リソーステンプレート

ペイロードテンプレートはクライアントが標準化されたメモリ操作を構築するのを助けます：

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/templates/list", "params": {}}
```

テンプレートを使用してストアペイロードを生成します：

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "resources/read",
  "params": {
    "uri": "prx://templates/memory-store?text=Pitfall:+always+handle+errors&scope=global"
  }
}
```

## ストリーミングセッション

HTTPトランスポートはストリーミングレスポンス用のServer-Sent Events（SSE）をサポートします。セッションには設定可能なTTLがあります：

```bash
PRX_MEMORY_STREAM_SESSION_TTL_MS=300000  # 5 minutes
```

期限切れ前にセッションを更新します：

```bash
curl -X POST "http://127.0.0.1:8787/mcp/session/renew?session=SESSION_ID"
```

## 標準化プロファイル

Memoryはメモリエントリのタグ付けと検証方法を制御する2つの標準化プロファイルをサポートします：

| プロファイル | 説明 |
|-----------|------|
| `zero-config` | 最小制約、任意のタグとスコープを受け入れる（デフォルト） |
| `governed` | 厳格なタグの正規化、レシオ境界、品質制約 |

```bash
PRX_MEMORY_STANDARD_PROFILE=governed
PRX_MEMORY_DEFAULT_PROJECT_TAG=my-project
PRX_MEMORY_DEFAULT_TOOL_TAG=mcp
PRX_MEMORY_DEFAULT_DOMAIN_TAG=backend
```

## 次のステップ

- [クイックスタート](/ja/memory/getting-started/installation#quickstart) -- 最初の保存・呼び出し操作
- [設定リファレンス](/ja/memory/configuration/) -- すべての環境変数
- [トラブルシューティング](/ja/memory/troubleshooting/) -- 一般的なMCP問題

---

## Rust APIリファレンス {#api}

MemoryはRustワークスペースとして7つのクレートで構成されています。各クレートは独立して使用するか、組み合わせて使用できる焦点を絞ったAPIを提供します。

### クレート概要

#### prx-memory-core

スコアリング、進化、メモリエントリ表現のためのコアドメインプリミティブ。

```toml
[dependencies]
prx-memory-core = "0.1"
```

主要な型：
- テキスト、スコープ、タグ、重要度、メタデータを持つメモリエントリ構造体。
- 関連性ランキングのためのスコアリングプリミティブ。
- トレイン/ホールドアウト受け入れテストのための進化型。

#### prx-memory-embed

埋め込みプロバイダの抽象化とアダプタ。

```toml
[dependencies]
prx-memory-embed = "0.1"
```

すべての埋め込みプロバイダが実装する非同期トレイトを提供します：

```rust
// Conceptual API (simplified)
#[async_trait]
pub trait EmbedProvider: Send + Sync {
    async fn embed(&self, texts: &[&str]) -> Result<Vec<Vec<f32>>, EmbedError>;
}
```

組み込み実装：
- `OpenAiCompatibleProvider` -- OpenAI互換の埋め込みAPI
- `JinaProvider` -- Jina AI埋め込み
- `GeminiProvider` -- Google Gemini埋め込み

#### prx-memory-rerank

リランクプロバイダの抽象化とアダプタ。

```toml
[dependencies]
prx-memory-rerank = "0.1"
```

リランキングの非同期トレイトを提供します：

```rust
// Conceptual API (simplified)
#[async_trait]
pub trait RerankProvider: Send + Sync {
    async fn rerank(
        &self,
        query: &str,
        documents: &[&str],
    ) -> Result<Vec<RerankResult>, RerankError>;
}
```

組み込み実装：
- `JinaReranker`
- `CohereReranker`
- `PineconeReranker`

#### prx-memory-ai

埋め込みとリランキングを組み合わせた統一プロバイダ抽象化。

```toml
[dependencies]
prx-memory-ai = "0.1"
```

このクレートは環境変数から埋め込みとリランキングプロバイダの両方を設定するための単一エントリポイントを提供します。

#### prx-memory-skill

MCPリソース配布のための組み込みガバナンススキルペイロード。

```toml
[dependencies]
prx-memory-skill = "0.1"
```

MCPリソースプロトコルを通じて検索可能な静的スキル定義とペイロードテンプレートを提供します。

#### prx-memory-storage

ローカル永続ストレージエンジン。

```toml
[dependencies]
prx-memory-storage = "0.1"

# With LanceDB support
[dependencies]
prx-memory-storage = { version = "0.1", features = ["lancedb-backend"] }
```

以下のストレージトレイト実装を提供します：
- JSONファイルベースストレージ
- ベクトル列を持つSQLite
- LanceDB（オプション、フィーチャーフラグの背後）

#### prx-memory-mcp

他のすべてのクレートを実行可能なデーモンに組み合わせたMCPサーバーサーフェス。

```toml
[dependencies]
prx-memory-mcp = "0.1"
```

このクレートは通常ライブラリ依存関係として使用されません。`prx-memoryd`バイナリを提供します。

### エラー処理

すべてのクレートは型付きエラー列挙体に`thiserror`を使用します。エラーは`?`演算子を使用して伝播し、本番コードではパニックに変換されません。

```rust
// Example error pattern
use thiserror::Error;

#[derive(Error, Debug)]
pub enum EmbedError {
    #[error("API request failed: {0}")]
    Request(#[from] reqwest::Error),
    #[error("API key not configured")]
    MissingApiKey,
    #[error("Unexpected response: {0}")]
    Response(String),
}
```

### 並行性

- 同期ミューテックスは`parking_lot::Mutex`を使用します（毒化なし）。
- 非同期ミューテックスは`tokio::sync::Mutex`を使用します。
- `std::sync::Mutex`は本番コードで禁止されています。
- 共有不変データは`Arc<str>`または`Arc<T>`を使用します。

### 依存関係

すべてのネットワークリクエストは`rustls-tls`付きの`reqwest`を使用します（OpenSSL依存なし）。シリアル化は`serde`と`serde_json`を使用します。

### 次のステップ

- [埋め込みモデル](/ja/memory/embedding/#embedding-models) -- プロバイダ固有の設定
- [ストレージバックエンド](/ja/memory/storage/) -- ストレージトレイト実装
- [設定リファレンス](/ja/memory/configuration/) -- 環境変数リファレンス
