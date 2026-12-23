---
title: 网页、媒体与外部集成
---

# 网页、媒体与外部集成

---

## 浏览器工具 {#browser}

浏览器工具为 PRX Agent 提供网页自动化能力，包括页面导航、表单填写、元素点击、内容提取和截图。PRX 的浏览器实现采用可插拔后端架构，支持三种不同的自动化引擎，适应从轻量级页面交互到完整的 computer-use 场景。

浏览器工具包含 `browser`（全功能自动化）、`browser_open`（简单 URL 打开）、`screenshot`（屏幕截图）、`image`（图像处理）和 `image_info`（图像元数据提取）五个工具。其中 `browser` 和 `browser_open` 需要显式启用，而 `screenshot`、`image` 和 `image_info` 在 `all_tools()` 模式下始终可用。

所有浏览器操作都受域名白名单限制——Agent 只能访问配置中明确允许的域名，防止访问不安全的网站或泄露内部网络信息。

### 配置

在 `config.toml` 中启用和配置浏览器工具：

```toml
[browser]
enabled = true

# 可插拔后端选择
backend = "agent_browser"   # "agent_browser" | "rust_native" | "computer_use"

# 域名白名单（必填）
allowed_domains = [
    "github.com",
    "stackoverflow.com",
    "docs.rs",
    "*.sylvode.org",
    "*.wikipedia.org"
]

# 浏览器行为配置
headless = true             # 无头模式
timeout_secs = 30           # 页面加载超时
viewport_width = 1280       # 视口宽度
viewport_height = 720       # 视口高度
user_agent = "PRX-Agent/1.0"

# 截图配置
screenshot_format = "png"   # "png" | "jpeg" | "webp"
screenshot_quality = 80     # JPEG/WebP 质量（1-100）
max_screenshot_size = 5242880  # 最大截图文件大小（5MB）
```

#### 后端特定配置

```toml
# agent-browser CLI 后端
[browser.agent_browser]
binary_path = "/usr/local/bin/agent-browser"
extra_args = ["--disable-gpu"]

# Rust 原生后端
[browser.rust_native]
chromium_path = "/usr/bin/chromium"

# computer-use 边车后端
[browser.computer_use]
sidecar_url = "http://localhost:8080"
```

### 使用方法

#### browser — 全功能自动化

`browser` 工具支持多种操作类型：

```json
{
  "tool": "browser",
  "arguments": {
    "action": "navigate",
    "url": "https://github.com/sylvode/prx"
  }
}
```

支持的操作：

```json
// 导航到 URL
{"action": "navigate", "url": "https://github.com"}

// 点击元素
{"action": "click", "selector": "#submit-button"}

// 填写表单
{"action": "fill", "selector": "#search-input", "value": "PRX agent"}

// 提取页面文本
{"action": "extract_text", "selector": "article.main-content"}

// 获取页面截图
{"action": "screenshot"}

// 执行 JavaScript
{"action": "evaluate", "script": "document.title"}

// 等待元素出现
{"action": "wait_for", "selector": ".results-loaded", "timeout": 10}
```

#### browser_open — 简单打开 URL

```json
{
  "tool": "browser_open",
  "arguments": {
    "url": "https://docs.rs/tokio"
  }
}
```

#### screenshot — 屏幕截图

```json
{
  "tool": "screenshot",
  "arguments": {
    "target": "screen",
    "format": "png"
  }
}
```

#### image — 图像处理

```json
{
  "tool": "image",
  "arguments": {
    "action": "resize",
    "path": "/tmp/screenshot.png",
    "width": 800,
    "height": 600
  }
}
```

#### image_info — 图像元数据

```json
{
  "tool": "image_info",
  "arguments": {
    "path": "/tmp/photo.jpg"
  }
}
```

### 参数

#### browser 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `action` | string | 是 | 操作类型：`navigate`、`click`、`fill`、`extract_text`、`screenshot`、`evaluate`、`wait_for` |
| `url` | string | 条件 | 目标 URL（`navigate` 操作必填） |
| `selector` | string | 条件 | CSS 选择器（`click`、`fill`、`extract_text`、`wait_for` 操作必填） |
| `value` | string | 条件 | 输入值（`fill` 操作必填） |
| `script` | string | 条件 | JavaScript 代码（`evaluate` 操作必填） |
| `timeout` | integer | 否 | 操作超时秒数（默认 30） |

#### browser_open 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `url` | string | 是 | 要打开的 URL（必须在 `allowed_domains` 中） |

#### screenshot 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `target` | string | 否 | `"screen"` | 截图目标：`screen`（全屏）或 `window`（当前窗口） |
| `format` | string | 否 | `"png"` | 图片格式 |
| `path` | string | 否 | 自动生成 | 保存路径 |

#### image 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `action` | string | 是 | 操作：`resize`、`crop`、`convert` |
| `path` | string | 是 | 源图像路径 |
| `width` | integer | 条件 | 目标宽度（`resize` 必填） |
| `height` | integer | 条件 | 目标高度（`resize` 必填） |
| `format` | string | 条件 | 目标格式（`convert` 必填） |

#### image_info 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `path` | string | 是 | 图像文件路径 |

### 可插拔后端

PRX 的浏览器工具支持三种自动化后端：

| 后端 | 说明 | 适用场景 |
|------|------|----------|
| `agent_browser` | 通过 agent-browser CLI 工具驱动浏览器 | 生产环境，功能最全 |
| `rust_native` | 纯 Rust 实现的 CDP（Chrome DevTools Protocol）客户端 | 轻量部署，无额外依赖 |
| `computer_use` | 通过边车服务实现 OS 级操作 | 需要鼠标/键盘模拟的场景 |

#### agent_browser 后端

最推荐的后端。通过独立的 `agent-browser` CLI 进程与 Chromium 交互，支持：

- 多标签页管理
- Cookie 和会话持久化
- 网络请求拦截
- 完整的 DOM 操作

#### rust_native 后端

纯 Rust 实现，直接通过 CDP 协议与 Chromium 通信。优势是零额外依赖，劣势是功能集相对有限。

#### computer_use 后端

通过边车（sidecar）服务实现操作系统级的浏览器控制，包括鼠标移动、键盘输入、屏幕识别等。适用于需要模拟真实用户操作的复杂场景。

### 安全性

#### 域名白名单

浏览器工具的核心安全机制是域名白名单。所有导航请求都会检查目标 URL 是否在 `allowed_domains` 列表中：

```toml
[browser]
allowed_domains = ["github.com", "*.example.com"]
```

- 不在白名单中的域名会被立即拒绝
- 支持通配符匹配（`*.example.com` 匹配所有子域名）
- 重定向也受白名单限制——如果重定向目标不在白名单中，请求会被中止

#### 无头模式

生产环境强烈建议使用无头模式（`headless = true`），避免：

- 视觉信息泄露
- 用户交互干扰
- 减少攻击面

#### JavaScript 执行限制

`evaluate` 操作允许执行任意 JavaScript，这是一个高权限功能。建议：

```toml
[security.tool_policy.tools]
browser = "supervised"   # 对浏览器操作启用监督
```

#### 资源限制

浏览器操作可能消耗大量资源。通过以下配置限制：

