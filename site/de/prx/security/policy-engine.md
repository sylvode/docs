---
title: Richtlinien-Engine
description: Deklarative Sicherheitsrichtlinien-Engine zur Steuerung des Agenten-Werkzeugzugriffs und Datenflusses in PRX.
---
# Richtlinien-Engine

Die Richtlinien-Engine ist ein deklaratives Regelsystem, das kontrolliert, welche Werkzeuge ein Agent verwenden kann, auf welche Dateien er zugreifen kann und welche Netzwerkanfragen er stellen kann. Richtlinien werden vor jedem Werkzeugaufruf evaluiert.

## Ubersicht

Richtlinien werden als Regeln mit Bedingungen und Aktionen definiert:

- **Erlauben-Regeln** -- bestimmte Operationen explizit erlauben
- **Verweigern-Regeln** -- bestimmte Operationen explizit blockieren
- **Standardaktion** -- wird angewendet, wenn keine Regel zutrifft (standardmassig Verweigern)

## Richtlinienformat

```toml
[security.policy]
default_action = "deny"

[[security.policy.rules]]
name = "allow-read-workspace"
action = "allow"
tools = ["fs_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-dirs"
action = "deny"
tools = ["fs_read", "fs_write"]
paths = ["/etc/**", "/root/**", "**/.ssh/**"]

[[security.policy.rules]]
name = "allow-http-approved-domains"
action = "allow"
tools = ["http_request"]
domains = ["api.github.com", "api.openai.com"]
```

## Regelauswertung

Regeln werden der Reihe nach ausgewertet. Die erste zutreffende Regel bestimmt die Aktion. Wenn keine Regel zutrifft, wird die Standardaktion angewendet.

## Eingebaute Richtlinien

PRX wird mit sinnvollen Standardrichtlinien ausgeliefert, die:

- Zugriff auf Systemverzeichnisse und sensible Dateien blockieren
- Explizite Genehmigung fur destruktive Operationen erfordern
- Netzwerkanfragen ratenlimitieren
- Alle Werkzeugausfuhrungen fur Audit protokollieren

## Verwandte Seiten

