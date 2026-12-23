---
title: Установка
description: "Установка Memory из исходного кода с помощью Cargo или сборка бинарного файла демона для stdio и HTTP транспортов."
---
# Установка

Memory распространяется как Rust-воркспейс. Основной артефакт — бинарный файл демона `prx-memoryd` из крейта `prx-memory-mcp`.

::: tip Рекомендуется
Сборка из исходного кода даёт доступ к последним функциям и позволяет включить опциональные бэкенды, такие как LanceDB.
:::

## Предварительные требования

| Требование | Минимум | Примечания |
|-----------|---------|------------|
| Rust | стабильный toolchain | Установить через [rustup](https://rustup.rs/) |
| Операционная система | Linux, macOS, Windows (WSL2) | Любая платформа, поддерживаемая Rust |
| Git | 2.30+ | Для клонирования репозитория |
| Дисковое пространство | 100 МБ | Бинарный файл + зависимости |
| ОЗУ | 256 МБ | Больше рекомендуется для крупных баз памяти |

## Метод 1: Сборка из исходного кода (рекомендуется)

Клонируйте репозиторий и соберите в режиме release:

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build --release -p prx-memory-mcp --bin prx-memoryd
```

Бинарный файл находится по адресу `target/release/prx-memoryd`. Скопируйте его в PATH:

```bash
sudo cp target/release/prx-memoryd /usr/local/bin/prx-memoryd
```

### Опции сборки

| Флаг функции | По умолчанию | Описание |
|-------------|------------|----------|
| `lancedb-backend` | отключён | Бэкенд векторного хранения LanceDB |

Для сборки с поддержкой LanceDB:

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

::: warning Зависимости сборки
На Debian/Ubuntu вам могут понадобиться:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
На macOS требуются Xcode Command Line Tools:
```bash
xcode-select --install
```
:::

## Метод 2: Cargo Install

Если у вас установлен Rust, вы можете установить напрямую:

```bash
cargo install --git https://github.com/sylvode/memory.git prx-memory-mcp --bin prx-memoryd
```

Это компилирует из исходного кода и помещает бинарный файл `prx-memoryd` в `~/.cargo/bin/`.

## Метод 3: Использование как библиотеки

Для использования крейтов Memory как зависимостей в вашем собственном Rust-проекте добавьте их в `Cargo.toml`:

```toml
[dependencies]
prx-memory-core = "0.1"
prx-memory-embed = "0.1"
prx-memory-rerank = "0.1"
prx-memory-storage = "0.1"
```

## Проверка установки

После сборки убедитесь, что бинарный файл запускается:

```bash
prx-memoryd --help
```

Тестирование базовой stdio-сессии:

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

Тестирование HTTP-сессии:

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

Проверьте эндпоинт работоспособности:

```bash
curl -sS http://127.0.0.1:8787/health
```

## Настройка для разработки

Для разработки и тестирования используйте стандартный рабочий процесс Rust:

```bash
# Форматирование
cargo fmt --all

# Линтинг
cargo clippy --all-targets --all-features -- -D warnings

# Тестирование
cargo test --all-targets --all-features

# Проверка (быстрая обратная связь)
cargo check --all-targets --all-features
```

## Удаление

```bash
# Удалить бинарный файл
sudo rm /usr/local/bin/prx-memoryd
# Или если установлен через Cargo
cargo uninstall prx-memory-mcp

# Удалить файлы данных
rm -rf ./data/memory-db.json
```

## Следующие шаги

- [Быстрый старт](#quickstart) — запустите Memory за 5 минут
- [Конфигурация](/ru/memory/configuration/) — все переменные окружения и профили
- [Интеграция MCP](/ru/memory/mcp/) — подключение к MCP-клиенту

---

## Быстрый старт {#quickstart}

Это руководство проведёт вас через сборку Memory, запуск демона и выполнение первых операций сохранения и извлечения.

### 1. Соберите демон

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build -p prx-memory-mcp --bin prx-memoryd
```

### 2. Запустите сервер

#### Вариант A: Транспорт stdio

Для прямой интеграции с MCP-клиентом:

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

#### Вариант B: HTTP-транспорт

Для сетевого доступа с проверками работоспособности и метриками:

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

Убедитесь, что сервер запущен:

```bash
curl -sS http://127.0.0.1:8787/health
```

### 3. Настройте MCP-клиент

Добавьте Memory в конфигурацию вашего MCP-клиента. Например, в Claude Code или Codex:

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/memory/target/release/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/memory/data/memory-db.json"
      }
    }
  }
}
```

::: tip
Замените `/path/to/memory` на фактический путь, где вы клонировали репозиторий.
:::

### 4. Сохраните воспоминание

Отправьте вызов инструмента `memory_store` через ваш MCP-клиент или напрямую через JSON-RPC:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_store",
    "arguments": {
      "text": "Always use parameterized queries for SQL to prevent injection attacks",
      "scope": "global",
      "tags": ["security", "sql", "best-practice"]
    }
  }
}
```

### 5. Извлеките воспоминания

Извлеките релевантные воспоминания с помощью `memory_recall`:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "memory_recall",
    "arguments": {
      "query": "SQL security best practices",
      "scope": "global",
      "limit": 5
    }
  }
}
```

Система возвращает воспоминания, ранжированные по релевантности с использованием комбинации лексического сопоставления, оценки важности и актуальности.

### 6. Включите семантический поиск (опционально)

Для векторного семантического извлечения настройте провайдера эмбеддингов:

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_jina_api_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

При включённых эмбеддингах запросы извлечения используют векторное сходство в дополнение к лексическому сопоставлению, значительно улучшая качество извлечения для запросов на естественном языке.

### 7. Включите реранкинг (опционально)

Добавьте реранкер для дальнейшего улучшения точности извлечения:

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_embed_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_RERANK_PROVIDER=cohere \
PRX_RERANK_API_KEY=your_cohere_key \
PRX_RERANK_MODEL=rerank-v3.5 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

### Доступные MCP-инструменты

| Инструмент | Описание |
|----------|----------|
| `memory_store` | Сохранить новую запись памяти |
| `memory_recall` | Извлечь воспоминания по запросу |
| `memory_update` | Обновить существующую запись памяти |
| `memory_forget` | Удалить запись памяти |
| `memory_export` | Экспортировать все воспоминания |
| `memory_import` | Импортировать воспоминания из экспорта |
| `memory_migrate` | Мигрировать формат хранения |
| `memory_reembed` | Перегенерировать эмбеддинги с новой моделью |
| `memory_compact` | Уплотнить и оптимизировать хранение |
| `memory_evolve` | Эволюционировать память с holdout-валидацией |
| `memory_skill_manifest` | Обнаружить доступные навыки |

### Следующие шаги

- [Движок эмбеддингов](/ru/memory/embedding/) — изучите провайдеры эмбеддингов и пакетную обработку
- [Реранкинг](/ru/memory/embedding/#reranking) — настройте второй этап реранкинга
- [Бэкенды хранения](/ru/memory/storage/) — выберите между JSON и SQLite хранением
- [Справочник конфигурации](/ru/memory/configuration/) — все переменные окружения
