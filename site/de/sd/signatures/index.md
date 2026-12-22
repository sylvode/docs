---
title: Bedrohungsgeheimdienst Übersicht
description: Architektur der SD-Signaturdatenbank einschließlich Hash-Signaturen, YARA-Regeln, IOC-Feeds und ClamAV-Integration.
---
# Bedrohungsgeheimdienst Übersicht

SD aggregiert Bedrohungsgeheimdienste aus mehreren Open-Source- und Community-Quellen in eine einheitliche lokale Datenbank. Dieser mehrschichtige Ansatz gewährleistet breite Abdeckung -- von bekannten Malware-Hashes über Verhaltens-Musterregeln bis hin zu Netzwerk-Indikatoren für Kompromittierung.

## Signaturkategorien

SD organisiert Bedrohungsgeheimdienste in vier Kategorien:

| Kategorie | Quellen | Anzahl | Lookup-Geschwindigkeit | Speicher |
|-----------|---------|--------|----------------------|---------|
| **Hash-Signaturen** | 7 Quellen | Millionen SHA-256/MD5 | O(1) via LMDB | ~500 MB |
| **YARA-Regeln** | 8 Quellen | 38.800+ Regeln | Muster-Matching | ~15 MB |
| **IOC-Feeds** | 5 Quellen | 585.000+ Indikatoren | Trie / Hash-Map | ~25 MB |
| **ClamAV-Datenbank** | 1 Quelle | 11.000.000+ Signaturen | ClamAV-Engine | ~300 MB |

### Hash-Signaturen

Die schnellste Erkennungsschicht. Jede Datei wird beim Scannen gehasht und gegen eine lokale LMDB-Datenbank mit bekannten bösartigen Datei-Hashes geprüft:

- **abuse.ch MalwareBazaar** -- SHA-256-Hashes aktueller Malware-Samples (rollendes 48-Stunden-Fenster)
- **abuse.ch URLhaus** -- SHA-256-Hashes von Dateien, die über bösartige URLs verteilt werden
- **abuse.ch Feodo Tracker** -- SHA-256-Hashes von Banking-Trojanern (Emotet, Dridex, TrickBot)
- **abuse.ch ThreatFox** -- SHA-256-IOCs aus Community-Einreichungen
- **abuse.ch SSL Blacklist** -- SHA-1-Fingerabdrücke von bösartigen SSL-Zertifikaten
- **VirusShare** -- 20.000.000+ MD5-Hashes (verfügbar mit `--full`-Update)
- **Eingebaute Blocklist** -- Fest programmierte Hashes für EICAR-Testdatei, WannaCry, NotPetya, Emotet

### YARA-Regeln

Muster-Matching-Regeln, die Malware durch Code-Muster, Strings und Struktur statt durch exakte Hashes identifizieren. Dies erkennt Varianten und Familien von Malware:

- **Eingebaute Regeln** -- 64 kuratierte Regeln für Ransomware, Trojaner, Backdoors, Rootkits, Miner, Webshells
- **Yara-Rules/rules** -- Community-gepflegte Regeln für Emotet, TrickBot, CobaltStrike, Mirai, LockBit
- **Neo23x0/signature-base** -- Hochwertige Regeln für APT29, Lazarus, Krypto-Mining, Webshells
- **ReversingLabs YARA** -- Kommerziell-grade Open-Source-Regeln für Trojaner, Ransomware, Backdoors
- **ESET IOC** -- APT-Tracking-Regeln für Turla, Interception und andere fortgeschrittene Bedrohungen
- **InQuest** -- Spezialisierte Regeln für bösartige Dokumente (OLE, DDE-Exploits)
- **Elastic Security** -- Erkennungsregeln vom Elastic-Bedrohungsforschungs-Team
- **Google GCTI** -- YARA-Regeln von Google Cloud Threat Intelligence

### IOC-Feeds

Netzwerk-Indikatoren für Kompromittierung zur Erkennung von Verbindungen zu bekannt-bösartiger Infrastruktur:

- **IPsum** -- Aggregierte bösartige IP-Reputationsliste (Multi-Quellen-Scoring)
- **FireHOL** -- Kuratierte IP-Blocklists auf mehreren Bedrohungsstufen
- **Emerging Threats** -- Suricata/Snort-Regeln zu IP/Domain-IOCs konvertiert
- **SANS ISC** -- Tägliche verdächtige IP-Feeds vom Internet Storm Center
- **URLhaus** -- Aktive bösartige URLs für Phishing, Malware-Verteilung

### ClamAV-Datenbank

Optionale Integration mit der ClamAV-Virenten-Datenbank, die das größte Open-Source-Signatur-Set bietet:

- **main.cvd** -- Kern-Virus-Signaturen
- **daily.cvd** -- Täglich aktualisierte Signaturen
- **bytecode.cvd** -- Bytecode-Erkennungs-Signaturen

