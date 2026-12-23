---
title: Интеграция MCP
description: Интеграция протокола MCP в Memory, поддерживаемые инструменты, ресурсы, шаблоны и режимы транспорта.
---
# Интеграция MCP

Memory создан как нативный MCP-сервер (Model Context Protocol). Он предоставляет операции с памятью как MCP-инструменты, навыки управления как MCP-ресурсы и шаблоны payload для стандартизированных взаимодействий с памятью.

## Режимы транспорта

### stdio

Транспорт stdio осуществляет обмен данными через стандартный ввод/вывод, что делает его идеальным для прямой интеграции с MCP-клиентами, такими как Claude Code, Codex и OpenClaw.

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

### HTTP

HTTP-транспорт предоставляет сетево доступный сервер с дополнительными операционными эндпоинтами.

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

Эндпоинты, доступные только через HTTP:

| Эндпоинт | Описание |
|---------|----------|
| `GET /health` | Проверка работоспособности |
| `GET /metrics` | Метрики Prometheus |
| `GET /metrics/summary` | Сводка метрик в формате JSON |
| `POST /mcp/session/renew` | Обновление потоковой сессии |

## Конфигурация MCP-клиента

Добавьте Memory в конфигурационный файл вашего MCP-клиента:

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/data/memory-db.json"
      }
    }
  }
}
```

::: tip
Используйте абсолютные пути как для `command`, так и для `PRX_MEMORY_DB`, чтобы избежать проблем с разрешением путей.
:::

## MCP-инструменты

Memory предоставляет следующие инструменты через интерфейс MCP `tools/call`:

### Основные операции с памятью

| Инструмент | Описание |
|-----------|----------|
| `memory_store` | Сохранить новую запись памяти с текстом, областью видимости, тегами и метаданными |
| `memory_recall` | Извлечь воспоминания по запросу с использованием лексического, векторного и переранжированного поиска |
| `memory_update` | Обновить существующую запись памяти |
| `memory_forget` | Удалить запись памяти по ID |

### Массовые операции

| Инструмент | Описание |
|-----------|----------|
| `memory_export` | Экспортировать все воспоминания в портабельный формат JSON |
| `memory_import` | Импортировать воспоминания из экспорта |
| `memory_migrate` | Мигрировать между бэкендами хранения |
| `memory_reembed` | Перегенерировать эмбеддинги всех воспоминаний с текущей моделью |
| `memory_compact` | Уплотнить и оптимизировать хранение |

### Эволюция

| Инструмент | Описание |
|-----------|----------|
| `memory_evolve` | Эволюционировать память с использованием train/holdout-приёмки и ограничительных шлюзов |

### Обнаружение навыков

| Инструмент | Описание |
|-----------|----------|
| `memory_skill_manifest` | Вернуть манифест навыков для навыков управления |

## MCP-ресурсы

Memory предоставляет пакеты навыков управления как MCP-ресурсы:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/list", "params": {}}
```

Чтение конкретного ресурса:

```json
{"jsonrpc": "2.0", "id": 2, "method": "resources/read", "params": {"uri": "prx://skills/governance"}}
```

## Шаблоны ресурсов

Шаблоны payload помогают клиентам конструировать стандартизированные операции с памятью:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/templates/list", "params": {}}
```

Использование шаблона для генерации payload сохранения:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "resources/read",
  "params": {
    "uri": "prx://templates/memory-store?text=Pitfall:+always+handle+errors&scope=global"
  }
}
```

## Потоковые сессии

HTTP-транспорт поддерживает Server-Sent Events (SSE) для потоковых ответов. Сессии имеют настраиваемое TTL:

```bash
PRX_MEMORY_STREAM_SESSION_TTL_MS=300000  # 5 минут
```

Обновление сессии до истечения срока:

```bash
curl -X POST "http://127.0.0.1:8787/mcp/session/renew?session=SESSION_ID"
```

## Профили стандартизации

Memory поддерживает два профиля стандартизации, контролирующих способ тегирования и проверки записей памяти:

| Профиль | Описание |
|---------|----------|
| `zero-config` | Минимальные ограничения, принимает любые теги и области видимости (по умолчанию) |
| `governed` | Строгая нормализация тегов, границы соотношений и ограничения качества |

```bash
PRX_MEMORY_STANDARD_PROFILE=governed
PRX_MEMORY_DEFAULT_PROJECT_TAG=my-project
PRX_MEMORY_DEFAULT_TOOL_TAG=mcp
PRX_MEMORY_DEFAULT_DOMAIN_TAG=backend
```

## Следующие шаги

