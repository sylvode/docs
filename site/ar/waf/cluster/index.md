---
title: نظرة عامة على وضع الكتلة
description: "وضع الكتلة في WAF للتوسع الأفقي. اتصال بين العقد مبني على QUIC وانتخاب قائد مستوحى من Raft ومزامنة تلقائية للقواعد/الإعداد وإدارة شهادات mTLS."
---
# وضع الكتلة

يدعم WAF نشرات كتلة متعددة العقد للتوسع الأفقي والتوافر العالي. يستخدم وضع الكتلة اتصالاً بين العقد مستنداً إلى QUIC وانتخاب قائد مستوحى من Raft ومزامنة تلقائية للقواعد والإعداد وأحداث الأمن عبر جميع العقد.

::: info
وضع الكتلة اختياري بالكامل. افتراضياً، يعمل WAF في وضع مستقل بدون أي حمل للكتلة. فعِّله بإضافة قسم `[cluster]` إلى إعدادك.
:::

## البنية المعمارية

تتكون كتلة WAF من عقدة **رئيسية** واحدة وعقدة **عاملة** واحدة أو أكثر:

```mermaid
graph TB
    subgraph Cluster["WAF Cluster"]
        MAIN["Main Node (node-a)<br/>Leader Election + Config Source"]
        WORKER1["Worker Node (node-b)<br/>Traffic Processing"]
        WORKER2["Worker Node (node-c)<br/>Traffic Processing"]
    end

    DB["PostgreSQL<br/>(Shared or Replicated)"]

    MAIN <-->|QUIC + mTLS| WORKER1
    MAIN <-->|QUIC + mTLS| WORKER2
    MAIN --> DB
    WORKER1 --> DB
    WORKER2 --> DB
```

### أدوار العقد

| الدور | الوصف |
|------|-------------|
| `main` | يحتوي على الإعداد الموثوق ومجموعة القواعد. يدفع التحديثات إلى العمال. يشارك في انتخاب القائد. |
| `worker` | يُعالج الحركة ويطبِّق خط أنابيب WAF. يستقبل تحديثات الإعداد والقواعد من العقدة الرئيسية. يدفع أحداث الأمن إلى الرئيسية. |
| `auto` | يشارك في انتخاب القائد المستوحى من Raft. يمكن لأي عقدة أن تصبح الرئيسية. |

## ما يُزامَن

| البيانات | الاتجاه | الفترة |
|------|-----------|----------|
| القواعد | الرئيسية إلى العمال | كل 10 ثوانٍ (قابل للتهيئة) |
| الإعداد | الرئيسية إلى العمال | كل 30 ثانية (قابل للتهيئة) |
| أحداث الأمن | العمال إلى الرئيسية | كل 5 ثوانٍ أو 100 حدث (أيهما أسرع) |
| الإحصاءات | العمال إلى الرئيسية | كل 10 ثوانٍ |

## الاتصال بين العقد

تستخدم جميع اتصالات الكتلة QUIC (عبر Quinn) عبر UDP مع TLS المتبادل (mTLS):

- **المنفذ:** `16851` (الافتراضي)
- **التشفير:** mTLS مع شهادات مُنشأة تلقائياً أو مُهيَّأة مسبقاً
- **البروتوكول:** بروتوكول ثنائي مخصص عبر تدفقات QUIC
- **الاتصال:** دائم مع إعادة الاتصال التلقائي

## انتخاب القائد

عند إعداد `role = "auto"`، تستخدم العقد بروتوكول انتخاب مستوحى من Raft:

| المعامل | الافتراضي | الوصف |
|-----------|---------|-------------|
| `timeout_min_ms` | `150` | الحد الأدنى لمهلة الانتخاب (نطاق عشوائي) |
| `timeout_max_ms` | `300` | الحد الأقصى لمهلة الانتخاب (نطاق عشوائي) |
| `heartbeat_interval_ms` | `50` | فترة نبضة القلب من الرئيسية إلى العمال |
| `phi_suspect` | `8.0` | عتبة الشك لكاشف فشل phi accrual |
| `phi_dead` | `12.0` | عتبة الموت لكاشف فشل phi accrual |

