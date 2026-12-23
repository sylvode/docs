---
title: Установка
description: Установите Sylvode с помощью Docker Compose (scripts/start.sh), с Podman или путём сборки бинарных файлов Rust и фронтенда SvelteKit из исходного кода.
---
# Установка

Sylvode можно установить с помощью Docker Compose через `scripts/start.sh`, с Podman или из исходного кода. Путь через compose — самый быстрый способ получить полноценный экземпляр.

::: tip Рекомендуется
`scripts/start.sh` генерирует конфигурацию, собирает release-бинарные файлы и запускает все сервисы (PostgreSQL, API, worker, MCP-сервер, фронтенд) с помощью `docker compose`.
:::

## Предварительные требования {#prerequisites}

| Требование | Для чего нужно | Примечания |
|------------|----------------|------------|
| Docker с плагином `docker compose` или Podman | Установка через compose | `scripts/start.sh` вызывает `docker compose` |
| Набор инструментов Rust | Установка через compose и сборка из исходного кода | `scripts/start.sh` запускает `cargo build --workspace --release` на хосте, а `Dockerfile.prebuilt` копирует эти бинарные файлы в образы. `rust-toolchain.toml` закрепляет Rust 1.100.1 |
| Python 3 с `tomllib` (3.11+) | Установка через compose | `scripts/start.sh` проверяет с его помощью сгенерированные файлы |
| `curl` | Установка через compose | Используется для ожидания ответа сервисов |
| Bun | Сборка фронтенда из исходного кода | Образ фронтенда в compose собирается с Bun внутри контейнера |
| PostgreSQL 16 | Сборка из исходного кода | Compose-стек использует образ `postgres:16` |

## Способ 1: Docker Compose (рекомендуется) {#method-1-docker-compose-recommended}

Клонируйте репозиторий и запустите стартовый скрипт:

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

При первом запуске скрипт:

1. Создаёт `.env` из `.env.example` со случайным `POSTGRES_PASSWORD`. Этот файл читают только `docker compose` и образ PostgreSQL.
2. Генерирует `config/sylvode.compose.toml` (читают API и worker) и `config/sylvode.compose.mcp.toml` (читает MCP-сервер) со случайными локальными начальными секретами, не выводя их.
3. Проверяет оба файла и `.env`.
4. Собирает release-бинарные файлы и запускает `docker compose up -d --build`.
5. Ждёт, пока API, MCP-сервер и фронтенд начнут отвечать, затем выводит их URL.

Сгенерированные файлы содержат настоящие секреты: замените начальные значения перед использованием в продакшене и никогда не коммитьте эти файлы.

Compose-файл определяет следующие сервисы:

| Сервис | Опубликованный порт | Описание |
|--------|---------------------|----------|
| `postgres` | нет (только сеть compose) | PostgreSQL 16; база данных и роль `openpr` |
| `api` | `8081` (порт контейнера `8080`) | REST API |
| `worker` | нет | Фоновые конвейеры |
| `mcp-server` | `8090` | MCP-сервер, транспорт HTTP |
| `frontend` | `3000` (порт контейнера `80`) | Веб-интерфейс на nginx; проксирует `/api` на API |
| `webhook` | `9090`, только с профилем `connectors` | Необязательный приёмник Sylvode Webhook |

