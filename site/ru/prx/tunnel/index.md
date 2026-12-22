---
title: Туннели и NAT-обход
description: Обзор системы туннелирования PRX для предоставления доступа к локальным экземплярам агента внешним вебхукам, каналам и сервисам.
---
# Туннели и NAT-обход

Агентам PRX часто необходимо принимать входящие соединения -- обратные вызовы вебхуков от GitHub, обновления Telegram, события Slack или межузловая коммуникация. При работе за NAT или файрволом подсистема туннелирования обеспечивает автоматический входящий доступ, устанавливая исходящее соединение к провайдеру туннеля и отображая публичный URL на ваш локальный экземпляр PRX.

## Зачем нужно туннелирование

Многие функции PRX требуют публично доступного эндпоинта:

- **Каналы вебхуков** -- Telegram, Discord, Slack и GitHub отправляют события на указанный вами URL. Без публичного эндпоинта эти каналы не смогут доставлять сообщения вашему агенту.
- **Обратные вызовы OAuth2** -- Потоки аутентификации провайдера перенаправляют браузер на локальный URL. Туннели позволяют это работать даже когда PRX запущен в приватной сети.
- **Межузловая коммуникация** -- Распределённые развёртывания PRX требуют, чтобы узлы могли связываться друг с другом. Туннели соединяют узлы в разных сетях.
- **Хостинг MCP-сервера** -- Когда PRX выступает MCP-сервером для внешних клиентов, туннель предоставляет публичный эндпоинт.

## Поддерживаемые бэкенды

PRX поставляется с четырьмя бэкендами туннелей и заглушкой no-op:

| Бэкенд | Провайдер | Бесплатный план | Свой домен | Требуется авторизация | Zero-Trust |
|--------|-----------|-----------------|------------|----------------------|------------|
| [Cloudflare Tunnel](#cloudflare) | Cloudflare | Да | Да (с зоной) | Да (`cloudflared`) | Да |
| [Tailscale Funnel](#tailscale) | Tailscale | Да (личный) | Через MagicDNS | Да (аккаунт Tailscale) | Да |
| [ngrok](#ngrok) | ngrok | Да (ограниченно) | Да (платно) | Да (токен авторизации) | Нет |
| Пользовательская команда | Любой | Зависит | Зависит | Зависит | Зависит |
| Нет | -- | -- | -- | -- | -- |

## Архитектура

Подсистема туннелирования построена на трейте `Tunnel`:

```rust
#[async_trait]
pub trait Tunnel: Send + Sync {
    /// Start the tunnel and return the public URL.
    async fn start(&mut self) -> Result<String>;

    /// Stop the tunnel and clean up resources.
    async fn stop(&mut self) -> Result<()>;

    /// Check if the tunnel is healthy and the public URL is reachable.
    async fn health_check(&self) -> Result<bool>;
}
```

Каждый бэкенд реализует этот трейт. Структура `TunnelProcess` управляет базовым дочерним процессом (например, `cloudflared`, `tailscale`, `ngrok`) -- обрабатывая запуск, захват stdout/stderr, корректное завершение и автоматический перезапуск при сбое.

```
┌─────────────────────────────────────────────┐
│                PRX Gateway                   │
│            (localhost:8080)                   │
└──────────────────┬──────────────────────────┘
                   │ (локально)
┌──────────────────▼──────────────────────────┐
│              TunnelProcess                   │
│  ┌──────────────────────────────────┐       │
│  │  cloudflared / tailscale / ngrok │       │
│  │  (дочерний процесс)             │       │
│  └──────────────┬───────────────────┘       │
└─────────────────┼───────────────────────────┘
                  │ (исходящий TLS)
┌─────────────────▼───────────────────────────┐
│         Граничная сеть провайдера туннеля     │
│    https://your-agent.example.com            │
└──────────────────────────────────────────────┘
```

## Конфигурация

Настройка туннеля в `config.toml`:

```toml
[tunnel]
# Backend selection: "cloudflare" | "tailscale" | "ngrok" | "custom" | "none"
backend = "cloudflare"

# Local address that the tunnel will forward traffic to.
# This should match your gateway listen address.
local_addr = "127.0.0.1:8080"

# Health check interval in seconds. The tunnel is restarted if
# the health check fails consecutively for `max_failures` times.
health_check_interval_secs = 30
max_failures = 3

# Auto-detect: if backend = "auto", PRX probes for available
# tunnel binaries in order: cloudflared, tailscale, ngrok.
# Falls back to "none" with a warning if nothing is found.
```

### Конфигурация для конкретных бэкендов

Каждый бэкенд имеет собственную секцию конфигурации. Подробности на страницах отдельных бэкендов:

- [Cloudflare Tunnel](#cloudflare) -- `[tunnel.cloudflare]`
- [Tailscale Funnel](#tailscale) -- `[tunnel.tailscale]`
- [ngrok](#ngrok) -- `[tunnel.ngrok]`

### Бэкенд пользовательской команды

Для провайдеров туннелей, не поддерживаемых нативно, используйте бэкенд `custom`:

```toml
[tunnel]
backend = "custom"

[tunnel.custom]
# The command to run. Must accept traffic on local_addr and print
# the public URL to stdout within startup_timeout_secs.
command = "bore"
args = ["local", "8080", "--to", "bore.pub"]
startup_timeout_secs = 15

# Optional: regex to extract the public URL from stdout.
# The first capture group is used as the URL.
url_pattern = "listening at (https?://[\\S]+)"
```

## Автоопределение

При `backend = "auto"` PRX ищет бинарники туннелей в `$PATH` в следующем порядке:

1. `cloudflared` -- предпочтителен благодаря возможностям zero-trust
2. `tailscale` -- предпочтителен для приватной mesh-сети
3. `ngrok` -- широко доступен, простая настройка

Если ничего не найдено, туннель отключается и PRX записывает предупреждение. Каналы, зависящие от вебхуков, не будут работать без туннеля или публичного IP.

## Жизненный цикл TunnelProcess

Структура `TunnelProcess` управляет жизненным циклом дочернего процесса:

| Фаза | Описание |
|------|----------|
| **Запуск** | Старт бинарника туннеля с настроенными аргументами |
| **Извлечение URL** | Парсинг stdout для получения публичного URL (в пределах `startup_timeout_secs`) |
| **Мониторинг** | Периодические проверки состояния через HTTP GET к публичному URL |
| **Перезапуск** | При `max_failures` последовательных неудачных проверок -- остановка и перезапуск |
| **Завершение** | Отправка SIGTERM, ожидание 5 секунд, затем SIGKILL при необходимости |

## Переменные окружения

Конфигурацию туннеля можно задать через переменные окружения, которые имеют приоритет над `config.toml`:

| Переменная | Описание |
|-----------|----------|
| `PRX_TUNNEL_BACKEND` | Переопределение бэкенда туннеля |
| `PRX_TUNNEL_LOCAL_ADDR` | Переопределение локального адреса перенаправления |
| `PRX_TUNNEL_URL` | Пропустить запуск туннеля и использовать этот URL |
| `CLOUDFLARE_TUNNEL_TOKEN` | Токен Cloudflare Tunnel |
| `NGROK_AUTHTOKEN` | Токен аутентификации ngrok |

Установка `PRX_TUNNEL_URL` полезна, когда у вас уже есть обратный прокси или балансировщик нагрузки, открывающий PRX публично. Подсистема туннелирования пропустит управление процессом и будет использовать предоставленный URL напрямую.

## Замечания по безопасности

- **Терминация TLS** -- Все поддерживаемые бэкенды терминируют TLS на граничном узле провайдера. Трафик между провайдером и вашим локальным экземпляром PRX проходит через зашифрованный туннель.
- **Контроль доступа** -- Cloudflare и Tailscale поддерживают политики доступа на основе идентичности. Используйте их при открытии чувствительных эндпоинтов агента.
- **Хранение учётных данных** -- Токены туннеля и ключи авторизации хранятся в менеджере секретов PRX. Никогда не фиксируйте их в системе контроля версий.
- **Изоляция процессов** -- `TunnelProcess` запускается как отдельный дочерний процесс. Он не разделяет память со средой выполнения агента PRX.

## Устранение неполадок

| Симптом | Причина | Решение |
|---------|---------|---------|
| Туннель запускается, но вебхуки не работают | URL не передан в конфигурацию канала | Проверьте, что `tunnel.public_url` используется каналом |
| Туннель перезапускается постоянно | Проверка состояния обращается к неверному эндпоинту | Убедитесь, что `local_addr` совпадает с адресом прослушивания шлюза |
| Ошибка "binary not found" | CLI-утилита туннеля не установлена | Установите соответствующий бинарник (`cloudflared`, `tailscale`, `ngrok`) |
| Таймаут при извлечении URL | Бинарник туннеля слишком долго запускается | Увеличьте `startup_timeout_secs` |

## Связанные страницы

- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [Конфигурация шлюза](/ru/prx/gateway/)
- [Обзор безопасности](/ru/prx/security/)

---

## Cloudflare Tunnel {#cloudflare}

Cloudflare Tunnel (ранее Argo Tunnel) создаёт зашифрованное исходящее соединение от вашего экземпляра PRX к граничной сети Cloudflare. Не требуется публичный IP, открытые порты файрвола или проброс портов. Cloudflare терминирует TLS и маршрутизирует трафик к вашему локальному агенту через туннель.

### Обзор

Cloudflare Tunnel -- рекомендуемый бэкенд для продакшн-развёртываний PRX, поскольку обеспечивает:

- **Доступ с нулевым доверием** -- интеграция с Cloudflare Access для требования подтверждения личности перед доступом к агенту
- **Собственные домены** -- использование вашего домена с автоматическими HTTPS-сертификатами
- **Защита от DDoS** -- трафик проходит через сеть Cloudflare, защищая ваш origin-сервер
- **Высокая надёжность** -- Cloudflare поддерживает множество граничных соединений для отказоустойчивости
- **Бесплатный план** -- Cloudflare Tunnels доступны на бесплатном плане

### Предварительные требования

1. Аккаунт Cloudflare (достаточно бесплатного плана)
2. CLI `cloudflared`, установленный на машине с PRX
3. Домен, добавленный в ваш аккаунт Cloudflare (для именованных туннелей)

#### Установка cloudflared

```bash
# Debian / Ubuntu
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg \
  | sudo tee /usr/share/keyrings/cloudflare-main.gpg > /dev/null
echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] \
  https://pkg.cloudflare.com/cloudflared $(lsb_release -cs) main" \
  | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt update && sudo apt install -y cloudflared

# macOS
brew install cloudflared

# Binary download (all platforms)
# https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
```

### Конфигурация

#### Быстрый туннель (без домена)

Простейшая настройка использует быстрый туннель Cloudflare, который назначает случайный поддомен `*.trycloudflare.com`. Настройка аккаунта Cloudflare не требуется -- достаточно установить `cloudflared`:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
# Quick tunnel mode: no token, no named tunnel.
# A random trycloudflare.com URL is assigned on each start.
mode = "quick"
```

Быстрые туннели идеальны для разработки и тестирования. URL меняется при каждом перезапуске, поэтому потребуется обновлять регистрации вебхуков.

#### Именованный туннель (постоянный домен)

Для продакшна используйте именованный туннель со стабильным именем хоста:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
mode = "named"

# The tunnel token obtained from `cloudflared tunnel create`.
# Can also be set via CLOUDFLARE_TUNNEL_TOKEN environment variable.
token = "eyJhIjoiNjY..."

# The public hostname that routes to this tunnel.
# Must be configured in the Cloudflare dashboard or via cloudflared CLI.
hostname = "agent.example.com"
```

#### Создание именованного туннеля

```bash
# 1. Authenticate cloudflared with your Cloudflare account
cloudflared tunnel login

# 2. Create a named tunnel
cloudflared tunnel create prx-agent
# Output: Created tunnel prx-agent with id <TUNNEL_ID>

# 3. Create a DNS record pointing to the tunnel
cloudflared tunnel route dns prx-agent agent.example.com

# 4. Get the tunnel token (for config.toml)
cloudflared tunnel token prx-agent
# Output: eyJhIjoiNjY...
```

### Справочник конфигурации

| Параметр | Тип | По умолчанию | Описание |
|----------|-----|-------------|----------|
| `mode` | string | `"quick"` | `"quick"` для случайных URL, `"named"` для постоянных имён хостов |
| `token` | string | -- | Токен именованного туннеля (обязателен для `mode = "named"`) |
| `hostname` | string | -- | Публичное имя хоста для именованного туннеля |
| `cloudflared_path` | string | `"cloudflared"` | Путь к бинарнику `cloudflared` |
| `protocol` | string | `"auto"` | Транспортный протокол: `"auto"`, `"quic"`, `"http2"` |
| `edge_ip_version` | string | `"auto"` | Версия IP для граничных соединений: `"auto"`, `"4"`, `"6"` |
| `retries` | integer | `5` | Количество повторных попыток подключения |
| `grace_period_secs` | integer | `30` | Секунды ожидания перед завершением активных соединений |
| `metrics_port` | integer | -- | Если задан, порт для метрик `cloudflared` |
| `log_level` | string | `"info"` | Уровень журнала `cloudflared`: `"debug"`, `"info"`, `"warn"`, `"error"` |

### Zero-Trust Access

Cloudflare Access добавляет уровень идентификации перед вашим туннелем. Пользователи должны пройти аутентификацию (через SSO, email OTP или сервисные токены) перед доступом к экземпляру PRX.

#### Настройка политик Access

1. Перейдите в панель управления Cloudflare Zero Trust
2. Создайте приложение Access для имени хоста вашего туннеля
3. Добавьте политику Access с требуемыми условиями идентификации

```
Cloudflare Access Policy Example:
  Application: agent.example.com
  Rule: Allow
  Include:
    - Email ends with: @yourcompany.com
    - Service Token: prx-webhook-token
```

Сервисные токены полезны для автоматических отправителей вебхуков (GitHub, Slack), которые не могут выполнять интерактивную аутентификацию. Настройте токен в заголовках провайдера вебхуков:

```
CF-Access-Client-Id: <client-id>
CF-Access-Client-Secret: <client-secret>
```

### Проверки состояния

PRX мониторит состояние Cloudflare Tunnel следующим образом:

1. Проверка, что дочерний процесс `cloudflared` запущен
2. Отправка HTTP GET на публичный URL и проверка ответа 2xx
3. Парсинг метрик `cloudflared` (если настроен `metrics_port`) для статуса соединения

Если туннель становится нездоровым, PRX записывает предупреждение и пытается перезапустить `cloudflared`. Перезапуск использует стратегию экспоненциального отката: 5 с, 10 с, 20 с, 40 с, до максимума 5 минут между попытками.

### Журналы и отладка

Stdout и stderr `cloudflared` перехватываются `TunnelProcess` и записываются в журнал PRX на уровне `DEBUG`. Для увеличения детализации:

```toml
[tunnel.cloudflare]
log_level = "debug"
```

Распространённые сообщения журнала и их значения:

| Сообщение журнала | Значение |
|-------------------|----------|
| `Connection registered` | Туннель установлен к граничному узлу Cloudflare |
| `Retrying connection` | Граничное соединение разорвано, попытка переподключения |
| `Serve tunnel error` | Фатальная ошибка, туннель будет перезапущен |
| `Registered DNS record` | DNS-запись успешно создана |

### Пример: полная продакшн-настройка

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"
health_check_interval_secs = 30
max_failures = 3

[tunnel.cloudflare]
mode = "named"
token = "${CLOUDFLARE_TUNNEL_TOKEN}"
hostname = "agent.mycompany.com"
protocol = "quic"
retries = 5
grace_period_secs = 30
log_level = "info"
```

```bash
# Set the token via environment variable
export CLOUDFLARE_TUNNEL_TOKEN="eyJhIjoiNjY..."

# Start PRX -- tunnel starts automatically
prx start
```

### Замечания по безопасности

- Токен туннеля предоставляет полный доступ к именованному туннелю. Храните его в менеджере секретов PRX или передавайте через переменную окружения. Никогда не фиксируйте в системе контроля версий.
- Быстрые туннели не поддерживают политики Access. Используйте именованные туннели для продакшна.
- `cloudflared` запускается как дочерний процесс с теми же правами, что и PRX. Рассмотрите запуск PRX под выделённой сервисной учётной записью с минимальными привилегиями.
- Весь трафик между `cloudflared` и граничной сетью Cloudflare зашифрован TLS 1.3 или QUIC.

### Связанные страницы

- [Обзор туннелей](/ru/prx/tunnel/)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [Обзор безопасности](/ru/prx/security/)
- [Управление секретами](/ru/prx/security/#secrets)

---

## Tailscale Funnel {#tailscale}

Tailscale Funnel позволяет открыть ваш локальный экземпляр PRX для публичного интернета через ретрансляционную инфраструктуру Tailscale. В отличие от традиционного туннеля, требующего стороннюю граничную сеть, Funnel использует вашу существующую mesh-сеть Tailscale -- что делает его отличным выбором, когда узлы PRX уже взаимодействуют через Tailscale.

### Обзор

Tailscale предоставляет две дополняющие друг друга функции для подключения PRX:

| Функция | Область | Сценарий использования |
|---------|---------|----------------------|
| **Tailscale Serve** | Приватная (только tailnet) | Предоставление PRX другим устройствам в вашей сети Tailscale |
| **Tailscale Funnel** | Публичная (интернет) | Предоставление PRX внешним вебхукам и сервисам |

PRX использует Funnel для входящего трафика вебхуков и Serve для межузловой коммуникации внутри tailnet.

#### Как работает Funnel

```
External Service (GitHub, Telegram, etc.)
         │
         ▼ HTTPS
┌─────────────────────┐
│  Tailscale DERP Relay│
│  (Tailscale infra)   │
└────────┬────────────┘
         │ WireGuard
┌────────▼────────────┐
│  tailscaled          │
│  (your machine)      │
└────────┬────────────┘
         │ localhost
┌────────▼────────────┐
│  PRX Gateway         │
│  (127.0.0.1:8080)   │
└─────────────────────┘
```

Трафик приходит на ваше имя хоста MagicDNS (напр., `prx-host.tailnet-name.ts.net`), маршрутизируется через сеть DERP-ретрансляторов Tailscale по WireGuard и перенаправляется на локальный шлюз PRX.

### Предварительные требования

1. Tailscale установлен и аутентифицирован на машине с PRX
2. Tailscale Funnel включён для вашего tailnet (требуется одобрение администратора)
3. Узел Tailscale машины должен иметь возможность Funnel в политике ACL

#### Установка Tailscale

```bash
# Debian / Ubuntu
curl -fsSL https://tailscale.com/install.sh | sh

# macOS
brew install tailscale

# Authenticate
sudo tailscale up
```

#### Включение Funnel в политике ACL

Funnel должен быть явно разрешён в политике ACL вашего tailnet. Добавьте следующее в файл ACL Tailscale (через консоль администратора):

```json
{
  "nodeAttrs": [
    {
      "target": ["autogroup:member"],
      "attr": ["funnel"]
    }
  ]
}
```

Это предоставляет возможность Funnel всем участникам. Для более строгого контроля замените `autogroup:member` на конкретных пользователей или теги:

```json
{
  "target": ["tag:prx-agent"],
  "attr": ["funnel"]
}
```

### Конфигурация

#### Базовая настройка Funnel

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
# Funnel exposes the service to the public internet.
# Set to false to use Serve (tailnet-only access).
funnel = true

# Port to expose via Funnel. Tailscale Funnel supports
# ports 443, 8443, and 10000.
port = 443

# HTTPS is mandatory for Funnel. Tailscale provisions
# a certificate automatically via Let's Encrypt.
```

#### Настройка только для tailnet (Serve)

Для приватной межузловой коммуникации без публичного доступа:

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
funnel = false
port = 443
```

### Справочник конфигурации

| Параметр | Тип | По умолчанию | Описание |
|----------|-----|-------------|----------|
| `funnel` | boolean | `true` | `true` для публичного Funnel, `false` для Serve (только tailnet) |
| `port` | integer | `443` | Публичный порт (Funnel поддерживает 443, 8443, 10000) |
| `tailscale_path` | string | `"tailscale"` | Путь к бинарнику CLI `tailscale` |
| `hostname` | string | автоопределение | Переопределение имени хоста MagicDNS |
| `reset_on_stop` | boolean | `true` | Удалять конфигурацию Funnel/Serve при остановке PRX |
| `background` | boolean | `true` | Запускать `tailscale serve` в фоновом режиме |

### Как PRX управляет Tailscale

При запуске туннеля PRX выполняет:

```bash
# For Funnel (public)
tailscale funnel --bg --https=443 http://127.0.0.1:8080

# For Serve (private)
tailscale serve --bg --https=443 http://127.0.0.1:8080
```

Флаг `--bg` запускает serve/funnel в фоновом режиме внутри демона `tailscaled`. PRX не нужно поддерживать дочерний процесс -- `tailscaled` обрабатывает перенаправление.

При остановке PRX выполняет очистку:

```bash
tailscale funnel --https=443 off
# or
tailscale serve --https=443 off
```

Это поведение управляется параметром `reset_on_stop`.

### Публичный URL

Публичный URL для Funnel следует паттерну MagicDNS:

```
https://<machine-name>.<tailnet-name>.ts.net
```

Например, если ваша машина называется `prx-host`, а tailnet -- `example`, URL будет:

```
https://prx-host.example.ts.net
```

PRX автоматически определяет это имя хоста, парся вывод `tailscale status --json`, и формирует полный публичный URL.

### Проверки состояния

PRX мониторит туннель Tailscale двумя проверками:

1. **Статус демона Tailscale** -- `tailscale status --json` должен сообщать, что узел подключён
2. **Доступность Funnel** -- HTTP GET на публичный URL должен возвращать ответ 2xx

При неудачных проверках состояния PRX пытается переустановить Funnel повторным запуском команды `tailscale funnel`. Если сам `tailscaled` недоступен, PRX записывает ошибку и отключает туннель до восстановления демона.

### Особенности ACL

ACL Tailscale управляют тем, какие устройства могут взаимодействовать и какие могут использовать Funnel. Ключевые моменты для развёртываний PRX:

#### Ограничение Funnel для узлов PRX

Отметьте машины PRX тегами и ограничьте доступ к Funnel:

```json
{
  "tagOwners": {
    "tag:prx-agent": ["autogroup:admin"]
  },
  "nodeAttrs": [
    {
      "target": ["tag:prx-agent"],
      "attr": ["funnel"]
    }
  ]
}
```

#### Разрешение межузлового трафика

Для распределённых развёртываний PRX разрешите трафик между узлами PRX:

```json
{
  "acls": [
    {
      "action": "accept",
      "src": ["tag:prx-agent"],
      "dst": ["tag:prx-agent:443"]
    }
  ]
}
```

### Устранение неполадок

| Симптом | Причина | Решение |
|---------|---------|---------|
| "Funnel not available" | В политике ACL отсутствует атрибут funnel | Добавьте атрибут `funnel` для узла или пользователя в ACL |
| Статус "not connected" | `tailscaled` не запущен | Запустите демон Tailscale: `sudo tailscale up` |
| Ошибка сертификата | DNS не распространён | Дождитесь распространения MagicDNS (обычно < 1 минуты) |
| Порт уже используется | Другой Serve/Funnel на том же порту | Удалите существующий: `tailscale funnel --https=443 off` |
| 502 Bad Gateway | Шлюз PRX не прослушивает | Убедитесь, что `local_addr` совпадает с адресом прослушивания вашего шлюза |

### Связанные страницы

- [Обзор туннелей](/ru/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [ngrok](#ngrok)
- [Сопряжение узлов](/ru/prx/nodes/#pairing)
- [Обзор безопасности](/ru/prx/security/)

---

## Интеграция с ngrok {#ngrok}

ngrok -- популярный сервис туннелирования, создающий защищённый входящий доступ к вашему локальному экземпляру PRX. Это самый быстрый способ начать работу с вебхуками и внешними интеграциями -- одна команда даёт публичный HTTPS URL, указывающий на вашего локального агента.

### Обзор

ngrok лучше всего подходит для:

- **Разработки и тестирования** -- получите публичный URL за секунды без настройки аккаунта
- **Прототипирования вебхуков** -- быстрое тестирование интеграций Telegram, Discord, GitHub или Slack
- **Демонстраций и презентаций** -- поделитесь временным публичным URL для показа вашего агента
- **Сред, где Cloudflare или Tailscale недоступны**

Для продакшн-развёртываний рассмотрите [Cloudflare Tunnel](#cloudflare) или [Tailscale Funnel](#tailscale), которые предлагают лучшую надёжность, собственные домены и средства контроля доступа с нулевым доверием.

### Предварительные требования

1. CLI ngrok, установленный на машине с PRX
2. Аккаунт ngrok с токеном авторизации (достаточно бесплатного плана)

#### Установка ngrok

```bash
# Debian / Ubuntu (via snap)
sudo snap install ngrok

# macOS
brew install ngrok

# Binary download (all platforms)
# https://ngrok.com/download

# Authenticate (one-time setup)
ngrok config add-authtoken <YOUR_AUTH_TOKEN>
```

Получите токен авторизации в [панели управления ngrok](https://dashboard.ngrok.com/get-started/your-authtoken).

### Конфигурация

#### Базовая настройка

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
# Auth token. Can also be set via NGROK_AUTHTOKEN environment variable.
# If omitted, ngrok uses the token from its local config file.
authtoken = ""

# Region for the tunnel endpoint.
# Options: "us", "eu", "ap", "au", "sa", "jp", "in"
region = "us"
```

#### Собственный домен (платные планы)

Платные планы ngrok поддерживают постоянные собственные домены:

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Custom domain (requires ngrok paid plan)
domain = "agent.example.com"

# Alternatively, use a static ngrok subdomain (free on some plans)
# subdomain = "my-prx-agent"
```

#### Зарезервированный домен

Для стабильных URL на бесплатном плане ngrok предлагает зарезервированные домены:

```toml
[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Reserved domain assigned by ngrok (e.g., "example-agent.ngrok-free.app")
domain = "example-agent.ngrok-free.app"
```

### Справочник конфигурации

| Параметр | Тип | По умолчанию | Описание |
|----------|-----|-------------|----------|
| `authtoken` | string | -- | Токен аутентификации ngrok |
| `region` | string | `"us"` | Регион туннеля: `"us"`, `"eu"`, `"ap"`, `"au"`, `"sa"`, `"jp"`, `"in"` |
| `domain` | string | -- | Собственный домен или зарезервированный домен (платная функция) |
| `subdomain` | string | -- | Фиксированный поддомен на `ngrok-free.app` |
| `ngrok_path` | string | `"ngrok"` | Путь к бинарнику `ngrok` |
| `inspect` | boolean | `true` | Включить панель инспекции ngrok (localhost:4040) |
| `log_level` | string | `"info"` | Уровень журнала ngrok: `"debug"`, `"info"`, `"warn"`, `"error"` |
| `metadata` | string | -- | Произвольная строка метаданных, прикрепляемая к сессии туннеля |
| `basic_auth` | string | -- | HTTP Basic Auth в формате `user:password` |
| `ip_restrictions` | list | `[]` | Список разрешённых CIDR-диапазонов (напр., `["203.0.113.0/24"]`) |
| `circuit_breaker` | float | -- | Порог частоты ошибок (0.0-1.0) для срабатывания автоматического выключателя |
| `compression` | boolean | `false` | Включить сжатие ответов |

### Как PRX управляет ngrok

При запуске туннеля PRX запускает ngrok как дочерний процесс:

```bash
ngrok http 127.0.0.1:8080 \
  --authtoken=<token> \
  --region=us \
  --log=stdout \
  --log-format=json
```

Затем PRX запрашивает локальный API ngrok (`http://127.0.0.1:4040/api/tunnels`) для получения назначенного публичного URL. Этот URL сохраняется и используется для регистрации вебхуков и конфигурации каналов.

#### Извлечение URL

ngrok предоставляет локальный API на порту 4040. PRX опрашивает этот эндпоинт с таймаутом:

```
GET http://localhost:4040/api/tunnels
```

Ответ содержит публичный URL:

```json
{
  "tunnels": [
    {
      "public_url": "https://abc123.ngrok-free.app",
      "config": {
        "addr": "http://localhost:8080"
      }
    }
  ]
}
```

Если API недоступен в пределах `startup_timeout_secs`, PRX переключается на парсинг stdout для получения URL.

### Ограничения бесплатного плана

Бесплатный план ngrok имеет ряд ограничений, которые следует учитывать:

| Ограничение | Бесплатный план | Влияние на PRX |
|------------|-----------------|---------------|
| Параллельные туннели | 1 | Только один экземпляр PRX на аккаунт ngrok |
| Соединений в минуту | 40 | Может ограничивать высоконагруженные вебхуки |
| Собственные домены | Недоступны | URL меняется при каждом перезапуске |
| Ограничения по IP | Недоступны | Невозможно ограничить исходные IP |
| Пропускная способность | Ограничена | Передача больших файлов может замедляться |
| Промежуточная страница | Показывается при первом посещении | Может мешать некоторым провайдерам вебхуков |

Промежуточная страница (предупреждение ngrok в браузере) не влияет на API/вебхук-трафик -- она появляется только для запросов из браузера. Однако некоторые провайдеры вебхуков могут отклонять ответы, включающие её. Используйте платный план или другой бэкенд для продакшна.

### Панель инспекции ngrok

При `inspect = true` (по умолчанию) ngrok запускает локальную веб-панель по адресу `http://localhost:4040`. Эта панель предоставляет:

- **Инспектор запросов** -- просмотр всех входящих запросов с заголовками, телом и ответом
- **Воспроизведение** -- повторная отправка любого запроса для отладки
- **Статус туннеля** -- состояние соединения, регион и публичный URL

Это незаменимо для отладки интеграций вебхуков при разработке.

### Замечания по безопасности

- **Защита токена авторизации** -- токен авторизации ngrok предоставляет доступ к созданию туннелей в вашем аккаунте. Храните его в менеджере секретов PRX или передавайте через переменную окружения `NGROK_AUTHTOKEN`.
- **URL бесплатного плана публичны** -- любой, у кого есть URL, может связаться с вашим агентом. Используйте `basic_auth` или `ip_restrictions` (платно) для ограничения доступа.
- **Ротация URL** -- URL бесплатного плана меняются при перезапуске. Если провайдеры вебхуков кэшируют старый URL, доставка событий прекратится. Используйте зарезервированные домены или другой бэкенд для стабильных URL.
- **Терминация TLS** -- ngrok терминирует TLS на своём граничном узле. Трафик между ngrok и вашим локальным PRX проходит через инфраструктуру ngrok.
- **Инспекция данных** -- панель инспекции ngrok показывает тела запросов/ответов. Отключите её в продакшне с помощью `inspect = false`, если передаются конфиденциальные данные.

### Паттерн интеграции вебхуков

Типичный паттерн для разработки: запустить PRX с ngrok, зарегистрировать URL вебхука и тестировать:

```bash
# 1. Start PRX (tunnel starts automatically)
prx start

# 2. PRX logs the public URL
# [INFO] Tunnel started: https://abc123.ngrok-free.app

# 3. Register the webhook URL with your service
# Telegram: https://abc123.ngrok-free.app/webhook/telegram
# GitHub:   https://abc123.ngrok-free.app/webhook/github

# 4. Inspect requests at http://localhost:4040
```

### Сравнение с другими бэкендами

| Функция | ngrok | Cloudflare Tunnel | Tailscale Funnel |
|---------|-------|-------------------|------------------|
| Время настройки | Секунды | Минуты | Минуты |
| Собственный домен | Платно | Бесплатно (с зоной) | Только MagicDNS |
| Zero-trust | Нет | Да (Access) | Да (ACL) |
| Бесплатный план | Да (ограниченно) | Да | Да (личный) |
| Панель инспекции | Да | Нет | Нет |
| Готовность к продакшну | Платные планы | Да | Да |

### Устранение неполадок

| Симптом | Причина | Решение |
|---------|---------|---------|
| "authentication failed" | Неверный или отсутствующий токен авторизации | Выполните `ngrok config add-authtoken <token>` |
| URL не обнаружен | API ngrok не отвечает на :4040 | Проверьте, что порт 4040 не занят другим процессом |
| "tunnel session limit" | Бесплатный план допускает 1 туннель | Остановите другие сессии ngrok или обновите план |
| Вебхуки возвращают 502 | Шлюз PRX не прослушивает | Убедитесь, что `local_addr` совпадает с адресом вашего шлюза |
| Показывается промежуточная страница | Предупреждение браузера бесплатного плана | Используйте `--domain` или обновите до платного плана |
| Случайные отключения | Ограничения соединений бесплатного плана | Обновите план или переключитесь на Cloudflare/Tailscale |

### Связанные страницы

- [Обзор туннелей](/ru/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [Обзор безопасности](/ru/prx/security/)
