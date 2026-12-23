---
title: Speicher-Backends
description: "Übersicht der Memory-Speicher-Backends, einschließlich JSON-dateibasiertem Speicher, SQLite mit Vektorerweiterungen und optionalem LanceDB."
---
# Speicher-Backends

Memory unterstützt mehrere Speicher-Backends zur Persistierung von Erinnerungen und ihren Vektorembeddings. Das `prx-memory-storage`-Crate bietet eine einheitliche Schnittstelle, die alle Backends implementieren.

## Verfügbare Backends

| Backend | Konfigurationswert | Vektorunterstützung | Persistenz | Geeignet für |
|---------|-------------------|--------------------|-----------|----|
| JSON | `json` | In Einträgen eingebettet | Dateibasiert | Entwicklung, kleine Datensätze |
| SQLite | `sqlite` | Eingebaute Vektorspalten | Dateibasiert | Produktion, mittlere Datensätze |
| LanceDB | `lancedb` | Nativer Vektorindex | Verzeichnisbasiert | Große Datensätze, schnelle ANN-Suche |

::: tip Standard-Backend
Das Standard-Backend ist JSON (`PRX_MEMORY_BACKEND=json`), das keine zusätzliche Einrichtung erfordert. Für Produktionsbereitstellungen wird SQLite empfohlen.
:::

## JSON-Backend

Das einfachste Backend speichert alle Erinnerungen in einer einzigen JSON-Datei. Es ist ideal für Entwicklung, Tests und kleine Speichersätze (unter 10.000 Einträge).

```bash
PRX_MEMORY_BACKEND=json
PRX_MEMORY_DB=./data/memory-db.json
```

**Vorteile:**
- Null Einrichtung -- einfach einen Dateipfad angeben.
- Menschenlesbar -- mit jedem Texteditor inspizieren und bearbeiten.
- Portabel -- die Datei kopieren, um die gesamte Speicherdatenbank zu verschieben.

**Einschränkungen:**
- Die gesamte Datei wird beim Start in den Arbeitsspeicher geladen.
- Schreiboperationen schreiben die vollständige Datei neu.
- Keine indizierte Vektorsuche -- Brute-Force-Scan für Ähnlichkeit.

## SQLite-Backend

SQLite bietet ACID-Transaktionen, indizierte Abfragen und eingebaute Vektorspaltenunterstützung für effiziente Ähnlichkeitssuche.

```bash
PRX_MEMORY_BACKEND=sqlite
PRX_MEMORY_DB=./data/memory.db
```

