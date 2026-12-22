---
title: Оповещения и расписание
---

# Оповещения и расписание

---

## Вебхук-оповещения {#webhook}

SD может отправлять уведомления в реальном времени на вебхук-эндпоинты при обнаружении угроз, помещении файлов в карантин или завершении сканирований. Вебхуки интегрируются со Slack, Discord, Microsoft Teams, PagerDuty или любой пользовательской HTTP-конечной точкой.

### Использование

```bash
sd webhook <SUBCOMMAND> [OPTIONS]
```

#### Подкоманды

| Подкоманда | Описание |
|-----------|----------|
| `add` | Зарегистрировать новую вебхук-конечную точку |
| `remove` | Удалить зарегистрированный вебхук |
| `list` | Список всех зарегистрированных вебхуков |
| `test` | Отправить тестовое уведомление на вебхук |

### Добавление вебхуков

```bash
sd webhook add [OPTIONS] <URL>
```

| Флаг | Сокр. | По умолчанию | Описание |
|------|-------|-------------|----------|
| `--format` | `-f` | `generic` | Формат пейлоада: `slack`, `discord`, `teams`, `generic` |
| `--name` | `-n` | авто | Читаемое название для этого вебхука |
| `--events` | `-e` | все | События для уведомления через запятую |
| `--secret` | `-s` | | Секрет подписи HMAC-SHA256 для верификации пейлоада |
| `--min-severity` | | `suspicious` | Минимальная серьёзность для активации: `suspicious`, `malicious` |

#### Поддерживаемые события

| Событие | Описание |
|---------|----------|
| `threat_detected` | Обнаружен вредоносный или подозрительный файл |
| `file_quarantined` | Файл помещён в карантин |
| `scan_completed` | Задание сканирования завершено |
| `update_completed` | Обновление сигнатур завершено |
| `ransomware_alert` | Обнаружено поведение программы-вымогателя |
| `daemon_status` | Демон запущен, остановлен или обнаружил ошибку |

#### Примеры

```bash
# Добавить вебхук Slack
sd webhook add --format slack --name "security-alerts" \
  "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"

# Добавить вебхук Discord
sd webhook add --format discord --name "av-alerts" \
  "https://discord.com/api/webhooks/1234567890/abcdefg"

# Добавить общий вебхук с подписью HMAC
sd webhook add --format generic --secret "my-signing-secret" \
  --name "siem-ingest" "https://siem.example.com/api/v1/alerts"

# Добавить вебхук только для критических оповещений
sd webhook add --format slack --min-severity malicious \
  --events threat_detected,ransomware_alert \
  "https://hooks.slack.com/services/T00000/B00000/CRITICAL"
```

### Список вебхуков

```bash
sd webhook list
```

```
Registered Webhooks (3)

Name              Format    Events              Min Severity  URL
security-alerts   slack     all                 suspicious    https://hooks.slack.com/...XXXX
av-alerts         discord   all                 suspicious    https://discord.com/...defg
siem-ingest       generic   all                 suspicious    https://siem.example.com/...
```

### Удаление вебхуков

```bash
# Удалить по имени
sd webhook remove security-alerts

# Удалить по URL
sd webhook remove "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
```

### Тестирование вебхуков

Отправьте тестовое уведомление для проверки подключения:

```bash
# Тестировать конкретный вебхук
sd webhook test security-alerts

# Тестировать все вебхуки
sd webhook test --all
```

Тест отправляет пример пейлоада об обнаружении угрозы, чтобы вы могли проверить форматирование и доставку.

### Форматы пейлоадов

#### Общий формат

По умолчанию формат `generic` отправляет JSON-пейлоад через HTTP POST:

```json
{
  "event": "threat_detected",
  "timestamp": "2026-03-21T10:15:32Z",
  "hostname": "web-server-01",
  "threat": {
    "file": "/tmp/payload.exe",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
    "size": 245760,
    "severity": "malicious",
    "detection": {
      "engine": "yara",
      "rule": "Win_Trojan_AgentTesla",
      "source": "neo23x0/signature-base"
    }
  },
  "action_taken": "quarantined",
  "quarantine_id": "a1b2c3d4"
}
```

Заголовки, включаемые в общие пейлоады:

