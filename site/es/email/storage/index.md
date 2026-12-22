---
title: Almacenamiento SQLite
description: "Esquema de base de datos SQLite de Email, configuración de modo WAL, ajuste de rendimiento, planificación de capacidad y operaciones de mantenimiento."
---
# Almacenamiento SQLite

Email usa SQLite como su único backend de almacenamiento, accedido a través del crate `rusqlite` con la compilación SQLite bundled. La base de datos se ejecuta en modo WAL con claves foráneas habilitadas, proporcionando lecturas concurrentes rápidas y aislamiento confiable de escritura.

## Configuración de la Base de Datos

### Ajustes por Defecto

| Ajuste | Valor | Descripción |
|--------|-------|-------------|
| `journal_mode` | WAL | Write-Ahead Logging para lecturas concurrentes |
| `synchronous` | NORMAL | Durabilidad/rendimiento equilibrado |
| `foreign_keys` | ON | Aplicar integridad referencial |
| `busy_timeout` | 5000ms | Tiempo de espera para base de datos bloqueada |
| `wal_autocheckpoint` | 1000 páginas | Umbral de punto de control WAL automático |

### Configuración Personalizada

```rust
use prx_email::db::{EmailStore, StoreConfig, SynchronousMode};

let config = StoreConfig {
    enable_wal: true,
    busy_timeout_ms: 5_000,
    wal_autocheckpoint_pages: 1_000,
    synchronous: SynchronousMode::Normal,
};

let store = EmailStore::open_with_config("./email.db", &config)?;
```

### Modos de Sincronización

| Modo | Durabilidad | Rendimiento | Caso de Uso |
|------|-------------|-------------|-------------|
| `Full` | Máxima | Escrituras más lentas | Cargas de trabajo financieras o de cumplimiento |
| `Normal` | Buena (predeterminado) | Equilibrado | Uso general en producción |
| `Off` | Mínima | Escrituras más rápidas | Solo desarrollo y pruebas |

### Base de Datos en Memoria

Para pruebas, usa una base de datos en memoria:

```rust
let store = EmailStore::open_in_memory()?;
store.migrate()?;
```

## Esquema

El esquema de la base de datos se aplica a través de migraciones incrementales. Ejecutar `store.migrate()` aplica todas las migraciones pendientes.

### Tablas

```mermaid
erDiagram
    accounts {
        int id PK
        text email
        text display_name
        int created_at
        int updated_at
    }

    folders {
        int id PK
        int account_id FK
        text name
        text path
        int created_at
        int updated_at
    }

    messages {
        int id PK
        int account_id FK
        int folder_id FK
        text message_id UK
        text subject
        text sender
        text recipients
        text snippet
        text body_text
        text body_html
        text attachments_json
        text references_header
        int received_at
        int created_at
        int updated_at
    }

    outbox {
        int id PK
        int account_id FK
        text to_recipients
        text subject
        text body_text
        text in_reply_to_message_id
        text provider_message_id
        text status
        int retries
        text last_error
        int next_attempt_at
        int created_at
        int updated_at
    }

    sync_state {
        int id PK
        int account_id FK
        int folder_id FK
        text cursor
        int last_synced_at
        text status
        int updated_at
    }

    feature_flags {
        text key PK
        text description
        int default_enabled
        text risk_level
        int updated_at
    }

    account_feature_flags {
        int account_id FK
        text feature_key FK
        int enabled
        int updated_at
    }

    accounts ||--o{ folders : has
    accounts ||--o{ messages : has
    accounts ||--o{ outbox : has
    accounts ||--o{ sync_state : has
    accounts ||--o{ account_feature_flags : has
    folders ||--o{ messages : contains
    feature_flags ||--o{ account_feature_flags : overrides
```

### Índices

