import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/' },
      { text: 'Installation', link: '/fr/prx/getting-started/installation' },
      { text: 'Demarrage rapide', link: '/fr/prx/getting-started/quickstart' },
      { text: 'Assistant de configuration', link: '/fr/prx/getting-started/onboarding' },
    ],
  },
  {
    text: 'Canaux',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/channels/' },
      { text: 'Telegram', link: '/fr/prx/channels/telegram' },
      { text: 'Discord', link: '/fr/prx/channels/discord' },
      { text: 'Slack', link: '/fr/prx/channels/slack' },
      { text: 'WhatsApp', link: '/fr/prx/channels/whatsapp' },
      { text: 'WhatsApp Web', link: '/fr/prx/channels/whatsapp-web' },
      { text: 'Signal', link: '/fr/prx/channels/signal' },
      { text: 'iMessage', link: '/fr/prx/channels/imessage' },
      { text: 'Matrix', link: '/fr/prx/channels/matrix' },
      { text: 'E-mail', link: '/fr/prx/channels/email' },
      { text: 'Lark / Feishu', link: '/fr/prx/channels/lark' },
      { text: 'DingTalk', link: '/fr/prx/channels/dingtalk' },
      { text: 'Mattermost', link: '/fr/prx/channels/mattermost' },
      { text: 'Nextcloud Talk', link: '/fr/prx/channels/nextcloud-talk' },
      { text: 'IRC', link: '/fr/prx/channels/irc' },
      { text: 'QQ', link: '/fr/prx/channels/qq' },
      { text: 'LINQ', link: '/fr/prx/channels/linq' },
      { text: 'CLI', link: '/fr/prx/channels/cli' },
    ],
  },
  {
    text: 'Fournisseurs LLM',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/providers/' },
      { text: 'Anthropic (Claude)', link: '/fr/prx/providers/anthropic' },
      { text: 'OpenAI', link: '/fr/prx/providers/openai' },
      { text: 'Google Gemini', link: '/fr/prx/providers/google-gemini' },
      { text: 'OpenAI Codex', link: '/fr/prx/providers/openai-codex' },
      { text: 'GitHub Copilot', link: '/fr/prx/providers/github-copilot' },
      { text: 'Ollama', link: '/fr/prx/providers/ollama' },
      { text: 'AWS Bedrock', link: '/fr/prx/providers/aws-bedrock' },
      { text: 'GLM (Zhipu)', link: '/fr/prx/providers/glm' },
      { text: 'OpenRouter', link: '/fr/prx/providers/openrouter' },
      { text: 'Compatible personnalise', link: '/fr/prx/providers/custom-compatible' },
    ],
  },
  {
    text: 'Outils',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/tools/' },
      { text: 'Execution Shell', link: '/fr/prx/tools/shell' },
      { text: 'Operations sur fichiers', link: '/fr/prx/tools/file-operations' },
      { text: 'Outils memoire', link: '/fr/prx/tools/memory' },
      { text: 'Navigateur', link: '/fr/prx/tools/browser' },
      { text: 'Recherche web', link: '/fr/prx/tools/web-search' },
      { text: 'Requetes HTTP', link: '/fr/prx/tools/http-request' },
      { text: 'Sessions et agents', link: '/fr/prx/tools/sessions' },
      { text: 'Outils Cron', link: '/fr/prx/tools/cron-tools' },
      { text: 'Operations Git', link: '/fr/prx/tools/git' },
      { text: 'Messagerie', link: '/fr/prx/tools/messaging' },
      { text: 'Noeuds distants', link: '/fr/prx/tools/nodes' },
      { text: 'Medias', link: '/fr/prx/tools/media' },
      { text: 'Integration MCP', link: '/fr/prx/tools/mcp' },
      { text: 'SkillForge', link: '/fr/prx/tools/skillforge' },
      { text: 'Hooks', link: '/fr/prx/tools/hooks' },
    ],
  },
  {
    text: 'Runtime de l\'agent',
    collapsed: true,
    items: [
      { text: 'Architecture', link: '/fr/prx/agent/runtime' },
      { text: 'Boucle de l\'agent', link: '/fr/prx/agent/loop' },
      { text: 'Sous-agents', link: '/fr/prx/agent/subagents' },
      { text: 'Worker de session', link: '/fr/prx/agent/session-worker' },
      { text: 'Backends runtime', link: '/fr/prx/agent/runtime-backends' },
      { text: 'Multimodal', link: '/fr/prx/agent/multimodal' },
    ],
  },
  {
    text: 'Systeme de memoire',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/memory/' },
      { text: 'Backend Markdown', link: '/fr/prx/memory/markdown' },
      { text: 'Backend SQLite', link: '/fr/prx/memory/sqlite' },
      { text: 'Backend PostgreSQL', link: '/fr/prx/memory/postgres' },
      { text: 'Embeddings vectoriels', link: '/fr/prx/memory/embeddings' },
      { text: 'Nettoyage memoire', link: '/fr/prx/memory/hygiene' },
      { text: 'RAG', link: '/fr/prx/memory/rag' },
      { text: 'Lucid.so', link: '/fr/prx/memory/lucid' },
      { text: 'Recherche vectorielle', link: '/fr/prx/memory/vector-search' },
    ],
  },
  {
    text: 'Auto-evolution',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/self-evolution/' },
      { text: 'L1: Evolution memoire', link: '/fr/prx/self-evolution/l1-memory' },
      { text: 'L2: Evolution prompts', link: '/fr/prx/self-evolution/l2-prompt' },
      { text: 'L3: Evolution strategie', link: '/fr/prx/self-evolution/l3-strategy' },
      { text: 'Pipeline', link: '/fr/prx/self-evolution/pipeline' },
      { text: 'Securite', link: '/fr/prx/self-evolution/safety' },
      { text: 'Journal des decisions', link: '/fr/prx/self-evolution/decision-log' },
      { text: 'Experiences', link: '/fr/prx/self-evolution/experiments' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/config/' },
      { text: 'Reference complete', link: '/fr/prx/config/reference' },
      { text: 'Rechargement a chaud', link: '/fr/prx/config/hot-reload' },
      { text: 'Variables d\'environnement', link: '/fr/prx/config/environment' },
    ],
  },
  {
    text: 'Plugins (WASM)',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/plugins/' },
      { text: 'Architecture', link: '/fr/prx/plugins/architecture' },
      { text: 'Guide du developpeur', link: '/fr/prx/plugins/developer-guide' },
      { text: 'Fonctions hote', link: '/fr/prx/plugins/host-functions' },
      { text: 'PDK', link: '/fr/prx/plugins/pdk' },
      { text: 'Exemples', link: '/fr/prx/plugins/examples' },
      { text: 'Bus d\'evenements', link: '/fr/prx/plugins/event-bus' },
    ],
  },
  {
    text: 'Passerelle',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/gateway/' },
      { text: 'HTTP API', link: '/fr/prx/gateway/http-api' },
      { text: 'WebSocket', link: '/fr/prx/gateway/websocket' },
      { text: 'Webhooks', link: '/fr/prx/gateway/webhooks' },
      { text: 'Middleware', link: '/fr/prx/gateway/middleware' },
      { text: 'Reference API', link: '/fr/prx/gateway/api-reference' },
    ],
  },
  {
    text: 'Securite',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/security/' },
      { text: 'Moteur de politiques', link: '/fr/prx/security/policy-engine' },
      { text: 'Appairage', link: '/fr/prx/security/pairing' },
      { text: 'Bac a sable', link: '/fr/prx/security/sandbox' },
      { text: 'Stockage des secrets', link: '/fr/prx/security/secrets' },
      { text: 'Modele de menaces', link: '/fr/prx/security/threat-model' },
      { text: 'Flux d\'approbation', link: '/fr/prx/security/approval' },
      { text: 'Journal d\'audit', link: '/fr/prx/security/audit' },
    ],
  },
  {
    text: 'Routeur LLM',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/router/' },
      { text: 'Routage heuristique', link: '/fr/prx/router/heuristic' },
      { text: 'Routage KNN', link: '/fr/prx/router/knn' },
      { text: 'Automix', link: '/fr/prx/router/automix' },
    ],
  },
  {
    text: 'Moteur d\'Arbre Causal',
    collapsed: true,
    items: [
      { text: 'Apercu', link: '/fr/prx/causal-tree/' },
      { text: 'Configuration', link: '/fr/prx/causal-tree/configuration' },
    ],
  },
  {
    text: 'Planification (Xin)',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/cron/' },
      { text: 'Heartbeat', link: '/fr/prx/cron/heartbeat' },
      { text: 'Taches Cron', link: '/fr/prx/cron/tasks' },
    ],
  },
  {
    text: 'Noeuds distants',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/nodes/' },
      { text: 'Protocole d\'appairage', link: '/fr/prx/nodes/pairing' },
      { text: 'Protocole JSON-RPC', link: '/fr/prx/nodes/protocol' },
    ],
  },
  {
    text: 'Authentification',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/auth/' },
      { text: 'Flux OAuth2', link: '/fr/prx/auth/oauth2' },
      { text: 'Profils d\'authentification', link: '/fr/prx/auth/profiles' },
      { text: 'Gestion des identites', link: '/fr/prx/auth/identity' },
    ],
  },
  {
    text: 'Reference CLI',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/cli/' },
      { text: 'prx agent', link: '/fr/prx/cli/agent' },
      { text: 'prx chat', link: '/fr/prx/cli/chat' },
      { text: 'prx daemon', link: '/fr/prx/cli/daemon' },
      { text: 'prx gateway', link: '/fr/prx/cli/gateway' },
      { text: 'prx onboard', link: '/fr/prx/cli/onboard' },
      { text: 'prx channel', link: '/fr/prx/cli/channel' },
      { text: 'prx cron', link: '/fr/prx/cli/cron' },
      { text: 'prx evolution', link: '/fr/prx/cli/evolution' },
      { text: 'prx auth', link: '/fr/prx/cli/auth' },
      { text: 'prx config', link: '/fr/prx/cli/config' },
      { text: 'prx doctor', link: '/fr/prx/cli/doctor' },
      { text: 'prx service', link: '/fr/prx/cli/service' },
      { text: 'prx skills', link: '/fr/prx/cli/skills' },
    ],
  },
  {
    text: 'Observabilite',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/observability/' },
      { text: 'Prometheus', link: '/fr/prx/observability/prometheus' },
      { text: 'OpenTelemetry', link: '/fr/prx/observability/opentelemetry' },
      { text: 'Suivi des couts', link: '/fr/prx/observability/cost-tracking' },
    ],
  },
  {
    text: 'Tunnel',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/prx/tunnel/' },
      { text: 'Cloudflare Tunnel', link: '/fr/prx/tunnel/cloudflare' },
      { text: 'Tailscale Funnel', link: '/fr/prx/tunnel/tailscale' },
      { text: 'ngrok', link: '/fr/prx/tunnel/ngrok' },
    ],
  },
  {
    text: 'Depannage',
    collapsed: true,
    items: [
      { text: 'Erreurs courantes', link: '/fr/prx/troubleshooting/' },
      { text: 'Diagnostics', link: '/fr/prx/troubleshooting/diagnostics' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sd/' },
      { text: 'Installation', link: '/fr/sd/getting-started/installation' },
      { text: 'Demarrage rapide', link: '/fr/sd/getting-started/quickstart' },
    ],
  },
  {
    text: 'Analyse',
    collapsed: false,
    items: [
      { text: 'Analyse de fichiers et repertoires', link: '/fr/sd/scanning/file-scan' },
      { text: 'Analyse memoire', link: '/fr/sd/scanning/memory-scan' },
      { text: 'Detection de Rootkit', link: '/fr/sd/scanning/rootkit' },
      { text: 'Analyse de peripheriques USB', link: '/fr/sd/scanning/usb-scan' },
    ],
  },
  {
    text: 'Moteur de detection',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sd/detection/' },
      { text: 'Correspondance de hash', link: '/fr/sd/detection/hash-matching' },
      { text: 'Regles YARA', link: '/fr/sd/detection/yara-rules' },
      { text: 'Analyse heuristique', link: '/fr/sd/detection/heuristics' },
      { text: 'Types de fichiers supportes', link: '/fr/sd/detection/file-types' },
    ],
  },
  {
    text: 'Protection en temps reel',
    collapsed: true,
    items: [
      { text: 'Surveillance de fichiers', link: '/fr/sd/realtime/monitor' },
      { text: 'Daemon', link: '/fr/sd/realtime/daemon' },
      { text: 'Protection anti-ransomware', link: '/fr/sd/realtime/ransomware' },
    ],
  },
  {
    text: 'Renseignement sur les menaces',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sd/signatures/' },
      { text: 'Mise a jour des signatures', link: '/fr/sd/signatures/update' },
      { text: 'Sources de renseignement', link: '/fr/sd/signatures/sources' },
      { text: 'Importer des hashes', link: '/fr/sd/signatures/import' },
      { text: 'Regles YARA personnalisees', link: '/fr/sd/signatures/custom-rules' },
    ],
  },
  {
    text: 'Quarantaine',
    collapsed: true,
    items: [
      { text: 'Gestion de la quarantaine', link: '/fr/sd/quarantine/' },
    ],
  },
  {
    text: 'Reponse aux menaces',
    collapsed: true,
    items: [
      { text: 'Correction automatique', link: '/fr/sd/remediation/' },
    ],
  },
  {
    text: 'Alertes et planification',
    collapsed: true,
    items: [
      { text: 'Alertes Webhook', link: '/fr/sd/alerts/webhook' },
      { text: 'Alertes par e-mail', link: '/fr/sd/alerts/email' },
      { text: 'Analyses planifiees', link: '/fr/sd/alerts/schedule' },
    ],
  },
  {
    text: 'Protection reseau',
    collapsed: true,
    items: [
      { text: 'Blocage publicitaire et malware', link: '/fr/sd/network/adblock' },
      { text: 'Proxy DNS', link: '/fr/sd/network/dns-proxy' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sd/configuration/' },
      { text: 'Reference complete', link: '/fr/sd/configuration/reference' },
    ],
  },
  {
    text: 'Reference CLI',
    collapsed: true,
    items: [
      { text: 'Liste des commandes', link: '/fr/sd/cli/' },
    ],
  },
  {
    text: 'Plugins (WASM)',
    collapsed: true,
    items: [
      { text: 'Developpement de plugins', link: '/fr/sd/plugins/' },
    ],
  },
  {
    text: 'Application bureau',
    collapsed: true,
    items: [
      { text: 'Tauri GUI', link: '/fr/sd/gui/' },
    ],
  },
  {
    text: 'Depannage',
    collapsed: true,
    items: [
      { text: 'Questions frequentes', link: '/fr/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/waf/' },
      { text: 'Installation', link: '/fr/waf/getting-started/installation' },
      { text: 'Demarrage rapide', link: '/fr/waf/getting-started/quickstart' },
    ],
  },
  {
    text: 'Moteur de regles',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/waf/rules/' },
      { text: 'Syntaxe YAML', link: '/fr/waf/rules/yaml-syntax' },
      { text: 'Regles integrees', link: '/fr/waf/rules/builtin-rules' },
      { text: 'Regles personnalisees', link: '/fr/waf/rules/custom-rules' },
    ],
  },
  {
    text: 'Passerelle',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/waf/gateway/' },
      { text: 'Proxy inverse', link: '/fr/waf/gateway/reverse-proxy' },
      { text: 'SSL / TLS', link: '/fr/waf/gateway/ssl-tls' },
    ],
  },
  {
    text: 'Cluster',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/waf/cluster/' },
      { text: 'Deploiement', link: '/fr/waf/cluster/deployment' },
    ],
  },
  {
    text: 'CrowdSec',
    collapsed: true,
    items: [
      { text: 'Integration', link: '/fr/waf/crowdsec/' },
    ],
  },
  {
    text: 'Interface d\'administration',
    collapsed: true,
    items: [
      { text: 'Tableau de bord', link: '/fr/waf/admin-ui/' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/waf/configuration/' },
      { text: 'Reference complete', link: '/fr/waf/configuration/reference' },
    ],
  },
  {
    text: 'Reference CLI',
    collapsed: true,
    items: [
      { text: 'Liste des commandes', link: '/fr/waf/cli/' },
    ],
  },
  {
    text: 'Depannage',
    collapsed: true,
    items: [
      { text: 'Questions frequentes', link: '/fr/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sylvode/' },
      { text: 'Installation', link: '/fr/sylvode/getting-started/installation' },
      { text: 'Demarrage rapide', link: '/fr/sylvode/getting-started/quickstart' },
      { text: 'Migrer depuis OpenPR', link: '/fr/sylvode/getting-started/migrating-from-openpr' },
    ],
  },
  {
    text: 'Espace de travail',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sylvode/workspace/' },
      { text: 'Projets', link: '/fr/sylvode/workspace/projects' },
      { text: 'Membres', link: '/fr/sylvode/workspace/members' },
    ],
  },
  {
    text: 'Elements de travail',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sylvode/issues/' },
      { text: 'Flux de travail', link: '/fr/sylvode/issues/workflow' },
      { text: 'Sprints', link: '/fr/sylvode/issues/sprints' },
      { text: 'Etiquettes', link: '/fr/sylvode/issues/labels' },
    ],
  },
  {
    text: 'Gouvernance',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sylvode/governance/' },
      { text: 'Propositions', link: '/fr/sylvode/governance/proposals' },
      { text: 'Vote', link: '/fr/sylvode/governance/voting' },
      { text: 'Scores de confiance', link: '/fr/sylvode/governance/trust-scores' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sylvode/api/' },
      { text: 'Authentification', link: '/fr/sylvode/api/authentication' },
      { text: 'Endpoints', link: '/fr/sylvode/api/endpoints' },
    ],
  },
  {
    text: 'Serveur MCP',
    collapsed: true,
    items: [
      { text: 'Integration', link: '/fr/sylvode/mcp-server/' },
    ],
  },
  {
    text: 'Deploiement',
    collapsed: true,
    items: [
      { text: 'Docker', link: '/fr/sylvode/deployment/docker' },
      { text: 'Production', link: '/fr/sylvode/deployment/production' },
    ],
  },
  {
    text: 'Reference CLI',
    collapsed: true,
    items: [
      { text: 'Liste des commandes', link: '/fr/sylvode/cli/' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Reference', link: '/fr/sylvode/configuration/' },
    ],
  },
  {
    text: 'Depannage',
    collapsed: true,
    items: [
      { text: 'Questions frequentes', link: '/fr/sylvode/troubleshooting/' },
    ],
  },
]

const sylvodeWebhookSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sylvode-webhook/' },
      { text: 'Installation', link: '/fr/sylvode-webhook/getting-started/installation' },
      { text: 'Demarrage rapide', link: '/fr/sylvode-webhook/getting-started/quickstart' },
    ],
  },
  {
    text: 'Agents',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sylvode-webhook/agents/' },
      { text: 'Executeurs', link: '/fr/sylvode-webhook/agents/executors' },
    ],
  },
  {
    text: 'Tunnel WSS',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/sylvode-webhook/tunnel/' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Reference', link: '/fr/sylvode-webhook/configuration/' },
    ],
  },
  {
    text: 'Depannage',
    collapsed: true,
    items: [
      { text: 'Questions frequentes', link: '/fr/sylvode-webhook/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/memory/' },
      { text: 'Installation', link: '/fr/memory/getting-started/installation' },
      { text: 'Demarrage rapide', link: '/fr/memory/getting-started/quickstart' },
    ],
  },
  {
    text: 'Embeddings vectoriels',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/memory/embedding/' },
      { text: 'Modeles', link: '/fr/memory/embedding/models' },
      { text: 'Traitement par lots', link: '/fr/memory/embedding/batch-processing' },
    ],
  },
  {
    text: 'Reranking',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/memory/reranking/' },
      { text: 'Modeles', link: '/fr/memory/reranking/models' },
    ],
  },
  {
    text: 'Stockage',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/memory/storage/' },
      { text: 'SQLite', link: '/fr/memory/storage/sqlite' },
      { text: 'Recherche vectorielle', link: '/fr/memory/storage/vector-search' },
    ],
  },
  {
    text: 'Protocole MCP',
    collapsed: true,
    items: [
      { text: 'Integration', link: '/fr/memory/mcp/' },
    ],
  },
  {
    text: 'Reference API',
    collapsed: true,
    items: [
      { text: 'Rust API', link: '/fr/memory/api/' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Reference', link: '/fr/memory/configuration/' },
    ],
  },
  {
    text: 'Depannage',
    collapsed: true,
    items: [
      { text: 'Questions frequentes', link: '/fr/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/email/' },
      { text: 'Installation', link: '/fr/email/getting-started/installation' },
      { text: 'Demarrage rapide', link: '/fr/email/getting-started/quickstart' },
    ],
  },
  {
    text: 'Comptes e-mail',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/email/accounts/' },
      { text: 'IMAP', link: '/fr/email/accounts/imap' },
      { text: 'SMTP', link: '/fr/email/accounts/smtp' },
      { text: 'OAuth', link: '/fr/email/accounts/oauth' },
    ],
  },
  {
    text: 'Stockage',
    collapsed: true,
    items: [
      { text: 'SQLite', link: '/fr/email/storage/' },
    ],
  },
  {
    text: 'Plugins',
    collapsed: true,
    items: [
      { text: 'Plugins WASM', link: '/fr/email/plugins/' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Reference', link: '/fr/email/configuration/' },
    ],
  },
  {
    text: 'Depannage',
    collapsed: true,
    items: [
      { text: 'Questions frequentes', link: '/fr/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Demarrage',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/dist/' },
      { text: 'Installation', link: '/fr/dist/getting-started/installation' },
      { text: 'Demarrage rapide', link: '/fr/dist/getting-started/quickstart' },
    ],
  },
  {
    text: 'Gestion des produits',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/dist/products/' },
      { text: 'Variantes', link: '/fr/dist/products/variants' },
      { text: 'Versions', link: '/fr/dist/products/releases' },
    ],
  },
  {
    text: 'Distribution d\'applications',
    collapsed: false,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/dist/distribution/' },
      { text: 'iOS', link: '/fr/dist/distribution/ios' },
      { text: 'Android', link: '/fr/dist/distribution/android' },
      { text: 'Bureau', link: '/fr/dist/distribution/desktop' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: 'Vue d\'ensemble', link: '/fr/dist/api/' },
      { text: 'API de telechargement', link: '/fr/dist/api/upload' },
      { text: 'API d\'administration', link: '/fr/dist/api/admin' },
    ],
  },
  {
    text: 'Deploiement',
    collapsed: true,
    items: [
      { text: 'Docker', link: '/fr/dist/deployment/docker' },
      { text: 'Production', link: '/fr/dist/deployment/production' },
    ],
  },
  {
    text: 'Configuration',
    collapsed: true,
    items: [
      { text: 'Reference', link: '/fr/dist/configuration/' },
    ],
  },
  {
    text: 'Depannage',
    collapsed: true,
    items: [
      { text: 'Questions frequentes', link: '/fr/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Overview', link: '/fr/tensvode/' },
      { text: 'Installation', link: '/fr/tensvode/installation' },
      { text: 'CLI et serveur', link: '/fr/tensvode/cli-and-server' },
    ],
  },
]

