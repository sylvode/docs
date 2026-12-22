---
title: Сетевая защита
---

# Сетевая защита

---

## Блокировка рекламы и вредоносных доменов {#adblock}

SD включает встроенный движок adblock, который блокирует рекламу, трекеры и известные вредоносные домены на уровне DNS путём записи записей в системный файл hosts (`/etc/hosts` в Linux/macOS, `C:\Windows\System32\drivers\etc\hosts` в Windows). Списки фильтров хранятся локально в `~/.sd/adblock/` и поддерживают как синтаксис Adblock Plus (ABP), так и формат файла hosts.

### Принцип работы

При включении adblock SD:

1. Загружает настроенные списки фильтров (EasyList, abuse.ch URLhaus и т.д.)
2. Разбирает правила ABP (`||domain.com^`) и записи hosts (`0.0.0.0 domain.com`)
3. Записывает все заблокированные домены в системный файл hosts, указывая их на `0.0.0.0`
4. Записывает каждый заблокированный DNS-запрос в `~/.sd/adblock/blocked_log.jsonl`

::: tip
Для полной DNS-фильтрации с перенаправлением запросов объедините adblock с [DNS-прокси](#dns-proxy). Прокси интегрирует правила adblock, IOC-фиды доменов и пользовательские списки блокировок в единый резолвер.
:::

### Команды

#### Включение защиты

Загрузить списки фильтров и установить DNS-блокировку через файл hosts. Требуются права root/администратора.

```bash
sudo sd adblock enable
```

Вывод:

```
>>> Enabling adblock protection...
  Loaded 4 lists (128432 rules)
success: Adblock enabled: 95211 domains blocked via /etc/hosts
  Lists: ["easylist", "easyprivacy", "urlhaus-domains", "malware-domains"]
  Log: /home/user/.sd/adblock/blocked_log.jsonl
```

#### Отключение защиты

Удалить все записи SD из файла hosts. Учётные данные и кешированные списки сохраняются.

```bash
sudo sd adblock disable
```

#### Синхронизация списков фильтров

Принудительно перезагрузить все настроенные списки фильтров. Если adblock в данный момент включён, файл hosts автоматически обновляется с новыми правилами.

```bash
sudo sd adblock sync
```

#### Просмотр статистики

Отобразить текущий статус, загруженные списки, количество правил и размер журнала блокировок.

```bash
sd adblock stats
```

Вывод:

```
Adblock Engine Statistics
  Status:        ENABLED
  Lists loaded:  4
  Total rules:   128432
  Cache dir:     /home/user/.sd/adblock
  Last sync:     2026-03-20T14:30:00Z
  Blocked log:   1842 entries

  - easylist
  - easyprivacy
  - urlhaus-domains
  - malware-domains
```

#### Проверка URL или домена

Проверить, заблокирован ли конкретный URL или домен текущими списками фильтров.

```bash
sd adblock check ads.example.com
sd adblock check https://tracker.analytics.io/pixel.js
```

Если домен не имеет полного квалификатора со схемой, SD автоматически добавляет `https://`.

Вывод:

```
BLOCKED ads.example.com -> Ads
```

или:

```
ALLOWED docs.example.com
```

#### Просмотр журнала блокировок

Отображает последние заблокированные записи из постоянного журнала JSONL. Флаг `--count` управляет количеством отображаемых записей (по умолчанию: 50).

```bash
sd adblock log
sd adblock log --count 100
```

Каждая запись журнала содержит временную метку, домен, URL, категорию и источник.

#### Добавление пользовательского списка фильтров

Добавить сторонний или пользовательский список фильтров по имени и URL. Флаг `--category` классифицирует список (по умолчанию: `unknown`).

Доступные категории: `ads`, `tracking`, `malware`, `social`.

```bash
sd adblock add my-blocklist https://example.com/blocklist.txt --category malware
```

#### Удаление списка фильтров

Удалить ранее добавленный список фильтров по имени.

```bash
sd adblock remove my-blocklist
```

### Встроенные списки фильтров

SD поставляется со следующими встроенными источниками фильтров:

| Список | Категория | Описание |
|--------|----------|----------|
| EasyList | Реклама | Поддерживаемый сообществом список фильтров рекламы |
| EasyPrivacy | Трекеры | Защита от трекеров и снятия цифровых отпечатков |
| URLhaus Domains | Вредоносные программы | Домены вредоносных URL abuse.ch |
| Malware Domains | Вредоносные программы | Известные домены распространения вредоносных программ |

### Формат списка фильтров

Пользовательские списки могут использовать синтаксис Adblock Plus (ABP) или формат файла hosts:

**Формат ABP:**

```
||ads.example.com^
||tracker.analytics.io^
```

**Формат hosts:**

```
0.0.0.0 ads.example.com
127.0.0.1 tracker.analytics.io
```

Строки, начинающиеся с `!`, `#` или `[`, считаются комментариями и игнорируются.

### Структура каталога данных

```
~/.sd/adblock/
  enabled           # Флаг-файл (присутствует когда adblock активен)
  config.json       # Конфигурация списков источников
  blocked_log.jsonl # Постоянный журнал блокировок
  lists/            # Кешированные файлы списков фильтров
```

::: warning
Включение и отключение adblock изменяет системный файл hosts. Всегда используйте `sd adblock disable` для чистого удаления записей вместо ручного редактирования файла hosts. Команда требует права root/администратора.
:::

### Примеры

**Полный рабочий процесс настройки:**

```bash
# Включить со списками по умолчанию
sudo sd adblock enable

# Добавить пользовательский список блокировки вредоносных программ
sd adblock add threatfox-domains https://threatfox.abuse.ch/export/hostfile/ --category malware

# Синхронизировать для загрузки нового списка
sudo sd adblock sync

# Проверить, что известный вредоносный домен заблокирован
sd adblock check malware-c2.example.com

# Проверить статистику
sd adblock stats

# Просмотреть последние блокировки
sd adblock log --count 20
```

**Отключить и очистить:**

```bash
sudo sd adblock disable
```

### Следующие шаги

- Настройте [DNS-прокси](#dns-proxy) для полной DNS-фильтрации с перенаправлением запросов
- Настройте [вебхук-оповещения](../alerts/) для получения уведомлений при блокировке доменов
- Изучите [справочник CLI](/ru/sd/cli/) для полного списка команд

---

## DNS-прокси {#dns-proxy}

Команда `sd dns-proxy` запускает локальный DNS-прокси сервер, который перехватывает DNS-запросы и фильтрует их через три движка перед перенаправлением к вышестоящему резолверу:

1. **Движок adblock** — блокирует рекламу, трекеры и вредоносные домены из списков фильтров
2. **IOC-фид доменов** — блокирует домены из индикаторов компрометации разведки угроз
3. **Пользовательский список блокировок DNS** — блокирует домены из пользовательских списков

Запросы, совпадающие с любым фильтром, получают в ответ `0.0.0.0` (NXDOMAIN). Все остальные запросы перенаправляются на настроенный вышестоящий DNS-сервер. Каждый запрос и его статус разрешения записывается в файл JSONL.

### Быстрый старт

```bash
# Запустить DNS-прокси с настройками по умолчанию (прослушивание 127.0.0.1:53, upstream 8.8.8.8:53)
sudo sd dns-proxy
```

::: tip
По умолчанию прокси прослушивает порт 53, что требует прав root. Для тестирования без привилегий используйте высокий порт, например `--listen 127.0.0.1:5353`.
:::

### Параметры команды

```bash
sd dns-proxy [OPTIONS]
```

| Параметр | По умолчанию | Описание |
|---------|-------------|----------|
| `--listen` | `127.0.0.1:53` | Адрес и порт для прослушивания |
| `--upstream` | `8.8.8.8:53` | Вышестоящий DNS-сервер для перенаправления незаблокированных запросов |
| `--log-path` | `/tmp/sd-dns.log` | Путь к файлу журнала запросов JSONL |

### Примеры использования

#### Базовое использование

Запустить прокси на адресе по умолчанию с Google DNS в качестве upstream:

```bash
sudo sd dns-proxy
```

Вывод:

```
>>> Starting DNS proxy (listen=127.0.0.1:53, upstream=8.8.8.8:53, log=/tmp/sd-dns.log)
>>> Filter engines: adblock + dns_blocklist + ioc_domains
>>> Press Ctrl+C to stop.
```

#### Пользовательский адрес прослушивания и upstream

Использовать Cloudflare DNS в качестве upstream и прослушивать пользовательский порт:

```bash
sudo sd dns-proxy --listen 127.0.0.1:5353 --upstream 1.1.1.1:53
```

#### Пользовательский путь к журналу

Записывать журналы запросов в конкретное расположение:

```bash
sudo sd dns-proxy --log-path /var/log/sd/dns-queries.jsonl
```

#### Совместное использование с Adblock

DNS-прокси автоматически загружает списки фильтров adblock из `~/.sd/adblock/`. Для максимального охвата:

```bash
# Шаг 1: Включить и синхронизировать списки adblock
sudo sd adblock enable
sd adblock sync

# Шаг 2: Запустить DNS-прокси (он автоматически подхватывает правила adblock)
sudo sd dns-proxy
```

Прокси читает те же кешированные списки фильтров, что использует `sd adblock`. Любые списки, добавленные через `sd adblock add`, автоматически становятся доступны прокси после его перезапуска.

### Настройка системы для использования прокси

#### Linux (systemd-resolved)

Отредактируйте `/etc/systemd/resolved.conf`:

```ini
[Resolve]
DNS=127.0.0.1
```

Затем перезапустите:

```bash
sudo systemctl restart systemd-resolved
```

#### Linux (resolv.conf)

```bash
echo "nameserver 127.0.0.1" | sudo tee /etc/resolv.conf
```

#### macOS

```bash
sudo networksetup -setdnsservers Wi-Fi 127.0.0.1
```

Для отмены изменений:

```bash
sudo networksetup -setdnsservers Wi-Fi empty
```

::: warning
Перенаправление всего DNS-трафика на локальный прокси означает, что если прокси остановлен, DNS-разрешение не будет работать пока вы не восстановите исходные настройки или не перезапустите прокси.
:::

### Формат журнала

DNS-прокси записывает JSONL (один JSON-объект на строку) в настроенный путь журнала. Каждая запись содержит:

```json
{
  "timestamp": "2026-03-20T14:30:00.123Z",
  "query": "ads.example.com",
  "type": "A",
  "action": "blocked",
  "filter": "adblock",
  "upstream_ms": null
}
```

```json
{
  "timestamp": "2026-03-20T14:30:00.456Z",
  "query": "docs.example.com",
  "type": "A",
  "action": "forwarded",
  "filter": null,
  "upstream_ms": 12
}
```

| Поле | Описание |
|------|----------|
| `timestamp` | Временная метка запроса в формате ISO 8601 |
| `query` | Запрошенное имя домена |
| `type` | Тип DNS-записи (A, AAAA, CNAME и т.д.) |
| `action` | `blocked` (заблокировано) или `forwarded` (перенаправлено) |
| `filter` | Какой фильтр сработал: `adblock`, `ioc`, `blocklist` или `null` |
| `upstream_ms` | Время прохождения до вышестоящего DNS (null если заблокировано) |

### Архитектура

```
Client DNS Query (port 53)
        |
        v
  +------------------+
  |  sd dns-proxy     |
  |                  |
  |  1. Adblock      |---> blocked? --> respond 0.0.0.0
  |  2. IOC domains  |---> blocked? --> respond 0.0.0.0
  |  3. DNS blocklist |---> blocked? --> respond 0.0.0.0
  |                  |
  |  Not blocked:    |
  |  Forward to      |---> upstream DNS (e.g. 8.8.8.8)
  |  upstream         |<--- response
  |                  |
  |  Log to JSONL    |
  +------------------+
        |
        v
  Client receives response
```

### Запуск как сервис

Для запуска DNS-прокси как постоянного сервиса systemd:

```bash
# Создать файл юнита systemd
sudo tee /etc/systemd/system/sd-dns.service << 'EOF'
[Unit]
Description=SD DNS Proxy
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sd dns-proxy --listen 127.0.0.1:53 --upstream 8.8.8.8:53 --log-path /var/log/sd/dns-queries.jsonl
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

# Включить и запустить
sudo systemctl daemon-reload
sudo systemctl enable --now sd-dns
```

::: tip
Для полностью управляемой фоновой работы рассмотрите использование `sd daemon`, который объединяет мониторинг файловой системы в реальном времени, автоматическое обновление сигнатур и может быть расширен для включения функциональности DNS-прокси.
:::

### Следующие шаги

- Настройте [списки фильтров Adblock](#adblock) для комплексной блокировки доменов
- Настройте [мониторинг в реальном времени](../realtime/) для защиты файловой системы наряду с DNS-фильтрацией
- Просмотрите [справочник конфигурации](/ru/sd/configuration/#reference) для настроек, связанных с прокси
