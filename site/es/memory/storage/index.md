---
title: Backends de Almacenamiento
description: "Descripción general de los backends de almacenamiento de Memory incluyendo almacenamiento basado en archivos JSON, SQLite con extensiones vectoriales y LanceDB opcional."
---
# Backends de Almacenamiento

Memory soporta múltiples backends de almacenamiento para persistir memorias y sus embeddings vectoriales. El crate `prx-memory-storage` proporciona una interfaz unificada que todos los backends implementan.

## Backends Disponibles

| Backend | Valor de Configuración | Soporte Vectorial | Persistencia | Ideal Para |
|---------|----------------------|-------------------|--------------|------------|
| JSON | `json` | Embebido en entradas | Basado en archivo | Desarrollo, conjuntos de datos pequeños |
| SQLite | `sqlite` | Columnas vectoriales integradas | Basado en archivo | Producción, conjuntos de datos medianos |
| LanceDB | `lancedb` | Índice vectorial nativo | Basado en directorio | Grandes conjuntos de datos, búsqueda ANN rápida |

::: tip Backend por Defecto
El backend por defecto es JSON (`PRX_MEMORY_BACKEND=json`), que no requiere configuración adicional. Para despliegues en producción, se recomienda SQLite.
:::

## Backend JSON

El backend más simple almacena todas las memorias en un único archivo JSON. Es ideal para desarrollo, pruebas y conjuntos de memorias pequeños (menos de 10,000 entradas).

```bash
PRX_MEMORY_BACKEND=json
PRX_MEMORY_DB=./data/memory-db.json
```

**Ventajas:**
- Sin configuración -- solo especifica una ruta de archivo.
- Legible por humanos -- inspecciona y edita con cualquier editor de texto.
- Portátil -- copia el archivo para mover tu base de datos de memorias completa.

**Limitaciones:**
- El archivo completo se carga en memoria al inicio.
- Las operaciones de escritura reescriben el archivo completo.
- Sin búsqueda vectorial indexada -- escaneo de fuerza bruta para similitud.

## Backend SQLite

SQLite proporciona transacciones ACID, consultas indexadas y soporte de columnas vectoriales integrado para búsqueda de similitud eficiente.

```bash
PRX_MEMORY_BACKEND=sqlite
PRX_MEMORY_DB=./data/memory.db
```

