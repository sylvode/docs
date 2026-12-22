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
| Набор инструментов Rust | Установка через compose и сборка из исходного кода | `scripts/start.sh` запускает `cargo build --workspace --release` на хосте, а `Dockerfile.prebuilt` копирует эти бинарные файлы в образы. `rust-toolchain.toml` закрепляет Rust 1.97.1 |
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
| `webhook` | `9090`, только с профилем `connectors` | Необязательный приёмник [Sylvode Webhook](/ru/sylvode-webhook/) |

Порты публикуются на `127.0.0.1`, если `SYLVODE_BIND_HOST` не указывает иное; переменные compose описаны в разделе [Конфигурация](../configuration/#docker-compose-variables).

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
В веб-интерфейсе нет страницы регистрации. Первая учётная запись создаётся через `POST /api/v1/auth/register`, пока в базе данных нет пользователей, и становится системным администратором. Сделайте это до того, как API станет доступен другим; см. [Быстрый старт](./quickstart).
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

Задайте как минимум `database.url` и `auth.jwt_secret` для API и worker, а также раздел `[mcp]` для MCP-сервера. Процессы, запущенные на хосте, обращаются к PostgreSQL через опубликованный порт, поэтому в `database.url` должен быть указан `localhost`, а не имя хоста compose `postgres`. См. [Справочник конфигурации](../configuration/).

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

- [Быстрый старт](./quickstart) -- Создание первого администратора, рабочего пространства и проекта
- [Развёртывание в Docker](../deployment/docker) -- Подробно о compose-стеке
- [Продакшен-развёртывание](../deployment/production) -- Обратный прокси, секреты и резервные копии
