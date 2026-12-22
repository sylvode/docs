# 設定リファレンス

Sylvode Webhook は単一の TOML 設定ファイルを使用します。デフォルトではカレントディレクトリの `config.toml` を読み込みます。別のパスを使う場合は、唯一のコマンドライン引数として指定してください。ファイルは起動時に一度だけ読み込まれるため、変更後はサービスを再起動してください。

## 完全なスキーマ

```toml
# ─── Server ───────────────────────────────────────────────
[server]
listen = "0.0.0.0:9090"               # Required. Bind address and port

# ─── Security (section required) ──────────────────────────
[security]
webhook_secrets = ["secret1", "secret2"]  # HMAC-SHA256 secrets, tried in order (default: [])
allow_unsigned = false                     # Skip signature verification (default: false)

# ─── Feature Flags ────────────────────────────────────────
[features]
tunnel_enabled = false                 # Enable the WSS tunnel subsystem (default: false)
cli_enabled = false                    # Enable the cli agent type (default: false)
callback_enabled = false               # Enable cli callbacks (default: false)

# ─── Runtime Tuning ───────────────────────────────────────
[runtime]
cli_max_concurrency = 1                # Max concurrent cli tasks from the tunnel (default: 1)
http_timeout_secs = 15                 # Outbound HTTP timeout (default: 15)
tunnel_reconnect_backoff_max_secs = 60 # Max tunnel reconnect backoff (default: 60)

# ─── WSS Tunnel (optional) ────────────────────────────────
[tunnel]
enabled = false                        # Enable this tunnel instance (default: false)
url = "wss://control.example.com/ws"   # ws:// or wss:// URL
agent_id = "my-agent"                  # Required when enabled; no default
auth_token = "bearer-token"            # Required when enabled; sent as Authorization: Bearer
reconnect_secs = 3                     # Base reconnect interval (default: 3, at least 1 is used)
heartbeat_secs = 20                    # Heartbeat interval (default: 20, at least 3 is used)
hmac_secret = "envelope-signing-key"   # Optional envelope HMAC secret
require_inbound_sig = false            # Reject inbound envelopes without sig (default: false)

# ─── Agents ───────────────────────────────────────────────

# --- OpenClaw Agent ---
[[agents]]
id = "notify-signal"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "signal"
target = "+1234567890"

# --- Sylvode Agent (HTTP API mode) ---
[[agents]]
id = "sylvode-signal"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"
account = "+1234567890"
target = "+0987654321"

# --- Sylvode Agent (CLI mode) ---
[[agents]]
id = "sylvode-cli"
name = "Sylvode CLI"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
command = "/usr/local/bin/sylvode-send"  # A single executable, see the Executor Reference
channel = "signal"
target = "+0987654321"

# --- Webhook Agent ---
[[agents]]
id = "forward-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-hmac-secret"        # Optional: sign outbound requests

# Optional route constraints for this agent; empty or omitted lists mean "no constraint"
[agents.route]
bot_agent_types = ["webhook"]
events = ["issue.assigned", "comment.created"]

# --- Custom Agent ---
[[agents]]
id = "custom-script"
name = "Custom Script"
agent_type = "custom"
message_template = "{event}|{key}|{title}"

[agents.custom]
command = "/usr/local/bin/handle-event.sh"
args = ["--format", "text"]            # The rendered message is appended as the last argument

# --- CLI Agent ---
[[agents]]
id = "ai-coder"
name = "AI Coder"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 900
max_output_chars = 12000
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
update_state_on_start = "in_progress"
update_state_on_success = "done"
update_state_on_fail = "todo"
callback = "mcp"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"
skip_callback_state = false               # Set true when the AI manages state via MCP
# mcp_instructions = "..."               # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# [agents.cli.env_vars]                   # Extra environment variables for the executor
# HTTPS_PROXY = "http://proxy.internal:3128"
```

## セクションリファレンス

### `[server]`

| フィールド | タイプ | 必須 | デフォルト | 説明 |
|-------|------|----------|---------|-------------|
| `listen` | String | はい | -- | `host:port` 形式の TCP バインドアドレス |

### `[security]`

両フィールドがデフォルトのままでも、このセクション自体は必須です。

| フィールド | タイプ | 必須 | デフォルト | 説明 |
|-------|------|----------|---------|-------------|
| `webhook_secrets` | String 配列 | いいえ | `[]` | インバウンド検証に使う有効な HMAC-SHA256 シークレット。一致するものが見つかるまで順に試されるため、キーローテーション中は複数を設定できます。 |
| `allow_unsigned` | Boolean | いいえ | `false` | `true` の場合、署名ヘッダーは一切読まれず、すべてのリクエストが受け付けられます。**開発専用です。** |

**署名検証。** 署名は生のリクエストボディに対する HMAC-SHA256 で、`sha256=<hex>` の形式で送信されます（`sha256=` プレフィックスは省略可能）。署名は以下のいずれのヘッダーでも受け付けられます。

| ヘッダー | ステータス |
|--------|--------|
| `X-Sylvode-Signature` | 正式 |
| `X-Webhook-Signature` | 正式。Sylvode API が送信するヘッダー |
| `X-OpenPR-Signature` | 旧名称。受け付けられますが stderr に非推奨の通知が出力されます。v2.0 より前に削除されることはありません |

これらのヘッダー間に優先順位はありません。存在する署名ヘッダーはすべて読み取られ、`sha256=` プレフィックスを除いた値がすべて同一である必要があります。値が異なる場合（または 1 つのヘッダーが異なる値で繰り返されている場合）、あるいは値が可視 ASCII でない場合は、いずれかの値が有効であってもリクエストは `401` で拒否されます。署名ヘッダーのないリクエストは、`allow_unsigned = true` でない限り `401` で拒否されます。

