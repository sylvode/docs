---
title: Motor de Embedding
description: "Descripción general del motor de embedding de Memory, proveedores soportados y cuándo habilitarlo."
---
# Motor de Embedding

El motor de embedding convierte el texto de las memorias en vectores numéricos de alta dimensión que capturan el significado semántico. Esto permite la búsqueda por similitud conceptual en lugar de solo coincidencia de palabras clave.

## Pipeline de Embedding

```mermaid
graph LR
    TEXT["Texto de Memoria"] --> PROVIDER["Proveedor de Embedding<br/>(OpenAI / Jina / Gemini)"]
    PROVIDER --> VECTOR["Vector de Alta Dimensión<br/>[0.12, -0.03, 0.87, ...]"]
    VECTOR --> STORAGE["Almacenamiento<br/>(SQLite / LanceDB)"]

    QUERY["Consulta de Recuperación"] --> QPROVIDER["Proveedor de Embedding"]
    QPROVIDER --> QVECTOR["Vector de Consulta"]
    QVECTOR --> SIMILARITY["Similitud Coseno<br/>vs Vectores Almacenados"]
    SIMILARITY --> RESULTS["Resultados Clasificados"]
```

## Proveedores Soportados

| Proveedor | Valor de Configuración | Descripción |
|-----------|----------------------|-------------|
| OpenAI-compatible | `PRX_EMBED_PROVIDER=openai-compatible` | Cualquier API compatible con OpenAI |
| Jina AI | `PRX_EMBED_PROVIDER=jina` | Modelos de embedding Jina |
| Google Gemini | `PRX_EMBED_PROVIDER=gemini` | API de embedding de Google Gemini |

## Configuración

```bash
# Jina AI
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3

# OpenAI-compatible
PRX_EMBED_PROVIDER=openai-compatible
PRX_EMBED_API_KEY=your_openai_key
PRX_EMBED_MODEL=text-embedding-3-small

# Gemini
PRX_EMBED_PROVIDER=gemini
PRX_EMBED_API_KEY=your_gemini_key
PRX_EMBED_MODEL=text-embedding-004
```

### Claves de Respaldo de Proveedor

Si `PRX_EMBED_API_KEY` no está establecido, el sistema verifica claves específicas del proveedor:

- Jina: `JINA_API_KEY`
- Gemini: `GEMINI_API_KEY`

## Cuándo Habilitar

| Caso de Uso | Embedding Necesario |
|-------------|---------------------|
| Búsqueda por palabras clave exactas | No |
| Búsqueda semántica / lenguaje natural | Sí |
| Base de datos de memoria < 500 entradas | Opcional |
| Base de datos de memoria > 500 entradas | Recomendado |
| Alta precisión en recuperación requerida | Sí (+ reranking) |

## Sin Embedding

Memory funciona sin un proveedor de embedding usando coincidencia léxica solamente. Los resultados son correctos pero no capturan similitud semántica.

```bash
# Works without embedding
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

## Características de Rendimiento

- **Latencia de embedding**: 50--200ms por solicitud de API (dependiendo del proveedor)
- **Benchmark de 100k entradas**: p95 < 123ms (solo path de ranking, sin llamadas de red)
- **Soporte de batch**: Embebe múltiples textos en una sola llamada de API (ver [Procesamiento en Batch](#batch-processing))

## Siguientes Pasos

- [Modelos de Embedding](#embedding-models) -- Comparación de modelos por proveedor
- [Procesamiento en Batch](#batch-processing) -- Embeber grandes conjuntos de datos eficientemente
- [Motor de Reranking](#reranking) -- Precisión de segunda etapa

---

## Modelos de Embedding {#embedding-models}

Memory soporta múltiples proveedores de embedding a través del crate `prx-memory-embed`. Cada proveedor implementa el mismo trait adaptador, lo que permite cambios sin problemas.

### OpenAI-Compatible

Cualquier API compatible con OpenAI puede usarse como proveedor de embedding. Esto incluye el propio OpenAI, así como endpoints compatibles auto-alojados.

```bash
PRX_EMBED_PROVIDER=openai-compatible
PRX_EMBED_API_KEY=your_api_key
PRX_EMBED_MODEL=text-embedding-3-small
# PRX_EMBED_BASE_URL=https://custom-endpoint.example.com  # Optional
```

| Modelo | Dimensiones | Notas |
|--------|------------|-------|
| `text-embedding-3-small` | 1536 | Buen equilibrio calidad/costo |
| `text-embedding-3-large` | 3072 | Mayor calidad, más caro |
| `text-embedding-ada-002` | 1536 | Modelo heredado |

### Jina AI

Jina ofrece modelos de embedding optimizados para texto de código y multilingüe.

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3
```

