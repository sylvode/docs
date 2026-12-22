---
title: Scanning
---

# Scanning

---

## File & Directory Scanning {#file-scan}

The `sd scan` command is the primary way to check files and directories for malware. It runs every file through the multi-layer detection pipeline -- hash matching, YARA rules, and heuristic analysis -- and reports a verdict for each file.

### Basic Usage

Scan a single file:

```bash
sd scan /path/to/file
```

Scan a directory (non-recursive by default):

```bash
sd scan /home/user/downloads
```

Scan a directory and all subdirectories:

```bash
sd scan /home --recursive
```

### Command Options

| Option | Short | Default | Description |
|--------|-------|---------|-------------|
| `--recursive` | `-r` | off | Recurse into subdirectories |
| `--json` | `-j` | off | Output results in JSON format |
| `--threads` | `-t` | CPU cores | Number of parallel scan threads |
| `--auto-quarantine` | `-q` | off | Automatically quarantine detected threats |
| `--remediate` | | off | Attempt automatic remediation (delete/quarantine based on policy) |
| `--exclude` | `-e` | none | Glob pattern to exclude files or directories |
| `--report` | | none | Write scan report to a file path |
| `--max-size-mb` | | 100 | Skip files larger than this size in megabytes |
| `--no-yara` | | off | Skip YARA rule scanning |
| `--no-heuristics` | | off | Skip heuristic analysis |
| `--min-severity` | | `suspicious` | Minimum severity to report (`suspicious` or `malicious`) |

### Detection Flow

When `sd scan` processes a file, it passes through the detection pipeline in order:

```
File → Magic Number Detection → Determine File Type
  │
  ├─ Layer 1: SHA-256 Hash Lookup (LMDB)
  │   Hit → MALICIOUS (instant, ~1μs per file)
  │
  ├─ Layer 2: YARA-X Rule Scan (38,800+ rules)
  │   Hit → MALICIOUS with rule name
  │
  ├─ Layer 3: Heuristic Analysis (file-type-aware)
  │   Score ≥ 60 → MALICIOUS
  │   Score 30-59 → SUSPICIOUS
  │   Score < 30 → CLEAN
  │
  └─ Result Aggregation → highest severity wins
```

The pipeline short-circuits: if a hash match is found, YARA and heuristic analysis are skipped for that file. This makes scanning large directories fast -- most clean files are resolved at the hash layer in microseconds.

### Output Formats

#### Human-Readable (default)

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

#### JSON Output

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

#### Report File

Write results to a file for archival:

```bash
sd scan /srv/web --recursive --report /var/log/sd/scan-report.json
```

### Exclusion Patterns

Use `--exclude` to skip files or directories matching glob patterns. Multiple patterns can be specified:

```bash
sd scan /home --recursive \
  --exclude "*.log" \
  --exclude "node_modules/**" \
  --exclude ".git/**" \
  --exclude "/home/user/VMs/**"
```

::: tip Performance
Excluding large directories like `node_modules`, `.git`, and virtual machine images significantly improves scan speed.
:::

### Auto-Quarantine

The `--auto-quarantine` flag moves detected threats to the quarantine vault during the scan:

```bash
sd scan /tmp --recursive --auto-quarantine
```

```
[MALICIOUS] /tmp/dropper.exe → Quarantined (QR-20260321-007)
```

Quarantined files are encrypted with AES-256 and stored in `~/.local/share/sd/quarantine/`. They cannot be accidentally executed. See the [Quarantine documentation](/en/sd/quarantine/) for details.

### Example Scenarios

#### CI/CD Pipeline Scan

Scan build artifacts before deployment:

```bash
sd scan ./dist --recursive --json --min-severity suspicious
```

Use the exit code for automation: `0` = clean, `1` = threats found, `2` = scan error.

#### Web Server Daily Scan

Schedule a nightly scan of web-accessible directories:

```bash
sd scan /var/www /srv/uploads --recursive \
  --auto-quarantine \
  --report /var/log/sd/daily-$(date +%Y%m%d).json \
  --exclude "*.log"
```

#### Forensic Investigation

Scan a disk image mounted as read-only:

```bash
sudo mount -o ro /dev/sdb1 /mnt/evidence
sd scan /mnt/evidence --recursive --json --threads 1 --max-size-mb 500
```

::: warning Large Scans
When scanning millions of files, use `--threads` to control resource usage and `--max-size-mb` to skip oversized files that may slow the scan.
:::

