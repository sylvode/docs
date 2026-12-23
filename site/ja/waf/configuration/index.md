---
title: 設定概要
description: "WAF設定の仕組み。TOMLコンフィグファイル構造、環境変数のオーバーライド、ファイルベース設定とデータベース保存設定の関係。"
---
# 設定

WAFは`-c` / `--config`フラグで渡されるTOMLファイルを通じて設定されます。デフォルトパスは`configs/default.toml`です。

```bash
prx-waf -c /etc/waf/config.toml run
```

## 設定ソース

WAFは2つの設定レイヤーを使用します：

| ソース | スコープ | 説明 |
|--------|-------|-------------|
| TOMLファイル | サーバー起動 | プロキシポート、データベースURL、キャッシュ、HTTP/3、セキュリティ、クラスター |
| データベース | ランタイム | ホスト、ルール、証明書、プラグイン、トンネル、通知 |

TOMLファイルには起動時に必要な設定が含まれます（ポート、データベース接続、クラスター設定）。ホストやルールなどのランタイム設定はPostgreSQLに保存され、管理UIまたはREST APIで管理されます。

## 設定ファイル構造

TOMLコンフィグファイルには以下のセクションがあります：

```toml
[proxy]          # Reverse proxy listener addresses
[api]            # Admin API listener address
[storage]        # PostgreSQL connection
[cache]          # Response cache settings
[http3]          # HTTP/3 QUIC settings
[security]       # Admin API security (IP allowlist, rate limit, CORS)
[rules]          # Rule engine settings (directory, hot-reload, sources)
[crowdsec]       # CrowdSec integration
[cluster]        # Cluster mode (optional)
```

### 最小設定

開発用の最小設定：

```toml
[proxy]
listen_addr = "0.0.0.0:80"

[api]
listen_addr = "127.0.0.1:9527"

[storage]
database_url = "postgresql://prx_waf:prx_waf@127.0.0.1:5432/prx_waf"
```

### 本番設定

すべてのセキュリティ機能を持つ本番設定：

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"
worker_threads  = 4

[api]
listen_addr = "127.0.0.1:9527"

[storage]
database_url    = "postgresql://prx_waf:STRONG_PASSWORD@db.internal:5432/prx_waf"
max_connections = 20

[cache]
enabled          = true
max_size_mb      = 512
default_ttl_secs = 120
max_ttl_secs     = 3600

[security]
admin_ip_allowlist     = ["10.0.0.0/8"]
max_request_body_bytes = 10485760
api_rate_limit_rps     = 100
cors_origins           = ["https://admin.example.com"]

[rules]
dir                    = "rules/"
hot_reload             = true
reload_debounce_ms     = 500
enable_builtin_owasp   = true
enable_builtin_bot     = true
enable_builtin_scanner = true
```

## ホスト設定

静的デプロイメントのためにTOMLファイルでホストを定義できます：

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "127.0.0.1"
remote_port = 8080
ssl         = false
guard_status = true
```

::: tip
動的な環境では、TOMLファイルの代わりに管理UIまたはREST APIでホストを管理してください。データベースに保存されたホストはTOMLで定義されたホストより優先されます。
:::

## データベースマイグレーション

WAFには必要なデータベーススキーマを作成する8つのマイグレーションファイルが含まれています：

```bash
# Run migrations
prx-waf -c configs/default.toml migrate

# Create default admin user
prx-waf -c configs/default.toml seed-admin
```

マイグレーションはべき等で、複数回実行しても安全です。

## Docker環境

Dockerデプロイメントでは、設定値は通常`docker-compose.yml`で設定されます：

```yaml
services:
  waf:
    environment:
      - DATABASE_URL=postgresql://prx_waf:prx_waf@postgres:5432/prx_waf
    volumes:
      - ./configs/default.toml:/app/configs/default.toml
```

## 次のステップ

