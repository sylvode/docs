---
title: Werkzeuge-Ubersicht
description: PRX bietet 46+ eingebaute Werkzeuge in 12 Kategorien. Werkzeuge sind Fahigkeiten, die der Agent wahrend agentischer Schleifen aufrufen kann, um mit dem Betriebssystem, Netzwerk, Gedachtnis und externen Diensten zu interagieren.
---
# Werkzeuge-Ubersicht

Werkzeuge sind die Fahigkeiten, die ein PRX-Agent wahrend seiner Reasoning-Schleife aufrufen kann. Wenn das LLM entscheidet, dass es eine Aktion durchfuhren muss -- einen Befehl ausfuhren, eine Datei lesen, das Web durchsuchen, eine Erinnerung speichern -- ruft es ein Werkzeug namentlich mit strukturierten JSON-Argumenten auf. PRX fuhrt das Werkzeug aus, wendet Sicherheitsrichtlinien an und gibt das Ergebnis an das LLM fur den nachsten Reasoning-Schritt zuruck.

PRX wird mit **46+ eingebauten Werkzeugen** in 12 Kategorien ausgeliefert, von grundlegender Datei-Ein-/Ausgabe bis hin zu Browser-Automatisierung, Multi-Agenten-Delegation und MCP-Protokoll-Integration.

## Werkzeug-Architektur

Jedes Werkzeug implementiert den `Tool`-Trait:

```rust
#[async_trait]
pub trait Tool: Send + Sync {
    fn name(&self) -> &str;
    fn description(&self) -> &str;
    fn parameters_schema(&self) -> serde_json::Value;
    async fn execute(&self, args: serde_json::Value) -> Result<ToolResult>;
}
```

Jedes Werkzeug stellt ein JSON-Schema fur seine Parameter bereit, das als Funktionsdefinition an das LLM gesendet wird. Das LLM generiert strukturierte Aufrufe, und PRX validiert die Argumente gegen das Schema vor der Ausfuhrung.

## Werkzeug-Registry: `default_tools()` vs `all_tools()`

PRX verwendet ein zweistufiges Registry-System:

### `default_tools()` -- Minimaler Kern (3 Werkzeuge)

Der minimale Werkzeugsatz fur leichtgewichtige oder eingeschrankte Agenten. Immer verfugbar, keine zusatzliche Konfiguration erforderlich:

| Werkzeug | Beschreibung |
|----------|-------------|
| `shell` | Shell-Befehlsausfuhrung mit Sandbox-Isolation |
| `file_read` | Dateiinhalte lesen (ACL-bewusst) |
| `file_write` | Dateiinhalte schreiben |

### `all_tools()` -- Vollstandige Registry (46+ Werkzeuge)

Der komplette Werkzeugsatz, basierend auf Ihrer Konfiguration zusammengestellt. Werkzeuge werden bedingt registriert, abhangig davon, welche Funktionen aktiviert sind:

- **Immer registriert**: Kern-Werkzeuge, Gedachtnis, Cron, Planung, Git, Vision, Nodes, Pushover, Canvas, Proxy-Konfiguration, Schema
- **Bedingt registriert**: Browser (erfordert `browser.enabled`), HTTP-Anfragen (erfordert `http_request.enabled`), Web-Suche (erfordert `web_search.enabled`), Web-Fetch (erfordert `web_search.fetch_enabled` + `browser.allowed_domains`), MCP (erfordert `mcp.enabled`), Composio (erfordert API-Schlussel), Delegate/Agents-Liste (erfordert Agenten-Definitionen)

## Kategorie-Referenz

### Kern (3 Werkzeuge) -- Immer verfugbar

Die grundlegenden Werkzeuge, die sowohl in `default_tools()` als auch in `all_tools()` vorhanden sind.

| Werkzeug | Beschreibung |
|----------|-------------|
| `shell` | Shell-Befehle mit konfigurierbarer Sandbox-Isolation ausfuhren (Landlock/Firejail/Bubblewrap/Docker). 60s Timeout, 1MB Ausgabelimit, bereinigte Umgebung. |
| `file_read` | Dateiinhalte mit Pfadvalidierung lesen. Wenn Gedachtnis-ACL aktiviert ist, blockiert es den Zugriff auf Gedachtnis-Markdown-Dateien zur Durchsetzung der Zugriffskontrolle. |
| `file_write` | Inhalte in Dateien schreiben. Unterliegt Sicherheitsrichtlinien-Prufungen. |

### Gedachtnis (5 Werkzeuge)

Langzeitgedachtnis-Operationen zum Speichern, Abrufen und Verwalten des persistenten Wissens des Agenten.

| Werkzeug | Beschreibung |
|----------|-------------|
| `memory_store` | Fakten, Praferenzen oder Notizen im Langzeitgedachtnis speichern. Unterstutzt Kategorien: `core` (permanent), `daily` (Sitzung), `conversation` (Chat-Kontext) oder benutzerdefiniert. |
| `memory_forget` | Bestimmte Eintrage aus dem Langzeitgedachtnis entfernen. |
| `memory_get` | Einen bestimmten Gedachtniseintrag nach Schlussel abrufen. ACL-bewusst, wenn aktiviert. |
| `memory_recall` | Erinnerungen nach Stichwort oder semantischer Ahnlichkeit abrufen. Deaktiviert, wenn Gedachtnis-ACL aktiviert ist. |
| `memory_search` | Volltext- und Vektorsuche uber Gedachtniseintrage. ACL-bewusst, wenn aktiviert. |

### Cron / Planung (9 Werkzeuge)

Zeitbasierte Aufgabenautomatisierung und die Xin-Planungsengine.

| Werkzeug | Beschreibung |
|----------|-------------|
| `cron` | Legacy-Cron-Einstiegspunkt -- geplante Aufgaben erstellen oder verwalten. |
| `cron_add` | Einen neuen Cron-Job mit Cron-Ausdruck, Befehl und optionaler Beschreibung hinzufugen. |
| `cron_list` | Alle registrierten Cron-Jobs mit ihren Zeitplanen und Status auflisten. |
| `cron_remove` | Einen Cron-Job nach ID entfernen. |
| `cron_update` | Zeitplan, Befehl oder Einstellungen eines bestehenden Cron-Jobs aktualisieren. |
| `cron_run` | Einen Cron-Job sofort manuell auslosen. |
| `cron_runs` | Ausfuhrungsverlauf und Protokolle von Cron-Job-Laufen anzeigen. |
| `schedule` | Eine einmalige oder wiederkehrende Aufgabe mit naturlichsprachlichen Zeitausdrucken planen. |
| `xin` | Die Xin-Planungsengine -- erweiterte Aufgabenplanung mit Abhangigkeitsketten und bedingter Ausfuhrung. |

### Browser / Vision (5 Werkzeuge)

Web-Automatisierung und Bildverarbeitung. Browser-Werkzeuge erfordern `[browser] enabled = true`.

| Werkzeug | Beschreibung |
|----------|-------------|
| `browser` | Vollstandige Browser-Automatisierung mit austauschbaren Backends (agent-browser CLI, Rust-nativ, Computer-Use-Sidecar). Unterstutzt Navigation, Formularausfullung, Klicken, Screenshots und OS-Aktionen. |
| `browser_open` | Einfaches Offnen einer URL im Browser. Domain-beschrankt uber `browser.allowed_domains`. |
| `screenshot` | Screenshots des aktuellen Bildschirms oder bestimmter Fenster aufnehmen. |
| `image` | Bilder verarbeiten und transformieren (Grossenanderung, Zuschnitt, Formatkonvertierung). |
| `image_info` | Metadaten und Abmessungen aus Bilddateien extrahieren. |

### Netzwerk (4 Werkzeuge)

HTTP-Anfragen, Web-Suche, Web-Abruf und MCP-Protokoll-Integration.

| Werkzeug | Beschreibung |
|----------|-------------|
| `http_request` | HTTP-Anfragen an APIs stellen. Standardmassig verweigert: Nur `allowed_domains` sind erreichbar. Konfigurierbarer Timeout und maximale Antwortgrosse. |
| `web_search_tool` | Das Web uber DuckDuckGo (kostenlos, kein Schlussel) oder Brave Search (erfordert API-Schlussel) durchsuchen. |
| `web_fetch` | Inhalte von Webseiten abrufen und extrahieren. Erfordert `web_search.fetch_enabled` und `browser.allowed_domains`. |
| `mcp` | Model Context Protocol Client -- Verbindung zu externen MCP-Servern (Stdio- oder HTTP-Transporte) und Aufruf ihrer Werkzeuge. Unterstutzt Workspace-lokale `mcp.json`-Erkennung. |

### Messaging (2 Werkzeuge)

Nachrichten uber Kommunikationskanale senden.

| Werkzeug | Beschreibung |
|----------|-------------|
| `message_send` | Eine Nachricht (Text, Medien, Sprache) an jeden konfigurierten Kanal und Empfanger senden. Routet automatisch zum aktiven Kanal. |
| `gateway` | Low-Level-Gateway-Zugriff zum Senden roher Nachrichten uber das Axum HTTP/WebSocket-Gateway. |

### Sitzungen / Agenten (8 Werkzeuge)

Multi-Agenten-Orchestrierung: Sub-Agenten starten, Aufgaben delegieren und gleichzeitige Sitzungen verwalten.

| Werkzeug | Beschreibung |
|----------|-------------|
| `sessions_spawn` | Einen asynchronen Sub-Agenten starten, der im Hintergrund lauft. Gibt sofort eine Run-ID zuruck; das Ergebnis wird bei Abschluss automatisch bekanntgegeben. Unterstutzt `history`- und `steer`-Aktionen. |
| `sessions_send` | Eine Nachricht an eine laufende Sub-Agenten-Sitzung senden. |
| `sessions_list` | Alle aktiven Sub-Agenten-Sitzungen mit Status auflisten. |
| `sessions_history` | Das Gesprächsprotokoll eines Sub-Agenten-Laufs anzeigen. |
| `session_status` | Den Status einer bestimmten Sitzung prufen. |
| `subagents` | Den Sub-Agenten-Pool verwalten -- Sub-Agenten auflisten, stoppen oder inspizieren. |
| `agents_list` | Alle konfigurierten Delegationsagenten mit ihren Modellen und Fahigkeiten auflisten. Nur registriert, wenn Agenten in der Konfiguration definiert sind. |
| `delegate` | Eine Aufgabe an einen benannten Agenten mit eigenem Anbieter, Modell und Werkzeugsatz delegieren. Unterstutzt Fallback-Anmeldedaten und isolierte agentische Schleifen. |

### Remote-Gerate (2 Werkzeuge)

Interaktion mit Remote-Nodes und Push-Benachrichtigungen.

| Werkzeug | Beschreibung |
|----------|-------------|
| `nodes` | Remote-PRX-Nodes in einer verteilten Bereitstellung verwalten und mit ihnen kommunizieren. |
| `pushover` | Push-Benachrichtigungen uber den Pushover-Dienst senden. |

### Git (1 Werkzeug)

Versionskontroll-Operationen.

