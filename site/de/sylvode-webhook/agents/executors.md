# Executor-Referenz

Diese Seite beschreibt alle 5 Executor-Typen ausführlich, einschließlich ihrer Konfigurationsfelder, ihres Verhaltens und von Beispielen.

Kein Executor läuft über eine Shell: Jeder Befehl wird direkt mit seinen Argumenten gestartet. `command` muss daher genau eine ausführbare Datei benennen (einen Pfad oder einen Namen, der im `PATH` des Dienstes gefunden wird) und kann weder zusätzliche Argumente noch Shell-Syntax enthalten.

## openclaw

Sendet Benachrichtigungen über Messaging-Plattformen (zum Beispiel Signal oder Telegram) mithilfe der OpenClaw-CLI.

**Funktionsweise:** Führt `{command} --channel {channel} --target {target} --message {message}` aus, wobei `{message}` die gerenderte [`message_template`](index.md#message-templates) ist. Der Subprozess läuft nach `runtime.http_timeout_secs` oder 60 Sekunden in einen Timeout, je nachdem, welcher Wert größer ist.

**Konfiguration:**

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

**Felder:**

| Feld | Erforderlich | Beschreibung |
|-------|----------|-------------|
| `command` | Ja | Die ausführbare OpenClaw-Datei |
| `channel` | Ja | Wert von `--channel`, unverändert durchgereicht |
| `target` | Ja | Wert von `--target` (Telefonnummer, Gruppen-ID usw.) |

**Ergebnis:** `ok: <stdout>` bei Exit-Code 0, `error: <stderr>` bei einem Exit-Code ungleich null, `exec_error: <reason>`, wenn der Prozess nicht gestartet werden konnte oder in einen Timeout lief.

---

## sylvode

Sendet Nachrichten über die Messaging-Infrastruktur von Sylvode. Unterstützt zwei Modi: HTTP-API (Signal-Daemon) oder CLI-Befehl. Ist `signal_api` gesetzt, wird es verwendet und `command` ignoriert.

**Modus 1: Signal-API**

Sendet einen JSON-POST an die HTTP-API eines Signal-Daemons:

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

Die an die Signal-API gesendete HTTP-Anfrage (Timeout `runtime.http_timeout_secs`):

```
POST {signal_api}/api/v1/send/{account}
Content-Type: application/json

{
  "recipients": ["{target}"],
  "message": "..."
}
```

Ein abschließender `/` an `signal_api` wird entfernt; fehlt `account`, bleibt dieses Pfadsegment leer.

**Modus 2: CLI-Befehl**

Wird verwendet, wenn `signal_api` nicht gesetzt ist. Führt `{command} --channel {channel} --target {target} --message {message}` aus, mit derselben Timeout-Regel wie `openclaw`:

```toml
[agents.sylvode]
command = "/usr/local/bin/sylvode-send"
channel = "signal"
target = "+0987654321"
```

**Felder:**

| Feld | Erforderlich | Beschreibung |
|-------|----------|-------------|
| `signal_api` | Nein | Basis-URL der HTTP-API des Signal-Daemons |
| `account` | Nein | Absenderkonto (zusammen mit `signal_api` verwendet) |
| `target` | Ja | Telefonnummer oder UUID des Empfängers |
| `channel` | Nein | Wert von `--channel` im CLI-Modus (Standard: `signal`) |
| `command` | Nein | Ausführbare Datei, die verwendet wird, wenn `signal_api` nicht gesetzt ist |

Ist weder `signal_api` noch `command` gesetzt, lautet das Verteilungsergebnis `sylvode config needs either signal_api or command`.

**Ergebnis:** `ok` bei Erfolg; `error: <status> <body>` bei einer API-Antwort außerhalb von 2xx, `error: <reason>` bei einer fehlgeschlagenen Anfrage oder einem Exit-Code ungleich null; `exec_error: <reason>`, wenn der Befehl nicht gestartet werden konnte oder in einen Timeout lief.

---

## webhook

Leitet den Webhook-Payload an einen HTTP-Endpunkt weiter. Nützlich, um einen weiteren Webhook-Empfänger oder eine eigene API anzuschließen.

**Funktionsweise:** Sendet einen JSON-`POST` mit dem geparsten Payload als Body an die konfigurierte URL (Timeout `runtime.http_timeout_secs`). Der Body wird neu serialisiert; er enthält also dasselbe JSON, aber nicht unbedingt dieselben Bytes wie die eingegangene Zustellung (Objektschlüssel erscheinen in alphabetischer Reihenfolge). `message_template` wird nicht verwendet. Anfragen werden nicht wiederholt.

```toml
[[agents]]
id = "hook-forward"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-signing-secret"  # Optional: sign outbound requests
```

**Felder:**

| Feld | Erforderlich | Beschreibung |
|-------|----------|-------------|
| `url` | Ja | Ziel-URL |
| `secret` | Nein | HMAC-SHA256-Geheimnis für die ausgehende Signatur |

Ist `secret` gesetzt, trägt die Anfrage `X-Webhook-Signature: sha256=<hex>`, ein HMAC-SHA256 über exakt den gesendeten Body, sodass der Empfänger sie prüfen kann.

**Ergebnis:** `webhook: <status>` mit dem HTTP-Status des Ziels, zum Beispiel `webhook: 200 OK` (jeder Status, auch `4xx` und `5xx`, wird so gemeldet), oder `webhook_error: <reason>`, wenn die Anfrage nicht gesendet werden konnte.

---

## custom

Führt einen Befehl mit der gerenderten Nachricht als letztem Argument aus. Nützlich für eigene Integrationen, Logging oder das Auslösen externer Skripte.

**Funktionsweise:** Führt `{command} {args...} {message}` aus, wobei `{message}` die gerenderte [`message_template`](index.md#message-templates) ist, übergeben als ein einziges Argument ohne Shell-Quoting oder Escaping. Einträge in `args` werden wörtlich übergeben; Platzhalter darin werden nicht ersetzt. Die Timeout-Regel ist dieselbe wie bei `openclaw`.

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

**Felder:**

| Feld | Erforderlich | Beschreibung |
|-------|----------|-------------|
| `command` | Ja | Die auszuführende Datei |
| `args` | Nein | Argumente, die vor die Nachricht gesetzt werden |

**Ergebnis:** die stdout-Ausgabe des Befehls, unabhängig vom Exit-Code; `custom_error: <reason>`, wenn er nicht gestartet werden konnte oder in einen Timeout lief.

**Sicherheitshinweis:** Der Befehl läuft mit den Rechten des Dienstes und erhält Text aus dem Payload als Argument. Stellen Sie sicher, dass die ausführbare Datei vertrauenswürdig ist und diese Eingabe sicher verarbeitet.

---

## cli {#cli}

Setzt einen KI-Coding-Agenten auf das Issue an. Dies ist der leistungsfähigste Executor-Typ, gedacht für automatisierte Codeänderungen und das Lösen von Issues.

**Voraussetzung:** `features.cli_enabled = true`. Gesperrt, wenn `SYLVODE_WEBHOOK_SAFE_MODE` eingeschaltet ist; das Ergebnis lautet dann `cli disabled by feature flag or safe mode`.

**Unterstützte Executors (Whitelist):**

| Executor | Binary | Befehl |
|----------|--------|---------|
| `codex` | `codex` | `codex exec --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check <prompt>` |
| `claude-code` | `claude` | `claude -p <prompt> --permission-mode bypassPermissions [--mcp-config <mcp_config_path>]` |
| `opencode` | `opencode` | `opencode run <prompt>` |

Jeder andere Executor wird mit `executor not allowed: <name>` abgelehnt. Der Prompt wird als ein einziges Argument übergeben. Der Prozess läuft mit geschlossenem stdin in `workdir` (oder im Arbeitsverzeichnis des Dienstes), wobei `env_vars` hinzugefügt und `CLAUDECODE` / `CLAUDE_CODE_ENTRYPOINT` aus seiner Umgebung entfernt werden. Diese Befehle umgehen die eigenen Freigabeabfragen und Sandboxes der Agenten; betreiben Sie den Dienst daher unter einem Konto, das `workdir` ändern darf.

**Ausführung:** Bei einer Zustellung an `POST /webhook` wird der Agent im Hintergrund gestartet, und die HTTP-Antwort kommt sofort mit einem Ergebnis wie diesem zurück:

```
cli agent spawned in background run_id=run-1791211547677 issue_id=42 executor=codex
```

Der Lauf endet als `success` (Exit-Code 0), `failed` (Exit-Code ungleich null oder der Prozess konnte nicht gestartet werden) oder `timeout` (läuft nach `timeout_secs` noch; der Prozess wird beendet). Das Ergebnis wird als `CLI agent completed` oder `CLI agent failed` protokolliert und, sofern aktiviert, über den Callback gemeldet. `runtime.cli_max_concurrency` begrenzt nur Aufgaben, die über den [Tunnel](../tunnel/index.md) eintreffen.

**Konfiguration:**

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

**Felder:**

| Feld | Erforderlich | Standard | Beschreibung |
|-------|----------|---------|-------------|
| `executor` | Ja | -- | `codex`, `claude-code` oder `opencode` |
| `workdir` | Nein | Arbeitsverzeichnis des Dienstes | Arbeitsverzeichnis des Prozesses |
| `timeout_secs` | Nein | `900` | Prozess-Timeout in Sekunden |
| `max_output_chars` | Nein | `12000` | Vom Ende von stdout und stderr jeweils behaltene Zeichen |
| `prompt_template` | Nein | siehe unten | An das CLI-Tool übergebener Prompt |
| `update_state_on_start` | Nein | -- | Issue-Zustand, der mit dem Start-Callback gesendet wird |
| `update_state_on_success` | Nein | -- | Issue-Zustand, der mit einem Erfolgs-Callback gesendet wird |
| `update_state_on_fail` | Nein | -- | Issue-Zustand, der mit einem Fehler- oder Timeout-Callback gesendet wird |
| `callback` | Nein | `mcp` | Callback-Modus (`mcp` oder `api`) |
| `callback_url` | Nein | -- | Callback-URL; ohne sie wird kein Callback gesendet |
| `callback_token` | Nein | -- | Bearer-Token für den Callback |
| `skip_callback_state` | Nein | `false` | Mit Callbacks nie einen Zustand senden (die KI verwaltet den Zustand über MCP) |
| `mcp_instructions` | Nein | eingebaut | An den Prompt angehängte MCP-Anweisungen |
| `mcp_config_path` | Nein | -- | MCP-Konfigurationsdatei, die per `--mcp-config` an `claude-code` übergeben wird |
| `env_vars` | Nein | `{}` | Zusätzliche Umgebungsvariablen für den Executor-Subprozess |

**Platzhalter der Prompt-Vorlage:**

| Platzhalter | Quelle | Falls fehlend |
|-------------|--------|------------|
| `{issue_id}` | `data.issue.id`, dann `payload.issue_id`, `issue_id` oder `reference_id`, wenn `reference_type` gleich `work_item` ist | `unknown` |
| `{title}` | `data.issue.title`, dann `payload.issue_title`, `issue_title`, `title` | `untitled` |
| `{reason}` | `bot_context.trigger_reason`, dann `trigger_kind`, `payload.trigger`, `task_type` | `unknown` |
| `{event}` | `event`, dann die übrigen unter [Nachrichtenvorlagen](index.md#message-templates) aufgeführten Ereignisquellen | `unknown` |
| `{project_id}` | `project_id`-Quellen, dann `project.id` | `<project_id>` |
| `{form_id}`, `{form_key}`, `{record_id}` | Formularfelder des Payloads | `<form_id>`, `<form_key>`, `<record_id>` |

Andere Nachrichtenplatzhalter wie `{key}` oder `{actor}` werden in Prompts nicht ersetzt. **Setzen Sie `prompt_template` immer:** Fehlt die Angabe, ist der eingebaute Standard im aktuellen Release der wörtliche Text `Fix issue ISSUE_ID: TITLE` / `Context: REASON`, dessen Markierungen nicht ersetzt werden.

**Callbacks:**

Ein Callback wird nur gesendet, wenn `features.callback_enabled = true` gilt und `callback_url` gesetzt ist; andernfalls wird er stillschweigend übersprungen. Ein fehlgeschlagener Callback wird protokolliert (`start callback failed: ...` oder `final callback failed: ...`) und beeinflusst den Lauf nicht. Anfragen verwenden `runtime.http_timeout_secs`.

Bei `callback = "mcp"` besteht jeder Callback aus einer oder mehreren JSON-RPC-2.0-Anfragen `tools/call`, die mit `Authorization: Bearer <callback_token>` an `callback_url` gesendet werden:

- **Start:** `work_items.update` mit `work_item_id` und `state` (nur wenn ein Startzustand gesetzt ist)
- **Ergebnis:** `comments.create` mit `work_item_id` und einem Ausführungsbericht als `content`, danach `work_items.update`, wenn ein Zustand anzuwenden ist

Ein aus einem echten Lauf mitgeschnittener Start-Callback:

```json
{"id":1,"jsonrpc":"2.0","method":"tools/call","params":{"arguments":{"state":"in_progress","work_item_id":"42"},"name":"work_items.update"}}
```

Der Kommentarinhalt sieht so aus:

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

Eine Antwort außerhalb von 2xx, ein JSON-RPC-`error` oder ein Tool-Ergebnis mit `isError: true` gilt als fehlgeschlagener Callback (sowohl JSON- als auch SSE-`data:`-Antwort-Bodys werden ausgewertet).

Bei `callback = "api"` sendet der Dienst ein JSON-Objekt an `callback_url`, mit `Authorization: Bearer <callback_token>` und den Headern `X-Sylvode-MCP-Surface: cli` und `X-OpenPR-MCP-Surface: cli` (der alte Header, der während der gesamten 1.x-Reihe mit demselben Wert gesendet wird). Ein echter Ergebnis-Callback:

```json
{"issue_id":"42","run_id":"run-1791211547677","executor":"codex","status":"failed","summary":"cli execution failed","exit_code":1,"duration_ms":2,"stdout_tail":"fake codex stdout\n","stderr_tail":"fake codex stderr\n","state":"todo"}
```

Ein Start-Callback hat `"status":"started"`, `"summary":"task started"`, `exit_code` `null` und leere Tails. Ein Antwort-Body der Form `{"code": <non-zero>, "message": ...}` gilt als fehlgeschlagener Callback.

**Lebenszyklus der Zustandsübergänge:**

Für eine Aufgabe, die über `POST /webhook` eintrifft:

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

Auf diesem Weg sendet ein erfolgreicher Lauf keinen Callback, daher wird `update_state_on_success` nicht angewendet; vom Agenten wird erwartet, dass er den Erfolg selbst meldet, zum Beispiel über MCP. Für eine Aufgabe, die über den [Tunnel](../tunnel/index.md) eintrifft, wird bei jedem Ergebnis ein Ergebnis-Callback gesendet, bei Erfolg mit `update_state_on_success`.

Bei `skip_callback_state = true` trägt kein Callback einen Zustand: Der Start-Callback wird nicht gesendet, ein Lauf über den Webhook-Pfad sendet überhaupt keinen Ergebnis-Callback, und ein Tunnel-Lauf sendet seinen Ergebnis-Callback weiterhin, aber ohne Zustand.

---

### Geschlossener MCP-Automatisierungskreislauf {#mcp-closed-loop-automation}

Stehen dem KI-Agenten die Sylvode-MCP-Tools zur Verfügung, kann er den vollständigen Issue-Kontext lesen, das Problem beheben und die Ergebnisse selbst zurückschreiben -- so entsteht ein geschlossener Kreislauf.

**Funktionsweise:**

1. sylvode-webhook empfängt ein Webhook-Ereignis für eine Bot-Aufgabe
2. Er baut den Prompt aus `prompt_template` und hängt MCP-Anweisungen an (Standard oder eigene)
3. Der CLI-Executor läuft mit seiner eigenen MCP-Client-Konfiguration (bei `claude-code` optional `mcp_config_path`)
4. Der KI-Agent nutzt MCP-Tools, um Issue-Details zu lesen, den Code zu ändern, Kommentare zu posten und den Zustand zu aktualisieren
5. Mit `skip_callback_state = true` setzen Callbacks nie den Issue-Zustand und konkurrieren daher nicht mit dem Agenten

**Wann Anweisungen angehängt werden:** wenn `mcp_instructions`, `mcp_config_path` oder ein nicht leeres `env_vars` konfiguriert ist. Die Standardanweisungen lauten:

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

Bei einem Formularereignis (ein Payload mit Formularschlüssel oder Formular-ID oder ein Ereignis, das mit `form.` oder `print_job.` beginnt) wird stattdessen ein formularorientierter Standard verwendet, der `forms.get`, `form_records.get` und `events.tail` nutzt, und ein Abschnitt „Universal Form Context“ wird hinzugefügt. Enthält der Payload eine Projekt-ID (eine Sylvode-Zustellung enthält immer `project.id`), wird ein Abschnitt „Project MCP Context“ hinzugefügt, der den Agenten auffordert, zuerst `context.get_project` aufzurufen.

Sie können den Standard mit `mcp_instructions` ersetzen; darin werden `{issue_id}`, `{project_id}`, `{form_id}`, `{form_key}`, `{record_id}` und `{event}` ersetzt.

**MCP-Einrichtung:**

Der Sylvode-MCP-Server liest seine API-URL, sein Bot-Token und seinen Arbeitsbereich aus dem Abschnitt `[mcp]` seiner eigenen Konfigurationsdatei (`api_url`, `bot_token`, `workspace_id`, `transport`, `bind_addr`), nicht aus Umgebungsvariablen. Richten Sie den MCP-Client des Agenten mit einem absoluten Pfad darauf aus; siehe `config/sylvode.example.toml` im [Sylvode-Repository](https://github.com/sylvode/sylvode).

Für **Codex** fügen Sie Folgendes zu `~/.codex/config.toml` hinzu:

```toml
[mcp_servers.sylvode]
type = "stdio"
command = "/path/to/mcp-server"
args = ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
```

Für **Claude Code** fügen Sie Folgendes zu `~/.claude.json` hinzu:

```json
"sylvode": {
  "type": "stdio",
  "command": "/path/to/mcp-server",
  "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
}
```

**MCP-Konfigurationspfad** (`mcp_config_path`):

Für den Executor `claude-code` lässt sich pro Agent eine nicht globale MCP-Konfiguration angeben:

```toml
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
```

Dadurch wird `--mcp-config /etc/sylvode-webhook/mcp-config.json` an den `claude`-Befehl angehängt. Bei `codex` und `opencode` schaltet es nur die MCP-Anweisungen ein.

**MCP-Callbacks:** `callback = "mcp"` benötigt den HTTP-Transport des MCP-Servers (`transport = "http"`); sein JSON-RPC-Endpunkt ist `POST /mcp/rpc` auf `bind_addr` (Standard `127.0.0.1:8090`). Jede Anfrage über diesen Transport muss das eigene Bot-Token des Aufrufers tragen; setzen Sie `callback_token` daher auf ein Bot-Token des Arbeitsbereichs (`opr_...`).

**Umgebungsvariablen** (`env_vars`):

Zusätzliche Variablen für den Executor-Subprozess, zum Beispiel ein Proxy. Sie sind kein Mittel, um den Sylvode-MCP-Server zu konfigurieren.

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```
