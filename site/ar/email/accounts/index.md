---
title: إدارة الحسابات
description: "إنشاء وإعداد وإدارة حسابات البريد الإلكتروني في Email. يدعم الإعدادات متعددة الحسابات مع إعدادات IMAP/SMTP مستقلة."
---
# إدارة الحسابات

يدعم Email حسابات بريد إلكتروني متعددة، كل منها بإعداد IMAP وSMTP الخاص به وبيانات اعتماد المصادقة وعلامات الميزات. تُخزَّن الحسابات في قاعدة بيانات SQLite وتُعرَّف بـ `account_id` فريد.

## إنشاء حساب

استخدم `EmailRepository` لإنشاء حساب جديد:

```rust
use prx_email::db::{EmailRepository, NewAccount};

let account_id = repo.create_account(&NewAccount {
    email: "alice@example.com".to_string(),
    display_name: Some("Alice".to_string()),
    now_ts: current_timestamp(),
})?;
```

### حقول الحساب

| الحقل | النوع | الوصف |
|-------|------|-------|
| `id` | `i64` | مفتاح أساسي مولَّد تلقائياً |
| `email` | `String` | عنوان البريد الإلكتروني (يُستخدم كمستخدم IMAP/SMTP) |
| `display_name` | `Option<String>` | اسم قابل للقراءة البشرية للحساب |
| `created_at` | `i64` | طابع زمني Unix للإنشاء |
| `updated_at` | `i64` | طابع زمني Unix لآخر تحديث |

## استرجاع حساب

```rust
let account = repo.get_account(account_id)?;
if let Some(acct) = account {
    println!("Email: {}", acct.email);
    println!("Name: {}", acct.display_name.unwrap_or_default());
}
```

## الإعداد متعدد الحسابات

كل حساب يعمل بشكل مستقل مع:

- **اتصال IMAP** -- خادم ومنفذ وبيانات اعتماد منفصلة
- **اتصال SMTP** -- خادم ومنفذ وبيانات اعتماد منفصلة
- **المجلدات** -- قائمة مجلدات متزامنة لكل حساب
- **حالة المزامنة** -- تتبع المؤشر لكل زوج حساب/مجلد
- **علامات الميزات** -- تفعيل ميزات مستقل
- **صندوق الصادر** -- قائمة إرسال منفصلة مع تتبع لكل رسالة

```rust
// Account 1: Gmail with OAuth
let gmail_id = repo.create_account(&NewAccount {
    email: "alice@gmail.com".to_string(),
    display_name: Some("Alice (Gmail)".to_string()),
    now_ts: now,
})?;

// Account 2: Work email with password
let work_id = repo.create_account(&NewAccount {
    email: "alice@company.com".to_string(),
    display_name: Some("Alice (Work)".to_string()),
    now_ts: now,
})?;
```

## علامات الميزات

يستخدم Email علامات الميزات للتحكم في القدرات المفعّلة لكل حساب. هذا يدعم النشر التدريجي للميزات الجديدة.

### علامات الميزات المتاحة

| العلامة | الوصف |
|--------|-------|
| `inbox_read` | السماح بعرض الرسائل وقراءتها |
| `inbox_search` | السماح بالبحث في الرسائل |
| `email_send` | السماح بإرسال رسائل بريد إلكتروني جديدة |
| `email_reply` | السماح بالرد على رسائل البريد الإلكتروني |
| `outbox_retry` | السماح بإعادة محاولة رسائل صندوق الصادر الفاشلة |

### إدارة علامات الميزات

```rust
// Enable a feature for a specific account
plugin.set_account_feature(account_id, "email_send", true, now)?;

// Disable a feature
plugin.set_account_feature(account_id, "email_send", false, now)?;

// Set the global default for all accounts
plugin.set_feature_default("inbox_read", true, now)?;

// Check if a feature is enabled
let enabled = plugin.is_feature_enabled(account_id, "email_send")?;
```

### النشر القائم على النسبة المئوية

نشر الميزات لنسبة مئوية من الحسابات:

```rust
// Enable email_send for 50% of accounts
let enabled = plugin.apply_percentage_rollout(
    account_id,
    "email_send",
    50,  // percentage
    now,
)?;
println!("Feature enabled for this account: {}", enabled);
```

