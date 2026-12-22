---
title: Web, Medien & Integrationen
---

# Web, Medien & Integrationen

---

## Browser-Werkzeug {#browser}

Das Browser-Werkzeug bietet PRX-Agenten vollstandige Web-Automatisierungsfahigkeiten -- Navigation auf Seiten, Ausfullen von Formularen, Klicken auf Elemente, Extrahieren von Inhalten und Aufnehmen von Screenshots. Es verwendet eine austauschbare Backend-Architektur mit drei Automatisierungs-Engines und erzwingt Domain-Beschrankungen, um uneingeschrankten Web-Zugriff zu verhindern.

Browser-Werkzeuge sind Feature-gesteuert und erfordern `browser.enabled = true` in der Konfiguration. Wenn aktiviert, registriert PRX `browser` und `browser_open` in der Werkzeug-Registry. Das Browser-Werkzeug unterstutzt komplexe mehrstufige Web-Workflows, wahrend `browser_open` eine einfachere Schnittstelle zum Offnen einer URL und Extrahieren ihres Inhalts bietet.

PRX enthalt auch visionsbezogene Werkzeuge (`screenshot`, `image`, `image_info`), die das Browser-Werkzeug fur visuelle Aufgaben erganzen. Screenshots, die vom Browser-Werkzeug aufgenommen werden, konnen an visionfahige LLMs fur visuelles Reasoning weitergegeben werden.

### Konfiguration

```toml
[browser]
enabled = true
backend = "agent_browser"       # "agent_browser" | "rust_native" | "computer_use"
allowed_domains = ["github.com", "docs.rs", "*.sylvode.org", "stackoverflow.com"]
session_name = "default"        # Benannte Browser-Sitzung fur persistenten Zustand
```

#### Backend-Optionen

| Backend | Beschreibung | Abhangigkeiten | Am besten fur |
|---------|-------------|----------------|---------------|
| `agent_browser` | Ruft die externe `agent-browser`-CLI auf, ein externes Headless-Browser-Werkzeug | `agent-browser`-Binary im PATH | Allgemeine Web-Automatisierung, JavaScript-lastige Seiten |
| `rust_native` | Eingebaute Rust-Browser-Implementierung mit Headless Chrome/Chromium | Chromium installiert | Leichtgewichtige Automatisierung, keine externen Abhangigkeiten |
| `computer_use` | Computer-Use-Sidecar fur vollstandige Desktop-Interaktion | Anthropic Computer-Use-Sidecar | OS-Level-Interaktionen, komplexe GUI-Workflows |

#### Domain-Beschrankungen

Die `allowed_domains`-Liste steuert, auf welche Domains der Browser zugreifen kann. Domain-Matching unterstutzt:

- **Exakte Ubereinstimmung**: `"github.com"` stimmt nur mit `github.com` uberein
- **Subdomain-Platzhalter**: `"*.sylvode.org"` stimmt mit `docs.sylvode.org`, `api.sylvode.org` usw. uberein
- **Kein Platzhalter**: Eine leere Liste blockiert jegliche Browser-Navigation

```toml
[browser]
allowed_domains = [
  "github.com",
  "*.github.com",
  "docs.rs",
  "crates.io",
  "stackoverflow.com",
  "*.sylvode.org"
]
```

### Verwendung

#### browser-Werkzeug

Das Haupt-`browser`-Werkzeug unterstutzt mehrere Aktionen fur komplexe Web-Workflows:

**Zu einer URL navigieren:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "navigate",
    "url": "https://github.com/sylvode/prx"
  }
}
```

**Ein Formularfeld ausfullen:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "fill",
    "selector": "#search-input",
    "value": "PRX documentation"
  }
}
```

**Ein Element anklicken:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "click",
    "selector": "button[type='submit']"
  }
}
```

**Einen Screenshot aufnehmen:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "screenshot"
  }
}
```

**Seiteninhalt extrahieren:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "content"
  }
}
```

#### browser_open-Werkzeug

Ein vereinfachtes Werkzeug zum Offnen einer URL und Zuruckgeben ihres Inhalts:

```json
{
  "name": "browser_open",
  "arguments": {
    "url": "https://docs.rs/tokio/latest/tokio/"
  }
}
```

#### Mehrstufiger Workflow-Beispiel

Ein typischer Recherche-Workflow konnte mehrere Browser-Aktionen verketten:

1. Zu einer Suchmaschine navigieren
2. Das Suchfeld mit einer Anfrage fullen
3. Den Such-Button klicken
4. Ergebnisse von der Seite extrahieren
5. Zu einem relevanten Ergebnis navigieren
6. Den detaillierten Inhalt extrahieren
7. Einen Screenshot fur visuelle Referenz aufnehmen

### Parameter

#### browser-Parameter

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `action` | `string` | Ja | -- | Auszufuhrende Aktion: `"navigate"`, `"fill"`, `"click"`, `"screenshot"`, `"content"`, `"scroll"`, `"wait"`, `"back"`, `"forward"` |
| `url` | `string` | Bedingt | -- | URL zum Navigieren (erforderlich fur `"navigate"`-Aktion) |
| `selector` | `string` | Bedingt | -- | CSS-Selektor fur das Zielelement (erforderlich fur `"fill"`, `"click"`) |
| `value` | `string` | Bedingt | -- | Auszufullender Wert (erforderlich fur `"fill"`-Aktion) |
| `timeout_ms` | `integer` | Nein | `30000` | Maximale Wartezeit fur den Abschluss der Aktion |

#### browser_open-Parameter

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `url` | `string` | Ja | -- | URL zum Offnen und Extrahieren von Inhalten |

#### Vision-Werkzeug-Parameter

**screenshot:**

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `target` | `string` | Nein | `"screen"` | Was aufgenommen werden soll: `"screen"` oder ein Fenster-Bezeichner |

**image:**

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `action` | `string` | Ja | -- | Bildoperation: `"resize"`, `"crop"`, `"convert"` |
| `path` | `string` | Ja | -- | Pfad zur Bilddatei |

**image_info:**

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `path` | `string` | Ja | -- | Pfad zur zu inspizierenden Bilddatei |

### Backend-Details

#### agent-browser

Das `agent_browser`-Backend delegiert an das externe `agent-browser`-CLI-Werkzeug, das eine Headless-Chrome-basierte Automatisierungsumgebung bereitstellt. Die Kommunikation erfolgt uber Stdio mit JSON-RPC-Nachrichten.

Vorteile:
- Vollstandige JavaScript-Ausfuhrung
- Cookie- und Sitzungspersistenz
- Erweiterungsunterstutzung

#### rust_native

Das `rust_native`-Backend verwendet Rust-Bindings zur direkten Steuerung einer lokalen Chromium/Chrome-Installation. Es kommuniziert uber das Chrome DevTools Protocol (CDP).

Vorteile:
- Keine externe Binary-Abhangigkeit (ausser Chromium)
- Geringere Latenz als das Starten eines Subprozesses
- Engere Integration mit PRX-Interna

#### computer_use

Das `computer_use`-Backend nutzt Anthropics Computer-Use-Sidecar fur OS-Level-Interaktionen einschliesslich Mausbewegung, Tastatureingabe und Bildschirmaufnahme. Dies geht uber Browser-Automatisierung hinaus zur vollstandigen Desktop-Steuerung.

Vorteile:
- Kann mit nativen Anwendungen interagieren, nicht nur mit Browsern
- Unterstutzt komplexe GUI-Workflows
- Verarbeitet Popups, Dateidialoge und Systemeingabeaufforderungen

### Sicherheit

#### Domain-Whitelist

Das Browser-Werkzeug erzwingt eine strikte Domain-Whitelist. Vor der Navigation zu einer URL:

1. Die URL wird geparst und der Hostname wird extrahiert
2. Der Hostname wird gegen `allowed_domains` gepruft
3. Wenn keine Ubereinstimmung gefunden wird, wird die Navigation blockiert und ein Fehler zuruckgegeben

Dies verhindert, dass der Agent auf beliebige Websites zugreift, was ihn bosartigem Inhalt aussetzen oder unbeabsichtigte Aktionen auf authentifizierten Sitzungen auslosen konnte.

#### Sitzungsisolation

Browser-Sitzungen werden nach Namen isoliert. Verschiedene Agenten-Sitzungen oder Sub-Agenten konnen separate Browser-Kontexte verwenden, um Zustandsleckagen zu verhindern (Cookies, localStorage, Sitzungsdaten).

#### Inhaltsextraktionslimits

Die Seiteninhalt-Extraktion unterliegt dem `web_search.fetch_max_chars`-Limit, um Speichererschopfung durch ubermassig grosse Seiten zu verhindern.

#### Richtlinien-Engine

Browser-Werkzeugaufrufe durchlaufen die Sicherheitsrichtlinien-Engine. Das Werkzeug kann vollstandig verweigert oder uberwacht werden, um eine Genehmigung fur jede Navigation zu erfordern:

```toml
[security.tool_policy.tools]
browser = "supervised"
browser_open = "allow"
```

#### Anmeldedaten-Sicherheit

Das Browser-Werkzeug injiziert keine Anmeldedaten oder Authentifizierungstoken in Browser-Sitzungen. Wenn der Agent sich auf einer Website authentifizieren muss, muss er das Browser-Werkzeug verwenden, um Login-Formulare explizit auszufullen, was Uberwachungsrichtlinien unterliegt.

### Verwandte Seiten

- [Web-Suche](#web-search) -- das Web durchsuchen ohne Browser-Automatisierung
- [HTTP-Anfrage](#http-request) -- programmatische HTTP-Anfragen an APIs
- [Shell-Ausfuhrung](/de/prx/tools/#shell) -- Alternative fur CLI-basierte Web-Interaktionen (curl, wget)
- [Sicherheits-Sandbox](/de/prx/security/#sandbox) -- Prozessisolation fur Werkzeugausfuhrung
- [Konfigurationsreferenz](/de/prx/config/reference) -- `[browser]`-Konfigurationsfelder
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- alle Werkzeuge und Registry-System

---

## Web-Suche {#web-search}

Das `web_search_tool` ermoglicht PRX-Agenten, das Web nach aktuellen Informationen zu durchsuchen. Es unterstutzt zwei Suchanbieter -- DuckDuckGo (kostenlos, kein API-Schlussel erforderlich) und Brave Search (erfordert einen API-Schlussel) -- und gibt strukturierte Suchergebnisse zuruck, die der Agent verwenden kann, um Fragen zu aktuellen Ereignissen zu beantworten, Dokumentation nachzuschlagen oder Themen zu recherchieren.

Web-Suche ist Feature-gesteuert und erfordert `web_search.enabled = true` in der Konfiguration. Wenn aktiviert, registriert PRX optional auch das `web_fetch`-Werkzeug zum Extrahieren vollstandiger Seiteninhalte aus URLs, die in Suchergebnissen gefunden wurden.

Die Kombination aus `web_search_tool` und `web_fetch` gibt Agenten eine vollstandige Web-Recherche-Pipeline: nach relevanten Seiten suchen, dann Inhalte von den vielversprechendsten Ergebnissen abrufen und extrahieren.

### Konfiguration

```toml
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo" (kostenlos) oder "brave" (API-Schlussel erforderlich)
max_results = 5              # Maximale Ergebnisse pro Suche (1-10)
timeout_secs = 10            # Anfrage-Timeout in Sekunden

# Brave Search (erfordert API-Schlussel)
# provider = "brave"
# brave_api_key = "BSA-xxxxxxxxxxxx"

