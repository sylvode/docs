---
title: SD Overview
description: SD is an open-source antivirus engine written in Rust. Multi-layer detection pipeline with hash matching, 38,800+ YARA rules, heuristic analysis, real-time protection, and cross-platform support.
---
# SD

**SD** is a high-performance, open-source antivirus engine written in Rust. It combines hash-based signature matching, 38,800+ YARA rules, file-type-aware heuristic analysis, and optional ML inference into a single multi-layer detection pipeline. SD ships as a command-line tool (`sd`), a system daemon for real-time protection, and a Tauri + Vue 3 desktop GUI.

SD is designed for security engineers, system administrators, and incident responders who need a fast, transparent, and extensible malware detection engine -- one that can scan millions of files, monitor directories in real time, detect rootkits, and integrate with external threat intelligence feeds -- all without relying on opaque commercial black boxes.

## Why SD?

Traditional antivirus products are closed-source, resource-heavy, and difficult to customize. SD takes a different approach:

- **Open and auditable.** Every detection rule, heuristic check, and scoring threshold is visible in source code. No hidden telemetry, no cloud dependency required.
- **Multi-layer defense.** Five independent detection layers ensure that if one method misses a threat, the next catches it.
- **Rust-first performance.** Zero-copy I/O, LMDB O(1) hash lookups, and parallel scanning deliver throughput that rivals commercial engines on commodity hardware.
- **Extensible by design.** WASM plugins, custom YARA rules, and a modular architecture make SD easy to adapt to specialized environments.

## Key Features

<div class="vp-features">

- **Multi-Layer Detection Pipeline** -- Hash matching, YARA-X rules, heuristic analysis, optional ML inference, and optional VirusTotal integration work in sequence to maximize detection rates.

- **Real-Time Protection** -- The `sd monitor` daemon watches directories using inotify (Linux) / FSEvents (macOS) and scans new or modified files instantly.

- **Ransomware Defense** -- Dedicated YARA rules and heuristics detect ransomware families including WannaCry, LockBit, Conti, REvil, BlackCat, and more.

- **38,800+ YARA Rules** -- Aggregated from 8 community and commercial-grade sources: Yara-Rules, Neo23x0 signature-base, ReversingLabs, ESET IOC, InQuest, and 64 built-in rules.

- **LMDB Hash Database** -- SHA-256 and MD5 hashes from abuse.ch MalwareBazaar, URLhaus, Feodo Tracker, ThreatFox, VirusShare (20M+), and a built-in blocklist are stored in LMDB for O(1) lookups.

- **Cross-Platform** -- Linux (x86_64, aarch64), macOS (Apple Silicon, Intel), and Windows (WSL2). Native file-type detection for PE, ELF, Mach-O, PDF, Office, and archive formats.

- **Linux-Exclusive Security** -- Process memory scanning, kernel rootkit detection, eBPF syscall tracing, and fanotify pre-execution blocking provide deep system-level protection on Linux.

- **WASM Plugin System** -- Extend detection logic, add custom scanners, or integrate proprietary threat feeds through WebAssembly plugins.

</div>

## Architecture

```mermaid
graph TB
    INPUT["File Input"]

    subgraph Identification["File Identification"]
        MAGIC["Magic Number Detection<br/>PE | ELF | Mach-O | PDF | ZIP | Office"]
    end

    subgraph Pipeline["Detection Pipeline"]
        HASH["Layer 1: Hash Matching<br/>LMDB O(1) · SHA-256 + MD5"]
        YARA["Layer 2: YARA-X Scan<br/>38,800+ Rules"]
        HEUR["Layer 3: Heuristic Analysis<br/>Entropy · API · Packing · Timestamps"]
        ML["Layer 4: ML Inference<br/>ONNX Runtime (optional)"]
        VT["Layer 5: VirusTotal<br/>API Lookup (optional)"]
    end

    AGG["Result Aggregation<br/>Clean | Suspicious | Malicious"]

    INPUT --> MAGIC
    MAGIC --> HASH
    HASH -->|miss| YARA
    HASH -->|hit| AGG
    YARA -->|miss| HEUR
    YARA -->|hit| AGG
    HEUR -->|miss| ML
    HEUR -->|hit| AGG
    ML -->|miss| VT
    ML -->|hit| AGG
    VT --> AGG
```

## Quick Install

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

```bash
# macOS / Linux (Homebrew)
brew install sylvode/tap/sd

# Windows (Scoop)
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd
```

Or install via Cargo:

```bash
cargo install sd
```

Then update the signature database:

```bash
sd update
```

See the [Installation Guide](/en/sd/getting-started/installation) for all methods including Docker and building from source.

## Documentation Sections

| Section | Description |
|---------|-------------|
| [Installation](/en/sd/getting-started/installation) | Install SD on Linux, macOS, or Windows WSL2 |
| [Quick Start](/en/sd/getting-started/installation#quickstart) | Get SD scanning in 5 minutes |
| [File & Directory Scanning](/en/sd/scanning/#file-scan) | Full reference for the `sd scan` command |
| [Memory Scanning](/en/sd/scanning/#memory-scan) | Scan running process memory for threats |
| [Rootkit Detection](/en/sd/scanning/#rootkit) | Detect kernel and userspace rootkits |
| [USB Scanning](/en/sd/scanning/#usb-scan) | Scan removable media automatically |
| [Detection Engine](/en/sd/detection/) | How the multi-layer pipeline works |
| [Hash Matching](/en/sd/detection/#hash-matching) | LMDB hash database and data sources |
| [YARA Rules](/en/sd/detection/#yara-rules) | 38,800+ rules from 8 sources |
| [Heuristic Analysis](/en/sd/detection/#heuristics) | File-type-aware behavioral analysis |
| [Supported File Types](/en/sd/detection/#file-types) | File format matrix and magic detection |
| [Real-Time Monitoring](/en/sd/realtime/#monitor) | Watch directories for changes |
| [Daemon Mode](/en/sd/realtime/#daemon) | Run as background service |
| [Quarantine](/en/sd/quarantine/) | Encrypted quarantine vault |
| [Configuration](/en/sd/configuration/) | Engine settings reference |
| [Alerting](/en/sd/alerts/#webhook) | Webhook and email alerts |

## Project Info

- **License:** MIT OR Apache-2.0
- **Language:** Rust (2024 edition)
- **Repository:** [github.com/sylvode/sd](https://github.com/sylvode/sd)
- **Minimum Rust:** 1.85.0
- **GUI:** Tauri 2 + Vue 3
