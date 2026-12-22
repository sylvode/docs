# Agententypen

Agenten sind die Verteilungseinheiten von Sylvode Webhook. Jeder Agent legt fest, wie eine Bot-Aufgabe behandelt wird. Sie können in einer Bereitstellung mehrere Agenten konfigurieren; jede Bot-Aufgabe wird an genau einen von ihnen weitergeleitet, ausgewählt anhand des `bot_context` (oder des KI-Aufgaben-Umschlags des Workers) im Payload und der optionalen Routing-Einschränkungen der Agenten.

## Überblick

| Typ | Anwendungsfall | Feature-Flag erforderlich |
|------|----------|----------------------|
| `openclaw` | Benachrichtigungen über die OpenClaw-CLI senden (zum Beispiel Signal oder Telegram) | Nein |
| `sylvode` | Nachrichten über einen Sylvode-Signal-API-Daemon oder die CLI senden | Nein |
| `webhook` | Ereignisse an einen HTTP-Endpunkt weiterleiten | Nein |
| `custom` | Einen Befehl mit der gerenderten Nachricht als letztem Argument ausführen | Nein |
| `cli` | KI-Coding-Agenten ausführen (`codex`, `claude-code`, `opencode`) | Ja (`cli_enabled`) |

## Aufbau der Agentenkonfiguration

Jeder Agent hat diese gemeinsamen Felder:

```toml
[[agents]]
id = "unique-id"              # Matched exactly against the bot key
name = "Human-Readable Name"  # Matched against the bot key ignoring ASCII case; also used in logs
agent_type = "openclaw"       # One of: openclaw, sylvode, webhook, custom, cli
message_template = "..."      # Optional: message format for openclaw, sylvode and custom
```

Je nach `agent_type` geben Sie anschließend den typspezifischen Konfigurationsblock an:

- `[agents.openclaw]` für openclaw-Agenten
- `[agents.sylvode]` für sylvode-Agenten
- `[agents.webhook]` für webhook-Agenten
- `[agents.custom]` für custom-Agenten
- `[agents.cli]` für cli-Agenten

Fehlt der Block, lautet das Verteilungsergebnis `missing <type> config`. Ein unbekannter `agent_type` wird beim Start nicht abgelehnt; eine Weiterleitung an ihn liefert `unknown agent type: <type>`.

