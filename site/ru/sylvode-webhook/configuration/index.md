# Справочник конфигурации

Sylvode Webhook использует один файл конфигурации TOML. По умолчанию он читает `config.toml` в текущем рабочем каталоге; другой путь передаётся единственным аргументом командной строки. Файл читается один раз при запуске, поэтому после его изменения перезапустите сервис.

## Полная схема

```toml
# ─── Server ───────────────────────────────────────────────
[server]
listen = "0.0.0.0:9090"               # Required. Bind address and port

# ─── Security (section required) ──────────────────────────
[security]
webhook_secrets = ["secret1", "secret2"]  # HMAC-SHA256 secrets, tried in order (default: [])
allow_unsigned = false                     # Skip signature verification (default: false)

# ─── Feature Flags ────────────────────────────────────────
[features]
tunnel_enabled = false                 # Enable the WSS tunnel subsystem (default: false)
cli_enabled = false                    # Enable the cli agent type (default: false)
callback_enabled = false               # Enable cli callbacks (default: false)

# ─── Runtime Tuning ───────────────────────────────────────
[runtime]
cli_max_concurrency = 1                # Max concurrent cli tasks from the tunnel (default: 1)
http_timeout_secs = 15                 # Outbound HTTP timeout (default: 15)
tunnel_reconnect_backoff_max_secs = 60 # Max tunnel reconnect backoff (default: 60)

# ─── WSS Tunnel (optional) ────────────────────────────────
[tunnel]
enabled = false                        # Enable this tunnel instance (default: false)
url = "wss://control.example.com/ws"   # ws:// or wss:// URL
agent_id = "my-agent"                  # Required when enabled; no default
auth_token = "bearer-token"            # Required when enabled; sent as Authorization: Bearer
reconnect_secs = 3                     # Base reconnect interval (default: 3, at least 1 is used)
heartbeat_secs = 20                    # Heartbeat interval (default: 20, at least 3 is used)
hmac_secret = "envelope-signing-key"   # Optional envelope HMAC secret
require_inbound_sig = false            # Reject inbound envelopes without sig (default: false)

# ─── Agents ───────────────────────────────────────────────

# --- OpenClaw Agent ---
[[agents]]
id = "notify-signal"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "signal"
target = "+1234567890"

# --- Sylvode Agent (HTTP API mode) ---
[[agents]]
id = "sylvode-signal"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"
account = "+1234567890"
target = "+0987654321"

# --- Sylvode Agent (CLI mode) ---
[[agents]]
id = "sylvode-cli"
name = "Sylvode CLI"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
command = "/usr/local/bin/sylvode-send"  # A single executable, see the Executor Reference
channel = "signal"
target = "+0987654321"

# --- Webhook Agent ---
[[agents]]
id = "forward-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-hmac-secret"        # Optional: sign outbound requests

# Optional route constraints for this agent; empty or omitted lists mean "no constraint"
[agents.route]
bot_agent_types = ["webhook"]
events = ["issue.assigned", "comment.created"]

# --- Custom Agent ---
[[agents]]
id = "custom-script"
name = "Custom Script"
agent_type = "custom"
message_template = "{event}|{key}|{title}"

[agents.custom]
command = "/usr/local/bin/handle-event.sh"
args = ["--format", "text"]            # The rendered message is appended as the last argument

# --- CLI Agent ---
[[agents]]
id = "ai-coder"
name = "AI Coder"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 900
max_output_chars = 12000
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
update_state_on_start = "in_progress"
update_state_on_success = "done"
update_state_on_fail = "todo"
callback = "mcp"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"
skip_callback_state = false               # Set true when the AI manages state via MCP
# mcp_instructions = "..."               # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# [agents.cli.env_vars]                   # Extra environment variables for the executor
# HTTPS_PROXY = "http://proxy.internal:3128"
```

## Справочник по разделам

### `[server]`

| Поле | Тип | Обязательное | По умолчанию | Описание |
|------|-----|--------------|--------------|----------|
| `listen` | String | Да | -- | Адрес привязки TCP в формате `host:port` |

### `[security]`

Сам раздел обязателен, даже если оба поля сохраняют значения по умолчанию.

| Поле | Тип | Обязательное | По умолчанию | Описание |
|------|-----|--------------|--------------|----------|
| `webhook_secrets` | Массив строк | Нет | `[]` | Действительные секреты HMAC-SHA256 для проверки входящих запросов. Каждый пробуется по порядку до первого совпадения, поэтому на время ротации ключей можно настроить несколько. |
| `allow_unsigned` | Boolean | Нет | `false` | При `true` заголовки подписи вообще не читаются, и принимается любой запрос. **Только для разработки.** |

**Проверка подписи.** Подпись — это HMAC-SHA256 необработанного тела запроса, передаваемый как `sha256=<hex>` (префикс `sha256=` необязателен). Она принимается в любом из следующих заголовков:

| Заголовок | Статус |
|-----------|--------|
| `X-Sylvode-Signature` | Канонический |
| `X-Webhook-Signature` | Канонический; заголовок, который отправляет Sylvode API |
| `X-OpenPR-Signature` | Устаревший; принимается с уведомлением об устаревании в stderr, не будет удалён до v2.0 |

Приоритета между ними нет: читаются все присутствующие заголовки подписи, и все значения после удаления префикса `sha256=` должны быть идентичны. Если они различаются (или один заголовок повторяется с разными значениями) либо значение не состоит из видимых символов ASCII, запрос отклоняется с `401`, даже если одно из значений действительно. Запрос без заголовка подписи отклоняется с `401`, если не задано `allow_unsigned = true`.

