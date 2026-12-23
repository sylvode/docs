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
  ghcr.io/sylvode/dist:latest
```

Откройте `http://localhost:8000/admin` для доступа к панели управления.

### Docker Compose

Создайте файл `docker-compose.yml`:

```yaml
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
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

Полный список параметров конфигурации см. в разделе [Конфигурация](/ru/dist/deployment/#configuration).

## Следующие шаги

- [Быстрый старт](#quickstart) — загрузка первого приложения
- [Конфигурация](/ru/dist/deployment/#configuration) — все переменные окружения
- [Деплой](/ru/dist/deployment/#docker) — продакшн с обратным прокси

---

## Быстрый старт {#quickstart}

Это руководство поможет загрузить первое приложение и получить ссылку для дистрибуции за 5 минут.

### Шаг 1: Запустите Dist

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  -e DIST_ADMIN_TOKEN=admin-secret \
  -e DIST_UPLOAD_TOKEN=upload-secret \
  -e DIST_PRIMARY_DOMAIN=http://localhost:8000 \
  ghcr.io/sylvode/dist:latest
```

### Шаг 2: Создайте продукт

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: admin-secret" \
  -H "Content-Type: application/json" \
  -d '{"name": "My App", "slug": "my-app", "description": "My first app"}'
```

Ответ:

```json
{
  "ok": true,
  "data": {
    "id": 1,
    "slug": "my-app",
    "name": "My App"
  }
}
```

### Шаг 3: Создайте вариант

```bash
curl -X POST http://localhost:8000/admin/api/products/1/variants \
  -H "X-Auth-Token: admin-secret" \
  -H "Content-Type: application/json" \
  -d '{"platform": "android", "name": "Android", "description": "Android release"}'
```

### Шаг 4: Загрузите релиз

Загрузите APK-файл (или IPA для iOS):

```bash
curl -X POST http://localhost:8000/upload/api/variants/1/releases \
  -H "X-Auth-Token: upload-secret" \
  -F "file=@MyApp.apk" \
  -F "changelog=First release"
```

Для IPA и APK версия и номер билда извлекаются автоматически. Для других форматов укажите их явно:

```bash
curl -X POST http://localhost:8000/upload/api/variants/1/releases \
  -H "X-Auth-Token: upload-secret" \
  -F "file=@MyApp.dmg" \
  -F "version=1.0.0" \
  -F "build=100" \
  -F "changelog=First release"
```

### Шаг 5: Поделитесь ссылкой для скачивания

После загрузки откройте страницу продукта в браузере:

```
http://localhost:8000/d/my-app
```

Эта страница предоставляет:
- **iOS**: кнопку «Установить» через `itms-services://`
- **Android**: прямую ссылку для скачивания APK
- **Desktop**: ссылки для скачивания по платформам

### Следующие шаги

- [Продукты и варианты](/ru/dist/products/) — управление несколькими приложениями
- [iOS дистрибуция](/ru/dist/distribution/#ios) — настройка UDID-привязки и Apple Developer API
- [REST API](/ru/dist/api/) — интеграция с CI/CD-пайплайном
- [Конфигурация](/ru/dist/deployment/#configuration) — S3-хранилище, токены и настройки домена
