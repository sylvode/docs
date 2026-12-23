---
title: Installation
description: "Memory aus dem Quellcode mit Cargo installieren oder den Daemon-Binary für stdio- und HTTP-Transporte erstellen."
---
# Installation

Memory wird als Rust-Workspace verteilt. Das primäre Artefakt ist das `prx-memoryd`-Daemon-Binary aus dem `prx-memory-mcp`-Crate.

::: tip Empfohlen
Das Erstellen aus dem Quellcode bietet die neuesten Funktionen und ermöglicht das Aktivieren optionaler Backends wie LanceDB.
:::

## Voraussetzungen

| Anforderung | Minimum | Hinweise |
|-------------|---------|---------|
| Rust | Stable Toolchain | Installieren via [rustup](https://rustup.rs/) |
| Betriebssystem | Linux, macOS, Windows (WSL2) | Jede von Rust unterstützte Plattform |
| Git | 2.30+ | Zum Klonen des Repositories |
| Festplattenspeicher | 100 MB | Binary + Abhängigkeiten |
| RAM | 256 MB | Mehr empfohlen für große Speicherdatenbanken |

## Methode 1: Aus dem Quellcode erstellen (Empfohlen)

Repository klonen und im Release-Modus erstellen:

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build --release -p prx-memory-mcp --bin prx-memoryd
```

Das Binary befindet sich unter `target/release/prx-memoryd`. In den PATH kopieren:

```bash
sudo cp target/release/prx-memoryd /usr/local/bin/prx-memoryd
```

### Build-Optionen

| Feature-Flag | Standard | Beschreibung |
|-------------|---------|-------------|
| `lancedb-backend` | deaktiviert | LanceDB-Vektorspeicher-Backend |

Mit LanceDB-Unterstützung erstellen:

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

::: warning Build-Abhängigkeiten
Auf Debian/Ubuntu möglicherweise erforderlich:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
Auf macOS sind die Xcode Command Line Tools erforderlich:
```bash
xcode-select --install
```
:::

## Methode 2: Cargo Install

Wenn Rust installiert ist, direkt installieren:

```bash
cargo install --git https://github.com/sylvode/memory.git prx-memory-mcp --bin prx-memoryd
```

Dies kompiliert aus dem Quellcode und platziert das `prx-memoryd`-Binary in `~/.cargo/bin/`.

## Methode 3: Als Bibliothek verwenden

Um Memory-Crates als Abhängigkeiten im eigenen Rust-Projekt zu verwenden, in `Cargo.toml` hinzufügen:

```toml
[dependencies]
prx-memory-core = "0.1"
prx-memory-embed = "0.1"
prx-memory-rerank = "0.1"
prx-memory-storage = "0.1"
```

## Installation verifizieren

Nach dem Erstellen überprüfen, ob das Binary läuft:

```bash
prx-memoryd --help
```

Eine einfache stdio-Sitzung testen:

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

Eine HTTP-Sitzung testen:

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

Den Integritäts-Endpunkt überprüfen:

```bash
curl -sS http://127.0.0.1:8787/health
```

## Entwicklungs-Setup

Für Entwicklung und Tests den Standard-Rust-Workflow verwenden:

```bash
# Formatieren
cargo fmt --all

# Lint
cargo clippy --all-targets --all-features -- -D warnings

# Testen
cargo test --all-targets --all-features

# Prüfen (schnelles Feedback)
cargo check --all-targets --all-features
```

## Deinstallieren

```bash
# Binary entfernen
sudo rm /usr/local/bin/prx-memoryd
# Oder wenn über Cargo installiert
cargo uninstall prx-memory-mcp

# Datendateien entfernen
rm -rf ./data/memory-db.json
```

## Nächste Schritte

- [Schnellstart](#quickstart) -- Memory in 5 Minuten zum Laufen bringen
- [Konfiguration](/de/memory/configuration/) -- Alle Umgebungsvariablen und Profile
- [MCP-Integration](/de/memory/mcp/) -- Mit dem MCP-Client verbinden

---

## Schnellstart {#quickstart}

Dieser Leitfaden führt durch das Erstellen von Memory, das Ausführen des Daemons und die Durchführung erster Store- und Recall-Operationen.

### 1. Daemon erstellen

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build -p prx-memory-mcp --bin prx-memoryd
```

### 2. Server starten

#### Option A: stdio-Transport

Für direkte MCP-Client-Integration:

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

#### Option B: HTTP-Transport

Für Netzwerkzugriff mit Integritätsprüfungen und Metriken:

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

Überprüfen, ob der Server läuft:

```bash
curl -sS http://127.0.0.1:8787/health
```

### 3. MCP-Client konfigurieren

Memory zur MCP-Client-Konfiguration hinzufügen. Zum Beispiel in Claude Code oder Codex:

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/memory/target/release/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/memory/data/memory-db.json"
      }
    }
  }
}
```

::: tip
`/path/to/memory` durch den tatsächlichen Pfad ersetzen, wo das Repository geklont wurde.
:::

### 4. Erinnerung speichern

Einen `memory_store`-Tool-Aufruf über den MCP-Client oder direkt via JSON-RPC senden:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_store",
    "arguments": {
      "text": "Always use parameterized queries for SQL to prevent injection attacks",
      "scope": "global",
      "tags": ["security", "sql", "best-practice"]
    }
  }
}
```

