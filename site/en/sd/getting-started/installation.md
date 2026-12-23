---
title: Installation
description: Install SD v0.3.0 on Linux, macOS, or Windows using the install script, Homebrew, Scoop, source build, or Docker.
---
# Installation

SD (`v0.3.0`) supports five installation methods. Choose the one that best fits your workflow.

::: tip Recommended
The **install script** is the fastest way to get started. On Linux, running with `sudo bash` installs system-wide and enables default protection under `/etc/prx-sd`; running without `sudo` installs the scanner only to `~/.local/bin`.
:::

## Prerequisites

| Requirement | Minimum | Notes |
|-------------|---------|-------|
| Operating System | Linux (x86_64, aarch64), macOS (12+), Windows (x86_64) | Scoop on Windows; Linux-only features noted below |
| Disk Space | 200 MB | ~50 MB binary + ~150 MB signature database |
| RAM | 512 MB | 2 GB+ recommended for large directory scans |
| Rust (source build only) | 1.98 | Edition 2024; not needed for script, Homebrew, Scoop, or Docker |
| Git (source build only) | 2.30+ | For cloning the repository |
| Docker (Docker only) | 20.10+ | Or Podman 3.0+ |

## Method 1: Install Script (Recommended)

On Linux, run with `sudo bash` to install system-wide and enable default system protection (`/etc/prx-sd`). Pass `--no-protection` to install system-wide with default protection turned off. Running without `sudo` (`bash`) installs the scanner only into `~/.local/bin`:

```bash
# Linux system-wide install with default protection enabled (/etc/prx-sd)
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | sudo bash

# Linux system-wide install with default protection disabled
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | sudo bash -s -- --no-protection

# Non-root user install (scanner only, installed to ~/.local/bin)
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

To install a specific version:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash -s -- --version v0.3.0
```

The script supports the following environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `SV_SD_PREFIX` | `/usr/local` or `~/.local` | Installation prefix directory |
| `SV_SD_DATA_DIR` | `~/.sd` | Data directory for signatures and config |
| `SV_SD_VERSION` | `latest` | Specific release version |

The script also supports CLI flags: `--prefix DIR`, `--data-dir DIR`, `--version VER`, `--uninstall`

## Method 2: Homebrew (macOS/Linux)

If you have Homebrew installed, you can install SD from the Sylvode tap:

```bash
brew install sylvode/tap/sd
```

Homebrew handles dependency resolution and places `sd` in your Homebrew prefix. Upgrades are managed with `brew upgrade sd`.

## Method 3: Scoop (Windows)

On Windows, install via Scoop by adding the Sylvode bucket first:

```bash
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd
```

## Method 4: Build from Source

::: warning Do Not Install `sd` from crates.io
The `sd` package on crates.io is an unrelated find-and-replace CLI (`chmln/sd`), not Sylvode SD. Always install Sylvode SD via `install.sh`, Homebrew (`sylvode/tap/sd`), Scoop (`sylvode/scoop-bucket`), or by cloning `github.com/sylvode/sd`.
:::

Clone the repository and build in release mode (requires Rust `1.98+`):

```bash
git clone https://github.com/sylvode/sd.git
cd sd
cargo build --release
```

The binary is located at `target/release/sd`. Copy it to your PATH:

```bash
sudo cp target/release/sd /usr/local/bin/sd
```

::: warning Build Dependencies
On Debian/Ubuntu you may need:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
On macOS, Xcode Command Line Tools are required:
```bash
xcode-select --install
```
:::

### Build Options

| Feature Flag | Default | Description |
|-------------|---------|-------------|
| *(default)* | enabled | Hash matching, YARA-X, heuristics, AI model inspection, `sd tui` terminal UI |
| `ebpf` | disabled | eBPF kernel-level runtime monitoring (`--features ebpf`, Linux only) |

To build with eBPF runtime telemetry support on Linux:

```bash
cargo build --release --features ebpf
```

::: info Optional ML Inference & Terminal UI
- **Interactive UI:** `sd tui` is compiled into the default `sd` binary; there is no separate desktop GUI Cargo feature.
- **ONNX ML Inference:** ONNX inference is an optional library feature (`onnx`) in the `prx-sd-heuristic` crate, not a CLI Cargo feature flag on `sd`.
:::

## Method 5: Docker

Pull the official Docker image:

```bash
docker pull ghcr.io/sylvode/sd:latest
```

Run a scan by mounting a target directory:

```bash
docker run --rm -v /path/to/scan:/scan ghcr.io/sylvode/sd:latest scan /scan --recursive
```

For real-time monitoring, run as a daemon:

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
A `docker-compose.yml` is available in the repository root for production deployments with automatic signature updates.
:::

## Platform Notes

### Linux

SD works on any modern Linux distribution. For real-time monitoring, the `inotify` subsystem is used. You may need to increase the watch limit for large directory trees:

```bash
echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

Rootkit detection and memory scanning require root privileges.

SD includes several Linux-exclusive features that require root privileges:
- **Memory Scanning** (`sd scan-memory`) — Scan running process memory via `/proc/pid/mem`
- **Rootkit Detection** (`sd check-rootkit`) — Hidden process detection, kernel module verification, LD_PRELOAD checks
- **eBPF Monitoring** — Kernel-level syscall tracing (requires `--features ebpf` build flag)
- **fanotify Blocking** — Pre-execution blocking of malicious binaries (via `sd config set monitor.block_mode true`)

### macOS

SD uses FSEvents for real-time monitoring on macOS. Both Apple Silicon (aarch64) and Intel (x86_64) are supported. The install script automatically detects your architecture.

::: warning macOS Gatekeeper
If macOS blocks the binary, remove the quarantine attribute:
```bash
xattr -d com.apple.quarantine /usr/local/bin/sd
```
:::

### Windows (WSL2)

SD runs inside WSL2 using the Linux binary. Install WSL2 with a Linux distribution first, then follow the Linux installation steps. Native Windows support is planned for a future release.

## Verify Installation

After installation, verify that `sd` is working:

```bash
sd --version
```

Expected output:

```
sd 0.3.0
```

Check the full system status including signature database:

```bash
sd info
```

This displays the installed version, signature counts, YARA rule counts, and database paths.

## Uninstalling

### Via Install Script

```bash
# Via install script (interactive - asks about data directory)
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash -s -- --uninstall
```

### Via Homebrew

```bash
brew uninstall sd
```

### Via Scoop

```bash
scoop uninstall sd
```

### Source / Manual Install

```bash
# Remove the binary
sudo rm -f /usr/local/bin/sd
rm -f ~/.local/bin/sd

# Remove signature database and configuration
rm -rf ~/.prx-sd ~/.sd
```

### Docker

```bash
docker stop sd && docker rm sd
docker rmi ghcr.io/sylvode/sd:latest
```

## Next Steps

- [Quick Start](#quickstart) -- Get scanning in 5 minutes
- [File & Directory Scanning](/en/sd/scanning/#file-scan) -- Full `sd scan` command reference
- [Detection Engine Overview](/en/sd/detection/) -- Understand the multi-layer pipeline

---

## Quick Start {#quickstart}

This guide takes you from zero to your first malware scan in under 5 minutes. By the end, you will have SD installed, signatures updated, and real-time monitoring running.

::: tip Prerequisites
You need a Linux or macOS system with `curl` installed. See the [Installation Guide](/en/sd/getting-started/installation) for other methods and platform details.
:::

### Step 1: Install SD

Download and install the latest release with the install script:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

Verify the installation:

```bash
sd --version
```

You should see output like:

```
sd 0.3.0
```

### Step 2: Update the Signature Database

SD ships with a built-in blocklist, but you need to download the latest threat intelligence for full protection. The `update` command fetches hash signatures and YARA rules from all configured sources:

```bash
sd update
```

Expected output:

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

::: tip Full Update
To include the complete VirusShare database (20M+ MD5 hashes), run:
```bash
sd update --full
```
This takes longer but provides maximum hash coverage.
:::

### Step 3: Scan a File or Directory

Scan a single suspicious file:

```bash
sd scan /path/to/suspicious_file
```

Scan an entire directory recursively:

```bash
sd scan /home --recursive
```

Example output for a clean directory:

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 0
Status:  CLEAN

Duration: 2.3s
```

Example output when threats are found:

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

### Step 4: Review Results and Take Action

For a detailed JSON report suitable for automation or log ingestion:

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

To automatically quarantine detected threats during a scan:

```bash
sd scan /home --recursive --auto-quarantine
```

Quarantined files are moved to a secure, encrypted directory. You can list and restore them:

```bash
# List quarantined files
sd quarantine list

# Restore a file by its quarantine ID
sd quarantine restore QR-20260321-001
```

::: warning Quarantine
Quarantined files are encrypted and cannot be accidentally executed. Use `sd quarantine restore` only if you are certain the file is a false positive.
:::

### Step 5: Enable Real-Time Monitoring

Start the real-time monitor to watch directories for new or modified files:

```bash
sd monitor /home /tmp /var/www
```

The monitor runs in the foreground and scans files as they are created or changed:

```
[INFO] Monitoring 3 directories...
[INFO] Press Ctrl+C to stop.
[2026-03-21 10:05:32] SCAN /home/user/downloads/update.bin → CLEAN
[2026-03-21 10:07:15] SCAN /tmp/payload.sh → [MALICIOUS] YARA: linux_backdoor_reverse_shell
```

To run the monitor as a background service:

```bash
# Install and start the systemd service
sd service install
sd service start

# Check service status
sd service status
```

### What You Have Now

After completing these steps, your system has:

| Component | Status |
|-----------|--------|
| `sd` binary | Installed in PATH |
| Hash database | 28,000+ SHA-256/MD5 hashes in LMDB |
| YARA rules | 38,800+ rules from 8 sources |
| Real-time monitor | Watching specified directories |

### Next Steps

- [File & Directory Scanning](/en/sd/scanning/#file-scan) -- Explore all `sd scan` options including threads, exclusions, and size limits
- [Memory Scanning](/en/sd/scanning/#memory-scan) -- Scan running process memory for in-memory threats
- [Rootkit Detection](/en/sd/scanning/#rootkit) -- Check for kernel and userspace rootkits
- [Detection Engine](/en/sd/detection/) -- Understand how the multi-layer pipeline works
- [YARA Rules](/en/sd/detection/#yara-rules) -- Learn about rule sources and custom rules
