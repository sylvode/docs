---
title: CLI ცნობარი
description: ბრძანების ხაზის ინსტრუმენტი sylvode -- Flow-ის ბრძანებები და სამუშაო სივრცის ბრძანებები, გლობალური ოფციები, კონფიგურაცია, გამონატანის ფორმატები და დასრულების კოდები -- და CLI mcp-server-ის ძველი სახელები.
---
# CLI ცნობარი

`sylvode` არის Sylvode-ს ბრძანების ხაზის ინსტრუმენტი. ის ბრძანებების ორ ოჯახს მოიცავს:

- **Flow-ის ბრძანებები** -- `features`, `objects`, `collections`, `records`, `collab`, `deliveries` -- Flow-ის ობიექტებისთვის, Collection-ებისთვის, ჩანაწერებისთვის და თანამშრომლობის დიაგნოსტიკისთვის.
- **სამუშაო სივრცის ბრძანებები** -- `projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools` -- პროექტებისთვის, issue-ებისთვის და სამუშაო სივრცის დანარჩენი ნაწილისთვის.

ყოველი ბრძანება გაშვებულ Sylvode API-ს უკავშირდება; CLI ლოკალურ მდგომარეობას არ ინახავს. `sylvode`-ს არ აქვს `serve` ბრძანება: MCP სერვერი ეშვება `mcp-server serve`-ით (იხილეთ [MCP სერვერი](/ka/sylvode/mcp-server/)).

## ინსტალაცია

`sylvode` არის Sylvode-ს რეპოზიტორიის `mcp-server` პაკეტის ბინარული:

```bash
cargo build --release -p mcp-server --bin sylvode
# -> target/release/sylvode
```

`cargo build --workspace --release` მას სხვა ბინარულებთან ერთად აწყობს.

## კონფიგურაცია

`sylvode` კითხულობს Sylvode-ს კონფიგურაციის ფაილის `[mcp]` სექციას და გარემოს ცვლადებს არ იყენებს:

```toml
[mcp]
api_url = "http://localhost:8081"        # default: http://localhost:8081
bot_token = "opr_your_token_here"        # required: the CLI always acts as this bot
workspace_id = "your-workspace-uuid"     # required
```

ფაილი არის `config/sylvode.toml` სამუშაო დირექტორიის მიმართ, თუ `--config` სხვას არ ასახელებს. ძველი `config/openpr.toml` გამოიყენება, როცა ახალი ფაილი არ არსებობს, stderr-ში მოძველების გაფრთხილებით; თუ ორივე არსებობს, ბრძანება ჩავარდება, სანამ `--config` ერთ-ერთს არ აირჩევს.

