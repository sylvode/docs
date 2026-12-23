---
title: Установка
description: Установка SD на Linux, macOS или Windows WSL2 с помощью скрипта установки, Cargo, сборки из исходников или Docker.
---
# Установка

SD поддерживает четыре метода установки. Выберите тот, который лучше всего подходит для вашего рабочего процесса.

::: tip Рекомендуется
**Скрипт установки** — самый быстрый способ начать работу. Он определяет вашу платформу, скачивает правильный бинарный файл и помещает его в PATH.
:::

## Требования

| Требование | Минимум | Примечания |
|------------|---------|------------|
| Операционная система | Linux (x86_64, aarch64), macOS (12+), Windows (WSL2) | Нативный Windows не поддерживается |
| Дисковое пространство | 200 МБ | ~50 МБ бинарный файл + ~150 МБ база данных сигнатур |
| ОЗУ | 512 МБ | 2 ГБ+ рекомендуется для сканирования больших каталогов |
| Rust (только для сборки из исходников) | 1.98 | Не нужен для скрипта или Docker |
| Git (только для сборки из исходников) | 2.30+ | Для клонирования репозитория |
| Docker (только для Docker) | 20.10+ | Или Podman 3.0+ |

## Метод 1: Скрипт установки (рекомендуется)

Скрипт установки скачивает последний выпущенный бинарный файл для вашей платформы и помещает его в `/usr/local/bin`.

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

Для установки конкретной версии:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash -s -- --version v0.3.0
```

Скрипт поддерживает следующие переменные окружения:

| Переменная | По умолчанию | Описание |
|------------|-------------|----------|
| `INSTALL_DIR` | `/usr/local/bin` | Пользовательский каталог установки |
| `VERSION` | `latest` | Конкретная версия выпуска |
| `ARCH` | автоопределение | Переопределить архитектуру (`x86_64`, `aarch64`) |

## Метод 2: Установка через Cargo

Если у вас установлен Rust, можно установить напрямую с crates.io:

```bash
# Homebrew (macOS/Linux)
brew install sylvode/tap/sd

# Scoop (Windows)
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd

# Or build from source (do not use crates.io `sd`)
git clone https://github.com/sylvode/sd.git && cd sd && cargo build --release
```

Это компилирует из исходников и помещает бинарный файл `sd` в `~/.cargo/bin/`.

::: warning Зависимости сборки
Cargo install компилирует нативные зависимости. На Debian/Ubuntu может потребоваться:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
На macOS требуются инструменты командной строки Xcode:
```bash
xcode-select --install
```
:::

## Метод 3: Сборка из исходников

Клонируйте репозиторий и соберите в режиме release:

```bash
git clone https://github.com/sylvode/sd.git
cd sd
cargo build --release
```

Бинарный файл находится в `target/release/sd`. Скопируйте его в PATH:

```bash
sudo cp target/release/sd /usr/local/bin/sd
```

### Параметры сборки

| Флаг функции | По умолчанию | Описание |
|-------------|-------------|----------|
| *(default)* | enabled | YARA-X, hash/heuristic scan, `sd tui` terminal UI |
| `ebpf` | optional (Linux) | eBPF kernel runtime monitoring (`--features ebpf`) |

Сборка с поддержкой вывода ML:

```bash
cargo build --release --features ebpf
# Note: ONNX ML is a library feature in prx-sd-heuristic (`onnx`), not a CLI flag.
```

Сборка настольного GUI:

```bash
# Terminal UI is built into the default `sd` binary:
sd tui
```

## Метод 4: Docker

Загрузите официальный образ Docker:

```bash
docker pull ghcr.io/sylvode/sd:latest
```

Запустите сканирование, монтируя целевой каталог:

```bash
docker run --rm -v /path/to/scan:/scan ghcr.io/sylvode/sd:latest scan /scan --recursive
```

Для мониторинга в реальном времени запустите как демон:

```bash
docker run -d \
  --name sd \
  --restart unless-stopped \
  -v /home:/watch/home:ro \
  -v /tmp:/watch/tmp:ro \
  ghcr.io/sylvode/sd:latest \
  monitor /watch/home /watch/tmp
