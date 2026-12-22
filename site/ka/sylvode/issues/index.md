---
title: Issue-ები და აღრიცხვა
description: Sylvode-ს issue-ები (სამუშაო ერთეულები) სამუშაოს ძირითადი ერთეულია. აღრიცხეთ ამოცანები, ხარვეზები და ფუნქციები მდგომარეობებით, პრიორიტეტებით, შემსრულებლებით, sprint-ებით, ეტიკეტებითა და კომენტარებით.
---
# Issue-ები და აღრიცხვა

Issue-ები, რომლებსაც სამუშაო ერთეულებსაც უწოდებენ, Sylvode-ში სამუშაოს ძირითადი ერთეულია. ისინი წარმოადგენენ ამოცანებს, ხარვეზებს, ფუნქციებს ან პროექტის ფარგლებში აღსარიცხი სამუშაოს ნებისმიერ სხვა ნაწილს.

## Issue-ის ველები

| ველი | API სახელი | სავალდებულო | აღწერა |
|-------|----------|----------|-------------|
| სათაური | `title` | დიახ | სამუშაოს მოკლე აღწერა |
| აღწერა | `description` | არა | უფრო ვრცელი აღწერა |
| მდგომარეობა | `state` | არა | პროექტის მოქმედი სამუშაო პროცესის მდგომარეობა (იხილეთ [სამუშაო პროცესი](#workflow)); ნაგულისხმევად პროექტის ნაგულისხმევი მდგომარეობა |
| პრიორიტეტი | `priority` | არა | `low`, `medium`, `high` ან `urgent`; ნაგულისხმევად `medium` |
| შემსრულებელი | `assignee_id` | არა | Issue-ზე პასუხისმგებელი მომხმარებელი, ადამიანი ან ბოტი |
| Sprint | `sprint_id` | არა | Sprint, რომელსაც issue ეკუთვნის |
| ვადა | `due_at` | არა | დასრულების სამიზნე თარიღი |
| ეტიკეტები | -- | არა | ემატება ეტიკეტების endpoint-ებით (იხილეთ [ეტიკეტები](#labels)) |

## Issue-ის იდენტიფიკატორები

თითოეულ issue-ს აქვს ადამიანისთვის წასაკითხი იდენტიფიკატორი, რომელიც შედგება პროექტის გასაღებისა და პროექტის შიგნით მიმდევრობითი ნომრისგან:

```
API-1, API-2, API-3, ...
FRONT-1, FRONT-2, ...
```

`GET /api/v1/issues/by-identifier/{identifier}` და MCP ინსტრუმენტი `work_items.get_by_identifier` issue-ს იდენტიფიკატორით პოულობენ.

## Issue-ების შექმნა

### ვებ-ინტერფეისით

1. გახსენით თქვენი პროექტის **Issues** ხედი.
2. შექმენით issue და შეავსეთ სათაური და არასავალდებულო ველები.
3. შეინახეთ.

### REST API-ით

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "title": "Implement user settings page",
    "description": "Add a settings page where users can update their profile.",
    "state": "todo",
    "priority": "medium",
    "assignee_id": "<user_uuid>"
  }'
```

### MCP-ით

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "title": "Implement user settings page",
      "state": "todo",
      "priority": "medium"
    }
  }
}
```

### CLI-ით

```bash
sylvode work-items create --project <project_uuid> --title "Implement user settings page" --state todo
```

## კომენტარები

```bash
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"content": "Fixed in commit abc123. Ready for review."}'
```

კომენტარებს შეუძლიათ შეიცავდნენ `mentions`-ს (მომხმარებლების UUID-ები). ისინი ასევე ხელმისაწვდომია MCP ინსტრუმენტებით `comments.create`, `comments.list` და `comments.delete`, და `sylvode comments list|create`-ით.

## აქტივობის ლენტი

ცვლილებები აღირიცხება აქტივობის ლენტებში, რომლებიც იკითხება issue-ის, პროექტისა და სამუშაო სივრცის დონეზე:

| Endpoint | მასშტაბი |
|----------|-------|
| `GET /api/v1/issues/{issue_id}/activities` | ერთი issue |
| `GET /api/v1/projects/{project_id}/activities` | ერთი პროექტი |
| `GET /api/v1/workspaces/{workspace_id}/activities` | ერთი სამუშაო სივრცე |

## ფაილების ატვირთვა

`POST /api/v1/upload` იღებს `multipart/form-data`-ს `file` ველით, 50 MB-მდე:

```bash
curl -X POST http://localhost:8081/api/v1/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@screenshot.png"
```

ან MCP-ით, base64-ით დაკოდირებული შიგთავსით:

```json
{
  "method": "tools/call",
  "params": {
    "name": "files.upload",
    "arguments": {
      "filename": "screenshot.png",
      "content_base64": "<base64_encoded_content>"
    }
  }
}
```

დაშვებული გაფართოებები: `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`. MCP ინსტრუმენტები `work_items.create`, `work_items.update` და `comments.create` იღებენ `attachments` არგუმენტს.

## ძიება

`GET /api/v1/search` რეგისტრისადმი არამგრძნობიარე ქვესტრიქონის დამთხვევით პოულობს issue-ებს (სათაური და აღწერა), პროექტებს (სახელი, გასაღები და აღწერა) და კომენტარებს:

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/search?q=authentication&type=issue&limit=20"
```

`type` არის `issue`, `project` ან `comment` (გამოტოვებისას სამივე), ხოლო `limit` ნაგულისხმევად 50-ია, მაქსიმუმ 100. MCP ინსტრუმენტი `search.all` და `sylvode search <QUERY>` იმავე ძიებას იყენებენ; `work_items.search` ეძებს სამუშაო ერთეულებს ყველა იმ პროექტში, რომელზეც გამომძახებელს წვდომა აქვს.

## MCP ინსტრუმენტები

| ინსტრუმენტი | სავალდებულო პარამეტრები | აღწერა |
|------|---------------------|-------------|
| `work_items.list` | `project_id` | პროექტის issue-ების ჩამოთვლა, ფილტრებითა და გვერდებად დაყოფით |
| `work_items.get` | `work_item_id` | Issue-ის მიღება UUID-ით |
| `work_items.get_by_identifier` | `identifier` | Issue-ის მიღება იდენტიფიკატორით (მაგალითად `API-42`) |
| `work_items.create` | `project_id`, `title` | Issue-ის შექმნა |
| `work_items.update` | `work_item_id` | Issue-ის განახლება |
| `work_items.delete` | `work_item_id` | Issue-ის წაშლა |
| `work_items.search` | `query` | Issue-ების ძიება |
| `comments.create` | `work_item_id`, `content` | კომენტარის დამატება |
| `comments.list` | `work_item_id` | კომენტარების ჩამოთვლა |
| `comments.delete` | `comment_id` | კომენტარის წაშლა |
| `files.upload` | `filename`, `content_base64` | ფაილის ატვირთვა |

## შემდეგი ნაბიჯები

- [სამუშაო პროცესის მდგომარეობები](#workflow) -- Issue-ის სასიცოცხლო ციკლი
- [Sprint-ების დაგეგმვა](#sprints) -- Issue-ების დალაგება sprint-ებად
- [ეტიკეტები](#labels) -- Issue-ების კატეგორიზაცია

---

## სამუშაო პროცესის მდგომარეობები {#workflow}

Sylvode-ში ყოველ issue-ს აქვს **მდგომარეობა**, რომელიც მის ადგილს სამუშაო პროცესში აღნიშნავს. Kanban-დაფა თითოეული მდგომარეობისთვის ერთ სვეტს აჩვენებს.

Sylvode-ს მოყვება ოთხი მდგომარეობის ჩაშენებული სისტემური სამუშაო პროცესი და ის საკუთარ სამუშაო პროცესებსაც უჭერს მხარს. პროექტზე მოქმედი სამუშაო პროცესი -- მისი **მოქმედი სამუშაო პროცესი** -- განისაზღვრება ჯერ პროექტიდან, შემდეგ სამუშაო სივრციდან, შემდეგ კი სისტემის ნაგულისხმევიდან.

### ჩაშენებული მდგომარეობები

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> DN["Done"]
```

| მდგომარეობა | გასაღები | კატეგორია | საწყისი | საბოლოო |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `active` | დიახ | არა |
| Todo | `todo` | `active` | არა | არა |
| In Progress | `in_progress` | `active` | არა | არა |
| Done | `done` | `done` | არა | დიახ |

სისტემის ნაგულისხმევი სამუშაო პროცესის შეცვლა შეუძლებელია. მდგომარეობების შესაცვლელად შექმენით საკუთარი სამუშაო პროცესი. მისი `done` კატეგორია დაყენებულია იმ მიგრაციით, რომელიც მას ქმნის; თქვენ მიერ შექმნილი მდგომარეობები ირჩევენ [საკუთარ სამუშაო პროცესებში](#custom-workflows) ჩამოთვლილი კატეგორიებიდან.

### მდგომარეობის ცვლილებები

API ამოწმებს მხოლოდ იმას, რომ ახალი მდგომარეობა პროექტის მოქმედ სამუშაო პროცესს ეკუთვნის; ის არ ზღუდავს, რომელი მდგომარეობა რომელს შეიძლება მოჰყვეს. ნებისმიერი მდგომარეობის დაყენება ნებისმიერი სხვიდან შეიძლება.

თუ გაიგზავნება მდგომარეობა, რომელიც მოქმედ სამუშაო პროცესს არ ეკუთვნის, მოთხოვნა უარყოფილია შეცდომის კონვერტით, რომლის `code` არის `400`, შეტყობინებაში კი ჩამოთვლილია დაშვებული მდგომარეობები (`state must be one of: ...`).

### საკუთარი სამუშაო პროცესები {#custom-workflows}

პროექტის მოქმედი სამუშაო პროცესი შემდეგი თანმიმდევრობით განისაზღვრება:

```
Project workflow  >  Workspace workflow  >  System default
```

სამუშაო პროცესები სამუშაო სივრცის დონეზე იქმნება და პროექტებს ენიჭება; REST API-ს არ აქვს endpoint, რომელიც სამუშაო პროცესს მთელ სამუშაო სივრცეს მიანიჭებს. საკუთარი სამუშაო პროცესები ინახება `workflows` და `workflow_states` ცხრილებში (მიგრაცია `0024_workflow_config.sql`).

თითოეულ მდგომარეობას აქვს შემდეგი თვისებები:

| ველი | ტიპი | აღწერა |
|-------|------|-------------|
| `key` | string | მანქანისთვის წასაკითხი იდენტიფიკატორი (მაგალითად `in_review`), უნიკალური სამუშაო პროცესის ფარგლებში |
| `display_name` | string | ადამიანისთვის წასაკითხი სახელი (მაგალითად "In Review") |
| `category` | string | `unstarted`, `active`, `completed` ან `cancelled` (ნაგულისხმევად `active`) |
| `position` | integer | ჩვენების თანმიმდევრობა, უნიკალური სამუშაო პროცესის ფარგლებში |
| `color` | string | მდგომარეობის ნიშნის ფერი |
| `is_initial` | boolean | არის თუ არა ეს ახალი issue-ების ნაგულისხმევი მდგომარეობა |
| `is_terminal` | boolean | აღნიშნავს თუ არა ეს მდგომარეობა დასრულებას |

#### საკუთარი სამუშაო პროცესის შექმნა API-ით

**ნაბიჯი 1 -- სამუშაო პროცესის შექმნა სამუშაო სივრცეში:**

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/workflows \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Engineering Flow",
    "description": "Adds review and QA states"
  }'
```

**ნაბიჯი 2 -- მდგომარეობების დამატება სამუშაო პროცესში:**

```bash
curl -X POST http://localhost:8081/api/v1/workflows/<workflow_id>/states \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "key": "in_review",
    "display_name": "In Review",
    "category": "active",
    "position": 4,
    "color": "#f59e0b",
    "is_initial": false,
    "is_terminal": false
  }'
```

**ნაბიჯი 3 -- სამუშაო პროცესის მინიჭება პროექტისთვის:**

```bash
curl -X PUT http://localhost:8081/api/v1/projects/<project_id>/workflow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"workflow_id": "<workflow_id>"}'
```

`"workflow_id": null`-ის გაგზავნა შლის პროექტის საკუთარ სამუშაო პროცესს, ასე რომ კვლავ სამუშაო სივრცის ან სისტემის სამუშაო პროცესი მოქმედებს.

#### სამუშაო პროცესის endpoint-ები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/workflows` | სამუშაო პროცესის შექმნა (`name`, არასავალდებულო `description`) |
| GET | `/api/v1/workspaces/{workspace_id}/workflows` | სამუშაო პროცესების ჩამოთვლა |
| GET / PUT / DELETE | `/api/v1/workflows/{workflow_id}` | სამუშაო პროცესის წაკითხვა, განახლება ან წაშლა |
| GET / POST | `/api/v1/workflows/{workflow_id}/states` | მდგომარეობების ჩამოთვლა ან დამატება |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | მდგომარეობების გადალაგება (`state_ids`) |
| PUT / DELETE | `/api/v1/workflow-states/{state_id}` | მდგომარეობის განახლება ან წაშლა |
| PUT | `/api/v1/projects/{project_id}/workflow` | სამუშაო პროცესის მინიჭება პროექტისთვის (`workflow_id`) |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | პროექტის მოქმედი სამუშაო პროცესის წაკითხვა |

ვებ-ინტერფეისი სამუშაო პროცესებს მართავს განყოფილებაში **Workspace → Workflows**.

#### მაგალითი: 6-მდგომარეობიანი საინჟინრო სამუშაო პროცესი

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> IR["In Review"]
    IR --> QA["QA"]
    QA --> DN["Done"]
```

| მდგომარეობა | გასაღები | კატეგორია | საწყისი | საბოლოო |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `unstarted` | დიახ | არა |
| Todo | `todo` | `unstarted` | არა | არა |
| In Progress | `in_progress` | `active` | არა | არა |
| In Review | `in_review` | `active` | არა | არა |
| QA | `qa` | `active` | არა | არა |
| Done | `done` | `completed` | არა | დიახ |

### Kanban-დაფა

პროექტის **Board** ხედი issue-ებს ბარათებად აჩვენებს, თითო სვეტი მოქმედი სამუშაო პროცესის თითო მდგომარეობისთვის, მდგომარეობების თანმიმდევრობით. `GET /api/v1/projects/{project_id}/board` დაფის მონაცემებს აბრუნებს.

### მდგომარეობის განახლება API-ით

```bash
# Move an issue to "in_progress"
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"state": "in_progress"}'
```

### მდგომარეობის განახლება MCP-ით

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.update",
    "arguments": {
      "work_item_id": "<issue_uuid>",
      "state": "in_progress"
    }
  }
}
```

### პრიორიტეტის დონეები

| პრიორიტეტი | მნიშვნელობა |
|----------|-------|
| დაბალი | `low` |
| საშუალო | `medium` (ნაგულისხმევი) |
| მაღალი | `high` |
| სასწრაფო | `urgent` |

### შემდეგი ნაბიჯები

- [Sprint-ების დაგეგმვა](#sprints) -- Issue-ების დალაგება sprint-ებად
- [ეტიკეტები](#labels) -- Issue-ების კატეგორიზაცია
- [Issue-ების მიმოხილვა](/ka/sylvode/issues/) -- Issue-ის ველები

---

## Sprint-ების მართვა {#sprints}

Sprint-ები დროში შეზღუდული იტერაციებია სამუშაოს ორგანიზებისა და აღრიცხვისთვის. თითოეული sprint ეკუთვნის პროექტს და აქვს სახელი, არასავალდებულო თარიღები და სტატუსი. ვებ-ინტერფეისში sprint-ები იმართება პროექტის **Cycles** ხედში.

### Sprint-ის შექმნა

#### API-ით

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/sprints \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Sprint 1",
    "start_date": "2026-03-24",
    "end_date": "2026-04-07"
  }'
```

#### MCP-ით

```json
{
  "method": "tools/call",
  "params": {
    "name": "sprints.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "name": "Sprint 1",
      "start_date": "2026-03-24",
      "end_date": "2026-04-07"
    }
  }
}
```

### Sprint-ის ველები

| ველი | API სახელი | სავალდებულო | აღწერა |
|-------|----------|----------|-------------|
| სახელი | `name` | დიახ | Sprint-ის სახელი (მაგალითად "Sprint 1") |
| აღწერა | `description` | არა | Sprint-ის მიზანი ან შენიშვნები |
| დაწყების თარიღი | `start_date` | არა | Sprint-ის დაწყების თარიღი |
| დასრულების თარიღი | `end_date` | არა | Sprint-ის დასრულების თარიღი |
| სტატუსი | `status` | არა | `planned` (ნაგულისხმევი), `active`, `completed` ან `cancelled` |

სტატუსი ცხადად დგინდება sprint-ის შექმნისას ან განახლებისას. Sprint-ის სტატუსის `active`-ზე შეცვლა გამოსცემს webhook მოვლენას `sprint.started`, ხოლო `completed`-ზე შეცვლა -- `sprint.completed`-ს.

### Issue-ების მინიჭება sprint-ებისთვის

დააყენეთ issue-ის `sprint_id`:

```bash
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"sprint_id": "<sprint_uuid>"}'
```

MCP ინსტრუმენტები `work_items.create` და `work_items.update` ასევე იღებენ `sprint_id`-ს.

### Sprint-ის endpoint-ები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| POST | `/api/v1/projects/{project_id}/sprints` | Sprint-ის შექმნა |
| GET | `/api/v1/projects/{project_id}/sprints` | პროექტის sprint-ების ჩამოთვლა |
| PUT | `/api/v1/sprints/{id}` | Sprint-ის განახლება, მისი სტატუსის ჩათვლით |
| DELETE | `/api/v1/sprints/{id}` | Sprint-ის წაშლა |

### Sprint-ის დაგეგმვის სამუშაო პროცესი

ტიპური ციკლი:

1. **შექმენით sprint** დაწყებისა და დასრულების თარიღებით; ის იწყება როგორც `planned`.
2. **გადახედეთ backlog-ს** და დააყენეთ `sprint_id` იმ issue-ებზე, რომლებიც უნდა შევიდეს.
3. **დააყენეთ პრიორიტეტები და შემსრულებლები** sprint-ის issue-ებისთვის.
4. **დაიწყეთ sprint** მისი სტატუსის `active`-ზე დაყენებით.
5. **თვალი ადევნეთ პროგრესს** დაფაზე.
6. **დაასრულეთ sprint** მისი სტატუსის `completed`-ზე დაყენებით.

### MCP ინსტრუმენტები

| ინსტრუმენტი | სავალდებულო პარამეტრები | აღწერა |
|------|---------------------|-------------|
| `sprints.list` | `project_id` | პროექტის sprint-ების ჩამოთვლა |
| `sprints.create` | `project_id`, `name` | Sprint-ის შექმნა; არასავალდებულო `description`, `start_date`, `end_date`, `status` |
| `sprints.update` | `sprint_id` | სახელის, თარიღების ან სტატუსის განახლება |
| `sprints.delete` | `sprint_id` | Sprint-ის წაშლა |

CLI გთავაზობთ `sylvode sprints list --project <PROJECT>`-ს.

### შემდეგი ნაბიჯები

- [სამუშაო პროცესის მდგომარეობები](#workflow) -- Issue-ის მდგომარეობები
- [ეტიკეტები](#labels) -- Issue-ების კატეგორიზაცია
- [Issue-ების მიმოხილვა](/ka/sylvode/issues/) -- Issue-ის ველები

---

## ეტიკეტები {#labels}

ეტიკეტები issue-ების კატეგორიზაციისა და გაფილტვრისთვის გამოიყენება. თითოეულ ეტიკეტს აქვს სახელი, ფერი და არასავალდებულო აღწერა. ეტიკეტები **სამუშაო სივრცეს** ეკუთვნის: სამუშაო სივრცის ყველა პროექტს შეუძლია მათი გამოყენება, ხოლო პროექტის ეტიკეტების ჩამოთვლა მისი სამუშაო სივრცის ეტიკეტებს აბრუნებს.

### ეტიკეტების შექმნა

#### API-ით

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/labels \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "bug",
    "color": "#ef4444",
    "description": "Something is not working"
  }'
```