| Werkzeug | Beschreibung |
|----------|-------------|
| `git_operations` | Git-Operationen (Status, Diff, Commit, Push, Pull, Log, Branch) auf dem Workspace-Repository durchfuhren. |

### Konfiguration (2 Werkzeuge)

Laufzeit-Konfigurationsverwaltung.

| Werkzeug | Beschreibung |
|----------|-------------|
| `config_reload` | Die PRX-Konfigurationsdatei ohne Neustart des Prozesses hot-reloaden. |
| `proxy_config` | Proxy-/Netzwerk-Konfiguration zur Laufzeit anzeigen und andern. |

### Drittanbieter-Integration (1 Werkzeug)

Externe Plattform-Konnektoren.

| Werkzeug | Beschreibung |
|----------|-------------|
| `composio` | Verbindung zu 250+ Apps und Diensten uber die Composio-Plattform. Erfordert einen Composio-API-Schlussel. |

### Rendering (2 Werkzeuge)

Inhaltsgenerierung und Ausgabeformatierung.

| Werkzeug | Beschreibung |
|----------|-------------|
| `canvas` | Strukturierte Inhalte (Tabellen, Diagramme, Grafiken) fur visuelle Ausgabe rendern. |
| `tts` | Text-to-Speech -- Text in eine Sprachnachricht umwandeln und an die aktuelle Konversation senden. Handhabt MP3-Generierung, M4A-Konvertierung und Zustellung automatisch. |

### Admin (1 Werkzeug)

Internes Schema und Diagnose.

| Werkzeug | Beschreibung |
|----------|-------------|
| `schema` | JSON-Schema-Bereinigung und -Normalisierung fur anbieterubergreifende LLM-Kompatibilitat. Lost `$ref` auf, flacht Unions ab, entfernt nicht unterstutzte Schlusselworter. |

## Vollstandige Werkzeug-Matrix

| Werkzeug | Kategorie | Standard | Bedingung |
|----------|-----------|----------|-----------|
| `shell` | Kern | Ja | Immer |
| `file_read` | Kern | Ja | Immer |
| `file_write` | Kern | Ja | Immer |
| `memory_store` | Gedachtnis | -- | `all_tools()` |
| `memory_forget` | Gedachtnis | -- | `all_tools()` |
| `memory_get` | Gedachtnis | -- | `all_tools()` |
| `memory_recall` | Gedachtnis | -- | `all_tools()`, deaktiviert wenn `memory.acl_enabled = true` |
| `memory_search` | Gedachtnis | -- | `all_tools()` |
| `cron` | Cron | -- | `all_tools()` |
| `cron_add` | Cron | -- | `all_tools()` |
| `cron_list` | Cron | -- | `all_tools()` |
| `cron_remove` | Cron | -- | `all_tools()` |
| `cron_update` | Cron | -- | `all_tools()` |
| `cron_run` | Cron | -- | `all_tools()` |
| `cron_runs` | Cron | -- | `all_tools()` |
| `schedule` | Planung | -- | `all_tools()` |
| `xin` | Planung | -- | `all_tools()` |
| `browser` | Browser | -- | `browser.enabled = true` |
| `browser_open` | Browser | -- | `browser.enabled = true` |
| `screenshot` | Vision | -- | `all_tools()` |
| `image` | Vision | -- | `all_tools()` (implizit, uber ImageTool) |
| `image_info` | Vision | -- | `all_tools()` |
| `http_request` | Netzwerk | -- | `http_request.enabled = true` |
| `web_search_tool` | Netzwerk | -- | `web_search.enabled = true` |
| `web_fetch` | Netzwerk | -- | `web_search.fetch_enabled = true` + `browser.allowed_domains` |
| `mcp` | Netzwerk | -- | `mcp.enabled = true` + Server definiert |
| `message_send` | Messaging | -- | Kanal aktiv (auf Gateway-Ebene registriert) |
| `gateway` | Messaging | -- | `all_tools()` |
| `sessions_spawn` | Sitzungen | -- | `all_tools()` |
| `sessions_send` | Sitzungen | -- | `all_tools()` |
| `sessions_list` | Sitzungen | -- | `all_tools()` |
| `sessions_history` | Sitzungen | -- | `all_tools()` |
| `session_status` | Sitzungen | -- | `all_tools()` |
| `subagents` | Sitzungen | -- | `all_tools()` |
| `agents_list` | Agenten | -- | `[agents.*]`-Abschnitte definiert |
| `delegate` | Agenten | -- | `[agents.*]`-Abschnitte definiert |
| `nodes` | Remote | -- | `all_tools()` |
| `pushover` | Remote | -- | `all_tools()` |
| `git_operations` | Git | -- | `all_tools()` |
| `config_reload` | Konfiguration | -- | `all_tools()` |
| `proxy_config` | Konfiguration | -- | `all_tools()` |
| `composio` | Drittanbieter | -- | `composio.api_key` gesetzt |
| `canvas` | Rendering | -- | `all_tools()` |
| `tts` | Rendering | -- | Kanal aktiv (auf Gateway-Ebene registriert) |
| `schema` | Admin | -- | Intern (Schema-Normalisierungsmodul) |

## Werkzeuge aktivieren und deaktivieren

### Feature-gesteuerte Werkzeuge

Viele Werkzeuge werden uber ihre jeweiligen Konfigurationsabschnitte aktiviert. Fugen Sie diese zu Ihrer `config.toml` hinzu:

```toml
# ── Browser-Werkzeuge ──────────────────────────────────────────────
[browser]
enabled = true
allowed_domains = ["github.com", "stackoverflow.com", "*.sylvode.org"]
backend = "agent_browser"   # "agent_browser" | "rust_native" | "computer_use"

# ── HTTP-Anfrage-Werkzeug ─────────────────────────────────────────
[http_request]
enabled = true
allowed_domains = ["api.github.com", "api.openai.com"]
max_response_size = 1000000  # 1MB
timeout_secs = 30

# ── Web-Suche-Werkzeug ───────────────────────────────────────────
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo" (kostenlos) oder "brave" (erfordert API-Schlussel)
# brave_api_key = "..."
max_results = 5
timeout_secs = 10

# Auch web_fetch fur Seiteninhalt-Extraktion aktivieren:
fetch_enabled = true
fetch_max_chars = 50000

# ── Composio-Integration ──────────────────────────────────────────
[composio]
enabled = true
api_key = "your-composio-key"
entity_id = "default"
```

### Werkzeug-Richtlinien-Pipeline

Fur feingranulare Kontrolle verwenden Sie den Abschnitt `[security.tool_policy]`, um einzelne Werkzeuge oder Gruppen zu erlauben, zu verweigern oder zu uberwachen:

```toml
[security.tool_policy]
# Standard-Richtlinie: "allow", "deny" oder "supervised"
default = "allow"

# Gruppenebene-Richtlinien
[security.tool_policy.groups]
sessions = "allow"
automation = "allow"
hardware = "deny"

# Per-Werkzeug-Uberschreibungen (hochste Prioritat)
[security.tool_policy.tools]
shell = "supervised"     # Erfordert Genehmigung vor Ausfuhrung
gateway = "allow"
composio = "deny"        # Composio deaktivieren, auch wenn API-Schlussel gesetzt ist
```

Richtlinien-Auflosungsreihenfolge (hochste Prioritat zuerst):
1. Per-Werkzeug-Richtlinie (`security.tool_policy.tools.<name>`)
2. Gruppen-Richtlinie (`security.tool_policy.groups.<group>`)
3. Standard-Richtlinie (`security.tool_policy.default`)

### Werkzeug-Einschrankungen fur Delegationsagenten

Bei der Konfiguration von Delegationsagenten konnen Sie einschranken, auf welche Werkzeuge sie zugreifen konnen:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]
```

## MCP-Werkzeug-Integration

PRX implementiert den Model Context Protocol (MCP) Client, der eine Verbindung zu externen MCP-Servern herstellen und deren Werkzeuge dem Agenten zur Verfugung stellen kann.

### Konfiguration

Definieren Sie MCP-Server in der `config.toml`:

```toml
[mcp]
enabled = true

[mcp.servers.filesystem]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
transport = "stdio"

[mcp.servers.github]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
transport = "stdio"
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_..." }

[mcp.servers.remote-api]
url = "https://mcp.example.com/sse"
transport = "streamable_http"
```

### Workspace-lokale `mcp.json`

PRX erkennt auch MCP-Server aus einer Workspace-lokalen `mcp.json`-Datei, die dem gleichen Format wie VS Code und Claude Desktop folgt:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["./my-mcp-server/index.js"],
      "env": { "API_KEY": "..." }
    }
  }
}
```

Befehle in `mcp.json` sind auf eine Whitelist sicherer Launcher beschrankt: `npx`, `node`, `python`, `python3`, `uvx`, `uv`, `deno`, `bun`, `docker`, `cargo`, `go`, `ruby`, `php`, `dotnet`, `java`.

### Dynamische Werkzeug-Erkennung

MCP-Werkzeuge werden zur Laufzeit uber die `tools/list`-Protokollmethode erkannt. Die Werkzeuge jedes MCP-Servers werden mit Namensraumen versehen und dem LLM als aufrufbare Funktionen bereitgestellt. Das `mcp`-Werkzeug unterstutzt einen `refresh()`-Hook, der Werkzeuge vor jedem Agenten-Turn neu erkennt.

Gefahrliche Umgebungsvariablen (`LD_PRELOAD`, `DYLD_INSERT_LIBRARIES`, `NODE_OPTIONS`, `PYTHONPATH` usw.) werden automatisch aus MCP-Server-Prozessen entfernt.

## Sicherheit: Sandboxing und ACL

### Werkzeug-Sandboxing

Das `shell`-Werkzeug fuhrt Befehle innerhalb einer konfigurierbaren Sandbox aus. PRX unterstutzt 4 Sandbox-Backends plus ein No-Op-Fallback:

```toml
[security.sandbox]
enabled = true           # None = automatische Erkennung, true/false = explizit
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# Benutzerdefinierte Firejail-Argumente (wenn backend = "firejail")
firejail_args = ["--net=none", "--noroot"]
```

| Backend | Plattform | Isolationsgrad | Hinweise |
|---------|-----------|----------------|----------|
| Landlock | Linux (Kernel-LSM) | Dateisystem | Kernel-nativ, keine zusatzlichen Abhangigkeiten |
| Firejail | Linux | Voll (Netzwerk, Dateisystem, PID) | User-Space, weit verbreitet |
| Bubblewrap | Linux, macOS | Namespace-basiert | User-Namespaces, leichtgewichtig |
| Docker | Alle | Container | Vollstandige Container-Isolation |
| None | Alle | Nur Anwendungsschicht | Keine OS-Level-Isolation |

Der Auto-Erkennungsmodus (`backend = "auto"`) pruft verfugbare Backends in der Reihenfolge: Landlock, Firejail, Bubblewrap, Docker und fallt dann mit einer Warnung auf None zuruck.

### Shell-Umgebungsbereinigung

