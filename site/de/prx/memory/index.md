---
title: Gedachtnissystem
description: Ubersicht uber das PRX-Gedachtnissystem mit 5 Speicher-Backends fur persistenten Agentenkontext.
---
# Gedachtnissystem

PRX bietet ein flexibles Gedachtnissystem, das es Agenten ermoglicht, Kontext uber Gesprache hinweg zu persistieren und abzurufen. Das Gedachtnissystem unterstutzt 5 Speicher-Backends, die jeweils fur verschiedene Bereitstellungsszenarien optimiert sind.

## Ubersicht

Das Gedachtnissystem erfullt drei primare Funktionen:

- **Abruf** -- relevante vergangene Interaktionen und Fakten vor jedem LLM-Aufruf abrufen
- **Speicherung** -- wichtige Informationen aus Gesprachen extrahieren und persistieren
- **Komprimierung** -- alte Erinnerungen zusammenfassen und komprimieren, um in Kontextlimits zu passen

## Speicher-Backends

| Backend | Persistenz | Suche | Geeignet fur |
|---------|-----------|-------|-------------|
| [Markdown](#markdown) | Dateibasiert | Volltext-Grep | Einzelbenutzer-CLI, versionskontrolliertes Gedachtnis |
| [SQLite](#sqlite) | Lokale Datenbank | FTS5-Volltext | Lokale Bereitstellungen, kleine Teams |
| [PostgreSQL](#postgres) | Remote-Datenbank | pg_trgm + FTS | Multi-User-Server-Bereitstellungen |
| [Embeddings](/de/prx/memory/retrieval#embeddings) | Vektorspeicher | Semantische Ahnlichkeit | RAG-Abruf, grosse Wissensbasen |
| In-Memory | Keine (nur Sitzung) | Linearer Scan | Ephemere Sitzungen, Tests |

## Konfiguration

Wahlen und konfigurieren Sie das Gedachtnis-Backend in `config.toml`:

```toml
[memory]
backend = "sqlite"  # "markdown" | "sqlite" | "postgres" | "embeddings" | "memory"
max_recall_items = 20
recall_relevance_threshold = 0.3

[memory.sqlite]
path = "~/.local/share/prx/memory.db"

[memory.postgres]
url = "postgresql://user:pass@localhost/prx"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768
```

## Gedachtnis-Lebenszyklus

1. **Extraktion** -- nach jeder Gesprachsrunde extrahiert das System Schlusselfakten
2. **Deduplizierung** -- neue Fakten werden mit bestehenden Erinnerungen verglichen
3. **Speicherung** -- einzigartige Fakten werden im konfigurierten Backend persistiert
4. **Abruf** -- vor jedem LLM-Aufruf werden relevante Erinnerungen abgerufen
5. **Hygiene** -- periodische Wartung komprimiert und bereinigt veraltete Eintrage

## Verwandte Seiten

- [Markdown-Backend](#markdown)
- [SQLite-Backend](#sqlite)
- [PostgreSQL-Backend](#postgres)
- [Embeddings-Backend](/de/prx/memory/retrieval#embeddings)
- [Gedachtnis-Hygiene](/de/prx/memory/retrieval#hygiene)

---

## Markdown-Gedachtnis-Backend {#markdown}

Das Markdown-Backend speichert Erinnerungen als strukturierte Markdown-Dateien auf der Festplatte. Dies ist das einfachste Backend und funktioniert gut fur Einzelbenutzer-CLI-Setups, bei denen Erinnerungen menschenlesbar und versionskontrollierbar sein sollen.

### Ubersicht

Erinnerungen werden als Markdown-Dateien in einem konfigurierbaren Verzeichnis organisiert. Jeder Gedachtnis-Eintrag ist ein Abschnitt innerhalb einer Datei, gruppiert nach Thema oder Datum. Das Format ist sowohl maschinenlesbar als auch menschenlesbar.

### Dateistruktur

```
~/.local/share/prx/memory/
  ├── facts.md          # Extrahierte Schlusselfakten
  ├── preferences.md    # Benutzerpraferenzen
  ├── projects/
  │   ├── project-a.md  # Projektspezifische Erinnerungen
  │   └── project-b.md
  └── archive/
      └── 2026-02.md    # Archivierte altere Erinnerungen
```

### Konfiguration

```toml
[memory]
backend = "markdown"

[memory.markdown]
directory = "~/.local/share/prx/memory"
max_file_size_kb = 512
auto_archive_days = 30
```

### Suche

Das Markdown-Backend verwendet einfaches Volltext-Grep fur den Abruf. Obwohl nicht so ausgefeilt wie die semantische Suche, ist es schnell und erfordert keine zusatzlichen Abhangigkeiten.

### Einschrankungen

- Keine semantische Ahnlichkeitssuche
- Linearer Scan fur den Abruf (langsamer mit grossen Gedachtnisspeichern)
- Gleichzeitiger Schreibzugriff ist ohne Dateisperrung nicht sicher

### Verwandte Seiten

- [Gedachtnissystem-Ubersicht](/de/prx/memory/)
- [SQLite-Backend](#sqlite) -- fur strukturiertere Speicherung
- [Gedachtnis-Hygiene](/de/prx/memory/retrieval#hygiene)

---

## SQLite-Gedachtnis-Backend {#sqlite}

Das SQLite-Backend speichert Erinnerungen in einer lokalen SQLite-Datenbank mit FTS5-Volltext-Suchindizierung. Dies bietet strukturierte Speicherung mit schnellem Abruf bei vollstandiger Lokalitat.

### Ubersicht

SQLite ist das Standard-Gedachtnis-Backend fur PRX. Es bietet ein gutes Gleichgewicht aus Leistung, Funktionen und Einfachheit:

- Volltextsuche uber die FTS5-Erweiterung
- ACID-Transaktionen fur zuverlassige Schreibvorgange
- Null Konfiguration (einzelne Datenbankdatei)
- Effizient fur bis zu Zehntausende von Gedachtnis-Eintragen

### Schema

Das SQLite-Backend verwendet die folgenden Kerntabellen:

- `memories` -- speichert einzelne Gedachtnis-Eintrage mit Metadaten
- `memories_fts` -- FTS5-virtuelle Tabelle fur Volltextsuche
- `topics` -- Themenkategorisierung fur Gedachtnis-Organisation

### Konfiguration

```toml
[memory]
backend = "sqlite"

[memory.sqlite]
path = "~/.local/share/prx/memory.db"
journal_mode = "wal"
busy_timeout_ms = 5000
```

### Volltextsuche

Der FTS5-Index ermoglicht rangierte Volltextsuche uber alle Gedachtnis-Eintrage. Abfragen unterstutzen:

- Boolesche Operatoren (AND, OR, NOT)
- Phrasensuche mit Anfuhrungszeichen
- Prafixsuche mit Sternchen
- Spaltenspezifische Suche

### Verwandte Seiten

- [Gedachtnissystem-Ubersicht](/de/prx/memory/)
- [PostgreSQL-Backend](#postgres) -- fur Multi-User-Bereitstellungen
- [Gedachtnis-Hygiene](/de/prx/memory/retrieval#hygiene)

---

## PostgreSQL-Gedachtnis-Backend {#postgres}

Das PostgreSQL-Backend speichert Erinnerungen in einer Remote-PostgreSQL-Datenbank und ermoglicht gemeinsames Gedachtnis uber mehrere Benutzer und Agenteninstanzen hinweg. Dies ist das empfohlene Backend fur Server-Bereitstellungen.

### Ubersicht

Das PostgreSQL-Backend bietet:

- Gemeinsames Gedachtnis uber mehrere PRX-Instanzen
- Volltextsuche uber `tsvector` und `pg_trgm`
- Sicherheit auf Zeilenebene fur Multi-Tenant-Isolation
- Horizontale Skalierbarkeit fur grosse Bereitstellungen

### Konfiguration

```toml
[memory]
backend = "postgres"

[memory.postgres]
url = "postgresql://prx:password@localhost:5432/prx_memory"
max_connections = 5
schema = "memory"
```

### Multi-User-Isolation

Wenn mehrere Benutzer ein PostgreSQL-Gedachtnis-Backend teilen, sind die Erinnerungen jedes Benutzers nach Benutzer-ID isoliert. Das Backend verwendet parametrisierte Abfragen fur alle Operationen, um SQL-Injection zu verhindern.

### Migration

Das PostgreSQL-Backend enthalt automatische Schema-Migrationen, die beim Start ausgefuhrt werden. Keine manuellen Migrationsschritte sind erforderlich.

### Verwandte Seiten

- [Gedachtnissystem-Ubersicht](/de/prx/memory/)
- [SQLite-Backend](#sqlite) -- fur lokale Bereitstellungen
- [Gedachtnis-Hygiene](/de/prx/memory/retrieval#hygiene)

---

## Lucid.so-Gedachtnis-Backend {#lucid}

Das Lucid-Backend verbindet PRX mit [Lucid.so](https://lucid.so), einem KI-gestutzten Gedachtnisdienst, der verwaltete Speicherung, semantische Suche und automatische Gedachtnis-Organisation bietet. Es dient als Alternative zu den lokalen SQLite- und PostgreSQL-Backends fur Teams, die eine gehostete Losung bevorzugen.

### Ubersicht

Lucid.so ist eine cloud-gehostete Gedachtnisplattform fur KI-Agenten. Sie handhabt:

- Persistente Gedachtnisspeicherung mit automatischer Deduplizierung
- Semantische Suche unterstutzt durch gehostete Embedding-Modelle
- Automatisches Themen-Clustering und Gedachtnis-Organisation
- Sitzungsubergreifende Gedachtnisfreigabe uber mehrere Agenteninstanzen
- Gedachtnis-Lebenszyklusverwaltung mit konfigurierbaren Aufbewahrungsrichtlinien

Im Gegensatz zu den lokalen Backends (SQLite, PostgreSQL) erfordert Lucid keine Datenbankverwaltung. Erinnerungen werden in Lucids Infrastruktur gespeichert und uber ihre REST-API abgerufen.

### Wann Lucid verwenden

| Szenario | Empfohlenes Backend |
|----------|-------------------|
| Einzelbenutzer-lokaler Agent | SQLite |
| Multi-User-On-Premise-Bereitstellung | PostgreSQL |
| Cloud-first-Team, minimaler Ops-Aufwand | **Lucid** |
| Geratelubergreifende Gedachtnisfreigabe | **Lucid** |
| Air-Gap- oder Offline-Umgebungen | SQLite oder PostgreSQL |
| Volle Kontrolle uber Datenresidenz | SQLite oder PostgreSQL |

### Voraussetzungen

- Ein Lucid.so-Konto (Registrierung unter [lucid.so](https://lucid.so))
- Ein API-Schlussel vom Lucid-Dashboard
- Eine Workspace-ID (wird automatisch bei der ersten Nutzung erstellt oder geben Sie eine bestehende an)

### Schnelleinrichtung

#### 1. API-Anmeldedaten erhalten

1. Melden Sie sich beim [Lucid Dashboard](https://app.lucid.so) an
2. Navigieren Sie zu "Settings" dann "API Keys"
3. Erstellen Sie einen neuen API-Schlussel mit "Memory Read/Write"-Berechtigungen
4. Kopieren Sie den API-Schlussel und Ihre Workspace-ID

#### 2. Konfigurieren

```toml
[memory]
backend = "lucid"

[memory.lucid]
api_key = "luc_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
workspace_id = "ws_abc123"
```

#### 3. Verifizieren

```bash
prx doctor memory
```

Dies testet die Konnektivitat zur Lucid-API und verifiziert, dass der API-Schlussel die erforderlichen Berechtigungen hat.

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `api_key` | `String` | *erforderlich* | Lucid.so-API-Schlussel mit Memory-Read/Write-Berechtigungen |
| `workspace_id` | `String` | *automatisch erstellt* | Workspace-ID fur Gedachtnis-Isolation. Weglassen fur automatische Erstellung bei erster Nutzung |
| `base_url` | `String` | `"https://api.lucid.so/v1"` | Lucid-API-Basis-URL. Uberschreiben fur selbstgehostete oder regionale Endpunkte |
| `timeout_secs` | `u64` | `30` | HTTP-Anfrage-Timeout in Sekunden |
| `max_retries` | `u32` | `3` | Maximale Wiederholungsversuche fur vorubergehende Fehler |
| `retry_backoff_ms` | `u64` | `500` | Initiale Backoff-Verzogerung zwischen Wiederholungen (exponentiell) |
| `batch_size` | `usize` | `50` | Anzahl der Erinnerungen pro Batch-Schreibanfrage |
| `top_k` | `usize` | `10` | Standardanzahl der zuruckzugebenden Ergebnisse fur Abrufabfragen |
| `similarity_threshold` | `f64` | `0.5` | Minimaler Ahnlichkeitsscore (0,0--1,0) fur Abrufergebnisse |
| `auto_topics` | `bool` | `true` | Lucids automatisches Themen-Clustering aktivieren |
| `retention_days` | `u64` | `0` | Erinnerungen automatisch loschen, die alter als N Tage sind. 0 = dauerhaft behalten |

### Funktionsweise

#### Gedachtnis-Speicherung

Wenn der Agent eine Erinnerung speichert, sendet PRX diese an die Lucid-API:

1. Der Gedachtnis-Text und die Metadaten werden als POST-Anfrage an `/memories` gesendet
2. Lucid bettet den Text mit seinem gehosteten Embedding-Modell ein
3. Die Erinnerung wird sowohl fur Schlusselwort- als auch semantische Suche indiziert
4. Wenn `auto_topics` aktiviert ist, weist Lucid automatisch Themenbezeichnungen zu

#### Gedachtnis-Abruf

Wenn der Agent Kontext benotigt, fragt PRX Lucid ab:

1. Der aktuelle Gesprachskontext wird als Abrufabfrage gesendet
2. Lucid fuhrt eine hybride Suche durch (semantische Ahnlichkeit + Schlusselwortabgleich)
3. Ergebnisse werden nach Relevanz gerankt und nach `similarity_threshold` gefiltert
4. Die Top-K-Ergebnisse werden mit ihrem Text, Metadaten und Relevanzscores zuruckgegeben

#### Gedachtnis-Organisation

Lucid bietet serverseitige Gedachtnisverwaltung:

- **Deduplizierung** -- nahezu doppelte Erinnerungen werden automatisch zusammengefuhrt
- **Themen-Clustering** -- Erinnerungen werden ohne manuelle Kategorisierung in Themen gruppiert
- **Komprimierung** -- alte oder wenig relevante Erinnerungen konnen zusammengefasst und konsolidiert werden
- **Aufbewahrung** -- abgelaufene Erinnerungen werden gemass `retention_days` geloscht

### Vergleich mit lokalen Backends

| Funktion | SQLite | PostgreSQL | Lucid |
|----------|--------|-----------|-------|
| Einrichtungskomplexitat | Keine | Moderat | Minimal (API-Schlussel) |
| Datenresidenz | Lokal | Selbstgehostet | Cloud (Lucid-Server) |
| Semantische Suche | Uber Embeddings-Add-on | Uber pgvector-Add-on | Eingebaut |
| Auto-Deduplizierung | Nein | Nein | Ja |
| Auto-Themen-Clustering | Nein | Nein | Ja |
| Geratelubergreifende Freigabe | Nein | Ja (Netzwerk) | Ja (Cloud) |
| Offline-Betrieb | Ja | Ja | Nein |
| Kosten | Kostenlos | Kostenlos (selbstgehostet) | Kostenloses Kontingent + kostenpflichtige Plane |
| Skalierbarkeit | ~100K Erinnerungen | Millionen | Millionen (verwaltet) |

### Umgebungsvariablen

Fur CI/CD- oder containerisierte Bereitstellungen konnen Anmeldedaten uber Umgebungsvariablen gesetzt werden:

```bash
export PRX_MEMORY_LUCID_API_KEY="luc_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
export PRX_MEMORY_LUCID_WORKSPACE_ID="ws_abc123"
```

Umgebungsvariablen haben Vorrang vor Konfigurationsdatei-Werten.

### Fehlerbehandlung

Das Lucid-Backend behandelt vorubergehende Fehler elegant:

- **Netzwerkausfalle** -- werden bis zu `max_retries`-mal mit exponentiellem Backoff wiederholt
- **Ratenlimitierung** -- 429-Antworten losen automatisches Backoff uber den `Retry-After`-Header aus
- **Authentifizierungsfehler** -- werden als Fehler protokolliert; der Agent arbeitet ohne Gedachtnis weiter, anstatt abzusturzen
- **Timeout** -- Anfragen, die `timeout_secs` uberschreiten, werden abgebrochen und wiederholt

Wenn Lucid nicht erreichbar ist, degradiert PRX elegant: Der Agent arbeitet ohne Gedachtnis-Abruf, bis die Konnektivitat wiederhergestellt ist. Keine Erinnerungen gehen verloren -- ausstehende Schreibvorgange werden in die Warteschlange gestellt und geleert, wenn die Verbindung wiederhergestellt wird.

### Einschrankungen

- Erfordert Internetverbindung; nicht geeignet fur Air-Gap-Umgebungen
- Gedachtnisdaten werden auf Lucids Infrastruktur gespeichert; uberprufen Sie deren Datenverarbeitungsvereinbarung fur Compliance
- Das kostenlose Kontingent hat Speicher- und Abfragelimits (aktuelle Details auf Lucids Preisseite)
- Die Latenz ist hoher als bei lokalen Backends aufgrund von Netzwerk-Roundtrips (typischerweise 50--200ms pro Abfrage)
- Selbstgehostete Lucid-Bereitstellungen erfordern eine separate Lizenz

### Fehlerbehebung

#### "Authentication failed"-Fehler

- Uberprufen Sie, ob der API-Schlussel korrekt ist und nicht im Lucid-Dashboard widerrufen wurde
- Stellen Sie sicher, dass der API-Schlussel "Memory Read/Write"-Berechtigungen hat
- Uberprufen Sie, ob die `base_url` auf den korrekten Lucid-Endpunkt zeigt

#### Gedachtnis-Abruf gibt keine Ergebnisse zuruck

- Uberprufen Sie, ob Erinnerungen gespeichert wurden, indem Sie das Lucid-Dashboard prufen
- Senken Sie den `similarity_threshold` (z.B. auf `0.3`), um zu sehen, ob Ergebnisse gefiltert werden
- Uberprufen Sie, ob die `workspace_id` mit dem Workspace ubereinstimmt, in dem Erinnerungen gespeichert wurden

#### Hohe Latenz bei Abrufabfragen

- Reduzieren Sie `top_k`, um weniger Ergebnisse pro Abfrage zuruckzugeben
- Uberprufen Sie Ihre Netzwerklatenz zum Lucid-API-Endpunkt
- Erwagen Sie die Verwendung einer regionalen `base_url`, wenn Lucid Endpunkte naher an Ihrer Bereitstellung anbietet

#### Erinnerungen bleiben nicht uber Sitzungen erhalten

- Bestatigen Sie, dass `backend = "lucid"` im `[memory]`-Abschnitt gesetzt ist
- Uberprufen Sie, ob die `workspace_id` uber alle Agenteninstanzen konsistent ist
- Prufen Sie PRX-Protokolle auf Schreibfehler, die auf fehlgeschlagene Persistierung hindeuten konnen

### Verwandte Seiten

- [Gedachtnissystem-Ubersicht](/de/prx/memory/)
- [SQLite-Backend](#sqlite) -- lokale Einzeldatei-Alternative
- [PostgreSQL-Backend](#postgres) -- selbstgehostete Multi-User-Alternative
- [Embeddings-Backend](/de/prx/memory/retrieval#embeddings) -- lokales vektorbasiertes semantisches Gedachtnis
- [Gedachtnis-Hygiene](/de/prx/memory/retrieval#hygiene) -- Komprimierungs- und Bereinigungsstrategien