CLI თავის ტოკენს `cli` ტრანსპორტით წარადგენს, ბოტ-ტოკენი კი მხოლოდ იმ სატრანსპორტო ზედაპირზე მუშაობს, რომლისთვისაც შეიქმნა. შექმენით ტოკენი `POST /api/v1/workspaces/{workspace_id}/bots`-ით და `"transport_surface": "cli"`-ით; იხილეთ [ბოტ-ტოკენები](/ka/sylvode/workspace/#bot-tokens).

## გლობალური ოფციები

| ოფცია | აღწერა | ნაგულისხმევი |
|--------|-------------|---------|
| `--config <PATH>` | კონფიგურაციის ფაილი | `config/sylvode.toml` (სარეზერვოდ ძველი `config/openpr.toml`) |
| `--format <FORMAT>` | `json` (სტაბილური მანქანური კონტრაქტი) ან `table` (ადამიანისთვის განკუთვნილი ჩვენება) | `json` |
| `--api-url <API_URL>` | გადაფარავს `mcp.api_url`-ს | -- |
| `--bot-token <BOT_TOKEN>` | გადაფარავს `mcp.bot_token`-ს | -- |

სამუშაო სივრცის ბრძანებები ასევე იღებენ `--workspace-id <WORKSPACE_ID>`-ს, რომელიც `mcp.workspace_id`-ს გადაფარავს. ტოკენისთვის უპირატესობა მიანიჭეთ კონფიგურაციის ფაილს: `argv`-ში გადაცემული მნიშვნელობა სხვა ლოკალური პროცესებისთვის წაკითხვადია.

ბრძანების ოფციების სანახავად გაუშვით `sylvode <COMMAND> --help`. `sylvode`-ს არ აქვს `--version` ოფცია.

## გამონატანი და დასრულების კოდები

ორ ოჯახს გამონატანის განსხვავებული შეთანხმებები აქვს:

| | Flow-ის ბრძანებები | სამუშაო სივრცის ბრძანებები |
|---|---|---|
| `--format json` გამონატანი | კომპაქტური `sylvode.cli.v1` კონვერტი ველებით `schema_version`, `ok`, `command`, `data` ან `error`, და `request_id` | ინსტრუმენტის ტექსტი, როგორც ის MCP ინსტრუმენტების ფენით ბრუნდება (ლამაზად დაფორმატებული API კონვერტი), `sylvode.cli.v1` შეფუთვის გარეშე |
| შეცდომა | შეცდომის კონვერტი stdout-ზე | შეტყობინება stderr-ზე, stdout ცარიელია |
| დასრულების კოდები | სრული ცხრილი ქვემოთ | `0` წარმატება, `1` შეცდომა, `2` არასწორი არგუმენტები |
| სამუშაო სივრცის არჩევა | ბრძანების დონის `--workspace <ID>`, სადაც ბრძანებას ის სჭირდება | გლობალური `--workspace-id`, ნაგულისხმევად `mcp.workspace_id` |
| მოთხოვნის გზა | პირდაპირ REST API | MCP ინსტრუმენტების ფენის გავლით, მისი პროექტის პოლიტიკის შემოწმებებისა და ინსტრუმენტების აუდიტის ჩათვლით |

Flow-ის წარმატება და შეცდომა ასე გამოიყურება:

```json
{"schema_version":"sylvode.cli.v1","ok":true,"command":"objects.get","data":{},"request_id":"uuid"}
{"schema_version":"sylvode.cli.v1","ok":false,"command":"objects.get","error":{"code":"not_found","message":"...","recoverable":false,"details":{}},"request_id":"uuid"}
```

Flow-ის ბრძანებების დასრულების კოდები:

| კოდი | მნიშვნელობა |
|-----:|---------|
| 0 | წარმატება |
| 2 | არასწორი ლოკალური არგუმენტები, JSON ან ფაილი; მოთხოვნა არ გაგზავნილა |
| 3 | ავთენტიფიკაცია არ არის გავლილი |
| 4 | აკრძალულია, ან ფუნქცია თუ პოლიტიკა გამორთულია |
| 5 | ვერ მოიძებნა |
| 6 | მოძველებული ან კონფლიქტური მდგომარეობა; ხელახლა წაიკითხეთ და გაიმეორეთ |
| 7 | არასწორი პროტოკოლი ან დისტანციური მონაცემები |
| 8 | კვოტის, სიხშირის, ზომის ან სირთულის ლიმიტი |
| 9 | დროებითი შეცდომა (დაცლა, ქსელი, კონკურენცია); გამეორება უსაფრთხოა |
| 10 | შემოწმების ან მთლიანობის ბრძანება შესრულდა და შეუსაბამობა აღმოაჩინა |
| 11 | სერვერის მხრიდან მუდმივი უარყოფა; გამეორება არ დაეხმარება |

## სამუშაო სივრცის ბრძანებები

| ბრძანება | სინოფსისი |
|---------|----------|
| `projects list` | სამუშაო სივრცის ყველა პროექტის ჩამოთვლა |
| `projects get <ID>` | პროექტის მიღება UUID-ით |
| `projects create --key <KEY> --name <NAME> [--description <TEXT>]` | პროექტის შექმნა. გასაღები შეიძლება შეიცავდეს მხოლოდ დიდ ლათინურ ასოებსა და ციფრებს |
| `work-items list --project <PROJECT> [--state <STATE>]` | პროექტის სამუშაო ერთეულების ჩამოთვლა |
| `work-items get <ID>` | სამუშაო ერთეულის მიღება UUID-ით ან იდენტიფიკატორით (მაგალითად `PRX-42`) |
| `work-items create --project <PROJECT> --title <TITLE> [--state <STATE>] [--priority <PRIORITY>] [--description <TEXT>]` | სამუშაო ერთეულის შექმნა. `--state` ნაგულისხმევად `backlog`-ია, `--priority` -- `medium` |
| `work-items search --query <QUERY>` | სამუშაო ერთეულების ძიება |
| `work-items update <ID> [--state <STATE>] [--priority <PRIORITY>] [--title <TITLE>]` | სამუშაო ერთეულის განახლება |
| `comments list --work-item <WORK_ITEM>` | სამუშაო ერთეულის კომენტარების ჩამოთვლა |
| `comments create --work-item <WORK_ITEM> --content <CONTENT>` | კომენტარის შექმნა |
| `labels list [--project <PROJECT>]` | სამუშაო სივრცის ეტიკეტების, ან ერთი პროექტის ეტიკეტების ჩამოთვლა |
| `sprints list --project <PROJECT>` | პროექტის sprint-ების ჩამოთვლა |
| `search <QUERY>` | გლობალური ძიება სამუშაო სივრცეში |
| `files upload --file <FILE>` | ფაილის ატვირთვა დისკიდან |
| `operation-logs list [--bot-id <ID>] [--tool-name <NAME>] [--outcome <OUTCOME>] [--cursor <CURSOR>] [--limit <N>]` | ბოტების ოპერაციების ჩანაწერების ჩამოთვლა, მხოლოდ მეტამონაცემებით, უახლესიდან დაწყებული (`--limit` ნაგულისხმევად 50-ია) |
| `tools call --name <NAME> [--args-json <JSON>]` | ნებისმიერი MCP ინსტრუმენტის გამოძახება სახელით, არგუმენტების JSON ობიექტით (ნაგულისხმევად `{}`) |

`tools call` ყველა MCP ინსტრუმენტს აღწევს, ამიტომ ის ფარავს ყველაფერს, რასაც საკუთარი ქვებრძანება არ აქვს. ის გადის იმავე სქემის ვალიდაციას, პოლიტიკასა და აუდიტს, რასაც ინსტრუმენტის ნებისმიერი სხვა გამოძახება.

```bash
sylvode projects list --format table
sylvode projects create --key API --name "Backend API"
sylvode work-items create --project <project-uuid> --title "Fix login" --priority high
sylvode work-items get API-42
sylvode comments create --work-item <work-item-uuid> --content "Fixed in commit abc123"
sylvode files upload --file ./report.pdf
sylvode operation-logs list --outcome error --limit 50
sylvode tools call --name forms.list --args-json '{"project_id":"<project-uuid>"}'
```

## Flow-ის ბრძანებები

მდგომარეობის შემცვლელი ბრძანებები სავალდებულო `--idempotency-key`-ს იღებენ; იმავე გასაღებით ბრძანების გამეორება თავდაპირველ შედეგს იმეორებს, ნაცვლად იმისა, რომ ის ორჯერ გამოიყენოს.

| ბრძანება | სინოფსისი |
|---------|----------|
| `features flow get` | `--workspace <ID>`; `flow_enabled`-ის, `default_member_level`-ისა და `authz_epoch`-ის წაკითხვა |
| `features flow set` | `--workspace <ID> [--enabled <BOOL>] [--default-member-level <LEVEL>] --idempotency-key <K>`; მხოლოდ სამუშაო სივრცის ადმინისტრატორისთვის |
| `objects create` | `--workspace <ID> [--project <ID>] --type <TYPE> --title <TITLE> [--parent <ID>] [--embed-page <ID>] [--schema-file <FILE>] --idempotency-key <K>`; გვერდის, ნავიგატორის ან Collection-ის შექმნა |
| `objects get <ID>` | `[--at-seq <N>] [--render semantic-json\|markdown]` |
| `objects query` | `--workspace <ID> [--project <ID>] [--unprojected] [--type <TYPE>] [--query <Q>] [--cursor <C>] [--limit <N>]` |
| `objects history <ID>` | `[--before-seq <N>] [--limit <N>]` |
| `objects patch <ID>` | `--patch-file <FILE> [--expected-frontier <F>] --idempotency-key <K>` |
| `objects move <ID>` | `--parent <ID> [--after <ID>] [--expected-target-frontier <F>] [--confirm-self-lockout] --idempotency-key <K>` |
| `objects grants get <ID>` / `objects grants set <ID>` | `set`: `--grant <KIND:ID=LEVEL>...` `[--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects inheritance set <ID>` | `--inherit <BOOL> [--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects link <SOURCE> <TARGET>` / `objects unlink <SOURCE>` | `link`: `--kind <TYPE>`; `unlink`: `--relation <ID>`; ორივე `--idempotency-key <K>` |
| `objects reference <SOURCE>` / `objects unreference <SOURCE>` | `reference`: `--target-type <TYPE> --target <ID> [--display-file <FILE>]`; `unreference`: `--reference <ID>`; ორივე `--idempotency-key <K>` |
| `objects convert-preview <SOURCE>` | `--frontier <F> --to <TYPE> --mapping <FILE> --idempotency-key <K>` |
| `objects convert-commit` | `--preview <ID> --frontier <F> --schema-version <N> [--confirm] --idempotency-key <K>` |
| `objects convert-status <JOB>` / `objects convert-retry <JOB>` | `convert-retry`: `[--confirm] --idempotency-key <K>` |
| `objects diff <ID>` | `--from <SEQ> --to <SEQ> [--render semantic-json\|markdown]` |
| `objects relations <ID>` | `[--direction outgoing\|incoming\|both] [--kind <TYPE>] [--cursor <C>] [--limit <N>]` |
| `objects search` | `--workspace <ID> [--project <ID>] [--unprojected] --query <Q> [--type <TYPE>] [--freshness allow-stale\|require-current] [--cursor <C>] [--limit <N>]` |
| `objects export <ID>` | `--render <RENDER> [--at-seq <N>] [--wait] --idempotency-key <K>` |
| `collections describe <ID>` / `collections query <ID>` | `query`: `--query-file <FILE> [--cursor <C>]` |
| `records create` / `records patch <ID>` | `create`: `--collection <ID>`; ორივე `--values-file <FILE> [--body <BODY>] --idempotency-key <K>` |
| `collab status` | `--workspace <ID>`; სამუშაო სივრცის ჯანმრთელობის, ჩამორჩენისა და მთლიანობის შეჯამებები |
| `collab inspect <ID>` | ერთი ობიექტის დოკუმენტის მეტამონაცემები; არასოდეს დაუმუშავებელი ბაიტები |
| `collab verify <ID>` | `[--deep] [--expected-head <N>]` |
| `collab projection-lag` | `--workspace <ID> [--project <ID>] [--cursor <C>] [--limit <N>]` |
| `collab compact <ID>` / `collab rebuild-projection <ID>` | `--dry-run` ან `--execute`, `--expected-head <N> [--confirm <ID>] --idempotency-key <K>` |
| `collab export <ID>` | `--idempotency-key <K>`; ერთი ობიექტის პაკეტი ისტორიით |
| `collab export-workspace` | `--workspace <ID> [--include-history] --idempotency-key <K>` |
| `collab import-preview` | `--workspace <ID> --package <FILE> --mapping <FILE> --idempotency-key <K>` |
| `collab import-commit` | `--workspace <ID> --import <ID> --package-hash <H> --mapping-hash <H> --conflict-policy <P> [--confirm] --idempotency-key <K>` |
| `collab import-status` | `--workspace <ID> --import <ID> [--wait]` |
| `deliveries replay` | `--workspace <ID> --mode <MODE> --from <TIME> --to <TIME> [--event-type <E>] [--subscriber <S>] --dry-run\|--execute [--confirm] --idempotency-key <K>` |

თითოეული ბრძანების `--help` გამონატანი მისი არგუმენტების ავტორიტეტული სიაა.

## ძველი `mcp-server` CLI

შესრულებადი ფაილი `mcp-server` ჯერ კიდევ იღებს სამუშაო სივრცის ცხრა ბრძანებას -- იგივე ბრძანებების განსაზღვრებებითა და დამმუშავებლებით, რაც `sylvode`-ს აქვს, ბაიტ-ბაიტით იდენტური სტანდარტული გამონატანითა და დასრულების კოდებით -- და პროცესზე ერთ მოძველების ხაზს ბეჭდავს stderr-ში:

```
warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)
```

`mcp-server serve` გაფრთხილებას არ იძლევა. Flow-ის ბრძანებები არსებობს მხოლოდ `sylvode`-ში. CLI-ის ძველი სახელები Sylvode v2.0-მდე არ წაიშლება; იხილეთ [OpenPR-დან მიგრაცია](/ka/sylvode/getting-started/installation#migrating-from-openpr).

## სკრიპტის მაგალითი

```bash
# Machine-readable output for jq
sylvode work-items list --project <project-uuid> --state in_progress --format json

# A Flow command reports failures in its envelope and exit code
sylvode objects get <object-uuid>
echo "exit code: $?"
```

## იხილეთ ასევე

- [MCP სერვერი](/ka/sylvode/mcp-server/) -- MCP ინსტრუმენტები, რომლებსაც სამუშაო სივრცის ბრძანებები იძახებენ
- [კონფიგურაცია](/ka/sylvode/configuration/) -- `[mcp]` სექცია
- [API ცნობარი](/ka/sylvode/api/) -- REST API
