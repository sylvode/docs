---
title: Plugin Developer Guide
description: Step-by-step guide to developing PRX plugins using the Plugin Development Kit.
---
# Plugin Developer Guide

This guide walks you through creating a PRX plugin from scratch. By the end, you will have a working tool plugin that can be loaded into PRX.

## Prerequisites

- Rust toolchain with the `wasm32-wasi` target
- PRX CLI installed
- Basic familiarity with WASM concepts

## Project Setup

```bash
# Install the WASM target
rustup target add wasm32-wasi

# Create a new plugin project
cargo new --lib my-plugin
cd my-plugin
```

Add the PRX PDK to your `Cargo.toml`:

```toml
[dependencies]
prx-pdk = "0.1"

[lib]
crate-type = ["cdylib"]
```

## Writing a Tool Plugin

A minimal tool plugin implements the `Tool` trait:

```rust
use prx_pdk::prelude::*;

#[prx_tool]
fn hello(name: String) -> Result<String, PluginError> {
    Ok(format!("Hello, {}!", name))
}
```

## Building

```bash
cargo build --target wasm32-wasi --release
```

The compiled plugin will be at `target/wasm32-wasi/release/my_plugin.wasm`.

## Testing Locally

```bash
prx plugin install ./target/wasm32-wasi/release/my_plugin.wasm
prx plugin test my-plugin
```

## Publishing

Plugins can be shared as `.wasm` files or published to a plugin registry (coming soon).

## Related Pages

- [Plugin System Overview](/en/prx/plugins/)
- [PDK Reference](#pdk)
- [Host Functions](#host-functions)
- [Examples](#examples)

---

## Plugin Development Kit (PDK) {#pdk}

The PRX PDK is a Rust crate that provides the types, traits, and macros needed to build PRX plugins. It handles serialization, host function bindings, and the plugin lifecycle.

### Installation

Add to your `Cargo.toml`:

```toml
[dependencies]
prx-pdk = "0.1"
```

### Core Traits

#### Tool

The `Tool` trait is used to register new tools that the agent can call:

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

The `Channel` trait adds new messaging channels:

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

The `Filter` trait processes messages before or after the LLM:

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "pre")]
fn content_filter(message: &str) -> Result<FilterAction, PluginError> {
    // Return FilterAction::Pass or FilterAction::Block
}
```

### Types

The PDK exports common types: `PluginError`, `FilterAction`, `ToolResult`, `ChannelMessage`, and `PluginConfig`.

### Related Pages

- [Developer Guide](/en/prx/plugins/developer-guide)
- [Host Functions](#host-functions)
- [Examples](#examples)

---

## Host Functions {#host-functions}

Host functions are the API surface exposed by PRX to WASM plugins. They provide controlled access to host capabilities like HTTP requests, file operations, and agent state.

### Available Host Functions

#### HTTP

| Function | Description | Permission |
|----------|-------------|-----------|
| `http_request(method, url, headers, body)` | Make an HTTP request | `net.http` |
| `http_get(url)` | Shorthand for GET request | `net.http` |
| `http_post(url, body)` | Shorthand for POST request | `net.http` |

#### Filesystem

| Function | Description | Permission |
|----------|-------------|-----------|
| `fs_read(path)` | Read a file | `fs.read` |
| `fs_write(path, data)` | Write a file | `fs.write` |
| `fs_list(path)` | List directory contents | `fs.read` |

#### Agent State

| Function | Description | Permission |
|----------|-------------|-----------|
| `memory_get(key)` | Read from agent memory | `agent.memory.read` |
| `memory_set(key, value)` | Write to agent memory | `agent.memory.write` |
| `config_get(key)` | Read plugin configuration | `agent.config` |

#### Logging

| Function | Description | Permission |
|----------|-------------|-----------|
| `log_info(msg)` | Log at info level | Always allowed |
| `log_warn(msg)` | Log at warn level | Always allowed |
| `log_error(msg)` | Log at error level | Always allowed |

### Permission Manifest

Each plugin declares required permissions in its manifest:

```toml
[permissions]
net.http = ["api.example.com"]
fs.read = ["/data/*"]
agent.memory.read = true
```

### Related Pages

- [Plugin Architecture](/en/prx/plugins/#architecture)
- [PDK Reference](#pdk)
- [Security Sandbox](/en/prx/security/#sandbox)

---

## Plugin Examples {#examples}

This page provides example plugins to help you get started with PRX plugin development.

### Example 1: Simple Tool Plugin

A tool plugin that converts text to uppercase:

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

### Example 2: HTTP API Tool

A tool plugin that fetches data from an external API:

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

### Example 3: Content Filter

A filter plugin that redacts sensitive information:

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

### Example 4: Plugin with Configuration

A plugin that reads from its configuration:

```rust
use prx_pdk::prelude::*;

#[prx_tool(name = "greet")]
fn greet(name: String) -> Result<String, PluginError> {
    let greeting = config_get("greeting").unwrap_or("Hello".to_string());
    Ok(format!("{}, {}!", greeting, name))
}
```

Configuration in `config.toml`:

```toml
[[plugins.registry]]
name = "greet"
path = "greet.wasm"
enabled = true

[plugins.registry.config]
greeting = "Welcome"
```

### Related Pages

- [Developer Guide](/en/prx/plugins/developer-guide)
- [PDK Reference](#pdk)
- [Host Functions](#host-functions)
