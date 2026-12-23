<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()

type LangKey = 'zh' | 'ja' | 'ko' | 'es' | 'fr' | 'de' | 'ar' | 'ru' | 'ka' | 'en'

const langMap: Record<string, LangKey> = {
  'zh-CN': 'zh',
  'ja-JP': 'ja',
  'ko-KR': 'ko',
  'es-ES': 'es',
  'fr-FR': 'fr',
  'de-DE': 'de',
  'ar-SA': 'ar',
  'ru-RU': 'ru',
  'ka-GE': 'ka',
}

const currentLang = computed<LangKey>(() => langMap[lang.value] ?? 'en')

function t(translations: Record<LangKey, string>): string {
  return translations[currentLang.value] ?? translations.en
}

const prefixMap: Record<LangKey, string> = {
  en: '/en', zh: '/zh', ja: '/ja', ko: '/ko', es: '/es',
  fr: '/fr', de: '/de', ar: '/ar', ru: '/ru', ka: '/ka',
}

const mainSiteUrl = computed(() => {
  if (currentLang.value === 'zh') return 'https://sylvode.org/zh/'
  if (currentLang.value === 'ka') return 'https://sylvode.org/ka/'
  return 'https://sylvode.org/'
})

const products = computed(() => {
  const prefix = prefixMap[currentLang.value]

  return [
    {
      name: 'Sylvode',
      tagline: t({
        en: 'Collaborative Governance & Low-Code', zh: '协作治理与低代码平台', ja: 'プロジェクトガバナンス',
        ko: '프로젝트 거버넌스', es: 'Gobernanza y formularios', fr: 'Gouvernance de projet',
        de: 'Projekt-Governance', ar: 'حوكمة المشاريع', ru: 'Управление проектами',
        ka: 'პროექტის მმართველობა',
      }),
      description: t({
        en: 'Project governance, Universal Forms, collaborative Flow pages, sandboxed WASM plugins, and native MCP & CLI for named AI agents.',
        zh: '集提案投票治理、通用表单、协作文档、WASM 沙箱插件及原生 MCP / CLI 于一体的协作平台。',
        ja: '提案・投票ガバナンス、汎用フォーム、協業ドキュメント、WASMプラグイン、MCP/CLIを備えた協業プラットフォーム。',
        ko: '제안·투표 거버넌스, 범용 폼, 협업 페이지, WASM 플러그인, MCP/CLI를 갖춘 협업 플랫폼.',
        es: 'Gobernanza de proyectos, formularios universales, paginas colaborativas, plugins WASM y MCP/CLI nativos.',
        fr: 'Gouvernance de projet, formulaires universels, pages collaboratives, plugins WASM et MCP/CLI natifs.',
        de: 'Projekt-Governance, universelle Formulare, kollaborative Seiten, WASM-Plugins sowie natives MCP & CLI.',
        ar: 'حوكمة المشاريع والنماذج الشاملة والصفحات التعاونية وإضافات WASM مع دعم MCP و CLI.',
        ru: 'Управление проектами, универсальные формы, совместные страницы, WASM-плагины и нативные MCP и CLI.',
        ka: 'პროექტების მართვა, უნივერსალური ფორმები, ერთობლივი გვერდები, WASM პლაგინები და MCP/CLI.',
      }),
      status: 'Beta',
      statusClass: 'beta',
      docsLink: `${prefix}/sylvode/`,
      repoLink: 'https://github.com/sylvode/sylvode',
      highlights: t({
        en: 'Governance,Universal Forms,Flow,MCP & WASM',
        zh: '治理中心,通用表单,Flow 协作,MCP 与 WASM',
        ja: 'ガバナンス,汎用フォーム,Flow,MCP & WASM',
        ko: '거버넌스,범용 폼,Flow,MCP & WASM',
        es: 'Gobernanza,Formularios,Flow,MCP y WASM',
        fr: 'Gouvernance,Formulaires,Flow,MCP et WASM',
        de: 'Governance,Formulare,Flow,MCP & WASM',
        ar: 'الحوكمة,النماذج,Flow,MCP و WASM',
        ru: 'Управление,Формы,Flow,MCP и WASM',
        ka: 'მმართველობა,ფორმები,Flow,MCP და WASM',
      }).split(','),
    },
    {
      name: 'PRX',
      tagline: t({
        en: 'AI Agent Runtime', zh: '独立 AI 智能体运行时', ja: 'AIエージェントランタイム',
        ko: 'AI 에이전트 런타임', es: 'Runtime de agentes IA', fr: 'Runtime d\'agents IA',
        de: 'KI-Agenten-Runtime', ar: 'بيئة تشغيل وكلاء الذكاء الاصطناعي', ru: 'Среда выполнения AI-агентов',
        ka: 'AI აგენტის გაშვების გარემო',
      }),
      description: t({
        en: 'Independent Rust AI agent runtime connecting cloud LLMs and local Tensvode models to messaging channels including Ramflux E2EE, 1M-context deferred tools, MCP servers, and WASM plugins.',
        zh: '用 Rust 编写的独立 AI 智能体运行时，支持云端 LLM 与本地 Tensvode 模型、含 Ramflux 端到端加密在内的多消息渠道、1M 上下文延迟工具加载、MCP 与 WASM 插件。',
        ja: 'クラウドLLMやローカルTensvodeモデルをRamflux E2EEを含むメッセージングチャネル、1Mコンテキスト遅延ツール読み込み、MCPサーバー、WASMプラグインに接続する独立AIエージェントランタイム。',
        ko: '클라우드 LLM과 로컬 Tensvode 모델을 Ramflux E2EE 포함 메시징 채널, 1M 컨텍스트 지연 도구 로딩, MCP 서버, WASM 플러그인에 연결하는 독립 AI 에이전트 런타임.',
        es: 'Runtime independiente de agentes IA en Rust que conecta LLMs y modelos locales Tensvode con canales incluido Ramflux E2EE, carga diferida de herramientas en contexto 1M, MCP y plugins WASM.',
        fr: 'Runtime independant d\'agents IA en Rust reliant LLMs et modeles locaux Tensvode aux canaux dont Ramflux E2EE, au chargement differe d\'outils sur contexte 1M, MCP et plugins WASM.',
        de: 'Unabhangige KI-Agenten-Runtime in Rust fur Cloud-LLMs, lokale Tensvode-Modelle, Messaging-Kanale inkl. Ramflux E2EE, 1M-Kontext-Tool-Deferral, MCP und WASM-Plugins.',
        ar: 'بيئة تشغيل مستقلة لوكلاء الذكاء الاصطناعي بلغة Rust تربط نماذج اللغة و Tensvode المحلي بالقنوات بما فيها Ramflux E2EE وتحميل الأدوات المؤجل بسياق 1M و MCP وإضافات WASM.',
        ru: 'Независимая среда выполнения AI-агентов на Rust, соединяющая LLM и локальные модели Tensvode с каналами (включая Ramflux E2EE), отложенной загрузкой инструментов на контексте 1M, MCP и WASM-плагинами.',
        ka: 'დამოუკიდებელი AI აგენტის გაშვების გარემო Rust-ზე, რომელიც ღრუბლოვან LLM-ებსა და ლოკალურ Tensvode-ს აკავშირებს Ramflux E2EE არხთან, 1M კონტექსტის ინსტრუმენტებთან, MCP-თან და WASM პლაგინებთან.',
      }),
      status: 'Stable',
      statusClass: 'stable',
      docsLink: `${prefix}/prx/`,
      repoLink: 'https://github.com/sylvode/prx',
      highlights: t({
        en: 'Ramflux E2EE & Channels,Tensvode Local Provider,1M Deferred Tools,MCP & WASM',
        zh: '多渠道与 Ramflux E2EE,Tensvode 本地推理,1M 延迟工具加载,MCP 与 WASM',
        ja: 'Ramflux E2EE・多チャンネル,Tensvodeローカル対応,1M遅延ツール読込,MCP & WASM',
        ko: 'Ramflux E2EE 및 채널,Tensvode 로컬 프로바이더,1M 지연 도구 로딩,MCP & WASM',
        es: 'Canales y Ramflux E2EE,Proveedor local Tensvode,Herramientas 1M,MCP y WASM',
        fr: 'Canaux & Ramflux E2EE,Fournisseur local Tensvode,Outils 1M differes,MCP & WASM',
        de: 'Kanale & Ramflux E2EE,Tensvode Lokal-Provider,1M Tool-Deferral,MCP & WASM',
        ar: 'القنوات و Ramflux E2EE,مزود Tensvode المحلي,أدوات مؤجلة 1M,MCP و WASM',
        ru: 'Каналы и Ramflux E2EE,Локальный Tensvode,Инструменты 1M,MCP и WASM',
        ka: 'არხები და Ramflux E2EE,Tensvode ლოკალური,1M ინსტრუმენტები,MCP და WASM',
      }).split(','),
    },
    {
      name: 'Tensvode',
      tagline: t({
        en: 'Local Model Inference & Post-Training', zh: '本地模型推理与微调引擎', ja: 'ローカルモデル推論・微調整',
        ko: '로컬 모델 추론 및 미세 조정', es: 'Inferencia y ajuste local de modelos', fr: 'Inference et ajustement local',
        de: 'Lokale Modellinferenz & Feintuning', ar: 'تشغيل النماذج وضبطها محليًا', ru: 'Локальный инференс и дообучение',
        ka: 'მოდელების ლოკალური გაშვება და მორგება',
      }),
      description: t({
        en: 'Rust inference and post-training engine (v0.6.5) with a 1M-token context baseline, TVQPACK v5 quantization, JEV-v2 /v1/decisions and /v1/forecasts endpoints, OpenAI/Anthropic serving, and tv-train post-training.',
        zh: '基于 Rust 的本地模型推理与后训练引擎（v0.6.5）：支持 1M 上下文基线、TVQPACK v5 量化、JEV-v2 /v1/decisions 与 /v1/forecasts 接口、兼容 API 服务与 tv-train 后训练。',
        ja: 'Rust製ローカル推論・事後学習エンジン（v0.6.5）。1Mコンテキスト基盤、TVQPACK v5量子化、JEV-v2 /v1/decisions・/v1/forecasts、APIサービング、tv-train事後学習に対応。',
        ko: 'Rust 기반 로컬 추론 및 사후 학습 엔진(v0.6.5): 1M 컨텍스트 기준, TVQPACK v5 양자화, JEV-v2 /v1/decisions 및 /v1/forecasts, API 서빙과 tv-train 지원.',
        es: 'Motor en Rust para inferencia y post-entrenamiento (v0.6.5) con contexto base de 1M, cuantizacion TVQPACK v5, endpoints JEV-v2 /v1/decisions y /v1/forecasts, y tv-train.',
        fr: 'Moteur Rust d\'inference et post-entrainement (v0.6.5) avec contexte de base 1M, quantification TVQPACK v5, endpoints JEV-v2 /v1/decisions et /v1/forecasts, et tv-train.',
        de: 'Rust-Engine fur Inferenz und Post-Training (v0.6.5) mit 1M-Kontext-Baseline, TVQPACK v5 Quantisierung, JEV-v2 /v1/decisions & /v1/forecasts sowie tv-train.',
        ar: 'محرك Rust للاستدلال وما بعد التدريب (v0.6.5) بسياق أساسي 1M وتكميم TVQPACK v5 ونقاط JEV-v2 /v1/decisions و /v1/forecasts و tv-train.',
        ru: 'Движок на Rust для инференса и дообучения (v0.6.5) с базовым контекстом 1M, квантизацией TVQPACK v5, эндпоинтами JEV-v2 /v1/decisions и /v1/forecasts и tv-train.',
        ka: 'Rust-ის ინფერენსისა და შემდგომი სწავლების ძრავა (v0.6.5) 1M კონტექსტის ბაზით, TVQPACK v5 კვანტიზაციით, JEV-v2 /v1/decisions და /v1/forecasts API-ით და tv-train-ით.',
      }),
      status: 'Beta',
      statusClass: 'beta',
      docsLink: `${prefix}/tensvode/`,
      repoLink: 'https://github.com/sylvode/tensvode',
      highlights: t({
        en: '1M Context Baseline,JEV-v2 Decisions & Forecasts,TVQPACK v5,tv & tv-train',
        zh: '1M 上下文基线,JEV-v2 决策与预测,TVQPACK v5,tv 与 tv-train',
        ja: '1Mコンテキスト基盤,JEV-v2 意思決定・予測,TVQPACK v5,tv & tv-train',
        ko: '1M 컨텍스트 기준,JEV-v2 결정·예측,TVQPACK v5,tv & tv-train',
        es: 'Contexto base 1M,JEV-v2 Decisiones y Pronosticos,TVQPACK v5,tv y tv-train',
        fr: 'Contexte 1M,JEV-v2 Decisions & Previsions,TVQPACK v5,tv & tv-train',
        de: '1M-Kontext-Baseline,JEV-v2 Decisions & Forecasts,TVQPACK v5,tv & tv-train',
        ar: 'سياق 1M أساسي,JEV-v2 قرارات وتوقعات,TVQPACK v5,tv و tv-train',
        ru: 'Контекст 1M,JEV-v2 Решения и прогнозы,TVQPACK v5,tv и tv-train',
        ka: '1M კონტექსტი,JEV-v2 გადაწყვეტილებები,TVQPACK v5,tv და tv-train',
      }).split(','),
    },
    {
      name: 'WAF',
      tagline: t({
        en: 'Web Application Firewall', zh: 'Web 应用防火墙', ja: 'Webアプリケーションファイアウォール',
        ko: '웹 애플리케이션 방화벽', es: 'Firewall de aplicaciones web', fr: 'Pare-feu applicatif web',
        de: 'Web Application Firewall', ar: 'جدار حماية تطبيقات الويب', ru: 'Файрвол веб-приложений',
        ka: 'ვებაპლიკაციის ფაირვოლი',
      }),
      description: t({
        en: 'Pingora-based WAF proxy with multi-phase detection, Rhai scripting, OWASP CRS & ModSecurity rules, CrowdSec, WASM plugins, and hot reload.',
        zh: '基于 Pingora 的 Web 应用防火墙代理，支持多阶段检测、Rhai 脚本、OWASP CRS 与 ModSecurity 规则、CrowdSec、WASM 插件与热重载。',
        ja: 'PingoraベースのWAFプロキシ。多段階検出、Rhaiスクリプト、OWASP CRS/ModSecurityルール、CrowdSec、WASMプラグイン、ホットリロードに対応。',
        ko: 'Pingora 기반 WAF 프록시: 다단계 탐지, Rhai 스크립팅, OWASP CRS/ModSecurity 규칙, CrowdSec, WASM 플러그인 및 핫 리로드.',
        es: 'Proxy WAF basado en Pingora con deteccion multifase, Rhai, reglas OWASP CRS y ModSecurity, CrowdSec, plugins WASM y recarga en caliente.',
        fr: 'Proxy WAF base sur Pingora avec detection multiphase, Rhai, regles OWASP CRS et ModSecurity, CrowdSec, plugins WASM et rechargement a chaud.',
        de: 'Pingora-basierter WAF-Proxy mit mehrstufiger Erkennung, Rhai, OWASP CRS & ModSecurity, CrowdSec, WASM-Plugins und Hot-Reload.',
        ar: 'وكيل WAF مبني على Pingora مع كشف متعدد المراحل و Rhai وقواعد OWASP CRS و ModSecurity و CrowdSec وإضافات WASM.',
        ru: 'WAF-прокси на базе Pingora с многофазным обнаружением, Rhai, правилами OWASP CRS и ModSecurity, CrowdSec и WASM-плагинами.',
        ka: 'Pingora-ზე აგებული WAF პროქსი მრავალფაზიანი აღმოჩენით, Rhai სკრიპტებით, OWASP CRS/ModSecurity წესებითა და WASM პლაგინებით.',
      }),
      status: 'Beta',
      statusClass: 'beta',
      docsLink: `${prefix}/waf/`,
      repoLink: 'https://github.com/sylvode/waf',
      highlights: t({
        en: 'Pingora Proxy,OWASP CRS,Rhai & WASM,Hot Reload',
        zh: 'Pingora 代理,OWASP CRS,Rhai 与 WASM,规则热重载',
        ja: 'Pingoraプロキシ,OWASP CRS,Rhai & WASM,ホットリロード',
        ko: 'Pingora 프록시,OWASP CRS,Rhai & WASM,핫 리로드',
        es: 'Proxy Pingora,OWASP CRS,Rhai y WASM,Hot Reload',
        fr: 'Proxy Pingora,OWASP CRS,Rhai et WASM,Rechargement',
        de: 'Pingora-Proxy,OWASP CRS,Rhai & WASM,Hot Reload',
        ar: 'وكيل Pingora,OWASP CRS,Rhai و WASM,تحميل مباشر',
        ru: 'Прокси Pingora,OWASP CRS,Rhai и WASM,Горячая перезагрузка',
        ka: 'Pingora პროქსი,OWASP CRS,Rhai და WASM,ცხელი გადატვირთვა',
      }).split(','),
    },
    {
      name: 'SD',
      tagline: t({
        en: 'Host Threat Detection Engine', zh: '主机威胁检测引擎', ja: 'ホスト脅威検出エンジン',
        ko: '호스트 위협 탐지 엔진', es: 'Motor de deteccion en hosts', fr: 'Moteur de detection hote',
        de: 'Host-Bedrohungserkennung', ar: 'محرك كشف التهديدات على الأجهزة', ru: 'Движок защиты хостов',
        ka: 'ჰოსტის საფრთხის აღმოჩენა',
      }),
      description: t({
        en: 'Cross-platform malware scanner combining hash signatures, YARA rules, heuristics, static AI model inspection (sd model scan), real-time monitoring, quarantine, CLI, and terminal UI (sd tui).',
        zh: '跨平台反恶意软件引擎，融合哈希特征、YARA 规则、启发式检测、静态 AI 模型检查（sd model scan）、实时监控、隔离、CLI 与终端界面（sd tui）。',
        ja: 'ハッシュシグネチャ、YARAルール、ヒューリスティック、静的AIモデル検査（sd model scan）、リアルタイム監視、隔離、CLI、ターミナルUI（sd tui）を備えたマルウェアスキャナー。',
        ko: '해시 서명, YARA 규칙, 휴리스틱, 정적 AI 모델 검사(sd model scan), 실시간 모니터링, 격리, CLI 및 터미널 UI(sd tui)를 결합한 맬웨어 스캐너.',
        es: 'Escaner de malware multiplataforma con firmas hash, reglas YARA, heuristica, inspeccion de modelos IA (sd model scan), monitoreo en tiempo real, cuarentena, CLI e interfaz de terminal (sd tui).',
        fr: 'Scanner de malware multiplateforme combinant signatures hash, regles YARA, heuristique, inspection de modeles IA (sd model scan), surveillance temps reel, quarantaine, CLI et interface terminal (sd tui).',
        de: 'Plattformubergreifender Malware-Scanner mit Hash-Signaturen, YARA-Regeln, Heuristik, statischer KI-Modellprufung (sd model scan), Echtzeituberwachung, Quarantane, CLI und Terminal-UI (sd tui).',
        ar: 'ماسح برمجيات خبيثة متعدد المنصات يجمع بين توقيعات الهاش وقواعد YARA والتحليل الاستكشافي وفحص نماذج الذكاء الاصطناعي (sd model scan) والمراقبة الفورية وواجهة الطرفية (sd tui).',
        ru: 'Кроссплатформенный антивирусный движок с хэш-сигнатурами, правилами YARA, эвристикой, проверкой AI-моделей (sd model scan), мониторингом, карантином, CLI и терминальным интерфейсом (sd tui).',
        ka: 'მავნე პროგრამების სკანერი ჰეშ-სიგნატურებით, YARA წესებით, ევრისტიკით, AI მოდელების სკანირებით (sd model scan), მონიტორინგით, კარანტინით, CLI-ითა და ტერმინალის UI-ით (sd tui).',
      }),
      status: 'Beta',
      statusClass: 'beta',
      docsLink: `${prefix}/sd/`,
      repoLink: 'https://github.com/sylvode/sd',
      highlights: t({
        en: 'YARA & Heuristics,sd model scan,sd tui,Real-time Monitor',
        zh: 'YARA 与启发式,sd model scan,sd tui 终端界面,实时监控',
        ja: 'YARA・ヒューリスティック,sd model scan,sd tui,リアルタイム監視',
        ko: 'YARA·휴리스틱,sd model scan,sd tui,실시간 모니터',
        es: 'YARA y Heuristica,sd model scan,sd tui,Tiempo real',
        fr: 'YARA & Heuristique,sd model scan,sd tui,Temps reel',
        de: 'YARA & Heuristik,sd model scan,sd tui,Echtzeit',
        ar: 'YARA والتحليل الاستكشافي,sd model scan,sd tui,مراقبة فورية',
        ru: 'YARA и эвристика,sd model scan,sd tui,Мониторинг',
        ka: 'YARA და ევრისტიკა,sd model scan,sd tui,მონიტორინგი',
      }).split(','),
    },
    {
      name: 'Dist',
      tagline: t({
        en: 'App Distribution Platform', zh: '自托管应用分发平台', ja: 'アプリ配布プラットフォーム',
        ko: '앱 배포 플랫폼', es: 'Plataforma de distribucion de apps', fr: 'Plateforme de distribution d\'apps',
        de: 'App-Verteilungsplattform', ar: 'منصة توزيع التطبيقات', ru: 'Платформа дистрибуции приложений',
        ka: 'აპლიკაციების გავრცელების პლატფორმა',
      }),
      description: t({
        en: 'Self-hosted distribution for iOS OTA, Android APK, macOS, Windows, and Linux builds with QR install pages in a single binary.',
        zh: '自托管应用构建分发平台，支持 iOS OTA、Android APK 及桌面端构建，单二进制自带二维码安装页与管理面板。',
        ja: 'iOS OTA、Android APK、デスクトップ向けビルドのセルフホスト配布プラットフォーム。単一バイナリでQRインストールページを提供。',
        ko: 'iOS OTA, Android APK 및 데스크톱 빌드를 위한 자체 호스팅 배포 플랫폼. 단일 바이너리와 QR 설치 페이지 제공.',
        es: 'Distribucion auto-hospedada para iOS OTA, Android APK y escritorio con paginas QR en un unico binario.',
        fr: 'Distribution auto-hebergee pour iOS OTA, Android APK et bureau avec pages QR dans un seul binaire.',
        de: 'Selbst-gehostete Verteilung fur iOS OTA, Android APK und Desktop-Builds mit QR-Installationsseiten in einer Binardatei.',
        ar: 'منصة توزيع ذاتية الاستضافة لبناءات iOS OTA و Android APK وسطح المكتب مع صفحات QR في ملف تنفيذي واحد.',
        ru: 'Самохостинговая дистрибуция сборок iOS OTA, Android APK и десктопа с QR-страницами в одном бинарном файле.',
        ka: 'თვით-ჰოსტინგის გავრცელება iOS OTA, Android APK და დესკტოპ ბილდებისთვის QR გვერდებით ერთ შესრულებად ფაილში.',
      }),
      status: 'Beta',
      statusClass: 'beta',
      docsLink: `${prefix}/dist/`,
      repoLink: 'https://github.com/sylvode/dist',
      highlights: t({
        en: 'iOS OTA,Android APK,Desktop Builds,Single Binary',
        zh: 'iOS OTA,Android APK,桌面端分发,单二进制',
        ja: 'iOS OTA,Android APK,デスクトップ,単一バイナリ',
        ko: 'iOS OTA,Android APK,데스크톱,단일 바이너리',
        es: 'iOS OTA,Android APK,Escritorio,Binario unico',
        fr: 'iOS OTA,Android APK,Bureau,Binaire unique',
        de: 'iOS OTA,Android APK,Desktop,Einzeldatei',
        ar: 'iOS OTA,Android APK,سطح المكتب,ملف واحد',
        ru: 'iOS OTA,Android APK,Десктоп,Один бинарник',
        ka: 'iOS OTA,Android APK,დესკტოპი,ერთი ფაილი',
      }).split(','),
    },
  ]
})