| Tabla | Índice | Propósito |
|-------|--------|-----------|
| `messages` | `(account_id)` | Filtrar mensajes por cuenta |
| `messages` | `(folder_id)` | Filtrar mensajes por carpeta |
| `messages` | `(subject)` | Búsqueda LIKE en asuntos |
| `messages` | `(account_id, message_id)` | Restricción única para UPSERT |
| `outbox` | `(account_id)` | Filtrar buzón de salida por cuenta |
| `outbox` | `(status, next_attempt_at)` | Reclamar registros elegibles del buzón de salida |
| `sync_state` | `(account_id, folder_id)` | Restricción única para UPSERT |
| `account_feature_flags` | `(account_id)` | Búsquedas de indicadores de características |

## Migraciones

Las migraciones están embebidas en el binario y se aplican en orden:

| Migración | Descripción |
|-----------|-------------|
| `0001_init.sql` | Tablas de cuentas, carpetas, mensajes, sync_state |
| `0002_outbox.sql` | Tabla de buzón de salida para pipeline de envío |
| `0003_rollout.sql` | Indicadores de características y indicadores de características por cuenta |
| `0005_m41.sql` | Refinamientos de esquema M4.1 |
| `0006_m42_perf.sql` | Índices de rendimiento M4.2 |

Las columnas adicionales (`body_html`, `attachments_json`, `references_header`) se añaden via `ALTER TABLE` si no están presentes.

## Ajuste de Rendimiento

### Cargas de Trabajo de Lectura Intensiva

Para aplicaciones que leen mucho más de lo que escriben (clientes de email típicos):

```rust
let config = StoreConfig {
    enable_wal: true,              // Concurrent reads
    busy_timeout_ms: 10_000,       // Higher timeout for contention
    wal_autocheckpoint_pages: 2_000, // Less frequent checkpoints
    synchronous: SynchronousMode::Normal,
};
```

### Cargas de Trabajo de Escritura Intensiva

Para operaciones de sincronización de alto volumen:

```rust
let config = StoreConfig {
    enable_wal: true,
    busy_timeout_ms: 5_000,
    wal_autocheckpoint_pages: 500, // More frequent checkpoints
    synchronous: SynchronousMode::Normal,
};
```

### Análisis del Plan de Consulta

Comprueba consultas lentas con `EXPLAIN QUERY PLAN`:

```sql
EXPLAIN QUERY PLAN
SELECT * FROM messages
WHERE account_id = 1 AND subject LIKE '%invoice%'
ORDER BY received_at DESC LIMIT 50;
```

## Planificación de Capacidad

### Factores de Crecimiento

| Tabla | Patrón de Crecimiento | Estrategia de Retención |
|-------|----------------------|------------------------|
| `messages` | Tabla dominante; crece con cada sincronización | Purgar mensajes antiguos periódicamente |
| `outbox` | Acumula historial enviado + fallido | Eliminar registros enviados antiguos |
| Archivo WAL | Picos durante ráfagas de escritura | Punto de control automático |

### Umbrales de Monitoreo

- Rastrea el tamaño del archivo de BD y el tamaño de WAL de forma independiente
- Alerta cuando el WAL sigue siendo grande después de múltiples puntos de control
- Alerta cuando el backlog fallido del buzón de salida supera el SLO operacional

## Mantenimiento de Datos

### Ayudantes de Limpieza

```rust
// Delete sent outbox records older than 30 days
let cutoff = now - 30 * 86400;
let deleted = repo.delete_sent_outbox_before(cutoff)?;
println!("Deleted {} old sent records", deleted);

// Delete messages older than 90 days
let cutoff = now - 90 * 86400;
let deleted = repo.delete_old_messages_before(cutoff)?;
println!("Deleted {} old messages", deleted);
```

### SQL de Mantenimiento

Comprobar la distribución de estados del buzón de salida:

```sql
SELECT status, COUNT(*) FROM outbox GROUP BY status;
```

Distribución por antigüedad de mensajes:

```sql
SELECT
  CASE
    WHEN received_at >= strftime('%s','now') - 86400 THEN 'lt_1d'
    WHEN received_at >= strftime('%s','now') - 604800 THEN 'lt_7d'
    ELSE 'ge_7d'
  END AS age_bucket,
  COUNT(*)
FROM messages
GROUP BY age_bucket;
```

Punto de control WAL y compactación:

```sql
PRAGMA wal_checkpoint(TRUNCATE);
VACUUM;
```

::: warning VACUUM
`VACUUM` reconstruye el archivo de base de datos completo y requiere espacio libre en disco igual al tamaño de la base de datos. Ejecútalo en una ventana de mantenimiento después de grandes eliminaciones.
:::

## Seguridad SQL

Todas las consultas de base de datos usan sentencias parametrizadas para prevenir inyección SQL:

```rust
// Safe: parameterized query
conn.execute(
    "SELECT * FROM messages WHERE account_id = ?1 AND message_id = ?2",
    params![account_id, message_id],
)?;
```

Los identificadores dinámicos (nombres de tablas, nombres de columnas) se validan contra `^[a-zA-Z_][a-zA-Z0-9_]{0,62}$` antes de usarlos en cadenas SQL.

## Siguientes Pasos

- [Referencia de Configuración](/es/email/configuration/) -- Todos los ajustes de runtime
- [Resolución de Problemas](/es/email/troubleshooting/) -- Problemas relacionados con la base de datos
- [Configuración IMAP](/es/email/accounts/#imap) -- Entender el flujo de datos de sincronización

---

## Plugins WASM {#plugins}

Email incluye un plugin WASM que compila el cliente de email a WebAssembly para ejecución en sandbox dentro del runtime de PRX. El plugin usa WIT (WebAssembly Interface Types) para definir interfaces de host-call, permitiendo que el código alojado en WASM invoque operaciones de email como sync, list, get, search, send y reply.

### Arquitectura

```
PRX Runtime (Host)
  |
  +-- WASM Plugin (email-plugin)
        |
        +-- WIT Host-Calls
        |     email.sync    --> Host IMAP sync
        |     email.list    --> Host inbox list
        |     email.get     --> Host message get
        |     email.search  --> Host inbox search
        |     email.send    --> Host SMTP send
        |     email.reply   --> Host SMTP reply
        |
        +-- email.execute   --> Dispatcher
              (forwards to host-calls above)
```

#### Modelo de Ejecución

Cuando un plugin WASM llama a `email.execute`, el plugin despacha la llamada a la función de host-call apropiada. El runtime del host maneja las operaciones IMAP/SMTP reales, y los resultados se devuelven a través de la interfaz WIT.

### Interruptor de Seguridad de Red

La ejecución real de IMAP/SMTP desde el contexto WASM está **deshabilitada por defecto**. Esto previene que los plugins en sandbox realicen conexiones de red no intencionadas.

#### Habilitar Operaciones de Red

Establece la variable de entorno antes de iniciar el runtime de PRX:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

#### Comportamiento Cuando Está Deshabilitado

| Operación | Comportamiento |
|-----------|---------------|
| `email.sync` | Devuelve error `EMAIL_NETWORK_GUARD` |
| `email.send` | Devuelve error `EMAIL_NETWORK_GUARD` |
| `email.reply` | Devuelve error `EMAIL_NETWORK_GUARD` |
| `email.list` | Funciona (lee de SQLite local) |
| `email.get` | Funciona (lee de SQLite local) |
| `email.search` | Funciona (lee de SQLite local) |

::: tip
Las operaciones de solo lectura (list, get, search) siempre funcionan porque consultan la base de datos SQLite local sin acceso a red. Solo las operaciones que requieren conexiones IMAP/SMTP están restringidas.
:::

#### Capacidad del Host No Disponible

Cuando el runtime del host no proporciona la capacidad de email en absoluto (ruta de ejecución no WASM), las operaciones devuelven `EMAIL_HOST_CAPABILITY_UNAVAILABLE`.

### Estructura del Plugin

```
wasm-plugin/
  Cargo.toml          # Plugin crate configuration
  plugin.toml         # Plugin manifest
  plugin.wasm         # Pre-compiled WASM binary
  src/
    lib.rs            # Plugin entry point and dispatcher
    bindings.rs       # WIT-generated bindings
  wit/                # WIT interface definitions
    deps/
      prx-host/       # Host-provided interfaces
```

#### Configuración de Cargo

```toml
[package]
name = "email-plugin"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib", "rlib"]

[dependencies]
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
wit-bindgen = { version = "0.51", features = ["macros"] }

[package.metadata.component]
package = "prx:plugin"

[package.metadata.component.target.dependencies]
"prx:host" = { path = "wit/deps/prx-host" }
```

### Compilar el Plugin

#### Prerrequisitos

- Toolchain de Rust
- Objetivo `wasm32-wasip1`

#### Pasos de Compilación

```bash
# Add WASM target
rustup target add wasm32-wasip1

# Build the plugin
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### Usar el Script de Compilación

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### Interfaz WIT

El plugin se comunica con el host a través de interfaces definidas por WIT. El paquete `prx:host` proporciona las siguientes funciones de host-call:

#### Host-Calls Disponibles

| Función | Descripción | Red Requerida |
|---------|-------------|:-------------:|
| `email.sync` | Sincronizar bandeja de entrada IMAP para una cuenta/carpeta | Sí |
| `email.list` | Listar mensajes de la base de datos local | No |
| `email.get` | Obtener un mensaje específico por ID | No |
| `email.search` | Buscar mensajes por consulta | No |
| `email.send` | Enviar un nuevo email via SMTP | Sí |
| `email.reply` | Responder a un email existente | Sí |

#### Formato de Solicitud/Respuesta

Los host-calls usan serialización JSON para los payloads de solicitud y respuesta:

```rust
// Example: list messages
let request = serde_json::json!({
    "account_id": 1,
    "limit": 10
});

let response = host_call("email.list", &request)?;
```

### Flujo de Trabajo de Desarrollo

#### 1. Modificar el Código del Plugin

Edita `wasm-plugin/src/lib.rs` para añadir lógica personalizada:

```rust
// Add pre-processing before email operations
fn before_send(request: &SendRequest) -> Result<(), PluginError> {
    // Custom validation, logging, or transformation
    Ok(())
}
```

#### 2. Recompilar

```bash
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### 3. Probar Localmente

Prueba con el interruptor de seguridad de red deshabilitado:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
# Run your PRX runtime with the updated plugin
```

#### 4. Desplegar

Copia el archivo `.wasm` compilado al directorio de plugins de tu runtime de PRX.

### Modelo de Seguridad

| Restricción | Aplicación |
|------------|------------|
| Acceso de red | Deshabilitado por defecto; requiere `PRX_EMAIL_ENABLE_REAL_NETWORK=1` |
| Acceso al sistema de archivos | Sin acceso directo al sistema de archivos desde WASM |
| Memoria | Acotada por los límites de memoria lineal de WASM |
| Tiempo de ejecución | Acotado por medición de combustible |
| Seguridad de tokens | Los tokens OAuth son gestionados por el host, no expuestos a WASM |

::: warning
El plugin WASM no tiene acceso directo a los tokens OAuth ni credenciales. Toda la autenticación es manejada por el runtime del host. El plugin solo recibe resultados de operaciones, nunca credenciales raw.
:::

### Siguientes Pasos

- [Instalación](/es/email/getting-started/installation) -- Instrucciones de compilación para el plugin WASM
- [Referencia de Configuración](/es/email/configuration/) -- Interruptor de seguridad de red y ajustes de runtime
- [Resolución de Problemas](/es/email/troubleshooting/) -- Problemas relacionados con el plugin
