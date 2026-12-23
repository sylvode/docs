---
title: Detection Engine Overview
description: How the SD multi-layer detection pipeline works. Hash matching, YARA-X rules, heuristic analysis, ML inference, and VirusTotal integration.
---
# Detection Engine

SD uses a multi-layer detection pipeline to identify malware. Each layer uses a different technique, and they execute in sequence from fastest to most thorough. This defense-in-depth approach ensures that even if one layer misses a threat, subsequent layers can catch it.

## Pipeline Overview

The detection pipeline processes each file through up to five layers:

```mermaid
graph LR
    FILE["File"] --> L1["Layer 1<br/>Hash Matching"]
    L1 -->|miss| L2["Layer 2<br/>YARA-X Rules"]
    L1 -->|hit| AGG["Result<br/>Aggregation"]
    L2 -->|miss| L3["Layer 3<br/>Heuristics"]
    L2 -->|hit| AGG
    L3 -->|miss| L4["Layer 4<br/>ML Inference"]
    L3 -->|hit| AGG
    L4 -->|miss| L5["Layer 5<br/>VirusTotal"]
    L4 -->|hit| AGG
    L5 --> AGG
```

## Layer Summary

| Layer | Engine | Speed | Coverage | Required |
|-------|--------|-------|----------|----------|
| **Layer 1** | LMDB Hash Matching | ~1 microsecond/file | Known malware (exact match) | Yes (default) |
| **Layer 2** | YARA-X Rule Scan | ~0.3 ms/file | Pattern-based (38,800+ rules) | Yes (default) |
| **Layer 3** | Heuristic Analysis | ~1-5 ms/file | Behavioral indicators by file type | Yes (default) |
| **Layer 4** | ONNX ML Inference | ~10-50 ms/file | Novel/polymorphic malware | Optional library crate feature (`prx-sd-heuristic` `onnx`) |
| **Layer 5** | VirusTotal API | ~200-500 ms/file | 70+ vendor consensus | Optional (API key configuration; single-file and non-recursive scans) |

## Layer 1: Hash Matching

The fastest layer. SD computes the SHA-256 hash of each file and looks it up in an LMDB database containing known-malicious hashes. LMDB provides O(1) lookup time with memory-mapped I/O, making this layer essentially free in terms of performance.

**Data sources:**
- abuse.ch MalwareBazaar (last 48 hours, updated every 5 minutes)
- abuse.ch URLhaus (hourly updates)
- abuse.ch Feodo Tracker (Emotet/Dridex/TrickBot, every 5 minutes)
- abuse.ch ThreatFox (IOC sharing platform)
- VirusShare (20M+ MD5 hashes, optional `--full` update)
- Built-in blocklist (EICAR, WannaCry, NotPetya, Emotet, and more)

A hash match results in an immediate `MALICIOUS` verdict. The remaining layers are skipped for that file.