### 5. Erinnerungen abrufen

Relevante Erinnerungen mit `memory_recall` abrufen:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "memory_recall",
    "arguments": {
      "query": "SQL security best practices",
      "scope": "global",
      "limit": 5
    }
  }
}
```

Das System gibt Erinnerungen zurück, geordnet nach Relevanz unter Verwendung einer Kombination aus lexikalischem Matching, Wichtigkeitsbewertung und Aktualität.

### 6. Semantische Suche aktivieren (Optional)

Für vektorbasiertes semantisches Recall einen Embedding-Provider konfigurieren:

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_jina_api_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

Mit aktivierten Embeddings verwenden Recall-Abfragen Vektorähnlichkeit zusätzlich zu lexikalischem Matching und verbessern die Retrieval-Qualität für Abfragen in natürlicher Sprache erheblich.

### 7. Reranking aktivieren (Optional)

Einen Reranker hinzufügen, um die Retrieval-Präzision weiter zu verbessern:

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_embed_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_RERANK_PROVIDER=cohere \
PRX_RERANK_API_KEY=your_cohere_key \
PRX_RERANK_MODEL=rerank-v3.5 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

### Verfügbare MCP-Tools

| Tool | Beschreibung |
|------|-------------|
| `memory_store` | Einen neuen Speichereintrag speichern |
| `memory_recall` | Erinnerungen nach Abfrage abrufen |
| `memory_update` | Einen vorhandenen Speichereintrag aktualisieren |
| `memory_forget` | Einen Speichereintrag löschen |
| `memory_export` | Alle Erinnerungen exportieren |
| `memory_import` | Erinnerungen aus einem Export importieren |
| `memory_migrate` | Speicherformat migrieren |
| `memory_reembed` | Erinnerungen mit neuem Modell neu einbetten |
| `memory_compact` | Speicher komprimieren und optimieren |
| `memory_evolve` | Speicher mit Holdout-Validierung entwickeln |
| `memory_skill_manifest` | Verfügbare Skills entdecken |

### Nächste Schritte

- [Embedding-Engine](/de/memory/embedding/) -- Embedding-Provider und Stapelverarbeitung erkunden
- [Reranking](/de/memory/embedding/#reranking) -- Zweistufiges Reranking konfigurieren
- [Speicher-Backends](/de/memory/storage/) -- Zwischen JSON- und SQLite-Speicher wählen
- [Konfigurationsreferenz](/de/memory/configuration/) -- Alle Umgebungsvariablen
