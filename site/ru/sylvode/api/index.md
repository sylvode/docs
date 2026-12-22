---
title: Обзор REST API
description: Sylvode предоставляет REST API под /api/v1 для рабочих пространств, проектов, задач, управления, форм, Flow и многого другого. Конверт ответа, коды ошибок, пагинация и проверки работоспособности.
---
# Обзор REST API

Sylvode предоставляет REST API, построенный на **Rust** и **Axum**. Все маршруты находятся под `/api/v1`, кроме неверсионированных `/health` и `/ready`. Запросы и ответы передаются в формате JSON, а запросы аутентифицируются с помощью JWT-токена доступа или токена бота рабочего пространства.

## Базовый URL

```
http://localhost:8081/api/v1
```

`8081` — порт API, публикуемый входящим в комплект compose-стеком, и порт, который API прослушивает по умолчанию. nginx фронтенда проксирует `/api` на API, поэтому за фронтендом тот же API доступен по адресу `http://localhost:3000/api/v1`; в продакшен-развёртываниях его обычно открывают через URL фронтенда.

## Формат ответа

Ответы используют единый JSON-конверт.

### Успех

```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

### Ошибка

```json
{
  "code": 400,
  "message": "Detailed error description"
}
```

::: warning HTTP-статус
Ошибки сообщаются в конверте. HTTP-статус ответа API равен `200` как при успехе, так и при ошибке, поэтому проверяйте `code`, а не HTTP-статус.
:::

Коды ошибок в конверте:

| Код | Значение |
|-----|----------|
| 400 | Некорректный запрос (ошибка валидации) |
| 401 | Не авторизован (токен отсутствует или недействителен) |
| 403 | Запрещено (недостаточно прав) |
| 404 | Не найдено |
| 409 | Конфликт (например, email уже зарегистрирован) |
| 500 | Внутренняя ошибка или ошибка базы данных |

Flow и другие более новые эндпоинты добавляют в конверт ошибки стабильную строку `error_code` и, где это уместно, объект `details`.

## Категории API

Все пути указаны относительно `/api/v1`:

| Категория | Пути | Описание |
|-----------|------|----------|
| [Аутентификация](#authentication) | `/auth/*` | Регистрация, вход, обновление токена, выход, текущий пользователь |
| Администрирование | `/admin/*` | Управление пользователями и статистика (системные администраторы) |
| Рабочие пространства и участники | `/workspaces`, `/workspaces/{id}/members`, `/workspaces/{id}/users` | Рабочие пространства, участники, поиск пользователей |
| Токены ботов | `/workspaces/{id}/bots`, `/workspaces/{id}/bot-operation-logs` | Управление токенами ботов и записи операций |
| Проекты | `/workspaces/{id}/projects`, `/projects/{id}` | CRUD проектов, ресурсы, контекст, плагины |
| Задачи | `/projects/{id}/issues`, `/issues/{id}`, `/issues/by-identifier/{identifier}` | CRUD задач, комментарии, метки, активность |
| Доска | `/projects/{id}/board` | Данные kanban-доски |
| Рабочие процессы | `/workspaces/{id}/workflows`, `/workflows/*`, `/workflow-states/*` | Пользовательские рабочие процессы |
| Спринты | `/projects/{id}/sprints`, `/sprints/{id}` | CRUD спринтов |
| Метки | `/workspaces/{id}/labels`, `/labels/{id}` | CRUD меток |
| Поиск | `/search` | Поиск по подстроке в задачах, проектах и комментариях |
| Управление | `/proposals/*`, `/decisions/*`, `/governance/*`, `/trust-scores/*`, `/vetoers`, `/impact-reviews/*`, `/proposal-templates/*` | Центр управления |
| AI | `/projects/{id}/ai-participants/*`, `/projects/{id}/ai/tasks`, `/ai/callbacks/*` | AI-участники, задачи и обратные вызовы |
| Формы | `/forms/*`, `/form-records/*`, `/form-views/*`, `/form-attachments/*` | Универсальные формы |
| Flow | `/workspaces/{id}/features/flow`, `/flow/*`, `/collab/*` | Объекты Flow и совместная работа |
| Файлы | `/upload`, `/uploads/*` | Загрузка и скачивание файлов |
| Webhook | `/workspaces/{id}/webhooks/*` | CRUD webhook и записи доставок |
| Уведомления | `/notifications/*` | Уведомления в приложении |

Эндпоинты основных модулей описаны в [Справочнике эндпоинтов](#endpoints).

## Тип содержимого

Запросы `POST`, `PUT` и `PATCH` отправляют `Content-Type: application/json`, кроме загрузки файлов, которая использует `multipart/form-data`.

## Пагинация

Эндпоинты списков с пагинацией принимают `page` и `per_page`:

```bash
curl "http://localhost:8081/api/v1/projects/<id>/issues?page=1&per_page=20" \
  -H "Authorization: Bearer <token>"
```

Для задач `per_page` по умолчанию равен 15 и ограничен значением 100.

## Поиск

Эндпоинт поиска находит задачи, проекты и комментарии по подстроке без учёта регистра:

```bash
curl "http://localhost:8081/api/v1/search?q=authentication" \
  -H "Authorization: Bearer <token>"
```

## Проверки работоспособности

Два эндпоинта не требуют аутентификации:

```bash
# Liveness: {"code":0,"message":"success","data":{"status":"ok","service":"api"}}
curl http://localhost:8081/health

# Readiness: pings the database
curl http://localhost:8081/ready
```

## Следующие шаги

- [Аутентификация](#authentication) -- JWT-аутентификация и токены ботов
- [Справочник эндпоинтов](#endpoints) -- Список эндпоинтов
- [MCP-сервер](/ru/sylvode/mcp-server/) -- Удобный для AI интерфейс со 140 инструментами

---

## Аутентификация {#authentication}

Sylvode использует **JWT-токены доступа и обновления** для пользователей и **токены ботов** для AI-ассистентов, MCP-сервера, CLI `sylvode` и другой автоматизации.

### Аутентификация пользователей (JWT)

#### Регистрация

`POST /api/v1/auth/register` принимает `email`, `name` и `password` (не менее 8 символов):

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "Jane Doe",
    "password": "SecurePassword123"
  }'
```

Ответ:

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

Ответ также устанавливает токены доступа и обновления в виде cookie.

::: tip Кто может зарегистрироваться
Пока в базе данных нет пользователей, регистрация открыта, и новая учётная запись получает системную роль `admin`. После этого запрос должен содержать токен доступа системного администратора, а новая учётная запись получает роль `user`. Страницы регистрации в веб-интерфейсе нет; администраторы создают учётные записи в разделе **Admin → Users**.
:::

#### Вход

```bash
curl -X POST http://localhost:8081/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123"
  }'
```

Ответ имеет ту же структуру, что и ответ на регистрацию: `user` с его `role` и `tokens`. Пользователи-боты не могут входить.

#### Использование токена доступа

Передавайте токен доступа в заголовке `Authorization`:

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/workspaces
```

#### Обновление токена

Когда срок действия токена доступа истекает, используйте токен обновления, чтобы получить новую пару. Токен обновления можно передать в теле запроса или, из браузера, в виде cookie `refresh_token`:

```bash
curl -X POST http://localhost:8081/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "eyJ..."}'
```

#### Текущий пользователь

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/auth/me
```

Возвращает текущего пользователя, включая `role` (`admin` или `user`).

### Настройка токенов

Подпись и время жизни токенов задаются в разделе `[auth]` файла конфигурации, а не в переменных окружения:

| Ключ | По умолчанию | Описание |
|------|--------------|----------|
| `jwt_secret` | нет; **обязателен** | Подписывает каждый токен доступа и обновления. Не менее 16 символов; рекомендуется 64 шестнадцатеричных символа |
| `access_ttl_seconds` | `1296000` (15 дней) | Время жизни токена доступа |
| `refresh_ttl_seconds` | `1728000` (20 дней) | Время жизни токена обновления |

```toml
[auth]
jwt_secret = "<output of openssl rand -hex 32>"
access_ttl_seconds = 86400
refresh_ttl_seconds = 1728000
```

::: danger Безопасность в продакшене
Генерируйте `jwt_secret` командой `openssl rand -hex 32` и храните его в секрете. Его смена делает недействительными все выданные токены. Значения-заглушки отклоняются при запуске.
:::

### Аутентификация с помощью токенов ботов

Токены ботов аутентифицируют AI-ассистентов и автоматизированные инструменты. Они принадлежат одному рабочему пространству и используют префикс `opr_`.

#### Создание токенов ботов

Владельцы и администраторы рабочего пространства создают токены ботов в веб-интерфейсе (**Workspace → Members**) или через API:

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "rest"}'
```

Ответ один раз содержит исходный `token`.

#### Использование токенов ботов

Токены ботов передаются так же, как токены доступа:

```bash
curl -H "Authorization: Bearer opr_abc123..." \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

#### Свойства токена бота

| Свойство | Описание |
|----------|----------|
| Префикс | `opr_` |
| Область | Одно рабочее пространство |
| Права | `read` (безопасные HTTP-методы; по умолчанию), `write` (добавляет небезопасные методы), `admin` (также считается администратором рабочего пространства) |
| Транспортная поверхность | `rest` (по умолчанию), `mcp_http`, `mcp_sse`, `mcp_stdio`, `cli` или `cli_tools_call`; на любом другом транспорте токен отклоняется |
| Срок действия | Необязательный `expires_at` |
| Идентичность | Создаёт пользователя-бота; действия записываются от имени этого бота |

Токены, созданные в веб-интерфейсе, используют поверхность `rest`. Для MCP-сервера и CLI см. [Токены ботов](/ru/sylvode/workspace/#bot-tokens).

### Сводка эндпоинтов аутентификации

| Эндпоинт | Метод | Описание |
|----------|-------|----------|
| `/api/v1/auth/register` | POST | Создать учётную запись; открыт, пока нет ни одного пользователя, затем требует токен системного администратора |
| `/api/v1/auth/login` | POST | Войти и получить токены |
| `/api/v1/auth/refresh` | POST | Обновить пару токенов |
| `/api/v1/auth/logout` | POST | Выйти |
| `/api/v1/auth/me` | GET | Текущий пользователь |
| `/api/v1/auth/me/profile` | PUT | Обновить имя, email и аватар |
| `/api/v1/auth/me/password` | PUT | Сменить пароль |
| `/api/v1/auth/me/preferences` | GET, PUT | Настройки уведомлений |

### Следующие шаги

- [Справочник эндпоинтов](#endpoints) -- Список эндпоинтов
- [MCP-сервер](/ru/sylvode/mcp-server/) -- Токены ботов с MCP
- [Участники и права доступа](/ru/sylvode/workspace/#members) -- Роли

---

## Справочник эндпоинтов API {#endpoints}

На этой странице перечислены эндпоинты основных модулей. Все пути находятся под `/api/v1`, если не указано иное, и все требуют аутентификации, кроме отмеченных. У форм, Flow, плагинов, типов проектов и шаблонов сценариев есть и другие эндпоинты, которые здесь не перечислены; все маршруты регистрирует `apps/api/src/main.rs`.

Параметры пути записываются как `{name}`.

### Аутентификация

| Метод | Эндпоинт | Описание | Аутентификация |
|-------|----------|----------|----------------|
| POST | `/api/v1/auth/register` | Создать учётную запись; открыт, только пока нет ни одного пользователя | Токен администратора после первой учётной записи |
| POST | `/api/v1/auth/login` | Войти и получить токены | Нет |
| POST | `/api/v1/auth/refresh` | Обновить пару токенов | Нет (токен обновления) |
| POST | `/api/v1/auth/logout` | Выйти | -- |
| GET | `/api/v1/auth/me` | Текущий пользователь | Да |
| PUT | `/api/v1/auth/me/profile` | Обновить профиль | Да |
| PUT | `/api/v1/auth/me/password` | Сменить пароль | Да |
| GET, PUT | `/api/v1/auth/me/preferences` | Настройки уведомлений | Да |

### Рабочие пространства

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/workspaces` | Список рабочих пространств пользователя |
| POST | `/api/v1/workspaces` | Создать рабочее пространство (`slug`, `name`) |
| GET | `/api/v1/workspaces/{id}` | Получить рабочее пространство |
| PUT | `/api/v1/workspaces/{id}` | Обновить рабочее пространство |
| DELETE | `/api/v1/workspaces/{id}` | Удалить рабочее пространство |
| GET | `/api/v1/workspaces/{workspace_id}/activities` | Лента активности рабочего пространства |

### Участники рабочего пространства

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | Список участников |
| POST | `/api/v1/workspaces/{workspace_id}/members` | Добавить участника (`user_id`, `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Изменить роль участника |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Удалить участника |
| GET | `/api/v1/workspaces/{workspace_id}/users` | Поиск пользователей для добавления |

### Токены ботов

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/workspaces/{workspace_id}/bots` | Список токенов ботов |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | Создать токен бота |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | Отозвать токен бота |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | Записи операций ботов |

### Проекты

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/workspaces/{workspace_id}/projects` | Список проектов |
| POST | `/api/v1/workspaces/{workspace_id}/projects` | Создать проект |
| GET | `/api/v1/projects/{id}` | Получить проект |
| PUT | `/api/v1/projects/{id}` | Обновить проект |
| DELETE | `/api/v1/projects/{id}` | Удалить проект |
| GET | `/api/v1/projects/{project_id}/activities` | Лента активности проекта |
| GET | `/api/v1/projects/{project_id}/board` | Данные kanban-доски |
| GET | `/api/v1/export/project/{id}` | Экспортировать проект |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | Импортировать проект |

### Задачи (рабочие элементы)

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/projects/{project_id}/issues` | Список задач (`page`, `per_page`, `state`, `assignee_id`, `priority`, `label_ids`, `sort_by`, `sort_order`) |
| POST | `/api/v1/projects/{project_id}/issues` | Создать задачу |
| GET | `/api/v1/issues/{id}` | Получить задачу по UUID |
| GET | `/api/v1/issues/by-identifier/{identifier}` | Получить задачу по идентификатору, например `API-42` |
| PUT | `/api/v1/issues/{id}` | Обновить задачу |
| DELETE | `/api/v1/issues/{id}` | Удалить задачу |
| GET | `/api/v1/issues/{issue_id}/activities` | Лента активности задачи |
| GET | `/api/v1/my/issues` | Задачи текущего пользователя |

#### Поля задачи (создание/обновление)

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

### Комментарии

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/issues/{issue_id}/comments` | Список комментариев к задаче |
| POST | `/api/v1/issues/{issue_id}/comments` | Создать комментарий (`content`, необязательно `mentions`) |
| PUT | `/api/v1/comments/{id}` | Обновить комментарий |
| DELETE | `/api/v1/comments/{id}` | Удалить комментарий |

### Метки

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/workspaces/{workspace_id}/labels` | Список меток рабочего пространства |
| POST | `/api/v1/workspaces/{workspace_id}/labels` | Создать метку |
| GET | `/api/v1/projects/{project_id}/labels` | Метки, доступные проекту |
| PUT | `/api/v1/labels/{id}` | Обновить метку |
| DELETE | `/api/v1/labels/{id}` | Удалить метку |
| GET | `/api/v1/issues/{issue_id}/labels` | Список меток задачи |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | Добавить метку к задаче |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | Добавить несколько меток (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | Удалить метку из задачи |

### Спринты

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/projects/{project_id}/sprints` | Список спринтов |
| POST | `/api/v1/projects/{project_id}/sprints` | Создать спринт |
| PUT | `/api/v1/sprints/{id}` | Обновить спринт |
| DELETE | `/api/v1/sprints/{id}` | Удалить спринт |

### Рабочие процессы

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET, POST | `/api/v1/workspaces/{workspace_id}/workflows` | Список или создание рабочих процессов |
| GET, PUT, DELETE | `/api/v1/workflows/{workflow_id}` | Прочитать, обновить или удалить рабочий процесс |
| GET, POST | `/api/v1/workflows/{workflow_id}/states` | Список или добавление состояний |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | Изменить порядок состояний |
| PUT, DELETE | `/api/v1/workflow-states/{state_id}` | Обновить или удалить состояние |
| PUT | `/api/v1/projects/{project_id}/workflow` | Назначить рабочий процесс проекту |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | Действующий рабочий процесс проекта |

### Предложения

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/proposals` | Список предложений (`status`, `proposal_type`, `domain`, `page`, `per_page`, `sort`) |
| POST | `/api/v1/proposals` | Создать предложение |
| GET, PATCH, DELETE | `/api/v1/proposals/{id}` | Прочитать, обновить или удалить предложение (обновление и удаление — только в `draft`) |
| POST | `/api/v1/proposals/{id}/submit` | Подать черновик (автор) |
| POST | `/api/v1/proposals/{id}/start-voting` | Запустить голосование (автор) |
| POST | `/api/v1/proposals/{id}/archive` | Архивировать (автор или администратор) |
| GET, POST | `/api/v1/proposals/{id}/votes` | Список голосов или подача голоса (`choice`, `reason`) |
| DELETE | `/api/v1/proposals/{id}/votes/mine` | Отозвать свой голос |
| GET, POST | `/api/v1/proposals/{id}/comments` | Список или добавление комментариев к предложению |
| GET, POST | `/api/v1/proposals/{id}/issues` | Список или связывание задач |
| DELETE | `/api/v1/proposals/{proposal_id}/issues/{issue_id}` | Отвязать задачу |
| GET | `/api/v1/proposals/{id}/decision` | Решение по предложению |
| GET | `/api/v1/proposals/{id}/timeline`, `/api/v1/proposals/{id}/chain` | Хронология и цепочка |

### Вето

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET, POST, DELETE | `/api/v1/proposals/{id}/veto` | Прочитать, наложить или отозвать вето |
| POST | `/api/v1/proposals/{id}/veto/escalation` | Эскалировать вето (автор предложения) |
| POST | `/api/v1/proposals/{id}/veto/escalation/vote` | Голосовать по эскалации (`overturn`) |
| GET, POST, DELETE | `/api/v1/vetoers` | Список, предоставление или отзыв права вето |

### Управление и решения

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET, PUT | `/api/v1/governance/config` | Конфигурация управления для проекта (`project_id`) |
| GET | `/api/v1/governance/audit-logs` | Журналы аудита управления |
| GET | `/api/v1/decisions` | Список решений |
| GET | `/api/v1/decisions/{id}` | Получить решение |
| GET | `/api/v1/decisions/analytics` | Аналитика решений |
| GET, POST, PATCH, DELETE | `/api/v1/proposals/{id}/impact-review` | Оценка влияния предложения |
| GET | `/api/v1/impact-reviews` | Список оценок влияния |
| GET, POST, PUT, DELETE | `/api/v1/proposal-templates`, `/api/v1/proposal-templates/{id}` | Шаблоны предложений |

### Оценки доверия

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/trust-scores` | Список оценок доверия |
| GET | `/api/v1/trust-scores/{user_id}` | Оценки доверия пользователя |
| GET | `/api/v1/trust-scores/{user_id}/history` | История оценок пользователя |
| GET | `/api/v1/trust-scores/{user_id}/{domain}` | Оценка пользователя в одном домене |
| GET, POST | `/api/v1/trust-scores/appeals` | Список или подача апелляций (`log_id`, `reason`) |
| GET, PATCH, DELETE | `/api/v1/trust-scores/appeals/{id}` | Прочитать, рассмотреть или удалить апелляцию |

### AI-участники и задачи

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET, POST | `/api/v1/projects/{project_id}/ai-participants` | Список или регистрация AI-участников |
| GET, PATCH, DELETE | `/api/v1/projects/{project_id}/ai-participants/{id}` | Прочитать, обновить или удалить AI-участника |
| GET | `/api/v1/projects/{project_id}/ai-participants/{id}/stats` | Статистика AI-участника |
| GET, POST | `/api/v1/projects/{project_id}/ai/tasks` | Список или создание AI-задач |
| POST | `/api/v1/ai/callbacks/task/{task_id}/progress` | Сообщить о ходе выполнения задачи |
| POST | `/api/v1/ai/callbacks/task/{task_id}/complete` | Завершить задачу |
| POST | `/api/v1/ai/callbacks/task/{task_id}/fail` | Отметить задачу как неудавшуюся |

### Загрузка файлов

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| POST | `/api/v1/upload` | Загрузить файл (`multipart/form-data`, поле `file`, не более 50 MB) |
| GET | `/api/v1/uploads/{file_name}` | Скачать загруженный файл |

Допустимые расширения: `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`.

### Webhook

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/workspaces/{workspace_id}/webhooks` | Список webhook |
| POST | `/api/v1/workspaces/{workspace_id}/webhooks` | Создать webhook (`url`, `events`; необязательно `name`, `secret`, `active`, `bot_user_id`) |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Получить webhook |
| PATCH | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Обновить webhook |
| DELETE | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Удалить webhook |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` | Записи доставок |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries/{delivery_id}` | Одна запись доставки |

`events` принимает ровно эти 14 имён: `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`. См. [Webhook рабочего пространства](/ru/sylvode/workspace/#webhooks).

### Уведомления

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/notifications` | Список уведомлений |
| GET | `/api/v1/notifications/unread-count` | Число непрочитанных |
| PATCH или PUT | `/api/v1/notifications/{id}/read` | Отметить одно как прочитанное |
| PATCH или PUT | `/api/v1/notifications/read-all` | Отметить все как прочитанные |
| DELETE | `/api/v1/notifications/{id}` | Удалить уведомление |

### Поиск

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/api/v1/search?q=<query>` | Поиск по подстроке в задачах, проектах и комментариях (`type`, `limit`) |

### Администрирование

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET, POST | `/api/v1/admin/users` | Список или создание пользователей (системный администратор) |
| GET, PUT, DELETE | `/api/v1/admin/users/{id}` | Прочитать, обновить или удалить пользователя (системный администратор) |
| PATCH | `/api/v1/admin/users/{id}/status` | Включить или отключить пользователя |
| PUT | `/api/v1/admin/users/{id}/password` | Сбросить пароль пользователя |
| GET | `/api/v1/admin/stats` | Системная статистика |

### Работоспособность

Эти два пути находятся вне `/api/v1`.

| Метод | Эндпоинт | Описание | Аутентификация |
|-------|----------|----------|----------------|
| GET | `/health` | Проверка активности (liveness) | Нет |
| GET | `/ready` | Проверка готовности (readiness), включая ping базы данных | Нет |

### Следующие шаги

- [Аутентификация](#authentication) -- Токены
- [Обзор API](/ru/sylvode/api/) -- Формат ответа и соглашения
- [MCP-сервер](/ru/sylvode/mcp-server/) -- Удобный для AI интерфейс
