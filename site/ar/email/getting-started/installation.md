---
title: التثبيت
description: "تثبيت Email من المصدر أو إضافته كاعتمادية Cargo أو بناء مكوّن WASM لتكامل وقت تشغيل PRX."
---
# التثبيت

يمكن استخدام Email كاعتمادية مكتبة Rust أو بناؤه من المصدر للاستخدام المستقل أو تترجمته كمكوّن WASM لوقت تشغيل PRX.

::: tip موصى به
لمعظم المستخدمين، إضافة Email كـ **اعتمادية Cargo** هي أسرع طريقة لتكامل قدرات البريد الإلكتروني في مشروع Rust الخاص بك.
:::

## المتطلبات الأساسية

| المتطلب | الحد الأدنى | ملاحظات |
|---------|------------|---------|
| Rust | 1.85.0 (إصدار 2024) | مطلوب لجميع طرق التثبيت |
| Git | 2.30+ | لاستنساخ المستودع |
| SQLite | مدمج | مشمول عبر ميزة `rusqlite` المدمجة؛ لا حاجة لـ SQLite على النظام |
| هدف `wasm32-wasip1` | أحدث | مطلوب فقط لتترجمة مكوّن WASM |

## الطريقة 1: اعتمادية Cargo (موصى به)

أضف Email إلى `Cargo.toml` الخاص بمشروعك:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

يسحب هذا المكتبة وجميع الاعتماديات بما فيها `rusqlite` (SQLite مدمج) و`imap` و`lettre` و`mail-parser`.

::: warning اعتماديات البناء
تُترجم ميزة `rusqlite` المدمجة SQLite من مصدر C. على Debian/Ubuntu قد تحتاج إلى:
```bash
sudo apt install -y build-essential pkg-config
```
على macOS، يلزم توفر أدوات سطر أوامر Xcode:
```bash
xcode-select --install
```
:::

## الطريقة 2: البناء من المصدر

استنسخ المستودع وابنه في وضع الإصدار:

```bash
git clone https://github.com/sylvode/email.git
cd email
cargo build --release
```

شغّل مجموعة الاختبارات للتحقق من أن كل شيء يعمل:

```bash
cargo test
```

شغّل clippy للتحقق من التنميط:

```bash
cargo clippy -- -D warnings
```

## الطريقة 3: مكوّن WASM

يتيح مكوّن WASM تشغيل Email داخل وقت تشغيل PRX كوحدة WebAssembly في بيئة آمنة. يستخدم المكوّن WIT (أنواع واجهة WebAssembly) لتعريف واجهات استدعاء المضيف.

### بناء مكوّن WASM

```bash
cd prx_email

# Add the WASM target
rustup target add wasm32-wasip1

# Build the plugin
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

يقع المكوّن المُترجم في `wasm-plugin/target/wasm32-wasip1/release/prx_email_plugin.wasm`.

بدلاً من ذلك، استخدم سكريبت البناء:

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### إعداد المكوّن

يتضمن مكوّن WASM مانيفست `plugin.toml` في دليل `wasm-plugin/` يحدد بيانات المكوّن الوصفية وقدراته.

### مفتاح أمان الشبكة

بشكل افتراضي، يعمل مكوّن WASM مع **تعطيل عمليات الشبكة الحقيقية**. لتفعيل اتصالات IMAP/SMTP الفعلية من سياق WASM:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

عند التعطيل، تعيد العمليات المعتمدة على الشبكة (`email.sync` و`email.send` و`email.reply`) خطأ محكوماً مع تلميح الحارس. هذا إجراء أمني لمنع الوصول غير المقصود للشبكة من المكوّنات في البيئة الآمنة.

## الاعتماديات

يستخدم Email الاعتماديات الرئيسية التالية:

| الحزمة | الإصدار | الغرض |
|--------|---------|-------|
| `rusqlite` | 0.31 | قاعدة بيانات SQLite مع تترجمة C مدمجة |
| `imap` | 2.4 | عميل IMAP لمزامنة صندوق الوارد |
| `lettre` | 0.11 | عميل SMTP لإرسال البريد الإلكتروني |
| `mail-parser` | 0.10 | تحليل رسائل MIME |
| `rustls` | 0.23 | TLS لاتصالات IMAP |
| `rustls-connector` | 0.20 | غلاف تيار TLS |
| `serde` / `serde_json` | 1.0 | التسلسل للنماذج واستجابات API |
| `sha2` | 0.10 | SHA-256 لمعرفات الرسائل الاحتياطية |
| `base64` | 0.22 | ترميز base64 للمرفقات |
| `thiserror` | 1.0 | اشتقاق نوع الخطأ |

جميع اتصالات TLS تستخدم `rustls` (Rust النقي) -- لا اعتمادية على OpenSSL.

## التحقق من التثبيت

بعد البناء، تحقق من أن المكتبة تُترجم وتجتاز الاختبارات:

```bash
cargo check
cargo test
```

المخرج المتوقع:

```
running 7 tests
test plugin::email_plugin::tests::parse_mime_extracts_text_html_and_attachments ... ok
test plugin::email_plugin::tests::references_chain_appends_parent_message_id ... ok
test plugin::email_plugin::tests::reply_sets_in_reply_to_header_on_outbox ... ok
test plugin::email_plugin::tests::parse_mime_fallback_message_id_is_stable_and_unique ... ok
test plugin::email_plugin::tests::list_search_reject_out_of_range_limit ... ok
test plugin::email_plugin::tests::run_sync_runner_respects_max_concurrency_cap ... ok
test plugin::email_plugin::tests::reload_auth_from_env_updates_tokens ... ok

