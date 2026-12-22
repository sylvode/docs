---
title: Установка
description: Установка Email из исходного кода, добавление как Cargo-зависимости или сборка WASM-плагина для интеграции в PRX-среду.
---
# Установка

Email можно использовать как Rust-библиотечную зависимость, собрать из исходного кода для автономного использования или скомпилировать как WASM-плагин для PRX-среды.

::: tip Рекомендуется
Для большинства пользователей добавление Email как **Cargo-зависимости** — это самый быстрый способ интеграции возможностей электронной почты в Rust-проект.
:::

## Предварительные требования

| Требование | Минимум | Примечания |
|-----------|---------|------------|
| Rust | 1.85.0 (редакция 2024) | Требуется для всех методов установки |
| Git | 2.30+ | Для клонирования репозитория |
| SQLite | bundled | Включено через bundled-функцию `rusqlite`; системный SQLite не нужен |
| Цель `wasm32-wasip1` | latest | Нужна только для компиляции WASM-плагина |

## Метод 1: Cargo-зависимость (рекомендуется)

Добавьте Email в `Cargo.toml` вашего проекта:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

Это подтянет библиотеку и все зависимости, включая `rusqlite` (bundled SQLite), `imap`, `lettre` и `mail-parser`.

::: warning Зависимости сборки
Bundled-функция `rusqlite` компилирует SQLite из C-исходников. На Debian/Ubuntu вам могут понадобиться:
```bash
sudo apt install -y build-essential pkg-config
```
На macOS требуются Xcode Command Line Tools:
```bash
xcode-select --install
```
:::

## Метод 2: Сборка из исходного кода

Клонируйте репозиторий и соберите в режиме release:

```bash
git clone https://github.com/sylvode/email.git
cd email
cargo build --release
```

Запустите набор тестов для проверки работоспособности:

```bash
cargo test
```

Запустите clippy для проверки линтером:

```bash
cargo clippy -- -D warnings
```

## Метод 3: WASM-плагин

WASM-плагин позволяет Email работать внутри PRX-среды как изолированный WebAssembly-модуль. Плагин использует WIT (WebAssembly Interface Types) для определения host-call интерфейсов.

### Сборка WASM-плагина

```bash
cd prx_email

# Добавить WASM-цель
rustup target add wasm32-wasip1

# Собрать плагин
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

Скомпилированный плагин находится по адресу `wasm-plugin/target/wasm32-wasip1/release/prx_email_plugin.wasm`.

Альтернативно используйте скрипт сборки:

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### Конфигурация плагина

WASM-плагин включает манифест `plugin.toml` в директории `wasm-plugin/`, определяющий метаданные и возможности плагина.

### Переключатель безопасности сети

По умолчанию WASM-плагин работает с **отключёнными реальными сетевыми операциями**. Для включения реальных IMAP/SMTP-подключений из WASM-контекста:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

При отключённой сети, зависящие от неё операции (`email.sync`, `email.send`, `email.reply`) возвращают управляемую ошибку с подсказкой от защиты. Это мера безопасности для предотвращения непреднамеренного сетевого доступа из изолированных плагинов.

## Зависимости

Email использует следующие ключевые зависимости:

| Крейт | Версия | Назначение |
|-------|--------|------------|
| `rusqlite` | 0.31 | SQLite-база данных с bundled C-компиляцией |
| `imap` | 2.4 | IMAP-клиент для синхронизации входящих |
| `lettre` | 0.11 | SMTP-клиент для отправки писем |
| `mail-parser` | 0.10 | Разбор MIME-сообщений |
| `rustls` | 0.23 | TLS для IMAP-подключений |
| `rustls-connector` | 0.20 | Обёртка TLS-потока |
| `serde` / `serde_json` | 1.0 | Сериализация моделей и API-ответов |
| `sha2` | 0.10 | SHA-256 для резервных идентификаторов сообщений |
| `base64` | 0.22 | Кодирование Base64 для вложений |
| `thiserror` | 1.0 | Вывод типов ошибок |

Все TLS-подключения используют `rustls` (чистый Rust) — без зависимости от OpenSSL.

## Проверка установки

После сборки убедитесь, что библиотека компилируется и тесты проходят:

```bash
cargo check
cargo test
```

Ожидаемый вывод:

```
running 7 tests
test plugin::email_plugin::tests::parse_mime_extracts_text_html_and_attachments ... ok
test plugin::email_plugin::tests::references_chain_appends_parent_message_id ... ok
test plugin::email_plugin::tests::reply_sets_in_reply_to_header_on_outbox ... ok
test plugin::email_plugin::tests::parse_mime_fallback_message_id_is_stable_and_unique ... ok
test plugin::email_plugin::tests::list_search_reject_out_of_range_limit ... ok
test plugin::email_plugin::tests::run_sync_runner_respects_max_concurrency_cap ... ok
test plugin::email_plugin::tests::reload_auth_from_env_updates_tokens ... ok

