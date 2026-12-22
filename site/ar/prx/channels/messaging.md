---
title: تطبيقات المراسلة
---

# تطبيقات المراسلة

---

## Telegram {#telegram}

> ربط PRX بـ Telegram باستخدام Bot API الرسمي مع دعم الرسائل المباشرة والمجموعات والاستجابات المتدفقة ومرفقات الوسائط.

### المتطلبات الأساسية

- حساب Telegram
- رمز بوت من [@BotFather](https://t.me/BotFather)
- معرّفات أو أسماء مستخدمي Telegram للمستخدمين المسموح بهم

### الإعداد السريع

#### 1. إنشاء بوت

1. افتح Telegram وراسل [@BotFather](https://t.me/BotFather)
2. أرسل `/newbot` واتبع التعليمات لتسمية بوتك
3. انسخ رمز البوت (التنسيق: `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11`)

#### 2. الإعدادات

أضف ما يلي إلى ملف إعدادات PRX:

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
allowed_users = ["123456789", "your_username"]
```

إذا تُرك `allowed_users` فارغًا، يدخل PRX **وضع الاقتران** ويولّد رمز ربط لمرة واحدة. أرسل `/bind <code>` من حساب Telegram الخاص بك للاقتران.

#### 3. التحقق

```bash
prx channel doctor telegram
```

### مرجع الإعدادات

| الحقل | النوع | القيمة الافتراضية | الوصف |
|-------|-------|-------------------|-------|
| `bot_token` | `String` | *مطلوب* | رمز Telegram Bot API من @BotFather |
| `allowed_users` | `[String]` | `[]` | معرّفات أو أسماء مستخدمي Telegram. فارغ = وضع الاقتران. `"*"` = السماح للكل |
| `stream_mode` | `String` | `"none"` | وضع البث: `"none"`، `"edit"`، أو `"typing"`. وضع التحرير يحدّث رسالة الاستجابة تدريجيًا |
| `draft_update_interval_ms` | `u64` | `500` | الحد الأدنى للفاصل (مللي ثانية) بين تحريرات المسودة لتجنب حدود الطلبات |
| `interrupt_on_new_message` | `bool` | `false` | عند التفعيل، تلغي رسالة جديدة من نفس المرسل الطلب الجاري |
| `mention_only` | `bool` | `false` | عند التفعيل، يرد فقط على الإشارات بـ @ في المجموعات. تُعالج الرسائل المباشرة دائمًا |
| `ack_reactions` | `bool` | *موروث* | تجاوز لإعداد `ack_reactions` العام. يعود إلى `[channels_config].ack_reactions` إذا لم يُعيَّن |

### الميزات

- **الرسائل المباشرة ودردشات المجموعات** -- يرد على الرسائل المباشرة ومحادثات المجموعات
- **الاستجابات المتدفقة** -- تحريرات الرسائل التدريجية تعرض الاستجابة أثناء توليدها
- **وضع الاقتران** -- ربط آمن برمز لمرة واحدة عندما لا يكون هناك مستخدمون مسموح بهم مضبوطون
- **مرفقات الوسائط** -- يعالج المستندات والصور والتعليقات التوضيحية
- **تقسيم الرسائل الطويلة** -- يقسّم الاستجابات تلقائيًا التي تتجاوز حد Telegram البالغ 4096 حرفًا عند حدود الكلمات
- **ردود فعل الاستلام** -- يتفاعل مع الرسائل الواردة لتأكيد الاستلام
- **تفريغ الصوت** -- يفرّغ الرسائل الصوتية عند ضبط تحويل الكلام إلى نص

### القيود

- يحدّ Telegram الرسائل النصية بـ 4,096 حرفًا (يقسّم PRX الرسائل الأطول تلقائيًا)
- يُدخل استطلاع Bot API تأخيرًا طفيفًا مقارنة بوضع webhook
- لا يمكن للبوتات بدء المحادثات؛ يجب على المستخدمين مراسلة البوت أولاً
- تحميل الملفات محدود بـ 50 ميجابايت عبر Bot API

### استكشاف الأخطاء

#### البوت لا يرد على الرسائل
- تحقق من صحة رمز البوت باستخدام `prx channel doctor telegram`
- تأكد أن معرّف أو اسم مستخدم المرسل موجود في `allowed_users`
- إذا كان `allowed_users` فارغًا، استخدم `/bind <code>` للاقتران أولاً

#### أخطاء حد الطلبات أثناء البث
- زِد `draft_update_interval_ms` (مثلاً إلى `1000` أو أعلى)
- يفرض Telegram حدود طلبات لكل دردشة على تحريرات الرسائل

#### البوت يرد في الرسائل المباشرة لكن ليس في المجموعات
- تأكد أن `mention_only` معيّن على `false`، أو أشر إلى البوت بـ @
- في BotFather، عطّل وضع "Group Privacy" حتى يتمكن البوت من رؤية جميع رسائل المجموعة

---

## Discord {#discord}

> ربط PRX بـ Discord باستخدام تطبيق بوت مع Gateway WebSocket للمراسلة الفورية في الخوادم والرسائل المباشرة.

### المتطلبات الأساسية

- حساب Discord
- تطبيق Discord مع مستخدم بوت مُنشأ في [بوابة المطورين](https://discord.com/developers/applications)
- دعوة البوت إلى خادمك بالصلاحيات المناسبة

### الإعداد السريع

#### 1. إنشاء تطبيق بوت

1. اذهب إلى [بوابة مطوري Discord](https://discord.com/developers/applications)
2. انقر "New Application" وأعطه اسمًا
3. انتقل إلى قسم "Bot" وانقر "Add Bot"
4. انسخ رمز البوت
5. تحت "Privileged Gateway Intents"، فعّل **Message Content Intent**

#### 2. دعوة البوت

أنشئ رابط دعوة تحت "OAuth2 > URL Generator":
- Scopes: `bot`
- Permissions: `Send Messages`، `Read Message History`، `Add Reactions`، `Attach Files`

#### 3. الإعدادات

```toml
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXXXXXXXXXXXXXXXXXXXX"
allowed_users = ["123456789012345678"]
```

#### 4. التحقق

```bash
prx channel doctor discord
```

### مرجع الإعدادات

| الحقل | النوع | القيمة الافتراضية | الوصف |
|-------|-------|-------------------|-------|
| `bot_token` | `String` | *مطلوب* | رمز بوت Discord من بوابة المطورين |
| `guild_id` | `String` | `null` | معرّف خادم (guild) اختياري لتقييد البوت لخادم واحد |
| `allowed_users` | `[String]` | `[]` | معرّفات مستخدمي Discord. فارغ = رفض الكل. `"*"` = السماح للكل |
| `listen_to_bots` | `bool` | `false` | عند التفعيل، يعالج رسائل البوتات الأخرى (يتجاهل رسائله دائمًا) |
| `mention_only` | `bool` | `false` | عند التفعيل، يرد فقط على الرسائل التي تشير إلى البوت بـ @ |

### الميزات

- **Gateway WebSocket** -- تسليم الرسائل الفوري عبر واجهة Gateway API الخاصة بـ Discord
- **دعم الخوادم والرسائل المباشرة** -- يرد في قنوات الخوادم والرسائل المباشرة
- **معالجة المرفقات النصية** -- يجلب ويُدرج مرفقات `text/*` تلقائيًا
- **تقييد الخادم** -- تقييد البوت اختياريًا لخادم واحد باستخدام `guild_id`
- **التواصل بين البوتات** -- فعّل `listen_to_bots` لسير العمل متعدد البوتات
- **مؤشرات الكتابة** -- يعرض حالة الكتابة أثناء توليد الاستجابات

### القيود

- رسائل Discord محدودة بـ 2,000 حرف (يقسّم PRX الاستجابات الأطول تلقائيًا)
- فقط مرفقات نوع MIME من `text/*` تُجلب وتُدرج؛ أنواع الملفات الأخرى تُتخطى
- يجب تفعيل "Message Content Intent" ليتمكن البوت من قراءة نص الرسائل
- يتطلب اتصال WebSocket مستقر ببوابة Discord

### استكشاف الأخطاء

#### البوت متصل لكنه لا يرد
- تأكد أن "Message Content Intent" مفعّل في بوابة المطورين تحت إعدادات Bot
- تحقق أن معرّف مستخدم Discord الخاص بالمرسل موجود في `allowed_users`
- تأكد أن البوت لديه صلاحيات `Send Messages` و`Read Message History` في القناة

#### البوت يعمل فقط في بعض القنوات
- إذا كان `guild_id` معيّنًا، يرد البوت فقط في ذلك الخادم المحدد
- تحقق أن البوت دُعي بالصلاحيات الصحيحة لكل قناة

#### رسائل البوتات الأخرى تُتجاهل
- عيّن `listen_to_bots = true` لمعالجة رسائل حسابات البوتات الأخرى
- يتجاهل البوت دائمًا رسائله لمنع حلقات التغذية الراجعة

---

## Slack {#slack}

> ربط PRX بـ Slack باستخدام بوت مع رموز OAuth وSocket Mode لأحداث الوقت الفعلي ودعم المحادثات في السلاسل.

### المتطلبات الأساسية

- مساحة عمل Slack لديك صلاحية تثبيت التطبيقات فيها
- تطبيق Slack مُنشأ في [api.slack.com/apps](https://api.slack.com/apps)
- رمز بوت (`xoxb-...`) واختياريًا رمز مستوى التطبيق (`xapp-...`) لـ Socket Mode

### الإعداد السريع

#### 1. إنشاء تطبيق Slack

1. اذهب إلى [api.slack.com/apps](https://api.slack.com/apps) وانقر "Create New App"
2. اختر "From scratch" وحدد مساحة عملك
3. تحت "OAuth & Permissions"، أضف صلاحيات البوت هذه:
   - `chat:write`، `channels:history`، `groups:history`، `im:history`، `mpim:history`
   - `files:read`، `files:write`، `reactions:write`، `users:read`
4. ثبّت التطبيق في مساحة عملك وانسخ **Bot User OAuth Token** (`xoxb-...`)

#### 2. تفعيل Socket Mode (موصى به)

1. تحت "Socket Mode"، فعّله وأنشئ رمز مستوى التطبيق (`xapp-...`) بصلاحية `connections:write`
2. تحت "Event Subscriptions"، اشترك في: `message.channels`، `message.groups`، `message.im`، `message.mpim`

#### 3. الإعدادات

```toml
[channels_config.slack]
bot_token = "xoxb-your-bot-token-here"
app_token = "xapp-your-app-token-here"
allowed_users = ["U01ABCDEF"]
```

#### 4. التحقق

```bash
prx channel doctor slack
```

### مرجع الإعدادات

| الحقل | النوع | القيمة الافتراضية | الوصف |
|-------|-------|-------------------|-------|
| `bot_token` | `String` | *مطلوب* | رمز OAuth لبوت Slack (`xoxb-...`) |
| `app_token` | `String` | `null` | رمز مستوى التطبيق (`xapp-...`) لـ Socket Mode. بدونه، يعود إلى الاستطلاع |
| `channel_id` | `String` | `null` | تقييد البوت لقناة واحدة. احذفه أو عيّنه لـ `"*"` للاستماع عبر جميع القنوات |
| `allowed_users` | `[String]` | `[]` | معرّفات مستخدمي Slack. فارغ = رفض الكل. `"*"` = السماح للكل |
| `interrupt_on_new_message` | `bool` | `false` | عند التفعيل، تلغي رسالة جديدة من نفس المرسل الطلب الجاري |
| `thread_replies` | `bool` | `true` | عند التفعيل، تبقى الردود في السلسلة الأصلية. عند التعطيل، تذهب الردود إلى جذر القناة |
| `mention_only` | `bool` | `false` | عند التفعيل، يرد فقط على الإشارات بـ @. تُعالج الرسائل المباشرة دائمًا |

### الميزات

- **Socket Mode** -- تسليم الأحداث الفوري بدون عنوان URL عام (يتطلب `app_token`)
- **الردود في السلاسل** -- يرد تلقائيًا داخل السلسلة الأصلية
- **مرفقات الملفات** -- يحمّل ويُدرج الملفات النصية؛ يعالج الصور حتى 5 ميجابايت
- **أسماء العرض** -- يحلّ معرّفات مستخدمي Slack إلى أسماء العرض مع تخزين مؤقت (صلاحية 6 ساعات)
- **دعم القنوات المتعددة** -- الاستماع عبر قنوات متعددة أو التقييد لواحدة
- **مؤشرات الكتابة** -- يعرض حالة الكتابة أثناء توليد الاستجابات
- **دعم المقاطعة** -- إلغاء الطلبات الجارية عند إرسال المستخدم متابعة

### القيود

- رسائل Slack محدودة بـ 40,000 حرف (نادرًا ما تكون مشكلة)
- تحميل الملفات محدود بـ 256 كيلوبايت للنصوص و5 ميجابايت للصور
- الحد الأقصى 8 مرفقات ملفات تُعالج لكل رسالة
- يتطلب Socket Mode صلاحية `connections:write` على رمز مستوى التطبيق
- بدون Socket Mode (`app_token`)، تعود القناة إلى الاستطلاع بتأخير أعلى

### استكشاف الأخطاء

#### البوت لا يستقبل الرسائل
- تحقق أن Socket Mode مفعّل و`app_token` صحيح
- تأكد أن "Event Subscriptions" تتضمن أحداث `message.*` اللازمة
- تأكد أن البوت دُعي إلى القناة (`/invite @botname`)

#### الردود تذهب إلى القناة بدلاً من السلسلة
- تأكد أن `thread_replies` ليست معيّنة على `false`
- ردود السلاسل تتطلب أن تحتوي الرسالة الأصلية على `thread_ts`

#### مرفقات الملفات لا تُعالج
- تأكد أن البوت لديه صلاحية `files:read`
- فقط أنواع MIME من `text/*` وأنواع الصور الشائعة مدعومة
- تُتخطى الملفات الأكبر من حدود الحجم بصمت

---

## واتساب (Cloud API) {#whatsapp}

> اربط PRX بـ WhatsApp باستخدام Meta Business Cloud API للمراسلة المعتمدة على Webhook مع منصة WhatsApp Business.

### المتطلبات المسبقة

- حساب [Meta Business](https://business.facebook.com/)
- تطبيق WhatsApp Business API مُعدّ في [Meta Developer Portal](https://developers.facebook.com/)
- Phone Number ID وAccess Token من WhatsApp Business API
- نقطة نهاية HTTPS عامة يمكن الوصول إليها للويبهوك

### الإعداد السريع

#### 1. إعداد WhatsApp Business API

1. اذهب إلى [Meta Developer Portal](https://developers.facebook.com/) وأنشئ تطبيقًا
2. أضف منتج "WhatsApp" إلى تطبيقك
3. من "WhatsApp > API Setup"، دوّن **Phone Number ID** وأنشئ **Permanent Access Token**

#### 2. تهيئة PRX

```toml
[channels_config.whatsapp]
access_token = "EAAxxxxxxxxxxxxxxxxxxxxxxxx"
phone_number_id = "123456789012345"
verify_token = "my-secret-verify-token"
allowed_numbers = ["+1234567890"]
```

#### 3. إعداد Webhooks

1. في Meta Developer Portal، اذهب إلى "WhatsApp > Configuration"
2. اضبط رابط webhook على `https://your-domain.com/whatsapp`
3. أدخل نفس `verify_token` الذي ضبطته في PRX
4. اشترك في حقل webhook باسم `messages`

#### 4. التحقق

```bash
prx channel doctor whatsapp
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `access_token` | `String` | *required* | Permanent access token من Meta Business API |
| `phone_number_id` | `String` | *required* | Phone number ID من Meta Business API. وجود هذا الحقل يحدد وضع Cloud API |
| `verify_token` | `String` | *required* | سرّ مشترك لعملية التحقق من webhook |
| `app_secret` | `String` | `null` | App secret للتحقق من توقيع webhook (`HMAC-SHA256`). يمكن ضبطه أيضًا عبر متغير البيئة `ZEROCLAW_WHATSAPP_APP_SECRET` |
| `allowed_numbers` | `[String]` | `[]` | أرقام الهواتف المسموح بها بصيغة E.164 (مثل `"+1234567890"`). القيمة `"*"` = السماح للجميع |

### الميزات

- **مراسلة عبر Webhook** -- يستقبل الرسائل عبر إشعارات push من Meta webhook
- **تصفية أرقام E.164** -- تقييد الوصول على أرقام هواتف محددة
- **فرض HTTPS** -- يرفض نقل البيانات عبر روابط غير HTTPS
- **التحقق من توقيع Webhook** -- تحقق اختياري `HMAC-SHA256` باستخدام `app_secret`
- **رسائل نصية ووسائط** -- يتعامل مع النصوص والصور وأنواع الوسائط الأخرى الواردة

### القيود

- يتطلب نقطة نهاية HTTPS عامة لتسليم webhook
- لدى Cloud API من Meta حدود معدل تعتمد على مستوى نشاطك التجاري
- نافذة مراسلة 24 ساعة: يمكنك الرد فقط خلال 24 ساعة من آخر رسالة للمستخدم (إلا عند استخدام قوالب الرسائل)
- يجب أن تكون أرقام الهواتف بصيغة E.164 عند استخدام قائمة السماح

### استكشاف الأخطاء وإصلاحها

#### فشل التحقق من Webhook
- تأكد أن `verify_token` في إعداد PRX يطابق تمامًا ما أدخلته في Meta Developer Portal
- يجب أن تستجيب نقطة نهاية webhook لطلبات GET مع معامل `hub.challenge`

#### لا يتم استلام الرسائل
- تحقق أن اشتراك webhook يتضمن الحقل `messages`
- تأكد أن رابط webhook متاح للعامة عبر HTTPS
- راجع سجلات تسليم webhook في Meta Developer Portal

#### خطأ "Refusing to transmit over non-HTTPS"
- كل اتصالات WhatsApp Cloud API تتطلب HTTPS
- تأكد أن بوابة PRX خلف proxy ينهي TLS (مثل Caddy أو Nginx مع SSL)

::: tip وضع WhatsApp Web
لعميل WhatsApp Web أصلي لا يتطلب إعداد Meta Business API، راجع [WhatsApp Web](#whatsapp-web).
:::

---

## واتساب Web {#whatsapp-web}

> اربط PRX بـ WhatsApp باستخدام عميل Web أصلي مكتوب بـ Rust (wa-rs) مع تشفير طرفي، وربط عبر QR code أو pair code، ودعم كامل للوسائط.

### المتطلبات المسبقة

- حساب WhatsApp برقم هاتف نشط
- بناء PRX مع علم الميزة `whatsapp-web`
- لا حاجة إلى حساب Meta Business API

### الإعداد السريع

#### 1. تفعيل علم الميزة

ابنِ PRX مع دعم WhatsApp Web:

```bash
cargo build --release --features whatsapp-web
```

#### 2. التهيئة

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session.db"
allowed_numbers = ["+1234567890", "*"]
```

لربط pair code (بدل QR code):

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session.db"
pair_phone = "15551234567"
allowed_numbers = ["*"]
```

#### 3. ربط الحساب

شغّل PRX. في أول تشغيل سيعرض أحد الخيارين:
- **QR code** في الطرفية لمسحه بتطبيق WhatsApp على الهاتف، أو
- **pair code** إذا تم ضبط `pair_phone` (أدخل الرمز في WhatsApp > Linked Devices)

#### 4. التحقق

```bash
prx channel doctor whatsapp
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `session_path` | `String` | *required* | مسار قاعدة بيانات جلسة SQLite. وجود هذا الحقل يحدد وضع Web |
| `pair_phone` | `String` | `null` | رقم الهاتف لربط pair code (الصيغة: رمز الدولة + الرقم، مثل `"15551234567"`). إذا لم يُضبط، يتم استخدام QR code |
| `pair_code` | `String` | `null` | Pair code مخصص للربط. اتركه فارغًا ليُنشئه WhatsApp تلقائيًا |
| `allowed_numbers` | `[String]` | `[]` | أرقام الهواتف المسموح بها بصيغة E.164 (مثل `"+1234567890"`). القيمة `"*"` = السماح للجميع |

### الميزات

- **لا حاجة إلى Meta Business API** -- اتصال مباشر كجهاز مرتبط عبر بروتوكول WhatsApp Web
- **تشفير طرفي (End-to-end)** -- الرسائل مشفرة عبر Signal Protocol مثل عملاء WhatsApp الرسميين
- **ربط عبر QR code وpair code** -- طريقتان لربط حساب WhatsApp
- **جلسات مستمرة** -- حالة الجلسة محفوظة في SQLite محلي وتستمر بعد إعادة التشغيل
- **مجموعات ورسائل مباشرة** -- يدعم المحادثات الخاصة ومحادثات المجموعات
- **رسائل الوسائط** -- يتعامل مع الصور والمستندات وأنواع الوسائط الأخرى
- **دعم الرسائل الصوتية** -- يفرّغ الرسائل الصوتية الواردة (عند تهيئة STT) ويمكنه الرد بصوت (عند تهيئة TTS)
- **الحضور والتفاعلات** -- يدعم مؤشرات الكتابة وتفاعلات الرسائل

### القيود

- يتطلب علم الميزة `whatsapp-web` وقت البناء
- يدعم جلسة جهاز مرتبط واحدة فقط لكل رقم هاتف (قيد من WhatsApp)
- قد تنتهي الجلسة عند عدم الاستخدام لفترة طويلة؛ يتطلب إعادة ربط
- يعمل على macOS وLinux وWindows WSL2 فقط (مثل PRX)
- قد يطلب WhatsApp إعادة المصادقة أحيانًا

### استكشاف الأخطاء وإصلاحها

#### لا يظهر QR code
- تأكد من ضبط `session_path` وأن المجلد قابل للكتابة
- تحقق أن PRX بُني باستخدام `--features whatsapp-web`
- احذف قاعدة بيانات الجلسة وأعد التشغيل لفرض عملية ربط جديدة

#### انتهت الجلسة أو انقطع الاتصال
- احذف قاعدة بيانات الجلسة في `session_path` المهيأ
- أعد تشغيل PRX لبدء تدفق QR code أو pair code جديد

#### لا يتم تفريغ الرسائل الصوتية
- هيّئ قسم `[transcription]` في إعداد PRX لتفعيل STT
- مزودات STT المدعومة: OpenAI Whisper وDeepgram وAssemblyAI وGoogle STT

::: tip وضع Cloud API
إذا كان لديك حساب Meta Business وتفضّل المراسلة المعتمدة على webhook، راجع [WhatsApp (Cloud API)](#whatsapp).
:::

---

## سيجنال {#signal}

> اربط PRX بـ Signal باستخدام JSON-RPC وSSE API من signal-cli daemon للمراسلة المشفرة في الرسائل الخاصة والمجموعات.

### المتطلبات المسبقة

- رقم هاتف مسجّل في Signal
- تثبيت [signal-cli](https://github.com/AsamK/signal-cli) وتسجيله
- تشغيل signal-cli في وضع daemon مع تفعيل HTTP API

### الإعداد السريع

#### 1. تثبيت وتسجيل signal-cli

```bash
# Install signal-cli (see https://github.com/AsamK/signal-cli for latest)
# Register your phone number
signal-cli -u +1234567890 register
signal-cli -u +1234567890 verify <verification-code>
```

#### 2. تشغيل signal-cli Daemon

```bash
signal-cli -u +1234567890 daemon --http localhost:8686
```

#### 3. التهيئة

```toml
[channels_config.signal]
http_url = "http://127.0.0.1:8686"
account = "+1234567890"
allowed_from = ["+1987654321", "*"]
```

#### 4. التحقق

```bash
prx channel doctor signal
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `http_url` | `String` | *required* | Base URL لخدمة signal-cli HTTP daemon (مثل `"http://127.0.0.1:8686"`) |
| `account` | `String` | *required* | رقم هاتف E.164 لحساب signal-cli (مثل `"+1234567890"`) |
| `group_id` | `String` | `null` | تصفية الرسائل حسب المجموعة. `null` = قبول الكل (رسائل مباشرة ومجموعات). `"dm"` = الرسائل المباشرة فقط. Group ID محدد = تلك المجموعة فقط |
| `allowed_from` | `[String]` | `[]` | أرقام هواتف المرسلين المسموح بها بصيغة E.164. القيمة `"*"` = السماح للجميع |
| `ignore_attachments` | `bool` | `false` | تخطي الرسائل التي تحتوي على مرفقات فقط (بدون نص) |
| `ignore_stories` | `bool` | `false` | تخطي رسائل القصص الواردة |

### الميزات

- **تشفير طرفي** -- كل الرسائل مشفرة عبر Signal Protocol
- **دعم الرسائل الخاصة والمجموعات** -- التعامل مع الرسائل المباشرة ومحادثات المجموعات
- **تدفق أحداث SSE** -- الاستماع عبر Server-Sent Events على `/api/v1/events` للتسليم الفوري
- **إرسال عبر JSON-RPC** -- إرسال الردود عبر JSON-RPC على `/api/v1/rpc`
- **تصفية مرنة للمجموعات** -- قبول كل الرسائل، أو الرسائل المباشرة فقط، أو مجموعة محددة
- **معالجة المرفقات** -- معالجة الرسائل ذات المرفقات فقط أو تخطيها اختياريًا

### القيود

- يتطلب تشغيل signal-cli كعملية daemon منفصلة
- يجب أن يكون signal-cli مسجلاً ومؤكداً برقم هاتف صالح
- كل instance من signal-cli يدعم رقم هاتف واحد
- إرسال رسائل المجموعات يتطلب أن يكون حساب signal-cli عضوًا في المجموعة
- signal-cli تطبيق Java وله متطلبات موارد خاصة به

### استكشاف الأخطاء وإصلاحها

#### تعذر الاتصال بـ signal-cli
- تحقق من عمل signal-cli daemon: `curl http://127.0.0.1:8686/api/v1/about`
- افحص أن `http_url` يطابق عنوان الربط والمنفذ في daemon
- تأكد من عدم وجود قواعد جدار ناري تمنع الاتصال

#### يتم تجاهل رسائل المجموعات
- افحص مرشح `group_id` -- إذا كان `"dm"` فسيتم استبعاد رسائل المجموعات
- إذا كان مضبوطًا على Group ID محدد، ستُقبل رسائل تلك المجموعة فقط
- اضبط `group_id` على `null` (أو احذفه) لقبول كل الرسائل

#### يتم تخطي الرسائل ذات المرفقات فقط
- هذا سلوك متوقع عند `ignore_attachments = true`
- اضبط `ignore_attachments = false` لمعالجة هذه الرسائل

---

## iMessage (آي مسج) {#imessage}

> اربط PRX بـ iMessage باستخدام قاعدة بيانات Messages في macOS وجسر AppleScript لتكامل iMessage أصلي.

### المتطلبات المسبقة

- **macOS فقط** -- تكامل iMessage يتطلب macOS (يُوصى بـ Monterey 12.0 أو أحدث)
- حساب iMessage نشط ومسجل الدخول في تطبيق Messages
- منح Full Disk Access لعملية PRX (لقراءة قاعدة بيانات Messages)

### الإعداد السريع

#### 1. منح Full Disk Access

1. افتح **System Settings > Privacy & Security > Full Disk Access**
2. أضف تطبيق الطرفية أو ملف PRX التنفيذي إلى القائمة
3. أعد تشغيل الطرفية أو عملية PRX

#### 2. التهيئة

```toml
[channels_config.imessage]
allowed_contacts = ["+1234567890", "user@icloud.com"]
```

#### 3. التحقق

```bash
prx channel doctor imessage
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `allowed_contacts` | `[String]` | *required* | جهات iMessage المسموح بها: أرقام هواتف (E.164) أو عناوين بريد إلكتروني. القائمة الفارغة = رفض الجميع |

### الميزات

- **تكامل macOS أصلي** -- قراءة مباشرة من قاعدة بيانات Messages SQLite
- **جسر AppleScript** -- إرسال الردود عبر `osascript` لتسليم موثوق
- **جهات هاتف وبريد إلكتروني** -- التصفية حسب أرقام الهواتف أو بريد Apple ID
- **دعم macOS الحديث** -- التعامل مع صيغة `attributedBody` typedstream في macOS Ventura وما بعده
- **يعتمد على polling** -- فحص دوري لقاعدة بيانات Messages لاكتشاف الرسائل الجديدة

### القيود

- **macOS فقط** -- غير متاح على Linux أو Windows
- يتطلب Full Disk Access لقراءة `~/Library/Messages/chat.db`
- يجب أن يكون تطبيق Messages قيد التشغيل (أو على الأقل مسجل الدخول)
- لا يمكن بدء محادثات مع جهات جديدة؛ يجب وجود محادثة سابقة مع الجهة
- لا يوجد دعم حالي لمحادثات iMessage الجماعية
- فاصل polling يضيف تأخيرًا بسيطًا مقارنة بالقنوات المبنية على push
- قد لا يعمل الإرسال عبر AppleScript في بيئات macOS بدون واجهة رسومية (SSH فقط)

### استكشاف الأخطاء وإصلاحها

#### "Permission denied" عند قراءة قاعدة بيانات Messages
- تأكد من منح Full Disk Access لعملية PRX أو الطرفية الأب
- على macOS Ventura+ تحقق من **System Settings > Privacy & Security > Full Disk Access**
- أعد تشغيل الطرفية بعد منح الصلاحيات

#### لا يتم اكتشاف الرسائل
- تحقق أن تطبيق Messages مسجل الدخول باستخدام Apple ID
- تأكد أن جهة الاتصال موجودة في `allowed_contacts` (رقم E.164 أو بريد إلكتروني)
- قد تتطلب الرسائل الجديدة دورة polling واحدة لاكتشافها

#### لا يتم إرسال الردود
- تأكد أن تطبيق Messages قيد التشغيل (وليس تسجيل دخول فقط)
- إرسال AppleScript يتطلب وصول GUI؛ جلسات SSH فقط قد تفشل
- راجع macOS Console.app لأخطاء AppleScript
