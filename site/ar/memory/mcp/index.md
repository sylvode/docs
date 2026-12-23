---
title: تكامل MCP
description: "تكامل بروتوكول MCP في Memory، الأدوات المدعومة، الموارد، القوالب، وأوضاع النقل."
---
# تكامل MCP

Memory مبني كخادم MCP (Model Context Protocol) أصلي. يعرض عمليات الذاكرة كأدوات MCP، ومهارات الحوكمة كموارد MCP، وقوالب حمولة للتفاعلات الموحدة مع الذاكرة.

## أوضاع النقل

### stdio

يتواصل نقل stdio عبر المدخل/المخرج القياسي، مما يجعله مثالياً للتكامل المباشر مع عملاء MCP مثل Claude Code وCodex وOpenClaw.

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

### HTTP

يوفر نقل HTTP خادماً يمكن الوصول إليه عبر الشبكة مع نقاط نهاية تشغيلية إضافية.

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

نقاط نهاية HTTP فقط:

| نقطة النهاية | الوصف |
|------------|-------|
| `GET /health` | فحص الصحة |
| `GET /metrics` | مقاييس Prometheus |
| `GET /metrics/summary` | ملخص مقاييس JSON |
| `POST /mcp/session/renew` | تجديد جلسة البث |

## إعداد عميل MCP

أضف Memory إلى ملف إعداد عميل MCP الخاص بك:

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/data/memory-db.json"
      }
    }
  }
}
```

::: tip
استخدم مسارات مطلقة لكل من `command` و`PRX_MEMORY_DB` لتجنب مشكلات تحليل المسار.
:::

## أدوات MCP

يعرض Memory الأدوات التالية من خلال واجهة `tools/call` الخاصة بـ MCP:

### عمليات الذاكرة الجوهرية

| الأداة | الوصف |
|--------|-------|
| `memory_store` | تخزين إدخال ذاكرة جديد مع نص ونطاق ووسوم وبيانات وصفية |
| `memory_recall` | استرجاع الذكريات المطابقة لاستعلام باستخدام البحث المعجمي والمتجهي ومعاد الترتيب |
| `memory_update` | تحديث إدخال ذاكرة موجود |
| `memory_forget` | حذف إدخال ذاكرة بالمعرف |

### العمليات المجمعة

| الأداة | الوصف |
|--------|-------|
| `memory_export` | تصدير جميع الذكريات إلى تنسيق JSON قابل للنقل |
| `memory_import` | استيراد الذكريات من تصدير |
| `memory_migrate` | الترحيل بين واجهات التخزين |
| `memory_reembed` | إعادة تضمين جميع الذكريات بنموذج التضمين الحالي |
| `memory_compact` | ضغط التخزين وتحسينه |

### التطور

| الأداة | الوصف |
|--------|-------|
| `memory_evolve` | تطوير الذاكرة باستخدام قبول التدريب/الاحتجاز مع بوابات القيود |

### اكتشاف المهارات

| الأداة | الوصف |
|--------|-------|
| `memory_skill_manifest` | إعادة مانيفست المهارات لمهارات الحوكمة |

## موارد MCP

يعرض Memory حزم مهارات الحوكمة كموارد MCP:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/list", "params": {}}
```

قراءة مورد محدد:

```json
{"jsonrpc": "2.0", "id": 2, "method": "resources/read", "params": {"uri": "prx://skills/governance"}}
```

## قوالب الموارد

تساعد قوالب الحمولة العملاء على بناء عمليات ذاكرة موحدة:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/templates/list", "params": {}}
```

استخدام قالب لتوليد حمولة تخزين:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "resources/read",
  "params": {
    "uri": "prx://templates/memory-store?text=Pitfall:+always+handle+errors&scope=global"
  }
}
```

## جلسات البث

يدعم نقل HTTP أحداث Server-Sent (SSE) للاستجابات البث. الجلسات لها TTL قابل للتكوين:

```bash
PRX_MEMORY_STREAM_SESSION_TTL_MS=300000  # 5 minutes
```

تجديد جلسة قبل انتهاء صلاحيتها:

```bash
curl -X POST "http://127.0.0.1:8787/mcp/session/renew?session=SESSION_ID"
```

## ملفات التوحيد الشخصية

يدعم Memory ملفَّين شخصيَّين للتوحيد يتحكمان في كيفية وسم الذكريات والتحقق منها:

| الملف الشخصي | الوصف |
|------------|-------|
| `zero-config` | قيود دنيا، يقبل أي وسوم ونطاقات (الافتراضي) |
| `governed` | تطبيع صارم للوسوم وحدود النسب وقيود الجودة |

```bash
PRX_MEMORY_STANDARD_PROFILE=governed
PRX_MEMORY_DEFAULT_PROJECT_TAG=my-project
PRX_MEMORY_DEFAULT_TOOL_TAG=mcp
PRX_MEMORY_DEFAULT_DOMAIN_TAG=backend
```

## الخطوات التالية

