---
title: Real-time Protection
---

# Real-time Protection

---

## File Monitoring {#monitor}

The `sd monitor` command watches directories for file system activity and scans new or modified files in real time. This is the primary way to catch malware the moment it lands on disk, before it has a chance to execute.

### Usage

```bash
sd monitor [OPTIONS] [PATHS...]
```

If no paths are specified, `sd monitor` watches the current working directory.

### Options

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--recursive` | `-r` | `true` | Watch directories recursively |
| `--block` | `-b` | `false` | Block file execution until scan completes (Linux only) |
| `--daemon` | `-d` | `false` | Run in the background as a daemon process |
| `--pid-file` | | | Write PID to specified file (implies `--daemon`) |
| `--exclude` | `-e` | | Glob patterns to exclude (repeatable) |
| `--log-file` | | | Write log output to file instead of stderr |
| `--auto-quarantine` | `-q` | `false` | Automatically quarantine detected threats |
| `--events` | | all | Comma-separated list of events to watch |
| `--json` | | `false` | Output events as JSON lines |

### Platform Mechanisms

SD uses the most capable file system API available on each platform:

| Platform | API | Capabilities |
|----------|-----|-------------|
| **Linux** | fanotify (kernel 5.1+) | System-wide monitoring, execute permission control, file descriptor passthrough |
| **Linux (fallback)** | inotify | Per-directory watches, no blocking support |
| **macOS** | FSEvents | Low-latency recursive monitoring, historical event replay |
| **Windows** | ReadDirectoryChangesW | Per-directory async monitoring with completion ports |

::: tip
On Linux, `sd monitor` requires `CAP_SYS_ADMIN` capability (or root) to use fanotify. If unavailable, it automatically falls back to inotify with a warning.
:::

### Monitored Events

The following file system events trigger a scan:

| Event | Description | Platforms |
|-------|-------------|-----------|
| `Create` | A new file is created | All |
| `Modify` | File contents are written | All |
| `CloseWrite` | File closed after writing (avoids partial scans) | Linux |
| `Delete` | A file is removed | All |
| `Rename` | A file is renamed or moved | All |
| `Open` | A file is opened for reading | Linux (fanotify) |
| `Execute` | A file is about to be executed | Linux (fanotify) |

Filter which events trigger scans with `--events`:

```bash
# Only scan on new files and modifications
sd monitor --events Create,CloseWrite /home
```

### Blocking Mode

On Linux with fanotify, `--block` enables `FAN_OPEN_EXEC_PERM` mode. In this mode the kernel pauses process execution until SD returns a verdict:

```bash
sudo sd monitor --block /usr/local/bin /tmp
```

::: warning
Blocking mode adds latency to every program launch in the monitored paths. Use it only on high-risk directories like `/tmp` or download folders, not on system-wide paths like `/usr` or `/lib`.
:::

When a threat is detected in blocking mode:

1. The file open/execute is **denied** by the kernel
2. The event is logged with verdict `BLOCKED`
3. If `--auto-quarantine` is set, the file is moved to the quarantine vault

### Daemon Mode

Use `--daemon` to detach the monitor from the terminal:

```bash
sd monitor --daemon --pid-file /var/run/sd-monitor.pid /home /tmp /var/www
```

Stop the daemon by sending `SIGTERM`:

```bash
kill $(cat /var/run/sd-monitor.pid)
```

Or use `sd daemon stop` if running through the daemon manager. See [Daemon](#daemon) for details.

### Examples

```bash
# Watch home and tmp directories
sd monitor /home /tmp

# Watch with automatic quarantine
sd monitor --auto-quarantine /home/downloads

# Block-mode on Linux for a sensitive directory
sudo sd monitor --block --auto-quarantine /tmp

# Exclude build artifacts and node_modules
sd monitor -e "*.o" -e "node_modules/**" /home/dev/projects

# Run as daemon with JSON logging
sd monitor --daemon --json --log-file /var/log/sd-monitor.json /home

