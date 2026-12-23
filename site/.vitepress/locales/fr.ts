import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'PRX', link: '/fr/prx/' },
      { text: 'Installation', link: '/fr/prx/getting-started/installation' },
      { text: 'Demarrage rapide', link: '/fr/prx/getting-started/quickstart' },
    ],
  },
  {
    text: 'Canaux',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/channels/' },
      { text: 'Applications de messagerie', link: '/fr/prx/channels/messaging' },
      { text: 'Entreprise et protocoles ouverts', link: '/fr/prx/channels/enterprise' },
    ],
  },
  {
    text: 'Fournisseurs LLM',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/providers/' },
      { text: 'Fournisseurs locaux et de code', link: '/fr/prx/providers/local-and-coding' },
    ],
  },
  {
    text: 'Outils',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/tools/' },
      { text: 'Web, medias et integrations', link: '/fr/prx/tools/integrations' },
    ],
  },
  {
    text: 'Runtime de l\'agent',
    collapsed: true,
    items: [
      { text: 'Architecture', link: '/fr/prx/agent/runtime' },
      { text: 'Routeur LLM', link: '/fr/prx/router/' },
      { text: 'Moteur d\'Arbre Causal', link: '/fr/prx/causal-tree/' },
      { text: 'Planification (Xin)', link: '/fr/prx/cron/' },
      { text: 'Noeuds distants', link: '/fr/prx/nodes/' },
    ],
  },
  {
    text: 'Systeme de memoire',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/memory/' },
      { text: 'Embeddings, recherche vectorielle et RAG', link: '/fr/prx/memory/retrieval' },
    ],
  },
  {
    text: 'Auto-evolution',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/self-evolution/' },
      { text: 'Pipeline', link: '/fr/prx/self-evolution/pipeline' },
    ],
  },
  {
    text: 'Plugins (WASM)',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/plugins/' },
      { text: 'Guide du developpeur', link: '/fr/prx/plugins/developer-guide' },
    ],
  },
  {
    text: 'Passerelle',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/gateway/' },
      { text: 'Reference API', link: '/fr/prx/gateway/api-reference' },
      { text: 'Tunnel', link: '/fr/prx/tunnel/' },
    ],
  },
  {
    text: 'Securite',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/security/' },
      { text: 'Moteur de politiques', link: '/fr/prx/security/policy-engine' },
      { text: 'Authentification', link: '/fr/prx/auth/' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/config/' },
      { text: 'Reference complete', link: '/fr/prx/config/reference' },
      { text: 'Reference CLI', link: '/fr/prx/cli/' },
      { text: 'Observabilite', link: '/fr/prx/observability/' },
      { text: 'Depannage', link: '/fr/prx/troubleshooting/' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'SD', link: '/fr/sd/' },
      { text: 'Installation', link: '/fr/sd/getting-started/installation' },
    ],
  },
  {
    text: 'Analyse',
    collapsed: false,
    items: [
      { text: 'Analyse', link: '/fr/sd/scanning/' },
      { text: 'Moteur de detection', link: '/fr/sd/detection/' },
      { text: 'Protection en temps reel', link: '/fr/sd/realtime/' },
      { text: 'Renseignement sur les menaces', link: '/fr/sd/signatures/' },
      { text: 'Quarantaine', link: '/fr/sd/quarantine/' },
      { text: 'Alertes et planification', link: '/fr/sd/alerts/' },
      { text: 'Protection reseau', link: '/fr/sd/network/' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sd/configuration/' },
      { text: 'Reference CLI', link: '/fr/sd/cli/' },
      { text: 'Depannage', link: '/fr/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'WAF', link: '/fr/waf/' },
      { text: 'Installation', link: '/fr/waf/getting-started/installation' },
    ],
  },
  {
    text: 'Moteur de regles',
    collapsed: false,
    items: [
      { text: 'Moteur de regles', link: '/fr/waf/rules/' },
      { text: 'Passerelle', link: '/fr/waf/gateway/' },
      { text: 'Cluster', link: '/fr/waf/cluster/' },
      { text: 'CrowdSec', link: '/fr/waf/crowdsec/' },
      { text: 'Interface d\'administration', link: '/fr/waf/admin-ui/' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/waf/configuration/' },
      { text: 'Reference CLI', link: '/fr/waf/cli/' },
      { text: 'Depannage', link: '/fr/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'Sylvode', link: '/fr/sylvode/' },
      { text: 'Installation', link: '/fr/sylvode/getting-started/installation' },
    ],
  },
  {
    text: 'Espace de travail',
    collapsed: false,
    items: [
      { text: 'Espace de travail', link: '/fr/sylvode/workspace/' },
      { text: 'Elements de travail', link: '/fr/sylvode/issues/' },
      { text: 'Gouvernance', link: '/fr/sylvode/governance/' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: 'API', link: '/fr/sylvode/api/' },
      { text: 'Serveur MCP', link: '/fr/sylvode/mcp-server/' },
      { text: 'Deploiement', link: '/fr/sylvode/deployment/' },
      { text: 'Reference CLI', link: '/fr/sylvode/cli/' },
      { text: 'Configuration', link: '/fr/sylvode/configuration/' },
      { text: 'Depannage', link: '/fr/sylvode/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'Memory', link: '/fr/memory/' },
      { text: 'Installation', link: '/fr/memory/getting-started/installation' },
    ],
  },
  {
    text: 'Embeddings vectoriels',
    collapsed: false,
    items: [
      { text: 'Embeddings vectoriels', link: '/fr/memory/embedding/' },
      { text: 'Stockage', link: '/fr/memory/storage/' },
      { text: 'Protocole MCP', link: '/fr/memory/mcp/' },
      { text: 'Configuration', link: '/fr/memory/configuration/' },
      { text: 'Depannage', link: '/fr/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'Email', link: '/fr/email/' },
      { text: 'Installation', link: '/fr/email/getting-started/installation' },
    ],
  },
  {
    text: 'Comptes e-mail',
    collapsed: false,
    items: [
      { text: 'Comptes e-mail', link: '/fr/email/accounts/' },
      { text: 'Stockage', link: '/fr/email/storage/' },
      { text: 'Configuration', link: '/fr/email/configuration/' },
      { text: 'Depannage', link: '/fr/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'Dist', link: '/fr/dist/' },
      { text: 'Installation', link: '/fr/dist/getting-started/installation' },
    ],
  },
  {
    text: 'Gestion des produits',
    collapsed: false,
    items: [
      { text: 'Gestion des produits', link: '/fr/dist/products/' },
      { text: 'Distribution d\'applications', link: '/fr/dist/distribution/' },
      { text: 'API', link: '/fr/dist/api/' },
      { text: 'Deploiement et configuration', link: '/fr/dist/deployment/' },
      { text: 'Depannage', link: '/fr/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Tensvode', link: '/fr/tensvode/' },
      { text: 'Installation', link: '/fr/tensvode/installation' },
      { text: 'CLI et serveur', link: '/fr/tensvode/cli-and-server' },
    ],
  },
]

const nav: DefaultTheme.NavItem[] = [
  { text: 'Sylvode', link: '/fr/sylvode/' },
  { text: 'PRX', link: '/fr/prx/' },
  { text: 'WAF', link: '/fr/waf/' },
  { text: 'SD', link: '/fr/sd/' },
  { text: 'Tensvode', link: '/fr/tensvode/' },
  { text: 'Dist', link: '/fr/dist/' },
  {
    text: 'Plus',
    items: [
      { text: 'Memory', link: '/fr/memory/' },
      { text: 'Email', link: '/fr/email/' },
      { text: 'Voice', link: 'https://github.com/sylvode/voice' },
      { text: 'Voice Realtime', link: 'https://github.com/sylvode/voice-realtime' },
      { text: 'Plugins', link: 'https://github.com/sylvode/plugins' },
      { text: 'Ramflux Docs', link: 'https://ramflux.org/docs' },
      { text: 'Fluxpeer', link: 'https://fluxpeer.org' },
      { text: 'sylvode.org', link: 'https://sylvode.org/' },
    ],
  },
]

export const frConfig: LocaleSpecificConfig<DefaultTheme.Config> = {
  themeConfig: {
    nav,
    sidebar: {
      '/fr/prx/': prxSidebar,
      '/fr/sd/': sdSidebar,
      '/fr/waf/': wafSidebar,
      '/fr/sylvode/': sylvodeSidebar,
      '/fr/memory/': memorySidebar,
      '/fr/email/': emailSidebar,
      '/fr/tensvode/': tensvodeSidebar,
      '/fr/dist/': distSidebar,
    },
    editLink: {
      pattern: 'https://github.com/sylvode/docs/edit/main/site/:path',
      text: 'Modifier cette page sur GitHub',
    },
    lastUpdated: {
      text: 'Derniere mise a jour',
    },
    docFooter: {
      prev: 'Page precedente',
      next: 'Page suivante',
    },
    outline: {
      label: 'Sur cette page',
      level: [2, 3],
    },
  },
}
