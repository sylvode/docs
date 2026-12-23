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
| Rust toolchain | Compose-ით დაყენება და წყაროდან აწყობა | `scripts/start.sh` ჰოსტზე უშვებს `cargo build --workspace --release`-ს, `Dockerfile.prebuilt` კი ამ ბინარულებს იმიჯებში აკოპირებს. `rust-toolchain.toml` აფიქსირებს Rust 1.100.1-ს |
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
| `webhook` | `9090`, მხოლოდ `connectors` პროფილით | არასავალდებულო Sylvode Webhook მიმღები |

პორტები `127.0.0.1`-ზე ქვეყნდება, თუ `SYLVODE_BIND_HOST` სხვას არ მიუთითებს; compose-ის ცვლადები იხილეთ [კონფიგურაციაში](/ka/sylvode/configuration/#docker-compose-variables).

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
ვებ-ინტერფეისს რეგისტრაციის გვერდი არ აქვს. პირველი ანგარიში იქმნება `POST /api/v1/auth/register`-ით, სანამ მონაცემთა ბაზაში მომხმარებლები არ არის, და ის სისტემის ადმინისტრატორი ხდება. ეს გააკეთეთ მანამ, სანამ API სხვებისთვის ხელმისაწვდომი გახდება; იხილეთ [სწრაფი დაწყება](#quickstart).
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

მიუთითეთ სულ მცირე `database.url` და `auth.jwt_secret` API-სა და worker-ისთვის, და `[mcp]` სექცია MCP სერვერისთვის. ჰოსტზე გაშვებული პროცესი PostgreSQL-ს გამოქვეყნებული პორტით უკავშირდება, ამიტომ `database.url`-ში უნდა იყოს `localhost` და არა compose-ის ჰოსტის სახელი `postgres`. იხილეთ [კონფიგურაციის ცნობარი](/ka/sylvode/configuration/).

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

- [სწრაფი დაწყება](#quickstart) -- შექმენით პირველი ადმინისტრატორი, სამუშაო სივრცე და პროექტი
- [Docker-ით განთავსება](/ka/sylvode/deployment/#docker) -- Compose-ის სტეკი დეტალურად
- [საწარმოო განთავსება](/ka/sylvode/deployment/#production) -- Reverse proxy, საიდუმლოებები და სარეზერვო ასლები

---

## სწრაფი დაწყება {#quickstart}

ეს სახელმძღვანელო გაგაცნობთ Sylvode-ს გაშვებასა და თქვენი პირველი სამუშაო სივრცის, პროექტისა და issue-ების შექმნას. იგულისხმება, რომ [ინსტალაცია](/ka/sylvode/getting-started/installation) Docker Compose-ით უკვე დაასრულეთ, ასე რომ API გამოქვეყნებულია `http://localhost:8081`-ზე, ვებ-ინტერფეისი კი `http://localhost:3000`-ზე.

### ნაბიჯი 1: Sylvode-ს გაშვება

რეპოზიტორიის დირექტორიიდან:

```bash
bash scripts/start.sh
```

სკრიპტი ელოდება, სანამ API, MCP სერვერი და frontend არ უპასუხებენ, შემდეგ კი ბეჭდავს სერვისების URL-ებს და `docker compose ps`-ის გამონატანს. სერვისების ხელახლა შემოწმება ნებისმიერ დროს შეგიძლიათ:

```bash
docker compose ps
```

### ნაბიჯი 2: პირველი ადმინისტრატორის შექმნა

ვებ-ინტერფეისს აქვს შესვლის გვერდი, მაგრამ არა რეგისტრაციის გვერდი. სანამ მონაცემთა ბაზაში საერთოდ არ არის მომხმარებლები, `POST /api/v1/auth/register` ქმნის პირველ ანგარიშს ავთენტიფიკაციის გარეშე და ანიჭებს მას სისტემურ როლს `admin`:

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "name": "Admin",
    "password": "a-long-password"
  }'
```

`email`, `name` და `password` სავალდებულოა, პაროლი კი სულ მცირე 8 სიმბოლოსგან უნდა შედგებოდეს.

::: warning ღიაა მხოლოდ პირველი ანგარიში
როგორც კი ერთი მომხმარებელი მაინც არსებობს, იგივე endpoint მოითხოვს სისტემის ადმინისტრატორის bearer ტოკენს და ქმნის ჩვეულებრივ `user` ანგარიშებს. პირველი ანგარიში შექმენით მანამ, სანამ API სხვისთვის ხელმისაწვდომი გახდება. შემდგომ ანგარიშებს ადმინისტრატორები ვებ-ინტერფეისში ქმნიან, განყოფილებაში **Admin → Users**.
:::

თუ ნაცვლად ამისა მონაცემებით შევსებული დემო გსურთ, `scripts/bootstrap-restaurant-demo.sh` ქმნის დემო ანგარიშს, სამუშაო სივრცეს, `restaurant_ordering_default` პროექტს სანიმუშო ჩანაწერებით და სამუშაო სივრცის ბოტ-ტოკენს. ის უარს ამბობს არალოკალურ API URL-ებზე, თუ არ არის დაყენებული `OPENPR_DEMO_ALLOW_REMOTE=1`.

### ნაბიჯი 3: შესვლა და სამუშაო სივრცის შექმნა

გახსენით `http://localhost:3000`, შედით ნაბიჯი 2-ის ანგარიშით და შექმენით სამუშაო სივრცე:

1. გახსენით **Workspace** და აირჩიეთ სამუშაო სივრცის შექმნა.
2. შეიყვანეთ სახელი. Slug სახელიდან გენერირდება და მისი რედაქტირება შესაძლებელია.
3. დაადასტურეთ.

სამუშაო სივრცე არის უმაღლესი დონის კონტეინერი პროექტების, წევრების, ეტიკეტებისა და ბოტ-ტოკენებისთვის. მომხმარებელი, რომელიც მას ქმნის, მისი **owner** ხდება.

### ნაბიჯი 4: პროექტის შექმნა

სამუშაო სივრცის შიგნით შექმენით პროექტი:

1. შეიყვანეთ სახელი და პროექტის გასაღები (მაგალითად `API`). გასაღები შეიძლება შეიცავდეს მხოლოდ დიდ ლათინურ ასოებსა და ციფრებს.
2. აირჩიეთ პროექტის ტიპი.
3. დაადასტურეთ.

Issue-ის იდენტიფიკატორი აერთიანებს პროექტის გასაღებსა და პროექტის შიგნით მიმდევრობით ნომერს, მაგალითად `API-1`, `API-2`.

### ნაბიჯი 5: Issue-ების შექმნა

გახსენით პროექტი და შექმენით issue სათაურით და, სურვილისამებრ, აღწერით, მდგომარეობით, პრიორიტეტით, შემსრულებლითა და ვადით. Issue-ების შექმნა REST API-თაც შეიძლება:

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "title": "Set up CI pipeline",
    "state": "todo",
    "priority": "high"
  }'
```

`access_token`-ს აბრუნებს `POST /api/v1/auth/login` (იხილეთ [ავთენტიფიკაცია](/ka/sylvode/api/#authentication)). თუ `state` გამოტოვებულია, გამოიყენება პროექტის ნაგულისხმევი მდგომარეობა; თუ `priority` გამოტოვებულია, ის `medium`-ია.

### ნაბიჯი 6: Kanban-დაფის გამოყენება

გახსენით პროექტის **Board** ხედი. Issue-ები განლაგებულია სვეტებში, თითო სვეტი სამუშაო პროცესის თითო მდგომარეობისთვის. ჩაშენებული სამუშაო პროცესის შემთხვევაში ესენია:

| სვეტი | მდგომარეობა |
|--------|-------|
| Backlog | `backlog` |
| Todo | `todo` |
| In Progress | `in_progress` |
| Done | `done` |

პროექტებს შეუძლიათ ნაცვლად ამისა საკუთარი სამუშაო პროცესი გამოიყენონ; იხილეთ [სამუშაო პროცესის მდგომარეობები](/ka/sylvode/issues/#workflow).

### ნაბიჯი 7: გუნდის წევრების დამატება

წევრები არსებული მომხმარებლის ანგარიშებია. გახსენით **Workspace → Members**, მოძებნეთ მომხმარებელი, აირჩიეთ როლი და დაამატეთ.

| როლი | როგორ ენიჭება |
|------|--------------|
| `owner` | სამუშაო სივრცის შემქმნელი. Owner-ის როლის შეცვლა შეუძლებელია. |
| `admin` | აირჩევა წევრის დამატებისას ან რედაქტირებისას. ადმინისტრატორები მართავენ წევრებსა და სამუშაო სივრცის პარამეტრებს. |
| `member` | აირჩევა წევრის დამატებისას ან რედაქტირებისას. |

ზუსტი წესები იხილეთ გვერდზე [წევრები და ნებართვები](/ka/sylvode/workspace/#members).

### ნაბიჯი 8: AI ასისტენტის მიერთება (არასავალდებულო)

1. შექმენით ბოტ-ტოკენი MCP stdio ტრანსპორტისთვის. ბოტ-ტოკენი მიბმულია იმ ტრანსპორტზე, რომლითაც გამოიყენება, ვებ-ინტერფეისში შექმნილი ტოკენები კი REST-ის პირდაპირი გამოყენებისთვისაა, ამიტომ ეს ტოკენი შექმენით API-ით, როგორც სამუშაო სივრცის owner-მა ან admin-მა:

   ```bash
   curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <access_token>" \
     -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
   ```

   პასუხი დაუმუშავებელ `token`-ს ერთხელ შეიცავს; დააკოპირეთ ის.
2. ჩაწერეთ ტოკენი და სამუშაო სივრცის ID Sylvode-ს კონფიგურაციის ფაილის `[mcp]` სექციაში:

   ```toml
   [mcp]
   api_url = "http://localhost:8081"
   bot_token = "opr_your_token_here"
   workspace_id = "your-workspace-uuid"
   ```

3. მიუთითეთ თქვენს MCP კლიენტს `mcp-server` ბინარული ამ ფაილით. Claude Desktop-ისთვის:

   ```json
   {
     "mcpServers": {
       "sylvode": {
         "command": "/path/to/mcp-server",
         "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
       }
     }
   }
   ```

ბინარული `mcp-server` გარემოს ცვლადებს არ კითხულობს, ამიტომ `env` ბლოკი არ არის საჭირო; გამოიყენეთ აბსოლუტური გზა, რადგან სამუშაო დირექტორიას კლიენტი წყვეტს. ამის შემდეგ ასისტენტს შეუძლია პროექტების ჩამოთვლა, issue-ების შექმნა, sprint-ების მართვა და სხვა MCP ინსტრუმენტების გამოძახება. HTTP და SSE ტრანსპორტები იხილეთ გვერდზე [MCP სერვერი](/ka/sylvode/mcp-server/).

### რა არის შემდეგ?

- [სამუშაო სივრცის მართვა](/ka/sylvode/workspace/) -- სამუშაო სივრცეები, პროექტები და წევრები
- [Issue-ები და სამუშაო პროცესი](/ka/sylvode/issues/) -- Issue-ის ველები და მდგომარეობები
- [Sprint-ების დაგეგმვა](/ka/sylvode/issues/#sprints) -- Sprint-ები
- [მმართველობის ცენტრი](/ka/sylvode/governance/) -- წინადადებები, ხმის მიცემა და ნდობის ქულები
- [API ცნობარი](/ka/sylvode/api/) -- REST API
- [MCP სერვერი](/ka/sylvode/mcp-server/) -- MCP ტრანსპორტები და ინსტრუმენტები
- [CLI](/ka/sylvode/cli/) -- ბრძანების ხაზის ინსტრუმენტი `sylvode`

---

## OpenPR-დან მიგრაცია {#migrating-from-openpr}

Sylvode-ს ადრე **OpenPR** ერქვა. პროდუქტს, მის ბრძანების ხაზის ინსტრუმენტს, კონფიგურაციის ფაილებს, compose-ის ცვლადებს, MCP რესურსების URI-ებს, რელიზის არქივებს, პროტოკოლის header-ებსა და თანმხლებ webhook სერვისს ახლა Sylvode-ს სახელი აქვთ. თქვენი მონაცემები არსად გადაადგილდება: REST API, MCP ინსტრუმენტების სახელები, მონაცემთა ბაზის ობიექტები და დანამატების ABI ინარჩუნებენ არსებულ იდენტიფიკატორებს, და მონაცემთა ბაზის ან მონაცემთა დირექტორიის გადარქმევა საჭირო არ არის.

### თავსებადობის პერიოდი

- ქვემოთ ჩამოთვლილი ყველა ძველი სახელი **აგრძელებს მუშაობას მთელი 1.x სერიის განმავლობაში** და გადის იმავე კოდის გზას, რასაც მისი ახალი სახელი.
- **v1.0**-დან დაწყებული, ძველი სახელის გამოყენება იწვევს **მოძველების გაფრთხილებას**, რომელშიც დასახელებულია ძველი სახელი, მისი ჩანაცვლება და წაშლის უადრესი ვერსია.
- ძველი სახელები წაიშლება **არა უადრეს v2.0-ისა**, და მხოლოდ ცალკე, მიღებული წაშლის გადაწყვეტილების შემდეგ. v1.0 არაფერს შლის.

სად ჩნდება გაფრთხილება:

| გამოყენებული ძველი სახელი | სად | გაფრთხილების ტექსტი |
|---|---|---|
| `mcp-server <command>` ნებისმიერი ბრძანებისთვის, გარდა `serve`-ისა | stderr, პროცესზე ერთხელ | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | არსად | სერვერის შესრულებადი ფაილის სახელი სერვისის სტაბილური ჭდეა და არცერთ ტრანსპორტზე არ იძლევა გაფრთხილებას. |
| `config/openpr.toml`, ნაპოვნი ნაგულისხმევი ძიებით | `warn` ჟურნალის ერთი ხაზი პროცესზე `api`-ში, `worker`-ში, `mcp-server`-სა და `sylvode`-ში | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `config/openpr.compose.toml` ან `config/openpr.compose.mcp.toml`, არჩეული `scripts/start.sh`-ის მიერ | stderr, ერთხელ თითო ფაილზე თითო გაშვებისას | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| `OPENPR_*` ან `MCP_SERVER_PORT` compose-ის ცვლადი, წაკითხული `scripts/start.sh`-ის მიერ | stderr, ერთხელ თითო ცვლადზე თითო გაშვებისას | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| `openpr://` MCP რესურსის URI | `resources/read`-ის შედეგი | `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}` `_meta.canonical_uri`-ის გვერდით, ყველა ტრანსპორტზე |

სანიმუშო ტექსტებში ნაჩვენებია ერთი ბრძანება, ფაილი ან ცვლადი; რეალურ ხაზში დასახელებულია ის, რომელიც თქვენ გამოიყენეთ. CLI-ის გაფრთხილებაში მხოლოდ ქვებრძანებების სახელები ჩნდება, არასოდეს არგუმენტების მნიშვნელობები. ცხადად მითითებული `--config config/openpr.toml` გაფრთხილებას არ იწვევს. `sylvode://`-ის წაკითხვა `_meta.deprecation`-ს არ შეიცავს, რესურსის შიგთავსი უცვლელია, ჩამონათვალის endpoint-ები კი მხოლოდ `sylvode://` URI-ებს აბრუნებენ.

გაფრთხილება არასოდეს ცვლის სტანდარტულ გამონატანს ან დასრულების კოდს, და გაფრთხილების დაბეჭდვის შეცდომა ბრძანებას არასოდეს აგდებს.

### რა გადაერქვა

#### პროდუქტის შესასვლელი წერტილები

| ძველი სახელი | ახალი სახელი |
|---|---|
| `mcp-server`, გამოყენებული როგორც CLI (`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | `sylvode` იმავე ბრძანებებით; სტანდარტული გამონატანი და დასრულების კოდები ორივე სახელით იდენტურია |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml` (ნაგულისხმევი ძიება) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` (compose-ის ცვლადები) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| `openpr://` MCP რესურსების URI-ები | `sylvode://` |
| `openpr-<target>` რელიზის არქივები | `sylvode-<target>` (არქივი `openpr-<target>` იგივე ბინარულებს შეიცავს) |
| რეპოზიტორია `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`; GitHub ძველ URL-ს გადაამისამართებს კლონირებისთვის, fetch-ისთვის და ვებ-ბმულებისთვის, ამიტომ არსებული კლონები აგრძელებენ მუშაობას. კლონის ახალ URL-ზე გადასაყვანად გაუშვით `git remote set-url origin https://github.com/sylvode/sylvode.git` |

ზემოთ ჩამოთვლილ compose-ის ცვლადებს მხოლოდ `docker compose` და `scripts/start.sh` კითხულობენ: `api`, `worker` და `mcp-server` საერთოდ არ კითხულობენ გარემოს ცვლადებს და ყველა პარამეტრს TOML კონფიგურაციის ფაილიდან იღებენ. აპლიკაციის პარამეტრები, რომლებსაც ძველი რელიზები გარემოს ცვლადებიდან იღებდნენ -- მაგალითად, მონაცემთა ბაზის URL, JWT საიდუმლო და MCP სერვერის API URL, ბოტ-ტოკენი და სამუშაო სივრცე -- ახლა ამ ფაილის გასაღებებია; იხილეთ [კონფიგურაციის ცნობარი](/ka/sylvode/configuration/).

Flow-ის ბრძანებები (`features`, `objects`, `collections`, `records`, `collab`, `deliveries`) არსებობს მხოლოდ `sylvode`-ში, ხოლო `serve` -- მხოლოდ `mcp-server`-ში.

#### Webhook სერვისი

| ძველი სახელი | ახალი სახელი |
|---|---|
| საჩვენებელი სახელი OpenPR Webhook | Sylvode Webhook |
| შესრულებადი ფაილი `openpr-webhook` | `sylvode-webhook` |
| იმიჯი `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook` (იგივე digest) |
| არქივი `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| შემომავალი ხელმოწერის header `X-OpenPR-Signature` | `X-Sylvode-Signature` (ან `X-Webhook-Signature`) |
| გარემოს ცვლადი `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| `RUST_LOG`-ის სამიზნე `openpr_webhook` | `sylvode_webhook` |
| სერვისი `openpr-webhook.service` / launch agent `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

webhook-ის თითოეული ძველი სახელი, გამოყენებისას, პროცესზე ერთ მოძველების ხაზს წერს stderr-ში. დეტალები იხილეთ გვერდზე Sylvode Webhook.

#### პროტოკოლის header-ები

| ზედაპირი | ახალი იდენტიფიკატორი | თავსებადობა |
|---|---|---|
| MCP-დან API-მდე მიკუთვნების header-ები | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | `mcp-server` მთელი 1.x-ის განმავლობაში იმავე მნიშვნელობებით აგზავნის `X-OpenPR-MCP-Tool`-სა და `X-OpenPR-MCP-Surface`-საც, ასე რომ ახალი `mcp-server` ძველ API-სთან მიკუთვნებას სწორად ახდენს; API იღებს ნებისმიერ ერთ ნაკრებს ცალკე. |
| დანართების პაკეტის ჩამოტვირთვის header-ები | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | API იმავე მნიშვნელობებით აბრუნებს `X-OpenPR-Attachment-Count`-სა და `X-OpenPR-Attachment-File-Count`-საც. |
| გამავალი webhook-ის `User-Agent` | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | ძველი ნიშანი კომენტარის ნაწილში რჩება. იხილეთ [ქცევის ცვლილება](#user-agent) ქვემოთ. |

### რა რჩება უცვლელი

ესენი სტაბილური იდენტიფიკატორებია. მათ არ გადაერქმევათ და მათი წაშლა დაგეგმილი არ არის:

- REST API-ს პრეფიქსი `/api/v1` და მისი სქემის იდენტიფიკატორები
- MCP ინსტრუმენტების სახელები და მათი შემავალი და გამავალი სქემები
- მონაცემთა ბაზის, როლის, ცხრილებისა და სვეტების სახელები და მიგრაციების ისტორია, მაგალითად `openpr` მონაცემთა ბაზა და როლი
- დანამატების ABI: `openpr_alloc`, `openpr_invoke`, `openpr_plugin_abi_version` და `openpr-plugin-v1.wit`
- ბოტ-ტოკენის პრეფიქსი `opr_`
- compose-ის სერვისების ჭდეები `api`, `worker`, `mcp-server` და `frontend`, და compose-ის ქსელის სახელი `openpr-network`
- სერვისის შესრულებადი ფაილი `mcp-server serve`
- `OPENPR_TEST_DATABASE_URL`, დეველოპმენტისა და CI-ის ცვლადი
- webhook-ის რეპოზიტორია `https://github.com/sylvode/sylvode`

### კონფლიქტის წესები

როცა ძველი და ახალი შემავალი მონაცემები ერთმანეთს არ ემთხვევა, Sylvode გამოცნობაზე უარს ამბობს:

- **ორივე კონფიგურაციის ფაილი არსებობს.** თუ არსებობს როგორც `config/sylvode.toml`, ისე `config/openpr.toml`, გაშვება ჩავარდება. სანამ ორივეს ინახავთ, ერთ-ერთის ცხადად ასარჩევად გადაეცით `--config <path>`.
- **კონფლიქტური compose-ის ცვლადები.** თუ `SYLVODE_*` ცვლადი და მისი ძველი შესატყვისი ორივე დაყენებულია სხვადასხვა მნიშვნელობით, `scripts/start.sh` შეცდომით ჩერდება. ტოლი მნიშვნელობები მისაღებია.
- **კონფლიქტური მიკუთვნების header-ები.** თუ ერთი ველის კანონიკური და ძველი header-ი, ან რომელიმე მათგანის განმეორებითი შემთხვევები, სხვადასხვა მნიშვნელობას შეიცავენ, API მოთხოვნას უარყოფს კონვერტის კოდით `401`, იმის ნაცვლად, რომ ერთ-ერთი აირჩიოს.
- **კონფლიქტური webhook-ის ხელმოწერის header-ები.** Sylvode Webhook მოთხოვნას `401`-ით უარყოფს, როცა მისი ხელმოწერის header-ები სხვადასხვა ხელმოწერას შეიცავენ, მაშინაც კი, თუ ერთ-ერთი მათგანი სწორია.
- **კონფლიქტური უსაფრთხო რეჟიმის ცვლადები.** Sylvode Webhook უარს ამბობს გაშვებაზე, როცა `SYLVODE_WEBHOOK_SAFE_MODE` და `OPENPR_WEBHOOK_SAFE_MODE` ერთმანეთს არ ემთხვევა.

### ქცევის ცვლილება: webhook-ის User-Agent {#user-agent}

`User-Agent` header-ს მხოლოდ ერთი მნიშვნელობა შეიძლება ჰქონდეს, ამიტომ მისი ორივე სახელით გაგზავნა შეუძლებელია. გამავალი webhook-ები ახლა აგზავნიან:

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

თითოეულ მიწოდების ჩანაწერთან შენახული `request_headers` იგივე მნიშვნელობას შეიცავს.

- მიმღებები, რომლებიც `OpenPR-Webhook/1.0`-ს header-ში **ნებისმიერ ადგილას** ეძებენ, მუშაობას აგრძელებენ.
- მიმღებები, რომლებიც header-ს `OpenPR-Webhook/1.0`-ს **ზუსტად** ადარებენ, ან ამოწმებენ, რომ ის **იწყება** `OpenPR-Webhook/`-ით, დამთხვევას შეწყვეტენ. გამგზავნის განახლებამდე განაახლეთ ისინი ისე, რომ `Sylvode-Webhook/`-იც მიიღონ.

### განახლების თანმიმდევრობა

1. შექმენით მონაცემთა ბაზისა და არსებული კონფიგურაციის სარეზერვო ასლი.
2. დააყენეთ ახალი ბინარულები. არსებული `mcp-server` გამოძახებები და ძველი კონფიგურაციის ფაილი მუშაობას აგრძელებენ; ისინი ახლა ზემოთ აღწერილ მოძველების გაფრთხილებებს ბეჭდავენ.
3. სკრიპტებში `mcp-server <command>` ჩაანაცვლეთ `sylvode <command>`-ით. გამონატანი და დასრულების კოდები იდენტურია.
4. დააკოპირეთ ძველი კონფიგურაცია Sylvode-ს ფაილის სახელით (მაგალითად, `config/openpr.toml` -- `config/sylvode.toml`-ში), შეადარეთ ისინი, შემდეგ კი ნაგულისხმევ ძიებაზე დაყრდნობამდე წაშალეთ ან დაარქივეთ ძველი ფაილი.
5. გადაიტანეთ compose-ის ცვლადები მათ `SYLVODE_*` სახელებზე ისე, რომ კონფლიქტური მნიშვნელობები არ განსაზღვროთ. მონაცემთა დირექტორიის ან მონაცემთა ბაზის გადარქმევა საჭირო არ არის.
6. განაახლეთ webhook-ის მიმღებები, რომლებიც `User-Agent`-ს ზუსტად ან პრეფიქსით ადარებენ.
7. MCP რესურსები წაიკითხეთ `sylvode://` URI-ებით.

წინა რელიზზე დაბრუნება უსაფრთხოა: ის ინარჩუნებს ყველა ძველ სახელს და უგულებელყოფს ახალ header-ებს, გაფრთხილებებსა და `_meta.deprecation`-ს.
