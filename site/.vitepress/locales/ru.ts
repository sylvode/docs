import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Начало работы',
    collapsed: false,
    items: [
      { text: 'Обзор', link: '/ru/prx/' },
      { text: 'Установка', link: '/ru/prx/getting-started/installation' },
      { text: 'Быстрый старт', link: '/ru/prx/getting-started/quickstart' },
      { text: 'Мастер настройки', link: '/ru/prx/getting-started/onboarding' },
    ],
  },
  {
    text: 'Каналы',
    collapsed: false,
    items: [
      { text: 'Обзор', link: '/ru/prx/channels/' },
      { text: 'Telegram', link: '/ru/prx/channels/telegram' },
      { text: 'Discord', link: '/ru/prx/channels/discord' },
      { text: 'Slack', link: '/ru/prx/channels/slack' },
      { text: 'WhatsApp', link: '/ru/prx/channels/whatsapp' },
      { text: 'WhatsApp Web', link: '/ru/prx/channels/whatsapp-web' },
      { text: 'Signal', link: '/ru/prx/channels/signal' },
      { text: 'iMessage', link: '/ru/prx/channels/imessage' },
      { text: 'Matrix', link: '/ru/prx/channels/matrix' },
      { text: 'Электронная почта', link: '/ru/prx/channels/email' },
      { text: 'Lark / Feishu', link: '/ru/prx/channels/lark' },
      { text: 'DingTalk', link: '/ru/prx/channels/dingtalk' },
      { text: 'Mattermost', link: '/ru/prx/channels/mattermost' },
      { text: 'Nextcloud Talk', link: '/ru/prx/channels/nextcloud-talk' },
      { text: 'IRC', link: '/ru/prx/channels/irc' },
      { text: 'QQ', link: '/ru/prx/channels/qq' },
      { text: 'LINQ', link: '/ru/prx/channels/linq' },
      { text: 'CLI', link: '/ru/prx/channels/cli' },
    ],
  },
  {
    text: 'Провайдеры LLM',
    collapsed: false,
    items: [
      { text: 'Обзор', link: '/ru/prx/providers/' },
      { text: 'Anthropic (Claude)', link: '/ru/prx/providers/anthropic' },
      { text: 'OpenAI', link: '/ru/prx/providers/openai' },
      { text: 'Google Gemini', link: '/ru/prx/providers/google-gemini' },
      { text: 'OpenAI Codex', link: '/ru/prx/providers/openai-codex' },
      { text: 'GitHub Copilot', link: '/ru/prx/providers/github-copilot' },
      { text: 'Ollama', link: '/ru/prx/providers/ollama' },
      { text: 'AWS Bedrock', link: '/ru/prx/providers/aws-bedrock' },
      { text: 'GLM (Zhipu)', link: '/ru/prx/providers/glm' },
      { text: 'OpenRouter', link: '/ru/prx/providers/openrouter' },
      { text: 'Пользовательский совместимый', link: '/ru/prx/providers/custom-compatible' },
    ],
  },
  {
    text: 'Инструменты',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/tools/' },
      { text: 'Выполнение Shell', link: '/ru/prx/tools/shell' },
      { text: 'Операции с файлами', link: '/ru/prx/tools/file-operations' },
      { text: 'Инструменты памяти', link: '/ru/prx/tools/memory' },
      { text: 'Браузер', link: '/ru/prx/tools/browser' },
      { text: 'Веб-поиск', link: '/ru/prx/tools/web-search' },
      { text: 'HTTP-запросы', link: '/ru/prx/tools/http-request' },
      { text: 'Сессии и агенты', link: '/ru/prx/tools/sessions' },
      { text: 'Инструменты Cron', link: '/ru/prx/tools/cron-tools' },
      { text: 'Операции Git', link: '/ru/prx/tools/git' },
      { text: 'Обмен сообщениями', link: '/ru/prx/tools/messaging' },
      { text: 'Удаленные узлы', link: '/ru/prx/tools/nodes' },
      { text: 'Медиа', link: '/ru/prx/tools/media' },
      { text: 'Интеграция MCP', link: '/ru/prx/tools/mcp' },
      { text: 'SkillForge', link: '/ru/prx/tools/skillforge' },
      { text: 'Hooks', link: '/ru/prx/tools/hooks' },
    ],
  },
  {
    text: 'Среда выполнения агента',
    collapsed: true,
    items: [
      { text: 'Архитектура', link: '/ru/prx/agent/runtime' },
      { text: 'Цикл агента', link: '/ru/prx/agent/loop' },
      { text: 'Суб-агенты', link: '/ru/prx/agent/subagents' },
      { text: 'Воркер сессии', link: '/ru/prx/agent/session-worker' },
      { text: 'Бэкенды среды выполнения', link: '/ru/prx/agent/runtime-backends' },
      { text: 'Мультимодальность', link: '/ru/prx/agent/multimodal' },
    ],
  },
  {
    text: 'Система памяти',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/memory/' },
      { text: 'Бэкенд Markdown', link: '/ru/prx/memory/markdown' },
      { text: 'Бэкенд SQLite', link: '/ru/prx/memory/sqlite' },
      { text: 'Бэкенд PostgreSQL', link: '/ru/prx/memory/postgres' },
      { text: 'Векторные эмбеддинги', link: '/ru/prx/memory/embeddings' },
      { text: 'Очистка памяти', link: '/ru/prx/memory/hygiene' },
      { text: 'RAG', link: '/ru/prx/memory/rag' },
      { text: 'Lucid.so', link: '/ru/prx/memory/lucid' },
      { text: 'Векторный поиск', link: '/ru/prx/memory/vector-search' },
    ],
  },
  {
    text: 'Самоэволюция',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/self-evolution/' },
      { text: 'L1: Эволюция памяти', link: '/ru/prx/self-evolution/l1-memory' },
      { text: 'L2: Эволюция промптов', link: '/ru/prx/self-evolution/l2-prompt' },
      { text: 'L3: Эволюция стратегии', link: '/ru/prx/self-evolution/l3-strategy' },
      { text: 'Конвейер', link: '/ru/prx/self-evolution/pipeline' },
      { text: 'Безопасность', link: '/ru/prx/self-evolution/safety' },
      { text: 'Журнал решений', link: '/ru/prx/self-evolution/decision-log' },
      { text: 'Эксперименты', link: '/ru/prx/self-evolution/experiments' },
    ],
  },
  {
    text: 'Конфигурация',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/config/' },
      { text: 'Полный справочник', link: '/ru/prx/config/reference' },
      { text: 'Горячая перезагрузка', link: '/ru/prx/config/hot-reload' },
      { text: 'Переменные окружения', link: '/ru/prx/config/environment' },
    ],
  },
  {
    text: 'Плагины (WASM)',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/plugins/' },
      { text: 'Архитектура', link: '/ru/prx/plugins/architecture' },
      { text: 'Руководство разработчика', link: '/ru/prx/plugins/developer-guide' },
      { text: 'Хост-функции', link: '/ru/prx/plugins/host-functions' },
      { text: 'PDK', link: '/ru/prx/plugins/pdk' },
      { text: 'Примеры', link: '/ru/prx/plugins/examples' },
      { text: 'Шина событий', link: '/ru/prx/plugins/event-bus' },
    ],
  },
  {
    text: 'Шлюз',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/gateway/' },
      { text: 'HTTP API', link: '/ru/prx/gateway/http-api' },
      { text: 'WebSocket', link: '/ru/prx/gateway/websocket' },
      { text: 'Webhooks', link: '/ru/prx/gateway/webhooks' },
      { text: 'Middleware', link: '/ru/prx/gateway/middleware' },
      { text: 'Справочник API', link: '/ru/prx/gateway/api-reference' },
    ],
  },
  {
    text: 'Безопасность',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/security/' },
      { text: 'Движок политик', link: '/ru/prx/security/policy-engine' },
      { text: 'Сопряжение', link: '/ru/prx/security/pairing' },
      { text: 'Песочница', link: '/ru/prx/security/sandbox' },
      { text: 'Хранилище секретов', link: '/ru/prx/security/secrets' },
      { text: 'Модель угроз', link: '/ru/prx/security/threat-model' },
      { text: 'Процесс утверждения', link: '/ru/prx/security/approval' },
      { text: 'Журнал аудита', link: '/ru/prx/security/audit' },
    ],
  },
  {
    text: 'Маршрутизатор LLM',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/router/' },
      { text: 'Эвристическая маршрутизация', link: '/ru/prx/router/heuristic' },
      { text: 'KNN маршрутизация', link: '/ru/prx/router/knn' },
      { text: 'Automix', link: '/ru/prx/router/automix' },
    ],
  },
  {
    text: 'Каузальное дерево',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/causal-tree/' },
      { text: 'Конфигурация', link: '/ru/prx/causal-tree/configuration' },
    ],
  },
  {
    text: 'Планирование (Xin)',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/cron/' },
      { text: 'Heartbeat', link: '/ru/prx/cron/heartbeat' },
      { text: 'Задачи Cron', link: '/ru/prx/cron/tasks' },
    ],
  },
  {
    text: 'Удаленные узлы',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/nodes/' },
      { text: 'Протокол сопряжения', link: '/ru/prx/nodes/pairing' },
      { text: 'Протокол JSON-RPC', link: '/ru/prx/nodes/protocol' },
    ],
  },
  {
    text: 'Аутентификация',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/auth/' },
      { text: 'Поток OAuth2', link: '/ru/prx/auth/oauth2' },
      { text: 'Профили аутентификации', link: '/ru/prx/auth/profiles' },
      { text: 'Управление идентификацией', link: '/ru/prx/auth/identity' },
    ],
  },
  {
    text: 'Справочник CLI',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/cli/' },
      { text: 'prx agent', link: '/ru/prx/cli/agent' },
      { text: 'prx chat', link: '/ru/prx/cli/chat' },
      { text: 'prx daemon', link: '/ru/prx/cli/daemon' },
      { text: 'prx gateway', link: '/ru/prx/cli/gateway' },
      { text: 'prx onboard', link: '/ru/prx/cli/onboard' },
      { text: 'prx channel', link: '/ru/prx/cli/channel' },
      { text: 'prx cron', link: '/ru/prx/cli/cron' },
      { text: 'prx evolution', link: '/ru/prx/cli/evolution' },
      { text: 'prx auth', link: '/ru/prx/cli/auth' },
      { text: 'prx config', link: '/ru/prx/cli/config' },
      { text: 'prx doctor', link: '/ru/prx/cli/doctor' },
      { text: 'prx service', link: '/ru/prx/cli/service' },
      { text: 'prx skills', link: '/ru/prx/cli/skills' },
    ],
  },
  {
    text: 'Наблюдаемость',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/observability/' },
      { text: 'Prometheus', link: '/ru/prx/observability/prometheus' },
      { text: 'OpenTelemetry', link: '/ru/prx/observability/opentelemetry' },
      { text: 'Отслеживание затрат', link: '/ru/prx/observability/cost-tracking' },
    ],
  },
  {
    text: 'Туннель',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/tunnel/' },
      { text: 'Cloudflare Tunnel', link: '/ru/prx/tunnel/cloudflare' },
      { text: 'Tailscale Funnel', link: '/ru/prx/tunnel/tailscale' },
      { text: 'ngrok', link: '/ru/prx/tunnel/ngrok' },
    ],
  },
  {
    text: 'Устранение неполадок',
    collapsed: true,
    items: [
      { text: 'Частые ошибки', link: '/ru/prx/troubleshooting/' },
      { text: 'Диагностика', link: '/ru/prx/troubleshooting/diagnostics' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Начало работы', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/sd/' },
    { text: 'Установка', link: '/ru/sd/getting-started/installation' },
    { text: 'Быстрый старт', link: '/ru/sd/getting-started/quickstart' },
  ] },
  { text: 'Сканирование', collapsed: false, items: [
    { text: 'Сканирование файлов и каталогов', link: '/ru/sd/scanning/file-scan' },
    { text: 'Сканирование памяти', link: '/ru/sd/scanning/memory-scan' },
    { text: 'Обнаружение Rootkit', link: '/ru/sd/scanning/rootkit' },
    { text: 'Сканирование USB-устройств', link: '/ru/sd/scanning/usb-scan' },
  ] },
  { text: 'Движок обнаружения', collapsed: true, items: [
    { text: 'Обзор', link: '/ru/sd/detection/' },
    { text: 'Сопоставление хэшей', link: '/ru/sd/detection/hash-matching' },
    { text: 'Правила YARA', link: '/ru/sd/detection/yara-rules' },
    { text: 'Эвристический анализ', link: '/ru/sd/detection/heuristics' },
    { text: 'Поддерживаемые типы файлов', link: '/ru/sd/detection/file-types' },
  ] },
  { text: 'Защита в реальном времени', collapsed: true, items: [
    { text: 'Мониторинг файлов', link: '/ru/sd/realtime/monitor' },
    { text: 'Демон', link: '/ru/sd/realtime/daemon' },
    { text: 'Защита от вымогателей', link: '/ru/sd/realtime/ransomware' },
  ] },
  { text: 'Разведка угроз', collapsed: true, items: [
    { text: 'Обзор', link: '/ru/sd/signatures/' },
    { text: 'Обновление сигнатур', link: '/ru/sd/signatures/update' },
    { text: 'Источники разведки', link: '/ru/sd/signatures/sources' },
    { text: 'Импорт хэшей', link: '/ru/sd/signatures/import' },
    { text: 'Пользовательские правила YARA', link: '/ru/sd/signatures/custom-rules' },
  ] },
  { text: 'Карантин', collapsed: true, items: [
    { text: 'Управление карантином', link: '/ru/sd/quarantine/' },
  ] },
  { text: 'Реагирование на угрозы', collapsed: true, items: [
    { text: 'Автоматическое исправление', link: '/ru/sd/remediation/' },
  ] },
  { text: 'Оповещения и планирование', collapsed: true, items: [
    { text: 'Webhook-оповещения', link: '/ru/sd/alerts/webhook' },
    { text: 'E-mail-оповещения', link: '/ru/sd/alerts/email' },
    { text: 'Запланированные сканирования', link: '/ru/sd/alerts/schedule' },
  ] },
  { text: 'Защита сети', collapsed: true, items: [
    { text: 'Блокировка рекламы и вредоносных доменов', link: '/ru/sd/network/adblock' },
    { text: 'DNS-прокси', link: '/ru/sd/network/dns-proxy' },
  ] },
  { text: 'Конфигурация', collapsed: true, items: [
    { text: 'Обзор', link: '/ru/sd/configuration/' },
    { text: 'Полный справочник', link: '/ru/sd/configuration/reference' },
  ] },
  { text: 'Справочник CLI', collapsed: true, items: [
    { text: 'Список команд', link: '/ru/sd/cli/' },
  ] },
  { text: 'Плагины (WASM)', collapsed: true, items: [
    { text: 'Разработка плагинов', link: '/ru/sd/plugins/' },
  ] },
  { text: 'Десктопное приложение', collapsed: true, items: [
    { text: 'Tauri GUI', link: '/ru/sd/gui/' },
  ] },
  { text: 'Устранение неполадок', collapsed: true, items: [
    { text: 'Частые вопросы', link: '/ru/sd/troubleshooting/' },
  ] },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Начало работы', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/waf/' },
    { text: 'Установка', link: '/ru/waf/getting-started/installation' },
    { text: 'Быстрый старт', link: '/ru/waf/getting-started/quickstart' },
  ] },
  { text: 'Движок правил', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/waf/rules/' },
    { text: 'Синтаксис YAML', link: '/ru/waf/rules/yaml-syntax' },
    { text: 'Встроенные правила', link: '/ru/waf/rules/builtin-rules' },
    { text: 'Пользовательские правила', link: '/ru/waf/rules/custom-rules' },
  ] },
  { text: 'Шлюз', collapsed: true, items: [
    { text: 'Обзор', link: '/ru/waf/gateway/' },
    { text: 'Обратный прокси', link: '/ru/waf/gateway/reverse-proxy' },
    { text: 'SSL / TLS', link: '/ru/waf/gateway/ssl-tls' },
  ] },
  { text: 'Кластер', collapsed: true, items: [
    { text: 'Обзор', link: '/ru/waf/cluster/' },
    { text: 'Развертывание', link: '/ru/waf/cluster/deployment' },
  ] },
  { text: 'CrowdSec', collapsed: true, items: [
    { text: 'Интеграция', link: '/ru/waf/crowdsec/' },
  ] },
  { text: 'Панель администратора', collapsed: true, items: [
    { text: 'Дашборд', link: '/ru/waf/admin-ui/' },
  ] },
  { text: 'Конфигурация', collapsed: true, items: [
    { text: 'Обзор', link: '/ru/waf/configuration/' },
    { text: 'Полный справочник', link: '/ru/waf/configuration/reference' },
  ] },
  { text: 'Справочник CLI', collapsed: true, items: [
    { text: 'Список команд', link: '/ru/waf/cli/' },
  ] },
  { text: 'Устранение неполадок', collapsed: true, items: [
    { text: 'Частые вопросы', link: '/ru/waf/troubleshooting/' },
  ] },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Начало работы', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/sylvode/' },
    { text: 'Установка', link: '/ru/sylvode/getting-started/installation' },
    { text: 'Быстрый старт', link: '/ru/sylvode/getting-started/quickstart' },
    { text: 'Миграция с OpenPR', link: '/ru/sylvode/getting-started/migrating-from-openpr' },
  ] },
  { text: 'Рабочее пространство', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/sylvode/workspace/' },
    { text: 'Проекты', link: '/ru/sylvode/workspace/projects' },
    { text: 'Участники', link: '/ru/sylvode/workspace/members' },
  ] },
  { text: 'Рабочие элементы', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/sylvode/issues/' },
    { text: 'Рабочий процесс', link: '/ru/sylvode/issues/workflow' },
    { text: 'Спринты', link: '/ru/sylvode/issues/sprints' },
    { text: 'Метки', link: '/ru/sylvode/issues/labels' },
  ] },
  { text: 'Управление', collapsed: true, items: [
    { text: 'Обзор', link: '/ru/sylvode/governance/' },
    { text: 'Предложения', link: '/ru/sylvode/governance/proposals' },
    { text: 'Голосование', link: '/ru/sylvode/governance/voting' },
    { text: 'Очки доверия', link: '/ru/sylvode/governance/trust-scores' },
  ] },
  { text: 'API', collapsed: true, items: [
    { text: 'Обзор', link: '/ru/sylvode/api/' },
    { text: 'Аутентификация', link: '/ru/sylvode/api/authentication' },
    { text: 'Эндпоинты', link: '/ru/sylvode/api/endpoints' },
  ] },
  { text: 'MCP-сервер', collapsed: true, items: [
    { text: 'Интеграция', link: '/ru/sylvode/mcp-server/' },
  ] },
  { text: 'Развертывание', collapsed: true, items: [
    { text: 'Docker', link: '/ru/sylvode/deployment/docker' },
    { text: 'Продакшен', link: '/ru/sylvode/deployment/production' },
  ] },
  { text: 'Справочник CLI', collapsed: true, items: [
    { text: 'Список команд', link: '/ru/sylvode/cli/' },
  ] },
  { text: 'Конфигурация', collapsed: true, items: [
    { text: 'Справочник', link: '/ru/sylvode/configuration/' },
  ] },
  { text: 'Устранение неполадок', collapsed: true, items: [
    { text: 'Частые вопросы', link: '/ru/sylvode/troubleshooting/' },
  ] },
]

const sylvodeWebhookSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Начало работы', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/sylvode-webhook/' },
    { text: 'Установка', link: '/ru/sylvode-webhook/getting-started/installation' },
    { text: 'Быстрый старт', link: '/ru/sylvode-webhook/getting-started/quickstart' },
  ] },
  { text: 'Агенты', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/sylvode-webhook/agents/' },
    { text: 'Исполнители', link: '/ru/sylvode-webhook/agents/executors' },
  ] },
  { text: 'WSS-туннель', collapsed: true, items: [
    { text: 'Обзор', link: '/ru/sylvode-webhook/tunnel/' },
  ] },
  { text: 'Конфигурация', collapsed: true, items: [
    { text: 'Справочник', link: '/ru/sylvode-webhook/configuration/' },
  ] },
  { text: 'Устранение неполадок', collapsed: true, items: [
    { text: 'Частые вопросы', link: '/ru/sylvode-webhook/troubleshooting/' },
  ] },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Начало работы', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/memory/' },
    { text: 'Установка', link: '/ru/memory/getting-started/installation' },
    { text: 'Быстрый старт', link: '/ru/memory/getting-started/quickstart' },
  ] },
  { text: 'Векторные эмбеддинги', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/memory/embedding/' },
    { text: 'Модели', link: '/ru/memory/embedding/models' },
    { text: 'Пакетная обработка', link: '/ru/memory/embedding/batch-processing' },
  ] },
  { text: 'Ранжирование', collapsed: true, items: [
    { text: 'Обзор', link: '/ru/memory/reranking/' },
    { text: 'Модели', link: '/ru/memory/reranking/models' },
  ] },
  { text: 'Хранилище', collapsed: true, items: [
    { text: 'Обзор', link: '/ru/memory/storage/' },
    { text: 'SQLite', link: '/ru/memory/storage/sqlite' },
    { text: 'Векторный поиск', link: '/ru/memory/storage/vector-search' },
  ] },
  { text: 'Протокол MCP', collapsed: true, items: [
    { text: 'Интеграция', link: '/ru/memory/mcp/' },
  ] },
  { text: 'Справочник API', collapsed: true, items: [
    { text: 'Rust API', link: '/ru/memory/api/' },
  ] },
  { text: 'Конфигурация', collapsed: true, items: [
    { text: 'Справочник', link: '/ru/memory/configuration/' },
  ] },
  { text: 'Устранение неполадок', collapsed: true, items: [
    { text: 'Частые вопросы', link: '/ru/memory/troubleshooting/' },
  ] },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Начало работы', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/email/' },
    { text: 'Установка', link: '/ru/email/getting-started/installation' },
    { text: 'Быстрый старт', link: '/ru/email/getting-started/quickstart' },
  ] },
  { text: 'Учетные записи', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/email/accounts/' },
    { text: 'IMAP', link: '/ru/email/accounts/imap' },
    { text: 'SMTP', link: '/ru/email/accounts/smtp' },
    { text: 'OAuth', link: '/ru/email/accounts/oauth' },
  ] },
  { text: 'Хранилище', collapsed: true, items: [
    { text: 'SQLite', link: '/ru/email/storage/' },
  ] },
  { text: 'Плагины', collapsed: true, items: [
    { text: 'WASM-плагины', link: '/ru/email/plugins/' },
  ] },
  { text: 'Конфигурация', collapsed: true, items: [
    { text: 'Справочник', link: '/ru/email/configuration/' },
  ] },
  { text: 'Устранение неполадок', collapsed: true, items: [
    { text: 'Частые вопросы', link: '/ru/email/troubleshooting/' },
  ] },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Начало работы', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/dist/' },
    { text: 'Установка', link: '/ru/dist/getting-started/installation' },
    { text: 'Быстрый старт', link: '/ru/dist/getting-started/quickstart' },
  ] },
  { text: 'Управление продуктами', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/dist/products/' },
    { text: 'Варианты', link: '/ru/dist/products/variants' },
    { text: 'Релизы', link: '/ru/dist/products/releases' },
  ] },
  { text: 'Дистрибуция приложений', collapsed: false, items: [
    { text: 'Обзор', link: '/ru/dist/distribution/' },
    { text: 'iOS', link: '/ru/dist/distribution/ios' },
    { text: 'Android', link: '/ru/dist/distribution/android' },
    { text: 'Десктоп', link: '/ru/dist/distribution/desktop' },
  ] },
  { text: 'API', collapsed: true, items: [
    { text: 'Обзор', link: '/ru/dist/api/' },
    { text: 'API загрузки', link: '/ru/dist/api/upload' },
    { text: 'API администрирования', link: '/ru/dist/api/admin' },
  ] },
  { text: 'Развертывание', collapsed: true, items: [
    { text: 'Docker', link: '/ru/dist/deployment/docker' },
    { text: 'Продакшен', link: '/ru/dist/deployment/production' },
  ] },
  { text: 'Конфигурация', collapsed: true, items: [
    { text: 'Справочник', link: '/ru/dist/configuration/' },
  ] },
  { text: 'Устранение неполадок', collapsed: true, items: [
    { text: 'Частые вопросы', link: '/ru/dist/troubleshooting/' },
  ] },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Overview', link: '/ru/tensvode/' },
      { text: 'Установка', link: '/ru/tensvode/installation' },
      { text: 'CLI и сервер', link: '/ru/tensvode/cli-and-server' },
    ],
  },
]

