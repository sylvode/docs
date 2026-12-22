---
title: Gateway მიმოხილვა
description: "WAF-ის Pingora-ზე დაფუძნებული reverse proxy gateway. HTTP/1.1, HTTP/2, HTTP/3 QUIC-ის გავლით, დატვირთვის განაწილება, პასუხ-ქეშირება, WebSocket tunnels და SSL ავტომატიზაცია."
---
# Gateway

WAF [Pingora](https://github.com/cloudflare/pingora)-ზეა შემუშავებული, Cloudflare-ის Rust HTTP proxy ბიბლიოთეკაზე. Gateway ყველა შემოსულ ტრაფიკს ამუშავებს, მოთხოვნებს upstream backend-ებზე გადამისამართებს და გადამისამართებამდე WAF-ის გამოვლენის პაიფლაინს გამოიყენებს.

## პროტოკოლ-მხარდაჭერა

| პროტოკოლი | სტატუსი | შენიშვნები |
|----------|--------|-------|
| HTTP/1.1 | მხარდაჭერილი | ნაგულისხმევი |
| HTTP/2 | მხარდაჭერილი | ავტომატური ALPN upgrade |
| HTTP/3 (QUIC) | სურვილისამებრ | Quinn ბიბლიოთეკის გავლით, `[http3]` კონფიგ საჭიროა |
| WebSocket | მხარდაჭერილი | სრული duplex proxy |

## ძირითადი ფუნქციები

### დატვირთვის განაწილება

WAF ტრაფიკს upstream backend-ებზე წონიანი round-robin-ის დატვირთვ-განაწილებით ანაწილებს. ყოველ ჰოსტ-ჩანაწერს შეიძლება ჰქონდეს მრავალი upstream სერვერი შეფარდებითი წონებით:

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
guard_status = true
```

ჰოსტების ადმინ UI-ის ან REST API-ის `/api/hosts`-ის გავლით მართვაც შეიძლება.

### პასუხ-ქეშირება

Gateway moka-ზე დაფუძნებულ LRU in-memory ქეშს შეიცავს upstream სერვერებზე დატვირთვის შესამცირებლად:

```toml
[cache]
enabled          = true
max_size_mb      = 256       # Maximum cache size
default_ttl_secs = 60        # Default TTL for cached responses
max_ttl_secs     = 3600      # Maximum TTL cap
```

ქეში სტანდარტული HTTP ქეშ-header-ებს (`Cache-Control`, `Expires`, `ETag`, `Last-Modified`) პატივს სცემს და ადმინ API-ის გავლით ქეშ-ინვალიდაციას მხარს უჭერს.

### Reverse Tunnels

WAF-ს შეუძლია WebSocket-ზე დაფუძნებული reverse tunnels შექმნას (Cloudflare Tunnels-ის მსგავსი) შიდა სერვისების გამავალ firewall-პორტების გახსნის გარეშე გასავლელად:

```bash
# List active tunnels
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/tunnels

# Create a tunnel
curl -X POST -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"internal-api","target":"http://192.168.1.10:3000"}' \
  http://localhost:9527/api/tunnels
```

### ანტი-Hotlinking

Gateway ჰოსტ-მიხედვით Referer-ზე დაფუძნებულ hotlink-დაცვას მხარს უჭერს. ჩართვისას კონფიგურირებული დომენის სწორი Referer header-ის გარეშე მოთხოვნები ბლოკდება. ეს ადმინ UI-ის ან API-ის გავლით ჰოსტ-მიხედვით კონფიგურირდება.

## არქიტექტურა

```mermaid
graph LR
    CLIENT["Client"] --> LISTEN["Pingora Listener<br/>TCP / TLS / QUIC"]
    LISTEN --> WAF["WAF Engine<br/>16 Phases"]
    WAF -->|pass| CACHE{"Cache<br/>Hit?"}
    CACHE -->|hit| RESP["Response"]
    CACHE -->|miss| LB["Load Balancer<br/>Weighted Round-Robin"]
    LB --> UP1["Upstream 1"]
    LB --> UP2["Upstream 2"]
    LB --> UP3["Upstream N"]
    UP1 --> RESP
    UP2 --> RESP
    UP3 --> RESP