# Web-Fetch (Seiteninhalt-Extraktion)
fetch_enabled = true         # Das web_fetch-Werkzeug aktivieren
fetch_max_chars = 50000      # Maximale Zeichen, die von web_fetch zuruckgegeben werden
```

#### Anbieter-Vergleich

| Funktion | DuckDuckGo | Brave Search |
|----------|-----------|-------------|
| Kosten | Kostenlos | Kostenloses Kontingent (2000 Anfragen/Monat), kostenpflichtige Plane verfugbar |
| API-Schlussel | Nicht erforderlich | Erforderlich (`brave_api_key`) |
| Ergebnisqualitat | Gut fur allgemeine Anfragen | Hohere Qualitat, besser strukturiert |
| Ratenlimits | Implizit (kann drosseln) | Explizit (basierend auf Plan) |
| Datenschutz | Datenschutzorientiert | Datenschutzorientiert |
| Strukturierte Daten | Grundlegend (Titel, URL, Snippet) | Reichhaltig (Titel, URL, Snippet, zusatzliche Beschreibungen) |

#### Anbieter wahlen

- **DuckDuckGo** ist der Standard und funktioniert sofort ohne Konfiguration uber `enabled = true` hinaus. Es ist fur die meisten Anwendungsfalle geeignet und erfordert kein Konto oder API-Schlussel.
- **Brave Search** bietet hoherwertige Ergebnisse und reichhaltigere Metadaten. Verwenden Sie es, wenn die Suchqualitat entscheidend ist oder wenn Sie das `web_fetch`-Werkzeug fur zuverlassige Inhaltextraktion benotigen.

### Verwendung

#### web_search_tool

Das Suchwerkzeug gibt eine Liste von Ergebnissen mit Titeln, URLs und Snippets zuruck:

```json
{
  "name": "web_search_tool",
  "arguments": {
    "query": "Rust async runtime comparison tokio vs async-std 2026",
    "max_results": 5
  }
}
```

**Beispielantwort:**

```json
{
  "success": true,
  "output": "1. Comparing Tokio and async-std in 2026 - https://blog.example.com/rust-async\n   Snippet: A detailed comparison of the two main Rust async runtimes...\n\n2. Tokio documentation - https://docs.rs/tokio\n   Snippet: Tokio is an asynchronous runtime for Rust...\n\n..."
}
```

#### web_fetch

Nach dem Finden relevanter URLs uber die Suche kann der Agent Inhalte abrufen und extrahieren:

```json
{
  "name": "web_fetch",
  "arguments": {
    "url": "https://blog.example.com/rust-async"
  }
}
```

Das `web_fetch`-Werkzeug:

1. Validiert die URL-Domain gegen `browser.allowed_domains`
2. Ruft den Seiteninhalt ab
3. Extrahiert lesbaren Text (entfernt HTML, Skripte, Styles)
4. Kurzt auf `fetch_max_chars`
5. Gibt den extrahierten Inhalt zuruck

::: warning
`web_fetch` erfordert sowohl `web_search.fetch_enabled = true` **als auch** `browser.allowed_domains`. Die abgerufene URL muss einer der erlaubten Domains entsprechen.
:::

### Parameter

#### web_search_tool-Parameter

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `query` | `string` | Ja | -- | Der Suchanfrage-String |
| `max_results` | `integer` | Nein | Konfigurationswert (`5`) | Maximale Anzahl zuruckzugebender Ergebnisse (1-10) |

**Ruckgabe:**

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `success` | `bool` | `true`, wenn die Suche abgeschlossen wurde |
| `output` | `string` | Formatierte Suchergebnisse mit Titeln, URLs und Snippets |
| `error` | `string?` | Fehlermeldung, wenn die Suche fehlschlug (Timeout, Anbieterfehler usw.) |

#### web_fetch-Parameter

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `url` | `string` | Ja | -- | Die URL, von der Inhalte abgerufen und extrahiert werden sollen |

**Ruckgabe:**

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `success` | `bool` | `true`, wenn die Seite abgerufen und geparst wurde |
| `output` | `string` | Extrahierter Textinhalt, gekurzt auf `fetch_max_chars` |
| `error` | `string?` | Fehlermeldung, wenn der Abruf fehlschlug (Domain nicht erlaubt, Timeout usw.) |

### Typischer Recherche-Workflow

Ein vollstandiger Web-Recherche-Workflow folgt typischerweise diesem Muster:

1. **Suchen**: Der Agent verwendet `web_search_tool`, um relevante Seiten zu finden
2. **Bewerten**: Der Agent uberpruft Such-Snippets, um die relevantesten Ergebnisse zu identifizieren
3. **Abrufen**: Der Agent verwendet `web_fetch`, um vollstandige Inhalte von ausgewahlten Seiten zu extrahieren
4. **Synthetisieren**: Der Agent kombiniert Informationen aus mehreren Quellen zu einer Antwort

```
Agent denkt: Der Benutzer hat nach den neuesten Rust-Release-Features gefragt.
  1. [web_search_tool] query="Rust 1.82 release features changelog"
  2. [uberpruft Ergebnisse, wahlt die Top-2-URLs]
  3. [web_fetch] url="https://blog.rust-lang.org/2026/..."
  4. [web_fetch] url="https://releases.rs/docs/1.82.0/"
  5. [synthetisiert Antwort aus abgerufenen Inhalten]
```

### Sicherheit

#### Anbieter-Anmeldedaten

- **DuckDuckGo**: Keine Anmeldedaten erforderlich. Anfragen werden an DuckDuckGos API-Endpunkte gesendet.
- **Brave Search**: Der `brave_api_key` wird in der Konfigurationsdatei gespeichert. Verwenden Sie PRXs verschlusselten Geheimnis-Speicher, um ihn zu schutzen:

```toml
[web_search]
brave_api_key = "enc:xxxxxxxxxxxxx"  # Verschlusselt mit ChaCha20-Poly1305
```

#### Domain-Beschrankungen fur web_fetch

Das `web_fetch`-Werkzeug respektiert die `browser.allowed_domains`-Liste. Dies verhindert, dass der Agent Inhalte von beliebigen URLs abruft, was:

- Den Agenten bosartigem Inhalt aussetzen konnte (Prompt-Injection uber Webseiten)
- Server-Side Request Forgery (SSRF) auslosen konnte, wenn der Agent interne URLs abruft
- Informationen durch DNS- oder HTTP-Anfragen an angreiferkontrollierte Domains leaken konnte

```toml
[browser]
allowed_domains = ["docs.rs", "crates.io", "github.com", "*.rust-lang.org"]
```

#### Timeout-Schutz

Sowohl Such- als auch Abruf-Operationen haben konfigurierbare Timeouts, um Hangen bei langsamen oder nicht reagierenden Servern zu verhindern:

- `web_search.timeout_secs` (Standard: 10 Sekunden) -- Suchanfrage-Timeout
- Netzwerk-Level-Timeouts gelten auch fur `web_fetch`

#### Inhaltsgrossen-Limits

Die `fetch_max_chars`-Einstellung (Standard: 50.000 Zeichen) verhindert Speichererschopfung durch extrem grosse Webseiten. Inhalte uber diesem Limit werden gekurzt.

#### Richtlinien-Engine

Web-Suche-Werkzeuge durchlaufen die Sicherheitsrichtlinien-Engine:

```toml
[security.tool_policy.tools]
web_search_tool = "allow"
web_fetch = "supervised"     # Genehmigung vor dem Abruf erfordern
```

### Verwandte Seiten

- [HTTP-Anfrage](#http-request) -- programmatische HTTP-Anfragen an APIs
- [Browser-Werkzeug](#browser) -- vollstandige Browser-Automatisierung fur JavaScript-lastige Seiten
- [Konfigurationsreferenz](/de/prx/config/reference) -- `[web_search]`- und `[browser]`-Felder
- [Geheimnis-Verwaltung](/de/prx/security/#secrets) -- verschlusselte Speicherung fur API-Schlussel
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- alle Werkzeuge und Registry-System

---

## HTTP-Anfrage {#http-request}

Das `http_request`-Werkzeug ermoglicht PRX-Agenten, direkte HTTP-Anfragen an externe APIs zu stellen. Es ist fur strukturierte API-Interaktionen konzipiert -- JSON-Daten abrufen, REST-Endpunkte aufrufen, Webhooks senden -- und nicht fur allgemeines Web-Browsing. Das Werkzeug erzwingt eine standardmassig verweigernde Domain-Richtlinie: Nur Domains, die explizit in `allowed_domains` aufgefuhrt sind, sind erreichbar.

HTTP-Anfrage ist Feature-gesteuert und erfordert `http_request.enabled = true` in der Konfiguration. Im Gegensatz zum Browser-Werkzeug, das Webseiten rendert, arbeitet das HTTP-Anfrage-Werkzeug auf Protokollebene, was es schneller und geeigneter fur API-Integrationen macht.

Das Werkzeug unterstutzt alle Standard-HTTP-Methoden (GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS), benutzerdefinierte Header, Anfrage-Bodies und konfigurierbare Timeouts. Antwort-Bodies werden bis zu einer konfigurierbaren Maximalgrosse erfasst, um Speichererschopfung zu verhindern.

### Konfiguration

```toml
[http_request]
enabled = true
allowed_domains = [
  "api.github.com",
  "api.openai.com",
  "api.anthropic.com",
  "httpbin.org"
]
max_response_size = 1000000   # Maximale Antwort-Body-Grosse in Bytes (1 MB)
timeout_secs = 30             # Anfrage-Timeout in Sekunden
```

#### Domain-Whitelist

Die `allowed_domains`-Liste ist die primare Sicherheitskontrolle fur das HTTP-Anfrage-Werkzeug. Nur Anfragen an Domains in dieser Liste sind erlaubt. Domain-Matching-Regeln:

| Muster | Beispiel | Stimmt uberein mit |
|--------|---------|-------------------|
| Exakte Domain | `"api.github.com"` | Nur `api.github.com` |
| Platzhalter-Subdomain | `"*.github.com"` | `api.github.com`, `raw.github.com` usw. |
| Top-Level-Domain | `"github.com"` | Nur `github.com` (nicht Subdomains standardmassig) |

::: warning
Eine leere `allowed_domains`-Liste bedeutet, dass keine HTTP-Anfragen erlaubt sind, selbst wenn das Werkzeug aktiviert ist. Dies ist der sichere Standard.
:::

### Verwendung

#### GET-Anfrage

Daten von einer REST-API abrufen:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "GET",
    "url": "https://api.github.com/repos/sylvode/prx/releases/latest",
    "headers": {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer ghp_xxxxxxxxxxxx"
    }
  }
}
```

#### POST-Anfrage

Daten an einen API-Endpunkt senden:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "POST",
    "url": "https://api.example.com/webhooks",
    "headers": {
      "Content-Type": "application/json"
    },
    "body": "{\"event\": \"task_completed\", \"data\": {\"task_id\": 42}}"
  }
}
```

#### PUT-Anfrage

Eine Ressource aktualisieren:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "PUT",
    "url": "https://api.example.com/config/settings",
    "headers": {
      "Content-Type": "application/json",
      "Authorization": "Bearer token-here"
    },
    "body": "{\"theme\": \"dark\", \"language\": \"en\"}"
  }
}
```

#### DELETE-Anfrage

Eine Ressource entfernen:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "DELETE",
    "url": "https://api.example.com/items/42",
    "headers": {
      "Authorization": "Bearer token-here"
    }
  }
}
```

### Parameter

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `method` | `string` | Nein | `"GET"` | HTTP-Methode: `"GET"`, `"POST"`, `"PUT"`, `"PATCH"`, `"DELETE"`, `"HEAD"`, `"OPTIONS"` |
| `url` | `string` | Ja | -- | Die vollstandige anzufragende URL. Muss HTTPS oder HTTP sein. Die Domain muss in `allowed_domains` stehen. |
| `headers` | `object` | Nein | `{}` | Schlussel-Wert-Zuordnung von HTTP-Headern fur die Anfrage |
| `body` | `string` | Nein | -- | Anfrage-Body (fur POST-, PUT-, PATCH-Methoden) |
| `timeout_secs` | `integer` | Nein | Konfigurationswert (`30`) | Per-Anfrage-Timeout-Uberschreibung in Sekunden |

**Ruckgabe:**

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `success` | `bool` | `true`, wenn die Anfrage abgeschlossen wurde (auch bei Nicht-2xx-Statuscodes) |
| `output` | `string` | Antwort-Body (Text), gekurzt auf `max_response_size`. Enthalt Statuscode und Header in strukturierter Ausgabe. |
| `error` | `string?` | Fehlermeldung, wenn die Anfrage fehlschlug (Domain blockiert, Timeout, Verbindungsfehler) |

#### Antwortformat

Das Werkzeug gibt eine strukturierte Ausgabe zuruck mit:

```
Status: 200 OK
Content-Type: application/json

{
  "name": "prx",
  "version": "0.8.0",
  ...
}
```

Fur Nicht-Text-Antworten (Binardaten) meldet das Werkzeug die Antwortgrosse und den Content-Type, ohne den Body einzuschliessen.

### Haufige Muster

#### API-Integration

Das HTTP-Anfrage-Werkzeug wird haufig zur Integration mit externen Diensten verwendet:

```
Agent denkt: Der Benutzer mochte den CI-Status seines PR prufen.
  1. [http_request] GET https://api.github.com/repos/owner/repo/pulls/42/checks
  2. [parst JSON-Antwort]
  3. [meldet Status an Benutzer]
```

#### Webhook-Zustellung

Benachrichtigungen an externe Systeme senden:

```
Agent denkt: Aufgabe abgeschlossen, muss den Webhook benachrichtigen.
  1. [http_request] POST https://hooks.slack.com/services/T.../B.../xxx
     body: {"text": "Task #42 completed successfully"}
```

#### Datenabruf

Strukturierte Daten zur Analyse abrufen:

```
Agent denkt: Muss Paketmetadaten nachschlagen.
  1. [http_request] GET https://crates.io/api/v1/crates/tokio
  2. [extrahiert Version, Download-Anzahl, Abhangigkeiten]
