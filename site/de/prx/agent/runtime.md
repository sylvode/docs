---
title: Agenten-Laufzeitarchitektur
description: Überblick über die PRX-Agenten-Laufzeit, einschließlich Ausführungsmodell, Prozessisolierung und Lebenszyklusverwaltung.
---
# Agenten-Laufzeitarchitektur

Die PRX-Agenten-Laufzeit ist die zentrale Ausführungs-Engine, die alles autonome Agentenverhalten antreibt. Sie verwaltet den Lebenszyklus von Agentensitzungen, koordiniert den Werkzeug-Dispatch, behandelt Streaming-Antworten und erzwingt Ressourcenlimits.

## Architekturübersicht

Die Laufzeit basiert auf einer ereignisgesteuerten Architektur, bei der jede Agentensitzung in einem isolierten Ausführungskontext läuft. Die Hauptkomponenten sind:

- **Session Manager** -- erstellt und verfolgt aktive Agentensitzungen
- **Agenten-Schleife** -- die zentrale Dispatch-Schleife, die LLM-Antworten verarbeitet und Werkzeugaufrufe ausführt
- **Gedächtnisschicht** -- bietet Kontextabruf und Kompaktierung über Runden hinweg
- **Werkzeugregistrierung** -- verwaltet verfügbare Werkzeuge und deren Berechtigungsrichtlinien

```
┌─────────────────────────────────────────┐
│              Session Manager             │
│  ┌───────────┐  ┌───────────┐           │
│  │ Session A  │  │ Session B  │  ...     │
│  │ ┌───────┐  │  │ ┌───────┐  │         │
│  │ │ Loop  │  │  │ │ Loop  │  │         │
│  │ │ Memory│  │  │ │ Memory│  │         │
│  │ │ Tools │  │  │ │ Tools │  │         │
│  │ └───────┘  │  │ └───────┘  │         │
│  └───────────┘  └───────────┘           │
└─────────────────────────────────────────┘
```

## Ausführungsmodell

Jede Agentensitzung folgt einem Anfrage-Antwort-Zyklus:

1. **Benutzereingabe empfangen** -- Textnachricht, Werkzeugergebnis oder Systemereignis
2. **Kontext aufbauen** -- System-Prompt, Gedächtnis und Gesprächsverlauf zusammenstellen
3. **LLM-Inferenz** -- Antwort vom konfigurierten Anbieter streamen
4. **Werkzeug-Dispatch** -- wenn das LLM Werkzeugaufrufe ausgibt, diese in der Sandbox ausführen
5. **Schleife oder Rückgabe** -- Schleife fortsetzen, wenn Werkzeuge aufgerufen wurden, oder endgültige Antwort zurückgeben

## Konfiguration

Das Laufzeitverhalten kann in `config.toml` angepasst werden:

```toml
[agent]
max_turns = 50
max_tool_calls_per_turn = 10
session_timeout_secs = 3600
stream_buffer_size = 64

[agent.limits]
max_concurrent_sessions = 8
max_memory_mb = 512
```

## Prozessisolierung

