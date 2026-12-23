---
title: نظرة عامة على Sylvode
description: Sylvode منصة مفتوحة المصدر لإدارة المشاريع، تتضمن حوكمة مدمجة ونماذج أعمال شاملة وإضافات WASM وصفحات Flow تعاونية وخادم MCP لوكلاء الذكاء الاصطناعي. مبنية بـ Rust (Axum + SeaORM) وSvelteKit وPostgreSQL.
---
# Sylvode

> كان اسم Sylvode سابقًا OpenPR. راجع [الترحيل من OpenPR](/ar/sylvode/getting-started/installation#migrating-from-openpr) لمعرفة الأسماء التي تغيّرت وفترة التوافق.

**Sylvode** منصة مفتوحة المصدر ومستضافة ذاتيًا لإدارة المشاريع، موجّهة للفرق التي تريد حوكمة شفافة وسير عمل مدعومًا بالذكاء الاصطناعي وتحكمًا كاملًا في بيانات مشاريعها. تجمع بين تتبع المهام والسبرينت ولوحة الكانبان ومركز حوكمة -- مقترحات وتصويت ودرجات ثقة وحق نقض وتصعيد -- مع محرك نماذج أعمال شامل وإضافات WASM وFlow، وهو مساحة تعاونية من الصفحات والمتصفحات (navigators) والمجموعات (Collections).

الخلفية مكتوبة بـ **Rust** (Axum + SeaORM)، والواجهة الأمامية بـ **SvelteKit**، والبيانات محفوظة في **PostgreSQL**. يوفّر Sylvode واجهة REST API تحت `/api/v1` وخادم MCP مدمجًا يضم 189 أداة عبر ثلاثة بروتوكولات نقل (HTTP وstdio وSSE)، بحيث يستطيع مساعدو الذكاء الاصطناعي مثل Claude وCodex وCursor العمل فيه مباشرة.

## لماذا Sylvode؟

- **مستضاف ذاتيًا وقابل للتدقيق.** تبقى بيانات مشروعك على بنيتك التحتية، وتُكتب إجراءات الحوكمة في سجل تدقيق.
- **حوكمة مدمجة.** المقترحات وقواعد التصويت وسجلات القرارات ودرجات الثقة وحق النقض والتصعيد والاستئنافات ومراجعات التأثير وحدات أساسية لها نقاط نهاية REST.
- **أصيل للذكاء الاصطناعي.** رموز البوت على مستوى مساحة العمل والمشاركون من الذكاء الاصطناعي وتوزيع مهام الذكاء الاصطناعي وخادم MCP تتيح للوكلاء قراءة البيانات نفسها التي يعمل عليها البشر وكتابتها، ويُنسب كل استدعاء من بوت إلى البوت الذي أجراه.
- **ملف إعدادات واحد.** تقرأ الملفات التنفيذية `api` و`worker` و`mcp-server` كل إعداد من ملف TOML ولا تقرأ أي متغيرات بيئة.

## الميزات الرئيسية

| الفئة | الميزات |
|----------|----------|
| **إدارة المشاريع** | مساحات العمل، المشاريع، المهام (عناصر العمل)، لوحة الكانبان، السبرينت، الوسوم، التعليقات، رفع الملفات، خلاصة النشاط، الإشعارات، البحث |
| **الحوكمة** | المقترحات، قواعد التصويت، سجلات القرارات، النقض والتصعيد، درجات الثقة والاستئنافات، قوالب المقترحات، مراجعات التأثير، سجلات التدقيق |
| **بيانات الأعمال** | نماذج شاملة مع السجلات والعروض والأذونات والاستيراد/التصدير والمرفقات؛ أنواع المشاريع وقوالب السيناريوهات؛ إضافات WASM |
| **Flow** | صفحات ومتصفحات ومجموعات (Collections) تعاونية مع سجلات، تُفعَّل لكل مساحة عمل |
| **تكامل الذكاء الاصطناعي** | رموز البوت على مستوى مساحة العمل (بادئة `opr_`)، المشاركون من الذكاء الاصطناعي، مهام الذكاء الاصطناعي، خادم MCP (189 أداة، 3 بروتوكولات نقل)، webhooks موقّعة بـ HMAC |
| **المصادقة** | رموز وصول وتحديث JWT، رموز البوت، أدوار النظام (`admin`، `user`)، أدوار مساحة العمل (`owner`، `admin`، `member`) |
| **النشر** | Docker Compose أو Podman، PostgreSQL 16، أي وكيل عكسي أمام الواجهة الأمامية |

## البنية المعمارية

```mermaid
graph TB
    subgraph Client["Clients"]
        BROWSER["Browser"]
        AI["AI assistants<br/>Claude / Codex / Cursor"]
        CLI["sylvode CLI / scripts"]
    end

    subgraph Frontend["frontend (published :3000)"]
        SVELTE["SvelteKit SPA on nginx<br/>proxies /api to the API"]
    end

    subgraph Backend["Backend services"]
        API["api (published :8081)<br/>Rust · Axum · SeaORM"]
        MCP["mcp-server (published :8090)<br/>HTTP · stdio · SSE"]
        WORKER["worker<br/>background pipelines"]
    end

    subgraph Data["Data"]
        PG["PostgreSQL 16"]
        FS["Upload storage<br/>local directory or S3"]
    end

    BROWSER --> SVELTE
    AI --> MCP
    CLI --> API

    SVELTE --> API
    MCP --> API
    WORKER --> PG

    API --> PG
    API --> FS
```

المنافذ الظاهرة هي منافذ المضيف التي ينشرها ملف `docker-compose.yml` المرفق على `127.0.0.1` افتراضيًا. تتواصل أداة `sylvode` CLI مع الـ API مباشرة في أوامر Flow، ومن خلال طبقة أدوات MCP في أوامر مساحة العمل.

## المكدس التقني

| الطبقة | التقنية |
|-------|-----------|
| **الخلفية** | Rust (إصدار 2024)، Axum، SeaORM، PostgreSQL 16 |
| **الواجهة الأمامية** | SvelteKit 2، Svelte 5، Tailwind CSS 4، مبنية باستخدام Bun |
| **MCP** | JSON-RPC 2.0 عبر HTTP وstdio وSSE |
| **المصادقة** | JWT (وصول + تحديث) ورموز البوت على مستوى مساحة العمل (`opr_`) |
| **النشر** | Docker Compose أو Podman، وnginx داخل صورة الواجهة الأمامية |

## البدء السريع

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

يُنشئ `scripts/start.sh` ملفات الإعدادات عند التشغيل الأول، ويبني الملفات التنفيذية بنمط release، ويشغّل المكدس باستخدام `docker compose`. بعد أن يُبلغ بأن جميع الخدمات تستجيب، تكون منشورة على:

- الواجهة الأمامية: `http://localhost:3000`
- الـ API: `http://localhost:8081`
- خادم MCP: `http://localhost:8090`

لا تحتوي واجهة الويب على صفحة تسجيل. أنشئ الحساب الأول، الذي يصبح مدير النظام، عبر الـ API كما هو موضح في [البدء السريع](/ar/sylvode/getting-started/installation#quickstart).

راجع [دليل التثبيت](/ar/sylvode/getting-started/installation) لجميع طرق النشر.

## أقسام التوثيق

| القسم | الوصف |
|---------|-------------|
| [التثبيت](/ar/sylvode/getting-started/installation) | Docker Compose وPodman والبناء من المصدر |
| [البدء السريع](/ar/sylvode/getting-started/installation#quickstart) | أول مدير ومساحة عمل ومشروع ومهام |
| [الترحيل من OpenPR](/ar/sylvode/getting-started/installation#migrating-from-openpr) | الأسماء التي تغيّرت وفترة التوافق وخطوات الترقية |
| [إدارة مساحة العمل](/ar/sylvode/workspace/) | مساحات العمل والمشاريع والأعضاء ورموز البوت |
| [المهام والتتبع](/ar/sylvode/issues/) | المهام وحالات سير العمل والسبرينت والوسوم |
| [مركز الحوكمة](/ar/sylvode/governance/) | المقترحات والتصويت والقرارات ودرجات الثقة |
| [REST API](/ar/sylvode/api/) | المصادقة ونقاط النهاية وصيغة الاستجابة |
| [خادم MCP](/ar/sylvode/mcp-server/) | بروتوكولات النقل والمصادقة والأدوات والموارد |
| [CLI](/ar/sylvode/cli/) | أداة سطر الأوامر `sylvode` |
| [الإعدادات](/ar/sylvode/configuration/) | ملف إعدادات TOML |
| [النشر](/ar/sylvode/deployment/#docker) | النشر عبر Docker والنشر في بيئة الإنتاج |
| [استكشاف الأخطاء وإصلاحها](/ar/sylvode/troubleshooting/) | المشكلات الشائعة وحلولها |

## مشاريع ذات صلة

| المستودع | الوصف |
|------------|-------------|
| [sylvode](https://github.com/sylvode/sylvode) | المنصة الأساسية لـ Sylvode (هذا المشروع) |
| [openpr-webhook](https://github.com/sylvode/sylvode) | Sylvode Webhook، مستقبِل يوزّع تسليمات webhook من Sylvode على الوكلاء |
| [prx](https://github.com/sylvode/prx) | إطار عمل لمساعدي الذكاء الاصطناعي |
| [memory](https://github.com/sylvode/memory) | ذاكرة MCP محلية أولًا لوكلاء البرمجة |

## معلومات المشروع

- **الترخيص:** MIT OR Apache-2.0
- **اللغة:** Rust (إصدار 2024)
- **المستودع:** [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)
- **سلسلة أدوات Rust:** مثبّتة على 1.100.1 بواسطة `rust-toolchain.toml`
- **الواجهة الأمامية:** SvelteKit، مبنية باستخدام Bun
