---
title: შეტყობინებები და დაგეგმვა
---

# შეტყობინებები და დაგეგმვა

---

## Webhook Alert-ები {#webhook}

SD-ს შეუძლია რეალურ დროში შეტყობინებები webhook endpoint-ებზე გაგზავნოს საფრთხეების გამოვლენისას, ფაილების კარანტინიზებისას ან სკანირებების დასრულებისას. Webhook-ები Slack-თან, Discord-თან, Microsoft Teams-თან, PagerDuty-სთან ან ნებისმიერ მომხმარებლის HTTP endpoint-თან ინტეგრირდება.

### გამოყენება

```bash
sd webhook <SUBCOMMAND> [OPTIONS]
```

#### ქვე-ბრძანებები

| ქვე-ბრძანება | აღწერა |
|------------|-------------|
| `add` | ახალი webhook endpoint-ის რეგისტრაცია |
| `remove` | რეგისტრირებული webhook-ის ამოღება |
| `list` | ყველა რეგისტრირებული webhook-ის ჩამოთვლა |
| `test` | webhook-ზე ტესტ-შეტყობინების გაგზავნა |

### Webhook-ების დამატება

```bash
sd webhook add [OPTIONS] <URL>
```

| ნიშანი | მოკლე | ნაგულისხმევი | აღწერა |
|------|-------|---------|-------------|
| `--format` | `-f` | `generic` | Payload ფორმატი: `slack`, `discord`, `teams`, `generic` |
| `--name` | `-n` | ავტო | ამ webhook-ის ადამიანისთვის-წასაკითხი სახელი |
| `--events` | `-e` | ყველა | შეტყობინების გამომწვევი მოვლენების მძიმე-გამყოფი სია |
| `--secret` | `-s` | | Payload-ის დადასტურებისთვის HMAC-SHA256 ხელმოწერის საიდუმლო |
| `--min-severity` | | `suspicious` | გამოსააქტიურებელი მინიმალური სიმძიმე: `suspicious`, `malicious` |

#### მხარდაჭერილი მოვლენები

| მოვლენა | აღწერა |
|-------|-------------|
| `threat_detected` | მავნე ან საეჭვო ფაილი ნაპოვნია |
| `file_quarantined` | ფაილი კარანტინში გადავიდა |
| `scan_completed` | სკანის სამუშაო დასრულდა |
| `update_completed` | სიგნატურ-განახლება დასრულდა |
| `ransomware_alert` | გამოსასყიდ-ქცევა გამოვლინდა |
| `daemon_status` | დემონი დაიწყო, გაჩერდა ან შეცდომა წააწყდა |

#### მაგალითები

```bash
# Slack webhook-ის დამატება
sd webhook add --format slack --name "security-alerts" \
  "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"

# Discord webhook-ის დამატება
sd webhook add --format discord --name "av-alerts" \
  "https://discord.com/api/webhooks/1234567890/abcdefg"

# HMAC ხელმოწერიანი generic webhook-ის დამატება
sd webhook add --format generic --secret "my-signing-secret" \
  --name "siem-ingest" "https://siem.example.com/api/v1/alerts"

# მხოლოდ-მავნე alert-ებისთვის webhook-ის დამატება
sd webhook add --format slack --min-severity malicious \
  --events threat_detected,ransomware_alert \
  "https://hooks.slack.com/services/T00000/B00000/CRITICAL"
```

### Webhook-ების ჩამოთვლა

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

### Webhook-ების ამოღება

```bash
# სახელის მიხედვით ამოღება
sd webhook remove security-alerts

# URL-ის მიხედვით ამოღება
sd webhook remove "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
```

### Webhook-ების ტესტირება

კავშირის შესამოწმებელი ტესტ-შეტყობინების გაგზავნა:

```bash
# კონკრეტული webhook-ის ტესტი
sd webhook test security-alerts

# ყველა webhook-ის ტესტი
sd webhook test --all
```

ტესტი საფრთხის გამოვლენის ნიმუშ-payload-ს გაგზავნის, ფორმატირებისა და გადაცემის შესამოწმებლად.

### Payload ფორმატები

#### Generic ფორმატი

ნაგულისხმევი `generic` ფორმატი JSON payload-ს HTTP POST-ით გაგზავნის:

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

Generic payload-ებთან ჩართული header-ები:

```
Content-Type: application/json
User-Agent: SD/1.0
X-SD-Event: threat_detected
X-SD-Signature: sha256=<HMAC signature>  (if secret configured)
```