- [Быстрый старт](/ru/memory/getting-started/installation#quickstart) — первые операции сохранения и извлечения
- [Справочник конфигурации](/ru/memory/configuration/) — все переменные окружения
- [Устранение неполадок](/ru/memory/troubleshooting/) — распространённые проблемы MCP

---

## Справочник Rust API {#api}

Memory организован как Rust-воркспейс с семью крейтами. Каждый крейт предоставляет сфокусированный API, который можно использовать независимо или комбинировать.

### Обзор крейтов

#### prx-memory-core

Основные доменные примитивы для оценки, эволюции и представления записей памяти.

```toml
[dependencies]
prx-memory-core = "0.1"
```

Ключевые типы:
- Структуры записей памяти с текстом, областью видимости, тегами, важностью и метаданными.
- Примитивы оценки для ранжирования релевантности.
- Типы эволюции для train/holdout-приёмочного тестирования.

#### prx-memory-embed

Абстракция провайдера эмбеддингов и адаптеры.

```toml
[dependencies]
prx-memory-embed = "0.1"
```

Предоставляет async-трейт, который реализуют все провайдеры эмбеддингов:

```rust
// Концептуальный API (упрощённо)
#[async_trait]
pub trait EmbedProvider: Send + Sync {
    async fn embed(&self, texts: &[&str]) -> Result<Vec<Vec<f32>>, EmbedError>;
}
```

Встроенные реализации:
- `OpenAiCompatibleProvider` — любой OpenAI-совместимый API эмбеддингов
- `JinaProvider` — эмбеддинги Jina AI
- `GeminiProvider` — эмбеддинги Google Gemini

#### prx-memory-rerank

Абстракция провайдера реранкинга и адаптеры.

```toml
[dependencies]
prx-memory-rerank = "0.1"
```

Предоставляет async-трейт для реранкинга:

```rust
// Концептуальный API (упрощённо)
#[async_trait]
pub trait RerankProvider: Send + Sync {
    async fn rerank(
        &self,
        query: &str,
        documents: &[&str],
    ) -> Result<Vec<RerankResult>, RerankError>;
}
```

Встроенные реализации:
- `JinaReranker`
- `CohereReranker`
- `PineconeReranker`

#### prx-memory-ai

Унифицированная абстракция провайдера, объединяющая эмбеддинги и реранкинг.

```toml
[dependencies]
prx-memory-ai = "0.1"
```

Этот крейт предоставляет единую точку входа для настройки как провайдеров эмбеддингов, так и реранкинга из переменных окружения.

#### prx-memory-skill

Встроенные payload навыков управления для распространения через MCP-ресурсы.

```toml
[dependencies]
prx-memory-skill = "0.1"
```

Предоставляет статические определения навыков и шаблоны payload, обнаруживаемые через ресурсный протокол MCP.

#### prx-memory-storage

Локальный постоянный движок хранения.

```toml
[dependencies]
prx-memory-storage = "0.1"

# С поддержкой LanceDB
[dependencies]
prx-memory-storage = { version = "0.1", features = ["lancedb-backend"] }
```

Предоставляет реализации трейта хранения для:
- JSON файлового хранения
- SQLite с векторными столбцами
- LanceDB (опционально, за флагом функции)

#### prx-memory-mcp

Поверхность MCP-сервера, объединяющая все остальные крейты в запускаемый демон.

```toml
[dependencies]
prx-memory-mcp = "0.1"
```

Этот крейт обычно не используется как зависимость библиотеки — он предоставляет бинарный файл `prx-memoryd`.

### Обработка ошибок

Все крейты используют `thiserror` для типизированных перечислений ошибок. Ошибки распространяются с помощью оператора `?` и никогда не преобразуются в паники в продакшен-коде.

```rust
// Пример паттерна ошибок
use thiserror::Error;

#[derive(Error, Debug)]
pub enum EmbedError {
    #[error("API request failed: {0}")]
    Request(#[from] reqwest::Error),
    #[error("API key not configured")]
    MissingApiKey,
    #[error("Unexpected response: {0}")]
    Response(String),
}
```

### Конкурентность

- Синхронные мьютексы используют `parking_lot::Mutex` (без отравления).
- Асинхронные мьютексы используют `tokio::sync::Mutex`.
- `std::sync::Mutex` запрещён в продакшен-коде.
- Разделяемые неизменяемые данные используют `Arc<str>` или `Arc<T>`.

### Зависимости

Все сетевые запросы используют `reqwest` с `rustls-tls` (без зависимости от OpenSSL). Сериализация использует `serde` и `serde_json`.

### Следующие шаги

- [Модели эмбеддингов](/ru/memory/embedding/#embedding-models) — конфигурация для конкретного провайдера
- [Бэкенды хранения](/ru/memory/storage/) — реализации трейта хранения
- [Справочник конфигурации](/ru/memory/configuration/) — справочник по переменным окружения
