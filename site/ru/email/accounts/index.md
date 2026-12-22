---
title: Управление аккаунтами
description: Создание, настройка и управление почтовыми аккаунтами в Email. Поддерживает многоаккаунтные конфигурации с независимыми настройками IMAP/SMTP.
---
# Управление аккаунтами

Email поддерживает несколько почтовых аккаунтов, каждый со своей конфигурацией IMAP и SMTP, учётными данными аутентификации и флагами функций. Аккаунты хранятся в SQLite-базе данных и идентифицируются уникальным `account_id`.

## Создание аккаунта

Используйте `EmailRepository` для создания нового аккаунта:

```rust
use prx_email::db::{EmailRepository, NewAccount};

let account_id = repo.create_account(&NewAccount {
    email: "alice@example.com".to_string(),
    display_name: Some("Alice".to_string()),
    now_ts: current_timestamp(),
})?;
```

### Поля аккаунта

| Поле | Тип | Описание |
|------|-----|----------|
| `id` | `i64` | Автогенерируемый первичный ключ |
| `email` | `String` | Адрес электронной почты (используется как пользователь IMAP/SMTP) |
| `display_name` | `Option<String>` | Отображаемое имя аккаунта |
| `created_at` | `i64` | Unix-timestamp создания |
| `updated_at` | `i64` | Unix-timestamp последнего обновления |

## Получение аккаунта

```rust
let account = repo.get_account(account_id)?;
if let Some(acct) = account {
    println!("Email: {}", acct.email);
    println!("Name: {}", acct.display_name.unwrap_or_default());
}
```

## Настройка нескольких аккаунтов

Каждый аккаунт работает независимо со своими:

- **IMAP-подключением** — отдельный сервер, порт и учётные данные
- **SMTP-подключением** — отдельный сервер, порт и учётные данные
- **Папками** — синхронизированный список папок на аккаунт
- **Состоянием синхронизации** — отслеживание курсора на пару аккаунт/папка
- **Флагами функций** — независимое включение функций
- **Outbox** — отдельная очередь отправки с отслеживанием каждого сообщения

```rust
// Аккаунт 1: Gmail с OAuth
let gmail_id = repo.create_account(&NewAccount {
    email: "alice@gmail.com".to_string(),
    display_name: Some("Alice (Gmail)".to_string()),
    now_ts: now,
})?;

// Аккаунт 2: Рабочая почта с паролем
let work_id = repo.create_account(&NewAccount {
    email: "alice@company.com".to_string(),
    display_name: Some("Alice (Work)".to_string()),
    now_ts: now,
})?;
```

## Флаги функций

Email использует флаги функций для контроля того, какие возможности включены для каждого аккаунта. Это поддерживает поэтапное развёртывание новых функций.

### Доступные флаги функций

| Флаг | Описание |
|------|----------|
| `inbox_read` | Разрешить отображение и чтение сообщений |
| `inbox_search` | Разрешить поиск сообщений |
| `email_send` | Разрешить отправку новых писем |
| `email_reply` | Разрешить ответы на письма |
| `outbox_retry` | Разрешить повтор неудачных outbox-сообщений |

### Управление флагами функций

```rust
// Включить функцию для конкретного аккаунта
plugin.set_account_feature(account_id, "email_send", true, now)?;

// Отключить функцию
plugin.set_account_feature(account_id, "email_send", false, now)?;

// Установить глобальное значение по умолчанию для всех аккаунтов
plugin.set_feature_default("inbox_read", true, now)?;

// Проверить, включена ли функция
let enabled = plugin.is_feature_enabled(account_id, "email_send")?;
```

### Процентное развёртывание

Развёртывание функций для определённого процента аккаунтов:

```rust
// Включить email_send для 50% аккаунтов
let enabled = plugin.apply_percentage_rollout(
    account_id,
    "email_send",
    50,  // процент
    now,
)?;
println!("Feature enabled for this account: {}", enabled);
```