See [Hash Matching](#hash-matching) for details.

## Layer 2: YARA-X Rules

If no hash match is found, the file is scanned against 38,800+ YARA rules using the YARA-X engine (the next-generation Rust rewrite of YARA). Rules detect malware by matching byte patterns, strings, and structural conditions within file contents.

**Rule sources:**
- 64 built-in rules (ransomware, trojans, backdoors, rootkits, miners, webshells)
- Yara-Rules/rules (community-maintained, GitHub)
- Neo23x0/signature-base (high-quality APT and commodity malware rules)
- ReversingLabs YARA (commercial-grade open-source rules)
- ESET IOC (advanced persistent threat tracking)
- InQuest (document malware: OLE, DDE, malicious macros)

A YARA rule match results in a `MALICIOUS` verdict with the rule name included in the report.

See [YARA Rules](#yara-rules) for details.

## Layer 3: Heuristic Analysis

Files that pass hash and YARA checks are analyzed using file-type-aware heuristics. SD identifies the file type via magic number detection and applies targeted checks:

| File Type | Heuristic Checks |
|-----------|-----------------|
| PE (Windows) | Section entropy, suspicious API imports, packer detection, timestamp anomalies |
| ELF (Linux) | Section entropy, LD_PRELOAD references, cron/systemd persistence, SSH backdoor patterns |
| Mach-O (macOS) | Section entropy, dylib injection, LaunchAgent persistence, Keychain access |
| Office (docx/xlsx) | VBA macros, DDE fields, external template links, auto-execute triggers |
| PDF | Embedded JavaScript, Launch actions, URI actions, obfuscated streams |

Each check contributes to a cumulative score:

| Score | Verdict |
|-------|---------|
| 0 - 29 | **Clean** |
| 30 - 59 | **Suspicious** -- manual review recommended |
| 60 - 100 | **Malicious** -- high-confidence threat |

See [Heuristic Analysis](#heuristics) for details.

## Layer 4: ML Inference (Optional Library Feature)

ONNX-based machine learning inference is provided as an optional feature (`onnx`) in the `prx-sd-heuristic` library crate (using `tract`). It is not a CLI Cargo feature flag on `sd` and is not included in the default `sd` release binaries.

```toml
# In a downstream Rust application using the library crate:
[dependencies]
prx-sd-heuristic = { git = "https://github.com/sylvode/sd.git", features = ["onnx"] }
```

The ML model runs locally without cloud connectivity.

::: tip When to Use ML
ML inference adds latency (~10-50 ms per file). Enable it in custom library integrations for targeted analysis of suspicious samples rather than full-disk scans where hash matching, YARA-X, and heuristics provide fast coverage.
:::

## Layer 5: VirusTotal (Optional)

When configured with a VirusTotal API key, SD can query file hashes against VirusTotal for consensus from 70+ antivirus vendors on single files and non-recursive scans (recursive directory scans skip VirusTotal lookups):

```bash
# Configure API key
sd config set virustotal.api_key "YOUR_API_KEY"
```

::: warning Rate Limits
The free VirusTotal API allows 4 requests per minute and 500 per day. SD respects these limits automatically. This layer is best used as a final confirmation step, not for bulk scanning.
:::

## Result Aggregation

When a file is scanned through multiple layers, the final verdict is determined by the **highest severity** found across all layers:

```
MALICIOUS > SUSPICIOUS > CLEAN
```

If Layer 1 returns `MALICIOUS`, the file is reported as malicious regardless of what other layers might say. If Layer 3 returns `SUSPICIOUS` and no other layer returns `MALICIOUS`, the file is reported as suspicious.

The scan report includes details from every layer that produced a finding, giving the analyst full context.

## Disabling Layers

For specialized use cases, individual layers can be disabled:

```bash
# Hash-only scan (fastest, known threats only)
sd scan /path --no-yara --no-heuristics

# Skip heuristics (hash + YARA only)
sd scan /path --no-heuristics
```

## Next Steps

- [Hash Matching](#hash-matching) -- Deep dive into LMDB hash database
- [YARA Rules](#yara-rules) -- Rule sources and custom rule management
- [Heuristic Analysis](#heuristics) -- File-type-aware behavioral checks
- [Supported File Types](#file-types) -- File format matrix and magic detection

---

## Hash Matching {#hash-matching}

Hash matching is the first and fastest layer in the SD detection pipeline. For every scanned file, SD computes a cryptographic hash and looks it up in a local database of known-malicious hashes. A match means the file is an exact, byte-for-byte copy of a known malware sample.

### How It Works

1. **Hash computation** -- SD computes the SHA-256 hash of the file. For VirusShare lookups, the MD5 hash is also computed.
2. **LMDB lookup** -- The hash is checked against the LMDB database using a memory-mapped B+ tree. This provides O(1) average-case lookup time.
3. **Metadata retrieval** -- If a match is found, associated metadata (source, malware family, first-seen date) is returned.
4. **Verdict** -- A hash match immediately produces a `MALICIOUS` verdict and the remaining detection layers are skipped.

#### Performance

| Operation | Time |
|-----------|------|
| SHA-256 computation (1 KB file) | ~2 microseconds |
| SHA-256 computation (10 MB file) | ~15 milliseconds |
| LMDB lookup | ~0.5 microseconds |
| Total per-file (small file, hash hit) | ~3 microseconds |

LMDB uses memory-mapped files, so the operating system's page cache keeps frequently accessed portions of the database in RAM. On a system with sufficient memory, lookups are essentially free.

### Supported Hash Types

| Hash Type | Size | Usage |
|-----------|------|-------|
| **SHA-256** | 256-bit (64 hex chars) | Primary hash for all lookups. Used by abuse.ch feeds and built-in blocklist. |
| **MD5** | 128-bit (32 hex chars) | Used for VirusShare database compatibility. Computed only when VirusShare data is present. |

::: warning MD5 Limitations
MD5 is cryptographically broken and susceptible to collision attacks. SD uses MD5 only for backward compatibility with the VirusShare database. SHA-256 is the primary hash for all other sources.
:::

### Data Sources

SD aggregates hash signatures from multiple threat intelligence feeds:

| Source | Hash Type | Free | Content | Update Frequency |
|--------|-----------|------|---------|-----------------|
| abuse.ch MalwareBazaar | SHA-256 | Yes | Recent 48h malware samples | Every 5 minutes |
| abuse.ch URLhaus | SHA-256 | Yes | Malware files from malicious URLs | Hourly |
| abuse.ch Feodo Tracker | SHA-256 | Yes | Banking trojans (Emotet, Dridex, TrickBot) | Every 5 minutes |
| abuse.ch ThreatFox | SHA-256 | Yes | Community IOC sharing platform | Hourly |
| VirusShare | MD5 | Yes | 20M+ malware hashes (historical) | Periodic |
| Built-in blocklist | SHA-256 | Bundled | EICAR, WannaCry, NotPetya, Emotet, etc. | With releases |

#### Total Hash Coverage

| Update Mode | Hashes | Database Size |
|-------------|--------|---------------|
| Standard (`sd update`) | ~28,000 SHA-256 | ~5 MB |
| Full (`sd update --full`) | ~28,000 SHA-256 + 20M+ MD5 | ~800 MB |

### Updating the Hash Database

#### Standard Update

Fetches the latest SHA-256 hashes from all abuse.ch feeds:

```bash
sd update
```

This runs automatically when SD is first installed and can be scheduled with cron or `sd service` for continuous updates.

#### Full Update

Includes the complete VirusShare MD5 database:

```bash
sd update --full
```

::: tip When to Use Full Mode
The VirusShare database contains 20M+ historical MD5 hashes going back years. It is useful for forensic investigations and comprehensive scanning but adds ~800 MB to the database. For day-to-day protection, the standard update is sufficient.
:::

#### Manual Hash Import

Import custom hash lists from text files (one hash per line):

```bash
sd import my_hashes.txt
```

The import command auto-detects hash type (SHA-256 or MD5) based on string length. You can also specify metadata:

```bash
sd import my_hashes.txt --source "internal-ir" --family "custom-trojan"
```

### LMDB Database

SD stores hashes in [LMDB](http://www.lmdb.tech/doc/) (Lightning Memory-Mapped Database), chosen for its properties:

| Property | Benefit |
|----------|---------|
| Memory-mapped I/O | Zero-copy reads, no serialization overhead |
| B+ tree structure | O(1) amortized lookups |
| ACID transactions | Safe concurrent reads during updates |
| Crash-resistant | Copy-on-write prevents corruption |
| Compact size | Efficient storage of hash keys |

The database is stored at `~/.local/share/sd/signatures.lmdb` by default. The path can be customized:

```toml
# ~/.config/sd/config.toml
[database]
path = "/opt/sd/signatures.lmdb"
```

### Checking Database Status

View current hash database statistics:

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

### How Hash Matching Fits the Pipeline

Hash matching is designed as the first line of defense because:

- **Speed** -- At ~3 microseconds per file, it adds negligible overhead. A million clean files can be checked in under 3 seconds.
- **Zero false positives** -- A SHA-256 match is a cryptographic guarantee that the file is identical to a known malware sample.
- **Short-circuit** -- When a hash match is found, YARA and heuristic analysis are skipped entirely, saving significant processing time.

The limitation of hash matching is that it only detects **exact copies** of known samples. A single-byte modification produces a different hash and evades this layer. This is why the YARA and heuristic layers exist as subsequent defenses.

### Next Steps

- [YARA Rules](#yara-rules) -- Pattern-based detection for variants and families
- [Heuristic Analysis](#heuristics) -- Behavioral detection for unknown threats
- [Detection Engine Overview](/en/sd/detection/) -- How all layers work together
- [File & Directory Scanning](/en/sd/scanning/#file-scan) -- Using hash matching in practice

---

## YARA Rules {#yara-rules}

YARA rules are the second layer in the SD detection pipeline. While hash matching catches exact copies of known malware, YARA rules detect malware **families**, **variants**, and **behavioral patterns** by matching byte sequences, strings, and structural conditions within files.

SD ships with 38,800+ YARA rules aggregated from 8 sources and uses the **YARA-X** engine -- the next-generation Rust rewrite of YARA that provides improved performance, safety, and compatibility.

### YARA-X Engine

SD uses [YARA-X](https://github.com/VirusTotal/yara-x) instead of the traditional C-based YARA library. Key advantages:

| Feature | YARA (C) | YARA-X (Rust) |
|---------|----------|---------------|
| Language | C | Rust (memory-safe) |
| Performance | Good | 2-5x faster on large rule sets |
| Rule compatibility | Baseline | Full backward compatibility + new features |
| Thread safety | Requires careful handling | Safe by design |
| Module support | Built-in modules | Modular, extensible |

### Rule Sources

SD aggregates rules from 8 sources:

| Source | Rules | Content | Platform Coverage |
|--------|-------|---------|-------------------|
| **Built-in rules** | 64 | Ransomware, trojans, backdoors, rootkits, miners, webshells | Linux + macOS + Windows |
| **Yara-Rules/rules** (GitHub) | ~12,400 | Emotet, TrickBot, CobaltStrike, Mirai, LockBit | Cross-platform |
| **Neo23x0/signature-base** | ~8,200 | APT29, Lazarus, crypto mining, webshells, ransomware | Cross-platform |
| **ReversingLabs YARA** | ~9,500 | Trojans, ransomware, backdoors, hack tools | Windows + Linux |
| **ESET IOC** | ~3,800 | Turla, Interception, advanced persistent threats | Cross-platform |
| **InQuest** | ~4,836 | OLE/DDE malicious documents, macro payloads | Cross-platform |
| **JPCERT/CC** | ~500+ | Asia-Pacific targeted threats | Cross-platform |
| **Custom/imported** | Variable | User-provided rules | Any |

**Total: 38,800+ rules** (after deduplication)

### Built-in Rules

The 64 built-in rules are compiled into the SD binary and are always available, even without downloading external rule sets. They cover the most prevalent threat categories:

| Category | Rules | Examples |
|----------|-------|---------|
| Ransomware | 12 | WannaCry, LockBit, Conti, REvil, BlackCat, Ryuk |
| Trojans | 10 | Emotet, TrickBot, Dridex, QakBot |
| Backdoors | 8 | Cobalt Strike Beacon, Metasploit Meterpreter, reverse shells |
| Rootkits | 6 | Reptile, Diamorphine, Jynx2 (Linux) |
| Cryptominers | 6 | XMRig, CGMiner, hidden mining configs |
| Webshells | 8 | China Chopper, WSO, B374K, PHP/ASP/JSP shells |
| RATs | 6 | njRAT, DarkComet, AsyncRAT, Quasar |
| Exploits | 4 | EternalBlue, PrintNightmare, Log4Shell payloads |
| Test signatures | 4 | EICAR test file variants |

### Rule Matching Process

When a file reaches Layer 2, YARA-X processes it as follows:

1. **Rule compilation** -- On startup, all rules are compiled into an optimized internal representation. This happens once and is cached in memory.
2. **Atom extraction** -- YARA-X extracts short byte sequences (atoms) from rule patterns to build a search index. This enables fast pre-filtering.
3. **Scanning** -- The file content is scanned against the atom index. Only rules with matching atoms are fully evaluated.
4. **Condition evaluation** -- For each candidate rule, the full condition (boolean logic, string counts, file structure checks) is evaluated.
5. **Result** -- Matching rules are collected and the file is marked as `MALICIOUS` with the rule names included in the report.

#### Performance

| Metric | Value |
|--------|-------|
| Rule compilation (38,800 rules) | ~2 seconds (one-time at startup) |
| Per-file scan time | ~0.3 milliseconds average |
| Memory usage (compiled rules) | ~150 MB |
| Throughput | ~3,000 files/second/thread |

### Updating YARA Rules

Rules are updated alongside hash signatures:

```bash
# Update everything (hashes + YARA rules)
sd update

# Update only YARA rules
sd update --source yara
```

The update process:

1. Downloads rule archives from each source
2. Validates rule syntax with YARA-X
3. Deduplicates rules by name and content hash
4. Compiles the combined rule set
5. Atomically replaces the active rule set

::: tip Zero-Downtime Updates
Rule updates are atomic. The new rule set is compiled and validated before replacing the active one. If compilation fails (e.g., due to a syntax error in a community rule), the existing rule set remains active.
:::

### Custom Rules

You can add your own YARA rules by placing `.yar` or `.yara` files in the custom rules directory:

```bash
# Default custom rules directory
~/.config/sd/rules/
```

Example custom rule:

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

After adding custom rules, reload the rule set:

```bash
sd reload-rules
```

Or restart the monitor daemon to pick up changes automatically.

### Rule Directories

| Directory | Source | Update Behavior |
|-----------|--------|----------------|
| `~/.local/share/sd/rules/builtin/` | Compiled into binary | Updated with releases |
| `~/.local/share/sd/rules/community/` | Downloaded from sources | Updated by `sd update` |
| `~/.config/sd/rules/` | User-provided custom rules | Manual, never overwritten |

### Verifying Rules

Check the currently loaded rule count and sources:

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

List rules matching a specific keyword:

```bash
sd rules list --filter "ransomware"
```

### Next Steps

- [Heuristic Analysis](#heuristics) -- Behavioral detection for files that evade signatures
- [Hash Matching](#hash-matching) -- The fastest detection layer
- [Detection Engine Overview](/en/sd/detection/) -- How all layers work together
- [Supported File Types](#file-types) -- Which file formats YARA rules target

---

## Heuristic Analysis {#heuristics}

Heuristic analysis is the third layer in the SD detection pipeline. While hash matching and YARA rules rely on known signatures and patterns, heuristics analyze the **structural and behavioral properties** of a file to detect threats that have never been seen before -- including zero-day malware, custom implants, and heavily obfuscated samples.

### How It Works

SD first identifies the file type using magic number detection, then applies a set of targeted heuristic checks specific to that file format. Each check that triggers adds points to a cumulative score. The final score determines the verdict.

#### Scoring Mechanism

| Score Range | Verdict | Meaning |
|-------------|---------|---------|
| 0 - 29 | **Clean** | No significant suspicious indicators |
| 30 - 59 | **Suspicious** | Some anomalies detected; manual review recommended |
| 60 - 100 | **Malicious** | High confidence threat; multiple strong indicators |

Scores are additive. A file with one minor anomaly (e.g., slightly high entropy) might score 15, while a file combining high entropy, suspicious API imports, and packer signatures would score 75+.

### PE (Windows Executable) Analysis

PE heuristics target Windows executables (.exe, .dll, .scr, .sys):

| Check | Points | Description |
|-------|--------|-------------|
| High section entropy | 10-25 | Sections with entropy > 7.0 indicate packing or encryption |
| Suspicious API imports | 5-20 | APIs like `VirtualAllocEx`, `WriteProcessMemory`, `CreateRemoteThread` |
| Known packer signatures | 15-25 | UPX, Themida, VMProtect, ASPack, PECompact headers detected |
| Timestamp anomaly | 5-10 | Compilation timestamp in the future or before 2000 |
| Section name anomaly | 5-10 | Non-standard section names (`.rsrc` replaced, random strings) |
| Resource anomaly | 5-15 | Embedded PE files in resources, encrypted resource sections |
| Import table anomaly | 10-15 | Very few imports (packed), or suspicious import combinations |
| Digital signature | -10 | Valid Authenticode signature reduces score |
| TLS callbacks | 10 | Anti-debug TLS callback entries |
| Overlay data | 5-10 | Significant data appended after the PE structure |

#### Example PE Findings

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

### ELF (Linux Executable) Analysis

ELF heuristics target Linux binaries and shared objects:

| Check | Points | Description |
|-------|--------|-------------|
| High section entropy | 10-25 | Sections with entropy > 7.0 |
| LD_PRELOAD references | 15-20 | Strings referencing `LD_PRELOAD` or `/etc/ld.so.preload` |
| Cron persistence | 10-15 | References to `/etc/crontab`, `/var/spool/cron`, cron directories |
| Systemd persistence | 10-15 | References to systemd unit paths, `systemctl enable` |
| SSH backdoor indicators | 15-20 | Modified `authorized_keys` paths, `sshd` config strings |
| Anti-debugging | 10-15 | `ptrace(PTRACE_TRACEME)`, `/proc/self/status` checks |
| Network operations | 5-10 | Raw socket creation, suspicious port bindings |
| Self-deletion | 10 | `unlink` of own binary path after execution |
| Stripped + high entropy | 10 | Stripped binary with high entropy suggests packed malware |
| `/dev/null` redirect | 5 | Redirecting output to `/dev/null` (daemon behavior) |

#### Example ELF Findings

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

### Mach-O (macOS Executable) Analysis

Mach-O heuristics target macOS binaries, bundles, and universal binaries:

| Check | Points | Description |
|-------|--------|-------------|
| High section entropy | 10-25 | Sections with entropy > 7.0 |
| Dylib injection | 15-20 | `DYLD_INSERT_LIBRARIES` references, suspicious dylib loading |
| LaunchAgent/Daemon persistence | 10-15 | References to `~/Library/LaunchAgents`, `/Library/LaunchDaemons` |
| Keychain access | 10-15 | Keychain API calls, `security` command usage |
| Gatekeeper bypass | 10-15 | `xattr -d com.apple.quarantine` strings |
| Privacy TCC bypass | 10-15 | References to TCC database, accessibility API abuse |
| Anti-analysis | 10 | `sysctl` checks for debuggers, VM detection strings |
| Code signing anomaly | 5-10 | Ad-hoc signed or unsigned binary |

#### Example Mach-O Findings

```
Heuristic Analysis: com.apple.helper
Score: 55/100 [SUSPICIOUS]

Findings:
  [+20] Dylib injection: DYLD_INSERT_LIBRARIES manipulation
  [+15] LaunchAgent persistence: writes to ~/Library/LaunchAgents/
  [+10] Keychain access: SecKeychainFindGenericPassword calls
  [+10] Unsigned binary: no code signature present
```

### Office Document Analysis

Office heuristics target Microsoft Office formats (.doc, .docx, .xls, .xlsx, .ppt):

| Check | Points | Description |
|-------|--------|-------------|
| VBA macros present | 10-15 | Auto-execute macros (`AutoOpen`, `Document_Open`, `Workbook_Open`) |
| Macro with shell execution | 20-30 | `Shell()`, `WScript.Shell`, `PowerShell` invocation in macros |
| DDE fields | 15-20 | Dynamic Data Exchange fields that execute commands |
| External template link | 10-15 | Remote template injection via `attachedTemplate` |
| Obfuscated VBA | 10-20 | Heavily obfuscated macro code (Chr(), string concatenation abuse) |
| Embedded OLE objects | 5-10 | Embedded executables or scripts as OLE objects |
| Suspicious metadata | 5 | Author fields with base64 strings or unusual patterns |

#### Example Office Findings

```
Heuristic Analysis: Q3_Report.xlsm
Score: 60/100 [MALICIOUS]

Findings:
  [+15] VBA macro with AutoOpen trigger
  [+25] Macro executes: Shell("powershell -enc JABjAGwA...")
  [+10] Obfuscated VBA: 47 Chr() calls, string concatenation abuse
  [+10] External template: https://evil.example.com/template.dotm
```

### PDF Analysis

PDF heuristics target PDF documents:

| Check | Points | Description |
|-------|--------|-------------|
| Embedded JavaScript | 15-25 | JavaScript in `/JS` or `/JavaScript` actions |
| Launch action | 20-25 | `/Launch` action that executes system commands |
| URI action | 5-10 | Suspicious URI actions pointing to known bad patterns |
| Obfuscated streams | 10-15 | Multiple encoding layers (FlateDecode + ASCII85 + hex) |
| Embedded files | 5-10 | Executable files embedded as attachments |
| Form submission | 5-10 | Forms that submit data to external URLs |
| AcroForm with JavaScript | 15 | Interactive forms with embedded JavaScript |

#### Example PDF Findings

```
Heuristic Analysis: shipping_label.pdf
Score: 45/100 [SUSPICIOUS]

Findings:
  [+20] Embedded JavaScript: 3 /JS actions found
  [+15] Obfuscated stream: triple-encoded FlateDecode chain
  [+10] Embedded file: invoice.exe (PE executable)
```

### Common Findings Reference

The following table lists the most frequently triggered heuristic findings across all file types:

| Finding | Severity | File Types | False Positive Rate |
|---------|----------|------------|---------------------|
| High entropy section | Medium | PE, ELF, Mach-O | Low-Medium (game assets, compressed data) |
| Packer detection | High | PE | Very Low |
| Auto-execute macro | High | Office | Low (some legitimate macros) |
| LD_PRELOAD manipulation | High | ELF | Very Low |
| Embedded JavaScript | Medium-High | PDF | Low |
| Suspicious API imports | Medium | PE | Medium (security tools trigger this) |
| Self-deletion | High | ELF | Very Low |

::: tip Reducing False Positives
If a legitimate file triggers heuristic alerts, you can add it to the allowlist by SHA-256 hash:
```bash
sd allowlist add /path/to/legitimate/file
```
Allowlisted files skip heuristic analysis but are still checked against hash and YARA databases.
:::

### Next Steps

- [Supported File Types](#file-types) -- Full file type matrix and magic detection details
- [YARA Rules](#yara-rules) -- Pattern-based detection that complements heuristics
- [Hash Matching](#hash-matching) -- The fastest detection layer
- [Detection Engine Overview](/en/sd/detection/) -- How all layers work together

---

## Supported File Types {#file-types}

SD identifies file types using magic number detection (examining the first bytes of a file) rather than relying on file extensions. This ensures accurate identification even when files are renamed or have missing extensions.

### File Type Matrix

The following table shows all supported file types and which detection layers apply to each:

| File Type | Extensions | Magic Bytes | Hash | YARA | Heuristics | Archive Recursion |
|-----------|------------|-------------|------|------|------------|-------------------|
| **PE (Windows)** | .exe, .dll, .sys, .scr, .ocx | `4D 5A` (MZ) | Yes | Yes | Yes | -- |
| **ELF (Linux)** | .so, .o, (no ext) | `7F 45 4C 46` | Yes | Yes | Yes | -- |
| **Mach-O (macOS)** | .dylib, .bundle, (no ext) | `FE ED FA CE/CF` or `CE FA ED FE/CF` | Yes | Yes | Yes | -- |
| **Universal Binary** | (no ext) | `CA FE BA BE` | Yes | Yes | Yes | -- |
| **PDF** | .pdf | `25 50 44 46` (%PDF) | Yes | Yes | Yes | -- |
| **Office (OLE)** | .doc, .xls, .ppt | `D0 CF 11 E0` | Yes | Yes | Yes | -- |
| **Office (OOXML)** | .docx, .xlsx, .pptx | `50 4B 03 04` (ZIP) + `[Content_Types].xml` | Yes | Yes | Yes | Extracted |
| **ZIP** | .zip | `50 4B 03 04` | Yes | Yes | Limited | Recursive |
| **7-Zip** | .7z | `37 7A BC AF 27 1C` | Yes | Yes | Limited | Recursive |
| **tar** | .tar | `75 73 74 61 72` at offset 257 | Yes | Yes | Limited | Recursive |
| **gzip** | .gz, .tgz | `1F 8B` | Yes | Yes | Limited | Recursive |
| **bzip2** | .bz2 | `42 5A 68` (BZh) | Yes | Yes | Limited | Recursive |
| **xz** | .xz | `FD 37 7A 58 5A 00` | Yes | Yes | Limited | Recursive |
| **RAR** | .rar | `52 61 72 21` (Rar!) | Yes | Yes | Limited | Recursive |
| **CAB** | .cab | `4D 53 43 46` (MSCF) | Yes | Yes | Limited | Recursive |
| **ISO** | .iso | `43 44 30 30 31` at offset 32769 | Yes | Yes | Limited | Recursive |
| **Shell script** | .sh, .bash | `23 21` (#!) | Yes | Yes | Pattern | -- |
| **Python** | .py, .pyc | Text / `42 0D 0D 0A` | Yes | Yes | Pattern | -- |
| **JavaScript** | .js, .mjs | Text detection | Yes | Yes | Pattern | -- |
| **PowerShell** | .ps1, .psm1 | Text detection | Yes | Yes | Pattern | -- |
| **VBScript** | .vbs, .vbe | Text detection | Yes | Yes | Pattern | -- |
| **Batch** | .bat, .cmd | Text detection | Yes | Yes | Pattern | -- |
| **Java** | .class, .jar | `CA FE BA BE` / ZIP | Yes | Yes | Limited | .jar recursive |
| **WebAssembly** | .wasm | `00 61 73 6D` | Yes | Yes | Limited | -- |
| **DEX (Android)** | .dex | `64 65 78 0A` (dex\n) | Yes | Yes | Limited | -- |
| **APK (Android)** | .apk | ZIP + `AndroidManifest.xml` | Yes | Yes | Limited | Recursive |

#### Detection Layer Legend

| Layer | Meaning |
|-------|---------|
| **Hash** | SHA-256/MD5 hash checked against signature database |
| **YARA** | Full YARA rule set applied to file contents |
| **Heuristics: Yes** | Full file-type-specific heuristic analysis (see [Heuristics](#heuristics)) |
| **Heuristics: Limited** | Basic entropy and structure checks only |
| **Heuristics: Pattern** | Text-based pattern matching for suspicious commands and obfuscation |
| **Archive Recursion** | Contents are extracted and each file is scanned individually |

### Magic Number Detection

SD reads the first 8192 bytes of each file to determine its type. This approach is more reliable than extension-based detection:

```
File: invoice.pdf.exe
Extension suggests: PDF
Magic bytes: 4D 5A → PE executable
SD identifies: PE (correct)
```

::: warning Extension Mismatch
When the file extension does not match the detected magic number, SD adds a note to the scan report. Extension mismatches are a common social engineering technique (e.g., `photo.jpg.exe`).
:::

#### Magic Detection Priority

When multiple signatures could match (e.g., ZIP magic for both .zip and .docx), SD uses deeper inspection:

1. Read magic bytes at offset 0
2. If ambiguous (e.g., ZIP), inspect internal structure
3. For ZIP-based formats, check for `[Content_Types].xml` (OOXML), `META-INF/MANIFEST.MF` (JAR), `AndroidManifest.xml` (APK)
4. Fall back to the generic container type

### Archive Recursive Scanning

When SD encounters an archive (ZIP, 7z, tar, gzip, RAR, etc.), it extracts the contents to a temporary directory and scans each file individually through the full detection pipeline.

#### Recursion Depth

| Setting | Default | Description |
|---------|---------|-------------|
| `max_archive_depth` | 5 | Maximum nesting levels for archives within archives |
| `max_archive_files` | 10,000 | Maximum files to extract from a single archive |
| `max_archive_size_mb` | 500 | Maximum total extracted size before stopping |

These limits prevent resource exhaustion from zip bombs and deeply nested archives.

```toml
# ~/.config/sd/config.toml
[scanning]
max_archive_depth = 5
max_archive_files = 10000
max_archive_size_mb = 500
```

::: warning Zip Bombs
SD detects zip bombs (archives with extreme compression ratios) and stops extraction before consuming excessive disk space or memory. A zip bomb detection is reported as `SUSPICIOUS` in the scan results.
:::

#### Password-Protected Archives

SD cannot extract password-protected archives. These are reported as `skipped` in the scan results with a note about the encryption. The archive file itself is still checked against hash and YARA databases.

### Script Detection

For text-based script files (shell, Python, JavaScript, PowerShell, VBScript, batch), SD applies pattern-based heuristics:

| Pattern | Points | Description |
|---------|--------|-------------|
| Obfuscated strings | 10-20 | Base64-encoded commands, excessive string concatenation |
| Download + execute | 15-25 | `curl/wget` piped to `bash/sh`, `Invoke-WebRequest` + `Invoke-Expression` |
| Reverse shell | 20-30 | Known reverse shell patterns (`/dev/tcp`, `nc -e`, `bash -i`) |
| Credential access | 10-15 | Reading `/etc/shadow`, browser credential stores, keychain |
| Persistence mechanisms | 10-15 | Adding cron jobs, systemd services, registry keys |

### Unsupported Files

Files that do not match any known magic number are still checked against hash and YARA databases. Heuristic analysis is not applied to unknown file types. Common examples:

- Raw binary data
- Proprietary formats without public magic numbers
- Encrypted files (unless the container format is recognized)

These files appear as `type: unknown` in scan reports and receive hash + YARA scanning only.

### Next Steps

- [Heuristic Analysis](#heuristics) -- Detailed heuristic checks per file type
- [YARA Rules](#yara-rules) -- Rules that target specific file format structures
- [File & Directory Scanning](/en/sd/scanning/#file-scan) -- Scanning files in practice
- [Detection Engine Overview](/en/sd/detection/) -- How all layers work together