Порты публикуются на `127.0.0.1`, если `SYLVODE_BIND_HOST` не указывает иное; переменные compose описаны в разделе [Конфигурация](/ru/sylvode/configuration/#docker-compose-variables).

Проверьте сервисы:

```bash
docker compose ps
```

Скрипт также принимает один из следующих параметров:

| Параметр | Действие |
|----------|----------|
| `--check-config` | Сгенерировать недостающие файлы, проверить файлы конфигурации и `.env`, затем выйти, ничего не запуская |
| `--pull` | Выполнить `docker compose pull` перед сборкой |
| `--no-build` | Пропустить `cargo build` и использовать бинарные файлы, уже находящиеся в `target/release` (`api`, `worker`, `mcp-server`) |

::: warning Первая учётная запись
В веб-интерфейсе нет страницы регистрации. Первая учётная запись создаётся через `POST /api/v1/auth/register`, пока в базе данных нет пользователей, и становится системным администратором. Сделайте это до того, как API станет доступен другим; см. [Быстрый старт](#quickstart).
:::

## Способ 2: Podman

`scripts/start.sh` запускает `docker compose`, поэтому на хосте с Podman предоставьте команду `docker`, управляющую Podman (например, пакет совместимости `podman-docker`), вместе с провайдером compose. С podman-compose установка `SYLVODE_COMPOSE_STAGED=1` заставляет скрипт выполнить сборку один раз, а затем запускать сервисы по одному в порядке зависимостей:

```bash
SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh
```

::: tip DNS внутри контейнера фронтенда
nginx фронтенда разрешает имя сервиса `api` во время запроса. Его резолвер записывается при запуске контейнера из собственного `/etc/resolv.conf` контейнера, поэтому он работает в сетях Docker и Podman без изменения образа.
:::

При rootless Podman `scripts/start.sh` предупреждает, если `./uploads` внутри контейнера не принадлежит uid 1000, и выводит команду `podman unshare chown`, которая это исправляет.

## Способ 3: Сборка из исходного кода

### Бэкенд

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
cargo build --workspace --release
```

Бинарные файлы помещаются в `target/release/`:

- `api` -- сервер REST API
- `worker` -- фоновый worker
- `mcp-server` -- MCP-сервер (и устаревшее имя CLI)
- `sylvode` -- инструмент командной строки
- `list-tools` -- выводит реестр инструментов MCP

### База данных

`scripts/dev-up.sh` запускает только сервис PostgreSQL из compose и публикует его на `127.0.0.1:5432`. Можно также использовать собственный PostgreSQL 16 с базой данных и ролью `openpr`.

SQL-файлы из `migrations/` встраиваются в бинарный файл API, и при запуске API по порядку применяет все недостающие. Ручной шаг миграции не нужен.

### Конфигурация

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

Задайте как минимум `database.url` и `auth.jwt_secret` для API и worker, а также раздел `[mcp]` для MCP-сервера. Процессы, запущенные на хосте, обращаются к PostgreSQL через опубликованный порт, поэтому в `database.url` должен быть указан `localhost`, а не имя хоста compose `postgres`. См. [Справочник конфигурации](/ru/sylvode/configuration/).

### Фронтенд

```bash
cd frontend
bun install
bun run build
```

Результат сборки — статическое одностраничное приложение в `frontend/build/`. Раздавайте его веб-сервером, который также проксирует `/api` на API, как это делает входящий в комплект `frontend/nginx.conf`.

### Запуск сервисов

```bash
# Terminal 1: API server (listens on server.bind_addr, default 0.0.0.0:8081)
./target/release/api --config config/sylvode.toml

# Terminal 2: worker
./target/release/worker --config config/sylvode.toml

# Terminal 3: MCP server over HTTP (default bind address 127.0.0.1:8090)
./target/release/mcp-server serve --config config/sylvode.toml --transport http
```

`--config` необязателен: каждый бинарный файл ищет `config/sylvode.toml` относительно своего рабочего каталога.

## Проверка установки

```bash
# API health check
curl http://localhost:8081/health

# MCP server health check (the only MCP path that needs no bot token)
curl http://localhost:8090/health

# Frontend
curl -s http://localhost:3000 | head -5
```

Затем откройте `http://localhost:3000` в браузере.

## Удаление

### Docker Compose

```bash
cd sylvode
bash scripts/stop.sh     # docker compose down
bash scripts/clean.sh    # docker compose down -v: also deletes the database volume, asks for confirmation
```

### Сборка из исходного кода

```bash
# Stop the running processes, then remove the build output
cargo clean
```

## Следующие шаги

- [Быстрый старт](#quickstart) -- Создание первого администратора, рабочего пространства и проекта
- [Развёртывание в Docker](/ru/sylvode/deployment/#docker) -- Подробно о compose-стеке
- [Продакшен-развёртывание](/ru/sylvode/deployment/#production) -- Обратный прокси, секреты и резервные копии

---

## Быстрый старт {#quickstart}

Это руководство поможет вам запустить Sylvode и создать первое рабочее пространство, проект и задачи. Предполагается, что вы выполнили [установку](/ru/sylvode/getting-started/installation) с помощью Docker Compose, так что API опубликован на `http://localhost:8081`, а веб-интерфейс — на `http://localhost:3000`.

### Шаг 1: Запустите Sylvode

Из каталога репозитория:

```bash
bash scripts/start.sh
```

Скрипт ждёт, пока API, MCP-сервер и фронтенд начнут отвечать, затем выводит URL сервисов и вывод `docker compose ps`. Проверить сервисы можно в любой момент:

```bash
docker compose ps
```

### Шаг 2: Создайте первого администратора

В веб-интерфейсе есть страница входа, но нет страницы регистрации. Пока в базе данных нет ни одного пользователя, `POST /api/v1/auth/register` создаёт первую учётную запись без аутентификации и назначает ей системную роль `admin`:

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "name": "Admin",
    "password": "a-long-password"
  }'
```

`email`, `name` и `password` обязательны, а пароль должен содержать не менее 8 символов.

::: warning Открыта только первая учётная запись
Как только появляется хотя бы один пользователь, тот же эндпоинт требует bearer-токен системного администратора и создаёт обычные учётные записи `user`. Создайте первую учётную запись до того, как API станет доступен кому-либо ещё. Дальнейшие учётные записи администраторы создают в веб-интерфейсе в разделе **Admin → Users**.
:::

Если вместо этого нужна демо-установка с данными, `scripts/bootstrap-restaurant-demo.sh` создаёт демо-аккаунт, рабочее пространство, проект `restaurant_ordering_default` с примерами записей и токен бота рабочего пространства. Скрипт отказывается работать с нелокальными URL API, если не задано `OPENPR_DEMO_ALLOW_REMOTE=1`.

### Шаг 3: Войдите и создайте рабочее пространство

Откройте `http://localhost:3000`, войдите с учётной записью из шага 2 и создайте рабочее пространство:

1. Откройте **Workspace** и выберите создание рабочего пространства.
2. Введите имя. Slug генерируется из имени и может быть изменён.
3. Подтвердите.

Рабочее пространство — контейнер верхнего уровня для проектов, участников, меток и токенов ботов. Создавший его пользователь становится его **владельцем** (owner).

### Шаг 4: Создайте проект

Внутри рабочего пространства создайте проект:

1. Введите имя и ключ проекта (например, `API`). Ключ может содержать только заглавные буквы и цифры.
2. Выберите тип проекта.
3. Подтвердите.

Идентификатор задачи состоит из ключа проекта и порядкового номера внутри проекта, например `API-1`, `API-2`.

### Шаг 5: Создайте задачи

Откройте проект и создайте задачу с заголовком и, при желании, описанием, состоянием, приоритетом, исполнителем и сроком. Задачи также можно создавать через REST API:

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "title": "Set up CI pipeline",
    "state": "todo",
    "priority": "high"
  }'
```

`access_token` возвращается эндпоинтом `POST /api/v1/auth/login` (см. [Аутентификация](/ru/sylvode/api/#authentication)). Если `state` не указан, используется состояние проекта по умолчанию; если не указан `priority`, он равен `medium`.

### Шаг 6: Используйте kanban-доску

Откройте представление **Board** проекта. Задачи распределены по колонкам — по одной на каждое состояние рабочего процесса. Во встроенном рабочем процессе это:

| Колонка | Состояние |
|---------|-----------|
| Backlog | `backlog` |
| Todo | `todo` |
| In Progress | `in_progress` |
| Done | `done` |

Вместо него проекты могут использовать пользовательский рабочий процесс; см. [Состояния рабочего процесса](/ru/sylvode/issues/#workflow).

### Шаг 7: Добавьте участников команды

Участники — это существующие учётные записи пользователей. Откройте **Workspace → Members**, найдите пользователя, выберите роль и добавьте его.

| Роль | Как назначается |
|------|-----------------|
| `owner` | Создатель рабочего пространства. Роль владельца нельзя изменить. |
| `admin` | Выбирается при добавлении или редактировании участника. Администраторы управляют участниками и настройками рабочего пространства. |
| `member` | Выбирается при добавлении или редактировании участника. |

Точные правила описаны в разделе [Участники и права доступа](/ru/sylvode/workspace/#members).

### Шаг 8: Подключите AI-ассистента (необязательно)

1. Создайте токен бота для stdio-транспорта MCP. Токен бота привязан к транспорту, через который он используется, а токены, созданные в веб-интерфейсе, предназначены для прямого использования REST, поэтому создайте этот токен через API от имени владельца или администратора рабочего пространства:

   ```bash
   curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <access_token>" \
     -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
   ```

   Ответ один раз содержит исходный `token`; скопируйте его.
2. Поместите токен и ID рабочего пространства в раздел `[mcp]` файла конфигурации Sylvode:

   ```toml
   [mcp]
   api_url = "http://localhost:8081"
   bot_token = "opr_your_token_here"
   workspace_id = "your-workspace-uuid"
   ```

3. Укажите вашему MCP-клиенту бинарный файл `mcp-server` с этим файлом. Для Claude Desktop:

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

Бинарный файл `mcp-server` не читает переменные окружения, поэтому блока `env` нет; используйте абсолютный путь, потому что рабочий каталог определяет клиент. После этого ассистент может получать список проектов, создавать задачи, управлять спринтами и вызывать другие инструменты MCP. Транспорты HTTP и SSE описаны в разделе [MCP-сервер](/ru/sylvode/mcp-server/).

### Что дальше?

- [Управление рабочими пространствами](/ru/sylvode/workspace/) -- Рабочие пространства, проекты и участники
- [Задачи и рабочий процесс](/ru/sylvode/issues/) -- Поля и состояния задач
- [Планирование спринтов](/ru/sylvode/issues/#sprints) -- Спринты
- [Центр управления](/ru/sylvode/governance/) -- Предложения, голосование и оценки доверия
- [Справочник API](/ru/sylvode/api/) -- REST API
- [MCP-сервер](/ru/sylvode/mcp-server/) -- Транспорты и инструменты MCP
- [CLI](/ru/sylvode/cli/) -- Инструмент командной строки `sylvode`

---

## Миграция с OpenPR {#migrating-from-openpr}

Раньше Sylvode назывался **OpenPR**. Продукт, его инструмент командной строки, файлы конфигурации, переменные compose, URI ресурсов MCP, архивы релизов, заголовки протокола и сопутствующий webhook-сервис теперь носят имя Sylvode. Ваши данные никуда не переносятся: REST API, имена инструментов MCP, объекты базы данных и ABI плагинов сохраняют свои прежние идентификаторы, и переименовывать базу данных или каталог данных не требуется.

### Период совместимости

- Каждое старое имя из перечисленных ниже **продолжает работать на протяжении всей линейки 1.x** и проходит по тому же пути кода, что и его новое имя.
- Начиная с **v1.0**, использование старого имени выдаёт **предупреждение об устаревании**, в котором указаны старое имя, его замена и самая ранняя версия удаления.
- Старые имена будут удалены **не раньше v2.0** и только после отдельного принятого решения об удалении. v1.0 ничего не удаляет.

Где появляется предупреждение:

| Используемое старое имя | Где | Текст предупреждения |
|---|---|---|
| `mcp-server <command>` для любой команды, кроме `serve` | stderr, один раз на процесс | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | нигде | Имя исполняемого файла сервера — стабильная метка сервиса, и оно не вызывает предупреждения ни на одном транспорте. |
| `config/openpr.toml`, найденный при обнаружении по умолчанию | одна строка лога уровня `warn` на процесс в `api`, `worker`, `mcp-server` и `sylvode` | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `config/openpr.compose.toml` или `config/openpr.compose.mcp.toml`, выбранный `scripts/start.sh` | stderr, один раз на файл за запуск | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| Переменная compose `OPENPR_*` или `MCP_SERVER_PORT`, прочитанная `scripts/start.sh` | stderr, один раз на переменную за запуск | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| URI ресурса MCP `openpr://` | результат `resources/read` | `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}` рядом с `_meta.canonical_uri`, на каждом транспорте |

Примеры текстов показывают одну команду, файл или переменную; в реальной строке указано то имя, которое использовали вы. В предупреждении CLI появляются только имена подкоманд, но никогда значения аргументов. Явное `--config config/openpr.toml` не вызывает предупреждения. Чтение через `sylvode://` не содержит `_meta.deprecation`, тело ресурса не меняется, а эндпоинты списков возвращают только URI `sylvode://`.

Предупреждение никогда не меняет стандартный вывод или код выхода, а сбой вывода предупреждения никогда не приводит к сбою команды.

### Что переименовано

#### Точки входа продукта

| Старое имя | Новое имя |
|---|---|
| `mcp-server` в роли CLI (`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | `sylvode` с теми же командами; стандартный вывод и коды выхода одинаковы под обоими именами |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml` (обнаружение по умолчанию) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` (переменные compose) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| URI ресурсов MCP `openpr://` | `sylvode://` |
| Архивы релизов `openpr-<target>` | `sylvode-<target>` (архив `openpr-<target>` содержит те же бинарные файлы) |
| Репозиторий `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`; GitHub перенаправляет старый URL для клонирования, fetch и веб-ссылок, поэтому существующие клоны продолжают работать. Выполните `git remote set-url origin https://github.com/sylvode/sylvode.git`, чтобы перевести клон на новый URL |

Перечисленные выше переменные compose читают только `docker compose` и `scripts/start.sh`: `api`, `worker` и `mcp-server` вообще не читают переменные окружения и берут все настройки из файла конфигурации TOML. Настройки приложения, которые более старые релизы брали из переменных окружения, например URL базы данных, секрет JWT, а также URL API, токен бота и рабочее пространство MCP-сервера, теперь являются ключами этого файла; см. [Справочник конфигурации](/ru/sylvode/configuration/).

Команды Flow (`features`, `objects`, `collections`, `records`, `collab`, `deliveries`) существуют только в `sylvode`, а `serve` — только в `mcp-server`.

#### Webhook-сервис

| Старое имя | Новое имя |
|---|---|
| Отображаемое имя OpenPR Webhook | Sylvode Webhook |
| Исполняемый файл `openpr-webhook` | `sylvode-webhook` |
| Образ `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook` (тот же дайджест) |
| Архив `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| Входящий заголовок подписи `X-OpenPR-Signature` | `X-Sylvode-Signature` (или `X-Webhook-Signature`) |
| Переменная окружения `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| Цель `RUST_LOG` `openpr_webhook` | `sylvode_webhook` |
| Служба `openpr-webhook.service` / launch agent `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

Каждое устаревшее имя webhook при использовании выводит одну строку об устаревании в stderr на процесс. Подробности см. в разделе Sylvode Webhook.

#### Заголовки протокола

| Поверхность | Новый идентификатор | Совместимость |
|---|---|---|
| Заголовки атрибуции MCP-to-API | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | `mcp-server` на протяжении всей линейки 1.x также отправляет `X-OpenPR-MCP-Tool` и `X-OpenPR-MCP-Surface` с теми же значениями, поэтому новый `mcp-server` корректно выполняет атрибуцию и со старым API; API принимает любой из наборов по отдельности. |
| Заголовки скачивания пакета вложений | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | API также возвращает `X-OpenPR-Attachment-Count` и `X-OpenPR-Attachment-File-Count` с теми же значениями. |
| `User-Agent` исходящих webhook | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | Старый токен остаётся в части комментария. См. [изменение поведения](#user-agent) ниже. |

### Что остаётся без изменений

Это стабильные идентификаторы. Они не переименовываются, и удалять их не планируется:

- Префикс REST API `/api/v1` и идентификаторы его схемы
- Имена инструментов MCP и их входные и выходные схемы
- Имена базы данных, ролей, таблиц и столбцов и история миграций, например база данных и роль `openpr`
- ABI плагинов: `openpr_alloc`, `openpr_invoke`, `openpr_plugin_abi_version` и `openpr-plugin-v1.wit`
- Префикс токена бота `opr_`
- Метки сервисов compose `api`, `worker`, `mcp-server` и `frontend`, а также имя сети compose `openpr-network`
- Исполняемый файл сервиса `mcp-server serve`
- `OPENPR_TEST_DATABASE_URL`, переменная для разработки и CI
- Репозиторий webhook `https://github.com/sylvode/sylvode`

### Правила разрешения конфликтов

Когда старые и новые входные данные расходятся, Sylvode отказывается гадать:

- **Присутствуют оба файла конфигурации.** Если существуют и `config/sylvode.toml`, и `config/openpr.toml`, запуск завершается ошибкой. Пока вы храните оба, передавайте `--config <path>`, чтобы явно выбрать один.
- **Конфликтующие переменные compose.** Если переменная `SYLVODE_*` и её старый аналог заданы с разными значениями, `scripts/start.sh` останавливается с ошибкой. Одинаковые значения допускаются.
- **Конфликтующие заголовки атрибуции.** Если канонический и устаревший заголовок одного поля или повторные вхождения любого из них содержат разные значения, API отклоняет запрос с кодом конверта `401`, а не выбирает одно из них.
- **Конфликтующие заголовки подписи webhook.** Sylvode Webhook отклоняет запрос с `401`, если его заголовки подписи содержат разные подписи, даже если одна из них действительна.
- **Конфликтующие переменные безопасного режима.** Sylvode Webhook отказывается запускаться, если `SYLVODE_WEBHOOK_SAFE_MODE` и `OPENPR_WEBHOOK_SAFE_MODE` расходятся.

### Изменение поведения: User-Agent webhook {#user-agent}

Заголовок `User-Agent` может содержать только одно значение, поэтому его нельзя отправить под обоими именами. Исходящие webhook теперь отправляют:

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

`request_headers`, сохраняемые с каждой записью доставки, содержат то же значение.

- Приёмники, которые ищут `OpenPR-Webhook/1.0` **в любом месте** заголовка, продолжают работать.
- Приёмники, которые сравнивают заголовок **точно** с `OpenPR-Webhook/1.0` или проверяют, что он **начинается с** `OpenPR-Webhook/`, перестают находить совпадение. Обновите их, чтобы они принимали `Sylvode-Webhook/`, до обновления отправителя.

### Последовательность обновления

1. Создайте резервную копию базы данных и существующей конфигурации.
2. Установите новые бинарные файлы. Существующие вызовы `mcp-server` и старый файл конфигурации продолжают работать; теперь они выводят описанные выше предупреждения об устаревании.
3. Замените `mcp-server <command>` на `sylvode <command>` в скриптах. Вывод и коды выхода одинаковы.
4. Скопируйте старую конфигурацию под именем файла Sylvode (например, `config/openpr.toml` в `config/sylvode.toml`), сравните оба файла, затем удалите или заархивируйте старый файл, прежде чем полагаться на обнаружение по умолчанию.
5. Перенесите переменные compose на имена `SYLVODE_*`, не задавая конфликтующих значений. Переименовывать каталог данных или базу данных не требуется.
6. Обновите приёмники webhook, которые сопоставляют `User-Agent` точно или по префиксу.
7. Читайте ресурсы MCP через URI `sylvode://`.

Откат на предыдущий релиз безопасен: он сохраняет все старые имена и игнорирует новые заголовки, предупреждения и `_meta.deprecation`.
