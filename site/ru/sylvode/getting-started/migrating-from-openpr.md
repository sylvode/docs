---
title: Миграция с OpenPR
description: Раньше Sylvode назывался OpenPR. На этой странице перечислены все переименованные имена, имена, оставшиеся без изменений, предупреждения об устаревании, правила разрешения конфликтов и последовательность обновления.
---

# Миграция с OpenPR

Раньше Sylvode назывался **OpenPR**. Продукт, его инструмент командной строки, файлы конфигурации, переменные compose, URI ресурсов MCP, архивы релизов, заголовки протокола и сопутствующий webhook-сервис теперь носят имя Sylvode. Ваши данные никуда не переносятся: REST API, имена инструментов MCP, объекты базы данных и ABI плагинов сохраняют свои прежние идентификаторы, и переименовывать базу данных или каталог данных не требуется.

## Период совместимости

- Каждое старое имя из перечисленных ниже **продолжает работать на протяжении всей линейки 1.x** и проходит по тому же пути кода, что и его новое имя.
- Начиная с **v1.0**, использование старого имени выдаёт **предупреждение об устаревании**, в котором указаны старое имя, его замена и самая ранняя версия удаления.
- Старые имена будут удалены **не раньше v2.0** и только после отдельного принятого решения об удалении. v1.0 ничего не удаляет.

Где появляется предупреждение:

| Используемое старое имя | Где | Текст предупреждения |
|---|---|---|
| `mcp-server <command>` для любой команды, кроме `serve` | stderr, один раз на процесс | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | нигде | Имя исполняемого файла сервера — стабильная метка сервиса, и оно не вызывает предупреждения ни на одном транспорте. |
| `config/openpr.toml`, найденный при обнаружении по умолчанию | одна строка лога уровня `warn` на процесс в `api`, `worker`, `mcp-server` и `sylvode` | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `config/openpr.compose.toml` или `config/openpr.compose.mcp.toml`, выбранный `scripts/start.sh` | stderr, один раз на файл за запуск | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| Переменная compose `OPENPR_*` или `MCP_SERVER_PORT`, прочитанная `scripts/start.sh` | stderr, один раз на переменную за запуск | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| URI ресурса MCP `openpr://` | результат `resources/read` | `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}` рядом с `_meta.canonical_uri`, на каждом транспорте |

Примеры текстов показывают одну команду, файл или переменную; в реальной строке указано то имя, которое использовали вы. В предупреждении CLI появляются только имена подкоманд, но никогда значения аргументов. Явное `--config config/openpr.toml` не вызывает предупреждения. Чтение через `sylvode://` не содержит `_meta.deprecation`, тело ресурса не меняется, а эндпоинты списков возвращают только URI `sylvode://`.

Предупреждение никогда не меняет стандартный вывод или код выхода, а сбой вывода предупреждения никогда не приводит к сбою команды.

## Что переименовано

### Точки входа продукта

