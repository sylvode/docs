---
title: CLI ბრძანებების ცნობარი
description: "ყველა 27 sd CLI ქვე-ბრძანების სრული ცნობარი, კატეგორიების მიხედვით დაყოფილი, გლობალური პარამეტრებით და სწრაფი გამოყენების მაგალითებით."
---
# CLI ბრძანებების ცნობარი

`sd` ბრძანებათა სტრიქონის ინტერფეისი 27 ქვე-ბრძანებას 10 კატეგორიად სთავაზობს. ეს გვერდი სწრაფი ცნობარის ინდექსის სახით მუშაობს. თითოეული ბრძანება მის დეტალურ დოკუმენტაციის გვერდზე მიგვიყვანს, სადაც ხელმისაწვდომია.

## გლობალური პარამეტრები

ეს ნიშნები ნებისმიერ ქვე-ბრძანებას გადაეცემა:

| ნიშანი | ნაგულისხმევი | აღწერა |
|------|---------|-------------|
| `--log-level <LEVEL>` | `warn` | ჟურნალის დეტალობა: `trace`, `debug`, `info`, `warn`, `error` |
| `--data-dir <PATH>` | `~/.sd` | სიგნატურების, კარანტინის, კონფიგურაციისა და დანამატების ძირეული მონაცემთა დირექტორია |
| `--help` | -- | ნებისმიერი ბრძანების ან ქვე-ბრძანების დახმარების ჩვენება |
| `--version` | -- | ძრავის ვერსიის ჩვენება |

```bash
# Debug ჟურნალის ჩართვა
sd --log-level debug scan /tmp

# მომხმარებლის მონაცემთა დირექტორიის გამოყენება
sd --data-dir /opt/sd scan /home
```

## სკანირება

მოთხოვნით ფაილებისა და სისტემის სკანირების ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `sd scan <PATH>` | ფაილის ან დირექტორიის საფრთხეებზე სკანირება |
| `sd scan-memory` | გაშვებული პროცესის მეხსიერების სკანირება (მხოლოდ Linux, root საჭიროა) |
| `sd scan-usb [DEVICE]` | USB/მოხსნადი მოწყობილობების სკანირება |
| `sd check-rootkit` | Rootkit-ის ნიშნების შემოწმება (მხოლოდ Linux) |

```bash
# დირექტორიის რეკურსიული სკანირება ავტო-კარანტინიზაციით
sd scan /home --auto-quarantine

# JSON გამოტანით სკანირება ავტომატიზაციისთვის
sd scan /tmp --json

# 4 ნაკადით და HTML ანგარიშით სკანირება
sd scan /var --threads 4 --report /tmp/report.html

# შაბლონების გამორიცხვა
sd scan /home --exclude "*.log" --exclude "/home/user/.cache"

# სკანირება და ავტო-რემედიაცია (პროცესის შეჩერება, კარანტინიზება, persistence-ის გაწმენდა)
sd scan /tmp --remediate

# პროცესის მეხსიერების სკანირება
sudo sd scan-memory
sudo sd scan-memory --pid 1234

# USB მოწყობილობების სკანირება
sd scan-usb
sd scan-usb /dev/sdb1 --auto-quarantine

# Rootkit-ების შემოწმება
sudo sd check-rootkit
sudo sd check-rootkit --json
```

## რეალურ დროში მონიტორინგი

ფაილური სისტემის უწყვეტი მონიტორინგისა და ფონური დემონის ოპერაციის ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `sd monitor <PATHS...>` | ფაილური სისტემის რეალურ დროში მონიტორინგის გაშვება |
| `sd daemon [PATHS...]` | ფონური დემონის სახით მონიტორინგით და ავტო-განახლებებით გაშვება |

```bash
# /home და /tmp ცვლილებებისთვის მონიტორი
sd monitor /home /tmp

# ბლოკ-რეჟიმით მონიტორი (fanotify, root საჭიროა)
sudo sd monitor /home --block

# ნაგულისხმევი გზებით (/home, /tmp) დემონის გაშვება
sd daemon

# მომხმარებლის განახლების ინტერვალით (ყოველ 2 საათში) დემონი
sd daemon /home /tmp /var --update-hours 2
```

## კარანტინის მართვა