Das `shell`-Werkzeug ubergibt nur eine strikte Whitelist von Umgebungsvariablen an Kindprozesse: `PATH`, `HOME`, `TERM`, `LANG`, `LC_ALL`, `LC_CTYPE`, `USER`, `SHELL`, `TMPDIR`. API-Schlussel, Tokens und Geheimnisse werden nie exponiert.

### Gedachtnis-ACL

Wenn `memory.acl_enabled = true`, wird die Zugriffskontrolle bei Gedachtnisoperationen durchgesetzt:

- `file_read` blockiert den Zugriff auf Gedachtnis-Markdown-Dateien
- `memory_recall` wird vollstandig deaktiviert (aus der Werkzeug-Registry entfernt)
- `memory_get` und `memory_search` setzen per-Prinzipal-Zugriffsbeschrankungen durch

### Sicherheitsrichtlinie

Jeder Werkzeugaufruf durchlauft die `SecurityPolicy`-Schicht vor der Ausfuhrung. Die Richtlinien-Engine kann:

- Operationen basierend auf Werkzeug-Richtlinienregeln blockieren
- Supervisor-Genehmigung fur `supervised`-Werkzeuge erfordern
- Alle Werkzeugaufrufe auditieren
- Ratenlimits und Ressourcenbeschrankungen durchsetzen

```toml
[security.resources]
max_memory_mb = 512
max_cpu_percent = 80
max_open_files = 256
```

## Erweiterung: Benutzerdefinierte Werkzeuge schreiben

Um ein neues Werkzeug hinzuzufugen:

1. Erstellen Sie ein neues Modul in `src/tools/`, das den `Tool`-Trait implementiert
2. Registrieren Sie es in `all_tools_with_runtime_ext()` in `src/tools/mod.rs`
3. Fugen Sie die `pub mod`- und `pub use`-Eintrage in `mod.rs` hinzu

Beispiel:

```rust
use super::traits::{Tool, ToolResult};
use async_trait::async_trait;
use serde_json::json;

pub struct MyTool { /* ... */ }

#[async_trait]
impl Tool for MyTool {
    fn name(&self) -> &str { "my_tool" }

    fn description(&self) -> &str {
        "Does something useful."
    }

    fn parameters_schema(&self) -> serde_json::Value {
        json!({
            "type": "object",
            "properties": {
                "input": { "type": "string", "description": "The input value" }
            },
            "required": ["input"]
        })
    }

    async fn execute(&self, args: serde_json::Value) -> anyhow::Result<ToolResult> {
        let input = args["input"].as_str().unwrap_or_default();
        Ok(ToolResult {
            success: true,
            output: format!("Processed: {input}"),
            error: None,
        })
    }
}
```

Siehe `AGENTS.md` Abschnitt 7.3 fur das vollstandige Anderungs-Playbook.

---

## Shell-Ausfuhrung {#shell}

Das `shell`-Werkzeug ist eines der drei Kern-Werkzeuge in PRX, verfugbar in sowohl `default_tools()`- als auch `all_tools()`-Registries. Es bietet OS-Level-Befehlsausfuhrung innerhalb einer konfigurierbaren Sandbox und stellt sicher, dass vom Agenten initiierte Befehle unter strikter Isolation, Zeitlimits und Ausgabebeschrankungen laufen.

Wenn das LLM entscheidet, dass es einen Shell-Befehl ausfuhren muss -- ein Paket installieren, Code kompilieren, Systemzustand abfragen oder ein Skript ausfuhren -- ruft es das `shell`-Werkzeug mit dem Befehlsstring auf. PRX umschliesst die Ausfuhrung im konfigurierten Sandbox-Backend, erzwingt ein 60-Sekunden-Standard-Timeout, begrenzt die Ausgabe auf 1 MB und entfernt sensible Umgebungsvariablen, bevor der Kindprozess gestartet wird.

Das Shell-Werkzeug ist typischerweise das machtigste und am starksten eingeschrankte Werkzeug im PRX-Arsenal. Es ist das primare Ziel der Sicherheitsrichtlinien-Engine, und die meisten Bereitstellungen markieren es als `supervised`, um vor der Ausfuhrung eine menschliche Genehmigung zu erfordern.

### Konfiguration

Das Shell-Werkzeug selbst hat keinen eigenen Konfigurationsabschnitt. Sein Verhalten wird uber die Sicherheits-Sandbox und Ressourcenlimits gesteuert:

```toml
[security.sandbox]
enabled = true
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# Benutzerdefinierte Firejail-Argumente (wenn backend = "firejail")
firejail_args = ["--net=none", "--noroot"]

[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"

[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp"]
readonly_paths = ["/usr", "/lib"]

[security.resources]
max_memory_mb = 512
max_cpu_time_seconds = 60
max_subprocesses = 10
memory_monitoring = true
```

Um das Shell-Werkzeug als uberwacht zu markieren (erfordert Genehmigung pro Aufruf):

```toml
[security.tool_policy.tools]
shell = "supervised"
```

### Sandbox-Backends

PRX unterstutzt funf Sandbox-Backends. Wenn `backend = "auto"`, pruft PRX verfugbare Backends in der folgenden Prioritatsreihenfolge und wahlt das erste gefundene:

| Backend | Plattform | Isolationsgrad | Overhead | Hinweise |
|---------|-----------|----------------|----------|----------|
| **Landlock** | Linux (5.13+) | Dateisystem-LSM | Minimal | Kernel-nativ, keine zusatzlichen Abhangigkeiten. Beschrankt Dateisystempfade auf Kernel-Ebene. |
| **Firejail** | Linux | Voll (Netzwerk, Dateisystem, PID) | Niedrig | User-Space-Sandbox. Unterstutzt `--net=none` fur Netzwerk-Isolation, PID-Namespace, Seccomp-Filterung. |
| **Bubblewrap** | Linux, macOS | Namespace-basiert | Niedrig | Verwendet User-Namespaces. Konfigurierbare beschreibbare/nur-lesbare Pfadlisten. |
| **Docker** | Alle | Vollstandiger Container | Hoch | Fuhrt Befehle in einem Wegwerf-Container aus. Maximale Isolation, aber hochste Latenz. |
| **None** | Alle | Nur Anwendungsschicht | Keine | Keine OS-Level-Isolation. PRX erzwingt immer noch Timeout und Ausgabelimits, aber der Prozess hat vollen OS-Zugriff. |

#### Landlock

Landlock ist ein Linux Security Module, verfugbar ab Kernel 5.13+. Es beschrankt den Dateisystemzugriff auf Kernel-Ebene, ohne Root-Privilegien zu erfordern. PRX verwendet Landlock, um einzuschranken, auf welche Pfade der Shell-Befehl lesen und schreiben kann.

#### Firejail

Firejail bietet umfassendes Sandboxing uber Linux-Namespaces und Seccomp. Benutzerdefinierte Argumente konnen uber `firejail_args` ubergeben werden:

```toml
[security.sandbox]
backend = "firejail"
firejail_args = ["--net=none", "--noroot", "--nosound", "--no3d"]
```

#### Bubblewrap

Bubblewrap (`bwrap`) verwendet User-Namespaces, um minimale Sandbox-Umgebungen zu erstellen. Es ist leichter als Firejail und funktioniert auf einigen macOS-Konfigurationen:

```toml
[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp", "/home/user/workspace"]
readonly_paths = ["/usr", "/lib", "/bin"]
```

#### Docker

Docker bietet vollstandige Container-Isolation. Jeder Befehl lauft in einem frischen Container basierend auf dem konfigurierten Image:

```toml
[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"
```

### Verwendung

Das Shell-Werkzeug wird vom LLM wahrend agentischer Schleifen aufgerufen. In Agentenkonversationen generiert das LLM einen Werkzeugaufruf wie:

```json
{
  "name": "shell",
  "arguments": {
    "command": "ls -la /home/user/project"
  }
}
```

Von der CLI aus konnen Sie Shell-Werkzeugaufrufe in der Agentenausgabe beobachten. Der Werkzeugaufruf zeigt den ausgefuhrten Befehl und das verwendete Sandbox-Backend.

#### Ausfuhrungsfluss

1. Das LLM generiert einen `shell`-Werkzeugaufruf mit einem `command`-Argument
2. Die Sicherheitsrichtlinien-Engine pruft, ob der Aufruf erlaubt, verweigert oder Uberwachung erfordert
3. Wenn uberwacht, fordert PRX den Benutzer zur Genehmigung auf, bevor fortgefahren wird
4. Das Sandbox-Backend umschliesst den Befehl mit der entsprechenden Isolationsschicht
5. Umgebungsvariablen werden bereinigt (siehe unten)
6. Der Befehl wird mit einem 60-Sekunden-Timeout ausgefuhrt
7. stdout und stderr werden erfasst, bei Bedarf auf 1 MB gekurzt
8. Das Ergebnis wird als `ToolResult` mit Erfolgs-/Fehlerstatus an das LLM zuruckgegeben

### Parameter

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `command` | `string` | Ja | -- | Der auszufuhrende Shell-Befehl. Wird an `/bin/sh -c` (oder aquivalent) ubergeben. |

Das Werkzeug gibt ein `ToolResult` zuruck mit:

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `success` | `bool` | `true`, wenn der Befehl mit Code 0 beendet wurde |
| `output` | `string` | Kombinierte stdout und stderr, auf 1 MB gekurzt |
| `error` | `string?` | Fehlermeldung, wenn der Befehl fehlschlug oder das Timeout uberschritt |

### Umgebungsbereinigung

Das Shell-Werkzeug ubergibt nur eine strikte Whitelist von Umgebungsvariablen an Kindprozesse. Dies verhindert versehentliche Leckage von API-Schlusseln, Tokens und Geheimnissen, die in der Daemon-Umgebung vorhanden sein konnen.

**Erlaubte Umgebungsvariablen:**

| Variable | Zweck |
|----------|-------|
| `PATH` | Suchpfad fur ausfuhrbare Dateien |
| `HOME` | Benutzer-Home-Verzeichnis |
| `TERM` | Terminaltyp |
| `LANG` | Sprach-Locale |
| `LC_ALL` | Locale-Uberschreibung |
| `LC_CTYPE` | Zeichentyp-Locale |
| `USER` | Aktueller Benutzername |
| `SHELL` | Standard-Shell-Pfad |
| `TMPDIR` | Temporares Verzeichnis |

Alle anderen Variablen -- einschliesslich `API_KEY`, `AWS_SECRET_ACCESS_KEY`, `GITHUB_TOKEN`, `OPENAI_API_KEY` und alle benutzerdefinierten Variablen -- werden aus der Kindprozess-Umgebung entfernt. Dies ist eine fest codierte Sicherheitsgrenze, die nicht uber die Konfiguration uberschrieben werden kann.

### Ressourcenlimits

| Limit | Standard | Konfigurierbar | Beschreibung |
|-------|----------|---------------|-------------|
| Timeout | 60 Sekunden | `security.resources.max_cpu_time_seconds` | Maximale Wanduhrzeit pro Befehl |
| Ausgabegrosse | 1 MB | -- | Maximale kombinierte stdout + stderr |
| Speicher | 512 MB | `security.resources.max_memory_mb` | Maximaler Speicherverbrauch pro Befehl |
| Unterprozesse | 10 | `security.resources.max_subprocesses` | Maximale gestartete Kindprozesse |

