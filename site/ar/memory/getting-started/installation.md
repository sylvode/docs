---
title: التثبيت
description: "تثبيت Memory من المصدر باستخدام Cargo، أو بناء ثنائي الخادم لوسائل نقل stdio وHTTP."
---
# التثبيت

يُوزَّع Memory كمساحة عمل Rust. المنتج الأساسي هو ثنائي الخادم `prx-memoryd` من حزمة `prx-memory-mcp`.

::: tip موصى به
البناء من المصدر يمنحك أحدث الميزات ويتيح لك تفعيل واجهات التخزين الاختيارية مثل LanceDB.
:::

## المتطلبات الأساسية

| المتطلب | الحد الأدنى | ملاحظات |
|---------|------------|---------|
| Rust | سلسلة أدوات مستقرة | التثبيت عبر [rustup](https://rustup.rs/) |
| نظام التشغيل | Linux، macOS، Windows (WSL2) | أي منصة يدعمها Rust |
| Git | 2.30+ | لاستنساخ المستودع |
| مساحة القرص | 100 ميغابايت | الثنائي + الاعتماديات |
| الذاكرة العشوائية | 256 ميغابايت | يُوصى بالمزيد لقواعد بيانات الذاكرة الكبيرة |

## الطريقة 1: البناء من المصدر (موصى به)

استنسخ المستودع وابنه في وضع الإصدار:

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build --release -p prx-memory-mcp --bin prx-memoryd
```

الثنائي موجود في `target/release/prx-memoryd`. انسخه إلى PATH:

```bash
sudo cp target/release/prx-memoryd /usr/local/bin/prx-memoryd
```

### خيارات البناء

| علامة الميزة | الافتراضي | الوصف |
|-------------|----------|-------|
| `lancedb-backend` | معطل | واجهة تخزين LanceDB المتجهية |

للبناء مع دعم LanceDB:

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

::: warning اعتماديات البناء
على Debian/Ubuntu قد تحتاج إلى:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
على macOS، يلزم توفر أدوات سطر أوامر Xcode:
```bash
xcode-select --install
```
:::

## الطريقة 2: تثبيت Cargo

إذا كان Rust مثبتاً، يمكنك التثبيت مباشرةً:

```bash
cargo install --git https://github.com/sylvode/memory.git prx-memory-mcp --bin prx-memoryd
```

يجمع هذا من المصدر ويضع ثنائي `prx-memoryd` في `~/.cargo/bin/`.

## الطريقة 3: الاستخدام كمكتبة

لاستخدام حزم Memory كاعتماديات في مشروع Rust الخاص بك، أضفها إلى `Cargo.toml`:

```toml
[dependencies]
prx-memory-core = "0.1"
prx-memory-embed = "0.1"
prx-memory-rerank = "0.1"
prx-memory-storage = "0.1"
```

## التحقق من التثبيت

بعد البناء، تحقق من تشغيل الثنائي:

```bash
prx-memoryd --help
```

اختبر جلسة stdio أساسية:

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

اختبر جلسة HTTP:

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

افحص نقطة نهاية الصحة:

```bash
curl -sS http://127.0.0.1:8787/health
```

## إعداد التطوير

للتطوير والاختبار، استخدم سير عمل Rust القياسي:

```bash
# Format
cargo fmt --all

# Lint
cargo clippy --all-targets --all-features -- -D warnings

# Test
cargo test --all-targets --all-features

# Check (fast feedback)
cargo check --all-targets --all-features
```

## إلغاء التثبيت

```bash
# Remove the binary
sudo rm /usr/local/bin/prx-memoryd
# Or if installed via Cargo
cargo uninstall prx-memory-mcp

# Remove data files
rm -rf ./data/memory-db.json
```

## الخطوات التالية

- [البدء السريع](#quickstart) -- تشغيل Memory في 5 دقائق
- [الإعداد](/ar/memory/configuration/) -- جميع متغيرات البيئة والملفات الشخصية
- [تكامل MCP](/ar/memory/mcp/) -- الاتصال بعميل MCP الخاص بك

---

## البدء السريع {#quickstart}

يرشدك هذا الدليل خلال بناء Memory وتشغيل الخادم وإجراء أول عمليات التخزين والاسترجاع.

### 1. بناء الخادم

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build -p prx-memory-mcp --bin prx-memoryd
```

### 2. بدء تشغيل الخادم

#### الخيار أ: نقل stdio

للتكامل المباشر مع عميل MCP:

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

#### الخيار ب: نقل HTTP

للوصول عبر الشبكة مع فحوصات الصحة والمقاييس:

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

تحقق من تشغيل الخادم:

```bash
curl -sS http://127.0.0.1:8787/health
```

### 3. إعداد عميل MCP

أضف Memory إلى إعداد عميل MCP الخاص بك. على سبيل المثال، في Claude Code أو Codex:

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/memory/target/release/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/memory/data/memory-db.json"
      }
    }
  }
}
```

::: tip
استبدل `/path/to/memory` بالمسار الفعلي حيث استنسخت المستودع.
:::

### 4. تخزين ذاكرة

أرسل طلب أداة `memory_store` عبر عميل MCP الخاص بك أو مباشرةً عبر JSON-RPC:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_store",
    "arguments": {
      "text": "Always use parameterized queries for SQL to prevent injection attacks",
      "scope": "global",
      "tags": ["security", "sql", "best-practice"]
    }
  }
}
```

