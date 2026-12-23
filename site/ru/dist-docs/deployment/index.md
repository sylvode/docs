---
title: Развертывание и конфигурация
---

# Развертывание и конфигурация

---

## Деплой через Docker {#docker}

Dist предоставляет официальный Docker-образ для простого деплоя.

### Docker Compose (рекомендуется)

Создайте файл `docker-compose.yml`:

```yaml
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    ports:
      - "127.0.0.1:8000:8000"   # Привязка только к localhost (обратный прокси снаружи)
    volumes:
      - ./data:/data             # Постоянное хранение базы данных
      - ./uploads:/app/uploads   # Постоянное хранение файлов (без S3)
    environment:
      DIST_ADMIN_TOKEN: ${DIST_ADMIN_TOKEN}
      DIST_UPLOAD_TOKEN: ${DIST_UPLOAD_TOKEN}
      DIST_PRIMARY_DOMAIN: ${DIST_PRIMARY_DOMAIN}
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 10s
```

Создайте файл `.env`:

```bash
DIST_ADMIN_TOKEN=your-random-admin-token-here
DIST_UPLOAD_TOKEN=your-random-upload-token-here
DIST_PRIMARY_DOMAIN=https://dist.example.com
```

Запустите:

```bash
docker compose up -d
```

### Тома

| Том | Описание | Постоянный |
|-----|----------|:----------:|
| `/data` | SQLite база данных | Да (обязательно) |
| `/app/uploads` | Загруженные файлы | Да (без S3) |

::: warning Потеря данных
Не запускайте Dist без монтированных томов в продакшн-окружении. При удалении контейнера без томов все данные и файлы будут потеряны.
:::

### Multi-arch образы

Dist предоставляет образы для нескольких архитектур:

- `linux/amd64` — x86-64 серверы
- `linux/arm64` — ARM-серверы (AWS Graviton, Apple M-chips и т.д.)

Docker автоматически выбирает нужную архитектуру при использовании `latest`-тега.

### Управление контейнером

```bash
# Просмотр логов
docker compose logs -f dist

# Статус и здоровье
docker compose ps

# Перезапуск
docker compose restart dist

# Обновление до новой версии
docker compose pull
docker compose up -d

# Остановка
docker compose down
```

### Мониторинг здоровья

Dist предоставляет эндпоинт `/health`:

```bash
curl http://localhost:8000/health
# {"ok": true}
```

Используйте его в healthcheck-конфигурации Docker или внешних системах мониторинга.

### Следующие шаги

