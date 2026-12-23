---
title: CLI Command Reference
description: Complete reference for all sd v0.3.0 CLI subcommands, including scanning, AI model inspection, default protection trust index, real-time monitoring, eBPF runtime, quarantine migration, and terminal UI.
---
# CLI Command Reference

The `sd` command-line interface (`v0.3.0`) provides commands for file and system scanning, static AI model inspection, real-time monitoring, default protection trust management, quarantine operations, and an interactive terminal UI (`sd tui`).

## Global Options

These flags can be passed to any subcommand:

| Flag | Default | Description |
|------|---------|-------------|
| `--log-level <LEVEL>` | `warn` | Logging verbosity: `trace`, `debug`, `info`, `warn`, `error` |
| `--data-dir <PATH>` | `~/.sd` | Base data directory for signatures, quarantine, config, and plugins |
| `--help` | -- | Show help for any command or subcommand |
| `--version` | -- | Show the engine version |

```bash
# Enable debug logging
sd --log-level debug scan /tmp

# Use a custom data directory
sd --data-dir /opt/sd scan /home
```

## Scanning

Commands for on-demand file and system scanning.

| Command | Description |
|---------|-------------|
| `sd scan <PATH>` | Scan a file or directory for threats |
| `sd model scan <PATH>` | Statically inspect an AI model file or repository (GGUF, SafeTensors, ONNX, PyTorch, Keras/TF) without executing model code; emits `sd.model-report/1` with `--json` |
| `sd scan-memory` | Scan running process memory (Linux only, requires root) |
| `sd scan-usb [DEVICE]` | Scan USB/removable devices |
| `sd check-rootkit` | Check for rootkit indicators (Linux only) |

### Key `sd scan` Flags

| Flag | Description |
|------|-------------|
| `-r, --recursive` / `--no-recursive` | Control directory recursion (recursive by default for directories; `--no-recursive` scans top-level files only) |
| `--json` / `--json-object` | Emit JSON results (`--json-object` returns a single object with results and a summary including skipped file counts) |
| `--strict-exit` | Exit `1` on threat found, `3` on incomplete scan, `2` on error (default exits `0` unless the command fails) |
| `--no-default-exclusions` | Include SD's own data directories (rule files, audit log, update staging, Apple rule stores) in this run |
| `--auto-quarantine` / `--remediate` | Automatically quarantine detected threats or remediate (kill process, quarantine, report persistence) |
| `-t, --threads <N>` / `-e, --exclude <GLOB>` / `--report <PATH>` | Parallel threads, glob exclusions, HTML report output |

```bash
# Scan a directory recursively with auto-quarantine
sd scan /home --auto-quarantine

# Scan top-level files only without recursing
sd scan /downloads --no-recursive

# CI-friendly single JSON object with strict exit codes (1=threat, 3=incomplete, 2=error)
sd scan /srv/app --json-object --strict-exit

# Include SD's own data paths in the scan
sd scan /etc/prx-sd --no-default-exclusions

# Scan with 4 threads and HTML report
sd scan /var --threads 4 --report /tmp/report.html

# Statically inspect an AI model file or repository (emits sd.model-report/1)
sd model scan ./model.gguf --profile standard --json
sd model scan ./hf-model-repo --profile deep --verify-content --json

# Scan process memory (Linux, root)
sudo sd scan-memory --pid 1234

# Scan USB devices
sd scan-usb /dev/sdb1 --auto-quarantine

# Check for rootkits (Linux, root)
sudo sd check-rootkit --json
```

## Real-Time Monitoring & eBPF Runtime

Commands for continuous file system monitoring, background daemon operation, and eBPF runtime diagnostics.

| Command | Description |
|---------|-------------|
| `sd monitor <PATHS...> [--backend auto\|notify\|ebpf\|fanotify] [--ebpf-policy <FILE>] [--block] [--daemon]` | Start real-time file system monitoring with selectable backend |
| `sd daemon [PATHS...] [--update-hours N] [--ebpf] [--ebpf-fail-open] [--ebpf-policy <FILE>]` | Run as a background daemon with monitoring and auto-updates |
| `sd runtime status` | Show eBPF runtime status, kernel capabilities, and event metrics |

