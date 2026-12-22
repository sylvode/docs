---
title: OpenPR-დან მიგრაცია
description: Sylvode-ს ადრე OpenPR ერქვა. ამ გვერდზე ჩამოთვლილია ყველა გადარქმეული სახელი, უცვლელად დარჩენილი სახელები, მოძველების გაფრთხილებები, კონფლიქტის წესები და განახლების თანმიმდევრობა.
---

# OpenPR-დან მიგრაცია

Sylvode-ს ადრე **OpenPR** ერქვა. პროდუქტს, მის ბრძანების ხაზის ინსტრუმენტს, კონფიგურაციის ფაილებს, compose-ის ცვლადებს, MCP რესურსების URI-ებს, რელიზის არქივებს, პროტოკოლის header-ებსა და თანმხლებ webhook სერვისს ახლა Sylvode-ს სახელი აქვთ. თქვენი მონაცემები არსად გადაადგილდება: REST API, MCP ინსტრუმენტების სახელები, მონაცემთა ბაზის ობიექტები და დანამატების ABI ინარჩუნებენ არსებულ იდენტიფიკატორებს, და მონაცემთა ბაზის ან მონაცემთა დირექტორიის გადარქმევა საჭირო არ არის.

## თავსებადობის პერიოდი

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

## რა გადაერქვა

### პროდუქტის შესასვლელი წერტილები

