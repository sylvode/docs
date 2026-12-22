# Устранение неполадок

## Типичные проблемы

### Сервис не запускается

**Симптом:** Процесс завершается сразу после запуска, выводя строку `ERROR` в stdout.

**Причины:**

1. **Файл конфигурации не найден или недопустим.** В логе: `failed to load config from <path>: ...`. Без аргумента сервис читает `config.toml` в текущем рабочем каталоге. Должны присутствовать оба раздела — `[server]` (с `listen`) и `[security]`; об отсутствующем разделе сообщается, например, так: ``missing field `security` ``.
2. **Порт занят.** В логе: `failed to bind <address>: ...`.
3. **Конфликтующие переменные безопасного режима.** Заданы и `SYLVODE_WEBHOOK_SAFE_MODE`, и устаревшая `OPENPR_WEBHOOK_SAFE_MODE`, и они расходятся; задайте только `SYLVODE_WEBHOOK_SAFE_MODE`.
4. **Конфликтующие директивы `RUST_LOG`.** Устаревшая директива `openpr_webhook=...` и директива `sylvode_webhook=...` с другим уровнем; об этом сообщается в stderr как `error: RUST_LOG directive ... disagree; use only sylvode_webhook directives`.

### 401 Unauthorized на POST webhook

**Симптом:** Запросы webhook возвращают HTTP 401 с пустым телом.

**Причины:**

1. **Отсутствует заголовок подписи.** При `allow_unsigned = false` запрос должен содержать `X-Webhook-Signature`, `X-Sylvode-Signature` или устаревший `X-OpenPR-Signature` со значением `sha256=<hex-digest>` (префикс необязателен).

2. **Неверный секрет.** Дайджест HMAC-SHA256 должен соответствовать одному из секретов в `security.webhook_secrets`. Убедитесь, что секрет webhook в Sylvode и принимающая сторона используют одну и ту же строку.

3. **Несовпадение тела.** Подпись вычисляется по необработанному телу запроса. Если прокси или промежуточное ПО изменяет тело (например, перекодирует JSON), подпись перестаёт совпадать.

4. **Расходящиеся заголовки подписи.** Если присутствует несколько заголовков подписи, все они должны содержать одну и ту же подпись; иначе запрос отклоняется, даже если одна из них действительна. Значение с символами вне ASCII также отклоняется.

Для причин 1-3 в логе появляется `Invalid webhook signature`, для причины 4 — `Refused webhook signature headers: ...` (оба уровня `WARN`).

**Отладка:**

```bash
# Compute the expected signature for a body
printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"

# Temporarily allow unsigned requests for testing
# (config.toml)
[security]
allow_unsigned = true
```

### 400 Bad Request

**Симптом:** Корректно подписанный запрос возвращает HTTP 400 с пустым телом.

**Причина:** Тело не является допустимым JSON.

### Событие игнорируется (not_bot_task)

**Симптом:** Ответ — `{"reason":"not_bot_task","status":"ignored"}`.

**Причина:** Полезная нагрузка не является задачей для бота. Sylvode Webhook обрабатывает только полезные нагрузки, в `bot_context` которых `is_bot_task = true` и есть непустой `bot_name` или `bot_id`, либо конверты AI-задач worker с `task_id` и `ai_participant_id`.

**Исправление:** Sylvode API заполняет `bot_context`, только когда у webhook есть пользователь-бот (`bot_user_id`) и задача события назначена этому пользователю-боту или, для `comment.created`, когда комментарий его упоминает. Остальные доставки содержат `"bot_context": null`. Задача для бота выглядит так:

```json
{
  "event": "issue.assigned",
  "bot_context": {
    "is_bot_task": true,
    "bot_id": "...",
    "bot_name": "Code Agent",
    "bot_agent_type": "cli",
    "trigger_reason": "assigned",
    "webhook_id": "..."
  },
  "data": { ... }
}
```

С `RUST_LOG=sylvode_webhook=debug` каждое проигнорированное событие записывается в лог как `Webhook event dropped: is_bot_task=false`.

### Агент не найден

**Симптом:** Ответ — `{"bot_key":"...","route":{...},"status":"no_agent"}`.

**Причина:** Ни один настроенный агент не соответствует ключу бота (`bot_name` или, если имени нет, `bot_id`), типу агента бота или маршруту.

**Исправление:**

1. Проверьте, что `id` какого-либо агента точно совпадает с ключом бота или его `name` совпадает с ним без учёта регистра ASCII
2. Проверьте, что `agent_type` какого-либо агента точно совпадает с `bot_agent_type`
3. Сверьте ограничения `[agents.route]` агентов-кандидатов с объектом `route` в ответе; агент с маршрутом пропускается, если какое-либо ограничение не совпадает

### CLI-агент возвращает "disabled"

**Симптом:** Результат — `"cli disabled by feature flag or safe mode"`.

**Причины:**

