---
title: التضمينات والبحث المتجهي و RAG
---

# التضمينات والبحث المتجهي و RAG

---

## واجهة ذاكرة Embeddings {#embeddings}

تخزن واجهة embeddings الذكريات على شكل متجهات embeddings، مما يتيح البحث بالتشابه الدلالي. هذه أقوى آلية للاسترجاع، إذ تسمح للوكلاء بإيجاد ذكريات ذات صلة سياقية حتى عندما لا تتطابق الكلمات المفتاحية حرفيًا.

### نظرة عامة

واجهة embeddings:

- تحوّل نص الذاكرة إلى تمثيلات متجهية كثيفة
- تخزن المتجهات في قاعدة بيانات متجهات محلية أو بعيدة
- تسترجع الذكريات عبر تشابه جيب التمام مع الاستعلام الحالي
- تدعم عدة مزودين للتضمينات (Ollama وOpenAI وغيرهما)

### كيف تعمل

1. عند تخزين ذاكرة، يُرسل نصها إلى نموذج embedding
2. يُخزَّن المتجه الناتج مع النص الأصلي
3. أثناء الاسترجاع، يُضمَّن السياق الحالي ويُقارَن مع المتجهات المخزنة
4. تُعاد أعلى K ذكريات من حيث التشابه

### الإعدادات

```toml
[memory]
backend = "embeddings"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768
top_k = 10
similarity_threshold = 0.5

[memory.embeddings.store]
type = "sqlite-vec"  # or "pgvector"
path = "~/.local/share/prx/embeddings.db"
```

### مزودو Embedding المدعومون

| Provider | Model | Dimensions |
|----------|-------|-----------|
| Ollama | nomic-embed-text | 768 |
| OpenAI | text-embedding-3-small | 1536 |
| OpenAI | text-embedding-3-large | 3072 |

### صفحات ذات صلة

