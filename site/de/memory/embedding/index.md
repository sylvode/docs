---
title: Embedding-Engine
description: "Übersicht der Memory-Embedding-Engine, Provider-Abstraktion und wie semantische Vektoren das Speicher-Retrieval ermöglichen."
---
# Embedding-Engine

Die Embedding-Engine ist das Fundament der semantischen Retrieval-Fähigkeit von Memory. Sie konvertiert Text-Erinnerungen in hochdimensionale Vektoren, die Bedeutung erfassen und ähnlichkeitsbasierte Suche ermöglichen, die über Keyword-Matching hinausgeht.

## Funktionsweise

Wenn eine Erinnerung mit aktiviertem Embedding gespeichert wird, führt Memory folgendes aus:

1. Sendet den Erinnerungstext an den konfigurierten Embedding-Provider.
2. Empfängt eine Vektordarstellung (typischerweise 768--3072 Dimensionen).
3. Speichert den Vektor neben den Erinnerungsmetadaten.
4. Verwendet den Vektor für Kosinus-Ähnlichkeitssuche beim Recall.

```mermaid
graph LR
    TEXT["Erinnerungstext"] --> PROVIDER["Embedding-Provider<br/>Jina | OpenAI | Gemini"]
    PROVIDER --> VECTOR["Float-Vektor<br/>[0.012, -0.034, ...]"]
    VECTOR --> STORE["Vektorspeicher"]
    QUERY["Recall-Abfrage"] --> QPROVIDER["Selber Provider"]
    QPROVIDER --> QVECTOR["Abfragevektor"]
    QVECTOR --> SEARCH["Kosinus-Ähnlichkeit"]
    STORE --> SEARCH
    SEARCH --> RESULTS["Geordnete Ergebnisse"]
```

## Provider-Architektur

Das `prx-memory-embed`-Crate definiert ein Provider-Trait, das alle Embedding-Backends implementieren. Dieses Design ermöglicht den Wechsel zwischen Providern ohne Änderung des Anwendungscodes.

Unterstützte Provider:

| Provider | Umgebungsschlüssel | Beschreibung |
|----------|-------------------|-------------|
| OpenAI-kompatibel | `PRX_EMBED_PROVIDER=openai-compatible` | Jede OpenAI-kompatible API (OpenAI, Azure, lokale Server) |
| Jina | `PRX_EMBED_PROVIDER=jina` | Jina-AI-Embedding-Modelle |
| Gemini | `PRX_EMBED_PROVIDER=gemini` | Google-Gemini-Embedding-Modelle |

## Konfiguration