```

### Sicherheit

#### Standardmassig verweigert

Das HTTP-Anfrage-Werkzeug verwendet ein standardmassig verweigerndes Sicherheitsmodell. Wenn eine Domain nicht explizit in `allowed_domains` aufgefuhrt ist, wird die Anfrage blockiert, bevor eine Netzwerkverbindung hergestellt wird. Dies verhindert:

- **Server-Side Request Forgery (SSRF)**: Der Agent kann keine Anfragen an interne Netzwerkadressen (`localhost`, `10.x.x.x`, `192.168.x.x`) stellen, es sei denn, explizit erlaubt
- **Datenexfiltration**: Der Agent kann keine Daten an beliebige externe Server senden
- **DNS-Rebinding**: Die Domain wird zum Anfragezeitpunkt gepruft, nicht nur bei der DNS-Auflosung

#### Anmeldedaten-Behandlung

Das HTTP-Anfrage-Werkzeug injiziert keine Anmeldedaten automatisch. Wenn der Agent sich bei einer API authentifizieren muss, muss er Authentifizierungs-Header explizit in den Werkzeugaufruf-Argumenten angeben. Das bedeutet:

- API-Schlussel sind im Werkzeugaufruf (und Audit-Protokoll) sichtbar
- Der Agent kann nur Anmeldedaten verwenden, die ihm gegeben oder aus dem Gedachtnis abgerufen wurden
- Anmeldedaten-Leckage an nicht autorisierte Domains wird durch die Domain-Whitelist verhindert

Erwagen Sie die Verwendung von `[security.tool_policy]`, um `http_request` fur sensible API-Aufrufe als uberwacht zu markieren:

```toml
[security.tool_policy.tools]
http_request = "supervised"
```

#### Antwortgrossen-Limits

Die `max_response_size`-Einstellung (Standard: 1 MB) verhindert Speichererschopfung durch unerwartet grosse Antworten. Antworten, die dieses Limit uberschreiten, werden gekurzt und ein Hinweis wird an die Ausgabe angehangt.

#### Timeout-Schutz

Die `timeout_secs`-Einstellung (Standard: 30 Sekunden) verhindert, dass der Agent bei langsamen oder nicht reagierenden Servern hangt. Timeouts werden auf Verbindungsebene durchgesetzt.

#### Proxy-Unterstutzung

Wenn `[proxy]` konfiguriert ist, werden HTTP-Anfragen uber den konfigurierten Proxy geleitet:

```toml
[proxy]
enabled = true
https_proxy = "socks5://127.0.0.1:1080"
no_proxy = ["localhost", "127.0.0.1"]
```

#### Audit-Protokollierung

Alle HTTP-Anfragen werden im Audit-Protokoll aufgezeichnet, wenn aktiviert, einschliesslich:

- Anfragemethode und URL
- Anfrage-Header (mit redigierten sensiblen Werten)
- Antwort-Statuscode
- Antwortgrosse
- Erfolgs-/Fehlerstatus

### Verwandte Seiten

- [Web-Suche](#web-search) -- das Web durchsuchen und Seiteninhalte abrufen
- [Browser-Werkzeug](#browser) -- vollstandige Browser-Automatisierung fur Webseiten
- [MCP-Integration](#mcp) -- Verbindung zu externen Werkzeugen uber MCP-Protokoll
- [Konfigurationsreferenz](/de/prx/config/reference) -- `[http_request]`-Konfigurationsfelder
- [Proxy-Konfiguration](/de/prx/config/reference#proxy) -- Ausgehende Proxy-Einstellungen
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- alle Werkzeuge und Registry-System

---

## Messaging {#messaging}

PRX bietet zwei Messaging-Werkzeuge, die es Agenten ermoglichen, Nachrichten uber Kommunikationskanale zuruckzusenden. Das `message_send`-Werkzeug ist die High-Level-Schnittstelle zum Senden von Text-, Medien- und Sprachnachrichten an jeden konfigurierten Kanal, wahrend das `gateway`-Werkzeug Low-Level-Zugriff auf das Axum HTTP/WebSocket-Gateway fur rohe Nachrichtenzustellung bietet.

Messaging-Werkzeuge werden auf Gateway-Ebene registriert und sind verfugbar, wenn ein Kanal aktiv ist. Das `message_send`-Werkzeug routet Nachrichten automatisch zum aktiven Kanal (Telegram, Discord, Slack, CLI usw.), wahrend das `gateway`-Werkzeug direkten Gateway-Protokollzugriff fur fortgeschrittene Anwendungsfalle bietet.

Diese Werkzeuge erganzen das eingehende Kanalsystem. Wahrend Kanale den Empfang von Nachrichten von Benutzern und deren Weiterleitung an den Agenten handhaben, bearbeiten Messaging-Werkzeuge die ausgehende Richtung -- das Senden von agentengeneriertem Inhalt zuruck an Benutzer.

### Konfiguration

Messaging-Werkzeuge haben keinen eigenen Konfigurationsabschnitt. Ihre Verfugbarkeit hangt von der Kanal- und Gateway-Konfiguration ab:

```toml
# Gateway-Konfiguration (Messaging-Werkzeuge hangen davon ab)
[gateway]
host = "127.0.0.1"
port = 16830

# Kanal-Konfiguration (message_send routet zum aktiven Kanal)
[channels_config]
cli = true
message_timeout_secs = 300

[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["alice", "bob"]
stream_mode = "partial"
```

Das `message_send`-Werkzeug ist verfugbar, sobald mindestens ein Kanal aktiv ist. Das `gateway`-Werkzeug ist immer in `all_tools()` registriert.

### Werkzeug-Referenz

#### message_send

Sendet eine Nachricht an jeden konfigurierten Kanal und Empfanger. Das Werkzeug routet automatisch zum aktiven Kanal -- dem Kanal, uber den die aktuelle Konversation stattfindet.

**Textnachricht senden:**

```json
{
  "name": "message_send",
  "arguments": {
    "text": "The build completed successfully. All 42 tests passed.",
    "channel": "telegram"
  }
}
```

**Medien (Bild/Datei) senden:**

```json
{
  "name": "message_send",
  "arguments": {
    "media_path": "/tmp/screenshot.png",
    "caption": "Current dashboard state",
    "channel": "telegram"
  }
}
```

**Sprachnachricht senden:**

```json
{
  "name": "message_send",
  "arguments": {
    "voice_path": "/tmp/summary.mp3",
    "channel": "telegram"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `text` | `string` | Bedingt | -- | Textnachrichteninhalt (erforderlich wenn kein Medien/Sprache) |
| `channel` | `string` | Nein | Aktiver Kanal | Zielkanalname (automatisch erkannt, wenn weggelassen) |
| `recipient` | `string` | Nein | Aktueller Benutzer | Empfangerbezeichner (Benutzer-ID, Chat-ID usw.) |
| `media_path` | `string` | Nein | -- | Pfad zur Mediendatei (Bild, Dokument, Video) |
| `caption` | `string` | Nein | -- | Bildunterschrift fur Mediennachrichten |
| `voice_path` | `string` | Nein | -- | Pfad zur Sprach-/Audiodatei |
| `reply_to` | `string` | Nein | -- | Nachrichten-ID, auf die geantwortet werden soll (plattformspezifisch) |

#### gateway

Low-Level-Gateway-Zugriff zum Senden roher Nachrichten uber das Axum HTTP/WebSocket-Gateway. Dieses Werkzeug ist fur fortgeschrittene Anwendungsfalle gedacht, bei denen `message_send` nicht ausreicht.

```json
{
  "name": "gateway",
  "arguments": {
    "action": "send",
    "payload": {
      "type": "text",
      "content": "Raw gateway message",
      "target": "ws://localhost:16830/ws"
    }
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `action` | `string` | Ja | -- | Gateway-Aktion: `"send"`, `"broadcast"`, `"status"` |
| `payload` | `object` | Bedingt | -- | Nachrichten-Payload (erforderlich fur `"send"` und `"broadcast"`) |

### Verwendung

#### Automatisches Kanal-Routing

In den meisten Fallen muss der Agent keinen Kanal angeben. Wenn ein Benutzer eine Nachricht uber Telegram sendet, wird die Antwort des Agenten automatisch zuruck an Telegram geroutet:

```
Benutzer (uber Telegram): Wie ist das Wetter?
Agent: [ruft message_send mit text="Aktuell 22°C und sonnig in Shanghai." auf]
       → Wird automatisch an Telegram, in denselben Chat, gesendet
```

#### Kanalübergreifendes Messaging

Der Agent kann Nachrichten an einen anderen Kanal als den senden, uber den die Konversation stattfindet:

```json
{
  "name": "message_send",
  "arguments": {
    "text": "Build failed! Check CI logs.",
    "channel": "discord",
    "recipient": "111222333"
  }
}
```

Dies ist nutzlich fur Benachrichtigungs-Workflows, bei denen der Agent einen Kanal uberwacht und Alarme an einen anderen sendet.

#### Medien-Zustellung

Der Agent kann Dateien, Bilder und Audio uber Messaging-Kanale senden:

1. Die Mediendatei generieren oder herunterladen
2. In einem temporaren Pfad speichern
3. Uber `message_send` mit `media_path` senden

```
Agent denkt: Benutzer hat ein Diagramm der Daten angefordert.
  1. [shell] python3 generate_chart.py --output /tmp/chart.png
  2. [message_send] media_path="/tmp/chart.png", caption="Monatliches Umsatzdiagramm"
```

#### Sprachnachrichten

Fur Kanale, die Sprache unterstutzen (Telegram, WhatsApp, Discord), kann der Agent Audionachrichten senden:

```
Agent denkt: Benutzer hat eine Sprachzusammenfassung angefordert.
  1. [tts] text="Here is your daily summary..." output="/tmp/summary.mp3"
  2. [message_send] voice_path="/tmp/summary.mp3"
```

### Kanal-Routing-Details

Wenn `message_send` ohne expliziten `channel`-Parameter aufgerufen wird, bestimmt PRX den Zielkanal anhand folgender Logik:

1. **Aktiver Sitzungskanal**: Der Kanal, der der aktuellen Agentensitzung zugeordnet ist (festgelegt, als die Sitzung durch eine eingehende Nachricht erstellt wurde)
2. **Standardkanal**: Wenn kein Sitzungskanal gesetzt ist, Fallback auf den ersten aktiven Kanal
3. **CLI-Fallback**: Wenn keine Kanale konfiguriert sind, geht die Ausgabe an stdout

#### Unterstutzte Kanal-Transporte

| Kanal | Text | Medien | Sprache | Antwort |
|-------|:----:|:------:|:-------:|:-------:|
| Telegram | Ja | Ja | Ja | Ja |
| Discord | Ja | Ja | Ja | Ja |
| Slack | Ja | Ja | Nein | Ja |
| WhatsApp | Ja | Ja | Ja | Ja |
| Signal | Ja | Ja | Nein | Ja |
| Matrix | Ja | Ja | Nein | Ja |
| E-Mail | Ja | Ja (Anhang) | Nein | Ja |
| CLI | Ja | Nein | Nein | Nein |

### Sicherheit

#### Kanalautorisierung

Ausgehende Nachrichten unterliegen denselben Kanalrichtlinien wie eingehende Nachrichten. Der Agent kann nur Nachrichten an Kanale senden, die konfiguriert und aktiv sind. Der Versuch, an einen nicht konfigurierten Kanal zu senden, gibt einen Fehler zuruck.

#### Empfangervalidierung

Wenn ein `recipient` angegeben ist, validiert PRX, dass der Empfanger uber den Zielkanal erreichbar ist. Fur Kanale mit `allowed_users`-Listen werden ausgehende Nachrichten an nicht aufgefuhrte Empfanger blockiert.

#### Ratenbegrenzung

Ausgehende Nachrichten unterliegen den Ratenlimits des Kanals (pro Plattform konfiguriert). Zum Beispiel erzwingt Telegram API-Ratenlimits, die PRX mit automatischem Backoff respektiert.

#### Richtlinien-Engine

Messaging-Werkzeuge konnen uber die Sicherheitsrichtlinie gesteuert werden:

```toml
[security.tool_policy.tools]
message_send = "allow"
gateway = "supervised"     # Genehmigung fur rohen Gateway-Zugriff erfordern
```

#### Audit-Protokollierung

Alle ausgehenden Nachrichten werden im Audit-Protokoll aufgezeichnet:

- Zielkanal und Empfanger
- Nachrichtentyp (Text, Medien, Sprache)
- Zeitstempel
- Zustellungsstatus

Mediendateipfade werden protokolliert, Dateiinhalte werden jedoch nicht im Audit-Protokoll gespeichert.

### Verwandte Seiten

- [Kanal-Ubersicht](/de/prx/channels/) -- alle 19 unterstutzten Messaging-Plattformen
- [Gateway](/de/prx/gateway/) -- HTTP-API und WebSocket-Architektur
- [Gateway HTTP-API](/de/prx/gateway/#http-api) -- REST-API-Endpunkte
- [Gateway WebSocket](/de/prx/gateway/#websocket) -- Echtzeit-Streaming
- [Rendering-Werkzeuge (TTS)](#media) -- Text-to-Speech fur Sprachnachrichten
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- alle Werkzeuge und Registry-System

---

## Remote-Nodes {#nodes}

Das `nodes`-Werkzeug ermoglicht PRX-Agenten die Interaktion mit Remote-PRX-Instanzen in einer verteilten Bereitstellung. Ein Node ist ein separater PRX-Daemon, der auf einer anderen Maschine lauft -- potenziell mit unterschiedlichen Hardwarefahigkeiten, Netzwerkzugriff oder Werkzeugkonfigurationen -- und der mit der Controller-Instanz gepaart wurde.

Uber das `nodes`-Werkzeug kann ein Agent verfugbare Nodes entdecken, ihren Gesundheitszustand prufen, Aufgaben an Nodes mit spezialisierten Fahigkeiten (z.B. GPU-Zugriff) weiterleiten und Ergebnisse abrufen. Dies ermoglicht Arbeitslastverteilung, Umgebungsspezialisierung und geografische Verteilung von Agentenaufgaben.

Das `nodes`-Werkzeug ist in der `all_tools()`-Registry registriert und immer verfugbar. Die tatsachliche Funktionalitat hangt von der Node-Konfiguration ab und davon, ob Remote-Peers gepaart wurden.

### Konfiguration

#### Controller-Modus

Der Controller ist die primare PRX-Instanz, die Arbeit uber Nodes orchestriert:

```toml
[node]
mode = "controller"
node_id = "primary"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"          # "static" | "mdns"
peers = [
  "192.168.1.101:3121",   # GPU-Host
  "192.168.1.102:3121",   # Staging-Umgebung
]
```

#### Node-Modus

Ein Node ist eine PRX-Instanz, die delegierte Arbeit von einem Controller annimmt:

```toml
[node]
mode = "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.101:3121"
controller = "192.168.1.100:3121"
```

#### Erkennungsmethoden

| Methode | Beschreibung | Anwendungsfall |
|---------|-------------|---------------|
| `static` | Explizite Liste von Peer-Adressen in der Konfiguration | Bekannte, stabile Infrastruktur |
| `mdns` | Automatische Erkennung uber Multicast-DNS im lokalen Netzwerk | Dynamische Umgebungen, Entwicklung |

```toml
# mDNS-Erkennung
[node.discovery]
method = "mdns"
service_name = "_prx._tcp.local."
```

### Verwendung

#### Verfugbare Nodes auflisten

Alle gepaarten Remote-Nodes mit ihrem Status entdecken und auflisten:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "list"
  }
}
```

**Beispielantwort:**

```
Nodes:
  1. gpu-host-01 (192.168.1.101:3121) - ONLINE
     Capabilities: gpu, cuda, python
     Load: 23%

  2. staging-01 (192.168.1.102:3121) - ONLINE
     Capabilities: docker, network-access
     Load: 5%
```

#### Node-Gesundheit prufen

Den Gesundheitszustand und die Fahigkeiten eines bestimmten Nodes abfragen:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "health",
    "node_id": "gpu-host-01"
  }
}
```

#### Aufgabe an Node senden

Eine Aufgabe an einen bestimmten Remote-Node zur Ausfuhrung weiterleiten:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "send",
    "node_id": "gpu-host-01",
    "task": "Run the ML inference pipeline on the uploaded dataset."
  }
}
```

#### Node-Ergebnisse abrufen

Ergebnisse einer zuvor gesendeten Aufgabe abrufen:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "result",
    "task_id": "task_xyz789"
  }
}
```

### Parameter

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `action` | `string` | Ja | -- | Node-Aktion: `"list"`, `"health"`, `"send"`, `"result"`, `"capabilities"` |
| `node_id` | `string` | Bedingt | -- | Ziel-Node-Bezeichner (erforderlich fur `"health"`, `"send"`) |
| `task` | `string` | Bedingt | -- | Aufgabenbeschreibung (erforderlich fur `"send"`) |
| `task_id` | `string` | Bedingt | -- | Aufgabenbezeichner (erforderlich fur `"result"`) |

**Ruckgabe:**

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `success` | `bool` | `true`, wenn die Operation abgeschlossen wurde |
| `output` | `string` | Operationsergebnis (Node-Liste, Gesundheitsstatus, Aufgabenergebnis usw.) |
| `error` | `string?` | Fehlermeldung, wenn die Operation fehlschlug (Node nicht erreichbar, Aufgabe nicht gefunden usw.) |

### Architektur

Das PRX-Node-System verwendet eine Controller-Node-Topologie:

```
┌──────────────────┐         ┌──────────────────┐
│   Controller     │         │   Node A         │
│   (primarer PRX) │◄──────► │   (gpu-host-01)  │
│                  │  mTLS   │   GPU, CUDA      │
│   Agentenschleife│         │   Lokale Tools   │
│   ├── nodes Tool │         └──────────────────┘
│   └── delegate   │
│                  │         ┌──────────────────┐
│                  │◄──────► │   Node B         │
│                  │  mTLS   │   (staging-01)   │
│                  │         │   Docker, Net    │
└──────────────────┘         └──────────────────┘
```

#### Kommunikationsprotokoll

Nodes kommunizieren uber ein benutzerdefiniertes Protokoll uber TCP mit gegenseitiger TLS-Authentifizierung (mTLS):

1. **Pairing**: Ein Node wird mit einem Controller uber einen Challenge-Response-Handshake gepaart (siehe [Node-Pairing](/de/prx/nodes/#pairing))
2. **Heartbeat**: Gepaarte Nodes senden periodische Heartbeats, um Gesundheit und Fahigkeiten zu melden
3. **Aufgabenverteilung**: Der Controller sendet Aufgaben mit serialisiertem Kontext an Nodes
4. **Ergebnisruckgabe**: Nodes geben Aufgabenergebnisse mit strukturierter Ausgabe zuruck

#### Fahigkeitsbekanntmachung

Jeder Node gibt seine Fahigkeiten bekannt, die der Controller fur intelligentes Aufgaben-Routing verwendet:

- **Hardware**: `gpu`, `cuda`, `tpu`, `high-memory`
- **Software**: `docker`, `python`, `rust`, `nodejs`
- **Netzwerk**: `network-access`, `vpn-connected`, `internal-network`
- **Werkzeuge**: Liste der auf dem Node verfugbaren PRX-Werkzeuge

### Haufige Muster

#### GPU-beschleunigte Aufgaben

ML- und rechenintensive Aufgaben an GPU-ausgestattete Nodes weiterleiten:

```
Agent: Der Benutzer mochte eine Bildklassifizierung durchfuhren.
  1. [nodes] action="list" → findet gpu-host-01 mit CUDA
  2. [nodes] action="send", node_id="gpu-host-01", task="Run image classification on /data/images/"
  3. [wartet auf Abschluss]
  4. [nodes] action="result", task_id="task_abc123"
