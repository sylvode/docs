import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Getting Started',
    collapsed: false,
    items: [
      { text: 'PRX', link: '/en/prx/' },
      { text: 'Installation', link: '/en/prx/getting-started/installation' },
      { text: 'Quick Start', link: '/en/prx/getting-started/quickstart' },
    ],
  },
  {
    text: 'Channels',
    collapsed: false,
    items: [
      { text: 'Overview', link: '/en/prx/channels/' },
      { text: 'Messaging Apps', link: '/en/prx/channels/messaging' },
      { text: 'Enterprise & Open Protocols', link: '/en/prx/channels/enterprise' },
    ],
  },
  {
    text: 'Providers',
    collapsed: false,
    items: [
      { text: 'Overview', link: '/en/prx/providers/' },
      { text: 'Local & Coding Providers', link: '/en/prx/providers/local-and-coding' },
    ],
  },
  {
    text: 'Tools',
    collapsed: true,
    items: [
      { text: 'Overview', link: '/en/prx/tools/' },
      { text: 'Web, Media & Integrations', link: '/en/prx/tools/integrations' },
    ],
  },
  {
    text: 'Agent Runtime',
    collapsed: true,
    items: [
      { text: 'Architecture', link: '/en/prx/agent/runtime' },
      { text: 'LLM Router', link: '/en/prx/router/' },
      { text: 'Causal Tree Engine', link: '/en/prx/causal-tree/' },
      { text: 'Scheduling (Xin)', link: '/en/prx/cron/' },
      { text: 'Remote Nodes', link: '/en/prx/nodes/' },
    ],
  },
  {
    text: 'Memory',
    collapsed: true,
    items: [
      { text: 'Overview', link: '/en/prx/memory/' },
      { text: 'Embeddings, Vector Search & RAG', link: '/en/prx/memory/retrieval' },
    ],
  },
  {
    text: 'Self-Evolution',
    collapsed: true,
    items: [
      { text: 'Overview', link: '/en/prx/self-evolution/' },
      { text: 'Pipeline', link: '/en/prx/self-evolution/pipeline' },
    ],
  },
  {
    text: 'Plugins (WASM)',
    collapsed: true,
    items: [
      { text: 'Overview', link: '/en/prx/plugins/' },
      { text: 'Developer Guide', link: '/en/prx/plugins/developer-guide' },
    ],
  },
  {
    text: 'Gateway',
    collapsed: true,
    items: [
      { text: 'Overview', link: '/en/prx/gateway/' },
      { text: 'API Reference', link: '/en/prx/gateway/api-reference' },
      { text: 'Tunnel', link: '/en/prx/tunnel/' },
    ],
  },
  {
    text: 'Security',
    collapsed: true,
    items: [
      { text: 'Overview', link: '/en/prx/security/' },
      { text: 'Policy Engine', link: '/en/prx/security/policy-engine' },
      { text: 'Authentication', link: '/en/prx/auth/' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Overview', link: '/en/prx/config/' },
      { text: 'Full Reference', link: '/en/prx/config/reference' },
      { text: 'CLI Reference', link: '/en/prx/cli/' },
      { text: 'Observability', link: '/en/prx/observability/' },
      { text: 'Troubleshooting', link: '/en/prx/troubleshooting/' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Getting Started',
    collapsed: false,
    items: [
      { text: 'SD', link: '/en/sd/' },
      { text: 'Installation', link: '/en/sd/getting-started/installation' },
    ],
  },
  {
    text: 'Scanning',
    collapsed: false,
    items: [
      { text: 'Scanning', link: '/en/sd/scanning/' },
      { text: 'Detection Engine', link: '/en/sd/detection/' },
      { text: 'Real-time Protection', link: '/en/sd/realtime/' },
      { text: 'Threat Intelligence', link: '/en/sd/signatures/' },
      { text: 'Quarantine', link: '/en/sd/quarantine/' },
      { text: 'Alerts & Scheduling', link: '/en/sd/alerts/' },
      { text: 'Network Protection', link: '/en/sd/network/' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Overview', link: '/en/sd/configuration/' },
      { text: 'CLI Reference', link: '/en/sd/cli/' },
      { text: 'Troubleshooting', link: '/en/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Getting Started',
    collapsed: false,
    items: [
      { text: 'WAF', link: '/en/waf/' },
      { text: 'Installation', link: '/en/waf/getting-started/installation' },
    ],
  },
  {
    text: 'Rules Engine',
    collapsed: false,
    items: [
      { text: 'Rules Engine', link: '/en/waf/rules/' },
      { text: 'Gateway', link: '/en/waf/gateway/' },
      { text: 'Cluster', link: '/en/waf/cluster/' },
      { text: 'CrowdSec', link: '/en/waf/crowdsec/' },
      { text: 'Admin UI', link: '/en/waf/admin-ui/' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Overview', link: '/en/waf/configuration/' },
      { text: 'CLI Reference', link: '/en/waf/cli/' },
      { text: 'Troubleshooting', link: '/en/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Getting Started',
    collapsed: false,
    items: [
      { text: 'Sylvode', link: '/en/sylvode/' },
      { text: 'Installation', link: '/en/sylvode/getting-started/installation' },
    ],
  },
  {
    text: 'Workspace',
    collapsed: false,
    items: [
      { text: 'Workspace', link: '/en/sylvode/workspace/' },
      { text: 'Issues', link: '/en/sylvode/issues/' },
      { text: 'Governance', link: '/en/sylvode/governance/' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: 'API', link: '/en/sylvode/api/' },
      { text: 'MCP Server', link: '/en/sylvode/mcp-server/' },
      { text: 'Deployment', link: '/en/sylvode/deployment/' },
      { text: 'CLI Reference', link: '/en/sylvode/cli/' },
      { text: 'Configuration', link: '/en/sylvode/configuration/' },
      { text: 'Troubleshooting', link: '/en/sylvode/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Getting Started',
    collapsed: false,
    items: [
      { text: 'Memory', link: '/en/memory/' },
      { text: 'Installation', link: '/en/memory/getting-started/installation' },
    ],
  },
  {
    text: 'Embedding',
    collapsed: false,
    items: [
      { text: 'Embedding', link: '/en/memory/embedding/' },
      { text: 'Storage', link: '/en/memory/storage/' },
      { text: 'MCP Protocol', link: '/en/memory/mcp/' },
      { text: 'Configuration', link: '/en/memory/configuration/' },
      { text: 'Troubleshooting', link: '/en/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Getting Started',
    collapsed: false,
    items: [
      { text: 'Email', link: '/en/email/' },
      { text: 'Installation', link: '/en/email/getting-started/installation' },
    ],
  },
  {
    text: 'Accounts',
    collapsed: false,
    items: [
      { text: 'Accounts', link: '/en/email/accounts/' },
      { text: 'Storage', link: '/en/email/storage/' },
      { text: 'Configuration', link: '/en/email/configuration/' },
      { text: 'Troubleshooting', link: '/en/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Getting Started',
    collapsed: false,
    items: [
      { text: 'Dist', link: '/en/dist/' },
      { text: 'Installation', link: '/en/dist/getting-started/installation' },
    ],
  },
  {
    text: 'Products',
    collapsed: false,
    items: [
      { text: 'Products', link: '/en/dist/products/' },
      { text: 'Distribution', link: '/en/dist/distribution/' },
      { text: 'API', link: '/en/dist/api/' },
      { text: 'Deployment & Configuration', link: '/en/dist/deployment/' },
      { text: 'Troubleshooting', link: '/en/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Tensvode', link: '/en/tensvode/' },
      { text: 'Installation', link: '/en/tensvode/installation' },
      { text: 'CLI & Server', link: '/en/tensvode/cli-and-server' },
    ],
  },
]

const nav: DefaultTheme.NavItem[] = [
  { text: 'Sylvode', link: '/en/sylvode/' },
  { text: 'PRX', link: '/en/prx/' },
  { text: 'WAF', link: '/en/waf/' },
  { text: 'SD', link: '/en/sd/' },
  { text: 'Tensvode', link: '/en/tensvode/' },
  { text: 'Dist', link: '/en/dist/' },
  {
    text: 'More',
    items: [
      { text: 'Memory', link: '/en/memory/' },
      { text: 'Email', link: '/en/email/' },
      { text: 'Voice', link: 'https://github.com/sylvode/voice' },
      { text: 'Voice Realtime', link: 'https://github.com/sylvode/voice-realtime' },
      { text: 'Plugins', link: 'https://github.com/sylvode/plugins' },
      { text: 'Ramflux Docs', link: 'https://ramflux.org/docs' },
      { text: 'Fluxpeer', link: 'https://fluxpeer.org' },
      { text: 'sylvode.org', link: 'https://sylvode.org/' },
    ],
  },
]

export const enConfig: LocaleSpecificConfig<DefaultTheme.Config> = {
  themeConfig: {
    nav,
    sidebar: {
      '/en/prx/': prxSidebar,
      '/en/sd/': sdSidebar,
      '/en/waf/': wafSidebar,
      '/en/sylvode/': sylvodeSidebar,
      '/en/memory/': memorySidebar,
      '/en/email/': emailSidebar,
      '/en/tensvode/': tensvodeSidebar,
      '/en/dist/': distSidebar,
    },
    editLink: {
      pattern: 'https://github.com/sylvode/docs/edit/main/site/:path',
      text: 'Edit this page on GitHub',
    },
    lastUpdated: {
      text: 'Last updated',
    },
    docFooter: {
      prev: 'Previous',
      next: 'Next',
    },
    outline: {
      label: 'On this page',
      level: [2, 3],
    },
  },
}