Wenn ein Befehl den Timeout uberschreitet, sendet PRX SIGTERM gefolgt von SIGKILL nach einer Gnadenfrist. Das Werkzeugergebnis meldet den Timeout als Fehler.

Wenn die Ausgabe 1 MB uberschreitet, wird sie gekurzt und ein Hinweis wird angehangt, der die Kurzung anzeigt.

### Sicherheit

- **Sandbox-Isolation**: Befehle laufen innerhalb des konfigurierten Sandbox-Backends und beschranken Dateisystem-, Netzwerk- und Prozesszugriff
- **Umgebungsbereinigung**: Nur 9 Whitelist-Umgebungsvariablen werden an Kindprozesse ubergeben
- **Richtlinien-Engine**: Jeder Shell-Aufruf durchlauft die Sicherheitsrichtlinien-Engine vor der Ausfuhrung
- **Audit-Protokollierung**: Alle Shell-Befehle und ihre Ergebnisse werden im Audit-Protokoll aufgezeichnet, wenn `security.audit.enabled = true`
- **Uberwachter Modus**: Das Shell-Werkzeug kann in der Werkzeugrichtlinie als `supervised` markiert werden, was eine explizite Benutzergenehmigung vor jeder Ausfuhrung erfordert
- **Ressourcenlimits**: Harte Limits fur Timeout, Speicher, Ausgabegrosse und Unterprozessanzahl verhindern Ressourcenerschopfung

#### Bedrohungsminderung

Das Shell-Werkzeug ist der primare Vektor fur Prompt-Injection-Angriffe. Wenn ein Angreifer das Reasoning des LLM beeinflussen kann (zum Beispiel durch bosartigen Dokumenteninhalt), wurde er das Shell-Werkzeug verwenden, um Befehle auszufuhren. PRX mindert dies durch:

1. **Sandbox-Einschrankung** -- selbst wenn ein bosartiger Befehl ausgefuhrt wird, lauft er mit eingeschranktem Dateisystem- und Netzwerkzugriff
2. **Umgebungsentfernung** -- API-Schlussel und Geheimnisse sind fur den Kindprozess nicht verfugbar
3. **Uberwachungsmodus** -- ein Mensch im Loop kann jeden Befehl vor der Ausfuhrung uberprufen
4. **Audit-Trail** -- alle Befehle werden fur forensische Uberprufung protokolliert

### Verwandte Seiten

- [Sicherheits-Sandbox](/de/prx/security/#sandbox) -- detaillierte Sandbox-Backend-Dokumentation
- [Richtlinien-Engine](/de/prx/security/policy-engine) -- Werkzeug-Zugriffskontrollregeln
- [Konfigurationsreferenz](/de/prx/config/reference) -- `security.sandbox`- und `security.resources`-Felder
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- alle 46+ Werkzeuge und Registry-System

---

## Dateioperationen {#file-operations}

PRX bietet zwei grundlegende Dateioperations-Werkzeuge -- `file_read` und `file_write` -- die Teil des minimalen `default_tools()`-Satzes sind. Diese Werkzeuge sind immer verfugbar, erfordern keine zusatzliche Konfiguration und bilden die Grundlage fur die Fahigkeit des Agenten, mit dem lokalen Dateisystem zu interagieren.

Beide Werkzeuge unterliegen der Sicherheitsrichtlinien-Engine. Die Pfadvalidierung stellt sicher, dass der Agent nur auf Dateien innerhalb erlaubter Verzeichnisse zugreifen kann. Wenn Gedachtnis-ACL aktiviert ist, blockiert `file_read` zusatzlich den Zugriff auf Gedachtnis-Markdown-Dateien, um zu verhindern, dass der Agent die Zugriffskontrolle umgeht, indem er den Gedachtnisspeicher direkt liest.

Im Gegensatz zum `shell`-Werkzeug starten Dateioperationen keine externen Prozesse. Sie sind als direkte Rust-I/O-Operationen innerhalb des PRX-Prozesses implementiert, was sie schneller und einfacher zu auditieren macht als aquivalente Shell-Befehle wie `cat` oder `echo >`.

### Konfiguration

Dateioperationen haben keinen eigenen Konfigurationsabschnitt. Ihr Verhalten wird uber die Sicherheitsrichtlinien-Engine und Gedachtnis-ACL-Einstellungen gesteuert:

```toml
# Gedachtnis-ACL beeinflusst das file_read-Verhalten
[memory]
acl_enabled = false    # Wenn true, blockiert file_read den Zugriff auf Gedachtnisdateien

# Sicherheitsrichtlinie kann Dateizugriffspfade einschranken
[security.tool_policy.tools]
file_read = "allow"    # "allow" | "deny" | "supervised"
file_write = "allow"

# Pfadbasierte Richtlinienregeln
[[security.policy.rules]]
name = "allow-workspace-read"
action = "allow"
tools = ["file_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "allow-workspace-write"
action = "allow"
tools = ["file_write"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-paths"
action = "deny"
tools = ["file_read", "file_write"]
paths = ["/etc/shadow", "/root/**", "**/.ssh/**", "**/.env"]
```

### Verwendung

#### file_read

Das `file_read`-Werkzeug liest Dateiinhalte und gibt sie als String zuruck. Es ist der primare Weg, wie der Agent Dateien wahrend seiner Reasoning-Schleife inspiziert.

```json
{
  "name": "file_read",
  "arguments": {
    "path": "/home/user/project/src/main.rs"
  }
}
```

Der Agent verwendet `file_read` typischerweise um:

- Quellcode vor Modifikationen zu inspizieren
- Konfigurationsdateien zu lesen, um den Systemzustand zu verstehen
- Log-Dateien auf Fehlermeldungen zu prufen
- Dokumentation oder README-Dateien zu uberprufen

#### file_write

Das `file_write`-Werkzeug schreibt Inhalte in eine Datei, erstellt sie, wenn sie nicht existiert, oder uberschreibt ihren Inhalt, wenn sie existiert.

```json
{
  "name": "file_write",
  "arguments": {
    "path": "/home/user/project/src/config.toml",
    "content": "[server]\nport = 8080\nhost = \"0.0.0.0\"\n"
  }
}
```

Der Agent verwendet `file_write` typischerweise um:

- Neue Quell- oder Konfigurationsdateien zu erstellen
- Bestehende Dateien zu modifizieren (nach dem Lesen mit `file_read`)
- Generierte Berichte oder Zusammenfassungen zu schreiben
- Verarbeitete Daten auf die Festplatte zu speichern

### Parameter

#### file_read-Parameter

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `path` | `string` | Ja | -- | Absoluter oder relativer Pfad zur zu lesenden Datei |

**Ruckgabe:**

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `success` | `bool` | `true`, wenn die Datei erfolgreich gelesen wurde |
| `output` | `string` | Der Dateiinhalt als UTF-8-String |
| `error` | `string?` | Fehlermeldung, wenn das Lesen fehlschlug (Datei nicht gefunden, Berechtigung verweigert, ACL blockiert usw.) |

#### file_write-Parameter

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `path` | `string` | Ja | -- | Absoluter oder relativer Pfad zur zu schreibenden Datei |
| `content` | `string` | Ja | -- | Der in die Datei zu schreibende Inhalt |

**Ruckgabe:**

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `success` | `bool` | `true`, wenn die Datei erfolgreich geschrieben wurde |
| `output` | `string` | Bestatigungsnachricht (z.B. "File written: /path/to/file") |
| `error` | `string?` | Fehlermeldung, wenn das Schreiben fehlschlug (Berechtigung verweigert, Pfad blockiert usw.) |

### Pfadvalidierung

Beide Werkzeuge fuhren eine Pfadvalidierung vor der I/O-Operation durch:

1. **Pfadnormalisierung** -- relative Pfade werden gegen das aktuelle Arbeitsverzeichnis aufgelost. Symbolische Links werden aufgelost, um Pfaddurchquerung zu erkennen.
2. **Richtlinienprafung** -- der aufgeloste Pfad wird gegen die Sicherheitsrichtlinienregeln gepruft. Wenn keine Regel den Pfad explizit erlaubt und die Standardaktion `deny` ist, wird die Operation blockiert.
3. **Spezielle Pfadblockierung** -- bestimmte Pfade werden unabhangig von der Richtlinie immer blockiert:
   - `/proc/`, `/sys/` (Linux-Kernel-Schnittstellen)
   - Geratedateien in `/dev/` (ausser `/dev/null`, `/dev/urandom`)
   - Gedachtnisspeicher-Dateien, wenn `memory.acl_enabled = true`

#### Pfaddurchquerungs-Pravention

Die Werkzeuge losen symbolische Links auf und normalisieren `..`-Komponenten, bevor sie Richtlinien prufen. Dies verhindert, dass ein Angreifer symbolische Links oder relative Pfadtricks verwendet, um erlaubte Verzeichnisse zu verlassen:

```
# Diese werden alle aufgelost und gepruft:
/home/user/workspace/../../../etc/passwd  →  /etc/passwd  →  VERWEIGERT
/home/user/workspace/link-to-etc          →  /etc/        →  VERWEIGERT (wenn Symlink)
```

### Gedachtnis-ACL-Durchsetzung

Wenn `memory.acl_enabled = true` in der Konfiguration, erzwingt das `file_read`-Werkzeug zusatzliche Einschrankungen:

- **Gedachtnisdateien blockiert**: `file_read` verweigert das Lesen von Markdown-Dateien im Gedachtnisverzeichnis (typischerweise `~/.local/share/prx/memory/`). Dies verhindert, dass der Agent die Gedachtnis-Zugriffskontrolle umgeht, indem er die Rohdateien direkt liest.
- **Memory Recall deaktiviert**: Das `memory_recall`-Werkzeug wird vollstandig aus der Werkzeug-Registry entfernt, wenn ACL aktiviert ist.
- **Nur gezielter Zugriff**: Der Agent muss `memory_get` oder `memory_search` mit ordnungsgemassen ACL-Prufungen verwenden, um auf Gedachtnisinhalte zuzugreifen.

```toml
[memory]
acl_enabled = true    # Aktiviert file_read-Einschrankungen fur Gedachtnispfade
```

Diese Trennung stellt sicher, dass der Agent, selbst wenn er den physischen Speicherort der Gedachtnisdateien kennt, diese nicht ausserhalb der kontrollierten Gedachtnis-API lesen kann.

### Sicherheit

#### Richtlinien-Engine-Integration

Jeder `file_read`- und `file_write`-Aufruf durchlauft die Sicherheitsrichtlinien-Engine vor der Ausfuhrung. Die Richtlinien-Engine wertet Regeln in der Reihenfolge aus:

1. Per-Werkzeug-Richtlinie (`security.tool_policy.tools.file_read`)
2. Pfadbasierte Regeln (`security.policy.rules` mit ubereinstimmenden `paths`-Mustern)
3. Standardaktion (`security.policy.default_action`)

#### Audit-Protokollierung

Wenn Audit-Protokollierung aktiviert ist, wird jede Dateioperation aufgezeichnet mit:

- Zeitstempel
- Werkzeugname (`file_read` oder `file_write`)
- Aufgeloester Dateipfad
- Erfolgs-/Fehlerstatus
- Fehlergrund (wenn verweigert oder fehlgeschlagen)

```toml
[security.audit]
enabled = true
log_path = "audit.log"
```

#### Schutz sensibler Dateien

Die Standard-Sicherheitsrichtlinie blockiert den Zugriff auf haufige sensible Pfade:

- SSH-Schlussel (`~/.ssh/`)
- Umgebungsdateien (`.env`, `.env.local`)
- Git-Anmeldedaten (`.git-credentials`)
- Shell-Verlauf (`.bash_history`, `.zsh_history`)
- System-Passwortdateien (`/etc/shadow`)

Diese Standardeinstellungen konnen mit expliziten Erlaubnisregeln uberschrieben werden, dies wird jedoch in der Produktion dringend abgeraten.

#### Binardatei-Behandlung

Das `file_read`-Werkzeug liest Dateien als UTF-8-Strings. Binardateien erzeugen verstummelte Ausgabe oder Codierungsfehler. Der Agent sollte das `shell`-Werkzeug mit geeigneten Befehlen (z.B. `xxd`, `file`, `hexdump`) fur die Inspektion von Binardateien verwenden.

### Verwandte Seiten

- [Shell-Ausfuhrung](#shell) -- Befehlsausfuhrungs-Werkzeug (Alternative fur Binardateien)
- [Gedachtnis-Werkzeuge](#memory) -- kontrollierter Gedachtniszugriff mit ACL
- [Richtlinien-Engine](/de/prx/security/policy-engine) -- pfadbasierte Zugriffskontrollregeln
- [Konfigurationsreferenz](/de/prx/config/reference) -- Gedachtnis- und Sicherheitseinstellungen
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- alle Werkzeuge und Registry-System

---

## Git-Operationen {#git}

Das `git_operations`-Werkzeug bietet PRX-Agenten Versionskontrollfahigkeiten uber eine einheitliche Schnittstelle. Anstatt den Agenten zu zwingen, `git`-Befehle uber das Shell-Werkzeug aufzurufen (das Sandbox-Beschrankungen unterliegt), bietet `git_operations` eine strukturierte, sichere API fur die haufigsten Git-Workflows: Status prufen, Diffs anzeigen, Commits erstellen, Pushen, Pullen, Verlauf anzeigen und Branches verwalten.

Das Werkzeug arbeitet auf dem Workspace-Repository, das typischerweise das Projektverzeichnis ist, in dem der Agent arbeitet. Es ist in der `all_tools()`-Registry registriert und immer verfugbar, wenn der Agent mit dem vollstandigen Werkzeugsatz lauft.

Durch die Bereitstellung von Git als erstklassiges Werkzeug statt als Shell-Befehl kann PRX feingranulare Sicherheitsrichtlinien anwenden, Argumente validieren und strukturierte Ausgaben erzeugen, die das LLM zuverlassig parsen kann.

### Konfiguration

Das `git_operations`-Werkzeug hat keinen eigenen Konfigurationsabschnitt. Sein Verhalten wird durch den Workspace-Pfad und die Sicherheitsrichtlinie gesteuert:

```toml
# Werkzeugrichtlinie fur Git-Operationen
[security.tool_policy.tools]
git_operations = "allow"    # "allow" | "deny" | "supervised"
```

Das Workspace-Repository wird durch das aktuelle Arbeitsverzeichnis der Agenten-Sitzung bestimmt. Wenn der Agent innerhalb eines Git-Repositorys gestartet wird, wird dieses Repository verwendet. Andernfalls gibt das Werkzeug einen Fehler zuruck, der anzeigt, dass kein Repository gefunden wurde.

### Verwendung

Das `git_operations`-Werkzeug akzeptiert einen `operation`-Parameter, der die durchzufuhrende Git-Aktion angibt:

#### status

Den aktuellen Repository-Status prufen (gestagete, nicht gestagete, nicht verfolgte Dateien):

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "status"
  }
}
```

Gibt strukturierte Ausgabe zuruck mit:
- Aktuellem Branch-Namen
- Zum Commit vorgemerkten Dateien
- Geanderten aber nicht vorgemerkten Dateien
- Nicht verfolgten Dateien
- Upstream-Tracking-Status

#### diff

Anderungen im Arbeitsbaum oder zwischen Commits anzeigen:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff",
    "args": ["--staged"]
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff",
    "args": ["HEAD~3..HEAD"]
  }
}
```

#### commit

Einen Commit mit einer Nachricht erstellen:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "commit",
    "message": "fix: resolve race condition in session cleanup"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "commit",
    "message": "feat: add web search provider selection",
    "args": ["--all"]
  }
}
```

#### push

Commits zum Remote-Repository pushen:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "push"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "push",
    "args": ["origin", "feature/web-search"]
  }
}
```

