---
title: Embeddings, busqueda vectorial y RAG
---

# Embeddings, busqueda vectorial y RAG

---

## Backend de memoria de embeddings {#embeddings}

El backend de embeddings almacena memorias como embeddings vectoriales, habilitando busqueda por similitud semantica. Este es el mecanismo de recuperacion mas potente, permitiendo a los agentes encontrar memorias contextualmente relevantes incluso cuando las palabras clave exactas no coinciden.

### Vision general

El backend de embeddings:

- Convierte el texto de memoria en representaciones vectoriales densas
- Almacena vectores en una base de datos vectorial local o remota
- Recupera memorias por similitud de coseno con la consulta actual
- Soporta multiples proveedores de embeddings (Ollama, OpenAI, etc.)

### Como funciona

1. Cuando se almacena una memoria, su texto se envia a un modelo de embeddings
2. El vector resultante se almacena junto al texto original
3. Durante la recuperacion, el contexto actual se convierte en embedding y se compara contra los vectores almacenados
4. Las K memorias mas similares se devuelven

### Configuracion

```toml
[memory]
backend = "embeddings"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768
top_k = 10
similarity_threshold = 0.5

[memory.embeddings.store]
type = "sqlite-vec"  # or "pgvector"
path = "~/.local/share/prx/embeddings.db"
```

### Proveedores de embeddings soportados

| Proveedor | Modelo | Dimensiones |
|-----------|--------|-------------|
| Ollama | nomic-embed-text | 768 |
| OpenAI | text-embedding-3-small | 1536 |
| OpenAI | text-embedding-3-large | 3072 |

### Paginas relacionadas