- [البدء السريع](/ar/memory/getting-started/installation#quickstart) -- أولى عمليات التخزين والاسترجاع
- [مرجع الإعداد](/ar/memory/configuration/) -- جميع متغيرات البيئة
- [استكشاف الأخطاء](/ar/memory/troubleshooting/) -- مشكلات MCP الشائعة

---

## مرجع Rust API {#api}

يُنظَّم Memory كمساحة عمل Rust تتضمن سبع حزم. كل حزمة توفر واجهة برمجية مركّزة يمكن استخدامها بشكل مستقل أو تأليفها معاً.

### نظرة عامة على الحزم

#### prx-memory-core

البدائيات الجوهرية للنطاق: التقييم والتطور وتمثيل إدخال الذاكرة.

```toml
[dependencies]
prx-memory-core = "0.1"
```

الأنواع الرئيسية:
- هياكل إدخال الذاكرة مع النص والنطاق والوسوم والأهمية والبيانات الوصفية.
- بدائيات التقييم لترتيب الصلة.
- أنواع التطور لاختبار قبول التدريب/الاحتجاز.

#### prx-memory-embed

تجريد مزوّد التضمين والمحوّلات.

```toml
[dependencies]
prx-memory-embed = "0.1"
```

يوفر سمة غير متزامنة تنفّذها جميع مزودي التضمين:

```rust
// Conceptual API (simplified)
#[async_trait]
pub trait EmbedProvider: Send + Sync {
    async fn embed(&self, texts: &[&str]) -> Result<Vec<Vec<f32>>, EmbedError>;
}
```

التطبيقات المدمجة:
- `OpenAiCompatibleProvider` -- أي واجهة برمجة تضمين متوافقة مع OpenAI
- `JinaProvider` -- تضمينات Jina AI
- `GeminiProvider` -- تضمينات Google Gemini

#### prx-memory-rerank

تجريد مزوّد إعادة الترتيب والمحوّلات.

```toml
[dependencies]
prx-memory-rerank = "0.1"
```

يوفر سمة غير متزامنة لإعادة الترتيب:

```rust
// Conceptual API (simplified)
#[async_trait]
pub trait RerankProvider: Send + Sync {
    async fn rerank(
        &self,
        query: &str,
        documents: &[&str],
    ) -> Result<Vec<RerankResult>, RerankError>;
}
```

التطبيقات المدمجة:
- `JinaReranker`
- `CohereReranker`
- `PineconeReranker`

#### prx-memory-ai

تجريد مزوّد موحد يؤلف التضمين وإعادة الترتيب.

```toml
[dependencies]
prx-memory-ai = "0.1"
```

توفر هذه الحزمة نقطة دخول واحدة لإعداد مزودَي التضمين وإعادة الترتيب من متغيرات البيئة.

#### prx-memory-skill

حمولات مهارات الحوكمة المدمجة لتوزيع موارد MCP.

```toml
[dependencies]
prx-memory-skill = "0.1"
```

توفر تعريفات مهارات ثابتة وقوالب حمولة قابلة للاكتشاف من خلال بروتوكول موارد MCP.

#### prx-memory-storage

محرك التخزين المستمر المحلي.

```toml
[dependencies]
prx-memory-storage = "0.1"

# With LanceDB support
[dependencies]
prx-memory-storage = { version = "0.1", features = ["lancedb-backend"] }
```

يوفر تطبيقات سمة التخزين لـ:
- التخزين القائم على ملفات JSON
- SQLite مع أعمدة المتجهات
- LanceDB (اختياري، خلف علامة ميزة)

#### prx-memory-mcp

سطح خادم MCP الذي يجمع جميع الحزم الأخرى في خادم قابل للتشغيل.

```toml
[dependencies]
prx-memory-mcp = "0.1"
```

عادةً لا تُستخدم هذه الحزمة كاعتمادية مكتبة -- إنها توفر ثنائي `prx-memoryd`.

### معالجة الأخطاء

تستخدم جميع الحزم `thiserror` لتعدادات أخطاء مكتوبة. تتشعب الأخطاء باستخدام المعامل `?` ولا تُحوَّل أبداً إلى حالات ذعر في كود الإنتاج.

```rust
// Example error pattern
use thiserror::Error;

#[derive(Error, Debug)]
pub enum EmbedError {
    #[error("API request failed: {0}")]
    Request(#[from] reqwest::Error),
    #[error("API key not configured")]
    MissingApiKey,
    #[error("Unexpected response: {0}")]
    Response(String),
}
```

### التزامن

- تستخدم mutex المتزامنة `parking_lot::Mutex` (بدون تسمم).
- تستخدم mutex غير المتزامنة `tokio::sync::Mutex`.
- `std::sync::Mutex` محظور في كود الإنتاج.
- البيانات غير القابلة للتغيير المشتركة تستخدم `Arc<str>` أو `Arc<T>`.

### الاعتماديات

جميع طلبات الشبكة تستخدم `reqwest` مع `rustls-tls` (لا اعتمادية على OpenSSL). تستخدم التسلسل `serde` و`serde_json`.

### الخطوات التالية

- [نماذج التضمين](/ar/memory/embedding/#embedding-models) -- الإعداد الخاص بالمزوّد
- [واجهات التخزين](/ar/memory/storage/) -- تطبيقات سمة التخزين
- [مرجع الإعداد](/ar/memory/configuration/) -- مرجع متغيرات البيئة