test result: ok. 7 passed; 0 failed; 0 ignored
```

## الخطوات التالية

- [البدء السريع](#quickstart) -- إعداد أول حساب بريد إلكتروني وإرسال رسالة
- [إدارة الحسابات](/ar/email/accounts/) -- إعداد IMAP وSMTP وOAuth
- [مكوّنات WASM](/ar/email/storage/#plugins) -- تعرف على واجهة مكوّن WASM

---

## البدء السريع {#quickstart}

يأخذك هذا الدليل من الصفر إلى إعداد بريد إلكتروني عامل في أقل من 5 دقائق. بنهايته، ستكون قد أعددت Email مع حساب ومزامنة صندوق الوارد وإرسال بريد إلكتروني اختباري.

::: tip المتطلبات الأساسية
تحتاج إلى Rust 1.85+ مثبتاً. راجع [دليل التثبيت](/ar/email/getting-started/installation) لاعتماديات البناء.
:::

### الخطوة 1: إضافة Email إلى مشروعك

أنشئ مشروع Rust جديداً أو أضفه إلى مشروع موجود:

```bash
cargo new my-email-app
cd my-email-app
```

أضف الاعتمادية إلى `Cargo.toml`:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

### الخطوة 2: تهيئة قاعدة البيانات

يستخدم Email SQLite لجميع الاستمرارية. افتح مخزناً وشغّل الترحيلات:

```rust
use prx_email::db::{EmailStore, EmailRepository, NewAccount};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Open (or create) a SQLite database file
    let store = EmailStore::open("./email.db")?;

    // Run migrations to create all tables
    store.migrate()?;

    // Create a repository for database operations
    let repo = EmailRepository::new(&store);

    println!("Database initialized successfully.");
    Ok(())
}
```

تُنشأ قاعدة البيانات بوضع WAL ومفاتيح خارجية مفعّلة ومهلة انشغال 5 ثوانٍ بشكل افتراضي.

### الخطوة 3: إنشاء حساب بريد إلكتروني

```rust
let now = std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)?
    .as_secs() as i64;

let account_id = repo.create_account(&NewAccount {
    email: "you@example.com".to_string(),
    display_name: Some("Your Name".to_string()),
    now_ts: now,
})?;

println!("Created account ID: {}", account_id);
```

### الخطوة 4: إعداد النقل وإنشاء المكوّن

```rust
use prx_email::plugin::{
    EmailPlugin, EmailTransportConfig, ImapConfig, SmtpConfig,
    AuthConfig, AttachmentPolicy,
};

let config = EmailTransportConfig {
    imap: ImapConfig {
        host: "imap.example.com".to_string(),
        port: 993,
        user: "you@example.com".to_string(),
        auth: AuthConfig {
            password: Some("your-app-password".to_string()),
            oauth_token: None,
        },
    },
    smtp: SmtpConfig {
        host: "smtp.example.com".to_string(),
        port: 465,
        user: "you@example.com".to_string(),
        auth: AuthConfig {
            password: Some("your-app-password".to_string()),
            oauth_token: None,
        },
    },
    attachment_store: None,
    attachment_policy: AttachmentPolicy::default(),
};

