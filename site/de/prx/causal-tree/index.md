---
title: Kausaler Baum-Engine
description: Uberblick uber die PRX Kausale Baum-Engine (CTE) — spekulative Multi-Branch-Vorhersage mit Probe, Bewertung und automatischem Schutzschalter.
---
# Kausaler Baum-Engine

Die Kausale Baum-Engine (Causal Tree Engine, CTE) ist ein spekulatives Ausfuhrungssystem, das mehrere Antwortstrategien parallel bewertet, bevor die beste bestatigt wird. Sie integriert sich in die PRX-Agenten-Pipeline zwischen Intent-Klassifizierung und LLM-Aufruf.

> **Standardmassig deaktiviert.** Die CTE ist ein Opt-in-Feature. Setzen Sie `causal_tree.enabled = true` in Ihrer Konfigurationsdatei, um sie zu aktivieren.

## Arbeitsablauf

```text
Snapshot → Expansion → Probe → Bewertung → Auswahl → Feedback
```

1. **Snapshot** — Erfasst den aktuellen kausalen Zustand (Sitzungskontext, Budget, Einschrankungen)
2. **Expansion** — Generiert Kandidaten-Branches (direkte Antwort, Tool-Nutzung, Sub-Agent-Delegation)
3. **Probe** — Fuhrt leichtgewichtige "Probelaufe" vielversprechender Branches im Nur-Lese-Modus durch
4. **Bewertung** — Rankt Branches nach einem gewichteten Kompositwert aus Konfidenz, Kosten und Latenz
5. **Auswahl** — Bestatigt den hochstbewerteten Branch bei Erreichen des Schwellenwerts; andernfalls Fallback
6. **Feedback** — Protokolliert die Entscheidung fur Observability und zukunftiges Lernen

## Wann CTE aktivieren

| Szenario | Empfehlung |
|----------|-----------|
| Einfache Q&A, lockerer Chat | CTE **deaktiviert** lassen |
| Multi-Step-Tool-Workflows | CTE aktivieren |
| Autonome Agenten-Tasks (Xin / Selbstentwicklung) | CTE aktivieren |
| Kostenempfindliche Deployments | CTE aktivieren mit strengem `extra_token_ratio_limit` |

## Schnellstart

Fugen Sie Ihrer PRX-Konfigurationsdatei (`~/.openprx/config.toml`) hinzu:

```toml
[causal_tree]
enabled = true
```

Alle anderen Parameter haben sinnvolle Standardwerte. Siehe [Konfigurationsreferenz](#configuration) fur die vollstandige Parameterliste.

## Schutzschalter

- Nach `circuit_breaker_threshold` aufeinanderfolgenden Fehlern (Standard: 5) lost die CTE aus und alle Anfragen umgehen sie
- Nach `circuit_breaker_cooldown_secs` (Standard: 60s) erlaubt der Schutzschalter einen Wiederholungsversuch
- Ein einzelner erfolgreicher Lauf setzt den Fehlerzahler zuruck

## Metriken

| Metrik | Beschreibung |
|--------|-------------|
| `hit_at_1_ratio` | Anteil der Laufe, bei denen der erstplatzierte Branch korrekt war |
| `hit_at_3_ratio` | Anteil, bei dem der korrekte Branch in den Top-3 war |
| `wasted_speculation_ratio` | Durchgefuhrte aber nicht genutzte Proben |
| `commit_success_rate` | Erfolgsrate der Bestatigungen |
| `avg_extra_latency_ms` | Durchschnittliche zusatzliche Latenz pro Lauf |
| `circuit_breaker_trips` | Anzahl der Schutzschalter-Auslosungen |

## Verwandte Seiten

- [Konfigurationsreferenz](#configuration)
- [Agenten-Runtime](/de/prx/agent/runtime)
- [LLM-Router](/de/prx/router/)
- [Observability](/de/prx/observability/)

---

## CTE-Konfigurationsreferenz {#configuration}

Die Kausale Baum-Engine wird uber den Abschnitt `[causal_tree]` in Ihrer PRX-Konfigurationsdatei konfiguriert.

> **Die CTE ist standardmassig deaktiviert.** Alle Parameter unten gelten nur, wenn `causal_tree.enabled = true`.

### Vollstandiges Beispiel

```toml
[causal_tree]
enabled = true

w_confidence = 0.50
w_cost = 0.25
w_latency = 0.25

write_decision_log = true
write_metrics = true

[causal_tree.policy]
max_branches = 3
commit_threshold = 0.62
extra_token_ratio_limit = 0.35
extra_latency_budget_ms = 300
rehearsal_timeout_ms = 5000
default_side_effect_mode = "read_only"
circuit_breaker_threshold = 5
circuit_breaker_cooldown_secs = 60
```

### Parameterreferenz

#### Parameter der obersten Ebene

| Parameter | Typ | Standard | Beschreibung |
|-----------|-----|---------|-------------|
| `enabled` | bool | `false` | Hauptschalter. Bei `false` wird die CTE vollstandig umgangen. |
| `w_confidence` | f32 | `0.50` | Bewertungsgewicht fur die Konfidenz-Dimension. |
| `w_cost` | f32 | `0.25` | Bewertungsgewicht fur die Kostenstrafe. |
| `w_latency` | f32 | `0.25` | Bewertungsgewicht fur die Latenzstrafe. |
| `write_decision_log` | bool | `true` | Bei Aktivierung wird fur jede CTE-Entscheidung ein strukturiertes Log ausgegeben. |
| `write_metrics` | bool | `true` | Bei Aktivierung werden CTE-Leistungsmetriken erfasst. |

#### Richtlinienparameter (`[causal_tree.policy]`)

| Parameter | Typ | Standard | Beschreibung |
|-----------|-----|---------|-------------|
| `max_branches` | usize | `3` | Maximale Anzahl von Kandidaten-Branches pro Anfrage. |
| `commit_threshold` | f32 | `0.62` | Minimaler Kompositwert zum Bestatigen eines Branches. |
| `extra_token_ratio_limit` | f32 | `0.35` | Maximales Token-Verhaltnis des CTE-Overheads zur Basisanfrage. |
| `extra_latency_budget_ms` | u64 | `300` | Maximale zusatzliche Latenz der CTE-Pipeline (Millisekunden). |
| `rehearsal_timeout_ms` | u64 | `5000` | Timeout fur einen einzelnen Probelauf (Millisekunden). |
| `default_side_effect_mode` | string | `"read_only"` | Nebeneffekt-Modus. `"read_only"` / `"dry_run"` / `"live"`. |
| `circuit_breaker_threshold` | u32 | `5` | Aufeinanderfolgende Fehler bis zur Auslosung des Schutzschalters. |
| `circuit_breaker_cooldown_secs` | u64 | `60` | Abkuhlzeit des Schutzschalters (Sekunden). |

### Minimale Konfiguration

```toml
[causal_tree]
enabled = true
```

### Verwandte Seiten

- [Kausale Baum-Engine Uberblick](/de/prx/causal-tree/)
- [Vollstandige Konfigurationsreferenz](/de/prx/config/reference)