const ecosystemItems = computed(() => {
  const prefix = prefixMap[currentLang.value]

  return [
    {
      name: 'Memory',
      badge: 'Docs',
      external: false,
      href: `${prefix}/memory/`,
      description: t({
        en: 'Local-first MCP memory daemon (prx-memoryd) with hybrid vector and full-text retrieval.',
        zh: '本地优先的 MCP 记忆守护进程（prx-memoryd），支持混合向量与全文检索。',
        ja: 'ハイブリッドベクトル・全文検索を備えたローカルファーストMCPメモリ（prx-memoryd）。',
        ko: '하이브리드 벡터 및 전문 검색을 지원하는 로컬 우선 MCP 메모리 데몬(prx-memoryd).',
        es: 'Demonio de memoria MCP local-first (prx-memoryd) con busqueda vectorial y de texto completo.',
        fr: 'Demon memoire MCP local-first (prx-memoryd) avec recherche vectorielle et plein texte.',
        de: 'Local-first MCP-Speicherdaemon (prx-memoryd) mit Vektor- und Volltextsuche.',
        ar: 'ذاكرة MCP محلية أولاً (prx-memoryd) مع بحث متجهي ونصي كامل.',
        ru: 'Локальный MCP-демон памяти (prx-memoryd) с векторным и полнотекстовым поиском.',
        ka: 'ლოკალური MCP მეხსიერების სერვისი (prx-memoryd) ვექტორული და ტექსტური ძიებით.',
      }),
    },
    {
      name: 'Email',
      badge: 'Docs',
      external: false,
      href: `${prefix}/email/`,
      description: t({
        en: 'Rust email engine and WASM plugin for IMAP/SMTP accounts and OAuth authentication.',
        zh: '基于 Rust 的邮件引擎与 WASM 插件，支持 IMAP/SMTP 账户与 OAuth 认证。',
        ja: 'IMAP/SMTPアカウントとOAuth認証に対応するRustメールエンジン・WASMプラグイン。',
        ko: 'IMAP/SMTP 계정 및 OAuth 인증을 지원하는 Rust 이메일 엔진과 WASM 플러그인.',
        es: 'Motor de correo en Rust y plugin WASM para cuentas IMAP/SMTP y autenticacion OAuth.',
        fr: 'Moteur e-mail Rust et plugin WASM pour comptes IMAP/SMTP et authentification OAuth.',
        de: 'Rust-E-Mail-Engine und WASM-Plugin fur IMAP/SMTP-Konten und OAuth.',
        ar: 'محرك بريد Rust وإضافة WASM لحسابات IMAP/SMTP ومصادقة OAuth.',
        ru: 'Почтовый движок на Rust и WASM-плагин для IMAP/SMTP и OAuth.',
        ka: 'Rust ელფოსტის ძრავა და WASM პლაგინი IMAP/SMTP და OAuth მხარდაჭერით.',
      }),
    },
    {
      name: 'Voice',
      badge: 'GitHub',
      external: true,
      href: 'https://github.com/sylvode/voice',
      description: t({
        en: 'Real-time Rust voice orchestration engine with REST, gRPC, and WebSocket APIs.',
        zh: '基于 Rust 的实时语音编排引擎，提供 REST、gRPC 与 WebSocket 接口。',
        ja: 'REST・gRPC・WebSocket APIを備えたRust製リアルタイム音声オーケストレーション。',
        ko: 'REST, gRPC, WebSocket API를 제공하는 Rust 실시간 음성 오케스트레이션 엔진.',
        es: 'Motor de orquestacion de voz en tiempo real en Rust con APIs REST, gRPC y WebSocket.',
        fr: 'Moteur d\'orchestration vocale temps reel en Rust avec API REST, gRPC et WebSocket.',
        de: 'Echtzeit-Sprachorchestrierung in Rust mit REST-, gRPC- und WebSocket-APIs.',
        ar: 'محرك تنسيق صوتي فوري بلغة Rust بواجهات REST و gRPC و WebSocket.',
        ru: 'Движок голосовой оркестрации на Rust с REST, gRPC и WebSocket API.',
        ka: 'რეალურ დროში ხმოვანი ორკესტრაციის ძრავა Rust-ზე REST, gRPC და WebSocket API-ით.',
      }),
    },
    {
      name: 'Voice Realtime',
      badge: 'GitHub',
      external: true,
      href: 'https://github.com/sylvode/voice-realtime',
      description: t({
        en: 'Browser WASM and PRX signaling plugin for low-latency realtime voice sessions.',
        zh: '面向低延迟实时语音会话的浏览器 WASM 与 PRX 信令插件。',
        ja: '低遅延リアルタイム音声セッション向けのブラウザWASM・PRXシグナリングプラグイン。',
        ko: '저지연 실시간 음성 세션을 위한 브라우저 WASM 및 PRX 시그널링 플러그인.',
        es: 'WASM para navegador y plugin de senalizacion PRX para sesiones de voz en tiempo real.',
        fr: 'WASM navigateur et plugin de signalisation PRX pour sessions vocales temps reel.',
        de: 'Browser-WASM und PRX-Signaling-Plugin fur Echtzeit-Sprachsitzungen.',
        ar: 'إضافة WASM للمتصفح وإشارات PRX لجلسات الصوت الفوري.',
        ru: 'Браузерный WASM и сигнальный плагин PRX для голосовых сессий в реальном времени.',
        ka: 'ბრაუზერის WASM და PRX სიგნალინგის პლაგინი რეალურ დროში ხმოვანი სესიებისთვის.',
      }),
    },
    {
      name: 'Plugins',
      badge: 'Registry',
      external: true,
      href: 'https://github.com/sylvode/plugins',
      description: t({
        en: 'Official Sylvode public plugin index for signed, verifiable workspace packages.',
        zh: 'Sylvode 官方公开插件索引，提供经过签名校验的工作区扩展包。',
        ja: '署名検証済みワークスペースパッケージ向けのSylvode公式プラグインインデックス。',
        ko: '서명 검증된 워크스페이스 패키지를 위한 Sylvode 공식 플러그인 인덱스.',
        es: 'Indice oficial publico de plugins de Sylvode para paquetes verificados y firmados.',
        fr: 'Index public officiel des plugins Sylvode pour paquets signes et verifies.',
        de: 'Offizieller offentlicher Sylvode-Plugin-Index fur signierte, prufbare Pakete.',
        ar: 'فهرس إضافات Sylvode الرسمي للحزم الموقعة والقابلة للتحقق.',
        ru: 'Официальный публичный индекс плагинов Sylvode для подписанных пакетов.',
        ka: 'Sylvode-ის ოფიციალური პლაგინების ინდექსი ხელმოწერილი პაკეტებისთვის.',
      }),
    },
    {
      name: 'Ramflux Docs',
      badge: 'External',
      external: true,
      href: 'https://ramflux.org/docs',
      description: t({
        en: 'End-to-end encrypted MLS messaging platform and PRX E2EE channel documentation.',
        zh: '基于 MLS 的端到端加密通讯平台及 PRX 加密渠道官方文档。',
        ja: 'MLSベースのエンドツーエンド暗号化メッセージングおよびPRX連携ドキュメント。',
        ko: 'MLS 기반 종단간 암호화 메시징 플랫폼 및 PRX E2EE 채널 문서.',
        es: 'Documentacion de mensajeria cifrada MLS de extremo a extremo y canal E2EE para PRX.',
        fr: 'Documentation de messagerie chiffree MLS de bout en bout et canal E2EE PRX.',
        de: 'Dokumentation fur Ende-zu-Ende-verschlusseltes MLS-Messaging und den PRX-E2EE-Kanal.',
        ar: 'توثيق منصة المراسلة المشفرة MLS من طرف إلى طرف وقناة PRX المشفرة.',
        ru: 'Документация E2EE-мессенджера на базе MLS и защищённого канала PRX.',
        ka: 'MLS ბოლომდე დაშიფრული შეტყობინებების პლატფორმისა და PRX არხის დოკუმენტაცია.',
      }),
    },
    {
      name: 'Fluxpeer',
      badge: 'External',
      external: true,
      href: 'https://fluxpeer.org',
      description: t({
        en: 'Peer-to-peer private mesh networking for servers, desktops, mobile devices, and routers.',
        zh: '面向服务器、桌面、移动端与路由器的点对点私有组网平台。',
        ja: 'サーバー、デスクトップ、モバイル、ルーター向けのP2Pプライベートメッシュネットワーク。',
        ko: '서버, 데스크톱, 모바일 및 라우터를 위한 P2P 프라이빗 메시 네트워킹.',
        es: 'Red mesh privada peer-to-peer para servidores, escritorio, moviles y routers.',
        fr: 'Reseau maille prive pair-a-pair pour serveurs, postes, mobiles et routeurs.',
        de: 'Peer-to-Peer-Mesh-Netzwerk fur Server, Desktops, Mobilgerate und Router.',
        ar: 'شبكة متداخلة خاصة ند-لند للخوادم وسطح المكتب والهواتف والموجهات.',
        ru: 'Одноранговая приватная mesh-сеть для серверов, десктопов, мобильных устройств и роутеров.',
        ka: 'P2P კერძო mesh ქსელი სერვერებისთვის, დესკტოპებისთვის, მობილურებისთვის და როუტერებისთვის.',
      }),
    },
  ]
})

