---
title: Quarantine Management
description: Manage quarantined threats with AES-256-GCM encrypted vault, restore files, and review quarantine statistics.
---
# Quarantine Management

When SD detects a threat, it can isolate the file in an encrypted quarantine vault. Quarantined files are encrypted with AES-256-GCM, renamed, and moved to a secure directory where they cannot be accidentally executed. All original metadata is preserved for forensic analysis.

## How Quarantine Works

```
Threat detected
  1. Generate random AES-256-GCM key
  2. Encrypt file contents
  3. Store encrypted blob in vault.bin
  4. Save metadata (original path, hash, detection info) as JSON
  5. Delete original file from disk
  6. Log quarantine event
```

The quarantine vault is stored at `~/.sd/quarantine/`:

```
~/.sd/quarantine/
  vault.bin                    # Encrypted file store (append-only)
  index.json                   # Quarantine index with metadata
  entries/
    a1b2c3d4.json             # Per-entry metadata
    e5f6g7h8.json
```

Each quarantine entry contains:

```json
{
  "id": "a1b2c3d4",
  "original_path": "/tmp/payload.exe",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
  "file_size": 245760,
  "detection": {
    "engine": "yara",
    "rule": "Win_Trojan_AgentTesla",
    "severity": "malicious"
  },
  "quarantined_at": "2026-03-21T10:15:32Z",
  "vault_offset": 1048576,
  "vault_length": 245792
}
```

::: tip
The quarantine vault uses authenticated encryption (AES-256-GCM). This prevents both accidental execution of quarantined malware and tampering with evidence.
:::

## Listing Quarantined Files

```bash
sd quarantine list [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--json` | | `false` | Output as JSON |
| `--sort` | `-s` | `date` | Sort by: `date`, `name`, `size`, `severity` |
| `--filter` | `-f` | | Filter by severity: `malicious`, `suspicious` |
| `--limit` | `-n` | all | Maximum entries to display |

### Example

```bash
sd quarantine list
```

```
Quarantine Vault (4 entries, 1.2 MB)

ID        Date                 Size     Severity   Detection              Original Path
a1b2c3d4  2026-03-21 10:15:32  240 KB   malicious  Win_Trojan_AgentTesla  /tmp/payload.exe
e5f6g7h8  2026-03-20 14:22:01  512 KB   malicious  Ransom_LockBit3       /home/user/doc.pdf.lockbit
c9d0e1f2  2026-03-19 09:45:18  32 KB    suspicious  Suspicious_Script     /var/www/upload/shell.php
b3a4c5d6  2026-03-18 16:30:55  384 KB   malicious  SHA256_Match          /tmp/dropper.bin
```

## Restoring Files

Restore a quarantined file to its original location or a specified path:

```bash
sd quarantine restore <ID> [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--to` | `-t` | original path | Restore to a different location |
| `--force` | `-f` | `false` | Overwrite if destination exists |

::: warning
Restoring a quarantined file places a known-malicious or suspicious file back on disk. Only restore files if you have confirmed them as false positives or need them for analysis in an isolated environment.
:::

### Examples

```bash
# Restore to original location
sd quarantine restore a1b2c3d4

# Restore to a specific directory for analysis
sd quarantine restore a1b2c3d4 --to /tmp/analysis/

# Force overwrite if file exists at destination
sd quarantine restore a1b2c3d4 --to /tmp/analysis/ --force
```

## Deleting Quarantined Files

Permanently delete quarantined entries:

```bash
# Delete a single entry
sd quarantine delete <ID>

# Delete all entries
sd quarantine delete-all

# Delete entries older than 30 days
sd quarantine delete --older-than 30d

# Delete all entries with a specific severity
sd quarantine delete --filter malicious
```

When deleting, the encrypted data is overwritten with zeros before being removed from the vault.

::: warning
Deletion is permanent. The encrypted file data and metadata are irrecoverable after deletion. Consider exporting entries for archival before deleting.
:::

## Quarantine Statistics

View aggregate statistics about the quarantine vault:

```bash
sd quarantine stats
```