const nav: DefaultTheme.NavItem[] = [
  { text: 'Sylvode', link: '/ru/sylvode/' },
  { text: 'PRX', link: '/ru/prx/' },
  { text: 'WAF', link: '/ru/waf/' },
  { text: 'SD', link: '/ru/sd/' },
  { text: 'Tensvode', link: '/ru/tensvode/' },
  { text: 'Dist', link: '/ru/dist/' },
  {
    text: 'Ещё',
    items: [
      { text: 'Memory', link: '/ru/memory/' },
      { text: 'Email', link: '/ru/email/' },
      { text: 'Sylvode Runner', link: '/ru/sylvode-webhook/' },
      { text: 'sylvode.org', link: 'https://sylvode.org/' },
    ],
  },
]

export const ruConfig: LocaleSpecificConfig<DefaultTheme.Config> = {
  themeConfig: {
    nav,
    sidebar: {
      '/ru/prx/': prxSidebar,
      '/ru/sd/': sdSidebar,
      '/ru/waf/': wafSidebar,
      '/ru/sylvode/': sylvodeSidebar,
      '/ru/sylvode-webhook/': sylvodeWebhookSidebar,
      '/ru/memory/': memorySidebar,
      '/ru/email/': emailSidebar,
      '/ru/tensvode/': tensvodeSidebar,
      '/ru/dist/': distSidebar,
    },
    editLink: {
      pattern: 'https://github.com/sylvode/docs/edit/main/site/:path',
      text: 'Редактировать эту страницу на GitHub',
    },
    lastUpdated: {
      text: 'Последнее обновление',
    },
    docFooter: {
      prev: 'Предыдущая страница',
      next: 'Следующая страница',
    },
    outline: {
      label: 'На этой странице',
      level: [2, 3],
    },
  },
}
