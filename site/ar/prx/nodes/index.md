---
title: العقد البعيدة
description: نظرة عامة على نظام العقد البعيدة في PRX لتنفيذ الوكلاء الموزع عبر الأجهزة.
---
# العقد البعيدة

يدعم PRX تنفيذ الوكلاء بشكل موزع عبر العقد البعيدة. العقدة هي نسخة من PRX تعمل على جهاز منفصل ويمكن إقرانها مع متحكم لتنفيذ المهام المفوّضة.

## نظرة عامة

يتيح نظام العقد ما يلي:

- **تنفيذ موزع** -- تشغيل مهام الوكيل على أجهزة بعيدة
- **بيئات متخصصة** -- عقد تمتلك وصولًا إلى GPU أو أدوات محددة أو مواقع شبكية معينة
- **توزيع الحمل** -- توزيع عبء عمل الوكيل على عدة أجهزة
- **تشغيل دون واجهة** -- تعمل العقد كخدمات daemon بدون واجهة مستخدم محلية

## البنية

```
┌──────────────┐         ┌──────────────┐
│  Controller  │◄──────► │   Node A     │
│  (primary)   │         │  (GPU host)  │
│              │         └──────────────┘
│              │         ┌──────────────┐
│              │◄──────► │   Node B     │
│              │         │  (staging)   │
└──────────────┘         └──────────────┘
```

## الإعداد

```toml
[node]
mode = "controller"  # "controller" | "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"  # "static" | "mdns"
peers = ["192.168.1.101:3121"]
```

## صفحات ذات صلة

- [إقران العقدة](#pairing)
- [بروتوكول الاتصال](#protocol)
- [إقران الأمان](/ar/prx/security/policy-engine#pairing)

---

## إقران العقدة {#pairing}

قبل أن تتمكن العقدة من استقبال المهام من متحكم، يجب إقرانهما. ينشئ الإقران ثقة متبادلة عبر التحقق من الهوية التشفيرية.

### عملية الإقران

1. شغّل العقدة في وضع الإقران: `prx node pair`
2. تعرض العقدة رمز إقران (PIN من 6 أرقام)
3. على المتحكم، ابدأ الإقران: `prx pair add --address <node-ip>:3121`
4. أدخل رمز الإقران عند الطلب
5. يتبادل الطرفان مفاتيح Ed25519 العامة ويتحققان منها

### الإعداد

```toml
[node.pairing]
auto_accept = false
pairing_timeout_secs = 120
max_paired_controllers = 3
```

### إدارة العقد

```bash
# On the controller
prx node list              # List paired nodes
prx node status <node-id>  # Check node status
prx node unpair <node-id>  # Remove node pairing

# On the node
prx node pair              # Enter pairing mode
prx node info              # Show node identity
```

### صفحات ذات صلة

- [نظرة عامة على العقد](/ar/prx/nodes/)
- [بروتوكول الاتصال](#protocol)
- [إقران الأجهزة](/ar/prx/security/policy-engine#pairing)

---

## بروتوكول اتصال العقد {#protocol}

تتواصل عقد PRX باستخدام بروتوكول مشفّر ومصادَق عليه عبر TCP. تصف هذه الصفحة صيغة النقل وأنواع الرسائل.

### النقل

- **البروتوكول**: TCP مع TLS 1.3 (مصادقة متبادلة عبر المفاتيح المقترنة)
- **التسلسل**: إطارات MessagePack مسبوقة بالطول
- **الضغط**: ضغط إطارات LZ4 اختياري

### أنواع الرسائل

| Type | Direction | Description |
|------|-----------|-------------|
| `TaskRequest` | Controller -> Node | إسناد مهمة إلى العقدة |
| `TaskResult` | Node -> Controller | إرجاع نتيجة تنفيذ المهمة |
| `StatusQuery` | Controller -> Node | طلب حالة العقدة |
| `StatusReport` | Node -> Controller | الإبلاغ عن صحة العقدة وسعتها |
| `Heartbeat` | Bidirectional | الحفاظ على الاتصال وقياس زمن الاستجابة |
| `Cancel` | Controller -> Node | إلغاء مهمة قيد التشغيل |

### الإعداد

```toml
[node.protocol]
tls_version = "1.3"
compression = "lz4"  # "lz4" | "none"
max_frame_size_kb = 4096
heartbeat_interval_secs = 15
connection_timeout_secs = 10
```

### دورة حياة الاتصال

1. **Connect** -- إنشاء اتصال TCP
2. **TLS handshake** -- مصادقة متبادلة بالمفاتيح المقترنة
3. **Protocol negotiation** -- الاتفاق على الإصدار والضغط
4. **Active** -- تبادل الرسائل
5. **Graceful close** -- إرسال رسالة فصل ثم إغلاق الاتصال

### صفحات ذات صلة

- [نظرة عامة على العقد](/ar/prx/nodes/)
- [إقران العقدة](#pairing)