`name` სავალდებულოა; `color` და `description` არასავალდებულოა.

#### MCP-ით

```json
{
  "method": "tools/call",
  "params": {
    "name": "labels.create",
    "arguments": {
      "name": "bug",
      "color": "#ef4444"
    }
  }
}
```

### ეტიკეტების სქემების მაგალითები

ეს მხოლოდ შემოთავაზებებია; Sylvode თქვენთვის არცერთ ეტიკეტს არ ქმნის.

#### ტიპის მიხედვით

| ეტიკეტი | ფერი | აღწერა |
|-------|-------|-------------|
| `bug` | `#ef4444` (წითელი) | რაღაც გაფუჭებულია |
| `feature` | `#3b82f6` (ლურჯი) | ახალი ფუნქციის მოთხოვნა |
| `enhancement` | `#8b5cf6` (იისფერი) | არსებული ფუნქციის გაუმჯობესება |
| `documentation` | `#06b6d4` (ცისფერი) | დოკუმენტაციის განახლებები |
| `refactor` | `#f59e0b` (ქარვისფერი) | კოდის რეფაქტორინგი |

#### პრიორიტეტის მიხედვით

| ეტიკეტი | ფერი | აღწერა |
|-------|-------|-------------|
| `P0-critical` | `#dc2626` (წითელი) | საწარმოო სისტემა გათიშულია |
| `P1-high` | `#ea580c` (ნარინჯისფერი) | მნიშვნელოვანი ფუნქცია გაფუჭებულია |
| `P2-medium` | `#eab308` (ყვითელი) | არაკრიტიკული პრობლემა |
| `P3-low` | `#22c55e` (მწვანე) | სასურველია, მაგრამ არა აუცილებელი |