const values = computed(() => {
  return [
    {
      title: t({
        en: 'Run It Yourself', zh: '自己运行', ja: '自分で運用する', ko: '직접 운영',
        es: 'Ejecutalo tu mismo', fr: 'Hebergez-le vous-meme', de: 'Selbst betreiben',
        ar: 'شغّله بنفسك', ru: 'Запускайте сами', ka: 'გაუშვით თავად',
      }),
      description: t({
        en: 'Build every project from source and run it on infrastructure you control, from local inference with Tensvode to agents in PRX.',
        zh: '每个项目都可从源码构建并运行在自己掌控的机器上，从 Tensvode 本地推理到 PRX 智能体运行。',
        ja: 'すべてのプロジェクトをソースからビルドし、管理下のインフラで運用できます。',
        ko: '모든 프로젝트를 소스에서 빌드하여 직접 제어하는 인프라에서 실행할 수 있습니다.',
        es: 'Compila cada proyecto desde el codigo fuente y ejecutalo en la infraestructura que controlas.',
        fr: 'Compilez chaque projet depuis les sources et executez-le sur votre propre infrastructure.',
        de: 'Kompilieren Sie jedes Projekt aus dem Quellcode und betreiben Sie es auf Ihrer eigenen Infrastruktur.',
        ar: 'ابنِ كل مشروع من المصدر وشغّله على البنية التحتية التي تتحكم بها.',
        ru: 'Собирайте каждый проект из исходного кода и запускайте его на собственной инфраструктуре.',
        ka: 'ააწყვეთ თითოეული პროექტი საწყისი კოდიდან და გაუშვით თქვენს კონტროლქვეშ მყოფ ინფრასტრუქტურაზე.',
      }),
    },
    {
      title: t({
        en: 'Security First', zh: '安全优先', ja: 'セキュリティ最優先', ko: '보안 우선',
        es: 'Seguridad primero', fr: 'Securite d\'abord', de: 'Sicherheit zuerst',
        ar: 'الأمان أولاً', ru: 'Безопасность прежде всего', ka: 'უსაფრთხოება პირველ რიგში',
      }),
      description: t({
        en: 'Defense in depth at every layer — sandboxed WASM plugins, scoped credentials, WAF filtering, and endpoint threat detection.',
        zh: '每一层的纵深防御——WASM 沙箱隔离、最小权限凭据、WAF 防护与主机威胁检测。',
        ja: 'WASMサンドボックス分離、スコープ制限資格情報、WAF、ホスト脅威検出による多層防御。',
        ko: 'WASM 샌드박스 격리, 최소 권한 자격 증명, WAF 및 호스트 위협 탐지로 다층 방어를 제공합니다.',
        es: 'Defensa en profundidad en cada capa: plugins WASM en sandbox, credenciales acotadas, WAF y deteccion en hosts.',
        fr: 'Defense en profondeur a chaque couche : plugins WASM en sandbox, identifiants limites, WAF et detection hote.',
        de: 'Tiefenverteidigung auf jeder Ebene: WASM-Sandbox, begrenzte Zugangsdaten, WAF und Host-Erkennung.',
        ar: 'دفاع معمق في كل طبقة مع عزل WASM وبيانات اعتماد محدودة النطاق و WAF وكشف التهديدات.',
        ru: 'Глубокая защита на каждом уровне: изоляция WASM, ограниченные токены, WAF и защита хостов.',
        ka: 'ღრმა დაცვა ყველა დონეზე: WASM იზოლაცია, შეზღუდული წვდომა, WAF და ჰოსტის დაცვა.',
      }),
    },
    {
      title: t({
        en: 'Read How It Works', zh: '公开可核查', ja: '仕組みを読める', ko: '투명한 소스 코드',
        es: 'Lee como funciona', fr: 'Lisez le code source', de: 'Offen und prufbar',
        ar: 'اقرأ كيف يعمل', ru: 'Открытый код', ka: 'წაიკითხეთ, როგორ მუშაობს',
      }),
      description: t({
        en: 'Every project is developed in public repositories under open-source licenses with no vendor lock-in and no black boxes.',
        zh: '全部项目在公开仓库以开源许可证开发，行为透明可核查，无供应商锁定与黑盒。',
        ja: 'すべてのプロジェクトはオープンソースライセンスのもと公開リポジトリで開発され、ベンダーロックインはありません。',
        ko: '모든 프로젝트는 오픈소스 라이선스 하에 공개 저장소에서 개발되며 벤더 종속이 없습니다.',
        es: 'Cada proyecto se desarrolla en repositorios publicos bajo licencias de codigo abierto, sin cajas negras.',
        fr: 'Chaque projet est developpe dans des depots publics sous licence open source, sans boite noire.',
        de: 'Jedes Projekt wird in offentlichen Repositories unter Open-Source-Lizenzen ohne Blackbox entwickelt.',
        ar: 'يتم تطوير كل مشروع في مستودعات عامة برخص مفتوحة المصدر دون تقييد بالمورد.',
        ru: 'Каждый проект разрабатывается в открытых репозиториях под свободными лицензиями без привязки к поставщику.',
        ka: 'ყველა პროექტი ვითარდება საჯარო რეპოზიტორებში ღია კოდის ლიცენზიებით, შავი ყუთების გარეშე.',
      }),
    },
    {
      title: t({
        en: 'Agents Under the Same Rules', zh: '代理同权受控', ja: '同じルール下のエージェント', ko: '동일한 규칙 하의 에이전트',
        es: 'Agentes bajo las mismas reglas', fr: 'Agents sous les memes regles', de: 'Agenten unter denselben Regeln',
        ar: 'وكلاء تحت نفس القواعد', ru: 'Агенты по общим правилам', ka: 'აგენტები იმავე წესებით',
      }),
      description: t({
        en: 'In Sylvode and PRX, AI agents act under named identities, auditable permissions, and explicit human approval gates.',
        zh: '在 Sylvode 与 PRX 中，AI 智能体以具名身份在显式授权和审批边界内协作运行。',
        ja: 'SylvodeとPRXでは、AIエージェントは明示的なID、監査可能な権限、承認ゲートの下で動作します。',
        ko: 'Sylvode와 PRX에서 AI 에이전트는 명시적 ID, 감사 가능한 권한, 승인 게이트 내에서 작동합니다.',
        es: 'En Sylvode y PRX, los agentes IA actuan con identidad propia, permisos auditables y aprobacion humana explicita.',
        fr: 'Dans Sylvode et PRX, les agents IA agissent avec leur propre identite, des permissions auditables et des approbations explicites.',
        de: 'In Sylvode und PRX handeln KI-Agenten mit eigener Identitat, prufbaren Rechten und klaren Freigaben.',
        ar: 'في Sylvode و PRX يعمل وكلاء الذكاء الاصطناعي بهوية مسماة وصلاحيات قابلة للتدقيق وبوابات موافقة صريحة.',
        ru: 'В Sylvode и PRX ИИ-агенты работают под собственными идентификаторами, с аудитом прав и явным подтверждением.',
        ka: 'Sylvode-სა და PRX-ში AI აგენტები მოქმედებენ საკუთარი იდენტობითა და მკაფიო ნებართვების ფარგლებში.',
      }),
    },
  ]
})

