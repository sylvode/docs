# トラブルシューティング

## 一般的な問題

### サービスが起動しない

**症状：** プロセスが起動直後に終了し、stdout に `ERROR` 行が出力される。

**原因：**

1. **設定ファイルが見つからない、または無効。** ログには `failed to load config from <path>: ...` と表示されます。引数を指定しない場合、サービスはカレントディレクトリの `config.toml` を読み込みます。`[server]`（`listen` を含む）と `[security]` の両方が必要です。セクションが欠けている場合は、たとえば ``missing field `security` `` のように報告されます。
2. **ポートが使用中。** ログには `failed to bind <address>: ...` と表示されます。
3. **セーフモード変数の競合。** `SYLVODE_WEBHOOK_SAFE_MODE` とレガシーの `OPENPR_WEBHOOK_SAFE_MODE` が両方設定され、値が食い違っています。`SYLVODE_WEBHOOK_SAFE_MODE` だけを設定してください。
4. **`RUST_LOG` ディレクティブの競合。** レガシーの `openpr_webhook=...` ディレクティブと、レベルの異なる `sylvode_webhook=...` ディレクティブが併存しています。この場合 stderr に `error: RUST_LOG directive ... disagree; use only sylvode_webhook directives` と報告されます。

### Webhook POST で 401 Unauthorized

**症状：** Webhook リクエストが空のボディとともに HTTP 401 を返す。

**原因：**

1. **署名ヘッダーがない。** `allow_unsigned = false` の場合、リクエストには `X-Webhook-Signature`、`X-Sylvode-Signature`、またはレガシーの `X-OpenPR-Signature` を、値 `sha256=<hex-digest>` で含める必要があります（プレフィックスは省略可能）。

2. **シークレットが間違っている。** HMAC-SHA256 ダイジェストは `security.webhook_secrets` のシークレットのいずれかと一致する必要があります。Sylvode の Webhook のシークレットと受信側が同じ文字列を使っていることを確認してください。

3. **ボディの不一致。** 署名は生のリクエストボディに対して計算されます。プロキシやミドルウェアがボディを変更すると（たとえば JSON の再エンコード）、署名は一致しなくなります。

4. **署名ヘッダー同士の食い違い。** 署名ヘッダーが複数ある場合、すべてが同じ署名を持っている必要があります。そうでない場合、どれか 1 つが有効でもリクエストは拒否されます。ASCII 以外の値も拒否されます。

ログには、原因 1-3 の場合は `Invalid webhook signature`、原因 4 の場合は `Refused webhook signature headers: ...` が表示されます（どちらも `WARN`）。

**デバッグ：**

```bash
# Compute the expected signature for a body
printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"

# Temporarily allow unsigned requests for testing
# (config.toml)
[security]
allow_unsigned = true
```

### 400 Bad Request

**症状：** 正しく署名されたリクエストが空のボディとともに HTTP 400 を返す。

**原因：** ボディが有効な JSON ではありません。

### イベントが無視される（not_bot_task）

**症状：** レスポンスが `{"reason":"not_bot_task","status":"ignored"}` になる。

**原因：** ペイロードがボットタスクではありません。Sylvode Webhook が処理するのは、`bot_context` に `is_bot_task = true` と空でない `bot_name` または `bot_id` を持つペイロードか、`task_id` と `ai_participant_id` を持つワーカーの AI タスクエンベロープだけです。

**対処：** Sylvode API が `bot_context` を設定するのは、Webhook にボットユーザー（`bot_user_id`）があり、イベント対象のイシューがそのボットユーザーにアサインされている場合か、`comment.created` でコメントがそのボットユーザーをメンションしている場合だけです。それ以外の配信には `"bot_context": null` が入ります。ボットタスクは次のような形になります。

```json
{
  "event": "issue.assigned",
  "bot_context": {
    "is_bot_task": true,
    "bot_id": "...",
    "bot_name": "Code Agent",
    "bot_agent_type": "cli",
    "trigger_reason": "assigned",
    "webhook_id": "..."
  },
  "data": { ... }
}
```

`RUST_LOG=sylvode_webhook=debug` を指定すると、無視されたイベントごとに `Webhook event dropped: is_bot_task=false` とログに記録されます。

### エージェントが見つからない

**症状：** レスポンスが `{"bot_key":"...","route":{...},"status":"no_agent"}` になる。

**原因：** ボットキー（`bot_name`、名前がない場合は `bot_id`）、ボットのエージェントタイプ、ルートのいずれにも一致する設定済みエージェントがありません。

**対処：**

1. エージェントの `id` がボットキーと完全に一致するか、`name` が ASCII の大文字小文字を無視して一致することを確認します
2. エージェントの `agent_type` が `bot_agent_type` と完全に一致することを確認します
3. 候補となるエージェントの `[agents.route]` 制約を、レスポンスの `route` オブジェクトと照らし合わせます。ルートを持つエージェントは、制約が 1 つでも一致しないとスキップされます

### CLI エージェントが「disabled」を返す

**症状：** 結果が `"cli disabled by feature flag or safe mode"` になる。

**原因：**