Siehe [SQLite-Speicher](#sqlite) für detaillierte Konfiguration.

## LanceDB-Backend (Optional)

LanceDB bietet native Approximate-Nearest-Neighbor (ANN)-Vektorsuche mit spaltenbasiertem Speicher. Mit dem `lancedb-backend`-Feature-Flag aktivieren:

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

```bash
PRX_MEMORY_BACKEND=lancedb
PRX_MEMORY_DB=./data/lancedb
```

::: warning Feature-Flag erforderlich
LanceDB-Unterstützung ist nicht im Standard-Build enthalten. Das `lancedb-backend`-Feature-Flag muss zur Kompilierzeit aktiviert werden.
:::

## Backend auswählen

| Szenario | Empfohlenes Backend |
|----------|-------------------|
| Lokale Entwicklung | JSON |
| Produktion mit <100k Einträgen | SQLite |
| Produktion mit >100k Einträgen | LanceDB |
| Menschenlesbaren Speicher benötigt | JSON |
| ACID-Transaktionen benötigt | SQLite |
| Schnelle ANN-Vektorsuche benötigt | LanceDB |

## Speicheroperationen

Memory bietet Tools für die Speicherwartung:

| Tool | Beschreibung |
|------|-------------|
| `memory_export` | Alle Erinnerungen in ein portables Format exportieren |
| `memory_import` | Erinnerungen aus einem Export importieren |
| `memory_migrate` | Zwischen Speicher-Backends migrieren |
| `memory_compact` | Speicher optimieren und Platz zurückgewinnen |
| `memory_reembed` | Alle Erinnerungen mit einem neuen Modell neu einbetten |

## Nächste Schritte

- [SQLite-Speicher](#sqlite) -- SQLite-Konfiguration und Feinabstimmung
- [Vektorsuche](#vector-search) -- Wie Vektorähnlichkeitssuche funktioniert
- [Konfigurationsreferenz](/de/memory/configuration/) -- Alle Umgebungsvariablen

---

## SQLite-Speicher {#sqlite}

Das SQLite-Backend bietet eine robuste, dateibasierte Speicher-Engine mit ACID-Transaktionen, indizierten Abfragen und eingebauter Vektorspaltenunterstützung für effiziente Ähnlichkeitssuche. Es ist das empfohlene Backend für Produktionsbereitstellungen mit bis zu 100.000 Erinnerungen.

### Konfiguration

```bash
PRX_MEMORY_BACKEND=sqlite
PRX_MEMORY_DB=./data/memory.db
```

Die Datenbankdatei wird beim ersten Start automatisch erstellt. Alle Tabellen, Indizes und Vektorspalten werden von Memory initialisiert.

### Schema-Übersicht

Das SQLite-Backend speichert Erinnerungen in einem strukturierten Schema:

| Spalte | Typ | Beschreibung |
|--------|-----|-------------|
| `id` | TEXT | Eindeutiger Erinnerungsbezeichner |
| `text` | TEXT | Erinnerungsinhalt |
| `scope` | TEXT | Erinnerungs-Scope (global, Projekt usw.) |
| `tags` | TEXT | JSON-Array von Tags |
| `importance` | REAL | Wichtigkeitsbewertung (0,0--1,0) |
| `created_at` | TEXT | ISO-8601-Zeitstempel |
| `updated_at` | TEXT | ISO-8601-Zeitstempel |
| `embedding` | BLOB | Vektorembedding (wenn aktiviert) |
| `metadata` | TEXT | Zusätzliche JSON-Metadaten |

### Vektorspeicher

Wenn Embedding aktiviert ist, werden Vektordaten als BLOB-Spalten in derselben Tabelle wie der Speichereintrag gespeichert. Diese Ko-Lokation vereinfacht Abfragen und vermeidet Join-Overhead.

Vektorähnlichkeitssuche verwendet Brute-Force-Kosinus-Ähnlichkeitsberechnung über die gespeicherten Vektoren. Bei Datensätzen unter 100.000 Einträgen bietet dies Sub-Sekunden-Abfragezeiten (p95 unter 123ms basierend auf Benchmarks).

### Wartung

#### Komprimierung

Im Laufe der Zeit können Löschungen und Aktualisierungen fragmentierten Speicher hinterlassen. `memory_compact` verwenden, um Platz zurückzugewinnen:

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

#### Backup

Die SQLite-Datenbankdatei kann durch einfaches Kopieren gesichert werden, während der Server gestoppt ist:

```bash
cp ./data/memory.db ./data/memory.db.backup
```

::: warning
Die Datenbankdatei nicht kopieren, während der Server läuft. SQLite verwendet Write-Ahead-Logging (WAL) und eine Dateikopie während des Schreibens kann ein beschädigtes Backup erzeugen. Zuerst den Server stoppen oder das `memory_export`-Tool für einen sicheren Export verwenden.
:::

#### Migration von JSON

Um vom JSON-Backend zu SQLite zu migrieren:

1. Erinnerungen mit `memory_export` exportieren.
2. Die Backend-Konfiguration auf SQLite ändern.
3. Die exportierten Daten mit `memory_import` importieren.

Oder das `memory_migrate`-Tool für eine direkte Migration verwenden.

### Nächste Schritte

- [Vektorsuche](#vector-search) -- Wie Ähnlichkeitssuche intern funktioniert
- [Speicher-Übersicht](/de/memory/storage/) -- Alle Backends vergleichen
- [Konfigurationsreferenz](/de/memory/configuration/) -- Alle Umgebungsvariablen

---

## Vektorsuche {#vector-search}

Vektorsuche ist der Kernmechanismus, der semantisches Speicher-Retrieval in Memory ermöglicht. Anstatt Schlüsselwörter abzugleichen, vergleicht die Vektorsuche die mathematische Ähnlichkeit zwischen Abfrage- und Speicher-Embeddings, um konzeptuell verwandte Ergebnisse zu finden.

### Funktionsweise

1. **Abfrage-Embedding:** Die Recall-Abfrage wird an den konfigurierten Embedding-Provider gesendet und erzeugt einen Vektor.
2. **Ähnlichkeitsberechnung:** Der Abfragevektor wird mit allen gespeicherten Speichervektoren unter Verwendung von Kosinus-Ähnlichkeit verglichen.
3. **Bewertung:** Jede Erinnerung erhält einen Ähnlichkeitsscore zwischen -1,0 und 1,0 (höher ist ähnlicher).
4. **Ranking:** Ergebnisse werden nach Score sortiert und mit anderen Signalen kombiniert (lexikalisches Matching, Wichtigkeit, Aktualität).

```mermaid
graph TB
    QUERY["Recall-Abfrage<br/>'SQL injection prevention'"]
    QEMBED["Abfrage-Embedding<br/>[0.12, -0.03, 0.87, ...]"]

    subgraph Storage["Gespeicherte Speichervektoren"]
        M1["Erinnerung 1<br/>[0.11, -0.02, 0.85, ...]<br/>Ähnlichkeit: 0,97"]
        M2["Erinnerung 2<br/>[0.45, 0.12, -0.33, ...]<br/>Ähnlichkeit: 0,23"]
        M3["Erinnerung 3<br/>[0.09, -0.05, 0.82, ...]<br/>Ähnlichkeit: 0,94"]
    end

    RESULTS["Geordnete Ergebnisse<br/>1. Erinnerung 1 (0,97)<br/>2. Erinnerung 3 (0,94)<br/>3. Erinnerung 2 (0,23)"]

    QUERY --> QEMBED
    QEMBED --> M1
    QEMBED --> M2
    QEMBED --> M3
    M1 --> RESULTS
    M2 --> RESULTS
    M3 --> RESULTS
```

### Kosinus-Ähnlichkeit

Memory verwendet Kosinus-Ähnlichkeit als Distanzmetrik. Kosinus-Ähnlichkeit misst den Winkel zwischen zwei Vektoren, unabhängig von der Magnitude:

```
similarity(A, B) = (A . B) / (|A| * |B|)
```

| Score | Bedeutung |
|-------|-----------|
| 0,95--1,0 | Fast identische Bedeutung |
| 0,80--0,95 | Stark verwandt |
| 0,60--0,80 | Etwas verwandt |
| < 0,60 | Wahrscheinlich nicht verwandt |

### Kombiniertes Ranking

Vektorähnlichkeit ist ein Signal in Memorys Multi-Signal-Ranking. Der finale Score kombiniert:

| Signal | Gewichtung | Beschreibung |
|--------|-----------|-------------|
| Vektorähnlichkeit | Hoch | Semantische Relevanz aus Embedding-Vergleich |
| Lexikalisches Matching | Mittel | Keyword-Überlappung zwischen Abfrage und Erinnerungstext |
| Wichtigkeitsscore | Mittel | Benutzer-zugewiesene oder systemberechnete Wichtigkeit |
| Aktualität | Niedrig | Neuere Erinnerungen erhalten einen kleinen Bonus |

Die genaue Gewichtung hängt von der Recall-Konfiguration und davon ab, ob Embeddings und Reranking aktiviert sind.

### Leistung

Der 100k-Eintrags-Benchmark zeigt:

| Metrik | Wert |
|--------|------|
| Datensatzgröße | 100.000 Einträge |
| p95-Latenz | 122,683ms |
| Schwellenwert | < 300ms |
| Methode | Lexikalisch + Wichtigkeit + Aktualität (ohne Netzwerkaufrufe) |

::: info
Dieser Benchmark misst nur den Retrieval-Ranking-Pfad, ohne Netzwerk-Embedding- oder Rerank-Aufrufe. Die End-to-End-Latenz hängt von den Provider-Antwortzeiten ab.
:::

### Skalierungsüberlegungen

| Datensatzgröße | Empfohlener Ansatz |
|---------------|-------------------|
| < 10.000 | Brute-Force-Kosinus-Ähnlichkeit (JSON- oder SQLite-Backend) |
| 10.000--100.000 | SQLite mit In-Memory-Vektorscan |
| > 100.000 | LanceDB mit ANN-Indizierung |

Für Datensätze über 100.000 Einträge das LanceDB-Backend für Approximate-Nearest-Neighbor (ANN)-Suche aktivieren, das sub-lineare Abfragezeit bietet.

### Nächste Schritte

- [Embedding-Engine](/de/memory/embedding/) -- Wie Vektoren generiert werden
- [Reranking](/de/memory/embedding/#reranking) -- Zweistufige Präzisionsverbesserung
- [Speicher-Backends](/de/memory/storage/) -- Das richtige Speicher-Backend wählen
