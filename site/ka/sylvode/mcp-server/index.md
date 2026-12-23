---
title: MCP სერვერი
description: Sylvode-ს MCP სერვერი HTTP-ზე, stdio-სა და SSE-ზე გთავაზობთ 189 ინსტრუმენტს, 4 სტატიკურ რესურსსა და 22 რესურსის შაბლონს. ყოველი HTTP და SSE მოთხოვნა გამომძახებლის საკუთარი სამუშაო სივრცის ბოტის სახელით სრულდება.
---
# MCP სერვერი

Sylvode მოიცავს ჩაშენებულ **MCP (Model Context Protocol) სერვერს**, რომელიც AI ასისტენტებს საშუალებას აძლევს იმუშაონ პროექტებთან, issue-ებთან, sprint-ებთან, ეტიკეტებთან, კომენტარებთან, წინადადებებთან, ფორმებთან, დანამატებთან, Flow-ის ობიექტებთან და სხვა. ის გთავაზობთ **189 ინსტრუმენტს**; რაოდენობა და დალაგებული ინსტრუმენტების სახელების ჰეში დაფიქსირებულია `apps/mcp-server/tool-registry-baseline.json`-ში და მოწმდება მოქმედი რეესტრის მიმართ.

სერვერი არის ბინარული `mcp-server`, გაშვებული `serve`-ით. მას არ აქვს მონაცემთა ბაზასთან კავშირი და ხელმოწერის გასაღები: ის ყოველ გამოძახებას Sylvode API-ს გადასცემს.

## ტრანსპორტები

| ტრანსპორტი | ბრძანება | Endpoint-ები |
|-----------|---------|-----------|
| **HTTP** | `mcp-server serve --transport http` | `POST /mcp/rpc`, `GET /sse`, `POST /messages`, `GET /health` |
| **stdio** | `mcp-server serve --transport stdio` | JSON-RPC stdin/stdout-ზე |
| **SSE** | `mcp-server serve --transport sse` | `GET /sse`, `POST /messages`, `GET /health` -- `/mcp/rpc`-ის გარეშე |

ტრანსპორტი და მოსასმენი მისამართი აიღება კონფიგურაციის ფაილის `mcp.transport`-იდან (ნაგულისხმევად `stdio`) და `mcp.bind_addr`-იდან (ნაგულისხმევად `127.0.0.1:8090`), ან `--transport`-იდან და `--bind-addr`-იდან, რომლებიც ფაილს გადაფარავენ. ყველა endpoint-ს ერთ პორტზე მხოლოდ HTTP ტრანსპორტი ემსახურება. თანმხლები compose-ის სტეკი უშვებს `serve --transport http --bind-addr 0.0.0.0:8090`-ს და აქვეყნებს პორტ `8090`-ს.

## ავთენტიფიკაცია {#authentication}

**HTTP ან SSE მოთხოვნა საკუთარი გამომძახებლის სახელით სრულდება.** `/mcp/rpc`, `/sse` და `/messages` მოითხოვენ `Authorization: Bearer <opr_ bot token>`-ს და ყველაფერ სხვას `401`-ით პასუხობენ; ღიაა მხოლოდ `/health`, ასე რომ ჯანმრთელობის შემოწმებები მუშაობას აგრძელებს. სერვერი მოთხოვნის მიერ წარდგენილ ტოკენს API-ს უცვლელად გადასცემს, API კი მას აავთენტიფიცირებს, ასე რომ ყოველ გამოძახებას დასახელებული ბოტი ახორციელებს და აუდიტის კვალი ამ ბოტს აღრიცხავს. საზიარო შემომავალი საიდუმლო არ არსებობს და არც ისეთი პარამეტრი, რომელიც ამას შეასუსტებს.

stdio ტრანსპორტსა და CLI-ს არ აქვთ მოთხოვნის დონის header, ამიტომ ისინი მოქმედებენ კონფიგურაციის ფაილის `mcp.bot_token`-ის სახელით.

