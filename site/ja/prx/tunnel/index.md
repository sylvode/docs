---
title: トンネル概要
description: ローカルエージェントインスタンスを外部の Webhook、チャネル、サービスに公開するための PRX トンネリングシステムの概要
---
# トンネルと NAT トラバーサル

PRX エージェントはしばしばインバウンド接続を受信する必要があります -- GitHub からの Webhook コールバック、Telegram の更新、Slack イベント、ノード間通信など。NAT やファイアウォールの背後で実行する場合、トンネルサブシステムはトンネルプロバイダーへのアウトバウンド接続を確立し、パブリック URL をローカル PRX インスタンスにマッピングすることで自動的なイングレスを提供します。

## トンネリングが重要な理由

多くの PRX 機能にはパブリックに到達可能なエンドポイントが必要です:

- **Webhook チャネル** -- Telegram、Discord、Slack、GitHub はすべて指定された URL にイベントをプッシュします。パブリックエンドポイントがなければ、これらのチャネルはエージェントにメッセージを配信できません。
- **OAuth2 コールバック** -- プロバイダー認証フローはブラウザをローカル URL にリダイレクトします。トンネルにより PRX がプライベートネットワーク上で実行されていても機能します。
- **ノード間通信** -- 分散 PRX デプロイメントではノードが相互に到達する必要があります。トンネルは異なるネットワーク間のノードをブリッジします。
- **MCP サーバーホスティング** -- PRX が外部クライアント向け MCP サーバーとして機能する場合、トンネルがパブリックエンドポイントを提供します。

## サポートされるバックエンド

PRX には 4 つのトンネルバックエンドと no-op フォールバックが同梱されています:

