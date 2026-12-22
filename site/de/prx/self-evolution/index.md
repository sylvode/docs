---
title: Selbstevolutions-System
description: Ubersicht uber das PRX 3-Schichten-Selbstevolutions-System fur autonome Agentenverbesserung.
---
# Selbstevolutions-System

PRX enthalt ein 3-Schichten-Selbstevolutions-System, das es Agenten ermoglicht, ihr Verhalten im Laufe der Zeit autonom zu verbessern. Das System analysiert kontinuierlich die Agentenleistung und wendet abgestufte Verbesserungen an -- von Gedachtnis-Optimierung uber Prompt-Tuning bis hin zu strategischen Richtlinienanderungen.

## Ubersicht

Die Selbstevolution ist in drei Schichten organisiert, die jeweils auf einer anderen Abstraktionsebene operieren:

| Schicht | Bereich | Haufigkeit | Risiko |
|---------|---------|------------|--------|
| [L1: Gedachtnis](#l1-memory) | Gedachtnis-Komprimierung, Themen-Clustering | Jede Sitzung | Niedrig |
| [L2: Prompt](#l2-prompt) | System-Prompt-Optimierung, A/B-Tests | Taglich/wochentlich | Mittel |
| [L3: Strategie](#l3-strategy) | Werkzeug-Richtlinien, Routing-Regeln, Governance | Wochentlich/monatlich | Hoch |

## Architektur

```
┌───────────────────────────────────────┐
│         Self-Evolution Engine          │
│                                        │
│  L3: Strategie   ← Niedrige Frequenz  │
│    ├── Werkzeug-Richtlinien-Tuning    │
│    ├── Routing-Optimierung            │
│    └── Governance-Anpassungen         │
│                                        │
│  L2: Prompt      ← Mittlere Frequenz  │
│    ├── System-Prompt-Verfeinerung     │
│    └── A/B-Test-Framework             │
│                                        │
│  L1: Gedachtnis  ← Hohe Frequenz      │
│    ├── Gedachtnis-Komprimierung       │
│    └── Themen-Clustering              │
└───────────────────────────────────────┘
```

## Sicherheit zuerst

Jeder Evolutionsvorschlag durchlauft eine Sicherheitspipeline vor der Ausfuhrung. Siehe [Sicherheit](/de/prx/self-evolution/pipeline#safety) fur Details zu Rollback-Schutz und Integritatsprufungen.

## Konfiguration

```toml
[self_evolution]
enabled = false  # nur bei expliziter Aktivierung
auto_apply = false  # standardmassig manuelle Genehmigung erfordern

[self_evolution.l1]
enabled = true
schedule = "after_session"

[self_evolution.l2]
enabled = false
schedule = "weekly"

[self_evolution.l3]
enabled = false
schedule = "monthly"
require_approval = true
```

## Verwandte Seiten

- [L1: Gedachtnis-Komprimierung](#l1-memory)
- [L2: Prompt-Optimierung](#l2-prompt)
- [L3: Strategie-Tuning](#l3-strategy)
- [Evolutions-Pipeline](/de/prx/self-evolution/pipeline)
- [Sicherheit & Rollback](/de/prx/self-evolution/pipeline#safety)

---

## L1: Gedachtnis-Evolution {#l1-memory}

Schicht 1 ist die haufigste und risikoarmste Selbstevolutions-Schicht. Sie operiert auf dem Gedachtnissystem des Agenten und komprimiert automatisch redundante Eintrage und clustert verwandte Erinnerungen nach Themen.

### Ubersicht

L1-Evolution lauft nach jeder Sitzung (oder nach einem konfigurierbaren Zeitplan) und fuhrt Folgendes durch:

- **Komprimierung** -- mehrere verwandte Gedachtnis-Eintrage zu kompakten Zusammenfassungen zusammenfuhren
- **Themen-Clustering** -- Erinnerungen nach semantischer Ahnlichkeit gruppieren
- **Relevanz-Bewertung** -- Gedachtnis-Gewichte basierend auf der Zugriffshaufigkeit anpassen
- **Bereinigung** -- Erinnerungen entfernen, die veraltet oder widerspruchlich geworden sind

### Funktionsweise

1. Nach Beendigung einer Sitzung analysiert L1 die neu gespeicherten Erinnerungen
2. Es identifiziert Cluster verwandter Eintrage mittels Embedding-Ahnlichkeit
3. Cluster, die einen Grossenschwellenwert uberschreiten, werden zu Zusammenfassungen komprimiert
4. Gedachtnis-Relevanz-Scores werden basierend auf der Abrufhaufigkeit aktualisiert

### Konfiguration

```toml
[self_evolution.l1]
enabled = true
schedule = "after_session"  # oder "hourly", "daily"
compaction_threshold = 10
cluster_similarity = 0.8
min_access_count = 2
```

### Verwandte Seiten

- [Selbstevolutions-Ubersicht](/de/prx/self-evolution/)
- [Gedachtnis-Hygiene](/de/prx/memory/retrieval#hygiene)
- [L2: Prompt-Optimierung](#l2-prompt)

---

## L2: Prompt-Evolution {#l2-prompt}

Schicht 2 operiert mit mittlerer Frequenz, um die System-Prompts des Agenten zu verfeinern. Sie analysiert Gesprachsqualitats-Metriken und schlagt Prompt-Modifikationen vor, die uber ein A/B-Framework getestet werden, bevor sie dauerhaft ubernommen werden.

### Ubersicht

L2-Evolution befasst sich mit:

- **System-Prompt-Verfeinerung** -- Klarheit der Anweisungen und Aufgabenabdeckung verbessern
- **Persona-Tuning** -- Ton, Ausfuhrlichkeit und Kommunikationsstil anpassen
- **Werkzeug-Nutzungsanweisungen** -- optimieren, wie Werkzeuge dem LLM beschrieben werden
- **A/B-Tests** -- Prompt-Anderungen statistisch validieren, bevor sie ausgerollt werden

### A/B-Test-Framework

Wenn eine Prompt-Modifikation vorgeschlagen wird, fuhrt L2 sowohl den ursprunglichen als auch den modifizierten Prompt parallel fur einen konfigurierbaren Evaluierungszeitraum aus:

1. **Traffic aufteilen** -- zwischen Original- und Kandidaten-Prompt abwechseln
2. **Metriken erfassen** -- Aufgabenabschluss, Benutzerzufriedenheit, Werkzeug-Nutzungseffizienz verfolgen
3. **Statistischer Test** -- Signifikanztest durchfuhren, um den Gewinner zu ermitteln
4. **Ubernehmen oder Zuruckrollen** -- den Gewinner ubernehmen oder das Original beibehalten

### Konfiguration

```toml
[self_evolution.l2]
enabled = false
schedule = "weekly"
min_samples = 50
confidence_level = 0.95
max_concurrent_experiments = 2
```

### Verwandte Seiten

- [Selbstevolutions-Ubersicht](/de/prx/self-evolution/)
- [L1: Gedachtnis-Evolution](#l1-memory)
- [L3: Strategie-Tuning](#l3-strategy)
- [Sicherheit & Rollback](/de/prx/self-evolution/pipeline#safety)

---

## L3: Strategie-Evolution {#l3-strategy}

Schicht 3 ist die auswirkungsreichste und seltenste Evolutions-Schicht. Sie modifiziert das strategische Verhalten des Agenten -- Werkzeug-Zugriffsrichtlinien, LLM-Routing-Regeln und Governance-Parameter. Aufgrund ihrer breiten Auswirkung erfordern L3-Anderungen immer eine explizite Genehmigung.

### Ubersicht

L3-Evolution befasst sich mit:

- **Werkzeug-Richtlinien-Tuning** -- anpassen, welche Werkzeuge verfugbar sind und welche Berechtigungsstufen sie haben
- **Routing-Optimierung** -- Modellauswahl-Heuristiken basierend auf Leistungsdaten verfeinern
- **Governance-Parameter** -- Sicherheitsschwellenwerte, Ratenlimits und Genehmigungs-Workflows tunen
- **Kostenoptimierung** -- Qualitat gegen Ressourcenverbrauch abwagen

### Funktionsweise

1. L3 sammelt aggregierte Leistungsdaten uber Wochen/Monate
2. Es identifiziert Muster (z.B. ein gunstigeres Modell bearbeitet 80% der Anfragen angemessen)
3. Es schlagt strategische Anderungen mit erwarteter Auswirkungsanalyse vor
4. Anderungen werden zur menschlichen Genehmigung eingereiht
5. Genehmigte Anderungen werden mit automatischer Rollback-Fahigkeit angewendet

### Konfiguration

```toml
[self_evolution.l3]
enabled = false
schedule = "monthly"
require_approval = true
rollback_window_hours = 168  # 7 Tage
max_policy_changes_per_cycle = 3
```

### Verwandte Seiten

- [Selbstevolutions-Ubersicht](/de/prx/self-evolution/)
- [L2: Prompt-Optimierung](#l2-prompt)
- [Evolutions-Pipeline](/de/prx/self-evolution/pipeline)
- [Sicherheit & Rollback](/de/prx/self-evolution/pipeline#safety)
