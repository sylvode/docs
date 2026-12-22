---
title: Fehlerbehebung
description: Haufige Probleme und Losungen fur PRX, einschliesslich Diagnosewerkzeuge und FAQ.
---
# Fehlerbehebung

Dieser Abschnitt behandelt haufige Probleme beim Betrieb von PRX und wie sie behoben werden konnen.

## Schnelldiagnose

Fuhren Sie den integrierten Doctor-Befehl fur eine umfassende Gesundheitsprufung aus:

```bash
prx doctor
```

Dies pruft:

- Konfigurationsdatei-Validitat
- Anbieter-Konnektivitat und Authentifizierung
- Systemabhangigkeiten
- Festplattenplatz und Berechtigungen
- Aktiver Daemon-Status

## Haufige Probleme

### Daemon startet nicht

**Symptome**: `prx daemon` beendet sich sofort oder kann nicht binden.

**Losungen**:
- Prufen, ob eine andere Instanz lauft: `prx daemon status`
- Verifizieren, dass der Port verfugbar ist: `ss -tlnp | grep 3120`
- Logs prufen: `prx daemon logs`
- Konfiguration validieren: `prx config check`

### Anbieter-Authentifizierung schlagt fehl

**Symptome**: "Unauthorized"- oder "Invalid API key"-Fehler.

**Losungen**:
- API-Schlussel verifizieren: `prx auth status`
- Erneut authentifizieren: `prx auth login <anbieter>`
- Umgebungsvariablen prufen: `env | grep API_KEY`

### Hoher Speicherverbrauch

**Symptome**: PRX-Prozess verbraucht ubermassig viel Speicher.

**Losungen**:
- Gleichzeitige Sitzungen reduzieren: `[agent.limits] max_concurrent_sessions` setzen
- Gedachtnis-Hygiene aktivieren: `prx memory compact`
- Auf lang laufende Sitzungen prufen: `prx session list`

### Werkzeugausfuhrung hangt

**Symptome**: Agent scheint wahrend der Werkzeugausfuhrung festzustecken.

**Losungen**:
- Sandbox-Konfiguration prufen
- Verifizieren, dass Werkzeugabhangigkeiten installiert sind
- Timeout setzen: `[agent] session_timeout_secs = 300`
- Sitzung abbrechen: `prx session cancel <id>`

## Hilfe erhalten

- Die Seite [Diagnostik](#diagnostics) fur detaillierte Diagnoseverfahren prufen
- Ein Issue auf GitHub offnen: `https://github.com/sylvode/prx/issues`
- Dem Community-Discord fur Echtzeit-Hilfe beitreten

## Verwandte Seiten

- [Diagnostik](#diagnostics)

---

## Diagnostik {#diagnostics}

Diese Seite behandelt erweiterte Diagnoseverfahren zur Untersuchung von PRX-Problemen, die durch die grundlegenden Fehlerbehebungsschritte nicht gelost werden.

### Diagnosebefehle

#### prx doctor

Die umfassende Gesundheitsprufung:

```bash
prx doctor
```

Die Ausgabe umfasst:
- Konfigurationsvalidierungsergebnisse
- Anbieter-Konnektivitatstests
- Systemabhangigkeitsprufungen
- Zusammenfassung der Ressourcennutzung

#### prx debug

Debug-Level-Logging fur detaillierte Operationsspuren aktivieren:

```bash
PRX_LOG=debug prx daemon
```

Oder in der Konfiguration setzen:

```toml
[observability]
log_level = "debug"
```

#### prx info

Systeminformationen anzeigen:

```bash
prx info
```

Zeigt:
- PRX-Version und Build-Informationen
- Betriebssystem und Architektur
- Konfigurierte Anbieter und deren Status
- Gedachtnis-Backend-Typ und -Grosse
- Plugin-Anzahl und -Status

### Log-Analyse

PRX-Logs sind strukturiertes JSON (wenn `log_format = "json"`). Wichtige Felder:

| Feld | Beschreibung |
|------|-------------|
| `level` | Log-Level (debug, info, warn, error) |
| `target` | Rust-Modulpfad |
| `session_id` | Zugehorige Sitzungs-ID |
| `provider` | Beteiligter LLM-Anbieter |
| `duration_ms` | Operationsdauer |
| `error` | Fehlerdetails (falls zutreffend) |

### Netzwerkdiagnostik

Anbieter-Konnektivitat testen:

```bash
# Anthropic-API testen
prx provider test anthropic

# Alle konfigurierten Anbieter testen
prx provider test --all

# Netzwerk aus der Sandbox prufen
prx sandbox test-network
```

### Leistungsprofiling

Den Metriken-Endpunkt aktivieren und Prometheus/Grafana fur die Leistungsanalyse verwenden:

```toml
[observability.metrics]
enabled = true
bind = "127.0.0.1:9090"
```

Wichtige zu uberwachende Metriken:
- `prx_llm_request_duration_seconds` -- LLM-Latenz
- `prx_sessions_active` -- gleichzeitige Sitzungen
- `prx_memory_usage_bytes` -- Speicherverbrauch

### Verwandte Seiten

- [Fehlerbehebungs-Ubersicht](/de/prx/troubleshooting/)
- [Observability](/de/prx/observability/)
- [Prometheus-Metriken](/de/prx/observability/#prometheus)