1. `features.cli_enabled` が `true` に設定されていない
2. セーフモードがオンになっている（`SYLVODE_WEBHOOK_SAFE_MODE` またはレガシーの `OPENPR_WEBHOOK_SAFE_MODE` が `1`、`true`、`yes`、`on` のいずれか）

**対処：**

```toml
[features]
cli_enabled = true
```

あわせて、セーフモードが有効でないことを確認します。

```bash
echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
# Should be empty, or values other than 1/true/yes/on
```

### CLI エグゼキュータが「not allowed」になる

**症状：** 実行が `executor not allowed: <name>` で失敗する（`CLI agent failed` としてログに記録され、失敗コールバックでは `stderr_tail` として報告されます）。

**原因：** CLI エージェントの `executor` フィールドの値がホワイトリストにありません。

**許可されるエグゼキュータ：**
- `codex`
- `claude-code`
- `opencode`

その他の値はセキュリティ上の理由から拒否されます。

### CLI エージェントにプロンプトやメッセージがそのまま届く

**症状：** AI エージェントが `Fix issue ISSUE_ID: TITLE` を受け取る、または通知が `[TPL_PROJECT] TPL_EVENT: ...` という内容になる。

**原因：** `prompt_template` または `message_template` が設定されておらず、現在のリリースの組み込みデフォルトでは値が埋め込まれません。

