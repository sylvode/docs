---
title: Справочник CLI
description: Инструмент командной строки sylvode -- команды Flow и команды рабочего пространства, глобальные параметры, конфигурация, форматы вывода и коды выхода -- а также устаревшие имена CLI mcp-server.
---
# Справочник CLI

`sylvode` — инструмент командной строки Sylvode. Он содержит два семейства команд:

- **Команды Flow** -- `features`, `objects`, `collections`, `records`, `collab`, `deliveries` -- для объектов Flow, коллекций (Collections), записей и диагностики совместной работы.
- **Команды рабочего пространства** -- `projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools` -- для проектов, задач и остальной части рабочего пространства.

Каждая команда подключается к работающему Sylvode API; CLI не хранит локального состояния. У `sylvode` нет команды `serve`: MCP-сервер запускается командой `mcp-server serve` (см. [MCP-сервер](/ru/sylvode/mcp-server/)).

## Установка

`sylvode` — бинарный файл пакета `mcp-server` в репозитории Sylvode:

```bash
cargo build --release -p mcp-server --bin sylvode
# -> target/release/sylvode
```

`cargo build --workspace --release` собирает его вместе с остальными бинарными файлами.

## Конфигурация

`sylvode` читает раздел `[mcp]` файла конфигурации Sylvode и не использует переменные окружения:

```toml
[mcp]
api_url = "http://localhost:8081"        # default: http://localhost:8081
bot_token = "opr_your_token_here"        # required: the CLI always acts as this bot
workspace_id = "your-workspace-uuid"     # required
```

Файл — `config/sylvode.toml` относительно рабочего каталога, если `--config` не указывает другой. Если нового файла нет, используется устаревший `config/openpr.toml` с предупреждением об устаревании в stderr; если существуют оба, команда завершается ошибкой, пока `--config` не выберет один из них.