### `[features]`

Все флаги функций по умолчанию равны `false`, поэтому более рискованные пути нужно включать явно.

| Поле | Тип | По умолчанию | Описание |
|------|-----|--------------|----------|
| `tunnel_enabled` | Boolean | `false` | Включить подсистему WSS-туннеля (также требуется `[tunnel] enabled = true`) |
| `cli_enabled` | Boolean | `false` | Включить тип агента `cli`; иначе он возвращает `cli disabled by feature flag or safe mode` |
| `callback_enabled` | Boolean | `false` | Включить обратные вызовы о начале и результате для агентов `cli` |

Остальные типы агентов (`openclaw`, `sylvode`, `webhook`, `custom`) не зависят ни от каких флагов.

### `[runtime]`

| Поле | Тип | По умолчанию | Описание |
|------|-----|--------------|----------|
| `cli_max_concurrency` | Integer | `1` | Максимальное число задач `cli`, которые туннель выполняет одновременно (используется не менее 1). На задачи, поступающие через `POST /webhook`, это ограничение не распространяется. |
| `http_timeout_secs` | Integer | `15` | Тайм-аут исходящих HTTP-запросов (пересылка webhook, Signal API, обратные вызовы). Подпроцессы агентов `openclaw`, `sylvode` и `custom` прерываются по тайм-ауту через это значение или через 60 секунд — в зависимости от того, что больше. |
| `tunnel_reconnect_backoff_max_secs` | Integer | `60` | Верхний предел отсрочки переподключения туннеля (никогда не меньше `reconnect_secs`) |

### `[tunnel]`

Подробная документация — в разделе [WSS-туннель](../tunnel/index.md).

### `[[agents]]`

Подробная документация — в разделах [Типы агентов](../agents/index.md) и [Справочник исполнителей](../agents/executors.md).

## Переменные окружения

| Переменная | Описание |
|------------|----------|
| `SYLVODE_WEBHOOK_SAFE_MODE` | `1`, `true`, `yes` или `on` (в любом регистре) принудительно отключает туннель, CLI и обратные вызовы независимо от конфигурации. Любое другое значение оставляет безопасный режим выключенным. |
| `OPENPR_WEBHOOK_SAFE_MODE` | Устаревшее имя `SYLVODE_WEBHOOK_SAFE_MODE`; по-прежнему читается, с уведомлением об устаревании в stderr. Если заданы обе и они расходятся, сервис отказывается запускаться. |
| `RUST_LOG` | Фильтр логов. Цель этого сервиса — `sylvode_webhook`; по умолчанию `sylvode_webhook=info`. Примеры: `sylvode_webhook=debug`, `sylvode_webhook=trace`. Директивы для устаревшей цели `openpr_webhook` переписываются в `sylvode_webhook` с уведомлением об устаревании. |

Логи пишутся в stdout; уведомления об устаревании — в stderr, каждое не более одного раза на процесс.

### Переменные окружения для отдельных агентов

CLI-агенты могут передавать подпроцессу исполнителя дополнительные переменные окружения через `[agents.cli.env_vars]`, например прокси:

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```

MCP-сервер Sylvode не читает переменные окружения; его URL API, токен бота и рабочее пространство берутся из его собственного файла конфигурации. См. [Настройку MCP](../agents/executors.md#mcp-closed-loop-automation). Обратите внимание, что непустая таблица `env_vars` также включает в промпт инструкции MCP по умолчанию.

## Безопасный режим

Установка `SYLVODE_WEBHOOK_SAFE_MODE=1` отключает:

- Выполнение CLI-агентов (`cli_enabled` считается равным `false`)
- Отправку обратных вызовов (`callback_enabled` считается равным `false`)
- WSS-туннель (`tunnel_enabled` считается равным `false`)

Остальные типы агентов (`openclaw`, `sylvode`, `webhook`, `custom`) продолжают работать. Так сервис ограничивается только работой с webhook без редактирования файла конфигурации.

```bash
SYLVODE_WEBHOOK_SAFE_MODE=1 ./sylvode-webhook config.toml
```

Если обе переменные заданы с разным смыслом, запуск завершается ошибкой:

```
ERROR sylvode_webhook::app: SYLVODE_WEBHOOK_SAFE_MODE="1" and the legacy OPENPR_WEBHOOK_SAFE_MODE="0" disagree; set only SYLVODE_WEBHOOK_SAFE_MODE
```

## Минимальная конфигурация

Минимальная допустимая конфигурация:

```toml
[server]
listen = "127.0.0.1:9090"

[security]
allow_unsigned = true
```

Она запускает сервис без агентов и без проверки подписи, поэтому на каждую задачу для бота возвращается `no_agent`. Полезна только для разработки.

## Чек-лист для продакшена

- [ ] Задайте хотя бы одно значение в `webhook_secrets`
- [ ] Оставьте `allow_unsigned = false`
- [ ] Настройте хотя бы одного агента и явно задайте `message_template` / `prompt_template`
- [ ] Если используются CLI-агенты: задайте `cli_enabled = true` и проверьте белый список исполнителей
- [ ] Если используется туннель: используйте `wss://` (а не `ws://`) и задайте `hmac_secret`
- [ ] Оставьте `RUST_LOG=sylvode_webhook=info` (`debug`/`trace` дают очень подробный вывод)
- [ ] Рассмотрите запуск с `SYLVODE_WEBHOOK_SAFE_MODE=1`, чтобы сначала проверить пути без CLI
