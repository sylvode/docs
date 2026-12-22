---
title: نظرة عامة على البوابة
description: "بوابة الوكيل العكسي لـ WAF المبنية على Pingora. HTTP/1.1 وHTTP/2 وHTTP/3 عبر QUIC وموازنة الحمل والتخزين المؤقت للاستجابات وأنفاق WebSocket وأتمتة SSL."
---
# البوابة

يُبنى WAF على [Pingora](https://github.com/cloudflare/pingora)، مكتبة وكيل HTTP من Cloudflare بـ Rust. تتعامل البوابة مع جميع الحركة الواردة وتوجِّه الطلبات إلى الخوادم الخلفية وتطبِّق خط أنابيب كشف WAF قبل الإعادة إلى الخادم الخلفي.

## دعم البروتوكولات

| البروتوكول | الحالة | ملاحظات |
|----------|--------|-------|
| HTTP/1.1 | مدعوم | الافتراضي |
| HTTP/2 | مدعوم | ترقية تلقائية عبر ALPN |
| HTTP/3 (QUIC) | اختياري | عبر مكتبة Quinn، يتطلب إعداد `[http3]` |
| WebSocket | مدعوم | وكالة ثنائية الاتجاه كاملة |

## الميزات الرئيسية

### موازنة الحمل

يوزِّع WAF الحركة عبر الخوادم الخلفية باستخدام موازنة حمل round-robin مرجحة. يمكن لكل إدخال مضيف تحديد خوادم خلفية متعددة بأوزان نسبية:

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
guard_status = true
```

يمكن أيضاً إدارة المضيفين عبر واجهة المستخدم الإدارية أو REST API على `/api/hosts`.

### التخزين المؤقت للاستجابات

تتضمن البوابة ذاكرة تخزين مؤقت LRU في الذاكرة مستندة إلى moka لتقليل الحمل على الخوادم الخلفية:

```toml
[cache]
enabled          = true
max_size_mb      = 256       # Maximum cache size
default_ttl_secs = 60        # Default TTL for cached responses
max_ttl_secs     = 3600      # Maximum TTL cap
```

تحترم ذاكرة التخزين المؤقت رؤوس HTTP القياسية (`Cache-Control` و`Expires` و`ETag` و`Last-Modified`) وتدعم إبطال التخزين المؤقت عبر API الإدارة.

### الأنفاق العكسية

يمكن لـ WAF إنشاء أنفاق عكسية مستندة إلى WebSocket (مشابهة لـ Cloudflare Tunnels) لكشف الخدمات الداخلية دون فتح منافذ جدار الحماية الواردة:

```bash
# سرد الأنفاق النشطة
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/tunnels

# إنشاء نفق
curl -X POST -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"internal-api","target":"http://192.168.1.10:3000"}' \
  http://localhost:9527/api/tunnels
```

### منع الارتباط الساخن

تدعم البوابة حماية الارتباط الساخن المستندة إلى Referer لكل مضيف. عند التفعيل، تُحجب الطلبات التي لا تحتوي على رأس Referer صالح من النطاق المُهيَّأ. يُهيَّأ هذا لكل مضيف في واجهة المستخدم الإدارية أو عبر API.

## البنية المعمارية

```mermaid
graph LR
    CLIENT["Client"] --> LISTEN["Pingora Listener<br/>TCP / TLS / QUIC"]
    LISTEN --> WAF["WAF Engine<br/>16 Phases"]
    WAF -->|pass| CACHE{"Cache<br/>Hit?"}
    CACHE -->|hit| RESP["Response"]
    CACHE -->|miss| LB["Load Balancer<br/>Weighted Round-Robin"]
    LB --> UP1["Upstream 1"]
    LB --> UP2["Upstream 2"]
    LB --> UP3["Upstream N"]
    UP1 --> RESP
    UP2 --> RESP
    UP3 --> RESP
```

## الخطوات التالية

- [الوكيل العكسي](#reverse-proxy) -- إعداد توجيه الخادم الخلفي وموازنة الحمل بالتفصيل
- [SSL/TLS](#ssl-tls) -- إعداد HTTPS وLet's Encrypt وHTTP/3
- [مرجع الإعداد](/ar/waf/configuration/#reference) -- جميع مفاتيح إعداد البوابة

---

## إعداد الوكيل العكسي {#reverse-proxy}

يعمل WAF كوكيل عكسي يُحيل طلبات العملاء إلى خوادم الواجهة الخلفية بعد مرورها عبر خط أنابيب كشف WAF. تغطي هذه الصفحة توجيه المضيف وموازنة الحمل وإعداد الوكيل.

### إعداد المضيف

يتطلب كل نطاق محمي إدخال مضيف يُربط الطلبات الواردة بخادم خلفي. يمكن إعداد المضيفين بثلاث طرق:

#### عبر ملف إعداد TOML

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
ssl         = false
guard_status = true
```

