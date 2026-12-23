---
title: ინსტალაცია
description: "WAF-ის ინსტალაცია Docker Compose-ის, Cargo-ის ან წყაროდან აშენების გავლით. წინაპირობები, პლატფორმის შენიშვნები და ინსტალაციის შემდგომი გადამოწმება."
---
# ინსტალაცია

WAF სამ ინსტალაციის მეთოდს მხარს უჭერს. აირჩიეთ თქვენს სამუშაო ნაკადთან ყველაზე შესაფერი.

::: tip რეკომენდებული
**Docker Compose** ყველაზე სწრაფი გზა დასაწყებად. ის WAF-ს, PostgreSQL-სა და ადმინ UI-ს ერთი ბრძანებით ამართავს.
:::

## წინაპირობები

| მოთხოვნა | მინიმუმი | შენიშვნები |
|-------------|---------|-------|
| ოპერაციული სისტემა | Linux (x86_64, aarch64), macOS (12+) | Windows WSL2-ის გავლით |
| PostgreSQL | 16+ | Docker Compose-ში შეტანილია |
| Rust (მხოლოდ წყაროს აშენება) | 1.95 | Docker ინსტალაციისთვის საჭირო არ არის |
| Node.js (მხოლოდ ადმინ UI-ის აშენება) | 18+ | Docker ინსტალაციისთვის საჭირო არ არის |
| Docker | 20.10+ | ან Podman 3.0+ |
| დისკ-სივრცე | 500 MB | ~100 MB ბინარა + ~400 MB PostgreSQL მონაცემი |
| RAM | 512 MB | 2 GB+ წარმოებისთვის რეკომენდებული |

## მეთოდი 1: Docker Compose (რეკომენდებული)

საცავის კლონირება და ყველა სერვისის Docker Compose-ით გაშვება:

```bash
git clone https://github.com/sylvode/waf
cd waf

# Review and edit environment variables in docker-compose.yml
# (database password, admin credentials, listen ports)
docker compose up -d
```

ეს სამ კონტეინერს ამართავს:

| კონტეინერი | პორტი | აღწერა |
|-----------|------|-------------|
| `waf` | `80`, `443` | Reverse proxy (HTTP + HTTPS) |
| `waf` | `9527` | ადმინ API + Vue 3 UI |
| `postgres` | `5432` | PostgreSQL 16 მონაცემთა ბაზა |

განასახების გადამოწმება:

```bash
# Check container status
docker compose ps

# Check health endpoint
curl http://localhost:9527/health
```

ადმინ UI-ს გახსნა `http://localhost:9527`-ზე და შესვლა ნაგულისხმევი სერთიფიკატებით: `admin` / `admin`.

::: warning ნაგულისხმევი პაროლის შეცვლა
ნაგულისხმევი ადმინ-პაროლი პირველი შესვლის შემდეგ დაუყოვნებლივ შეცვალეთ. ადმინ UI-ში **Settings > Account**-ზე გადადით ან API-ს გამოიყენეთ.
:::

### Docker Compose Podman-ით

Podman-ის Docker-ის ნაცვლად გამოყენებისას:

```bash
podman-compose up -d --build
```

::: info Podman DNS
Podman-ის გამოყენებისას კონტეინერ-კონტეინერ კომუნიკაციის DNS resolver-ის მისამართია `10.89.0.1` Docker-ის `127.0.0.11`-ის ნაცვლად. შეტანილი `docker-compose.yml` ამას ავტომატურად ამუშავებს.
:::

## მეთოდი 2: Cargo ინსტალაცია

Rust-ის ინსტალაციის შემთხვევაში WAF-ის საცავიდან ინსტალაცია:

```bash
git clone https://github.com/sylvode/waf
cd waf
cargo build --release
```

ბინარა `target/release/prx-waf`-ში მდებარეობს. PATH-ში კოპირება:

```bash
sudo cp target/release/prx-waf /usr/local/bin/prx-waf
```

::: warning Build-ის დამოკიდებულებები
Cargo build-ი native დამოკიდებულებებს კომპილირებს. Debian/Ubuntu-ზე შეიძლება დაგჭირდეს:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
macOS-ზე Xcode Command Line Tools საჭიროა:
```bash
xcode-select --install
```
:::

### მონაცემთა ბაზის გამართვა

WAF-ს PostgreSQL 16+ მონაცემთა ბაზა სჭირდება:

```bash
# Create database and user
createdb prx_waf
createuser prx_waf

# Run migrations
./target/release/prx-waf -c configs/default.toml migrate

# Create default admin user (admin/admin)
./target/release/prx-waf -c configs/default.toml seed-admin
```

### სერვერის გაშვება

```bash
./target/release/prx-waf -c configs/default.toml run
```

ეს reverse proxy-ს 80/443 პორტებზე და ადმინ API-ს 9527 პორტზე იწყებს.

## მეთოდი 3: წყაროდან აშენება (განვითარება)

ადმინ UI-ის live reload-ით განვითარებისთვის:

```bash
git clone https://github.com/sylvode/waf
cd waf

# Build the Rust backend
cargo build

# Build the admin UI
cd web/admin-ui
npm install
npm run build
cd ../..

# Start the development server
cargo run -- -c configs/default.toml run
```

### ადმინ UI-ის წარმოებისთვის აშენება

```bash
cd web/admin-ui
npm install
npm run build
```

აშენებული ფაილები Rust ბინარაში კომპილაციის დროს ჩაიდება და API სერვერის მიერ გაიშვება.

## systemd სერვისი

bare metal-ის წარმოება-განასახებებისთვის systemd სერვისის შექმნა:

```ini
# /etc/systemd/system/prx-waf.service
[Unit]
Description=WAF Web Application Firewall
After=network.target postgresql.service

[Service]
Type=simple
User=waf
ExecStart=/usr/local/bin/prx-waf -c /etc/waf/config.toml run
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now prx-waf
sudo systemctl status prx-waf
```

## ინსტალაციის გადამოწმება

ინსტალაციის შემდეგ WAF-ის გაშვების გადამოწმება:

```bash
# Check health endpoint
curl http://localhost:9527/health

# Check admin UI
curl -s http://localhost:9527 | head -5
```

dashboard-ის სწორი ჩატვირთვის გადასამოწმებლად ადმინ UI-ში `http://localhost:9527`-ზე შეხვედი.

## შემდეგი ნაბიჯები