عندما تصبح العقدة الرئيسية غير متاحة، ينتظر العمال مهلة عشوائية ضمن النطاق المُهيَّأ قبل بدء الانتخاب. أول عقدة تحصل على أغلبية الأصوات تصبح الرئيسية الجديدة.

## مراقبة الصحة

يعمل فاحص صحة الكتلة على كل عقدة ويراقب الاتصال بالنظراء:

```toml
[cluster.health]
check_interval_secs   = 5    # Health check frequency
max_missed_heartbeats = 3    # Mark peer as unhealthy after N misses
```

تُستبعَد العقد غير الصحية من الكتلة حتى تتعافى وتُعيد المزامنة.

## إدارة الشهادات

تُصادق عقد الكتلة على بعضها باستخدام شهادات mTLS:

- **وضع الإنشاء التلقائي:** تُنشئ العقدة الرئيسية شهادة CA وتوقِّع شهادات العقد تلقائياً عند أول تشغيل. تستقبل العقد العاملة شهاداتها خلال عملية الانضمام.
- **الوضع المُهيَّأ مسبقاً:** تُنشأ الشهادات بدون اتصال وتُوزَّع على كل عقدة قبل التشغيل.

```toml
[cluster.crypto]
ca_cert        = "/certs/cluster-ca.pem"
node_cert      = "/certs/node-a.pem"
node_key       = "/certs/node-a.key"
auto_generate  = true
ca_validity_days    = 3650   # 10 years
node_validity_days  = 365    # 1 year
renewal_before_days = 7      # Auto-renew 7 days before expiry
```

## الخطوات التالية

