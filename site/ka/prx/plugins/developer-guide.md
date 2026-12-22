---
title: დანამატის დეველოპერის სახელმძღვანელო
description: ნაბიჯ-ნაბიჯ სახელმძღვანელო PRX დანამატების შესაქმნელად დანამატის განვითარების ნაკრებით.
---
# დანამატის დეველოპერის სახელმძღვანელო

ეს სახელმძღვანელო PRX დანამატის ნულიდან შექმნის პროცესს გაგივლით. დასრულებისას, გექნებათ მომუშავე ინსტრუმენტის დანამატი, რომელიც PRX-ში ჩაიტვირთება.

## წინაპირობები

- Rust ინსტრუმენტარიუმი `wasm32-wasi` სამიზნით
- PRX CLI დაყენებული
- WASM კონცეფციების ბაზისური ცოდნა

## პროექტის დაყენება

```bash
# WASM სამიზნის დაყენება
rustup target add wasm32-wasi

# ახალი დანამატის პროექტის შექმნა
cargo new --lib my-plugin
cd my-plugin
```

დაამატეთ PRX PDK თქვენს `Cargo.toml`-ში:

```toml
[dependencies]
prx-pdk = "0.1"

[lib]
crate-type = ["cdylib"]
```

## ინსტრუმენტის დანამატის დაწერა

მინიმალური ინსტრუმენტის დანამატი `Tool` თვისებას ახორციელებს:

```rust
use prx_pdk::prelude::*;

#[prx_tool]
fn hello(name: String) -> Result<String, PluginError> {
    Ok(format!("Hello, {}!", name))
}
```

## აწყობა

```bash
cargo build --target wasm32-wasi --release
```

კომპილირებული დანამატი `target/wasm32-wasi/release/my_plugin.wasm` ბილიკზე იქნება.

## ლოკალური ტესტირება

```bash
prx plugin install ./target/wasm32-wasi/release/my_plugin.wasm
prx plugin test my-plugin
```

## გამოქვეყნება

დანამატების გაზიარება `.wasm` ფაილებით ან დანამატის რეესტრში გამოქვეყნებით შეიძლება (მალე).

## დაკავშირებული გვერდები