ბოტ-ტოკენი ერთ სამუშაო სივრცეს ეკუთვნის, აქვს `opr_` პრეფიქსი და ატარებს ნებართვებს: `read` (უსაფრთხო HTTP მეთოდები), `write` (ამატებს არაუსაფრთხო მეთოდებს) და `admin` (ასევე ითვლება სამუშაო სივრცის ადმინისტრატორად). ის ასევე მიბმულია ერთ სატრანსპორტო ზედაპირზე და API მას ნებისმიერ სხვაზე უარყოფს: stdio კლიენტისთვის გამოიყენეთ `mcp_stdio`, საზიარო HTTP ან SSE სერვერის კლიენტისთვის -- `mcp_http` ან `mcp_sse`. ვებ-ინტერფეისში შექმნილი ტოკენები `rest` ზედაპირს იყენებენ, ამიტომ MCP ტოკენები შექმენით `POST /api/v1/workspaces/{workspace_id}/bots`-ით და `transport_surface`-ით; იხილეთ [ბოტ-ტოკენები](/ka/sylvode/workspace/#bot-tokens). დაუმუშავებელი ტოკენი ნაჩვენებია ერთხელ, შექმნისას.

## კონფიგურაცია

სერვერი კითხულობს Sylvode-ს კონფიგურაციის ფაილის `[mcp]` სექციას და გარემოს ცვლადებს არ იყენებს:

```toml
[mcp]
api_url = "http://localhost:8081"     # default; use http://api:8080 inside the compose network
bot_token = "opr_your_token_here"     # required for stdio; unused by http and sse
workspace_id = "your-workspace-uuid"  # required
transport = "stdio"                   # stdio | http | sse
bind_addr = "127.0.0.1:8090"          # http and sse only
```

მთელი ფაილი იხილეთ [კონფიგურაციის ცნობარში](/ka/sylvode/configuration/). `--api-url`, `--bot-token`, `--workspace-id`, `--transport` და `--bind-addr` ფაილს გადაფარავენ; ტოკენი ფაილში შეინახეთ, რადგან `argv`-ში მითითებული მნიშვნელობა სხვა ლოკალური პროცესებისთვის წაკითხვადია.

### Claude Desktop / Cursor / Codex (stdio)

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

`env` ბლოკი არ არის. გამოიყენეთ აბსოლუტური `--config` გზა: ნაგულისხმევი `config/sylvode.toml` ფარდობითია იმ სამუშაო დირექტორიისა, რომელშიც MCP კლიენტი პროცესს უშვებს.

### HTTP კლიენტები

ერთი საზიარო სერვერი ბევრ გამომძახებელს ემსახურება, და თითოეული კლიენტი **საკუთარ** ბოტ-ტოკენს აგზავნის:

```json
{
  "mcpServers": {
    "sylvode": {
      "type": "http",
      "url": "http://localhost:8090/mcp/rpc",
      "headers": { "Authorization": "Bearer opr_your_own_workspace_bot_token" }
    }
  }
}
```

### HTTP რეჟიმი

```bash
# Start the MCP server
./target/release/mcp-server serve --config config/sylvode.toml --transport http --bind-addr 127.0.0.1:8090

# Health check (no token needed)
curl http://localhost:8090/health

# List the tools
curl -X POST http://localhost:8090/mcp/rpc \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

`tools/list`-ისთვის `params.project_id`-ის გადაცემა აბრუნებს ინსტრუმენტების ნაკრებს, გაფილტრულს ამ პროექტის შესაძლებლობების მიხედვით.

### SSE რეჟიმი

```bash
# 1. Open the stream; the first event names the session endpoint
curl -N -H "Accept: text/event-stream" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  http://localhost:8090/sse
# -> event: endpoint
# -> data: /messages?session_id=<uuid>

# 2. POST a request to that endpoint
curl -X POST "http://localhost:8090/messages?session_id=<uuid>" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"projects.list","arguments":{}}}'
# -> the response arrives on the stream as event: message
```

### Docker Compose

თანმხლები `docker-compose.yml` სერვისს ასე განსაზღვრავს:

```yaml
mcp-server:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      APP_BIN: mcp-server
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
```

მისი კონფიგურაციის ფაილი შეიცავს მხოლოდ `[logging]`-სა და `[mcp]`-ს, მონაცემთა ბაზის URL-ისა და ხელმოწერის გასაღების გარეშე.

## ინსტრუმენტები (189)

რეესტრის რაოდენობები სფეროების მიხედვით:

| სფერო | რაოდენობა | ინსტრუმენტების მაგალითები |
|--------|------:|---------------|
| Flow: ობიექტები, Collection-ები, ჩანაწერები, თანამშრომლობა, მიწოდებები, ფუნქციის ალამი | 38 | `objects.create`, `objects.reference`, `collections.query`, `records.create`, `collab.status`, `flow.feature_get` |
| უნივერსალური ფორმები (ფორმები, ჩანაწერები, ხედები, ნებართვები, სქემის ვერსიები, დანართები) | 33 | `forms.create`, `forms.update_schema`, `form_records.create`, `form_attachments.list` |
| სამუშაო ერთეულები | 11 | `work_items.create`, `work_items.get_by_identifier`, `work_items.search` |
| სცენარის ინსტრუმენტები | 9 | `code.change_proposal.create`, `documents.review_risk`, `approval.request` |
| პროექტები | 5 | `projects.list`, `projects.create` |
| ეტიკეტები | 5 | `labels.create`, `labels.list_by_project` |
| დანამატები | 5 | `plugins.install`, `plugins.invoke`, `plugin_invocations.list` |
| წინადადებები და შემოწმების შედეგები | 5 | `proposals.create`, `check_results.create` |
| პროექტის ტიპები და რესურსები | 6 | `project_types.get`, `project_resources.create` |
| ძველი გვერდების იმპორტი | 4 | `legacy_pages.inventory`, `legacy_pages.import_preview` |
| Sprint-ები | 4 | `sprints.create`, `sprints.update` |
| კომენტარები | 3 | `comments.create`, `comments.list`, `comments.delete` |
| კონტექსტი | 3 | `context.get_project`, `context.get_agent_policy` |
| სცენარების შაბლონები | 3 | `scenario_templates.list`, `scenario_templates.install` |
| ცალკეული ინსტრუმენტები | 6 | `events.tail`, `files.upload`, `members.list`, `search.all`, `release.readiness.get`, `bot_operation_logs.list` |

სრული სია პარამეტრების ზუსტი სქემებით კოდიდან გენერირდება; ნუ დაეყრდნობით გადაწერილ ვერსიას. მიიღეთ ის ბინარულით `list-tools` (მოქმედი API საჭირო არ არის) ან `tools/list` გამოძახებით:

```bash
cargo run --bin list-tools
```

### ხშირად გამოყენებული ინსტრუმენტები

| ინსტრუმენტი | სავალდებულო პარამეტრები | აღწერა |
|------|---------------------|-------------|
| `projects.list` | -- | ბოტის სამუშაო სივრცის პროექტების ჩამოთვლა |
| `projects.create` | `key`, `name` | პროექტის შექმნა; გასაღები შეიძლება შეიცავდეს მხოლოდ დიდ ლათინურ ასოებსა და ციფრებს |
| `work_items.list` | `project_id` | სამუშაო ერთეულების ჩამოთვლა არასავალდებულო ფილტრებით, გვერდებად დაყოფით |
| `work_items.get` | `work_item_id` | სამუშაო ერთეულის მიღება |
| `work_items.get_by_identifier` | `identifier` | სამუშაო ერთეულის მიღება იდენტიფიკატორით, მაგალითად `API-42` |
| `work_items.create` | `project_id`, `title` | სამუშაო ერთეულის შექმნა; არასავალდებულო `state`, `priority`, `description`, `assignee_id`, `sprint_id`, `due_at`, `attachments` |
| `work_items.update` | `work_item_id` | სამუშაო ერთეულის განახლება |
| `work_items.search` | `query` | სამუშაო ერთეულების ძიება ყველა იმ პროექტში, რომელზეც გამომძახებელს წვდომა აქვს |
| `comments.create` | `work_item_id`, `content` | კომენტარის შექმნა; შიგთავსში არსებული `@mentions` ამოიხსნება |
| `labels.create` | `name` | სამუშაო სივრცის ეტიკეტის შექმნა; `color` არასავალდებულოა |
| `sprints.create` | `project_id`, `name` | Sprint-ის შექმნა |
| `proposals.create` | `title`, `content`, `project_id` | მმართველობითი წინადადების შექმნა draft მდგომარეობაში |
| `files.upload` | `filename`, `content_base64` | ფაილის ატვირთვა (მაქსიმუმ 50 MB) და მისი URL-ის დაბრუნება |
| `members.list` | -- | სამუშაო სივრცის წევრებისა და როლების ჩამოთვლა |
| `search.all` | `query` | პროექტების, სამუშაო ერთეულებისა და კომენტარების ძიება |

დანამატები `tools/list`-ს ჩანაწერებს არ უმატებენ; დანამატის ლოგიკასთან წვდომა `plugins.invoke`-ით ხდება.

## რესურსები

`resources/list` აბრუნებს ოთხ სტატიკურ რესურსს:

- `sylvode://skills/openpr-mcp`
- `sylvode://guides/agents`
- `sylvode://guides/workflows`
- `sylvode://scenario-templates`

