---
title: Дистрибуция
description: "Как Dist раздаёт приложения: публичные страницы дистрибуции, поток загрузки по платформам, отслеживание событий и аналитика скачиваний."
---
# Дистрибуция

Dist предоставляет публичные страницы дистрибуции, с которых конечные пользователи могут скачивать и устанавливать приложения. Поведение дистрибуции зависит от платформы.

## Публичная страница дистрибуции

Каждый продукт имеет публичную страницу по адресу:

```
https://dist.example.com/d/{slug}
```

На этой странице отображаются все активные варианты и их последние активные релизы. Пользователи видят кнопки установки или скачивания, соответствующие их платформе.

## Поток дистрибуции

```mermaid
sequenceDiagram
    participant User
    participant Browser
    participant Dist
    participant Storage

    User->>Browser: Открывает /d/{slug}
    Browser->>Dist: GET /d/{slug}
    Dist->>Browser: Страница дистрибуции (HTML)
    User->>Browser: Нажимает Install/Download
    Browser->>Dist: Запрос манифеста или файла
    Dist->>Storage: Получить файл
    Storage->>Dist: Данные файла
    Dist->>Browser: Файл или манифест
    Dist->>Dist: Записать событие скачивания
```

## Поведение по платформам

| Платформа | Поведение при нажатии кнопки |
|-----------|------------------------------|
| iOS | Открывает `itms-services://` — iOS запускает OTA установку |
| Android | Прямое скачивание APK |
| macOS | Прямое скачивание файла (DMG/PKG/ZIP) |
| Windows | Прямое скачивание файла (EXE/MSI/ZIP) |
| Linux | Прямое скачивание файла (DEB/RPM/AppImage) |

## Отслеживание событий

Dist автоматически записывает события скачивания для каждого релиза. Доступно через API администратора:

```bash
curl https://dist.example.com/admin/api/releases/{release_id}/events \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

Каждое событие содержит:
- Временную метку скачивания
- User-Agent (тип устройства/браузера)
- IP-адрес (опционально, в зависимости от настроек приватности)

## Счётчики скачиваний

Счётчик `downloads` релиза увеличивается при каждом обращении к файлу. Просматривайте счётчики через Admin API или панель управления.

```bash
curl https://dist.example.com/admin/api/variants/1/releases \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
# В ответе: "downloads": 142
```

## Следующие шаги

- [Дистрибуция iOS](#ios) — OTA установка и привязка UDID
- [Дистрибуция Android](#android) — скачивание APK
- [Дистрибуция Desktop](#desktop) — macOS, Windows, Linux

---

## Дистрибуция iOS {#ios}

Dist поддерживает iOS OTA (Over-The-Air) установку через протокол `itms-services://`. Это позволяет распространять IPA-файлы напрямую, без App Store.

### Требования iOS OTA

- **HTTPS обязателен**: iOS требует валидного TLS-сертификата. Самоподписанные сертификаты не поддерживаются.
- **Корректный `DIST_PRIMARY_DOMAIN`**: Манифест plist использует этот URL для ссылок на IPA.
- **Подписанный IPA**: Файл IPA должен быть подписан действующим Apple-сертификатом.

### Поток OTA установки

```mermaid
sequenceDiagram
    participant iPhone
    participant Safari
    participant Dist

    iPhone->>Safari: Открывает /d/{slug}
    Safari->>Dist: GET /d/{slug}
    Dist->>Safari: Страница с ссылкой itms-services://
    Safari->>Dist: GET /ios/manifest/{release_id}.plist
    Dist->>Safari: Манифест plist (bundle-id, version, IPA URL)
    Safari->>Dist: GET /uploads/{ipa_path}
    Dist->>Safari: IPA файл (стриминг)
    Safari->>iPhone: iOS начинает установку
```

### Привязка UDID

Для iOS-вариантов Dist поддерживает привязку UDID для управления тестовыми устройствами. UDID (Unique Device Identifier) — это уникальный идентификатор устройства, необходимый для добавления устройств в Apple Developer provisioning profiles.