- [დანამატის სისტემის მიმოხილვა](/ka/prx/plugins/)
- [PDK მითითება](#pdk)
- [ჰოსტ ფუნქციები](#host-functions)
- [მაგალითები](#examples)

---

## დანამატის განვითარების ნაკრები (PDK) {#pdk}

PRX PDK არის Rust crate, რომელიც PRX დანამატების შესაქმნელად საჭირო ტიპებს, თვისებებსა და მაკროებს უზრუნველყოფს. იგი სერიალიზაციას, ჰოსტ ფუნქციების ბაინდინგებსა და დანამატის სიცოცხლის ციკლს ამუშავებს.

### ინსტალაცია

დაამატეთ თქვენს `Cargo.toml`-ში:

```toml
[dependencies]
prx-pdk = "0.1"
```

### ძირითადი თვისებები

#### Tool

`Tool` თვისება ახალი ინსტრუმენტების რეგისტრაციისთვის გამოიყენება, რომლებსაც აგენტი გამოიძახებს:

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

`Channel` თვისება ახალ შეტყობინებების არხებს ამატებს:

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

`Filter` თვისება შეტყობინებებს LLM-მდე ან მის შემდეგ ამუშავებს:

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "pre")]
fn content_filter(message: &str) -> Result<FilterAction, PluginError> {
    // დააბრუნეთ FilterAction::Pass ან FilterAction::Block
}
```

### ტიპები

PDK საერთო ტიპებს ექსპორტირებს: `PluginError`, `FilterAction`, `ToolResult`, `ChannelMessage` და `PluginConfig`.

### დაკავშირებული გვერდები

- [დეველოპერის სახელმძღვანელო](/ka/prx/plugins/developer-guide)
- [ჰოსტ ფუნქციები](#host-functions)
- [მაგალითები](#examples)

---

## ჰოსტ ფუნქციები {#host-functions}

ჰოსტ ფუნქციები PRX-ის მიერ WASM დანამატებისთვის გამოქვეყნებული API ზედაპირია. ისინი ჰოსტის შესაძლებლობებზე კონტროლირებულ წვდომას უზრუნველყოფს, როგორიცაა HTTP მოთხოვნები, ფაილის ოპერაციები და აგენტის მდგომარეობა.

### ხელმისაწვდომი ჰოსტ ფუნქციები

#### HTTP

| ფუნქცია | აღწერა | ნებართვა |
|---------|--------|----------|
| `http_request(method, url, headers, body)` | HTTP მოთხოვნის შესრულება | `net.http` |
| `http_get(url)` | GET მოთხოვნის შემოკლება | `net.http` |
| `http_post(url, body)` | POST მოთხოვნის შემოკლება | `net.http` |

#### ფაილური სისტემა

| ფუნქცია | აღწერა | ნებართვა |
|---------|--------|----------|
| `fs_read(path)` | ფაილის წაკითხვა | `fs.read` |
| `fs_write(path, data)` | ფაილის ჩაწერა | `fs.write` |
| `fs_list(path)` | დირექტორიის შინაარსის ჩამონათვალი | `fs.read` |

#### აგენტის მდგომარეობა

| ფუნქცია | აღწერა | ნებართვა |
|---------|--------|----------|
| `memory_get(key)` | აგენტის მეხსიერებიდან წაკითხვა | `agent.memory.read` |
| `memory_set(key, value)` | აგენტის მეხსიერებაში ჩაწერა | `agent.memory.write` |
| `config_get(key)` | დანამატის კონფიგურაციის წაკითხვა | `agent.config` |

#### ჟურნალირება

| ფუნქცია | აღწერა | ნებართვა |
|---------|--------|----------|
| `log_info(msg)` | info დონეზე ჟურნალირება | ყოველთვის ნებადართული |
| `log_warn(msg)` | warn დონეზე ჟურნალირება | ყოველთვის ნებადართული |
| `log_error(msg)` | error დონეზე ჟურნალირება | ყოველთვის ნებადართული |

### ნებართვების მანიფესტი

ყოველი დანამატი საჭირო ნებართვებს მანიფესტში აცხადებს:

```toml
[permissions]
net.http = ["api.example.com"]
fs.read = ["/data/*"]
agent.memory.read = true
```

### დაკავშირებული გვერდები

- [დანამატის არქიტექტურა](/ka/prx/plugins/#architecture)
- [PDK მითითება](#pdk)
- [უსაფრთხოების სენდბოქსი](/ka/prx/security/#sandbox)

---

## დანამატის მაგალითები {#examples}

ეს გვერდი მაგალითი დანამატებს წარმოადგენს PRX დანამატის შექმნის დასაწყებად.

### მაგალითი 1: მარტივი ინსტრუმენტის დანამატი

ინსტრუმენტის დანამატი, რომელიც ტექსტს ზედა რეგისტრში გარდაქმნის:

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

### მაგალითი 2: HTTP API ინსტრუმენტი

ინსტრუმენტის დანამატი, რომელიც გარე API-დან მონაცემებს იღებს:

```rust
use prx_pdk::prelude::*;

#[prx_tool(
    name = "github_stars",
    description = "Get star count for a GitHub repository"
)]
fn github_stars(repo: String) -> Result<String, PluginError> {
    let url = format!("https://api.github.com/repos/{}", repo);
    let resp = http_get(&url)?;
    // ვარსკვლავების რაოდენობის გარჩევა და დაბრუნება
    Ok(resp.body)
}
```

### მაგალითი 3: შინაარსის ფილტრი

ფილტრის დანამატი, რომელიც მგრძნობიარე ინფორმაციას რედაქტირებს:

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

### მაგალითი 4: დანამატი კონფიგურაციით

დანამატი, რომელიც თავის კონფიგურაციას კითხულობს:

```rust
use prx_pdk::prelude::*;

#[prx_tool(name = "greet")]
fn greet(name: String) -> Result<String, PluginError> {
    let greeting = config_get("greeting").unwrap_or("Hello".to_string());
    Ok(format!("{}, {}!", greeting, name))
}
```

კონფიგურაცია `config.toml`-ში:

```toml
[[plugins.registry]]
name = "greet"
path = "greet.wasm"
enabled = true

[plugins.registry.config]
greeting = "Welcome"
```

### დაკავშირებული გვერდები

- [დეველოპერის სახელმძღვანელო](/ka/prx/plugins/developer-guide)
- [PDK მითითება](#pdk)
- [ჰოსტ ფუნქციები](#host-functions)