`resources/templates/list` აბრუნებს 22 რესურსის შაბლონს, მათ შორის პროექტის, ფორმის, ჩანაწერის, სცენარის შაბლონისა და issue-ის რესურსებს და Flow-ის რესურსებს `sylvode://objects/{object_id}`, მის ისტორიასა და სქემას, Collection-ის ჩანაწერებსა და სამუშაო სივრცის ნავიგატორს.

`resources/read` ასევე იღებს ყველა URI-ის ძველ `openpr://` ფორმას. ის აბრუნებს იმავე შიგთავსს, სადაც `_meta.canonical_uri` დაყენებულია `sylvode://` URI-ზე, ხოლო `openpr://`-ის წაკითხვისას -- `_meta.deprecation = {"replaced_by": "<sylvode:// URI>", "earliest_removal": "2.0"}`-ს. ჩამონათვალის endpoint-ები მხოლოდ `sylvode://` URI-ებს აბრუნებენ.

## მიკუთვნების header-ები

როცა MCP სერვერი ან CLI API-ს იძახებს, ის აგზავნის `X-Sylvode-MCP-Tool`-სა და `X-Sylvode-MCP-Surface`-ს, ასევე ძველ `X-OpenPR-MCP-Tool`-სა და `X-OpenPR-MCP-Surface`-ს იმავე მნიშვნელობებით. API იღებს ნებისმიერ ნაკრებს; თუ ერთი ველის მნიშვნელობები ერთმანეთს არ ემთხვევა, მოთხოვნა უარყოფილია კონვერტის კოდით `401`.

