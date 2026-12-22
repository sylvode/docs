---
title: Развертывание
---

# Развертывание

---

## Развёртывание в Docker {#docker}

Sylvode поставляется с `docker-compose.yml`, который запускает PostgreSQL, API, worker, MCP-сервер и фронтенд. `scripts/start.sh` подготавливает всё необходимое и запускает стек.

### Быстрый старт

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

При первом запуске скрипт записывает `.env` и два файла конфигурации `config/sylvode.compose.toml` и `config/sylvode.compose.mcp.toml`, проверяет их, собирает release-бинарные файлы на хосте и запускает `docker compose up -d --build`. Подробности см. в разделе [Установка](/ru/sylvode/getting-started/installation#method-1-docker-compose-recommended), а описание файлов — в разделе [Конфигурация](/ru/sylvode/configuration/#docker-compose-files).

### Как собираются образы

Образы `api`, `worker` и `mcp-server` используют `Dockerfile.prebuilt`, который копирует бинарный файл из `target/release` на хосте (`APP_BIN`) в образ среды выполнения (`RUNTIME_BASE`, из `SYLVODE_RUNTIME_BASE`). Образ среды выполнения должен содержать glibc не старее, чем на хосте; на хостах Debian `scripts/start.sh` выбирает подходящий `debian:<codename>-slim` и сохраняет его в `.env`.

Образ `frontend` собирается из `frontend/Dockerfile` с Bun внутри контейнера сборки и раздаётся nginx. `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` вместо этого раздаёт уже существующий `frontend/build`.

### Архитектура сервисов

```mermaid
graph LR
    subgraph Docker["Compose network openpr-network"]
        PG["postgres<br/>:5432"]
        API["api<br/>:8080"]
        WORKER["worker"]
        MCP["mcp-server<br/>:8090"]
        FE["frontend<br/>nginx :80"]
    end

    API --> PG
    WORKER --> PG
    MCP --> API
    FE -->|"/api"| API

    USER["Browser"] -->|"host :3000"| FE
    AIBOT["AI assistants"] -->|"host :8090"| MCP
    CLIENT["API clients"] -->|"host :8081"| API
```

Порты внутри блоков — порты контейнеров. Порты хоста публикуются на `${SYLVODE_BIND_HOST:-127.0.0.1}`; PostgreSQL не публикуется.

### Сервисы

#### postgres

```yaml
postgres:
  image: postgres:16
  environment:
    POSTGRES_DB: openpr
    POSTGRES_USER: openpr
    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD for PostgreSQL}
  expose:
    - "5432"
  volumes:
    - pgdata:/var/lib/postgresql/data
    - ./migrations:/docker-entrypoint-initdb.d
```

При первом запуске с пустым томом `pgdata` образ PostgreSQL инициализирует базу данных и выполняет файлы из `migrations/`. API также применяет все недостающие миграции при запуске.

#### api

```yaml
api:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      RUNTIME_BASE: ${SYLVODE_RUNTIME_BASE:-debian:bookworm-slim}
      APP_BIN: api
  command: ["/app/api", "--config", "/app/config/sylvode.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_API_PORT:-8081}:8080"
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
  depends_on:
    postgres:
      condition: service_healthy
```

Сгенерированный `config/sylvode.compose.toml` задаёт `bind_addr = "0.0.0.0:8080"`, потому что nginx фронтенда проксирует на `api:8080`.

#### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

Worker читает тот же файл, что и API, и не публикует портов.

#### mcp-server

```yaml
mcp-server:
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
  depends_on:
    api:
      condition: service_healthy
```

Его файл содержит только `[logging]` и `[mcp]`, с `api_url = "http://api:8080"`. Каждый HTTP-запрос должен содержать собственный токен бота вызывающего; см. [MCP-сервер](/ru/sylvode/mcp-server/#authentication).

#### frontend

```yaml
frontend:
  build:
    context: ./frontend
    dockerfile: ${SYLVODE_FRONTEND_DOCKERFILE:-Dockerfile}
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_FRONTEND_PORT:-3000}:80"
  depends_on:
    api:
      condition: service_healthy
```

#### webhook (необязательный) {#webhook}

Сервис `webhook` запускает приёмник Sylvode Webhook и стартует только с профилем `connectors`:

```bash
docker compose --profile connectors up -d webhook
```

Определение сервиса в `docker-compose.yml`:

```yaml
webhook:
  profiles:
    - connectors
  image: ${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}
  volumes:
    - ${SYLVODE_WEBHOOK_CONFIG:-./config/sylvode-webhook.example.toml}:/etc/sylvode-webhook/config.toml:ro
  command: ["/app/sylvode-webhook", "/etc/sylvode-webhook/config.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}:9090"
  restart: unless-stopped
```

`SYLVODE_WEBHOOK_IMAGE` и `SYLVODE_WEBHOOK_CONFIG` переопределяют образ и файл конфигурации; `scripts/start.sh` также переносит на них устаревшие `OPENPR_WEBHOOK_IMAGE` и `OPENPR_WEBHOOK_CONFIG` с предупреждением об устаревании.

Имя образа `ghcr.io/sylvode/sylvode-webhook` существует только начиная с первого выпуска Sylvode Webhook после 0.3.3. Каждый из этих выпусков публикует образ и под устаревшим именем образа с тем же дайджестом, а образ содержит и `/app/sylvode-webhook`, и устаревший исполняемый файл (см. Установка). Пока этот выпуск не опубликован, запуск профиля со значениями по умолчанию завершается ошибкой загрузки образа. Чтобы запустить более ранний выпуск, задайте в `SYLVODE_WEBHOOK_IMAGE` зафиксированный тег устаревшего образа и переопределите `command` сервиса устаревшим исполняемым файлом, потому что образы до 0.3.3 включительно не содержат `/app/sylvode-webhook`; оба устаревших имени приведены в разделе [Миграция с OpenPR](/ru/sylvode/getting-started/installation#migrating-from-openpr).

Отредактируйте файл конфигурации до запуска сервиса. Его запись `security.webhook_secrets` содержит заглушку `replace_with_webhook_secret`, которую нужно заменить на `secret` подписки на вебхук, созданной в Sylvode. Sylvode Webhook отказывается запускаться с пустым секретом или с заглушками из собственных примеров, но эту заглушку не распознаёт: запущенный без изменений сервис принимает запросы, подписанные общеизвестным значением. Пример слушает `0.0.0.0:9090` с `security.allow_unsigned = false`, как требуется в контейнере; при `allow_unsigned = true` на этом адресе, который не является loopback, сервис отказывается запускаться, если не задано также `security.allow_unsigned_non_loopback = true`. Отклонённая конфигурация завершается с кодом 1, `restart: unless-stopped` перезапускает её снова и снова, а ошибку показывает `docker compose logs webhook`. Все отказы при запуске перечислены в разделе [Проверки при обновлении](https://github.com/sylvode/sylvode#upgrade-checks) вебхука.

### Тома

| Том | Назначение |
|-----|------------|
| `pgdata` | Данные PostgreSQL |
| `./uploads` | Загруженные файлы (`[storage] dir = "/app/uploads"` в сгенерированном файле) |
| `./migrations` | SQL-миграции для первой инициализации базы данных |
| `./config/*.toml` | Файлы конфигурации, монтируются только для чтения |

Контейнеры работают с uid 1000; `scripts/start.sh` предупреждает, если `./uploads` или файлы конфигурации принадлежат другому uid.

### Проверки работоспособности

| Сервис | Проверка | Интервал |
|--------|----------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

### Типовые операции

```bash
# View logs
docker compose logs -f api
docker compose logs -f mcp-server

# Restart a service
docker compose restart api

# Rebuild the binaries and restart
cargo build --workspace --release
docker compose up -d --build api

# Stop all services
docker compose down

# Stop and remove volumes (WARNING: deletes the database)
docker compose down -v

# Open psql in the database container
docker compose exec postgres psql -U openpr -d openpr

# Validate the configuration files without starting anything
bash scripts/start.sh --check-config
```

### Podman

`scripts/start.sh` запускает `docker compose`; на хосте с Podman предоставьте команду `docker`, работающую через Podman, и провайдер compose. С podman-compose команда `SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` выполняет сборку один раз и запускает сервисы в порядке зависимостей. nginx фронтенда при запуске берёт DNS-резолвер из `/etc/resolv.conf` контейнера, поэтому специальная настройка резолвера для Podman не нужна. При rootless Podman исправьте владельца `./uploads` командой `podman unshare chown -R 1000:1000 uploads`, как предлагает `scripts/start.sh`.

### Следующие шаги

- [Продакшен-развёртывание](#production) -- Обратный прокси, HTTPS и безопасность
- [Конфигурация](/ru/sylvode/configuration/) -- Файл конфигурации и переменные compose
- [Устранение неполадок](/ru/sylvode/troubleshooting/) -- Типичные проблемы

---

## Продакшен-развёртывание {#production}

Это руководство описывает запуск входящего в комплект compose-стека в продакшене с HTTPS, обратным прокси, настоящими секретами и резервными копиями.

### Архитектура

```mermaid
graph LR
    INTERNET["Internet<br/>:443"] --> PROXY["Reverse proxy<br/>(Caddy or nginx), TLS"]
    PROXY --> FE["frontend<br/>127.0.0.1:3000"]
    FE -->|"/api"| API["api<br/>container :8080"]
    PROXY -.->|"optional"| MCP["mcp-server<br/>127.0.0.1:8090"]
    MCP --> API
    API --> PG["postgres"]
    WORKER["worker"] --> PG
```

nginx фронтенда раздаёт веб-интерфейс и проксирует `/api` на API, поэтому одно публичное имя хоста перед портом `3000` обслуживает и то, и другое. По умолчанию compose-стек публикует свои порты на `127.0.0.1`, так что они доступны только через обратный прокси на том же хосте.

### Предварительные требования

- Хост с Docker и плагином `docker compose` (или Podman), набором инструментов Rust и Python 3.11+, как указано в разделе [Установка](/ru/sylvode/getting-started/installation#prerequisites)
- Доменное имя, указывающее на хост

### Шаг 1: Сгенерируйте и проверьте конфигурацию

```bash
git clone https://github.com/sylvode/sylvode.git /opt/sylvode
cd /opt/sylvode
bash scripts/start.sh --check-config
```

Эта команда записывает `.env`, `config/sylvode.compose.toml` и `config/sylvode.compose.mcp.toml` со случайными начальными значениями и проверяет их, ничего не запуская. Перед запуском в эксплуатацию:

- Проверьте `config/sylvode.compose.toml`: `[auth] jwt_secret` — случайное значение из 64 шестнадцатеричных символов; замените его, если вам нужно конкретное значение (`openssl rand -hex 32`). Его последующая смена делает недействительными все выданные токены.
- `POSTGRES_PASSWORD` в `.env` и пароль внутри `database.url` должны оставаться одинаковыми; `scripts/start.sh` отказывается продолжать, если они различаются. Образ PostgreSQL применяет пароль только при инициализации пустого тома.
- `config/sylvode.compose.mcp.toml` содержит значения-заглушки `bot_token` и `workspace_id`, которые лишь проходят проверку. Замените `workspace_id` на UUID вашего рабочего пространства, когда оно появится; транспорт HTTP обслуживает каждый запрос от имени собственного токена бота вызывающего, поэтому `bot_token` там не используется.
- Установите `[logging] format = "json"` (значение, генерируемое по умолчанию) для сборщиков логов.

::: danger Секреты
Сгенерированные файлы содержат секреты и не коммитятся. Они имеют режим `644`, чтобы контейнеры могли их читать; вместо этого ограничьте доступ к каталогу развёртывания (например, `chmod 750 /opt/sylvode`).
:::

### Шаг 2: Запустите стек

```bash
bash scripts/start.sh
```

Скрипт собирает бинарные файлы, запускает сервисы и ждёт, пока API, MCP-сервер и фронтенд начнут отвечать на `127.0.0.1`.

### Шаг 3: Настройте обратный прокси

С Caddy на хосте:

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy автоматически получает и обновляет TLS-сертификаты. С nginx проксируйте имя хоста на `127.0.0.1:3000` и получайте сертификаты привычным вам инструментом.

### Шаг 4: Создайте администратора

Первая учётная запись создаётся через `POST /api/v1/auth/register`, пока нет ни одного пользователя; она становится системным администратором. Сделайте это сразу после первого запуска, до того как URL станет кому-то известен:

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

После этого регистрация требует токен администратора.

### Публикация MCP-сервера

MCP-сервер опубликован на `127.0.0.1:8090`. Если он нужен удалённым AI-клиентам, разместите его за обратным прокси на отдельном имени хоста или пути. Каждый запрос, кроме `/health`, должен содержать собственный токен вызывающего `Authorization: Bearer opr_...`, а у сервера нет собственной идентичности, поэтому неаутентифицированный вызывающий не получит доступа ни к чему, кроме `/health`.

Для SSE через прокси отключите буферизацию ответов на `/sse`, например с помощью `flush_interval -1` в Caddy.

### Чек-лист безопасности

#### Аутентификация

- [ ] `auth.jwt_secret` — случайное значение длиной не менее 16 символов (рекомендуется 64 шестнадцатеричных)
- [ ] Время жизни токенов (`access_ttl_seconds`, `refresh_ttl_seconds`) соответствует вашей политике
- [ ] Первая учётная запись администратора создана сразу после развёртывания
- [ ] Токены ботов имеют минимально необходимые права (`read`, `write`, `admin`) и правильную транспортную поверхность

#### База данных

- [ ] Надёжный `POSTGRES_PASSWORD`, совпадающий с паролем в `database.url`
- [ ] PostgreSQL не опубликован (compose-файл только `expose`-ит его в сети compose)
- [ ] Регулярное резервное копирование (см. ниже)

#### Сеть

- [ ] HTTPS через обратный прокси
- [ ] `SYLVODE_BIND_HOST` оставлен равным `127.0.0.1`, если только что-то вне хоста не должно обращаться к портам напрямую
- [ ] Межсетевой экран, пропускающий только порты прокси
- [ ] `[outbound] allowed_hosts` перечисляет только нужные вам внутренние приёмники webhook, а `allow_private` остаётся `false`

#### Приложение

- [ ] `[logging] filter` без директив `debug` или `trace` в продакшене
- [ ] Отслеживается использование диска каталогом `./uploads`, либо задано `[storage] backend = "s3"`
- [ ] Настроена ротация логов контейнеров

### Резервное копирование базы данных

`scripts/backup-db.sh` записывает сжатый gzip-дамп `pg_dump` базы данных `openpr` в `backups/openpr_backup_<timestamp>.sql.gz` и хранит 7 последних резервных копий:

```bash
bash scripts/backup-db.sh
```

Запускайте его из cron, например ежедневно в 2 часа ночи:

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` восстанавливает резервную копию: он удаляет и заново создаёт базу данных `openpr`, поэтому после этого перезапустите `api`, `worker` и `mcp-server`.

### Мониторинг

```bash
# API liveness and readiness (readiness pings the database)
curl -f http://127.0.0.1:8081/health
curl -f http://127.0.0.1:8081/ready

# MCP server
curl -f http://127.0.0.1:8090/health

# Logs
docker compose logs -f
docker compose logs -f api --tail=100
```

### Масштабирование

- **Worker**: конвейеры на основе очереди выбирают строки с помощью `SELECT ... FOR UPDATE SKIP LOCKED`, а подведение итогов управления берёт advisory-блокировку базы данных, поэтому несколько экземпляров worker могут работать с одной базой данных.
- **MCP-сервер**: не держит подключения к базе данных и не имеет собственной идентичности; каждый вызов передаётся в API.
- **PostgreSQL**: для высокой доступности используйте репликацию PostgreSQL или управляемую базу данных и укажите её в `database.url`.

### Обновление

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` сохраняет существующие файлы конфигурации, пересобирает бинарные файлы и пересоздаёт контейнеры. API применяет новые миграции при запуске. При обновлении с релиза под именем OpenPR сначала прочитайте [Миграция с OpenPR](/ru/sylvode/getting-started/installation#migrating-from-openpr).

### Следующие шаги

- [Развёртывание в Docker](#docker) -- Подробно о compose-стеке
- [Конфигурация](/ru/sylvode/configuration/) -- Все ключи конфигурации
- [Устранение неполадок](/ru/sylvode/troubleshooting/) -- Типичные проблемы
