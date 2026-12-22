---
title: ゲートウェイ概要
description: "WAFのPingoraベースのリバースプロキシゲートウェイ。HTTP/1.1、HTTP/2、QUICを通じたHTTP/3、負荷分散、レスポンスキャッシング、WebSocketトンネル、SSL自動化。"
---
# ゲートウェイ

WAFはCloudflareのRust HTTPプロキシライブラリである[Pingora](https://github.com/cloudflare/pingora)を基盤として構築されています。ゲートウェイはすべての受信トラフィックを処理し、リクエストを上流バックエンドにルーティングし、転送前にWAF検出パイプラインを適用します。

## プロトコルサポート

| プロトコル | ステータス | 備考 |
|----------|--------|-------|
| HTTP/1.1 | サポート | デフォルト |
| HTTP/2 | サポート | ALPN経由の自動アップグレード |
| HTTP/3（QUIC） | オプション | Quinnライブラリ経由、`[http3]`設定が必要 |
| WebSocket | サポート | 全二重プロキシ |

## 主な機能

### 負荷分散

WAFは重み付きラウンドロビン負荷分散を使用して上流バックエンド全体にトラフィックを分散します。各ホストエントリは相対的な重みを持つ複数の上流サーバーを指定できます：

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
guard_status = true
```

ホストは管理UIまたは`/api/hosts`のREST APIで管理することもできます。

### レスポンスキャッシング

ゲートウェイには上流サーバーの負荷を軽減するためのmokaベースのLRUインメモリキャッシュが含まれています：

```toml
[cache]
enabled          = true
max_size_mb      = 256       # Maximum cache size
default_ttl_secs = 60        # Default TTL for cached responses
max_ttl_secs     = 3600      # Maximum TTL cap
```

キャッシュは標準HTTPキャッシュヘッダー（`Cache-Control`、`Expires`、`ETag`、`Last-Modified`）を尊重し、管理API経由のキャッシュ無効化をサポートします。

### リバーストンネル

WAFはCloudflare Tunnelsに似たWebSocketベースのリバーストンネルを作成でき、受信ファイアウォールポートを開かずに内部サービスを公開できます：

```bash
# List active tunnels
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/tunnels

# Create a tunnel
curl -X POST -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"internal-api","target":"http://192.168.1.10:3000"}' \
  http://localhost:9527/api/tunnels
```

### アンチホットリンク

ゲートウェイはホストごとにRefererベースのホットリンク保護をサポートします。有効にすると、設定されたドメインからの有効なRefererヘッダーなしのリクエストはブロックされます。これはホストごとに管理UIまたはAPIで設定します。

## アーキテクチャ

```mermaid
graph LR
    CLIENT["Client"] --> LISTEN["Pingora Listener<br/>TCP / TLS / QUIC"]
    LISTEN --> WAF["WAF Engine<br/>16 Phases"]
    WAF -->|pass| CACHE{"Cache<br/>Hit?"}
    CACHE -->|hit| RESP["Response"]
    CACHE -->|miss| LB["Load Balancer<br/>Weighted Round-Robin"]
    LB --> UP1["Upstream 1"]
    LB --> UP2["Upstream 2"]
    LB --> UP3["Upstream N"]
    UP1 --> RESP
    UP2 --> RESP
    UP3 --> RESP
```

## 次のステップ

- [リバースプロキシ](#reverse-proxy) -- 詳細なバックエンドルーティングと負荷分散設定
- [SSL/TLS](#ssl-tls) -- HTTPS、Let's Encrypt、HTTP/3のセットアップ
- [設定リファレンス](/ja/waf/configuration/#reference) -- すべてのゲートウェイ設定キー

---

## リバースプロキシ設定 {#reverse-proxy}

WAFはリバースプロキシとして機能し、WAF検出パイプラインを通過した後にクライアントリクエストを上流バックエンドサーバーに転送します。このページでは、ホストルーティング、負荷分散、プロキシ設定について説明します。

### ホスト設定

保護する各ドメインには、受信リクエストを上流バックエンドにマッピングするホストエントリが必要です。ホストは3つの方法で設定できます：

#### TOMLコンフィグファイル経由

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
ssl         = false
guard_status = true
```

