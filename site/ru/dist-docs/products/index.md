---
title: Продукты
description: "Управление продуктами и вариантами в Dist: создание, обновление, организация нескольких приложений и платформ через API или панель администратора."
---
# Продукты

Продукты — это верхний уровень иерархии в Dist. Каждый продукт представляет одно приложение и содержит несколько вариантов для разных платформ.

## Создание продукта

**Через панель администратора:**

Откройте `http://your-domain/admin`, нажмите **New Product** и заполните форму.

**Через API:**

```bash
curl -X POST https://dist.example.com/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My App",
    "slug": "my-app",
    "description": "My mobile application"
  }'
```

### Поля продукта

| Поле | Тип | Обязательно | Описание |
|------|-----|:-----------:|----------|
| `name` | string | Да | Отображаемое название продукта |
| `slug` | string | Да | URL-идентификатор (только строчные буквы, цифры, дефисы) |
| `description` | string | Нет | Описание продукта |

Slug используется в публичных URL дистрибуции: `/d/{slug}`.

## Получение списка продуктов

```bash
curl https://dist.example.com/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## Обновление продукта

```bash
curl -X PUT https://dist.example.com/admin/api/products/1 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "My App Renamed"}'
```

## Удаление продукта

```bash
curl -X DELETE https://dist.example.com/admin/api/products/1 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

::: warning
Удаление продукта удаляет все связанные варианты, релизы и файлы. Это действие необратимо.
:::

## Варианты

Каждый продукт содержит один или несколько вариантов. Вариант представляет конкретную платформу или флейвор приложения (например, iOS, Android, macOS).

### Создание варианта

```bash
curl -X POST https://dist.example.com/admin/api/products/1/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "ios",
    "name": "iOS",
    "description": "iPhone and iPad"
  }'
```

### Поддерживаемые платформы

| Значение платформы | Описание |
|-------------------|----------|
| `ios` | iPhone/iPad через OTA |
| `android` | Android APK |
| `macos` | macOS DMG/PKG/ZIP |
| `windows` | Windows EXE/MSI/ZIP |
| `linux` | Linux DEB/RPM/AppImage |

