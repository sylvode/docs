---
title: Cluster-ის რეჟიმის მიმოხილვა
description: "WAF cluster-ის რეჟიმი ჰორიზონტალური გაშლისთვის. QUIC-ზე დაფუძნებული კვანძ-კვანძ კომუნიკაცია, Raft-შთაგონებული leader election, წეს/კონფიგ-ის ავტომატური სინქრონიზება და mTLS სერთიფიკატ-მართვა."
---
# Cluster-ის რეჟიმი

WAF ჰორიზონტალური გაშლისა და მაღალ-ხელმისაწვდომობისთვის მრავალ-კვანძი cluster-ის განასახებებს მხარს უჭერს. Cluster-ის რეჟიმი QUIC-ზე დაფუძნებულ კვანძ-კვანძ კომუნიკაციას, Raft-შთაგონებულ leader election-ს და ყველა კვანძზე წესების, კონფიგურაციის და უსაფრთხოების მოვლენების ავტომატურ სინქრონიზებას იყენებს.

::: info
Cluster-ის რეჟიმი სრულად opt-in-ია. ნაგულისხმევად WAF standalone რეჟიმში მუშაობს ნულოვანი cluster overhead-ით. კონფიგურაციაში `[cluster]` სექციის დამატებით ჩარ?თვა.
:::

## არქიტექტურა

WAF cluster ერთი **main** კვანძისა და ერთი ან მეტი **worker** კვანძისგან შედგება:

```mermaid
graph TB
    subgraph Cluster["WAF Cluster"]
        MAIN["Main Node (node-a)<br/>Leader Election + Config Source"]
        WORKER1["Worker Node (node-b)<br/>Traffic Processing"]
        WORKER2["Worker Node (node-c)<br/>Traffic Processing"]
    end

    DB["PostgreSQL<br/>(Shared or Replicated)"]

    MAIN <-->|QUIC + mTLS| WORKER1
    MAIN <-->|QUIC + mTLS| WORKER2
    MAIN --> DB
    WORKER1 --> DB
    WORKER2 --> DB
```

### კვანძ-როლები

| როლი | აღწერა |
|------|-------------|
| `main` | ავტორიტეტულ კონფიგურაციასა და წეს-ნაკრებს ინახავს. განახლებებს worker-ებს უგზავნის. Leader election-ში მონაწილეობს. |
| `worker` | ტრაფიკს ამუშავებს და WAF-ის პაიფლაინს იყენებს. main კვანძიდან კონფიგ-ისა და წეს-განახლებებს იღებს. უსაფრთხოების მოვლენებს main-ს უბრუნებს. |
| `auto` | Raft-შთაგონებულ leader election-ში მონაწილეობს. ნებისმიერი კვანძი შეიძლება main გახდეს. |

## რა სინქრონიზდება

| მონაცემი | მიმართულება | ინტერვალი |
|------|-----------|----------|
| წესები | Main-დან Worker-ებზე | ყოველ 10 წამში (კონფიგურირებადი) |
| კონფიგურაცია | Main-დან Worker-ებზე | ყოველ 30 წამში (კონფიგურირებადი) |
| უსაფრთხოების მოვლენები | Worker-ებიდან Main-ზე | ყოველ 5 წამში ან 100 მოვლენაში (რომელიც ადრე) |
| სტატისტიკა | Worker-ებიდან Main-ზე | ყოველ 10 წამში |

## კვანძ-კვანძ კომუნიკაცია

ყველა cluster კომუნიკაცია UDP-ის გავლით mutual TLS-ით (mTLS) QUIC-ს (Quinn-ის გავლით) იყენებს:

- **პორტი:** `16851` (ნაგულისხმევი)
- **დაშიფვრა:** ავტო-გენერირებული ან წინასწარ-გამზადებული სერთიფიკატებიანი mTLS
- **პროტოკოლი:** მომხმარებლის ბინარ-პროტოკოლი QUIC სტრიმებზე
- **კავშირი:** ავტო-ხელახლა-კავშირიანი მუდმივი

## Leader Election

`role = "auto"`-ის კონფიგურაციისას კვანძები Raft-შთაგონებულ election პროტოკოლს იყენებს:

| პარამეტრი | ნაგულისხმევი | აღწერა |
|-----------|---------|-------------|
| `timeout_min_ms` | `150` | მინიმალური election timeout (შემთხვევითი დიაპაზონი) |
| `timeout_max_ms` | `300` | მაქსიმალური election timeout (შემთხვევითი დიაპაზონი) |
| `heartbeat_interval_ms` | `50` | Main-დან worker-ზე heartbeat ინტერვალი |
| `phi_suspect` | `8.0` | Phi accrual failure detector-ის საეჭვო ბარიერი |
| `phi_dead` | `12.0` | Phi accrual failure detector-ის მკვდარი ბარიერი |

main კვანძის მიუწვდომლობისას worker-ები election-ის ინიციებამდე კონფიგურირებულ დიაპაზონში შემთხვევით timeout-ს ელოდება. ხმების უმრავლესობის პირველი მიმღები კვანძი ახალ main-ად ხდება.

## Health მონიტორინგი

Cluster-ის health შემოწმება ყოველ კვანძზე სრულდება და peer-კავშირს აკვირდება:

```toml
[cluster.health]
check_interval_secs   = 5    # Health check frequency
max_missed_heartbeats = 3    # Mark peer as unhealthy after N misses
```

არაჯანსაღი კვანძები cluster-იდან გამოირიცხება სიჯანსაღის აღდგენამდე და ხელახლა-სინქრონიზებამდე.

## სერთიფიკატ-მართვა

Cluster-ის კვანძები mTLS სერთიფიკატებით ამოიცნობენ ერთმანეთს:

- **ავტო-გენერირების რეჟიმი:** main კვანძი CA სერთიფიკატს გენერირებს და კვანძ-სერთიფიკატებს ავტომატურად პირველი სტარტისას ხელს მოაწერებს. Worker კვანძები სერთიფიკატებს join-ის პროცესში იღებს.
- **წინასწარ-გამზადებული რეჟიმი:** სერთიფიკატები ოფლაინ-რეჟიმში გენერირდება და სტარტამდე ყოველ კვანძზე ნაწილდება.

```toml
[cluster.crypto]
ca_cert        = "/certs/cluster-ca.pem"
node_cert      = "/certs/node-a.pem"
node_key       = "/certs/node-a.key"
auto_generate  = true
ca_validity_days    = 3650   # 10 years
node_validity_days  = 365    # 1 year
renewal_before_days = 7      # Auto-renew 7 days before expiry
```

## შემდეგი ნაბიჯები

