---
title: Справочник конфигурации
description: Sylvode читает все настройки из одного TOML-файла (config/sylvode.toml) и не использует переменные окружения. Справочник по всем разделам, compose-файлам, переменным compose и логированию.
---
# Справочник конфигурации

**Один TOML-файл, никаких переменных окружения.** Бинарные файлы `api`, `worker`, `mcp-server` и `sylvode` читают все настройки из единственного файла конфигурации и не используют ни одной переменной окружения.

- Путь берётся из `--config <PATH>` и по умолчанию равен `config/sylvode.toml` относительно рабочего каталога процесса.
- Если нового файла нет, используется устаревший `config/openpr.toml` с предупреждением об устаревании. Если существуют оба, запуск завершается ошибкой, пока `--config` не выберет один из них.
- Отсутствие файла — ошибка запуска. Бинарные файлы никогда не придумывают URL базы данных или ключ подписи.
- Неизвестные ключи отклоняются, поэтому настройка с опечаткой приводит к ошибке запуска, а не игнорируется.
- Форма каждого присутствующего значения проверяется при запуске; обязательность значения определяет бинарный файл, которому оно нужно. Поэтому развёртыванию только с MCP не нужны разделы `[database]` и `[auth]`. Проверка сообщает обо всех проблемах в одной ошибке.

`config/sylvode.example.toml` в репозитории — снабжённый комментариями справочный файл:

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

Значения, всё ещё содержащие `replace_with_`, пустые строки и нераскрытые шаблоны `${...}` отклоняются.

## Разделы

| Раздел | Кто читает | Ключи (значения по умолчанию в скобках) |
|--------|------------|------------------------------------------|
| `[server]` | api, worker | `app_name` (имя бинарного файла), `bind_addr` (у каждого бинарного файла своё значение по умолчанию; API прослушивает `0.0.0.0:8081`) |
| `[database]` | api, worker | `url` (**обязателен**; полный URL, включая пароль, никогда не попадает в логи), `max_connections` (`20`), `min_connections` (`2`), `connect_timeout_seconds` (`5`), `idle_timeout_seconds` (`30`), `acquire_timeout_seconds` (`5`) |
| `[auth]` | api, worker | `jwt_secret` (**обязателен**; не менее 16 символов, рекомендуется 64 шестнадцатеричных символа), `access_ttl_seconds` (`1296000`, 15 дней), `refresh_ttl_seconds` (`1728000`, 20 дней), `default_author_id` (необязателен; реальный ненулевой UUID пользователя), `allow_insecure_cookies` (`false`; принимается, только если `server.bind_addr` — loopback-адрес) |
| `[logging]` | все | `filter` (директивы `tracing`; по умолчанию `<service>=info,tower_http=info`), `format` -- `json` или `text` (`json`), `output` -- `stderr` или `stdout` (`stderr`) |
| `[storage]` | api, worker | `backend` -- `local` или `s3` (`local`), `dir` (`./uploads`); `[storage.s3]` с `endpoint`, `bucket`, `region` (`us-east-1`), `access_key_id`, `secret_access_key`, `session_token`, обязателен только при `backend = "s3"` |
| `[audit]` | worker | `operation_log_retention_days` (`30`, диапазон от `1` до `3650`) |
| `[migrations]` | api | `replay` (`false`), `continue_on_error` (`false`); аварийные механизмы средства выполнения миграций, которые включают осознанно и затем снова выключают |
| `[outbound]` | api, worker | `allowed_hosts` -- массив строк `"host"` или `"host:port"` (`[]`), `allow_private` (`false`) |
| `[flow]` | api, worker | `dispatch_max_attempts` (`10`), `collab_allowed_origins` -- массив origin вида `scheme://host[:port]`, которым разрешено открывать сеанс совместной работы в реальном времени (`[]`) |
| `[mcp]` | mcp-server, sylvode | `api_url` (`http://localhost:8081`), `bot_token` (префикс `opr_`; **обязателен** для транспорта stdio и CLI, не используется `http` и `sse`), `workspace_id` (**обязателен**; реальный ненулевой UUID), `transport` -- `stdio`, `http` или `sse` (`stdio`), `bind_addr` (`127.0.0.1:8090`) |

