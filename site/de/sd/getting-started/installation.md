---
title: Installation
description: SD auf Linux, macOS oder Windows WSL2 installieren -- per Installationsskript, Cargo, Build aus dem Quellcode oder Docker.
---
# Installation

SD unterstützt vier Installationsmethoden. Wählen Sie diejenige, die am besten zu Ihrem Workflow passt.

::: tip Empfohlen
Das **Installationsskript** ist der schnellste Einstieg. Es erkennt Ihre Plattform, lädt die passende Binärdatei herunter und legt sie in Ihrem PATH ab.
:::

## Voraussetzungen

| Anforderung | Minimum | Hinweise |
|-------------|---------|----------|
| Betriebssystem | Linux (x86_64, aarch64), macOS (12+), Windows (WSL2) | Natives Windows wird nicht unterstützt |
| Festplattenplatz | 200 MB | ~50 MB Binärdatei + ~150 MB Signaturdatenbank |
| RAM | 512 MB | 2 GB+ empfohlen für große Verzeichnis-Scans |
| Rust (nur Quellcode-Build) | 1.98 | Nicht benötigt für Skript- oder Docker-Installation |
| Git (nur Quellcode-Build) | 2.30+ | Zum Klonen des Repositorys |
| Docker (nur Docker) | 20.10+ | Oder Podman 3.0+ |

## Methode 1: Installationsskript (Empfohlen)

Das Installationsskript lädt die neueste Release-Binärdatei für Ihre Plattform herunter und legt sie in `/usr/local/bin` ab.

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

Um eine bestimmte Version zu installieren:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash -s -- --version v0.3.0
```

Das Skript unterstützt folgende Umgebungsvariablen:

| Variable | Standard | Beschreibung |
|----------|----------|--------------|
| `INSTALL_DIR` | `/usr/local/bin` | Benutzerdefiniertes Installationsverzeichnis |
| `VERSION` | `latest` | Bestimmte Release-Version |
| `ARCH` | automatisch erkannt | Architektur überschreiben (`x86_64`, `aarch64`) |

## Methode 2: Cargo-Installation

Wenn Sie Rust installiert haben, können Sie direkt von crates.io installieren:

```bash
# Homebrew (macOS/Linux)
brew install sylvode/tap/sd

# Scoop (Windows)
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd

# Or build from source (do not use crates.io `sd`)
git clone https://github.com/sylvode/sd.git && cd sd && cargo build --release
```

Dies kompiliert aus dem Quellcode und legt die Binärdatei `sd` in `~/.cargo/bin/` ab.

::: warning Build-Abhängigkeiten
Cargo-Installation kompiliert native Abhängigkeiten. Unter Debian/Ubuntu benötigen Sie möglicherweise:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
Unter macOS sind die Xcode Command Line Tools erforderlich:
```bash
xcode-select --install
```
:::

## Methode 3: Build aus dem Quellcode

Klonen Sie das Repository und erstellen Sie es im Release-Modus:

```bash
git clone https://github.com/sylvode/sd.git
cd sd
cargo build --release
```

Die Binärdatei befindet sich unter `target/release/sd`. Kopieren Sie sie in Ihren PATH:

```bash
sudo cp target/release/sd /usr/local/bin/sd
```

### Build-Optionen

| Feature-Flag | Standard | Beschreibung |
|-------------|----------|--------------|
| *(default)* | enabled | YARA-X, hash/heuristic scan, `sd tui` terminal UI |
| `ebpf` | optional (Linux) | eBPF kernel runtime monitoring (`--features ebpf`) |

Mit ML-Inferenz-Unterstützung erstellen:

```bash
cargo build --release --features ebpf
# Note: ONNX ML is a library feature in prx-sd-heuristic (`onnx`), not a CLI flag.
```

Desktop-GUI erstellen:

```bash
# Terminal UI is built into the default `sd` binary:
sd tui
```

## Methode 4: Docker

Das offizielle Docker-Image herunterladen:

```bash
docker pull ghcr.io/sylvode/sd:latest
```

Scan durch Einbinden eines Zielverzeichnisses ausführen:

```bash
docker run --rm -v /path/to/scan:/scan ghcr.io/sylvode/sd:latest scan /scan --recursive
```

Für Echtzeitüberwachung als Daemon ausführen:

```bash
docker run -d \
  --name sd \
  --restart unless-stopped \
  -v /home:/watch/home:ro \
  -v /tmp:/watch/tmp:ro \
  ghcr.io/sylvode/sd:latest \
  monitor /watch/home /watch/tmp