- [نشر الكتلة](#deployment) -- دليل إعداد متعدد العقد خطوة بخطوة
- [مرجع الإعداد](/ar/waf/configuration/#reference) -- جميع مفاتيح إعداد الكتلة
- [استكشاف الأخطاء](/ar/waf/troubleshooting/) -- مشكلات الكتلة الشائعة

---

## نشر الكتلة {#deployment}

يرشدك هذا الدليل خلال نشر كتلة WAF من ثلاث عقد مع عقدة رئيسية واحدة وعقدتين عاملتين.

### المتطلبات الأولية

- ثلاثة خوادم (أو مضيفات Docker) مع اتصال شبكي على المنفذ UDP `16851`
- PostgreSQL 16+ متاحة من جميع العقد (مشتركة أو مُكررة)
- ملف WAF الثنائي مثبَّت على كل عقدة (أو صور Docker متاحة)

### الخطوة 1: توليد شهادات الكتلة

ولِّد شهادات CA وشهادات العقد باستخدام حاوية cert-init أو يدوياً بـ OpenSSL.

**باستخدام Docker Compose (موصى به):**

يتضمن المستودع ملف `docker-compose.cluster.yml` يتعامل مع توليد الشهادات:

```bash
# توليد الشهادات
docker compose -f docker-compose.cluster.yml run --rm cert-init
```

يُنشئ هذا شهادات في مجلد مشترك:

```
cluster_certs/
├── cluster-ca.pem      # CA certificate
├── cluster-ca.key      # CA private key (main node only)
├── node-a.pem          # Main node certificate
├── node-a.key          # Main node private key
├── node-b.pem          # Worker node B certificate
├── node-b.key          # Worker node B private key
├── node-c.pem          # Worker node C certificate
└── node-c.key          # Worker node C private key
```

**باستخدام auto_generate:**

بديلاً، اضبط `auto_generate = true` على العقدة الرئيسية. ستستقبل العقد العاملة الشهادات خلال عملية الانضمام:

```toml
[cluster.crypto]
auto_generate = true
```

### الخطوة 2: إعداد العقدة الرئيسية

أنشئ `configs/cluster-node-a.toml`:

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-a"
role        = "main"
listen_addr = "0.0.0.0:16851"
seeds       = []                # Main has no seeds

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
ca_key    = "/certs/cluster-ca.key"   # Main holds the CA key
node_cert = "/certs/node-a.pem"
node_key  = "/certs/node-a.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5
stats_interval_secs        = 10
events_queue_size          = 10000

[cluster.election]
timeout_min_ms        = 150
timeout_max_ms        = 300
heartbeat_interval_ms = 50

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### الخطوة 3: إعداد العقد العاملة

أنشئ `configs/cluster-node-b.toml` (وبالمثل لـ node-c):

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-b"
role        = "worker"
listen_addr = "0.0.0.0:16851"
seeds       = ["node-a:16851"]    # Points to the main node

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
node_cert = "/certs/node-b.pem"
node_key  = "/certs/node-b.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### الخطوة 4: بدء تشغيل الكتلة

**بـ Docker Compose:**

```bash
docker compose -f docker-compose.cluster.yml up -d
```

**يدوياً:**

ابدأ العقد بالترتيب: قاعدة البيانات أولاً، ثم الرئيسية، ثم العمال:

```bash
# على كل عقدة
prx-waf -c /etc/waf/config.toml run
```

### الخطوة 5: التحقق من الكتلة

تحقق من حالة الكتلة من أي عقدة:

```bash
# عبر واجهة المستخدم الإدارية -- انتقل إلى لوحة تحكم الكتلة

# عبر API
curl -H "Authorization: Bearer $TOKEN" http://node-a:9527/api/cluster/status
```

الاستجابة المتوقعة:

```json
{
  "cluster_enabled": true,
  "node_id": "node-a",
  "role": "main",
  "peers": [
    {"node_id": "node-b", "role": "worker", "status": "healthy"},
    {"node_id": "node-c", "role": "worker", "status": "healthy"}
  ],
  "sync": {
    "last_rule_sync": "2026-03-21T10:00:00Z",
    "last_config_sync": "2026-03-21T10:00:00Z"
  }
}
```

### التكامل مع موازن الحمل

ضع موازن حمل خارجي (مثل HAProxy أو Nginx أو LB سحابي) أمام الكتلة لتوزيع حركة العملاء عبر جميع العقد:

```
                    ┌──── node-a (main)   :80/:443
Client → LB ───────┼──── node-b (worker) :80/:443
                    └──── node-c (worker) :80/:443
```

كل عقدة تُعالج الحركة بشكل مستقل عبر خط أنابيب WAF. العقدة الرئيسية هي أيضاً عقدة معالجة حركة -- ليست مقيَّدة بمهام التنسيق فحسب.

::: tip
استخدم نقطة نهاية `/health` لفحوصات صحة موازن الحمل:
```
GET http://node-a/health → 200 OK
```
:::

### توسيع الكتلة

لإضافة عقدة عاملة جديدة:

1. ولِّد شهادة للعقدة الجديدة (أو استخدم `auto_generate`)
2. هيِّئ العقدة الجديدة بـ `seeds = ["node-a:16851"]`
3. ابدأ تشغيل العقدة -- ستنضم تلقائياً إلى الكتلة وتُزامن

لإزالة عقدة، توقف عنها ببساطة. سيكتشف فاحص صحة الكتلة المغادرة ويستبعدها من المزامنة.

### الخطوات التالية

- [نظرة عامة على وضع الكتلة](/ar/waf/cluster/) -- تفاصيل البنية المعمارية والمزامنة
- [مرجع الإعداد](/ar/waf/configuration/#reference) -- جميع مفاتيح إعداد الكتلة
- [استكشاف الأخطاء](/ar/waf/troubleshooting/) -- مشكلات نشر الكتلة الشائعة
