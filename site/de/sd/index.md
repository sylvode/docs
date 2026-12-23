---
title: SD Übersicht
description: "SD ist eine quelloffene Antivirus-Engine in Rust. Mehrschichtige Erkennungspipeline mit Hash-Matching, 38.800+ YARA-Regeln, heuristischer Analyse, Echtzeitschutz und plattformübergreifender Unterstützung."
---
# SD

**SD** ist eine leistungsstarke, quelloffene Antivirus-Engine, geschrieben in Rust. Sie kombiniert hash-basiertes Signatur-Matching, 38.800+ YARA-Regeln, dateityp-bewusste heuristische Analyse und optionale ML-Inferenz zu einer einzigen mehrschichtigen Erkennungspipeline. SD wird als Kommandozeilen-Tool (`sd`), als System-Daemon für Echtzeitschutz und als Tauri + Vue 3 Desktop-GUI geliefert.

SD ist für Sicherheitsingenieure, Systemadministratoren und Incident-Responder konzipiert, die eine schnelle, transparente und erweiterbare Malware-Erkennungsengine benötigen -- eine, die Millionen von Dateien scannen, Verzeichnisse in Echtzeit überwachen, Rootkits erkennen und sich mit externen Bedrohungsgeheimdienst-Feeds integrieren kann -- alles ohne auf undurchsichtige kommerzielle Blackboxen angewiesen zu sein.

## Warum SD?

Herkömmliche Antivirenprodukte sind proprietär, ressourcenintensiv und schwer anzupassen. SD verfolgt einen anderen Ansatz:

- **Offen und prüfbar.** Jede Erkennungsregel, jede heuristische Prüfung und jeder Scoring-Schwellenwert ist im Quellcode sichtbar. Keine versteckte Telemetrie, keine Cloud-Abhängigkeit erforderlich.
- **Mehrschichtige Abwehr.** Fünf unabhängige Erkennungsschichten stellen sicher, dass wenn eine Methode eine Bedrohung übersieht, die nächste sie abfängt.
- **Rust-zuerst-Performance.** Zero-Copy-I/O, LMDB-O(1)-Hash-Lookups und paralleles Scannen liefern einen Durchsatz, der kommerzielle Engines auf handelsüblicher Hardware übertrifft.
- **Von Grund auf erweiterbar.** WASM-Plugins, benutzerdefinierte YARA-Regeln und eine modulare Architektur machen SD leicht an spezialisierte Umgebungen anpassbar.

## Hauptfunktionen

<div class="vp-features">

- **Mehrschichtige Erkennungspipeline** -- Hash-Matching, YARA-X-Regeln, heuristische Analyse, optionale ML-Inferenz und optionale VirusTotal-Integration arbeiten sequenziell, um die Erkennungsraten zu maximieren.

- **Echtzeitschutz** -- Der `sd monitor`-Daemon überwacht Verzeichnisse mit inotify (Linux) / FSEvents (macOS) und scannt neue oder geänderte Dateien sofort.

- **Ransomware-Abwehr** -- Dedizierte YARA-Regeln und Heuristiken erkennen Ransomware-Familien wie WannaCry, LockBit, Conti, REvil, BlackCat und mehr.

- **38.800+ YARA-Regeln** -- Aggregiert aus 8 Community- und kommerziellen Quellen: Yara-Rules, Neo23x0 signature-base, ReversingLabs, ESET IOC, InQuest und 64 eingebaute Regeln.

- **LMDB-Hash-Datenbank** -- SHA-256- und MD5-Hashes von abuse.ch MalwareBazaar, URLhaus, Feodo Tracker, ThreatFox, VirusShare (20M+) und einer eingebauten Blocklist werden in LMDB für O(1)-Lookups gespeichert.

- **Plattformübergreifend** -- Linux (x86_64, aarch64), macOS (Apple Silicon, Intel) und Windows (WSL2). Native Dateityp-Erkennung für PE, ELF, Mach-O, PDF, Office und Archivformate.