```

::: tip Docker Compose
В корне репозитория доступен `docker-compose.yml` для производственных развёртываний с автоматическим обновлением сигнатур.
:::

## Примечания по платформам

### Linux

SD работает на любом современном дистрибутиве Linux. Для мониторинга в реальном времени используется подсистема `inotify`. Может потребоваться увеличить лимит наблюдателей для больших деревьев каталогов:

```bash
echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

Обнаружение руткитов и сканирование памяти требуют привилегий root.

### macOS

SD использует FSEvents для мониторинга в реальном времени на macOS. Поддерживаются как Apple Silicon (aarch64), так и Intel (x86_64). Скрипт установки автоматически определяет вашу архитектуру.

::: warning macOS Gatekeeper
Если macOS блокирует бинарный файл, удалите атрибут карантина:
```bash
xattr -d com.apple.quarantine /usr/local/bin/sd
```
:::

### Windows (WSL2)

SD работает внутри WSL2 с использованием бинарного файла Linux. Сначала установите WSL2 с дистрибутивом Linux, затем следуйте шагам установки для Linux. Нативная поддержка Windows запланирована в будущем выпуске.

## Проверка установки

После установки убедитесь, что `sd` работает:

```bash
sd --version
```

Ожидаемый вывод:

```
sd 0.3.0
```

Проверьте полный статус системы, включая базу данных сигнатур:

```bash
sd info
```

Отображает установленную версию, количество сигнатур, количество правил YARA и пути к базам данных.

## Удаление

### Скрипт / Cargo install

```bash
# Удалить бинарный файл
sudo rm /usr/local/bin/sd
# Или если установлено через Cargo
rm -f ~/.local/bin/sd

# Удалить базу данных сигнатур и конфигурацию
rm -rf ~/.config/sd
rm -rf ~/.local/share/sd
```

### Docker

```bash
docker stop sd && docker rm sd
docker rmi ghcr.io/sylvode/sd:latest
```

## Следующие шаги

