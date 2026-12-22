---
title: საფრთხის ინტელექტის მიმოხილვა
description: SD-ის სიგნატურების მონაცემთა ბაზის არქიტექტურა, ჰეშ-სიგნატურების, YARA წესების, IOC feed-ებისა და ClamAV ინტეგრაციის ჩათვლით.
---
# საფრთხის ინტელექტის მიმოხილვა

SD საფრთხის ინტელექტს მრავალი ღია კოდისა და საზოგადოების წყაროდან ერთიანი ლოკალური მონაცემთა ბაზაში აგროვებს. ეს მრავალ შრეიანი მიდგომა ფართო გადაფარვას უზრუნველყოფს -- ცნობილი მავნე პროგრამის ჰეშებიდან ქცევითი შაბლონ-წესებამდე ქსელ-კომპრომისის ინდიკატორებამდე.

## სიგნატურების კატეგორიები

SD საფრთხის ინტელექტს ოთხ კატეგორიად აწყობს:

| კატეგორია | წყაროები | რაოდენობა | ძებნის სიჩქარე | შენახვა |
|----------|---------|-------|-------------|---------|
| **ჰეშ-სიგნატურები** | 7 წყარო | მილიონობით SHA-256/MD5 | O(1) LMDB-ით | ~500 MB |
| **YARA წესები** | 8 წყარო | 38,800+ წესი | შაბლონ-შეჯამება | ~15 MB |
| **IOC Feed-ები** | 5 წყარო | 585,000+ ინდიკატორი | Trie / hash map | ~25 MB |
| **ClamAV მონაცემთა ბაზა** | 1 წყარო | 11,000,000+ სიგნატურა | ClamAV ძრავა | ~300 MB |

### ჰეშ-სიგნატურები

ყველაზე სწრაფი გამოვლენის შრე. სკანირებისას ყოველი ფაილი ჰეშდება და ლოკალური LMDB მონაცემთა ბაზის ცნობილ-მავნე ჰეშებთან მოწმდება:

- **abuse.ch MalwareBazaar** -- ბოლო მავნე პროგრამის ნიმუშების SHA-256 ჰეშები (48 საათის rolling window)
- **abuse.ch URLhaus** -- მავნე URL-ებით გავრცელებული ფაილების SHA-256 ჰეშები
- **abuse.ch Feodo Tracker** -- საბანკო ტროიანების SHA-256 ჰეშები (Emotet, Dridex, TrickBot)
- **abuse.ch ThreatFox** -- საზოგადოების სუბმისიებიდან SHA-256 IOC-ები
- **abuse.ch SSL Blacklist** -- მავნე SSL სერტიფიკატების SHA-1 ანაბეჭდები
- **VirusShare** -- 20,000,000+ MD5 ჰეში (`--full` განახლებით ხელმისაწვდომი)
- **ჩაშენებული blocklist** -- EICAR ტესტ-ფაილის, WannaCry, NotPetya, Emotet-ისთვის hardcoded ჰეშები

### YARA წესები

შაბლონ-შეჯამების წესები, რომლებიც მავნე პროგრამას ზუსტი ჰეშების ნაცვლად კოდ-შაბლონებით, სტრინგებითა და სტრუქტურით ადგენს. ეს მავნე პროგრამის ვარიანტებსა და ოჯახებს იჭერს:

- **ჩაშენებული წესები** -- 64 გამოსწვრილი წესი გამოსასყიდისთვის, ტროიანებისთვის, backdoor-ებისთვის, rootkit-ებისთვის, miner-ებისთვის, webshell-ებისთვის
- **Yara-Rules/rules** -- საზოგადოების მართული წესები Emotet, TrickBot, CobaltStrike, Mirai, LockBit-ისთვის
- **Neo23x0/signature-base** -- მაღალი ხარისხის წესები APT29, Lazarus, კრიპტო-mining, webshell-ებისთვის
- **ReversingLabs YARA** -- კომერციული კლასის ღია კოდის წესები ტროიანებისთვის, გამოსასყიდისთვის, backdoor-ებისთვის
- **ESET IOC** -- APT-ის თვალთვალის წესები Turla, Interception და სხვა მაღალი დონის საფრთხეებისთვის
- **InQuest** -- სპეციალიზებული წესები მავნე დოკუმენტებისთვის (OLE, DDE exploits)
- **Elastic Security** -- Elastic-ის საფრთხეების კვლევის გუნდის გამოვლენის წესები
- **Google GCTI** -- Google Cloud Threat Intelligence-ის YARA წესები

### IOC Feed-ები

ქსელ-კომპრომისის ინდიკატორები ცნობილ-მავნე ინფრასტრუქტურასთან კავშირის გამოსავლენად:

- **IPsum** -- შეგროვებული მავნე IP-ის რეპუტაციის სია (მრავალ-წყაროიანი ქულება)
- **FireHOL** -- სხვადასხვა საფრთხის დონეზე კურირებული IP blocklist-ები
- **Emerging Threats** -- IP/დომენ IOC-ებად გადაყვანილი Suricata/Snort წესები
- **SANS ISC** -- Internet Storm Center-ის ყოველდღიური საეჭვო IP feed-ები
- **URLhaus** -- ფიშინგის, მავნე პროგრამის გავრცელებისთვის აქტიური მავნე URL-ები

### ClamAV მონაცემთა ბაზა

სურვილისამებრ ინტეგრაცია ClamAV ვირუსების მონაცემთა ბაზასთან, რომელიც ღია კოდის ყველაზე დიდ სიგნატურულ ნაკრებს გვთავაზობს:

- **main.cvd** -- ძირითადი ვირუსის სიგნატურები
- **daily.cvd** -- ყოველდღიურად განახლებული სიგნატურები
- **bytecode.cvd** -- bytecode გამოვლენის სიგნატურები

## მონაცემთა დირექტორიის სტრუქტურა

ყველა სიგნატურის მონაცემი `~/.sd/signatures/`-ში ინახება:

```
~/.sd/signatures/
  hashes/
    malware_bazaar.lmdb       # MalwareBazaar SHA-256
    urlhaus.lmdb              # URLhaus SHA-256
    feodo.lmdb                # Feodo Tracker SHA-256
    threatfox.lmdb            # ThreatFox IOCs
    virusshare.lmdb           # VirusShare MD5 (--full only)
    custom.lmdb               # User-imported hashes
  yara/
    builtin/                  # Built-in rules (shipped with binary)
    community/                # Downloaded community rules
    custom/                   # User-written custom rules
    compiled.yarc             # Pre-compiled rule cache
  ioc/
    ipsum.dat                 # IPsum IP reputation
    firehol.dat               # FireHOL blocklists
    et_compromised.dat        # Emerging Threats IPs
    sans_isc.dat              # SANS ISC suspicious IPs
    urlhaus_urls.dat          # URLhaus malicious URLs
  clamav/
    main.cvd                  # ClamAV main signatures
    daily.cvd                 # ClamAV daily updates
    bytecode.cvd              # ClamAV bytecode sigs
  metadata.json               # Update timestamps and version info
```

::: tip
ყველა სიგნატურ-მონაცემთა ბაზის მიმდინარე მდგომარეობის, წყაროების რაოდენობის, ბოლო განახლების დროებისა და disk-ის გამოყენების სანახავად `sd info`-ს გამოყენება.
:::

## სიგნატურ-სტატუსის მოთხოვნა

```bash
sd info
```

```
SD Signature Database
  Hash signatures:    1,247,832 entries (7 sources)
  YARA rules:         38,847 rules (8 sources, 64 built-in)
  IOC indicators:     585,221 entries (5 sources)
  ClamAV signatures:  not installed
  Last updated:       2026-03-21 08:00:12 UTC
  Database version:   2026.0321.1
  Disk usage:         542 MB
```

## შემდეგი ნაბიჯები

