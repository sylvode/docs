---
title: Integración MCP
description: "Integración del protocolo MCP de Memory, herramientas soportadas, recursos, plantillas y modos de transporte."
---
# Integración MCP

Memory está construido como un servidor MCP (Model Context Protocol) nativo. Expone operaciones de memoria como herramientas MCP, habilidades de gobernanza como recursos MCP, y plantillas de payload para interacciones de memoria estandarizadas.

## Modos de Transporte

### stdio

El transporte stdio se comunica sobre entrada/salida estándar, lo que lo hace ideal para integración directa con clientes MCP como Claude Code, Codex y OpenClaw.

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

### HTTP

El transporte HTTP proporciona un servidor accesible por red con endpoints operacionales adicionales.

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

Endpoints exclusivos de HTTP:

| Endpoint | Descripción |
|----------|-------------|
| `GET /health` | Verificación de salud |
| `GET /metrics` | Métricas Prometheus |
| `GET /metrics/summary` | Resumen de métricas JSON |
| `POST /mcp/session/renew` | Renovar sesión de streaming |

## Configuración del Cliente MCP

Añade Memory al archivo de configuración de tu cliente MCP:

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/data/memory-db.json"
      }
    }
  }
}
```

::: tip
Usa rutas absolutas tanto para `command` como para `PRX_MEMORY_DB` para evitar problemas de resolución de rutas.
:::

## Herramientas MCP

Memory expone las siguientes herramientas a través de la interfaz MCP `tools/call`:

### Operaciones de Memoria Centrales

| Herramienta | Descripción |
|-------------|-------------|
| `memory_store` | Almacenar una nueva entrada de memoria con texto, alcance, etiquetas y metadatos |
| `memory_recall` | Recuperar memorias que coincidan con una consulta usando búsqueda léxica, vectorial y rerankada |
| `memory_update` | Actualizar una entrada de memoria existente |
| `memory_forget` | Eliminar una entrada de memoria por ID |

### Operaciones en Bulk

| Herramienta | Descripción |
|-------------|-------------|
| `memory_export` | Exportar todas las memorias a un formato JSON portátil |
| `memory_import` | Importar memorias desde una exportación |
| `memory_migrate` | Migrar entre backends de almacenamiento |
| `memory_reembed` | Re-embeber todas las memorias con el modelo de embedding actual |
| `memory_compact` | Compactar y optimizar el almacenamiento |

### Evolución

| Herramienta | Descripción |
|-------------|-------------|
| `memory_evolve` | Evolucionar memoria usando aceptación train/holdout con restricción por compuerta |

### Descubrimiento de Habilidades

| Herramienta | Descripción |
|-------------|-------------|
| `memory_skill_manifest` | Retornar el manifiesto de habilidades para habilidades de gobernanza |

## Recursos MCP

Memory expone paquetes de habilidades de gobernanza como recursos MCP:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/list", "params": {}}
```

Leer un recurso específico:

```json
{"jsonrpc": "2.0", "id": 2, "method": "resources/read", "params": {"uri": "prx://skills/governance"}}
```

## Plantillas de Recursos

Las plantillas de payload ayudan a los clientes a construir operaciones de memoria estandarizadas:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/templates/list", "params": {}}
```

Usar una plantilla para generar un payload de almacenamiento:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "resources/read",
  "params": {
    "uri": "prx://templates/memory-store?text=Pitfall:+always+handle+errors&scope=global"
  }
}
```

## Sesiones de Streaming

El transporte HTTP soporta Server-Sent Events (SSE) para respuestas en streaming. Las sesiones tienen un TTL configurable:

```bash
PRX_MEMORY_STREAM_SESSION_TTL_MS=300000  # 5 minutes
```

Renovar una sesión antes de que expire:

```bash
curl -X POST "http://127.0.0.1:8787/mcp/session/renew?session=SESSION_ID"
```

## Perfiles de Estandarización

Memory soporta dos perfiles de estandarización que controlan cómo se etiquetan y validan las entradas de memoria:

| Perfil | Descripción |
|--------|-------------|
| `zero-config` | Restricciones mínimas, acepta cualquier etiqueta y alcance (por defecto) |
| `governed` | Normalización estricta de etiquetas, límites de ratio y restricciones de calidad |

```bash
PRX_MEMORY_STANDARD_PROFILE=governed
PRX_MEMORY_DEFAULT_PROJECT_TAG=my-project
PRX_MEMORY_DEFAULT_TOOL_TAG=mcp
PRX_MEMORY_DEFAULT_DOMAIN_TAG=backend
```

## Siguientes Pasos

