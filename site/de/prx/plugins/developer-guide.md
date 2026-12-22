---
title: Plugin-Entwicklerhandbuch
description: Schritt-fur-Schritt-Anleitung zur Entwicklung von PRX-Plugins mit dem Plugin Development Kit.
---
# Plugin-Entwicklerhandbuch

Diese Anleitung fuhrt Sie durch die Erstellung eines PRX-Plugins von Grund auf. Am Ende werden Sie ein funktionierendes Werkzeug-Plugin haben, das in PRX geladen werden kann.

## Voraussetzungen

- Rust-Toolchain mit dem `wasm32-wasi`-Target
- PRX-CLI installiert
- Grundlegende Vertrautheit mit WASM-Konzepten

## Projekt einrichten

```bash
# Das WASM-Target installieren
rustup target add wasm32-wasi

# Ein neues Plugin-Projekt erstellen
cargo new --lib my-plugin
cd my-plugin
```

Fugen Sie das PRX-PDK zu Ihrer `Cargo.toml` hinzu:

```toml
[dependencies]
prx-pdk = "0.1"

[lib]
crate-type = ["cdylib"]
```

## Ein Werkzeug-Plugin schreiben

Ein minimales Werkzeug-Plugin implementiert den `Tool`-Trait:

```rust
use prx_pdk::prelude::*;

#[prx_tool]
fn hello(name: String) -> Result<String, PluginError> {
    Ok(format!("Hello, {}!", name))
}
```

## Kompilieren

```bash
cargo build --target wasm32-wasi --release
```

Das kompilierte Plugin befindet sich unter `target/wasm32-wasi/release/my_plugin.wasm`.

## Lokal testen

```bash
prx plugin install ./target/wasm32-wasi/release/my_plugin.wasm
prx plugin test my-plugin
```

## Veroffentlichen

Plugins konnen als `.wasm`-Dateien geteilt oder in einer Plugin-Registry veroffentlicht werden (in Kurze verfugbar).

## Verwandte Seiten