- [設定リファレンス](#reference) -- タイプとデフォルト付きのすべてのTOMLキーのドキュメント
- [インストール](/ja/waf/getting-started/installation) -- 初期セットアップとデータベースマイグレーション
- [クラスターモード](/ja/waf/cluster/) -- クラスター固有の設定

---

## 設定リファレンス {#reference}

このページはWAF TOMLコンフィグファイルのすべての設定キーを文書化しています。デフォルト設定ファイルは`configs/default.toml`です。

### プロキシ設定（`[proxy]`）

リバースプロキシリスナーを制御する設定。

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `listen_addr` | `string` | `"0.0.0.0:80"` | HTTPリスナーアドレス |
| `listen_addr_tls` | `string` | `"0.0.0.0:443"` | HTTPSリスナーアドレス |
| `worker_threads` | `integer \| null` | `null`（CPU数） | プロキシワーカースレッド数。nullの場合、論理CPUコア数を使用。 |

### API設定（`[api]`）

管理APIと管理UIの設定。

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `listen_addr` | `string` | `"127.0.0.1:9527"` | 管理API + UIリスナーアドレス。localhostのみにアクセスを制限するために本番環境では`127.0.0.1`にバインド。 |

### ストレージ設定（`[storage]`）

PostgreSQLデータベース接続。

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `database_url` | `string` | `"postgresql://prx_waf:prx_waf@127.0.0.1:5432/prx_waf"` | PostgreSQL接続URL |
| `max_connections` | `integer` | `20` | プール内の最大データベース接続数 |

### キャッシュ設定（`[cache]`）

インメモリmokaLRUキャッシュを使用したレスポンスキャッシング設定。

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `enabled` | `boolean` | `true` | レスポンスキャッシングを有効化 |
| `max_size_mb` | `integer` | `256` | キャッシュの最大サイズ（メガバイト） |
| `default_ttl_secs` | `integer` | `60` | キャッシュされたレスポンスのデフォルトTTL（秒） |
| `max_ttl_secs` | `integer` | `3600` | 最大TTLキャップ（秒）。上流ヘッダーに関係なく、これより長くキャッシュすることはできません。 |

### HTTP/3設定（`[http3]`）

QUICを通じたHTTP/3（Quinnライブラリ）。

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `enabled` | `boolean` | `false` | HTTP/3サポートを有効化 |
| `listen_addr` | `string` | `"0.0.0.0:443"` | QUICリスナーアドレス（UDP） |
| `cert_pem` | `string` | -- | TLS証明書へのパス（PEMフォーマット） |
| `key_pem` | `string` | -- | TLS秘密鍵へのパス（PEMフォーマット） |

::: warning
HTTP/3には有効なTLS証明書が必要です。`enabled = true`の場合、`cert_pem`と`key_pem`の両方を設定する必要があります。
:::

### セキュリティ設定（`[security]`）

管理APIとプロキシのセキュリティ設定。

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `admin_ip_allowlist` | `string[]` | `[]` | 管理APIへのアクセスが許可されたIP/CIDRのリスト。空はすべてを許可。 |
| `max_request_body_bytes` | `integer` | `10485760`（10 MB） | 最大リクエストボディサイズ（バイト）。これを超えるリクエストは413で拒否。 |
| `api_rate_limit_rps` | `integer` | `0` | 管理API用のIP別レート制限（リクエスト毎秒）。`0`は無効。 |
| `cors_origins` | `string[]` | `[]` | 管理API用のCORS許可オリジン。空はすべてのオリジンを許可。 |

### ルール設定（`[rules]`）

ルールエンジン設定。

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `dir` | `string` | `"rules/"` | ルールファイルを含むディレクトリ |
| `hot_reload` | `boolean` | `true` | 自動ルールリロードのためのファイルシステム監視を有効化 |
| `reload_debounce_ms` | `integer` | `500` | ファイル変更イベントのデバウンスウィンドウ（ミリ秒） |
| `enable_builtin_owasp` | `boolean` | `true` | 内蔵OWASP CRSルールを有効化 |
| `enable_builtin_bot` | `boolean` | `true` | 内蔵ボット検出ルールを有効化 |
| `enable_builtin_scanner` | `boolean` | `true` | 内蔵スキャナー検出ルールを有効化 |

#### ルールソース（`[[rules.sources]]`）

複数のルールソース（ローカルディレクトリまたはリモートURL）を設定：

| キー | タイプ | 必須 | 説明 |
|-----|------|----------|-------------|
| `name` | `string` | はい | ソース名（例：`"custom"`、`"owasp-crs"`） |
| `path` | `string` | いいえ | ローカルディレクトリパス |
| `url` | `string` | いいえ | ルール取得のためのリモートURL |
| `format` | `string` | はい | ルールフォーマット：`"yaml"`、`"json"`、または`"modsec"` |
| `update_interval` | `integer` | いいえ | 自動更新間隔（秒）（リモートソースのみ） |

```toml
[[rules.sources]]
name   = "custom"
path   = "rules/custom/"
format = "yaml"

[[rules.sources]]
name            = "owasp-crs"
url             = "https://example.com/rules/owasp.yaml"
format          = "yaml"
update_interval = 86400
```

### CrowdSec設定（`[crowdsec]`）

CrowdSec脅威インテリジェンス統合。

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `enabled` | `boolean` | `false` | CrowdSec統合を有効化 |
| `mode` | `string` | `"bouncer"` | 統合モード：`"bouncer"`、`"appsec"`、または`"both"` |
| `lapi_url` | `string` | `"http://127.0.0.1:8080"` | CrowdSec LAPI URL |
| `api_key` | `string` | `""` | バウンサーAPIキー |
| `update_frequency_secs` | `integer` | `10` | 決定キャッシュ更新間隔（秒） |
| `fallback_action` | `string` | `"allow"` | LAPIが到達不能の場合のアクション：`"allow"`、`"block"`、または`"log"` |
| `appsec_endpoint` | `string` | -- | AppSec HTTP検査エンドポイントURL（オプション） |
| `appsec_key` | `string` | -- | AppSec APIキー（オプション） |

### ホスト設定（`[[hosts]]`）

静的ホストエントリ（管理UI/APIでも管理可能）：

| キー | タイプ | 必須 | 説明 |
|-----|------|----------|-------------|
| `host` | `string` | はい | マッチするドメイン名 |
| `port` | `integer` | はい | リッスンポート（通常80または443） |
| `remote_host` | `string` | はい | 上流バックエンドIPまたはホスト名 |
| `remote_port` | `integer` | はい | 上流バックエンドポート |
| `ssl` | `boolean` | いいえ | 上流にHTTPSを使用（デフォルト：false） |
| `guard_status` | `boolean` | いいえ | WAF保護を有効化（デフォルト：true） |

### クラスター設定（`[cluster]`）

マルチノードクラスター設定。詳細は[クラスターモード](/ja/waf/cluster/)を参照。

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `enabled` | `boolean` | `false` | クラスターモードを有効化 |
| `node_id` | `string` | `""`（自動） | 一意のノード識別子。空の場合は自動生成。 |
| `role` | `string` | `"auto"` | ノードロール：`"auto"`、`"main"`、または`"worker"` |
| `listen_addr` | `string` | `"0.0.0.0:16851"` | ノード間通信のQUICリッスンアドレス |
| `seeds` | `string[]` | `[]` | クラスター参加のためのシードノードアドレス |

#### クラスタークリプト（`[cluster.crypto]`）

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `ca_cert` | `string` | -- | CA証明書へのパス（PEM） |
| `ca_key` | `string` | -- | CA秘密鍵へのパス（メインノードのみ） |
| `node_cert` | `string` | -- | ノード証明書へのパス（PEM） |
| `node_key` | `string` | -- | ノード秘密鍵へのパス（PEM） |
| `auto_generate` | `boolean` | `true` | 最初の起動時に証明書を自動生成 |
| `ca_validity_days` | `integer` | `3650` | CA証明書の有効期間（日） |
| `node_validity_days` | `integer` | `365` | ノード証明書の有効期間（日） |
| `renewal_before_days` | `integer` | `7` | 有効期限のこの日数前に自動更新 |

#### クラスター同期（`[cluster.sync]`）

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `rules_interval_secs` | `integer` | `10` | ルールバージョンチェック間隔 |
| `config_interval_secs` | `integer` | `30` | 設定同期間隔 |
| `events_batch_size` | `integer` | `100` | この数でイベントバッチをフラッシュ |
| `events_flush_interval_secs` | `integer` | `5` | バッチが満杯でなくてもイベントをフラッシュ |
| `stats_interval_secs` | `integer` | `10` | 統計レポート間隔 |
| `events_queue_size` | `integer` | `10000` | イベントキューサイズ（満杯の場合は最古をドロップ） |

#### クラスター選出（`[cluster.election]`）

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `timeout_min_ms` | `integer` | `150` | 最小選出タイムアウト（ms） |
| `timeout_max_ms` | `integer` | `300` | 最大選出タイムアウト（ms） |
| `heartbeat_interval_ms` | `integer` | `50` | メインからワーカーへのハートビート間隔（ms） |
| `phi_suspect` | `float` | `8.0` | Phi累積疑わしきしきい値 |
| `phi_dead` | `float` | `12.0` | Phi累積死亡しきい値 |

#### クラスターヘルス（`[cluster.health]`）

| キー | タイプ | デフォルト | 説明 |
|-----|------|---------|-------------|
| `check_interval_secs` | `integer` | `5` | ヘルスチェック頻度 |
| `max_missed_heartbeats` | `integer` | `3` | N回ミス後にピアを不健全とマーク |

### 完全なデフォルト設定

参考として、リポジトリの[default.toml](https://github.com/sylvode/waf/blob/main/configs/default.toml)ファイルを参照してください。

### 次のステップ

- [設定概要](/ja/waf/configuration/) -- 設定レイヤーがどのように連携するか
- [クラスターデプロイメント](/ja/waf/cluster/#deployment) -- クラスター固有の設定
- [ルールエンジン](/ja/waf/rules/) -- ルールエンジン設定の詳細