## Datenverzeichnis-Struktur

Alle Signaturdaten werden unter `~/.sd/signatures/` gespeichert:

```
~/.sd/signatures/
  hashes/
    malware_bazaar.lmdb       # MalwareBazaar SHA-256
    urlhaus.lmdb              # URLhaus SHA-256
    feodo.lmdb                # Feodo Tracker SHA-256
    threatfox.lmdb            # ThreatFox IOCs
    virusshare.lmdb           # VirusShare MD5 (nur --full)
    custom.lmdb               # Benutzerimportierte Hashes
  yara/
    builtin/                  # Eingebaute Regeln (mit Binärdatei geliefert)
    community/                # Heruntergeladene Community-Regeln
    custom/                   # Benutzerdefinierte Regeln
    compiled.yarc             # Vorkompilierter Regel-Cache
  ioc/
    ipsum.dat                 # IPsum IP-Reputation
    firehol.dat               # FireHOL-Blocklists
    et_compromised.dat        # Emerging Threats IPs
    sans_isc.dat              # SANS ISC verdächtige IPs
    urlhaus_urls.dat          # URLhaus bösartige URLs
  clamav/
    main.cvd                  # ClamAV-Kern-Signaturen
    daily.cvd                 # ClamAV-Tages-Updates
    bytecode.cvd              # ClamAV-Bytecode-Signaturen
  metadata.json               # Update-Zeitstempel und Versionsinformationen
```

::: tip
Verwenden Sie `sd info`, um den aktuellen Zustand aller Signaturdatenbanken anzuzeigen, einschließlich Quellenanzahl, letzter Update-Zeiten und Festplattennutzung.
:::

## Signaturstatus abfragen

```bash
sd info
```

```
SD Signature Database
  Hash signatures:    1,247,832 entries (7 sources)
  YARA rules:         38,847 rules (8 sources, 64 built-in)
  IOC indicators:     585,221 entries (5 sources)
  ClamAV signatures:  not installed
  Last updated:       2026-03-21 08:00:12 UTC
  Database version:   2026.0321.1
  Disk usage:         542 MB
```

## Nächste Schritte