#### 管理UI経由

1. サイドバーの**ホスト**に移動
2. **ホストを追加**をクリック
3. ホストの詳細を入力
4. **保存**をクリック

#### REST API経由

```bash
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "10.0.0.1",
    "remote_port": 8080,
    "ssl": false,
    "guard_status": true
  }'
```

### ホストフィールド

| フィールド | タイプ | 必須 | 説明 |
|-------|------|----------|-------------|
| `host` | `string` | はい | マッチするドメイン名（例：`example.com`） |
| `port` | `integer` | はい | リッスンするポート（通常`80`または`443`） |
| `remote_host` | `string` | はい | 上流バックエンドIPまたはホスト名 |
| `remote_port` | `integer` | はい | 上流バックエンドポート |
| `ssl` | `boolean` | いいえ | 上流がHTTPSを使用するか（デフォルト：`false`） |
| `guard_status` | `boolean` | いいえ | このホストのWAF保護を有効化（デフォルト：`true`） |

### 負荷分散

WAFは重み付きラウンドロビン負荷分散を使用して上流バックエンド全体にトラフィックを分散します。ホストに複数のバックエンドが設定されている場合、トラフィックは重みに比例して分配されます。

::: info
ホストごとの複数の上流バックエンドは管理UIまたはAPIで設定できます。TOMLコンフィグファイルは単一バックエンドのホストエントリをサポートします。
:::

### リクエストヘッダー

WAFは転送リクエストに標準プロキシヘッダーを自動的に追加します：

| ヘッダー | 値 |
|--------|-------|
| `X-Real-IP` | クライアントのオリジナルIPアドレス |
| `X-Forwarded-For` | クライアントIP（既存のチェーンに追加） |
| `X-Forwarded-Proto` | `http`または`https` |
| `X-Forwarded-Host` | オリジナルのHostヘッダー値 |

### リクエストボディサイズ制限

最大リクエストボディサイズはセキュリティ設定で制御されます：

```toml
[security]
max_request_body_bytes = 10485760  # 10 MB
```

この制限を超えるリクエストはWAFパイプラインに到達する前に413 Payload Too Largeレスポンスで拒否されます。

### ホストの管理

#### すべてのホストを一覧表示

```bash
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/hosts
```

#### ホストを更新

```bash
curl -X PUT http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"guard_status": false}'
```

#### ホストを削除

```bash
curl -X DELETE http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN"
```

### IPベースのルール

WAFは検出パイプラインのフェーズ1〜4で評価されるIPベースのアローおよびブロックルールをサポートします：

```bash
# Add an IP allowlist rule
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "10.0.0.0/8", "action": "allow"}'

# Add an IP blocklist rule
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "203.0.113.50", "action": "block"}'
```

### 次のステップ

