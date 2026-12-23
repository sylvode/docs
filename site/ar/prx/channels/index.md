---
title: نظرة عامة على القنوات
description: يتصل PRX بـ 19 منصة مراسلة. نظرة عامة على جميع القنوات ومصفوفة المقارنة وأنماط الإعدادات وسياسات الرسائل المباشرة.
---
# القنوات

القنوات هي تكاملات منصات المراسلة التي تربط PRX بالعالم الخارجي. كل قناة تطبّق واجهة موحدة لإرسال واستقبال الرسائل ومعالجة الوسائط وإدارة مؤشرات الكتابة وإجراء فحوصات السلامة. يمكن لـ PRX تشغيل قنوات متعددة في آن واحد من عملية خادم واحدة.

## القنوات المدعومة

يدعم PRX 19 قناة مراسلة تشمل المنصات الاستهلاكية وأدوات المؤسسات والبروتوكولات مفتوحة المصدر وواجهات المطورين.

### مصفوفة مقارنة القنوات

| القناة | رسالة مباشرة | مجموعة | وسائط | صوت | E2EE | المنصة | الحالة |
|--------|:--:|:-----:|:-----:|:-----:|:----:|--------|:------:|
| [Telegram](/ar/prx/channels/messaging#telegram) | نعم | نعم | نعم | لا | لا | متعددة المنصات | مستقر |
| [Discord](/ar/prx/channels/messaging#discord) | نعم | نعم | نعم | لا | لا | متعددة المنصات | مستقر |
| [Slack](/ar/prx/channels/messaging#slack) | نعم | نعم | نعم | لا | لا | متعددة المنصات | مستقر |
| [WhatsApp](/ar/prx/channels/messaging#whatsapp) | نعم | نعم | نعم | لا | نعم | Cloud API | مستقر |
| [WhatsApp Web](/ar/prx/channels/messaging#whatsapp-web) | نعم | نعم | نعم | لا | نعم | متعدد الأجهزة | تجريبي |
| [Signal](/ar/prx/channels/messaging#signal) | نعم | نعم | نعم | لا | نعم | متعددة المنصات | مستقر |
| [iMessage](/ar/prx/channels/messaging#imessage) | نعم | نعم | نعم | لا | نعم | macOS فقط | تجريبي |
| [Matrix](/ar/prx/channels/enterprise#matrix) | نعم | نعم | نعم | لا | نعم | موزّع | مستقر |
| [Email](/ar/prx/channels/enterprise#email) | نعم | لا | نعم | لا | لا | IMAP/SMTP | مستقر |
| [Lark / Feishu](/ar/prx/channels/enterprise#lark) | نعم | نعم | نعم | لا | لا | متعددة المنصات | مستقر |
| [DingTalk](/ar/prx/channels/enterprise#dingtalk) | نعم | نعم | نعم | لا | لا | متعددة المنصات | مستقر |
| [QQ](/ar/prx/channels/enterprise#qq) | نعم | نعم | نعم | لا | لا | متعددة المنصات | تجريبي |
| [Mattermost](/ar/prx/channels/enterprise#mattermost) | نعم | نعم | نعم | لا | لا | مستضاف ذاتيًا | مستقر |
| [Nextcloud Talk](/ar/prx/channels/enterprise#nextcloud-talk) | نعم | نعم | نعم | لا | لا | مستضاف ذاتيًا | تجريبي |
| [IRC](/ar/prx/channels/enterprise#irc) | نعم | نعم | لا | لا | لا | موزّع | مستقر |
| [LINQ](/ar/prx/channels/enterprise#linq) | نعم | نعم | نعم | لا | لا | Partner API | ألفا |
| [CLI](#cli) | نعم | لا | لا | لا | غ/م | الطرفية | مستقر |
| Terminal | نعم | لا | لا | لا | غ/م | الطرفية | مستقر |
| Wacli | نعم | نعم | نعم | لا | نعم | JSON-RPC | تجريبي |

**التوضيح:**
- **مستقر** -- جاهز للإنتاج، مختبر بالكامل
- **تجريبي** -- يعمل مع قيود معروفة
- **ألفا** -- تجريبي، قد تتغير الواجهة البرمجية

## نمط الإعدادات المشترك

جميع القنوات تُضبط تحت قسم `[channels_config]` من `~/.openprx/config.toml`. لكل قناة قسم فرعي خاص بإعدادات المنصة.

### الهيكل الأساسي

```toml
[channels_config]
# تفعيل قناة سطر الأوامر المدمجة (الافتراضي: true)
cli = true

# مهلة معالجة الرسالة بالثواني (الافتراضي: 300)
message_timeout_secs = 300

# ── Telegram ──────────────────────────────────────────────
[channels_config.telegram]
bot_token = "123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
allowed_users = ["alice", "bob"]
stream_mode = "edit"            # "edit" | "append" | "none"
mention_only = false

# ── Discord ───────────────────────────────────────────────
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXX"
guild_id = "1234567890"         # اختياري: تقييد لخادم واحد
allowed_users = []              # فارغ = السماح للكل
listen_to_bots = false
mention_only = false

# ── Slack ─────────────────────────────────────────────────
[channels_config.slack]
bot_token = "xoxb-..."
app_token = "xapp-..."
allowed_users = []
mention_only = true
```

### أمثلة خاصة بالقنوات

**Lark / Feishu:**

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = []
use_feishu = false              # true لـ Feishu (الصين)، false لـ Lark (الدولية)
receive_mode = "websocket"      # "websocket" | "webhook"
mention_only = false
```

**Signal:**

```toml
[channels_config.signal]
phone_number = "+1234567890"
signal_cli_path = "/usr/local/bin/signal-cli"
allowed_users = ["+1987654321"]
```

**Matrix (مع التشفير من طرف لطرف):**

```toml
[channels_config.matrix]
homeserver_url = "https://matrix.org"
username = "@prx-bot:matrix.org"
password = "secure-password"
allowed_users = ["@alice:matrix.org"]
```

**البريد الإلكتروني (IMAP/SMTP):**

```toml
[channels_config.email]
imap_host = "imap.gmail.com"
imap_port = 993
smtp_host = "smtp.gmail.com"
smtp_port = 587
username = "prx-bot@gmail.com"
password = "app-specific-password"
allowed_from = ["alice@example.com"]
```

**DingTalk:**

```toml
[channels_config.dingtalk]
app_key = "dingxxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
robot_code = "dingxxxxxxxxx"
allowed_users = []
```

## سياسات الرسائل المباشرة

يوفر PRX تحكمًا دقيقًا في من يمكنه إرسال رسائل مباشرة إلى وكيلك. تُضبط سياسة الرسائل المباشرة لكل قناة وتحدد كيفية معالجة الرسائل المباشرة الواردة.

### أنواع السياسات

| السياسة | السلوك |
|---------|--------|
| `pairing` | يتطلب مصافحة اقتران قبل قبول المرسل. يجب على المستخدم إكمال تدفق تحدي-استجابة للمصادقة. ميزة مستقبلية -- حاليًا يعود إلى `allowlist`. |
| `allowlist` | **(الافتراضي)** فقط المرسلون المدرجون في مصفوفة `allowed_users` الخاصة بالقناة يمكنهم التفاعل مع الوكيل. تُتجاهل رسائل المرسلين غير المدرجين بصمت. |
| `open` | أي مستخدم يمكنه إرسال رسائل مباشرة للوكيل. استخدم بحذر في الإنتاج. |
| `disabled` | تُتجاهل جميع الرسائل المباشرة. مفيد عندما يجب أن يرد PRX فقط في المجموعات. |

### الإعدادات

تُعيَّن سياسات الرسائل المباشرة على المستوى الأعلى لإعدادات القنوات:

```toml
[channels_config]
dm_policy = "allowlist"         # "pairing" | "allowlist" | "open" | "disabled"
```

مصفوفة `allowed_users` لكل قناة هي قائمة السماح لتلك القناة:

```toml
[channels_config.telegram]
bot_token = "..."
allowed_users = ["alice", "bob"]  # فقط هؤلاء المستخدمون يمكنهم المراسلة
```

عندما تكون `dm_policy = "open"`، يُتجاهل حقل `allowed_users` ويُقبل جميع المرسلين.

## سياسات المجموعات

مشابهة لسياسات الرسائل المباشرة، يتحكم PRX في محادثات المجموعات التي يشارك فيها الوكيل:

| السياسة | السلوك |
|---------|--------|
| `allowlist` | **(الافتراضي)** فقط المجموعات المدرجة في قائمة سماح المجموعات الخاصة بالقناة تُراقب. |
| `open` | يرد الوكيل في أي مجموعة يُضاف إليها. |
| `disabled` | تُتجاهل جميع رسائل المجموعات. |

```toml
[channels_config]
group_policy = "allowlist"

[channels_config.telegram]
bot_token = "..."
# قائمة سماح المجموعات تُضبط لكل قناة
```

## وضع الإشارة فقط

معظم القنوات تدعم خيار `mention_only`. عند تفعيله، يرد الوكيل فقط على الرسائل التي تشير إليه صراحة (عبر @إشارة أو رد أو محفز خاص بالمنصة). هذا مفيد في دردشات المجموعات لتجنب رد الوكيل على كل رسالة.

```toml
[channels_config.discord]
bot_token = "..."
mention_only = true   # الرد فقط عند الإشارة بـ @
```

## وضع البث

بعض القنوات تدعم بث استجابات النماذج اللغوية في الوقت الفعلي. يتحكم إعداد `stream_mode` في كيفية عرض مخرج البث:

| الوضع | السلوك |
|-------|--------|
| `edit` | يحرر نفس الرسالة مع وصول الرموز (Telegram، Discord) |
| `append` | يلحق نصًا جديدًا بالرسالة |
| `none` | ينتظر الاستجابة الكاملة قبل الإرسال |

```toml
[channels_config.telegram]
bot_token = "..."
stream_mode = "edit"
draft_update_interval_ms = 1000   # مدى تكرار تحديث المسودة (مللي ثانية)
```

## إضافة قناة جديدة

قنوات PRX مبنية على سمة `Channel`. لربط قناة جديدة:

1. أضف إعدادات القناة إلى ملف `prx.toml`
2. أعد تشغيل الخادم: `prx daemon`

بدلاً من ذلك، استخدم معالج القنوات التفاعلي:

```bash
prx channel add telegram
```

لعرض القنوات النشطة:

```bash
prx channel list
```

لتشخيص مشاكل اتصال القنوات:

```bash
prx channel doctor
```

## بنية القنوات

تقوم كل قناة داخليًا بـ:

1. **الاستماع** للرسائل الواردة من المنصة (عبر الاستطلاع أو webhook أو WebSocket)
2. **تصفية** الرسائل بناءً على سياسات الرسائل المباشرة/المجموعات وقوائم السماح
3. **توجيه** الرسائل المقبولة إلى حلقة الوكيل للمعالجة
4. **إرسال** استجابة الوكيل عبر واجهة API الخاصة بالمنصة
5. **الإبلاغ** عن حالة السلامة وإعادة الاتصال تلقائيًا بتراجع أسي

تعمل جميع القنوات بشكل متزامن داخل عملية الخادم، مشاركةً بيئة تشغيل الوكيل والذاكرة وأنظمة الأدوات الفرعية.

## الخطوات التالية

اختر قناة للتعرف على إعدادها الخاص:

- [Telegram](/ar/prx/channels/messaging#telegram) -- تكامل Bot API
- [Discord](/ar/prx/channels/messaging#discord) -- بوت مع أوامر الشرطة المائلة
- [Slack](/ar/prx/channels/messaging#slack) -- تطبيق Slack مع Socket Mode
- [WhatsApp](/ar/prx/channels/messaging#whatsapp) -- تكامل Cloud API
- [Signal](/ar/prx/channels/messaging#signal) -- جسر Signal CLI
- [Matrix](/ar/prx/channels/enterprise#matrix) -- دردشة موزّعة مع تشفير من طرف لطرف
- [Lark / Feishu](/ar/prx/channels/enterprise#lark) -- مراسلة المؤسسات
- [Email](/ar/prx/channels/enterprise#email) -- تكامل IMAP/SMTP

---

## سطر الأوامر (CLI) {#cli}

> استخدم PRX مباشرة من الطرفية عبر stdin/stdout لإجراء محادثات تفاعلية بدون أي اعتماد على خدمات خارجية.

### المتطلبات المسبقة

- تثبيت PRX وتهيئته مع مزود LLM واحد على الأقل
- طرفية تدعم stdin/stdout

### الإعداد السريع

#### 1. التهيئة

قناة CLI مفعّلة افتراضيًا. لا تحتاج إلى إعداد إضافي.

```toml
[channels_config]
cli = true  # default, can be omitted
```

#### 2. التشغيل

```bash
prx
```

سيبدأ PRX في الوضع التفاعلي، ويقرأ من stdin ويكتب الردود إلى stdout.

#### 3. الاستخدام

اكتب رسالتك واضغط Enter. الأوامر الخاصة:

```
> Hello, how are you?
[PRX responds...]

> /quit    # Exit the session
> /exit    # Exit the session (alternative)
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `cli` | `bool` | `true` | تفعيل أو تعطيل قناة CLI التفاعلية |

### الميزات

- **بدون اعتماديات إضافية** -- لا حاجة لحسابات خارجية أو tokens أو APIs خارج مزود LLM
- **متاحة دائمًا** -- مفعّلة افتراضيًا وتعمل مباشرة بعد التثبيت
- **واجهة stdin/stdout** -- إدخال/إخراج Unix قياسي لسهولة السكربتات وعمليات pipe
- **تجاهل الأسطر الفارغة** -- يتم تجاهل الأسطر الفارغة بصمت
- **خروج سلس** -- اكتب `/quit` أو `/exit` لإنهاء الجلسة بشكل نظيف
- **وصول كامل للأدوات** -- كل الأدوات المهيأة (shell وfile وbrowser وmemory وغيرها) متاحة

### القيود

- مستخدم واحد وجلسة واحدة فقط
- لا يوجد سجل محادثة دائم بين الجلسات (إلا إذا فُعّلت استمرارية الجلسة عالميًا)
- لا يوجد دعم للوسائط أو مرفقات الملفات (إدخال نصي فقط)
- لا يوجد خرج تدريجي/متدفق (تُطبع الردود كاملة بعد التوليد)
- لا يمكن التشغيل بالتوازي مع قنوات أخرى في نفس العملية إلا إذا تم ضبط ذلك صراحة

### استكشاف الأخطاء وإصلاحها

#### PRX لا يبدأ في وضع CLI
- تأكد أن `cli = true` (أو احذف السطر لأنه افتراضيًا `true`) ضمن `[channels_config]`
- إذا كانت قنوات أخرى مهيأة، قد يعطيها PRX أولوية؛ افحص سجلات الإقلاع
- تأكد من تهيئة مزود LLM واحد على الأقل

#### الإدخال لا يُعالج
- تأكد أنك تكتب في الطرفية التي يعمل فيها PRX (وليس عملية بالخلفية)
- يتم تجاهل الأسطر الفارغة؛ اكتب رسالة غير فارغة
- تأكد أن stdin متصل (وليس معاد توجيهه من `/dev/null`)

#### كيفية استخدام CLI مع pipes
- يقرأ PRX من stdin سطرًا بسطر، لذا يمكنك تمرير الإدخال عبر pipe:
  ```bash
  echo "What is 2 + 2?" | prx
  ```
- للمحادثات متعددة الأدوار عبر السكربتات، استخدم FIFO أو نهجًا مبنيًا على `expect`
