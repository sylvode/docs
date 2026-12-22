# エージェントタイプ

エージェントは Sylvode Webhook のディスパッチ単位です。各エージェントはボットタスクの処理方法を定義します。1 つのデプロイメントに複数のエージェントを設定でき、各ボットタスクはそのうちちょうど 1 つのエージェントにディスパッチされます。どのエージェントが選ばれるかは、ペイロード内の `bot_context`（またはワーカーの AI タスクエンベロープ）と、各エージェントに任意で設定するルート制約によって決まります。

## 概要

| タイプ | ユースケース | フィーチャーフラグが必要 |
|------|----------|----------------------|
| `openclaw` | OpenClaw CLI を使って通知を送信（例：Signal や Telegram） | いいえ |
| `sylvode` | Sylvode Signal API デーモンまたは CLI を使ってメッセージを送信 | いいえ |
| `webhook` | イベントを HTTP エンドポイントに転送 | いいえ |
| `custom` | レンダリングしたメッセージを最後の引数としてコマンドを実行 | いいえ |
| `cli` | AI コーディングエージェント（`codex`、`claude-code`、`opencode`）を実行 | はい（`cli_enabled`） |

## エージェント設定構造

すべてのエージェントは以下の共通フィールドを持ちます。

```toml
[[agents]]
id = "unique-id"              # Matched exactly against the bot key
name = "Human-Readable Name"  # Matched against the bot key ignoring ASCII case; also used in logs
agent_type = "openclaw"       # One of: openclaw, sylvode, webhook, custom, cli
message_template = "..."      # Optional: message format for openclaw, sylvode and custom
```

続いて、`agent_type` に応じたタイプ固有の設定ブロックを記述します。

- `[agents.openclaw]`：openclaw エージェント用
- `[agents.sylvode]`：sylvode エージェント用
- `[agents.webhook]`：webhook エージェント用
- `[agents.custom]`：custom エージェント用
- `[agents.cli]`：cli エージェント用

このブロックがない場合、ディスパッチ結果は `missing <type> config` になります。未知の `agent_type` は起動時には拒否されませんが、そのエージェントへのディスパッチは `unknown agent type: <type>` を返します。

