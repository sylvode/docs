---
title: MCP-Integration
description: "Memory MCP-Protokoll-Integration, unterstützte Tools, Ressourcen, Vorlagen und Transportmodi."
---
# MCP-Integration

Memory ist als nativer MCP (Model Context Protocol)-Server aufgebaut. Es stellt Speicheroperationen als MCP-Tools, Governance-Skills als MCP-Ressourcen und Nutzlastvorlagen für standardisierte Speicherinteraktionen bereit.

## Transportmodi

### stdio

Der stdio-Transport kommuniziert über Standard-Ein-/Ausgabe und ist ideal für die direkte Integration mit MCP-Clients wie Claude Code, Codex und OpenClaw.

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

### HTTP

Der HTTP-Transport bietet einen netzwerkzugänglichen Server mit zusätzlichen Betriebsendpunkten.

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

Nur HTTP-Endpunkte:

| Endpunkt | Beschreibung |
|----------|-------------|
| `GET /health` | Integritätsprüfung |
| `GET /metrics` | Prometheus-Metriken |
| `GET /metrics/summary` | JSON-Metriken-Zusammenfassung |
| `POST /mcp/session/renew` | Streaming-Sitzung erneuern |

## MCP-Client-Konfiguration

Memory zur Konfigurationsdatei des MCP-Clients hinzufügen:

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/data/memory-db.json"
      }
    }
  }
}
```

::: tip
Absolute Pfade sowohl für `command` als auch für `PRX_MEMORY_DB` verwenden, um Pfadauflösungsprobleme zu vermeiden.
:::

## MCP-Tools

Memory stellt die folgenden Tools über die MCP-`tools/call`-Schnittstelle bereit:

### Kern-Speicheroperationen

| Tool | Beschreibung |
|------|-------------|
| `memory_store` | Einen neuen Speichereintrag mit Text, Scope, Tags und Metadaten speichern |
| `memory_recall` | Erinnerungen passend zu einer Abfrage mit lexikalischer, Vektor- und neu geordneter Suche abrufen |
| `memory_update` | Einen vorhandenen Speichereintrag aktualisieren |
| `memory_forget` | Einen Speichereintrag nach ID löschen |

### Massenoperationen

| Tool | Beschreibung |
|------|-------------|
| `memory_export` | Alle Erinnerungen in ein portables JSON-Format exportieren |
| `memory_import` | Erinnerungen aus einem Export importieren |
| `memory_migrate` | Zwischen Speicher-Backends migrieren |
| `memory_reembed` | Alle Erinnerungen mit dem aktuellen Embedding-Modell neu einbetten |
| `memory_compact` | Speicher komprimieren und optimieren |

### Evolution

| Tool | Beschreibung |
|------|-------------|
| `memory_evolve` | Speicher mit Train/Holdout-Akzeptanz und Constraint-Gating entwickeln |

### Skill-Entdeckung

| Tool | Beschreibung |
|------|-------------|
| `memory_skill_manifest` | Das Skill-Manifest für Governance-Skills zurückgeben |

## MCP-Ressourcen

Memory stellt Governance-Skill-Pakete als MCP-Ressourcen bereit:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/list", "params": {}}
```

Eine spezifische Ressource lesen:

```json
{"jsonrpc": "2.0", "id": 2, "method": "resources/read", "params": {"uri": "prx://skills/governance"}}
```

## Ressourcenvorlagen

Nutzlastvorlagen helfen Clients, standardisierte Speicheroperationen zu erstellen:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/templates/list", "params": {}}
```

Eine Vorlage verwenden, um eine Store-Nutzlast zu generieren:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "resources/read",
  "params": {
    "uri": "prx://templates/memory-store?text=Pitfall:+always+handle+errors&scope=global"
  }
}
```

## Streaming-Sitzungen

Der HTTP-Transport unterstützt Server-Sent Events (SSE) für Streaming-Antworten. Sitzungen haben eine konfigurierbare TTL:

```bash
PRX_MEMORY_STREAM_SESSION_TTL_MS=300000  # 5 Minuten
```

Eine Sitzung vor Ablauf erneuern:

```bash
curl -X POST "http://127.0.0.1:8787/mcp/session/renew?session=SESSION_ID"
```

## Standardisierungsprofile

Memory unterstützt zwei Standardisierungsprofile, die steuern, wie Speichereinträge getaggt und validiert werden:

| Profil | Beschreibung |
|--------|-------------|
| `zero-config` | Minimale Einschränkungen, akzeptiert beliebige Tags und Scopes (Standard) |
| `governed` | Strenge Tag-Normalisierung, Verhältnisbeschränkungen und Qualitätseinschränkungen |

```bash
PRX_MEMORY_STANDARD_PROFILE=governed
PRX_MEMORY_DEFAULT_PROJECT_TAG=my-project
PRX_MEMORY_DEFAULT_TOOL_TAG=mcp
PRX_MEMORY_DEFAULT_DOMAIN_TAG=backend
```

## Nächste Schritte

