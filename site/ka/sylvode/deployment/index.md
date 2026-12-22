---
title: განთავსება
---

# განთავსება

---

## Docker-ით განთავსება {#docker}

Sylvode მოყვება `docker-compose.yml`, რომელიც უშვებს PostgreSQL-ს, API-ს, worker-ს, MCP სერვერსა და frontend-ს. `scripts/start.sh` ამზადებს ყველაფერს, რაც მას სჭირდება, და უშვებს მას.

### სწრაფი დაწყება

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

პირველი გაშვებისას სკრიპტი წერს `.env`-სა და ორ კონფიგურაციის ფაილს -- `config/sylvode.compose.toml` და `config/sylvode.compose.mcp.toml` --, ამოწმებს მათ, ჰოსტზე აწყობს release ბინარულებს და უშვებს `docker compose up -d --build`-ს. დეტალები იხილეთ [ინსტალაციაში](/ka/sylvode/getting-started/installation#method-1-docker-compose-recommended), ფაილები კი -- [კონფიგურაციაში](/ka/sylvode/configuration/#docker-compose-files).

### როგორ იწყობა იმიჯები

`api`, `worker` და `mcp-server` იმიჯები იყენებენ `Dockerfile.prebuilt`-ს, რომელიც ბინარულს ჰოსტის `target/release`-დან (`APP_BIN`) აკოპირებს გაშვების იმიჯში (`RUNTIME_BASE`, `SYLVODE_RUNTIME_BASE`-დან). გაშვების იმიჯი უნდა შეიცავდეს glibc-ს, სულ მცირე ჰოსტისაზე არანაკლებ ახალს; Debian-ის ჰოსტებზე `scripts/start.sh` ირჩევს შესაბამის `debian:<codename>-slim`-ს და ინახავს მას `.env`-ში.

`frontend` იმიჯი იწყობა `frontend/Dockerfile`-დან Bun-ით აწყობის კონტეინერის შიგნით და მას nginx ემსახურება. `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` ნაცვლად ამისა უკვე არსებულ `frontend/build`-ს ემსახურება.

### სერვისების არქიტექტურა

```mermaid
graph LR
    subgraph Docker["Compose network openpr-network"]
        PG["postgres<br/>:5432"]
        API["api<br/>:8080"]
        WORKER["worker"]
        MCP["mcp-server<br/>:8090"]
        FE["frontend<br/>nginx :80"]
    end

    API --> PG
    WORKER --> PG
    MCP --> API
    FE -->|"/api"| API

    USER["Browser"] -->|"host :3000"| FE
    AIBOT["AI assistants"] -->|"host :8090"| MCP
    CLIENT["API clients"] -->|"host :8081"| API
```

ბლოკებში მითითებული პორტები კონტეინერის პორტებია. ჰოსტის პორტები ქვეყნდება `${SYLVODE_BIND_HOST:-127.0.0.1}`-ზე; PostgreSQL არ ქვეყნდება.

### სერვისები

#### postgres

```yaml
postgres:
  image: postgres:16
  environment:
    POSTGRES_DB: openpr
    POSTGRES_USER: openpr
    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD for PostgreSQL}
  expose:
    - "5432"
  volumes:
    - pgdata:/var/lib/postgresql/data
    - ./migrations:/docker-entrypoint-initdb.d
```

ცარიელი `pgdata` ტომის პირველი გაშვებისას PostgreSQL-ის იმიჯი ინიციალიზებს მონაცემთა ბაზას და უშვებს `migrations/`-ის ფაილებს. API-ც გაშვებისას იყენებს ყველა აკლებულ მიგრაციას.

#### api

```yaml
api:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      RUNTIME_BASE: ${SYLVODE_RUNTIME_BASE:-debian:bookworm-slim}
      APP_BIN: api
  command: ["/app/api", "--config", "/app/config/sylvode.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_API_PORT:-8081}:8080"
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
  depends_on:
    postgres:
      condition: service_healthy
```

გენერირებული `config/sylvode.compose.toml` აყენებს `bind_addr = "0.0.0.0:8080"`-ს, რადგან frontend-ის nginx მოთხოვნებს `api:8080`-ზე გადაამისამართებს.

#### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

Worker კითხულობს იმავე ფაილს, რასაც API, და არცერთ პორტს არ აქვეყნებს.

#### mcp-server

```yaml
mcp-server:
  command:
    - "/app/mcp-server"
    - "serve"
    - "--config"
    - "/app/config/sylvode.toml"
    - "--transport"
    - "http"
    - "--bind-addr"
    - "0.0.0.0:8090"
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_MCP_PORT:-8090}:8090"
  volumes:
    - ${SYLVODE_MCP_CONFIG_PATH:-./config/sylvode.compose.mcp.toml}:/app/config/sylvode.toml:ro
  depends_on:
    api:
      condition: service_healthy
```

მისი ფაილი შეიცავს მხოლოდ `[logging]`-სა და `[mcp]`-ს, `api_url = "http://api:8080"`-ით. ყოველი HTTP მოთხოვნა უნდა შეიცავდეს გამომძახებლის საკუთარ ბოტ-ტოკენს; იხილეთ [MCP სერვერი](/ka/sylvode/mcp-server/#authentication).

#### frontend

```yaml
frontend:
  build:
    context: ./frontend
    dockerfile: ${SYLVODE_FRONTEND_DOCKERFILE:-Dockerfile}
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_FRONTEND_PORT:-3000}:80"
  depends_on:
    api:
      condition: service_healthy
```

#### webhook (არასავალდებულო) {#webhook}

`webhook` სერვისი უშვებს Sylvode Webhook მიმღებს და ეშვება მხოლოდ `connectors` პროფილით:

```bash
docker compose --profile connectors up -d webhook
```

სერვისის განსაზღვრება `docker-compose.yml`-ში:

```yaml
webhook:
  profiles:
    - connectors
  image: ${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}
  volumes:
    - ${SYLVODE_WEBHOOK_CONFIG:-./config/sylvode-webhook.example.toml}:/etc/sylvode-webhook/config.toml:ro
  command: ["/app/sylvode-webhook", "/etc/sylvode-webhook/config.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}:9090"
  restart: unless-stopped
```

`SYLVODE_WEBHOOK_IMAGE` და `SYLVODE_WEBHOOK_CONFIG` ცვლის იმიჯსა და კონფიგურაციის ფაილს; `scripts/start.sh` ძველ `OPENPR_WEBHOOK_IMAGE`-სა და `OPENPR_WEBHOOK_CONFIG`-საც მათზე გადაიტანს, მოძველების გაფრთხილებით.

იმიჯის სახელი `ghcr.io/sylvode/sylvode-webhook` არსებობს მხოლოდ 0.3.3-ის შემდეგ Sylvode Webhook-ის პირველი რელიზიდან. თითოეული ასეთი რელიზი იმავე იმიჯს ძველი იმიჯის სახელითაც აქვეყნებს, იმავე დაიჯესტით, და იმიჯი შეიცავს როგორც `/app/sylvode-webhook`-ს, ისე ძველ შესრულებად ფაილს (იხილეთ ინსტალაცია). სანამ ეს რელიზი გამოქვეყნდება, პროფილის ნაგულისხმევი მნიშვნელობებით გაშვება იმიჯის ჩამოტვირთვაზე ვერ ხერხდება. უფრო ადრეული რელიზის გასაშვებად `SYLVODE_WEBHOOK_IMAGE`-ში მიუთითეთ ძველი იმიჯის ფიქსირებული ტეგი და სერვისის `command` ჩაანაცვლეთ ძველი შესრულებადი ფაილით, რადგან 0.3.3-მდე იმიჯები `/app/sylvode-webhook`-ს არ შეიცავს; ორივე ძველი სახელი მოცემულია გვერდზე [OpenPR-დან მიგრაცია](/ka/sylvode/getting-started/installation#migrating-from-openpr).

სერვისის გაშვებამდე შეცვალეთ კონფიგურაციის ფაილი. მისი `security.webhook_secrets` ჩანაწერი არის ჩანაცვლების ტექსტი `replace_with_webhook_secret` და უნდა შეიცვალოს Sylvode-ში შექმნილი webhook-გამოწერის `secret`-ით. Sylvode Webhook უარს ამბობს გაშვებაზე ცარიელი საიდუმლოთი ან საკუთარი მაგალითების ჩანაცვლების ტექსტებით, მაგრამ ამ ჩანაცვლების ტექსტს ვერ ცნობს: უცვლელად გაშვებული სერვისი იღებს მოთხოვნებს, რომლებიც საჯაროდ ცნობილი მნიშვნელობით არის ხელმოწერილი. მაგალითი უსმენს `0.0.0.0:9090`-ს `security.allow_unsigned = false`-ით, როგორც ამას კონტეინერი მოითხოვს; ამ მისამართზე, რომელიც loopback არ არის, `allow_unsigned = true`-ით სერვისი უარს ამბობს გაშვებაზე, თუ დამატებით არ არის დაყენებული `security.allow_unsigned_non_loopback = true`. უარყოფილი კონფიგურაცია სრულდება სტატუსით 1, `restart: unless-stopped` მას ისევ და ისევ უშვებს, შეცდომას კი `docker compose logs webhook` აჩვენებს. გაშვებისას ყველა უარი ჩამოთვლილია webhook-ის [განახლების შემოწმებებში](https://github.com/sylvode/sylvode#upgrade-checks).

### ტომები

| ტომი | დანიშნულება |
|--------|---------|
| `pgdata` | PostgreSQL-ის მონაცემები |
| `./uploads` | ატვირთული ფაილები (`[storage] dir = "/app/uploads"` გენერირებულ ფაილში) |
| `./migrations` | SQL მიგრაციები მონაცემთა ბაზის პირველი ინიციალიზაციისთვის |
| `./config/*.toml` | კონფიგურაციის ფაილები, დამონტაჟებული მხოლოდ წასაკითხად |

კონტეინერები uid 1000-ით მუშაობენ; `scripts/start.sh` გაფრთხილებას გამოიტანს, როცა `./uploads` ან კონფიგურაციის ფაილები სხვა uid-ს ეკუთვნის.

### ჯანმრთელობის შემოწმებები

| სერვისი | შემოწმება | ინტერვალი |
|---------|-------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

### ხშირი ოპერაციები

```bash
# View logs
docker compose logs -f api
docker compose logs -f mcp-server

# Restart a service
docker compose restart api

# Rebuild the binaries and restart
cargo build --workspace --release
docker compose up -d --build api

# Stop all services
docker compose down

# Stop and remove volumes (WARNING: deletes the database)
docker compose down -v

# Open psql in the database container
docker compose exec postgres psql -U openpr -d openpr

# Validate the configuration files without starting anything
bash scripts/start.sh --check-config
```

### Podman

`scripts/start.sh` უშვებს `docker compose`-ს; Podman-ის ჰოსტზე უზრუნველყავით Podman-ზე დაფუძნებული `docker` ბრძანება და compose-ის პროვაიდერი. podman-compose-ის შემთხვევაში `SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` ერთხელ აწყობს და სერვისებს დამოკიდებულებების თანმიმდევრობით უშვებს. Frontend-ის nginx თავის DNS resolver-ს გაშვებისას კონტეინერის `/etc/resolv.conf`-იდან იღებს, ამიტომ Podman-ისთვის სპეციფიკური resolver-ის პარამეტრი საჭირო არ არის. Rootless Podman-ის პირობებში `./uploads`-ის მფლობელობა გაასწორეთ `podman unshare chown -R 1000:1000 uploads`-ით, როგორც ამას `scripts/start.sh` გთავაზობთ.

### შემდეგი ნაბიჯები

- [საწარმოო განთავსება](#production) -- Reverse proxy, HTTPS და უსაფრთხოება
- [კონფიგურაცია](/ka/sylvode/configuration/) -- კონფიგურაციის ფაილი და compose-ის ცვლადები
- [პრობლემების მოგვარება](/ka/sylvode/troubleshooting/) -- გავრცელებული პრობლემები

---

## საწარმოო განთავსება {#production}

ეს სახელმძღვანელო აღწერს თანმხლები compose-ის სტეკის საწარმოო გაშვებას HTTPS-ით, reverse proxy-ით, ნამდვილი საიდუმლოებებითა და სარეზერვო ასლებით.

### არქიტექტურა

```mermaid
graph LR
    INTERNET["Internet<br/>:443"] --> PROXY["Reverse proxy<br/>(Caddy or nginx), TLS"]
    PROXY --> FE["frontend<br/>127.0.0.1:3000"]
    FE -->|"/api"| API["api<br/>container :8080"]
    PROXY -.->|"optional"| MCP["mcp-server<br/>127.0.0.1:8090"]
    MCP --> API
    API --> PG["postgres"]
    WORKER["worker"] --> PG
```

Frontend-ის nginx ემსახურება ვებ-ინტერფეისს და `/api`-ს API-ზე გადაამისამართებს, ამიტომ პორტ `3000`-ის წინ ერთი საჯარო ჰოსტის სახელი ორივეს ემსახურება. Compose-ის სტეკი თავის პორტებს ნაგულისხმევად `127.0.0.1`-ზე აქვეყნებს, რაც მათ მხოლოდ იმავე ჰოსტზე მდებარე reverse proxy-ის გავლით ხდის ხელმისაწვდომს.

### წინაპირობები

- ჰოსტი Docker-ითა და `docker compose` დანამატით (ან Podman-ით), Rust toolchain-ითა და Python 3.11+-ით, როგორც ეს ჩამოთვლილია [ინსტალაციაში](/ka/sylvode/getting-started/installation#prerequisites)
- დომენის სახელი, რომელიც ჰოსტზე მიუთითებს

### ნაბიჯი 1: კონფიგურაციის გენერირება და გადახედვა

```bash
git clone https://github.com/sylvode/sylvode.git /opt/sylvode
cd /opt/sylvode
bash scripts/start.sh --check-config
```

ეს წერს `.env`-ს, `config/sylvode.compose.toml`-სა და `config/sylvode.compose.mcp.toml`-ს შემთხვევითი საწყისი მნიშვნელობებით და ამოწმებს მათ, ისე, რომ არაფერს უშვებს. ექსპლუატაციაში გაშვებამდე:

- გადახედეთ `config/sylvode.compose.toml`-ს: `[auth] jwt_secret` შემთხვევითი 64-სიმბოლოიანი hex მნიშვნელობაა; ჩაანაცვლეთ, თუ კონკრეტული მნიშვნელობა გჭირდებათ (`openssl rand -hex 32`). მისი მოგვიანებით როტაცია ყველა გაცემულ ტოკენს აუქმებს.
- `.env`-ში `POSTGRES_PASSWORD` და `database.url`-ის შიგნით არსებული პაროლი იდენტური უნდა დარჩეს; `scripts/start.sh` უარს ამბობს გაგრძელებაზე, როცა ისინი განსხვავდება. PostgreSQL-ის იმიჯი პაროლს მხოლოდ ცარიელი ტომის ინიციალიზაციისას იყენებს.
- `config/sylvode.compose.mcp.toml` შეიცავს ჩანაცვლების ველების `bot_token` და `workspace_id` მნიშვნელობებს, რომლებიც მხოლოდ ვალიდაციას აკმაყოფილებს. როგორც კი თქვენი სამუშაო სივრცე შეიქმნება, `workspace_id` ჩაანაცვლეთ მისი UUID-ით; HTTP ტრანსპორტი ყოველ მოთხოვნას გამომძახებლის საკუთარი ბოტ-ტოკენით ემსახურება, ამიტომ იქ `bot_token` არ გამოიყენება.
- ჟურნალების გადამგზავნებისთვის დააყენეთ `[logging] format = "json"` (გენერირებული ნაგულისხმევი მნიშვნელობა).

::: danger საიდუმლოებები
გენერირებული ფაილები საიდუმლოებებს შეიცავს და commit-ში არ შედის. მათ აქვთ რეჟიმი `644`, რათა კონტეინერებმა მათი წაკითხვა შეძლონ; ნაცვლად ამისა შეზღუდეთ განთავსების დირექტორია (მაგალითად, `chmod 750 /opt/sylvode`).
:::

### ნაბიჯი 2: სტეკის გაშვება

```bash
bash scripts/start.sh
```

სკრიპტი აწყობს ბინარულებს, უშვებს სერვისებს და ელოდება, სანამ API, MCP სერვერი და frontend `127.0.0.1`-ზე არ უპასუხებენ.

### ნაბიჯი 3: Reverse proxy-ის მომართვა

Caddy-ით ჰოსტზე:

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy TLS სერტიფიკატებს ავტომატურად იღებს და აახლებს. nginx-ის შემთხვევაში ჰოსტის სახელი გადაამისამართეთ `127.0.0.1:3000`-ზე და სერტიფიკატები თქვენი ჩვეული ინსტრუმენტით მიიღეთ.

### ნაბიჯი 4: ადმინისტრატორის შექმნა

პირველი ანგარიში იქმნება `POST /api/v1/auth/register`-ით, სანამ არცერთი მომხმარებელი არ არსებობს; ის სისტემის ადმინისტრატორი ხდება. გააკეთეთ ეს პირველი გაშვებისთანავე, სანამ URL-ს გაუზიარებთ:

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

ამის შემდეგ რეგისტრაცია ადმინისტრატორის ტოკენს მოითხოვს.

### MCP სერვერის გამოქვეყნება

MCP სერვერი გამოქვეყნებულია `127.0.0.1:8090`-ზე. თუ ის დისტანციურ AI კლიენტებს სჭირდებათ, მოათავსეთ reverse proxy-ის უკან საკუთარ ჰოსტის სახელზე ან გზაზე. ყოველი მოთხოვნა, გარდა `/health`-ისა, უნდა შეიცავდეს გამომძახებლის საკუთარ `Authorization: Bearer opr_...` ტოკენს, სერვერს კი საკუთარი იდენტობა არ აქვს, ამიტომ არაავთენტიფიცირებული გამომძახებელი `/health`-ის გარდა ვერაფერს მიაღწევს.

Proxy-ის გავლით SSE-სთვის გამორთეთ პასუხის ბუფერიზაცია `/sse`-ზე, მაგალითად Caddy-ის `flush_interval -1`-ით.

### უსაფრთხოების საკონტროლო სია

#### ავთენტიფიკაცია

- [ ] `auth.jwt_secret` არის შემთხვევითი მნიშვნელობა, სულ მცირე 16 სიმბოლოსი (რეკომენდებულია 64 hex)
- [ ] ტოკენების სიცოცხლის ხანგრძლივობა (`access_ttl_seconds`, `refresh_ttl_seconds`) თქვენს პოლიტიკას შეესაბამება
- [ ] პირველი ადმინისტრატორის ანგარიში განთავსებისთანავე შეიქმნა
- [ ] ბოტ-ტოკენებს აქვთ ყველაზე ვიწრო ნებართვები (`read`, `write`, `admin`) და სწორი სატრანსპორტო ზედაპირი

#### მონაცემთა ბაზა

- [ ] ძლიერი `POSTGRES_PASSWORD`, იდენტური `database.url`-ში არსებული პაროლისა
- [ ] PostgreSQL არ არის გამოქვეყნებული (compose-ის ფაილი მას მხოლოდ `expose`-ით ხსნის compose-ის ქსელში)
- [ ] რეგულარული სარეზერვო ასლები (ქვემოთ)

#### ქსელი

- [ ] HTTPS reverse proxy-ის გავლით
- [ ] `SYLVODE_BIND_HOST` დატოვებულია `127.0.0.1`-ზე, თუ ჰოსტის გარეთ რაიმეს პორტებთან პირდაპირ წვდომა არ სჭირდება
- [ ] Firewall, რომელიც მხოლოდ proxy-ის პორტებს უშვებს
- [ ] `[outbound] allowed_hosts` ჩამოთვლის მხოლოდ თქვენთვის საჭირო შიდა webhook მიმღებებს, ხოლო `allow_private` რჩება `false`

#### აპლიკაცია

- [ ] `[logging] filter` საწარმოო გარემოში `debug` ან `trace` დირექტივების გარეშე
- [ ] `./uploads`-ის დისკის გამოყენება მონიტორინგდება, ან `[storage] backend = "s3"`
- [ ] კონტეინერების ჟურნალების როტაცია მომართულია

### მონაცემთა ბაზის სარეზერვო ასლები

`scripts/backup-db.sh` `openpr` მონაცემთა ბაზის gzip-ით შეკუმშულ `pg_dump`-ს წერს `backups/openpr_backup_<timestamp>.sql.gz`-ში და ინახავს ბოლო 7 სარეზერვო ასლს:

```bash
bash scripts/backup-db.sh
```

გაუშვით ის cron-იდან, მაგალითად ყოველდღე ღამის 2 საათზე:

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` აღადგენს სარეზერვო ასლს: ის შლის და თავიდან ქმნის `openpr` მონაცემთა ბაზას, ამიტომ ამის შემდეგ გადატვირთეთ `api`, `worker` და `mcp-server`.

### მონიტორინგი

```bash
# API liveness and readiness (readiness pings the database)
curl -f http://127.0.0.1:8081/health
curl -f http://127.0.0.1:8081/ready

# MCP server
curl -f http://127.0.0.1:8090/health

# Logs
docker compose logs -f
docker compose logs -f api --tail=100
```

### მასშტაბირების საკითხები

- **Worker**: რიგზე დაფუძნებული პროცესები სტრიქონებს ირჩევენ `SELECT ... FOR UPDATE SKIP LOCKED`-ით, მმართველობითი გადაწყვეტების დასრულება კი მონაცემთა ბაზის advisory lock-ს იღებს, ამიტომ რამდენიმე worker ინსტანსს შეუძლია ერთი მონაცემთა ბაზის გაზიარება.
- **MCP სერვერი**: არ ინახავს მონაცემთა ბაზასთან კავშირს და არ აქვს საკუთარი იდენტობა; ყოველი გამოძახება API-ს გადაეცემა.
- **PostgreSQL**: მაღალი ხელმისაწვდომობისთვის გამოიყენეთ PostgreSQL-ის რეპლიკაცია ან მართული მონაცემთა ბაზა და `database.url` მასზე მიუთითეთ.

### განახლება

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` ინარჩუნებს არსებულ კონფიგურაციის ფაილებს, თავიდან აწყობს ბინარულებს და ხელახლა ქმნის კონტეინერებს. API გაშვებისას იყენებს ახალ მიგრაციებს. OpenPR სახელის მქონე რელიზიდან განახლებისას ჯერ წაიკითხეთ [OpenPR-დან მიგრაცია](/ka/sylvode/getting-started/installation#migrating-from-openpr).

### შემდეგი ნაბიჯები

- [Docker-ით განთავსება](#docker) -- Compose-ის სტეკი დეტალურად
- [კონფიგურაცია](/ka/sylvode/configuration/) -- კონფიგურაციის ყველა გასაღები
- [პრობლემების მოგვარება](/ka/sylvode/troubleshooting/) -- გავრცელებული პრობლემები
