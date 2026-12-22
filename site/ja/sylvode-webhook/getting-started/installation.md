# インストール

Sylvode Webhook は、リリースアーカイブ、コンテナイメージ、ソースの形で提供されます。いずれの形態にも 2 つの実行ファイル、`sylvode-webhook` とレガシー名の `openpr-webhook` が含まれます。`openpr-webhook` は同じプログラムを実行し、プロセスごとに 1 行の非推奨メッセージを stderr に出力します（v2.0 より前に削除されることはありません）。

## 前提条件

- このサービスに Webhook 配信を送信できる、実行中の Sylvode インスタンス
- ソースからビルドする場合：エディション 2024 をサポートする Rust ツールチェーン（Rust 1.85 以降）

## リリースアーカイブ

各リリースでは、次のプラットフォーム向けに `sylvode-webhook-<platform>.tar.gz` と対応する `.sha256` ファイルが公開されます。

- `linux-amd64`
- `linux-arm64`
- `macos-amd64`
- `macos-arm64`

各アーカイブには `sylvode-webhook` と `openpr-webhook` の両方の実行ファイルが入っています。同じアーカイブは `openpr-webhook-<platform>.tar.gz` という名前でも、専用の `.sha256` とともに公開されています。[リリースページ](https://github.com/sylvode/sylvode/releases)からダウンロードしてください。

## コンテナイメージ

```bash
docker run -v ./config.toml:/etc/sylvode-webhook/config.toml:ro -p 9090:9090 \
  ghcr.io/sylvode/sylvode-webhook:latest
```

このイメージは非 root ユーザーで `/app/sylvode-webhook /etc/sylvode-webhook/config.toml` を実行し、ポート `9090` を公開します。コンテナの外から到達できるように、設定の `listen` アドレスはこのポートを使い、`0.0.0.0` にバインドする必要があります。イメージには `/app/openpr-webhook` も含まれており、同じダイジェストでレガシー名 `ghcr.io/sylvode/openpr-webhook` としても公開されています。`ENTRYPOINT` は設定されていないため、compose の `command` を指定すると起動コマンド全体が置き換わります。

Sylvode リポジトリの `docker-compose.yml` には、このサービスが `webhook` として、オプションの compose プロファイル `connectors` の下に含まれています。イメージは `${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}` を使い、`/app/sylvode-webhook /etc/sylvode-webhook/config.toml` を実行し、`SYLVODE_WEBHOOK_CONFIG` で指定したファイル（デフォルトは `./config/sylvode-webhook.example.toml`）を `/etc/sylvode-webhook/config.toml` に読み取り専用でマウントし、`${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}` で公開します。

```bash
docker compose --profile connectors up -d webhook
```

サンプルファイルは名前が変わる前は `./config/openpr-webhook.example.toml` でした。このファイルはもう存在しないため、まだこれを指している `SYLVODE_WEBHOOK_CONFIG` は更新する必要があります。`scripts/start.sh` でスタックを起動する場合、旧来の変数 `OPENPR_WEBHOOK_IMAGE`、`OPENPR_WEBHOOK_CONFIG`、`OPENPR_WEBHOOK_PORT` も非推奨の代替として警告付きで引き続き受け付けられます。旧来の変数と正式な変数が異なる値に設定されている場合は拒否されます。イメージ名がいつから利用できるか、起動前にサンプル設定で何を変更すべきかは [Docker デプロイ](/ja/sylvode/deployment/docker#webhook) に記載されています。

## ソースからビルド

リポジトリをクローンし、リリースモードでビルドします。

```bash
git clone https://github.com/sylvode/sylvode.git
cd openpr-webhook
cargo build --release
```

実行ファイルは `target/release/sylvode-webhook` と `target/release/openpr-webhook` に生成されます。

### 依存関係

Sylvode Webhook は次のコアライブラリで構築されています。

| クレート | 目的 |
|-------|---------|
| `axum` 0.8 | HTTP サーバーフレームワーク |
| `tokio` 1 | 非同期ランタイム |
| `reqwest` 0.12 (rustls) | Webhook 転送、Signal API、コールバック用の HTTP クライアント |
| `hmac` 0.12 + `sha2` 0.10 | HMAC-SHA256 署名 |
| `toml` 0.8 | 設定の解析 |
| `tokio-tungstenite` 0.28 | トンネル用の WebSocket クライアント |
| `tracing` 0.1 + `tracing-subscriber` 0.3 | ログ |

## 設定ファイル

`config.toml` ファイルを作成します。サービスは起動時に一度だけこのファイルを読み込みます。完全なスキーマは[設定リファレンス](../configuration/index.md)を参照してください。リポジトリの `config.example.toml` はコメント付きのひな形として使えます。

最小構成の例：

```toml
[server]
listen = "0.0.0.0:9090"

[security]
webhook_secrets = ["your-hmac-secret"]

[[agents]]
id = "notify"
name = "Notification Bot"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
```

`[server]` と `[security]` は両方とも必須です。どちらかが欠けているとサービスは起動しません。

## 実行

```bash
# Default: reads config.toml from the current working directory
./target/release/sylvode-webhook

# Explicit config path
./target/release/sylvode-webhook /etc/sylvode-webhook/config.toml
```

`sylvode-webhook --help` が出力する使い方は次のとおりです。

```
Sylvode Webhook (formerly OpenPR Webhook): receives Sylvode webhook deliveries and dispatches them to agents.

Usage: sylvode-webhook [CONFIG]
       sylvode-webhook --help | --version

Arguments:
  [CONFIG]       Path to the TOML configuration file [default: config.toml]

Options:
  -h, --help     Print this help and exit
  -V, --version  Print the version and exit

The legacy executable name openpr-webhook runs the same program and is not removed before v2.0.
```

`sylvode-webhook --version` は名前とバージョンを出力します（例：`sylvode-webhook 0.3.9`）。サービスは `SIGINT` または `SIGTERM` を受けると正常に停止します。

## ログ

ログは stdout に出力されます。フィルターは `RUST_LOG` 環境変数で指定します。このサービスのログターゲットは `sylvode_webhook` で、デフォルトのフィルターは `sylvode_webhook=info` です。

```bash
# Debug logging
RUST_LOG=sylvode_webhook=debug ./target/release/sylvode-webhook

# Trace-level logging (very verbose)
RUST_LOG=sylvode_webhook=trace ./target/release/sylvode-webhook
```

レガシーターゲット `openpr_webhook` に対するディレクティブも引き続き有効で（`sylvode_webhook` に書き換えられます）、stderr に非推奨メッセージが 1 行出力されます。`sylvode_webhook` のディレクティブと同じターゲットを異なるレベルで指定するレガシーディレクティブは、起動時に拒否されます。

## ヘルスチェック

`GET /health` は、サーバーの実行中、ステータス `200` とプレーンテキストのボディ `ok` を返します。

```bash
curl http://localhost:9090/health
# ok
```

## サービスとして実行

### インストーラー（systemd / launchd）

リポジトリのインストーラーは、ユーザー単位のサービスを登録します。

```bash
./scripts/install.sh --binary-path /usr/local/bin/sylvode-webhook --config-dir /etc/sylvode-webhook
./scripts/uninstall.sh
```

- `--binary-path` のデフォルトは `./sylvode-webhook` で、次に `./target/release/sylvode-webhook` を探します（レガシー名 `openpr-webhook` は最後に試されます）。
- `--config-dir` には `config.toml` が含まれている必要があり、ここが作業ディレクトリになります。デフォルトはカレントディレクトリです。
- Linux では systemd ユーザーユニット `~/.config/systemd/user/sylvode-webhook.service` をインストールします（管理は `systemctl --user start|enable|stop sylvode-webhook`、ログは `journalctl --user -u sylvode-webhook -f` で確認します）。
- macOS では launch agent `dev.sylvode.webhook`（`~/Library/LaunchAgents/dev.sylvode.webhook.plist`）をインストールしてロードします。ログは `~/Library/Logs/sylvode-webhook.log` と `sylvode-webhook.error.log` に出力されます。
- 既存のレガシーな `openpr-webhook.service` または `dev.openpr.webhook` がある場合は、旧名のまま上書き更新されます。レガシー版と新しい版の両方がインストールされている状態はエラーになります。アンインストーラーは両方の名前を削除します。

### 手書きの systemd ユニット

```ini
[Unit]
Description=Sylvode Webhook Receiver
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sylvode-webhook /etc/sylvode-webhook/config.toml
WorkingDirectory=/etc/sylvode-webhook
Restart=always
RestartSec=5
Environment=RUST_LOG=sylvode_webhook=info

[Install]
WantedBy=multi-user.target
```

## 次のステップ

- [クイックスタート](quickstart.md) -- 最初のエージェントをセットアップし、エンドツーエンドでテストする
- [設定リファレンス](../configuration/index.md) -- TOML スキーマの完全なドキュメント
