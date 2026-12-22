# Konfigurationsreferenz

Sylvode Webhook verwendet eine einzige TOML-Konfigurationsdatei. Standardmäßig liest es `config.toml` im aktuellen Arbeitsverzeichnis; einen anderen Pfad übergeben Sie als einziges Kommandozeilenargument. Die Datei wird einmal beim Start gelesen; starten Sie den Dienst nach Änderungen daher neu.

## Vollständiges Schema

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

## Abschnittsreferenz

### `[server]`

| Feld | Typ | Erforderlich | Standard | Beschreibung |
|-------|------|----------|---------|-------------|
| `listen` | String | Ja | -- | TCP-Bind-Adresse im Format `host:port` |

### `[security]`

Der Abschnitt selbst ist erforderlich, auch wenn beide Felder ihre Standardwerte behalten.

| Feld | Typ | Erforderlich | Standard | Beschreibung |
|-------|------|----------|---------|-------------|
| `webhook_secrets` | String-Array | Nein | `[]` | Gültige HMAC-SHA256-Geheimnisse für die Prüfung eingehender Anfragen. Sie werden der Reihe nach versucht, bis eines passt; während einer Schlüsselrotation lassen sich also mehrere konfigurieren. |
| `allow_unsigned` | Boolean | Nein | `false` | Bei `true` werden Signatur-Header überhaupt nicht gelesen und jede Anfrage wird akzeptiert. **Nur für die Entwicklung.** |

**Signaturprüfung.** Die Signatur ist ein HMAC-SHA256 des unveränderten Anfrage-Bodys, gesendet als `sha256=<hex>` (das Präfix `sha256=` ist optional). Sie wird in jedem dieser Header akzeptiert:

| Header | Status |
|--------|--------|
| `X-Sylvode-Signature` | Kanonisch |
| `X-Webhook-Signature` | Kanonisch; der Header, den die Sylvode-API sendet |
| `X-OpenPR-Signature` | Alt; akzeptiert mit Veraltungsmeldung auf stderr, nicht vor v2.0 entfernt |

Es gibt keine Rangfolge zwischen ihnen: Jeder vorhandene Signatur-Header wird gelesen, und alle Werte müssen nach Entfernen des Präfixes `sha256=` identisch sein. Weichen sie voneinander ab (oder wird ein Header mit unterschiedlichen Werten wiederholt) oder ist ein Wert kein sichtbares ASCII, wird die Anfrage mit `401` abgelehnt, selbst wenn einer der Werte gültig ist. Eine Anfrage ohne Signatur-Header wird mit `401` abgelehnt, sofern nicht `allow_unsigned = true` gilt.

### `[features]`

Alle Feature-Flags sind standardmäßig `false`; die riskanteren Pfade müssen also ausdrücklich aktiviert werden.

| Feld | Typ | Standard | Beschreibung |
|-------|------|---------|-------------|
| `tunnel_enabled` | Boolean | `false` | Aktiviert das WSS-Tunnel-Subsystem (benötigt außerdem `[tunnel] enabled = true`) |
| `cli_enabled` | Boolean | `false` | Aktiviert den Agententyp `cli`; andernfalls liefert er `cli disabled by feature flag or safe mode` |
| `callback_enabled` | Boolean | `false` | Aktiviert die Start- und Ergebnis-Callbacks von `cli`-Agenten |

Die übrigen Agententypen (`openclaw`, `sylvode`, `webhook`, `custom`) sind durch kein Flag eingeschränkt.

### `[runtime]`

| Feld | Typ | Standard | Beschreibung |
|-------|------|---------|-------------|
| `cli_max_concurrency` | Integer | `1` | Höchstzahl der `cli`-Aufgaben, die der Tunnel gleichzeitig ausführt (mindestens 1 wird verwendet). Aufgaben, die über `POST /webhook` eintreffen, werden dadurch nicht begrenzt. |
| `http_timeout_secs` | Integer | `15` | Timeout für ausgehende HTTP-Anfragen (Webhook-Weiterleitung, Signal-API, Callbacks). Subprozesse von `openclaw`-, `sylvode`- und `custom`-Agenten laufen nach diesem Wert oder nach 60 Sekunden in einen Timeout, je nachdem, welcher größer ist. |
| `tunnel_reconnect_backoff_max_secs` | Integer | `60` | Obergrenze des Backoffs für Tunnel-Neuverbindungen (nie unter `reconnect_secs`) |

### `[tunnel]`