エージェントには任意で `[agents.route]` テーブルを持たせることもできます。[ルート制約](#route-constraints)を参照してください。

## メッセージテンプレート {#message-templates}

`message_template` は `openclaw`、`sylvode`、`custom` エージェントで使用されます。`webhook` エージェントはペイロードそのものを転送するためこの値を無視し、`cli` エージェントは代わりに `prompt_template` を使用します（[エグゼキュータリファレンス](executors.md#cli)を参照）。

プレースホルダーはペイロードの値で置換されます。空でない値を持つ最初のソースが使われます。表では、Sylvode の Webhook 配信における主なソースを先頭に記載しています。

| プレースホルダー | ソース | 値がない場合 | 例 |
|-------------|--------|------------|---------|
| `{event}` | `event`、次に `event_type`、`payload.event`、`payload.event_type`、`payload.envelope.event_type`、`task_type` | `unknown` | `issue.updated` |
| `{title}` | `data.issue.title`、次に `payload.issue_title`、`issue_title`、`title` | `untitled` | `Fix login bug` |
| `{key}` | `data.issue.key`、次に `payload.issue_key`、`issue_key` | 空 | `PROJ-42` |
| `{issue_id}` | `data.issue.id`、次に `payload.issue_id`、`issue_id`、または `reference_type` が `work_item` の場合は `reference_id` | 空 | `42` |
| `{reason}` | `bot_context.trigger_reason`、次に `trigger_kind`、`payload.trigger`、`task_type` | `unknown` | `assigned` |
| `{actor}` | `actor.name` | `unknown` | `alice` |
| `{project}` | `project.name` | 空 | `backend` |
| `{project_id}` | `project_id`、`payload.project_id`、`payload.envelope.project_id`（またはその `metadata` / `payload`）、次に `project.id` | 空 | `0b6c...` |
| `{workspace}` | `workspace.name` | 空 | `Acme` |
| `{state}` | `data.issue.state`、次に `payload.issue_state`、`issue_state` | 空 | `todo` |
| `{priority}` | `data.issue.priority`、次に `payload.issue_priority`、`issue_priority` | 空 | `high` |
| `{form_id}`、`{form_key}`、`{record_id}` | トップレベル、`payload`、`metadata`、または `payload.envelope` 配下の `form_id` / `form_key` / `record_id` | 空 | `order` |
| `{url}` | 派生値：`issue/` の後にイシュー ID を付けたもの | `issue/` | `issue/42` |

Sylvode API が送信する `trigger_reason` の値は `created`、`status_changed`、`mentioned`、`completed`、`failed`、`assigned` です。

**`message_template` は必ず設定してください。** 省略した場合、現在のリリースの組み込みデフォルトは以下のリテラルテキストであり、そのマーカーはペイロードの値で置換されません。

```
[TPL_PROJECT] TPL_EVENT: TPL_KEY TPL_TITLE
TPL_ACTOR | Trigger: TPL_REASON
```

本来意図されたデフォルトと同等のテンプレートは次のとおりです。

```toml
message_template = "[{project}] {event}: {key} {title}\n{actor} | Trigger: {reason}"
```

[クイックスタート](../getting-started/quickstart.md)で使用するイシュー配信の場合、このテンプレートは次のようにレンダリングされます。

```
[backend] issue.updated: PROJ-42 Fix login bug
alice | Trigger: unknown
```

## エージェントマッチングロジック {#agent-matching-logic}

リクエストは、次のいずれかに該当する場合にボットタスクとして扱われます。

- `bot_context.is_bot_task` が `true` で、かつ `bot_context` に空でない `bot_name` または `bot_id` がある場合。**ボットキー**は `bot_name`、名前がない場合は `bot_id` です。
- ペイロードが、空でない `task_id` と `ai_participant_id` を持つワーカーの AI タスクエンベロープである場合。ボットキー（およびボット ID）は `ai_participant_id` で、エージェントタイプは `agent_type`、`ai_participant_agent_type`、`payload.bot_agent_type`、または `payload.agent_type` から取得されます。

それ以外のリクエストには `{"status":"ignored","reason":"not_bot_task"}` が返されます。

その後サービスは、設定順で最初に一致したエージェントを、以下の順序で選択します。

1. **ID による一致**：`id` がボットキーと完全に一致する、または `name` が ASCII の大文字小文字を区別せずに一致する
2. **タイプによる一致**：`agent_type` がボットのエージェントタイプ（`bot_context.bot_agent_type`）と完全に一致する
3. **ルートによる一致**：エージェントが `[agents.route]` テーブルを持っている

どの段階でも、`[agents.route]` テーブルを持つエージェントはそのルートが一致する場合にのみ候補になります。ルートを持たないエージェントがルーティングによって除外されることはありません。何も一致しない場合、レスポンスは次のようになります。

```json
{"bot_key":"Unknown Bot","route":{"agent_type":"cli","bot_id":null,"bot_key":"Unknown Bot","bot_name":"Unknown Bot","event":"issue.assigned","form_key":null,"project_type":null,"trigger_kind":null},"status":"no_agent"}
```

Sylvode API からの配信では、ボットキーはボットユーザーの名前、ボットのエージェントタイプはそのユーザーのエージェントタイプ（未設定の場合は `custom`）です。したがって最も簡単な構成は、`name` をボットユーザーの名前にしたエージェントを用意することです。

## ルート制約 {#route-constraints}

`[agents.route]` は、エージェントを選択できる条件を制限します。各リストは任意で、空または省略したリストはその観点での制約なしを意味します。空でないリストは、ペイロードから読み取った値が存在し、かつ ASCII の大文字小文字と前後の空白を無視していずれかのエントリと等しい場合に一致します。

| キー | 一致対象 |
|-----|---------|
| `bot_names` | ボット名（名前がない場合はボットキー） |
| `bot_ids` | ボット ID（ID がない場合はボットキー） |
| `bot_agent_types` | `bot_context.bot_agent_type`（またはエンベロープのエージェントタイプ） |
| `project_types` | `bot_context.project_type`、次にトップレベル、`payload` または `payload.envelope` 配下、`project` 配下、または `data.project` 配下の `project_type` / `type_key` |
| `trigger_kinds` | `bot_context.trigger_kind`、次に `bot_context.trigger_reason`、次に `trigger_kind`、`payload.trigger_kind`、`payload.trigger`、`task_type` |
| `events` | `event`、次に `event_type`、`payload.event`、`payload.event_type`、`payload.envelope.event_type` |
| `form_keys` | トップレベル、`payload`、`metadata` または `payload.envelope` 配下の `form_key`、または `payload.envelope.aggregate.type` の `form.` より後ろの部分 |

`bot_names` と `bot_ids` は一体として働きます。どちらかが設定されている場合、名前が `bot_names` に含まれる**か**、ID が `bot_ids` に含まれればエージェントは一致します。その他の観点はすべて同時に一致する必要があります。

Sylvode の Webhook 配信では、`trigger_kinds` は上記の `trigger_reason` の値と、`events` は購読しているイベント名と照合されます。配信の `project` オブジェクトには `id`、`name`、`key` しか含まれないため、`project_types` と `form_keys` はそれらのフィールドを持つペイロードにしか一致しません。

すべての `dispatched` および `no_agent` レスポンスに含まれる `route` オブジェクトには読み取られた値が示されるので、制約を書く際の参考になります。

## マルチエージェントの例

```toml
# Agent 1: notification through OpenClaw
[[agents]]
id = "notify-tg"
name = "Telegram Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "telegram"
target = "@my-channel"

# Agent 2: forward comment mentions of any webhook-type bot
[[agents]]
id = "notify-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"

[agents.route]
bot_agent_types = ["webhook"]
trigger_kinds = ["mentioned"]

# Agent 3: AI coding agent, selected by the bot user name "Code Agent"
# (needs cli_enabled = true under [features])
[[agents]]
id = "coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 600
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
skip_callback_state = true  # The AI updates state via MCP directly
```

この構成では、Sylvode は対象とするボットユーザーを通じてタスクをエージェントにルーティングします。ボットユーザーの名前が ID によってエージェントを選び、ボットユーザーのエージェントタイプとトリガーがタイプまたはルートによってエージェントを選びます。

## 次のステップ

- [エグゼキュータリファレンス](executors.md) -- 各エグゼキュータタイプの詳細なドキュメント
- [設定リファレンス](../configuration/index.md) -- 完全な TOML スキーマ
