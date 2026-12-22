---
title: Cron-System
description: Ubersicht uber das PRX-Cron-System fur geplante Aufgabenausfuhrung und Heartbeat-Uberwachung.
---
# Cron-System

Das PRX-Cron-System bietet geplante Aufgabenausfuhrung fur den Daemon. Es handhabt wiederkehrende Wartungsaufgaben, Heartbeat-Uberwachung und benutzerdefinierte geplante Aufgaben.

## Ubersicht

Das Cron-System lauft als Teil des PRX-Daemons und verwaltet:

- **Heartbeat** -- periodische Gesundheitsprufungen und Statusberichte
- **Wartungsaufgaben** -- Gedachtnis-Hygiene, Log-Rotation, Cache-Bereinigung
- **Benutzeraufgaben** -- benutzerdefinierte geplante Agentenaktionen

## Architektur

```
┌─────────────────────────┐
│     Cron-Scheduler       │
│                          │
│  ┌────────────────────┐  │
│  │  Heartbeat (30s)   │  │
│  ├────────────────────┤  │
│  │  Gedachtnis-Hygiene│  │
│  ├────────────────────┤  │
│  │  Log-Rotation      │  │
│  ├────────────────────┤  │
│  │  Benutzeraufgaben  │  │
│  └────────────────────┘  │
└─────────────────────────┘
```

## Konfiguration

```toml
[cron]
enabled = true
timezone = "UTC"

[[cron.tasks]]
name = "daily-report"
schedule = "0 9 * * *"  # Cron-Ausdruck
action = "agent"
prompt = "Generate a daily summary report"
```

## Verwandte Seiten

- [Heartbeat](#heartbeat)
- [Integrierte Aufgaben](#tasks)

---

## Heartbeat {#heartbeat}

Der Heartbeat ist eine periodische Gesundheitsprufung, die den Betriebsstatus des PRX-Daemons uberwacht. Er lauft in einem konfigurierbaren Intervall (Standard: 30 Sekunden) und berichtet uber den Systemzustand.

### Was gepruft wird

- **Daemon-Prozess** -- ist der Daemon reaktionsfahig
- **Anbieter-Konnektivitat** -- sind die konfigurierten LLM-Anbieter erreichbar
- **Speicherverbrauch** -- liegt der Speicherverbrauch innerhalb der Grenzen
- **Festplattenplatz** -- ist ausreichend Festplattenplatz fur die Datenspeicherung verfugbar
- **Aktive Sitzungen** -- Anzahl und Status laufender Agentensitzungen

### Gesundheitsstatus

Der Heartbeat veroffentlicht den Status uber:

- Log-Eintrage auf Debug-Level
- Den `/health`-API-Endpunkt
- Prometheus-Metriken (wenn aktiviert)
- Optionale externe Gesundheitsprufungs-URL

### Konfiguration

```toml
[cron.heartbeat]
interval_secs = 30
check_providers = true
check_disk_space = true
disk_space_threshold_mb = 100
external_health_url = ""  # optional: Status an externe URL senden
```

### Verwandte Seiten

- [Cron-System-Ubersicht](/de/prx/cron/)
- [Observability](/de/prx/observability/)
- [Prometheus-Metriken](/de/prx/observability/#prometheus)

---

## Integrierte Aufgaben {#tasks}

PRX enthalt mehrere integrierte Cron-Aufgaben, die routinemassige Wartung handhaben. Diese Aufgaben laufen automatisch, wenn das Cron-System aktiviert ist.

### Aufgabenreferenz

| Aufgabe | Standardzeitplan | Beschreibung |
|---------|-----------------|-------------|
| `heartbeat` | Alle 30s | System-Gesundheitsprufung |
| `memory-hygiene` | Taglich um 3:00 | Gedachtnis-Eintrage komprimieren und bereinigen |
| `log-rotation` | Taglich um 0:00 | Alte Log-Dateien rotieren und komprimieren |
| `cache-cleanup` | Stundlich | Abgelaufene Cache-Eintrage entfernen |
| `metrics-export` | Alle 5m | Metriken in konfigurierte Backends exportieren |
| `signature-update` | Alle 6h | Bedrohungssignaturen aktualisieren (wenn SD-Integration aktiviert) |

### Konfiguration

Jede integrierte Aufgabe kann einzeln aktiviert/deaktiviert und umgeplant werden:

```toml
[cron.builtin.memory_hygiene]
enabled = true
schedule = "0 3 * * *"

[cron.builtin.log_rotation]
enabled = true
schedule = "0 0 * * *"
max_log_age_days = 30

[cron.builtin.cache_cleanup]
enabled = true
schedule = "0 * * * *"
```

### Benutzerdefinierte Aufgaben

Zusatzlich zu integrierten Aufgaben konnen Sie benutzerdefinierte Agentenaufgaben definieren, die einen Prompt nach Zeitplan ausfuhren:

```toml
[[cron.tasks]]
name = "weekly-cleanup"
schedule = "0 2 * * 0"  # Sonntags um 2:00 Uhr
action = "agent"
prompt = "Review and archive old conversation logs"
timeout_secs = 300
```

### Verwandte Seiten

- [Cron-System-Ubersicht](/de/prx/cron/)
- [Heartbeat](#heartbeat)
- [Gedachtnis-Hygiene](/de/prx/memory/retrieval#hygiene)