```

#### Umgebungsisolation

Nodes fur Aufgaben verwenden, die bestimmte Umgebungen erfordern:

```
Agent: Muss das Bereitstellungsskript in einer Staging-Umgebung testen.
  1. [nodes] action="send", node_id="staging-01", task="Run deploy.sh and verify all services start"
  2. [nodes] action="result", task_id="task_def456"
```

#### Lastverteilung

Arbeit uber mehrere Nodes zur parallelen Ausfuhrung verteilen:

```
Agent: 3 Datensatze gleichzeitig verarbeiten.
  1. [nodes] action="send", node_id="node-a", task="Process dataset-1.csv"
  2. [nodes] action="send", node_id="node-b", task="Process dataset-2.csv"
  3. [nodes] action="send", node_id="node-c", task="Process dataset-3.csv"
  4. [Ergebnisse von allen dreien sammeln]
```

### Sicherheit

#### Gegenseitige TLS-Authentifizierung

Jede Node-Kommunikation verwendet mTLS. Sowohl der Controller als auch der Node mussen wahrend des TLS-Handshakes gultige Zertifikate vorlegen. Zertifikate werden wahrend des Pairing-Prozesses ausgetauscht.

#### Pairing-Anforderung

Nodes mussen einen Pairing-Handshake abschliessen, bevor sie Aufgaben austauschen konnen. Nicht gepaarte Nodes werden auf Verbindungsebene abgelehnt. Siehe [Node-Pairing](/de/prx/nodes/#pairing) fur das Pairing-Protokoll.

#### Aufgabenisolation

An Remote-Nodes gesendete Aufgaben werden innerhalb der Sicherheitsrichtlinie des Nodes ausgefuhrt. Die Sandbox-Konfiguration, Werkzeugbeschrankungen und Ressourcenlimits des Nodes gelten unabhangig von den Einstellungen des Controllers.

#### Netzwerksicherheit

- Node-Kommunikationsports sollten per Firewall nur fur bekannte Controller-/Node-Adressen erlaubt werden
- mDNS-Erkennung ist auf das lokale Netzwerksegment beschrankt
- Statische Peer-Listen werden fur Produktionsbereitstellungen empfohlen

#### Richtlinien-Engine

Das `nodes`-Werkzeug unterliegt der Sicherheitsrichtlinie:

```toml
[security.tool_policy.tools]
nodes = "supervised"       # Genehmigung erfordern, bevor Aufgaben an Remote-Nodes gesendet werden
```

### Verwandte Seiten

- [Remote-Nodes](/de/prx/nodes/) -- Node-System-Architektur
- [Node-Pairing](/de/prx/nodes/#pairing) -- Pairing-Protokoll und Zertifikataustausch
- [Kommunikationsprotokoll](/de/prx/nodes/#protocol) -- Wire-Protokoll-Details
- [Sicherheits-Pairing](/de/prx/security/policy-engine#pairing) -- Sicherheitsmodell fur Gerate-Pairing
- [Sitzungen & Agenten](/de/prx/tools/#sessions) -- Alternative fur lokale Multi-Agenten-Ausfuhrung
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- alle Werkzeuge und Registry-System

---

## Medien-Werkzeuge {#media}

PRX enthalt funf medienbezogene Werkzeuge, die Bildverarbeitung, Bildschirmaufnahme, Text-to-Speech-Synthese und strukturiertes Inhalts-Rendering umfassen. Diese Werkzeuge ermoglichen es Agenten, mit visuellem und Audio-Inhalt zu arbeiten -- Bilder in der Grosse andern, Screenshots fur visuelles Reasoning aufnehmen, Sprachnachrichten generieren und Diagramme und Grafiken rendern.

Medien-Werkzeuge sind auf zwei Kategorien in der Werkzeug-Registry verteilt. Die Vision-Werkzeuge (`image`, `image_info`, `screenshot`) sind immer in `all_tools()` registriert. Die Rendering-Werkzeuge (`tts`, `canvas`) werden registriert, wenn ein Kanal aktiv ist bzw. bedingungslos.

Zusammen geben diese Werkzeuge PRX-Agenten multimodale Ausgabefahigkeiten und erlauben ihnen, Bilder, Audio und visuelle Artefakte neben Textantworten zu produzieren.

### Konfiguration

Medien-Werkzeuge haben minimale Konfiguration. Die meisten Einstellungen werden auf Kanalebene (fur die Zustellung) oder uber den LLM-Anbieter (fur Vision-Modellfahigkeiten) gesteuert:

```toml
# Browser-Konfiguration beeinflusst Screenshot-Fahigkeiten
[browser]
enabled = true
backend = "rust_native"

# Kanal-Konfiguration beeinflusst TTS-Zustellung
[channels_config.telegram]
bot_token = "..."
stream_mode = "partial"