```

## შემდეგი ნაბიჯები

- [Reverse Proxy](#reverse-proxy) -- backend-ის მარშრუტიზებისა და დატვირთვ-განაწილების დეტალური კონფიგურაცია
- [SSL/TLS](#ssl-tls) -- HTTPS, Let's Encrypt და HTTP/3-ის გამართვა
- [კონფიგურაციის ცნობარი](/ka/waf/configuration/#reference) -- ყველა gateway კონფიგ-გასაღები

---

## Reverse Proxy-ის კონფიგურაცია {#reverse-proxy}

WAF reverse proxy-ად მოქმედებს, კლიენტ-მოთხოვნებს WAF-ის გამოვლენის პაიფლაინის გავლის შემდეგ upstream backend სერვერებზე გადამისამართებს. ეს გვერდი ჰოსტ-მარშრუტიზებას, დატვირთვ-განაწილებასა და proxy-კონფიგურაციას მოიცავს.

### ჰოსტ-კონფიგურაცია

ყოველ დაცულ დომენს სჭირდება ჰოსტ-ჩანაწერი, რომელიც შემოსულ მოთხოვნებს upstream backend-ს ართავს. ჰოსტები სამი გზით კონფიგურირდება:

#### TOML კონფ-ფაილის გავლით

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
ssl         = false
guard_status = true
```

#### ადმინ UI-ის გავლით

1. გადადი **Hosts**-ზე sidebar-ში
2. დააჭირე **Add Host**
3. ჰოსტ-დეტალები შეავსე
4. დააჭირე **Save**

#### REST API-ის გავლით

```bash
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "10.0.0.1",
    "remote_port": 8080,
    "ssl": false,
    "guard_status": true
  }'
```

### ჰოსტ-ველები

| ველი | ტიპი | საჭირო | აღწერა |
|-------|------|----------|-------------|
| `host` | `string` | კი | შესაბამობის დომენ-სახელი (მაგ. `example.com`) |
| `port` | `integer` | კი | მოსასმენი პორტი (ჩვეულებრივ `80` ან `443`) |
| `remote_host` | `string` | კი | Upstream backend-ის IP ან hostname |
| `remote_port` | `integer` | კი | Upstream backend-ის პორტი |
| `ssl` | `boolean` | არა | upstream HTTPS-ს იყენებს თუ არა (ნაგულისხმევი: `false`) |
| `guard_status` | `boolean` | არა | ამ ჰოსტისთვის WAF-ის დაცვის ჩართვა (ნაგულისხმევი: `true`) |

### დატვირთვის განაწილება

WAF upstream backend-ებზე წონიანი round-robin-ის დატვირთვ-განაწილებას იყენებს. ჰოსტისთვის მრავალი backend-ის კონფიგურაციისას ტრაფიკი მათ წონებთან პროპორციულად ნაწილდება.

::: info
ჰოსტ-მიხედვით მრავალი upstream backend ადმინ UI-ის ან API-ის გავლით კონფიგურირდება. TOML კონფ-ფაილი ერთ-backend-ის ჰოსტ-ჩანაწერებს მხარს უჭერს.
:::

### მოთხოვნ-header-ები

WAF გადამისამართებულ მოთხოვნებს სტანდარტულ proxy-header-ებს ავტომატურად ამატებს:

| Header | მნიშვნელობა |
|--------|-------|
| `X-Real-IP` | კლიენტის ორიგინალი IP მისამართი |
| `X-Forwarded-For` | კლიენტის IP (არსებულ ჯაჭვს ემატება) |
| `X-Forwarded-Proto` | `http` ან `https` |
| `X-Forwarded-Host` | ორიგინალი Host header-ის მნიშვნელობა |

### მოთხოვნ-body-ის ზომ-ლიმიტი

მოთხოვნ-body-ის მაქსიმალური ზომა უსაფრთხოების კონფიგურაციით იმართება:

```toml
[security]
max_request_body_bytes = 10485760  # 10 MB
```

ამ ლიმიტს მაქვს მოთხოვნები WAF-ის პაიფლაინამდე მოხვედრამდე 413 Payload Too Large პასუხით უარიყოფა.

