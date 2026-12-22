---
title: دليل مطور الإضافات
description: دليل خطوة بخطوة لتطوير إضافات PRX باستخدام Plugin Development Kit.
---
# دليل مطور الإضافات

يرشدك هذا الدليل لإنشاء إضافة PRX من الصفر. في النهاية سيكون لديك Tool plugin عامل يمكن تحميله داخل PRX.

## المتطلبات المسبقة

- Rust toolchain مع الهدف `wasm32-wasi`
- تثبيت PRX CLI
- معرفة أساسية بمفاهيم WASM

## إعداد المشروع

```bash
# Install the WASM target
rustup target add wasm32-wasi

# Create a new plugin project
cargo new --lib my-plugin
cd my-plugin
```

أضف PRX PDK إلى ملف `Cargo.toml`:

```toml
[dependencies]
prx-pdk = "0.1"

[lib]
crate-type = ["cdylib"]
```

## كتابة Tool Plugin

أبسط Tool plugin يطبّق trait باسم `Tool`:

```rust
use prx_pdk::prelude::*;

#[prx_tool]
fn hello(name: String) -> Result<String, PluginError> {
    Ok(format!("Hello, {}!", name))
}
```

## البناء

```bash
cargo build --target wasm32-wasi --release
```

سيكون ملف الإضافة المترجم في `target/wasm32-wasi/release/my_plugin.wasm`.

## الاختبار محليًا

```bash
prx plugin install ./target/wasm32-wasi/release/my_plugin.wasm
prx plugin test my-plugin
```

## النشر

يمكن مشاركة الإضافات كملفات `.wasm` أو نشرها في plugin registry (قريبًا).

## صفحات ذات صلة