# Monitor with specific events only
sd monitor --events Create,Modify,Rename /var/www
```

### JSON Output

When `--json` is enabled, each event produces a single JSON line:

```json
{
  "timestamp": "2026-03-21T10:15:32.456Z",
  "event": "CloseWrite",
  "path": "/tmp/payload.exe",
  "verdict": "malicious",
  "threat": "Win.Trojan.Agent-123456",
  "action": "quarantined",
  "scan_ms": 12
}
```

### Next Steps

- [Daemon](#daemon) -- run monitoring as a managed background service
- [Ransomware Protection](#ransomware) -- specialized ransomware behavior detection
- [Quarantine Management](/en/sd/quarantine/) -- manage quarantined files
- [Threat Response](/en/sd/quarantine/#remediation) -- configure automatic response policies

---

## Daemon Process {#daemon}

The `sd daemon` command starts SD as a long-running background process that combines real-time file monitoring with automatic signature updates. This is the recommended way to run SD on servers and workstations that need continuous protection.

### Usage

```bash
sd daemon [SUBCOMMAND] [OPTIONS]
```

#### Subcommands

| Subcommand | Description |
|------------|-------------|
| `start` | Start the daemon (default if no subcommand given) |
| `stop` | Stop the running daemon |
| `restart` | Stop and restart the daemon |
| `status` | Show daemon status and statistics |

### Options (start)

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--watch` | `-w` | `/home,/tmp` | Comma-separated paths to monitor |
| `--update-hours` | `-u` | `6` | Automatic signature update interval in hours |
| `--no-update` | | `false` | Disable automatic signature updates |
| `--block` | `-b` | `false` | Enable blocking mode (Linux fanotify) |
| `--auto-quarantine` | `-q` | `false` | Quarantine threats automatically |
| `--pid-file` | | `~/.sd/sd.pid` | PID file location |
| `--log-file` | | `~/.sd/daemon.log` | Log file location |
| `--log-level` | `-l` | `info` | Log verbosity: `trace`, `debug`, `info`, `warn`, `error` |
| `--config` | `-c` | `~/.sd/config.toml` | Path to configuration file |

### What the Daemon Manages

When started, `sd daemon` launches two subsystems:

1. **File Monitor** -- watches the configured paths for file system events and scans new or modified files. Equivalent to running `sd monitor` with the same paths.
2. **Update Scheduler** -- periodically checks for and downloads new threat signatures (hash databases, YARA rules, IOC feeds). Equivalent to running `sd update` at the configured interval.

### Default Monitored Paths

When `--watch` is not specified, the daemon monitors:

| Platform | Default Paths |
|----------|--------------|
| Linux | `/home`, `/tmp` |
| macOS | `/Users`, `/tmp`, `/private/tmp` |
| Windows | `C:\Users`, `C:\Windows\Temp` |

Override these defaults in the config file or via `--watch`:

```bash
sd daemon start --watch /home,/tmp,/var/www,/opt
```

### Checking Status

Use `sd daemon status` (or the shorthand `sd status`) to view the daemon state:

```bash
sd status
```

```
SD Daemon Status
  State:          running (PID 48231)
  Uptime:         3 days, 14 hours, 22 minutes
  Watched paths:  /home, /tmp
  Files scanned:  12,847
  Threats found:  3 (2 quarantined, 1 reported)
  Last update:    2026-03-21 08:00:12 UTC (signatures v2026.0321.1)
  Next update:    2026-03-21 14:00:12 UTC
  Memory usage:   42 MB
```

### systemd Integration (Linux)

Create a systemd service for automatic startup:

```ini
[Unit]
Description=SD Antivirus Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=forking
ExecStart=/usr/local/bin/sd daemon start
ExecStop=/usr/local/bin/sd daemon stop
ExecReload=/bin/kill -HUP $MAINPID
PIDFile=/var/lib/sd/sd.pid
Restart=on-failure
RestartSec=10
User=root

# Security hardening
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=/var/lib/sd /home /tmp

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now sd
sudo systemctl status sd
sudo journalctl -u sd -f
```