```
Quarantine Statistics
  Total entries:       47
  Total size:          28.4 MB (encrypted)
  Oldest entry:        2026-02-15
  Newest entry:        2026-03-21

  By severity:
    Malicious:         31 (65.9%)
    Suspicious:        16 (34.1%)

  By detection engine:
    YARA rules:        22 (46.8%)
    Hash match:        15 (31.9%)
    Heuristic:          7 (14.9%)
    Ransomware:         3 (6.4%)

  Top detections:
    Win_Trojan_Agent    8 entries
    Ransom_LockBit3     5 entries
    SHA256_Match        5 entries
    Suspicious_Script   4 entries
```

## Automatic Quarantine

Enable automatic quarantine during scans or monitoring:

```bash
# Scan with auto-quarantine
sd scan /tmp --auto-quarantine

# Monitor with auto-quarantine
sd monitor --auto-quarantine /home /tmp

# Daemon with auto-quarantine
sd daemon start --auto-quarantine
```

Or set it as the default policy:

```toml
[policy]
on_malicious = "quarantine"
on_suspicious = "report"
```

## Exporting Quarantine Data

Export quarantine metadata for reporting or SIEM integration:

```bash
# Export all metadata as JSON
sd quarantine list --json > quarantine_report.json

# Export statistics as JSON
sd quarantine stats --json > quarantine_stats.json
```

## Next Steps

