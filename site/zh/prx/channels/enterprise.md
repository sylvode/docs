---
title: 企业协作与开放协议
---

# 企业协作与开放协议

---

## 飞书 / Lark {#lark}

> 通过飞书开放平台 API 将 PRX 接入飞书 / Lark，支持 WebSocket 和 Webhook 两种事件接收模式。

### 前置条件

- 飞书开放平台企业自建应用（[飞书开放平台](https://open.feishu.cn/)）
- App ID 和 App Secret
- PRX 守护进程已运行

### 快速配置

#### 1. 创建应用

1. 登录 [飞书开放平台](https://open.feishu.cn/)
2. 创建企业自建应用
3. 在 **凭证与基础信息** 中获取 **App ID** 和 **App Secret**
4. 在 **权限管理** 中添加：`im:message`、`im:message.receive_v1`
5. 发布应用

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
encrypt_key = "your-encrypt-key"
verification_token = "your-verification-token"
allowed_users = ["ou_xxxxxxxxxxxxxx"]
use_feishu = true
receive_mode = "websocket"
mention_only = false
```

#### 3. 验证

```bash
prx channel doctor lark
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `app_id` | String | 必填 | 飞书应用的 App ID |
| `app_secret` | String | 必填 | 飞书应用的 App Secret |
| `encrypt_key` | String? | `null` | Webhook 消息解密密钥 |
| `verification_token` | String? | `null` | Webhook 验证 Token |
| `allowed_users` | Vec\<String\> | `[]`（拒绝全部） | 允许的用户 ID 或 union_id（`"*"` 允许全部） |
| `use_feishu` | bool | `false` | 使用飞书（中国）端点而非 Lark（国际）端点 |
| `receive_mode` | String | `"websocket"` | 事件接收模式：`"websocket"` 或 `"webhook"` |
| `port` | u16? | `null` | Webhook 模式的 HTTP 监听端口（仅 webhook 模式需要） |
| `mention_only` | bool | `false` | 在群聊中是否只响应 @提及 |

### 功能特性

- **WebSocket 模式** — 长连接接收事件，无需公网 URL（推荐）
- **Webhook 模式** — HTTP 回调接收事件，需要公网可达的 URL
- **飞书/Lark 双端点** — 通过 `use_feishu` 切换中国和国际 API 端点
- **加密验证** — 支持消息加密和请求签名验证

### 限制

- WebSocket 模式是飞书较新的特性，部分旧版本可能不支持
- 发送富文本消息需要额外的权限配置
- 应用需经过企业管理员审批

### 故障排除

**WebSocket 连接失败**

1. 确认 `app_id` 和 `app_secret` 正确
2. 检查网络是否可以访问飞书 API（`open.feishu.cn` 或 `open.larksuite.com`）
3. 如果在中国大陆使用国际版 Lark，确认 `use_feishu = false`

**Webhook 收不到事件**

- 确认 `encrypt_key` 和 `verification_token` 与开放平台配置一致
- 确认 PRX 网关的 Webhook 端口可从公网访问

---

## 钉钉 {#dingtalk}

> 通过钉钉开放平台 Stream 模式将 PRX 接入钉钉，支持单聊和群聊机器人。

### 前置条件

- 钉钉企业内部应用（[钉钉开放平台](https://open.dingtalk.com/)）
- Client ID（AppKey）和 Client Secret（AppSecret）
- PRX 守护进程已运行

### 快速配置

#### 1. 创建应用

1. 登录 [钉钉开放平台](https://open.dingtalk.com/)
2. 创建企业内部应用 / 机器人
3. 在 **应用信息** 中获取 **Client ID**（AppKey）和 **Client Secret**（AppSecret）
4. 在 **机器人与消息推送** 中启用机器人功能
5. 在 **消息接收模式** 中选择 **Stream 模式**

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.dingtalk]
client_id = "dingxxxxxxxxxxxxxxxxxx"
client_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["manager1234"]
mention_only = false
```

#### 3. 验证

```bash
prx channel doctor dingtalk
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `client_id` | String | 必填 | 钉钉应用的 Client ID（AppKey） |
| `client_secret` | String | 必填 | 钉钉应用的 Client Secret（AppSecret） |
| `allowed_users` | Vec\<String\> | `[]`（拒绝全部） | 允许的用户 ID（`"*"` 允许全部） |
| `mention_only` | bool | `false` | 在群聊中是否只响应 @机器人 的消息 |

### 功能特性

- **Stream 模式** — 使用长连接接收消息，无需公网回调地址
- **单聊和群聊** — 同时支持与机器人私聊和群内 @机器人
- **企业内部应用** — 适合企业内部部署使用

### 限制

- 仅支持企业内部应用（不支持第三方应用）
- 消息频率受钉钉 API 速率限制
- 钉钉 API 仅在中国大陆可用

### 故障排除

**机器人无响应**

1. 确认已启用 Stream 模式
2. 检查 `client_id` 和 `client_secret` 是否正确
3. 确认应用已发布且未被管理员停用

**群聊中不回复**

- 如果启用了 `mention_only = true`，需要在消息中 @机器人
- 确认机器人已被添加到群组

---

## Mattermost {#mattermost}

> 通过 Mattermost Bot API 将 PRX 接入自托管或云端的 Mattermost 实例。

### 前置条件

- 一个 Mattermost 实例（自托管或 Mattermost Cloud）
- 系统管理员权限（用于创建 Bot 账号）
- PRX 守护进程已运行

### 快速配置

#### 1. 创建 Bot 账号

1. 在 Mattermost 中进入 **系统控制台 > 集成 > Bot 账号**
2. 启用 Bot 账号功能
3. 进入 **集成 > Bot 账号 > 添加 Bot 账号**
4. 记录生成的 Bot Access Token

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.mattermost]
url = "https://mattermost.example.com"
bot_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
channel_id = "abc123def456"
allowed_users = ["user_id_1"]
thread_replies = true
mention_only = false
```

#### 3. 验证

```bash
prx channel doctor mattermost
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `url` | String | 必填 | Mattermost 服务器 URL |
| `bot_token` | String | 必填 | Bot Access Token |
| `channel_id` | String? | `null` | 限制 Bot 仅在指定频道工作 |
| `allowed_users` | Vec\<String\> | `[]`（拒绝全部） | 允许的用户 ID 列表 |
| `thread_replies` | bool? | `null` | 回复时是否使用消息线程 |
| `mention_only` | bool? | `null` | 在频道中是否只响应 @bot 的消息 |

### 功能特性

- **自托管** — 完美适配 Mattermost 自托管环境，数据不出企业
- **WebSocket 实时通信** — 通过 WebSocket 实时接收消息事件
- **消息线程** — 支持在消息线程中回复，保持对话上下文
- **频道隔离** — 可限制 Bot 仅在指定频道工作

### 限制

- 需要系统管理员权限创建 Bot 账号
- 不支持 Mattermost 的 Playbooks 和 Boards 集成

### 故障排除

**无法连接服务器**

1. 确认 `url` 正确且可达
2. 检查 `bot_token` 是否有效
3. 确认 Mattermost 的 WebSocket 端口已开放

**消息线程不生效**

- 确认 `thread_replies = true`
- 部分旧版 Mattermost 可能对线程回复的 API 支持不完善

---

## Nextcloud Talk {#nextcloud-talk}

> 通过 Nextcloud OCS API 将 PRX 接入 Nextcloud Talk，支持 Webhook 签名验证。

### 前置条件

- 一个 Nextcloud 实例（需启用 Talk 应用）
- Bot 应用 Token
- PRX 守护进程已运行

### 快速配置

#### 1. 获取 App Token

1. 在 Nextcloud 中进入 **设置 > 安全 > 设备与会话**
2. 创建新的应用密码，记录 Token
3. 或者通过 Nextcloud OCC 命令创建 Bot：
   ```bash
   sudo -u www-data php occ talk:bot:install "PRX Bot" \
     --secret "your-webhook-secret" \
     "https://your-prx-server/webhook/nextcloud-talk"
   ```

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.nextcloud_talk]
base_url = "https://cloud.example.com"
app_token = "xxxxx-xxxxx-xxxxx-xxxxx-xxxxx"
webhook_secret = "your-webhook-secret"
allowed_users = ["admin", "user1"]
mention_only = false
```

#### 3. 验证

```bash
prx channel doctor nextcloud_talk
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `base_url` | String | 必填 | Nextcloud 服务器 URL |
| `app_token` | String | 必填 | Bot 应用 Token（用于 OCS API Bearer 认证） |
| `webhook_secret` | String? | `null` | Webhook 签名验证密钥 |
| `allowed_users` | Vec\<String\> | `[]`（拒绝全部） | 允许的用户 ID（`"*"` 允许全部） |
| `mention_only` | bool | `false` | 在群聊中是否只响应 @提及 |

::: tip 环境变量
`webhook_secret` 也可以通过环境变量 `PRX_NEXTCLOUD_TALK_WEBHOOK_SECRET` 设置。
:::

### 功能特性

- **自托管** — 适配 Nextcloud 自托管环境，数据完全可控
- **Webhook 验证** — 通过共享密钥验证 Webhook 请求签名
- **OCS API** — 使用 Nextcloud 标准 OCS API 发送消息

### 限制

- 需要 Nextcloud Talk 2.0+ 版本
- Bot 功能依赖 Nextcloud Talk 的 Bot API 支持
- Webhook 需要 PRX 网关可从 Nextcloud 服务器访问

### 故障排除

**Webhook 验证失败**

1. 确认 `webhook_secret` 与 Nextcloud Talk Bot 配置中的一致
2. 检查请求签名 header 是否正确传递

**消息发送失败**

- 确认 `app_token` 有效且具有发送消息权限
- 检查 `base_url` 是否正确（注意 HTTPS）

---

## QQ 频道 {#qq}

> 通过 QQ 官方机器人 API 将 PRX 接入 QQ，支持频道消息、私信和富文本内容。

### 概述

QQ 渠道基于腾讯 QQ 开放平台官方 Bot API 实现，通过 WebSocket 长连接接收消息事件，并通过 HTTP API 发送回复。与其他国内渠道类似，QQ 渠道使用 Stream 模式，无需公网回调地址。

主要特性：

- **频道消息** -- 在 QQ 频道（Guild）的子频道中接收和回复消息
- **群聊支持** -- 支持 QQ 群中的 @机器人 交互
- **私信对话** -- 支持与用户的一对一私信
- **富文本消息** -- 支持 Markdown、Embed 和 Ark 模板消息
- **事件驱动** -- 基于 WebSocket Gateway 的实时事件推送

### 前置条件

- QQ 开放平台账号（[QQ 开放平台](https://q.qq.com/)）
- 已创建的 QQ 机器人应用
- 应用的 AppID 和 Token（或 AppSecret）
- PRX 守护进程已运行

### 快速配置

#### 1. 创建机器人

1. 登录 [QQ 开放平台](https://q.qq.com/)
2. 进入 **机器人** > **创建机器人**
3. 填写机器人信息，选择使用场景（频道/群聊/私信）
4. 在 **开发设置** 中获取 **AppID** 和 **Token**
5. 如需沙箱测试，在 **沙箱配置** 中添加测试频道

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.qq]
app_id = "102012345"
token = "your-bot-token-here"
app_secret = "your-app-secret"
sandbox = false
allowed_users = ["*"]
mention_only = true
intents = ["guild_messages", "direct_messages", "group_messages"]
```

也可以通过环境变量设置凭据：

```bash
export PRX_QQ_APP_ID="102012345"
export PRX_QQ_TOKEN="your-bot-token-here"
export PRX_QQ_APP_SECRET="your-app-secret"
```

#### 3. 验证

```bash
prx channel doctor qq
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `app_id` | String | 必填 | QQ 机器人的 AppID |
| `token` | String | 必填 | QQ 机器人的 Token |
| `app_secret` | String | 必填 | QQ 机器人的 AppSecret，用于鉴权 |
| `sandbox` | bool | `false` | 是否使用沙箱环境（测试用） |
| `allowed_users` | Vec\<String\> | `[]`（拒绝全部） | 允许的用户 openid 列表（`"*"` 允许全部） |
| `mention_only` | bool | `true` | 在频道/群聊中是否只响应 @机器人 的消息 |
| `intents` | Vec\<String\> | `["guild_messages"]` | 订阅的事件类型列表 |
| `reply_as_reference` | bool | `true` | 回复时是否引用原消息 |
| `message_format` | String | `"text"` | 默认消息格式：`"text"` / `"markdown"` / `"embed"` |

#### Intent 事件类型

| Intent | 说明 |
|--------|------|
| `guild_messages` | 频道消息事件（公域机器人需要审核） |
| `direct_messages` | 私信消息事件 |
| `group_messages` | QQ 群消息事件 |
| `guild_message_reactions` | 频道消息表情回应事件 |
| `interaction` | 按钮交互事件 |

### 功能特性

- **WebSocket Gateway** -- 使用 QQ 官方 WebSocket 网关接收事件，自动维护心跳和断线重连
- **频道和群聊** -- 同时支持 QQ 频道子频道消息和 QQ 群消息
- **私信** -- 支持 DMS（Direct Message Session）一对一私信
- **富文本** -- 支持发送 Markdown 格式、Embed 卡片和 Ark 模板消息
- **配对认证** -- 支持 `prx channel pair qq` 进行安全配对
- **沙箱模式** -- 开发阶段可启用沙箱环境，仅对指定频道生效

### 消息格式

#### 纯文本

```toml
message_format = "text"
```

#### Markdown

QQ 频道支持有限的 Markdown 子集（加粗、斜体、链接等）：

```toml
message_format = "markdown"
```

#### Embed 卡片

适合结构化信息展示：

```toml
message_format = "embed"
```

### 限制

- QQ Bot API 对消息发送有速率限制（频道约 5 条/秒，私信约 2 条/秒）
- 公域机器人（非私域）在频道中发送消息需通过审核
- 群消息仅在用户主动 @机器人 后机器人才能回复（被动回复模式）
- 群消息的被动回复有效期为 5 分钟，超时后无法回复
- 单条消息最大长度受 QQ API 限制
- 沙箱环境仅对配置的测试频道生效

### 故障排除

**机器人无响应**

1. 检查 `app_id`、`token` 和 `app_secret` 是否正确
2. 确认 `intents` 中包含了需要的事件类型
3. 运行 `prx channel doctor qq` 查看诊断信息
4. 检查网络连接是否正常（QQ API 需要访问 `api.sgroup.qq.com`）

**频道中不回复**

- 如果启用了 `mention_only = true`，需要在消息中 @机器人
- 公域机器人检查是否已通过消息审核
- 确认机器人已被添加到目标频道

**群聊中不回复**

- QQ 群消息为被动回复模式，用户必须先 @机器人
- 检查 `intents` 中是否包含 `"group_messages"`
- 确认机器人已被添加到目标 QQ 群

**沙箱模式问题**

- 设置 `sandbox = true` 后，仅在沙箱配置中添加的频道内可用
- 正式环境需设置 `sandbox = false` 并完成审核

### 相关文档

- [消息渠道概览](/zh/prx/channels/)
- [钉钉](#dingtalk)
- [飞书 / Lark](#lark)
- [配对认证](/zh/prx/security/policy-engine#pairing)
- [完整配置参考](/zh/prx/config/reference)

---

## LINQ 自定义集成 {#linq}

> 通过 LINQ Partner API 将 PRX 接入自定义短信/消息通道，支持 Webhook 签名验证和消息路由。

### 前置条件

- LINQ Partner API 账号和 API Token
- 一个可用的电话号码（E.164 格式）
- PRX 守护进程已运行

### 快速配置

#### 1. 获取凭证

1. 注册 LINQ Partner 账号
2. 获取 API Token（Bearer 认证）
3. 配置用于发送消息的电话号码

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.linq]
api_token = "your-linq-api-token"
from_phone = "+1234567890"
signing_secret = "your-signing-secret"
allowed_senders = ["+0987654321"]
mention_only = false
```

#### 3. 验证

```bash
prx channel doctor linq
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `api_token` | String | 必填 | LINQ Partner API Token（Bearer 认证） |
| `from_phone` | String | 必填 | 发送消息使用的电话号码（E.164 格式） |
| `signing_secret` | String? | `null` | Webhook 签名验证密钥 |
| `allowed_senders` | Vec\<String\> | `[]` | 允许的发送者号码列表，`"*"` 允许全部 |
| `mention_only` | bool | `false` | 在群聊中是否只响应 @提及 |

### 功能特性

- **SMS/MMS 集成** — 通过 LINQ API 发送和接收短信
- **Webhook 安全** — 通过签名密钥验证入站 Webhook 请求
- **电话号码路由** — 支持多号码配置和发送者过滤

### 限制

- LINQ 服务可用区域有限
- SMS 消息长度限制为 160 字符（超长会分割为多条）
- MMS 附件大小受运营商限制

### 故障排除

**消息发送失败**

1. 确认 `api_token` 有效
2. 检查 `from_phone` 是否为已验证的号码
3. 确认目标号码格式正确（E.164）

**Webhook 收不到消息**

- 确认 Webhook URL 已在 LINQ 控制台中配置
- 检查 `signing_secret` 是否与 LINQ 配置一致

---

## Matrix 端到端加密 {#matrix}

> 通过 Matrix 协议将 PRX 接入去中心化的通讯网络，支持端到端加密和自托管 Homeserver。

### 前置条件

- 一个 Matrix 账号（可在 [matrix.org](https://matrix.org/) 注册或自建 Homeserver）
- Bot 账号的 Access Token
- PRX 守护进程已运行

### 快速配置

#### 1. 获取 Access Token

使用 `curl` 登录获取 Token：

```bash
curl -X POST "https://matrix.org/_matrix/client/r0/login" \
  -H "Content-Type: application/json" \
  -d '{"type":"m.login.password","user":"@bot:matrix.org","password":"your-password"}'
```

从返回的 JSON 中获取 `access_token`。

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.matrix]
homeserver = "https://matrix.org"
access_token = "syt_xxxxxxxxxxxx"
user_id = "@prx-bot:matrix.org"
device_id = "PRXDEVICE"
room_id = "!abc123def:matrix.org"
allowed_users = ["@yourname:matrix.org"]
mention_only = false
```

#### 3. 验证

```bash
prx channel doctor matrix
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `homeserver` | String | 必填 | Matrix Homeserver URL |
| `access_token` | String | 必填 | Bot 账号的 Access Token |
| `user_id` | String? | `null` | Bot 的 Matrix 用户 ID（如 `@bot:matrix.org`） |
| `device_id` | String? | `null` | 设备 ID（用于加密密钥管理） |
| `room_id` | String | 必填 | 监听的房间 ID |
| `allowed_users` | Vec\<String\> | `[]`（拒绝全部） | 允许的 Matrix 用户 ID 列表 |
| `mention_only` | bool | `false` | 在房间中是否只响应 @提及 |

### 功能特性

- **去中心化** — Matrix 是开放协议，支持联邦制自建 Homeserver
- **端到端加密** — 支持 Matrix 的 Megolm 端到端加密
- **自托管** — 可搭配 Synapse/Dendrite 等自建 Homeserver 使用
- **跨平台桥接** — Matrix 社区提供丰富的桥接（Telegram、Discord、IRC 等）

### 限制

- 单个配置仅支持监听一个房间
- 端到端加密需要正确管理 `device_id` 和密钥
- Access Token 长期有效但无自动刷新机制

### 故障排除

**无法连接 Homeserver**

1. 确认 `homeserver` URL 可达
2. 检查 `access_token` 是否有效（可能已过期或被撤销）
3. 确认网络连接正常

**加密消息无法读取**

- 确认 `device_id` 在所有会话中一致
- 如果加密密钥丢失，需要在房间中重新验证设备

---

## 邮件 (IMAP + SMTP) {#email}

> 通过 IMAP IDLE 实时监听收件箱，通过 SMTP 自动回复邮件，将 PRX 接入任何标准邮件服务。

### 前置条件

- 一个支持 IMAP 和 SMTP 的邮箱账号
- 邮箱的应用专用密码（如果启用了两步验证）
- PRX 守护进程已运行

### 快速配置

#### 1. 获取凭证

以 Gmail 为例：
1. 启用两步验证
2. 在 [Google 账号安全设置](https://myaccount.google.com/apppasswords) 中生成应用专用密码
3. IMAP 服务器：`imap.gmail.com:993`，SMTP 服务器：`smtp.gmail.com:465`

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.email]
imap_host = "imap.gmail.com"
imap_port = 993
imap_folder = "INBOX"
smtp_host = "smtp.gmail.com"
smtp_port = 465
smtp_tls = true
username = "your-email@gmail.com"
password = "your-app-password"
from_address = "your-email@gmail.com"
idle_timeout_secs = 1740
allowed_senders = ["friend@example.com", "*@company.com"]
```

#### 3. 验证

```bash
prx channel doctor email
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `imap_host` | String | 必填 | IMAP 服务器地址 |
| `imap_port` | u16 | `993` | IMAP 端口（993 为 TLS） |
| `imap_folder` | String | `"INBOX"` | 监听的邮件文件夹 |
| `smtp_host` | String | 必填 | SMTP 服务器地址 |
| `smtp_port` | u16 | `465` | SMTP 端口（465 为 TLS，587 为 STARTTLS） |
| `smtp_tls` | bool | `true` | SMTP 是否使用 TLS 加密 |
| `username` | String | 必填 | 邮箱登录用户名 |
| `password` | String | 必填 | 邮箱密码或应用专用密码 |
| `from_address` | String | 必填 | 发件人地址 |
| `idle_timeout_secs` | u64 | `1740`（29 分钟） | IMAP IDLE 超时时间（RFC 2177 建议 29 分钟重连） |
| `allowed_senders` | Vec\<String\> | `[]`（拒绝全部） | 允许的发件人地址/域名（`"*"` 允许全部） |

### 功能特性

- **IMAP IDLE** — 利用 IMAP IDLE 命令实时接收新邮件，无需轮询
- **TLS 加密** — IMAP 和 SMTP 均支持 TLS 加密连接
- **域名过滤** — 支持通过域名通配符（如 `*@company.com`）过滤发件人
- **自动重连** — IDLE 连接超时后自动重新建立

### 限制

- 不支持 HTML 富文本回复（纯文本响应）
- 大量邮件可能导致处理延迟
- 部分邮件服务提供商对 IMAP IDLE 的支持不完善
- 密码以明文存储在配置文件中，建议使用环境变量

### 故障排除

**IMAP 连接失败**

1. 确认 IMAP 服务已启用（部分邮件服务默认关闭）
2. 检查是否需要使用应用专用密码
3. 确认 `imap_host` 和 `imap_port` 正确

**邮件发送失败**

- 检查 SMTP 配置（`smtp_host`、`smtp_port`、`smtp_tls`）
- 确认 `from_address` 与登录账号匹配
- 部分服务提供商要求发件人与登录用户一致

**IDLE 频繁断开**

- 调整 `idle_timeout_secs` 值（RFC 2177 建议不超过 29 分钟）
- 检查网络连接稳定性

---

## IRC {#irc}

> 通过 IRC 协议将 PRX 接入任何 IRC 服务器，支持 TLS 加密、NickServ 认证和 SASL 认证。

### 前置条件

- 一个 IRC 服务器（如 Libera.Chat、OFTC 等）
- Bot 的昵称和（可选的）认证凭证
- PRX 守护进程已运行

### 快速配置

#### 1. 选择 IRC 网络

常见的公共 IRC 网络：

| 网络 | 服务器 | TLS 端口 |
|------|--------|----------|
| Libera.Chat | `irc.libera.chat` | `6697` |
| OFTC | `irc.oftc.net` | `6697` |
| Rizon | `irc.rizon.net` | `6697` |

#### 2. 编辑配置

在 `~/.config/prx/config.toml` 中添加：

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
username = "prx"
channels = ["#my-channel"]
allowed_users = ["your_nick"]
mention_only = true
nickserv_password = "your-nickserv-password"
verify_tls = true
```

#### 3. 验证

```bash
prx channel doctor irc
```

### 配置参考

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `server` | String | 必填 | IRC 服务器地址 |
| `port` | u16 | `6697` | 服务器端口（6697 为 TLS） |
| `nickname` | String | 必填 | Bot 昵称 |
| `username` | String? | `null` | 用户名（默认使用昵称） |
| `channels` | Vec\<String\> | `[]` | 连接后自动加入的频道列表 |
| `allowed_users` | Vec\<String\> | `[]` | 允许的昵称列表（大小写不敏感），`"*"` 允许全部 |
| `mention_only` | bool | `false` | 在频道中是否只响应包含 Bot 昵称的消息 |
| `server_password` | String? | `null` | 服务器密码（用于 ZNC 等 Bouncer） |
| `nickserv_password` | String? | `null` | NickServ IDENTIFY 密码 |
| `sasl_password` | String? | `null` | SASL PLAIN 认证密码（IRCv3） |
| `verify_tls` | bool? | `true` | 是否验证 TLS 证书 |

### 功能特性

- **TLS 加密** — 默认使用 TLS 端口（6697）加密连接
- **多种认证** — 支持 NickServ、SASL PLAIN 和服务器密码
- **多频道** — 可同时加入和监听多个频道
- **Bouncer 兼容** — 支持 ZNC 等 IRC Bouncer

### 限制

- IRC 消息长度限制为 512 字节（含协议头），超长响应会自动分割
- 无原生媒体消息支持
- 昵称冲突时需要自行处理（如使用 NickServ GHOST）
- 无消息历史记录（IRC 协议本身不持久化消息）

### 故障排除

**无法连接服务器**

1. 确认 `server` 和 `port` 正确
2. 如果使用自签名证书，设置 `verify_tls = false`
3. 检查防火墙是否允许出站连接到 6697 端口

**昵称已被占用**

- 配置 NickServ 密码，连接后自动 IDENTIFY 并 GHOST 占用者
- 或选择一个不常见的昵称
