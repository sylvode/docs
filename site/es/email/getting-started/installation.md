---
title: Instalación
description: "Instala Email desde el código fuente, añádelo como dependencia de Cargo, o compila el plugin WASM para integración con el runtime de PRX."
---
# Instalación

Email puede usarse como dependencia de biblioteca Rust, compilarse desde el código fuente para uso independiente, o compilarse como plugin WASM para el runtime de PRX.

::: tip Recomendado
Para la mayoría de usuarios, añadir Email como **dependencia de Cargo** es la forma más rápida de integrar capacidades de email en tu proyecto Rust.
:::

## Prerrequisitos

| Requisito | Mínimo | Notas |
|-----------|--------|-------|
| Rust | 1.85.0 (edición 2024) | Requerido para todos los métodos de instalación |
| Git | 2.30+ | Para clonar el repositorio |
| SQLite | bundled | Incluido via característica bundled de `rusqlite`; no se necesita SQLite del sistema |
| Objetivo `wasm32-wasip1` | latest | Solo necesario para compilación del plugin WASM |

## Método 1: Dependencia de Cargo (Recomendado)

Añade Email al `Cargo.toml` de tu proyecto:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

Esto descarga la biblioteca y todas las dependencias incluyendo `rusqlite` (SQLite bundled), `imap`, `lettre` y `mail-parser`.

::: warning Dependencias de Compilación
La característica bundled de `rusqlite` compila SQLite desde código fuente C. En Debian/Ubuntu puede necesitar:
```bash
sudo apt install -y build-essential pkg-config
```
En macOS, se requieren las Xcode Command Line Tools:
```bash
xcode-select --install
```
:::

## Método 2: Compilar desde el Código Fuente

Clona el repositorio y compila en modo release:

```bash
git clone https://github.com/sylvode/email.git
cd email
cargo build --release
```

Ejecuta la suite de pruebas para verificar que todo funciona:

```bash
cargo test
```

Ejecuta clippy para validación de linting:

```bash
cargo clippy -- -D warnings
```

## Método 3: Plugin WASM

El plugin WASM permite que Email se ejecute dentro del runtime de PRX como un módulo WebAssembly en sandbox. El plugin usa WIT (WebAssembly Interface Types) para definir interfaces de host-call.

### Compilar el Plugin WASM

```bash
cd prx_email

# Add the WASM target
rustup target add wasm32-wasip1

# Build the plugin
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

El plugin compilado se encuentra en `wasm-plugin/target/wasm32-wasip1/release/prx_email_plugin.wasm`.

Alternativamente, usa el script de compilación:

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### Configuración del Plugin

El plugin WASM incluye un manifiesto `plugin.toml` en el directorio `wasm-plugin/` que define los metadatos y capacidades del plugin.

### Interruptor de Seguridad de Red

Por defecto, el plugin WASM se ejecuta con **operaciones de red reales deshabilitadas**. Para habilitar conexiones IMAP/SMTP reales desde el contexto WASM:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

Cuando está deshabilitado, las operaciones dependientes de red (`email.sync`, `email.send`, `email.reply`) devuelven un error controlado con una indicación de guarda. Esta es una medida de seguridad para prevenir acceso de red no intencionado desde plugins en sandbox.

## Dependencias

Email usa las siguientes dependencias clave:

| Crate | Versión | Propósito |
|-------|---------|-----------|
| `rusqlite` | 0.31 | Base de datos SQLite con compilación bundled de C |
| `imap` | 2.4 | Cliente IMAP para sincronización de bandeja de entrada |
| `lettre` | 0.11 | Cliente SMTP para envío de email |
| `mail-parser` | 0.10 | Análisis de mensajes MIME |
| `rustls` | 0.23 | TLS para conexiones IMAP |
| `rustls-connector` | 0.20 | Envolvente de stream TLS |
| `serde` / `serde_json` | 1.0 | Serialización para modelos y respuestas de API |
| `sha2` | 0.10 | SHA-256 para Message-IDs de respaldo |
| `base64` | 0.22 | Codificación Base64 para adjuntos |
| `thiserror` | 1.0 | Derivación de tipos de error |

Todas las conexiones TLS usan `rustls` (Rust puro) -- sin dependencia de OpenSSL.

## Verificar la Instalación

Después de compilar, verifica que la biblioteca compila y las pruebas pasan:

```bash
cargo check
cargo test
```

Salida esperada:

```
running 7 tests
test plugin::email_plugin::tests::parse_mime_extracts_text_html_and_attachments ... ok
test plugin::email_plugin::tests::references_chain_appends_parent_message_id ... ok
test plugin::email_plugin::tests::reply_sets_in_reply_to_header_on_outbox ... ok
test plugin::email_plugin::tests::parse_mime_fallback_message_id_is_stable_and_unique ... ok
test plugin::email_plugin::tests::list_search_reject_out_of_range_limit ... ok
test plugin::email_plugin::tests::run_sync_runner_respects_max_concurrency_cap ... ok
test plugin::email_plugin::tests::reload_auth_from_env_updates_tokens ... ok