```

::: tip Docker Compose
Eine `docker-compose.yml` ist im Repository-Root für Produktionsumgebungen mit automatischen Signatur-Updates verfügbar.
:::

## Plattformhinweise

### Linux

SD funktioniert auf jeder modernen Linux-Distribution. Für Echtzeitüberwachung wird das `inotify`-Subsystem verwendet. Für große Verzeichnisbäume müssen Sie möglicherweise das Watch-Limit erhöhen:

```bash
echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

Rootkit-Erkennung und Arbeitsspeicher-Scan erfordern Root-Rechte.

### macOS

SD verwendet FSEvents für Echtzeitüberwachung unter macOS. Sowohl Apple Silicon (aarch64) als auch Intel (x86_64) werden unterstützt. Das Installationsskript erkennt Ihre Architektur automatisch.

::: warning macOS Gatekeeper
Wenn macOS die Binärdatei blockiert, entfernen Sie das Quarantäne-Attribut:
```bash
xattr -d com.apple.quarantine /usr/local/bin/sd
```
:::

### Windows (WSL2)

SD läuft innerhalb von WSL2 mit der Linux-Binärdatei. Installieren Sie zunächst WSL2 mit einer Linux-Distribution und folgen Sie dann den Linux-Installationsschritten. Natives Windows-Support ist für eine zukünftige Version geplant.

## Installation überprüfen

Nach der Installation überprüfen, ob `sd` funktioniert:

```bash
sd --version
```

Erwartete Ausgabe:

```
sd 0.3.0
```

Vollständigen Systemstatus einschließlich Signaturdatenbank prüfen:

```bash
sd info
```

Dies zeigt die installierte Version, Signaturanzahl, YARA-Regelanzahl und Datenbankpfade an.

## Deinstallation

### Skript / Cargo-Installation

```bash
# Binärdatei entfernen
sudo rm /usr/local/bin/sd
# Oder wenn über Cargo installiert
rm -f ~/.local/bin/sd

# Signaturdatenbank und Konfiguration entfernen
rm -rf ~/.config/sd
rm -rf ~/.local/share/sd
```

### Docker

```bash
docker stop sd && docker rm sd
docker rmi ghcr.io/sylvode/sd:latest
```

## Nächste Schritte

