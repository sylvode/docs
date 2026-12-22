---
title: Gestión de Cuentas
description: "Crea, configura y gestiona cuentas de email en Email. Soporta configuraciones multi-cuenta con configuraciones IMAP/SMTP independientes."
---
# Gestión de Cuentas

Email soporta múltiples cuentas de email, cada una con su propia configuración IMAP y SMTP, credenciales de autenticación e indicadores de características. Las cuentas se almacenan en la base de datos SQLite y se identifican por un `account_id` único.

## Crear una Cuenta

Usa `EmailRepository` para crear una nueva cuenta:

```rust
use prx_email::db::{EmailRepository, NewAccount};

let account_id = repo.create_account(&NewAccount {
    email: "alice@example.com".to_string(),
    display_name: Some("Alice".to_string()),
    now_ts: current_timestamp(),
})?;
```

### Campos de la Cuenta

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | `i64` | Clave primaria auto-generada |
| `email` | `String` | Dirección de email (usada como usuario IMAP/SMTP) |
| `display_name` | `Option<String>` | Nombre legible por humanos para la cuenta |
| `created_at` | `i64` | Timestamp Unix de creación |
| `updated_at` | `i64` | Timestamp Unix de la última actualización |

## Recuperar una Cuenta

```rust
let account = repo.get_account(account_id)?;
if let Some(acct) = account {
    println!("Email: {}", acct.email);
    println!("Name: {}", acct.display_name.unwrap_or_default());
}
```

## Configuración Multi-Cuenta

Cada cuenta opera de forma independiente con su propia:

- **Conexión IMAP** -- Servidor, puerto y credenciales separados
- **Conexión SMTP** -- Servidor, puerto y credenciales separados
- **Carpetas** -- Lista de carpetas sincronizadas por cuenta
- **Estado de sincronización** -- Seguimiento de cursor por par cuenta/carpeta
- **Indicadores de características** -- Habilitación de características independiente
- **Buzón de salida** -- Cola de envío separada con seguimiento por mensaje

```rust
// Account 1: Gmail with OAuth
let gmail_id = repo.create_account(&NewAccount {
    email: "alice@gmail.com".to_string(),
    display_name: Some("Alice (Gmail)".to_string()),
    now_ts: now,
})?;

// Account 2: Work email with password
let work_id = repo.create_account(&NewAccount {
    email: "alice@company.com".to_string(),
    display_name: Some("Alice (Work)".to_string()),
    now_ts: now,
})?;
```

## Indicadores de Características

Email usa indicadores de características para controlar qué capacidades están habilitadas por cuenta. Esto soporta el despliegue gradual de nuevas características.

### Indicadores de Características Disponibles

| Indicador | Descripción |
|-----------|-------------|
| `inbox_read` | Permitir listar y leer mensajes |
| `inbox_search` | Permitir buscar mensajes |
| `email_send` | Permitir enviar nuevos emails |
| `email_reply` | Permitir responder emails |
| `outbox_retry` | Permitir reintentar mensajes fallidos del buzón de salida |

### Gestionar Indicadores de Características

```rust
// Enable a feature for a specific account
plugin.set_account_feature(account_id, "email_send", true, now)?;

// Disable a feature
plugin.set_account_feature(account_id, "email_send", false, now)?;

// Set the global default for all accounts
plugin.set_feature_default("inbox_read", true, now)?;

// Check if a feature is enabled
let enabled = plugin.is_feature_enabled(account_id, "email_send")?;
```

### Despliegue Basado en Porcentaje

Despliega características a un porcentaje de cuentas:

```rust
// Enable email_send for 50% of accounts
let enabled = plugin.apply_percentage_rollout(
    account_id,
    "email_send",
    50,  // percentage
    now,
)?;
println!("Feature enabled for this account: {}", enabled);
```

El despliegue usa `account_id % 100` para asignar cuentas a cubos de forma determinista, asegurando un comportamiento consistente entre reinicios.