- [Продакшн деплой](#production) — обратный прокси, HTTPS, резервные копии
- [Конфигурация](#configuration) — все переменные окружения

---

## Продакшн деплой {#production}

Это руководство описывает продакшн-деплой Dist с правильно настроенным HTTPS, обратным прокси и резервным копированием.

### Обратный прокси

#### Caddy (рекомендуется)

Caddy автоматически получает и обновляет TLS-сертификаты от Let's Encrypt:

```
# /etc/caddy/Caddyfile
dist.example.com {
    reverse_proxy localhost:8000
}
```

Перезапустите Caddy:

```bash
sudo systemctl reload caddy
```

#### Nginx

```nginx
server {
    listen 80;
    server_name dist.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name dist.example.com;

    ssl_certificate /etc/letsencrypt/live/dist.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/dist.example.com/privkey.pem;

    # Разрешить большие загрузки файлов
    client_max_body_size 2G;

    # Отключить буферизацию для лучшей работы со стримингом
    proxy_request_buffering off;
    proxy_buffering off;

    # Увеличить таймауты для больших файлов
    proxy_read_timeout 600s;
    proxy_send_timeout 600s;

    location / {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Для Nginx получите сертификаты через Certbot:

```bash
sudo certbot --nginx -d dist.example.com
```

### Чеклист безопасности

- [ ] `DIST_PRIMARY_DOMAIN` установлен в корректный публичный HTTPS URL
- [ ] `DIST_ADMIN_TOKEN` — криптографически случайная строка (минимум 32 символа)
- [ ] `DIST_UPLOAD_TOKEN` — отдельный токен, не совпадающий с admin token
- [ ] Порт 8000 привязан только к `127.0.0.1` (не `0.0.0.0`)
- [ ] TLS-сертификат действителен и автоматически обновляется
- [ ] Тома для данных и uploads монтированы (не хранятся внутри контейнера)
- [ ] Настроено резервное копирование базы данных (см. ниже)

### Стратегия резервного копирования

#### Скрипт резервного копирования базы данных

```bash
#!/bin/bash
# /opt/scripts/backup-dist.sh

BACKUP_DIR=/backups/dist
DB_PATH=/opt/dist/data/dist.db
DATE=$(date +%Y%m%d-%H%M%S)
KEEP_DAYS=30

mkdir -p "${BACKUP_DIR}"

# SQLite онлайн-резервная копия
sqlite3 "${DB_PATH}" ".backup '${BACKUP_DIR}/dist-${DATE}.db'"

# Удалить старые резервные копии
find "${BACKUP_DIR}" -name "dist-*.db" -mtime +${KEEP_DAYS} -delete

echo "Backup completed: ${BACKUP_DIR}/dist-${DATE}.db"
```

Добавьте в cron:

```bash
# Ежедневное резервное копирование в 02:00
0 2 * * * /opt/scripts/backup-dist.sh >> /var/log/dist-backup.log 2>&1
```

#### Резервное копирование файлов

Если используется локальное хранилище (не S3), регулярно создавайте резервные копии директории uploads:

```bash
rsync -av /opt/dist/uploads/ /backups/dist/uploads/
```

При использовании S3 — резервирование файлов обеспечивается S3.

### Полный docker-compose для продакшн

```yaml
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    ports:
      - "127.0.0.1:8000:8000"
    volumes:
      - ./data:/data
      - ./uploads:/app/uploads
    environment:
      DIST_ADMIN_TOKEN: ${DIST_ADMIN_TOKEN}
      DIST_UPLOAD_TOKEN: ${DIST_UPLOAD_TOKEN}
      DIST_PRIMARY_DOMAIN: ${DIST_PRIMARY_DOMAIN}
      # Опционально: S3
      # DIST_S3_ENDPOINT: ${DIST_S3_ENDPOINT}
      # DIST_S3_BUCKET: ${DIST_S3_BUCKET}
      # DIST_S3_REGION: ${DIST_S3_REGION}
      # DIST_S3_ACCESS_KEY: ${DIST_S3_ACCESS_KEY}
      # DIST_S3_SECRET_KEY: ${DIST_S3_SECRET_KEY}
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 10s
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### Следующие шаги

- [Устранение неполадок](/ru/dist/troubleshooting/) — частые проблемы продакшн-деплоя
- [Конфигурация](#configuration) — полный список переменных окружения

---

## Конфигурация {#configuration}

Dist конфигурируется через переменные окружения или файл `config.json`. Переменные окружения имеют приоритет над файлом конфигурации.

### Переменные окружения

#### Основные настройки

| Переменная | По умолчанию | Описание |
|-----------|-------------|----------|
| `DIST_PORT` | `8000` | Порт HTTP-сервера |
| `DIST_DATA_DIR` | `/data` | Директория для SQLite-базы данных |
| `DIST_PRIMARY_DOMAIN` | `http://localhost:8000` | Публичный URL (используется в iOS-манифестах) |
| `DIST_UPLOAD_DIR` | `/app/uploads` | Директория для хранения файлов (без S3) |

#### Аутентификация

| Переменная | Описание |
|-----------|----------|
| `DIST_ADMIN_TOKEN` | Токен для административных операций |
| `DIST_UPLOAD_TOKEN` | Токен для загрузки артефактов CI/CD |

::: warning Безопасность токенов
Используйте криптографически случайные токены длиной не менее 32 символов. Храните их в секретах CI/CD, а не в коде.

```bash
# Генерация безопасного токена
openssl rand -hex 32
```
:::

#### S3-совместимое хранилище

| Переменная | Описание |
|-----------|----------|
| `DIST_S3_ENDPOINT` | URL эндпоинта S3 (например, `https://s3.amazonaws.com`) |
| `DIST_S3_BUCKET` | Имя S3-бакета |
| `DIST_S3_REGION` | Регион S3 (например, `us-east-1`) |
| `DIST_S3_ACCESS_KEY` | AWS Access Key ID |
| `DIST_S3_SECRET_KEY` | AWS Secret Access Key |

При установке `DIST_S3_ENDPOINT` загруженные файлы хранятся в S3, а не локально.

### Файл config.json

Альтернативно, создайте файл `config.json`:

```json
{
  "port": 8000,
  "data_dir": "/data",
  "upload_dir": "/app/uploads",
  "primary_domain": "https://dist.example.com",
  "admin_token": "your-admin-token",
  "upload_token": "your-upload-token",
  "s3": {
    "endpoint": "https://s3.amazonaws.com",
    "bucket": "my-app-dist",
    "region": "us-east-1",
    "access_key": "AKIAIOSFODNN7EXAMPLE",
    "secret_key": "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
  }
}
```

Укажите путь к файлу при запуске:

```bash
./dist --config /path/to/config.json
```

### Важность DIST_PRIMARY_DOMAIN

`DIST_PRIMARY_DOMAIN` используется для генерации ссылок в iOS-манифестах plist. Если он установлен неверно, iOS OTA-установка не будет работать.

- Должен начинаться с `https://` (iOS требует HTTPS)
- Должен быть полным публичным URL (без завершающего слэша)
- Примеры: `https://dist.example.com`, `https://apps.company.internal`

### Настройки S3 и CDN

Использование S3-совместимого хранилища (Cloudflare R2, MinIO, AWS S3):

```bash
# AWS S3
DIST_S3_ENDPOINT=https://s3.amazonaws.com
DIST_S3_BUCKET=my-dist-bucket
DIST_S3_REGION=us-east-1
DIST_S3_ACCESS_KEY=AKIAIOSFODNN7EXAMPLE
DIST_S3_SECRET_KEY=...

# Cloudflare R2
DIST_S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
DIST_S3_BUCKET=dist-dist
DIST_S3_REGION=auto
DIST_S3_ACCESS_KEY=<r2-access-key>
DIST_S3_SECRET_KEY=<r2-secret-key>
```

### Следующие шаги

- [Деплой через Docker](#docker) — настройка контейнера
- [Продакшн деплой](#production) — обратный прокси, HTTPS, резервные копии
- [Admin API](/ru/dist/api/#admin) — настройка Apple Developer API через API
