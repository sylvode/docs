import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/prx/' },
      { text: '安装', link: '/zh/prx/getting-started/installation' },
      { text: '快速开始', link: '/zh/prx/getting-started/quickstart' },
      { text: '引导向导', link: '/zh/prx/getting-started/onboarding' },
    ],
  },
  {
    text: '消息渠道',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/prx/channels/' },
      { text: 'Telegram', link: '/zh/prx/channels/telegram' },
      { text: 'Discord', link: '/zh/prx/channels/discord' },
      { text: 'Slack', link: '/zh/prx/channels/slack' },
      { text: 'WhatsApp', link: '/zh/prx/channels/whatsapp' },
      { text: 'WhatsApp Web', link: '/zh/prx/channels/whatsapp-web' },
      { text: 'Signal', link: '/zh/prx/channels/signal' },
      { text: 'iMessage', link: '/zh/prx/channels/imessage' },
      { text: 'Matrix', link: '/zh/prx/channels/matrix' },
      { text: '邮件', link: '/zh/prx/channels/email' },
      { text: '飞书 / Lark', link: '/zh/prx/channels/lark' },
      { text: '钉钉', link: '/zh/prx/channels/dingtalk' },
      { text: 'Mattermost', link: '/zh/prx/channels/mattermost' },
      { text: 'Nextcloud Talk', link: '/zh/prx/channels/nextcloud-talk' },
      { text: 'IRC', link: '/zh/prx/channels/irc' },
      { text: 'QQ', link: '/zh/prx/channels/qq' },
      { text: 'LINQ', link: '/zh/prx/channels/linq' },
      { text: '命令行', link: '/zh/prx/channels/cli' },
    ],
  },
  {
    text: 'LLM 提供商',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/prx/providers/' },
      { text: 'Anthropic (Claude)', link: '/zh/prx/providers/anthropic' },
      { text: 'OpenAI', link: '/zh/prx/providers/openai' },
      { text: 'Google Gemini', link: '/zh/prx/providers/google-gemini' },
      { text: 'OpenAI Codex', link: '/zh/prx/providers/openai-codex' },
      { text: 'GitHub Copilot', link: '/zh/prx/providers/github-copilot' },
      { text: 'Ollama', link: '/zh/prx/providers/ollama' },
      { text: 'AWS Bedrock', link: '/zh/prx/providers/aws-bedrock' },
      { text: 'GLM (智谱)', link: '/zh/prx/providers/glm' },
      { text: 'OpenRouter', link: '/zh/prx/providers/openrouter' },
      { text: '自定义兼容', link: '/zh/prx/providers/custom-compatible' },
    ],
  },
  {
    text: '工具',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/tools/' },
      { text: 'Shell 执行', link: '/zh/prx/tools/shell' },
      { text: '文件操作', link: '/zh/prx/tools/file-operations' },
      { text: '记忆工具', link: '/zh/prx/tools/memory' },
      { text: '浏览器', link: '/zh/prx/tools/browser' },
      { text: '网页搜索', link: '/zh/prx/tools/web-search' },
      { text: 'HTTP 请求', link: '/zh/prx/tools/http-request' },
      { text: '会话与代理', link: '/zh/prx/tools/sessions' },
      { text: '定时工具', link: '/zh/prx/tools/cron-tools' },
      { text: 'Git 操作', link: '/zh/prx/tools/git' },
      { text: '消息发送', link: '/zh/prx/tools/messaging' },
      { text: '远程节点', link: '/zh/prx/tools/nodes' },
      { text: '媒体', link: '/zh/prx/tools/media' },
      { text: 'MCP 集成', link: '/zh/prx/tools/mcp' },
      { text: 'SkillForge', link: '/zh/prx/tools/skillforge' },
      { text: 'Hooks', link: '/zh/prx/tools/hooks' },
    ],
  },
  {
    text: 'Agent 运行时',
    collapsed: true,
    items: [
      { text: '架构', link: '/zh/prx/agent/runtime' },
      { text: 'Agent 循环', link: '/zh/prx/agent/loop' },
      { text: '子代理', link: '/zh/prx/agent/subagents' },
      { text: '会话工作进程', link: '/zh/prx/agent/session-worker' },
      { text: '运行时后端', link: '/zh/prx/agent/runtime-backends' },
      { text: '多模态', link: '/zh/prx/agent/multimodal' },
    ],
  },
  {
    text: '记忆系统',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/memory/' },
      { text: 'Markdown 后端', link: '/zh/prx/memory/markdown' },
      { text: 'SQLite 后端', link: '/zh/prx/memory/sqlite' },
      { text: 'PostgreSQL 后端', link: '/zh/prx/memory/postgres' },
      { text: '向量嵌入', link: '/zh/prx/memory/embeddings' },
      { text: '记忆清理', link: '/zh/prx/memory/hygiene' },
      { text: 'RAG', link: '/zh/prx/memory/rag' },
      { text: 'Lucid.so', link: '/zh/prx/memory/lucid' },
      { text: '向量搜索', link: '/zh/prx/memory/vector-search' },
    ],
  },
  {
    text: '自进化',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/self-evolution/' },
      { text: 'L1: 记忆进化', link: '/zh/prx/self-evolution/l1-memory' },
      { text: 'L2: 提示词进化', link: '/zh/prx/self-evolution/l2-prompt' },
      { text: 'L3: 策略进化', link: '/zh/prx/self-evolution/l3-strategy' },
      { text: '流水线', link: '/zh/prx/self-evolution/pipeline' },
      { text: '安全机制', link: '/zh/prx/self-evolution/safety' },
      { text: '决策日志', link: '/zh/prx/self-evolution/decision-log' },
      { text: '实验系统', link: '/zh/prx/self-evolution/experiments' },
    ],
  },
  {
    text: '配置',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/config/' },
      { text: '完整参考', link: '/zh/prx/config/reference' },
      { text: '热重载', link: '/zh/prx/config/hot-reload' },
      { text: '环境变量', link: '/zh/prx/config/environment' },
    ],
  },
  {
    text: '插件 (WASM)',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/plugins/' },
      { text: '架构', link: '/zh/prx/plugins/architecture' },
      { text: '开发指南', link: '/zh/prx/plugins/developer-guide' },
      { text: '宿主函数', link: '/zh/prx/plugins/host-functions' },
      { text: 'PDK', link: '/zh/prx/plugins/pdk' },
      { text: '示例', link: '/zh/prx/plugins/examples' },
      { text: '事件总线', link: '/zh/prx/plugins/event-bus' },
    ],
  },
  {
    text: '网关',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/gateway/' },
      { text: 'HTTP API', link: '/zh/prx/gateway/http-api' },
      { text: 'WebSocket', link: '/zh/prx/gateway/websocket' },
      { text: 'Webhooks', link: '/zh/prx/gateway/webhooks' },
      { text: '中间件', link: '/zh/prx/gateway/middleware' },
      { text: 'API 参考', link: '/zh/prx/gateway/api-reference' },
    ],
  },
  {
    text: '安全',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/security/' },
      { text: '策略引擎', link: '/zh/prx/security/policy-engine' },
      { text: '配对认证', link: '/zh/prx/security/pairing' },
      { text: '沙箱', link: '/zh/prx/security/sandbox' },
      { text: '密钥存储', link: '/zh/prx/security/secrets' },
      { text: '威胁模型', link: '/zh/prx/security/threat-model' },
      { text: '审批工作流', link: '/zh/prx/security/approval' },
      { text: '审计日志', link: '/zh/prx/security/audit' },
    ],
  },
  {
    text: 'LLM 路由',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/router/' },
      { text: '启发式路由', link: '/zh/prx/router/heuristic' },
      { text: 'KNN 路由', link: '/zh/prx/router/knn' },
      { text: 'Automix', link: '/zh/prx/router/automix' },
    ],
  },
  {
    text: '因果树引擎',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/causal-tree/' },
      { text: '配置参考', link: '/zh/prx/causal-tree/configuration' },
    ],
  },
  {
    text: '定时调度 (Xin)',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/cron/' },
      { text: '心跳检测', link: '/zh/prx/cron/heartbeat' },
      { text: '定时任务', link: '/zh/prx/cron/tasks' },
    ],
  },
  {
    text: '远程节点',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/nodes/' },
      { text: '配对协议', link: '/zh/prx/nodes/pairing' },
      { text: 'JSON-RPC 协议', link: '/zh/prx/nodes/protocol' },
    ],
  },
  {
    text: '认证',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/auth/' },
      { text: 'OAuth2 流程', link: '/zh/prx/auth/oauth2' },
      { text: '认证配置', link: '/zh/prx/auth/profiles' },
      { text: '身份管理', link: '/zh/prx/auth/identity' },
    ],
  },
  {
    text: 'CLI 命令参考',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/cli/' },
      { text: 'prx agent', link: '/zh/prx/cli/agent' },
      { text: 'prx chat', link: '/zh/prx/cli/chat' },
      { text: 'prx daemon', link: '/zh/prx/cli/daemon' },
      { text: 'prx gateway', link: '/zh/prx/cli/gateway' },
      { text: 'prx onboard', link: '/zh/prx/cli/onboard' },
      { text: 'prx channel', link: '/zh/prx/cli/channel' },
      { text: 'prx cron', link: '/zh/prx/cli/cron' },
      { text: 'prx evolution', link: '/zh/prx/cli/evolution' },
      { text: 'prx auth', link: '/zh/prx/cli/auth' },
      { text: 'prx config', link: '/zh/prx/cli/config' },
      { text: 'prx doctor', link: '/zh/prx/cli/doctor' },
      { text: 'prx service', link: '/zh/prx/cli/service' },
      { text: 'prx skills', link: '/zh/prx/cli/skills' },
    ],
  },
  {
    text: '可观测性',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/observability/' },
      { text: 'Prometheus', link: '/zh/prx/observability/prometheus' },
      { text: 'OpenTelemetry', link: '/zh/prx/observability/opentelemetry' },
      { text: '费用追踪', link: '/zh/prx/observability/cost-tracking' },
    ],
  },
  {
    text: '隧道',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/prx/tunnel/' },
      { text: 'Cloudflare Tunnel', link: '/zh/prx/tunnel/cloudflare' },
      { text: 'Tailscale Funnel', link: '/zh/prx/tunnel/tailscale' },
      { text: 'ngrok', link: '/zh/prx/tunnel/ngrok' },
    ],
  },
  {
    text: '故障排除',
    collapsed: true,
    items: [
      { text: '常见错误', link: '/zh/prx/troubleshooting/' },
      { text: '诊断工具', link: '/zh/prx/troubleshooting/diagnostics' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/sd/' },
      { text: '安装', link: '/zh/sd/getting-started/installation' },
      { text: '快速开始', link: '/zh/sd/getting-started/quickstart' },
    ],
  },
  {
    text: '扫描',
    collapsed: false,
    items: [
      { text: '文件与目录扫描', link: '/zh/sd/scanning/file-scan' },
      { text: '进程内存扫描', link: '/zh/sd/scanning/memory-scan' },
      { text: 'Rootkit 检测', link: '/zh/sd/scanning/rootkit' },
      { text: 'USB 设备扫描', link: '/zh/sd/scanning/usb-scan' },
    ],
  },
  {
    text: '检测引擎',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/sd/detection/' },
      { text: '哈希匹配', link: '/zh/sd/detection/hash-matching' },
      { text: 'YARA 规则', link: '/zh/sd/detection/yara-rules' },
      { text: '启发式分析', link: '/zh/sd/detection/heuristics' },
      { text: '支持的文件类型', link: '/zh/sd/detection/file-types' },
    ],
  },
  {
    text: '实时防护',
    collapsed: true,
    items: [
      { text: '文件监控', link: '/zh/sd/realtime/monitor' },
      { text: '守护进程', link: '/zh/sd/realtime/daemon' },
      { text: '勒索软件防护', link: '/zh/sd/realtime/ransomware' },
    ],
  },
  {
    text: '威胁情报',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/sd/signatures/' },
      { text: '更新签名库', link: '/zh/sd/signatures/update' },
      { text: '情报源', link: '/zh/sd/signatures/sources' },
      { text: '导入哈希', link: '/zh/sd/signatures/import' },
      { text: '自定义 YARA 规则', link: '/zh/sd/signatures/custom-rules' },
    ],
  },
  {
    text: '隔离区',
    collapsed: true,
    items: [
      { text: '隔离管理', link: '/zh/sd/quarantine/' },
    ],
  },
  {
    text: '威胁响应',
    collapsed: true,
    items: [
      { text: '自动修复', link: '/zh/sd/remediation/' },
    ],
  },
  {
    text: '告警与调度',
    collapsed: true,
    items: [
      { text: 'Webhook 告警', link: '/zh/sd/alerts/webhook' },
      { text: '邮件告警', link: '/zh/sd/alerts/email' },
      { text: '定时扫描', link: '/zh/sd/alerts/schedule' },
    ],
  },
  {
    text: '网络防护',
    collapsed: true,
    items: [
      { text: '广告与恶意域名拦截', link: '/zh/sd/network/adblock' },
      { text: 'DNS 代理', link: '/zh/sd/network/dns-proxy' },
    ],
  },
  {
    text: '配置',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/sd/configuration/' },
      { text: '完整参考', link: '/zh/sd/configuration/reference' },
    ],
  },
  {
    text: 'CLI 命令参考',
    collapsed: true,
    items: [
      { text: '命令总览', link: '/zh/sd/cli/' },
    ],
  },
  {
    text: '插件 (WASM)',
    collapsed: true,
    items: [
      { text: '插件开发', link: '/zh/sd/plugins/' },
    ],
  },
  {
    text: '桌面应用',
    collapsed: true,
    items: [
      { text: 'Tauri GUI', link: '/zh/sd/gui/' },
    ],
  },
  {
    text: '故障排除',
    collapsed: true,
    items: [
      { text: '常见问题', link: '/zh/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/waf/' },
      { text: '安装', link: '/zh/waf/getting-started/installation' },
      { text: '快速开始', link: '/zh/waf/getting-started/quickstart' },
    ],
  },
  {
    text: '规则引擎',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/waf/rules/' },
      { text: 'YAML 语法', link: '/zh/waf/rules/yaml-syntax' },
      { text: '内置规则', link: '/zh/waf/rules/builtin-rules' },
      { text: '自定义规则', link: '/zh/waf/rules/custom-rules' },
    ],
  },
  {
    text: '网关',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/waf/gateway/' },
      { text: '反向代理', link: '/zh/waf/gateway/reverse-proxy' },
      { text: 'SSL / TLS', link: '/zh/waf/gateway/ssl-tls' },
    ],
  },
  {
    text: '集群',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/waf/cluster/' },
      { text: '部署', link: '/zh/waf/cluster/deployment' },
    ],
  },
  {
    text: 'CrowdSec',
    collapsed: true,
    items: [
      { text: '集成', link: '/zh/waf/crowdsec/' },
    ],
  },
  {
    text: '管理界面',
    collapsed: true,
    items: [
      { text: '仪表盘', link: '/zh/waf/admin-ui/' },
    ],
  },
  {
    text: '配置',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/waf/configuration/' },
      { text: '完整参考', link: '/zh/waf/configuration/reference' },
    ],
  },
  {
    text: 'CLI 命令参考',
    collapsed: true,
    items: [
      { text: '命令总览', link: '/zh/waf/cli/' },
    ],
  },
  {
    text: '故障排除',
    collapsed: true,
    items: [
      { text: '常见问题', link: '/zh/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/sylvode/' },
      { text: '安装', link: '/zh/sylvode/getting-started/installation' },
      { text: '快速开始', link: '/zh/sylvode/getting-started/quickstart' },
      { text: '从 OpenPR 迁移', link: '/zh/sylvode/getting-started/migrating-from-openpr' },
    ],
  },
  {
    text: '工作区',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/sylvode/workspace/' },
      { text: '项目', link: '/zh/sylvode/workspace/projects' },
      { text: '成员', link: '/zh/sylvode/workspace/members' },
    ],
  },
  {
    text: '工作项',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/sylvode/issues/' },
      { text: '工作流', link: '/zh/sylvode/issues/workflow' },
      { text: '冲刺', link: '/zh/sylvode/issues/sprints' },
      { text: '标签', link: '/zh/sylvode/issues/labels' },
    ],
  },
  {
    text: '治理',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/sylvode/governance/' },
      { text: '提案', link: '/zh/sylvode/governance/proposals' },
      { text: '投票', link: '/zh/sylvode/governance/voting' },
      { text: '信任分', link: '/zh/sylvode/governance/trust-scores' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/sylvode/api/' },
      { text: '认证', link: '/zh/sylvode/api/authentication' },
      { text: '端点', link: '/zh/sylvode/api/endpoints' },
    ],
  },
  {
    text: 'MCP 服务',
    collapsed: true,
    items: [
      { text: '集成', link: '/zh/sylvode/mcp-server/' },
    ],
  },
  {
    text: '部署',
    collapsed: true,
    items: [
      { text: 'Docker', link: '/zh/sylvode/deployment/docker' },
      { text: '生产环境', link: '/zh/sylvode/deployment/production' },
    ],
  },
  {
    text: 'CLI 命令参考',
    collapsed: true,
    items: [
      { text: '命令总览', link: '/zh/sylvode/cli/' },
    ],
  },
  {
    text: '配置',
    collapsed: true,
    items: [
      { text: '参考', link: '/zh/sylvode/configuration/' },
    ],
  },
  {
    text: '故障排除',
    collapsed: true,
    items: [
      { text: '常见问题', link: '/zh/sylvode/troubleshooting/' },
    ],
  },
]

const sylvodeWebhookSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/sylvode-webhook/' },
      { text: '安装', link: '/zh/sylvode-webhook/getting-started/installation' },
      { text: '快速开始', link: '/zh/sylvode-webhook/getting-started/quickstart' },
    ],
  },
  {
    text: '代理',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/sylvode-webhook/agents/' },
      { text: '执行器', link: '/zh/sylvode-webhook/agents/executors' },
    ],
  },
  {
    text: 'WSS 隧道',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/sylvode-webhook/tunnel/' },
    ],
  },
  {
    text: '配置',
    collapsed: true,
    items: [
      { text: '参考', link: '/zh/sylvode-webhook/configuration/' },
    ],
  },
  {
    text: '故障排除',
    collapsed: true,
    items: [
      { text: '常见问题', link: '/zh/sylvode-webhook/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/memory/' },
      { text: '安装', link: '/zh/memory/getting-started/installation' },
      { text: '快速开始', link: '/zh/memory/getting-started/quickstart' },
    ],
  },
  {
    text: '向量嵌入',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/memory/embedding/' },
      { text: '模型', link: '/zh/memory/embedding/models' },
      { text: '批处理', link: '/zh/memory/embedding/batch-processing' },
    ],
  },
  {
    text: '重排序',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/memory/reranking/' },
      { text: '模型', link: '/zh/memory/reranking/models' },
    ],
  },
  {
    text: '存储',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/memory/storage/' },
      { text: 'SQLite', link: '/zh/memory/storage/sqlite' },
      { text: '向量搜索', link: '/zh/memory/storage/vector-search' },
    ],
  },
  {
    text: 'MCP 协议',
    collapsed: true,
    items: [
      { text: '集成', link: '/zh/memory/mcp/' },
    ],
  },
  {
    text: 'API 参考',
    collapsed: true,
    items: [
      { text: 'Rust API', link: '/zh/memory/api/' },
    ],
  },
  {
    text: '配置',
    collapsed: true,
    items: [
      { text: '参考', link: '/zh/memory/configuration/' },
    ],
  },
  {
    text: '故障排除',
    collapsed: true,
    items: [
      { text: '常见问题', link: '/zh/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/email/' },
      { text: '安装', link: '/zh/email/getting-started/installation' },
      { text: '快速开始', link: '/zh/email/getting-started/quickstart' },
    ],
  },
  {
    text: '邮箱账户',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/email/accounts/' },
      { text: 'IMAP', link: '/zh/email/accounts/imap' },
      { text: 'SMTP', link: '/zh/email/accounts/smtp' },
      { text: 'OAuth', link: '/zh/email/accounts/oauth' },
    ],
  },
  {
    text: '存储',
    collapsed: true,
    items: [
      { text: 'SQLite', link: '/zh/email/storage/' },
    ],
  },
  {
    text: '插件',
    collapsed: true,
    items: [
      { text: 'WASM 插件', link: '/zh/email/plugins/' },
    ],
  },
  {
    text: '配置',
    collapsed: true,
    items: [
      { text: '参考', link: '/zh/email/configuration/' },
    ],
  },
  {
    text: '故障排除',
    collapsed: true,
    items: [
      { text: '常见问题', link: '/zh/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: '快速入门',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/dist/' },
      { text: '安装', link: '/zh/dist/getting-started/installation' },
      { text: '快速开始', link: '/zh/dist/getting-started/quickstart' },
    ],
  },
  {
    text: '产品管理',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/dist/products/' },
      { text: '变体', link: '/zh/dist/products/variants' },
      { text: '版本发布', link: '/zh/dist/products/releases' },
    ],
  },
  {
    text: '应用分发',
    collapsed: false,
    items: [
      { text: '概述', link: '/zh/dist/distribution/' },
      { text: 'iOS', link: '/zh/dist/distribution/ios' },
      { text: 'Android', link: '/zh/dist/distribution/android' },
      { text: '桌面端', link: '/zh/dist/distribution/desktop' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: '概述', link: '/zh/dist/api/' },
      { text: '上传 API', link: '/zh/dist/api/upload' },
      { text: '管理 API', link: '/zh/dist/api/admin' },
    ],
  },
  {
    text: '部署',
    collapsed: true,
    items: [
      { text: 'Docker', link: '/zh/dist/deployment/docker' },
      { text: '生产环境', link: '/zh/dist/deployment/production' },
    ],
  },
  {
    text: '配置',
    collapsed: true,
    items: [
      { text: '参考', link: '/zh/dist/configuration/' },
    ],
  },
  {
    text: '故障排除',
    collapsed: true,
    items: [
      { text: '常见问题', link: '/zh/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Overview', link: '/zh/tensvode/' },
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
      { text: 'Sylvode Runner', link: '/zh/sylvode-webhook/' },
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
      '/zh/sylvode-webhook/': sylvodeWebhookSidebar,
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
