---
title: Руководство разработчика плагинов
description: Пошаговое руководство по разработке плагинов PRX с использованием Plugin Development Kit.
---
# Руководство разработчика плагинов

Это руководство проведёт вас через создание плагина PRX с нуля. По завершении у вас будет рабочий плагин инструмента, который можно загрузить в PRX.

## Предварительные требования

- Инструментарий Rust с целевой платформой `wasm32-wasi`
- Установленный PRX CLI
- Базовое знакомство с концепциями WASM

## Настройка проекта

```bash
# Установка целевой платформы WASM
rustup target add wasm32-wasi

# Создание нового проекта плагина
cargo new --lib my-plugin
cd my-plugin
```

Добавьте PRX PDK в ваш `Cargo.toml`:

```toml
[dependencies]
prx-pdk = "0.1"

[lib]
crate-type = ["cdylib"]
```

## Написание плагина инструмента

Минимальный плагин инструмента реализует трейт `Tool`:

```rust
use prx_pdk::prelude::*;

#[prx_tool]
fn hello(name: String) -> Result<String, PluginError> {
    Ok(format!("Hello, {}!", name))
}
```

## Сборка

```bash
cargo build --target wasm32-wasi --release
```

Скомпилированный плагин будет находиться в `target/wasm32-wasi/release/my_plugin.wasm`.

## Локальное тестирование

```bash
prx plugin install ./target/wasm32-wasi/release/my_plugin.wasm
prx plugin test my-plugin
```

## Публикация

Плагины можно распространять как `.wasm`-файлы или публиковать в реестре плагинов (скоро).

## Связанные страницы

- [Обзор системы плагинов](/ru/prx/plugins/)
- [Справочник PDK](#pdk)
- [Хост-функции](#host-functions)
- [Примеры](#examples)

---

## Plugin Development Kit (PDK) {#pdk}

PRX PDK -- это крейт Rust, предоставляющий типы, трейты и макросы, необходимые для создания плагинов PRX. Он обрабатывает сериализацию, привязки хост-функций и жизненный цикл плагина.

### Установка

Добавьте в ваш `Cargo.toml`:

```toml
[dependencies]
prx-pdk = "0.1"
```

### Основные трейты

#### Tool

Трейт `Tool` используется для регистрации новых инструментов, которые может вызывать агент:

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "weather",
    description = "Get current weather for a location"
)]
fn weather(location: String) -> Result<String, PluginError> {
    let resp = http_get(&format!("https://api.weather.com/{}", location))?;
    Ok(resp.body)
}
```

#### Channel

Трейт `Channel` добавляет новые каналы сообщений:

```rust
use prx_pdk::prelude::*;

#[prx_channel(name = "my-chat")]
struct MyChatChannel;

impl Channel for MyChatChannel {
    fn send(&self, message: &str) -> Result<(), PluginError> { /* ... */ }
    fn receive(&self) -> Result<Option<String>, PluginError> { /* ... */ }
}
```

#### Filter

Трейт `Filter` обрабатывает сообщения до или после LLM:

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "pre")]
fn content_filter(message: &str) -> Result<FilterAction, PluginError> {
    // Возвращает FilterAction::Pass или FilterAction::Block
}
```

### Типы

PDK экспортирует общие типы: `PluginError`, `FilterAction`, `ToolResult`, `ChannelMessage` и `PluginConfig`.

### Связанные страницы

- [Руководство разработчика](/ru/prx/plugins/developer-guide)
- [Хост-функции](#host-functions)
- [Примеры](#examples)

---

## Хост-функции {#host-functions}

Хост-функции -- это API-поверхность, предоставляемая PRX WASM-плагинам. Они обеспечивают контролируемый доступ к возможностям хоста: HTTP-запросам, файловым операциям и состоянию агента.

### Доступные хост-функции

#### HTTP

| Функция | Описание | Разрешение |
|---------|----------|-----------|
| `http_request(method, url, headers, body)` | Выполнение HTTP-запроса | `net.http` |
| `http_get(url)` | Сокращение для GET-запроса | `net.http` |
| `http_post(url, body)` | Сокращение для POST-запроса | `net.http` |

#### Файловая система

| Функция | Описание | Разрешение |
|---------|----------|-----------|
| `fs_read(path)` | Чтение файла | `fs.read` |
| `fs_write(path, data)` | Запись файла | `fs.write` |
| `fs_list(path)` | Список содержимого каталога | `fs.read` |

#### Состояние агента

| Функция | Описание | Разрешение |
|---------|----------|-----------|
| `memory_get(key)` | Чтение из памяти агента | `agent.memory.read` |
| `memory_set(key, value)` | Запись в память агента | `agent.memory.write` |
| `config_get(key)` | Чтение конфигурации плагина | `agent.config` |

#### Журналирование

| Функция | Описание | Разрешение |
|---------|----------|-----------|
| `log_info(msg)` | Журналирование на уровне info | Всегда разрешено |
| `log_warn(msg)` | Журналирование на уровне warn | Всегда разрешено |
| `log_error(msg)` | Журналирование на уровне error | Всегда разрешено |

### Манифест разрешений

Каждый плагин объявляет требуемые разрешения в своём манифесте:

```toml
[permissions]
net.http = ["api.example.com"]
fs.read = ["/data/*"]
agent.memory.read = true
```

### Связанные страницы

- [Архитектура плагинов](/ru/prx/plugins/#architecture)
- [Справочник PDK](#pdk)
- [Песочница безопасности](/ru/prx/security/#sandbox)

---

## Примеры плагинов {#examples}

На этой странице представлены примеры плагинов для быстрого начала разработки плагинов PRX.

### Пример 1: Простой плагин инструмента

Плагин инструмента, преобразующий текст в верхний регистр:

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "uppercase",
    description = "Convert text to uppercase"
)]
fn uppercase(text: String) -> Result<String, PluginError> {
    Ok(text.to_uppercase())
}
```

### Пример 2: Инструмент HTTP API

Плагин инструмента, получающий данные из внешнего API:

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "github_stars",
    description = "Get star count for a GitHub repository"
)]
fn github_stars(repo: String) -> Result<String, PluginError> {
    let url = format!("https://api.github.com/repos/{}", repo);
    let resp = http_get(&url)?;
    // Парсинг и возврат количества звёзд
    Ok(resp.body)
}
```

### Пример 3: Фильтр контента

Плагин фильтра, маскирующий конфиденциальную информацию:

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "post")]
fn redact_emails(message: &str) -> Result<FilterAction, PluginError> {
    let redacted = message.replace(
        |c: char| c == '@',
        "[REDACTED]"
    );
    Ok(FilterAction::Replace(redacted))
}
```

### Пример 4: Плагин с конфигурацией

Плагин, читающий из своей конфигурации:

```rust
use prx_pdk::prelude::*;

#[prx_tool(name = "greet")]
fn greet(name: String) -> Result<String, PluginError> {
    let greeting = config_get("greeting").unwrap_or("Hello".to_string());
    Ok(format!("{}, {}!", greeting, name))
}
```

Конфигурация в `config.toml`:

```toml
[[plugins.registry]]
name = "greet"
path = "greet.wasm"
enabled = true

[plugins.registry.config]
greeting = "Welcome"
```

### Связанные страницы

- [Руководство разработчика](/ru/prx/plugins/developer-guide)
- [Справочник PDK](#pdk)
- [Хост-функции](#host-functions)