const heroTitle = computed(() => t({
  en: 'Infrastructure a team runs, reads and controls.',
  zh: '基础设施，由团队自己运行、读懂、掌控。',
  ja: 'チームが自ら運用し、理解し、管理できるインフラ。',
  ko: '팀이 직접 운영하고, 읽고, 제어하는 인프라.',
  es: 'Infraestructura que un equipo ejecuta, lee y controla.',
  fr: 'Une infrastructure qu\'une equipe execute, lit et controle.',
  de: 'Infrastruktur, die ein Team selbst betreibt, liest und kontrolliert.',
  ar: 'بنية تحتية يشغّلها الفريق ويقرؤها ويتحكم بها.',
  ru: 'Инфраструктура, которую команда запускает, читает и контролирует.',
  ka: 'ინფრასტრუქტურა, რომელსაც გუნდი თავად უშვებს, კითხულობს და აკონტროლებს.',
}))
const heroDesc = computed(() => t({
  en: 'Official documentation for Sylvode, PRX, Tensvode, WAF, SD, and Dist — open-source software built to run on infrastructure you control.',
  zh: 'Sylvode、PRX、Tensvode、WAF、SD 与 Dist 官方文档——可从源码构建并运行在你自己掌控的基础设施上。',
  ja: 'Sylvode、PRX、Tensvode、WAF、SD、Dist の公式ドキュメント。自前のインフラで運用できるオープンソースソフトウェア。',
  ko: 'Sylvode, PRX, Tensvode, WAF, SD, Dist 공식 문서 — 직접 제어하는 인프라에서 실행하는 오픈소스 소프트웨어.',
  es: 'Documentacion oficial de Sylvode, PRX, Tensvode, WAF, SD y Dist: software de codigo abierto para infraestructura bajo tu control.',
  fr: 'Documentation officielle de Sylvode, PRX, Tensvode, WAF, SD et Dist : logiciels open source pour votre infrastructure.',
  de: 'Offizielle Dokumentation fur Sylvode, PRX, Tensvode, WAF, SD und Dist — Open-Source-Software unter Ihrer Kontrolle.',
  ar: 'التوثيق الرسمي لـ Sylvode و PRX و Tensvode و WAF و SD و Dist — برمجيات مفتوحة المصدر تعمل على بنيتك التحتية.',
  ru: 'Официальная документация Sylvode, PRX, Tensvode, WAF, SD и Dist — ПО с открытым исходным кодом под вашим контролем.',
  ka: 'Sylvode, PRX, Tensvode, WAF, SD და Dist-ის ოფიციალური დოკუმენტაცია — ღია კოდის პროგრამები თქვენს ინფრასტრუქტურაზე.',
}))
const btnStart = computed(() => t({
  en: 'Sylvode Docs', zh: '浏览 Sylvode 文档', ja: 'Sylvode ドキュメント', ko: 'Sylvode 문서 보기',
  es: 'Docs de Sylvode', fr: 'Docs Sylvode', de: 'Sylvode-Dokumentation',
  ar: 'توثيق Sylvode', ru: 'Документация Sylvode', ka: 'Sylvode დოკუმენტაცია',
}))
const btnSite = computed(() => t({
  en: 'sylvode.org', zh: '访问官网 sylvode.org', ja: 'sylvode.org', ko: 'sylvode.org',
  es: 'sylvode.org', fr: 'sylvode.org', de: 'sylvode.org',
  ar: 'sylvode.org', ru: 'sylvode.org', ka: 'sylvode.org',
}))
const sectionProducts = computed(() => t({
  en: 'Projects', zh: '产品文档矩阵', ja: '製品ドキュメント', ko: '제품 문서',
  es: 'Proyectos', fr: 'Projets', de: 'Projekte',
  ar: 'المشاريع', ru: 'Проекты', ka: 'პროექტები',
}))
const sectionEcosystem = computed(() => t({
  en: 'Ecosystem', zh: '生态与扩展', ja: 'エコシステム', ko: '에코시스템',
  es: 'Ecosistema', fr: 'Ecosysteme', de: 'Okosystem',
  ar: 'المنظومة', ru: 'Экосистема', ka: 'ეკოსისტემა',
}))
const sectionWhy = computed(() => t({
  en: 'Why Sylvode', zh: '为什么选择 Sylvode', ja: 'なぜ Sylvode か', ko: '왜 Sylvode인가',
  es: 'Por que Sylvode', fr: 'Pourquoi Sylvode', de: 'Warum Sylvode',
  ar: 'لماذا Sylvode', ru: 'Почему Sylvode', ka: 'რატომ Sylvode',
}))
</script>

