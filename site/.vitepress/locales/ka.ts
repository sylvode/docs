import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'დაწყება',
    collapsed: false,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/' },
      { text: 'ინსტალაცია', link: '/ka/prx/getting-started/installation' },
      { text: 'სწრაფი დაწყება', link: '/ka/prx/getting-started/quickstart' },
      { text: 'კონფიგურაციის ოსტატი', link: '/ka/prx/getting-started/onboarding' },
    ],
  },
  {
    text: 'არხები',
    collapsed: false,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/channels/' },
      { text: 'Telegram', link: '/ka/prx/channels/telegram' },
      { text: 'Discord', link: '/ka/prx/channels/discord' },
      { text: 'Slack', link: '/ka/prx/channels/slack' },
      { text: 'WhatsApp', link: '/ka/prx/channels/whatsapp' },
      { text: 'WhatsApp Web', link: '/ka/prx/channels/whatsapp-web' },
      { text: 'Signal', link: '/ka/prx/channels/signal' },
      { text: 'iMessage', link: '/ka/prx/channels/imessage' },
      { text: 'Matrix', link: '/ka/prx/channels/matrix' },
      { text: 'ელ-ფოსტა', link: '/ka/prx/channels/email' },
      { text: 'Lark / Feishu', link: '/ka/prx/channels/lark' },
      { text: 'DingTalk', link: '/ka/prx/channels/dingtalk' },
      { text: 'Mattermost', link: '/ka/prx/channels/mattermost' },
      { text: 'Nextcloud Talk', link: '/ka/prx/channels/nextcloud-talk' },
      { text: 'IRC', link: '/ka/prx/channels/irc' },
      { text: 'QQ', link: '/ka/prx/channels/qq' },
      { text: 'LINQ', link: '/ka/prx/channels/linq' },
      { text: 'CLI', link: '/ka/prx/channels/cli' },
    ],
  },
  {
    text: 'LLM პროვაიდერები',
    collapsed: false,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/providers/' },
      { text: 'Anthropic (Claude)', link: '/ka/prx/providers/anthropic' },
      { text: 'OpenAI', link: '/ka/prx/providers/openai' },
      { text: 'Google Gemini', link: '/ka/prx/providers/google-gemini' },
      { text: 'OpenAI Codex', link: '/ka/prx/providers/openai-codex' },
      { text: 'GitHub Copilot', link: '/ka/prx/providers/github-copilot' },
      { text: 'Ollama', link: '/ka/prx/providers/ollama' },
      { text: 'AWS Bedrock', link: '/ka/prx/providers/aws-bedrock' },
      { text: 'GLM (Zhipu)', link: '/ka/prx/providers/glm' },
      { text: 'OpenRouter', link: '/ka/prx/providers/openrouter' },
      { text: 'მორგებული თავსებადი', link: '/ka/prx/providers/custom-compatible' },
    ],
  },
  {
    text: 'ხელსაწყოები',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/tools/' },
      { text: 'Shell შესრულება', link: '/ka/prx/tools/shell' },
      { text: 'ფაილის ოპერაციები', link: '/ka/prx/tools/file-operations' },
      { text: 'მეხსიერების ხელსაწყოები', link: '/ka/prx/tools/memory' },
      { text: 'ბრაუზერი', link: '/ka/prx/tools/browser' },
      { text: 'ვებ ძიება', link: '/ka/prx/tools/web-search' },
      { text: 'HTTP მოთხოვნები', link: '/ka/prx/tools/http-request' },
      { text: 'სესიები და აგენტები', link: '/ka/prx/tools/sessions' },
      { text: 'Cron ხელსაწყოები', link: '/ka/prx/tools/cron-tools' },
      { text: 'Git ოპერაციები', link: '/ka/prx/tools/git' },
      { text: 'შეტყობინებები', link: '/ka/prx/tools/messaging' },
      { text: 'დისტანციური კვანძები', link: '/ka/prx/tools/nodes' },
      { text: 'მედია', link: '/ka/prx/tools/media' },
      { text: 'MCP ინტეგრაცია', link: '/ka/prx/tools/mcp' },
      { text: 'SkillForge', link: '/ka/prx/tools/skillforge' },
      { text: 'Hooks', link: '/ka/prx/tools/hooks' },
    ],
  },
  {
    text: 'აგენტის გარემო',
    collapsed: true,
    items: [
      { text: 'არქიტექტურა', link: '/ka/prx/agent/runtime' },
      { text: 'აგენტის ციკლი', link: '/ka/prx/agent/loop' },
      { text: 'ქვე-აგენტები', link: '/ka/prx/agent/subagents' },
      { text: 'სესიის მუშაკი', link: '/ka/prx/agent/session-worker' },
      { text: 'გარემოს ბექენდები', link: '/ka/prx/agent/runtime-backends' },
      { text: 'მულტიმოდალური', link: '/ka/prx/agent/multimodal' },
    ],
  },
  {
    text: 'მეხსიერების სისტემა',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/memory/' },
      { text: 'Markdown ბექენდი', link: '/ka/prx/memory/markdown' },
      { text: 'SQLite ბექენდი', link: '/ka/prx/memory/sqlite' },
      { text: 'PostgreSQL ბექენდი', link: '/ka/prx/memory/postgres' },
      { text: 'ვექტორული ჩანერგვა', link: '/ka/prx/memory/embeddings' },
      { text: 'მეხსიერების წმენდა', link: '/ka/prx/memory/hygiene' },
      { text: 'RAG', link: '/ka/prx/memory/rag' },
      { text: 'Lucid.so', link: '/ka/prx/memory/lucid' },
      { text: 'ვექტორული ძიება', link: '/ka/prx/memory/vector-search' },
    ],
  },
  {
    text: 'თვით-ევოლუცია',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/self-evolution/' },
      { text: 'L1: მეხსიერების ევოლუცია', link: '/ka/prx/self-evolution/l1-memory' },
      { text: 'L2: პრომპტის ევოლუცია', link: '/ka/prx/self-evolution/l2-prompt' },
      { text: 'L3: სტრატეგიის ევოლუცია', link: '/ka/prx/self-evolution/l3-strategy' },
      { text: 'კონვეიერი', link: '/ka/prx/self-evolution/pipeline' },
      { text: 'უსაფრთხოება', link: '/ka/prx/self-evolution/safety' },
      { text: 'გადაწყვეტილების ჟურნალი', link: '/ka/prx/self-evolution/decision-log' },
      { text: 'ექსპერიმენტები', link: '/ka/prx/self-evolution/experiments' },
    ],
  },
  {
    text: 'კონფიგურაცია',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/config/' },
      { text: 'სრული ცნობარი', link: '/ka/prx/config/reference' },
      { text: 'ცხელი გადატვირთვა', link: '/ka/prx/config/hot-reload' },
      { text: 'გარემოს ცვლადები', link: '/ka/prx/config/environment' },
    ],
  },
  {
    text: 'დანამატები (WASM)',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/plugins/' },
      { text: 'არქიტექტურა', link: '/ka/prx/plugins/architecture' },
      { text: 'დეველოპერის სახელმძღვანელო', link: '/ka/prx/plugins/developer-guide' },
      { text: 'ჰოსტ ფუნქციები', link: '/ka/prx/plugins/host-functions' },
      { text: 'PDK', link: '/ka/prx/plugins/pdk' },
      { text: 'მაგალითები', link: '/ka/prx/plugins/examples' },
      { text: 'მოვლენების ავტობუსი', link: '/ka/prx/plugins/event-bus' },
    ],
  },
  {
    text: 'კარიბჭე',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/gateway/' },
      { text: 'HTTP API', link: '/ka/prx/gateway/http-api' },
      { text: 'WebSocket', link: '/ka/prx/gateway/websocket' },
      { text: 'Webhooks', link: '/ka/prx/gateway/webhooks' },
      { text: 'შუამავალი', link: '/ka/prx/gateway/middleware' },
      { text: 'API ცნობარი', link: '/ka/prx/gateway/api-reference' },
    ],
  },
  {
    text: 'უსაფრთხოება',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/security/' },
      { text: 'პოლიტიკის ძრავი', link: '/ka/prx/security/policy-engine' },
      { text: 'დაწყვილება', link: '/ka/prx/security/pairing' },
      { text: 'სანდბოქსი', link: '/ka/prx/security/sandbox' },
      { text: 'საიდუმლოების საცავი', link: '/ka/prx/security/secrets' },
      { text: 'საფრთხის მოდელი', link: '/ka/prx/security/threat-model' },
      { text: 'დამტკიცების სამუშაო პროცესი', link: '/ka/prx/security/approval' },
      { text: 'აუდიტის ჟურნალი', link: '/ka/prx/security/audit' },
    ],
  },
  {
    text: 'LLM მარშრუტიზატორი',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/router/' },
      { text: 'ევრისტიკული მარშრუტიზაცია', link: '/ka/prx/router/heuristic' },
      { text: 'KNN მარშრუტიზაცია', link: '/ka/prx/router/knn' },
      { text: 'Automix', link: '/ka/prx/router/automix' },
    ],
  },
  {
    text: 'მიზეზობრივი ხის ძრავა',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/causal-tree/' },
      { text: 'კონფიგურაცია', link: '/ka/prx/causal-tree/configuration' },
    ],
  },
  {
    text: 'დაგეგმვა (Xin)',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/cron/' },
      { text: 'გულისცემა', link: '/ka/prx/cron/heartbeat' },
      { text: 'Cron ამოცანები', link: '/ka/prx/cron/tasks' },
    ],
  },
  {
    text: 'დისტანციური კვანძები',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/nodes/' },
      { text: 'დაწყვილების პროტოკოლი', link: '/ka/prx/nodes/pairing' },
      { text: 'JSON-RPC პროტოკოლი', link: '/ka/prx/nodes/protocol' },
    ],
  },
  {
    text: 'ავთენტიფიკაცია',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/auth/' },
      { text: 'OAuth2 ნაკადი', link: '/ka/prx/auth/oauth2' },
      { text: 'ავთენტიფიკაციის პროფილები', link: '/ka/prx/auth/profiles' },
      { text: 'იდენტობის მართვა', link: '/ka/prx/auth/identity' },
    ],
  },
  {
    text: 'CLI ცნობარი',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/cli/' },
      { text: 'prx agent', link: '/ka/prx/cli/agent' },
      { text: 'prx chat', link: '/ka/prx/cli/chat' },
      { text: 'prx daemon', link: '/ka/prx/cli/daemon' },
      { text: 'prx gateway', link: '/ka/prx/cli/gateway' },
      { text: 'prx onboard', link: '/ka/prx/cli/onboard' },
      { text: 'prx channel', link: '/ka/prx/cli/channel' },
      { text: 'prx cron', link: '/ka/prx/cli/cron' },
      { text: 'prx evolution', link: '/ka/prx/cli/evolution' },
      { text: 'prx auth', link: '/ka/prx/cli/auth' },
      { text: 'prx config', link: '/ka/prx/cli/config' },
      { text: 'prx doctor', link: '/ka/prx/cli/doctor' },
      { text: 'prx service', link: '/ka/prx/cli/service' },
      { text: 'prx skills', link: '/ka/prx/cli/skills' },
    ],
  },
  {
    text: 'დაკვირვებადობა',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/observability/' },
      { text: 'Prometheus', link: '/ka/prx/observability/prometheus' },
      { text: 'OpenTelemetry', link: '/ka/prx/observability/opentelemetry' },
      { text: 'ხარჯების თვალყურის დევნება', link: '/ka/prx/observability/cost-tracking' },
    ],
  },
  {
    text: 'გვირაბი',
    collapsed: true,
    items: [
      { text: 'მიმოხილვა', link: '/ka/prx/tunnel/' },
      { text: 'Cloudflare Tunnel', link: '/ka/prx/tunnel/cloudflare' },
      { text: 'Tailscale Funnel', link: '/ka/prx/tunnel/tailscale' },
      { text: 'ngrok', link: '/ka/prx/tunnel/ngrok' },
    ],
  },
  {
    text: 'პრობლემების მოგვარება',
    collapsed: true,
    items: [
      { text: 'ხშირი შეცდომები', link: '/ka/prx/troubleshooting/' },
      { text: 'დიაგნოსტიკა', link: '/ka/prx/troubleshooting/diagnostics' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'დაწყება', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/sd/' },
    { text: 'ინსტალაცია', link: '/ka/sd/getting-started/installation' },
    { text: 'სწრაფი დაწყება', link: '/ka/sd/getting-started/quickstart' },
  ] },
  { text: 'სკანირება', collapsed: false, items: [
    { text: 'ფაილების და დირექტორიების სკანირება', link: '/ka/sd/scanning/file-scan' },
    { text: 'მეხსიერების სკანირება', link: '/ka/sd/scanning/memory-scan' },
    { text: 'Rootkit აღმოჩენა', link: '/ka/sd/scanning/rootkit' },
    { text: 'USB მოწყობილობების სკანირება', link: '/ka/sd/scanning/usb-scan' },
  ] },
  { text: 'აღმოჩენის ძრავი', collapsed: true, items: [
    { text: 'მიმოხილვა', link: '/ka/sd/detection/' },
    { text: 'ჰეშის შედარება', link: '/ka/sd/detection/hash-matching' },
    { text: 'YARA წესები', link: '/ka/sd/detection/yara-rules' },
    { text: 'ევრისტიკული ანალიზი', link: '/ka/sd/detection/heuristics' },
    { text: 'მხარდაჭერილი ფაილის ტიპები', link: '/ka/sd/detection/file-types' },
  ] },
  { text: 'რეალურ დროში დაცვა', collapsed: true, items: [
    { text: 'ფაილების მონიტორინგი', link: '/ka/sd/realtime/monitor' },
    { text: 'დემონი', link: '/ka/sd/realtime/daemon' },
    { text: 'გამოსასყიდის პროგრამებისგან დაცვა', link: '/ka/sd/realtime/ransomware' },
  ] },
  { text: 'საფრთხის დაზვერვა', collapsed: true, items: [
    { text: 'მიმოხილვა', link: '/ka/sd/signatures/' },
    { text: 'ხელმოწერების განახლება', link: '/ka/sd/signatures/update' },
    { text: 'დაზვერვის წყაროები', link: '/ka/sd/signatures/sources' },
    { text: 'ჰეშების იმპორტი', link: '/ka/sd/signatures/import' },
    { text: 'მორგებული YARA წესები', link: '/ka/sd/signatures/custom-rules' },
  ] },
  { text: 'კარანტინი', collapsed: true, items: [
    { text: 'კარანტინის მართვა', link: '/ka/sd/quarantine/' },
  ] },
  { text: 'საფრთხეზე რეაგირება', collapsed: true, items: [
    { text: 'ავტომატური გამოსწორება', link: '/ka/sd/remediation/' },
  ] },
  { text: 'შეტყობინებები და დაგეგმვა', collapsed: true, items: [
    { text: 'Webhook შეტყობინებები', link: '/ka/sd/alerts/webhook' },
    { text: 'ელ-ფოსტის შეტყობინებები', link: '/ka/sd/alerts/email' },
    { text: 'დაგეგმილი სკანირება', link: '/ka/sd/alerts/schedule' },
  ] },
  { text: 'ქსელის დაცვა', collapsed: true, items: [
    { text: 'რეკლამისა და მავნე დომენების ბლოკირება', link: '/ka/sd/network/adblock' },
    { text: 'DNS პროქსი', link: '/ka/sd/network/dns-proxy' },
  ] },
  { text: 'კონფიგურაცია', collapsed: true, items: [
    { text: 'მიმოხილვა', link: '/ka/sd/configuration/' },
    { text: 'სრული ცნობარი', link: '/ka/sd/configuration/reference' },
  ] },
  { text: 'CLI ცნობარი', collapsed: true, items: [
    { text: 'ბრძანებების სია', link: '/ka/sd/cli/' },
  ] },
  { text: 'დანამატები (WASM)', collapsed: true, items: [
    { text: 'დანამატის შემუშავება', link: '/ka/sd/plugins/' },
  ] },
  { text: 'დესკტოპ აპლიკაცია', collapsed: true, items: [
    { text: 'Tauri GUI', link: '/ka/sd/gui/' },
  ] },
  { text: 'პრობლემების მოგვარება', collapsed: true, items: [
    { text: 'ხშირი კითხვები', link: '/ka/sd/troubleshooting/' },
  ] },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'დაწყება', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/waf/' },
    { text: 'ინსტალაცია', link: '/ka/waf/getting-started/installation' },
    { text: 'სწრაფი დაწყება', link: '/ka/waf/getting-started/quickstart' },
  ] },
  { text: 'წესების ძრავი', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/waf/rules/' },
    { text: 'YAML სინტაქსი', link: '/ka/waf/rules/yaml-syntax' },
    { text: 'ჩაშენებული წესები', link: '/ka/waf/rules/builtin-rules' },
    { text: 'მორგებული წესები', link: '/ka/waf/rules/custom-rules' },
  ] },
  { text: 'კარიბჭე', collapsed: true, items: [
    { text: 'მიმოხილვა', link: '/ka/waf/gateway/' },
    { text: 'უკუ პროქსი', link: '/ka/waf/gateway/reverse-proxy' },
    { text: 'SSL / TLS', link: '/ka/waf/gateway/ssl-tls' },
  ] },
  { text: 'კლასტერი', collapsed: true, items: [
    { text: 'მიმოხილვა', link: '/ka/waf/cluster/' },
    { text: 'განლაგება', link: '/ka/waf/cluster/deployment' },
  ] },
  { text: 'CrowdSec', collapsed: true, items: [
    { text: 'ინტეგრაცია', link: '/ka/waf/crowdsec/' },
  ] },
  { text: 'ადმინისტრაციის UI', collapsed: true, items: [
    { text: 'სამართავი პანელი', link: '/ka/waf/admin-ui/' },
  ] },
  { text: 'კონფიგურაცია', collapsed: true, items: [
    { text: 'მიმოხილვა', link: '/ka/waf/configuration/' },
    { text: 'სრული ცნობარი', link: '/ka/waf/configuration/reference' },
  ] },
  { text: 'CLI ცნობარი', collapsed: true, items: [
    { text: 'ბრძანებების სია', link: '/ka/waf/cli/' },
  ] },
  { text: 'პრობლემების მოგვარება', collapsed: true, items: [
    { text: 'ხშირი კითხვები', link: '/ka/waf/troubleshooting/' },
  ] },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'დაწყება', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/sylvode/' },
    { text: 'ინსტალაცია', link: '/ka/sylvode/getting-started/installation' },
    { text: 'სწრაფი დაწყება', link: '/ka/sylvode/getting-started/quickstart' },
    { text: 'OpenPR-დან მიგრაცია', link: '/ka/sylvode/getting-started/migrating-from-openpr' },
  ] },
  { text: 'სამუშაო სივრცე', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/sylvode/workspace/' },
    { text: 'პროექტები', link: '/ka/sylvode/workspace/projects' },
    { text: 'წევრები', link: '/ka/sylvode/workspace/members' },
  ] },
  { text: 'სამუშაო ელემენტები', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/sylvode/issues/' },
    { text: 'სამუშაო პროცესი', link: '/ka/sylvode/issues/workflow' },
    { text: 'სპრინტები', link: '/ka/sylvode/issues/sprints' },
    { text: 'ლეიბლები', link: '/ka/sylvode/issues/labels' },
  ] },
  { text: 'მმართველობა', collapsed: true, items: [
    { text: 'მიმოხილვა', link: '/ka/sylvode/governance/' },
    { text: 'წინადადებები', link: '/ka/sylvode/governance/proposals' },
    { text: 'ხმის მიცემა', link: '/ka/sylvode/governance/voting' },
    { text: 'ნდობის ქულები', link: '/ka/sylvode/governance/trust-scores' },
  ] },
  { text: 'API', collapsed: true, items: [
    { text: 'მიმოხილვა', link: '/ka/sylvode/api/' },
    { text: 'ავთენტიფიკაცია', link: '/ka/sylvode/api/authentication' },
    { text: 'ბოლო წერტილები', link: '/ka/sylvode/api/endpoints' },
  ] },
  { text: 'MCP სერვერი', collapsed: true, items: [
    { text: 'ინტეგრაცია', link: '/ka/sylvode/mcp-server/' },
  ] },
  { text: 'განლაგება', collapsed: true, items: [
    { text: 'Docker', link: '/ka/sylvode/deployment/docker' },
    { text: 'პროდაქშენი', link: '/ka/sylvode/deployment/production' },
  ] },
  { text: 'CLI ცნობარი', collapsed: true, items: [
    { text: 'ბრძანებების სია', link: '/ka/sylvode/cli/' },
  ] },
  { text: 'კონფიგურაცია', collapsed: true, items: [
    { text: 'ცნობარი', link: '/ka/sylvode/configuration/' },
  ] },
  { text: 'პრობლემების მოგვარება', collapsed: true, items: [
    { text: 'ხშირი კითხვები', link: '/ka/sylvode/troubleshooting/' },
  ] },
]

const sylvodeWebhookSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'დაწყება', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/sylvode-webhook/' },
    { text: 'ინსტალაცია', link: '/ka/sylvode-webhook/getting-started/installation' },
    { text: 'სწრაფი დაწყება', link: '/ka/sylvode-webhook/getting-started/quickstart' },
  ] },
  { text: 'აგენტები', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/sylvode-webhook/agents/' },
    { text: 'შემსრულებლები', link: '/ka/sylvode-webhook/agents/executors' },
  ] },
  { text: 'WSS გვირაბი', collapsed: true, items: [
    { text: 'მიმოხილვა', link: '/ka/sylvode-webhook/tunnel/' },
  ] },
  { text: 'კონფიგურაცია', collapsed: true, items: [
    { text: 'ცნობარი', link: '/ka/sylvode-webhook/configuration/' },
  ] },
  { text: 'პრობლემების მოგვარება', collapsed: true, items: [
    { text: 'ხშირი კითხვები', link: '/ka/sylvode-webhook/troubleshooting/' },
  ] },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  { text: 'დაწყება', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/memory/' },
    { text: 'ინსტალაცია', link: '/ka/memory/getting-started/installation' },
    { text: 'სწრაფი დაწყება', link: '/ka/memory/getting-started/quickstart' },
  ] },
  { text: 'ვექტორული ჩანერგვა', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/memory/embedding/' },
    { text: 'მოდელები', link: '/ka/memory/embedding/models' },
    { text: 'პაკეტური დამუშავება', link: '/ka/memory/embedding/batch-processing' },
  ] },
  { text: 'ხელახალი რანჟირება', collapsed: true, items: [
    { text: 'მიმოხილვა', link: '/ka/memory/reranking/' },
    { text: 'მოდელები', link: '/ka/memory/reranking/models' },
  ] },
  { text: 'საცავი', collapsed: true, items: [
    { text: 'მიმოხილვა', link: '/ka/memory/storage/' },
    { text: 'SQLite', link: '/ka/memory/storage/sqlite' },
    { text: 'ვექტორული ძიება', link: '/ka/memory/storage/vector-search' },
  ] },
  { text: 'MCP პროტოკოლი', collapsed: true, items: [
    { text: 'ინტეგრაცია', link: '/ka/memory/mcp/' },
  ] },
  { text: 'API ცნობარი', collapsed: true, items: [
    { text: 'Rust API', link: '/ka/memory/api/' },
  ] },
  { text: 'კონფიგურაცია', collapsed: true, items: [
    { text: 'ცნობარი', link: '/ka/memory/configuration/' },
  ] },
  { text: 'პრობლემების მოგვარება', collapsed: true, items: [
    { text: 'ხშირი კითხვები', link: '/ka/memory/troubleshooting/' },
  ] },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'დაწყება', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/email/' },
    { text: 'ინსტალაცია', link: '/ka/email/getting-started/installation' },
    { text: 'სწრაფი დაწყება', link: '/ka/email/getting-started/quickstart' },
  ] },
  { text: 'ელ-ფოსტის ანგარიშები', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/email/accounts/' },
    { text: 'IMAP', link: '/ka/email/accounts/imap' },
    { text: 'SMTP', link: '/ka/email/accounts/smtp' },
    { text: 'OAuth', link: '/ka/email/accounts/oauth' },
  ] },
  { text: 'საცავი', collapsed: true, items: [
    { text: 'SQLite', link: '/ka/email/storage/' },
  ] },
  { text: 'დანამატები', collapsed: true, items: [
    { text: 'WASM დანამატები', link: '/ka/email/plugins/' },
  ] },
  { text: 'კონფიგურაცია', collapsed: true, items: [
    { text: 'ცნობარი', link: '/ka/email/configuration/' },
  ] },
  { text: 'პრობლემების მოგვარება', collapsed: true, items: [
    { text: 'ხშირი კითხვები', link: '/ka/email/troubleshooting/' },
  ] },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'დაწყება', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/dist/' },
    { text: 'ინსტალაცია', link: '/ka/dist/getting-started/installation' },
    { text: 'სწრაფი დაწყება', link: '/ka/dist/getting-started/quickstart' },
  ] },
  { text: 'პროდუქტის მართვა', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/dist/products/' },
    { text: 'ვარიანტები', link: '/ka/dist/products/variants' },
    { text: 'გამოშვებები', link: '/ka/dist/products/releases' },
  ] },
  { text: 'აპლიკაციის გავრცელება', collapsed: false, items: [
    { text: 'მიმოხილვა', link: '/ka/dist/distribution/' },
    { text: 'iOS', link: '/ka/dist/distribution/ios' },
    { text: 'Android', link: '/ka/dist/distribution/android' },
    { text: 'დესკტოპი', link: '/ka/dist/distribution/desktop' },
  ] },
  { text: 'API', collapsed: true, items: [
    { text: 'მიმოხილვა', link: '/ka/dist/api/' },
    { text: 'ატვირთვის API', link: '/ka/dist/api/upload' },
    { text: 'ადმინისტრირების API', link: '/ka/dist/api/admin' },
  ] },
  { text: 'განლაგება', collapsed: true, items: [
    { text: 'Docker', link: '/ka/dist/deployment/docker' },
    { text: 'პროდაქშენი', link: '/ka/dist/deployment/production' },
  ] },
  { text: 'კონფიგურაცია', collapsed: true, items: [
    { text: 'ცნობარი', link: '/ka/dist/configuration/' },
  ] },
  { text: 'პრობლემების მოგვარება', collapsed: true, items: [
    { text: 'ხშირი კითხვები', link: '/ka/dist/troubleshooting/' },
  ] },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Overview', link: '/ka/tensvode/' },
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
      { text: 'Sylvode Runner', link: '/ka/sylvode-webhook/' },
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
      '/ka/sylvode-webhook/': sylvodeWebhookSidebar,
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
