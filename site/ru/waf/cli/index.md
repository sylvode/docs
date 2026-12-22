---
title: Справочник команд CLI
description: "Полный справочник всех команд и подкоманд CLI WAF. Управление сервером, операции с правилами, интеграция CrowdSec и обнаружение ботов."
---
# Справочник команд CLI

Интерфейс командной строки `waf` предоставляет команды для управления сервером, операций с правилами, интеграции CrowdSec и обнаружения ботов.

## Глобальные параметры

| Флаг | По умолчанию | Описание |
|------|-------------|----------|
| `-c, --config <FILE>` | `configs/default.toml` | Путь к файлу конфигурации TOML |

```bash
waf -c /etc/waf/config.toml <COMMAND>
```

## Команды сервера

| Команда | Описание |
|---------|----------|
| `waf run` | Запустить reverse proxy + API управления (блокируется навсегда) |
| `waf migrate` | Выполнить только миграции базы данных |
| `waf seed-admin` | Создать пользователя admin по умолчанию (admin/admin) |

```bash
# Запустить сервер
waf -c configs/default.toml run

# Запустить миграции перед первым запуском
waf -c configs/default.toml migrate

# Создать пользователя admin
waf -c configs/default.toml seed-admin
```

::: tip
Для первоначальной настройки запустите `migrate` и `seed-admin` перед `run`. Последующие запуски требуют только `run` — миграции проверяются автоматически.
:::

## Управление правилами

Команды для управления правилами обнаружения. Все команды правил работают с настроенным каталогом правил.

| Команда | Описание |
|---------|----------|
| `waf rules list` | Список всех загруженных правил |
| `waf rules list --category <CAT>` | Фильтрация правил по категории |
| `waf rules list --source <SRC>` | Фильтрация правил по источнику |
| `waf rules info <RULE-ID>` | Подробная информация о правиле |
| `waf rules enable <RULE-ID>` | Включить отключённое правило |
| `waf rules disable <RULE-ID>` | Отключить правило |
| `waf rules reload` | Горячая перезагрузка всех правил с диска |
| `waf rules validate <PATH>` | Проверить файл правил на корректность |
| `waf rules import <PATH\|URL>` | Импортировать правила из файла или URL |
| `waf rules export [--format yaml]` | Экспортировать текущий набор правил |
| `waf rules update` | Получить последние правила из удалённых источников |
| `waf rules search <QUERY>` | Поиск правил по имени или описанию |
| `waf rules stats` | Отобразить статистику правил |

### Примеры

```bash
# Список всех правил SQL-инъекций
waf rules list --category sqli

# Список правил OWASP CRS
waf rules list --source owasp

# Подробная информация о конкретном правиле
waf rules info CRS-942100

# Отключить правило, вызывающее ложные срабатывания
waf rules disable CRS-942100

# Горячая перезагрузка после редактирования правил
waf rules reload

# Проверить пользовательские правила перед развёртыванием
waf rules validate rules/custom/myapp.yaml

# Импортировать правила из URL
waf rules import https://example.com/rules/custom.yaml

# Экспортировать все правила в формате YAML
waf rules export --format yaml > all-rules.yaml

# Просмотреть статистику
waf rules stats
```

## Управление источниками правил

Команды для управления удалёнными источниками правил.

| Команда | Описание |
|---------|----------|
| `waf sources list` | Список настроенных источников правил |
| `waf sources add <NAME> <URL>` | Добавить удалённый источник правил |
| `waf sources remove <NAME>` | Удалить источник правил |
| `waf sources update [NAME]` | Получить последнее из конкретного источника (или всех) |
| `waf sources sync` | Синхронизировать все удалённые источники |

### Примеры

```bash
# Список всех источников
waf sources list

# Добавить пользовательский источник
waf sources add my-rules https://example.com/rules/latest.yaml

# Синхронизировать все источники
waf sources sync

# Обновить конкретный источник
waf sources update owasp-crs
```

## Интеграция CrowdSec

Команды для управления интеграцией разведки угроз CrowdSec.

| Команда | Описание |
|---------|----------|
| `waf crowdsec status` | Показать статус интеграции CrowdSec |
| `waf crowdsec decisions` | Список активных решений от LAPI |
| `waf crowdsec test` | Проверить подключение к LAPI |
| `waf crowdsec setup` | Интерактивный мастер настройки CrowdSec |

### Примеры

```bash
# Проверить статус интеграции
waf crowdsec status

# Список активных решений block/captcha
waf crowdsec decisions

# Проверить подключение к CrowdSec LAPI
waf crowdsec test

# Запустить мастер настройки
waf crowdsec setup
```

## Обнаружение ботов

Команды для управления правилами обнаружения ботов.

| Команда | Описание |
|---------|----------|
| `waf bot list` | Список известных сигнатур ботов |
| `waf bot add <PATTERN> [--action ACTION]` | Добавить паттерн обнаружения ботов |
| `waf bot remove <PATTERN>` | Удалить паттерн обнаружения ботов |
| `waf bot test <USER-AGENT>` | Проверить user-agent по правилам ботов |

### Примеры

```bash
# Список всех сигнатур ботов
waf bot list

# Добавить новый паттерн бота
waf bot add "(?i)my-bad-bot" --action block

# Добавить паттерн бота только для журналирования
waf bot add "(?i)suspicious-crawler" --action log

# Проверить строку user-agent
waf bot test "Mozilla/5.0 (compatible; Googlebot/2.1)"

# Удалить паттерн бота
waf bot remove "(?i)my-bad-bot"
```

## Шаблоны использования

### Первоначальная настройка

```bash
# 1. Запустить миграции
waf -c configs/default.toml migrate

# 2. Создать пользователя admin
waf -c configs/default.toml seed-admin

# 3. Запустить сервер
waf -c configs/default.toml run
```

### Рабочий процесс обслуживания правил

```bash
# 1. Проверить наличие обновлений правил
waf rules update

# 2. Проверить после обновления
waf rules validate rules/

# 3. Просмотреть изменения
waf rules stats

# 4. Горячая перезагрузка
waf rules reload
```

### Настройка интеграции CrowdSec

```bash
# 1. Запустить мастер настройки
waf crowdsec setup

# 2. Проверить подключение
waf crowdsec test

# 3. Убедиться, что решения поступают
waf crowdsec decisions
```

## Следующие шаги

- [Быстрый старт](/ru/waf/getting-started/installation#quickstart) — начало работы с WAF
- [Движок правил](/ru/waf/rules/) — понимание конвейера обнаружения
- [Справочник конфигурации](/ru/waf/configuration/#reference) — все ключи конфигурации