- [SSL/TLS](#ssl-tls) -- Let's EncryptでHTTPSを有効化する
- [ゲートウェイ概要](/ja/waf/gateway/) -- レスポンスキャッシングとリバーストンネル
- [設定リファレンス](/ja/waf/configuration/#reference) -- すべてのプロキシ設定キー

---

## SSL/TLS設定 {#ssl-tls}

WAFはLet's Encrypt（ACME v2）経由の自動TLS証明書管理、手動証明書設定、QUICを通じたHTTP/3をサポートします。このページではHTTPS関連のすべての設定について説明します。

### 自動証明書（Let's Encrypt）

WAFは`instant-acme`ライブラリを使用してLet's Encryptから自動的にTLS証明書を取得および更新します。ホストがSSL有効で設定されると、WAFは以下を行います：

1. ポート80でACME HTTP-01チャレンジに応答
2. Let's Encryptから証明書を取得
3. データベースに証明書を保存
4. 有効期限前に自動更新

::: tip
自動証明書が機能するには、ACME HTTP-01チャレンジ検証のためにポート80がインターネットからアクセス可能である必要があります。
:::

### 手動証明書

自動ACMEが適さない環境では、証明書を手動で設定：

```toml
[http3]
cert_pem = "/etc/waf/tls/cert.pem"
key_pem  = "/etc/waf/tls/key.pem"
```

管理UIで証明書をアップロードすることもできます：

1. サイドバーの**SSL証明書**に移動
2. **証明書をアップロード**をクリック
3. 証明書チェーン（PEM）と秘密鍵（PEM）を提供
4. 証明書をホストに関連付け

またはAPIで：

```bash
curl -X POST http://localhost:9527/api/certificates \
  -H "Authorization: Bearer $TOKEN" \
  -F "cert=@/path/to/cert.pem" \
  -F "key=@/path/to/key.pem" \
  -F "host=example.com"
```

### TLSリスナー

WAFは設定されたTLSアドレスでHTTPSトラフィックをリッスンします：

```toml
[proxy]
listen_addr     = "0.0.0.0:80"      # HTTP
listen_addr_tls = "0.0.0.0:443"     # HTTPS
```

### HTTP/3（QUIC）

WAFはQuinn QUICライブラリを通じてHTTP/3をサポートします。設定で有効化：

```toml
[http3]
enabled     = true
listen_addr = "0.0.0.0:443"
cert_pem    = "/etc/waf/tls/cert.pem"
key_pem     = "/etc/waf/tls/key.pem"
```

::: warning
HTTP/3には有効なTLS証明書が必要です。`enabled = true`の場合、certとkeyのパスを提供する必要があります。自動Let's Encrypt証明書もHTTP/3でサポートされています。
:::

HTTP/3はHTTPSと同じポート（443）でUDP上で実行されます。QUICをサポートするクライアントは自動的にアップグレードし、他のクライアントはTCP上のHTTP/2またはHTTP/1.1にフォールバックします。

### HTTPSリダイレクト

すべてのHTTPトラフィックをHTTPSにリダイレクトするには、ポート80（HTTP）とポート443（HTTPS）の両方でホストを設定します。ホストにSSLが設定されている場合、WAFはHTTPリクエストをHTTPS相当に自動的にリダイレクトします。

### 証明書の保存

すべての証明書（自動および手動）はPostgreSQLデータベースに保存されます。`certificates`テーブル（マイグレーション`0003`）には以下が含まれます：

- 証明書チェーン（PEM）
- 秘密鍵（AES-256-GCMで暗号化）
- ドメイン名
- 有効期限
- ACMEアカウント情報（自動更新用）

::: info
秘密鍵はAES-256-GCMを使用して保存時に暗号化されます。暗号化キーは設定から導出されます。データベースに暗号化されていない秘密鍵を保存しないでください。
:::

### DockerでのHTTPS

Dockerで実行する場合、TLSトラフィックのためにポート443をマップ：

```yaml
# docker-compose.yml
services:
  waf:
    ports:
      - "80:80"
      - "443:443"
      - "9527:9527"
```

HTTP/3の場合、UDPポートもマップ：

```yaml
    ports:
      - "80:80"
      - "443:443/tcp"
      - "443:443/udp"  # HTTP/3 QUIC
      - "9527:9527"
```

### ベストプラクティス

1. **本番環境では常にHTTPSを使用する。** HTTPはACMEチャレンジの処理とHTTPSへのリダイレクトのみに使用すべきです。

2. **HTTP/3を有効化する**（サポートするクライアント向け）。QUICはより高速な接続確立と損失の多いネットワークでのより良いパフォーマンスを提供します。

3. **可能な場合は自動証明書を使用する。** Let's Encrypt証明書は無料で、すべてのブラウザで信頼され、WAFによって自動更新されます。

4. **管理APIアクセスを制限する。** 管理APIは信頼されたネットワークからのみアクセス可能にすべきです：

```toml
[security]
admin_ip_allowlist = ["10.0.0.0/8", "172.16.0.0/12"]
```

### 次のステップ

- [リバースプロキシ](#reverse-proxy) -- バックエンドルーティングとホスト設定
- [ゲートウェイ概要](/ja/waf/gateway/) -- レスポンスキャッシングとトンネル
- [クラスターモード](/ja/waf/cluster/) -- mTLS証明書を使用したマルチノードTLS
