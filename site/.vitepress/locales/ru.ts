import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Начало работы',
    collapsed: false,
    items: [
      { text: 'PRX', link: '/ru/prx/' },
      { text: 'Установка', link: '/ru/prx/getting-started/installation' },
      { text: 'Быстрый старт', link: '/ru/prx/getting-started/quickstart' },
    ],
  },
  {
    text: 'Каналы',
    collapsed: false,
    items: [
      { text: 'Обзор', link: '/ru/prx/channels/' },
      { text: 'Мессенджеры', link: '/ru/prx/channels/messaging' },
      { text: 'Корпоративные и открытые протоколы', link: '/ru/prx/channels/enterprise' },
    ],
  },
  {
    text: 'Провайдеры LLM',
    collapsed: false,
    items: [
      { text: 'Обзор', link: '/ru/prx/providers/' },
      { text: 'Локальные и код-провайдеры', link: '/ru/prx/providers/local-and-coding' },
    ],
  },
  {
    text: 'Инструменты',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/tools/' },
      { text: 'Веб, медиа и интеграции', link: '/ru/prx/tools/integrations' },
    ],
  },
  {
    text: 'Среда выполнения агента',
    collapsed: true,
    items: [
      { text: 'Архитектура', link: '/ru/prx/agent/runtime' },
      { text: 'Маршрутизатор LLM', link: '/ru/prx/router/' },
      { text: 'Каузальное дерево', link: '/ru/prx/causal-tree/' },
      { text: 'Планирование (Xin)', link: '/ru/prx/cron/' },
      { text: 'Удаленные узлы', link: '/ru/prx/nodes/' },
    ],
  },
  {
    text: 'Система памяти',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/memory/' },
      { text: 'Эмбеддинги, векторный поиск и RAG', link: '/ru/prx/memory/retrieval' },
    ],
  },
  {
    text: 'Самоэволюция',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/self-evolution/' },
      { text: 'Конвейер', link: '/ru/prx/self-evolution/pipeline' },
    ],
  },
  {
    text: 'Плагины (WASM)',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/plugins/' },
      { text: 'Руководство разработчика', link: '/ru/prx/plugins/developer-guide' },
    ],
  },
  {
    text: 'Шлюз',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/gateway/' },
      { text: 'Справочник API', link: '/ru/prx/gateway/api-reference' },
      { text: 'Туннель', link: '/ru/prx/tunnel/' },
    ],
  },
  {
    text: 'Безопасность',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/security/' },
      { text: 'Движок политик', link: '/ru/prx/security/policy-engine' },
      { text: 'Аутентификация', link: '/ru/prx/auth/' },
    ],
  },
  {
    text: 'Конфигурация',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/prx/config/' },
      { text: 'Полный справочник', link: '/ru/prx/config/reference' },
      { text: 'Справочник CLI', link: '/ru/prx/cli/' },
      { text: 'Наблюдаемость', link: '/ru/prx/observability/' },
      { text: 'Устранение неполадок', link: '/ru/prx/troubleshooting/' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Начало работы',
    collapsed: false,
    items: [
      { text: 'SD', link: '/ru/sd/' },
      { text: 'Установка', link: '/ru/sd/getting-started/installation' },
    ],
  },
  {
    text: 'Сканирование',
    collapsed: false,
    items: [
      { text: 'Сканирование', link: '/ru/sd/scanning/' },
      { text: 'Движок обнаружения', link: '/ru/sd/detection/' },
      { text: 'Защита в реальном времени', link: '/ru/sd/realtime/' },
      { text: 'Разведка угроз', link: '/ru/sd/signatures/' },
      { text: 'Карантин', link: '/ru/sd/quarantine/' },
      { text: 'Оповещения и расписание', link: '/ru/sd/alerts/' },
      { text: 'Сетевая защита', link: '/ru/sd/network/' },
    ],
  },
  {
    text: 'Конфигурация',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/sd/configuration/' },
      { text: 'Справочник CLI', link: '/ru/sd/cli/' },
      { text: 'Устранение неполадок', link: '/ru/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Начало работы',
    collapsed: false,
    items: [
      { text: 'WAF', link: '/ru/waf/' },
      { text: 'Установка', link: '/ru/waf/getting-started/installation' },
    ],
  },
  {
    text: 'Движок правил',
    collapsed: false,
    items: [
      { text: 'Движок правил', link: '/ru/waf/rules/' },
      { text: 'Шлюз', link: '/ru/waf/gateway/' },
      { text: 'Кластер', link: '/ru/waf/cluster/' },
      { text: 'CrowdSec', link: '/ru/waf/crowdsec/' },
      { text: 'Панель администратора', link: '/ru/waf/admin-ui/' },
    ],
  },
  {
    text: 'Конфигурация',
    collapsed: true,
    items: [
      { text: 'Обзор', link: '/ru/waf/configuration/' },
      { text: 'Справочник CLI', link: '/ru/waf/cli/' },
      { text: 'Устранение неполадок', link: '/ru/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Начало работы',
    collapsed: false,
    items: [
      { text: 'Sylvode', link: '/ru/sylvode/' },
      { text: 'Установка', link: '/ru/sylvode/getting-started/installation' },
    ],
  },
  {
    text: 'Рабочее пространство',
    collapsed: false,
    items: [
      { text: 'Рабочее пространство', link: '/ru/sylvode/workspace/' },
      { text: 'Рабочие элементы', link: '/ru/sylvode/issues/' },
      { text: 'Управление', link: '/ru/sylvode/governance/' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: 'API', link: '/ru/sylvode/api/' },
      { text: 'MCP-сервер', link: '/ru/sylvode/mcp-server/' },
      { text: 'Развертывание', link: '/ru/sylvode/deployment/' },
      { text: 'Справочник CLI', link: '/ru/sylvode/cli/' },
      { text: 'Конфигурация', link: '/ru/sylvode/configuration/' },
      { text: 'Устранение неполадок', link: '/ru/sylvode/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Начало работы',
    collapsed: false,
    items: [
      { text: 'Memory', link: '/ru/memory/' },
      { text: 'Установка', link: '/ru/memory/getting-started/installation' },
    ],
  },
  {
    text: 'Векторные эмбеддинги',
    collapsed: false,
    items: [
      { text: 'Векторные эмбеддинги', link: '/ru/memory/embedding/' },
      { text: 'Хранилище', link: '/ru/memory/storage/' },
      { text: 'Протокол MCP', link: '/ru/memory/mcp/' },
      { text: 'Конфигурация', link: '/ru/memory/configuration/' },
      { text: 'Устранение неполадок', link: '/ru/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Начало работы',
    collapsed: false,
    items: [
      { text: 'Email', link: '/ru/email/' },
      { text: 'Установка', link: '/ru/email/getting-started/installation' },
    ],
  },
  {
    text: 'Учетные записи',
    collapsed: false,
    items: [
      { text: 'Учетные записи', link: '/ru/email/accounts/' },
      { text: 'Хранилище', link: '/ru/email/storage/' },
      { text: 'Конфигурация', link: '/ru/email/configuration/' },
      { text: 'Устранение неполадок', link: '/ru/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Начало работы',
    collapsed: false,
    items: [
      { text: 'Dist', link: '/ru/dist/' },
      { text: 'Установка', link: '/ru/dist/getting-started/installation' },
    ],
  },
  {
    text: 'Управление продуктами',
    collapsed: false,
    items: [
      { text: 'Управление продуктами', link: '/ru/dist/products/' },
      { text: 'Дистрибуция приложений', link: '/ru/dist/distribution/' },
      { text: 'API', link: '/ru/dist/api/' },
      { text: 'Развертывание и конфигурация', link: '/ru/dist/deployment/' },
      { text: 'Устранение неполадок', link: '/ru/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Tensvode', link: '/ru/tensvode/' },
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
      { text: 'Voice', link: 'https://github.com/sylvode/voice' },
      { text: 'Voice Realtime', link: 'https://github.com/sylvode/voice-realtime' },
      { text: 'Plugins', link: 'https://github.com/sylvode/plugins' },
      { text: 'Ramflux Docs', link: 'https://ramflux.org/docs' },
      { text: 'Fluxpeer', link: 'https://fluxpeer.org' },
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
