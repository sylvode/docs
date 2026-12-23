---
title: المؤسسات والبروتوكولات المفتوحة
---

# المؤسسات والبروتوكولات المفتوحة

---

## Lark / Feishu (لارك / فيشو) {#lark}

> اربط PRX بـ Lark (الدولي) أو Feishu (برّ الصين الرئيسي) باستخدام Open Platform API مع WebSocket long-connection أو تسليم أحداث HTTP webhook.

### المتطلبات المسبقة

- مؤسسة (tenant) على Lark أو Feishu
- تطبيق مُنشأ في [Lark Developer Console](https://open.larksuite.com/app) أو [Feishu Developer Console](https://open.feishu.cn/app)
- App ID وApp Secret وVerification Token من لوحة المطور

### الإعداد السريع

#### 1. إنشاء تطبيق Bot

1. اذهب إلى لوحة المطور وأنشئ Custom App جديدًا
2. ضمن "Credentials" انسخ **App ID** و**App Secret**
3. ضمن "Event Subscriptions" انسخ **Verification Token**
4. أضف قدرة البوت واضبط الصلاحيات التالية:
   - `im:message`, `im:message.group_at_msg`, `im:message.p2p_msg`

#### 2. التهيئة

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
verification_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["ou_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"]
```

لـ Feishu (الصين):

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
verification_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
use_feishu = true
allowed_users = ["*"]
```

#### 3. التحقق

```bash
prx channel doctor lark
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `app_id` | `String` | *required* | App ID من لوحة مطور Lark/Feishu |
| `app_secret` | `String` | *required* | App Secret من لوحة المطور |
| `verification_token` | `String` | `null` | Verification token للتحقق من webhook |
| `encrypt_key` | `String` | `null` | مفتاح تشفير لفك تشفير رسائل webhook |
| `allowed_users` | `[String]` | `[]` | معرّفات المستخدمين أو union IDs المسموح بها. فارغة = رفض الجميع. `"*"` = السماح للجميع |
| `mention_only` | `bool` | `false` | عند `true` يرد فقط على @-mentions في المجموعات. الرسائل المباشرة تُعالج دائمًا |
| `use_feishu` | `bool` | `false` | عند `true` يستخدم نقاط نهاية Feishu (CN) بدل Lark (الدولي) |
| `receive_mode` | `String` | `"websocket"` | وضع استقبال الأحداث: `"websocket"` (افتراضي، لا يحتاج رابطًا عامًا) أو `"webhook"` |
| `port` | `u16` | `null` | منفذ HTTP لوضع webhook فقط. مطلوب عندما `receive_mode = "webhook"`، ومُتجاهل في websocket |

### الميزات

- **WebSocket long-connection** -- اتصال WSS دائم لأحداث فورية بدون رابط عام (الوضع الافتراضي)
- **وضع HTTP webhook** -- طريقة بديلة لتسليم الأحداث عبر HTTP callbacks عند الحاجة
- **دعم Lark وFeishu** -- تبديل تلقائي لنقاط API بين Lark (الدولي) وFeishu (الصين)
- **تفاعلات تأكيد الاستلام** -- يضيف تفاعلات مناسبة للّغة/المنطقة (zh-CN وzh-TW وen وja)
- **مراسلة مباشرة ومجموعات** -- يدعم الدردشات الخاصة ومحادثات المجموعات
- **إدارة tenant access token** -- جلب وتجديد تلقائي لرموز الوصول الخاصة بالمؤسسة
- **إزالة تكرار الرسائل** -- يمنع المعالجة المزدوجة لرسائل WebSocket ضمن نافذة 30 دقيقة

### القيود

- وضع WebSocket يتطلب اتصالًا خارجيًا ثابتًا بخوادم Lark/Feishu
- وضع Webhook يتطلب نقطة نهاية HTTPS عامة
- يجب إضافة البوت إلى المجموعة قبل أن يستقبل رسائل المجموعة
- Feishu وLark يستخدمان نطاقات API مختلفة؛ تأكد أن `use_feishu` يطابق منطقة المؤسسة
- قد يتطلب الأمر موافقة تطبيق المؤسسة حسب سياسات إدارة المؤسسة

### استكشاف الأخطاء وإصلاحها

#### البوت لا يستقبل الرسائل
- في وضع websocket، تأكد أن الاتصالات الخارجية إلى `open.larksuite.com` (أو `open.feishu.cn`) مسموحة
- تحقق أن التطبيق يملك صلاحيات `im:message` المطلوبة وأنه تم اعتماده/نشره
- تأكد أن البوت مضاف للمجموعة أو أن المستخدم بدأ رسالة مباشرة معه

#### "Verification failed" في أحداث webhook
- تحقق أن `verification_token` يطابق القيمة في لوحة المطور
- إذا كنت تستخدم `encrypt_key` فتأكد من مطابقته للإعداد في اللوحة تمامًا

#### منطقة API غير صحيحة
- إذا كنت تستخدم مؤسسة Feishu (الصين)، اضبط `use_feishu = true`
- إذا كنت تستخدم مؤسسة Lark (الدولي)، تأكد أن `use_feishu = false` (الافتراضي)

---

## DingTalk (دينغ توك) {#dingtalk}

> اربط PRX بـ DingTalk باستخدام Stream Mode WebSocket API للمراسلة الفورية عبر البوت على منصة العمل من Alibaba.

### المتطلبات المسبقة

- مؤسسة DingTalk (شركة أو فريق)
- تطبيق bot مُنشأ في [DingTalk Developer Console](https://open-dev.dingtalk.com/)
- Client ID (AppKey) وClient Secret (AppSecret) من لوحة المطور

### الإعداد السريع

#### 1. إنشاء DingTalk Bot

1. اذهب إلى [DingTalk Open Platform](https://open-dev.dingtalk.com/) وسجّل الدخول
2. أنشئ "Enterprise Internal Application" جديدًا (أو "H5 Micro Application")
3. أضف قدرة "Robot" إلى تطبيقك
4. ضمن "Credentials" انسخ **Client ID** (AppKey) و**Client Secret** (AppSecret)
5. فعّل "Stream Mode" ضمن إعدادات البوت

#### 2. التهيئة

```toml
[channels_config.dingtalk]
client_id = "dingxxxxxxxxxxxxxxxxxx"
client_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["manager1234"]
```

#### 3. التحقق

```bash
prx channel doctor dingtalk
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `client_id` | `String` | *required* | Client ID (AppKey) من لوحة مطور DingTalk |
| `client_secret` | `String` | *required* | Client Secret (AppSecret) من لوحة المطور |
| `allowed_users` | `[String]` | `[]` | Staff IDs المسموح بها في DingTalk. فارغة = رفض الجميع. `"*"` = السماح للجميع |

### الميزات

- **Stream Mode WebSocket** -- اتصال WebSocket دائم مع بوابة DingTalk لتسليم الرسائل لحظيًا
- **لا يحتاج رابطًا عامًا** -- Stream Mode يعتمد اتصالًا خارجيًا صادرًا، دون إعداد webhook وارد
- **دردشات خاصة ومجموعات** -- التعامل مع محادثات 1:1 ورسائل المجموعات
- **Session webhooks** -- إرسال الردود عبر روابط webhook خاصة بكل رسالة يوفّرها DingTalk
- **تسجيل تلقائي مع البوابة** -- التسجيل مع بوابة DingTalk للحصول على WebSocket endpoint وتذكرة
- **اكتشاف نوع المحادثة** -- التمييز بين المحادثات الخاصة ومحادثات المجموعات

### القيود

- Stream Mode يتطلب اتصال WebSocket خارجيًا ثابتًا إلى خوادم DingTalk
- الردود تستخدم Session webhooks لكل رسالة، وقد تنتهي صلاحيتها إذا تأخر الاستخدام
- يجب إضافة البوت إلى المجموعة بواسطة مشرف قبل أن يستقبل رسائل المجموعة
- توثيق DingTalk غالبًا باللغة الصينية؛ الدعم الدولي محدود
- قد يتطلب نشر التطبيقات الداخلية موافقة إدارة المؤسسة

### استكشاف الأخطاء وإصلاحها

#### البوت لا يتصل بـ DingTalk
- تحقق من صحة `client_id` و`client_secret`
- تأكد من تفعيل "Stream Mode" في لوحة مطور DingTalk ضمن إعدادات البوت
- افحص أن الاتصالات الخارجية إلى خوادم DingTalk غير محجوبة بجدار ناري

#### يتم استلام الرسائل لكن الردود تفشل
- Session webhooks مرتبطة بكل رسالة وقد تنتهي سريعًا؛ أرسل الردود دون تأخير
- تحقق من امتلاك البوت لصلاحيات API اللازمة في لوحة المطور

#### لا يتم استلام رسائل المجموعات
- يجب إضافة البوت إلى المجموعة بشكل صريح بواسطة مشرف
- تحقق أن Staff ID للمرسل ضمن `allowed_users`، أو اضبط `allowed_users = ["*"]`

---

## Mattermost (ماترموست) {#mattermost}

> اربط PRX بـ Mattermost باستخدام REST API v4 للمراسلة في هذا البديل المفتوح المصدر والمستضاف ذاتيًا لـ Slack.

### المتطلبات المسبقة

- خادم Mattermost (مستضاف ذاتيًا أو سحابي)
- حساب bot مُنشأ في Mattermost مع personal access token
- دعوة البوت إلى القنوات التي يجب أن يعمل فيها

### الإعداد السريع

#### 1. إنشاء حساب Bot

1. اذهب إلى **System Console > Integrations > Bot Accounts** وفعّل حسابات البوت
2. اذهب إلى **Integrations > Bot Accounts > Add Bot Account**
3. اضبط اسم المستخدم واسم العرض والدور
4. انسخ **Access Token** الذي تم توليده

بديلًا من ذلك، يمكنك إنشاء حساب مستخدم عادي وتوليد personal access token من **Profile > Security > Personal Access Tokens**.

#### 2. التهيئة

```toml
[channels_config.mattermost]
url = "https://mattermost.example.com"
bot_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
channel_id = "abc123def456ghi789"
allowed_users = ["user123456"]
```

#### 3. التحقق

```bash
prx channel doctor mattermost
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `url` | `String` | *required* | رابط خادم Mattermost (مثل `"https://mattermost.example.com"`) |
| `bot_token` | `String` | *required* | Bot access token أو personal access token |
| `channel_id` | `String` | `null` | Channel ID اختياري لتقييد البوت على قناة واحدة |
| `allowed_users` | `[String]` | `[]` | Mattermost user IDs المسموح بها. فارغة = رفض الجميع. `"*"` = السماح للجميع |
| `thread_replies` | `bool` | `true` | عند `true` تكون الردود ضمن thread للمنشور الأصلي. عند `false` تُنشر الردود في جذر القناة |
| `mention_only` | `bool` | `false` | عند `true` يرد فقط على الرسائل التي تتضمن @-mention للبوت |

### الميزات

- **REST API v4** -- استخدام Mattermost API القياسي لإرسال واستقبال الرسائل
- **ردود Threaded** -- الرد تلقائيًا داخل thread الأصلي
- **مؤشرات الكتابة** -- إظهار حالة الكتابة أثناء توليد الرد
- **ملائم للاستضافة الذاتية** -- يعمل مع أي نشر لـ Mattermost بدون اعتماديات خارجية
- **تقييد القناة** -- حصر البوت اختياريًا في قناة واحدة عبر `channel_id`
- **تصفية mentions** -- الرد فقط على @-mentions في القنوات المزدحمة

### القيود

- يستخدم polling بدل WebSocket لتسليم الرسائل، مما يضيف تأخيرًا بسيطًا
- يجب أن يكون البوت عضوًا في القناة لقراءة الرسائل وإرسالها
- تفعيل حسابات البوت يتطلب System Admin في Mattermost System Console
- معالجة مرفقات الملفات غير مدعومة حاليًا
- تتم إزالة الشرطة المائلة الأخيرة في الرابط تلقائيًا

### استكشاف الأخطاء وإصلاحها

#### البوت لا يرد
- تأكد أن `url` لا يحتوي على trailing slash (يُزال تلقائيًا، لكن تحقق)
- تأكد من صحة bot token: `curl -H "Authorization: Bearer <token>" https://your-mm.com/api/v4/users/me`
- تأكد من إضافة البوت إلى القناة

#### الردود تذهب إلى مكان خاطئ
- إذا كان `thread_replies = true` فالرد يكون في thread حسب `root_id` للمنشور الأصلي
- إذا لم تكن الرسالة الأصلية ضمن thread، سيتم إنشاء thread جديد
- اضبط `thread_replies = false` للنشر دائمًا في جذر القناة

#### البوت يرد على كل شيء في القناة
- اضبط `mention_only = true` للرد فقط عند @-mention
- أو قيد البوت في قناة مخصصة عبر `channel_id`

---

## Nextcloud Talk (نكست كلاود Talk) {#nextcloud-talk}

> اربط PRX بـ Nextcloud Talk باستخدام OCS API وتسليم رسائل مبني على webhook للمراسلة الجماعية المستضافة ذاتيًا.

### المتطلبات المسبقة

- نسخة Nextcloud (يُوصى بالإصدار 25 أو أحدث) مع تفعيل تطبيق Talk
- bot app token لمصادقة OCS API
- إعداد webhook لتسليم الرسائل الواردة

### الإعداد السريع

#### 1. إنشاء Bot App Token

في Nextcloud، أنشئ app password:
1. اذهب إلى **Settings > Security > Devices & Sessions**
2. أنشئ app password جديدًا باسم وصفي (مثل "PRX Bot")
3. انسخ الرمز الذي تم توليده

بديلًا من ذلك، لـ Nextcloud Talk Bot API (Nextcloud 27+):
1. استخدم `occ` لتسجيل بوت: `php occ talk:bot:setup "PRX" <secret> <webhook-url>`

#### 2. التهيئة

```toml
[channels_config.nextcloud_talk]
base_url = "https://cloud.example.com"
app_token = "xxxxx-xxxxx-xxxxx-xxxxx-xxxxx"
allowed_users = ["admin", "alice"]
```

#### 3. إعداد Webhooks

هيّئ Nextcloud Talk bot لإرسال أحداث webhook إلى نقطة بوابة PRX:

```
POST https://your-prx-domain.com/nextcloud-talk
```

#### 4. التحقق

```bash
prx channel doctor nextcloud_talk
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `base_url` | `String` | *required* | الرابط الأساسي لـ Nextcloud (مثل `"https://cloud.example.com"`) |
| `app_token` | `String` | *required* | Bot app token لمصادقة bearer على OCS API |
| `webhook_secret` | `String` | `null` | سرّ مشترك للتحقق من توقيع webhook عبر `HMAC-SHA256`. يمكن ضبطه أيضًا عبر متغير البيئة `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET` |
| `allowed_users` | `[String]` | `[]` | Nextcloud actor IDs المسموح بها. فارغة = رفض الجميع. `"*"` = السماح للجميع |

### الميزات

- **تسليم عبر Webhook** -- استلام الرسائل عبر HTTP webhook push من Nextcloud Talk
- **ردود عبر OCS API** -- إرسال الردود من خلال Nextcloud Talk OCS REST API
- **تحقق HMAC-SHA256** -- تحقق اختياري من توقيع webhook باستخدام `webhook_secret`
- **دعم صيغ Payload متعددة** -- يدعم الصيغة القديمة/المخصصة وصيغة Activity Streams 2.0 (webhooks الخاصة ببوت Nextcloud Talk)
- **استضافة ذاتية** -- يعمل مع أي نسخة Nextcloud مع بقاء كل البيانات ضمن بنيتك التحتية

### القيود

- يتطلب نقطة نهاية HTTPS عامة لتسليم webhook (أو reverse proxy)
- Nextcloud Talk bot API متاح من Nextcloud 27+؛ الإصدارات الأقدم تتطلب إعداد webhook مخصص
- يجب تسجيل البوت داخل غرفة Talk لاستقبال الرسائل
- معالجة الملفات والوسائط غير مدعومة حاليًا
- payloads التي تستخدم timestamps بالميلي ثانية تُطبّع تلقائيًا إلى ثوانٍ

### استكشاف الأخطاء وإصلاحها

#### لا يتم استلام أحداث webhook
- تأكد أن رابط webhook متاح للعامة ويشير إلى `https://your-domain/nextcloud-talk`
- تأكد من تسجيل البوت في غرفة Talk
- راجع سجلات خادم Nextcloud لأخطاء تسليم webhook

#### فشل التحقق من التوقيع
- تأكد أن `webhook_secret` يطابق السر المستخدم عند تسجيل البوت
- يمكن ضبط السر عبر الإعدادات أو متغير البيئة `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET`

#### لا يتم نشر الردود
- تأكد أن `base_url` صحيح ويمكن الوصول إليه من خادم PRX
- تحقق أن `app_token` لديه صلاحية نشر الرسائل في الغرفة
- راجع استجابة OCS API لأخطاء المصادقة أو الصلاحيات

---

## QQ (كيوكيو) {#qq}

> اربط PRX بـ QQ باستخدام Bot API الرسمي مع دعم الرسائل الخاصة ومحادثات المجموعات وguilds ومرفقات الوسائط.

### المتطلبات المسبقة

- حساب QQ (شخصي أو مؤسسي)
- تطبيق bot مسجل على [QQ Open Platform](https://q.qq.com/)
- App ID وApp Secret من لوحة المطور
- يجب اعتماد البوت ونشره (يتوفر sandbox mode للاختبار)

### الإعداد السريع

#### 1. إنشاء QQ Bot

1. اذهب إلى [QQ Open Platform](https://q.qq.com/) وسجّل الدخول بحساب QQ
2. انتقل إلى "Applications" وأنشئ تطبيق bot جديدًا
3. املأ اسم البوت والوصف والصورة الرمزية
4. ضمن "Development Settings" انسخ **App ID** و**App Secret**
5. هيّئ intents الخاصة بالبوت (أنواع الرسائل التي يجب أن يستقبلها)
6. للاختبار، فعّل sandbox mode لحصر البوت في test guild محددة

#### 2. التهيئة

أضف ما يلي إلى ملف إعداد PRX:

```toml
[channels_config.qq]
app_id = "102012345"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["user_openid_1", "user_openid_2"]
sandbox = true
```

اضبط `sandbox = false` بعد اعتماد البوت للاستخدام الإنتاجي.

#### 3. التحقق

```bash
prx channel doctor qq
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `app_id` | `String` | *required* | Application ID من لوحة مطور QQ Open Platform |
| `app_secret` | `String` | *required* | Application secret من لوحة المطور |
| `allowed_users` | `[String]` | `[]` | User OpenIDs المسموح بها. فارغة = وضع pairing. `"*"` = السماح للجميع |
| `sandbox` | `bool` | `false` | عند `true` يتم الاتصال بـ sandbox gateway للاختبار |
| `intents` | `[String]` | `["guilds", "guild_messages", "direct_messages"]` | Event intents المطلوب الاشتراك بها |
| `stream_mode` | `String` | `"none"` | وضع البث: `"none"` أو `"typing"`. وضع typing يرسل مؤشر كتابة أثناء التوليد |
| `interrupt_on_new_message` | `bool` | `false` | عند `true` تلغي الرسالة الجديدة من نفس المرسل الطلب الجاري |
| `mention_only` | `bool` | `false` | عند `true` يرد فقط على @-mentions في قنوات المجموعة أو guild. الرسائل المباشرة تُعالج دائمًا |
| `ack_reactions` | `bool` | *inherited* | تجاوز لإعداد `ack_reactions` العام. يعود إلى `[channels_config].ack_reactions` إذا لم يُضبط |

### آلية العمل

يتصل PRX بـ QQ Bot API عبر تدفق أحداث يعتمد على WebSocket. دورة الاتصال كالتالي:

1. **Authentication** -- يحصل PRX على access token باستخدام App ID وApp Secret عبر OAuth2 client credentials
2. **Gateway discovery** -- يطلب البوت WebSocket gateway URL من QQ API
3. **Session establishment** -- يتم فتح اتصال WebSocket إلى البوابة باستخدام access token
4. **Intent subscription** -- يحدد البوت أنواع الأحداث التي يريد استقبالها
5. **Event loop** -- تُرسل الرسائل الواردة إلى PRX agent loop؛ وتُرسل الردود عبر REST API

```
QQ Gateway (WSS) ──► PRX Channel Handler ──► Agent Loop
                                                │
QQ REST API ◄───── Reply with message ◄────────┘
```

### الميزات

- **مراسلة guild والمجموعات** -- الرد على الرسائل في QQ guilds (القنوات) ومحادثات المجموعات
- **رسائل مباشرة** -- التعامل مع المحادثات الخاصة 1:1 مع المستخدمين
- **وضع Pairing** -- ربط آمن برمز لمرة واحدة عند عدم ضبط مستخدمين مسموحين
- **مرفقات الوسائط** -- دعم إرسال واستقبال الصور والملفات والبطاقات الغنية
- **ردود Markdown** -- تدعم بوتات QQ جزءًا من تنسيق Markdown في الردود
- **تفاعلات التأكيد** -- يضيف تفاعلات لتأكيد استلام الرسائل عند التفعيل
- **Sandbox mode** -- اختبار البوت في بيئة guild معزولة قبل النشر الإنتاجي
- **تجديد تلقائي للرمز** -- يتم تحديث access tokens تلقائيًا قبل الانتهاء
- **متعدد المنصات** -- يعمل على QQ desktop وmobile وQQ for Linux

### أنواع الرسائل

يدعم QQ Bot API عدة أنواع لمحتوى الرسائل:

| النوع | الاتجاه | الوصف |
|------|-----------|-------------|
| Text | Send / Receive | رسائل نصية عادية حتى 2,048 حرفًا |
| Markdown | Send | نص منسق باستخدام جزء Markdown المدعوم في QQ |
| Image | Send / Receive | مرفقات صور (JPEG, PNG, GIF) |
| File | Receive | مرفقات ملفات من المستخدمين |
| Rich embed | Send | رسائل بطاقة مهيكلة بعنون ووصف وصورة مصغرة |
| Ark template | Send | رسائل غنية معتمدة على قوالب باستخدام نظام Ark في QQ |

### النوايا (Intents)

تتحكم Intents في الأحداث التي يستقبلها البوت. Intents المتاحة:

| Intent | الأحداث | ملاحظات |
|--------|--------|-------|
| `guilds` | إنشاء/تحديث/حذف Guild | تغييرات بيانات Guild |
| `guild_members` | إضافة/تحديث/إزالة عضو | يتطلب صلاحيات مرتفعة |
| `guild_messages` | الرسائل في قنوات النص داخل Guild | الأكثر شيوعًا |
| `guild_message_reactions` | إضافة/إزالة تفاعلات داخل Guild | تفاعلات Emoji |
| `direct_messages` | الرسائل الخاصة مع البوت | موصى به دائمًا |
| `group_and_c2c` | محادثات المجموعات ورسائل C2C | يتطلب موافقة منفصلة |
| `interaction` | ضغط الأزرار والتفاعلات | لمكونات الرسائل التفاعلية |

### القيود

- QQ Bot API مقيّد جغرافيًا؛ التوفر الأساسي في برّ الصين الرئيسي
- sandbox mode يقيّد البوت إلى test guild واحدة بعدد أعضاء محدود
- بوتات الإنتاج تتطلب موافقة فريق مراجعة QQ Open Platform
- رسائل المجموعات وC2C تتطلب طلب صلاحية منفصل
- رفع الملفات محدود بـ 20 MB لكل مرفق
- QQ يفرض مراجعة محتوى الرسائل؛ المحتوى المحظور قد يُسقط دون إشعار
- توجد حدود معدل: نحو 5 رسائل/ثانية لكل guild، و2/ثانية للرسائل المباشرة
- لا يمكن للبوت بدء المحادثات؛ يجب أن يضيفه المستخدم أو المشرف أولًا

### استكشاف الأخطاء وإصلاحها

#### البوت لا يتصل بـ QQ gateway

- تحقق من صحة `app_id` و`app_secret` باستخدام `prx channel doctor qq`
- عند استخدام sandbox mode، تأكد من ضبط `sandbox = true` (بوابات sandbox والإنتاج مختلفة)
- تأكد أن الاتصالات الخارجية إلى `api.sgroup.qq.com` وبوابة WebSocket غير محجوبة

#### البوت يتصل لكنه لا يستقبل الرسائل

- تحقق أن `intents` المناسبة لحالة الاستخدام مهيأة
- في قنوات guild، قد يحتاج البوت صلاحية "Receive Messages" من مشرف guild
- تأكد أن OpenID للمرسل موجود في `allowed_users`، أو اضبط `allowed_users = ["*"]`

#### الردود لا تصل

- QQ يفرض مراجعة محتوى؛ راجع سجلات PRX لردود الرفض من API
- تأكد أن البوت يملك صلاحية "Send Messages" في guild أو المجموعة المستهدفة
- لردود DM، يجب أن يرسل المستخدم رسالة للبوت أولًا لفتح المحادثة

#### فشل تجديد الرمز

- قد يكون App Secret تم تدويره في لوحة المطور؛ حدّث الإعداد بالقيمة الجديدة
- مشاكل الشبكة قد تمنع تجديد الرمز؛ افحص الاتصال بـ `bots.qq.com`

### صفحات ذات صلة

- [نظرة عامة على القنوات](/ar/prx/channels/)
- [DingTalk](#dingtalk) -- إعداد مشابه لمنصة DingTalk
- [Lark](#lark) -- إعداد مشابه لـ Lark / Feishu
- [Security: Pairing](/ar/prx/security/policy-engine#pairing) -- تفاصيل ربط pairing برمز لمرة واحدة

---

## LINQ (لينك) {#linq}

> اربط PRX بمراسلة iMessage وRCS وSMS عبر Linq Partner V3 API لدعم المراسلة متعددة البروتوكولات على الهواتف.

### المتطلبات المسبقة

- حساب شراكة [Linq](https://linqapp.com) مع وصول API
- Linq API token
- رقم هاتف مُجهّز عبر Linq لإرسال الرسائل

### الإعداد السريع

#### 1. الحصول على بيانات اعتماد API

1. سجّل في حساب Linq Partner عبر [linqapp.com](https://linqapp.com)
2. احصل على **API Token** من لوحة الشركاء
3. دوّن **رقم الهاتف** المخصص لحسابك للإرسال

#### 2. التهيئة

```toml
[channels_config.linq]
api_token = "your-linq-api-token"
from_phone = "+15551234567"
allowed_senders = ["+1987654321"]
```

#### 3. إعداد Webhooks

هيّئ Linq لإرسال أحداث webhook إلى نقطة بوابة PRX:

```
POST https://your-prx-domain.com/linq
```

#### 4. التحقق

```bash
prx channel doctor linq
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `api_token` | `String` | *required* | Linq Partner API token (يُستخدم كمصادقة Bearer) |
| `from_phone` | `String` | *required* | رقم الهاتف المستخدم للإرسال (صيغة E.164، مثل `"+15551234567"`) |
| `signing_secret` | `String` | `null` | سر توقيع webhook للتحقق من توقيع HMAC |
| `allowed_senders` | `[String]` | `[]` | أرقام المرسلين المسموح بها بصيغة E.164. `"*"` = السماح للجميع |

### الميزات

- **مراسلة متعددة البروتوكولات** -- إرسال واستقبال عبر iMessage وRCS وSMS من تكامل واحد
- **تسليم عبر Webhook** -- استلام الرسائل عبر HTTP webhook push من Linq
- **دعم الصور** -- معالجة مرفقات الصور الواردة وتمثيلها كعلامات صور
- **تمييز الوارد/الصادر** -- تصفية تلقائية للرسائل الصادرة من حسابك نفسه
- **التحقق من التوقيع** -- تحقق اختياري من توقيع HMAC للويبهوك عبر `signing_secret`
- **تصفية أرقام E.164** -- تقييد الوصول على أرقام مرسلين محددة

### القيود

- يتطلب نقطة نهاية HTTPS عامة لتسليم webhook
- وصول Linq Partner API يتطلب حساب شريك (وليس حسابًا استهلاكيًا)
- تسليم الرسائل يعتمد على بروتوكول المستلم (iMessage أو RCS أو SMS كخيار بديل)
- تُعالج أنواع MIME الخاصة بالصور فقط للمرفقات المضمنة؛ أنواع الوسائط الأخرى تُتخطى
- حدود معدل API تعتمد على فئة Linq Partner الخاصة بك

### استكشاف الأخطاء وإصلاحها

#### لا يتم استلام أحداث webhook
- تأكد أن رابط webhook متاح للعامة ويشير إلى `https://your-domain/linq`
- تحقق من سجلات تسليم webhook والأخطاء في لوحة Linq Partner
- تأكد أن بوابة PRX تعمل وتستمع على المنفذ الصحيح

#### الرسائل تُرسل لكن الردود تفشل
- تحقق من أن `api_token` صالح ولم تنتهِ صلاحيته
- تأكد أن `from_phone` رقم صحيح ومجهّز ضمن حساب Linq
- راجع استجابة Linq API لتفاصيل الخطأ

#### البوت يرد على رسائله الخاصة
- هذا لا ينبغي أن يحدث؛ يقوم PRX تلقائيًا بتصفية الرسائل الصادرة باستخدام الحقول `is_from_me` و`direction`
- إذا حدث ذلك، تحقق أن تنسيق payload في webhook يطابق بنية Linq V3 المتوقعة

---

## ماتريكس {#matrix}

> اربط PRX بشبكة Matrix باستخدام Client-Server API مع دعم اختياري للتشفير الطرفي (E2EE) ومراسلة تعتمد على الغرف.

### المتطلبات المسبقة

- خادم Matrix منزلي (مثل [matrix.org](https://matrix.org) أو Synapse/Dendrite مستضاف ذاتيًا)
- حساب bot على الخادم مع access token
- Room ID التي يجب أن يستمع فيها البوت
- بناء PRX مع علم الميزة `[channels_config]`

### الإعداد السريع

#### 1. إنشاء حساب Bot

أنشئ حسابًا للبوت على خادم Matrix الخاص بك. يمكنك استخدام Element أو سطر الأوامر:

```bash
# Using curl against the homeserver API
curl -X POST "https://matrix.org/_matrix/client/v3/register" \
  -H "Content-Type: application/json" \
  -d '{"username": "prx-bot", "password": "secure-password", "auth": {"type": "m.login.dummy"}}'
```

#### 2. الحصول على Access Token

```bash
curl -X POST "https://matrix.org/_matrix/client/v3/login" \
  -H "Content-Type: application/json" \
  -d '{"type": "m.login.password", "user": "prx-bot", "password": "secure-password"}'
```

#### 3. دعوة البوت إلى غرفة

من عميل Matrix لديك، ادعُ حساب البوت إلى الغرفة المطلوبة. دوّن Room ID (الصيغة: `!abc123:matrix.org`).

#### 4. التهيئة

```toml
[channels_config.matrix]
homeserver = "https://matrix.org"
access_token = "syt_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
room_id = "!abc123def456:matrix.org"
allowed_users = ["@alice:matrix.org", "@bob:matrix.org"]
```

#### 5. التحقق

```bash
prx channel doctor matrix
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `homeserver` | `String` | *required* | رابط Matrix homeserver (مثل `"https://matrix.org"`) |
| `access_token` | `String` | *required* | Matrix access token لحساب البوت |
| `user_id` | `String` | `null` | Matrix user ID (مثل `"@bot:matrix.org"`). يُستخدم لاستعادة الجلسة |
| `device_id` | `String` | `null` | Matrix device ID. يُستخدم لاستمرارية جلسة E2EE |
| `room_id` | `String` | *required* | Room ID التي يتم الاستماع فيها (مثل `"!abc123:matrix.org"`) |
| `allowed_users` | `[String]` | `[]` | Matrix user IDs المسموح بها. فارغة = رفض الجميع. `"*"` = السماح للجميع |

### الميزات

- **تشفير طرفي** -- دعم الغرف المشفرة باستخدام matrix-sdk مع Vodozemac
- **مراسلة مبنية على الغرف** -- الاستماع والرد داخل غرفة Matrix محددة
- **تفاعلات الرسائل** -- إضافة تفاعلات لتأكيد الاستلام والإكمال
- **إيصالات قراءة** -- إرسال read receipts للرسائل المعالجة
- **استمرارية الجلسة** -- تخزين جلسات التشفير محليًا لاستمرارية E2EE بعد إعادة التشغيل
- **غير مرتبط بمزود محدد** -- يعمل مع أي Matrix homeserver (Synapse وDendrite وConduit وغيرها)

### القيود

- يستمع حاليًا في غرفة واحدة فقط (محددة عبر `room_id`)
- يتطلب علم الميزة `[channels_config]` وقت البناء
- لا يدعم بعد نسخ مفاتيح E2EE الاحتياطي والتحقق المتبادل عبر cross-signing
- الغرف الكبيرة ذات معدل الرسائل المرتفع قد تزيد استهلاك الموارد
- يجب دعوة البوت إلى الغرفة قبل أن يتمكن من الاستماع

### استكشاف الأخطاء وإصلاحها

#### البوت لا يرد في الغرف المشفرة
- تأكد من ضبط `user_id` و`device_id` لإدارة صحيحة لجلسات E2EE
- احذف مخزن التشفير المحلي وأعد التشغيل لإعادة إنشاء جلسات التشفير
- تحقق من أن حساب البوت موثّق/موثوق لدى أعضاء الغرفة

#### خطأ "Room not found"
- تأكد من صحة صيغة Room ID (`!` في البداية و`:homeserver` في النهاية)
- تأكد أن البوت تمت دعوته وانضم إلى الغرفة
- Room aliases (مثل `#room:matrix.org`) غير مدعومة؛ استخدم Room ID

#### رفض Access token
- قد تنتهي صلاحية Access tokens؛ أنشئ واحدًا جديدًا عبر Login API
- تأكد أن الرمز يتبع الـ homeserver الصحيح

---

## البريد الإلكتروني {#email}

> اربط PRX بأي مزود بريد إلكتروني باستخدام IMAP للاستقبال وSMTP للإرسال، مع دعم IDLE push للتسليم اللحظي.

### المتطلبات المسبقة

- حساب بريد إلكتروني مع تفعيل IMAP وSMTP
- أسماء مضيفي IMAP/SMTP والمنافذ
- بيانات اعتماد البريد الإلكتروني (اسم مستخدم وكلمة مرور أو كلمة مرور خاصة بالتطبيق)

### الإعداد السريع

#### 1. تفعيل وصول IMAP

لمعظم مزودي البريد:
- **Gmail**: فعّل IMAP من Gmail Settings > Forwarding and POP/IMAP، ثم أنشئ [App Password](https://myaccount.google.com/apppasswords)
- **Outlook**: IMAP مفعّل افتراضيًا؛ استخدم app password إذا كان 2FA مفعّلًا
- **Self-hosted**: تأكد أن خادم البريد لديك يدعم IMAP

#### 2. التهيئة

```toml
[channels_config.email]
imap_host = "imap.gmail.com"
imap_port = 993
smtp_host = "smtp.gmail.com"
smtp_port = 465
username = "your-bot@gmail.com"
password = "your-app-password"
from_address = "your-bot@gmail.com"
allowed_senders = ["trusted-user@example.com"]
```

#### 3. التحقق

```bash
prx channel doctor email
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `imap_host` | `String` | *required* | اسم مضيف خادم IMAP (مثل `"imap.gmail.com"`) |
| `imap_port` | `u16` | `993` | منفذ خادم IMAP (`993` لـ TLS) |
| `imap_folder` | `String` | `"INBOX"` | مجلد IMAP الذي تتم مراقبته للرسائل الجديدة |
| `smtp_host` | `String` | *required* | اسم مضيف خادم SMTP (مثل `"smtp.gmail.com"`) |
| `smtp_port` | `u16` | `465` | منفذ SMTP (`465` لـ implicit TLS، و`587` لـ STARTTLS) |
| `smtp_tls` | `bool` | `true` | استخدام TLS لاتصالات SMTP |
| `username` | `String` | *required* | اسم مستخدم البريد للمصادقة على IMAP/SMTP |
| `password` | `String` | *required* | كلمة مرور البريد أو كلمة مرور خاصة بالتطبيق |
| `from_address` | `String` | *required* | عنوان المرسل للرسائل الصادرة |
| `idle_timeout_secs` | `u64` | `1740` | مهلة IDLE بالثواني قبل إعادة الاتصال (الافتراضي: 29 دقيقة حسب RFC 2177) |
| `allowed_senders` | `[String]` | `[]` | عناوين أو نطاقات المرسلين المسموح بها. فارغة = رفض الجميع. `"*"` = السماح للجميع |
| `default_subject` | `String` | `"PRX Message"` | عنوان الموضوع الافتراضي للرسائل الصادرة |

### الميزات

- **IMAP IDLE** -- إشعارات push فورية للرسائل الجديدة (RFC 2177) بدون تأخير polling
- **تشفير TLS** -- الاتصالات إلى خوادم IMAP وSMTP مشفرة عبر TLS
- **تحليل MIME** -- التعامل مع رسائل multipart واستخراج النص والمرفقات
- **تصفية على مستوى النطاق** -- السماح بنطاقات كاملة (مثل `"@company.com"`) في allowlist للمرسلين
- **إعادة اتصال تلقائية** -- إعادة إنشاء اتصال IDLE بعد انتهاء مهلة 29 دقيقة
- **ترابط الردود** -- الرد في نفس سلسلة البريد الأصلية مع ترويسات `In-Reply-To` الصحيحة

### القيود

- يعالج فقط الرسائل ضمن مجلد IMAP المحدد (الافتراضي: INBOX)
- رسائل HTML تُعالج كنص عادي (تتم إزالة وسوم HTML)
- قد لا تُعالج المرفقات الكبيرة بالكامل بحسب قيود الذاكرة
- بعض مزودي البريد يتطلبون app-specific passwords عند تفعيل 2FA
- دعم IDLE يعتمد على خادم IMAP؛ معظم الخوادم الحديثة تدعمه

### استكشاف الأخطاء وإصلاحها

#### تعذر الاتصال بخادم IMAP
- تأكد أن `imap_host` و`imap_port` صحيحان لمزودك
- تأكد من تفعيل IMAP في إعدادات حساب البريد
- عند استخدام Gmail، أنشئ App Password (كلمات المرور العادية تُحجب مع 2FA)
- تحقق أن TLS غير محجوب بجدار ناري

#### لا يتم اكتشاف الرسائل
- تأكد من صحة `imap_folder` (الافتراضي: `"INBOX"`)
- تحقق أن عنوان المرسل أو نطاقه موجود في `allowed_senders`
- بعض المزودين قد يظهرون تأخيرًا قبل ظهور الرسائل عبر IMAP

#### لا يتم إرسال الردود
- تحقق أن إعدادات `smtp_host` و`smtp_port` و`smtp_tls` تطابق مزودك
- افحص بيانات مصادقة SMTP (نفس `username`/`password` الخاصة بـ IMAP أو بيانات SMTP منفصلة)
- راجع سجلات الخادم لأسباب رفض SMTP (مثل إخفاقات SPF/DKIM)

---

## IRC (آي آر سي) {#irc}

> اربط PRX بخوادم Internet Relay Chat (IRC) عبر TLS مع دعم القنوات والرسائل الخاصة وطرق مصادقة متعددة.

### المتطلبات المسبقة

- خادم IRC للاتصال (مثل Libera.Chat أو OFTC أو خادم خاص)
- اسم مستعار (nickname) للبوت
- خادم IRC يدعم TLS (المنفذ 6697 هو القياسي)

### الإعداد السريع

#### 1. اختيار الخادم وتسجيل اسم مستعار (اختياري)

في الشبكات العامة مثل Libera.Chat، قد ترغب في تسجيل nickname للبوت لدى NickServ:

```
/msg NickServ REGISTER <password> <email>
```

#### 2. التهيئة

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
channels = ["#my-channel"]
allowed_users = ["mynick", "*"]
```

مع مصادقة NickServ:

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
channels = ["#my-channel", "#another-channel"]
allowed_users = ["*"]
nickserv_password = "your-nickserv-password"
```

#### 3. التحقق

```bash
prx channel doctor irc
```

### مرجع الإعدادات

| الحقل | النوع | الافتراضي | الوصف |
|-------|------|---------|-------------|
| `server` | `String` | *required* | اسم مضيف خادم IRC (مثل `"irc.libera.chat"`) |
| `port` | `u16` | `6697` | منفذ خادم IRC (`6697` لـ TLS) |
| `nickname` | `String` | *required* | اسم البوت المستعار على شبكة IRC |
| `username` | `String` | *nickname* | اسم مستخدم IRC (يأخذ قيمة nickname افتراضيًا إذا لم يُضبط) |
| `channels` | `[String]` | `[]` | قنوات IRC التي ينضم إليها عند الاتصال (مثل `["#channel1", "#channel2"]`) |
| `allowed_users` | `[String]` | `[]` | الأسماء المستعارة المسموح بها (غير حساسة لحالة الأحرف). فارغة = رفض الجميع. `"*"` = السماح للجميع |
| `server_password` | `String` | `null` | كلمة مرور الخادم (لـ bouncers مثل ZNC) |
| `nickserv_password` | `String` | `null` | كلمة مرور NickServ IDENTIFY لمصادقة nickname |
| `sasl_password` | `String` | `null` | كلمة مرور SASL PLAIN لمصادقة IRCv3 |
| `verify_tls` | `bool` | `true` | التحقق من شهادة TLS الخاصة بالخادم |

### الميزات

- **تشفير TLS** -- جميع الاتصالات تستخدم TLS للأمان
- **طرق مصادقة متعددة** -- دعم server password وNickServ IDENTIFY وSASL PLAIN (IRCv3)
- **دعم متعدد القنوات** -- الانضمام والرد في عدة قنوات بالتزامن
- **دعم القنوات والرسائل الخاصة** -- التعامل مع channel PRIVMSG والرسائل المباشرة
- **خرج نصّي عادي** -- يتم تكييف الردود تلقائيًا لبيئة IRC (بدون markdown وبدون code fences)
- **تقسيم ذكي للرسائل** -- تقسيم الرسائل الطويلة مع مراعاة حدود طول أسطر IRC
- **إبقاء الاتصال حيًا** -- الرد على PING واكتشاف الاتصالات الميتة (مهلة قراءة 5 دقائق)
- **معرّفات رسائل أحادية الاتجاه** -- ضمان ترتيب فريد للرسائل تحت الضغط العالي

### القيود

- IRC يدعم النص العادي فقط؛ markdown وHTML والتنسيقات الغنية غير مدعومة
- الرسائل مقيّدة بحدود طول أسطر IRC (عادة 512 بايت مع حمل البروتوكول)
- لا يوجد دعم مدمج لمشاركة الوسائط أو الملفات
- قد ينقطع الاتصال إذا لم يستلم الخادم ردًا على PING ضمن المهلة
- بعض شبكات IRC تطبق إجراءات anti-flood قد تحدّ من معدل البوت
- تغييرات الاسم وإعادة الاتصال بعد انقسامات الشبكة مدعومة لكن قد تسبب انقطاعات قصيرة

### استكشاف الأخطاء وإصلاحها

#### تعذر الاتصال بخادم IRC
- تأكد من صحة `server` و`port`
- تأكد أن المنفذ 6697 (TLS) غير محجوب بجدار ناري
- عند استخدام شهادة self-signed، اضبط `verify_tls = false`

#### البوت ينضم للقنوات لكنه لا يرد
- تحقق أن nickname المرسل موجود في `allowed_users` (مطابقة غير حساسة لحالة الأحرف)
- اضبط `allowed_users = ["*"]` للسماح للجميع أثناء الاختبار
- تأكد أن البوت لديه صلاحية التحدث في القناة (غير مكتوم أو محظور)

#### فشل مصادقة NickServ
- تأكد أن `nickserv_password` صحيحة
- يجب أن يكون nickname للبوت مسجّلًا لدى NickServ قبل التعريف
- بعض الشبكات تتطلب مصادقة SASL بدل NickServ؛ استخدم `sasl_password` في هذه الحالة
