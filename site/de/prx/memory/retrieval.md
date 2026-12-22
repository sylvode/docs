---
title: Embeddings, Vektorsuche & RAG
---

# Embeddings, Vektorsuche & RAG

---

## Embeddings-Gedachtnis-Backend {#embeddings}

Das Embeddings-Backend speichert Erinnerungen als Vektor-Embeddings und ermoglicht semantische Ahnlichkeitssuche. Dies ist der leistungsstarkste Abrufmechanismus, der es Agenten ermoglicht, kontextuell relevante Erinnerungen zu finden, auch wenn exakte Schlusselworter nicht ubereinstimmen.

### Ubersicht

Das Embeddings-Backend:

- Wandelt Gedachtnis-Text in dichte Vektorreprasentationen um
- Speichert Vektoren in einer lokalen oder entfernten Vektordatenbank
- Ruft Erinnerungen uber Kosinus-Ahnlichkeit zur aktuellen Abfrage ab
- Unterstutzt mehrere Embedding-Anbieter (Ollama, OpenAI usw.)

### Funktionsweise

1. Wenn eine Erinnerung gespeichert wird, wird ihr Text an ein Embedding-Modell gesendet
2. Der resultierende Vektor wird zusammen mit dem Originaltext gespeichert
3. Beim Abruf wird der aktuelle Kontext eingebettet und mit gespeicherten Vektoren verglichen
4. Die Top-K ahnlichsten Erinnerungen werden zuruckgegeben

### Konfiguration

```toml
[memory]
backend = "embeddings"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768
top_k = 10
similarity_threshold = 0.5

[memory.embeddings.store]
type = "sqlite-vec"  # oder "pgvector"
path = "~/.local/share/prx/embeddings.db"
```

### Unterstutzte Embedding-Anbieter

| Anbieter | Modell | Dimensionen |
|----------|--------|-----------|
| Ollama | nomic-embed-text | 768 |
| OpenAI | text-embedding-3-small | 1536 |
| OpenAI | text-embedding-3-large | 3072 |

### Verwandte Seiten

