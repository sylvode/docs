# Типы агентов

Агенты — единицы диспетчеризации Sylvode Webhook. Каждый агент определяет, как обрабатывать задачу для бота. В одном развёртывании можно настроить несколько агентов; каждая задача для бота направляется ровно одному из них, который выбирается по `bot_context` (или конверту AI-задачи worker) в полезной нагрузке и по необязательным ограничениям маршрута агентов.

## Обзор

| Тип | Сценарий использования | Требует флага функции |
|-----|------------------------|-----------------------|
| `openclaw` | Отправка уведомлений через OpenClaw CLI (например, в Signal или Telegram) | Нет |
| `sylvode` | Отправка сообщений через демон Sylvode Signal API или CLI | Нет |
| `webhook` | Пересылка событий на HTTP-эндпоинт | Нет |
| `custom` | Запуск команды с отрисованным сообщением в качестве последнего аргумента | Нет |
| `cli` | Запуск AI-агентов для программирования (`codex`, `claude-code`, `opencode`) | Да (`cli_enabled`) |

## Структура конфигурации агента

У каждого агента есть следующие общие поля:

```toml
[[agents]]
id = "unique-id"              # Matched exactly against the bot key
name = "Human-Readable Name"  # Matched against the bot key ignoring ASCII case; also used in logs
agent_type = "openclaw"       # One of: openclaw, sylvode, webhook, custom, cli
message_template = "..."      # Optional: message format for openclaw, sylvode and custom
```

Затем, в зависимости от `agent_type`, указывается блок конфигурации конкретного типа:

- `[agents.openclaw]` для агентов openclaw
- `[agents.sylvode]` для агентов sylvode
- `[agents.webhook]` для агентов webhook
- `[agents.custom]` для агентов custom
- `[agents.cli]` для агентов cli

Если блок отсутствует, результат диспетчеризации — `missing <type> config`. Неизвестный `agent_type` не отклоняется при запуске; диспетчеризация к такому агенту возвращает `unknown agent type: <type>`.