### 5. استرجاع الذكريات

استرجع الذكريات ذات الصلة باستخدام `memory_recall`:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "memory_recall",
    "arguments": {
      "query": "SQL security best practices",
      "scope": "global",
      "limit": 5
    }
  }
}
```

يعيد النظام الذكريات مرتبةً حسب الصلة باستخدام مزيج من المطابقة المعجمية ودرجات الأهمية والحداثة.

### 6. تفعيل البحث الدلالي (اختياري)

للاسترجاع الدلالي القائم على المتجهات، اضبط مزوّد التضمين:

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_jina_api_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

مع تفعيل التضمين، تستخدم استعلامات الاسترجاع التشابه المتجهي بالإضافة إلى المطابقة المعجمية، مما يحسن جودة الاسترجاع بشكل كبير للاستعلامات باللغة الطبيعية.

### 7. تفعيل إعادة الترتيب (اختياري)

أضف معيد ترتيب لتحسين دقة الاسترجاع أكثر:

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_embed_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_RERANK_PROVIDER=cohere \
PRX_RERANK_API_KEY=your_cohere_key \
PRX_RERANK_MODEL=rerank-v3.5 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

### أدوات MCP المتاحة

| الأداة | الوصف |
|--------|-------|
| `memory_store` | تخزين إدخال ذاكرة جديد |
| `memory_recall` | استرجاع الذكريات بالاستعلام |
| `memory_update` | تحديث ذاكرة موجودة |
| `memory_forget` | حذف إدخال ذاكرة |
| `memory_export` | تصدير جميع الذكريات |
| `memory_import` | استيراد الذكريات من التصدير |
| `memory_migrate` | ترحيل تنسيق التخزين |
| `memory_reembed` | إعادة تضمين الذكريات بنموذج جديد |
| `memory_compact` | ضغط التخزين وتحسينه |
| `memory_evolve` | تطوير الذاكرة مع التحقق بالاحتجاز |
| `memory_skill_manifest` | اكتشاف المهارات المتاحة |

### الخطوات التالية

- [محرك التضمين](/ar/memory/embedding/) -- استكشاف مزودي التضمين ومعالجة الدفعات
- [إعادة الترتيب](/ar/memory/embedding/#reranking) -- إعداد إعادة الترتيب في المرحلة الثانية
- [واجهات التخزين](/ar/memory/storage/) -- الاختيار بين تخزين JSON وSQLite
- [مرجع الإعداد](/ar/memory/configuration/) -- جميع متغيرات البيئة