- [სწრაფი დაწყება](#quickstart) -- თქვენი პირველი პროგრამის 5 წუთში დაცვა
- [კონფიგურაცია](/ka/waf/configuration/) -- WAF-ის პარამეტრების მოსარგებლება
- [წეს-ძრავა](/ka/waf/rules/) -- გამოვლენის პაიფლაინის გაგება

---

## სწრაფი დაწყება {#quickstart}

ეს სახელმძღვანელო 5 წუთზე ნაკლებ დროში ნულიდან სრულად დაცულ ვებ-პროგრამამდე გგვიყვანს. ბოლოს WAF backend-ზე ტრაფიკს proxy-ს გახდება, გავრცელებულ შეტევებს ბლოკავს და უსაფრთხოების მოვლენებს ჟურნალავს.

::: tip წინაპირობები
Docker და Docker Compose ინსტალირებული გჭირდება. სხვა მეთოდებისთვის [ინსტალაციის სახელმძღვანელოს](/ka/waf/getting-started/installation) ნახე.
:::

### ნაბიჯი 1: WAF-ის გაშვება

საცავის კლონირება და ყველა სერვისის გაშვება:

```bash
git clone https://github.com/sylvode/waf
cd waf
docker compose up -d
```

ყველა კონტეინერის გაშვების გადამოწმება:

```bash
docker compose ps
```

მოსალოდნელი გამოტანა:

```
NAME         SERVICE     STATUS
waf      waf     running
postgres     postgres    running
```

### ნაბიჯი 2: ადმინ UI-ში შესვლა

გახსენი ბრაუზერი და გადადი `http://localhost:9527`-ზე. შედი ნაგულისხმევი სერთიფიკატებით:

- **მომხმარებლის სახელი:** `admin`
- **პაროლი:** `admin`

::: warning
ნაგულისხმევი პაროლი პირველი შესვლის შემდეგ დაუყოვნებლივ შეცვალე.
:::

### ნაბიჯი 3: Backend ჰოსტის დამატება

პირველი დაცული ჰოსტის ადმინ UI-ით ან API-ის გავლით დამატება:

**ადმინ UI-ის გავლით:**
1. გადადი **Hosts**-ზე sidebar-ში
2. დააჭირე **Add Host**
3. შეავსე:
   - **Host:** `example.com` (დასაცავი დომენი)
   - **Remote Host:** `192.168.1.100` (backend სერვერის IP)
   - **Remote Port:** `8080` (backend სერვერის პორტი)
   - **Guard Status:** Enabled
4. დააჭირე **Save**

**API-ის გავლით:**

```bash
# Obtain a JWT token
TOKEN=$(curl -s -X POST http://localhost:9527/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' | jq -r '.token')

# Add a host
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "192.168.1.100",
    "remote_port": 8080,
    "guard_status": true
  }'
```

### ნაბიჯი 4: დაცვის ტესტირება

ლეგიტიმური მოთხოვნის proxy-ის გავლით გაგზავნა:

```bash
curl -H "Host: example.com" http://localhost/
```

backend-ის ნორმალური პასუხი მიიღება. ახლა ტესტი, WAF SQL injection-ს ბლოკავს თუ არა:

```bash
curl -H "Host: example.com" "http://localhost/?id=1%20OR%201=1--"
```

მოსალოდნელი პასუხი: **403 Forbidden**

XSS-ის მცდელობის ტესტი:

```bash
curl -H "Host: example.com" "http://localhost/?q=<script>alert(1)</script>"
```

მოსალოდნელი პასუხი: **403 Forbidden**

path traversal-ის მცდელობის ტესტი:

```bash
curl -H "Host: example.com" "http://localhost/../../etc/passwd"
```

მოსალოდნელი პასუხი: **403 Forbidden**

### ნაბიჯი 5: უსაფრთხოების მოვლენების მონიტორინგი

ადმინ UI-ში დაბლოკილი შეტევების ნახვა:

1. გადადი **Security Events**-ზე sidebar-ში
2. 4-ე ნაბიჯის დაბლოკილი მოთხოვნები ჩანს
3. ყოველი მოვლენა შეტევის ტიპს, წყაროს IP-ს, შემჯამებელ წესს და timestamp-ს აჩვენებს

ან API-ის გავლით მოვლენების მიღება:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:9527/api/security-events
```

```json
{
  "events": [
    {
      "id": 1,
      "host": "example.com",
      "source_ip": "172.18.0.1",
      "attack_type": "sqli",
      "rule_id": "CRS-942100",
      "action": "block",
      "timestamp": "2026-03-21T10:05:32Z"
    }
  ]
}
```

### ნაბიჯი 6: რეალურ დროში მონიტორინგის ჩართვა (სურვილისამებრ)

WebSocket endpoint-ზე live უსაფრთხოების მოვლენებთან დაკავშირება:

```bash
# Using websocat or similar WebSocket client
websocat ws://localhost:9527/ws/events
```

მოვლენები რეალურ დროში სტრიმდება შეტევების გამოვლენისა და ბლოკვის მიხედვით.

### რა გაქვს ახლა

ამ ნაბიჯების დასრულების შემდეგ გამართვა შეიცავს:

| კომპონენტი | სტატუსი |
|-----------|--------|
| Reverse proxy | 80/443 პორტზე მოსასმენელი |
| WAF ძრავა | 16-ფაზიანი გამოვლენის პაიფლაინი აქტიურია |
| ჩაშენებული წესები | OWASP CRS (310+ წესი) ჩართულია |
| ადმინ UI | 9527 პორტზე მუშაობს |
| PostgreSQL | კონფიგს, წესებსა და მოვლენებს ინახავს |
| რეალურ დროში მონიტორინგი | WebSocket მოვლენ-სტრიმი ხელმისაწვდომია |

### შემდეგი ნაბიჯები

- [წეს-ძრავა](/ka/waf/rules/) -- YAML წეს-ძრავის მუშაობის გაგება
- [YAML სინტაქსი](/ka/waf/rules/#yaml-syntax) -- მომხმარებლის წესების წეს-სქემის შესწავლა
- [Reverse Proxy](/ka/waf/gateway/#reverse-proxy) -- დატვირთვის განაწილებისა და upstream-ის მარშრუტიზების კონფიგურაცია
- [SSL/TLS](/ka/waf/gateway/#ssl-tls) -- HTTPS-ის Let's Encrypt-ის ავტომატური სერთიფიკატებით ჩართვა
- [კონფიგურაციის ცნობარი](/ka/waf/configuration/#reference) -- WAF-ის ყოველი ასპექტის დაზუსტება
