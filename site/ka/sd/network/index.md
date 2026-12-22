---
title: ქსელური დაცვა
---

# ქსელური დაცვა

---

## რეკლამა და მავნე დომენების ბლოკვა {#adblock}

SD შეიცავს ჩაშენებულ adblock ძრავას, რომელიც DNS დონეზე სისტემის hosts ფაილში (`/etc/hosts` Linux/macOS-ზე, `C:\Windows\System32\drivers\etc\hosts` Windows-ზე) ჩანაწერების ჩაწერით რეკლამებს, tracker-ებსა და ცნობილ მავნე დომენებს ბლოკავს. Filter სიები ლოკალურად `~/.sd/adblock/`-ში ინახება და Adblock Plus (ABP) სინტაქსსა და hosts-ფაილ-ფორმატს მხარს უჭერს.

### როგორ მუშაობს

adblock-ის ჩართვისას SD:

1. კონფიგურირებული filter სიების ჩამოტვირთვა (EasyList, abuse.ch URLhaus და სხვ.)
2. ABP წესების (`||domain.com^`) და hosts ჩანაწერების (`0.0.0.0 domain.com`) პარსინგი
3. ყველა დაბლოკილი დომენის `0.0.0.0`-ზე გამიზნულად სისტემის hosts ფაილში ჩაწერა
4. ყოველი დაბლოკილი დომენ-ძებნის `~/.sd/adblock/blocked_log.jsonl`-ში ჟურნალირება

