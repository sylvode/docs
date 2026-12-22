---
title: კონფიგურაციის ცნობარი
description: Sylvode ყველა პარამეტრს ერთი TOML ფაილიდან (config/sylvode.toml) კითხულობს და გარემოს ცვლადებს არ იყენებს. ცნობარი ყველა სექციის, compose-ის ფაილების, compose-ის ცვლადებისა და ჟურნალირების შესახებ.
---
# კონფიგურაციის ცნობარი

**ერთი TOML ფაილი, გარემოს ცვლადების გარეშე.** ბინარული ფაილები `api`, `worker`, `mcp-server` და `sylvode` ყველა პარამეტრს ერთი კონფიგურაციის ფაილიდან კითხულობენ და საერთოდ არცერთ გარემოს ცვლადს არ იყენებენ.

- გზა აიღება `--config <PATH>`-იდან და ნაგულისხმევად არის `config/sylvode.toml`, პროცესის სამუშაო დირექტორიის მიმართ.
- ძველი `config/openpr.toml` გამოიყენება, როცა ახალი ფაილი არ არსებობს, მოძველების გაფრთხილებით. თუ ორივე არსებობს, გაშვება ჩავარდება, სანამ `--config` ერთ-ერთს არ აირჩევს.
- ფაილის არარსებობა გაშვების შეცდომაა. ბინარულები არასოდეს იგონებენ მონაცემთა ბაზის URL-ს ან ხელმოწერის გასაღებს.
- უცნობი გასაღებები უარყოფილია, ამიტომ არასწორად დაწერილი პარამეტრი გაშვებას აგდებს, ნაცვლად იმისა, რომ უგულებელყოფილი იყოს.
- ყოველი არსებული მნიშვნელობის ფორმა გაშვებისას მოწმდება; უნდა არსებობდეს თუ არა სავალდებულო მნიშვნელობა, წყვეტს ბინარული, რომელსაც ის სჭირდება. ამიტომ მხოლოდ MCP-ის განთავსებას არც `[database]` და არც `[auth]` სექცია არ სჭირდება. ვალიდაცია ყველა პრობლემას ერთ შეცდომაში აღწერს.

რეპოზიტორიაში არსებული `config/sylvode.example.toml` კომენტარებიანი ცნობარია:

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

მნიშვნელობები, რომლებიც ჯერ კიდევ შეიცავს `replace_with_`-ს, ცარიელი სტრიქონები და გაუშლელი `${...}` შაბლონები უარყოფილია.

## სექციები