- [სიგნატურების განახლება](#update) -- მონაცემთა ბაზების სიახლის შენარჩუნება
- [სიგნატურების წყაროები](#sources) -- ყოველი წყაროს დეტალური ინფორმაცია
- [ჰეშ-იმპორტი](#import) -- საკუთარი ჰეშ-blocklist-ების დამატება
- [მომხმარებლის YARA წესები](#custom-rules) -- მომხმარებლის წესების დაწერა და deploy

---

## სიგნატურების განახლება {#update}

`sd update` ბრძანება ყველა კონფიგურირებული წყაროდან უახლეს საფრთხის სიგნატურებს ჩამოტვირთავს. რეგულარული განახლებები კრიტიკულია -- ახალი მავნე პროგრამის ნიმუშები ყოველ რამდენიმე წუთში ჩნდება, მოძველებული სიგნატურ-მონაცემთა ბაზა კი დაცვაში ხვრელებს ტოვებს.

### გამოყენება

```bash
sd update [OPTIONS]
```

### პარამეტრები

| ნიშანი | მოკლე | ნაგულისხმევი | აღწერა |
|------|-------|---------|-------------|
| `--check-only` | | `false` | ჩამოტვირთვის გარეშე ხელმისაწვდომი განახლებების შემოწმება |
| `--force` | `-f` | `false` | ქეშის იგნორირებით ყველა სიგნატურის ხელახლა-ჩამოტვირთვის გაძალება |
| `--source` | `-s` | ყველა | კონკრეტული წყარო-კატეგორიის განახლება: `hashes`, `yara`, `ioc`, `clamav` |
| `--full` | | `false` | დიდი dataset-ების ჩათვლა (VirusShare 20M+ MD5 ჰეშები) |
| `--server-url` | | ოფიციალური | მომხმარებლის განახლების სერვერის URL |
| `--no-verify` | | `false` | Ed25519 სიგნატურ-დადასტურების გამოტოვება (არ არის რეკომენდებული) |
| `--timeout` | `-t` | `300` | ჩამოტვირთვის timeout წყაროზე წამებში |
| `--parallel` | `-p` | `4` | პარალელური ჩამოტვირთვების რაოდენობა |
| `--quiet` | `-q` | `false` | პროგრესის გამოტანის ჩახშობა |

### განახლებების მუშაობა

#### განახლების ნაკადი

```
sd update
  1. Fetch metadata.json from update server
  2. Compare local versions with remote versions
  3. For each outdated source:
     a. Download incremental diff (or full file if no diff available)
     b. Verify Ed25519 signature
     c. Apply to local database
  4. Recompile YARA rules
  5. Update local metadata.json
```

#### ინკრემენტული განახლებები

SD bandwidth-ის მინიმიზებისთვის ინკრემენტულ განახლებებს იყენებს:

| წყაროს ტიპი | განახლების მეთოდი | ტიპიური ზომა |
|-------------|--------------|-------------|
| ჰეშ-მონაცემთა ბაზები | Delta diff (დამატებები + ამოღებები) | 50-200 KB |
| YARA წესები | Git-სტილის patch-ები | 10-50 KB |
| IOC feed-ები | სრული ჩანაცვლება (მცირე ფაილები) | 1-5 MB |
| ClamAV | cdiff ინკრემენტული განახლებები | 100-500 KB |

ინკრემენტული განახლებების მიუწვდომლობისას (პირველი ინსტალაცია, კორუფცია, ან `--force`) სრული მონაცემთა ბაზები ჩამოიტვირთება.

#### Ed25519 სიგნატურ-დადასტურება

ყოველი ჩამოტვირთული ფაილი გამოყენებამდე Ed25519 სიგნატურთან მოწმდება. ეს იცავს:

- **გაყალბება** -- შეცვლილი ფაილები უარყოფილია
- **კორუფცია** -- არასრული ჩამოტვირთვები გამოვლინდება
- **Replay შეტევები** -- ძველი სიგნატურები ვერ გაიმეორდება (timestamp-ის ვალიდაცია)

ხელმოწერის საჯარო გასაღები კომპილ-დროს `sd` binary-ში ჩაშენებულია.

::: warning
წარმოებაში `--no-verify` არასოდეს გამოიყენოთ. სიგნატურ-დადასტურება კომპრომეტირებული განახლების სერვერებით ან man-in-the-middle შეტევებით supply chain შეტევებისგან დასაცავად არსებობს.
:::

### განახლებების შემოწმება

ჩამოტვირთვის გარეშე ხელმისაწვდომი განახლებების სასანახავად:

```bash
sd update --check-only
```

```
Checking for updates...
  MalwareBazaar:    update available (v2026.0321.2, +847 hashes)
  URLhaus:          up to date (v2026.0321.1)
  Feodo Tracker:    update available (v2026.0321.3, +12 hashes)
  ThreatFox:        up to date (v2026.0321.1)
  YARA Community:   update available (v2026.0320.1, +3 rules)
  IOC Feeds:        update available (v2026.0321.1, +1,204 indicators)
  ClamAV:           not configured

3 sources have updates available.
Run 'sd update' to download.
```

### მომხმარებლის განახლების სერვერი

Air-gapped გარემოებისთვის ან კერძო სარკის გამომყენებელი ორგანიზაციებისთვის:

```bash
sd update --server-url https://signatures.internal.corp/sd
```

`config.toml`-ში სერვერის მუდმივად დაყენება:

```toml
[update]
server_url = "https://signatures.internal.corp/sd"
interval_hours = 6
auto_update = true
```

::: tip
ლოკალური სიგნატურ-სარკის დასაყენებლად `sd-mirror` ინსტრუმენტის გამოყენება. დეტალებისთვის იხილეთ [self-hosting გზამკვლევი](https://github.com/Sylvode/sd-signatures).
:::

### Shell სკრიპტის ალტერნატივა

სისტემებისთვის, სადაც `sd` დაყენებული არ არის, bundled shell სკრიპტის გამოყენება:

```bash
# სტანდარტული განახლება (ჰეშები + YARA)
./tools/update-signatures.sh

# სრული განახლება VirusShare-ის ჩათვლით
./tools/update-signatures.sh --full

# მხოლოდ ჰეშების განახლება
./tools/update-signatures.sh --source hashes

# მხოლოდ YARA წესების განახლება
./tools/update-signatures.sh --source yara
```

### მაგალითები

```bash
# სტანდარტული განახლება
sd update

# ყველაფრის სრული ხელახლა-ჩამოტვირთვის გაძალება
sd update --force

# მხოლოდ YARA წესების განახლება
sd update --source yara

# VirusShare-ის ჩათვლით სრული განახლება (დიდი ჩამოტვირთვა)
sd update --full

# Cron job-ებისთვის მდუმარე რეჟიმი
sd update --quiet

# ხელმისაწვდომის პირველი შემოწმება
sd update --check-only

# მომხმარებლის სერვერის გაზრდილი პარალელიზმით გამოყენება
sd update --server-url https://mirror.example.com --parallel 8
```

### განახლებების ავტომატიზება

#### sd daemon-ით

დემონი განახლებებს ავტომატურად მართავს. ინტერვალის კონფიგურაცია:

```bash
sd daemon start --update-hours 4
```

#### cron-ით

```bash
# ყოველ 6 საათში სიგნატურების განახლება
0 */6 * * * /usr/local/bin/sd update --quiet 2>&1 | logger -t sd
```

#### systemd timer-ით

```ini
# /etc/systemd/system/sd-update.timer
[Unit]
Description=SD Signature Update Timer

[Timer]
OnCalendar=*-*-* 00/6:00:00
RandomizedDelaySec=900
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl enable --now sd-update.timer
```

### შემდეგი ნაბიჯები

- [სიგნატურების წყაროები](#sources) -- ყოველი საფრთხის ინტელექტის წყაროს დეტალები
- [ჰეშ-იმპორტი](#import) -- მომხმარებლის ჰეშ-blocklist-ების დამატება
- [დემონი](/ka/sd/realtime/#daemon) -- ავტომატური ფონური განახლებები
- [საფრთხის ინტელექტის მიმოხილვა](/ka/sd/signatures/) -- მონაცემთა ბაზის არქიტექტურის მიმოხილვა

---

## სიგნატურების წყაროები {#sources}

SD საფრთხის ინტელექტს 20-ზე მეტი ღია კოდისა და საზოგადოების წყაროდან აგროვებს. ეს გვერდი ყოველი წყაროს, მისი გადაფარვის, განახლების სიხშირისა და მონაცემთა ტიპის დეტალურ ინფორმაციას გვაწვდის.

### abuse.ch წყაროები

abuse.ch პროექტი რამდენიმე მაღალ-ხარისხიან, თავისუფლად ხელმისაწვდომ საფრთხის feed-ს გვთავაზობს:

| წყარო | მონაცემთა ტიპი | შინაარსი | განახლების სიხშირე | ლიცენზია |
|--------|-----------|---------|-----------------|---------|
| **MalwareBazaar** | SHA-256 | მსოფლიო მკვლევართა მიერ სუბმიტირებული მავნე პროგრამის ნიმუშები. ბოლო სუბმისიების 48-საათიანი rolling window. | ყოველ 5 წუთში | CC0 |
| **URLhaus** | SHA-256 | მავნე პროგრამის გავრცელებად URL-ებთან ასოცირებული ფაილ-ჰეშები. Covers drive-by downloads, phishing payload-ები და exploit kit drops. | ყოველ საათში | CC0 |
| **Feodo Tracker** | SHA-256 | საბანკო ტროიანები და loader-ები: Emotet, Dridex, TrickBot, QakBot, BazarLoader, IcedID. | ყოველ 5 წუთში | CC0 |
| **ThreatFox** | SHA-256 | მრავალ მავნე-პროგრამ-ოჯახის მოიცვა საზოგადოების სუბმიტირებული IOC-ები. ფაილ-ჰეშებს, დომენებსა და IP-ებს შეიცავს. | ყოველ საათში | CC0 |
| **SSL Blacklist** | SHA-1 (სერტ.) | Botnet C2 სერვერების მიერ გამოყენებული SSL სერტიფიკატების SHA-1 ანაბეჭდები. ქსელ-IOC შეჯამებისთვის გამოიყენება. | ყოველდღიურად | CC0 |

::: tip
ყველა abuse.ch feed-ი რეგისტრაციის ან API გასაღებების გარეშეა ხელმისაწვდომი. SD მათ პირდაპირ საჯარო API endpoint-ებიდან ჩამოტვირთავს.
:::

### VirusShare

| ველი | დეტალები |
|-------|---------|
| **მონაცემთა ტიპი** | MD5 ჰეშები |
| **რაოდენობა** | 20,000,000+ |
| **შინაარსი** | ერთ-ერთი ყველაზე დიდი საჯარო მავნე-პროგრამ-ჰეშ-რეპოზიტორია. MD5 ჰეშები დანომრილ ჩამონათვალ-ფაილებში (VirusShare_00000.md5-დან VirusShare_00500+.md5-მდე). |
| **განახლების სიხშირე** | ახალი ჩამონათვალ-ფაილები პერიოდულად ემატება |
| **წვდომა** | უფასო (ჩამოტვირთვის ზომის გამო `--full` ნიშანს საჭიროებს) |
| **ლიცენზია** | უფასო არაკომერციული გამოყენებისთვის |

::: warning
VirusShare-ის სრული ჩამოტვირთვა დაახლოებით 500 MB-ია და იმპორტს მნიშვნელოვანი დრო სჭირდება. VirusShare-ის ჩასართავად `sd update --full`-ის გამოყენება, VirusShare-ის გარეშე სტანდარტული განახლებისთვის კი `sd update`-ის გამოყენება.
:::

### YARA წესების წყაროები

| წყარო | წესების რაოდენობა | ფოკუს-სფერო | ხარისხი |
|--------|-----------|------------|---------|
| **ჩაშენებული წესები** | 64 | Linux, macOS, Windows-ის გამოსასყიდი, ტროიანები, backdoor-ები, rootkit-ები, miner-ები, webshell-ები | SD გუნდის კურირება |
| **Yara-Rules/rules** | საზოგადოება | Emotet, TrickBot, CobaltStrike, Mirai, LockBit, APT-ები | საზოგადოების მართული |
| **Neo23x0/signature-base** | მაღალი მოცულობა | APT29, Lazarus Group, კრიპტო-mining, webshell-ები, გამოსასყიდ-ოჯახები | მაღალი ხარისხი, Florian Roth |
| **ReversingLabs YARA** | კომერციული კლასი | ტროიანები, გამოსასყიდი, backdoor-ები, hack tools, exploit-ები | პროფესიონალური, ღია კოდი |
| **Elastic Security** | მზარდი | Endpoint-ის გამოვლენის წესები Windows, Linux, macOS საფრთხეებისთვის | Elastic-ის საფრთხეების კვლევის გუნდი |
| **Google GCTI** | სელექტიური | Google Cloud Threat Intelligence-ის მაღალი-ნდობის წესები | ძალიან მაღალი ხარისხი |
| **ESET IOC** | სელექტიური | APT-ის თვალთვალი: Turla, Interception, InvisiMole და სხვა მაღალი საფრთხეები | APT-ფოკუსირებული |
| **InQuest** | სპეციალიზებული | მავნე დოკუმენტები: OLE exploits, DDE ინჟექცია, macro-ზე დაფუძნებული მავნე პროგრამა | დოკუმენტ-სპეციფიკური |

#### YARA წესების კატეგორიები

კომბინირებული rule set ამ მავნე-პროგრამ-კატეგორიებს მოიცავს:

| კატეგორია | ოჯახის მაგალითები | პლატფორმის გადაფარვა |
|----------|-----------------|------------------|
| გამოსასყიდი | WannaCry, LockBit, Conti, REvil, Akira, BlackCat | Windows, Linux |
| ტროიანები | Emotet, TrickBot, QakBot, Agent Tesla, RedLine | Windows |
| Backdoor-ები | CobaltStrike, Metasploit, ShadowPad, PlugX | კროს-პლატფორმული |
| Rootkit-ები | Reptile, Diamorphine, Horse Pill | Linux |
| Miner-ები | XMRig, CCMiner ვარიანტები | კროს-პლატფორმული |
| Webshell-ები | China Chopper, WSO, b374k, c99, r57 | კროს-პლატფორმული |
| APT-ები | APT29, Lazarus, Turla, Sandworm, OceanLotus | კროს-პლატფორმული |
| Exploit-ები | EternalBlue, PrintNightmare, Log4Shell payload-ები | კროს-პლატფორმული |
| Hack Tools | Mimikatz, Rubeus, BloodHound, Impacket | Windows |
| დოკუმენტები | მავნე Office macro-ები, PDF exploit-ები, RTF exploit-ები | კროს-პლატფორმული |

### IOC Feed-ების წყაროები

| წყარო | ინდიკატორის ტიპი | რაოდენობა | შინაარსი | განახლების სიხშირე |
|--------|---------------|-------|---------|-----------------|
| **IPsum** | IP მისამართები | 150,000+ | 50+ blocklist-ის შეგროვებული მავნე IP-ის რეპუტაცია. მრავალ-დონიანი ქულება (დონე 1-8 IP-ის ამ სიებში ხსენების რაოდენობის მიხედვით). | ყოველდღიურად |
| **FireHOL** | IP მისამართები | 200,000+ | საფრთხის დონის მიხედვით ორგანიზებული კურირებული IP blocklist-ები (level1-დან level4-მდე). უფრო მაღალ დონეებს უფრო მკაცრი ჩართვის კრიტერიუმები აქვს. | ყოველ 6 საათში |
| **Emerging Threats** | IP მისამართები | 100,000+ | Suricata და Snort IDS წესებიდან ამოღებული IP-ები. Botnet C2, სკანირება, brute force, exploit მცდელობებს მოიცავს. | ყოველდღიურად |
| **SANS ISC** | IP მისამართები | 50,000+ | Internet Storm Center-ის DShield სენსორ-ქსელიდან საეჭვო IP-ები. | ყოველდღიურად |
| **URLhaus (URL-ები)** | URL-ები | 85,000+ | მავნე პროგრამის გავრცელებისთვის, ფიშინგისა და exploit-ის გადაცემისთვის გამოყენებული აქტიური მავნე URL-ები. | ყოველ საათში |

### ClamAV მონაცემთა ბაზა

| ველი | დეტალები |
|-------|---------|
| **მონაცემთა ტიპი** | მრავალ-ფორმატიანი სიგნატურები (ჰეში, bytecode, regex, ლოგიკური) |
| **რაოდენობა** | 11,000,000+ სიგნატურა |
| **ფაილები** | `main.cvd` (ძირითადი), `daily.cvd` (ყოველდღიური განახლებები), `bytecode.cvd` (bytecode წესები) |
| **შინაარსი** | ყველაზე დიდი ღია კოდის ვირუსის სიგნატურ-მონაცემთა ბაზა. ვირუსებს, ტროიანებს, ჭიებს, ფიშინგს, PUA-ებს მოიცავს. |
| **განახლების სიხშირე** | ყოველდღიურად რამდენჯერმე |
| **წვდომა** | უფასო freshclam-ის ან პირდაპირი ჩამოტვირთვით |

ClamAV ინტეგრაციის ჩასართავად:

```bash
# ClamAV მონაცემთა ბაზების იმპორტი
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

დეტალური ClamAV იმპორტის ინსტრუქციებისთვის იხილეთ [ჰეშ-იმპორტი](#import).

### წყაროს კონფიგურაცია

ინდივიდუალური წყაროების `config.toml`-ში ჩართვა ან გამორთვა:

```toml
[signatures.sources]
malware_bazaar = true
urlhaus = true
feodo_tracker = true
threatfox = true
ssl_blacklist = true
virusshare = false          # Enable with sd update --full
builtin_rules = true
yara_community = true
neo23x0 = true
reversinglabs = true
elastic = true
gcti = true
eset = true
inquest = true
ipsum = true
firehol = true
emerging_threats = true
sans_isc = true
clamav = false              # Enable after importing ClamAV DBs
```

### შემდეგი ნაბიჯები

- [სიგნატურების განახლება](#update) -- ყველა წყაროს ჩამოტვირთვა და განახლება
- [ჰეშ-იმპორტი](#import) -- მომხმარებლის ჰეშებისა და ClamAV მონაცემთა ბაზების დამატება
- [მომხმარებლის YARA წესები](#custom-rules) -- საკუთარი გამოვლენის წესების დაწერა
- [საფრთხის ინტელექტის მიმოხილვა](/ka/sd/signatures/) -- არქიტექტურა და მონაცემთა დირექტორიის განლაგება

---

## ჰეშ-იმპორტი {#import}

SD გაძლევთ საშუალებას, გამოვლენის გადაფარვის საკუთარი საფრთხის ინტელექტით ან ორგანიზაციული blocklist-ებით გასაფართოებლად მომხმარებლის ჰეშ-blocklist-ები და ClamAV სიგნატურ-მონაცემთა ბაზები შემოიტანოთ.

### მომხმარებლის ჰეშ-იმპორტი

#### გამოყენება

```bash
sd import [OPTIONS] <FILE>
```

#### პარამეტრები

| ნიშანი | მოკლე | ნაგულისხმევი | აღწერა |
|------|-------|---------|-------------|
| `--format` | `-f` | ავტო-გამოვლენა | ჰეშ-ფორმატი: `sha256`, `sha1`, `md5`, `auto` |
| `--label` | `-l` | ფაილ-სახელი | იმპორტირებული ნაკრების ეტიკეტი |
| `--replace` | | `false` | იმავე ეტიკეტის მქონე არსებული ჩანაწერების ჩანაცვლება |
| `--dry-run` | | `false` | იმპორტის გარეშე ფაილის ვალიდაცია |
| `--quiet` | `-q` | `false` | პროგრესის გამოტანის ჩახშობა |

#### მხარდაჭერილი ჰეშ-ფაილ-ფორმატები

SD რამდენიმე გავრცელებულ ფორმატს იღებს:

**მარტივი სია** -- სტრიქონზე ერთი ჰეში:

```
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

**ჰეში ეტიკეტით** -- ჰეში, მასდევი სივრცე და სურვილისამებრ აღწერა:

```
e3b0c44298fc1c149afbf4c8996fb924  empty_file
d7a8fbb307d7809469ca9abcb0082e4f  known_malware_sample
```

**CSV ფორმატი** -- header-ებიანი მძიმე-გამყოფი:

```csv
hash,family,source
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855,Emotet,internal
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592,TrickBot,partner
```

**კომენტარ-სტრიქონები** -- `#`-ით დაწყებული სტრიქონები იგნორირდება:

```
# Custom blocklist - updated 2026-03-21
# Source: internal threat hunting team
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

::: tip
ჰეშ-ფორმატი სიგრძის მიხედვით ავტომატურად გამოვლინდება: 32 სიმბოლო = MD5, 40 სიმბოლო = SHA-1, 64 სიმბოლო = SHA-256. გამოვლენის წარუმატებლობისას `--format`-ით გადასაკეთებლად გამოიყენეთ.
:::

#### იმპორტის მაგალითები

```bash
# SHA-256 blocklist-ის იმპორტი
sd import threat_hashes.txt

# ექსპლიციტური ფორმატისა და ეტიკეტის იმპორტი
sd import --format md5 --label "partner-feed-2026Q1" partner_hashes.txt

# ფაილის dry run ვალიდაცია
sd import --dry-run suspicious_hashes.csv

# არსებული იმპორტ-ნაკრების ჩანაცვლება
sd import --replace --label "daily-feed" today_hashes.txt
```

#### იმპორტის გამოტანა

```
Importing hashes from threat_hashes.txt...
  Format:    SHA-256 (auto-detected)
  Label:     threat_hashes
  Total:     1,247 lines
  Valid:     1,203 hashes
  Skipped:   44 (duplicates: 38, invalid: 6)
  Imported:  1,203 new entries
  Database:  ~/.sd/signatures/hashes/custom.lmdb
```

### ClamAV მონაცემთა ბაზების იმპორტი

#### გამოყენება

```bash
sd import-clamav [OPTIONS] <FILE>
```

#### პარამეტრები

| ნიშანი | მოკლე | ნაგულისხმევი | აღწერა |
|------|-------|---------|-------------|
| `--type` | `-t` | ავტო-გამოვლენა | მონაცემთა ბაზის ტიპი: `cvd`, `cld`, `hdb`, `hsb`, `auto` |
| `--quiet` | `-q` | `false` | პროგრესის გამოტანის ჩახშობა |

#### მხარდაჭერილი ClamAV ფორმატები

| ფორმატი | გაფართოება | აღწერა |
|--------|-----------|-------------|
| **CVD** | `.cvd` | ClamAV Virus Database (შეკუმშული, ხელმოწერილი) |
| **CLD** | `.cld` | ClamAV Local Database (ინკრემენტული განახლებები) |
| **HDB** | `.hdb` | MD5 ჰეშ-მონაცემთა ბაზა (plain text) |
| **HSB** | `.hsb` | SHA-256 ჰეშ-მონაცემთა ბაზა (plain text) |
| **NDB** | `.ndb` | გაფართოებული სიგნატურ-ფორმატი (body-ზე დაფუძნებული) |

::: warning
CVD/CLD ფაილები ძალიან დიდი შეიძლება იყოს. მარტო `main.cvd` ფაილი 6 მილიონზე მეტ სიგნატურას შეიცავს და იმპორტის შემდეგ დაახლოებით 300 MB disk-ის სივრცეს საჭიროებს.
:::

#### ClamAV იმპორტის მაგალითები

```bash
# ClamAV-ის ძირითადი მონაცემთა ბაზის იმპორტი
sd import-clamav /var/lib/clamav/main.cvd

# ყოველდღიური განახლების მონაცემთა ბაზის იმპორტი
sd import-clamav /var/lib/clamav/daily.cvd

# Plain-text ჰეშ-მონაცემთა ბაზის იმპორტი
sd import-clamav custom_sigs.hdb

# SHA-256 ჰეშ-მონაცემთა ბაზის იმპორტი
sd import-clamav my_hashes.hsb
```

#### ClamAV ინტეგრაციის დაყენება

SD-თან ClamAV სიგნატურების გამოყენებისთვის:

1. freshclam-ის (ClamAV updater) ინსტალაცია:

```bash
# Debian/Ubuntu
sudo apt install clamav

# macOS
brew install clamav

# Fedora/RHEL
sudo dnf install clamav-update
```

2. მონაცემთა ბაზების ჩამოტვირთვა:

```bash
sudo freshclam
```

3. SD-ში იმპორტი:

```bash
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

4. კონფიგში ClamAV-ის ჩართვა:

```toml
[signatures.sources]
clamav = true
```

### იმპორტირებული ჰეშ-ნაკრებების მართვა

იმპორტირებული ჰეშ-ნაკრებების ნახვა:

```bash
sd info --imports
```

```
Custom Hash Imports:
  threat_hashes       1,203 SHA-256  imported 2026-03-21
  partner-feed-2026Q1   847 MD5      imported 2026-03-15
  daily-feed          2,401 SHA-256  imported 2026-03-21

ClamAV Imports:
  main.cvd            6,234,109 sigs  imported 2026-03-20
  daily.cvd           1,847,322 sigs  imported 2026-03-21
```

იმპორტ-ნაკრების ამოღება:

```bash
sd import --remove --label "partner-feed-2026Q1"
```

### შემდეგი ნაბიჯები

- [მომხმარებლის YARA წესები](#custom-rules) -- შაბლონ-ზე დაფუძნებული გამოვლენის წესების დაწერა
- [სიგნატურების წყაროები](#sources) -- ყველა ხელმისაწვდომი საფრთხის ინტელექტის წყარო
- [სიგნატურების განახლება](#update) -- მონაცემთა ბაზების სიახლის შენარჩუნება
- [საფრთხის ინტელექტის მიმოხილვა](/ka/sd/signatures/) -- მონაცემთა ბაზის არქიტექტურა

---

## მომხმარებლის YARA წესები {#custom-rules}

YARA არის მავნე პროგრამის გამოვლენისთვის შემუშავებული შაბლონ-შეჯამების ენა. SD მომხმარებლის YARA წესების ჩაშენებულ და საზოგადოების წესებთან ერთად ჩატვირთვას მხარს უჭერს, რაც გაძლევს საშუალებას, შენი კონკრეტული საფრთხის ლანდშაფტის მორგებული გამოვლენის ლოგიკა შექმნა.

### წესის ფაილ-ადგილმდებარეობა

მომხმარებლის YARA წესები `~/.sd/yara/` დირექტორიაში მოათავსეთ:

```
~/.sd/yara/
  custom_ransomware.yar
  internal_threats.yar
  compliance_checks.yar
```

SD გაშვებისას და სიგნატურ-განახლებებისას ამ დირექტორიიდან ყველა `.yar` და `.yara` ფაილს ტვირთავს. წესები სწრაფი სკანირებისთვის ოპტიმიზებული ქეშში (`compiled.yarc`) კომპილირდება.

::: tip
ქვე-დირექტორიები მხარდაჭერილია. უფრო ადვილი მართვისთვის წესები კატეგორიის მიხედვით დაალაგეთ:
```
~/.sd/yara/
  ransomware/
    lockbit_variant.yar
    custom_encryptor.yar
  webshells/
    internal_webshell.yar
  compliance/
    pii_detection.yar
```
:::

### YARA წესის სინტაქსი

YARA წესი სამი სექციისგან შედგება: **meta**, **strings** და **condition**.

#### წესის საბაზისო სტრუქტურა

```yara
rule Detect_CustomMalware : trojan
{
    meta:
        author = "Security Team"
        description = "Detects custom trojan used in targeted attack"
        severity = "high"
        date = "2026-03-21"
        reference = "https://internal.wiki/incident-2026-042"

    strings:
        $magic = { 4D 5A 90 00 }              // PE header (hex bytes)
        $str1 = "cmd.exe /c" ascii nocase      // ASCII string, case-insensitive
        $str2 = "powershell -enc" ascii nocase
        $str3 = "C:\\Users\\Public\\payload" wide  // UTF-16 string
        $mutex = "Global\\CustomMutex_12345"
        $regex = /https?:\/\/[a-z0-9]{8,12}\.onion/ // Regex pattern

    condition:
        $magic at 0 and
        (2 of ($str*)) and
        ($mutex or $regex)
}
```

#### ძირითადი სინტაქსის ელემენტები

| ელემენტი | სინტაქსი | აღწერა |
|---------|--------|-------------|
| Hex სტრინგები | `{ 4D 5A ?? 00 }` | ბაიტ-შაბლონები wildcard-ებით (`??`) |
| ტექსტ-სტრინგები | `"text" ascii` | Plain ASCII სტრინგები |
| Wide სტრინგები | `"text" wide` | UTF-16LE კოდირებული სტრინგები |
| Case-insensitive | `"text" nocase` | შეჯამება კეისის მიუხედავად |
| Regex | `/pattern/` | Regular expression შაბლონები |
| ტეგები | `rule Name : tag1 tag2` | კატეგორიზაციის ტეგები |
| ფაილ-ზომა | `filesize < 1MB` | ფაილ-ზომაზე პირობა |
| Entry point | `entrypoint` | PE/ELF entry point offset |
| Offset-ზე | `$str at 0x100` | კონკრეტულ offset-ზე სტრინგი |
| დიაპაზონში | `$str in (0..1024)` | ბაიტ-დიაპაზონში სტრინგი |
| რაოდენობა | `#str > 3` | სტრინგის გამოჩენების რაოდენობა |

#### სიმძიმის დონეები

SD საფრთხის კლასიფიკაციის დასადგენად `severity` meta ველს კითხულობს:

| სიმძიმე | SD განაჩენი |
|----------|---------------|
| `critical` | MALICIOUS |
| `high` | MALICIOUS |
| `medium` | SUSPICIOUS |
| `low` | SUSPICIOUS |
| (არ არის დაყენებული) | SUSPICIOUS |

### წესების მაგალითები

#### საეჭვო სკრიპტის გამოვლენა

```yara
rule Suspicious_PowerShell_Download : script
{
    meta:
        author = "Security Team"
        description = "PowerShell script downloading and executing remote content"
        severity = "high"

    strings:
        $dl1 = "Invoke-WebRequest" ascii nocase
        $dl2 = "Net.WebClient" ascii nocase
        $dl3 = "DownloadString" ascii nocase
        $dl4 = "DownloadFile" ascii nocase
        $exec1 = "Invoke-Expression" ascii nocase
        $exec2 = "iex(" ascii nocase
        $exec3 = "Start-Process" ascii nocase
        $enc = "-EncodedCommand" ascii nocase
        $bypass = "-ExecutionPolicy Bypass" ascii nocase

    condition:
        filesize < 5MB and
        (any of ($dl*)) and
        (any of ($exec*) or $enc or $bypass)
}
```

#### კრიპტო-miner-ების გამოვლენა

```yara
rule Crypto_Miner_Strings : miner
{
    meta:
        author = "Security Team"
        description = "Detects cryptocurrency mining software"
        severity = "medium"

    strings:
        $pool1 = "stratum+tcp://" ascii
        $pool2 = "stratum+ssl://" ascii
        $pool3 = "pool.minexmr.com" ascii
        $pool4 = "xmrpool.eu" ascii
        $algo1 = "cryptonight" ascii nocase
        $algo2 = "randomx" ascii nocase
        $algo3 = "ethash" ascii nocase
        $wallet = /[48][0-9AB][1-9A-HJ-NP-Za-km-z]{93}/ ascii  // Monero address

    condition:
        (any of ($pool*)) or
        ((any of ($algo*)) and $wallet)
}
```

#### Webshell-ების გამოვლენა

```yara
rule PHP_Webshell_Generic : webshell
{
    meta:
        author = "Security Team"
        description = "Generic PHP webshell detection"
        severity = "critical"

    strings:
        $php = "<?php" ascii nocase
        $eval1 = "eval(" ascii nocase
        $eval2 = "assert(" ascii nocase
        $eval3 = "preg_replace" ascii nocase
        $input1 = "$_GET[" ascii
        $input2 = "$_POST[" ascii
        $input3 = "$_REQUEST[" ascii
        $input4 = "$_COOKIE[" ascii
        $cmd1 = "system(" ascii nocase
        $cmd2 = "passthru(" ascii nocase
        $cmd3 = "shell_exec(" ascii nocase
        $cmd4 = "exec(" ascii nocase
        $obf1 = "base64_decode" ascii nocase
        $obf2 = "str_rot13" ascii nocase
        $obf3 = "gzinflate" ascii nocase

    condition:
        $php and
        (any of ($eval*)) and
        (any of ($input*)) and
        (any of ($cmd*) or any of ($obf*))
}
```

### წესების ტესტირება

deploy-მდე წესების ვალიდაცია:

```bash
# წესის ფაილ-სინტაქსის დადასტურება (სინტაქსის შემოწმება)
sd yara validate ~/.sd/yara/custom_ransomware.yar

# წესის კონკრეტულ ფაილზე ტესტირება
sd yara test ~/.sd/yara/custom_ransomware.yar /path/to/sample

# ნიმუშების დირექტორიაში ყველა მომხმარებლის წესის ტესტირება
sd yara test ~/.sd/yara/ /path/to/samples/ --recursive

# მხოლოდ მომხმარებლის წესებით Dry-run სკანი
sd scan --yara-only --yara-path ~/.sd/yara/ /path/to/test
```

::: warning
ყოველთვის ახალი წესები ცნობილ-სუფთა ფაილების ნაკრებზე წარმოებრივ მონიტორინგში deploy-მდე ატესტეთ false positive-ების შესამოწმებლად.
:::

### წესების გადატვირთვა

წესების დამატების ან შეცვლის შემდეგ დემონის გადაშვების გარეშე გადატვირთვა:

```bash
# წესების ხელახლა-კომპილაცია და გადატვირთვა
sd yara reload

# დემონად გაშვებისას SIGHUP-ის გაგზავნა
kill -HUP $(cat ~/.sd/sd.pid)
```

### წესების საზოგადოებასთან გაზიარება

SD საზოგადოებასთან გაზიარება:

1. [sd-signatures](https://github.com/Sylvode/sd-signatures) რეპოზიტორიის fork
2. წესის შესაბამის კატეგორია-დირექტორიაში დამატება
3. ყოვლისმომცველი `meta` ველების ჩათვლა (author, description, severity, reference)
4. მავნე ნიმუშებსა და სუფთა ფაილებზე ტესტირება
5. ვალიდაციისთვის ნიმუშის ჰეშებიანი pull request სუბმიტი

### შემდეგი ნაბიჯები

- [სიგნატურების წყაროები](#sources) -- საზოგადოებისა და მესამე-მხარის YARA წესების წყაროები
- [ჰეშ-იმპორტი](#import) -- ჰეშ-ზე დაფუძნებული blocklist-ების დამატება
- [სიგნატურების განახლება](#update) -- ყველა წესის სიახლის შენარჩუნება
- [საფრთხის ინტელექტის მიმოხილვა](/ka/sd/signatures/) -- სიგნატურის სრული არქიტექტურა