يستخدم النشر `account_id % 100` لتعيين الحسابات للحاويات بشكل حتمي، مما يضمن سلوكاً متسقاً عبر إعادة التشغيل.

## إدارة المجلدات

تُنشأ المجلدات تلقائياً أثناء مزامنة IMAP، أو يمكنك إنشاؤها يدوياً:

```rust
use prx_email::db::NewFolder;

let folder_id = repo.create_folder(&NewFolder {
    account_id,
    name: "INBOX".to_string(),
    path: "INBOX".to_string(),
    now_ts: now,
})?;
```

### قائمة المجلدات

```rust
let folders = repo.list_folders(account_id)?;
for folder in &folders {
    println!("{}: {} ({})", folder.id, folder.name, folder.path);
}
```

## الخطوات التالية

- [إعداد IMAP](#imap) -- إعداد اتصالات خادم IMAP
- [إعداد SMTP](#smtp) -- إعداد خط أنابيب إرسال SMTP
- [مصادقة OAuth](#oauth) -- إعداد OAuth لـ Gmail وOutlook

---

## إعداد IMAP {#imap}

يتصل Email بخوادم IMAP عبر TLS باستخدام مكتبة `rustls`. يدعم مصادقة كلمة المرور وXOAUTH2 لـ Gmail وOutlook. مزامنة صندوق الوارد قائمة على UID وتدريجية، مع استمرارية المؤشر في قاعدة بيانات SQLite.

### الإعداد الأساسي لـ IMAP

```rust
use prx_email::plugin::{ImapConfig, AuthConfig};

let imap = ImapConfig {
    host: "imap.example.com".to_string(),
    port: 993,
    user: "you@example.com".to_string(),
    auth: AuthConfig {
        password: Some("your-app-password".to_string()),
        oauth_token: None,
    },
};
```

#### حقول الإعداد

| الحقل | النوع | مطلوب | الوصف |
|-------|------|-------|-------|
| `host` | `String` | نعم | اسم مضيف خادم IMAP (يجب ألا يكون فارغاً) |
| `port` | `u16` | نعم | منفذ خادم IMAP (عادةً 993 لـ TLS) |
| `user` | `String` | نعم | اسم مستخدم IMAP (عادةً عنوان البريد الإلكتروني) |
| `auth.password` | `Option<String>` | أحدهما | كلمة مرور التطبيق لتسجيل دخول IMAP |
| `auth.oauth_token` | `Option<String>` | أحدهما | رمز وصول OAuth لـ XOAUTH2 |

::: warning المصادقة
يجب ضبط واحد بالضبط من `password` أو `oauth_token`. ضبط كليهما أو عدم ضبط أي منهما سيؤدي إلى خطأ تحقق.
:::

### إعدادات المزودين الشائعة

| المزوّد | المضيف | المنفذ | طريقة المصادقة |
|---------|------|------|--------------|
| Gmail | `imap.gmail.com` | 993 | كلمة مرور التطبيق أو XOAUTH2 |
| Outlook / Office 365 | `outlook.office365.com` | 993 | XOAUTH2 (موصى به) |
| Yahoo | `imap.mail.yahoo.com` | 993 | كلمة مرور التطبيق |
| Fastmail | `imap.fastmail.com` | 993 | كلمة مرور التطبيق |
| ProtonMail Bridge | `127.0.0.1` | 1143 | كلمة مرور الجسر |

### مزامنة صندوق الوارد

تتصل طريقة `sync` بخادم IMAP وتختار مجلداً وتجلب الرسائل الجديدة بـ UID وتخزّنها في SQLite:

```rust
use prx_email::plugin::SyncRequest;

plugin.sync(SyncRequest {
    account_id: 1,
    folder: Some("INBOX".to_string()),
    cursor: None,        // Resume from last saved cursor
    now_ts: now,
    max_messages: 100,   // Fetch at most 100 messages per sync
})?;
```

#### تدفق المزامنة

```mermaid
sequenceDiagram
    participant Plugin as EmailPlugin
    participant DB as SQLite
    participant IMAP as IMAP Server

    Plugin->>DB: Load sync cursor for account/folder
    Plugin->>IMAP: TLS Connect + Login/XOAUTH2
    Plugin->>IMAP: SELECT folder
    Plugin->>IMAP: UID SEARCH (from cursor+1)
    IMAP-->>Plugin: UID list
    loop Each UID
        Plugin->>IMAP: UID FETCH (RFC822)
        IMAP-->>Plugin: Raw message
        Plugin->>Plugin: Parse MIME (headers, body, attachments)
        Plugin->>DB: UPSERT message
    end
    Plugin->>DB: Update sync cursor
    Plugin->>IMAP: LOGOUT
```

#### المزامنة التدريجية

يستخدم Email مؤشرات قائمة على UID لتجنب إعادة جلب الرسائل. بعد كل مزامنة:

1. يُحفظ أعلى UID تم رؤيته كمؤشر
2. تبدأ المزامنة التالية من `cursor + 1`
3. تُحدَّث الرسائل ذات أزواج `(account_id, message_id)` الموجودة (UPSERT)

يُخزَّن المؤشر في جدول `sync_state` بالمفتاح المركب `(account_id, folder_id)`.

### مزامنة متعددة المجلدات

مزامنة مجلدات متعددة لنفس الحساب:

```rust
for folder in &["INBOX", "Sent", "Drafts", "Archive"] {
    plugin.sync(SyncRequest {
        account_id,
        folder: Some(folder.to_string()),
        cursor: None,
        now_ts: now,
        max_messages: 100,
    })?;
}
```

### جدولة المزامنة

للمزامنة الدورية، استخدم منشئ المزامنة المدمج:

```rust
use prx_email::plugin::{SyncJob, SyncRunnerConfig};

let jobs = vec![
    SyncJob { account_id: 1, folder: "INBOX".into(), max_messages: 100 },
    SyncJob { account_id: 1, folder: "Sent".into(), max_messages: 50 },
    SyncJob { account_id: 2, folder: "INBOX".into(), max_messages: 100 },
];

let config = SyncRunnerConfig {
    max_concurrency: 4,         // Max jobs per runner tick
    base_backoff_seconds: 10,   // Initial backoff on failure
    max_backoff_seconds: 300,   // Maximum backoff (5 minutes)
};

let report = plugin.run_sync_runner(&jobs, now, &config);
println!(
    "Run {}: attempted={}, succeeded={}, failed={}",
    report.run_id, report.attempted, report.succeeded, report.failed
);
```

#### سلوك الجدول الزمني

- **حد التزامن**: يعمل ما يصل إلى `max_concurrency` مهمة لكل دورة
- **تراجع الفشل**: تراجع أسي بصيغة `base * 2^failures`، محدود بـ `max_backoff_seconds`
- **فحص الاستحقاق**: تُتخطى المهام إذا لم تنقضِ نافذة التراجع الخاصة بها
- **تتبع الحالة**: لكل مفتاح `account::folder`، يتبع `(next_allowed_at, failure_count)`

### تحليل الرسائل

تُحلَّل الرسائل الواردة باستخدام حزمة `mail-parser` مع الاستخراج التالي:

| الحقل | المصدر | ملاحظات |
|-------|--------|---------|
| `message_id` | رأس `Message-ID` | يعود إلى SHA-256 للبايتات الخام |
| `subject` | رأس `Subject` | |
| `sender` | أول عنوان من رأس `From` | |
| `recipients` | جميع العناوين من رأس `To` | مفصولة بفاصلة |
| `body_text` | أول جزء `text/plain` | |
| `body_html` | أول جزء `text/html` | احتياطي: استخراج القسم الخام |
| `snippet` | أول 120 حرف من body_text أو body_html | |
| `references_header` | رأس `References` | للتخيط |
| `attachments` | أجزاء مرفقات MIME | بيانات وصفية متسلسلة بـ JSON |

### TLS

جميع اتصالات IMAP تستخدم TLS عبر `rustls` مع حزمة شهادات `webpki-roots`. لا يوجد خيار لتعطيل TLS أو استخدام STARTTLS -- الاتصالات مشفرة دائماً من البداية.

### الخطوات التالية

- [إعداد SMTP](#smtp) -- إعداد إرسال البريد الإلكتروني
- [مصادقة OAuth](#oauth) -- إعداد XOAUTH2 لـ Gmail وOutlook
- [تخزين SQLite](/ar/email/storage/) -- فهم مخطط قاعدة البيانات

---

## إعداد SMTP {#smtp}

يرسل Email البريد الإلكتروني عبر SMTP باستخدام حزمة `lettre` مع TLS `rustls`. يستخدم خط أنابيب صندوق الصادر سير عمل المطالبة-الإرسال-الإنهاء الذري لمنع الإرسال المكرر، مع إعادة محاولة بتراجع أسي ومفاتيح أدوات Message-ID حتمية.

### الإعداد الأساسي لـ SMTP

```rust
use prx_email::plugin::{SmtpConfig, AuthConfig};

let smtp = SmtpConfig {
    host: "smtp.example.com".to_string(),
    port: 465,
    user: "you@example.com".to_string(),
    auth: AuthConfig {
        password: Some("your-app-password".to_string()),
        oauth_token: None,
    },
};
```

#### حقول الإعداد

| الحقل | النوع | مطلوب | الوصف |
|-------|------|-------|-------|
| `host` | `String` | نعم | اسم مضيف خادم SMTP (يجب ألا يكون فارغاً) |
| `port` | `u16` | نعم | منفذ خادم SMTP (465 لـ TLS الضمني، 587 لـ STARTTLS) |
| `user` | `String` | نعم | اسم مستخدم SMTP (عادةً عنوان البريد الإلكتروني) |
| `auth.password` | `Option<String>` | أحدهما | كلمة المرور لـ SMTP AUTH PLAIN/LOGIN |
| `auth.oauth_token` | `Option<String>` | أحدهما | رمز وصول OAuth لـ XOAUTH2 |

### إعدادات المزودين الشائعة

| المزوّد | المضيف | المنفذ | طريقة المصادقة |
|---------|------|------|--------------|
| Gmail | `smtp.gmail.com` | 465 | كلمة مرور التطبيق أو XOAUTH2 |
| Outlook / Office 365 | `smtp.office365.com` | 587 | XOAUTH2 |
| Yahoo | `smtp.mail.yahoo.com` | 465 | كلمة مرور التطبيق |
| Fastmail | `smtp.fastmail.com` | 465 | كلمة مرور التطبيق |

### إرسال البريد الإلكتروني

#### الإرسال الأساسي

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Hello".to_string(),
    body_text: "Message body here.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

#### الرد على رسالة

```rust
use prx_email::plugin::ReplyEmailRequest;

let response = plugin.reply(ReplyEmailRequest {
    account_id: 1,
    in_reply_to_message_id: "<original-msg-id@example.com>".to_string(),
    body_text: "Thanks for your message!".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

تضبط الردود تلقائياً:
- رأس `In-Reply-To`
- بناء سلسلة `References` من الرسالة الأصل
- اشتقاق المستلم من مرسل الرسالة الأصل
- إضافة بادئة `Re:` للموضوع

### خط أنابيب صندوق الصادر

يضمن خط أنابيب صندوق الصادر تسليماً موثوقاً للبريد الإلكتروني من خلال آلة حالة ذرية:

```mermaid
stateDiagram-v2
    [*] --> pending: send() / reply()
    pending --> sending: claim (atomic)
    sending --> sent: finalize (success)
    sending --> failed: finalize (error)
    failed --> sending: retry (claim)
    failed --> sending: retry_outbox()
    pending --> sending: retry_outbox()
```

#### قواعد آلة الحالة

| الانتقال | الشرط | الحارس |
|---------|-------|--------|
| `pending` -> `sending` | `claim_outbox_for_send()` | `status IN ('pending','failed') AND next_attempt_at <= now` |
| `sending` -> `sent` | قبل المزوّد | `update_outbox_status_if_current(status='sending')` |
| `sending` -> `failed` | رفض المزوّد أو خطأ الشبكة | `update_outbox_status_if_current(status='sending')` |
| `failed` -> `sending` | `retry_outbox()` | `status IN ('pending','failed') AND next_attempt_at <= now` |

#### الأدوات

كل رسالة صندوق صادر تحصل على Message-ID حتمي:

```
<outbox-{id}-{retries}@email.local>
```

هذا يضمن أن إعادة المحاولات قابلة للتمييز عن الإرسال الأصلي، والمزودون الذين يزيلون التكرار بـ Message-ID سيقبلون كل إعادة محاولة.

#### تراجع إعادة المحاولة

تستخدم الإرسالات الفاشلة تراجعاً أسياً:

```
next_attempt_at = now + base_backoff * 2^retries
```

مع تراجع أساسي مقداره 5 ثوانٍ:

| إعادة المحاولة | التراجع |
|------------|--------|
| 1 | 10 ث |
| 2 | 20 ث |
| 3 | 40 ث |
| 4 | 80 ث |
| 5 | 160 ث |
| 6 | 320 ث |
| 7 | 640 ث |
| 10 | 5,120 ث (~85 دقيقة) |

#### إعادة المحاولة اليدوية

```rust
use prx_email::plugin::RetryOutboxRequest;

let response = plugin.retry_outbox(RetryOutboxRequest {
    outbox_id: 42,
    now_ts: now,
    failure_mode: None,
});
```

تُرفض إعادة المحاولة إذا:
- كانت حالة صندوق الصادر `sent` أو `sending` (غير قابلة لإعادة المحاولة)
- لم يصل `next_attempt_at` بعد (`retry_not_due`)

### المرفقات

#### الإرسال مع مرفق

```rust
use prx_email::plugin::{SendEmailRequest, AttachmentInput};

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Report attached".to_string(),
    body_text: "Please find the report attached.".to_string(),
    now_ts: now,
    attachment: Some(AttachmentInput {
        filename: "report.pdf".to_string(),
        content_type: "application/pdf".to_string(),
        base64: Some(base64_encoded_content),
        path: None,
    }),
    failure_mode: None,
});
```

#### سياسة المرفقات

تُنفّذ `AttachmentPolicy` قيود الحجم ونوع MIME:

```rust
use prx_email::plugin::AttachmentPolicy;

let policy = AttachmentPolicy {
    max_size_bytes: 25 * 1024 * 1024,  // 25 MiB
    allowed_content_types: [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "text/plain",
        "application/zip",
    ].into_iter().map(String::from).collect(),
};
```

| القاعدة | السلوك |
|--------|--------|
| الحجم يتجاوز `max_size_bytes` | مرفوض بـ `attachment exceeds size limit` |
| نوع MIME غير موجود في `allowed_content_types` | مرفوض بـ `attachment content type is not allowed` |
| مرفق قائم على المسار بدون `attachment_store` | مرفوض بـ `attachment store not configured` |
| المسار يتجاوز جذر التخزين (اجتياز `../`) | مرفوض بـ `attachment path escapes storage root` |

#### المرفقات القائمة على المسار

للمرفقات المخزّنة على القرص، اضبط مخزن المرفقات:

```rust
use prx_email::plugin::AttachmentStoreConfig;

let store = AttachmentStoreConfig {
    enabled: true,
    dir: "/var/lib/email/attachments".to_string(),
};
```

يتضمن تحليل المسار حراسات اجتياز الدليل -- أي مسار يُحلّ خارج جذر التخزين المُعيَّن مرفوض، بما فيها الهروب القائم على الروابط الرمزية.

### تنسيق استجابة API

جميع عمليات الإرسال تعيد `ApiResponse<SendResult>`:

```rust
pub struct SendResult {
    pub outbox_id: i64,
    pub status: String,          // "sent" or "failed"
    pub retries: i64,
    pub provider_message_id: Option<String>,
    pub next_attempt_at: i64,
}
```

### الخطوات التالية

- [مصادقة OAuth](#oauth) -- إعداد XOAUTH2 للمزودين الذين يتطلبونها
- [مرجع الإعداد](/ar/email/configuration/) -- جميع الإعدادات ومتغيرات البيئة
- [استكشاف الأخطاء](/ar/email/troubleshooting/) -- مشكلات SMTP الشائعة وحلولها

---

## مصادقة OAuth {#oauth}

يدعم Email مصادقة OAuth 2.0 عبر آلية XOAUTH2 لكل من IMAP وSMTP. هذا مطلوب لـ Outlook/Office 365 وموصى به لـ Gmail. يوفر المكوّن تتبع انتهاء صلاحية الرمز ومزودو التحديث القابلون للتوصيل وإعادة التحميل القائم على البيئة.

### كيف يعمل XOAUTH2

يستبدل XOAUTH2 مصادقة كلمة المرور التقليدية برمز وصول OAuth. يرسل العميل سلسلة منسقة خصيصاً أثناء IMAP AUTHENTICATE أو SMTP AUTH:

```
user=<email>\x01auth=Bearer <access_token>\x01\x01
```

يتعامل Email مع هذا تلقائياً عند ضبط `auth.oauth_token`.

### إعداد OAuth لـ Gmail

#### 1. إنشاء بيانات اعتماد Google Cloud

1. اذهب إلى [Google Cloud Console](https://console.cloud.google.com/)
2. أنشئ مشروعاً أو اختر مشروعاً موجوداً
3. فعّل Gmail API
4. أنشئ بيانات اعتماد OAuth 2.0 (نوع تطبيق سطح المكتب)
5. دوّن **Client ID** و**Client Secret**

#### 2. الحصول على رمز وصول

استخدم ملعب OAuth الخاص بـ Google أو سير OAuth الخاص بك للحصول على رمز وصول مع النطاقات التالية:

- `https://mail.google.com/` (وصول كامل لـ IMAP/SMTP)

#### 3. إعداد Email

```rust
use prx_email::plugin::{AuthConfig, ImapConfig, SmtpConfig};

let auth = AuthConfig {
    password: None,
    oauth_token: Some("ya29.your-access-token-here".to_string()),
};

let imap = ImapConfig {
    host: "imap.gmail.com".to_string(),
    port: 993,
    user: "you@gmail.com".to_string(),
    auth: auth.clone(),
};

let smtp = SmtpConfig {
    host: "smtp.gmail.com".to_string(),
    port: 465,
    user: "you@gmail.com".to_string(),
    auth,
};
```

### إعداد OAuth لـ Outlook

يتضمن Email سكريبت بدء لـ OAuth الخاص بـ Outlook/Office 365 يتعامل مع سير رمز التفويض بالكامل.

#### 1. تسجيل تطبيق Azure

1. اذهب إلى [تسجيلات تطبيقات Azure Portal](https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)
2. سجّل تطبيقاً جديداً
3. اضبط URI إعادة التوجيه (مثلاً `http://localhost:53682/callback`)
4. دوّن **Application (client) ID** و**Directory (tenant) ID**
5. تحت أذونات API، أضف:
   - `offline_access`
   - `https://outlook.office.com/IMAP.AccessAsUser.All`
   - `https://outlook.office.com/SMTP.Send`

#### 2. تشغيل سكريبت البدء

```bash
cd /path/to/prx_email
chmod +x scripts/outlook_oauth_bootstrap.sh

CLIENT_ID='your-azure-client-id' \
TENANT='your-tenant-id-or-common' \
REDIRECT_URI='http://localhost:53682/callback' \
./scripts/outlook_oauth_bootstrap.sh
```

سيقوم السكريبت بـ:
1. طباعة URL التفويض -- افتحه في متصفحك
2. انتظار لصق URL الرد أو رمز التفويض
3. تبادل الرمز برموز الوصول والتحديث
4. حفظ الرموز في `./outlook_oauth.local.env` مع `chmod 600`

#### خيارات السكريبت

| العلامة | الوصف |
|--------|-------|
| `--output <file>` | مسار إخراج مخصص (الافتراضي: `./outlook_oauth.local.env`) |
| `--dry-run` | طباعة URL التفويض والخروج |
| `-h`، `--help` | عرض معلومات الاستخدام |

#### متغيرات البيئة

| المتغير | مطلوب | الوصف |
|---------|-------|-------|
| `CLIENT_ID` | نعم | معرف عميل تطبيق Azure |
| `TENANT` | نعم | معرف المستأجر، أو `common`/`organizations`/`consumers` |
| `REDIRECT_URI` | نعم | URI إعادة التوجيه المسجل في تطبيق Azure |
| `SCOPE` | لا | نطاقات مخصصة (الافتراضي: IMAP + SMTP + offline_access) |

::: warning الأمان
لا تودع ملف الرمز المولَّد أبداً. أضف `*.local.env` إلى `.gitignore`.
:::

#### 3. تحميل الرموز

بعد أن يولّد سكريبت البدء الرموز، اقرأ ملف env وأعد إعداد Email:

```bash
source ./outlook_oauth.local.env
```

```rust
let auth = AuthConfig {
    password: None,
    oauth_token: Some(std::env::var("OUTLOOK_ACCESS_TOKEN")?),
};
```

### إدارة دورة حياة الرمز

#### تتبع انتهاء الصلاحية

يتبع Email طوابع انتهاء صلاحية رمز OAuth لكل بروتوكول (IMAP/SMTP):

```rust
// Set expiry via environment
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800000000");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800000000");
```

قبل كل عملية، يتحقق المكوّن مما إذا كان الرمز سينتهي خلال 60 ثانية. إذا كان كذلك، تُحاول إعادة التحديث.

#### مزوّد التحديث القابل للتوصيل

نفّذ سمة `OAuthRefreshProvider` للتعامل مع تحديث الرمز التلقائي:

```rust
use prx_email::plugin::{
    OAuthRefreshProvider, RefreshedOAuthToken, ApiError, ErrorCode,
};

struct MyRefreshProvider {
    client_id: String,
    client_secret: String,
    refresh_token: String,
}

impl OAuthRefreshProvider for MyRefreshProvider {
    fn refresh_token(
        &self,
        protocol: &str,
        user: &str,
        current_token: &str,
    ) -> Result<RefreshedOAuthToken, ApiError> {
        // Call your OAuth provider's token endpoint
        // Return the new access token and optional expiry
        Ok(RefreshedOAuthToken {
            token: "new-access-token".to_string(),
            expires_at: Some(now + 3600),
        })
    }
}
```

أرفق المزوّد عند إنشاء المكوّن:

```rust
let plugin = EmailPlugin::new_with_config(repo, config)
    .with_refresh_provider(Box::new(MyRefreshProvider {
        client_id: "...".to_string(),
        client_secret: "...".to_string(),
        refresh_token: "...".to_string(),
    }));
```

#### إعادة التحميل الساخن من البيئة

إعادة تحميل رموز OAuth في وقت التشغيل دون إعادة تشغيل:

```rust
// Set new tokens in environment
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_TOKEN", "new-imap-token");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_TOKEN", "new-smtp-token");
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800003600");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800003600");

// Trigger reload
plugin.reload_auth_from_env("PRX_EMAIL");
```

تقرأ طريقة `reload_auth_from_env` متغيرات البيئة بالبادئة المعطاة وتحدّث رموز OAuth وطوابع انتهاء الصلاحية لـ IMAP/SMTP. عند تحميل رمز OAuth، تُمسح كلمة المرور المقابلة للحفاظ على متغير مصادقة-واحد-من-اثنين.

#### إعادة تحميل الإعداد الكامل

لإعادة تكوين النقل بالكامل:

```rust
plugin.reload_config(new_transport_config)?;
```

يتحقق هذا من الإعداد الجديد ويستبدل تكوين النقل بأكمله بشكل ذري.

### متغيرات البيئة لـ OAuth

| المتغير | الوصف |
|---------|-------|
| `{PREFIX}_IMAP_OAUTH_TOKEN` | رمز وصول IMAP OAuth |
| `{PREFIX}_SMTP_OAUTH_TOKEN` | رمز وصول SMTP OAuth |
| `{PREFIX}_IMAP_OAUTH_EXPIRES_AT` | انتهاء صلاحية رمز IMAP (بالثواني Unix) |
| `{PREFIX}_SMTP_OAUTH_EXPIRES_AT` | انتهاء صلاحية رمز SMTP (بالثواني Unix) |

البادئة تُمرَّر إلى `reload_auth_from_env()`. لإعداد Email الافتراضي، استخدم `PRX_EMAIL` كبادئة.

### أفضل ممارسات الأمان

1. **لا تسجّل الرموز أبداً.** يُعقّم Email رسائل التصحيح ويُخفي محتوى متعلق بالتفويض.
2. **استخدم رموز التحديث.** تنتهي صلاحية رموز الوصول؛ نفّذ دائماً مزوّد تحديث للاستخدام الإنتاجي.
3. **خزّن الرموز بأمان.** استخدم أذونات الملفات (`chmod 600`) ولا تودع ملفات الرموز في إدارة الإصدار.
4. **دوّر الرموز بانتظام.** حتى مع التحديث التلقائي، تحقق بشكل دوري من أن الرموز يتم تدويرها.

### الخطوات التالية

- [إدارة الحسابات](/ar/email/accounts/) -- إدارة الحسابات وعلامات الميزات
- [مرجع الإعداد](/ar/email/configuration/) -- جميع متغيرات البيئة والإعدادات
- [استكشاف الأخطاء](/ar/email/troubleshooting/) -- حل الأخطاء المتعلقة بـ OAuth