- `timeout_secs` — 防止长时间运行的页面加载
- `max_screenshot_size` — 限制截图文件大小
- `[security.resources]` — 全局内存和 CPU 限制

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [网页搜索](#web-search) — DuckDuckGo 和 Brave Search 集成
- [HTTP 请求](#http-request) — 直接 API 调用
- [安全策略](/zh/prx/security/policy-engine) — 工具策略管道详解

---

## 网页搜索 {#web-search}

`web_search_tool` 为 PRX Agent 提供网页搜索能力。当 Agent 需要查找最新信息、验证事实或获取外部知识时，它可以通过此工具搜索互联网并获取结构化的搜索结果。

PRX 支持两种搜索引擎后端：DuckDuckGo（免费，无需 API 密钥）和 Brave Search（需要 API 密钥，结果质量更高）。搜索工具还可以与 `web_fetch` 工具配合使用——先搜索获取相关 URL，再通过 web_fetch 提取页面的详细内容。

搜索工具需要在配置中显式启用（`web_search.enabled = true`）。为了安全性，搜索结果仅返回标题、摘要和 URL，不会自动加载页面内容。

### 配置

在 `config.toml` 中启用和配置网页搜索：

```toml
[web_search]
enabled = true

# 搜索引擎后端
provider = "duckduckgo"      # "duckduckgo"（免费）或 "brave"（需 API 密钥）

# Brave Search 配置（仅 provider = "brave" 时需要）
# brave_api_key = "BSA_xxxxxxxxxxxxxxxxxxxxxxxx"

# 搜索行为
max_results = 5              # 每次搜索返回的最大结果数
timeout_secs = 10            # 搜索请求超时
safe_search = true           # 安全搜索过滤
language = "zh-CN"           # 搜索语言偏好

# 网页获取（可选，配合搜索使用）
fetch_enabled = true         # 启用 web_fetch 工具
fetch_max_chars = 50000      # 获取页面内容的最大字符数
fetch_timeout_secs = 15      # 页面获取超时
```

#### DuckDuckGo vs Brave Search

| 特性 | DuckDuckGo | Brave Search |
|------|-----------|--------------|
| 价格 | 免费 | 免费层 2000 次/月，付费计划可选 |
| API 密钥 | 不需要 | 需要 |
| 结果质量 | 良好 | 优秀 |
| 搜索速度 | 快 | 较快 |
| 隐私 | 强（不追踪） | 强（独立索引） |
| 语言支持 | 广泛 | 广泛 |
| API 限制 | 有频率限制 | 按计划限制 |
| 推荐场景 | 日常使用、零配置部署 | 高质量搜索需求、生产环境 |

### 使用方法

#### web_search_tool — 搜索网页

```json
{
  "tool": "web_search_tool",
  "arguments": {
    "query": "Rust async runtime comparison 2024",
    "num_results": 5
  }
}
```

搜索结果的返回格式：

```json
{
  "results": [
    {
      "title": "Comparing Rust async runtimes: Tokio vs async-std vs smol",
      "url": "https://example.com/article",
      "snippet": "A comprehensive comparison of the three major Rust async runtimes..."
    },
    {
      "title": "Which async runtime should you use in 2024?",
      "url": "https://blog.example.com/post",
      "snippet": "Tokio remains the most popular choice, but alternatives..."
    }
  ]
}
```

#### web_fetch — 获取页面内容

配合 `web_search_tool` 使用，获取搜索结果页面的详细内容：

```json
{
  "tool": "web_fetch",
  "arguments": {
    "url": "https://example.com/article"
  }
}
```

**注意**：`web_fetch` 需要满足以下条件才能使用：

1. `web_search.fetch_enabled = true`
2. 目标 URL 的域名在 `browser.allowed_domains` 中

#### 典型工作流

```
用户: 查一下 Tokio 最新版本有什么新特性

Agent:
1. [调用 web_search_tool: "Tokio latest release features 2024"]
   → 获取搜索结果列表

2. [调用 web_fetch: "https://tokio.rs/blog/latest-release"]
   → 提取页面详细内容

3. 根据搜索结果和页面内容总结回答
```

### 参数

#### web_search_tool 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `query` | string | 是 | — | 搜索查询字符串 |
| `num_results` | integer | 否 | 配置值 | 返回结果数量（覆盖 `max_results` 配置） |
| `language` | string | 否 | 配置值 | 搜索语言偏好（如 `zh-CN`、`en-US`） |
| `region` | string | 否 | — | 搜索区域限制 |

#### web_fetch 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `url` | string | 是 | — | 要获取内容的页面 URL |
| `selector` | string | 否 | — | CSS 选择器，仅提取匹配元素的内容 |
| `max_chars` | integer | 否 | 配置值 | 返回内容的最大字符数 |

### Brave Search API 密钥获取

1. 访问 [Brave Search API](https://brave.com/search/api/) 注册账户
2. 创建 API 密钥
3. 在 `config.toml` 中配置：

```toml
[web_search]
provider = "brave"
brave_api_key = "BSA_xxxxxxxxxxxxxxxxxxxxxxxx"
```

或通过环境变量：

```bash
export PRX_WEB_SEARCH_BRAVE_API_KEY="BSA_xxxxxxxxxxxxxxxxxxxxxxxx"
```

### 安全性

#### 搜索查询审计

所有搜索查询都记录在审计日志中，方便事后审查 Agent 的信息获取行为：

```
[2024-01-15T10:30:45Z] tool=web_search_tool query="Rust security vulnerabilities" results=5
[2024-01-15T10:30:47Z] tool=web_fetch url="https://rustsec.org/advisories" status=success chars=12345
```

#### web_fetch 域名限制

`web_fetch` 工具复用 `browser.allowed_domains` 的域名白名单：

```toml
[browser]
allowed_domains = ["github.com", "docs.rs", "crates.io", "*.rust-lang.org"]
```

只有白名单中的域名才能通过 `web_fetch` 获取内容。这防止了：

- Agent 访问内部网络（SSRF 攻击）
- Agent 访问恶意网站
- 数据泄露到未授权的域名

#### 安全搜索

启用 `safe_search = true` 可以过滤不安全的搜索结果，适用于需要内容过滤的部署环境。

#### 信息泄露防护

搜索查询可能无意中泄露敏感信息。建议：

- 使用 `supervised` 模式审查搜索查询
- 监控审计日志中的敏感词汇
- 对包含内部项目名称或机密信息的查询设置告警

```toml
[security.tool_policy.tools]
web_search_tool = "supervised"  # 高安全环境下监督搜索
web_fetch = "allow"
```

#### 速率限制

PRX 内置搜索请求的速率限制，防止因频繁搜索而触发搜索引擎的封禁：

- DuckDuckGo：自动检测和退避
- Brave Search：遵守 API 配额，超额时返回友好错误

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [浏览器工具](#browser) — 全功能浏览器自动化
- [HTTP 请求](#http-request) — 直接 API 调用
- [安全策略](/zh/prx/security/policy-engine) — 工具策略管道详解

---

## HTTP 请求工具 {#http-request}

`http_request` 工具允许 PRX Agent 向外部 API 发起 HTTP 请求。与浏览器工具不同，HTTP 请求工具用于结构化的 API 调用——发送 JSON 数据、获取 API 响应、与 RESTful 服务交互。

该工具采用"默认拒绝"（deny-by-default）安全策略：只有在 `allowed_domains` 中明确列出的域名才可以访问。这种设计从根本上杜绝了 SSRF（Server-Side Request Forgery）攻击的风险。Agent 无法访问任何未经授权的外部服务或内部网络地址。

HTTP 请求工具支持所有常用的 HTTP 方法（GET、POST、PUT、DELETE、PATCH），可以设置自定义请求头和请求体，并对响应大小和超时时间进行限制。

### 配置

在 `config.toml` 中启用和配置 HTTP 请求工具：

```toml
[http_request]
enabled = true

# 域名白名单（必填，空列表等同于禁用）
allowed_domains = [
    "api.github.com",
    "api.openai.com",
    "api.anthropic.com",
    "*.example.com",
    "jsonplaceholder.typicode.com"
]

# 请求限制
max_response_size = 1048576   # 最大响应大小（字节），默认 1MB
timeout_secs = 30             # 请求超时（秒）
max_redirects = 5             # 最大重定向次数

# 默认请求头
[http_request.default_headers]
User-Agent = "PRX-Agent/1.0"
Accept = "application/json"
```

#### 带认证的 API 配置

```toml
[http_request]
enabled = true
allowed_domains = ["api.github.com"]

# 为特定域名配置认证头
[http_request.domain_headers."api.github.com"]
Authorization = "Bearer ghp_xxxxxxxxxxxx"
Accept = "application/vnd.github.v3+json"

[http_request.domain_headers."api.openai.com"]
Authorization = "Bearer sk-xxxxxxxxxxxx"
```

### 使用方法

#### GET 请求

```json
{
  "tool": "http_request",
  "arguments": {
    "method": "GET",
    "url": "https://api.github.com/repos/sylvode/prx",
    "headers": {
      "Accept": "application/vnd.github.v3+json"
    }
  }
}
```

#### POST 请求

```json
{
  "tool": "http_request",
  "arguments": {
    "method": "POST",
    "url": "https://api.example.com/data",
    "headers": {
      "Content-Type": "application/json"
    },
    "body": "{\"name\": \"test\", \"value\": 42}"
  }
}
```

#### 带查询参数的请求

```json
{
  "tool": "http_request",
  "arguments": {
    "method": "GET",
    "url": "https://api.github.com/search/repositories?q=rust+async&sort=stars&per_page=5"
  }
}
```

#### 典型交互场景

```
用户: 查看 PRX 仓库的最新 release

Agent:
1. [调用 http_request: GET https://api.github.com/repos/sylvode/prx/releases/latest]
2. 解析响应 JSON
3. 最新版本是 v1.2.0，发布于 2024-01-10...
```

### 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `method` | string | 否 | `"GET"` | HTTP 方法：`GET`、`POST`、`PUT`、`DELETE`、`PATCH`、`HEAD`、`OPTIONS` |
| `url` | string | 是 | — | 请求 URL（域名必须在白名单中） |
| `headers` | object | 否 | `{}` | 自定义请求头（键值对） |
| `body` | string | 否 | — | 请求体（POST/PUT/PATCH 使用） |
| `timeout` | integer | 否 | 配置值 | 此次请求的超时秒数（覆盖全局配置） |
| `follow_redirects` | boolean | 否 | `true` | 是否跟随重定向 |

#### 响应格式

工具返回结构化的响应信息：

```json
{
  "status": 200,
  "headers": {
    "content-type": "application/json",
    "x-ratelimit-remaining": "59"
  },
  "body": "{\"name\": \"prx\", \"full_name\": \"sylvode/prx\", ...}",
  "elapsed_ms": 245
}
```

### 域名白名单

#### 匹配规则

域名白名单支持精确匹配和通配符匹配：

| 模式 | 匹配 | 不匹配 |
|------|------|--------|
| `api.github.com` | `api.github.com` | `github.com`、`raw.github.com` |
| `*.github.com` | `api.github.com`、`raw.github.com` | `github.com` |
| `*.example.com` | `api.example.com`、`sub.api.example.com` | `example.com` |

#### 常用 API 域名

```toml
# AI/LLM 提供商
allowed_domains = [
    "api.openai.com",
    "api.anthropic.com",
    "generativelanguage.googleapis.com",
]

# 开发工具
allowed_domains = [
    "api.github.com",
    "gitlab.com",
    "registry.npmjs.org",
    "crates.io",
]

# 通用服务
allowed_domains = [
    "jsonplaceholder.typicode.com",   # 测试 API
    "httpbin.org",                     # HTTP 测试
]
```

### 安全性

#### 默认拒绝策略

HTTP 请求工具的核心安全原则是"默认拒绝"：

- **空白名单 = 完全禁用** — 如果 `allowed_domains` 为空或未配置，所有请求都会被拒绝
- **内网地址拦截** — 私有 IP 地址（`10.x.x.x`、`172.16-31.x.x`、`192.168.x.x`）和 localhost 被默认拦截
- **重定向检查** — 重定向目标 URL 也必须在白名单中，防止通过合法域名跳转到未授权地址

#### SSRF 防护

HTTP 请求工具采用多层 SSRF 防护：

1. **域名白名单** — 源头控制，仅允许授权域名
2. **IP 地址检查** — DNS 解析后检查目标 IP 是否为内网地址
3. **重定向跟踪** — 每次重定向都检查域名和 IP
4. **端口限制** — 默认仅允许 80 和 443 端口

#### 凭据保护

通过 `domain_headers` 配置的认证信息不会暴露给 Agent：

```toml
# Agent 看不到此认证头的值
[http_request.domain_headers."api.github.com"]
Authorization = "Bearer ghp_xxxxxxxxxxxx"
```

Agent 只知道可以访问 `api.github.com`，但无法获取具体的认证凭据。凭据由 PRX 运行时自动注入到请求中。

#### 响应大小限制

`max_response_size` 防止因超大响应导致的内存耗尽：

```toml
[http_request]
max_response_size = 1048576   # 1MB
```

超过限制的响应会被截断，Agent 会收到截断提示。

#### 速率限制建议

虽然 PRX 不内置 HTTP 请求的速率限制，但建议：

- 配合 Agent 的 `max_iterations` 限制总请求次数
- 监控审计日志中的请求频率
- 使用工具策略的 `supervised` 模式审查高频请求

```toml
[security.tool_policy.tools]
http_request = "supervised"   # 每次 API 调用需审批
```

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [网页搜索](#web-search) — DuckDuckGo 和 Brave Search 集成
- [浏览器工具](#browser) — 全功能浏览器自动化
- [安全策略](/zh/prx/security/policy-engine) — 工具策略管道详解
- [配置参考](/zh/prx/config/reference) — 完整 config.toml 参考

---

## 消息发送 {#messaging}

PRX 的消息工具使 Agent 能够通过各种通信渠道发送消息。`message_send` 是高层抽象工具，自动路由到当前活跃的通信渠道（Telegram、Discord、WhatsApp、iMessage 等）；`gateway` 是底层工具，直接通过 Axum HTTP/WebSocket 网关发送原始消息。

消息工具是 PRX 作为个人 AI 助手的核心能力之一。Agent 不仅能在对话中回复用户，还能主动发送通知、定期报告、提醒和告警。结合定时任务工具，Agent 可以实现"每天早上发送天气预报"、"代码构建失败时发送告警"等自动化消息场景。

`message_send` 在渠道活跃时自动注册，`gateway` 在 `all_tools()` 模式下始终可用。

### 配置

消息工具的行为由渠道配置决定。以下是常见渠道的配置示例：

```toml
# Telegram 渠道
[channels_config.telegram]
enabled = true
bot_token = "123456:ABC-DEF..."
allowed_chat_ids = [12345678, -1001234567890]

# Discord 渠道
[channels_config.discord]
enabled = true
bot_token = "MTIzNDU2..."
guild_id = "123456789"

# 网关配置
[gateway]
host = "0.0.0.0"
port = 3120
websocket_enabled = true
cors_origins = ["http://localhost:3000"]
```

工具策略控制：

```toml
[security.tool_policy.tools]
message_send = "allow"     # 允许消息发送
gateway = "supervised"     # 底层网关操作需审批
```

### 使用方法

#### message_send — 发送消息

发送文本消息到当前渠道：

```json
{
  "tool": "message_send",
  "arguments": {
    "content": "构建完成！所有测试通过，共 142 个测试用例。",
    "type": "text"
  }
}
```

发送到指定渠道和接收者：

```json
{
  "tool": "message_send",
  "arguments": {
    "content": "紧急：服务器 CPU 使用率超过 90%",
    "channel": "telegram",
    "recipient": "12345678",
    "type": "text"
  }
}
```

发送媒体消息：

```json
{
  "tool": "message_send",
  "arguments": {
    "type": "media",
    "media_path": "/tmp/screenshot.png",
    "caption": "当前系统监控截图"
  }
}
```

发送语音消息：

```json
{
  "tool": "message_send",
  "arguments": {
    "type": "voice",
    "content": "今天天气晴朗，最高温度 25 度。",
    "voice_provider": "tts"
  }
}
```

#### gateway — 底层网关访问

通过 HTTP 网关发送原始消息：

```json
{
  "tool": "gateway",
  "arguments": {
    "action": "send",
    "method": "POST",
    "path": "/api/messages",
    "body": {
      "channel": "telegram",
      "chat_id": "12345678",
      "text": "来自 Agent 的消息",
      "parse_mode": "Markdown"
    }
  }
}
```

通过 WebSocket 推送：

```json
{
  "tool": "gateway",
  "arguments": {
    "action": "ws_send",
    "topic": "notifications",
    "data": {
      "type": "alert",
      "message": "磁盘空间不足",
      "level": "warning"
    }
  }
}
```

### 参数

#### message_send 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `content` | string | 条件 | — | 消息内容（`text` 和 `voice` 类型必填） |
| `type` | string | 否 | `"text"` | 消息类型：`text`、`media`、`voice` |
| `channel` | string | 否 | 当前渠道 | 目标渠道名称（如 `telegram`、`discord`） |
| `recipient` | string | 否 | 当前对话 | 接收者 ID |
| `media_path` | string | 条件 | — | 媒体文件路径（`media` 类型必填） |
| `caption` | string | 否 | — | 媒体附件的说明文字 |
| `parse_mode` | string | 否 | — | 文本解析模式（`Markdown`、`HTML`） |
| `voice_provider` | string | 否 | `"tts"` | 语音合成提供商 |

#### gateway 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `action` | string | 是 | 操作类型：`send`（HTTP）、`ws_send`（WebSocket） |
| `method` | string | 条件 | HTTP 方法（`send` 操作必填） |
| `path` | string | 条件 | API 路径（`send` 操作必填） |
| `body` | object | 否 | 请求体 |
| `topic` | string | 条件 | WebSocket 主题（`ws_send` 操作必填） |
| `data` | object | 条件 | WebSocket 数据（`ws_send` 操作必填） |

### 消息路由

`message_send` 的自动路由逻辑：

```
message_send 调用
  │
  ├─ 指定了 channel？
  │     是 → 路由到指定渠道
  │     否 → 使用当前活跃渠道
  │
  ├─ 指定了 recipient？
  │     是 → 发送到指定接收者
  │     否 → 发送到当前对话
  │
  └─ 根据 type 选择发送方式
        text  → 纯文本消息
        media → 文件/图片附件
        voice → TTS 转语音后发送
```

#### 支持的渠道

| 渠道 | 标识 | 消息类型 |
|------|------|----------|
| Telegram | `telegram` | text、media、voice |
| Discord | `discord` | text、media |
| WhatsApp | `whatsapp` | text、media |
| WhatsApp Web | `whatsapp_web` | text、media |
| iMessage | `imessage` | text、media |
| Signal | `signal` | text、media |
| Matrix | `matrix` | text、media |
| Email | `email` | text（HTML）、media（附件） |
| CLI | `cli` | text |
| Lark | `lark` | text、media |
| DingTalk | `dingtalk` | text、media |

### 安全性

#### 消息发送控制

消息发送可能泄露 Agent 处理的信息。安全建议：

| 风险 | 说明 | 缓解措施 |
|------|------|----------|
| 信息泄露 | Agent 可能将敏感信息发送到不当渠道 | 限制可用渠道和接收者 |
| 垃圾消息 | Agent 可能发送过多消息 | 速率限制 |
| 社会工程 | Agent 可能被诱导发送误导性消息 | 监督模式 |

#### 渠道权限

通过 `allowed_chat_ids`（Telegram）等渠道级配置限制消息接收者：

```toml
[channels_config.telegram]
allowed_chat_ids = [12345678]  # 仅允许向指定聊天发送
```

#### 网关安全

`gateway` 工具提供底层网关访问，安全风险更高。建议：

```toml
[security.tool_policy.tools]
gateway = "supervised"    # 底层操作需审批
```

网关支持 CORS 配置，限制 WebSocket 连接的来源：

```toml
[gateway]
cors_origins = ["http://localhost:3000"]
```

#### 语音消息安全

语音消息涉及 TTS（文字转语音）处理。PRX 自动处理 MP3 生成和 M4A 转换，但需注意：

- TTS 可能调用外部 API（如 OpenAI TTS）
- 生成的音频文件存储在临时目录
- 发送完成后自动清理临时文件

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [渠道概览](/zh/prx/channels/) — 所有支持的通信渠道
- [Telegram 渠道](/zh/prx/channels/messaging#telegram) — Telegram Bot 配置
- [Discord 渠道](/zh/prx/channels/messaging#discord) — Discord Bot 配置
- [网关概览](/zh/prx/gateway/) — HTTP/WebSocket 网关架构
- [WebSocket](/zh/prx/gateway/#websocket) — WebSocket 协议和消息格式

---

## 远程节点工具 {#nodes}

`nodes` 工具使 PRX Agent 能够与分布式部署中的远程节点进行通信和管理。在 PRX 的架构中，多个 PRX 实例可以组成一个节点网络——运行在不同设备（服务器、笔记本、树莓派等）上的 PRX 实例通过安全的点对点协议互相连接，形成一个协同的 Agent 网络。

通过 `nodes` 工具，主节点的 Agent 可以查询远程节点的状态、向远程节点发送任务、获取远程执行结果，以及管理节点的连接和配对。这使得 Agent 的能力可以跨设备延伸——例如在本地笔记本上向远程服务器发送编译任务，或从远程监控节点获取系统状态。

`nodes` 工具在 `all_tools()` 模式下始终可用。实际使用前需要完成节点配对（pairing）流程。

### 配置

在 `config.toml` 中配置节点通信：

```toml
[nodes]
enabled = true

# 本节点信息
node_id = "laptop-01"        # 本节点唯一标识
display_name = "工作笔记本"    # 显示名称
listen_port = 9090            # 监听端口

# 已配对的远程节点
[[nodes.peers]]
node_id = "server-01"
display_name = "构建服务器"
address = "192.168.1.100:9090"
public_key = "ed25519:base64encodedkey..."

[[nodes.peers]]
node_id = "monitor-01"
display_name = "监控节点"
address = "192.168.1.200:9090"
public_key = "ed25519:base64encodedkey..."

# 通信安全
[nodes.security]
encryption = "noise"          # Noise 协议加密
auth_method = "mutual_tls"    # 双向 TLS 认证
heartbeat_interval_secs = 30  # 心跳间隔
connection_timeout_secs = 10  # 连接超时
```

工具策略控制：

```toml
[security.tool_policy.tools]
nodes = "supervised"    # 远程操作建议监督
```

### 使用方法

#### 列出已连接节点

```json
{
  "tool": "nodes",
  "arguments": {
    "action": "list"
  }
}
```

返回：

```json
{
  "nodes": [
    {
      "node_id": "server-01",
      "display_name": "构建服务器",
      "status": "online",
      "last_seen": "2024-01-15T10:30:00Z",
      "latency_ms": 12,
      "capabilities": ["shell", "file_read", "file_write"]
    },
    {
      "node_id": "monitor-01",
      "display_name": "监控节点",
      "status": "offline",
      "last_seen": "2024-01-15T09:45:00Z"
    }
  ]
}
```

#### 查询节点状态

```json
{
  "tool": "nodes",
  "arguments": {
    "action": "status",
    "node_id": "server-01"
  }
}
```

返回：

```json
{
  "node_id": "server-01",
  "status": "online",
  "uptime": "3d 12h 45m",
  "system": {
    "os": "Linux 6.1",
    "cpu_usage": 23.5,
    "memory_usage": 45.2,
    "disk_usage": 67.8
  },
  "agent": {
    "version": "1.2.0",
    "active_sessions": 2,
    "tools_available": 42
  }
}
```

#### 向远程节点发送任务

```json
{
  "tool": "nodes",
  "arguments": {
    "action": "execute",
    "node_id": "server-01",
    "task": {
      "tool": "shell",
      "arguments": {
        "command": "cargo build --release"
      }
    },
    "timeout": 600
  }
}
```

#### 从远程节点获取文件

```json
{
  "tool": "nodes",
  "arguments": {
    "action": "fetch_file",
    "node_id": "server-01",
    "remote_path": "/home/user/project/target/release/app",
    "local_path": "/tmp/app"
  }
}
```

#### 向远程节点发送文件

```json
{
  "tool": "nodes",
  "arguments": {
    "action": "send_file",
    "node_id": "server-01",
    "local_path": "/home/user/config.toml",
    "remote_path": "/home/user/project/config.toml"
  }
}
```

#### 节点配对

```json
{
  "tool": "nodes",
  "arguments": {
    "action": "pair",
    "address": "192.168.1.100:9090",
    "pairing_code": "ABC-123-XYZ"
  }
}
```

### 参数

#### 通用参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `action` | string | 是 | 操作类型（见下表） |

#### 操作类型及参数

| 操作 | 说明 | 额外参数 |
|------|------|----------|
| `list` | 列出所有已配对节点 | 无 |
| `status` | 查询节点详细状态 | `node_id` |
| `execute` | 在远程节点执行任务 | `node_id`、`task`、`timeout` |
| `fetch_file` | 从远程节点下载文件 | `node_id`、`remote_path`、`local_path` |
| `send_file` | 向远程节点上传文件 | `node_id`、`local_path`、`remote_path` |
| `pair` | 与新节点建立配对 | `address`、`pairing_code` |
| `unpair` | 解除节点配对 | `node_id` |
| `ping` | 测试节点连通性 | `node_id` |

#### execute 参数详情

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `node_id` | string | 是 | — | 目标节点 ID |
| `task` | object | 是 | — | 要执行的工具调用（包含 `tool` 和 `arguments`） |
| `timeout` | integer | 否 | `300` | 远程执行超时秒数 |
| `async` | boolean | 否 | `false` | 是否异步执行（立即返回任务 ID） |

#### 文件传输参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `node_id` | string | 是 | 目标节点 ID |
| `remote_path` | string | 是 | 远程节点上的文件路径 |
| `local_path` | string | 是 | 本地文件路径 |

### 节点网络架构

#### 网络拓扑

PRX 节点网络采用去中心化的 mesh 拓扑：

```
  笔记本 (laptop-01)
    │     ╲
    │      ╲
    │       ╲
  服务器 (server-01) ──── 监控节点 (monitor-01)
    │
    │
  树莓派 (rpi-01)
```

每个节点可以直接与任何其他已配对的节点通信，无需中心服务器。

#### 配对流程

节点配对使用一次性配对码进行身份验证：

1. 节点 A 生成配对码（`prx nodes pair --generate`）
2. 配对码通过安全渠道（面对面、加密消息等）传递给节点 B
3. 节点 B 使用配对码发起配对请求
4. 双方交换公钥，建立加密通信信道
5. 配对完成，配对码作废

#### 通信协议

节点间通信使用 Noise Protocol Framework 加密：

- **密钥协商**: Noise_XX 模式（双向认证）
- **加密算法**: ChaCha20-Poly1305
- **密钥类型**: Ed25519
- **传输层**: TCP + 心跳保活

### 安全性

#### 认证和加密

所有节点间通信都经过端到端加密：

| 层次 | 机制 | 说明 |
|------|------|------|
| 身份验证 | Ed25519 公钥 | 配对时交换并固化 |
| 传输加密 | Noise Protocol | ChaCha20-Poly1305 |
| 心跳检测 | 定期 ping | 检测节点离线 |
| 重放保护 | 序列号 + 时间戳 | 防止消息重放攻击 |

#### 远程执行安全

远程执行继承目标节点的安全策略：

- 远程 `shell` 命令受目标节点的沙箱配置约束
- 远程 `file_read`/`file_write` 受目标节点的路径验证约束
- 目标节点可以拒绝来自特定节点的特定工具调用

#### 文件传输安全

文件传输需注意：

- 传输过程全程加密
- 目标路径受节点本地安全策略约束
- 大文件传输支持分块和断点续传
- 传输完成后进行完整性校验（SHA-256）

#### 网络隔离建议

在生产环境中，建议：

```toml
[nodes.security]
# 仅允许特定 IP 范围
allowed_networks = ["192.168.1.0/24", "10.0.0.0/8"]

# 限制可远程执行的工具
allowed_remote_tools = ["shell", "file_read", "git_operations"]
```

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [节点系统](/zh/prx/nodes/) — 分布式节点架构概览
- [节点配对](/zh/prx/nodes/#pairing) — 配对流程详解
- [节点协议](/zh/prx/nodes/#protocol) — 通信协议规范
- [安全策略](/zh/prx/security/policy-engine) — 工具策略管道详解

---

## 媒体工具 {#media}

PRX 的媒体工具集涵盖视觉和音频相关的内容处理能力，包括 `image`（图像处理）、`image_info`（图像元数据提取）、`screenshot`（屏幕截图）、`tts`（文字转语音）和 `canvas`（画布渲染）五个工具。

这些工具使 Agent 具备多模态交互能力——不仅能处理文本，还能理解图像内容、生成视觉输出、合成语音消息。在实际应用中，Agent 可以截取屏幕状态、处理和优化图片、将文本转为语音并发送，以及渲染结构化的图表和表格。

`screenshot`、`image`、`image_info` 和 `canvas` 在 `all_tools()` 模式下始终可用。`tts` 在通信渠道活跃时自动注册。

### 配置

在 `config.toml` 中配置媒体工具：

```toml
# 图像处理配置
[vision]
max_image_size = 10485760     # 最大图像大小（10MB）
supported_formats = ["png", "jpeg", "webp", "gif", "bmp", "tiff"]
thumbnail_size = 256           # 缩略图默认尺寸

# 截图配置
[vision.screenshot]
format = "png"                 # 截图格式
quality = 80                   # 压缩质量（JPEG/WebP）
max_size = 5242880             # 最大截图文件大小（5MB）

# TTS 配置
[tts]
provider = "openai"            # "openai" | "edge" | "local"
model = "tts-1"                # TTS 模型
voice = "alloy"                # 语音：alloy, echo, fable, onyx, nova, shimmer
speed = 1.0                    # 语速（0.25-4.0）
output_format = "mp3"          # 输出格式

# OpenAI TTS 配置
[tts.openai]
api_key = "sk-..."             # 或通过环境变量 OPENAI_API_KEY
base_url = "https://api.openai.com/v1"

# 画布配置
[canvas]
default_width = 800
default_height = 600
background_color = "#ffffff"
font_family = "sans-serif"
```

### 使用方法

#### image — 图像处理

调整图片尺寸：

```json
{
  "tool": "image",
  "arguments": {
    "action": "resize",
    "path": "/tmp/photo.jpg",
    "width": 800,
    "height": 600,
    "output_path": "/tmp/photo_resized.jpg"
  }
}
```

裁剪图片：

```json
{
  "tool": "image",
  "arguments": {
    "action": "crop",
    "path": "/tmp/photo.jpg",
    "x": 100,
    "y": 50,
    "width": 400,
    "height": 300,
    "output_path": "/tmp/photo_cropped.jpg"
  }
}
```

格式转换：

```json
{
  "tool": "image",
  "arguments": {
    "action": "convert",
    "path": "/tmp/image.png",
    "format": "webp",
    "quality": 85,
    "output_path": "/tmp/image.webp"
  }
}
```

#### image_info — 图像元数据

```json
{
  "tool": "image_info",
  "arguments": {
    "path": "/tmp/photo.jpg"
  }
}
```

返回：

```json
{
  "width": 1920,
  "height": 1080,
  "format": "jpeg",
  "color_space": "sRGB",
  "bit_depth": 8,
  "file_size": 524288,
  "has_alpha": false,
  "exif": {
    "camera": "iPhone 15 Pro",
    "date_taken": "2024-01-15T10:30:00Z",
    "gps": null
  }
}
```

#### screenshot — 屏幕截图

捕获全屏截图：

```json
{
  "tool": "screenshot",
  "arguments": {
    "target": "screen",
    "format": "png",
    "path": "/tmp/screenshot.png"
  }
}
```

捕获特定窗口：

```json
{
  "tool": "screenshot",
  "arguments": {
    "target": "window",
    "window_title": "Firefox",
    "path": "/tmp/firefox_screenshot.png"
  }
}
```

#### tts — 文字转语音

生成语音并发送到当前对话：

```json
{
  "tool": "tts",
  "arguments": {
    "text": "您好，今天的会议摘要如下：第一，项目进度符合预期；第二，下周需要完成代码审查。",
    "voice": "nova",
    "speed": 1.0
  }
}
```

TTS 处理流程：

```
文本输入 → TTS 引擎生成 MP3 → 转换为 M4A → 发送到当前渠道
```

#### canvas — 画布渲染

渲染表格：

```json
{
  "tool": "canvas",
  "arguments": {
    "type": "table",
    "title": "项目进度概览",
    "columns": ["项目", "状态", "进度", "负责人"],
    "rows": [
      ["PRX Core", "进行中", "75%", "Alice"],
      ["PRX Docs", "进行中", "60%", "Bob"],
      ["PRX Tests", "已完成", "100%", "Carol"]
    ]
  }
}
```

渲染图表：

```json
{
  "tool": "canvas",
  "arguments": {
    "type": "chart",
    "chart_type": "bar",
    "title": "每周代码提交数",
    "data": {
      "labels": ["周一", "周二", "周三", "周四", "周五"],
      "values": [12, 19, 8, 15, 22]
    }
  }
}
```

### 参数

#### image 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `action` | string | 是 | 操作：`resize`、`crop`、`convert`、`rotate`、`flip` |
| `path` | string | 是 | 源图像路径 |
| `output_path` | string | 否 | 输出路径（省略时覆盖源文件） |
| `width` | integer | 条件 | 目标宽度 |
| `height` | integer | 条件 | 目标高度 |
| `format` | string | 条件 | 目标格式（`convert` 必填） |
| `quality` | integer | 否 | 压缩质量 1-100（JPEG/WebP） |
| `x` | integer | 条件 | 裁剪起始 X 坐标（`crop` 必填） |
| `y` | integer | 条件 | 裁剪起始 Y 坐标（`crop` 必填） |

#### image_info 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `path` | string | 是 | 图像文件路径 |

#### screenshot 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `target` | string | 否 | `"screen"` | 截图目标：`screen`（全屏）或 `window`（窗口） |
| `window_title` | string | 条件 | — | 窗口标题（`target = "window"` 时必填） |
| `format` | string | 否 | `"png"` | 图片格式 |
| `quality` | integer | 否 | `80` | 压缩质量 |
| `path` | string | 否 | 自动生成 | 保存路径 |

#### tts 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `text` | string | 是 | — | 要转换的文本 |
| `voice` | string | 否 | 配置值 | 语音选择 |
| `speed` | float | 否 | `1.0` | 语速（0.25-4.0） |
| `language` | string | 否 | 自动检测 | 语言代码 |

#### canvas 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `type` | string | 是 | 内容类型：`table`、`chart`、`diagram`、`text` |
| `title` | string | 否 | 标题 |
| `columns` | string[] | 条件 | 列标题（`table` 必填） |
| `rows` | string[][] | 条件 | 数据行（`table` 必填） |
| `chart_type` | string | 条件 | 图表类型（`chart` 必填）：`bar`、`line`、`pie` |
| `data` | object | 条件 | 图表数据（`chart` 必填） |
| `width` | integer | 否 | 画布宽度 |
| `height` | integer | 否 | 画布高度 |

### 安全性

#### 文件路径验证

所有媒体工具的文件操作都经过路径验证，防止目录遍历：

- `image` 工具的 `path` 和 `output_path` 都会被验证
- `screenshot` 的 `path` 限制在允许的目录内
- `image_info` 仅读取元数据，不修改文件

#### TTS 外部 API 调用

TTS 工具可能调用外部 API（如 OpenAI），需注意：

- 文本内容会发送到第三方服务
- 不应对包含敏感信息的文本使用 TTS
- API 密钥通过配置文件或环境变量管理，不暴露给 Agent

#### 图像 EXIF 隐私

`image_info` 可能提取包含位置信息的 EXIF 数据。在涉及隐私的场景下，建议：

- 在分享前去除 EXIF 数据
- 使用 `image` 工具的 `convert` 操作（转换格式时会去除 EXIF）

#### 资源消耗

图像处理和 TTS 可能消耗大量计算资源：

- 大图像处理受 `max_image_size` 限制
- 截图受 `max_size` 限制
- TTS 请求受超时和文本长度限制

```toml
[security.tool_policy.tools]
image = "allow"
screenshot = "allow"
tts = "supervised"          # TTS 涉及外部 API，建议监督
canvas = "allow"
```

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [浏览器工具](#browser) — 浏览器自动化和截图
- [消息发送](#messaging) — 发送媒体和语音消息
- [配置参考](/zh/prx/config/reference) — 完整 config.toml 参考

---

## MCP 集成 {#mcp}

PRX 内置 MCP（Model Context Protocol）客户端，能够连接外部 MCP 服务器并将其提供的工具暴露给 Agent。MCP 是由 Anthropic 提出的开放协议，定义了 AI 模型与外部工具/数据源之间的标准化通信方式。通过 MCP 集成，PRX 的工具生态可以无限扩展——任何实现了 MCP 协议的服务器都可以作为 PRX 的工具来源。

PRX 支持两种 MCP 传输方式：**stdio**（标准输入/输出，本地进程通信）和 **Streamable HTTP**（通过 HTTP/SSE 与远程服务器通信）。工具发现通过 MCP 的 `tools/list` 方法动态完成——Agent 启动时自动连接配置的 MCP 服务器，获取其提供的工具列表，并在每个推理轮次前刷新。

PRX 还支持工作区本地的 `mcp.json` 自动发现机制，与 VS Code 和 Claude Desktop 的格式兼容。

### 配置

#### config.toml 中配置 MCP

```toml
[mcp]
enabled = true

# stdio 传输 — 本地进程
[mcp.servers.filesystem]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
transport = "stdio"

# stdio 传输 — 带环境变量
[mcp.servers.github]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
transport = "stdio"
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_xxxxxxxxxxxx" }

# stdio 传输 — Python 服务器
[mcp.servers.database]
command = "python3"
args = ["-m", "mcp_server_sqlite", "--db-path", "/home/user/data.db"]
transport = "stdio"

# Streamable HTTP 传输 — 远程服务器
[mcp.servers.remote-api]
url = "https://mcp.example.com/sse"
transport = "streamable_http"

# HTTP 传输 — 带认证
[mcp.servers.private-api]
url = "https://internal-mcp.company.com/sse"
transport = "streamable_http"
headers = { Authorization = "Bearer token123" }
```

#### 工作区本地 mcp.json

在项目根目录创建 `mcp.json` 文件：

```json
{
  "mcpServers": {
    "project-tools": {
      "command": "node",
      "args": ["./tools/mcp-server/index.js"],
      "env": {
        "PROJECT_ROOT": "/home/user/project"
      }
    },
    "lint-server": {
      "command": "python3",
      "args": ["-m", "lint_mcp_server"],
      "env": {
        "CONFIG_PATH": "./lint.config.json"
      }
    }
  }
}
```

PRX 在初始化时会自动扫描工作区目录下的 `mcp.json` 文件。

#### 工具策略

```toml
[security.tool_policy.tools]
mcp = "allow"              # 允许 MCP 工具调用
```

### 使用方法

#### 调用 MCP 工具

当 MCP 服务器连接后，其工具会自动注册到 PRX 的工具列表中。Agent 可以像调用内置工具一样调用 MCP 工具：

```json
{
  "tool": "mcp",
  "arguments": {
    "server": "filesystem",
    "tool": "read_file",
    "arguments": {
      "path": "/home/user/docs/README.md"
    }
  }
}
```

#### 列出 MCP 服务器和工具

```json
{
  "tool": "mcp",
  "arguments": {
    "action": "list_servers"
  }
}
```

返回：

```json
{
  "servers": [
    {
      "name": "filesystem",
      "transport": "stdio",
      "status": "connected",
      "tools": [
        {"name": "read_file", "description": "Read a file's contents"},
        {"name": "write_file", "description": "Write content to a file"},
        {"name": "list_directory", "description": "List directory contents"}
      ]
    },
    {
      "name": "github",
      "transport": "stdio",
      "status": "connected",
      "tools": [
        {"name": "create_issue", "description": "Create a GitHub issue"},
        {"name": "search_repos", "description": "Search repositories"},
        {"name": "get_pull_request", "description": "Get PR details"}
      ]
    }
  ]
}
```

#### 刷新工具列表

手动触发工具重新发现：

```json
{
  "tool": "mcp",
  "arguments": {
    "action": "refresh"
  }
}
```

#### 典型工作流

```
用户: 在 GitHub 上创建一个 issue 报告这个 bug

Agent:
1. [mcp: github/create_issue]
   server: "github"
   tool: "create_issue"
   arguments: {
     "repo": "sylvode/prx",
     "title": "Bug: 配置热重载后记忆工具失效",
     "body": "## 复现步骤\n1. 修改 config.toml...",
     "labels": ["bug"]
   }

2. 已创建 issue #123: Bug: 配置热重载后记忆工具失效
```

### 参数

#### mcp 工具参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `action` | string | 条件 | 管理操作：`list_servers`、`refresh`（与 `server`/`tool` 互斥） |
| `server` | string | 条件 | MCP 服务器名称（调用工具时必填） |
| `tool` | string | 条件 | MCP 工具名称（调用工具时必填） |
| `arguments` | object | 否 | 传递给 MCP 工具的参数 |

### MCP 传输协议

#### stdio 传输

stdio 传输通过标准输入/输出与本地进程通信：

```
PRX ──stdin──→ MCP Server Process
PRX ←─stdout── MCP Server Process
```

- **优势**: 简单、低延迟、无网络依赖
- **限制**: 仅限本地进程
- **适用**: 本地工具服务器（文件系统、数据库、CLI 封装）

#### Streamable HTTP 传输

Streamable HTTP 传输通过 HTTP + Server-Sent Events 与远程服务器通信：

```
PRX ──HTTP POST──→ MCP Server (远程)
PRX ←───SSE────── MCP Server (远程)
```

- **优势**: 支持远程服务器、跨网络通信
- **限制**: 需要网络连接、延迟较高
- **适用**: 远程 API 服务、云端工具、共享工具服务器

### 动态工具发现

MCP 工具发现流程：

```
PRX 启动
  │
  ├─ 读取 config.toml 中的 [mcp.servers.*]
  ├─ 扫描工作区 mcp.json
  │
  ├─ 对每个服务器：
  │     ├─ 建立连接（stdio 启动进程 / HTTP 连接）
  │     ├─ 调用 tools/list 获取工具列表
  │     └─ 注册工具到 Agent 的工具集
  │
  └─ 每个推理轮次前：
        └─ refresh() → 重新调用 tools/list（检测新增/移除的工具）
```

#### 工具命名空间

MCP 工具以服务器名称为命名空间，避免不同服务器的工具名冲突：

- `filesystem/read_file` — 来自 filesystem 服务器的 read_file
- `github/create_issue` — 来自 github 服务器的 create_issue
- `database/query` — 来自 database 服务器的 query

### 安全性

#### 命令白名单

`mcp.json` 中定义的 MCP 服务器只能使用白名单内的启动命令：

```
npx, node, python, python3, uvx, uv, deno, bun,
docker, cargo, go, ruby, php, dotnet, java
```

不在白名单中的命令会被拒绝，防止通过 `mcp.json` 执行任意程序。

#### 环境变量净化

MCP 服务器进程的环境变量会经过净化。以下危险变量被自动剥离：

| 变量 | 风险 | 说明 |
|------|------|------|
| `LD_PRELOAD` | 动态库注入 | Linux 共享库劫持 |
| `DYLD_INSERT_LIBRARIES` | 动态库注入 | macOS 共享库劫持 |
| `NODE_OPTIONS` | 运行时劫持 | Node.js 启动参数注入 |
| `PYTHONPATH` | 模块劫持 | Python 模块搜索路径注入 |
| `RUBYOPT` | 运行时劫持 | Ruby 启动参数注入 |

#### API 密钥保护

通过 `env` 配置传递给 MCP 服务器的 API 密钥不会暴露给 Agent。Agent 只知道可以调用哪些工具，但无法访问服务器进程的环境变量。

#### 远程服务器信任

连接远程 MCP 服务器时需要特别谨慎：

- 仅连接受信任的服务器
- 使用 HTTPS 加密传输
- 通过 `headers` 配置进行认证
- 审查远程服务器提供的工具列表

```toml
# 远程服务器建议使用认证
[mcp.servers.private-api]
url = "https://mcp.internal.company.com/sse"
transport = "streamable_http"
headers = { Authorization = "Bearer secure-token-123" }
```

#### 工具调用审计

所有 MCP 工具调用都记录在审计日志中：

```
[2024-01-15T10:30:00Z] tool=mcp server=github tool=create_issue status=success
[2024-01-15T10:30:05Z] tool=mcp server=filesystem tool=read_file status=success path="/docs/README.md"
```

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [配置参考](/zh/prx/config/reference) — 完整 config.toml 参考
- [安全策略](/zh/prx/security/policy-engine) — 工具策略管道详解
- [Shell 命令执行](/zh/prx/tools/#shell) — 环境变量净化机制

---

## 技能自动发现 (Skillforge) {#skillforge}

Skillforge 是 PRX 的技能自动发现引擎，能够从 GitHub、Clawhub 等来源自动发现适合 Agent 的工具和技能，经过适应度评估后生成集成清单。这是 PRX 自进化能力的重要组成部分。

### 概述

Skillforge 解决了 Agent 技能管理中的核心问题：

- **发现** -- 从海量开源仓库和技能市场中找到与 Agent 任务相关的工具
- **评估** -- 自动评估工具的质量、安全性和适应度
- **集成** -- 生成标准化的集成配置，一键启用新技能

#### 三阶段管道

```
Scout（发现）→ Evaluate（评估）→ Integrate（集成）
```

### Scout 阶段：发现

Scout 负责从多个来源搜索潜在的工具和技能。

#### 支持的来源

| 来源 | 类型 | 内容 |
|------|------|------|
| GitHub | 公开仓库 | MCP Server、CLI 工具、API Wrapper |
| Clawhub | 技能市场 | 社区维护的 PRX 兼容技能 |
| npm / PyPI | 包管理器 | MCP Server 包 |
| 本地目录 | 文件系统 | 本地开发的工具 |

#### Scout 配置

```toml
[tools.skillforge.scout]
# 搜索来源
sources = ["github", "clawhub"]

# GitHub 搜索配置
[tools.skillforge.scout.github]
# 搜索关键词（自动结合 Agent 当前技能和任务上下文）
keywords = ["mcp-server", "ai-tool", "llm-tool"]

# 过滤条件
min_stars = 10
max_age_days = 365
languages = ["rust", "typescript", "python"]

# GitHub API Token（用于提高 rate limit）
token = "${GITHUB_TOKEN}"

# Clawhub 搜索配置
[tools.skillforge.scout.clawhub]
registry_url = "https://hub.clawhub.dev"
categories = ["productivity", "development", "data"]
```

#### Scout 命令

```bash
# 自动搜索适合当前 Agent 的技能
prx skillforge scout

# 指定关键词搜索
prx skillforge scout --query "database migration tool"

# 指定来源
prx skillforge scout --source github --query "mcp server postgres"

# 输出 JSON 格式
prx skillforge scout --output json
```

### Evaluate 阶段：评估

对 Scout 发现的候选工具进行多维度评分。

#### 评分维度

| 维度 | 权重 | 评估内容 |
|------|------|---------|
| 相关性 | 30% | 与 Agent 当前任务和技能图谱的匹配度 |
| 质量 | 25% | 代码质量、文档完整性、测试覆盖率 |
| 安全性 | 25% | 依赖审计、权限要求、已知漏洞 |
| 活跃度 | 10% | 最近提交、issue 响应、维护状态 |
| 兼容性 | 10% | MCP 协议版本、运行时要求、平台支持 |

#### 适应度评分

```rust
pub struct FitnessScore {
    /// 总分 (0.0 - 1.0)
    pub total: f64,
    /// 各维度得分
    pub relevance: f64,
    pub quality: f64,
    pub security: f64,
    pub activity: f64,
    pub compatibility: f64,
    /// 风险标记
    pub risks: Vec<RiskFlag>,
    /// 推荐等级
    pub recommendation: Recommendation,
}

pub enum Recommendation {
    /// 强烈推荐，可自动集成
    StronglyRecommend,
    /// 推荐，建议人工确认
    Recommend,
    /// 中性，需要更多信息
    Neutral,
    /// 不推荐，存在风险
    NotRecommend,
    /// 阻止，存在严重安全问题
    Block,
}
```

#### 评估配置

```toml
[tools.skillforge.evaluate]
# 最低总分阈值（低于此分数自动过滤）
min_fitness_score = 0.6

# 安全性最低分（安全分低于此值直接 Block）
min_security_score = 0.5

# 自动集成阈值（高于此分数可自动集成，无需人工确认）
auto_integrate_threshold = 0.85

# 权重自定义
[tools.skillforge.evaluate.weights]
relevance = 0.30
quality = 0.25
security = 0.25
activity = 0.10
compatibility = 0.10
```

#### 评估命令

```bash
# 评估指定仓库
prx skillforge evaluate https://github.com/user/mcp-server-postgres

# 评估 Scout 结果
prx skillforge scout --query "code review" | prx skillforge evaluate

# 查看评估详情
prx skillforge evaluate --verbose https://github.com/user/tool
```

### Integrate 阶段：集成

对通过评估的工具生成集成配置。

#### 集成清单

Skillforge 为每个通过评估的工具生成标准化的集成清单：

```toml
# 自动生成的集成清单示例
[[tools.discovered]]
name = "mcp-server-postgres"
source = "github:user/mcp-server-postgres"
version = "0.3.2"
fitness_score = 0.87
recommendation = "strongly_recommend"

[tools.discovered.config]
transport = "stdio"
command = "npx"
args = ["-y", "mcp-server-postgres"]
env = { DATABASE_URL = "${DATABASE_URL}" }

[tools.discovered.permissions]
read = true
write = true
network = true
filesystem = false
```

#### 集成命令

```bash
# 查看集成清单
prx skillforge integrate --dry-run

# 执行集成（自动更新 config.toml）
prx skillforge integrate

# 集成指定工具
prx skillforge integrate mcp-server-postgres

# 回滚集成
prx skillforge rollback mcp-server-postgres
```

### 完整管道

#### 一键运行

```bash
# 运行完整管道：发现 → 评估 → 集成（dry-run）
prx skillforge run

# 自动模式（高分工具自动集成）
prx skillforge run --auto

# 交互模式（逐个确认）
prx skillforge run --interactive
```

#### 定期发现

```toml
[tools.skillforge.schedule]
# 定期搜索新技能
enabled = true
cron = "0 0 * * 1"  # 每周一零点

# 发现新技能时的通知
notify = true
notify_channels = ["telegram"]
```

### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `scout.sources` | [string] | `["github"]` | 搜索来源 |
| `scout.github.min_stars` | u32 | `10` | GitHub 最低星标数 |
| `scout.github.max_age_days` | u32 | `365` | 最大仓库年龄（天） |
| `evaluate.min_fitness_score` | f64 | `0.6` | 最低总分阈值 |
| `evaluate.min_security_score` | f64 | `0.5` | 安全性最低分 |
| `evaluate.auto_integrate_threshold` | f64 | `0.85` | 自动集成阈值 |
| `schedule.enabled` | bool | `false` | 定期发现 |
| `schedule.cron` | string | -- | cron 表达式 |

### 安全性

- **沙箱评估** -- 评估阶段在隔离环境中进行，不执行候选工具的代码
- **依赖审计** -- 自动检查候选工具的依赖树中是否存在已知漏洞
- **权限声明** -- 每个集成的工具必须显式声明所需权限
- **人工审批** -- 低于 `auto_integrate_threshold` 的工具需要人工确认
- **回滚能力** -- 所有集成操作可回滚，确保快速恢复

### 相关文档

- [工具系统概览](/zh/prx/tools/)
- [MCP 工具](#mcp)
- [Shell 工具](/zh/prx/tools/#shell)
- [自进化系统](/zh/prx/self-evolution/)
- [安全策略](/zh/prx/security/)

---

## Hooks 事件钩子 {#hooks}

PRX Hooks 是一套事件驱动的扩展系统，允许你对 Agent 执行过程中的生命周期事件做出响应。Agent 循环中的每个关键时刻——启动回合、调用 LLM、执行工具、遇到错误——都会发出一个 Hook 事件。你可以通过 `hooks.json` 配置文件、WASM 插件清单或 HTTP API 将动作绑定到这些事件上。

Hooks 在设计上采用 **fire-and-forget**（发后即忘）模式。它们永远不会阻塞 Agent 循环，不会修改执行流程，也不会将数据注入回对话中。这使得 Hooks 非常适合审计日志、指标采集、外部通知和自动化副作用等场景，而不会给核心 Agent 管道引入延迟或故障点。

PRX 提供三种 Hook 执行后端：

- **Shell 钩子** —— 运行外部命令，通过环境变量、临时文件或 stdin 传递事件负载。在 `hooks.json` 中配置。
- **WASM 插件钩子** —— 调用 WASM 插件导出的 `on-event` 函数。在插件的 `plugin.toml` 清单中声明。
- **事件总线钩子** —— 发布到内部事件总线的 `prx.lifecycle.<event>` 主题。始终活跃，无需配置。

### Hook 事件

PRX 发出 8 个生命周期事件，每个事件携带一个包含上下文相关字段的 JSON 负载。

| 事件 | 触发时机 | 负载字段 |
|------|----------|----------|
| `agent_start` | Agent 循环开始新回合 | `agent` (string), `session` (string) |
| `agent_end` | Agent 循环完成一个回合 | `success` (bool), `messages_count` (number) |
| `llm_request` | 向 LLM 提供商发送请求之前 | `provider` (string), `model` (string), `messages_count` (number) |
| `llm_response` | 收到 LLM 响应之后 | `provider` (string), `model` (string), `duration_ms` (number), `success` (bool) |
| `tool_call_start` | 工具开始执行之前 | `tool` (string), `arguments` (object) |
| `tool_call` | 工具执行完成之后 | `tool` (string), `success` (bool), `output` (string) |
| `turn_complete` | 完整回合结束（所有工具已解析） | _（空对象）_ |
| `error` | 执行过程中发生任何错误 | `component` (string), `message` (string) |

#### 负载结构

所有负载都是 JSON 对象。顶层结构包裹了事件特定字段：

```json
{
  "event": "llm_response",
  "timestamp": "2026-03-21T08:15:30.123Z",
  "session_id": "sess_abc123",
  "payload": {
    "provider": "openai",
    "model": "gpt-4o",
    "duration_ms": 1842,
    "success": true
  }
}
```

`event`、`timestamp` 和 `session_id` 字段存在于每个 Hook 事件中。`payload` 对象根据事件类型而异，具体见上表。

### 配置

Shell 钩子在工作区目录（与 `config.toml` 同一目录）下的 `hooks.json` 文件中配置。PRX 监控此文件的变更并**热重载**配置，无需重启。

#### 基本结构

```json
{
  "hooks": {
    "<event_name>": [
      {
        "command": "/path/to/script",
        "args": ["--flag", "value"],
        "env": {
          "CUSTOM_VAR": "value"
        },
        "cwd": "/working/directory",
        "timeout_ms": 5000,
        "stdin_json": true
      }
    ]
  }
}
```

每个事件名称映射到一个 Hook 动作数组。同一事件可以绑定多个动作，它们并发且独立地执行。

#### 完整示例

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/usr/local/bin/notify",
        "args": ["--channel", "ops", "--title", "Agent Started"],
        "timeout_ms": 3000
      }
    ],
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/log_latency.py"],
        "stdin_json": true,
        "timeout_ms": 2000
      }
    ],
    "tool_call": [
      {
        "command": "/opt/hooks/audit_tool_usage.sh",
        "env": {
          "LOG_DIR": "/var/log/prx/audit"
        },
        "timeout_ms": 5000
      }
    ],
    "error": [
      {
        "command": "curl",
        "args": [
          "-X", "POST",
          "-H", "Content-Type: application/json",
          "-d", "@-",
          "https://hooks.slack.com/services/T00/B00/xxxxx"
        ],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

### Hook 动作字段

每个 Hook 动作对象支持以下字段：

| 字段 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `command` | string | 是 | -- | 可执行文件的绝对路径，或在净化后的 PATH 中可找到的命令名 |
| `args` | string[] | 否 | `[]` | 传递给命令的参数列表 |
| `env` | object | 否 | `{}` | 合并到净化后执行环境中的附加环境变量 |
| `cwd` | string | 否 | 工作区目录 | 子进程的工作目录 |
| `timeout_ms` | number | 否 | `30000` | 最大执行时间（毫秒）。超时后进程会被强制终止 (SIGKILL) |
| `stdin_json` | bool | 否 | `false` | 设为 `true` 时，完整的事件负载 JSON 会通过 stdin 管道传给进程 |

#### `command` 字段说明

`command` 字段在执行前会经过安全验证。它不能包含 shell 元字符（`;`、`|`、`&`、`` ` ``、`$()`）——这些会被拒绝以防止 shell 注入。如果需要 shell 特性，请将其封装在脚本文件中，然后将 `command` 指向该脚本。

相对路径会基于工作区目录解析。但为了可预测性，推荐使用绝对路径。

### 负载传递

Hook 动作通过三个通道同时接收事件负载。这种冗余设计确保任何语言编写的脚本都能通过最方便的方式访问数据。

#### 1. 环境变量 (`ZERO_HOOK_PAYLOAD`)

负载 JSON 字符串设置为 `ZERO_HOOK_PAYLOAD` 环境变量。这是 shell 脚本最简单的访问方式：

```bash
#!/bin/bash
# 从环境变量读取负载
echo "$ZERO_HOOK_PAYLOAD" | jq '.payload.tool'
```

**大小限制**：8 KB。如果序列化后的负载超过 8 KB，环境变量**不会被设置**，负载只能通过临时文件和 stdin 通道获取。

#### 2. 临时文件 (`ZERO_HOOK_PAYLOAD_FILE`)

负载被写入一个临时文件，文件路径设置在 `ZERO_HOOK_PAYLOAD_FILE` 环境变量中。临时文件在 Hook 进程退出后自动删除。

```python
import os, json

payload_file = os.environ["ZERO_HOOK_PAYLOAD_FILE"]
with open(payload_file) as f:
    data = json.load(f)
print(f"Tool: {data['payload']['tool']}, Success: {data['payload']['success']}")
```

此通道没有大小限制，是处理可能较大的负载（例如包含详细输出的 `tool_call`）的推荐方式。

#### 3. 标准输入 (stdin)

当 Hook 动作中 `stdin_json` 设为 `true` 时，负载 JSON 通过 stdin 管道传给进程。这对原生从 stdin 读取的命令很有用，如 `curl -d @-` 或 `jq`。

```bash
#!/bin/bash
# 从 stdin 读取（需要在 hook 配置中设置 stdin_json: true）
read -r payload
echo "$payload" | jq -r '.payload.message'
```

### 环境变量

除了 `ZERO_HOOK_PAYLOAD` 和 `ZERO_HOOK_PAYLOAD_FILE` 之外，每个 Hook 进程还会收到以下环境变量：

| 变量 | 说明 | 示例 |
|------|------|------|
| `ZERO_HOOK_EVENT` | 触发此 Hook 的事件名称 | `tool_call` |
| `ZERO_HOOK_SESSION` | 当前会话标识符 | `sess_abc123` |
| `ZERO_HOOK_TIMESTAMP` | 事件的 ISO 8601 时间戳 | `2026-03-21T08:15:30.123Z` |
| `ZERO_HOOK_PAYLOAD` | 完整负载的 JSON 字符串（超过 8 KB 时省略） | `{"event":"tool_call",...}` |
| `ZERO_HOOK_PAYLOAD_FILE` | 包含负载的临时文件路径 | `/tmp/prx-hook-a1b2c3.json` |

执行环境在 Hook 进程启动前会被**净化**。敏感和危险的环境变量会被剥离（参见下方[安全性](#安全性)），只有上述变量加上 Hook 动作中 `env` 指定的覆盖值可用。

### WASM 插件钩子

WASM 插件可以通过导出 PRX WIT (WebAssembly Interface Types) 接口定义的 `on-event` 函数来订阅 Hook 事件。

#### WIT 接口

```wit
interface hooks {
    /// 当订阅的事件触发时调用。
    /// 成功返回 Ok(())，失败返回 Err(message)。
    on-event: func(event: string, payload-json: string) -> result<_, string>;
}
```

`event` 参数是事件名称（例如 `"tool_call"`），`payload-json` 是序列化为 JSON 字符串的完整负载，与 shell 钩子收到的内容完全一致。

#### 事件订阅模式

插件在 `plugin.toml` 清单中使用模式匹配声明要接收的事件：

| 模式 | 匹配范围 | 示例 |
|------|----------|------|
| 精确匹配 | 单个特定事件 | `"tool_call"` |
| 通配符后缀 | 匹配某前缀的所有事件 | `"prx.lifecycle.*"` |
| 全局 | 所有事件 | `"*"` |

#### 插件清单示例

```toml
[plugin]
name = "audit-logger"
version = "0.1.0"
description = "将所有生命周期事件记录到审计追踪"

[[capabilities]]
type = "hook"
events = ["agent_start", "agent_end", "error"]

[[capabilities]]
type = "hook"
events = ["prx.lifecycle.*"]
```

单个插件可以声明多个 `[[capabilities]]` 块，使用不同的事件模式。所有匹配事件的并集决定插件实际接收哪些事件。

#### 执行模型

WASM 插件钩子在 WASM 沙箱中运行，与其他插件函数具有相同的资源限制：

- **内存限制**：由插件资源配置定义（默认 64 MB）
- **执行超时**：与 shell 钩子的 `timeout_ms` 相同（默认 30 秒）
- **无文件系统访问**：除非通过 WASI 能力显式授权
- **无网络访问**：除非通过能力标志显式授权

如果 WASM 钩子返回 `Err(message)`，错误会被记录但不影响 Agent 循环。钩子始终是 fire-and-forget 模式。

### 事件总线集成

每个 Hook 事件会自动发布到内部事件总线的 `prx.lifecycle.<event>` 主题。无论是否配置了 shell 或 WASM 钩子，这都会发生。

#### 主题格式

```
prx.lifecycle.agent_start
prx.lifecycle.agent_end
prx.lifecycle.llm_request
prx.lifecycle.llm_response
prx.lifecycle.tool_call_start
prx.lifecycle.tool_call
prx.lifecycle.turn_complete
prx.lifecycle.error
```

#### 订阅类型

内部组件和插件可以使用三种模式订阅事件总线主题：

- **精确匹配**：`prx.lifecycle.tool_call` —— 只接收 `tool_call` 事件
- **通配符**：`prx.lifecycle.*` —— 接收所有生命周期事件
- **层级匹配**：`prx.*` —— 接收所有 PRX 域事件（lifecycle、metrics 等）

#### 负载限制

| 约束 | 值 |
|------|----|
| 最大负载大小 | 64 KB |
| 最大递归深度 | 8 层 |
| 分发模型 | Fire-and-forget（异步） |
| 投递保证 | At-most-once（至多一次） |

如果一个 Hook 事件触发了另一个 Hook 事件（例如 Hook 脚本调用了一个工具，该工具发出 `tool_call`），递归计数器会递增。达到 8 层深度时，后续事件发射会被静默丢弃，以防止无限循环。

### HTTP API

可以通过 HTTP API 以编程方式管理 Hooks。所有端点都需要认证，返回 JSON 响应。

#### 列出所有 Hooks

```
GET /api/hooks
```

响应：

```json
{
  "hooks": [
    {
      "id": "hook_01",
      "event": "error",
      "action": {
        "command": "/opt/hooks/notify_error.sh",
        "args": [],
        "timeout_ms": 5000,
        "stdin_json": false
      },
      "enabled": true,
      "created_at": "2026-03-20T10:00:00Z",
      "updated_at": "2026-03-20T10:00:00Z"
    }
  ]
}
```

#### 创建 Hook

```
POST /api/hooks
Content-Type: application/json

{
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency.py"],
    "stdin_json": true,
    "timeout_ms": 3000
  },
  "enabled": true
}
```

响应（201 Created）：

```json
{
  "id": "hook_02",
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency.py"],
    "stdin_json": true,
    "timeout_ms": 3000
  },
  "enabled": true,
  "created_at": "2026-03-21T08:00:00Z",
  "updated_at": "2026-03-21T08:00:00Z"
}
```

#### 更新 Hook

```
PUT /api/hooks/hook_02
Content-Type: application/json

{
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency_v2.py"],
    "stdin_json": true,
    "timeout_ms": 5000
  },
  "enabled": true
}
```

响应（200 OK）：返回更新后的 Hook 对象。

#### 删除 Hook

```
DELETE /api/hooks/hook_02
```

响应（204 No Content）：成功时返回空响应体。

#### 切换 Hook 状态

```
PATCH /api/hooks/hook_01/toggle
```

响应（200 OK）：

```json
{
  "id": "hook_01",
  "enabled": false
}
```

此端点翻转 `enabled` 状态。禁用的 Hook 保留在配置中，但在其事件触发时不会执行。

### 安全性

Hook 执行受到多项安全措施的约束，以防止权限提升、数据泄露和拒绝服务攻击。

#### 被阻止的环境变量

以下环境变量会从 Hook 执行环境中剥离，并且无法通过 Hook 动作的 `env` 字段覆盖：

| 变量 | 原因 |
|------|------|
| `LD_PRELOAD` | 库注入攻击向量 |
| `LD_LIBRARY_PATH` | 库搜索路径篡改 |
| `DYLD_INSERT_LIBRARIES` | macOS 库注入 |
| `DYLD_LIBRARY_PATH` | macOS 库路径篡改 |
| `PATH` | 防止 PATH 劫持；提供最小化的安全 PATH |
| `HOME` | 防止主目录欺骗 |

#### 输入验证

- **空字节拒绝**：`command`、`args`、`env` 键或 `env` 值中包含空字节（`\0`）的内容会被拒绝。这防止了可能在操作系统层面截断字符串的空字节注入攻击。
- **Shell 元字符拒绝**：`command` 字段不能包含 `;`、`|`、`&`、`` ` ``、`$(` 或其他 shell 元字符。即使命令意外地通过 shell 传递，这也能防止 shell 注入。
- **路径穿越**：`cwd` 字段会被验证，确保它不会通过 `..` 组件逃逸出工作区目录。

#### 超时执行

每个 Hook 进程都受配置的 `timeout_ms`（默认 30 秒）限制。如果进程超时：

1. 向进程发送 `SIGTERM`
2. 经过 5 秒宽限期后发送 `SIGKILL`
3. 该 Hook 在内部指标中被标记为超时
4. Agent 循环**不受影响**

#### 资源隔离

当沙箱后端处于活动状态时，Hook 进程继承与 shell 工具执行相同的 cgroup 和命名空间限制。在 Docker 沙箱模式下，Hook 默认在没有网络访问的独立容器中运行。

### 示例

#### 审计日志钩子

将每次工具调用记录到文件中，用于合规审计：

```json
{
  "hooks": {
    "tool_call": [
      {
        "command": "/opt/hooks/audit_log.sh",
        "env": {
          "AUDIT_LOG": "/var/log/prx/tool_audit.jsonl"
        },
        "timeout_ms": 2000
      }
    ]
  }
}
```

`/opt/hooks/audit_log.sh`：

```bash
#!/bin/bash
echo "$ZERO_HOOK_PAYLOAD" >> "$AUDIT_LOG"
```

#### 错误通知钩子

将错误事件发送到 Slack 频道：

```json
{
  "hooks": {
    "error": [
      {
        "command": "curl",
        "args": [
          "-s", "-X", "POST",
          "-H", "Content-Type: application/json",
          "-d", "@-",
          "https://hooks.slack.com/services/T00/B00/xxxxx"
        ],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

#### LLM 延迟指标钩子

跟踪 LLM 响应时间用于监控仪表板：

```json
{
  "hooks": {
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/metrics.py"],
        "stdin_json": true,
        "timeout_ms": 3000
      }
    ]
  }
}
```

`/opt/hooks/metrics.py`：

```python
import sys, json

data = json.load(sys.stdin)
payload = data["payload"]
provider = payload["provider"]
model = payload["model"]
duration = payload["duration_ms"]
success = payload["success"]

# 推送到 StatsD、Prometheus pushgateway 或任何指标后端
print(f"prx.llm.duration,provider={provider},model={model} {duration}")
print(f"prx.llm.success,provider={provider},model={model} {1 if success else 0}")
```

#### 会话生命周期追踪

追踪 Agent 会话的开始和结束，用于使用量分析：

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/opt/hooks/session_tracker.sh",
        "args": ["start"],
        "timeout_ms": 2000
      }
    ],
    "agent_end": [
      {
        "command": "/opt/hooks/session_tracker.sh",
        "args": ["end"],
        "timeout_ms": 2000
      }
    ]
  }
}
```

### 相关文档

- [Shell 命令执行](/zh/prx/tools/#shell) —— Hook 经常封装的 shell 工具
- [MCP 集成](#mcp) —— 发出 `tool_call` 事件的外部工具协议
- [插件系统](/zh/prx/plugins/) —— 包含 Hook 能力的 WASM 插件系统
- [可观测性](/zh/prx/observability/) —— 与 Hook 互补的指标和追踪
- [安全](/zh/prx/security/) —— 管理 Hook 执行的沙箱和策略引擎
