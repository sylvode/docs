---
title: 即时通讯应用
---

# 即时通讯应用

---

## Telegram 机器人 {#telegram}

> 通过 Telegram Bot API 将 PRX 接入 Telegram，支持私聊、群聊、流式输出和媒体消息。

### 前置条件

- 一个 Telegram 账号
- 通过 [@BotFather](https://t.me/BotFather) 创建的 Bot Token
- PRX 守护进程已运行

### 快速配置

#### 1. 获取 Bot Token

1. 在 Telegram 中搜索 `@BotFather` 并打开对话
2. 发送 `/newbot`，按提示设置 bot 名称和用户名
3. 记录返回的 Bot Token（格式如 `123456789:ABCdefGHI...`）

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.telegram]
bot_token = "123456789:ABCdefGHI..."
allowed_users = ["your_username"]
stream_mode = "edit"
draft_update_interval_ms = 1000
interrupt_on_new_message = false
mention_only = false
```

也可以通过环境变量设置 Token：

```bash
export PRX_TELEGRAM_BOT_TOKEN="123456789:ABCdefGHI..."
```

#### 3. 验证

```bash
prx channel doctor telegram
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `bot_token` | String | 必填 | Telegram Bot API Token（来自 @BotFather） |
| `allowed_users` | Vec\<String\> | `[]`（拒绝全部） | 允许的 Telegram 用户名或用户 ID 列表 |
| `stream_mode` | String | `"none"` | 流式输出模式：`"none"` / `"edit"` / `"live"` |
| `draft_update_interval_ms` | u64 | `1000` | 流式编辑消息的最小间隔（毫秒），避免触发速率限制 |
| `interrupt_on_new_message` | bool | `false` | 同一用户发新消息时是否取消正在处理的请求 |
| `mention_only` | bool | `false` | 在群聊中是否只响应 @bot 的消息 |

### 功能特性

- **流式输出** — 支持通过消息编辑实时展示 LLM 生成进度
- **媒体消息** — 支持接收和发送图片、文件、语音消息
- **群聊支持** — 可配置为仅响应 @提及 的消息
- **中断机制** — 用户发送新消息可自动取消当前处理中的请求
- **配对认证** — 支持 `prx channel pair telegram` 进行安全配对

### 限制

- Telegram Bot API 对消息编辑有速率限制（约每秒 1 次），`draft_update_interval_ms` 不宜设置过低
- 单条消息最大长度 4096 字符，超长响应会自动分割
- Bot 无法主动发起对话，需用户先发送消息

### 故障排除

**Bot 无响应**

1. 检查 `bot_token` 是否正确
2. 确认 `allowed_users` 中包含你的用户名或 ID
3. 运行 `prx channel doctor telegram` 查看诊断信息

**群聊中 Bot 不回复**

- 如果启用了 `mention_only = true`，需要在消息中 @bot
- 确认 Bot 已被添加到群组且具有读取消息权限

**消息延迟较大**

- 检查网络连接是否畅通（Telegram API 需要访问外网）
- 如果使用代理，请在 `[proxy]` 中配置

---

## Discord 机器人 {#discord}

> 通过 Discord Bot API 将 PRX 接入 Discord 服务器，支持私聊、频道消息和 @提及过滤。

### 前置条件