### ეტიკეტების დამატება issue-ებზე

#### API-ით

```bash
# Add one label to an issue
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/<label_id> \
  -H "Authorization: Bearer <token>"

# Add several labels at once
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/batch \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"label_ids": ["<label_uuid>", "<label_uuid>"]}'
```

#### MCP-ით

| ინსტრუმენტი | სავალდებულო პარამეტრები | აღწერა |
|------|---------------------|-------------|
| `work_items.add_label` | `work_item_id`, `label_id` | ერთი ეტიკეტის დამატება |
| `work_items.add_labels` | `work_item_id`, `label_ids` | რამდენიმე ეტიკეტის დამატება |
| `work_items.remove_label` | `work_item_id`, `label_id` | ეტიკეტის მოხსნა |
| `work_items.list_labels` | `work_item_id` | Issue-ის ეტიკეტების ჩამოთვლა |

### ეტიკეტების endpoint-ები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/labels` | ეტიკეტის შექმნა |
| GET | `/api/v1/workspaces/{workspace_id}/labels` | სამუშაო სივრცის ეტიკეტების ჩამოთვლა |
| GET | `/api/v1/projects/{project_id}/labels` | პროექტისთვის ხელმისაწვდომი ეტიკეტების ჩამოთვლა |
| PUT | `/api/v1/labels/{id}` | ეტიკეტის განახლება |
| DELETE | `/api/v1/labels/{id}` | ეტიკეტის წაშლა |
| GET | `/api/v1/issues/{issue_id}/labels` | Issue-ის ეტიკეტების ჩამოთვლა |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | ეტიკეტის დამატება issue-ზე |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | რამდენიმე ეტიკეტის დამატება (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | ეტიკეტის მოხსნა issue-დან |

### ეტიკეტების მართვის MCP ინსტრუმენტები

| ინსტრუმენტი | სავალდებულო პარამეტრები | აღწერა |
|------|---------------------|-------------|
| `labels.list` | -- | სამუშაო სივრცის ეტიკეტების ჩამოთვლა |
| `labels.list_by_project` | `project_id` | პროექტისთვის ხელმისაწვდომი ეტიკეტების ჩამოთვლა |
| `labels.create` | `name` | ეტიკეტის შექმნა; `color` არასავალდებულოა |
| `labels.update` | `label_id` | სახელის, ფერის ან აღწერის განახლება |
| `labels.delete` | `label_id` | ეტიკეტის წაშლა |

CLI გთავაზობთ `sylvode labels list [--project <PROJECT>]`-ს.

### შემდეგი ნაბიჯები

- [Issue-ების მიმოხილვა](/ka/sylvode/issues/) -- Issue-ის ველები
- [სამუშაო პროცესის მდგომარეობები](#workflow) -- Issue-ის სასიცოცხლო ციკლი
- [Sprint-ების დაგეგმვა](#sprints) -- ეტიკეტიანი issue-ების დალაგება sprint-ებად
