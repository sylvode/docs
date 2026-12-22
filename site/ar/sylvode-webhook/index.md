# Sylvode Webhook

Sylvode Webhook مستقبِل webhook وموزّع وكلاء لـ [Sylvode](https://github.com/sylvode/sylvode). يستقبل تسليمات webhook من نشر Sylvode، ولا يحتفظ إلا بالتسليمات الموجّهة إلى بوت، ويوجّه كلًّا منها إلى وكيل واحد مُهيّأ لمعالجتها.

> أُعيدت تسمية Sylvode Webhook مع Sylvode. تبقى الأسماء القديمة للملف التنفيذي والصورة وترويسة التوقيع عاملة طوال 1.x؛ راجع [دليل الترحيل](/ar/sylvode/getting-started/migrating-from-openpr).

## ما الذي يفعله

عند وقوع حدث في Sylvode (مثل إسناد مهمة إلى مستخدم بوت، أو الإشارة إلى مستخدم بوت في تعليق)، يرسل Sylvode API طلب webhook موقّعًا من نوع `POST` إلى هذه الخدمة. ثم يقوم Sylvode Webhook بما يلي:

1. **يتحقق من الطلب** -- توقيع HMAC-SHA256 على المحتوى الخام، يُتحقق منه مقابل الأسرار المُهيّأة
2. **يرشّح الأحداث** -- لا تُعالَج إلا مهام البوت: الحمولات التي تحمل `bot_context.is_bot_task = true` مع `bot_name` أو `bot_id`، أو أغلفة مهام الذكاء الاصطناعي الصادرة عن الـ worker التي تحمل `task_id` و`ai_participant_id`. ويُردّ على كل ما عدا ذلك بـ `{"status":"ignored","reason":"not_bot_task"}`
3. **يختار وكيلًا** -- حسب `id` الوكيل أو `name`، ثم حسب نوع الوكيل، مع إمكانية التقييد بقواعد `[agents.route]` لكل وكيل
4. **يوزّع** -- يشغّل إجراء الوكيل (إرسال رسالة، تشغيل أمر، تمرير الحمولة، بدء أداة CLI للبرمجة بالذكاء الاصطناعي) ويُعيد النتيجة في استجابة HTTP

## نظرة عامة على البنية

```
Sylvode API
    |
    | POST /webhook (X-Webhook-Signature: sha256=<hex>)
    v
+-------------------+
| sylvode-webhook   |
|                   |
| Signature verify  |
| Bot-task filter   |
| Agent selection   |
+-------------------+
    |          |          |          |          |
    v          v          v          v          v
 openclaw   sylvode    webhook    custom     cli agent
 (command)  (Signal    (HTTP      (command)  (codex /
            API or     forward)              claude-code /
            command)                         opencode)
```

## الميزات الرئيسية

- **التحقق من توقيع HMAC-SHA256** على webhooks الواردة؛ ويمكن تهيئة عدة أسرار من أجل التدوير
- **ترشيح مهام البوت** -- تُؤكَّد الأحداث غير الموجّهة إلى بوت ثم تُتجاهل
- **5 أنواع من الوكلاء** -- `openclaw` و`sylvode` و`webhook` و`custom` و`cli`
- **قيود التوجيه** -- تقييد وكيل بأسماء أو معرّفات بوت محددة، أو بأنواع وكلاء البوت، أو بأنواع المشاريع، أو بأنواع المشغّلات، أو بالأحداث، أو بمفاتيح النماذج
- **قوالب الرسائل** مع عناصر نائبة للوكلاء القائمين على الرسائل
- **ردود نداء الحالة** -- يستطيع وكلاء CLI الإبلاغ عن بدء المهمة ونتيجتها إلى Sylvode وتعيين حالة المهمة، عبر خادم MCP في Sylvode أو عبر نقطة نهاية HTTP بسيطة
- **نفق WSS** -- اتصال WebSocket صادر إلى مستوى تحكم يدفع المهام إلى وكيل CLI
- **أتمتة MCP ذات الحلقة المغلقة** -- يقرأ وكلاء البرمجة بالذكاء الاصطناعي المهمة ويكتبون النتائج عبر أدوات MCP في Sylvode
- **متغيرات بيئة لكل وكيل** لمنفّذي CLI (`[agents.cli.env_vars]`)
- **إعدادات افتراضية تقدّم الأمان** -- مسارات النفق وCLI وردود النداء معطّلة ما لم تُفعَّل بعلامات الميزات، ويفرض `SYLVODE_WEBHOOK_SAFE_MODE` تعطيلها الثلاثة

## أنواع الوكلاء المدعومة

| النوع | الغرض | الآلية |
|------|---------|-----------|
| `openclaw` | إرسال الإشعارات عبر OpenClaw CLI (مثل Signal أو Telegram) | عملية فرعية |
| `sylvode` | إرسال الرسائل عبر خدمة Sylvode Signal API أو أمر CLI | HTTP API / عملية فرعية |
| `webhook` | تمرير حمولة الحدث إلى نقطة نهاية HTTP، مع توقيع اختياري | HTTP POST |
| `custom` | تشغيل أمر مع تمرير الرسالة المُصيَّرة كآخر وسيط له | عملية فرعية |
| `cli` | تشغيل وكيل برمجة بالذكاء الاصطناعي (`codex`، `claude-code`، `opencode`) على المهمة | عملية فرعية، في الخلفية |

## روابط سريعة

- [التثبيت](getting-started/installation.md)
- [البدء السريع](getting-started/quickstart.md)
- [أنواع الوكلاء](agents/index.md)
- [مرجع المنفّذين](agents/executors.md)
- [نفق WSS](tunnel/index.md)
- [مرجع الإعدادات](configuration/index.md)
- [استكشاف الأخطاء وإصلاحها](troubleshooting/index.md)

## المستودع

الشيفرة المصدرية: [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)

الترخيص: MIT OR Apache-2.0
