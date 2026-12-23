---
title: Schnellstart
description: PRX in 5 Minuten zum Laufen bringen. Installieren, LLM-Anbieter konfigurieren, Daemon starten und chatten.
---
# Schnellstart

Diese Anleitung bringt Sie in unter 5 Minuten von null zu einem laufenden PRX-Agenten.

## Schritt 1: PRX installieren

Installieren Sie das neueste Release:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/prx/main/install.sh | bash
```

Überprüfen Sie die Installation:

```bash
prx --version
```

::: tip
Siehe den [Installationsleitfaden](/de/prx/getting-started/installation) für alternative Methoden (Cargo, Quellcode-Kompilierung, Docker).
:::

## Schritt 2: Einrichtungsassistent ausführen

Der Einrichtungsassistent konfiguriert interaktiv Ihren LLM-Anbieter, API-Schlüssel und Grundeinstellungen:

```bash
prx init
```

Der Assistent führt Sie durch folgende Schritte:

1. **Anbieter auswählen** -- Anthropic, OpenAI, Ollama, OpenRouter und weitere
2. **API-Schlüssel eingeben** -- sicher in der Konfigurationsdatei gespeichert
3. **Standardmodell wählen** -- der Assistent ruft verfügbare Modelle von Ihrem Anbieter ab
4. **Gedächtnis-Backend festlegen** -- Markdown (Standard), SQLite oder PostgreSQL

Nach Abschluss des Assistenten wird Ihre Konfiguration unter `~/.openprx/config.toml` gespeichert.

::: info Schnelleinrichtung
Wenn Sie Ihren Anbieter und Ihr Modell bereits kennen, können Sie den interaktiven Assistenten überspringen:

```bash
prx init --provider anthropic --api-key sk-ant-... --model claude-sonnet-4-20250514
```

Alle Optionen finden Sie unter [Einrichtungsassistent](#onboarding).
:::

## Schritt 3: Daemon starten

Starten Sie den PRX-Daemon im Hintergrund. Der Daemon verwaltet die Agent-Laufzeit, die Gateway-API und alle konfigurierten Kanäle:

```bash
prx daemon
```

Standardmäßig lauscht der Daemon auf `127.0.0.1:3120`. Sie können Host und Port anpassen:

```bash
prx daemon --host 0.0.0.0 --port 8080
```

::: tip Als Dienst ausführen
Für Produktionsbereitstellungen installieren Sie PRX als Systemdienst, damit es beim Booten automatisch startet:

```bash
prx service install
```

Dies erstellt eine systemd-Unit (Linux) oder launchd-plist (macOS). Details unter [prx service](/de/prx/cli/#service).
:::

## Schritt 4: Mit PRX chatten

Öffnen Sie eine interaktive Chat-Sitzung direkt in Ihrem Terminal:

```bash
prx chat
```

Dies verbindet sich mit dem laufenden Daemon und öffnet eine REPL, in der Sie mit Ihrem konfigurierten LLM sprechen können. Geben Sie Ihre Nachricht ein und drücken Sie Enter:

```
You: What can you help me with?
PRX: I can help you with a wide range of tasks...
```

Sie können auch einen Anbieter und ein Modell für eine einzelne Sitzung angeben:

```bash
prx chat --provider ollama --model llama3.2
```

Drücken Sie `Ctrl+C` oder geben Sie `/quit` ein, um den Chat zu beenden.

## Schritt 5: Einen Kanal verbinden

PRX unterstützt 19 Messaging-Kanäle. Um einen zu verbinden, fügen Sie dessen Konfiguration zu Ihrer `~/.openprx/config.toml`-Datei hinzu.

Zum Beispiel, um einen Telegram-Bot zu verbinden:

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["your_telegram_username"]
```

Dann starten Sie den Daemon neu, damit der neue Kanal übernommen wird:

```bash
prx daemon
```

Oder verwenden Sie den Kanalverwaltungsbefehl:

```bash
prx channel add telegram
```

