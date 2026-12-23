---
title: محرك التضمين
description: "نظرة عامة على محرك التضمين في Memory وتجريد المزوّد وكيف تدعم المتجهات الدلالية استرجاع الذاكرة."
---
# محرك التضمين

محرك التضمين هو أساس قدرة الاسترجاع الدلالي في Memory. يحوّل ذكريات النصوص إلى متجهات عالية الأبعاد تلتقط المعنى، مما يتيح البحث القائم على التشابه الذي يتجاوز مطابقة الكلمات المفتاحية.

## كيف يعمل

عند تخزين ذاكرة مع تفعيل التضمين، يقوم Memory بما يلي:

1. يرسل نص الذاكرة إلى مزوّد التضمين المُعيَّن.
2. يستقبل تمثيلاً متجهياً (عادةً 768--3072 بُعداً).
3. يخزّن المتجه جنباً إلى جنب مع بيانات الذاكرة الوصفية.
4. يستخدم المتجه لبحث تشابه جيب التمام أثناء الاسترجاع.

```mermaid
graph LR
    TEXT["Memory Text"] --> PROVIDER["Embedding Provider<br/>Jina | OpenAI | Gemini"]
    PROVIDER --> VECTOR["Float Vector<br/>[0.012, -0.034, ...]"]
    VECTOR --> STORE["Vector Storage"]
    QUERY["Recall Query"] --> QPROVIDER["Same Provider"]
    QPROVIDER --> QVECTOR["Query Vector"]
    QVECTOR --> SEARCH["Cosine Similarity"]
    STORE --> SEARCH
    SEARCH --> RESULTS["Ranked Results"]
```

## هندسة المزوّد

تُعرّف حزمة `prx-memory-embed` سمة مزوّد تنفّذها جميع واجهات التضمين. يتيح هذا التصميم تبديل المزودين دون تغيير كود التطبيق.

المزودون المدعومون:

| المزوّد | مفتاح البيئة | الوصف |
|---------|-------------|-------|
| متوافق مع OpenAI | `PRX_EMBED_PROVIDER=openai-compatible` | أي واجهة برمجة متوافقة مع OpenAI (OpenAI، Azure، خوادم محلية) |
| Jina | `PRX_EMBED_PROVIDER=jina` | نماذج التضمين من Jina AI |
| Gemini | `PRX_EMBED_PROVIDER=gemini` | نماذج التضمين من Google Gemini |

## الإعداد

