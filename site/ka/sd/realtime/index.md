---
title: რეალურ დროში დაცვა
---

# რეალურ დროში დაცვა

---

## ფაილ-მონიტორინგი {#monitor}

`sd monitor` ბრძანება დირექტორიებს ფაილ-სისტემის აქტივობაზე ადევნებს და ახლებ ან შეცვლილ ფაილებს რეალურ დროში სკანირებს. ეს მავნე პროგრამის disk-ზე დაჯდომისთანავე, შესრულებამდე, დაჭერის მთავარი გზაა.

### გამოყენება

```bash
sd monitor [OPTIONS] [PATHS...]
```

გზების მითითების გარეშე `sd monitor` მიმდინარე სამუშაო დირექტორიას ადევნებს.

### პარამეტრები

| ნიშანი | მოკლე | ნაგულისხმევი | აღწერა |
|------|-------|---------|-------------|
| `--recursive` | `-r` | `true` | დირექტორიების რეკურსიული ადევნება |
| `--block` | `-b` | `false` | ფაილის შესრულების ბლოკვა სკანის დასრულებამდე (მხოლოდ Linux) |
| `--daemon` | `-d` | `false` | ფონური დემონ-პროცესად გაშვება |
| `--pid-file` | | | PID-ის მითითებულ ფაილში ჩაწერა (გულისხმობს `--daemon`-ს) |
| `--exclude` | `-e` | | გამოსართავი glob შაბლონები (განმეორებადი) |
| `--log-file` | | | ჟურნალის stderr-ის ნაცვლად ფაილში ჩაწერა |
| `--auto-quarantine` | `-q` | `false` | გამოვლენილი საფრთხეების ავტომატური კარანტინიზება |
| `--events` | | ყველა | ასადევნებელი მოვლენების მძიმე-გამყოფი სია |
| `--json` | | `false` | მოვლენების JSON ხაზებად გამოტანა |

### პლატფორმის მექანიზმები

SD ყოველ პლატფორმაზე ხელმისაწვდომ ყველაზე ეფექტიანი ფაილ-სისტემის API-ს იყენებს:

| პლატფორმა | API | შესაძლებლობები |
|----------|-----|-------------|
| **Linux** | fanotify (ბირთვი 5.1+) | სისტემ-მასშტაბიანი მონიტორინგი, შესრულების პერმისიის კონტროლი, file descriptor passthrough |
| **Linux (fallback)** | inotify | დირექტორიაზე watches, blocking მხარდაჭერის გარეშე |
| **macOS** | FSEvents | დაბალ-latency რეკურსიული მონიტორინგი, ისტორიული მოვლენის ხელახლა-გაშვება |
| **Windows** | ReadDirectoryChangesW | დირექტორიაზე ასინქრონული მონიტორინგი completion ports-ით |

::: tip
Linux-ზე `sd monitor`-ს fanotify-ის გამოყენებისთვის `CAP_SYS_ADMIN` (ან root) სჭირდება. მიუწვდომლობისას ის ავტომატურად გაფრთხილებით inotify-ზე გადადის.
:::

### მონიტორინგის მოვლენები

შემდეგი ფაილ-სისტემის მოვლენები სკანს ააქტიურებს:

| მოვლენა | აღწერა | პლატფორმები |
|-------|-------------|-----------|
| `Create` | ახალი ფაილი იქმნება | ყველა |
| `Modify` | ფაილის შინაარსი იწერება | ყველა |
| `CloseWrite` | ფაილი ჩაწერის შემდეგ იხურება (ნაწილობრივ სკანს ხელს უშლის) | Linux |
| `Delete` | ფაილი იშლება | ყველა |
| `Rename` | ფაილი გადარქმეული ან გადატანილია | ყველა |
| `Open` | ფაილი წასაკითხად იხსნება | Linux (fanotify) |
| `Execute` | ფაილი შესასრულებლად გამზადებულია | Linux (fanotify) |

სკანების გამომწვევი მოვლენების `--events`-ით ფილტრაცია:

```bash
# მხოლოდ ახალი ფაილებისა და ცვლილებების სკანირება
sd monitor --events Create,CloseWrite /home
```

### Blocking რეჟიმი

Linux-ზე fanotify-ით `--block` `FAN_OPEN_EXEC_PERM` რეჟიმს ჩართავს. ამ რეჟიმში ბირთვი SD-ის განაჩენის დაბრუნებამდე პროცესის შესრულებას ჩერდება:

```bash
sudo sd monitor --block /usr/local/bin /tmp
```

::: warning
Blocking რეჟიმი მონიტორინგის გზებში ყოველ პროგრამის გაშვებას latency-ს ამატებს. გამოიყენეთ მხოლოდ მაღალი-რისკის დირექტორიებზე, `/tmp` ან ჩამოტვირთვის საქაღალდეებზე, სისტემ-მასშტაბიანი გზების `/usr` ან `/lib`-ის ნაცვლად.
:::

Blocking რეჟიმში საფრთხის გამოვლენისას:

1. ბირთვის მიერ ფაილის გახსნა/შესრულება **უარყოფილია**
2. მოვლენა `BLOCKED` განაჩენით ჟურნალდება
3. `--auto-quarantine`-ის დაყენებისას ფაილი კარანტინის ვოლტში გადადის

### Daemon რეჟიმი

ტერმინალიდან მონიტორის გამოყოფისთვის `--daemon`-ის გამოყენება:

```bash
sd monitor --daemon --pid-file /var/run/sd-monitor.pid /home /tmp /var/www
```

`SIGTERM`-ის გაგზავნით დემონის გაჩერება:

```bash
kill $(cat /var/run/sd-monitor.pid)
```

ან daemon manager-ით გაშვებისას `sd daemon stop`-ის გამოყენება. დეტალებისთვის იხილეთ [დემონი](#daemon).

### მაგალითები

```bash
# სახლის და tmp დირექტორიების ადევნება
sd monitor /home /tmp

# ავტომატური კარანტინიზებით ადევნება
sd monitor --auto-quarantine /home/downloads

# Linux-ზე blocking-რეჟიმი მგრძნობიარე დირექტორიაზე
sudo sd monitor --block --auto-quarantine /tmp

# Build არტეფაქტებისა და node_modules-ის გამორიცხვა
sd monitor -e "*.o" -e "node_modules/**" /home/dev/projects

# JSON ჟურნალებით დემონად გაშვება
sd monitor --daemon --json --log-file /var/log/sd-monitor.json /home

# კონკრეტული მოვლენებით მონიტორინგი
sd monitor --events Create,Modify,Rename /var/www
```

### JSON გამოტანა

`--json`-ის ჩართვისას ყოველი მოვლენა ერთ JSON ხაზს წარმოქმნის:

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

### შემდეგი ნაბიჯები

- [დემონი](#daemon) -- მონიტორინგის მართული ფონური სერვისად გაშვება
- [გამოსასყიდი პროგრამის დაცვა](#ransomware) -- სპეციალიზებული გამოსასყიდ-ქცევის გამოვლენა
- [კარანტინის მართვა](/ka/sd/quarantine/) -- კარანტინიზებული ფაილების მართვა
- [საფრთხეზე რეაგირება](/ka/sd/quarantine/#remediation) -- ავტომატური პასუხის პოლიტიკის კონფიგურაცია

---

## დემონ-პროცესი {#daemon}

`sd daemon` ბრძანება SD-ს გრძელვადიანი ფონური პროცესად იწყებს, რომელიც რეალურ დროში ფაილ-მონიტორინგს სიგნატურების ავტომატურ განახლებებთან აერთიანებს. ეს SD-ის სერვერებსა და სამუშაო სადგურებზე გაშვების რეკომენდებული გზაა, რომლებსაც მუდმივი დაცვა სჭირდება.

### გამოყენება

```bash
sd daemon [SUBCOMMAND] [OPTIONS]
```

#### ქვე-ბრძანებები

| ქვე-ბრძანება | აღწერა |
|------------|-------------|
| `start` | დემონის გაშვება (ნაგულისხმევი, ქვე-ბრძანების გარეშე) |
| `stop` | გაშვებული დემონის გაჩერება |
| `restart` | დემონის გაჩერება და გადაშვება |
| `status` | დემონის სტატუსის და სტატისტიკის ჩვენება |

### პარამეტრები (start)

| ნიშანი | მოკლე | ნაგულისხმევი | აღწერა |
|------|-------|---------|-------------|
| `--watch` | `-w` | `/home,/tmp` | მისათვალთვალებელი გზების მძიმე-გამყოფი სია |
| `--update-hours` | `-u` | `6` | სიგნატურების ავტომატური განახლების ინტერვალი საათებში |
| `--no-update` | | `false` | სიგნატურების ავტომატური განახლებების გამორთვა |
| `--block` | `-b` | `false` | blocking რეჟიმის ჩართვა (Linux fanotify) |
| `--auto-quarantine` | `-q` | `false` | საფრთხეების ავტომატური კარანტინიზება |
| `--pid-file` | | `~/.sd/sd.pid` | PID ფაილის ადგილმდებარეობა |
| `--log-file` | | `~/.sd/daemon.log` | ჟურნალის ფაილის ადგილმდებარეობა |
| `--log-level` | `-l` | `info` | ჟურნალის მოცულობა: `trace`, `debug`, `info`, `warn`, `error` |
| `--config` | `-c` | `~/.sd/config.toml` | კონფიგურაციის ფაილის გზა |

### დემონის მიერ მართული სისტემები

გაშვებისას `sd daemon` ორ ქვე-სისტემას იწყებს:

1. **ფაილ-მონიტორი** -- კონფიგურირებულ გზებს ფაილ-სისტემის მოვლენებზე აკვირდება და ახლებ ან შეცვლილ ფაილებს სკანირებს. `sd monitor`-ის იმავე გზებით გაშვების ეკვივალენტი.
2. **განახლების დამგეგმავი** -- პერიოდულად ახალ საფრთხის სიგნატურებს (ჰეშ-მონაცემთა ბაზები, YARA წესები, IOC feed-ები) ამოწმებს და ჩამოტვირთავს. კონფიგურირებული ინტერვალით `sd update`-ის გაშვების ეკვივალენტი.

### ნაგულისხმევი მონიტორინგის გზები

`--watch`-ის მითითების გარეშე დემონი ამ გზებს ადევნებს:

| პლატფორმა | ნაგულისხმევი გზები |
|----------|--------------|
| Linux | `/home`, `/tmp` |
| macOS | `/Users`, `/tmp`, `/private/tmp` |
| Windows | `C:\Users`, `C:\Windows\Temp` |

ამ ნაგულისხმევის გადაკეთება კონფიგის ფაილში ან `--watch`-ით:

```bash
sd daemon start --watch /home,/tmp,/var/www,/opt
```

### სტატუსის შემოწმება

დემონის მდგომარეობის სანახავად `sd daemon status`-ის (ან შემოკლებული `sd status`-ის) გამოყენება:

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

### systemd ინტეგრაცია (Linux)

ავტომატური გაშვებისთვის systemd სერვისის შექმნა:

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
fanotify blocking რეჟიმისთვის დემონს root სჭირდება. არა-blocking მონიტორინგისთვის მის გაშვება შეიძლება მიმდევნებელ გზებზე წვდომის მქონე არა-პრივილეგირებულ მომხმარებლად.
:::

### launchd ინტეგრაცია (macOS)

launch daemon plist-ის შექმნა `/Library/LaunchDaemons/com.sylvode.sd.plist`-ზე:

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

### სიგნალები

| სიგნალი | ქცევა |
|--------|----------|
| `SIGHUP` | სრული გადაშვების გარეშე კონფიგურაციის გადატვირთვა და watches-ის გადაშვება |
| `SIGTERM` | გრაციოზული shutdown -- მიმდინარე სკანის დასრულება, ჟურნალების flush |
| `SIGINT` | `SIGTERM`-ის ანალოგი |
| `SIGUSR1` | მყისიერი სიგნატურების განახლების გაშვება |

```bash
# მყისიერი განახლების გაძალება
kill -USR1 $(cat ~/.sd/sd.pid)
```

### მაგალითები

```bash
# ნაგულისხმევი პარამეტრებით დემონის გაშვება
sd daemon start

# მომხმარებლის watch გზებითა და 4-საათიანი განახლების ციკლით გაშვება
sd daemon start --watch /home,/tmp,/var/www --update-hours 4

# blocking რეჟიმითა და ავტო-კარანტინიზებით გაშვება
sudo sd daemon start --block --auto-quarantine

# დემონის სტატუსის შემოწმება
sd status

# დემონის გადაშვება
sd daemon restart

# დემონის გაჩერება
sd daemon stop
```

::: warning
დემონის გაჩერება ყველა რეალურ დროში დაცვას გამორთავს. დემონის გაჩერებისას ფაილ-სისტემის მოვლენები რეტროაქტიულად არ სკანირდება.
:::

### შემდეგი ნაბიჯები

- [ფაილ-მონიტორინგი](#monitor) -- მონიტორინგის დეტალური კონფიგურაცია
- [გამოსასყიდი პროგრამის დაცვა](#ransomware) -- ქცევითი გამოსასყიდ-გამოვლენა
- [სიგნატურების განახლება](/ka/sd/signatures/#update) -- ხელით სიგნატურების განახლება
- [Webhook Alert-ები](/ka/sd/alerts/#webhook) -- საფრთხეების პოვნისას შეტყობინება

---

## გამოსასყიდი პროგრამის დაცვა {#ransomware}

SD შეიცავს გამოსასყიდი პროგრამის ქცევის რეალურ დროში გამომსაზღვრელ გამოძიებულ `RansomwareDetector` ძრავას. სიგნატურა-ზე დაფუძნებული გამოვლენისგან განსხვავებით, რომელიც ცნობილ ნიმუშებს საჭიროებს, გამოსასყიდ-დეტექტორი ქცევით ევრისტიკებს ფაილების დაშიფვრის დასრულებამდე zero-day გამოსასყიდ-გამოსავლენად იყენებს.

### როგორ მუშაობს

გამოსასყიდ-დეტექტორი რეალურ დროში მონიტორის ნაწილად მუშაობს და ფაილ-სისტემის მოვლენებს აქტიური დაშიფვრის მაჩვენებელ შაბლონებზე ანალიზებს. ის სამ გამოვლენის ღერძზე ოპერირებს:

#### 1. ჯგუფური დაშიფვრის გამოვლენა

დეტექტორი ფაილ-ცვლილების სიხშირეს პროცესსა და დირექტორიაზე ადევნებს. ერთი პროცესის მიერ მოკლე დროის ინტერვალში ფაილების ანომალიურად მაღალი რაოდენობის შეცვლისას alert ააქტიურდება.

| პარამეტრი | ნაგულისხმევი | აღწერა |
|-----------|---------|-------------|
| `batch_threshold` | `20` | გამოვლენის ასაქტიურებელი ფაილ-ცვლილებების რაოდენობა |
| `batch_window_secs` | `10` | ჯგუფური დათვლის დროის ინტერვალი წამებში |
| `min_files_affected` | `5` | Alert-მდე განსხვავებული ფაილების მინიმალური რაოდენობა |

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
```

#### 2. გაფართოების ცვლილების მონიტორინგი

გამოსასყიდი პროგრამა ჩვეულებრივ ფაილებს დაშიფვრის შემდეგ ახალი გაფართოებით გადარქმევს. დეტექტორი მასობრივ გაფართოების ცვლილებებს, განსაკუთრებით ცნობილ გამოსასყიდ-გაფართოებებზე, ადევნებს:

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
გაფართოების მონიტორინგი მარტო საკმარისი არ არის -- მოწინავე გამოსასყიდი პროგრამა შეიძლება შემთხვევით ან ლეგიტიმური-გარეგნობის გაფართოებებს იყენებდეს. SD გაფართოების ცვლილებებს ენტროპია-ანალიზთან ერთად სანდო გამოვლენისთვის ავლის.
:::

#### 3. მაღალი ენტროპიის გამოვლენა

დაშიფრულ ფაილებს ბაიტ-დონის ანალიზით თითქმის მაქსიმალური Shannon ენტროპია (8.0-სთან ახლოს) აქვს. დეტექტორი ფაილის ენტროპიას ცვლილებამდე და შემდეგ ადარებს:

| მეტრიკა | ბარიერი | მნიშვნელობა |
|--------|-----------|---------|
| ფაილ-ენტროპია | > 7.8 | ფაილის შინაარსი სავარაუდოდ დაშიფრული ან შეკუმშულია |
| ენტროპიის delta | > 3.0 | ფაილი დაბალი ენტროპიიდან მაღალზე გადავიდა (დაშიფვრა) |
| Header-ის ენტროპია | > 7.5 | პირველი 4KB მაღალ-ენტროპიულია (ორიგინალი მაგიური ბაიტები განადგურებულია) |

ფაილის ცვლილების შემდეგ ენტროპიის მნიშვნელოვანი ნახტომი, მაშინ, როდესაც ფაილი ადრე ცნობილი დოკუმენტ-ტიპი იყო (PDF, DOCX, სურათი), დაშიფვრის ძლიერი ინდიკატორია.

### გამოვლენის ქულება

ყოველი გამოვლენის ღერძი კომბინირებულ გამოსასყიდ-ქულაში წვლილს შეაქვს:

| სიგნალი | წონა | აღწერა |
|--------|--------|-------------|
| ჯგუფური ფაილ-ცვლილება | 40 | ერთი პროცესის მიერ სწრაფად შეცვლილი ბევრი ფაილი |
| ცნობილ გამოსასყიდ-გაფართოებაზე ცვლილება | 30 | გამოსასყიდ-გაფართოებით გადარქმეული ფაილი |
| უცნობ გაფართოებაზე ცვლილება | 15 | უჩვეულო ახალი გაფართოებით გადარქმეული ფაილი |
| მაღალი ენტროპიის delta | 25 | ფაილ-ენტროპიის მნიშვნელოვანი ზრდა |
| მაღალი აბსოლუტური ენტროპია | 10 | ფაილს თითქმის მაქსიმალური ენტროპია აქვს |
| გამოსასყიდ-ჩანაწერის შექმნა | 35 | გამოსასყიდ-ჩანაწერის შაბლონებთან შემჯამებელი ფაილები გამოვლინდა |
| Shadow copy-ის წაშლა | 50 | volume shadow copy-ების წაშლის მცდელობა |

**60**-ზე მაღალი კომბინირებული ქულა `MALICIOUS` განაჩენს ააქტიურებს. **30-59** ქულები `SUSPICIOUS` alert-ს წარმოქმნის.

### გამოსასყიდ-ჩანაწერის გამოვლენა

დეტექტორი გამოსასყიდ-ჩანაწერის გავრცელებულ შაბლონებთან შემჯამებელი ფაილების შექმნას ადევნებს:

```
README_RESTORE_FILES.txt, HOW_TO_DECRYPT.txt,
DECRYPT_INSTRUCTIONS.html, YOUR_FILES_ARE_ENCRYPTED.txt,
RECOVER_YOUR_FILES.txt, !README!.txt, _readme.txt,
HELP_DECRYPT.html, RANSOM_NOTE.txt, #DECRYPT#.txt
```

::: tip
გამოსასყიდ-ჩანაწერის გამოვლენა შაბლონ-ზე დაფუძნებულია და ჩანაწერ-ფაილის თავად მავნეობას არ საჭიროებს. ამ შაბლონებთან შემჯამებელი ფაილის უბრალო შექმნა, სხვა სიგნალებთან კომბინაციაში, გამოსასყიდ-ქულაში ჩაითვლება.
:::

### ავტომატური პასუხი

გამოსასყიდ-გამოვლენისას პასუხი კონფიგურირებული პოლიტიკაზეა დამოკიდებული:

| მოქმედება | აღწერა |
|--------|-------------|
| **Alert** | მოვლენის ჟურნალირება და შეტყობინებების გაგზავნა (webhook, email) |
| **Block** | ფაილ-ოპერაციის უარყოფა (მხოლოდ Linux fanotify blocking რეჟიმი) |
| **Kill** | დამნაშავე პროცესის შეწყვეტა |
| **Quarantine** | დაზარალებული ფაილების დაშიფრულ კარანტინის ვოლტში გადატანა |
| **Isolate** | მანქანის ყველა ქსელ-წვდომის ბლოკვა (საგანგებო) |

`config.toml`-ში პასუხის კონფიგურაცია:

```toml
[ransomware.response]
on_detection = "kill"           # alert | block | kill | quarantine | isolate
quarantine_affected = true      # quarantine modified files as evidence
notify_webhook = true           # send webhook notification
notify_email = true             # send email alert
snapshot_process_tree = true    # capture process tree for forensics
```

### კონფიგურაცია

გამოსასყიდ-დეტექტორის სრული კონფიგურაცია:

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

### მაგალითები

```bash
# გამოსასყიდ-დაცვით მონიტორინგის გაშვება
sd monitor --auto-quarantine /home

# გამოსასყიდ-დეტექტორი ნაგულისხმევად daemon რეჟიმში ჩართულია
sd daemon start

# გამოსასყიდ-დეტექტორის სტატუსის შემოწმება
sd status --verbose
```

### შემდეგი ნაბიჯები

- [ფაილ-მონიტორინგი](#monitor) -- რეალურ დროში მონიტორინგის კონფიგურაცია
- [დემონი](#daemon) -- ფონური სერვისად გაშვება
- [საფრთხეზე რეაგირება](/ka/sd/quarantine/#remediation) -- remediation პოლიტიკის სრული კონფიგურაცია
- [Webhook Alert-ები](/ka/sd/alerts/#webhook) -- მყისიერი შეტყობინებების მიღება