### ჰოსტების მართვა

#### ყველა ჰოსტის ჩამოთვლა

```bash
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/hosts
```

#### ჰოსტის განახლება

```bash
curl -X PUT http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"guard_status": false}'
```

#### ჰოსტის წაშლა

```bash
curl -X DELETE http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN"
```

### IP-ზე დაფუძნებული წესები

WAF IP-ზე დაფუძნებულ allow და block წესებს მხარს უჭერს, რომლებიც გამოვლენის პაიფლაინის ფაზა 1-4-ში ფასდება:

```bash
# Add an IP allowlist rule
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "10.0.0.0/8", "action": "allow"}'

# Add an IP blocklist rule
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "203.0.113.50", "action": "block"}'
```

### შემდეგი ნაბიჯები

- [SSL/TLS](#ssl-tls) -- HTTPS-ის Let's Encrypt-ით ჩართვა
- [Gateway მიმოხილვა](/ka/waf/gateway/) -- პასუხ-ქეშირება და reverse tunnels
- [კონფიგურაციის ცნობარი](/ka/waf/configuration/#reference) -- ყველა proxy კონფ-გასაღები

---

## SSL/TLS კონფიგურაცია {#ssl-tls}

WAF Let's Encrypt-ისგან (ACME v2) TLS სერთიფიკატების ავტომატურ მოპოვება-განახლებს, ხელით სერთიფიკატ-კონფიგურაციასა და HTTP/3-ს QUIC-ის გავლით მხარს უჭერს. ეს გვერდი HTTPS-თან დაკავშირებულ ყველა კონფიგურაციას მოიცავს.

### ავტომატური სერთიფიკატები (Let's Encrypt)

WAF `instant-acme` ბიბლიოთეკას იყენებს TLS სერთიფიკატების ავტომატურად Let's Encrypt-ისგან მოსაპოვებლად და განახლებისთვის. SSL-ჩართვით ჰოსტის კონფიგურაციისას WAF:

1. ACME HTTP-01 გამოწვევებზე 80-ე პორტზე პასუხს სცემს
2. Let's Encrypt-ისგან სერთიფიკატს მოიპოვებს
3. სერთიფიკატს მონაცემთა ბაზაში ინახავს
4. ვადის გასვლამდე ავტომატურად განაახლებს

::: tip
ავტომატური სერთიფიკატების მუშაობისთვის ACME HTTP-01 გამოწვევ-ვალიდაციისთვის 80-ე პორტი ინტერნეტიდან ხელმისაწვდომი უნდა იყოს.
:::

### ხელით სერთიფიკატები

ავტომატური ACME შეუფერებელი გარემოებისთვის სერთიფიკატები ხელით კონფიგურირდება:

```toml
[http3]
cert_pem = "/etc/waf/tls/cert.pem"
key_pem  = "/etc/waf/tls/key.pem"
```

ადმინ UI-ის გავლით სერთიფიკატების ატვირთვაც შეიძლება:

1. გადადი **SSL Certificates**-ზე sidebar-ში
2. დააჭირე **Upload Certificate**
3. სერთიფიკატ-ჯაჭვი (PEM) და პირადი გასაღები (PEM) მიაწოდე
4. სერთიფიკატი ჰოსტს მიაბი

ან API-ის გავლით:

```bash
curl -X POST http://localhost:9527/api/certificates \
  -H "Authorization: Bearer $TOKEN" \
  -F "cert=@/path/to/cert.pem" \
  -F "key=@/path/to/key.pem" \
  -F "host=example.com"
```

### TLS Listener

WAF HTTPS ტრაფიკს კონფიგურირებულ TLS მისამართზე ისმენს:

```toml
[proxy]
listen_addr     = "0.0.0.0:80"      # HTTP
listen_addr_tls = "0.0.0.0:443"     # HTTPS
```

### HTTP/3 (QUIC)

WAF HTTP/3-ს Quinn QUIC ბიბლიოთეკის გავლით მხარს უჭერს. კონფიგურაციაში ჩართვა:

```toml
[http3]
enabled     = true
listen_addr = "0.0.0.0:443"
cert_pem    = "/etc/waf/tls/cert.pem"
key_pem     = "/etc/waf/tls/key.pem"
```

::: warning
HTTP/3-ს სწორი TLS სერთიფიკატი სჭირდება. HTTP/3-ის ჩართვისას cert-ისა და key-ის გზები მითითებული უნდა იყოს. Let's Encrypt-ის ავტომატური სერთიფიკატები HTTP/3-ისთვისაც მხარდაჭერილია.
:::

HTTP/3 HTTPS-ის (443) ერთ და იმავე პორტზე UDP-ის გავლით სრულდება. QUIC-ის მხარდამჭერი კლიენტები ავტომატურად upgrade ხდება, სხვები კი TCP-ის გავლით HTTP/2 ან HTTP/1.1-ს უბრუნდება.

### HTTPS გადამისამართება

80-ე (HTTP) და 443-ე (HTTPS) პორტებიანი ჰოსტების კონფიგურაციით HTTP ტრაფიკი HTTPS-ზე გადამისამართება. SSL-კონფიგურირებული ჰოსტის HTTP მოთხოვნებს WAF ავტომატურად HTTPS-ის ეკვივალენტებზე გადამისამართებს.

### სერთიფიკატ-საცავი

ყველა სერთიფიკატი (ავტომატური და ხელით) PostgreSQL მონაცემთა ბაზაში ინახება. `certificates` ცხრილი (მიგრაცია `0003`) ინახავს:

- სერთიფიკატ-ჯაჭვს (PEM)
- პირად გასაღებს (AES-256-GCM-ით დაშიფრული)
- დომენ-სახელს
- ვადის გასვლის თარიღს
- ACME ანგარიშ-ინფორმაციას (ავტო-განახლებისთვის)

::: info
პირადი გასაღებები AES-256-GCM-ით დასვენებისას დაშიფრულია. დაშიფვრის გასაღები კონფიგურაციიდან გამოიყვანება. მონაცემთა ბაზაში დაუშიფვრელი პირადი გასაღებების შენახვა არ შეიძლება.
:::

### Docker HTTPS-ით

Docker-ში გაშვებისას TLS ტრაფიკისთვის 443-ე პორტის მეპირება:

```yaml
# docker-compose.yml
services:
  waf:
    ports:
      - "80:80"
      - "443:443"
      - "9527:9527"
```

HTTP/3-ისთვის UDP პორტის მეპირებაც:

```yaml
    ports:
      - "80:80"
      - "443:443/tcp"
      - "443:443/udp"  # HTTP/3 QUIC
      - "9527:9527"
```

### საუკეთესო პრაქტიკები

1. **წარმოებაში ყოველთვის HTTPS-ის გამოყენება.** HTTP-ი მხოლოდ ACME გამოწვევებს უნდა ემსახურებოდეს და HTTPS-ზე გადამისამართებდეს.

2. **HTTP/3-ის ჩართვა** მხარდამჭერი კლიენტებისთვის. QUIC უფრო სწრაფ კავშირ-დამყარებასა და გაუმჯობესებულ შესრულებას გვაძლევს დანაკარგ-ქსელებზე.

3. **ავტომატური სერთიფიკატების გამოყენება** შესაძლებლობის შემთხვევაში. Let's Encrypt-ის სერთიფიკატები უფასოა, ყველა ბრაუზერს ენდობა და WAF ავტომატურად განაახლებს.

4. **ადმინ API-ზე წვდომის შეზღუდვა.** ადმინ API მხოლოდ სანდო ქსელებიდან უნდა იყოს ხელმისაწვდომი:

```toml
[security]
admin_ip_allowlist = ["10.0.0.0/8", "172.16.0.0/12"]
```

### შემდეგი ნაბიჯები

- [Reverse Proxy](#reverse-proxy) -- backend-ის მარშრუტიზება და ჰოსტ-კონფიგურაცია
- [Gateway მიმოხილვა](/ka/waf/gateway/) -- პასუხ-ქეშირება და tunnels
- [Cluster-ის რეჟიმი](/ka/waf/cluster/) -- mTLS სერთიფიკატებიანი მრავალ-კვანძი TLS
