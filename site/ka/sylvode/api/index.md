---
title: REST API-ს მიმოხილვა
description: Sylvode გთავაზობთ REST API-ს /api/v1-ის ქვეშ სამუშაო სივრცეებისთვის, პროექტებისთვის, issue-ებისთვის, მმართველობისთვის, ფორმებისთვის, Flow-სთვის და სხვა. პასუხის კონვერტი, შეცდომის კოდები, გვერდებად დაყოფა და ჯანმრთელობის შემოწმებები.
---
# REST API-ს მიმოხილვა

Sylvode გთავაზობთ **Rust**-ითა და **Axum**-ით აგებულ REST API-ს. ყველა მარშრუტი მდებარეობს `/api/v1`-ის ქვეშ, დამატებით კი არსებობს ვერსიის გარეშე `/health` და `/ready`. მოთხოვნები და პასუხები JSON ფორმატშია, ხოლო მოთხოვნები ავთენტიფიცირდება JWT access ტოკენით ან სამუშაო სივრცის ბოტ-ტოკენით.

## საბაზო URL

```
http://localhost:8081/api/v1
```

`8081` არის API-ს პორტი, რომელსაც თანმხლები compose-ის სტეკი აქვეყნებს, და ამავე დროს API-ს საკუთარი ნაგულისხმევი მოსასმენი პორტი. Frontend-ის nginx `/api`-ს API-ზე გადაამისამართებს, ამიტომ frontend-ის უკან იგივე API ხელმისაწვდომია `http://localhost:3000/api/v1`-ზე; საწარმოო განთავსებები მას ჩვეულებრივ frontend-ის URL-ით აქვეყნებენ.

## პასუხის ფორმატი

პასუხები ერთ JSON კონვერტს იყენებენ.

### წარმატება