- [Schnellstart](/de/memory/getting-started/installation#quickstart) -- Erste Store- und Recall-Operationen
- [Konfigurationsreferenz](/de/memory/configuration/) -- Alle Umgebungsvariablen
- [Fehlerbehebung](/de/memory/troubleshooting/) -- Häufige MCP-Probleme

---

## Rust-API-Referenz {#api}

Memory ist als Rust-Workspace mit sieben Crates organisiert. Jedes Crate bietet eine fokussierte API, die unabhängig oder zusammengesetzt verwendet werden kann.

### Crate-Übersicht

#### prx-memory-core

Kern-Domänenprimitive für Bewertung, Evolution und Speichereintragsdarstellung.

```toml
[dependencies]
prx-memory-core = "0.1"
```

Schlüsseltypen:
- Speichereintrag-Structs mit Text, Scope, Tags, Wichtigkeit und Metadaten.
- Bewertungsprimitive für Relevanzeinstufung.
- Evolutionstypen für Train/Holdout-Akzeptanztests.

#### prx-memory-embed

Embedding-Provider-Abstraktion und Adapter.

```toml
[dependencies]
prx-memory-embed = "0.1"
```

Bietet ein async Trait, das alle Embedding-Provider implementieren:

```rust
// Konzeptionelle API (vereinfacht)
#[async_trait]
pub trait EmbedProvider: Send + Sync {
    async fn embed(&self, texts: &[&str]) -> Result<Vec<Vec<f32>>, EmbedError>;
}
```

Eingebaute Implementierungen:
- `OpenAiCompatibleProvider` -- Jede OpenAI-kompatible Embedding-API
- `JinaProvider` -- Jina-AI-Embeddings
- `GeminiProvider` -- Google-Gemini-Embeddings

#### prx-memory-rerank

Rerank-Provider-Abstraktion und Adapter.

```toml
[dependencies]
prx-memory-rerank = "0.1"
```

Bietet ein async Trait für Reranking:

```rust
// Konzeptionelle API (vereinfacht)
#[async_trait]
pub trait RerankProvider: Send + Sync {
    async fn rerank(
        &self,
        query: &str,
        documents: &[&str],
    ) -> Result<Vec<RerankResult>, RerankError>;
}
```

Eingebaute Implementierungen:
- `JinaReranker`
- `CohereReranker`
- `PineconeReranker`

#### prx-memory-ai

Einheitliche Provider-Abstraktion, die Embedding und Reranking zusammensetzt.

```toml
[dependencies]
prx-memory-ai = "0.1"
```

Dieses Crate bietet einen einzelnen Einstiegspunkt für die Konfiguration beider Embedding- und Reranking-Provider aus Umgebungsvariablen.

#### prx-memory-skill

Eingebaute Governance-Skill-Nutzlasten für MCP-Ressourcenverteilung.

```toml
[dependencies]
prx-memory-skill = "0.1"
```

Bietet statische Skill-Definitionen und Nutzlastvorlagen, die über das MCP-Ressourcenprotokoll auffindbar sind.

#### prx-memory-storage

Lokale persistente Speicher-Engine.

```toml
[dependencies]
prx-memory-storage = "0.1"

# Mit LanceDB-Unterstützung
[dependencies]
prx-memory-storage = { version = "0.1", features = ["lancedb-backend"] }
```

Bietet Speicher-Trait-Implementierungen für:
- JSON-dateibasiertem Speicher
- SQLite mit Vektorspalten
- LanceDB (optional, hinter Feature-Flag)

#### prx-memory-mcp

MCP-Server-Oberfläche, die alle anderen Crates zu einem ausführbaren Daemon kombiniert.

```toml
[dependencies]
prx-memory-mcp = "0.1"
```

Dieses Crate wird typischerweise nicht als Bibliotheksabhängigkeit verwendet -- es stellt das `prx-memoryd`-Binary bereit.

### Fehlerbehandlung

Alle Crates verwenden `thiserror` für typisierte Fehler-Enums. Fehler propagieren mit dem `?`-Operator und werden nie in Panics in Produktionscode umgewandelt.

```rust
// Beispiel-Fehlermuster
use thiserror::Error;

#[derive(Error, Debug)]
pub enum EmbedError {
    #[error("API request failed: {0}")]
    Request(#[from] reqwest::Error),
    #[error("API key not configured")]
    MissingApiKey,
    #[error("Unexpected response: {0}")]
    Response(String),
}
```

### Nebenläufigkeit

- Synchrone Mutexes verwenden `parking_lot::Mutex` (kein Vergiften).
- Asynchrone Mutexes verwenden `tokio::sync::Mutex`.
- `std::sync::Mutex` ist in Produktionscode verboten.
- Gemeinsame unveränderliche Daten verwenden `Arc<str>` oder `Arc<T>`.

### Abhängigkeiten

Alle Netzwerkanfragen verwenden `reqwest` mit `rustls-tls` (keine OpenSSL-Abhängigkeit). Serialisierung verwendet `serde` und `serde_json`.

### Nächste Schritte

- [Embedding-Modelle](/de/memory/embedding/#embedding-models) -- Provider-spezifische Konfiguration
- [Speicher-Backends](/de/memory/storage/) -- Speicher-Trait-Implementierungen
- [Konfigurationsreferenz](/de/memory/configuration/) -- Umgebungsvariablen-Referenz
