---
title: البوابة
description: نظرة عامة على طبقة بوابة PRX التي توفّر واجهات HTTP API وWebSocket وwebhook.
---
# البوابة

بوابة PRX هي الطبقة المواجهة للشبكة التي تعرض قدرات الوكيل عبر عدة بروتوكولات. وهي توفّر واجهات HTTP REST API واتصالات WebSocket للبث الفوري ونقاط webhook للتكاملات المعتمدة على الأحداث.

## نظرة عامة

تعمل البوابة كجزء من daemon في PRX وتتعامل مع:

- **HTTP API** -- نقاط نهاية RESTful لإدارة الجلسات وتنفيذ الأدوات والإعدادات
- **WebSocket** -- بث ثنائي الاتجاه للتفاعلات الفورية مع الوكيل
- **Webhooks** -- إشعارات أحداث صادرة للتكاملات
- **Middleware** -- المصادقة وتحديد المعدّل وCORS وتسجيل الطلبات

## البنية

```
┌─────────────────────────────────┐
│           Gateway                │
│  ┌──────────┐  ┌─────────────┐  │
│  │ HTTP API │  │  WebSocket  │  │
│  └────┬─────┘  └──────┬──────┘  │
│       │               │         │
│  ┌────┴───────────────┴──────┐  │
│  │       Middleware Stack     │  │
│  └────────────┬──────────────┘  │
│               │                  │
│  ┌────────────┴──────────────┐  │
│  │      Agent Runtime         │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘
```

## الإعدادات

```toml
[gateway]
bind = "127.0.0.1:3120"
tls_cert = ""
tls_key = ""

[gateway.cors]
allowed_origins = ["*"]
allowed_methods = ["GET", "POST", "PUT", "DELETE"]
```

## صفحات ذات صلة