| სექცია | ვინ კითხულობს | გასაღებები (ნაგულისხმევი მნიშვნელობები ფრჩხილებში) |
|---------|---------|--------------------------------|
| `[server]` | api, worker | `app_name` (ბინარულის სახელი), `bind_addr` (თითოეული ბინარულის საკუთარი ნაგულისხმევი; API უსმენს `0.0.0.0:8081`-ს) |
| `[database]` | api, worker | `url` (**სავალდებულო**; სრული URL პაროლის ჩათვლით, ჟურნალში არასოდეს იწერება), `max_connections` (`20`), `min_connections` (`2`), `connect_timeout_seconds` (`5`), `idle_timeout_seconds` (`30`), `acquire_timeout_seconds` (`5`) |
| `[auth]` | api, worker | `jwt_secret` (**სავალდებულო**; სულ მცირე 16 სიმბოლო, რეკომენდებულია 64 hex სიმბოლო), `access_ttl_seconds` (`1296000`, 15 დღე), `refresh_ttl_seconds` (`1728000`, 20 დღე), `default_author_id` (არასავალდებულო; ნამდვილი, არანულოვანი მომხმარებლის UUID), `allow_insecure_cookies` (`false`; მიიღება მხოლოდ მაშინ, როცა `server.bind_addr` loopback მისამართია) |
| `[logging]` | ყველა | `filter` (`tracing` დირექტივები; ნაგულისხმევად `<service>=info,tower_http=info`), `format` -- `json` ან `text` (`json`), `output` -- `stderr` ან `stdout` (`stderr`) |
| `[storage]` | api, worker | `backend` -- `local` ან `s3` (`local`), `dir` (`./uploads`); `[storage.s3]` გასაღებებით `endpoint`, `bucket`, `region` (`us-east-1`), `access_key_id`, `secret_access_key`, `session_token`, სავალდებულოა მხოლოდ მაშინ, როცა `backend = "s3"` |
| `[audit]` | worker | `operation_log_retention_days` (`30`, დიაპაზონი `1`-დან `3650`-მდე) |
| `[migrations]` | api | `replay` (`false`), `continue_on_error` (`false`); მიგრაციების გამშვების საგანგებო გამოსავლები, რომლებიც შეგნებულად უნდა ჩაირთოს და შემდეგ ისევ გამოირთოს |
| `[outbound]` | api, worker | `allowed_hosts` -- `"host"` ან `"host:port"` სტრიქონების მასივი (`[]`), `allow_private` (`false`) |
| `[flow]` | api, worker | `dispatch_max_attempts` (`10`), `collab_allowed_origins` -- `scheme://host[:port]` origin-ების მასივი, რომლებსაც რეალურ დროში თანამშრომლობის სესიის გახსნის უფლება აქვთ (`[]`) |
| `[mcp]` | mcp-server, sylvode | `api_url` (`http://localhost:8081`), `bot_token` (`opr_` პრეფიქსი; **სავალდებულოა** stdio ტრანსპორტისა და CLI-ისთვის, `http` და `sse` მას არ იყენებენ), `workspace_id` (**სავალდებულო**; ნამდვილი, არანულოვანი UUID), `transport` -- `stdio`, `http` ან `sse` (`stdio`), `bind_addr` (`127.0.0.1:8090`) |

ხელმოწერის გასაღების გენერირება:

```bash
openssl rand -hex 32
```

`auth.jwt_secret`-ის როტაცია ყველა გაცემულ access და refresh ტოკენს აუქმებს.

