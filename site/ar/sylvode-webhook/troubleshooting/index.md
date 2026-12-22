# استكشاف الأخطاء وإصلاحها

## المشكلات الشائعة

### الخدمة لا تبدأ

**العَرَض:** تخرج العملية مباشرة بعد بدئها، مع سطر `ERROR` على stdout.

**الأسباب:**

1. **ملف الإعدادات غير موجود أو غير صالح.** يظهر في السجل `failed to load config from <path>: ...`. دون وسيط، تقرأ الخدمة `config.toml` في دليل العمل الحالي. يجب وجود `[server]` (مع `listen`) و`[security]` كليهما؛ ويُبلَّغ عن القسم المفقود مثلًا بـ ``missing field `security` ``.
2. **المنفذ مستخدم.** يظهر في السجل `failed to bind <address>: ...`.
3. **تعارض متغيرات الوضع الآمن.** عُيِّن `SYLVODE_WEBHOOK_SAFE_MODE` و`OPENPR_WEBHOOK_SAFE_MODE` القديم كلاهما وهما مختلفان؛ عيّن `SYLVODE_WEBHOOK_SAFE_MODE` فقط.
4. **تعارض توجيهات `RUST_LOG`.** توجيه قديم `openpr_webhook=...` وتوجيه `sylvode_webhook=...` بمستوى مختلف؛ ويُبلَّغ عن ذلك على stderr بـ `error: RUST_LOG directive ... disagree; use only sylvode_webhook directives`.

### الخطأ 401 Unauthorized عند إرسال Webhook POST

**العَرَض:** تُعيد طلبات webhook الحالة HTTP 401 مع محتوى فارغ.

**الأسباب:**

1. **غياب ترويسة التوقيع.** مع `allow_unsigned = false` يجب أن يحمل الطلب `X-Webhook-Signature` أو `X-Sylvode-Signature` أو `X-OpenPR-Signature` القديمة، بالقيمة `sha256=<hex-digest>` (البادئة اختيارية).

2. **سر خاطئ.** يجب أن يطابق ملخص HMAC-SHA256 أحد الأسرار في `security.webhook_secrets`. تحقق من أن سر webhook في Sylvode والجانب المستقبِل يستخدمان السلسلة نفسها.

3. **عدم تطابق المحتوى.** يُحسب التوقيع على محتوى الطلب الخام. إذا عدّل وكيل أو برمجية وسيطة المحتوى (مثل إعادة ترميز JSON)، فلن يتطابق التوقيع بعد ذلك.

4. **تعارض ترويسات التوقيع.** عند وجود عدة ترويسات توقيع، يجب أن تحمل جميعها التوقيع نفسه؛ وإلا يُرفض الطلب حتى لو كان أحدها صالحًا. وتُرفض القيمة غير المكوّنة من أحرف ASCII أيضًا.

يعرض السجل `Invalid webhook signature` للأسباب 1-3 و`Refused webhook signature headers: ...` للسبب 4 (كلاهما بمستوى `WARN`).

**التصحيح:**

```bash
# Compute the expected signature for a body
printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"

# Temporarily allow unsigned requests for testing
# (config.toml)
[security]
allow_unsigned = true
```

### الخطأ 400 Bad Request

**العَرَض:** يُعيد طلب موقّع بشكل صحيح الحالة HTTP 400 مع محتوى فارغ.

**السبب:** المحتوى ليس JSON صالحًا.

### تجاهل الحدث (not_bot_task)

**العَرَض:** الاستجابة هي `{"reason":"not_bot_task","status":"ignored"}`.

**السبب:** الحمولة ليست مهمة بوت. لا يعالج Sylvode Webhook إلا الحمولات التي يحمل `bot_context` فيها `is_bot_task = true` مع `bot_name` أو `bot_id` غير فارغ، أو أغلفة مهام الذكاء الاصطناعي الصادرة عن الـ worker مع `task_id` و`ai_participant_id`.

**الإصلاح:** لا يملأ Sylvode API `bot_context` إلا عندما يكون للـ webhook مستخدم بوت (`bot_user_id`) وتكون مهمة الحدث مُسندة إلى ذلك المستخدم البوت، أو، في حالة `comment.created`، عندما يشير التعليق إليه. تحمل التسليمات الأخرى `"bot_context": null`. تبدو مهمة البوت هكذا:

```json
{
  "event": "issue.assigned",
  "bot_context": {
    "is_bot_task": true,
    "bot_id": "...",
    "bot_name": "Code Agent",
    "bot_agent_type": "cli",
    "trigger_reason": "assigned",
    "webhook_id": "..."
  },
  "data": { ... }
}
```

مع `RUST_LOG=sylvode_webhook=debug` يُسجَّل كل حدث متجاهَل بـ `Webhook event dropped: is_bot_task=false`.

### لم يُعثر على وكيل

**العَرَض:** الاستجابة هي `{"bot_key":"...","route":{...},"status":"no_agent"}`.

**السبب:** لا يطابق أي وكيل مُهيّأ مفتاح البوت (`bot_name`، أو `bot_id` عند عدم وجود اسم)، أو نوع وكيل البوت، أو أي توجيه.

**الإصلاح:**

1. تحقق من أن `id` لأحد الوكلاء يساوي مفتاح البوت تمامًا، أو أن `name` الخاص به يساويه مع تجاهل حالة أحرف ASCII
2. تحقق من أن `agent_type` لأحد الوكلاء يساوي `bot_agent_type` تمامًا
3. قارن قيود `[agents.route]` للوكلاء المرشحين بالكائن `route` في الاستجابة؛ إذ يُتخطى الوكيل الذي لديه توجيه عندما لا يتطابق أي قيد من قيوده

### وكيل CLI يُعيد "disabled"

**العَرَض:** النتيجة هي `"cli disabled by feature flag or safe mode"`.

**الأسباب:**

1. `features.cli_enabled` غير معيَّن إلى `true`
2. الوضع الآمن مفعّل (قيمة `SYLVODE_WEBHOOK_SAFE_MODE` أو `OPENPR_WEBHOOK_SAFE_MODE` القديم هي `1` أو `true` أو `yes` أو `on`)

**الإصلاح:**

```toml
[features]
cli_enabled = true
```

وتحقق من أن الوضع الآمن غير نشط:

```bash
echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
# Should be empty, or values other than 1/true/yes/on
```

### منفّذ CLI "not allowed"

**العَرَض:** يفشل التشغيل بـ `executor not allowed: <name>` (ويُسجَّل بـ `CLI agent failed`، ويُبلَّغ عنه في `stderr_tail` ضمن رد نداء الفشل).

**السبب:** الحقل `executor` لوكيل CLI ليس في القائمة البيضاء.

**المنفّذون المسموح بهم:**
- `codex`
- `claude-code`
- `opencode`

تُرفض أي قيمة أخرى لأسباب أمنية.

### يتلقى وكيل CLI موجّهًا أو رسالة حرفية

**العَرَض:** يتلقى وكيل الذكاء الاصطناعي `Fix issue ISSUE_ID: TITLE`، أو يظهر في إشعار `[TPL_PROJECT] TPL_EVENT: ...`.

**السبب:** لم يُعيَّن `prompt_template` أو `message_template`، ولا تُملأ القيم الافتراضية المدمجة في الإصدار الحالي.