::: tip
upstream forwarding-ით DNS-დონის სრული ფილტრაციისთვის adblock-ი [DNS proxy](#dns-proxy)-თან კომბინირება. Proxy adblock წესებს, IOC დომენ feed-ებსა და მომხმარებლის blocklist-ებს ერთ resolver-ში ინტეგრირებს.
:::

### ბრძანებები

#### დაცვის ჩართვა

Filter სიების ჩამოტვირთვა და hosts ფაილის გზით DNS ბლოკვის ინსტალაცია. Root/administrator პრივილეგიებს საჭიროებს.

```bash
sudo sd adblock enable
```

გამოტანა:

```
>>> Enabling adblock protection...
  Loaded 4 lists (128432 rules)
success: Adblock enabled: 95211 domains blocked via /etc/hosts
  Lists: ["easylist", "easyprivacy", "urlhaus-domains", "malware-domains"]
  Log: /home/user/.sd/adblock/blocked_log.jsonl
```

#### დაცვის გამორთვა

hosts ფაილიდან ყველა SD ჩანაწერის ამოღება. სერთიფიკატები და ქეშ-სიები ინახება.

```bash
sudo sd adblock disable
```

#### Filter სიების სინქრონიზება

ყველა კონფიგურირებული filter სიის ხელახლა-ჩამოტვირთვის გაძალება. adblock-ის ამჟამინდელ ჩართვისას hosts ფაილი ახალი წესებით ავტომატურად განახლდება.

```bash
sudo sd adblock sync
```

#### სტატისტიკის ნახვა

მიმდინარე სტატუსის, ჩატვირთული სიების, წესების რაოდენობისა და ბლოკ-ჟურნალის ზომის ჩვენება.

```bash
sd adblock stats
```

გამოტანა:

```
Adblock Engine Statistics
  Status:        ENABLED
  Lists loaded:  4
  Total rules:   128432
  Cache dir:     /home/user/.sd/adblock
  Last sync:     2026-03-20T14:30:00Z
  Blocked log:   1842 entries

  - easylist
  - easyprivacy
  - urlhaus-domains
  - malware-domains
```

#### URL ან დომენის შემოწმება

კონკრეტული URL ან დომენი მიმდინარე filter სიებით დაბლოკილია თუ არა ამოწმება.

```bash
sd adblock check ads.example.com
sd adblock check https://tracker.analytics.io/pixel.js
```

დომენი scheme-ით სრულად მითითებული არ არის, SD ავტომატურად `https://`-ს წინ დაამატებს.

გამოტანა:

```
BLOCKED ads.example.com -> Ads
```

ან:

```
ALLOWED docs.example.com
```

#### ბლოკ-ჟურნალის ნახვა

მდგრადი JSONL ჟურნალიდან ბოლო დაბლოკილი ჩანაწერების ჩვენება. `--count` ნიშანი ჩვენებადი ჩანაწერების რაოდენობას აკონტროლებს (ნაგულისხმევი: 50).

```bash
sd adblock log
sd adblock log --count 100
```

ყოველი ჟურნალ-ჩანაწერი timestamp-ს, დომენს, URL-ს, კატეგორიასა და წყაროს შეიცავს.

#### მომხმარებლის Filter სიის დამატება

მესამე-მხარის ან მომხმარებლის filter სიის სახელითა და URL-ით დამატება. `--category` ნიშანი სიას კლასიფიცირებს (ნაგულისხმევი: `unknown`).

ხელმისაწვდომი კატეგორიები: `ads`, `tracking`, `malware`, `social`.

```bash
sd adblock add my-blocklist https://example.com/blocklist.txt --category malware
```

#### Filter სიის ამოღება

ადრე დამატებული filter სიის სახელის მიხედვით ამოღება.

```bash
sd adblock remove my-blocklist
```

### ნაგულისხმევი Filter სიები

SD გამოტანილია შემდეგი ჩაშენებული filter წყაროებით:

| სია | კატეგორია | აღწერა |
|------|----------|-------------|
| EasyList | რეკლამა | საზოგადოების მართული რეკლამ-filter-სია |
| EasyPrivacy | Tracking | Tracker-ისა და fingerprinting-ის დაცვა |
| URLhaus Domains | მავნე პროგრამა | abuse.ch-ის მავნე URL დომენები |
| Malware Domains | მავნე პროგრამა | ცნობილი მავნე-პროგრამ-გავრცელების დომენები |

### Filter სიის ფორმატი

მომხმარებლის სიებს Adblock Plus (ABP) სინტაქსი ან hosts-ფაილ-ფორმატი შეუძლიათ:

**ABP ფორმატი:**

```
||ads.example.com^
||tracker.analytics.io^
```

**Hosts ფორმატი:**

```
0.0.0.0 ads.example.com
127.0.0.1 tracker.analytics.io
```

`!`, `#` ან `[`-ით დაწყებული სტრიქონები კომენტარებად ითვლება და იგნორირდება.

### მონაცემთა დირექტორიის სტრუქტურა

```
~/.sd/adblock/
  enabled           # Flag file (present when adblock is active)
  config.json       # Source list configuration
  blocked_log.jsonl # Persistent block log
  lists/            # Cached filter list files
```

::: warning
adblock-ის ჩართვა და გამორთვა სისტემის hosts ფაილს ცვლის. hosts ფაილის ხელით რედაქტირების ნაცვლად ჩანაწერების სუფთად ამოსაღებად ყოველთვის `sd adblock disable`-ის გამოყენება. ბრძანება root/administrator პრივილეგიებს საჭიროებს.
:::

### მაგალითები

**სრული კონფიგურაციის ნაკადი:**

```bash
# ნაგულისხმევი სიებით ჩართვა
sudo sd adblock enable

# მომხმარებლის მავნე-პროგრამ-blocklist-ის დამატება
sd adblock add threatfox-domains https://threatfox.abuse.ch/export/hostfile/ --category malware

# ახალი სიის ჩამოსატვირთად ხელახლა-სინქრონიზება
sudo sd adblock sync

# ცნობილი მავნე დომენის დაბლოკვის შემოწმება
sd adblock check malware-c2.example.com

# სტატისტიკის შემოწმება
sd adblock stats

# ბოლო ბლოკების ნახვა
sd adblock log --count 20
```

**გამორთვა და გასუფთავება:**

```bash
sudo sd adblock disable
```

### შემდეგი ნაბიჯები

- upstream forwarding-ით DNS-დონის სრული ფილტრაციისთვის [DNS Proxy](#dns-proxy)-ის დაყენება
- [Webhook Alert-ების](../alerts/) კონფიგურაცია დომენების ბლოკვის შეტყობინებისთვის
- სრული ბრძანებების სანახავად [CLI ცნობარის](/ka/sd/cli/) შესწავლა

---

## DNS Proxy {#dns-proxy}

`sd dns-proxy` ბრძანება ლოკალური DNS proxy სერვერს იწყებს, რომელიც DNS მოთხოვნებს ჩაჭრის და upstream resolver-ზე გადამისამართებამდე სამი ძრავის გავლით ფილტრავს:

1. **Adblock ძრავა** -- filter სიებიდან რეკლამებს, tracker-ებსა და მავნე დომენებს ბლოკავს
2. **IOC დომენ feed-ი** -- საფრთხის ინტელექტის კომპრომისის ინდიკატორებიდან დომენებს ბლოკავს
3. **მომხმარებლის DNS blocklist-ი** -- მომხმარებლის განსაზღვრული სიებიდან დომენებს ბლოკავს

ნებისმიერ ფილტრთან შემჯამებელი მოთხოვნები `0.0.0.0`-ით (NXDOMAIN) პასუხდება. ყველა სხვა მოთხოვნა კონფიგურირებულ upstream DNS სერვერზე გადაიგზავნება. ყოველი მოთხოვნა და მისი გადაჭრის სტატუსი JSONL ფაილში ჟურნალდება.

### სწრაფი დაწყება

```bash
# ნაგულისხმევი DNS proxy-ის გაშვება (listen 127.0.0.1:53, upstream 8.8.8.8:53)
sudo sd dns-proxy
```

::: tip
ნაგულისხმევად proxy 53-ე პორტს უსმენს, რაც root პრივილეგიებს საჭიროებს. არა-პრივილეგირებული ტესტირებისთვის `--listen 127.0.0.1:5353` მსგავსი მაღალი პორტის გამოყენება.
:::

### ბრძანების პარამეტრები

```bash
sd dns-proxy [OPTIONS]
```

| პარამეტრი | ნაგულისხმევი | აღწერა |
|--------|---------|-------------|
| `--listen` | `127.0.0.1:53` | მოსასმენი მისამართი და პორტი |
| `--upstream` | `8.8.8.8:53` | არა-დაბლოკილი მოთხოვნების გადასამისამართებელი upstream DNS სერვერი |
| `--log-path` | `/tmp/sd-dns.log` | JSONL მოთხოვნა-ჟურნალ-ფაილის გზა |

### გამოყენების მაგალითები

#### საბაზისო გამოყენება

ნაგულისხმევ მისამართზე Google DNS-ის upstream-ით proxy-ის გაშვება:

```bash
sudo sd dns-proxy
```

გამოტანა:

```
>>> Starting DNS proxy (listen=127.0.0.1:53, upstream=8.8.8.8:53, log=/tmp/sd-dns.log)
>>> Filter engines: adblock + dns_blocklist + ioc_domains
>>> Press Ctrl+C to stop.
```

#### მომხმარებლის Listen მისამართი და Upstream

Cloudflare DNS-ის upstream-ით და მომხმარებლის პორტზე:

```bash
sudo sd dns-proxy --listen 127.0.0.1:5353 --upstream 1.1.1.1:53
```

#### მომხმარებლის ჟურნალ-გზა

კონკრეტულ ადგილმდებარეობაზე მოთხოვნა-ჟურნალების ჩაწერა:

```bash
sudo sd dns-proxy --log-path /var/log/sd/dns-queries.jsonl
```

#### Adblock-თან კომბინირება

DNS proxy ავტომატურად `~/.sd/adblock/`-დან adblock filter სიებს ტვირთავს. საუკეთესო გადაფარვისთვის:

```bash
# ნაბიჯი 1: adblock სიების ჩართვა და სინქრონიზება
sudo sd adblock enable
sd adblock sync

# ნაბიჯი 2: DNS proxy-ის გაშვება (adblock წესებს ავტომატურად იღებს)
sudo sd dns-proxy
```

Proxy `sd adblock`-ის მიერ გამოყენებულ ქეშ-filter სიებს კითხულობს. `sd adblock add`-ით დამატებული ნებისმიერი სია proxy-ის გადაშვების შემდეგ ავტომატურად ხელმისაწვდომია.

### სისტემის Proxy-ის გამოყენებისთვის კონფიგურაცია

#### Linux (systemd-resolved)

`/etc/systemd/resolved.conf`-ის რედაქტირება:

```ini
[Resolve]
DNS=127.0.0.1
```

შემდეგ გადაშვება:

```bash
sudo systemctl restart systemd-resolved
```

#### Linux (resolv.conf)

```bash
echo "nameserver 127.0.0.1" | sudo tee /etc/resolv.conf
```

#### macOS

```bash
sudo networksetup -setdnsservers Wi-Fi 127.0.0.1
```

გასაუქმებლად:

```bash
sudo networksetup -setdnsservers Wi-Fi empty
```

::: warning
ყველა DNS ტრაფიკის ლოკალური proxy-ისკენ გადამისამართება ნიშნავს, რომ proxy-ის გაჩერებისას DNS გადაჭრა ორიგინალ პარამეტრების აღდგენამდე ან proxy-ის გადაშვებამდე ვერ მოხდება.
:::

### ჟურნალ-ფორმატი

DNS proxy კონფიგურირებულ ჟურნალ-გზაზე JSONL-ს (სტრიქონზე ერთი JSON ობიექტი) წერს. ყოველი ჩანაწერი შეიცავს:

```json
{
  "timestamp": "2026-03-20T14:30:00.123Z",
  "query": "ads.example.com",
  "type": "A",
  "action": "blocked",
  "filter": "adblock",
  "upstream_ms": null
}
```

```json
{
  "timestamp": "2026-03-20T14:30:00.456Z",
  "query": "docs.example.com",
  "type": "A",
  "action": "forwarded",
  "filter": null,
  "upstream_ms": 12
}
```

| ველი | აღწერა |
|-------|-------------|
| `timestamp` | მოთხოვნის ISO 8601 timestamp |
| `query` | მოთხოვნილი დომენ-სახელი |
| `type` | DNS ჩანაწერის ტიპი (A, AAAA, CNAME და სხვ.) |
| `action` | `blocked` ან `forwarded` |
| `filter` | შემჯამებელი ფილტრი: `adblock`, `ioc`, `blocklist` ან `null` |
| `upstream_ms` | upstream DNS-ის round-trip დრო (null დაბლოკვისას) |

### არქიტექტურა

```
Client DNS Query (port 53)
        |
        v
  +------------------+
  |  sd dns-proxy     |
  |                  |
  |  1. Adblock      |---> blocked? --> respond 0.0.0.0
  |  2. IOC domains  |---> blocked? --> respond 0.0.0.0
  |  3. DNS blocklist |---> blocked? --> respond 0.0.0.0
  |                  |
  |  Not blocked:    |
  |  Forward to      |---> upstream DNS (e.g. 8.8.8.8)
  |  upstream         |<--- response
  |                  |
  |  Log to JSONL    |
  +------------------+
        |
        v
  Client receives response
```

### სერვისად გაშვება

DNS proxy-ის მდგრადი systemd სერვისად გასაშვებად:

```bash
# systemd unit ფაილის შექმნა
sudo tee /etc/systemd/system/sd-dns.service << 'EOF'
[Unit]
Description=SD DNS Proxy
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sd dns-proxy --listen 127.0.0.1:53 --upstream 8.8.8.8:53 --log-path /var/log/sd/dns-queries.jsonl
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

# ჩართვა და გაშვება
sudo systemctl daemon-reload
sudo systemctl enable --now sd-dns
```

::: tip
სრულად მართული ფონური გამოცდილებისთვის სამაგიეროდ `sd daemon`-ის გამოყენება, რომელიც რეალურ დროში ფაილ-მონიტორინგს, სიგნატურების ავტომატური განახლებებს ახვავებს და DNS proxy ფუნქციონალობის ჩართვით გაფართოებასაც შეიძლება.
:::

### შემდეგი ნაბიჯები

- ყოვლისმომცველი დომენ-ბლოკვისთვის [Adblock filter სიების](#adblock) კონფიგურაცია
- DNS ფილტრაციასთან ერთად ფაილ-სისტემის დასაცავად [რეალურ დროში მონიტორინგის](../realtime/) დაყენება
- proxy-სთან დაკავშირებული პარამეტრებისთვის [კონფიგურაციის ცნობარის](/ka/sd/configuration/#reference) გადახედვა