Agentensitzungen können optional in separaten Prozessen für Fehlerisolierung laufen. Siehe [Session Worker](#session-worker) für Details zum prozessisolierten Ausführungsmodell.

## Verwandte Seiten

- [Agenten-Schleife](#loop) -- Werkzeug-Dispatch, Streaming, Gedächtnisabruf
- [Sub-Agenten](#subagents) -- Erzeugung von Kind-Agenten mit Nebenläufigkeitskontrolle
- [Session Worker](#session-worker) -- Prozessisolierte Sitzungsausführung

---

## Agenten-Schleife {#loop}

Die Agenten-Schleife ist der zentrale Ausführungszyklus, der jede PRX-Agentensitzung antreibt. Jede Iteration verarbeitet eine LLM-Antwort, dispatcht Werkzeugaufrufe, verwaltet das Gedächtnis und entscheidet, ob fortgefahren oder eine endgültige Antwort zurückgegeben wird.

### Schleifenlebenszyklus

```
User Message
    │
    ▼
┌─────────────┐
│ Build Context│──── Memory Recall
└──────┬──────┘
       ▼
┌─────────────┐
│ LLM Inference│──── Streaming Response
└──────┬──────┘
       ▼
┌─────────────┐
│ Parse Output │──── Tool Calls / Text
└──────┬──────┘
       ▼
   Tool Calls?
   ├── Yes ──→ Execute Tools ──→ Loop Again
   └── No  ──→ Return Response
```

### Werkzeug-Dispatch

Wenn die LLM-Antwort Werkzeugaufrufe enthält, führt die Schleife folgende Schritte aus:

1. Validiert jeden Werkzeugaufruf gegen die Sicherheitsrichtlinie
2. Führt genehmigte Aufrufe aus (potenziell parallel)
3. Sammelt die Ergebnisse und gibt sie an das LLM zurück
4. Setzt die Schleife für den nächsten Inferenzschritt fort

### Streaming

PRX streamt LLM-Antworten Token für Token an den Client und puffert gleichzeitig zur Werkzeugaufruf-Erkennung. Die Streaming-Pipeline unterstützt:

- Echtzeit-Token-Weiterleitung an CLI- oder WebSocket-Clients
- Gegendruck-Behandlung bei langsamen Clients
- Ordnungsgemäßer Abbruch über Ctrl+C oder API-Signale

### Gedächtnisabruf

Vor jedem LLM-Aufruf ruft die Schleife relevanten Kontext aus dem Gedächtnissystem ab:

- Letzte Gesprächsrunden (gleitendes Fenster)
- Semantische Suchergebnisse aus dem Embedding-Speicher
- Angeheftete Fakten und Benutzerpräferenzen

### Kontextkompaktierung

Wenn das Gespräch das Kontextfenster des Modells überschreitet, löst die Schleife eine Kompaktierung aus:

1. Ältere Runden in eine komprimierte Darstellung zusammenfassen
2. Werkzeugaufruf-Ergebnisse beibehalten, die noch referenziert werden
3. System-Prompt und angeheftete Erinnerungen intakt halten

### Konfiguration

```toml
[agent.loop]
max_iterations = 50
parallel_tool_calls = true
compaction_threshold_tokens = 80000
compaction_strategy = "summarize"  # or "truncate"
```

### Verwandte Seiten

- [Agenten-Laufzeit](/de/prx/agent/runtime) -- Architekturübersicht
- [Sub-Agenten](#subagents) -- Erzeugung von Kind-Agenten
- [Gedächtnissystem](/de/prx/memory/) -- Gedächtnis-Backends und Abruf

---

## Sub-Agenten {#subagents}

PRX unterstützt die Erzeugung von Sub-Agenten (Kind-Agenten) innerhalb einer laufenden Agentensitzung. Dies ermöglicht parallele Aufgabenzerlegung, bei der ein Eltern-Agent Arbeit an spezialisierte Kinder delegiert, die nebenläufig ausgeführt werden.

### Überblick

Sub-Agenten sind leichtgewichtige Agenteninstanzen, die:

- Die Anbieterkonfiguration und Anmeldedaten des Eltern-Agenten teilen
- Ihren eigenen Gesprächsverlauf und Gedächtnisbereich haben
- Innerhalb der Sandbox-Richtlinie des Eltern-Agenten ausgeführt werden
- Ergebnisse an den Eltern-Agenten zurückmelden, wenn sie fertig sind

### Erzeugungsmodell

Ein Eltern-Agent kann Sub-Agenten über das eingebaute `spawn_agent`-Werkzeug erzeugen. Jedes Kind erhält:

- Eine Aufgabenbeschreibung (System-Prompt-Überschreibung)
- Eine optionale Menge erlaubter Werkzeuge (Teilmenge der Werkzeuge des Eltern-Agenten)
- Ein maximales Runden-Budget

```
Parent Agent
  ├── Sub-agent 1 (research task)
  ├── Sub-agent 2 (code generation)
  └── Sub-agent 3 (validation)
```

### Nebenläufigkeitslimits

Um Ressourcenerschöpfung zu verhindern, erzwingt PRX Nebenläufigkeitslimits:

```toml
[agent.subagents]
max_concurrent = 4
max_depth = 3
max_total_spawns = 20
child_timeout_secs = 300
```

- **max_concurrent** -- maximale Anzahl gleichzeitig laufender Kind-Agenten
- **max_depth** -- maximale Verschachtelungstiefe (Sub-Agenten, die Sub-Agenten erzeugen)
- **max_total_spawns** -- Gesamtes Erzeugungsbudget pro Stammsitzung
- **child_timeout_secs** -- Timeout für die individuelle Kind-Ausführung

### Tiefenkontrolle

Jeder Sub-Agent verfolgt seine Tiefenebene. Wenn die maximale Tiefe erreicht ist, wird das `spawn_agent`-Werkzeug aus den verfügbaren Werkzeugen des Kindes entfernt, was weitere Verschachtelung verhindert.

### Ergebnisaggregation

Wenn alle Kinder fertig sind, werden ihre Ergebnisse gesammelt und dem Eltern-Agenten als Werkzeugaufruf-Ergebnisse präsentiert. Der Eltern-Agent kann dann die Ausgaben zu einer endgültigen Antwort zusammenfassen.

### Verwandte Seiten

- [Agenten-Laufzeit](/de/prx/agent/runtime) -- Architekturübersicht
- [Agenten-Schleife](#loop) -- Zentraler Ausführungszyklus
- [Session Worker](#session-worker) -- Prozessisolierung

---

## Session Worker {#session-worker}

Der Session Worker bietet Prozessebenen-Isolierung für Agentensitzungen. Anstatt alle Sitzungen in einem einzigen Prozess auszuführen, kann PRX dedizierte Worker-Prozesse erzeugen, die Fehler eindämmen und Ressourcenlimits auf Betriebssystemebene erzwingen.

### Motivation

Prozessisolierung bietet mehrere Vorteile:

- **Fehlereindämmung** -- ein Absturz in einer Sitzung beeinträchtigt nicht die anderen
- **Ressourcenlimits** -- Erzwingung von Pro-Sitzung-Speicher- und CPU-Limits über cgroups oder OS-Mechanismen
- **Sicherheitsgrenze** -- Sitzungen mit unterschiedlichen Vertrauensstufen laufen in separaten Adressräumen
- **Ordnungsgemäße Degradation** -- der Hauptprozess kann fehlgeschlagene Worker neu starten

### Architektur

```
┌──────────────┐
│  Main Process │
│  (Supervisor) │
│               │
│  ┌──────────┐ │    ┌─────────────┐
│  │ Session A ├─┼───►│ Worker Proc │
│  └──────────┘ │    └─────────────┘
│  ┌──────────┐ │    ┌─────────────┐
│  │ Session B ├─┼───►│ Worker Proc │
│  └──────────┘ │    └─────────────┘
└──────────────┘
```

Der Hauptprozess fungiert als Supervisor und kommuniziert mit Workern über IPC (Unix-Domain-Sockets oder Pipes).

### Kommunikationsprotokoll

Worker kommunizieren mit dem Supervisor über ein längen-präfixiertes JSON-Protokoll über den IPC-Kanal:

1. **Spawn** -- Supervisor sendet Sitzungskonfiguration an den Worker
2. **Nachrichten** -- bidirektionales Streaming von Benutzer-/Agenten-Nachrichten
3. **Heartbeat** -- periodische Gesundheitsprüfungen
4. **Shutdown** -- ordnungsgemäßes Beendigungssignal

### Konfiguration

```toml
[agent.worker]
enabled = false
ipc_socket_dir = "/tmp/prx-workers"
heartbeat_interval_secs = 10
max_restart_attempts = 3
```

### Ressourcenlimits

Unter Linux kann der Session Worker cgroup-basierte Ressourcenlimits anwenden:

```toml
[agent.worker.limits]
memory_limit_mb = 256
cpu_shares = 512
```

### Verwandte Seiten

- [Agenten-Laufzeit](/de/prx/agent/runtime) -- Architekturübersicht
- [Agenten-Schleife](#loop) -- Zentraler Ausführungszyklus
- [Sicherheits-Sandbox](/de/prx/security/#sandbox) -- Sandbox-Backends

---

## Laufzeit-Backends {#runtime-backends}

PRX unterstützt mehrere Ausführungs-Backends zum Ausführen von Werkzeugen, Befehlen und externen Prozessen. Das Laufzeit-Subsystem abstrahiert die Ausführungsumgebung hinter dem `RuntimeAdapter`-Trait, sodass Sie zwischen lokaler Prozessausführung, Docker-Containern und WebAssembly-Sandboxen wechseln können, ohne Ihre Agentenkonfiguration zu ändern.

### Überblick

Wenn ein Agent ein Werkzeug ausführt, das einen externen Befehl erfordert (Shell-Skripte, MCP-Server, Skill-Integrationen), bestimmt das Laufzeit-Backend, wie dieser Befehl ausgeführt wird:

| Backend | Isolierung | Overhead | Anwendungsfall |
|---------|-----------|----------|----------|
| **Native** | Prozessebene | Minimal | Entwicklung, vertrauenswürdige Umgebungen |
| **Docker** | Containerebene | Moderat | Produktion, nicht vertrauenswürdige Werkzeuge, Reproduzierbarkeit |
| **WASM** | Sandbox-Ebene | Gering | Portable Skills, maximale Isolierung, Plugin-System |

```
Agent Loop
    │
    ├── Tool Call: "shell" with command "ls -la"
    │
    ▼
┌───────────────────────────────────┐
│         RuntimeAdapter            │
│  ┌─────────┬─────────┬─────────┐ │
│  │ Native  │ Docker  │  WASM   │ │
│  │ Runtime │ Runtime │ Runtime │ │
│  └────┬────┴────┬────┴────┬────┘ │
└───────┼─────────┼─────────┼──────┘
        │         │         │
   ┌────▼────┐ ┌──▼───┐ ┌──▼────┐
   │ Process │ │ ctr  │ │ wasmr │
   │ spawn   │ │ exec │ │ exec  │
   └─────────┘ └──────┘ └───────┘
```

### RuntimeAdapter-Trait

Alle Backends implementieren den `RuntimeAdapter`-Trait:

```rust
#[async_trait]
pub trait RuntimeAdapter: Send + Sync {
    async fn execute(&self, command: &str, args: &[String],
        env: &HashMap<String, String>, working_dir: Option<&Path>,
        timeout: Duration) -> Result<ExecutionOutput>;
    async fn is_available(&self) -> bool;
    fn name(&self) -> &str;
}
```

`ExecutionOutput` enthält `stdout`, `stderr`, `exit_code` und `duration`.

### Konfiguration

Wählen und konfigurieren Sie das Laufzeit-Backend in `config.toml`:

```toml
[runtime]
# Backend selection: "native" | "docker" | "wasm" | "auto"
backend = "auto"

# Global execution timeout (can be overridden per-tool).
default_timeout_secs = 60

# Maximum output size captured from stdout/stderr.
max_output_bytes = 1048576  # 1 MB

# Environment variable whitelist. Only these variables are
# passed to child processes (all backends).
env_whitelist = ["PATH", "HOME", "TERM", "LANG", "USER"]
```

#### Auto-Erkennung

Wenn `backend = "auto"`, wählt PRX die Laufzeit basierend auf der Verfügbarkeit:

1. Wenn Docker läuft und erreichbar ist, Docker verwenden
2. Wenn eine WASM-Laufzeit verfügbar ist, WASM für kompatible Werkzeuge verwenden
3. Fallback auf Native

Die Auto-Erkennung läuft einmal beim Start und protokolliert das ausgewählte Backend.

### Native-Laufzeit

Die Native-Laufzeit erzeugt Befehle als lokale Kindprozesse mit `tokio::process::Command`. Sie ist das einfachste und schnellste Backend ohne zusätzliche Abhängigkeiten.

#### Konfiguration

```toml
[runtime]
backend = "native"

[runtime.native]
# Shell to use for command execution.
shell = "/bin/bash"

# Additional environment variables to set.
[runtime.native.env]
RUSTFLAGS = "-D warnings"
```

#### Eigenschaften

| Eigenschaft | Wert |
|------------|-------|
| Isolierung | Nur Prozessebene (erbt Benutzerberechtigungen) |
| Startzeit | < 10ms |
| Dateisystemzugriff | Vollständig (begrenzt durch Benutzerberechtigungen und Sandbox) |
| Netzwerkzugriff | Vollständig (begrenzt durch Sandbox) |
| Abhängigkeiten | Keine |
| Plattform | Alle (Linux, macOS, Windows) |

#### Sicherheitshinweise

Die Native-Laufzeit bietet keine Isolierung über Standard-Unix-Prozessgrenzen hinaus. Befehle laufen mit denselben Berechtigungen wie der PRX-Prozess. Kombinieren Sie immer mit dem [Sandbox-Subsystem](/de/prx/security/#sandbox), wenn Sie nicht vertrauenswürdige Befehle ausführen:

```toml
[runtime]
backend = "native"

[security.sandbox]
backend = "bubblewrap"
allow_network = false
writable_paths = ["/tmp"]
```

### Docker-Laufzeit

Die Docker-Laufzeit führt Befehle in kurzlebigen Containern aus. Jede Ausführung erstellt einen neuen Container, führt den Befehl aus, erfasst die Ausgabe und zerstört den Container.

#### Konfiguration

```toml
[runtime]
backend = "docker"

[runtime.docker]
image = "debian:bookworm-slim"
socket = "/var/run/docker.sock"
memory_limit = "256m"
cpu_limit = "1.0"
pids_limit = 100
network = "none"          # "none" | "bridge" | "host"
mount_workspace = true
workspace_mount_path = "/workspace"
auto_pull = true
auto_remove = true
```

Die Startzeit beträgt 500ms-2s abhängig vom Image. Der Dateisystemzugriff ist auf den Container plus explizit gemountete Volumes beschränkt.

#### Sicherheit

Die Docker-Laufzeit bietet standardmäßig starke Isolierung: Netzwerkisolierung (`network = "none"`), Ressourcenlimits (Speicher/CPU/PID), schreibgeschütztes Rootdateisystem, kein privilegierter Modus und automatische Container-Entfernung nach der Ausführung. Pro-Werkzeug-Image-Überschreibungen werden über `[runtime.docker.tool_images]` unterstützt.

### WASM-Laufzeit

Die WASM (WebAssembly)-Laufzeit führt Werkzeuge aus, die zu `.wasm`-Modulen kompiliert wurden. WASM bietet portable, sandboxed Ausführung mit feinkörniger Fähigkeitskontrolle über WASI (WebAssembly System Interface).

#### Konfiguration

```toml
[runtime]
backend = "wasm"

[runtime.wasm]
# WASM runtime engine: "wasmtime" | "wasmer"
engine = "wasmtime"

# Directory containing .wasm modules.
module_path = "~/.local/share/prx/wasm/"

# WASI capabilities granted to WASM modules.
[runtime.wasm.capabilities]
filesystem_read = ["/workspace"]
filesystem_write = ["/tmp"]
network = false
env_vars = ["HOME", "USER"]

# Maximum execution time for a single WASM call.
timeout_secs = 30

# Maximum memory allocation for WASM modules.
max_memory_mb = 128
```

#### Eigenschaften

| Eigenschaft | Wert |
|------------|-------|
| Isolierung | WASM-Sandbox (fähigkeitsbasiert) |
| Startzeit | 10-50ms |
| Dateisystemzugriff | Nur WASI-vorgeöffnete Verzeichnisse |
| Netzwerkzugriff | Konfigurierbar über WASI |
| Abhängigkeiten | `wasmtime` oder `wasmer` Laufzeit (bedingte Kompilierung) |
| Plattform | Alle (WASM ist plattformunabhängig) |

#### Bedingte Kompilierung

Die WASM-Laufzeit wird bedingt hinter einem Feature-Flag kompiliert:

```bash
# Build PRX with WASM support
cargo build --release --features wasm-runtime
```

Ohne das Feature-Flag ist das WASM-Backend nicht verfügbar und `backend = "auto"` wird es überspringen.

#### Plugin-System

Die WASM-Laufzeit treibt PRXs Plugin-System an. Skills, die als `.wasm`-Module verteilt werden, können dynamisch geladen werden, ohne nativem Code zu vertrauen. Registrieren Sie WASM-Werkzeuge in `config.toml` unter `[tools.custom.<name>]` mit `type = "wasm"` und einem `module`-Pfad.

### Factory-Funktion

PRX verwendet eine Factory-Funktion (`create_runtime`), um das Backend beim Start auszuwählen. Sie ordnet den konfigurierten `backend`-String der entsprechenden `RuntimeAdapter`-Implementierung zu und validiert, dass das Backend verfügbar ist (z.B. Docker-Daemon läuft, WASM-Engine kompiliert).

### Vergleichsmatrix

| Merkmal | Native | Docker | WASM |
|---------|--------|--------|------|
| Einrichtungskomplexität | Keine | Docker-Daemon | Feature-Flag + Module |
| Startlatenz | < 10ms | 500ms - 2s | 10-50ms |
| Isolierungsstärke | Gering | Hoch | Hoch |
| Ressourcenkontrolle | OS-Limits | cgroups | WASM-Speicherlimits |
| Netzwerkisolierung | Über Sandbox | Eingebaut | WASI-Fähigkeit |
| Dateisystemisolierung | Über Sandbox | Eingebaut | WASI-Vorgeöffnete |
| Portabilität | Plattform-nativ | OCI-Images | Plattformunabhängig |
| Werkzeugkompatibilität | Alle | Alle (mit Image) | Nur WASM-kompiliert |

### Sicherheitshinweise

- Das Laufzeit-Backend ist eine Verteidigungsschicht, kein Ersatz für die [Sandbox](/de/prx/security/#sandbox). Beide Systeme arbeiten zusammen -- die Laufzeit stellt die Ausführungsumgebung bereit, die Sandbox fügt OS-Level-Beschränkungen hinzu.
- Die Docker-Laufzeit erfordert Zugriff auf den Docker-Socket, der selbst eine privilegierte Ressource ist. Führen Sie PRX unter einem dedizierten Dienstkonto aus.
- WASM-Module haben keine implizite Autorität. Jede Fähigkeit (Dateisystem, Netzwerk, Umgebung) muss explizit gewährt werden.
- Die `env_whitelist`-Einstellung gilt für alle Backends. API-Schlüssel und Geheimnisse werden niemals an Werkzeugausführungsumgebungen übergeben.

### Verwandte Seiten

- [Agenten-Laufzeitarchitektur](/de/prx/agent/runtime)
- [Sandbox](/de/prx/security/#sandbox)
- [Skillforge](/de/prx/tools/integrations#skillforge)
- [Session Worker](#session-worker)
- [Werkzeugübersicht](/de/prx/tools/)

---

## Multimodale Inhaltsverarbeitung {#multimodal}

PRX unterstützt multimodale Inhalte -- Bilder, Audio und Video -- über seine Kanäle und LLM-Anbieter hinweg. Das multimodale Subsystem behandelt Inhaltstyperkennung, Formattranskodierung, Größenerzwingung und Fähigkeitsabstimmung zwischen Kanälen und Anbietern.

### Überblick

Wenn ein Benutzer einen Medienanhang (Foto, Sprachnachricht, Dokument) über einen Kanal sendet, führt die multimodale Pipeline folgende Schritte aus:

1. **Erkennung** des Inhaltstyps durch Magic Bytes und Dateierweiterung
2. **Validierung** des Inhalts gegen Größen- und Formatbeschränkungen
3. **Transkodierung** des Inhalts, wenn der Zielanbieter das Quellformat nicht unterstützt
4. **Weiterleitung** des Inhalts an den LLM-Anbieter als Teil des Gesprächskontexts
5. **Verarbeitung** von Medien in der Antwort, wenn der Anbieter Bilder oder Audio generiert

```
Channel Input                    Provider Output
  │                                  │
  ▼                                  ▼
┌──────────────┐              ┌──────────────┐
│ Content Type │              │ Response     │
│ Detection    │              │ Media        │
└──────┬───────┘              └──────┬───────┘
       │                             │
       ▼                             ▼
┌──────────────┐              ┌──────────────┐
│ Validation   │              │ Transcoding  │
│ & Limits     │              │ (if needed)  │
└──────┬───────┘              └──────┬───────┘
       │                             │
       ▼                             ▼
┌──────────────┐              ┌──────────────┐
│ Transcoding  │              │ Channel      │
│ (if needed)  │              │ Delivery     │
└──────┬───────┘              └──────────────┘
       │
       ▼
┌──────────────┐
│ Provider     │
│ Dispatch     │
└──────────────┘
```

### Unterstützte Inhaltstypen

#### Bilder

| Format | Erkennung | An Anbieter senden | Vom Anbieter empfangen |
|--------|-----------|-------------------|----------------------|
| JPEG | Magic Bytes `FF D8 FF` | Ja | Ja |
| PNG | Magic Bytes `89 50 4E 47` | Ja | Ja |
| GIF | Magic Bytes `47 49 46` | Ja (erstes Bild) | Nein |
| WebP | RIFF-Header + `WEBP` | Ja | Ja |
| BMP | Magic Bytes `42 4D` | Transkodiert zu PNG | Nein |
| TIFF | Magic Bytes `49 49` oder `4D 4D` | Transkodiert zu PNG | Nein |
| SVG | XML-Erkennung | Gerastert zu PNG | Nein |

#### Audio

| Format | Erkennung | Transkription | Anbietereingabe |
|--------|-----------|--------------|----------------|
| OGG/Opus | OGG-Header | Ja (über STT) | Transkribierter Text |
| MP3 | ID3/Sync-Header | Ja (über STT) | Transkribierter Text |
| WAV | RIFF + `WAVE` | Ja (über STT) | Transkribierter Text |
| M4A/AAC | ftyp-Box | Ja (über STT) | Transkribierter Text |
| WebM | EBML-Header | Ja (über STT) | Transkribierter Text |

#### Video

| Format | Erkennung | Verarbeitung |
|--------|-----------|------------|
| MP4 | ftyp-Box | Schlüsselbilder + Audiospur extrahieren |
| WebM | EBML-Header | Schlüsselbilder + Audiospur extrahieren |
| MOV | ftyp-Box | Schlüsselbilder + Audiospur extrahieren |

Videodateien werden in Schlüsselbilder und eine Audiospur zerlegt. Die Schlüsselbilder werden als Bilder gesendet und das Audio wird transkribiert.

### Inhaltstyperkennung

Die Erkennung verwendet einen Zwei-Phasen-Ansatz:

1. **Magic Bytes** -- die ersten 16 Bytes der Datei werden gegen bekannte Signaturen geprüft
2. **Dateierweiterung** -- wenn Magic Bytes nicht eindeutig sind, wird die Dateierweiterung als Fallback verwendet
3. **MIME-Typ-Header** -- bei über HTTP empfangenen Inhalten wird der `Content-Type`-Header konsultiert

Das Erkennungsergebnis bestimmt, welche Verarbeitungspipeline den Inhalt behandelt.

### Konfiguration

```toml
[multimodal]
enabled = true

[multimodal.images]
max_size_bytes = 20_971_520      # 20 MB
max_resolution = "4096x4096"     # maximum width x height
auto_resize = true               # resize images exceeding max_resolution
resize_quality = 85              # JPEG quality for resized images (1-100)
strip_exif = true                # remove EXIF metadata for privacy

[multimodal.audio]
max_size_bytes = 26_214_400      # 25 MB
max_duration_secs = 300          # 5 minutes
stt_provider = "whisper"         # "whisper", "deepgram", or "provider" (use LLM provider's STT)
stt_model = "whisper-1"
stt_language = "auto"            # "auto" for language detection, or ISO 639-1 code

[multimodal.video]
max_size_bytes = 104_857_600     # 100 MB
max_duration_secs = 120          # 2 minutes
keyframe_interval_secs = 5       # extract one keyframe every 5 seconds
max_keyframes = 20               # maximum keyframes to extract
extract_audio = true             # transcribe audio track
```

### Konfigurationsreferenz

#### Bilder

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `max_size_bytes` | `u64` | `20971520` | Maximale Bilddateigröße (20 MB) |
| `max_resolution` | `String` | `"4096x4096"` | Maximale Bildabmessungen (BxH) |
| `auto_resize` | `bool` | `true` | Übergroße Bilder automatisch skalieren |
| `resize_quality` | `u8` | `85` | JPEG-Qualität für skalierte Bilder (1--100) |
| `strip_exif` | `bool` | `true` | EXIF-Metadaten aus Bildern entfernen |

#### Audio

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `max_size_bytes` | `u64` | `26214400` | Maximale Audiodateigröße (25 MB) |
| `max_duration_secs` | `u64` | `300` | Maximale Audiodauer (5 Minuten) |
| `stt_provider` | `String` | `"whisper"` | Sprache-zu-Text-Anbieter |
| `stt_model` | `String` | `"whisper-1"` | STT-Modellname |
| `stt_language` | `String` | `"auto"` | Sprachhinweis für die Transkription |

#### Video

| Feld | Typ | Standard | Beschreibung |
|------|-----|----------|-------------|
| `max_size_bytes` | `u64` | `104857600` | Maximale Videodateigröße (100 MB) |
| `max_duration_secs` | `u64` | `120` | Maximale Videodauer (2 Minuten) |
| `keyframe_interval_secs` | `u64` | `5` | Sekunden zwischen extrahierten Schlüsselbildern |
| `max_keyframes` | `usize` | `20` | Maximale Anzahl zu extrahierender Schlüsselbilder |
| `extract_audio` | `bool` | `true` | Audiospur des Videos transkribieren |

### Anbieterfähigkeiten

Nicht alle LLM-Anbieter unterstützen die gleichen Medientypen. PRX handelt die Fähigkeiten automatisch aus:

| Anbieter | Bildeingabe | Bildausgabe | Audioeingabe | Natives Multimodal |
|----------|------------|-------------|-------------|-------------------|
| Anthropic (Claude) | Ja | Nein | Nein (zuerst transkribieren) | Ja (Vision) |
| OpenAI (GPT-4o) | Ja | Ja (DALL-E) | Ja (Whisper) | Ja |
| Google (Gemini) | Ja | Ja (Imagen) | Ja | Ja |
| Ollama (LLaVA) | Ja | Nein | Nein | Ja (Vision) |
| AWS Bedrock | Variiert je nach Modell | Variiert | Nein | Variiert |

Wenn ein Anbieter einen Medientyp nicht nativ unterstützt, wendet PRX eine Fallback-Verarbeitung an:

- **Bild nicht unterstützt** -- Bild wird mit einem visionsfähigen Modell beschrieben, und die Beschreibung wird als Text gesendet
- **Audio nicht unterstützt** -- Audio wird mit dem konfigurierten STT-Anbieter transkribiert, und das Transkript wird als Text gesendet
- **Video nicht unterstützt** -- Schlüsselbilder und Audio-Transkript werden als zusammengesetzte Nachricht gesendet

### Kanal-Medienlimits

Jeder Kanal legt eigene Dateigrößen- und Formatbeschränkungen fest:

| Kanal | Max Upload | Max Download | Unterstützte Formate |
|-------|-----------|-------------|-------------------|
| Telegram | 50 MB | 20 MB | Bilder, Audio, Video, Dokumente |
| Discord | 25 MB (kostenlos) | 25 MB | Bilder, Audio, Video, Dokumente |
| WhatsApp | 16 MB (Medien) | 16 MB | JPEG, PNG, MP3, MP4, PDF |
| QQ | 20 MB | 20 MB | Bilder, Audio, Dokumente |
| DingTalk | 20 MB | 20 MB | Bilder, Audio, Dokumente |
| Lark | 25 MB | 25 MB | Bilder, Audio, Video, Dokumente |
| Matrix | Abhängig vom Homeserver | Abhängig vom Homeserver | Alle gängigen Formate |
| E-Mail | 25 MB (typisch) | 25 MB | Alle über MIME-Anhänge |
| CLI | Dateisystem-Limit | Dateisystem-Limit | Alle Formate |

PRX erzwingt die Limits des Kanals, bevor versucht wird, eine Antwort zu senden. Wenn ein generiertes Bild oder eine Datei das Kanallimit überschreitet, wird es komprimiert oder stattdessen ein Download-Link bereitgestellt.

### Transkodierungs-Pipeline

Wenn eine Formatkonvertierung erforderlich ist, verwendet PRX die folgende Transkodierungs-Pipeline:

1. **Bildtranskodierung** -- behandelt durch die `image`-Crate (reines Rust, keine externen Abhängigkeiten)
2. **Audiotranskodierung** -- behandelt durch FFmpeg, falls installiert, andernfalls Fallback auf native Decoder für gängige Formate
3. **Video-Schlüsselbild-Extraktion** -- erfordert FFmpeg

#### FFmpeg-Erkennung

PRX erkennt FFmpeg automatisch beim Start:

```bash
prx doctor multimodal
```

Ausgabe:

```
Multimodal Support:
  Images: OK (native)
  Audio transcoding: OK (ffmpeg 6.1 detected)
  Video processing: OK (ffmpeg 6.1 detected)
  STT provider: OK (whisper-1 via OpenAI)
```

Wenn FFmpeg nicht installiert ist, sind Audiotranskodierung und Videoverarbeitung auf nativ unterstützte Formate beschränkt.

### Einschränkungen

- Videoverarbeitung erfordert, dass FFmpeg auf dem System installiert ist
- Große Mediendateien können den LLM-Token-Verbrauch erheblich erhöhen (insbesondere mehrere Schlüsselbilder)
- Einige Anbieter erheben zusätzliche Gebühren für Vision-/Multimodal-API-Aufrufe
- Echtzeit-Audio-Streaming (Live-Sprachkonversation) wird noch nicht unterstützt
- Von Anbietern generierte Bilder (DALL-E, Imagen) unterliegen den Inhaltsrichtlinien des Anbieters
- SVG-Rasterung verwendet einen einfachen Renderer; komplexe SVGs werden möglicherweise nicht korrekt dargestellt

### Verwandte Seiten

- [Agenten-Laufzeit](/de/prx/agent/runtime) -- wie Medieninhalte durch die Agenten-Schleife fließen
- [Kanalübersicht](/de/prx/channels/) -- kanalspezifische Medienverarbeitung
- [Anbieterübersicht](/de/prx/providers/) -- Multimodal-Fähigkeiten der Anbieter
- [Embeddings-Backend](/de/prx/memory/retrieval#embeddings) -- Embedding-Modelle für das Gedächtnis