```bash
# Monitor with automatic backend selection (fanotify -> ebpf -> notify)
sd monitor /home /tmp --backend auto

# Explicit notify or fanotify backend
sd monitor /home --backend notify
sudo sd monitor /home --backend fanotify --block

# eBPF monitoring with runtime response policy (Linux, built with --features ebpf)
sudo sd monitor /home /tmp --backend ebpf --ebpf-policy /etc/prx-sd/ebpf-policy.toml

# Inspect eBPF runtime capabilities and metrics
sd runtime status

# Run as daemon with default paths (/home, /tmp) and eBPF enabled
sudo sd daemon /home /tmp --update-hours 4 --ebpf --ebpf-policy /etc/prx-sd/ebpf-policy.toml
```

## Default Protection (`trust`, `recover`, `agent`, `shell-hook`)

Commands for Linux default system protection (`/etc/prx-sd`), trust index management, file recovery, desktop notices, and shell download-to-exec warnings.

| Command | Description |
|---------|-------------|
| `sd trust baseline [--json]` | Run the one-time first-run baseline: index installed packages and learn clean programs |
| `sd trust explain <PATH> [--json]` | Show a program's trust class, reason, origin, and object sets |
| `sd trust list [--class <CLASS>] [--limit N] [--json]` | List entries in the trust index |
| `sd trust allow [<PATH> \| --package <PKG>] [--reason <TEXT>] [--fingerprint <HEX>] [--user <UID> \| --all-users] [--send]` | Grant trust to a verified program or installed package (root) |
| `sd trust revoke <PATH>` | Remove trust grants and remembered answers for a program |
| `sd recover --list` / `sd recover --tree <ID> [--dry-run] [--json]` | List or restore files modified, deleted, or created by a process tree under default protection (Linux, root) |
| `sd agent [--list]` | Display default protection notices as desktop notifications (or print recent notices with `--list`) |
| `sd shell-hook bash\|zsh` | Print shell hook snippet to warn before running downloaded code (`curl ... \| sh`) |
| `sd shell-hook check -- <CMD...>` | Check a command line and warn if it executes downloaded code (never blocks; exits `0`) |

```bash
# Run trust baseline and inspect a binary
sudo sd trust baseline --json
sd trust explain /usr/bin/curl --json
sd trust list --class package-verified

# Grant or revoke trust
sudo sd trust allow /opt/mytool/bin/mytool --reason "verified internal build"
sudo sd trust revoke /opt/mytool/bin/mytool

# List and preview recovery for a process tree
sudo sd recover --list
sudo sd recover --tree 42 --dry-run

# Print recent desktop protection notices
sd agent --list

# Enable shell-hook warnings in bash or zsh
eval "$(sd shell-hook bash)"
eval "$(sd shell-hook zsh)"
```

## Quarantine Management

Commands for managing the encrypted quarantine vault (AES-128-GCM in authenticated 1 MiB segments with HKDF-SHA256; older AES-256-GCM entries are readable and can be migrated).

| Command | Description |
|---------|-------------|
| `sd quarantine list` | List all quarantined files |
| `sd quarantine restore <ID> [--to <PATH>] [--overwrite] [--yes]` | Restore a quarantined file to its original or alternate location |
| `sd quarantine delete <ID>` | Permanently delete a quarantined file |
| `sd quarantine delete-all [--yes]` | Permanently delete all quarantined files |
| `sd quarantine stats` | Show quarantine vault statistics |
| `sd quarantine migrate` | Reseal entries written by earlier versions into the current segmented AES-128-GCM vault format (resumable) |

```bash
# List quarantined files
sd quarantine list

# Restore a file (use first 8 chars of ID)
sd quarantine restore a1b2c3d4

# Restore to an alternate path
sd quarantine restore a1b2c3d4 --to /tmp/recovered/

# Migrate legacy AES-256-GCM vault entries to the segmented AES-128-GCM format
sd quarantine migrate

# Delete a specific entry or view stats
sd quarantine delete a1b2c3d4
sd quarantine stats
```

## Signature Management