- [Vision general del sistema de memoria](/es/prx/memory/)
- [Backend SQLite](/es/prx/memory/#sqlite)
- [Higiene de memoria](#hygiene)

---

## Busqueda vectorial y procesamiento de texto {#vector-search}

PRX incluye un pipeline de procesamiento de texto que potencia la recuperacion semantica de memoria. Este pipeline maneja la fragmentacion de texto, embedding vectorial, extraccion de temas y filtrado de contenido -- transformando texto de conversacion crudo en entradas de memoria organizadas y buscables.

### Arquitectura

El pipeline de procesamiento de texto consiste en cuatro etapas, cada una configurable de forma independiente:

```
Raw Text
  │
  ▼
┌──────────┐    ┌───────────┐    ┌───────────┐    ┌──────────┐
│ Chunker  │───►│ Embedder  │───►│  Topic    │───►│ Filter   │
│          │    │           │    │ Extractor │    │          │
└──────────┘    └───────────┘    └───────────┘    └──────────┘
  Split text      Vectorize       Classify         Decide if
  into chunks     each chunk      by topic         worth saving
```

### Busqueda vectorial

La busqueda vectorial permite la recuperacion por similitud semantica -- encontrar memorias conceptualmente relacionadas con una consulta incluso cuando las palabras exactas difieren.

#### Como funciona

1. **Indexacion** -- cada fragmento de memoria se convierte en un vector denso (ej., 768 dimensiones)
2. **Almacenamiento** -- los vectores se almacenan en un indice vectorial (sqlite-vec, pgvector o en memoria)
3. **Consulta** -- la consulta de busqueda se convierte en embedding usando el mismo modelo
4. **Recuperacion** -- el indice devuelve los K vectores principales por similitud de coseno
5. **Reclasificacion** -- opcionalmente, los resultados se reclasifican usando un cross-encoder para mayor precision

#### Configuracion

```toml
[memory.vector]
enabled = true
index_type = "sqlite-vec"       # "sqlite-vec", "pgvector", or "memory"
similarity_metric = "cosine"    # "cosine", "dot_product", or "euclidean"
top_k = 10
similarity_threshold = 0.5
rerank = false
rerank_model = "cross-encoder/ms-marco-MiniLM-L-6-v2"
```

#### Tipos de indice

| Tipo de indice | Almacenamiento | Persistencia | Ideal para |
|---------------|----------------|-------------|------------|
| `sqlite-vec` | Archivo local | Si | Usuario unico, despliegues locales |
| `pgvector` | PostgreSQL | Si | Multi-usuario, despliegues en produccion |
| `memory` | En proceso | No (solo sesion) | Pruebas y sesiones efimeras |

#### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `enabled` | `bool` | `true` | Habilitar o deshabilitar la busqueda vectorial |
| `index_type` | `String` | `"sqlite-vec"` | Backend del indice vectorial |
| `similarity_metric` | `String` | `"cosine"` | Metrica de distancia para comparacion de similitud |
| `top_k` | `usize` | `10` | Numero de resultados a devolver por consulta |
| `similarity_threshold` | `f64` | `0.5` | Puntuacion minima de similitud (0.0--1.0) para incluir en resultados |
| `rerank` | `bool` | `false` | Habilitar reclasificacion con cross-encoder para precision mejorada |
| `rerank_model` | `String` | `""` | Nombre del modelo cross-encoder (solo usado cuando `rerank = true`) |
| `ef_search` | `usize` | `64` | Parametro de busqueda HNSW (mayor = mas preciso, mas lento) |

### Fragmentacion de texto

Antes del embedding, el texto largo debe dividirse en fragmentos mas pequenos. PRX proporciona dos estrategias de fragmentacion: consciente de tokens y semantica.

#### Fragmentacion consciente de tokens

La fragmentacion consciente de tokens divide el texto en limites de tokens para asegurar que cada fragmento quepa dentro de la ventana de contexto del modelo de embeddings. Respeta limites de palabras y oraciones para evitar cortar a mitad de palabra.

```toml
[memory.chunker]
strategy = "token"
max_tokens = 512
overlap_tokens = 64
tokenizer = "cl100k_base"     # OpenAI-compatible tokenizer
```

El algoritmo:

1. Tokeniza el texto de entrada usando el tokenizador configurado
2. Divide en fragmentos de como maximo `max_tokens` tokens
3. Cada fragmento se superpone con el anterior en `overlap_tokens` para preservar contexto en los limites
4. Los limites de fragmentos se ajustan para alinearse con saltos de oracion o parrafo cuando es posible

#### Fragmentacion semantica

La fragmentacion semantica usa similitud de embeddings para encontrar limites naturales de tema en el texto. En lugar de dividir en conteos fijos de tokens, detecta donde cambia el tema.

```toml
[memory.chunker]
strategy = "semantic"
max_tokens = 1024
min_tokens = 64
breakpoint_threshold = 0.3
```

El algoritmo:

1. Dividir el texto en oraciones
2. Computar embeddings para cada oracion
3. Calcular similitud de coseno entre oraciones consecutivas
4. Cuando la similitud cae por debajo de `breakpoint_threshold`, insertar un limite de fragmento
5. Fusionar fragmentos pequenos (por debajo de `min_tokens`) con fragmentos adyacentes

#### Referencia de configuracion de fragmentacion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `strategy` | `String` | `"token"` | Estrategia de fragmentacion: `"token"` o `"semantic"` |
| `max_tokens` | `usize` | `512` | Tokens maximos por fragmento |
| `overlap_tokens` | `usize` | `64` | Superposicion entre fragmentos consecutivos (solo estrategia token) |
| `tokenizer` | `String` | `"cl100k_base"` | Nombre del tokenizador para conteo de tokens |
| `min_tokens` | `usize` | `64` | Tokens minimos por fragmento (solo estrategia semantica) |
| `breakpoint_threshold` | `f64` | `0.3` | Umbral de caida de similitud para limites de tema (solo estrategia semantica) |

#### Elegir una estrategia

| Criterio | Consciente de tokens | Semantica |
|----------|---------------------|-----------|
| Velocidad | Rapida (sin llamadas de embedding durante fragmentacion) | Mas lenta (requiere embedding por oracion) |
| Calidad | Buena para contenido uniforme | Mejor para documentos multi-tema |
| Predictibilidad | Tamanos de fragmento consistentes | Tamanos de fragmento variables |
| Caso de uso | Logs de chat, mensajes cortos | Documentos largos, notas de reuniones |

### Extraccion de temas

PRX extrae automaticamente temas de las entradas de memoria para organizarlas en categorias. Los temas mejoran la recuperacion habilitando busqueda filtrada dentro de dominios especificos.

#### Como funciona

1. Despues de la fragmentacion, cada fragmento se analiza por palabras clave de tema y contenido semantico
2. El extractor de temas asigna una o mas etiquetas de tema de una taxonomia configurable
3. Los temas se almacenan junto a la entrada de memoria como metadatos
4. Durante la recuperacion, las consultas pueden filtrar opcionalmente por tema para acotar resultados

#### Configuracion

```toml
[memory.topics]
enabled = true
max_topics_per_entry = 3
taxonomy = "auto"               # "auto", "fixed", or "hybrid"
custom_topics = []              # only used when taxonomy = "fixed" or "hybrid"
min_confidence = 0.6
```

#### Modos de taxonomia

| Modo | Descripcion |
|------|-------------|
| `auto` | Los temas se generan dinamicamente del contenido. Se crean nuevos temas segun sea necesario. |
| `fixed` | Solo se asignan temas de `custom_topics`. El contenido que no coincide con ningun tema queda sin categorizar. |
| `hybrid` | Prefiere `custom_topics` pero crea nuevos temas cuando el contenido no coincide con ninguna etiqueta existente. |

#### Referencia de configuracion de temas

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `enabled` | `bool` | `true` | Habilitar o deshabilitar la extraccion de temas |
| `max_topics_per_entry` | `usize` | `3` | Etiquetas de tema maximas por entrada de memoria |
| `taxonomy` | `String` | `"auto"` | Modo de taxonomia: `"auto"`, `"fixed"` o `"hybrid"` |
| `custom_topics` | `[String]` | `[]` | Etiquetas de temas personalizadas para taxonomias fixed/hybrid |
| `min_confidence` | `f64` | `0.6` | Puntuacion minima de confianza (0.0--1.0) para asignar un tema |

### Filtrado de contenido

No todos los mensajes valen la pena guardar en memoria a largo plazo. El filtro de contenido aplica heuristicas de autoguardado para decidir que contenido debe persistirse y cual debe descartarse.

#### Heuristicas de autoguardado

El filtro evalua cada entrada de memoria candidata contra varios criterios:

| Heuristica | Descripcion | Peso |
|-----------|-------------|------|
| **Densidad de informacion** | Proporcion de tokens unicos sobre tokens totales. Texto de baja densidad (ej., "ok", "gracias") se filtra | Alto |
| **Novedad** | Similitud con memorias existentes. Contenido demasiado similar a lo ya almacenado se omite | Alto |
| **Relevancia** | Similitud semantica con los intereses conocidos del usuario y temas activos | Medio |
| **Accionabilidad** | Presencia de elementos de accion, decisiones o compromisos (ej., "Voy a...", "hagamos...") | Medio |
| **Sesgo de recencia** | El contexto reciente se pondera mas alto para relevancia a corto plazo | Bajo |

Se computa una puntuacion compuesta como suma ponderada. Las entradas que puntuan por debajo del `autosave_threshold` no se persisten.

#### Configuracion

```toml
[memory.filter]
enabled = true
autosave_threshold = 0.4
novelty_threshold = 0.85        # skip if >85% similar to existing memory
min_length = 20                 # skip entries shorter than 20 characters
max_length = 10000              # truncate entries longer than 10,000 characters
exclude_patterns = [
    "^(ok|thanks|got it|sure)$",
    "^\\s*$",
]
```

#### Referencia de configuracion del filtro

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `enabled` | `bool` | `true` | Habilitar o deshabilitar el filtrado de contenido |
| `autosave_threshold` | `f64` | `0.4` | Puntuacion compuesta minima (0.0--1.0) para persistir una memoria |
| `novelty_threshold` | `f64` | `0.85` | Similitud maxima con memorias existentes antes de deduplicacion |
| `min_length` | `usize` | `20` | Longitud minima de caracteres para una entrada de memoria |
| `max_length` | `usize` | `10000` | Longitud maxima de caracteres (entradas mas largas se truncan) |
| `exclude_patterns` | `[String]` | `[]` | Patrones regex para contenido que nunca debe guardarse |

### Ejemplo de pipeline completo

Una configuracion completa combinando las cuatro etapas:

```toml
[memory]
backend = "embeddings"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768

[memory.vector]
enabled = true
index_type = "sqlite-vec"
top_k = 10
similarity_threshold = 0.5

[memory.chunker]
strategy = "semantic"
max_tokens = 1024
min_tokens = 64
breakpoint_threshold = 0.3

[memory.topics]
enabled = true
taxonomy = "hybrid"
custom_topics = ["coding", "architecture", "debugging", "planning"]

[memory.filter]
enabled = true
autosave_threshold = 0.4
novelty_threshold = 0.85
```

### Paginas relacionadas

- [Vision general del sistema de memoria](/es/prx/memory/)
- [Backend de embeddings](#embeddings) -- configuracion del proveedor de embeddings
- [Backend SQLite](/es/prx/memory/#sqlite) -- almacenamiento local para indice sqlite-vec
- [Backend PostgreSQL](/es/prx/memory/#postgres) -- almacenamiento para indice pgvector
- [Higiene de memoria](#hygiene) -- estrategias de compactacion y limpieza

---

## Generacion Aumentada por Recuperacion (RAG) {#rag}

PRX implementa Generacion Aumentada por Recuperacion (RAG) para mejorar las respuestas del LLM con contexto relevante de la memoria y almacenes de conocimiento del agente. En lugar de depender unicamente del conocimiento parametrico del LLM, RAG recupera documentos pertinentes y los inyecta en el prompt -- reduciendo alucinaciones y fundamentando las respuestas en informacion factual y actualizada.

### Vision general

El pipeline RAG se ejecuta antes de cada llamada LLM en el bucle del agente:

```
User Message
    │
    ▼
┌──────────────────────────┐
│  1. Query Formulation     │  Extract search terms from the
│                           │  user message + conversation context
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  2. Embedding Generation  │  Convert query to a vector using
│                           │  the configured embedding provider
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  3. Memory Search         │  Search across memory backends:
│                           │  vector similarity + full-text
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  4. Relevance Filtering   │  Score and filter results above
│                           │  the relevance threshold
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  5. Context Injection     │  Format results and inject into
│                           │  the system prompt / context window
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  6. LLM Generation        │  Model generates response with
│                           │  full context available
└──────────────────────────┘
```

### Configuracion

Habilita RAG en `config.toml`:

```toml
[memory]
backend = "embeddings"  # RAG requires the embeddings backend

[memory.embeddings]
# Embedding provider: "openai" | "ollama" | "local"
provider = "openai"
model = "text-embedding-3-small"
dimensions = 1536

# Vector store backend
vector_store = "sqlite"  # "sqlite" | "postgres" | "qdrant"

[rag]
enabled = true

# Maximum number of retrieved chunks to inject into context.
max_results = 10

# Minimum relevance score (0.0 to 1.0) for a chunk to be included.
relevance_threshold = 0.3

# Maximum total tokens allocated for RAG context.
# Prevents context window overflow.
max_context_tokens = 4000

# Strategy for selecting which chunks to include when
# max_context_tokens would be exceeded.
# "top_k" -- highest relevance scores first
# "mmr" -- maximal marginal relevance (diversity + relevance)
selection_strategy = "top_k"
```

#### Proveedores de embeddings

PRX soporta multiples proveedores de embeddings:

| Proveedor | Modelo | Dimensiones | Notas |
|-----------|--------|-------------|-------|
| OpenAI | text-embedding-3-small | 1536 | Mejor relacion calidad/costo |
| OpenAI | text-embedding-3-large | 3072 | Mayor calidad |
| Ollama | nomic-embed-text | 768 | Local, sin costo de API |
| Ollama | mxbai-embed-large | 1024 | Local, mayor calidad |
| Local | fastembed | 384 | Incluido, sin red |

Configura el proveedor de embeddings:

```toml
# OpenAI embeddings
[memory.embeddings]
provider = "openai"
model = "text-embedding-3-small"
api_key = "${OPENAI_API_KEY}"

# Ollama embeddings (local)
[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
endpoint = "http://localhost:11434"

# Built-in local embeddings (no external service)
[memory.embeddings]
provider = "local"
model = "fastembed"
```

### Estrategias de fragmentacion

Antes de que los documentos puedan ser embebidos y buscados, deben dividirse en fragmentos. PRX soporta varias estrategias de fragmentacion:

| Estrategia | Descripcion | Ideal para |
|-----------|-------------|------------|
| `fixed_size` | Dividir en conteos fijos de tokens con superposicion | Documentos uniformes |
| `sentence` | Dividir en limites de oraciones | Prosa y texto natural |
| `paragraph` | Dividir en limites de parrafos | Documentos estructurados |
| `semantic` | Dividir en limites de temas usando embeddings | Documentos largos y variados |
| `recursive` | Division jerarquica (encabezado > parrafo > oracion) | Markdown/codigo |

```toml
[rag.chunking]
strategy = "recursive"

# Target chunk size in tokens.
chunk_size = 512

# Overlap between adjacent chunks (prevents losing context at boundaries).
chunk_overlap = 64

# For recursive strategy: separators in priority order.
separators = ["\n## ", "\n### ", "\n\n", "\n", ". "]
```

### Pipeline de recuperacion

#### Pasos 1-3: Consulta, embedding, busqueda

El modulo RAG extrae una consulta de busqueda del mensaje mas reciente del usuario (opcionalmente reformulada via LLM con `query_reformulation = true`), la convierte en un vector usando el proveedor de embeddings, y busca a traves de todos los backends de memoria simultaneamente -- similitud vectorial (coseno) y busqueda de texto completo (FTS5/pg_trgm). Los resultados se fusionan y deduplican.

#### Paso 4: Filtrado por relevancia

Cada resultado recibe una puntuacion de relevancia entre 0.0 y 1.0. Los resultados por debajo de `relevance_threshold` se descartan. La puntuacion considera:

- Similitud coseno vectorial (senal principal)
- Puntuacion de coincidencia de texto completo (factor de impulso)
- Recencia (memorias mas nuevas reciben un ligero impulso)
- Prioridad de fuente (memorias centrales clasificadas mas alto que las de conversacion)

#### Paso 5: Inyeccion de contexto

Los resultados filtrados se formatean con etiquetas XML estructuradas (`<context><memory source="..." relevance="...">`) y se inyectan en el prompt del LLM. El contexto total inyectado se limita a `max_context_tokens` para prevenir desbordamiento de la ventana de contexto.

### Estrategias de seleccion

#### Top-K

La estrategia por defecto. Selecciona los K fragmentos de mayor puntuacion que caben dentro de `max_context_tokens`. Simple y predecible, pero puede devolver resultados redundantes cuando multiples fragmentos cubren el mismo tema.

#### Relevancia Marginal Maxima (MMR)

MMR equilibra relevancia con diversidad. Selecciona iterativamente fragmentos que son tanto relevantes para la consulta como diferentes de los fragmentos ya seleccionados:

```toml
[rag]
selection_strategy = "mmr"

# Lambda controls the relevance-diversity tradeoff.
# 1.0 = pure relevance (same as top_k)
# 0.0 = pure diversity
mmr_lambda = 0.7
```

MMR se recomienda cuando la base de conocimiento contiene informacion superpuesta o redundante.

### Indexacion de documentos

#### Indexacion automatica

Las memorias almacenadas via la herramienta `memory_store` se convierten automaticamente en embeddings y se indexan. No se requiere configuracion adicional.

#### Ingesta manual de documentos

Para ingesta masiva de documentos, usa el CLI:

```bash
# Index a single file or directory
prx rag index /path/to/document.md
prx rag index /path/to/docs/ --recursive

# Re-index all documents (rebuilds embeddings)
prx rag reindex
```

Formatos soportados: Markdown (`.md`), texto plano (`.txt`), PDF (`.pdf`), HTML (`.html`) y codigo fuente (`.rs`, `.py`, `.js`).

### Ajuste de rendimiento

| Parametro | Recomendacion |
|-----------|---------------|
| `chunk_size` | 256-512 tokens para preguntas y respuestas, 512-1024 para resumen |
| `chunk_overlap` | 10-20% del chunk_size |
| `max_results` | 5-15 para la mayoria de casos de uso |
| `relevance_threshold` | 0.3-0.5 (ajustar segun calidad) |

### Notas de seguridad

- El contexto RAG se inyecta en el prompt del LLM. Asegurate de que los documentos almacenados no contengan datos sensibles a menos que el agente este autorizado a acceder a ellos.
- Cuando `memory.acl_enabled = true`, RAG respeta las listas de control de acceso. Solo se recuperan memorias accesibles para el principal actual.
- Las llamadas a la API de embeddings transmiten el contenido del documento al proveedor de embeddings. Para datos sensibles, usa un proveedor de embeddings local (`ollama` o `local`).

### Paginas relacionadas

- [Sistema de memoria](/es/prx/memory/)
- [Embeddings](#embeddings)
- [Busqueda vectorial](#vector-search)
- [Backend SQLite](/es/prx/memory/#sqlite)
- [Backend PostgreSQL](/es/prx/memory/#postgres)

---

## Higiene de memoria {#hygiene}

La higiene de memoria se refiere a los procesos de mantenimiento automatico que mantienen el sistema de memoria saludable, relevante y dentro de los presupuestos de tamano. PRX ejecuta tareas de higiene periodicamente para compactar, deduplicar y podar memorias.

### Vision general

Sin higiene, los almacenes de memoria crecen sin limites y la calidad de recuperacion se degrada a medida que entradas irrelevantes diluyen los resultados de busqueda. El sistema de higiene aborda esto a traves de:

- **Compactacion** -- resumir grupos de memorias relacionadas en entradas concisas
- **Deduplicacion** -- fusionar entradas semanticamente duplicadas
- **Poda** -- eliminar memorias obsoletas o de baja relevancia
- **Archivado** -- mover memorias antiguas a almacenamiento frio

### Pipeline de higiene

```
Trigger (schedule or threshold)
    │
    ▼
┌──────────────┐
│ Deduplication │──── Merge near-duplicates
└──────┬───────┘
       ▼
┌──────────────┐
│  Compaction   │──── Summarize related entries
└──────┬───────┘
       ▼
┌──────────────┐
│   Pruning     │──── Remove stale entries
└──────┬───────┘
       ▼
┌──────────────┐
│   Archival    │──── Move to cold storage
└──────────────┘
```

### Configuracion

```toml
[memory.hygiene]
enabled = true
schedule = "daily"  # "hourly" | "daily" | "weekly"
max_entries = 10000
compaction_threshold = 100  # compact when group exceeds this size
prune_after_days = 90
dedup_similarity_threshold = 0.95
```

### Activacion manual

Puedes activar manualmente la higiene desde el CLI:

```bash
prx memory compact
prx memory prune --older-than 90d
prx memory stats
```

### Paginas relacionadas

- [Vision general del sistema de memoria](/es/prx/memory/)
- [Auto-evolucion L1](/es/prx/self-evolution/#l1-memory) -- Compactacion de memoria en la auto-evolucion