| Modelo | Dimensiones | Notas |
|--------|------------|-------|
| `jina-embeddings-v3` | 1024 | Última generación, multilingüe |
| `jina-embeddings-v2-base-en` | 768 | Optimizado para inglés |
| `jina-embeddings-v2-base-code` | 768 | Optimizado para código |

::: tip
La clave de API de Jina puede usarse tanto para embedding como para reranking. Establece `JINA_API_KEY` una vez para cubrir ambos.
:::

### Google Gemini

```bash
PRX_EMBED_PROVIDER=gemini
PRX_EMBED_API_KEY=your_gemini_key
PRX_EMBED_MODEL=text-embedding-004
```

| Modelo | Dimensiones | Notas |
|--------|------------|-------|
| `text-embedding-004` | 768 | Modelo de embedding Gemini más reciente |
| `embedding-001` | 768 | Modelo de embedding original |

### Elegir un Modelo

| Prioridad | Proveedor Recomendado | Modelo |
|-----------|----------------------|--------|
| Mejor calidad general | OpenAI | `text-embedding-3-large` |
| Multilingüe | Jina | `jina-embeddings-v3` |
| Optimizado para código | Jina | `jina-embeddings-v2-base-code` |
| Costo/calidad equilibrado | OpenAI | `text-embedding-3-small` |
| Auto-alojado / personalizado | openai-compatible | Cualquier endpoint compatible |

### Cambiar de Modelo

Cuando cambias modelos de embedding, los vectores existentes quedan desactualizados porque han sido calculados con un modelo diferente. Usa `memory_reembed` para recalcularlos:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

Esto re-embebe todas las entradas de memoria con el modelo configurado actualmente.

### Siguientes Pasos

- [Procesamiento en Batch](#batch-processing) -- Embeber grandes conjuntos de datos eficientemente
- [Motor de Reranking](#reranking) -- Segunda etapa de recuperación
- [Referencia de Configuración](/es/memory/configuration/) -- Todas las variables de entorno

---

## Procesamiento en Batch {#batch-processing}

El procesamiento en batch agrupa múltiples textos en una sola solicitud de API de embedding, reduciendo la latencia y los costos de API en comparación con embeber cada texto individualmente.

### Individual vs. Batch

```mermaid
graph LR
    subgraph Individual["Llamadas Individuales (Lento)"]
        T1["Texto 1"] --> A1["Llamada API"]
        T2["Texto 2"] --> A2["Llamada API"]
        T3["Texto 3"] --> A3["Llamada API"]
    end

    subgraph Batch["Llamada en Batch (Eficiente)"]
        B1["Texto 1"] --> BA["Llamada API de Batch"]
        B2["Texto 2"] --> BA
        B3["Texto 3"] --> BA
    end
```

### Casos de Uso

#### Importación Inicial

Cuando importas una gran cantidad de memorias existentes, el procesamiento en batch reduce significativamente el tiempo total:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_import",
    "arguments": {
      "data": [...]
    }
  }
}
```

`memory_import` embebe automáticamente en batch todas las entradas importadas usando el proveedor configurado.

#### Cambio de Modelo (Re-embedding)

Cuando cambias a un nuevo modelo de embedding, usa `memory_reembed` para re-procesar todas las entradas existentes en batch:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

#### Compactación

`memory_compact` puede incluir re-embedding de entradas que tienen embeddings desactualizados o faltantes:

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "memory_compact",
    "arguments": {}
  }
}
```

