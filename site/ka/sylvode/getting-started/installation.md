---
title: ინსტალაცია
description: Sylvode-ს დაყენება Docker Compose-ით (scripts/start.sh), Podman-ით, ან Rust ბინარული ფაილებისა და SvelteKit frontend-ის წყაროდან აწყობით.
---

# ინსტალაცია

Sylvode-ს დაყენება შესაძლებელია Docker Compose-ით `scripts/start.sh`-ის მეშვეობით, Podman-ით ან წყაროდან. Compose-ის გზა სრულ ინსტანსამდე მისვლის ყველაზე სწრაფი საშუალებაა.

::: tip რეკომენდებული
`scripts/start.sh` აგენერირებს კონფიგურაციას, აწყობს release ბინარულ ფაილებს და `docker compose`-ით უშვებს ყველა სერვისს (PostgreSQL, API, worker, MCP სერვერი, frontend).
:::

## წინაპირობები {#prerequisites}

| მოთხოვნა | რისთვის არის საჭირო | შენიშვნები |
|-------------|------------|-------|
| Docker `docker compose` დანამატით, ან Podman | Compose-ით დაყენება | `scripts/start.sh` იძახებს `docker compose`-ს |
| Rust toolchain | Compose-ით დაყენება და წყაროდან აწყობა | `scripts/start.sh` ჰოსტზე უშვებს `cargo build --workspace --release`-ს, `Dockerfile.prebuilt` კი ამ ბინარულებს იმიჯებში აკოპირებს. `rust-toolchain.toml` აფიქსირებს Rust 1.97.1-ს |
| Python 3 `tomllib`-ით (3.11+) | Compose-ით დაყენება | `scripts/start.sh` მისი დახმარებით ამოწმებს გენერირებულ ფაილებს |
| `curl` | Compose-ით დაყენება | გამოიყენება სერვისების პასუხის მოსალოდნელად |
| Bun | Frontend-ის წყაროდან აწყობა | Compose-ის frontend იმიჯი Bun-ით კონტეინერის შიგნით იწყობა |
| PostgreSQL 16 | წყაროდან აწყობა | Compose-ის სტეკი `postgres:16` იმიჯს უშვებს |

## მეთოდი 1: Docker Compose (რეკომენდებული) {#method-1-docker-compose-recommended}

დააკლონეთ რეპოზიტორია და გაუშვით გაშვების სკრიპტი:

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

პირველი გაშვებისას სკრიპტი:

1. ქმნის `.env`-ს `.env.example`-დან შემთხვევითი `POSTGRES_PASSWORD`-ით. ამ ფაილს მხოლოდ `docker compose` და PostgreSQL-ის იმიჯი კითხულობენ.
2. აგენერირებს `config/sylvode.compose.toml`-ს (მას API და worker კითხულობენ) და `config/sylvode.compose.mcp.toml`-ს (მას MCP სერვერი კითხულობს) შემთხვევითი ლოკალური საწყისი საიდუმლოებებით, ისე, რომ მათ არ ბეჭდავს.
3. ამოწმებს ორივე ფაილს და `.env`-ს.
4. აწყობს release ბინარულებს და უშვებს `docker compose up -d --build`-ს.
5. ელოდება, სანამ API, MCP სერვერი და frontend არ უპასუხებენ, შემდეგ კი ბეჭდავს მათ URL-ებს.

გენერირებული ფაილები ნამდვილ საიდუმლოებებს შეიცავს: საწარმოო გამოყენებამდე შეცვალეთ საწყისი მნიშვნელობები და არასოდეს გააკეთოთ მათი commit.

Compose-ის ფაილი შემდეგ სერვისებს განსაზღვრავს:

| სერვისი | გამოქვეყნებული პორტი | აღწერა |
|---------|----------------|-------------|
| `postgres` | არცერთი (მხოლოდ compose-ის ქსელი) | PostgreSQL 16; მონაცემთა ბაზა და როლი `openpr` |
| `api` | `8081` (კონტეინერის პორტი `8080`) | REST API |
| `worker` | არცერთი | ფონური პროცესები |
| `mcp-server` | `8090` | MCP სერვერი, HTTP ტრანსპორტი |
| `frontend` | `3000` (კონტეინერის პორტი `80`) | ვებ-ინტერფეისი nginx-ზე; `/api`-ს API-ზე გადაამისამართებს |
| `webhook` | `9090`, მხოლოდ `connectors` პროფილით | არასავალდებულო [Sylvode Webhook](/ka/sylvode-webhook/) მიმღები |