- [Plugin-System-Ubersicht](/de/prx/plugins/)
- [PDK-Referenz](#pdk)
- [Host-Funktionen](#host-functions)
- [Beispiele](#examples)

---

## Plugin Development Kit (PDK) {#pdk}

Das PRX-PDK ist ein Rust-Crate, das die Typen, Traits und Makros bereitstellt, die zum Erstellen von PRX-Plugins benotigt werden. Es handhabt Serialisierung, Host-Funktions-Bindings und den Plugin-Lebenszyklus.

### Installation

Zu Ihrer `Cargo.toml` hinzufugen:

```toml
[dependencies]
prx-pdk = "0.1"
```

### Kern-Traits

#### Tool

Der `Tool`-Trait wird verwendet, um neue Werkzeuge zu registrieren, die der Agent aufrufen kann:

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "weather",
    description = "Get current weather for a location"
)]
fn weather(location: String) -> Result<String, PluginError> {
    let resp = http_get(&format!("https://api.weather.com/{}", location))?;
    Ok(resp.body)
}
```

#### Channel

Der `Channel`-Trait fugt neue Messaging-Kanale hinzu:

```rust
use prx_pdk::prelude::*;

#[prx_channel(name = "my-chat")]
struct MyChatChannel;

impl Channel for MyChatChannel {
    fn send(&self, message: &str) -> Result<(), PluginError> { /* ... */ }
    fn receive(&self) -> Result<Option<String>, PluginError> { /* ... */ }
}
```

#### Filter

Der `Filter`-Trait verarbeitet Nachrichten vor oder nach dem LLM:

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "pre")]
fn content_filter(message: &str) -> Result<FilterAction, PluginError> {
    // Return FilterAction::Pass or FilterAction::Block
}
```

### Typen

Das PDK exportiert gangige Typen: `PluginError`, `FilterAction`, `ToolResult`, `ChannelMessage` und `PluginConfig`.

### Verwandte Seiten

- [Entwicklerhandbuch](/de/prx/plugins/developer-guide)
- [Host-Funktionen](#host-functions)
- [Beispiele](#examples)

---

## Host-Funktionen {#host-functions}

Host-Funktionen sind die API-Oberflache, die PRX fur WASM-Plugins bereitstellt. Sie bieten kontrollierten Zugriff auf Host-Fahigkeiten wie HTTP-Anfragen, Dateioperationen und Agentenzustand.

### Verfugbare Host-Funktionen

#### HTTP

| Funktion | Beschreibung | Berechtigung |
|----------|-------------|-------------|
| `http_request(method, url, headers, body)` | Eine HTTP-Anfrage ausfuhren | `net.http` |
| `http_get(url)` | Kurzform fur GET-Anfrage | `net.http` |
| `http_post(url, body)` | Kurzform fur POST-Anfrage | `net.http` |

#### Dateisystem

| Funktion | Beschreibung | Berechtigung |
|----------|-------------|-------------|
| `fs_read(path)` | Eine Datei lesen | `fs.read` |
| `fs_write(path, data)` | Eine Datei schreiben | `fs.write` |
| `fs_list(path)` | Verzeichnisinhalt auflisten | `fs.read` |

#### Agentenzustand

| Funktion | Beschreibung | Berechtigung |
|----------|-------------|-------------|
| `memory_get(key)` | Aus dem Agentengedachtnis lesen | `agent.memory.read` |
| `memory_set(key, value)` | In das Agentengedachtnis schreiben | `agent.memory.write` |
| `config_get(key)` | Plugin-Konfiguration lesen | `agent.config` |

#### Protokollierung

| Funktion | Beschreibung | Berechtigung |
|----------|-------------|-------------|
| `log_info(msg)` | Auf Info-Ebene protokollieren | Immer erlaubt |
| `log_warn(msg)` | Auf Warn-Ebene protokollieren | Immer erlaubt |
| `log_error(msg)` | Auf Error-Ebene protokollieren | Immer erlaubt |

### Berechtigungsmanifest

Jedes Plugin deklariert erforderliche Berechtigungen in seinem Manifest:

```toml
[permissions]
net.http = ["api.example.com"]
fs.read = ["/data/*"]
agent.memory.read = true
```

### Verwandte Seiten

- [Plugin-Architektur](/de/prx/plugins/#architecture)
- [PDK-Referenz](#pdk)
- [Sicherheits-Sandbox](/de/prx/security/#sandbox)

---

## Plugin-Beispiele {#examples}

Diese Seite bietet Beispiel-Plugins, um Ihnen den Einstieg in die PRX-Plugin-Entwicklung zu erleichtern.

### Beispiel 1: Einfaches Werkzeug-Plugin

Ein Werkzeug-Plugin, das Text in Grossbuchstaben umwandelt:

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "uppercase",
    description = "Convert text to uppercase"
)]
fn uppercase(text: String) -> Result<String, PluginError> {
    Ok(text.to_uppercase())
}
```

### Beispiel 2: HTTP-API-Werkzeug

Ein Werkzeug-Plugin, das Daten von einer externen API abruft:

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "github_stars",
    description = "Get star count for a GitHub repository"
)]
fn github_stars(repo: String) -> Result<String, PluginError> {
    let url = format!("https://api.github.com/repos/{}", repo);
    let resp = http_get(&url)?;
    // Parse and return star count
    Ok(resp.body)
}
```

### Beispiel 3: Inhaltsfilter

Ein Filter-Plugin, das sensible Informationen schwärzt:

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "post")]
fn redact_emails(message: &str) -> Result<FilterAction, PluginError> {
    let redacted = message.replace(
        |c: char| c == '@',
        "[REDACTED]"
    );
    Ok(FilterAction::Replace(redacted))
}
```

### Beispiel 4: Plugin mit Konfiguration

Ein Plugin, das aus seiner Konfiguration liest:

```rust
use prx_pdk::prelude::*;

#[prx_tool(name = "greet")]
fn greet(name: String) -> Result<String, PluginError> {
    let greeting = config_get("greeting").unwrap_or("Hello".to_string());
    Ok(format!("{}, {}!", greeting, name))
}
```

Konfiguration in `config.toml`:

```toml
[[plugins.registry]]
name = "greet"
path = "greet.wasm"
enabled = true

[plugins.registry.config]
greeting = "Welcome"
```

### Verwandte Seiten

- [Entwicklerhandbuch](/de/prx/plugins/developer-guide)
- [PDK-Referenz](#pdk)
- [Host-Funktionen](#host-functions)
