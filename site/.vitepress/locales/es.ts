import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Comenzar',
    collapsed: false,
    items: [
      { text: 'PRX', link: '/es/prx/' },
      { text: 'Instalacion', link: '/es/prx/getting-started/installation' },
      { text: 'Inicio rapido', link: '/es/prx/getting-started/quickstart' },
    ],
  },
  {
    text: 'Canales',
    collapsed: false,
    items: [
      { text: 'Descripcion general', link: '/es/prx/channels/' },
      { text: 'Aplicaciones de mensajeria', link: '/es/prx/channels/messaging' },
      { text: 'Empresariales y protocolos abiertos', link: '/es/prx/channels/enterprise' },
    ],
  },
  {
    text: 'Proveedores LLM',
    collapsed: false,
    items: [
      { text: 'Descripcion general', link: '/es/prx/providers/' },
      { text: 'Proveedores locales y de codigo', link: '/es/prx/providers/local-and-coding' },
    ],
  },
  {
    text: 'Herramientas',
    collapsed: true,
    items: [
      { text: 'Descripcion general', link: '/es/prx/tools/' },
      { text: 'Web, multimedia e integraciones', link: '/es/prx/tools/integrations' },
    ],
  },
  {
    text: 'Runtime del agente',
    collapsed: true,
    items: [
      { text: 'Arquitectura', link: '/es/prx/agent/runtime' },
      { text: 'Router LLM', link: '/es/prx/router/' },
      { text: 'Motor de Arbol Causal', link: '/es/prx/causal-tree/' },
      { text: 'Programacion (Xin)', link: '/es/prx/cron/' },
      { text: 'Nodos remotos', link: '/es/prx/nodes/' },
    ],
  },
  {
    text: 'Sistema de memoria',
    collapsed: true,
    items: [
      { text: 'Descripcion general', link: '/es/prx/memory/' },
      { text: 'Embeddings, busqueda vectorial y RAG', link: '/es/prx/memory/retrieval' },
    ],
  },
  {
    text: 'Auto-evolucion',
    collapsed: true,
    items: [
      { text: 'Descripcion general', link: '/es/prx/self-evolution/' },
      { text: 'Pipeline', link: '/es/prx/self-evolution/pipeline' },
    ],
  },
  {
    text: 'Plugins (WASM)',
    collapsed: true,
    items: [
      { text: 'Descripcion general', link: '/es/prx/plugins/' },
      { text: 'Guia de desarrollo', link: '/es/prx/plugins/developer-guide' },
    ],
  },
  {
    text: 'Gateway',
    collapsed: true,
    items: [
      { text: 'Descripcion general', link: '/es/prx/gateway/' },
      { text: 'Referencia API', link: '/es/prx/gateway/api-reference' },
      { text: 'Tunel', link: '/es/prx/tunnel/' },
    ],
  },
  {
    text: 'Seguridad',
    collapsed: true,
    items: [
      { text: 'Descripcion general', link: '/es/prx/security/' },
      { text: 'Motor de politicas', link: '/es/prx/security/policy-engine' },
      { text: 'Autenticacion', link: '/es/prx/auth/' },
    ],
  },
  {
    text: 'Configuracion',
    collapsed: true,
    items: [
      { text: 'Descripcion general', link: '/es/prx/config/' },
      { text: 'Referencia completa', link: '/es/prx/config/reference' },
      { text: 'Referencia CLI', link: '/es/prx/cli/' },
      { text: 'Observabilidad', link: '/es/prx/observability/' },
      { text: 'Solucion de problemas', link: '/es/prx/troubleshooting/' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Comenzar',
    collapsed: false,
    items: [
      { text: 'SD', link: '/es/sd/' },
      { text: 'Instalacion', link: '/es/sd/getting-started/installation' },
    ],
  },
  {
    text: 'Escaneo',
    collapsed: false,
    items: [
      { text: 'Escaneo', link: '/es/sd/scanning/' },
      { text: 'Motor de deteccion', link: '/es/sd/detection/' },
      { text: 'Proteccion en tiempo real', link: '/es/sd/realtime/' },
      { text: 'Inteligencia de amenazas', link: '/es/sd/signatures/' },
      { text: 'Cuarentena', link: '/es/sd/quarantine/' },
      { text: 'Alertas y programacion', link: '/es/sd/alerts/' },
      { text: 'Proteccion de red', link: '/es/sd/network/' },
    ],
  },
  {
    text: 'Configuracion',
    collapsed: true,
    items: [
      { text: 'Descripcion general', link: '/es/sd/configuration/' },
      { text: 'Referencia CLI', link: '/es/sd/cli/' },
      { text: 'Solucion de problemas', link: '/es/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Comenzar',
    collapsed: false,
    items: [
      { text: 'WAF', link: '/es/waf/' },
      { text: 'Instalacion', link: '/es/waf/getting-started/installation' },
    ],
  },
  {
    text: 'Motor de reglas',
    collapsed: false,
    items: [
      { text: 'Motor de reglas', link: '/es/waf/rules/' },
      { text: 'Gateway', link: '/es/waf/gateway/' },
      { text: 'Cluster', link: '/es/waf/cluster/' },
      { text: 'CrowdSec', link: '/es/waf/crowdsec/' },
      { text: 'UI de administracion', link: '/es/waf/admin-ui/' },
    ],
  },
  {
    text: 'Configuracion',
    collapsed: true,
    items: [
      { text: 'Descripcion general', link: '/es/waf/configuration/' },
      { text: 'Referencia CLI', link: '/es/waf/cli/' },
      { text: 'Solucion de problemas', link: '/es/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Comenzar',
    collapsed: false,
    items: [
      { text: 'Sylvode', link: '/es/sylvode/' },
      { text: 'Instalacion', link: '/es/sylvode/getting-started/installation' },
    ],
  },
  {
    text: 'Espacio de trabajo',
    collapsed: false,
    items: [
      { text: 'Espacio de trabajo', link: '/es/sylvode/workspace/' },
      { text: 'Elementos de trabajo', link: '/es/sylvode/issues/' },
      { text: 'Gobernanza', link: '/es/sylvode/governance/' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: 'API', link: '/es/sylvode/api/' },
      { text: 'Servidor MCP', link: '/es/sylvode/mcp-server/' },
      { text: 'Despliegue', link: '/es/sylvode/deployment/' },
      { text: 'Referencia CLI', link: '/es/sylvode/cli/' },
      { text: 'Configuracion', link: '/es/sylvode/configuration/' },
      { text: 'Solucion de problemas', link: '/es/sylvode/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Comenzar',
    collapsed: false,
    items: [
      { text: 'Memory', link: '/es/memory/' },
      { text: 'Instalacion', link: '/es/memory/getting-started/installation' },
    ],
  },
  {
    text: 'Embeddings vectoriales',
    collapsed: false,
    items: [
      { text: 'Embeddings vectoriales', link: '/es/memory/embedding/' },
      { text: 'Almacenamiento', link: '/es/memory/storage/' },
      { text: 'Protocolo MCP', link: '/es/memory/mcp/' },
      { text: 'Configuracion', link: '/es/memory/configuration/' },
      { text: 'Solucion de problemas', link: '/es/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Comenzar',
    collapsed: false,
    items: [
      { text: 'Email', link: '/es/email/' },
      { text: 'Instalacion', link: '/es/email/getting-started/installation' },
    ],
  },
  {
    text: 'Cuentas de correo',
    collapsed: false,
    items: [
      { text: 'Cuentas de correo', link: '/es/email/accounts/' },
      { text: 'Almacenamiento', link: '/es/email/storage/' },
      { text: 'Configuracion', link: '/es/email/configuration/' },
      { text: 'Solucion de problemas', link: '/es/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Comenzar',
    collapsed: false,
    items: [
      { text: 'Dist', link: '/es/dist/' },
      { text: 'Instalacion', link: '/es/dist/getting-started/installation' },
    ],
  },
  {
    text: 'Gestion de productos',
    collapsed: false,
    items: [
      { text: 'Gestion de productos', link: '/es/dist/products/' },
      { text: 'Distribucion de apps', link: '/es/dist/distribution/' },
      { text: 'API', link: '/es/dist/api/' },
      { text: 'Despliegue y configuracion', link: '/es/dist/deployment/' },
      { text: 'Solucion de problemas', link: '/es/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Tensvode', link: '/es/tensvode/' },
      { text: 'Instalacion', link: '/es/tensvode/installation' },
      { text: 'CLI y servidor', link: '/es/tensvode/cli-and-server' },
    ],
  },
]

const nav: DefaultTheme.NavItem[] = [
  { text: 'Sylvode', link: '/es/sylvode/' },
  { text: 'PRX', link: '/es/prx/' },
  { text: 'WAF', link: '/es/waf/' },
  { text: 'SD', link: '/es/sd/' },
  { text: 'Tensvode', link: '/es/tensvode/' },
  { text: 'Dist', link: '/es/dist/' },
  {
    text: 'Mas',
    items: [
      { text: 'Memory', link: '/es/memory/' },
      { text: 'Email', link: '/es/email/' },
      { text: 'Voice', link: 'https://github.com/sylvode/voice' },
      { text: 'Voice Realtime', link: 'https://github.com/sylvode/voice-realtime' },
      { text: 'Plugins', link: 'https://github.com/sylvode/plugins' },
      { text: 'Ramflux Docs', link: 'https://ramflux.org/docs' },
      { text: 'Fluxpeer', link: 'https://fluxpeer.org' },
      { text: 'sylvode.org', link: 'https://sylvode.org/' },
    ],
  },
]

export const esConfig: LocaleSpecificConfig<DefaultTheme.Config> = {
  themeConfig: {
    nav,
    sidebar: {
      '/es/prx/': prxSidebar,
      '/es/sd/': sdSidebar,
      '/es/waf/': wafSidebar,
      '/es/sylvode/': sylvodeSidebar,
      '/es/memory/': memorySidebar,
      '/es/email/': emailSidebar,
      '/es/tensvode/': tensvodeSidebar,
      '/es/dist/': distSidebar,
    },
    editLink: {
      pattern: 'https://github.com/sylvode/docs/edit/main/site/:path',
      text: 'Editar esta pagina en GitHub',
    },
    lastUpdated: {
      text: 'Ultima actualizacion',
    },
    docFooter: {
      prev: 'Pagina anterior',
      next: 'Pagina siguiente',
    },
    outline: {
      label: 'En esta pagina',
      level: [2, 3],
    },
  },
}
