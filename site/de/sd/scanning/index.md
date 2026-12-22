---
title: Scannen
---

# Scannen

---

## Datei- und Verzeichnisscan {#file-scan}

Der Befehl `sd scan` ist die primäre Methode, um Dateien und Verzeichnisse auf Malware zu prüfen. Er führt jede Datei durch die mehrschichtige Erkennungspipeline -- Hash-Matching, YARA-Regeln und heuristische Analyse -- und meldet ein Urteil für jede Datei.

### Grundlegende Verwendung

Eine einzelne Datei scannen:

```bash
sd scan /path/to/file
```

Ein Verzeichnis (standardmäßig nicht rekursiv) scannen:

```bash
sd scan /home/user/downloads
```

Ein Verzeichnis und alle Unterverzeichnisse scannen:

```bash
sd scan /home --recursive
```

### Befehlsoptionen

| Option | Kurz | Standard | Beschreibung |
|--------|------|----------|--------------|
| `--recursive` | `-r` | aus | Rekursiv in Unterverzeichnisse |
| `--json` | `-j` | aus | Ergebnisse im JSON-Format ausgeben |
| `--threads` | `-t` | CPU-Kerne | Anzahl paralleler Scan-Threads |
| `--auto-quarantine` | `-q` | aus | Erkannte Bedrohungen automatisch in Quarantäne |
| `--remediate` | | aus | Automatische Bereinigung versuchen (löschen/quarantäne basierend auf Richtlinie) |
| `--exclude` | `-e` | keine | Glob-Muster zum Ausschließen von Dateien oder Verzeichnissen |
| `--report` | | keine | Scan-Bericht in Dateipfad schreiben |
| `--max-size-mb` | | 100 | Dateien überspringen, die größer als diese Größe in Megabyte sind |
| `--no-yara` | | aus | YARA-Regel-Scannen überspringen |
| `--no-heuristics` | | aus | Heuristische Analyse überspringen |
| `--min-severity` | | `suspicious` | Minimaler Schweregrad für Bericht (`suspicious` oder `malicious`) |

### Erkennungsablauf

Wenn `sd scan` eine Datei verarbeitet, durchläuft sie die Erkennungspipeline in Reihenfolge:

```
Datei → Magic-Number-Erkennung → Dateityp bestimmen
  │
  ├─ Schicht 1: SHA-256 Hash-Lookup (LMDB)
  │   Treffer → BÖSARTIG (sofort, ~1μs pro Datei)
  │
  ├─ Schicht 2: YARA-X-Regel-Scan (38.800+ Regeln)
  │   Treffer → BÖSARTIG mit Regelname
  │
  ├─ Schicht 3: Heuristische Analyse (dateityp-bewusst)
  │   Score ≥ 60 → BÖSARTIG
  │   Score 30-59 → VERDÄCHTIG
  │   Score < 30 → SAUBER
  │
  └─ Ergebnisaggregation → höchster Schweregrad gewinnt
```

Die Pipeline hat einen Kurzschluss: Wenn ein Hash-Treffer gefunden wird, werden YARA- und heuristische Analyse für diese Datei übersprungen. Dies macht das Scannen großer Verzeichnisse schnell -- die meisten sauberen Dateien werden in Mikrosekunden auf Hash-Ebene aufgelöst.

### Ausgabeformate

#### Menschenlesbar (Standard)

```bash
sd scan /home/user/downloads --recursive
```

```
SD Scan Report
==================
Scanned: 3,421 files (1.2 GB)
Skipped: 14 files (exceeded max size)
Threats: 3 (2 malicious, 1 suspicious)

  [MALICIOUS] /home/user/downloads/invoice.exe
    Layer:   Hash match (SHA-256)
    Source:  MalwareBazaar
    Family:  Emotet
    SHA-256: e3b0c44298fc1c149afbf4c8996fb924...

  [MALICIOUS] /home/user/downloads/patch.scr
    Layer:   YARA rule
    Rule:    win_ransomware_lockbit3
    Source:  ReversingLabs

  [SUSPICIOUS] /home/user/downloads/updater.bin
    Layer:   Heuristic analysis
    Score:   42/100
    Findings:
      - High section entropy: 7.91 (packed)
      - Suspicious API imports: VirtualAllocEx, WriteProcessMemory
      - Non-standard PE timestamp

Duration: 5.8s (589 files/s)
```

