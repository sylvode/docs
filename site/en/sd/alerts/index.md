---
title: Alerts & Scheduling
---

# Alerts & Scheduling

---

## Webhook Alerts {#webhook}

SD can send real-time notifications to webhook endpoints when threats are detected, files are quarantined, or scans complete. Webhooks integrate with Slack, Discord, Microsoft Teams, PagerDuty, or any custom HTTP endpoint.

### Usage

```bash
sd webhook <SUBCOMMAND> [OPTIONS]
```

#### Subcommands

| Subcommand | Description |
|------------|-------------|
| `add` | Register a new webhook endpoint |
| `remove` | Remove a registered webhook |
| `list` | List all registered webhooks |
| `test` | Send a test notification to a webhook |

### Adding Webhooks

```bash
sd webhook add [OPTIONS] <URL>
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--format` | `-f` | `generic` | Payload format: `slack`, `discord`, `teams`, `generic` |
| `--name` | `-n` | auto | Human-readable name for this webhook |
| `--events` | `-e` | all | Comma-separated events to notify on |
| `--secret` | `-s` | | HMAC-SHA256 signing secret for payload verification |
| `--min-severity` | | `suspicious` | Minimum severity to trigger: `suspicious`, `malicious` |

#### Supported Events

| Event | Description |
|-------|-------------|
| `threat_detected` | A malicious or suspicious file was found |
| `file_quarantined` | A file was moved to quarantine |
| `scan_completed` | A scan job finished |
| `update_completed` | Signature update completed |
| `ransomware_alert` | Ransomware behavior detected |
| `daemon_status` | Daemon started, stopped, or encountered an error |

#### Examples

```bash
# Add a Slack webhook
sd webhook add --format slack --name "security-alerts" \
  "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"

# Add a Discord webhook
sd webhook add --format discord --name "av-alerts" \
  "https://discord.com/api/webhooks/1234567890/abcdefg"

# Add a generic webhook with HMAC signing
sd webhook add --format generic --secret "my-signing-secret" \
  --name "siem-ingest" "https://siem.example.com/api/v1/alerts"

# Add a webhook for malicious-only alerts
sd webhook add --format slack --min-severity malicious \
  --events threat_detected,ransomware_alert \
  "https://hooks.slack.com/services/T00000/B00000/CRITICAL"
```

### Listing Webhooks

```bash
sd webhook list
```

```
Registered Webhooks (3)

Name              Format    Events              Min Severity  URL
security-alerts   slack     all                 suspicious    https://hooks.slack.com/...XXXX
av-alerts         discord   all                 suspicious    https://discord.com/...defg
siem-ingest       generic   all                 suspicious    https://siem.example.com/...
```

### Removing Webhooks

```bash
# Remove by name
sd webhook remove security-alerts

# Remove by URL
sd webhook remove "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
```

### Testing Webhooks

Send a test notification to verify connectivity:

```bash
# Test a specific webhook
sd webhook test security-alerts

# Test all webhooks
sd webhook test --all
```

The test sends a sample threat detection payload so you can verify formatting and delivery.

### Payload Formats

#### Generic Format

The default `generic` format sends a JSON payload via HTTP POST:

```json
{
  "event": "threat_detected",
  "timestamp": "2026-03-21T10:15:32Z",
  "hostname": "web-server-01",
  "threat": {
    "file": "/tmp/payload.exe",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
    "size": 245760,
    "severity": "malicious",
    "detection": {
      "engine": "yara",
      "rule": "Win_Trojan_AgentTesla",
      "source": "neo23x0/signature-base"
    }
  },
  "action_taken": "quarantined",
  "quarantine_id": "a1b2c3d4"
}
```

Headers included with generic payloads:

```
Content-Type: application/json
User-Agent: SD/1.0
X-SD-Event: threat_detected
X-SD-Signature: sha256=<HMAC signature>  (if secret configured)
```

#### Slack Format

Slack webhooks receive a formatted message with color-coded severity:

```json
{
  "attachments": [{
    "color": "#ff0000",
    "title": "Threat Detected: Win_Trojan_AgentTesla",
    "fields": [
      {"title": "File", "value": "/tmp/payload.exe", "short": false},
      {"title": "Severity", "value": "MALICIOUS", "short": true},
      {"title": "Action", "value": "Quarantined", "short": true},
      {"title": "Host", "value": "web-server-01", "short": true},
      {"title": "SHA-256", "value": "`e3b0c44298fc...`", "short": false}
    ],
    "ts": 1742554532
  }]
}
```

#### Discord Format

Discord webhooks use the embeds format:

```json
{
  "embeds": [{
    "title": "Threat Detected",
    "description": "**Win_Trojan_AgentTesla** found in `/tmp/payload.exe`",
    "color": 16711680,
    "fields": [
      {"name": "Severity", "value": "MALICIOUS", "inline": true},
      {"name": "Action", "value": "Quarantined", "inline": true},
      {"name": "Host", "value": "web-server-01", "inline": true}
    ],
    "timestamp": "2026-03-21T10:15:32Z"
  }]
}
```

### Configuration File

Webhooks can also be configured in `~/.sd/config.toml`:

```toml
[[webhook]]
name = "security-alerts"
url = "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
format = "slack"
events = ["threat_detected", "ransomware_alert", "file_quarantined"]
min_severity = "suspicious"

[[webhook]]
name = "siem-ingest"
url = "https://siem.example.com/api/v1/alerts"
format = "generic"
secret = "my-hmac-secret"
events = ["threat_detected"]
min_severity = "malicious"
```

::: tip
Webhook secrets are stored encrypted in the config file. Use `sd webhook add --secret` to set them securely rather than editing the config file directly.
:::

### Retry Behavior

Failed webhook deliveries are retried with exponential backoff:

| Attempt | Delay |
|---------|-------|
| 1st retry | 5 seconds |
| 2nd retry | 30 seconds |
| 3rd retry | 5 minutes |
| 4th retry | 30 minutes |
| (give up) | Event logged as undeliverable |

### Next Steps