Eine ausführliche Dokumentation finden Sie unter [WSS-Tunnel](../tunnel/index.md).

### `[[agents]]`

Eine ausführliche Dokumentation finden Sie unter [Agententypen](../agents/index.md) und [Executor-Referenz](../agents/executors.md).

## Umgebungsvariablen

| Variable | Beschreibung |
|----------|-------------|
| `SYLVODE_WEBHOOK_SAFE_MODE` | `1`, `true`, `yes` oder `on` (beliebige Schreibweise) schaltet Tunnel-, CLI- und Callback-Pfade unabhängig von der Konfiguration ab. Jeder andere Wert lässt den Safe Mode ausgeschaltet. |
| `OPENPR_WEBHOOK_SAFE_MODE` | Alter Name von `SYLVODE_WEBHOOK_SAFE_MODE`; wird weiterhin gelesen, mit Veraltungsmeldung auf stderr. Sind beide gesetzt und widersprechen sich, verweigert der Dienst den Start. |
| `RUST_LOG` | Log-Filter. Das Target dieses Dienstes ist `sylvode_webhook`; Standard ist `sylvode_webhook=info`. Beispiele: `sylvode_webhook=debug`, `sylvode_webhook=trace`. Direktiven für das alte Target `openpr_webhook` werden mit Veraltungsmeldung in `sylvode_webhook` umgeschrieben. |

Logs gehen nach stdout; Veraltungsmeldungen gehen nach stderr, jede höchstens einmal pro Prozess.

### Agentenspezifische Umgebungsvariablen

CLI-Agenten können ihrem Executor-Subprozess über `[agents.cli.env_vars]` zusätzliche Umgebungsvariablen mitgeben, zum Beispiel einen Proxy:

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```

Der Sylvode-MCP-Server liest keine Umgebungsvariablen; seine API-URL, sein Bot-Token und sein Arbeitsbereich stammen aus seiner eigenen Konfigurationsdatei. Siehe [MCP-Einrichtung](../agents/executors.md#mcp-closed-loop-automation). Beachten Sie, dass eine nicht leere `env_vars`-Tabelle außerdem die Standard-MCP-Anweisungen im Prompt einschaltet.

## Safe Mode

`SYLVODE_WEBHOOK_SAFE_MODE=1` deaktiviert:

- die Ausführung von CLI-Agenten (`cli_enabled` gilt als `false`)
- das Senden von Callbacks (`callback_enabled` gilt als `false`)
- den WSS-Tunnel (`tunnel_enabled` gilt als `false`)

Die übrigen Agententypen (`openclaw`, `sylvode`, `webhook`, `custom`) funktionieren weiter. So lässt sich der Dienst auf reines Webhook-Verhalten beschränken, ohne die Konfigurationsdatei zu bearbeiten.

```bash
SYLVODE_WEBHOOK_SAFE_MODE=1 ./sylvode-webhook config.toml
```

Sind beide Variablen mit unterschiedlicher Bedeutung gesetzt, schlägt der Start fehl mit:

```
ERROR sylvode_webhook::app: SYLVODE_WEBHOOK_SAFE_MODE="1" and the legacy OPENPR_WEBHOOK_SAFE_MODE="0" disagree; set only SYLVODE_WEBHOOK_SAFE_MODE
```

## Minimale Konfiguration

Die kleinste gültige Konfiguration:

```toml
[server]
listen = "127.0.0.1:9090"

[security]
allow_unsigned = true
```

Damit startet der Dienst ohne Agenten und ohne Signaturprüfung, sodass jede Bot-Aufgabe mit `no_agent` beantwortet wird. Nur für die Entwicklung sinnvoll.

## Checkliste für die Produktion

- [ ] Mindestens einen Eintrag in `webhook_secrets` setzen
- [ ] `allow_unsigned = false` beibehalten
- [ ] Mindestens einen Agenten konfigurieren und `message_template` / `prompt_template` ausdrücklich setzen
- [ ] Bei Verwendung von CLI-Agenten: `cli_enabled = true` setzen und die Executor-Whitelist prüfen
- [ ] Bei Verwendung des Tunnels: `wss://` (nicht `ws://`) verwenden und `hmac_secret` setzen
- [ ] `RUST_LOG=sylvode_webhook=info` beibehalten (`debug`/`trace` sind sehr ausführlich)
- [ ] Erwägen Sie, mit `SYLVODE_WEBHOOK_SAFE_MODE=1` zu starten, um zuerst die Nicht-CLI-Pfade zu prüfen