#### Slack ფორმატი

Slack webhook-ები ფერ-კოდირებული სიმძიმის ფორმატირებულ შეტყობინებას იღებს:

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

#### Discord ფორმატი

Discord webhook-ები embeds ფორმატს იყენებს:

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

### კონფიგურაციის ფაილი

Webhook-ები `~/.sd/config.toml`-შიც შეიძლება კონფიგურირდეს:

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
Webhook საიდუმლოები კონფიგ-ფაილში დაშიფრულად ინახება. კონფიგ-ფაილის პირდაპირ რედაქტირების ნაცვლად მათი უსაფრთხოდ დასაყენებლად `sd webhook add --secret`-ის გამოყენება.
:::

### Retry ქცევა

წარუმატებელი webhook გადაცემები exponential backoff-ით ხელახლა ცდება:

| მცდელობა | შეყოვნება |
|---------|-------|
| 1-ლი retry | 5 წამი |
| 2-ე retry | 30 წამი |
| 3-ე retry | 5 წუთი |
| 4-ე retry | 30 წუთი |
| (გათავება) | მოვლენა მიუწოდებლად ჟურნალდება |

### შემდეგი ნაბიჯები

- [Email Alert-ები](#email) -- email შეტყობინებების კონფიგურაცია
- [დაგეგმილი სკანირებები](#schedule) -- განმეორებადი სკანების დაყენება
- [საფრთხეზე რეაგირება](/ka/sd/quarantine/#remediation) -- ავტომატური remediation-ის კონფიგურაცია
- [დემონი](/ka/sd/realtime/#daemon) -- alert-ებიანი ფონური მონიტორინგი

---

## Email Alert-ები {#email}

SD-ს შეუძლია email შეტყობინებები გაგზავნოს საფრთხეების გამოვლენისას, სკანირებების დასრულებისას ან კრიტიკული მოვლენებისას. Email alert-ები webhook-ებს ავსებს გარემოებებში, სადაც email ძირითადი საკომუნიკაციო არხია, ან მე-ცვლაზე მყოფ პერსონალზე გასასვლელად.

### გამოყენება

```bash
sd email-alert <SUBCOMMAND> [OPTIONS]
```

#### ქვე-ბრძანებები

| ქვე-ბრძანება | აღწერა |
|------------|-------------|
| `configure` | SMTP სერვერისა და მიმღების პარამეტრების დაყენება |
| `test` | კონფიგურაციის შესამოწმებელი ტესტ-email-ის გაგზავნა |
| `send` | Alert email-ის ხელით გაგზავნა |
| `status` | Email კონფიგურაციის მიმდინარე სტატუსის ჩვენება |

### Email-ის კონფიგურაცია

#### ინტერაქტიული კონფიგურაცია

```bash
sd email-alert configure
```

ინტერაქტიული ოსტატი ამ მონაცემებს ითხოვს:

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

#### ბრძანებ-ხაზის კონფიგურაცია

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

#### კონფიგურაციის ფაილი

Email პარამეტრები `~/.sd/config.toml`-ში ინახება:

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
Gmail-ისთვის ანგარიშის პაროლის ნაცვლად App Password-ის გამოყენება. App Password-ის გენერირებისთვის Google Account > Security > 2-Step Verification > App passwords-ზე გადასვლა.
:::

### Email-ის ტესტირება

კონფიგურაციის შესამოწმებლად ტესტ-email-ის გაგზავნა:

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

### ხელით Alert-ების გაგზავნა

Alert email-ის ხელით გაშვება (ინტეგრაციების ტესტირებისთვის ან დასკვნების გადაგზავნისთვის სასარგებლო):

```bash
# კონკრეტულ ფაილზე alert-ის გაგზავნა
sd email-alert send --file /tmp/suspicious_file --severity malicious \
  --message "Found during incident response investigation"

# სკანირების შეჯამების გაგზავნა
sd email-alert send --scan-report /tmp/scan-results.json
```

### Email-ის შინაარსი

#### საფრთხის გამოვლენის Email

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

#### სკანირების შეჯამების Email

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

### მხარდაჭერილი მოვლენები

| მოვლენა | ნაგულისხმევად ჩართული | აღწერა |
|-------|-----------------|-------------|
| `threat_detected` | კი | მავნე ან საეჭვო ფაილი ნაპოვნია |
| `ransomware_alert` | კი | გამოსასყიდ-ქცევა გამოვლინდა |
| `scan_completed` | არა | სკანის სამუშაო დასრულდა (მხოლოდ საფრთხეების პოვნისას) |
| `update_completed` | არა | სიგნატურ-განახლება დასრულდა |
| `update_failed` | კი | სიგნატურ-განახლება წარუმატებელი |
| `daemon_error` | კი | დემონი კრიტიკულ შეცდომას წააწყდა |

email-ების გამომწვევი მოვლენების კონფიგურაცია:

```toml
[email]
events = ["threat_detected", "ransomware_alert", "daemon_error"]
```

### Rate Limiting

დიდი განადგურებების დროს email-ის გადაფენვის თავიდან ასაცილებლად:

```toml
[email.rate_limit]
max_per_hour = 10            # Maximum emails per hour
digest_mode = true           # Batch multiple alerts into a single email
digest_interval_mins = 15    # Digest batch window
```

`digest_mode`-ის ჩართვისას digest-ის ინტერვალის ფარგლებში alert-ები ინდივიდუალური შეტყობინებების გაგზავნის ნაცვლად ერთ შეჯამებულ email-ში გაერთიანდება.

### სტატუსის შემოწმება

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

### შემდეგი ნაბიჯები

- [Webhook Alert-ები](#webhook) -- რეალურ დროში webhook შეტყობინებები
- [დაგეგმილი სკანირებები](#schedule) -- განმეორებადი სკანების ავტომატიზება
- [საფრთხეზე რეაგირება](/ka/sd/quarantine/#remediation) -- ავტომატური remediation პოლიტიკები
- [დემონი](/ka/sd/realtime/#daemon) -- alert-ებიანი ფონური დაცვა

---

## დაგეგმილი სკანირებები {#schedule}

`sd schedule` ბრძანება განსაზღვრულ ინტერვალებში გაშვებადი განმეორებადი სკანის სამუშაოებს მართავს. დაგეგმილი სკანირებები რეალურ დროში მონიტორინგს ავსებს მითითებული დირექტორიების პერიოდული სრული სკანირების გზით, მონიტორინგის არაქტიურობის პერიოდში შეუნიშნავი ან შემოტანილი საფრთხეების დასაჭერად.

### გამოყენება

```bash
sd schedule <SUBCOMMAND> [OPTIONS]
```

#### ქვე-ბრძანებები

| ქვე-ბრძანება | აღწერა |
|------------|-------------|
| `add` | ახალი დაგეგმილი სკანის სამუშაოს შექმნა |
| `remove` | დაგეგმილი სკანის სამუშაოს ამოღება |
| `list` | ყველა დაგეგმილი სკანის სამუშაოს ჩამოთვლა |
| `status` | ბოლო და მომავალი გაშვების ჩათვლით დაგეგმილი სამუშაოების სტატუსის ჩვენება |
| `run` | დაგეგმილი სამუშაოს ხელით მყისიერი გაშვება |

### დაგეგმილი სკანის დამატება

```bash
sd schedule add <PATH> [OPTIONS]
```

| ნიშანი | მოკლე | ნაგულისხმევი | აღწერა |
|------|-------|---------|-------------|
| `--frequency` | `-f` | `daily` | სკანის სიხშირე: `hourly`, `4h`, `12h`, `daily`, `weekly` |
| `--name` | `-n` | ავტო-გენერირება | ამ სამუშაოს ადამიანისთვის-წასაკითხი სახელი |
| `--recursive` | `-r` | `true` | დირექტორიების რეკურსიული სკანირება |
| `--auto-quarantine` | `-q` | `false` | გამოვლენილი საფრთხეების კარანტინიზება |
| `--exclude` | `-e` | | გამოსართავი glob შაბლონები (განმეორებადი) |
| `--notify` | | `true` | გამოვლენისას alert-ების გაგზავნა |
| `--time` | `-t` | შემთხვევითი | სასურველი დაწყების დრო (HH:MM, 24-საათიანი ფორმატი) |
| `--day` | `-d` | `monday` | კვირის დღე ყოველკვირეული სკანებისთვის |

#### სიხშირის პარამეტრები

| სიხშირე | ინტერვალი | გამოყენების შემთხვევა |
|-----------|----------|----------|
| `hourly` | ყოველ 60 წუთში | მაღალი-რისკის დირექტორიები (uploads, temp) |
| `4h` | ყოველ 4 საათში | გაზიარებული დირექტორიები, ვებ-root-ები |
| `12h` | ყოველ 12 საათში | მომხმარებლის სახლის დირექტორიები |
| `daily` | ყოველ 24 საათში | ზოგადი-დანიშნულების სრული სკანირებები |
| `weekly` | ყოველ 7 დღეში | დაბალ-რისკის არქივები, backup-ის შემოწმება |

#### მაგალითები

```bash
# სახლის დირექტორიების ყოველდღიური სკანი
sd schedule add /home --frequency daily --name "home-daily"

# Upload დირექტორიის ყოველსაათური სკანი ავტო-კარანტინიზებით
sd schedule add /var/www/uploads --frequency hourly --auto-quarantine \
  --name "uploads-hourly"

# დიდი მედია-ფაილების გამოსავლელი ყოველკვირეული სრული სკანი
sd schedule add / --frequency weekly --name "full-weekly" \
  --exclude "*.iso" --exclude "*.vmdk" --exclude "/proc/*" --exclude "/sys/*"

# Temp დირექტორიების 4-საათიანი სკანი
sd schedule add /tmp --frequency 4h --auto-quarantine --name "tmp-4h"

# კონკრეტულ დროს ყოველდღიური სკანი
sd schedule add /home --frequency daily --time 02:00 --name "home-nightly"

# კვირას ყოველკვირეული სკანი
sd schedule add /var/www --frequency weekly --day sunday --time 03:00 \
  --name "webroot-weekly"
```

### დაგეგმილი სკანების ჩამოთვლა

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

### სამუშაოს სტატუსის შემოწმება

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

კონკრეტული სამუშაოს დეტალური სტატუსი:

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

### დაგეგმილი სკანების ამოღება

```bash
# სახელის მიხედვით ამოღება
sd schedule remove home-daily

# ყველა დაგეგმილი სკანის ამოღება
sd schedule remove --all
```

### სკანის ხელით გაშვება

დაგეგმილი სამუშაოს შემდეგ ინტერვალის მოლოდინის გარეშე მყისიერად გაშვება:

```bash
sd schedule run home-daily
```

ეს სკანს ყველა კონფიგურირებული პარამეტრით (კარანტინი, გამორიცხვები, შეტყობინებები) ახდენს და სამუშაოს ბოლო-გაშვების timestamp-ს ახლავს.

### დაგეგმვის მუშაობა

SD სისტემ-cron-ის ნაცვლად შიდა დამგეგმავს იყენებს. დამგეგმავი დემონ-პროცესის ნაწილად მუშაობს:

```
sd daemon start
  └── Scheduler thread
        ├── Check job intervals every 60 seconds
        ├── Launch scan jobs when interval elapsed
        ├── Serialize results to ~/.sd/schedule/
        └── Send notifications on completion
```

::: warning
დაგეგმილი სკანირებები მხოლოდ დემონის აქტიურობისას სრულდება. დემონის გაჩერებისას გამოტოვებული სკანირებები დემონის შემდეგი გაშვებისას სრულდება. მუდმივი დაგეგმვისთვის `sd daemon start`-ის გამოყენება.
:::

### კონფიგურაციის ფაილი

დაგეგმილი სამუშაოები `~/.sd/schedule.json`-ში ინახება და `config.toml`-შიც შეიძლება განისაზღვროს:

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

### სკანირების ანგარიშები

ყოველი დაგეგმილი სკანირება `~/.sd/reports/`-ში შენახულ ანგარიშს წარმოქმნის:

```bash
# სამუშაოს ბოლო ანგარიშის ნახვა
sd schedule report home-daily

# ანგარიშის JSON-ად ექსპორტი
sd schedule report home-daily --json > report.json

# ყველა ანგარიშის ჩამოთვლა
sd schedule report --list
```

::: tip
ავტომატური ანგარიშებისთვის დაგეგმილი სკანირებების email alert-ებთან კომბინირება. ყოველი დაგეგმილი სკანის შემდეგ შეჯამების მისაღებად `scan_completed` email მოვლენებში კონფიგურაცია.
:::

### შემდეგი ნაბიჯები

- [Webhook Alert-ები](#webhook) -- დაგეგმილი სკანების საფრთხეების პოვნისას შეტყობინება
- [Email Alert-ები](#email) -- დაგეგმილი სკანების email ანგარიშები
- [დემონი](/ka/sd/realtime/#daemon) -- დაგეგმილი სკანის შესასრულებლად საჭირო
- [საფრთხეზე რეაგირება](/ka/sd/quarantine/#remediation) -- საფრთხეების პოვნისას მოქმედების კონფიგურაცია