- [نظرة عامة على نظام الذاكرة](/ar/prx/memory/)
- [واجهة SQLite](/ar/prx/memory/#sqlite)
- [نظافة الذاكرة](#hygiene)

---

## البحث المتجهي ومعالجة النص {#vector-search}

يتضمن PRX خط أنابيب لمعالجة النص يشغّل الاسترجاع الدلالي للذاكرة. يتعامل هذا الخط مع تقسيم النص والتضمين المتجهي واستخراج الموضوعات وتصفية المحتوى، ليحوّل نص المحادثة الخام إلى إدخالات ذاكرة منظمة وقابلة للبحث.

### البنية

يتكون خط معالجة النص من أربع مراحل، ويمكن تهيئة كل مرحلة بشكل مستقل:

```
Raw Text
  │
  ▼
┌──────────┐    ┌───────────┐    ┌───────────┐    ┌──────────┐
│ Chunker  │───►│ Embedder  │───►│  Topic    │───►│ Filter   │
│          │    │           │    │ Extractor │    │          │
└──────────┘    └───────────┘    └───────────┘    └──────────┘
  Split text      Vectorize       Classify         Decide if
  into chunks     each chunk      by topic         worth saving
```

### البحث المتجهي

يتيح البحث المتجهي استرجاعًا قائمًا على التشابه الدلالي، أي العثور على ذكريات مرتبطة مفهوميًا بالاستعلام حتى عند اختلاف الكلمات المستخدمة.

#### كيف يعمل

1. **Indexing** -- يُضمَّن كل مقطع ذاكرة في متجه كثيف (مثلًا 768 بعدًا)
2. **Storage** -- تُخزَّن المتجهات في فهرس متجهي (`sqlite-vec` أو `pgvector` أو in-memory)
3. **Query** -- يُضمَّن استعلام البحث باستخدام النموذج نفسه
4. **Retrieval** -- يعيد الفهرس أعلى K متجهات حسب تشابه جيب التمام
5. **Reranking** -- اختياريًا، تُعاد رتبة النتائج باستخدام cross-encoder لدقة أعلى

#### الإعدادات

```toml
[memory.vector]
enabled = true
index_type = "sqlite-vec"       # "sqlite-vec", "pgvector", or "memory"
similarity_metric = "cosine"    # "cosine", "dot_product", or "euclidean"
top_k = 10
similarity_threshold = 0.5
rerank = false
rerank_model = "cross-encoder/ms-marco-MiniLM-L-6-v2"
```

#### أنواع الفهارس

| Index Type | Storage | Persistence | Best For |
|-----------|---------|-------------|----------|
| `sqlite-vec` | ملف محلي | Yes | مستخدم واحد، نشر محلي |
| `pgvector` | PostgreSQL | Yes | نشر إنتاجي متعدد المستخدمين |
| `memory` | داخل العملية | No (session only) | الاختبار والجلسات المؤقتة |

#### مرجع الإعدادات

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | تفعيل أو تعطيل البحث المتجهي |
| `index_type` | `String` | `"sqlite-vec"` | واجهة الفهرس المتجهي |
| `similarity_metric` | `String` | `"cosine"` | مقياس المسافة لمقارنة التشابه |
| `top_k` | `usize` | `10` | عدد النتائج المعادة لكل استعلام |
| `similarity_threshold` | `f64` | `0.5` | الحد الأدنى لدرجة التشابه (0.0--1.0) لإدراج النتيجة |
| `rerank` | `bool` | `false` | تفعيل إعادة الترتيب عبر cross-encoder لتحسين الدقة |
| `rerank_model` | `String` | `""` | اسم نموذج cross-encoder (يُستخدم فقط عند `rerank = true`) |
| `ef_search` | `usize` | `64` | معامل بحث HNSW (الأعلى = أدق وأبطأ) |

### تقسيم النص

قبل التضمين، يجب تقسيم النصوص الطويلة إلى مقاطع أصغر. يوفّر PRX استراتيجيتين للتقسيم: واعية بالتوكنات ودلالية.

#### التقسيم الواعي بالتوكنات

يقسم هذا الأسلوب النص عند حدود التوكنات لضمان ملاءمة كل مقطع لنافذة سياق نموذج التضمين. ويحترم حدود الكلمات والجمل لتجنب القطع في منتصف الكلمة.

```toml
[memory.chunker]
strategy = "token"
max_tokens = 512
overlap_tokens = 64
tokenizer = "cl100k_base"     # OpenAI-compatible tokenizer
```

الخوارزمية:

1. توكين النص المدخل باستخدام tokenizer المُعد
2. تقسيمه إلى مقاطع بحجم أقصى `max_tokens` توكن
3. يتداخل كل مقطع مع السابق بعدد `overlap_tokens` للحفاظ على السياق عند الحدود
4. تُضبط حدود المقاطع لتتوافق مع فواصل الجمل أو الفقرات عندما يكون ممكنًا

#### التقسيم الدلالي

يستخدم التقسيم الدلالي تشابه التضمينات لاكتشاف حدود الموضوع الطبيعية في النص. بدل التقسيم عند عدد ثابت من التوكنات، يكتشف مواضع انتقال الموضوع.

```toml
[memory.chunker]
strategy = "semantic"
max_tokens = 1024
min_tokens = 64
breakpoint_threshold = 0.3
```

الخوارزمية:

1. تقسيم النص إلى جمل
2. حساب التضمينات لكل جملة
3. حساب تشابه جيب التمام بين الجمل المتتالية
4. عند انخفاض التشابه تحت `breakpoint_threshold` تُضاف حدود مقطع جديدة
5. دمج المقاطع الصغيرة (الأقل من `min_tokens`) مع المقاطع المجاورة

#### مرجع إعدادات التقسيم

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `strategy` | `String` | `"token"` | استراتيجية التقسيم: `"token"` أو `"semantic"` |
| `max_tokens` | `usize` | `512` | الحد الأقصى للتوكنات لكل مقطع |
| `overlap_tokens` | `usize` | `64` | التداخل بين المقاطع المتتالية (للاستراتيجية token فقط) |
| `tokenizer` | `String` | `"cl100k_base"` | اسم tokenizer لحساب التوكنات |
| `min_tokens` | `usize` | `64` | الحد الأدنى للتوكنات لكل مقطع (للاستراتيجية semantic فقط) |
| `breakpoint_threshold` | `f64` | `0.3` | حد انخفاض التشابه لحدود الموضوع (للاستراتيجية semantic فقط) |

#### اختيار الاستراتيجية

| Criterion | Token-Aware | Semantic |
|-----------|-------------|----------|
| السرعة | سريع (لا استدعاءات تضمين أثناء التقسيم) | أبطأ (يتطلب تضمينًا لكل جملة) |
| الجودة | جيد للمحتوى المتجانس | أفضل للمستندات متعددة الموضوعات |
| قابلية التنبؤ | أحجام مقاطع ثابتة | أحجام مقاطع متغيرة |
| حالة الاستخدام | سجلات المحادثة، الرسائل القصيرة | المستندات الطويلة، ملاحظات الاجتماعات |

### استخراج الموضوعات

يستخرج PRX الموضوعات تلقائيًا من إدخالات الذاكرة لتنظيمها ضمن فئات. تساعد الموضوعات في تحسين الاسترجاع عبر تمكين البحث المصفّى داخل نطاقات محددة.

#### كيف يعمل

1. بعد التقسيم، يُحلَّل كل مقطع للكلمات المفتاحية والسمات الدلالية
2. يعيّن مستخرج الموضوعات وسم موضوع واحدًا أو أكثر من تصنيف قابل للتهيئة
3. تُخزَّن الموضوعات كبيانات وصفية مع إدخال الذاكرة
4. أثناء الاسترجاع، يمكن تصفية الاستعلامات حسب الموضوع لتضييق النتائج

#### الإعدادات

```toml
[memory.topics]
enabled = true
max_topics_per_entry = 3
taxonomy = "auto"               # "auto", "fixed", or "hybrid"
custom_topics = []              # only used when taxonomy = "fixed" or "hybrid"
min_confidence = 0.6
```

#### أوضاع التصنيف

| Mode | Description |
|------|-------------|
| `auto` | تُولَّد الموضوعات ديناميكيًا من المحتوى. تُنشأ موضوعات جديدة عند الحاجة. |
| `fixed` | لا تُعيَّن إلا الموضوعات الموجودة في `custom_topics`. المحتوى غير المطابق يظل دون تصنيف. |
| `hybrid` | يفضّل `custom_topics` لكنه ينشئ موضوعات جديدة عندما لا يطابق المحتوى أي وسم موجود. |

#### مرجع إعدادات الموضوعات

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | تفعيل أو تعطيل استخراج الموضوعات |
| `max_topics_per_entry` | `usize` | `3` | الحد الأقصى لوسوم الموضوع لكل إدخال ذاكرة |
| `taxonomy` | `String` | `"auto"` | نمط التصنيف: `"auto"` أو `"fixed"` أو `"hybrid"` |
| `custom_topics` | `[String]` | `[]` | وسوم موضوعات مخصصة للتصنيف الثابت/الهجين |
| `min_confidence` | `f64` | `0.6` | الحد الأدنى لدرجة الثقة (0.0--1.0) لتعيين موضوع |

### تصفية المحتوى

ليست كل رسالة تستحق الحفظ في الذاكرة طويلة الأمد. يطبق مرشح المحتوى قواعد autosave لتحديد ما يجب حفظه وما يجب تجاهله.

#### قواعد Autosave

يقيّم المرشح كل إدخال ذاكرة مرشح وفق عدة معايير:

| Heuristic | Description | Weight |
|-----------|-------------|--------|
| **Information density** | نسبة التوكنات الفريدة إلى إجمالي التوكنات. النص منخفض الكثافة (مثل "ok" و"thanks") يُستبعد | High |
| **Novelty** | التشابه مع الذكريات الحالية. المحتوى شديد التشابه مع المخزن يُتخطى | High |
| **Relevance** | التشابه الدلالي مع اهتمامات المستخدم المعروفة والموضوعات النشطة | Medium |
| **Actionability** | وجود عناصر تنفيذية أو قرارات أو التزامات (مثل "I will..." و"let's do...") | Medium |
| **Recency bias** | يُعطى السياق الحديث وزنًا أعلى للصلة قصيرة الأمد | Low |

تُحسب درجة مركبة كمجموع مرجّح. الإدخالات التي تقل عن `autosave_threshold` لا تُحفَظ.

#### الإعدادات

```toml
[memory.filter]
enabled = true
autosave_threshold = 0.4
novelty_threshold = 0.85        # skip if >85% similar to existing memory
min_length = 20                 # skip entries shorter than 20 characters
max_length = 10000              # truncate entries longer than 10,000 characters
exclude_patterns = [
    "^(ok|thanks|got it|sure)$",
    "^\\s*$",
]
```

#### مرجع إعدادات المرشح

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | تفعيل أو تعطيل تصفية المحتوى |
| `autosave_threshold` | `f64` | `0.4` | الحد الأدنى للدرجة المركبة (0.0--1.0) لحفظ الذاكرة |
| `novelty_threshold` | `f64` | `0.85` | الحد الأقصى للتشابه مع الذكريات الحالية قبل إزالة التكرار |
| `min_length` | `usize` | `20` | الحد الأدنى لطول الأحرف لإدخال الذاكرة |
| `max_length` | `usize` | `10000` | الحد الأقصى لطول الأحرف (الأطول تُقص) |
| `exclude_patterns` | `[String]` | `[]` | أنماط Regex لمحتوى يجب ألا يُحفظ مطلقًا |

### مثال كامل لخط الأنابيب

إعداد كامل يجمع المراحل الأربع:

```toml
[memory]
backend = "embeddings"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768

[memory.vector]
enabled = true
index_type = "sqlite-vec"
top_k = 10
similarity_threshold = 0.5

[memory.chunker]
strategy = "semantic"
max_tokens = 1024
min_tokens = 64
breakpoint_threshold = 0.3

[memory.topics]
enabled = true
taxonomy = "hybrid"
custom_topics = ["coding", "architecture", "debugging", "planning"]

[memory.filter]
enabled = true
autosave_threshold = 0.4
novelty_threshold = 0.85
```

### صفحات ذات صلة

- [نظرة عامة على نظام الذاكرة](/ar/prx/memory/)
- [واجهة Embeddings](#embeddings) -- إعداد مزودات التضمين
- [واجهة SQLite](/ar/prx/memory/#sqlite) -- تخزين محلي لفهرس sqlite-vec
- [واجهة PostgreSQL](/ar/prx/memory/#postgres) -- تخزين لفهرس pgvector
- [نظافة الذاكرة](#hygiene) -- استراتيجيات الضغط والتنظيف

---

## التوليد المعزّز بالاسترجاع (RAG) {#rag}

ينفّذ PRX آلية Retrieval-Augmented Generation (RAG) لتعزيز استجابات LLM بسياق ذي صلة من ذاكرة الوكيل ومخازن المعرفة. بدل الاعتماد فقط على المعرفة البارامترية داخل LLM، يقوم RAG باسترجاع المستندات المناسبة وحقنها في الموجّه، مما يقلل الهلوسة ويربط الإجابات بمعلومات واقعية ومحدّثة.

### نظرة عامة

يعمل خط أنابيب RAG قبل كل استدعاء LLM داخل حلقة الوكيل:

```
User Message
    │
    ▼
┌──────────────────────────┐
│  1. Query Formulation     │  Extract search terms from the
│                           │  user message + conversation context
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  2. Embedding Generation  │  Convert query to a vector using
│                           │  the configured embedding provider
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  3. Memory Search         │  Search across memory backends:
│                           │  vector similarity + full-text
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  4. Relevance Filtering   │  Score and filter results above
│                           │  the relevance threshold
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  5. Context Injection     │  Format results and inject into
│                           │  the system prompt / context window
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  6. LLM Generation        │  Model generates response with
│                           │  full context available
└──────────────────────────┘
```

### الإعدادات

فعّل RAG في `config.toml`:

```toml
[memory]
backend = "embeddings"  # RAG requires the embeddings backend

[memory.embeddings]
# Embedding provider: "openai" | "ollama" | "local"
provider = "openai"
model = "text-embedding-3-small"
dimensions = 1536

# Vector store backend
vector_store = "sqlite"  # "sqlite" | "postgres" | "qdrant"

[rag]
enabled = true

# Maximum number of retrieved chunks to inject into context.
max_results = 10

# Minimum relevance score (0.0 to 1.0) for a chunk to be included.
relevance_threshold = 0.3

# Maximum total tokens allocated for RAG context.
# Prevents context window overflow.
max_context_tokens = 4000

# Strategy for selecting which chunks to include when
# max_context_tokens would be exceeded.
# "top_k" -- highest relevance scores first
# "mmr" -- maximal marginal relevance (diversity + relevance)
selection_strategy = "top_k"
```

#### مزودو Embedding

يدعم PRX عدة مزودين للتضمينات:

| Provider | Model | Dimensions | Notes |
|----------|-------|------------|-------|
| OpenAI | text-embedding-3-small | 1536 | أفضل نسبة جودة/تكلفة |
| OpenAI | text-embedding-3-large | 3072 | أعلى جودة |
| Ollama | nomic-embed-text | 768 | محلي، بلا تكلفة API |
| Ollama | mxbai-embed-large | 1024 | محلي، جودة أعلى |
| Local | fastembed | 384 | مدمج، دون شبكة |

اضبط مزود embedding:

```toml
# OpenAI embeddings
[memory.embeddings]
provider = "openai"
model = "text-embedding-3-small"
api_key = "${OPENAI_API_KEY}"

# Ollama embeddings (local)
[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
endpoint = "http://localhost:11434"

# Built-in local embeddings (no external service)
[memory.embeddings]
provider = "local"
model = "fastembed"
```

### استراتيجيات التقسيم إلى مقاطع

قبل تضمين المستندات والبحث فيها، يجب تقسيمها إلى مقاطع. يدعم PRX عدة استراتيجيات للتقسيم:

| Strategy | Description | Best For |
|----------|-------------|----------|
| `fixed_size` | التقسيم عند عدد ثابت من التوكنات مع تداخل | المستندات المتجانسة |
| `sentence` | التقسيم عند حدود الجمل | النصوص الطبيعية |
| `paragraph` | التقسيم عند حدود الفقرات | المستندات المهيكلة |
| `semantic` | التقسيم عند حدود الموضوع باستخدام التضمينات | المستندات الطويلة المتنوعة |
| `recursive` | تقسيم هرمي (عنوان > فقرة > جملة) | Markdown/code |

```toml
[rag.chunking]
strategy = "recursive"

# Target chunk size in tokens.
chunk_size = 512

# Overlap between adjacent chunks (prevents losing context at boundaries).
chunk_overlap = 64

# For recursive strategy: separators in priority order.
separators = ["\n## ", "\n### ", "\n\n", "\n", ". "]
```

### خط أنابيب الاسترجاع

#### الخطوات 1-3: الاستعلام، التضمين، البحث

تستخرج وحدة RAG استعلام بحث من أحدث رسالة للمستخدم (ويمكن إعادة صياغته عبر LLM عند `query_reformulation = true`)، ثم تحوّله إلى متجه باستخدام مزود التضمين، وتبحث عبر جميع واجهات الذاكرة بالتوازي: تشابه المتجهات (cosine) والبحث النصي الكامل (FTS5/pg_trgm). بعد ذلك تُدمج النتائج وتُزال التكرارات.

#### الخطوة 4: تصفية الصلة

يحصل كل نتيجة على درجة صلة بين 0.0 و1.0. تُستبعد النتائج الأدنى من `relevance_threshold`. يأخذ التقييم في الاعتبار:

- تشابه المتجهات cosine (الإشارة الأساسية)
- درجة مطابقة النص الكامل (عامل تعزيز)
- الحداثة (الذكريات الأحدث تحصل على تعزيز طفيف)
- أولوية المصدر (الذكريات الأساسية أعلى من المحادثة)

#### الخطوة 5: حقن السياق

تُنسّق النتائج المفلترة بعلامات XML منظمة (`<context><memory source="..." relevance="...">`) وتُحقن في موجّه LLM. يُقيَّد إجمالي السياق المحقون عند `max_context_tokens` لتجنب تجاوز نافذة السياق.

### استراتيجيات الاختيار

#### Top-K

الاستراتيجية الافتراضية. تختار أعلى K مقاطع تقييمًا ضمن `max_context_tokens`. بسيطة وقابلة للتوقع، لكنها قد تعيد نتائج متكررة عندما تغطي عدة مقاطع الموضوع نفسه.

#### Maximal Marginal Relevance (MMR)

توازن MMR بين الصلة والتنوع. تختار المقاطع تدريجيًا بحيث تكون ذات صلة بالاستعلام ومختلفة عن المقاطع المختارة مسبقًا:

```toml
[rag]
selection_strategy = "mmr"

# Lambda controls the relevance-diversity tradeoff.
# 1.0 = pure relevance (same as top_k)
# 0.0 = pure diversity
mmr_lambda = 0.7
```

يُنصح بـ MMR عندما تحتوي قاعدة المعرفة على معلومات متداخلة أو متكررة.

### فهرسة المستندات

#### الفهرسة التلقائية

الذكريات المخزنة عبر أداة `memory_store` تُضمَّن وتُفهرس تلقائيًا. لا حاجة إلى إعداد إضافي.

#### إدخال المستندات يدويًا

لإدخال كميات كبيرة من المستندات، استخدم CLI:

```bash
# Index a single file or directory
prx rag index /path/to/document.md
prx rag index /path/to/docs/ --recursive

# Re-index all documents (rebuilds embeddings)
prx rag reindex
```

التنسيقات المدعومة: Markdown (`.md`) ونص عادي (`.txt`) وPDF (`.pdf`) وHTML (`.html`) وشفرة المصدر (`.rs`, `.py`, `.js`).

### تحسين الأداء

| Parameter | Recommendation |
|-----------|----------------|
| `chunk_size` | 256-512 tokens for Q&A, 512-1024 for summarization |
| `chunk_overlap` | 10-20% of chunk_size |
| `max_results` | 5-15 for most use cases |
| `relevance_threshold` | 0.3-0.5 (tune based on quality) |

### ملاحظات الأمان

- يُحقن سياق RAG في موجّه LLM. تأكد من أن المستندات المخزنة لا تحتوي بيانات حساسة ما لم يكن الوكيل مخولًا للوصول إليها.
- عند `memory.acl_enabled = true`، يحترم RAG قوائم التحكم بالوصول. تُسترجع فقط الذكريات المتاحة للهوية الحالية.
- استدعاءات Embedding API تنقل محتوى المستند إلى مزود التضمين. للبيانات الحساسة، استخدم مزود تضمين محلي (`ollama` أو `local`).

### صفحات ذات صلة

- [نظام الذاكرة](/ar/prx/memory/)
- [Embeddings](#embeddings)
- [Vector Search](#vector-search)
- [واجهة SQLite](/ar/prx/memory/#sqlite)
- [واجهة PostgreSQL](/ar/prx/memory/#postgres)

---

## نظافة الذاكرة {#hygiene}

تشير نظافة الذاكرة إلى عمليات الصيانة التلقائية التي تُبقي نظام الذاكرة سليمًا وذا صلة وضمن حدود الحجم. يشغّل PRX مهام النظافة دوريًا لضغط الذكريات وإزالة التكرارات وتشذيبها.

### نظرة عامة

من دون نظافة، تنمو مخازن الذاكرة بلا حدود وتتراجع جودة الاسترجاع لأن الإدخالات غير ذات الصلة تُضعف نتائج البحث. يعالج نظام النظافة ذلك عبر:

- **Compaction** -- تلخيص مجموعات الذكريات المرتبطة في إدخالات موجزة
- **Deduplication** -- دمج الإدخالات المتطابقة دلاليًا
- **Pruning** -- إزالة الذكريات القديمة أو منخفضة الصلة
- **Archival** -- نقل الذكريات القديمة إلى تخزين بارد

### خط أنابيب النظافة

```
Trigger (schedule or threshold)
    │
    ▼
┌──────────────┐
│ Deduplication │──── Merge near-duplicates
└──────┬───────┘
       ▼
┌──────────────┐
│  Compaction   │──── Summarize related entries
└──────┬───────┘
       ▼
┌──────────────┐
│   Pruning     │──── Remove stale entries
└──────┬───────┘
       ▼
┌──────────────┐
│   Archival    │──── Move to cold storage
└──────────────┘
```

### الإعدادات

```toml
[memory.hygiene]
enabled = true
schedule = "daily"  # "hourly" | "daily" | "weekly"
max_entries = 10000
compaction_threshold = 100  # compact when group exceeds this size
prune_after_days = 90
dedup_similarity_threshold = 0.95
```

### التشغيل اليدوي

يمكنك تشغيل النظافة يدويًا من CLI:

```bash
prx memory compact
prx memory prune --older-than 90d
prx memory stats
```

### صفحات ذات صلة

- [نظرة عامة على نظام الذاكرة](/ar/prx/memory/)
- [Self-Evolution L1](/ar/prx/self-evolution/#l1-memory) -- ضغط الذاكرة في التطور الذاتي
