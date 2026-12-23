---
title: 埋め込みエンジン
description: Memoryの埋め込みエンジンの概要、プロバイダ抽象化、セマンティックベクトルがメモリ検索を支える仕組み。
---
# 埋め込みエンジン

埋め込みエンジンはMemoryのセマンティック検索機能の基盤です。テキストメモリを意味を捉えた高次元ベクトルに変換することで、キーワードマッチングを超えた類似性ベースの検索を可能にします。

## 動作の仕組み

埋め込みが有効でメモリが保存される場合、Memoryは次のことを行います：

1. メモリテキストを設定済みの埋め込みプロバイダに送信します。
2. ベクトル表現（通常768〜3072次元）を受け取ります。
3. ベクトルをメモリメタデータと共に保存します。
4. 検索時にコサイン類似度検索のためにベクトルを使用します。

```mermaid
graph LR
    TEXT["Memory Text"] --> PROVIDER["Embedding Provider<br/>Jina | OpenAI | Gemini"]
    PROVIDER --> VECTOR["Float Vector<br/>[0.012, -0.034, ...]"]
    VECTOR --> STORE["Vector Storage"]
    QUERY["Recall Query"] --> QPROVIDER["Same Provider"]
    QPROVIDER --> QVECTOR["Query Vector"]
    QVECTOR --> SEARCH["Cosine Similarity"]
    STORE --> SEARCH
    SEARCH --> RESULTS["Ranked Results"]
```

## プロバイダアーキテクチャ

`prx-memory-embed`クレートはすべての埋め込みバックエンドが実装するプロバイダトレイトを定義します。この設計によりアプリケーションコードを変更せずにプロバイダを切り替えられます。

サポートされるプロバイダ：

| プロバイダ | 環境キー | 説明 |
|-----------|---------|------|
| OpenAI互換 | `PRX_EMBED_PROVIDER=openai-compatible` | 任意のOpenAI互換API（OpenAI、Azure、ローカルサーバー） |
| Jina | `PRX_EMBED_PROVIDER=jina` | Jina AI埋め込みモデル |
| Gemini | `PRX_EMBED_PROVIDER=gemini` | Google Gemini埋め込みモデル |

## 設定

環境変数でプロバイダと認証情報を設定します：

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_api_key
PRX_EMBED_MODEL=jina-embeddings-v3
PRX_EMBED_BASE_URL=https://api.jina.ai  # optional, for custom endpoints
```

::: tip プロバイダフォールバックキー
`PRX_EMBED_API_KEY`が設定されていない場合、システムはプロバイダ固有キーにフォールバックします：
- Jina: `JINA_API_KEY`
- Gemini: `GEMINI_API_KEY`
:::

## 埋め込みを有効にするタイミング

| シナリオ | 埋め込みが必要か？ |
|---------|---------------|
| 小さなメモリセット（100件未満） | オプション -- 語彙検索で十分な場合がある |
| 大きなメモリセット（1000件以上） | 推奨 -- ベクトル類似度で検索が大幅に改善 |
| 自然言語クエリ | 推奨 -- セマンティックな意味を捉える |
| 正確なタグ/スコープフィルタリング | 不要 -- 語彙検索で対応可能 |
| 多言語検索 | 推奨 -- 多言語モデルは言語をまたいで機能する |

## パフォーマンス特性

- **レイテンシ:** プロバイダとモデルによって埋め込み呼び出しあたり50〜200ms。
- **バッチモード:** 複数のテキストを1回のAPI呼び出しにまとめてラウンドトリップを削減。
- **ローカルキャッシュ:** ベクトルはローカルに保存され再利用されます。新しいまたは変更されたメモリのみ埋め込み呼び出しが必要です。
- **100kベンチマーク:** 100,000件のエントリでの語彙+重要度+再近接度検索のp95検索は123ms以内（ネットワーク呼び出しなし）。

## 次のステップ

- [サポートモデル](#embedding-models) -- 詳細なモデル比較
- [バッチ処理](#batch-processing) -- 効率的なバルク埋め込み
- [リランキング](#reranking) -- より高い精度のための第2段階リランキング

---

## サポートされる埋め込みモデル {#embedding-models}

Memoryは`prx-memory-embed`クレートの統一アダプタインターフェースを通じて3つの埋め込みプロバイダファミリーをサポートします。

### OpenAI互換

OpenAI埋め込みエンドポイント形式（`/v1/embeddings`）に従う任意のAPIが使用できます。OpenAI自体、Azure OpenAI、ローカル推論サーバーなどが含まれます。

```bash
PRX_EMBED_PROVIDER=openai-compatible
PRX_EMBED_API_KEY=your_openai_key
PRX_EMBED_MODEL=text-embedding-3-small
PRX_EMBED_BASE_URL=https://api.openai.com  # optional
```

| モデル | 次元数 | 備考 |
|-------|-------|------|
| `text-embedding-3-small` | 1536 | 品質とコストのバランスが良い |
| `text-embedding-3-large` | 3072 | 最高品質、高コスト |
| `text-embedding-ada-002` | 1536 | レガシーモデル |

::: tip ローカル推論
プライバシーに敏感なデプロイメントでは、`PRX_EMBED_BASE_URL`をオープンソース埋め込みモデルを実行するローカル推論サーバー（Ollama、vLLM、text-embeddings-inferenceなど）に向けてください。
:::

### Jina AI

Jinaは検索タスクに最適化された高品質な多言語埋め込みモデルを提供します。

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3
```

