import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'დაწყება',
    collapsed: false,
    items: [
      { text: 'PRX', link: '/ka/prx/' },
      { text: 'ინსტალაცია', link: '/ka/prx/getting-started/installation' },
      { text: 'სწრაფი დაწყება', link: '/ka/prx/getting-started/quickstart' },
    ],
  },
  {
    text: 'არხები',
    collapsed: false,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/channels/' },
      { text: 'შეტყობინებების აპები', link: '/ka/prx/channels/messaging' },
      { text: 'კორპორატიული და ღია პროტოკოლები', link: '/ka/prx/channels/enterprise' },
    ],
  },
  {
    text: 'LLM პროვაიდერები',
    collapsed: false,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/providers/' },
      { text: 'ლოკალური და კოდინგ პროვაიდერები', link: '/ka/prx/providers/local-and-coding' },
    ],
  },
  {
    text: 'ხელსაწყოები',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/tools/' },
      { text: 'ვები, მედია და ინტეგრაციები', link: '/ka/prx/tools/integrations' },
    ],
  },
  {
    text: 'აგენტის გარემო',
    collapsed: true,
    items: [
      { text: 'არქიტექტურა', link: '/ka/prx/agent/runtime' },
      { text: 'LLM მარშრუტიზატორი', link: '/ka/prx/router/' },
      { text: 'მიზეზობრივი ხის ძრავა', link: '/ka/prx/causal-tree/' },
      { text: 'დაგეგმვა (Xin)', link: '/ka/prx/cron/' },
      { text: 'დისტანციური კვანძები', link: '/ka/prx/nodes/' },
    ],
  },
  {
    text: 'მეხსიერების სისტემა',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/memory/' },
      { text: 'ემბედინგები, ვექტორული ძიება და RAG', link: '/ka/prx/memory/retrieval' },
    ],
  },
  {
    text: 'თვით-ევოლუცია',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/self-evolution/' },
      { text: 'კონვეიერი', link: '/ka/prx/self-evolution/pipeline' },
    ],
  },
  {
    text: 'დანამატები (WASM)',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/plugins/' },
      { text: 'დეველოპერის სახელმძღვანელო', link: '/ka/prx/plugins/developer-guide' },
    ],
  },
  {
    text: 'კარიბჭე',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/gateway/' },
      { text: 'API ცნობარი', link: '/ka/prx/gateway/api-reference' },
      { text: 'გვირაბი', link: '/ka/prx/tunnel/' },
    ],
  },
  {
    text: 'უსაფრთხოება',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/security/' },
      { text: 'პოლიტიკის ძრავი', link: '/ka/prx/security/policy-engine' },
      { text: 'ავთენტიფიკაცია', link: '/ka/prx/auth/' },
    ],
  },
  {
    text: 'კონფიგურაცია',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/config/' },
      { text: 'სრული ცნობარი', link: '/ka/prx/config/reference' },
      { text: 'CLI ცნობარი', link: '/ka/prx/cli/' },
      { text: 'დაკვირვებადობა', link: '/ka/prx/observability/' },
      { text: 'პრობლემების მოგვარება', link: '/ka/prx/troubleshooting/' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'დაწყება',
    collapsed: false,
    items: [
      { text: 'SD', link: '/ka/sd/' },
      { text: 'ინსტალაცია', link: '/ka/sd/getting-started/installation' },
    ],
  },
  {
    text: 'სკანირება',
    collapsed: false,
    items: [
      { text: 'სკანირება', link: '/ka/sd/scanning/' },
      { text: 'აღმოჩენის ძრავი', link: '/ka/sd/detection/' },
      { text: 'რეალურ დროში დაცვა', link: '/ka/sd/realtime/' },
      { text: 'საფრთხის დაზვერვა', link: '/ka/sd/signatures/' },
      { text: 'კარანტინი', link: '/ka/sd/quarantine/' },
      { text: 'შეტყობინებები და დაგეგმვა', link: '/ka/sd/alerts/' },
      { text: 'ქსელური დაცვა', link: '/ka/sd/network/' },
    ],
  },
  {
    text: 'კონფიგურაცია',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/sd/configuration/' },
      { text: 'CLI ცნობარი', link: '/ka/sd/cli/' },
      { text: 'პრობლემების მოგვარება', link: '/ka/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'დაწყება',
    collapsed: false,
    items: [
      { text: 'WAF', link: '/ka/waf/' },
      { text: 'ინსტალაცია', link: '/ka/waf/getting-started/installation' },
    ],
  },
  {
    text: 'წესების ძრავი',
    collapsed: false,
    items: [
      { text: 'წესების ძრავი', link: '/ka/waf/rules/' },
      { text: 'კარიბჭე', link: '/ka/waf/gateway/' },
      { text: 'კლასტერი', link: '/ka/waf/cluster/' },
      { text: 'CrowdSec', link: '/ka/waf/crowdsec/' },
      { text: 'ადმინისტრაციის UI', link: '/ka/waf/admin-ui/' },
    ],
  },
  {
    text: 'კონფიგურაცია',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/waf/configuration/' },
      { text: 'CLI ცნობარი', link: '/ka/waf/cli/' },
      { text: 'პრობლემების მოგვარება', link: '/ka/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'დაწყება',
    collapsed: false,
    items: [
      { text: 'Sylvode', link: '/ka/sylvode/' },
      { text: 'ინსტალაცია', link: '/ka/sylvode/getting-started/installation' },
    ],
  },
  {
    text: 'სამუშაო სივრცე',
    collapsed: false,
    items: [
      { text: 'სამუშაო სივრცე', link: '/ka/sylvode/workspace/' },
      { text: 'სამუშაო ელემენტები', link: '/ka/sylvode/issues/' },
      { text: 'მმართველობა', link: '/ka/sylvode/governance/' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: 'API', link: '/ka/sylvode/api/' },
      { text: 'MCP სერვერი', link: '/ka/sylvode/mcp-server/' },
      { text: 'განთავსება', link: '/ka/sylvode/deployment/' },
      { text: 'CLI ცნობარი', link: '/ka/sylvode/cli/' },
      { text: 'კონფიგურაცია', link: '/ka/sylvode/configuration/' },
      { text: 'პრობლემების მოგვარება', link: '/ka/sylvode/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'დაწყება',
    collapsed: false,
    items: [
      { text: 'Memory', link: '/ka/memory/' },
      { text: 'ინსტალაცია', link: '/ka/memory/getting-started/installation' },
    ],
  },
  {
    text: 'ვექტორული ჩანერგვა',
    collapsed: false,
    items: [
      { text: 'ვექტორული ჩანერგვა', link: '/ka/memory/embedding/' },
      { text: 'საცავი', link: '/ka/memory/storage/' },
      { text: 'MCP პროტოკოლი', link: '/ka/memory/mcp/' },
      { text: 'კონფიგურაცია', link: '/ka/memory/configuration/' },
      { text: 'პრობლემების მოგვარება', link: '/ka/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'დაწყება',
    collapsed: false,
    items: [
      { text: 'Email', link: '/ka/email/' },
      { text: 'ინსტალაცია', link: '/ka/email/getting-started/installation' },
    ],
  },
  {
    text: 'ელ-ფოსტის ანგარიშები',
    collapsed: false,
    items: [
      { text: 'ელ-ფოსტის ანგარიშები', link: '/ka/email/accounts/' },
      { text: 'საცავი', link: '/ka/email/storage/' },
      { text: 'კონფიგურაცია', link: '/ka/email/configuration/' },
      { text: 'პრობლემების მოგვარება', link: '/ka/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'დაწყება',
    collapsed: false,
    items: [
      { text: 'Dist', link: '/ka/dist/' },
      { text: 'ინსტალაცია', link: '/ka/dist/getting-started/installation' },
    ],
  },
  {
    text: 'პროდუქტის მართვა',
    collapsed: false,
    items: [
      { text: 'პროდუქტის მართვა', link: '/ka/dist/products/' },
      { text: 'აპლიკაციის გავრცელება', link: '/ka/dist/distribution/' },
      { text: 'API', link: '/ka/dist/api/' },
      { text: 'განთავსება და კონფიგურაცია', link: '/ka/dist/deployment/' },
      { text: 'პრობლემების მოგვარება', link: '/ka/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Tensvode', link: '/ka/tensvode/' },
      { text: 'ინსტალაცია', link: '/ka/tensvode/installation' },
      { text: 'CLI და სერვერი', link: '/ka/tensvode/cli-and-server' },
    ],
  },
]

const nav: DefaultTheme.NavItem[] = [
  { text: 'Sylvode', link: '/ka/sylvode/' },
  { text: 'PRX', link: '/ka/prx/' },
  { text: 'WAF', link: '/ka/waf/' },
  { text: 'SD', link: '/ka/sd/' },
  { text: 'Tensvode', link: '/ka/tensvode/' },
  { text: 'Dist', link: '/ka/dist/' },
  {
    text: 'მეტი',
    items: [
      { text: 'Memory', link: '/ka/memory/' },
      { text: 'Email', link: '/ka/email/' },
      { text: 'Voice', link: 'https://github.com/sylvode/voice' },
      { text: 'Voice Realtime', link: 'https://github.com/sylvode/voice-realtime' },
      { text: 'Plugins', link: 'https://github.com/sylvode/plugins' },
      { text: 'Ramflux Docs', link: 'https://ramflux.org/docs' },
      { text: 'Fluxpeer', link: 'https://fluxpeer.org' },
      { text: 'sylvode.org', link: 'https://sylvode.org/ka/' },
    ],
  },
]

export const kaConfig: LocaleSpecificConfig<DefaultTheme.Config> = {
  themeConfig: {
    nav,
    sidebar: {
      '/ka/prx/': prxSidebar,
      '/ka/sd/': sdSidebar,
      '/ka/waf/': wafSidebar,
      '/ka/sylvode/': sylvodeSidebar,
      '/ka/memory/': memorySidebar,
      '/ka/email/': emailSidebar,
      '/ka/tensvode/': tensvodeSidebar,
      '/ka/dist/': distSidebar,
    },
    editLink: {
      pattern: 'https://github.com/sylvode/docs/edit/main/site/:path',
      text: 'GitHub-ზე ამ გვერდის რედაქტირება',
    },
    lastUpdated: {
      text: 'ბოლო განახლება',
    },
    docFooter: {
      prev: 'წინა გვერდი',
      next: 'შემდეგი გვერდი',
    },
    outline: {
      label: 'ამ გვერდზე',
      level: [2, 3],
    },
  },
}