<template>
  <div class="home-container">
    <section class="hero-section">
      <div class="hero-inner">
        <p class="hero-eyebrow">docs.sylvode.org</p>
        <h1 class="hero-brand">Sylvode Docs</h1>
        <p class="hero-title">{{ heroTitle }}</p>
        <p class="hero-description">{{ heroDesc }}</p>
        <div class="hero-actions">
          <a :href="prefixMap[currentLang] + '/sylvode/'" class="btn btn-primary">{{ btnStart }}</a>
          <a :href="mainSiteUrl" class="btn btn-ghost" target="_blank" rel="noopener">{{ btnSite }}</a>
          <a href="https://github.com/sylvode" class="btn btn-ghost" target="_blank" rel="noopener">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
            </svg>
            GitHub
          </a>
        </div>
      </div>
    </section>

    <section class="products-section">
      <div class="section-inner">
        <h2 class="section-title">{{ sectionProducts }}</h2>
        <div class="products-grid">
          <a
            v-for="product in products"
            :key="product.name"
            :href="product.docsLink"
            class="product-card"
          >
            <div class="product-header">
              <span class="product-name">{{ product.name }}</span>
              <span class="product-status" :class="product.statusClass">{{ product.status }}</span>
            </div>
            <p class="product-tagline">{{ product.tagline }}</p>
            <p class="product-description">{{ product.description }}</p>
            <div class="product-highlights">
              <span v-for="h in product.highlights" :key="h" class="highlight-tag">{{ h }}</span>
            </div>
          </a>
        </div>
      </div>
    </section>

    <section class="ecosystem-section">
      <div class="section-inner">
        <h2 class="section-title">{{ sectionEcosystem }}</h2>
        <div class="ecosystem-grid">
          <a
            v-for="item in ecosystemItems"
            :key="item.name"
            :href="item.href"
            :target="item.external ? '_blank' : undefined"
            :rel="item.external ? 'noopener' : undefined"
            class="ecosystem-card"
          >
            <div class="ecosystem-header">
              <span class="ecosystem-name">{{ item.name }}</span>
              <span class="ecosystem-badge">{{ item.badge }}</span>
            </div>
            <p class="ecosystem-description">{{ item.description }}</p>
          </a>
        </div>
      </div>
    </section>

    <section class="values-section">
      <div class="section-inner">
        <h2 class="section-title">{{ sectionWhy }}</h2>
        <div class="values-grid">
          <div v-for="v in values" :key="v.title" class="value-card">
            <h3 class="value-title">{{ v.title }}</h3>
            <p class="value-description">{{ v.description }}</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
}

