---
title: Sylvode მიმოხილვა
description: Sylvode არის ღია კოდის პროექტების მართვის პლატფორმა ჩაშენებული მმართველობით, უნივერსალური ბიზნეს-ფორმებით, WASM დანამატებით, Flow-ის ერთობლივი გვერდებითა და AI აგენტებისთვის განკუთვნილი MCP სერვერით. აგებულია Rust-ზე (Axum + SeaORM), SvelteKit-სა და PostgreSQL-ზე.
---
# Sylvode

> Sylvode-ს ადრე OpenPR ერქვა. გადარქმეული სახელები და თავსებადობის პერიოდი იხილეთ გვერდზე [OpenPR-დან მიგრაცია](/ka/sylvode/getting-started/installation#migrating-from-openpr).

**Sylvode** არის ღია კოდის, საკუთარ ინფრასტრუქტურაზე განსათავსებელი პროექტების მართვის პლატფორმა იმ გუნდებისთვის, რომლებსაც სჭირდებათ გამჭვირვალე მმართველობა, AI-ით გაძლიერებული სამუშაო პროცესები და საკუთარ პროექტის მონაცემებზე სრული კონტროლი. ის აერთიანებს issue-ების აღრიცხვას, sprint-ებს, kanban-დაფასა და მმართველობის ცენტრს -- წინადადებებს, ხმის მიცემას, ნდობის ქულებს, ვეტოსა და ესკალაციას -- უნივერსალურ ბიზნეს-ფორმების ძრავთან, WASM დანამატებთან და Flow-სთან, რომელიც გვერდების, ნავიგატორებისა და Collection-ების ერთობლივი სივრცეა.

Backend დაწერილია **Rust**-ზე (Axum + SeaORM), frontend -- **SvelteKit**-ზე, მონაცემები კი ინახება **PostgreSQL**-ში. Sylvode გთავაზობთ REST API-ს `/api/v1`-ის ქვეშ და ჩაშენებულ MCP სერვერს 189 ინსტრუმენტით სამ ტრანსპორტზე (HTTP, stdio, SSE), ასე რომ AI ასისტენტებს, როგორებიცაა Claude, Codex ან Cursor, შეუძლიათ მასში პირდაპირ იმუშაონ.

## რატომ Sylvode?

- **საკუთარი ჰოსტინგი და აუდიტირებადობა.** პროექტის მონაცემები თქვენს ინფრასტრუქტურაზე რჩება, მმართველობითი მოქმედებები კი აუდიტის ჟურნალში იწერება.
- **ჩაშენებული მმართველობა.** წინადადებები, ხმის მიცემის წესები, გადაწყვეტილებების ჩანაწერები, ნდობის ქულები, ვეტოები, ესკალაციები, გასაჩივრებები და ზეგავლენის მიმოხილვები ძირითადი მოდულებია REST endpoint-ებით.
- **AI-ზე ორიენტირებული.** სამუშაო სივრცის ბოტ-ტოკენები, AI მონაწილეები, AI ამოცანების განაწილება და MCP სერვერი აგენტებს საშუალებას აძლევს წაიკითხონ და ჩაწერონ იგივე მონაცემები, რასაც ადამიანები, და ბოტის ყოველი გამოძახება იმ ბოტს მიეწერება, რომელმაც ის განახორციელა.
- **ერთი კონფიგურაციის ფაილი.** ბინარული ფაილები `api`, `worker` და `mcp-server` ყველა პარამეტრს TOML ფაილიდან კითხულობენ და გარემოს ცვლადებს არ იყენებენ.

## ძირითადი შესაძლებლობები

| კატეგორია | შესაძლებლობები |
|----------|----------|
| **პროექტების მართვა** | სამუშაო სივრცეები, პროექტები, issue-ები (სამუშაო ერთეულები), kanban-დაფა, sprint-ები, ეტიკეტები, კომენტარები, ფაილების ატვირთვა, აქტივობის ლენტი, შეტყობინებები, ძიება |
| **მმართველობა** | წინადადებები, ხმის მიცემის წესები, გადაწყვეტილებების ჩანაწერები, ვეტო და ესკალაცია, ნდობის ქულები და გასაჩივრებები, წინადადებების შაბლონები, ზეგავლენის მიმოხილვები, აუდიტის ჟურნალები |
| **ბიზნეს-მონაცემები** | უნივერსალური ფორმები ჩანაწერებით, ხედებით, ნებართვებით, იმპორტ/ექსპორტითა და დანართებით; პროექტის ტიპები და სცენარების შაბლონები; WASM დანამატები |
| **Flow** | ერთობლივი გვერდები, ნავიგატორები და Collection-ები ჩანაწერებით, ჩართვა ხდება სამუშაო სივრცის დონეზე |
| **AI ინტეგრაცია** | სამუშაო სივრცის ბოტ-ტოკენები (`opr_` პრეფიქსი), AI მონაწილეები, AI ამოცანები, MCP სერვერი (189 ინსტრუმენტი, 3 ტრანსპორტი), HMAC-ით ხელმოწერილი webhook-ები |
| **ავთენტიფიკაცია** | JWT access და refresh ტოკენები, ბოტ-ტოკენები, სისტემური როლები (`admin`, `user`), სამუშაო სივრცის როლები (`owner`, `admin`, `member`) |
| **განთავსება** | Docker Compose ან Podman, PostgreSQL 16, ნებისმიერი reverse proxy frontend-ის წინ |

## არქიტექტურა

```mermaid
graph TB
    subgraph Client["Clients"]
        BROWSER["Browser"]
        AI["AI assistants<br/>Claude / Codex / Cursor"]
        CLI["sylvode CLI / scripts"]
    end

    subgraph Frontend["frontend (published :3000)"]
        SVELTE["SvelteKit SPA on nginx<br/>proxies /api to the API"]
    end

    subgraph Backend["Backend services"]
        API["api (published :8081)<br/>Rust · Axum · SeaORM"]
        MCP["mcp-server (published :8090)<br/>HTTP · stdio · SSE"]
        WORKER["worker<br/>background pipelines"]
    end

    subgraph Data["Data"]
        PG["PostgreSQL 16"]
        FS["Upload storage<br/>local directory or S3"]
    end

    BROWSER --> SVELTE
    AI --> MCP
    CLI --> API

    SVELTE --> API
    MCP --> API
    WORKER --> PG

    API --> PG
    API --> FS
```

ნაჩვენები პორტები ის ჰოსტის პორტებია, რომლებსაც თანმხლები `docker-compose.yml` ნაგულისხმევად `127.0.0.1`-ზე აქვეყნებს. CLI `sylvode` Flow-ის ბრძანებებისთვის API-ს პირდაპირ უკავშირდება, სამუშაო სივრცის ბრძანებებისთვის კი -- MCP ინსტრუმენტების ფენის მეშვეობით.

## ტექნოლოგიური სტეკი

| ფენა | ტექნოლოგია |
|-------|-----------|
| **Backend** | Rust (edition 2024), Axum, SeaORM, PostgreSQL 16 |
| **Frontend** | SvelteKit 2, Svelte 5, Tailwind CSS 4, აწყობილი Bun-ით |
| **MCP** | JSON-RPC 2.0 HTTP-ზე, stdio-სა და SSE-ზე |
| **ავთენტიფიკაცია** | JWT (access + refresh) და სამუშაო სივრცის ბოტ-ტოკენები (`opr_`) |
| **განთავსება** | Docker Compose ან Podman, nginx frontend-ის იმიჯში |

## სწრაფი დაწყება

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

`scripts/start.sh` პირველი გაშვებისას აგენერირებს კონფიგურაციის ფაილებს, აწყობს release ბინარულებს და სტეკს `docker compose`-ით უშვებს. როგორც კი ის შეგატყობინებთ, რომ ყველა სერვისი პასუხობს, ისინი ხელმისაწვდომია მისამართებზე:

- Frontend: `http://localhost:3000`
- API: `http://localhost:8081`
- MCP სერვერი: `http://localhost:8090`

ვებ-ინტერფეისს რეგისტრაციის გვერდი არ აქვს. პირველი ანგარიში, რომელიც სისტემის ადმინისტრატორი ხდება, შექმენით API-ით, როგორც ეს [სწრაფ დაწყებაშია](/ka/sylvode/getting-started/installation#quickstart) ნაჩვენები.

განთავსების ყველა მეთოდი იხილეთ [ინსტალაციის სახელმძღვანელოში](/ka/sylvode/getting-started/installation).

## დოკუმენტაციის განყოფილებები

| განყოფილება | აღწერა |
|---------|-------------|
| [ინსტალაცია](/ka/sylvode/getting-started/installation) | Docker Compose, Podman და წყაროდან აწყობა |
| [სწრაფი დაწყება](/ka/sylvode/getting-started/installation#quickstart) | პირველი ადმინისტრატორი, სამუშაო სივრცე, პროექტი და issue-ები |
| [OpenPR-დან მიგრაცია](/ka/sylvode/getting-started/installation#migrating-from-openpr) | გადარქმეული სახელები, თავსებადობის პერიოდი და განახლების ნაბიჯები |
| [სამუშაო სივრცის მართვა](/ka/sylvode/workspace/) | სამუშაო სივრცეები, პროექტები, წევრები და ბოტ-ტოკენები |
| [Issue-ები და აღრიცხვა](/ka/sylvode/issues/) | Issue-ები, სამუშაო პროცესის მდგომარეობები, sprint-ები და ეტიკეტები |
| [მმართველობის ცენტრი](/ka/sylvode/governance/) | წინადადებები, ხმის მიცემა, გადაწყვეტილებები და ნდობის ქულები |
| [REST API](/ka/sylvode/api/) | ავთენტიფიკაცია, endpoint-ები და პასუხის ფორმატი |
| [MCP სერვერი](/ka/sylvode/mcp-server/) | ტრანსპორტები, ავთენტიფიკაცია, ინსტრუმენტები და რესურსები |
| [CLI](/ka/sylvode/cli/) | ბრძანების ხაზის ინსტრუმენტი `sylvode` |
| [კონფიგურაცია](/ka/sylvode/configuration/) | TOML კონფიგურაციის ფაილი |
| [განთავსება](/ka/sylvode/deployment/#docker) | Docker და საწარმოო განთავსება |
| [პრობლემების მოგვარება](/ka/sylvode/troubleshooting/) | გავრცელებული პრობლემები და გადაწყვეტები |

## დაკავშირებული პროექტები

| რეპოზიტორია | აღწერა |
|------------|-------------|
| [sylvode](https://github.com/sylvode/sylvode) | Sylvode-ს ძირითადი პლატფორმა (ეს პროექტი) |
| [openpr-webhook](https://github.com/sylvode/sylvode) | Sylvode Webhook, მიმღები, რომელიც Sylvode-ს webhook მიწოდებებს აგენტებზე ანაწილებს |
| [prx](https://github.com/sylvode/prx) | AI ასისტენტის ფრეიმვორკი |
| [memory](https://github.com/sylvode/memory) | ლოკალურზე ორიენტირებული MCP მეხსიერება კოდირების აგენტებისთვის |

## ინფორმაცია პროექტზე

- **ლიცენზია:** MIT OR Apache-2.0
- **ენა:** Rust (edition 2024)
- **რეპოზიტორია:** [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)
- **Rust toolchain:** `rust-toolchain.toml`-ით დაფიქსირებულია 1.100.1-ზე
- **Frontend:** SvelteKit, აწყობილი Bun-ით
