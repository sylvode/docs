---
title: Задачи и отслеживание
description: Задачи (рабочие элементы) Sylvode — основная единица работы. Отслеживайте задачи, ошибки и функции с помощью состояний, приоритетов, исполнителей, спринтов, меток и комментариев.
---
# Задачи и отслеживание

Задачи, также называемые рабочими элементами (work items), — основная единица работы в Sylvode. Они представляют поручения, ошибки, функции или любую другую отслеживаемую часть работы в проекте.

## Поля задачи

| Поле | Имя в API | Обязательное | Описание |
|------|-----------|--------------|----------|
| Заголовок | `title` | Да | Краткое описание работы |
| Описание | `description` | Нет | Подробное описание |
| Состояние | `state` | Нет | Состояние действующего рабочего процесса проекта (см. [Рабочий процесс](#workflow)); по умолчанию — состояние проекта по умолчанию |
| Приоритет | `priority` | Нет | `low`, `medium`, `high` или `urgent`; по умолчанию `medium` |
| Исполнитель | `assignee_id` | Нет | Пользователь, ответственный за задачу, — человек или бот |
| Спринт | `sprint_id` | Нет | Спринт, к которому относится задача |
| Срок | `due_at` | Нет | Целевая дата завершения |
| Метки | -- | Нет | Добавляются через эндпоинты меток (см. [Метки](#labels)) |

## Идентификаторы задач

У каждой задачи есть удобочитаемый идентификатор, состоящий из ключа проекта и порядкового номера внутри проекта:

```
API-1, API-2, API-3, ...
FRONT-1, FRONT-2, ...
```

`GET /api/v1/issues/by-identifier/{identifier}` и инструмент MCP `work_items.get_by_identifier` находят задачу по идентификатору.

## Создание задач

### Через веб-интерфейс

1. Откройте представление **Issues** вашего проекта.
2. Создайте задачу и заполните заголовок и необязательные поля.
3. Сохраните.

### Через REST API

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

### Через MCP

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

### Через CLI

```bash
sylvode work-items create --project <project_uuid> --title "Implement user settings page" --state todo
```

## Комментарии

```bash
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"content": "Fixed in commit abc123. Ready for review."}'
```

Комментарии могут содержать `mentions` (UUID пользователей). Они также доступны через инструменты MCP `comments.create`, `comments.list` и `comments.delete`, а также через `sylvode comments list|create`.

## Лента активности

Изменения записываются в ленты активности, которые можно читать для задачи, проекта и рабочего пространства:

| Эндпоинт | Область |
|----------|---------|
| `GET /api/v1/issues/{issue_id}/activities` | Одна задача |
| `GET /api/v1/projects/{project_id}/activities` | Один проект |
| `GET /api/v1/workspaces/{workspace_id}/activities` | Одно рабочее пространство |

## Загрузка файлов

`POST /api/v1/upload` принимает `multipart/form-data` с полем `file` размером до 50 MB:

```bash
curl -X POST http://localhost:8081/api/v1/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@screenshot.png"
```

Или через MCP, с содержимым в кодировке base64:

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

Допустимые расширения: `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`. Инструменты MCP `work_items.create`, `work_items.update` и `comments.create` принимают аргумент `attachments`.

## Поиск

`GET /api/v1/search` находит задачи (заголовок и описание), проекты (имя, ключ и описание) и комментарии по подстроке без учёта регистра:

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/search?q=authentication&type=issue&limit=20"
```

`type` принимает значения `issue`, `project` или `comment` (если не указан — все три), а `limit` по умолчанию равен 50, максимум — 100. Инструмент MCP `search.all` и команда `sylvode search <QUERY>` используют тот же поиск; `work_items.search` ищет рабочие элементы во всех проектах, доступных вызывающему.

## Инструменты MCP

| Инструмент | Обязательные параметры | Описание |
|------------|------------------------|----------|
| `work_items.list` | `project_id` | Список задач проекта с фильтрами и пагинацией |
| `work_items.get` | `work_item_id` | Получить задачу по UUID |
| `work_items.get_by_identifier` | `identifier` | Получить задачу по идентификатору (например, `API-42`) |
| `work_items.create` | `project_id`, `title` | Создать задачу |
| `work_items.update` | `work_item_id` | Обновить задачу |
| `work_items.delete` | `work_item_id` | Удалить задачу |
| `work_items.search` | `query` | Поиск задач |
| `comments.create` | `work_item_id`, `content` | Добавить комментарий |
| `comments.list` | `work_item_id` | Список комментариев |
| `comments.delete` | `comment_id` | Удалить комментарий |
| `files.upload` | `filename`, `content_base64` | Загрузить файл |

## Следующие шаги

- [Состояния рабочего процесса](#workflow) -- Жизненный цикл задачи
- [Планирование спринтов](#sprints) -- Распределение задач по спринтам
- [Метки](#labels) -- Категоризация задач

---

## Состояния рабочего процесса {#workflow}

У каждой задачи в Sylvode есть **состояние**, отражающее её положение в рабочем процессе. Kanban-доска показывает по одной колонке на каждое состояние.

Sylvode поставляется со встроенным системным рабочим процессом из четырёх состояний и поддерживает пользовательские рабочие процессы. Рабочий процесс, применяемый к проекту, — его **действующий рабочий процесс** — определяется по проекту, затем по рабочему пространству, затем по системному значению по умолчанию.

### Встроенные состояния

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> DN["Done"]
```

| Состояние | Ключ | Категория | Начальное | Конечное |
|-----------|------|-----------|-----------|----------|
| Backlog | `backlog` | `active` | да | нет |
| Todo | `todo` | `active` | нет | нет |
| In Progress | `in_progress` | `active` | нет | нет |
| Done | `done` | `done` | нет | да |

Системный рабочий процесс по умолчанию изменить нельзя. Чтобы изменить состояния, создайте пользовательский рабочий процесс. Его категория `done` задаётся миграцией, которая его создаёт; создаваемые вами состояния выбирают категорию из перечисленных в разделе [Пользовательские рабочие процессы](#custom-workflows).

### Смена состояния

API проверяет только то, что новое состояние принадлежит действующему рабочему процессу проекта; он не ограничивает, какое состояние может следовать за каким. Любое состояние можно установить из любого другого.

Если передано состояние, не входящее в действующий рабочий процесс, запрос отклоняется с конвертом ошибки, у которого `code` равен `400`, а сообщение перечисляет допустимые состояния (`state must be one of: ...`).

### Пользовательские рабочие процессы {#custom-workflows}

Действующий рабочий процесс проекта определяется в следующем порядке:

```
Project workflow  >  Workspace workflow  >  System default
```

Рабочие процессы создаются в рабочем пространстве и назначаются проектам; в REST API нет эндпоинта, назначающего рабочий процесс всему рабочему пространству. Пользовательские рабочие процессы хранятся в таблицах `workflows` и `workflow_states` (миграция `0024_workflow_config.sql`).

Каждое состояние имеет следующие свойства:

| Поле | Тип | Описание |
|------|-----|----------|
| `key` | string | Машиночитаемый идентификатор (например, `in_review`), уникальный в пределах рабочего процесса |
| `display_name` | string | Удобочитаемое имя (например, "In Review") |
| `category` | string | `unstarted`, `active`, `completed` или `cancelled` (по умолчанию `active`) |
| `position` | integer | Порядок отображения, уникальный в пределах рабочего процесса |
| `color` | string | Цвет значка состояния |
| `is_initial` | boolean | Является ли это состояние состоянием по умолчанию для новых задач |
| `is_terminal` | boolean | Означает ли это состояние завершение |

#### Создание пользовательского рабочего процесса через API

**Шаг 1 -- Создайте рабочий процесс в рабочем пространстве:**

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/workflows \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Engineering Flow",
    "description": "Adds review and QA states"
  }'
```

**Шаг 2 -- Добавьте состояния в рабочий процесс:**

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

**Шаг 3 -- Назначьте рабочий процесс проекту:**

```bash
curl -X PUT http://localhost:8081/api/v1/projects/<project_id>/workflow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"workflow_id": "<workflow_id>"}'
```

Передача `"workflow_id": null` удаляет собственный рабочий процесс проекта, и снова применяется рабочий процесс рабочего пространства или системный.

#### Эндпоинты рабочих процессов

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| POST | `/api/v1/workspaces/{workspace_id}/workflows` | Создать рабочий процесс (`name`, необязательно `description`) |
| GET | `/api/v1/workspaces/{workspace_id}/workflows` | Список рабочих процессов |
| GET / PUT / DELETE | `/api/v1/workflows/{workflow_id}` | Прочитать, обновить или удалить рабочий процесс |
| GET / POST | `/api/v1/workflows/{workflow_id}/states` | Список состояний или добавление состояний |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | Изменить порядок состояний (`state_ids`) |
| PUT / DELETE | `/api/v1/workflow-states/{state_id}` | Обновить или удалить состояние |
| PUT | `/api/v1/projects/{project_id}/workflow` | Назначить рабочий процесс проекту (`workflow_id`) |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | Прочитать действующий рабочий процесс проекта |

В веб-интерфейсе рабочими процессами управляют в разделе **Workspace → Workflows**.

#### Пример: инженерный рабочий процесс из 6 состояний

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> IR["In Review"]
    IR --> QA["QA"]
    QA --> DN["Done"]
```

| Состояние | Ключ | Категория | Начальное | Конечное |
|-----------|------|-----------|-----------|----------|
| Backlog | `backlog` | `unstarted` | да | нет |
| Todo | `todo` | `unstarted` | нет | нет |
| In Progress | `in_progress` | `active` | нет | нет |
| In Review | `in_review` | `active` | нет | нет |
| QA | `qa` | `active` | нет | нет |
| Done | `done` | `completed` | нет | да |

### Kanban-доска

Представление **Board** проекта показывает задачи в виде карточек, по одной колонке на каждое состояние действующего рабочего процесса, в порядке состояний. `GET /api/v1/projects/{project_id}/board` возвращает данные доски.

### Изменение состояния через API

```bash
# Move an issue to "in_progress"
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"state": "in_progress"}'
```

### Изменение состояния через MCP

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

### Уровни приоритета

| Приоритет | Значение |
|-----------|----------|
| Низкий | `low` |
| Средний | `medium` (по умолчанию) |
| Высокий | `high` |
| Срочный | `urgent` |

### Следующие шаги

- [Планирование спринтов](#sprints) -- Распределение задач по спринтам
- [Метки](#labels) -- Категоризация задач
- [Обзор задач](/ru/sylvode/issues/) -- Поля задачи

---

## Управление спринтами {#sprints}

Спринты — это ограниченные по времени итерации для организации и отслеживания работы. Каждый спринт принадлежит проекту и имеет имя, необязательные даты и статус. В веб-интерфейсе спринтами управляют в представлении **Cycles** проекта.

### Создание спринта

#### Через API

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

#### Через MCP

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

### Поля спринта

| Поле | Имя в API | Обязательное | Описание |
|------|-----------|--------------|----------|
| Имя | `name` | Да | Название спринта (например, "Sprint 1") |
| Описание | `description` | Нет | Цель спринта или заметки |
| Дата начала | `start_date` | Нет | Дата начала спринта |
| Дата окончания | `end_date` | Нет | Дата окончания спринта |
| Статус | `status` | Нет | `planned` (по умолчанию), `active`, `completed` или `cancelled` |

Статус задаётся явно при создании или обновлении спринта. Смена статуса спринта на `active` генерирует webhook-событие `sprint.started`, а смена на `completed` — событие `sprint.completed`.

### Назначение задач спринтам

Задайте `sprint_id` задачи:

```bash
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"sprint_id": "<sprint_uuid>"}'
```

Инструменты MCP `work_items.create` и `work_items.update` также принимают `sprint_id`.

### Эндпоинты спринтов

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| POST | `/api/v1/projects/{project_id}/sprints` | Создать спринт |
| GET | `/api/v1/projects/{project_id}/sprints` | Список спринтов проекта |
| PUT | `/api/v1/sprints/{id}` | Обновить спринт, включая его статус |
| DELETE | `/api/v1/sprints/{id}` | Удалить спринт |

### Процесс планирования спринта

Типичный цикл:

1. **Создайте спринт** с датами начала и окончания; изначально он имеет статус `planned`.
2. **Просмотрите бэклог** и задайте `sprint_id` для задач, которые нужно включить.
3. **Назначьте приоритеты и исполнителей** для задач спринта.
4. **Запустите спринт**, установив ему статус `active`.
5. **Отслеживайте прогресс** на доске.
6. **Завершите спринт**, установив ему статус `completed`.

### Инструменты MCP

| Инструмент | Обязательные параметры | Описание |
|------------|------------------------|----------|
| `sprints.list` | `project_id` | Список спринтов проекта |
| `sprints.create` | `project_id`, `name` | Создать спринт; необязательно `description`, `start_date`, `end_date`, `status` |
| `sprints.update` | `sprint_id` | Обновить имя, даты или статус |
| `sprints.delete` | `sprint_id` | Удалить спринт |

CLI предоставляет команду `sylvode sprints list --project <PROJECT>`.

### Следующие шаги

- [Состояния рабочего процесса](#workflow) -- Состояния задач
- [Метки](#labels) -- Категоризация задач
- [Обзор задач](/ru/sylvode/issues/) -- Поля задачи

---

## Метки {#labels}

Метки служат для категоризации и фильтрации задач. У каждой метки есть имя, цвет и необязательное описание. Метки принадлежат **рабочему пространству**: их может использовать любой проект этого рабочего пространства, а запрос меток проекта возвращает метки его рабочего пространства.

### Создание меток

#### Через API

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

`name` обязателен; `color` и `description` необязательны.

#### Через MCP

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

### Примеры схем меток

Это лишь рекомендации; Sylvode не создаёт метки за вас.

#### По типу

| Метка | Цвет | Описание |
|-------|------|----------|
| `bug` | `#ef4444` (красный) | Что-то сломано |
| `feature` | `#3b82f6` (синий) | Запрос новой функции |
| `enhancement` | `#8b5cf6` (фиолетовый) | Улучшение существующей функции |
| `documentation` | `#06b6d4` (голубой) | Обновления документации |
| `refactor` | `#f59e0b` (янтарный) | Рефакторинг кода |

#### По приоритету

| Метка | Цвет | Описание |
|-------|------|----------|
| `P0-critical` | `#dc2626` (красный) | Продакшен не работает |
| `P1-high` | `#ea580c` (оранжевый) | Сломана крупная функция |
| `P2-medium` | `#eab308` (жёлтый) | Некритичная проблема |
| `P3-low` | `#22c55e` (зелёный) | Было бы неплохо |

### Добавление меток к задачам

#### Через API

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

#### Через MCP

| Инструмент | Обязательные параметры | Описание |
|------------|------------------------|----------|
| `work_items.add_label` | `work_item_id`, `label_id` | Добавить одну метку |
| `work_items.add_labels` | `work_item_id`, `label_ids` | Добавить несколько меток |
| `work_items.remove_label` | `work_item_id`, `label_id` | Удалить метку |
| `work_items.list_labels` | `work_item_id` | Список меток задачи |

### Эндпоинты меток

| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| POST | `/api/v1/workspaces/{workspace_id}/labels` | Создать метку |
| GET | `/api/v1/workspaces/{workspace_id}/labels` | Список меток рабочего пространства |
| GET | `/api/v1/projects/{project_id}/labels` | Список меток, доступных проекту |
| PUT | `/api/v1/labels/{id}` | Обновить метку |
| DELETE | `/api/v1/labels/{id}` | Удалить метку |
| GET | `/api/v1/issues/{issue_id}/labels` | Список меток задачи |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | Добавить метку к задаче |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | Добавить несколько меток (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | Удалить метку из задачи |

### Инструменты MCP для управления метками

| Инструмент | Обязательные параметры | Описание |
|------------|------------------------|----------|
| `labels.list` | -- | Список меток рабочего пространства |
| `labels.list_by_project` | `project_id` | Список меток, доступных проекту |
| `labels.create` | `name` | Создать метку; `color` необязателен |
| `labels.update` | `label_id` | Обновить имя, цвет или описание |
| `labels.delete` | `label_id` | Удалить метку |

CLI предоставляет команду `sylvode labels list [--project <PROJECT>]`.

### Следующие шаги

- [Обзор задач](/ru/sylvode/issues/) -- Поля задачи
- [Состояния рабочего процесса](#workflow) -- Жизненный цикл задачи
- [Планирование спринтов](#sprints) -- Распределение помеченных задач по спринтам
