---
title: CLI Command Reference
description: Complete reference for all 27 sd CLI subcommands, organized by category, with global options and quick usage examples.
---
# CLI Command Reference

The `sd` command-line interface provides 27 subcommands organized into 10 categories. This page serves as a quick-reference index. Each command links to its detailed documentation page where available.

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
| `sd scan-memory` | Scan running process memory (Linux only, requires root) |
| `sd scan-usb [DEVICE]` | Scan USB/removable devices |
| `sd check-rootkit` | Check for rootkit indicators (Linux only) |

```bash
# Scan a directory recursively with auto-quarantine
sd scan /home --auto-quarantine

# Scan with JSON output for automation
sd scan /tmp --json

# Scan with 4 threads and HTML report
sd scan /var --threads 4 --report /tmp/report.html

# Exclude patterns
sd scan /home --exclude "*.log" --exclude "/home/user/.cache"

# Scan and auto-remediate (kill process, quarantine, clean persistence)
sd scan /tmp --remediate

# Scan process memory
sudo sd scan-memory
sudo sd scan-memory --pid 1234

# Scan USB devices
sd scan-usb
sd scan-usb /dev/sdb1 --auto-quarantine

# Check for rootkits
sudo sd check-rootkit
sudo sd check-rootkit --json
```

## Real-Time Monitoring

Commands for continuous file system monitoring and background daemon operation.

| Command | Description |
|---------|-------------|
| `sd monitor <PATHS...>` | Start real-time file system monitoring |
| `sd daemon [PATHS...]` | Run as a background daemon with monitoring and auto-updates |

```bash
# Monitor /home and /tmp for changes
sd monitor /home /tmp

# Monitor with block mode (fanotify, requires root)
sudo sd monitor /home --block

# Run as daemon with default paths (/home, /tmp)
sd daemon

# Daemon with custom update interval (every 2 hours)
sd daemon /home /tmp /var --update-hours 2
```

## Quarantine Management

Commands for managing the AES-256-GCM encrypted quarantine vault.

| Command | Description |
|---------|-------------|
| `sd quarantine list` | List all quarantined files |
| `sd quarantine restore <ID>` | Restore a quarantined file to its original location |
| `sd quarantine delete <ID>` | Permanently delete a quarantined file |
| `sd quarantine delete-all` | Permanently delete all quarantined files |
| `sd quarantine stats` | Show quarantine vault statistics |

```bash
# List quarantined files
sd quarantine list

# Restore a file (use first 8 chars of ID)
sd quarantine restore a1b2c3d4

# Restore to an alternate path
sd quarantine restore a1b2c3d4 --to /tmp/recovered/

# Delete a specific entry
sd quarantine delete a1b2c3d4

# Delete all entries (with confirmation prompt)
sd quarantine delete-all

# Delete all without confirmation
sd quarantine delete-all --yes

# View quarantine statistics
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

## Desktop Application (GUI) {#gui}

SD includes a cross-platform desktop application built with **Tauri 2** (Rust backend) and **Vue 3** (TypeScript frontend). The GUI provides a visual interface to all core engine features without requiring the command line.

### Architecture

```
+----------------------------------------------+
|              SD Desktop App               |
|                                               |
|   Vue 3 Frontend          Tauri 2 Backend     |
|   (Vite + TypeScript)     (Rust + IPC)        |
|                                               |
|   +------------------+   +-----------------+  |
|   | Dashboard        |<->| scan_path()     |  |
|   | File Scanner     |   | scan_directory()|  |
|   | Quarantine Mgmt  |   | get_config()    |  |
|   | Config Editor    |   | save_config()   |  |
|   | Signature Update |   | update_sigs()   |  |
|   | Alert History    |   | get_alerts()    |  |
|   | Adblock Panel    |   | adblock_*()     |  |
|   | Monitor Control  |   | start/stop()    |  |
|   +------------------+   +-----------------+  |
|                                               |
|   System Tray Icon (32x32)                    |
+----------------------------------------------+
```

The Tauri backend exposes 18 IPC commands that the Vue frontend calls to interact with the scan engine, quarantine vault, signature database, and adblock filter engine. All heavy lifting (scanning, YARA matching, hash lookups) runs in Rust; the frontend only handles rendering.

### Features

#### Real-Time Dashboard

The dashboard displays at-a-glance security status:

- **Total scans** performed
- **Threats found** count
- **Files quarantined** count
- **Last scan time**
- **Monitoring status** (active/inactive)
- **Scan history chart** (last 7 days)
- **Recent threats** list with paths, threat names, and severity levels

<!-- Screenshot placeholder: dashboard.png -->

#### Drag-and-Drop Scanning

Drop files or folders onto the application window to immediately start a scan. Results appear in a sortable table with columns for path, threat level, detection type, threat name, and scan time.

<!-- Screenshot placeholder: scan-results.png -->

#### Quarantine Management

View, restore, and delete quarantined files through a visual interface:

- Sortable table with ID, original path, threat name, date, and file size
- One-click restore to original location
- One-click permanent deletion
- Vault statistics (total files, total size, oldest/newest entry)

#### Configuration Editor

Edit all engine settings through a form-based interface. Changes are written to `~/.sd/config.json` and take effect on the next scan.

#### Signature Updates

Trigger signature database updates from the GUI. The backend downloads the latest manifest, verifies SHA-256 integrity, and installs the update. The engine is automatically reinitialized with the new signatures.

#### Adblock Panel

Manage ad and malicious domain blocking:

- Enable/disable adblock protection
- Sync filter lists
- Check individual domains
- View block log (last 50 entries)
- View list configuration and statistics

#### System Tray

SD sits in the system tray with a persistent icon, providing quick access to:

- Open the main window
- Start/stop real-time monitoring
- Check daemon status
- Trigger a quick scan
- Quit the application

::: tip
The system tray icon is configured at 32x32 pixels. On high-DPI displays, Tauri automatically uses the `128x128@2x.png` variant.
:::

### Building from Source

#### Prerequisites

- **Rust** 1.85.0 or later
- **Node.js** 18+ with npm
- **System dependencies** (Linux):

```bash
# Debian/Ubuntu
sudo apt install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf

