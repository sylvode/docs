---
title: Lokale & Coding-Anbieter
---

# Lokale & Coding-Anbieter

---

## Ollama {#ollama}

> LLMs lokal oder auf selbstgehosteter Infrastruktur mit Ollama betreiben. Unterstützt Vision, natives Tool Calling, Reasoning-Modelle und optionales Cloud-Routing über Ollama Cloud.

### Voraussetzungen

- [Ollama](https://ollama.com/) installiert und lokal laufend, **oder**
- Eine entfernte Ollama-Instanz mit Netzwerkzugriff

### Schnelleinrichtung

#### 1. Ollama installieren

```bash
# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh

# Start the server
ollama serve
```

#### 2. Ein Modell herunterladen

```bash
ollama pull qwen3
```

#### 3. Konfigurieren

```toml
[default]
provider = "ollama"
model = "qwen3"
```

Für die lokale Nutzung ist kein API-Schlüssel erforderlich.

#### 4. Überprüfen

```bash
prx doctor models
```

### Verfügbare Modelle

Jedes über Ollama verfügbare Modell kann verwendet werden. Beliebte Optionen:

| Modell | Parameter | Vision | Werkzeugnutzung | Hinweise |
|--------|-----------|--------|----------|-------|
| `qwen3` | 8B | Nein | Ja | Hervorragendes mehrsprachiges Coding-Modell |
| `qwen2.5-coder` | 7B | Nein | Ja | Spezialisiert auf Code |
| `llama3.1` | 8B/70B/405B | Nein | Ja | Metas offene Modellfamilie |
| `mistral-nemo` | 12B | Nein | Ja | Effizientes Reasoning |
| `deepseek-r1` | 7B/14B/32B | Nein | Ja | Reasoning-Modell |
| `llava` | 7B/13B | Ja | Nein | Vision + Sprache |
| `gemma2` | 9B/27B | Nein | Ja | Googles offenes Modell |
| `codellama` | 7B/13B/34B | Nein | Nein | Code-spezialisiertes Llama |

Führen Sie `ollama list` aus, um Ihre installierten Modelle zu sehen.

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `api_key` | String | optional | API-Schlüssel für entfernte/Cloud-Ollama-Instanzen |
| `api_url` | String | `http://localhost:11434` | Ollama-Server-Basis-URL |
| `model` | String | erforderlich | Modellname (z.B. `qwen3`, `llama3.1:70b`) |
| `reasoning` | bool | optional | `think`-Modus für Reasoning-Modelle aktivieren |

### Funktionen

#### Zero-Config für lokale Nutzung

Beim lokalen Betrieb von Ollama ist kein API-Schlüssel oder spezielle Konfiguration nötig. PRX verbindet sich automatisch mit `http://localhost:11434`.

#### Natives Tool Calling

PRX nutzt Ollamas nativen `/api/chat`-Tool-Calling-Support. Werkzeugdefinitionen werden im Anfragekörper gesendet und strukturierte `tool_calls` werden von kompatiblen Modellen zurückgegeben (qwen2.5, llama3.1, mistral-nemo usw.).

PRX behandelt auch eigenwillige Modellverhaltensweisen:
- **Verschachtelte Werkzeugaufrufe**: `{"name": "tool_call", "arguments": {"name": "shell", ...}}` werden automatisch ausgepackt
- **Präfixierte Namen**: `tool.shell` wird zu `shell` normalisiert
- **Werkzeugergebnis-Zuordnung**: Werkzeugaufruf-IDs werden verfolgt und `tool_name`-Feldern in Folge-Werkzeugergebnis-Nachrichten zugeordnet

#### Vision-Unterstützung

Visionsfähige Modelle (z.B. LLaVA) empfangen Bilder über Ollamas natives `images`-Feld. PRX extrahiert automatisch base64-Bilddaten aus `[IMAGE:...]`-Markern und sendet sie als separate Bildeinträge.

#### Reasoning-Modus

Für Reasoning-Modelle (QwQ, DeepSeek-R1 usw.) aktivieren Sie den `think`-Parameter:

```toml
[providers.ollama]
reasoning = true
```

Dies sendet `"think": true` in der Anfrage und aktiviert den internen Reasoning-Prozess des Modells. Wenn das Modell nur ein `thinking`-Feld mit leerem Inhalt zurückgibt, bietet PRX eine angemessene Fallback-Nachricht.

#### Entfernte und Cloud-Instanzen

Um sich mit einem entfernten Ollama-Server zu verbinden:

```toml
[providers.ollama]
api_url = "https://my-ollama-server.example.com:11434"
api_key = "${OLLAMA_API_KEY}"
```

Die Authentifizierung wird nur für nicht-lokale Endpunkte gesendet (wenn der Host nicht `localhost`, `127.0.0.1` oder `::1` ist).

#### Cloud-Routing

Hängen Sie `:cloud` an einen Modellnamen an, um das Routing über eine entfernte Ollama-Instanz zu erzwingen:

```bash
prx chat --model "qwen3:cloud"
```

Cloud-Routing erfordert:
- Eine nicht-lokale `api_url`
- Einen konfigurierten `api_key`

#### Erweitertes Timeout

Ollama-Anfragen verwenden ein 300-Sekunden-Timeout (im Vergleich zu 120 Sekunden für Cloud-Anbieter), um die potenziell langsamere Inferenz auf lokaler Hardware zu berücksichtigen.

### Fehlerbehebung

#### "Is Ollama running?"

Der häufigste Fehler. Lösungen:
- Server starten: `ollama serve`
- Prüfen, ob der Port erreichbar ist: `curl http://localhost:11434`
- Wenn ein benutzerdefinierter Port verwendet wird, `api_url` in der Konfiguration aktualisieren

#### Modell nicht gefunden

Laden Sie das Modell zuerst herunter:
```bash
ollama pull qwen3
```

#### Leere Antworten

Einige Reasoning-Modelle geben möglicherweise nur `thinking`-Inhalt ohne eine endgültige Antwort zurück. Dies bedeutet normalerweise, dass das Modell vorzeitig gestoppt hat. Versuchen Sie:
- Die Anfrage erneut senden
- Ein anderes Modell verwenden
- Den Reasoning-Modus deaktivieren, wenn das Modell ihn nicht gut unterstützt

#### Werkzeugaufrufe funktionieren nicht

Nicht alle Ollama-Modelle unterstützen Tool Calling. Modelle, die gut funktionieren:
- `qwen2.5` / `qwen3`
- `llama3.1`
- `mistral-nemo`
- `command-r`

#### Cloud-Routing-Fehler

- "requested cloud routing, but Ollama endpoint is local": `api_url` auf einen entfernten Server setzen
- "requested cloud routing, but no API key is configured": `api_key` oder `OLLAMA_API_KEY` setzen

---

## OpenAI Codex {#openai-codex}

> Zugriff auf OpenAIs Codex-Modelle über die ChatGPT Responses API unter Verwendung des GitHub Copilot OAuth2-Authentifizierungsflows. Bietet Zugriff auf GPT-5.x Codex-Modelle mit Reasoning-Fähigkeiten und nativem Tool Calling.

### Voraussetzungen

- Ein ChatGPT Plus-, Team- oder Enterprise-Abonnement
- Ein vorhandenes Codex CLI oder GitHub Copilot OAuth2-Token, **oder** Bereitschaft, den `prx auth login`-Flow auszuführen

### Schnelleinrichtung

#### 1. Authentifizieren

```bash
prx auth login --provider openai-codex
```

Dies initiiert den GitHub OAuth Device Flow und speichert Tokens in `~/.openprx/`.

#### 2. Konfigurieren

```toml
[default]
provider = "openai-codex"
model = "gpt-5.3-codex"
```

#### 3. Überprüfen

```bash
prx doctor models
```

### Verfügbare Modelle

| Modell | Kontext | Vision | Werkzeugnutzung | Hinweise |
|--------|---------|--------|----------|-------|
| `gpt-5.3-codex` | 128K | Ja | Ja | Neuestes Codex-Modell, höchste Fähigkeit |
| `gpt-5.2-codex` | 128K | Ja | Ja | Vorherige Generation Codex |
| `gpt-5.1-codex` | 128K | Ja | Ja | Stabile Codex-Version |
| `gpt-5.1-codex-mini` | 128K | Ja | Ja | Kleinere, schnellere Codex-Variante |
| `gpt-5-codex` | 128K | Ja | Ja | Erste Generation Codex 5 |
| `o3` | 128K | Ja | Ja | OpenAI Reasoning-Modell |
| `o4-mini` | 128K | Ja | Ja | Kleineres Reasoning-Modell |

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `model` | String | `gpt-5.3-codex` | Standard-Codex-Modell |

In der Konfiguration ist kein API-Schlüssel nötig. Die Authentifizierung wird über den in `~/.openprx/` gespeicherten OAuth-Flow behandelt.

### Funktionen

#### Responses API

Im Gegensatz zum Standard-OpenAI-Anbieter, der die Chat Completions API verwendet, nutzt der Codex-Anbieter die neuere Responses API (`/codex/responses`) mit:

- SSE-Streaming mit Echtzeit-Delta-Text-Ereignissen
- Strukturierte `function_call`-Ausgabeelemente für Werkzeugnutzung
- Reasoning-Effort-Steuerung (`minimal` / `low` / `medium` / `high` / `xhigh`)
- Reasoning-Zusammenfassungen in Antwort-Metadaten

#### Automatischer Reasoning-Effort

PRX passt den Reasoning-Effort automatisch basierend auf dem Modell an:

| Modell | `minimal` | `xhigh` |
|--------|-----------|---------|
| `gpt-5.2-codex` / `gpt-5.3-codex` | Begrenzt auf `low` | Erlaubt |
| `gpt-5.1` | Erlaubt | Begrenzt auf `high` |
| `gpt-5.1-codex-mini` | Begrenzt auf `medium` | Begrenzt auf `high` |

Überschreiben Sie mit der Umgebungsvariable `ZEROCLAW_CODEX_REASONING_EFFORT`.

#### Natives Tool Calling

Werkzeugdefinitionen werden im Responses-API-Format mit `type: "function"`, `name`, `description` und `parameters` gesendet. Werkzeugnamen mit Punkten (z.B. `email.execute`) werden automatisch in Unterstriche umgewandelt (`email_execute`) mit einer umgekehrten Zuordnung, um Originalnamen in Ergebnissen wiederherzustellen.

#### OAuth2-Token-Verwaltung

PRX verwaltet den vollständigen OAuth2-Lebenszyklus:

1. **Login**: `prx auth login --provider openai-codex` initiiert den Device-Code-Flow
2. **Token-Speicherung**: Tokens werden verschlüsselt in `~/.openprx/` gespeichert
3. **Auto-Refresh**: Abgelaufene Zugriffstoken werden automatisch mit dem gespeicherten Refresh-Token erneuert
4. **Codex CLI-Import**: Wenn Sie eine vorhandene Codex CLI-Installation haben, kann PRX dessen Tokens automatisch importieren

#### Stream-Behandlung

Der Anbieter behandelt SSE-Streams mit:
- Idle-Timeout (45 Sekunden standardmäßig, konfigurierbar über `ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS`)
- Maximale Antwortgröße (4 MB)
- Ordnungsgemäße Behandlung von `[DONE]`-Markern und terminalen Antwortereignissen
- Automatische Content-Type-Erkennung (SSE vs JSON)

### Umgebungsvariablen

| Variable | Beschreibung |
|----------|-------------|
| `ZEROCLAW_CODEX_REASONING_EFFORT` | Reasoning-Effort überschreiben (`minimal` / `low` / `medium` / `high` / `xhigh`) |
| `ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS` | Stream-Idle-Timeout in Sekunden (Standard: 45, Minimum: 5) |

### Fehlerbehebung

#### "OpenAI Codex auth profile not found"

Führen Sie `prx auth login --provider openai-codex` zur Authentifizierung aus. Dies erfordert ein ChatGPT-Abonnement.

#### "OpenAI Codex account id not found"

Das JWT-Token enthält keine Konto-ID. Authentifizieren Sie sich erneut mit `prx auth login --provider openai-codex`.

#### Stream-Timeout-Fehler

Wenn Sie `provider_response_timeout kind=stream_idle_timeout` sehen, braucht das Modell zu lange für eine Antwort. Optionen:
- Timeout erhöhen: `export ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS=120`
- Ein schnelleres Modell wie `gpt-5.1-codex-mini` verwenden

#### "payload_too_large"-Fehler

Die Antwort hat 4 MB überschritten. Dies deutet normalerweise auf eine ungewöhnlich große Modellantwort hin. Versuchen Sie, Ihre Anfrage in kleinere Teile aufzuteilen.

---

## GitHub Copilot {#github-copilot}

> Zugriff auf GitHub Copilot Chat-Modelle über die Copilot-API mit automatischer OAuth-Device-Flow-Authentifizierung und Token-Verwaltung.

### Voraussetzungen

- Ein GitHub-Konto mit einem aktiven **Copilot Individual**-, **Copilot Business**- oder **Copilot Enterprise**-Abonnement
- Optional ein GitHub Personal Access Token (andernfalls wird der interaktive Device-Flow-Login verwendet)

### Schnelleinrichtung

#### 1. Authentifizieren

Bei der ersten Verwendung fordert PRX Sie auf, sich über GitHubs Device-Code-Flow zu authentifizieren:

```
GitHub Copilot authentication is required.
Visit: https://github.com/login/device
Code: XXXX-XXXX
Waiting for authorization...
```

Alternativ können Sie direkt ein GitHub-Token angeben:

```bash
export GITHUB_TOKEN="ghp_..."
```

#### 2. Konfigurieren

```toml
[default]
provider = "copilot"
model = "gpt-4o"
```

#### 3. Überprüfen

```bash
prx doctor models
```

### Verfügbare Modelle

GitHub Copilot bietet Zugriff auf eine kuratierte Auswahl von Modellen. Die genau verfügbaren Modelle hängen von Ihrer Copilot-Abonnementstufe ab:

| Modell | Kontext | Vision | Werkzeugnutzung | Hinweise |
|--------|---------|--------|----------|-------|
| `gpt-4o` | 128K | Ja | Ja | Standard-Copilot-Modell |
| `gpt-4o-mini` | 128K | Ja | Ja | Schneller, kosteneffektiv |
| `claude-sonnet-4` | 200K | Ja | Ja | Verfügbar bei Copilot Enterprise |
| `o3-mini` | 128K | Nein | Ja | Reasoning-Modell |

Die Modellverfügbarkeit kann je nach Ihrem GitHub Copilot-Plan und GitHubs aktuellem Modellangebot variieren.

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `api_key` | String | optional | GitHub Personal Access Token (`ghp_...` oder `gho_...`) |
| `model` | String | `gpt-4o` | Standardmäßig zu verwendendes Modell |

### Funktionen

#### Zero-Config-Authentifizierung

Der Copilot-Anbieter implementiert denselben OAuth-Device-Code-Flow, der von der VS Code Copilot-Erweiterung verwendet wird:

1. **Device-Code-Anfrage**: PRX fordert einen Gerätecode von GitHub an
2. **Benutzerautorisierung**: Sie besuchen `github.com/login/device` und geben den Code ein
3. **Token-Austausch**: Das GitHub-OAuth-Token wird gegen einen kurzlebigen Copilot-API-Schlüssel ausgetauscht
4. **Automatisches Caching**: Tokens werden in `~/.openprx/copilot/` mit sicheren Dateiberechtigungen (0600) gecacht
5. **Auto-Refresh**: Abgelaufene Copilot-API-Schlüssel werden automatisch ohne erneute Authentifizierung ausgetauscht

#### Sichere Token-Speicherung

Tokens werden mit strikter Sicherheit gespeichert:
- Verzeichnis: `~/.openprx/copilot/` mit 0700-Berechtigungen
- Dateien: `access-token` und `api-key.json` mit 0600-Berechtigungen
- Auf Nicht-Unix-Plattformen wird die Standard-Dateierstellung verwendet

#### Dynamischer API-Endpunkt

Die Copilot-API-Schlüssel-Antwort enthält ein `endpoints.api`-Feld, das den tatsächlichen API-Endpunkt angibt. PRX respektiert dies und fällt auf `https://api.githubcopilot.com` zurück, wenn kein Endpunkt angegeben ist.

#### Natives Tool Calling

Werkzeuge werden im OpenAI-kompatiblen Format über die Copilot Chat Completions API (`/chat/completions`) gesendet. Der Anbieter unterstützt `tool_choice: "auto"` für automatische Werkzeugauswahl.

#### Editor-Header

Anfragen enthalten Standard-Copilot-Editor-Identifikationsheader:
- `Editor-Version: vscode/1.85.1`
- `Editor-Plugin-Version: copilot/1.155.0`
- `User-Agent: GithubCopilot/1.155.0`

### Fehlerbehebung

#### "Failed to get Copilot API key (401/403)"

Ihr GitHub-OAuth-Token ist möglicherweise abgelaufen oder Ihr Copilot-Abonnement ist inaktiv:
- Stellen Sie sicher, dass Ihr GitHub-Konto ein aktives Copilot-Abonnement hat
- PRX löscht automatisch das gecachte Zugriffstoken bei 401/403 und fordert erneut zum Device-Flow-Login auf

#### "Timed out waiting for GitHub authorization"

Der Device-Code-Flow hat ein 15-Minuten-Timeout. Wenn es abläuft:
- Führen Sie Ihren PRX-Befehl erneut aus, um einen neuen Code zu erhalten
- Stellen Sie sicher, dass Sie die korrekte URL besuchen und den exakten angezeigten Code eingeben

#### "GitHub device authorization expired"

Der Gerätecode ist abgelaufen. Versuchen Sie einfach Ihren Befehl erneut, um einen neuen Autorisierungsflow zu starten.

#### Modelle nicht verfügbar

Die verfügbaren Modelle hängen von Ihrer Copilot-Abonnementstufe ab:
- **Copilot Individual**: GPT-4o, GPT-4o-mini
- **Copilot Business/Enterprise**: Kann zusätzliche Modelle wie Claude enthalten

Überprüfen Sie Ihr Abonnement unter [github.com/settings/copilot](https://github.com/settings/copilot).

#### Ratenbegrenzung

GitHub Copilot hat eigene Ratenlimits, die von OpenAI getrennt sind. Wenn Sie auf Ratenbegrenzung stoßen, erwägen Sie die Verwendung von `fallback_providers` in Ihrer PRX-Konfiguration, um auf einen anderen Anbieter auszuweichen.

---

## Custom Compatible {#custom-compatible}

> PRX mit jeder LLM-API verbinden, die dem OpenAI Chat Completions-Format folgt. Funktioniert mit LiteLLM, vLLM, Groq, Mistral, xAI, Venice, Vercel AI, Cloudflare AI, HuggingFace Inference und jedem anderen OpenAI-kompatiblen Dienst.

### Voraussetzungen

- Eine laufende LLM-API, die das OpenAI Chat Completions-Format implementiert (`/v1/chat/completions` oder `/chat/completions`)
- Ein API-Schlüssel (falls vom Dienst benötigt)

### Schnelleinrichtung

#### 1. Endpunkt identifizieren

Bestimmen Sie die Basis-URL und Authentifizierungsmethode Ihrer API. Zum Beispiel:

- Groq: `https://api.groq.com/openai/v1`
- Mistral: `https://api.mistral.ai/v1`
- xAI: `https://api.x.ai/v1`
- Lokales vLLM: `http://localhost:8000/v1`
- LiteLLM-Proxy: `http://localhost:4000`

#### 2. Konfigurieren

```toml
[default]
provider = "compatible"
model = "your-model-name"

[providers.compatible]
api_key = "${YOUR_API_KEY}"
api_url = "https://api.your-provider.com/v1"
```

#### 3. Überprüfen

```bash
prx doctor models
```

### Eingebaute kompatible Anbieter

PRX enthält vorkonfigurierte Aliase für beliebte OpenAI-kompatible Dienste:

| Anbietername | Aliase | Basis-URL | Auth-Stil |
|--------------|---------|----------|------------|
| Venice | `venice` | `https://api.venice.ai` | Bearer |
| Vercel AI | `vercel`, `vercel-ai` | `https://api.vercel.ai` | Bearer |
| Cloudflare AI | `cloudflare`, `cloudflare-ai` | `https://gateway.ai.cloudflare.com/v1` | Bearer |
| Groq | `groq` | `https://api.groq.com/openai/v1` | Bearer |
| Mistral | `mistral` | `https://api.mistral.ai/v1` | Bearer |
| xAI | `xai`, `grok` | `https://api.x.ai/v1` | Bearer |
| Qianfan | `qianfan`, `baidu` | `https://aip.baidubce.com` | Bearer |
| Synthetic | `synthetic` | `https://api.synthetic.com` | Bearer |
| OpenCode Zen | `opencode`, `opencode-zen` | `https://opencode.ai/zen/v1` | Bearer |
| LiteLLM | `litellm`, `lite-llm` | konfigurierbar | Bearer |
| vLLM | `vllm`, `v-llm` | konfigurierbar | Bearer |
| HuggingFace | `huggingface`, `hf` | konfigurierbar | Bearer |

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `api_key` | String | optional | API-Authentifizierungsschlüssel |
| `api_url` | String | erforderlich | Basis-URL des API-Endpunkts |
| `model` | String | erforderlich | Modellname/-ID |
| `auth_style` | String | `"bearer"` | Authentifizierungs-Header-Stil (siehe unten) |

#### Authentifizierungsstile

| Stil | Header-Format | Verwendung |
|------|---------------|-------|
| `bearer` | `Authorization: Bearer <key>` | Die meisten Anbieter (Standard) |
| `x-api-key` | `x-api-key: <key>` | Einige chinesische Anbieter |
| `custom` | Benutzerdefinierter Header-Name | Spezialfälle |

### Funktionen

#### Automatische Endpunkt-Erkennung

PRX hängt automatisch `/chat/completions` an Ihre Basis-URL an. Sie müssen den Endpunktpfad nicht einschließen:

```toml
# Correct - PRX appends /chat/completions
api_url = "https://api.groq.com/openai/v1"

# Also correct - explicit path works too
api_url = "https://api.groq.com/openai/v1/chat/completions"
```

#### Responses API-Fallback

Für Anbieter, die OpenAIs neuere Responses API unterstützen, kann PRX auf `/v1/responses` zurückfallen, wenn `/v1/chat/completions` einen 404 zurückgibt. Dies ist standardmäßig aktiviert, kann aber für Anbieter deaktiviert werden, die es nicht unterstützen (z.B. GLM/Zhipu).

#### Natives Tool Calling

Werkzeuge werden im Standard-Function-Calling-Format von OpenAI gesendet:

```json
{
  "type": "function",
  "function": {
    "name": "tool_name",
    "description": "Tool description",
    "parameters": { "type": "object", "properties": {...} }
  }
}
```

Der Anbieter unterstützt `tool_choice: "auto"` und deserialisiert strukturierte `tool_calls`-Antworten korrekt.

#### Vision-Unterstützung

Für visionsfähige Modelle werden in Nachrichten eingebettete Bilder als `[IMAGE:data:image/png;base64,...]`-Marker automatisch in das OpenAI-Vision-Format mit `image_url`-Inhaltsblöcken konvertiert.

#### Streaming-Unterstützung

Der kompatible Anbieter unterstützt SSE-Streaming für Echtzeit-Token-Zustellung. Stream-Ereignisse werden inkrementell geparst mit Unterstützung für:
- `delta.content`-Textblöcke
- `delta.tool_calls` für inkrementelle Werkzeugaufruf-Konstruktion
- `[DONE]`-Marker-Erkennung
- Ordnungsgemäße Timeout-Behandlung

#### System-Nachrichten-Zusammenführung

Einige Anbieter (z.B. MiniMax) lehnen `role: system`-Nachrichten ab. PRX kann automatisch System-Nachrichteninhalt mit der ersten Benutzernachricht zusammenführen. Dies ist standardmäßig für bekannte inkompatible Anbieter aktiviert.

#### HTTP/1.1-Erzwungener Modus

Einige Anbieter (insbesondere DashScope/Qwen) erfordern HTTP/1.1 statt HTTP/2. PRX erkennt diese Endpunkte automatisch und erzwingt HTTP/1.1 für Verbindungszuverlässigkeit.

#### Reasoning-Content-Fallback

Für Reasoning-Modelle, die die Ausgabe in `reasoning_content` statt `content` zurückgeben, fällt PRX automatisch zurück, um den Reasoning-Text zu extrahieren.

### Erweiterte Konfiguration

#### Lokaler LLM-Server (vLLM, llama.cpp usw.)

```toml
[default]
provider = "compatible"
model = "meta-llama/Llama-3.1-8B-Instruct"

[providers.compatible]
api_url = "http://localhost:8000/v1"
# No api_key needed for local servers
```

#### LiteLLM-Proxy

```toml
[default]
provider = "litellm"
model = "gpt-4o"

[providers.litellm]
api_key = "${LITELLM_API_KEY}"
api_url = "http://localhost:4000"
```

#### Mehrere benutzerdefinierte Anbieter

Verwenden Sie den Modell-Router, um mehrere kompatible Anbieter zu konfigurieren:

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[[model_routes]]
pattern = "groq/*"
provider = "compatible"
api_url = "https://api.groq.com/openai/v1"
api_key = "${GROQ_API_KEY}"

[[model_routes]]
pattern = "mistral/*"
provider = "compatible"
api_url = "https://api.mistral.ai/v1"
api_key = "${MISTRAL_API_KEY}"
```

### Fehlerbehebung

#### Verbindung abgelehnt

Stellen Sie sicher, dass der API-Endpunkt erreichbar ist:
```bash
curl -v https://api.your-provider.com/v1/models
```

#### 401 Unauthorized

- Überprüfen Sie, dass Ihr API-Schlüssel korrekt ist
- Prüfen Sie, ob der Authentifizierungsstil Ihrem Anbieter entspricht (Bearer vs x-api-key)
- Einige Anbieter erfordern zusätzliche Header; verwenden Sie einen benannten Anbieter-Alias, wenn verfügbar

#### "role: system" abgelehnt

Wenn Ihr Anbieter System-Nachrichten nicht unterstützt, sollte PRX dies automatisch für bekannte Anbieter behandeln. Für benutzerdefinierte Endpunkte ist dies eine Anbieter-Einschränkung. Workaround: Systeminstruktionen in die erste Benutzernachricht einbinden.

#### Streaming funktioniert nicht

Nicht alle OpenAI-kompatiblen APIs unterstützen Streaming. Wenn Streaming fehlschlägt, fällt PRX automatisch auf Nicht-Streaming-Modus zurück.

#### Modell nicht gefunden

Überprüfen Sie den exakten Modellnamen/-ID, den Ihr Anbieter erwartet. Verschiedene Anbieter verwenden unterschiedliche Namenskonventionen:
- Groq: `llama-3.3-70b-versatile`
- Mistral: `mistral-large-latest`
- xAI: `grok-2`

Prüfen Sie die Dokumentation Ihres Anbieters für die korrekten Modell-Identifikatoren.
