---
title: 安装
description: 从源码安装 Email、添加为 Cargo 依赖或编译 WASM 插件以集成 PRX 运行时。
---
# 安装

Email 可用作 Rust 库依赖、从源码构建独立使用，或编译为 WASM 插件用于 PRX 运行时。

::: tip 推荐方式
对大多数用户来说，将 Email 添加为 **Cargo 依赖** 是将邮件功能集成到 Rust 项目中最快的方式。
:::

## 前置条件

| 需求 | 最低版本 | 备注 |
|------|---------|------|
| Rust | 1.85.0（2024 edition） | 所有安装方式都需要 |
| Git | 2.30+ | 用于克隆仓库 |
| SQLite | 内置 | 通过 `rusqlite` bundled 特性包含，无需系统 SQLite |
| `wasm32-wasip1` 目标 | 最新 | 仅 WASM 插件编译时需要 |

## 方式一：Cargo 依赖（推荐）

在项目的 `Cargo.toml` 中添加 Email：

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

这会拉取库及所有依赖，包括 `rusqlite`（内置 SQLite）、`imap`、`lettre` 和 `mail-parser`。

::: warning 构建依赖
`rusqlite` 的 bundled 特性从 C 源码编译 SQLite。在 Debian/Ubuntu 上可能需要：
```bash
sudo apt install -y build-essential pkg-config
```
在 macOS 上需要 Xcode 命令行工具：
```bash
xcode-select --install
```
:::

## 方式二：从源码构建

克隆仓库并以 release 模式构建：

```bash
git clone https://github.com/sylvode/email.git
cd email
cargo build --release
```

运行测试套件验证一切正常：

```bash
cargo test
```

运行 clippy 进行 lint 检查：

```bash
cargo clippy -- -D warnings
```

## 方式三：WASM 插件

WASM 插件允许 Email 作为沙箱化 WebAssembly 模块在 PRX 运行时中运行。插件使用 WIT（WebAssembly Interface Types）定义主机调用接口。

### 构建 WASM 插件

```bash
cd prx_email

# 添加 WASM 目标
rustup target add wasm32-wasip1

# 构建插件
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

编译后的插件位于 `wasm-plugin/target/wasm32-wasip1/release/prx_email_plugin.wasm`。

也可使用构建脚本：

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### 网络安全开关

默认情况下，WASM 插件以**禁用真实网络操作**的方式运行。要从 WASM 上下文启用实际的 IMAP/SMTP 连接：

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

禁用时，网络相关操作（`email.sync`、`email.send`、`email.reply`）返回带防护提示的受控错误。这是防止沙箱插件意外网络访问的安全措施。

## 依赖项

Email 使用以下关键依赖：

| Crate | 版本 | 用途 |
|-------|------|------|
| `rusqlite` | 0.31 | 内置 C 编译的 SQLite 数据库 |
| `imap` | 2.4 | IMAP 客户端用于收件箱同步 |
| `lettre` | 0.11 | SMTP 客户端用于发送邮件 |
| `mail-parser` | 0.10 | MIME 消息解析 |
| `rustls` | 0.23 | IMAP 连接的 TLS |
| `rustls-connector` | 0.20 | TLS 流封装 |
| `serde` / `serde_json` | 1.0 | 模型和 API 响应的序列化 |
| `sha2` | 0.10 | 备用 Message-ID 的 SHA-256 |
| `base64` | 0.22 | 附件的 Base64 编码 |
| `thiserror` | 1.0 | 错误类型派生 |

所有 TLS 连接使用 `rustls`（纯 Rust）——没有 OpenSSL 依赖。

## 验证安装

构建后验证库能正确编译和通过测试：

```bash
cargo check
cargo test
```

预期输出：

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

## 后续步骤

- [快速上手](#quickstart) —— 设置第一个邮件账户并发送消息
- [账户管理](/zh/email/accounts/) —— 配置 IMAP、SMTP 和 OAuth
- [WASM 插件](/zh/email/storage/#plugins) —— 了解 WASM 插件接口

---

## 快速上手 {#quickstart}

本指南将带你在 5 分钟内从零开始完成邮件配置。完成后你将拥有一个已配置的 Email 账户、已同步的收件箱和已发送的测试邮件。

::: tip 前置条件
需要安装 Rust 1.85+。构建依赖请参阅[安装指南](/zh/email/getting-started/installation)。
:::

### 第一步：添加 Email 到项目

创建新的 Rust 项目或添加到现有项目：

```bash
cargo new my-email-app
cd my-email-app
```

在 `Cargo.toml` 中添加依赖：

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

### 第二步：初始化数据库

Email 使用 SQLite 进行所有持久化。打开存储并运行迁移：

```rust
use prx_email::db::{EmailStore, EmailRepository, NewAccount};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // 打开（或创建）SQLite 数据库文件
    let store = EmailStore::open("./email.db")?;

    // 运行迁移以创建所有表
    store.migrate()?;

    // 创建数据库操作的仓库
    let repo = EmailRepository::new(&store);

    println!("数据库初始化成功。");
    Ok(())
}
```

数据库默认启用 WAL 模式、外键约束和 5 秒忙等待超时。

### 第三步：创建邮件账户

```rust
let now = std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)?
    .as_secs() as i64;