### Consejos de Rendimiento

| Consejo | Detalle |
|---------|---------|
| Usa el backend SQLite | El backend JSON carga todo el archivo en memoria; SQLite es más eficiente para grandes conjuntos de datos |
| Establece límites de rate apropiados | Los proveedores de embedding tienen límites de rate; el sistema reintenta automáticamente |
| Pre-agrupa entradas relacionadas | Las entradas con etiquetas o alcances similares se benefician de la vecindad semántica |
| Monitorea las métricas de API | Usa `/metrics/summary` para ver conteos de solicitudes de embedding |

### Manejo de Rate Limiting

El motor de embedding maneja el rate limiting con retroceso exponencial automático. Si el proveedor devuelve un error de rate limit (HTTP 429), el sistema espera e intenta de nuevo automáticamente.

Para operaciones de importación masiva, considera ejecutar la operación durante horas de menor tráfico si tu plan de API tiene límites estrictos por minuto.

### Siguientes Pasos

- [Modelos de Embedding](#embedding-models) -- Elegir el modelo correcto
- [Motor de Reranking](#reranking) -- Segunda etapa de recuperación
- [Backends de Almacenamiento](/es/memory/storage/) -- Configuración del almacenamiento para grandes conjuntos de datos

---

## Motor de Reranking {#reranking}

El reranking es un paso opcional de recuperación de segunda etapa que reordena los resultados candidatos usando un modelo cross-encoder dedicado. Mientras que la recuperación basada en embedding es rápida, opera sobre vectores pre-calculados que pueden no capturar relevancia de grano fino. El reranking aplica un modelo más potente a un conjunto candidato más pequeño, mejorando significativamente la precisión.

### Cómo Funciona

1. **Primera etapa (recuperación):** La búsqueda por similitud vectorial devuelve un amplio conjunto de candidatos (p. ej., top 50).
2. **Segunda etapa (reranking):** Un modelo cross-encoder puntúa cada candidato contra la consulta, produciendo un ranking refinado.
3. **Resultado final:** Los resultados rerankeados top-k se devuelven al llamador.

```mermaid
graph LR
    QUERY["Consulta de Recuperación"] --> EMBED["Búsqueda por Embedding<br/>Top 50 Candidatos"]
    EMBED --> RERANK["Reranker<br/>Puntuación Cross-Encoder"]
    RERANK --> RESULTS["Top-K Rerankado"]
```

### Por Qué el Reranking es Importante

| Métrica | Sin Reranking | Con Reranking |
|---------|---------------|----------------|
| Cobertura de recall | Alta (recuperación amplia) | Igual (sin cambios) |
| Precisión en top-5 | Moderada | Significativamente mejorada |
| Latencia | Menor (~50ms) | Mayor (~150ms adicional) |
| Costo de API | Solo embedding | Embedding + reranking |

El reranking es más valioso cuando:

- Tu base de datos de memorias es grande (1000+ entradas).
- Las consultas son ambiguas o en lenguaje natural.
- La precisión en la cima de la lista de resultados importa más que la latencia.

### Proveedores Soportados

| Proveedor | Valor de Configuración | Descripción |
|-----------|----------------------|-------------|
| Jina | `PRX_RERANK_PROVIDER=jina` | Modelos reranker de Jina AI |
| Cohere | `PRX_RERANK_PROVIDER=cohere` | API de rerank de Cohere |
| Pinecone | `PRX_RERANK_PROVIDER=pinecone` | Servicio de rerank de Pinecone |
| Pinecone-compatible | `PRX_RERANK_PROVIDER=pinecone-compatible` | Endpoints personalizados compatibles con Pinecone |
| None | `PRX_RERANK_PROVIDER=none` | Deshabilitar reranking |

### Configuración

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

::: tip Claves de Respaldo de Proveedor
Si `PRX_RERANK_API_KEY` no está establecido, el sistema recurre a claves específicas del proveedor:
- Jina: `JINA_API_KEY`
- Cohere: `COHERE_API_KEY`
- Pinecone: `PINECONE_API_KEY`
:::

### Deshabilitar el Reranking

Para ejecutar sin reranking, omite la variable `PRX_RERANK_PROVIDER` o establécela explícitamente:

```bash
PRX_RERANK_PROVIDER=none
```

El recall sigue funcionando usando coincidencia léxica y similitud vectorial sin la etapa de reranking.

### Siguientes Pasos

- [Modelos de Reranking](#reranking-models) -- Comparación detallada de modelos
- [Motor de Embedding](/es/memory/embedding/) -- Recuperación de primera etapa
- [Referencia de Configuración](/es/memory/configuration/) -- Todas las variables de entorno

---

## Modelos de Reranking {#reranking-models}

Memory soporta múltiples proveedores de reranking a través del crate `prx-memory-rerank`. Cada proveedor implementa el mismo trait adaptador, lo que permite cambios sin problemas.

### Jina AI

Jina ofrece modelos de reranking cross-encoder con soporte multilingüe.

```bash
PRX_RERANK_PROVIDER=jina
PRX_RERANK_API_KEY=your_jina_key
PRX_RERANK_MODEL=jina-reranker-v2-base-multilingual
```

| Modelo | Notas |
|--------|-------|
| `jina-reranker-v2-base-multilingual` | Cross-encoder multilingüe |
| `jina-reranker-v1-base-en` | Optimizado para inglés |

::: info
El reranking de Jina puede usar la misma clave de API que el embedding de Jina. Establece `JINA_API_KEY` una vez para cubrir ambos.
:::

### Cohere

Cohere proporciona reranking de alta calidad a través de su API Rerank.

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

| Modelo | Notas |
|--------|-------|
| `rerank-v3.5` | Modelo más reciente, mejor calidad |
| `rerank-english-v3.0` | Optimizado para inglés |
| `rerank-multilingual-v3.0` | Soporte multilingüe |

### Pinecone

Pinecone ofrece reranking como parte de su API de inferencia.

```bash
PRX_RERANK_PROVIDER=pinecone
PRX_RERANK_API_KEY=your_pinecone_key
PRX_RERANK_MODEL=bge-reranker-v2-m3
```

Para endpoints personalizados compatibles con Pinecone:

```bash
PRX_RERANK_PROVIDER=pinecone-compatible
PRX_RERANK_API_KEY=your_key
PRX_RERANK_ENDPOINT=https://your-endpoint.example.com
PRX_RERANK_API_VERSION=2025-01
```

### Elegir un Reranker

| Prioridad | Proveedor Recomendado | Modelo |
|-----------|----------------------|--------|
| Mejor calidad | Cohere | `rerank-v3.5` |
| Multilingüe | Jina | `jina-reranker-v2-base-multilingual` |
| Integrado con Pinecone | Pinecone | `bge-reranker-v2-m3` |
| Sin reranking necesario | -- | `PRX_RERANK_PROVIDER=none` |

### Combinar Embedding y Reranking

Una configuración de alta calidad habitual combina embeddings de Jina con reranking de Cohere:

```bash
# Embedding
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3

# Reranking
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

Esta configuración aprovecha los rápidos embeddings multilingües de Jina para recuperación amplia y el reranker de alta precisión de Cohere para la ordenación final.

### Siguientes Pasos

- [Modelos de Embedding](#embedding-models) -- Opciones de modelos de embedding de primera etapa
- [Referencia de Configuración](/es/memory/configuration/) -- Todas las variables de entorno
