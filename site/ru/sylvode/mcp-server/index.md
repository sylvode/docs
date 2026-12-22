---
title: MCP-сервер
description: MCP-сервер Sylvode предоставляет 140 инструментов, 4 статических ресурса и 22 шаблона ресурсов через HTTP, stdio и SSE. Каждый HTTP- и SSE-запрос выполняется от имени собственного бота рабочего пространства вызывающего.
---
# MCP-сервер

Sylvode включает встроенный **MCP-сервер (Model Context Protocol)**, который позволяет AI-ассистентам работать с проектами, задачами, спринтами, метками, комментариями, предложениями, формами, плагинами, объектами Flow и многим другим. Он предоставляет **140 инструментов**; их количество и хеш отсортированных имён инструментов зафиксированы в `apps/mcp-server/tool-registry-baseline.json` и сверяются с реальным реестром.

Сервер — это бинарный файл `mcp-server`, запущенный с командой `serve`. Он не держит подключения к базе данных и не имеет ключа подписи: каждый вызов он передаёт в Sylvode API.

## Транспорты

| Транспорт | Команда | Эндпоинты |
|-----------|---------|-----------|
| **HTTP** | `mcp-server serve --transport http` | `POST /mcp/rpc`, `GET /sse`, `POST /messages`, `GET /health` |
| **stdio** | `mcp-server serve --transport stdio` | JSON-RPC через stdin/stdout |
| **SSE** | `mcp-server serve --transport sse` | `GET /sse`, `POST /messages`, `GET /health` -- без `/mcp/rpc` |

Транспорт и адрес прослушивания берутся из `mcp.transport` (по умолчанию `stdio`) и `mcp.bind_addr` (по умолчанию `127.0.0.1:8090`) в файле конфигурации либо из `--transport` и `--bind-addr`, которые переопределяют файл. Только транспорт HTTP обслуживает все эндпоинты на одном порту. Входящий в комплект compose-стек запускает `serve --transport http --bind-addr 0.0.0.0:8090` и публикует порт `8090`.

## Аутентификация {#authentication}

**HTTP- или SSE-запрос выполняется от имени своего вызывающего.** `/mcp/rpc`, `/sse` и `/messages` требуют `Authorization: Bearer <opr_ bot token>` и на всё остальное отвечают `401`; открыт только `/health`, поэтому проверки работоспособности продолжают работать. Сервер передаёт предъявленный в запросе токен в API без изменений, а API его аутентифицирует, поэтому каждый вызов выполняется именованным ботом, и журнал аудита фиксирует этого бота. Общего входящего секрета нет, как нет и настройки, ослабляющей это правило.

У транспорта stdio и у CLI нет заголовка для каждого запроса, поэтому они действуют от имени `mcp.bot_token` из файла конфигурации.