#### pull

Anderungen vom Remote-Repository pullen:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "pull"
  }
}
```

#### log

Commit-Verlauf anzeigen:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "log",
    "args": ["--oneline", "-20"]
  }
}
```

#### branch

Branches auflisten, erstellen oder wechseln:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "branch"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "branch",
    "args": ["feature/new-tool"]
  }
}
```

### Parameter

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `operation` | `string` | Ja | -- | Git-Operation: `"status"`, `"diff"`, `"commit"`, `"push"`, `"pull"`, `"log"`, `"branch"` |
| `message` | `string` | Bedingt | -- | Commit-Nachricht (erforderlich fur `"commit"`-Operation) |
| `args` | `array` | Nein | `[]` | Zusatzliche Argumente, die an den Git-Befehl ubergeben werden |

**Ruckgabe:**

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `success` | `bool` | `true`, wenn die Git-Operation erfolgreich abgeschlossen wurde |
| `output` | `string` | Git-Befehlsausgabe (Statustext, Diff-Inhalt, Log-Eintrage usw.) |
| `error` | `string?` | Fehlermeldung, wenn die Operation fehlschlug |

### Haufige Workflows

#### Feature-Branch-Workflow

Ein typischer agentengesteuerter Feature-Branch-Workflow:

```
1. [git_operations] operation="branch", args=["feature/add-search"]
2. [file_write] neue Dateien schreiben
3. [git_operations] operation="status"  -- Anderungen verifizieren
4. [git_operations] operation="diff"    -- Anderungen uberprufen
5. [git_operations] operation="commit", message="feat: add search functionality", args=["--all"]
6. [git_operations] operation="push", args=["-u", "origin", "feature/add-search"]
```

#### Code-Review-Vorbereitung

Anderungen vor dem Commit inspizieren:

```
1. [git_operations] operation="status"
2. [git_operations] operation="diff", args=["--staged"]
3. [git_operations] operation="log", args=["--oneline", "-5"]
4. Agent uberpruft den Diff und schlagt Verbesserungen vor
```

#### Konfliktlosung

Merge-Konflikte prufen und losen:

```
1. [git_operations] operation="pull"
2. Bei Konflikten: [git_operations] operation="status"
3. [file_read] konfliktbehaftete Dateien lesen
4. [file_write] Konflikte losen
5. [git_operations] operation="commit", message="merge: resolve conflicts in config.toml"
```

### Sicherheit

#### Vergleich mit Shell

Die Verwendung von `git_operations` anstelle von `git` uber das `shell`-Werkzeug bietet mehrere Sicherheitsvorteile:

- **Argumentvalidierung**: Parameter werden vor der Ausfuhrung validiert, was Injektionsangriffe verhindert
- **Strukturierte Ausgabe**: Ergebnisse werden geparst und in einem vorhersehbaren Format zuruckgegeben
- **Keine Shell-Expansion**: Argumente werden direkt an Git ubergeben, ohne Shell-Interpretation
- **Feingranulare Richtlinie**: `git_operations` kann erlaubt werden, wahrend `shell` verweigert oder uberwacht wird

#### Schutz vor destruktiven Operationen

Das Werkzeug enthalt Sicherheitsvorkehrungen gegen haufige destruktive Operationen:

- **Force Push**: `--force`- und `--force-with-lease`-Argumente werden mit Warnungen protokolliert
- **Branch-Loschung**: `-D`-Operationen (erzwungene Loschung) werden im Audit-Protokoll markiert
- **Reset-Operationen**: Harte Resets werden nicht direkt uber das Werkzeug bereitgestellt

Fur maximale Sicherheit markieren Sie `git_operations` als uberwacht:

```toml
[security.tool_policy.tools]
git_operations = "supervised"
```

#### Anmeldedaten-Behandlung

Das `git_operations`-Werkzeug verwendet den Anmeldedatenspeicher des Systems (Credential-Helper, SSH-Schlussel usw.). Es exponiert oder protokolliert keine Anmeldedaten. Remote-Operationen (Push, Pull) verlassen sich auf die vorkonfigurierten Git-Anmeldedaten auf dem Host.

#### Audit-Protokollierung

Alle Git-Operationen werden im Audit-Protokoll aufgezeichnet, wenn aktiviert:

- Operationstyp (Status, Commit, Push usw.)
- Argumente
- Erfolgs-/Fehlerstatus
- Commit-SHA (fur Commit-Operationen)

### Verwandte Seiten

- [Shell-Ausfuhrung](#shell) -- Alternative fur fortgeschrittene Git-Befehle
- [Dateioperationen](#file-operations) -- Dateien im Repository lesen/schreiben
- [Sitzungen & Agenten](#sessions) -- Git-Aufgaben an spezialisierte Agenten delegieren
- [Richtlinien-Engine](/de/prx/security/policy-engine) -- Zugriffskontrolle fur Git-Operationen
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- alle Werkzeuge und Registry-System

---

## Gedachtnis-Werkzeuge {#memory}

PRX bietet funf Gedachtnis-Werkzeuge, die Agenten die Fahigkeit geben, Wissen uber Konversationen hinweg zu persistieren, relevanten Kontext abzurufen und ihren Langzeitgedachtnis-Speicher zu verwalten. Diese Werkzeuge uberbrucken die Lucke zwischen fluchtigen LLM-Kontextfenstern und persistentem Agentenwissen.

Das Gedachtnissystem unterstutzt drei eingebaute Kategorien -- `core` (permanente Fakten), `daily` (sitzungsbezogene Notizen) und `conversation` (Chat-Kontext) -- plus benutzerdefinierte Kategorien. Jedes Werkzeug ist ACL-bewusst: Wenn die Gedachtnis-Zugriffskontrolle aktiviert ist, werden Operationen basierend auf Per-Prinzipal-Zugriffsregeln eingeschrankt.

Gedachtnis-Werkzeuge sind in der `all_tools()`-Registry registriert und immer verfugbar, wenn der Agent mit dem vollstandigen Werkzeugsatz lauft. Sie funktionieren mit jedem der funf Gedachtnis-Speicher-Backends (Markdown, SQLite, PostgreSQL, Embeddings oder In-Memory).

### Konfiguration

Gedachtnis-Werkzeuge werden uber den Abschnitt `[memory]` konfiguriert:

```toml
[memory]
backend = "sqlite"              # "markdown" | "sqlite" | "postgres" | "embeddings" | "memory"
auto_save = true                # Konversationseingabe automatisch im Gedachtnis speichern
acl_enabled = false             # Zugriffskontrolllisten aktivieren
max_recall_items = 20           # Maximale Eintrage, die von Recall/Suche zuruckgegeben werden
recall_relevance_threshold = 0.3  # Minimum-Relevanzscore fur Recall