- [HTTP API](#http-api)
- [WebSocket](#websocket)
- [Webhooks](#webhooks)
- [Middleware](#middleware)

---

## HTTP API {#http-api}

تعرض بوابة PRX واجهة RESTful HTTP API لإدارة جلسات الوكيل وإرسال الرسائل والاستعلام عن حالة النظام.

### Base URL

افتراضيًا، تتوفر الواجهة على `http://127.0.0.1:3120/api/v1`.

### نقاط النهاية

#### الجلسات

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/sessions` | إنشاء جلسة وكيل جديدة |
| `GET` | `/sessions` | عرض الجلسات النشطة |
| `GET` | `/sessions/:id` | جلب تفاصيل الجلسة |
| `DELETE` | `/sessions/:id` | إنهاء جلسة |

#### الرسائل

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/sessions/:id/messages` | إرسال رسالة إلى الوكيل |
| `GET` | `/sessions/:id/messages` | جلب سجل الرسائل |

#### النظام

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | فحص السلامة |
| `GET` | `/info` | معلومات النظام |
| `GET` | `/metrics` | مقاييس Prometheus |

### المصادقة

تتطلب طلبات API رمز bearer:

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3120/api/v1/sessions
```

### صفحات ذات صلة

- [نظرة عامة على البوابة](/ar/prx/gateway/)
- [WebSocket](#websocket)
- [Middleware](#middleware)

---

## WebSocket {#websocket}

توفر بوابة PRX نقطة نهاية WebSocket لاتصال فوري ثنائي الاتجاه مع جلسات الوكيل. يتيح ذلك بث الاستجابات وتحديثات تنفيذ الأدوات المباشرة والمحادثات التفاعلية.

### الاتصال

اتصل بنقطة نهاية WebSocket على:

```
ws://127.0.0.1:3120/ws/sessions/:id
```

### بروتوكول الرسائل

يتم تبادل الرسائل ككائنات JSON تحتوي حقل `type`:

#### من العميل إلى الخادم

- `message` -- إرسال رسالة مستخدم
- `cancel` -- إلغاء عملية الوكيل الحالية
- `ping` -- ping للإبقاء على الاتصال

#### من الخادم إلى العميل

- `token` -- رمز استجابة متدفقة
- `tool_call` -- الوكيل يستدعي أداة
- `tool_result` -- اكتمل تنفيذ الأداة
- `done` -- اكتملت استجابة الوكيل
- `error` -- حدث خطأ
- `pong` -- استجابة الإبقاء على الاتصال

### الإعدادات

```toml
[gateway.websocket]
max_connections = 100
ping_interval_secs = 30
max_message_size_kb = 1024
```

### صفحات ذات صلة

- [نظرة عامة على البوابة](/ar/prx/gateway/)
- [HTTP API](#http-api)

---

## Webhooks {#webhooks}

يدعم PRX webhooks صادرة لإخطار الخدمات الخارجية بأحداث الوكيل. تُمكّن webhooks من التكامل مع أنظمة CI/CD وأدوات المراقبة وسير العمل المخصص.

### نظرة عامة

عند الإعداد، يرسل PRX طلبات HTTP POST إلى عناوين webhook المسجلة عند وقوع أحداث محددة:

- **session.created** -- تم بدء جلسة وكيل جديدة
- **session.completed** -- انتهت جلسة وكيل
- **tool.executed** -- تم استدعاء أداة واكتمل تنفيذها
- **error.occurred** -- تم رصد خطأ

### الإعدادات

```toml
[[gateway.webhooks]]
url = "https://example.com/webhook"
secret = "your-webhook-secret"
events = ["session.completed", "error.occurred"]
timeout_secs = 10
max_retries = 3
```

### تنسيق الحمولة

حمولات webhook هي كائنات JSON تحتوي حقولًا قياسية:

```json
{
  "event": "session.completed",
  "timestamp": "2026-03-21T10:00:00Z",
  "data": { }
}
```

### التحقق من التوقيع

يتضمن كل طلب webhook ترويسة `X-PRX-Signature` تحتوي توقيع HMAC-SHA256 للحمولة باستخدام السر المُعدّ.

### صفحات ذات صلة

- [نظرة عامة على البوابة](/ar/prx/gateway/)
- [HTTP API](#http-api)

---

## Middleware {#middleware}

تستخدم بوابة PRX مكدس middleware قابلًا للتركيب للتعامل مع الاهتمامات المشتركة مثل المصادقة وتحديد المعدل وCORS وتسجيل الطلبات.

### مكدس Middleware

تمر الطلبات عبر مكدس middleware بالترتيب:

1. **تسجيل الطلبات** -- تسجيل الطلبات الواردة مع التوقيت
2. **CORS** -- معالجة ترويسات المشاركة عبر المصادر
3. **المصادقة** -- التحقق من bearer tokens أو API keys
4. **تحديد المعدل** -- فرض حدود الطلبات لكل عميل
5. **توجيه الطلبات** -- توجيه الطلب إلى المعالج المناسب

### Middleware المصادقة

```toml
[gateway.auth]
enabled = true
method = "bearer"  # "bearer" | "api_key" | "none"
token_secret = "your-secret-key"
```

### تحديد المعدل

```toml
[gateway.rate_limit]
enabled = true
requests_per_minute = 60
burst_size = 10
```

### CORS

```toml
[gateway.cors]
allowed_origins = ["https://app.example.com"]
allowed_methods = ["GET", "POST", "PUT", "DELETE"]
allowed_headers = ["Authorization", "Content-Type"]
max_age_secs = 86400
```

### تسجيل الطلبات

تُسجَّل جميع طلبات API مع method وpath ورمز الحالة وزمن الاستجابة. يمكن ضبط مستوى السجل:

```toml
[gateway.logging]
level = "info"  # "debug" | "info" | "warn" | "error"
format = "json"  # "json" | "pretty"
```

### صفحات ذات صلة

- [نظرة عامة على البوابة](/ar/prx/gateway/)
- [HTTP API](#http-api)
- [الأمان](/ar/prx/security/)