## Gestión de Carpetas

Las carpetas se crean automáticamente durante la sincronización IMAP, o puedes crearlas manualmente:

```rust
use prx_email::db::NewFolder;

let folder_id = repo.create_folder(&NewFolder {
    account_id,
    name: "INBOX".to_string(),
    path: "INBOX".to_string(),
    now_ts: now,
})?;
```

### Listar Carpetas

```rust
let folders = repo.list_folders(account_id)?;
for folder in &folders {
    println!("{}: {} ({})", folder.id, folder.name, folder.path);
}
```

## Siguientes Pasos

- [Configuración IMAP](#imap) -- Configura las conexiones al servidor IMAP
- [Configuración SMTP](#smtp) -- Configura el pipeline de envío SMTP
- [Autenticación OAuth](#oauth) -- Configura OAuth para Gmail y Outlook

---

## Configuración IMAP {#imap}

Email se conecta a servidores IMAP sobre TLS usando la biblioteca `rustls`. Soporta autenticación por contraseña y XOAUTH2 para Gmail y Outlook. La sincronización de bandeja de entrada es basada en UID e incremental, con persistencia de cursor en la base de datos SQLite.

### Configuración IMAP Básica

```rust
use prx_email::plugin::{ImapConfig, AuthConfig};

let imap = ImapConfig {
    host: "imap.example.com".to_string(),
    port: 993,
    user: "you@example.com".to_string(),
    auth: AuthConfig {
        password: Some("your-app-password".to_string()),
        oauth_token: None,
    },
};
```

#### Campos de Configuración

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `host` | `String` | Sí | Nombre de host del servidor IMAP (no debe estar vacío) |
| `port` | `u16` | Sí | Puerto del servidor IMAP (típicamente 993 para TLS) |
| `user` | `String` | Sí | Nombre de usuario IMAP (generalmente la dirección de email) |
| `auth.password` | `Option<String>` | Uno de | Contraseña de app para IMAP LOGIN |
| `auth.oauth_token` | `Option<String>` | Uno de | Token de acceso OAuth para XOAUTH2 |

::: warning Autenticación
Exactamente uno de `password` u `oauth_token` debe estar establecido. Establecer ambos o ninguno resultará en un error de validación.
:::

### Ajustes Comunes de Proveedores

| Proveedor | Host | Puerto | Método de Auth |
|-----------|------|--------|----------------|
| Gmail | `imap.gmail.com` | 993 | Contraseña de app o XOAUTH2 |
| Outlook / Office 365 | `outlook.office365.com` | 993 | XOAUTH2 (recomendado) |
| Yahoo | `imap.mail.yahoo.com` | 993 | Contraseña de app |
| Fastmail | `imap.fastmail.com` | 993 | Contraseña de app |
| ProtonMail Bridge | `127.0.0.1` | 1143 | Contraseña del bridge |

### Sincronizar la Bandeja de Entrada

El método `sync` se conecta al servidor IMAP, selecciona una carpeta, obtiene nuevos mensajes por UID y los almacena en SQLite:

```rust
use prx_email::plugin::SyncRequest;

plugin.sync(SyncRequest {
    account_id: 1,
    folder: Some("INBOX".to_string()),
    cursor: None,        // Resume from last saved cursor
    now_ts: now,
    max_messages: 100,   // Fetch at most 100 messages per sync
})?;
```

#### Flujo de Sincronización

```mermaid
sequenceDiagram
    participant Plugin as EmailPlugin
    participant DB as SQLite
    participant IMAP as IMAP Server

    Plugin->>DB: Load sync cursor for account/folder
    Plugin->>IMAP: TLS Connect + Login/XOAUTH2
    Plugin->>IMAP: SELECT folder
    Plugin->>IMAP: UID SEARCH (from cursor+1)
    IMAP-->>Plugin: UID list
    loop Each UID
        Plugin->>IMAP: UID FETCH (RFC822)
        IMAP-->>Plugin: Raw message
        Plugin->>Plugin: Parse MIME (headers, body, attachments)
        Plugin->>DB: UPSERT message
    end
    Plugin->>DB: Update sync cursor
    Plugin->>IMAP: LOGOUT
```

#### Sincronización Incremental

Email usa cursores basados en UID para evitar re-obtener mensajes. Después de cada sincronización:

1. El UID más alto visto se guarda como cursor
2. La siguiente sincronización empieza desde `cursor + 1`
3. Los mensajes con pares `(account_id, message_id)` existentes se actualizan (UPSERT)

El cursor se almacena en la tabla `sync_state` con la clave compuesta `(account_id, folder_id)`.

### Sincronización Multi-Carpeta

Sincroniza múltiples carpetas para la misma cuenta:

```rust
for folder in &["INBOX", "Sent", "Drafts", "Archive"] {
    plugin.sync(SyncRequest {
        account_id,
        folder: Some(folder.to_string()),
        cursor: None,
        now_ts: now,
        max_messages: 100,
    })?;
}
```

### Programador de Sincronización

Para sincronización periódica, usa el runner de sincronización integrado:

```rust
use prx_email::plugin::{SyncJob, SyncRunnerConfig};

let jobs = vec![
    SyncJob { account_id: 1, folder: "INBOX".into(), max_messages: 100 },
    SyncJob { account_id: 1, folder: "Sent".into(), max_messages: 50 },
    SyncJob { account_id: 2, folder: "INBOX".into(), max_messages: 100 },
];

let config = SyncRunnerConfig {
    max_concurrency: 4,         // Max jobs per runner tick
    base_backoff_seconds: 10,   // Initial backoff on failure
    max_backoff_seconds: 300,   // Maximum backoff (5 minutes)
};

let report = plugin.run_sync_runner(&jobs, now, &config);
println!(
    "Run {}: attempted={}, succeeded={}, failed={}",
    report.run_id, report.attempted, report.succeeded, report.failed
);
```

#### Comportamiento del Programador

- **Límite de concurrencia**: Como máximo `max_concurrency` trabajos se ejecutan por ciclo
- **Retroceso por fallo**: Retroceso exponencial con fórmula `base * 2^fallos`, limitado en `max_backoff_seconds`
- **Verificación de vencimiento**: Los trabajos se omiten si su ventana de retroceso no ha transcurrido
- **Seguimiento de estado**: Por clave `cuenta::carpeta`, rastrea `(next_allowed_at, failure_count)`

### Análisis de Mensajes

Los mensajes entrantes se analizan usando el crate `mail-parser` con la siguiente extracción:

| Campo | Fuente | Notas |
|-------|--------|-------|
| `message_id` | Encabezado `Message-ID` | Recurre a SHA-256 de bytes raw |
| `subject` | Encabezado `Subject` | |
| `sender` | Primera dirección del encabezado `From` | |
| `recipients` | Todas las direcciones del encabezado `To` | Separadas por comas |
| `body_text` | Primera parte `text/plain` | |
| `body_html` | Primera parte `text/html` | Respaldo: extracción de sección raw |
| `snippet` | Primeros 120 caracteres de body_text o body_html | |
| `references_header` | Encabezado `References` | Para threading |
| `attachments` | Partes MIME de adjuntos | Metadatos serializados JSON |

### TLS

Todas las conexiones IMAP usan TLS vía `rustls` con el bundle de certificados `webpki-roots`. No hay opción para deshabilitar TLS o usar STARTTLS -- las conexiones siempre están cifradas desde el inicio.

### Siguientes Pasos

- [Configuración SMTP](#smtp) -- Configura el envío de email
- [Autenticación OAuth](#oauth) -- Configura XOAUTH2 para Gmail y Outlook
- [Almacenamiento SQLite](/es/email/storage/) -- Entiende el esquema de base de datos

---

## Configuración SMTP {#smtp}

Email envía email a través de SMTP usando el crate `lettre` con TLS `rustls`. El pipeline de buzón de salida usa un flujo de trabajo atómico de reclamación-envío-finalización para prevenir envíos duplicados, con reintento de retroceso exponencial y claves de idempotencia deterministas de Message-ID.

### Configuración SMTP Básica

```rust
use prx_email::plugin::{SmtpConfig, AuthConfig};

let smtp = SmtpConfig {
    host: "smtp.example.com".to_string(),
    port: 465,
    user: "you@example.com".to_string(),
    auth: AuthConfig {
        password: Some("your-app-password".to_string()),
        oauth_token: None,
    },
};
```

#### Campos de Configuración

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `host` | `String` | Sí | Nombre de host del servidor SMTP (no debe estar vacío) |
| `port` | `u16` | Sí | Puerto del servidor SMTP (465 para TLS implícito, 587 para STARTTLS) |
| `user` | `String` | Sí | Nombre de usuario SMTP (generalmente la dirección de email) |
| `auth.password` | `Option<String>` | Uno de | Contraseña para SMTP AUTH PLAIN/LOGIN |
| `auth.oauth_token` | `Option<String>` | Uno de | Token de acceso OAuth para XOAUTH2 |

### Ajustes Comunes de Proveedores

| Proveedor | Host | Puerto | Método de Auth |
|-----------|------|--------|----------------|
| Gmail | `smtp.gmail.com` | 465 | Contraseña de app o XOAUTH2 |
| Outlook / Office 365 | `smtp.office365.com` | 587 | XOAUTH2 |
| Yahoo | `smtp.mail.yahoo.com` | 465 | Contraseña de app |
| Fastmail | `smtp.fastmail.com` | 465 | Contraseña de app |

### Enviar Email

#### Envío Básico

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Hello".to_string(),
    body_text: "Message body here.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

#### Responder a un Mensaje

```rust
use prx_email::plugin::ReplyEmailRequest;

let response = plugin.reply(ReplyEmailRequest {
    account_id: 1,
    in_reply_to_message_id: "<original-msg-id@example.com>".to_string(),
    body_text: "Thanks for your message!".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

Las respuestas automáticamente:
- Establecen el encabezado `In-Reply-To`
- Construyen la cadena `References` del mensaje padre
- Derivan el destinatario del remitente del mensaje padre
- Prefijan el asunto con `Re:`

### Pipeline de Buzón de Salida

El pipeline de buzón de salida asegura la entrega confiable de emails a través de una máquina de estados atómica:

```mermaid
stateDiagram-v2
    [*] --> pending: send() / reply()
    pending --> sending: claim (atomic)
    sending --> sent: finalize (success)
    sending --> failed: finalize (error)
    failed --> sending: retry (claim)
    failed --> sending: retry_outbox()
    pending --> sending: retry_outbox()
```

#### Reglas de la Máquina de Estados

| Transición | Condición | Guarda |
|-----------|-----------|--------|
| `pending` -> `sending` | `claim_outbox_for_send()` | `status IN ('pending','failed') AND next_attempt_at <= now` |
| `sending` -> `sent` | Proveedor aceptó | `update_outbox_status_if_current(status='sending')` |
| `sending` -> `failed` | Proveedor rechazó o error de red | `update_outbox_status_if_current(status='sending')` |
| `failed` -> `sending` | `retry_outbox()` | `status IN ('pending','failed') AND next_attempt_at <= now` |

#### Idempotencia

Cada mensaje del buzón de salida obtiene un Message-ID determinista:

```
<outbox-{id}-{retries}@email.local>
```

Esto asegura que los reintentos sean distinguibles del envío original, y los proveedores que de-duplican por Message-ID aceptarán cada reintento.

#### Retroceso de Reintento

Los envíos fallidos usan retroceso exponencial:

```
next_attempt_at = now + base_backoff * 2^retries
```

Con un retroceso base de 5 segundos:

| Reintento | Retroceso |
|-----------|-----------|
| 1 | 10s |
| 2 | 20s |
| 3 | 40s |
| 4 | 80s |
| 5 | 160s |
| 6 | 320s |
| 7 | 640s |
| 10 | 5,120s (~85 min) |

#### Reintento Manual

```rust
use prx_email::plugin::RetryOutboxRequest;

let response = plugin.retry_outbox(RetryOutboxRequest {
    outbox_id: 42,
    now_ts: now,
    failure_mode: None,
});
```

El reintento se rechaza si:
- El estado del buzón de salida es `sent` o `sending` (no reintenatable)
- El `next_attempt_at` aún no ha sido alcanzado (`retry_not_due`)

### Adjuntos

#### Enviar con un Adjunto

```rust
use prx_email::plugin::{SendEmailRequest, AttachmentInput};

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Report attached".to_string(),
    body_text: "Please find the report attached.".to_string(),
    now_ts: now,
    attachment: Some(AttachmentInput {
        filename: "report.pdf".to_string(),
        content_type: "application/pdf".to_string(),
        base64: Some(base64_encoded_content),
        path: None,
    }),
    failure_mode: None,
});
```

#### Política de Adjuntos

El `AttachmentPolicy` aplica restricciones de tamaño y tipo MIME:

```rust
use prx_email::plugin::AttachmentPolicy;

let policy = AttachmentPolicy {
    max_size_bytes: 25 * 1024 * 1024,  // 25 MiB
    allowed_content_types: [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "text/plain",
        "application/zip",
    ].into_iter().map(String::from).collect(),
};
```

| Regla | Comportamiento |
|-------|---------------|
| El tamaño supera `max_size_bytes` | Rechazado con `attachment exceeds size limit` |
| El tipo MIME no está en `allowed_content_types` | Rechazado con `attachment content type is not allowed` |
| Adjunto basado en ruta sin `attachment_store` | Rechazado con `attachment store not configured` |
| La ruta escapa de la raíz de almacenamiento (`../` traversal) | Rechazado con `attachment path escapes storage root` |

#### Adjuntos Basados en Ruta

Para adjuntos almacenados en disco, configura el almacén de adjuntos:

```rust
use prx_email::plugin::AttachmentStoreConfig;

let store = AttachmentStoreConfig {
    enabled: true,
    dir: "/var/lib/email/attachments".to_string(),
};
```

La resolución de rutas incluye protecciones contra traversal de directorios -- cualquier ruta que se resuelva fuera de la raíz de almacenamiento configurada se rechaza, incluyendo escapes basados en symlinks.

### Formato de Respuesta de API

Todas las operaciones de envío devuelven un `ApiResponse<SendResult>`:

```rust
pub struct SendResult {
    pub outbox_id: i64,
    pub status: String,          // "sent" or "failed"
    pub retries: i64,
    pub provider_message_id: Option<String>,
    pub next_attempt_at: i64,
}
```

### Siguientes Pasos

- [Autenticación OAuth](#oauth) -- Configura XOAUTH2 para proveedores que lo requieren
- [Referencia de Configuración](/es/email/configuration/) -- Todos los ajustes y variables de entorno
- [Resolución de Problemas](/es/email/troubleshooting/) -- Problemas comunes de SMTP y soluciones

---

## Autenticación OAuth {#oauth}

Email soporta autenticación OAuth 2.0 via el mecanismo XOAUTH2 tanto para IMAP como para SMTP. Esto es requerido para Outlook/Office 365 y recomendado para Gmail. El plugin proporciona seguimiento de expiración de tokens, proveedores de actualización conectables y recarga en caliente desde el entorno.

### Cómo Funciona XOAUTH2

XOAUTH2 reemplaza la autenticación tradicional por contraseña con un token de acceso OAuth. El cliente envía una cadena con formato especial durante IMAP AUTHENTICATE o SMTP AUTH:

```
user=<email>\x01auth=Bearer <access_token>\x01\x01
```

Email maneja esto automáticamente cuando `auth.oauth_token` está establecido.

### Configuración OAuth de Gmail

#### 1. Crear Credenciales de Google Cloud

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Crea un proyecto o selecciona uno existente
3. Habilita la API de Gmail
4. Crea credenciales OAuth 2.0 (tipo de aplicación de escritorio)
5. Anota el **Client ID** y el **Client Secret**

#### 2. Obtener un Token de Acceso

Usa el playground OAuth de Google o tu propio flujo OAuth para obtener un token de acceso con los siguientes scopes:

- `https://mail.google.com/` (acceso completo IMAP/SMTP)

#### 3. Configurar Email

```rust
use prx_email::plugin::{AuthConfig, ImapConfig, SmtpConfig};

let auth = AuthConfig {
    password: None,
    oauth_token: Some("ya29.your-access-token-here".to_string()),
};

let imap = ImapConfig {
    host: "imap.gmail.com".to_string(),
    port: 993,
    user: "you@gmail.com".to_string(),
    auth: auth.clone(),
};

let smtp = SmtpConfig {
    host: "smtp.gmail.com".to_string(),
    port: 465,
    user: "you@gmail.com".to_string(),
    auth,
};
```

### Configuración OAuth de Outlook

Email incluye un script de bootstrap para Outlook/Office 365 OAuth que maneja el flujo completo de código de autorización.

#### 1. Registrar una App de Azure

1. Ve a [Azure Portal App Registrations](https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)
2. Registra una nueva aplicación
3. Establece una URI de redirección (p. ej., `http://localhost:53682/callback`)
4. Anota el **Application (client) ID** y el **Directory (tenant) ID**
5. En Permisos de API, añade:
   - `offline_access`
   - `https://outlook.office.com/IMAP.AccessAsUser.All`
   - `https://outlook.office.com/SMTP.Send`

#### 2. Ejecutar el Script de Bootstrap

```bash
cd /path/to/prx_email
chmod +x scripts/outlook_oauth_bootstrap.sh

CLIENT_ID='your-azure-client-id' \
TENANT='your-tenant-id-or-common' \
REDIRECT_URI='http://localhost:53682/callback' \
./scripts/outlook_oauth_bootstrap.sh
```

El script:
1. Imprime una URL de autorización -- ábrela en tu navegador
2. Espera a que pegues la URL de callback o el código de autorización
3. Intercambia el código por tokens de acceso y actualización
4. Guarda los tokens en `./outlook_oauth.local.env` con `chmod 600`

#### Opciones del Script

| Indicador | Descripción |
|-----------|-------------|
| `--output <file>` | Ruta de salida personalizada (por defecto: `./outlook_oauth.local.env`) |
| `--dry-run` | Imprime la URL de autorización y sale |
| `-h`, `--help` | Muestra información de uso |

#### Variables de Entorno

| Variable | Requerida | Descripción |
|----------|-----------|-------------|
| `CLIENT_ID` | Sí | ID de cliente de la aplicación Azure |
| `TENANT` | Sí | ID de tenant, o `common`/`organizations`/`consumers` |
| `REDIRECT_URI` | Sí | URI de redirección registrada en la app Azure |
| `SCOPE` | No | Scopes personalizados (por defecto: IMAP + SMTP + offline_access) |

::: warning Seguridad
Nunca confirmes el archivo de tokens generado. Añade `*.local.env` a tu `.gitignore`.
:::

#### 3. Cargar Tokens

Después de que el script de bootstrap genere los tokens, carga el archivo env y configura Email:

```bash
source ./outlook_oauth.local.env
```

```rust
let auth = AuthConfig {
    password: None,
    oauth_token: Some(std::env::var("OUTLOOK_ACCESS_TOKEN")?),
};
```

### Gestión del Ciclo de Vida de Tokens

#### Seguimiento de Expiración

Email rastrea los timestamps de expiración de tokens OAuth por protocolo (IMAP/SMTP):

```rust
// Set expiry via environment
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800000000");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800000000");
```

Antes de cada operación, el plugin verifica si el token expira en 60 segundos. Si lo hace, se intenta una actualización.

#### Proveedor de Actualización Conectable

Implementa el trait `OAuthRefreshProvider` para manejar la actualización automática de tokens:

```rust
use prx_email::plugin::{
    OAuthRefreshProvider, RefreshedOAuthToken, ApiError, ErrorCode,
};

struct MyRefreshProvider {
    client_id: String,
    client_secret: String,
    refresh_token: String,
}

impl OAuthRefreshProvider for MyRefreshProvider {
    fn refresh_token(
        &self,
        protocol: &str,
        user: &str,
        current_token: &str,
    ) -> Result<RefreshedOAuthToken, ApiError> {
        // Call your OAuth provider's token endpoint
        // Return the new access token and optional expiry
        Ok(RefreshedOAuthToken {
            token: "new-access-token".to_string(),
            expires_at: Some(now + 3600),
        })
    }
}
```

Adjunta el proveedor al crear el plugin:

```rust
let plugin = EmailPlugin::new_with_config(repo, config)
    .with_refresh_provider(Box::new(MyRefreshProvider {
        client_id: "...".to_string(),
        client_secret: "...".to_string(),
        refresh_token: "...".to_string(),
    }));
```

#### Recarga en Caliente desde el Entorno

Recarga los tokens OAuth en runtime sin reiniciar:

```rust
// Set new tokens in environment
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_TOKEN", "new-imap-token");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_TOKEN", "new-smtp-token");
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800003600");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800003600");

// Trigger reload
plugin.reload_auth_from_env("PRX_EMAIL");
```

El método `reload_auth_from_env` lee variables de entorno con el prefijo dado y actualiza los tokens OAuth IMAP/SMTP y los timestamps de expiración. Cuando se carga un token OAuth, la contraseña correspondiente se borra para mantener el invariante de uno-de-dos-auth.

#### Recarga Completa de Configuración

Para una reconfiguración completa del transporte:

```rust
plugin.reload_config(new_transport_config)?;
```

Esto valida la nueva configuración y reemplaza la configuración de transporte completa de forma atómica.

### Variables de Entorno OAuth

| Variable | Descripción |
|----------|-------------|
| `{PREFIX}_IMAP_OAUTH_TOKEN` | Token de acceso OAuth IMAP |
| `{PREFIX}_SMTP_OAUTH_TOKEN` | Token de acceso OAuth SMTP |
| `{PREFIX}_IMAP_OAUTH_EXPIRES_AT` | Expiración del token IMAP (segundos Unix) |
| `{PREFIX}_SMTP_OAUTH_EXPIRES_AT` | Expiración del token SMTP (segundos Unix) |

El prefijo se pasa a `reload_auth_from_env()`. Para la configuración predeterminada de Email, usa `PRX_EMAIL` como prefijo.

### Mejores Prácticas de Seguridad

1. **Nunca registres tokens.** Email sanitiza los mensajes de debug y redacta el contenido relacionado con autorización.
2. **Usa tokens de actualización.** Los tokens de acceso expiran; siempre implementa un proveedor de actualización para uso en producción.
3. **Almacena los tokens de forma segura.** Usa permisos de archivo (`chmod 600`) y nunca confirmes archivos de tokens en control de versiones.
4. **Rota los tokens regularmente.** Incluso con actualización automática, verifica periódicamente que los tokens se estén rotando.

### Siguientes Pasos

- [Gestión de Cuentas](/es/email/accounts/) -- Gestionar cuentas e indicadores de características
- [Referencia de Configuración](/es/email/configuration/) -- Todas las variables de entorno y ajustes
- [Resolución de Problemas](/es/email/troubleshooting/) -- Resolución de errores relacionados con OAuth
