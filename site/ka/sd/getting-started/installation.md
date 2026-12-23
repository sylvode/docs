---
title: ინსტალაცია
description: SD-ის ინსტალაცია Linux-ზე, macOS-ზე ან Windows WSL2-ზე ინსტალაციის სკრიპტის, Cargo-ს, საწყისი კოდიდან აწყობის ან Docker-ის გამოყენებით.
---
# ინსტალაცია

SD მხარს უჭერს ინსტალაციის ოთხ მეთოდს. აირჩიეთ ის, რომელიც თქვენს სამუშაო პროცესს ყველაზე მეტად შეესაბამება.

::: tip რეკომენდებული
**ინსტალაციის სკრიპტი** დაწყების ყველაზე სწრაფი გზაა. ის პლატფორმას ავტომატურად განსაზღვრავს, შესაბამის ბინარს ჩამოტვირთავს და PATH-ში ათავსებს.
:::

## წინაპირობები

| მოთხოვნა | მინიმალური | შენიშვნები |
|-------------|---------|-------|
| საოპერაციო სისტემა | Linux (x86_64, aarch64), macOS (12+), Windows (WSL2) | ნატიური Windows არ არის მხარდაჭერილი |
| დისკის ადგილი | 200 MB | ~50 MB ბინარი + ~150 MB სიგნატურების მონაცემთა ბაზა |
| RAM | 512 MB | 2 GB+ რეკომენდებულია დიდი დირექტორიების სკანირებისთვის |
| Rust (მხოლოდ წყაროდან) | 1.98 | სკრიპტის ან Docker ინსტალაციისთვის არ არის საჭირო |
| Git (მხოლოდ წყაროდან) | 2.30+ | რეპოზიტორის კლონირებისთვის |
| Docker (მხოლოდ Docker-ისთვის) | 20.10+ | ან Podman 3.0+ |

## მეთოდი 1: ინსტალაციის სკრიპტი (რეკომენდებული)

ინსტალაციის სკრიპტი პლატფორმისთვის ყველაზე ახლო გამოშვების ბინარს ჩამოტვირთავს და `/usr/local/bin`-ში ათავსებს.

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

კონკრეტული ვერსიის ინსტალაციისთვის:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash -s -- --version v0.3.0
```

სკრიპტი მხარს უჭერს შემდეგ გარემოს ცვლადებს:

| ცვლადი | ნაგულისხმევი | აღწერა |
|----------|---------|-------------|
| `INSTALL_DIR` | `/usr/local/bin` | მომხმარებლის ინსტალაციის დირექტორია |
| `VERSION` | `latest` | კონკრეტული გამოშვების ვერსია |
| `ARCH` | ავტო-გამოვლენა | არქიტექტურის გადაწყობა (`x86_64`, `aarch64`) |

## მეთოდი 2: Cargo-ს ინსტალაცია

თუ Rust გაქვთ დაინსტალირებული, შეგიძლიათ პირდაპირ crates.io-დან დააინსტალიროთ:

```bash
# Homebrew (macOS/Linux)
brew install sylvode/tap/sd

# Scoop (Windows)
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd

# Or build from source (do not use crates.io `sd`)
git clone https://github.com/sylvode/sd.git && cd sd && cargo build --release
```

ეს წყაროდან ასხამს და `sd` ბინარს `~/.cargo/bin/`-ში ათავსებს.

::: warning Build-ის დამოკიდებულებები
Cargo install ნატიურ დამოკიდებულებებს ასხამს. Debian/Ubuntu-ზე შეიძლება დაგჭირდეთ:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
macOS-ზე Xcode Command Line Tools საჭიროა:
```bash
xcode-select --install
```
:::

## მეთოდი 3: საწყისი კოდიდან აწყობა

რეპოზიტორის კლონირება და Release რეჟიმში აწყობა:

```bash
git clone https://github.com/sylvode/sd.git
cd sd
cargo build --release
```

ბინარი მდებარეობს `target/release/sd`-ში. PATH-ში კოპირება:

```bash
sudo cp target/release/sd /usr/local/bin/sd
```

### Build-ის პარამეტრები

| Feature Flag | ნაგულისხმევი | აღწერა |
|-------------|---------|-------------|
| *(default)* | enabled | YARA-X, hash/heuristic scan, `sd tui` terminal UI |
| `ebpf` | optional (Linux) | eBPF kernel runtime monitoring (`--features ebpf`) |

ML ინფერენციის მხარდაჭერით build:

```bash
cargo build --release --features ebpf
# Note: ONNX ML is a library feature in prx-sd-heuristic (`onnx`), not a CLI flag.
```

სამაგიდო GUI-ს build:

```bash
# Terminal UI is built into the default `sd` binary:
sd tui
```

## მეთოდი 4: Docker

ოფიციალური Docker სურათის ჩამოტვირთვა:

```bash
docker pull ghcr.io/sylvode/sd:latest
```

სამიზნე დირექტორიის მიმაგრებით სკანირება:

```bash
docker run --rm -v /path/to/scan:/scan ghcr.io/sylvode/sd:latest scan /scan --recursive
```

რეალურ დროში მონიტორინგისთვის, დემონის სახით გაშვება:

```bash
docker run -d \
  --name sd \
  --restart unless-stopped \
  -v /home:/watch/home:ro \
  -v /tmp:/watch/tmp:ro \
  ghcr.io/sylvode/sd:latest \
  monitor /watch/home /watch/tmp
```

::: tip Docker Compose
`docker-compose.yml` ხელმისაწვდომია რეპოზიტორის root-ში, სიგნატურების ავტომატური განახლებებით პროდუქციული განლაგებისთვის.
:::

## პლატფორმის შენიშვნები

### Linux

SD მუშაობს ნებისმიერ თანამედროვე Linux დისტრიბუციაზე. რეალურ დროში მონიტორინგისთვის გამოიყენება `inotify` ქვესისტემა. დიდი დირექტორიის ხეებისთვის watch ლიმიტის გაზრდა შეიძლება დაგჭირდეთ:

```bash
echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

Rootkit-ის გამოვლენა და მეხსიერების სკანირება root პრივილეგიებს საჭიროებს.

### macOS

SD macOS-ზე რეალურ დროში მონიტორინგისთვის FSEvents-ს იყენებს. Apple Silicon (aarch64) და Intel (x86_64) ორივე მხარდაჭერილია. ინსტალაციის სკრიპტი ავტომატურად ადგენს არქიტექტურას.

::: warning macOS Gatekeeper
თუ macOS ბინარს ბლოკავს, quarantine ატრიბუტი ამოიღეთ:
```bash
xattr -d com.apple.quarantine /usr/local/bin/sd
```
:::

### Windows (WSL2)

SD WSL2-ში Linux ბინარის გამოყენებით მუშაობს. ჯერ დააინსტალირეთ WSL2 Linux დისტრიბუციასთან ერთად, შემდეგ Linux-ის ინსტალაციის ნაბიჯები მიჰყევით. ნატიური Windows-ის მხარდაჭერა მომავალი გამოშვებისთვის იგეგმება.

## ინსტალაციის გადამოწმება

ინსტალაციის შემდეგ, გადაამოწმეთ, რომ `sd` მუშაობს:

```bash
sd --version
```

მოსალოდნელი გამოტანა:

```
sd 0.3.0
```

სრული სისტემის სტატუსის, სიგნატურების მონაცემთა ბაზის ჩათვლით, შემოწმება:

```bash
sd info
```

ეს აჩვენებს დაინსტალირებულ ვერსიას, სიგნატურების რაოდენობას, YARA წესების რაოდენობას და მონაცემთა ბაზის გზებს.

## დეინსტალაცია

### სკრიპტი / Cargo-ს ინსტალაცია

```bash
# ბინარის ამოღება
sudo rm /usr/local/bin/sd
# ან თუ Cargo-ს საშუალებით იყო დაინსტალირებული
rm -f ~/.local/bin/sd

# სიგნატურების მონაცემთა ბაზისა და კონფიგურაციის ამოღება
rm -rf ~/.config/sd
rm -rf ~/.local/share/sd
```

