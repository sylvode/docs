import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'البدء السريع',
    collapsed: false,
    items: [
      { text: 'PRX', link: '/ar/prx/' },
      { text: 'التثبيت', link: '/ar/prx/getting-started/installation' },
      { text: 'بداية سريعة', link: '/ar/prx/getting-started/quickstart' },
    ],
  },
  {
    text: 'القنوات',
    collapsed: false,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/channels/' },
      { text: 'تطبيقات المراسلة', link: '/ar/prx/channels/messaging' },
      { text: 'المؤسسات والبروتوكولات المفتوحة', link: '/ar/prx/channels/enterprise' },
    ],
  },
  {
    text: 'مزودو LLM',
    collapsed: false,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/providers/' },
      { text: 'المزودون المحليون ومزودو البرمجة', link: '/ar/prx/providers/local-and-coding' },
    ],
  },
  {
    text: 'الادوات',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/tools/' },
      { text: 'الويب والوسائط والتكاملات', link: '/ar/prx/tools/integrations' },
    ],
  },
  {
    text: 'وقت تشغيل الوكيل',
    collapsed: true,
    items: [
      { text: 'البنية', link: '/ar/prx/agent/runtime' },
      { text: 'موجه LLM', link: '/ar/prx/router/' },
      { text: 'محرك الشجرة السببية', link: '/ar/prx/causal-tree/' },
      { text: 'الجدولة (Xin)', link: '/ar/prx/cron/' },
      { text: 'العقد البعيدة', link: '/ar/prx/nodes/' },
    ],
  },
  {
    text: 'نظام الذاكرة',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/memory/' },
      { text: 'التضمينات والبحث المتجهي و RAG', link: '/ar/prx/memory/retrieval' },
    ],
  },
  {
    text: 'التطور الذاتي',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/self-evolution/' },
      { text: 'خط الانابيب', link: '/ar/prx/self-evolution/pipeline' },
    ],
  },
  {
    text: 'الاضافات (WASM)',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/plugins/' },
      { text: 'دليل المطور', link: '/ar/prx/plugins/developer-guide' },
    ],
  },
  {
    text: 'البوابة',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/gateway/' },
      { text: 'مرجع API', link: '/ar/prx/gateway/api-reference' },
      { text: 'النفق', link: '/ar/prx/tunnel/' },
    ],
  },
  {
    text: 'الامان',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/security/' },
      { text: 'محرك السياسات', link: '/ar/prx/security/policy-engine' },
      { text: 'المصادقة', link: '/ar/prx/auth/' },
    ],
  },
  {
    text: 'الاعدادات',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/config/' },
      { text: 'المرجع الكامل', link: '/ar/prx/config/reference' },
      { text: 'مرجع CLI', link: '/ar/prx/cli/' },
      { text: 'المراقبة', link: '/ar/prx/observability/' },
      { text: 'استكشاف الاخطاء', link: '/ar/prx/troubleshooting/' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'البدء السريع',
    collapsed: false,
    items: [
      { text: 'SD', link: '/ar/sd/' },
      { text: 'التثبيت', link: '/ar/sd/getting-started/installation' },
    ],
  },
  {
    text: 'الفحص',
    collapsed: false,
    items: [
      { text: 'الفحص', link: '/ar/sd/scanning/' },
      { text: 'محرك الكشف', link: '/ar/sd/detection/' },
      { text: 'الحماية في الوقت الفعلي', link: '/ar/sd/realtime/' },
      { text: 'استخبارات التهديدات', link: '/ar/sd/signatures/' },
      { text: 'الحجر الصحي', link: '/ar/sd/quarantine/' },
      { text: 'التنبيهات والجدولة', link: '/ar/sd/alerts/' },
      { text: 'حماية الشبكة', link: '/ar/sd/network/' },
    ],
  },
  {
    text: 'الاعدادات',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/sd/configuration/' },
      { text: 'مرجع CLI', link: '/ar/sd/cli/' },
      { text: 'استكشاف الاخطاء', link: '/ar/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'البدء السريع',
    collapsed: false,
    items: [
      { text: 'WAF', link: '/ar/waf/' },
      { text: 'التثبيت', link: '/ar/waf/getting-started/installation' },
    ],
  },
  {
    text: 'محرك القواعد',
    collapsed: false,
    items: [
      { text: 'محرك القواعد', link: '/ar/waf/rules/' },
      { text: 'البوابة', link: '/ar/waf/gateway/' },
      { text: 'المجموعة', link: '/ar/waf/cluster/' },
      { text: 'CrowdSec', link: '/ar/waf/crowdsec/' },
      { text: 'واجهة الادارة', link: '/ar/waf/admin-ui/' },
    ],
  },
  {
    text: 'الاعدادات',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/waf/configuration/' },
      { text: 'مرجع CLI', link: '/ar/waf/cli/' },
      { text: 'استكشاف الاخطاء', link: '/ar/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'البدء السريع',
    collapsed: false,
    items: [
      { text: 'Sylvode', link: '/ar/sylvode/' },
      { text: 'التثبيت', link: '/ar/sylvode/getting-started/installation' },
    ],
  },
  {
    text: 'مساحة العمل',
    collapsed: false,
    items: [
      { text: 'مساحة العمل', link: '/ar/sylvode/workspace/' },
      { text: 'عناصر العمل', link: '/ar/sylvode/issues/' },
      { text: 'الحوكمة', link: '/ar/sylvode/governance/' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: 'API', link: '/ar/sylvode/api/' },
      { text: 'خادم MCP', link: '/ar/sylvode/mcp-server/' },
      { text: 'النشر', link: '/ar/sylvode/deployment/' },
      { text: 'مرجع CLI', link: '/ar/sylvode/cli/' },
      { text: 'الاعدادات', link: '/ar/sylvode/configuration/' },
      { text: 'استكشاف الاخطاء', link: '/ar/sylvode/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'البدء السريع',
    collapsed: false,
    items: [
      { text: 'Memory', link: '/ar/memory/' },
      { text: 'التثبيت', link: '/ar/memory/getting-started/installation' },
    ],
  },
  {
    text: 'تضمين المتجهات',
    collapsed: false,
    items: [
      { text: 'تضمين المتجهات', link: '/ar/memory/embedding/' },
      { text: 'التخزين', link: '/ar/memory/storage/' },
      { text: 'بروتوكول MCP', link: '/ar/memory/mcp/' },
      { text: 'الاعدادات', link: '/ar/memory/configuration/' },
      { text: 'استكشاف الاخطاء', link: '/ar/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'البدء السريع',
    collapsed: false,
    items: [
      { text: 'Email', link: '/ar/email/' },
      { text: 'التثبيت', link: '/ar/email/getting-started/installation' },
    ],
  },
  {
    text: 'حسابات البريد',
    collapsed: false,
    items: [
      { text: 'حسابات البريد', link: '/ar/email/accounts/' },
      { text: 'التخزين', link: '/ar/email/storage/' },
      { text: 'الاعدادات', link: '/ar/email/configuration/' },
      { text: 'استكشاف الاخطاء', link: '/ar/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'البدء السريع',
    collapsed: false,
    items: [
      { text: 'Dist', link: '/ar/dist/' },
      { text: 'التثبيت', link: '/ar/dist/getting-started/installation' },
    ],
  },
  {
    text: 'ادارة المنتجات',
    collapsed: false,
    items: [
      { text: 'ادارة المنتجات', link: '/ar/dist/products/' },
      { text: 'توزيع التطبيقات', link: '/ar/dist/distribution/' },
      { text: 'API', link: '/ar/dist/api/' },
      { text: 'النشر والتكوين', link: '/ar/dist/deployment/' },
      { text: 'استكشاف الاخطاء', link: '/ar/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Tensvode', link: '/ar/tensvode/' },
      { text: 'التثبيت', link: '/ar/tensvode/installation' },
      { text: 'واجهة الأوامر والخادم', link: '/ar/tensvode/cli-and-server' },
    ],
  },
]

const nav: DefaultTheme.NavItem[] = [
  { text: 'Sylvode', link: '/ar/sylvode/' },
  { text: 'PRX', link: '/ar/prx/' },
  { text: 'WAF', link: '/ar/waf/' },
  { text: 'SD', link: '/ar/sd/' },
  { text: 'Tensvode', link: '/ar/tensvode/' },
  { text: 'Dist', link: '/ar/dist/' },
  {
    text: 'المزيد',
    items: [
      { text: 'Memory', link: '/ar/memory/' },
      { text: 'Email', link: '/ar/email/' },
      { text: 'Voice', link: 'https://github.com/sylvode/voice' },
      { text: 'Voice Realtime', link: 'https://github.com/sylvode/voice-realtime' },
      { text: 'Plugins', link: 'https://github.com/sylvode/plugins' },
      { text: 'Ramflux Docs', link: 'https://ramflux.org/docs' },
      { text: 'Fluxpeer', link: 'https://fluxpeer.org' },
      { text: 'sylvode.org', link: 'https://sylvode.org/' },
    ],
  },
]

export const arConfig: LocaleSpecificConfig<DefaultTheme.Config> = {
  themeConfig: {
    nav,
    sidebar: {
      '/ar/prx/': prxSidebar,
      '/ar/sd/': sdSidebar,
      '/ar/waf/': wafSidebar,
      '/ar/sylvode/': sylvodeSidebar,
      '/ar/memory/': memorySidebar,
      '/ar/email/': emailSidebar,
      '/ar/tensvode/': tensvodeSidebar,
      '/ar/dist/': distSidebar,
    },
    editLink: {
      pattern: 'https://github.com/sylvode/docs/edit/main/site/:path',
      text: 'تحرير هذه الصفحة على GitHub',
    },
    lastUpdated: {
      text: 'اخر تحديث',
    },
    docFooter: {
      prev: 'الصفحة السابقة',
      next: 'الصفحة التالية',
    },
    outline: {
      label: 'في هذه الصفحة',
      level: [2, 3],
    },
  },
}