::: warning გაუქმებული გასაღები
`mcp.auth_token`, MCP სერვერის ძველი საზიარო შემომავალი საიდუმლო, წაშლილია. ფაილი, რომელიც მას ჯერ კიდევ შეიცავს, გაშვებისას უარყოფილია: წაშალეთ ეს ხაზი. HTTP და SSE გამომძახებლები ახლა საკუთარი ბოტ-ტოკენით ავთენტიფიცირდებიან (იხილეთ [MCP სერვერი](/ka/sylvode/mcp-server/#authentication)).
:::

### მაგალითი: API და worker

```toml
[server]
bind_addr = "0.0.0.0:8081"

[database]
url = "postgres://openpr:<password>@localhost:5432/openpr"

[auth]
jwt_secret = "<64 hex characters>"

[logging]
format = "text"

[storage]
backend = "local"
dir = "./uploads"
```

### მაგალითი: მხოლოდ MCP სერვერი

მხოლოდ MCP-ის სრული კონფიგურაცია სამი ხაზისგან შედგება:

```toml
[mcp]
bot_token = "opr_..."
workspace_id = "..."
```

`mcp.api_url` ხელმისაწვდომი უნდა იყოს იქიდან, სადაც MCP სერვერი მუშაობს: `http://localhost:8081` ჰოსტიდან, `http://api:8080` compose-ის ქსელის შიგნიდან.

### გამავალი მოთხოვნები {#outbound-requests}

Webhook-ისა და AI ამოცანების მიწოდებები მოწმდება endpoint-ის კონფიგურირებისას და ხელახლა ყოველი მიწოდების წინ. Endpoint, რომლის ჰოსტი ამოიხსნება loopback, კერძო, link-local ან სხვაგვარად შიდა მისამართზე, უარყოფილია, გადამისამართებებს კი სისტემა არ მიჰყვება. `outbound.allowed_hosts` ჩამოთვლის გამონაკლისებს, რომლებიც სიტყვასიტყვით და რეგისტრისადმი არამგრძნობიარედ შედარდება; wildcard-ები, URL-ები და გზები გაშვებისას უარყოფილია. `outbound.allow_private = true` შემოწმებას თიშავს და განკუთვნილია მხოლოდ თქვენ მიერ კონტროლირებადი დახურული ქსელისთვის.

```toml
[outbound]
allowed_hosts = ["webhook:9090", "api:8080", "mcp-server:8090", "frontend:80"]
allow_private = false
```

## ბრძანების ხაზით გადაფარვა

კონფიგურაციის ფაილი პარამეტრების ერთადერთი წყაროა, თუმცა ბრძანების ხაზის რამდენიმე ალამი მას გადაფარავს:

| ბინარული | ალმები |
|--------|-------|
| `api` | `--config`, `--build-info` (ბეჭდავს აწყობის წარმომავლობას JSON-ად და ასრულებს მუშაობას) |
| `worker` | `--config`, `--concurrency` (ნაგულისხმევად `4`; პაკეტის ზომის მამრავლი თითო გამოკითხვაზე) |
| `mcp-server` | `--config`, `--api-url`, `--bot-token`, `--workspace-id`, `--format`; `serve` ამატებს `--transport`-ს, `--bind-addr`-ს |
| `sylvode` | `--config`, `--api-url`, `--bot-token`, `--format`; სამუშაო სივრცის ბრძანებები ამატებენ `--workspace-id`-ს |

ბრძანების ხაზით გადაცემული ტოკენი სხვა ლოკალური პროცესებისთვის წაკითხვადია; საიდუმლოებები ფაილში შეინახეთ.

## Docker Compose-ის ფაილები {#docker-compose-files}

`scripts/start.sh` compose-ის სტეკისთვის ორ კონფიგურაციის ფაილს აგენერირებს და თითოეულს მის კონტეინერებში მხოლოდ წასაკითხად ამონტაჟებს `/app/config/sylvode.toml`-ზე:

| ფაილი | სად მონტაჟდება | შიგთავსი |
|------|--------------|----------|
| `config/sylvode.compose.toml` | `api`, `worker` | `[server] bind_addr = "0.0.0.0:8080"`, `[database]`, რომელიც `postgres` სერვისზე მიუთითებს, შემთხვევითი `[auth] jwt_secret`, `[logging]`, `[storage] dir = "/app/uploads"`, `[migrations]`, `[outbound]` |
| `config/sylvode.compose.mcp.toml` | `mcp-server` | მხოლოდ `[logging]` და `[mcp]`, `api_url = "http://api:8080"`-ით; მონაცემთა ბაზის URL-ისა და ხელმოწერის გასაღების გარეშე |

ორივე ფაილი გენერირებულ საიდუმლოებებს შეიცავს. ისინი იწერება რეჟიმით `644`, რათა კონტეინერის მომხმარებელმა მათი წაკითხვა შეძლოს; ნაცვლად ამისა დაიცავით განთავსების დირექტორია და არასოდეს გააკეთოთ მათი commit.

Compose-ის ფაილი MCP სერვერს უშვებს `--transport http --bind-addr 0.0.0.0:8090`-ით, რაც ფაილს გადაფარავს.

`scripts/start.sh` სტეკის გაშვებამდე ორივე ფაილს მისთვის ცნობილი გასაღებების მიხედვით ამოწმებს (`bash scripts/start.sh --check-config` მხოლოდ ვალიდაციას უშვებს). მისი შემოწმება ჯერ არ იღებს `[flow]` სექციას ან `auth.allow_insecure_cookies`-ს, ამიტომ compose-ის ფაილი, რომელიც მათ იყენებს, ამ შემოწმებას ვერ გადის, მიუხედავად იმისა, რომ ბინარულები მათ იღებენ.

## Docker Compose-ის ცვლადები {#docker-compose-variables}

`.env`-ს მხოლოდ `docker compose` და PostgreSQL-ის იმიჯი კითხულობენ. ის აპლიკაციის კონფიგურაცია არ არის.

| ცვლადი | ნაგულისხმევი | დანიშნულება |
|----------|---------|---------|
| `POSTGRES_PASSWORD` | აგენერირებს `scripts/start.sh` | PostgreSQL-ის საწყისი პაროლი; უნდა ემთხვეოდეს `database.url`-ში არსებულ პაროლს |
| `SYLVODE_BIND_HOST` | `127.0.0.1` | ჰოსტის ინტერფეისი, რომელზეც პორტები ქვეყნდება |
| `SYLVODE_API_PORT` | `8081` | API-ს გამოქვეყნებული პორტი (კონტეინერის პორტი `8080`) |
| `SYLVODE_FRONTEND_PORT` | `3000` | Frontend-ის გამოქვეყნებული პორტი (კონტეინერის პორტი `80`) |
| `SYLVODE_MCP_PORT` | `8090` | MCP-ის გამოქვეყნებული პორტი |
| `SYLVODE_RUNTIME_BASE` | `debian:bookworm-slim`; `scripts/start.sh` მას Debian-ის ჰოსტს უსადაგებს | `Dockerfile.prebuilt`-ის გაშვების საბაზო იმიჯი; უნდა შეიცავდეს glibc-ს, სულ მცირე ჰოსტისაზე არანაკლებ ახალს |
| `SYLVODE_FRONTEND_DOCKERFILE` | `Dockerfile` | `Dockerfile.prebuilt` აწყობის ნაცვლად უკვე არსებულ `frontend/build`-ს ემსახურება |
| `SYLVODE_APP_CONFIG_PATH`, `SYLVODE_MCP_CONFIG_PATH` | `./config/sylvode.compose.toml`, `./config/sylvode.compose.mcp.toml` | დასამონტაჟებელი კონფიგურაციის ფაილები; მათ `scripts/start.sh` აყენებს |
| `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` | `9090`, `ghcr.io/sylvode/sylvode-webhook:latest`, `./config/sylvode-webhook.example.toml` | `connectors` პროფილის არასავალდებულო `webhook` სერვისი; ეს იმიჯის სახელი არსებობს 0.3.3-ის შემდეგ Sylvode Webhook-ის პირველი რელიზიდან, იხილეთ [Docker-ით განთავსება](/ka/sylvode/deployment/#webhook) |
| `SYLVODE_COMPOSE_STAGED` | `0` | `1` აიძულებს `scripts/start.sh`-ს სერვისები სათითაოდ გაუშვას (podman-compose-ისთვის) |

ძველ სახელებს `OPENPR_*` და `MCP_SERVER_PORT` `scripts/start.sh` ჯერ კიდევ კითხულობს, მოძველების გაფრთხილებით; იხილეთ [OpenPR-დან მიგრაცია](/ka/sylvode/getting-started/installation#migrating-from-openpr).

## ჟურნალირება

`[logging]` ანაცვლებს `RUST_LOG`-ს: დონე კონფიგურაციის ფაილის ნაწილია და არა გარემომცველი shell-ის.

```toml
[logging]
filter = "api=debug,tower_http=info,sea_orm=warn"
format = "text"
output = "stderr"
```

`filter` იღებს `tracing-subscriber` დირექტივებს და გაშვებისას მოწმდება. MCP სერვერის stdio ტრანსპორტი stdout-ს JSON-RPC-სთვის იყენებს, ამიტომ ის ჟურნალს ყოველთვის stderr-ში წერს და `output = "stdout"`-ს გადაფარულად აღნიშნავს.

## შემდეგი ნაბიჯები

- [Docker-ით განთავსება](/ka/sylvode/deployment/#docker) -- Compose-ის სტეკი
- [საწარმოო განთავსება](/ka/sylvode/deployment/#production) -- Reverse proxy, საიდუმლოებები და სარეზერვო ასლები
- [ინსტალაცია](/ka/sylvode/getting-started/installation) -- დაწყება
