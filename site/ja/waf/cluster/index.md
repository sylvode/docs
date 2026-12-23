---
title: クラスターモード概要
description: "水平スケーリングのためのWAFクラスターモード。QUICベースのノード間通信、Raftインスパイアのリーダー選出、ルール/設定の自動同期、mTLS証明書管理。"
---
# クラスターモード

WAFは水平スケーリングと高可用性のためのマルチノードクラスターデプロイメントをサポートします。クラスターモードはQUICベースのノード間通信、Raftインスパイアのリーダー選出、すべてのノード間でのルール、設定、セキュリティイベントの自動同期を使用します。

::: info
クラスターモードは完全にオプトインです。デフォルトでは、WAFはクラスターのオーバーヘッドなしでスタンドアロンモードで実行されます。設定に`[cluster]`セクションを追加することで有効化します。
:::

## アーキテクチャ

WAFクラスターは1つの**メイン**ノードと1つ以上の**ワーカー**ノードで構成されます：

```mermaid
graph TB
    subgraph Cluster["WAF Cluster"]
        MAIN["Main Node (node-a)<br/>Leader Election + Config Source"]
        WORKER1["Worker Node (node-b)<br/>Traffic Processing"]
        WORKER2["Worker Node (node-c)<br/>Traffic Processing"]
    end

    DB["PostgreSQL<br/>(Shared or Replicated)"]

    MAIN <-->|QUIC + mTLS| WORKER1
    MAIN <-->|QUIC + mTLS| WORKER2
    MAIN --> DB
    WORKER1 --> DB
    WORKER2 --> DB
```

### ノードロール

| ロール | 説明 |
|------|-------------|
| `main` | 権威ある設定とルールセットを保持。ワーカーに更新をプッシュ。リーダー選出に参加。 |
| `worker` | トラフィックを処理しWAFパイプラインを適用。メインノードから設定とルールの更新を受信。セキュリティイベントをメインにプッシュバック。 |
| `auto` | Raftインスパイアのリーダー選出に参加。どのノードもメインになれる。 |

## 同期されるデータ

| データ | 方向 | 間隔 |
|------|-----------|----------|
| ルール | メインからワーカー | 10秒ごと（設定可能） |
| 設定 | メインからワーカー | 30秒ごと（設定可能） |
| セキュリティイベント | ワーカーからメイン | 5秒ごとまたは100イベント（先に達した方） |
| 統計 | ワーカーからメイン | 10秒ごと |

## ノード間通信

すべてのクラスター通信は相互TLS（mTLS）を持つQUIC（Quinn経由）でUDP上で使用します：

- **ポート：** `16851`（デフォルト）
- **暗号化：** 自動生成または事前プロビジョニング済み証明書を使用したmTLS
- **プロトコル：** QUICストリーム上のカスタムバイナリプロトコル
- **接続：** 自動再接続を伴う持続的接続

## リーダー選出

`role = "auto"`が設定されている場合、ノードはRaftインスパイアの選出プロトコルを使用します：

| パラメーター | デフォルト | 説明 |
|-----------|---------|-------------|
| `timeout_min_ms` | `150` | 最小選出タイムアウト（ランダム範囲） |
| `timeout_max_ms` | `300` | 最大選出タイムアウト（ランダム範囲） |
| `heartbeat_interval_ms` | `50` | メインからワーカーへのハートビート間隔 |
| `phi_suspect` | `8.0` | Phi累積障害検知器の疑わしきしきい値 |
| `phi_dead` | `12.0` | Phi累積障害検知器の死亡しきい値 |

メインノードが到達不能になると、ワーカーは選出を開始する前に設定された範囲内でランダムなタイムアウトを待機します。多数票を最初に受けたノードが新しいメインになります。

## ヘルス監視

クラスターヘルスチェッカーはすべてのノードで実行され、ピア接続を監視します：

```toml
[cluster.health]
check_interval_secs   = 5    # Health check frequency
max_missed_heartbeats = 3    # Mark peer as unhealthy after N misses
```

不健全なノードはリカバリして再同期するまでクラスターから除外されます。

## 証明書管理

クラスターノードはmTLS証明書を使用して互いを認証します：

- **自動生成モード：** メインノードが最初の起動時にCA証明書を生成し、ノード証明書を自動的に署名します。ワーカーノードはジョインプロセス中に証明書を受け取ります。
- **事前プロビジョニングモード：** 証明書はオフラインで生成され、起動前に各ノードに配布されます。

```toml
[cluster.crypto]
ca_cert        = "/certs/cluster-ca.pem"
node_cert      = "/certs/node-a.pem"
node_key       = "/certs/node-a.key"
auto_generate  = true
ca_validity_days    = 3650   # 10 years
node_validity_days  = 365    # 1 year
renewal_before_days = 7      # Auto-renew 7 days before expiry
```

## 次のステップ