# Kein eigener Medien-Werkzeug-Konfigurationsabschnitt
# Vision-Werkzeuge sind immer in all_tools() verfugbar
```

### Werkzeug-Referenz

#### image

Verarbeitet und transformiert Bilder. Unterstutzt Grossenanderung, Zuschnitt und Formatkonvertierung.

**Bild in der Grosse andern:**

```json
{
  "name": "image",
  "arguments": {
    "action": "resize",
    "path": "/home/user/photo.png",
    "width": 800,
    "height": 600
  }
}
```

**Bild zuschneiden:**

```json
{
  "name": "image",
  "arguments": {
    "action": "crop",
    "path": "/home/user/photo.png",
    "x": 100,
    "y": 50,
    "width": 400,
    "height": 300
  }
}
```

**Format konvertieren:**

```json
{
  "name": "image",
  "arguments": {
    "action": "convert",
    "path": "/home/user/photo.png",
    "format": "jpeg",
    "output": "/home/user/photo.jpg"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `action` | `string` | Ja | -- | Operation: `"resize"`, `"crop"`, `"convert"` |
| `path` | `string` | Ja | -- | Pfad zur Quellbilddatei |
| `width` | `integer` | Bedingt | -- | Zielbreite (fur Grossenanderung und Zuschnitt) |
| `height` | `integer` | Bedingt | -- | Zielhohe (fur Grossenanderung und Zuschnitt) |
| `x` | `integer` | Bedingt | -- | X-Offset fur Zuschnittursprung |
| `y` | `integer` | Bedingt | -- | Y-Offset fur Zuschnittursprung |
| `format` | `string` | Bedingt | -- | Zielformat fur Konvertierung: `"png"`, `"jpeg"`, `"webp"`, `"gif"` |
| `output` | `string` | Nein | Uberschreibt Quelle | Ausgabedateipfad |

#### image_info

Extrahiert Metadaten und Abmessungen aus Bilddateien, ohne sie zu modifizieren.

```json
{
  "name": "image_info",
  "arguments": {
    "path": "/home/user/photo.png"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `path` | `string` | Ja | -- | Pfad zur Bilddatei |

**Gibt Informationen zuruck einschliesslich:**

| Feld | Beschreibung |
|------|-------------|
| Breite | Bildbreite in Pixeln |
| Hohe | Bildhohe in Pixeln |
| Format | Bildformat (PNG, JPEG, WebP usw.) |
| Farbraum | RGB, RGBA, Graustufen usw. |
| Dateigrosse | Grosse auf der Festplatte |
| DPI | Auflosung (falls in Metadaten verfugbar) |

#### screenshot

Nimmt Screenshots des aktuellen Bildschirms oder bestimmter Fenster auf. Nutzlich fur visuelle Reasoning-Aufgaben, bei denen der Agent den aktuellen Zustand des Desktops oder einer Anwendung beobachten muss.

```json
{
  "name": "screenshot",
  "arguments": {
    "target": "screen"
  }
}
```

```json
{
  "name": "screenshot",
  "arguments": {
    "target": "window",
    "window_name": "Firefox"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `target` | `string` | Nein | `"screen"` | Was aufgenommen werden soll: `"screen"` (gesamter Bildschirm) oder `"window"` (bestimmtes Fenster) |
| `window_name` | `string` | Bedingt | -- | Fenstertitel zum Aufnehmen (erforderlich wenn `target = "window"`) |
| `output` | `string` | Nein | Automatisch generierter Temp-Pfad | Ausgabedateipfad fur den Screenshot |

Screenshots werden als PNG-Dateien gespeichert. Bei Verwendung mit visionfahigen LLMs (GPT-4o, Claude Sonnet usw.) kann der Screenshot in die nachste Nachricht fur visuelle Analyse eingebunden werden.

#### tts

Text-to-Speech-Synthese. Konvertiert Text in eine Audiodatei und sendet sie als Sprachnachricht an die aktuelle Konversation. Das Werkzeug ubernimmt die MP3-Generierung, optionale M4A-Konvertierung und Zustellung uber den aktiven Kanal.

```json
{
  "name": "tts",
  "arguments": {
    "text": "Good morning! Here is your daily briefing. Three tasks are due today."
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `text` | `string` | Ja | -- | Der in Sprache umzuwandelnde Text |
| `language` | `string` | Nein | `"en"` | Sprachcode fur die Sprachsynthese |
| `voice` | `string` | Nein | Anbieter-Standard | Stimmenbezeichner (anbieterspezifisch) |

Das TTS-Werkzeug erfordert einen aktiven Kanal, der Sprachnachrichten unterstutzt (Telegram, WhatsApp, Discord). Auf Kanalen, die Sprache nicht unterstutzen, gibt das Werkzeug einen Fehler zuruck.

**TTS-Pipeline:**

1. Text wird an den TTS-Anbieter gesendet (eingebaut oder extern)
2. Audio wird als MP3 generiert
3. Wenn der Kanal M4A erfordert (z.B. einige mobile Clients), wird automatische Konvertierung durchgefuhrt
4. Die Audiodatei wird uber `message_send` als Sprachnachricht zugestellt

#### canvas

Rendert strukturierte Inhalte fur visuelle Ausgabe. Unterstutzt Tabellen, Diagramme, Grafiken und formatierte Layouts.

```json
{
  "name": "canvas",
  "arguments": {
    "type": "table",
    "data": {
      "headers": ["Name", "Status", "Score"],
      "rows": [
        ["Module A", "Passed", "98"],
        ["Module B", "Failed", "45"],
        ["Module C", "Passed", "87"]
      ]
    }
  }
}
```

```json
{
  "name": "canvas",
  "arguments": {
    "type": "diagram",
    "content": "graph LR\n  A[Input] --> B[Process]\n  B --> C[Output]"
  }
}
```

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `type` | `string` | Ja | -- | Inhaltstyp: `"table"`, `"chart"`, `"diagram"`, `"code"` |
| `data` | `object` | Bedingt | -- | Strukturierte Daten fur Tabellen und Diagramme |
| `content` | `string` | Bedingt | -- | Textinhalt fur Diagramme (Mermaid-Syntax) und Code-Blocke |
| `format` | `string` | Nein | `"png"` | Ausgabeformat: `"png"`, `"svg"`, `"html"` |
| `output` | `string` | Nein | Automatisch generierter Temp-Pfad | Ausgabedateipfad |

### Verwendungsmuster

#### Visueller Reasoning-Workflow

Screenshots mit visionfahigen LLMs verwenden, um UI-Zustande zu verstehen:

```
Agent denkt: Muss uberprufen, ob die Webanwendung korrekt aussieht.
  1. [browser] action="navigate", url="https://app.example.com/dashboard"
  2. [screenshot] target="screen"
  3. [LLM-Vision-Analyse des Screenshots]
  4. "Das Dashboard zeigt 3 aktive Alarme und ein Diagramm mit sinkenden Metriken..."
```

#### Berichtsgenerierung

Visuelle Berichte mit Diagrammen und Tabellen generieren:

```
Agent denkt: Benutzer mochte einen Projektstatusbericht.
  1. [memory_search] query="project status"
  2. [canvas] type="table", data={Projektstatusdaten}
  3. [canvas] type="chart", data={Fortschrittsdiagramm-Daten}
  4. [message_send] media_path="/tmp/status_table.png", caption="Projektstatus"
  5. [message_send] media_path="/tmp/progress_chart.png", caption="Sprint-Fortschritt"
```

#### Sprach-Interaktion

Audio-Antworten fur Freisprechen-Szenarien bereitstellen:

```
Agent denkt: Benutzer hat eine Sprachzusammenfassung angefordert.
  1. [memory_recall] query="today's meetings and tasks"
  2. [tts] text="You have 3 meetings today. The first is at 10 AM with the engineering team..."
  → Sprachnachricht uber Telegram zugestellt
```

### Sicherheit

#### Dateisystemzugriff

Bild- und Screenshot-Werkzeuge lesen und schreiben Dateien auf dem lokalen Dateisystem. Diese Operationen unterliegen derselben Sicherheitsrichtlinie wie `file_read` und `file_write`:

- Pfadvalidierung verhindert Zugriff ausserhalb erlaubter Verzeichnisse
- Dateischreiboperationen respektieren die Sicherheitsrichtlinienregeln
- Temporare Dateien werden standardmassig in `TMPDIR` geschrieben

#### TTS-Datenschutz

Sprachnachrichten konnen sensible Informationen aus der Konversation enthalten. Beachten Sie:

- TTS-Inhalt wird an den TTS-Anbieter gesendet (potenziell extern)
- Generierte Audiodateien werden temporar auf der Festplatte gespeichert
- Sprachnachrichten werden uber den Kanal zugestellt und unterliegen der Datenschutzrichtlinie der Plattform

#### Canvas-Inhaltssicherheit

Das Canvas-Werkzeug rendert vom Benutzer bereitgestellte Daten. Beim Rendern von Diagrammen mit Mermaid-Syntax wird der Inhalt lokal verarbeitet und bezieht keine externen Dienste ein.

#### Richtlinien-Engine

Medien-Werkzeuge konnen individuell gesteuert werden:

```toml
[security.tool_policy.tools]
image = "allow"
image_info = "allow"
screenshot = "supervised"    # Genehmigung fur Screenshots erfordern
tts = "allow"
canvas = "allow"
```

### Verwandte Seiten

- [Browser-Werkzeug](#browser) -- Web-Automatisierung mit Screenshot-Unterstutzung
- [Messaging](#messaging) -- Medien und Sprache uber Kanale zustellen
- [Kanal-Ubersicht](/de/prx/channels/) -- Kanal-Medienfahigkeiten-Matrix
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- alle Werkzeuge und Registry-System

---

## MCP-Integration {#mcp}

PRX implementiert einen Model Context Protocol (MCP) Client, der sich mit externen MCP-Servern verbindet und deren Werkzeuge dem Agenten zur Verfugung stellt. MCP ist ein offenes Protokoll, das standardisiert, wie LLM-Anwendungen mit externen Werkzeuganbietern kommunizieren, und ermoglicht PRX die Integration mit einem wachsenden Okosystem MCP-kompatibler Server fur Dateisysteme, Datenbanken, APIs und mehr.

Das `mcp`-Werkzeug ist Feature-gesteuert und erfordert `mcp.enabled = true` mit mindestens einem definierten Server. PRX unterstutzt sowohl Stdio-Transport (lokale Prozesskommunikation) als auch HTTP-Transport (Remote-Server-Kommunikation). Werkzeuge von MCP-Servern werden zur Laufzeit dynamisch uber die `tools/list`-Protokollmethode erkannt und mit Namensraumen versehen, um Kollisionen mit eingebauten Werkzeugen zu vermeiden.

PRX unterstutzt auch die Workspace-lokale `mcp.json`-Erkennung, die dem gleichen Format folgt, das von VS Code und Claude Desktop verwendet wird, was das Teilen von MCP-Server-Konfigurationen uber Werkzeuge hinweg erleichtert.

### Konfiguration

#### Server-Definitionen in config.toml

Definieren Sie MCP-Server unter dem Abschnitt `[mcp.servers]`:

```toml
[mcp]
enabled = true

# ── Stdio-Transport (lokaler Prozess) ──────────────────────────
[mcp.servers.filesystem]
transport = "stdio"
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
enabled = true
startup_timeout_ms = 10000
request_timeout_ms = 30000
tool_name_prefix = "fs"

[mcp.servers.github]
transport = "stdio"
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_xxxxxxxxxxxx" }
tool_name_prefix = "gh"

[mcp.servers.sqlite]
transport = "stdio"
command = "uvx"
args = ["mcp-server-sqlite", "--db-path", "/home/user/data.db"]
tool_name_prefix = "sql"

# ── HTTP-Transport (Remote-Server) ───────────────────────────
[mcp.servers.remote-api]
transport = "http"
url = "https://mcp.example.com/sse"
request_timeout_ms = 60000
tool_name_prefix = "api"

[mcp.servers.streamable]
transport = "streamable_http"
url = "http://localhost:8090/mcp"
request_timeout_ms = 30000
```

#### Per-Server-Konfiguration

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `enabled` | `bool` | `true` | Diesen Server aktivieren oder deaktivieren |
| `transport` | `string` | `"stdio"` | Transporttyp: `"stdio"`, `"http"`, `"streamable_http"` |
| `command` | `string` | -- | Befehl fur Stdio-Transport (z.B. `"npx"`, `"uvx"`, `"node"`) |
| `args` | `string[]` | `[]` | Argumente fur den Stdio-Befehl |
| `url` | `string` | -- | URL fur HTTP-Transport |
| `env` | `map` | `{}` | Umgebungsvariablen fur den Stdio-Prozess |
| `startup_timeout_ms` | `u64` | `10000` | Maximale Wartezeit fur Server-Startup |
| `request_timeout_ms` | `u64` | `30000` | Per-Anfrage-Timeout |
| `tool_name_prefix` | `string` | `"mcp"` | Prafix fur Werkzeugnamen (z.B. `"fs"` ergibt `"fs_read_file"`) |
| `allow_tools` | `string[]` | `[]` | Werkzeug-Whitelist (leer = alle erkannten Werkzeuge erlauben) |
| `deny_tools` | `string[]` | `[]` | Werkzeug-Blacklist (hat Vorrang vor der Whitelist) |

#### Workspace-lokale mcp.json

PRX erkennt MCP-Server aus einer Workspace-lokalen `mcp.json`-Datei, die dem gleichen Format wie VS Code und Claude Desktop folgt:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["./my-mcp-server/index.js"],
      "env": { "API_KEY": "..." }
    },
    "python-tools": {
      "command": "python3",
      "args": ["-m", "my_mcp_module"],
      "env": {}
    }
  }
}
```

Platzieren Sie diese Datei im Workspace-Stammverzeichnis. PRX pruft `mcp.json` beim Start und wenn Werkzeuge aktualisiert werden.

**Sichere-Launcher-Whitelist**: Befehle in `mcp.json` sind auf eine Whitelist sicherer Launcher beschrankt:

| Launcher | Sprache / Plattform |
|----------|-------------------|
| `npx` | Node.js (npm) |
| `node` | Node.js |
| `python` | Python |
| `python3` | Python 3 |
| `uvx` | Python (uv) |
| `uv` | Python (uv) |
| `deno` | Deno |
| `bun` | Bun |
| `docker` | Docker |
| `cargo` | Rust |
| `go` | Go |
| `ruby` | Ruby |
| `php` | PHP |
| `dotnet` | .NET |
| `java` | Java |

Befehle, die nicht in dieser Whitelist stehen, werden abgelehnt, um die Ausfuhrung beliebiger Binardateien uber `mcp.json`-Dateien zu verhindern.

### Verwendung

#### Dynamische Werkzeugerkennung

MCP-Werkzeuge werden automatisch erkannt, wenn der MCP-Client sich mit Servern verbindet. Der Agent sieht sie als regulare Werkzeuge in seiner Werkzeug-Registry:

```
Verfugbare MCP-Werkzeuge:
  fs_read_file          - Read the contents of a file
  fs_write_file         - Write content to a file
  fs_list_directory     - List directory contents
  gh_create_issue       - Create a GitHub issue
  gh_search_code        - Search code on GitHub
  sql_query             - Execute a SQL query
  sql_list_tables       - List database tables
```

#### Werkzeug-Namensraumbildung

Die Werkzeuge jedes MCP-Servers werden mit dem konfigurierten `tool_name_prefix` versehen, um Namenskollisionen zu vermeiden:

- Server `filesystem` mit Prafix `"fs"` stellt `fs_read_file`, `fs_write_file` usw. bereit
- Server `github` mit Prafix `"gh"` stellt `gh_create_issue`, `gh_search_code` usw. bereit
- Server `sqlite` mit Prafix `"sql"` stellt `sql_query`, `sql_list_tables` usw. bereit

Wenn zwei Server ein Werkzeug mit demselben Basisnamen bereitstellen, unterscheidet das Prafix sie.

#### Werkzeug-Aktualisierung

Das `mcp`-Werkzeug unterstutzt einen `refresh()`-Hook, der Werkzeuge vor jedem Agenten-Turn neu erkennt. Das bedeutet:

- Neue Werkzeuge, die einem MCP-Server hinzugefugt werden, sind ohne Neustart von PRX verfugbar
- Entfernte Werkzeuge werden dem LLM nicht mehr angeboten
- Werkzeug-Schema-Anderungen werden sofort reflektiert

#### Agenten-Aufruf

Der Agent ruft MCP-Werkzeuge genauso auf wie eingebaute Werkzeuge:

```json
{
  "name": "gh_create_issue",
  "arguments": {
    "owner": "prx",
    "repo": "prx",
    "title": "Add support for MCP resource subscriptions",
    "body": "PRX should support MCP resource change notifications..."
  }
}
```

PRX leitet diesen Aufruf an den entsprechenden MCP-Server weiter, sendet die Anfrage uber den konfigurierten Transport und gibt das Ergebnis an das LLM zuruck.

### Transport-Details

#### Stdio-Transport

Der Stdio-Transport startet den MCP-Server als Kindprozess und kommuniziert uber Stdin/Stdout mit JSON-RPC:

```
PRX-Prozess
    │
    ├── stdin  ──→ MCP-Server-Prozess
    └── stdout ←── MCP-Server-Prozess
```

- Server wird bei erster Verwendung gestartet (Lazy-Initialisierung) oder beim Daemon-Start
- Prozess-Lebenszyklus wird von PRX verwaltet (Auto-Neustart bei Absturz)
- stderr-Ausgabe des Servers wird fur Diagnose erfasst

#### HTTP-Transport

Der HTTP-Transport verbindet sich mit einem Remote-MCP-Server uber HTTP:

```
PRX  ──HTTP/SSE──→  Remote-MCP-Server
```

- Unterstutzt Server-Sent Events (SSE) fur Streaming-Antworten
- Verbindung wird beim ersten Werkzeugaufruf hergestellt
- Unterstutzt Authentifizierung uber Header (pro Server konfigurierbar)

#### Streamable-HTTP-Transport

Der Streamable-HTTP-Transport verwendet das neuere MCP-Streamable-HTTP-Protokoll:

```
PRX  ──HTTP POST──→  MCP-Server (streamable)
     ←──Streaming──
```

Dieser Transport ist effizienter als SSE fur bidirektionale Kommunikation und ist der empfohlene Transport fur neue MCP-Server-Implementierungen.

### Parameter

Das MCP-Werkzeug selbst hat keine festen Parameter. Jeder MCP-Server stellt seine eigenen Werkzeuge mit ihren eigenen Parameter-Schemas bereit, die uber die `tools/list`-Protokollmethode erkannt werden. Die Parameter werden von den individuellen MCP-Server-Implementierungen definiert.

Das MCP-Meta-Werkzeug (fur Verwaltung) unterstutzt:

| Parameter | Typ | Erforderlich | Standard | Beschreibung |
|-----------|-----|-------------|----------|-------------|
| `action` | `string` | Nein | -- | Verwaltungsaktion: `"status"`, `"refresh"`, `"servers"` |

### Sicherheit

#### Umgebungsvariablen-Bereinigung

PRX entfernt automatisch gefahrliche Umgebungsvariablen aus MCP-Server-Prozessen, um Injektionsangriffe zu verhindern:

| Entfernte Variable | Risiko |
|-------------------|-------|
| `LD_PRELOAD` | Bibliotheksinjektion (Linux) |
| `DYLD_INSERT_LIBRARIES` | Bibliotheksinjektion (macOS) |
| `NODE_OPTIONS` | Node.js-Laufzeit-Manipulation |
| `PYTHONPATH` | Python-Modulpfad-Hijacking |
| `PYTHONSTARTUP` | Python-Startskript-Injektion |
| `RUBYOPT` | Ruby-Laufzeitoptionen-Injektion |
| `PERL5OPT` | Perl-Laufzeitoptionen-Injektion |

Nur die explizit konfigurierten `env`-Variablen plus sichere Systemvariablen werden an den Kindprozess ubergeben.

#### Befehls-Whitelist fur mcp.json

Das `mcp.json`-Dateiformat ist bequem, aber potenziell gefahrlich. PRX mindert dies, indem Befehle auf eine Whitelist bekannter sicherer Launcher beschrankt werden. Dies verhindert, dass eine bosartige `mcp.json` beliebige Binardateien ausfuhrt.

#### Werkzeug-Erlaubnis-/Sperrlisten

Per-Server-Werkzeugfilterung steuert, welche Werkzeuge dem Agenten bereitgestellt werden:

```toml
[mcp.servers.filesystem]
# Nur diese Werkzeuge bereitstellen
allow_tools = ["read_file", "list_directory"]
# Diese Werkzeuge blockieren, auch wenn erkannt
deny_tools = ["write_file", "delete_file"]
```

Die Sperrliste hat Vorrang vor der Erlaubnisliste. Dies ermoglicht einen Defense-in-Depth-Ansatz, bei dem Sie standardmassig alle Werkzeuge erlauben, aber gefahrliche explizit blockieren konnen.

#### Netzwerk-Isolation

Fur Stdio-Transport-Server erbt der Server-Prozess die Sandbox-Konfiguration. Wenn die Sandbox den Netzwerkzugriff blockiert, kann auch der MCP-Server keine Netzwerkanfragen stellen.

Fur HTTP-Transport-Server liegt die Sicherheit des Remote-Servers ausserhalb der Kontrolle von PRX. Stellen Sie sicher, dass HTTP-Transport-URLs nur auf vertrauenswurdige Server verweisen.

#### Richtlinien-Engine

MCP-Werkzeuge unterliegen der Sicherheitsrichtlinien-Engine:

```toml
[security.tool_policy.tools]
mcp = "allow"           # Alle MCP-Werkzeuge global erlauben
fs_write_file = "deny"  # Bestimmte MCP-Werkzeuge nach Prafix-Name blockieren
```

#### Audit-Protokollierung

Alle MCP-Werkzeugaufrufe werden im Audit-Protokoll aufgezeichnet, einschliesslich:

- Servername und Werkzeugname
- Argumente (mit redigierten sensiblen Werten)
- Antwortstatus
- Ausfuhrungszeit

### Verwandte Seiten

- [Konfigurationsreferenz](/de/prx/config/reference) -- `[mcp]`- und `[mcp.servers]`-Einstellungen
- [Werkzeuge-Ubersicht](/de/prx/tools/) -- eingebaute Werkzeuge und MCP-Integrationsubersicht
- [Sicherheits-Sandbox](/de/prx/security/#sandbox) -- Sandbox fur MCP-Server-Prozesse
- [Geheimnis-Verwaltung](/de/prx/security/#secrets) -- verschlusselte Speicherung fur MCP-Server-Anmeldedaten
- [Shell-Ausfuhrung](/de/prx/tools/#shell) -- Alternative zur Werkzeugausfuhrung uber Shell-Befehle

---

## Skillforge {#skillforge}

Skillforge ist PRXs automatisierte Pipeline zur Entdeckung, Bewertung und Integration neuer Skills (Werkzeuge) aus externen Quellen. Anstatt jedes Werkzeug manuell zu konfigurieren, kann Skillforge GitHub-Repositories und die Clawhub-Registry durchsuchen, bewerten, ob ein entdeckter Skill den Bedurfnissen Ihres Agenten entspricht, und das Integrationsmanifest generieren -- alles ohne menschliches Eingreifen.

### Ubersicht

Die Skillforge-Pipeline besteht aus drei Stufen:

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│   Scout      │────▶│   Evaluate   │────▶│  Integrate   │
│              │     │              │     │              │
│ Discover     │     │ Fitness      │     │ Manifest     │
│ skills from  │     │ scoring,     │     │ generation,  │
│ GitHub,      │     │ security     │     │ config       │
│ Clawhub      │     │ review       │     │ injection    │
└─────────────┘     └──────────────┘     └──────────────┘
```

| Stufe | Trait | Verantwortlichkeit |
|-------|-------|-------------------|
| **Scout** | `Scout` | Kandidaten-Skills aus konfigurierten Quellen entdecken |
| **Evaluate** | `Evaluator` | Jeden Kandidaten nach Eignung, Sicherheit und Kompatibilitat bewerten |
| **Integrate** | `Integrator` | Manifeste generieren und Skills in die Werkzeug-Registry registrieren |

### Architektur

Skillforge basiert auf drei asynchronen Kern-Traits: `Scout` (entdeckt Kandidaten, die `SearchCriteria` entsprechen), `Evaluator` (bewertet Kandidaten nach Eignung und Sicherheit) und `Integrator` (generiert Manifeste und registriert Skills). Jeder Trait kann mehrere Implementierungen haben, und der Pipeline-Orchestrator fuhrt sie sequenziell aus und filtert Kandidaten bei jeder Stufe.

### Konfiguration

```toml
[skillforge]
enabled = true

# Automatische Entdeckung: periodisch nach neuen Skills suchen.
auto_discover = false
discover_interval_hours = 24

# Minimaler Bewertungsscore (0.0-1.0) fur die Integration eines Skills.
min_fitness_score = 0.7

# Manuelle Genehmigung vor der Integration entdeckter Skills erfordern.
require_approval = true

# Maximale Anzahl zu bewertender Skills pro Entdeckungslauf.
max_candidates = 20
```

#### Scout-Quellen

Konfigurieren Sie, wo Skillforge nach Skills sucht:

```toml
[skillforge.sources.github]
enabled = true

# Zu durchsuchende GitHub-Repositories.
# Unterstutzt Org/Benutzer-Muster und themenbasierte Entdeckung.
search_topics = ["prx-skill", "mcp-server", "ai-tool"]
search_orgs = ["prx", "modelcontextprotocol"]

# Ratenbegrenzung fur GitHub-API-Aufrufe.
max_requests_per_hour = 30

# GitHub-Token fur hohere Ratenlimits (optional).
# token = "${GITHUB_TOKEN}"

[skillforge.sources.clawhub]
enabled = true

# Clawhub-Registry-Endpunkt.
registry_url = "https://registry.clawhub.dev"

# Zu durchsuchende Kategorien.
categories = ["tools", "integrations", "automation"]
```

### Scout-Stufe

Der Scout entdeckt Kandidaten-Skills aus konfigurierten Quellen. Jede Quelle implementiert den `Scout`-Trait unterschiedlich:

#### GitHub-Scout

Durchsucht GitHub nach Repositories, die konfigurierten Themen, Organisationen oder Suchanfragen entsprechen. Fur jedes ubereinstimmende Repository extrahiert der Scout:

- Repository-Metadaten (Name, Beschreibung, Sterne, letztes Update)
- README-Inhalt (fur Fahigkeitsanalyse)
- Manifestdateien (`prx-skill.toml`, `mcp.json`, `package.json`)
- Lizenzinformationen

#### Clawhub-Scout

Fragt die Clawhub-Registry-API nach veroffentlichten Skills ab. Clawhub bietet strukturierte Metadaten einschliesslich:

- Skill-Name, Version und Beschreibung
- Ein-/Ausgabe-Schemas
- Abhangigkeitsanforderungen
- Kompatibilitats-Tags (PRX-Version, OS, Laufzeit)

#### Suchkriterien

```rust
pub struct SearchCriteria {
    /// Keywords describing the desired capability.
    pub keywords: Vec<String>,

    /// Required runtime: "native", "docker", "wasm", or "any".
    pub runtime: String,

    /// Minimum repository stars (GitHub only).
    pub min_stars: u32,

    /// Maximum age of last commit in days.
    pub max_age_days: u32,

    /// Required license types (e.g., "MIT", "Apache-2.0").
    pub licenses: Vec<String>,
}
```

### Bewertungsstufe

Jeder Kandidat durchlauft den Evaluator, der einen Eignungsscore und eine Sicherheitsbewertung erstellt:

#### Bewertungskriterien

| Kriterium | Gewicht | Beschreibung |
|-----------|---------|-------------|
| **Relevanz** | 30% | Wie gut der Skill den Suchkriterien entspricht |
| **Qualitat** | 25% | Codequalitats-Signale: Tests, CI, Dokumentation |
| **Sicherheit** | 25% | Lizenzkompatibilitat, Abhangigkeits-Audit, keine unsicheren Muster |
| **Wartung** | 10% | Aktuelle Commits, aktive Maintainer, Issue-Antwortzeit |
| **Kompatibilitat** | 10% | PRX-Versionskompatibilitat, erfullt Laufzeitanforderungen |

#### Sicherheitsprufungen

Der Evaluator fuhrt automatisierte Sicherheitsanalysen durch: Lizenzkompatibilitats-Scanning, Abhangigkeits-Schwachstellenaudit, Erkennung gefahrlicher Code-Muster (Netzwerkaufrufe, Dateisystemzugriff, Eval) und Sandbox-Kompatibilitatsuberprufung.

Die `Evaluation`-Struktur enthalt den Gesamt-`fitness_score` (0.0-1.0), Per-Kriterium-Scores, einen `security_status` (`safe`/`caution`/`blocked`), eine menschenlesbare Zusammenfassung und eine Liste von Bedenken.

### Integrationsstufe

Skills, die die Bewertungsschwelle bestehen, treten in die Integrationsstufe ein:

#### Manifest-Generierung

Der Integrator generiert ein `Manifest`, das beschreibt, wie der Skill installiert und registriert wird:

```toml
# Generiertes Manifest: ~/.local/share/prx/skills/web-scraper/manifest.toml
[skill]
name = "web-scraper"
version = "1.2.0"
source = "github:example/web-scraper"
runtime = "docker"
fitness_score = 0.85
integrated_at = "2026-03-21T10:30:00Z"

[skill.tool]
name = "web_scrape"
description = "Scrape and extract structured data from web pages."

[skill.tool.parameters]
url = { type = "string", required = true, description = "URL to scrape" }
selector = { type = "string", required = false, description = "CSS selector" }
format = { type = "string", required = false, default = "text", description = "Output format" }

[skill.runtime]
image = "example/web-scraper:1.2.0"
network = "restricted"
timeout_secs = 30
```

#### Registrierung

Sobald das Manifest generiert ist, wird der Skill in der PRX-Werkzeug-Registry registriert. Wenn `require_approval = true`, wird das Manifest zur Uberprufung vorgemerkt:

```bash
# Ausstehende Skill-Integrationen auflisten
prx skillforge pending

# Einen ausstehenden Skill uberprufen
prx skillforge review web-scraper

# Integration genehmigen
prx skillforge approve web-scraper

# Integration ablehnen
prx skillforge reject web-scraper --reason "Security concerns"
```

### CLI-Befehle

```bash
# Manuell einen Entdeckungslauf auslosen
prx skillforge discover

# Mit bestimmten Schlagwortern entdecken
prx skillforge discover --keywords "web scraping" "data extraction"

# Ein bestimmtes Repository bewerten
prx skillforge evaluate github:example/web-scraper

# Alle integrierten Skills auflisten
prx skillforge list

# Skill-Details anzeigen
prx skillforge info web-scraper

# Einen integrierten Skill entfernen
prx skillforge remove web-scraper

# Alle integrierten Skills neu bewerten (auf Updates, Sicherheitsprobleme prufen)
prx skillforge audit
```

### Integration mit Selbstevolution

Skillforge integriert sich mit PRXs [Selbstevolutions-Pipeline](/de/prx/self-evolution/). Wenn der Agent eine Fahigkeitslucke identifiziert, kann er automatisch einen Entdeckungslauf auslosen -- Scouting, Bewertung und (wenn genehmigt) Integration eines passenden Skills fur den nachsten Turn.

### Sicherheitshinweise

- **Genehmigungs-Gates** -- setzen Sie `require_approval = true` immer in der Produktion. Automatische Integration von nicht vertrauenswurdigem Code ist ein Sicherheitsrisiko.
- **Sandbox-Durchsetzung** -- integrierte Skills laufen innerhalb derselben Sandbox-Einschrankungen wie eingebaute Werkzeuge. Das Sandbox-Backend muss konfiguriert sein.
- **Quellenvertrauen** -- aktivieren Sie nur Scout-Quellen, denen Sie vertrauen. Offentliche GitHub-Suche kann bosartige Repositories zuruckgeben.
- **Manifest-Uberprufung** -- uberprufen Sie generierte Manifeste vor der Genehmigung. Prufen Sie die Einstellungen `runtime`, `network` und `timeout_secs`.
- **Audit-Trail** -- alle Skillforge-Operationen werden im Aktivitatsprotokoll fur Compliance-Uberprufung aufgezeichnet.

### Verwandte Seiten

- [Werkzeuge-Ubersicht](/de/prx/tools/)
- [Selbstevolutions-Pipeline](/de/prx/self-evolution/pipeline)
- [Sicherheitsrichtlinien-Engine](/de/prx/security/policy-engine)
- [Laufzeit-Backends](/de/prx/agent/runtime#runtime-backends)
- [MCP-Integration](#mcp)

---

## Hooks {#hooks}

PRX-Hooks bieten ein ereignisgesteuertes Erweiterungssystem, mit dem Sie auf Lebenszyklus-Ereignisse wahrend der Agentenausfuhrung reagieren konnen. Jeder bedeutende Moment in der Agentenschleife -- Start eines Turns, Aufruf eines LLM, Aufruf eines Werkzeugs, Auftreten eines Fehlers -- emittiert ein Hook-Ereignis. Sie hangen Aktionen uber eine `hooks.json`-Konfigurationsdatei, WASM-Plugin-Manifeste oder die HTTP-API an diese Ereignisse an.

Hooks sind designmassig **Fire-and-Forget**. Sie blockieren nie die Agentenschleife, andern nie den Ausfuhrungsfluss und injizieren nie Daten zuruck in die Konversation. Das macht sie ideal fur Audit-Protokollierung, Metriksammlung, externe Benachrichtigungen und Nebeneffekt-Automatisierung, ohne Latenz oder Fehlermodi in die Kern-Agenten-Pipeline einzufuhren.

Es gibt drei Hook-Ausfuhrungs-Backends:

- **Shell-Hooks** -- Fuhren einen externen Befehl aus, wobei die Ereignis-Payload uber Umgebungsvariable, Temp-Datei oder Stdin ubergeben wird. Konfiguriert in `hooks.json`.
- **WASM-Plugin-Hooks** -- Rufen die `on-event`-Funktion auf, die von einem WASM-Plugin exportiert wird. Deklariert im `plugin.toml`-Manifest des Plugins.
- **Event-Bus-Hooks** -- Veroffentlichen auf dem internen Event-Bus zum Thema `prx.lifecycle.<event>`. Immer aktiv; keine Konfiguration notig.

### Hook-Ereignisse

PRX emittiert 8 Lebenszyklus-Ereignisse. Jedes Ereignis tragt eine JSON-Payload mit kontextspezifischen Feldern.

| Ereignis | Wann emittiert | Payload-Felder |
|----------|---------------|----------------|
| `agent_start` | Agentenschleife beginnt einen neuen Turn | `agent` (String), `session` (String) |
| `agent_end` | Agentenschleife beendet einen Turn | `success` (Bool), `messages_count` (Zahl) |
| `llm_request` | Vor dem Senden einer Anfrage an den LLM-Anbieter | `provider` (String), `model` (String), `messages_count` (Zahl) |
| `llm_response` | Nach Empfang der LLM-Antwort | `provider` (String), `model` (String), `duration_ms` (Zahl), `success` (Bool) |
| `tool_call_start` | Bevor ein Werkzeug die Ausfuhrung beginnt | `tool` (String), `arguments` (Objekt) |
| `tool_call` | Nachdem ein Werkzeug die Ausfuhrung beendet hat | `tool` (String), `success` (Bool), `output` (String) |
| `turn_complete` | Vollstandiger Turn beendet (alle Werkzeuge aufgelost) | _(leeres Objekt)_ |
| `error` | Jeder Fehler wahrend der Ausfuhrung | `component` (String), `message` (String) |

#### Payload-Schemas

Alle Payloads sind JSON-Objekte. Die Top-Level-Struktur umschliesst die ereignisspezifischen Felder:

```json
{
  "event": "llm_response",
  "timestamp": "2026-03-21T08:15:30.123Z",
  "session_id": "sess_abc123",
  "payload": {
    "provider": "openai",
    "model": "gpt-4o",
    "duration_ms": 1842,
    "success": true
  }
}
```

Die Felder `event`, `timestamp` und `session_id` sind bei jedem Hook-Ereignis vorhanden. Das `payload`-Objekt variiert je nach Ereignistyp wie in der obigen Tabelle beschrieben.

### Konfiguration

Shell-Hooks werden in einer `hooks.json`-Datei konfiguriert, die im Workspace-Verzeichnis platziert wird (dasselbe Verzeichnis wie `config.toml`). PRX uberwacht diese Datei auf Anderungen und **ladt die Konfiguration hot-reload** neu, ohne einen Neustart zu erfordern.

#### Grundstruktur

```json
{
  "hooks": {
    "<event_name>": [
      {
        "command": "/path/to/script",
        "args": ["--flag", "value"],
        "env": {
          "CUSTOM_VAR": "value"
        },
        "cwd": "/working/directory",
        "timeout_ms": 5000,
        "stdin_json": true
      }
    ]
  }
}
```

Jeder Ereignisname wird einem Array von Hook-Aktionen zugeordnet. Mehrere Aktionen konnen an dasselbe Ereignis angehangt werden; sie werden gleichzeitig und unabhangig ausgefuhrt.

#### Vollstandiges Beispiel

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/usr/local/bin/notify",
        "args": ["--channel", "ops", "--title", "Agent Started"],
        "timeout_ms": 3000
      }
    ],
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/log_latency.py"],
        "stdin_json": true,
        "timeout_ms": 2000
      }
    ],
    "tool_call": [
      {
        "command": "/opt/hooks/audit_tool_usage.sh",
        "env": {
          "LOG_DIR": "/var/log/prx/audit"
        },
        "timeout_ms": 5000
      }
    ],
    "error": [
      {
        "command": "curl",
        "args": [
          "-X", "POST",
          "-H", "Content-Type: application/json",
          "-d", "@-",
          "https://hooks.slack.com/services/T00/B00/xxxxx"
        ],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

### Hook-Aktionsfelder

Jedes Hook-Aktionsobjekt unterstutzt die folgenden Felder:

| Feld | Typ | Erforderlich | Standard | Beschreibung |
|------|-----|-------------|----------|-------------|
| `command` | String | Ja | -- | Absoluter Pfad zur ausfuhrbaren Datei oder ein Befehlsname im bereinigten PATH |
| `args` | String[] | Nein | `[]` | An den Befehl ubergebene Argumente |
| `env` | Objekt | Nein | `{}` | Zusatzliche Umgebungsvariablen, die in die bereinigte Ausfuhrungsumgebung eingefugt werden |
| `cwd` | String | Nein | Workspace-Verzeichnis | Arbeitsverzeichnis fur den gestarteten Prozess |
| `timeout_ms` | Zahl | Nein | `30000` | Maximale Ausfuhrungszeit in Millisekunden. Der Prozess wird beendet (SIGKILL), wenn er dieses Limit uberschreitet |
| `stdin_json` | Bool | Nein | `false` | Wenn `true`, wird die vollstandige Ereignis-Payload-JSON uber Stdin an den Prozess geleitet |

#### Hinweise zu `command`

Das `command`-Feld unterliegt einer Sicherheitsvalidierung vor der Ausfuhrung. Es darf keine Shell-Metazeichen (`;`, `|`, `&`, `` ` ``, `$()`) enthalten -- diese werden abgelehnt, um Shell-Injection zu verhindern. Wenn Sie Shell-Funktionen benotigen, kapseln Sie diese in einer Skriptdatei und verweisen Sie `command` auf dieses Skript.

Relative Pfade werden gegen das Workspace-Verzeichnis aufgelost. Die Verwendung absoluter Pfade wird jedoch fur Vorhersagbarkeit empfohlen.

### Payload-Zustellung

Hook-Aktionen empfangen die Ereignis-Payload uber drei Kanale gleichzeitig. Diese Redundanz stellt sicher, dass Skripte in jeder Sprache auf die Daten uber die bequemste Methode zugreifen konnen.

#### 1. Umgebungsvariable (`ZERO_HOOK_PAYLOAD`)

Der Payload-JSON-String wird als `ZERO_HOOK_PAYLOAD`-Umgebungsvariable gesetzt. Dies ist die einfachste Zugriffsmethode fur Shell-Skripte:

```bash
#!/bin/bash
# Payload aus Umgebungsvariable lesen
echo "$ZERO_HOOK_PAYLOAD" | jq '.payload.tool'
```

**Grossenlimit**: 8 KB. Wenn die serialisierte Payload 8 KB uberschreitet, wird die Umgebungsvariable **nicht gesetzt** und die Payload ist nur uber die Temp-Datei und Stdin-Kanale verfugbar.

#### 2. Temporare Datei (`ZERO_HOOK_PAYLOAD_FILE`)

Die Payload wird in eine temporare Datei geschrieben, und der Dateipfad wird in der `ZERO_HOOK_PAYLOAD_FILE`-Umgebungsvariable gesetzt. Die Temp-Datei wird nach dem Beenden des Hook-Prozesses automatisch geloscht.

```python
import os, json

payload_file = os.environ["ZERO_HOOK_PAYLOAD_FILE"]
with open(payload_file) as f:
    data = json.load(f)
print(f"Tool: {data['payload']['tool']}, Success: {data['payload']['success']}")
```

Dieser Kanal hat kein Grossenlimit und ist die empfohlene Methode fur Payloads, die gross sein konnten (z.B. `tool_call` mit ausfuhrlicher Ausgabe).

#### 3. Standardeingabe (Stdin)

Wenn `stdin_json` in der Hook-Aktion auf `true` gesetzt ist, wird die Payload-JSON uber Stdin an den Prozess geleitet. Dies ist nutzlich fur Befehle, die nativ von Stdin lesen, wie `curl -d @-` oder `jq`.

```bash
#!/bin/bash
# Von Stdin lesen (erfordert stdin_json: true in der Hook-Konfiguration)
read -r payload
echo "$payload" | jq -r '.payload.message'
```

### Umgebungsvariablen

Jeder Hook-Prozess empfangt die folgenden Umgebungsvariablen, zusatzlich zu `ZERO_HOOK_PAYLOAD` und `ZERO_HOOK_PAYLOAD_FILE`:

| Variable | Beschreibung | Beispiel |
|----------|-------------|---------|
| `ZERO_HOOK_EVENT` | Der Ereignisname, der diesen Hook ausgelost hat | `tool_call` |
| `ZERO_HOOK_SESSION` | Aktuelle Sitzungskennung | `sess_abc123` |
| `ZERO_HOOK_TIMESTAMP` | ISO-8601-Zeitstempel des Ereignisses | `2026-03-21T08:15:30.123Z` |
| `ZERO_HOOK_PAYLOAD` | Vollstandige Payload als JSON-String (weggelassen wenn >8 KB) | `{"event":"tool_call",...}` |
| `ZERO_HOOK_PAYLOAD_FILE` | Pfad zur Temp-Datei mit der Payload | `/tmp/prx-hook-a1b2c3.json` |

Die Ausfuhrungsumgebung wird **bereinigt**, bevor der Hook-Prozess startet. Sensible und gefahrliche Umgebungsvariablen werden entfernt (siehe [Sicherheit](#sicherheit) unten), und nur die oben aufgefuhrten Variablen plus eventuelle `env`-Uberschreibungen aus der Hook-Aktion sind verfugbar.

### WASM-Plugin-Hooks

WASM-Plugins konnen Hook-Ereignisse abonnieren, indem sie die `on-event`-Funktion exportieren, die in der PRX-WIT-Schnittstelle (WebAssembly Interface Types) definiert ist.

#### WIT-Schnittstelle

```wit
interface hooks {
    /// Called when a subscribed event fires.
    /// Returns Ok(()) on success, Err(message) on failure.
    on-event: func(event: string, payload-json: string) -> result<_, string>;
}
```

Der `event`-Parameter ist der Ereignisname (z.B. `"tool_call"`), und `payload-json` ist die vollstandige Payload, die als JSON-String serialisiert ist, identisch zu dem, was Shell-Hooks empfangen.

#### Ereignis-Abonnement-Muster

Plugins deklarieren, welche Ereignisse sie empfangen mochten, in ihrem `plugin.toml`-Manifest unter Verwendung von Musterabgleich:

| Muster | Stimmt uberein mit | Beispiel |
|--------|-------------------|---------|
| Exakte Ubereinstimmung | Ein einzelnes bestimmtes Ereignis | `"tool_call"` |
| Platzhalter-Suffix | Alle Ereignisse mit einem Prafix | `"prx.lifecycle.*"` |
| Universal | Jedes Ereignis | `"*"` |

#### Plugin-Manifest-Beispiel

```toml
[plugin]
name = "audit-logger"
version = "0.1.0"
description = "Logs all lifecycle events to an audit trail"

[[capabilities]]
type = "hook"
events = ["agent_start", "agent_end", "error"]

[[capabilities]]
type = "hook"
events = ["prx.lifecycle.*"]
```

Ein einzelnes Plugin kann mehrere `[[capabilities]]`-Blocke mit verschiedenen Ereignismustern deklarieren. Die Vereinigung aller ubereinstimmenden Ereignisse bestimmt, welche Ereignisse das Plugin empfangt.

#### Ausfuhrungsmodell

WASM-Plugin-Hooks laufen innerhalb der WASM-Sandbox mit denselben Ressourcenlimits wie andere Plugin-Funktionen. Sie unterliegen:

- **Speicherlimit**: Definiert in der Ressourcenkonfiguration des Plugins (Standard 64 MB)
- **Ausfuhrungs-Timeout**: Gleich wie `timeout_ms` fur Shell-Hooks (Standard 30 Sekunden)
- **Kein Dateisystemzugriff**: Es sei denn, explizit uber WASI-Fahigkeiten gewahrt
- **Kein Netzwerkzugriff**: Es sei denn, explizit uber Fahigkeits-Flags gewahrt

Wenn ein WASM-Hook `Err(message)` zuruckgibt, wird der Fehler protokolliert, beeinflusst aber nicht die Agentenschleife. Hooks sind immer Fire-and-Forget.

### Event-Bus-Integration

Jedes Hook-Ereignis wird automatisch auf dem internen Event-Bus zum Thema `prx.lifecycle.<event>` veroffentlicht. Dies geschieht unabhangig davon, ob Shell- oder WASM-Hooks konfiguriert sind.

#### Themenformat

```
prx.lifecycle.agent_start
prx.lifecycle.agent_end
prx.lifecycle.llm_request
prx.lifecycle.llm_response
prx.lifecycle.tool_call_start
prx.lifecycle.tool_call
prx.lifecycle.turn_complete
prx.lifecycle.error
```

#### Abonnementtypen

Interne Komponenten und Plugins konnen Event-Bus-Themen mit drei Mustern abonnieren:

- **Exakt**: `prx.lifecycle.tool_call` -- empfangt nur `tool_call`-Ereignisse
- **Platzhalter**: `prx.lifecycle.*` -- empfangt alle Lebenszyklus-Ereignisse
- **Hierarchisch**: `prx.*` -- empfangt alle PRX-Domain-Ereignisse (Lebenszyklus, Metriken usw.)

#### Payload-Limits

| Einschrankung | Wert |
|---------------|------|
| Maximale Payload-Grosse | 64 KB |
| Maximale Rekursionstiefe | 8 Ebenen |
| Dispatch-Modell | Fire-and-Forget (async) |
| Zustellungsgarantie | At-most-once |

Wenn ein Hook-Ereignis ein weiteres Hook-Ereignis auslost (z.B. ein Hook-Skript ruft ein Werkzeug auf, das `tool_call` emittiert), wird der Rekursionszahler inkrementiert. Bei 8 Ebenen Tiefe werden weitere Ereignis-Emissionen stillschweigend verworfen, um Endlosschleifen zu verhindern.

### HTTP-API

Hooks konnen programmatisch uber die HTTP-API verwaltet werden. Alle Endpunkte erfordern Authentifizierung und geben JSON-Antworten zuruck.

#### Alle Hooks auflisten

```
GET /api/hooks
```

Antwort:

```json
{
  "hooks": [
    {
      "id": "hook_01",
      "event": "error",
      "action": {
        "command": "/opt/hooks/notify_error.sh",
        "args": [],
        "timeout_ms": 5000,
        "stdin_json": false
      },
      "enabled": true,
      "created_at": "2026-03-20T10:00:00Z",
      "updated_at": "2026-03-20T10:00:00Z"
    }
  ]
}
```

#### Einen Hook erstellen

```
POST /api/hooks
Content-Type: application/json

{
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency.py"],
    "stdin_json": true,
    "timeout_ms": 3000
  },
  "enabled": true
}
```

Antwort (201 Created):

```json
{
  "id": "hook_02",
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency.py"],
    "stdin_json": true,
    "timeout_ms": 3000
  },
  "enabled": true,
  "created_at": "2026-03-21T08:00:00Z",
  "updated_at": "2026-03-21T08:00:00Z"
}
```

#### Einen Hook aktualisieren

```
PUT /api/hooks/hook_02
Content-Type: application/json

{
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency_v2.py"],
    "stdin_json": true,
    "timeout_ms": 5000
  },
  "enabled": true
}
```

Antwort (200 OK): Gibt das aktualisierte Hook-Objekt zuruck.

#### Einen Hook loschen

```
DELETE /api/hooks/hook_02
```

Antwort (204 No Content): Leerer Body bei Erfolg.

#### Einen Hook umschalten

```
PATCH /api/hooks/hook_01/toggle
```

Antwort (200 OK):

```json
{
  "id": "hook_01",
  "enabled": false
}
```

Dieser Endpunkt wechselt den `enabled`-Status. Deaktivierte Hooks bleiben in der Konfiguration, werden aber nicht ausgefuhrt, wenn ihr Ereignis ausgelost wird.

### Sicherheit

Die Hook-Ausfuhrung unterliegt mehreren Sicherheitsmassnahmen, um Privilegieneskalation, Datenexfiltration und Denial-of-Service zu verhindern.

#### Blockierte Umgebungsvariablen

Die folgenden Umgebungsvariablen werden aus der Hook-Ausfuhrungsumgebung entfernt und konnen nicht uber das `env`-Feld in Hook-Aktionen uberschrieben werden:

| Variable | Grund |
|----------|-------|
| `LD_PRELOAD` | Bibliotheksinjektions-Angriffsvektor |
| `LD_LIBRARY_PATH` | Manipulation des Bibliothekssuchpfads |
| `DYLD_INSERT_LIBRARIES` | macOS-Bibliotheksinjektion |
| `DYLD_LIBRARY_PATH` | macOS-Bibliothekspfad-Manipulation |
| `PATH` | Verhindert PATH-Hijacking; ein minimaler sicherer PATH wird bereitgestellt |
| `HOME` | Verhindert Home-Verzeichnis-Spoofing |

#### Eingabevalidierung

- **Null-Byte-Ablehnung**: Jeder `command`, `args`, `env`-Schlussel oder `env`-Wert, der ein Null-Byte (`\0`) enthalt, wird abgelehnt. Dies verhindert Null-Byte-Injektionsangriffe, die Strings auf OS-Ebene abschneiden konnten.
- **Shell-Metazeichen-Ablehnung**: Das `command`-Feld darf keine `;`, `|`, `&`, `` ` ``, `$(` oder andere Shell-Metazeichen enthalten. Dies verhindert Shell-Injection, selbst wenn der Befehl versehentlich durch eine Shell geleitet wird.
- **Pfaddurchquerung**: Das `cwd`-Feld wird validiert, um sicherzustellen, dass es nicht uber `..`-Komponenten aus dem Workspace-Verzeichnis ausbrechen kann.

#### Timeout-Durchsetzung

Jeder Hook-Prozess unterliegt dem konfigurierten `timeout_ms` (Standard 30 Sekunden). Wenn der Prozess dieses Limit uberschreitet:

1. `SIGTERM` wird an den Prozess gesendet
2. Nach einer 5-Sekunden-Gnadenfrist wird `SIGKILL` gesendet
3. Der Hook wird in internen Metriken als Timeout markiert
4. Die Agentenschleife wird **nicht** beeinflusst

#### Ressourcenisolation

Hook-Prozesse erben dieselben cgroup- und Namespace-Einschrankungen wie Shell-Werkzeugausfuhrungen, wenn ein Sandbox-Backend aktiv ist. Im Docker-Sandbox-Modus laufen Hooks in einem separaten Container ohne Netzwerkzugriff standardmassig.

### Beispiele

#### Audit-Protokollierungs-Hook

Jeden Werkzeugaufruf in eine Datei fur Compliance-Auditing protokollieren:

```json
{
  "hooks": {
    "tool_call": [
      {
        "command": "/opt/hooks/audit_log.sh",
        "env": {
          "AUDIT_LOG": "/var/log/prx/tool_audit.jsonl"
        },
        "timeout_ms": 2000
      }
    ]
  }
}
```

`/opt/hooks/audit_log.sh`:

```bash
#!/bin/bash
echo "$ZERO_HOOK_PAYLOAD" >> "$AUDIT_LOG"
```

#### Fehlerbenachrichtigungs-Hook

Fehlerereignisse an einen Slack-Kanal senden:

```json
{
  "hooks": {
    "error": [
      {
        "command": "curl",
        "args": [
          "-s", "-X", "POST",
          "-H", "Content-Type: application/json",
          "-d", "@-",
          "https://hooks.slack.com/services/T00/B00/xxxxx"
        ],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

#### LLM-Latenz-Metriken-Hook

LLM-Antwortzeiten fur Uberwachungs-Dashboards verfolgen:

```json
{
  "hooks": {
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/metrics.py"],
        "stdin_json": true,
        "timeout_ms": 3000
      }
    ]
  }
}
```

`/opt/hooks/metrics.py`:

```python
import sys, json

data = json.load(sys.stdin)
payload = data["payload"]
provider = payload["provider"]
model = payload["model"]
duration = payload["duration_ms"]
success = payload["success"]

# An StatsD, Prometheus Pushgateway oder ein beliebiges Metriken-Backend senden
print(f"prx.llm.duration,provider={provider},model={model} {duration}")
print(f"prx.llm.success,provider={provider},model={model} {1 if success else 0}")
```

#### Sitzungs-Lebenszyklus-Verfolgung

Agenten-Sitzungsstart und -ende fur Nutzungsanalysen verfolgen:

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/opt/hooks/session_tracker.sh",
        "args": ["start"],
        "timeout_ms": 2000
      }
    ],
    "agent_end": [
      {
        "command": "/opt/hooks/session_tracker.sh",
        "args": ["end"],
        "timeout_ms": 2000
      }
    ]
  }
}
```

### Verwandte Seiten

- [Shell-Ausfuhrung](/de/prx/tools/#shell) -- Shell-Werkzeug, das Hooks oft umschliesst
- [MCP-Integration](#mcp) -- Externes Werkzeugprotokoll, das `tool_call`-Ereignisse emittiert
- [Plugins](/de/prx/plugins/) -- WASM-Plugin-System einschliesslich Hook-Fahigkeiten
- [Observability](/de/prx/observability/) -- Metriken und Tracing, die Hooks erganzen
- [Sicherheit](/de/prx/security/) -- Sandbox und Richtlinien-Engine, die die Hook-Ausfuhrung steuern