let plugin = EmailPlugin::new_with_config(repo, config);
```

### الخطوة 5: مزامنة صندوق الوارد

```rust
use prx_email::plugin::SyncRequest;

let result = plugin.sync(SyncRequest {
    account_id,
    folder: Some("INBOX".to_string()),
    cursor: None,
    now_ts: now,
    max_messages: 50,
});

match result {
    Ok(()) => println!("Inbox synced successfully."),
    Err(e) => eprintln!("Sync failed: {:?}", e),
}
```

### الخطوة 6: قائمة الرسائل

```rust
use prx_email::plugin::ListMessagesRequest;

let messages = plugin.list(ListMessagesRequest {
    account_id,
    limit: 10,
})?;

for msg in &messages {
    println!(
        "[{}] {} - {}",
        msg.message_id,
        msg.sender.as_deref().unwrap_or("unknown"),
        msg.subject.as_deref().unwrap_or("(no subject)"),
    );
}
```

### الخطوة 7: إرسال بريد إلكتروني

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id,
    to: "recipient@example.com".to_string(),
    subject: "Hello from Email".to_string(),
    body_text: "This is a test email sent via Email.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});

if response.ok {
    let result = response.data.as_ref().unwrap();
    println!("Sent! Outbox ID: {}, Status: {}", result.outbox_id, result.status);
} else {
    let error = response.error.as_ref().unwrap();
    eprintln!("Send failed: {:?} - {}", error.code, error.message);
}
```

### الخطوة 8: فحص المقاييس

```rust
let metrics = plugin.metrics_snapshot();
println!("Sync attempts: {}", metrics.sync_attempts);
println!("Sync success:  {}", metrics.sync_success);
println!("Sync failures: {}", metrics.sync_failures);
println!("Send failures: {}", metrics.send_failures);
println!("Retry count:   {}", metrics.retry_count);
```

### ما لديك الآن

بعد إكمال هذه الخطوات، يمتلك تطبيقك:

| المكوّن | الحالة |
|---------|--------|
| قاعدة بيانات SQLite | مهيأة بمخطط كامل |
| حساب بريد إلكتروني | تم إنشاؤه وإعداده |
| مزامنة IMAP | متصلة وتجلب الرسائل |
| صندوق صادر SMTP | جاهز مع خط أنابيب الإرسال الذري |
| المقاييس | تتبع عمليات المزامنة والإرسال |

### إعدادات المزودين الشائعة

| المزوّد | مضيف IMAP | منفذ IMAP | مضيف SMTP | منفذ SMTP | المصادقة |
|---------|----------|---------|----------|---------|---------|
| Gmail | `imap.gmail.com` | 993 | `smtp.gmail.com` | 465 | كلمة مرور التطبيق أو OAuth |
| Outlook | `outlook.office365.com` | 993 | `smtp.office365.com` | 587 | OAuth (موصى به) |
| Yahoo | `imap.mail.yahoo.com` | 993 | `smtp.mail.yahoo.com` | 465 | كلمة مرور التطبيق |
| Fastmail | `imap.fastmail.com` | 993 | `smtp.fastmail.com` | 465 | كلمة مرور التطبيق |

::: warning Gmail
يتطلب Gmail إما **كلمة مرور التطبيق** (مع تفعيل التحقق الثنائي) أو **OAuth 2.0**. كلمات المرور العادية لا تعمل مع IMAP/SMTP. راجع [دليل OAuth](/ar/email/accounts/#oauth) لتعليمات الإعداد.
:::

### الخطوات التالية

- [إعداد IMAP](/ar/email/accounts/#imap) -- إعدادات IMAP المتقدمة ومزامنة متعددة المجلدات
- [إعداد SMTP](/ar/email/accounts/#smtp) -- خط أنابيب صندوق الصادر ومنطق إعادة المحاولة ومعالجة المرفقات
- [مصادقة OAuth](/ar/email/accounts/#oauth) -- إعداد OAuth لـ Gmail وOutlook
- [تخزين SQLite](/ar/email/storage/) -- ضبط قاعدة البيانات وتخطيط السعة