- [Sicherheitsubersicht](/de/prx/security/)
- [Sandbox](/de/prx/security/#sandbox)
- [Bedrohungsmodell](/de/prx/security/#threat-model)

---

## Gerate-Pairing {#pairing}

PRX verwendet ein Gerate-Pairing-Modell zur Authentifizierung von Agenteninstanzen und zur Vertrauensherstellung zwischen Nodes. Das Pairing stellt sicher, dass nur autorisierte Gerate sich mit dem Agenten verbinden und ihn steuern konnen.

### Ubersicht

Der Pairing-Prozess:

1. Eine eindeutige Gerateidentitat generieren (Ed25519-Schlusselpaar)
2. Offentliche Schlussel zwischen Controller und Agent austauschen
3. Identitat uber ein Challenge-Response-Protokoll verifizieren
4. Einen verschlusselten Kommunikationskanal einrichten

### Pairing-Ablauf

```
Controller                    Agent
    │                           │
    │──── Pairing-Anfrage ─────►│
    │                           │
    │◄─── Challenge ───────────│
    │                           │
    │──── Signierte Antwort ───►│
    │                           │
    │◄─── Pairing bestatigt ───│
```

### Konfiguration

```toml
[security.pairing]
require_pairing = true
max_paired_devices = 5
challenge_timeout_secs = 30
```

### Gepaarte Gerate verwalten

```bash
prx pair list          # Gepaarte Gerate auflisten
prx pair add           # Pairing-Ablauf starten
prx pair remove <id>   # Ein gepaartes Gerat entfernen
prx pair revoke-all    # Alle Pairings widerrufen
```

### Verwandte Seiten

- [Sicherheitsubersicht](/de/prx/security/)
- [Nodes](/de/prx/nodes/)
- [Geheimnisverwaltung](/de/prx/security/#secrets)

---

## Genehmigungs-Workflow {#approval}

Wenn die Sicherheitsrichtlinie eines Werkzeugs auf `"supervised"` gesetzt ist, pausiert PRX die Ausfuhrung und wartet auf menschliche Genehmigung, bevor der Werkzeugaufruf ausgefuhrt wird. Dies bietet eine kritische Sicherheitsschicht fur risikoreiche Operationen -- Shell-Befehle, Dateischreibvorgange, Netzwerkanfragen oder jede Aktion, die irreversible Folgen haben konnte.

### Ubersicht

Der Genehmigungs-Workflow befindet sich zwischen der Agentenschleife und der Werkzeugausfuhrung:

```
Agent Loop
    │
    ├── LLM gibt Werkzeugaufruf aus: shell("rm -rf /tmp/data")
    │
    ▼
┌───────────────────────────────────┐
│        Richtlinien-Engine         │
│                                   │
│  Werkzeug: "shell"               │
│  Richtlinie: "supervised"        │
│  Aktion: GENEHMIGUNG ERFORDERN   │
└───────────────┬───────────────────┘
                │
                ▼
┌───────────────────────────────────┐
│      Genehmigungsanfrage          │
│                                   │
│  Ausstehend...                   │
│  ├── Supervisor benachrichtigen   │
│  ├── Auf Antwort warten          │
│  └── Timeout nach N Sekunden     │
└───────────────┬───────────────────┘
                │
         ┌──────┴──────┐
         │             │
    ┌────▼────┐   ┌────▼────┐
    │Genehmigt│   │Abgelehnt│
    │         │   │         │
    │Werkzeug │   │ Fehler  │
    │ausfuhren│   │zuruckgeb│
    └─────────┘   └─────────┘
```

### Konfiguration

#### Werkzeugrichtlinien festlegen

Konfigurieren Sie, welche Werkzeuge eine Genehmigung erfordern, in `config.toml`:

```toml
[security.tool_policy]
# Standardrichtlinie fur alle Werkzeuge.
# "allow" -- sofort ausfuhren
# "deny" -- Ausfuhrung vollstandig blockieren
# "supervised" -- Genehmigung vor Ausfuhrung erfordern
default = "allow"

# Pro-Werkzeug-Richtlinienuberschreibungen.
[security.tool_policy.tools]
shell = "supervised"
file_write = "supervised"
http_request = "supervised"
git_operations = "allow"
memory_store = "allow"
browser = "deny"

# Gruppenebene-Richtlinien.
[security.tool_policy.groups]
sessions = "allow"
automation = "supervised"
```

#### Genehmigungseinstellungen

```toml
[security.approval]
# Wie lange auf eine Antwort gewartet wird, bevor ein Timeout eintritt (Sekunden).
timeout_secs = 300

# Aktion bei Timeout der Genehmigung: "deny" oder "allow".
# "deny" ist der sichere Standard -- unbeantwortete Anfragen werden abgelehnt.
on_timeout = "deny"

# Benachrichtigungskanal fur Genehmigungsanfragen.
# Der Supervisor wird uber diesen Kanal benachrichtigt.
notify_channel = "telegram"

# Supervisor-Benutzer-ID oder -Bezeichner.
# Nur dieser Benutzer kann Anfragen genehmigen oder ablehnen.
supervisor_id = "admin"

# Auto-Genehmigungs-Muster: Werkzeugaufrufe, die diesen Mustern entsprechen,
# werden automatisch ohne menschliches Eingreifen genehmigt.
# Mit Vorsicht verwenden.
[[security.approval.auto_approve]]
tool = "shell"
command_pattern = "^(ls|cat|head|tail|wc|grep|find|echo) "

[[security.approval.auto_approve]]
tool = "file_write"
path_pattern = "^/tmp/"
```

### Genehmigungsablauf

#### Schritt 1: Richtlinienuberprufung

Wenn der Agent einen Werkzeugaufruf ausgibt, evaluiert die Richtlinien-Engine diesen:

1. Pro-Werkzeug-Richtlinie prufen (`security.tool_policy.tools.<name>`)
2. Wenn keine Pro-Werkzeug-Richtlinie vorhanden, Gruppenrichtlinie prufen (`security.tool_policy.groups.<group>`)
3. Wenn keine Gruppenrichtlinie vorhanden, Standardrichtlinie verwenden (`security.tool_policy.default`)

Wenn die aufgeloste Richtlinie `"supervised"` ist, wird der Genehmigungsablauf ausgelost.

#### Schritt 2: Auto-Genehmigungs-Prufung

Bevor der Supervisor benachrichtigt wird, pruft PRX, ob die Anfrage einem `auto_approve`-Muster entspricht. Auto-Genehmigungs-Regeln verwenden Regex-Muster zum Abgleich von Werkzeugargumenten:

| Feld | Beschreibung |
|------|-------------|
| `tool` | Werkzeugname, fur den die Regel gilt |
| `command_pattern` | Regex-Muster, das gegen den Shell-Befehl abgeglichen wird (fur `shell`-Werkzeug) |
| `path_pattern` | Regex-Muster, das gegen Dateipfade abgeglichen wird (fur `file_write`, `file_read`) |
| `url_pattern` | Regex-Muster, das gegen URLs abgeglichen wird (fur `http_request`) |
| `args_pattern` | Regex-Muster, das gegen die vollstandigen JSON-Argumente abgeglichen wird |

Wenn eine Ubereinstimmung gefunden wird, wird die Anfrage automatisch genehmigt und die Ausfuhrung fahrt sofort fort. Dies ist nutzlich fur sichere, nur-lesende Befehle, die ubermassige Genehmigungs-Ermudung verursachen wurden.

#### Schritt 3: Benachrichtigung

Wenn keine Auto-Genehmigungs-Regel zutrifft, erstellt PRX eine Genehmigungsanfrage und benachrichtigt den Supervisor:

```
[GENEHMIGUNG ERFORDERLICH]

Werkzeug: shell
Argumente: {"command": "rm -rf /tmp/data"}
Sitzung: abc-123
Agent: default
Zeit: 2026-03-21 14:30:22 UTC

Antworten Sie mit:
  /approve -- den Werkzeugaufruf ausfuhren
  /deny -- den Werkzeugaufruf ablehnen
  /deny reason: <Erklarung> -- mit Begrundung ablehnen
```

Die Benachrichtigung wird uber den konfigurierten `notify_channel` gesendet. Unterstutzte Kanale:

| Kanal | Benachrichtigungsmethode |
|-------|------------------------|
| Telegram | Nachricht an den Chat des Supervisors |
| Discord | DM an den Supervisor |
| Slack | DM an den Supervisor |
| CLI | Terminal-Eingabeaufforderung (stdin) |
| E-Mail | E-Mail an konfigurierte Adresse |
| Webhook | HTTP POST an konfigurierte URL |

#### Schritt 4: Warten

Die Agentenschleife pausiert, wahrend auf die Antwort des Supervisors gewartet wird. Wahrend dieser Zeit:

- Der Agent kann keine Werkzeuge ausfuhren (der aktuelle Werkzeugaufruf blockiert)
- Andere Sitzungen laufen unabhangig weiter
- Die Genehmigungsanfrage hat eine eindeutige ID zur Nachverfolgung

#### Schritt 5: Auflosung

Der Supervisor antwortet mit einer der folgenden Optionen:

| Antwort | Auswirkung |
|---------|-----------|
| **Genehmigen** | Der Werkzeugaufruf wird normal ausgefuhrt und das Ergebnis an den Agenten zuruckgegeben |
| **Ablehnen** | Der Werkzeugaufruf wird abgelehnt und eine Fehlermeldung an den Agenten zuruckgegeben |
| **Ablehnen mit Begrundung** | Wie Ablehnen, aber die Begrundung wird in die Fehlermeldung aufgenommen, damit der Agent sich anpassen kann |
| **Timeout** | Die `on_timeout`-Aktion wird angewendet (Standard: Ablehnen) |

### Anfrage-Lebenszyklus

Jede Genehmigungsanfrage durchlauft diese Zustande:

```
PENDING → APPROVED → EXECUTED
       → DENIED
       → TIMED_OUT
       → CANCELLED (wenn die Sitzung vor der Auflosung endet)
```

| Zustand | Beschreibung |
|---------|-------------|
| `PENDING` | Wartet auf Supervisor-Antwort |
| `APPROVED` | Supervisor hat genehmigt, Werkzeug wird ausgefuhrt |
| `EXECUTED` | Werkzeugausfuhrung nach Genehmigung abgeschlossen |
| `DENIED` | Supervisor hat die Anfrage explizit abgelehnt |
| `TIMED_OUT` | Keine Antwort innerhalb von `timeout_secs` |
| `CANCELLED` | Sitzung wurde vor der Auflosung beendet |

### Genehmigungs-Schnittstellen

Im CLI-Modus erscheinen Genehmigungsanfragen als interaktive Terminal-Eingabeaufforderungen mit Werkzeugname, Argumenten und Risikostufe. Fur programmatischen Zugriff stellt PRX eine REST-API bereit:

```bash
# Ausstehende Anfragen auflisten / genehmigen / ablehnen
curl http://localhost:8080/api/approvals?status=pending
curl -X POST http://localhost:8080/api/approvals/{id}/approve
curl -X POST http://localhost:8080/api/approvals/{id}/deny \
  -d '{"reason": "Not permitted"}'
```

### Audit-Trail

Alle Genehmigungsentscheidungen werden im Aktivitatsprotokoll mit den Feldern aufgezeichnet: `request_id`, `tool`, `arguments`, `session_id`, `decision`, `decided_by`, `decided_at`, `reason` und `execution_result`. Zugriff uber `prx audit approvals --last 50` oder Export mit `--format json`.

### Sicherheitshinweise

- **Standard-Ablehnung bei Timeout** -- setzen Sie in der Produktion immer `on_timeout = "deny"`. Unbeantwortete Anfragen durchzulassen untergrabe den Zweck der Uberwachung.
- **Auto-Genehmigung mit Bedacht** -- zu breite Auto-Genehmigungs-Muster konnen den Genehmigungs-Workflow umgehen. Verwenden Sie spezifische Regex-Muster und uberprufen Sie sie regelmaessig.
- **Supervisor-Authentifizierung** -- stellen Sie sicher, dass der `notify_channel` den Supervisor authentifiziert. Ein kompromittierter Benachrichtigungskanal konnte unautorisierte Genehmigungen ermoglichen.
- **Ratenlimitierung** -- wenn ein Agent wiederholt Genehmigungsanfragen fur dieselbe Operation auslost, erwagen Sie, die Richtlinie fur dieses Werkzeug auf `"deny"` zu aktualisieren oder eine spezifischere Auto-Genehmigungs-Regel hinzuzufugen.
- **Multi-Supervisor** -- in Team-Bereitstellungen erwagen Sie die Konfiguration mehrerer Supervisoren. Jeder einzelne kann genehmigen oder ablehnen.

### Verwandte Seiten

- [Sicherheitsubersicht](/de/prx/security/)
- [Richtlinien-Engine](/de/prx/security/policy-engine)
- [Sandbox](/de/prx/security/#sandbox)
- [Audit-Protokollierung](#audit)
- [Werkzeuge-Ubersicht](/de/prx/tools/)

---

## Audit-Protokollierung {#audit}

PRX enthalt ein eingebautes Audit-Protokollierungssystem, das alle sicherheitsrelevanten Operationen aufzeichnet. Der `AuditLogger` verfolgt wer was, wann und ob es erfolgreich war -- und bietet einen manipulationssicheren Trail fur Compliance, Vorfallsreaktion und forensische Analyse.

### Ubersicht

Das Audit-System erfasst strukturierte Events fur jede sicherheitssensible Aktion:

- Authentifizierungsversuche (Erfolg und Misserfolg)
- Autorisierungsentscheidungen (Erlauben und Verweigern)
- Konfigurationsanderungen
- Werkzeugausfuhrungen und Sandbox-Events
- Gedachtniszugriff und -anderung
- Kanalverbindungen und -trennungen
- Evolutionsvorschlage und -anwendungen
- Plugin-Lebenszyklus-Events

Jedes Audit-Event enthalt einen Zeitstempel, Akteursidentitat, Aktionsbeschreibung, Zielressource und Ergebnis.

### Audit-Event-Struktur

Jedes Audit-Event ist ein strukturierter Datensatz mit folgenden Feldern:

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `timestamp` | `DateTime<Utc>` | Wann das Event auftrat (UTC, Nanosekunden-Prazision) |
| `event_id` | `String` | Eindeutiger Bezeichner fur das Event (UUIDv7, zeitlich geordnet) |
| `actor` | `Actor` | Wer die Aktion ausgefuhrt hat (Benutzer, Agent, System oder Plugin) |
| `action` | `String` | Was getan wurde (z.B. `auth.login`, `tool.execute`, `config.update`) |
| `target` | `String` | Die Ressource, auf die eingewirkt wurde (z.B. Sitzungs-ID, Konfigurationsschlussel, Dateipfad) |
| `outcome` | `Outcome` | Ergebnis: `success`, `failure` oder `denied` |
| `metadata` | `Map<String, Value>` | Zusatzlicher Kontext (IP-Adresse, Grund fur Verweigerung usw.) |
| `session_id` | `Option<String>` | Zugehorige Agenten-Sitzung, falls vorhanden |
| `severity` | `Severity` | Event-Schweregrad: `info`, `warning`, `critical` |

#### Akteurstypen

| Akteurstyp | Beschreibung | Beispiel |
|-----------|-------------|---------|
| `user` | Ein menschlicher Benutzer, identifiziert uber Kanal oder API-Auth | `user:telegram:123456789` |
| `agent` | Der PRX-Agent selbst | `agent:default` |
| `system` | Interne Systemprozesse (Cron, Evolution) | `system:evolution` |
| `plugin` | Ein WASM-Plugin | `plugin:my-plugin:v1.2.0` |

#### Aktionskategorien

Aktionen folgen einer punktgetrennten Namensraum-Konvention:

| Kategorie | Aktionen | Schweregrad |
|-----------|---------|------------|
| `auth.*` | `auth.login`, `auth.logout`, `auth.token_refresh`, `auth.pairing` | info / warning |
| `authz.*` | `authz.allow`, `authz.deny`, `authz.policy_check` | info / warning |
| `config.*` | `config.update`, `config.reload`, `config.hot_reload` | warning |
| `tool.*` | `tool.execute`, `tool.sandbox_escape_attempt`, `tool.timeout` | info / critical |
| `memory.*` | `memory.store`, `memory.recall`, `memory.delete`, `memory.compact` | info |
| `channel.*` | `channel.connect`, `channel.disconnect`, `channel.error` | info / warning |
| `evolution.*` | `evolution.propose`, `evolution.apply`, `evolution.rollback` | warning / critical |
| `plugin.*` | `plugin.load`, `plugin.unload`, `plugin.error`, `plugin.permission_denied` | info / warning |
| `session.*` | `session.create`, `session.terminate`, `session.timeout` | info |

### Konfiguration

```toml
[security.audit]
enabled = true
min_severity = "info"           # Minimaler Schweregrad: "info", "warning", "critical"

[security.audit.file]
enabled = true
path = "~/.local/share/prx/audit.log"
format = "jsonl"                # "jsonl" oder "csv"
max_size_mb = 100               # Rotation wenn Datei diese Grosse uberschreitet
max_files = 10                  # Bis zu 10 rotierte Dateien behalten
compress_rotated = true         # Rotierte Dateien mit gzip komprimieren

[security.audit.database]
enabled = false
backend = "sqlite"              # "sqlite" oder "postgres"
path = "~/.local/share/prx/audit.db"
retention_days = 90             # Events automatisch loschen, die alter als 90 Tage sind
```

### Konfigurationsreferenz

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `enabled` | `bool` | `true` | Audit-Protokollierung global aktivieren oder deaktivieren |
| `min_severity` | `String` | `"info"` | Minimaler Schweregrad fur die Aufzeichnung |
| `file.enabled` | `bool` | `true` | Audit-Events in eine Protokolldatei schreiben |
| `file.path` | `String` | `"~/.local/share/prx/audit.log"` | Pfad zur Audit-Protokolldatei |
| `file.format` | `String` | `"jsonl"` | Protokollformat: `"jsonl"` (ein JSON-Objekt pro Zeile) oder `"csv"` |
| `file.max_size_mb` | `u64` | `100` | Maximale Dateigrosse vor Rotation (MB) |
| `file.max_files` | `u32` | `10` | Anzahl der zu behaltenden rotierten Dateien |
| `file.compress_rotated` | `bool` | `true` | Rotierte Protokolldateien mit gzip komprimieren |
| `database.enabled` | `bool` | `false` | Audit-Events in eine Datenbank schreiben |
| `database.backend` | `String` | `"sqlite"` | Datenbank-Backend: `"sqlite"` oder `"postgres"` |
| `database.path` | `String` | `""` | Datenbankpfad (SQLite) oder Verbindungs-URL (PostgreSQL) |
| `database.retention_days` | `u64` | `90` | Events automatisch loschen, die alter als N Tage sind. 0 = dauerhaft behalten |

### Speicher-Backends

#### Datei (JSONL)

Das Standard-Backend schreibt ein JSON-Objekt pro Zeile in eine Protokolldatei. Dieses Format ist kompatibel mit Standard-Protokollanalyse-Werkzeugen (jq, grep, Elasticsearch-Ingest).

Beispiel-Protokolleintrag:

```json
{
  "timestamp": "2026-03-21T10:15:30.123456789Z",
  "event_id": "019520a8-1234-7000-8000-000000000001",
  "actor": {"type": "user", "id": "user:telegram:123456789"},
  "action": "tool.execute",
  "target": "shell:ls -la /tmp",
  "outcome": "success",
  "metadata": {"sandbox": "bubblewrap", "duration_ms": 45},
  "session_id": "sess_abc123",
  "severity": "info"
}
```

#### Datenbank (SQLite / PostgreSQL)

Das Datenbank-Backend speichert Events in einer strukturierten Tabelle mit Indizes auf `timestamp`, `actor`, `action` und `severity` fur effiziente Abfragen.

### Audit-Trails abfragen

#### CLI-Abfragen

```bash
# Letzte Audit-Events anzeigen
prx audit log --tail 50

# Nach Aktionskategorie filtern
prx audit log --action "auth.*" --last 24h

# Nach Schweregrad filtern
prx audit log --severity critical --last 7d

# Nach Akteur filtern
prx audit log --actor "user:telegram:123456789"

# Nach JSON exportieren
prx audit log --last 30d --format json > audit_export.json
```

#### Datenbankabfragen

Bei Verwendung des Datenbank-Backends konnen Sie direkt mit SQL abfragen:

```sql
-- Fehlgeschlagene Authentifizierungsversuche in den letzten 24 Stunden
SELECT * FROM audit_events
WHERE action LIKE 'auth.%'
  AND outcome = 'failure'
  AND timestamp > datetime('now', '-24 hours')
ORDER BY timestamp DESC;

-- Werkzeugausfuhrung durch einen bestimmten Benutzer
SELECT action, target, outcome, timestamp
FROM audit_events
WHERE actor_id = 'user:telegram:123456789'
  AND action LIKE 'tool.%'
ORDER BY timestamp DESC
LIMIT 100;

-- Zusammenfassung kritischer Events
SELECT action, COUNT(*) as count
FROM audit_events
WHERE severity = 'critical'
  AND timestamp > datetime('now', '-7 days')
GROUP BY action
ORDER BY count DESC;
```

### Compliance

Das Audit-Protokollierungssystem ist darauf ausgelegt, Compliance-Anforderungen zu unterstutzen:

- **Unveranderlichkeit** -- Protokolldateien sind nur zum Anhangen; rotierte Dateien konnen mit Prufsummen auf Integritat gepruft werden
- **Vollstandigkeit** -- alle sicherheitsrelevanten Operationen werden standardmassig auf `info`-Ebene protokolliert
- **Aufbewahrung** -- konfigurierbare Aufbewahrungsfristen mit automatischer Rotation und Loschung
- **Nichtabstreitbarkeit** -- jedes Event enthalt eine Akteursidentitat und einen Zeitstempel
- **Verfugbarkeit** -- doppelte Ausgabe (Datei + Datenbank) stellt sicher, dass keine Events verloren gehen, wenn ein Backend ausfallt

#### Empfohlene Einstellungen fur Compliance

```toml
[security.audit]
enabled = true
min_severity = "info"

[security.audit.file]
enabled = true
format = "jsonl"
max_size_mb = 500
max_files = 50
compress_rotated = true

[security.audit.database]
enabled = true
backend = "postgres"
path = "postgresql://audit_user:password@localhost/prx_audit"
retention_days = 365
```

### Leistung

Der Audit-Logger ist fur minimalen Overhead konzipiert:

- Events werden asynchron uber einen begrenzten Kanal geschrieben (Standardkapazitat: 10.000 Events)
- Dateischreibvorgange werden gepuffert und periodisch geleert (jede 1 Sekunde oder alle 100 Events)
- Datenbankschreibvorgange werden gebundelt (Standard-Batchgrosse: 50 Events)
- Wenn der Event-Kanal voll ist, werden Events mit einem Warnungszahler verworfen (blockiert niemals die Haupt-Agentenschleife)

### Einschrankungen

- Das Datei-Backend bietet keine eingebaute Manipulationserkennung (erwagen Sie externes Integritatsuberwachung fur Hochsicherheitsbereitstellungen)
- Audit-Events von Plugin-Code werden vom Host protokolliert; Plugins konnen das Audit-System nicht umgehen
- Das CSV-Format unterstutzt keine verschachtelten Metadatenfelder (verwenden Sie JSONL fur volle Wiedergabetreue)
- Datenbank-Aufbewahrungsbereinigung lauft einmal pro Stunde; Events konnen geringfugig uber den konfigurierten Aufbewahrungszeitraum hinaus bestehen bleiben

### Verwandte Seiten

- [Sicherheitsubersicht](/de/prx/security/)
- [Richtlinien-Engine](/de/prx/security/policy-engine) -- Autorisierungsentscheidungen, die Audit-Events erzeugen
- [Sandbox](/de/prx/security/#sandbox) -- Werkzeugausfuhrungs-Isolation
- [Bedrohungsmodell](/de/prx/security/#threat-model) -- Sicherheitsarchitektur und Vertrauensgrenzen
