# Установка

Sylvode Webhook распространяется в виде архивов релизов, образа контейнера и исходного кода. Каждый вариант содержит два исполняемых файла: `sylvode-webhook` и устаревший `openpr-webhook`, который запускает ту же программу и выводит в stderr одну строку об устаревании на процесс (он не будет удалён до v2.0).

## Предварительные требования

- Работающий экземпляр Sylvode, который может отправлять webhook-доставки этому сервису
- Для сборки из исходного кода: набор инструментов Rust с поддержкой edition 2024 (Rust 1.85 или новее)

## Архивы релизов

Каждый релиз публикует `sylvode-webhook-<platform>.tar.gz` с соответствующим файлом `.sha256` для следующих платформ:

- `linux-amd64`
- `linux-arm64`
- `macos-amd64`
- `macos-arm64`

Каждый архив содержит оба исполняемых файла — `sylvode-webhook` и `openpr-webhook`. Тот же архив также публикуется как `openpr-webhook-<platform>.tar.gz` со своим `.sha256`. Скачать можно на [странице релизов](https://github.com/sylvode/sylvode/releases).

## Образ контейнера

```bash
docker run -v ./config.toml:/etc/sylvode-webhook/config.toml:ro -p 9090:9090 \
  ghcr.io/sylvode/sylvode-webhook:latest
```

Образ запускает `/app/sylvode-webhook /etc/sylvode-webhook/config.toml` от имени непривилегированного пользователя и открывает порт `9090`; адрес `listen` в вашей конфигурации должен использовать этот порт и привязываться к `0.0.0.0`, чтобы быть доступным извне контейнера. Образ также содержит `/app/openpr-webhook` и публикуется под устаревшим именем `ghcr.io/sylvode/openpr-webhook` с тем же дайджестом. `ENTRYPOINT` отсутствует, поэтому `command` в compose заменяет всю команду запуска.

`docker-compose.yml` репозитория Sylvode включает этот сервис как `webhook` в необязательном профиле compose `connectors`. Он использует образ `${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}`, запускает `/app/sylvode-webhook /etc/sylvode-webhook/config.toml`, монтирует файл, указанный в `SYLVODE_WEBHOOK_CONFIG` (по умолчанию `./config/sylvode-webhook.example.toml`), только для чтения в `/etc/sylvode-webhook/config.toml` и публикуется на `${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}`:

```bash
docker compose --profile connectors up -d webhook
```

До переименования файл примера назывался `./config/openpr-webhook.example.toml`; этого файла больше нет, поэтому `SYLVODE_WEBHOOK_CONFIG`, который всё ещё указывает на него, нужно исправить. При запуске стека через `scripts/start.sh` устаревшие переменные `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` и `OPENPR_WEBHOOK_PORT` по-прежнему принимаются как устаревшие альтернативы, с предупреждением; устаревшая и каноническая переменные с разными значениями отклоняются. С какого выпуска существует это имя образа и что изменить в примере конфигурации перед запуском, описано в разделе [Развёртывание в Docker](/ru/sylvode/deployment/docker#webhook).

## Сборка из исходного кода

Клонируйте репозиторий и соберите в режиме release:

```bash
git clone https://github.com/sylvode/sylvode.git
cd openpr-webhook
cargo build --release
```

Исполняемые файлы создаются в `target/release/sylvode-webhook` и `target/release/openpr-webhook`.

### Зависимости

Sylvode Webhook построен на следующих основных библиотеках:

| Crate | Назначение |
|-------|------------|
| `axum` 0.8 | Фреймворк HTTP-сервера |
| `tokio` 1 | Асинхронная среда выполнения |
| `reqwest` 0.12 (rustls) | HTTP-клиент для пересылки webhook, Signal API и обратных вызовов |
| `hmac` 0.12 + `sha2` 0.10 | Подписи HMAC-SHA256 |
| `toml` 0.8 | Разбор конфигурации |
| `tokio-tungstenite` 0.28 | WebSocket-клиент для туннеля |
| `tracing` 0.1 + `tracing-subscriber` 0.3 | Логирование |

## Файл конфигурации

Создайте файл `config.toml`. Сервис читает его один раз при запуске. Полная схема описана в [Справочнике конфигурации](../configuration/index.md); `config.example.toml` из репозитория — снабжённая комментариями отправная точка.

Минимальный пример:

```toml
[server]
listen = "0.0.0.0:9090"

[security]
webhook_secrets = ["your-hmac-secret"]

[[agents]]
id = "notify"
name = "Notification Bot"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
```

Разделы `[server]` и `[security]` должны присутствовать оба; иначе сервис не запустится.

## Запуск

```bash
# Default: reads config.toml from the current working directory
./target/release/sylvode-webhook

# Explicit config path
./target/release/sylvode-webhook /etc/sylvode-webhook/config.toml
```

Справка, выводимая `sylvode-webhook --help`:

```
Sylvode Webhook (formerly OpenPR Webhook): receives Sylvode webhook deliveries and dispatches them to agents.

Usage: sylvode-webhook [CONFIG]
       sylvode-webhook --help | --version

Arguments:
  [CONFIG]       Path to the TOML configuration file [default: config.toml]

Options:
  -h, --help     Print this help and exit
  -V, --version  Print the version and exit

The legacy executable name openpr-webhook runs the same program and is not removed before v2.0.
```

`sylvode-webhook --version` выводит имя и версию, например `sylvode-webhook 0.3.9`. Сервис корректно останавливается по `SIGINT` или `SIGTERM`.

## Логирование

Логи пишутся в stdout. Фильтр берётся из переменной окружения `RUST_LOG`; цель логирования этого сервиса — `sylvode_webhook`, фильтр по умолчанию — `sylvode_webhook=info`.

```bash
# Debug logging
RUST_LOG=sylvode_webhook=debug ./target/release/sylvode-webhook

# Trace-level logging (very verbose)
RUST_LOG=sylvode_webhook=trace ./target/release/sylvode-webhook
```

Директивы для устаревшей цели `openpr_webhook` по-прежнему учитываются (переписываются в `sylvode_webhook`) и выводят строку об устаревании в stderr. Устаревшая директива, указывающая ту же цель, что и директива `sylvode_webhook`, но с другим уровнем, отклоняется при запуске.

## Проверка работоспособности

`GET /health` возвращает `200` с текстовым телом `ok`, пока сервер работает:

```bash
curl http://localhost:9090/health
# ok
```

## Запуск в качестве службы

### Установщик (systemd / launchd)

Установщик из репозитория регистрирует пользовательскую службу:

```bash
./scripts/install.sh --binary-path /usr/local/bin/sylvode-webhook --config-dir /etc/sylvode-webhook
./scripts/uninstall.sh
```

- `--binary-path` по умолчанию — `./sylvode-webhook`, затем `./target/release/sylvode-webhook` (устаревшее имя `openpr-webhook` пробуется последним).
- `--config-dir` должен содержать `config.toml` и становится рабочим каталогом; по умолчанию — текущий каталог.
- В Linux устанавливается пользовательский юнит systemd `~/.config/systemd/user/sylvode-webhook.service` (управление — `systemctl --user start|enable|stop sylvode-webhook`, логи — `journalctl --user -u sylvode-webhook -f`).
- В macOS устанавливается и загружается launch agent `dev.sylvode.webhook` (`~/Library/LaunchAgents/dev.sylvode.webhook.plist`), логи — в `~/Library/Logs/sylvode-webhook.log` и `sylvode-webhook.error.log`.
- Существующие устаревшие `openpr-webhook.service` или `dev.openpr.webhook` обновляются на месте под старым именем; одновременная установка устаревшей и новой службы считается ошибкой. Деинсталлятор удаляет оба имени.

### Собственный юнит systemd

```ini
[Unit]
Description=Sylvode Webhook Receiver
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sylvode-webhook /etc/sylvode-webhook/config.toml
WorkingDirectory=/etc/sylvode-webhook
Restart=always
RestartSec=5
Environment=RUST_LOG=sylvode_webhook=info

[Install]
WantedBy=multi-user.target
```

## Следующие шаги

- [Быстрый старт](quickstart.md) -- настройка первого агента и сквозная проверка
- [Справочник конфигурации](../configuration/index.md) -- полная документация схемы TOML