#### Поток привязки UDID

```mermaid
sequenceDiagram
    participant iPhone
    participant Safari
    participant Dist
    participant AppleDev as Apple Developer API

    iPhone->>Safari: Открывает /d/{slug}/register
    Safari->>Dist: GET /ios/register/{variant_id}
    Dist->>Safari: Файл .mobileconfig (с callback URL)
    Safari->>iPhone: Предложение установить профиль
    iPhone->>iPhone: Пользователь устанавливает профиль
    iPhone->>Dist: POST /ios/callback (с UDID)
    Dist->>Dist: Сохраняет UDID устройства
    Dist->>AppleDev: Регистрирует устройство (опционально)
```

#### Конфигурация Apple Developer API

Для автоматической регистрации устройств настройте Apple Developer API:

```bash
curl -X PUT https://dist.example.com/admin/api/settings \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "apple_key_id": "YOUR_KEY_ID",
    "apple_issuer_id": "YOUR_ISSUER_ID",
    "apple_private_key": "-----BEGIN EC PRIVATE KEY-----\n..."
  }'
```

#### Просмотр зарегистрированных устройств

```bash
curl https://dist.example.com/admin/api/ios/devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Синхронизация устройств с Apple Developer

```bash
curl -X POST https://dist.example.com/admin/api/ios/sync \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Устранение неполадок iOS

| Проблема | Причина | Решение |
|----------|---------|---------|
| «Unable to Install» | Нет HTTPS | Настройте TLS-сертификат |
| Неверные URL в манифесте | Неверный `PRIMARY_DOMAIN` | Установите корректный `DIST_PRIMARY_DOMAIN` |
| Профиль установился, устройство не зарегистрировано | Недоступный callback URL | Проверьте сетевую доступность `primary_domain` |
| «IPA signing expired» | Истёк provisioning profile | Перезагрузите IPA с валидным сертификатом |

Подробнее см. в разделе [Устранение неполадок](/ru/dist/troubleshooting/).

### Следующие шаги

