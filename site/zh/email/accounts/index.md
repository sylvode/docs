---
title: 账户管理
description: 在 Email 中创建、配置和管理邮件账户。支持多账户设置，每个账户独立的 IMAP/SMTP 配置。
---
# 账户管理

Email 支持多个邮件账户，每个账户拥有独立的 IMAP 和 SMTP 配置、认证凭据和功能标志。账户存储在 SQLite 数据库中，由唯一的 `account_id` 标识。

## 创建账户

使用 `EmailRepository` 创建新账户：

```rust
use prx_email::db::{EmailRepository, NewAccount};

let account_id = repo.create_account(&NewAccount {
    email: "alice@example.com".to_string(),
    display_name: Some("Alice".to_string()),
    now_ts: current_timestamp(),
})?;
```

### 账户字段

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `i64` | 自动生成的主键 |
| `email` | `String` | 邮件地址（用作 IMAP/SMTP 用户名） |
| `display_name` | `Option<String>` | 账户的显示名称 |
| `created_at` | `i64` | 创建时间（Unix 时间戳） |
| `updated_at` | `i64` | 最后更新时间（Unix 时间戳） |

## 获取账户

```rust
let account = repo.get_account(account_id)?;
if let Some(acct) = account {
    println!("邮箱: {}", acct.email);
    println!("名称: {}", acct.display_name.unwrap_or_default());
}
```

## 多账户设置

每个账户独立运作，拥有各自的：

- **IMAP 连接** —— 独立的服务器、端口和凭据
- **SMTP 连接** —— 独立的服务器、端口和凭据
- **文件夹** —— 每个账户同步的文件夹列表
- **同步状态** —— 每个账户/文件夹对的游标追踪
- **功能标志** —— 独立的功能启用控制
- **发件箱** —— 独立的发送队列，逐条消息追踪

```rust
// 账户 1：使用 OAuth 的 Gmail
let gmail_id = repo.create_account(&NewAccount {
    email: "alice@gmail.com".to_string(),
    display_name: Some("Alice (Gmail)".to_string()),
    now_ts: now,
})?;

// 账户 2：使用密码的工作邮箱
let work_id = repo.create_account(&NewAccount {
    email: "alice@company.com".to_string(),
    display_name: Some("Alice (工作)".to_string()),
    now_ts: now,
})?;
```

## 功能标志

Email 使用功能标志控制每个账户启用哪些功能。这支持新功能的分阶段灰度发布。

### 可用功能标志

| 标志 | 说明 |
|------|------|
| `inbox_read` | 允许列出和读取消息 |
| `inbox_search` | 允许搜索消息 |
| `email_send` | 允许发送新邮件 |
| `email_reply` | 允许回复邮件 |
| `outbox_retry` | 允许重试失败的发件箱消息 |

### 管理功能标志

```rust
// 为特定账户启用功能
plugin.set_account_feature(account_id, "email_send", true, now)?;

// 禁用功能
plugin.set_account_feature(account_id, "email_send", false, now)?;

// 设置所有账户的全局默认值
plugin.set_feature_default("inbox_read", true, now)?;

// 检查功能是否启用
let enabled = plugin.is_feature_enabled(account_id, "email_send")?;
```

### 百分比灰度发布

按百分比向账户灰度发布功能：

```rust
// 为 50% 的账户启用 email_send
let enabled = plugin.apply_percentage_rollout(
    account_id,
    "email_send",
    50,  // 百分比
    now,
)?;
println!("该账户是否启用: {}", enabled);
```

灰度使用 `account_id % 100` 确定性地将账户分配到桶中，确保跨重启的一致性行为。

## 文件夹管理

文件夹在 IMAP 同步期间自动创建，也可手动创建：

```rust
use prx_email::db::NewFolder;

let folder_id = repo.create_folder(&NewFolder {
    account_id,
    name: "INBOX".to_string(),
    path: "INBOX".to_string(),
    now_ts: now,
})?;
```

### 列出文件夹

```rust
let folders = repo.list_folders(account_id)?;
for folder in &folders {
    println!("{}: {} ({})", folder.id, folder.name, folder.path);
}
```

## 后续步骤