პორტები `127.0.0.1`-ზე ქვეყნდება, თუ `SYLVODE_BIND_HOST` სხვას არ მიუთითებს; compose-ის ცვლადები იხილეთ [კონფიგურაციაში](../configuration/#docker-compose-variables).

შეამოწმეთ სერვისები:

```bash
docker compose ps
```

სკრიპტი ასევე იღებს ერთ-ერთ შემდეგ ოფციას:

| ოფცია | შედეგი |
|--------|--------|
| `--check-config` | აგენერირებს აკლებულ ფაილებს, ამოწმებს კონფიგურაციის ფაილებსა და `.env`-ს, შემდეგ კი ასრულებს მუშაობას ისე, რომ არაფერს უშვებს |
| `--pull` | აწყობამდე უშვებს `docker compose pull`-ს |
| `--no-build` | გამოტოვებს `cargo build`-ს და იყენებს `target/release`-ში უკვე არსებულ ბინარულებს (`api`, `worker`, `mcp-server`) |

::: warning პირველი ანგარიში
ვებ-ინტერფეისს რეგისტრაციის გვერდი არ აქვს. პირველი ანგარიში იქმნება `POST /api/v1/auth/register`-ით, სანამ მონაცემთა ბაზაში მომხმარებლები არ არის, და ის სისტემის ადმინისტრატორი ხდება. ეს გააკეთეთ მანამ, სანამ API სხვებისთვის ხელმისაწვდომი გახდება; იხილეთ [სწრაფი დაწყება](./quickstart).
:::

## მეთოდი 2: Podman

`scripts/start.sh` უშვებს `docker compose`-ს, ამიტომ Podman-ის ჰოსტზე უზრუნველყავით `docker` ბრძანება, რომელიც Podman-ს მართავს (მაგალითად, თავსებადობის პაკეტი `podman-docker`), compose-ის პროვაიდერთან ერთად. podman-compose-ის შემთხვევაში `SYLVODE_COMPOSE_STAGED=1`-ის დაყენებით სკრიპტი ერთხელ აწყობს, შემდეგ კი სერვისებს სათითაოდ, დამოკიდებულებების თანმიმდევრობით უშვებს:

```bash
SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh
```

::: tip DNS frontend-ის კონტეინერში
Frontend-ის nginx `api` სერვისს მოთხოვნის დროს ამოხსნის. მისი resolver კონტეინერის გაშვებისას იწერება კონტეინერის საკუთარი `/etc/resolv.conf`-იდან, ამიტომ ის Docker-სა და Podman-ის ქსელებზე იმიჯის რედაქტირების გარეშე მუშაობს.
:::

Rootless Podman-ის პირობებში `scripts/start.sh` გაფრთხილებას გამოიტანს, თუ `./uploads` კონტეინერის შიგნით uid 1000-ს არ ეკუთვნის, და დაბეჭდავს `podman unshare chown` ბრძანებას, რომელიც ამას ასწორებს.

## მეთოდი 3: წყაროდან აწყობა

### Backend

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
cargo build --workspace --release
```

ბინარული ფაილები თავსდება `target/release/`-ში:

- `api` -- REST API სერვერი
- `worker` -- ფონური worker
- `mcp-server` -- MCP სერვერი (და CLI-ის ძველი სახელი)
- `sylvode` -- ბრძანების ხაზის ინსტრუმენტი
- `list-tools` -- ბეჭდავს MCP ინსტრუმენტების რეესტრს

### მონაცემთა ბაზა

`scripts/dev-up.sh` უშვებს მხოლოდ compose-ის PostgreSQL სერვისს და აქვეყნებს მას `127.0.0.1:5432`-ზე. ასევე შეგიძლიათ გამოიყენოთ საკუთარი PostgreSQL 16 მონაცემთა ბაზითა და როლით, სახელად `openpr`.

`migrations/`-ში არსებული SQL ფაილები API-ს ბინარულშია ჩაკომპილირებული, და API გაშვებისას თანმიმდევრობით იყენებს ყველა მათგანს, რომელიც ჯერ არ არის გამოყენებული. ხელით მიგრაციის ნაბიჯი საჭირო არ არის.

### კონფიგურაცია

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

მიუთითეთ სულ მცირე `database.url` და `auth.jwt_secret` API-სა და worker-ისთვის, და `[mcp]` სექცია MCP სერვერისთვის. ჰოსტზე გაშვებული პროცესი PostgreSQL-ს გამოქვეყნებული პორტით უკავშირდება, ამიტომ `database.url`-ში უნდა იყოს `localhost` და არა compose-ის ჰოსტის სახელი `postgres`. იხილეთ [კონფიგურაციის ცნობარი](../configuration/).

### Frontend

```bash
cd frontend
bun install
bun run build
```

აწყობის შედეგი არის სტატიკური ერთგვერდიანი აპლიკაცია `frontend/build/`-ში. მოემსახურეთ მას ვებ-სერვერით, რომელიც `/api`-ს ასევე API-ზე გადაამისამართებს, როგორც ამას თანმხლები `frontend/nginx.conf` აკეთებს.

### სერვისების გაშვება

```bash
# Terminal 1: API server (listens on server.bind_addr, default 0.0.0.0:8081)
./target/release/api --config config/sylvode.toml

# Terminal 2: worker
./target/release/worker --config config/sylvode.toml

# Terminal 3: MCP server over HTTP (default bind address 127.0.0.1:8090)
./target/release/mcp-server serve --config config/sylvode.toml --transport http
```

`--config` არასავალდებულოა: ყოველი ბინარული ეძებს `config/sylvode.toml`-ს თავისი სამუშაო დირექტორიის მიმართ.

## ინსტალაციის შემოწმება

```bash
# API health check
curl http://localhost:8081/health

# MCP server health check (the only MCP path that needs no bot token)
curl http://localhost:8090/health

# Frontend
curl -s http://localhost:3000 | head -5
```

შემდეგ ბრაუზერში გახსენით `http://localhost:3000`.

## დეინსტალაცია

### Docker Compose

```bash
cd sylvode
bash scripts/stop.sh     # docker compose down
bash scripts/clean.sh    # docker compose down -v: also deletes the database volume, asks for confirmation
```

### წყაროდან აწყობა

```bash
# Stop the running processes, then remove the build output
cargo clean
```

## შემდეგი ნაბიჯები

- [სწრაფი დაწყება](./quickstart) -- შექმენით პირველი ადმინისტრატორი, სამუშაო სივრცე და პროექტი
- [Docker-ით განთავსება](../deployment/docker) -- Compose-ის სტეკი დეტალურად
- [საწარმოო განთავსება](../deployment/production) -- Reverse proxy, საიდუმლოებები და სარეზერვო ასლები