```
Content-Type: application/json
User-Agent: SD/1.0
X-SD-Event: threat_detected
X-SD-Signature: sha256=<HMAC signature>  (if secret configured)
```

#### Формат Slack

Вебхуки Slack получают форматированное сообщение с цветовой кодировкой серьёзности:

```json
{
  "attachments": [{
    "color": "#ff0000",
    "title": "Threat Detected: Win_Trojan_AgentTesla",
    "fields": [
      {"title": "File", "value": "/tmp/payload.exe", "short": false},
      {"title": "Severity", "value": "MALICIOUS", "short": true},
      {"title": "Action", "value": "Quarantined", "short": true},
      {"title": "Host", "value": "web-server-01", "short": true},
      {"title": "SHA-256", "value": "`e3b0c44298fc...`", "short": false}
    ],
    "ts": 1742554532
  }]
}
```

#### Формат Discord

Вебхуки Discord используют формат embeds:

```json
{
  "embeds": [{
    "title": "Threat Detected",
    "description": "**Win_Trojan_AgentTesla** found in `/tmp/payload.exe`",
    "color": 16711680,
    "fields": [
      {"name": "Severity", "value": "MALICIOUS", "inline": true},
      {"name": "Action", "value": "Quarantined", "inline": true},
      {"name": "Host", "value": "web-server-01", "inline": true}
    ],
    "timestamp": "2026-03-21T10:15:32Z"
  }]
}
```

### Файл конфигурации

Вебхуки также можно настроить в `~/.sd/config.toml`:

```toml
[[webhook]]
name = "security-alerts"
url = "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
format = "slack"
events = ["threat_detected", "ransomware_alert", "file_quarantined"]
min_severity = "suspicious"

[[webhook]]
name = "siem-ingest"
url = "https://siem.example.com/api/v1/alerts"
format = "generic"
secret = "my-hmac-secret"
events = ["threat_detected"]
min_severity = "malicious"
```

::: tip
Секреты вебхуков хранятся в зашифрованном виде в файле конфигурации. Используйте `sd webhook add --secret` для их безопасной установки вместо прямого редактирования файла конфигурации.
:::

### Поведение при повторных попытках

Неудачные доставки вебхуков повторяются с экспоненциальной задержкой:

| Попытка | Задержка |
|---------|---------|
| 1-я попытка | 5 секунд |
| 2-я попытка | 30 секунд |
| 3-я попытка | 5 минут |
| 4-я попытка | 30 минут |
| (отказ) | Событие записывается как недоставленное |

### Следующие шаги