AES-256-GCM დაშიფრული კარანტინის ვოლტის მართვის ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `sd quarantine list` | ყველა კარანტინიზებული ფაილის ჩამოთვლა |
| `sd quarantine restore <ID>` | კარანტინიზებული ფაილის საწყის ადგილზე აღდგენა |
| `sd quarantine delete <ID>` | კარანტინიზებული ფაილის სამუდამოდ წაშლა |
| `sd quarantine delete-all` | ყველა კარანტინიზებული ფაილის სამუდამოდ წაშლა |
| `sd quarantine stats` | კარანტინის ვოლტის სტატისტიკის ჩვენება |

```bash
# კარანტინიზებული ფაილების ჩამოთვლა
sd quarantine list

# ფაილის აღდგენა (ID-ის პირველი 8 სიმბოლო)
sd quarantine restore a1b2c3d4

# ალტერნატიულ გზაზე აღდგენა
sd quarantine restore a1b2c3d4 --to /tmp/recovered/

# კონკრეტული ჩანაწერის წაშლა
sd quarantine delete a1b2c3d4

# ყველა ჩანაწერის წაშლა (დადასტურების მოთხოვნით)
sd quarantine delete-all

# ყველა ჩანაწერის წაშლა დადასტურების გარეშე
sd quarantine delete-all --yes

# კარანტინის სტატისტიკის ნახვა
sd quarantine stats
```

## სიგნატურების მართვა

საფრთხეთა სიგნატურების განახლებისა და იმპორტის ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `sd update` | სიგნატურების მონაცემთა ბაზის განახლებების შემოწმება და გამოყენება |
| `sd import <FILE>` | blocklist ფაილიდან ჰეშ-სიგნატურების იმპორტი |
| `sd import-clamav <FILES...>` | ClamAV სიგნატურების ფაილების იმპორტი (.cvd, .hdb, .hsb) |
| `sd info` | ძრავის ვერსიის, სიგნატურების სტატუსისა და სისტემის ინფო ჩვენება |

```bash
# სიგნატურების განახლება
sd update

# ჩამოტვირთვის გარეშე განახლებების შემოწმება
sd update --check-only

# ხელახლა ჩამოტვირთვის აიძულება
sd update --force

# მომხმარებლის ჰეშ-ფაილის იმპორტი
sd import /path/to/hashes.txt

# ClamAV სიგნატურების იმპორტი
sd import-clamav main.cvd daily.cvd

# ძრავის ინფოს ჩვენება
sd info
```

## კონფიგურაცია

ძრავის კონფიგურაციისა და remediaton პოლიტიკის მართვის ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `sd config show` | მიმდინარე კონფიგურაციის ჩვენება |
| `sd config set <KEY> <VALUE>` | კონფიგურაციის მნიშვნელობის დაყენება |
| `sd config reset` | კონფიგურაციის ნაგულისხმევ მნიშვნელობებზე დაბრუნება |
| `sd policy show` | remediation პოლიტიკის ჩვენება |
| `sd policy set <KEY> <VALUE>` | remediation პოლიტიკის მნიშვნელობის დაყენება |
| `sd policy reset` | remediation პოლიტიკის ნაგულისხმევ მნიშვნელობებზე დაბრუნება |

```bash
# კონფიგის ჩვენება
sd config show

# სკანირების ნაკადების დაყენება
sd config set scan.threads 8

# ნაგულისხმევ მნიშვნელობებზე დაბრუნება
sd config reset

# remediation პოლიტიკის ჩვენება
sd policy show
```

