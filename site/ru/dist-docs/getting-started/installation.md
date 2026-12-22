---
title: Установка
description: Запуск Dist через Docker, Docker Compose или сборку из исходников. Включает настройку хранилища и конфигурацию переменных окружения.
---

# Установка

Dist распространяется в виде единого Docker-образа и как самостоятельный бинарник. Рекомендуемый способ — Docker.

## Docker (рекомендуется)

### Быстрый запуск

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  -e DIST_ADMIN_TOKEN=your-secret-admin-token \
  -e DIST_UPLOAD_TOKEN=your-secret-upload-token \
  -e DIST_PRIMARY_DOMAIN=https://dist.example.com \
  dist/dist:latest
```

Откройте `http://localhost:8000/admin` для доступа к панели управления.

### Docker Compose

Создайте файл `docker-compose.yml`:

```yaml
services:
  dist:
    image: dist/dist:latest
    ports:
      - "8000:8000"
    volumes:
      - ./data:/data
      - ./uploads:/app/uploads
    environment:
      DIST_ADMIN_TOKEN: your-secret-admin-token
      DIST_UPLOAD_TOKEN: your-secret-upload-token
      DIST_PRIMARY_DOMAIN: https://dist.example.com
    restart: unless-stopped
```

Запустите:

```bash
docker compose up -d
```

## Сборка из исходников

### Предварительные требования

| Инструмент | Версия | Описание |
|------------|--------|----------|
| Go | 1.22+ | Компилятор Go |
| Node.js | 18+ | Сборка фронтенда |
| pnpm | 8+ | Менеджер пакетов Node |

### Шаги сборки

```bash
# Клонировать репозиторий
git clone https://github.com/sylvode/dist.git
cd dist

# Собрать фронтенд
cd frontend
pnpm install
pnpm build
cd ..

# Собрать бинарник (со встроенным фронтендом)
go build -o dist ./cmd/dist

# Запустить
DIST_ADMIN_TOKEN=secret DIST_UPLOAD_TOKEN=upload-secret ./dist
```

## Тома и хранилище

| Путь в контейнере | Описание | Требуется ли |
|-------------------|----------|:------------:|
| `/data` | SQLite база данных | Да |
| `/app/uploads` | Загруженные файлы (без S3) | Без S3 |

::: warning Постоянство данных
Обязательно монтируйте том `/data`. Без него база данных будет удалена при перезапуске контейнера.
:::

## Первоначальная настройка

После запуска установите необходимые переменные окружения:

```bash
# Обязательные
DIST_ADMIN_TOKEN=<случайная-строка>       # Для операций администратора
DIST_UPLOAD_TOKEN=<случайная-строка>      # Для загрузки артефактов CI/CD
DIST_PRIMARY_DOMAIN=https://dist.example.com  # Публичный URL (для iOS OTA)

# Опциональные
DIST_PORT=8000                            # По умолчанию: 8000
DIST_DATA_DIR=/data                       # По умолчанию: /data
```

Полный список параметров конфигурации см. в разделе [Конфигурация](../configuration/).

## Следующие шаги

- [Быстрый старт](./quickstart) — загрузка первого приложения
- [Конфигурация](../configuration/) — все переменные окружения
- [Деплой](../deployment/docker) — продакшн с обратным прокси