اضبط المزوّد والبيانات الاعتمادية عبر متغيرات البيئة:

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_api_key
PRX_EMBED_MODEL=jina-embeddings-v3
PRX_EMBED_BASE_URL=https://api.jina.ai  # optional, for custom endpoints
```

::: tip مفاتيح احتياطية للمزوّد
إذا لم يكن `PRX_EMBED_API_KEY` مضبوطاً، يعود النظام إلى المفاتيح الخاصة بالمزوّد:
- Jina: `JINA_API_KEY`
- Gemini: `GEMINI_API_KEY`
:::

## متى تُفعّل التضمين

| السيناريو | هل التضمين مطلوب؟ |
|---------|------------------|
| مجموعة ذاكرة صغيرة (<100 إدخال) | اختياري -- قد يكفي البحث المعجمي |
| مجموعة ذاكرة كبيرة (+1000 إدخال) | موصى به -- التشابه المتجهي يحسن الاسترجاع بشكل كبير |
| استعلامات باللغة الطبيعية | موصى به -- يلتقط المعنى الدلالي |
| تصفية دقيقة بالوسوم/النطاق | غير مطلوب -- البحث المعجمي يتعامل مع هذا |
| استرجاع متعدد اللغات | موصى به -- النماذج متعددة اللغات تعمل عبر اللغات |

## خصائص الأداء

- **الكمون:** 50--200 مللي ثانية لكل طلب تضمين حسب المزوّد والنموذج.
- **وضع الدفعة:** تجميع نصوص متعددة في طلب API واحد لتقليل الرحلات الذهاب والإياب.
- **التخزين المؤقت المحلي:** تُخزَّن المتجهات محلياً وتُعاد استخدامها؛ فقط الذكريات الجديدة أو المتغيرة تتطلب طلبات تضمين.
- **معيار 100 ألف:** استرجاع p95 أقل من 123 مللي ثانية للاسترجاع المعجمي+الأهمية+الحداثة على 100,000 إدخال (دون طلبات شبكة).

## الخطوات التالية

- [النماذج المدعومة](#embedding-models) -- مقارنة مفصلة للنماذج
- [معالجة الدفعات](#batch-processing) -- التضمين المجمع الفعّال
- [إعادة الترتيب](#reranking) -- إعادة الترتيب في المرحلة الثانية لدقة أفضل

---

## نماذج التضمين المدعومة {#embedding-models}

يدعم Memory ثلاث عائلات من مزودي التضمين. يتصل كل مزوّد من خلال واجهة المحوّل الموحدة لحزمة `prx-memory-embed`.

### متوافق مع OpenAI

يمكن استخدام أي واجهة برمجة تتبع تنسيق نقطة نهاية تضمين OpenAI (`/v1/embeddings`). يشمل ذلك OpenAI نفسها وAzure OpenAI وخوادم الاستنتاج المحلية.

```bash
PRX_EMBED_PROVIDER=openai-compatible
PRX_EMBED_API_KEY=your_openai_key
PRX_EMBED_MODEL=text-embedding-3-small
PRX_EMBED_BASE_URL=https://api.openai.com  # optional
```

| النموذج | الأبعاد | ملاحظات |
|---------|---------|---------|
| `text-embedding-3-small` | 1536 | توازن جيد بين الجودة والتكلفة |
| `text-embedding-3-large` | 3072 | أعلى جودة، تكلفة أعلى |
| `text-embedding-ada-002` | 1536 | نموذج قديم |

::: tip الاستنتاج المحلي
للنشر الحساس للخصوصية، وجّه `PRX_EMBED_BASE_URL` إلى خادم استنتاج محلي يشغّل نموذج تضمين مفتوح المصدر (مثلاً عبر Ollama أو vLLM أو text-embeddings-inference).
:::

### Jina AI

توفر Jina نماذج تضمين متعددة اللغات عالية الجودة ومُحسَّنة لمهام الاسترجاع.

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3
```

| النموذج | الأبعاد | ملاحظات |
|---------|---------|---------|
| `jina-embeddings-v3` | 1024 | أحدث نموذج متعدد اللغات |
| `jina-embeddings-v2-base-en` | 768 | مُحسَّن للإنجليزية |
| `jina-embeddings-v2-base-code` | 768 | مُحسَّن للكود |

::: info مفتاح احتياطي
إذا لم يكن `PRX_EMBED_API_KEY` مضبوطاً، يتحقق النظام من `JINA_API_KEY` كمفتاح احتياطي.
:::

### Google Gemini

نماذج التضمين من Gemini متاحة عبر Google AI API.

```bash
PRX_EMBED_PROVIDER=gemini
PRX_EMBED_API_KEY=your_gemini_key
PRX_EMBED_MODEL=text-embedding-004
```

| النموذج | الأبعاد | ملاحظات |
|---------|---------|---------|
| `text-embedding-004` | 768 | النموذج الموصى به حالياً |
| `embedding-001` | 768 | نموذج قديم |

::: info مفتاح احتياطي
إذا لم يكن `PRX_EMBED_API_KEY` مضبوطاً، يتحقق النظام من `GEMINI_API_KEY` كمفتاح احتياطي.
:::

### اختيار نموذج

| الأولوية | النموذج الموصى به | المزوّد |
|---------|-----------------|---------|
| أفضل جودة | `text-embedding-3-large` | متوافق مع OpenAI |
| الأفضل للكود | `jina-embeddings-v2-base-code` | Jina |
| متعدد اللغات | `jina-embeddings-v3` | Jina |
| الخصوصية / محلي | أي نموذج محلي عبر `openai-compatible` | مستضاف ذاتياً |
| فعّال التكلفة | `text-embedding-3-small` | متوافق مع OpenAI |

