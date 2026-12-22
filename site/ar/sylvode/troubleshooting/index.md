---
title: استكشاف الأخطاء وإصلاحها
description: حلول للمشكلات الشائعة في Sylvode -- أخطاء الإعدادات، واتصالات قاعدة البيانات، والمصادقة، ورموز البوت، وDocker وPodman، وخادم MCP، والواجهة الأمامية.
---
# استكشاف الأخطاء وإصلاحها

تغطي هذه الصفحة المشكلات الشائعة وحلولها عند تشغيل Sylvode.

## الإعدادات

### "configuration file not found"

```
Error: configuration file not found at /path/./config/sylvode.toml. Sylvode is configured by file only and reads no environment variables: ...
```

لا تقرأ الملفات التنفيذية إلا ملف TOML الخاص بها، نسبةً إلى دليل العمل ما لم يُعطَ `--config`. تُتجاهل متغيرات البيئة مثل عنوان URL لقاعدة البيانات.

**الحل**: انسخ `config/sylvode.example.toml` إلى `config/sylvode.toml`، واستبدل كل قيمة نائبة من نوع `replace_with_*`، وشغّل الملف التنفيذي من الدليل الذي يحتوي على `config/`، أو مرّر `--config /absolute/path/to/sylvode.toml`.

### "both config/sylvode.toml and legacy config/openpr.toml exist"

الملف الجديد والملف القديم موجودان كلاهما، ولا يختار Sylvode أحدهما بصمت.

