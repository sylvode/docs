import type { DefaultTheme, LocaleSpecificConfig } from 'vitepress'

const prxSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/prx/' },
      { text: 'インストール', link: '/ja/prx/getting-started/installation' },
      { text: 'クイックスタート', link: '/ja/prx/getting-started/quickstart' },
      { text: 'オンボーディングウィザード', link: '/ja/prx/getting-started/onboarding' },
    ],
  },
  {
    text: 'チャンネル',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/prx/channels/' },
      { text: 'Telegram', link: '/ja/prx/channels/telegram' },
      { text: 'Discord', link: '/ja/prx/channels/discord' },
      { text: 'Slack', link: '/ja/prx/channels/slack' },
      { text: 'WhatsApp', link: '/ja/prx/channels/whatsapp' },
      { text: 'WhatsApp Web', link: '/ja/prx/channels/whatsapp-web' },
      { text: 'Signal', link: '/ja/prx/channels/signal' },
      { text: 'iMessage', link: '/ja/prx/channels/imessage' },
      { text: 'Matrix', link: '/ja/prx/channels/matrix' },
      { text: 'メール', link: '/ja/prx/channels/email' },
      { text: 'Lark / Feishu', link: '/ja/prx/channels/lark' },
      { text: 'DingTalk', link: '/ja/prx/channels/dingtalk' },
      { text: 'Mattermost', link: '/ja/prx/channels/mattermost' },
      { text: 'Nextcloud Talk', link: '/ja/prx/channels/nextcloud-talk' },
      { text: 'IRC', link: '/ja/prx/channels/irc' },
      { text: 'QQ', link: '/ja/prx/channels/qq' },
      { text: 'LINQ', link: '/ja/prx/channels/linq' },
      { text: 'CLI', link: '/ja/prx/channels/cli' },
    ],
  },
  {
    text: 'LLM プロバイダー',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/prx/providers/' },
      { text: 'Anthropic (Claude)', link: '/ja/prx/providers/anthropic' },
      { text: 'OpenAI', link: '/ja/prx/providers/openai' },
      { text: 'Google Gemini', link: '/ja/prx/providers/google-gemini' },
      { text: 'OpenAI Codex', link: '/ja/prx/providers/openai-codex' },
      { text: 'GitHub Copilot', link: '/ja/prx/providers/github-copilot' },
      { text: 'Ollama', link: '/ja/prx/providers/ollama' },
      { text: 'AWS Bedrock', link: '/ja/prx/providers/aws-bedrock' },
      { text: 'GLM (Zhipu)', link: '/ja/prx/providers/glm' },
      { text: 'OpenRouter', link: '/ja/prx/providers/openrouter' },
      { text: 'カスタム互換', link: '/ja/prx/providers/custom-compatible' },
    ],
  },
  {
    text: 'ツール',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/tools/' },
      { text: 'シェル実行', link: '/ja/prx/tools/shell' },
      { text: 'ファイル操作', link: '/ja/prx/tools/file-operations' },
      { text: 'メモリツール', link: '/ja/prx/tools/memory' },
      { text: 'ブラウザ', link: '/ja/prx/tools/browser' },
      { text: 'Web検索', link: '/ja/prx/tools/web-search' },
      { text: 'HTTPリクエスト', link: '/ja/prx/tools/http-request' },
      { text: 'セッションとエージェント', link: '/ja/prx/tools/sessions' },
      { text: 'Cronツール', link: '/ja/prx/tools/cron-tools' },
      { text: 'Git操作', link: '/ja/prx/tools/git' },
      { text: 'メッセージング', link: '/ja/prx/tools/messaging' },
      { text: 'リモートノード', link: '/ja/prx/tools/nodes' },
      { text: 'メディア', link: '/ja/prx/tools/media' },
      { text: 'MCP統合', link: '/ja/prx/tools/mcp' },
      { text: 'SkillForge', link: '/ja/prx/tools/skillforge' },
      { text: 'Hooks', link: '/ja/prx/tools/hooks' },
    ],
  },
  {
    text: 'エージェントランタイム',
    collapsed: true,
    items: [
      { text: 'アーキテクチャ', link: '/ja/prx/agent/runtime' },
      { text: 'エージェントループ', link: '/ja/prx/agent/loop' },
      { text: 'サブエージェント', link: '/ja/prx/agent/subagents' },
      { text: 'セッションワーカー', link: '/ja/prx/agent/session-worker' },
      { text: 'ランタイムバックエンド', link: '/ja/prx/agent/runtime-backends' },
      { text: 'マルチモーダル', link: '/ja/prx/agent/multimodal' },
    ],
  },
  {
    text: 'メモリシステム',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/memory/' },
      { text: 'Markdownバックエンド', link: '/ja/prx/memory/markdown' },
      { text: 'SQLiteバックエンド', link: '/ja/prx/memory/sqlite' },
      { text: 'PostgreSQLバックエンド', link: '/ja/prx/memory/postgres' },
      { text: 'ベクトル埋め込み', link: '/ja/prx/memory/embeddings' },
      { text: 'メモリ整理', link: '/ja/prx/memory/hygiene' },
      { text: 'RAG', link: '/ja/prx/memory/rag' },
      { text: 'Lucid.so', link: '/ja/prx/memory/lucid' },
      { text: 'ベクトル検索', link: '/ja/prx/memory/vector-search' },
    ],
  },
  {
    text: '自己進化',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/self-evolution/' },
      { text: 'L1: メモリ進化', link: '/ja/prx/self-evolution/l1-memory' },
      { text: 'L2: プロンプト進化', link: '/ja/prx/self-evolution/l2-prompt' },
      { text: 'L3: 戦略進化', link: '/ja/prx/self-evolution/l3-strategy' },
      { text: 'パイプライン', link: '/ja/prx/self-evolution/pipeline' },
      { text: '安全機構', link: '/ja/prx/self-evolution/safety' },
      { text: '決定ログ', link: '/ja/prx/self-evolution/decision-log' },
      { text: '実験システム', link: '/ja/prx/self-evolution/experiments' },
    ],
  },
  {
    text: '設定',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/config/' },
      { text: '完全リファレンス', link: '/ja/prx/config/reference' },
      { text: 'ホットリロード', link: '/ja/prx/config/hot-reload' },
      { text: '環境変数', link: '/ja/prx/config/environment' },
    ],
  },
  {
    text: 'プラグイン (WASM)',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/plugins/' },
      { text: 'アーキテクチャ', link: '/ja/prx/plugins/architecture' },
      { text: '開発ガイド', link: '/ja/prx/plugins/developer-guide' },
      { text: 'ホスト関数', link: '/ja/prx/plugins/host-functions' },
      { text: 'PDK', link: '/ja/prx/plugins/pdk' },
      { text: 'サンプル', link: '/ja/prx/plugins/examples' },
      { text: 'イベントバス', link: '/ja/prx/plugins/event-bus' },
    ],
  },
  {
    text: 'ゲートウェイ',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/gateway/' },
      { text: 'HTTP API', link: '/ja/prx/gateway/http-api' },
      { text: 'WebSocket', link: '/ja/prx/gateway/websocket' },
      { text: 'Webhooks', link: '/ja/prx/gateway/webhooks' },
      { text: 'ミドルウェア', link: '/ja/prx/gateway/middleware' },
      { text: 'APIリファレンス', link: '/ja/prx/gateway/api-reference' },
    ],
  },
  {
    text: 'セキュリティ',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/security/' },
      { text: 'ポリシーエンジン', link: '/ja/prx/security/policy-engine' },
      { text: 'ペアリング認証', link: '/ja/prx/security/pairing' },
      { text: 'サンドボックス', link: '/ja/prx/security/sandbox' },
      { text: 'シークレットストア', link: '/ja/prx/security/secrets' },
      { text: '脅威モデル', link: '/ja/prx/security/threat-model' },
      { text: '承認ワークフロー', link: '/ja/prx/security/approval' },
      { text: '監査ログ', link: '/ja/prx/security/audit' },
    ],
  },
  {
    text: 'LLMルーター',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/router/' },
      { text: 'ヒューリスティックルーティング', link: '/ja/prx/router/heuristic' },
      { text: 'KNNルーティング', link: '/ja/prx/router/knn' },
      { text: 'Automix', link: '/ja/prx/router/automix' },
    ],
  },
  {
    text: '因果ツリーエンジン',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/causal-tree/' },
      { text: '設定リファレンス', link: '/ja/prx/causal-tree/configuration' },
    ],
  },
  {
    text: 'スケジューリング (Xin)',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/cron/' },
      { text: 'ハートビート', link: '/ja/prx/cron/heartbeat' },
      { text: 'Cronタスク', link: '/ja/prx/cron/tasks' },
    ],
  },
  {
    text: 'リモートノード',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/nodes/' },
      { text: 'ペアリングプロトコル', link: '/ja/prx/nodes/pairing' },
      { text: 'JSON-RPCプロトコル', link: '/ja/prx/nodes/protocol' },
    ],
  },
  {
    text: '認証',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/auth/' },
      { text: 'OAuth2フロー', link: '/ja/prx/auth/oauth2' },
      { text: '認証プロファイル', link: '/ja/prx/auth/profiles' },
      { text: 'ID管理', link: '/ja/prx/auth/identity' },
    ],
  },
  {
    text: 'CLIリファレンス',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/cli/' },
      { text: 'prx agent', link: '/ja/prx/cli/agent' },
      { text: 'prx chat', link: '/ja/prx/cli/chat' },
      { text: 'prx daemon', link: '/ja/prx/cli/daemon' },
      { text: 'prx gateway', link: '/ja/prx/cli/gateway' },
      { text: 'prx onboard', link: '/ja/prx/cli/onboard' },
      { text: 'prx channel', link: '/ja/prx/cli/channel' },
      { text: 'prx cron', link: '/ja/prx/cli/cron' },
      { text: 'prx evolution', link: '/ja/prx/cli/evolution' },
      { text: 'prx auth', link: '/ja/prx/cli/auth' },
      { text: 'prx config', link: '/ja/prx/cli/config' },
      { text: 'prx doctor', link: '/ja/prx/cli/doctor' },
      { text: 'prx service', link: '/ja/prx/cli/service' },
      { text: 'prx skills', link: '/ja/prx/cli/skills' },
    ],
  },
  {
    text: 'オブザーバビリティ',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/observability/' },
      { text: 'Prometheus', link: '/ja/prx/observability/prometheus' },
      { text: 'OpenTelemetry', link: '/ja/prx/observability/opentelemetry' },
      { text: 'コスト追跡', link: '/ja/prx/observability/cost-tracking' },
    ],
  },
  {
    text: 'トンネル',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/prx/tunnel/' },
      { text: 'Cloudflare Tunnel', link: '/ja/prx/tunnel/cloudflare' },
      { text: 'Tailscale Funnel', link: '/ja/prx/tunnel/tailscale' },
      { text: 'ngrok', link: '/ja/prx/tunnel/ngrok' },
    ],
  },
  {
    text: 'トラブルシューティング',
    collapsed: true,
    items: [
      { text: 'よくあるエラー', link: '/ja/prx/troubleshooting/' },
      { text: '診断ツール', link: '/ja/prx/troubleshooting/diagnostics' },
    ],
  },
]

const sdSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/sd/' },
      { text: 'インストール', link: '/ja/sd/getting-started/installation' },
      { text: 'クイックスタート', link: '/ja/sd/getting-started/quickstart' },
    ],
  },
  {
    text: 'スキャン',
    collapsed: false,
    items: [
      { text: 'ファイル・ディレクトリスキャン', link: '/ja/sd/scanning/file-scan' },
      { text: 'メモリスキャン', link: '/ja/sd/scanning/memory-scan' },
      { text: 'Rootkit検出', link: '/ja/sd/scanning/rootkit' },
      { text: 'USBデバイススキャン', link: '/ja/sd/scanning/usb-scan' },
    ],
  },
  {
    text: '検出エンジン',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/sd/detection/' },
      { text: 'ハッシュマッチング', link: '/ja/sd/detection/hash-matching' },
      { text: 'YARAルール', link: '/ja/sd/detection/yara-rules' },
      { text: 'ヒューリスティック分析', link: '/ja/sd/detection/heuristics' },
      { text: '対応ファイル形式', link: '/ja/sd/detection/file-types' },
    ],
  },
  {
    text: 'リアルタイム保護',
    collapsed: true,
    items: [
      { text: 'ファイル監視', link: '/ja/sd/realtime/monitor' },
      { text: 'デーモン', link: '/ja/sd/realtime/daemon' },
      { text: 'ランサムウェア対策', link: '/ja/sd/realtime/ransomware' },
    ],
  },
  {
    text: '脅威インテリジェンス',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/sd/signatures/' },
      { text: 'シグネチャ更新', link: '/ja/sd/signatures/update' },
      { text: 'インテリジェンスソース', link: '/ja/sd/signatures/sources' },
      { text: 'ハッシュインポート', link: '/ja/sd/signatures/import' },
      { text: 'カスタムYARAルール', link: '/ja/sd/signatures/custom-rules' },
    ],
  },
  {
    text: '隔離',
    collapsed: true,
    items: [
      { text: '隔離管理', link: '/ja/sd/quarantine/' },
    ],
  },
  {
    text: '脅威対応',
    collapsed: true,
    items: [
      { text: '自動修復', link: '/ja/sd/remediation/' },
    ],
  },
  {
    text: 'アラートとスケジューリング',
    collapsed: true,
    items: [
      { text: 'Webhookアラート', link: '/ja/sd/alerts/webhook' },
      { text: 'メールアラート', link: '/ja/sd/alerts/email' },
      { text: 'スケジュールスキャン', link: '/ja/sd/alerts/schedule' },
    ],
  },
  {
    text: 'ネットワーク保護',
    collapsed: true,
    items: [
      { text: '広告・マルウェアブロック', link: '/ja/sd/network/adblock' },
      { text: 'DNSプロキシ', link: '/ja/sd/network/dns-proxy' },
    ],
  },
  {
    text: '設定',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/sd/configuration/' },
      { text: '完全リファレンス', link: '/ja/sd/configuration/reference' },
    ],
  },
  {
    text: 'CLIリファレンス',
    collapsed: true,
    items: [
      { text: 'コマンド一覧', link: '/ja/sd/cli/' },
    ],
  },
  {
    text: 'プラグイン (WASM)',
    collapsed: true,
    items: [
      { text: 'プラグイン開発', link: '/ja/sd/plugins/' },
    ],
  },
  {
    text: 'デスクトップアプリ',
    collapsed: true,
    items: [
      { text: 'Tauri GUI', link: '/ja/sd/gui/' },
    ],
  },
  {
    text: 'トラブルシューティング',
    collapsed: true,
    items: [
      { text: 'よくある問題', link: '/ja/sd/troubleshooting/' },
    ],
  },
]

const wafSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/waf/' },
      { text: 'インストール', link: '/ja/waf/getting-started/installation' },
      { text: 'クイックスタート', link: '/ja/waf/getting-started/quickstart' },
    ],
  },
  {
    text: 'ルールエンジン',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/waf/rules/' },
      { text: 'YAML構文', link: '/ja/waf/rules/yaml-syntax' },
      { text: '組み込みルール', link: '/ja/waf/rules/builtin-rules' },
      { text: 'カスタムルール', link: '/ja/waf/rules/custom-rules' },
    ],
  },
  {
    text: 'ゲートウェイ',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/waf/gateway/' },
      { text: 'リバースプロキシ', link: '/ja/waf/gateway/reverse-proxy' },
      { text: 'SSL / TLS', link: '/ja/waf/gateway/ssl-tls' },
    ],
  },
  {
    text: 'クラスター',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/waf/cluster/' },
      { text: 'デプロイメント', link: '/ja/waf/cluster/deployment' },
    ],
  },
  {
    text: 'CrowdSec',
    collapsed: true,
    items: [
      { text: '統合', link: '/ja/waf/crowdsec/' },
    ],
  },
  {
    text: '管理UI',
    collapsed: true,
    items: [
      { text: 'ダッシュボード', link: '/ja/waf/admin-ui/' },
    ],
  },
  {
    text: '設定',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/waf/configuration/' },
      { text: '完全リファレンス', link: '/ja/waf/configuration/reference' },
    ],
  },
  {
    text: 'CLIリファレンス',
    collapsed: true,
    items: [
      { text: 'コマンド一覧', link: '/ja/waf/cli/' },
    ],
  },
  {
    text: 'トラブルシューティング',
    collapsed: true,
    items: [
      { text: 'よくある問題', link: '/ja/waf/troubleshooting/' },
    ],
  },
]

const sylvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/sylvode/' },
      { text: 'インストール', link: '/ja/sylvode/getting-started/installation' },
      { text: 'クイックスタート', link: '/ja/sylvode/getting-started/quickstart' },
      { text: 'OpenPR からの移行', link: '/ja/sylvode/getting-started/migrating-from-openpr' },
    ],
  },
  {
    text: 'ワークスペース',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/sylvode/workspace/' },
      { text: 'プロジェクト', link: '/ja/sylvode/workspace/projects' },
      { text: 'メンバー', link: '/ja/sylvode/workspace/members' },
    ],
  },
  {
    text: '作業項目',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/sylvode/issues/' },
      { text: 'ワークフロー', link: '/ja/sylvode/issues/workflow' },
      { text: 'スプリント', link: '/ja/sylvode/issues/sprints' },
      { text: 'ラベル', link: '/ja/sylvode/issues/labels' },
    ],
  },
  {
    text: 'ガバナンス',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/sylvode/governance/' },
      { text: '提案', link: '/ja/sylvode/governance/proposals' },
      { text: '投票', link: '/ja/sylvode/governance/voting' },
      { text: '信頼スコア', link: '/ja/sylvode/governance/trust-scores' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/sylvode/api/' },
      { text: '認証', link: '/ja/sylvode/api/authentication' },
      { text: 'エンドポイント', link: '/ja/sylvode/api/endpoints' },
    ],
  },
  {
    text: 'MCPサーバー',
    collapsed: true,
    items: [
      { text: '統合', link: '/ja/sylvode/mcp-server/' },
    ],
  },
  {
    text: 'デプロイ',
    collapsed: true,
    items: [
      { text: 'Docker', link: '/ja/sylvode/deployment/docker' },
      { text: '本番環境', link: '/ja/sylvode/deployment/production' },
    ],
  },
  {
    text: 'CLIリファレンス',
    collapsed: true,
    items: [
      { text: 'コマンド一覧', link: '/ja/sylvode/cli/' },
    ],
  },
  {
    text: '設定',
    collapsed: true,
    items: [
      { text: 'リファレンス', link: '/ja/sylvode/configuration/' },
    ],
  },
  {
    text: 'トラブルシューティング',
    collapsed: true,
    items: [
      { text: 'よくある問題', link: '/ja/sylvode/troubleshooting/' },
    ],
  },
]

const sylvodeWebhookSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/sylvode-webhook/' },
      { text: 'インストール', link: '/ja/sylvode-webhook/getting-started/installation' },
      { text: 'クイックスタート', link: '/ja/sylvode-webhook/getting-started/quickstart' },
    ],
  },
  {
    text: 'エージェント',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/sylvode-webhook/agents/' },
      { text: 'エグゼキューター', link: '/ja/sylvode-webhook/agents/executors' },
    ],
  },
  {
    text: 'WSSトンネル',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/sylvode-webhook/tunnel/' },
    ],
  },
  {
    text: '設定',
    collapsed: true,
    items: [
      { text: 'リファレンス', link: '/ja/sylvode-webhook/configuration/' },
    ],
  },
  {
    text: 'トラブルシューティング',
    collapsed: true,
    items: [
      { text: 'よくある問題', link: '/ja/sylvode-webhook/troubleshooting/' },
    ],
  },
]

const memorySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/memory/' },
      { text: 'インストール', link: '/ja/memory/getting-started/installation' },
      { text: 'クイックスタート', link: '/ja/memory/getting-started/quickstart' },
    ],
  },
  {
    text: 'ベクトル埋め込み',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/memory/embedding/' },
      { text: 'モデル', link: '/ja/memory/embedding/models' },
      { text: 'バッチ処理', link: '/ja/memory/embedding/batch-processing' },
    ],
  },
  {
    text: 'リランキング',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/memory/reranking/' },
      { text: 'モデル', link: '/ja/memory/reranking/models' },
    ],
  },
  {
    text: 'ストレージ',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/memory/storage/' },
      { text: 'SQLite', link: '/ja/memory/storage/sqlite' },
      { text: 'ベクトル検索', link: '/ja/memory/storage/vector-search' },
    ],
  },
  {
    text: 'MCPプロトコル',
    collapsed: true,
    items: [
      { text: '統合', link: '/ja/memory/mcp/' },
    ],
  },
  {
    text: 'APIリファレンス',
    collapsed: true,
    items: [
      { text: 'Rust API', link: '/ja/memory/api/' },
    ],
  },
  {
    text: '設定',
    collapsed: true,
    items: [
      { text: 'リファレンス', link: '/ja/memory/configuration/' },
    ],
  },
  {
    text: 'トラブルシューティング',
    collapsed: true,
    items: [
      { text: 'よくある問題', link: '/ja/memory/troubleshooting/' },
    ],
  },
]

const emailSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/email/' },
      { text: 'インストール', link: '/ja/email/getting-started/installation' },
      { text: 'クイックスタート', link: '/ja/email/getting-started/quickstart' },
    ],
  },
  {
    text: 'メールアカウント',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/email/accounts/' },
      { text: 'IMAP', link: '/ja/email/accounts/imap' },
      { text: 'SMTP', link: '/ja/email/accounts/smtp' },
      { text: 'OAuth', link: '/ja/email/accounts/oauth' },
    ],
  },
  {
    text: 'ストレージ',
    collapsed: true,
    items: [
      { text: 'SQLite', link: '/ja/email/storage/' },
    ],
  },
  {
    text: 'プラグイン',
    collapsed: true,
    items: [
      { text: 'WASMプラグイン', link: '/ja/email/plugins/' },
    ],
  },
  {
    text: '設定',
    collapsed: true,
    items: [
      { text: 'リファレンス', link: '/ja/email/configuration/' },
    ],
  },
  {
    text: 'トラブルシューティング',
    collapsed: true,
    items: [
      { text: 'よくある問題', link: '/ja/email/troubleshooting/' },
    ],
  },
]

const distSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'はじめに',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/dist/' },
      { text: 'インストール', link: '/ja/dist/getting-started/installation' },
      { text: 'クイックスタート', link: '/ja/dist/getting-started/quickstart' },
    ],
  },
  {
    text: 'プロダクト管理',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/dist/products/' },
      { text: 'バリアント', link: '/ja/dist/products/variants' },
      { text: 'リリース', link: '/ja/dist/products/releases' },
    ],
  },
  {
    text: 'アプリ配布',
    collapsed: false,
    items: [
      { text: '概要', link: '/ja/dist/distribution/' },
      { text: 'iOS', link: '/ja/dist/distribution/ios' },
      { text: 'Android', link: '/ja/dist/distribution/android' },
      { text: 'デスクトップ', link: '/ja/dist/distribution/desktop' },
    ],
  },
  {
    text: 'API',
    collapsed: true,
    items: [
      { text: '概要', link: '/ja/dist/api/' },
      { text: 'アップロードAPI', link: '/ja/dist/api/upload' },
      { text: '管理API', link: '/ja/dist/api/admin' },
    ],
  },
  {
    text: 'デプロイ',
    collapsed: true,
    items: [
      { text: 'Docker', link: '/ja/dist/deployment/docker' },
      { text: '本番環境', link: '/ja/dist/deployment/production' },
    ],
  },
  {
    text: '設定',
    collapsed: true,
    items: [
      { text: 'リファレンス', link: '/ja/dist/configuration/' },
    ],
  },
  {
    text: 'トラブルシューティング',
    collapsed: true,
    items: [
      { text: 'よくある問題', link: '/ja/dist/troubleshooting/' },
    ],
  },
]

const tensvodeSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Tensvode',
    collapsed: false,
    items: [
      { text: 'Overview', link: '/ja/tensvode/' },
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
      { text: 'Sylvode Runner', link: '/ja/sylvode-webhook/' },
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
      '/ja/sylvode-webhook/': sylvodeWebhookSidebar,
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