- [نظرة عامة على نظام الإضافات](/ar/prx/plugins/)
- [مرجع PDK](#pdk)
- [وظائف المضيف](#host-functions)
- [أمثلة](#examples)

---

## مجموعة تطوير الإضافات (PDK) {#pdk}

`PRX PDK` عبارة عن Rust crate يوفّر الأنواع والـ traits والـ macros اللازمة لبناء إضافات PRX. وهو يتولى التسلسل، وربط وظائف المضيف، ودورة حياة الإضافة.

### التثبيت

أضف إلى `Cargo.toml`:

```toml
[dependencies]
prx-pdk = "0.1"
```

### Traits الأساسية

#### Tool

يُستخدم `Tool` trait لتسجيل أدوات جديدة يمكن للوكيل استدعاؤها:

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "weather",
    description = "Get current weather for a location"
)]
fn weather(location: String) -> Result<String, PluginError> {
    let resp = http_get(&format!("https://api.weather.com/{}", location))?;
    Ok(resp.body)
}
```

#### Channel

يضيف `Channel` trait قنوات مراسلة جديدة:

```rust
use prx_pdk::prelude::*;

#[prx_channel(name = "my-chat")]
struct MyChatChannel;

impl Channel for MyChatChannel {
    fn send(&self, message: &str) -> Result<(), PluginError> { /* ... */ }
    fn receive(&self) -> Result<Option<String>, PluginError> { /* ... */ }
}
```

#### Filter

يعالج `Filter` trait الرسائل قبل أو بعد LLM:

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "pre")]
fn content_filter(message: &str) -> Result<FilterAction, PluginError> {
    // Return FilterAction::Pass or FilterAction::Block
}
```

### الأنواع

يُصدّر PDK الأنواع الشائعة التالية: `PluginError` و`FilterAction` و`ToolResult` و`ChannelMessage` و`PluginConfig`.

### صفحات ذات صلة

- [دليل المطور](/ar/prx/plugins/developer-guide)
- [وظائف المضيف](#host-functions)
- [أمثلة](#examples)

---

## وظائف المضيف {#host-functions}

وظائف المضيف هي سطح API الذي يقدّمه PRX لإضافات WASM. وهي توفّر وصولًا مضبوطًا إلى قدرات المضيف مثل طلبات HTTP وعمليات الملفات وحالة الوكيل.

### وظائف المضيف المتاحة

#### HTTP

| Function | Description | Permission |
|----------|-------------|-----------|
| `http_request(method, url, headers, body)` | تنفيذ طلب HTTP | `net.http` |
| `http_get(url)` | اختصار لطلب GET | `net.http` |
| `http_post(url, body)` | اختصار لطلب POST | `net.http` |

#### نظام الملفات

| Function | Description | Permission |
|----------|-------------|-----------|
| `fs_read(path)` | قراءة ملف | `fs.read` |
| `fs_write(path, data)` | كتابة ملف | `fs.write` |
| `fs_list(path)` | عرض محتويات دليل | `fs.read` |

#### حالة الوكيل

| Function | Description | Permission |
|----------|-------------|-----------|
| `memory_get(key)` | قراءة من ذاكرة الوكيل | `agent.memory.read` |
| `memory_set(key, value)` | كتابة في ذاكرة الوكيل | `agent.memory.write` |
| `config_get(key)` | قراءة إعدادات الإضافة | `agent.config` |

#### التسجيل

| Function | Description | Permission |
|----------|-------------|-----------|
| `log_info(msg)` | تسجيل بمستوى info | مسموح دائمًا |
| `log_warn(msg)` | تسجيل بمستوى warn | مسموح دائمًا |
| `log_error(msg)` | تسجيل بمستوى error | مسموح دائمًا |

### Permission Manifest

تُعرّف كل إضافة الصلاحيات المطلوبة في manifest الخاص بها:

```toml
[permissions]
net.http = ["api.example.com"]
fs.read = ["/data/*"]
agent.memory.read = true
```

### صفحات ذات صلة

- [بنية الإضافات](/ar/prx/plugins/#architecture)
- [مرجع PDK](#pdk)
- [Security Sandbox](/ar/prx/security/#sandbox)

---

## أمثلة الإضافات {#examples}

توفّر هذه الصفحة إضافات مثال لمساعدتك على البدء في تطوير إضافات PRX.

### المثال 1: Tool Plugin بسيط

إضافة أداة تحول النص إلى أحرف كبيرة:

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "uppercase",
    description = "Convert text to uppercase"
)]
fn uppercase(text: String) -> Result<String, PluginError> {
    Ok(text.to_uppercase())
}
```

### المثال 2: أداة HTTP API

Tool plugin يجلب بيانات من API خارجي:

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "github_stars",
    description = "Get star count for a GitHub repository"
)]
fn github_stars(repo: String) -> Result<String, PluginError> {
    let url = format!("https://api.github.com/repos/{}", repo);
    let resp = http_get(&url)?;
    // Parse and return star count
    Ok(resp.body)
}
```

### المثال 3: مرشح محتوى

Filter plugin يحجب المعلومات الحساسة:

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "post")]
fn redact_emails(message: &str) -> Result<FilterAction, PluginError> {
    let redacted = message.replace(
        |c: char| c == '@',
        "[REDACTED]"
    );
    Ok(FilterAction::Replace(redacted))
}
```

### المثال 4: إضافة بإعدادات

إضافة تقرأ من إعداداتها:

```rust
use prx_pdk::prelude::*;

#[prx_tool(name = "greet")]
fn greet(name: String) -> Result<String, PluginError> {
    let greeting = config_get("greeting").unwrap_or("Hello".to_string());
    Ok(format!("{}, {}!", greeting, name))
}
```

الإعداد في `config.toml`:

```toml
[[plugins.registry]]
name = "greet"
path = "greet.wasm"
enabled = true

[plugins.registry.config]
greeting = "Welcome"
```

### صفحات ذات صلة

- [دليل المطور](/ar/prx/plugins/developer-guide)
- [مرجع PDK](#pdk)
- [وظائف المضيف](#host-functions)
