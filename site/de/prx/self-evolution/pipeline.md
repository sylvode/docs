---
title: Evolutions-Pipeline
description: Die 4-stufige Selbstevolutions-Pipeline in PRX -- Gate, Analyse, Bewertung, Ausfuhrung.
---
# Evolutions-Pipeline

Jeder Selbstevolutions-Vorschlag in PRX durchlauft eine 4-stufige Pipeline: Gate, Analyse, Bewertung und Ausfuhrung. Diese Pipeline stellt sicher, dass Anderungen wohldurchdacht, sicher und reversibel sind.

## Pipeline-Stufen

```
┌────────┐    ┌─────────┐    ┌────────┐    ┌─────────┐
│  Gate  │───►│ Analyse │───►│Bewertg.│───►│Ausfuhrg.│
└────────┘    └─────────┘    └────────┘    └─────────┘
```

### 1. Gate

Die Gate-Stufe bestimmt, ob ein Evolutionszyklus ausgelost werden soll. Sie pruft:

- Zeitplan-Bedingungen (zeitbasierte Ausloser)
- Datensuffizienz (genugend Stichproben fur die Analyse)
- Systemgesundheit (keine aktiven Vorfalle)
- Ratenlimits (maximale Anderungen pro Zeitfenster)

### 2. Analyse

Die Analyse-Stufe untersucht gesammelte Daten, um Verbesserungsmoglichkeiten zu identifizieren:

- Aggregation von Leistungsmetriken
- Mustererkennung und Anomalie-Identifikation
- Vergleich mit Baselines
- Vorschlagsgenerierung mit erwarteten Auswirkungsschatzungen

### 3. Bewertung

Die Bewertungsstufe evaluiert Vorschlage auf Sicherheit und Korrektheit:

- Integritatsprufungen gegen vordefinierte Invarianten
- Risikobewertung-Scoring
- Konflikterkennung mit bestehenden Richtlinien
- Genehmigungs-Routing (automatisch fur L1, manuell fur L3)

### 4. Ausfuhrung

Die Ausfuhrungsstufe wendet genehmigte Anderungen an:

- Rollback-Snapshot erstellen
- Anderung atomar anwenden
- Auf Regressionssignale uberwachen
- Automatisches Rollback, wenn Integritatsprufungen fehlschlagen

## Konfiguration

```toml
[self_evolution.pipeline]
gate_check_interval_secs = 3600
min_data_points = 100
health_check_url = "http://localhost:3120/health"
```

## Verwandte Seiten

