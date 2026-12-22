import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Erste Schritte',
    collapsed: false,
    items: [
      { text: 'Ubersicht', link: '/de/prx/' },
      { text: 'Installation', link: '/de/prx/getting-started/installation' },
      { text: 'Schnellstart', link: '/de/prx/getting-started/quickstart' },
      { text: 'Einrichtungsassistent', link: '/de/prx/getting-started/onboarding' },
    ],
  },
  {
    text: 'Kanale',
    collapsed: false,
    items: [
      { text: 'Ubersicht', link: '/de/prx/channels/' },
      { text: 'Telegram', link: '/de/prx/channels/telegram' },
      { text: 'Discord', link: '/de/prx/channels/discord' },
      { text: 'Slack', link: '/de/prx/channels/slack' },
      { text: 'WhatsApp', link: '/de/prx/channels/whatsapp' },
      { text: 'WhatsApp Web', link: '/de/prx/channels/whatsapp-web' },
      { text: 'Signal', link: '/de/prx/channels/signal' },
      { text: 'iMessage', link: '/de/prx/channels/imessage' },
      { text: 'Matrix', link: '/de/prx/channels/matrix' },
      { text: 'E-Mail', link: '/de/prx/channels/email' },
      { text: 'Lark / Feishu', link: '/de/prx/channels/lark' },
      { text: 'DingTalk', link: '/de/prx/channels/dingtalk' },
      { text: 'Mattermost', link: '/de/prx/channels/mattermost' },
      { text: 'Nextcloud Talk', link: '/de/prx/channels/nextcloud-talk' },
      { text: 'IRC', link: '/de/prx/channels/irc' },
      { text: 'QQ', link: '/de/prx/channels/qq' },
      { text: 'LINQ', link: '/de/prx/channels/linq' },
      { text: 'CLI', link: '/de/prx/channels/cli' },
    ],
  },
  {
    text: 'LLM-Anbieter',
    collapsed: false,
    items: [
      { text: 'Ubersicht', link: '/de/prx/providers/' },
      { text: 'Anthropic (Claude)', link: '/de/prx/providers/anthropic' },
      { text: 'OpenAI', link: '/de/prx/providers/openai' },
      { text: 'Google Gemini', link: '/de/prx/providers/google-gemini' },
      { text: 'OpenAI Codex', link: '/de/prx/providers/openai-codex' },
      { text: 'GitHub Copilot', link: '/de/prx/providers/github-copilot' },
      { text: 'Ollama', link: '/de/prx/providers/ollama' },
      { text: 'AWS Bedrock', link: '/de/prx/providers/aws-bedrock' },
      { text: 'GLM (Zhipu)', link: '/de/prx/providers/glm' },
      { text: 'OpenRouter', link: '/de/prx/providers/openrouter' },
      { text: 'Benutzerdefiniert kompatibel', link: '/de/prx/providers/custom-compatible' },
    ],
  },
  {
    text: 'Werkzeuge',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/tools/' },
      { text: 'Shell-Ausfuhrung', link: '/de/prx/tools/shell' },
      { text: 'Dateioperationen', link: '/de/prx/tools/file-operations' },
      { text: 'Speicher-Werkzeuge', link: '/de/prx/tools/memory' },
      { text: 'Browser', link: '/de/prx/tools/browser' },
      { text: 'Websuche', link: '/de/prx/tools/web-search' },
      { text: 'HTTP-Anfragen', link: '/de/prx/tools/http-request' },
      { text: 'Sitzungen und Agenten', link: '/de/prx/tools/sessions' },
      { text: 'Cron-Werkzeuge', link: '/de/prx/tools/cron-tools' },
      { text: 'Git-Operationen', link: '/de/prx/tools/git' },
      { text: 'Nachrichtenversand', link: '/de/prx/tools/messaging' },
      { text: 'Remote-Knoten', link: '/de/prx/tools/nodes' },
      { text: 'Medien', link: '/de/prx/tools/media' },
      { text: 'MCP-Integration', link: '/de/prx/tools/mcp' },
      { text: 'SkillForge', link: '/de/prx/tools/skillforge' },
      { text: 'Hooks', link: '/de/prx/tools/hooks' },
    ],
  },
  {
    text: 'Agent-Laufzeit',
    collapsed: true,
    items: [
      { text: 'Architektur', link: '/de/prx/agent/runtime' },
      { text: 'Agent-Schleife', link: '/de/prx/agent/loop' },
      { text: 'Sub-Agenten', link: '/de/prx/agent/subagents' },
      { text: 'Sitzungs-Worker', link: '/de/prx/agent/session-worker' },
      { text: 'Laufzeit-Backends', link: '/de/prx/agent/runtime-backends' },
      { text: 'Multimodal', link: '/de/prx/agent/multimodal' },
    ],
  },
  {
    text: 'Speichersystem',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/memory/' },
      { text: 'Markdown-Backend', link: '/de/prx/memory/markdown' },
      { text: 'SQLite-Backend', link: '/de/prx/memory/sqlite' },
      { text: 'PostgreSQL-Backend', link: '/de/prx/memory/postgres' },
      { text: 'Vektor-Embeddings', link: '/de/prx/memory/embeddings' },
      { text: 'Speicher-Hygiene', link: '/de/prx/memory/hygiene' },
      { text: 'RAG', link: '/de/prx/memory/rag' },
      { text: 'Lucid.so', link: '/de/prx/memory/lucid' },
      { text: 'Vektorsuche', link: '/de/prx/memory/vector-search' },
    ],
  },
  {
    text: 'Selbst-Evolution',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/self-evolution/' },
      { text: 'L1: Speicher-Evolution', link: '/de/prx/self-evolution/l1-memory' },
      { text: 'L2: Prompt-Evolution', link: '/de/prx/self-evolution/l2-prompt' },
      { text: 'L3: Strategie-Evolution', link: '/de/prx/self-evolution/l3-strategy' },
      { text: 'Pipeline', link: '/de/prx/self-evolution/pipeline' },
      { text: 'Sicherheit', link: '/de/prx/self-evolution/safety' },
      { text: 'Entscheidungsprotokoll', link: '/de/prx/self-evolution/decision-log' },
      { text: 'Experimente', link: '/de/prx/self-evolution/experiments' },
    ],
  },
  {
    text: 'Konfiguration',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/config/' },
      { text: 'Vollstandige Referenz', link: '/de/prx/config/reference' },
      { text: 'Hot Reload', link: '/de/prx/config/hot-reload' },
      { text: 'Umgebungsvariablen', link: '/de/prx/config/environment' },
    ],
  },
  {
    text: 'Plugins (WASM)',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/plugins/' },
      { text: 'Architektur', link: '/de/prx/plugins/architecture' },
      { text: 'Entwicklerhandbuch', link: '/de/prx/plugins/developer-guide' },
      { text: 'Host-Funktionen', link: '/de/prx/plugins/host-functions' },
      { text: 'PDK', link: '/de/prx/plugins/pdk' },
      { text: 'Beispiele', link: '/de/prx/plugins/examples' },
      { text: 'Event-Bus', link: '/de/prx/plugins/event-bus' },
    ],
  },
  {
    text: 'Gateway',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/gateway/' },
      { text: 'HTTP API', link: '/de/prx/gateway/http-api' },
      { text: 'WebSocket', link: '/de/prx/gateway/websocket' },
      { text: 'Webhooks', link: '/de/prx/gateway/webhooks' },
      { text: 'Middleware', link: '/de/prx/gateway/middleware' },
      { text: 'API-Referenz', link: '/de/prx/gateway/api-reference' },
    ],
  },
  {
    text: 'Sicherheit',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/security/' },
      { text: 'Richtlinien-Engine', link: '/de/prx/security/policy-engine' },
      { text: 'Kopplung', link: '/de/prx/security/pairing' },
      { text: 'Sandbox', link: '/de/prx/security/sandbox' },
      { text: 'Geheimnis-Speicher', link: '/de/prx/security/secrets' },
      { text: 'Bedrohungsmodell', link: '/de/prx/security/threat-model' },
      { text: 'Genehmigungsworkflow', link: '/de/prx/security/approval' },
      { text: 'Audit-Protokoll', link: '/de/prx/security/audit' },
    ],
  },
  {
    text: 'LLM-Router',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/router/' },
      { text: 'Heuristisches Routing', link: '/de/prx/router/heuristic' },
      { text: 'KNN-Routing', link: '/de/prx/router/knn' },
      { text: 'Automix', link: '/de/prx/router/automix' },
    ],
  },
  {
    text: 'Kausale Baum-Engine',
    collapsed: true,
    items: [
      { text: 'Uberblick', link: '/de/prx/causal-tree/' },
      { text: 'Konfiguration', link: '/de/prx/causal-tree/configuration' },
    ],
  },
  {
    text: 'Zeitplanung (Xin)',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/cron/' },
      { text: 'Heartbeat', link: '/de/prx/cron/heartbeat' },
      { text: 'Cron-Aufgaben', link: '/de/prx/cron/tasks' },
    ],
  },
  {
    text: 'Remote-Knoten',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/nodes/' },
      { text: 'Kopplungsprotokoll', link: '/de/prx/nodes/pairing' },
      { text: 'JSON-RPC-Protokoll', link: '/de/prx/nodes/protocol' },
    ],
  },
  {
    text: 'Authentifizierung',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/auth/' },
      { text: 'OAuth2-Ablauf', link: '/de/prx/auth/oauth2' },
      { text: 'Auth-Profile', link: '/de/prx/auth/profiles' },
      { text: 'Identitatsverwaltung', link: '/de/prx/auth/identity' },
    ],
  },
  {
    text: 'CLI-Referenz',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/cli/' },
      { text: 'prx agent', link: '/de/prx/cli/agent' },
      { text: 'prx chat', link: '/de/prx/cli/chat' },
      { text: 'prx daemon', link: '/de/prx/cli/daemon' },
      { text: 'prx gateway', link: '/de/prx/cli/gateway' },
      { text: 'prx onboard', link: '/de/prx/cli/onboard' },
      { text: 'prx channel', link: '/de/prx/cli/channel' },
      { text: 'prx cron', link: '/de/prx/cli/cron' },
      { text: 'prx evolution', link: '/de/prx/cli/evolution' },
      { text: 'prx auth', link: '/de/prx/cli/auth' },
      { text: 'prx config', link: '/de/prx/cli/config' },
      { text: 'prx doctor', link: '/de/prx/cli/doctor' },
      { text: 'prx service', link: '/de/prx/cli/service' },
      { text: 'prx skills', link: '/de/prx/cli/skills' },
    ],
  },
  {
    text: 'Beobachtbarkeit',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/observability/' },
      { text: 'Prometheus', link: '/de/prx/observability/prometheus' },
      { text: 'OpenTelemetry', link: '/de/prx/observability/opentelemetry' },
      { text: 'Kostenverfolgung', link: '/de/prx/observability/cost-tracking' },
    ],
  },
  {
    text: 'Tunnel',
    collapsed: true,
    items: [
      { text: 'Ubersicht', link: '/de/prx/tunnel/' },
      { text: 'Cloudflare Tunnel', link: '/de/prx/tunnel/cloudflare' },
      { text: 'Tailscale Funnel', link: '/de/prx/tunnel/tailscale' },
      { text: 'ngrok', link: '/de/prx/tunnel/ngrok' },
    ],
  },
  {
    text: 'Fehlerbehebung',
    collapsed: true,
    items: [
      { text: 'Haufige Fehler', link: '/de/prx/troubleshooting/' },
      { text: 'Diagnose', link: '/de/prx/troubleshooting/diagnostics' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Erste Schritte', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/sd/' },
    { text: 'Installation', link: '/de/sd/getting-started/installation' },
    { text: 'Schnellstart', link: '/de/sd/getting-started/quickstart' },
  ] },
  { text: 'Scannen', collapsed: false, items: [
    { text: 'Datei- und Verzeichnis-Scan', link: '/de/sd/scanning/file-scan' },
    { text: 'Speicher-Scan', link: '/de/sd/scanning/memory-scan' },
    { text: 'Rootkit-Erkennung', link: '/de/sd/scanning/rootkit' },
    { text: 'USB-Gerate-Scan', link: '/de/sd/scanning/usb-scan' },
  ] },
  { text: 'Erkennungs-Engine', collapsed: true, items: [
    { text: 'Ubersicht', link: '/de/sd/detection/' },
    { text: 'Hash-Abgleich', link: '/de/sd/detection/hash-matching' },
    { text: 'YARA-Regeln', link: '/de/sd/detection/yara-rules' },
    { text: 'Heuristische Analyse', link: '/de/sd/detection/heuristics' },
    { text: 'Unterstutzte Dateitypen', link: '/de/sd/detection/file-types' },
  ] },
  { text: 'Echtzeitschutz', collapsed: true, items: [
    { text: 'Dateiuberwachung', link: '/de/sd/realtime/monitor' },
    { text: 'Daemon', link: '/de/sd/realtime/daemon' },
    { text: 'Ransomware-Schutz', link: '/de/sd/realtime/ransomware' },
  ] },
  { text: 'Bedrohungsintelligenz', collapsed: true, items: [
    { text: 'Ubersicht', link: '/de/sd/signatures/' },
    { text: 'Signaturen aktualisieren', link: '/de/sd/signatures/update' },
    { text: 'Intelligenzquellen', link: '/de/sd/signatures/sources' },
    { text: 'Hashes importieren', link: '/de/sd/signatures/import' },
    { text: 'Benutzerdefinierte YARA-Regeln', link: '/de/sd/signatures/custom-rules' },
  ] },
  { text: 'Quarantane', collapsed: true, items: [
    { text: 'Quarantane-Verwaltung', link: '/de/sd/quarantine/' },
  ] },
  { text: 'Bedrohungsreaktion', collapsed: true, items: [
    { text: 'Automatische Behebung', link: '/de/sd/remediation/' },
  ] },
  { text: 'Warnungen und Zeitplanung', collapsed: true, items: [
    { text: 'Webhook-Warnungen', link: '/de/sd/alerts/webhook' },
    { text: 'E-Mail-Warnungen', link: '/de/sd/alerts/email' },
    { text: 'Geplante Scans', link: '/de/sd/alerts/schedule' },
  ] },
  { text: 'Netzwerkschutz', collapsed: true, items: [
    { text: 'Werbung- und Malware-Blockierung', link: '/de/sd/network/adblock' },
    { text: 'DNS-Proxy', link: '/de/sd/network/dns-proxy' },
  ] },
  { text: 'Konfiguration', collapsed: true, items: [
    { text: 'Ubersicht', link: '/de/sd/configuration/' },
    { text: 'Vollstandige Referenz', link: '/de/sd/configuration/reference' },
  ] },
  { text: 'CLI-Referenz', collapsed: true, items: [
    { text: 'Befehlsubersicht', link: '/de/sd/cli/' },
  ] },
  { text: 'Plugins (WASM)', collapsed: true, items: [
    { text: 'Plugin-Entwicklung', link: '/de/sd/plugins/' },
  ] },
  { text: 'Desktop-App', collapsed: true, items: [
    { text: 'Tauri GUI', link: '/de/sd/gui/' },
  ] },
  { text: 'Fehlerbehebung', collapsed: true, items: [
    { text: 'Haufige Probleme', link: '/de/sd/troubleshooting/' },
  ] },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Erste Schritte', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/waf/' },
    { text: 'Installation', link: '/de/waf/getting-started/installation' },
    { text: 'Schnellstart', link: '/de/waf/getting-started/quickstart' },
  ] },
  { text: 'Regel-Engine', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/waf/rules/' },
    { text: 'YAML-Syntax', link: '/de/waf/rules/yaml-syntax' },
    { text: 'Eingebaute Regeln', link: '/de/waf/rules/builtin-rules' },
    { text: 'Benutzerdefinierte Regeln', link: '/de/waf/rules/custom-rules' },
  ] },
  { text: 'Gateway', collapsed: true, items: [
    { text: 'Ubersicht', link: '/de/waf/gateway/' },
    { text: 'Reverse Proxy', link: '/de/waf/gateway/reverse-proxy' },
    { text: 'SSL / TLS', link: '/de/waf/gateway/ssl-tls' },
  ] },
  { text: 'Cluster', collapsed: true, items: [
    { text: 'Ubersicht', link: '/de/waf/cluster/' },
    { text: 'Bereitstellung', link: '/de/waf/cluster/deployment' },
  ] },
  { text: 'CrowdSec', collapsed: true, items: [
    { text: 'Integration', link: '/de/waf/crowdsec/' },
  ] },
  { text: 'Admin-UI', collapsed: true, items: [
    { text: 'Dashboard', link: '/de/waf/admin-ui/' },
  ] },
  { text: 'Konfiguration', collapsed: true, items: [
    { text: 'Ubersicht', link: '/de/waf/configuration/' },
    { text: 'Vollstandige Referenz', link: '/de/waf/configuration/reference' },
  ] },
  { text: 'CLI-Referenz', collapsed: true, items: [
    { text: 'Befehlsubersicht', link: '/de/waf/cli/' },
  ] },
  { text: 'Fehlerbehebung', collapsed: true, items: [
    { text: 'Haufige Probleme', link: '/de/waf/troubleshooting/' },
  ] },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Erste Schritte', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/sylvode/' },
    { text: 'Installation', link: '/de/sylvode/getting-started/installation' },
    { text: 'Schnellstart', link: '/de/sylvode/getting-started/quickstart' },
    { text: 'Migration von OpenPR', link: '/de/sylvode/getting-started/migrating-from-openpr' },
  ] },
  { text: 'Arbeitsbereich', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/sylvode/workspace/' },
    { text: 'Projekte', link: '/de/sylvode/workspace/projects' },
    { text: 'Mitglieder', link: '/de/sylvode/workspace/members' },
  ] },
  { text: 'Arbeitselemente', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/sylvode/issues/' },
    { text: 'Workflow', link: '/de/sylvode/issues/workflow' },
    { text: 'Sprints', link: '/de/sylvode/issues/sprints' },
    { text: 'Labels', link: '/de/sylvode/issues/labels' },
  ] },
  { text: 'Governance', collapsed: true, items: [
    { text: 'Ubersicht', link: '/de/sylvode/governance/' },
    { text: 'Vorschlage', link: '/de/sylvode/governance/proposals' },
    { text: 'Abstimmung', link: '/de/sylvode/governance/voting' },
    { text: 'Vertrauenswerte', link: '/de/sylvode/governance/trust-scores' },
  ] },
  { text: 'API', collapsed: true, items: [
    { text: 'Ubersicht', link: '/de/sylvode/api/' },
    { text: 'Authentifizierung', link: '/de/sylvode/api/authentication' },
    { text: 'Endpunkte', link: '/de/sylvode/api/endpoints' },
  ] },
  { text: 'MCP-Server', collapsed: true, items: [
    { text: 'Integration', link: '/de/sylvode/mcp-server/' },
  ] },
  { text: 'Bereitstellung', collapsed: true, items: [
    { text: 'Docker', link: '/de/sylvode/deployment/docker' },
    { text: 'Produktion', link: '/de/sylvode/deployment/production' },
  ] },
  { text: 'CLI-Referenz', collapsed: true, items: [
    { text: 'Befehlsubersicht', link: '/de/sylvode/cli/' },
  ] },
  { text: 'Konfiguration', collapsed: true, items: [
    { text: 'Referenz', link: '/de/sylvode/configuration/' },
  ] },
  { text: 'Fehlerbehebung', collapsed: true, items: [
    { text: 'Haufige Probleme', link: '/de/sylvode/troubleshooting/' },
  ] },
]

const sylvodeWebhookSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Erste Schritte', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/sylvode-webhook/' },
    { text: 'Installation', link: '/de/sylvode-webhook/getting-started/installation' },
    { text: 'Schnellstart', link: '/de/sylvode-webhook/getting-started/quickstart' },
  ] },
  { text: 'Agenten', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/sylvode-webhook/agents/' },
    { text: 'Ausfuhrer', link: '/de/sylvode-webhook/agents/executors' },
  ] },
  { text: 'WSS-Tunnel', collapsed: true, items: [
    { text: 'Ubersicht', link: '/de/sylvode-webhook/tunnel/' },
  ] },
  { text: 'Konfiguration', collapsed: true, items: [
    { text: 'Referenz', link: '/de/sylvode-webhook/configuration/' },
  ] },
  { text: 'Fehlerbehebung', collapsed: true, items: [
    { text: 'Haufige Probleme', link: '/de/sylvode-webhook/troubleshooting/' },
  ] },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Erste Schritte', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/memory/' },
    { text: 'Installation', link: '/de/memory/getting-started/installation' },
    { text: 'Schnellstart', link: '/de/memory/getting-started/quickstart' },
  ] },
  { text: 'Vektor-Embeddings', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/memory/embedding/' },
    { text: 'Modelle', link: '/de/memory/embedding/models' },
    { text: 'Stapelverarbeitung', link: '/de/memory/embedding/batch-processing' },
  ] },
  { text: 'Reranking', collapsed: true, items: [
    { text: 'Ubersicht', link: '/de/memory/reranking/' },
    { text: 'Modelle', link: '/de/memory/reranking/models' },
  ] },
  { text: 'Speicher', collapsed: true, items: [
    { text: 'Ubersicht', link: '/de/memory/storage/' },
    { text: 'SQLite', link: '/de/memory/storage/sqlite' },
    { text: 'Vektorsuche', link: '/de/memory/storage/vector-search' },
  ] },
  { text: 'MCP-Protokoll', collapsed: true, items: [
    { text: 'Integration', link: '/de/memory/mcp/' },
  ] },
  { text: 'API-Referenz', collapsed: true, items: [
    { text: 'Rust API', link: '/de/memory/api/' },
  ] },
  { text: 'Konfiguration', collapsed: true, items: [
    { text: 'Referenz', link: '/de/memory/configuration/' },
  ] },
  { text: 'Fehlerbehebung', collapsed: true, items: [
    { text: 'Haufige Probleme', link: '/de/memory/troubleshooting/' },
  ] },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Erste Schritte', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/email/' },
    { text: 'Installation', link: '/de/email/getting-started/installation' },
    { text: 'Schnellstart', link: '/de/email/getting-started/quickstart' },
  ] },
  { text: 'E-Mail-Konten', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/email/accounts/' },
    { text: 'IMAP', link: '/de/email/accounts/imap' },
    { text: 'SMTP', link: '/de/email/accounts/smtp' },
    { text: 'OAuth', link: '/de/email/accounts/oauth' },
  ] },
  { text: 'Speicher', collapsed: true, items: [
    { text: 'SQLite', link: '/de/email/storage/' },
  ] },
  { text: 'Plugins', collapsed: true, items: [
    { text: 'WASM-Plugins', link: '/de/email/plugins/' },
  ] },
  { text: 'Konfiguration', collapsed: true, items: [
    { text: 'Referenz', link: '/de/email/configuration/' },
  ] },
  { text: 'Fehlerbehebung', collapsed: true, items: [
    { text: 'Haufige Probleme', link: '/de/email/troubleshooting/' },
  ] },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Erste Schritte', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/dist/' },
    { text: 'Installation', link: '/de/dist/getting-started/installation' },
    { text: 'Schnellstart', link: '/de/dist/getting-started/quickstart' },
  ] },
  { text: 'Produktverwaltung', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/dist/products/' },
    { text: 'Varianten', link: '/de/dist/products/variants' },
    { text: 'Veroffentlichungen', link: '/de/dist/products/releases' },
  ] },
  { text: 'App-Verteilung', collapsed: false, items: [
    { text: 'Ubersicht', link: '/de/dist/distribution/' },
    { text: 'iOS', link: '/de/dist/distribution/ios' },
    { text: 'Android', link: '/de/dist/distribution/android' },
    { text: 'Desktop', link: '/de/dist/distribution/desktop' },
  ] },
  { text: 'API', collapsed: true, items: [
    { text: 'Ubersicht', link: '/de/dist/api/' },
    { text: 'Upload-API', link: '/de/dist/api/upload' },
    { text: 'Admin-API', link: '/de/dist/api/admin' },
  ] },
  { text: 'Bereitstellung', collapsed: true, items: [
    { text: 'Docker', link: '/de/dist/deployment/docker' },
    { text: 'Produktion', link: '/de/dist/deployment/production' },
  ] },
  { text: 'Konfiguration', collapsed: true, items: [
    { text: 'Referenz', link: '/de/dist/configuration/' },
  ] },
  { text: 'Fehlerbehebung', collapsed: true, items: [
    { text: 'Haufige Probleme', link: '/de/dist/troubleshooting/' },
  ] },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Overview', link: '/de/tensvode/' },
      { text: 'Installation', link: '/de/tensvode/installation' },
      { text: 'CLI & Server', link: '/de/tensvode/cli-and-server' },
    ],
  },
]

