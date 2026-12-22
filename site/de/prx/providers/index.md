---
title: LLM-Anbieter
description: Überblick über die 9+ LLM-Anbieter, die von PRX unterstützt werden, einschließlich Fähigkeitsmatrix, Konfiguration, Fallback-Ketten und Routing.
---
# LLM-Anbieter

PRX verbindet sich über **Anbieter** mit großen Sprachmodellen -- austauschbare Backends, die den `Provider`-Trait implementieren. Jeder Anbieter behandelt Authentifizierung, Anfrage-Formatierung, Streaming und Fehlerklassifizierung für eine bestimmte LLM-API.

PRX liefert 9 eingebaute Anbieter, einen OpenAI-kompatiblen Endpunkt für Drittanbieter-Dienste und Infrastruktur für Fallback-Ketten und intelligentes Routing.

## Fähigkeitsmatrix

| Anbieter | Schlüsselmodelle | Streaming | Vision | Werkzeugnutzung | OAuth | Selbstgehostet |
|----------|-----------|-----------|--------|----------|-------|-------------|
| [Anthropic](#anthropic) | Claude Opus 4, Claude Sonnet 4 | Ja | Ja | Ja | Ja (Claude Code) | Nein |
| [OpenAI](#openai) | GPT-4o, o1, o3 | Ja | Ja | Ja | Nein | Nein |
| [Google Gemini](#google-gemini) | Gemini 2.0 Flash, Gemini 1.5 Pro | Ja | Ja | Ja | Ja (Gemini CLI) | Nein |
| [OpenAI Codex](/de/prx/providers/local-and-coding#openai-codex) | Codex-Modelle | Ja | Nein | Ja | Ja | Nein |
| [GitHub Copilot](/de/prx/providers/local-and-coding#github-copilot) | Copilot Chat-Modelle | Ja | Nein | Ja | Ja (Device Flow) | Nein |
| [Ollama](/de/prx/providers/local-and-coding#ollama) | Llama 3, Mistral, Qwen, jedes GGUF | Ja | Modellabhängig | Ja | Nein | Ja |
| [AWS Bedrock](#aws-bedrock) | Claude, Titan, Llama | Ja | Modellabhängig | Modellabhängig | AWS IAM | Nein |
| [GLM](#glm) | GLM-4, Zhipu, Minimax, Moonshot, Qwen, Z.AI | Ja | Modellabhängig | Modellabhängig | Ja (Minimax/Qwen) | Nein |
| [OpenRouter](#openrouter) | 200+ Modelle von mehreren Anbietern | Ja | Modellabhängig | Modellabhängig | Nein | Nein |
| [Custom Compatible](/de/prx/providers/local-and-coding#custom-compatible) | Jede OpenAI-kompatible API | Ja | Endpunktabhängig | Endpunktabhängig | Nein | Ja |

## Schnellkonfiguration

Anbieter werden in `~/.config/prx/config.toml` (oder `~/.prx/config.toml`) konfiguriert. Setzen Sie mindestens den Standardanbieter und geben Sie einen API-Schlüssel an:

```toml
# Select the default provider and model
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# API key (can also be set via ANTHROPIC_API_KEY env var)
api_key = "sk-ant-..."
```

Für selbstgehostete Anbieter wie Ollama geben Sie den Endpunkt an:

```toml
default_provider = "ollama"
default_model = "llama3:70b"
api_url = "http://localhost:11434"
```

Jeder Anbieter löst seinen API-Schlüssel in folgender Reihenfolge auf:

1. Das `api_key`-Feld in `config.toml`
2. Anbieterspezifische Umgebungsvariable (z.B. `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`)
3. Die generische `API_KEY`-Umgebungsvariable

Siehe [Umgebungsvariablen](/de/prx/config/#environment) für die vollständige Liste unterstützter Variablen.

## Fallback-Ketten mit ReliableProvider

PRX umhüllt Anbieteraufrufe mit einer `ReliableProvider`-Schicht, die Folgendes bietet:

- **Automatische Wiederholung** mit exponentiellem Backoff für vorübergehende Fehler (5xx, 429 Ratenlimits, Netzwerk-Timeouts)
- **Fallback-Ketten** -- wenn der primäre Anbieter fehlschlägt, werden Anfragen automatisch an den nächsten Anbieter in der Kette weitergeleitet
- **Nicht-wiederholbare Fehlererkennung** -- Clientfehler wie ungültige API-Schlüssel (401/403) und unbekannte Modelle (404) schlagen sofort fehl, ohne Wiederholungen zu verschwenden

Konfigurieren Sie die Zuverlässigkeit im `[reliability]`-Abschnitt:

```toml
[reliability]
max_retries = 3
fallback_providers = ["openai", "gemini"]
```

Wenn der primäre Anbieter (z.B. Anthropic) einen vorübergehenden Fehler zurückgibt, wiederholt PRX bis zu `max_retries` Mal mit Backoff. Wenn alle Wiederholungen erschöpft sind, fällt er auf den ersten Fallback-Anbieter zurück. Die Fallback-Kette wird fortgesetzt, bis eine erfolgreiche Antwort vorliegt oder alle Anbieter erschöpft sind.

### Fehlerklassifizierung

Der ReliableProvider klassifiziert Fehler in zwei Kategorien:

- **Wiederholbar**: HTTP 5xx, 429 (Ratenlimit), 408 (Timeout), Netzwerkfehler
- **Nicht wiederholbar**: HTTP 4xx (außer 429/408), ungültige API-Schlüssel, unbekannte Modelle, fehlerhafte Antworten

Nicht wiederholbare Fehler überspringen Wiederholungen und fallen sofort auf den nächsten Anbieter zurück, um verschwendete Latenz zu vermeiden.

## Router-Integration

Für fortgeschrittene Multi-Modell-Setups unterstützt PRX einen heuristischen LLM-Router, der den optimalen Anbieter und das optimale Modell pro Anfrage auswählt, basierend auf:

- **Fähigkeitsbewertung** -- gleicht Abfragekomplexität mit Modellstärken ab
- **Elo-Rating** -- verfolgt die Modellleistung über die Zeit
- **Kostenoptimierung** -- bevorzugt günstigere Modelle für einfache Abfragen
- **Latenzgewichtung** -- berücksichtigt die Antwortzeit
- **KNN-Semantik-Routing** -- verwendet historische Abfrage-Embeddings für ähnlichkeitsbasiertes Routing
- **Automix-Eskalation** -- beginnt mit einem günstigen Modell und eskaliert zu einem Premium-Modell bei geringer Konfidenz

```toml
[router]
enabled = true
knn_enabled = true

[router.automix]
enabled = true
confidence_threshold = 0.7
premium_model_id = "anthropic/claude-sonnet-4-6"
```

Siehe [Router-Konfiguration](/de/prx/router/) für alle Details.

## Anbieterseiten

- [Anthropic (Claude)](#anthropic)
- [OpenAI](#openai)
- [Google Gemini](#google-gemini)
- [OpenAI Codex](/de/prx/providers/local-and-coding#openai-codex)
- [GitHub Copilot](/de/prx/providers/local-and-coding#github-copilot)
- [Ollama](/de/prx/providers/local-and-coding#ollama)
- [AWS Bedrock](#aws-bedrock)
- [GLM (Zhipu / Minimax / Moonshot / Qwen / Z.AI)](#glm)
- [OpenRouter](#openrouter)
- [Custom Compatible Endpoint](/de/prx/providers/local-and-coding#custom-compatible)

---

## Anthropic {#anthropic}

> Zugriff auf Claude-Modelle (Opus, Sonnet, Haiku) über die Anthropic Messages API mit nativer Werkzeugnutzung, Vision, Prompt-Caching und OAuth-Token-Auto-Refresh.

### Voraussetzungen

- Ein Anthropic-API-Schlüssel von [console.anthropic.com](https://console.anthropic.com/), **oder**
- Ein Claude Code OAuth-Token (automatisch erkannt aus `~/.claude/.credentials.json`)

### Schnelleinrichtung

#### 1. API-Schlüssel erhalten

1. Registrieren Sie sich bei [console.anthropic.com](https://console.anthropic.com/)
2. Navigieren Sie zu **API Keys** im Dashboard
3. Klicken Sie auf **Create Key** und kopieren Sie den Schlüssel (beginnt mit `sk-ant-`)

#### 2. Konfigurieren

```toml
[default]
provider = "anthropic"
model = "claude-sonnet-4-20250514"

[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
```

Oder setzen Sie die Umgebungsvariable:

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

#### 3. Überprüfen

```bash
prx doctor models
```

### Verfügbare Modelle

| Modell | Kontext | Vision | Werkzeugnutzung | Hinweise |
|--------|---------|--------|----------|-------|
| `claude-opus-4-20250514` | 200K | Ja | Ja | Leistungsfähigstes, am besten für komplexe Schlussfolgerungen |
| `claude-sonnet-4-20250514` | 200K | Ja | Ja | Beste Balance zwischen Geschwindigkeit und Fähigkeit |
| `claude-haiku-3-5-20241022` | 200K | Ja | Ja | Schnellstes, kosteneffektivstes |
| `claude-sonnet-4-6` | 200K | Ja | Ja | Neueste Sonnet-Version |
| `claude-opus-4-6` | 200K | Ja | Ja | Neueste Opus-Version |

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `api_key` | String | erforderlich | Anthropic-API-Schlüssel (`sk-ant-...`) oder OAuth-Token |
| `api_url` | String | `https://api.anthropic.com` | Benutzerdefinierte API-Basis-URL (für Proxys) |
| `model` | String | `claude-sonnet-4-20250514` | Standardmäßig zu verwendendes Modell |

### Funktionen

#### Natives Tool Calling

PRX sendet Werkzeugdefinitionen im nativen Anthropic-Format mit `input_schema`, wodurch verlustbehaftete OpenAI-zu-Anthropic-Formatkonvertierung vermieden wird. Werkzeugergebnisse werden korrekt als `tool_result`-Inhaltsblöcke verpackt.

#### Vision (Bildanalyse)

In Nachrichten eingebettete Bilder als `[IMAGE:data:image/png;base64,...]`-Marker werden automatisch in Anthropics native `image`-Inhaltsblöcke mit korrektem `media_type` und `source_type` konvertiert. Bilder bis zu 20 MB werden unterstützt (eine Warnung wird bei Payloads über dieser Größe protokolliert).

#### Prompt-Caching

PRX wendet automatisch Anthropics ephemeres Prompt-Caching an, um Kosten und Latenz zu reduzieren:

- **System-Prompts** größer als ~1024 Tokens (3 KB) erhalten einen `cache_control`-Block
- **Gespräche** mit mehr als 4 Nicht-System-Nachrichten haben die letzte Nachricht gecacht
- **Werkzeugdefinitionen** haben das letzte Werkzeug mit `cache_control: ephemeral` markiert

Keine Konfiguration erforderlich; Caching wird transparent angewendet.

#### OAuth-Token-Auto-Refresh

Bei Verwendung von Claude Code-Anmeldedaten führt PRX automatisch folgende Schritte durch:

1. Erkennt gecachte OAuth-Tokens aus `~/.claude/.credentials.json`
2. Erneuert Tokens proaktiv 90 Sekunden vor Ablauf
3. Wiederholt bei 401-Antworten mit einem frischen Token
4. Speichert erneuerte Anmeldedaten zurück auf die Festplatte

Das bedeutet, dass `prx` eine bestehende Claude Code-Anmeldung ohne zusätzliche Konfiguration nutzen kann.

#### Claude Code-Integration

PRX erkennt folgende Anthropic-Authentifizierungsquellen:

| Quelle | Erkennung |
|--------|-----------|
| Direkter API-Schlüssel | `sk-ant-api-...`-Präfix, gesendet über `x-api-key`-Header |
| OAuth-Setup-Token | `sk-ant-oat01-...`-Präfix, gesendet über `Authorization: Bearer` mit `anthropic-beta`-Header |
| Claude Code gecachte Anmeldedaten | `~/.claude/.credentials.json` mit `access_token` + `refresh_token` |
| Umgebungsvariable | `ANTHROPIC_API_KEY` |

#### Benutzerdefinierte Basis-URL

Um über einen Proxy oder alternativen Endpunkt zu routen:

```toml
[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
api_url = "https://my-proxy.example.com"
```

### Anbieter-Aliase

Die folgenden Namen werden alle zum Anthropic-Anbieter aufgelöst:

- `anthropic`
- `claude-code`
- `claude-cli`

### Fehlerbehebung

#### "Anthropic credentials not set"

PRX konnte keine Authentifizierung finden. Stellen Sie sicher, dass eine der folgenden Optionen konfiguriert ist:

1. `ANTHROPIC_API_KEY`-Umgebungsvariable
2. `api_key` in `config.toml` unter `[providers.anthropic]`
3. Eine gültige `~/.claude/.credentials.json` von Claude Code

#### 401 Unauthorized

- **API-Schlüssel**: Überprüfen Sie, dass er mit `sk-ant-api-` beginnt und nicht abgelaufen ist
- **OAuth-Token**: Führen Sie `prx auth login --provider anthropic` zur Neuauthentifizierung aus, oder starten Sie Claude Code neu, um das Token zu erneuern
- **Proxy-Problem**: Wenn Sie eine benutzerdefinierte `api_url` verwenden, bestätigen Sie, dass der Proxy den `x-api-key`- oder `Authorization`-Header korrekt weiterleitet

#### Bild-Payload zu groß

Anthropic empfiehlt Bilder unter 20 MB in base64-kodierter Form. Verkleinern oder komprimieren Sie große Bilder vor dem Senden.

#### Prompt-Caching funktioniert nicht

Caching ist automatisch, erfordert aber:
- System-Prompt > 3 KB, um System-Level-Caching auszulösen
- Mehr als 4 Nicht-System-Nachrichten, um Gesprächs-Caching auszulösen
- API-Version `2023-06-01` (automatisch von PRX gesetzt)

---

## OpenAI {#openai}

> Zugriff auf GPT-Modelle über die OpenAI Chat Completions API mit nativem Function Calling, Vision und Unterstützung für Reasoning-Modelle.

### Voraussetzungen

- Ein OpenAI-API-Schlüssel von [platform.openai.com](https://platform.openai.com/)

### Schnelleinrichtung

#### 1. API-Schlüssel erhalten

1. Registrieren Sie sich bei [platform.openai.com](https://platform.openai.com/)
2. Navigieren Sie zu **API Keys** in der linken Seitenleiste
3. Klicken Sie auf **Create new secret key** und kopieren Sie ihn (beginnt mit `sk-`)

#### 2. Konfigurieren

```toml
[default]
provider = "openai"
model = "gpt-4o"

[providers.openai]
api_key = "${OPENAI_API_KEY}"
```

Oder setzen Sie die Umgebungsvariable:

```bash
export OPENAI_API_KEY="sk-..."
```

#### 3. Überprüfen

```bash
prx doctor models
```

### Verfügbare Modelle

| Modell | Kontext | Vision | Werkzeugnutzung | Hinweise |
|--------|---------|--------|----------|-------|
| `gpt-4o` | 128K | Ja | Ja | Bestes Allzweck-Modell |
| `gpt-4o-mini` | 128K | Ja | Ja | Kleiner, schneller, günstiger |
| `gpt-4-turbo` | 128K | Ja | Ja | Vorherige Generation Flaggschiff |
| `o3` | 128K | Ja | Ja | Reasoning-Modell |
| `o4-mini` | 128K | Ja | Ja | Kleineres Reasoning-Modell |
| `gpt-4` | 8K | Nein | Ja | Original GPT-4 |

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `api_key` | String | erforderlich | OpenAI-API-Schlüssel (`sk-...`) |
| `api_url` | String | `https://api.openai.com/v1` | Benutzerdefinierte API-Basis-URL |
| `model` | String | `gpt-4o` | Standardmäßig zu verwendendes Modell |

### Funktionen

#### Natives Function Calling

PRX sendet Werkzeuge im nativen OpenAI `function`-Format. Werkzeugdefinitionen umfassen `name`, `description` und `parameters` (JSON Schema). Der Anbieter unterstützt `tool_choice: "auto"` für automatische Werkzeugauswahl.

#### Vision

Visionsfähige Modelle (GPT-4o, GPT-4o-mini) können Bilder analysieren, die im Gespräch enthalten sind. Bilder werden inline über das Standard-Nachrichtenformat gesendet.

#### Reasoning-Modell-Unterstützung

Für Reasoning-Modelle (o1, o3, o4-mini) behandelt PRX automatisch den `reasoning_content`-Fallback. Wenn das Modell die Ausgabe in `reasoning_content` statt `content` zurückgibt, extrahiert PRX den Reasoning-Text transparent.

#### Multi-Turn-Gespräche

Der vollständige Gesprächsverlauf wird beibehalten und an die API gesendet, einschließlich System-Prompts, Benutzernachrichten, Assistentenantworten und Werkzeugaufruf-/Ergebnispaaren im nativen strukturierten Format von OpenAI.

#### Benutzerdefinierte Basis-URL

Für die Nutzung eines Proxys, Azure OpenAI oder eines OpenAI-kompatiblen Endpunkts:

```toml
[providers.openai]
api_key = "${OPENAI_API_KEY}"
api_url = "https://my-proxy.example.com/v1"
```

#### Verbindungsaufwärmung

Beim Start sendet PRX eine leichtgewichtige `GET /models`-Anfrage, um TLS und HTTP/2-Verbindungspooling aufzubauen und die Latenz bei der ersten echten Anfrage zu reduzieren.

### Fehlerbehebung

#### "OpenAI API key not set"

Setzen Sie die Umgebungsvariable `OPENAI_API_KEY` oder fügen Sie `api_key` zu `[providers.openai]` in Ihrer `config.toml` hinzu.

#### 429 Rate Limit

OpenAI erzwingt Token- und Anfragelimits pro Minute. Lösungen:
- Warten und wiederholen (PRX behandelt dies automatisch mit dem Reliable-Provider-Wrapper)
- OpenAI-Plan upgraden für höhere Ratenlimits
- `fallback_providers` verwenden, um bei Ratenbegrenzung auf einen anderen Anbieter auszuweichen

#### Leere Antwort von Reasoning-Modellen

Wenn Sie o1/o3/o4-mini verwenden und leere Antworten erhalten, ist dies erwartetes Verhalten, wenn die Ausgabe des Modells vollständig in `reasoning_content` liegt. PRX fällt automatisch auf `reasoning_content` zurück, wenn `content` leer ist.

---

## Google Gemini {#google-gemini}

> Zugriff auf Gemini-Modelle über die Google Generative Language API mit Unterstützung für API-Schlüssel, Gemini CLI OAuth-Tokens und lange Kontextfenster bis zu 2M Tokens.

### Voraussetzungen

- Ein Google AI Studio API-Schlüssel von [aistudio.google.com](https://aistudio.google.com/app/apikey), **oder**
- Gemini CLI installiert und authentifiziert (`gemini`-Befehl), **oder**
- Eine `GEMINI_API_KEY`- oder `GOOGLE_API_KEY`-Umgebungsvariable

### Schnelleinrichtung

#### 1. API-Schlüssel erhalten

**Option A: API-Schlüssel (empfohlen für die meisten Benutzer)**

1. Besuchen Sie [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Klicken Sie auf **Create API key**
3. Kopieren Sie den Schlüssel

**Option B: Gemini CLI (Zero-Config für bestehende Benutzer)**

Wenn Sie bereits die Gemini CLI verwenden, erkennt PRX automatisch Ihr OAuth-Token aus `~/.gemini/oauth_creds.json`. Keine zusätzliche Konfiguration erforderlich.

#### 2. Konfigurieren

```toml
[default]
provider = "gemini"
model = "gemini-2.5-flash"

[providers.gemini]
api_key = "${GEMINI_API_KEY}"
```

Oder setzen Sie die Umgebungsvariable:

```bash
export GEMINI_API_KEY="AIza..."
```

#### 3. Überprüfen

```bash
prx doctor models
```

### Verfügbare Modelle

| Modell | Kontext | Vision | Werkzeugnutzung | Hinweise |
|--------|---------|--------|----------|-------|
| `gemini-2.5-pro` | 1M | Ja | Ja | Leistungsfähigstes Gemini-Modell |
| `gemini-2.5-flash` | 1M | Ja | Ja | Schnell und kosteneffektiv |
| `gemini-2.0-flash` | 1M | Ja | Ja | Vorherige Generation Flash |
| `gemini-1.5-pro` | 2M | Ja | Ja | Längstes Kontextfenster |
| `gemini-1.5-flash` | 1M | Ja | Ja | Vorherige Generation |

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `api_key` | String | optional | Google AI API-Schlüssel (`AIza...`) |
| `model` | String | `gemini-2.5-flash` | Standardmäßig zu verwendendes Modell |

### Funktionen

#### Mehrere Authentifizierungsmethoden

PRX löst Gemini-Anmeldedaten in dieser Prioritätsreihenfolge auf:

| Priorität | Quelle | Funktionsweise |
|----------|--------|--------------|
| 1 | Expliziter API-Schlüssel in der Konfiguration | Gesendet als `?key=`-Abfrageparameter zur öffentlichen API |
| 2 | `GEMINI_API_KEY`-Umgebungsvariable | Wie oben |
| 3 | `GOOGLE_API_KEY`-Umgebungsvariable | Wie oben |
| 4 | Gemini CLI OAuth-Token | Gesendet als `Authorization: Bearer` zur internen Code Assist API |

#### Gemini CLI OAuth-Integration

Wenn Sie sich mit der Gemini CLI (`gemini`-Befehl) authentifiziert haben, führt PRX automatisch folgende Schritte durch:

1. Liest `~/.gemini/oauth_creds.json`
2. Prüft Token-Ablauf (überspringt abgelaufene Tokens mit einer Warnung)
3. Leitet Anfragen an Googles interne Code Assist API (`cloudcode-pa.googleapis.com`) im korrekten Envelope-Format weiter

Das bedeutet, bestehende Gemini CLI-Benutzer können PRX ohne zusätzliche Einrichtung nutzen.

#### Lange Kontextfenster

Gemini-Modelle unterstützen extrem lange Kontextfenster (bis zu 2M Tokens für Gemini 1.5 Pro). PRX setzt `maxOutputTokens` standardmäßig auf 8192. Der vollständige Gesprächsverlauf wird als `contents` mit korrekter Rollenzuordnung (`user`/`model`) gesendet.

#### System-Instruktionen

System-Prompts werden über Geminis natives `systemInstruction`-Feld gesendet (nicht als reguläre Nachricht), was sicherstellt, dass sie korrekt vom Modell behandelt werden.

#### Automatische Modellnamen-Formatierung

PRX fügt automatisch `models/` vor Modellnamen hinzu, wenn nötig. Sowohl `gemini-2.5-flash` als auch `models/gemini-2.5-flash` funktionieren korrekt.

### Anbieter-Aliase

Die folgenden Namen werden alle zum Gemini-Anbieter aufgelöst:

- `gemini`
- `google`
- `google-gemini`

### Fehlerbehebung

#### "Gemini API key not found"

PRX konnte keine Authentifizierung finden. Optionen:

1. `GEMINI_API_KEY`-Umgebungsvariable setzen
2. Die `gemini`-CLI zur Authentifizierung ausführen (Tokens werden automatisch wiederverwendet)
3. Einen API-Schlüssel von [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) holen
4. `prx onboard` für interaktive Konfiguration ausführen

#### "400 Bad Request: API key not valid" mit Gemini CLI

Dies tritt auf, wenn OAuth-Tokens von der Gemini CLI an den öffentlichen API-Endpunkt gesendet werden. PRX behandelt dies, indem OAuth-Tokens automatisch an den internen `cloudcode-pa.googleapis.com`-Endpunkt weitergeleitet werden. Wenn Sie diesen Fehler sehen, stellen Sie sicher, dass Sie die neueste Version von PRX verwenden.

#### "Gemini CLI OAuth token expired"

Führen Sie die `gemini`-CLI erneut aus, um Ihr Token zu erneuern. PRX erneuert Gemini CLI-Tokens nicht automatisch (im Gegensatz zu Anthropic OAuth-Tokens).

#### 403 Forbidden

Ihr API-Schlüssel hat möglicherweise nicht die Generative Language API aktiviert. Gehen Sie zur [Google Cloud Console](https://console.cloud.google.com/) und aktivieren Sie die **Generative Language API** für Ihr Projekt.

---

## AWS Bedrock {#aws-bedrock}

> Zugriff auf Foundation-Modelle (Claude, Titan, Llama, Mistral und mehr) über die AWS Bedrock Converse API mit SigV4-Authentifizierung, nativem Tool Calling und Prompt-Caching.

### Voraussetzungen

- Ein AWS-Konto mit aktiviertem Bedrock-Modellzugriff
- AWS-Anmeldedaten (Access Key ID + Secret Access Key) mit `bedrock:InvokeModel`-Berechtigungen

### Schnelleinrichtung

#### 1. Modellzugriff aktivieren

1. Öffnen Sie die [AWS Bedrock-Konsole](https://console.aws.amazon.com/bedrock/)
2. Navigieren Sie zu **Model access** in der linken Seitenleiste
3. Beantragen Sie Zugriff auf die gewünschten Modelle (z.B. Anthropic Claude, Meta Llama)

#### 2. AWS-Anmeldedaten konfigurieren

```bash
export AWS_ACCESS_KEY_ID="AKIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_REGION="us-east-1"  # optional, defaults to us-east-1
```

#### 3. PRX konfigurieren

```toml
[default]
provider = "bedrock"
model = "anthropic.claude-sonnet-4-20250514-v1:0"
```

#### 4. Überprüfen

```bash
prx doctor models
```

### Verfügbare Modelle

Modell-IDs folgen dem Bedrock-Format `<provider>.<model>-<version>`:

| Modell-ID | Anbieter | Kontext | Vision | Werkzeugnutzung | Hinweise |
|----------|----------|---------|--------|----------|-------|
| `anthropic.claude-sonnet-4-20250514-v1:0` | Anthropic | 200K | Ja | Ja | Claude Sonnet 4 |
| `anthropic.claude-sonnet-4-6-v1:0` | Anthropic | 200K | Ja | Ja | Neuestes Claude Sonnet |
| `anthropic.claude-opus-4-6-v1:0` | Anthropic | 200K | Ja | Ja | Claude Opus |
| `anthropic.claude-3-5-haiku-20241022-v1:0` | Anthropic | 200K | Ja | Ja | Schnelles Claude-Modell |
| `meta.llama3-1-70b-instruct-v1:0` | Meta | 128K | Nein | Ja | Llama 3.1 70B |
| `mistral.mistral-large-2407-v1:0` | Mistral | 128K | Nein | Ja | Mistral Large |
| `amazon.titan-text-premier-v1:0` | Amazon | 32K | Nein | Nein | Amazon Titan |

Prüfen Sie die [AWS Bedrock-Dokumentation](https://docs.aws.amazon.com/bedrock/latest/userguide/models-supported.html) für die vollständige Liste der verfügbaren Modelle in Ihrer Region.

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `model` | String | erforderlich | Bedrock-Modell-ID (z.B. `anthropic.claude-sonnet-4-6`) |

Die Authentifizierung erfolgt ausschließlich über AWS-Umgebungsvariablen:

| Umgebungsvariable | Erforderlich | Beschreibung |
|---------------------|----------|-------------|
| `AWS_ACCESS_KEY_ID` | Ja | AWS Access Key ID |
| `AWS_SECRET_ACCESS_KEY` | Ja | AWS Secret Access Key |
| `AWS_SESSION_TOKEN` | Nein | Temporäres Sitzungstoken (für angenommene Rollen) |
| `AWS_REGION` | Nein | AWS-Region (Standard: `us-east-1`) |
| `AWS_DEFAULT_REGION` | Nein | Fallback-Region, wenn `AWS_REGION` nicht gesetzt ist |

### Funktionen

#### Abhängigkeitsfreies SigV4-Signing

PRX implementiert AWS SigV4-Anfragensignierung nur mit `hmac`- und `sha2`-Crates, ohne Abhängigkeit vom AWS SDK. Dies hält die Binärdatei klein und vermeidet SDK-Versionskonflikte. Die Signierung umfasst:

- HMAC-SHA256-Schlüsselableitungskette
- Kanonische Anfragekonstruktion mit sortierten Headern
- `x-amz-security-token`-Unterstützung für temporäre Anmeldedaten

#### Converse API

PRX verwendet Bedrocks Converse API (nicht die Legacy InvokeModel API), die Folgendes bietet:
- Ein einheitliches Nachrichtenformat über alle Modellanbieter hinweg
- Strukturiertes Tool Calling mit `toolUse`- und `toolResult`-Blöcken
- System-Prompt-Unterstützung
- Konsistentes Antwortformat

#### Natives Tool Calling

Werkzeuge werden im nativen Bedrock-`toolConfig`-Format mit `toolSpec`-Definitionen einschließlich `name`, `description` und `inputSchema` gesendet. Werkzeugergebnisse werden als `toolResult`-Inhaltsblöcke innerhalb von `user`-Nachrichten verpackt.

#### Prompt-Caching

PRX wendet Bedrocks Prompt-Caching-Heuristiken an (unter Verwendung derselben Schwellenwerte wie beim Anthropic-Anbieter):
- System-Prompts > 3 KB erhalten einen `cachePoint`-Block
- Gespräche mit > 4 Nicht-System-Nachrichten haben die letzte Nachricht mit einem `cachePoint` annotiert

#### URL-Kodierung für Modell-IDs

Bedrock-Modell-IDs mit Doppelpunkten (z.B. `v1:0`) erfordern besondere Behandlung. PRX:
- Sendet rohe Doppelpunkte in der HTTP-URL (wie reqwest es tut)
- Kodiert Doppelpunkte als `%3A` in der kanonischen URI für SigV4-Signierung
- Dieser duale Ansatz stellt sicher, dass sowohl HTTP-Routing als auch Signaturverifizierung erfolgreich sind

### Anbieter-Aliase

Die folgenden Namen werden zum Bedrock-Anbieter aufgelöst:

- `bedrock`
- `aws-bedrock`

### Fehlerbehebung

#### "AWS Bedrock credentials not set"

Stellen Sie sicher, dass sowohl `AWS_ACCESS_KEY_ID` als auch `AWS_SECRET_ACCESS_KEY` als Umgebungsvariablen gesetzt sind. PRX liest nicht aus `~/.aws/credentials` oder `~/.aws/config`.

#### 403 AccessDeniedException

Häufige Ursachen:
- Der IAM-Benutzer/-Rolle hat keine `bedrock:InvokeModel`-Berechtigung
- Sie haben keinen Zugriff auf das Modell in der Bedrock-Konsole beantragt
- Das Modell ist in Ihrer konfigurierten Region nicht verfügbar

#### SignatureDoesNotMatch

Dies deutet normalerweise auf Zeitabweichung hin. Stellen Sie sicher, dass Ihre Systemuhr synchronisiert ist:
```bash
# Linux
sudo ntpdate pool.ntp.org
# macOS
sudo sntp -sS pool.ntp.org
```

#### Modell nicht in Region verfügbar

Nicht alle Modelle sind in allen Regionen verfügbar. Prüfen Sie die [Bedrock-Modellverfügbarkeitsmatrix](https://docs.aws.amazon.com/bedrock/latest/userguide/models-regions.html) und passen Sie `AWS_REGION` entsprechend an.

#### Verwendung temporärer Anmeldedaten (STS)

Wenn Sie AWS STS (angenommene Rollen, SSO) verwenden, setzen Sie alle drei Variablen:
```bash
export AWS_ACCESS_KEY_ID="ASIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_SESSION_TOKEN="..."
```

Das Sitzungstoken wird automatisch in die SigV4-Signatur als `x-amz-security-token`-Header einbezogen.

---

## GLM (Zhipu AI) {#glm}

> Zugriff auf Zhipu GLM-Modelle und eine Familie chinesischer KI-Anbieter über eine vereinheitlichte Konfiguration. Enthält Aliase für Minimax, Moonshot (Kimi), Qwen (DashScope) und Z.AI.

### Voraussetzungen

- Ein Zhipu AI API-Schlüssel von [open.bigmodel.cn](https://open.bigmodel.cn/) (für GLM-Modelle), **oder**
- API-Schlüssel für den jeweiligen Anbieter, den Sie nutzen möchten (Minimax, Moonshot, Qwen usw.)

### Schnelleinrichtung

#### 1. API-Schlüssel erhalten

1. Registrieren Sie sich bei [open.bigmodel.cn](https://open.bigmodel.cn/)
2. Navigieren Sie zum API-Keys-Bereich
3. Erstellen Sie einen neuen Schlüssel (Format: `id.secret`)

#### 2. Konfigurieren

```toml
[default]
provider = "glm"
model = "glm-4-plus"

[providers.glm]
api_key = "${GLM_API_KEY}"
```

Oder setzen Sie die Umgebungsvariable:

```bash
export GLM_API_KEY="abc123.secretXYZ"
```

#### 3. Überprüfen

```bash
prx doctor models
```

### Verfügbare Modelle

#### GLM-Modelle

| Modell | Kontext | Vision | Werkzeugnutzung | Hinweise |
|--------|---------|--------|----------|-------|
| `glm-4-plus` | 128K | Ja | Ja | Leistungsfähigstes GLM-Modell |
| `glm-4` | 128K | Ja | Ja | Standard GLM-4 |
| `glm-4-flash` | 128K | Ja | Ja | Schnell und kosteneffektiv |
| `glm-4v` | 128K | Ja | Ja | Vision-optimiert |

#### Aliased-Anbieter

PRX unterstützt auch diese Anbieter als Aliase, die über die OpenAI-kompatible Schnittstelle geroutet werden:

| Anbieter | Aliasnamen | Basis-URL | Schlüsselmodelle |
|----------|-------------|----------|------------|
| **Minimax** | `minimax`, `minimax-intl`, `minimax-cn` | `api.minimax.io/v1` (intl), `api.minimaxi.com/v1` (CN) | `MiniMax-Text-01`, `abab6.5s` |
| **Moonshot** | `moonshot`, `kimi`, `moonshot-intl`, `kimi-cn` | `api.moonshot.ai/v1` (intl), `api.moonshot.cn/v1` (CN) | `moonshot-v1-128k`, `moonshot-v1-32k` |
| **Qwen** | `qwen`, `dashscope`, `qwen-intl`, `qwen-us` | `dashscope.aliyuncs.com` (CN), `dashscope-intl.aliyuncs.com` (intl) | `qwen-max`, `qwen-plus`, `qwen-turbo` |
| **Z.AI** | `zai`, `z.ai`, `zai-cn` | `api.z.ai/api/coding/paas/v4` (global), `open.bigmodel.cn/api/coding/paas/v4` (CN) | Z.AI Coding-Modelle |

### Konfigurationsreferenz

#### GLM (Nativer Anbieter)

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `api_key` | String | erforderlich | GLM-API-Schlüssel im `id.secret`-Format |
| `model` | String | erforderlich | GLM-Modellname |

#### Aliased-Anbieter (OpenAI-kompatibel)

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `api_key` | String | erforderlich | Anbieterspezifischer API-Schlüssel |
| `api_url` | String | automatisch erkannt | Überschreibung der Standard-Basis-URL |
| `model` | String | erforderlich | Modellname |

### Funktionen

#### JWT-Authentifizierung

GLM verwendet JWT-basierte Authentifizierung anstelle einfacher API-Schlüssel. PRX führt automatisch folgende Schritte durch:

1. Aufteilen des API-Schlüssels in `id`- und `secret`-Komponenten
2. Generierung eines JWT-Tokens mit:
   - Header: `{"alg":"HS256","typ":"JWT","sign_type":"SIGN"}`
   - Payload: `{"api_key":"<id>","exp":<expiry_ms>,"timestamp":<now_ms>}`
   - Signatur: HMAC-SHA256 mit dem Geheimschlüssel
3. Caching des JWT für 3 Minuten (Token läuft nach 3,5 Minuten ab)
4. Senden als `Authorization: Bearer <jwt>`

#### Regionale Endpunkte

Die meisten Aliased-Anbieter bieten sowohl internationale als auch Festlandchina-Endpunkte:

```toml
# International (default for most)
provider = "moonshot-intl"

# China mainland
provider = "moonshot-cn"

# Explicit regional variants
provider = "qwen-us"      # US region
provider = "qwen-intl"    # International
provider = "qwen-cn"      # China mainland
```

#### Minimax OAuth-Unterstützung

Minimax unterstützt OAuth-Token-Authentifizierung:

```bash
export MINIMAX_OAUTH_TOKEN="..."
export MINIMAX_OAUTH_REFRESH_TOKEN="..."
```

Setzen Sie `provider = "minimax-oauth"` oder `provider = "minimax-oauth-cn"`, um OAuth statt API-Schlüssel-Authentifizierung zu verwenden.

#### Qwen OAuth- und Coding-Modi

Qwen bietet zusätzliche Zugriffsmodi:

- **Qwen OAuth**: `provider = "qwen-oauth"` oder `provider = "qwen-code"` für OAuth-basierten Zugriff
- **Qwen Coding**: `provider = "qwen-coding"` oder `provider = "dashscope-coding"` für den Coding-spezialisierten API-Endpunkt

### Anbieter-Aliase-Referenz

| Alias | Löst auf zu | Endpunkt |
|-------|-------------|----------|
| `glm`, `zhipu`, `glm-global`, `zhipu-global` | GLM (global) | `api.z.ai/api/paas/v4` |
| `glm-cn`, `zhipu-cn`, `bigmodel` | GLM (CN) | `open.bigmodel.cn/api/paas/v4` |
| `minimax`, `minimax-intl`, `minimax-global` | MiniMax (intl) | `api.minimax.io/v1` |
| `minimax-cn`, `minimaxi` | MiniMax (CN) | `api.minimaxi.com/v1` |
| `moonshot`, `kimi`, `moonshot-cn`, `kimi-cn` | Moonshot (CN) | `api.moonshot.cn/v1` |
| `moonshot-intl`, `kimi-intl`, `kimi-global` | Moonshot (intl) | `api.moonshot.ai/v1` |
| `qwen`, `dashscope`, `qwen-cn` | Qwen (CN) | `dashscope.aliyuncs.com` |
| `qwen-intl`, `dashscope-intl` | Qwen (intl) | `dashscope-intl.aliyuncs.com` |
| `qwen-us`, `dashscope-us` | Qwen (US) | `dashscope-us.aliyuncs.com` |
| `zai`, `z.ai` | Z.AI (global) | `api.z.ai/api/coding/paas/v4` |
| `zai-cn`, `z.ai-cn` | Z.AI (CN) | `open.bigmodel.cn/api/coding/paas/v4` |

### Fehlerbehebung

#### "GLM API key not set or invalid format"

Der GLM-API-Schlüssel muss im `id.secret`-Format vorliegen (enthält genau einen Punkt). Überprüfen Sie Ihr Schlüsselformat:
```
abc123.secretXYZ  # correct
abc123secretXYZ   # wrong - missing dot
```

#### JWT-Generierung schlägt fehl

Stellen Sie sicher, dass Ihre Systemuhr genau ist. JWT-Tokens enthalten einen Zeitstempel und laufen nach 3,5 Minuten ab.

#### MiniMax "role: system" abgelehnt

MiniMax akzeptiert keine `role: system`-Nachrichten. PRX führt automatisch den System-Nachrichteninhalt mit der ersten Benutzernachricht zusammen, wenn MiniMax-Anbieter verwendet werden.

#### Qwen/DashScope-Timeout

Qwens DashScope-API erfordert HTTP/1.1 (nicht HTTP/2). PRX erzwingt automatisch HTTP/1.1 für DashScope-Endpunkte. Wenn Sie Timeouts erleben, stellen Sie sicher, dass Ihr Netzwerk HTTP/1.1-Verbindungen zulässt.

#### Regionale Endpunkt-Fehler

Wenn Sie Verbindungsfehler erhalten, versuchen Sie zwischen regionalen Endpunkten zu wechseln:
- China-Benutzer: `*-cn`-Varianten verwenden
- Internationale Benutzer: `*-intl`- oder Basisvarianten verwenden
- US-basierte Benutzer: `qwen-us` für Qwen versuchen

---

## OpenRouter {#openrouter}

> Zugriff auf 200+ Modelle von mehreren Anbietern (OpenAI, Anthropic, Google, Meta, Mistral und mehr) über einen einzigen API-Schlüssel und eine vereinheitlichte Schnittstelle.

### Voraussetzungen

- Ein OpenRouter-API-Schlüssel von [openrouter.ai](https://openrouter.ai/)

### Schnelleinrichtung

#### 1. API-Schlüssel erhalten

1. Registrieren Sie sich bei [openrouter.ai](https://openrouter.ai/)
2. Gehen Sie zu **Keys** in Ihrem Dashboard
3. Klicken Sie auf **Create Key** und kopieren Sie ihn (beginnt mit `sk-or-`)

#### 2. Konfigurieren

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[providers.openrouter]
api_key = "${OPENROUTER_API_KEY}"
```

Oder setzen Sie die Umgebungsvariable:

```bash
export OPENROUTER_API_KEY="sk-or-..."
```

#### 3. Überprüfen

```bash
prx doctor models
```

### Verfügbare Modelle

OpenRouter bietet Zugriff auf Hunderte von Modellen. Einige beliebte Optionen:

| Modell | Anbieter | Kontext | Vision | Werkzeugnutzung | Hinweise |
|--------|----------|---------|--------|----------|-------|
| `anthropic/claude-sonnet-4` | Anthropic | 200K | Ja | Ja | Claude Sonnet 4 |
| `anthropic/claude-opus-4` | Anthropic | 200K | Ja | Ja | Claude Opus 4 |
| `openai/gpt-4o` | OpenAI | 128K | Ja | Ja | GPT-4o |
| `openai/o3` | OpenAI | 128K | Ja | Ja | Reasoning-Modell |
| `google/gemini-2.5-pro` | Google | 1M | Ja | Ja | Gemini Pro |
| `google/gemini-2.5-flash` | Google | 1M | Ja | Ja | Gemini Flash |
| `meta-llama/llama-3.1-405b-instruct` | Meta | 128K | Nein | Ja | Größtes offenes Modell |
| `deepseek/deepseek-chat` | DeepSeek | 128K | Nein | Ja | DeepSeek V3 |
| `mistralai/mistral-large` | Mistral | 128K | Nein | Ja | Mistral Large |
| `x-ai/grok-2` | xAI | 128K | Nein | Ja | Grok 2 |

Die vollständige Modellliste finden Sie unter [openrouter.ai/models](https://openrouter.ai/models).

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `api_key` | String | erforderlich | OpenRouter-API-Schlüssel (`sk-or-...`) |
| `model` | String | erforderlich | Modell-ID im `provider/model`-Format |

### Funktionen

#### Vereinheitlichter Multi-Anbieter-Zugriff

Mit einem einzigen OpenRouter-API-Schlüssel können Sie auf Modelle von OpenAI, Anthropic, Google, Meta, Mistral, Cohere und vielen weiteren zugreifen. Dies macht die Verwaltung mehrerer API-Schlüssel überflüssig.

#### OpenAI-kompatible API

OpenRouter stellt eine OpenAI-kompatible Chat Completions API unter `https://openrouter.ai/api/v1/chat/completions` bereit. PRX sendet Anfragen mit:

- `Authorization: Bearer <key>` für die Authentifizierung
- `HTTP-Referer: https://github.com/theonlyhennygod/prx` für die App-Identifikation
- `X-Title: PRX` für die App-Namens-Zuordnung

#### Natives Tool Calling

Werkzeuge werden im nativen Function-Calling-Format von OpenAI gesendet. Der Anbieter unterstützt `tool_choice: "auto"` und behandelt strukturierte Werkzeugaufruf-Antworten korrekt, einschließlich `tool_call_id`-Zuordnung für Multi-Turn-Werkzeuginteraktionen.

#### Multi-Turn-Gesprächsverlauf

Der vollständige Gesprächsverlauf wird mit korrekter strukturierter Formatierung beibehalten:
- Assistentnachrichten mit Werkzeugaufrufen werden mit `tool_calls`-Arrays serialisiert
- Werkzeugergebnis-Nachrichten enthalten `tool_call_id`-Referenzen
- System-, Benutzer- und Assistentnachrichten werden direkt durchgereicht

#### Verbindungsaufwärmung

Beim Start sendet PRX eine leichtgewichtige Anfrage an `https://openrouter.ai/api/v1/auth/key`, um den API-Schlüssel zu verifizieren und TLS/HTTP2-Verbindungspooling aufzubauen.

#### Modell-Routing

OpenRouter unterstützt Modell-Routing und Fallback auf API-Ebene. Sie können auch PRXs eingebaute `fallback_providers` für clientseitiges Fallback verwenden:

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[reliability]
fallback_providers = ["openai"]
```

### Standardanbieter

OpenRouter ist PRXs Standardanbieter. Wenn kein `provider` in Ihrer Konfiguration angegeben ist, verwendet PRX standardmäßig OpenRouter.

### Fehlerbehebung

#### "OpenRouter API key not set"

Setzen Sie die Umgebungsvariable `OPENROUTER_API_KEY` oder fügen Sie `api_key` unter `[providers.openrouter]` in Ihrer `config.toml` hinzu. Sie können auch `prx onboard` für die interaktive Einrichtung ausführen.

#### 402 Payment Required

Ihr OpenRouter-Konto hat unzureichendes Guthaben. Laden Sie Guthaben unter [openrouter.ai/credits](https://openrouter.ai/credits) auf.

#### Modellspezifische Fehler

Verschiedene Modelle auf OpenRouter haben unterschiedliche Fähigkeiten und Ratenlimits. Wenn ein bestimmtes Modell Fehler zurückgibt:
- Prüfen Sie, ob das Modell Tool Calling unterstützt (nicht alle tun das)
- Überprüfen Sie, ob das Modell nicht auf OpenRouter veraltet ist
- Versuchen Sie eine andere Modellvariante

#### Langsame Antworten

OpenRouter leitet an den zugrunde liegenden Anbieter weiter. Die Antwortzeit hängt ab von:
- Der aktuellen Auslastung des Modellanbieters
- Ihrer geografischen Entfernung zum Anbieter
- Der Modellgröße und Kontextlänge

Erwägen Sie die Verwendung von `fallback_providers`, um bei Langsamkeit von OpenRouter auf eine direkte Anbieterverbindung auszuweichen.

#### Ratenbegrenzung

OpenRouter hat eigene Ratenlimits zusätzlich zu den Limits des zugrunde liegenden Anbieters. Bei Ratenbegrenzung:
- Prüfen Sie Ihre Nutzung unter [openrouter.ai/usage](https://openrouter.ai/usage)
- Upgraden Sie Ihren Plan für höhere Limits
- Verwenden Sie PRXs Reliable-Provider-Wrapper für automatische Wiederholung mit Backoff
