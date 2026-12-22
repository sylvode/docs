---
title: Threat Intelligence Overview
description: Architecture of the SD signature database including hash signatures, YARA rules, IOC feeds, and ClamAV integration.
---
# Threat Intelligence Overview

SD aggregates threat intelligence from multiple open-source and community sources into a unified local database. This multi-layered approach ensures broad coverage -- from known malware hashes to behavioral pattern rules to network indicators of compromise.

## Signature Categories

SD organizes threat intelligence into four categories:

| Category | Sources | Count | Lookup Speed | Storage |
|----------|---------|-------|-------------|---------|
| **Hash Signatures** | 7 sources | Millions of SHA-256/MD5 | O(1) via LMDB | ~500 MB |
| **YARA Rules** | 8 sources | 38,800+ rules | Pattern matching | ~15 MB |
| **IOC Feeds** | 5 sources | 585,000+ indicators | Trie / hash map | ~25 MB |
| **ClamAV Database** | 1 source | 11,000,000+ signatures | ClamAV engine | ~300 MB |

### Hash Signatures

The fastest detection layer. Each file is hashed on scan and checked against a local LMDB database containing known-malicious file hashes:

- **abuse.ch MalwareBazaar** -- SHA-256 hashes of recent malware samples (48h rolling window)
- **abuse.ch URLhaus** -- SHA-256 hashes of files distributed via malicious URLs
- **abuse.ch Feodo Tracker** -- SHA-256 hashes of banking trojans (Emotet, Dridex, TrickBot)
- **abuse.ch ThreatFox** -- SHA-256 IOCs from community submissions
- **abuse.ch SSL Blacklist** -- SHA-1 fingerprints of malicious SSL certificates
- **VirusShare** -- 20,000,000+ MD5 hashes (available with `--full` update)
- **Built-in blocklist** -- hardcoded hashes for EICAR test file, WannaCry, NotPetya, Emotet

### YARA Rules

Pattern-matching rules that identify malware by code patterns, strings, and structure rather than exact hashes. This catches variants and families of malware:

- **Built-in rules** -- 64 curated rules for ransomware, trojans, backdoors, rootkits, miners, webshells
- **Yara-Rules/rules** -- community-maintained rules for Emotet, TrickBot, CobaltStrike, Mirai, LockBit
- **Neo23x0/signature-base** -- high-quality rules for APT29, Lazarus, crypto mining, webshells
- **ReversingLabs YARA** -- commercial-grade open-source rules for trojans, ransomware, backdoors
- **ESET IOC** -- APT tracking rules for Turla, Interception, and other advanced threats
- **InQuest** -- specialized rules for malicious documents (OLE, DDE exploits)
- **Elastic Security** -- detection rules from Elastic's threat research team
- **Google GCTI** -- YARA rules from Google Cloud Threat Intelligence

### IOC Feeds

Network indicators of compromise for detecting connections to known-malicious infrastructure:

- **IPsum** -- aggregated malicious IP reputation list (multi-source scoring)
- **FireHOL** -- curated IP blocklists at multiple threat levels
- **Emerging Threats** -- Suricata/Snort rules converted to IP/domain IOCs
- **SANS ISC** -- daily suspicious IP feeds from the Internet Storm Center
- **URLhaus** -- active malicious URLs for phishing, malware distribution

### ClamAV Database

Optional integration with the ClamAV virus database, which provides the largest open-source signature set:

- **main.cvd** -- core virus signatures
- **daily.cvd** -- daily updated signatures
- **bytecode.cvd** -- bytecode detection signatures

## Data Directory Structure

All signature data is stored under `~/.sd/signatures/`:

```
~/.sd/signatures/
  hashes/
    malware_bazaar.lmdb       # MalwareBazaar SHA-256
    urlhaus.lmdb              # URLhaus SHA-256
    feodo.lmdb                # Feodo Tracker SHA-256
    threatfox.lmdb            # ThreatFox IOCs
    virusshare.lmdb           # VirusShare MD5 (--full only)
    custom.lmdb               # User-imported hashes
  yara/
    builtin/                  # Built-in rules (shipped with binary)
    community/                # Downloaded community rules
    custom/                   # User-written custom rules
    compiled.yarc             # Pre-compiled rule cache
  ioc/
    ipsum.dat                 # IPsum IP reputation
    firehol.dat               # FireHOL blocklists
    et_compromised.dat        # Emerging Threats IPs
    sans_isc.dat              # SANS ISC suspicious IPs
    urlhaus_urls.dat          # URLhaus malicious URLs
  clamav/
    main.cvd                  # ClamAV main signatures
    daily.cvd                 # ClamAV daily updates
    bytecode.cvd              # ClamAV bytecode sigs
  metadata.json               # Update timestamps and version info
```

