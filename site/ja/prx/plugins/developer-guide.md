---
title: プラグイン開発者ガイド
description: プラグイン開発キットを使用した PRX プラグインの開発ステップバイステップガイド
---
# プラグイン開発者ガイド

このガイドでは、PRX プラグインをゼロから作成する手順を説明します。最終的に、PRX にロードできる動作するツールプラグインが完成します。

## 前提条件

- `wasm32-wasi` ターゲット付きの Rust ツールチェーン
- PRX CLI がインストール済み
- WASM の基本的な概念への理解

## プロジェクトセットアップ

```bash
# WASM ターゲットをインストール
rustup target add wasm32-wasi

# 新しいプラグインプロジェクトを作成
cargo new --lib my-plugin
cd my-plugin
```

`Cargo.toml` に PRX PDK を追加:

```toml
[dependencies]
prx-pdk = "0.1"

[lib]
crate-type = ["cdylib"]
```

## ツールプラグインの作成

最小限のツールプラグインは `Tool` トレイトを実装します:

```rust
use prx_pdk::prelude::*;

#[prx_tool]
fn hello(name: String) -> Result<String, PluginError> {
    Ok(format!("Hello, {}!", name))
}
```

## ビルド

```bash
cargo build --target wasm32-wasi --release
```

コンパイルされたプラグインは `target/wasm32-wasi/release/my_plugin.wasm` にあります。

## ローカルテスト

```bash
prx plugin install ./target/wasm32-wasi/release/my_plugin.wasm
prx plugin test my-plugin
```

## 公開

プラグインは `.wasm` ファイルとして共有するか、プラグインレジストリに公開できます（近日公開）。

## 関連ページ

- [プラグインシステム概要](/ja/prx/plugins/)
- [PDK リファレンス](#pdk)
- [ホスト関数](#host-functions)
- [プラグインの例](#examples)

---

## プラグイン開発キット（PDK） {#pdk}

PRX PDK は PRX プラグインのビルドに必要な型、トレイト、マクロを提供する Rust クレートです。シリアライゼーション、ホスト関数バインディング、プラグインライフサイクルを処理します。

### インストール

`Cargo.toml` に追加:

```toml
[dependencies]
prx-pdk = "0.1"
```

### コアトレイト

#### Tool

`Tool` トレイトはエージェントが呼び出せる新しいツールの登録に使用されます:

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

`Channel` トレイトは新しいメッセージングチャネルを追加します:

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

`Filter` トレイトは LLM の前後にメッセージを処理します:

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "pre")]
fn content_filter(message: &str) -> Result<FilterAction, PluginError> {
    // FilterAction::Pass or FilterAction::Block を返却
}
```

### 型

PDK は一般的な型をエクスポートします: `PluginError`、`FilterAction`、`ToolResult`、`ChannelMessage`、`PluginConfig`。

### 関連ページ

- [開発者ガイド](/ja/prx/plugins/developer-guide)
- [ホスト関数](#host-functions)
- [プラグインの例](#examples)

---

## ホスト関数 {#host-functions}

ホスト関数は PRX が WASM プラグインに公開する API サーフェスです。HTTP リクエスト、ファイル操作、エージェント状態などのホスト機能への制御されたアクセスを提供します。

### 利用可能なホスト関数

#### HTTP

| 関数 | 説明 | 権限 |
|----------|-------------|-----------|
| `http_request(method, url, headers, body)` | HTTP リクエストを実行 | `net.http` |
| `http_get(url)` | GET リクエストのショートハンド | `net.http` |
| `http_post(url, body)` | POST リクエストのショートハンド | `net.http` |

#### ファイルシステム

| 関数 | 説明 | 権限 |
|----------|-------------|-----------|
| `fs_read(path)` | ファイルを読み取り | `fs.read` |
| `fs_write(path, data)` | ファイルに書き込み | `fs.write` |
| `fs_list(path)` | ディレクトリの内容を一覧表示 | `fs.read` |

#### エージェント状態

| 関数 | 説明 | 権限 |
|----------|-------------|-----------|
| `memory_get(key)` | エージェントメモリから読み取り | `agent.memory.read` |
| `memory_set(key, value)` | エージェントメモリに書き込み | `agent.memory.write` |
| `config_get(key)` | プラグイン設定を読み取り | `agent.config` |

#### ログ

| 関数 | 説明 | 権限 |
|----------|-------------|-----------|
| `log_info(msg)` | info レベルでログ記録 | 常に許可 |
| `log_warn(msg)` | warn レベルでログ記録 | 常に許可 |
| `log_error(msg)` | error レベルでログ記録 | 常に許可 |

### 権限マニフェスト

各プラグインはマニフェストで必要な権限を宣言します:

```toml
[permissions]
net.http = ["api.example.com"]
fs.read = ["/data/*"]
agent.memory.read = true
```

### 関連ページ

- [プラグインアーキテクチャ](/ja/prx/plugins/#architecture)
- [PDK リファレンス](#pdk)
- [セキュリティサンドボックス](/ja/prx/security/#sandbox)

---

## プラグインの例 {#examples}

このページでは、PRX プラグイン開発を始めるための参考となるサンプルプラグインを提供します。

### 例 1: シンプルなツールプラグイン

テキストを大文字に変換するツールプラグイン:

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

### 例 2: HTTP API ツール

外部 API からデータを取得するツールプラグイン:

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "github_stars",
    description = "Get star count for a GitHub repository"
)]
fn github_stars(repo: String) -> Result<String, PluginError> {
    let url = format!("https://api.github.com/repos/{}", repo);
    let resp = http_get(&url)?;
    // スター数をパースして返却
    Ok(resp.body)
}
```

### 例 3: コンテンツフィルター

機密情報をリダクトするフィルタープラグイン:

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

### 例 4: 設定付きプラグイン

設定から読み取るプラグイン:

```rust
use prx_pdk::prelude::*;

#[prx_tool(name = "greet")]
fn greet(name: String) -> Result<String, PluginError> {
    let greeting = config_get("greeting").unwrap_or("Hello".to_string());
    Ok(format!("{}, {}!", greeting, name))
}
```

`config.toml` での設定:

```toml
[[plugins.registry]]
name = "greet"
path = "greet.wasm"
enabled = true

[plugins.registry.config]
greeting = "Welcome"
```

### 関連ページ

- [開発者ガイド](/ja/prx/plugins/developer-guide)
- [PDK リファレンス](#pdk)
- [ホスト関数](#host-functions)