- [Inicio Rápido](/es/memory/getting-started/installation#quickstart) -- Primeras operaciones de almacenamiento y recuperación
- [Referencia de Configuración](/es/memory/configuration/) -- Todas las variables de entorno
- [Resolución de Problemas](/es/memory/troubleshooting/) -- Problemas comunes de MCP

---

## Referencia de API Rust {#api}

Memory está organizado como un workspace de Rust con siete crates. Cada crate proporciona una API enfocada que puede usarse de forma independiente o compuesta junto con otras.

### Descripción General de Crates

#### prx-memory-core

Primitivos de dominio central para puntuación, evolución y representación de entradas de memoria.

```toml
[dependencies]
prx-memory-core = "0.1"
```

Tipos clave:
- Structs de entrada de memoria con texto, alcance, etiquetas, importancia y metadatos.
- Primitivos de puntuación para clasificación de relevancia.
- Tipos de evolución para pruebas de aceptación train/holdout.

#### prx-memory-embed

Abstracción de proveedores de embedding y adaptadores.

```toml
[dependencies]
prx-memory-embed = "0.1"
```

Proporciona un trait async que todos los proveedores de embedding implementan:

```rust
// Conceptual API (simplified)
#[async_trait]
pub trait EmbedProvider: Send + Sync {
    async fn embed(&self, texts: &[&str]) -> Result<Vec<Vec<f32>>, EmbedError>;
}
```

Implementaciones integradas:
- `OpenAiCompatibleProvider` -- Cualquier API de embedding compatible con OpenAI
- `JinaProvider` -- Embeddings de Jina AI
- `GeminiProvider` -- Embeddings de Google Gemini

#### prx-memory-rerank

Abstracción de proveedores de reranking y adaptadores.

```toml
[dependencies]
prx-memory-rerank = "0.1"
```

Proporciona un trait async para reranking:

```rust
// Conceptual API (simplified)
#[async_trait]
pub trait RerankProvider: Send + Sync {
    async fn rerank(
        &self,
        query: &str,
        documents: &[&str],
    ) -> Result<Vec<RerankResult>, RerankError>;
}
```

Implementaciones integradas:
- `JinaReranker`
- `CohereReranker`
- `PineconeReranker`

#### prx-memory-ai

Abstracción de proveedor unificada que compone embedding y reranking.

```toml
[dependencies]
prx-memory-ai = "0.1"
```

Este crate proporciona un único punto de entrada para configurar tanto los proveedores de embedding como de reranking desde variables de entorno.

#### prx-memory-skill

Payloads de habilidades de gobernanza integrados para distribución de recursos MCP.

```toml
[dependencies]
prx-memory-skill = "0.1"
```

Proporciona definiciones de habilidades estáticas y plantillas de payload que son descubribles a través del protocolo de recursos MCP.

#### prx-memory-storage

Motor de almacenamiento persistente local.

```toml
[dependencies]
prx-memory-storage = "0.1"

# With LanceDB support
[dependencies]
prx-memory-storage = { version = "0.1", features = ["lancedb-backend"] }
```

Proporciona implementaciones de traits de almacenamiento para:
- Almacenamiento basado en archivos JSON
- SQLite con columnas vectoriales
- LanceDB (opcional, detrás de indicador de característica)

#### prx-memory-mcp

Superficie del servidor MCP que combina todos los demás crates en un daemon ejecutable.

```toml
[dependencies]
prx-memory-mcp = "0.1"
```

Este crate típicamente no se usa como dependencia de biblioteca -- proporciona el binario `prx-memoryd`.

### Manejo de Errores

Todos los crates usan `thiserror` para enums de error tipados. Los errores se propagan usando el operador `?` y nunca se convierten en panics en código de producción.

```rust
// Example error pattern
use thiserror::Error;

#[derive(Error, Debug)]
pub enum EmbedError {
    #[error("API request failed: {0}")]
    Request(#[from] reqwest::Error),
    #[error("API key not configured")]
    MissingApiKey,
    #[error("Unexpected response: {0}")]
    Response(String),
}
```

### Concurrencia

- Los mutexes síncronos usan `parking_lot::Mutex` (sin envenenamiento).
- Los mutexes asíncronos usan `tokio::sync::Mutex`.
- `std::sync::Mutex` está prohibido en código de producción.
- Los datos inmutables compartidos usan `Arc<str>` o `Arc<T>`.

### Dependencias

Todas las solicitudes de red usan `reqwest` con `rustls-tls` (sin dependencia de OpenSSL). La serialización usa `serde` y `serde_json`.

### Siguientes Pasos

- [Modelos de Embedding](/es/memory/embedding/#embedding-models) -- Configuración específica de proveedor
- [Backends de Almacenamiento](/es/memory/storage/) -- Implementaciones de traits de almacenamiento
- [Referencia de Configuración](/es/memory/configuration/) -- Referencia de variables de entorno
