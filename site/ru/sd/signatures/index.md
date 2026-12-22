---
title: Обзор разведки угроз
description: "Архитектура базы данных сигнатур SD, включая хеш-сигнатуры, правила YARA, IOC-фиды и интеграцию с ClamAV."
---
# Обзор разведки угроз

SD агрегирует данные разведки угроз из множества открытых и общественных источников в единую локальную базу данных. Этот многоуровневый подход обеспечивает широкое покрытие — от известных хешей вредоносных программ до правил поведенческих паттернов и сетевых индикаторов компрометации.

## Категории сигнатур

SD организует разведку угроз в четыре категории:

| Категория | Источники | Количество | Скорость поиска | Хранение |
|-----------|----------|------------|----------------|---------|
| **Хеш-сигнатуры** | 7 источников | Миллионы SHA-256/MD5 | O(1) через LMDB | ~500 МБ |
| **Правила YARA** | 8 источников | 38 800+ правил | Сопоставление паттернов | ~15 МБ |
| **IOC-фиды** | 5 источников | 585 000+ индикаторов | Trie / хеш-карта | ~25 МБ |
| **База данных ClamAV** | 1 источник | 11 000 000+ сигнатур | Движок ClamAV | ~300 МБ |

### Хеш-сигнатуры

Самый быстрый уровень обнаружения. Каждый файл хешируется при сканировании и проверяется по локальной базе данных LMDB, содержащей хеши известных вредоносных файлов:

- **abuse.ch MalwareBazaar** — SHA-256 хеши последних образцов вредоносных программ (скользящее окно 48 часов)
- **abuse.ch URLhaus** — SHA-256 хеши файлов, распространяемых через вредоносные URL
- **abuse.ch Feodo Tracker** — SHA-256 хеши банковских троянов (Emotet, Dridex, TrickBot)
- **abuse.ch ThreatFox** — SHA-256 IOC из публичных материалов
- **abuse.ch SSL Blacklist** — SHA-1 отпечатки вредоносных SSL-сертификатов
- **VirusShare** — 20 000 000+ MD5 хешей (доступно при обновлении `--full`)
- **Встроенный список блокировок** — жёстко закодированные хеши для тестового файла EICAR, WannaCry, NotPetya, Emotet

### Правила YARA

Правила сопоставления паттернов, идентифицирующие вредоносные программы по паттернам кода, строкам и структуре, а не точным хешам. Это обнаруживает варианты и семейства вредоносных программ:

- **Встроенные правила** — 64 curated правила для программ-вымогателей, троянов, бэкдоров, руткитов, майнеров, веб-шеллов
- **Yara-Rules/rules** — правила, поддерживаемые сообществом, для Emotet, TrickBot, CobaltStrike, Mirai, LockBit
- **Neo23x0/signature-base** — высококачественные правила для APT29, Lazarus, крипто-майнинга, веб-шеллов
- **ReversingLabs YARA** — правила коммерческого уровня с открытым исходным кодом для троянов, программ-вымогателей, бэкдоров
- **ESET IOC** — правила отслеживания APT для Turla, Interception и других продвинутых угроз
- **InQuest** — специализированные правила для вредоносных документов (OLE, эксплойты DDE)
- **Elastic Security** — правила обнаружения от команды исследования угроз Elastic
- **Google GCTI** — правила YARA от Google Cloud Threat Intelligence

### IOC-фиды

Сетевые индикаторы компрометации для обнаружения соединений с известной вредоносной инфраструктурой:

- **IPsum** — агрегированный список репутации вредоносных IP (многоисточниковая оценка)
- **FireHOL** — curated списки блокировок IP на нескольких уровнях угроз
- **Emerging Threats** — правила Suricata/Snort, преобразованные в IOC IP/домен
- **SANS ISC** — ежедневные фиды подозрительных IP от Internet Storm Center
- **URLhaus** — активные вредоносные URL для фишинга, распространения вредоносных программ

### База данных ClamAV

Опциональная интеграция с базой данных вирусов ClamAV, которая предоставляет крупнейший набор сигнатур с открытым исходным кодом:

- **main.cvd** — основные вирусные сигнатуры
- **daily.cvd** — ежедневно обновляемые сигнатуры
- **bytecode.cvd** — сигнатуры обнаружения байт-кода

## Структура каталога данных

Все данные сигнатур хранятся в `~/.sd/signatures/`:

```
~/.sd/signatures/
  hashes/
    malware_bazaar.lmdb       # MalwareBazaar SHA-256
    urlhaus.lmdb              # URLhaus SHA-256
    feodo.lmdb                # Feodo Tracker SHA-256
    threatfox.lmdb            # ThreatFox IOC
    virusshare.lmdb           # VirusShare MD5 (только --full)
    custom.lmdb               # Пользовательские импортированные хеши
  yara/
    builtin/                  # Встроенные правила (в комплекте с бинарным файлом)
    community/                # Скачанные правила сообщества
    custom/                   # Пользовательские правила
    compiled.yarc             # Кеш предкомпилированных правил
  ioc/
    ipsum.dat                 # Репутация IP IPsum
    firehol.dat               # Списки блокировок FireHOL
    et_compromised.dat        # IP Emerging Threats
    sans_isc.dat              # Подозрительные IP SANS ISC
    urlhaus_urls.dat          # Вредоносные URL URLhaus
  clamav/
    main.cvd                  # Основные сигнатуры ClamAV
    daily.cvd                 # Ежедневные обновления ClamAV
    bytecode.cvd              # Сигнатуры байт-кода ClamAV
  metadata.json               # Временные метки обновлений и информация о версии
```

::: tip
Используйте `sd info` для просмотра текущего состояния всех баз данных сигнатур, включая количество источников, время последнего обновления и использование диска.
:::

## Запрос статуса сигнатур

```bash
sd info
```

```
SD Signature Database
  Hash signatures:    1,247,832 entries (7 sources)
  YARA rules:         38,847 rules (8 sources, 64 built-in)
  IOC indicators:     585,221 entries (5 sources)
  ClamAV signatures:  not installed
  Last updated:       2026-03-21 08:00:12 UTC
  Database version:   2026.0321.1
  Disk usage:         542 MB
```

## Следующие шаги