- **WASM-Plugin-System** -- Erweitern Sie die Erkennungslogik, fügen Sie benutzerdefinierte Scanner hinzu oder integrieren Sie proprietäre Bedrohungsfeeds über WebAssembly-Plugins.

</div>

## Architektur

```mermaid
graph TB
    INPUT["Dateieingabe"]

    subgraph Identification["Dateiidentifikation"]
        MAGIC["Magic-Number-Erkennung<br/>PE | ELF | Mach-O | PDF | ZIP | Office"]
    end

    subgraph Pipeline["Erkennungspipeline"]
        HASH["Schicht 1: Hash-Matching<br/>LMDB O(1) · SHA-256 + MD5"]
        YARA["Schicht 2: YARA-X-Scan<br/>38.800+ Regeln"]
        HEUR["Schicht 3: Heuristische Analyse<br/>Entropie · API · Packing · Zeitstempel"]
        ML["Schicht 4: ML-Inferenz<br/>ONNX Runtime (optional)"]
        VT["Schicht 5: VirusTotal<br/>API-Lookup (optional)"]
    end

    AGG["Ergebnisaggregation<br/>Sauber | Verdächtig | Bösartig"]

    INPUT --> MAGIC
    MAGIC --> HASH
    HASH -->|kein Treffer| YARA
    HASH -->|Treffer| AGG
    YARA -->|kein Treffer| HEUR
    YARA -->|Treffer| AGG
    HEUR -->|kein Treffer| ML
    HEUR -->|Treffer| AGG
    ML -->|kein Treffer| VT
    ML -->|Treffer| AGG
    VT --> AGG
```

## Schnellinstallation

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

Oder über Cargo installieren:

```bash
# Homebrew (macOS/Linux)
brew install sylvode/tap/sd

# Scoop (Windows)
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd

# Or build from source (do not use crates.io `sd`)
git clone https://github.com/sylvode/sd.git && cd sd && cargo build --release
```

Dann die Signaturdatenbank aktualisieren:

```bash
sd update
```

Weitere Installationsmethoden einschließlich Docker und Build aus dem Quellcode finden Sie in der [Installationsanleitung](/de/sd/getting-started/installation).

## Dokumentationsabschnitte

| Abschnitt | Beschreibung |
|-----------|--------------|
| [Installation](/de/sd/getting-started/installation) | SD auf Linux, macOS oder Windows WSL2 installieren |
| [Schnellstart](/de/sd/getting-started/installation#quickstart) | SD in 5 Minuten zum Scannen bringen |
| [Datei- und Verzeichnisscan](/de/sd/scanning/#file-scan) | Vollständige Referenz für den Befehl `sd scan` |
| [Arbeitsspeicher-Scan](/de/sd/scanning/#memory-scan) | Laufenden Prozessarbeitsspeicher auf Bedrohungen scannen |
| [Rootkit-Erkennung](/de/sd/scanning/#rootkit) | Kernel- und Userspace-Rootkits erkennen |
| [USB-Scan](/de/sd/scanning/#usb-scan) | Wechselmedien automatisch scannen |
| [Erkennungsengine](/de/sd/detection/) | Funktionsweise der mehrschichtigen Pipeline |
| [Hash-Matching](/de/sd/detection/#hash-matching) | LMDB-Hash-Datenbank und Datenquellen |
| [YARA-Regeln](/de/sd/detection/#yara-rules) | 38.800+ Regeln aus 8 Quellen |
| [Heuristische Analyse](/de/sd/detection/#heuristics) | Dateityp-bewusste Verhaltensanalyse |
| [Unterstützte Dateitypen](/de/sd/detection/#file-types) | Dateiformat-Matrix und Magic-Erkennung |

## Projektinformationen

- **Lizenz:** MIT OR Apache-2.0
- **Sprache:** Rust (Edition 2024)
- **Repository:** [github.com/sylvode/sd](https://github.com/sylvode/sd)
- **Mindest-Rust:** 1.98
- **GUI:** Tauri 2 + Vue 3