::: tip
The daemon requires root to use fanotify blocking mode. For non-blocking monitoring, you can run it as an unprivileged user with read access to the watched paths.
:::

### launchd Integration (macOS)

Create a launch daemon plist at `/Library/LaunchDaemons/com.sylvode.sd.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.sylvode.sd</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/local/bin/sd</string>
        <string>daemon</string>
        <string>start</string>
        <string>--watch</string>
        <string>/Users,/tmp</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/var/log/sd.log</string>
    <key>StandardErrorPath</key>
    <string>/var/log/sd.log</string>
</dict>
</plist>
```

```bash
sudo launchctl load /Library/LaunchDaemons/com.sylvode.sd.plist
sudo launchctl list | grep sylvode
```

### Signals

| Signal | Behavior |
|--------|----------|
| `SIGHUP` | Reload configuration and restart watches without full restart |
| `SIGTERM` | Graceful shutdown -- finish current scan, flush logs |
| `SIGINT` | Same as `SIGTERM` |
| `SIGUSR1` | Trigger an immediate signature update |

```bash
# Force an immediate update
kill -USR1 $(cat ~/.sd/sd.pid)
```

### Examples

```bash
# Start daemon with defaults
sd daemon start

# Start with custom watch paths and 4-hour update cycle
sd daemon start --watch /home,/tmp,/var/www --update-hours 4

# Start with blocking mode and auto-quarantine
sudo sd daemon start --block --auto-quarantine

# Check daemon status
sd status

# Restart the daemon
sd daemon restart

# Stop the daemon
sd daemon stop
```

::: warning
Stopping the daemon disables all real-time protection. File system events that occur while the daemon is stopped will not be retroactively scanned.
:::

### Next Steps

