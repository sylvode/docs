---
title: نظرة عامة على Memory
description: "Memory هو محرك ذاكرة دلالية محلي أولاً لوكلاء الترميز. يوفر التضمين وإعادة الترتيب والبحث المتجهي وضوابط الحوكمة ودعم التطور وتكامل بروتوكول MCP."
---
# Memory

**Memory** هو محرك ذاكرة دلالية محلي أولاً، مصمم لوكلاء الترميز. يجمع بين الاسترجاع القائم على التضمين وإعادة الترتيب وضوابط الحوكمة والتطور القابل للقياس في مكوّن واحد متوافق مع MCP. يأتي Memory كخادم مستقل (`prx-memoryd`) يتواصل عبر stdio أو HTTP، مما يجعله متوافقاً مع Codex وClaude Code وOpenClaw وSylvode وأي عميل MCP آخر.

يركز Memory على **المعرفة الهندسية القابلة لإعادة الاستخدام**، وليس السجلات الخام. يخزّن النظام الذكريات المنظمة مع وسوم ونطاقات ودرجات أهمية، ثم يستردها باستخدام مزيج من البحث المعجمي والتشابه المتجهي وإعادة الترتيب الاختيارية -- كل ذلك خاضع لقيود الجودة والأمان.

## لماذا Memory؟

معظم وكلاء الترميز تعامل الذاكرة كأمر ثانوي -- ملفات مسطحة، سجلات غير منظمة، أو خدمات سحابية مقيدة بالمورّد. يتبع Memory نهجاً مختلفاً:

- **محلي أولاً.** تبقى جميع البيانات على جهازك. لا اعتمادية على السحابة، لا بيانات تشخيصية، لا بيانات تغادر شبكتك.
- **منظم ومحكوم.** كل إدخال ذاكرة يتبع تنسيقاً موحداً مع وسوم ونطاقات وفئات وقيود جودة. تطبيع الوسوم وحدود النسب يمنع الانجراف.
- **استرجاع دلالي.** يجمع بين المطابقة المعجمية والتشابه المتجهي وإعادة الترتيب الاختيارية للعثور على الذكريات الأكثر صلة بسياق معين.
- **تطور قابل للقياس.** تستخدم أداة `memory_evolve` تقسيمات التدريب/الاحتجاز وبوابات القيود لقبول أو رفض التحسينات المرشحة -- لا تخمين.
- **MCP أصلي.** دعم من الدرجة الأولى لبروتوكول Model Context Protocol عبر نقلَي stdio وHTTP، مع قوالب موارد ومانيفستات مهارات وجلسات بث.

## الميزات الرئيسية

<div class="vp-features">

- **تضمين متعدد المزودين** -- يدعم مزودي التضمين المتوافقين مع OpenAI وJina وGemini من خلال واجهة محوّل موحدة. غيّر المزوّد بتغيير متغير بيئة.

- **خط أنابيب إعادة الترتيب** -- إعادة ترتيب اختيارية في المرحلة الثانية باستخدام معيدي ترتيب Jina وCohere وPinecone لتحسين دقة الاسترجاع بما يتجاوز التشابه المتجهي الخام.

- **ضوابط الحوكمة** -- تنسيق منظم للذاكرة مع تطبيع الوسوم وحدود النسب والصيانة الدورية وقيود الجودة لضمان بقاء جودة الذاكرة عالية بمرور الوقت.

- **تطور الذاكرة** -- تقيّم أداة `memory_evolve` التغييرات المرشحة باستخدام اختبار القبول بالتدريب/الاحتجاز وبوابات القيود، مما يوفر ضمانات تحسين قابلة للقياس.

- **خادم MCP بنقل مزدوج** -- شغّل كخادم stdio للتكامل المباشر أو كخادم HTTP مع فحوصات صحة ومقاييس Prometheus وجلسات بث.

- **توزيع المهارات** -- حزم مهارات الحوكمة المدمجة قابلة للاكتشاف عبر بروتوكولَي موارد وأدوات MCP، مع قوالب حمولة لعمليات الذاكرة الموحدة.

- **المراقبة** -- نقطة نهاية مقاييس Prometheus وقوالب لوحة تحكم Grafana وعتبات تنبيه قابلة للتكوين وضوابط الكثافة العددية للنشر الإنتاجي.

</div>

## الهندسة المعمارية

