---
title: REST API
description: "REST API Dist: аутентификация по токенам, скоупы upload и admin, формат ответов, коды ошибок и полный справочник эндпоинтов."
---
# REST API

Dist предоставляет REST API для автоматизации всех операций. API используется как CI/CD-системами для загрузки артефактов, так и инструментами администратора для управления контентом.

## Аутентификация

Все API-запросы используют аутентификацию по токену через заголовок `X-Auth-Token`:

```bash
curl https://dist.example.com/admin/api/products \
  -H "X-Auth-Token: YOUR_TOKEN"
```

### Скоупы токенов

| Скоуп | Переменная окружения | Доступ |
|-------|---------------------|--------|
| `upload` | `DIST_UPLOAD_TOKEN` | Загрузка релизов через Upload API |
| `admin` | `DIST_ADMIN_TOKEN` | Полный доступ ко всем операциям |

Токены с правами admin также принимаются на Upload API-эндпоинтах.

## Формат ответа

Все ответы API возвращаются в JSON в унифицированном формате:

### Успешный ответ

```json
{
  "ok": true,
  "data": { ... }
}
```

### Ответ с ошибкой

```json
{
  "ok": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Product not found"
  }
}
```

### Коды ошибок

| Код | HTTP-статус | Описание |
|-----|-------------|----------|
| `UNAUTHORIZED` | 401 | Отсутствующий или неверный токен |
| `FORBIDDEN` | 403 | Токен не имеет нужного скоупа |
| `NOT_FOUND` | 404 | Ресурс не найден |
| `VALIDATION_ERROR` | 422 | Неверные параметры запроса |
| `INTERNAL_ERROR` | 500 | Внутренняя ошибка сервера |

## Обзор эндпоинтов

### Upload API (`/upload/api/`)

Требует токен с правами `upload` или `admin`.

| Метод | Путь | Описание |
|-------|------|----------|
| `POST` | `/upload/api/variants/{id}/releases` | Загрузить новый релиз |

### Admin API (`/admin/api/`)

Требует токен с правами `admin`.

**Продукты:**

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/admin/api/products` | Список продуктов |
| `POST` | `/admin/api/products` | Создать продукт |
| `GET` | `/admin/api/products/{id}` | Получить продукт |
| `PUT` | `/admin/api/products/{id}` | Обновить продукт |
| `DELETE` | `/admin/api/products/{id}` | Удалить продукт |

**Варианты:**

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/admin/api/products/{id}/variants` | Список вариантов |
| `POST` | `/admin/api/products/{id}/variants` | Создать вариант |
| `PUT` | `/admin/api/products/{id}/variants/{id}` | Обновить вариант |
| `DELETE` | `/admin/api/products/{id}/variants/{id}` | Удалить вариант |

**Релизы:**

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/admin/api/variants/{id}/releases` | Список релизов |
| `PUT` | `/admin/api/releases/{id}` | Обновить релиз (active, changelog) |
| `DELETE` | `/admin/api/releases/{id}` | Удалить релиз |

**iOS устройства:**

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/admin/api/ios/devices` | Список зарегистрированных устройств |
| `POST` | `/admin/api/ios/sync` | Синхронизировать с Apple Developer |

**Настройки:**

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/admin/api/settings` | Получить настройки |
| `PUT` | `/admin/api/settings` | Обновить настройки |

## Следующие шаги

- [Upload API](#upload) — полная документация API загрузки
- [Admin API](#admin) — полная документация Admin API
- [Конфигурация](/ru/dist/deployment/#configuration) — управление токенами

---

## Upload API {#upload}

Upload API позволяет CI/CD-системам загружать релизы приложений в Dist. Он принимает токены обоих скоупов — upload и admin.

### Загрузка релиза

```
POST /upload/api/variants/{variant_id}/releases
Content-Type: multipart/form-data
X-Auth-Token: YOUR_UPLOAD_TOKEN
```

#### Параметры запроса

| Поле | Тип | Обязательно | Описание |
|------|-----|:-----------:|----------|
| `file` | file | Да | Файл приложения (IPA, APK, DMG, EXE, DEB и т.д.) |
| `version` | string | Нет* | Строка версии (например, `1.2.3`) |
| `build` | string | Нет* | Номер билда (например, `456`) |
| `changelog` | string | Нет | Заметки о релизе (поддерживает Markdown) |
| `active` | bool | Нет | Активировать релиз сразу (по умолчанию: `true`) |

*Для IPA и APK `version` и `build` извлекаются автоматически, если не указаны.

#### Стандартная загрузка

```bash
curl -X POST https://dist.example.com/upload/api/variants/3/releases \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "file=@MyApp.dmg" \
  -F "version=2.0.0" \
  -F "build=200" \
  -F "changelog=Major update with new features"
```

#### Умная загрузка (IPA/APK)

```bash
# Version и build извлекаются из бинарника
curl -X POST https://dist.example.com/upload/api/variants/1/releases \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "file=@MyApp.ipa" \
  -F "changelog=Bug fixes"
```

#### Пример ответа

```json
{
  "ok": true,
  "data": {
    "id": 42,
    "variant_id": 1,
    "version": "2.0.0",
    "build": "200",
    "changelog": "Major update with new features",
    "file_size": 52428800,
    "active": true,
    "downloads": 0,
    "created_at": "2024-01-15T10:30:00Z"
  }
}
```

### Примеры CI/CD

#### GitHub Actions

```yaml
name: Deploy to Dist