# Fedora
sudo dnf install -y webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel
```

#### Development Mode

Run the frontend dev server and Tauri backend together with hot reload:

```bash
cd gui
npm install
npm run tauri dev
```

This starts:
- Vite dev server at `http://localhost:1420`
- Tauri backend that loads the dev URL

#### Production Build

Build the distributable application bundle:

```bash
cd gui
npm install
npm run tauri build
```

The build output varies by platform:

| Platform | Output |
|----------|--------|
| Linux | `.deb`, `.AppImage`, `.rpm` in `src-tauri/target/release/bundle/` |
| macOS | `.dmg`, `.app` in `src-tauri/target/release/bundle/` |
| Windows | `.msi`, `.exe` in `src-tauri\target\release\bundle\` |

### Application Configuration

The Tauri app is configured via `gui/src-tauri/tauri.conf.json`:

```json
{
  "productName": "SD",
  "version": "0.1.0",
  "identifier": "com.prxsd.app",
  "app": {
    "windows": [
      {
        "title": "SD Antivirus",
        "width": 1200,
        "height": 800,
        "minWidth": 900,
        "minHeight": 600,
        "center": true,
        "resizable": true
      }
    ],
    "trayIcon": {
      "id": "main-tray",
      "iconPath": "icons/32x32.png",
      "tooltip": "SD Antivirus"
    }
  }
}
```

### IPC Commands

The backend exposes these Tauri commands to the frontend:

| Command | Description |
|---------|-------------|
| `scan_path` | Scan a file or directory, return results |
| `scan_directory` | Scan a directory recursively |
| `start_monitor` | Validate and start real-time monitoring |
| `stop_monitor` | Stop the monitoring daemon |
| `get_quarantine_list` | List all quarantined entries |
| `restore_quarantine` | Restore a quarantined file by ID |
| `delete_quarantine` | Delete a quarantine entry by ID |
| `get_config` | Read current scan configuration |
| `save_config` | Write scan configuration to disk |
| `get_engine_info` | Get engine version, signature count, YARA rules |
| `update_signatures` | Download and install latest signatures |
| `get_alert_history` | Read alert history from audit logs |
| `get_dashboard_stats` | Aggregate dashboard statistics |
| `get_adblock_stats` | Get adblock status and rule counts |
| `adblock_enable` | Enable hosts-file ad blocking |
| `adblock_disable` | Disable hosts-file ad blocking |
| `adblock_sync` | Re-download filter lists |
| `adblock_check` | Check if a domain is blocked |
| `get_adblock_log` | Read recent block log entries |

### Data Directory

The GUI uses the same `~/.sd/` data directory as the CLI. Configuration changes made in the GUI are visible to `sd` commands and vice versa.

::: warning
The GUI and CLI share the same scan engine state. If the daemon is running via `sd daemon`, the GUI's "Start Monitor" button validates readiness but the actual monitoring is handled by the daemon process. Avoid running the GUI scanner and daemon scanner simultaneously on the same files.
:::

### Tech Stack

| Component | Technology |
|-----------|-----------|
| Backend | Tauri 2, Rust |
| Frontend | Vue 3, TypeScript, Vite 6 |
| IPC | Tauri command protocol |
| Tray | Tauri tray plugin |
| Bundler | Tauri bundler (deb/AppImage/dmg/msi) |
| API bindings | `@tauri-apps/api` v2 |

### Next Steps

- Install SD following the [Installation Guide](/en/sd/getting-started/installation)
- Learn about the [CLI](/en/sd/cli/) for scripting and automation
- Configure the engine via the [Configuration Reference](/en/sd/configuration/#reference)
- Extend detection with [WASM Plugins](#plugins)
