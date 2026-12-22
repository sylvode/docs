---
title: 플러그인 개발자 가이드
description: 플러그인 개발 키트를 사용하여 PRX 플러그인을 개발하는 단계별 가이드입니다.
---
# 플러그인 개발자 가이드

이 가이드는 PRX 플러그인을 처음부터 만드는 과정을 안내합니다. 이 가이드를 마치면 PRX에 로드할 수 있는 동작하는 도구 플러그인을 갖게 됩니다.

## 사전 요구 사항

- `wasm32-wasi` 타겟이 포함된 Rust 툴체인
- PRX CLI 설치
- WASM 개념에 대한 기본 이해

## 프로젝트 설정

```bash
# WASM 타겟 설치
rustup target add wasm32-wasi

# 새 플러그인 프로젝트 생성
cargo new --lib my-plugin
cd my-plugin
```

`Cargo.toml`에 PRX PDK를 추가합니다:

```toml
[dependencies]
prx-pdk = "0.1"

[lib]
crate-type = ["cdylib"]
```

## 도구 플러그인 작성

최소한의 도구 플러그인은 `Tool` 트레이트를 구현합니다:

```rust
use prx_pdk::prelude::*;

#[prx_tool]
fn hello(name: String) -> Result<String, PluginError> {
    Ok(format!("Hello, {}!", name))
}
```

## 빌드

```bash
cargo build --target wasm32-wasi --release
```

컴파일된 플러그인은 `target/wasm32-wasi/release/my_plugin.wasm`에 있습니다.

## 로컬 테스트

```bash
prx plugin install ./target/wasm32-wasi/release/my_plugin.wasm
prx plugin test my-plugin
```

## 배포

플러그인은 `.wasm` 파일로 공유하거나 플러그인 레지스트리에 배포할 수 있습니다 (곧 제공 예정).

## 관련 페이지

- [플러그인 시스템 개요](/ko/prx/plugins/)
- [PDK 레퍼런스](#pdk)
- [호스트 함수](#host-functions)
- [예제](#examples)

---

## 플러그인 개발 키트 (PDK) {#pdk}

PRX PDK는 PRX 플러그인을 빌드하는 데 필요한 타입, 트레이트, 매크로를 제공하는 Rust 크레이트입니다. 직렬화, 호스트 함수 바인딩, 플러그인 생명주기를 처리합니다.

### 설치

`Cargo.toml`에 추가합니다:

```toml
[dependencies]
prx-pdk = "0.1"
```

### 핵심 트레이트

#### Tool

`Tool` 트레이트는 에이전트가 호출할 수 있는 새 도구를 등록하는 데 사용됩니다:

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

`Channel` 트레이트는 새 메시징 채널을 추가합니다:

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

`Filter` 트레이트는 LLM 전후로 메시지를 처리합니다:

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "pre")]
fn content_filter(message: &str) -> Result<FilterAction, PluginError> {
    // FilterAction::Pass 또는 FilterAction::Block 반환
}
```

### 타입

PDK는 `PluginError`, `FilterAction`, `ToolResult`, `ChannelMessage`, `PluginConfig` 등의 공통 타입을 내보냅니다.

### 관련 페이지

- [개발자 가이드](/ko/prx/plugins/developer-guide)
- [호스트 함수](#host-functions)
- [예제](#examples)

---

## 호스트 함수 {#host-functions}

호스트 함수는 PRX가 WASM 플러그인에 노출하는 API 표면입니다. HTTP 요청, 파일 작업, 에이전트 상태 등 호스트 기능에 대한 제어된 접근을 제공합니다.

### 사용 가능한 호스트 함수

#### HTTP

| 함수 | 설명 | 권한 |
|------|------|------|
| `http_request(method, url, headers, body)` | HTTP 요청 수행 | `net.http` |
| `http_get(url)` | GET 요청 단축어 | `net.http` |
| `http_post(url, body)` | POST 요청 단축어 | `net.http` |

#### 파일시스템

| 함수 | 설명 | 권한 |
|------|------|------|
| `fs_read(path)` | 파일 읽기 | `fs.read` |
| `fs_write(path, data)` | 파일 쓰기 | `fs.write` |
| `fs_list(path)` | 디렉터리 내용 나열 | `fs.read` |

#### 에이전트 상태

| 함수 | 설명 | 권한 |
|------|------|------|
| `memory_get(key)` | 에이전트 메모리에서 읽기 | `agent.memory.read` |
| `memory_set(key, value)` | 에이전트 메모리에 쓰기 | `agent.memory.write` |
| `config_get(key)` | 플러그인 설정 읽기 | `agent.config` |

#### 로깅

| 함수 | 설명 | 권한 |
|------|------|------|
| `log_info(msg)` | info 레벨로 로그 | 항상 허용 |
| `log_warn(msg)` | warn 레벨로 로그 | 항상 허용 |
| `log_error(msg)` | error 레벨로 로그 | 항상 허용 |

### 권한 매니페스트

각 플러그인은 매니페스트에 필요한 권한을 선언합니다:

```toml
[permissions]
net.http = ["api.example.com"]
fs.read = ["/data/*"]
agent.memory.read = true
```

### 관련 페이지

- [플러그인 아키텍처](/ko/prx/plugins/#architecture)
- [PDK 레퍼런스](#pdk)
- [보안 샌드박스](/ko/prx/security/#sandbox)

---

## 플러그인 예제 {#examples}

이 페이지는 PRX 플러그인 개발을 시작하는 데 도움이 되는 예제 플러그인을 제공합니다.

### 예제 1: 간단한 도구 플러그인

텍스트를 대문자로 변환하는 도구 플러그인:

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

### 예제 2: HTTP API 도구

외부 API에서 데이터를 가져오는 도구 플러그인:

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "github_stars",
    description = "Get star count for a GitHub repository"
)]
fn github_stars(repo: String) -> Result<String, PluginError> {
    let url = format!("https://api.github.com/repos/{}", repo);
    let resp = http_get(&url)?;
    // 파싱하고 스타 수 반환
    Ok(resp.body)
}
```

### 예제 3: 콘텐츠 필터

민감한 정보를 마스킹하는 필터 플러그인:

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

### 예제 4: 설정이 포함된 플러그인

자체 설정을 읽는 플러그인:

```rust
use prx_pdk::prelude::*;

#[prx_tool(name = "greet")]
fn greet(name: String) -> Result<String, PluginError> {
    let greeting = config_get("greeting").unwrap_or("Hello".to_string());
    Ok(format!("{}, {}!", greeting, name))
}
```

`config.toml`의 설정:

```toml
[[plugins.registry]]
name = "greet"
path = "greet.wasm"
enabled = true

[plugins.registry.config]
greeting = "Welcome"
```

### 관련 페이지

- [개발자 가이드](/ko/prx/plugins/developer-guide)
- [PDK 레퍼런스](#pdk)
- [호스트 함수](#host-functions)