Ver [Almacenamiento SQLite](#sqlite) para configuración detallada.

## Backend LanceDB (Opcional)

LanceDB proporciona búsqueda vectorial de vecino más cercano aproximado (ANN) nativa con almacenamiento columnar. Habilítalo con el indicador de característica `lancedb-backend`:

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

```bash
PRX_MEMORY_BACKEND=lancedb
PRX_MEMORY_DB=./data/lancedb
```

::: warning Indicador de Característica Requerido
El soporte de LanceDB no está incluido en la compilación por defecto. Debes habilitar el indicador de característica `lancedb-backend` en tiempo de compilación.
:::

## Elegir un Backend

| Escenario | Backend Recomendado |
|-----------|---------------------|
| Desarrollo local | JSON |
| Producción con <100k entradas | SQLite |
| Producción con >100k entradas | LanceDB |
| Necesita almacenamiento legible por humanos | JSON |
| Necesita transacciones ACID | SQLite |
| Necesita búsqueda vectorial ANN rápida | LanceDB |

## Operaciones de Almacenamiento

Memory proporciona herramientas para el mantenimiento del almacenamiento:

| Herramienta | Descripción |
|-------------|-------------|
| `memory_export` | Exportar todas las memorias a un formato portátil |
| `memory_import` | Importar memorias desde una exportación |
| `memory_migrate` | Migrar entre backends de almacenamiento |
| `memory_compact` | Optimizar el almacenamiento y recuperar espacio |
| `memory_reembed` | Re-embeber todas las memorias con un nuevo modelo |

## Siguientes Pasos

- [Almacenamiento SQLite](#sqlite) -- Configuración y ajuste de SQLite
- [Búsqueda Vectorial](#vector-search) -- Cómo funciona la búsqueda por similitud vectorial
- [Referencia de Configuración](/es/memory/configuration/) -- Todas las variables de entorno

---

## Almacenamiento SQLite {#sqlite}

El backend SQLite proporciona un motor de almacenamiento robusto basado en archivos con transacciones ACID, consultas indexadas y soporte de columnas vectoriales integrado. Es el backend recomendado para despliegues en producción con hasta 100,000 memorias.

### Configuración

```bash
PRX_MEMORY_BACKEND=sqlite
PRX_MEMORY_DB=./data/memory.db
```

El archivo de base de datos se crea automáticamente en la primera ejecución. Todas las tablas, índices y columnas vectoriales son inicializados por Memory.

### Descripción del Esquema

El backend SQLite almacena memorias en un esquema estructurado:

| Columna | Tipo | Descripción |
|---------|------|-------------|
| `id` | TEXT | Identificador único de memoria |
| `text` | TEXT | Contenido de la memoria |
| `scope` | TEXT | Alcance de la memoria (global, proyecto, etc.) |
| `tags` | TEXT | Array JSON de etiquetas |
| `importance` | REAL | Puntuación de importancia (0.0--1.0) |
| `created_at` | TEXT | Timestamp ISO 8601 |
| `updated_at` | TEXT | Timestamp ISO 8601 |
| `embedding` | BLOB | Embedding vectorial (si está habilitado) |
| `metadata` | TEXT | Metadatos JSON adicionales |

### Almacenamiento Vectorial

Cuando el embedding está habilitado, los datos vectoriales se almacenan como columnas BLOB en la misma tabla que la entrada de memoria. Esta co-ubicación simplifica las consultas y evita el overhead de joins.

La búsqueda de similitud vectorial usa cálculo de similitud coseno de fuerza bruta sobre los vectores almacenados. Para conjuntos de datos de menos de 100,000 entradas, esto proporciona tiempos de consulta por debajo de un segundo (p95 inferior a 123ms según benchmarks).

### Mantenimiento

#### Compactación

Con el tiempo, las eliminaciones y actualizaciones pueden dejar espacio fragmentado. Usa `memory_compact` para recuperar espacio:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_compact",
    "arguments": {}
  }
}
```

#### Respaldo

El archivo de base de datos SQLite puede respaldarse simplemente copiando el archivo mientras el servidor está detenido:

```bash
cp ./data/memory.db ./data/memory.db.backup
```

::: warning
No copies el archivo de base de datos mientras el servidor está en ejecución. SQLite usa write-ahead logging (WAL) y una copia de archivo durante escrituras puede producir un respaldo corrupto. Detén el servidor primero o usa la herramienta `memory_export` para una exportación segura.
:::

#### Migración desde JSON

Para migrar del backend JSON a SQLite:

1. Exporta tus memorias usando `memory_export`.
2. Cambia la configuración del backend a SQLite.
3. Importa los datos exportados usando `memory_import`.

O usa la herramienta `memory_migrate` para una migración directa.

### Siguientes Pasos

- [Búsqueda Vectorial](#vector-search) -- Cómo funciona la búsqueda por similitud internamente
- [Descripción General del Almacenamiento](/es/memory/storage/) -- Comparar todos los backends
- [Referencia de Configuración](/es/memory/configuration/) -- Todas las variables de entorno

---

## Búsqueda Vectorial {#vector-search}

La búsqueda vectorial es el mecanismo central que habilita la recuperación semántica de memorias en Memory. En lugar de hacer coincidir palabras clave, la búsqueda vectorial compara la similitud matemática entre los embeddings de la consulta y la memoria para encontrar resultados conceptualmente relacionados.

### Cómo Funciona

1. **Embedding de la consulta:** La consulta de recall se envía al proveedor de embedding configurado, produciendo un vector.
2. **Cálculo de similitud:** El vector de consulta se compara contra todos los vectores de memoria almacenados usando similitud coseno.
3. **Puntuación:** Cada memoria recibe una puntuación de similitud entre -1.0 y 1.0 (mayor significa más similar).
4. **Clasificación:** Los resultados se ordenan por puntuación y se combinan con otras señales (coincidencia léxica, importancia, recencia).

```mermaid
graph TB
    QUERY["Consulta de Recall<br/>'SQL injection prevention'"]
    QEMBED["Embedding de Consulta<br/>[0.12, -0.03, 0.87, ...]"]

    subgraph Storage["Vectores de Memoria Almacenados"]
        M1["Memoria 1<br/>[0.11, -0.02, 0.85, ...]<br/>similitud: 0.97"]
        M2["Memoria 2<br/>[0.45, 0.12, -0.33, ...]<br/>similitud: 0.23"]
        M3["Memoria 3<br/>[0.09, -0.05, 0.82, ...]<br/>similitud: 0.94"]
    end

    RESULTS["Resultados Clasificados<br/>1. Memoria 1 (0.97)<br/>2. Memoria 3 (0.94)<br/>3. Memoria 2 (0.23)"]

    QUERY --> QEMBED
    QEMBED --> M1
    QEMBED --> M2
    QEMBED --> M3
    M1 --> RESULTS
    M2 --> RESULTS
    M3 --> RESULTS
```

### Similitud Coseno

Memory usa la similitud coseno como métrica de distancia. La similitud coseno mide el ángulo entre dos vectores, ignorando la magnitud:

```
similarity(A, B) = (A . B) / (|A| * |B|)
```

| Puntuación | Significado |
|------------|-------------|
| 0.95--1.0 | Significado casi idéntico |
| 0.80--0.95 | Altamente relacionado |
| 0.60--0.80 | Algo relacionado |
| < 0.60 | Probablemente no relacionado |

### Clasificación Combinada

La similitud vectorial es una señal en la clasificación multi-señal de Memory. La puntuación final combina:

| Señal | Peso | Descripción |
|-------|------|-------------|
| Similitud vectorial | Alto | Relevancia semántica de la comparación de embeddings |
| Coincidencia léxica | Medio | Superposición de palabras clave entre la consulta y el texto de memoria |
| Puntuación de importancia | Medio | Importancia asignada por el usuario o calculada por el sistema |
| Recencia | Bajo | Las memorias más recientes reciben un pequeño impulso |

La ponderación exacta depende de la configuración de recall y de si los embeddings y el reranking están habilitados.

### Rendimiento

El benchmark de 100k entradas muestra:

| Métrica | Valor |
|---------|-------|
| Tamaño del conjunto de datos | 100,000 entradas |
| Latencia p95 | 122.683ms |
| Umbral | < 300ms |
| Método | Léxico + importancia + recencia (sin llamadas de red) |

::: info
Este benchmark mide solo el path de clasificación de recuperación, sin llamadas de red de embedding o reranking. La latencia de extremo a extremo depende de los tiempos de respuesta del proveedor.
:::

### Consideraciones de Escalado

| Tamaño del Conjunto de Datos | Enfoque Recomendado |
|------------------------------|---------------------|
| < 10,000 | Similitud coseno de fuerza bruta (backend JSON o SQLite) |
| 10,000--100,000 | SQLite con escaneo vectorial en memoria |
| > 100,000 | LanceDB con indexación ANN |

Para conjuntos de datos que superan las 100,000 entradas, habilita el backend LanceDB para búsqueda de vecino más cercano aproximado (ANN), que proporciona tiempo de consulta sub-lineal.

### Siguientes Pasos

- [Motor de Embedding](/es/memory/embedding/) -- Cómo se generan los vectores
- [Reranking](/es/memory/embedding/#reranking) -- Mejora de precisión de segunda etapa
- [Backends de Almacenamiento](/es/memory/storage/) -- Elegir el backend de almacenamiento correcto
