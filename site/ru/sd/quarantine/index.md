---
title: Управление карантином
description: "Управление угрозами в карантине с помощью зашифрованного хранилища AES-256-GCM, восстановление файлов и просмотр статистики карантина."
---
# Управление карантином

Когда SD обнаруживает угрозу, он может изолировать файл в зашифрованном хранилище карантина. Файлы в карантине шифруются с помощью AES-256-GCM, переименовываются и перемещаются в защищённый каталог, откуда их нельзя случайно выполнить. Все исходные метаданные сохраняются для криминалистического анализа.

## Принцип работы карантина

```
Обнаружена угроза
  1. Генерация случайного ключа AES-256-GCM
  2. Шифрование содержимого файла
  3. Сохранение зашифрованного блоба в vault.bin
  4. Сохранение метаданных (исходный путь, хеш, информация об обнаружении) в JSON
  5. Удаление исходного файла с диска
  6. Журналирование события карантина
```

Хранилище карантина хранится в `~/.sd/quarantine/`:

```
~/.sd/quarantine/
  vault.bin                    # Зашифрованное хранилище файлов (только дополнение)
  index.json                   # Индекс карантина с метаданными
  entries/
    a1b2c3d4.json             # Метаданные каждой записи
    e5f6g7h8.json
```

Каждая запись карантина содержит:

```json
{
  "id": "a1b2c3d4",
  "original_path": "/tmp/payload.exe",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
  "file_size": 245760,
  "detection": {
    "engine": "yara",
    "rule": "Win_Trojan_AgentTesla",
    "severity": "malicious"
  },
  "quarantined_at": "2026-03-21T10:15:32Z",
  "vault_offset": 1048576,
  "vault_length": 245792
}
```

::: tip
Хранилище карантина использует аутентифицированное шифрование (AES-256-GCM). Это предотвращает как случайное выполнение вредоносных программ из карантина, так и подделку улик.
:::

## Список файлов в карантине

```bash
sd quarantine list [OPTIONS]
```

| Флаг | Сокр. | По умолчанию | Описание |
|------|-------|-------------|----------|
| `--json` | | `false` | Вывод в формате JSON |
| `--sort` | `-s` | `date` | Сортировка по: `date`, `name`, `size`, `severity` |
| `--filter` | `-f` | | Фильтр по серьёзности: `malicious`, `suspicious` |
| `--limit` | `-n` | все | Максимальное количество отображаемых записей |

### Пример

```bash
sd quarantine list
```

```
Quarantine Vault (4 entries, 1.2 MB)

ID        Date                 Size     Severity   Detection              Original Path
a1b2c3d4  2026-03-21 10:15:32  240 KB   malicious  Win_Trojan_AgentTesla  /tmp/payload.exe
e5f6g7h8  2026-03-20 14:22:01  512 KB   malicious  Ransom_LockBit3       /home/user/doc.pdf.lockbit
c9d0e1f2  2026-03-19 09:45:18  32 KB    suspicious  Suspicious_Script     /var/www/upload/shell.php
b3a4c5d6  2026-03-18 16:30:55  384 KB   malicious  SHA256_Match          /tmp/dropper.bin
```

## Восстановление файлов

Восстановление файла из карантина в исходное расположение или указанный путь:

```bash
sd quarantine restore <ID> [OPTIONS]
```

| Флаг | Сокр. | По умолчанию | Описание |
|------|-------|-------------|----------|
| `--to` | `-t` | исходный путь | Восстановить по другому расположению |
| `--force` | `-f` | `false` | Перезаписать, если назначение существует |

::: warning
Восстановление файла из карантина возвращает заведомо вредоносный или подозрительный файл на диск. Восстанавливайте файлы только если вы подтвердили их как ложные срабатывания или нуждаетесь в них для анализа в изолированной среде.
:::

### Примеры

```bash
# Восстановить в исходное расположение
sd quarantine restore a1b2c3d4

# Восстановить в конкретный каталог для анализа
sd quarantine restore a1b2c3d4 --to /tmp/analysis/

# Принудительная перезапись при существовании файла в назначении
sd quarantine restore a1b2c3d4 --to /tmp/analysis/ --force
```

## Удаление файлов из карантина

Безвозвратное удаление записей карантина:

```bash
# Удалить одну запись
sd quarantine delete <ID>

# Удалить все записи
sd quarantine delete-all

# Удалить записи старше 30 дней
sd quarantine delete --older-than 30d

# Удалить все записи с конкретной серьёзностью
sd quarantine delete --filter malicious
```

При удалении зашифрованные данные перезаписываются нулями перед удалением из хранилища.

::: warning
Удаление необратимо. Зашифрованные данные файла и метаданные невосстановимы после удаления. Рассмотрите экспорт записей для архивирования перед удалением.
:::

## Статистика карантина

Просмотр агрегированной статистики хранилища карантина:

```bash
sd quarantine stats
```

```
Quarantine Statistics
  Total entries:       47
  Total size:          28.4 MB (encrypted)
  Oldest entry:        2026-02-15
  Newest entry:        2026-03-21

  By severity:
    Malicious:         31 (65.9%)
    Suspicious:        16 (34.1%)

  By detection engine:
    YARA rules:        22 (46.8%)
    Hash match:        15 (31.9%)
    Heuristic:          7 (14.9%)
    Ransomware:         3 (6.4%)

  Top detections:
    Win_Trojan_Agent    8 entries
    Ransom_LockBit3     5 entries
    SHA256_Match        5 entries
    Suspicious_Script   4 entries
```

## Автоматический карантин

Включение автоматического карантина при сканировании или мониторинге:

```bash
# Сканирование с автокарантином
sd scan /tmp --auto-quarantine

# Мониторинг с автокарантином
sd monitor --auto-quarantine /home /tmp

# Демон с автокарантином
sd daemon start --auto-quarantine
```

Или установите как политику по умолчанию:

```toml
[policy]
on_malicious = "quarantine"
on_suspicious = "report"
```

## Экспорт данных карантина

Экспорт метаданных карантина для отчётности или интеграции с SIEM:

```bash
# Экспортировать все метаданные в JSON
sd quarantine list --json > quarantine_report.json

# Экспортировать статистику в JSON
sd quarantine stats --json > quarantine_stats.json
```

## Следующие шаги