- [Signaturen aktualisieren](#update) -- Datenbanken aktuell halten
- [Signaturquellen](#sources) -- Detaillierte Informationen zu jeder Quelle
- [Hashes importieren](#import) -- Eigene Hash-Blocklists hinzufügen
- [Benutzerdefinierte YARA-Regeln](#custom-rules) -- Eigene Erkennungsregeln schreiben und einsetzen

---

## Signaturen aktualisieren {#update}

Der Befehl `sd update` lädt die neuesten Bedrohungssignaturen aus allen konfigurierten Quellen herunter. Regelmäßige Updates sind entscheidend -- neue Malware-Samples erscheinen jede Minute, und eine veraltete Signaturdatenbank hinterlässt Lücken im Schutz.

### Verwendung

```bash
sd update [OPTIONS]
```

### Optionen

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--check-only` | | `false` | Nach verfügbaren Updates suchen, ohne herunterzuladen |
| `--force` | `-f` | `false` | Alle Signaturen neu herunterladen, Cache ignorieren |
| `--source` | `-s` | alle | Nur eine bestimmte Quellkategorie aktualisieren: `hashes`, `yara`, `ioc`, `clamav` |
| `--full` | | `false` | Große Datensätze einschließen (VirusShare 20M+ MD5-Hashes) |
| `--server-url` | | offiziell | Benutzerdefinierte Update-Server-URL |
| `--no-verify` | | `false` | Ed25519-Signaturverifizierung überspringen (nicht empfohlen) |
| `--timeout` | `-t` | `300` | Download-Timeout pro Quelle in Sekunden |
| `--parallel` | `-p` | `4` | Anzahl paralleler Downloads |
| `--quiet` | `-q` | `false` | Fortschrittsausgabe unterdrücken |

### Funktionsweise

#### Update-Ablauf

```
sd update
  1. Metadaten.json vom Update-Server abrufen
  2. Lokale Versionen mit Remote-Versionen vergleichen
  3. Für jede veraltete Quelle:
     a. Inkrementellen Diff herunterladen (oder vollständige Datei, wenn kein Diff verfügbar)
     b. Ed25519-Signatur verifizieren
     c. In lokale Datenbank einpflegen
  4. YARA-Regeln neu kompilieren
  5. Lokale metadata.json aktualisieren
```

#### Inkrementelle Updates

SD verwendet inkrementelle Updates, um Bandbreite zu minimieren:

| Quellentyp | Update-Methode | Typische Größe |
|------------|---------------|----------------|
| Hash-Datenbanken | Delta-Diff (Ergänzungen + Entfernungen) | 50-200 KB |
| YARA-Regeln | Git-ähnliche Patches | 10-50 KB |
| IOC-Feeds | Vollständiger Ersatz (kleine Dateien) | 1-5 MB |
| ClamAV | cdiff-Inkremental-Updates | 100-500 KB |

Wenn inkrementelle Updates nicht verfügbar sind (Erstinstallation, Beschädigung oder `--force`), werden vollständige Datenbanken heruntergeladen.

#### Ed25519-Signaturverifizierung

Jede heruntergeladene Datei wird vor der Anwendung gegen eine Ed25519-Signatur verifiziert. Dies schützt vor:

- **Manipulationen** -- veränderte Dateien werden abgelehnt
- **Beschädigungen** -- unvollständige Downloads werden erkannt
- **Replay-Angriffen** -- alte Signaturen können nicht wiederholt werden (Zeitstempel-Validierung)

Der Signatur-öffentliche-Schlüssel ist bei der Kompilierung in die `sd`-Binärdatei eingebettet.

::: warning
Verwenden Sie niemals `--no-verify` in der Produktion. Die Signaturverifizierung verhindert Supply-Chain-Angriffe durch kompromittierte Update-Server oder Man-in-the-Middle-Angriffe.
:::

### Updates prüfen

Um verfügbare Updates zu sehen, ohne herunterzuladen:

```bash
sd update --check-only
```

```
Checking for updates...
  MalwareBazaar:    update available (v2026.0321.2, +847 hashes)
  URLhaus:          up to date (v2026.0321.1)
  Feodo Tracker:    update available (v2026.0321.3, +12 hashes)
  ThreatFox:        up to date (v2026.0321.1)
  YARA Community:   update available (v2026.0320.1, +3 rules)
  IOC Feeds:        update available (v2026.0321.1, +1,204 indicators)
  ClamAV:           not configured

3 sources have updates available.
Run 'sd update' to download.
```

### Benutzerdefinierter Update-Server

Für air-gapped Umgebungen oder Organisationen, die einen privaten Spiegel betreiben:

```bash
sd update --server-url https://signatures.internal.corp/sd
```

Server dauerhaft in `config.toml` festlegen:

```toml
[update]
server_url = "https://signatures.internal.corp/sd"
interval_hours = 6
auto_update = true
```

::: tip
Verwenden Sie das `sd-mirror`-Tool, um einen lokalen Signatur-Spiegel einzurichten. Weitere Informationen finden Sie im [Self-Hosting-Leitfaden](https://github.com/Sylvode/sd-signatures).
:::

### Shell-Skript-Alternative

Für Systeme, auf denen `sd` nicht installiert ist, das mitgelieferte Shell-Skript verwenden:

```bash
# Standard-Update (Hashes + YARA)
./tools/update-signatures.sh

# Vollständiges Update einschließlich VirusShare
./tools/update-signatures.sh --full

# Nur Hashes aktualisieren
./tools/update-signatures.sh --source hashes

# Nur YARA-Regeln aktualisieren
./tools/update-signatures.sh --source yara
```

### Beispiele

```bash
# Standard-Update
sd update

# Vollständigen Neu-Download aller erzwingen
sd update --force

# Nur YARA-Regeln aktualisieren
sd update --source yara

# Vollständiges Update mit VirusShare (großer Download)
sd update --full

# Stiller Modus für Cron-Jobs
sd update --quiet

# Zuerst prüfen, was verfügbar ist
sd update --check-only

# Benutzerdefinierten Server mit erhöhter Parallelität verwenden
sd update --server-url https://mirror.example.com --parallel 8
```

### Updates automatisieren

#### Mit sd daemon

Der Daemon übernimmt Updates automatisch. Intervall konfigurieren:

```bash
sd daemon start --update-hours 4
```

#### Mit cron

```bash
# Signaturen alle 6 Stunden aktualisieren
0 */6 * * * /usr/local/bin/sd update --quiet 2>&1 | logger -t sd
```

#### Mit systemd-Timer

```ini
# /etc/systemd/system/sd-update.timer
[Unit]
Description=SD Signature Update Timer

[Timer]
OnCalendar=*-*-* 00/6:00:00
RandomizedDelaySec=900
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl enable --now sd-update.timer
```

### Nächste Schritte

- [Signaturquellen](#sources) -- Details zu jeder Bedrohungsgeheimdienst-Quelle
- [Hashes importieren](#import) -- Benutzerdefinierte Hash-Blocklists hinzufügen
- [Daemon](/de/sd/realtime/#daemon) -- Automatische Hintergrund-Updates
- [Bedrohungsgeheimdienst Übersicht](/de/sd/signatures/) -- Datenbankarchitektur-Übersicht

---

## Signaturquellen {#sources}

SD aggregiert Bedrohungsgeheimdienste aus über 20 Open-Source- und Community-Quellen. Diese Seite enthält detaillierte Informationen zu jeder Quelle, ihrer Abdeckung, Update-Häufigkeit und ihrem Datentyp.

### abuse.ch-Quellen

Das abuse.ch-Projekt bietet mehrere hochwertige, frei verfügbare Bedrohungs-Feeds:

| Quelle | Datentyp | Inhalt | Update-Häufigkeit | Lizenz |
|--------|----------|--------|-------------------|---------||
| **MalwareBazaar** | SHA-256 | Malware-Samples, die von Forschern weltweit eingereicht werden. Rollendes 48-Stunden-Fenster der neuesten Einreichungen. | Alle 5 Minuten | CC0 |
| **URLhaus** | SHA-256 | Datei-Hashes, die mit URLs zur Malware-Verteilung verknüpft sind. Umfasst Drive-by-Downloads, Phishing-Payloads und Exploit-Kit-Drops. | Stündlich | CC0 |
| **Feodo Tracker** | SHA-256 | Banking-Trojaner und Loader: Emotet, Dridex, TrickBot, QakBot, BazarLoader, IcedID. | Alle 5 Minuten | CC0 |
| **ThreatFox** | SHA-256 | Community-eingereichte IOCs über mehrere Malware-Familien hinweg. Enthält Datei-Hashes, Domains und IPs. | Stündlich | CC0 |
| **SSL Blacklist** | SHA-1 (Zert.) | SHA-1-Fingerabdrücke von SSL-Zertifikaten, die von Botnet-C2-Servern verwendet werden. Wird für Netzwerk-IOC-Matching verwendet. | Täglich | CC0 |

::: tip
Alle abuse.ch-Feeds sind ohne Registrierung oder API-Schlüssel verfügbar. SD lädt sie direkt von den öffentlichen API-Endpunkten herunter.
:::

### VirusShare

| Feld | Details |
|------|---------|
| **Datentyp** | MD5-Hashes |
| **Anzahl** | 20.000.000+ |
| **Inhalt** | Eines der größten öffentlichen Malware-Hash-Repositories. Enthält MD5-Hashes, die in nummerierten Listendateien (VirusShare_00000.md5 bis VirusShare_00500+.md5) organisiert sind. |
| **Update-Häufigkeit** | Neue Listendateien werden regelmäßig hinzugefügt |
| **Zugang** | Kostenlos (erfordert `--full`-Flag aufgrund der Download-Größe) |
| **Lizenz** | Kostenlos für nicht-kommerzielle Nutzung |

::: warning
Der vollständige VirusShare-Download beträgt ca. 500 MB und nimmt erhebliche Zeit für den Import in Anspruch. `sd update --full` verwenden, um ihn einzuschließen, oder `sd update` für Standard-Updates ohne VirusShare.
:::

### YARA-Regel-Quellen

| Quelle | Regelanzahl | Schwerpunkt | Qualität |
|--------|-------------|-------------|---------|
| **Eingebaute Regeln** | 64 | Ransomware, Trojaner, Backdoors, Rootkits, Miner, Webshells für Linux, macOS, Windows | Vom SD-Team kuratiert |
| **Yara-Rules/rules** | Community | Emotet, TrickBot, CobaltStrike, Mirai, LockBit, APTs | Community-gepflegt |
| **Neo23x0/signature-base** | Großes Volumen | APT29, Lazarus Group, Krypto-Mining, Webshells, Ransomware-Familien | Hohe Qualität, Florian Roth |
| **ReversingLabs YARA** | Kommerziell-grade | Trojaner, Ransomware, Backdoors, Hack-Tools, Exploits | Professionell, Open-Source |
| **Elastic Security** | Wachsend | Endpoint-Erkennungsregeln für Windows-, Linux-, macOS-Bedrohungen | Elastic-Bedrohungsforschungs-Team |
| **Google GCTI** | Selektiv | Hochvertrauenswürdige Regeln von Google Cloud Threat Intelligence | Sehr hohe Qualität |
| **ESET IOC** | Selektiv | APT-Tracking: Turla, Interception, InvisiMole und andere fortgeschrittene Bedrohungen | APT-fokussiert |
| **InQuest** | Spezialisiert | Bösartige Dokumente: OLE-Exploits, DDE-Injektion, Makro-basierte Malware | Dokumentenspezifisch |

#### YARA-Regelkategorien

Der kombinierte Regelsatz deckt diese Malware-Kategorien ab:

| Kategorie | Beispiel-Familien | Plattform-Abdeckung |
|-----------|-------------------|---------------------|
| Ransomware | WannaCry, LockBit, Conti, REvil, Akira, BlackCat | Windows, Linux |
| Trojaner | Emotet, TrickBot, QakBot, Agent Tesla, RedLine | Windows |
| Backdoors | CobaltStrike, Metasploit, ShadowPad, PlugX | Plattformübergreifend |
| Rootkits | Reptile, Diamorphine, Horse Pill | Linux |
| Miner | XMRig, CCMiner-Varianten | Plattformübergreifend |
| Webshells | China Chopper, WSO, b374k, c99, r57 | Plattformübergreifend |
| APTs | APT29, Lazarus, Turla, Sandworm, OceanLotus | Plattformübergreifend |
| Exploits | EternalBlue, PrintNightmare, Log4Shell-Payloads | Plattformübergreifend |
| Hack-Tools | Mimikatz, Rubeus, BloodHound, Impacket | Windows |
| Dokumente | Bösartige Office-Makros, PDF-Exploits, RTF-Exploits | Plattformübergreifend |

### IOC-Feed-Quellen

| Quelle | Indikator-Typ | Anzahl | Inhalt | Update-Häufigkeit |
|--------|--------------|--------|--------|-------------------|
| **IPsum** | IP-Adressen | 150.000+ | Aggregierte bösartige IP-Reputation aus 50+ Blocklists. Multi-Level-Scoring (Stufe 1-8 basierend auf der Anzahl der Listen, die die IP zitieren). | Täglich |
| **FireHOL** | IP-Adressen | 200.000+ | Kuratierte IP-Blocklists nach Bedrohungsstufe (level1 bis level4). Höhere Stufen haben strengere Aufnahmekriterien. | Alle 6 Stunden |
| **Emerging Threats** | IP-Adressen | 100.000+ | IPs, extrahiert aus Suricata- und Snort-IDS-Regeln. Umfasst Botnet-C2, Scanning, Brute Force, Exploit-Versuche. | Täglich |
| **SANS ISC** | IP-Adressen | 50.000+ | Verdächtige IPs aus dem DShield-Sensornetzwerk des Internet Storm Center. | Täglich |
| **URLhaus (URLs)** | URLs | 85.000+ | Aktive bösartige URLs für Malware-Verteilung, Phishing und Exploit-Lieferung. | Stündlich |

### ClamAV-Datenbank

| Feld | Details |
|------|---------|
| **Datentyp** | Multi-Format-Signaturen (Hash, Bytecode, Regex, Logisch) |
| **Anzahl** | 11.000.000+ Signaturen |
| **Dateien** | `main.cvd` (Kern), `daily.cvd` (tägliche Updates), `bytecode.cvd` (Bytecode-Regeln) |
| **Inhalt** | Die größte Open-Source-Virensignatur-Datenbank. Umfasst Viren, Trojaner, Würmer, Phishing, PUAs. |
| **Update-Häufigkeit** | Mehrmals täglich |
| **Zugang** | Kostenlos via freshclam oder direktem Download |

ClamAV-Integration aktivieren:

```bash
# ClamAV-Datenbanken importieren
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

Detaillierte ClamAV-Import-Anweisungen finden Sie unter [Hashes importieren](#import).

### Quellkonfiguration

Einzelne Quellen in `config.toml` aktivieren oder deaktivieren:

```toml
[signatures.sources]
malware_bazaar = true
urlhaus = true
feodo_tracker = true
threatfox = true
ssl_blacklist = true
virusshare = false          # Mit sd update --full aktivieren
builtin_rules = true
yara_community = true
neo23x0 = true
reversinglabs = true
elastic = true
gcti = true
eset = true
inquest = true
ipsum = true
firehol = true
emerging_threats = true
sans_isc = true
clamav = false              # Nach Import der ClamAV-DBs aktivieren
```

### Nächste Schritte

- [Signaturen aktualisieren](#update) -- alle Quellen herunterladen und aktualisieren
- [Hashes importieren](#import) -- benutzerdefinierte Hashes und ClamAV-Datenbanken hinzufügen
- [Benutzerdefinierte YARA-Regeln](#custom-rules) -- eigene Erkennungsregeln schreiben
- [Bedrohungsgeheimdienst Übersicht](/de/sd/signatures/) -- Architektur und Datenverzeichnis-Layout

---

## Hashes importieren {#import}

SD ermöglicht den Import benutzerdefinierter Hash-Blocklists und ClamAV-Signaturdatenbanken, um die Erkennungsabdeckung mit eigenen Bedrohungsgeheimdiensten oder organisationalen Blocklists zu erweitern.

### Benutzerdefinierte Hashes importieren

#### Verwendung

```bash
sd import [OPTIONS] <FILE>
```

#### Optionen

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--format` | `-f` | Auto-Erkennung | Hash-Format: `sha256`, `sha1`, `md5`, `auto` |
| `--label` | `-l` | Dateiname | Bezeichnung für den importierten Satz |
| `--replace` | | `false` | Vorhandene Einträge mit gleicher Bezeichnung ersetzen |
| `--dry-run` | | `false` | Datei ohne Importieren validieren |
| `--quiet` | `-q` | `false` | Fortschrittsausgabe unterdrücken |

#### Unterstützte Hash-Dateiformate

SD akzeptiert mehrere gängige Formate:

**Einfache Liste** -- ein Hash pro Zeile:

```
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

**Hash mit Bezeichnung** -- Hash gefolgt von einem Leerzeichen und optionaler Beschreibung:

```
e3b0c44298fc1c149afbf4c8996fb924  empty_file
d7a8fbb307d7809469ca9abcb0082e4f  known_malware_sample
```

**CSV-Format** -- kommagetrennt mit Kopfzeilen:

```csv
hash,family,source
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855,Emotet,internal
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592,TrickBot,partner
```

**Kommentarzeilen** -- Zeilen, die mit `#` beginnen, werden ignoriert:

```
# Benutzerdefinierte Blocklist - aktualisiert 2026-03-21
# Quelle: internes Threat-Hunting-Team
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

::: tip
Das Hash-Format wird anhand der Länge automatisch erkannt: 32 Zeichen = MD5, 40 Zeichen = SHA-1, 64 Zeichen = SHA-256. `--format` verwenden, um es zu überschreiben, wenn die Erkennung fehlschlägt.
:::

#### Import-Beispiele

```bash
# SHA-256-Blocklist importieren
sd import threat_hashes.txt

# Mit explizitem Format und Bezeichnung importieren
sd import --format md5 --label "partner-feed-2026Q1" partner_hashes.txt

# Trockenlauf zur Dateivalidierung
sd import --dry-run suspicious_hashes.csv

# Vorhandenen Import-Satz ersetzen
sd import --replace --label "daily-feed" today_hashes.txt
```

#### Import-Ausgabe

```
Importing hashes from threat_hashes.txt...
  Format:    SHA-256 (auto-detected)
  Label:     threat_hashes
  Total:     1,247 lines
  Valid:     1,203 hashes
  Skipped:   44 (duplicates: 38, invalid: 6)
  Imported:  1,203 new entries
  Database:  ~/.sd/signatures/hashes/custom.lmdb
```

### ClamAV-Datenbanken importieren

#### Verwendung

```bash
sd import-clamav [OPTIONS] <FILE>
```

#### Optionen

| Flag | Kurz | Standard | Beschreibung |
|------|------|----------|-------------|
| `--type` | `-t` | Auto-Erkennung | Datenbanktyp: `cvd`, `cld`, `hdb`, `hsb`, `auto` |
| `--quiet` | `-q` | `false` | Fortschrittsausgabe unterdrücken |

#### Unterstützte ClamAV-Formate

| Format | Erweiterung | Beschreibung |
|--------|-------------|-------------|
| **CVD** | `.cvd` | ClamAV Virus Database (komprimiert, signiert) |
| **CLD** | `.cld` | ClamAV Local Database (inkrementelle Updates) |
| **HDB** | `.hdb` | MD5-Hash-Datenbank (Klartext) |
| **HSB** | `.hsb` | SHA-256-Hash-Datenbank (Klartext) |
| **NDB** | `.ndb` | Erweitertes Signaturformat (körperbasiert) |

::: warning
CVD/CLD-Dateien können sehr groß sein. Die `main.cvd`-Datei allein enthält über 6 Millionen Signaturen und benötigt nach dem Import ca. 300 MB Festplattenspeicher.
:::

#### ClamAV-Import-Beispiele

```bash
# Hauptdatenbank von ClamAV importieren
sd import-clamav /var/lib/clamav/main.cvd

# Tages-Update-Datenbank importieren
sd import-clamav /var/lib/clamav/daily.cvd

# Klartext-Hash-Datenbank importieren
sd import-clamav custom_sigs.hdb

# SHA-256-Hash-Datenbank importieren
sd import-clamav my_hashes.hsb
```

#### ClamAV-Integration einrichten

Um ClamAV-Signaturen mit SD zu verwenden:

1. freshclam installieren (ClamAV-Updater):

```bash
# Debian/Ubuntu
sudo apt install clamav

# macOS
brew install clamav

# Fedora/RHEL
sudo dnf install clamav-update
```

2. Datenbanken herunterladen:

```bash
sudo freshclam
```

3. In SD importieren:

```bash
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

4. ClamAV in der Konfiguration aktivieren:

```toml
[signatures.sources]
clamav = true
```

### Importierte Hashes verwalten

Importierte Hash-Sätze anzeigen:

```bash
sd info --imports
```

```
Custom Hash Imports:
  threat_hashes       1,203 SHA-256  imported 2026-03-21
  partner-feed-2026Q1   847 MD5      imported 2026-03-15
  daily-feed          2,401 SHA-256  imported 2026-03-21

ClamAV Imports:
  main.cvd            6,234,109 sigs  imported 2026-03-20
  daily.cvd           1,847,322 sigs  imported 2026-03-21
```

Importierten Satz entfernen:

```bash
sd import --remove --label "partner-feed-2026Q1"
```

### Nächste Schritte

- [Benutzerdefinierte YARA-Regeln](#custom-rules) -- musterbasierte Erkennungsregeln schreiben
- [Signaturquellen](#sources) -- alle verfügbaren Bedrohungsgeheimdienst-Quellen
- [Signaturen aktualisieren](#update) -- Datenbanken aktuell halten
- [Bedrohungsgeheimdienst Übersicht](/de/sd/signatures/) -- Datenbankarchitektur

---

## Benutzerdefinierte YARA-Regeln {#custom-rules}

YARA ist eine Muster-Matching-Sprache, die für die Malware-Erkennung entwickelt wurde. SD unterstützt das Laden benutzerdefinierter YARA-Regeln neben seinen eingebauten und Community-Regeln, sodass Sie Erkennungslogik erstellen können, die auf Ihre spezifische Bedrohungslandschaft zugeschnitten ist.

### Regeldatei-Speicherort

Benutzerdefinierte YARA-Regeln im Verzeichnis `~/.sd/yara/` ablegen:

```
~/.sd/yara/
  custom_ransomware.yar
  internal_threats.yar
  compliance_checks.yar
```

SD lädt alle `.yar`- und `.yara`-Dateien aus diesem Verzeichnis beim Start und während Signatur-Updates. Regeln werden in einem optimierten Cache (`compiled.yarc`) für schnelles Scannen kompiliert.

::: tip
Unterverzeichnisse werden unterstützt. Regeln nach Kategorie organisieren für einfachere Verwaltung:
```
~/.sd/yara/
  ransomware/
    lockbit_variant.yar
    custom_encryptor.yar
  webshells/
    internal_webshell.yar
  compliance/
    pii_detection.yar
```
:::

### YARA-Regelsyntax

Eine YARA-Regel besteht aus drei Abschnitten: **meta**, **strings** und **condition**.

#### Grundlegende Regelstruktur

```yara
rule Detect_CustomMalware : trojan
{
    meta:
        author = "Security Team"
        description = "Detects custom trojan used in targeted attack"
        severity = "high"
        date = "2026-03-21"
        reference = "https://internal.wiki/incident-2026-042"

    strings:
        $magic = { 4D 5A 90 00 }              // PE header (hex bytes)
        $str1 = "cmd.exe /c" ascii nocase      // ASCII string, case-insensitive
        $str2 = "powershell -enc" ascii nocase
        $str3 = "C:\\Users\\Public\\payload" wide  // UTF-16 string
        $mutex = "Global\\CustomMutex_12345"
        $regex = /https?:\/\/[a-z0-9]{8,12}\.onion/ // Regex pattern

    condition:
        $magic at 0 and
        (2 of ($str*)) and
        ($mutex or $regex)
}
```

#### Wichtige Syntaxelemente

| Element | Syntax | Beschreibung |
|---------|--------|-------------|
| Hex-Strings | `{ 4D 5A ?? 00 }` | Byte-Muster mit Wildcards (`??`) |
| Text-Strings | `"text" ascii` | Einfache ASCII-Strings |
| Wide-Strings | `"text" wide` | UTF-16LE-kodierte Strings |
| Groß-/Kleinschreibung | `"text" nocase` | Übereinstimmung unabhängig von Groß-/Kleinschreibung |
| Regex | `/pattern/` | Reguläre Ausdrucksmuster |
| Tags | `rule Name : tag1 tag2` | Kategorisierungs-Tags |
| Dateigröße | `filesize < 1MB` | Bedingung auf Dateigröße |
| Einstiegspunkt | `entrypoint` | PE/ELF-Einstiegspunkt-Offset |
| An Offset | `$str at 0x100` | String an bestimmtem Offset |
| In Bereich | `$str in (0..1024)` | String innerhalb eines Byte-Bereichs |
| Anzahl | `#str > 3` | Anzahl der String-Vorkommen |

#### Schweregrade

SD liest das `severity`-Meta-Feld, um die Bedrohungsklassifizierung zu bestimmen:

| Schweregrad | SD-Urteil |
|-------------|---------------|
| `critical` | MALICIOUS |
| `high` | MALICIOUS |
| `medium` | SUSPICIOUS |
| `low` | SUSPICIOUS |
| (nicht gesetzt) | SUSPICIOUS |

### Beispielregeln

#### Verdächtiges Skript erkennen

```yara
rule Suspicious_PowerShell_Download : script
{
    meta:
        author = "Security Team"
        description = "PowerShell script downloading and executing remote content"
        severity = "high"

    strings:
        $dl1 = "Invoke-WebRequest" ascii nocase
        $dl2 = "Net.WebClient" ascii nocase
        $dl3 = "DownloadString" ascii nocase
        $dl4 = "DownloadFile" ascii nocase
        $exec1 = "Invoke-Expression" ascii nocase
        $exec2 = "iex(" ascii nocase
        $exec3 = "Start-Process" ascii nocase
        $enc = "-EncodedCommand" ascii nocase
        $bypass = "-ExecutionPolicy Bypass" ascii nocase

    condition:
        filesize < 5MB and
        (any of ($dl*)) and
        (any of ($exec*) or $enc or $bypass)
}
```

#### Kryptowährungs-Miner erkennen

```yara
rule Crypto_Miner_Strings : miner
{
    meta:
        author = "Security Team"
        description = "Detects cryptocurrency mining software"
        severity = "medium"

    strings:
        $pool1 = "stratum+tcp://" ascii
        $pool2 = "stratum+ssl://" ascii
        $pool3 = "pool.minexmr.com" ascii
        $pool4 = "xmrpool.eu" ascii
        $algo1 = "cryptonight" ascii nocase
        $algo2 = "randomx" ascii nocase
        $algo3 = "ethash" ascii nocase
        $wallet = /[48][0-9AB][1-9A-HJ-NP-Za-km-z]{93}/ ascii  // Monero address

    condition:
        (any of ($pool*)) or
        ((any of ($algo*)) and $wallet)
}
```

#### Webshells erkennen

```yara
rule PHP_Webshell_Generic : webshell
{
    meta:
        author = "Security Team"
        description = "Generic PHP webshell detection"
        severity = "critical"

    strings:
        $php = "<?php" ascii nocase
        $eval1 = "eval(" ascii nocase
        $eval2 = "assert(" ascii nocase
        $eval3 = "preg_replace" ascii nocase
        $input1 = "$_GET[" ascii
        $input2 = "$_POST[" ascii
        $input3 = "$_REQUEST[" ascii
        $input4 = "$_COOKIE[" ascii
        $cmd1 = "system(" ascii nocase
        $cmd2 = "passthru(" ascii nocase
        $cmd3 = "shell_exec(" ascii nocase
        $cmd4 = "exec(" ascii nocase
        $obf1 = "base64_decode" ascii nocase
        $obf2 = "str_rot13" ascii nocase
        $obf3 = "gzinflate" ascii nocase

    condition:
        $php and
        (any of ($eval*)) and
        (any of ($input*)) and
        (any of ($cmd*) or any of ($obf*))
}
```

### Regeln testen

Regeln vor der Bereitstellung validieren:

```bash
# Regeldatei auf Syntax prüfen (Syntaxvalidierung)
sd yara validate ~/.sd/yara/custom_ransomware.yar

# Regel gegen eine bestimmte Datei testen
sd yara test ~/.sd/yara/custom_ransomware.yar /path/to/sample

# Alle benutzerdefinierten Regeln gegen ein Verzeichnis von Samples testen
sd yara test ~/.sd/yara/ /path/to/samples/ --recursive

# Trockenlauf-Scan mit nur benutzerdefinierten Regeln
sd scan --yara-only --yara-path ~/.sd/yara/ /path/to/test
```

::: warning
Neue Regeln immer gegen eine Reihe bekannter sauberer Dateien testen, um auf falsch-positive Ergebnisse zu prüfen, bevor sie in der Produktionsüberwachung eingesetzt werden.
:::

### Regeln neu laden

Nach dem Hinzufügen oder Ändern von Regeln ohne Neustart des Daemons neu laden:

```bash
# Regeln neu kompilieren und neu laden
sd yara reload

# Wenn als Daemon ausgeführt, SIGHUP senden
kill -HUP $(cat ~/.sd/sd.pid)
```

### Regeln beitragen

Regeln mit der SD-Community teilen:

1. Das Repository [sd-signatures](https://github.com/Sylvode/sd-signatures) forken
2. Regel zum entsprechenden Kategorieverzeichnis hinzufügen
3. Umfassende `meta`-Felder einschließen (author, description, severity, reference)
4. Gegen sowohl bösartige Samples als auch saubere Dateien testen
5. Pull-Request mit Sample-Hashes zur Validierung einreichen

### Nächste Schritte

- [Signaturquellen](#sources) -- Community- und Drittanbieter-YARA-Regelquellen
- [Hashes importieren](#import) -- Hash-basierte Blocklists hinzufügen
- [Signaturen aktualisieren](#update) -- alle Regeln aktuell halten
- [Bedrohungsgeheimdienst Übersicht](/de/sd/signatures/) -- vollständige Signaturarchitektur