Ein Agent kann außerdem eine optionale `[agents.route]`-Tabelle haben; siehe [Routing-Einschränkungen](#route-constraints).

## Nachrichtenvorlagen {#message-templates}

`message_template` wird von den Agenten `openclaw`, `sylvode` und `custom` verwendet. Der `webhook`-Agent leitet den Payload selbst weiter und ignoriert die Vorlage; der `cli`-Agent verwendet stattdessen `prompt_template` (siehe [Executor-Referenz](executors.md#cli)).

Platzhalter werden durch Werte aus dem Payload ersetzt. Verwendet wird die erste Quelle mit einem nicht leeren Wert; die Tabelle nennt jeweils zuerst die Hauptquelle bei einer Sylvode-Webhook-Zustellung:

| Platzhalter | Quelle | Falls fehlend | Beispiel |
|-------------|--------|------------|---------|
| `{event}` | `event`, dann `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type`, `task_type` | `unknown` | `issue.updated` |
| `{title}` | `data.issue.title`, dann `payload.issue_title`, `issue_title`, `title` | `untitled` | `Fix login bug` |
| `{key}` | `data.issue.key`, dann `payload.issue_key`, `issue_key` | leer | `PROJ-42` |
| `{issue_id}` | `data.issue.id`, dann `payload.issue_id`, `issue_id` oder `reference_id`, wenn `reference_type` gleich `work_item` ist | leer | `42` |
| `{reason}` | `bot_context.trigger_reason`, dann `trigger_kind`, `payload.trigger`, `task_type` | `unknown` | `assigned` |
| `{actor}` | `actor.name` | `unknown` | `alice` |
| `{project}` | `project.name` | leer | `backend` |
| `{project_id}` | `project_id`, `payload.project_id`, `payload.envelope.project_id` (oder dessen `metadata` / `payload`), dann `project.id` | leer | `0b6c...` |
| `{workspace}` | `workspace.name` | leer | `Acme` |
| `{state}` | `data.issue.state`, dann `payload.issue_state`, `issue_state` | leer | `todo` |
| `{priority}` | `data.issue.priority`, dann `payload.issue_priority`, `issue_priority` | leer | `high` |
| `{form_id}`, `{form_key}`, `{record_id}` | `form_id` / `form_key` / `record_id` auf oberster Ebene, unter `payload`, `metadata` oder `payload.envelope` | leer | `order` |
| `{url}` | abgeleitet: `issue/` gefolgt von der Issue-ID | `issue/` | `issue/42` |

Die Sylvode-API sendet die `trigger_reason`-Werte `created`, `status_changed`, `mentioned`, `completed`, `failed` und `assigned`.

**Setzen Sie `message_template` immer.** Fehlt die Angabe, ist der eingebaute Standard im aktuellen Release der unten stehende wörtliche Text, dessen Markierungen nicht durch Payload-Werte ersetzt werden:

```
[TPL_PROJECT] TPL_EVENT: TPL_KEY TPL_TITLE
TPL_ACTOR | Trigger: TPL_REASON
```

Eine Vorlage, die dem beabsichtigten Standard entspricht, lautet:

```toml
message_template = "[{project}] {event}: {key} {title}\n{actor} | Trigger: {reason}"
```

Mit der Issue-Zustellung aus dem [Schnellstart](../getting-started/quickstart.md) wird diese Vorlage so gerendert:

```
[backend] issue.updated: PROJ-42 Fix login bug
alice | Trigger: unknown
```

## Logik der Agentenzuordnung {#agent-matching-logic}

Eine Anfrage ist eine Bot-Aufgabe, wenn entweder:

- `bot_context.is_bot_task` gleich `true` ist und `bot_context` einen nicht leeren `bot_name` oder `bot_id` hat -- der **Bot-Schlüssel** ist `bot_name` oder `bot_id`, wenn kein Name vorhanden ist; oder
- der Payload ein KI-Aufgaben-Umschlag des Workers mit nicht leerem `task_id` und `ai_participant_id` ist -- der Bot-Schlüssel (und die Bot-ID) ist `ai_participant_id`, und der Agententyp stammt aus `agent_type`, `ai_participant_agent_type`, `payload.bot_agent_type` oder `payload.agent_type`.

Alles andere wird mit `{"status":"ignored","reason":"not_bot_task"}` beantwortet.

Der Dienst wählt dann in Konfigurationsreihenfolge den ersten Agenten, der in dieser Abfolge passt:

1. **Nach Identität** -- `id` entspricht exakt dem Bot-Schlüssel, oder `name` entspricht ihm ohne Beachtung der ASCII-Groß-/Kleinschreibung
2. **Nach Typ** -- `agent_type` entspricht exakt dem Bot-Agententyp (`bot_context.bot_agent_type`)
3. **Nach Route** -- der Agent hat eine `[agents.route]`-Tabelle

In jedem Schritt kommt ein Agent mit einer `[agents.route]`-Tabelle nur in Frage, wenn seine Route passt; ein Agent ohne solche Tabelle wird durch das Routing nie ausgeschlossen. Passt nichts, lautet die Antwort:

```json
{"bot_key":"Unknown Bot","route":{"agent_type":"cli","bot_id":null,"bot_key":"Unknown Bot","bot_name":"Unknown Bot","event":"issue.assigned","form_key":null,"project_type":null,"trigger_kind":null},"status":"no_agent"}
```

Bei einer Zustellung von der Sylvode-API ist der Bot-Schlüssel der Name des Bot-Benutzers und der Bot-Agententyp der Agententyp dieses Benutzers (`custom`, wenn keiner gesetzt ist). Die einfachste Einrichtung ist daher ein Agent, dessen `name` dem Namen des Bot-Benutzers entspricht.

## Routing-Einschränkungen {#route-constraints}

`[agents.route]` schränkt ein, wann ein Agent ausgewählt werden darf. Jede Liste ist optional; eine leere oder weggelassene Liste bedeutet keine Einschränkung in dieser Dimension. Eine nicht leere Liste passt, wenn der aus dem Payload gelesene Wert vorhanden ist und einem der Einträge entspricht, ohne Beachtung der ASCII-Groß-/Kleinschreibung und umgebender Leerzeichen.

| Schlüssel | Passt auf |
|-----|---------|
| `bot_names` | Den Bot-Namen (oder den Bot-Schlüssel, wenn kein Name vorhanden ist) |
| `bot_ids` | Die Bot-ID (oder den Bot-Schlüssel, wenn keine ID vorhanden ist) |
| `bot_agent_types` | `bot_context.bot_agent_type` (oder den Agententyp des Umschlags) |
| `project_types` | `bot_context.project_type`, dann `project_type` / `type_key` auf oberster Ebene, unter `payload` oder `payload.envelope`, unter `project` oder unter `data.project` |
| `trigger_kinds` | `bot_context.trigger_kind`, dann `bot_context.trigger_reason`, dann `trigger_kind`, `payload.trigger_kind`, `payload.trigger`, `task_type` |
| `events` | `event`, dann `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type` |
| `form_keys` | `form_key` auf oberster Ebene, unter `payload`, `metadata` oder `payload.envelope`, oder den Teil nach `form.` in `payload.envelope.aggregate.type` |

`bot_names` und `bot_ids` wirken zusammen: Ist einer der beiden gesetzt, passt der Agent, wenn der Name in `bot_names` **oder** die ID in `bot_ids` enthalten ist. Alle anderen Dimensionen müssen gleichzeitig passen.

Bei einer Sylvode-Webhook-Zustellung passt `trigger_kinds` auf die oben aufgeführten `trigger_reason`-Werte und `events` auf den abonnierten Ereignisnamen. Das `project`-Objekt der Zustellung enthält nur `id`, `name` und `key`, daher passen `project_types` und `form_keys` nur auf Payloads, die diese Felder mitbringen.

Das `route`-Objekt in jeder `dispatched`- und `no_agent`-Antwort zeigt die gelesenen Werte, was beim Formulieren von Einschränkungen hilft.

## Beispiel mit mehreren Agenten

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

In dieser Einrichtung leitet Sylvode eine Aufgabe über den adressierten Bot-Benutzer an einen Agenten: Der Name des Bot-Benutzers wählt den Agenten nach Identität aus, Agententyp des Bot-Benutzers und Auslöser wählen ihn nach Typ oder Route aus.

## Nächste Schritte

- [Executor-Referenz](executors.md) -- ausführliche Dokumentation zu jedem Executor-Typ
- [Konfigurationsreferenz](../configuration/index.md) -- vollständiges TOML-Schema