- [Email Alerts](#email) -- email notification configuration
- [Scheduled Scans](#schedule) -- set up recurring scan jobs
- [Threat Response](/en/sd/quarantine/#remediation) -- configure automated remediation
- [Daemon](/en/sd/realtime/#daemon) -- background monitoring with alerts

---

## Email Alerts {#email}

SD can send email notifications when threats are detected, scans complete, or critical events occur. Email alerts complement webhooks for environments where email is the primary communication channel or for reaching on-call personnel.

### Usage

```bash
sd email-alert <SUBCOMMAND> [OPTIONS]
```

#### Subcommands

| Subcommand | Description |
|------------|-------------|
| `configure` | Set up SMTP server and recipient settings |
| `test` | Send a test email to verify configuration |
| `send` | Manually send an alert email |
| `status` | Show current email configuration status |

### Configuring Email

#### Interactive Setup

```bash
sd email-alert configure
```

The interactive wizard prompts for:

```
SMTP Server: smtp.gmail.com
SMTP Port [587]: 587
Use TLS [yes]: yes
Username: alerts@example.com
Password: ********
From Address [alerts@example.com]: sd@example.com
From Name [SD]: SD Scanner
Recipients (comma-separated): security@example.com, oncall@example.com
Min Severity [suspicious]: malicious
```

#### Command-Line Configuration

```bash
sd email-alert configure \
  --smtp-server smtp.gmail.com \
  --smtp-port 587 \
  --tls true \
  --username alerts@example.com \
  --password "app-password-here" \
  --from "sd@example.com" \
  --from-name "SD Scanner" \
  --to "security@example.com,oncall@example.com" \
  --min-severity malicious
```

#### Configuration File

Email settings are stored in `~/.sd/config.toml`:

```toml
[email]
enabled = true
min_severity = "malicious"    # suspicious | malicious
events = ["threat_detected", "ransomware_alert", "scan_completed"]

[email.smtp]
server = "smtp.gmail.com"
port = 587
tls = true
username = "alerts@example.com"
# Password stored encrypted - use 'sd email-alert configure' to set

[email.message]
from_address = "sd@example.com"
from_name = "SD Scanner"
recipients = ["security@example.com", "oncall@example.com"]
subject_prefix = "[SD]"
```

::: tip
For Gmail, use an App Password instead of your account password. Go to Google Account > Security > 2-Step Verification > App passwords to generate one.
:::

### Testing Email

Send a test email to verify your configuration:

```bash
sd email-alert test
```

```
Sending test email to security@example.com, oncall@example.com...
  SMTP connection:  OK (smtp.gmail.com:587, TLS)
  Authentication:   OK
  Delivery:         OK (Message-ID: <sd-test-a1b2c3@example.com>)

Test email sent successfully.
```

### Sending Manual Alerts

Trigger an alert email manually (useful for testing integrations or forwarding findings):

```bash
# Send alert about a specific file
sd email-alert send --file /tmp/suspicious_file --severity malicious \
  --message "Found during incident response investigation"

# Send a scan summary
sd email-alert send --scan-report /tmp/scan-results.json
```

### Email Content

#### Threat Detection Email

```
Subject: [SD] MALICIOUS: Win_Trojan_AgentTesla detected on web-server-01

SD Threat Detection Alert
==============================

Host:       web-server-01
Timestamp:  2026-03-21 10:15:32 UTC
Severity:   MALICIOUS

File:       /tmp/payload.exe
SHA-256:    e3b0c44298fc1c149afbf4c8996fb924...
Size:       240 KB
Type:       PE32 executable (GUI) Intel 80386, for MS Windows

Detection:  Win_Trojan_AgentTesla
Engine:     YARA (neo23x0/signature-base)

Action Taken: Quarantined (ID: a1b2c3d4)

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

#### Scan Summary Email

```
Subject: [SD] Scan Complete: 3 threats found in /home

SD Scan Report
===================

Host:           web-server-01
Scan Path:      /home
Started:        2026-03-21 10:00:00 UTC
Completed:      2026-03-21 10:12:45 UTC
Duration:       12 minutes 45 seconds

Files Scanned:  45,231
Threats Found:  3

Detections:
  1. /home/user/downloads/crack.exe
     Severity: MALICIOUS | Detection: Win_Trojan_Agent
     Action: Quarantined

  2. /home/user/.cache/tmp/loader.sh
     Severity: MALICIOUS | Detection: Linux_Backdoor_Generic
     Action: Quarantined

  3. /home/user/scripts/util.py
     Severity: SUSPICIOUS | Detection: Heuristic_HighEntropy
     Action: Reported

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

### Supported Events

| Event | Default Included | Description |
|-------|-----------------|-------------|
| `threat_detected` | Yes | Malicious or suspicious file found |
| `ransomware_alert` | Yes | Ransomware behavior detected |
| `scan_completed` | No | Scan job finished (only if threats found) |
| `update_completed` | No | Signature update completed |
| `update_failed` | Yes | Signature update failed |
| `daemon_error` | Yes | Daemon encountered a critical error |

Configure which events trigger emails:

```toml
[email]
events = ["threat_detected", "ransomware_alert", "daemon_error"]
```

### Rate Limiting

To prevent email flooding during large outbreaks:

```toml
[email.rate_limit]
max_per_hour = 10            # Maximum emails per hour
digest_mode = true           # Batch multiple alerts into a single email
digest_interval_mins = 15    # Digest batch window
```

When `digest_mode` is enabled, alerts within the digest window are combined into a single summary email instead of sending individual notifications.

### Checking Status

```bash
sd email-alert status
```

```
Email Alert Status
  Enabled:      true
  SMTP Server:  smtp.gmail.com:587 (TLS)
  From:         sd@example.com
  Recipients:   security@example.com, oncall@example.com
  Min Severity: malicious
  Events:       threat_detected, ransomware_alert, daemon_error
  Last Sent:    2026-03-21 10:15:32 UTC
  Emails Today: 2
```

### Next Steps

- [Webhook Alerts](#webhook) -- real-time webhook notifications
- [Scheduled Scans](#schedule) -- automate recurring scans
- [Threat Response](/en/sd/quarantine/#remediation) -- automated remediation policies
- [Daemon](/en/sd/realtime/#daemon) -- background protection with alerts

---

## Scheduled Scans {#schedule}

The `sd schedule` command manages recurring scan jobs that run at defined intervals. Scheduled scans complement real-time monitoring by performing periodic full scans of specified directories, catching threats that may have been missed or introduced while monitoring was inactive.

### Usage

```bash
sd schedule <SUBCOMMAND> [OPTIONS]
```

#### Subcommands

| Subcommand | Description |
|------------|-------------|
| `add` | Create a new scheduled scan job |
| `remove` | Remove a scheduled scan job |
| `list` | List all scheduled scan jobs |
| `status` | Show status of scheduled jobs including last run and next run |
| `run` | Manually trigger a scheduled job immediately |

### Adding a Scheduled Scan

```bash
sd schedule add <PATH> [OPTIONS]
```

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--frequency` | `-f` | `daily` | Scan frequency: `hourly`, `4h`, `12h`, `daily`, `weekly` |
| `--name` | `-n` | auto-generated | Human-readable name for this job |
| `--recursive` | `-r` | `true` | Scan directories recursively |
| `--auto-quarantine` | `-q` | `false` | Quarantine detected threats |
| `--exclude` | `-e` | | Glob patterns to exclude (repeatable) |
| `--notify` | | `true` | Send alerts on detection |
| `--time` | `-t` | random | Preferred start time (HH:MM, 24-hour format) |
| `--day` | `-d` | `monday` | Day of week for weekly scans |

#### Frequency Options

| Frequency | Interval | Use Case |
|-----------|----------|----------|
| `hourly` | Every 60 minutes | High-risk directories (uploads, temp) |
| `4h` | Every 4 hours | Shared directories, web roots |
| `12h` | Every 12 hours | User home directories |
| `daily` | Every 24 hours | General-purpose full scans |
| `weekly` | Every 7 days | Low-risk archives, backup verification |

#### Examples

```bash
# Daily scan of home directories
sd schedule add /home --frequency daily --name "home-daily"

# Hourly scan of upload directory with auto-quarantine
sd schedule add /var/www/uploads --frequency hourly --auto-quarantine \
  --name "uploads-hourly"

# Weekly full scan excluding large media files
sd schedule add / --frequency weekly --name "full-weekly" \
  --exclude "*.iso" --exclude "*.vmdk" --exclude "/proc/*" --exclude "/sys/*"

# 4-hour scan of temp directories
sd schedule add /tmp --frequency 4h --auto-quarantine --name "tmp-4h"

# Daily scan at a specific time
sd schedule add /home --frequency daily --time 02:00 --name "home-nightly"

# Weekly scan on Sunday
sd schedule add /var/www --frequency weekly --day sunday --time 03:00 \
  --name "webroot-weekly"
```

### Listing Scheduled Scans

```bash
sd schedule list
```

```
Scheduled Scan Jobs (4)

Name              Path              Frequency  Auto-Q  Next Run
home-daily        /home             daily      no      2026-03-22 02:00
uploads-hourly    /var/www/uploads  hourly     yes     2026-03-21 11:00
tmp-4h            /tmp              4h         yes     2026-03-21 14:00
full-weekly       /                 weekly     no      2026-03-23 03:00 (Sun)
```

### Checking Job Status

```bash
sd schedule status
```

```
Scheduled Scan Status

Name              Last Run              Duration  Files    Threats  Status
home-daily        2026-03-21 02:00:12   8m 32s    45,231   0        clean
uploads-hourly    2026-03-21 10:00:05   45s       1,247    1        threats found
tmp-4h            2026-03-21 10:00:08   2m 12s    3,891    0        clean
full-weekly       2026-03-16 03:00:00   1h 22m    892,451  3        threats found
```

Get detailed status for a specific job:

```bash
sd schedule status home-daily
```

```
Job: home-daily
  Path:           /home
  Frequency:      daily (every 24h)
  Preferred Time: 02:00
  Auto-Quarantine: no
  Recursive:      yes
  Excludes:       (none)

  Last Run:       2026-03-21 02:00:12 UTC
  Duration:       8 minutes 32 seconds
  Files Scanned:  45,231
  Threats Found:  0
  Result:         Clean

  Next Run:       2026-03-22 02:00 UTC
  Total Runs:     47
  Total Threats:  3 (across all runs)
```

### Removing Scheduled Scans

```bash
# Remove by name
sd schedule remove home-daily

# Remove all scheduled scans
sd schedule remove --all
```

### Manually Triggering a Scan

Run a scheduled job immediately without waiting for the next interval:

```bash
sd schedule run home-daily
```

This executes the scan with all configured options (quarantine, excludes, notifications) and updates the job's last-run timestamp.

### How Scheduling Works

SD uses an internal scheduler, not system cron. The scheduler runs as part of the daemon process:

```
sd daemon start
  └── Scheduler thread
        ├── Check job intervals every 60 seconds
        ├── Launch scan jobs when interval elapsed
        ├── Serialize results to ~/.sd/schedule/
        └── Send notifications on completion
```

::: warning
Scheduled scans only run when the daemon is active. If the daemon is stopped, missed scans will run at the next daemon start. Use `sd daemon start` to ensure continuous scheduling.
:::

### Configuration File

Scheduled jobs are persisted in `~/.sd/schedule.json` and can also be defined in `config.toml`:

```toml
[[schedule]]
name = "home-daily"
path = "/home"
frequency = "daily"
time = "02:00"
recursive = true
auto_quarantine = false
notify = true

[[schedule]]
name = "uploads-hourly"
path = "/var/www/uploads"
frequency = "hourly"
recursive = true
auto_quarantine = true
notify = true
exclude = ["*.tmp", "*.log"]

[[schedule]]
name = "full-weekly"
path = "/"
frequency = "weekly"
day = "sunday"
time = "03:00"
recursive = true
auto_quarantine = false
notify = true
exclude = ["*.iso", "*.vmdk", "/proc/*", "/sys/*", "/dev/*"]
```

### Scan Reports

Each scheduled scan generates a report stored at `~/.sd/reports/`:

```bash
# View the latest report for a job
sd schedule report home-daily

# Export report as JSON
sd schedule report home-daily --json > report.json

# List all reports
sd schedule report --list
```

::: tip
Combine scheduled scans with email alerts to receive automatic reports. Configure `scan_completed` in the email events to get a summary after each scheduled scan.
:::

### Next Steps

- [Webhook Alerts](#webhook) -- get notified when scheduled scans find threats
- [Email Alerts](#email) -- email reports from scheduled scans
- [Daemon](/en/sd/realtime/#daemon) -- required for scheduled scan execution
- [Threat Response](/en/sd/quarantine/#remediation) -- configure what happens when threats are found
