---
title: Web, medias et integrations
---

# Web, medias et integrations

---

## Browser Tool {#browser}

L'outil navigateur fournit aux agents PRX des capacites completes d'automatisation web -- navigating pages, filling forms, clicking elements, extracting content, and capturing screenshots. It uses a pluggable backend architecture supporting three automation engines and applique domain restrictions pour empecher unrestricted web access.

Les outils navigateur sont proteges par un feature gate et necessitent `browser.enabled = true` dans la configuration. Lorsqu'active, PRX registers `browser` et `browser_open` in le registre d'outils. The browser tool supports complex multi-step web workflows, tandis que `browser_open` provides a simpler interface for opening a URL et extracting its content.

PRX also includes vision-related tools (`screenshot`, `image`, `image_info`) that complement the browser tool for visual tasks. Screenshots captured par le browser tool peut etre passed to vision-capable LLMs for visual reasoning.

### Configuration

```toml
[browser]
enabled = true
backend = "agent_browser"       # "agent_browser" | "rust_native" | "computer_use"
allowed_domains = ["github.com", "docs.rs", "*.sylvode.org", "stackoverflow.com"]
session_name = "default"        # Named browser session for persistent state
```

#### Backend Options

| Backend | Description | Dependencies | Best For |
|---------|------------|-------------|----------|
| `agent_browser` | Calls the `agent-browser` CLI, an external headless browser tool | `agent-browser` binary in PATH | General web automation, JavaScript-heavy sites |
| `rust_native` | Built-in Rust browser implementation using headless Chrome/Chromium | Chromium installed | Lightweight automation, no external dependencies |
| `computer_use` | Computer-use sidecar for full desktop interaction | Anthropic computer-use sidecar | OS-level interactions, complex GUI workflows |

#### Restrictions de domaine

La liste `allowed_domains` controle quels domaines le navigateur peut acceder. La correspondance de domaine prend en charge:

- **Exact match**: `"github.com"` matches only `github.com`
- **Subdomain wildcard**: `"*.sylvode.org"` matches `docs.sylvode.org`, `api.sylvode.org`, etc.
- **Non wildcard**: An empty list bloque all browser navigation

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

### Utilisation

#### browser Tool

The main `browser` tool supports multiple actions for complex web workflows:

**Navigate vers un URL:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "navigate",
    "url": "https://github.com/sylvode/prx"
  }
}
```

**Fill a form field:**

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

**Click an element:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "click",
    "selector": "button[type='submit']"
  }
}
```

**Take a screenshot:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "screenshot"
  }
}
```

**Extract page content:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "content"
  }
}
```

#### browser_open Tool

A simplified tool for opening a URL and retouring its content:

```json
{
  "name": "browser_open",
  "arguments": {
    "url": "https://docs.rs/tokio/latest/tokio/"
  }
}
```

#### Multi-Step Workflow Example

A typical research workflow might chain multiple browser actions:

1. Navigate vers un search engine
2. Fill the search box avec un query
3. Click the search button
4. Extract results depuis le page
5. Navigate vers un relevant result
6. Extract the detailed content
7. Take a screenshot for visual reference

### Parametres

#### browser Parameters

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Oui | -- | Action to perform: `"navigate"`, `"fill"`, `"click"`, `"screenshot"`, `"content"`, `"scroll"`, `"wait"`, `"back"`, `"forward"` |
| `url` | `string` | Conditional | -- | URL to navigate to (required for `"navigate"` action) |
| `selector` | `string` | Conditional | -- | CSS selector pour le target element (required for `"fill"`, `"click"`) |
| `value` | `string` | Conditional | -- | Valeur to fill (required for `"fill"` action) |
| `timeout_ms` | `integer` | Non | `30000` | Maximum wait time pour le action to complete |

#### browser_open Parameters

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `url` | `string` | Oui | -- | URL to open and extract content from |

#### Vision Tool Parameters

**screenshot:**

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `target` | `string` | Non | `"screen"` | What to capture: `"screen"` ou un window identifier |

**image:**

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Oui | -- | Image operation: `"resize"`, `"crop"`, `"convert"` |
| `path` | `string` | Oui | -- | Path vers le image file |

**image_info:**

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `path` | `string` | Oui | -- | Path vers le image file to inspect |

### Backend Details

#### agent-browser

Le backend `agent_browser` delegue au `agent-browser` CLI tool, which provides a headless Chrome-based automation environment. Communication happens over stdio with JSON-RPC messages.

Advantages:
- Full JavaScript execution
- Cookie and session persistence
- Extension support

#### rust_native

The `rust_native` backend uses Rust bindings to control a local Chromium/Chrome installation directly. It communique via the Chrome DevTools Protocol (CDP).

Advantages:
- Non external binary dependency (beyond Chromium)
- Lower latency than lancement de a subprocess
- Tighter integration with PRX internals

#### computer_use

Le backend `computer_use` exploite le sidecar computer-use d'Anthropic pour effectuer des interactions au niveau du systeme d'exploitation including mouse movement, keyboard input, and screen capture. This goes beyond browser automation to full desktop control.

Advantages:
- Can interact with native applications, not just browsers
- Supports complex GUI workflows
- Handles popups, file dialogs, and system prompts

### Securite

#### Domain Allowlist

The browser tool applique a strict domain allowlist. Before navigating to any URL:

1. L'URL est analysee et le nom d'hote est extrait
2. L'hotename est verifie par rapport a `allowed_domains`
3. Si aucun match is found, the navigation est bloque and an error is retournes

Cela empeche l'agent depuis unccessing arbitrary websites, which could expose it to malicious content ou trigger unintended actions on authenticated sessions.

#### Session Isolation

Browser sessions sont isoles by name. Different session d'agents or sub-agents can use separate browser contexts pour empecher state leakage (cookies, localStorage, session data).

#### Content Extraction Limites

Page content extraction est soumis a the `web_search.fetch_max_chars` limit pour empecher memory exhaustion from excessively large pages.

#### Moteur de politiques

Browser appels d'outils pass via le moteur de politiques de securite. L'outil peut etre denied entirely, or supervised to require approval for each navigation:

```toml
[security.tool_policy.tools]
browser = "supervised"
browser_open = "allow"
```

#### Credential Safety

The browser tool ne fait pas inject credentials ou authentication tokens into browser sessions. If l'agent doit authenticate sur un website, it must use the browser tool to fill login forms explicitly, which est soumis a supervision policies.

### Voir aussi

