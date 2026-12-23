---
title: Konfiguration
description: Überblick über das PRX-Konfigurationssystem -- TOML-basierte Konfiguration mit Hot-Reload, aufgeteilten Dateien, CLI-Werkzeugen und Schema-Export.
---
# Konfiguration

PRX verwendet ein TOML-basiertes Konfigurationssystem mit Hot-Reload-Unterstützung. Alle Einstellungen befinden sich in einer einzigen Datei (mit optionalen aufgeteilten Fragmenten), und die meisten Änderungen werden sofort wirksam, ohne den Daemon neu zu starten.

## Speicherort der Konfigurationsdatei

Die primäre Konfigurationsdatei ist:

```
~/.openprx/config.toml
```

PRX löst das Konfigurationsverzeichnis in folgender Reihenfolge auf:

1. Umgebungsvariable `OPENPRX_CONFIG_DIR` (falls gesetzt)
2. Umgebungsvariable `OPENPRX_WORKSPACE` (falls gesetzt)
3. Aktiver Workspace-Marker (`~/.openprx/active_workspace.toml`)
4. `~/.openprx/` (Standard)

Das Workspace-Verzeichnis (wo Gedächtnis, Sitzungen und Daten gespeichert werden) ist standardmäßig `~/.openprx/workspace/`.

## TOML-Format