დეტალებისთვის იხილეთ [კონფიგურაციის მიმოხილვა](/ka/sd/configuration/) და [კონფიგურაციის ცნობარი](/ka/sd/configuration/#reference).

## დაგეგმილი სკანირება

სისტემის ტაიმერებით ან cron-ით განმეორებადი სკანირების მართვის ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `sd schedule add <PATH>` | განმეორებადი დაგეგმილი სკანირების რეგისტრაცია |
| `sd schedule remove` | დაგეგმილი სკანირების ამოღება |
| `sd schedule status` | მიმდინარე განრიგის სტატუსის ჩვენება |

```bash
# /home-ის კვირეული სკანირების დაგეგმვა
sd schedule add /home --frequency weekly

# ყოველდღიური სკანირების დაგეგმვა
sd schedule add /var --frequency daily

# ხელმისაწვდომი სიხშირეები: hourly, 4h, 12h, daily, weekly
sd schedule add /tmp --frequency 4h

# განრიგის ამოღება
sd schedule remove

# განრიგის სტატუსის შემოწმება
sd schedule status
```

## გაფრთხილებები და Webhook-ები

Webhook-ებისა და ელფოსტის საშუალებით გაფრთხილებების კონფიგურაციის ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `sd webhook list` | კონფიგურირებული webhook endpoint-ების ჩამოთვლა |
| `sd webhook add <NAME> <URL>` | Webhook endpoint-ის დამატება |
| `sd webhook remove <NAME>` | Webhook endpoint-ის ამოღება |
| `sd webhook test` | ყველა webhook-ზე სატესტო გაფრთხილების გაგზავნა |
| `sd email-alert configure` | SMTP ელფოსტის გაფრთხილებების კონფიგურაცია |
| `sd email-alert test` | სატესტო გაფრთხილების ელფოსტის გაგზავნა |
| `sd email-alert send <NAME> <LEVEL> <PATH>` | მომხმარებლის გაფრთხილების ელფოსტის გაგზავნა |

```bash
# Slack webhook-ის დამატება
sd webhook add my-slack https://hooks.slack.com/services/... --format slack

# Discord webhook-ის დამატება
sd webhook add my-discord https://discord.com/api/webhooks/... --format discord

# ზოგადი webhook-ის დამატება
sd webhook add my-webhook https://example.com/webhook

# ყველა webhook-ის ჩამოთვლა
sd webhook list

# ყველა webhook-ის ტესტი
sd webhook test

# ელფოსტის გაფრთხილებების კონფიგურაცია
sd email-alert configure

# ელფოსტის გაფრთხილებების ტესტი
sd email-alert test
```

## ქსელის დაცვა

DNS დონის რეკლამებისა და მავნე დომენების დაბლოკვის ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `sd adblock enable` | hosts ფაილის საშუალებით adblock დაცვის ჩართვა |
| `sd adblock disable` | adblock დაცვის გამორთვა |
| `sd adblock sync` | ყველა ფილტრის სიის ხელახლა ჩამოტვირთვა |
| `sd adblock stats` | adblock ძრავის სტატისტიკის ჩვენება |
| `sd adblock check <URL>` | URL/დომენის ბლოკირების შემოწმება |
| `sd adblock log` | ბოლო დაბლოკილი ჩანაწერების ჩვენება |
| `sd adblock add <NAME> <URL>` | მომხმარებლის ფილტრის სიის დამატება |
| `sd adblock remove <NAME>` | ფილტრის სიის ამოღება |
| `sd dns-proxy` | ფილტრაციით ლოკალური DNS proxy-ს გაშვება |

```bash
# adblock-ის ჩართვა
sudo sd adblock enable

# DNS proxy-ს გაშვება
sudo sd dns-proxy --listen 127.0.0.1:53 --upstream 1.1.1.1:53
```

დეტალებისთვის იხილეთ [Adblock](/ka/sd/network/#adblock) და [DNS Proxy](/ka/sd/network/#dns-proxy).

## ანგარიშგება

| ბრძანება | აღწერა |
|---------|-------------|
| `sd report <OUTPUT>` | JSON სკანირების შედეგებიდან HTML ანგარიშის გენერაცია |

```bash
# JSON გამოტანით სკანირება, შემდეგ HTML ანგარიშის გენერაცია
sd scan /home --json > results.json
sd report report.html --input results.json

# ან პირდაპირ --report ნიშნის გამოყენება
sd scan /home --report /tmp/scan-report.html
```

## სისტემა

ძრავის ტექნიკური მომსახურების, ინტეგრაციისა და თვით-განახლების ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `sd status` | დემონის სტატუსის ჩვენება (გაშვებული/შეჩერებული, PID, დაბლოკილი საფრთხეები) |
| `sd install-integration` | ფაილ-მენეჯერის მარჯვენა ღილაკის სკანირების ინტეგრაციის ინსტალაცია |
| `sd self-update` | ძრავის ბინარის განახლებების შემოწმება და გამოყენება |

```bash
# დემონის სტატუსის შემოწმება
sd status

# სამაგიდო ინტეგრაციის ინსტალაცია
sd install-integration

# ძრავის განახლებების შემოწმება
sd self-update --check-only

# ძრავის განახლების გამოყენება
sd self-update
```

## საზოგადოება

საზოგადოებრივი საფრთხეთა ინტელექტის გაზიარების ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `sd community status` | საზოგადოების გაზიარების კონფიგურაციის ჩვენება |
| `sd community enroll` | ამ მანქანის საზოგადოების API-ზე რეგისტრაცია |
| `sd community disable` | საზოგადოების გაზიარების გამორთვა |

```bash
# რეგისტრაციის სტატუსის შემოწმება
sd community status

# საზოგადოების გაზიარებაზე რეგისტრაცია
sd community enroll

# გაზიარების გამორთვა (credentials ინახება)
sd community disable
```

## შემდეგი ნაბიჯები

- დაწყება [სწრაფი დაწყების სახელმძღვანელოდან](/ka/sd/getting-started/installation#quickstart), 5 წუთში სკანირებისთვის
- [კონფიგურაციის](/ka/sd/configuration/) შესწავლა ძრავის ქცევის კონფიგურირებისთვის
- [რეალურ დროში მონიტორინგის](../realtime/) დაყენება უწყვეტი დაცვისთვის
- [გამოვლენის ძრავის](/ka/sd/detection/) კონვეიერის შესახებ გაგება

---

## WASM Plugin-ის შემუშავება {#plugins}

SD შეიცავს [Wasmtime](https://wasmtime.dev/)-ზე დაფუძნებულ plugin-ის სისტემას, რომელიც გამოვლენის ძრავის გაფართოების საშუალებას გვაძლევს WebAssembly-ში კომპილირებად ნებისმიერ ენაზე (Rust, Go, C, AssemblyScript და სხვ.) დაწერილი მომხმარებლის სკანერებით. Plugin-ები კონფიგურირებადი რესურს-ლიმიტებიანი WASM გარემოში იზოლირებულად სრულდება.

### არქიტექტურა

```
~/.sd/plugins/
  my-scanner/
    plugin.json          # Plugin manifest
    my_scanner.wasm      # Compiled WASM module
  another-plugin/
    plugin.json
    another_plugin.wasm
```

სკანის ძრავის დაწყებისას `PluginRegistry` plugins დირექტორიას გადის, `plugin.json`-ის შემცველ ყველა ქვედირექტორიას ტვირთავს, WASM მოდულს კომპილირებს და plugin-ის `on_load` ექსპორტს იძახებს. სკანირების დროს ყოველი plugin, რომლის `file_types` და `platforms` მიმდინარე ფაილს შეესაბამება, თანმიმდევრობით გამოიძახება.

#### შესრულების ნაკადი

1. **აღმოჩენა** -- `PluginRegistry` `~/.sd/plugins/`-ში `plugin.json` ფაილებს პოულობს
2. **კომპილაცია** -- Wasmtime `.wasm` მოდულს fuel metering-ისა და მეხსიერების ლიმიტებით კომპილირებს
3. **ინიციალიზება** -- `on_load()` გამოიძახება; `plugin_name()` და `plugin_version()` იკითხება
4. **სკანირება** -- ყოველი ფაილისთვის `scan(ptr, len) -> score` ფაილის მონაცემებით გამოიძახება
5. **ანგარიში** -- Plugin-ები `report_finding()`-ს იძახებენ საფრთხეების სარეგისტრაციოდ, ან ნულოვანი-არარა სქოლს აბრუნებს

### Plugin Manifest (`plugin.json`)

ყოველი plugin-ის დირექტორია `plugin.json`-ს უნდა შეიცავდეს, რომელიც plugin-სა და მის sandbox შეზღუდვებს აღწერს:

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

#### Manifest ველები

| ველი | ტიპი | საჭირო | აღწერა |
|-------|------|----------|-------------|
| `name` | `string` | კი | ადამიანისთვის-წასაკითხი plugin-ის სახელი |
| `version` | `string` | კი | Plugin-ის სემანტიკური ვერსია |
| `author` | `string` | კი | Plugin-ის ავტორი ან ორგანიზაცია |
| `description` | `string` | კი | Plugin-ის გამოვლენის მოკლე აღწერა |
| `wasm_file` | `string` | კი | კომპილირებული WASM მოდულის ფაილის სახელი (plugin-ის დირექტორიის მიმართ) |
| `platforms` | `string[]` | კი | სამიზნე პლატფორმები: `"linux"`, `"macos"`, `"windows"` ან `"all"` |
| `file_types` | `string[]` | კი | შესამოწმებელი ფაილის ტიპები: `"pe"`, `"elf"`, `"macho"`, `"pdf"` ან `"all"` |
| `min_engine_version` | `string` | კი | საჭირო SD ძრავის მინიმალური ვერსია |
| `permissions.network` | `boolean` | არა | plugin-ს შეუძლია თუ არა ქსელზე წვდომა (ნაგულისხმევი: `false`) |
| `permissions.filesystem` | `boolean` | არა | plugin-ს შეუძლია თუ არა WASI-ის გავლით ჰოსტ-ფაილ-სისტემაზე წვდომა (ნაგულისხმევი: `false`) |
| `permissions.max_memory_mb` | `integer` | არა | MiB-ში მაქსიმალური წრფივი მეხსიერება (ნაგულისხმევი: `64`) |
| `permissions.max_exec_ms` | `integer` | არა | ms-ში მაქსიმალური შესრულების დრო (ნაგულისხმევი: `5000`) |

### საჭირო WASM ექსპორტები

WASM მოდულმა შემდეგი ფუნქციები უნდა ექსპორტოს:

#### `scan(ptr: i32, len: i32) -> i32`

სკანირების მთავარი შესასვლელი წერტილი. მიეწოდება მაჩვენებელი და სიგრძე სტუმრის მეხსიერებაში ფაილის მონაცემებისა. 0-დან 100-მდე საფრთხის სქოლს აბრუნებს:

- `0` = სუფთა
- `1-29` = ინფორმაციული
- `30-59` = საეჭვო
- `60-100` = მავნე

#### `memory`

მოდულმა თავისი წრფივი მეხსიერება `memory`-ად უნდა ექსპორტოს, რათა ჰოსტმა ფაილის მონაცემები ჩაწეროს და შედეგები წაიკითხოს.

### სურვილისამებრ WASM ექსპორტები

| ექსპორტი | სიგნატურა | აღწერა |
|--------|-----------|-------------|
| `on_load() -> i32` | `() -> i32` | კომპილაციის შემდეგ ერთჯერ გამოიძახება. წარმატებისას `0` დაბრუნება. |
| `plugin_name(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | plugin-ის სახელის ბუფერში ჩაწერა. ფაქტობრივი სიგრძის დაბრუნება. |
| `plugin_version(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | plugin-ის ვერსიის ბუფერში ჩაწერა. ფაქტობრივი სიგრძის დაბრუნება. |
| `alloc(size: i32) -> i32` | `(i32) -> i32` | სტუმრის მეხსიერებაში `size` ბაიტის გამოყოფა. მაჩვენებლის დაბრუნება. |

### Plugin-ებისთვის ხელმისაწვდომი ჰოსტ-ფუნქციები

ჰოსტი ამ ფუნქციებს `"env"` სახელსივრცეში გვაძლევს:

#### `report_finding(name_ptr, name_len, score, detail_ptr, detail_len)`

საფრთხის დაფიქსირება. შეიძლება ერთი სკანირების განმავლობაში რამდენჯერმე გამოიძახოს.

- `name_ptr` / `name_len` -- საფრთხის სახელ-სტრიქონის მაჩვენებელი და სიგრძე (მაგ. `"Trojan.Marker"`)
- `score` -- საფრთხის სქოლი (0-100, დამჭრელი)
- `detail_ptr` / `detail_len` -- დეტალ-სტრიქონის მაჩვენებელი და სიგრძე

#### `log_message(level, msg_ptr, msg_len)`

ძრავის tracing სისტემაში ჟურნალ-შეტყობინების ჩაწერა.

- `level` -- `0`=trace, `1`=debug, `2`=info, `3`=warn, `4`=error
- `msg_ptr` / `msg_len` -- შეტყობინება-სტრიქონის მაჩვენებელი და სიგრძე

#### `get_file_path(buf_ptr, buf_len) -> actual_len`

სკანირებული ფაილის გზის სტუმრის ბუფერში წაკითხვა.

#### `get_file_type(buf_ptr, buf_len) -> actual_len`

გამოვლენილი ფაილის ტიპის (მაგ. `"pe"`, `"elf"`, `"pdf"`) სტუმრის ბუფერში წაკითხვა.

### PluginFinding სტრუქტურა

plugin-ის დაფიქსირების (`report_finding()`-ის გავლით ან ნულოვანი-არარა სქოლის დაბრუნებით) შემდეგ ძრავა `PluginFinding`-ს ქმნის:

```rust
pub struct PluginFinding {
    pub plugin_name: String,   // Name of the plugin
    pub threat_name: String,   // e.g. "Trojan.Marker"
    pub score: u32,            // 0-100
    pub detail: String,        // Free-form detail string
}
```

თუ plugin-ი ნულოვანი-არარა სქოლს აბრუნებს, მაგრამ `report_finding()`-ს არ იძახებს, ძრავა ავტომატურად ქმნის დაფიქსირებას:

```
threat_name: "Plugin.<plugin_name>"
detail: "Plugin '<name>' returned threat score <score>"
```

### შემუშავების სამუშაო ნაკადი

#### 1. Plugin-ის დირექტორიის შექმნა

```bash
mkdir -p ~/.sd/plugins/my-scanner
```

#### 2. Manifest-ის დაწერა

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

#### 3. Plugin-ის დაწერა (Rust-ის მაგალითი)

ახალი Rust ბიბლიოთეკის პროექტის შექმნა:

```bash
cargo new --lib my-scanner
cd my-scanner
```

`Cargo.toml`-ში დამატება:

```toml
[lib]
crate-type = ["cdylib"]

[profile.release]
opt-level = "s"
lto = true
```

`src/lib.rs`-ის დაწერა:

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

#### 4. WASM-ად კომპილაცია

```bash
rustup target add wasm32-wasip1
cargo build --release --target wasm32-wasip1
cp target/wasm32-wasip1/release/my_scanner.wasm ~/.sd/plugins/my-scanner/
```

#### 5. Plugin-ის ტესტირება

```bash
# Create a test file with the marker
echo "MALICIOUS_MARKER" > /tmp/test-marker.txt

# Scan with debug logging to see plugin activity
sd --log-level debug scan /tmp/test-marker.txt
```

::: tip
Plugin-ის ჩატვირთვისა და შესრულების დეტალური შეტყობინებების, მათ შორის fuel-ის მოხმარებისა და მეხსიერების გამოყენების სანახავად `--log-level debug`-ის გამოყენება.
:::

### Sandbox-ის უსაფრთხოება

Plugin-ები Wasmtime sandbox-ში სრულდება შემდეგი შეზღუდვებით:

| შეზღუდვა | აღსრულება |
|-----------|-------------|
| **მეხსიერების ლიმიტი** | manifest-ის `max_memory_mb`; Wasmtime წრფივი მეხსიერების ზღვარს ახდენს |
| **CPU ლიმიტი** | `max_exec_ms` fuel ერთეულებად გარდაიქმნება; fuel ამოწურვისას შესრულება ჩერდება |
| **ქსელი** | ნაგულისხმევად გამორთული; `permissions.network: true` საჭიროებს |
| **ფაილ-სისტემა** | ნაგულისხმევად გამორთული; `permissions.filesystem: true` საჭიროებს (WASI preopens) |
| **პლატფორმის შემოწმება** | არა-შესაბამისი `platforms`-ის plugin-ები ჩატვირთვის დროს გამოტოვდება |
| **ფაილის ტიპის ფილტრი** | არა-შესაბამისი `file_types`-ის plugin-ები თითო-ფაილის საფუძველზე გამოტოვდება |

::: warning
`network: true` ან `filesystem: true`-ის შემთხვევაშიც კი WASI sandbox კონკრეტულ დირექტორიებსა და endpoint-ებზე წვდომას ზღუდავს. ეს ნებართვები განზრახვის დეკლარაციაა, არა ფართო წვდომის მინიჭება.
:::

### Hot Reload

ახალი plugin-ის დირექტორიის `~/.sd/plugins/`-ში ჩაგდება registry-ს შემდეგ სკანზე პოვნის საშუალებას მისცემს. დემონისთვის `sd update`-ის გამოძახებით ან დემონის გადაშვებით reload-ის გამოწვევა.

### შემდეგი ნაბიჯები

- [მაგალითი plugin-ის](https://github.com/sylvode/sd/tree/main/crates/plugins/examples/example-plugin) განხილვა საცავში
- [გამოვლენის ძრავის](/ka/sd/detection/) პაიფლაინის შესწავლა plugin-ის დასკვნების აგრეგაციის გასაგებად
- ყველა ხელმისაწვდომი ბრძანების სანახავად [CLI ცნობარის](/ka/sd/cli/) შესწავლა

---

## სამაგიდო პროგრამა (GUI) {#gui}

SD შეიცავს კროს-პლატფორმულ სამაგიდო პროგრამას, შემუშავებულს **Tauri 2**-ით (Rust backend) და **Vue 3**-ით (TypeScript frontend). GUI ვიზუალურ ინტერფეისს გვაძლევს ბირთვის ყველა ფუნქციაზე ბრძანებათა ხაზის გარეშე.

### არქიტექტურა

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

Tauri backend ავლენს 18 IPC ბრძანებას, რომლებსაც Vue frontend სკანის ძრავასთან, კარანტინის სარდაფთან, სიგნატურ-მონაცემთა ბაზასა და adblock filter ძრავასთან ურთიერთქმედებისთვის იძახებს. ყველა მძიმე სამუშაო (სკანირება, YARA შემჯამება, ჰეშ-ძებნა) Rust-ში სრულდება; frontend მხოლოდ რენდერინგს ახდენს.

### ფუნქციები

#### რეალურ დროში Dashboard

Dashboard უსაფრთხოების სტატუსს ერთი შეხედვით გვიჩვენებს:

- **სრული სკანირებების** რაოდენობა
- **ნაპოვნი საფრთხეების** რაოდენობა
- **კარანტინიზებული ფაილების** რაოდენობა
- **ბოლო სკანის დრო**
- **მონიტორინგის სტატუსი** (აქტიური/არაქტიური)
- **სკანირების ისტორიის დიაგრამა** (ბოლო 7 დღე)
- **ბოლო საფრთხეების** სია გზებით, საფრთხის სახელებითა და სიმძიმის დონეებით

<!-- Screenshot placeholder: dashboard.png -->

#### Drag-and-Drop სკანირება

ფაილების ან საქაღალდეების პროგრამის ფანჯარაზე ჩამოშვება სკანის მყისიერ დაწყებას იწვევს. შედეგები დახარისხებად ცხრილში გამოჩნდება სვეტებით გზის, საფრთხის დონის, გამოვლენის ტიპის, საფრთხის სახელისა და სკანის დროისთვის.

<!-- Screenshot placeholder: scan-results.png -->

#### კარანტინის მართვა

კარანტინიზებული ფაილების ვიზუალური ინტერფეისით ნახვა, აღდგენა და წაშლა:

- დახარისხებადი ცხრილი ID-ით, ორიგინალი გზით, საფრთხის სახელით, თარიღით და ფაილის ზომით
- ერთი დაჭერით ორიგინალ მდებარეობაზე აღდგენა
- ერთი დაჭერით მუდმივი წაშლა
- სარდაფის სტატისტიკა (სრული ფაილები, სრული ზომა, უძველესი/უახლესი ჩანაწერი)

#### კონფიგურაციის რედაქტორი

ძრავის ყველა პარამეტრის ფორმ-ინტერფეისით რედაქტირება. ცვლილებები `~/.sd/config.json`-ში იწერება და შემდეგ სკანზე ძალაში შედის.

#### სიგნატურ-განახლებები

სიგნატურ-მონაცემთა ბაზის განახლებების GUI-დან გამოძახება. Backend ახალ manifest-ს ჩამოტვირთავს, SHA-256 მთლიანობას ამოწმებს და განახლებას ინსტალაციას ახდენს. ძრავა ახალი სიგნატურებით ავტომატურად ხელახლა ინიციალიზებულია.

#### Adblock პანელი

რეკლამისა და მავნე დომენ-ბლოკვის მართვა:

- adblock დაცვის ჩართვა/გამორთვა
- filter სიების სინქრონიზება
- ცალკეული დომენების შემოწმება
- ბლოკ-ჟურნალის ნახვა (ბოლო 50 ჩანაწერი)
- სიის კონფიგურაციისა და სტატისტიკის ნახვა

#### სისტემის ლოტო

SD სისტემის ლოტოში მუდმივი ხატულით ზის, სწრაფ წვდომას გვაძლევს:

- მთავარი ფანჯრის გახსნა
- რეალურ დროში მონიტორინგის დაწყება/გაჩერება
- დემონის სტატუსის შემოწმება
- სწრაფი სკანის გაშვება
- პროგრამიდან გასვლა

::: tip
სისტემის ლოტოს ხატული 32x32 პიქსელზეა კონფიგურირებული. მაღალ-DPI ეკრანებზე Tauri ავტომატურად `128x128@2x.png` ვარიანტს იყენებს.
:::

### წყაროდან აშენება

#### წინაპირობები

- **Rust** 1.85.0 ან უახლესი
- **Node.js** 18+ npm-ით
- **სისტემური დამოკიდებულებები** (Linux):

```bash
# Debian/Ubuntu
sudo apt install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf

# Fedora
sudo dnf install -y webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel
```

#### განვითარების რეჟიმი

Frontend dev სერვერისა და Tauri backend-ის hot reload-ით ერთად გაშვება:

```bash
cd gui
npm install
npm run tauri dev
```

ეს იწყებს:
- Vite dev სერვერს `http://localhost:1420`-ზე
- Tauri backend-ს, რომელიც dev URL-ს ტვირთავს

#### პროდუქციის აშენება

გავრცელებადი პროგრამის პაკეტის აშენება:

```bash
cd gui
npm install
npm run tauri build
```

აშენების გამოტანა პლატფორმის მიხედვით იცვლება:

| პლატფორმა | გამოტანა |
|----------|--------|
| Linux | `.deb`, `.AppImage`, `.rpm` `src-tauri/target/release/bundle/`-ში |
| macOS | `.dmg`, `.app` `src-tauri/target/release/bundle/`-ში |
| Windows | `.msi`, `.exe` `src-tauri\target\release\bundle\`-ში |

### პროგრამის კონფიგურაცია

Tauri პროგრამა `gui/src-tauri/tauri.conf.json`-ით კონფიგურირდება:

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

### IPC ბრძანებები

Backend frontend-ზე ამ Tauri ბრძანებებს ავლენს:

| ბრძანება | აღწერა |
|---------|-------------|
| `scan_path` | ფაილის ან დირექტორიის სკანირება, შედეგების დაბრუნება |
| `scan_directory` | დირექტორიის რეკურსიული სკანირება |
| `start_monitor` | რეალურ დროში მონიტორინგის ვალიდაცია და დაწყება |
| `stop_monitor` | მონიტორინგის დემონის გაჩერება |
| `get_quarantine_list` | ყველა კარანტინიზებული ჩანაწერის ჩამოთვლა |
| `restore_quarantine` | კარანტინიზებული ფაილის ID-ით აღდგენა |
| `delete_quarantine` | კარანტინის ჩანაწერის ID-ით წაშლა |
| `get_config` | მიმდინარე სკანის კონფიგურაციის წაკითხვა |
| `save_config` | სკანის კონფიგურაციის დისკზე ჩაწერა |
| `get_engine_info` | ძრავის ვერსიის, სიგნატურ-რაოდენობისა და YARA წესების მიღება |
| `update_signatures` | უახლესი სიგნატურების ჩამოტვირთვა და ინსტალაცია |
| `get_alert_history` | alert ისტორიის აუდიტ-ჟურნალებიდან წაკითხვა |
| `get_dashboard_stats` | dashboard სტატისტიკის აგრეგაცია |
| `get_adblock_stats` | adblock სტატუსისა და წესების რაოდენობის მიღება |
| `adblock_enable` | hosts-ფაილ-ცვლილებით adblock-ის ჩართვა |
| `adblock_disable` | hosts-ფაილ-ცვლილებით adblock-ის გამორთვა |
| `adblock_sync` | filter სიების ხელახლა-ჩამოტვირთვა |
| `adblock_check` | დომენის დაბლოკვის შემოწმება |
| `get_adblock_log` | ბოლო ბლოკ-ჟურნალ-ჩანაწერების წაკითხვა |

### მონაცემთა დირექტორია

GUI CLI-ის ერთ და იმავე `~/.sd/` მონაცემთა დირექტორიას იყენებს. GUI-ში განხორციელებული კონფიგურაციის ცვლილებები `sd` ბრძანებებისთვის ხილულია და პირიქით.

::: warning
GUI და CLI ერთ სკანის ძრავის მდგომარეობას იზიარებს. `sd daemon`-ის გავლით დემონის გაშვებისას GUI-ს "Start Monitor" ღილაკი მზაობას ამოწმებს, მაგრამ ფაქტობრივი მონიტორინგი დემონ-პროცესს ეკისრება. ერთ და იმავე ფაილებზე GUI სკანისა და დემონ-სკანის ერთდროული გაშვება მოსარიდებელია.
:::

### ტექნოლოგიური სტეკი

| კომპონენტი | ტექნოლოგია |
|-----------|-----------|
| Backend | Tauri 2, Rust |
| Frontend | Vue 3, TypeScript, Vite 6 |
| IPC | Tauri command protocol |
| Tray | Tauri tray plugin |
| Bundler | Tauri bundler (deb/AppImage/dmg/msi) |
| API bindings | `@tauri-apps/api` v2 |

### შემდეგი ნაბიჯები

- SD-ის ინსტალაცია [ინსტალაციის სახელმძღვანელოს](/ka/sd/getting-started/installation) მიხედვით
- [CLI](/ka/sd/cli/)-ის შესწავლა სკრიპტირებისა და ავტომატიზაციისთვის
- ძრავის [კონფიგურაციის ცნობარის](/ka/sd/configuration/#reference) გავლით კონფიგურაცია
- გამოვლენის [WASM Plugin-ებით](#plugins) გაფართოება
