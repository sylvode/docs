---
title: Docker-ით განთავსება
description: Sylvode-ს განთავსება Docker Compose-ით ან Podman-ით. თანმხლები docker-compose.yml-ის სერვისები, კონფიგურაციის ფაილები, პორტები, ტომები, ჯანმრთელობის შემოწმებები და ხშირი ოპერაციები.
---

# Docker-ით განთავსება

Sylvode მოყვება `docker-compose.yml`, რომელიც უშვებს PostgreSQL-ს, API-ს, worker-ს, MCP სერვერსა და frontend-ს. `scripts/start.sh` ამზადებს ყველაფერს, რაც მას სჭირდება, და უშვებს მას.

## სწრაფი დაწყება

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

პირველი გაშვებისას სკრიპტი წერს `.env`-სა და ორ კონფიგურაციის ფაილს -- `config/sylvode.compose.toml` და `config/sylvode.compose.mcp.toml` --, ამოწმებს მათ, ჰოსტზე აწყობს release ბინარულებს და უშვებს `docker compose up -d --build`-ს. დეტალები იხილეთ [ინსტალაციაში](../getting-started/installation#method-1-docker-compose-recommended), ფაილები კი -- [კონფიგურაციაში](../configuration/#docker-compose-files).

## როგორ იწყობა იმიჯები

`api`, `worker` და `mcp-server` იმიჯები იყენებენ `Dockerfile.prebuilt`-ს, რომელიც ბინარულს ჰოსტის `target/release`-დან (`APP_BIN`) აკოპირებს გაშვების იმიჯში (`RUNTIME_BASE`, `SYLVODE_RUNTIME_BASE`-დან). გაშვების იმიჯი უნდა შეიცავდეს glibc-ს, სულ მცირე ჰოსტისაზე არანაკლებ ახალს; Debian-ის ჰოსტებზე `scripts/start.sh` ირჩევს შესაბამის `debian:<codename>-slim`-ს და ინახავს მას `.env`-ში.

`frontend` იმიჯი იწყობა `frontend/Dockerfile`-დან Bun-ით აწყობის კონტეინერის შიგნით და მას nginx ემსახურება. `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` ნაცვლად ამისა უკვე არსებულ `frontend/build`-ს ემსახურება.

## სერვისების არქიტექტურა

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

## სერვისები

### postgres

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

### api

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

### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

Worker კითხულობს იმავე ფაილს, რასაც API, და არცერთ პორტს არ აქვეყნებს.

### mcp-server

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

მისი ფაილი შეიცავს მხოლოდ `[logging]`-სა და `[mcp]`-ს, `api_url = "http://api:8080"`-ით. ყოველი HTTP მოთხოვნა უნდა შეიცავდეს გამომძახებლის საკუთარ ბოტ-ტოკენს; იხილეთ [MCP სერვერი](../mcp-server/#authentication).

### frontend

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

### webhook (არასავალდებულო) {#webhook}

`webhook` სერვისი უშვებს [Sylvode Webhook](/ka/sylvode-webhook/) მიმღებს და ეშვება მხოლოდ `connectors` პროფილით:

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

იმიჯის სახელი `ghcr.io/sylvode/sylvode-webhook` არსებობს მხოლოდ 0.3.3-ის შემდეგ Sylvode Webhook-ის პირველი რელიზიდან. თითოეული ასეთი რელიზი იმავე იმიჯს ძველი იმიჯის სახელითაც აქვეყნებს, იმავე დაიჯესტით, და იმიჯი შეიცავს როგორც `/app/sylvode-webhook`-ს, ისე ძველ შესრულებად ფაილს (იხილეთ [ინსტალაცია](/ka/sylvode-webhook/getting-started/installation)). სანამ ეს რელიზი გამოქვეყნდება, პროფილის ნაგულისხმევი მნიშვნელობებით გაშვება იმიჯის ჩამოტვირთვაზე ვერ ხერხდება. უფრო ადრეული რელიზის გასაშვებად `SYLVODE_WEBHOOK_IMAGE`-ში მიუთითეთ ძველი იმიჯის ფიქსირებული ტეგი და სერვისის `command` ჩაანაცვლეთ ძველი შესრულებადი ფაილით, რადგან 0.3.3-მდე იმიჯები `/app/sylvode-webhook`-ს არ შეიცავს; ორივე ძველი სახელი მოცემულია გვერდზე [OpenPR-დან მიგრაცია](../getting-started/migrating-from-openpr).

სერვისის გაშვებამდე შეცვალეთ კონფიგურაციის ფაილი. მისი `security.webhook_secrets` ჩანაწერი არის ჩანაცვლების ტექსტი `replace_with_webhook_secret` და უნდა შეიცვალოს Sylvode-ში შექმნილი webhook-გამოწერის `secret`-ით. Sylvode Webhook უარს ამბობს გაშვებაზე ცარიელი საიდუმლოთი ან საკუთარი მაგალითების ჩანაცვლების ტექსტებით, მაგრამ ამ ჩანაცვლების ტექსტს ვერ ცნობს: უცვლელად გაშვებული სერვისი იღებს მოთხოვნებს, რომლებიც საჯაროდ ცნობილი მნიშვნელობით არის ხელმოწერილი. მაგალითი უსმენს `0.0.0.0:9090`-ს `security.allow_unsigned = false`-ით, როგორც ამას კონტეინერი მოითხოვს; ამ მისამართზე, რომელიც loopback არ არის, `allow_unsigned = true`-ით სერვისი უარს ამბობს გაშვებაზე, თუ დამატებით არ არის დაყენებული `security.allow_unsigned_non_loopback = true`. უარყოფილი კონფიგურაცია სრულდება სტატუსით 1, `restart: unless-stopped` მას ისევ და ისევ უშვებს, შეცდომას კი `docker compose logs webhook` აჩვენებს. გაშვებისას ყველა უარი ჩამოთვლილია webhook-ის [განახლების შემოწმებებში](https://github.com/sylvode/sylvode#upgrade-checks).

## ტომები

| ტომი | დანიშნულება |
|--------|---------|
| `pgdata` | PostgreSQL-ის მონაცემები |
| `./uploads` | ატვირთული ფაილები (`[storage] dir = "/app/uploads"` გენერირებულ ფაილში) |
| `./migrations` | SQL მიგრაციები მონაცემთა ბაზის პირველი ინიციალიზაციისთვის |
| `./config/*.toml` | კონფიგურაციის ფაილები, დამონტაჟებული მხოლოდ წასაკითხად |

კონტეინერები uid 1000-ით მუშაობენ; `scripts/start.sh` გაფრთხილებას გამოიტანს, როცა `./uploads` ან კონფიგურაციის ფაილები სხვა uid-ს ეკუთვნის.

## ჯანმრთელობის შემოწმებები

| სერვისი | შემოწმება | ინტერვალი |
|---------|-------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

## ხშირი ოპერაციები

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

## Podman

`scripts/start.sh` უშვებს `docker compose`-ს; Podman-ის ჰოსტზე უზრუნველყავით Podman-ზე დაფუძნებული `docker` ბრძანება და compose-ის პროვაიდერი. podman-compose-ის შემთხვევაში `SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` ერთხელ აწყობს და სერვისებს დამოკიდებულებების თანმიმდევრობით უშვებს. Frontend-ის nginx თავის DNS resolver-ს გაშვებისას კონტეინერის `/etc/resolv.conf`-იდან იღებს, ამიტომ Podman-ისთვის სპეციფიკური resolver-ის პარამეტრი საჭირო არ არის. Rootless Podman-ის პირობებში `./uploads`-ის მფლობელობა გაასწორეთ `podman unshare chown -R 1000:1000 uploads`-ით, როგორც ამას `scripts/start.sh` გთავაზობთ.

## შემდეგი ნაბიჯები

- [საწარმოო განთავსება](./production) -- Reverse proxy, HTTPS და უსაფრთხოება
- [კონფიგურაცია](../configuration/) -- კონფიგურაციის ფაილი და compose-ის ცვლადები
- [პრობლემების მოგვარება](../troubleshooting/) -- გავრცელებული პრობლემები