- [Schnellstart](#quickstart) -- In 5 Minuten mit dem Scannen beginnen
- [Datei- und Verzeichnisscan](/de/sd/scanning/#file-scan) -- Vollständige Referenz für den Befehl `sd scan`
- [Übersicht Erkennungsengine](/de/sd/detection/) -- Die mehrschichtige Pipeline verstehen

---

## Schnellstart {#quickstart}

Dieser Leitfaden führt Sie in weniger als 5 Minuten von null bis zum ersten Malware-Scan. Am Ende haben Sie SD installiert, Signaturen aktualisiert und Echtzeitüberwachung eingerichtet.

::: tip Voraussetzungen
Sie benötigen ein Linux- oder macOS-System mit installiertem `curl`. Für andere Methoden und Plattformdetails lesen Sie die [Installationsanleitung](/de/sd/getting-started/installation).
:::

### Schritt 1: SD installieren

Neueste Version mit dem Installationsskript herunterladen und installieren:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

Installation überprüfen:

```bash
sd --version
```

Sie sollten folgende Ausgabe sehen:

```
sd 0.3.0
```

### Schritt 2: Signaturdatenbank aktualisieren

SD wird mit einer eingebauten Blocklist geliefert, aber Sie müssen die neuesten Bedrohungsinformationen für vollständigen Schutz herunterladen. Der Befehl `update` holt Hash-Signaturen und YARA-Regeln von allen konfigurierten Quellen:

```bash
sd update
```

Erwartete Ausgabe:

```
[INFO] Updating hash signatures...
[INFO]   MalwareBazaar: 12,847 hashes (last 48h)
[INFO]   URLhaus: 8,234 hashes
[INFO]   Feodo Tracker: 1,456 hashes
[INFO]   ThreatFox: 5,891 hashes
[INFO] Updating YARA rules...
[INFO]   Built-in rules: 64
[INFO]   Yara-Rules/rules: 12,400
[INFO]   Neo23x0/signature-base: 8,200
[INFO]   ReversingLabs: 9,500
[INFO]   ESET IOC: 3,800
[INFO]   InQuest: 4,836
[INFO] Signature database updated successfully.
[INFO] Total: 28,428 hashes, 38,800 YARA rules
```

::: tip Vollständiges Update
Um die vollständige VirusShare-Datenbank (20M+ MD5-Hashes) einzuschließen, führen Sie aus:
```bash
sd update --full
```
Dies dauert länger, bietet aber maximale Hash-Abdeckung.
:::

### Schritt 3: Datei oder Verzeichnis scannen

Eine einzelne verdächtige Datei scannen:

```bash
sd scan /path/to/suspicious_file
```

Ein ganzes Verzeichnis rekursiv scannen:

```bash
sd scan /home --recursive
```

Beispielausgabe für ein sauberes Verzeichnis:

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 0
Status:  CLEAN

Duration: 2.3s
```

Beispielausgabe wenn Bedrohungen gefunden werden:

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 2

  [MALICIOUS] /home/user/downloads/invoice.exe
    Match: SHA-256 hash (MalwareBazaar)
    Family: Emotet
    Action: None (use --auto-quarantine to isolate)

  [SUSPICIOUS] /home/user/downloads/tool.bin
    Match: Heuristic analysis
    Score: 45/100
    Findings: High entropy (7.8), UPX packed
    Action: None

Duration: 3.1s
```

### Schritt 4: Ergebnisse auswerten und Maßnahmen ergreifen

Für einen detaillierten JSON-Bericht, der für Automatisierung oder Log-Aufnahme geeignet ist:

```bash
sd scan /home --recursive --json
```

```json
{
  "scan_id": "a1b2c3d4",
  "timestamp": "2026-03-21T10:00:00Z",
  "files_scanned": 1847,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "detection_layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924..."
    }
  ],
  "duration_ms": 3100
}
```

Um erkannte Bedrohungen während eines Scans automatisch in Quarantäne zu verschieben:

```bash
sd scan /home --recursive --auto-quarantine
```

Dateien in Quarantäne werden in ein sicheres, verschlüsseltes Verzeichnis verschoben. Sie können sie auflisten und wiederherstellen:

```bash
# Dateien in Quarantäne auflisten
sd quarantine list

# Eine Datei anhand ihrer Quarantäne-ID wiederherstellen
sd quarantine restore QR-20260321-001
```

::: warning Quarantäne
Dateien in Quarantäne sind verschlüsselt und können nicht versehentlich ausgeführt werden. Verwenden Sie `sd quarantine restore` nur, wenn Sie sicher sind, dass die Datei ein Fehlalarm ist.
:::

### Schritt 5: Echtzeitüberwachung aktivieren

Echtzeitmonitor starten, um Verzeichnisse auf neue oder geänderte Dateien zu überwachen:

```bash
sd monitor /home /tmp /var/www
```

Der Monitor läuft im Vordergrund und scannt Dateien, wenn sie erstellt oder geändert werden:

```
[INFO] Monitoring 3 directories...
[INFO] Press Ctrl+C to stop.
[2026-03-21 10:05:32] SCAN /home/user/downloads/update.bin → CLEAN
[2026-03-21 10:07:15] SCAN /tmp/payload.sh → [MALICIOUS] YARA: linux_backdoor_reverse_shell
```

Um den Monitor als Hintergrunddienst auszuführen:

```bash
# systemd-Dienst installieren und starten
sd service install
sd service start

# Dienststatus prüfen
sd service status
```

### Was Sie jetzt haben

Nach Abschluss dieser Schritte verfügt Ihr System über:

| Komponente | Status |
|------------|--------|
| `sd`-Binärdatei | Im PATH installiert |
| Hash-Datenbank | 28.000+ SHA-256/MD5-Hashes in LMDB |
| YARA-Regeln | 38.800+ Regeln aus 8 Quellen |
| Echtzeitmonitor | Überwacht angegebene Verzeichnisse |

### Nächste Schritte

- [Datei- und Verzeichnisscan](/de/sd/scanning/#file-scan) -- Alle `sd scan`-Optionen erkunden, einschließlich Threads, Ausschlüsse und Größenbeschränkungen
- [Arbeitsspeicher-Scan](/de/sd/scanning/#memory-scan) -- Laufenden Prozessarbeitsspeicher auf In-Memory-Bedrohungen scannen
- [Rootkit-Erkennung](/de/sd/scanning/#rootkit) -- Kernel- und Userspace-Rootkits prüfen
- [Erkennungsengine](/de/sd/detection/) -- Verstehen, wie die mehrschichtige Pipeline funktioniert
- [YARA-Regeln](/de/sd/detection/#yara-rules) -- Über Regelquellen und benutzerdefinierte Regeln lernen
