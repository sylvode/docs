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
        en: 'Independent Rust AI agent runtime connecting LLMs and local Tensvode models to messaging channels, MCP servers, tools, and WASM plugins.',
        zh: '用 Rust 编写的独立 AI 智能体运行时，对接主流与本地 Tensvode 模型、多消息渠道、MCP 工具与 WASM 插件。',
        ja: 'LLMやローカルTensvodeモデルをメッセージングチャネル、MCPサーバー、ツール、WASMプラグインに接続する独立AIエージェントランタイム。',
        ko: 'LLM과 로컬 Tensvode 모델을 메시징 채널, MCP 서버, 도구, WASM 플러그인에 연결하는 독립 AI 에이전트 런타임.',
        es: 'Runtime independiente de agentes IA en Rust que conecta LLMs y modelos locales Tensvode con canales, MCP y plugins WASM.',
        fr: 'Runtime independant d\'agents IA en Rust reliant LLMs et modeles locaux Tensvode aux canaux, MCP et plugins WASM.',
        de: 'Unabhangige KI-Agenten-Runtime in Rust fur LLMs, lokale Tensvode-Modelle, Messaging-Kanale, MCP und WASM-Plugins.',
        ar: 'بيئة تشغيل مستقلة لوكلاء الذكاء الاصطناعي بلغة Rust تربط نماذج اللغة و Tensvode بالقنوات و MCP وإضافات WASM.',
        ru: 'Независимая среда выполнения AI-агентов на Rust, соединяющая LLM и локальные модели Tensvode с каналами, MCP и WASM-плагинами.',
        ka: 'დამოუკიდებელი AI აგენტის გაშვების გარემო Rust-ზე, რომელიც LLM-ებსა და Tensvode-ს აკავშირებს არხებთან, MCP-თან და WASM პლაგინებთან.',
      }),
      status: 'Stable',
      statusClass: 'stable',
      docsLink: `${prefix}/prx/`,
      repoLink: 'https://github.com/sylvode/prx',
      highlights: t({
        en: '19 Channels,9 Providers,MCP & Tools,WASM Plugins',
        zh: '19 个渠道,9 个提供商,MCP 与工具,WASM 插件',
        ja: '19チャンネル,9プロバイダー,MCP & ツール,WASMプラグイン',
        ko: '19 채널,9 제공자,MCP & 도구,WASM 플러그인',
        es: '19 Canales,9 Proveedores,MCP y Herramientas,Plugins WASM',
        fr: '19 Canaux,9 Fournisseurs,MCP et Outils,Plugins WASM',
        de: '19 Kanale,9 Anbieter,MCP & Werkzeuge,WASM-Plugins',
        ar: '19 قناة,9 مزودين,MCP وأدوات,إضافات WASM',
        ru: '19 каналов,9 провайдеров,MCP и инструменты,WASM-плагины',
        ka: '19 არხი,9 პროვაიდერი,MCP და ხელსაწყოები,WASM პლაგინები',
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
        en: 'Rust inference and post-training engine: run local chat, OpenAI-compatible serving and quantization with tv, and LoRA fine-tuning with tv-train.',
        zh: '基于 Rust 的本地模型推理与后训练引擎：通过 tv 提供本地对话、兼容 API 服务与量化，通过 tv-train 进行 LoRA 微调。',
        ja: 'Rust製ローカル推論・事後学習エンジン。tvでチャット・APIサービング・量子化、tv-trainでLoRA微調整を実行。',
        ko: 'Rust 기반 추론 및 사후 학습 엔진: tv로 로컬 채팅·서빙·양자화, tv-train으로 LoRA 미세 조정 수행.',
        es: 'Motor en Rust para inferencia y post-entrenamiento: tv para chat, servicio y cuantizacion, y tv-train para ajuste LoRA.',
        fr: 'Moteur Rust d\'inference et de post-entrainement : tv pour le chat, le service et la quantification, et tv-train pour LoRA.',
        de: 'Rust-Engine fur Inferenz und Post-Training: tv fur lokalen Chat, Serving und Quantisierung sowie tv-train fur LoRA.',
        ar: 'محرك بلغة Rust للاستدلال وما بعد التدريب: tv للدردشة والخدمة والتكميم و tv-train لضبط LoRA.',
        ru: 'Движок на Rust для инференса и дообучения: tv для чата, сервинга и квантизации, tv-train для LoRA.',
        ka: 'Rust-ის ინფერენსისა და შემდგომი სწავლების ძრავა: tv ჩატისთვის, სერვისისთვის და კვანტიზაციისთვის, tv-train LoRA-სთვის.',
      }),
      status: 'Beta',
      statusClass: 'beta',
      docsLink: `${prefix}/tensvode/`,
      repoLink: 'https://github.com/sylvode/tensvode',
      highlights: t({
        en: 'tv CLI,OpenAI API,Quantization,LoRA tv-train',
        zh: 'tv 命令行,OpenAI 兼容 API,量化,LoRA 微调',
        ja: 'tv CLI,OpenAI API,量子化,LoRA tv-train',
        ko: 'tv CLI,OpenAI API,양자화,LoRA tv-train',
        es: 'tv CLI,API OpenAI,Cuantizacion,LoRA tv-train',
        fr: 'tv CLI,API OpenAI,Quantification,LoRA tv-train',
        de: 'tv CLI,OpenAI API,Quantisierung,LoRA tv-train',
        ar: 'tv CLI,واجهة OpenAI,تكميم,LoRA tv-train',
        ru: 'tv CLI,OpenAI API,Квантизация,LoRA tv-train',
        ka: 'tv CLI,OpenAI API,კვანტიზაცია,LoRA tv-train',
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
        en: 'Cross-platform malware scanner combining hash signatures, YARA rules, heuristics, real-time monitoring, quarantine, CLI, and desktop GUI.',
        zh: '跨平台反恶意软件引擎，融合哈希特征、YARA 规则、启发式检测、实时监控、隔离、CLI 与桌面界面。',
        ja: 'ハッシュシグネチャ、YARAルール、ヒューリスティック、リアルタイム監視、隔離、CLI/GUIを備えたマルウェアスキャナー。',
        ko: '해시 서명, YARA 규칙, 휴리스틱, 실시간 모니터링, 격리, CLI 및 데스크톱 GUI를 결합한 맬웨어 스캐너.',
        es: 'Escaner de malware multiplataforma con firmas hash, reglas YARA, heuristica, monitoreo en tiempo real, cuarentena, CLI y GUI.',
        fr: 'Scanner de malware multiplateforme combinant signatures hash, regles YARA, heuristique, surveillance temps reel, quarantaine, CLI et GUI.',
        de: 'Plattformubergreifender Malware-Scanner mit Hash-Signaturen, YARA-Regeln, Heuristik, Echtzeituberwachung, Quarantane, CLI und GUI.',
        ar: 'ماسح برمجيات خبيثة متعدد المنصات يجمع بين توقيعات الهاش وقواعد YARA والتحليل الاستكشافي والمراقبة الفورية والحجر.',
        ru: 'Кроссплатформенный антивирусный движок с хэш-сигнатурами, правилами YARA, эвристикой, мониторингом, карантином, CLI и GUI.',
        ka: 'მავნე პროგრამების სკანერი ჰეშ-სიგნატურებით, YARA წესებით, ევრისტიკით, რეალურ დროში მონიტორინგით, კარანტინით, CLI-ითა და GUI-ით.',
      }),
      status: 'Beta',
      statusClass: 'beta',
      docsLink: `${prefix}/sd/`,
      repoLink: 'https://github.com/sylvode/sd',
      highlights: t({
        en: 'YARA Rules,Hash Matching,Heuristics,Real-time Monitor',
        zh: 'YARA 规则,哈希匹配,启发式分析,实时监控',
        ja: 'YARAルール,ハッシュ照合,ヒューリスティック,リアルタイム監視',
        ko: 'YARA 규칙,해시 매칭,휴리스틱,실시간 모니터',
        es: 'Reglas YARA,Hash,Heuristica,Tiempo real',
        fr: 'Regles YARA,Hash,Heuristique,Temps reel',
        de: 'YARA-Regeln,Hash-Abgleich,Heuristik,Echtzeit',
        ar: 'قواعد YARA,مطابقة الهاش,تحليل استكشافي,مراقبة فورية',
        ru: 'Правила YARA,Хэши,Эвристика,Мониторинг',
        ka: 'YARA წესები,ჰეშები,ევრისტიკა,მონიტორინგი',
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
