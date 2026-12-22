import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'البدء السريع',
    collapsed: false,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/' },
      { text: 'التثبيت', link: '/ar/prx/getting-started/installation' },
      { text: 'بداية سريعة', link: '/ar/prx/getting-started/quickstart' },
      { text: 'معالج الاعداد', link: '/ar/prx/getting-started/onboarding' },
    ],
  },
  {
    text: 'القنوات',
    collapsed: false,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/channels/' },
      { text: 'Telegram', link: '/ar/prx/channels/telegram' },
      { text: 'Discord', link: '/ar/prx/channels/discord' },
      { text: 'Slack', link: '/ar/prx/channels/slack' },
      { text: 'WhatsApp', link: '/ar/prx/channels/whatsapp' },
      { text: 'WhatsApp Web', link: '/ar/prx/channels/whatsapp-web' },
      { text: 'Signal', link: '/ar/prx/channels/signal' },
      { text: 'iMessage', link: '/ar/prx/channels/imessage' },
      { text: 'Matrix', link: '/ar/prx/channels/matrix' },
      { text: 'البريد الالكتروني', link: '/ar/prx/channels/email' },
      { text: 'Lark / Feishu', link: '/ar/prx/channels/lark' },
      { text: 'DingTalk', link: '/ar/prx/channels/dingtalk' },
      { text: 'Mattermost', link: '/ar/prx/channels/mattermost' },
      { text: 'Nextcloud Talk', link: '/ar/prx/channels/nextcloud-talk' },
      { text: 'IRC', link: '/ar/prx/channels/irc' },
      { text: 'QQ', link: '/ar/prx/channels/qq' },
      { text: 'LINQ', link: '/ar/prx/channels/linq' },
      { text: 'CLI', link: '/ar/prx/channels/cli' },
    ],
  },
  {
    text: 'مزودو LLM',
    collapsed: false,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/providers/' },
      { text: 'Anthropic (Claude)', link: '/ar/prx/providers/anthropic' },
      { text: 'OpenAI', link: '/ar/prx/providers/openai' },
      { text: 'Google Gemini', link: '/ar/prx/providers/google-gemini' },
      { text: 'OpenAI Codex', link: '/ar/prx/providers/openai-codex' },
      { text: 'GitHub Copilot', link: '/ar/prx/providers/github-copilot' },
      { text: 'Ollama', link: '/ar/prx/providers/ollama' },
      { text: 'AWS Bedrock', link: '/ar/prx/providers/aws-bedrock' },
      { text: 'GLM (Zhipu)', link: '/ar/prx/providers/glm' },
      { text: 'OpenRouter', link: '/ar/prx/providers/openrouter' },
      { text: 'متوافق مخصص', link: '/ar/prx/providers/custom-compatible' },
    ],
  },
  {
    text: 'الادوات',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/tools/' },
      { text: 'تنفيذ Shell', link: '/ar/prx/tools/shell' },
      { text: 'عمليات الملفات', link: '/ar/prx/tools/file-operations' },
      { text: 'ادوات الذاكرة', link: '/ar/prx/tools/memory' },
      { text: 'المتصفح', link: '/ar/prx/tools/browser' },
      { text: 'البحث على الويب', link: '/ar/prx/tools/web-search' },
      { text: 'طلبات HTTP', link: '/ar/prx/tools/http-request' },
      { text: 'الجلسات والوكلاء', link: '/ar/prx/tools/sessions' },
      { text: 'ادوات Cron', link: '/ar/prx/tools/cron-tools' },
      { text: 'عمليات Git', link: '/ar/prx/tools/git' },
      { text: 'المراسلة', link: '/ar/prx/tools/messaging' },
      { text: 'العقد البعيدة', link: '/ar/prx/tools/nodes' },
      { text: 'الوسائط', link: '/ar/prx/tools/media' },
      { text: 'تكامل MCP', link: '/ar/prx/tools/mcp' },
      { text: 'SkillForge', link: '/ar/prx/tools/skillforge' },
      { text: 'Hooks', link: '/ar/prx/tools/hooks' },
    ],
  },
  {
    text: 'وقت تشغيل الوكيل',
    collapsed: true,
    items: [
      { text: 'البنية', link: '/ar/prx/agent/runtime' },
      { text: 'حلقة الوكيل', link: '/ar/prx/agent/loop' },
      { text: 'الوكلاء الفرعيون', link: '/ar/prx/agent/subagents' },
      { text: 'عامل الجلسة', link: '/ar/prx/agent/session-worker' },
      { text: 'خلفيات وقت التشغيل', link: '/ar/prx/agent/runtime-backends' },
      { text: 'متعدد الوسائط', link: '/ar/prx/agent/multimodal' },
    ],
  },
  {
    text: 'نظام الذاكرة',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/memory/' },
      { text: 'خلفية Markdown', link: '/ar/prx/memory/markdown' },
      { text: 'خلفية SQLite', link: '/ar/prx/memory/sqlite' },
      { text: 'خلفية PostgreSQL', link: '/ar/prx/memory/postgres' },
      { text: 'تضمين المتجهات', link: '/ar/prx/memory/embeddings' },
      { text: 'تنظيف الذاكرة', link: '/ar/prx/memory/hygiene' },
      { text: 'RAG', link: '/ar/prx/memory/rag' },
      { text: 'Lucid.so', link: '/ar/prx/memory/lucid' },
      { text: 'البحث المتجهي', link: '/ar/prx/memory/vector-search' },
    ],
  },
  {
    text: 'التطور الذاتي',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/self-evolution/' },
      { text: 'L1: تطور الذاكرة', link: '/ar/prx/self-evolution/l1-memory' },
      { text: 'L2: تطور الموجهات', link: '/ar/prx/self-evolution/l2-prompt' },
      { text: 'L3: تطور الاستراتيجية', link: '/ar/prx/self-evolution/l3-strategy' },
      { text: 'خط الانابيب', link: '/ar/prx/self-evolution/pipeline' },
      { text: 'الامان', link: '/ar/prx/self-evolution/safety' },
      { text: 'سجل القرارات', link: '/ar/prx/self-evolution/decision-log' },
      { text: 'التجارب', link: '/ar/prx/self-evolution/experiments' },
    ],
  },
  {
    text: 'الاعدادات',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/config/' },
      { text: 'المرجع الكامل', link: '/ar/prx/config/reference' },
      { text: 'اعادة التحميل المباشر', link: '/ar/prx/config/hot-reload' },
      { text: 'متغيرات البيئة', link: '/ar/prx/config/environment' },
    ],
  },
  {
    text: 'الاضافات (WASM)',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/plugins/' },
      { text: 'البنية', link: '/ar/prx/plugins/architecture' },
      { text: 'دليل المطور', link: '/ar/prx/plugins/developer-guide' },
      { text: 'دوال المضيف', link: '/ar/prx/plugins/host-functions' },
      { text: 'PDK', link: '/ar/prx/plugins/pdk' },
      { text: 'امثلة', link: '/ar/prx/plugins/examples' },
      { text: 'ناقل الاحداث', link: '/ar/prx/plugins/event-bus' },
    ],
  },
  {
    text: 'البوابة',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/gateway/' },
      { text: 'HTTP API', link: '/ar/prx/gateway/http-api' },
      { text: 'WebSocket', link: '/ar/prx/gateway/websocket' },
      { text: 'Webhooks', link: '/ar/prx/gateway/webhooks' },
      { text: 'البرمجيات الوسيطة', link: '/ar/prx/gateway/middleware' },
      { text: 'مرجع API', link: '/ar/prx/gateway/api-reference' },
    ],
  },
  {
    text: 'الامان',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/security/' },
      { text: 'محرك السياسات', link: '/ar/prx/security/policy-engine' },
      { text: 'الاقتران', link: '/ar/prx/security/pairing' },
      { text: 'صندوق الرمل', link: '/ar/prx/security/sandbox' },
      { text: 'مخزن الاسرار', link: '/ar/prx/security/secrets' },
      { text: 'نموذج التهديد', link: '/ar/prx/security/threat-model' },
      { text: 'سير عمل الموافقة', link: '/ar/prx/security/approval' },
      { text: 'سجل التدقيق', link: '/ar/prx/security/audit' },
    ],
  },
  {
    text: 'موجه LLM',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/router/' },
      { text: 'التوجيه الاستكشافي', link: '/ar/prx/router/heuristic' },
      { text: 'توجيه KNN', link: '/ar/prx/router/knn' },
      { text: 'Automix', link: '/ar/prx/router/automix' },
    ],
  },
  {
    text: 'محرك الشجرة السببية',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/causal-tree/' },
      { text: 'مرجع التكوين', link: '/ar/prx/causal-tree/configuration' },
    ],
  },
  {
    text: 'الجدولة (Xin)',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/cron/' },
      { text: 'نبض القلب', link: '/ar/prx/cron/heartbeat' },
      { text: 'مهام Cron', link: '/ar/prx/cron/tasks' },
    ],
  },
  {
    text: 'العقد البعيدة',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/nodes/' },
      { text: 'بروتوكول الاقتران', link: '/ar/prx/nodes/pairing' },
      { text: 'بروتوكول JSON-RPC', link: '/ar/prx/nodes/protocol' },
    ],
  },
  {
    text: 'المصادقة',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/auth/' },
      { text: 'تدفق OAuth2', link: '/ar/prx/auth/oauth2' },
      { text: 'ملفات المصادقة', link: '/ar/prx/auth/profiles' },
      { text: 'ادارة الهوية', link: '/ar/prx/auth/identity' },
    ],
  },
  {
    text: 'مرجع CLI',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/cli/' },
      { text: 'prx agent', link: '/ar/prx/cli/agent' },
      { text: 'prx chat', link: '/ar/prx/cli/chat' },
      { text: 'prx daemon', link: '/ar/prx/cli/daemon' },
      { text: 'prx gateway', link: '/ar/prx/cli/gateway' },
      { text: 'prx onboard', link: '/ar/prx/cli/onboard' },
      { text: 'prx channel', link: '/ar/prx/cli/channel' },
      { text: 'prx cron', link: '/ar/prx/cli/cron' },
      { text: 'prx evolution', link: '/ar/prx/cli/evolution' },
      { text: 'prx auth', link: '/ar/prx/cli/auth' },
      { text: 'prx config', link: '/ar/prx/cli/config' },
      { text: 'prx doctor', link: '/ar/prx/cli/doctor' },
      { text: 'prx service', link: '/ar/prx/cli/service' },
      { text: 'prx skills', link: '/ar/prx/cli/skills' },
    ],
  },
  {
    text: 'المراقبة',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/observability/' },
      { text: 'Prometheus', link: '/ar/prx/observability/prometheus' },
      { text: 'OpenTelemetry', link: '/ar/prx/observability/opentelemetry' },
      { text: 'تتبع التكاليف', link: '/ar/prx/observability/cost-tracking' },
    ],
  },
  {
    text: 'النفق',
    collapsed: true,
    items: [
      { text: 'نظرة عامة', link: '/ar/prx/tunnel/' },
      { text: 'Cloudflare Tunnel', link: '/ar/prx/tunnel/cloudflare' },
      { text: 'Tailscale Funnel', link: '/ar/prx/tunnel/tailscale' },
      { text: 'ngrok', link: '/ar/prx/tunnel/ngrok' },
    ],
  },
  {
    text: 'استكشاف الاخطاء',
    collapsed: true,
    items: [
      { text: 'الاخطاء الشائعة', link: '/ar/prx/troubleshooting/' },
      { text: 'ادوات التشخيص', link: '/ar/prx/troubleshooting/diagnostics' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'البدء السريع', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/sd/' },
    { text: 'التثبيت', link: '/ar/sd/getting-started/installation' },
    { text: 'بداية سريعة', link: '/ar/sd/getting-started/quickstart' },
  ] },
  { text: 'الفحص', collapsed: false, items: [
    { text: 'فحص الملفات والمجلدات', link: '/ar/sd/scanning/file-scan' },
    { text: 'فحص الذاكرة', link: '/ar/sd/scanning/memory-scan' },
    { text: 'كشف Rootkit', link: '/ar/sd/scanning/rootkit' },
    { text: 'فحص اجهزة USB', link: '/ar/sd/scanning/usb-scan' },
  ] },
  { text: 'محرك الكشف', collapsed: true, items: [
    { text: 'نظرة عامة', link: '/ar/sd/detection/' },
    { text: 'مطابقة الهاش', link: '/ar/sd/detection/hash-matching' },
    { text: 'قواعد YARA', link: '/ar/sd/detection/yara-rules' },
    { text: 'التحليل الاستكشافي', link: '/ar/sd/detection/heuristics' },
    { text: 'انواع الملفات المدعومة', link: '/ar/sd/detection/file-types' },
  ] },
  { text: 'الحماية الفورية', collapsed: true, items: [
    { text: 'مراقبة الملفات', link: '/ar/sd/realtime/monitor' },
    { text: 'الخدمة الخلفية', link: '/ar/sd/realtime/daemon' },
    { text: 'الحماية من برامج الفدية', link: '/ar/sd/realtime/ransomware' },
  ] },
  { text: 'استخبارات التهديدات', collapsed: true, items: [
    { text: 'نظرة عامة', link: '/ar/sd/signatures/' },
    { text: 'تحديث التوقيعات', link: '/ar/sd/signatures/update' },
    { text: 'مصادر الاستخبارات', link: '/ar/sd/signatures/sources' },
    { text: 'استيراد الهاشات', link: '/ar/sd/signatures/import' },
    { text: 'قواعد YARA مخصصة', link: '/ar/sd/signatures/custom-rules' },
  ] },
  { text: 'الحجر الصحي', collapsed: true, items: [
    { text: 'ادارة الحجر الصحي', link: '/ar/sd/quarantine/' },
  ] },
  { text: 'الاستجابة للتهديدات', collapsed: true, items: [
    { text: 'الاصلاح التلقائي', link: '/ar/sd/remediation/' },
  ] },
  { text: 'التنبيهات والجدولة', collapsed: true, items: [
    { text: 'تنبيهات Webhook', link: '/ar/sd/alerts/webhook' },
    { text: 'تنبيهات البريد', link: '/ar/sd/alerts/email' },
    { text: 'الفحوصات المجدولة', link: '/ar/sd/alerts/schedule' },
  ] },
  { text: 'حماية الشبكة', collapsed: true, items: [
    { text: 'حظر الاعلانات والبرمجيات الخبيثة', link: '/ar/sd/network/adblock' },
    { text: 'وكيل DNS', link: '/ar/sd/network/dns-proxy' },
  ] },
  { text: 'الاعدادات', collapsed: true, items: [
    { text: 'نظرة عامة', link: '/ar/sd/configuration/' },
    { text: 'المرجع الكامل', link: '/ar/sd/configuration/reference' },
  ] },
  { text: 'مرجع CLI', collapsed: true, items: [
    { text: 'قائمة الاوامر', link: '/ar/sd/cli/' },
  ] },
  { text: 'الاضافات (WASM)', collapsed: true, items: [
    { text: 'تطوير الاضافات', link: '/ar/sd/plugins/' },
  ] },
  { text: 'تطبيق سطح المكتب', collapsed: true, items: [
    { text: 'Tauri GUI', link: '/ar/sd/gui/' },
  ] },
  { text: 'استكشاف الاخطاء', collapsed: true, items: [
    { text: 'الاسئلة الشائعة', link: '/ar/sd/troubleshooting/' },
  ] },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'البدء السريع', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/waf/' },
    { text: 'التثبيت', link: '/ar/waf/getting-started/installation' },
    { text: 'بداية سريعة', link: '/ar/waf/getting-started/quickstart' },
  ] },
  { text: 'محرك القواعد', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/waf/rules/' },
    { text: 'صياغة YAML', link: '/ar/waf/rules/yaml-syntax' },
    { text: 'القواعد المدمجة', link: '/ar/waf/rules/builtin-rules' },
    { text: 'قواعد مخصصة', link: '/ar/waf/rules/custom-rules' },
  ] },
  { text: 'البوابة', collapsed: true, items: [
    { text: 'نظرة عامة', link: '/ar/waf/gateway/' },
    { text: 'الوكيل العكسي', link: '/ar/waf/gateway/reverse-proxy' },
    { text: 'SSL / TLS', link: '/ar/waf/gateway/ssl-tls' },
  ] },
  { text: 'المجموعة', collapsed: true, items: [
    { text: 'نظرة عامة', link: '/ar/waf/cluster/' },
    { text: 'النشر', link: '/ar/waf/cluster/deployment' },
  ] },
  { text: 'CrowdSec', collapsed: true, items: [
    { text: 'التكامل', link: '/ar/waf/crowdsec/' },
  ] },
  { text: 'واجهة الادارة', collapsed: true, items: [
    { text: 'لوحة التحكم', link: '/ar/waf/admin-ui/' },
  ] },
  { text: 'الاعدادات', collapsed: true, items: [
    { text: 'نظرة عامة', link: '/ar/waf/configuration/' },
    { text: 'المرجع الكامل', link: '/ar/waf/configuration/reference' },
  ] },
  { text: 'مرجع CLI', collapsed: true, items: [
    { text: 'قائمة الاوامر', link: '/ar/waf/cli/' },
  ] },
  { text: 'استكشاف الاخطاء', collapsed: true, items: [
    { text: 'الاسئلة الشائعة', link: '/ar/waf/troubleshooting/' },
  ] },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'البدء السريع', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/sylvode/' },
    { text: 'التثبيت', link: '/ar/sylvode/getting-started/installation' },
    { text: 'بداية سريعة', link: '/ar/sylvode/getting-started/quickstart' },
    { text: 'الترحيل من OpenPR', link: '/ar/sylvode/getting-started/migrating-from-openpr' },
  ] },
  { text: 'مساحة العمل', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/sylvode/workspace/' },
    { text: 'المشاريع', link: '/ar/sylvode/workspace/projects' },
    { text: 'الاعضاء', link: '/ar/sylvode/workspace/members' },
  ] },
  { text: 'عناصر العمل', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/sylvode/issues/' },
    { text: 'سير العمل', link: '/ar/sylvode/issues/workflow' },
    { text: 'السبرنت', link: '/ar/sylvode/issues/sprints' },
    { text: 'التسميات', link: '/ar/sylvode/issues/labels' },
  ] },
  { text: 'الحوكمة', collapsed: true, items: [
    { text: 'نظرة عامة', link: '/ar/sylvode/governance/' },
    { text: 'المقترحات', link: '/ar/sylvode/governance/proposals' },
    { text: 'التصويت', link: '/ar/sylvode/governance/voting' },
    { text: 'درجات الثقة', link: '/ar/sylvode/governance/trust-scores' },
  ] },
  { text: 'API', collapsed: true, items: [
    { text: 'نظرة عامة', link: '/ar/sylvode/api/' },
    { text: 'المصادقة', link: '/ar/sylvode/api/authentication' },
    { text: 'نقاط النهاية', link: '/ar/sylvode/api/endpoints' },
  ] },
  { text: 'خادم MCP', collapsed: true, items: [
    { text: 'التكامل', link: '/ar/sylvode/mcp-server/' },
  ] },
  { text: 'النشر', collapsed: true, items: [
    { text: 'Docker', link: '/ar/sylvode/deployment/docker' },
    { text: 'الانتاج', link: '/ar/sylvode/deployment/production' },
  ] },
  { text: 'مرجع CLI', collapsed: true, items: [
    { text: 'قائمة الاوامر', link: '/ar/sylvode/cli/' },
  ] },
  { text: 'الاعدادات', collapsed: true, items: [
    { text: 'المرجع', link: '/ar/sylvode/configuration/' },
  ] },
  { text: 'استكشاف الاخطاء', collapsed: true, items: [
    { text: 'الاسئلة الشائعة', link: '/ar/sylvode/troubleshooting/' },
  ] },
]

const sylvodeWebhookSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'البدء السريع', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/sylvode-webhook/' },
    { text: 'التثبيت', link: '/ar/sylvode-webhook/getting-started/installation' },
    { text: 'بداية سريعة', link: '/ar/sylvode-webhook/getting-started/quickstart' },
  ] },
  { text: 'الوكلاء', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/sylvode-webhook/agents/' },
    { text: 'المنفذون', link: '/ar/sylvode-webhook/agents/executors' },
  ] },
  { text: 'نفق WSS', collapsed: true, items: [
    { text: 'نظرة عامة', link: '/ar/sylvode-webhook/tunnel/' },
  ] },
  { text: 'الاعدادات', collapsed: true, items: [
    { text: 'المرجع', link: '/ar/sylvode-webhook/configuration/' },
  ] },
  { text: 'استكشاف الاخطاء', collapsed: true, items: [
    { text: 'الاسئلة الشائعة', link: '/ar/sylvode-webhook/troubleshooting/' },
  ] },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  { text: 'البدء السريع', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/memory/' },
    { text: 'التثبيت', link: '/ar/memory/getting-started/installation' },
    { text: 'بداية سريعة', link: '/ar/memory/getting-started/quickstart' },
  ] },
  { text: 'تضمين المتجهات', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/memory/embedding/' },
    { text: 'النماذج', link: '/ar/memory/embedding/models' },
    { text: 'المعالجة الدفعية', link: '/ar/memory/embedding/batch-processing' },
  ] },
  { text: 'اعادة الترتيب', collapsed: true, items: [
    { text: 'نظرة عامة', link: '/ar/memory/reranking/' },
    { text: 'النماذج', link: '/ar/memory/reranking/models' },
  ] },
  { text: 'التخزين', collapsed: true, items: [
    { text: 'نظرة عامة', link: '/ar/memory/storage/' },
    { text: 'SQLite', link: '/ar/memory/storage/sqlite' },
    { text: 'البحث المتجهي', link: '/ar/memory/storage/vector-search' },
  ] },
  { text: 'بروتوكول MCP', collapsed: true, items: [
    { text: 'التكامل', link: '/ar/memory/mcp/' },
  ] },
  { text: 'مرجع API', collapsed: true, items: [
    { text: 'Rust API', link: '/ar/memory/api/' },
  ] },
  { text: 'الاعدادات', collapsed: true, items: [
    { text: 'المرجع', link: '/ar/memory/configuration/' },
  ] },
  { text: 'استكشاف الاخطاء', collapsed: true, items: [
    { text: 'الاسئلة الشائعة', link: '/ar/memory/troubleshooting/' },
  ] },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'البدء السريع', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/email/' },
    { text: 'التثبيت', link: '/ar/email/getting-started/installation' },
    { text: 'بداية سريعة', link: '/ar/email/getting-started/quickstart' },
  ] },
  { text: 'حسابات البريد', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/email/accounts/' },
    { text: 'IMAP', link: '/ar/email/accounts/imap' },
    { text: 'SMTP', link: '/ar/email/accounts/smtp' },
    { text: 'OAuth', link: '/ar/email/accounts/oauth' },
  ] },
  { text: 'التخزين', collapsed: true, items: [
    { text: 'SQLite', link: '/ar/email/storage/' },
  ] },
  { text: 'الاضافات', collapsed: true, items: [
    { text: 'اضافات WASM', link: '/ar/email/plugins/' },
  ] },
  { text: 'الاعدادات', collapsed: true, items: [
    { text: 'المرجع', link: '/ar/email/configuration/' },
  ] },
  { text: 'استكشاف الاخطاء', collapsed: true, items: [
    { text: 'الاسئلة الشائعة', link: '/ar/email/troubleshooting/' },
  ] },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'البدء السريع', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/dist/' },
    { text: 'التثبيت', link: '/ar/dist/getting-started/installation' },
    { text: 'بداية سريعة', link: '/ar/dist/getting-started/quickstart' },
  ] },
  { text: 'ادارة المنتجات', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/dist/products/' },
    { text: 'المتغيرات', link: '/ar/dist/products/variants' },
    { text: 'الاصدارات', link: '/ar/dist/products/releases' },
  ] },
  { text: 'توزيع التطبيقات', collapsed: false, items: [
    { text: 'نظرة عامة', link: '/ar/dist/distribution/' },
    { text: 'iOS', link: '/ar/dist/distribution/ios' },
    { text: 'Android', link: '/ar/dist/distribution/android' },
    { text: 'سطح المكتب', link: '/ar/dist/distribution/desktop' },
  ] },
  { text: 'API', collapsed: true, items: [
    { text: 'نظرة عامة', link: '/ar/dist/api/' },
    { text: 'API الرفع', link: '/ar/dist/api/upload' },
    { text: 'API الادارة', link: '/ar/dist/api/admin' },
  ] },
  { text: 'النشر', collapsed: true, items: [
    { text: 'Docker', link: '/ar/dist/deployment/docker' },
    { text: 'الانتاج', link: '/ar/dist/deployment/production' },
  ] },
  { text: 'الاعدادات', collapsed: true, items: [
    { text: 'المرجع', link: '/ar/dist/configuration/' },
  ] },
  { text: 'استكشاف الاخطاء', collapsed: true, items: [
    { text: 'الاسئلة الشائعة', link: '/ar/dist/troubleshooting/' },
  ] },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Overview', link: '/ar/tensvode/' },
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
      { text: 'Sylvode Runner', link: '/ar/sylvode-webhook/' },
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
      '/ar/sylvode-webhook/': sylvodeWebhookSidebar,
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