Commands for updating and importing threat signatures.

| Command | Description |
|---------|-------------|
| `sd update` | Check for and apply signature database updates |
| `sd import <FILE>` | Import hash signatures from a blocklist file |
| `sd import-clamav <FILES...>` | Import ClamAV signature files (.cvd, .hdb, .hsb) |
| `sd info` | Display engine version, signature status, and system info |

```bash
# Update signatures
sd update

# Check for updates without downloading
sd update --check-only

# Force re-download
sd update --force

# Import custom hash file
sd import /path/to/hashes.txt

# Import ClamAV signatures
sd import-clamav main.cvd daily.cvd

# Show engine info
sd info
```

## Configuration

Commands for managing engine configuration and remediation policy.

| Command | Description |
|---------|-------------|
| `sd config show` | Display current configuration |
| `sd config set <KEY> <VALUE>` | Set a configuration value |
| `sd config reset` | Reset configuration to defaults |
| `sd policy show` | Display remediation policy |
| `sd policy set <KEY> <VALUE>` | Set a remediation policy value |
| `sd policy reset` | Reset remediation policy to defaults |

```bash
# Show config
sd config show

# Set scan threads
sd config set scan.threads 8

# Reset to defaults
sd config reset

# Show remediation policy
sd policy show
```

See [Configuration Overview](/en/sd/configuration/) and [Configuration Reference](/en/sd/configuration/#reference) for details.

## Scheduled Scans

Commands for managing recurring scheduled scans via systemd timers or cron.

| Command | Description |
|---------|-------------|
| `sd schedule add <PATH>` | Register a recurring scheduled scan |
| `sd schedule remove` | Remove the scheduled scan |
| `sd schedule status` | Show current schedule status |

```bash
# Schedule a weekly scan of /home
sd schedule add /home --frequency weekly

# Schedule a daily scan
sd schedule add /var --frequency daily

# Available frequencies: hourly, 4h, 12h, daily, weekly
sd schedule add /tmp --frequency 4h

# Remove the schedule
sd schedule remove

# Check schedule status
sd schedule status
```

## Alerts & Webhooks

Commands for configuring alert notifications via webhooks and email.

| Command | Description |
|---------|-------------|
| `sd webhook list` | List configured webhook endpoints |
| `sd webhook add <NAME> <URL>` | Add a webhook endpoint |
| `sd webhook remove <NAME>` | Remove a webhook endpoint |
| `sd webhook test` | Send a test alert to all webhooks |
| `sd email-alert configure` | Configure SMTP email alerts |
| `sd email-alert test` | Send a test alert email |
| `sd email-alert send <NAME> <LEVEL> <PATH>` | Send a custom alert email |

```bash
# Add a Slack webhook
sd webhook add my-slack https://hooks.slack.com/services/... --format slack

# Add a Discord webhook
sd webhook add my-discord https://discord.com/api/webhooks/... --format discord

# Add a generic webhook
sd webhook add my-webhook https://example.com/webhook

# List all webhooks
sd webhook list

# Test all webhooks
sd webhook test

# Configure email alerts
sd email-alert configure

# Test email alerts
sd email-alert test
```

## Network Protection

Commands for DNS-level ad and malicious domain blocking.

| Command | Description |
|---------|-------------|
| `sd adblock enable` | Enable adblock protection via hosts file |
| `sd adblock disable` | Disable adblock protection |
| `sd adblock sync` | Re-download all filter lists |
| `sd adblock stats` | Show adblock engine statistics |
| `sd adblock check <URL>` | Check if a URL/domain is blocked |
| `sd adblock log` | Show recent blocked entries |
| `sd adblock add <NAME> <URL>` | Add a custom filter list |
| `sd adblock remove <NAME>` | Remove a filter list |
| `sd dns-proxy` | Start local DNS proxy with filtering |

```bash
# Enable adblock
sudo sd adblock enable

# Start DNS proxy
sudo sd dns-proxy --listen 127.0.0.1:53 --upstream 1.1.1.1:53
```

See [Adblock](/en/sd/network/#adblock) and [DNS Proxy](/en/sd/network/#dns-proxy) for details.

## Reporting

| Command | Description |
|---------|-------------|
| `sd report <OUTPUT>` | Generate an HTML report from JSON scan results |

```bash
# Scan with JSON output, then generate HTML report
sd scan /home --json > results.json
sd report report.html --input results.json

# Or use the --report flag directly
sd scan /home --report /tmp/scan-report.html
```

## System

Commands for engine maintenance, integration, and self-update.

| Command | Description |
|---------|-------------|
| `sd status` | Show daemon status (running/stopped, PID, threats blocked) |
| `sd install-integration` | Install file manager right-click scan integration |
| `sd self-update` | Check for and apply engine binary updates |

```bash
# Check daemon status
sd status

# Install desktop integration
sd install-integration

# Check for engine updates
sd self-update --check-only

# Apply engine update
sd self-update
```

## Community

Commands for community threat intelligence sharing.

| Command | Description |
|---------|-------------|
| `sd community status` | Show community sharing configuration |
| `sd community enroll` | Enroll this machine with the community API |
| `sd community disable` | Disable community sharing |

```bash
# Check enrollment status
sd community status

# Enroll in community sharing
sd community enroll

# Disable sharing (preserves credentials)
sd community disable
```

## Next Steps

- Start with the [Quick Start Guide](/en/sd/getting-started/installation#quickstart) to get scanning in 5 minutes
- Explore [Configuration](/en/sd/configuration/) to customize engine behavior
- Set up [Real-Time Monitoring](../realtime/) for continuous protection
- Learn about the [Detection Engine](/en/sd/detection/) pipeline

---

## WASM Plugin Development {#plugins}

SD includes a plugin system powered by [Wasmtime](https://wasmtime.dev/) that lets you extend the detection engine with custom scanners written in any language that compiles to WebAssembly (Rust, Go, C, AssemblyScript, etc.). Plugins run in a sandboxed WASM environment with configurable resource limits.

### Architecture

```
~/.sd/plugins/
  my-scanner/
    plugin.json          # Plugin manifest
    my_scanner.wasm      # Compiled WASM module
  another-plugin/
    plugin.json
    another_plugin.wasm
```

When the scan engine starts, the `PluginRegistry` walks the plugins directory, loads every subdirectory containing a `plugin.json`, compiles the WASM module, and calls the plugin's `on_load` export. During a scan, each plugin whose `file_types` and `platforms` match the current file is invoked in sequence.

#### Execution Flow

1. **Discovery** -- `PluginRegistry` finds `plugin.json` files in `~/.sd/plugins/`
2. **Compilation** -- Wasmtime compiles the `.wasm` module with fuel metering and memory limits
3. **Initialization** -- `on_load()` is called; `plugin_name()` and `plugin_version()` are read
4. **Scanning** -- For each file, `scan(ptr, len) -> score` is called with the file data
5. **Reporting** -- Plugins call `report_finding()` to register threats, or return a non-zero score

### Plugin Manifest (`plugin.json`)

Every plugin directory must contain a `plugin.json` that describes the plugin and its sandbox constraints:

```json
{
  "name": "Example Scanner",
  "version": "0.1.0",
  "author": "sd",
  "description": "Example plugin that detects MALICIOUS_MARKER string",
  "wasm_file": "example_plugin.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
```

#### Manifest Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | `string` | Yes | Human-readable plugin name |
| `version` | `string` | Yes | Semantic version of the plugin |
| `author` | `string` | Yes | Plugin author or organization |
| `description` | `string` | Yes | Brief description of what the plugin detects |
| `wasm_file` | `string` | Yes | Filename of the compiled WASM module (relative to plugin directory) |
| `platforms` | `string[]` | Yes | Target platforms: `"linux"`, `"macos"`, `"windows"`, or `"all"` |
| `file_types` | `string[]` | Yes | File types to inspect: `"pe"`, `"elf"`, `"macho"`, `"pdf"`, or `"all"` |
| `min_engine_version` | `string` | Yes | Minimum SD engine version required |
| `permissions.network` | `boolean` | No | Whether the plugin may access the network (default: `false`) |
| `permissions.filesystem` | `boolean` | No | Whether the plugin may access the host filesystem via WASI (default: `false`) |
| `permissions.max_memory_mb` | `integer` | No | Maximum linear memory in MiB (default: `64`) |
| `permissions.max_exec_ms` | `integer` | No | Maximum wall-clock execution time in ms (default: `5000`) |

### Required WASM Exports

Your WASM module must export the following functions:

#### `scan(ptr: i32, len: i32) -> i32`

The main scan entry point. Receives a pointer and length to the file data in guest memory. Returns a threat score from 0 to 100:

- `0` = clean
- `1-29` = informational
- `30-59` = suspicious
- `60-100` = malicious

#### `memory`

The module must export its linear memory as `memory` so the host can write file data and read results.

### Optional WASM Exports

| Export | Signature | Description |
|--------|-----------|-------------|
| `on_load() -> i32` | `() -> i32` | Called once after compilation. Return `0` for success. |
| `plugin_name(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | Write the plugin name into the buffer. Return actual length. |
| `plugin_version(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | Write the plugin version into the buffer. Return actual length. |
| `alloc(size: i32) -> i32` | `(i32) -> i32` | Allocate `size` bytes of guest memory. Return the pointer. |

### Host Functions Available to Plugins

The host provides these functions in the `"env"` namespace:

#### `report_finding(name_ptr, name_len, score, detail_ptr, detail_len)`

Report a threat finding. Can be called multiple times during a single scan.

- `name_ptr` / `name_len` -- pointer and length of the threat name string (e.g. `"Trojan.Marker"`)
- `score` -- threat score (0-100, clamped)
- `detail_ptr` / `detail_len` -- pointer and length of a detail string

#### `log_message(level, msg_ptr, msg_len)`

Write a log message to the engine's tracing system.

- `level` -- `0`=trace, `1`=debug, `2`=info, `3`=warn, `4`=error
- `msg_ptr` / `msg_len` -- pointer and length of the message string

#### `get_file_path(buf_ptr, buf_len) -> actual_len`

Read the path of the file being scanned into a guest buffer.

#### `get_file_type(buf_ptr, buf_len) -> actual_len`

Read the detected file type (e.g. `"pe"`, `"elf"`, `"pdf"`) into a guest buffer.

### PluginFinding Structure

When a plugin reports a finding (either via `report_finding()` or by returning a non-zero score), the engine creates a `PluginFinding`:

```rust
pub struct PluginFinding {
    pub plugin_name: String,   // Name of the plugin
    pub threat_name: String,   // e.g. "Trojan.Marker"
    pub score: u32,            // 0-100
    pub detail: String,        // Free-form detail string
}
```

If the plugin returns a non-zero score but does not call `report_finding()`, the engine synthesizes a finding automatically:

```
threat_name: "Plugin.<plugin_name>"
detail: "Plugin '<name>' returned threat score <score>"
```

### Development Workflow

#### 1. Create the Plugin Directory

```bash
mkdir -p ~/.sd/plugins/my-scanner
```

#### 2. Write the Manifest

```bash
cat > ~/.sd/plugins/my-scanner/plugin.json << 'EOF'
{
  "name": "My Custom Scanner",
  "version": "0.1.0",
  "author": "your-name",
  "description": "Detects custom threat patterns",
  "wasm_file": "my_scanner.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
EOF
```

#### 3. Write the Plugin (Rust Example)

Create a new Rust library project:

```bash
cargo new --lib my-scanner
cd my-scanner
```

Add to `Cargo.toml`:

```toml
[lib]
crate-type = ["cdylib"]

[profile.release]
opt-level = "s"
lto = true
```

Write `src/lib.rs`:

```rust
// Host function imports
extern "C" {
    fn report_finding(
        name_ptr: *const u8, name_len: u32,
        score: u32,
        detail_ptr: *const u8, detail_len: u32,
    );
    fn log_message(level: u32, msg_ptr: *const u8, msg_len: u32);
}

#[no_mangle]
pub extern "C" fn on_load() -> i32 {
    let msg = b"My Custom Scanner loaded";
    unsafe { log_message(2, msg.as_ptr(), msg.len() as u32) };
    0 // success
}

#[no_mangle]
pub extern "C" fn scan(ptr: *const u8, len: u32) -> i32 {
    let data = unsafe { core::slice::from_raw_parts(ptr, len as usize) };

    // Example: look for a known malicious marker
    let marker = b"MALICIOUS_MARKER";
    if data.windows(marker.len()).any(|w| w == marker) {
        let name = b"Custom.MaliciousMarker";
        let detail = b"Found MALICIOUS_MARKER string in file data";
        unsafe {
            report_finding(
                name.as_ptr(), name.len() as u32,
                85,
                detail.as_ptr(), detail.len() as u32,
            );
        }
        return 85;
    }

    0 // clean
}
```

#### 4. Compile to WASM

```bash
rustup target add wasm32-wasip1
cargo build --release --target wasm32-wasip1
cp target/wasm32-wasip1/release/my_scanner.wasm ~/.sd/plugins/my-scanner/
```

#### 5. Test the Plugin

```bash
# Create a test file with the marker
echo "MALICIOUS_MARKER" > /tmp/test-marker.txt

# Scan with debug logging to see plugin activity
sd --log-level debug scan /tmp/test-marker.txt
```

::: tip
Use `--log-level debug` to see detailed plugin loading and execution messages, including fuel consumption and memory usage.
:::

### Sandbox Security

Plugins run inside a Wasmtime sandbox with the following constraints:

| Constraint | Enforcement |
|-----------|-------------|
| **Memory limit** | `max_memory_mb` in manifest; Wasmtime enforces linear memory cap |
| **CPU limit** | `max_exec_ms` converted to fuel units; execution is halted when fuel runs out |
| **Network** | Disabled by default; requires `permissions.network: true` |
| **Filesystem** | Disabled by default; requires `permissions.filesystem: true` (WASI preopens) |
| **Platform check** | Plugins with non-matching `platforms` are skipped at load time |
| **File type filter** | Plugins with non-matching `file_types` are skipped per-file |

::: warning
Even with `network: true` or `filesystem: true`, the WASI sandbox restricts access to specific directories and endpoints. These permissions are a declaration of intent, not blanket access grants.
:::

### Hot Reload

Drop a new plugin directory into `~/.sd/plugins/` and the registry will pick it up on next scan. For the daemon, trigger a reload by calling `sd update` or restarting the daemon.

### Next Steps

- Review the [example plugin](https://github.com/sylvode/sd/tree/main/crates/plugins/examples/example-plugin) in the repository
- Learn about the [Detection Engine](/en/sd/detection/) pipeline to understand how plugin findings are aggregated
- See the [CLI Reference](/en/sd/cli/) for all available commands

---

## Terminal User Interface (`sd tui`) {#gui}

SD `v0.3.0` ships a built-in interactive terminal user interface (`sd tui`) compiled directly into the `sd` binary (there is no separate desktop GUI build feature).

### Launch Options

| Flag | Description |
|------|-------------|
| `[PATHS...]` | Pre-populate target paths in the Scan screen |
| `--screen <SCREEN>` | Open directly on a specific screen |
| `--ascii` | Render ASCII borders and markers only |
| `--no-color` | Disable color output (same as `NO_COLOR`) |
| `--read-only` | Disable all state-changing actions |
| `--theme <THEME>` | Color theme: `sublime` (default), `light`, `plain` |
| `--lang <LANG>` | Interface language, e.g. `en` or `zh-CN` |

```bash
# Launch the interactive terminal UI
sd tui

# Preload paths into the Scan view in read-only mode
sd tui /home /tmp --read-only

# Use plain ASCII without color (for minimal terminals or SSH)
sd tui --ascii --no-color --theme plain
```

The TUI uses the same data directory (`~/.prx-sd/`, or `/etc/prx-sd` for root) as the CLI and displays whether a running daemon is actively blocking or operating in detect-only mode.

### Next Steps

- Install SD following the [Installation Guide](/en/sd/getting-started/installation)
- Configure the engine via the [Configuration Reference](/en/sd/configuration/#reference)
- Extend detection with [WASM Plugins](#plugins)