Сгенерируйте ключ подписи командой:

```bash
openssl rand -hex 32
```

Смена `auth.jwt_secret` делает недействительными все выданные токены доступа и обновления.

::: warning Удалённый ключ
`mcp.auth_token`, прежний общий входящий секрет MCP-сервера, удалён. Файл, который всё ещё его содержит, отклоняется при запуске: удалите эту строку. Вызывающие по HTTP и SSE теперь аутентифицируются собственным токеном бота (см. [MCP-сервер](/ru/sylvode/mcp-server/#authentication)).
:::

### Пример: API и worker

```toml
[server]
bind_addr = "0.0.0.0:8081"

[database]
url = "postgres://openpr:<password>@localhost:5432/openpr"

[auth]
jwt_secret = "<64 hex characters>"

[logging]
format = "text"

[storage]
backend = "local"
dir = "./uploads"
```

### Пример: только MCP-сервер

Полная конфигурация только для MCP занимает три строки:

```toml
[mcp]
bot_token = "opr_..."
workspace_id = "..."
```

`mcp.api_url` должен быть доступен оттуда, где работает MCP-сервер: `http://localhost:8081` с хоста, `http://api:8080` изнутри сети compose.

### Исходящие запросы {#outbound-requests}

Доставки webhook и AI-задач проверяются при настройке эндпоинта и повторно перед каждой доставкой. Эндпоинт, хост которого разрешается в loopback, частный, link-local или иной внутренний адрес, отклоняется, а перенаправления не выполняются. `outbound.allowed_hosts` перечисляет исключения, которые сопоставляются буквально и без учёта регистра; шаблоны с подстановочными знаками, URL и пути отклоняются при запуске. `outbound.allow_private = true` отключает проверку и предназначен только для закрытой сети под вашим контролем.

```toml
[outbound]
allowed_hosts = ["webhook:9090", "api:8080", "mcp-server:8090", "frontend:80"]
allow_private = false
```

## Переопределения из командной строки

Файл конфигурации — единственный источник настроек, но несколько флагов командной строки переопределяют его:

| Бинарный файл | Флаги |
|---------------|-------|
| `api` | `--config`, `--build-info` (вывести сведения о происхождении сборки в формате JSON и выйти) |
| `worker` | `--config`, `--concurrency` (по умолчанию `4`; множитель размера пакета на один опрос) |
| `mcp-server` | `--config`, `--api-url`, `--bot-token`, `--workspace-id`, `--format`; `serve` добавляет `--transport`, `--bind-addr` |
| `sylvode` | `--config`, `--api-url`, `--bot-token`, `--format`; команды рабочего пространства добавляют `--workspace-id` |

Токен, переданный в командной строке, могут прочитать другие локальные процессы; храните секреты в файле.

## Файлы Docker Compose {#docker-compose-files}

`scripts/start.sh` генерирует два файла конфигурации для compose-стека и монтирует каждый только для чтения в `/app/config/sylvode.toml` в соответствующих контейнерах:

| Файл | Куда монтируется | Содержимое |
|------|------------------|------------|
| `config/sylvode.compose.toml` | `api`, `worker` | `[server] bind_addr = "0.0.0.0:8080"`, `[database]`, указывающий на сервис `postgres`, случайный `[auth] jwt_secret`, `[logging]`, `[storage] dir = "/app/uploads"`, `[migrations]`, `[outbound]` |
| `config/sylvode.compose.mcp.toml` | `mcp-server` | Только `[logging]` и `[mcp]`, с `api_url = "http://api:8080"`; без URL базы данных и без ключа подписи |

Оба файла содержат сгенерированные секреты. Они записываются с режимом `644`, чтобы пользователь контейнера мог их читать; вместо этого защитите каталог развёртывания и никогда не коммитьте эти файлы.

Compose-файл запускает MCP-сервер с `--transport http --bind-addr 0.0.0.0:8090`, что переопределяет значения из файла.

`scripts/start.sh` перед запуском стека проверяет оба файла по известным ему ключам (`bash scripts/start.sh --check-config` выполняет только проверку). Эта проверка пока не принимает раздел `[flow]` и `auth.allow_insecure_cookies`, поэтому compose-файл, использующий их, не проходит её, хотя бинарные файлы их принимают.

## Переменные Docker Compose {#docker-compose-variables}

`.env` читают только `docker compose` и образ PostgreSQL. Это не конфигурация приложения.

| Переменная | По умолчанию | Назначение |
|------------|--------------|------------|
| `POSTGRES_PASSWORD` | генерируется `scripts/start.sh` | Начальный пароль PostgreSQL; должен совпадать с паролем в `database.url` |
| `SYLVODE_BIND_HOST` | `127.0.0.1` | Интерфейс хоста, на котором публикуются порты |
| `SYLVODE_API_PORT` | `8081` | Опубликованный порт API (порт контейнера `8080`) |
| `SYLVODE_FRONTEND_PORT` | `3000` | Опубликованный порт фронтенда (порт контейнера `80`) |
| `SYLVODE_MCP_PORT` | `8090` | Опубликованный порт MCP |
| `SYLVODE_RUNTIME_BASE` | `debian:bookworm-slim`; `scripts/start.sh` подбирает его под хост Debian | Базовый образ среды выполнения для `Dockerfile.prebuilt`; должен содержать glibc не старее, чем на хосте |
| `SYLVODE_FRONTEND_DOCKERFILE` | `Dockerfile` | `Dockerfile.prebuilt` раздаёт существующий `frontend/build` вместо сборки |
| `SYLVODE_APP_CONFIG_PATH`, `SYLVODE_MCP_CONFIG_PATH` | `./config/sylvode.compose.toml`, `./config/sylvode.compose.mcp.toml` | Монтируемые файлы конфигурации; их задаёт `scripts/start.sh` |
| `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` | `9090`, `ghcr.io/sylvode/sylvode-webhook:latest`, `./config/sylvode-webhook.example.toml` | Необязательный сервис `webhook` профиля `connectors`; это имя образа существует начиная с первого выпуска Sylvode Webhook после 0.3.3, см. [Развёртывание в Docker](/ru/sylvode/deployment/#webhook) |
| `SYLVODE_COMPOSE_STAGED` | `0` | `1` заставляет `scripts/start.sh` запускать сервисы по одному (для podman-compose) |

Устаревшие имена `OPENPR_*` и `MCP_SERVER_PORT` по-прежнему читаются `scripts/start.sh` с предупреждением об устаревании; см. [Миграция с OpenPR](/ru/sylvode/getting-started/installation#migrating-from-openpr).

## Логирование

`[logging]` заменяет `RUST_LOG`: уровень логирования задаётся в файле конфигурации, а не в окружающей оболочке.

```toml
[logging]
filter = "api=debug,tower_http=info,sea_orm=warn"
format = "text"
output = "stderr"
```

`filter` принимает директивы `tracing-subscriber` и проверяется при запуске. Транспорт stdio MCP-сервера использует stdout для JSON-RPC, поэтому всегда пишет логи в stderr и сообщает, что `output = "stdout"` переопределён.

## Следующие шаги

- [Развёртывание в Docker](/ru/sylvode/deployment/#docker) -- Compose-стек
- [Продакшен-развёртывание](/ru/sylvode/deployment/#production) -- Обратный прокси, секреты и резервные копии
- [Установка](/ru/sylvode/getting-started/installation) -- Начало работы
