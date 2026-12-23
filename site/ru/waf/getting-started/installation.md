---
title: Установка
description: "Установка WAF с помощью Docker Compose, Cargo или сборки из исходного кода. Включает предварительные требования, примечания по платформам и проверку после установки."
---
# Установка

WAF поддерживает три метода установки. Выберите наиболее подходящий для вашего рабочего процесса.

::: tip Рекомендуется
**Docker Compose** — самый быстрый способ начать работу. Он запускает WAF, PostgreSQL и Admin UI одной командой.
:::

## Предварительные требования

| Требование | Минимум | Примечания |
|-----------|---------|------------|
| Операционная система | Linux (x86_64, aarch64), macOS (12+) | Windows через WSL2 |
| PostgreSQL | 16+ | Включён в Docker Compose |
| Rust (только для сборки из исходного кода) | 1.95 | Не нужен для установки через Docker |
| Node.js (только для сборки Admin UI) | 18+ | Не нужен для установки через Docker |
| Docker | 20.10+ | Или Podman 3.0+ |
| Дисковое пространство | 500 МБ | ~100 МБ бинарный файл + ~400 МБ данные PostgreSQL |
| ОЗУ | 512 МБ | 2 ГБ+ рекомендуется для продакшена |

## Метод 1: Docker Compose (рекомендуется)

Клонируйте репозиторий и запустите все сервисы с помощью Docker Compose:

```bash
git clone https://github.com/sylvode/waf
cd waf

# Просмотрите и отредактируйте переменные окружения в docker-compose.yml
# (пароль базы данных, учётные данные администратора, порты прослушивания)
docker compose up -d
```

Запускается три контейнера:

| Контейнер | Порт | Описание |
|----------|------|----------|
| `waf` | `80`, `443` | Reverse proxy (HTTP + HTTPS) |
| `waf` | `9527` | Admin API + Vue 3 UI |
| `postgres` | `5432` | PostgreSQL 16 база данных |

Проверьте развёртывание:

```bash
# Проверить статус контейнеров
docker compose ps

# Проверить эндпоинт health
curl http://localhost:9527/health
```

Откройте Admin UI по адресу `http://localhost:9527` и войдите с учётными данными по умолчанию: `admin` / `admin`.

::: warning Смените пароль по умолчанию
Немедленно смените пароль администратора по умолчанию после первого входа. Перейдите в **Settings > Account** в Admin UI или используйте API.
:::

### Docker Compose с Podman

Если вы используете Podman вместо Docker:

```bash
podman-compose up -d --build
```

::: info DNS Podman
При использовании Podman адрес DNS-резолвера для межконтейнерного взаимодействия — `10.89.0.1` вместо Docker-овского `127.0.0.11`. Включённый `docker-compose.yml` обрабатывает это автоматически.
:::

## Метод 2: Установка через Cargo

Если у вас установлен Rust, вы можете установить WAF из репозитория:

```bash
git clone https://github.com/sylvode/waf
cd waf
cargo build --release
```

Бинарный файл находится в `target/release/prx-waf`. Скопируйте его в PATH:

```bash
sudo cp target/release/prx-waf /usr/local/bin/prx-waf
```

::: warning Зависимости сборки
Сборка Cargo компилирует нативные зависимости. На Debian/Ubuntu может потребоваться:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
На macOS требуются Xcode Command Line Tools:
```bash
xcode-select --install
```
:::

### Настройка базы данных

WAF требует базу данных PostgreSQL 16+:

```bash
# Создать базу данных и пользователя
createdb prx_waf
createuser prx_waf

# Запустить миграции
./target/release/prx-waf -c configs/default.toml migrate

# Создать пользователя admin по умолчанию (admin/admin)
./target/release/prx-waf -c configs/default.toml seed-admin
```

### Запуск сервера

```bash
./target/release/prx-waf -c configs/default.toml run
```

Запускает reverse proxy на портах 80/443 и Admin API на порту 9527.

## Метод 3: Сборка из исходного кода (разработка)

Для разработки с живой перезагрузкой Admin UI:

```bash
git clone https://github.com/sylvode/waf
cd waf

# Собрать Rust бэкенд
cargo build

# Собрать Admin UI
cd web/admin-ui
npm install
npm run build
cd ../..

# Запустить сервер разработки
cargo run -- -c configs/default.toml run
```

### Сборка Admin UI для продакшена

```bash
cd web/admin-ui
npm install
npm run build
```

Собранные файлы встраиваются в бинарный файл Rust во время компиляции и обслуживаются API-сервером.

## Сервис systemd

Для продакшен-развёртываний на серверах создайте сервис systemd:

```ini
# /etc/systemd/system/prx-waf.service
[Unit]
Description=WAF Web Application Firewall
After=network.target postgresql.service

[Service]
Type=simple
User=waf
ExecStart=/usr/local/bin/prx-waf -c /etc/waf/config.toml run
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now prx-waf
sudo systemctl status prx-waf
```

## Проверка установки

После установки убедитесь, что WAF работает:

```bash
# Проверить эндпоинт health
curl http://localhost:9527/health

# Проверить Admin UI
curl -s http://localhost:9527 | head -5
```

Войдите в Admin UI по адресу `http://localhost:9527`, чтобы убедиться, что дашборд загружается корректно.