Provider und Zugangsdaten über Umgebungsvariablen setzen:

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_api_key
PRX_EMBED_MODEL=jina-embeddings-v3
PRX_EMBED_BASE_URL=https://api.jina.ai  # optional, für benutzerdefinierte Endpunkte
```

::: tip Provider-Fallback-Schlüssel
Wenn `PRX_EMBED_API_KEY` nicht gesetzt ist, greift das System auf provider-spezifische Schlüssel zurück:
- Jina: `JINA_API_KEY`
- Gemini: `GEMINI_API_KEY`
:::

## Wann Embeddings aktivieren

| Szenario | Embeddings benötigt? |
|----------|---------------------|
| Kleiner Speichersatz (<100 Einträge) | Optional -- lexikalische Suche kann ausreichen |
| Großer Speichersatz (1000+ Einträge) | Empfohlen -- Vektorähnlichkeit verbessert Recall erheblich |
| Abfragen in natürlicher Sprache | Empfohlen -- erfasst semantische Bedeutung |
| Exakte Tag/Scope-Filterung | Nicht erforderlich -- lexikalische Suche behandelt dies |
| Sprachübergreifender Recall | Empfohlen -- mehrsprachige Modelle funktionieren sprachübergreifend |

## Leistungsmerkmale

- **Latenz:** 50--200ms pro Embedding-Aufruf je nach Provider und Modell.
- **Stapelmodus:** Mehrere Texte in einem einzigen API-Aufruf gruppieren, um Round Trips zu reduzieren.
- **Lokales Caching:** Vektoren werden lokal gespeichert und wiederverwendet; nur neue oder geänderte Erinnerungen erfordern Embedding-Aufrufe.
- **100k-Benchmark:** p95-Retrieval unter 123ms für Lexical+Importance+Recency-Recall bei 100.000 Einträgen (ohne Netzwerkaufrufe).

## Nächste Schritte

- [Unterstützte Modelle](#embedding-models) -- Detaillierter Modellvergleich
- [Stapelverarbeitung](#batch-processing) -- Effizientes Massen-Embedding
- [Reranking](#reranking) -- Zweistufiges Reranking für bessere Präzision

---

## Unterstützte Embedding-Modelle {#embedding-models}

Memory unterstützt drei Embedding-Provider-Familien. Jeder Provider verbindet sich über die einheitliche Adapter-Schnittstelle des `prx-memory-embed`-Crates.

### OpenAI-kompatibel

Jede API, die das OpenAI-Embedding-Endpunktformat (`/v1/embeddings`) folgt, kann verwendet werden. Dies umfasst OpenAI selbst, Azure OpenAI und lokale Inferenzserver.

```bash
PRX_EMBED_PROVIDER=openai-compatible
PRX_EMBED_API_KEY=your_openai_key
PRX_EMBED_MODEL=text-embedding-3-small
PRX_EMBED_BASE_URL=https://api.openai.com  # optional
```

| Modell | Dimensionen | Hinweise |
|--------|-------------|---------|
| `text-embedding-3-small` | 1536 | Gute Balance zwischen Qualität und Kosten |
| `text-embedding-3-large` | 3072 | Höchste Qualität, höhere Kosten |
| `text-embedding-ada-002` | 1536 | Legacy-Modell |

::: tip Lokale Inferenz
Für datenschutzsensitive Bereitstellungen `PRX_EMBED_BASE_URL` auf einen lokalen Inferenzserver zeigen lassen, der ein Open-Source-Embedding-Modell ausführt (z.B. via Ollama, vLLM oder text-embeddings-inference).
:::

### Jina AI

Jina bietet hochwertige mehrsprachige Embedding-Modelle, optimiert für Retrieval-Aufgaben.

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3
```

| Modell | Dimensionen | Hinweise |
|--------|-------------|---------|
| `jina-embeddings-v3` | 1024 | Neuestes mehrsprachiges Modell |
| `jina-embeddings-v2-base-en` | 768 | Englisch-optimiert |
| `jina-embeddings-v2-base-code` | 768 | Code-optimiert |

::: info Fallback-Schlüssel
Wenn `PRX_EMBED_API_KEY` nicht gesetzt ist, prüft das System `JINA_API_KEY` als Fallback.
:::

### Google Gemini

Gemini-Embedding-Modelle sind über die Google-AI-API verfügbar.

```bash
PRX_EMBED_PROVIDER=gemini
PRX_EMBED_API_KEY=your_gemini_key
PRX_EMBED_MODEL=text-embedding-004
```

| Modell | Dimensionen | Hinweise |
|--------|-------------|---------|
| `text-embedding-004` | 768 | Aktuell empfohlenes Modell |
| `embedding-001` | 768 | Legacy-Modell |

::: info Fallback-Schlüssel
Wenn `PRX_EMBED_API_KEY` nicht gesetzt ist, prüft das System `GEMINI_API_KEY` als Fallback.
:::

### Modell auswählen

| Priorität | Empfohlenes Modell | Provider |
|-----------|-------------------|---------|
| Beste Qualität | `text-embedding-3-large` | OpenAI-kompatibel |
| Beste für Code | `jina-embeddings-v2-base-code` | Jina |
| Mehrsprachig | `jina-embeddings-v3` | Jina |
| Datenschutz / lokal | Beliebiges lokales Modell via `openai-compatible` | Self-hosted |
| Kosteneffektiv | `text-embedding-3-small` | OpenAI-kompatibel |