# Optional: Embedding-basierte semantische Suche
embedding_provider = "openai"
embedding_model = "text-embedding-3-small"
embedding_dimensions = 1536
vector_weight = 0.7             # Gewicht fur Vektorahnlichkeit bei hybrider Suche
keyword_weight = 0.3            # Gewicht fur BM25-Schlagwortsuche
min_relevance_score = 0.4       # Minimaler Score fur Einbindung in Ergebnisse

# Gedachtnishygiene (automatische Bereinigung)
hygiene_enabled = true
archive_after_days = 7
purge_after_days = 30
conversation_retention_days = 3
daily_retention_days = 7
```

### Werkzeug-Referenz

#### memory_store

Speichert ein Fakt, eine Praferenz, Notiz oder ein Wissenstuck im Langzeitgedachtnis.

```json
{
  "name": "memory_store",
  "arguments": {
    "key": "user_timezone",
    "value": "The user is located in UTC+8 (Asia/Shanghai)",
    "category": "core"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `key` | `string` | Ja | -- | Eindeutiger Bezeichner fur diesen Gedachtniseintrag |
| `value` | `string` | Ja | -- | Der zu speichernde Inhalt |
| `category` | `string` | Nein | `"core"` | Kategorie: `"core"`, `"daily"`, `"conversation"` oder benutzerdefiniert |

**Kategorien:**

| Kategorie | Aufbewahrung | Zweck |
|-----------|-------------|-------|
| `core` | Permanent (bis explizit vergessen) | Grundlegende Fakten, Benutzerpraferenzen, Systemkonfiguration |
| `daily` | Sitzungsbezogen, archiviert nach `archive_after_days` | Heutige Aufgaben, Kontext, Sitzungsnotizen |
| `conversation` | Kurzlebig, entfernt nach `conversation_retention_days` | Aktueller Chat-Kontext, Referenzen |
| Benutzerdefiniert | Folgt `daily`-Aufbewahrungsregeln | Benutzerdefinierte Kategorien fur domainspezifisches Wissen |

#### memory_forget

Entfernt einen bestimmten Eintrag aus dem Langzeitgedachtnis nach Schlussel.

```json
{
  "name": "memory_forget",
  "arguments": {
    "key": "user_timezone"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `key` | `string` | Ja | -- | Der Schlussel des zu entfernenden Gedachtniseintrags |

#### memory_get

Ruft einen bestimmten Gedachtniseintrag nach seinem exakten Schlussel ab. ACL-bewusst, wenn aktiviert.

```json
{
  "name": "memory_get",
  "arguments": {
    "key": "user_timezone"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `key` | `string` | Ja | -- | Der exakte Schlussel zum Nachschlagen |

Gibt den gespeicherten Wert zuruck, wenn gefunden, oder einen Fehler, wenn der Schlussel nicht existiert oder der Zugriff durch ACL verweigert wird.

#### memory_recall

Ruft Erinnerungen nach Schlagwort oder semantischer Ahnlichkeit ab. Gibt die relevantesten Eintrage zuruck, die der Abfrage entsprechen. Dieses Werkzeug wird **vollstandig deaktiviert**, wenn `memory.acl_enabled = true` -- es wird aus der Werkzeug-Registry entfernt.

```json
{
  "name": "memory_recall",
  "arguments": {
    "query": "user preferences about coding style"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `query` | `string` | Ja | -- | Die Suchanfrage (Schlagworter oder naturliche Sprache) |
| `max_results` | `integer` | Nein | `20` | Maximale Anzahl zuruckzugebender Eintrage |

#### memory_search

Volltext- und Vektorsuche uber alle Gedachtniseintrage. Im Gegensatz zu `memory_recall` bleibt dieses Werkzeug verfugbar, wenn ACL aktiviert ist, erzwingt aber Per-Prinzipal-Zugriffsbeschrankungen fur die Ergebnisse.

```json
{
  "name": "memory_search",
  "arguments": {
    "query": "project deadlines",
    "category": "daily",
    "max_results": 10
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `query` | `string` | Ja | -- | Die Suchanfrage |
| `category` | `string` | Nein | -- | Ergebnisse auf eine bestimmte Kategorie filtern |
| `max_results` | `integer` | Nein | `20` | Maximale Anzahl zuruckzugebender Eintrage |

Wenn Embedding-Suche konfiguriert ist, fuhrt `memory_search` eine hybride Suche durch, die kombiniert:

- **Vektorahnlichkeit** (gewichtet mit `vector_weight`) -- semantisches Matching uber Embeddings
- **BM25-Schlagwortsuche** (gewichtet mit `keyword_weight`) -- traditionelles Volltext-Matching

Ergebnisse unter `min_relevance_score` werden herausgefiltert.

### Verwendung

#### Typischer Gedachtnis-Workflow

Wahrend einer Konversation verwendet der Agent Gedachtnis-Werkzeuge in einem naturlichen Zyklus:

1. **Abruf beim Start**: Vor dem Antworten ruft das System relevante Erinnerungen ab, um Kontext einzufugen
2. **Speichern wahrend der Konversation**: Wenn der Benutzer wichtige Informationen teilt, speichert der Agent sie
3. **Suche auf Anfrage**: Wenn der Agent bestimmtes vergangenes Wissen benotigt, durchsucht er das Gedachtnis
4. **Vergessen auf Anfrage**: Wenn der Benutzer darum bittet, Informationen zu entfernen, vergisst der Agent sie

#### CLI-Interaktion

Der Gedachtniszustand kann von der Befehlszeile aus inspiziert werden:

```bash
# Gedachtnisstatistiken anzeigen
prx memory stats

# Alle Gedachtniseintrage in einer Kategorie auflisten
prx memory list --category core

# Gedachtnis von der CLI durchsuchen
prx memory search "project deadlines"

# Gedachtnis in eine Datei exportieren
prx memory export --format json > memories.json
```

#### Agenten-Verwendungsbeispiel

In einer Multi-Turn-Konversation:

```
Benutzer: Ich bevorzuge 4-Leerzeichen-Einruckung in meinem gesamten Code.
Agent: [ruft memory_store mit key="code_style_indent", value="User prefers 4-space indentation", category="core" auf]
       Verstanden, ich werde mir merken, dass Sie 4-Leerzeichen-Einruckung bevorzugen.

Benutzer: Was sind meine Programmierpraferenzen?
Agent: [ruft memory_search mit query="coding preferences" auf]
       Basierend auf meinen Erinnerungen bevorzugen Sie 4-Leerzeichen-Einruckung in Ihrem gesamten Code.
```

### Sicherheit

#### ACL-Durchsetzung

Wenn `memory.acl_enabled = true`, erzwingt das Gedachtnissystem Zugriffskontrolle:

| Werkzeug | ACL-Verhalten |
|----------|-------------|
| `memory_store` | Speichert Eintrage mit dem Eigentum des aktuellen Prinzipals |
| `memory_forget` | Erlaubt nur das Vergessen von Eintragen, die dem aktuellen Prinzipal gehoren |
| `memory_get` | Gibt nur Eintrage zuruck, auf die der aktuelle Prinzipal Zugriff hat |
| `memory_recall` | **Vollstandig deaktiviert** (aus der Werkzeug-Registry entfernt) |
| `memory_search` | Gibt nur Eintrage zuruck, auf die der aktuelle Prinzipal Zugriff hat |

Das `memory_recall`-Werkzeug wird unter ACL deaktiviert, weil sein breites Schlagwort-Matching Informationen uber Prinzipal-Grenzen hinweg leaken konnte. Die zielgerichteteren `memory_get`- und `memory_search`-Werkzeuge erzwingen Per-Eintrag-Zugriffsprufungen.

#### file_read-Interaktion

Wenn ACL aktiviert ist, blockiert auch das `file_read`-Werkzeug den Zugriff auf Gedachtnisspeicher-Dateien (Markdown-Dateien im Gedachtnisverzeichnis). Dies verhindert, dass der Agent ACL umgeht, indem er Roh-Gedachtnisdateien von der Festplatte liest.

#### Umgang mit sensiblen Daten

Gedachtniseintrage konnen sensible Benutzerinformationen enthalten. Beachten Sie diese Praktiken:

- Verwenden Sie die `core`-Kategorie sparsam fur wirklich permanentes Wissen
- Aktivieren Sie `hygiene_enabled`, um alte Eintrage automatisch zu entfernen
- Aktivieren Sie `acl_enabled` bei Mehr-Benutzer-Bereitstellungen
- Uberprufen Sie Gedachtnisinhalte regelmasig uber `prx memory list`
- Verwenden Sie `memory_forget`, um sensible Eintrage zu entfernen, wenn sie nicht mehr benotigt werden

#### Audit-Trail

Alle Gedachtnisoperationen werden im Audit-Protokoll aufgezeichnet, wenn `security.audit.enabled = true`, einschliesslich Werkzeugname, Schlussel, Kategorie und Erfolgs-/Fehlerstatus.

### Verwandte Seiten

- [Gedachtnissystem](/de/prx/memory/) -- Architektur und Speicher-Backends
- [Markdown-Backend](/de/prx/memory/#markdown) -- dateibasierter Gedachtnisspeicher
- [SQLite-Backend](/de/prx/memory/#sqlite) -- lokaler Datenbankspeicher
- [PostgreSQL-Backend](/de/prx/memory/#postgres) -- Remote-Datenbankspeicher
- [Embeddings](/de/prx/memory/retrieval#embeddings) -- Vektorsuche-Konfiguration
- [Gedachtnishygiene](/de/prx/memory/retrieval#hygiene) -- automatische Bereinigung und Archivierung
- [Dateioperationen](#file-operations) -- ACL-Interaktion mit file_read
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- alle Werkzeuge und Registry-System

---

## Sitzungen & Agenten {#sessions}

PRX bietet acht Werkzeuge fur Multi-Agenten-Orchestrierung, die es einem ubergeordneten Agenten ermoglichen, Kind-Agenten zu starten, Aufgaben an spezialisierte Agenten zu delegieren und gleichzeitige Sitzungen zu verwalten. Dies ist die Grundlage von PRXs paralleler Aufgabenzerlegungs-Architektur, bei der komplexe Aufgaben in Teilaufgaben zerlegt werden, die von unabhangigen Agenteninstanzen bearbeitet werden.

Die Sitzungs-Werkzeuge (`sessions_spawn`, `sessions_send`, `sessions_list`, `sessions_history`, `session_status`, `subagents`) verwalten den Lebenszyklus von Sub-Agenten-Sitzungen. Die Agenten-Delegations-Werkzeuge (`delegate`, `agents_list`) ermoglichen die Aufgabenweiterleitung an benannte Agenten mit eigenem Anbieter, Modell und Werkzeugkonfiguration.

Sitzungs-Werkzeuge sind in der `all_tools()`-Registry registriert und immer verfugbar. Die `delegate`- und `agents_list`-Werkzeuge werden bedingt nur registriert, wenn Agentendefinitionen in der Konfiguration existieren.

### Konfiguration

#### Sub-Agenten-Parallelitat

```toml
[agent.subagents]
max_concurrent = 4          # Maximale gleichzeitige Sub-Agenten
max_depth = 3               # Maximale Verschachtelungstiefe (Sub-Agenten, die Sub-Agenten starten)
max_total_spawns = 20       # Gesamtes Spawn-Budget pro Wurzelsitzung
child_timeout_secs = 300    # Timeout fur individuelle Kind-Ausfuhrung
```

#### Delegationsagenten-Definitionen

Benannte Agenten werden unter `[agents.*]`-Abschnitten definiert:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant. Find accurate, up-to-date information."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]

[agents.coder]
provider = "openai"
model = "gpt-4o"
system_prompt = "You are a code generation specialist. Write clean, well-tested code."
agentic = true
max_iterations = 15
allowed_tools = ["shell", "file_read", "file_write", "git_operations"]

[agents.reviewer]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a code reviewer. Focus on correctness, security, and style."
agentic = true
max_iterations = 5
allowed_tools = ["file_read", "shell"]
```

### Werkzeug-Referenz

#### sessions_spawn

Startet einen asynchronen Sub-Agenten, der im Hintergrund lauft. Gibt sofort eine Run-ID zuruck. Der ubergeordnete Agent wird automatisch benachrichtigt, wenn der Kind-Agent fertig ist.

```json
{
  "name": "sessions_spawn",
  "arguments": {
    "task": "Research the latest Rust async runtime benchmarks and summarize the findings.",
    "action": "spawn"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `task` | `string` | Ja | -- | Aufgabenbeschreibung / System-Prompt fur den Sub-Agenten |
| `action` | `string` | Nein | `"spawn"` | Aktion: `"spawn"`, `"history"` (Protokoll anzeigen) oder `"steer"` (umlenken) |
| `allowed_tools` | `array` | Nein | Werkzeuge des Elternteils | Teilmenge der Werkzeuge, auf die der Sub-Agent zugreifen kann |

#### sessions_send

Sendet eine Nachricht an eine laufende Sub-Agenten-Sitzung und ermoglicht interaktive Kommunikation zwischen Eltern- und Kind-Agent.

```json
{
  "name": "sessions_send",
  "arguments": {
    "session_id": "run_abc123",
    "message": "Focus on performance comparisons, not API differences."
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `session_id` | `string` | Ja | -- | Die Run-ID des Ziel-Sub-Agenten |
| `message` | `string` | Ja | -- | Nachricht, die an den Sub-Agenten gesendet werden soll |

#### sessions_list

Listet alle aktiven Sub-Agenten-Sitzungen mit ihrem Status, ihrer Aufgabenbeschreibung und der verstrichenen Zeit auf.

```json
{
  "name": "sessions_list",
  "arguments": {}
}
```

Keine Parameter erforderlich. Gibt eine Liste aktiver Sitzungen zuruck.

#### sessions_history

Zeigt das Gesprächsprotokoll eines Sub-Agenten-Laufs an, einschliesslich aller Werkzeugaufrufe und LLM-Antworten.

```json
{
  "name": "sessions_history",
  "arguments": {
    "session_id": "run_abc123"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `session_id` | `string` | Ja | -- | Die Run-ID, deren Verlauf abgerufen werden soll |

#### session_status

Pruft den Status einer bestimmten Sitzung (laufend, abgeschlossen, fehlgeschlagen, Timeout).

```json
{
  "name": "session_status",
  "arguments": {
    "session_id": "run_abc123"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `session_id` | `string` | Ja | -- | Die zu prufende Run-ID |

#### subagents

Verwaltet den Sub-Agenten-Pool -- laufende Sub-Agenten auflisten, stoppen oder inspizieren.

```json
{
  "name": "subagents",
  "arguments": {
    "action": "list"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `action` | `string` | Ja | -- | Aktion: `"list"`, `"stop"`, `"inspect"` |
| `session_id` | `string` | Bedingt | -- | Erforderlich fur `"stop"`- und `"inspect"`-Aktionen |

#### agents_list

Listet alle konfigurierten Delegationsagenten mit ihren Modellen, Fahigkeiten und erlaubten Werkzeugen auf. Nur registriert, wenn `[agents.*]`-Abschnitte definiert sind.

```json
{
  "name": "agents_list",
  "arguments": {}
}
```

Keine Parameter erforderlich. Gibt Agentendefinitionen aus der Konfiguration zuruck.

#### delegate

Delegiert eine Aufgabe an einen benannten Agenten mit eigenem Anbieter, Modell und Werkzeugsatz. Der Delegationsagent fuhrt eine isolierte agentische Schleife aus und gibt das Ergebnis zuruck.

```json
{
  "name": "delegate",
  "arguments": {
    "agent": "researcher",
    "task": "Find the top 5 Rust web frameworks by GitHub stars in 2026."
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `agent` | `string` | Ja | -- | Name des konfigurierten Agenten (aus `[agents.*]`) |
| `task` | `string` | Ja | -- | Aufgabenbeschreibung fur den Delegationsagenten |

### Verwendungsmuster

#### Parallele Recherche

Mehrere Sub-Agenten starten, um verschiedene Themen gleichzeitig zu recherchieren:

```
Eltern-Agent: Ich brauche einen Vergleich von 3 Datenbank-Engines fur unser Projekt.

  [sessions_spawn] task="Research PostgreSQL strengths, weaknesses, and use cases"
  [sessions_spawn] task="Research SQLite strengths, weaknesses, and use cases"
  [sessions_spawn] task="Research DuckDB strengths, weaknesses, and use cases"

  [wartet, bis alle drei abgeschlossen sind]
  [synthetisiert Ergebnisse in eine Vergleichstabelle]
```

#### Delegierte Code-Uberprufung

Spezialisierte Delegationsagenten fur bestimmte Aufgaben verwenden:

```
Eltern-Agent: Uberprufe diesen Pull-Request auf Sicherheitsprobleme.

  [delegate] agent="reviewer", task="Review the diff in /tmp/pr-42.patch for security vulnerabilities"

  [Reviewer-Agent lauft mit file_read- und shell-Werkzeugen]
  [gibt detaillierte Sicherheitsuberprufung zuruck]
```

#### Hierarchische Aufgabenzerlegung

Sub-Agenten konnen ihre eigenen Sub-Agenten starten (bis zu `max_depth`):

```
Eltern-Agent
  ├── Recherche-Agent
  │     ├── Web-Suche-Sub-Agent
  │     └── Dokumentenanalyse-Sub-Agent
  ├── Code-Generierungs-Agent
  └── Test-Agent
```

### Sicherheit

#### Tiefen- und Parallelitats-Limits

PRX erzwingt harte Limits beim Sub-Agenten-Spawning, um Ressourcenerschopfung zu verhindern:

- **max_concurrent**: Begrenzt gleichzeitig laufende Sub-Agenten (Standard: 4)
- **max_depth**: Begrenzt die Verschachtelungstiefe (Standard: 3). Bei maximaler Tiefe wird das `sessions_spawn`-Werkzeug aus den verfugbaren Werkzeugen des Kind-Agenten entfernt.
- **max_total_spawns**: Begrenzt die Gesamtzahl der Spawns pro Wurzelsitzung (Standard: 20)
- **child_timeout_secs**: Beendet Sub-Agenten, die den Timeout uberschreiten (Standard: 300 Sekunden)

#### Werkzeugbeschrankungen

Sub-Agenten erben die Sandbox-Richtlinie des Elternteils, konnen aber einen eingeschrankten Werkzeugsatz haben:

```json
{
  "name": "sessions_spawn",
  "arguments": {
    "task": "Search the web for information",
    "allowed_tools": ["web_search_tool", "web_fetch"]
  }
}
```

Delegationsagenten haben ihre Werkzeuge explizit in der Konfiguration definiert. Sie konnen nicht auf Werkzeuge ausserhalb ihrer `allowed_tools`-Liste zugreifen.

#### Anmeldedaten-Isolation

Delegationsagenten konnen andere Anbieter und API-Schlussel als der Eltern-Agent verwenden:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
# Verwendet den konfigurierten API-Schlussel des Anbieters
```

Dies ermoglicht das Routing von Aufgaben an verschiedene LLM-Anbieter basierend auf den Aufgabenanforderungen, wobei die Anmeldedaten jedes Anbieters isoliert bleiben.

#### Richtlinien-Engine

Sitzungs- und Agenten-Werkzeuge unterliegen der Richtlinien-Engine:

```toml
[security.tool_policy.groups]
sessions = "allow"

[security.tool_policy.tools]
delegate = "supervised"    # Genehmigung fur Delegation erfordern
```

### Verwandte Seiten

- [Sub-Agenten](/de/prx/agent/runtime#subagents) -- Sub-Agenten-Architektur und Spawning-Modell
- [Agenten-Laufzeit](/de/prx/agent/runtime) -- Agenten-Ausfuhrungsarchitektur
- [Agentenschleife](/de/prx/agent/runtime#loop) -- Kern-Ausfuhrungszyklus
- [Sitzungs-Worker](/de/prx/agent/runtime#session-worker) -- Prozessisolation fur Sitzungen
- [Konfigurationsreferenz](/de/prx/config/reference) -- Agenten- und Sub-Agenten-Einstellungen
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- alle Werkzeuge und Registry-System

---

## Cron-Werkzeuge {#cron-tools}

PRX bietet neun Werkzeuge fur zeitbasierte Aufgabenautomatisierung, die von traditioneller Cron-Job-Verwaltung bis zur fortgeschrittenen Xin-Planungsengine reichen. Diese Werkzeuge ermoglichen es dem Agenten, geplante Aufgaben zu erstellen, den Job-Verlauf einzusehen, manuelle Ausfuhrungen auszulosen und Hintergrundoperationen nach wiederkehrenden Zeitplanen zu orchestrieren.

Die Cron-Werkzeuge sind in zwei Systeme unterteilt: das **Cron-Subsystem** fur Standard-geplante Jobs mit Cron-Ausdrucken und die **Xin-Engine** fur fortgeschrittene Aufgabenplanung mit Abhangigkeitsketten, bedingter Ausfuhrung und Integration mit der Selbstevolutions-Pipeline.

Alle Cron- und Planungs-Werkzeuge sind in der `all_tools()`-Registry registriert und verfugbar, wann immer der Daemon lauft.

### Konfiguration

#### Cron-System

```toml
[cron]
enabled = true
timezone = "UTC"           # Zeitzone fur Cron-Ausdrucke

# Eingebaute geplante Aufgaben definieren
[[cron.tasks]]
name = "daily-report"
schedule = "0 9 * * *"     # Jeden Tag um 09:00 UTC
action = "agent"
prompt = "Generate a daily summary report and send it to the user."

[[cron.tasks]]
name = "memory-cleanup"
schedule = "0 3 * * *"     # Jeden Tag um 03:00 UTC
action = "agent"
prompt = "Run memory hygiene: archive old daily entries and compact core memories."

[[cron.tasks]]
name = "repo-check"
schedule = "*/30 * * * *"  # Alle 30 Minuten
action = "shell"
command = "cd /home/user/project && git fetch --all"
```

#### Xin-Engine

```toml
[xin]
enabled = true
interval_minutes = 5            # Tick-Intervall in Minuten (Minimum 1)
max_concurrent = 4              # Maximale gleichzeitige Aufgabenausfuhrungen pro Tick
max_tasks = 128                 # Maximale Gesamtanzahl von Aufgaben im Speicher
stale_timeout_minutes = 60      # Minuten, bevor eine laufende Aufgabe als veraltet markiert wird
builtin_tasks = true            # System-Aufgaben automatisch registrieren
evolution_integration = false   # Xin die Evolutions-/Fitness-Planung verwalten lassen
```

### Werkzeug-Referenz

#### cron_add

Fugt einen neuen Cron-Job mit einem Cron-Ausdruck, Befehl oder Prompt und optionaler Beschreibung hinzu.

```json
{
  "name": "cron_add",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 2 * * *",
    "action": "shell",
    "command": "tar czf /tmp/workspace-$(date +%Y%m%d).tar.gz /home/user/workspace",
    "description": "Daily workspace backup at 2 AM"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `name` | `string` | Ja | -- | Eindeutiger Name fur den Cron-Job |
| `schedule` | `string` | Ja | -- | Cron-Ausdruck (5-Felder: Minute Stunde Tag Monat Wochentag) |
| `action` | `string` | Ja | -- | Aktionstyp: `"shell"` (Befehl ausfuhren) oder `"agent"` (Agenten-Prompt ausfuhren) |
| `command` | `string` | Bedingt | -- | Shell-Befehl (erforderlich wenn `action = "shell"`) |
| `prompt` | `string` | Bedingt | -- | Agenten-Prompt (erforderlich wenn `action = "agent"`) |
| `description` | `string` | Nein | -- | Menschenlesbare Beschreibung |

#### cron_list

Listet alle registrierten Cron-Jobs mit ihren Zeitplanen, Status und nachster Ausfuhrungszeit auf.

```json
{
  "name": "cron_list",
  "arguments": {}
}
```

Keine Parameter erforderlich. Gibt eine Tabelle aller Cron-Jobs zuruck.

#### cron_remove

Entfernt einen Cron-Job anhand seines Namens oder seiner ID.

```json
{
  "name": "cron_remove",
  "arguments": {
    "name": "backup-workspace"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `name` | `string` | Ja | -- | Name oder ID des zu entfernenden Cron-Jobs |

#### cron_update

Aktualisiert den Zeitplan, Befehl oder die Einstellungen eines bestehenden Cron-Jobs.

```json
{
  "name": "cron_update",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 4 * * *",
    "description": "Daily workspace backup at 4 AM (shifted)"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `name` | `string` | Ja | -- | Name des zu aktualisierenden Cron-Jobs |
| `schedule` | `string` | Nein | -- | Neuer Cron-Ausdruck |
| `command` | `string` | Nein | -- | Neuer Shell-Befehl |
| `prompt` | `string` | Nein | -- | Neuer Agenten-Prompt |
| `description` | `string` | Nein | -- | Neue Beschreibung |

#### cron_run

Lost einen Cron-Job sofort manuell aus, ausserhalb seines normalen Zeitplans.

```json
{
  "name": "cron_run",
  "arguments": {
    "name": "daily-report"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `name` | `string` | Ja | -- | Name des auszulosenden Cron-Jobs |

#### cron_runs

Zeigt den Ausfuhrungsverlauf und Protokolle von Cron-Job-Laufen an. Zeigt vergangene Ausfuhrungen mit Zeitstempeln, Status und Ausgabe.

```json
{
  "name": "cron_runs",
  "arguments": {
    "name": "daily-report",
    "limit": 10
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `name` | `string` | Nein | -- | Nach Job-Name filtern. Wenn weggelassen, werden alle letzten Laufe angezeigt. |
| `limit` | `integer` | Nein | `20` | Maximale Anzahl zuruckzugebender Verlaufseinträge |

#### schedule

Plant eine einmalige oder wiederkehrende Aufgabe mit naturlichsprachlichen Zeitausdrucken. Dies ist eine hoherwertige Schnittstelle als rohe Cron-Ausdrucke.

```json
{
  "name": "schedule",
  "arguments": {
    "when": "in 30 minutes",
    "action": "agent",
    "prompt": "Check if the deployment completed and report the status."
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `when` | `string` | Ja | -- | Naturlichsprachlicher Zeitausdruck (z.B. `"in 30 minutes"`, `"tomorrow at 9am"`, `"every Monday at 10:00"`) |
| `action` | `string` | Ja | -- | Aktionstyp: `"shell"` oder `"agent"` |
| `command` | `string` | Bedingt | -- | Shell-Befehl (fur `"shell"`-Aktion) |
| `prompt` | `string` | Bedingt | -- | Agenten-Prompt (fur `"agent"`-Aktion) |

#### cron (Legacy)

Legacy-Cron-Einstiegspunkt fur Ruckwartskompatibilitat. Leitet basierend auf dem Aktionsargument zum entsprechenden Cron-Werkzeug weiter.

```json
{
  "name": "cron",
  "arguments": {
    "action": "list"
  }
}
```

#### xin

Die Xin-Planungsengine fur fortgeschrittene Aufgabenautomatisierung mit Abhangigkeitsketten und bedingter Ausfuhrung.

```json
{
  "name": "xin",
  "arguments": {
    "action": "status"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `action` | `string` | Ja | -- | Aktion: `"status"`, `"tasks"`, `"run"`, `"pause"`, `"resume"` |

### Cron-Ausdruck-Format

PRX verwendet standardmassige 5-Felder-Cron-Ausdrucke:

```
┌───────────── Minute (0-59)
│ ┌───────────── Stunde (0-23)
│ │ ┌───────────── Tag des Monats (1-31)
│ │ │ ┌───────────── Monat (1-12)
│ │ │ │ ┌───────────── Wochentag (0-7, 0 und 7 = Sonntag)
│ │ │ │ │
* * * * *
```

**Beispiele:**

| Ausdruck | Beschreibung |
|----------|-------------|
| `0 9 * * *` | Jeden Tag um 9:00 Uhr |
| `*/15 * * * *` | Alle 15 Minuten |
| `0 9 * * 1-5` | Werktags um 9:00 Uhr |
| `0 0 1 * *` | Erster Tag jedes Monats um Mitternacht |
| `30 8,12,18 * * *` | Um 8:30, 12:30 und 18:30 taglich |

### Xin-Engine

Die Xin-Engine ist ein fortgeschrittener Aufgabenplaner, der uber einfaches Cron-Timing hinausgeht:

- **Abhangigkeitsketten**: Aufgaben konnen von der erfolgreichen Fertigstellung anderer Aufgaben abhangen
- **Bedingte Ausfuhrung**: Aufgaben werden nur ausgefuhrt, wenn bestimmte Bedingungen erfullt sind
- **Eingebaute Aufgaben**: Systemwartungsaufgaben (Heartbeat, Gedachtnishygiene, Log-Rotation) werden automatisch registriert, wenn `builtin_tasks = true`
- **Evolutions-Integration**: Wenn `evolution_integration = true`, verwaltet Xin den Selbstevolutions- und Fitness-Check-Zeitplan
- **Veraltungserkennung**: Aufgaben, die langer als `stale_timeout_minutes` laufen, werden als veraltet markiert und konnen bereinigt werden
- **Gleichzeitige Ausfuhrung**: Mehrere Aufgaben konnen parallel laufen, begrenzt durch `max_concurrent`

### Verwendung

#### CLI-Cron-Verwaltung

```bash
# Alle Cron-Jobs auflisten
prx cron list

# Einen neuen Cron-Job hinzufugen
prx cron add --name "check-updates" --schedule "0 */6 * * *" --action agent --prompt "Check for package updates"

# Einen Job manuell auslosen
prx cron run daily-report

# Ausfuhrungsverlauf anzeigen
prx cron runs --name daily-report --limit 5

# Einen Job entfernen
prx cron remove check-updates
```

#### Xin-Status

```bash
# Xin-Engine-Status prufen
prx xin status

# Alle Xin-Aufgaben auflisten
prx xin tasks
```

### Sicherheit

#### Shell-Befehl-Sandboxing

Cron-Jobs mit `action = "shell"` werden uber dieselbe Sandbox wie das `shell`-Werkzeug ausgefuhrt. Das konfigurierte Sandbox-Backend (Landlock, Firejail, Bubblewrap, Docker) gilt fur geplante Befehle.

#### Agenten-Prompt-Sicherheit

Cron-Jobs mit `action = "agent"` starten eine neue Agenten-Sitzung mit dem konfigurierten Prompt. Die Agenten-Sitzung erbt die Sicherheitsrichtlinien, Werkzeugbeschrankungen und Ressourcenlimits des Daemons.

#### Richtlinien-Engine

Cron-Werkzeuge unterliegen der Sicherheitsrichtlinien-Engine:

```toml
[security.tool_policy.groups]
automation = "allow"

[security.tool_policy.tools]
cron_add = "supervised"    # Genehmigung zum Hinzufugen neuer Jobs erforderlich
cron_remove = "supervised" # Genehmigung zum Entfernen von Jobs erforderlich
cron_run = "allow"         # Manuelle Auslosungen erlauben
```

#### Audit-Protokollierung

Alle Cron-Operationen werden im Audit-Protokoll aufgezeichnet: Job-Erstellung, Modifikation, Loschung, manuelle Auslosungen und Ausfuhrungsergebnisse.

#### Ressourcenlimits

Geplante Aufgaben teilen sich die Ressourcenlimits des Daemons. Die Einstellung `max_concurrent` in der Xin-Engine verhindert Ressourcenerschopfung durch zu viele gleichzeitige Aufgaben.

### Verwandte Seiten

- [Cron-System](/de/prx/cron/) -- Architektur und eingebaute Aufgaben
- [Cron-Heartbeat](/de/prx/cron/#heartbeat) -- Gesundheitsuberwachung
- [Cron-Aufgaben](/de/prx/cron/#tasks) -- eingebaute Wartungsaufgaben
- [Selbstevolution](/de/prx/self-evolution/) -- Xin-Evolutions-Integration
- [Shell-Ausfuhrung](#shell) -- Sandbox fur Shell-basierte Cron-Jobs
- [Konfigurationsreferenz](/de/prx/config/reference) -- `[cron]`- und `[xin]`-Einstellungen
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- alle Werkzeuge und Registry-System