- [Реагирование на угрозы](#remediation) — настройка политик реагирования помимо карантина
- [Мониторинг файлов](/ru/sd/realtime/#monitor) — защита в реальном времени с автокарантином
- [Вебхук-оповещения](/ru/sd/alerts/#webhook) — получение уведомлений при помещении файлов в карантин
- [Разведка угроз](/ru/sd/signatures/) — обзор базы данных сигнатур

---

## Реагирование на угрозы {#remediation}

Движок устранения угроз SD обеспечивает автоматизированное реагирование на угрозы, выходящее за рамки простого обнаружения. При выявлении угрозы движок может принимать постепенные меры — от ведения журнала до полной сетевой изоляции — в зависимости от настроенной политики.

### Типы реагирования

| Действие | Описание | Обратимо | Требует root |
|----------|---------|----------|-------------|
| **Report** | Записать обнаружение и продолжить. Никаких действий с файлом. | Н/П | Нет |
| **Quarantine** | Зашифровать и переместить файл в хранилище карантина. | Да | Нет |
| **Block** | Запретить доступ/выполнение файла через fanotify (только Linux, только реальное время). | Да | Да |
| **Kill** | Завершить процесс, создавший или использующий вредоносный файл. | Нет | Да |
| **Clean** | Удалить вредоносное содержимое из файла, сохранив оригинал (например, удаление макросов из документов Office). | Частично | Нет |
| **Delete** | Безвозвратно удалить вредоносный файл с диска. | Нет | Нет |
| **Isolate** | Заблокировать весь сетевой доступ для машины с помощью правил брандмауэра. | Да | Да |
| **Blocklist** | Добавить хеш файла в локальный список блокировок для будущих сканирований. | Да | Нет |

### Настройка политики

#### Использование команд sd policy

```bash
# Показать текущую политику
sd policy show

# Установить политику для вредоносных обнаружений
sd policy set on_malicious quarantine

# Установить политику для подозрительных обнаружений
sd policy set on_suspicious report

# Сбросить до значений по умолчанию
sd policy reset
```

#### Пример вывода

```bash
sd policy show
```

```
Threat Response Policy
  on_malicious:    quarantine
  on_suspicious:   report
  blocklist_auto:  true
  notify_webhook:  true
  notify_email:    false
  clean_persistence: true
  network_isolate:   false
```

#### Файл конфигурации

Установка политик в `~/.sd/config.toml`:

```toml
[policy]
on_malicious = "quarantine"     # report | quarantine | block | kill | clean | delete
on_suspicious = "report"        # report | quarantine | block
blocklist_auto = true           # автоматически добавлять вредоносные хеши в локальный список блокировок
clean_persistence = true        # удалять механизмы persistence при вредоносном обнаружении
network_isolate = false         # включить сетевую изоляцию для критических угроз

[policy.notify]
webhook = true
email = false

[policy.escalation]
# Эскалировать до более сильного действия при повторном появлении той же угрозы
enabled = true
max_reappearances = 3
escalate_to = "delete"
```

::: tip
Политики `on_malicious` и `on_suspicious` принимают разные наборы действий. Деструктивные действия, такие как `kill` и `delete`, доступны только для `on_malicious`.
:::

### Очистка механизмов persistence

Когда `clean_persistence` включён, SD сканирует и удаляет механизмы persistence, которые могут быть установлены вредоносными программами. Это выполняется автоматически после помещения угрозы в карантин или её удаления.

#### Точки persistence Linux

| Расположение | Техника | Действие по очистке |
|------------|---------|-------------------|
| `/etc/cron.d/`, `/var/spool/cron/` | Cron-задания | Удалить вредоносные записи cron |
| `/etc/systemd/system/` | Сервисы systemd | Отключить и удалить вредоносные юниты |
| `~/.config/systemd/user/` | Пользовательские сервисы systemd | Отключить и удалить |
| `~/.bashrc`, `~/.profile` | Внедрение в RC оболочки | Удалить внедрённые строки |
| `~/.ssh/authorized_keys` | Ключи SSH-бэкдора | Удалить несанкционированные ключи |
| `/etc/ld.so.preload` | Перехват LD_PRELOAD | Удалить вредоносные записи preload |
| `/etc/init.d/` | Сценарии инициализации SysV | Удалить вредоносные сценарии |

#### Точки persistence macOS

| Расположение | Техника | Действие по очистке |
|------------|---------|-------------------|
| `~/Library/LaunchAgents/` | Плисты LaunchAgent | Выгрузить и удалить |
| `/Library/LaunchDaemons/` | Плисты LaunchDaemon | Выгрузить и удалить |
| `~/Library/Application Support/` | Элементы входа | Удалить вредоносные элементы |
| `/Library/StartupItems/` | Элементы запуска | Удалить |
| `~/.zshrc`, `~/.bash_profile` | Внедрение в RC оболочки | Удалить внедрённые строки |
| Keychain | Злоупотребление Keychain | Оповещение (без автоочистки) |

#### Точки persistence Windows

| Расположение | Техника | Действие по очистке |
|------------|---------|-------------------|
| `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` | Ключи Run реестра | Удалить вредоносные значения |
| `HKLM\SYSTEM\CurrentControlSet\Services` | Вредоносные сервисы | Остановить, отключить и удалить |
| Папка `Startup` | Ярлыки запуска | Удалить вредоносные ярлыки |
| Планировщик заданий | Запланированные задачи | Удалить вредоносные задачи |
| Подписки WMI | Потребители событий WMI | Удалить вредоносные подписки |

::: warning
Очистка persistence изменяет системные файлы конфигурации и записи реестра. После каждой операции проверяйте журнал очистки в `~/.sd/remediation.log`, чтобы убедиться, что удалены только вредоносные записи.
:::

### Сетевая изоляция

Для критических угроз (активные программы-вымогатели, утечка данных) SD может изолировать машину от сети:

#### Linux (iptables)

```bash
# SD добавляет эти правила автоматически при изоляции
 iptables -I OUTPUT -j DROP
iptables -I INPUT -j DROP
iptables -I OUTPUT -d 127.0.0.1 -j ACCEPT
iptables -I INPUT -s 127.0.0.1 -j ACCEPT
```

#### macOS (pf)

```bash
# SD настраивает правила pf
echo "block all" | pfctl -f -
echo "pass on lo0" | pfctl -f -
pfctl -e
```

Снятие изоляции:

```bash
sd isolate lift
```

::: warning
Сетевая изоляция блокирует ВСЕ сетевые подключения, включая SSH. Убедитесь, что у вас есть физический или внеполосный консольный доступ перед включением автоматической сетевой изоляции.
:::

### Журнал устранения угроз

Все действия по устранению угроз записываются в `~/.sd/remediation.log`:

```json
{
  "timestamp": "2026-03-21T10:15:32Z",
  "threat_id": "a1b2c3d4",
  "file": "/tmp/payload.exe",
  "detection": "Win_Trojan_AgentTesla",
  "severity": "malicious",
  "actions_taken": [
    {"action": "quarantine", "status": "success"},
    {"action": "blocklist", "status": "success"},
    {"action": "clean_persistence", "status": "success", "items_removed": 2}
  ]
}
```

### Примеры

```bash
# Установить агрессивную политику для серверов
sd policy set on_malicious kill
sd policy set on_suspicious quarantine

# Установить консервативную политику для рабочих станций
sd policy set on_malicious quarantine
sd policy set on_suspicious report

# Сканирование с явным устранением
sd scan /tmp --on-malicious delete --on-suspicious quarantine

# Проверить и снять сетевую изоляцию
sd isolate status
sd isolate lift

# Просмотреть историю устранения
sd remediation log --last 50
sd remediation log --json > remediation_export.json
```

### Следующие шаги

- [Управление карантином](/ru/sd/quarantine/) — управление файлами в карантине
- [Защита от программ-вымогателей](/ru/sd/realtime/#ransomware) — специализированное реагирование на программы-вымогатели
- [Вебхук-оповещения](/ru/sd/alerts/#webhook) — уведомления о действиях по устранению
- [Email-оповещения](/ru/sd/alerts/#email) — email-уведомления об угрозах