let account_id = repo.create_account(&NewAccount {
    email: "you@example.com".to_string(),
    display_name: Some("你的名字".to_string()),
    now_ts: now,
})?;

println!("创建账户 ID: {}", account_id);
```

### 第四步：配置传输并创建插件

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

### 第五步：同步收件箱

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
    Ok(()) => println!("收件箱同步成功。"),
    Err(e) => eprintln!("同步失败: {:?}", e),
}
```

### 第六步：列出消息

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
        msg.sender.as_deref().unwrap_or("未知"),
        msg.subject.as_deref().unwrap_or("(无主题)"),
    );
}
```

### 第七步：发送邮件

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id,
    to: "recipient@example.com".to_string(),
    subject: "来自 Email 的问候".to_string(),
    body_text: "这是通过 Email 发送的测试邮件。".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});

if response.ok {
    let result = response.data.as_ref().unwrap();
    println!("已发送！发件箱 ID: {}, 状态: {}", result.outbox_id, result.status);
} else {
    let error = response.error.as_ref().unwrap();
    eprintln!("发送失败: {:?} - {}", error.code, error.message);
}
```

### 第八步：检查指标

```rust
let metrics = plugin.metrics_snapshot();
println!("同步尝试: {}", metrics.sync_attempts);
println!("同步成功: {}", metrics.sync_success);
println!("同步失败: {}", metrics.sync_failures);
println!("发送失败: {}", metrics.send_failures);
println!("重试次数: {}", metrics.retry_count);
```

### 完成后的状态

完成以上步骤后，你的应用具备：

| 组件 | 状态 |
|------|------|
| SQLite 数据库 | 已初始化完整 schema |
| 邮件账户 | 已创建并配置 |
| IMAP 同步 | 已连接并拉取消息 |
| SMTP 发件箱 | 已就绪，带原子发送流水线 |
| 指标 | 追踪同步和发送操作 |

### 常见邮件提供商设置

| 提供商 | IMAP 主机 | IMAP 端口 | SMTP 主机 | SMTP 端口 | 认证方式 |
|--------|-----------|-----------|-----------|-----------|----------|
| Gmail | `imap.gmail.com` | 993 | `smtp.gmail.com` | 465 | 应用密码或 OAuth |
| Outlook | `outlook.office365.com` | 993 | `smtp.office365.com` | 587 | OAuth（推荐） |
| Yahoo | `imap.mail.yahoo.com` | 993 | `smtp.mail.yahoo.com` | 465 | 应用密码 |
| Fastmail | `imap.fastmail.com` | 993 | `smtp.fastmail.com` | 465 | 应用密码 |

::: warning Gmail
Gmail 要求使用**应用密码**（需开启两步验证）或 **OAuth 2.0**。普通密码无法用于 IMAP/SMTP。设置说明请参阅 [OAuth 指南](/zh/email/accounts/#oauth)。
:::

### 后续步骤

- [IMAP 配置](/zh/email/accounts/#imap) —— 高级 IMAP 设置和多文件夹同步
- [SMTP 配置](/zh/email/accounts/#smtp) —— 发件箱流水线、重试逻辑和附件处理
- [OAuth 认证](/zh/email/accounts/#oauth) —— 为 Gmail 和 Outlook 设置 OAuth
- [SQLite 存储](/zh/email/storage/) —— 数据库调优和容量规划