Die PRX-Konfiguration verwendet [TOML](https://toml.io/) -- ein minimales, lesbares Format. Hier ist eine minimale funktionsfähige Konfiguration:

```toml
# Provider and model selection
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# API key (or use ANTHROPIC_API_KEY env var)
api_key = "sk-ant-..."

# Memory backend
[memory]
backend = "sqlite"
auto_save = true

# Gateway server
[gateway]
port = 16830
host = "127.0.0.1"
```

## Konfigurationsabschnitte

Die Konfiguration ist in folgende Hauptabschnitte gegliedert:

| Abschnitt | Zweck |
|-----------|-------|
| *(Hauptebene)* | Standard-Anbieter, Modell, Temperatur, API-Schlüssel |
| `[gateway]` | HTTP-Gateway: Host, Port, Pairing, Ratenbegrenzungen |
| `[channels_config]` | Messaging-Kanäle: Telegram, Discord, Slack usw. |
| `[channels_config.telegram]` | Telegram-Bot-Konfiguration |
| `[channels_config.discord]` | Discord-Bot-Konfiguration |
| `[memory]` | Gedächtnis-Backend und Embedding-Einstellungen |
| `[router]` | Heuristischer LLM-Router und Automix |
| `[security]` | Sandbox, Ressourcenlimits, Audit-Logging |
| `[autonomy]` | Autonomiestufen und Werkzeugbereichsregeln |
| `[observability]` | Metriken- und Tracing-Backend |
| `[mcp]` | Model Context Protocol Server-Integration |
| `[browser]` | Einstellungen für Browser-Automatisierungswerkzeug |
| `[web_search]` | Einstellungen für Websuche- und Abruf-Werkzeug |
| `[xin]` | Xin autonome Aufgaben-Engine |
| `[reliability]` | Wiederholungs- und Fallback-Anbieterketten |
| `[cost]` | Ausgabenlimits und Modellpreise |
| `[cron]` | Definitionen geplanter Aufgaben |
| `[self_system]` | Steuerungen der Selbstentwicklungs-Engine |
| `[proxy]` | HTTP/HTTPS/SOCKS5-Proxy-Einstellungen |
| `[secrets]` | Verschlüsselter Zugangsdatenspeicher |
| `[auth]` | Import externer Zugangsdaten (Codex CLI usw.) |
| `[storage]` | Persistenter Speicheranbieter |
| `[tunnel]` | Öffentliche Tunnel-Bereitstellung |
| `[nodes]` | Remote-Node-Proxy-Konfiguration |

Siehe [Konfigurationsreferenz](/de/prx/config/reference) für die vollständige Feld-für-Feld-Dokumentation.

## Aufgeteilte Konfigurationsdateien

Für komplexe Bereitstellungen unterstützt PRX das Aufteilen der Konfiguration in Fragmentdateien unter einem `config.d/`-Verzeichnis neben `config.toml`:

```
~/.openprx/
  config.toml          # Hauptkonfiguration (Hauptebene + Überschreibungen)
  config.d/
    channels.toml      # [channels_config]-Abschnitt
    memory.toml        # [memory]- und [storage]-Abschnitte
    security.toml      # [security]- und [autonomy]-Abschnitte
    agents.toml        # [agents]- und [sessions_spawn]-Abschnitte
    identity.toml      # [identity]- und [identity_bindings]-Abschnitte
    network.toml       # [gateway]-, [tunnel]- und [proxy]-Abschnitte
    scheduler.toml     # [scheduler]-, [cron]- und [heartbeat]-Abschnitte
```

Fragmentdateien werden über `config.toml` zusammengeführt (Fragmente haben Vorrang). Dateien werden alphabetisch geladen.

## Bearbeitung

### Interaktiver Assistent

Der Einrichtungsassistent führt durch Anbieterauswahl, Kanaleinrichtung und Gedächtniskonfiguration:

```bash
prx init
```

### CLI-Konfigurationsbefehle

Konfiguration über die Befehlszeile anzeigen und ändern:

```bash
# Aktuelle Konfiguration anzeigen
prx config show

# Bestimmten Wert bearbeiten
prx config set default_provider anthropic
prx config set default_model "anthropic/claude-sonnet-4-6"

# Manuelles Neuladen auslösen
prx config reload
```

### Direkte Bearbeitung

Öffnen Sie `~/.openprx/config.toml` in einem beliebigen Texteditor. Änderungen werden automatisch vom Dateibeobachter erkannt und innerhalb von 1 Sekunde angewendet (siehe [Hot-Reload](#hot-reload)).

### Schema-Export

Exportieren Sie das vollständige Konfigurationsschema als JSON Schema für Editor-Autovervollständigung und Validierung:

```bash
prx config schema
```

Dies gibt ein JSON-Schema-Dokument aus, das mit VS Code, IntelliJ oder jedem Editor verwendet werden kann, der TOML-Schema-Validierung unterstützt.

## Hot-Reload

Die meisten Konfigurationsänderungen werden sofort angewendet, ohne PRX neu zu starten. Der Dateibeobachter verwendet ein 1-Sekunden-Debounce-Fenster und tauscht die aktive Konfiguration bei erfolgreichem Parsen atomar aus. Wenn die neue Datei Syntaxfehler enthält, wird die vorherige Konfiguration beibehalten und eine Warnung protokolliert.

Siehe [Hot-Reload](#hot-reload) für Details darüber, was einen Neustart erfordert.

## Nächste Schritte

- [Konfigurationsreferenz](/de/prx/config/reference) -- vollständige Feld-für-Feld-Dokumentation
- [Hot-Reload](#hot-reload) -- was live geändert wird vs. was einen Neustart erfordert
- [Umgebungsvariablen](#environment) -- Umgebungsvariablen, API-Schlüssel und `.env`-Unterstützung
- [LLM-Anbieter](/de/prx/providers/) -- anbieterspezifische Konfiguration

---

## Hot-Reload

PRX unterstützt das Hot-Reloading der meisten Konfigurationsänderungen. Wenn Sie `config.toml` (oder ein Fragment in `config.d/`) bearbeiten, werden die Änderungen innerhalb von Sekunden erkannt und angewendet -- kein Neustart erforderlich.

### Funktionsweise

PRX verwendet einen dreischichtigen Mechanismus für Live-Konfigurationsaktualisierungen:

1. **Dateibeobachter** -- Ein `notify`-Dateisystem-Beobachter überwacht das Konfigurationsverzeichnis (sowohl `config.toml` als auch den gesamten `config.d/`-Baum) auf Schreibereignisse.

2. **Entprellen** -- Ereignisse werden mit einem 1-Sekunden-Fenster entprellt, um schnelle aufeinanderfolgende Schreibvorgänge zusammenzufassen (z.B. von Editoren, die schreiben und dann umbenennen).

3. **Atomarer Tausch** -- Bei Erkennung einer Änderung:
   - Berechnet PRX einen SHA-256-Fingerabdruck der neuen Konfiguration
   - Vergleicht ihn mit dem letzten bekannten Fingerabdruck (überspringt bei Gleichheit)
   - Parst das neue TOML in ein `Config`-Struct
   - Bei Erfolg: veröffentlicht die neue Konfiguration atomar über `ArcSwap` (ohne Sperre)
   - Bei Fehlschlag: behält die vorherige Konfiguration bei und protokolliert eine Warnung

Der Typ `SharedConfig` (`Arc<ArcSwap<Config>>`) stellt sicher, dass alle Komponenten, die die Konfiguration lesen, einen konsistenten Snapshot ohne Konkurrenz erhalten. Leser rufen `.load_full()` auf, um einen `Arc<Config>`-Snapshot zu erhalten, der gültig bleibt, auch wenn die Konfiguration während der Verwendung getauscht wird.

### Was per Hot-Reload aktualisiert wird

Die folgenden Änderungen werden sofort wirksam (innerhalb von ~1 Sekunde):

| Kategorie | Beispiele |
|-----------|----------|
| **Anbietereinstellungen** | `default_provider`, `default_model`, `default_temperature`, `api_key`, `api_url` |
| **Kanaleinstellungen** | Telegram `allowed_users`, Discord `mention_only`, Slack `channel_id` usw. |
| **Gedächtniseinstellungen** | `backend`, `auto_save`, `embedding_provider`, Aufbewahrungszeiträume |
| **Router-Einstellungen** | `enabled`, Gewichte (`alpha`/`beta`/`gamma`/`delta`/`epsilon`), Automix-Schwellenwerte |
| **Sicherheitseinstellungen** | Sandbox-Backend, Ressourcenlimits, Audit-Konfiguration |
| **Autonomieeinstellungen** | Bereichsregeln, Autonomiestufen |
| **MCP-Einstellungen** | Serverdefinitionen, Zeitlimits, Werkzeug-Allowlists |
| **Websucheeinstellungen** | `enabled`, `provider`, `max_results` |
| **Browsereinstellungen** | `enabled`, `allowed_domains` |
| **Xin-Einstellungen** | `enabled`, `interval_minutes`, Aufgabenlimits |
| **Kosteneinstellungen** | `daily_limit_usd`, `monthly_limit_usd`, Preise |
| **Zuverlässigkeitseinstellungen** | `max_retries`, `fallback_providers` |
| **Beobachtbarkeitseinstellungen** | `backend`, OTLP-Endpunkt |
| **Proxy-Einstellungen** | Proxy-URLs, No-Proxy-Listen, Bereich |

### Was einen Neustart erfordert

Eine kleine Anzahl von Einstellungen wird beim Start gebunden und kann zur Laufzeit nicht geändert werden:

| Einstellung | Grund |
|-------------|-------|
| `[gateway] host` | TCP-Listener wird einmalig beim Start gebunden |
| `[gateway] port` | TCP-Listener wird einmalig beim Start gebunden |
| `[tunnel]`-Einstellungen | Tunnel-Verbindungen werden beim Start aufgebaut |
| Kanal-Bot-Token | Bot-Verbindungen (Telegram Long-Poll, Discord Gateway, Slack Socket) werden einmalig initialisiert |

Für diese Einstellungen müssen Sie den PRX-Daemon neu starten:

```bash
# Bei Ausführung als systemd-Dienst
sudo systemctl restart prx

# Bei Ausführung im Vordergrund
# Mit Ctrl+C stoppen, dann erneut starten
prx
```

### CLI-Neuladebefehl

Sie können manuell ein Neuladen der Konfiguration auslösen, ohne die Datei zu bearbeiten:

```bash
prx config reload
```

Dies entspricht dem Erkennen einer Änderung durch den Dateibeobachter. Es liest die Konfigurationsdateien erneut ein, parst sie und tauscht die aktive Konfiguration atomar aus. Dies ist nützlich, wenn:

- Sie die Datei geändert haben, aber der Beobachter das Ereignis verpasst hat (selten)
- Sie ein Neuladen nach der Aktualisierung von Umgebungsvariablen erzwingen möchten
- Sie Konfigurationsänderungen skripten

### Fehlerbehandlung

Wenn die neue Konfigurationsdatei Fehler enthält:

- **TOML-Syntaxfehler** -- Der Parser lehnt die Datei ab. Die vorherige Konfiguration wird beibehalten. Eine Warnung mit den Parse-Fehlerdetails wird protokolliert.
- **Ungültige Feldwerte** -- Die Validierung erkennt Probleme wie `confidence_threshold > 1.0` oder leere `premium_model_id` bei aktiviertem Automix. Die vorherige Konfiguration wird beibehalten.
- **Fehlende Datei** -- Wenn `config.toml` gelöscht wird, protokolliert der Beobachter einen Fehler, aber die In-Memory-Konfiguration funktioniert weiter.

In allen Fehlerfällen arbeitet PRX mit der letzten bekannten guten Konfiguration weiter. Es gehen keine Daten verloren und es tritt keine Dienstunterbrechung auf.

### Neuladen überwachen

Der `HotReloadManager` pflegt einen monotonen `reload_version`-Zähler, der bei jedem erfolgreichen Neuladen inkrementiert wird. Sie können die aktuelle Version über den Gateway-Statusendpunkt prüfen:

```bash
curl http://localhost:16830/api/status
```

Die Antwort enthält die aktuelle Neulade-Zählung, damit Sie überprüfen können, ob Ihre Änderungen angewendet wurden.

### Neuladen aufgeteilter Dateien

Bei Verwendung aufgeteilter Konfigurationsdateien (`config.d/*.toml`) überwacht der Beobachter das gesamte `config.d/`-Verzeichnis rekursiv. Eine Änderung an einem beliebigen `.toml`-Fragment löst ein vollständiges Zusammenführen und Neuladen der gesamten Konfiguration aus. Das bedeutet:

- Bearbeitung von `config.d/channels.toml` lädt die gesamte Konfiguration neu (nicht nur Kanäle)
- Hinzufügen oder Entfernen einer Fragmentdatei löst ein Neuladen aus
- Die Zusammenführungsreihenfolge ist alphabetisch nach Dateiname, wobei Fragmente Vorrang vor `config.toml` haben

---

## Umgebungsvariablen {#environment}

PRX liest Umgebungsvariablen für API-Schlüssel, Konfigurationspfade und Laufzeitüberschreibungen. Umgebungsvariablen haben Vorrang vor Werten in `config.toml` für sicherheitskritische Felder wie API-Schlüssel.

### Konfigurationspfade

| Variable | Standard | Beschreibung |
|----------|----------|-------------|
| `OPENPRX_CONFIG_DIR` | `~/.openprx` | Konfigurationsverzeichnis überschreiben. PRX sucht `config.toml` und `config.d/` in diesem Verzeichnis |
| `OPENPRX_WORKSPACE` | `~/.openprx/workspace` | Workspace-Verzeichnis überschreiben (Gedächtnis, Sitzungen, Daten) |

Wenn `OPENPRX_CONFIG_DIR` gesetzt ist, hat es Vorrang vor `OPENPRX_WORKSPACE` und dem aktiven Workspace-Marker.

Auflösungsreihenfolge für das Konfigurationsverzeichnis:

1. `OPENPRX_CONFIG_DIR` (höchste Priorität)
2. `OPENPRX_WORKSPACE`
3. Aktiver Workspace-Marker (`~/.openprx/active_workspace.toml`)
4. `~/.openprx/` (Standard)

### Anbieter-API-Schlüssel

Jeder Anbieter hat eine dedizierte Umgebungsvariable. PRX prüft diese, bevor auf das Feld `api_key` in `config.toml` zurückgegriffen wird.

#### Primäre Anbieter

| Variable | Anbieter |
|----------|----------|
| `ANTHROPIC_API_KEY` | Anthropic (Claude) |
| `OPENAI_API_KEY` | OpenAI |
| `GEMINI_API_KEY` | Google Gemini |
| `GOOGLE_API_KEY` | Google Gemini (Alternative) |
| `OPENROUTER_API_KEY` | OpenRouter |
| `OLLAMA_API_KEY` | Ollama (normalerweise nicht benötigt) |
| `GLM_API_KEY` | Zhipu GLM |
| `ZAI_API_KEY` | Z.AI |
| `MINIMAX_API_KEY` | Minimax |
| `MOONSHOT_API_KEY` | Moonshot |
| `DASHSCOPE_API_KEY` | Alibaba Qwen (DashScope) |

#### OAuth-Token

Einige Anbieter unterstützen zusätzlich zu (oder anstelle von) API-Schlüsseln die OAuth-Authentifizierung:

| Variable | Anbieter | Beschreibung |
|----------|----------|-------------|
| `ANTHROPIC_OAUTH_TOKEN` | Anthropic | Claude Code OAuth-Token |
| `CLAUDE_CODE_ACCESS_TOKEN` | Anthropic | Claude Code Access-Token (Alternative) |
| `CLAUDE_CODE_REFRESH_TOKEN` | Anthropic | Claude Code Refresh-Token für automatische Erneuerung |
| `MINIMAX_OAUTH_TOKEN` | Minimax | Minimax OAuth Access-Token |
| `MINIMAX_OAUTH_REFRESH_TOKEN` | Minimax | Minimax OAuth Refresh-Token |
| `MINIMAX_OAUTH_CLIENT_ID` | Minimax | OAuth-Client-ID-Überschreibung |
| `MINIMAX_OAUTH_REGION` | Minimax | OAuth-Region (`global` oder `cn`) |
| `QWEN_OAUTH_TOKEN` | Qwen | Qwen OAuth Access-Token |
| `QWEN_OAUTH_REFRESH_TOKEN` | Qwen | Qwen OAuth Refresh-Token |
| `QWEN_OAUTH_CLIENT_ID` | Qwen | Qwen OAuth-Client-ID-Überschreibung |
| `QWEN_OAUTH_RESOURCE_URL` | Qwen | Qwen OAuth-Ressourcen-URL-Überschreibung |

#### Kompatible / Drittanbieter

| Variable | Anbieter |
|----------|----------|
| `GROQ_API_KEY` | Groq |
| `MISTRAL_API_KEY` | Mistral |
| `DEEPSEEK_API_KEY` | DeepSeek |
| `XAI_API_KEY` | xAI (Grok) |
| `TOGETHER_API_KEY` | Together AI |
| `FIREWORKS_API_KEY` | Fireworks AI |
| `PERPLEXITY_API_KEY` | Perplexity |
| `COHERE_API_KEY` | Cohere |
| `NVIDIA_API_KEY` | NVIDIA NIM |
| `VENICE_API_KEY` | Venice |
| `LLAMACPP_API_KEY` | llama.cpp Server |
| `KIMI_CODE_API_KEY` | Kimi Code (Moonshot) |
| `QIANFAN_API_KEY` | Baidu Qianfan |
| `CLOUDFLARE_API_KEY` | Cloudflare AI |
| `VERCEL_API_KEY` | Vercel AI |

#### Fallback

| Variable | Beschreibung |
|----------|-------------|
| `API_KEY` | Generischer Fallback, der verwendet wird, wenn keine anbieterspezifische Variable gesetzt ist |

### Werkzeug- und Kanalvariablen

| Variable | Beschreibung |
|----------|-------------|
| `BRAVE_API_KEY` | Brave Search API-Schlüssel (für `[web_search]` mit `provider = "brave"`) |
| `GITHUB_TOKEN` | GitHub Personal Access Token (wird von Skills und Integrationen verwendet) |
| `GOOGLE_APPLICATION_CREDENTIALS` | Google Cloud ADC-Dateipfad (Gemini über Dienstkonto) |

### Laufzeitvariablen

| Variable | Beschreibung |
|----------|-------------|
| `PRX_VERSION` | Gemeldete Versionszeichenkette überschreiben |
| `PRX_AUTOSTART_CHANNELS` | Auf `"1"` setzen, um Kanal-Listener beim Start automatisch zu starten |
| `PRX_EVOLUTION_CONFIG` | Pfad der Entwicklungskonfiguration überschreiben |
| `PRX_EVOLUTION_DEBUG_RAW` | Rohes Entwicklungs-Debug-Logging aktivieren |

### Variablensubstitution in der Konfiguration

PRX expandiert die Syntax `${VAR_NAME}` innerhalb von `config.toml` **nicht** nativ. Sie können jedoch Umgebungsvariablen-Substitution über folgende Ansätze erreichen:

#### 1. Umgebungsvariablen direkt verwenden

Für API-Schlüssel prüft PRX automatisch die entsprechende Umgebungsvariable. Sie müssen sie nicht in der Konfigurationsdatei referenzieren:

```toml
# Kein api_key nötig -- PRX prüft ANTHROPIC_API_KEY automatisch
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
```

#### 2. Shell-Wrapper verwenden

Generieren Sie `config.toml` aus einer Vorlage mit `envsubst` oder ähnlichem:

```bash
envsubst < config.toml.template > ~/.openprx/config.toml
```

#### 3. Aufgeteilte Konfiguration mit Secrets verwenden

Halten Sie Secrets in einer separaten Datei, die bei der Bereitstellung aus Umgebungsvariablen generiert wird:

```bash
# Secrets-Fragment generieren
cat > ~/.openprx/config.d/secrets.toml << EOF
api_key = "$ANTHROPIC_API_KEY"

[channels_config.telegram]
bot_token = "$TELEGRAM_BOT_TOKEN"
EOF
```

### `.env`-Dateiunterstützung

PRX lädt `.env`-Dateien nicht automatisch. Wenn Sie `.env`-Dateiunterstützung benötigen, verwenden Sie einen dieser Ansätze:

#### Mit systemd

Fügen Sie `EnvironmentFile` zu Ihrer Service-Unit hinzu:

```ini
[Service]
EnvironmentFile=/opt/prx/.env
ExecStart=/usr/local/bin/prx
```

#### Mit einem Shell-Wrapper

Sourcen Sie die `.env`-Datei, bevor Sie PRX starten:

```bash
#!/bin/bash
set -a
source /opt/prx/.env
set +a
exec prx
```

#### Mit direnv

Wenn Sie [direnv](https://direnv.net/) verwenden, platzieren Sie eine `.envrc`-Datei in Ihrem Arbeitsverzeichnis:

```bash
# .envrc
export ANTHROPIC_API_KEY="sk-ant-..."
export TELEGRAM_BOT_TOKEN="123456:ABC-DEF..."
```

### Sicherheitsempfehlungen

- **Committen Sie niemals API-Schlüssel** in die Versionskontrolle. Verwenden Sie Umgebungsvariablen oder verschlüsselte Secrets.
- Das `[secrets]`-Subsystem von PRX verschlüsselt sensible Felder in `config.toml` mit ChaCha20-Poly1305. Aktivieren Sie es mit `[secrets] encrypt = true` (standardmäßig aktiviert).
- Die mit PRX ausgelieferte `.dockerignore` schließt `.env`- und `.env.*`-Dateien aus Container-Builds aus.
- Audit-Logs schwärzen API-Schlüssel und Token automatisch.
- Wenn Sie `OPENPRX_CONFIG_DIR` auf ein gemeinsames Verzeichnis verweisen, stellen Sie korrekte Dateiberechtigungen sicher (`chmod 600 config.toml`).