| ძველი სახელი | ახალი სახელი |
|---|---|
| `mcp-server`, გამოყენებული როგორც CLI (`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | `sylvode` იმავე ბრძანებებით; სტანდარტული გამონატანი და დასრულების კოდები ორივე სახელით იდენტურია |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml` (ნაგულისხმევი ძიება) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` (compose-ის ცვლადები) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| `openpr://` MCP რესურსების URI-ები | `sylvode://` |
| `openpr-<target>` რელიზის არქივები | `sylvode-<target>` (არქივი `openpr-<target>` იგივე ბინარულებს შეიცავს) |
| რეპოზიტორია `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`; GitHub ძველ URL-ს გადაამისამართებს კლონირებისთვის, fetch-ისთვის და ვებ-ბმულებისთვის, ამიტომ არსებული კლონები აგრძელებენ მუშაობას. კლონის ახალ URL-ზე გადასაყვანად გაუშვით `git remote set-url origin https://github.com/sylvode/sylvode.git` |

ზემოთ ჩამოთვლილ compose-ის ცვლადებს მხოლოდ `docker compose` და `scripts/start.sh` კითხულობენ: `api`, `worker` და `mcp-server` საერთოდ არ კითხულობენ გარემოს ცვლადებს და ყველა პარამეტრს TOML კონფიგურაციის ფაილიდან იღებენ. აპლიკაციის პარამეტრები, რომლებსაც ძველი რელიზები გარემოს ცვლადებიდან იღებდნენ -- მაგალითად, მონაცემთა ბაზის URL, JWT საიდუმლო და MCP სერვერის API URL, ბოტ-ტოკენი და სამუშაო სივრცე -- ახლა ამ ფაილის გასაღებებია; იხილეთ [კონფიგურაციის ცნობარი](../configuration/).

Flow-ის ბრძანებები (`features`, `objects`, `collections`, `records`, `collab`, `deliveries`) არსებობს მხოლოდ `sylvode`-ში, ხოლო `serve` -- მხოლოდ `mcp-server`-ში.

### Webhook სერვისი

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

webhook-ის თითოეული ძველი სახელი, გამოყენებისას, პროცესზე ერთ მოძველების ხაზს წერს stderr-ში. დეტალები იხილეთ გვერდზე [Sylvode Webhook](/ka/sylvode-webhook/).

### პროტოკოლის header-ები

| ზედაპირი | ახალი იდენტიფიკატორი | თავსებადობა |
|---|---|---|
| MCP-დან API-მდე მიკუთვნების header-ები | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | `mcp-server` მთელი 1.x-ის განმავლობაში იმავე მნიშვნელობებით აგზავნის `X-OpenPR-MCP-Tool`-სა და `X-OpenPR-MCP-Surface`-საც, ასე რომ ახალი `mcp-server` ძველ API-სთან მიკუთვნებას სწორად ახდენს; API იღებს ნებისმიერ ერთ ნაკრებს ცალკე. |
| დანართების პაკეტის ჩამოტვირთვის header-ები | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | API იმავე მნიშვნელობებით აბრუნებს `X-OpenPR-Attachment-Count`-სა და `X-OpenPR-Attachment-File-Count`-საც. |
| გამავალი webhook-ის `User-Agent` | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | ძველი ნიშანი კომენტარის ნაწილში რჩება. იხილეთ [ქცევის ცვლილება](#user-agent) ქვემოთ. |

## რა რჩება უცვლელი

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

## კონფლიქტის წესები

როცა ძველი და ახალი შემავალი მონაცემები ერთმანეთს არ ემთხვევა, Sylvode გამოცნობაზე უარს ამბობს:

- **ორივე კონფიგურაციის ფაილი არსებობს.** თუ არსებობს როგორც `config/sylvode.toml`, ისე `config/openpr.toml`, გაშვება ჩავარდება. სანამ ორივეს ინახავთ, ერთ-ერთის ცხადად ასარჩევად გადაეცით `--config <path>`.
- **კონფლიქტური compose-ის ცვლადები.** თუ `SYLVODE_*` ცვლადი და მისი ძველი შესატყვისი ორივე დაყენებულია სხვადასხვა მნიშვნელობით, `scripts/start.sh` შეცდომით ჩერდება. ტოლი მნიშვნელობები მისაღებია.
- **კონფლიქტური მიკუთვნების header-ები.** თუ ერთი ველის კანონიკური და ძველი header-ი, ან რომელიმე მათგანის განმეორებითი შემთხვევები, სხვადასხვა მნიშვნელობას შეიცავენ, API მოთხოვნას უარყოფს კონვერტის კოდით `401`, იმის ნაცვლად, რომ ერთ-ერთი აირჩიოს.
- **კონფლიქტური webhook-ის ხელმოწერის header-ები.** Sylvode Webhook მოთხოვნას `401`-ით უარყოფს, როცა მისი ხელმოწერის header-ები სხვადასხვა ხელმოწერას შეიცავენ, მაშინაც კი, თუ ერთ-ერთი მათგანი სწორია.
- **კონფლიქტური უსაფრთხო რეჟიმის ცვლადები.** Sylvode Webhook უარს ამბობს გაშვებაზე, როცა `SYLVODE_WEBHOOK_SAFE_MODE` და `OPENPR_WEBHOOK_SAFE_MODE` ერთმანეთს არ ემთხვევა.

## ქცევის ცვლილება: webhook-ის User-Agent {#user-agent}

`User-Agent` header-ს მხოლოდ ერთი მნიშვნელობა შეიძლება ჰქონდეს, ამიტომ მისი ორივე სახელით გაგზავნა შეუძლებელია. გამავალი webhook-ები ახლა აგზავნიან:

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

თითოეულ მიწოდების ჩანაწერთან შენახული `request_headers` იგივე მნიშვნელობას შეიცავს.

- მიმღებები, რომლებიც `OpenPR-Webhook/1.0`-ს header-ში **ნებისმიერ ადგილას** ეძებენ, მუშაობას აგრძელებენ.
- მიმღებები, რომლებიც header-ს `OpenPR-Webhook/1.0`-ს **ზუსტად** ადარებენ, ან ამოწმებენ, რომ ის **იწყება** `OpenPR-Webhook/`-ით, დამთხვევას შეწყვეტენ. გამგზავნის განახლებამდე განაახლეთ ისინი ისე, რომ `Sylvode-Webhook/`-იც მიიღონ.

## განახლების თანმიმდევრობა

1. შექმენით მონაცემთა ბაზისა და არსებული კონფიგურაციის სარეზერვო ასლი.
2. დააყენეთ ახალი ბინარულები. არსებული `mcp-server` გამოძახებები და ძველი კონფიგურაციის ფაილი მუშაობას აგრძელებენ; ისინი ახლა ზემოთ აღწერილ მოძველების გაფრთხილებებს ბეჭდავენ.
3. სკრიპტებში `mcp-server <command>` ჩაანაცვლეთ `sylvode <command>`-ით. გამონატანი და დასრულების კოდები იდენტურია.
4. დააკოპირეთ ძველი კონფიგურაცია Sylvode-ს ფაილის სახელით (მაგალითად, `config/openpr.toml` -- `config/sylvode.toml`-ში), შეადარეთ ისინი, შემდეგ კი ნაგულისხმევ ძიებაზე დაყრდნობამდე წაშალეთ ან დაარქივეთ ძველი ფაილი.
5. გადაიტანეთ compose-ის ცვლადები მათ `SYLVODE_*` სახელებზე ისე, რომ კონფლიქტური მნიშვნელობები არ განსაზღვროთ. მონაცემთა დირექტორიის ან მონაცემთა ბაზის გადარქმევა საჭირო არ არის.
6. განაახლეთ webhook-ის მიმღებები, რომლებიც `User-Agent`-ს ზუსტად ან პრეფიქსით ადარებენ.
7. MCP რესურსები წაიკითხეთ `sylvode://` URI-ებით.

წინა რელიზზე დაბრუნება უსაფრთხოა: ის ინარჩუნებს ყველა ძველ სახელს და უგულებელყოფს ახალ header-ებს, გაფრთხილებებსა და `_meta.deprecation`-ს.