#### JSON-Ausgabe

```bash
sd scan /path --recursive --json
```

```json
{
  "scan_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "timestamp": "2026-03-21T14:30:00Z",
  "files_scanned": 3421,
  "files_skipped": 14,
  "total_bytes": 1288490188,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
      "md5": "d41d8cd98f00b204e9800998ecf8427e"
    }
  ],
  "duration_ms": 5800,
  "throughput_files_per_sec": 589
}
```

#### Berichtsdatei

Ergebnisse für die Archivierung in eine Datei schreiben:

```bash
sd scan /srv/web --recursive --report /var/log/sd/scan-report.json
```

### Ausschlussmuster

Verwenden Sie `--exclude`, um Dateien oder Verzeichnisse zu überspringen, die Glob-Mustern entsprechen. Mehrere Muster können angegeben werden:

```bash
sd scan /home --recursive \
  --exclude "*.log" \
  --exclude "node_modules/**" \
  --exclude ".git/**" \
  --exclude "/home/user/VMs/**"
```

::: tip Performance
Das Ausschließen großer Verzeichnisse wie `node_modules`, `.git` und VM-Images verbessert die Scan-Geschwindigkeit erheblich.
:::

### Auto-Quarantäne

Das Flag `--auto-quarantine` verschiebt erkannte Bedrohungen während des Scans in den Quarantänetresor:

```bash
sd scan /tmp --recursive --auto-quarantine
```

```
[MALICIOUS] /tmp/dropper.exe → Quarantined (QR-20260321-007)
```

Dateien in Quarantäne werden mit AES-256 verschlüsselt und in `~/.local/share/sd/quarantine/` gespeichert. Sie können nicht versehentlich ausgeführt werden. Weitere Informationen finden Sie in der [Quarantäne-Dokumentation](/de/sd/quarantine/).

### Beispielszenarien

#### CI/CD-Pipeline-Scan

Build-Artefakte vor der Bereitstellung scannen:

```bash
sd scan ./dist --recursive --json --min-severity suspicious
```

Verwenden Sie den Exit-Code für Automatisierung: `0` = sauber, `1` = Bedrohungen gefunden, `2` = Scan-Fehler.

#### Web-Server-Täglicher Scan

Einen nächtlichen Scan der web-zugänglichen Verzeichnisse planen:

```bash
sd scan /var/www /srv/uploads --recursive \
  --auto-quarantine \
  --report /var/log/sd/daily-$(date +%Y%m%d).json \
  --exclude "*.log"
```

#### Forensische Untersuchung

Ein als schreibgeschützt eingehängtes Datenträger-Image scannen:

```bash
sudo mount -o ro /dev/sdb1 /mnt/evidence
sd scan /mnt/evidence --recursive --json --threads 1 --max-size-mb 500
```

::: warning Große Scans
Beim Scannen von Millionen von Dateien verwenden Sie `--threads`, um die Ressourcennutzung zu steuern, und `--max-size-mb`, um überdimensionale Dateien zu überspringen, die den Scan verlangsamen können.
:::

#### Home-Verzeichnis-Schnellprüfung

Schnell-Scan häufiger Bedrohungsstandorte:

```bash
sd scan ~/Downloads ~/Desktop /tmp --recursive
```

### Performance-Optimierung