.hero-section {
  padding: 72px 0 56px;
  text-align: center;
}

.hero-eyebrow {
  font-family: var(--vp-font-family-mono);
  font-size: 0.78rem;
  font-weight: 500;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--vp-c-brand-1);
  margin: 0 0 12px;
}

.hero-brand {
  font-size: 3.25rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  color: var(--vp-c-text-1);
  margin: 0;
  line-height: 1.1;
}

.hero-title {
  font-size: 1.35rem;
  font-weight: 500;
  color: var(--vp-c-text-1);
  margin: 14px 0 0;
  letter-spacing: -0.01em;
}

.hero-description {
  font-size: 1.02rem;
  color: var(--vp-c-text-2);
  max-width: 620px;
  margin: 14px auto 0;
  line-height: 1.6;
}

.hero-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 28px;
  flex-wrap: wrap;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 22px;
  border-radius: 10px;
  font-size: 0.92rem;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.18s;
  border: 1px solid transparent;
}

.btn-primary {
  background: var(--vp-c-brand-1);
  color: #ffffff;
}
.dark .btn-primary {
  color: #0d0d0c;
}
.btn-primary:hover {
  background: var(--vp-c-brand-2);
}

.btn-ghost {
  background: transparent;
  color: var(--vp-c-text-1);
  border-color: var(--vp-c-divider);
}
.btn-ghost:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.section-inner {
  padding: 44px 0;
}