Развёртывание использует `account_id % 100` для детерминированного распределения аккаунтов по бакетам, обеспечивая согласованное поведение при перезапусках.

## Управление папками

Папки создаются автоматически во время IMAP-синхронизации, или вы можете создать их вручную:

```rust
use prx_email::db::NewFolder;

let folder_id = repo.create_folder(&NewFolder {
    account_id,
    name: "INBOX".to_string(),
    path: "INBOX".to_string(),
    now_ts: now,
})?;
```

### Список папок

```rust
let folders = repo.list_folders(account_id)?;
for folder in &folders {
    println!("{}: {} ({})", folder.id, folder.name, folder.path);
}
```

## Следующие шаги

- [Конфигурация IMAP](#imap) — настройка IMAP-серверных подключений
- [Конфигурация SMTP](#smtp) — настройка SMTP-конвейера отправки
- [OAuth-аутентификация](#oauth) — настройка OAuth для Gmail и Outlook

---

## Конфигурация IMAP {#imap}

Email подключается к IMAP-серверам через TLS с помощью библиотеки `rustls`. Поддерживается парольная аутентификация и XOAUTH2 для Gmail и Outlook. Синхронизация входящих основана на UID и является инкрементальной, с персистентностью курсора в SQLite-базе данных.

### Базовая настройка IMAP

```rust
use prx_email::plugin::{ImapConfig, AuthConfig};

let imap = ImapConfig {
    host: "imap.example.com".to_string(),
    port: 993,
    user: "you@example.com".to_string(),
    auth: AuthConfig {
        password: Some("your-app-password".to_string()),
        oauth_token: None,
    },
};
```

#### Поля конфигурации

| Поле | Тип | Обязательно | Описание |
|------|-----|-------------|----------|
| `host` | `String` | Да | Имя хоста IMAP-сервера (не должно быть пустым) |
| `port` | `u16` | Да | Порт IMAP-сервера (обычно 993 для TLS) |
| `user` | `String` | Да | IMAP-пользователь (обычно адрес электронной почты) |
| `auth.password` | `Option<String>` | Одно из | Пароль приложения для IMAP LOGIN |
| `auth.oauth_token` | `Option<String>` | Одно из | OAuth-токен доступа для XOAUTH2 |

::: warning Аутентификация
Должно быть установлено ровно одно из `password` или `oauth_token`. Установка обоих или ни одного приведёт к ошибке валидации.
:::

### Настройки распространённых провайдеров

| Провайдер | Хост | Порт | Метод аутентификации |
|-----------|------|------|---------------------|
| Gmail | `imap.gmail.com` | 993 | Пароль приложения или XOAUTH2 |
| Outlook / Office 365 | `outlook.office365.com` | 993 | XOAUTH2 (рекомендуется) |
| Yahoo | `imap.mail.yahoo.com` | 993 | Пароль приложения |
| Fastmail | `imap.fastmail.com` | 993 | Пароль приложения |
| ProtonMail Bridge | `127.0.0.1` | 1143 | Пароль Bridge |

### Синхронизация входящих

Метод `sync` подключается к IMAP-серверу, выбирает папку, получает новые сообщения по UID и сохраняет их в SQLite:

```rust
use prx_email::plugin::SyncRequest;

plugin.sync(SyncRequest {
    account_id: 1,
    folder: Some("INBOX".to_string()),
    cursor: None,        // Продолжить с последнего сохранённого курсора
    now_ts: now,
    max_messages: 100,   // Получить не более 100 сообщений за синхронизацию
})?;
```

#### Процесс синхронизации

```mermaid
sequenceDiagram
    participant Plugin as EmailPlugin
    participant DB as SQLite
    participant IMAP as IMAP Server

    Plugin->>DB: Load sync cursor for account/folder
    Plugin->>IMAP: TLS Connect + Login/XOAUTH2
    Plugin->>IMAP: SELECT folder
    Plugin->>IMAP: UID SEARCH (from cursor+1)
    IMAP-->>Plugin: UID list
    loop Each UID
        Plugin->>IMAP: UID FETCH (RFC822)
        IMAP-->>Plugin: Raw message
        Plugin->>Plugin: Parse MIME (headers, body, attachments)
        Plugin->>DB: UPSERT message
    end
    Plugin->>DB: Update sync cursor
    Plugin->>IMAP: LOGOUT
```

#### Инкрементальная синхронизация

Email использует UID-курсоры для предотвращения повторной выборки сообщений. После каждой синхронизации:

1. Наибольший увиденный UID сохраняется как курсор
2. Следующая синхронизация начинается с `cursor + 1`
3. Сообщения с существующими парами `(account_id, message_id)` обновляются (UPSERT)

Курсор хранится в таблице `sync_state` с составным ключом `(account_id, folder_id)`.

### Синхронизация нескольких папок

Синхронизация нескольких папок для одного аккаунта:

```rust
for folder in &["INBOX", "Sent", "Drafts", "Archive"] {
    plugin.sync(SyncRequest {
        account_id,
        folder: Some(folder.to_string()),
        cursor: None,
        now_ts: now,
        max_messages: 100,
    })?;
}
```

### Планировщик синхронизации

Для периодической синхронизации используйте встроенный sync runner:

```rust
use prx_email::plugin::{SyncJob, SyncRunnerConfig};

let jobs = vec![
    SyncJob { account_id: 1, folder: "INBOX".into(), max_messages: 100 },
    SyncJob { account_id: 1, folder: "Sent".into(), max_messages: 50 },
    SyncJob { account_id: 2, folder: "INBOX".into(), max_messages: 100 },
];

let config = SyncRunnerConfig {
    max_concurrency: 4,         // Макс. задач на тик планировщика
    base_backoff_seconds: 10,   // Начальный backoff при ошибке
    max_backoff_seconds: 300,   // Максимальный backoff (5 минут)
};

let report = plugin.run_sync_runner(&jobs, now, &config);
println!(
    "Run {}: attempted={}, succeeded={}, failed={}",
    report.run_id, report.attempted, report.succeeded, report.failed
);
```

#### Поведение планировщика

- **Ограничение конкурентности**: не более `max_concurrency` задач на тик
- **Backoff при ошибках**: экспоненциальный backoff по формуле `base * 2^failures`, ограниченный `max_backoff_seconds`
- **Проверка срока**: задачи пропускаются, если их окно backoff ещё не истекло
- **Отслеживание состояния**: для каждого ключа `account::folder` отслеживаются `(next_allowed_at, failure_count)`

### Разбор сообщений

Входящие сообщения разбираются с помощью крейта `mail-parser` со следующим извлечением:

| Поле | Источник | Примечания |
|------|----------|------------|
| `message_id` | Заголовок `Message-ID` | Резерв: SHA-256 сырых байт |
| `subject` | Заголовок `Subject` | |
| `sender` | Первый адрес из заголовка `From` | |
| `recipients` | Все адреса из заголовка `To` | Разделённые запятыми |
| `body_text` | Первая часть `text/plain` | |
| `body_html` | Первая часть `text/html` | Резерв: извлечение сырого раздела |
| `snippet` | Первые 120 символов body_text или body_html | |
| `references_header` | Заголовок `References` | Для группировки в цепочки |
| `attachments` | MIME-части вложений | Метаданные в формате JSON |

### TLS

Все IMAP-подключения используют TLS через `rustls` с сертификатным пакетом `webpki-roots`. Нет возможности отключить TLS или использовать STARTTLS — подключения всегда шифруются с самого начала.

### Следующие шаги

- [Конфигурация SMTP](#smtp) — настройка отправки писем
- [OAuth-аутентификация](#oauth) — настройка XOAUTH2 для Gmail и Outlook
- [SQLite-хранение](/ru/email/storage/) — понимание схемы базы данных

---

## Конфигурация SMTP {#smtp}

Email отправляет электронную почту через SMTP с помощью крейта `lettre` с TLS от `rustls`. Outbox-конвейер использует атомарный workflow «взять-отправить-завершить» для предотвращения дублирования отправки, с экспоненциальным backoff повторных попыток и детерминированными ключами идемпотентности Message-ID.

### Базовая настройка SMTP

```rust
use prx_email::plugin::{SmtpConfig, AuthConfig};

let smtp = SmtpConfig {
    host: "smtp.example.com".to_string(),
    port: 465,
    user: "you@example.com".to_string(),
    auth: AuthConfig {
        password: Some("your-app-password".to_string()),
        oauth_token: None,
    },
};
```

#### Поля конфигурации

| Поле | Тип | Обязательно | Описание |
|------|-----|-------------|----------|
| `host` | `String` | Да | Имя хоста SMTP-сервера (не должно быть пустым) |
| `port` | `u16` | Да | Порт SMTP-сервера (465 для неявного TLS, 587 для STARTTLS) |
| `user` | `String` | Да | SMTP-пользователь (обычно адрес электронной почты) |
| `auth.password` | `Option<String>` | Одно из | Пароль для SMTP AUTH PLAIN/LOGIN |
| `auth.oauth_token` | `Option<String>` | Одно из | OAuth-токен доступа для XOAUTH2 |

### Настройки распространённых провайдеров

| Провайдер | Хост | Порт | Метод аутентификации |
|-----------|------|------|---------------------|
| Gmail | `smtp.gmail.com` | 465 | Пароль приложения или XOAUTH2 |
| Outlook / Office 365 | `smtp.office365.com` | 587 | XOAUTH2 |
| Yahoo | `smtp.mail.yahoo.com` | 465 | Пароль приложения |
| Fastmail | `smtp.fastmail.com` | 465 | Пароль приложения |

### Отправка письма

#### Базовая отправка

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Hello".to_string(),
    body_text: "Message body here.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

#### Ответ на сообщение

```rust
use prx_email::plugin::ReplyEmailRequest;

let response = plugin.reply(ReplyEmailRequest {
    account_id: 1,
    in_reply_to_message_id: "<original-msg-id@example.com>".to_string(),
    body_text: "Thanks for your message!".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

Ответы автоматически:
- Устанавливают заголовок `In-Reply-To`
- Строят цепочку `References` из родительского сообщения
- Определяют получателя из отправителя родительского сообщения
- Добавляют префикс `Re:` к теме

### Outbox-конвейер

Outbox-конвейер обеспечивает надёжную доставку писем через атомарный state machine:

```mermaid
stateDiagram-v2
    [*] --> pending: send() / reply()
    pending --> sending: взять (атомарно)
    sending --> sent: завершить (успех)
    sending --> failed: завершить (ошибка)
    failed --> sending: повторить (взять)
    failed --> sending: retry_outbox()
    pending --> sending: retry_outbox()
```

#### Правила state machine

| Переход | Условие | Защита |
|---------|---------|--------|
| `pending` -> `sending` | `claim_outbox_for_send()` | `status IN ('pending','failed') AND next_attempt_at <= now` |
| `sending` -> `sent` | Провайдер принял | `update_outbox_status_if_current(status='sending')` |
| `sending` -> `failed` | Провайдер отклонил или сетевая ошибка | `update_outbox_status_if_current(status='sending')` |
| `failed` -> `sending` | `retry_outbox()` | `status IN ('pending','failed') AND next_attempt_at <= now` |

#### Идемпотентность

Каждое outbox-сообщение получает детерминированный Message-ID:

```
<outbox-{id}-{retries}@email.local>
```

Это гарантирует, что повторные попытки отличимы от исходной отправки, и провайдеры, дедуплицирующие по Message-ID, принимают каждую повторную попытку.

#### Backoff повторных попыток

Неудачные отправки используют экспоненциальный backoff:

```
next_attempt_at = now + base_backoff * 2^retries
```

С базовым backoff в 5 секунд:

| Попытка | Backoff |
|---------|---------|
| 1 | 10с |
| 2 | 20с |
| 3 | 40с |
| 4 | 80с |
| 5 | 160с |
| 6 | 320с |
| 7 | 640с |
| 10 | 5 120с (~85 мин) |

#### Ручная повторная попытка

```rust
use prx_email::plugin::RetryOutboxRequest;

let response = plugin.retry_outbox(RetryOutboxRequest {
    outbox_id: 42,
    now_ts: now,
    failure_mode: None,
});
```

Повторная попытка отклоняется если:
- Статус outbox — `sent` или `sending` (не допускает повтора)
- Время `next_attempt_at` ещё не наступило (`retry_not_due`)

### Вложения

#### Отправка с вложением

```rust
use prx_email::plugin::{SendEmailRequest, AttachmentInput};

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Report attached".to_string(),
    body_text: "Please find the report attached.".to_string(),
    now_ts: now,
    attachment: Some(AttachmentInput {
        filename: "report.pdf".to_string(),
        content_type: "application/pdf".to_string(),
        base64: Some(base64_encoded_content),
        path: None,
    }),
    failure_mode: None,
});
```

#### Политика вложений

`AttachmentPolicy` применяет ограничения размера и MIME-типа:

```rust
use prx_email::plugin::AttachmentPolicy;

let policy = AttachmentPolicy {
    max_size_bytes: 25 * 1024 * 1024,  // 25 МиБ
    allowed_content_types: [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "text/plain",
        "application/zip",
    ].into_iter().map(String::from).collect(),
};
```

| Правило | Поведение |
|---------|-----------|
| Размер превышает `max_size_bytes` | Отклонено с "attachment exceeds size limit" |
| MIME-тип не в `allowed_content_types` | Отклонено с "attachment content type is not allowed" |
| Вложение по пути без `attachment_store` | Отклонено с "attachment store not configured" |
| Путь выходит за пределы корня (`../` обход) | Отклонено с "attachment path escapes storage root" |

#### Вложения по пути

Для вложений, хранящихся на диске, настройте хранилище вложений:

```rust
use prx_email::plugin::AttachmentStoreConfig;

let store = AttachmentStoreConfig {
    enabled: true,
    dir: "/var/lib/email/attachments".to_string(),
};
```

Разрешение путей включает защиту от обхода директорий — любой путь, разрешающийся за пределами настроенного корня хранилища, отклоняется, включая обходы через симлинки.

### Формат API-ответа

Все операции отправки возвращают `ApiResponse<SendResult>`:

```rust
pub struct SendResult {
    pub outbox_id: i64,
    pub status: String,          // "sent" или "failed"
    pub retries: i64,
    pub provider_message_id: Option<String>,
    pub next_attempt_at: i64,
}
```

### Следующие шаги

- [OAuth-аутентификация](#oauth) — настройка XOAUTH2 для провайдеров, которые это требуют
- [Справочник конфигурации](/ru/email/configuration/) — все настройки и переменные окружения
- [Устранение неполадок](/ru/email/troubleshooting/) — распространённые проблемы SMTP и их решения

---

## OAuth-аутентификация {#oauth}

Email поддерживает OAuth 2.0-аутентификацию через механизм XOAUTH2 как для IMAP, так и для SMTP. Это обязательно для Outlook/Office 365 и рекомендуется для Gmail. Плагин обеспечивает отслеживание истечения токенов, подключаемые провайдеры обновления и горячую перезагрузку из окружения.

### Принцип работы XOAUTH2

XOAUTH2 заменяет традиционную парольную аутентификацию OAuth-токеном доступа. Клиент отправляет специально отформатированную строку во время IMAP AUTHENTICATE или SMTP AUTH:

```
user=<email>\x01auth=Bearer <access_token>\x01\x01
```

Email обрабатывает это автоматически при установленном `auth.oauth_token`.

### Настройка OAuth для Gmail

#### 1. Создайте учётные данные Google Cloud

1. Перейдите в [Google Cloud Console](https://console.cloud.google.com/)
2. Создайте проект или выберите существующий
3. Включите Gmail API
4. Создайте OAuth 2.0-учётные данные (тип Desktop application)
5. Запишите **Client ID** и **Client Secret**

#### 2. Получите токен доступа

Используйте OAuth playground Google или собственный OAuth-поток для получения токена доступа со следующими скоупами:

- `https://mail.google.com/` (полный доступ IMAP/SMTP)

#### 3. Настройте Email

```rust
use prx_email::plugin::{AuthConfig, ImapConfig, SmtpConfig};

let auth = AuthConfig {
    password: None,
    oauth_token: Some("ya29.your-access-token-here".to_string()),
};

let imap = ImapConfig {
    host: "imap.gmail.com".to_string(),
    port: 993,
    user: "you@gmail.com".to_string(),
    auth: auth.clone(),
};

let smtp = SmtpConfig {
    host: "smtp.gmail.com".to_string(),
    port: 465,
    user: "you@gmail.com".to_string(),
    auth,
};
```

### Настройка OAuth для Outlook

Email включает bootstrap-скрипт для Outlook/Office 365 OAuth, обрабатывающий полный поток кода авторизации.

#### 1. Зарегистрируйте Azure-приложение

1. Перейдите в [Azure Portal App Registrations](https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)
2. Зарегистрируйте новое приложение
3. Установите URI перенаправления (например, `http://localhost:53682/callback`)
4. Запишите **Application (client) ID** и **Directory (tenant) ID**
5. В разделе API Permissions добавьте:
   - `offline_access`
   - `https://outlook.office.com/IMAP.AccessAsUser.All`
   - `https://outlook.office.com/SMTP.Send`

#### 2. Запустите bootstrap-скрипт

```bash
cd /path/to/prx_email
chmod +x scripts/outlook_oauth_bootstrap.sh

CLIENT_ID='your-azure-client-id' \
TENANT='your-tenant-id-or-common' \
REDIRECT_URI='http://localhost:53682/callback' \
./scripts/outlook_oauth_bootstrap.sh
```

Скрипт выполнит:
1. Вывод URL авторизации — откройте его в браузере
2. Ожидание вставки URL обратного вызова или кода авторизации
3. Обмен кода на токены доступа и обновления
4. Сохранение токенов в `./outlook_oauth.local.env` с `chmod 600`

#### Параметры скрипта

| Флаг | Описание |
|------|----------|
| `--output <file>` | Пользовательский путь вывода (по умолчанию: `./outlook_oauth.local.env`) |
| `--dry-run` | Вывести URL авторизации и выйти |
| `-h`, `--help` | Показать справку по использованию |

#### Переменные окружения

| Переменная | Обязательно | Описание |
|-----------|-------------|----------|
| `CLIENT_ID` | Да | Client ID Azure-приложения |
| `TENANT` | Да | ID тенанта, или `common`/`organizations`/`consumers` |
| `REDIRECT_URI` | Да | URI перенаправления, зарегистрированный в Azure-приложении |
| `SCOPE` | Нет | Пользовательские скоупы (по умолчанию: IMAP + SMTP + offline_access) |

::: warning Безопасность
Никогда не коммитьте сгенерированный файл токенов. Добавьте `*.local.env` в `.gitignore`.
:::

#### 3. Загрузите токены

После генерации токенов bootstrap-скриптом подключите env-файл и настройте Email:

```bash
source ./outlook_oauth.local.env
```

```rust
let auth = AuthConfig {
    password: None,
    oauth_token: Some(std::env::var("OUTLOOK_ACCESS_TOKEN")?),
};
```

### Управление жизненным циклом токенов

#### Отслеживание истечения

Email отслеживает временные метки истечения OAuth-токенов для каждого протокола (IMAP/SMTP):

```rust
// Установка истечения через окружение
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800000000");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800000000");
```

Перед каждой операцией плагин проверяет, истекает ли токен в течение 60 секунд. Если да, выполняется попытка обновления.

#### Подключаемый провайдер обновления

Реализуйте трейт `OAuthRefreshProvider` для автоматического обновления токенов:

```rust
use prx_email::plugin::{
    OAuthRefreshProvider, RefreshedOAuthToken, ApiError, ErrorCode,
};

struct MyRefreshProvider {
    client_id: String,
    client_secret: String,
    refresh_token: String,
}

impl OAuthRefreshProvider for MyRefreshProvider {
    fn refresh_token(
        &self,
        protocol: &str,
        user: &str,
        current_token: &str,
    ) -> Result<RefreshedOAuthToken, ApiError> {
        // Вызовите эндпоинт токена вашего OAuth-провайдера
        // Верните новый токен доступа и опциональное истечение
        Ok(RefreshedOAuthToken {
            token: "new-access-token".to_string(),
            expires_at: Some(now + 3600),
        })
    }
}
```

Подключите провайдер при создании плагина:

```rust
let plugin = EmailPlugin::new_with_config(repo, config)
    .with_refresh_provider(Box::new(MyRefreshProvider {
        client_id: "...".to_string(),
        client_secret: "...".to_string(),
        refresh_token: "...".to_string(),
    }));
```

#### Горячая перезагрузка из окружения

Перезагрузка OAuth-токенов во время выполнения без перезапуска:

```rust
// Установить новые токены в окружении
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_TOKEN", "new-imap-token");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_TOKEN", "new-smtp-token");
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800003600");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800003600");

// Запустить перезагрузку
plugin.reload_auth_from_env("PRX_EMAIL");
```

Метод `reload_auth_from_env` читает переменные окружения с заданным префиксом и обновляет OAuth-токены IMAP/SMTP и временные метки истечения. При загрузке OAuth-токена соответствующий пароль очищается для сохранения инварианта «один из двух».

#### Полная перезагрузка конфигурации

Для полной перенастройки транспорта:

```rust
plugin.reload_config(new_transport_config)?;
```

Это валидирует новую конфигурацию и атомарно заменяет всю транспортную конфигурацию.

### Переменные окружения OAuth

| Переменная | Описание |
|-----------|----------|
| `{PREFIX}_IMAP_OAUTH_TOKEN` | IMAP OAuth-токен доступа |
| `{PREFIX}_SMTP_OAUTH_TOKEN` | SMTP OAuth-токен доступа |
| `{PREFIX}_IMAP_OAUTH_EXPIRES_AT` | Истечение IMAP-токена (Unix-секунды) |
| `{PREFIX}_SMTP_OAUTH_EXPIRES_AT` | Истечение SMTP-токена (Unix-секунды) |

Префикс передаётся в `reload_auth_from_env()`. Для конфигурации Email по умолчанию используйте `PRX_EMAIL` в качестве префикса.

### Лучшие практики безопасности

1. **Никогда не логируйте токены.** Email очищает отладочные сообщения и скрывает содержимое, связанное с авторизацией.
2. **Используйте токены обновления.** Токены доступа истекают; всегда реализуйте провайдер обновления для production-использования.
3. **Храните токены безопасно.** Используйте права доступа к файлам (`chmod 600`) и никогда не коммитьте файлы токенов в систему контроля версий.
4. **Регулярно ротируйте токены.** Даже при автоматическом обновлении периодически проверяйте, что токены ротируются.

### Следующие шаги

- [Управление аккаунтами](/ru/email/accounts/) — управление аккаунтами и флагами функций
- [Справочник конфигурации](/ru/email/configuration/) — все переменные окружения и настройки
- [Устранение неполадок](/ru/email/troubleshooting/) — решение проблем, связанных с OAuth
