---
title: სკანირება
---

# სკანირება

---

## ფაილებისა და დირექტორიების სკანირება {#file-scan}

`sd scan` ბრძანება ფაილებისა და დირექტორიების მავნე პროგრამებზე შემოწმების მთავარი საშუალებაა. ის ყოველ ფაილს მრავალ შრეიანი გამოვლენის კონვეიერში -- ჰეშ-შეჯამება, YARA წესები და ევრისტიკული ანალიზი -- ატარებს და ყოველი ფაილისთვის განაჩენს ავარტა.

### საბაზისო გამოყენება

ერთი ფაილის სკანირება:

```bash
sd scan /path/to/file
```

დირექტორიის სკანირება (ნაგულისხმევად არა-რეკურსიული):

```bash
sd scan /home/user/downloads
```

დირექტორიისა და ყველა ქვე-დირექტორიის სკანირება:

```bash
sd scan /home --recursive
```

### ბრძანების პარამეტრები

| პარამეტრი | მოკლე | ნაგულისხმევი | აღწერა |
|--------|-------|---------|-------------|
| `--recursive` | `-r` | გამორთ. | ქვე-დირექტორიებში შესვლა |
| `--json` | `-j` | გამორთ. | შედეგების JSON ფორმატში გამოტანა |
| `--threads` | `-t` | CPU ბირთვები | პარალელური სკანირების ნაკადების რაოდენობა |
| `--auto-quarantine` | `-q` | გამორთ. | გამოვლენილი საფრთხეების ავტომატური კარანტინიზება |
| `--remediate` | | გამორთ. | ავტომატური remediation-ის მცდელობა (პოლიტიკის მიხედვით წაშლა/კარანტინი) |
| `--exclude` | `-e` | არცერთი | ფაილების ან დირექტორიების გამოსართავი glob შაბლონი |
| `--report` | | არცერთი | სკანირების ანგარიშის ფაილის გზაზე ჩაწერა |
| `--max-size-mb` | | 100 | ამ ზომაზე (მეგაბაიტი) დიდი ფაილების გამოტოვება |
| `--no-yara` | | გამორთ. | YARA წესების სკანირების გამოტოვება |
| `--no-heuristics` | | გამორთ. | ევრისტიკული ანალიზის გამოტოვება |
| `--min-severity` | | `suspicious` | მინიმალური სიმძიმე ანგარიშისთვის (`suspicious` ან `malicious`) |

### გამოვლენის ნაკადი

`sd scan`-ის მიერ ფაილის დამუშავებისას ის გამოვლენის კონვეიერში ამ თანმიმდევრობით გადის:

```
File → Magic Number Detection → Determine File Type
  │
  ├─ Layer 1: SHA-256 Hash Lookup (LMDB)
  │   Hit → MALICIOUS (instant, ~1μs per file)
  │
  ├─ Layer 2: YARA-X Rule Scan (38,800+ rules)
  │   Hit → MALICIOUS with rule name
  │
  ├─ Layer 3: Heuristic Analysis (file-type-aware)
  │   Score ≥ 60 → MALICIOUS
  │   Score 30-59 → SUSPICIOUS
  │   Score < 30 → CLEAN
  │
  └─ Result Aggregation → highest severity wins
```

კონვეიერი short-circuit-ს ახდენს: ჰეშ-შეჯამების პოვნისას ამ ფაილისთვის YARA და ევრისტიკული ანალიზი გამოტოვდება. ეს დიდი დირექტორიების სკანირებას სწრაფს ხდის -- ყველაზე სუფთა ფაილი ჰეშ-შრეზე მიკროწამებში გადაჭრა.

### გამოტანის ფორმატები

#### ადამიანისთვის წასაკითხი (ნაგულისხმევი)

```bash
sd scan /home/user/downloads --recursive
```

```
SD Scan Report
==================
Scanned: 3,421 files (1.2 GB)
Skipped: 14 files (exceeded max size)
Threats: 3 (2 malicious, 1 suspicious)

  [MALICIOUS] /home/user/downloads/invoice.exe
    Layer:   Hash match (SHA-256)
    Source:  MalwareBazaar
    Family:  Emotet
    SHA-256: e3b0c44298fc1c149afbf4c8996fb924...

  [MALICIOUS] /home/user/downloads/patch.scr
    Layer:   YARA rule
    Rule:    win_ransomware_lockbit3
    Source:  ReversingLabs

  [SUSPICIOUS] /home/user/downloads/updater.bin
    Layer:   Heuristic analysis
    Score:   42/100
    Findings:
      - High section entropy: 7.91 (packed)
      - Suspicious API imports: VirtualAllocEx, WriteProcessMemory
      - Non-standard PE timestamp

Duration: 5.8s (589 files/s)
```