- [Gedachtnissystem-Ubersicht](/de/prx/memory/)
- [SQLite-Backend](/de/prx/memory/#sqlite)
- [Gedachtnis-Hygiene](#hygiene)

---

## Vektorsuche & Textverarbeitung {#vector-search}

PRX enthalt eine Textverarbeitungs-Pipeline, die den semantischen Gedachtnis-Abruf antreibt. Diese Pipeline handhabt Text-Chunking, Vektor-Embedding, Themenextraktion und Inhaltsfilterung -- und verwandelt rohen Gesprachstext in durchsuchbare, organisierte Gedachtnis-Eintrage.

### Architektur

Die Textverarbeitungs-Pipeline besteht aus vier Stufen, die jeweils unabhangig konfigurierbar sind:

```
Rohtext
  │
  ▼
┌──────────┐    ┌───────────┐    ┌───────────┐    ┌──────────┐
│ Chunker  │───►│ Embedder  │───►│  Themen-  │───►│  Filter  │
│          │    │           │    │ Extraktor │    │          │
└──────────┘    └───────────┘    └───────────┘    └──────────┘
  Text in         Jeden Chunk     Nach Thema       Entscheiden ob
  Chunks teilen   vektorisieren   klassifizieren   speichernswert
```

### Vektorsuche

Die Vektorsuche ermoglicht semantischen Ahnlichkeitsabruf -- Erinnerungen finden, die konzeptuell mit einer Abfrage zusammenhangen, auch wenn die genauen Worter unterschiedlich sind.

#### Funktionsweise

1. **Indizierung** -- jeder Gedachtnis-Chunk wird in einen dichten Vektor eingebettet (z.B. 768 Dimensionen)
2. **Speicherung** -- Vektoren werden in einem Vektorindex gespeichert (sqlite-vec, pgvector oder In-Memory)
3. **Abfrage** -- die Suchabfrage wird mit demselben Modell eingebettet
4. **Abruf** -- der Index gibt die Top-K-Vektoren nach Kosinus-Ahnlichkeit zuruck
5. **Neurangierung** -- optional werden Ergebnisse mit einem Cross-Encoder fur hohere Prazision neu gerankt

#### Konfiguration

```toml
[memory.vector]
enabled = true
index_type = "sqlite-vec"       # "sqlite-vec", "pgvector" oder "memory"
similarity_metric = "cosine"    # "cosine", "dot_product" oder "euclidean"
top_k = 10
similarity_threshold = 0.5
rerank = false
rerank_model = "cross-encoder/ms-marco-MiniLM-L-6-v2"
```

#### Indextypen

| Indextyp | Speicherung | Persistenz | Geeignet fur |
|---------|-----------|-----------|-------------|
| `sqlite-vec` | Lokale Datei | Ja | Einzelbenutzer, lokale Bereitstellungen |
| `pgvector` | PostgreSQL | Ja | Multi-User, Produktionsbereitstellungen |
| `memory` | Im Prozess | Nein (nur Sitzung) | Tests und ephemere Sitzungen |

#### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `enabled` | `bool` | `true` | Vektorsuche aktivieren oder deaktivieren |
| `index_type` | `String` | `"sqlite-vec"` | Vektorindex-Backend |
| `similarity_metric` | `String` | `"cosine"` | Distanzmetrik fur Ahnlichkeitsvergleich |
| `top_k` | `usize` | `10` | Anzahl der Ergebnisse pro Abfrage |
| `similarity_threshold` | `f64` | `0.5` | Minimaler Ahnlichkeitsscore (0,0--1,0) fur Ergebnis-Einbeziehung |
| `rerank` | `bool` | `false` | Cross-Encoder-Neurangierung fur verbesserte Prazision aktivieren |
| `rerank_model` | `String` | `""` | Cross-Encoder-Modellname (nur verwendet wenn `rerank = true`) |
| `ef_search` | `usize` | `64` | HNSW-Suchparameter (hoher = genauer, langsamer) |

### Text-Chunking

Vor der Einbettung muss langer Text in kleinere Chunks aufgeteilt werden. PRX bietet zwei Chunking-Strategien: token-bewusst und semantisch.

#### Token-bewusstes Chunking

Token-bewusstes Chunking teilt Text an Token-Grenzen auf, um sicherzustellen, dass jeder Chunk in das Kontextfenster des Embedding-Modells passt. Es respektiert Wort- und Satzgrenzen, um Mitten-im-Wort-Schnitte zu vermeiden.

```toml
[memory.chunker]
strategy = "token"
max_tokens = 512
overlap_tokens = 64
tokenizer = "cl100k_base"     # OpenAI-kompatibler Tokenizer
```

Der Algorithmus:

1. Den Eingabetext mit dem konfigurierten Tokenizer tokenisieren
2. In Chunks von hochstens `max_tokens` Tokens aufteilen
3. Jeder Chunk uberlappt mit dem vorherigen um `overlap_tokens`, um Kontext an Grenzen zu bewahren
4. Chunk-Grenzen werden nach Moglichkeit an Satz- oder Absatzumbruche angepasst

#### Semantisches Chunking

Semantisches Chunking verwendet Embedding-Ahnlichkeit, um naturliche Themengrenzen im Text zu finden. Anstatt an festen Token-Zahlen aufzuteilen, erkennt es, wo sich das Thema andert.

```toml
[memory.chunker]
strategy = "semantic"
max_tokens = 1024
min_tokens = 64
breakpoint_threshold = 0.3
```

Der Algorithmus:

1. Den Text in Satze aufteilen
2. Embeddings fur jeden Satz berechnen
3. Kosinus-Ahnlichkeit zwischen aufeinanderfolgenden Satzen berechnen
4. Wenn die Ahnlichkeit unter `breakpoint_threshold` fallt, eine Chunk-Grenze einfugen
5. Kleine Chunks (unter `min_tokens`) mit benachbarten Chunks zusammenfuhren

#### Chunking-Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `strategy` | `String` | `"token"` | Chunking-Strategie: `"token"` oder `"semantic"` |
| `max_tokens` | `usize` | `512` | Maximale Tokens pro Chunk |
| `overlap_tokens` | `usize` | `64` | Uberlappung zwischen aufeinanderfolgenden Chunks (nur Token-Strategie) |
| `tokenizer` | `String` | `"cl100k_base"` | Tokenizer-Name fur Token-Zahlung |
| `min_tokens` | `usize` | `64` | Minimale Tokens pro Chunk (nur semantische Strategie) |
| `breakpoint_threshold` | `f64` | `0.3` | Ahnlichkeitsabfall-Schwellenwert fur Themengrenzen (nur semantische Strategie) |

#### Strategie wahlen

| Kriterium | Token-bewusst | Semantisch |
|-----------|-------------|----------|
| Geschwindigkeit | Schnell (keine Embedding-Aufrufe beim Chunking) | Langsamer (erfordert Pro-Satz-Embedding) |
| Qualitat | Gut fur einheitliche Inhalte | Besser fur Multi-Themen-Dokumente |
| Vorhersagbarkeit | Konsistente Chunk-Grossen | Variable Chunk-Grossen |
| Anwendungsfall | Chat-Protokolle, kurze Nachrichten | Lange Dokumente, Besprechungsnotizen |

### Themenextraktion

PRX extrahiert automatisch Themen aus Gedachtnis-Eintragen, um sie in Kategorien zu organisieren. Themen verbessern den Abruf durch gefiltertes Suchen innerhalb bestimmter Domanen.

#### Funktionsweise

1. Nach dem Chunking wird jeder Chunk auf Themen-Schlusselworter und semantischen Inhalt analysiert
2. Der Themen-Extraktor weist ein oder mehrere Themenbezeichnungen aus einer konfigurierbaren Taxonomie zu
3. Themen werden zusammen mit dem Gedachtnis-Eintrag als Metadaten gespeichert
4. Beim Abruf konnen Abfragen optional nach Thema filtern, um Ergebnisse einzugrenzen

#### Konfiguration

```toml
[memory.topics]
enabled = true
max_topics_per_entry = 3
taxonomy = "auto"               # "auto", "fixed" oder "hybrid"
custom_topics = []              # nur verwendet wenn taxonomy = "fixed" oder "hybrid"
min_confidence = 0.6
```

#### Taxonomie-Modi

| Modus | Beschreibung |
|-------|-------------|
| `auto` | Themen werden dynamisch aus dem Inhalt generiert. Neue Themen werden nach Bedarf erstellt. |
| `fixed` | Nur Themen aus `custom_topics` werden zugewiesen. Inhalt, der keinem Thema entspricht, bleibt unkategorisiert. |
| `hybrid` | Bevorzugt `custom_topics`, erstellt aber neue Themen, wenn der Inhalt keinem bestehenden Label entspricht. |

#### Themen-Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `enabled` | `bool` | `true` | Themenextraktion aktivieren oder deaktivieren |
| `max_topics_per_entry` | `usize` | `3` | Maximale Themenbezeichnungen pro Gedachtnis-Eintrag |
| `taxonomy` | `String` | `"auto"` | Taxonomie-Modus: `"auto"`, `"fixed"` oder `"hybrid"` |
| `custom_topics` | `[String]` | `[]` | Benutzerdefinierte Themenbezeichnungen fur Fixed/Hybrid-Taxonomien |
| `min_confidence` | `f64` | `0.6` | Minimaler Konfidenz-Score (0,0--1,0) zur Zuweisung eines Themas |

### Inhaltsfilterung

Nicht jede Nachricht ist es wert, im Langzeitgedachtnis gespeichert zu werden. Der Inhaltsfilter wendet Autosave-Heuristiken an, um zu entscheiden, welcher Inhalt persistiert und welcher verworfen werden soll.

#### Autosave-Heuristiken

Der Filter bewertet jeden Kandidaten-Gedachtnis-Eintrag anhand mehrerer Kriterien:

| Heuristik | Beschreibung | Gewicht |
|-----------|-------------|--------|
| **Informationsdichte** | Verhaltnis einzigartiger Tokens zu Gesamt-Tokens. Niedrigdichter Text (z.B. "ok", "danke") wird herausgefiltert | Hoch |
| **Neuartigkeit** | Ahnlichkeit zu bestehenden Erinnerungen. Inhalt, der dem bereits Gespeicherten zu ahnlich ist, wird ubersprungen | Hoch |
| **Relevanz** | Semantische Ahnlichkeit zu den bekannten Interessen und aktiven Themen des Benutzers | Mittel |
| **Umsetzbarkeit** | Vorhandensein von Aktionspunkten, Entscheidungen oder Zusagen (z.B. "Ich werde...", "lass uns...") | Mittel |
| **Aktualitats-Bias** | Aktueller Kontext wird fur Kurzzeit-Relevanz hoher gewichtet | Niedrig |

Ein zusammengesetzter Score wird als gewichtete Summe berechnet. Eintrage, die unter dem `autosave_threshold` liegen, werden nicht persistiert.

#### Konfiguration

```toml
[memory.filter]
enabled = true
autosave_threshold = 0.4
novelty_threshold = 0.85        # Uberspringen wenn >85% ahnlich zu bestehender Erinnerung
min_length = 20                 # Eintrage kurzer als 20 Zeichen uberspringen
max_length = 10000              # Eintrage langer als 10.000 Zeichen kurzen
exclude_patterns = [
    "^(ok|thanks|got it|sure)$",
    "^\\s*$",
]
```

#### Filter-Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `enabled` | `bool` | `true` | Inhaltsfilterung aktivieren oder deaktivieren |
| `autosave_threshold` | `f64` | `0.4` | Minimaler zusammengesetzter Score (0,0--1,0) zur Persistierung einer Erinnerung |
| `novelty_threshold` | `f64` | `0.85` | Maximale Ahnlichkeit zu bestehenden Erinnerungen vor Deduplizierung |
| `min_length` | `usize` | `20` | Minimale Zeichenlange fur einen Gedachtnis-Eintrag |
| `max_length` | `usize` | `10000` | Maximale Zeichenlange (langere Eintrage werden gekurzt) |
| `exclude_patterns` | `[String]` | `[]` | Regex-Muster fur Inhalt, der niemals gespeichert werden soll |

### Vollstandiges Pipeline-Beispiel

Eine vollstandige Konfiguration, die alle vier Stufen kombiniert:

```toml
[memory]
backend = "embeddings"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768

[memory.vector]
enabled = true
index_type = "sqlite-vec"
top_k = 10
similarity_threshold = 0.5

[memory.chunker]
strategy = "semantic"
max_tokens = 1024
min_tokens = 64
breakpoint_threshold = 0.3

[memory.topics]
enabled = true
taxonomy = "hybrid"
custom_topics = ["coding", "architecture", "debugging", "planning"]

[memory.filter]
enabled = true
autosave_threshold = 0.4
novelty_threshold = 0.85
```

### Verwandte Seiten

- [Gedachtnissystem-Ubersicht](/de/prx/memory/)
- [Embeddings-Backend](#embeddings) -- Embedding-Anbieter-Konfiguration
- [SQLite-Backend](/de/prx/memory/#sqlite) -- lokale Speicherung fur sqlite-vec-Index
- [PostgreSQL-Backend](/de/prx/memory/#postgres) -- Speicherung fur pgvector-Index
- [Gedachtnis-Hygiene](#hygiene) -- Komprimierungs- und Bereinigungsstrategien

---

## Retrieval-Augmented Generation (RAG) {#rag}

PRX implementiert Retrieval-Augmented Generation (RAG), um LLM-Antworten mit relevantem Kontext aus dem Gedachtnis und den Wissensquellen des Agenten zu verbessern. Anstatt sich ausschliesslich auf das parametrische Wissen des LLM zu verlassen, ruft RAG relevante Dokumente ab und fugt sie in den Prompt ein -- reduziert Halluzinationen und verankert Antworten in faktischen, aktuellen Informationen.

### Ubersicht

Die RAG-Pipeline lauft vor jedem LLM-Aufruf in der Agentenschleife:

```
Benutzernachricht
    │
    ▼
┌──────────────────────────┐
│  1. Abfrageformulierung   │  Suchbegriffe aus der
│                           │  Benutzernachricht + Gesprachskontext extrahieren
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  2. Embedding-Generierung │  Abfrage in einen Vektor umwandeln
│                           │  mit dem konfigurierten Embedding-Anbieter
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  3. Gedachtnissuche       │  Uber Gedachtnis-Backends suchen:
│                           │  Vektor-Ahnlichkeit + Volltext
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  4. Relevanzfilterung     │  Ergebnisse bewerten und uber dem
│                           │  Relevanzschwellenwert filtern
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  5. Kontext-Einfugung     │  Ergebnisse formatieren und in den
│                           │  System-Prompt / Kontextfenster einfugen
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  6. LLM-Generierung       │  Modell generiert Antwort mit
│                           │  vollstandigem Kontext verfugbar
└──────────────────────────┘
```

### Konfiguration

RAG in `config.toml` aktivieren:

```toml
[memory]
backend = "embeddings"  # RAG erfordert das Embeddings-Backend

[memory.embeddings]
# Embedding-Anbieter: "openai" | "ollama" | "local"
provider = "openai"
model = "text-embedding-3-small"
dimensions = 1536

# Vektorspeicher-Backend
vector_store = "sqlite"  # "sqlite" | "postgres" | "qdrant"

[rag]
enabled = true

# Maximale Anzahl abgerufener Chunks, die in den Kontext eingefugt werden.
max_results = 10

# Minimaler Relevanzscore (0,0 bis 1,0), damit ein Chunk einbezogen wird.
relevance_threshold = 0.3

# Maximale Token-Anzahl fur RAG-Kontext.
# Verhindert Kontextfenster-Uberlauf.
max_context_tokens = 4000

# Strategie zur Auswahl der einzubeziehenden Chunks, wenn
# max_context_tokens uberschritten wurde.
# "top_k" -- hochste Relevanzscores zuerst
# "mmr" -- maximale marginale Relevanz (Vielfalt + Relevanz)
selection_strategy = "top_k"
```

#### Embedding-Anbieter

PRX unterstutzt mehrere Embedding-Anbieter:

| Anbieter | Modell | Dimensionen | Hinweise |
|----------|--------|-----------|---------|
| OpenAI | text-embedding-3-small | 1536 | Bestes Qualitat/Kosten-Verhaltnis |
| OpenAI | text-embedding-3-large | 3072 | Hochste Qualitat |
| Ollama | nomic-embed-text | 768 | Lokal, keine API-Kosten |
| Ollama | mxbai-embed-large | 1024 | Lokal, hohere Qualitat |
| Local | fastembed | 384 | Integriert, kein Netzwerk |

Embedding-Anbieter konfigurieren:

```toml
# OpenAI-Embeddings
[memory.embeddings]
provider = "openai"
model = "text-embedding-3-small"
api_key = "${OPENAI_API_KEY}"

# Ollama-Embeddings (lokal)
[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
endpoint = "http://localhost:11434"

# Eingebaute lokale Embeddings (kein externer Dienst)
[memory.embeddings]
provider = "local"
model = "fastembed"
```

### Chunking-Strategien

Bevor Dokumente eingebettet und durchsucht werden konnen, mussen sie in Chunks aufgeteilt werden. PRX unterstutzt mehrere Chunking-Strategien:

| Strategie | Beschreibung | Geeignet fur |
|-----------|-------------|-------------|
| `fixed_size` | An festen Token-Zahlen mit Uberlappung aufteilen | Einheitliche Dokumente |
| `sentence` | An Satzgrenzen aufteilen | Prosa und naturlicher Text |
| `paragraph` | An Absatzgrenzen aufteilen | Strukturierte Dokumente |
| `semantic` | An Themengrenzen mittels Embeddings aufteilen | Lange, vielfaltige Dokumente |
| `recursive` | Hierarchische Aufteilung (Uberschrift > Absatz > Satz) | Markdown/Code |

```toml
[rag.chunking]
strategy = "recursive"

# Ziel-Chunk-Grosse in Tokens.
chunk_size = 512

# Uberlappung zwischen benachbarten Chunks (verhindert Kontextverlust an Grenzen).
chunk_overlap = 64

# Fur rekursive Strategie: Trennzeichen in Prioritatsreihenfolge.
separators = ["\n## ", "\n### ", "\n\n", "\n", ". "]
```

### Abruf-Pipeline

#### Schritte 1-3: Abfrage, Einbettung, Suche

Das RAG-Modul extrahiert eine Suchabfrage aus der neuesten Nachricht des Benutzers (optional uber LLM mit `query_reformulation = true` umformuliert), wandelt sie mit dem Embedding-Anbieter in einen Vektor um und durchsucht alle Gedachtnis-Backends gleichzeitig -- Vektor-Ahnlichkeit (Kosinus) und Volltextsuche (FTS5/pg_trgm). Ergebnisse werden zusammengefuhrt und dedupliziert.

#### Schritt 4: Relevanzfilterung

Jedes Ergebnis erhalt einen Relevanzscore zwischen 0,0 und 1,0. Ergebnisse unter `relevance_threshold` werden verworfen. Die Bewertung berucksichtigt:

- Vektor-Kosinus-Ahnlichkeit (primares Signal)
- Volltext-Treffer-Score (Boost-Faktor)
- Aktualitat (neuere Erinnerungen erhalten einen leichten Boost)
- Quellenprioritat (Kern-Erinnerungen werden hoher als Gesprache gerankt)

#### Schritt 5: Kontext-Einfugung

Gefilterte Ergebnisse werden mit strukturierten XML-Tags (`<context><memory source="..." relevance="...">`) formatiert und in den LLM-Prompt eingefugt. Der gesamte eingefugte Kontext ist auf `max_context_tokens` begrenzt, um Kontextfenster-Uberlauf zu verhindern.

### Auswahlstrategien

#### Top-K

Die Standardstrategie. Wahlt die K hochstbewerteten Chunks, die in `max_context_tokens` passen. Einfach und vorhersagbar, kann aber redundante Ergebnisse liefern, wenn mehrere Chunks dasselbe Thema abdecken.

#### Maximale Marginale Relevanz (MMR)

MMR balanciert Relevanz mit Vielfalt. Es wahlt iterativ Chunks, die sowohl relevant fur die Abfrage als auch verschieden von bereits ausgewahlten Chunks sind:

```toml
[rag]
selection_strategy = "mmr"

# Lambda steuert den Relevanz-Vielfalt-Kompromiss.
# 1,0 = reine Relevanz (wie top_k)
# 0,0 = reine Vielfalt
mmr_lambda = 0.7
```

MMR wird empfohlen, wenn die Wissensbasis uberlappende oder redundante Informationen enthalt.

### Dokumente indizieren

#### Automatische Indizierung

Uber das `memory_store`-Werkzeug gespeicherte Erinnerungen werden automatisch eingebettet und indiziert. Keine zusatzliche Konfiguration ist erforderlich.

#### Manuelle Dokumenten-Aufnahme

Fur Massen-Dokumentenaufnahme verwenden Sie die CLI:

```bash
# Eine einzelne Datei oder ein Verzeichnis indizieren
prx rag index /path/to/document.md
prx rag index /path/to/docs/ --recursive

# Alle Dokumente neu indizieren (Embeddings neu erstellen)
prx rag reindex
```

Unterstutzte Formate: Markdown (`.md`), Klartext (`.txt`), PDF (`.pdf`), HTML (`.html`) und Quellcode (`.rs`, `.py`, `.js`).

### Leistungstuning

| Parameter | Empfehlung |
|-----------|-----------|
| `chunk_size` | 256-512 Tokens fur Q&A, 512-1024 fur Zusammenfassung |
| `chunk_overlap` | 10-20% der chunk_size |
| `max_results` | 5-15 fur die meisten Anwendungsfalle |
| `relevance_threshold` | 0,3-0,5 (nach Qualitat abstimmen) |

### Sicherheitshinweise

- RAG-Kontext wird in den LLM-Prompt eingefugt. Stellen Sie sicher, dass gespeicherte Dokumente keine sensiblen Daten enthalten, es sei denn, der Agent ist zum Zugriff autorisiert.
- Wenn `memory.acl_enabled = true`, respektiert RAG Zugriffskontrolllisten. Nur Erinnerungen, auf die der aktuelle Prinzipal zugreifen kann, werden abgerufen.
- Embedding-API-Aufrufe ubertragen Dokumenteninhalte an den Embedding-Anbieter. Fur sensible Daten verwenden Sie einen lokalen Embedding-Anbieter (`ollama` oder `local`).

### Verwandte Seiten

- [Gedachtnissystem](/de/prx/memory/)
- [Embeddings](#embeddings)
- [Vektorsuche](#vector-search)
- [SQLite-Backend](/de/prx/memory/#sqlite)
- [PostgreSQL-Backend](/de/prx/memory/#postgres)

---

## Gedachtnis-Hygiene {#hygiene}

Gedachtnis-Hygiene bezieht sich auf die automatischen Wartungsprozesse, die das Gedachtnissystem gesund, relevant und innerhalb von Grossenbudgets halten. PRX fuhrt Hygiene-Aufgaben periodisch durch, um Erinnerungen zu komprimieren, zu deduplizieren und zu bereinigen.

### Ubersicht

Ohne Hygiene wachsen Gedachtnisspeicher unbegrenzt und die Abrufqualitat verschlechtert sich, da irrelevante Eintrage Suchergebnisse verwassern. Das Hygiene-System adressiert dies durch:

- **Komprimierung** -- Gruppen verwandter Erinnerungen in kompakte Eintrage zusammenfassen
- **Deduplizierung** -- semantisch doppelte Eintrage zusammenfuhren
- **Bereinigung** -- veraltete oder wenig relevante Erinnerungen entfernen
- **Archivierung** -- alte Erinnerungen in Kaltspeicher verschieben

### Hygiene-Pipeline

```
Ausloser (Zeitplan oder Schwellenwert)
    │
    ▼
┌──────────────┐
│Deduplizierung│──── Fast-Duplikate zusammenfuhren
└──────┬───────┘
       ▼
┌──────────────┐
│ Komprimierung│──── Verwandte Eintrage zusammenfassen
└──────┬───────┘
       ▼
┌──────────────┐
│  Bereinigung │──── Veraltete Eintrage entfernen
└──────┬───────┘
       ▼
┌──────────────┐
│ Archivierung │──── In Kaltspeicher verschieben
└──────────────┘
```

### Konfiguration

```toml
[memory.hygiene]
enabled = true
schedule = "daily"  # "hourly" | "daily" | "weekly"
max_entries = 10000
compaction_threshold = 100  # Komprimieren wenn Gruppe diese Grosse uberschreitet
prune_after_days = 90
dedup_similarity_threshold = 0.95
```

### Manuelle Ausloser

Sie konnen die Hygiene manuell uber die CLI auslosen:

```bash
prx memory compact
prx memory prune --older-than 90d
prx memory stats
```

### Verwandte Seiten

- [Gedachtnissystem-Ubersicht](/de/prx/memory/)
- [Selbstevolution L1](/de/prx/self-evolution/#l1-memory) -- Gedachtnis-Komprimierung in der Selbstevolution