#### عبر واجهة المستخدم الإدارية

1. انتقل إلى **Hosts** في الشريط الجانبي
2. انقر **Add Host**
3. أدخِل تفاصيل المضيف
4. انقر **Save**

#### عبر REST API

```bash
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "10.0.0.1",
    "remote_port": 8080,
    "ssl": false,
    "guard_status": true
  }'
```

### حقول المضيف

| الحقل | النوع | مطلوب | الوصف |
|-------|------|----------|-------------|
| `host` | `string` | نعم | اسم النطاق للمطابقة (مثل `example.com`) |
| `port` | `integer` | نعم | المنفذ للاستماع عليه (عادةً `80` أو `443`) |
| `remote_host` | `string` | نعم | IP أو اسم مضيف الخادم الخلفي |
| `remote_port` | `integer` | نعم | منفذ الخادم الخلفي |
| `ssl` | `boolean` | لا | هل يستخدم الخادم الخلفي HTTPS (الافتراضي: `false`) |
| `guard_status` | `boolean` | لا | تفعيل حماية WAF لهذا المضيف (الافتراضي: `true`) |

### موازنة الحمل

يستخدم WAF موازنة حمل round-robin مرجحة عبر الخوادم الخلفية. عند إعداد خوادم خلفية متعددة لمضيف، تُوزَّع الحركة بشكل متناسب وفق أوزانها.

::: info
يمكن إعداد خوادم خلفية متعددة لكل مضيف عبر واجهة المستخدم الإدارية أو API. يدعم ملف إعداد TOML إدخالات مضيف بخادم خلفي واحد.
:::

### رؤوس الطلب

يُضيف WAF تلقائياً رؤوس وكيل قياسية إلى الطلبات المُحالة:

| الرأس | القيمة |
|--------|-------|
| `X-Real-IP` | عنوان IP الأصلي للعميل |
| `X-Forwarded-For` | IP العميل (مُلحَق بالسلسلة الموجودة) |
| `X-Forwarded-Proto` | `http` أو `https` |
| `X-Forwarded-Host` | قيمة رأس Host الأصلية |

### حد حجم جسم الطلب

يتحكم إعداد الأمن في الحجم الأقصى لجسم الطلب:

```toml
[security]
max_request_body_bytes = 10485760  # 10 MB
```

تُرفض الطلبات التي تتجاوز هذا الحد بـ 413 Payload Too Large قبل الوصول إلى خط أنابيب WAF.

### إدارة المضيفين

#### سرد جميع المضيفين

```bash
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/hosts
```

#### تحديث مضيف

```bash
curl -X PUT http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"guard_status": false}'
```

#### حذف مضيف

```bash
curl -X DELETE http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN"
```

### قواعد IP

يدعم WAF قواعد سماح وحجب مستندة إلى IP تُقيَّم في المراحل 1-4 من خط أنابيب الكشف:

```bash
# إضافة قاعدة قائمة سماح IP
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "10.0.0.0/8", "action": "allow"}'

# إضافة قاعدة قائمة حجب IP
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "203.0.113.50", "action": "block"}'
```

### الخطوات التالية