## Следующие шаги

- [Быстрый старт](#quickstart) — защита первого приложения за 5 минут
- [Конфигурация](/ru/waf/configuration/) — настройка WAF
- [Движок правил](/ru/waf/rules/) — понимание конвейера обнаружения

---

## Быстрый старт {#quickstart}

Это руководство проведёт вас от нуля до полностью защищённого веб-приложения менее чем за 5 минут. По завершении WAF будет проксировать трафик на ваш бэкенд, блокировать распространённые атаки и записывать события безопасности.

::: tip Предварительные требования
Вам нужны установленные Docker и Docker Compose. Другие методы см. в [Руководстве по установке](/ru/waf/getting-started/installation).
:::

### Шаг 1: Запустите WAF

Клонируйте репозиторий и запустите все сервисы:

```bash
git clone https://github.com/sylvode/waf
cd waf
docker compose up -d
```

Убедитесь, что все контейнеры запущены:

```bash
docker compose ps
```

Ожидаемый вывод:

```
NAME         SERVICE     STATUS
waf      waf     running
postgres     postgres    running
```

### Шаг 2: Войдите в Admin UI

Откройте браузер и перейдите по адресу `http://localhost:9527`. Войдите с учётными данными по умолчанию:

- **Имя пользователя:** `admin`
- **Пароль:** `admin`

::: warning
Немедленно смените пароль по умолчанию после первого входа.
:::

### Шаг 3: Добавьте хост бэкенда

Добавьте первый защищённый хост через Admin UI или API:

**Через Admin UI:**
1. Перейдите в **Hosts** в боковой панели
2. Нажмите **Add Host**
3. Заполните:
   - **Host:** `example.com` (домен, который вы хотите защитить)
   - **Remote Host:** `192.168.1.100` (IP-адрес вашего бэкенд-сервера)
   - **Remote Port:** `8080` (порт вашего бэкенд-сервера)
   - **Guard Status:** Включён
4. Нажмите **Save**

**Через API:**

```bash
# Получить JWT-токен
TOKEN=$(curl -s -X POST http://localhost:9527/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' | jq -r '.token')

# Добавить хост
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "192.168.1.100",
    "remote_port": 8080,
    "guard_status": true
  }'
```

### Шаг 4: Проверьте защиту

Отправьте легитимный запрос через прокси:

```bash
curl -H "Host: example.com" http://localhost/
```

Вы должны получить обычный ответ от вашего бэкенда. Теперь проверьте, что WAF блокирует попытку SQL-инъекции:

```bash
curl -H "Host: example.com" "http://localhost/?id=1%20OR%201=1--"
```

Ожидаемый ответ: **403 Forbidden**

Проверьте попытку XSS:

```bash
curl -H "Host: example.com" "http://localhost/?q=<script>alert(1)</script>"
```

Ожидаемый ответ: **403 Forbidden**

Проверьте попытку обхода пути:

```bash
curl -H "Host: example.com" "http://localhost/../../etc/passwd"
```

Ожидаемый ответ: **403 Forbidden**

### Шаг 5: Мониторинг событий безопасности

Просматривайте заблокированные атаки в Admin UI:

1. Перейдите в **Security Events** в боковой панели
2. Вы должны увидеть заблокированные запросы из Шага 4
3. Каждое событие показывает тип атаки, исходный IP, совпавшее правило и временную метку

Или запросите события через API:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:9527/api/security-events
```

```json
{
  "events": [
    {
      "id": 1,
      "host": "example.com",
      "source_ip": "172.18.0.1",
      "attack_type": "sqli",
      "rule_id": "CRS-942100",
      "action": "block",
      "timestamp": "2026-03-21T10:05:32Z"
    }
  ]
}
```

### Шаг 6: Включите мониторинг в реальном времени (необязательно)

Подключитесь к WebSocket-эндпоинту для событий безопасности в реальном времени:

```bash
# Используя websocat или аналогичный WebSocket-клиент
websocat ws://localhost:9527/ws/events
```

События поступают в реальном времени по мере обнаружения и блокировки атак.

### Что у вас теперь есть

После выполнения этих шагов ваша конфигурация включает:

| Компонент | Статус |
|----------|--------|
| Reverse proxy | Прослушивает порты 80/443 |
| Движок WAF | 16-фазный конвейер обнаружения активен |
| Встроенные правила | OWASP CRS (310+ правил) включён |
| Admin UI | Работает на порту 9527 |
| PostgreSQL | Хранит конфигурацию, правила и события |
| Мониторинг в реальном времени | WebSocket-поток событий доступен |

### Следующие шаги

- [Движок правил](/ru/waf/rules/) — понимание работы движка правил YAML
- [Синтаксис YAML](/ru/waf/rules/#yaml-syntax) — изучение схемы правил для пользовательских правил
- [Reverse Proxy](/ru/waf/gateway/#reverse-proxy) — настройка балансировки нагрузки и маршрутизации
- [SSL/TLS](/ru/waf/gateway/#ssl-tls) — включение HTTPS с автоматическими сертификатами Let's Encrypt
- [Справочник конфигурации](/ru/waf/configuration/#reference) — тонкая настройка каждого аспекта WAF