on:
  push:
    tags:
      - 'v*'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Build
        run: make build

      - name: Upload iOS to Dist
        run: |
          curl -f -X POST "${{ secrets.DIST_URL }}/upload/api/variants/${{ secrets.IOS_VARIANT_ID }}/releases" \
            -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
            -F "file=@build/MyApp.ipa" \
            -F "changelog=${{ github.event.head_commit.message }}"

      - name: Upload Android to Dist
        run: |
          curl -f -X POST "${{ secrets.DIST_URL }}/upload/api/variants/${{ secrets.ANDROID_VARIANT_ID }}/releases" \
            -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
            -F "file=@build/MyApp.apk" \
            -F "changelog=${{ github.event.head_commit.message }}"
```

#### GitLab CI

```yaml
stages:
  - build
  - deploy

deploy:dist:
  stage: deploy
  script:
    - |
      curl -f -X POST "${DIST_URL}/upload/api/variants/${IOS_VARIANT_ID}/releases" \
        -H "X-Auth-Token: ${DIST_UPLOAD_TOKEN}" \
        -F "file=@build/MyApp.ipa" \
        -F "version=${CI_COMMIT_TAG}" \
        -F "changelog=${CI_COMMIT_MESSAGE}"
  only:
    - tags
```

#### Shell-скрипт

```bash
#!/bin/bash
set -e

DIST_URL="${DIST_URL:-https://dist.example.com}"
VARIANT_ID="${1:?Usage: $0 <variant_id> <file>}"
FILE="${2:?Usage: $0 <variant_id> <file>}"

response=$(curl -f -s -X POST "${DIST_URL}/upload/api/variants/${VARIANT_ID}/releases" \
  -H "X-Auth-Token: ${DIST_UPLOAD_TOKEN:?DIST_UPLOAD_TOKEN not set}" \
  -F "file=@${FILE}" \
  -F "changelog=${CHANGELOG:-}")

echo "Upload successful:"
echo "${response}" | jq '.data | {id, version, build}'
```

### Следующие шаги

- [Admin API](#admin) — управление продуктами, вариантами и релизами
- [Релизы](/ru/dist/products/#releases) — управление релизами через панель администратора

---

## Admin API {#admin}

Admin API предоставляет полный доступ ко всем административным операциям. Требует токен с правами `admin`.

### Продукты

#### Список продуктов

```
GET /admin/api/products
```

```bash
curl https://dist.example.com/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Создание продукта

```
POST /admin/api/products
```

```bash
curl -X POST https://dist.example.com/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "My App", "slug": "my-app", "description": "My application"}'
```

#### Обновление продукта

```
PUT /admin/api/products/{id}
```

```bash
curl -X PUT https://dist.example.com/admin/api/products/1 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "My App v2", "description": "Updated description"}'
```

#### Удаление продукта

```
DELETE /admin/api/products/{id}
```

```bash
curl -X DELETE https://dist.example.com/admin/api/products/1 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Варианты

#### Список вариантов продукта

```
GET /admin/api/products/{product_id}/variants
```

#### Создание варианта

```
POST /admin/api/products/{product_id}/variants
```

```bash
curl -X POST https://dist.example.com/admin/api/products/1/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"platform": "ios", "name": "iOS", "description": "iPhone and iPad"}'
```

#### Обновление варианта

```
PUT /admin/api/products/{product_id}/variants/{variant_id}
```

#### Удаление варианта

```
DELETE /admin/api/products/{product_id}/variants/{variant_id}
```

### Релизы

#### Список релизов варианта

```
GET /admin/api/variants/{variant_id}/releases
```

```bash
curl https://dist.example.com/admin/api/variants/1/releases \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Обновление релиза

```
PUT /admin/api/releases/{id}
```

```bash
# Активировать/деактивировать или обновить changelog
curl -X PUT https://dist.example.com/admin/api/releases/5 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"active": false, "changelog": "Updated release notes"}'
```

#### Удаление релиза

```
DELETE /admin/api/releases/{id}
```

### События

Просмотр событий скачивания для релиза:

```
GET /admin/api/releases/{release_id}/events
```

```bash
curl https://dist.example.com/admin/api/releases/5/events \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### iOS устройства

#### Список зарегистрированных устройств

```
GET /admin/api/ios/devices
```

```bash
curl https://dist.example.com/admin/api/ios/devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Синхронизация с Apple Developer API

```
POST /admin/api/ios/sync
```

```bash
curl -X POST https://dist.example.com/admin/api/ios/sync \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

Регистрирует все сохранённые UDID в Apple Developer Portal. Требует настроенного Apple Developer API (Key ID, Issuer ID, Private Key).

### Настройки

#### Получить настройки

```
GET /admin/api/settings
```

#### Обновить настройки

```
PUT /admin/api/settings
```

```bash
curl -X PUT https://dist.example.com/admin/api/settings \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "apple_key_id": "ABC123DEF",
    "apple_issuer_id": "12345678-1234-1234-1234-123456789012",
    "apple_private_key": "-----BEGIN EC PRIVATE KEY-----\n..."
  }'
```

### Экспорт данных

Экспорт всех данных для резервного копирования или миграции:

```
GET /admin/api/export
```

```bash
curl https://dist.example.com/admin/api/export \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -o dist-export.json
```

### Следующие шаги

- [Upload API](#upload) — API загрузки для CI/CD
- [Конфигурация](/ru/dist/deployment/#configuration) — управление токенами и настройками