CLI предъявляет свой токен через транспорт `cli`, а токен бота работает только на той транспортной поверхности, для которой он был создан. Создайте токен через `POST /api/v1/workspaces/{workspace_id}/bots` с `"transport_surface": "cli"`; см. [Токены ботов](/ru/sylvode/workspace/#bot-tokens).

## Глобальные параметры

| Параметр | Описание | По умолчанию |
|----------|----------|--------------|
| `--config <PATH>` | Файл конфигурации | `config/sylvode.toml` (запасной вариант — устаревший `config/openpr.toml`) |
| `--format <FORMAT>` | `json` (стабильный машинный контракт) или `table` (отображение для человека) | `json` |
| `--api-url <API_URL>` | Переопределяет `mcp.api_url` | -- |
| `--bot-token <BOT_TOKEN>` | Переопределяет `mcp.bot_token` | -- |

Команды рабочего пространства также принимают `--workspace-id <WORKSPACE_ID>`, который переопределяет `mcp.workspace_id`. Для токена предпочтителен файл конфигурации: значение, переданное в `argv`, могут прочитать другие локальные процессы.

Запустите `sylvode <COMMAND> --help`, чтобы увидеть параметры команды. У `sylvode` нет параметра `--version`.

## Вывод и коды выхода

Два семейства следуют разным соглашениям о выводе:

| | Команды Flow | Команды рабочего пространства |
|---|---|---|
| Вывод `--format json` | Компактный конверт `sylvode.cli.v1` с `schema_version`, `ok`, `command`, `data` или `error` и `request_id` | Текст инструмента в том виде, в каком его возвращает слой инструментов MCP (отформатированный конверт API), без обёртки `sylvode.cli.v1` |
| Сбой | Конверт сбоя в stdout | Сообщение в stderr, stdout пуст |
| Коды выхода | Полная таблица ниже | `0` успех, `1` сбой, `2` недопустимые аргументы |
| Выбор рабочего пространства | `--workspace <ID>` у отдельных команд, где он нужен | Глобальный `--workspace-id`, по умолчанию `mcp.workspace_id` |
| Путь запроса | Напрямую в REST API | Через слой инструментов MCP, включая его проверки политик проекта и аудит инструментов |

Успех и сбой команды Flow выглядят так:

```json
{"schema_version":"sylvode.cli.v1","ok":true,"command":"objects.get","data":{},"request_id":"uuid"}
{"schema_version":"sylvode.cli.v1","ok":false,"command":"objects.get","error":{"code":"not_found","message":"...","recoverable":false,"details":{}},"request_id":"uuid"}
```

Коды выхода команд Flow:

| Код | Значение |
|----:|----------|
| 0 | Успех |
| 2 | Недопустимые локальные аргументы, JSON или файл; запрос не отправлялся |
| 3 | Не аутентифицирован |
| 4 | Запрещено, либо функция или политика отключена |
| 5 | Не найдено |
| 6 | Устаревшее или конфликтующее состояние; прочитайте заново и повторите |
| 7 | Недопустимый протокол или удалённая полезная нагрузка |
| 8 | Ограничение квоты, частоты, размера или сложности |
| 9 | Временный сбой (освобождение, сеть, конкуренция); можно безопасно повторить |
| 10 | Команда проверки или целостности выполнилась и обнаружила несоответствие |
| 11 | Окончательный отказ на стороне сервера; повтор не поможет |

## Команды рабочего пространства

| Команда | Синтаксис |
|---------|-----------|
| `projects list` | Список всех проектов рабочего пространства |
| `projects get <ID>` | Получить проект по UUID |
| `projects create --key <KEY> --name <NAME> [--description <TEXT>]` | Создать проект. Ключ может содержать только заглавные буквы и цифры |
| `work-items list --project <PROJECT> [--state <STATE>]` | Список рабочих элементов проекта |
| `work-items get <ID>` | Получить рабочий элемент по UUID или идентификатору (например, `PRX-42`) |
| `work-items create --project <PROJECT> --title <TITLE> [--state <STATE>] [--priority <PRIORITY>] [--description <TEXT>]` | Создать рабочий элемент. `--state` по умолчанию `backlog`, `--priority` — `medium` |
| `work-items search --query <QUERY>` | Поиск рабочих элементов |
| `work-items update <ID> [--state <STATE>] [--priority <PRIORITY>] [--title <TITLE>]` | Обновить рабочий элемент |
| `comments list --work-item <WORK_ITEM>` | Список комментариев к рабочему элементу |
| `comments create --work-item <WORK_ITEM> --content <CONTENT>` | Создать комментарий |
| `labels list [--project <PROJECT>]` | Список меток рабочего пространства или меток одного проекта |
| `sprints list --project <PROJECT>` | Список спринтов проекта |
| `search <QUERY>` | Глобальный поиск по рабочему пространству |
| `files upload --file <FILE>` | Загрузить файл с диска |
| `operation-logs list [--bot-id <ID>] [--tool-name <NAME>] [--outcome <OUTCOME>] [--cursor <CURSOR>] [--limit <N>]` | Список записей операций ботов, содержащих только метаданные, начиная с новейших (`--limit` по умолчанию 50) |
| `tools call --name <NAME> [--args-json <JSON>]` | Вызвать любой инструмент MCP по имени с JSON-объектом аргументов (по умолчанию `{}`) |

`tools call` даёт доступ к любому инструменту MCP, поэтому покрывает всё, для чего нет отдельной подкоманды. Он проходит ту же проверку схемы, политику и аудит, что и любой другой вызов инструмента.

```bash
sylvode projects list --format table
sylvode projects create --key API --name "Backend API"
sylvode work-items create --project <project-uuid> --title "Fix login" --priority high
sylvode work-items get API-42
sylvode comments create --work-item <work-item-uuid> --content "Fixed in commit abc123"
sylvode files upload --file ./report.pdf
sylvode operation-logs list --outcome error --limit 50
sylvode tools call --name forms.list --args-json '{"project_id":"<project-uuid>"}'
```

## Команды Flow

Команды, изменяющие состояние, требуют обязательного `--idempotency-key`; повтор команды с тем же ключом воспроизводит исходный результат, а не применяет её дважды.

| Команда | Синтаксис |
|---------|-----------|
| `features flow get` | `--workspace <ID>`; прочитать `flow_enabled`, `default_member_level` и `authz_epoch` |
| `features flow set` | `--workspace <ID> [--enabled <BOOL>] [--default-member-level <LEVEL>] --idempotency-key <K>`; только администратор рабочего пространства |
| `objects create` | `--workspace <ID> [--project <ID>] --type <TYPE> --title <TITLE> [--parent <ID>] [--embed-page <ID>] [--schema-file <FILE>] --idempotency-key <K>`; создать страницу, навигатор или коллекцию |
| `objects get <ID>` | `[--at-seq <N>] [--render semantic-json\|markdown]` |
| `objects query` | `--workspace <ID> [--project <ID>] [--unprojected] [--type <TYPE>] [--query <Q>] [--cursor <C>] [--limit <N>]` |
| `objects history <ID>` | `[--before-seq <N>] [--limit <N>]` |
| `objects patch <ID>` | `--patch-file <FILE> [--expected-frontier <F>] --idempotency-key <K>` |
| `objects move <ID>` | `--parent <ID> [--after <ID>] [--expected-target-frontier <F>] [--confirm-self-lockout] --idempotency-key <K>` |
| `objects grants get <ID>` / `objects grants set <ID>` | `set`: `--grant <KIND:ID=LEVEL>...` `[--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects inheritance set <ID>` | `--inherit <BOOL> [--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects link <SOURCE> <TARGET>` / `objects unlink <SOURCE>` | `link`: `--kind <TYPE>`; `unlink`: `--relation <ID>`; оба `--idempotency-key <K>` |
| `objects reference <SOURCE>` / `objects unreference <SOURCE>` | `reference`: `--target-type <TYPE> --target <ID> [--display-file <FILE>]`; `unreference`: `--reference <ID>`; оба `--idempotency-key <K>` |
| `objects convert-preview <SOURCE>` | `--frontier <F> --to <TYPE> --mapping <FILE> --idempotency-key <K>` |
| `objects convert-commit` | `--preview <ID> --frontier <F> --schema-version <N> [--confirm] --idempotency-key <K>` |
| `objects convert-status <JOB>` / `objects convert-retry <JOB>` | `convert-retry`: `[--confirm] --idempotency-key <K>` |
| `objects diff <ID>` | `--from <SEQ> --to <SEQ> [--render semantic-json\|markdown]` |
| `objects relations <ID>` | `[--direction outgoing\|incoming\|both] [--kind <TYPE>] [--cursor <C>] [--limit <N>]` |
| `objects search` | `--workspace <ID> [--project <ID>] [--unprojected] --query <Q> [--type <TYPE>] [--freshness allow-stale\|require-current] [--cursor <C>] [--limit <N>]` |
| `objects export <ID>` | `--render <RENDER> [--at-seq <N>] [--wait] --idempotency-key <K>` |
| `collections describe <ID>` / `collections query <ID>` | `query`: `--query-file <FILE> [--cursor <C>]` |
| `records create` / `records patch <ID>` | `create`: `--collection <ID>`; оба `--values-file <FILE> [--body <BODY>] --idempotency-key <K>` |
| `collab status` | `--workspace <ID>`; сводки о состоянии рабочего пространства, задержке и целостности |
| `collab inspect <ID>` | Метаданные документа одного объекта; никогда не сырые байты |
| `collab verify <ID>` | `[--deep] [--expected-head <N>]` |
| `collab projection-lag` | `--workspace <ID> [--project <ID>] [--cursor <C>] [--limit <N>]` |
| `collab compact <ID>` / `collab rebuild-projection <ID>` | `--dry-run` или `--execute`, `--expected-head <N> [--confirm <ID>] --idempotency-key <K>` |
| `collab export <ID>` | `--idempotency-key <K>`; пакет одного объекта вместе с историей |
| `collab export-workspace` | `--workspace <ID> [--include-history] --idempotency-key <K>` |
| `collab import-preview` | `--workspace <ID> --package <FILE> --mapping <FILE> --idempotency-key <K>` |
| `collab import-commit` | `--workspace <ID> --import <ID> --package-hash <H> --mapping-hash <H> --conflict-policy <P> [--confirm] --idempotency-key <K>` |
| `collab import-status` | `--workspace <ID> --import <ID> [--wait]` |
| `deliveries replay` | `--workspace <ID> --mode <MODE> --from <TIME> --to <TIME> [--event-type <E>] [--subscriber <S>] --dry-run\|--execute [--confirm] --idempotency-key <K>` |

Вывод `--help` каждой команды — авторитетный список её аргументов.

## Устаревший CLI `mcp-server`

Исполняемый файл `mcp-server` по-прежнему принимает девять команд рабочего пространства -- с теми же определениями команд и обработчиками, что и `sylvode`, с побайтно идентичным стандартным выводом и кодами выхода -- и выводит одну строку об устаревании в stderr на процесс:

```
warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)
```

`mcp-server serve` не выдаёт предупреждения. Команды Flow существуют только в `sylvode`. Устаревшие имена CLI не будут удалены до Sylvode v2.0; см. [Миграция с OpenPR](/ru/sylvode/getting-started/installation#migrating-from-openpr).

## Пример использования в скриптах

```bash
# Machine-readable output for jq
sylvode work-items list --project <project-uuid> --state in_progress --format json

# A Flow command reports failures in its envelope and exit code
sylvode objects get <object-uuid>
echo "exit code: $?"
```

## См. также

- [MCP-сервер](/ru/sylvode/mcp-server/) -- Инструменты MCP, которые вызывают команды рабочего пространства
- [Конфигурация](/ru/sylvode/configuration/) -- Раздел `[mcp]`
- [Справочник API](/ru/sylvode/api/) -- REST API