У агента также может быть необязательная таблица `[agents.route]`; см. [Ограничения маршрута](#route-constraints).

## Шаблоны сообщений {#message-templates}

`message_template` используют агенты `openclaw`, `sylvode` и `custom`. Агент `webhook` пересылает саму полезную нагрузку и игнорирует его; агент `cli` вместо него использует `prompt_template` (см. [Справочник исполнителей](executors.md#cli)).

Плейсхолдеры заменяются значениями из полезной нагрузки. Используется первый источник, содержащий непустое значение; в таблице первым указан основной источник для webhook-доставки Sylvode:

| Плейсхолдер | Источник | Если отсутствует | Пример |
|-------------|----------|------------------|--------|
| `{event}` | `event`, затем `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type`, `task_type` | `unknown` | `issue.updated` |
| `{title}` | `data.issue.title`, затем `payload.issue_title`, `issue_title`, `title` | `untitled` | `Fix login bug` |
| `{key}` | `data.issue.key`, затем `payload.issue_key`, `issue_key` | пусто | `PROJ-42` |
| `{issue_id}` | `data.issue.id`, затем `payload.issue_id`, `issue_id` или `reference_id`, когда `reference_type` равен `work_item` | пусто | `42` |
| `{reason}` | `bot_context.trigger_reason`, затем `trigger_kind`, `payload.trigger`, `task_type` | `unknown` | `assigned` |
| `{actor}` | `actor.name` | `unknown` | `alice` |
| `{project}` | `project.name` | пусто | `backend` |
| `{project_id}` | `project_id`, `payload.project_id`, `payload.envelope.project_id` (или его `metadata` / `payload`), затем `project.id` | пусто | `0b6c...` |
| `{workspace}` | `workspace.name` | пусто | `Acme` |
| `{state}` | `data.issue.state`, затем `payload.issue_state`, `issue_state` | пусто | `todo` |
| `{priority}` | `data.issue.priority`, затем `payload.issue_priority`, `issue_priority` | пусто | `high` |
| `{form_id}`, `{form_key}`, `{record_id}` | `form_id` / `form_key` / `record_id` на верхнем уровне, под `payload`, `metadata` или `payload.envelope` | пусто | `order` |
| `{url}` | производное значение: `issue/`, за которым следует id задачи | `issue/` | `issue/42` |

Sylvode API отправляет значения `trigger_reason`: `created`, `status_changed`, `mentioned`, `completed`, `failed` и `assigned`.

**Всегда задавайте `message_template`.** Если он не указан, встроенное значение по умолчанию в текущем релизе — приведённый ниже буквальный текст, маркеры которого не заменяются значениями из полезной нагрузки:

```
[TPL_PROJECT] TPL_EVENT: TPL_KEY TPL_TITLE
TPL_ACTOR | Trigger: TPL_REASON
```

Шаблон, эквивалентный задуманному значению по умолчанию:

```toml
message_template = "[{project}] {event}: {key} {title}\n{actor} | Trigger: {reason}"
```

С доставкой задачи из [Быстрого старта](../getting-started/quickstart.md) этот шаблон отрисовывается так:

```
[backend] issue.updated: PROJ-42 Fix login bug
alice | Trigger: unknown
```

## Логика сопоставления агентов {#agent-matching-logic}

Запрос считается задачей для бота, если выполняется одно из условий:

- `bot_context.is_bot_task` равен `true`, и в `bot_context` есть непустой `bot_name` или `bot_id` -- **ключ бота** равен `bot_name` или, если имени нет, `bot_id`; или
- полезная нагрузка — конверт AI-задачи worker с непустыми `task_id` и `ai_participant_id` -- ключ бота (и id бота) равен `ai_participant_id`, а тип агента берётся из `agent_type`, `ai_participant_agent_type`, `payload.bot_agent_type` или `payload.agent_type`.

На всё остальное возвращается ответ `{"status":"ignored","reason":"not_bot_task"}`.

Затем сервис выбирает первого агента в порядке конфигурации, который подходит в такой последовательности:

1. **По идентичности** -- `id` точно совпадает с ключом бота или `name` совпадает с ним без учёта регистра ASCII
2. **По типу** -- `agent_type` точно совпадает с типом агента бота (`bot_context.bot_agent_type`)
3. **По маршруту** -- у агента есть таблица `[agents.route]`

На каждом шаге агент с таблицей `[agents.route]` подходит, только если его маршрут совпадает; агент без неё никогда не исключается маршрутизацией. Если ничего не подошло, ответ такой:

```json
{"bot_key":"Unknown Bot","route":{"agent_type":"cli","bot_id":null,"bot_key":"Unknown Bot","bot_name":"Unknown Bot","event":"issue.assigned","form_key":null,"project_type":null,"trigger_kind":null},"status":"no_agent"}
```

Для доставки от Sylvode API ключ бота — имя пользователя-бота, а тип агента бота — тип агента этого пользователя (`custom`, если он не задан). Поэтому самая простая настройка — агент, у которого `name` совпадает с именем пользователя-бота.

## Ограничения маршрута {#route-constraints}

`[agents.route]` ограничивает, когда агент может быть выбран. Каждый список необязателен; пустой или отсутствующий список означает отсутствие ограничения по этому измерению. Непустой список совпадает, когда значение, прочитанное из полезной нагрузки, присутствует и равно одному из элементов без учёта регистра ASCII и окружающих пробелов.

| Ключ | С чем сопоставляется |
|------|----------------------|
| `bot_names` | Имя бота (или ключ бота, если имени нет) |
| `bot_ids` | Id бота (или ключ бота, если id нет) |
| `bot_agent_types` | `bot_context.bot_agent_type` (или тип агента из конверта) |
| `project_types` | `bot_context.project_type`, затем `project_type` / `type_key` на верхнем уровне, под `payload` или `payload.envelope`, под `project` или под `data.project` |
| `trigger_kinds` | `bot_context.trigger_kind`, затем `bot_context.trigger_reason`, затем `trigger_kind`, `payload.trigger_kind`, `payload.trigger`, `task_type` |
| `events` | `event`, затем `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type` |
| `form_keys` | `form_key` на верхнем уровне, под `payload`, `metadata` или `payload.envelope`, либо часть после `form.` в `payload.envelope.aggregate.type` |

`bot_names` и `bot_ids` действуют совместно: если задан любой из них, агент подходит, когда имя есть в `bot_names` **или** id есть в `bot_ids`. Все остальные измерения должны совпадать одновременно.

Для webhook-доставки Sylvode `trigger_kinds` сопоставляется со значениями `trigger_reason`, перечисленными выше, а `events` — с именем подписанного события. Объект `project` доставки содержит только `id`, `name` и `key`, поэтому `project_types` и `form_keys` совпадают только с полезными нагрузками, содержащими эти поля.

Объект `route` в каждом ответе `dispatched` и `no_agent` показывает прочитанные значения, что помогает при написании ограничений.

## Пример с несколькими агентами

```toml
# Agent 1: notification through OpenClaw
[[agents]]
id = "notify-tg"
name = "Telegram Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "telegram"
target = "@my-channel"

# Agent 2: forward comment mentions of any webhook-type bot
[[agents]]
id = "notify-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"

[agents.route]
bot_agent_types = ["webhook"]
trigger_kinds = ["mentioned"]

# Agent 3: AI coding agent, selected by the bot user name "Code Agent"
# (needs cli_enabled = true under [features])
[[agents]]
id = "coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 600
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
skip_callback_state = true  # The AI updates state via MCP directly
```

В этой конфигурации Sylvode направляет задачу агенту через пользователя-бота, которому она адресована: имя пользователя-бота выбирает агента по идентичности, а тип агента пользователя-бота и триггер — по типу или маршруту.

## Следующие шаги

- [Справочник исполнителей](executors.md) -- подробная документация по каждому типу исполнителя
- [Справочник конфигурации](../configuration/index.md) -- полная схема TOML
