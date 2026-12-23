import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Erste Schritte',
    collapsed: false,
    items: [
      { text: 'PRX', link: '/de/prx/' },
      { text: 'Installation', link: '/de/prx/getting-started/installation' },
      { text: 'Schnellstart', link: '/de/prx/getting-started/quickstart' },
    ],
  },
  {
    text: 'Kanale',
    collapsed: false,
    items: [
      { text: 'Ubersicht', link: '/de/prx/channels/' },
      { text: 'Messaging-Apps', link: '/de/prx/channels/messaging' },
      { text: 'Enterprise & Offene Protokolle', link: '/de/prx/channels/enterprise' },
    ],
  },
  {
    text: 'LLM-Anbieter',
    collapsed: false,
    items: [
      { text: 'Ubersicht', link: '/de/prx/providers/' },
      { text: 'Lokale & Coding-Anbieter', link: '/de/prx/providers/local-and-coding' },
    ],
  },
  {
    text: 'Werkzeuge',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/tools/' },
      { text: 'Web, Medien & Integrationen', link: '/de/prx/tools/integrations' },
    ],
  },
  {
    text: 'Agent-Laufzeit',
    collapsed: true,
    items: [
      { text: 'Architektur', link: '/de/prx/agent/runtime' },
      { text: 'LLM-Router', link: '/de/prx/router/' },
      { text: 'Kausale Baum-Engine', link: '/de/prx/causal-tree/' },
      { text: 'Zeitplanung (Xin)', link: '/de/prx/cron/' },
      { text: 'Remote-Knoten', link: '/de/prx/nodes/' },
    ],
  },
  {
    text: 'Speichersystem',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/memory/' },
      { text: 'Embeddings, Vektorsuche & RAG', link: '/de/prx/memory/retrieval' },
    ],
  },
  {
    text: 'Selbst-Evolution',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/self-evolution/' },
      { text: 'Pipeline', link: '/de/prx/self-evolution/pipeline' },
    ],
  },
  {
    text: 'Plugins (WASM)',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/plugins/' },
      { text: 'Entwicklerhandbuch', link: '/de/prx/plugins/developer-guide' },
    ],
  },
  {
    text: 'Gateway',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/gateway/' },
      { text: 'API-Referenz', link: '/de/prx/gateway/api-reference' },
      { text: 'Tunnel', link: '/de/prx/tunnel/' },
    ],
  },
  {
    text: 'Sicherheit',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/security/' },
      { text: 'Richtlinien-Engine', link: '/de/prx/security/policy-engine' },
      { text: 'Authentifizierung', link: '/de/prx/auth/' },
    ],
  },
  {
    text: 'Konfiguration',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/config/' },
      { text: 'Vollstandige Referenz', link: '/de/prx/config/reference' },
      { text: 'CLI-Referenz', link: '/de/prx/cli/' },
      { text: 'Beobachtbarkeit', link: '/de/prx/observability/' },
      { text: 'Fehlerbehebung', link: '/de/prx/troubleshooting/' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Erste Schritte',
    collapsed: false,
    items: [
      { text: 'SD', link: '/de/sd/' },
      { text: 'Installation', link: '/de/sd/getting-started/installation' },
    ],
  },
  {
    text: 'Scannen',
    collapsed: false,
    items: [
      { text: 'Scannen', link: '/de/sd/scanning/' },
      { text: 'Erkennungs-Engine', link: '/de/sd/detection/' },
      { text: 'Echtzeitschutz', link: '/de/sd/realtime/' },
      { text: 'Bedrohungsintelligenz', link: '/de/sd/signatures/' },
      { text: 'Quarantane', link: '/de/sd/quarantine/' },
      { text: 'Warnungen & Zeitplanung', link: '/de/sd/alerts/' },
      { text: 'Netzwerkschutz', link: '/de/sd/network/' },
    ],
  },
  {
    text: 'Konfiguration',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/sd/configuration/' },
      { text: 'CLI-Referenz', link: '/de/sd/cli/' },
      { text: 'Fehlerbehebung', link: '/de/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Erste Schritte',
    collapsed: false,
    items: [
      { text: 'WAF', link: '/de/waf/' },
      { text: 'Installation', link: '/de/waf/getting-started/installation' },
    ],
  },
  {
    text: 'Regel-Engine',
    collapsed: false,
    items: [
      { text: 'Regel-Engine', link: '/de/waf/rules/' },
      { text: 'Gateway', link: '/de/waf/gateway/' },
      { text: 'Cluster', link: '/de/waf/cluster/' },
      { text: 'CrowdSec', link: '/de/waf/crowdsec/' },
      { text: 'Admin-UI', link: '/de/waf/admin-ui/' },
    ],
  },
  {
    text: 'Konfiguration',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/waf/configuration/' },
      { text: 'CLI-Referenz', link: '/de/waf/cli/' },
      { text: 'Fehlerbehebung', link: '/de/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Erste Schritte',
    collapsed: false,
    items: [
      { text: 'Sylvode', link: '/de/sylvode/' },
      { text: 'Installation', link: '/de/sylvode/getting-started/installation' },
    ],
  },
  {
    text: 'Arbeitsbereich',
    collapsed: false,
    items: [
      { text: 'Arbeitsbereich', link: '/de/sylvode/workspace/' },
      { text: 'Arbeitselemente', link: '/de/sylvode/issues/' },
      { text: 'Governance', link: '/de/sylvode/governance/' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: 'API', link: '/de/sylvode/api/' },
      { text: 'MCP-Server', link: '/de/sylvode/mcp-server/' },
      { text: 'Bereitstellung', link: '/de/sylvode/deployment/' },
      { text: 'CLI-Referenz', link: '/de/sylvode/cli/' },
      { text: 'Konfiguration', link: '/de/sylvode/configuration/' },
      { text: 'Fehlerbehebung', link: '/de/sylvode/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Erste Schritte',
    collapsed: false,
    items: [
      { text: 'Memory', link: '/de/memory/' },
      { text: 'Installation', link: '/de/memory/getting-started/installation' },
    ],
  },
  {
    text: 'Vektor-Embeddings',
    collapsed: false,
    items: [
      { text: 'Vektor-Embeddings', link: '/de/memory/embedding/' },
      { text: 'Speicher', link: '/de/memory/storage/' },
      { text: 'MCP-Protokoll', link: '/de/memory/mcp/' },
      { text: 'Konfiguration', link: '/de/memory/configuration/' },
      { text: 'Fehlerbehebung', link: '/de/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Erste Schritte',
    collapsed: false,
    items: [
      { text: 'Email', link: '/de/email/' },
      { text: 'Installation', link: '/de/email/getting-started/installation' },
    ],
  },
  {
    text: 'E-Mail-Konten',
    collapsed: false,
    items: [
      { text: 'E-Mail-Konten', link: '/de/email/accounts/' },
      { text: 'Speicher', link: '/de/email/storage/' },
      { text: 'Konfiguration', link: '/de/email/configuration/' },
      { text: 'Fehlerbehebung', link: '/de/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Erste Schritte',
    collapsed: false,
    items: [
      { text: 'Dist', link: '/de/dist/' },
      { text: 'Installation', link: '/de/dist/getting-started/installation' },
    ],
  },
  {
    text: 'Produktverwaltung',
    collapsed: false,
    items: [
      { text: 'Produktverwaltung', link: '/de/dist/products/' },
      { text: 'App-Verteilung', link: '/de/dist/distribution/' },
      { text: 'API', link: '/de/dist/api/' },
      { text: 'Bereitstellung & Konfiguration', link: '/de/dist/deployment/' },
      { text: 'Fehlerbehebung', link: '/de/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Tensvode', link: '/de/tensvode/' },
      { text: 'Installation', link: '/de/tensvode/installation' },
      { text: 'CLI & Server', link: '/de/tensvode/cli-and-server' },
    ],
  },
]

const nav: DefaultTheme.NavItem[] = [
  { text: 'Sylvode', link: '/de/sylvode/' },
  { text: 'PRX', link: '/de/prx/' },
  { text: 'WAF', link: '/de/waf/' },
  { text: 'SD', link: '/de/sd/' },
  { text: 'Tensvode', link: '/de/tensvode/' },
  { text: 'Dist', link: '/de/dist/' },
  {
    text: 'Mehr',
    items: [
      { text: 'Memory', link: '/de/memory/' },
      { text: 'Email', link: '/de/email/' },
      { text: 'Voice', link: 'https://github.com/sylvode/voice' },
      { text: 'Voice Realtime', link: 'https://github.com/sylvode/voice-realtime' },
      { text: 'Plugins', link: 'https://github.com/sylvode/plugins' },
      { text: 'Ramflux Docs', link: 'https://ramflux.org/docs' },
      { text: 'Fluxpeer', link: 'https://fluxpeer.org' },
      { text: 'sylvode.org', link: 'https://sylvode.org/' },
    ],
  },
]

export const deConfig: LocaleSpecificConfig<DefaultTheme.Config> = {
  themeConfig: {
    nav,
    sidebar: {
      '/de/prx/': prxSidebar,
      '/de/sd/': sdSidebar,
      '/de/waf/': wafSidebar,
      '/de/sylvode/': sylvodeSidebar,
      '/de/memory/': memorySidebar,
      '/de/email/': emailSidebar,
      '/de/tensvode/': tensvodeSidebar,
      '/de/dist/': distSidebar,
    },
    editLink: {
      pattern: 'https://github.com/sylvode/docs/edit/main/site/:path',
      text: 'Diese Seite auf GitHub bearbeiten',
    },
    lastUpdated: {
      text: 'Zuletzt aktualisiert',
    },
    docFooter: {
      prev: 'Vorherige Seite',
      next: 'Nachste Seite',
    },
    outline: {
      label: 'Auf dieser Seite',
      level: [2, 3],
    },
  },
}