- [Обновление сигнатур](#update) — поддержание актуальности баз данных
- [Источники сигнатур](#sources) — подробная информация о каждом источнике
- [Импорт хешей](#import) — добавление собственных списков блокировок хешей
- [Пользовательские правила YARA](#custom-rules) — написание и развёртывание пользовательских правил

---

## Обновление сигнатур {#update}

Команда `sd update` загружает последние сигнатуры угроз из всех настроенных источников. Регулярные обновления критически важны — новые образцы вредоносных программ появляются каждые несколько минут, а устаревшая база данных сигнатур оставляет пробелы в защите.

### Использование

```bash
sd update [OPTIONS]
```

### Параметры

| Флаг | Сокр. | По умолчанию | Описание |
|------|-------|-------------|----------|
| `--check-only` | | `false` | Проверить наличие обновлений без загрузки |
| `--force` | `-f` | `false` | Принудительно перезагрузить все сигнатуры, игнорируя кеш |
| `--source` | `-s` | все | Обновить только конкретную категорию: `hashes`, `yara`, `ioc`, `clamav` |
| `--full` | | `false` | Включить большие наборы данных (VirusShare 20M+ MD5-хешей) |
| `--server-url` | | официальный | URL пользовательского сервера обновлений |
| `--no-verify` | | `false` | Пропустить верификацию подписи Ed25519 (не рекомендуется) |
| `--timeout` | `-t` | `300` | Таймаут загрузки для каждого источника в секундах |
| `--parallel` | `-p` | `4` | Количество параллельных загрузок |
| `--quiet` | `-q` | `false` | Подавить вывод прогресса |

### Как работают обновления

#### Процесс обновления

```
sd update
  1. Получить metadata.json с сервера обновлений
  2. Сравнить локальные версии с удалёнными версиями
  3. Для каждого устаревшего источника:
     a. Загрузить инкрементальный diff (или полный файл, если diff недоступен)
     b. Верифицировать подпись Ed25519
     c. Применить к локальной базе данных
  4. Перекомпилировать правила YARA
  5. Обновить локальный metadata.json
```

#### Инкрементальные обновления

SD использует инкрементальные обновления для минимизации трафика:

| Тип источника | Метод обновления | Типичный размер |
|---------------|-----------------|----------------|
| Базы данных хешей | Delta diff (добавления + удаления) | 50-200 КБ |
| Правила YARA | Патчи в стиле Git | 10-50 КБ |
| IOC-фиды | Полная замена (небольшие файлы) | 1-5 МБ |
| ClamAV | Инкрементальные обновления cdiff | 100-500 КБ |

Когда инкрементальные обновления недоступны (первая установка, повреждение данных или `--force`), загружаются полные базы данных.

#### Верификация подписи Ed25519

Каждый загруженный файл верифицируется по подписи Ed25519 перед применением. Это защищает от:

- **Подмены** — изменённые файлы отклоняются
- **Повреждения** — неполные загрузки обнаруживаются
- **Атак воспроизведения** — старые подписи не могут быть воспроизведены (проверка временной метки)

Открытый ключ подписи встроен в бинарный файл `sd` во время компиляции.

::: warning
Никогда не используйте `--no-verify` в продакшене. Верификация подписи существует для предотвращения атак на цепочку поставок через скомпрометированные серверы обновлений или атаки «человек посередине».
:::

### Проверка наличия обновлений

Просмотр доступных обновлений без загрузки:

```bash
sd update --check-only
```

```
Checking for updates...
  MalwareBazaar:    update available (v2026.0321.2, +847 hashes)
  URLhaus:          up to date (v2026.0321.1)
  Feodo Tracker:    update available (v2026.0321.3, +12 hashes)
  ThreatFox:        up to date (v2026.0321.1)
  YARA Community:   update available (v2026.0320.1, +3 rules)
  IOC Feeds:        update available (v2026.0321.1, +1,204 indicators)
  ClamAV:           not configured

3 sources have updates available.
Run 'sd update' to download.
```

### Пользовательский сервер обновлений

Для изолированных сред или организаций, использующих частное зеркало:

```bash
sd update --server-url https://signatures.internal.corp/sd
```

Установите сервер постоянно в `config.toml`:

```toml
[update]
server_url = "https://signatures.internal.corp/sd"
interval_hours = 6
auto_update = true
```

::: tip
Используйте инструмент `sd-mirror` для настройки локального зеркала сигнатур. Подробнее см. в [руководстве по самостоятельному хостингу](https://github.com/Sylvode/sd-signatures).
:::

### Альтернатива с Shell-скриптом

Для систем, где `sd` не установлен, используйте входящий в комплект shell-скрипт:

```bash
# Стандартное обновление (хеши + YARA)
./tools/update-signatures.sh

# Полное обновление с VirusShare
./tools/update-signatures.sh --full

# Обновить только хеши
./tools/update-signatures.sh --source hashes

# Обновить только правила YARA
./tools/update-signatures.sh --source yara
```

### Примеры

```bash
# Стандартное обновление
sd update

# Принудительная полная перезагрузка
sd update --force

# Обновить только правила YARA
sd update --source yara

# Полное обновление с VirusShare (большая загрузка)
sd update --full

# Тихий режим для cron-заданий
sd update --quiet

# Сначала проверить наличие обновлений
sd update --check-only

# Использовать пользовательский сервер с увеличенным параллелизмом
sd update --server-url https://mirror.example.com --parallel 8
```

### Автоматизация обновлений

#### С sd daemon

Демон обрабатывает обновления автоматически. Настройте интервал:

```bash
sd daemon start --update-hours 4
```

#### С cron

```bash
# Обновлять сигнатуры каждые 6 часов
0 */6 * * * /usr/local/bin/sd update --quiet 2>&1 | logger -t sd
```

#### С таймером systemd

```ini
# /etc/systemd/system/sd-update.timer
[Unit]
Description=SD Signature Update Timer

[Timer]
OnCalendar=*-*-* 00/6:00:00
RandomizedDelaySec=900
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl enable --now sd-update.timer
```

### Следующие шаги

- [Источники сигнатур](#sources) — подробности о каждом источнике разведки угроз
- [Импорт хешей](#import) — добавление пользовательских списков блокировок хешей
- [Демон](/ru/sd/realtime/#daemon) — автоматические фоновые обновления
- [Обзор разведки угроз](/ru/sd/signatures/) — обзор архитектуры базы данных

---

## Источники сигнатур {#sources}

SD агрегирует разведку угроз из более чем 20 открытых и общественных источников. На этой странице представлена подробная информация о каждом источнике, его охвате, частоте обновлений и типе данных.

### Источники abuse.ch

Проект abuse.ch предоставляет несколько высококачественных, свободно доступных фидов угроз:

| Источник | Тип данных | Содержание | Частота обновлений | Лицензия |
|---------|-----------|------------|-------------------|---------|
| **MalwareBazaar** | SHA-256 | Образцы вредоносных программ, отправленные исследователями по всему миру. Скользящее окно 48 часов последних отправок. | Каждые 5 минут | CC0 |
| **URLhaus** | SHA-256 | Хеши файлов, связанных с URL-адресами, распространяющими вредоносное ПО. Охватывает drive-by загрузки, фишинговые пейлоады и дропперы. | Ежечасно | CC0 |
| **Feodo Tracker** | SHA-256 | Банковские трояны и загрузчики: Emotet, Dridex, TrickBot, QakBot, BazarLoader, IcedID. | Каждые 5 минут | CC0 |
| **ThreatFox** | SHA-256 | IOC, отправленные сообществом, охватывающие множество семейств вредоносных программ. Включает хеши файлов, домены и IP-адреса. | Ежечасно | CC0 |
| **SSL Blacklist** | SHA-1 (сертификат) | SHA-1 отпечатки SSL-сертификатов, используемых C2-серверами ботнетов. Используется для сопоставления сетевых IOC. | Ежедневно | CC0 |

::: tip
Все фиды abuse.ch доступны без регистрации или API-ключей. SD загружает их непосредственно с публичных конечных точек API.
:::

### VirusShare

| Поле | Детали |
|------|--------|
| **Тип данных** | MD5-хеши |
| **Количество** | 20 000 000+ |
| **Содержание** | Один из крупнейших публичных репозиториев хешей вредоносных программ. Содержит MD5-хеши, организованные в пронумерованные файлы списков (VirusShare_00000.md5 до VirusShare_00500+.md5). |
| **Частота обновлений** | Новые файлы списков добавляются периодически |
| **Доступ** | Бесплатно (требует флага `--full` из-за размера загрузки) |
| **Лицензия** | Бесплатно для некоммерческого использования |

::: warning
Полная загрузка VirusShare составляет около 500 МБ и требует значительного времени для импорта. Используйте `sd update --full` для её включения или `sd update` для стандартных обновлений без VirusShare.
:::

### Источники правил YARA

| Источник | Количество правил | Область охвата | Качество |
|---------|------------------|----------------|---------|
| **Встроенные правила** | 64 | Программы-вымогатели, трояны, бэкдоры, руткиты, майнеры, веб-шеллы для Linux, macOS, Windows | Curated командой SD |
| **Yara-Rules/rules** | Сообщество | Emotet, TrickBot, CobaltStrike, Mirai, LockBit, APT | Поддерживается сообществом |
| **Neo23x0/signature-base** | Большой объём | APT29, Lazarus Group, крипто-майнинг, веб-шеллы, семейства программ-вымогателей | Высокое качество, Florian Roth |
| **ReversingLabs YARA** | Коммерческий уровень | Трояны, программы-вымогатели, бэкдоры, хакерские инструменты, эксплойты | Профессиональный уровень, открытый исходный код |
| **Elastic Security** | Растущий | Правила обнаружения на эндпоинтах для угроз Windows, Linux, macOS | Команда исследования угроз Elastic |
| **Google GCTI** | Избирательный | Высококачественные правила от Google Cloud Threat Intelligence | Очень высокое качество |
| **ESET IOC** | Избирательный | APT-отслеживание: Turla, Interception, InvisiMole и другие продвинутые угрозы | Ориентирован на APT |
| **InQuest** | Специализированный | Вредоносные документы: OLE-эксплойты, внедрение DDE, макровирусы | Специфичен для документов |

#### Категории правил YARA

Объединённый набор правил охватывает следующие категории вредоносных программ:

| Категория | Примеры семейств | Охват платформ |
|-----------|----------------|----------------|
| Программы-вымогатели | WannaCry, LockBit, Conti, REvil, Akira, BlackCat | Windows, Linux |
| Трояны | Emotet, TrickBot, QakBot, Agent Tesla, RedLine | Windows |
| Бэкдоры | CobaltStrike, Metasploit, ShadowPad, PlugX | Кросс-платформенный |
| Руткиты | Reptile, Diamorphine, Horse Pill | Linux |
| Майнеры | XMRig, варианты CCMiner | Кросс-платформенный |
| Веб-шеллы | China Chopper, WSO, b374k, c99, r57 | Кросс-платформенный |
| APT | APT29, Lazarus, Turla, Sandworm, OceanLotus | Кросс-платформенный |
| Эксплойты | EternalBlue, PrintNightmare, пейлоады Log4Shell | Кросс-платформенный |
| Хакерские инструменты | Mimikatz, Rubeus, BloodHound, Impacket | Windows |
| Документы | Вредоносные макросы Office, PDF-эксплойты, RTF-эксплойты | Кросс-платформенный |

### Источники IOC-фидов

| Источник | Тип индикатора | Количество | Содержание | Частота обновлений |
|---------|---------------|------------|------------|-------------------|
| **IPsum** | IP-адреса | 150 000+ | Агрегированная репутация вредоносных IP из 50+ списков блокировок. Многоуровневая оценка (уровень 1-8 на основе количества списков, упоминающих IP). | Ежедневно |
| **FireHOL** | IP-адреса | 200 000+ | Curated списки блокировок IP, организованные по уровню угрозы (уровень 1-4). Более высокие уровни имеют более строгие критерии включения. | Каждые 6 часов |
| **Emerging Threats** | IP-адреса | 100 000+ | IP-адреса, извлечённые из правил IDS Suricata и Snort. Охватывает C2 ботнетов, сканирование, брутфорс, попытки эксплуатации. | Ежедневно |
| **SANS ISC** | IP-адреса | 50 000+ | Подозрительные IP от сенсорной сети DShield Internet Storm Center. | Ежедневно |
| **URLhaus (URL)** | URL-адреса | 85 000+ | Активные вредоносные URL, используемые для распространения вредоносных программ, фишинга и доставки эксплойтов. | Ежечасно |

### База данных ClamAV

| Поле | Детали |
|------|--------|
| **Тип данных** | Многоформатные сигнатуры (хеш, байт-код, регулярные выражения, логические) |
| **Количество** | 11 000 000+ сигнатур |
| **Файлы** | `main.cvd` (основной), `daily.cvd` (ежедневные обновления), `bytecode.cvd` (правила байт-кода) |
| **Содержание** | Крупнейшая база данных вирусных сигнатур с открытым исходным кодом. Охватывает вирусы, трояны, черви, фишинг, PUA. |
| **Частота обновлений** | Несколько раз в день |
| **Доступ** | Бесплатно через freshclam или прямую загрузку |

Для включения интеграции с ClamAV:

```bash
# Импортировать базы данных ClamAV
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

Подробные инструкции по импорту ClamAV см. в разделе [Импорт хешей](#import).

### Настройка источников

Включение или отключение отдельных источников в `config.toml`:

```toml
[signatures.sources]
malware_bazaar = true
urlhaus = true
feodo_tracker = true
threatfox = true
ssl_blacklist = true
virusshare = false          # Включить с sd update --full
builtin_rules = true
yara_community = true
neo23x0 = true
reversinglabs = true
elastic = true
gcti = true
eset = true
inquest = true
ipsum = true
firehol = true
emerging_threats = true
sans_isc = true
clamav = false              # Включить после импорта баз данных ClamAV
```

### Следующие шаги

- [Обновление сигнатур](#update) — загрузка и обновление всех источников
- [Импорт хешей](#import) — добавление пользовательских хешей и баз данных ClamAV
- [Пользовательские правила YARA](#custom-rules) — создание собственных правил обнаружения
- [Обзор разведки угроз](/ru/sd/signatures/) — архитектура и структура каталога данных

---

## Импорт хешей {#import}

SD позволяет импортировать пользовательские списки блокировок хешей и базы данных сигнатур ClamAV для расширения охвата обнаружения с помощью собственной разведки угроз или организационных списков блокировок.

### Импорт пользовательских хешей

#### Использование

```bash
sd import [OPTIONS] <FILE>
```

#### Параметры

| Флаг | Сокр. | По умолчанию | Описание |
|------|-------|-------------|----------|
| `--format` | `-f` | автоопределение | Формат хеша: `sha256`, `sha1`, `md5`, `auto` |
| `--label` | `-l` | имя файла | Метка для импортируемого набора |
| `--replace` | | `false` | Заменить существующие записи с той же меткой |
| `--dry-run` | | `false` | Проверить файл без импорта |
| `--quiet` | `-q` | `false` | Подавить вывод прогресса |

#### Поддерживаемые форматы файлов хешей

SD принимает несколько распространённых форматов:

**Простой список** — один хеш на строку:

```
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

**Хеш с меткой** — хеш, за которым следует пробел и необязательное описание:

```
e3b0c44298fc1c149afbf4c8996fb924  empty_file
d7a8fbb307d7809469ca9abcb0082e4f  known_malware_sample
```

**Формат CSV** — разделённый запятыми с заголовками:

```csv
hash,family,source
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855,Emotet,internal
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592,TrickBot,partner
```

**Строки комментариев** — строки, начинающиеся с `#`, игнорируются:

```
# Custom blocklist - updated 2026-03-21
# Source: internal threat hunting team
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

::: tip
Формат хеша определяется автоматически по длине: 32 символа = MD5, 40 символов = SHA-1, 64 символа = SHA-256. Используйте `--format` для переопределения, если автоматическое определение не работает.
:::

#### Примеры импорта

```bash
# Импортировать список блокировок SHA-256
sd import threat_hashes.txt

# Импортировать с явным форматом и меткой
sd import --format md5 --label "partner-feed-2026Q1" partner_hashes.txt

# Пробный запуск для проверки файла
sd import --dry-run suspicious_hashes.csv

# Заменить существующий набор импорта
sd import --replace --label "daily-feed" today_hashes.txt
```

#### Вывод при импорте

```
Importing hashes from threat_hashes.txt...
  Format:    SHA-256 (auto-detected)
  Label:     threat_hashes
  Total:     1,247 lines
  Valid:     1,203 hashes
  Skipped:   44 (duplicates: 38, invalid: 6)
  Imported:  1,203 new entries
  Database:  ~/.sd/signatures/hashes/custom.lmdb
```

### Импорт баз данных ClamAV

#### Использование

```bash
sd import-clamav [OPTIONS] <FILE>
```

#### Параметры

| Флаг | Сокр. | По умолчанию | Описание |
|------|-------|-------------|----------|
| `--type` | `-t` | автоопределение | Тип базы данных: `cvd`, `cld`, `hdb`, `hsb`, `auto` |
| `--quiet` | `-q` | `false` | Подавить вывод прогресса |

#### Поддерживаемые форматы ClamAV

| Формат | Расширение | Описание |
|--------|-----------|----------|
| **CVD** | `.cvd` | ClamAV Virus Database (сжатая, подписанная) |
| **CLD** | `.cld` | ClamAV Local Database (инкрементальные обновления) |
| **HDB** | `.hdb` | База данных MD5-хешей (обычный текст) |
| **HSB** | `.hsb` | База данных SHA-256 хешей (обычный текст) |
| **NDB** | `.ndb` | Расширенный формат сигнатур (на основе тела) |

::: warning
Файлы CVD/CLD могут быть очень большими. Только файл `main.cvd` содержит более 6 миллионов сигнатур и требует около 300 МБ дискового пространства после импорта.
:::

#### Примеры импорта ClamAV

```bash
# Импортировать основную базу данных ClamAV
sd import-clamav /var/lib/clamav/main.cvd

# Импортировать базу данных ежедневных обновлений
sd import-clamav /var/lib/clamav/daily.cvd

# Импортировать базу данных хешей в виде обычного текста
sd import-clamav custom_sigs.hdb

# Импортировать базу данных хешей SHA-256
sd import-clamav my_hashes.hsb
```

#### Настройка интеграции с ClamAV

Для использования сигнатур ClamAV с SD:

1. Установите freshclam (обновлятель ClamAV):

```bash
# Debian/Ubuntu
sudo apt install clamav

# macOS
brew install clamav

# Fedora/RHEL
sudo dnf install clamav-update
```

2. Загрузите базы данных:

```bash
sudo freshclam
```

3. Импортируйте в SD:

```bash
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

4. Включите ClamAV в конфигурации:

```toml
[signatures.sources]
clamav = true
```

### Управление импортированными хешами

Просмотр импортированных наборов хешей:

```bash
sd info --imports
```

```
Custom Hash Imports:
  threat_hashes       1,203 SHA-256  imported 2026-03-21
  partner-feed-2026Q1   847 MD5      imported 2026-03-15
  daily-feed          2,401 SHA-256  imported 2026-03-21

ClamAV Imports:
  main.cvd            6,234,109 sigs  imported 2026-03-20
  daily.cvd           1,847,322 sigs  imported 2026-03-21
```

Удаление импортированного набора:

```bash
sd import --remove --label "partner-feed-2026Q1"
```

### Следующие шаги

- [Пользовательские правила YARA](#custom-rules) — создание правил обнаружения на основе паттернов
- [Источники сигнатур](#sources) — все доступные источники разведки угроз
- [Обновление сигнатур](#update) — поддержание актуальности баз данных
- [Обзор разведки угроз](/ru/sd/signatures/) — архитектура базы данных

---

## Пользовательские правила YARA {#custom-rules}

YARA — это язык сопоставления паттернов, предназначенный для обнаружения вредоносных программ. SD поддерживает загрузку пользовательских правил YARA наряду со встроенными и общественными правилами, что позволяет создавать логику обнаружения, адаптированную к вашему конкретному ландшафту угроз.

### Расположение файлов правил

Поместите пользовательские правила YARA в каталог `~/.sd/yara/`:

```
~/.sd/yara/
  custom_ransomware.yar
  internal_threats.yar
  compliance_checks.yar
```

SD загружает все файлы `.yar` и `.yara` из этого каталога при запуске и во время обновления сигнатур. Правила компилируются в оптимизированный кеш (`compiled.yarc`) для быстрого сканирования.

::: tip
Поддерживаются подкаталоги. Организуйте правила по категориям для упрощения управления:
```
~/.sd/yara/
  ransomware/
    lockbit_variant.yar
    custom_encryptor.yar
  webshells/
    internal_webshell.yar
  compliance/
    pii_detection.yar
```
:::

### Синтаксис правил YARA

Правило YARA состоит из трёх разделов: **meta**, **strings** и **condition**.

#### Базовая структура правила

```yara
rule Detect_CustomMalware : trojan
{
    meta:
        author = "Security Team"
        description = "Detects custom trojan used in targeted attack"
        severity = "high"
        date = "2026-03-21"
        reference = "https://internal.wiki/incident-2026-042"

    strings:
        $magic = { 4D 5A 90 00 }              // PE header (hex bytes)
        $str1 = "cmd.exe /c" ascii nocase      // ASCII string, case-insensitive
        $str2 = "powershell -enc" ascii nocase
        $str3 = "C:\\Users\\Public\\payload" wide  // UTF-16 string
        $mutex = "Global\\CustomMutex_12345"
        $regex = /https?:\/\/[a-z0-9]{8,12}\.onion/ // Regex pattern

    condition:
        $magic at 0 and
        (2 of ($str*)) and
        ($mutex or $regex)
}
```

#### Ключевые элементы синтаксиса

| Элемент | Синтаксис | Описание |
|---------|----------|----------|
| Шестнадцатеричные строки | `{ 4D 5A ?? 00 }` | Байтовые паттерны с wildcards (`??`) |
| Текстовые строки | `"text" ascii` | Простые ASCII-строки |
| Широкие строки | `"text" wide` | Строки в кодировке UTF-16LE |
| Без учёта регистра | `"text" nocase` | Сопоставление независимо от регистра |
| Регулярные выражения | `/pattern/` | Паттерны регулярных выражений |
| Теги | `rule Name : tag1 tag2` | Теги категоризации |
| Размер файла | `filesize < 1MB` | Условие по размеру файла |
| Точка входа | `entrypoint` | Смещение точки входа PE/ELF |
| По смещению | `$str at 0x100` | Строка по конкретному смещению |
| В диапазоне | `$str in (0..1024)` | Строка в диапазоне байтов |
| Количество | `#str > 3` | Количество вхождений строки |

#### Уровни серьёзности

SD читает поле метаданных `severity` для определения классификации угрозы:

| Серьёзность | Вердикт SD |
|------------|---------------|
| `critical` | MALICIOUS |
| `high` | MALICIOUS |
| `medium` | SUSPICIOUS |
| `low` | SUSPICIOUS |
| (не задано) | SUSPICIOUS |

### Примеры правил

#### Обнаружение подозрительного скрипта

```yara
rule Suspicious_PowerShell_Download : script
{
    meta:
        author = "Security Team"
        description = "PowerShell script downloading and executing remote content"
        severity = "high"

    strings:
        $dl1 = "Invoke-WebRequest" ascii nocase
        $dl2 = "Net.WebClient" ascii nocase
        $dl3 = "DownloadString" ascii nocase
        $dl4 = "DownloadFile" ascii nocase
        $exec1 = "Invoke-Expression" ascii nocase
        $exec2 = "iex(" ascii nocase
        $exec3 = "Start-Process" ascii nocase
        $enc = "-EncodedCommand" ascii nocase
        $bypass = "-ExecutionPolicy Bypass" ascii nocase

    condition:
        filesize < 5MB and
        (any of ($dl*)) and
        (any of ($exec*) or $enc or $bypass)
}
```

#### Обнаружение криптовалютных майнеров

```yara
rule Crypto_Miner_Strings : miner
{
    meta:
        author = "Security Team"
        description = "Detects cryptocurrency mining software"
        severity = "medium"

    strings:
        $pool1 = "stratum+tcp://" ascii
        $pool2 = "stratum+ssl://" ascii
        $pool3 = "pool.minexmr.com" ascii
        $pool4 = "xmrpool.eu" ascii
        $algo1 = "cryptonight" ascii nocase
        $algo2 = "randomx" ascii nocase
        $algo3 = "ethash" ascii nocase
        $wallet = /[48][0-9AB][1-9A-HJ-NP-Za-km-z]{93}/ ascii  // Monero address

    condition:
        (any of ($pool*)) or
        ((any of ($algo*)) and $wallet)
}
```

#### Обнаружение веб-шеллов

```yara
rule PHP_Webshell_Generic : webshell
{
    meta:
        author = "Security Team"
        description = "Generic PHP webshell detection"
        severity = "critical"

    strings:
        $php = "<?php" ascii nocase
        $eval1 = "eval(" ascii nocase
        $eval2 = "assert(" ascii nocase
        $eval3 = "preg_replace" ascii nocase
        $input1 = "$_GET[" ascii
        $input2 = "$_POST[" ascii
        $input3 = "$_REQUEST[" ascii
        $input4 = "$_COOKIE[" ascii
        $cmd1 = "system(" ascii nocase
        $cmd2 = "passthru(" ascii nocase
        $cmd3 = "shell_exec(" ascii nocase
        $cmd4 = "exec(" ascii nocase
        $obf1 = "base64_decode" ascii nocase
        $obf2 = "str_rot13" ascii nocase
        $obf3 = "gzinflate" ascii nocase

    condition:
        $php and
        (any of ($eval*)) and
        (any of ($input*)) and
        (any of ($cmd*) or any of ($obf*))
}
```

### Тестирование правил

Проверьте правила перед развёртыванием:

```bash
# Проверка компиляции файла правил (синтаксическая валидация)
sd yara validate ~/.sd/yara/custom_ransomware.yar

# Тестирование правила на конкретном файле
sd yara test ~/.sd/yara/custom_ransomware.yar /path/to/sample

# Тестирование всех пользовательских правил на каталоге образцов
sd yara test ~/.sd/yara/ /path/to/samples/ --recursive

# Пробное сканирование с использованием только пользовательских правил
sd scan --yara-only --yara-path ~/.sd/yara/ /path/to/test
```

::: warning
Всегда тестируйте новые правила на наборе заведомо чистых файлов для проверки ложных срабатываний перед развёртыванием в производственном мониторинге.
:::

### Перезагрузка правил

После добавления или изменения правил выполните перезагрузку без перезапуска демона:

```bash
# Перекомпилировать и перезагрузить правила
sd yara reload

# При работе в режиме демона отправьте SIGHUP
kill -HUP $(cat ~/.sd/sd.pid)
```

### Участие в разработке правил

Поделитесь своими правилами с сообществом SD:

1. Сделайте fork репозитория [sd-signatures](https://github.com/Sylvode/sd-signatures)
2. Добавьте своё правило в соответствующий каталог категории
3. Включите полные поля `meta` (автор, описание, серьёзность, ссылка)
4. Протестируйте на вредоносных образцах и чистых файлах
5. Отправьте pull request с хешами образцов для валидации

### Следующие шаги

- [Источники сигнатур](#sources) — общественные и сторонние источники правил YARA
- [Импорт хешей](#import) — добавление списков блокировок на основе хешей
- [Обновление сигнатур](#update) — поддержание актуальности всех правил
- [Обзор разведки угроз](/ru/sd/signatures/) — полная архитектура сигнатур