- [Selbstevolutions-Ubersicht](/de/prx/self-evolution/)
- [Sicherheit & Rollback](#safety)

---

## Evolutions-Sicherheit {#safety}

Sicherheit hat hochste Prioritat im Selbstevolutions-System. Jede Anderung beinhaltet Rollback-Fahigkeit, Pre-/Post-Integritatsprufungen und automatische Regressionserkennung, um schadliche Modifikationen zu verhindern.

### Sicherheitsmechanismen

#### Rollback-Schutz

Jede Evolutionsanderung erstellt vor der Anwendung einen Snapshot. Wenn Probleme erkannt werden, kann das System sofort auf den vorherigen Zustand zuruckkehren:

- **Automatisches Rollback** -- wird ausgelost, wenn Post-Change-Integritatsprufungen fehlschlagen
- **Manuelles Rollback** -- uber die CLI fur menschlich initiierte Rucknahmen verfugbar
- **Zeitbasiertes Rollback** -- Anderungen werden automatisch ruckgangig gemacht, wenn sie nicht innerhalb des Rollback-Fensters explizit bestatigt werden

#### Integritatsprufungen

Vor und nach jeder Anderung validiert das System:

- Kernfunktionalitat funktioniert noch (Smoke-Tests)
- Sicherheitsinvarianten werden eingehalten (z.B. keine Abschwachung der Sicherheitsrichtlinie)
- Leistungsmetriken bleiben innerhalb akzeptabler Grenzen
- Keine zirkularen Abhangigkeiten oder konfligierenden Regeln

#### Regressionserkennung

Nach Anwendung einer Anderung uberwacht das System Schlusselmetriken fur einen konfigurierbaren Zeitraum:

- Aufgabenabschlussrate
- Fehlerrate
- Durchschnittliche Antwortqualitat
- Benutzerzufriedenheits-Signale

Wenn sich eine Metrik uber einen Schwellenwert hinaus verschlechtert, wird die Anderung automatisch zuruckgerollt.

### Konfiguration

```toml
[self_evolution.safety]
rollback_enabled = true
rollback_window_hours = 168  # 7 Tage
sanity_check_timeout_secs = 30
regression_monitoring_hours = 24
max_regression_threshold = 0.1  # 10% Verschlechterung lost Rollback aus
```

### CLI-Befehle

```bash
prx evolution status          # Aktiven Evolutionszustand anzeigen
prx evolution rollback        # Die letzte Anderung zuruckrollen
prx evolution history         # Evolutionsverlauf anzeigen
prx evolution approve <id>    # Einen ausstehenden Vorschlag genehmigen
```

### Verwandte Seiten

- [Selbstevolutions-Ubersicht](/de/prx/self-evolution/)
- [Evolutions-Pipeline](/de/prx/self-evolution/pipeline)
- [Sicherheitsrichtlinien-Engine](/de/prx/security/policy-engine)

---

## Entscheidungsprotokoll {#decision-log}

Jede Entscheidung, die wahrend eines Selbstevolutions-Zyklus getroffen wird, wird in einem strukturierten Entscheidungsprotokoll aufgezeichnet. Dieses Protokoll bietet einen vollstandigen Audit-Trail dessen, was das Evolutionssystem entschieden hat, warum es so entschieden hat und was als Ergebnis passiert ist -- und ermoglicht nachträgliche Analyse, Debugging und sicheres Rollback.

### Ubersicht

Das Entscheidungsprotokoll erfasst den vollstandigen Lebenszyklus von Evolutionsentscheidungen:

- **Vorschlagsgenerierung** -- welche Verbesserung vorgeschlagen wurde und warum
- **Evaluierung** -- wie der Vorschlag anhand von Sicherheits- und Eignungskriterien bewertet wurde
- **Urteil** -- ob der Vorschlag genehmigt, abgelehnt oder zuruckgestellt wurde
- **Ausfuhrung** -- welche Anderungen angewendet wurden und ihre unmittelbaren Auswirkungen
- **Ergebnis** -- gemessene Resultate nach der Anderung, einschliesslich etwaiger Regressionen

Im Gegensatz zum Sicherheits-Audit-Protokoll (das alle Sicherheitsereignisse aufzeichnet) konzentriert sich das Entscheidungsprotokoll speziell auf den Entscheidungsprozess des Selbstevolutions-Systems.

### Struktur des Entscheidungsdatensatzes

Jede Entscheidung wird als strukturierter Datensatz gespeichert:

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `decision_id` | `String` | Eindeutiger Bezeichner (UUIDv7, zeitlich geordnet) |
| `cycle_id` | `String` | Der Evolutionszyklus, der diese Entscheidung erzeugt hat |
| `layer` | `Layer` | Evolutions-Schicht: `L1` (Gedachtnis), `L2` (Prompt) oder `L3` (Strategie) |
| `timestamp` | `DateTime<Utc>` | Wann die Entscheidung aufgezeichnet wurde |
| `proposal` | `Proposal` | Die vorgeschlagene Anderung (Typ, Beschreibung, Parameter) |
| `rationale` | `String` | Erklarung, warum diese Anderung vorgeschlagen wurde |
| `data_points` | `usize` | Anzahl der Datenstichproben, die die Entscheidung informiert haben |
| `fitness_before` | `f64` | Eignungsscore vor der Anderung |
| `fitness_after` | `Option<f64>` | Eignungsscore nach der Anderung (nach der Ausfuhrung befullt) |
| `verdict` | `Verdict` | `approved`, `rejected`, `deferred` oder `auto_approved` |
| `verdict_reason` | `String` | Warum das Urteil getroffen wurde (z.B. Ergebnis der Sicherheitsprufung) |
| `executed` | `bool` | Ob die Anderung tatsachlich angewendet wurde |
| `rollback_id` | `Option<String>` | Referenz zum Rollback-Snapshot, falls einer erstellt wurde |
| `outcome` | `Option<Outcome>` | Post-Ausfuhrungsergebnis: `improved`, `neutral`, `regressed` oder `rolled_back` |

#### Urteilstypen

| Urteil | Beschreibung | Ausloser |
|--------|-------------|----------|
| `auto_approved` | Automatisch von der Pipeline genehmigt | L1-Anderungen mit Risikoscore unter dem Schwellenwert |
| `approved` | Nach Evaluierung genehmigt | L2/L3-Anderungen, die Sicherheitsprufungen bestehen |
| `rejected` | Von der Sicherheitspipeline abgelehnt | Fehlgeschlagene Integritatsprufungen, zu hohes Risiko oder erkannte Konflikte |
| `deferred` | Zur spateren Evaluierung zuruckgestellt | Unzureichende Daten oder Bedenken bezuglich der Systemgesundheit |

### Konfiguration

```toml
[self_evolution.decision_log]
enabled = true
storage = "file"                # "file" oder "database"
path = "~/.local/share/prx/decisions/"
format = "jsonl"                # "jsonl" oder "json" (formatiert)
retention_days = 180            # Eintrage automatisch loschen, die alter als 180 Tage sind
max_entries = 10000             # Maximale Eintrage vor Rotation

[self_evolution.decision_log.database]
backend = "sqlite"
path = "~/.local/share/prx/decisions.db"
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `enabled` | `bool` | `true` | Entscheidungsprotokollierung aktivieren oder deaktivieren |
| `storage` | `String` | `"file"` | Speicher-Backend: `"file"` oder `"database"` |
| `path` | `String` | `"~/.local/share/prx/decisions/"` | Verzeichnis fur Protokolldateien (Dateimodus) |
| `format` | `String` | `"jsonl"` | Dateiformat: `"jsonl"` (kompakt) oder `"json"` (menschenlesbar) |
| `retention_days` | `u64` | `180` | Eintrage automatisch loschen, die alter als N Tage sind. 0 = dauerhaft behalten |
| `max_entries` | `usize` | `10000` | Maximale Eintrage pro Datei vor Rotation |
| `database.backend` | `String` | `"sqlite"` | Datenbank-Backend: `"sqlite"` oder `"postgres"` |
| `database.path` | `String` | `""` | Datenbankpfad (SQLite) oder Verbindungs-URL (PostgreSQL) |

### Beispiel-Entscheidungsdatensatz

```json
{
  "decision_id": "019520b0-5678-7000-8000-000000000042",
  "cycle_id": "cycle_2026-03-21T03:00:00Z",
  "layer": "L2",
  "timestamp": "2026-03-21T03:05:12.345Z",
  "proposal": {
    "type": "prompt_refinement",
    "description": "Shorten system prompt preamble by 15% to reduce token usage",
    "parameters": {
      "target": "system_prompt.preamble",
      "old_token_count": 320,
      "new_token_count": 272
    }
  },
  "rationale": "Analysis of 500 sessions shows the preamble consumes 8% of context window with low recall contribution. A/B test variant with shortened preamble showed 3% improvement in response relevance.",
  "data_points": 500,
  "fitness_before": 0.72,
  "fitness_after": 0.75,
  "verdict": "approved",
  "verdict_reason": "Passed all safety checks. Risk score 0.12 (threshold: 0.5). No conflicts with existing policies.",
  "executed": true,
  "rollback_id": "snap_019520b0-5678-7000-8000-000000000043",
  "outcome": "improved"
}
```

### Entscheidungsprotokoll abfragen

#### CLI-Befehle

```bash
# Letzte Entscheidungen anzeigen
prx evolution decisions --tail 20

# Nach Schicht filtern
prx evolution decisions --layer L2 --last 30d

# Nach Urteil filtern
prx evolution decisions --verdict rejected --last 7d

# Nach Ergebnis filtern
prx evolution decisions --outcome regressed

# Eine bestimmte Entscheidung mit vollstandigen Details anzeigen
prx evolution decisions --id 019520b0-5678-7000-8000-000000000042

# Entscheidungen fur Analyse exportieren
prx evolution decisions --last 90d --format json > decisions_q1.json
```

#### Programmatischer Zugriff

Das Entscheidungsprotokoll ist uber die Gateway-API zuganglich:

```bash
# Letzte Entscheidungen auflisten
curl -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/v1/evolution/decisions?limit=20

# Eine bestimmte Entscheidung abrufen
curl -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/v1/evolution/decisions/019520b0-5678-7000-8000-000000000042
```

### Entscheidungsmuster analysieren

#### Genehmigungsrate nach Schicht

Verfolgen Sie, welcher Prozentsatz der Vorschlage auf jeder Schicht genehmigt wird, um die Effektivitat des Evolutionssystems zu verstehen:

```bash
prx evolution stats --last 90d
```

Beispielausgabe:

```
Layer   Proposed  Approved  Rejected  Deferred  Approval Rate
L1      142       138       2         2         97.2%
L2      28        19        6         3         67.9%
L3      5         2         3         0         40.0%
```

#### Regressionserkennung

Entscheidungen identifizieren, die zu Regressionen gefuhrt haben:

```bash
prx evolution decisions --outcome regressed --last 90d
```

Jede regredierte Entscheidung enthalt die Werte `fitness_before` und `fitness_after`, was es einfach macht, die Auswirkung zu messen und mit der Anderung zu korrelieren.

#### Rollback-Nachverfolgung

Wenn eine Entscheidung zuruckgerollt wird, zeichnet das Protokoll auf:

1. Die ursprungliche Entscheidung mit `outcome = "rolled_back"`
2. Einen neuen Entscheidungsdatensatz fur die Rollback-Aktion selbst
3. Die `rollback_id` verweist zuruck auf den wiederhergestellten Snapshot

Diese Kette ermoglicht es, den vollstandigen Lebenszyklus nachzuverfolgen: Vorschlag, Ausfuhrung, Regressionserkennung und Rollback.

### Rollback aus dem Entscheidungsprotokoll

Um eine bestimmte Entscheidung manuell zuruckzurollen:

```bash
# Die Entscheidung und ihren Rollback-Snapshot anzeigen
prx evolution decisions --id <decision_id>

# Den Snapshot wiederherstellen
prx evolution rollback --snapshot <rollback_id>
```

Die Rollback-Operation erstellt einen neuen Entscheidungsdatensatz, der den manuellen Eingriff dokumentiert.

### Integration mit dem Sicherheitssystem

Das Entscheidungsprotokoll integriert sich mit der Sicherheitspipeline:

- **Vor der Ausfuhrung** -- die Sicherheitspipeline liest vergangene Entscheidungen, um Muster zu erkennen (z.B. wiederholte Fehler im selben Bereich)
- **Nach der Ausfuhrung** -- Regressionssignale losen automatisches Rollback aus, das im Protokoll aufgezeichnet wird
- **Ratenlimitierung** -- die Pipeline pruft das Protokoll, um maximale Anderungen pro Zeitfenster durchzusetzen

### Einschrankungen

- Entscheidungsprotokolle sind lokal fur die PRX-Instanz; Multi-Node-Bereitstellungen erfordern externe Log-Aggregation
- Das Datei-Backend unterstutzt keine indizierten Abfragen; verwenden Sie das Datenbank-Backend fur grossangelegte Analysen
- Eignungs-Scores werden erst nach Abschluss des Beobachtungsfensters befullt (pro Schicht konfigurierbar)
- Zuruckgestellte Entscheidungen werden moglicherweise nie aufgelost, wenn die Zuruckstellungsbedingung nicht erneut evaluiert wird

### Verwandte Seiten

- [Selbstevolutions-Ubersicht](/de/prx/self-evolution/)
- [Evolutions-Pipeline](/de/prx/self-evolution/pipeline) -- die 4-stufige Pipeline, die Entscheidungen erzeugt
- [Experimente & Eignung](#experiments) -- A/B-Tests und Eignungsbewertung
- [Sicherheit & Rollback](#safety) -- Sicherheitsprufungen und automatisches Rollback

---

## Experimente & Eignungsbewertung {#experiments}

Das Selbstevolutions-System in PRX verwendet kontrollierte Experimente und Eignungsbewertung, um zu messen, ob vorgeschlagene Anderungen die Agentenleistung tatsachlich verbessern. Jeder Evolutionsvorschlag uber L1 wird durch ein A/B-Experiment getestet, bevor er dauerhaft ubernommen wird.

### Ubersicht

Das Experimentsystem bietet:

- **A/B-Tests** -- Kontroll- und Behandlungsvarianten nebeneinander ausfuhren
- **Eignungsbewertung** -- Agentenleistung mit einem zusammengesetzten Score quantifizieren
- **Statistische Validierung** -- sicherstellen, dass Verbesserungen signifikant sind, kein zufalliges Rauschen
- **Automatische Konvergenz** -- den Gewinner ubernehmen und den Verlierer zuruckziehen, wenn die Ergebnisse eindeutig sind

### Experiment-Lebenszyklus

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌───────────┐
│ Erstellen│───►│ Ausfuhren│───►│Evaluieren│───►│Konvergenz │
│          │    │          │    │          │    │           │
│ Varianten│    │ Traffic  │    │ Eignung  │    │ Ubernehmen│
│ definieren│   │ aufteilen│    │vergleichen│   │od. ablehnen│
└──────────┘    └──────────┘    └──────────┘    └───────────┘
```

#### 1. Erstellen

Ein Experiment wird erstellt, wenn die Evolutions-Pipeline einen Vorschlag generiert:

- Eine **Kontroll**-Variante, die die aktuelle Konfiguration reprasentiert
- Eine **Behandlungs**-Variante, die die vorgeschlagene Anderung reprasentiert
- Experiment-Parameter: Dauer, Stichprobengrosse, Traffic-Aufteilung

#### 2. Ausfuhren

Wahrend des Experiments werden Sitzungen Varianten zugewiesen:

- Sitzungen werden zufallig basierend auf dem Traffic-Aufteilungsverhaltnis zugewiesen
- Jede Sitzung lauft vollstandig unter einer Variante (kein Wechsel wahrend der Sitzung)
- Beide Varianten werden fur denselben Satz von Eignungsmetriken uberwacht

#### 3. Evaluieren

Nach Erreichen der Mindestdauer oder Stichprobengrosse:

- Eignungs-Scores werden fur beide Varianten berechnet
- Statistische Signifikanz wird getestet (Standard: 95% Konfidenz)
- Die Effektgrosse wird berechnet, um die praktische Signifikanz zu messen

#### 4. Konvergenz

Basierend auf den Evaluierungsergebnissen:

- **Behandlung gewinnt** -- die vorgeschlagene Anderung wird zur Standardkonfiguration ubernommen
- **Kontrolle gewinnt** -- die vorgeschlagene Anderung wird abgelehnt; die Kontrolle bleibt bestehen
- **Nicht eindeutig** -- das Experiment wird verlangert oder die Anderung wird zuruckgestellt

### Konfiguration

```toml
[self_evolution.experiments]
enabled = true
default_duration_hours = 168       # 1 Woche Standard
min_sample_size = 100              # Mindestsitzungen pro Variante
traffic_split = 0.5                # 50/50-Aufteilung zwischen Kontrolle und Behandlung
confidence_level = 0.95            # 95% statistische Konfidenz erforderlich
min_effect_size = 0.02             # Mindestens 2% Verbesserung zur Akzeptanz

[self_evolution.experiments.auto_converge]
enabled = true
check_interval_hours = 24          # Ergebnisse alle 24 Stunden evaluieren
max_duration_hours = 720           # Konvergenz nach 30 Tagen erzwingen
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `enabled` | `bool` | `true` | Experimentsystem aktivieren oder deaktivieren |
| `default_duration_hours` | `u64` | `168` | Standard-Experimentdauer in Stunden (1 Woche) |
| `min_sample_size` | `usize` | `100` | Mindestsitzungen pro Variante vor der Evaluierung |
| `traffic_split` | `f64` | `0.5` | Anteil der Sitzungen, die der Behandlungsvariante zugewiesen werden (0,0--1,0) |
| `confidence_level` | `f64` | `0.95` | Erforderliches statistisches Konfidenzniveau |
| `min_effect_size` | `f64` | `0.02` | Minimale Eignungsverbesserung (Anteil) zur Akzeptanz der Behandlung |
| `auto_converge.enabled` | `bool` | `true` | Automatisch ubernehmen/ablehnen, wenn Ergebnisse eindeutig sind |
| `auto_converge.check_interval_hours` | `u64` | `24` | Wie oft die Experimentergebnisse gepruft werden |
| `auto_converge.max_duration_hours` | `u64` | `720` | Konvergenz nach dieser Dauer erzwingen (Standard 30 Tage) |

### Struktur des Experimentdatensatzes

Jedes Experiment wird als strukturierter Datensatz verfolgt:

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `experiment_id` | `String` | Eindeutiger Bezeichner (UUIDv7) |
| `decision_id` | `String` | Verknupfung zur auslosenden Entscheidung |
| `layer` | `Layer` | Evolutions-Schicht: `L1`, `L2` oder `L3` |
| `status` | `Status` | `running`, `evaluating`, `converged`, `cancelled` |
| `created_at` | `DateTime<Utc>` | Wann das Experiment erstellt wurde |
| `converged_at` | `Option<DateTime<Utc>>` | Wann das Experiment abgeschlossen wurde |
| `control` | `Variant` | Beschreibung der Kontroll-Variante |
| `treatment` | `Variant` | Beschreibung der Behandlungs-Variante |
| `control_sessions` | `usize` | Anzahl der Sitzungen, die der Kontrolle zugewiesen wurden |
| `treatment_sessions` | `usize` | Anzahl der Sitzungen, die der Behandlung zugewiesen wurden |
| `control_fitness` | `FitnessScore` | Aggregierte Eignung fur die Kontroll-Variante |
| `treatment_fitness` | `FitnessScore` | Aggregierte Eignung fur die Behandlungs-Variante |
| `p_value` | `Option<f64>` | Statistische Signifikanz (niedriger = signifikanter) |
| `winner` | `Option<String>` | `"control"`, `"treatment"` oder `null` wenn nicht eindeutig |

### Eignungsbewertung

Die Eignungsbewertung quantifiziert die Agentenleistung uber mehrere Dimensionen. Der zusammengesetzte Eignungsscore wird verwendet, um Experiment-Varianten zu vergleichen und den Evolutionsfortschritt im Laufe der Zeit zu verfolgen.

#### Eignungsdimensionen

| Dimension | Gewicht | Beschreibung | Messmethode |
|-----------|---------|-------------|-------------|
| `response_relevance` | 0,30 | Wie relevant die Agentenantworten auf Benutzeranfragen sind | LLM-als-Richter-Bewertung |
| `task_completion` | 0,25 | Anteil der erfolgreich abgeschlossenen Aufgaben | Werkzeugaufruf-Erfolgsrate |
| `response_latency` | 0,15 | Zeit von der Benutzernachricht bis zum ersten Antwort-Token | Perzentil-basiert (p50, p95) |
| `token_efficiency` | 0,10 | Verbrauchte Tokens pro erfolgreicher Aufgabe | Niedriger ist besser |
| `memory_precision` | 0,10 | Relevanz der abgerufenen Erinnerungen | Abruf-Relevanz-Bewertung |
| `user_satisfaction` | 0,10 | Explizite Benutzer-Feedback-Signale | Daumen hoch/runter, Korrekturen |

#### Zusammengesetzter Score

Der zusammengesetzte Eignungsscore ist eine gewichtete Summe:

```
fitness = sum(dimension_score * dimension_weight)
```

Jede Dimension wird vor der Gewichtung auf einen Bereich von 0,0--1,0 normalisiert. Der zusammengesetzte Score liegt ebenfalls im Bereich 0,0--1,0, wobei hoher besser ist.

#### Eignungs-Konfiguration

```toml
[self_evolution.fitness]
evaluation_window_hours = 24       # Metriken uber dieses Fenster aggregieren
min_sessions_for_score = 10        # Mindestens 10 Sitzungen fur einen gultigen Score erfordern

[self_evolution.fitness.weights]
response_relevance = 0.30
task_completion = 0.25
response_latency = 0.15
token_efficiency = 0.10
memory_precision = 0.10
user_satisfaction = 0.10

[self_evolution.fitness.thresholds]
minimum_acceptable = 0.50          # Eignung unter diesem Wert lost eine Warnung aus
regression_delta = 0.05            # Eignungsabfall > 5% lost Rollback aus
```

#### Eignungs-Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `evaluation_window_hours` | `u64` | `24` | Zeitfenster fur die Aggregation von Eignungsmetriken |
| `min_sessions_for_score` | `usize` | `10` | Mindestsitzungen zur Berechnung eines gultigen Scores |
| `weights.*` | `f64` | *(siehe Tabelle oben)* | Gewicht fur jede Eignungsdimension (muss sich auf 1,0 summieren) |
| `thresholds.minimum_acceptable` | `f64` | `0,50` | Warnschwelle fur niedrige Eignung |
| `thresholds.regression_delta` | `f64` | `0,05` | Maximaler Eignungsabfall vor automatischem Rollback |

### CLI-Befehle

```bash
# Aktive Experimente auflisten
prx evolution experiments --status running

# Ein bestimmtes Experiment anzeigen
prx evolution experiments --id <experiment_id>

# Experimentergebnisse mit Eignungsaufschlusselung anzeigen
prx evolution experiments --id <experiment_id> --details

# Ein laufendes Experiment abbrechen (kehrt zur Kontrolle zuruck)
prx evolution experiments cancel <experiment_id>

# Aktuellen Eignungsscore anzeigen
prx evolution fitness

# Eignungsverlauf uber die Zeit anzeigen
prx evolution fitness --history --last 30d

# Eignungsaufschlusselung nach Dimension anzeigen
prx evolution fitness --breakdown
```

#### Beispiel-Eignungsausgabe

```
Current Fitness Score: 0.74

Dimension            Score   Weight  Contribution
response_relevance   0.82    0.30    0.246
task_completion      0.78    0.25    0.195
response_latency     0.69    0.15    0.104
token_efficiency     0.65    0.10    0.065
memory_precision     0.71    0.10    0.071
user_satisfaction    0.60    0.10    0.060

Trend (last 7 days): +0.03 (improving)
```

### Experiment-Beispiele

#### L2-Prompt-Optimierung

Ein typisches L2-Experiment testet eine System-Prompt-Anderung:

- **Kontrolle**: aktueller System-Prompt (320 Tokens)
- **Behandlung**: verfeinerter System-Prompt (272 Tokens, 15% kurzer)
- **Hypothese**: kurzerer Prompt gibt Kontextfenster frei, verbessert Antwortrelevanz
- **Dauer**: 7 Tage, 100 Sitzungen pro Variante
- **Ergebnis**: Behandlungs-Eignung 0,75 vs. Kontroll-Eignung 0,72 (p = 0,03), Behandlung ubernommen

#### L3-Strategieanderung

Ein L3-Experiment testet eine Routing-Richtlinien-Anderung:

- **Kontrolle**: alle Coding-Aufgaben an Claude Opus routen
- **Behandlung**: einfache Coding-Aufgaben an Claude Sonnet, komplexe an Opus routen
- **Hypothese**: kosteneffizientes Routing ohne Qualitatsverlust
- **Dauer**: 14 Tage, 200 Sitzungen pro Variante
- **Ergebnis**: Behandlungs-Eignung 0,73 vs. Kontroll-Eignung 0,74 (p = 0,42), nicht eindeutig -- Experiment verlangert

### Statistische Methoden

Das Experimentsystem verwendet die folgenden statistischen Methoden:

- **Zwei-Stichproben-t-Test** zum Vergleich der mittleren Eignungswerte zwischen Varianten
- **Mann-Whitney-U-Test** als nicht-parametrische Alternative, wenn Eignungsverteilungen schief sind
- **Bonferroni-Korrektur** wenn mehrere Eignungsdimensionen gleichzeitig verglichen werden
- **Sequenzielle Analyse** mit Alpha-Spending, um fruhes Stoppen zu ermoglichen, wenn Ergebnisse eindeutig signifikant sind

### Einschrankungen

- Experimente erfordern ausreichendes Sitzungsvolumen; Bereitstellungen mit niedrigem Traffic konnen Wochen brauchen, um Signifikanz zu erreichen
- Benutzerzufriedenheits-Signale hangen von explizitem Feedback ab, das sparlich sein kann
- LLM-als-Richter-Bewertung fur Antwortrelevanz fugt der Evaluierungspipeline Latenz und Kosten hinzu
- Es kann nur ein Experiment pro Evolutions-Schicht gleichzeitig laufen, um Konfundierung zu vermeiden
- Eignungs-Scores sind relativ zur spezifischen Bereitstellung; sie sind nicht zwischen verschiedenen PRX-Instanzen vergleichbar

### Verwandte Seiten

- [Selbstevolutions-Ubersicht](/de/prx/self-evolution/)
- [Entscheidungsprotokoll](#decision-log) -- Entscheidungen, die Experimente auslosen
- [Evolutions-Pipeline](/de/prx/self-evolution/pipeline) -- die Pipeline, die Vorschlage generiert
- [Sicherheit & Rollback](#safety) -- automatisches Rollback bei Regression
