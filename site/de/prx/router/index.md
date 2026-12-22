---
title: LLM-Router
description: Ubersicht uber den intelligenten LLM-Router von PRX fur Modellauswahl, Kostenoptimierung und Qualitatsbalancierung.
---
# LLM-Router

Der PRX-Router ist ein intelligentes Modellauswahlsystem, das automatisch den besten LLM-Anbieter und das beste Modell fur jede Anfrage wahlt. Er balanciert Qualitat, Kosten und Latenz durch mehrere Routing-Strategien.

## Ubersicht

Anstatt immer ein einzelnes Modell zu verwenden, wahlt der Router dynamisch aus konfigurierten Modellen basierend auf:

- Abfragekomplexitat und -typ
- Modellfahigkeits-Scores und Elo-Bewertungen
- Kostenbeschrankungen
- Latenzanforderungen
- Historische Leistungsdaten

## Routing-Strategien

| Strategie | Beschreibung | Geeignet fur |
|-----------|-------------|-------------|
| [Heuristisch](#heuristic) | Regelbasierte Bewertung anhand von Abfragemerkmalen | Einfache Setups, vorhersagbares Verhalten |
| [KNN](#knn) | Semantische Ahnlichkeit zu vergangenen erfolgreichen Abfragen | Gelerntes Routing, hohe Genauigkeit |
| [Automix](#automix) | Gunstig starten, bei niedriger Konfidenz eskalieren | Kostenoptimierung |

## Konfiguration

```toml
[router]
enabled = true
strategy = "heuristic"  # "heuristic" | "knn" | "automix"
default_model = "anthropic/claude-sonnet-4-6"

[router.models]
cheap = "anthropic/claude-haiku"
standard = "anthropic/claude-sonnet-4-6"
premium = "anthropic/claude-opus-4-6"
```

## Verwandte Seiten

- [Heuristischer Router](#heuristic)
- [KNN-Router](#knn)
- [Automix-Router](#automix)
- [LLM-Anbieter](/de/prx/providers/)

---

## Heuristischer Router {#heuristic}

Der heuristische Router verwendet ein regelbasiertes Bewertungssystem, um das optimale Modell fur jede Abfrage auszuwahlen. Er analysiert Abfragemerkmale (Lange, Komplexitat, Werkzeuganforderungen) und gleicht sie mit Modellfahigkeitsprofilen ab.

### Funktionsweise

1. **Merkmalsextraktion** -- die Abfrage auf Lange, Schlusselwortmuster und Werkzeuganforderungen analysieren
2. **Fahigkeitsbewertung** -- die Eignung jedes Modells basierend auf extrahierten Merkmalen bewerten
3. **Kostengewichtung** -- Kostenpraferenzen anwenden, um gunstigere Modelle fur einfache Abfragen zu bevorzugen
4. **Auswahl** -- das hochstbewertete Modell wahlen, das die Mindestqualitatsschwellen erfullt

### Bewertungsfaktoren

| Faktor | Gewicht | Beschreibung |
|--------|---------|-------------|
| Fahigkeitsabgleich | 0,4 | Fahigkeit des Modells, den Abfragetyp zu verarbeiten |
| Elo-Bewertung | 0,2 | Historische Modellleistung |
| Kosteneffizienz | 0,2 | Tokens pro Dollar |
| Latenz | 0,1 | Durchschnittliche Antwortzeit |
| Kontextfenster | 0,1 | Passt zum Gesprachskontext |

### Konfiguration

```toml
[router]
strategy = "heuristic"

[router.heuristic]
complexity_threshold = 0.6
prefer_cheap_below = 0.4
elo_weight = 0.2
cost_weight = 0.2
```

### Verwandte Seiten

- [Router-Ubersicht](/de/prx/router/)
- [KNN-Router](#knn)
- [Automix-Router](#automix)

---

## KNN-Router {#knn}

Der KNN-Router (K-Nearest Neighbors) verwendet semantische Ahnlichkeit, um eingehende Abfragen mit einer Datenbank historischer Abfragen mit bekannten optimalen Modellzuweisungen abzugleichen. Dies ermoglicht gelerntes Routing, das sich im Laufe der Zeit verbessert.

### Funktionsweise

1. **Abfrage einbetten** -- die eingehende Abfrage in ein Vektor-Embedding umwandeln
2. **KNN-Suche** -- die K ahnlichsten vergangenen Abfragen im Embedding-Speicher finden
3. **Abstimmung** -- die Modellzuweisungen der K Nachbarn aggregieren
4. **Auswahl** -- das Modell mit den meisten Stimmen wahlen (gewichtet nach Ahnlichkeit)

### Trainingsdaten

Der KNN-Router baut seinen Datensatz auf aus:

- Agentensitzungsprotokolle mit Qualitatsbewertungen
- A/B-Testergebnisse aus der Prompt-Evolution
- Manuelles Feedback und Korrekturen

### Konfiguration

```toml
[router]
strategy = "knn"

[router.knn]
k = 5
embedding_provider = "ollama"
embedding_model = "nomic-embed-text"
min_similarity = 0.6
min_dataset_size = 100
fallback_strategy = "heuristic"
```

### Kaltstart

Wenn nicht genugend Trainingsdaten verfugbar sind (unter `min_dataset_size`), fallt der KNN-Router auf die heuristische Strategie zuruck.

### Verwandte Seiten

- [Router-Ubersicht](/de/prx/router/)
- [Heuristischer Router](#heuristic)
- [Automix-Router](#automix)
- [Embeddings-Gedachtnis](/de/prx/memory/retrieval#embeddings)

---

## Automix-Router {#automix}

Der Automix-Router optimiert auf Kosten, indem er jede Abfrage mit einem gunstigen Modell startet und nur dann zu einem Premium-Modell eskaliert, wenn der Konfidenz-Score der initialen Antwort unter einem Schwellenwert liegt.

### Funktionsweise

1. **Initiale Abfrage** -- die Abfrage an das gunstige Modell senden
2. **Konfidenzprufung** -- den Konfidenz-Score der Antwort bewerten
3. **Bei Bedarf eskalieren** -- wenn die Konfidenz unter dem Schwellenwert liegt, mit dem Premium-Modell erneut abfragen
4. **Ruckgabe** -- die erste konfidente Antwort zuruckgeben

### Konfidenzbewertung

Die Konfidenz wird bewertet basierend auf:

- Selbst berichtete Konfidenz in der Antwort
- Vorhandensein von vorsichtiger Sprache ("Ich bin nicht sicher", "konnte sein")
- Token-Level-Entropie der Antwort
- Erfolgsrate von Werkzeugaufrufen

### Konfiguration

```toml
[router]
strategy = "automix"

[router.automix]
enabled = true
confidence_threshold = 0.7
cheap_model = "anthropic/claude-haiku"
premium_model = "anthropic/claude-opus-4-6"
max_escalations = 1
```

### Kosteneinsparungen

Bei typischer Nutzung leitet Automix 60-80% der Abfragen an das gunstige Modell weiter, was erhebliche Kosteneinsparungen erzielt und gleichzeitig die Qualitat fur komplexe Abfragen beibehalt.

### Verwandte Seiten

- [Router-Ubersicht](/de/prx/router/)
- [Heuristischer Router](#heuristic)
- [KNN-Router](#knn)