### `[features]`

すべてのフィーチャーフラグはデフォルトで `false` のため、リスクの高い経路は明示的にオプトインする必要があります。

| フィールド | タイプ | デフォルト | 説明 |
|-------|------|---------|-------------|
| `tunnel_enabled` | Boolean | `false` | WSS トンネルサブシステムを有効化（`[tunnel] enabled = true` も必要） |
| `cli_enabled` | Boolean | `false` | `cli` エージェントタイプを有効化。無効の場合は `cli disabled by feature flag or safe mode` を返します |
| `callback_enabled` | Boolean | `false` | `cli` エージェントの開始コールバックと結果コールバックを有効化 |

その他のエージェントタイプ（`openclaw`、`sylvode`、`webhook`、`custom`）はどのフラグによっても制限されません。

### `[runtime]`

| フィールド | タイプ | デフォルト | 説明 |
|-------|------|---------|-------------|
| `cli_max_concurrency` | Integer | `1` | トンネルが同時に実行する `cli` タスクの最大数（最低でも 1 が使われます）。`POST /webhook` 経由で届いたタスクはこの制限を受けません。 |
| `http_timeout_secs` | Integer | `15` | アウトバウンド HTTP リクエスト（Webhook 転送、Signal API、コールバック）のタイムアウト。`openclaw`、`sylvode`、`custom` エージェントのサブプロセスは、この値と 60 秒のうち大きい方でタイムアウトします。 |
| `tunnel_reconnect_backoff_max_secs` | Integer | `60` | トンネル再接続バックオフの上限（`reconnect_secs` を下回ることはありません） |

### `[tunnel]`

詳細なドキュメントは [WSS トンネル](../tunnel/index.md)を参照してください。

### `[[agents]]`

詳細なドキュメントは[エージェントタイプ](../agents/index.md)と[エグゼキュータリファレンス](../agents/executors.md)を参照してください。

## 環境変数

| 変数 | 説明 |
|----------|-------------|
| `SYLVODE_WEBHOOK_SAFE_MODE` | `1`、`true`、`yes`、`on`（大文字小文字不問）のいずれかにすると、設定に関わらずトンネル、CLI、コールバックの経路を強制的に無効化します。それ以外の値ではセーフモードは無効のままです。 |
| `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` の旧名称。引き続き読み取られますが、stderr に非推奨の通知が出力されます。両方が設定されていて内容が食い違う場合、サービスは起動を拒否します。 |
| `RUST_LOG` | ログフィルター。このサービスのターゲットは `sylvode_webhook` で、デフォルトは `sylvode_webhook=info` です。例：`sylvode_webhook=debug`、`sylvode_webhook=trace`。旧ターゲット `openpr_webhook` 向けのディレクティブは、非推奨の通知とともに `sylvode_webhook` に書き換えられます。 |

ログは stdout に出力されます。非推奨の通知は stderr に出力され、それぞれプロセスごとに最大 1 回です。

### エージェントごとの環境変数

CLI エージェントは `[agents.cli.env_vars]` を通じて、エグゼキュータのサブプロセスに追加の環境変数（例えばプロキシ）を渡せます。

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```

Sylvode MCP サーバーは環境変数を読み取りません。API URL、ボットトークン、ワークスペースは MCP サーバー自身の設定ファイルから取得されます。[MCP のセットアップ](../agents/executors.md#mcp-closed-loop-automation)を参照してください。なお、空でない `env_vars` テーブルがあると、プロンプト内のデフォルト MCP 指示も有効になります。

## セーフモード

`SYLVODE_WEBHOOK_SAFE_MODE=1` を設定すると以下が無効になります。

- CLI エージェントの実行（`cli_enabled` が `false` として扱われる）
- コールバックの送信（`callback_enabled` が `false` として扱われる）
- WSS トンネル（`tunnel_enabled` が `false` として扱われる）

その他のエージェントタイプ（`openclaw`、`sylvode`、`webhook`、`custom`）は引き続き動作します。これにより、設定ファイルを編集せずにサービスを Webhook のみの動作に制限できます。

```bash
SYLVODE_WEBHOOK_SAFE_MODE=1 ./sylvode-webhook config.toml
```

両方の変数が異なる意味で設定されている場合、起動は次のエラーで失敗します。

```
ERROR sylvode_webhook::app: SYLVODE_WEBHOOK_SAFE_MODE="1" and the legacy OPENPR_WEBHOOK_SAFE_MODE="0" disagree; set only SYLVODE_WEBHOOK_SAFE_MODE
```

## 最小設定

最小の有効な設定は次のとおりです。

```toml
[server]
listen = "127.0.0.1:9090"

[security]
allow_unsigned = true
```

これはエージェントなし、署名検証なしでサービスを起動するため、すべてのボットタスクに `no_agent` が返されます。開発用途にのみ有用です。

## プロダクションチェックリスト

- [ ] `webhook_secrets` に少なくとも 1 つのエントリを設定する
- [ ] `allow_unsigned = false` のままにする
- [ ] 少なくとも 1 つのエージェントを設定し、`message_template` / `prompt_template` を明示的に設定する
- [ ] CLI エージェントを使用する場合：`cli_enabled = true` を設定し、エグゼキュータのホワイトリストを確認する
- [ ] トンネルを使用する場合：`wss://`（`ws://` ではなく）を使用し、`hmac_secret` を設定する
- [ ] `RUST_LOG=sylvode_webhook=info` のままにする（`debug`/`trace` は出力が多い）
- [ ] まず `SYLVODE_WEBHOOK_SAFE_MODE=1` で起動し、CLI 以外の経路を先に確認することを検討する
