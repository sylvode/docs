---
title: Erkennungsengine Übersicht
description: "Funktionsweise der SD mehrschichtigen Erkennungspipeline. Hash-Matching, YARA-X-Regeln, heuristische Analyse, ML-Inferenz und VirusTotal-Integration."
---
# Erkennungsengine

SD verwendet eine mehrschichtige Erkennungspipeline zur Identifikation von Malware. Jede Schicht verwendet eine andere Technik, und sie werden der Reihe nach von der schnellsten bis zur gründlichsten ausgeführt. Dieser Defense-in-Depth-Ansatz stellt sicher, dass nachfolgende Schichten eine Bedrohung erkennen können, selbst wenn eine Schicht sie übersieht.

## Pipeline-Übersicht

Die Erkennungspipeline verarbeitet jede Datei durch bis zu fünf Schichten:

```mermaid
graph LR
    FILE["Datei"] --> L1["Schicht 1<br/>Hash-Matching"]
    L1 -->|kein Treffer| L2["Schicht 2<br/>YARA-X-Regeln"]
    L1 -->|Treffer| AGG["Ergebnis-<br/>aggregation"]
    L2 -->|kein Treffer| L3["Schicht 3<br/>Heuristik"]
    L2 -->|Treffer| AGG
    L3 -->|kein Treffer| L4["Schicht 4<br/>ML-Inferenz"]
    L3 -->|Treffer| AGG
    L4 -->|kein Treffer| L5["Schicht 5<br/>VirusTotal"]
    L4 -->|Treffer| AGG
    L5 --> AGG
```

## Schichten-Zusammenfassung

| Schicht | Engine | Geschwindigkeit | Abdeckung | Erforderlich |
|---------|--------|-----------------|-----------|--------------|
| **Schicht 1** | LMDB Hash-Matching | ~1 Mikrosekunde/Datei | Bekannte Malware (exakter Treffer) | Ja (Standard) |
| **Schicht 2** | YARA-X-Regel-Scan | ~0,3 ms/Datei | Musterbasiert (38.800+ Regeln) | Ja (Standard) |
| **Schicht 3** | Heuristische Analyse | ~1-5 ms/Datei | Verhaltens-Indikatoren nach Dateityp | Ja (Standard) |
| **Schicht 4** | ONNX ML-Inferenz | ~10-50 ms/Datei | Neuartige/polymorphe Malware | Optional (`prx-sd-heuristic` (`onnx`)) |
| **Schicht 5** | VirusTotal API | ~200-500 ms/Datei | 70+ Anbieter-Konsens | Optional (`--features virustotal`) |

## Schicht 1: Hash-Matching

Die schnellste Schicht. SD berechnet den SHA-256-Hash jeder Datei und sucht ihn in einer LMDB-Datenbank mit bekannten Malware-Hashes. LMDB bietet O(1)-Lookup-Zeit mit speichergemapptem I/O, was diese Schicht hinsichtlich Performance praktisch kostenlos macht.

**Datenquellen:**
- abuse.ch MalwareBazaar (letzte 48 Stunden, alle 5 Minuten aktualisiert)
- abuse.ch URLhaus (stündliche Updates)
- abuse.ch Feodo Tracker (Emotet/Dridex/TrickBot, alle 5 Minuten)
- abuse.ch ThreatFox (IOC-Sharing-Plattform)
- VirusShare (20M+ MD5-Hashes, optionales `--full`-Update)
- Eingebaute Blocklist (EICAR, WannaCry, NotPetya, Emotet und mehr)

Ein Hash-Treffer ergibt sofort ein `MALICIOUS`-Urteil. Die restlichen Schichten werden für diese Datei übersprungen.