- [File Monitoring](#monitor) -- detailed monitoring configuration
- [Ransomware Protection](#ransomware) -- behavioral ransomware detection
- [Updating Signatures](/en/sd/signatures/#update) -- manual signature updates
- [Webhook Alerts](/en/sd/alerts/#webhook) -- get notified when threats are found

---

## Ransomware Protection {#ransomware}

SD includes a dedicated `RansomwareDetector` engine that identifies ransomware behavior in real time. Unlike signature-based detection which requires known samples, the ransomware detector uses behavioral heuristics to catch zero-day ransomware before it finishes encrypting your files.

### How It Works

The ransomware detector runs as part of the real-time monitor and analyzes file system events for patterns that indicate active encryption. It operates on three detection axes:

#### 1. Batch Encryption Detection

The detector tracks file modification rates per-process and per-directory. When a single process modifies an abnormally high number of files in a short time window, it triggers an alert.

| Parameter | Default | Description |
|-----------|---------|-------------|
| `batch_threshold` | `20` | Number of file modifications to trigger detection |
| `batch_window_secs` | `10` | Time window in seconds for batch counting |
| `min_files_affected` | `5` | Minimum distinct files before alerting |

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
```

#### 2. Extension Change Monitoring

Ransomware typically renames files with a new extension after encryption. The detector watches for mass extension changes, particularly to known ransomware extensions:

```
.encrypted, .enc, .locked, .crypto, .crypt, .crypted,
.ransomware, .ransom, .rans, .pay, .pay2key,
.locky, .zepto, .cerber, .cerber3, .dharma, .wallet,
.onion, .wncry, .wcry, .wannacry, .petya, .notpetya,
.ryuk, .conti, .lockbit, .revil, .sodinokibi,
.maze, .egregor, .darkside, .blackmatter, .hive,
.deadbolt, .akira, .alphv, .blackcat, .royal,
.rhysida, .medusa, .bianlian, .clop, .8base
```

::: warning
Extension monitoring alone is not sufficient -- sophisticated ransomware may use random or legitimate-looking extensions. SD combines extension changes with entropy analysis for reliable detection.
:::

#### 3. High Entropy Detection

Encrypted files have near-maximum Shannon entropy (close to 8.0 for byte-level analysis). The detector compares file entropy before and after modification:

| Metric | Threshold | Meaning |
|--------|-----------|---------|
| File entropy | > 7.8 | File content is likely encrypted or compressed |
| Entropy delta | > 3.0 | File changed from low to high entropy (encryption) |
| Header entropy | > 7.5 | First 4KB is high entropy (original magic bytes destroyed) |

When a file's entropy jumps significantly after modification, and the file was previously a known document type (PDF, DOCX, image), this is a strong indicator of encryption.

### Detection Scoring

Each detection axis contributes to a composite ransomware score:

| Signal | Weight | Description |
|--------|--------|-------------|
| Batch file modification | 40 | Many files modified rapidly by one process |
| Extension change to known ransomware ext | 30 | File renamed with ransomware extension |
| Extension change to unknown ext | 15 | File renamed with unusual new extension |
| High entropy delta | 25 | File entropy increased dramatically |
| High absolute entropy | 10 | File has near-maximum entropy |
| Ransom note creation | 35 | Files matching ransom note patterns detected |
| Shadow copy deletion | 50 | Attempt to delete volume shadow copies |

A composite score above **60** triggers a `MALICIOUS` verdict. Scores between **30-59** produce a `SUSPICIOUS` alert.

### Ransom Note Detection

The detector watches for the creation of files matching common ransom note patterns:

```
README_RESTORE_FILES.txt, HOW_TO_DECRYPT.txt,
DECRYPT_INSTRUCTIONS.html, YOUR_FILES_ARE_ENCRYPTED.txt,
RECOVER_YOUR_FILES.txt, !README!.txt, _readme.txt,
HELP_DECRYPT.html, RANSOM_NOTE.txt, #DECRYPT#.txt
```

::: tip
Ransom note detection is pattern-based and does not require the note file itself to be malicious. The mere creation of a file matching these patterns, combined with other signals, contributes to the ransomware score.
:::

### Automatic Response

When ransomware is detected, the response depends on the configured policy:

| Action | Description |
|--------|-------------|
| **Alert** | Log the event and send notifications (webhook, email) |
| **Block** | Deny the file operation (Linux fanotify blocking mode only) |
| **Kill** | Terminate the offending process |
| **Quarantine** | Move affected files to encrypted quarantine vault |
| **Isolate** | Block all network access for the machine (emergency) |

Configure the response in `config.toml`:

```toml
[ransomware.response]
on_detection = "kill"           # alert | block | kill | quarantine | isolate
quarantine_affected = true      # quarantine modified files as evidence
notify_webhook = true           # send webhook notification
notify_email = true             # send email alert
snapshot_process_tree = true    # capture process tree for forensics
```

### Configuration

Full ransomware detector configuration:

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
entropy_threshold = 7.8
entropy_delta_threshold = 3.0
score_threshold_malicious = 60
score_threshold_suspicious = 30

# Directories to protect with higher sensitivity
protected_dirs = [
    "~/Documents",
    "~/Pictures",
    "~/Desktop",
    "/var/www",
]

# Processes exempt from monitoring (e.g., backup software)
exempt_processes = [
    "borgbackup",
    "restic",
    "rsync",
]

[ransomware.response]
on_detection = "kill"
quarantine_affected = true
notify_webhook = true
notify_email = false
```

### Examples

```bash
# Start monitoring with ransomware protection
sd monitor --auto-quarantine /home

# The ransomware detector is enabled by default in daemon mode
sd daemon start

# Check ransomware detector status
sd status --verbose
```

### Next Steps

- [File Monitoring](#monitor) -- configure real-time monitoring
- [Daemon](#daemon) -- run as a background service
- [Threat Response](/en/sd/quarantine/#remediation) -- full remediation policy configuration
- [Webhook Alerts](/en/sd/alerts/#webhook) -- get instant notifications