Токен бота принадлежит одному рабочему пространству, имеет префикс `opr_` и несёт права: `read` (безопасные HTTP-методы), `write` (добавляет небезопасные методы) и `admin` (также считается администратором рабочего пространства). Кроме того, он привязан к одной транспортной поверхности, и на любой другой API его отклоняет: используйте `mcp_stdio` для stdio-клиента, `mcp_http` или `mcp_sse` для клиента общего HTTP- или SSE-сервера. Токены, созданные в веб-интерфейсе, используют поверхность `rest`, поэтому создавайте токены MCP через `POST /api/v1/workspaces/{workspace_id}/bots` с `transport_surface`; см. [Токены ботов](/ru/sylvode/workspace/#bot-tokens). Исходный токен показывается один раз, при создании.

## Конфигурация

Сервер читает раздел `[mcp]` файла конфигурации Sylvode и не использует переменные окружения:

```toml
[mcp]
api_url = "http://localhost:8081"     # default; use http://api:8080 inside the compose network
bot_token = "opr_your_token_here"     # required for stdio; unused by http and sse
workspace_id = "your-workspace-uuid"  # required
transport = "stdio"                   # stdio | http | sse
bind_addr = "127.0.0.1:8090"          # http and sse only
```

Описание всего файла см. в [Справочнике конфигурации](/ru/sylvode/configuration/). `--api-url`, `--bot-token`, `--workspace-id`, `--transport` и `--bind-addr` переопределяют файл; храните токен в файле, потому что значение в `argv` могут прочитать другие локальные процессы.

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

Блока `env` нет. Используйте абсолютный путь в `--config`: путь по умолчанию `config/sylvode.toml` отсчитывается от того рабочего каталога, в котором MCP-клиент запускает процесс.

### HTTP-клиенты

Один общий сервер обслуживает множество вызывающих, и каждый клиент отправляет **собственный** токен бота:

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

### Режим HTTP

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

Передача `params.project_id` в `tools/list` возвращает набор инструментов, отфильтрованный по возможностям этого проекта.

### Режим SSE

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

Входящий в комплект `docker-compose.yml` определяет сервис так:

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

Его файл конфигурации содержит только `[logging]` и `[mcp]`, без URL базы данных и без ключа подписи.

## Инструменты (140)

Количество инструментов реестра по доменам:

| Домен | Количество | Примеры инструментов |
|-------|-----------:|----------------------|
| Flow: объекты, коллекции (Collections), записи, совместная работа, доставки, флаг функции | 38 | `objects.create`, `objects.reference`, `collections.query`, `records.create`, `collab.status`, `flow.feature_get` |
| Универсальные формы (формы, записи, представления, права доступа, версии схемы, вложения) | 33 | `forms.create`, `forms.update_schema`, `form_records.create`, `form_attachments.list` |
| Рабочие элементы | 11 | `work_items.create`, `work_items.get_by_identifier`, `work_items.search` |
| Сценарные инструменты | 9 | `code.change_proposal.create`, `documents.review_risk`, `approval.request` |
| Проекты | 5 | `projects.list`, `projects.create` |
| Метки | 5 | `labels.create`, `labels.list_by_project` |
| Плагины | 5 | `plugins.install`, `plugins.invoke`, `plugin_invocations.list` |
| Предложения и результаты проверок | 5 | `proposals.create`, `check_results.create` |
| Типы и ресурсы проектов | 6 | `project_types.get`, `project_resources.create` |
| Импорт устаревших страниц | 4 | `legacy_pages.inventory`, `legacy_pages.import_preview` |
| Спринты | 4 | `sprints.create`, `sprints.update` |
| Комментарии | 3 | `comments.create`, `comments.list`, `comments.delete` |
| Контекст | 3 | `context.get_project`, `context.get_agent_policy` |
| Шаблоны сценариев | 3 | `scenario_templates.list`, `scenario_templates.install` |
| Отдельные инструменты | 6 | `events.tail`, `files.upload`, `members.list`, `search.all`, `release.readiness.get`, `bot_operation_logs.list` |

Полный список с точными схемами параметров генерируется из кода; не полагайтесь на его переписанную копию. Получите его с помощью бинарного файла `list-tools` (работающий API не нужен) или вызовом `tools/list`:

```bash
cargo run --bin list-tools
```

### Часто используемые инструменты

| Инструмент | Обязательные параметры | Описание |
|------------|------------------------|----------|
| `projects.list` | -- | Список проектов рабочего пространства бота |
| `projects.create` | `key`, `name` | Создать проект; ключ может содержать только заглавные буквы и цифры |
| `work_items.list` | `project_id` | Список рабочих элементов с необязательными фильтрами, с пагинацией |
| `work_items.get` | `work_item_id` | Получить рабочий элемент |
| `work_items.get_by_identifier` | `identifier` | Получить рабочий элемент по идентификатору, например `API-42` |
| `work_items.create` | `project_id`, `title` | Создать рабочий элемент; необязательно `state`, `priority`, `description`, `assignee_id`, `sprint_id`, `due_at`, `attachments` |
| `work_items.update` | `work_item_id` | Обновить рабочий элемент |
| `work_items.search` | `query` | Поиск рабочих элементов во всех проектах, доступных вызывающему |
| `comments.create` | `work_item_id`, `content` | Создать комментарий; `@mentions` в содержимом разрешаются |
| `labels.create` | `name` | Создать метку рабочего пространства; `color` необязателен |
| `sprints.create` | `project_id`, `name` | Создать спринт |
| `proposals.create` | `title`, `content`, `project_id` | Создать предложение управления в статусе черновика |
| `files.upload` | `filename`, `content_base64` | Загрузить файл (не более 50 MB) и вернуть его URL |
| `members.list` | -- | Список участников рабочего пространства и их ролей |
| `search.all` | `query` | Поиск по проектам, рабочим элементам и комментариям |

Плагины не добавляют записи в `tools/list`; логика плагинов доступна через `plugins.invoke`.

## Ресурсы

`resources/list` возвращает четыре статических ресурса:

- `sylvode://skills/openpr-mcp`
- `sylvode://guides/agents`
- `sylvode://guides/workflows`
- `sylvode://scenario-templates`

`resources/templates/list` возвращает 22 шаблона ресурсов, включая ресурсы проектов, форм, записей, шаблонов сценариев и задач, а также ресурсы Flow `sylvode://objects/{object_id}`, его историю и схему, записи коллекций и навигатор рабочего пространства.

`resources/read` также принимает устаревшую форму `openpr://` любого URI. Он возвращает то же тело с `_meta.canonical_uri`, равным URI `sylvode://`, а при чтении через `openpr://` — также `_meta.deprecation = {"replaced_by": "<sylvode:// URI>", "earliest_removal": "2.0"}`. Эндпоинты списков возвращают только URI `sylvode://`.

## Заголовки атрибуции

Когда MCP-сервер или CLI обращается к API, он отправляет `X-Sylvode-MCP-Tool` и `X-Sylvode-MCP-Surface`, а также устаревшие `X-OpenPR-MCP-Tool` и `X-OpenPR-MCP-Surface` с теми же значениями. API принимает любой из наборов; если значения одного поля расходятся, запрос отклоняется с кодом конверта `401`.

## Интеграция с агентами

Для агентов программирования репозиторий предоставляет:

- **AGENTS.md** (`apps/mcp-server/AGENTS.md`) -- шаблоны рабочих процессов и примеры инструментов.
- **Пакет навыка** (`skills/openpr-mcp/SKILL.md`) -- управляемый навык с шаблонами рабочих процессов, также доступный как ресурс `sylvode://skills/openpr-mcp`.

Рекомендуемый порядок работы:

1. Прочитайте `AGENTS.md` или ресурс навыка, чтобы понять семантику инструментов.
2. Во время работы вызовите `tools/list`, чтобы получить актуальные инструменты и схемы.
3. Следуйте шаблонам рабочих процессов: поиск, создание, назначение меток, комментирование.

## Следующие шаги

- [CLI](/ru/sylvode/cli/) -- Команды рабочего пространства `sylvode` и `tools call`
- [Обзор API](/ru/sylvode/api/) -- REST API
- [Участники и права доступа](/ru/sylvode/workspace/#members) -- Токены ботов
- [Конфигурация](/ru/sylvode/configuration/) -- Раздел `[mcp]`