test result: ok. 7 passed; 0 failed; 0 ignored
```

## Siguientes Pasos

- [Inicio Rápido](#quickstart) -- Configura tu primera cuenta de email y envía un mensaje
- [Gestión de Cuentas](/es/email/accounts/) -- Configura IMAP, SMTP y OAuth
- [Plugins WASM](/es/email/storage/#plugins) -- Aprende sobre la interfaz de plugin WASM

---

## Inicio Rápido {#quickstart}

Esta guía te lleva de cero a una configuración de email funcional en menos de 5 minutos. Al final, tendrás Email configurado con una cuenta, la bandeja de entrada sincronizada y un email de prueba enviado.

::: tip Prerrequisitos
Necesitas Rust 1.85+ instalado. Consulta la [Guía de Instalación](/es/email/getting-started/installation) para dependencias de compilación.
:::

### Paso 1: Añadir Email a tu Proyecto

Crea un nuevo proyecto Rust o añade a uno existente:

```bash
cargo new my-email-app
cd my-email-app
```

Añade la dependencia a `Cargo.toml`:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

### Paso 2: Inicializar la Base de Datos

Email usa SQLite para toda la persistencia. Abre un store y ejecuta migraciones:

```rust
use prx_email::db::{EmailStore, EmailRepository, NewAccount};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Open (or create) a SQLite database file
    let store = EmailStore::open("./email.db")?;

    // Run migrations to create all tables
    store.migrate()?;

    // Create a repository for database operations
    let repo = EmailRepository::new(&store);

    println!("Database initialized successfully.");
    Ok(())
}
```

La base de datos se crea con modo WAL, claves foráneas habilitadas y un timeout de espera ocupada de 5 segundos por defecto.

### Paso 3: Crear una Cuenta de Email

```rust
let now = std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)?
    .as_secs() as i64;

let account_id = repo.create_account(&NewAccount {
    email: "you@example.com".to_string(),
    display_name: Some("Your Name".to_string()),
    now_ts: now,
})?;

println!("Created account ID: {}", account_id);
```

### Paso 4: Configurar el Transporte y Crear el Plugin

```rust
use prx_email::plugin::{
    EmailPlugin, EmailTransportConfig, ImapConfig, SmtpConfig,
    AuthConfig, AttachmentPolicy,
};

let config = EmailTransportConfig {
    imap: ImapConfig {
        host: "imap.example.com".to_string(),
        port: 993,
        user: "you@example.com".to_string(),
        auth: AuthConfig {
            password: Some("your-app-password".to_string()),
            oauth_token: None,
        },
    },
    smtp: SmtpConfig {
        host: "smtp.example.com".to_string(),
        port: 465,
        user: "you@example.com".to_string(),
        auth: AuthConfig {
            password: Some("your-app-password".to_string()),
            oauth_token: None,
        },
    },
    attachment_store: None,
    attachment_policy: AttachmentPolicy::default(),
};

