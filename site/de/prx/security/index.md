---
title: Sicherheit
description: Ubersicht uber das PRX-Sicherheitsmodell mit Richtlinien-Engine, Sandbox, Geheimnisverwaltung und Bedrohungsmodell.
---
# Sicherheit

Sicherheit ist ein grundlegendes Anliegen in PRX. Als autonomes Agenten-Framework muss PRX sorgfaltig kontrollieren, welche Aktionen Agenten durchfuhren konnen, auf welche Daten sie zugreifen konnen und wie sie mit externen Systemen interagieren.

## Sicherheitsschichten

PRX implementiert Tiefenverteidigung durch mehrere Sicherheitsschichten:

| Schicht | Komponente | Zweck |
|---------|-----------|-------|
| Richtlinie | [Richtlinien-Engine](/de/prx/security/policy-engine) | Deklarative Regeln fur Werkzeugzugriff und Datenfluss |
| Isolation | [Sandbox](#sandbox) | Prozess-/Container-Isolation fur Werkzeugausfuhrung |
| Authentifizierung | [Pairing](/de/prx/security/policy-engine#pairing) | Gerate-Pairing und Identitatsuberprufung |
| Geheimnisse | [Geheimnisverwaltung](#secrets) | Sichere Speicherung fur API-Schlussel und Anmeldedaten |

## Konfiguration

```toml
[security]
sandbox_backend = "bubblewrap"  # "docker" | "firejail" | "bubblewrap" | "landlock" | "none"
require_tool_approval = true
max_tool_calls_per_turn = 10

[security.policy]
default_action = "deny"
```

## Bedrohungsmodell

Das [Bedrohungsmodell](#threat-model) von PRX berucksichtigt feindliche Eingaben, Prompt-Injection, Werkzeugmissbrauch und Datenexfiltration als primare Bedrohungsvektoren.

## Verwandte Seiten

- [Richtlinien-Engine](/de/prx/security/policy-engine)
- [Pairing](/de/prx/security/policy-engine#pairing)
- [Sandbox](#sandbox)
- [Geheimnisverwaltung](#secrets)
- [Bedrohungsmodell](#threat-model)

---

## Bedrohungsmodell {#threat-model}

Diese Seite dokumentiert das PRX-Bedrohungsmodell -- die Menge der berucksichtigten Bedrohungen, unsere Sicherheitsannahmen und die vorhandenen Gegenmassnahmen.

### Bedrohungskategorien

#### 1. Prompt-Injection

**Bedrohung**: Feindliche Inhalte in Benutzereingaben oder abgerufenen Daten manipulieren den Agenten dazu, unbeabsichtigte Aktionen auszufuhren.

**Gegenmassnahmen**:
- Werkzeugaufruf-Genehmigungs-Workflow
- Richtlinien-Engine beschrankt verfugbare Aktionen
- Eingabebereinigung fur bekannte Injektionsmuster

#### 2. Werkzeugmissbrauch

**Bedrohung**: Der Agent verwendet Werkzeuge auf unbeabsichtigte Weise (z.B. Lesen sensibler Dateien, unautorisierte Netzwerkanfragen).

**Gegenmassnahmen**:
- Sandbox-Isolation fur Werkzeugausfuhrung
- Richtlinien-Engine mit standardmassigem Verweigern
- Pro-Werkzeug-Ratenlimitierung
- Audit-Protokollierung aller Werkzeugaufrufe

#### 3. Datenexfiltration

**Bedrohung**: Sensible Daten aus dem lokalen System werden uber LLM-Kontext oder Werkzeugaufrufe an externe Dienste gesendet.

**Gegenmassnahmen**:
- Netzwerk-Allowlisting in der Sandbox
- Inhaltsfilterung fur sensible Muster (API-Schlussel, Passworter)
- Richtlinienregeln zur Beschrankung des Datenflusses

#### 4. Lieferkette

**Bedrohung**: Bosartige Plugins oder Abhangigkeiten kompromittieren den Agenten.

**Gegenmassnahmen**:
- WASM-Sandbox fur Plugins
- Plugin-Berechtigungsmanifeste
- Abhangigkeitsprufung (cargo audit)

### Sicherheitsannahmen

- Das Host-Betriebssystem ist vertrauenswurdig
- LLM-Anbieter gehen sicher mit API-Schlusseln um
- Der Benutzer ist verantwortlich fur die Uberprufung von Agentenaktionen, wenn eine Genehmigung erforderlich ist

### Schwachstellen melden

Wenn Sie eine Sicherheitslucke entdecken, melden Sie diese bitte an `soc@sylvode.org`.

### Verwandte Seiten

- [Sicherheitsubersicht](/de/prx/security/)
- [Richtlinien-Engine](/de/prx/security/policy-engine)
- [Sandbox](#sandbox)

---

## Sandbox {#sandbox}

Die PRX-Sandbox bietet Prozess- und Dateisystem-Isolation fur die Werkzeugausfuhrung. Wenn ein Agent ein Werkzeug aufruft, das externe Befehle ausfuhrt, stellt die Sandbox sicher, dass der Befehl in einer eingeschrankten Umgebung lauft.

### Sandbox-Backends

PRX unterstutzt mehrere Sandbox-Backends:

| Backend | Plattform | Isolationsgrad | Overhead |
|---------|-----------|----------------|----------|
| **Docker** | Linux, macOS | Vollstandiger Container | Hoch |
| **Bubblewrap** | Linux | Namespace + Seccomp | Niedrig |
| **Firejail** | Linux | Namespace + Seccomp | Niedrig |
| **Landlock** | Linux (5.13+) | Kernel-LSM | Minimal |
| **None** | Alle | Keine Isolation | Keine |

### Konfiguration

```toml
[security.sandbox]
backend = "bubblewrap"

[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"

[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp"]
readonly_paths = ["/usr", "/lib"]
```

### Funktionsweise

1. Agent fordert einen Werkzeugaufruf an (z.B. Shell-Befehlsausfuhrung)
2. Richtlinien-Engine pruft, ob der Aufruf erlaubt ist
3. Sandbox umschliesst die Ausfuhrung mit dem konfigurierten Backend
4. Das Werkzeug lauft mit eingeschranktem Dateisystem- und Netzwerkzugriff
5. Ergebnisse werden erfasst und an den Agenten zuruckgegeben

### Verwandte Seiten

- [Sicherheitsubersicht](/de/prx/security/)
- [Richtlinien-Engine](/de/prx/security/policy-engine)
- [Sitzungs-Worker](/de/prx/agent/runtime#session-worker)

---

## Geheimnisverwaltung {#secrets}

PRX bietet sichere Speicherung fur sensible Daten wie API-Schlussel, Tokens und Anmeldedaten. Geheimnisse werden im Ruhezustand verschlusselt und uber eine kontrollierte API abgerufen.

### Ubersicht

Das Geheimnissystem:

- Verschlusselt Geheimnisse im Ruhezustand mit AES-256-GCM
- Leitet Verschlusselungsschlussel von einem Master-Passwort oder System-Keyring ab
- Bietet Umgebungsvariablen-Injektion fur die Werkzeugausfuhrung
- Unterstutzt Geheimnis-Rotation und -Ablauf

### Speicherung

Geheimnisse werden in einer verschlusselten Datei unter `~/.local/share/prx/secrets.enc` gespeichert. Der Verschlusselungsschlussel wird abgeleitet von:

1. System-Keyring (bevorzugt, wenn verfugbar)
2. Master-Passwort (interaktive Eingabe)
3. Umgebungsvariable `PRX_MASTER_KEY` (fur Automatisierung)

### Konfiguration

```toml
[security.secrets]
store_path = "~/.local/share/prx/secrets.enc"
key_derivation = "argon2id"
auto_rotate_days = 90
```

### CLI-Befehle

```bash
prx secret set OPENAI_API_KEY      # Ein Geheimnis setzen (fordert zur Eingabe auf)
prx secret get OPENAI_API_KEY      # Ein Geheimnis abrufen
prx secret list                    # Geheimnisnamen auflisten (nicht die Werte)
prx secret delete OPENAI_API_KEY   # Ein Geheimnis loschen
prx secret rotate                  # Den Master-Schlussel rotieren
```

### Verwandte Seiten

- [Sicherheitsubersicht](/de/prx/security/)
- [Authentifizierung](/de/prx/auth/)