::: tip
Use `sd info` to view the current state of all signature databases, including source counts, last update times, and disk usage.
:::

## Querying Signature Status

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

## Next Steps

- [Update Signatures](#update) -- keep your databases current
- [Signature Sources](#sources) -- detailed information on each source
- [Import Hashes](#import) -- add your own hash blocklists
- [Custom YARA Rules](#custom-rules) -- write and deploy custom rules

---

## Update Signatures {#update}

The `sd update` command downloads the latest threat signatures from all configured sources. Regular updates are critical -- new malware samples appear every few minutes, and an outdated signature database leaves gaps in protection.

### Usage

```bash
sd update [OPTIONS]
```

### Options

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--check-only` | | `false` | Check for available updates without downloading |
| `--force` | `-f` | `false` | Force re-download even if already up to date |
| `--server-url` | | (none) | Use a custom update server instead of GitHub |

### How Updates Work

#### Update Flow

```
sd update
  1. Check latest commit on github.com/sylvode/sd-signatures (GitHub API)
  2. Compare with locally stored commit SHA
  3. If update available:
     a. Download tarball of main branch
     b. Extract YARA rules → ~/.sd/yara/
     c. Extract IOC blocklists → ~/.sd/ioc/
     d. Import hash files into LMDB database
     e. Store new commit SHA
```

### Checking for Updates

To see what updates are available without downloading:

```bash
sd update --check-only
```

```
>>> Checking for signature updates...
  Source: github.com/sylvode/sd-signatures
  Local:  a1b2c3d4e5f6
  Remote: f6e5d4c3b2a1 (2026-03-22T10:30:00Z)
  Commit: Update YARA rules and IOC feeds

UPDATE Update available: a1b2c3d4e5f6 -> f6e5d4c3b2a1
```

### Custom Update Server

For air-gapped environments or organizations running a private mirror:

```bash
# Set a custom update server (for air-gapped environments)
sd config set update_server_url https://signatures.internal.corp/sd/v1

# When configured, sd update uses the legacy manifest-based protocol
sd update

# Reset to GitHub default
sd config set update_server_url null
```

### Shell Script Alternative

For systems where `sd` is not installed, use the bundled shell script:

```bash
# Standard update (hashes + YARA)
./tools/update-signatures.sh

# Full update including VirusShare
./tools/update-signatures.sh --full

# Update only hashes
./tools/update-signatures.sh --source hashes

# Update only YARA rules
./tools/update-signatures.sh --source yara
```

### Examples

```bash
# Standard update
sd update

# Force re-download even if already up to date
sd update --force

# Check what's available first
sd update --check-only

# Use a custom server
sd update --server-url https://mirror.example.com/sd/v1
```

### Automating Updates

#### With sd daemon

The daemon handles updates automatically. Configure the interval:

```bash
sd daemon start --update-hours 4
```

#### With cron

```bash
# Update signatures every 6 hours
0 */6 * * * /usr/local/bin/sd update --quiet 2>&1 | logger -t sd
```

#### With systemd timer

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

### Next Steps

- [Signature Sources](#sources) -- details on each threat intelligence source
- [Import Hashes](#import) -- add custom hash blocklists
- [Daemon](/en/sd/realtime/#daemon) -- automatic background updates
- [Threat Intelligence Overview](/en/sd/signatures/) -- database architecture overview

---

## Signature Sources {#sources}

SD aggregates threat intelligence from over 20 open-source and community sources. This page provides detailed information on each source, its coverage, update frequency, and data type.

### abuse.ch Sources

The abuse.ch project provides several high-quality, freely available threat feeds:

| Source | Data Type | Content | Update Frequency | License |
|--------|-----------|---------|-----------------|---------|
| **MalwareBazaar** | SHA-256 | Malware samples submitted by researchers worldwide. Rolling 48-hour window of the latest submissions. | Every 5 minutes | CC0 |
| **URLhaus** | SHA-256 | File hashes associated with URLs distributing malware. Covers drive-by downloads, phishing payloads, and exploit kit drops. | Hourly | CC0 |
| **Feodo Tracker** | SHA-256 | Banking trojans and loaders: Emotet, Dridex, TrickBot, QakBot, BazarLoader, IcedID. | Every 5 minutes | CC0 |
| **ThreatFox** | SHA-256 | Community-submitted IOCs spanning multiple malware families. Includes file hashes, domains, and IPs. | Hourly | CC0 |
| **SSL Blacklist** | SHA-1 (cert) | SHA-1 fingerprints of SSL certificates used by botnet C2 servers. Used for network IOC matching. | Daily | CC0 |

::: tip
All abuse.ch feeds are available without registration or API keys. SD downloads them directly from the public API endpoints.
:::

### VirusShare

| Field | Details |
|-------|---------|
| **Data Type** | MD5 hashes |
| **Count** | 20,000,000+ |
| **Content** | One of the largest public malware hash repositories. Contains MD5 hashes organized in numbered list files (VirusShare_00000.md5 through VirusShare_00500+.md5). |
| **Update Frequency** | New list files added periodically |
| **Access** | Free (requires `--full` flag due to download size) |
| **License** | Free for non-commercial use |

::: warning
The full VirusShare download is approximately 500 MB and takes significant time to import. Use `sd update --full` to include it, or `sd update` for standard updates without VirusShare.
:::

### YARA Rule Sources

| Source | Rule Count | Focus Area | Quality |
|--------|-----------|------------|---------|
| **Built-in Rules** | 64 | Ransomware, trojans, backdoors, rootkits, miners, webshells across Linux, macOS, Windows | Curated by SD team |
| **Yara-Rules/rules** | Community | Emotet, TrickBot, CobaltStrike, Mirai, LockBit, APTs | Community-maintained |
| **Neo23x0/signature-base** | High volume | APT29, Lazarus Group, crypto mining, webshells, ransomware families | High quality, Florian Roth |
| **ReversingLabs YARA** | Commercial-grade | Trojans, ransomware, backdoors, hack tools, exploits | Professional-grade, open-source |
| **Elastic Security** | Growing | Endpoint detection rules covering Windows, Linux, macOS threats | Elastic threat research team |
| **Google GCTI** | Selective | High-confidence rules from Google Cloud Threat Intelligence | Very high quality |
| **ESET IOC** | Selective | APT tracking: Turla, Interception, InvisiMole, and other advanced threats | APT-focused |
| **InQuest** | Specialized | Malicious documents: OLE exploits, DDE injection, macro-based malware | Document-specific |

#### YARA Rule Categories

The combined rule set covers these malware categories:

| Category | Example Families | Platform Coverage |
|----------|-----------------|------------------|
| Ransomware | WannaCry, LockBit, Conti, REvil, Akira, BlackCat | Windows, Linux |
| Trojans | Emotet, TrickBot, QakBot, Agent Tesla, RedLine | Windows |
| Backdoors | CobaltStrike, Metasploit, ShadowPad, PlugX | Cross-platform |
| Rootkits | Reptile, Diamorphine, Horse Pill | Linux |
| Miners | XMRig, CCMiner variants | Cross-platform |
| Webshells | China Chopper, WSO, b374k, c99, r57 | Cross-platform |
| APTs | APT29, Lazarus, Turla, Sandworm, OceanLotus | Cross-platform |
| Exploits | EternalBlue, PrintNightmare, Log4Shell payloads | Cross-platform |
| Hack Tools | Mimikatz, Rubeus, BloodHound, Impacket | Windows |
| Documents | Malicious Office macros, PDF exploits, RTF exploits | Cross-platform |

### IOC Feed Sources

| Source | Indicator Type | Count | Content | Update Frequency |
|--------|---------------|-------|---------|-----------------|
| **IPsum** | IP addresses | 150,000+ | Aggregated malicious IP reputation from 50+ blocklists. Multi-level scoring (level 1-8 based on number of lists citing the IP). | Daily |
| **FireHOL** | IP addresses | 200,000+ | Curated IP blocklists organized by threat level (level1 through level4). Higher levels have stricter inclusion criteria. | Every 6 hours |
| **Emerging Threats** | IP addresses | 100,000+ | IPs extracted from Suricata and Snort IDS rules. Covers botnet C2, scanning, brute force, exploit attempts. | Daily |
| **SANS ISC** | IP addresses | 50,000+ | Suspicious IPs from the Internet Storm Center's DShield sensor network. | Daily |
| **URLhaus (URLs)** | URLs | 85,000+ | Active malicious URLs used for malware distribution, phishing, and exploit delivery. | Hourly |

### ClamAV Database

| Field | Details |
|-------|---------|
| **Data Type** | Multi-format signatures (hash, bytecode, regex, logical) |
| **Count** | 11,000,000+ signatures |
| **Files** | `main.cvd` (core), `daily.cvd` (daily updates), `bytecode.cvd` (bytecode rules) |
| **Content** | The largest open-source virus signature database. Covers viruses, trojans, worms, phishing, PUAs. |
| **Update Frequency** | Multiple times daily |
| **Access** | Free via freshclam or direct download |

To enable ClamAV integration:

```bash
# Import ClamAV databases
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

See [Import Hashes](#import) for detailed ClamAV import instructions.

### Source Configuration

Enable or disable individual sources in `config.toml`:

```toml
[signatures.sources]
malware_bazaar = true
urlhaus = true
feodo_tracker = true
threatfox = true
ssl_blacklist = true
virusshare = false          # Enable with sd update --full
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
clamav = false              # Enable after importing ClamAV DBs
```

### Next Steps

- [Update Signatures](#update) -- download and update all sources
- [Import Hashes](#import) -- add custom hashes and ClamAV databases
- [Custom YARA Rules](#custom-rules) -- write your own detection rules
- [Threat Intelligence Overview](/en/sd/signatures/) -- architecture and data directory layout

---

## Import Hashes {#import}

SD allows you to import custom hash blocklists and ClamAV signature databases to extend detection coverage with your own threat intelligence or organizational blocklists.

### Importing Custom Hashes

#### Usage

```bash
sd import [OPTIONS] <FILE>
```

#### Options

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--format` | `-f` | auto-detect | Hash format: `sha256`, `sha1`, `md5`, `auto` |
| `--label` | `-l` | filename | Label for the imported set |
| `--replace` | | `false` | Replace existing entries with the same label |
| `--dry-run` | | `false` | Validate file without importing |
| `--quiet` | `-q` | `false` | Suppress progress output |

#### Supported Hash File Formats

SD accepts several common formats:

**Plain list** -- one hash per line:

```
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

**Hash with label** -- hash followed by a space and optional description:

```
e3b0c44298fc1c149afbf4c8996fb924  empty_file
d7a8fbb307d7809469ca9abcb0082e4f  known_malware_sample
```

**CSV format** -- comma-separated with headers:

```csv
hash,family,source
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855,Emotet,internal
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592,TrickBot,partner
```

**Comment lines** -- lines starting with `#` are ignored:

```
# Custom blocklist - updated 2026-03-21
# Source: internal threat hunting team
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

::: tip
Hash format is auto-detected based on length: 32 characters = MD5, 40 characters = SHA-1, 64 characters = SHA-256. Use `--format` to override if detection fails.
:::

#### Import Examples

```bash
# Import a SHA-256 blocklist
sd import threat_hashes.txt

# Import with explicit format and label
sd import --format md5 --label "partner-feed-2026Q1" partner_hashes.txt

# Dry run to validate file
sd import --dry-run suspicious_hashes.csv

# Replace an existing import set
sd import --replace --label "daily-feed" today_hashes.txt
```

#### Import Output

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

### Importing ClamAV Databases

#### Usage

```bash
sd import-clamav [OPTIONS] <FILE>
```

#### Options

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--type` | `-t` | auto-detect | Database type: `cvd`, `cld`, `hdb`, `hsb`, `auto` |
| `--quiet` | `-q` | `false` | Suppress progress output |

#### Supported ClamAV Formats

| Format | Extension | Description |
|--------|-----------|-------------|
| **CVD** | `.cvd` | ClamAV Virus Database (compressed, signed) |
| **CLD** | `.cld` | ClamAV Local Database (incremental updates) |
| **HDB** | `.hdb` | MD5 hash database (plain text) |
| **HSB** | `.hsb` | SHA-256 hash database (plain text) |
| **NDB** | `.ndb` | Extended signature format (body-based) |

::: warning
CVD/CLD files can be very large. The `main.cvd` file alone contains over 6 million signatures and requires approximately 300 MB of disk space after import.
:::

#### ClamAV Import Examples

```bash
# Import the main ClamAV database
sd import-clamav /var/lib/clamav/main.cvd

# Import the daily update database
sd import-clamav /var/lib/clamav/daily.cvd

# Import a plain-text hash database
sd import-clamav custom_sigs.hdb

# Import an SHA-256 hash database
sd import-clamav my_hashes.hsb
```

#### Setting Up ClamAV Integration

To use ClamAV signatures with SD:

1. Install freshclam (ClamAV updater):

```bash
# Debian/Ubuntu
sudo apt install clamav

# macOS
brew install clamav

# Fedora/RHEL
sudo dnf install clamav-update
```

2. Download the databases:

```bash
sudo freshclam
```

3. Import into SD:

```bash
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

4. Enable ClamAV in config:

```toml
[signatures.sources]
clamav = true
```

### Managing Imported Hashes

View imported hash sets:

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

Remove an imported set:

```bash
sd import --remove --label "partner-feed-2026Q1"
```

### Next Steps

- [Custom YARA Rules](#custom-rules) -- write pattern-based detection rules
- [Signature Sources](#sources) -- all available threat intelligence sources
- [Update Signatures](#update) -- keep databases current
- [Threat Intelligence Overview](/en/sd/signatures/) -- database architecture

---

## Custom YARA Rules {#custom-rules}

YARA is a pattern-matching language designed for malware detection. SD supports loading custom YARA rules alongside its built-in and community rules, allowing you to create detection logic tailored to your specific threat landscape.

### Rule File Location

Place custom YARA rules in the `~/.sd/yara/` directory:

```
~/.sd/yara/
  custom_ransomware.yar
  internal_threats.yar
  compliance_checks.yar
```

SD loads all `.yar` and `.yara` files from this directory on startup and during signature updates. Rules are compiled into an optimized cache (`compiled.yarc`) for fast scanning.

::: tip
Subdirectories are supported. Organize rules by category for easier management:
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

### YARA Rule Syntax

A YARA rule consists of three sections: **meta**, **strings**, and **condition**.

#### Basic Rule Structure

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

#### Key Syntax Elements

| Element | Syntax | Description |
|---------|--------|-------------|
| Hex strings | `{ 4D 5A ?? 00 }` | Byte patterns with wildcards (`??`) |
| Text strings | `"text" ascii` | Plain ASCII strings |
| Wide strings | `"text" wide` | UTF-16LE encoded strings |
| Case-insensitive | `"text" nocase` | Match regardless of case |
| Regex | `/pattern/` | Regular expression patterns |
| Tags | `rule Name : tag1 tag2` | Categorization tags |
| File size | `filesize < 1MB` | Condition on file size |
| Entry point | `entrypoint` | PE/ELF entry point offset |
| At offset | `$str at 0x100` | String at specific offset |
| In range | `$str in (0..1024)` | String within byte range |
| Count | `#str > 3` | Number of string occurrences |

#### Severity Levels

SD reads the `severity` meta field to determine threat classification:

| Severity | SD Verdict |
|----------|---------------|
| `critical` | MALICIOUS |
| `high` | MALICIOUS |
| `medium` | SUSPICIOUS |
| `low` | SUSPICIOUS |
| (not set) | SUSPICIOUS |

### Example Rules

#### Detecting a Suspicious Script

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

#### Detecting Cryptocurrency Miners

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

#### Detecting Webshells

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

### Testing Rules

Validate your rules before deploying:

```bash
# Compile-check a rule file (syntax validation)
sd yara validate ~/.sd/yara/custom_ransomware.yar

# Test a rule against a specific file
sd yara test ~/.sd/yara/custom_ransomware.yar /path/to/sample

# Test all custom rules against a directory of samples
sd yara test ~/.sd/yara/ /path/to/samples/ --recursive

# Dry-run scan using only custom rules
sd scan --yara-only --yara-path ~/.sd/yara/ /path/to/test
```

::: warning
Always test new rules against a set of known-clean files to check for false positives before deploying to production monitoring.
:::

### Reloading Rules

After adding or modifying rules, reload without restarting the daemon:

```bash
# Recompile and reload rules
sd yara reload

# If running as daemon, send SIGHUP
kill -HUP $(cat ~/.sd/sd.pid)
```

### Contributing Rules

Share your rules with the SD community:

1. Fork the [sd-signatures](https://github.com/Sylvode/sd-signatures) repository
2. Add your rule to the appropriate category directory
3. Include comprehensive `meta` fields (author, description, severity, reference)
4. Test against both malicious samples and clean files
5. Submit a pull request with sample hashes for validation

### Next Steps

- [Signature Sources](#sources) -- community and third-party YARA rule sources
- [Import Hashes](#import) -- add hash-based blocklists
- [Update Signatures](#update) -- keep all rules current
- [Threat Intelligence Overview](/en/sd/signatures/) -- full signature architecture