- [Web Search](#web-search) -- search the web without browser automation
- [HTTP Request](#http-request) -- programmatic HTTP requests to APIs
- [Shell Execution](/fr/prx/tools/#shell) -- alternative for CLI-based web interactions (curl, wget)
- [Security Sandbox](/fr/prx/security/#sandbox) -- process isolation for execution d'outil
- [Configuration Reference](/fr/prx/config/reference) -- `[browser]` configuration fields
- [Tools Overview](/fr/prx/tools/) -- tous les outils et systeme de registre

---

## Recherche web {#web-search}

L'outil `web_search_tool` permet aux agents PRX de rechercher sur le web des informations actuelles. Il prend en charge deux fournisseurs de recherche -- DuckDuckGo (gratuit, sans cle API requise) et Brave Search (necessite une cle API) -- et retourne des resultats de recherche structures que l'agent peut utiliser pour repondre a des questions sur les evenements recents, consulter de la documentation ou rechercher des sujets.

La recherche web est protegee par un feature gate et necessite `web_search.enabled = true` dans la configuration. Lorsqu'elle est activee, PRX enregistre egalement optionnellement l'outil `web_fetch` pour extraire le contenu complet des pages a partir d'URL trouvees dans les resultats de recherche.

La combinaison de `web_search_tool` et `web_fetch` donne aux agents un pipeline complet de recherche web : rechercher des pages pertinentes, puis recuperer et extraire le contenu des resultats les plus prometteurs.

### Configuration

```toml
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo" (gratuit) ou "brave" (cle API requise)
max_results = 5              # Resultats maximum par recherche (1-10)
timeout_secs = 10            # Delai d'attente des requetes en secondes

# Brave Search (necessite une cle API)
# provider = "brave"
# brave_api_key = "BSA-xxxxxxxxxxxx"

# Web fetch (extraction du contenu des pages)
fetch_enabled = true         # Activer l'outil web_fetch
fetch_max_chars = 50000      # Caracteres maximum retournes par web_fetch
```

#### Comparaison des fournisseurs

| Fonctionnalite | DuckDuckGo | Brave Search |
|----------------|-----------|-------------|
| Cout | Gratuit | Niveau gratuit (2000 requetes/mois), plans payants disponibles |
| Cle API | Non requise | Requise (`brave_api_key`) |
| Qualite des resultats | Bonne pour les recherches generales | Meilleure qualite, mieux structuree |
| Limites de debit | Implicites (peut limiter) | Explicites (basees sur le plan) |
| Confidentialite | Axee sur la vie privee | Axee sur la vie privee |
| Donnees structurees | Basiques (titre, URL, extrait) | Riches (titre, URL, extrait, descriptions supplementaires) |

#### Choix d'un fournisseur

- **DuckDuckGo** est la valeur par defaut et fonctionne pret a l'emploi sans configuration au-dela de `enabled = true`. Il convient a la plupart des cas d'utilisation et ne necessite aucun compte ni cle API.
- **Brave Search** fournit des resultats de meilleure qualite et des metadonnees plus riches. Utilisez-le lorsque la qualite de recherche est critique ou lorsque vous avez besoin de l'outil `web_fetch` pour une extraction fiable du contenu.

### Utilisation

#### web_search_tool

L'outil de recherche retourne une liste de resultats avec titres, URL et extraits :

```json
{
  "name": "web_search_tool",
  "arguments": {
    "query": "Rust async runtime comparison tokio vs async-std 2026",
    "max_results": 5
  }
}
```

**Exemple de reponse :**

```json
{
  "success": true,
  "output": "1. Comparing Tokio and async-std in 2026 - https://blog.example.com/rust-async\n   Snippet: A detailed comparison of the two main Rust async runtimes...\n\n2. Tokio documentation - https://docs.rs/tokio\n   Snippet: Tokio is an asynchronous runtime for Rust...\n\n..."
}
```

#### web_fetch

Apres avoir trouve des URL pertinentes via la recherche, l'agent peut recuperer et extraire le contenu :

```json
{
  "name": "web_fetch",
  "arguments": {
    "url": "https://blog.example.com/rust-async"
  }
}
```

L'outil `web_fetch` :

1. Valide le domaine de l'URL par rapport a `browser.allowed_domains`
2. Recupere le contenu de la page
3. Extrait le texte lisible (supprime le HTML, les scripts, les styles)
4. Tronque a `fetch_max_chars`
5. Retourne le contenu extrait

::: warning
`web_fetch` necessite a la fois `web_search.fetch_enabled = true` **et** que `browser.allowed_domains` soit defini. L'URL recuperee doit correspondre a l'un des domaines autorises.
:::

### Parametres

#### Parametres de web_search_tool

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|--------|--------|-------------|
| `query` | `string` | Oui | -- | La chaine de requete de recherche |
| `max_results` | `integer` | Non | Valeur config (`5`) | Nombre maximum de resultats a retourner (1-10) |

**Retourne :**

| Champ | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` si la recherche s'est terminee |
| `output` | `string` | Resultats de recherche formates avec titres, URL et extraits |
| `error` | `string?` | Message d'erreur si la recherche a echoue (delai, erreur fournisseur, etc.) |

#### Parametres de web_fetch

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|--------|--------|-------------|
| `url` | `string` | Oui | -- | L'URL a recuperer et dont extraire le contenu |

**Retourne :**

| Champ | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` si la page a ete recuperee et analysee |
| `output` | `string` | Contenu texte extrait, tronque a `fetch_max_chars` |
| `error` | `string?` | Message d'erreur si la recuperation a echoue (domaine non autorise, delai, etc.) |

### Flux de recherche typique

Un flux de recherche web complet suit generalement ce schema :

1. **Rechercher** : L'agent utilise `web_search_tool` pour trouver des pages pertinentes
2. **Evaluer** : L'agent examine les extraits de recherche pour identifier les resultats les plus pertinents
3. **Recuperer** : L'agent utilise `web_fetch` pour extraire le contenu complet des pages selectionnees
4. **Synthetiser** : L'agent combine les informations de plusieurs sources dans une reponse

```
Reflexion de l'agent : L'utilisateur a demande les fonctionnalites de la derniere version de Rust.
  1. [web_search_tool] query="Rust 1.82 release features changelog"
  2. [examine les resultats, selectionne les 2 meilleurs URL]
  3. [web_fetch] url="https://blog.rust-lang.org/2026/..."
  4. [web_fetch] url="https://releases.rs/docs/1.82.0/"
  5. [synthetise la reponse a partir du contenu recupere]
```

### Securite

#### Identifiants des fournisseurs

- **DuckDuckGo** : Aucun identifiant requis. Les requetes sont envoyees aux endpoints API de DuckDuckGo.
- **Brave Search** : La `brave_api_key` est stockee dans le fichier de configuration. Utilisez le stockage chiffre de secrets PRX pour la proteger :

```toml
[web_search]
brave_api_key = "enc:xxxxxxxxxxxxx"  # Chiffre avec ChaCha20-Poly1305
```

#### Restrictions de domaine pour web_fetch

L'outil `web_fetch` respecte la liste `browser.allowed_domains`. Cela empeche l'agent de recuperer du contenu depuis des URL arbitraires, ce qui pourrait :

- Exposer l'agent a du contenu malveillant (injection de prompt via des pages web)
- Declencher une falsification de requete cote serveur (SSRF) si l'agent recupere des URL internes
- Fuiter des informations via des requetes DNS ou HTTP vers des domaines controles par un attaquant

```toml
[browser]
allowed_domains = ["docs.rs", "crates.io", "github.com", "*.rust-lang.org"]
```

#### Protection par delai d'attente

Les operations de recherche et de recuperation ont des delais d'attente configurables pour empecher le blocage sur des serveurs lents ou non reactifs :

- `web_search.timeout_secs` (par defaut : 10 secondes) -- delai d'attente de la requete de recherche
- Les delais d'attente au niveau du reseau s'appliquent egalement a `web_fetch`

#### Limites de taille du contenu

Le parametre `fetch_max_chars` (par defaut : 50 000 caracteres) empeche l'epuisement de la memoire a cause de pages web extremement volumineuses. Le contenu au-dela de cette limite est tronque.

#### Moteur de politiques

Les outils de recherche web passent par le moteur de politiques de securite :

```toml
[security.tool_policy.tools]
web_search_tool = "allow"
web_fetch = "supervised"     # Necessite une approbation avant la recuperation
```

### Voir aussi

- [Requete HTTP](#http-request) -- requetes HTTP programmatiques vers des API
- [Outil navigateur](#browser) -- automatisation complete du navigateur pour les sites riches en JavaScript
- [Reference de configuration](/fr/prx/config/reference) -- champs `[web_search]` et `[browser]`
- [Gestion des secrets](/fr/prx/security/#secrets) -- stockage chiffre pour les cles API
- [Apercu des outils](/fr/prx/tools/) -- tous les outils et systeme de registre

---

## HTTP Request {#http-request}

The `http_request` tool permet aux agents PRX de effectuer des requetes HTTP directes vers des API externes. It est concu pour structured API interactions -- fetching JSON data, calling REST endpoints, posting webhooks -- plutot que general web browsing. L'outil applique a deny-by-default domain policy: only domains explicitly liste dans `allowed_domains` are reachable.

L'outil HTTP request est protege par un feature gate et necessite `http_request.enabled = true` dans la configuration. Unlike the browser tool which renders web pages, the HTTP request tool works au protocol level, making it faster and more suitable for API integrations.

L'outil supports all standard HTTP methods (GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS), custom headers, request bodies, and configurable timeouts. Response bodies sont captures jusqu'a a configurable maximum size pour empecher memory exhaustion.

### Configuration

```toml
[http_request]
enabled = true
allowed_domains = [
  "api.github.com",
  "api.openai.com",
  "api.anthropic.com",
  "httpbin.org"
]
max_response_size = 1000000   # Maximum response body size in bytes (1 MB)
timeout_secs = 30             # Request timeout in seconds
```

#### Domain Allowlist

The `allowed_domains` list est le principal security control pour le HTTP request tool. Only requests to domains in this list are permitted. Domain matching rules:

| Pattern | Example | Matches |
|---------|---------|---------|
| Exact domain | `"api.github.com"` | `api.github.com` only |
| Wildcard subdomain | `"*.github.com"` | `api.github.com`, `raw.github.com`, etc. |
| Top-level domain | `"github.com"` | `github.com` only (not subdomains par defaut) |

::: warning
Une liste `allowed_domains` vide signifie qu'aucune requete HTTP n'est autorisee, meme si l'outil est active. This is the secure default.
:::

### Utilisation

#### GET Request

Fetch data depuis un REST API:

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

#### POST Request

Send data to an API endpoint:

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

#### PUT Request

Update a resource:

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

#### DELETE Request

Remove a resource:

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

### Parametres

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `method` | `string` | Non | `"GET"` | HTTP method: `"GET"`, `"POST"`, `"PUT"`, `"PATCH"`, `"DELETE"`, `"HEAD"`, `"OPTIONS"` |
| `url` | `string` | Oui | -- | The full URL to request. Must be HTTPS or HTTP. Domain doit etre in `allowed_domains`. |
| `headers` | `object` | Non | `{}` | Key-value map of HTTP headers to include in la requete |
| `body` | `string` | Non | -- | Request body (for POST, PUT, PATCH methods) |
| `timeout_secs` | `integer` | Non | Config value (`30`) | Per-request timeout override in seconds |

**Retours:**

| Champ | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` if la requete completed (even for non-2xx status codes) |
| `output` | `string` | Response body (text), tronque to `max_response_size`. Includes status code and headers in structured output. |
| `error` | `string?` | Error message if la requete failed (domain blocked, timeout, connectien cas d'erreur) |

#### Response Format

L'outil retours a structured output containing:

```
Status: 200 OK
Content-Type: application/json

{
  "name": "prx",
  "version": "0.8.0",
  ...
}
```

For non-text responses (binary data), l'outil reports la reponse size and content type without including the body.

### Common Patterns

#### API Integration

The HTTP request tool est couramment utilise pour s'integrer avec des services externes:

```
Agent thinking: The user wants to check the CI status of their PR.
  1. [http_request] GET https://api.github.com/repos/owner/repo/pulls/42/checks
  2. [parses JSON response]
  3. [reports status to user]
```

#### Webhook Delivery

Send notifications to external systems:

```
Agent thinking: Task completed, need to notify the webhook.
  1. [http_request] POST https://hooks.slack.com/services/T.../B.../xxx
     body: {"text": "Task #42 completed successfully"}
```

#### Data Fetching

Retrieve structured data for analysis:

```
Agent thinking: Need to look up package metadata.
  1. [http_request] GET https://crates.io/api/v1/crates/tokio
  2. [extracts version, download count, dependencies]
```

### Securite

#### Deny-by-Defaut

The HTTP request tool uses a deny-by-default security model. Si un domain is pas explicitement liste dans `allowed_domains`, la requete est bloque before any network connection is made. Cela empeche:

- **Server-Side Request Forgery (SSRF)**: L'agent ne peut pas make requests to internal network addresses (`localhost`, `10.x.x.x`, `192.168.x.x`) unless explicitly allowed
- **Data exfiltration**: L'agent ne peut pas send data to arbitrary external servers
- **DNS rebinding**: Le domaine est verifie au moment de la requete, pas seulement a la resolution DNS

#### Credential Handling

The HTTP request tool ne fait pcomme unutomatically inject credentials. If l'agent doit authenticate avec unn API, it doit inclure authentication headers explicitly in l'outil call arguments. Cela signifie:

- API keys are visible in l'outil call (and journal d'audit)
- L'agent ne peut que use credentials it a ete given or retrieved depuis la memoire
- Credential leakage to unauthorized domains is prevented par le domain allowlist

Consider en utilisant le `[security.tool_policy]` to mark `http_request` as supervised for sensitive API calls:

```toml
[security.tool_policy.tools]
http_request = "supervised"
```

#### Response Size Limites

The `max_response_size` setting (par defaut : 1 MB) empeche memory exhaustion from unexpectedly large responses. Responses exceeding this limit are tronque et a note is appended to la sortie.

#### Timeout Protection

The `timeout_secs` setting (par defaut : 30 seconds) empeche l'agent from hanging on slow ou unresponsive servers. Timeouts are enforced at la connexion level.

#### Proxy Support

When `[proxy]` is configured, HTTP requests route via le configured proxy:

```toml
[proxy]
enabled = true
https_proxy = "socks5://127.0.0.1:1080"
no_proxy = ["localhost", "127.0.0.1"]
```

#### Journalisation d'audit

All HTTP requests sont journalises vers le journal d'audit lorsqu'active, incluant :

- Request method and URL
- Request headers (avec les valeurs sensibles expurgees)
- Response status code
- Response size
- Success/failure status

### Voir aussi

- [Web Search](#web-search) -- search the web and fetch page content
- [Browser Tool](#browser) -- full browser automation for web pages
- [MCP Integration](#mcp) -- connect to external tools via MCP protocol
- [Configuration Reference](/fr/prx/config/reference) -- `[http_request]` configuration fields
- [Proxy Configuration](/fr/prx/config/reference#proxy) -- outbound proxy settings
- [Tools Overview](/fr/prx/tools/) -- tous les outils et systeme de registre

---

## Messagerie {#messaging}

PRX fournit deux outils de messagerie qui permettent aux agents d'envoyer des messages via les canaux de communication. L'outil `message_send` est l'interface haut niveau pour envoyer des messages texte, des medias et des messages vocaux vers n'importe quel canal configure, tandis que l'outil `gateway` fournit un acces bas niveau a la passerelle HTTP/WebSocket Axum pour la livraison brute de messages.

Les outils de messagerie sont enregistres au niveau de la passerelle et sont disponibles lorsqu'un canal est actif. L'outil `message_send` route automatiquement les messages vers le canal actif (Telegram, Discord, Slack, CLI, etc.), tandis que l'outil `gateway` offre un acces direct au protocole de la passerelle pour les cas d'utilisation avances.

Ces outils completent le systeme de canaux entrants. Alors que les canaux gerent la reception des messages des utilisateurs et leur routage vers l'agent, les outils de messagerie gerent la direction sortante -- l'envoi de contenu genere par l'agent aux utilisateurs.

### Configuration

Les outils de messagerie n'ont pas de section de configuration dediee. Leur disponibilite depend de la configuration des canaux et de la passerelle :

```toml
# Configuration de la passerelle (les outils de messagerie en dependent)
[gateway]
host = "127.0.0.1"
port = 16830

# Configuration des canaux (message_send route vers le canal actif)
[channels_config]
cli = true
message_timeout_secs = 300

[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["alice", "bob"]
stream_mode = "partial"
```

L'outil `message_send` est disponible des qu'au moins un canal est actif. L'outil `gateway` est toujours enregistre dans `all_tools()`.

### Reference des outils

#### message_send

Envoie un message vers n'importe quel canal et destinataire configure. L'outil route automatiquement vers le canal actif -- le canal par lequel la conversation en cours se deroule.

**Envoyer un message texte :**

```json
{
  "name": "message_send",
  "arguments": {
    "text": "The build completed successfully. All 42 tests passed.",
    "channel": "telegram"
  }
}
```

**Envoyer un media (image/fichier) :**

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

**Envoyer un message vocal :**

```json
{
  "name": "message_send",
  "arguments": {
    "voice_path": "/tmp/summary.mp3",
    "channel": "telegram"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|--------|--------|-------------|
| `text` | `string` | Conditionnel | -- | Contenu du message texte (requis si pas de media/vocal) |
| `channel` | `string` | Non | Canal actif | Nom du canal cible (auto-detecte si omis) |
| `recipient` | `string` | Non | Utilisateur courant | Identifiant du destinataire (ID utilisateur, ID chat, etc.) |
| `media_path` | `string` | Non | -- | Chemin vers le fichier media (image, document, video) |
| `caption` | `string` | Non | -- | Legende pour les messages media |
| `voice_path` | `string` | Non | -- | Chemin vers le fichier vocal/audio |
| `reply_to` | `string` | Non | -- | ID du message auquel repondre (specifique a la plateforme) |

#### gateway

Acces bas niveau a la passerelle pour l'envoi de messages bruts via la passerelle HTTP/WebSocket Axum. Cet outil est destine aux cas d'utilisation avances ou `message_send` est insuffisant.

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

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|--------|--------|-------------|
| `action` | `string` | Oui | -- | Action de la passerelle : `"send"`, `"broadcast"`, `"status"` |
| `payload` | `object` | Conditionnel | -- | Payload du message (requis pour `"send"` et `"broadcast"`) |

### Utilisation

#### Routage automatique des canaux

Dans la plupart des cas, l'agent n'a pas besoin de specifier un canal. Lorsqu'un utilisateur envoie un message via Telegram, la reponse de l'agent est automatiquement routee vers Telegram :

```
Utilisateur (via Telegram) : Quel temps fait-il ?
Agent : [appelle message_send avec text="Actuellement 22C et ensoleille a Shanghai."]
       -> Automatiquement envoye sur Telegram, dans le meme chat
```

#### Messagerie inter-canaux

L'agent peut envoyer des messages vers un canal different de celui ou la conversation se deroule :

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

Cela est utile pour les workflows de notification ou l'agent surveille un canal et envoie des alertes vers un autre.

#### Livraison de media

L'agent peut envoyer des fichiers, des images et de l'audio via les canaux de messagerie :

1. Generer ou telecharger le fichier media
2. Le sauvegarder dans un chemin temporaire
3. L'envoyer via `message_send` avec `media_path`

```
Reflexion de l'agent : L'utilisateur a demande un graphique des donnees.
  1. [shell] python3 generate_chart.py --output /tmp/chart.png
  2. [message_send] media_path="/tmp/chart.png", caption="Graphique des revenus mensuels"
```

#### Messages vocaux

Pour les canaux qui prennent en charge la voix (Telegram, WhatsApp, Discord), l'agent peut envoyer des messages audio :

```
Reflexion de l'agent : L'utilisateur a demande un resume vocal.
  1. [tts] text="Voici votre resume quotidien..." output="/tmp/summary.mp3"
  2. [message_send] voice_path="/tmp/summary.mp3"
```

### Details du routage des canaux

Lorsque `message_send` est appele sans parametre `channel` explicite, PRX determine le canal cible selon la logique suivante :

1. **Canal de la session active** : Le canal associe a la session d'agent en cours (defini lorsque la session a ete creee par un message entrant)
2. **Canal par defaut** : Si aucun canal de session n'est defini, bascule vers le premier canal actif
3. **Repli CLI** : Si aucun canal n'est configure, la sortie va vers stdout

#### Transports de canaux pris en charge

| Canal | Texte | Media | Vocal | Reponse |
|-------|:-----:|:-----:|:-----:|:-------:|
| Telegram | Oui | Oui | Oui | Oui |
| Discord | Oui | Oui | Oui | Oui |
| Slack | Oui | Oui | Non | Oui |
| WhatsApp | Oui | Oui | Oui | Oui |
| Signal | Oui | Oui | Non | Oui |
| Matrix | Oui | Oui | Non | Oui |
| Email | Oui | Oui (piece jointe) | Non | Oui |
| CLI | Oui | Non | Non | Non |

### Securite

#### Autorisation des canaux

Les messages sortants sont soumis aux memes politiques de canal que les messages entrants. L'agent ne peut envoyer des messages qu'aux canaux configures et actifs. Toute tentative d'envoi vers un canal non configure retourne une erreur.

#### Validation du destinataire

Lorsqu'un `recipient` est specifie, PRX valide que le destinataire est joignable via le canal cible. Pour les canaux avec des listes `allowed_users`, les messages sortants vers des destinataires non listes sont bloques.

#### Limitation de debit

Les messages sortants sont soumis aux limites de debit du canal (configurees par plateforme). Par exemple, Telegram applique des limites de debit API que PRX respecte avec un backoff automatique.

#### Moteur de politiques

Les outils de messagerie peuvent etre controles via la politique de securite :

```toml
[security.tool_policy.tools]
message_send = "allow"
gateway = "supervised"     # Necessite une approbation pour l'acces brut a la passerelle
```

#### Journalisation d'audit

Tous les messages sortants sont enregistres dans le journal d'audit :

- Canal cible et destinataire
- Type de message (texte, media, vocal)
- Horodatage
- Statut de livraison

Les chemins des fichiers media sont journalises mais le contenu des fichiers n'est pas stocke dans le journal d'audit.

### Voir aussi

- [Apercu des canaux](/fr/prx/channels/) -- toutes les 19 plateformes de messagerie prises en charge
- [Passerelle](/fr/prx/gateway/) -- architecture API HTTP et WebSocket
- [API HTTP de la passerelle](/fr/prx/gateway/#http-api) -- endpoints API REST
- [WebSocket de la passerelle](/fr/prx/gateway/#websocket) -- streaming en temps reel
- [Outils de rendu (TTS)](#media) -- synthese vocale pour les messages vocaux
- [Apercu des outils](/fr/prx/tools/) -- tous les outils et systeme de registre

---

## Remote Nondes {#nodes}

L'outil `nodes` permet aux agents PRX d'interagir avec des instances PRX distantes dans un deploiement distribue. A node is un separe PRX daemon running on another machine -- potentially with different hardware capabilities, acces reseau, ou tool configurations -- that a ete paired avec le controller instance.

Via l'outil `nodes`, un agent peut decouvrir les noeuds disponibles, verifier leur sante, router des taches to nodes with specialized capabilities (e.g., GPU access), and retrieve results. Cela permet workload distribution, environment specialization, and geographic distribution of agent tasks.

The `nodes` tool est enregistre dans le registre `all_tools()` and est toujours disponible. Actual functionality depend de the node configuration and whether remote peers ont ete paired.

### Configuration

#### Controller Mode

The controller est le principal PRX instance that orchestrates work across nodes:

```toml
[node]
mode = "controller"
node_id = "primary"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"          # "static" | "mdns"
peers = [
  "192.168.1.101:3121",   # GPU host
  "192.168.1.102:3121",   # Staging environment
]
```

#### Nonde Mode

A node is a PRX instance that accepts delegated work depuis un controller:

```toml
[node]
mode = "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.101:3121"
controller = "192.168.1.100:3121"
```

#### Discovery Methods

| Method | Description | Use Case |
|--------|------------|----------|
| `static` | Explicit list of peer addresses in configuration | Known, stable infrastructure |
| `mdns` | Automatic discovery via multicast DNS sur le local network | Dynamic environments, development |

```toml
# mDNS discovery
[node.discovery]
method = "mdns"
service_name = "_prx._tcp.local."
```

### Utilisation

#### List Available Nondes

Discover and list all paired remote nodes with their status:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "list"
  }
}
```

**Example response:**

```
Nodes:
  1. gpu-host-01 (192.168.1.101:3121) - ONLINE
     Capabilities: gpu, cuda, python
     Load: 23%

  2. staging-01 (192.168.1.102:3121) - ONLINE
     Capabilities: docker, network-access
     Load: 5%
```

#### Check Nonde Health

Query a specific node's health and capabilities:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "health",
    "node_id": "gpu-host-01"
  }
}
```

#### Send Task to Nonde

Route a task vers un specific remote node for execution:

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

#### Retrieve Nonde Results

Get results depuis un previously sent task:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "result",
    "task_id": "task_xyz789"
  }
}
```

### Parametres

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Oui | -- | Nonde action: `"list"`, `"health"`, `"send"`, `"result"`, `"capabilities"` |
| `node_id` | `string` | Conditional | -- | Target node identifier (required for `"health"`, `"send"`) |
| `task` | `string` | Conditional | -- | Task description (required for `"send"`) |
| `task_id` | `string` | Conditional | -- | Task identifier (required for `"result"`) |

**Retours:**

| Champ | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` si le operation completed |
| `output` | `string` | Operation result (node list, health status, task result, etc.) |
| `error` | `string?` | Error message si le operation failed (node unreachable, task not found, etc.) |

### Architecture

The PRX node system uses a controller-node topology:

```
┌──────────────────┐         ┌──────────────────┐
│   Controller     │         │   Node A         │
│   (primary PRX)  │◄──────► │   (gpu-host-01)  │
│                  │  mTLS   │   GPU, CUDA      │
│   Agent Loop     │         │   Local tools    │
│   ├── nodes tool │         └──────────────────┘
│   └── delegate   │
│                  │         ┌──────────────────┐
│                  │◄──────► │   Node B         │
│                  │  mTLS   │   (staging-01)   │
│                  │         │   Docker, Net    │
└──────────────────┘         └──────────────────┘
```

#### Communication Protocol

Nondes communicate using a custom protocol over TCP with mutual TLS (mTLS) authentication:

1. **Pairing**: A node is paired avec un controller via un challenge-response handshake (see [Nonde Pairing](/fr/prx/nodes/#pairing))
2. **Heartbeat**: Paired nodes send periodic heartbeats to report health and capabilities
3. **Task dispatch**: The controller sends tasks to nodes with serialized context
4. **Result retour**: Nondes retour task results with structured output

#### Capability Advertisement

Each node advertises its capabilities, which the controller uses for intelligent task routing:

- **Hardware**: `gpu`, `cuda`, `tpu`, `high-memory`
- **Software**: `docker`, `python`, `rust`, `nodejs`
- **Network**: `network-access`, `vpn-connected`, `internal-network`
- **Tools**: List of available PRX tools sur le node

### Common Patterns

#### GPU-Accelerated Tasks

Route ML and compute-intensive tasks to GPU-equipped nodes:

```
Agent: The user wants to run image classification.
  1. [nodes] action="list" → finds gpu-host-01 with CUDA
  2. [nodes] action="send", node_id="gpu-host-01", task="Run image classification on /data/images/"
  3. [waits for completion]
  4. [nodes] action="result", task_id="task_abc123"
```

#### Environment Isolation

Use nodes for tasks that require specific environments:

```
Agent: Need to test the deployment script in a staging environment.
  1. [nodes] action="send", node_id="staging-01", task="Run deploy.sh and verify all services start"
  2. [nodes] action="result", task_id="task_def456"
```

#### Load Distribution

Spread work a travers plusieurs nodes for parallel execution:

```
Agent: Process 3 datasets simultaneously.
  1. [nodes] action="send", node_id="node-a", task="Process dataset-1.csv"
  2. [nodes] action="send", node_id="node-b", task="Process dataset-2.csv"
  3. [nodes] action="send", node_id="node-c", task="Process dataset-3.csv"
  4. [collect results from all three]
```

### Securite

#### Mutual TLS Authentication

All node communication uses mTLS. Both the controller and node must present valid certificates during the TLS handshake. Certificates are exchanged during the pairing process.

#### Pairing Requirement

Nondes must complete a pairing handshake before they can exchange tasks. Unpaired nodes sont rejetes at la connexion level. See [Nonde Pairing](/fr/prx/nodes/#pairing) pour le pairing protocol.

#### Task Isolation

Tasks sent to remote nodes execute within the node's politique de securite. The node's sandbox configuration, tool restrictions, and resource limits apply independently of the controller's settings.

#### Network Security

- Nonde communication ports devrait etre firewalled to allow only known controller/node addresses
- mDNS discovery is limited vers le local network segment
- Static peer lists are recommended for production deployments

#### Moteur de politiques

The `nodes` tool is governed par le politique de securite:

```toml
[security.tool_policy.tools]
nodes = "supervised"       # Require approval before sending tasks to remote nodes
```

### Voir aussi

- [Remote Nondes](/fr/prx/nodes/) -- node system architecture
- [Nonde Pairing](/fr/prx/nodes/#pairing) -- pairing protocol and certificate exchange
- [Communication Protocol](/fr/prx/nodes/#protocol) -- wire protocol details
- [Security Pairing](/fr/prx/security/policy-engine#pairing) -- security model for device pairing
- [Sessions & Agents](/fr/prx/tools/#sessions) -- alternative for local multi-execution de l'agent
- [Tools Overview](/fr/prx/tools/) -- tous les outils et systeme de registre

---

## Media Tools {#media}

PRX inclut five media-related tools couvrant le traitement d'images, screen capture, text-to-speech synthesis, and structured content rendering. These tools enable agents to work with visual and audio content -- resizing images, capturing screenshots for visual reasoning, generating messages vocaux, and rendering charts and diagrams.

Les outils media sont distribues dans deux categories du registre d'outils. Les outils de vision (`image`, `image_info`, `screenshot`) are toujours registered in `all_tools()`. The rendering tools (`tts`, `canvas`) sont enregistres lorsqu'un channel is active ou unconditionally, respectively.

Together, these tools give PRX agents multimodal output capabilities, allowing them to produce images, audio, and visual artifacts alongside text responses.

### Configuration

Les outils media ont une configuration minimale. La plupart des parametres sont controles au niveau du canal (for delivery) or through le LLM fournisseur (for vision model capabilities):

```toml
# Browser configuration affects screenshot capabilities
[browser]
enabled = true
backend = "rust_native"

# Channel configuration affects TTS delivery
[channels_config.telegram]
bot_token = "..."
stream_mode = "partial"

# No dedicated media tool configuration section
# Vision tools are always available in all_tools()
```

### Reference des outils

#### image

Processes and transforms images. Supports resize, crop, and format conversion operations.

**Resize an image:**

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

**Crop an image:**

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

**Convert format:**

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

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Oui | -- | Operation: `"resize"`, `"crop"`, `"convert"` |
| `path` | `string` | Oui | -- | Path vers le source image file |
| `width` | `integer` | Conditional | -- | Target width (for resize and crop) |
| `height` | `integer` | Conditional | -- | Target height (for resize and crop) |
| `x` | `integer` | Conditional | -- | X offset for crop origin |
| `y` | `integer` | Conditional | -- | Y offset for crop origin |
| `format` | `string` | Conditional | -- | Target format for conversion: `"png"`, `"jpeg"`, `"webp"`, `"gif"` |
| `output` | `string` | Non | Overwrites source | Output file path |

#### image_info

Extracts metadata and dimensions from image files without modifying them.

```json
{
  "name": "image_info",
  "arguments": {
    "path": "/home/user/photo.png"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `path` | `string` | Oui | -- | Path vers le image file |

**Retours information incluant :**

| Champ | Description |
|-------|-------------|
| Width | Image width in pixels |
| Height | Image height in pixels |
| Format | Image format (PNG, JPEG, WebP, etc.) |
| Color space | RGB, RGBA, Grayscale, etc. |
| File size | Size on disk |
| DPI | Resolution (if disponible dans metadata) |

#### screenshot

Capture des captures d'ecran de l'ecran actuel ou de fenetres specifiques. Utile pour les taches de raisonnement visuel where l'agent doit observe the current state of the desktop or an application.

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

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `target` | `string` | Non | `"screen"` | What to capture: `"screen"` (full screen) or `"window"` (specific window) |
| `window_name` | `string` | Conditional | -- | Window title to capture (required when `target = "window"`) |
| `output` | `string` | Non | Auto-generated temp path | Output file path pour le screenshot |

Screenshots are saved as PNG files. When used with vision-capable LLMs (GPT-4o, Claude Sonnet, etc.), the screenshot peut etre inclus dans the next message for visual analysis.

#### tts

Text-to-Speech synthesis. Converts text to an audio file and sends it comme un voice message vers le current conversation. L'outil handles MP3 generation, optional M4A conversion, and delivery via le active channel.

```json
{
  "name": "tts",
  "arguments": {
    "text": "Good morning! Here is your daily briefing. Three tasks are due today."
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `text` | `string` | Oui | -- | The text to convert to speech |
| `language` | `string` | Non | `"en"` | Language code for speech synthesis |
| `voice` | `string` | Non | Provider default | Voice identifier (fournisseur-specific) |

The TTS tool necessite an active channel qui prend en charge messages vocaux (Telegram, WhatsApp, Discord). On channels that ne faites pas support voice, l'outil retours an error.

**TTS Pipeline:**

1. Text is sent vers le TTS fournisseur (built-in or external)
2. Audio is generated as MP3
3. Si le channel necessite M4A (e.g., some mobile clients), automatic conversion is performed
4. The audio file is delivered via `message_send` comme un voice message

#### canvas

Renders structured content for visual output. Supports tables, charts, diagrams, and formatted layouts.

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

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `type` | `string` | Oui | -- | Content type: `"table"`, `"chart"`, `"diagram"`, `"code"` |
| `data` | `object` | Conditional | -- | Structured data for tables and charts |
| `content` | `string` | Conditional | -- | Text content for diagrams (Mermaid syntax) and code bloque |
| `format` | `string` | Non | `"png"` | Output format: `"png"`, `"svg"`, `"html"` |
| `output` | `string` | Non | Auto-generated temp path | Output file path |

### Utilisation Patterns

#### Visual Raisoning Workflow

Use screenshots with vision-capable LLMs for understanding UI state:

```
Agent thinking: Need to verify the web application looks correct.
  1. [browser] action="navigate", url="https://app.example.com/dashboard"
  2. [screenshot] target="screen"
  3. [LLM vision analysis of screenshot]
  4. "The dashboard shows 3 active alerts and a chart with declining metrics..."
```

#### Report Generation

Generate visual reports with charts and tables:

```
Agent thinking: User wants a project status report.
  1. [memory_search] query="project status"
  2. [canvas] type="table", data={project status data}
  3. [canvas] type="chart", data={progress chart data}
  4. [message_send] media_path="/tmp/status_table.png", caption="Project Status"
  5. [message_send] media_path="/tmp/progress_chart.png", caption="Sprint Progress"
```

#### Voice Interaction

Provide audio responses for hands-free scenarios:

```
Agent thinking: User asked for a voice summary.
  1. [memory_recall] query="today's meetings and tasks"
  2. [tts] text="You have 3 meetings today. The first is at 10 AM with the engineering team..."
  → Voice message delivered via Telegram
```

### Securite

#### File System Access

Image and screenshot tools read and write files sur le local filesystem. These operations sont soumis aux memes politique de securite as `file_read` and `file_write`:

- Path validation empeche access outside allowed directories
- File write operations respect the politique de securite rules
- Temporary files are written to `TMPDIR` par defaut

#### TTS Privacy

Voice messages may contain sensitive information depuis le conversation. Consider:

- TTS content is sent vers le TTS fournisseur (potentially external)
- Generated audio files sont stockes temporarily on disk
- Voice messages are delivered via le channel and subject vers le platform's privacy policy

#### Canvas Content Safety

The canvas tool renders user-provided data. When rendering diagrams with Mermaid syntax, the content is processed locally et ne fait pas involve external services.

#### Moteur de politiques

Les outils media peut etre individually controlled:

```toml
[security.tool_policy.tools]
image = "allow"
image_info = "allow"
screenshot = "supervised"    # Require approval for screenshots
tts = "allow"
canvas = "allow"
```

### Voir aussi

- [Browser Tool](#browser) -- web automation with screenshot support
- [Messaging](#messaging) -- deliver media and voice through channels
- [Channels Overview](/fr/prx/channels/) -- channel media capabilities matrix
- [Tools Overview](/fr/prx/tools/) -- tous les outils et systeme de registre

---

## Integration MCP {#mcp}

PRX implemente un client Model Context Protocol (MCP) qui se connecte a des serveurs MCP externes et expose leurs outils a l'agent. MCP est un protocole ouvert qui standardise la communication entre les applications LLM et les fournisseurs d'outils externes, permettant a PRX de s'integrer a un ecosysteme croissant de serveurs compatibles MCP pour les systemes de fichiers, les bases de donnees, les API et plus encore.

L'outil `mcp` est protege par un feature gate et necessite `mcp.enabled = true` avec au moins un serveur defini. PRX prend en charge le transport stdio (communication par processus local) et le transport HTTP (communication avec un serveur distant). Les outils des serveurs MCP sont decouverts dynamiquement a l'execution via la methode de protocole `tools/list` et sont espaces de noms pour eviter les collisions avec les outils integres.

PRX prend egalement en charge la decouverte locale de `mcp.json` dans l'espace de travail, suivant le meme format utilise par VS Code et Claude Desktop, facilitant le partage de configurations de serveurs MCP entre outils.

### Configuration

#### Definitions de serveurs dans config.toml

Definissez les serveurs MCP dans la section `[mcp.servers]` :

```toml
[mcp]
enabled = true

# ── Transport stdio (processus local) ──────────────────────────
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

# ── Transport HTTP (serveur distant) ───────────────────────────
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

#### Configuration par serveur

| Champ | Type | Defaut | Description |
|-------|------|--------|-------------|
| `enabled` | `bool` | `true` | Activer ou desactiver ce serveur |
| `transport` | `string` | `"stdio"` | Type de transport : `"stdio"`, `"http"`, `"streamable_http"` |
| `command` | `string` | -- | Commande pour le transport stdio (par ex., `"npx"`, `"uvx"`, `"node"`) |
| `args` | `string[]` | `[]` | Arguments pour la commande stdio |
| `url` | `string` | -- | URL pour le transport HTTP |
| `env` | `map` | `{}` | Variables d'environnement pour le processus stdio |
| `startup_timeout_ms` | `u64` | `10000` | Temps maximum d'attente pour le demarrage du serveur |
| `request_timeout_ms` | `u64` | `30000` | Delai d'attente par requete |
| `tool_name_prefix` | `string` | `"mcp"` | Prefixe pour les noms d'outils (par ex., `"fs"` donne `"fs_read_file"`) |
| `allow_tools` | `string[]` | `[]` | Liste d'autorisation d'outils (vide = autoriser tous les outils decouverts) |
| `deny_tools` | `string[]` | `[]` | Liste de refus d'outils (prioritaire sur la liste d'autorisation) |

#### mcp.json local a l'espace de travail

PRX decouvre les serveurs MCP depuis un fichier `mcp.json` local a l'espace de travail, suivant le meme format que VS Code et Claude Desktop :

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

Placez ce fichier dans le repertoire racine de l'espace de travail. PRX verifie `mcp.json` au demarrage et lors du rafraichissement des outils.

**Liste blanche de lanceurs securises** : Les commandes dans `mcp.json` sont restreintes a une liste blanche de lanceurs securises :

| Lanceur | Langage / Plateforme |
|---------|---------------------|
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

Les commandes absentes de cette liste blanche sont rejetees pour empecher l'execution arbitraire de commandes via les fichiers `mcp.json`.

### Utilisation

#### Decouverte dynamique d'outils

Les outils MCP sont decouverts automatiquement lorsque le client MCP se connecte aux serveurs. L'agent les voit comme des outils reguliers dans son registre d'outils :

```
Available MCP tools:
  fs_read_file          - Read the contents of a file
  fs_write_file         - Write content to a file
  fs_list_directory     - List directory contents
  gh_create_issue       - Create a GitHub issue
  gh_search_code        - Search code on GitHub
  sql_query             - Execute a SQL query
  sql_list_tables       - List database tables
```

#### Espacement de noms des outils

Les outils de chaque serveur MCP sont prefixes avec le `tool_name_prefix` configure pour eviter les collisions de noms :

- Le serveur `filesystem` avec le prefixe `"fs"` expose `fs_read_file`, `fs_write_file`, etc.
- Le serveur `github` avec le prefixe `"gh"` expose `gh_create_issue`, `gh_search_code`, etc.
- Le serveur `sqlite` avec le prefixe `"sql"` expose `sql_query`, `sql_list_tables`, etc.

Si deux serveurs exposent un outil avec le meme nom de base, le prefixe les distingue.

#### Rafraichissement des outils

L'outil `mcp` prend en charge un hook `refresh()` qui re-decouvre les outils avant chaque tour d'agent. Cela signifie :

- Les nouveaux outils ajoutes a un serveur MCP deviennent disponibles sans redemarrer PRX
- Les outils supprimes ne sont plus proposes au LLM
- Les modifications de schema d'outils sont refletees immediatement

#### Invocation par l'agent

L'agent invoque les outils MCP de la meme maniere que les outils integres :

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

PRX route cet appel vers le serveur MCP approprie, envoie la requete via le transport configure et retourne le resultat au LLM.

### Details des transports

#### Transport stdio

Le transport stdio lance le serveur MCP comme processus enfant et communique via stdin/stdout en utilisant JSON-RPC :

```
Processus PRX
    |
    +-- stdin  --> Processus serveur MCP
    +-- stdout <-- Processus serveur MCP
```

- Le serveur est demarre a la premiere utilisation (initialisation paresseuse) ou au demarrage du daemon
- Le cycle de vie du processus est gere par PRX (redemarrage automatique en cas de crash)
- La sortie stderr du serveur est capturee pour les diagnostics

#### Transport HTTP

Le transport HTTP se connecte a un serveur MCP distant via HTTP :

```
PRX  --HTTP/SSE-->  Serveur MCP distant
```

- Prend en charge les Server-Sent Events (SSE) pour les reponses en streaming
- La connexion est etablie au premier appel d'outil
- Prend en charge l'authentification via les en-tetes (configurable par serveur)

#### Transport HTTP streamable

Le transport HTTP streamable utilise le protocole HTTP streamable MCP plus recent :

```
PRX  --HTTP POST-->  Serveur MCP (streamable)
     <--Streaming--
```

Ce transport est plus efficace que le SSE pour la communication bidirectionnelle et constitue le transport recommande pour les nouvelles implementations de serveurs MCP.

### Parametres

L'outil MCP lui-meme n'a pas de parametres fixes. Chaque serveur MCP expose ses propres outils avec leurs propres schemas de parametres, decouverts via la methode de protocole `tools/list`. Les parametres sont definis par les implementations individuelles des serveurs MCP.

Le meta-outil MCP (utilise pour la gestion) prend en charge :

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|--------|--------|-------------|
| `action` | `string` | Non | -- | Action de gestion : `"status"`, `"refresh"`, `"servers"` |

### Securite

#### Assainissement des variables d'environnement

PRX supprime automatiquement les variables d'environnement dangereuses des processus de serveurs MCP pour prevenir les attaques par injection :

| Variable supprimee | Risque |
|--------------------|--------|
| `LD_PRELOAD` | Injection de bibliotheque (Linux) |
| `DYLD_INSERT_LIBRARIES` | Injection de bibliotheque (macOS) |
| `NODE_OPTIONS` | Manipulation du runtime Node.js |
| `PYTHONPATH` | Detournement du chemin de modules Python |
| `PYTHONSTARTUP` | Injection de script de demarrage Python |
| `RUBYOPT` | Injection d'options du runtime Ruby |
| `PERL5OPT` | Injection d'options du runtime Perl |

Seules les variables `env` explicitement configurees plus les variables systeme securisees sont transmises au processus enfant.

#### Liste blanche de commandes pour mcp.json

Le format de fichier `mcp.json` est pratique mais potentiellement dangereux. PRX attenue cela en restreignant les commandes a une liste blanche de lanceurs securises connus. Cela empeche un `mcp.json` malveillant d'executer des binaires arbitraires.

#### Listes d'autorisation/refus d'outils

Le filtrage d'outils par serveur controle quels outils sont exposes a l'agent :

```toml
[mcp.servers.filesystem]
# N'exposer que ces outils
allow_tools = ["read_file", "list_directory"]
# Bloquer ces outils meme s'ils sont decouverts
deny_tools = ["write_file", "delete_file"]
```

La liste de refus a la priorite sur la liste d'autorisation. Cela permet une approche de defense en profondeur ou vous pouvez autoriser tous les outils par defaut mais bloquer explicitement les outils dangereux.

#### Isolation reseau

Pour les serveurs a transport stdio, le processus serveur herite de la configuration du sandbox. Si le sandbox bloque l'acces reseau, le serveur MCP ne peut pas non plus effectuer de requetes reseau.

Pour les serveurs a transport HTTP, la securite du serveur distant est hors du controle de PRX. Assurez-vous que les URLs de transport HTTP pointent uniquement vers des serveurs de confiance.

#### Moteur de politiques

Les outils MCP sont gouvernes par le moteur de politiques de securite :

```toml
[security.tool_policy.tools]
mcp = "allow"           # Autoriser tous les outils MCP globalement
fs_write_file = "deny"  # Bloquer des outils MCP specifiques par nom prefixe
```

#### Journalisation d'audit

Toutes les invocations d'outils MCP sont enregistrees dans le journal d'audit, incluant :

- Le nom du serveur et le nom de l'outil
- Les arguments (avec les valeurs sensibles expurgees)
- Le statut de la reponse
- Le temps d'execution

### Voir aussi

- [Reference de configuration](/fr/prx/config/reference) -- parametres `[mcp]` et `[mcp.servers]`
- [Apercu des outils](/fr/prx/tools/) -- outils integres et apercu de l'integration MCP
- [Sandbox de securite](/fr/prx/security/#sandbox) -- sandbox pour les processus de serveurs MCP
- [Gestion des secrets](/fr/prx/security/#secrets) -- stockage chiffre pour les identifiants des serveurs MCP
- [Execution Shell](/fr/prx/tools/#shell) -- alternative pour executer des outils via des commandes shell

---

## Skillforge {#skillforge}

Skillforge est le pipeline automatise pour decouvrir, evaluer et integrer de nouvelles competences (tools) from external sources. Instead of manually configuring every tool, Skillforge can scout GitHub repositories and the Clawhub registry, evaluate whether a discovered skill fits your agent's needs, and generate the integration manifest -- all without human intervention.

### Apercu

The Skillforge pipeline consists of three stages:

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

| Stage | Trait | Responsibility |
|-------|-------|----------------|
| **Scout** | `Scout` | Discover candidate skills from configured sources |
| **Evaluate** | `Evaluator` | Score each candidate for fitness, security, and compatibility |
| **Integrate** | `Integrator` | Generate manifests and register skills into le registre d'outils |

### Architecture

Skillforge est construit sur trois traits async principaux: `Scout` (decouvre les candidats correspondant a `SearchCriteria`), `Evaluator` (scores candidates for fitness and security), and `Integrator` (generates manifests and registers skills). Each trait can have multiple implementations, and le pipeline orchestrator runs them in sequence, filtering candidates at each stage.

### Configuration

```toml
[skillforge]
enabled = true

# Automatic discovery: periodically scout for new skills.
auto_discover = false
discover_interval_hours = 24

# Minimum evaluation score (0.0-1.0) for a skill to be integrated.
min_fitness_score = 0.7

# Require manual approval before integrating discovered skills.
require_approval = true

# Maximum number of skills to evaluate per discovery run.
max_candidates = 20
```

#### Scout Sources

Configure where Skillforge looks for skills:

```toml
[skillforge.sources.github]
enabled = true

# GitHub repositories to search.
# Supports org/user patterns and topic-based discovery.
search_topics = ["prx-skill", "mcp-server", "ai-tool"]
search_orgs = ["prx", "modelcontextprotocol"]

# Rate limiting for GitHub API calls.
max_requests_per_hour = 30

# GitHub token for higher rate limits (optional).
# token = "${GITHUB_TOKEN}"

[skillforge.sources.clawhub]
enabled = true

# Clawhub registry endpoint.
registry_url = "https://registry.clawhub.dev"

# Categories to search.
categories = ["tools", "integrations", "automation"]
```

### Scout Stage

Le Scout decouvre les competences candidates depuis les sources configurees. Chaque source implemente le trait `Scout` differently:

#### GitHub Scout

Searches GitHub for repositories matching configured topics, organizations, or search queries. For each matching repository, the scout extracts:

- Repository metadata (name, description, stars, last update)
- README content (for capability analysis)
- Manifest files (`prx-skill.toml`, `mcp.json`, `package.json`)
- License information

#### Clawhub Scout

Queries the Clawhub registry API for published skills. Clawhub provides structured metadata incluant :

- Skill name, version, and description
- Input/output schemas
- Dependency requirements
- Compatibility tags (PRX version, OS, runtime)

#### Search Criteria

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

### Evaluate Stage

Chaque candidat passe par l'Evaluateur, qui produit un score de fitness et une evaluation de securite:

#### Evaluation Criteria

| Criterion | Weight | Description |
|-----------|--------|-------------|
| **Relevance** | 30% | How well the skill matches the search criteria |
| **Quality** | 25% | Code quality signals: tests, CI, documentation |
| **Security** | 25% | License compatibility, dependency audit, no unsafe patterns |
| **Maintenance** | 10% | Recent commits, active maintainers, issue response time |
| **Compatibility** | 10% | PRX version compatibility, runtime requirements met |

#### Securite Checks

The evaluator performs automated security analysis: license compatibility scanning, dependency vulnerability audit, dangerous code pattern detection (network calls, file system access, eval), and sandbox compatibility verification.

The `Evaluation` struct contient le overall `fitness_score` (0.0-1.0), per-criterion scores, a `security_status` (`safe`/`caution`/`blocked`), a human-readable summary, and a list of concerns.

### Integrate Stage

Skills that pass the evaluation threshold enter the integration stage:

#### Manifest Generation

The Integrator genere a `Manifest` that describes how to install and register the skill:

```toml
# Generated manifest: ~/.local/share/prx/skills/web-scraper/manifest.toml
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

#### Registration

Once the manifest is generated, the skill est enregistre in the PRX registre d'outils. If `require_approval = true`, the manifest is staged for review:

```bash
# List pending skill integrations
prx skillforge pending

# Review a pending skill
prx skillforge review web-scraper

# Approve integration
prx skillforge approve web-scraper

# Reject integration
prx skillforge reject web-scraper --reason "Security concerns"
```

### CLI Commands

```bash
# Manually trigger a discovery run
prx skillforge discover

# Discover with specific keywords
prx skillforge discover --keywords "web scraping" "data extraction"

# Evaluate a specific repository
prx skillforge evaluate github:example/web-scraper

# List all integrated skills
prx skillforge list

# Show skill details
prx skillforge info web-scraper

# Remove an integrated skill
prx skillforge remove web-scraper

# Re-evaluate all integrated skills (check for updates, security issues)
prx skillforge audit
```

### Integration with Self-Evolution

Skillforge integrates with PRX's [self-evolution pipeline](/fr/prx/self-evolution/). When l'agent identifies a capability gap, it can trigger a discovery run automatically -- scouting, evaluating, and (if approved) integrating a matching skill pour le next tour.

### Securite Nontes

- **Approval gates** -- always set `require_approval = true` in production. Automated integration of untrusted code is a security risk.
- **Sandbox enforcement** -- integrated skills run within the same sandbox constraints as outils integres. Le sandbox backend doit etre configured.
- **Source trust** -- only enable scout sources that you trust. Public GitHub search can retour malicious repositories.
- **Manifest review** -- review generated manifests before approval. Check the `runtime`, `network`, and `timeout_secs` settings.
- **Audit trail** -- all Skillforge operations sont journalises in the activity log for compliance review.

### Voir aussi Pages

- [Tools Overview](/fr/prx/tools/)
- [Self-Evolution Pipeline](/fr/prx/self-evolution/pipeline)
- [Security Moteur de politiques](/fr/prx/security/policy-engine)
- [Runtime Backends](/fr/prx/agent/runtime#runtime-backends)
- [MCP Integration](#mcp)

---

## Hooks {#hooks}

Les hooks PRX fournissent un systeme d'extension evenementiel qui vous permet de reagir aux evenements du cycle de vie pendant l'execution de l'agent. Chaque moment significatif de la boucle d'agent -- demarrer un tour, appeler un LLM, invoquer un outil, rencontrer une erreur -- emet un evenement de hook. Vous attachez des actions a ces evenements via un fichier de configuration `hooks.json`, des manifestes de plugins WASM ou l'API HTTP.

Les hooks sont conçus selon le principe **fire-and-forget** (tirer et oublier). Ils ne bloquent jamais la boucle de l'agent, ne modifient jamais le flux d'execution et n'injectent jamais de donnees dans la conversation. Cela les rend ideaux pour la journalisation d'audit, la collecte de metriques, les notifications externes et l'automatisation d'effets de bord sans introduire de latence ni de modes de defaillance dans le pipeline principal de l'agent.

Il existe trois backends d'execution des hooks :

- **Hooks shell** -- Executent une commande externe avec le payload de l'evenement transmis via une variable d'environnement, un fichier temporaire ou stdin. Configures dans `hooks.json`.
- **Hooks de plugins WASM** -- Appellent la fonction `on-event` exportee par un plugin WASM. Declares dans le manifeste `plugin.toml` du plugin.
- **Hooks du bus d'evenements** -- Publient sur le bus d'evenements interne sur le topic `prx.lifecycle.<event>`. Toujours actifs ; aucune configuration necessaire.

### Evenements de hook

PRX emet 8 evenements du cycle de vie. Chaque evenement transporte un payload JSON avec des champs specifiques au contexte.

| Evenement | Moment d'emission | Champs du payload |
|-----------|-------------------|-------------------|
| `agent_start` | La boucle d'agent demarre un nouveau tour | `agent` (string), `session` (string) |
| `agent_end` | La boucle d'agent termine un tour | `success` (bool), `messages_count` (number) |
| `llm_request` | Avant d'envoyer une requete au fournisseur LLM | `provider` (string), `model` (string), `messages_count` (number) |
| `llm_response` | Apres reception de la reponse LLM | `provider` (string), `model` (string), `duration_ms` (number), `success` (bool) |
| `tool_call_start` | Avant le debut de l'execution d'un outil | `tool` (string), `arguments` (object) |
| `tool_call` | Apres la fin de l'execution d'un outil | `tool` (string), `success` (bool), `output` (string) |
| `turn_complete` | Tour complet termine (tous les outils resolus) | _(objet vide)_ |
| `error` | Toute erreur pendant l'execution | `component` (string), `message` (string) |

#### Schemas des payloads

Tous les payloads sont des objets JSON. La structure de niveau superieur enveloppe les champs specifiques a l'evenement :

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

Les champs `event`, `timestamp` et `session_id` sont presents sur chaque evenement de hook. L'objet `payload` varie selon le type d'evenement comme decrit dans le tableau ci-dessus.

### Configuration

Les hooks shell sont configures dans un fichier `hooks.json` place dans le repertoire de l'espace de travail (le meme repertoire que `config.toml`). PRX surveille ce fichier pour les modifications et **recharge a chaud** la configuration sans necessite de redemarrage.

#### Structure de base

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

Chaque nom d'evenement correspond a un tableau d'actions de hook. Plusieurs actions peuvent etre attachees au meme evenement ; elles s'executent de maniere concurrente et independante.

#### Exemple complet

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

### Champs des actions de hook

Chaque objet d'action de hook prend en charge les champs suivants :

| Champ | Type | Requis | Defaut | Description |
|-------|------|--------|--------|-------------|
| `command` | string | Oui | -- | Chemin absolu vers l'executable ou nom de commande present dans le PATH assaini |
| `args` | string[] | Non | `[]` | Arguments passes a la commande |
| `env` | object | Non | `{}` | Variables d'environnement supplementaires fusionnees dans l'environnement d'execution assaini |
| `cwd` | string | Non | rep. de travail | Repertoire de travail pour le processus lance |
| `timeout_ms` | number | Non | `30000` | Duree d'execution maximale en millisecondes. Le processus est tue (SIGKILL) s'il depasse cette limite |
| `stdin_json` | bool | Non | `false` | Lorsque `true`, le payload JSON complet de l'evenement est transmis au processus via stdin |

#### Remarques sur `command`

Le champ `command` subit une validation de securite avant l'execution. Il ne doit pas contenir de metacaracteres shell (`;`, `|`, `&`, `` ` ``, `$()`) -- ceux-ci sont rejetes pour prevenir l'injection shell. Si vous avez besoin de fonctionnalites shell, encapsulez-les dans un fichier script et pointez `command` vers ce script.

Les chemins relatifs sont resolus par rapport au repertoire de l'espace de travail. Cependant, l'utilisation de chemins absolus est recommandee pour la previsibilite.

### Livraison du payload

Les actions de hook reçoivent le payload de l'evenement via trois canaux simultanement. Cette redondance garantit que les scripts dans n'importe quel langage peuvent acceder aux donnees via la methode la plus pratique.

#### 1. Variable d'environnement (`ZERO_HOOK_PAYLOAD`)

La chaine JSON du payload est definie comme variable d'environnement `ZERO_HOOK_PAYLOAD`. C'est la methode d'acces la plus simple pour les scripts shell :

```bash
#!/bin/bash
# Lire le payload depuis la variable d'environnement
echo "$ZERO_HOOK_PAYLOAD" | jq '.payload.tool'
```

**Limite de taille** : 8 Ko. Si le payload serialise depasse 8 Ko, la variable d'environnement n'est **pas definie** et le payload n'est disponible que via le fichier temporaire et les canaux stdin.

#### 2. Fichier temporaire (`ZERO_HOOK_PAYLOAD_FILE`)

Le payload est ecrit dans un fichier temporaire, et le chemin du fichier est defini dans la variable d'environnement `ZERO_HOOK_PAYLOAD_FILE`. Le fichier temporaire est automatiquement supprime apres la fin du processus de hook.

```python
import os, json

payload_file = os.environ["ZERO_HOOK_PAYLOAD_FILE"]
with open(payload_file) as f:
    data = json.load(f)
print(f"Tool: {data['payload']['tool']}, Success: {data['payload']['success']}")
```

Ce canal n'a pas de limite de taille et constitue la methode recommandee pour les payloads potentiellement volumineux (par ex., `tool_call` avec une sortie verbeuse).

#### 3. Entree standard (stdin)

Lorsque `stdin_json` est defini a `true` dans l'action de hook, le payload JSON est transmis au processus via stdin. Cela est utile pour les commandes qui lisent nativement depuis stdin, comme `curl -d @-` ou `jq`.

```bash
#!/bin/bash
# Lire depuis stdin (necessite stdin_json: true dans la config du hook)
read -r payload
echo "$payload" | jq -r '.payload.message'
```

### Variables d'environnement

Chaque processus de hook reçoit les variables d'environnement suivantes, en plus de `ZERO_HOOK_PAYLOAD` et `ZERO_HOOK_PAYLOAD_FILE` :

| Variable | Description | Exemple |
|----------|-------------|---------|
| `ZERO_HOOK_EVENT` | Le nom de l'evenement qui a declenche ce hook | `tool_call` |
| `ZERO_HOOK_SESSION` | Identifiant de la session courante | `sess_abc123` |
| `ZERO_HOOK_TIMESTAMP` | Horodatage ISO 8601 de l'evenement | `2026-03-21T08:15:30.123Z` |
| `ZERO_HOOK_PAYLOAD` | Payload complet en chaine JSON (omis si >8 Ko) | `{"event":"tool_call",...}` |
| `ZERO_HOOK_PAYLOAD_FILE` | Chemin vers le fichier temporaire contenant le payload | `/tmp/prx-hook-a1b2c3.json` |

L'environnement d'execution est **assaini** avant le demarrage du processus de hook. Les variables d'environnement sensibles et dangereuses sont supprimees (voir [Securite](#securite) ci-dessous), et seules les variables listees ci-dessus plus les surcharges `env` de l'action de hook sont disponibles.

### Hooks de plugins WASM

Les plugins WASM peuvent s'abonner aux evenements de hook en exportant la fonction `on-event` definie dans l'interface WIT (WebAssembly Interface Types) de PRX.

#### Interface WIT

```wit
interface hooks {
    /// Called when a subscribed event fires.
    /// Returns Ok(()) on success, Err(message) on failure.
    on-event: func(event: string, payload-json: string) -> result<_, string>;
}
```

Le parametre `event` est le nom de l'evenement (par ex., `"tool_call"`), et `payload-json` est le payload complet serialise en chaine JSON, identique a ce que reçoivent les hooks shell.

#### Modeles d'abonnement aux evenements

Les plugins declarent quels evenements ils souhaitent recevoir dans leur manifeste `plugin.toml` en utilisant la correspondance de motifs :

| Modele | Correspondance | Exemple |
|--------|----------------|---------|
| Correspondance exacte | Un seul evenement specifique | `"tool_call"` |
| Suffixe generique | Tous les evenements correspondant a un prefixe | `"prx.lifecycle.*"` |
| Universel | Tous les evenements | `"*"` |

#### Exemple de manifeste de plugin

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

Un seul plugin peut declarer plusieurs blocs `[[capabilities]]` avec differents motifs d'evenements. L'union de tous les evenements correspondants determine les evenements que le plugin reçoit.

#### Modele d'execution

Les hooks de plugins WASM s'executent a l'interieur du sandbox WASM avec les memes limites de ressources que les autres fonctions de plugin. Ils sont soumis a :

- **Limite memoire** : Definie dans la configuration des ressources du plugin (64 Mo par defaut)
- **Delai d'execution** : Identique a `timeout_ms` pour les hooks shell (30 secondes par defaut)
- **Pas d'acces au systeme de fichiers** : Sauf autorisation explicite via les capacites WASI
- **Pas d'acces reseau** : Sauf autorisation explicite via les drapeaux de capacite

Si un hook WASM retourne `Err(message)`, l'erreur est journalisee mais n'affecte pas la boucle de l'agent. Les hooks sont toujours fire-and-forget.

### Integration du bus d'evenements

Chaque evenement de hook est automatiquement publie sur le bus d'evenements interne sur le topic `prx.lifecycle.<event>`. Cela se produit independamment de la configuration de hooks shell ou WASM.

#### Format des topics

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

#### Types d'abonnement

Les composants internes et les plugins peuvent s'abonner aux topics du bus d'evenements selon trois modeles :

- **Exact** : `prx.lifecycle.tool_call` -- reçoit uniquement les evenements `tool_call`
- **Generique** : `prx.lifecycle.*` -- reçoit tous les evenements du cycle de vie
- **Hierarchique** : `prx.*` -- reçoit tous les evenements du domaine PRX (cycle de vie, metriques, etc.)

#### Limites des payloads

| Contrainte | Valeur |
|------------|--------|
| Taille maximale du payload | 64 Ko |
| Profondeur de recursion maximale | 8 niveaux |
| Modele de distribution | Fire-and-forget (asynchrone) |
| Garantie de livraison | Au plus une fois |

Si un evenement de hook declenche un autre evenement de hook (par ex., un script de hook appelle un outil qui emet `tool_call`), le compteur de recursion s'incremente. A 8 niveaux de profondeur, les emissions d'evenements supplementaires sont silencieusement ignorees pour prevenir les boucles infinies.

### API HTTP

Les hooks peuvent etre geres programmatiquement via l'API HTTP. Tous les endpoints necessitent une authentification et retournent des reponses JSON.

#### Lister tous les hooks

```
GET /api/hooks
```

Reponse :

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

#### Creer un hook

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

Reponse (201 Created) :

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

#### Mettre a jour un hook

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

Reponse (200 OK) : Retourne l'objet hook mis a jour.

#### Supprimer un hook

```
DELETE /api/hooks/hook_02
```

Reponse (204 No Content) : Corps vide en cas de succes.

#### Basculer un hook

```
PATCH /api/hooks/hook_01/toggle
```

Reponse (200 OK) :

```json
{
  "id": "hook_01",
  "enabled": false
}
```

Ce endpoint inverse l'etat `enabled`. Les hooks desactives restent dans la configuration mais ne sont pas executes lorsque leur evenement se declenche.

### Securite

L'execution des hooks est soumise a plusieurs mesures de securite pour prevenir l'escalade de privileges, l'exfiltration de donnees et le deni de service.

#### Variables d'environnement bloquees

Les variables d'environnement suivantes sont supprimees de l'environnement d'execution des hooks et ne peuvent pas etre surchargees via le champ `env` dans les actions de hook :

| Variable | Raison |
|----------|--------|
| `LD_PRELOAD` | Vecteur d'attaque par injection de bibliotheque |
| `LD_LIBRARY_PATH` | Manipulation du chemin de recherche des bibliotheques |
| `DYLD_INSERT_LIBRARIES` | Injection de bibliotheque macOS |
| `DYLD_LIBRARY_PATH` | Manipulation du chemin des bibliotheques macOS |
| `PATH` | Empeche le detournement du PATH ; un PATH minimal securise est fourni |
| `HOME` | Empeche l'usurpation du repertoire personnel |

#### Validation des entrees

- **Rejet des octets nuls** : Tout `command`, `args`, cle `env` ou valeur `env` contenant un octet nul (`\0`) est rejete. Cela previent les attaques par injection d'octets nuls qui pourraient tronquer les chaines au niveau du systeme d'exploitation.
- **Rejet des metacaracteres shell** : Le champ `command` ne doit pas contenir `;`, `|`, `&`, `` ` ``, `$(` ou d'autres metacaracteres shell. Cela previent l'injection shell meme si la commande est accidentellement passee a travers un shell.
- **Traversee de chemin** : Le champ `cwd` est valide pour s'assurer qu'il ne s'echappe pas du repertoire de l'espace de travail via des composants `..`.

#### Application des delais d'attente

Chaque processus de hook est soumis au `timeout_ms` configure (30 secondes par defaut). Si le processus depasse cette limite :

1. `SIGTERM` est envoye au processus
2. Apres un delai de grace de 5 secondes, `SIGKILL` est envoye
3. Le hook est marque comme ayant expire dans les metriques internes
4. La boucle de l'agent n'est **pas** affectee

#### Isolation des ressources

Les processus de hook heritent des memes restrictions de cgroups et d'espaces de noms que les executions d'outils shell lorsqu'un backend de sandbox est actif. En mode sandbox Docker, les hooks s'executent dans un conteneur separe sans acces reseau par defaut.

### Exemples

#### Hook de journalisation d'audit

Journaliser chaque invocation d'outil dans un fichier pour l'audit de conformite :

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

`/opt/hooks/audit_log.sh` :

```bash
#!/bin/bash
echo "$ZERO_HOOK_PAYLOAD" >> "$AUDIT_LOG"
```

#### Hook de notification d'erreur

Envoyer les evenements d'erreur vers un canal Slack :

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

#### Hook de metriques de latence LLM

Suivre les temps de reponse LLM pour les tableaux de bord de surveillance :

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

`/opt/hooks/metrics.py` :

```python
import sys, json

data = json.load(sys.stdin)
payload = data["payload"]
provider = payload["provider"]
model = payload["model"]
duration = payload["duration_ms"]
success = payload["success"]

# Push to StatsD, Prometheus pushgateway, or any metrics backend
print(f"prx.llm.duration,provider={provider},model={model} {duration}")
print(f"prx.llm.success,provider={provider},model={model} {1 if success else 0}")
```

#### Suivi du cycle de vie des sessions

Suivre le debut et la fin des sessions d'agent pour l'analyse d'utilisation :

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

### Voir aussi

- [Execution Shell](/fr/prx/tools/#shell) -- Outil shell que les hooks enveloppent souvent
- [Integration MCP](#mcp) -- Protocole d'outils externe qui emet des evenements `tool_call`
- [Plugins](/fr/prx/plugins/) -- Systeme de plugins WASM incluant les capacites de hook
- [Observabilite](/fr/prx/observability/) -- Metriques et tracing qui completent les hooks
- [Securite](/fr/prx/security/) -- Sandbox et moteur de politiques qui gouvernent l'execution des hooks