- [Threat Response](#remediation) -- configure response policies beyond quarantine
- [File Monitoring](/en/sd/realtime/#monitor) -- real-time protection with auto-quarantine
- [Webhook Alerts](/en/sd/alerts/#webhook) -- get notified when files are quarantined
- [Threat Intelligence](/en/sd/signatures/) -- signature database overview

---

## Threat Response {#remediation}

SD's remediation engine provides automated threat response beyond simple detection. When a threat is identified, the engine can take graduated actions ranging from logging to full network isolation, depending on the configured policy.

### Response Types

| Action | Description | Reversible | Requires Root |
|--------|-------------|-----------|--------------|
| **Report** | Log the detection and continue. No action taken on the file. | N/A | No |
| **Quarantine** | Encrypt and move the file to the quarantine vault. | Yes | No |
| **Block** | Deny file access/execution via fanotify (Linux real-time only). | Yes | Yes |
| **Kill** | Terminate the process that created or is using the malicious file. | No | Yes |
| **Clean** | Remove malicious content from the file while preserving the original (e.g., macro removal from Office docs). | Partial | No |
| **Delete** | Permanently delete the malicious file from disk. | No | No |
| **Isolate** | Block all network access for the machine using firewall rules. | Yes | Yes |
| **Blocklist** | Add file hash to the local blocklist for future scans. | Yes | No |

### Policy Configuration

#### Using sd policy Commands

```bash
# Show current policy
sd policy show

# Set policy for malicious detections
sd policy set on_malicious quarantine

# Set policy for suspicious detections
sd policy set on_suspicious report

# Reset to defaults
sd policy reset
```

#### Example Output

```bash
sd policy show
```

```
Threat Response Policy
  on_malicious:    quarantine
  on_suspicious:   report
  blocklist_auto:  true
  notify_webhook:  true
  notify_email:    false
  clean_persistence: true
  network_isolate:   false
```

#### Configuration File

Set policies in `~/.sd/config.toml`:

```toml
[policy]
on_malicious = "quarantine"     # report | quarantine | block | kill | clean | delete
on_suspicious = "report"        # report | quarantine | block
blocklist_auto = true           # auto-add malicious hashes to local blocklist
clean_persistence = true        # remove persistence mechanisms on malicious detection
network_isolate = false         # enable network isolation for critical threats

[policy.notify]
webhook = true
email = false

[policy.escalation]
# Escalate to stronger action if same threat reappears
enabled = true
max_reappearances = 3
escalate_to = "delete"
```

::: tip
The `on_malicious` and `on_suspicious` policies accept different action sets. Destructive actions like `kill` and `delete` are only available for `on_malicious`.
:::

### Persistence Cleanup

When `clean_persistence` is enabled, SD scans for and removes persistence mechanisms that malware may have installed. This runs automatically after quarantining or deleting a threat.

#### Linux Persistence Points

| Location | Technique | Cleanup Action |
|----------|-----------|----------------|
| `/etc/cron.d/`, `/var/spool/cron/` | Cron jobs | Remove malicious cron entries |
| `/etc/systemd/system/` | systemd services | Disable and remove malicious units |
| `~/.config/systemd/user/` | User systemd services | Disable and remove |
| `~/.bashrc`, `~/.profile` | Shell RC injection | Remove injected lines |
| `~/.ssh/authorized_keys` | SSH backdoor keys | Remove unauthorized keys |
| `/etc/ld.so.preload` | LD_PRELOAD hijacking | Remove malicious preload entries |
| `/etc/init.d/` | SysV init scripts | Remove malicious scripts |

#### macOS Persistence Points

| Location | Technique | Cleanup Action |
|----------|-----------|----------------|
| `~/Library/LaunchAgents/` | LaunchAgent plists | Unload and remove |
| `/Library/LaunchDaemons/` | LaunchDaemon plists | Unload and remove |
| `~/Library/Application Support/` | Login items | Remove malicious items |
| `/Library/StartupItems/` | Startup items | Remove |
| `~/.zshrc`, `~/.bash_profile` | Shell RC injection | Remove injected lines |
| Keychain | Keychain abuse | Alert (no auto-cleanup) |

#### Windows Persistence Points

| Location | Technique | Cleanup Action |
|----------|-----------|----------------|
| `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` | Registry Run keys | Remove malicious values |
| `HKLM\SYSTEM\CurrentControlSet\Services` | Malicious services | Stop, disable, and remove |
| `Startup` folder | Startup shortcuts | Remove malicious shortcuts |
| Task Scheduler | Scheduled tasks | Delete malicious tasks |
| WMI Subscriptions | WMI event consumers | Remove malicious subscriptions |

::: warning
Persistence cleanup modifies system configuration files and registry entries. Review the cleanup log at `~/.sd/remediation.log` after each operation to verify that only malicious entries were removed.
:::

### Network Isolation

For critical threats (active ransomware, data exfiltration), SD can isolate the machine from the network:

#### Linux (iptables)

```bash
# SD adds these rules automatically when isolating
iptables -I OUTPUT -j DROP
iptables -I INPUT -j DROP
iptables -I OUTPUT -d 127.0.0.1 -j ACCEPT
iptables -I INPUT -s 127.0.0.1 -j ACCEPT
```

#### macOS (pf)

```bash
# SD configures pf rules
echo "block all" | pfctl -f -
echo "pass on lo0" | pfctl -f -
pfctl -e
```

Lift isolation:

```bash
sd isolate lift
```

::: warning
Network isolation blocks ALL network traffic including SSH. Ensure you have physical or out-of-band console access before enabling automatic network isolation.
:::

### Remediation Log

All remediation actions are logged to `~/.sd/remediation.log`:

```json
{
  "timestamp": "2026-03-21T10:15:32Z",
  "threat_id": "a1b2c3d4",
  "file": "/tmp/payload.exe",
  "detection": "Win_Trojan_AgentTesla",
  "severity": "malicious",
  "actions_taken": [
    {"action": "quarantine", "status": "success"},
    {"action": "blocklist", "status": "success"},
    {"action": "clean_persistence", "status": "success", "items_removed": 2}
  ]
}
```

### Examples

```bash
# Set aggressive policy for servers
sd policy set on_malicious kill
sd policy set on_suspicious quarantine

# Set conservative policy for workstations
sd policy set on_malicious quarantine
sd policy set on_suspicious report

# Scan with explicit remediation
sd scan /tmp --on-malicious delete --on-suspicious quarantine

# Check and lift network isolation
sd isolate status
sd isolate lift

# View remediation history
sd remediation log --last 50
sd remediation log --json > remediation_export.json
```

### Next Steps

- [Quarantine Management](/en/sd/quarantine/) -- manage quarantined files
- [Ransomware Protection](/en/sd/realtime/#ransomware) -- specialized ransomware response
- [Webhook Alerts](/en/sd/alerts/#webhook) -- notify on remediation actions
- [Email Alerts](/en/sd/alerts/#email) -- email notifications for threats