Die vollständige Liste unterstützter Plattformen und deren Konfiguration finden Sie in der [Kanalübersicht](/de/prx/channels/).

## Schritt 6: Status prüfen

Zeigen Sie den aktuellen Zustand Ihrer PRX-Instanz an:

```bash
prx status
```

Dies zeigt an:

- **Version** und Binärdateipfad
- **Arbeitsbereich**-Verzeichnis
- **Konfigurations**-Dateispeicherort
- **Anbieter** und verwendetes Modell
- **Aktive Kanäle** und deren Verbindungsstatus
- **Gedächtnis-Backend** und Statistiken
- **Betriebszeit** und Ressourcenverbrauch

Beispielausgabe:

```
PRX Status

Version:     0.3.0
Workspace:   /home/user/.local/share/prx
Config:      /home/user/.openprx/config.toml
Provider:    anthropic (claude-sonnet-4-20250514)
Memory:      markdown (/home/user/.local/share/prx/memory)
Channels:    telegram (connected), cli (active)
Gateway:     http://127.0.0.1:3120
Uptime:      2h 15m
```

## Wie geht es weiter?

Nachdem PRX läuft, erkunden Sie den Rest der Dokumentation:

| Thema | Beschreibung |
|-------|-------------|
| [Einrichtungsassistent](#onboarding) | Vertiefung aller Einrichtungsoptionen |
| [Kanäle](/de/prx/channels/) | Telegram, Discord, Slack und 16 weitere verbinden |
| [Anbieter](/de/prx/providers/) | LLM-Anbieter konfigurieren und wechseln |
| [Werkzeuge](/de/prx/tools/) | 46+ integrierte Werkzeuge erkunden |
| [Selbstentwicklung](/de/prx/self-evolution/) | Das L1/L2/L3-Entwicklungssystem kennenlernen |
| [Konfiguration](/de/prx/config/) | Vollständige Konfigurationsreferenz mit allen Optionen |
| [CLI-Referenz](/de/prx/cli/) | Vollständige Befehlsreferenz |

---

## Einrichtungsassistent {#onboarding}

Der Befehl `prx init` erstellt Ihre initiale Konfigurationsdatei, indem er Sie durch Anbieterauswahl, API-Schlüssel-Eingabe, Modellwahl und Gedächtnis-Backend-Einrichtung führt. Er ist die empfohlene Methode, um PRX zum ersten Mal zu konfigurieren.

### Was Onboard macht

Wenn Sie `prx init` ausführen, führt der Assistent folgende Schritte durch:

1. **LLM-Anbieter auswählen** -- Fordert Sie auf, aus den 9 unterstützten Anbietern zu wählen (Anthropic, OpenAI, Google Gemini, Ollama, OpenRouter usw.)
2. **API-Schlüssel speichern** -- Schreibt Ihre Anbieter-Zugangsdaten sicher in die Konfigurationsdatei
3. **Verfügbare Modelle abrufen** -- Fragt die Anbieter-API ab, um Modelle aufzulisten, auf die Sie Zugriff haben
4. **Standardmodell festlegen** -- Lässt Sie das standardmäßig verwendete Modell auswählen
5. **Gedächtnis-Backend konfigurieren** -- Wahl zwischen Markdown (dateibasiert), SQLite oder PostgreSQL
6. **Konfigurationsdatei schreiben** -- Erstellt `~/.openprx/config.toml` mit Ihren Einstellungen

Nach der Einrichtung ist PRX bereit zur Ausführung mit `prx daemon` oder `prx chat`.

### Interaktiver Modus

Die standardmäßige Einrichtung ist die Schnelleinrichtung, die nur wesentliche Fragen stellt. Für einen vollständigen interaktiven Assistenten, der jeden Konfigurationsabschnitt durchgeht, verwenden Sie das Flag `--interactive`:

```bash
prx init --interactive
```

Der interaktive Assistent umfasst zusätzliche Konfiguration für:

- Gateway-Host- und Port-Einstellungen
- Kanal-Vorkonfiguration (Telegram, Discord usw.)
- Sicherheit und Autonomiestufe
- Arbeitsbereichsverzeichnis
- Beobachtbarkeitseinstellungen

### Schnelleinrichtung (Standard)

Die Standard-Ausführung von `prx init` startet eine vereinfachte Schnelleinrichtung:

```bash
prx init
```

Diese fragt nach Ihrem Anbieter, API-Schlüssel und Modell -- mehr nicht. Alle anderen Einstellungen verwenden sinnvolle Standardwerte.

#### Schnelleinrichtung mit Flags

Überspringen Sie die interaktiven Eingabeaufforderungen vollständig durch Übergabe von Flags:

```bash
prx init \
  --provider anthropic \
  --api-key sk-ant-api03-xxxxxxxxxxxx \
  --model claude-sonnet-4-20250514
```

Verfügbare Flags:

| Flag | Beschreibung | Beispiel |
|------|-------------|---------|
| `--provider` | Name des LLM-Anbieters | `anthropic`, `openai`, `ollama`, `openrouter` |
| `--api-key` | API-Schlüssel oder Zugangsdaten des Anbieters | `sk-ant-...`, `sk-...` |
| `--model` | Standard-Modellbezeichner | `claude-sonnet-4-20250514`, `gpt-4o` |
| `--memory` | Gedächtnis-Backend | `markdown`, `sqlite`, `postgres` |
| `--interactive` | Vollständigen interaktiven Assistenten ausführen | (kein Wert) |
| `--channels-only` | Nur den Kanal-Reparaturassistenten erneut ausführen | (kein Wert) |

#### Beispiele

**Anthropic Claude mit Standardeinstellungen:**

```bash
prx init --provider anthropic --api-key "$ANTHROPIC_API_KEY"
```

**Lokales Ollama (kein API-Schlüssel erforderlich):**

```bash
prx init --provider ollama --model llama3.2
```

**OpenRouter mit einem bestimmten Modell:**

```bash
prx init --provider openrouter --api-key "$OPENROUTER_API_KEY" --model anthropic/claude-sonnet-4-20250514
```

**OpenAI mit SQLite-Gedächtnis:**

```bash
prx init --provider openai --api-key "$OPENAI_API_KEY" --model gpt-4o --memory sqlite
```

### Konfigurationsdatei

Der Einrichtungsassistent schreibt die Konfiguration nach:

```
~/.openprx/config.toml
```

Unter Linux folgt dies der XDG-Base-Directory-Spezifikation. Unter macOS wird `~/Library/Application Support/prx/prx.toml` verwendet, sofern `XDG_CONFIG_HOME` nicht gesetzt ist.

#### Beispiel einer generierten Konfiguration

Nach Ausführung von `prx init --provider anthropic --model claude-sonnet-4-20250514` sieht die generierte Konfiguration so aus:

```toml
# PRX Configuration
# Generated by: prx init

# ── Provider ──────────────────────────────────────────────
default_provider = "anthropic"
default_model = "claude-sonnet-4-20250514"
default_temperature = 0.7
api_key = "sk-ant-api03-xxxxxxxxxxxx"

# ── Workspace ─────────────────────────────────────────────
workspace_dir = "~/.local/share/prx"

# ── Memory ────────────────────────────────────────────────
[memory]
backend = "markdown"
# path defaults to workspace_dir/memory

# ── Gateway ───────────────────────────────────────────────
[gateway]
host = "127.0.0.1"
port = 3120

# ── Channels ──────────────────────────────────────────────
[channels_config]
cli = true

# ── Security ──────────────────────────────────────────────
[security]
autonomy = "supervised"
```

Sie können diese Datei jederzeit bearbeiten. PRX unterstützt [Hot-Reload](/de/prx/config/#hot-reload) -- die meisten Änderungen werden wirksam, ohne den Daemon neu zu starten.

#### Konfigurationsabschnitte

Die Konfigurationsdatei unterstützt folgende Hauptabschnitte:

| Abschnitt | Zweck |
|-----------|-------|
| `default_provider` | Standardmäßig verwendeter LLM-Anbieter |
| `default_model` | Standardmäßig verwendetes Modell |
| `api_key` | API-Zugangsdaten des Anbieters |
| `[memory]` | Gedächtnis-Backend und Speichereinstellungen |
| `[gateway]` | HTTP/WebSocket-Gateway-Konfiguration |
| `[channels_config]` | Messaging-Kanal-Konfigurationen |
| `[channels_config.telegram]` | Telegram-Bot-Einstellungen |
| `[channels_config.discord]` | Discord-Bot-Einstellungen |
| `[security]` | Autonomiestufe, Sandbox, Richtlinien |
| `[router]` | LLM-Routing-Strategie |
| `[self_system]` | Einstellungen der Selbstentwicklungspipeline |
| `[observability]` | Metriken, Tracing, Logging |
| `[cron]` | Konfiguration geplanter Aufgaben |
| `[plugins]` | WASM-Plugin-Pfade und Einstellungen |

Alle verfügbaren Optionen finden Sie in der [Vollständigen Konfigurationsreferenz](/de/prx/config/reference).

### Überprüfung nach der Einrichtung

Führen Sie nach der Einrichtung den Diagnosebefehl aus, um zu überprüfen, ob alles korrekt konfiguriert ist:

```bash
prx doctor
```

Der Doctor prüft:

- **Konfigurationsdatei** -- Validiert TOML-Syntax und erforderliche Felder
- **Anbieter-Konnektivität** -- Testet den API-Schlüssel durch Abfrage des Anbieters
- **Modellverfügbarkeit** -- Bestätigt, dass das ausgewählte Modell erreichbar ist
- **Gedächtnis-Backend** -- Überprüft, ob das Speicher-Backend beschreibbar ist
- **Systemabhängigkeiten** -- Prüft optionale Werkzeuge (git, docker usw.)
- **Netzwerk** -- Testet Verbindung zu konfigurierten Diensten

Beispielausgabe:

```
PRX Doctor

  Config file .............. OK  (~/.openprx/config.toml)
  Provider (anthropic) ..... OK  (authenticated)
  Model .................... OK  (claude-sonnet-4-20250514)
  Memory (markdown) ........ OK  (writable)
  Gateway port (3120) ...... OK  (available)
  Git ...................... OK  (2.43.0)
  Docker ................... WARN (not installed -- sandbox features limited)

All critical checks passed.
```

#### Doctor-Unterbefehle

Der Doctor verfügt auch über Unterbefehle für gezielte Diagnosen:

```bash
# Modellkataloge aller Anbieter abfragen
prx doctor models

# Modelle für einen bestimmten Anbieter abfragen
prx doctor models --provider anthropic
```

### Kanal-Reparaturassistent

Wenn Sie die Einrichtung bereits abgeschlossen haben und Kanal-Konfigurationen hinzufügen oder reparieren möchten, verwenden Sie das Flag `--channels-only`:

```bash
prx init --channels-only
```

Dies überspringt die Anbieter- und Modelleinrichtung und geht direkt zur Kanalkonfiguration.

### Onboard erneut ausführen

Sie können `prx init` jederzeit erneut ausführen. Der Assistent erkennt Ihre vorhandene Konfiguration und bietet an, diese zu aktualisieren, anstatt sie von Grund auf zu überschreiben. Ihre bestehenden Kanal-Konfigurationen, Gedächtnisdaten und benutzerdefinierten Einstellungen bleiben erhalten.

### Nächste Schritte

- [Schnellstart](/de/prx/getting-started/quickstart) -- Daemon starten und chatten
- [Kanäle](/de/prx/channels/) -- Messaging-Plattformen verbinden
- [Konfigurationsreferenz](/de/prx/config/reference) -- Vollständige Liste aller Konfigurationsoptionen
