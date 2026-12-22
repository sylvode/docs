# エグゼキュータリファレンス

このページでは、5 種類すべてのエグゼキュータタイプについて、設定フィールド、動作、例を詳しく説明します。

どのエグゼキュータもシェルを経由しません。すべてのコマンドは引数とともに直接起動されるため、`command` には単一の実行ファイル（パス、またはサービスの `PATH` 上で見つかる名前）を指定する必要があり、追加の引数やシェル構文を含めることはできません。

## openclaw

OpenClaw CLI を介して、メッセージングプラットフォーム（例：Signal や Telegram）で通知を送信します。

**動作：** `{command} --channel {channel} --target {target} --message {message}` を実行します。`{message}` はレンダリングされた [`message_template`](index.md#message-templates) です。サブプロセスは `runtime.http_timeout_secs` と 60 秒のうち大きい方でタイムアウトします。

**設定：**

```toml
[[agents]]
id = "my-openclaw"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {key}: {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"   # The OpenClaw executable
channel = "signal"                     # Passed as --channel
target = "+1234567890"                 # Passed as --target
```

**フィールド：**

| フィールド | 必須 | 説明 |
|-------|----------|-------------|
| `command` | はい | OpenClaw の実行ファイル |
| `channel` | はい | `--channel` の値。そのまま渡されます |
| `target` | はい | `--target` の値（電話番号、グループ ID など） |

**結果：** 終了コード 0 の場合は `ok: <stdout>`、0 以外の終了コードの場合は `error: <stderr>`、プロセスを起動できなかった場合やタイムアウトした場合は `exec_error: <reason>` です。

---

## sylvode

Sylvode のメッセージング基盤を介してメッセージを送信します。HTTP API（Signal デーモン）と CLI コマンドの 2 つのモードをサポートします。`signal_api` が設定されている場合はそれが使われ、`command` は無視されます。

**モード 1：Signal API**

Signal デーモンの HTTP API に JSON の POST を送信します。

```toml
[[agents]]
id = "my-sylvode"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"  # Signal daemon HTTP API base URL
account = "+1234567890"                 # Sender account, part of the URL path
target = "+0987654321"                  # Recipient phone number or UUID
```

Signal API に送信される HTTP リクエスト（タイムアウトは `runtime.http_timeout_secs`）：

```
POST {signal_api}/api/v1/send/{account}
Content-Type: application/json

{
  "recipients": ["{target}"],
  "message": "..."
}
```

`signal_api` の末尾の `/` は削除されます。`account` がない場合、そのパスセグメントは空になります。

**モード 2：CLI コマンド**

`signal_api` が設定されていない場合に使われます。`{command} --channel {channel} --target {target} --message {message}` を実行し、タイムアウトのルールは `openclaw` と同じです。

```toml
[agents.sylvode]
command = "/usr/local/bin/sylvode-send"
channel = "signal"
target = "+0987654321"
```

**フィールド：**

| フィールド | 必須 | 説明 |
|-------|----------|-------------|
| `signal_api` | いいえ | Signal デーモンの HTTP API ベース URL |
| `account` | いいえ | 送信者アカウント（`signal_api` と併用） |
| `target` | はい | 受信者の電話番号または UUID |
| `channel` | いいえ | CLI モードでの `--channel` の値（デフォルト：`signal`） |
| `command` | いいえ | `signal_api` が設定されていない場合に使われる実行ファイル |

`signal_api` と `command` のどちらも設定されていない場合、ディスパッチ結果は `sylvode config needs either signal_api or command` になります。

**結果：** 成功時は `ok`。API が 2xx 以外を返した場合は `error: <status> <body>`、リクエストの失敗または 0 以外の終了コードの場合は `error: <reason>`、コマンドを起動できなかった場合やタイムアウトした場合は `exec_error: <reason>` です。

---

## webhook

Webhook ペイロードを HTTP エンドポイントに転送します。別の Webhook レシーバーやカスタム API へ連携させる場合に便利です。

**動作：** 設定された URL に、パース済みのペイロードをボディとした JSON の `POST` を送信します（タイムアウトは `runtime.http_timeout_secs`）。ボディは再シリアライズされるため、受信した配信と同じ JSON を含みますが、バイト列まで同じとは限りません（オブジェクトのキーはアルファベット順に出力されます）。`message_template` は使われません。リクエストはリトライされません。

```toml
[[agents]]
id = "hook-forward"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-signing-secret"  # Optional: sign outbound requests
```

**フィールド：**

| フィールド | 必須 | 説明 |
|-------|----------|-------------|
| `url` | はい | 転送先 URL |
| `secret` | いいえ | アウトバウンド署名用の HMAC-SHA256 シークレット |

`secret` が設定されている場合、リクエストには実際に送信するボディに対する HMAC-SHA256 である `X-Webhook-Signature: sha256=<hex>` が付与されるため、受信側で検証できます。

**結果：** 転送先の HTTP ステータスを含む `webhook: <status>`（例：`webhook: 200 OK`。`4xx` や `5xx` を含むあらゆるステータスがこの形式で報告されます）、またはリクエストを送信できなかった場合は `webhook_error: <reason>` です。

---

## custom

レンダリングしたメッセージを最後の引数としてコマンドを実行します。カスタム連携、ロギング、外部スクリプトの起動に便利です。

**動作：** `{command} {args...} {message}` を実行します。`{message}` はレンダリングされた [`message_template`](index.md#message-templates) で、シェルのクォートやエスケープを一切行わずに 1 つの引数として渡されます。`args` のエントリはそのまま渡され、その中のプレースホルダーは置換されません。タイムアウトのルールは `openclaw` と同じです。

```toml
[[agents]]
id = "custom-logger"
name = "Log to File"
agent_type = "custom"
message_template = "{event} | {key} | {title}"

[agents.custom]
command = "/usr/local/bin/log-event.sh"
args = ["--format", "text"]  # Optional arguments placed before the message
```

**フィールド：**

| フィールド | 必須 | 説明 |
|-------|----------|-------------|
| `command` | はい | 実行する実行ファイル |
| `args` | いいえ | メッセージの前に置かれる引数 |

**結果：** 終了コードに関わらずコマンドの stdout。起動できなかった場合やタイムアウトした場合は `custom_error: <reason>` です。

**セキュリティに関する注意：** コマンドはサービスの権限で実行され、ペイロードから取得したテキストを引数として受け取ります。実行ファイルが信頼でき、その入力を安全に扱えることを確認してください。

---

## cli {#cli}

イシューに対して AI コーディングエージェントを実行します。最も強力なエグゼキュータタイプで、自動的なコード変更とイシュー解決のために設計されています。

**要件：** `features.cli_enabled = true`。`SYLVODE_WEBHOOK_SAFE_MODE` が有効な場合はブロックされ、結果は `cli disabled by feature flag or safe mode` になります。

**サポートされるエグゼキュータ（ホワイトリスト）：**

| エグゼキュータ | バイナリ | コマンド |
|----------|--------|---------|
| `codex` | `codex` | `codex exec --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check <prompt>` |
| `claude-code` | `claude` | `claude -p <prompt> --permission-mode bypassPermissions [--mcp-config <mcp_config_path>]` |
| `opencode` | `opencode` | `opencode run <prompt>` |

それ以外のエグゼキュータは `executor not allowed: <name>` で拒否されます。プロンプトは 1 つの引数として渡されます。プロセスは stdin を閉じた状態で、`workdir`（またはサービスの作業ディレクトリ）で実行され、環境には `env_vars` が追加され、`CLAUDECODE` / `CLAUDE_CODE_ENTRYPOINT` が削除されます。これらのコマンドは各エージェント自身の承認プロンプトとサンドボックスをスキップするため、`workdir` を変更してもよいアカウントでサービスを実行してください。

**実行：** `POST /webhook` への配信では、エージェントはバックグラウンドで起動され、HTTP レスポンスは次のような結果とともに即座に返されます。

```
cli agent spawned in background run_id=run-1791211547677 issue_id=42 executor=codex
```

実行は `success`（終了コード 0）、`failed`（0 以外の終了コード、またはプロセスを起動できなかった場合）、`timeout`（`timeout_secs` を過ぎても実行中の場合。プロセスは強制終了されます）のいずれかで終わります。結果は `CLI agent completed` または `CLI agent failed` としてログに記録され、有効な場合はコールバックで報告されます。`runtime.cli_max_concurrency` が制限するのは [トンネル](../tunnel/index.md)経由で届いたタスクのみです。

**設定：**

```toml
[features]
cli_enabled = true
callback_enabled = true  # Required for callbacks and state transitions

[[agents]]
id = "my-coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"               # One of: codex, claude-code, opencode
workdir = "/opt/projects/backend"      # Working directory for the CLI tool
timeout_secs = 900                     # Timeout in seconds (default: 900)
max_output_chars = 12000               # Characters kept from the end of stdout/stderr (default: 12000)
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"

# State transitions (requires callback_enabled and callback_url)
update_state_on_start = "in_progress"  # Set issue state when the task starts
update_state_on_success = "done"       # Set issue state on success (see the lifecycle below)
update_state_on_fail = "todo"          # Set issue state on failure or timeout

# Callback configuration
callback = "mcp"                       # Callback mode: "mcp" (default) or "api"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"             # Sent as Authorization: Bearer <token>

# MCP closed loop
skip_callback_state = false            # true: callbacks never set the issue state
# mcp_instructions = "..."            # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# Extra environment variables for the executor subprocess
# [agents.cli.env_vars]
# HTTPS_PROXY = "http://proxy.internal:3128"
```

**フィールド：**

| フィールド | 必須 | デフォルト | 説明 |
|-------|----------|---------|-------------|
| `executor` | はい | -- | `codex`、`claude-code`、`opencode` のいずれか |
| `workdir` | いいえ | サービスの作業ディレクトリ | プロセスの作業ディレクトリ |
| `timeout_secs` | いいえ | `900` | プロセスのタイムアウト（秒） |
| `max_output_chars` | いいえ | `12000` | stdout と stderr それぞれの末尾から保持する文字数 |
| `prompt_template` | いいえ | 下記参照 | CLI ツールに渡すプロンプト |
| `update_state_on_start` | いいえ | -- | 開始コールバックで送信するイシュー状態 |
| `update_state_on_success` | いいえ | -- | 成功コールバックで送信するイシュー状態 |
| `update_state_on_fail` | いいえ | -- | 失敗またはタイムアウトのコールバックで送信するイシュー状態 |
| `callback` | いいえ | `mcp` | コールバックモード（`mcp` または `api`） |
| `callback_url` | いいえ | -- | コールバック URL。設定されていない場合コールバックは送信されません |
| `callback_token` | いいえ | -- | コールバック用の Bearer トークン |
| `skip_callback_state` | いいえ | `false` | コールバックで状態を一切送信しない（AI が MCP 経由で状態を管理する） |
| `mcp_instructions` | いいえ | 組み込み | プロンプトに追加される MCP 指示 |
| `mcp_config_path` | いいえ | -- | `--mcp-config` で `claude-code` に渡す MCP 設定ファイル |
| `env_vars` | いいえ | `{}` | エグゼキュータのサブプロセス用の追加環境変数 |

**プロンプトテンプレートのプレースホルダー：**

| プレースホルダー | ソース | 値がない場合 |
|-------------|--------|------------|
| `{issue_id}` | `data.issue.id`、次に `payload.issue_id`、`issue_id`、または `reference_type` が `work_item` の場合は `reference_id` | `unknown` |
| `{title}` | `data.issue.title`、次に `payload.issue_title`、`issue_title`、`title` | `untitled` |
| `{reason}` | `bot_context.trigger_reason`、次に `trigger_kind`、`payload.trigger`、`task_type` | `unknown` |
| `{event}` | `event`、次に[メッセージテンプレート](index.md#message-templates)に記載されたその他のイベントソース | `unknown` |
| `{project_id}` | `project_id` のソース、次に `project.id` | `<project_id>` |
| `{form_id}`、`{form_key}`、`{record_id}` | ペイロードのフォームフィールド | `<form_id>`、`<form_key>`、`<record_id>` |

`{key}` や `{actor}` などのその他のメッセージ用プレースホルダーは、プロンプト内では置換されません。**`prompt_template` は必ず設定してください。** 省略した場合、現在のリリースの組み込みデフォルトはリテラルテキスト `Fix issue ISSUE_ID: TITLE` / `Context: REASON` であり、そのマーカーは置換されません。

**コールバック：**

コールバックは `features.callback_enabled = true` で、かつ `callback_url` が設定されている場合にのみ送信されます。それ以外の場合は何も出力せずにスキップされます。失敗したコールバックはログに記録され（`start callback failed: ...` または `final callback failed: ...`）、実行には影響しません。リクエストには `runtime.http_timeout_secs` が使われます。

`callback = "mcp"` の場合、各コールバックは `Authorization: Bearer <callback_token>` を付けて `callback_url` に POST される、1 つ以上の JSON-RPC 2.0 `tools/call` リクエストです。

- **開始：** `work_item_id` と `state` を指定した `work_items.update`（開始状態が設定されている場合のみ）
- **結果：** `work_item_id` と、`content` として実行レポートを指定した `comments.create`。続いて、状態を適用する場合は `work_items.update`

実際の実行から取得した開始コールバック：

```json
{"id":1,"jsonrpc":"2.0","method":"tools/call","params":{"arguments":{"state":"in_progress","work_item_id":"42"},"name":"work_items.update"}}
```

コメントの内容は次のようになります。

```
**Agent Execution Report**
- Executor: codex
- Status: failed
- Duration: 1ms
- Exit code: 1

**Output:**
<stdout tail>

**Stderr:**
<stderr tail>
```

2xx 以外のレスポンス、JSON-RPC の `error`、または `isError: true` を含むツール結果は、失敗したコールバックとして扱われます（JSON と SSE の `data:` のどちらのレスポンスボディも読み取られます）。

`callback = "api"` の場合、サービスは `Authorization: Bearer <callback_token>` と、ヘッダー `X-Sylvode-MCP-Surface: cli` および `X-OpenPR-MCP-Surface: cli`（旧ヘッダー。1.x の間は同じ値で送信されます）を付けて、JSON オブジェクトを `callback_url` に POST します。実際の結果コールバック：

```json
{"issue_id":"42","run_id":"run-1791211547677","executor":"codex","status":"failed","summary":"cli execution failed","exit_code":1,"duration_ms":2,"stdout_tail":"fake codex stdout\n","stderr_tail":"fake codex stderr\n","state":"todo"}
```

開始コールバックでは `"status":"started"`、`"summary":"task started"`、`exit_code` が `null`、末尾出力は空になります。`{"code": <non-zero>, "message": ...}` 形式のレスポンスボディは、失敗したコールバックとして扱われます。

**状態遷移のライフサイクル：**

`POST /webhook` 経由で届いたタスクの場合：

```
Event received
    |
    v
[update_state_on_start] --> start callback, issue state = "in_progress"
    |
    v
CLI tool runs in the background (up to timeout_secs)
    |
    +-- success --> no callback
    |
    +-- failure --> [update_state_on_fail] --> result callback, issue state = "todo"
    |
    +-- timeout --> [update_state_on_fail] --> result callback, issue state = "todo"
```

この経路では、実行が成功してもコールバックは送信されないため、`update_state_on_success` は適用されません。エージェントが自ら（例えば MCP を通じて）成功を報告することが想定されています。[トンネル](../tunnel/index.md)経由で届いたタスクでは、すべての結果について結果コールバックが送信され、成功時には `update_state_on_success` が使われます。

`skip_callback_state = true` の場合、状態を含むコールバックは一切送信されません。開始コールバックは送信されず、Webhook 経路の実行では結果コールバックもまったく送信されません。トンネル経由の実行では、状態を含まない結果コールバックが引き続き送信されます。

---

### MCP クローズドループ自動化 {#mcp-closed-loop-automation}

AI エージェントが Sylvode の MCP ツールを利用できる場合、イシューの完全なコンテキストを読み取り、問題を修正し、結果を自ら書き戻すことができ、クローズドループが形成されます。

**動作：**

1. sylvode-webhook がボットタスクの Webhook イベントを受信する
2. `prompt_template` からプロンプトを組み立て、MCP 指示（デフォルトまたはカスタム）を追加する
3. CLI エグゼキュータが自身の MCP クライアント設定で実行される（`claude-code` の場合は任意で `mcp_config_path`）
4. AI エージェントが MCP ツールを使ってイシューの詳細を読み取り、コードを変更し、コメントを投稿し、状態を更新する
5. `skip_callback_state = true` の場合、コールバックはイシュー状態を一切設定しないため、エージェントと競合しない

**指示が追加される条件：** `mcp_instructions`、`mcp_config_path`、または空でない `env_vars` が設定されている場合です。デフォルトの指示は次のとおりです。

```
## MCP Integration

You have Sylvode MCP tools available. Use them to get full issue context before working:

1. Call `work_items.get` with work_item_id="{issue_id}" to read full issue details (title, description, state, priority, assignee)
2. Call `comments.list` with work_item_id="{issue_id}" to read all comments and discussion
3. Call `work_items.list_labels` with work_item_id="{issue_id}" to read labels

After completing your work:

4. Call `comments.create` with work_item_id="{issue_id}" to post a summary of what you did
5. Call `work_items.update` with work_item_id="{issue_id}" and state="done" if the fix is complete
```

フォームイベント（フォームキーまたはフォーム ID を持つペイロード、または `form.` や `print_job.` で始まるイベント）の場合は、代わりに `forms.get`、`form_records.get`、`events.tail` を使うフォーム向けのデフォルトが使われ、「Universal Form Context」セクションが追加されます。ペイロードにプロジェクト ID がある場合（Sylvode の配信には常に `project.id` が含まれます）、エージェントに最初に `context.get_project` を呼び出すよう求める「Project MCP Context」セクションが追加されます。

デフォルトは `mcp_instructions` で置き換えられます。その中では `{issue_id}`、`{project_id}`、`{form_id}`、`{form_key}`、`{record_id}`、`{event}` が置換されます。

**MCP のセットアップ：**

Sylvode MCP サーバーは、API URL、ボットトークン、ワークスペースを環境変数からではなく、自身の設定ファイルの `[mcp]` セクション（`api_url`、`bot_token`、`workspace_id`、`transport`、`bind_addr`）から読み取ります。エージェントの MCP クライアントには絶対パスでこのファイルを指定してください。[Sylvode リポジトリ](https://github.com/sylvode/sylvode)の `config/sylvode.example.toml` を参照してください。

**Codex** の場合は、`~/.codex/config.toml` に以下を追加します。

```toml
[mcp_servers.sylvode]
type = "stdio"
command = "/path/to/mcp-server"
args = ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
```

**Claude Code** の場合は、`~/.claude.json` に以下を追加します。

```json
"sylvode": {
  "type": "stdio",
  "command": "/path/to/mcp-server",
  "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
}
```

**MCP 設定パス**（`mcp_config_path`）：

`claude-code` エグゼキュータでは、エージェントごとにグローバルではない MCP 設定を指定できます。

```toml
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
```

これにより `claude` コマンドに `--mcp-config /etc/sylvode-webhook/mcp-config.json` が追加されます。`codex` と `opencode` では MCP 指示が有効になるだけです。

**MCP コールバック：** `callback = "mcp"` には MCP サーバーの HTTP トランスポート（`transport = "http"`）が必要です。その JSON-RPC エンドポイントは `bind_addr`（デフォルト `127.0.0.1:8090`）上の `POST /mcp/rpc` です。このトランスポートへのすべてのリクエストには呼び出し元自身のボットトークンが必要なため、`callback_token` にはワークスペースのボットトークン（`opr_...`）を設定してください。

**環境変数**（`env_vars`）：

エグゼキュータのサブプロセス用の追加変数です（例：プロキシ）。Sylvode MCP サーバーを設定する手段ではありません。

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```