```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

### შეცდომა

```json
{
  "code": 400,
  "message": "Detailed error description"
}
```

::: warning HTTP სტატუსი
შეცდომები კონვერტში აისახება. API-ს პასუხის HTTP სტატუსი არის `200` როგორც წარმატების, ისე შეცდომის შემთხვევაში, ამიტომ შეამოწმეთ `code` და არა HTTP სტატუსი.
:::

კონვერტის შეცდომის კოდები:

| კოდი | მნიშვნელობა |
|------|---------|
| 400 | არასწორი მოთხოვნა (ვალიდაციის შეცდომა) |
| 401 | არაავტორიზებული (ტოკენი აკლია ან არავალიდურია) |
| 403 | აკრძალული (არასაკმარისი ნებართვები) |
| 404 | ვერ მოიძებნა |
| 409 | კონფლიქტი (მაგალითად, უკვე დარეგისტრირებული ელფოსტა) |
| 500 | შიდა ან მონაცემთა ბაზის შეცდომა |

Flow და სხვა ახალი endpoint-ები შეცდომის კონვერტს ამატებენ სტაბილურ `error_code` სტრიქონს და, საჭიროების შემთხვევაში, `details` ობიექტს.

## API კატეგორიები

ყველა გზა `/api/v1`-ის მიმართ არის მოცემული:

| კატეგორია | გზები | აღწერა |
|----------|-------|-------------|
| [ავთენტიფიკაცია](#authentication) | `/auth/*` | რეგისტრაცია, შესვლა, განახლება, გასვლა, მიმდინარე მომხმარებელი |
| ადმინისტრირება | `/admin/*` | მომხმარებლების მართვა და სტატისტიკა (სისტემის ადმინისტრატორებისთვის) |
| სამუშაო სივრცეები და წევრები | `/workspaces`, `/workspaces/{id}/members`, `/workspaces/{id}/users` | სამუშაო სივრცეები, წევრები, მომხმარებლების ძიება |
| ბოტ-ტოკენები | `/workspaces/{id}/bots`, `/workspaces/{id}/bot-operation-logs` | ბოტ-ტოკენების მართვა და ოპერაციების ჩანაწერები |
| პროექტები | `/workspaces/{id}/projects`, `/projects/{id}` | პროექტების CRUD, რესურსები, კონტექსტი, დანამატები |
| Issue-ები | `/projects/{id}/issues`, `/issues/{id}`, `/issues/by-identifier/{identifier}` | Issue-ების CRUD, კომენტარები, ეტიკეტები, აქტივობები |
| დაფა | `/projects/{id}/board` | Kanban-დაფის მონაცემები |
| სამუშაო პროცესები | `/workspaces/{id}/workflows`, `/workflows/*`, `/workflow-states/*` | საკუთარი სამუშაო პროცესები |
| Sprint-ები | `/projects/{id}/sprints`, `/sprints/{id}` | Sprint-ების CRUD |
| ეტიკეტები | `/workspaces/{id}/labels`, `/labels/{id}` | ეტიკეტების CRUD |
| ძიება | `/search` | ქვესტრიქონის ძიება issue-ებში, პროექტებსა და კომენტარებში |
| მმართველობა | `/proposals/*`, `/decisions/*`, `/governance/*`, `/trust-scores/*`, `/vetoers`, `/impact-reviews/*`, `/proposal-templates/*` | მმართველობის ცენტრი |
| AI | `/projects/{id}/ai-participants/*`, `/projects/{id}/ai/tasks`, `/ai/callbacks/*` | AI მონაწილეები, ამოცანები და callback-ები |
| ფორმები | `/forms/*`, `/form-records/*`, `/form-views/*`, `/form-attachments/*` | უნივერსალური ფორმები |
| Flow | `/workspaces/{id}/features/flow`, `/flow/*`, `/collab/*` | Flow-ის ობიექტები და თანამშრომლობა |
| ფაილები | `/upload`, `/uploads/*` | ფაილების ატვირთვა და ჩამოტვირთვა |
| Webhook-ები | `/workspaces/{id}/webhooks/*` | Webhook-ების CRUD და მიწოდების ჩანაწერები |
| შეტყობინებები | `/notifications/*` | აპლიკაციის შიდა შეტყობინებები |

ძირითადი მოდულების endpoint-ები იხილეთ [endpoint-ების ცნობარში](#endpoints).

## შიგთავსის ტიპი

`POST`, `PUT` და `PATCH` მოთხოვნები აგზავნიან `Content-Type: application/json`-ს, გარდა ფაილების ატვირთვისა, რომელიც `multipart/form-data`-ს იყენებს.

## გვერდებად დაყოფა

გვერდებად დაყოფილი ჩამონათვალის endpoint-ები იღებენ `page`-სა და `per_page`-ს:

```bash
curl "http://localhost:8081/api/v1/projects/<id>/issues?page=1&per_page=20" \
  -H "Authorization: Bearer <token>"
```

Issue-ებისთვის `per_page` ნაგულისხმევად 15-ია და შეზღუდულია 100-ით.

## ძიება

ძიების endpoint რეგისტრისადმი არამგრძნობიარე ქვესტრიქონის დამთხვევით პოულობს issue-ებს, პროექტებსა და კომენტარებს:

```bash
curl "http://localhost:8081/api/v1/search?q=authentication" \
  -H "Authorization: Bearer <token>"
```

## ჯანმრთელობის შემოწმებები

ორ endpoint-ს ავთენტიფიკაცია არ სჭირდება:

```bash
# Liveness: {"code":0,"message":"success","data":{"status":"ok","service":"api"}}
curl http://localhost:8081/health

# Readiness: pings the database
curl http://localhost:8081/ready
```

## შემდეგი ნაბიჯები

- [ავთენტიფიკაცია](#authentication) -- JWT ავთენტიფიკაცია და ბოტ-ტოკენები
- [endpoint-ების ცნობარი](#endpoints) -- endpoint-ების სია
- [MCP სერვერი](/ka/sylvode/mcp-server/) -- AI-სთვის მოსახერხებელი ინტერფეისი 189 ინსტრუმენტით

---

## ავთენტიფიკაცია {#authentication}

Sylvode მომხმარებლებისთვის იყენებს **JWT access და refresh ტოკენებს**, ხოლო AI ასისტენტებისთვის, MCP სერვერისთვის, CLI `sylvode`-სა და სხვა ავტომატიზაციისთვის -- **ბოტ-ტოკენებს**.

### მომხმარებლის ავთენტიფიკაცია (JWT)

#### რეგისტრაცია

`POST /api/v1/auth/register` იღებს `email`-ს, `name`-სა და `password`-ს (სულ მცირე 8 სიმბოლო):

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "Jane Doe",
    "password": "SecurePassword123"
  }'
```

პასუხი:

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "Jane Doe",
      "role": "admin"
    },
    "tokens": {
      "access_token": "eyJ...",
      "refresh_token": "eyJ...",
      "token_type": "Bearer",
      "access_expires_in": 1296000,
      "refresh_expires_in": 1728000
    }
  }
}
```

პასუხი access და refresh ტოკენებს cookie-ებადაც აყენებს.

::: tip ვის შეუძლია რეგისტრაცია
სანამ მონაცემთა ბაზაში მომხმარებლები არ არის, რეგისტრაცია ღიაა და ახალი ანგარიში სისტემურ როლს `admin` იღებს. ამის შემდეგ მოთხოვნა სისტემის ადმინისტრატორის access ტოკენს უნდა შეიცავდეს, ახალი ანგარიში კი როლს `user` იღებს. ვებ-ინტერფეისს რეგისტრაციის გვერდი არ აქვს; ანგარიშებს ადმინისტრატორები ქმნიან განყოფილებაში **Admin → Users**.
:::

#### შესვლა

```bash
curl -X POST http://localhost:8081/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123"
  }'
```

პასუხს იგივე ფორმა აქვს, რაც რეგისტრაციის პასუხს: `user` თავისი `role`-ით და `tokens`. ბოტ-მომხმარებლებს შესვლა არ შეუძლიათ.

#### Access ტოკენის გამოყენება

გაგზავნეთ access ტოკენი `Authorization` header-ში:

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/workspaces
```

#### ტოკენის განახლება

როცა access ტოკენის ვადა ამოიწურება, ახალი წყვილის მისაღებად გამოიყენეთ refresh ტოკენი. Refresh ტოკენის გაგზავნა შესაძლებელია მოთხოვნის შიგთავსში ან, ბრაუზერიდან, `refresh_token` cookie-ის სახით:

```bash
curl -X POST http://localhost:8081/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "eyJ..."}'
```

#### მიმდინარე მომხმარებელი

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/auth/me
```

აბრუნებს მიმდინარე მომხმარებელს, `role`-ის ჩათვლით (`admin` ან `user`).

### ტოკენების კონფიგურაცია

ტოკენების ხელმოწერა და სიცოცხლის ხანგრძლივობა დგინდება კონფიგურაციის ფაილის `[auth]` სექციაში და არა გარემოს ცვლადებში:

| გასაღები | ნაგულისხმევი | აღწერა |
|-----|---------|-------------|
| `jwt_secret` | არ აქვს; **სავალდებულოა** | ხელს აწერს ყველა access და refresh ტოკენს. სულ მცირე 16 სიმბოლო; რეკომენდებულია 64 hex სიმბოლო |
| `access_ttl_seconds` | `1296000` (15 დღე) | Access ტოკენის სიცოცხლის ხანგრძლივობა |
| `refresh_ttl_seconds` | `1728000` (20 დღე) | Refresh ტოკენის სიცოცხლის ხანგრძლივობა |

```toml
[auth]
jwt_secret = "<output of openssl rand -hex 32>"
access_ttl_seconds = 86400
refresh_ttl_seconds = 1728000
```

::: danger საწარმოო უსაფრთხოება
`jwt_secret` დააგენერირეთ `openssl rand -hex 32`-ით და შეინახეთ საიდუმლოდ. მისი როტაცია ყველა გაცემულ ტოკენს აუქმებს. ჩანაცვლების ველების მნიშვნელობები გაშვებისას უარყოფილია.
:::

### ბოტ-ტოკენით ავთენტიფიკაცია

ბოტ-ტოკენები AI ასისტენტებსა და ავტომატიზებულ ინსტრუმენტებს აავთენტიფიცირებს. ისინი ერთ სამუშაო სივრცეს ეკუთვნის და `opr_` პრეფიქსს იყენებს.

#### ბოტ-ტოკენების შექმნა

სამუშაო სივრცის owner-ები და admin-ები ბოტ-ტოკენებს ქმნიან ვებ-ინტერფეისში (**Workspace → Members**) ან API-ით:

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "rest"}'
```

პასუხი დაუმუშავებელ `token`-ს ერთხელ შეიცავს.

#### ბოტ-ტოკენების გამოყენება

ბოტ-ტოკენები იგზავნება ისევე, როგორც access ტოკენები:

```bash
curl -H "Authorization: Bearer opr_abc123..." \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

#### ბოტ-ტოკენის თვისებები

| თვისება | აღწერა |
|----------|-------------|
| პრეფიქსი | `opr_` |
| მასშტაბი | ერთი სამუშაო სივრცე |
| ნებართვები | `read` (უსაფრთხო HTTP მეთოდები; ნაგულისხმევი), `write` (ამატებს არაუსაფრთხო მეთოდებს), `admin` (ასევე ითვლება სამუშაო სივრცის ადმინისტრატორად) |
| სატრანსპორტო ზედაპირი | `rest` (ნაგულისხმევი), `mcp_http`, `mcp_sse`, `mcp_stdio`, `cli` ან `cli_tools_call`; ტოკენი ნებისმიერ სხვა ტრანსპორტზე უარყოფილია |
| ვადა | არასავალდებულო `expires_at` |
| იდენტობა | ქმნის ბოტ-მომხმარებელს; მოქმედებები ამ ბოტის სახელით აღირიცხება |

ვებ-ინტერფეისში შექმნილი ტოკენები `rest` ზედაპირს იყენებენ. MCP სერვერისა და CLI-ისთვის იხილეთ [ბოტ-ტოკენები](/ka/sylvode/workspace/#bot-tokens).

### ავთენტიფიკაციის endpoint-ების შეჯამება

| Endpoint | მეთოდი | აღწერა |
|----------|--------|-------------|
| `/api/v1/auth/register` | POST | ანგარიშის შექმნა; ღიაა, სანამ არცერთი მომხმარებელი არ არსებობს, შემდეგ კი სისტემის ადმინისტრატორის ტოკენს მოითხოვს |
| `/api/v1/auth/login` | POST | შესვლა და ტოკენების მიღება |
| `/api/v1/auth/refresh` | POST | ტოკენების წყვილის განახლება |
| `/api/v1/auth/logout` | POST | გასვლა |
| `/api/v1/auth/me` | GET | მიმდინარე მომხმარებელი |
| `/api/v1/auth/me/profile` | PUT | სახელის, ელფოსტისა და ავატარის განახლება |
| `/api/v1/auth/me/password` | PUT | პაროლის შეცვლა |
| `/api/v1/auth/me/preferences` | GET, PUT | შეტყობინებების პარამეტრები |

### შემდეგი ნაბიჯები

- [endpoint-ების ცნობარი](#endpoints) -- endpoint-ების სია
- [MCP სერვერი](/ka/sylvode/mcp-server/) -- ბოტ-ტოკენები MCP-სთან
- [წევრები და ნებართვები](/ka/sylvode/workspace/#members) -- როლები

---

## API endpoint-ების ცნობარი {#endpoints}

ამ გვერდზე ჩამოთვლილია ძირითადი მოდულების endpoint-ები. ყველა გზა `/api/v1`-ის ქვეშაა, თუ სხვა რამ არ არის მითითებული, და ყველა მათგანი ავთენტიფიკაციას მოითხოვს, გარდა მონიშნულებისა. ფორმებს, Flow-ს, დანამატებს, პროექტის ტიპებსა და სცენარების შაბლონებს დამატებითი endpoint-ები აქვთ, რომლებიც აქ ჩამოთვლილი არ არის; ყველა მარშრუტს არეგისტრირებს `apps/api/src/main.rs`.

გზის პარამეტრები ჩაწერილია როგორც `{name}`.

### ავთენტიფიკაცია

| მეთოდი | Endpoint | აღწერა | ავთენტიფიკაცია |
|--------|----------|-------------|------|
| POST | `/api/v1/auth/register` | ანგარიშის შექმნა; ღიაა მხოლოდ მანამ, სანამ არცერთი მომხმარებელი არ არსებობს | ადმინისტრატორის ტოკენი პირველი ანგარიშის შემდეგ |
| POST | `/api/v1/auth/login` | შესვლა და ტოკენების მიღება | არა |
| POST | `/api/v1/auth/refresh` | ტოკენების წყვილის განახლება | არა (refresh ტოკენი) |
| POST | `/api/v1/auth/logout` | გასვლა | -- |
| GET | `/api/v1/auth/me` | მიმდინარე მომხმარებელი | დიახ |
| PUT | `/api/v1/auth/me/profile` | პროფილის განახლება | დიახ |
| PUT | `/api/v1/auth/me/password` | პაროლის შეცვლა | დიახ |
| GET, PUT | `/api/v1/auth/me/preferences` | შეტყობინებების პარამეტრები | დიახ |

### სამუშაო სივრცეები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/workspaces` | მომხმარებლის სამუშაო სივრცეების ჩამოთვლა |
| POST | `/api/v1/workspaces` | სამუშაო სივრცის შექმნა (`slug`, `name`) |
| GET | `/api/v1/workspaces/{id}` | სამუშაო სივრცის მიღება |
| PUT | `/api/v1/workspaces/{id}` | სამუშაო სივრცის განახლება |
| DELETE | `/api/v1/workspaces/{id}` | სამუშაო სივრცის წაშლა |
| GET | `/api/v1/workspaces/{workspace_id}/activities` | სამუშაო სივრცის აქტივობის ლენტი |

### სამუშაო სივრცის წევრები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | წევრების ჩამოთვლა |
| POST | `/api/v1/workspaces/{workspace_id}/members` | წევრის დამატება (`user_id`, `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | წევრის როლის შეცვლა |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | წევრის წაშლა |
| GET | `/api/v1/workspaces/{workspace_id}/users` | დასამატებელი მომხმარებლების ძიება |

### ბოტ-ტოკენები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/bots` | ბოტ-ტოკენების ჩამოთვლა |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | ბოტ-ტოკენის შექმნა |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | ბოტ-ტოკენის გაუქმება |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | ბოტების ოპერაციების ჩანაწერები |

### პროექტები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/projects` | პროექტების ჩამოთვლა |
| POST | `/api/v1/workspaces/{workspace_id}/projects` | პროექტის შექმნა |
| GET | `/api/v1/projects/{id}` | პროექტის მიღება |
| PUT | `/api/v1/projects/{id}` | პროექტის განახლება |
| DELETE | `/api/v1/projects/{id}` | პროექტის წაშლა |
| GET | `/api/v1/projects/{project_id}/activities` | პროექტის აქტივობის ლენტი |
| GET | `/api/v1/projects/{project_id}/board` | Kanban-დაფის მონაცემები |
| GET | `/api/v1/export/project/{id}` | პროექტის ექსპორტი |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | პროექტის იმპორტი |

### Issue-ები (სამუშაო ერთეულები)

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/issues` | Issue-ების ჩამოთვლა (`page`, `per_page`, `state`, `assignee_id`, `priority`, `label_ids`, `sort_by`, `sort_order`) |
| POST | `/api/v1/projects/{project_id}/issues` | Issue-ის შექმნა |
| GET | `/api/v1/issues/{id}` | Issue-ის მიღება UUID-ით |
| GET | `/api/v1/issues/by-identifier/{identifier}` | Issue-ის მიღება იდენტიფიკატორით, მაგალითად `API-42` |
| PUT | `/api/v1/issues/{id}` | Issue-ის განახლება |
| DELETE | `/api/v1/issues/{id}` | Issue-ის წაშლა |
| GET | `/api/v1/issues/{issue_id}/activities` | Issue-ის აქტივობის ლენტი |
| GET | `/api/v1/my/issues` | მიმდინარე მომხმარებლის issue-ები |

#### Issue-ის ველები (შექმნა/განახლება)

```json
{
  "title": "string (required on create)",
  "description": "string",
  "state": "a state key of the project's effective workflow",
  "priority": "low | medium | high | urgent",
  "assignee_id": "uuid",
  "sprint_id": "uuid",
  "due_at": "date-time"
}
```

### კომენტარები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/issues/{issue_id}/comments` | Issue-ის კომენტარების ჩამოთვლა |
| POST | `/api/v1/issues/{issue_id}/comments` | კომენტარის შექმნა (`content`, არასავალდებულო `mentions`) |
| PUT | `/api/v1/comments/{id}` | კომენტარის განახლება |
| DELETE | `/api/v1/comments/{id}` | კომენტარის წაშლა |

### ეტიკეტები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/labels` | სამუშაო სივრცის ეტიკეტების ჩამოთვლა |
| POST | `/api/v1/workspaces/{workspace_id}/labels` | ეტიკეტის შექმნა |
| GET | `/api/v1/projects/{project_id}/labels` | პროექტისთვის ხელმისაწვდომი ეტიკეტები |
| PUT | `/api/v1/labels/{id}` | ეტიკეტის განახლება |
| DELETE | `/api/v1/labels/{id}` | ეტიკეტის წაშლა |
| GET | `/api/v1/issues/{issue_id}/labels` | Issue-ის ეტიკეტების ჩამოთვლა |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | ეტიკეტის დამატება issue-ზე |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | რამდენიმე ეტიკეტის დამატება (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | ეტიკეტის მოხსნა issue-დან |

### Sprint-ები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/sprints` | Sprint-ების ჩამოთვლა |
| POST | `/api/v1/projects/{project_id}/sprints` | Sprint-ის შექმნა |
| PUT | `/api/v1/sprints/{id}` | Sprint-ის განახლება |
| DELETE | `/api/v1/sprints/{id}` | Sprint-ის წაშლა |

### სამუშაო პროცესები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET, POST | `/api/v1/workspaces/{workspace_id}/workflows` | სამუშაო პროცესების ჩამოთვლა ან შექმნა |
| GET, PUT, DELETE | `/api/v1/workflows/{workflow_id}` | სამუშაო პროცესის წაკითხვა, განახლება ან წაშლა |
| GET, POST | `/api/v1/workflows/{workflow_id}/states` | მდგომარეობების ჩამოთვლა ან დამატება |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | მდგომარეობების გადალაგება |
| PUT, DELETE | `/api/v1/workflow-states/{state_id}` | მდგომარეობის განახლება ან წაშლა |
| PUT | `/api/v1/projects/{project_id}/workflow` | სამუშაო პროცესის მინიჭება პროექტისთვის |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | პროექტის მოქმედი სამუშაო პროცესი |

### წინადადებები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/proposals` | წინადადებების ჩამოთვლა (`status`, `proposal_type`, `domain`, `page`, `per_page`, `sort`) |
| POST | `/api/v1/proposals` | წინადადების შექმნა |
| GET, PATCH, DELETE | `/api/v1/proposals/{id}` | წინადადების წაკითხვა, განახლება ან წაშლა (განახლება და წაშლა მხოლოდ `draft`-ში) |
| POST | `/api/v1/proposals/{id}/submit` | Draft-ის წარდგენა (ავტორი) |
| POST | `/api/v1/proposals/{id}/start-voting` | ხმის მიცემის დაწყება (ავტორი) |
| POST | `/api/v1/proposals/{id}/archive` | დაარქივება (ავტორი ან ადმინისტრატორი) |
| GET, POST | `/api/v1/proposals/{id}/votes` | ხმების ჩამოთვლა ან ხმის მიცემა (`choice`, `reason`) |
| DELETE | `/api/v1/proposals/{id}/votes/mine` | თქვენი ხმის გაწვევა |
| GET, POST | `/api/v1/proposals/{id}/comments` | წინადადების კომენტარების ჩამოთვლა ან დამატება |
| GET, POST | `/api/v1/proposals/{id}/issues` | Issue-ების ჩამოთვლა ან დაკავშირება |
| DELETE | `/api/v1/proposals/{proposal_id}/issues/{issue_id}` | Issue-ის კავშირის გაწყვეტა |
| GET | `/api/v1/proposals/{id}/decision` | წინადადების გადაწყვეტილება |
| GET | `/api/v1/proposals/{id}/timeline`, `/api/v1/proposals/{id}/chain` | ქრონოლოგია და ჯაჭვი |

### ვეტო

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET, POST, DELETE | `/api/v1/proposals/{id}/veto` | ვეტოს წაკითხვა, გამოყენება ან გაწვევა |
| POST | `/api/v1/proposals/{id}/veto/escalation` | ვეტოს ესკალაცია (წინადადების ავტორი) |
| POST | `/api/v1/proposals/{id}/veto/escalation/vote` | ესკალაციაზე ხმის მიცემა (`overturn`) |
| GET, POST, DELETE | `/api/v1/vetoers` | ვეტოს უფლების მქონეთა ჩამოთვლა, უფლების მინიჭება ან გაუქმება |

### მმართველობა და გადაწყვეტილებები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET, PUT | `/api/v1/governance/config` | მმართველობის კონფიგურაცია პროექტის დონეზე (`project_id`) |
| GET | `/api/v1/governance/audit-logs` | მმართველობის აუდიტის ჟურნალები |
| GET | `/api/v1/decisions` | გადაწყვეტილებების ჩამოთვლა |
| GET | `/api/v1/decisions/{id}` | გადაწყვეტილების მიღება |
| GET | `/api/v1/decisions/analytics` | გადაწყვეტილებების ანალიტიკა |
| GET, POST, PATCH, DELETE | `/api/v1/proposals/{id}/impact-review` | წინადადების ზეგავლენის მიმოხილვა |
| GET | `/api/v1/impact-reviews` | ზეგავლენის მიმოხილვების ჩამოთვლა |
| GET, POST, PUT, DELETE | `/api/v1/proposal-templates`, `/api/v1/proposal-templates/{id}` | წინადადებების შაბლონები |

### ნდობის ქულები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/trust-scores` | ნდობის ქულების ჩამოთვლა |
| GET | `/api/v1/trust-scores/{user_id}` | მომხმარებლის ნდობის ქულები |
| GET | `/api/v1/trust-scores/{user_id}/history` | მომხმარებლის ქულის ისტორია |
| GET | `/api/v1/trust-scores/{user_id}/{domain}` | მომხმარებლის ქულა ერთ სფეროში |
| GET, POST | `/api/v1/trust-scores/appeals` | გასაჩივრებების ჩამოთვლა ან შეტანა (`log_id`, `reason`) |
| GET, PATCH, DELETE | `/api/v1/trust-scores/appeals/{id}` | გასაჩივრების წაკითხვა, განხილვა ან წაშლა |

### AI მონაწილეები და ამოცანები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET, POST | `/api/v1/projects/{project_id}/ai-participants` | AI მონაწილეების ჩამოთვლა ან რეგისტრაცია |
| GET, PATCH, DELETE | `/api/v1/projects/{project_id}/ai-participants/{id}` | AI მონაწილის წაკითხვა, განახლება ან წაშლა |
| GET | `/api/v1/projects/{project_id}/ai-participants/{id}/stats` | AI მონაწილის სტატისტიკა |
| GET, POST | `/api/v1/projects/{project_id}/ai/tasks` | AI ამოცანების ჩამოთვლა ან შექმნა |
| POST | `/api/v1/ai/callbacks/task/{task_id}/progress` | ამოცანის პროგრესის შეტყობინება |
| POST | `/api/v1/ai/callbacks/task/{task_id}/complete` | ამოცანის დასრულება |
| POST | `/api/v1/ai/callbacks/task/{task_id}/fail` | ამოცანის წარუმატებლად მონიშვნა |

### ფაილის ატვირთვა

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| POST | `/api/v1/upload` | ფაილის ატვირთვა (`multipart/form-data`, ველი `file`, მაქსიმუმ 50 MB) |
| GET | `/api/v1/uploads/{file_name}` | ატვირთული ფაილის ჩამოტვირთვა |

დაშვებული გაფართოებები: `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`.

### Webhook-ები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/webhooks` | Webhook-ების ჩამოთვლა |
| POST | `/api/v1/workspaces/{workspace_id}/webhooks` | Webhook-ის შექმნა (`url`, `events`; არასავალდებულო `name`, `secret`, `active`, `bot_user_id`) |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Webhook-ის მიღება |
| PATCH | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Webhook-ის განახლება |
| DELETE | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Webhook-ის წაშლა |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` | მიწოდების ჩანაწერები |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries/{delivery_id}` | მიწოდების ერთი ჩანაწერი |

`events` იღებს ზუსტად ამ 14 სახელს: `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`. იხილეთ [სამუშაო სივრცის webhook-ები](/ka/sylvode/workspace/#webhooks).

### შეტყობინებები

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/notifications` | შეტყობინებების ჩამოთვლა |
| GET | `/api/v1/notifications/unread-count` | წაუკითხავების რაოდენობა |
| PATCH ან PUT | `/api/v1/notifications/{id}/read` | ერთის წაკითხულად მონიშვნა |
| PATCH ან PUT | `/api/v1/notifications/read-all` | ყველას წაკითხულად მონიშვნა |
| DELETE | `/api/v1/notifications/{id}` | შეტყობინების წაშლა |

### ძიება

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET | `/api/v1/search?q=<query>` | ქვესტრიქონის ძიება issue-ებში, პროექტებსა და კომენტარებში (`type`, `limit`) |

### ადმინისტრირება

| მეთოდი | Endpoint | აღწერა |
|--------|----------|-------------|
| GET, POST | `/api/v1/admin/users` | მომხმარებლების ჩამოთვლა ან შექმნა (სისტემის ადმინისტრატორი) |
| GET, PUT, DELETE | `/api/v1/admin/users/{id}` | მომხმარებლის წაკითხვა, განახლება ან წაშლა (სისტემის ადმინისტრატორი) |
| PATCH | `/api/v1/admin/users/{id}/status` | მომხმარებლის ჩართვა ან გამორთვა |
| PUT | `/api/v1/admin/users/{id}/password` | მომხმარებლის პაროლის აღდგენა |
| GET | `/api/v1/admin/stats` | სისტემის სტატისტიკა |

### ჯანმრთელობა

ეს ორი გზა `/api/v1`-ის გარეთაა.

| მეთოდი | Endpoint | აღწერა | ავთენტიფიკაცია |
|--------|----------|-------------|------|
| GET | `/health` | სიცოცხლისუნარიანობა | არა |
| GET | `/ready` | მზადყოფნა, მონაცემთა ბაზის ping-ის ჩათვლით | არა |

### შემდეგი ნაბიჯები

- [ავთენტიფიკაცია](#authentication) -- ტოკენები
- [API-ს მიმოხილვა](/ka/sylvode/api/) -- პასუხის ფორმატი და შეთანხმებები
- [MCP სერვერი](/ka/sylvode/mcp-server/) -- AI-სთვის მოსახერხებელი ინტერფეისი
