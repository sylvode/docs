# Справочник исполнителей

На этой странице подробно описаны все 5 типов исполнителей, включая их поля конфигурации, поведение и примеры.

Ни один исполнитель не использует оболочку: каждая команда запускается напрямую со своими аргументами, поэтому `command` должен указывать один исполняемый файл (путь или имя, находимое в `PATH` сервиса) и не может содержать дополнительные аргументы или синтаксис оболочки.

## openclaw

Отправляет уведомления через платформы обмена сообщениями (например, Signal или Telegram) с помощью OpenClaw CLI.

**Как это работает:** Запускает `{command} --channel {channel} --target {target} --message {message}`, где `{message}` — отрисованный [`message_template`](index.md#message-templates). Подпроцесс прерывается по тайм-ауту через `runtime.http_timeout_secs` или через 60 секунд — в зависимости от того, что больше.

**Конфигурация:**

```toml
[[agents]]
id = "my-openclaw"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {key}: {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"   # The OpenClaw executable
channel = "signal"                     # Passed as --channel
target = "+1234567890"                 # Passed as --target
```

**Поля:**

| Поле | Обязательное | Описание |
|------|--------------|----------|
| `command` | Да | Исполняемый файл OpenClaw |
| `channel` | Да | Значение `--channel`, передаётся без изменений |
| `target` | Да | Значение `--target` (номер телефона, ID группы и т. п.) |

**Результат:** `ok: <stdout>` при коде выхода 0, `error: <stderr>` при ненулевом коде выхода, `exec_error: <reason>`, если процесс не удалось запустить или он был прерван по тайм-ауту.

---

## sylvode

Отправляет сообщения через инфраструктуру обмена сообщениями Sylvode. Поддерживает два режима: HTTP API (демон Signal) или команду CLI. Если задан `signal_api`, используется он, а `command` игнорируется.

**Режим 1: Signal API**

Отправляет JSON POST в HTTP API демона Signal:

```toml
[[agents]]
id = "my-sylvode"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"  # Signal daemon HTTP API base URL
account = "+1234567890"                 # Sender account, part of the URL path
target = "+0987654321"                  # Recipient phone number or UUID
```

HTTP-запрос, отправляемый в Signal API (тайм-аут `runtime.http_timeout_secs`):

```
POST {signal_api}/api/v1/send/{account}
Content-Type: application/json

{
  "recipients": ["{target}"],
  "message": "..."
}
```

Завершающий `/` в `signal_api` удаляется; при отсутствии `account` этот сегмент пути остаётся пустым.

**Режим 2: команда CLI**

Используется, если `signal_api` не задан. Запускает `{command} --channel {channel} --target {target} --message {message}` с тем же правилом тайм-аута, что и у `openclaw`:

```toml
[agents.sylvode]
command = "/usr/local/bin/sylvode-send"
channel = "signal"
target = "+0987654321"
```

**Поля:**

| Поле | Обязательное | Описание |
|------|--------------|----------|
| `signal_api` | Нет | Базовый URL HTTP API демона Signal |
| `account` | Нет | Учётная запись отправителя (используется с `signal_api`) |
| `target` | Да | Номер телефона или UUID получателя |
| `channel` | Нет | Значение `--channel` в режиме CLI (по умолчанию: `signal`) |
| `command` | Нет | Исполняемый файл, используемый, если `signal_api` не задан |

Если не заданы ни `signal_api`, ни `command`, результат диспетчеризации — `sylvode config needs either signal_api or command`.

**Результат:** `ok` при успехе; `error: <status> <body>` при ответе API с кодом не из диапазона 2xx, `error: <reason>` при неудавшемся запросе или ненулевом коде выхода; `exec_error: <reason>`, если команду не удалось запустить или она была прервана по тайм-ауту.

---

## webhook

Пересылает полезную нагрузку webhook на HTTP-эндпоинт. Полезно для построения цепочки с другим приёмником webhook или собственным API.

**Как это работает:** Отправляет JSON `POST` на настроенный URL с разобранной полезной нагрузкой в качестве тела (тайм-аут `runtime.http_timeout_secs`). Тело сериализуется заново, поэтому содержит тот же JSON, но не обязательно те же байты, что и входящая доставка (ключи объектов выводятся в алфавитном порядке). `message_template` не используется. Повторных запросов нет.

```toml
[[agents]]
id = "hook-forward"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-signing-secret"  # Optional: sign outbound requests
```

**Поля:**

| Поле | Обязательное | Описание |
|------|--------------|----------|
| `url` | Да | URL назначения |
| `secret` | Нет | Секрет HMAC-SHA256 для подписи исходящих запросов |

Если задан `secret`, запрос содержит `X-Webhook-Signature: sha256=<hex>` — HMAC-SHA256 по точному отправляемому телу, чтобы получатель мог его проверить.

**Результат:** `webhook: <status>` с HTTP-статусом цели, например `webhook: 200 OK` (так сообщается о любом статусе, включая `4xx` и `5xx`), или `webhook_error: <reason>`, если запрос не удалось отправить.

---

## custom

Запускает команду с отрисованным сообщением в качестве последнего аргумента. Полезно для собственных интеграций, логирования или запуска внешних скриптов.

**Как это работает:** Запускает `{command} {args...} {message}`, где `{message}` — отрисованный [`message_template`](index.md#message-templates), передаваемый одним аргументом без какого-либо экранирования или кавычек оболочки. Элементы `args` передаются буквально; плейсхолдеры в них не заменяются. Правило тайм-аута такое же, как у `openclaw`.

```toml
[[agents]]
id = "custom-logger"
name = "Log to File"
agent_type = "custom"
message_template = "{event} | {key} | {title}"

[agents.custom]
command = "/usr/local/bin/log-event.sh"
args = ["--format", "text"]  # Optional arguments placed before the message
```

**Поля:**

| Поле | Обязательное | Описание |
|------|--------------|----------|
| `command` | Да | Запускаемый исполняемый файл |
| `args` | Нет | Аргументы, помещаемые перед сообщением |

**Результат:** stdout команды независимо от кода выхода; `custom_error: <reason>`, если её не удалось запустить или она была прервана по тайм-ауту.

**Замечание по безопасности:** Команда выполняется с правами сервиса и получает в качестве аргумента текст, взятый из полезной нагрузки. Убедитесь, что исполняемый файл надёжен и безопасно обрабатывает такие входные данные.

---

## cli {#cli}

Запускает AI-агента для программирования над задачей. Это самый мощный тип исполнителя, предназначенный для автоматического изменения кода и решения задач.

**Требует:** `features.cli_enabled = true`. Блокируется, когда включён `SYLVODE_WEBHOOK_SAFE_MODE`; тогда результат — `cli disabled by feature flag or safe mode`.

**Поддерживаемые исполнители (белый список):**

| Исполнитель | Бинарный файл | Команда |
|-------------|---------------|---------|
| `codex` | `codex` | `codex exec --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check <prompt>` |
| `claude-code` | `claude` | `claude -p <prompt> --permission-mode bypassPermissions [--mcp-config <mcp_config_path>]` |
| `opencode` | `opencode` | `opencode run <prompt>` |

Любой другой исполнитель отклоняется с `executor not allowed: <name>`. Промпт передаётся одним аргументом. Процесс выполняется с закрытым stdin в `workdir` (или в рабочем каталоге сервиса), с добавленными `env_vars` и удалёнными из окружения `CLAUDECODE` / `CLAUDE_CODE_ENTRYPOINT`. Эти команды пропускают собственные запросы подтверждения и песочницы агентов, поэтому запускайте сервис под учётной записью, которой разрешено изменять `workdir`.

**Выполнение:** При доставке на `POST /webhook` агент запускается в фоне, а HTTP-ответ возвращается сразу с результатом вида:

```
cli agent spawned in background run_id=run-1791211547677 issue_id=42 executor=codex
```

Запуск завершается как `success` (код выхода 0), `failed` (ненулевой код выхода или процесс не удалось запустить) или `timeout` (процесс всё ещё работает по истечении `timeout_secs`; он принудительно завершается). Исход записывается в лог как `CLI agent completed` или `CLI agent failed` и, если включено, сообщается через обратный вызов. `runtime.cli_max_concurrency` ограничивает только задачи, поступающие через [туннель](../tunnel/index.md).

**Конфигурация:**

```toml
[features]
cli_enabled = true
callback_enabled = true  # Required for callbacks and state transitions

[[agents]]
id = "my-coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"               # One of: codex, claude-code, opencode
workdir = "/opt/projects/backend"      # Working directory for the CLI tool
timeout_secs = 900                     # Timeout in seconds (default: 900)
max_output_chars = 12000               # Characters kept from the end of stdout/stderr (default: 12000)
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"

# State transitions (requires callback_enabled and callback_url)
update_state_on_start = "in_progress"  # Set issue state when the task starts
update_state_on_success = "done"       # Set issue state on success (see the lifecycle below)
update_state_on_fail = "todo"          # Set issue state on failure or timeout

# Callback configuration
callback = "mcp"                       # Callback mode: "mcp" (default) or "api"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"             # Sent as Authorization: Bearer <token>

# MCP closed loop
skip_callback_state = false            # true: callbacks never set the issue state
# mcp_instructions = "..."            # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# Extra environment variables for the executor subprocess
# [agents.cli.env_vars]
# HTTPS_PROXY = "http://proxy.internal:3128"
```

**Поля:**

| Поле | Обязательное | По умолчанию | Описание |
|------|--------------|--------------|----------|
| `executor` | Да | -- | `codex`, `claude-code` или `opencode` |
| `workdir` | Нет | рабочий каталог сервиса | Рабочий каталог процесса |
| `timeout_secs` | Нет | `900` | Тайм-аут процесса в секундах |
| `max_output_chars` | Нет | `12000` | Число символов, сохраняемых с конца stdout и stderr |
| `prompt_template` | Нет | см. ниже | Промпт, передаваемый инструменту CLI |
| `update_state_on_start` | Нет | -- | Состояние задачи, отправляемое с обратным вызовом о начале |
| `update_state_on_success` | Нет | -- | Состояние задачи, отправляемое с обратным вызовом об успехе |
| `update_state_on_fail` | Нет | -- | Состояние задачи, отправляемое с обратным вызовом о сбое или тайм-ауте |
| `callback` | Нет | `mcp` | Режим обратного вызова (`mcp` или `api`) |
| `callback_url` | Нет | -- | URL обратного вызова; без него обратный вызов не отправляется |
| `callback_token` | Нет | -- | Bearer-токен для обратного вызова |
| `skip_callback_state` | Нет | `false` | Никогда не отправлять состояние с обратными вызовами (AI управляет состоянием через MCP) |
| `mcp_instructions` | Нет | встроенные | Инструкции MCP, добавляемые к промпту |
| `mcp_config_path` | Нет | -- | Файл конфигурации MCP, передаваемый `claude-code` через `--mcp-config` |
| `env_vars` | Нет | `{}` | Дополнительные переменные окружения для подпроцесса исполнителя |

**Плейсхолдеры шаблона промпта:**

| Плейсхолдер | Источник | Если отсутствует |
|-------------|----------|------------------|
| `{issue_id}` | `data.issue.id`, затем `payload.issue_id`, `issue_id` или `reference_id`, когда `reference_type` равен `work_item` | `unknown` |
| `{title}` | `data.issue.title`, затем `payload.issue_title`, `issue_title`, `title` | `untitled` |
| `{reason}` | `bot_context.trigger_reason`, затем `trigger_kind`, `payload.trigger`, `task_type` | `unknown` |
| `{event}` | `event`, затем другие источники события, перечисленные в разделе [Шаблоны сообщений](index.md#message-templates) | `unknown` |
| `{project_id}` | источники `project_id`, затем `project.id` | `<project_id>` |
| `{form_id}`, `{form_key}`, `{record_id}` | поля формы в полезной нагрузке | `<form_id>`, `<form_key>`, `<record_id>` |

Другие плейсхолдеры сообщений, например `{key}` или `{actor}`, в промптах не заменяются. **Всегда задавайте `prompt_template`:** если он не указан, встроенное значение по умолчанию в текущем релизе — буквальный текст `Fix issue ISSUE_ID: TITLE` / `Context: REASON`, маркеры которого не заменяются.

**Обратные вызовы:**

Обратный вызов отправляется, только если `features.callback_enabled = true` и задан `callback_url`; иначе он молча пропускается. Неудавшийся обратный вызов записывается в лог (`start callback failed: ...` или `final callback failed: ...`) и не влияет на запуск. Запросы используют `runtime.http_timeout_secs`.

При `callback = "mcp"` каждый обратный вызов — это один или несколько запросов JSON-RPC 2.0 `tools/call`, отправляемых на `callback_url` с `Authorization: Bearer <callback_token>`:

- **Начало:** `work_items.update` с `work_item_id` и `state` (только если задано состояние для начала)
- **Результат:** `comments.create` с `work_item_id` и отчётом о выполнении в качестве `content`, затем `work_items.update`, если применимо состояние

Обратный вызов о начале, перехваченный при реальном запуске:

```json
{"id":1,"jsonrpc":"2.0","method":"tools/call","params":{"arguments":{"state":"in_progress","work_item_id":"42"},"name":"work_items.update"}}
```

Содержимое комментария выглядит так:

```
**Agent Execution Report**
- Executor: codex
- Status: failed
- Duration: 1ms
- Exit code: 1

**Output:**
<stdout tail>

**Stderr:**
<stderr tail>
```

Ответ с кодом не из диапазона 2xx, JSON-RPC `error` или результат инструмента с `isError: true` считаются неудавшимся обратным вызовом (читаются как JSON-тела ответов, так и тела SSE `data:`).

При `callback = "api"` сервис отправляет JSON-объект на `callback_url` с `Authorization: Bearer <callback_token>` и заголовками `X-Sylvode-MCP-Surface: cli` и `X-OpenPR-MCP-Surface: cli` (устаревший заголовок, отправляемый с тем же значением на протяжении всей линейки 1.x). Реальный обратный вызов с результатом:

```json
{"issue_id":"42","run_id":"run-1791211547677","executor":"codex","status":"failed","summary":"cli execution failed","exit_code":1,"duration_ms":2,"stdout_tail":"fake codex stdout\n","stderr_tail":"fake codex stderr\n","state":"todo"}
```

Обратный вызов о начале содержит `"status":"started"`, `"summary":"task started"`, `exit_code` равный `null` и пустые хвосты вывода. Тело ответа вида `{"code": <non-zero>, "message": ...}` считается неудавшимся обратным вызовом.

**Жизненный цикл переходов состояния:**

Для задачи, поступившей через `POST /webhook`:

```
Event received
    |
    v
[update_state_on_start] --> start callback, issue state = "in_progress"
    |
    v
CLI tool runs in the background (up to timeout_secs)
    |
    +-- success --> no callback
    |
    +-- failure --> [update_state_on_fail] --> result callback, issue state = "todo"
    |
    +-- timeout --> [update_state_on_fail] --> result callback, issue state = "todo"
```

На этом пути успешный запуск не отправляет обратного вызова, поэтому `update_state_on_success` не применяется; предполагается, что агент сам сообщит об успехе, например через MCP. Для задачи, поступившей через [туннель](../tunnel/index.md), обратный вызов с результатом отправляется при любом исходе, а при успехе — с `update_state_on_success`.

При `skip_callback_state = true` ни один обратный вызов не содержит состояния: обратный вызов о начале не отправляется, запуск через webhook вообще не отправляет обратного вызова с результатом, а запуск через туннель по-прежнему отправляет обратный вызов с результатом, но без состояния.

---

### Автоматизация с замкнутым циклом через MCP {#mcp-closed-loop-automation}

Когда AI-агенту доступны инструменты MCP Sylvode, он может прочитать полный контекст задачи, исправить проблему и сам записать результаты обратно, образуя замкнутый цикл.

**Как это работает:**

1. sylvode-webhook получает webhook-событие с задачей для бота
2. Он строит промпт из `prompt_template` и добавляет инструкции MCP (по умолчанию или собственные)
3. Исполнитель CLI запускается со своей конфигурацией клиента MCP (для `claude-code` — при необходимости с `mcp_config_path`)
4. AI-агент с помощью инструментов MCP читает сведения о задаче, изменяет код, публикует комментарии и обновляет состояние
5. При `skip_callback_state = true` обратные вызовы никогда не устанавливают состояние задачи, поэтому не конкурируют с агентом

**Когда добавляются инструкции:** когда настроены `mcp_instructions`, `mcp_config_path` или непустой `env_vars`. Инструкции по умолчанию:

```
## MCP Integration

You have Sylvode MCP tools available. Use them to get full issue context before working:

1. Call `work_items.get` with work_item_id="{issue_id}" to read full issue details (title, description, state, priority, assignee)
2. Call `comments.list` with work_item_id="{issue_id}" to read all comments and discussion
3. Call `work_items.list_labels` with work_item_id="{issue_id}" to read labels

After completing your work:

4. Call `comments.create` with work_item_id="{issue_id}" to post a summary of what you did
5. Call `work_items.update` with work_item_id="{issue_id}" and state="done" if the fix is complete
```

Для события формы (полезная нагрузка с ключом или id формы либо событие, начинающееся с `form.` или `print_job.`) вместо этого используется вариант по умолчанию для форм, использующий `forms.get`, `form_records.get` и `events.tail`, и добавляется раздел "Universal Form Context". Если в полезной нагрузке есть id проекта (доставка Sylvode всегда содержит `project.id`), добавляется раздел "Project MCP Context", который просит агента сначала вызвать `context.get_project`.

Вариант по умолчанию можно заменить с помощью `mcp_instructions`; в нём заменяются `{issue_id}`, `{project_id}`, `{form_id}`, `{form_key}`, `{record_id}` и `{event}`.

**Настройка MCP:**

MCP-сервер Sylvode читает свой URL API, токен бота и рабочее пространство из раздела `[mcp]` собственного файла конфигурации (`api_url`, `bot_token`, `workspace_id`, `transport`, `bind_addr`), а не из переменных окружения. Укажите его клиенту MCP агента с абсолютным путём; см. `config/sylvode.example.toml` в [репозитории Sylvode](https://github.com/sylvode/sylvode).

Для **Codex** добавьте в `~/.codex/config.toml`:

```toml
[mcp_servers.sylvode]
type = "stdio"
command = "/path/to/mcp-server"
args = ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
```

Для **Claude Code** добавьте в `~/.claude.json`:

```json
"sylvode": {
  "type": "stdio",
  "command": "/path/to/mcp-server",
  "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
}
```

**Путь к конфигурации MCP** (`mcp_config_path`):

Для исполнителя `claude-code` можно задать неглобальную конфигурацию MCP для отдельного агента:

```toml
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
```

Это добавляет `--mcp-config /etc/sylvode-webhook/mcp-config.json` к команде `claude`. Для `codex` и `opencode` это только включает инструкции MCP.

**Обратные вызовы MCP:** `callback = "mcp"` требует транспорта HTTP MCP-сервера (`transport = "http"`); его JSON-RPC-эндпоинт — `POST /mcp/rpc` на `bind_addr` (по умолчанию `127.0.0.1:8090`). Каждый запрос на этом транспорте должен содержать собственный токен бота вызывающего, поэтому задайте в `callback_token` токен бота рабочего пространства (`opr_...`).

**Переменные окружения** (`env_vars`):

Дополнительные переменные для подпроцесса исполнителя, например прокси. Это не способ настройки MCP-сервера Sylvode.

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```
