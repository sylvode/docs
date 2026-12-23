import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '시작하기',
    collapsed: false,
    items: [
      { text: 'PRX', link: '/ko/prx/' },
      { text: '설치', link: '/ko/prx/getting-started/installation' },
      { text: '빠른 시작', link: '/ko/prx/getting-started/quickstart' },
    ],
  },
  {
    text: '채널',
    collapsed: false,
    items: [
      { text: '개요', link: '/ko/prx/channels/' },
      { text: '메시징 앱', link: '/ko/prx/channels/messaging' },
      { text: '엔터프라이즈 및 오픈 프로토콜', link: '/ko/prx/channels/enterprise' },
    ],
  },
  {
    text: 'LLM 제공자',
    collapsed: false,
    items: [
      { text: '개요', link: '/ko/prx/providers/' },
      { text: '로컬 및 코딩 제공자', link: '/ko/prx/providers/local-and-coding' },
    ],
  },
  {
    text: '도구',
    collapsed: true,
    items: [
      { text: '개요', link: '/ko/prx/tools/' },
      { text: '웹, 미디어 및 외부 연동', link: '/ko/prx/tools/integrations' },
    ],
  },
  {
    text: '에이전트 런타임',
    collapsed: true,
    items: [
      { text: '아키텍처', link: '/ko/prx/agent/runtime' },
      { text: 'LLM 라우터', link: '/ko/prx/router/' },
      { text: '인과 트리 엔진', link: '/ko/prx/causal-tree/' },
      { text: '스케줄링 (Xin)', link: '/ko/prx/cron/' },
      { text: '원격 노드', link: '/ko/prx/nodes/' },
    ],
  },
  {
    text: '메모리 시스템',
    collapsed: true,
    items: [
      { text: '개요', link: '/ko/prx/memory/' },
      { text: '임베딩, 벡터 검색 및 RAG', link: '/ko/prx/memory/retrieval' },
    ],
  },
  {
    text: '자가 진화',
    collapsed: true,
    items: [
      { text: '개요', link: '/ko/prx/self-evolution/' },
      { text: '파이프라인', link: '/ko/prx/self-evolution/pipeline' },
    ],
  },
  {
    text: '플러그인 (WASM)',
    collapsed: true,
    items: [
      { text: '개요', link: '/ko/prx/plugins/' },
      { text: '개발 가이드', link: '/ko/prx/plugins/developer-guide' },
    ],
  },
  {
    text: '게이트웨이',
    collapsed: true,
    items: [
      { text: '개요', link: '/ko/prx/gateway/' },
      { text: 'API 레퍼런스', link: '/ko/prx/gateway/api-reference' },
      { text: '터널', link: '/ko/prx/tunnel/' },
    ],
  },
  {
    text: '보안',
    collapsed: true,
    items: [
      { text: '개요', link: '/ko/prx/security/' },
      { text: '정책 엔진', link: '/ko/prx/security/policy-engine' },
      { text: '인증', link: '/ko/prx/auth/' },
    ],
  },
  {
    text: '구성',
    collapsed: true,
    items: [
      { text: '개요', link: '/ko/prx/config/' },
      { text: '전체 레퍼런스', link: '/ko/prx/config/reference' },
      { text: 'CLI 레퍼런스', link: '/ko/prx/cli/' },
      { text: '관측성', link: '/ko/prx/observability/' },
      { text: '문제 해결', link: '/ko/prx/troubleshooting/' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '시작하기',
    collapsed: false,
    items: [
      { text: 'SD', link: '/ko/sd/' },
      { text: '설치', link: '/ko/sd/getting-started/installation' },
    ],
  },
  {
    text: '스캔',
    collapsed: false,
    items: [
      { text: '스캔', link: '/ko/sd/scanning/' },
      { text: '탐지 엔진', link: '/ko/sd/detection/' },
      { text: '실시간 보호', link: '/ko/sd/realtime/' },
      { text: '위협 인텔리전스', link: '/ko/sd/signatures/' },
      { text: '격리', link: '/ko/sd/quarantine/' },
      { text: '알림 및 예약', link: '/ko/sd/alerts/' },
      { text: '네트워크 보호', link: '/ko/sd/network/' },
    ],
  },
  {
    text: '구성',
    collapsed: true,
    items: [
      { text: '개요', link: '/ko/sd/configuration/' },
      { text: 'CLI 레퍼런스', link: '/ko/sd/cli/' },
      { text: '문제 해결', link: '/ko/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '시작하기',
    collapsed: false,
    items: [
      { text: 'WAF', link: '/ko/waf/' },
      { text: '설치', link: '/ko/waf/getting-started/installation' },
    ],
  },
  {
    text: '규칙 엔진',
    collapsed: false,
    items: [
      { text: '규칙 엔진', link: '/ko/waf/rules/' },
      { text: '게이트웨이', link: '/ko/waf/gateway/' },
      { text: '클러스터', link: '/ko/waf/cluster/' },
      { text: 'CrowdSec', link: '/ko/waf/crowdsec/' },
      { text: '관리 UI', link: '/ko/waf/admin-ui/' },
    ],
  },
  {
    text: '구성',
    collapsed: true,
    items: [
      { text: '개요', link: '/ko/waf/configuration/' },
      { text: 'CLI 레퍼런스', link: '/ko/waf/cli/' },
      { text: '문제 해결', link: '/ko/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '시작하기',
    collapsed: false,
    items: [
      { text: 'Sylvode', link: '/ko/sylvode/' },
      { text: '설치', link: '/ko/sylvode/getting-started/installation' },
    ],
  },
  {
    text: '워크스페이스',
    collapsed: false,
    items: [
      { text: '워크스페이스', link: '/ko/sylvode/workspace/' },
      { text: '작업 항목', link: '/ko/sylvode/issues/' },
      { text: '거버넌스', link: '/ko/sylvode/governance/' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: 'API', link: '/ko/sylvode/api/' },
      { text: 'MCP 서버', link: '/ko/sylvode/mcp-server/' },
      { text: '배포', link: '/ko/sylvode/deployment/' },
      { text: 'CLI 레퍼런스', link: '/ko/sylvode/cli/' },
      { text: '구성', link: '/ko/sylvode/configuration/' },
      { text: '문제 해결', link: '/ko/sylvode/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '시작하기',
    collapsed: false,
    items: [
      { text: 'Memory', link: '/ko/memory/' },
      { text: '설치', link: '/ko/memory/getting-started/installation' },
    ],
  },
  {
    text: '벡터 임베딩',
    collapsed: false,
    items: [
      { text: '벡터 임베딩', link: '/ko/memory/embedding/' },
      { text: '스토리지', link: '/ko/memory/storage/' },
      { text: 'MCP 프로토콜', link: '/ko/memory/mcp/' },
      { text: '구성', link: '/ko/memory/configuration/' },
      { text: '문제 해결', link: '/ko/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '시작하기',
    collapsed: false,
    items: [
      { text: 'Email', link: '/ko/email/' },
      { text: '설치', link: '/ko/email/getting-started/installation' },
    ],
  },
  {
    text: '이메일 계정',
    collapsed: false,
    items: [
      { text: '이메일 계정', link: '/ko/email/accounts/' },
      { text: '스토리지', link: '/ko/email/storage/' },
      { text: '구성', link: '/ko/email/configuration/' },
      { text: '문제 해결', link: '/ko/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '시작하기',
    collapsed: false,
    items: [
      { text: 'Dist', link: '/ko/dist/' },
      { text: '설치', link: '/ko/dist/getting-started/installation' },
    ],
  },
  {
    text: '제품 관리',
    collapsed: false,
    items: [
      { text: '제품 관리', link: '/ko/dist/products/' },
      { text: '앱 배포', link: '/ko/dist/distribution/' },
      { text: 'API', link: '/ko/dist/api/' },
      { text: '배포 및 구성', link: '/ko/dist/deployment/' },
      { text: '문제 해결', link: '/ko/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Tensvode', link: '/ko/tensvode/' },
      { text: '설치', link: '/ko/tensvode/installation' },
      { text: 'CLI 및 서버', link: '/ko/tensvode/cli-and-server' },
    ],
  },
]

const nav: DefaultTheme.NavItem[] = [
  { text: 'Sylvode', link: '/ko/sylvode/' },
  { text: 'PRX', link: '/ko/prx/' },
  { text: 'WAF', link: '/ko/waf/' },
  { text: 'SD', link: '/ko/sd/' },
  { text: 'Tensvode', link: '/ko/tensvode/' },
  { text: 'Dist', link: '/ko/dist/' },
  {
    text: '더 보기',
    items: [
      { text: 'Memory', link: '/ko/memory/' },
      { text: 'Email', link: '/ko/email/' },
      { text: 'Voice', link: 'https://github.com/sylvode/voice' },
      { text: 'Voice Realtime', link: 'https://github.com/sylvode/voice-realtime' },
      { text: 'Plugins', link: 'https://github.com/sylvode/plugins' },
      { text: 'Ramflux Docs', link: 'https://ramflux.org/docs' },
      { text: 'Fluxpeer', link: 'https://fluxpeer.org' },
      { text: 'sylvode.org', link: 'https://sylvode.org/' },
    ],
  },
]

export const koConfig: LocaleSpecificConfig<DefaultTheme.Config> = {
  themeConfig: {
    nav,
    sidebar: {
      '/ko/prx/': prxSidebar,
      '/ko/sd/': sdSidebar,
      '/ko/waf/': wafSidebar,
      '/ko/sylvode/': sylvodeSidebar,
      '/ko/memory/': memorySidebar,
      '/ko/email/': emailSidebar,
      '/ko/tensvode/': tensvodeSidebar,
      '/ko/dist/': distSidebar,
    },
    editLink: {
      pattern: 'https://github.com/sylvode/docs/edit/main/site/:path',
      text: 'GitHub에서 이 페이지 편집',
    },
    lastUpdated: {
      text: '마지막 업데이트',
    },
    docFooter: {
      prev: '이전 페이지',
      next: '다음 페이지',
    },
    outline: {
      label: '페이지 탐색',
      level: [2, 3],
    },
  },
}