.section-title {
  font-size: 1.25rem;
  font-weight: 650;
  color: var(--vp-c-text-1);
  margin: 0 0 24px;
  letter-spacing: -0.01em;
}

.products-section {
  border-top: 1px solid var(--vp-c-divider);
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.product-card {
  display: block;
  padding: 24px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-elv);
  text-decoration: none;
  transition: border-color 0.18s, box-shadow 0.18s, transform 0.18s;
}
.product-card:hover {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 4px 16px rgba(31, 107, 69, 0.08);
  transform: translateY(-2px);
}

.product-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.product-name {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
  letter-spacing: -0.01em;
}

.product-status {
  font-family: var(--vp-font-family-mono);
  font-size: 0.7rem;
  font-weight: 500;
  padding: 2px 9px;
  border-radius: 9999px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.product-tagline {
  font-size: 0.86rem;
  font-weight: 500;
  color: var(--vp-c-brand-1);
  margin: 0 0 8px;
}

.product-description {
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
  line-height: 1.55;
  margin: 0 0 14px;
}

.product-highlights {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.highlight-tag {
  font-family: var(--vp-font-family-mono);
  font-size: 0.72rem;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--vp-c-bg-mute);
  color: var(--vp-c-text-2);
}

.ecosystem-section {
  border-top: 1px solid var(--vp-c-divider);
}

.ecosystem-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
}