**الحل**: احذف أحدهما أو أرشفه، أو مرّر `--config` صراحةً. راجع [الترحيل من OpenPR](/ar/sylvode/getting-started/installation#migrating-from-openpr).

### يفشل بدء التشغيل مع "unknown field" أو قائمة بقيم غير صالحة للاستخدام

تُرفض المفاتيح غير المعروفة، ويُبلغ التحقق عن كل قيمة مفقودة أو غير صالحة في خطأ واحد. يُرفض الملف الذي لا يزال يحتوي على `mcp.auth_token` المُزال مع شرح للسبب.

**الحل**: أصلح جميع القيم المُبلَّغ عنها دفعة واحدة، مستخدمًا `config/sylvode.example.toml` كمرجع. بالنسبة لملفات compose، يُبلغ `bash scripts/start.sh --check-config` عن المشكلات دون تشغيل أي شيء.

## الاتصال بقاعدة البيانات

### يفشل الـ API في البدء مع "connection refused"

**الحل**: في مكدس compose ينتظر الـ API فحص سلامة PostgreSQL (`depends_on` مع `condition: service_healthy`). عند التشغيل على المضيف، يجب أن يشير `database.url` إلى `localhost` والمنفذ المنشور، وليس إلى اسم مضيف compose `postgres`؛ وينشر `scripts/dev-up.sh` قاعدة PostgreSQL الخاصة بـ compose على `127.0.0.1:5432`.

### يفشل كل استعلام بخطأ مصادقة

كلمة المرور في `database.url` لا تطابق تلك التي هُيّئ بها وحدة تخزين PostgreSQL. لا تطبّق صورة PostgreSQL `POSTGRES_PASSWORD` إلا عند تهيئة وحدة تخزين فارغة.

**الحل**: اجعل `database.url` في `config/sylvode.compose.toml` يستخدم كلمة المرور التي أُنشئت بها وحدة التخزين. يرفض `scripts/start.sh` البدء عندما يختلف `.env` عن `database.url`.

### عمليات الترحيل

يطبّق الـ API عمليات الترحيل الناقصة عند بدء تشغيله ويسجّلها في دفتر الترحيل الخاص به؛ ويؤدي فشل أي ترحيل إلى إيقاف الـ API. يوجد `[migrations] replay` و`continue_on_error` لأغراض الاستعادة، وينبغي تعطيلهما مجددًا بعد ذلك.

## المصادقة

### "Invalid token" بعد إعادة التشغيل

تُوقَّع الرموز باستخدام `auth.jwt_secret`. إذا تغيّرت القيمة، تصبح جميع الرموز الحالية غير صالحة.

**الحل**: أبقِ `auth.jwt_secret` ثابتًا في ملف الإعدادات، وسجّل الدخول مجددًا بعد تدويره.

### يُعيد التسجيل "admin access required"

التسجيل مفتوح فقط ما دام لا يوجد أي مستخدم. بعد الحساب الأول، يحتاج `POST /api/v1/auth/register` إلى رمز مدير نظام.

**الحل**: أنشئ الحسابات الإضافية بصفتك مديرًا (**Admin → Users**). إذا أنشأ شخص آخر الحساب الأول، فرقِّ حسابك في قاعدة البيانات:

```bash
docker compose exec postgres psql -U openpr -d openpr \
  -c "UPDATE users SET role = 'admin' WHERE email = 'your@email.com';"
```

### يُرفض رمز بوت مع "bot credential is not valid for the presented transport"

ترتبط رموز البوت بسطح نقل واحد. الرمز المُنشأ في واجهة الويب يستخدم `rest` ويُرفض عند تقديمه عبر خادم MCP أو أداة CLI.

**الحل**: أنشئ رمزًا بقيمة `transport_surface` الصحيحة (`mcp_stdio` أو `mcp_http` أو `mcp_sse` أو `cli`)؛ راجع [رموز البوت](/ar/sylvode/workspace/#bot-tokens).

## Docker / Podman

### يُبلغ `scripts/start.sh` بأن مسار إعدادات هو دليل

يُنشئ `docker compose` دليلًا عندما يركّب ملف إعدادات غير موجود بعد.

**الحل**: احذف الدليل (`rmdir config/sylvode.compose.toml`) وأعد تشغيل `scripts/start.sh`.

### تخرج الحاويات بخطأ glibc

تُبنى الملفات التنفيذية على المضيف وتُنسخ إلى `SYLVODE_RUNTIME_BASE`، التي يجب أن تتضمن glibc لا يقل حداثة عن الموجود على المضيف.

**الحل**: عيّن `SYLVODE_RUNTIME_BASE` في `.env` إلى صورة مطابقة، مثل `debian:trixie-slim` على مضيف Debian 13. على مضيفات Debian يفعل `scripts/start.sh` ذلك تلقائيًا.

### يفشل رفع الملفات بالخطأ 500

تعمل الحاويات بالمعرّف uid 1000 ولا تستطيع الكتابة في `./uploads`.

**الحل**: `sudo chown -R 1000:1000 uploads`، أو في Podman بدون صلاحيات الجذر `podman unshare chown -R 1000:1000 uploads`.

### تعرض الواجهة الأمامية "502 Bad Gateway"

لا يستطيع nginx الخاص بالواجهة الأمامية الوصول إلى الـ API.

**الحل**: تحقق مما يلي:
1. حاوية الـ API قيد التشغيل: `docker compose ps`
2. يستجيب الـ API داخل حاويته: `docker compose exec api curl -f http://localhost:8080/health`
3. يستمع الـ API على `0.0.0.0:8080` داخل الحاوية (`[server] bind_addr` في `config/sylvode.compose.toml`)، لأن nginx يمرّر الطلبات إلى `api:8080`

### تعارض المنافذ

تستخدم خدمة أخرى بالفعل منفذًا منشورًا.

**الحل**: غيّر منفذ المضيف في `.env` بدلًا من تعديل `docker-compose.yml`:

```bash
SYLVODE_API_PORT=8082
SYLVODE_FRONTEND_PORT=3001
SYLVODE_MCP_PORT=8091
```

## خادم MCP

### كل طلب يُعيد 401

تتطلب `/mcp/rpc` و`/sse` و`/messages` الترويسة `Authorization: Bearer <opr_ bot token>`؛ ولا تبقى مفتوحة إلا `/health`.

**الحل**: أرسل رمز بوت مساحة العمل الخاص بك في الترويسة، مُنشأً بقيمة `transport_surface` `mcp_http` أو `mcp_sse` لخادم مشترك.

### تفشل استدعاءات الأدوات رغم أن الخادم قيد التشغيل

يمرّر خادم MCP كل استدعاء إلى الـ API على `mcp.api_url`.

**الحل**: تحقق من القسم `[mcp]` في الملف الذي يقرؤه الخادم:

- يجب أن يكون `api_url` قابلًا للوصول من مكان تشغيل الخادم: `http://api:8080` داخل شبكة compose، و`http://localhost:8081` من المضيف
- يجب أن يكون `workspace_id` معرّف UUID لمساحة العمل التي ينتمي إليها رمز البوت الخاص بك
- بالنسبة لـ stdio، يجب أن يكون `bot_token` رمز `opr_` صالحًا مُنشأً لـ `mcp_stdio`

### بروتوكول النقل stdio لا يعمل

**الحل**: استخدم مسارات مطلقة للملف التنفيذي ولـ `--config`، لأن عميل MCP هو من يحدد دليل العمل:

```json
{
  "mcpServers": {
    "sylvode": {
      "command": "/absolute/path/to/mcp-server",
      "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
    }
  }
}
```

يسجّل الخادم إلى stderr؛ ولا يحمل stdout إلا JSON-RPC.

### انقطاع اتصال SSE

قد تقوم الوكلاء العكسية بتخزين تدفقات SSE مؤقتًا أو إنهائها بسبب انتهاء المهلة.

**الحل**: عطّل التخزين المؤقت لنقطة نهاية SSE، على سبيل المثال:

```
# Caddy
reverse_proxy /sse localhost:8090 {
    flush_interval -1
}
```

## الواجهة الأمامية

### يعمل تسجيل الدخول لكن الصفحات تبقى فارغة

طلبات الـ API تفشل. افحص وحدة تحكم المتصفح (F12) بحثًا عن طلبات `/api` الفاشلة.

**الحل**: قدّم الواجهة الأمامية عبر nginx الخاص بها (أو وكيل آخر) بحيث يصل `/api` إلى الـ API على الأصل نفسه، كما يفعل مكدس compose.

## الأداء

### بطء عمليات البحث

يستخدم البحث مطابقة السلاسل الفرعية غير الحساسة لحالة الأحرف (`ILIKE`) على عناوين المهام وأوصافها، وأسماء المشاريع ومفاتيحها، ومحتوى التعليقات.

**الحل**: ضيّق البحث باستخدام `type` و`limit`، أو ابحث في مشروع واحد باستخدام `work_items.list` ومرشحاته.

## الحصول على المساعدة

إذا لم تكن مشكلتك مغطاة هنا:

1. راجع [مشكلات GitHub](https://github.com/sylvode/sylvode/issues) بحثًا عن المشكلات المعروفة.
2. راجع سجلات الـ API والـ worker وخادم MCP (`docker compose logs`).
3. افتح مشكلة جديدة تتضمن مخرجات الخطأ وبيئتك وخطوات إعادة الإنتاج.
