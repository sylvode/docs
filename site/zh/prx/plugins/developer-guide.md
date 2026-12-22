---
title: 插件开发指南
description: 使用插件开发工具包开发 PRX 插件的分步指南。
---
# 插件开发指南

本指南将引导你从零开始创建一个 PRX 插件。完成后，你将拥有一个可加载到 PRX 中的工作插件。

## 前提条件

- 安装了 `wasm32-wasi` 目标的 Rust 工具链
- 已安装 PRX CLI
- 对 WASM 概念有基本了解

## 项目配置

```bash
# 安装 WASM 目标
rustup target add wasm32-wasi

# 创建新的插件项目
cargo new --lib my-plugin
cd my-plugin
```

在 `Cargo.toml` 中添加 PRX PDK：

```toml
[dependencies]
prx-pdk = "0.1"

[lib]
crate-type = ["cdylib"]
```

## 编写工具插件

最简单的工具插件实现 `Tool` trait：

```rust
use prx_pdk::prelude::*;

#[prx_tool]
fn hello(name: String) -> Result<String, PluginError> {
    Ok(format!("Hello, {}!", name))
}
```

## 构建

```bash
cargo build --target wasm32-wasi --release
```

编译后的插件位于 `target/wasm32-wasi/release/my_plugin.wasm`。

## 本地测试

```bash
prx plugin install ./target/wasm32-wasi/release/my_plugin.wasm
prx plugin test my-plugin
```

## 发布

插件可以作为 `.wasm` 文件共享或发布到插件注册中心（即将推出）。

## 相关页面

- [插件系统概览](/zh/prx/plugins/)
- [PDK 参考](#pdk)
- [宿主函数](#host-functions)
- [示例](#examples)

---

## 插件开发工具包 (PDK) {#pdk}

PRX PDK 是一个 Rust crate，提供构建 PRX 插件所需的类型、trait 和宏。它处理序列化、宿主函数绑定和插件生命周期。

### 安装

添加到 `Cargo.toml`：

```toml
[dependencies]
prx-pdk = "0.1"
```

### 核心 Trait

#### Tool

`Tool` trait 用于注册 Agent 可调用的新工具：

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "weather",
    description = "获取指定位置的当前天气"
)]
fn weather(location: String) -> Result<String, PluginError> {
    let resp = http_get(&format!("https://api.weather.com/{}", location))?;
    Ok(resp.body)
}
```

#### Channel

`Channel` trait 添加新的消息渠道：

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

`Filter` trait 在 LLM 前或后处理消息：

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "pre")]
fn content_filter(message: &str) -> Result<FilterAction, PluginError> {
    // 返回 FilterAction::Pass 或 FilterAction::Block
}
```

### 类型

PDK 导出常用类型：`PluginError`、`FilterAction`、`ToolResult`、`ChannelMessage` 和 `PluginConfig`。

### 相关页面

- [开发者指南](/zh/prx/plugins/developer-guide)
- [宿主函数](#host-functions)
- [示例](#examples)

---

## 宿主函数 {#host-functions}

宿主函数是 PRX 向 WASM 插件暴露的 API 接口。它们提供对 HTTP 请求、文件操作和 Agent 状态等宿主能力的受控访问。

### 可用宿主函数

#### HTTP

| 函数 | 描述 | 权限 |
|------|------|------|
| `http_request(method, url, headers, body)` | 发起 HTTP 请求 | `net.http` |
| `http_get(url)` | GET 请求简写 | `net.http` |
| `http_post(url, body)` | POST 请求简写 | `net.http` |

#### 文件系统

| 函数 | 描述 | 权限 |
|------|------|------|
| `fs_read(path)` | 读取文件 | `fs.read` |
| `fs_write(path, data)` | 写入文件 | `fs.write` |
| `fs_list(path)` | 列出目录内容 | `fs.read` |

#### Agent 状态

| 函数 | 描述 | 权限 |
|------|------|------|
| `memory_get(key)` | 从 Agent 记忆读取 | `agent.memory.read` |
| `memory_set(key, value)` | 写入 Agent 记忆 | `agent.memory.write` |
| `config_get(key)` | 读取插件配置 | `agent.config` |

#### 日志

| 函数 | 描述 | 权限 |
|------|------|------|
| `log_info(msg)` | Info 级别日志 | 始终允许 |
| `log_warn(msg)` | Warn 级别日志 | 始终允许 |
| `log_error(msg)` | Error 级别日志 | 始终允许 |

### 权限清单

每个插件在其清单中声明所需的权限：

```toml
[permissions]
net.http = ["api.example.com"]
fs.read = ["/data/*"]
agent.memory.read = true
```

### 相关页面

- [插件架构](/zh/prx/plugins/#architecture)
- [PDK 参考](#pdk)
- [安全沙箱](/zh/prx/security/#sandbox)

---

## 插件示例 {#examples}

本页提供示例插件，帮助你快速上手 PRX 插件开发。

### 示例 1：简单工具插件

一个将文本转为大写的工具插件：

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "uppercase",
    description = "将文本转为大写"
)]
fn uppercase(text: String) -> Result<String, PluginError> {
    Ok(text.to_uppercase())
}
```

### 示例 2：HTTP API 工具

一个从外部 API 获取数据的工具插件：

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "github_stars",
    description = "获取 GitHub 仓库的 star 数量"
)]
fn github_stars(repo: String) -> Result<String, PluginError> {
    let url = format!("https://api.github.com/repos/{}", repo);
    let resp = http_get(&url)?;
    Ok(resp.body)
}
```

### 示例 3：内容过滤器

一个脱敏敏感信息的过滤器插件：

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "post")]
fn redact_emails(message: &str) -> Result<FilterAction, PluginError> {
    let redacted = message.replace(
        |c: char| c == '@',
        "[已脱敏]"
    );
    Ok(FilterAction::Replace(redacted))
}
```

### 示例 4：带配置的插件

一个从配置中读取参数的插件：

```rust
use prx_pdk::prelude::*;

#[prx_tool(name = "greet")]
fn greet(name: String) -> Result<String, PluginError> {
    let greeting = config_get("greeting").unwrap_or("你好".to_string());
    Ok(format!("{}，{}！", greeting, name))
}
```

`config.toml` 中的配置：

```toml
[[plugins.registry]]
name = "greet"
path = "greet.wasm"
enabled = true

[plugins.registry.config]
greeting = "欢迎"
```

### 相关页面

- [开发者指南](/zh/prx/plugins/developer-guide)
- [PDK 参考](#pdk)
- [宿主函数](#host-functions)