- [SSL/TLS](#ssl-tls) -- تفعيل HTTPS مع Let's Encrypt
- [نظرة عامة على البوابة](/ar/waf/gateway/) -- التخزين المؤقت للاستجابات والأنفاق العكسية
- [مرجع الإعداد](/ar/waf/configuration/#reference) -- جميع مفاتيح إعداد الوكيل

---

## إعداد SSL/TLS {#ssl-tls}

يدعم WAF إدارة شهادات TLS التلقائية عبر Let's Encrypt (ACME v2) وإعداد الشهادات اليدوي وHTTP/3 عبر QUIC. تغطي هذه الصفحة جميع إعدادات المتعلقة بـ HTTPS.

### الشهادات التلقائية (Let's Encrypt)

يستخدم WAF مكتبة `instant-acme` للحصول على شهادات TLS وتجديدها تلقائياً من Let's Encrypt. عند إعداد مضيف مع تفعيل SSL، سيقوم WAF بـ:

1. الاستجابة لتحديات ACME HTTP-01 على المنفذ 80
2. الحصول على شهادة من Let's Encrypt
3. تخزين الشهادة في قاعدة البيانات
4. التجديد التلقائي قبل انتهاء الصلاحية

::: tip
لكي تعمل الشهادات التلقائية، يجب أن يكون المنفذ 80 متاحاً من الإنترنت للتحقق من تحدي ACME HTTP-01.
:::

### الشهادات اليدوية

للبيئات التي لا يناسبها ACME التلقائي، هيِّئ الشهادات يدوياً:

```toml
[http3]
cert_pem = "/etc/waf/tls/cert.pem"
key_pem  = "/etc/waf/tls/key.pem"
```

يمكنك أيضاً رفع الشهادات عبر واجهة المستخدم الإدارية:

1. انتقل إلى **SSL Certificates** في الشريط الجانبي
2. انقر **Upload Certificate**
3. أدخِل سلسلة الشهادات (PEM) والمفتاح الخاص (PEM)
4. اربط الشهادة بمضيف

أو عبر API:

```bash
curl -X POST http://localhost:9527/api/certificates \
  -H "Authorization: Bearer $TOKEN" \
  -F "cert=@/path/to/cert.pem" \
  -F "key=@/path/to/key.pem" \
  -F "host=example.com"
```

### مُستمع TLS

يستمع WAF لحركة HTTPS على عنوان TLS المُهيَّأ:

```toml
[proxy]
listen_addr     = "0.0.0.0:80"      # HTTP
listen_addr_tls = "0.0.0.0:443"     # HTTPS
```

### HTTP/3 (QUIC)

يدعم WAF HTTP/3 عبر مكتبة Quinn QUIC. فعِّله في الإعداد:

```toml
[http3]
enabled     = true
listen_addr = "0.0.0.0:443"
cert_pem    = "/etc/waf/tls/cert.pem"
key_pem     = "/etc/waf/tls/key.pem"
```

::: warning
يتطلب HTTP/3 شهادة TLS صالحة. يجب توفير مسارات الشهادة والمفتاح عند تفعيل HTTP/3. الشهادات التلقائية من Let's Encrypt مدعومة أيضاً لـ HTTP/3.
:::

يعمل HTTP/3 عبر UDP على نفس منفذ HTTPS (443). العملاء الذين يدعمون QUIC سيترقَّون تلقائياً، بينما يعود الآخرون إلى HTTP/2 أو HTTP/1.1 عبر TCP.

### إعادة توجيه HTTPS

لإعادة توجيه جميع حركة HTTP إلى HTTPS، هيِّئ مضيفيك بالمنفذ 80 (HTTP) والمنفذ 443 (HTTPS). سيعيد WAF توجيه طلبات HTTP إلى مقابلاتها من HTTPS تلقائياً عند إعداد SSL لمضيف.

### تخزين الشهادات

تُخزَّن جميع الشهادات (التلقائية واليدوية) في قاعدة بيانات PostgreSQL. يحتوي جدول `certificates` (الترحيل `0003`) على:

- سلسلة الشهادات (PEM)
- المفتاح الخاص (مشفَّر بـ AES-256-GCM)
- اسم النطاق
- تاريخ انتهاء الصلاحية
- معلومات حساب ACME (للتجديد التلقائي)

::: info
تُشفَّر المفاتيح الخاصة في الراحة باستخدام AES-256-GCM. مفتاح التشفير مشتق من الإعداد. لا تخزِّن أبداً مفاتيح خاصة غير مشفَّرة في قاعدة البيانات.
:::

### Docker مع HTTPS

عند التشغيل في Docker، شغِّل المنفذ 443 لحركة TLS:

```yaml
# docker-compose.yml
services:
  waf:
    ports:
      - "80:80"
      - "443:443"
      - "9527:9527"
```

لـ HTTP/3، شغِّل أيضاً منفذ UDP:

```yaml
    ports:
      - "80:80"
      - "443:443/tcp"
      - "443:443/udp"  # HTTP/3 QUIC
      - "9527:9527"
```

### أفضل الممارسات

1. **استخدم دائماً HTTPS في الإنتاج.** يجب أن يخدم HTTP تحديات ACME فقط ويُعيد التوجيه إلى HTTPS.

2. **فعِّل HTTP/3** للعملاء الذين يدعمونه. يوفر QUIC إنشاء اتصال أسرع وأداء أفضل على الشبكات ذات معدل الفقد العالي.

3. **استخدم الشهادات التلقائية** عند الإمكان. شهادات Let's Encrypt مجانية وموثوق بها من جميع المتصفحات ويُجددها WAF تلقائياً.

4. **قيِّد الوصول إلى API الإدارة.** يجب أن يكون API الإدارة متاحاً فقط من الشبكات الموثوقة:

```toml
[security]
admin_ip_allowlist = ["10.0.0.0/8", "172.16.0.0/12"]
```

### الخطوات التالية

- [الوكيل العكسي](#reverse-proxy) -- توجيه الخادم الخلفي وإعداد المضيف
- [نظرة عامة على البوابة](/ar/waf/gateway/) -- التخزين المؤقت للاستجابات والأنفاق
- [وضع الكتلة](/ar/waf/cluster/) -- TLS متعدد العقد مع شهادات mTLS