const nav: DefaultTheme.NavItem[] = [
  { text: 'Sylvode', link: '/de/sylvode/' },
  { text: 'PRX', link: '/de/prx/' },
  { text: 'WAF', link: '/de/waf/' },
  { text: 'SD', link: '/de/sd/' },
  { text: 'Tensvode', link: '/de/tensvode/' },
  { text: 'Dist', link: '/de/dist/' },
  {
    text: 'Mehr',
    items: [
      { text: 'Memory', link: '/de/memory/' },
      { text: 'Email', link: '/de/email/' },
      { text: 'Sylvode Runner', link: '/de/sylvode-webhook/' },
      { text: 'sylvode.org', link: 'https://sylvode.org/' },
    ],
  },
]

export const deConfig: LocaleSpecificConfig<DefaultTheme.Config> = {
  themeConfig: {
    nav,
    sidebar: {
      '/de/prx/': prxSidebar,
      '/de/sd/': sdSidebar,
      '/de/waf/': wafSidebar,
      '/de/sylvode/': sylvodeSidebar,
      '/de/sylvode-webhook/': sylvodeWebhookSidebar,
      '/de/memory/': memorySidebar,
      '/de/email/': emailSidebar,
      '/de/tensvode/': tensvodeSidebar,
      '/de/dist/': distSidebar,
    },
    editLink: {
      pattern: 'https://github.com/sylvode/docs/edit/main/site/:path',
      text: 'Diese Seite auf GitHub bearbeiten',
    },
    lastUpdated: {
      text: 'Zuletzt aktualisiert',
    },
    docFooter: {
      prev: 'Vorherige Seite',
      next: 'Nachste Seite',
    },
    outline: {
      label: 'Auf dieser Seite',
      level: [2, 3],
    },
  },
}