1. `features.cli_enabled` не установлен в `true`
2. Включён безопасный режим (`SYLVODE_WEBHOOK_SAFE_MODE` или устаревший `OPENPR_WEBHOOK_SAFE_MODE` равен `1`, `true`, `yes` или `on`)

**Исправление:**

```toml
[features]
cli_enabled = true
```

И убедитесь, что безопасный режим не активен:

```bash
echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
# Should be empty, or values other than 1/true/yes/on
```

### Исполнитель CLI "not allowed"

**Симптом:** Запуск завершается ошибкой `executor not allowed: <name>` (записывается в лог как `CLI agent failed` и передаётся как `stderr_tail` в обратном вызове о сбое).

**Причина:** Поле `executor` CLI-агента отсутствует в белом списке.

**Разрешённые исполнители:**
- `codex`
- `claude-code`
- `opencode`

Любое другое значение отклоняется из соображений безопасности.

### CLI-агент получает буквальный промпт или сообщение

**Симптом:** AI-агент получает `Fix issue ISSUE_ID: TITLE`, или уведомление выглядит как `[TPL_PROJECT] TPL_EVENT: ...`.

**Причина:** `prompt_template` или `message_template` не задан, а встроенные значения по умолчанию текущего релиза не заполняются.

**Исправление:** Задайте их явно, например `prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"`. См. [Шаблоны сообщений](../agents/index.md#message-templates).

### Туннель не запускается

**Симптом:** В логе запуска появляется `tunnel subsystem disabled (feature flag or safe mode)` или `tunnel enabled but url is missing` (или `agent_id` / `auth_token`), и попыток подключения нет.

**Исправление:** Задайте и `features.tunnel_enabled = true`, и `tunnel.enabled = true`, убедитесь, что безопасный режим выключен, и задайте `tunnel.url`, `tunnel.agent_id` и `tunnel.auth_token`. Отсутствующее поле останавливает туннель до перезапуска сервиса.

### Туннель не может подключиться

**Симптом:** В логах повторяется `tunnel connect failed: ...`.

**Причины:**

1. **Проблема с сетью.** Убедитесь, что сервер плоскости управления доступен.
2. **Ошибка аутентификации.** Проверьте правильность `tunnel.auth_token`.
3. **Проблема с TLS.** Для `wss://` сертификат сервера должен быть действительным.

URL, который не начинается с `ws://` или `wss://`, вместо этого записывается в лог как `tunnel url must start with ws:// or wss://: <url>`.

**Отладка:**

```bash
# Test WebSocket connectivity manually (requires wscat)
wscat -c wss://control.example.com/ws -H "Authorization: Bearer your-token"
```

### Туннель постоянно переподключается

**Симптом:** В логах циклически появляется `tunnel disconnected, reconnecting in Ns`.

**Нормальное поведение:** Туннель переподключается с экспоненциальной отсрочкой (до `tunnel_reconnect_backoff_max_secs`). Причину разрыва ищите в логах плоскости управления.

**Настройка:**

```toml
[tunnel]
reconnect_secs = 3        # Base retry interval
heartbeat_secs = 20       # Keep-alive interval

[runtime]
tunnel_reconnect_backoff_max_secs = 120  # Max backoff
```

### Сбои обратных вызовов или их отсутствие

**Симптом:** В логах появляется `start callback failed: ...` или `final callback failed: ...`, либо обратный вызов не приходит вовсе.

**Причины:**

1. **callback_enabled равен false или callback_url пуст.** В этом случае обратные вызовы пропускаются без записи в лог.
2. **Ожидался обратный вызов об успехе.** Для задач из `POST /webhook` успешный запуск не отправляет обратного вызова; его отправляют только сбои и тайм-ауты. См. [жизненный цикл переходов состояния](../agents/executors.md#cli).
3. **skip_callback_state равен true.** Тогда обратный вызов о начале не отправляется, а запуски через webhook не отправляют обратного вызова с результатом.
4. **Недопустимый callback_url.** Убедитесь, что URL доступен; для `callback = "mcp"` это эндпоинт `POST /mcp/rpc` MCP-сервера на его транспорте HTTP.
5. **Ошибка аутентификации.** Задайте `callback_token`; транспорт HTTP MCP-сервера Sylvode требует токен бота (`opr_...`) в каждом запросе.
6. **Отклонённый вызов.** JSON-RPC `error`, результат инструмента с `isError: true` или (в режиме `api`) ненулевой `code` в ответе записываются в лог как неудавшийся обратный вызов.
7. **Тайм-аут.** HTTP-тайм-аут по умолчанию — 15 секунд. Увеличьте его с помощью `runtime.http_timeout_secs`.

### Sylvode не доставляет события сервису

**Симптом:** До сервиса ничего не доходит, или Sylvode отказывается сохранить URL webhook.

**Причины:**

1. **Частный адрес.** Sylvode API проверяет URL webhook на частные и loopback-адреса. Чтобы доставлять на хост в частной сети, укажите его в `[outbound] allowed_hosts` в конфигурации Sylvode (`allow_private = true` отключает проверку; только для закрытых сетей).
2. **Нет подписки.** Webhook должен быть подписан на событие, причём подписаться можно только на следующие события: `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`.
3. **Неудавшаяся доставка.** Повторных доставок нет. Sylvode записывает каждую доставку со статусом ответа и ошибкой; список можно получить через `GET /api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries`.

### Ошибки выполнения агентов OpenClaw/Sylvode/Custom

**Симптом:** Результат содержит `exec_error: ...`, `error: ...` или `custom_error: ...`.

**Причины:**

1. **Бинарный файл не найден.** Убедитесь, что `command` существует и является исполняемым. `command` должен быть одним исполняемым файлом; значение с пробелами, например `openclaw message send`, ищется как одно имя файла и приводит к ошибке.
2. **Отказано в доступе.** У процесса sylvode-webhook должно быть право на выполнение.
3. **Тайм-аут.** Эти команды останавливаются через `runtime.http_timeout_secs` или через 60 секунд — в зависимости от того, что больше.
4. **Ненулевой код выхода.** Для `openclaw` и `sylvode` результат — `error: <stderr>`. Агент `custom` возвращает свой stdout независимо от кода выхода.

**Отладка:**

```bash
# Test the command manually with the same arguments the service uses
/usr/local/bin/openclaw --channel signal --target "+1234567890" --message "test"
```

## Диагностический чек-лист

1. **Проверьте работоспособность сервиса:**
   ```bash
   curl http://localhost:9090/health
   # Should return: ok
   ```

2. **Проверьте загруженных агентов:**
   Найдите в логе запуска строку `Loaded N agent(s)`.

3. **Включите отладочное логирование:**
   ```bash
   RUST_LOG=sylvode_webhook=debug ./sylvode-webhook config.toml
   ```

4. **Проверьте подпись вручную:**
   ```bash
   printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"
   ```

5. **Проверьте с неподписанными запросами (только для разработки):**
   ```toml
   [security]
   allow_unsigned = true
   ```

6. **Проверьте состояние безопасного режима:**
   ```bash
   # If on, tunnel/cli/callback are force-disabled
   echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
   ```

7. **Проверьте stderr на уведомления об устаревании:** строка, начинающаяся с `warning: the ... is deprecated`, называет используемое устаревшее имя и его замену.

## Справочник сообщений лога

Строки лога пишутся в stdout в формате `<timestamp>  <LEVEL> sylvode_webhook::<module>: <message>`.

| Уровень | Сообщение | Значение |
|---------|-----------|----------|
| INFO | `Loaded N agent(s)` | Конфигурация успешно загружена |
| INFO | `tunnel subsystem disabled (feature flag or safe mode)` | Туннель не запущен |
| INFO | `sylvode-webhook listening on ...` | Сервер запускается на адресе прослушивания |
| INFO | `Received webhook event: ...` | Подписанный запрос разобран |
| INFO | `Dispatching to agent: <name> (<type>)` | Агент выбран, выполняется диспетчеризация |
| INFO | `CLI agent spawned` / `CLI agent completed` | Запуск CLI начат / успешно завершён |
| INFO | `tunnel connected: ...` | WSS-туннель установлен |
| INFO | `received SIGTERM, shutting down` / `sylvode-webhook stopped` | Корректное завершение работы |
| DEBUG | `Webhook event dropped: is_bot_task=false` | Событие не было задачей для бота |
| WARN | `Invalid webhook signature` | Подпись отсутствует или не совпадает |
| WARN | `Refused webhook signature headers: ...` | Заголовки подписи расходятся или искажены |
| WARN | `No agent for bot task` | Подходящий агент не найден |
| WARN | `start callback failed: ...` / `final callback failed: ...` | Обратный вызов не принят |
| WARN | `tunnel enabled but ... is missing` | Конфигурация туннеля неполна; туннель не запущен |
| WARN | `tunnel connect failed: ...` | Ошибка WebSocket-соединения |
| WARN | `tunnel disconnected, reconnecting in Ns` | Соединение туннеля потеряно |
| WARN | `tunnel using insecure ws:// transport; prefer wss:// in production` | TLS не используется |
| WARN | `tunnel signature verify failed for msg_id=...` | Входящий конверт отклонён |
| ERROR | `failed to load config from ...` | Конфигурация отсутствует или недопустима |
| ERROR | `failed to bind ...` | Адрес прослушивания недоступен |
| ERROR | `CLI agent failed` | Запуск CLI завершился сбоем или по тайм-ауту |
| ERROR | `tunnel url must start with ws:// or wss://: ...` | Недопустимый URL туннеля |
| ERROR | `openclaw failed: ...` | Команда OpenClaw вернула ненулевой код |