- [Быстрый старт](#quickstart) — начните сканирование за 5 минут
- [Сканирование файлов и каталогов](/ru/sd/scanning/#file-scan) — полный справочник команды `sd scan`
- [Обзор движка обнаружения](/ru/sd/detection/) — понимание многоуровневого конвейера

---

## Быстрый старт {#quickstart}

Это руководство позволит вам выполнить первое сканирование на вредоносные программы менее чем за 5 минут. После его выполнения у вас будет установлен SD, обновлены сигнатуры и запущен мониторинг в реальном времени.

::: tip Требования
Вам нужна система Linux или macOS с установленным `curl`. Для других методов и деталей платформ см. [руководство по установке](/ru/sd/getting-started/installation).
:::

### Шаг 1: Установка SD

Скачайте и установите последний выпуск с помощью скрипта установки:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

Проверьте установку:

```bash
sd --version
```

Вы должны увидеть вывод вида:

```
sd 0.3.0
```

### Шаг 2: Обновление базы данных сигнатур

SD поставляется со встроенным списком блокировок, но для полной защиты необходимо скачать последние данные разведки угроз. Команда `update` получает хеш-сигнатуры и правила YARA из всех настроенных источников:

```bash
sd update
```

Ожидаемый вывод:

```
[INFO] Updating hash signatures...
[INFO]   MalwareBazaar: 12,847 hashes (last 48h)
[INFO]   URLhaus: 8,234 hashes
[INFO]   Feodo Tracker: 1,456 hashes
[INFO]   ThreatFox: 5,891 hashes
[INFO] Updating YARA rules...
[INFO]   Built-in rules: 64
[INFO]   Yara-Rules/rules: 12,400
[INFO]   Neo23x0/signature-base: 8,200
[INFO]   ReversingLabs: 9,500
[INFO]   ESET IOC: 3,800
[INFO]   InQuest: 4,836
[INFO] Signature database updated successfully.
[INFO] Total: 28,428 hashes, 38,800 YARA rules
```

::: tip Полное обновление
Чтобы включить полную базу данных VirusShare (20 млн+ хешей MD5), запустите:
```bash
sd update --full
```
Это займёт больше времени, но обеспечивает максимальное покрытие хешами.
:::

### Шаг 3: Сканирование файла или каталога

Сканирование одного подозрительного файла:

```bash
sd scan /path/to/suspicious_file
```

Рекурсивное сканирование всего каталога:

```bash
sd scan /home --recursive
```

Пример вывода для чистого каталога:

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 0
Status:  CLEAN

Duration: 2.3s
```

Пример вывода при обнаружении угроз:

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 2

  [MALICIOUS] /home/user/downloads/invoice.exe
    Match: SHA-256 hash (MalwareBazaar)
    Family: Emotet
    Action: None (use --auto-quarantine to isolate)

  [SUSPICIOUS] /home/user/downloads/tool.bin
    Match: Heuristic analysis
    Score: 45/100
    Findings: High entropy (7.8), UPX packed
    Action: None

Duration: 3.1s
```

### Шаг 4: Просмотр результатов и принятие мер

Для получения подробного JSON-отчёта, подходящего для автоматизации или приёма логов:

```bash
sd scan /home --recursive --json
```

```json
{
  "scan_id": "a1b2c3d4",
  "timestamp": "2026-03-21T10:00:00Z",
  "files_scanned": 1847,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "detection_layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924..."
    }
  ],
  "duration_ms": 3100
}
```

Для автоматического помещения обнаруженных угроз в карантин во время сканирования:

```bash
sd scan /home --recursive --auto-quarantine
```

Файлы, помещённые в карантин, перемещаются в защищённый зашифрованный каталог. Вы можете просматривать их и восстанавливать:

```bash
# Список файлов в карантине
sd quarantine list

# Восстановить файл по его ID карантина
sd quarantine restore QR-20260321-001
```

::: warning Карантин
Файлы в карантине зашифрованы и не могут быть случайно выполнены. Используйте `sd quarantine restore` только если вы уверены, что файл является ложным срабатыванием.
:::

### Шаг 5: Включение мониторинга в реальном времени

Запустите монитор реального времени для наблюдения за каталогами на предмет новых или изменённых файлов:

```bash
sd monitor /home /tmp /var/www
```

Монитор работает на переднем плане и сканирует файлы при их создании или изменении:

```
[INFO] Monitoring 3 directories...
[INFO] Press Ctrl+C to stop.
[2026-03-21 10:05:32] SCAN /home/user/downloads/update.bin → CLEAN
[2026-03-21 10:07:15] SCAN /tmp/payload.sh → [MALICIOUS] YARA: linux_backdoor_reverse_shell
```

Для запуска монитора как фонового сервиса:

```bash
# Установить и запустить сервис systemd
sd service install
sd service start

# Проверить статус сервиса
sd service status
```

### Итоговое состояние системы

После выполнения этих шагов ваша система имеет:

| Компонент | Статус |
|-----------|--------|
| Бинарный файл `sd` | Установлен в PATH |
| База хешей | 28 000+ хешей SHA-256/MD5 в LMDB |
| Правила YARA | 38 800+ правил из 8 источников |
| Монитор реального времени | Отслеживает указанные каталоги |

### Следующие шаги

- [Сканирование файлов и каталогов](/ru/sd/scanning/#file-scan) — изучите все параметры `sd scan`, включая потоки, исключения и ограничения размера
- [Сканирование памяти](/ru/sd/scanning/#memory-scan) — сканирование памяти запущенных процессов для обнаружения угроз в памяти
- [Обнаружение руткитов](/ru/sd/scanning/#rootkit) — проверка на руткиты ядра и пользовательского пространства
- [Движок обнаружения](/ru/sd/detection/) — понимание работы многоуровневого конвейера
- [Правила YARA](/ru/sd/detection/#yara-rules) — узнайте об источниках правил и пользовательских правилах