- [Cluster-ის განასახება](#deployment) -- მრავალ-კვანძი გამართვის ნაბიჯ-ნაბიჯ სახელმძღვანელო
- [კონფიგურაციის ცნობარი](/ka/waf/configuration/#reference) -- ყველა cluster კონფ-გასაღები
- [პრობლემების მოგვარება](/ka/waf/troubleshooting/) -- გავრცელებული cluster-ის პრობლემები

---

## Cluster-ის განასახება {#deployment}

ეს სახელმძღვანელო სამ-კვანძი WAF cluster-ის ერთი main კვანძითა და ორი worker კვანძით განასახებაში გგვიყვანს.

### წინაპირობები

- სამი სერვერი (ან Docker ჰოსტი) UDP პორტ `16851`-ის ქსელ-კავშირით
- PostgreSQL 16+ ყველა კვანძიდან ხელმისაწვდომი (გაზიარებული ან რეპლიცირებული)
- ყოველ კვანძზე ინსტალირებული WAF ბინარა (ან ხელმისაწვდომი Docker სურათები)

### ნაბიჯი 1: Cluster-ის სერთიფიკატების გენერება

CA-ისა და კვანძ-სერთიფიკატების cert-init კონტეინერის ან OpenSSL-ის ხელით გამოყენებით გენერება.

**Docker Compose-ის გამოყენებით (რეკომენდებული):**

საცავი შეიცავს `docker-compose.cluster.yml` ფაილს, რომელიც სერთიფიკატ-გენერებას ამუშავებს:

```bash
# Generate certificates
docker compose -f docker-compose.cluster.yml run --rm cert-init
```

ეს გაზიარებულ ვოლუმში სერთიფიკატებს ქმნის:

```
cluster_certs/
├── cluster-ca.pem      # CA certificate
├── cluster-ca.key      # CA private key (main node only)
├── node-a.pem          # Main node certificate
├── node-a.key          # Main node private key
├── node-b.pem          # Worker node B certificate
├── node-b.key          # Worker node B private key
├── node-c.pem          # Worker node C certificate
└── node-c.key          # Worker node C private key
```

**`auto_generate`-ის გამოყენებით:**

ალტერნატიულად main კვანძზე `auto_generate = true`-ის დაყენება. Worker კვანძები join-ის პროცესში სერთიფიკატებს იღებს:

```toml
[cluster.crypto]
auto_generate = true
```

### ნაბიჯი 2: Main კვანძის კონფიგურაცია

`configs/cluster-node-a.toml`-ის შექმნა:

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-a"
role        = "main"
listen_addr = "0.0.0.0:16851"
seeds       = []                # Main has no seeds

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
ca_key    = "/certs/cluster-ca.key"   # Main holds the CA key
node_cert = "/certs/node-a.pem"
node_key  = "/certs/node-a.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5
stats_interval_secs        = 10
events_queue_size          = 10000

[cluster.election]
timeout_min_ms        = 150
timeout_max_ms        = 300
heartbeat_interval_ms = 50

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### ნაბიჯი 3: Worker კვანძების კონფიგურაცია

`configs/cluster-node-b.toml`-ის შექმნა (node-c-სთვის ანალოგიურად):

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-b"
role        = "worker"
listen_addr = "0.0.0.0:16851"
seeds       = ["node-a:16851"]    # Points to the main node

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
node_cert = "/certs/node-b.pem"
node_key  = "/certs/node-b.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### ნაბიჯი 4: Cluster-ის გაშვება

**Docker Compose-ით:**

```bash
docker compose -f docker-compose.cluster.yml up -d
```

**ხელით:**

კვანძები თანმიმდევრობით დაიწყე: პირველ მონაცემთა ბაზა, შემდეგ main, შემდეგ worker-ები:

```bash
# On each node
prx-waf -c /etc/waf/config.toml run
```

### ნაბიჯი 5: Cluster-ის გადამოწმება

ნებისმიერი კვანძიდან cluster-ის სტატუსის შემოწმება:

```bash
# Via the admin UI — navigate to the Cluster dashboard

# Via the API
curl -H "Authorization: Bearer $TOKEN" http://node-a:9527/api/cluster/status
```

მოსალოდნელი პასუხი:

```json
{
  "cluster_enabled": true,
  "node_id": "node-a",
  "role": "main",
  "peers": [
    {"node_id": "node-b", "role": "worker", "status": "healthy"},
    {"node_id": "node-c", "role": "worker", "status": "healthy"}
  ],
  "sync": {
    "last_rule_sync": "2026-03-21T10:00:00Z",
    "last_config_sync": "2026-03-21T10:00:00Z"
  }
}
```

### დატვირთვ-განაწილებელ-ინტეგრაცია

გარე დატვირთვ-განაწილებლის (მაგ. HAProxy, Nginx ან cloud LB) cluster-ის წინ განლაგება კლიენტ-ტრაფიკის ყველა კვანძზე განსანაწილებლად:

```
                    ┌──── node-a (main)   :80/:443
Client → LB ───────┼──── node-b (worker) :80/:443
                    └──── node-c (worker) :80/:443
```

ყოველი კვანძი დამოუკიდებლად ამუშავებს ტრაფიკს WAF-ის პაიფლაინის გავლით. main კვანძიც ტრაფიკ-დამუშავების კვანძია -- კოორდინაციის მოვალეობებამდე შეზღუდული არ არის.

::: tip
დატვირთვ-განაწილებლის health check-ებისთვის `/health` endpoint-ის გამოყენება:
```
GET http://node-a/health → 200 OK
```
:::

### Cluster-ის გაზრდა

ახალი worker კვანძის დასამატებლად:

1. ახალი კვანძისთვის სერთიფიკატის გენერება (ან `auto_generate`-ის გამოყენება)
2. ახალი კვანძის `seeds = ["node-a:16851"]`-ით კონფიგურაცია
3. კვანძის გაშვება -- ის ავტომატურად cluster-ს შეუერთდება და სინქრონიზდება

კვანძის ამოსაღებად უბრალოდ შეაჩერე. Cluster-ის health შემოწმება გასვლას ამოიცნობს და სინქრონიზაციიდან გამოიმეტებს.

### შემდეგი ნაბიჯები

- [Cluster-ის რეჟიმის მიმოხილვა](/ka/waf/cluster/) -- არქიტექტურა და სინქრონიზაციის დეტალები
- [კონფიგურაციის ცნობარი](/ka/waf/configuration/#reference) -- ყველა cluster კონფ-გასაღები
- [პრობლემების მოგვარება](/ka/waf/troubleshooting/) -- გავრცელებული cluster-განასახების პრობლემები