- [クラスターデプロイメント](#deployment) -- ステップバイステップのマルチノードセットアップガイド
- [設定リファレンス](/ja/waf/configuration/#reference) -- すべてのクラスター設定キー
- [トラブルシューティング](/ja/waf/troubleshooting/) -- 一般的なクラスターの問題

---

## クラスターデプロイメント {#deployment}

このガイドでは、1つのメインノードと2つのワーカーノードからなる3ノードWAFクラスターのデプロイについて説明します。

### 前提条件

- UDPポート`16851`でネットワーク接続された3台のサーバー（またはDockerホスト）
- すべてのノードからアクセス可能なPostgreSQL 16+（共有またはレプリケート）
- 各ノードにインストールされたWAFバイナリ（またはDockerイメージが利用可能）

### ステップ1：クラスター証明書の生成

cert-initコンテナまたはOpenSSLを使用して手動でCAとノード証明書を生成します。

**Docker Composeを使用（推奨）：**

リポジトリには証明書生成を処理する`docker-compose.cluster.yml`ファイルが含まれています：

```bash
# Generate certificates
docker compose -f docker-compose.cluster.yml run --rm cert-init
```

これにより共有ボリュームに証明書が作成されます：

```
cluster_certs/
├── cluster-ca.pem      # CA certificate
├── cluster-ca.key      # CA private key (main node only)
├── node-a.pem          # Main node certificate
├── node-a.key          # Main node private key
├── node-b.pem          # Worker node B certificate
├── node-b.key          # Worker node B private key
├── node-c.pem          # Worker node C certificate
└── node-c.key          # Worker node C private key
```

**auto_generateを使用：**

または、メインノードで`auto_generate = true`を設定します。ワーカーノードはジョインプロセス中に証明書を受け取ります：

```toml
[cluster.crypto]
auto_generate = true
```

### ステップ2：メインノードの設定

`configs/cluster-node-a.toml`を作成：

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-a"
role        = "main"
listen_addr = "0.0.0.0:16851"
seeds       = []                # Main has no seeds

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
ca_key    = "/certs/cluster-ca.key"   # Main holds the CA key
node_cert = "/certs/node-a.pem"
node_key  = "/certs/node-a.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5
stats_interval_secs        = 10
events_queue_size          = 10000

[cluster.election]
timeout_min_ms        = 150
timeout_max_ms        = 300
heartbeat_interval_ms = 50

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### ステップ3：ワーカーノードの設定

`configs/cluster-node-b.toml`を作成（node-cも同様）：

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-b"
role        = "worker"
listen_addr = "0.0.0.0:16851"
seeds       = ["node-a:16851"]    # Points to the main node

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
node_cert = "/certs/node-b.pem"
node_key  = "/certs/node-b.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### ステップ4：クラスターの起動

**Docker Composeで：**

```bash
docker compose -f docker-compose.cluster.yml up -d
```

**手動で：**

データベース、メイン、ワーカーの順にノードを起動：

```bash
# On each node
prx-waf -c /etc/waf/config.toml run
```

### ステップ5：クラスターの確認

任意のノードからクラスターステータスを確認：

```bash
# Via the admin UI — navigate to the Cluster dashboard

# Via the API
curl -H "Authorization: Bearer $TOKEN" http://node-a:9527/api/cluster/status
```

期待されるレスポンス：

```json
{
  "cluster_enabled": true,
  "node_id": "node-a",
  "role": "main",
  "peers": [
    {"node_id": "node-b", "role": "worker", "status": "healthy"},
    {"node_id": "node-c", "role": "worker", "status": "healthy"}
  ],
  "sync": {
    "last_rule_sync": "2026-03-21T10:00:00Z",
    "last_config_sync": "2026-03-21T10:00:00Z"
  }
}
```

### ロードバランサーの統合

クラスター全体にクライアントトラフィックを分散するために、クラスターの前に外部ロードバランサー（HAProxy、Nginx、またはクラウドLBなど）を配置：

```
                    ┌──── node-a (main)   :80/:443
Client → LB ───────┼──── node-b (worker) :80/:443
                    └──── node-c (worker) :80/:443
```

各ノードはWAFパイプラインを通じてトラフィックを独立して処理します。メインノードはトラフィック処理ノードでもあります -- 調整業務のみに限定されません。

::: tip
ロードバランサーのヘルスチェックには`/health`エンドポイントを使用：
```
GET http://node-a/health → 200 OK
```
:::

### クラスターのスケーリング

新しいワーカーノードを追加するには：

1. 新しいノードの証明書を生成（または`auto_generate`を使用）
2. `seeds = ["node-a:16851"]`で新しいノードを設定
3. ノードを起動 -- 自動的にクラスターに参加して同期します

ノードを削除するには、単純に停止します。クラスターヘルスチェッカーが離脱を検出し、同期から除外します。

### 次のステップ

- [クラスターモード概要](/ja/waf/cluster/) -- アーキテクチャと同期の詳細
- [設定リファレンス](/ja/waf/configuration/#reference) -- すべてのクラスター設定キー
- [トラブルシューティング](/ja/waf/troubleshooting/) -- 一般的なクラスターデプロイメントの問題