test result: ok. 7 passed; 0 failed; 0 ignored
```

## Следующие шаги

- [Быстрый старт](#quickstart) — настройка первого почтового аккаунта и отправка сообщения
- [Управление аккаунтами](/ru/email/accounts/) — настройка IMAP, SMTP и OAuth
- [WASM-плагины](/ru/email/storage/#plugins) — изучение WASM-плагинного интерфейса

---

## Быстрый старт {#quickstart}

Это руководство проведёт вас от нуля до рабочей конфигурации электронной почты менее чем за 5 минут. По завершении у вас будет Email, настроенный с аккаунтом, синхронизированными входящими и отправленным тестовым письмом.

::: tip Предварительные требования
Вам нужен установленный Rust 1.85+. Зависимости сборки см. в [Руководстве по установке](/ru/email/getting-started/installation).
:::

### Шаг 1: Добавьте Email в проект

Создайте новый Rust-проект или добавьте в существующий:

```bash
cargo new my-email-app
cd my-email-app
```

Добавьте зависимость в `Cargo.toml`:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

### Шаг 2: Инициализируйте базу данных

Email использует SQLite для всей персистентности. Откройте хранилище и выполните миграции:

```rust
use prx_email::db::{EmailStore, EmailRepository, NewAccount};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Открыть (или создать) файл SQLite-базы данных
    let store = EmailStore::open("./email.db")?;

    // Выполнить миграции для создания всех таблиц
    store.migrate()?;

    // Создать репозиторий для операций с базой данных
    let repo = EmailRepository::new(&store);

    println!("Database initialized successfully.");
    Ok(())
}
```

База данных создаётся с режимом WAL, включёнными внешними ключами и 5-секундным busy timeout по умолчанию.

### Шаг 3: Создайте почтовый аккаунт

```rust
let now = std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)?
    .as_secs() as i64;

let account_id = repo.create_account(&NewAccount {
    email: "you@example.com".to_string(),
    display_name: Some("Your Name".to_string()),
    now_ts: now,
})?;

println!("Created account ID: {}", account_id);
```

### Шаг 4: Настройте транспорт и создайте плагин

```rust
use prx_email::plugin::{
    EmailPlugin, EmailTransportConfig, ImapConfig, SmtpConfig,
    AuthConfig, AttachmentPolicy,
};

let config = EmailTransportConfig {
    imap: ImapConfig {
        host: "imap.example.com".to_string(),
        port: 993,
        user: "you@example.com".to_string(),
        auth: AuthConfig {
            password: Some("your-app-password".to_string()),
            oauth_token: None,
        },
    },
    smtp: SmtpConfig {
        host: "smtp.example.com".to_string(),
        port: 465,
        user: "you@example.com".to_string(),
        auth: AuthConfig {
            password: Some("your-app-password".to_string()),
            oauth_token: None,
        },
    },
    attachment_store: None,
    attachment_policy: AttachmentPolicy::default(),
};

