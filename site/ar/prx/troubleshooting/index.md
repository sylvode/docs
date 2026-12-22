---
title: استكشاف الأخطاء وإصلاحها
description: المشكلات الشائعة وحلولها في PRX، بما في ذلك أدوات التشخيص والأسئلة الشائعة.
---
# استكشاف الأخطاء وإصلاحها

يغطي هذا القسم المشكلات الشائعة التي قد تواجهها أثناء تشغيل PRX وكيفية حلّها.

## تشخيص سريع

شغّل أمر الفحص المدمج لإجراء فحص صحة شامل:

```bash
prx doctor
```

يتحقق هذا من:

- صحة ملف الإعدادات
- اتصال المزوّد والمصادقة
- تبعيات النظام
- مساحة القرص والصلاحيات
- حالة الـ daemon النشطة

## مشكلات شائعة

### الـ Daemon لا يبدأ

**الأعراض**: `prx daemon` يخرج مباشرة أو يفشل في الربط.

**الحلول**:
- تحقق مما إذا كانت هناك نسخة أخرى قيد التشغيل: `prx daemon status`
- تأكد أن المنفذ متاح: `ss -tlnp | grep 3120`
- راجع السجلات: `prx daemon logs`
- تحقق من صحة الإعدادات: `prx config check`

### فشل مصادقة المزوّد

**الأعراض**: أخطاء مثل "Unauthorized" أو "Invalid API key".

**الحلول**:
- تحقق من مفتاح API: `prx auth status`
- أعد تسجيل الدخول: `prx auth login <provider>`
- افحص متغيرات البيئة: `env | grep API_KEY`

### استخدام ذاكرة مرتفع

**الأعراض**: عملية PRX تستهلك ذاكرة بشكل مفرط.

**الحلول**:
- قلّل الجلسات المتزامنة: اضبط `[agent.limits] max_concurrent_sessions`
- فعّل صيانة الذاكرة: `prx memory compact`
- تحقّق من الجلسات طويلة التشغيل: `prx session list`

### تعليق تنفيذ الأدوات

**الأعراض**: يبدو أن الوكيل عالق أثناء تنفيذ الأداة.

**الحلول**:
- تحقّق من إعدادات sandbox
- تأكد من تثبيت تبعيات الأدوات
- اضبط مهلة زمنية: `[agent] session_timeout_secs = 300`
- ألغِ الجلسة: `prx session cancel <id>`

## الحصول على المساعدة

- راجع صفحة [التشخيص](#diagnostics) لإجراءات تشخيص مفصلة
- افتح مشكلة على GitHub: `https://github.com/sylvode/prx/issues`
- انضم إلى مجتمع Discord للحصول على مساعدة فورية

## صفحات ذات صلة

- [التشخيص](#diagnostics)

---

## التشخيص {#diagnostics}

تغطي هذه الصفحة إجراءات تشخيص متقدمة للتحقيق في مشكلات PRX التي لا تُحل عبر خطوات استكشاف الأخطاء الأساسية.

### أوامر التشخيص

#### prx doctor

فحص صحة شامل:

```bash
prx doctor
```

يتضمن الإخراج:
- نتائج التحقق من صحة الإعدادات
- اختبارات اتصال المزوّد
- فحوصات تبعيات النظام
- ملخص استخدام الموارد

#### prx debug

فعّل تسجيلات مستوى التصحيح للحصول على تتبع تفصيلي للعمليات:

```bash
PRX_LOG=debug prx daemon
```

أو اضبطه في الإعدادات:

```toml
[observability]
log_level = "debug"
```

#### prx info

اعرض معلومات النظام:

```bash
prx info
```

يعرض:
- إصدار PRX ومعلومات البناء
- نظام التشغيل والبنية المعمارية
- المزوّدون المكوّنون وحالتهم
- نوع الذاكرة الخلفية وحجمها
- عدد الإضافات وحالتها

### تحليل السجلات

سجلات PRX هي JSON منظّم (عند تعيين `log_format = "json"`). الحقول الأساسية التي يجب البحث عنها:

| الحقل | الوصف |
|-------|-------------|
| `level` | مستوى السجل (debug, info, warn, error) |
| `target` | مسار وحدة Rust |
| `session_id` | معرّف الجلسة المرتبط |
| `provider` | مزوّد LLM المستخدم |
| `duration_ms` | مدة العملية |
| `error` | تفاصيل الخطأ (عند الاقتضاء) |

### تشخيص الشبكة

اختبر اتصال المزوّد:

```bash
# Test Anthropic API
prx provider test anthropic

# Test all configured providers
prx provider test --all

# Check network from sandbox
prx sandbox test-network
```

### تحليل الأداء

فعّل نقطة نهاية المقاييس واستخدم Prometheus/Grafana لتحليل الأداء:

```toml
[observability.metrics]
enabled = true
bind = "127.0.0.1:9090"
```

أهم المقاييس التي ينبغي مراقبتها:
- `prx_llm_request_duration_seconds` -- زمن استجابة LLM
- `prx_sessions_active` -- الجلسات المتزامنة
- `prx_memory_usage_bytes` -- استهلاك الذاكرة

### صفحات ذات صلة

- [نظرة عامة على استكشاف الأخطاء وإصلاحها](/ar/prx/troubleshooting/)
- [الملاحظة](/ar/prx/observability/)
- [مقاييس Prometheus](/ar/prx/observability/#prometheus)
