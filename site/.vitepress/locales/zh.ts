import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: 'PRX', link: '/zh/prx/' },
      { text: '安装', link: '/zh/prx/getting-started/installation' },
      { text: '快速开始', link: '/zh/prx/getting-started/quickstart' },
    ],
  },
  {
    text: '消息渠道',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/prx/channels/' },
      { text: '即时通讯应用', link: '/zh/prx/channels/messaging' },
      { text: '企业协作与开放协议', link: '/zh/prx/channels/enterprise' },
    ],
  },
  {
    text: 'LLM 提供商',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/prx/providers/' },
      { text: '本地与编程模型提供商', link: '/zh/prx/providers/local-and-coding' },
    ],
  },
  {
    text: '工具',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/tools/' },
      { text: '网页、媒体与外部集成', link: '/zh/prx/tools/integrations' },
    ],
  },
  {
    text: 'Agent 运行时',
    collapsed: true,
    items: [
      { text: '架构', link: '/zh/prx/agent/runtime' },
      { text: 'LLM 路由', link: '/zh/prx/router/' },
      { text: '因果树引擎', link: '/zh/prx/causal-tree/' },
      { text: '定时调度 (Xin)', link: '/zh/prx/cron/' },
      { text: '远程节点', link: '/zh/prx/nodes/' },
    ],
  },
  {
    text: '记忆系统',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/memory/' },
      { text: '嵌入、向量检索与 RAG', link: '/zh/prx/memory/retrieval' },
    ],
  },
  {
    text: '自进化',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/self-evolution/' },
      { text: '流水线', link: '/zh/prx/self-evolution/pipeline' },
    ],
  },
  {
    text: '插件 (WASM)',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/plugins/' },
      { text: '开发指南', link: '/zh/prx/plugins/developer-guide' },
    ],
  },
  {
    text: '网关',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/gateway/' },
      { text: 'API 参考', link: '/zh/prx/gateway/api-reference' },
      { text: '隧道', link: '/zh/prx/tunnel/' },
    ],
  },
  {
    text: '安全',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/security/' },
      { text: '策略引擎', link: '/zh/prx/security/policy-engine' },
      { text: '认证', link: '/zh/prx/auth/' },
    ],
  },
  {
    text: '配置',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/config/' },
      { text: '完整参考', link: '/zh/prx/config/reference' },
      { text: 'CLI 命令参考', link: '/zh/prx/cli/' },
      { text: '可观测性', link: '/zh/prx/observability/' },
      { text: '故障排除', link: '/zh/prx/troubleshooting/' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: 'SD', link: '/zh/sd/' },
      { text: '安装', link: '/zh/sd/getting-started/installation' },
    ],
  },
  {
    text: '扫描',
    collapsed: false,
    items: [
      { text: '扫描功能', link: '/zh/sd/scanning/' },
      { text: '检测引擎', link: '/zh/sd/detection/' },
      { text: '实时防护', link: '/zh/sd/realtime/' },
      { text: '威胁情报', link: '/zh/sd/signatures/' },
      { text: '隔离区', link: '/zh/sd/quarantine/' },
      { text: '告警与定时扫描', link: '/zh/sd/alerts/' },
      { text: '网络防护', link: '/zh/sd/network/' },
    ],
  },
  {
    text: '配置',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/sd/configuration/' },
      { text: 'CLI 命令参考', link: '/zh/sd/cli/' },
      { text: '故障排除', link: '/zh/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: 'WAF', link: '/zh/waf/' },
      { text: '安装', link: '/zh/waf/getting-started/installation' },
    ],
  },
  {
    text: '规则引擎',
    collapsed: false,
    items: [
      { text: '规则引擎', link: '/zh/waf/rules/' },
      { text: '网关', link: '/zh/waf/gateway/' },
      { text: '集群', link: '/zh/waf/cluster/' },
      { text: 'CrowdSec', link: '/zh/waf/crowdsec/' },
      { text: '管理界面', link: '/zh/waf/admin-ui/' },
    ],
  },
  {
    text: '配置',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/waf/configuration/' },
      { text: 'CLI 命令参考', link: '/zh/waf/cli/' },
      { text: '故障排除', link: '/zh/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: 'Sylvode', link: '/zh/sylvode/' },
      { text: '安装', link: '/zh/sylvode/getting-started/installation' },
    ],
  },
  {
    text: '工作区',
    collapsed: false,
    items: [
      { text: '工作区', link: '/zh/sylvode/workspace/' },
      { text: '工作项', link: '/zh/sylvode/issues/' },
      { text: '治理', link: '/zh/sylvode/governance/' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: 'API', link: '/zh/sylvode/api/' },
      { text: 'MCP 服务', link: '/zh/sylvode/mcp-server/' },
      { text: '部署指南', link: '/zh/sylvode/deployment/' },
      { text: 'CLI 命令参考', link: '/zh/sylvode/cli/' },
      { text: '配置', link: '/zh/sylvode/configuration/' },
      { text: '故障排除', link: '/zh/sylvode/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: 'Memory', link: '/zh/memory/' },
      { text: '安装', link: '/zh/memory/getting-started/installation' },
    ],
  },
  {
    text: '向量嵌入',
    collapsed: false,
    items: [
      { text: '向量嵌入', link: '/zh/memory/embedding/' },
      { text: '存储', link: '/zh/memory/storage/' },
      { text: 'MCP 协议', link: '/zh/memory/mcp/' },
      { text: '配置', link: '/zh/memory/configuration/' },
      { text: '故障排除', link: '/zh/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: 'Email', link: '/zh/email/' },
      { text: '安装', link: '/zh/email/getting-started/installation' },
    ],
  },
  {
    text: '邮箱账户',
    collapsed: false,
    items: [
      { text: '邮箱账户', link: '/zh/email/accounts/' },
      { text: '存储', link: '/zh/email/storage/' },
      { text: '配置', link: '/zh/email/configuration/' },
      { text: '故障排除', link: '/zh/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: 'Dist', link: '/zh/dist/' },
      { text: '安装', link: '/zh/dist/getting-started/installation' },
    ],
  },
  {
    text: '产品管理',
    collapsed: false,
    items: [
      { text: '产品管理', link: '/zh/dist/products/' },
      { text: '应用分发', link: '/zh/dist/distribution/' },
      { text: 'API', link: '/zh/dist/api/' },
      { text: '部署与配置', link: '/zh/dist/deployment/' },
      { text: '故障排除', link: '/zh/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Tensvode', link: '/zh/tensvode/' },
      { text: '安装指南', link: '/zh/tensvode/installation' },
      { text: 'CLI 与服务端', link: '/zh/tensvode/cli-and-server' },
    ],
  },
]

const nav: DefaultTheme.NavItem[] = [
  { text: 'Sylvode', link: '/zh/sylvode/' },
  { text: 'PRX', link: '/zh/prx/' },
  { text: 'WAF', link: '/zh/waf/' },
  { text: 'SD', link: '/zh/sd/' },
  { text: 'Tensvode', link: '/zh/tensvode/' },
  { text: 'Dist', link: '/zh/dist/' },
  {
    text: '更多',
    items: [
      { text: 'Memory', link: '/zh/memory/' },
      { text: 'Email', link: '/zh/email/' },
      { text: 'Voice', link: 'https://github.com/sylvode/voice' },
      { text: 'Voice Realtime', link: 'https://github.com/sylvode/voice-realtime' },
      { text: 'Plugins', link: 'https://github.com/sylvode/plugins' },
      { text: 'Ramflux Docs', link: 'https://ramflux.org/docs' },
      { text: 'Fluxpeer', link: 'https://fluxpeer.org' },
      { text: 'sylvode.org', link: 'https://sylvode.org/zh/' },
    ],
  },
]

export const zhConfig: LocaleSpecificConfig<DefaultTheme.Config> = {
  themeConfig: {
    nav,
    sidebar: {
      '/zh/prx/': prxSidebar,
      '/zh/sd/': sdSidebar,
      '/zh/waf/': wafSidebar,
      '/zh/sylvode/': sylvodeSidebar,
      '/zh/memory/': memorySidebar,
      '/zh/email/': emailSidebar,
      '/zh/tensvode/': tensvodeSidebar,
      '/zh/dist/': distSidebar,
    },
    editLink: {
      pattern: 'https://github.com/sylvode/docs/edit/main/site/:path',
      text: '在 GitHub 上编辑此页',
    },
    lastUpdated: {
      text: '最后更新于',
    },
    docFooter: {
      prev: '上一页',
      next: '下一页',
    },
    outline: {
      label: '页面导航',
      level: [2, 3],
    },
  },
}