**対処：** 明示的に設定してください。たとえば `prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"` です。詳しくは[メッセージテンプレート](../agents/index.md#message-templates)を参照してください。

### トンネルが起動しない

**症状：** 起動ログに `tunnel subsystem disabled (feature flag or safe mode)`、または `tunnel enabled but url is missing`（または `agent_id` / `auth_token`）が表示され、接続が試みられない。

**対処：** `features.tunnel_enabled = true` と `tunnel.enabled = true` の両方を設定し、セーフモードがオフであることを確認したうえで、`tunnel.url`、`tunnel.agent_id`、`tunnel.auth_token` を設定します。フィールドが 1 つでも欠けていると、サービスを再起動するまでトンネルは停止したままです。

### トンネル接続に失敗する

**症状：** ログに `tunnel connect failed: ...` が繰り返し表示される。

**原因：**

1. **ネットワークの問題。** コントロールプレーンサーバーに到達できることを確認してください。
2. **認証の失敗。** `tunnel.auth_token` が正しいことを確認してください。
3. **TLS の問題。** `wss://` の場合、サーバー証明書が有効である必要があります。

`ws://` または `wss://` で始まらない URL の場合は、代わりに `tunnel url must start with ws:// or wss://: <url>` とログに記録されます。

**デバッグ：**

```bash
# Test WebSocket connectivity manually (requires wscat)
wscat -c wss://control.example.com/ws -H "Authorization: Bearer your-token"
```

### トンネルが再接続し続ける

**症状：** ログに `tunnel disconnected, reconnecting in Ns` がループで表示される。

**正常な動作：** トンネルは指数バックオフで再接続します（最大 `tunnel_reconnect_backoff_max_secs` まで）。切断の理由はコントロールプレーンのログで確認してください。

**チューニング：**

```toml
[tunnel]
reconnect_secs = 3        # Base retry interval
heartbeat_secs = 20       # Keep-alive interval

[runtime]
tunnel_reconnect_backoff_max_secs = 120  # Max backoff
```

### コールバックが失敗する、または届かない

**症状：** ログに `start callback failed: ...` または `final callback failed: ...` が表示される、あるいはコールバックがまったく届かない。

**原因：**

1. **callback_enabled が false、または callback_url が空。** この場合、コールバックはログ出力なしでスキップされます。
2. **成功時のコールバックを期待している。** `POST /webhook` からのタスクでは、実行が成功してもコールバックは送信されません。送信されるのは失敗とタイムアウトのときだけです。[状態遷移のライフサイクル](../agents/executors.md#cli)を参照してください。
3. **skip_callback_state が true。** この場合、開始コールバックは送信されず、Webhook 経由の実行では結果コールバックも送信されません。
4. **callback_url が無効。** URL に到達できることを確認してください。`callback = "mcp"` の場合、これは MCP サーバーの HTTP トランスポート上の `POST /mcp/rpc` エンドポイントです。
5. **認証の失敗。** `callback_token` を設定してください。Sylvode MCP サーバーの HTTP トランスポートは、すべてのリクエストでボットトークン（`opr_...`）を要求します。
6. **呼び出しが拒否された。** JSON-RPC の `error`、`isError: true` を含むツール結果、または（`api` モードで）レスポンス中のゼロ以外の `code` は、コールバック失敗としてログに記録されます。
7. **タイムアウト。** デフォルトの HTTP タイムアウトは 15 秒です。`runtime.http_timeout_secs` で延長してください。

### Sylvode からサービスに配信されない

**症状：** サービスに何も届かない、または Sylvode が Webhook URL の保存を拒否する。

**原因：**

1. **プライベートアドレス。** Sylvode API は Webhook URL をプライベートアドレスおよびループバックアドレスと照合します。プライベートネットワーク上のホストに配信するには、Sylvode の設定の `[outbound] allowed_hosts` にそのホストを追加してください（`allow_private = true` でチェックを無効にできますが、閉じたネットワークでのみ使用してください）。
2. **購読していない。** Webhook がそのイベントを購読している必要があります。購読できるのは次のイベントだけです：`issue.created`、`issue.updated`、`issue.assigned`、`issue.deleted`、`issue.state_changed`、`comment.created`、`comment.updated`、`comment.deleted`、`label.added`、`label.removed`、`sprint.started`、`sprint.completed`、`ai.task_completed`、`ai.task_failed`。
3. **配信の失敗。** 配信は再試行されません。Sylvode は各配信をレスポンスステータスとエラーとともに記録しています。`GET /api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` で一覧を取得できます。

### OpenClaw/Sylvode/カスタムエージェントの実行エラー

**症状：** 結果に `exec_error: ...`、`error: ...`、または `custom_error: ...` が含まれる。

**原因：**

1. **バイナリが見つからない。** `command` が存在し、実行可能であることを確認してください。`command` は単一の実行ファイルでなければなりません。`openclaw message send` のようにスペースを含む値は 1 つのファイル名として検索されるため、失敗します。
2. **権限がない。** sylvode-webhook プロセスに実行権限が必要です。
3. **タイムアウト。** これらのコマンドは、`runtime.http_timeout_secs` と 60 秒のうち大きいほうの時間が経過すると停止されます。
4. **ゼロ以外の終了コード。** `openclaw` と `sylvode` の場合、結果は `error: <stderr>` になります。`custom` エージェントは、終了コードにかかわらず stdout を返します。

**デバッグ：**

```bash
# Test the command manually with the same arguments the service uses
/usr/local/bin/openclaw --channel signal --target "+1234567890" --message "test"
```

## 診断チェックリスト

1. **サービスのヘルスを確認：**
   ```bash
   curl http://localhost:9090/health
   # Should return: ok
   ```

2. **ロードされたエージェントを確認：**
   起動ログの `Loaded N agent(s)` を確認します。

3. **デバッグログを有効化：**
   ```bash
   RUST_LOG=sylvode_webhook=debug ./sylvode-webhook config.toml
   ```

4. **署名を手動で確認：**
   ```bash
   printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"
   ```

5. **未署名リクエストでテスト（開発環境のみ）：**
   ```toml
   [security]
   allow_unsigned = true
   ```

6. **セーフモードの状態を確認：**
   ```bash
   # If on, tunnel/cli/callback are force-disabled
   echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
   ```

7. **stderr の非推奨通知を確認：** `warning: the ... is deprecated` で始まる行には、使用中のレガシー名とその置き換え先が示されています。

## ログメッセージリファレンス

ログ行は `<timestamp>  <LEVEL> sylvode_webhook::<module>: <message>` の形式で stdout に出力されます。

| ログレベル | メッセージ | 意味 |
|-----------|---------|---------|
| INFO | `Loaded N agent(s)` | 設定が正常にロードされた |
| INFO | `tunnel subsystem disabled (feature flag or safe mode)` | トンネルは起動していない |
| INFO | `sylvode-webhook listening on ...` | リッスンアドレスでサーバーが起動中 |
| INFO | `Received webhook event: ...` | 署名付きリクエストを解析した |
| INFO | `Dispatching to agent: <name> (<type>)` | エージェントを選択し、ディスパッチ中 |
| INFO | `CLI agent spawned` / `CLI agent completed` | CLI 実行の開始 / 成功 |
| INFO | `tunnel connected: ...` | WSS トンネルが確立された |
| INFO | `received SIGTERM, shutting down` / `sylvode-webhook stopped` | 正常なシャットダウン |
| DEBUG | `Webhook event dropped: is_bot_task=false` | イベントがボットタスクではなかった |
| WARN | `Invalid webhook signature` | 署名がない、または一致しない |
| WARN | `Refused webhook signature headers: ...` | 署名ヘッダー同士が食い違っている、または不正な形式 |
| WARN | `No agent for bot task` | 一致するエージェントが見つからない |
| WARN | `start callback failed: ...` / `final callback failed: ...` | コールバックが受け付けられなかった |
| WARN | `tunnel enabled but ... is missing` | トンネル設定が不完全で、トンネルは起動していない |
| WARN | `tunnel connect failed: ...` | WebSocket 接続エラー |
| WARN | `tunnel disconnected, reconnecting in Ns` | トンネル接続が切断された |
| WARN | `tunnel using insecure ws:// transport; prefer wss:// in production` | TLS を使用していない |
| WARN | `tunnel signature verify failed for msg_id=...` | 受信エンベロープが拒否された |
| ERROR | `failed to load config from ...` | 設定がない、または無効 |
| ERROR | `failed to bind ...` | リッスンアドレスが使用できない |
| ERROR | `CLI agent failed` | CLI 実行が失敗した、またはタイムアウトした |
| ERROR | `tunnel url must start with ws:// or wss://: ...` | トンネル URL が無効 |
| ERROR | `openclaw failed: ...` | OpenClaw コマンドがゼロ以外で終了した |