const nav: DefaultTheme.NavItem[] = [
  { text: 'Sylvode', link: '/fr/sylvode/' },
  { text: 'PRX', link: '/fr/prx/' },
  { text: 'WAF', link: '/fr/waf/' },
  { text: 'SD', link: '/fr/sd/' },
  { text: 'Tensvode', link: '/fr/tensvode/' },
  { text: 'Dist', link: '/fr/dist/' },
  {
    text: 'Plus',
    items: [
      { text: 'Memory', link: '/fr/memory/' },
      { text: 'Email', link: '/fr/email/' },
      { text: 'Sylvode Runner', link: '/fr/sylvode-webhook/' },
      { text: 'sylvode.org', link: 'https://sylvode.org/' },
    ],
  },
]

export const frConfig: LocaleSpecificConfig<DefaultTheme.Config> = {
  themeConfig: {
    nav,
    sidebar: {
      '/fr/prx/': prxSidebar,
      '/fr/sd/': sdSidebar,
      '/fr/waf/': wafSidebar,
      '/fr/sylvode/': sylvodeSidebar,
      '/fr/sylvode-webhook/': sylvodeWebhookSidebar,
      '/fr/memory/': memorySidebar,
      '/fr/email/': emailSidebar,
      '/fr/tensvode/': tensvodeSidebar,
      '/fr/dist/': distSidebar,
    },
    editLink: {
      pattern: 'https://github.com/sylvode/docs/edit/main/site/:path',
      text: 'Modifier cette page sur GitHub',
    },
    lastUpdated: {
      text: 'Derniere mise a jour',
    },
    docFooter: {
      prev: 'Page precedente',
      next: 'Page suivante',
    },
    outline: {
      label: 'Sur cette page',
      level: [2, 3],
    },
  },
}