```mermaid
graph TB
    CLIENT["MCP Client<br/>Codex | Claude Code | OpenClaw"]

    subgraph Transport["Transport Layer"]
        STDIO["stdio Transport"]
        HTTP["HTTP Transport<br/>Health | Metrics | SSE"]
    end

    subgraph Engine["Memory Engine"]
        GOVERN["Governance Layer<br/>Tag Normalization | Ratio Bounds | Quality Constraints"]
        RETRIEVE["Retrieval Layer<br/>Lexical Search | Vector Similarity"]
        RERANK["Rerank Layer<br/>Jina | Cohere | Pinecone"]
        EVOLVE["Evolution Layer<br/>Train/Holdout | Constraint Gating"]
    end

    subgraph Providers["AI Providers"]
        EMBED["Embedding Providers<br/>OpenAI-compatible | Jina | Gemini"]
        RERANKP["Rerank Providers<br/>Jina | Cohere | Pinecone"]
    end

    subgraph Storage["Storage"]
        JSON["JSON Backend<br/>File-based"]
        SQLITE["SQLite + Vector<br/>Local persistent"]
    end

    CLIENT --> STDIO
    CLIENT --> HTTP
    STDIO --> GOVERN
    HTTP --> GOVERN
    GOVERN --> RETRIEVE
    RETRIEVE --> RERANK
    RERANK --> EVOLVE
    RETRIEVE --> EMBED
    RERANK --> RERANKP
    GOVERN --> JSON
    GOVERN --> SQLITE
```

## البدء السريع

بناء وتشغيل خادم الذاكرة:

```bash
cargo build -p prx-memory-mcp --bin prx-memoryd

PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

أو التثبيت عبر Cargo:

```bash
cargo install --git https://github.com/sylvode/memory.git prx-memory-mcp --bin prx-memoryd
```

راجع [دليل التثبيت](/ar/memory/getting-started/installation) لجميع الطرق وخيارات الإعداد.

## حزم مساحة العمل

| الحزمة | الوصف |
|--------|-------|
| `prx-memory-core` | البدائيات الجوهرية للنطاق: التقييم والتطور وتمثيل الذاكرة |
| `prx-memory-embed` | تجريد مزوّد التضمين والمحوّلات |
| `prx-memory-rerank` | تجريد مزوّد إعادة الترتيب والمحوّلات |
| `prx-memory-ai` | تجريد مزوّد موحد للتضمين وإعادة الترتيب |
| `prx-memory-skill` | حمولات مهارات الحوكمة المدمجة |
| `prx-memory-storage` | محرك التخزين المستمر المحلي (JSON، SQLite، LanceDB) |
| `prx-memory-mcp` | سطح خادم MCP مع نقلَي stdio وHTTP |

## أقسام التوثيق

| القسم | الوصف |
|-------|-------|
| [التثبيت](/ar/memory/getting-started/installation) | البناء من المصدر أو التثبيت عبر Cargo |
| [البدء السريع](/ar/memory/getting-started/installation#quickstart) | تشغيل Memory في 5 دقائق |
| [محرك التضمين](/ar/memory/embedding/) | مزودو التضمين ومعالجة الدفعات |
| [النماذج المدعومة](/ar/memory/embedding/#embedding-models) | نماذج متوافقة مع OpenAI وJina وGemini |
| [محرك إعادة الترتيب](/ar/memory/embedding/#reranking) | خط أنابيب إعادة الترتيب في المرحلة الثانية |
| [واجهات التخزين](/ar/memory/storage/) | JSON وSQLite والبحث المتجهي |
| [تكامل MCP](/ar/memory/mcp/) | بروتوكول MCP والأدوات والموارد والقوالب |
| [مرجع Rust API](/ar/memory/mcp/#api) | واجهة برمجة المكتبة لتضمين Memory في مشاريع Rust |
| [الإعداد](/ar/memory/configuration/) | جميع متغيرات البيئة والملفات الشخصية |
| [استكشاف الأخطاء](/ar/memory/troubleshooting/) | المشكلات الشائعة والحلول |

## معلومات المشروع

- **الرخصة:** MIT OR Apache-2.0
- **اللغة:** Rust (إصدار 2024)
- **المستودع:** [github.com/sylvode/memory](https://github.com/sylvode/memory)
- **الحد الأدنى من Rust:** سلسلة أدوات مستقرة
- **وسائل النقل:** stdio، HTTP