- [Дистрибуция Android](#android) — скачивание APK
- [Дистрибуция Desktop](#desktop) — macOS, Windows, Linux
- [Admin API](/ru/dist/api/#admin) — управление устройствами через API

---

## Дистрибуция Android {#android}

Dist раздаёт Android-приложения в виде прямых скачиваний APK. Для Android не требуется специальная настройка — загрузите APK, и страница дистрибуции сформируется автоматически.

### Поток скачивания APK

Когда пользователь нажимает кнопку скачивания на Android-устройстве:

1. Браузер запрашивает APK у Dist
2. Dist стримит файл из хранилища
3. Браузер скачивает APK
4. Пользователь открывает APK для установки

::: warning Установка из неизвестных источников
Android блокирует установку APK из источников, отличных от Google Play, по умолчанию. Пользователи должны разрешить установку из неизвестных источников в настройках безопасности. Dist автоматически показывает эту инструкцию на странице дистрибуции.
:::

### Умное извлечение метаданных

При загрузке APK Dist автоматически извлекает:

- **Версию** из `AndroidManifest.xml` (атрибут `versionName`)
- **Номер билда** из `AndroidManifest.xml` (атрибут `versionCode`)
- **Имя пакета** (applicationId)

Поэтому при загрузке APK поля `version` и `build` указывать необязательно:

```bash
curl -X POST https://dist.example.com/upload/api/variants/{variant_id}/releases \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "file=@app-release.apk" \
  -F "changelog=Bug fixes"
# version и build извлекаются автоматически
```

### Загрузка APK через CI/CD

#### GitHub Actions

```yaml
name: Upload to Dist

on:
  push:
    tags:
      - 'v*'

jobs:
  upload:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Build APK
        run: ./gradlew assembleRelease

      - name: Upload to Dist
        run: |
          curl -X POST ${{ secrets.DIST_URL }}/upload/api/variants/${{ secrets.ANDROID_VARIANT_ID }}/releases \
            -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
            -F "file=@app/build/outputs/apk/release/app-release.apk" \
            -F "changelog=Release ${{ github.ref_name }}"
```

### Проверка загруженного релиза

После загрузки убедитесь, что метаданные извлечены корректно:

```bash
curl https://dist.example.com/admin/api/variants/{variant_id}/releases \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

В ответе проверьте поля `version` и `build`.

### Следующие шаги

- [Дистрибуция iOS](#ios) — OTA установка для iPhone/iPad
- [Дистрибуция Desktop](#desktop) — macOS, Windows, Linux
- [Upload API](/ru/dist/api/#upload) — полная документация API загрузки

---

## Дистрибуция Desktop {#desktop}

Dist поддерживает дистрибуцию десктопных приложений для macOS, Windows и Linux. В отличие от мобильных платформ, десктопные файлы всегда скачиваются напрямую.

### Поддерживаемые форматы

| Платформа | Форматы | Примечание |
|-----------|---------|------------|
| macOS | `.dmg`, `.pkg`, `.zip` | DMG — наиболее распространённый |
| Windows | `.exe`, `.msi`, `.zip` | EXE или MSI для установщиков |
| Linux | `.deb`, `.rpm`, `.AppImage`, `.tar.gz` | AppImage — универсальный формат |

### Несколько архитектур

Для поддержки нескольких архитектур создайте отдельные варианты:

```bash
# macOS Apple Silicon
curl -X POST .../products/1/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -d '{"platform": "macos", "name": "macOS (Apple Silicon)", "description": "arm64"}'

# macOS Intel
curl -X POST .../products/1/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -d '{"platform": "macos", "name": "macOS (Intel)", "description": "x86_64"}'
```

### Метаданные при загрузке

Для десктопных форматов умное извлечение метаданных недоступно. Всегда указывайте `version` и `build` явно:

```bash
curl -X POST https://dist.example.com/upload/api/variants/{variant_id}/releases \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "file=@MyApp.dmg" \
  -F "version=2.1.0" \
  -F "build=210" \
  -F "changelog=New features in 2.1"
```

### CI/CD матрица сборки

Пример GitHub Actions для нескольких платформ:

```yaml
name: Build and Upload

on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    strategy:
      matrix:
        include:
          - os: macos-latest
            arch: arm64
            variant_id_secret: DIST_MACOS_ARM64_VARIANT_ID
            artifact: MyApp-arm64.dmg
          - os: macos-13
            arch: x86_64
            variant_id_secret: DIST_MACOS_X86_VARIANT_ID
            artifact: MyApp-x86_64.dmg
          - os: windows-latest
            arch: x86_64
            variant_id_secret: DIST_WINDOWS_VARIANT_ID
            artifact: MyApp-Setup.exe
          - os: ubuntu-latest
            arch: x86_64
            variant_id_secret: DIST_LINUX_VARIANT_ID
            artifact: MyApp.AppImage

    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4

      - name: Build
        run: ./build.sh --arch ${{ matrix.arch }}

      - name: Upload to Dist
        run: |
          curl -X POST ${{ secrets.DIST_URL }}/upload/api/variants/${{ secrets[matrix.variant_id_secret] }}/releases \
            -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
            -F "file=@dist/${{ matrix.artifact }}" \
            -F "version=${{ github.ref_name }}" \
            -F "build=${{ github.run_number }}" \
            -F "changelog=Release ${{ github.ref_name }}"
```

### Публичная страница дистрибуции

На странице `/d/{slug}` десктопные варианты отображаются с кнопками скачивания, сгруппированными по платформе. Если для одной платформы несколько вариантов (например, arm64 и x86_64 для macOS) — они показываются как отдельные варианты.

### Следующие шаги

- [Дистрибуция iOS](#ios) — OTA установка для iPhone/iPad
- [Дистрибуция Android](#android) — скачивание APK
- [Upload API](/ru/dist/api/#upload) — полная документация API загрузки