#### JSON გამოტანა

```bash
sd scan /path --recursive --json
```

```json
{
  "scan_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "timestamp": "2026-03-21T14:30:00Z",
  "files_scanned": 3421,
  "files_skipped": 14,
  "total_bytes": 1288490188,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
      "md5": "d41d8cd98f00b204e9800998ecf8427e"
    }
  ],
  "duration_ms": 5800,
  "throughput_files_per_sec": 589
}
```

#### ანგარიშის ფაილი

შედეგების არქივირებისთვის ფაილში ჩაწერა:

```bash
sd scan /srv/web --recursive --report /var/log/sd/scan-report.json
```

### გამორიცხვის შაბლონები

glob შაბლონების შემჯამებელი ფაილების ან დირექტორიების გამოსართავად `--exclude`-ის გამოყენება. მრავალი შაბლონის მითითება შეიძლება:

```bash
sd scan /home --recursive \
  --exclude "*.log" \
  --exclude "node_modules/**" \
  --exclude ".git/**" \
  --exclude "/home/user/VMs/**"
```

::: tip წარმადობა
`node_modules`, `.git` და ვირტუალური მანქანის სურათების მსგავსი დიდი დირექტორიების გამორიცხვა სკანირების სიჩქარეს მნიშვნელოვნად ზრდის.
:::

### ავტო-კარანტინიზება

`--auto-quarantine` ნიშანი სკანირებისას გამოვლენილ საფრთხეებს კარანტინის ვოლტში გადაიტანს:

```bash
sd scan /tmp --recursive --auto-quarantine
```

```
[MALICIOUS] /tmp/dropper.exe → Quarantined (QR-20260321-007)
```

კარანტინიზებული ფაილები AES-256-ით დაშიფრულია და `~/.local/share/sd/quarantine/`-ში ინახება. მათი შემთხვევით შესრულება შეუძლებელია. დეტალებისთვის იხილეთ [კარანტინის დოკუმენტაცია](/ka/sd/quarantine/).

### გამოყენების სცენარები

#### CI/CD კონვეიერის სკანი

Build არტეფაქტების სკანირება deploy-მდე:

```bash
sd scan ./dist --recursive --json --min-severity suspicious
```

ავტომატიზაციისთვის გასვლის კოდის გამოყენება: `0` = სუფთა, `1` = საფრთხეები ნაპოვნია, `2` = სკანირების შეცდომა.

#### ვებ-სერვერის ყოველდღიური სკანი

ვებ-ხელმისაწვდომი დირექტორიების ღამის სკანირების დაგეგმვა:

```bash
sd scan /var/www /srv/uploads --recursive \
  --auto-quarantine \
  --report /var/log/sd/daily-$(date +%Y%m%d).json \
  --exclude "*.log"
```

#### სასამართლო გამოძიება

მხოლოდ-წასაკითხ რეჟიმში დამაგრებული disk image-ის სკანირება:

```bash
sudo mount -o ro /dev/sdb1 /mnt/evidence
sd scan /mnt/evidence --recursive --json --threads 1 --max-size-mb 500
```

::: warning დიდი სკანირებები
მილიონობით ფაილის სკანირებისას `--threads`-ით რესურსების გამოყენება გააკონტროლეთ და `--max-size-mb`-ით სკანირების შენელებადი ზემოდიდი ფაილები გამოტოვეთ.
:::

#### სახლის დირექტორიის სწრაფი შემოწმება

გავრცელებული საფრთხის ადგილების სწრაფი სკანი:

```bash
sd scan ~/Downloads ~/Desktop /tmp --recursive
```

### წარმადობის დარეგულირება

| ფაილები | სავარაუდო დრო | შენიშვნები |
|-------|-------------------|-------|
| 1,000 | < 1 წამი | ჰეშ-შრე უმეტეს ფაილს წყვეტს |
| 10,000 | 2-5 წამი | YARA წესები ფაილზე ~0.3 მწმ-ს ამატებს |
| 100,000 | 20-60 წამი | ფაილის ზომებსა და ტიპებზეა დამოკიდებული |
| 1,000,000+ | 5-15 წუთი | `--threads` და `--exclude`-ის გამოყენება |

სკანირების სიჩქარეზე მოქმედი ფაქტორები:

- **Disk I/O** -- SSD HDD-ზე 5-10x სწრაფია random წაკითხვებისთვის
- **ფაილის ზომების განაწილება** -- ბევრი მცირე ფაილი რამდენიმე დიდზე სწრაფია
- **გამოვლენის შრეები** -- მხოლოდ-ჰეშ სკანირებები (`--no-yara --no-heuristics`) ყველაზე სწრაფია
- **ნაკადების რაოდენობა** -- მეტი ნაკადი სწრაფ შენახვის მქონე მრავალბირთვიან სისტემებზე ეხმარება

### შემდეგი ნაბიჯები

- [მეხსიერების სკანირება](#memory-scan) -- პროცესის მეხსიერების სკანირება
- [Rootkit-ის გამოვლენა](#rootkit) -- ბირთვ-დონის საფრთხეების შემოწმება
- [USB სკანირება](#usb-scan) -- მოსახსნელი მედიის სკანირება
- [გამოვლენის ძრავა](/ka/sd/detection/) -- ყოველი გამოვლენის შრის მუშაობა

---

## პროცესის მეხსიერების სკანირება {#memory-scan}

`sd scan-memory` ბრძანება პროცესების მეხსიერებას ფაილ-ლეს მავნე პროგრამების, ინჟიცირებული shellcode-ისა და in-memory საფრთხეების გამოსავლენად სკანირებს, რომლებიც disk-ს არასოდეს ეხება. ეს ტრადიციულ ფაილ-ზე დაფუძნებულ სკანირებს გვერდის ამვლელი მაღალი დონის საფრთხეების დასაჭერად აუცილებელია.

::: warning მოთხოვნები
- **Root პრივილეგიები საჭიროა** -- მეხსიერების სკანირება `/proc/<pid>/mem`-ს კითხულობს, რაც root-ს ან `CAP_SYS_PTRACE`-ს საჭიროებს.
- **მხოლოდ Linux** -- პროცესის მეხსიერების სკანირება ამჟამად Linux-ზეა მხარდაჭერილი. macOS-ის მხარდაჭერა გეგმიანია.
:::

### როგორ მუშაობს

პროცესის მეხსიერების სკანირება გაშვებული პროცესის ვირტუალური მეხსიერების მართვებს კითხულობს და ფაილის სკანირებისთვის გამოყენებულ იმავე გამოვლენის კონვეიერს იყენებს:

1. **მეხსიერების რეგიონების ჩამოთვლა** -- `/proc/<pid>/maps`-ის პარსინგი წასაკითხი მეხსიერების სეგმენტების (heap, stack, ანონიმური მართვები, mapped ფაილები) საპოვნელად.
2. **მეხსიერების შინაარსის წაკითხვა** -- ყოველი რეგიონის `/proc/<pid>/mem`-დან წაკითხვა.
3. **YARA წესების სკანი** -- in-memory YARA წესების გამოყენება, ოპტიმიზირებული shellcode შაბლონების, ინჟიცირებული DLL-ებისა და მეხსიერებაში ცნობილი მავნე პროგრამის სიგნატურების გამოსავლენად.
4. **შაბლონ-ანალიზი** -- საეჭვო შაბლონების შემოწმება, მათ შორის RWX მეხსიერების რეგიონები, ფაილ-ლეს მართვებში PE headers და ცნობილი exploit payload-ები.

### საბაზისო გამოყენება

ყველა გაშვებული პროცესის სკანირება:

```bash
sudo sd scan-memory
```

PID-ით კონკრეტული პროცესის სკანირება:

```bash
sudo sd scan-memory --pid 1234
```

რამდენიმე კონკრეტული პროცესის სკანირება:

```bash
sudo sd scan-memory --pid 1234 --pid 5678 --pid 9012
```

### ბრძანების პარამეტრები

| პარამეტრი | მოკლე | ნაგულისხმევი | აღწერა |
|--------|-------|---------|-------------|
| `--pid` | `-p` | ყველა | მხოლოდ მითითებული პროცესის ID-ის სკანირება (განმეორებადი) |
| `--json` | `-j` | გამორთ. | შედეგების JSON ფორმატში გამოტანა |
| `--exclude-pid` | | არცერთი | კონკრეტული PID-ების სკანირებიდან გამორიცხვა |
| `--exclude-user` | | არცერთი | კონკრეტული მომხმარებლის პროცესების გამორიცხვა |
| `--min-region-size` | | 4096 | სკანირებისთვის მეხსიერების მინიმალური რეგიონის ზომა (ბაიტი) |
| `--skip-mapped-files` | | გამორთ. | ფაილ-backed მეხსიერების რეგიონების გამოტოვება |

### გამოტანის მაგალითი

```bash
sudo sd scan-memory
```

```
SD Memory Scan Report
=========================
Processes scanned: 142
Memory regions scanned: 8,451
Total memory scanned: 4.2 GB

  [MALICIOUS] PID 3847 (svchost)
    Region:  0x7f4a00000000-0x7f4a00040000 (anon, RWX)
    Match:   YARA rule: memory_cobalt_strike_beacon
    Details: CobaltStrike Beacon shellcode detected in anonymous RWX mapping

  [SUSPICIOUS] PID 12045 (python3)
    Region:  0x7f8b10000000-0x7f8b10010000 (anon, RWX)
    Match:   Pattern analysis
    Details: Executable code in anonymous RWX region, possible shellcode injection

Duration: 12.4s
```

#### JSON გამოტანა

```bash
sudo sd scan-memory --pid 3847 --json
```

```json
{
  "scan_type": "memory",
  "timestamp": "2026-03-21T15:00:00Z",
  "processes_scanned": 1,
  "regions_scanned": 64,
  "threats": [
    {
      "pid": 3847,
      "process_name": "svchost",
      "region_start": "0x7f4a00000000",
      "region_end": "0x7f4a00040000",
      "region_perms": "rwx",
      "region_type": "anonymous",
      "verdict": "malicious",
      "rule": "memory_cobalt_strike_beacon",
      "description": "CobaltStrike Beacon shellcode detected"
    }
  ]
}
```

### გამოყენების შემთხვევები

#### ინციდენტზე რეაგირება

აქტიური გამოძიების დროს ყველა პროცესის კომპრომეტირებული სერვისების საპოვნელად სკანირება:

```bash
sudo sd scan-memory --json > /evidence/memory-scan-$(date +%s).json
```

#### ფაილ-ლეს მავნე პროგრამის გამოვლენა

თანამედროვე მავნე პროგრამა ხშირად disk-ზე ჩაწერის გარეშე მხოლოდ მეხსიერებაში სრულდება. გავრცელებული ტექნიკები:

- **პროცესის ინჟექცია** -- მავნე პროგრამა `ptrace`-ით ან `/proc/pid/mem` ჩაწერებით ლეგიტიმური პროცესებში კოდს ანჟიცირებს
- **Reflective DLL ჩატვირთვა** -- DLL ფაილური სისტემის შეხების გარეშე მეხსიერებიდან იტვირთება
- **Shellcode-ის შესრულება** -- Raw shellcode RWX მეხსიერებაში განაწილდება და პირდაპირ სრულდება

`sd scan-memory` ამ შაბლონებს ამ ინდიკატორებზე ძებნით ადგენს:

| ინდიკატორი | აღწერა |
|-----------|-------------|
| RWX ანონიმური მართვები | ფაილ-ლეს მეხსიერებაში შესრულებადი კოდი |
| მეხსიერებაში PE headers | Windows PE სტრუქტურები Linux პროცესის მეხსიერებაში (კროს-პლატფორმული payload-ები) |
| ცნობილი shellcode სიგნატურები | Metasploit, CobaltStrike, Sliver beacon შაბლონები |
| საეჭვო syscall stub-ები | Hooked ან patched syscall entry points |

#### სერვერის ჯანმრთელობის შემოწმება

პროდაქციულ სერვერებზე პერიოდული მეხსიერების სკანების გაშვება:

```bash
# cron-ში დამატება: ყოველ 6 საათში სკანი
0 */6 * * * root /usr/local/bin/sd scan-memory --json --exclude-user nobody >> /var/log/sd/memory-scan.log 2>&1
```

::: tip წარმადობაზე გავლენა
მეხსიერების სკანირება პროცესის მეხსიერებას კითხულობს და შეიძლება I/O-ს მოკლედ გაზარდოს. პროდაქციულ სერვერებზე დაბალი დატვირთვის პერიოდებში სკანირებაზე ან არაკრიტიკული პროცესების გამორიცხვაზე იფიქრეთ.
:::

### შეზღუდვები

- მეხსიერების სკანირება სკანის დროს პროცესის მეხსიერების სნეფ-შოტს კითხულობს. სწრაფად ცვალებადი მეხსიერების რეგიონები შეიძლება არასრულ შედეგებს გამოიღებს.
- ბირთვის მეხსიერება `scan-memory`-ით არ სკანირდება. ბირთვ-დონის საფრთხეების გამოსავლენად `sd check-rootkit`-ის გამოყენება.
- ძლიერ ობფუსცირებული ან დაშიფრული in-memory payload-ები შეიძლება YARA წესებს გაასცდნენ. შაბლონ-ანალიზის შრე მეორადი გამოვლენის მექანიზმს გვთავაზობს.

### შემდეგი ნაბიჯები

- [Rootkit-ის გამოვლენა](#rootkit) -- ბირთვ- და userspace rootkit-ების გამოვლენა
- [ფაილებისა და დირექტორიების სკანირება](#file-scan) -- ტრადიციული ფაილ-ზე დაფუძნებული სკანირება
- [YARA წესები](/ka/sd/detection/#yara-rules) -- მეხსიერების სკანირებისთვის გამოყენებული rule engine
- [გამოვლენის ძრავა](/ka/sd/detection/) -- ყველა გამოვლენის შრის ერთობლივი მუშაობა

---

## Rootkit-ის გამოვლენა {#rootkit}

`sd check-rootkit` ბრძანება ბირთვ-დონისა და userspace rootkit-ების გამოსავლენად სისტემის სიღრმისეულ მთლიანობის შემოწმებებს ახდენს. Rootkit-ები მავნე პროგრამის ყველაზე საშიში სახეობებს შორისაა, რადგან თავიანთ არსებობას სტანდარტული სისტემის ინსტრუმენტებისგან მალავს და ამ გზით ჩვეულებრივი ფაილ-სკანერებისთვის უხილავი ხდება.

::: warning მოთხოვნები
- **Root პრივილეგიები საჭიროა** -- rootkit-ის გამოვლენა ბირთვის მონაცემ-სტრუქტურებსა და სისტემის შიდა ნაწილებს კითხულობს.
- **მხოლოდ Linux** -- ეს მახასიათებელი `/proc`-ზე, `/sys`-ზე და Linux-სპეციფიკურ ბირთვის ინტერფეისებზეა დამოკიდებული.
:::

### რას ადგენს

SD rootkit-ის არსებობას მრავალ ვექტორს ამოწმებს:

#### ბირთვ-დონის შემოწმებები

| შემოწმება | აღწერა |
|-------|-------------|
| ფარული ბირთვის მოდულები | `/proc/modules`-დან ჩატვირთული მოდულების `sysfs` ჩანაწერებთან შედარება შეუსაბამობების საპოვნელად |
| System call ცხრილის hook-ები | syscall ცხრილის ჩანაწერების ცნობილ-კარგი ბირთვის სიმბოლოებთან შედარება |
| `/proc`-ის შეუსაბამობები | `/proc`-ს ფარული, მაგრამ სხვა ინტერფეისებიდან ხილული პროცესების გამოვლენა |
| ბირთვის სიმბოლოს დამახინჯება | ძირითადი ბირთვის სტრუქტურებში შეცვლილი ფუნქციის მაჩვენებლების შემოწმება |
| Interrupt descriptor table | IDT ჩანაწერების მოულოდნელი ცვლილებების შემოწმება |

#### Userspace შემოწმებები

| შემოწმება | აღწერა |
|-------|-------------|
| ფარული პროცესები | `readdir(/proc)` შედეგების brute-force PID ჩამოთვლასთან შეჯვარება |
| LD_PRELOAD ინჟექცია | `LD_PRELOAD`-ით ან `/etc/ld.so.preload`-ით ჩატვირთული მავნე shared ბიბლიოთეკების შემოწმება |
| Binary-ის ჩანაცვლება | კრიტიკული სისტემური binary-ების მთლიანობის შედარება (`ls`, `ps`, `netstat`, `ss`, `lsof`) |
| ფარული ფაილები | `getdents` syscall-ის ინტერცეფციით დამალული ფაილების გამოვლენა |
| საეჭვო cron ჩანაწერები | ობფუსცირებული ან კოდირებული ბრძანებების crontab-ის სკანირება |
| Systemd სერვისის დამახინჯება | არაავტორიზებული ან შეცვლილი systemd unit-ების შემოწმება |
| SSH backdoor-ები | არაავტორიზებული SSH გასაღებების, შეცვლილი `sshd_config`-ის ან backdoor-ებიანი `sshd` binary-ების ძებნა |
| ქსელის მსმენელები | `ss`/`netstat`-ით ჩვენების გარეშე ფარული ქსელის socket-ების იდენტიფიცირება |

### საბაზისო გამოყენება

სრული rootkit-ის შემოწმება:

```bash
sudo sd check-rootkit
```

გამოტანის მაგალითი:

```
SD Rootkit Check
====================
System: Linux 6.12.48 x86_64
Checks: 14 performed

Kernel Checks:
  [PASS] Kernel module list consistency
  [PASS] System call table integrity
  [PASS] /proc filesystem consistency
  [PASS] Kernel symbol verification
  [PASS] Interrupt descriptor table

Userspace Checks:
  [PASS] Hidden process detection
  [WARN] LD_PRELOAD check
    /etc/ld.so.preload exists with entry: /usr/lib/libfakeroot.so
  [PASS] Critical binary integrity
  [PASS] Hidden file detection
  [PASS] Cron entry audit
  [PASS] Systemd service audit
  [PASS] SSH configuration check
  [PASS] Network listener verification
  [PASS] /dev suspicious entries

Summary: 13 passed, 1 warning, 0 critical
```

### ბრძანების პარამეტრები

| პარამეტრი | მოკლე | ნაგულისხმევი | აღწერა |
|--------|-------|---------|-------------|
| `--json` | `-j` | გამორთ. | შედეგების JSON ფორმატში გამოტანა |
| `--kernel-only` | | გამორთ. | მხოლოდ ბირთვ-დონის შემოწმებების გაშვება |
| `--userspace-only` | | გამორთ. | მხოლოდ userspace შემოწმებების გაშვება |
| `--baseline` | | არცერთი | შედარებისთვის baseline ფაილის გზა |
| `--save-baseline` | | არცერთი | მიმდინარე მდგომარეობის baseline-ად შენახვა |

### Baseline-ის შედარება

მიმდინარე მონიტორინგისთვის ცნობილ-სუფთა სისტემის მდგომარეობის baseline შექმენით და მომავალ შემოწმებებთან შეადარეთ:

```bash
# ცნობილ-სუფთა სისტემაზე baseline-ის შექმნა
sudo sd check-rootkit --save-baseline /etc/sd/rootkit-baseline.json

# მომავალი შემოწმებები baseline-თან შეადარებს
sudo sd check-rootkit --baseline /etc/sd/rootkit-baseline.json
```

Baseline ბირთვის მოდულების ჩამონათვალს, syscall ცხრილის ჰეშებს, კრიტიკული binary-ების checksums-ს და ქსელის მსმენელების მდგომარეობებს ინახავს. ნებისმიერი გადახვევა alert-ს გამოიწვევს.

### JSON გამოტანა

```bash
sudo sd check-rootkit --json
```

```json
{
  "timestamp": "2026-03-21T16:00:00Z",
  "system": {
    "kernel": "6.12.48",
    "arch": "x86_64",
    "hostname": "web-server-01"
  },
  "checks": [
    {
      "name": "kernel_modules",
      "category": "kernel",
      "status": "pass",
      "details": "142 modules, all consistent"
    },
    {
      "name": "ld_preload",
      "category": "userspace",
      "status": "warning",
      "details": "/etc/ld.so.preload contains: /usr/lib/libfakeroot.so",
      "recommendation": "Verify this entry is expected. Remove if unauthorized."
    }
  ],
  "summary": {
    "total": 14,
    "passed": 13,
    "warnings": 1,
    "critical": 0
  }
}
```

### მაგალითი: ბირთვის მოდულის Rootkit-ის გამოვლენა

Rootkit-ის მიერ ბირთვის მოდულის დამალვისას `sd check-rootkit` შეუსაბამობას ადგენს:

```
Kernel Checks:
  [CRITICAL] Kernel module list consistency
    Module found in /sys/module/ but missing from /proc/modules:
      - syskit (size: 45056, loaded at: 0xffffffffc0a00000)
    This is a strong indicator of a hidden kernel module rootkit.
    Recommendation: Boot from trusted media and investigate.
```

::: warning კრიტიკული დასკვნები
rootkit-ის შემოწმებიდან `CRITICAL` დასკვნა სერიოზულ უსაფრთხოების ინციდენტად უნდა მოეპყრათ. კომპრომეტირებულ შეიძლება სისტემაზე remediation-ის მცდელობა ნუ მოხდება. სამაგიეროდ, მანქანა იზოლირეთ და სანდო მედიიდან გამოიძიეთ.
:::

### რეგულარული შემოწმებების დაგეგმვა

rootkit-ის შემოწმებები მონიტორინგის რუტინაში შეიყვანეთ:

```bash
# Cron: ყოველ 4 საათში შემოწმება
0 */4 * * * root /usr/local/bin/sd check-rootkit --json >> /var/log/sd/rootkit-check.log 2>&1
```

### შემდეგი ნაბიჯები

- [მეხსიერების სკანირება](#memory-scan) -- გაშვებული პროცესებში in-memory საფრთხეების გამოვლენა
- [ფაილებისა და დირექტორიების სკანირება](#file-scan) -- ტრადიციული ფაილ-ზე დაფუძნებული სკანირება
- [USB სკანირება](#usb-scan) -- დაკავშირებისას მოსახსნელი მედიის სკანირება
- [გამოვლენის ძრავა](/ka/sd/detection/) -- ყველა გამოვლენის შრის მიმოხილვა

---

## USB მოწყობილობის სკანირება {#usb-scan}

`sd scan-usb` ბრძანება დაკავშირებულ მოსახსნელ USB შენახვის მოწყობილობებს ადგენს და მათ შინაარსს მავნე პროგრამებზე სკანირებს. ეს კრიტიკულია გარემოებისთვის, სადაც USB დრაივები მავნე პროგრამის მიწოდების გავრცელებული ვექტორია, მაგ., air-gapped ქსელები, გაზიარებული სამუშაო სადგურები და სამრეწველო მართვის სისტემები.

### როგორ მუშაობს

გამოძახებისას `sd scan-usb` შემდეგ ნაბიჯებს ასრულებს:

1. **მოწყობილობის აღმოჩენა** -- `/sys/block/`-ის გზით block მოწყობილობებს ჩამოთვლის და მოსახსნელ მოწყობილობებს (USB mass storage) ადგენს.
2. **Mount-ის გამოვლენა** -- ამოწმებს, დამაგრებულია თუ არა მოწყობილობა. თუ არა, შეიძლება სკანირებისთვის დროებით დირექტორიაში მხოლოდ-წასაკითხ რეჟიმში დააგრე.
3. **სრული სკანი** -- მოწყობილობის ყველა ფაილზე სრული გამოვლენის კონვეიერს (ჰეშ-შეჯამება, YARA წესები, ევრისტიკული ანალიზი) ახდენს.
4. **ანგარიში** -- ფაილ-ზე განაჩენებიანი სკანირების ანგარიშს წარმოქმნის.

::: tip ავტო-Mount
ნაგულისხმევად `sd scan-usb` უკვე დამაგრებულ მოწყობილობებს სკანირებს. სკანირებისთვის დამაუგრებელი USB მოწყობილობების მხოლოდ-წასაკითხ რეჟიმში ავტომატური დამაგრებისთვის `--auto-mount`-ის გამოყენება.
:::

### საბაზისო გამოყენება

ყველა დაკავშირებული USB შენახვის მოწყობილობის სკანირება:

```bash
sd scan-usb
```

გამოტანის მაგალითი:

```
SD USB Scan
===============
Detected USB devices:
  /dev/sdb1 → /media/user/USB_DRIVE (vfat, 16 GB)

Scanning /media/user/USB_DRIVE...
Scanned: 847 files (2.1 GB)
Threats: 1

  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe
    Layer:   YARA rule
    Rule:    win_worm_usb_spreader
    Details: USB worm with autorun.inf exploitation

Duration: 4.2s
```

### ბრძანების პარამეტრები

| პარამეტრი | მოკლე | ნაგულისხმევი | აღწერა |
|--------|-------|---------|-------------|
| `--auto-quarantine` | `-q` | გამორთ. | გამოვლენილი საფრთხეების ავტომატური კარანტინიზება |
| `--auto-mount` | | გამორთ. | დამაუგრებელი USB მოწყობილობების მხოლოდ-წასაკითხ რეჟიმში დამაგრება |
| `--device` | `-d` | ყველა | მხოლოდ კონკრეტული მოწყობილობის სკანირება (მაგ., `/dev/sdb1`) |
| `--json` | `-j` | გამორთ. | შედეგების JSON ფორმატში გამოტანა |
| `--eject-after` | | გამორთ. | სკანირების შემდეგ მოწყობილობის უსაფრთხო ამოღება |
| `--max-size-mb` | | 100 | ამ ზომაზე დიდი ფაილების გამოტოვება |

### ავტო-კარანტინიზება

USB მოწყობილობებზე ნაპოვნი საფრთხეების ავტომატური იზოლაცია:

```bash
sd scan-usb --auto-quarantine
```

```
Scanning /media/user/USB_DRIVE...
  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe → Quarantined (QR-20260321-012)
  [MALICIOUS] /media/user/USB_DRIVE/.hidden/payload.bin → Quarantined (QR-20260321-013)

Threats quarantined: 2
Safe to use: Review remaining files before opening.
```

::: warning მნიშვნელოვანი
USB სკანირებასთან `--auto-quarantine`-ის გამოყენებისას მავნე ფაილები ჰოსტ მანქანის ლოკალური კარანტინის ვოლტში გადადის, USB მოწყობილობიდან კი არ იშლება. USB-ზე ორიგინალური ფაილები `--remediate`-ის გამოყენების გარეშე რჩება.
:::

### კონკრეტული მოწყობილობების სკანირება

რამდენიმე USB მოწყობილობის დაკავშირებისას კონკრეტულის სკანირება:

```bash
sd scan-usb --device /dev/sdb1
```

სკანირების გარეშე გამოვლენილი USB მოწყობილობების ჩამოთვლა:

```bash
sd scan-usb --list
```

```
Detected USB storage devices:
  1. /dev/sdb1  Kingston DataTraveler  16 GB  vfat  Mounted: /media/user/USB_DRIVE
  2. /dev/sdc1  SanDisk Ultra          64 GB  exfat Not mounted
```

### JSON გამოტანა

```bash
sd scan-usb --json
```

```json
{
  "scan_type": "usb",
  "timestamp": "2026-03-21T17:00:00Z",
  "devices": [
    {
      "device": "/dev/sdb1",
      "label": "USB_DRIVE",
      "filesystem": "vfat",
      "size_gb": 16,
      "mount_point": "/media/user/USB_DRIVE",
      "files_scanned": 847,
      "threats": [
        {
          "path": "/media/user/USB_DRIVE/autorun.exe",
          "verdict": "malicious",
          "layer": "yara",
          "rule": "win_worm_usb_spreader"
        }
      ]
    }
  ]
}
```

### USB-ის გავრცელებული საფრთხეები

USB მოწყობილობები ხშირად შემდეგი ტიპის მავნე პროგრამების მისაწოდებლად გამოიყენება:

| საფრთხის ტიპი | აღწერა | გამოვლენის შრე |
|-------------|-------------|-----------------|
| Autorun ჭიები | `autorun.inf`-ის Windows-ზე შესასრულებლად ექსპლოიტი | YARA წესები |
| USB dropper-ები | შენიღბული შესრულებადი ფაილები (მაგ., `document.pdf.exe`) | ევრისტიკა + YARA |
| BadUSB payload-ები | HID ემულაციის შეტევებზე სამიზნე სკრიპტები | ფაილ-ანალიზი |
| გამოსასყიდი პროგრამების გადამტანები | კოპირებისას გამოსააქტიურებელი დაშიფრული payload-ები | ჰეში + YARA |
| მონაცემების ექსფილტრაციის ინსტრუმენტები | მონაცემების შეგროვება-ამოღებისთვის შემუშავებული პროგრამები | ევრისტიკული ანალიზი |

### რეალურ დროში მონიტორინგთან ინტეგრაცია

USB სკანირება `sd monitor` დემონთან კომბინირება USB მოწყობილობების დაკავშირებისას ავტომატური სკანირებისთვის:

```bash
sd monitor --watch-usb /home /tmp
```

ეს რეალურ დროში ფაილ-მონიტორს იწყებს და USB ავტო-სკანის შესაძლებლობას ამატებს. udev-ის გზით ახალი USB მოწყობილობის გამოვლენისას ის ავტომატურად სკანირდება.

::: tip Kiosk რეჟიმი
საჯარო ტერმინალებისა ან გაზიარებული სამუშაო სადგურებისთვის `--watch-usb` და `--auto-quarantine`-ის კომბინაცია მომხმარებლის ჩარევის გარეშე USB მოწყობილობებიდან საფრთხეების ავტომატური გაუვნებელყოფას იძლევა.
:::

### შემდეგი ნაბიჯები

- [ფაილებისა და დირექტორიების სკანირება](#file-scan) -- `sd scan`-ის სრული ცნობარი
- [მეხსიერების სკანირება](#memory-scan) -- პროცესის მეხსიერების სკანირება
- [Rootkit-ის გამოვლენა](#rootkit) -- სისტემ-დონის საფრთხეების შემოწმება
- [გამოვლენის ძრავა](/ka/sd/detection/) -- მრავალ შრეიანი კონვეიერის მუშაობა