Полное описание платформ см. в разделе [Варианты](#variants).

### Обновление варианта

```bash
curl -X PUT https://dist.example.com/admin/api/products/1/variants/1 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "iOS (Stable)"}'
```

### Удаление варианта

```bash
curl -X DELETE https://dist.example.com/admin/api/products/1/variants/1 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## Публичная страница дистрибуции

Каждый продукт имеет публичную страницу по адресу:

```
https://dist.example.com/d/{slug}
```

На этой странице посетители видят доступные платформы и могут скачать или установить последний активный релиз.

## Следующие шаги

- [Варианты](#variants) — платформы и конфигурация флейворов
- [Релизы](#releases) — загрузка и управление релизами
- [Дистрибуция iOS](/ru/dist/distribution/#ios) — OTA и привязка устройств

---

## Варианты {#variants}

Вариант — это конкретная платформа или флейвор продукта. Один продукт может иметь несколько вариантов (например, «iOS», «Android», «macOS»).

### Поддерживаемые платформы

| Платформа | Ожидаемые форматы файлов | Поведение установки |
|-----------|--------------------------|---------------------|
| `ios` | `.ipa` | OTA через `itms-services://` |
| `android` | `.apk` | Прямое скачивание APK |
| `macos` | `.dmg`, `.pkg`, `.zip` | Прямое скачивание |
| `windows` | `.exe`, `.msi`, `.zip` | Прямое скачивание |
| `linux` | `.deb`, `.rpm`, `.AppImage`, `.tar.gz` | Прямое скачивание |

### Создание варианта

```bash
curl -X POST https://dist.example.com/admin/api/products/{product_id}/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "ios",
    "name": "iOS",
    "description": "iPhone and iPad release"
  }'
```

#### Поля варианта

| Поле | Тип | Обязательно | Описание |
|------|-----|:-----------:|----------|
| `platform` | string | Да | Идентификатор платформы (см. таблицу выше) |
| `name` | string | Да | Отображаемое название варианта |
| `description` | string | Нет | Описание варианта |

### Несколько флейворов на одной платформе

Для одной платформы допускается несколько вариантов. Типичные сценарии:

- **Beta и Stable** — отдельные варианты iOS для бета-тестирования и стабильного релиза
- **Arm64 и x86_64** — отдельные варианты macOS для разных архитектур
- **Enterprise и Consumer** — разные флейворы одного приложения

```bash
# Стабильный вариант iOS
curl -X POST .../products/1/variants \
  -d '{"platform": "ios", "name": "iOS Stable"}'

# Бета-вариант iOS
curl -X POST .../products/1/variants \
  -d '{"platform": "ios", "name": "iOS Beta"}'
```

### Получение вариантов продукта

```bash
curl https://dist.example.com/admin/api/products/1/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Обновление варианта

```bash
curl -X PUT https://dist.example.com/admin/api/products/1/variants/2 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "iOS (Beta)", "description": "TestFlight alternative"}'
```

### Удаление варианта

```bash
curl -X DELETE https://dist.example.com/admin/api/products/1/variants/2 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

::: warning
Удаление варианта удаляет все его релизы и файлы. Это действие необратимо.
:::

### Поведение публичной страницы

На публичной странице дистрибуции (`/d/{slug}`) варианты группируются по платформе. Если для одной платформы существует несколько вариантов, они отображаются в виде отдельных вкладок или секций.

### Следующие шаги

- [Релизы](#releases) — загрузка и управление релизами
- [Дистрибуция iOS](/ru/dist/distribution/#ios) — настройка iOS OTA
- [API](/ru/dist/api/) — автоматизация через REST API

---

## Релизы {#releases}

Релиз — это конкретный файл сборки, привязанный к варианту продукта. Каждый релиз содержит файл, версию, номер билда и опциональный журнал изменений.

### Поля релиза

| Поле | Тип | Описание |
|------|-----|----------|
| `id` | int | Уникальный идентификатор |
| `variant_id` | int | Идентификатор варианта |
| `version` | string | Версия (например, `1.2.3`) |
| `build` | string | Номер билда (например, `456`) |
| `changelog` | string | Заметки о релизе (Markdown) |
| `file_path` | string | Путь к хранимому файлу |
| `file_size` | int64 | Размер файла в байтах |
| `active` | bool | Отображается ли релиз на публичной странице |
| `downloads` | int | Счётчик скачиваний |
| `created_at` | timestamp | Время загрузки |

### Загрузка релиза

#### Стандартная загрузка

```bash
curl -X POST https://dist.example.com/upload/api/variants/{variant_id}/releases \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "file=@MyApp.ipa" \
  -F "version=1.2.3" \
  -F "build=456" \
  -F "changelog=Bug fixes and improvements"
```

#### Умная загрузка (автоопределение метаданных)

Для IPA и APK Dist автоматически извлекает версию и номер билда:

```bash
curl -X POST https://dist.example.com/upload/api/variants/{variant_id}/releases \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "file=@MyApp.ipa" \
  -F "changelog=New features"
```

::: tip Умное извлечение
Умное извлечение работает для `.ipa` (iOS) и `.apk` (Android). Для десктопных форматов всегда указывайте `version` и `build` явно.
:::

### Активные релизы

Только **активные** релизы отображаются на публичной странице дистрибуции. По умолчанию новый загруженный релиз становится активным.

#### Активация/деактивация релиза

```bash
# Активировать релиз
curl -X PUT https://dist.example.com/admin/api/releases/5 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"active": true}'

# Деактивировать релиз
curl -X PUT https://dist.example.com/admin/api/releases/5 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"active": false}'
```

### Получение списка релизов

```bash
curl https://dist.example.com/admin/api/variants/1/releases \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Удаление релиза

```bash
curl -X DELETE https://dist.example.com/admin/api/releases/5 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Интеграция с CI/CD

#### GitHub Actions

```yaml
- name: Upload to Dist
  run: |
    curl -X POST ${{ secrets.DIST_URL }}/upload/api/variants/${{ secrets.VARIANT_ID }}/releases \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "file=@app-release.apk" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}"
```

#### GitLab CI

```yaml
upload:
  stage: deploy
  script:
    - |
      curl -X POST ${DIST_URL}/upload/api/variants/${VARIANT_ID}/releases \
        -H "X-Auth-Token: ${DIST_UPLOAD_TOKEN}" \
        -F "file=@app-release.ipa" \
        -F "changelog=${CI_COMMIT_MESSAGE}"
```

### Следующие шаги

- [API загрузки](/ru/dist/api/#upload) — полная документация Upload API
- [Дистрибуция iOS](/ru/dist/distribution/#ios) — OTA установка и привязка устройств
- [Дистрибуция Android](/ru/dist/distribution/#android) — скачивание APK
