---
title: Dist — Дистрибуция приложений
description: "Dist: самохостируемая платформа дистрибуции мобильных и десктопных приложений. iOS OTA, Android APK, macOS/Windows/Linux — всё в одном месте."
---
# Dist — Дистрибуция приложений

Dist — это самохостируемая платформа дистрибуции приложений, созданная для команд, которым нужно распространять мобильные и десктопные приложения без зависимости от публичных магазинов. Поддерживаются iOS OTA (Over-The-Air), Android APK, macOS DMG, Windows EXE/MSI и Linux-пакеты.

## Ключевые возможности

- **iOS OTA** — распространение IPA-файлов через `itms-services://` без App Store
- **Android** — прямая раздача APK с поддержкой умного извлечения метаданных
- **Desktop** — macOS, Windows и Linux с единой точкой управления
- **Привязка UDID** — регистрация тестовых устройств iOS и синхронизация с Apple Developer API
- **Управление релизами** — продукты → варианты → релизы с историей и аналитикой
- **REST API** — полный API для автоматизации CI/CD
- **Единый бинарник** — Go-бэкенд со встроенным фронтендом, работает с одного бинарника

## Модель данных

```mermaid
erDiagram
    Product {
        int id PK
        string slug UK
        string name
        string description
    }

    Variant {
        int id PK
        int product_id FK
        string platform
        string name
        string description
    }

    Release {
        int id PK
        int variant_id FK
        string version
        string build
        string file_path
        string changelog
        bool active
        int downloads
    }

    Product ||--o{ Variant : has
    Variant ||--o{ Release : has
```

**Продукт** — верхний уровень (например, «Моё приложение»). **Вариант** — конкретная платформа или флейвор (iOS, Android, macOS). **Релиз** — конкретный файл с версией и билдом.

## Разделы документации

| Раздел | Описание |
|--------|----------|
| [Установка](/ru/dist/getting-started/installation) | Docker и сборка из исходников |
| [Быстрый старт](/ru/dist/getting-started/installation#quickstart) | Первая загрузка за 5 минут |
| [Продукты](/ru/dist/products/) | Управление продуктами и вариантами |
| [Дистрибуция](/ru/dist/distribution/) | iOS OTA, Android, Desktop |
| [API](/ru/dist/api/) | REST API и аутентификация |
| [Конфигурация](/ru/dist/deployment/#configuration) | Все настройки |
| [Деплой](./deployment/) | Docker и продакшн-окружение |
| [Устранение неполадок](/ru/dist/troubleshooting/) | Часто встречающиеся проблемы |

## Технологический стек

| Компонент | Технология |
|-----------|------------|
| Бэкенд | Go + Gin |
| База данных | SQLite (через GORM) |
| Хранилище файлов | Локальная файловая система или S3-совместимое |
| Фронтенд | Vue 3 (встроен в бинарник) |
| Контейнеризация | Docker, multi-arch (amd64/arm64) |

## Следующие шаги

- [Установка](/ru/dist/getting-started/installation) — запуск Dist
- [Быстрый старт](/ru/dist/getting-started/installation#quickstart) — первая загрузка приложения
- [REST API](/ru/dist/api/) — интеграция с CI/CD