## აგენტებთან ინტეგრაცია

კოდირების აგენტებისთვის რეპოზიტორია გთავაზობთ:

- **AGENTS.md** (`apps/mcp-server/AGENTS.md`) -- სამუშაო პროცესის შაბლონები და ინსტრუმენტების მაგალითები.
- **Skill-ის პაკეტი** (`skills/openpr-mcp/SKILL.md`) -- მართვადი skill სამუშაო პროცესის შაბლონებით, რომელიც ასევე ხელმისაწვდომია რესურსად `sylvode://skills/openpr-mcp`.

რეკომენდებული სამუშაო პროცესი:

1. ინსტრუმენტების სემანტიკისთვის წაიკითხეთ `AGENTS.md` ან skill-ის რესურსი.
2. გაშვების დროს გამოიძახეთ `tools/list` მიმდინარე ინსტრუმენტებისა და სქემების მისაღებად.
3. მიჰყევით სამუშაო პროცესის შაბლონებს: ძიება, შექმნა, ეტიკეტის მინიჭება, კომენტირება.

## შემდეგი ნაბიჯები

- [CLI](/ka/sylvode/cli/) -- `sylvode`-ის სამუშაო სივრცის ბრძანებები და `tools call`
- [API-ს მიმოხილვა](/ka/sylvode/api/) -- REST API
- [წევრები და ნებართვები](/ka/sylvode/workspace/#members) -- ბოტ-ტოკენები
- [კონფიგურაცია](/ka/sylvode/configuration/) -- `[mcp]` სექცია