- 一个 Discord 账号
- 在 [Discord Developer Portal](https://discord.com/developers/applications) 创建的应用和 Bot Token
- PRX 守护进程已运行

### 快速配置

#### 1. 获取 Bot Token

1. 前往 [Discord Developer Portal](https://discord.com/developers/applications)
2. 点击 **New Application**，填入名称并创建
3. 进入左侧 **Bot** 页面，点击 **Reset Token** 获取 Token
4. 在 **Privileged Gateway Intents** 中启用 **Message Content Intent**
5. 进入 **OAuth2 > URL Generator**，勾选 `bot` 权限并选择所需权限
6. 使用生成的 URL 邀请 Bot 到你的服务器

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5..."
guild_id = "123456789012345678"
allowed_users = ["your_discord_user_id"]
listen_to_bots = false
mention_only = false
```

#### 3. 验证

```bash
prx channel doctor discord
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `bot_token` | String | 必填 | Discord Bot Token（来自 Developer Portal） |
| `guild_id` | String? | `null` | 限制 Bot 仅在指定服务器内工作 |
| `allowed_users` | Vec\<String\> | `[]`（拒绝全部） | 允许的 Discord 用户 ID 列表 |
| `listen_to_bots` | bool | `false` | 是否处理其他 Bot 发送的消息 |
| `mention_only` | bool | `false` | 在服务器频道中是否只响应 @bot 的消息 |

### 功能特性

- **服务器和私聊** — 同时支持服务器频道和 DM 私聊
- **@提及过滤** — 可配置为仅响应 @提及 的消息，避免干扰
- **Bot 消息过滤** — 默认忽略其他 Bot 的消息，防止循环
- **Guild 隔离** — 可限制 Bot 仅在指定服务器工作

### 限制

- 需要在 Developer Portal 中手动启用 **Message Content Intent**
- Discord 对消息发送有速率限制
- 单条消息最大 2000 字符，超长响应会自动分割

### 故障排除

**Bot 在线但不响应消息**

1. 确认已启用 **Message Content Intent**
2. 检查 `allowed_users` 是否包含你的 Discord 用户 ID（非用户名）
3. 如果在群组中，检查 `mention_only` 设置

**Bot 不在线**

- 确认 `bot_token` 正确
- 运行 `prx channel doctor discord` 检查连接状态
- 检查 PRX 守护进程日志：`prx daemon logs --follow`

---

## Slack 应用 {#slack}

> 通过 Slack Bot OAuth Token 和 Socket Mode 将 PRX 接入 Slack 工作区。

### 前置条件

- 一个 Slack 工作区的管理员权限
- 在 [Slack API](https://api.slack.com/apps) 创建的应用
- PRX 守护进程已运行

### 快速配置

#### 1. 获取凭证

1. 前往 [Slack API](https://api.slack.com/apps) 点击 **Create New App**
2. 在 **OAuth & Permissions** 中添加 Bot Token Scopes：`chat:write`、`channels:history`、`groups:history`、`im:history`、`app_mentions:read`
3. 安装应用到工作区，获取 **Bot User OAuth Token**（`xoxb-...`）
4. 在 **Basic Information > App-Level Tokens** 中创建 Token（需 `connections:write` 权限），获取 `xapp-...` Token
5. 在 **Socket Mode** 中启用 Socket Mode

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.slack]
bot_token = "xoxb-..."
app_token = "xapp-..."
channel_id = "C0123456789"
allowed_users = ["U0123456789"]
mention_only = false
```

#### 3. 验证

```bash
prx channel doctor slack
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `bot_token` | String | 必填 | Slack Bot OAuth Token（`xoxb-...`） |
| `app_token` | String? | `null` | Slack App-Level Token（`xapp-...`），用于 Socket Mode |
| `channel_id` | String? | `null` | 限制 Bot 仅在指定频道工作 |
| `allowed_users` | Vec\<String\> | `[]`（拒绝全部） | 允许的 Slack 用户 ID 列表 |
| `mention_only` | bool | `false` | 在频道中是否只响应 @bot 的消息 |

### 功能特性

- **Socket Mode** — 通过 WebSocket 接收事件，无需公网 URL
- **频道和私聊** — 支持公共频道、私有频道和 DM
- **@提及过滤** — 可配置为仅响应 @提及 消息
- **频道隔离** — 可限制 Bot 仅在指定频道工作

### 限制

- Socket Mode 需要 App-Level Token
- 单条消息最大 40,000 字符（含格式化标记）
- 需要工作区管理员批准应用安装

### 故障排除

**Bot 未响应**

1. 确认 Socket Mode 已启用
2. 检查 `app_token` 是否正确（必须是 `xapp-` 开头）
3. 确认 Bot 已被邀请到目标频道

**权限不足**

- 检查 Bot Token Scopes 是否包含所需权限
- 重新安装应用到工作区以应用新权限

---

## WhatsApp Business API {#whatsapp}

> 通过 Meta WhatsApp Business Cloud API 将 PRX 接入 WhatsApp，支持消息收发和 Webhook 验证。

### 前置条件

- 一个 [Meta Business Suite](https://business.facebook.com/) 账号
- 已创建 WhatsApp Business 应用
- 可公网访问的 Webhook URL（或使用 `prx tunnel`）
- PRX 守护进程已运行

### 快速配置

#### 1. 获取凭证

1. 在 [Meta Developer Portal](https://developers.facebook.com/) 创建应用，选择 **Business** 类型
2. 添加 **WhatsApp** 产品
3. 在 **WhatsApp > API Setup** 中获取：
   - **Access Token**（临时或永久）
   - **Phone Number ID**
4. 配置 Webhook URL 和 Verify Token

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.whatsapp]
access_token = "EAAxxxxxxx..."
phone_number_id = "123456789012345"
verify_token = "your-custom-verify-token"
app_secret = "abcdef1234567890"
allowed_numbers = ["+1234567890"]
dm_policy = "pairing"
group_policy = "deny"
mention_only = false
```

#### 3. 验证

```bash
prx channel doctor whatsapp
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `access_token` | String? | `null` | Meta Business Suite Access Token |
| `phone_number_id` | String? | `null` | WhatsApp Business Phone Number ID |
| `verify_token` | String? | `null` | Webhook 验证令牌（自定义，Meta 回调时校验） |
| `app_secret` | String? | `null` | 应用密钥，用于 Webhook 签名验证 |
| `allowed_numbers` | Vec\<String\> | `[]`（拒绝全部） | 允许的电话号码列表（E.164 格式，如 `+1234567890`） |
| `dm_policy` | String | `"open"` | 私聊策略：`"open"` / `"pairing"` / `"deny"` |
| `group_policy` | String | `"deny"` | 群聊策略：`"open"` / `"allowlist"` / `"deny"` |
| `group_allow_from` | Vec\<String\> | `[]` | 允许的群组 ID 列表（当 `group_policy = "allowlist"` 时使用） |
| `mention_only` | bool | `false` | 在群聊中是否只响应 @提及 的消息 |

### 功能特性

- **Cloud API** — 使用 Meta 官方 Cloud API，无需运行本地客户端
- **Webhook 安全** — 通过 `app_secret` 验证 Webhook 签名，防止伪造请求
- **配对认证** — 支持 DM 策略和配对机制
- **群聊控制** — 灵活的群聊策略配置

### 限制

- Cloud API 需要 Meta Business 验证
- Access Token 有过期时间，生产环境需配置系统用户永久 Token
- 消息模板需要预审批后才能主动发送
- 24 小时会话窗口限制

### 故障排除

**Webhook 验证失败**

- 确认 `verify_token` 与 Meta Developer Portal 中配置的一致
- 确认 PRX 网关可从公网访问

**消息发送失败**

1. 检查 `access_token` 是否过期
2. 确认 `phone_number_id` 正确
3. 运行 `prx daemon logs --follow` 查看详细错误信息

---

## WhatsApp Web 客户端 {#whatsapp-web}

> 通过 wacli (WhatsApp Web 原生客户端) 将 PRX 直接接入 WhatsApp，无需 Business API。支持二维码配对和电话号码配对。

### 前置条件

- 一个已注册的 WhatsApp 账号
- `wacli` 已安装（PRX 的 WhatsApp Web 客户端组件）
- PRX 守护进程已运行

### 快速配置

#### 1. 安装 wacli

`wacli` 随 PRX 一起安装，也可以单独安装：

```bash
cargo install wacli
```

#### 2. 编辑配置

PRX 提供两种 WhatsApp Web 接入方式：

**方式一：通过 `whatsapp` 配置的 Web 模式**

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session"
pair_phone = "15551234567"
allowed_numbers = ["+1234567890"]
dm_policy = "open"
```

**方式二：通过独立的 `wacli` 渠道**

```toml
[channels_config.wacli]
enabled = true
host = "127.0.0.1"
port = 16867
allowed_from = ["*"]
mention_only = false
```

#### 3. 配对

首次运行时，需要通过手机 WhatsApp 扫描二维码或使用配对码完成链接：

```bash
# 使用二维码配对
wacli link --qr

# 使用电话号码配对
wacli link --phone 15551234567
```

#### 4. 验证

```bash
prx channel doctor whatsapp
# 或
prx channel doctor wacli
```

### 配置参考（whatsapp Web 模式）

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `session_path` | String? | `null` | 会话数据库存储路径（设置此字段启用 Web 模式） |
| `pair_phone` | String? | `null` | 配对用电话号码（国家码+号码，如 `"15551234567"`） |
| `pair_code` | String? | `null` | 自定义配对码（留空由 WhatsApp 自动生成） |
| `allowed_numbers` | Vec\<String\> | `[]` | 允许的电话号码（E.164 格式） |
| `dm_policy` | String | `"open"` | 私聊策略 |
| `group_policy` | String | `"deny"` | 群聊策略 |
| `mention_only` | bool | `false` | 在群聊中是否只响应 @提及 |

### 配置参考（wacli 独立渠道）

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enabled` | bool | `false` | 是否启用 wacli 渠道 |
| `host` | String | `"127.0.0.1"` | wacli 守护进程监听地址 |
| `port` | u16 | `16867` | wacli JSON-RPC TCP 端口 |
| `allowed_from` | Vec\<String\> | `["*"]` | 允许的发送者 JID（`"*"` 表示全部允许） |
| `cli_path` | String? | `null` | wacli 二进制路径 |
| `store_dir` | String? | `null` | wacli 存储目录 |
| `mention_only` | bool | `false` | 在群聊中是否只响应 @提及 |

### 功能特性

- **无需 Business API** — 使用个人 WhatsApp 账号即可
- **端到端加密** — 遵循 WhatsApp 原生加密协议
- **二维码/电话号码配对** — 支持两种配对方式
- **JSON-RPC 通信** — wacli 通过 JSON-RPC 与 PRX 通信，稳定可靠

### 限制

- WhatsApp 多设备最多链接 4 个设备
- 会话可能因长时间不活跃而断开，需重新配对
- 不支持 WhatsApp Business 专有功能（如消息模板）

### 故障排除

**会话断开**

- 重新运行 `wacli link` 进行配对
- 确认手机 WhatsApp 中的已链接设备列表中包含 PRX

**wacli 连接失败**

1. 确认 wacli 守护进程正在运行：`wacli status`
2. 检查端口 `16867` 是否被占用
3. 查看 PRX 日志：`prx daemon logs --follow`

---

## Signal 加密通讯 {#signal}

> 通过 signal-cli 将 PRX 接入 Signal，支持原生模式（本地守护进程）和 REST 模式（外部 HTTP 服务）。

### 前置条件

- 一个已注册的 Signal 账号（需要手机号）
- [signal-cli](https://github.com/AsamK/signal-cli) 已安装并注册
- PRX 守护进程已运行

### 快速配置

#### 1. 安装和注册 signal-cli

```bash
# 安装 signal-cli
# macOS
brew install signal-cli

# Linux (手动下载)
wget https://github.com/AsamK/signal-cli/releases/latest/download/signal-cli-linux-x86_64.tar.gz
tar xf signal-cli-linux-x86_64.tar.gz

# 注册账号
signal-cli -u +1234567890 register
signal-cli -u +1234567890 verify 123456
```

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.signal]
http_url = "http://127.0.0.1:16866"
account = "+1234567890"
mode = "native"
allowed_from = ["+0987654321"]
ignore_attachments = false
ignore_stories = true
```

#### 3. 验证

```bash
prx channel doctor signal
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `http_url` | String | `"http://127.0.0.1:16866"` | signal-cli HTTP 守护进程 URL |
| `account` | String | 必填 | Signal 账号的 E.164 电话号码 |
| `mode` | String? | `"rest"` | 运行模式：`"native"`（本地启动）或 `"rest"`（外部服务） |
| `cli_path` | String? | `null` | signal-cli 二进制路径（仅 native 模式） |
| `data_dir` | String? | `null` | signal-cli 数据目录（仅 native 模式） |
| `daemon_http_port` | u16? | `16866` | signal-cli 守护进程 HTTP 端口（仅 native 模式） |
| `group_id` | String? | `null` | 群组 ID 过滤：`null` 接受全部，`"dm"` 仅私聊 |
| `allowed_from` | Vec\<String\> | `[]` | 允许的发送者电话号码（E.164）或 `"*"` 允许全部 |
| `ignore_attachments` | bool | `false` | 跳过仅含附件的消息 |
| `ignore_stories` | bool | `false` | 跳过 Story 消息 |

### 功能特性

- **端到端加密** — Signal 协议提供最高级别的消息加密
- **双模式运行** — 支持本地守护进程（native）和外部 REST API 两种模式
- **风暴防护** — 内置消息去重、速率限制和熔断机制，防止消息风暴
- **群聊支持** — 支持群组消息过滤

### 限制

- Signal 账号同一时间只能被一个 signal-cli 实例使用
- signal-cli 的 Java 运行时占用内存较大（约 200-500MB）
- 群组消息处理有延迟
- 附件大小受 Signal 服务端限制

### 故障排除

**signal-cli 无法连接**

1. 确认 signal-cli 正在运行：`curl http://127.0.0.1:16866/v1/about`
2. 检查 `account` 是否与注册的电话号码匹配
3. 如果使用 native 模式，检查 `cli_path` 是否正确

**收不到消息**

- 确认 `allowed_from` 中包含发送者的电话号码
- 检查是否 `group_id = "dm"` 导致群组消息被过滤
- 查看风暴防护是否触发了熔断

---

## iMessage (仅 macOS) {#imessage}

> 通过 macOS 原生消息框架将 PRX 接入 iMessage，仅在 macOS 系统上可用。

### 前置条件

- macOS 系统（不支持 Linux 和 Windows）
- 已在系统设置中登录 Apple ID 并启用 iMessage
- PRX 守护进程已运行
- 需要授予 PRX 完全磁盘访问权限（用于读取消息数据库）

### 快速配置

#### 1. 授予权限

在 **系统设置 > 隐私与安全性 > 完全磁盘访问权限** 中添加 PRX。

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.imessage]
allowed_contacts = ["+1234567890", "user@icloud.com"]
mention_only = false
```

#### 3. 验证

```bash
prx channel doctor imessage
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `allowed_contacts` | Vec\<String\> | `[]`（拒绝全部） | 允许的联系人（电话号码或 email 地址） |
| `mention_only` | bool | `false` | 在群聊中是否只响应 @提及 |

### 功能特性

- **原生集成** — 直接使用 macOS Messages 框架，无需第三方工具
- **iMessage 和 SMS** — 支持 iMessage 和 SMS 消息
- **联系人过滤** — 通过电话号码或 email 地址控制访问

### 限制

- **仅 macOS** — 不支持其他操作系统
- 需要完全磁盘访问权限
- 群聊功能有限
- macOS 系统更新可能影响消息数据库格式

### 故障排除

**无法读取消息**

1. 确认 PRX 已获得完全磁盘访问权限
2. 检查 iMessage 是否已登录并能正常收发消息
3. 重启 PRX 守护进程

**联系人不在白名单中**

- 确认 `allowed_contacts` 中的格式正确（电话号码需要国际格式 `+1234567890`）
