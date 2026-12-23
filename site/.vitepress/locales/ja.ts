import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: 'PRX', link: '/ja/prx/' },
      { text: 'インストール', link: '/ja/prx/getting-started/installation' },
      { text: 'クイックスタート', link: '/ja/prx/getting-started/quickstart' },
    ],
  },
  {
    text: 'チャンネル',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/prx/channels/' },
      { text: 'メッセージングアプリ', link: '/ja/prx/channels/messaging' },
      { text: 'エンタープライズ・オープンプロトコル', link: '/ja/prx/channels/enterprise' },
    ],
  },
  {
    text: 'LLM プロバイダー',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/prx/providers/' },
      { text: 'ローカル・コーディングプロバイダー', link: '/ja/prx/providers/local-and-coding' },
    ],
  },
  {
    text: 'ツール',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/tools/' },
      { text: 'Web・メディア・外部連携', link: '/ja/prx/tools/integrations' },
    ],
  },
  {
    text: 'エージェントランタイム',
    collapsed: true,
    items: [
      { text: 'アーキテクチャ', link: '/ja/prx/agent/runtime' },
      { text: 'LLMルーター', link: '/ja/prx/router/' },
      { text: '因果ツリーエンジン', link: '/ja/prx/causal-tree/' },
      { text: 'スケジューリング (Xin)', link: '/ja/prx/cron/' },
      { text: 'リモートノード', link: '/ja/prx/nodes/' },
    ],
  },
  {
    text: 'メモリシステム',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/memory/' },
      { text: '埋め込み・ベクトル検索・RAG', link: '/ja/prx/memory/retrieval' },
    ],
  },
  {
    text: '自己進化',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/self-evolution/' },
      { text: 'パイプライン', link: '/ja/prx/self-evolution/pipeline' },
    ],
  },
  {
    text: 'プラグイン (WASM)',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/plugins/' },
      { text: '開発ガイド', link: '/ja/prx/plugins/developer-guide' },
    ],
  },
  {
    text: 'ゲートウェイ',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/gateway/' },
      { text: 'APIリファレンス', link: '/ja/prx/gateway/api-reference' },
      { text: 'トンネル', link: '/ja/prx/tunnel/' },
    ],
  },
  {
    text: 'セキュリティ',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/security/' },
      { text: 'ポリシーエンジン', link: '/ja/prx/security/policy-engine' },
      { text: '認証', link: '/ja/prx/auth/' },
    ],
  },
  {
    text: '設定',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/config/' },
      { text: '完全リファレンス', link: '/ja/prx/config/reference' },
      { text: 'CLIリファレンス', link: '/ja/prx/cli/' },
      { text: 'オブザーバビリティ', link: '/ja/prx/observability/' },
      { text: 'トラブルシューティング', link: '/ja/prx/troubleshooting/' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: 'SD', link: '/ja/sd/' },
      { text: 'インストール', link: '/ja/sd/getting-started/installation' },
    ],
  },
  {
    text: 'スキャン',
    collapsed: false,
    items: [
      { text: 'スキャン', link: '/ja/sd/scanning/' },
      { text: '検出エンジン', link: '/ja/sd/detection/' },
      { text: 'リアルタイム保護', link: '/ja/sd/realtime/' },
      { text: '脅威インテリジェンス', link: '/ja/sd/signatures/' },
      { text: '隔離', link: '/ja/sd/quarantine/' },
      { text: 'アラートとスケジュール', link: '/ja/sd/alerts/' },
      { text: 'ネットワーク保護', link: '/ja/sd/network/' },
    ],
  },
  {
    text: '設定',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/sd/configuration/' },
      { text: 'CLIリファレンス', link: '/ja/sd/cli/' },
      { text: 'トラブルシューティング', link: '/ja/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: 'WAF', link: '/ja/waf/' },
      { text: 'インストール', link: '/ja/waf/getting-started/installation' },
    ],
  },
  {
    text: 'ルールエンジン',
    collapsed: false,
    items: [
      { text: 'ルールエンジン', link: '/ja/waf/rules/' },
      { text: 'ゲートウェイ', link: '/ja/waf/gateway/' },
      { text: 'クラスター', link: '/ja/waf/cluster/' },
      { text: 'CrowdSec', link: '/ja/waf/crowdsec/' },
      { text: '管理UI', link: '/ja/waf/admin-ui/' },
    ],
  },
  {
    text: '設定',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/waf/configuration/' },
      { text: 'CLIリファレンス', link: '/ja/waf/cli/' },
      { text: 'トラブルシューティング', link: '/ja/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: 'Sylvode', link: '/ja/sylvode/' },
      { text: 'インストール', link: '/ja/sylvode/getting-started/installation' },
    ],
  },
  {
    text: 'ワークスペース',
    collapsed: false,
    items: [
      { text: 'ワークスペース', link: '/ja/sylvode/workspace/' },
      { text: '作業項目', link: '/ja/sylvode/issues/' },
      { text: 'ガバナンス', link: '/ja/sylvode/governance/' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: 'API', link: '/ja/sylvode/api/' },
      { text: 'MCPサーバー', link: '/ja/sylvode/mcp-server/' },
      { text: 'デプロイ', link: '/ja/sylvode/deployment/' },
      { text: 'CLIリファレンス', link: '/ja/sylvode/cli/' },
      { text: '設定', link: '/ja/sylvode/configuration/' },
      { text: 'トラブルシューティング', link: '/ja/sylvode/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: 'Memory', link: '/ja/memory/' },
      { text: 'インストール', link: '/ja/memory/getting-started/installation' },
    ],
  },
  {
    text: 'ベクトル埋め込み',
    collapsed: false,
    items: [
      { text: 'ベクトル埋め込み', link: '/ja/memory/embedding/' },
      { text: 'ストレージ', link: '/ja/memory/storage/' },
      { text: 'MCPプロトコル', link: '/ja/memory/mcp/' },
      { text: '設定', link: '/ja/memory/configuration/' },
      { text: 'トラブルシューティング', link: '/ja/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: 'Email', link: '/ja/email/' },
      { text: 'インストール', link: '/ja/email/getting-started/installation' },
    ],
  },
  {
    text: 'メールアカウント',
    collapsed: false,
    items: [
      { text: 'メールアカウント', link: '/ja/email/accounts/' },
      { text: 'ストレージ', link: '/ja/email/storage/' },
      { text: '設定', link: '/ja/email/configuration/' },
      { text: 'トラブルシューティング', link: '/ja/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: 'Dist', link: '/ja/dist/' },
      { text: 'インストール', link: '/ja/dist/getting-started/installation' },
    ],
  },
  {
    text: 'プロダクト管理',
    collapsed: false,
    items: [
      { text: 'プロダクト管理', link: '/ja/dist/products/' },
      { text: 'アプリ配布', link: '/ja/dist/distribution/' },
      { text: 'API', link: '/ja/dist/api/' },
      { text: 'デプロイと設定', link: '/ja/dist/deployment/' },
      { text: 'トラブルシューティング', link: '/ja/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Tensvode', link: '/ja/tensvode/' },
      { text: 'インストール', link: '/ja/tensvode/installation' },
      { text: 'CLI とサーバー', link: '/ja/tensvode/cli-and-server' },
    ],
  },
]

const nav: DefaultTheme.NavItem[] = [
  { text: 'Sylvode', link: '/ja/sylvode/' },
  { text: 'PRX', link: '/ja/prx/' },
  { text: 'WAF', link: '/ja/waf/' },
  { text: 'SD', link: '/ja/sd/' },
  { text: 'Tensvode', link: '/ja/tensvode/' },
  { text: 'Dist', link: '/ja/dist/' },
  {
    text: 'その他',
    items: [
      { text: 'Memory', link: '/ja/memory/' },
      { text: 'Email', link: '/ja/email/' },
      { text: 'Voice', link: 'https://github.com/sylvode/voice' },
      { text: 'Voice Realtime', link: 'https://github.com/sylvode/voice-realtime' },
      { text: 'Plugins', link: 'https://github.com/sylvode/plugins' },
      { text: 'Ramflux Docs', link: 'https://ramflux.org/docs' },
      { text: 'Fluxpeer', link: 'https://fluxpeer.org' },
      { text: 'sylvode.org', link: 'https://sylvode.org/' },
    ],
  },
]

export const jaConfig: LocaleSpecificConfig<DefaultTheme.Config> = {
  themeConfig: {
    nav,
    sidebar: {
      '/ja/prx/': prxSidebar,
      '/ja/sd/': sdSidebar,
      '/ja/waf/': wafSidebar,
      '/ja/sylvode/': sylvodeSidebar,
      '/ja/memory/': memorySidebar,
      '/ja/email/': emailSidebar,
      '/ja/tensvode/': tensvodeSidebar,
      '/ja/dist/': distSidebar,
    },
    editLink: {
      pattern: 'https://github.com/sylvode/docs/edit/main/site/:path',
      text: 'GitHubでこのページを編集',
    },
    lastUpdated: {
      text: '最終更新',
    },
    docFooter: {
      prev: '前のページ',
      next: '次のページ',
    },
    outline: {
      label: 'ページナビゲーション',
      level: [2, 3],
    },
  },
}