| モデル | 次元数 | 備考 |
|-------|-------|------|
| `jina-embeddings-v3` | 1024 | 最新の多言語モデル |
| `jina-embeddings-v2-base-en` | 768 | 英語最適化 |
| `jina-embeddings-v2-base-code` | 768 | コード最適化 |

::: info フォールバックキー
`PRX_EMBED_API_KEY`が設定されていない場合、システムはフォールバックとして`JINA_API_KEY`をチェックします。
:::

### Google Gemini

Gemini埋め込みモデルはGoogle AI APIを通じて利用できます。

```bash
PRX_EMBED_PROVIDER=gemini
PRX_EMBED_API_KEY=your_gemini_key
PRX_EMBED_MODEL=text-embedding-004
```

| モデル | 次元数 | 備考 |
|-------|-------|------|
| `text-embedding-004` | 768 | 現在推奨のモデル |
| `embedding-001` | 768 | レガシーモデル |

::: info フォールバックキー
`PRX_EMBED_API_KEY`が設定されていない場合、システムはフォールバックとして`GEMINI_API_KEY`をチェックします。
:::

### モデルの選び方

| 優先事項 | 推奨モデル | プロバイダ |
|---------|-----------|-----------|
| 最高品質 | `text-embedding-3-large` | OpenAI互換 |
| コード向け最適 | `jina-embeddings-v2-base-code` | Jina |
| 多言語 | `jina-embeddings-v3` | Jina |
| プライバシー/ローカル | `openai-compatible`経由の任意のローカルモデル | セルフホスト |
| コスト効率 | `text-embedding-3-small` | OpenAI互換 |

### モデルの切り替え

埋め込みモデルを切り替えると、既存のベクトルは新しいモデルのベクトル空間と互換性がなくなります。`memory_reembed`ツールを使用して新しいモデルですべての保存済みメモリを再埋め込みします：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

::: warning
再埋め込みはすべての保存済みメモリに対してAPI呼び出しが必要です。大規模なデータベースでは、これには相当な時間とAPIコストがかかる場合があります。使用量の少ない時間帯に再埋め込みを計画してください。
:::

### 次のステップ