### تبديل النماذج

عند تبديل نماذج التضمين، تصبح المتجهات الموجودة غير متوافقة مع فضاء المتجه للنموذج الجديد. استخدم أداة `memory_reembed` لإعادة تضمين جميع الذكريات المخزّنة بالنموذج الجديد:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

::: warning
إعادة التضمين تتطلب طلبات API لكل ذاكرة مخزّنة. بالنسبة لقواعد البيانات الكبيرة، قد يستغرق هذا وقتاً كبيراً ويتكبد تكاليف API. خطط لإعادة التضمين خلال فترات انخفاض الاستخدام.
:::

### الخطوات التالية

- [معالجة الدفعات](#batch-processing) -- التضمين المجمع الفعّال
- [نماذج إعادة الترتيب](#reranking-models) -- خيارات نموذج إعادة الترتيب في المرحلة الثانية
- [مرجع الإعداد](/ar/memory/configuration/) -- جميع متغيرات البيئة

---

## معالجة الدفعات {#batch-processing}

عند العمل مع مجموعات ذاكرة كبيرة، يكون تضمين نص واحد في كل مرة غير فعّال. يدعم Memory التضمين المجمع لتقليل رحلات API الذهاب والإياب وتحسين الإنتاجية.

### كيف يعمل التضمين المجمع

بدلاً من إجراء طلبات API فردية لكل ذاكرة، تجمع معالجة الدفعات نصوصاً متعددة في طلب واحد. تدعم معظم مزودي التضمين أحجام دفعة من 100 إلى 2048 نصاً لكل طلب.

```mermaid
graph LR
    subgraph Individual["Individual (slow)"]
        T1["Text 1"] --> API1["API Call 1"]
        T2["Text 2"] --> API2["API Call 2"]
        T3["Text 3"] --> API3["API Call 3"]
    end

    subgraph Batch["Batch (fast)"]
        B1["Text 1"] --> BATCH["Single API Call"]
        B2["Text 2"] --> BATCH
        B3["Text 3"] --> BATCH
    end
```

### حالات الاستخدام

#### الاستيراد الأولي

عند استيراد مجموعة كبيرة من المعرفة الموجودة، استخدم `memory_import` لتحميل الذكريات وتشغيل التضمين المجمع:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_import",
    "arguments": {
      "data": "... exported memory JSON ..."
    }
  }
}
```

#### إعادة التضمين بعد تغيير النموذج

عند التبديل إلى نموذج تضمين جديد، تعالج أداة `memory_reembed` جميع الذكريات المخزّنة في دفعات:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

#### ضغط التخزين

تحسّن أداة `memory_compact` التخزين ويمكنها تشغيل إعادة التضمين للإدخالات ذات المتجهات القديمة أو المفقودة:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_compact",
    "arguments": {}
  }
}
```

### نصائح الأداء

| النصيحة | الوصف |
|---------|-------|
| استخدام مزودين يدعمون الدفعات | تدعم نقاط نهاية Jina وOpenAI-compatible أحجام دفعة كبيرة |
| الجدولة خلال انخفاض الاستخدام | تتنافس عمليات الدفعة على حصة API ذاتها مع الاستعلامات الآنية |
| المراقبة عبر المقاييس | استخدم نقطة نهاية `/metrics` لتتبع عدد طلبات التضمين وفترات الكمون |
| اختيار نماذج فعّالة | تضمين النماذج الأصغر (768 بُعداً) أسرع من الأكبر (3072 بُعداً) |

### تحديد المعدل

تفرض معظم مزودي التضمين حدوداً للمعدل. يتعامل Memory مع استجابات تحديد المعدل (HTTP 429) بتراجع تلقائي. إذا واجهت تحديداً مستمراً للمعدل:

- قلّل حجم الدفعة بمعالجة ذكريات أقل في كل مرة.
- استخدم مزوّداً بحدود معدل أعلى.
- وزّع عمليات الدفعة على نافذة زمنية أطول.