let plugin = EmailPlugin::new_with_config(repo, config);
```

### Шаг 5: Синхронизируйте входящие

```rust
use prx_email::plugin::SyncRequest;

let result = plugin.sync(SyncRequest {
    account_id,
    folder: Some("INBOX".to_string()),
    cursor: None,
    now_ts: now,
    max_messages: 50,
});

match result {
    Ok(()) => println!("Inbox synced successfully."),
    Err(e) => eprintln!("Sync failed: {:?}", e),
}
```

### Шаг 6: Просмотрите список сообщений

```rust
use prx_email::plugin::ListMessagesRequest;

let messages = plugin.list(ListMessagesRequest {
    account_id,
    limit: 10,
})?;

for msg in &messages {
    println!(
        "[{}] {} - {}",
        msg.message_id,
        msg.sender.as_deref().unwrap_or("unknown"),
        msg.subject.as_deref().unwrap_or("(no subject)"),
    );
}
```

### Шаг 7: Отправьте письмо

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id,
    to: "recipient@example.com".to_string(),
    subject: "Hello from Email".to_string(),
    body_text: "This is a test email sent via Email.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});

if response.ok {
    let result = response.data.as_ref().unwrap();
    println!("Sent! Outbox ID: {}, Status: {}", result.outbox_id, result.status);
} else {
    let error = response.error.as_ref().unwrap();
    eprintln!("Send failed: {:?} - {}", error.code, error.message);
}
```

### Шаг 8: Проверьте метрики

```rust
let metrics = plugin.metrics_snapshot();
println!("Sync attempts: {}", metrics.sync_attempts);
println!("Sync success:  {}", metrics.sync_success);
println!("Sync failures: {}", metrics.sync_failures);
println!("Send failures: {}", metrics.send_failures);
println!("Retry count:   {}", metrics.retry_count);
```

### Результат

После выполнения этих шагов ваше приложение имеет:

| Компонент | Статус |
|-----------|--------|
| SQLite-база данных | Инициализирована с полной схемой |
| Почтовый аккаунт | Создан и настроен |
| IMAP-синхронизация | Подключена и получает сообщения |
| SMTP-outbox | Готов с атомарным конвейером отправки |
| Метрики | Отслеживание операций синхронизации и отправки |

### Настройки распространённых провайдеров

| Провайдер | IMAP-хост | IMAP-порт | SMTP-хост | SMTP-порт | Аутентификация |
|-----------|-----------|-----------|-----------|-----------|---------------|
| Gmail | `imap.gmail.com` | 993 | `smtp.gmail.com` | 465 | Пароль приложения или OAuth |
| Outlook | `outlook.office365.com` | 993 | `smtp.office365.com` | 587 | OAuth (рекомендуется) |
| Yahoo | `imap.mail.yahoo.com` | 993 | `smtp.mail.yahoo.com` | 465 | Пароль приложения |
| Fastmail | `imap.fastmail.com` | 993 | `smtp.fastmail.com` | 465 | Пароль приложения |

::: warning Gmail
Gmail требует **Пароль приложения** (при включённой 2FA) или **OAuth 2.0**. Обычные пароли не работают с IMAP/SMTP. Инструкции по настройке см. в [Руководстве по OAuth](/ru/email/accounts/#oauth).
:::

### Следующие шаги

- [Конфигурация IMAP](/ru/email/accounts/#imap) — расширенные настройки IMAP и синхронизация нескольких папок
- [Конфигурация SMTP](/ru/email/accounts/#smtp) — outbox-конвейер, логика повторных попыток и обработка вложений
- [OAuth-аутентификация](/ru/email/accounts/#oauth) — настройка OAuth для Gmail и Outlook
- [SQLite-хранение](/ru/email/storage/) — настройка базы данных и планирование ёмкости