- [バッチ処理](#batch-processing) -- 効率的なバルク埋め込み
- [リランキングモデル](#reranking-models) -- 第2段階リランキングモデルオプション
- [設定リファレンス](/ja/memory/configuration/) -- すべての環境変数

---

## バッチ処理 {#batch-processing}

大量のメモリセットを扱う場合、テキストを1つずつ埋め込むのは非効率です。MemoryはAPIラウンドトリップを削減しスループットを向上させるバッチ埋め込みをサポートします。

### バッチ埋め込みの動作方法

各メモリに個別のAPI呼び出しを行う代わりに、バッチ処理は複数のテキストを1回のリクエストにまとめます。ほとんどの埋め込みプロバイダは1回の呼び出しで100〜2048件のテキストをサポートします。

```mermaid
graph LR
    subgraph Individual["Individual (slow)"]
        T1["Text 1"] --> API1["API Call 1"]
        T2["Text 2"] --> API2["API Call 2"]
        T3["Text 3"] --> API3["API Call 3"]
    end

    subgraph Batch["Batch (fast)"]
        B1["Text 1"] --> BATCH["Single API Call"]
        B2["Text 2"] --> BATCH
        B3["Text 3"] --> BATCH
    end
```

### ユースケース

#### 初期インポート

大量の既存知識をインポートする場合は`memory_import`を使用してメモリを読み込み、バッチ埋め込みをトリガーします：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_import",
    "arguments": {
      "data": "... exported memory JSON ..."
    }
  }
}
```

#### モデル変更後の再埋め込み

新しい埋め込みモデルに切り替えるとき、`memory_reembed`ツールはバッチで保存済みのすべてのメモリを処理します：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

#### ストレージコンパクション

`memory_compact`ツールはストレージを最適化し、古くなったまたは欠落しているベクトルを持つエントリの再埋め込みをトリガーできます：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_compact",
    "arguments": {}
  }
}
```

### パフォーマンスのヒント

| ヒント | 説明 |
|-------|------|
| バッチ対応プロバイダを使用 | JinaおよびOpenAI互換エンドポイントは大きなバッチサイズをサポート |
| 低使用時間帯に実行 | バッチ操作はリアルタイムクエリと同じAPIクォータを消費 |
| メトリクスでモニタリング | `/metrics`エンドポイントで埋め込み呼び出し数とレイテンシを追跡 |
| 効率的なモデルを選択 | 小さいモデル（768次元）は大きいモデル（3072次元）より速く埋め込める |

### レート制限

ほとんどの埋め込みプロバイダはレート制限を適用します。Memoryはレート制限レスポンス（HTTP 429）を自動バックオフで処理します。持続的なレート制限に直面する場合は：

- 一度に処理するメモリを減らしてバッチサイズを削減する。
- より高いレート制限を持つプロバイダを使用する。
- バッチ操作を長い時間ウィンドウにまたがって分散させる。

::: tip
大規模な再埋め込み操作では、レート制限を完全に回避するためにローカル推論サーバーの使用を検討してください。`PRX_EMBED_PROVIDER=openai-compatible`を設定し、`PRX_EMBED_BASE_URL`をローカルサーバーに向けてください。
:::

### 次のステップ