::: tip
لعمليات إعادة التضمين الضخمة، فكّر في استخدام خادم استنتاج محلي لتجنب تحديد المعدل كلياً. اضبط `PRX_EMBED_PROVIDER=openai-compatible` ووجّه `PRX_EMBED_BASE_URL` إلى خادمك المحلي.
:::

### الخطوات التالية

- [النماذج المدعومة](#embedding-models) -- اختيار نموذج التضمين المناسب
- [واجهات التخزين](/ar/memory/storage/) -- أين تُخزَّن المتجهات
- [مرجع الإعداد](/ar/memory/configuration/) -- جميع متغيرات البيئة

---

## محرك إعادة الترتيب {#reranking}

إعادة الترتيب هي خطوة استرجاع اختيارية في المرحلة الثانية تعيد ترتيب النتائج المرشحة باستخدام نموذج ترميز متقاطع مخصص. بينما يكون الاسترجاع القائم على التضمين سريعاً، إلا أنه يعمل على متجهات محسوبة مسبقاً قد لا تلتقط الصلة الدقيقة. تطبق إعادة الترتيب نموذجاً أكثر قوة على مجموعة أصغر من المرشحين، مما يحسن الدقة بشكل ملحوظ.

### كيف تعمل

1. **المرحلة الأولى (الاسترجاع):** يُعيد بحث التشابه المتجهي مجموعة واسعة من المرشحين (مثلاً أفضل 50).
2. **المرحلة الثانية (إعادة الترتيب):** يقيّم نموذج الترميز المتقاطع كل مرشح مقابل الاستعلام، منتجاً ترتيباً مُنقّحاً.
3. **النتيجة النهائية:** يُعاد أفضل K نتيجة بعد إعادة الترتيب إلى المستدعي.

```mermaid
graph LR
    QUERY["Recall Query"] --> EMBED["Embedding Search<br/>Top 50 Candidates"]
    EMBED --> RERANK["Reranker<br/>Cross-Encoder Scoring"]
    RERANK --> RESULTS["Reranked Top-K"]
```

### لماذا تهم إعادة الترتيب

| المقياس | بدون إعادة الترتيب | مع إعادة الترتيب |
|---------|-----------------|----------------|
| تغطية الاستدعاء | عالية (استرجاع واسع) | نفسها (غير متغيرة) |
| الدقة في أفضل 5 | متوسطة | محسّنة بشكل ملحوظ |
| الكمون | أقل (~50 مللي ثانية) | أعلى (~150 مللي ثانية إضافية) |
| تكلفة API | التضمين فقط | التضمين + إعادة الترتيب |

إعادة الترتيب أكثر قيمة عندما:

- قاعدة بيانات الذاكرة كبيرة (+1000 إدخال).
- الاستعلامات غامضة أو بلغة طبيعية.
- الدقة في أعلى قائمة النتائج أهم من الكمون.

### المزودون المدعومون

| المزوّد | قيمة الإعداد | الوصف |
|---------|------------|-------|
| Jina | `PRX_RERANK_PROVIDER=jina` | نماذج معيد ترتيب Jina AI |
| Cohere | `PRX_RERANK_PROVIDER=cohere` | واجهة إعادة ترتيب Cohere |
| Pinecone | `PRX_RERANK_PROVIDER=pinecone` | خدمة إعادة ترتيب Pinecone |
| متوافق مع Pinecone | `PRX_RERANK_PROVIDER=pinecone-compatible` | نقاط نهاية مخصصة متوافقة مع Pinecone |
| لا شيء | `PRX_RERANK_PROVIDER=none` | تعطيل إعادة الترتيب |

### الإعداد

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

::: tip مفاتيح احتياطية للمزوّد
إذا لم يكن `PRX_RERANK_API_KEY` مضبوطاً، يعود النظام إلى المفاتيح الخاصة بالمزوّد:
- Jina: `JINA_API_KEY`
- Cohere: `COHERE_API_KEY`
- Pinecone: `PINECONE_API_KEY`
:::

### تعطيل إعادة الترتيب

للتشغيل بدون إعادة الترتيب، إما أحذف متغير `PRX_RERANK_PROVIDER` أو اضبطه صراحةً:

```bash
PRX_RERANK_PROVIDER=none
```

لا يزال الاسترجاع يعمل باستخدام المطابقة المعجمية والتشابه المتجهي بدون مرحلة إعادة الترتيب.

### الخطوات التالية

- [نماذج إعادة الترتيب](#reranking-models) -- مقارنة مفصلة للنماذج
- [محرك التضمين](/ar/memory/embedding/) -- الاسترجاع في المرحلة الأولى
- [مرجع الإعداد](/ar/memory/configuration/) -- جميع متغيرات البيئة

---

## نماذج إعادة الترتيب {#reranking-models}

يدعم Memory مزودي إعادة ترتيب متعددين من خلال حزمة `prx-memory-rerank`. كل مزوّد ينفّذ نفس سمة المحوّل، مما يتيح التبديل السلس.

### Jina AI

توفر Jina نماذج ترميز متقاطع لإعادة الترتيب مع دعم متعدد اللغات.

```bash
PRX_RERANK_PROVIDER=jina
PRX_RERANK_API_KEY=your_jina_key
PRX_RERANK_MODEL=jina-reranker-v2-base-multilingual
```

| النموذج | ملاحظات |
|---------|---------|
| `jina-reranker-v2-base-multilingual` | ترميز متقاطع متعدد اللغات |
| `jina-reranker-v1-base-en` | مُحسَّن للإنجليزية |

::: info
يمكن لإعادة الترتيب في Jina استخدام نفس مفتاح API الخاص بالتضمين من Jina. اضبط `JINA_API_KEY` مرة واحدة لتغطية الاثنين.
:::

### Cohere

توفر Cohere إعادة ترتيب عالية الجودة من خلال Rerank API الخاصة بهم.

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

| النموذج | ملاحظات |
|---------|---------|
| `rerank-v3.5` | أحدث نموذج، أفضل جودة |
| `rerank-english-v3.0` | مُحسَّن للإنجليزية |
| `rerank-multilingual-v3.0` | دعم متعدد اللغات |

### Pinecone

توفر Pinecone إعادة الترتيب كجزء من واجهة برمجة الاستنتاج الخاصة بهم.

```bash
PRX_RERANK_PROVIDER=pinecone
PRX_RERANK_API_KEY=your_pinecone_key
PRX_RERANK_MODEL=bge-reranker-v2-m3
```

لنقاط النهاية المخصصة المتوافقة مع Pinecone:

```bash
PRX_RERANK_PROVIDER=pinecone-compatible
PRX_RERANK_API_KEY=your_key
PRX_RERANK_ENDPOINT=https://your-endpoint.example.com
PRX_RERANK_API_VERSION=2025-01
```

### اختيار معيد الترتيب

| الأولوية | المزوّد الموصى به | النموذج |
|---------|----------------|---------|
| أفضل جودة | Cohere | `rerank-v3.5` |
| متعدد اللغات | Jina | `jina-reranker-v2-base-multilingual` |
| متكامل مع Pinecone | Pinecone | `bge-reranker-v2-m3` |
| لا حاجة لإعادة الترتيب | -- | `PRX_RERANK_PROVIDER=none` |

### الجمع بين التضمين وإعادة الترتيب

إعداد شائع عالي الجودة يجمع بين تضمينات Jina وإعادة ترتيب Cohere:

```bash
# Embedding
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3

# Reranking
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

يستفيد هذا الإعداد من تضمينات Jina متعددة اللغات السريعة للاسترجاع الواسع ومعيد الترتيب عالي الدقة من Cohere للترتيب النهائي.

### الخطوات التالية

- [نماذج التضمين](#embedding-models) -- خيارات نموذج التضمين في المرحلة الأولى
- [مرجع الإعداد](/ar/memory/configuration/) -- جميع متغيرات البيئة