**الإصلاح:** عيّنهما صراحةً، مثل `prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"`. راجع [قوالب الرسائل](../agents/index.md#message-templates).

### النفق لا يبدأ

**العَرَض:** يعرض سجل بدء التشغيل `tunnel subsystem disabled (feature flag or safe mode)`، أو `tunnel enabled but url is missing` (أو `agent_id` / `auth_token`)، ولا تُجرى أي محاولة اتصال.

**الإصلاح:** عيّن `features.tunnel_enabled = true` و`tunnel.enabled = true` كليهما، وتأكد من أن الوضع الآمن معطّل، وعيّن `tunnel.url` و`tunnel.agent_id` و`tunnel.auth_token`. يوقف الحقل المفقود النفق حتى إعادة تشغيل الخدمة.

### يفشل النفق في الاتصال

**العَرَض:** تعرض السجلات `tunnel connect failed: ...` بشكل متكرر.

**الأسباب:**

1. **مشكلة في الشبكة.** تحقق من أن خادم مستوى التحكم قابل للوصول.
2. **فشل المصادقة.** تحقق من صحة `tunnel.auth_token`.
3. **مشكلة TLS.** بالنسبة لـ `wss://`، يجب أن تكون شهادة الخادم صالحة.

أما عنوان URL الذي لا يبدأ بـ `ws://` أو `wss://` فيُسجَّل بدلًا من ذلك بـ `tunnel url must start with ws:// or wss://: <url>`.

**التصحيح:**

```bash
# Test WebSocket connectivity manually (requires wscat)
wscat -c wss://control.example.com/ws -H "Authorization: Bearer your-token"
```

### النفق يعيد الاتصال باستمرار

**العَرَض:** تعرض السجلات `tunnel disconnected, reconnecting in Ns` في حلقة.

**السلوك الطبيعي:** يعيد النفق الاتصال مع تراجع أُسّي (حتى `tunnel_reconnect_backoff_max_secs`). افحص سجلات مستوى التحكم لمعرفة سبب الانقطاع.

**الضبط:**

```toml
[tunnel]
reconnect_secs = 3        # Base retry interval
heartbeat_secs = 20       # Keep-alive interval

[runtime]
tunnel_reconnect_backoff_max_secs = 120  # Max backoff
```

### فشل ردود النداء أو غيابها

**العَرَض:** تعرض السجلات `start callback failed: ...` أو `final callback failed: ...`، أو لا يصل أي رد نداء على الإطلاق.

**الأسباب:**

1. **callback_enabled قيمته false أو callback_url فارغ.** تُتخطى ردود النداء حينئذ دون أي سطر في السجل.
2. **توقُّع رد نداء بالنجاح.** بالنسبة للمهام الواردة من `POST /webhook`، لا يرسل التشغيل الناجح أي رد نداء؛ بل يرسله الفشل وانتهاء المهلة فقط. راجع [دورة حياة انتقالات الحالة](../agents/executors.md#cli).
3. **skip_callback_state قيمته true.** حينئذ لا يُرسل رد نداء البدء، ولا ترسل عمليات التشغيل عبر مسار webhook رد نداء بالنتيجة.
4. **callback_url غير صالح.** تحقق من أن عنوان URL قابل للوصول؛ بالنسبة لـ `callback = "mcp"` فهو نقطة النهاية `POST /mcp/rpc` لخادم MCP على بروتوكول النقل HTTP الخاص به.
5. **فشل المصادقة.** عيّن `callback_token`؛ إذ يتطلب بروتوكول النقل HTTP في خادم MCP الخاص بـ Sylvode رمز بوت (`opr_...`) في كل طلب.
6. **استدعاء مرفوض.** يُسجَّل `error` من JSON-RPC، أو نتيجة أداة مع `isError: true`، أو (في وضع `api`) قيمة `code` غير صفرية في الاستجابة، على أنه رد نداء فاشل.
7. **انتهاء المهلة.** مهلة HTTP الافتراضية 15 ثانية. زِدها باستخدام `runtime.http_timeout_secs`.

### Sylvode لا يسلّم إلى الخدمة

**العَرَض:** لا يصل أي شيء إلى الخدمة، أو يرفض Sylvode حفظ عنوان URL للـ webhook.

**الأسباب:**

1. **عنوان خاص.** يتحقق Sylvode API من عناوين URL لـ webhook مقابل العناوين الخاصة وعناوين loopback. للتسليم إلى مضيف على شبكة خاصة، أدرجه في `[outbound] allowed_hosts` في إعدادات Sylvode (يعطّل `allow_private = true` الفحص؛ للشبكات المغلقة فقط).
2. **غير مشترك.** يجب أن يشترك الـ webhook في الحدث، ولا يمكن الاشتراك إلا في هذه الأحداث: `issue.created` و`issue.updated` و`issue.assigned` و`issue.deleted` و`issue.state_changed` و`comment.created` و`comment.updated` و`comment.deleted` و`label.added` و`label.removed` و`sprint.started` و`sprint.completed` و`ai.task_completed` و`ai.task_failed`.
3. **فشل التسليم.** لا تُعاد محاولة التسليمات. يسجّل Sylvode كل تسليم مع حالة الاستجابة والخطأ؛ اسردها عبر `GET /api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries`.

### أخطاء تنفيذ وكلاء OpenClaw/Sylvode/Custom

**العَرَض:** تحتوي النتيجة على `exec_error: ...` أو `error: ...` أو `custom_error: ...`.

**الأسباب:**

1. **الملف التنفيذي غير موجود.** تحقق من أن `command` موجود وقابل للتنفيذ. يجب أن يكون `command` ملفًا تنفيذيًا واحدًا؛ فالقيمة التي تحتوي على مسافات مثل `openclaw message send` يُبحث عنها كاسم ملف واحد وتفشل.
2. **رفض الإذن.** يجب أن تملك عملية sylvode-webhook إذن التنفيذ.
3. **انتهاء المهلة.** تُوقف هذه الأوامر بعد `runtime.http_timeout_secs` أو 60 ثانية، أيهما أكبر.
4. **رمز خروج غير صفري.** بالنسبة لـ `openclaw` و`sylvode` تكون النتيجة `error: <stderr>`. أما وكيل `custom` فيُعيد stdout الخاص به أيًّا كان رمز الخروج.

**التصحيح:**

```bash
# Test the command manually with the same arguments the service uses
/usr/local/bin/openclaw --channel signal --target "+1234567890" --message "test"
```

## قائمة التحقق التشخيصية

1. **تحقق من سلامة الخدمة:**
   ```bash
   curl http://localhost:9090/health
   # Should return: ok
   ```

2. **تحقق من الوكلاء المحمّلين:**
   ابحث في سجل بدء التشغيل عن `Loaded N agent(s)`.

3. **فعّل تسجيل التصحيح:**
   ```bash
   RUST_LOG=sylvode_webhook=debug ./sylvode-webhook config.toml
   ```

4. **تحقق من التوقيع يدويًا:**
   ```bash
   printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"
   ```

5. **اختبر بطلبات غير موقّعة (للتطوير فقط):**
   ```toml
   [security]
   allow_unsigned = true
   ```

6. **تحقق من حالة الوضع الآمن:**
   ```bash
   # If on, tunnel/cli/callback are force-disabled
   echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
   ```

7. **افحص stderr بحثًا عن إشعارات الإهمال:** السطر الذي يبدأ بـ `warning: the ... is deprecated` يذكر اسمًا قديمًا قيد الاستخدام وبديله.

## مرجع رسائل السجل

تُكتب أسطر السجل إلى stdout بالصيغة `<timestamp>  <LEVEL> sylvode_webhook::<module>: <message>`.

| مستوى السجل | الرسالة | المعنى |
|-----------|---------|---------|
| INFO | `Loaded N agent(s)` | حُمّلت الإعدادات بنجاح |
| INFO | `tunnel subsystem disabled (feature flag or safe mode)` | لم يبدأ النفق |
| INFO | `sylvode-webhook listening on ...` | الخادم يبدأ على عنوان الاستماع |
| INFO | `Received webhook event: ...` | حُلّل طلب موقّع |
| INFO | `Dispatching to agent: <name> (<type>)` | اختير وكيل، وجارٍ التوزيع |
| INFO | `CLI agent spawned` / `CLI agent completed` | بدأ تشغيل CLI / نجح |
| INFO | `tunnel connected: ...` | أُنشئ نفق WSS |
| INFO | `received SIGTERM, shutting down` / `sylvode-webhook stopped` | إيقاف تشغيل سلس |
| DEBUG | `Webhook event dropped: is_bot_task=false` | لم يكن الحدث مهمة بوت |
| WARN | `Invalid webhook signature` | التوقيع مفقود أو غير مطابق |
| WARN | `Refused webhook signature headers: ...` | ترويسات التوقيع متعارضة أو مشوّهة |
| WARN | `No agent for bot task` | لم يُعثر على وكيل مطابق |
| WARN | `start callback failed: ...` / `final callback failed: ...` | لم يُقبل رد النداء |
| WARN | `tunnel enabled but ... is missing` | إعدادات النفق غير مكتملة؛ لم يبدأ النفق |
| WARN | `tunnel connect failed: ...` | خطأ في اتصال WebSocket |
| WARN | `tunnel disconnected, reconnecting in Ns` | فُقد اتصال النفق |
| WARN | `tunnel using insecure ws:// transport; prefer wss:// in production` | لا يُستخدم TLS |
| WARN | `tunnel signature verify failed for msg_id=...` | رُفض غلاف وارد |
| ERROR | `failed to load config from ...` | الإعدادات مفقودة أو غير صالحة |
| ERROR | `failed to bind ...` | عنوان الاستماع غير متاح |
| ERROR | `CLI agent failed` | فشل تشغيل CLI أو انتهت مهلته |
| ERROR | `tunnel url must start with ws:// or wss://: ...` | عنوان URL للنفق غير صالح |
| ERROR | `openclaw failed: ...` | أعاد أمر OpenClaw قيمة غير صفرية |