- [サポートモデル](#embedding-models) -- 適切な埋め込みモデルを選択
- [ストレージバックエンド](/ja/memory/storage/) -- ベクトルの保存場所
- [設定リファレンス](/ja/memory/configuration/) -- すべての環境変数

---

## リランキングエンジン {#reranking}

リランキングはオプションの第2段階検索ステップで、専用のクロスエンコーダモデルを使用して候補結果を並べ替えます。埋め込みベースの検索は高速ですが、細かい関連性を捉えられない可能性がある事前計算されたベクトルで動作します。リランキングはより強力なモデルを小さな候補セットに適用し、精度を大幅に向上させます。

### 動作の仕組み

1. **第1段階（検索）：** ベクトル類似度検索が幅広い候補セット（例：上位50件）を返します。
2. **第2段階（リランキング）：** クロスエンコーダモデルが各候補をクエリに対してスコアリングし、洗練されたランキングを生成します。
3. **最終結果：** リランク済みの上位k件の結果が呼び出し元に返されます。

```mermaid
graph LR
    QUERY["Recall Query"] --> EMBED["Embedding Search<br/>Top 50 Candidates"]
    EMBED --> RERANK["Reranker<br/>Cross-Encoder Scoring"]
    RERANK --> RESULTS["Reranked Top-K"]
```

### リランキングが重要な理由

| メトリクス | リランキングなし | リランキングあり |
|-----------|-------------|-------------|
| 検索カバレッジ | 高い（幅広い検索） | 同じ（変わらない） |
| 上位5件の精度 | 中程度 | 大幅に向上 |
| レイテンシ | 低い（~50ms） | 高い（~150ms追加） |
| APIコスト | 埋め込みのみ | 埋め込み + リランキング |

リランキングが最も価値を発揮するのは：

- メモリデータベースが大きい場合（1000件以上）。
- クエリが曖昧または自然言語の場合。
- レイテンシよりも結果リストの上位の精度が重要な場合。

### サポートされるプロバイダ

| プロバイダ | 設定値 | 説明 |
|-----------|--------|------|
| Jina | `PRX_RERANK_PROVIDER=jina` | Jina AIリランカーモデル |
| Cohere | `PRX_RERANK_PROVIDER=cohere` | Cohereリランク API |
| Pinecone | `PRX_RERANK_PROVIDER=pinecone` | Pineconeリランクサービス |
| Pinecone互換 | `PRX_RERANK_PROVIDER=pinecone-compatible` | カスタムPinecone互換エンドポイント |
| なし | `PRX_RERANK_PROVIDER=none` | リランキングを無効化 |

### 設定

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

::: tip プロバイダフォールバックキー
`PRX_RERANK_API_KEY`が設定されていない場合、システムはプロバイダ固有キーにフォールバックします：
- Jina: `JINA_API_KEY`
- Cohere: `COHERE_API_KEY`
- Pinecone: `PINECONE_API_KEY`
:::

### リランキングの無効化

リランキングなしで実行するには、`PRX_RERANK_PROVIDER`変数を省略するか明示的に設定します：

```bash
PRX_RERANK_PROVIDER=none
```

リランキングステージなしでも語彙マッチングとベクトル類似度を使用して検索は機能します。

### 次のステップ

- [リランキングモデル](#reranking-models) -- 詳細なモデル比較
- [埋め込みエンジン](/ja/memory/embedding/) -- 第1段階検索
- [設定リファレンス](/ja/memory/configuration/) -- すべての環境変数

---

## リランキングモデル {#reranking-models}

Memoryは`prx-memory-rerank`クレートを通じて複数のリランキングプロバイダをサポートします。各プロバイダは同じアダプタトレイトを実装し、シームレスな切り替えを可能にします。

### Jina AI

Jinaは多言語サポートを持つクロスエンコーダリランキングモデルを提供します。

```bash
PRX_RERANK_PROVIDER=jina
PRX_RERANK_API_KEY=your_jina_key
PRX_RERANK_MODEL=jina-reranker-v2-base-multilingual
```

| モデル | 備考 |
|-------|------|
| `jina-reranker-v2-base-multilingual` | 多言語クロスエンコーダ |
| `jina-reranker-v1-base-en` | 英語最適化 |

::: info
Jinaリランキングは埋め込みと同じAPIキーを使用できます。`JINA_API_KEY`を一度設定するだけで両方をカバーできます。
:::

### Cohere

CohereはRerank APIを通じて高品質なリランキングを提供します。

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

| モデル | 備考 |
|-------|------|
| `rerank-v3.5` | 最新モデル、最高品質 |
| `rerank-english-v3.0` | 英語最適化 |
| `rerank-multilingual-v3.0` | 多言語サポート |

### Pinecone

Pineconeは推論APIの一部としてリランキングを提供します。

```bash
PRX_RERANK_PROVIDER=pinecone
PRX_RERANK_API_KEY=your_pinecone_key
PRX_RERANK_MODEL=bge-reranker-v2-m3
```

カスタムPinecone互換エンドポイントの場合：

```bash
PRX_RERANK_PROVIDER=pinecone-compatible
PRX_RERANK_API_KEY=your_key
PRX_RERANK_ENDPOINT=https://your-endpoint.example.com
PRX_RERANK_API_VERSION=2025-01
```

### リランカーの選び方

| 優先事項 | 推奨プロバイダ | モデル |
|---------|-------------|-------|
| 最高品質 | Cohere | `rerank-v3.5` |
| 多言語 | Jina | `jina-reranker-v2-base-multilingual` |
| Pineconeと統合 | Pinecone | `bge-reranker-v2-m3` |
| リランキング不要 | -- | `PRX_RERANK_PROVIDER=none` |

### 埋め込みとリランキングの組み合わせ

高品質な設定として、Jina埋め込みとCohereリランキングを組み合わせるのが一般的です：

```bash
# Embedding
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3

# Reranking
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

このセットアップはJinaの高速な多言語埋め込みによる幅広い検索と、Cohereの高精度リランカーによる最終的な順序付けを活用します。

### 次のステップ

- [埋め込みモデル](#embedding-models) -- 第1段階埋め込みモデルオプション
- [設定リファレンス](/ja/memory/configuration/) -- すべての環境変数
