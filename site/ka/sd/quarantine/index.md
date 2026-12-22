---
title: კარანტინის მართვა
description: "კარანტინიზებული საფრთხეების მართვა AES-256-GCM დაშიფრული ვოლტით, ფაილების აღდგენა და კარანტინის სტატისტიკის გადახედვა."
---
# კარანტინის მართვა

SD-ის საფრთხის გამოვლენისას ფაილი დაშიფრულ კარანტინის ვოლტში შეიძლება იზოლირდეს. კარანტინიზებული ფაილები AES-256-GCM-ით დაშიფრულია, გადარქმეულია და უსაფრთხო დირექტორიაში გადასულია, სადაც მათი შემთხვევით შესრულება შეუძლებელია. სასამართლო ანალიზისთვის ყველა ორიგინალი მეტამონაცემი ინახება.

## კარანტინის მუშაობის პრინციპი

```
Threat detected
  1. Generate random AES-256-GCM key
  2. Encrypt file contents
  3. Store encrypted blob in vault.bin
  4. Save metadata (original path, hash, detection info) as JSON
  5. Delete original file from disk
  6. Log quarantine event
```

კარანტინის ვოლტი `~/.sd/quarantine/`-ში ინახება:

```
~/.sd/quarantine/
  vault.bin                    # Encrypted file store (append-only)
  index.json                   # Quarantine index with metadata
  entries/
    a1b2c3d4.json             # Per-entry metadata
    e5f6g7h8.json
```

ყოველი კარანტინის ჩანაწერი შეიცავს:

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
კარანტინის ვოლტი authenticated დაშიფვრას (AES-256-GCM) იყენებს. ეს კარანტინიზებული მავნე პროგრამის შემთხვევით შესრულებასა და მტკიცებულებებში გაყალბებას ხელს უშლის.
:::

## კარანტინიზებული ფაილების ჩამოთვლა

```bash
sd quarantine list [OPTIONS]
```

| ნიშანი | მოკლე | ნაგულისხმევი | აღწერა |
|------|-------|---------|-------------|
| `--json` | | `false` | JSON სახით გამოტანა |
| `--sort` | `-s` | `date` | დალაგება: `date`, `name`, `size`, `severity` |
| `--filter` | `-f` | | სიმძიმის მიხედვით ფილტრი: `malicious`, `suspicious` |
| `--limit` | `-n` | ყველა | ჩვენებადი მაქსიმალური ჩანაწერები |

### მაგალითი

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

## ფაილების აღდგენა

კარანტინიზებული ფაილის ორიგინალ ადგილმდებარეობაში ან მითითებულ გზაზე აღდგენა:

```bash
sd quarantine restore <ID> [OPTIONS]
```

| ნიშანი | მოკლე | ნაგულისხმევი | აღწერა |
|------|-------|---------|-------------|
| `--to` | `-t` | ორიგინალი გზა | სხვა ადგილმდებარეობაში აღდგენა |
| `--force` | `-f` | `false` | გამოყენება, თუ destination არსებობს |

::: warning
კარანტინიზებული ფაილის აღდგენა ცნობილ-მავნე ან საეჭვო ფაილს disk-ზე უბრუნებს. ფაილები მხოლოდ false positive-ების დადასტურებისას ან იზოლირებულ გარემოში ანალიზისთვის აღადგინეთ.
:::

### მაგალითები

```bash
# ორიგინალ ადგილმდებარეობაში აღდგენა
sd quarantine restore a1b2c3d4

# ანალიზისთვის კონკრეტულ დირექტორიაში აღდგენა
sd quarantine restore a1b2c3d4 --to /tmp/analysis/

# Destination-ში ფაილის არსებობის შემთხვევაში გადაწერა
sd quarantine restore a1b2c3d4 --to /tmp/analysis/ --force
```

## კარანტინიზებული ფაილების წაშლა

კარანტინის ჩანაწერების სამუდამო წაშლა:

```bash
# ერთი ჩანაწერის წაშლა
sd quarantine delete <ID>

# ყველა ჩანაწერის წაშლა
sd quarantine delete-all

# 30 დღეზე ძველი ჩანაწერების წაშლა
sd quarantine delete --older-than 30d

# კონკრეტული სიმძიმის ყველა ჩანაწერის წაშლა
sd quarantine delete --filter malicious
```

წაშლისას დაშიფრული მონაცემები ვოლტიდან ამოღებამდე ნოლებით გადაიწერება.

::: warning
წაშლა სამუდამოა. წაშლის შემდეგ დაშიფრული ფაილ-მონაცემები და მეტამონაცემები აღდგენადი არ არის. წაშლამდე ჩანაწერების არქივირებისთვის ექსპორტი გაიაზრეთ.
:::

## კარანტინის სტატისტიკა

კარანტინის ვოლტის შეჯამებული სტატისტიკის ნახვა:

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

## ავტომატური კარანტინიზება

სკანირებისა ან მონიტორინგის დროს ავტომატური კარანტინიზების ჩართვა:

```bash
# ავტო-კარანტინიზებით სკანირება
sd scan /tmp --auto-quarantine

# ავტო-კარანტინიზებით მონიტორინგი
sd monitor --auto-quarantine /home /tmp

# ავტო-კარანტინიზებით დემონი
sd daemon start --auto-quarantine
```

ან ნაგულისხმევ პოლიტიკად დაყენება:

```toml
[policy]
on_malicious = "quarantine"
on_suspicious = "report"
```

## კარანტინის მონაცემების ექსპორტი

კარანტინის მეტამონაცემების ანგარიშგებისთვის ან SIEM ინტეგრაციისთვის ექსპორტი:

```bash
# ყველა მეტამონაცემის JSON-ად ექსპორტი
sd quarantine list --json > quarantine_report.json

# სტატისტიკის JSON-ად ექსპორტი
sd quarantine stats --json > quarantine_stats.json
```

## შემდეგი ნაბიჯები

- [საფრთხეზე რეაგირება](#remediation) -- კარანტინის გარდა პასუხის პოლიტიკის კონფიგურაცია
- [ფაილ-მონიტორინგი](/ka/sd/realtime/#monitor) -- ავტო-კარანტინიზებით რეალურ დროში დაცვა
- [Webhook Alert-ები](/ka/sd/alerts/#webhook) -- ფაილების კარანტინიზებისას შეტყობინება
- [საფრთხის ინტელექტი](/ka/sd/signatures/) -- სიგნატურების მონაცემთა ბაზის მიმოხილვა

---

## საფრთხეზე რეაგირება {#remediation}

SD-ის remediation ძრავა ავტომატური საფრთხის პასუხს მარტო გამოვლენის გარდა გვთავაზობს. საფრთხის იდენტიფიცირებისას ძრავა კონფიგურირებული პოლიტიკის მიხედვით ჟურნალირებიდან სრულ ქსელ-იზოლაციამდე დიფერენცირებულ მოქმედებებს ახდენს.

### პასუხის ტიპები

| მოქმედება | აღწერა | შექცევადი | Root საჭიროა |
|--------|-------------|-----------|--------------|
| **ანგარიში** | გამოვლენის ჟურნალირება და გაგრძელება. ფაილზე მოქმედება არ ხდება. | N/A | არა |
| **კარანტინი** | ფაილის დაშიფვრა და კარანტინის ვოლტში გადატანა. | კი | არა |
| **ბლოკი** | fanotify-ით ფაილ-წვდომის/შესრულების უარყოფა (მხოლოდ Linux რეალური დრო). | კი | კი |
| **Kill** | მავნე ფაილის შემქმნელი ან მომხმარებელი პროცესის შეწყვეტა. | არა | კი |
| **წმენდა** | ორიგინალის შენარჩუნებით ფაილიდან მავნე შინაარსის ამოღება (მაგ., macro-ების ამოღება Office-ის დოკუმენტებიდან). | ნაწილობრივ | არა |
| **წაშლა** | მავნე ფაილის disk-დან სამუდამო წაშლა. | არა | არა |
| **იზოლაცია** | firewall წესებით მანქანის ყველა ქსელ-წვდომის ბლოკვა. | კი | კი |
| **Blocklist** | ფაილ-ჰეშის ლოკალურ blocklist-ში დამატება მომავალი სკანებისთვის. | კი | არა |

### პოლიტიკის კონფიგურაცია

#### sd policy ბრძანებების გამოყენება

```bash
# მიმდინარე პოლიტიკის ჩვენება
sd policy show

# მავნე გამოვლენებისთვის პოლიტიკის დაყენება
sd policy set on_malicious quarantine

# საეჭვო გამოვლენებისთვის პოლიტიკის დაყენება
sd policy set on_suspicious report

# ნაგულისხმევ მნიშვნელობებზე დაბრუნება
sd policy reset
```

#### გამოტანის მაგალითი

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

#### კონფიგურაციის ფაილი

`~/.sd/config.toml`-ში პოლიტიკების დაყენება:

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
`on_malicious` და `on_suspicious` პოლიტიკები სხვადასხვა მოქმედებების ნაკრებს იღებს. `kill` და `delete` მსგავსი დამანგრეველი მოქმედებები მხოლოდ `on_malicious`-ისთვისაა ხელმისაწვდომი.
:::

### Persistence-ის წმენდა

`clean_persistence`-ის ჩართვისას SD მავნე პროგრამის დაინსტალირებულ persistence მექანიზმებს ეძებს და შლის. ეს საფრთხის კარანტინიზების ან წაშლის შემდეგ ავტომატურად სრულდება.

#### Linux-ის Persistence წერტილები

| ადგილმდებარეობა | ტექნიკა | სარემედიაციო მოქმედება |
|----------|-----------|----------------|
| `/etc/cron.d/`, `/var/spool/cron/` | Cron job-ები | მავნე cron ჩანაწერების ამოღება |
| `/etc/systemd/system/` | systemd სერვისები | მავნე unit-ების გამორთვა და ამოღება |
| `~/.config/systemd/user/` | მომხმარებლის systemd სერვისები | გამორთვა და ამოღება |
| `~/.bashrc`, `~/.profile` | Shell RC ინჟექცია | ინჟიცირებული სტრიქონების ამოღება |
| `~/.ssh/authorized_keys` | SSH backdoor გასაღებები | არაავტორიზებული გასაღებების ამოღება |
| `/etc/ld.so.preload` | LD_PRELOAD გატაცება | მავნე preload ჩანაწერების ამოღება |
| `/etc/init.d/` | SysV init სკრიპტები | მავნე სკრიპტების ამოღება |

#### macOS-ის Persistence წერტილები

| ადგილმდებარეობა | ტექნიკა | სარემედიაციო მოქმედება |
|----------|-----------|----------------|
| `~/Library/LaunchAgents/` | LaunchAgent plist-ები | გამოტვირთვა და ამოღება |
| `/Library/LaunchDaemons/` | LaunchDaemon plist-ები | გამოტვირთვა და ამოღება |
| `~/Library/Application Support/` | Login items | მავნე ელემენტების ამოღება |
| `/Library/StartupItems/` | Startup items | ამოღება |
| `~/.zshrc`, `~/.bash_profile` | Shell RC ინჟექცია | ინჟიცირებული სტრიქონების ამოღება |
| Keychain | Keychain ბოროტად გამოყენება | Alert (ავტო-წმენდა არ ხდება) |

#### Windows-ის Persistence წერტილები

| ადგილმდებარეობა | ტექნიკა | სარემედიაციო მოქმედება |
|----------|-----------|----------------|
| `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` | Registry Run გასაღებები | მავნე მნიშვნელობების ამოღება |
| `HKLM\SYSTEM\CurrentControlSet\Services` | მავნე სერვისები | გაჩერება, გამორთვა და ამოღება |
| `Startup` საქაღალდე | Startup მალმაჩვენებლები | მავნე მალმაჩვენებლების ამოღება |
| Task Scheduler | დაგეგმილი დავალებები | მავნე დავალებების წაშლა |
| WMI Subscriptions | WMI event consumers | მავნე subscription-ების ამოღება |

::: warning
Persistence-ის წმენდა სისტემის კონფიგ-ფაილებსა და რეესტრის ჩანაწერებს ცვლის. ყოველი ოპერაციის შემდეგ `~/.sd/remediation.log`-ში წმენდის ჟურნალი გადაიხედეთ, მხოლოდ მავნე ჩანაწერების ამოღების დასადასტურებლად.
:::

### ქსელ-იზოლაცია

კრიტიკული საფრთხეებისთვის (აქტიური გამოსასყიდი, მონაცემების ექსფილტრაცია) SD მანქანას ქსელიდან გამოჰყოფს:

#### Linux (iptables)

```bash
# SD ამ წესებს იზოლაციისას ავტომატურად ამატებს
iptables -I OUTPUT -j DROP
iptables -I INPUT -j DROP
iptables -I OUTPUT -d 127.0.0.1 -j ACCEPT
iptables -I INPUT -s 127.0.0.1 -j ACCEPT
```

#### macOS (pf)

```bash
# SD pf წესებს კონფიგურირებს
echo "block all" | pfctl -f -
echo "pass on lo0" | pfctl -f -
pfctl -e
```

იზოლაციის მოხსნა:

```bash
sd isolate lift
```

::: warning
ქსელ-იზოლაცია SSH-ის ჩათვლით ყველა ქსელ-ტრაფიკს ბლოკავს. ავტომატური ქსელ-იზოლაციის ჩართვამდე ფიზიკური ან out-of-band კონსოლ-წვდომა უზრუნველყავით.
:::

### Remediation ჟურნალი

ყველა სარემედიაციო მოქმედება `~/.sd/remediation.log`-ში ჟურნალდება:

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

### მაგალითები

```bash
# სერვერებისთვის აგრესიული პოლიტიკის დაყენება
sd policy set on_malicious kill
sd policy set on_suspicious quarantine

# სამუშაო სადგურებისთვის კონსერვატიული პოლიტიკის დაყენება
sd policy set on_malicious quarantine
sd policy set on_suspicious report

# ექსპლიციტური remediation-ით სკანირება
sd scan /tmp --on-malicious delete --on-suspicious quarantine

# ქსელ-იზოლაციის შემოწმება და მოხსნა
sd isolate status
sd isolate lift

# Remediation ისტორიის ნახვა
sd remediation log --last 50
sd remediation log --json > remediation_export.json
```

### შემდეგი ნაბიჯები

- [კარანტინის მართვა](/ka/sd/quarantine/) -- კარანტინიზებული ფაილების მართვა
- [გამოსასყიდი პროგრამის დაცვა](/ka/sd/realtime/#ransomware) -- სპეციალიზებული გამოსასყიდ-პასუხი
- [Webhook Alert-ები](/ka/sd/alerts/#webhook) -- სარემედიაციო მოქმედებებზე შეტყობინება
- [Email Alert-ები](/ka/sd/alerts/#email) -- საფრთხეების email შეტყობინებები