### Modelle wechseln

Beim Wechsel von Embedding-Modellen werden vorhandene Vektoren mit dem Vektorraum des neuen Modells inkompatibel. Das `memory_reembed`-Tool verwenden, um alle gespeicherten Erinnerungen mit dem neuen Modell neu einzubetten:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

::: warning
Neu-Embedding erfordert API-Aufrufe für jeden gespeicherten Speichereintrag. Bei großen Datenbanken kann dies erhebliche Zeit in Anspruch nehmen und API-Kosten verursachen. Neu-Embedding in Zeiten geringer Nutzung planen.
:::

### Nächste Schritte

- [Stapelverarbeitung](#batch-processing) -- Effizientes Massen-Embedding
- [Reranking-Modelle](#reranking-models) -- Optionen für zweistufige Reranking-Modelle
- [Konfigurationsreferenz](/de/memory/configuration/) -- Alle Umgebungsvariablen

---

## Stapelverarbeitung {#batch-processing}

Bei der Arbeit mit großen Speichersätzen ist das einzelne Einbetten jeweils eines Textes ineffizient. Memory unterstützt Batch-Embedding, um API-Round-Trips zu reduzieren und den Durchsatz zu verbessern.

### Funktionsweise des Batch-Embeddings

Anstatt individuelle API-Aufrufe für jede Erinnerung zu machen, gruppiert die Stapelverarbeitung mehrere Texte in einer einzigen Anfrage. Die meisten Embedding-Provider unterstützen Stapelgrößen von 100--2048 Texten pro Aufruf.

```mermaid
graph LR
    subgraph Individual["Individuell (langsam)"]
        T1["Text 1"] --> API1["API-Aufruf 1"]
        T2["Text 2"] --> API2["API-Aufruf 2"]
        T3["Text 3"] --> API3["API-Aufruf 3"]
    end

    subgraph Batch["Stapel (schnell)"]
        B1["Text 1"] --> BATCH["Einzelner API-Aufruf"]
        B2["Text 2"] --> BATCH
        B3["Text 3"] --> BATCH
    end
```

### Anwendungsfälle

#### Erstimport

Beim Import eines großen Satzes vorhandenen Wissens `memory_import` verwenden, um Erinnerungen zu laden und Batch-Embedding auszulösen:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_import",
    "arguments": {
      "data": "... exported memory JSON ..."
    }
  }
}
```

#### Neu-Embedding nach Modellwechsel

Beim Wechsel zu einem neuen Embedding-Modell verarbeitet das `memory_reembed`-Tool alle gespeicherten Erinnerungen in Stapeln:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

#### Speicherkomprimierung

Das `memory_compact`-Tool optimiert den Speicher und kann Neu-Embedding für Einträge mit veralteten oder fehlenden Vektoren auslösen:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_compact",
    "arguments": {}
  }
}
```

### Leistungstipps

| Tipp | Beschreibung |
|------|-------------|
| Stapelfreundliche Provider verwenden | Jina und OpenAI-kompatible Endpunkte unterstützen große Stapelgrößen |
| Bei geringer Nutzung planen | Stapeloperationen konkurrieren mit dem gleichen API-Kontingent wie Echtzeit-Abfragen |
| Via Metriken überwachen | Den `/metrics`-Endpunkt verwenden, um Embedding-Aufrufanzahlen und Latenzen zu verfolgen |
| Effiziente Modelle wählen | Kleinere Modelle (768 Dimensionen) betten schneller ein als größere (3072 Dimensionen) |

### Ratenlimitierung

Die meisten Embedding-Provider erzwingen Ratenlimits. Memory behandelt Ratenlimit-Antworten (HTTP 429) mit automatischem Backoff. Bei anhaltender Ratenlimitierung:

- Die Stapelgröße reduzieren, indem weniger Erinnerungen auf einmal verarbeitet werden.
- Einen Provider mit höheren Ratenlimits verwenden.
- Stapeloperationen über einen längeren Zeitraum verteilen.

::: tip
Für groß angelegte Neu-Embedding-Operationen einen lokalen Inferenzserver in Betracht ziehen, um Ratenlimits vollständig zu vermeiden. `PRX_EMBED_PROVIDER=openai-compatible` setzen und `PRX_EMBED_BASE_URL` auf den lokalen Server zeigen lassen.
:::

### Nächste Schritte

- [Unterstützte Modelle](#embedding-models) -- Das richtige Embedding-Modell wählen
- [Speicher-Backends](/de/memory/storage/) -- Wo Vektoren gespeichert werden
- [Konfigurationsreferenz](/de/memory/configuration/) -- Alle Umgebungsvariablen

---

## Reranking-Engine {#reranking}

Reranking ist ein optionaler zweistufiger Retrieval-Schritt, der Kandidatenergebnisse mit einem dedizierten Cross-Encoder-Modell neu ordnet. Während Embedding-basiertes Retrieval schnell ist, arbeitet es mit vorberechneten Vektoren, die möglicherweise keine feinkörnige Relevanz erfassen. Reranking wendet ein leistungsfähigeres Modell auf einen kleineren Kandidatensatz an und verbessert die Präzision erheblich.

### Funktionsweise

1. **Erste Stufe (Retrieval):** Vektorähnlichkeitssuche gibt einen breiten Satz von Kandidaten zurück (z.B. Top 50).
2. **Zweite Stufe (Reranking):** Ein Cross-Encoder-Modell bewertet jeden Kandidaten gegen die Abfrage und erzeugt ein verfeinerte Ranking.
3. **Endergebnis:** Die Top-k neu geordneten Ergebnisse werden an den Aufrufer zurückgegeben.

```mermaid
graph LR
    QUERY["Recall-Abfrage"] --> EMBED["Embedding-Suche<br/>Top-50-Kandidaten"]
    EMBED --> RERANK["Reranker<br/>Cross-Encoder-Bewertung"]
    RERANK --> RESULTS["Neu geordnete Top-K"]
```

### Warum Reranking wichtig ist

| Metrik | Ohne Reranking | Mit Reranking |
|--------|----------------|--------------|
| Recall-Abdeckung | Hoch (breites Retrieval) | Gleich (unverändert) |
| Präzision bei Top-5 | Moderat | Erheblich verbessert |
| Latenz | Niedriger (~50ms) | Höher (~150ms zusätzlich) |
| API-Kosten | Nur Embedding | Embedding + Reranking |

Reranking ist am wertvollsten wenn:

- Die Speicherdatenbank groß ist (1000+ Einträge).
- Abfragen mehrdeutig oder in natürlicher Sprache sind.
- Präzision am Anfang der Ergebnisliste wichtiger als Latenz ist.

### Unterstützte Provider

| Provider | Konfigurationswert | Beschreibung |
|----------|-------------------|-------------|
| Jina | `PRX_RERANK_PROVIDER=jina` | Jina-AI-Reranker-Modelle |
| Cohere | `PRX_RERANK_PROVIDER=cohere` | Cohere-Rerank-API |
| Pinecone | `PRX_RERANK_PROVIDER=pinecone` | Pinecone-Rerank-Dienst |
| Pinecone-kompatibel | `PRX_RERANK_PROVIDER=pinecone-compatible` | Benutzerdefinierte Pinecone-kompatible Endpunkte |
| Keiner | `PRX_RERANK_PROVIDER=none` | Reranking deaktivieren |

### Konfiguration

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

::: tip Provider-Fallback-Schlüssel
Wenn `PRX_RERANK_API_KEY` nicht gesetzt ist, greift das System auf provider-spezifische Schlüssel zurück:
- Jina: `JINA_API_KEY`
- Cohere: `COHERE_API_KEY`
- Pinecone: `PINECONE_API_KEY`
:::

### Reranking deaktivieren

Um ohne Reranking zu betreiben, entweder die Variable `PRX_RERANK_PROVIDER` weglassen oder explizit setzen:

```bash
PRX_RERANK_PROVIDER=none
```

Recall funktioniert weiterhin mit lexikalischem Matching und Vektorähnlichkeit ohne die Reranking-Stufe.

### Nächste Schritte

- [Reranking-Modelle](#reranking-models) -- Detaillierter Modellvergleich
- [Embedding-Engine](/de/memory/embedding/) -- Erste-Stufe-Retrieval
- [Konfigurationsreferenz](/de/memory/configuration/) -- Alle Umgebungsvariablen

---

## Reranking-Modelle {#reranking-models}

Memory unterstützt mehrere Reranking-Provider durch das `prx-memory-rerank`-Crate. Jeder Provider implementiert dasselbe Adapter-Trait, was nahtloses Wechseln ermöglicht.

### Jina AI

Jina bietet Cross-Encoder-Reranking-Modelle mit mehrsprachiger Unterstützung.

```bash
PRX_RERANK_PROVIDER=jina
PRX_RERANK_API_KEY=your_jina_key
PRX_RERANK_MODEL=jina-reranker-v2-base-multilingual
```

| Modell | Hinweise |
|--------|---------|
| `jina-reranker-v2-base-multilingual` | Mehrsprachiger Cross-Encoder |
| `jina-reranker-v1-base-en` | Englisch-optimiert |

::: info
Jina-Reranking kann denselben API-Schlüssel wie Jina-Embedding verwenden. `JINA_API_KEY` einmal setzen, um beides abzudecken.
:::

### Cohere

Cohere bietet hochwertiges Reranking durch ihre Rerank-API.

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

| Modell | Hinweise |
|--------|---------|
| `rerank-v3.5` | Neuestes Modell, beste Qualität |
| `rerank-english-v3.0` | Englisch-optimiert |
| `rerank-multilingual-v3.0` | Mehrsprachige Unterstützung |

### Pinecone

Pinecone bietet Reranking als Teil ihrer Inferenz-API an.

```bash
PRX_RERANK_PROVIDER=pinecone
PRX_RERANK_API_KEY=your_pinecone_key
PRX_RERANK_MODEL=bge-reranker-v2-m3
```

Für benutzerdefinierte Pinecone-kompatible Endpunkte:

```bash
PRX_RERANK_PROVIDER=pinecone-compatible
PRX_RERANK_API_KEY=your_key
PRX_RERANK_ENDPOINT=https://your-endpoint.example.com
PRX_RERANK_API_VERSION=2025-01
```

### Reranker auswählen

| Priorität | Empfohlener Provider | Modell |
|-----------|---------------------|--------|
| Beste Qualität | Cohere | `rerank-v3.5` |
| Mehrsprachig | Jina | `jina-reranker-v2-base-multilingual` |
| Integriert mit Pinecone | Pinecone | `bge-reranker-v2-m3` |
| Kein Reranking benötigt | -- | `PRX_RERANK_PROVIDER=none` |

### Embedding und Reranking kombinieren

Eine häufige hochwertige Konfiguration kombiniert Jina-Embeddings mit Cohere-Reranking:

```bash
# Embedding
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3

# Reranking
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

Dieses Setup nutzt Jinas schnelle mehrsprachige Embeddings für breites Retrieval und Coheres hochpräzisen Reranker für die finale Ordnung.

### Nächste Schritte

- [Embedding-Modelle](#embedding-models) -- Erste-Stufe-Embedding-Modell-Optionen
- [Konfigurationsreferenz](/de/memory/configuration/) -- Alle Umgebungsvariablen