- [Email-оповещения](#email) — настройка email-уведомлений
- [Запланированные сканирования](#schedule) — настройка регулярных заданий сканирования
- [Реагирование на угрозы](/ru/sd/quarantine/#remediation) — настройка автоматического устранения угроз
- [Демон](/ru/sd/realtime/#daemon) — фоновый мониторинг с оповещениями

---

## Email-оповещения {#email}

SD может отправлять email-уведомления при обнаружении угроз, завершении сканирования или возникновении критических событий. Email-оповещения дополняют вебхуки для сред, где email является основным каналом коммуникации, или для уведомления дежурного персонала.

### Использование

```bash
sd email-alert <SUBCOMMAND> [OPTIONS]
```

#### Подкоманды

| Подкоманда | Описание |
|-----------|----------|
| `configure` | Настроить SMTP-сервер и параметры получателей |
| `test` | Отправить тестовый email для проверки конфигурации |
| `send` | Вручную отправить email-оповещение |
| `status` | Показать текущий статус конфигурации email |

### Настройка email

#### Интерактивная настройка

```bash
sd email-alert configure
```

Интерактивный мастер запрашивает:

```
SMTP Server: smtp.gmail.com
SMTP Port [587]: 587
Use TLS [yes]: yes
Username: alerts@example.com
Password: ********
From Address [alerts@example.com]: sd@example.com
From Name [SD]: SD Scanner
Recipients (comma-separated): security@example.com, oncall@example.com
Min Severity [suspicious]: malicious
```

#### Настройка через командную строку

```bash
sd email-alert configure \
  --smtp-server smtp.gmail.com \
  --smtp-port 587 \
  --tls true \
  --username alerts@example.com \
  --password "app-password-here" \
  --from "sd@example.com" \
  --from-name "SD Scanner" \
  --to "security@example.com,oncall@example.com" \
  --min-severity malicious
```

#### Файл конфигурации

Настройки email хранятся в `~/.sd/config.toml`:

```toml
[email]
enabled = true
min_severity = "malicious"    # suspicious | malicious
events = ["threat_detected", "ransomware_alert", "scan_completed"]

[email.smtp]
server = "smtp.gmail.com"
port = 587
tls = true
username = "alerts@example.com"
# Password stored encrypted - use 'sd email-alert configure' to set

[email.message]
from_address = "sd@example.com"
from_name = "SD Scanner"
recipients = ["security@example.com", "oncall@example.com"]
subject_prefix = "[SD]"
```

::: tip
Для Gmail используйте пароль приложения вместо пароля от аккаунта. Перейдите в Аккаунт Google > Безопасность > Двухэтапная аутентификация > Пароли приложений для его создания.
:::

### Тестирование email

Отправьте тестовый email для проверки конфигурации:

```bash
sd email-alert test
```

```
Sending test email to security@example.com, oncall@example.com...
  SMTP connection:  OK (smtp.gmail.com:587, TLS)
  Authentication:   OK
  Delivery:         OK (Message-ID: <sd-test-a1b2c3@example.com>)

Test email sent successfully.
```

### Отправка оповещений вручную

Инициировать email-оповещение вручную (полезно для тестирования интеграций или пересылки результатов):

```bash
# Отправить оповещение о конкретном файле
sd email-alert send --file /tmp/suspicious_file --severity malicious \
  --message "Found during incident response investigation"

# Отправить сводку по сканированию
sd email-alert send --scan-report /tmp/scan-results.json
```

### Содержание email

#### Email об обнаружении угрозы

```
Subject: [SD] MALICIOUS: Win_Trojan_AgentTesla detected on web-server-01

SD Threat Detection Alert
==============================

Host:       web-server-01
Timestamp:  2026-03-21 10:15:32 UTC
Severity:   MALICIOUS

File:       /tmp/payload.exe
SHA-256:    e3b0c44298fc1c149afbf4c8996fb924...
Size:       240 KB
Type:       PE32 executable (GUI) Intel 80386, for MS Windows

Detection:  Win_Trojan_AgentTesla
Engine:     YARA (neo23x0/signature-base)

Action Taken: Quarantined (ID: a1b2c3d4)

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

#### Email с итогами сканирования

```
Subject: [SD] Scan Complete: 3 threats found in /home

SD Scan Report
===================

Host:           web-server-01
Scan Path:      /home
Started:        2026-03-21 10:00:00 UTC
Completed:      2026-03-21 10:12:45 UTC
Duration:       12 minutes 45 seconds

Files Scanned:  45,231
Threats Found:  3

Detections:
  1. /home/user/downloads/crack.exe
     Severity: MALICIOUS | Detection: Win_Trojan_Agent
     Action: Quarantined

  2. /home/user/.cache/tmp/loader.sh
     Severity: MALICIOUS | Detection: Linux_Backdoor_Generic
     Action: Quarantined

  3. /home/user/scripts/util.py
     Severity: SUSPICIOUS | Detection: Heuristic_HighEntropy
     Action: Reported

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

### Поддерживаемые события

| Событие | По умолчанию включено | Описание |
|---------|----------------------|----------|
| `threat_detected` | Да | Обнаружен вредоносный или подозрительный файл |
| `ransomware_alert` | Да | Обнаружено поведение программы-вымогателя |
| `scan_completed` | Нет | Задание сканирования завершено (только если найдены угрозы) |
| `update_completed` | Нет | Обновление сигнатур завершено |
| `update_failed` | Да | Обновление сигнатур завершилось с ошибкой |
| `daemon_error` | Да | Демон обнаружил критическую ошибку |

Настройте, какие события вызывают отправку email:

```toml
[email]
events = ["threat_detected", "ransomware_alert", "daemon_error"]
```

### Ограничение частоты

Для предотвращения спама по email во время крупных вспышек:

```toml
[email.rate_limit]
max_per_hour = 10            # Максимальное количество email в час
digest_mode = true           # Объединять несколько оповещений в один email
digest_interval_mins = 15    # Временное окно пакетного дайджеста
```

Когда включён `digest_mode`, оповещения в пределах временного окна дайджеста объединяются в один сводный email вместо отдельных уведомлений.

### Проверка статуса

```bash
sd email-alert status
```

```
Email Alert Status
  Enabled:      true
  SMTP Server:  smtp.gmail.com:587 (TLS)
  From:         sd@example.com
  Recipients:   security@example.com, oncall@example.com
  Min Severity: malicious
  Events:       threat_detected, ransomware_alert, daemon_error
  Last Sent:    2026-03-21 10:15:32 UTC
  Emails Today: 2
```

### Следующие шаги

- [Вебхук-оповещения](#webhook) — уведомления через вебхук в реальном времени
- [Запланированные сканирования](#schedule) — автоматизация регулярных сканирований
- [Реагирование на угрозы](/ru/sd/quarantine/#remediation) — политики автоматического устранения угроз
- [Демон](/ru/sd/realtime/#daemon) — фоновая защита с оповещениями

---

## Запланированные сканирования {#schedule}

Команда `sd schedule` управляет регулярными заданиями сканирования, выполняющимися с заданными интервалами. Запланированные сканирования дополняют мониторинг в реальном времени путём периодического полного сканирования указанных каталогов, обнаруживая угрозы, которые могли быть пропущены или появились пока мониторинг был неактивен.

### Использование

```bash
sd schedule <SUBCOMMAND> [OPTIONS]
```

#### Подкоманды

| Подкоманда | Описание |
|-----------|----------|
| `add` | Создать новое задание запланированного сканирования |
| `remove` | Удалить задание запланированного сканирования |
| `list` | Список всех заданий запланированных сканирований |
| `status` | Показать статус заданий, включая время последнего и следующего запуска |
| `run` | Немедленно запустить запланированное задание вручную |

### Добавление запланированного сканирования

```bash
sd schedule add <PATH> [OPTIONS]
```

| Флаг | Сокр. | По умолчанию | Описание |
|------|-------|-------------|----------|
| `--frequency` | `-f` | `daily` | Частота сканирования: `hourly`, `4h`, `12h`, `daily`, `weekly` |
| `--name` | `-n` | автогенерация | Читаемое название задания |
| `--recursive` | `-r` | `true` | Рекурсивное сканирование каталогов |
| `--auto-quarantine` | `-q` | `false` | Помещать обнаруженные угрозы в карантин |
| `--exclude` | `-e` | | Glob-паттерны для исключения (повторяемый) |
| `--notify` | | `true` | Отправлять оповещения при обнаружении |
| `--time` | `-t` | случайное | Предпочтительное время запуска (ЧЧ:ММ, 24-часовой формат) |
| `--day` | `-d` | `monday` | День недели для еженедельных сканирований |

#### Параметры частоты

| Частота | Интервал | Случай использования |
|---------|---------|---------------------|
| `hourly` | Каждые 60 минут | Высокорисковые каталоги (загрузки, временные файлы) |
| `4h` | Каждые 4 часа | Общие каталоги, корневые папки веб-серверов |
| `12h` | Каждые 12 часов | Домашние каталоги пользователей |
| `daily` | Каждые 24 часа | Общее полное сканирование |
| `weekly` | Каждые 7 дней | Архивы с низким риском, проверка резервных копий |

#### Примеры

```bash
# Ежедневное сканирование домашних каталогов
sd schedule add /home --frequency daily --name "home-daily"

# Ежечасное сканирование каталога загрузок с автокарантином
sd schedule add /var/www/uploads --frequency hourly --auto-quarantine \
  --name "uploads-hourly"

# Еженедельное полное сканирование с исключением больших медиафайлов
sd schedule add / --frequency weekly --name "full-weekly" \
  --exclude "*.iso" --exclude "*.vmdk" --exclude "/proc/*" --exclude "/sys/*"

# 4-часовое сканирование временных каталогов
sd schedule add /tmp --frequency 4h --auto-quarantine --name "tmp-4h"

# Ежедневное сканирование в определённое время
sd schedule add /home --frequency daily --time 02:00 --name "home-nightly"

# Еженедельное сканирование в воскресенье
sd schedule add /var/www --frequency weekly --day sunday --time 03:00 \
  --name "webroot-weekly"
```

### Список запланированных сканирований

```bash
sd schedule list
```

```
Scheduled Scan Jobs (4)

Name              Path              Frequency  Auto-Q  Next Run
home-daily        /home             daily      no      2026-03-22 02:00
uploads-hourly    /var/www/uploads  hourly     yes     2026-03-21 11:00
tmp-4h            /tmp              4h         yes     2026-03-21 14:00
full-weekly       /                 weekly     no      2026-03-23 03:00 (Sun)
```

### Проверка статуса задания

```bash
sd schedule status
```

```
Scheduled Scan Status

Name              Last Run              Duration  Files    Threats  Status
home-daily        2026-03-21 02:00:12   8m 32s    45,231   0        clean
uploads-hourly    2026-03-21 10:00:05   45s       1,247    1        threats found
tmp-4h            2026-03-21 10:00:08   2m 12s    3,891    0        clean
full-weekly       2026-03-16 03:00:00   1h 22m    892,451  3        threats found
```

Подробный статус конкретного задания:

```bash
sd schedule status home-daily
```

```
Job: home-daily
  Path:           /home
  Frequency:      daily (every 24h)
  Preferred Time: 02:00
  Auto-Quarantine: no
  Recursive:      yes
  Excludes:       (none)

  Last Run:       2026-03-21 02:00:12 UTC
  Duration:       8 minutes 32 seconds
  Files Scanned:  45,231
  Threats Found:  0
  Result:         Clean

  Next Run:       2026-03-22 02:00 UTC
  Total Runs:     47
  Total Threats:  3 (across all runs)
```

### Удаление запланированных сканирований

```bash
# Удалить по имени
sd schedule remove home-daily

# Удалить все запланированные сканирования
sd schedule remove --all
```

### Запуск сканирования вручную

Запустить запланированное задание немедленно, не ожидая следующего интервала:

```bash
sd schedule run home-daily
```

Это выполняет сканирование со всеми настроенными параметрами (карантин, исключения, уведомления) и обновляет временную метку последнего запуска задания.

### Как работает планирование

SD использует внутренний планировщик, а не системный cron. Планировщик работает как часть процесса демона:

```
sd daemon start
  └── Поток планировщика
        ├── Проверка интервалов заданий каждые 60 секунд
        ├── Запуск заданий сканирования по истечении интервала
        ├── Сериализация результатов в ~/.sd/schedule/
        └── Отправка уведомлений по завершении
```

::: warning
Запланированные сканирования выполняются только когда демон активен. Если демон остановлен, пропущенные сканирования будут выполнены при следующем запуске демона. Используйте `sd daemon start` для обеспечения непрерывного планирования.
:::

### Файл конфигурации

Запланированные задания сохраняются в `~/.sd/schedule.json` и также могут быть определены в `config.toml`:

```toml
[[schedule]]
name = "home-daily"
path = "/home"
frequency = "daily"
time = "02:00"
recursive = true
auto_quarantine = false
notify = true

[[schedule]]
name = "uploads-hourly"
path = "/var/www/uploads"
frequency = "hourly"
recursive = true
auto_quarantine = true
notify = true
exclude = ["*.tmp", "*.log"]

[[schedule]]
name = "full-weekly"
path = "/"
frequency = "weekly"
day = "sunday"
time = "03:00"
recursive = true
auto_quarantine = false
notify = true
exclude = ["*.iso", "*.vmdk", "/proc/*", "/sys/*", "/dev/*"]
```

### Отчёты о сканировании

Каждое запланированное сканирование генерирует отчёт, сохраняемый в `~/.sd/reports/`:

```bash
# Просмотреть последний отчёт для задания
sd schedule report home-daily

# Экспортировать отчёт в формате JSON
sd schedule report home-daily --json > report.json

# Список всех отчётов
sd schedule report --list
```

::: tip
Объедините запланированные сканирования с email-оповещениями для получения автоматических отчётов. Настройте `scan_completed` в событиях email для получения сводки после каждого запланированного сканирования.
:::

### Следующие шаги

- [Вебхук-оповещения](#webhook) — получать уведомления когда запланированные сканирования находят угрозы
- [Email-оповещения](#email) — email-отчёты о запланированных сканированиях
- [Демон](/ru/sd/realtime/#daemon) — необходим для выполнения запланированных сканирований
- [Реагирование на угрозы](/ru/sd/quarantine/#remediation) — настройка действий при обнаружении угроз