| Старое имя | Новое имя |
|---|---|
| `mcp-server` в роли CLI (`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | `sylvode` с теми же командами; стандартный вывод и коды выхода одинаковы под обоими именами |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml` (обнаружение по умолчанию) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` (переменные compose) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| URI ресурсов MCP `openpr://` | `sylvode://` |
| Архивы релизов `openpr-<target>` | `sylvode-<target>` (архив `openpr-<target>` содержит те же бинарные файлы) |
| Репозиторий `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`; GitHub перенаправляет старый URL для клонирования, fetch и веб-ссылок, поэтому существующие клоны продолжают работать. Выполните `git remote set-url origin https://github.com/sylvode/sylvode.git`, чтобы перевести клон на новый URL |

Перечисленные выше переменные compose читают только `docker compose` и `scripts/start.sh`: `api`, `worker` и `mcp-server` вообще не читают переменные окружения и берут все настройки из файла конфигурации TOML. Настройки приложения, которые более старые релизы брали из переменных окружения, например URL базы данных, секрет JWT, а также URL API, токен бота и рабочее пространство MCP-сервера, теперь являются ключами этого файла; см. [Справочник конфигурации](../configuration/).

Команды Flow (`features`, `objects`, `collections`, `records`, `collab`, `deliveries`) существуют только в `sylvode`, а `serve` — только в `mcp-server`.

### Webhook-сервис

| Старое имя | Новое имя |
|---|---|
| Отображаемое имя OpenPR Webhook | Sylvode Webhook |
| Исполняемый файл `openpr-webhook` | `sylvode-webhook` |
| Образ `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook` (тот же дайджест) |
| Архив `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| Входящий заголовок подписи `X-OpenPR-Signature` | `X-Sylvode-Signature` (или `X-Webhook-Signature`) |
| Переменная окружения `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| Цель `RUST_LOG` `openpr_webhook` | `sylvode_webhook` |
| Служба `openpr-webhook.service` / launch agent `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

Каждое устаревшее имя webhook при использовании выводит одну строку об устаревании в stderr на процесс. Подробности см. в разделе [Sylvode Webhook](/ru/sylvode-webhook/).

### Заголовки протокола

| Поверхность | Новый идентификатор | Совместимость |
|---|---|---|
| Заголовки атрибуции MCP-to-API | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | `mcp-server` на протяжении всей линейки 1.x также отправляет `X-OpenPR-MCP-Tool` и `X-OpenPR-MCP-Surface` с теми же значениями, поэтому новый `mcp-server` корректно выполняет атрибуцию и со старым API; API принимает любой из наборов по отдельности. |
| Заголовки скачивания пакета вложений | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | API также возвращает `X-OpenPR-Attachment-Count` и `X-OpenPR-Attachment-File-Count` с теми же значениями. |
| `User-Agent` исходящих webhook | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | Старый токен остаётся в части комментария. См. [изменение поведения](#user-agent) ниже. |

## Что остаётся без изменений

Это стабильные идентификаторы. Они не переименовываются, и удалять их не планируется:

- Префикс REST API `/api/v1` и идентификаторы его схемы
- Имена инструментов MCP и их входные и выходные схемы
- Имена базы данных, ролей, таблиц и столбцов и история миграций, например база данных и роль `openpr`
- ABI плагинов: `openpr_alloc`, `openpr_invoke`, `openpr_plugin_abi_version` и `openpr-plugin-v1.wit`
- Префикс токена бота `opr_`
- Метки сервисов compose `api`, `worker`, `mcp-server` и `frontend`, а также имя сети compose `openpr-network`
- Исполняемый файл сервиса `mcp-server serve`
- `OPENPR_TEST_DATABASE_URL`, переменная для разработки и CI
- Репозиторий webhook `https://github.com/sylvode/sylvode`

## Правила разрешения конфликтов

Когда старые и новые входные данные расходятся, Sylvode отказывается гадать:

- **Присутствуют оба файла конфигурации.** Если существуют и `config/sylvode.toml`, и `config/openpr.toml`, запуск завершается ошибкой. Пока вы храните оба, передавайте `--config <path>`, чтобы явно выбрать один.
- **Конфликтующие переменные compose.** Если переменная `SYLVODE_*` и её старый аналог заданы с разными значениями, `scripts/start.sh` останавливается с ошибкой. Одинаковые значения допускаются.
- **Конфликтующие заголовки атрибуции.** Если канонический и устаревший заголовок одного поля или повторные вхождения любого из них содержат разные значения, API отклоняет запрос с кодом конверта `401`, а не выбирает одно из них.
- **Конфликтующие заголовки подписи webhook.** Sylvode Webhook отклоняет запрос с `401`, если его заголовки подписи содержат разные подписи, даже если одна из них действительна.
- **Конфликтующие переменные безопасного режима.** Sylvode Webhook отказывается запускаться, если `SYLVODE_WEBHOOK_SAFE_MODE` и `OPENPR_WEBHOOK_SAFE_MODE` расходятся.

## Изменение поведения: User-Agent webhook {#user-agent}

Заголовок `User-Agent` может содержать только одно значение, поэтому его нельзя отправить под обоими именами. Исходящие webhook теперь отправляют:

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

`request_headers`, сохраняемые с каждой записью доставки, содержат то же значение.

- Приёмники, которые ищут `OpenPR-Webhook/1.0` **в любом месте** заголовка, продолжают работать.
- Приёмники, которые сравнивают заголовок **точно** с `OpenPR-Webhook/1.0` или проверяют, что он **начинается с** `OpenPR-Webhook/`, перестают находить совпадение. Обновите их, чтобы они принимали `Sylvode-Webhook/`, до обновления отправителя.

## Последовательность обновления

1. Создайте резервную копию базы данных и существующей конфигурации.
2. Установите новые бинарные файлы. Существующие вызовы `mcp-server` и старый файл конфигурации продолжают работать; теперь они выводят описанные выше предупреждения об устаревании.
3. Замените `mcp-server <command>` на `sylvode <command>` в скриптах. Вывод и коды выхода одинаковы.
4. Скопируйте старую конфигурацию под именем файла Sylvode (например, `config/openpr.toml` в `config/sylvode.toml`), сравните оба файла, затем удалите или заархивируйте старый файл, прежде чем полагаться на обнаружение по умолчанию.
5. Перенесите переменные compose на имена `SYLVODE_*`, не задавая конфликтующих значений. Переименовывать каталог данных или базу данных не требуется.
6. Обновите приёмники webhook, которые сопоставляют `User-Agent` точно или по префиксу.
7. Читайте ресурсы MCP через URI `sylvode://`.

Откат на предыдущий релиз безопасен: он сохраняет все старые имена и игнорирует новые заголовки, предупреждения и `_meta.deprecation`.