| バックエンド | プロバイダー | 無料プラン | カスタムドメイン | 認証必須 | ゼロトラスト |
|---------|----------|-----------|---------------|---------------|------------|
| [Cloudflare トンネル](#cloudflare) | Cloudflare | あり | あり（ゾーン付き） | あり（`cloudflared`） | あり |
| [Tailscale Funnel](#tailscale) | Tailscale | あり（個人） | MagicDNS 経由 | あり（Tailscale アカウント） | あり |
| [ngrok](#ngrok) | ngrok | あり（制限付き） | あり（有料） | あり（認証トークン） | なし |
| カスタムコマンド | 任意 | プロバイダーによる | プロバイダーによる | プロバイダーによる | プロバイダーによる |
| なし | -- | -- | -- | -- | -- |

## アーキテクチャ

トンネルサブシステムは `Tunnel` トレイトを中心に構築されています:

```rust
#[async_trait]
pub trait Tunnel: Send + Sync {
    /// Start the tunnel and return the public URL.
    async fn start(&mut self) -> Result<String>;

    /// Stop the tunnel and clean up resources.
    async fn stop(&mut self) -> Result<()>;

    /// Check if the tunnel is healthy and the public URL is reachable.
    async fn health_check(&self) -> Result<bool>;
}
```

各バックエンドがこのトレイトを実装します。`TunnelProcess` 構造体は基盤となる子プロセス（例: `cloudflared`、`tailscale`、`ngrok`）を管理し、スポーン、stdout/stderr のキャプチャ、グレースフルシャットダウン、障害時の自動再起動を処理します。

```
┌─────────────────────────────────────────────┐
│                PRX Gateway                   │
│            (localhost:8080)                   │
└──────────────────┬──────────────────────────┘
                   │ (local)
┌──────────────────▼──────────────────────────┐
│              TunnelProcess                   │
│  ┌──────────────────────────────────┐       │
│  │  cloudflared / tailscale / ngrok │       │
│  │  (child process)                 │       │
│  └──────────────┬───────────────────┘       │
└─────────────────┼───────────────────────────┘
                  │ (outbound TLS)
┌─────────────────▼───────────────────────────┐
│         Tunnel Provider Edge Network         │
│    https://your-agent.example.com            │
└──────────────────────────────────────────────┘
```

## 設定

`config.toml` でトンネルを設定:

```toml
[tunnel]
# Backend selection: "cloudflare" | "tailscale" | "ngrok" | "custom" | "none"
backend = "cloudflare"

# Local address that the tunnel will forward traffic to.
# This should match your gateway listen address.
local_addr = "127.0.0.1:8080"

# Health check interval in seconds. The tunnel is restarted if
# the health check fails consecutively for `max_failures` times.
health_check_interval_secs = 30
max_failures = 3

# Auto-detect: if backend = "auto", PRX probes for available
# tunnel binaries in order: cloudflared, tailscale, ngrok.
# Falls back to "none" with a warning if nothing is found.
```

### バックエンド固有の設定

各バックエンドには独自の設定セクションがあります。詳細は個別のバックエンドページを参照:

- [Cloudflare トンネル](#cloudflare) -- `[tunnel.cloudflare]`
- [Tailscale Funnel](#tailscale) -- `[tunnel.tailscale]`
- [ngrok](#ngrok) -- `[tunnel.ngrok]`

### カスタムコマンドバックエンド

ネイティブにサポートされていないトンネルプロバイダーには `custom` バックエンドを使用:

```toml
[tunnel]
backend = "custom"

[tunnel.custom]
# The command to run. Must accept traffic on local_addr and print
# the public URL to stdout within startup_timeout_secs.
command = "bore"
args = ["local", "8080", "--to", "bore.pub"]
startup_timeout_secs = 15

# Optional: regex to extract the public URL from stdout.
# The first capture group is used as the URL.
url_pattern = "listening at (https?://[\\S]+)"
```

## 自動検出

`backend = "auto"` の場合、PRX は `$PATH` でトンネルバイナリを以下の順序で検索します:

1. `cloudflared` -- ゼロトラスト機能のため推奨
2. `tailscale` -- プライベートメッシュネットワーキングのため推奨
3. `ngrok` -- 広く利用可能、セットアップが簡単

いずれも見つからない場合、トンネルは無効化され PRX は警告をログに記録します。Webhook に依存するチャネルはトンネルまたはパブリック IP なしでは機能しません。

## TunnelProcess ライフサイクル

`TunnelProcess` 構造体は子プロセスのライフサイクルを管理します:

| フェーズ | 説明 |
|-------|-------------|
| **Spawn** | 設定された引数でトンネルバイナリを開始 |
| **URL 抽出** | stdout からパブリック URL をパース（`startup_timeout_secs` 以内） |
| **監視** | パブリック URL への HTTP GET による定期的なヘルスチェック |
| **再起動** | `max_failures` 回連続でヘルスチェックが失敗した場合、停止して再起動 |
| **シャットダウン** | SIGTERM を送信、5 秒待機、まだ実行中なら SIGKILL |

## 環境変数

トンネル設定は環境変数でも設定でき、`config.toml` より優先されます:

| 変数 | 説明 |
|----------|-------------|
| `PRX_TUNNEL_BACKEND` | トンネルバックエンドのオーバーライド |
| `PRX_TUNNEL_LOCAL_ADDR` | ローカル転送アドレスのオーバーライド |
| `PRX_TUNNEL_URL` | トンネル起動を完全にスキップしてこの URL を使用 |
| `CLOUDFLARE_TUNNEL_TOKEN` | Cloudflare トンネルトークン |
| `NGROK_AUTHTOKEN` | ngrok 認証トークン |

`PRX_TUNNEL_URL` を設定すると、既にリバースプロキシやロードバランサーで PRX を公開している場合に便利です。トンネルサブシステムはプロセス管理をスキップし、提供された URL を直接使用します。

## セキュリティの考慮事項

- **TLS 終端** -- すべてのサポートされるバックエンドはプロバイダーエッジで TLS を終端します。プロバイダーとローカル PRX インスタンス間のトラフィックは暗号化トンネルを通過します。
- **アクセス制御** -- Cloudflare と Tailscale はアイデンティティベースのアクセスポリシーをサポートします。機密性の高いエージェントエンドポイントを公開する場合に使用してください。
- **認証情報の保存** -- トンネルトークンと認証キーは PRX シークレットマネージャーに保存します。バージョン管理にコミットしないでください。
- **プロセス分離** -- `TunnelProcess` は別の子プロセスとして実行されます。PRX エージェントランタイムとメモリを共有しません。

## トラブルシューティング

| 症状 | 原因 | 解決策 |
|---------|-------|------------|
| トンネルは開始するが Webhook が失敗 | URL がチャネル設定に伝播されていない | `tunnel.public_url` がチャネルで使用されているか確認 |
| トンネルが繰り返し再起動 | ヘルスチェックが間違ったエンドポイントに接続 | `local_addr` がゲートウェイのリッスンアドレスと一致することを確認 |
| 「binary not found」エラー | トンネル CLI がインストールされていない | 適切なバイナリをインストール（`cloudflared`、`tailscale`、`ngrok`） |
| URL 抽出時のタイムアウト | トンネルバイナリの起動に時間がかかりすぎ | `startup_timeout_secs` を増加 |

## 関連ページ

- [Cloudflare トンネル](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [ゲートウェイ設定](/ja/prx/gateway/)
- [セキュリティ概要](/ja/prx/security/)

---

## Cloudflare トンネル {#cloudflare}

Cloudflare Tunnel（旧 Argo Tunnel）は、PRX インスタンスから Cloudflare のエッジネットワークへの暗号化されたアウトバウンド専用接続を作成します。パブリック IP、ファイアウォールポートの開放、ポートフォワーディングは不要です。Cloudflare が TLS を終端し、トンネルを通じてローカルエージェントにトラフィックをルーティングします。

### 概要

Cloudflare Tunnel は本番 PRX デプロイメントに推奨されるバックエンドです。以下の機能を提供します:

- **ゼロトラストアクセス** -- Cloudflare Access と統合して、エージェントに到達する前に ID 検証を要求
- **カスタムドメイン** -- 自動 HTTPS 証明書で独自ドメインを使用
- **DDoS 防御** -- トラフィックが Cloudflare のネットワークを通過し、オリジンを保護
- **高い信頼性** -- Cloudflare が冗長性のために複数のエッジ接続を維持
- **無料プラン** -- Cloudflare Tunnel は無料プランで利用可能

### 前提条件

1. Cloudflare アカウント（無料プランで十分）
2. PRX を実行するマシンに `cloudflared` CLI がインストール済み
3. Cloudflare アカウントにドメインが追加済み（名前付きトンネルの場合）

#### cloudflared のインストール

```bash
# Debian / Ubuntu
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg \
  | sudo tee /usr/share/keyrings/cloudflare-main.gpg > /dev/null
echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] \
  https://pkg.cloudflare.com/cloudflared $(lsb_release -cs) main" \
  | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt update && sudo apt install -y cloudflared

# macOS
brew install cloudflared

# Binary download (all platforms)
# https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
```

### 設定

#### クイックトンネル（ドメイン不要）

最も簡単なセットアップは Cloudflare のクイックトンネルを使用し、ランダムな `*.trycloudflare.com` サブドメインが割り当てられます。`cloudflared` のインストール以外に Cloudflare アカウントの設定は不要です:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
# Quick tunnel mode: no token, no named tunnel.
# A random trycloudflare.com URL is assigned on each start.
mode = "quick"
```

クイックトンネルは開発やテストに最適です。URL は再起動のたびに変わるため、Webhook の登録をそれに応じて更新する必要があります。

#### 名前付きトンネル（固定ドメイン）

本番環境では、安定したホスト名を持つ名前付きトンネルを使用します:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
mode = "named"

# The tunnel token obtained from `cloudflared tunnel create`.
# Can also be set via CLOUDFLARE_TUNNEL_TOKEN environment variable.
token = "eyJhIjoiNjY..."

# The public hostname that routes to this tunnel.
# Must be configured in the Cloudflare dashboard or via cloudflared CLI.
hostname = "agent.example.com"
```

#### 名前付きトンネルの作成

```bash
# 1. Cloudflare アカウントで cloudflared を認証
cloudflared tunnel login

# 2. 名前付きトンネルを作成
cloudflared tunnel create prx-agent
# Output: Created tunnel prx-agent with id <TUNNEL_ID>

# 3. トンネルを指す DNS レコードを作成
cloudflared tunnel route dns prx-agent agent.example.com

# 4. トンネルトークンを取得（config.toml 用）
cloudflared tunnel token prx-agent
# Output: eyJhIjoiNjY...
```

### 設定リファレンス

| パラメータ | 型 | デフォルト | 説明 |
|-----------|------|---------|-------------|
| `mode` | string | `"quick"` | `"quick"` はランダム URL、`"named"` は固定ホスト名 |
| `token` | string | -- | 名前付きトンネルトークン（`mode = "named"` に必須） |
| `hostname` | string | -- | 名前付きトンネルのパブリックホスト名 |
| `cloudflared_path` | string | `"cloudflared"` | `cloudflared` バイナリへのパス |
| `protocol` | string | `"auto"` | トランスポートプロトコル: `"auto"`、`"quic"`、`"http2"` |
| `edge_ip_version` | string | `"auto"` | エッジ接続の IP バージョン: `"auto"`、`"4"`、`"6"` |
| `retries` | integer | `5` | 接続リトライ回数 |
| `grace_period_secs` | integer | `30` | アクティブ接続をシャットダウンする前の待機秒数 |
| `metrics_port` | integer | -- | 設定時、このポートで `cloudflared` メトリクスを公開 |
| `log_level` | string | `"info"` | `cloudflared` ログレベル: `"debug"`、`"info"`、`"warn"`、`"error"` |

### ゼロトラストアクセス

Cloudflare Access はトンネルの前に ID レイヤーを追加します。ユーザーは PRX インスタンスに到達する前に（SSO、メール OTP、またはサービストークンで）認証する必要があります。

#### アクセスポリシーの設定

1. Cloudflare Zero Trust ダッシュボードに移動
2. トンネルのホスト名に対する Access アプリケーションを作成
3. 必要な ID 要件を持つ Access ポリシーを追加

```
Cloudflare Access Policy Example:
  Application: agent.example.com
  Rule: Allow
  Include:
    - Email ends with: @yourcompany.com
    - Service Token: prx-webhook-token
```

サービストークンは、対話型認証を実行できない自動 Webhook 送信者（GitHub、Slack）に便利です。Webhook プロバイダーのヘッダーにトークンを設定します:

```
CF-Access-Client-Id: <client-id>
CF-Access-Client-Secret: <client-secret>
```

### ヘルスチェック

PRX は以下の方法で Cloudflare Tunnel のヘルスを監視します:

1. `cloudflared` 子プロセスが実行中であることを確認
2. パブリック URL に HTTP GET を送信し、2xx レスポンスを検証
3. `cloudflared` メトリクス（`metrics_port` が設定されている場合）を解析して接続状態を確認

トンネルが不健全になった場合、PRX は警告をログに記録し、`cloudflared` の再起動を試みます。再起動は指数バックオフ戦略に従います: 5秒、10秒、20秒、40秒、最大5分の間隔で試行されます。

### ログとデバッグ

`cloudflared` の stdout と stderr は `TunnelProcess` によってキャプチャされ、`DEBUG` レベルで PRX ログに書き込まれます。詳細度を上げるには:

```toml
[tunnel.cloudflare]
log_level = "debug"
```

一般的なログメッセージとその意味:

| ログメッセージ | 意味 |
|-------------|---------|
| `Connection registered` | Cloudflare エッジへのトンネルが確立 |
| `Retrying connection` | エッジ接続が切断、再接続を試行中 |
| `Serve tunnel error` | 致命的エラー、トンネルは再起動される |
| `Registered DNS record` | DNS ルートが正常に作成された |

### 例: 本番環境の完全セットアップ

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"
health_check_interval_secs = 30
max_failures = 3

[tunnel.cloudflare]
mode = "named"
token = "${CLOUDFLARE_TUNNEL_TOKEN}"
hostname = "agent.mycompany.com"
protocol = "quic"
retries = 5
grace_period_secs = 30
log_level = "info"
```

```bash
# 環境変数でトークンを設定
export CLOUDFLARE_TUNNEL_TOKEN="eyJhIjoiNjY..."

# PRX を開始 -- トンネルは自動的に開始
prx start
```

### セキュリティノート

- トンネルトークンは名前付きトンネルへの完全なアクセスを付与します。PRX シークレットマネージャーに保存するか、環境変数で渡してください。バージョン管理にコミットしないでください。
- クイックトンネルは Access ポリシーをサポートしません。本番環境では名前付きトンネルを使用してください。
- `cloudflared` は PRX と同じユーザー権限を持つ子プロセスとして実行されます。最小権限の専用サービスアカウントで PRX を実行することを検討してください。
- `cloudflared` と Cloudflare エッジ間のすべてのトラフィックは TLS 1.3 または QUIC で暗号化されます。

### 関連ページ

- [トンネル概要](/ja/prx/tunnel/)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [セキュリティ概要](/ja/prx/security/)
- [シークレット管理](/ja/prx/security/#secrets)

---

## Tailscale Funnel {#tailscale}

Tailscale Funnel は、Tailscale のリレーインフラを通じてローカル PRX インスタンスをパブリックインターネットに公開できます。サードパーティのエッジネットワークを必要とする従来のトンネルとは異なり、Funnel は既存の Tailscale メッシュを活用するため、PRX ノードが既に Tailscale で通信している場合に最適な選択です。

### 概要

Tailscale は PRX 接続のための 2 つの補完的な機能を提供します:

| 機能 | スコープ | ユースケース |
|---------|-------|----------|
| **Tailscale Serve** | プライベート（tailnet のみ） | Tailscale ネットワーク上の他のデバイスに PRX を公開 |
| **Tailscale Funnel** | パブリック（インターネット） | 外部 Webhook やサービスに PRX を公開 |

PRX は Webhook イングレスに Funnel を、tailnet 内のノード間通信に Serve を使用します。

#### Funnel の仕組み

```
External Service (GitHub, Telegram, etc.)
         │
         ▼ HTTPS
┌─────────────────────┐
│  Tailscale DERP Relay│
│  (Tailscale infra)   │
└────────┬────────────┘
         │ WireGuard
┌────────▼────────────┐
│  tailscaled          │
│  (your machine)      │
└────────┬────────────┘
         │ localhost
┌────────▼────────────┐
│  PRX Gateway         │
│  (127.0.0.1:8080)   │
└─────────────────────┘
```

トラフィックは Tailscale MagicDNS ホスト名（例: `prx-host.tailnet-name.ts.net`）に到着し、WireGuard を介して Tailscale の DERP リレーネットワークを経由してルーティングされ、ローカル PRX ゲートウェイに転送されます。

### 前提条件

1. PRX を実行するマシンに Tailscale がインストールされ認証済み
2. tailnet で Tailscale Funnel が有効化（管理者の承認が必要）
3. マシンの Tailscale ノードが ACL ポリシーで Funnel 機能を持つ

#### Tailscale のインストール

```bash
# Debian / Ubuntu
curl -fsSL https://tailscale.com/install.sh | sh

# macOS
brew install tailscale

# Authenticate
sudo tailscale up
```

#### ACL ポリシーで Funnel を有効化

Funnel は tailnet の ACL ポリシーで明示的に許可する必要があります。Tailscale ACL ファイル（管理コンソール経由）に以下を追加します:

```json
{
  "nodeAttrs": [
    {
      "target": ["autogroup:member"],
      "attr": ["funnel"]
    }
  ]
}
```

これはすべてのメンバーに Funnel 機能を付与します。より厳格な制御には、`autogroup:member` を特定のユーザーまたはタグに置き換えます:

```json
{
  "target": ["tag:prx-agent"],
  "attr": ["funnel"]
}
```

### 設定

#### 基本的な Funnel セットアップ

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
# Funnel exposes the service to the public internet.
# Set to false to use Serve (tailnet-only access).
funnel = true

# Port to expose via Funnel. Tailscale Funnel supports
# ports 443, 8443, and 10000.
port = 443

# HTTPS is mandatory for Funnel. Tailscale provisions
# a certificate automatically via Let's Encrypt.
```

#### Tailnet 限定（Serve）セットアップ

パブリック公開なしのプライベートなノード間通信:

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
funnel = false
port = 443
```

### 設定リファレンス

| パラメータ | 型 | デフォルト | 説明 |
|-----------|------|---------|-------------|
| `funnel` | boolean | `true` | `true` でパブリック Funnel、`false` で tailnet 限定の Serve |
| `port` | integer | `443` | パブリックポート（Funnel は 443、8443、10000 をサポート） |
| `tailscale_path` | string | `"tailscale"` | `tailscale` CLI バイナリへのパス |
| `hostname` | string | 自動検出 | MagicDNS ホスト名のオーバーライド |
| `reset_on_stop` | boolean | `true` | PRX 停止時に Funnel/Serve 設定を削除 |
| `background` | boolean | `true` | `tailscale serve` をバックグラウンドモードで実行 |

### PRX による Tailscale の管理

トンネル開始時、PRX は以下を実行します:

```bash
# Funnel（パブリック）の場合
tailscale funnel --bg --https=443 http://127.0.0.1:8080

# Serve（プライベート）の場合
tailscale serve --bg --https=443 http://127.0.0.1:8080
```

`--bg` フラグは `tailscaled` デーモン内でバックグラウンドで serve/funnel を実行します。PRX は子プロセスを維持する必要がなく、`tailscaled` が転送を処理します。

PRX が停止すると、以下を実行してクリーンアップします:

```bash
tailscale funnel --https=443 off
# または
tailscale serve --https=443 off
```

この動作は `reset_on_stop` パラメータで制御されます。

### パブリック URL

Funnel のパブリック URL は MagicDNS パターンに従います:

```
https://<machine-name>.<tailnet-name>.ts.net
```

例えば、マシン名が `prx-host` で tailnet が `example` の場合、URL は:

```
https://prx-host.example.ts.net
```

PRX は `tailscale status --json` の出力を解析してこのホスト名を自動検出し、完全なパブリック URL を構築します。

### ヘルスチェック

PRX は 2 つのチェックで Tailscale トンネルを監視します:

1. **Tailscale デーモンステータス** -- `tailscale status --json` がノードを接続済みと報告する必要がある
2. **Funnel の到達可能性** -- パブリック URL への HTTP GET が 2xx レスポンスを返す必要がある

ヘルスチェックが失敗した場合、PRX は `tailscale funnel` コマンドを再度実行して Funnel の再確立を試みます。`tailscaled` 自体がダウンしている場合、PRX はエラーをログに記録し、デーモンが復旧するまでトンネルを無効にします。

### ACL の考慮事項

Tailscale ACL は、どのデバイスが通信でき、どのデバイスが Funnel を使用できるかを制御します。PRX デプロイメントにおける重要な考慮事項:

#### PRX ノードへの Funnel の制限

PRX マシンにタグを付け、Funnel アクセスを制限します:

```json
{
  "tagOwners": {
    "tag:prx-agent": ["autogroup:admin"]
  },
  "nodeAttrs": [
    {
      "target": ["tag:prx-agent"],
      "attr": ["funnel"]
    }
  ]
}
```

#### ノード間トラフィックの許可

分散 PRX デプロイメントでは、PRX ノード間のトラフィックを許可します:

```json
{
  "acls": [
    {
      "action": "accept",
      "src": ["tag:prx-agent"],
      "dst": ["tag:prx-agent:443"]
    }
  ]
}
```

### トラブルシューティング

| 症状 | 原因 | 解決策 |
|---------|-------|------------|
| 「Funnel not available」 | ACL ポリシーに funnel 属性がない | ACL のノードまたはユーザーに `funnel` 属性を追加 |
| 「not connected」ステータス | `tailscaled` が実行されていない | Tailscale デーモンを開始: `sudo tailscale up` |
| 証明書エラー | DNS が伝播されていない | MagicDNS の伝播を待機（通常 1 分未満） |
| ポートが既に使用中 | 同じポートに別の Serve/Funnel がある | 既存を削除: `tailscale funnel --https=443 off` |
| 502 Bad Gateway | PRX ゲートウェイがリッスンしていない | `local_addr` がゲートウェイのリッスンアドレスと一致することを確認 |

### 関連ページ

- [トンネル概要](/ja/prx/tunnel/)
- [Cloudflare トンネル](#cloudflare)
- [ngrok](#ngrok)
- [ノードペアリング](/ja/prx/nodes/#pairing)
- [セキュリティ概要](/ja/prx/security/)

---

## ngrok 統合 {#ngrok}

ngrok はローカル PRX インスタンスへのセキュアなイングレスを作成する人気のトンネリングサービスです。Webhook や外部統合を最速で開始する方法であり、単一のコマンドでローカルエージェントを指すパブリック HTTPS URL を取得できます。

### 概要

ngrok は以下の用途に最適です:

- **開発とテスト** -- アカウント設定なしで数秒でパブリック URL を取得
- **Webhook プロトタイピング** -- Telegram、Discord、GitHub、Slack 統合を素早くテスト
- **デモとプレゼンテーション** -- エージェントを紹介するための一時的なパブリック URL を共有
- **Cloudflare や Tailscale が利用できない環境**

本番デプロイメントには、より優れた信頼性、カスタムドメイン、ゼロトラストアクセス制御を提供する [Cloudflare トンネル](#cloudflare) または [Tailscale Funnel](#tailscale) を検討してください。

### 前提条件

1. PRX を実行するマシンに ngrok CLI がインストール済み
2. 認証トークン付きの ngrok アカウント（無料プランで十分）

#### ngrok のインストール

```bash
# Debian / Ubuntu (via snap)
sudo snap install ngrok

# macOS
brew install ngrok

# Binary download (all platforms)
# https://ngrok.com/download

# Authenticate (one-time setup)
ngrok config add-authtoken <YOUR_AUTH_TOKEN>
```

認証トークンは [ngrok ダッシュボード](https://dashboard.ngrok.com/get-started/your-authtoken) から取得できます。

### 設定

#### 基本セットアップ

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
# Auth token. Can also be set via NGROK_AUTHTOKEN environment variable.
# If omitted, ngrok uses the token from its local config file.
authtoken = ""

# Region for the tunnel endpoint.
# Options: "us", "eu", "ap", "au", "sa", "jp", "in"
region = "us"
```

#### カスタムドメイン（有料プラン）

ngrok の有料プランでは固定カスタムドメインをサポートします:

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Custom domain (requires ngrok paid plan)
domain = "agent.example.com"

# Alternatively, use a static ngrok subdomain (free on some plans)
# subdomain = "my-prx-agent"
```

#### リザーブドドメイン

無料プランで安定した URL を使用するには、ngrok のリザーブドドメインを利用します:

```toml
[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Reserved domain assigned by ngrok (e.g., "example-agent.ngrok-free.app")
domain = "example-agent.ngrok-free.app"
```

### 設定リファレンス

| パラメータ | 型 | デフォルト | 説明 |
|-----------|------|---------|-------------|
| `authtoken` | string | -- | ngrok 認証トークン |
| `region` | string | `"us"` | トンネルリージョン: `"us"`、`"eu"`、`"ap"`、`"au"`、`"sa"`、`"jp"`、`"in"` |
| `domain` | string | -- | カスタムドメインまたはリザーブドドメイン（有料機能） |
| `subdomain` | string | -- | `ngrok-free.app` の固定サブドメイン |
| `ngrok_path` | string | `"ngrok"` | `ngrok` バイナリへのパス |
| `inspect` | boolean | `true` | ngrok インスペクションダッシュボードを有効化（localhost:4040） |
| `log_level` | string | `"info"` | ngrok ログレベル: `"debug"`、`"info"`、`"warn"`、`"error"` |
| `metadata` | string | -- | トンネルセッションに付加される任意のメタデータ文字列 |
| `basic_auth` | string | -- | HTTP ベーシック認証（`user:password` 形式） |
| `ip_restrictions` | list | `[]` | 許可する CIDR 範囲のリスト（例: `["203.0.113.0/24"]`） |
| `circuit_breaker` | float | -- | サーキットブレーカーをトリガーするエラー率閾値（0.0-1.0） |
| `compression` | boolean | `false` | レスポンス圧縮を有効化 |

### PRX による ngrok の管理

トンネル開始時、PRX は ngrok を子プロセスとしてスポーンします:

```bash
ngrok http 127.0.0.1:8080 \
  --authtoken=<token> \
  --region=us \
  --log=stdout \
  --log-format=json
```

その後、PRX は ngrok ローカル API（`http://127.0.0.1:4040/api/tunnels`）にクエリして、割り当てられたパブリック URL を取得します。この URL は保存され、Webhook 登録やチャネル設定に使用されます。

#### URL の抽出

ngrok はポート 4040 でローカル API を公開します。PRX はタイムアウト付きでこのエンドポイントをポーリングします:

```
GET http://localhost:4040/api/tunnels
```

レスポンスにはパブリック URL が含まれます:

```json
{
  "tunnels": [
    {
      "public_url": "https://abc123.ngrok-free.app",
      "config": {
        "addr": "http://localhost:8080"
      }
    }
  ]
}
```

`startup_timeout_secs` 以内に API が利用できない場合、PRX は stdout からの URL パースにフォールバックします。

### 無料プランの制限

ngrok の無料プランにはいくつかの制限があります:

| 制限事項 | 無料プラン | PRX への影響 |
|------------|-----------|---------------|
| 同時トンネル数 | 1 | ngrok アカウントあたり 1 つの PRX インスタンスのみ |
| 1 分あたりの接続数 | 40 | 高トラフィックの Webhook がスロットリングされる可能性 |
| カスタムドメイン | 利用不可 | 再起動のたびに URL が変更 |
| IP 制限 | 利用不可 | ソース IP を制限できない |
| 帯域幅 | 制限あり | 大容量ファイル転送がスロットリングされる可能性 |
| インタースティシャルページ | 初回アクセス時に表示 | 一部の Webhook プロバイダーに干渉する可能性 |

インタースティシャルページ（ngrok のブラウザ警告ページ）は API/Webhook トラフィックには影響しません -- ブラウザからのリクエストにのみ表示されます。ただし、一部の Webhook プロバイダーはそれを含むレスポンスを拒否する場合があります。本番環境では有料プランまたは別のバックエンドを使用してください。

### ngrok インスペクションダッシュボード

`inspect = true`（デフォルト）の場合、ngrok は `http://localhost:4040` でローカル Web ダッシュボードを実行します。このダッシュボードは以下を提供します:

- **リクエストインスペクター** -- ヘッダー、ボディ、レスポンスを含むすべての受信リクエストを表示
- **リプレイ** -- デバッグのために任意のリクエストをリプレイ
- **トンネルステータス** -- 接続状態、リージョン、パブリック URL

これは開発中の Webhook 統合のデバッグに非常に有用です。

### セキュリティの考慮事項

- **認証トークンの保護** -- ngrok 認証トークンはアカウントへのトンネル作成アクセスを付与します。PRX シークレットマネージャーに保存するか、`NGROK_AUTHTOKEN` 環境変数で渡してください。
- **無料プランの URL は公開** -- URL を知っている人は誰でもエージェントに到達できます。アクセスを制限するには `basic_auth` または `ip_restrictions`（有料）を使用してください。
- **URL ローテーション** -- 無料プランの URL は再起動時に変更されます。Webhook プロバイダーが古い URL をキャッシュしている場合、イベントの配信に失敗します。安定した URL にはリザーブドドメインまたは別のバックエンドを使用してください。
- **TLS 終端** -- ngrok はエッジで TLS を終端します。ngrok とローカル PRX 間のトラフィックは ngrok のインフラを通過します。
- **データインスペクション** -- ngrok のインスペクションダッシュボードはリクエスト/レスポンスのボディを表示します。機密データが送信される場合は、本番環境で `inspect = false` で無効化してください。

### Webhook 統合パターン

開発時の一般的なパターン: ngrok で PRX を開始し、Webhook URL を登録してテスト:

```bash
# 1. PRX を開始（トンネルは自動的に開始）
prx start

# 2. PRX がパブリック URL をログに記録
# [INFO] Tunnel started: https://abc123.ngrok-free.app

# 3. サービスに Webhook URL を登録
# Telegram: https://abc123.ngrok-free.app/webhook/telegram
# GitHub:   https://abc123.ngrok-free.app/webhook/github

# 4. http://localhost:4040 でリクエストをインスペクト
```

### 他のバックエンドとの比較

| 機能 | ngrok | Cloudflare トンネル | Tailscale Funnel |
|---------|-------|-------------------|------------------|
| セットアップ時間 | 数秒 | 数分 | 数分 |
| カスタムドメイン | 有料 | 無料（ゾーン付き） | MagicDNS のみ |
| ゼロトラスト | なし | あり（Access） | あり（ACL） |
| 無料プラン | あり（制限付き） | あり | あり（個人） |
| インスペクションダッシュボード | あり | なし | なし |
| 本番環境対応 | 有料プラン | あり | あり |

### トラブルシューティング

| 症状 | 原因 | 解決策 |
|---------|-------|------------|
| 「authentication failed」 | 無効または未設定の認証トークン | `ngrok config add-authtoken <token>` を実行 |
| URL が検出されない | ngrok API が :4040 で応答しない | ポート 4040 が他のプロセスに使用されていないか確認 |
| 「tunnel session limit」 | 無料プランでは 1 トンネルのみ許可 | 他の ngrok セッションを停止するかアップグレード |
| Webhook が 502 を返す | PRX ゲートウェイがリッスンしていない | `local_addr` がゲートウェイと一致することを確認 |
| インタースティシャルページが表示される | 無料プランのブラウザ警告 | `--domain` を使用するか有料プランにアップグレード |
| ランダムな切断 | 無料プランの接続制限 | アップグレードするか Cloudflare/Tailscale に切り替え |

### 関連ページ

- [トンネル概要](/ja/prx/tunnel/)
- [Cloudflare トンネル](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [セキュリティ概要](/ja/prx/security/)