#### Home Directory Quick Check

Fast scan of common threat locations:

```bash
sd scan ~/Downloads ~/Desktop /tmp --recursive
```

### Performance Tuning

| Files | Approximate Time | Notes |
|-------|-------------------|-------|
| 1,000 | < 1 second | Hash layer resolves most files |
| 10,000 | 2-5 seconds | YARA rules add ~0.3ms per file |
| 100,000 | 20-60 seconds | Depends on file sizes and types |
| 1,000,000+ | 5-15 minutes | Use `--threads` and `--exclude` |

Factors affecting scan speed:

- **Disk I/O** -- SSD is 5-10x faster than HDD for random reads
- **File size distribution** -- Many small files are faster than few large files
- **Detection layers** -- Hash-only scans (`--no-yara --no-heuristics`) are fastest
- **Thread count** -- More threads help on multi-core systems with fast storage

### Next Steps

- [Memory Scanning](#memory-scan) -- Scan running process memory
- [Rootkit Detection](#rootkit) -- Check for kernel-level threats
- [USB Scanning](#usb-scan) -- Scan removable media
- [Detection Engine](/en/sd/detection/) -- How each detection layer works

---

## Process Memory Scanning {#memory-scan}

The `sd scan-memory` command scans the memory of running processes to detect fileless malware, injected shellcode, and in-memory threats that never touch disk. This is essential for catching advanced threats that evade traditional file-based scanning.

::: warning Requirements
- **Root privileges required** -- Memory scanning reads `/proc/<pid>/mem`, which requires root or `CAP_SYS_PTRACE`.
- **Linux only** -- Process memory scanning is currently supported on Linux. macOS support is planned.
:::

### How It Works

Process memory scanning reads the virtual memory mappings of a running process and applies the same detection pipeline used for file scanning:

1. **Enumerate memory regions** -- Parse `/proc/<pid>/maps` to find readable memory segments (heap, stack, anonymous mappings, mapped files).
2. **Read memory contents** -- Read each region from `/proc/<pid>/mem`.
3. **YARA rule scan** -- Apply in-memory YARA rules optimized for detecting shellcode patterns, injected DLLs, and known malware signatures in memory.
4. **Pattern analysis** -- Check for suspicious patterns such as RWX memory regions, PE headers in non-file-backed mappings, and known exploit payloads.

### Basic Usage

Scan all running processes:

```bash
sudo sd scan-memory
```

Scan a specific process by PID:

```bash
sudo sd scan-memory --pid 1234
```

Scan multiple specific processes:

```bash
sudo sd scan-memory --pid 1234 --pid 5678 --pid 9012
```

### Command Options

| Option | Short | Default | Description |
|--------|-------|---------|-------------|
| `--pid` | `-p` | all | Scan only the specified process ID (repeatable) |
| `--json` | `-j` | off | Output results in JSON format |
| `--exclude-pid` | | none | Exclude specific PIDs from scanning |
| `--exclude-user` | | none | Exclude processes owned by a specific user |
| `--min-region-size` | | 4096 | Minimum memory region size to scan (bytes) |
| `--skip-mapped-files` | | off | Skip file-backed memory regions |

### Output Example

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

#### JSON Output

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

### Use Cases

#### Incident Response

During an active investigation, scan all processes to find compromised services:

```bash
sudo sd scan-memory --json > /evidence/memory-scan-$(date +%s).json
```

#### Fileless Malware Detection

Modern malware often executes entirely in memory without writing to disk. Common techniques include:

- **Process injection** -- Malware injects code into legitimate processes using `ptrace` or `/proc/pid/mem` writes
- **Reflective DLL loading** -- A DLL is loaded from memory without touching the filesystem
- **Shellcode execution** -- Raw shellcode is allocated in RWX memory and executed directly

`sd scan-memory` detects these patterns by looking for:

| Indicator | Description |
|-----------|-------------|
| RWX anonymous mappings | Executable code in non-file-backed memory |
| PE headers in memory | Windows PE structures in Linux process memory (cross-platform payloads) |
| Known shellcode signatures | Metasploit, CobaltStrike, Sliver beacon patterns |
| Suspicious syscall stubs | Hooked or patched syscall entry points |

#### Server Health Check

Run periodic memory scans on production servers:

```bash
# Add to cron: scan every 6 hours
0 */6 * * * root /usr/local/bin/sd scan-memory --json --exclude-user nobody >> /var/log/sd/memory-scan.log 2>&1
```

::: tip Performance Impact
Memory scanning reads process memory and may briefly increase I/O. On production servers, consider scanning during low-traffic periods or excluding non-critical processes.
:::

### Limitations

- Memory scanning reads a snapshot of process memory at the time of the scan. Rapidly changing memory regions may yield incomplete results.
- Kernel memory is not scanned by `scan-memory`. Use `sd check-rootkit` for kernel-level threat detection.
- Heavily obfuscated or encrypted in-memory payloads may evade YARA rules. The pattern analysis layer provides a secondary detection mechanism.

### Next Steps

- [Rootkit Detection](#rootkit) -- Detect kernel and userspace rootkits
- [File & Directory Scanning](#file-scan) -- Traditional file-based scanning
- [YARA Rules](/en/sd/detection/#yara-rules) -- Understand the rule engine used for memory scanning
- [Detection Engine](/en/sd/detection/) -- How all detection layers work together

---

## Rootkit Detection {#rootkit}

The `sd check-rootkit` command performs deep system integrity checks to detect both kernel-level and userspace rootkits. Rootkits are among the most dangerous types of malware because they hide their presence from standard system tools, making them invisible to conventional file scanners.

::: warning Requirements
- **Root privileges required** -- Rootkit detection reads kernel data structures and system internals.
- **Linux only** -- This feature relies on `/proc`, `/sys`, and Linux-specific kernel interfaces.
:::

### What It Detects

SD checks for rootkit presence across multiple vectors:

#### Kernel-Level Checks

| Check | Description |
|-------|-------------|
| Hidden kernel modules | Compare loaded modules from `/proc/modules` against `sysfs` entries to find discrepancies |
| System call table hooks | Verify syscall table entries against known-good kernel symbols |
| `/proc` inconsistencies | Detect processes hidden from `/proc` but visible through other interfaces |
| Kernel symbol tampering | Check for modified function pointers in key kernel structures |
| Interrupt descriptor table | Verify IDT entries for unexpected modifications |

#### Userspace Checks

| Check | Description |
|-------|-------------|
| Hidden processes | Cross-reference `readdir(/proc)` results with brute-force PID enumeration |
| LD_PRELOAD injection | Check for malicious shared libraries loaded via `LD_PRELOAD` or `/etc/ld.so.preload` |
| Binary replacement | Verify integrity of critical system binaries (`ls`, `ps`, `netstat`, `ss`, `lsof`) |
| Hidden files | Detect files hidden by intercepting `getdents` syscall |
| Suspicious cron entries | Scan crontabs for obfuscated or encoded commands |
| Systemd service tampering | Check for unauthorized or modified systemd units |
| SSH backdoors | Look for unauthorized SSH keys, modified `sshd_config`, or backdoored `sshd` binaries |
| Network listeners | Identify hidden network sockets not shown by `ss`/`netstat` |

### Basic Usage

Run a full rootkit check:

```bash
sudo sd check-rootkit
```

Example output:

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

### Command Options

| Option | Short | Default | Description |
|--------|-------|---------|-------------|
| `--json` | `-j` | off | Output results in JSON format |
| `--kernel-only` | | off | Only run kernel-level checks |
| `--userspace-only` | | off | Only run userspace checks |
| `--baseline` | | none | Path to a baseline file for comparison |
| `--save-baseline` | | none | Save current state as a baseline |

### Baseline Comparison

For ongoing monitoring, create a baseline of your known-good system state and compare against it in future checks:

```bash
# Create baseline on a known-clean system
sudo sd check-rootkit --save-baseline /etc/sd/rootkit-baseline.json

# Future checks compare against baseline
sudo sd check-rootkit --baseline /etc/sd/rootkit-baseline.json
```

The baseline records kernel module lists, syscall table hashes, critical binary checksums, and network listener states. Any deviation triggers an alert.

### JSON Output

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

### Example: Detecting a Kernel Module Rootkit

When a rootkit hides a kernel module, `sd check-rootkit` detects the inconsistency:

```
Kernel Checks:
  [CRITICAL] Kernel module list consistency
    Module found in /sys/module/ but missing from /proc/modules:
      - syskit (size: 45056, loaded at: 0xffffffffc0a00000)
    This is a strong indicator of a hidden kernel module rootkit.
    Recommendation: Boot from trusted media and investigate.
```

::: warning Critical Findings
A `CRITICAL` finding from the rootkit checker should be treated as a serious security incident. Do not attempt remediation on a potentially compromised system. Instead, isolate the machine and investigate from trusted media.
:::

### Scheduling Regular Checks

Add rootkit checks to your monitoring routine:

```bash
# Cron: check every 4 hours
0 */4 * * * root /usr/local/bin/sd check-rootkit --json >> /var/log/sd/rootkit-check.log 2>&1
```

### Next Steps

- [Memory Scanning](#memory-scan) -- Detect in-memory threats in running processes
- [File & Directory Scanning](#file-scan) -- Traditional file-based scanning
- [USB Scanning](#usb-scan) -- Scan removable media on connection
- [Detection Engine](/en/sd/detection/) -- Overview of all detection layers

---

## USB Device Scanning {#usb-scan}

The `sd scan-usb` command detects connected removable USB storage devices and scans their contents for malware. This is critical for environments where USB drives are a common vector for malware delivery, such as air-gapped networks, shared workstations, and industrial control systems.

### How It Works

When invoked, `sd scan-usb` performs the following steps:

1. **Device discovery** -- Enumerates block devices via `/sys/block/` and identifies removable devices (USB mass storage).
2. **Mount detection** -- Checks if the device is already mounted. If not, it can optionally mount it in read-only mode to a temporary directory.
3. **Full scan** -- Runs the complete detection pipeline (hash matching, YARA rules, heuristic analysis) on all files on the device.
4. **Report** -- Produces a scan report with per-file verdicts.

::: tip Auto-Mount
By default, `sd scan-usb` scans devices that are already mounted. Use `--auto-mount` to automatically mount unmounted USB devices in read-only mode for scanning.
:::

### Basic Usage

Scan all connected USB storage devices:

```bash
sd scan-usb
```

Example output:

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

### Command Options

| Option | Short | Default | Description |
|--------|-------|---------|-------------|
| `--auto-quarantine` | `-q` | off | Automatically quarantine detected threats |
| `--auto-mount` | | off | Mount unmounted USB devices in read-only mode |
| `--device` | `-d` | all | Scan only a specific device (e.g., `/dev/sdb1`) |
| `--json` | `-j` | off | Output results in JSON format |
| `--eject-after` | | off | Safely eject the device after scanning |
| `--max-size-mb` | | 100 | Skip files larger than this size |

### Auto-Quarantine

Automatically isolate threats found on USB devices:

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

::: warning Important
When `--auto-quarantine` is used with USB scanning, the malicious files are moved to the local quarantine vault on the host machine, not deleted from the USB device. The original files on the USB remain unless you also use `--remediate`.
:::

### Scanning Specific Devices

If multiple USB devices are connected, scan a specific one:

```bash
sd scan-usb --device /dev/sdb1
```

List detected USB devices without scanning:

```bash
sd scan-usb --list
```

```
Detected USB storage devices:
  1. /dev/sdb1  Kingston DataTraveler  16 GB  vfat  Mounted: /media/user/USB_DRIVE
  2. /dev/sdc1  SanDisk Ultra          64 GB  exfat Not mounted
```

### JSON Output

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

### Common USB Threats

USB devices are frequently used to deliver the following types of malware:

| Threat Type | Description | Detection Layer |
|-------------|-------------|-----------------|
| Autorun worms | Exploit `autorun.inf` to execute on Windows | YARA rules |
| USB droppers | Disguised executables (e.g., `document.pdf.exe`) | Heuristic + YARA |
| BadUSB payloads | Scripts targeting HID emulation attacks | File analysis |
| Ransomware carriers | Encrypted payloads that activate on copy | Hash + YARA |
| Data exfiltration tools | Utilities designed to collect and extract data | Heuristic analysis |

### Integration with Real-Time Monitoring

You can combine USB scanning with the `sd monitor` daemon to automatically scan USB devices when they are connected:

```bash
sd monitor --watch-usb /home /tmp
```

This starts the real-time file monitor and adds USB auto-scan capability. When a new USB device is detected via udev, it is automatically scanned.

::: tip Kiosk Mode
For public terminals or shared workstations, combine `--watch-usb` with `--auto-quarantine` to automatically neutralize threats from USB devices without user intervention.
:::

### Next Steps

- [File & Directory Scanning](#file-scan) -- Full reference for `sd scan`
- [Memory Scanning](#memory-scan) -- Scan running process memory
- [Rootkit Detection](#rootkit) -- Check for system-level threats
- [Detection Engine](/en/sd/detection/) -- How the multi-layer pipeline works