.ecosystem-card {
  display: block;
  padding: 18px 20px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-elv);
  text-decoration: none;
  transition: border-color 0.18s, box-shadow 0.18s, transform 0.18s;
}
.ecosystem-card:hover {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 4px 16px rgba(31, 107, 69, 0.08);
  transform: translateY(-2px);
}

.ecosystem-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.ecosystem-name {
  font-size: 0.98rem;
  font-weight: 650;
  color: var(--vp-c-text-1);
}

.ecosystem-badge {
  font-family: var(--vp-font-family-mono);
  font-size: 0.68rem;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 9999px;
  background: var(--vp-c-bg-mute);
  color: var(--vp-c-text-2);
}

.ecosystem-description {
  font-size: 0.85rem;
  color: var(--vp-c-text-2);
  line-height: 1.5;
  margin: 0;
}

.values-section {
  border-top: 1px solid var(--vp-c-divider);
}

.values-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.value-card {
  padding: 20px;
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
}

.value-title {
  font-size: 0.96rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  margin: 0 0 8px;
}

.value-description {
  font-size: 0.86rem;
  color: var(--vp-c-text-2);
  line-height: 1.55;
  margin: 0;
}

@media (max-width: 960px) {
  .hero-brand { font-size: 2.5rem; }
  .hero-title { font-size: 1.2rem; }
  .values-grid { grid-template-columns: repeat(2, 1fr); }
}

@media (max-width: 640px) {
  .hero-section { padding: 48px 0 36px; }
  .hero-brand { font-size: 2rem; }
  .hero-title { font-size: 1.1rem; }
  .products-grid { grid-template-columns: 1fr; }
  .values-grid { grid-template-columns: 1fr; }
  .hero-actions { flex-direction: column; align-items: center; }
}
</style>