| Dateien | Ungefähre Zeit | Hinweise |
|---------|----------------|----------|
| 1.000 | < 1 Sekunde | Hash-Schicht löst die meisten Dateien auf |
| 10.000 | 2-5 Sekunden | YARA-Regeln fügen ~0,3 ms pro Datei hinzu |
| 100.000 | 20-60 Sekunden | Abhängig von Dateigrößen und -typen |
| 1.000.000+ | 5-15 Minuten | `--threads` und `--exclude` verwenden |

Faktoren, die die Scan-Geschwindigkeit beeinflussen:

- **Festplatten-I/O** -- SSD ist 5-10x schneller als HDD für zufällige Lesevorgänge
- **Dateigrößenverteilung** -- Viele kleine Dateien sind schneller als wenige große Dateien
- **Erkennungsschichten** -- Nur-Hash-Scans (`--no-yara --no-heuristics`) sind am schnellsten
- **Thread-Anzahl** -- Mehr Threads helfen auf Mehrkern-Systemen mit schnellem Speicher

### Nächste Schritte

- [Arbeitsspeicher-Scan](#memory-scan) -- Laufenden Prozessarbeitsspeicher scannen
- [Rootkit-Erkennung](#rootkit) -- Auf Kernel-Ebene-Bedrohungen prüfen
- [USB-Scan](#usb-scan) -- Wechselmedien scannen
- [Erkennungsengine](/de/sd/detection/) -- Funktionsweise jeder Erkennungsschicht

---

## Prozessarbeitsspeicher-Scan {#memory-scan}

Der Befehl `sd scan-memory` scannt den Arbeitsspeicher laufender Prozesse, um dateilose Malware, eingeschleuste Shellcodes und In-Memory-Bedrohungen zu erkennen, die die Festplatte nie berühren. Dies ist unerlässlich, um fortgeschrittene Bedrohungen abzufangen, die das traditionelle dateibasierte Scannen umgehen.

::: warning Anforderungen
- **Root-Rechte erforderlich** -- Arbeitsspeicher-Scannen liest `/proc/<pid>/mem`, was Root oder `CAP_SYS_PTRACE` erfordert.
- **Nur Linux** -- Prozessarbeitsspeicher-Scannen wird derzeit nur unter Linux unterstützt. macOS-Unterstützung ist geplant.
:::

### Funktionsweise

Prozessarbeitsspeicher-Scannen liest die virtuellen Speicher-Mappings eines laufenden Prozesses und wendet dieselbe Erkennungspipeline an, die für Datei-Scannen verwendet wird:

1. **Speicherregionen aufzählen** -- `/proc/<pid>/maps` parsen, um lesbare Speichersegmente zu finden (Heap, Stack, anonyme Mappings, gemappte Dateien).
2. **Speicherinhalt lesen** -- Jede Region von `/proc/<pid>/mem` lesen.
3. **YARA-Regel-Scan** -- In-Memory YARA-Regeln anwenden, die für die Erkennung von Shellcode-Mustern, eingeschleusten DLLs und bekannten Malware-Signaturen im Speicher optimiert sind.
4. **Musteranalyse** -- Auf verdächtige Muster wie RWX-Speicherregionen, PE-Header in nicht datei-gesicherten Mappings und bekannte Exploit-Payloads prüfen.

### Grundlegende Verwendung

Alle laufenden Prozesse scannen:

```bash
sudo sd scan-memory
```

Einen bestimmten Prozess nach PID scannen:

```bash
sudo sd scan-memory --pid 1234
```

Mehrere bestimmte Prozesse scannen:

```bash
sudo sd scan-memory --pid 1234 --pid 5678 --pid 9012
```

### Befehlsoptionen

| Option | Kurz | Standard | Beschreibung |
|--------|------|----------|--------------|
| `--pid` | `-p` | alle | Nur die angegebene Prozess-ID scannen (wiederholbar) |
| `--json` | `-j` | aus | Ergebnisse im JSON-Format ausgeben |
| `--exclude-pid` | | keine | Bestimmte PIDs vom Scannen ausschließen |
| `--exclude-user` | | keine | Prozesse eines bestimmten Benutzers ausschließen |
| `--min-region-size` | | 4096 | Minimale Speicherregionsgröße zum Scannen (Bytes) |
| `--skip-mapped-files` | | aus | Datei-gesicherte Speicherregionen überspringen |

### Ausgabe-Beispiel

```bash
sudo sd scan-memory
```

```
SD Memory Scan Report
=========================
Processes scanned: 142
Memory regions scanned: 8,451
Total memory scanned: 4.2 GB

  [MALICIOUS] PID 3847 (svchost)
    Region:  0x7f4a00000000-0x7f4a00040000 (anon, RWX)
    Match:   YARA rule: memory_cobalt_strike_beacon
    Details: CobaltStrike Beacon shellcode detected in anonymous RWX mapping

  [SUSPICIOUS] PID 12045 (python3)
    Region:  0x7f8b10000000-0x7f8b10010000 (anon, RWX)
    Match:   Pattern analysis
    Details: Executable code in anonymous RWX region, possible shellcode injection

Duration: 12.4s
```

#### JSON-Ausgabe

```bash
sudo sd scan-memory --pid 3847 --json
```

```json
{
  "scan_type": "memory",
  "timestamp": "2026-03-21T15:00:00Z",
  "processes_scanned": 1,
  "regions_scanned": 64,
  "threats": [
    {
      "pid": 3847,
      "process_name": "svchost",
      "region_start": "0x7f4a00000000",
      "region_end": "0x7f4a00040000",
      "region_perms": "rwx",
      "region_type": "anonymous",
      "verdict": "malicious",
      "rule": "memory_cobalt_strike_beacon",
      "description": "CobaltStrike Beacon shellcode detected"
    }
  ]
}
```

### Anwendungsfälle

#### Incident Response

Während einer aktiven Untersuchung alle Prozesse scannen, um kompromittierte Dienste zu finden:

```bash
sudo sd scan-memory --json > /evidence/memory-scan-$(date +%s).json
```

#### Erkennung dateiloser Malware

Moderne Malware wird oft vollständig im Arbeitsspeicher ausgeführt, ohne auf die Festplatte zu schreiben. Häufige Techniken umfassen:

- **Prozess-Injektion** -- Malware injiziert Code in legitime Prozesse mit `ptrace` oder `/proc/pid/mem`-Schreibvorgängen
- **Reflective DLL-Laden** -- Eine DLL wird aus dem Arbeitsspeicher geladen, ohne das Dateisystem zu berühren
- **Shellcode-Ausführung** -- Roher Shellcode wird in RWX-Speicher allokiert und direkt ausgeführt

`sd scan-memory` erkennt diese Muster durch Suche nach:

| Indikator | Beschreibung |
|-----------|--------------|
| RWX anonyme Mappings | Ausführbarer Code in nicht datei-gesichertem Speicher |
| PE-Header im Speicher | Windows-PE-Strukturen im Linux-Prozessarbeitsspeicher (plattformübergreifende Payloads) |
| Bekannte Shellcode-Signaturen | Metasploit, CobaltStrike, Sliver-Beacon-Muster |
| Verdächtige Syscall-Stubs | Gehakte oder gepatchte Syscall-Einstiegspunkte |

#### Server-Gesundheitsprüfung

Periodische Arbeitsspeicher-Scans auf Produktionsservern ausführen:

```bash
# Zu Cron hinzufügen: alle 6 Stunden scannen
0 */6 * * * root /usr/local/bin/sd scan-memory --json --exclude-user nobody >> /var/log/sd/memory-scan.log 2>&1
```

::: tip Performance-Auswirkungen
Arbeitsspeicher-Scannen liest Prozessarbeitsspeicher und kann kurzzeitig I/O erhöhen. Auf Produktionsservern sollten Scans in Zeiten geringen Datenverkehrs oder unter Ausschluss nicht-kritischer Prozesse durchgeführt werden.
:::

### Einschränkungen

- Arbeitsspeicher-Scannen liest einen Schnappschuss des Prozessarbeitsspeichers zum Zeitpunkt des Scans. Sich schnell ändernde Speicherregionen können unvollständige Ergebnisse liefern.
- Kernel-Arbeitsspeicher wird von `scan-memory` nicht gescannt. Verwenden Sie `sd check-rootkit` für Kernel-Ebene-Bedrohungserkennung.
- Stark verschleierte oder verschlüsselte In-Memory-Payloads können YARA-Regeln umgehen. Die Musteranalyse-Schicht bietet einen sekundären Erkennungsmechanismus.

### Nächste Schritte

- [Rootkit-Erkennung](#rootkit) -- Kernel- und Userspace-Rootkits erkennen
- [Datei- und Verzeichnisscan](#file-scan) -- Traditionelles dateibasiertes Scannen
- [YARA-Regeln](/de/sd/detection/#yara-rules) -- Die für Arbeitsspeicher-Scannen verwendete Regel-Engine verstehen
- [Erkennungsengine](/de/sd/detection/) -- Funktionsweise aller Erkennungsschichten

---

## Rootkit-Erkennung {#rootkit}

Der Befehl `sd check-rootkit` führt tiefgreifende System-Integritätsprüfungen durch, um sowohl Kernel-Ebene- als auch Userspace-Rootkits zu erkennen. Rootkits gehören zu den gefährlichsten Malware-Typen, weil sie ihre Anwesenheit vor Standard-System-Tools verbergen und dadurch für herkömmliche Datei-Scanner unsichtbar sind.

::: warning Anforderungen
- **Root-Rechte erforderlich** -- Rootkit-Erkennung liest Kernel-Datenstrukturen und System-Interna.
- **Nur Linux** -- Diese Funktion basiert auf `/proc`, `/sys` und Linux-spezifischen Kernel-Schnittstellen.
:::

### Was erkannt wird

SD prüft auf Rootkit-Präsenz über mehrere Vektoren:

#### Kernel-Ebene-Prüfungen

| Prüfung | Beschreibung |
|---------|--------------|
| Versteckte Kernel-Module | Geladene Module aus `/proc/modules` gegen `sysfs`-Einträge vergleichen, um Diskrepanzen zu finden |
| System-Call-Tabellen-Hooks | Syscall-Tabellen-Einträge gegen bekannte Kernel-Symbole verifizieren |
| `/proc`-Inkonsistenzen | Prozesse erkennen, die vor `/proc` versteckt sind, aber durch andere Schnittstellen sichtbar sind |
| Kernel-Symbol-Manipulation | Auf geänderte Funktionszeiger in wichtigen Kernel-Strukturen prüfen |
| Interrupt-Deskriptor-Tabelle | IDT-Einträge auf unerwartete Änderungen prüfen |

#### Userspace-Prüfungen

| Prüfung | Beschreibung |
|---------|--------------|
| Versteckte Prozesse | `readdir(/proc)`-Ergebnisse mit brute-force PID-Enumeration gegenüberstellen |
| LD_PRELOAD-Injektion | Auf bösartige Shared Libraries prüfen, die über `LD_PRELOAD` oder `/etc/ld.so.preload` geladen werden |
| Binärdatei-Ersatz | Integrität kritischer System-Binärdateien verifizieren (`ls`, `ps`, `netstat`, `ss`, `lsof`) |
| Versteckte Dateien | Dateien erkennen, die durch Abfangen des `getdents`-Syscalls versteckt werden |
| Verdächtige Cron-Einträge | Crontabs auf verschleierte oder kodierte Befehle scannen |
| Systemd-Dienst-Manipulation | Auf nicht autorisierte oder geänderte systemd-Units prüfen |
| SSH-Backdoors | Auf nicht autorisierte SSH-Schlüssel, geänderte `sshd_config` oder backdoored `sshd`-Binärdateien prüfen |
| Netzwerk-Listener | Versteckte Netzwerk-Sockets identifizieren, die von `ss`/`netstat` nicht angezeigt werden |

### Grundlegende Verwendung

Eine vollständige Rootkit-Prüfung ausführen:

```bash
sudo sd check-rootkit
```

Beispiel-Ausgabe:

```
SD Rootkit Check
====================
System: Linux 6.12.48 x86_64
Checks: 14 performed

Kernel Checks:
  [PASS] Kernel module list consistency
  [PASS] System call table integrity
  [PASS] /proc filesystem consistency
  [PASS] Kernel symbol verification
  [PASS] Interrupt descriptor table

Userspace Checks:
  [PASS] Hidden process detection
  [WARN] LD_PRELOAD check
    /etc/ld.so.preload exists with entry: /usr/lib/libfakeroot.so
  [PASS] Critical binary integrity
  [PASS] Hidden file detection
  [PASS] Cron entry audit
  [PASS] Systemd service audit
  [PASS] SSH configuration check
  [PASS] Network listener verification
  [PASS] /dev suspicious entries

Summary: 13 passed, 1 warning, 0 critical
```

### Befehlsoptionen

| Option | Kurz | Standard | Beschreibung |
|--------|------|----------|--------------|
| `--json` | `-j` | aus | Ergebnisse im JSON-Format ausgeben |
| `--kernel-only` | | aus | Nur Kernel-Ebene-Prüfungen ausführen |
| `--userspace-only` | | aus | Nur Userspace-Prüfungen ausführen |
| `--baseline` | | keine | Pfad zu einer Baseline-Datei für Vergleich |
| `--save-baseline` | | keine | Aktuellen Zustand als Baseline speichern |

### Baseline-Vergleich

Für laufende Überwachung eine Baseline des bekannt-sauberen Systemzustands erstellen und zukünftige Prüfungen damit vergleichen:

```bash
# Baseline auf einem bekannt-sauberen System erstellen
sudo sd check-rootkit --save-baseline /etc/sd/rootkit-baseline.json

# Zukünftige Prüfungen vergleichen mit Baseline
sudo sd check-rootkit --baseline /etc/sd/rootkit-baseline.json
```

Die Baseline erfasst Kernel-Modul-Listen, Syscall-Tabellen-Hashes, kritische Binärdatei-Prüfsummen und Netzwerk-Listener-Zustände. Jede Abweichung löst einen Alarm aus.

### JSON-Ausgabe

```bash
sudo sd check-rootkit --json
```

```json
{
  "timestamp": "2026-03-21T16:00:00Z",
  "system": {
    "kernel": "6.12.48",
    "arch": "x86_64",
    "hostname": "web-server-01"
  },
  "checks": [
    {
      "name": "kernel_modules",
      "category": "kernel",
      "status": "pass",
      "details": "142 modules, all consistent"
    },
    {
      "name": "ld_preload",
      "category": "userspace",
      "status": "warning",
      "details": "/etc/ld.so.preload contains: /usr/lib/libfakeroot.so",
      "recommendation": "Verify this entry is expected. Remove if unauthorized."
    }
  ],
  "summary": {
    "total": 14,
    "passed": 13,
    "warnings": 1,
    "critical": 0
  }
}
```

### Beispiel: Erkennung eines Kernel-Modul-Rootkits

Wenn ein Rootkit ein Kernel-Modul versteckt, erkennt `sd check-rootkit` die Inkonsistenz:

```
Kernel Checks:
  [CRITICAL] Kernel module list consistency
    Module found in /sys/module/ but missing from /proc/modules:
      - syskit (size: 45056, loaded at: 0xffffffffc0a00000)
    This is a strong indicator of a hidden kernel module rootkit.
    Recommendation: Boot from trusted media and investigate.
```

::: warning Kritische Befunde
Ein `CRITICAL`-Befund des Rootkit-Checkers sollte als ernsthafter Sicherheitsvorfall behandelt werden. Versuchen Sie keine Bereinigung auf einem möglicherweise kompromittierten System. Isolieren Sie stattdessen die Maschine und untersuchen Sie von vertrauenswürdigen Medien aus.
:::

### Regelmäßige Prüfungen planen

Rootkit-Prüfungen in Ihre Monitoring-Routine aufnehmen:

```bash
# Cron: alle 4 Stunden prüfen
0 */4 * * * root /usr/local/bin/sd check-rootkit --json >> /var/log/sd/rootkit-check.log 2>&1
```

### Nächste Schritte

- [Arbeitsspeicher-Scan](#memory-scan) -- In-Memory-Bedrohungen in laufenden Prozessen erkennen
- [Datei- und Verzeichnisscan](#file-scan) -- Traditionelles dateibasiertes Scannen
- [USB-Scan](#usb-scan) -- Wechselmedien beim Anschließen scannen
- [Erkennungsengine](/de/sd/detection/) -- Übersicht aller Erkennungsschichten

---

## USB-Gerätescan {#usb-scan}

Der Befehl `sd scan-usb` erkennt angeschlossene USB-Wechselspeichergeräte und scannt ihren Inhalt auf Malware. Dies ist in Umgebungen entscheidend, in denen USB-Laufwerke ein häufiger Malware-Übertragungsvektor sind, wie z.B. Air-Gap-Netzwerke, gemeinsam genutzte Workstations und industrielle Steuerungssysteme.

### Funktionsweise

Bei Aufruf führt `sd scan-usb` folgende Schritte aus:

1. **Geräteerkennung** -- Block-Geräte über `/sys/block/` aufzählen und Wechselgeräte (USB-Massenspeicher) identifizieren.
2. **Mount-Erkennung** -- Prüfen, ob das Gerät bereits eingehängt ist. Falls nicht, kann es optional in einem schreibgeschützten Modus in ein temporäres Verzeichnis eingehängt werden.
3. **Vollständiger Scan** -- Die vollständige Erkennungspipeline (Hash-Matching, YARA-Regeln, heuristische Analyse) auf alle Dateien des Geräts anwenden.
4. **Bericht** -- Einen Scan-Bericht mit Urteilen pro Datei erstellen.

::: tip Auto-Einhängen
Standardmäßig scannt `sd scan-usb` bereits eingehängte Geräte. Verwenden Sie `--auto-mount`, um nicht eingehängte USB-Geräte automatisch im schreibgeschützten Modus zum Scannen einzuhängen.
:::

### Grundlegende Verwendung

Alle angeschlossenen USB-Speichergeräte scannen:

```bash
sd scan-usb
```

Beispiel-Ausgabe:

```
SD USB Scan
===============
Detected USB devices:
  /dev/sdb1 → /media/user/USB_DRIVE (vfat, 16 GB)

Scanning /media/user/USB_DRIVE...
Scanned: 847 files (2.1 GB)
Threats: 1

  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe
    Layer:   YARA rule
    Rule:    win_worm_usb_spreader
    Details: USB worm with autorun.inf exploitation

Duration: 4.2s
```

### Befehlsoptionen

| Option | Kurz | Standard | Beschreibung |
|--------|------|----------|--------------|
| `--auto-quarantine` | `-q` | aus | Erkannte Bedrohungen automatisch in Quarantäne |
| `--auto-mount` | | aus | Nicht eingehängte USB-Geräte im schreibgeschützten Modus einhängen |
| `--device` | `-d` | alle | Nur ein bestimmtes Gerät scannen (z.B. `/dev/sdb1`) |
| `--json` | `-j` | aus | Ergebnisse im JSON-Format ausgeben |
| `--eject-after` | | aus | Gerät nach dem Scannen sicher auswerfen |
| `--max-size-mb` | | 100 | Dateien überspringen, die größer als diese Größe sind |

### Auto-Quarantäne

Auf USB-Geräten gefundene Bedrohungen automatisch isolieren:

```bash
sd scan-usb --auto-quarantine
```

```
Scanning /media/user/USB_DRIVE...
  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe → Quarantined (QR-20260321-012)
  [MALICIOUS] /media/user/USB_DRIVE/.hidden/payload.bin → Quarantined (QR-20260321-013)

Threats quarantined: 2
Safe to use: Review remaining files before opening.
```

::: warning Wichtig
Wenn `--auto-quarantine` beim USB-Scan verwendet wird, werden die bösartigen Dateien in den lokalen Quarantänetresor auf dem Host-Rechner verschoben, nicht vom USB-Gerät gelöscht. Die Originaldateien auf dem USB verbleiben, es sei denn, Sie verwenden auch `--remediate`.
:::

### Bestimmte Geräte scannen

Wenn mehrere USB-Geräte angeschlossen sind, ein bestimmtes scannen:

```bash
sd scan-usb --device /dev/sdb1
```

Erkannte USB-Geräte auflisten ohne zu scannen:

```bash
sd scan-usb --list
```

```
Detected USB storage devices:
  1. /dev/sdb1  Kingston DataTraveler  16 GB  vfat  Mounted: /media/user/USB_DRIVE
  2. /dev/sdc1  SanDisk Ultra          64 GB  exfat Not mounted
```

### JSON-Ausgabe

```bash
sd scan-usb --json
```

```json
{
  "scan_type": "usb",
  "timestamp": "2026-03-21T17:00:00Z",
  "devices": [
    {
      "device": "/dev/sdb1",
      "label": "USB_DRIVE",
      "filesystem": "vfat",
      "size_gb": 16,
      "mount_point": "/media/user/USB_DRIVE",
      "files_scanned": 847,
      "threats": [
        {
          "path": "/media/user/USB_DRIVE/autorun.exe",
          "verdict": "malicious",
          "layer": "yara",
          "rule": "win_worm_usb_spreader"
        }
      ]
    }
  ]
}
```

### Häufige USB-Bedrohungen

USB-Geräte werden häufig zur Übertragung folgender Malware-Typen verwendet:

| Bedrohungstyp | Beschreibung | Erkennungsschicht |
|---------------|--------------|-------------------|
| Autorun-Würmer | Nutzen `autorun.inf` zur Ausführung unter Windows | YARA-Regeln |
| USB-Dropper | Getarnte Executables (z.B. `document.pdf.exe`) | Heuristik + YARA |
| BadUSB-Payloads | Skripte für HID-Emulations-Angriffe | Dateianalyse |
| Ransomware-Träger | Verschlüsselte Payloads, die beim Kopieren aktivieren | Hash + YARA |
| Datenexfiltrations-Tools | Werkzeuge zum Sammeln und Extrahieren von Daten | Heuristische Analyse |

### Integration mit Echtzeitüberwachung

Sie können USB-Scannen mit dem `sd monitor`-Daemon kombinieren, um USB-Geräte automatisch beim Anschließen zu scannen:

```bash
sd monitor --watch-usb /home /tmp
```

Dies startet den Echtzeit-Dateimonitor und fügt USB-Auto-Scan-Funktionalität hinzu. Wenn ein neues USB-Gerät über udev erkannt wird, wird es automatisch gescannt.

::: tip Kiosk-Modus
Für öffentliche Terminals oder gemeinsam genutzte Workstations kombinieren Sie `--watch-usb` mit `--auto-quarantine`, um Bedrohungen von USB-Geräten automatisch zu neutralisieren, ohne Benutzereingriff.
:::

### Nächste Schritte

- [Datei- und Verzeichnisscan](#file-scan) -- Vollständige Referenz für `sd scan`
- [Arbeitsspeicher-Scan](#memory-scan) -- Laufenden Prozessarbeitsspeicher scannen
- [Rootkit-Erkennung](#rootkit) -- Auf Systemebene-Bedrohungen prüfen
- [Erkennungsengine](/de/sd/detection/) -- Funktionsweise der mehrschichtigen Pipeline