### Docker

```bash
docker stop sd && docker rm sd
docker rmi ghcr.io/sylvode/sd:latest
```

## შემდეგი ნაბიჯები

- [სწრაფი დაწყება](#quickstart) -- 5 წუთში სკანირების დაწყება
- [ფაილებისა და დირექტორიების სკანირება](/ka/sd/scanning/#file-scan) -- `sd scan` ბრძანების სრული ცნობარი
- [გამოვლენის ძრავის მიმოხილვა](/ka/sd/detection/) -- მრავალ შრეიანი კონვეიერის გაგება

---

## სწრაფი დაწყება {#quickstart}

ეს სახელმძღვანელო გაძღვება ნულიდან პირველ მავნე პროგრამათა სკანირებამდე 5 წუთზე ნაკლებ დროში. ბოლოს SD დაინსტალირებული, სიგნატურები განახლებული და რეალურ დროში მონიტორინგი გაშვებული გეყოლებათ.

::: tip წინაპირობები
Linux ან macOS სისტემა `curl`-ის დაინსტალირებით გჭირდებათ. სხვა მეთოდებისა და პლატფორმის დეტალებისთვის იხილეთ [ინსტალაციის სახელმძღვანელო](/ka/sd/getting-started/installation).
:::

### ნაბიჯი 1: SD-ის ინსტალაცია

ინსტალაციის სკრიპტით ყველაზე ახლო გამოშვების ჩამოტვირთვა და ინსტალაცია:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

ინსტალაციის გადამოწმება:

```bash
sd --version
```

უნდა ნახოთ ასეთი გამოტანა:

```
sd 0.3.0
```

### ნაბიჯი 2: სიგნატურების მონაცემთა ბაზის განახლება

SD ჩაშენებული blocklist-ით მოყვება, მაგრამ სრული დაცვისთვის უახლესი საფრთხეთა ინტელექტის ჩამოტვირთვა გჭირდებათ. `update` ბრძანება ყველა კონფიგურირებული წყაროდან ჰეშ-სიგნატურებსა და YARA წესებს ჩამოტვირთავს:

```bash
sd update
```

მოსალოდნელი გამოტანა:

```
[INFO] Updating hash signatures...
[INFO]   MalwareBazaar: 12,847 hashes (last 48h)
[INFO]   URLhaus: 8,234 hashes
[INFO]   Feodo Tracker: 1,456 hashes
[INFO]   ThreatFox: 5,891 hashes
[INFO] Updating YARA rules...
[INFO]   Built-in rules: 64
[INFO]   Yara-Rules/rules: 12,400
[INFO]   Neo23x0/signature-base: 8,200
[INFO]   ReversingLabs: 9,500
[INFO]   ESET IOC: 3,800
[INFO]   InQuest: 4,836
[INFO] Signature database updated successfully.
[INFO] Total: 28,428 hashes, 38,800 YARA rules
```

::: tip სრული განახლება
VirusShare-ის სრული მონაცემთა ბაზის (20M+ MD5 ჰეში) ჩასართავად გაუშვით:
```bash
sd update --full
```
ეს მეტ დროს მოითხოვს, მაგრამ ჰეშ-ს მაქსიმალური გამოყენება უზრუნველყოფს.
:::

### ნაბიჯი 3: ფაილის ან დირექტორიის სკანირება

ერთი საეჭვო ფაილის სკანირება:

```bash
sd scan /path/to/suspicious_file
```

მთელი დირექტორიის რეკურსიული სკანირება:

```bash
sd scan /home --recursive
```

სუფთა დირექტორიის მაგალითთი გამოტანა:

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 0
Status:  CLEAN

Duration: 2.3s
```

საფრთხეების პოვნის შემთხვევაში გამოტანა:

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 2

  [MALICIOUS] /home/user/downloads/invoice.exe
    Match: SHA-256 hash (MalwareBazaar)
    Family: Emotet
    Action: None (use --auto-quarantine to isolate)

  [SUSPICIOUS] /home/user/downloads/tool.bin
    Match: Heuristic analysis
    Score: 45/100
    Findings: High entropy (7.8), UPX packed
    Action: None

Duration: 3.1s
```

### ნაბიჯი 4: შედეგების განხილვა და ქმედებების განხორციელება

ავტომატიზაციისთვის ან ჟურნალის ჩაწერისთვის შესაფერი დეტალური JSON ანგარიში:

```bash
sd scan /home --recursive --json
```

```json
{
  "scan_id": "a1b2c3d4",
  "timestamp": "2026-03-21T10:00:00Z",
  "files_scanned": 1847,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "detection_layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924..."
    }
  ],
  "duration_ms": 3100
}
```

სკანირების დროს გამოვლენილი საფრთხეების ავტომატური კარანტინიზაციისთვის:

```bash
sd scan /home --recursive --auto-quarantine
```

კარანტინიზებული ფაილები უსაფრთხო, დაშიფრულ დირექტორიაში გადადის. მათი ჩამოთვლა და აღდგენა შეგიძლიათ:

```bash
# კარანტინიზებული ფაილების ჩამოთვლა
sd quarantine list

# ფაილის კარანტინის ID-ით აღდგენა
sd quarantine restore QR-20260321-001
```

::: warning კარანტინი
კარანტინიზებული ფაილები დაშიფრულია და შემთხვევით ვერ შესრულდება. `sd quarantine restore` გამოიყენეთ მხოლოდ მაშინ, თუ დარწმუნებული ხართ, რომ ფაილი false positive-ია.
:::

### ნაბიჯი 5: რეალურ დროში მონიტორინგის ჩართვა

დირექტორიებში ახალი ან შეცვლილი ფაილების სათვალთვალოდ რეალურ დროში მონიტორის გაშვება:

```bash
sd monitor /home /tmp /var/www
```

მონიტორი წინა პლანში მუშაობს და ფაილებს მათი შექმნის ან ცვლილების მომენტში ასკანირებს:

```
[INFO] Monitoring 3 directories...
[INFO] Press Ctrl+C to stop.
[2026-03-21 10:05:32] SCAN /home/user/downloads/update.bin → CLEAN
[2026-03-21 10:07:15] SCAN /tmp/payload.sh → [MALICIOUS] YARA: linux_backdoor_reverse_shell
```

ფონური სერვისის სახით მონიტორის გასაშვებად:

```bash
# systemd სერვისის ინსტალაცია და გაშვება
sd service install
sd service start

# სერვისის სტატუსის შემოწმება
sd service status
```

### რა გაქვთ ახლა

ამ ნაბიჯების შესრულების შემდეგ თქვენი სისტემა შეიცავს:

| კომპონენტი | სტატუსი |
|-----------|--------|
| `sd` ბინარი | PATH-ში ინსტალირებული |
| ჰეშ-მონაცემთა ბაზა | 28,000+ SHA-256/MD5 ჰეში LMDB-ში |
| YARA წესები | 38,800+ წესი 8 წყაროდან |
| რეალურ დროში მონიტორი | მითითებულ დირექტორიებს ადევნებს თვალს |

### შემდეგი ნაბიჯები

- [ფაილებისა და დირექტორიების სკანირება](/ka/sd/scanning/#file-scan) -- შეისწავლეთ `sd scan`-ის ყველა პარამეტრი, ნაკადების, გამონაკლისების და ზომის ლიმიტების ჩათვლით
- [მეხსიერების სკანირება](/ka/sd/scanning/#memory-scan) -- გაშვებული პროცესების მეხსიერებაში in-memory საფრთხეების სკანირება
- [Rootkit-ის გამოვლენა](/ka/sd/scanning/#rootkit) -- ბირთვული და user-space rootkit-ების შემოწმება
- [გამოვლენის ძრავა](/ka/sd/detection/) -- მრავალ შრეიანი კონვეიერის მუშაობის გაგება
- [YARA წესები](/ka/sd/detection/#yara-rules) -- წესების წყაროებისა და მომხმარებლის წესების შესახებ