- [IMAP 配置](#imap) —— 设置 IMAP 服务器连接
- [SMTP 配置](#smtp) —— 配置 SMTP 发送流水线
- [OAuth 认证](#oauth) —— 为 Gmail 和 Outlook 设置 OAuth

---

## IMAP 配置 {#imap}

Email 通过 `rustls` 库使用 TLS 连接 IMAP 服务器。支持密码认证和 Gmail/Outlook 的 XOAUTH2。收件箱同步基于 UID 增量拉取，游标持久化在 SQLite 数据库中。

### 基本 IMAP 设置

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

#### 配置字段

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `host` | `String` | 是 | IMAP 服务器主机名（不可为空） |
| `port` | `u16` | 是 | IMAP 服务器端口（TLS 通常为 993） |
| `user` | `String` | 是 | IMAP 用户名（通常为邮件地址） |
| `auth.password` | `Option<String>` | 二选一 | IMAP LOGIN 的应用密码 |
| `auth.oauth_token` | `Option<String>` | 二选一 | XOAUTH2 的 OAuth 访问令牌 |

::: warning 认证
必须且只能设置 `password` 或 `oauth_token` 中的一个。同时设置或都不设置会导致验证错误。
:::

### 常见邮件提供商设置

| 提供商 | 主机 | 端口 | 认证方式 |
|--------|------|------|----------|
| Gmail | `imap.gmail.com` | 993 | 应用密码或 XOAUTH2 |
| Outlook / Office 365 | `outlook.office365.com` | 993 | XOAUTH2（推荐） |
| Yahoo | `imap.mail.yahoo.com` | 993 | 应用密码 |
| Fastmail | `imap.fastmail.com` | 993 | 应用密码 |
| ProtonMail Bridge | `127.0.0.1` | 1143 | Bridge 密码 |

### 同步收件箱

`sync` 方法连接到 IMAP 服务器、选择文件夹、按 UID 拉取新消息并存储到 SQLite：

```rust
use prx_email::plugin::SyncRequest;

plugin.sync(SyncRequest {
    account_id: 1,
    folder: Some("INBOX".to_string()),
    cursor: None,        // 从上次保存的游标恢复
    now_ts: now,
    max_messages: 100,   // 每次同步最多拉取 100 条消息
})?;
```

#### 同步流程

```mermaid
sequenceDiagram
    participant Plugin as EmailPlugin
    participant DB as SQLite
    participant IMAP as IMAP 服务器

    Plugin->>DB: 加载账户/文件夹的同步游标
    Plugin->>IMAP: TLS 连接 + Login/XOAUTH2
    Plugin->>IMAP: SELECT 文件夹
    Plugin->>IMAP: UID SEARCH（从游标+1开始）
    IMAP-->>Plugin: UID 列表
    loop 每个 UID
        Plugin->>IMAP: UID FETCH (RFC822)
        IMAP-->>Plugin: 原始消息
        Plugin->>Plugin: 解析 MIME（头部、正文、附件）
        Plugin->>DB: UPSERT 消息
    end
    Plugin->>DB: 更新同步游标
    Plugin->>IMAP: LOGOUT
```

#### 增量同步

Email 使用基于 UID 的游标避免重复拉取消息。每次同步后：

1. 记录遇到的最大 UID 作为游标
2. 下次同步从 `游标 + 1` 开始
3. 具有相同 `(account_id, message_id)` 的消息被更新（UPSERT）

游标存储在 `sync_state` 表中，以 `(account_id, folder_id)` 为复合键。

### 多文件夹同步

为同一账户同步多个文件夹：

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

### 同步调度器

使用内置同步调度器进行周期性同步：

```rust
use prx_email::plugin::{SyncJob, SyncRunnerConfig};

let jobs = vec![
    SyncJob { account_id: 1, folder: "INBOX".into(), max_messages: 100 },
    SyncJob { account_id: 1, folder: "Sent".into(), max_messages: 50 },
    SyncJob { account_id: 2, folder: "INBOX".into(), max_messages: 100 },
];

let config = SyncRunnerConfig {
    max_concurrency: 4,         // 每个调度周期最大作业数
    base_backoff_seconds: 10,   // 失败时的初始退避
    max_backoff_seconds: 300,   // 最大退避（5分钟）
};

let report = plugin.run_sync_runner(&jobs, now, &config);
println!(
    "运行 {}: 尝试={}, 成功={}, 失败={}",
    report.run_id, report.attempted, report.succeeded, report.failed
);
```

#### 调度器行为

- **并发上限**：每个调度周期最多运行 `max_concurrency` 个作业
- **失败退避**：指数退避，公式为 `base * 2^失败次数`，上限为 `max_backoff_seconds`
- **到期检查**：退避窗口未过的作业被跳过
- **状态追踪**：按 `account::folder` 键追踪 `(next_allowed_at, failure_count)`

### 消息解析

传入的消息使用 `mail-parser` crate 解析，提取以下内容：

| 字段 | 来源 | 备注 |
|------|------|------|
| `message_id` | `Message-ID` 头部 | 无头部时回退到原始字节的 SHA-256 |
| `subject` | `Subject` 头部 | |
| `sender` | `From` 头部的第一个地址 | |
| `recipients` | `To` 头部的所有地址 | 逗号分隔 |
| `body_text` | 第一个 `text/plain` 部分 | |
| `body_html` | 第一个 `text/html` 部分 | 回退：原始段落提取 |
| `snippet` | body_text 或 body_html 的前 120 字符 | |
| `references_header` | `References` 头部 | 用于邮件线程 |
| `attachments` | MIME 附件部分 | JSON 序列化的元数据 |

### TLS

所有 IMAP 连接通过 `rustls` 使用 TLS，配合 `webpki-roots` 证书包。不支持禁用 TLS 或使用 STARTTLS——连接始终从一开始就加密。

### 后续步骤

- [SMTP 配置](#smtp) —— 配置邮件发送
- [OAuth 认证](#oauth) —— 为 Gmail 和 Outlook 设置 XOAUTH2
- [SQLite 存储](/zh/email/storage/) —— 了解数据库 schema

---

## SMTP 配置 {#smtp}

Email 通过 `lettre` crate 使用 `rustls` TLS 发送邮件。发件箱流水线使用原子"认领-发送-完成"工作流防止重复发送，配合指数退避重试和确定性 Message-ID 幂等键。

### 基本 SMTP 设置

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

#### 配置字段

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `host` | `String` | 是 | SMTP 服务器主机名（不可为空） |
| `port` | `u16` | 是 | SMTP 服务器端口（465 为隐式 TLS，587 为 STARTTLS） |
| `user` | `String` | 是 | SMTP 用户名（通常为邮件地址） |
| `auth.password` | `Option<String>` | 二选一 | SMTP AUTH PLAIN/LOGIN 的密码 |
| `auth.oauth_token` | `Option<String>` | 二选一 | XOAUTH2 的 OAuth 访问令牌 |

### 常见邮件提供商设置

| 提供商 | 主机 | 端口 | 认证方式 |
|--------|------|------|----------|
| Gmail | `smtp.gmail.com` | 465 | 应用密码或 XOAUTH2 |
| Outlook / Office 365 | `smtp.office365.com` | 587 | XOAUTH2 |
| Yahoo | `smtp.mail.yahoo.com` | 465 | 应用密码 |
| Fastmail | `smtp.fastmail.com` | 465 | 应用密码 |

### 发送邮件

#### 基本发送

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "你好".to_string(),
    body_text: "消息正文。".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

#### 回复消息

```rust
use prx_email::plugin::ReplyEmailRequest;

let response = plugin.reply(ReplyEmailRequest {
    account_id: 1,
    in_reply_to_message_id: "<original-msg-id@example.com>".to_string(),
    body_text: "感谢你的消息！".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

回复自动处理：
- 设置 `In-Reply-To` 头部
- 从父消息构建 `References` 引用链
- 从父消息的发件人推导收件人
- 在主题前添加 `Re:` 前缀

### 发件箱流水线

发件箱流水线通过原子状态机确保可靠的邮件投递：

```mermaid
stateDiagram-v2
    [*] --> pending: send() / reply()
    pending --> sending: 认领（原子操作）
    sending --> sent: 完成（成功）
    sending --> failed: 完成（错误）
    failed --> sending: 重试（认领）
    failed --> sending: retry_outbox()
    pending --> sending: retry_outbox()
```

#### 状态机规则

| 转换 | 条件 | 防护 |
|------|------|------|
| `pending` -> `sending` | `claim_outbox_for_send()` | `status IN ('pending','failed') AND next_attempt_at <= now` |
| `sending` -> `sent` | 提供商接受 | `update_outbox_status_if_current(status='sending')` |
| `sending` -> `failed` | 提供商拒绝或网络错误 | `update_outbox_status_if_current(status='sending')` |
| `failed` -> `sending` | `retry_outbox()` | `status IN ('pending','failed') AND next_attempt_at <= now` |

#### 幂等性

每个发件箱消息获得确定性 Message-ID：

```
<outbox-{id}-{retries}@email.local>
```

这确保重试可与原始发送区分，按 Message-ID 去重的提供商会接受每次重试。

#### 重试退避

失败的发送使用指数退避：

```
next_attempt_at = now + base_backoff * 2^retries
```

基础退避为 5 秒：

| 重试次数 | 退避时间 |
|----------|----------|
| 1 | 10秒 |
| 2 | 20秒 |
| 3 | 40秒 |
| 4 | 80秒 |
| 5 | 160秒 |
| 6 | 320秒 |
| 7 | 640秒 |
| 10 | 5,120秒（约85分钟） |

#### 手动重试

```rust
use prx_email::plugin::RetryOutboxRequest;

let response = plugin.retry_outbox(RetryOutboxRequest {
    outbox_id: 42,
    now_ts: now,
    failure_mode: None,
});
```

在以下情况下重试被拒绝：
- 发件箱状态为 `sent` 或 `sending`（不可重试状态）
- `next_attempt_at` 尚未到达（`retry_not_due`）

### 附件

#### 发送带附件的邮件

```rust
use prx_email::plugin::{SendEmailRequest, AttachmentInput};

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "附件报告".to_string(),
    body_text: "请查收附件中的报告。".to_string(),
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

#### 附件策略

`AttachmentPolicy` 强制执行大小和 MIME 类型限制：

| 规则 | 行为 |
|------|------|
| 大小超过 `max_size_bytes` | 拒绝，提示"附件超过大小限制" |
| MIME 类型不在 `allowed_content_types` 中 | 拒绝，提示"附件内容类型不允许" |
| 基于路径的附件但未配置 `attachment_store` | 拒绝，提示"附件存储未配置" |
| 路径逃逸存储根目录（`../` 遍历） | 拒绝，提示"附件路径逃逸存储根目录" |

默认允许的 MIME 类型：`application/pdf`、`image/jpeg`、`image/png`、`text/plain`、`application/zip`。默认最大大小：25 MiB。

路径解析包含目录遍历防护——任何解析到配置存储根目录外的路径都会被拒绝，包括基于符号链接的逃逸。

### API 响应格式

所有发送操作返回 `ApiResponse<SendResult>`：

```rust
pub struct SendResult {
    pub outbox_id: i64,
    pub status: String,          // "sent" 或 "failed"
    pub retries: i64,
    pub provider_message_id: Option<String>,
    pub next_attempt_at: i64,
}
```

### 后续步骤

- [OAuth 认证](#oauth) —— 为需要 OAuth 的提供商设置 XOAUTH2
- [配置参考](/zh/email/configuration/) —— 所有设置和环境变量
- [故障排除](/zh/email/troubleshooting/) —— 常见 SMTP 问题和解决方案

---

## OAuth 认证 {#oauth}

Email 通过 XOAUTH2 机制支持 IMAP 和 SMTP 的 OAuth 2.0 认证。这是 Outlook/Office 365 的必要条件，也是 Gmail 的推荐方式。插件提供令牌过期追踪、可插拔刷新提供者和基于环境变量的热重载。

### XOAUTH2 工作原理

XOAUTH2 用 OAuth 访问令牌替代传统密码认证。客户端在 IMAP AUTHENTICATE 或 SMTP AUTH 期间发送特定格式的字符串：

```
user=<email>\x01auth=Bearer <access_token>\x01\x01
```

设置 `auth.oauth_token` 后 Email 自动处理此过程。

### Gmail OAuth 设置

#### 1. 创建 Google Cloud 凭据

1. 前往 [Google Cloud Console](https://console.cloud.google.com/)
2. 创建项目或选择现有项目
3. 启用 Gmail API
4. 创建 OAuth 2.0 凭据（桌面应用类型）
5. 记录**客户端 ID** 和**客户端密钥**

#### 2. 获取访问令牌

使用 Google OAuth Playground 或自己的 OAuth 流程获取具有以下范围的访问令牌：

- `https://mail.google.com/`（完整 IMAP/SMTP 访问）

#### 3. 配置 Email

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

### Outlook OAuth 设置

Email 包含一个 Outlook/Office 365 OAuth 引导脚本，处理完整的授权码流程。

#### 1. 注册 Azure 应用

1. 前往 [Azure 门户应用注册](https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)
2. 注册新应用
3. 设置重定向 URI（如 `http://localhost:53682/callback`）
4. 记录**应用（客户端）ID** 和**目录（租户）ID**
5. 在 API 权限中添加：
   - `offline_access`
   - `https://outlook.office.com/IMAP.AccessAsUser.All`
   - `https://outlook.office.com/SMTP.Send`

#### 2. 运行引导脚本

```bash
cd /path/to/prx_email
chmod +x scripts/outlook_oauth_bootstrap.sh

CLIENT_ID='your-azure-client-id' \
TENANT='your-tenant-id-or-common' \
REDIRECT_URI='http://localhost:53682/callback' \
./scripts/outlook_oauth_bootstrap.sh
```

脚本将：
1. 打印授权 URL——在浏览器中打开
2. 等待你粘贴回调 URL 或授权码
3. 用授权码换取访问令牌和刷新令牌
4. 保存令牌到 `./outlook_oauth.local.env`，权限为 `chmod 600`

#### 脚本选项

| 参数 | 说明 |
|------|------|
| `--output <file>` | 自定义输出路径（默认：`./outlook_oauth.local.env`） |
| `--dry-run` | 只打印授权 URL 然后退出 |
| `-h`, `--help` | 显示使用帮助 |

#### 环境变量

| 变量 | 必填 | 说明 |
|------|------|------|
| `CLIENT_ID` | 是 | Azure 应用客户端 ID |
| `TENANT` | 是 | 租户 ID，或 `common`/`organizations`/`consumers` |
| `REDIRECT_URI` | 是 | 在 Azure 应用中注册的重定向 URI |
| `SCOPE` | 否 | 自定义范围（默认：IMAP + SMTP + offline_access） |

::: warning 安全
永远不要提交生成的令牌文件。将 `*.local.env` 添加到 `.gitignore`。
:::

### 令牌生命周期管理

#### 过期追踪

Email 按协议（IMAP/SMTP）追踪 OAuth 令牌过期时间戳：

```rust
// 通过环境变量设置过期时间
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800000000");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800000000");
```

每次操作前，插件检查令牌是否在 60 秒内过期。如果是，尝试刷新。

#### 可插拔刷新提供者

实现 `OAuthRefreshProvider` trait 处理自动令牌刷新：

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
        // 调用 OAuth 提供商的令牌端点
        // 返回新的访问令牌和可选的过期时间
        Ok(RefreshedOAuthToken {
            token: "new-access-token".to_string(),
            expires_at: Some(now + 3600),
        })
    }
}
```

创建插件时附加提供者：

```rust
let plugin = EmailPlugin::new_with_config(repo, config)
    .with_refresh_provider(Box::new(MyRefreshProvider {
        client_id: "...".to_string(),
        client_secret: "...".to_string(),
        refresh_token: "...".to_string(),
    }));
```

#### 环境变量热重载

运行时重载 OAuth 令牌，无需重启：

```rust
// 在环境中设置新令牌
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_TOKEN", "new-imap-token");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_TOKEN", "new-smtp-token");
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800003600");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800003600");

// 触发重载
plugin.reload_auth_from_env("PRX_EMAIL");
```

`reload_auth_from_env` 方法读取给定前缀的环境变量，更新 IMAP/SMTP OAuth 令牌和过期时间戳。加载 OAuth 令牌时会清除对应的密码，以维护"二选一"的认证不变量。

#### 完整配置重载

进行完整的传输重配置：

```rust
plugin.reload_config(new_transport_config)?;
```

这会验证新配置并原子性地替换整个传输配置。

### OAuth 环境变量

| 变量 | 说明 |
|------|------|
| `{PREFIX}_IMAP_OAUTH_TOKEN` | IMAP OAuth 访问令牌 |
| `{PREFIX}_SMTP_OAUTH_TOKEN` | SMTP OAuth 访问令牌 |
| `{PREFIX}_IMAP_OAUTH_EXPIRES_AT` | IMAP 令牌过期时间（Unix 秒） |
| `{PREFIX}_SMTP_OAUTH_EXPIRES_AT` | SMTP 令牌过期时间（Unix 秒） |

默认前缀为 `PRX_EMAIL`。使用 `reload_auth_from_env("PRX_EMAIL")` 在运行时加载。

### 安全最佳实践

1. **永不记录令牌。** Email 清理调试消息并编辑认证相关内容。
2. **使用刷新令牌。** 访问令牌会过期；生产环境务必实现刷新提供者。
3. **安全存储令牌。** 使用文件权限（`chmod 600`），永不将令牌文件提交到版本控制。
4. **定期轮换令牌。** 即使有自动刷新，也应定期验证令牌正在轮换。

### 后续步骤

- [账户管理](/zh/email/accounts/) —— 管理账户和功能标志
- [配置参考](/zh/email/configuration/) —— 所有环境变量和设置
- [故障排除](/zh/email/troubleshooting/) —— OAuth 相关错误排查