Weitere Informationen finden Sie unter [Hash-Matching](#hash-matching).

## Schicht 2: YARA-X-Regeln

Wenn kein Hash-Treffer gefunden wird, wird die Datei gegen 38.800+ YARA-Regeln mit der YARA-X-Engine gescannt (der nächsten Generation Rust-Neuentwicklung von YARA). Regeln erkennen Malware durch Abgleich von Byte-Mustern, Strings und strukturellen Bedingungen innerhalb des Dateiinhalts.

**Regelquellen:**
- 64 eingebaute Regeln (Ransomware, Trojaner, Backdoors, Rootkits, Miner, Webshells)
- Yara-Rules/rules (Community-gepflegt, GitHub)
- Neo23x0/signature-base (hochwertige APT- und Commodity-Malware-Regeln)
- ReversingLabs YARA (kommerziell-grade Open-Source-Regeln)
- ESET IOC (Tracking fortgeschrittener anhaltender Bedrohungen)
- InQuest (Dokument-Malware: OLE, DDE, bösartige Makros)

Ein YARA-Regel-Treffer ergibt ein `MALICIOUS`-Urteil mit dem Regelnamen im Bericht.

Weitere Informationen finden Sie unter [YARA-Regeln](#yara-rules).

## Schicht 3: Heuristische Analyse

Dateien, die Hash- und YARA-Prüfungen bestehen, werden mit dateityp-bewussten Heuristiken analysiert. SD identifiziert den Dateityp über Magic-Number-Erkennung und wendet zielgerichtete Prüfungen an:

| Dateityp | Heuristische Prüfungen |
|----------|----------------------|
| PE (Windows) | Abschnitts-Entropie, verdächtige API-Imports, Packer-Erkennung, Zeitstempel-Anomalien |
| ELF (Linux) | Abschnitts-Entropie, LD_PRELOAD-Referenzen, Cron/Systemd-Persistenz, SSH-Backdoor-Muster |
| Mach-O (macOS) | Abschnitts-Entropie, Dylib-Injektion, LaunchAgent-Persistenz, Keychain-Zugriff |
| Office (docx/xlsx) | VBA-Makros, DDE-Felder, externe Template-Links, Auto-Execute-Trigger |
| PDF | Eingebettetes JavaScript, Launch-Aktionen, URI-Aktionen, verschleierte Streams |

Jede Prüfung trägt zu einem kumulativen Score bei:

| Score | Urteil |
|-------|--------|
| 0 - 29 | **Sauber** |
| 30 - 59 | **Verdächtig** -- manuelle Überprüfung empfohlen |
| 60 - 100 | **Bösartig** -- hochwahrscheinliche Bedrohung |

Weitere Informationen finden Sie unter [Heuristische Analyse](#heuristics).

## Schicht 4: ML-Inferenz (Optional)

Wenn mit der `ml`-Funktion kompiliert, kann SD Dateien durch ein ONNX-Machine-Learning-Modell führen, das auf Millionen von Malware-Samples trainiert wurde. Diese Schicht ist besonders effektiv bei der Erkennung neuartiger und polymorpher Malware, die signaturbasierte Erkennung umgeht.

```bash
# Mit ML-Unterstützung erstellen
cargo build --release --features ebpf
# Note: ONNX ML is a library feature in prx-sd-heuristic (`onnx`), not a CLI flag.
```

Das ML-Modell läuft lokal mit ONNX Runtime. Keine Cloud-Verbindung erforderlich.

::: tip Wann ML verwenden
ML-Inferenz fügt Latenz hinzu (~10-50 ms pro Datei). Aktivieren Sie es für gezielte Scans verdächtiger Dateien oder Verzeichnisse, nicht für vollständige Datenträger-Scans, bei denen die ersten drei Schichten ausreichende Abdeckung bieten.
:::

## Schicht 5: VirusTotal (Optional)

Wenn mit der `virustotal`-Funktion kompiliert und mit einem API-Schlüssel konfiguriert, kann SD Datei-Hashes an VirusTotal für Konsens von 70+ Antivirus-Anbietern übermitteln.

```bash
# Mit VirusTotal-Unterstützung erstellen
cargo build --release --features virustotal

# API-Schlüssel konfigurieren
sd config set virustotal.api_key "YOUR_API_KEY"
```

::: warning Ratenbeschränkungen
Die kostenlose VirusTotal-API erlaubt 4 Anfragen pro Minute und 500 pro Tag. SD respektiert diese Limits automatisch. Diese Schicht wird am besten als abschließender Bestätigungsschritt verwendet, nicht für Massen-Scans.
:::

## Ergebnisaggregation

Wenn eine Datei durch mehrere Schichten gescannt wird, wird das endgültige Urteil durch den **höchsten Schweregrad** bestimmt, der über alle Schichten gefunden wurde:

```
BÖSARTIG > VERDÄCHTIG > SAUBER
```

Wenn Schicht 1 `MALICIOUS` zurückgibt, wird die Datei als bösartig gemeldet, unabhängig davon, was andere Schichten möglicherweise sagen. Wenn Schicht 3 `SUSPICIOUS` zurückgibt und keine andere Schicht `MALICIOUS` zurückgibt, wird die Datei als verdächtig gemeldet.

Der Scan-Bericht enthält Details aus jeder Schicht, die einen Befund erzeugt hat, und gibt dem Analysten vollständigen Kontext.

## Schichten deaktivieren

Für spezielle Anwendungsfälle können einzelne Schichten deaktiviert werden:

```bash
# Nur Hash-Scan (schnellste, nur bekannte Bedrohungen)
sd scan /path --no-yara --no-heuristics

# Heuristik überspringen (nur Hash + YARA)
sd scan /path --no-heuristics
```

## Nächste Schritte

- [Hash-Matching](#hash-matching) -- Tiefgreifende Untersuchung der LMDB-Hash-Datenbank
- [YARA-Regeln](#yara-rules) -- Regelquellen und benutzerdefinierte Regelverwaltung
- [Heuristische Analyse](#heuristics) -- Dateityp-bewusste Verhaltens-Prüfungen
- [Unterstützte Dateitypen](#file-types) -- Dateiformat-Matrix und Magic-Erkennung

---

## Hash-Matching {#hash-matching}

Hash-Matching ist die erste und schnellste Schicht in der SD-Erkennungspipeline. Für jede gescannte Datei berechnet SD einen kryptografischen Hash und sucht ihn in einer lokalen Datenbank bekannter Malware-Hashes. Ein Treffer bedeutet, dass die Datei eine exakte, byte-für-byte Kopie eines bekannten Malware-Samples ist.

### Funktionsweise

1. **Hash-Berechnung** -- SD berechnet den SHA-256-Hash der Datei. Für VirusShare-Lookups wird auch der MD5-Hash berechnet.
2. **LMDB-Lookup** -- Der Hash wird gegen die LMDB-Datenbank mit einem speichergemappten B+-Baum geprüft. Dies bietet O(1) durchschnittliche Lookup-Zeit.
3. **Metadaten-Abruf** -- Wenn ein Treffer gefunden wird, werden zugehörige Metadaten (Quelle, Malware-Familie, Erstentdeckungsdatum) zurückgegeben.
4. **Urteil** -- Ein Hash-Treffer erzeugt sofort ein `MALICIOUS`-Urteil, und die verbleibenden Erkennungsschichten werden übersprungen.

#### Performance

| Operation | Zeit |
|-----------|------|
| SHA-256-Berechnung (1 KB-Datei) | ~2 Mikrosekunden |
| SHA-256-Berechnung (10 MB-Datei) | ~15 Millisekunden |
| LMDB-Lookup | ~0,5 Mikrosekunden |
| Gesamt pro Datei (kleine Datei, Hash-Treffer) | ~3 Mikrosekunden |

LMDB verwendet speichergemappte Dateien, sodass der Page-Cache des Betriebssystems häufig genutzte Teile der Datenbank im RAM hält. Bei einem System mit ausreichend Speicher sind Lookups praktisch kostenlos.

### Unterstützte Hash-Typen

| Hash-Typ | Größe | Verwendung |
|----------|-------|-----------|
| **SHA-256** | 256-Bit (64 Hex-Zeichen) | Primärer Hash für alle Lookups. Wird von abuse.ch-Feeds und eingebauter Blocklist verwendet. |
| **MD5** | 128-Bit (32 Hex-Zeichen) | Wird für VirusShare-Datenbankkompatibilität verwendet. Nur berechnet, wenn VirusShare-Daten vorhanden sind. |

::: warning MD5-Einschränkungen
MD5 ist kryptografisch gebrochen und anfällig für Kollisionsangriffe. SD verwendet MD5 nur aus Abwärtskompatibilitätsgründen mit der VirusShare-Datenbank. SHA-256 ist der primäre Hash für alle anderen Quellen.
:::

### Datenquellen

SD aggregiert Hash-Signaturen aus mehreren Bedrohungsgeheimdienst-Feeds:

| Quelle | Hash-Typ | Kostenlos | Inhalt | Update-Frequenz |
|--------|----------|-----------|--------|-----------------|
| abuse.ch MalwareBazaar | SHA-256 | Ja | Aktuelle 48-Stunden-Malware-Samples | Alle 5 Minuten |
| abuse.ch URLhaus | SHA-256 | Ja | Malware-Dateien von bösartigen URLs | Stündlich |
| abuse.ch Feodo Tracker | SHA-256 | Ja | Banking-Trojaner (Emotet, Dridex, TrickBot) | Alle 5 Minuten |
| abuse.ch ThreatFox | SHA-256 | Ja | Community-IOC-Sharing-Plattform | Stündlich |
| VirusShare | MD5 | Ja | 20M+ Malware-Hashes (historisch) | Periodisch |
| Eingebaute Blocklist | SHA-256 | Enthalten | EICAR, WannaCry, NotPetya, Emotet usw. | Mit Releases |

#### Gesamte Hash-Abdeckung

| Update-Modus | Hashes | Datenbankgröße |
|-------------|--------|----------------|
| Standard (`sd update`) | ~28.000 SHA-256 | ~5 MB |
| Vollständig (`sd update --full`) | ~28.000 SHA-256 + 20M+ MD5 | ~800 MB |

### Hash-Datenbank aktualisieren

#### Standard-Update

Holt die neuesten SHA-256-Hashes von allen abuse.ch-Feeds:

```bash
sd update
```

Dies läuft automatisch, wenn SD zum ersten Mal installiert wird, und kann mit Cron oder `sd service` für kontinuierliche Updates geplant werden.

#### Vollständiges Update

Enthält die vollständige VirusShare-MD5-Datenbank:

```bash
sd update --full
```

::: tip Wann den vollständigen Modus verwenden
Die VirusShare-Datenbank enthält 20M+ historische MD5-Hashes, die Jahre zurückreichen. Sie ist nützlich für forensische Untersuchungen und umfassendes Scannen, fügt aber ~800 MB zur Datenbank hinzu. Für den täglichen Schutz ist das Standard-Update ausreichend.
:::

#### Manueller Hash-Import

Benutzerdefinierte Hash-Listen aus Textdateien importieren (ein Hash pro Zeile):

```bash
sd import my_hashes.txt
```

Der Import-Befehl erkennt den Hash-Typ automatisch (SHA-256 oder MD5) anhand der String-Länge. Sie können auch Metadaten angeben:

```bash
sd import my_hashes.txt --source "internal-ir" --family "custom-trojan"
```

### LMDB-Datenbank

SD speichert Hashes in [LMDB](http://www.lmdb.tech/doc/) (Lightning Memory-Mapped Database), ausgewählt für seine Eigenschaften:

| Eigenschaft | Vorteil |
|-------------|---------|
| Speichergemapptes I/O | Zero-Copy-Lesevorgänge, kein Serialisierungs-Overhead |
| B+-Baum-Struktur | O(1) amortisierte Lookups |
| ACID-Transaktionen | Sichere gleichzeitige Lesevorgänge während Updates |
| Absturzsicher | Copy-on-Write verhindert Korruption |
| Kompakte Größe | Effiziente Speicherung von Hash-Schlüsseln |

Die Datenbank wird standardmäßig unter `~/.local/share/sd/signatures.lmdb` gespeichert. Der Pfad kann angepasst werden:

```toml
# ~/.config/sd/config.toml
[database]
path = "/opt/sd/signatures.lmdb"
```

### Datenbankstatus prüfen

Aktuelle Hash-Datenbankstatistiken anzeigen:

```bash
sd info
```

```
SD Signature Database
=========================
SHA-256 hashes:  28,428
MD5 hashes:      0 (run 'sd update --full' for VirusShare)
YARA rules:      38,800
Database path:   /home/user/.local/share/sd/signatures.lmdb
Database size:   4.8 MB
Last updated:    2026-03-21 10:00:00 UTC
```

### Wie Hash-Matching in die Pipeline passt

Hash-Matching ist als erste Verteidigungslinie konzipiert, weil:

- **Geschwindigkeit** -- Bei ~3 Mikrosekunden pro Datei fügt es vernachlässigbaren Overhead hinzu. Eine Million sauberer Dateien kann in unter 3 Sekunden geprüft werden.
- **Keine Fehlalarme** -- Ein SHA-256-Treffer ist eine kryptografische Garantie, dass die Datei identisch mit einem bekannten Malware-Sample ist.
- **Kurzschluss** -- Wenn ein Hash-Treffer gefunden wird, werden YARA- und heuristische Analyse vollständig übersprungen, was erhebliche Verarbeitungszeit spart.

Die Einschränkung des Hash-Matchings ist, dass es nur **exakte Kopien** bekannter Samples erkennt. Eine Ein-Byte-Änderung produziert einen anderen Hash und umgeht diese Schicht. Deshalb existieren die YARA- und heuristischen Schichten als nachfolgende Abwehrmaßnahmen.

### Nächste Schritte

- [YARA-Regeln](#yara-rules) -- Musterbasierte Erkennung für Varianten und Familien
- [Heuristische Analyse](#heuristics) -- Verhaltens-Erkennung für unbekannte Bedrohungen
- [Erkennungsengine Übersicht](/de/sd/detection/) -- Wie alle Schichten zusammenarbeiten
- [Datei- und Verzeichnisscan](/de/sd/scanning/#file-scan) -- Hash-Matching in der Praxis

---

## YARA-Regeln {#yara-rules}

YARA-Regeln sind die zweite Schicht in der SD-Erkennungspipeline. Während Hash-Matching exakte Kopien bekannter Malware erkennt, erkennen YARA-Regeln Malware-**Familien**, **Varianten** und **Verhaltensmuster** durch Abgleich von Byte-Sequenzen, Strings und strukturellen Bedingungen innerhalb von Dateien.

SD wird mit 38.800+ YARA-Regeln aus 8 Quellen geliefert und verwendet die **YARA-X**-Engine -- die Rust-Neuentwicklung der nächsten Generation von YARA, die verbesserte Performance, Sicherheit und Kompatibilität bietet.

### YARA-X-Engine

SD verwendet [YARA-X](https://github.com/VirusTotal/yara-x) anstelle der traditionellen C-basierten YARA-Bibliothek. Wichtige Vorteile:

| Funktion | YARA (C) | YARA-X (Rust) |
|---------|----------|---------------|
| Sprache | C | Rust (speichersicher) |
| Performance | Gut | 2-5x schneller bei großen Regelsets |
| Regelkompatibilität | Basis | Vollständige Abwärtskompatibilität + neue Funktionen |
| Thread-Sicherheit | Erfordert sorgfältige Handhabung | Sicher von Grund auf |
| Modul-Unterstützung | Eingebaute Module | Modular, erweiterbar |

### Regelquellen

SD aggregiert Regeln aus 8 Quellen:

| Quelle | Regeln | Inhalt | Plattformabdeckung |
|--------|--------|--------|-------------------|
| **Eingebaute Regeln** | 64 | Ransomware, Trojaner, Backdoors, Rootkits, Miner, Webshells | Linux + macOS + Windows |
| **Yara-Rules/rules** (GitHub) | ~12.400 | Emotet, TrickBot, CobaltStrike, Mirai, LockBit | Plattformübergreifend |
| **Neo23x0/signature-base** | ~8.200 | APT29, Lazarus, Krypto-Mining, Webshells, Ransomware | Plattformübergreifend |
| **ReversingLabs YARA** | ~9.500 | Trojaner, Ransomware, Backdoors, Hack-Tools | Windows + Linux |
| **ESET IOC** | ~3.800 | Turla, Interception, fortgeschrittene anhaltende Bedrohungen | Plattformübergreifend |
| **InQuest** | ~4.836 | OLE/DDE bösartige Dokumente, Makro-Payloads | Plattformübergreifend |
| **JPCERT/CC** | ~500+ | Asien-Pazifik-gerichtete Bedrohungen | Plattformübergreifend |
| **Benutzerdefiniert/importiert** | Variabel | Benutzerdefinierte Regeln | Beliebig |

**Gesamt: 38.800+ Regeln** (nach Deduplizierung)

### Eingebaute Regeln

Die 64 eingebauten Regeln sind in die SD-Binärdatei kompiliert und immer verfügbar, auch ohne externe Regelsets herunterzuladen. Sie decken die häufigsten Bedrohungskategorien ab:

| Kategorie | Regeln | Beispiele |
|-----------|--------|----------|
| Ransomware | 12 | WannaCry, LockBit, Conti, REvil, BlackCat, Ryuk |
| Trojaner | 10 | Emotet, TrickBot, Dridex, QakBot |
| Backdoors | 8 | Cobalt Strike Beacon, Metasploit Meterpreter, Reverse Shells |
| Rootkits | 6 | Reptile, Diamorphine, Jynx2 (Linux) |
| Krypto-Miner | 6 | XMRig, CGMiner, versteckte Mining-Konfigurationen |
| Webshells | 8 | China Chopper, WSO, B374K, PHP/ASP/JSP-Shells |
| RATs | 6 | njRAT, DarkComet, AsyncRAT, Quasar |
| Exploits | 4 | EternalBlue, PrintNightmare, Log4Shell-Payloads |
| Test-Signaturen | 4 | EICAR-Testdatei-Varianten |

### Regel-Matching-Prozess

Wenn eine Datei Schicht 2 erreicht, verarbeitet YARA-X sie wie folgt:

1. **Regelkompilierung** -- Beim Start werden alle Regeln in eine optimierte interne Darstellung kompiliert. Dies geschieht einmal und wird im Arbeitsspeicher gecacht.
2. **Atom-Extraktion** -- YARA-X extrahiert kurze Byte-Sequenzen (Atome) aus Regelmustern, um einen Suchindex zu erstellen. Dies ermöglicht schnelles Vorfiltern.
3. **Scannen** -- Der Dateiinhalt wird gegen den Atom-Index gescannt. Nur Regeln mit passenden Atomen werden vollständig ausgewertet.
4. **Bedingungsauswertung** -- Für jede Kandidatenregel wird die vollständige Bedingung (boolesche Logik, String-Anzahl, Dateistruktur-Prüfungen) ausgewertet.
5. **Ergebnis** -- Passende Regeln werden gesammelt und die Datei wird als `MALICIOUS` mit den Regelnamen im Bericht markiert.

#### Performance

| Metrik | Wert |
|--------|------|
| Regelkompilierung (38.800 Regeln) | ~2 Sekunden (einmalig beim Start) |
| Scan-Zeit pro Datei | ~0,3 Millisekunden Durchschnitt |
| Arbeitsspeichernutzung (kompilierte Regeln) | ~150 MB |
| Durchsatz | ~3.000 Dateien/Sekunde/Thread |

### YARA-Regeln aktualisieren

Regeln werden zusammen mit Hash-Signaturen aktualisiert:

```bash
# Alles aktualisieren (Hashes + YARA-Regeln)
sd update

# Nur YARA-Regeln aktualisieren
sd update --source yara
```

Der Update-Prozess:

1. Regel-Archive von jeder Quelle herunterladen
2. Regelsyntax mit YARA-X validieren
3. Regeln nach Name und Inhalts-Hash deduplizieren
4. Das kombinierte Regelset kompilieren
5. Das aktive Regelset atomar ersetzen

::: tip Zero-Downtime-Updates
Regel-Updates sind atomar. Das neue Regelset wird kompiliert und validiert, bevor das aktive ersetzt wird. Wenn die Kompilierung fehlschlägt (z.B. wegen eines Syntaxfehlers in einer Community-Regel), bleibt das vorhandene Regelset aktiv.
:::

### Benutzerdefinierte Regeln

Sie können eigene YARA-Regeln hinzufügen, indem Sie `.yar`- oder `.yara`-Dateien im benutzerdefinierten Regelverzeichnis ablegen:

```bash
# Standard-Verzeichnis für benutzerdefinierte Regeln
~/.config/sd/rules/
```

Beispiel für eine benutzerdefinierte Regel:

```yara
rule custom_webshell_detector {
    meta:
        description = "Detects custom PHP webshell variant"
        author = "Security Team"
        severity = "high"

    strings:
        $eval = "eval(base64_decode(" ascii
        $system = "system($_" ascii
        $exec = "exec($_" ascii

    condition:
        filesize < 100KB and
        ($eval or $system or $exec)
}
```

Nach dem Hinzufügen benutzerdefinierter Regeln das Regelset neu laden:

```bash
sd reload-rules
```

Oder den Monitor-Daemon neu starten, um Änderungen automatisch zu übernehmen.

### Regelverzeichnisse

| Verzeichnis | Quelle | Update-Verhalten |
|-------------|--------|-----------------|
| `~/.local/share/sd/rules/builtin/` | In Binärdatei kompiliert | Mit Releases aktualisiert |
| `~/.local/share/sd/rules/community/` | Von Quellen heruntergeladen | Von `sd update` aktualisiert |
| `~/.config/sd/rules/` | Benutzerdefinierte Regeln | Manuell, niemals überschrieben |

### Regeln überprüfen

Aktuelle geladene Regelanzahl und Quellen prüfen:

```bash
sd info
```

```
YARA Rules
==========
Built-in:        64
Community:       38,736
Custom:          12
Total compiled:  38,812
Rule sources:    8
Last updated:    2026-03-21 10:00:00 UTC
```

Regeln auflisten, die einem bestimmten Schlüsselwort entsprechen:

```bash
sd rules list --filter "ransomware"
```

### Nächste Schritte

- [Heuristische Analyse](#heuristics) -- Verhaltens-Erkennung für Dateien, die Signaturen umgehen
- [Hash-Matching](#hash-matching) -- Die schnellste Erkennungsschicht
- [Erkennungsengine Übersicht](/de/sd/detection/) -- Wie alle Schichten zusammenarbeiten
- [Unterstützte Dateitypen](#file-types) -- Welche Dateiformate YARA-Regeln anvisieren

---

## Heuristische Analyse {#heuristics}

Heuristische Analyse ist die dritte Schicht in der SD-Erkennungspipeline. Während Hash-Matching und YARA-Regeln auf bekannten Signaturen und Mustern beruhen, analysiert die Heuristik die **strukturellen und Verhaltens-Eigenschaften** einer Datei, um Bedrohungen zu erkennen, die noch nie zuvor gesehen wurden -- einschließlich Zero-Day-Malware, benutzerdefinierter Implantate und stark verschleierter Samples.

### Funktionsweise

SD identifiziert zunächst den Dateityp über Magic-Number-Erkennung und wendet dann eine Reihe gezielter heuristischer Prüfungen spezifisch für dieses Dateiformat an. Jede Prüfung, die ausgelöst wird, fügt Punkte zu einem kumulativen Score hinzu. Der endgültige Score bestimmt das Urteil.

#### Scoring-Mechanismus

| Score-Bereich | Urteil | Bedeutung |
|---------------|--------|-----------|
| 0 - 29 | **Sauber** | Keine signifikanten verdächtigen Indikatoren |
| 30 - 59 | **Verdächtig** | Einige Anomalien erkannt; manuelle Überprüfung empfohlen |
| 60 - 100 | **Bösartig** | Hochwahrscheinliche Bedrohung; mehrere starke Indikatoren |

Scores sind additiv. Eine Datei mit einer kleinen Anomalie (z.B. leicht erhöhte Entropie) könnte 15 Punkte erzielen, während eine Datei mit hoher Entropie, verdächtigen API-Imports und Packer-Signaturen 75+ Punkte erzielen würde.

### PE (Windows-Executable) Analyse

PE-Heuristiken zielen auf Windows-Executables (.exe, .dll, .scr, .sys) ab:

| Prüfung | Punkte | Beschreibung |
|---------|--------|--------------|
| Hohe Abschnitts-Entropie | 10-25 | Abschnitte mit Entropie > 7,0 weisen auf Packing oder Verschlüsselung hin |
| Verdächtige API-Imports | 5-20 | APIs wie `VirtualAllocEx`, `WriteProcessMemory`, `CreateRemoteThread` |
| Bekannte Packer-Signaturen | 15-25 | UPX-, Themida-, VMProtect-, ASPack-, PECompact-Header erkannt |
| Zeitstempel-Anomalie | 5-10 | Kompilierungs-Zeitstempel in der Zukunft oder vor 2000 |
| Abschnittsname-Anomalie | 5-10 | Nicht-standardmäßige Abschnittsnamen (`.rsrc` ersetzt, zufällige Strings) |
| Ressourcen-Anomalie | 5-15 | Eingebettete PE-Dateien in Ressourcen, verschlüsselte Ressourcenabschnitte |
| Import-Tabellen-Anomalie | 10-15 | Sehr wenige Imports (gepackt) oder verdächtige Import-Kombinationen |
| Digitale Signatur | -10 | Gültige Authenticode-Signatur reduziert den Score |
| TLS-Callbacks | 10 | Anti-Debug-TLS-Callback-Einträge |
| Overlay-Daten | 5-10 | Bedeutende Daten nach der PE-Struktur angehängt |

#### Beispiel PE-Befunde

```
Heuristic Analysis: updater.exe
Score: 72/100 [MALICIOUS]

Findings:
  [+25] Section '.text' entropy: 7.91 (likely packed or encrypted)
  [+15] Packer detected: UPX 3.96
  [+12] Suspicious API imports: VirtualAllocEx, WriteProcessMemory,
        CreateRemoteThread, NtUnmapViewOfSection
  [+10] Section name anomaly: '.UPX0', '.UPX1' (non-standard)
  [+10] Compilation timestamp: 2089-01-01 (future date)
```

### ELF (Linux-Executable) Analyse

ELF-Heuristiken zielen auf Linux-Binärdateien und Shared Objects ab:

| Prüfung | Punkte | Beschreibung |
|---------|--------|--------------|
| Hohe Abschnitts-Entropie | 10-25 | Abschnitte mit Entropie > 7,0 |
| LD_PRELOAD-Referenzen | 15-20 | Strings, die auf `LD_PRELOAD` oder `/etc/ld.so.preload` verweisen |
| Cron-Persistenz | 10-15 | Referenzen auf `/etc/crontab`, `/var/spool/cron`, Cron-Verzeichnisse |
| Systemd-Persistenz | 10-15 | Referenzen auf systemd-Unit-Pfade, `systemctl enable` |
| SSH-Backdoor-Indikatoren | 15-20 | Geänderte `authorized_keys`-Pfade, `sshd`-Konfig-Strings |
| Anti-Debugging | 10-15 | `ptrace(PTRACE_TRACEME)`, `/proc/self/status`-Prüfungen |
| Netzwerkoperationen | 5-10 | Raw-Socket-Erstellung, verdächtige Port-Bindungen |
| Selbstlöschung | 10 | `unlink` des eigenen Binärpfads nach Ausführung |
| Gestripped + hohe Entropie | 10 | Gestrippte Binärdatei mit hoher Entropie deutet auf gepackte Malware hin |
| `/dev/null`-Umleitung | 5 | Ausgabe zu `/dev/null` umleiten (Daemon-Verhalten) |

#### Beispiel ELF-Befunde

```
Heuristic Analysis: .cache/systemd-helper
Score: 65/100 [MALICIOUS]

Findings:
  [+20] LD_PRELOAD reference: /etc/ld.so.preload manipulation
  [+15] Cron persistence: writes to /var/spool/cron/root
  [+15] SSH backdoor: modifies /root/.ssh/authorized_keys
  [+10] Self-deletion: unlinks /tmp/.cache/systemd-helper
  [+5]  Network: creates raw socket
```

### Mach-O (macOS-Executable) Analyse

Mach-O-Heuristiken zielen auf macOS-Binärdateien, Bundles und universelle Binärdateien ab:

| Prüfung | Punkte | Beschreibung |
|---------|--------|--------------|
| Hohe Abschnitts-Entropie | 10-25 | Abschnitte mit Entropie > 7,0 |
| Dylib-Injektion | 15-20 | `DYLD_INSERT_LIBRARIES`-Referenzen, verdächtiges Dylib-Laden |
| LaunchAgent/Daemon-Persistenz | 10-15 | Referenzen auf `~/Library/LaunchAgents`, `/Library/LaunchDaemons` |
| Keychain-Zugriff | 10-15 | Keychain-API-Aufrufe, `security`-Befehlsnutzung |
| Gatekeeper-Umgehung | 10-15 | `xattr -d com.apple.quarantine`-Strings |
| Privacy TCC-Umgehung | 10-15 | Referenzen auf TCC-Datenbank, Accessibility-API-Missbrauch |
| Anti-Analyse | 10 | `sysctl`-Prüfungen für Debugger, VM-Erkennungs-Strings |
| Code-Signing-Anomalie | 5-10 | Ad-hoc-signierte oder unsignierte Binärdatei |

#### Beispiel Mach-O-Befunde

```
Heuristic Analysis: com.apple.helper
Score: 55/100 [SUSPICIOUS]

Findings:
  [+20] Dylib injection: DYLD_INSERT_LIBRARIES manipulation
  [+15] LaunchAgent persistence: writes to ~/Library/LaunchAgents/
  [+10] Keychain access: SecKeychainFindGenericPassword calls
  [+10] Unsigned binary: no code signature present
```

### Office-Dokument-Analyse

Office-Heuristiken zielen auf Microsoft-Office-Formate (.doc, .docx, .xls, .xlsx, .ppt) ab:

| Prüfung | Punkte | Beschreibung |
|---------|--------|--------------|
| VBA-Makros vorhanden | 10-15 | Auto-Execute-Makros (`AutoOpen`, `Document_Open`, `Workbook_Open`) |
| Makro mit Shell-Ausführung | 20-30 | `Shell()`, `WScript.Shell`, `PowerShell`-Aufruf in Makros |
| DDE-Felder | 15-20 | Dynamic Data Exchange-Felder, die Befehle ausführen |
| Externer Template-Link | 10-15 | Remote-Template-Injektion über `attachedTemplate` |
| Verschleiertes VBA | 10-20 | Stark verschleierter Makro-Code (Chr(), String-Concatenation-Missbrauch) |
| Eingebettete OLE-Objekte | 5-10 | Eingebettete Executables oder Skripte als OLE-Objekte |
| Verdächtige Metadaten | 5 | Autorfelder mit Base64-Strings oder ungewöhnlichen Mustern |

#### Beispiel Office-Befunde

```
Heuristic Analysis: Q3_Report.xlsm
Score: 60/100 [MALICIOUS]

Findings:
  [+15] VBA macro with AutoOpen trigger
  [+25] Macro executes: Shell("powershell -enc JABjAGwA...")
  [+10] Obfuscated VBA: 47 Chr() calls, string concatenation abuse
  [+10] External template: https://evil.example.com/template.dotm
```

### PDF-Analyse

PDF-Heuristiken zielen auf PDF-Dokumente ab:

| Prüfung | Punkte | Beschreibung |
|---------|--------|--------------|
| Eingebettetes JavaScript | 15-25 | JavaScript in `/JS`- oder `/JavaScript`-Aktionen |
| Launch-Aktion | 20-25 | `/Launch`-Aktion, die Systembefehle ausführt |
| URI-Aktion | 5-10 | Verdächtige URI-Aktionen, die auf bekannte schlechte Muster zeigen |
| Verschleierte Streams | 10-15 | Mehrere Kodierungsschichten (FlateDecode + ASCII85 + Hex) |
| Eingebettete Dateien | 5-10 | Executable-Dateien als Anhänge eingebettet |
| Formular-Übermittlung | 5-10 | Formulare, die Daten an externe URLs übermitteln |
| AcroForm mit JavaScript | 15 | Interaktive Formulare mit eingebettetem JavaScript |

#### Beispiel PDF-Befunde

```
Heuristic Analysis: shipping_label.pdf
Score: 45/100 [SUSPICIOUS]

Findings:
  [+20] Embedded JavaScript: 3 /JS actions found
  [+15] Obfuscated stream: triple-encoded FlateDecode chain
  [+10] Embedded file: invoice.exe (PE executable)
```

### Häufige Befunde-Referenz

Die folgende Tabelle listet die am häufigsten ausgelösten heuristischen Befunde über alle Dateitypen auf:

| Befund | Schweregrad | Dateitypen | Fehlalarm-Rate |
|--------|-------------|------------|----------------|
| Hohe Entropie Abschnitt | Mittel | PE, ELF, Mach-O | Niedrig-Mittel (Spiel-Assets, komprimierte Daten) |
| Packer-Erkennung | Hoch | PE | Sehr niedrig |
| Auto-Execute-Makro | Hoch | Office | Niedrig (einige legitime Makros) |
| LD_PRELOAD-Manipulation | Hoch | ELF | Sehr niedrig |
| Eingebettetes JavaScript | Mittel-Hoch | PDF | Niedrig |
| Verdächtige API-Imports | Mittel | PE | Mittel (Sicherheits-Tools lösen dies aus) |
| Selbstlöschung | Hoch | ELF | Sehr niedrig |

::: tip Fehlalarme reduzieren
Wenn eine legitime Datei heuristische Alarme auslöst, können Sie sie per SHA-256-Hash zur Allowlist hinzufügen:
```bash
sd allowlist add /path/to/legitimate/file
```
Dateien auf der Allowlist überspringen die heuristische Analyse, werden aber weiterhin gegen Hash- und YARA-Datenbanken geprüft.
:::

### Nächste Schritte

- [Unterstützte Dateitypen](#file-types) -- Vollständige Dateityp-Matrix und Magic-Erkennungsdetails
- [YARA-Regeln](#yara-rules) -- Musterbasierte Erkennung, die Heuristik ergänzt
- [Hash-Matching](#hash-matching) -- Die schnellste Erkennungsschicht
- [Erkennungsengine Übersicht](/de/sd/detection/) -- Wie alle Schichten zusammenarbeiten

---

## Unterstützte Dateitypen {#file-types}

SD identifiziert Dateitypen mit Magic-Number-Erkennung (Untersuchung der ersten Bytes einer Datei) anstatt auf Dateiendungen zu vertrauen. Dies gewährleistet eine genaue Identifikation, auch wenn Dateien umbenannt wurden oder keine Endungen haben.

### Dateityp-Matrix

Die folgende Tabelle zeigt alle unterstützten Dateitypen und welche Erkennungsschichten für jeden gelten:

| Dateityp | Erweiterungen | Magic-Bytes | Hash | YARA | Heuristik | Archiv-Rekursion |
|----------|---------------|-------------|------|------|-----------|-----------------|
| **PE (Windows)** | .exe, .dll, .sys, .scr, .ocx | `4D 5A` (MZ) | Ja | Ja | Ja | -- |
| **ELF (Linux)** | .so, .o, (keine) | `7F 45 4C 46` | Ja | Ja | Ja | -- |
| **Mach-O (macOS)** | .dylib, .bundle, (keine) | `FE ED FA CE/CF` oder `CE FA ED FE/CF` | Ja | Ja | Ja | -- |
| **Universal Binary** | (keine) | `CA FE BA BE` | Ja | Ja | Ja | -- |
| **PDF** | .pdf | `25 50 44 46` (%PDF) | Ja | Ja | Ja | -- |
| **Office (OLE)** | .doc, .xls, .ppt | `D0 CF 11 E0` | Ja | Ja | Ja | -- |
| **Office (OOXML)** | .docx, .xlsx, .pptx | `50 4B 03 04` (ZIP) + `[Content_Types].xml` | Ja | Ja | Ja | Extrahiert |
| **ZIP** | .zip | `50 4B 03 04` | Ja | Ja | Begrenzt | Rekursiv |
| **7-Zip** | .7z | `37 7A BC AF 27 1C` | Ja | Ja | Begrenzt | Rekursiv |
| **tar** | .tar | `75 73 74 61 72` bei Offset 257 | Ja | Ja | Begrenzt | Rekursiv |
| **gzip** | .gz, .tgz | `1F 8B` | Ja | Ja | Begrenzt | Rekursiv |
| **bzip2** | .bz2 | `42 5A 68` (BZh) | Ja | Ja | Begrenzt | Rekursiv |
| **xz** | .xz | `FD 37 7A 58 5A 00` | Ja | Ja | Begrenzt | Rekursiv |
| **RAR** | .rar | `52 61 72 21` (Rar!) | Ja | Ja | Begrenzt | Rekursiv |
| **CAB** | .cab | `4D 53 43 46` (MSCF) | Ja | Ja | Begrenzt | Rekursiv |
| **ISO** | .iso | `43 44 30 30 31` bei Offset 32769 | Ja | Ja | Begrenzt | Rekursiv |
| **Shell-Skript** | .sh, .bash | `23 21` (#!) | Ja | Ja | Muster | -- |
| **Python** | .py, .pyc | Text / `42 0D 0D 0A` | Ja | Ja | Muster | -- |
| **JavaScript** | .js, .mjs | Text-Erkennung | Ja | Ja | Muster | -- |
| **PowerShell** | .ps1, .psm1 | Text-Erkennung | Ja | Ja | Muster | -- |
| **VBScript** | .vbs, .vbe | Text-Erkennung | Ja | Ja | Muster | -- |
| **Batch** | .bat, .cmd | Text-Erkennung | Ja | Ja | Muster | -- |
| **Java** | .class, .jar | `CA FE BA BE` / ZIP | Ja | Ja | Begrenzt | .jar rekursiv |
| **WebAssembly** | .wasm | `00 61 73 6D` | Ja | Ja | Begrenzt | -- |
| **DEX (Android)** | .dex | `64 65 78 0A` (dex\n) | Ja | Ja | Begrenzt | -- |
| **APK (Android)** | .apk | ZIP + `AndroidManifest.xml` | Ja | Ja | Begrenzt | Rekursiv |

#### Erkennungsschicht-Legende

| Schicht | Bedeutung |
|---------|-----------|
| **Hash** | SHA-256/MD5-Hash gegen Signaturdatenbank geprüft |
| **YARA** | Vollständiges YARA-Regelset auf Dateiinhalt angewendet |
| **Heuristik: Ja** | Vollständige dateityp-spezifische heuristische Analyse (siehe [Heuristik](#heuristics)) |
| **Heuristik: Begrenzt** | Nur grundlegende Entropie- und Strukturprüfungen |
| **Heuristik: Muster** | Textbasiertes Muster-Matching für verdächtige Befehle und Verschleierung |
| **Archiv-Rekursion** | Inhalte werden extrahiert und jede Datei wird einzeln gescannt |

### Magic-Number-Erkennung

SD liest die ersten 8192 Bytes jeder Datei, um ihren Typ zu bestimmen. Dieser Ansatz ist zuverlässiger als erweiterungsbasierte Erkennung:

```
Datei: invoice.pdf.exe
Erweiterung deutet auf: PDF hin
Magic-Bytes: 4D 5A → PE-Executable
SD identifiziert: PE (korrekt)
```

::: warning Erweiterungs-Abweichung
Wenn die Dateiendung nicht mit der erkannten Magic-Number übereinstimmt, fügt SD eine Notiz zum Scan-Bericht hinzu. Erweiterungs-Abweichungen sind eine häufige Social-Engineering-Technik (z.B. `photo.jpg.exe`).
:::

#### Magic-Erkennungs-Priorität

Wenn mehrere Signaturen passen könnten (z.B. ZIP-Magic für sowohl .zip als auch .docx), verwendet SD eine tiefere Inspektion:

1. Magic-Bytes bei Offset 0 lesen
2. Bei Mehrdeutigkeit (z.B. ZIP) die interne Struktur prüfen
3. Für ZIP-basierte Formate nach `[Content_Types].xml` (OOXML), `META-INF/MANIFEST.MF` (JAR), `AndroidManifest.xml` (APK) suchen
4. Auf den generischen Container-Typ zurückfallen

### Rekursives Archiv-Scannen

Wenn SD ein Archiv (ZIP, 7z, tar, gzip, RAR usw.) antrifft, extrahiert es den Inhalt in ein temporäres Verzeichnis und scannt jede Datei einzeln durch die vollständige Erkennungspipeline.

#### Rekursionstiefe

| Einstellung | Standard | Beschreibung |
|-------------|----------|--------------|
| `max_archive_depth` | 5 | Maximale Verschachtelungsebenen für Archive innerhalb von Archiven |
| `max_archive_files` | 10.000 | Maximale Dateien, die aus einem einzelnen Archiv extrahiert werden |
| `max_archive_size_mb` | 500 | Maximale Gesamtgröße der extrahierten Inhalte vor dem Stopp |

Diese Limits verhindern Ressourcenerschöpfung durch Zip-Bomben und tief verschachtelte Archive.

```toml
# ~/.config/sd/config.toml
[scanning]
max_archive_depth = 5
max_archive_files = 10000
max_archive_size_mb = 500
```

::: warning Zip-Bomben
SD erkennt Zip-Bomben (Archive mit extremen Kompressionsverhältnissen) und stoppt die Extraktion, bevor übermäßiger Festplatten- oder Arbeitsspeicher verbraucht wird. Eine Zip-Bomben-Erkennung wird als `SUSPICIOUS` in den Scan-Ergebnissen gemeldet.
:::

#### Passwortgeschützte Archive

SD kann keine passwortgeschützten Archive extrahieren. Diese werden als `übersprungen` in den Scan-Ergebnissen mit einem Hinweis auf die Verschlüsselung gemeldet. Die Archivdatei selbst wird weiterhin gegen Hash- und YARA-Datenbanken geprüft.

### Skript-Erkennung

Für textbasierte Skriptdateien (Shell, Python, JavaScript, PowerShell, VBScript, Batch) wendet SD musterbasierte Heuristiken an:

| Muster | Punkte | Beschreibung |
|--------|--------|--------------|
| Verschleierte Strings | 10-20 | Base64-kodierte Befehle, übermäßige String-Concatenation |
| Download + Execute | 15-25 | `curl/wget` zu `bash/sh` geleitet, `Invoke-WebRequest` + `Invoke-Expression` |
| Reverse Shell | 20-30 | Bekannte Reverse-Shell-Muster (`/dev/tcp`, `nc -e`, `bash -i`) |
| Credential-Zugriff | 10-15 | Lesen von `/etc/shadow`, Browser-Credential-Stores, Keychain |
| Persistenz-Mechanismen | 10-15 | Cron-Jobs, systemd-Dienste, Registry-Schlüssel hinzufügen |

### Nicht unterstützte Dateien

Dateien, die keiner bekannten Magic-Number entsprechen, werden weiterhin gegen Hash- und YARA-Datenbanken geprüft. Heuristische Analyse wird nicht auf unbekannte Dateitypen angewendet. Häufige Beispiele:

- Rohe Binärdaten
- Proprietäre Formate ohne öffentliche Magic-Numbers
- Verschlüsselte Dateien (sofern das Container-Format nicht erkannt wird)

Diese Dateien erscheinen als `type: unknown` in Scan-Berichten und erhalten nur Hash- + YARA-Scannen.

### Nächste Schritte

- [Heuristische Analyse](#heuristics) -- Detaillierte heuristische Prüfungen pro Dateityp
- [YARA-Regeln](#yara-rules) -- Regeln, die auf spezifische Dateiformat-Strukturen abzielen
- [Datei- und Verzeichnisscan](/de/sd/scanning/#file-scan) -- Dateien in der Praxis scannen
- [Erkennungsengine Übersicht](/de/sd/detection/) -- Wie alle Schichten zusammenarbeiten