let plugin = EmailPlugin::new_with_config(repo, config);
```

### Paso 5: Sincronizar tu Bandeja de Entrada

```rust
use prx_email::plugin::SyncRequest;

let result = plugin.sync(SyncRequest {
    account_id,
    folder: Some("INBOX".to_string()),
    cursor: None,
    now_ts: now,
    max_messages: 50,
});

match result {
    Ok(()) => println!("Inbox synced successfully."),
    Err(e) => eprintln!("Sync failed: {:?}", e),
}
```

### Paso 6: Listar Mensajes

```rust
use prx_email::plugin::ListMessagesRequest;

let messages = plugin.list(ListMessagesRequest {
    account_id,
    limit: 10,
})?;

for msg in &messages {
    println!(
        "[{}] {} - {}",
        msg.message_id,
        msg.sender.as_deref().unwrap_or("unknown"),
        msg.subject.as_deref().unwrap_or("(no subject)"),
    );
}
```

### Paso 7: Enviar un Email

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id,
    to: "recipient@example.com".to_string(),
    subject: "Hello from Email".to_string(),
    body_text: "This is a test email sent via Email.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});

if response.ok {
    let result = response.data.as_ref().unwrap();
    println!("Sent! Outbox ID: {}, Status: {}", result.outbox_id, result.status);
} else {
    let error = response.error.as_ref().unwrap();
    eprintln!("Send failed: {:?} - {}", error.code, error.message);
}
```

### Paso 8: Comprobar Métricas

```rust
let metrics = plugin.metrics_snapshot();
println!("Sync attempts: {}", metrics.sync_attempts);
println!("Sync success:  {}", metrics.sync_success);
println!("Sync failures: {}", metrics.sync_failures);
println!("Send failures: {}", metrics.send_failures);
println!("Retry count:   {}", metrics.retry_count);
```

### Lo Que Tienes Ahora

Después de completar estos pasos, tu aplicación tiene:

| Componente | Estado |
|-----------|--------|
| Base de datos SQLite | Inicializada con esquema completo |
| Cuenta de email | Creada y configurada |
| Sincronización IMAP | Conectada y obteniendo mensajes |
| Buzón de salida SMTP | Listo con pipeline de envío atómico |
| Métricas | Rastreando operaciones de sincronización y envío |

### Ajustes Comunes de Proveedores

| Proveedor | Host IMAP | Puerto IMAP | Host SMTP | Puerto SMTP | Auth |
|-----------|-----------|-------------|-----------|-------------|------|
| Gmail | `imap.gmail.com` | 993 | `smtp.gmail.com` | 465 | Contraseña de app u OAuth |
| Outlook | `outlook.office365.com` | 993 | `smtp.office365.com` | 587 | OAuth (recomendado) |
| Yahoo | `imap.mail.yahoo.com` | 993 | `smtp.mail.yahoo.com` | 465 | Contraseña de app |
| Fastmail | `imap.fastmail.com` | 993 | `smtp.fastmail.com` | 465 | Contraseña de app |

::: warning Gmail
Gmail requiere una **Contraseña de App** (con 2FA habilitado) u **OAuth 2.0**. Las contraseñas regulares no funcionan con IMAP/SMTP. Consulta la [Guía OAuth](/es/email/accounts/#oauth) para instrucciones de configuración.
:::

### Siguientes Pasos

- [Configuración IMAP](/es/email/accounts/#imap) -- Ajustes IMAP avanzados y sincronización de múltiples carpetas
- [Configuración SMTP](/es/email/accounts/#smtp) -- Pipeline de buzón de salida, lógica de reintento y manejo de adjuntos
- [Autenticación OAuth](/es/email/accounts/#oauth) -- Configura OAuth para Gmail y Outlook
- [Almacenamiento SQLite](/es/email/storage/) -- Ajuste de base de datos y planificación de capacidad
