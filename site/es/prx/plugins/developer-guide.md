---
title: Guia del desarrollador de plugins
description: Guia paso a paso para desarrollar plugins de PRX usando el Kit de Desarrollo de Plugins.
---
# Guia del desarrollador de plugins

Esta guia te lleva a traves de la creacion de un plugin de PRX desde cero. Al final, tendras un plugin de herramienta funcional que puede cargarse en PRX.

## Requisitos previos

- Toolchain de Rust con el target `wasm32-wasi`
- CLI de PRX instalado
- Familiaridad basica con conceptos WASM

## Configuracion del proyecto

```bash
# Install the WASM target
rustup target add wasm32-wasi

# Create a new plugin project
cargo new --lib my-plugin
cd my-plugin
```

Agrega el PDK de PRX a tu `Cargo.toml`:

```toml
[dependencies]
prx-pdk = "0.1"

[lib]
crate-type = ["cdylib"]
```

## Escribir un plugin de herramienta

Un plugin de herramienta minimo implementa el trait `Tool`:

```rust
use prx_pdk::prelude::*;

#[prx_tool]
fn hello(name: String) -> Result<String, PluginError> {
    Ok(format!("Hello, {}!", name))
}
```

## Compilar

```bash
cargo build --target wasm32-wasi --release
```

El plugin compilado estara en `target/wasm32-wasi/release/my_plugin.wasm`.

## Probar localmente

```bash
prx plugin install ./target/wasm32-wasi/release/my_plugin.wasm
prx plugin test my-plugin
```

## Publicar

Los plugins pueden compartirse como archivos `.wasm` o publicarse en un registro de plugins (proximamente).

## Paginas relacionadas

- [Vision general del sistema de plugins](/es/prx/plugins/)
- [Referencia del PDK](#pdk)
- [Funciones del host](#host-functions)
- [Ejemplos](#examples)

---

## Kit de Desarrollo de Plugins (PDK) {#pdk}

El PDK de PRX es un crate de Rust que proporciona los tipos, traits y macros necesarios para construir plugins de PRX. Maneja la serializacion, vinculaciones de funciones del host y el ciclo de vida del plugin.

### Instalacion

Agregar a tu `Cargo.toml`:

```toml
[dependencies]
prx-pdk = "0.1"
```

### Traits principales

#### Tool

El trait `Tool` se usa para registrar nuevas herramientas que el agente puede llamar:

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

El trait `Channel` agrega nuevos canales de mensajeria:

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

El trait `Filter` procesa mensajes antes o despues del LLM:

```rust
use prx_pdk::prelude::*;

#[prx_filter(stage = "pre")]
fn content_filter(message: &str) -> Result<FilterAction, PluginError> {
    // Return FilterAction::Pass or FilterAction::Block
}
```

### Tipos

El PDK exporta tipos comunes: `PluginError`, `FilterAction`, `ToolResult`, `ChannelMessage` y `PluginConfig`.

### Paginas relacionadas

- [Guia del desarrollador](/es/prx/plugins/developer-guide)
- [Funciones del host](#host-functions)
- [Ejemplos](#examples)

---

## Funciones del host {#host-functions}

Las funciones del host son la superficie de API expuesta por PRX a los plugins WASM. Proporcionan acceso controlado a capacidades del host como solicitudes HTTP, operaciones de archivos y estado del agente.

### Funciones del host disponibles

#### HTTP

| Funcion | Descripcion | Permiso |
|---------|-------------|---------|
| `http_request(method, url, headers, body)` | Realizar una solicitud HTTP | `net.http` |
| `http_get(url)` | Atajo para solicitud GET | `net.http` |
| `http_post(url, body)` | Atajo para solicitud POST | `net.http` |

#### Sistema de archivos

| Funcion | Descripcion | Permiso |
|---------|-------------|---------|
| `fs_read(path)` | Leer un archivo | `fs.read` |
| `fs_write(path, data)` | Escribir un archivo | `fs.write` |
| `fs_list(path)` | Listar contenido del directorio | `fs.read` |

#### Estado del agente

| Funcion | Descripcion | Permiso |
|---------|-------------|---------|
| `memory_get(key)` | Leer de la memoria del agente | `agent.memory.read` |
| `memory_set(key, value)` | Escribir en la memoria del agente | `agent.memory.write` |
| `config_get(key)` | Leer configuracion del plugin | `agent.config` |

#### Registro

| Funcion | Descripcion | Permiso |
|---------|-------------|---------|
| `log_info(msg)` | Registrar a nivel info | Siempre permitido |
| `log_warn(msg)` | Registrar a nivel warn | Siempre permitido |
| `log_error(msg)` | Registrar a nivel error | Siempre permitido |

### Manifiesto de permisos

Cada plugin declara los permisos requeridos en su manifiesto:

```toml
[permissions]
net.http = ["api.example.com"]
fs.read = ["/data/*"]
agent.memory.read = true
```

### Paginas relacionadas

- [Arquitectura de plugins](/es/prx/plugins/#architecture)
- [Referencia del PDK](#pdk)
- [Sandbox de seguridad](/es/prx/security/#sandbox)

---

## Ejemplos de plugins {#examples}

Esta pagina proporciona plugins de ejemplo para ayudarte a comenzar con el desarrollo de plugins de PRX.

### Ejemplo 1: Plugin de herramienta simple

Un plugin de herramienta que convierte texto a mayusculas:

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

### Ejemplo 2: Herramienta de API HTTP

Un plugin de herramienta que obtiene datos de una API externa:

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

### Ejemplo 3: Filtro de contenido

Un plugin de filtro que redacta informacion sensible:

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

### Ejemplo 4: Plugin con configuracion

Un plugin que lee de su configuracion:

```rust
use prx_pdk::prelude::*;

#[prx_tool(name = "greet")]
fn greet(name: String) -> Result<String, PluginError> {
    let greeting = config_get("greeting").unwrap_or("Hello".to_string());
    Ok(format!("{}, {}!", greeting, name))
}
```

Configuracion en `config.toml`:

```toml
[[plugins.registry]]
name = "greet"
path = "greet.wasm"
enabled = true

[plugins.registry.config]
greeting = "Welcome"
```

### Paginas relacionadas

- [Guia del desarrollador](/es/prx/plugins/developer-guide)
- [Referencia del PDK](#pdk)
- [Funciones del host](#host-functions)
