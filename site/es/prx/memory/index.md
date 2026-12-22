---
title: Sistema de memoria
description: Vision general del sistema de memoria de PRX con 5 backends de almacenamiento para contexto persistente del agente.
---
# Sistema de memoria

PRX proporciona un sistema de memoria flexible que permite a los agentes persistir y recuperar contexto entre conversaciones. El sistema de memoria soporta 5 backends de almacenamiento, cada uno optimizado para diferentes escenarios de despliegue.

## Vision general

El sistema de memoria cumple tres funciones principales:

- **Recuperacion** -- obtener interacciones pasadas y hechos relevantes antes de cada llamada LLM
- **Almacenamiento** -- persistir informacion importante extraida de conversaciones
- **Compactacion** -- resumir y comprimir memorias antiguas para ajustarse a los limites de contexto

## Backends de almacenamiento

| Backend | Persistencia | Busqueda | Ideal para |
|---------|-------------|----------|------------|
| [Markdown](#markdown) | Basado en archivos | Grep de texto completo | CLI de usuario unico, memoria con control de versiones |
| [SQLite](#sqlite) | Base de datos local | FTS5 texto completo | Despliegues locales, equipos pequenos |
| [PostgreSQL](#postgres) | Base de datos remota | pg_trgm + FTS | Despliegues de servidor multi-usuario |
| [Embeddings](/es/prx/memory/retrieval#embeddings) | Almacen de vectores | Similitud semantica | Recuperacion estilo RAG, bases de conocimiento grandes |
| En memoria | Ninguna (solo sesion) | Escaneo lineal | Sesiones efimeras, pruebas |

## Configuracion

Selecciona y configura el backend de memoria en `config.toml`:

```toml
[memory]
backend = "sqlite"  # "markdown" | "sqlite" | "postgres" | "embeddings" | "memory"
max_recall_items = 20
recall_relevance_threshold = 0.3

[memory.sqlite]
path = "~/.local/share/prx/memory.db"

[memory.postgres]
url = "postgresql://user:pass@localhost/prx"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768
```

## Ciclo de vida de la memoria

1. **Extraccion** -- despues de cada turno de conversacion, el sistema extrae hechos clave
2. **Deduplicacion** -- los nuevos hechos se comparan contra memorias existentes
3. **Almacenamiento** -- los hechos unicos se persisten en el backend configurado
4. **Recuperacion** -- antes de cada llamada LLM, se obtienen memorias relevantes
5. **Higiene** -- mantenimiento periodico compacta y poda entradas obsoletas

## Paginas relacionadas

- [Backend Markdown](#markdown)
- [Backend SQLite](#sqlite)
- [Backend PostgreSQL](#postgres)
- [Backend de embeddings](/es/prx/memory/retrieval#embeddings)
- [Higiene de memoria](/es/prx/memory/retrieval#hygiene)

---

## Backend de memoria Markdown {#markdown}

El backend Markdown almacena memorias como archivos Markdown estructurados en disco. Este es el backend mas simple y funciona bien para configuraciones CLI de usuario unico donde deseas que las memorias sean legibles por humanos y controlables por versiones.

### Vision general

Las memorias se organizan como archivos Markdown en un directorio configurable. Cada entrada de memoria es una seccion dentro de un archivo, agrupada por tema o fecha. El formato esta disenado para ser tanto analizable por maquina como legible por humanos.

### Estructura de archivos

```
~/.local/share/prx/memory/
  ├── facts.md          # Extracted key facts
  ├── preferences.md    # User preferences
  ├── projects/
  │   ├── project-a.md  # Project-specific memories
  │   └── project-b.md
  └── archive/
      └── 2026-02.md    # Archived older memories
```

### Configuracion

```toml
[memory]
backend = "markdown"

[memory.markdown]
directory = "~/.local/share/prx/memory"
max_file_size_kb = 512
auto_archive_days = 30
```

### Busqueda

El backend Markdown usa grep simple de texto completo para la recuperacion. Aunque no es tan sofisticado como la busqueda semantica, es rapido y no requiere dependencias adicionales.

### Limitaciones

- Sin busqueda por similitud semantica
- Escaneo lineal para la recuperacion (mas lento con almacenes de memoria grandes)
- El acceso concurrente de escritura no es seguro sin bloqueo de archivos

### Paginas relacionadas

- [Vision general del sistema de memoria](/es/prx/memory/)
- [Backend SQLite](#sqlite) -- para almacenamiento mas estructurado
- [Higiene de memoria](/es/prx/memory/retrieval#hygiene)

---

## Backend de memoria SQLite {#sqlite}

El backend SQLite almacena memorias en una base de datos SQLite local con indexacion de busqueda de texto completo FTS5. Esto proporciona almacenamiento estructurado con recuperacion rapida manteniendo todo local.

### Vision general

SQLite es el backend de memoria por defecto para PRX. Ofrece un buen equilibrio entre rendimiento, funcionalidades y simplicidad:

- Busqueda de texto completo via extension FTS5
- Transacciones ACID para escrituras confiables
- Cero configuracion (base de datos de archivo unico)
- Eficiente para hasta decenas de miles de entradas de memoria

### Esquema

El backend SQLite usa las siguientes tablas principales:

- `memories` -- almacena entradas de memoria individuales con metadatos
- `memories_fts` -- tabla virtual FTS5 para busqueda de texto completo
- `topics` -- categorizacion por temas para organizacion de memoria

### Configuracion

```toml
[memory]
backend = "sqlite"

[memory.sqlite]
path = "~/.local/share/prx/memory.db"
journal_mode = "wal"
busy_timeout_ms = 5000
```

### Busqueda de texto completo

El indice FTS5 habilita busqueda de texto completo clasificada a traves de todas las entradas de memoria. Las consultas soportan:

- Operadores booleanos (AND, OR, NOT)
- Coincidencia de frases con comillas
- Coincidencia de prefijos con asterisco
- Busqueda especifica por columna

### Paginas relacionadas

- [Vision general del sistema de memoria](/es/prx/memory/)
- [Backend PostgreSQL](#postgres) -- para despliegues multi-usuario
- [Higiene de memoria](/es/prx/memory/retrieval#hygiene)

---

## Backend de memoria PostgreSQL {#postgres}

El backend PostgreSQL almacena memorias en una base de datos PostgreSQL remota, habilitando memoria compartida entre multiples usuarios e instancias del agente. Este es el backend recomendado para despliegues en servidor.

### Vision general

El backend PostgreSQL proporciona:

- Memoria compartida entre multiples instancias de PRX
- Busqueda de texto completo via `tsvector` y `pg_trgm`
- Seguridad a nivel de fila para aislamiento multi-tenant
- Escalabilidad horizontal para despliegues grandes

### Configuracion

```toml
[memory]
backend = "postgres"

[memory.postgres]
url = "postgresql://prx:password@localhost:5432/prx_memory"
max_connections = 5
schema = "memory"
```

### Aislamiento multi-usuario

Cuando multiples usuarios comparten un backend de memoria PostgreSQL, las memorias de cada usuario estan aisladas por ID de usuario. El backend usa consultas parametrizadas para todas las operaciones para prevenir inyeccion SQL.

### Migracion

El backend PostgreSQL incluye migraciones automaticas del esquema que se ejecutan al iniciar. No se requieren pasos manuales de migracion.

### Paginas relacionadas

- [Vision general del sistema de memoria](/es/prx/memory/)
- [Backend SQLite](#sqlite) -- para despliegues locales
- [Higiene de memoria](/es/prx/memory/retrieval#hygiene)

---

## Backend de memoria Lucid.so {#lucid}

El backend Lucid conecta PRX a [Lucid.so](https://lucid.so), un servicio de memoria potenciado por IA que proporciona almacenamiento gestionado, busqueda semantica y organizacion automatica de memoria. Sirve como alternativa a los backends locales SQLite y PostgreSQL para equipos que prefieren una solucion alojada.

### Vision general

Lucid.so es una plataforma de memoria alojada en la nube disenada para agentes de IA. Maneja:

- Almacenamiento persistente de memoria con deduplicacion automatica
- Busqueda semantica potenciada por modelos de embeddings alojados
- Agrupacion automatica por temas y organizacion de memoria
- Comparticion de memoria entre sesiones a traves de multiples instancias de agente
- Gestion del ciclo de vida de memoria con politicas de retencion configurables

A diferencia de los backends locales (SQLite, PostgreSQL), Lucid no requiere gestion de base de datos. Las memorias se almacenan en la infraestructura de Lucid y se acceden via su API REST.

### Cuando usar Lucid

| Escenario | Backend recomendado |
|-----------|-------------------|
| Agente local de usuario unico | SQLite |
| Despliegue on-premise multi-usuario | PostgreSQL |
| Equipo cloud-first, minima carga operativa | **Lucid** |
| Comparticion de memoria entre dispositivos | **Lucid** |
| Entornos aislados o sin conexion | SQLite o PostgreSQL |
| Control total sobre la residencia de datos | SQLite o PostgreSQL |

### Requisitos previos

- Una cuenta de Lucid.so (registrarse en [lucid.so](https://lucid.so))
- Una clave API del panel de Lucid
- Un ID de espacio de trabajo (creado automaticamente en el primer uso, o especificar uno existente)

### Configuracion rapida

#### 1. Obtener credenciales de API

1. Inicia sesion en el [Panel de Lucid](https://app.lucid.so)
2. Navega a "Settings" y luego "API Keys"
3. Crea una nueva clave API con permisos de "Memory Read/Write"
4. Copia la clave API y tu ID de espacio de trabajo

#### 2. Configurar

```toml
[memory]
backend = "lucid"

[memory.lucid]
api_key = "luc_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
workspace_id = "ws_abc123"
```

#### 3. Verificar

```bash
prx doctor memory
```

Esto prueba la conectividad con la API de Lucid y verifica que la clave API tiene los permisos requeridos.

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `api_key` | `String` | *requerido* | Clave API de Lucid.so con permisos de lectura/escritura de memoria |
| `workspace_id` | `String` | *auto-creado* | ID de espacio de trabajo para aislamiento de memoria. Omitir para auto-crear en el primer uso |
| `base_url` | `String` | `"https://api.lucid.so/v1"` | URL base de la API de Lucid. Sobreescribir para endpoints auto-alojados o regionales |
| `timeout_secs` | `u64` | `30` | Tiempo limite de solicitud HTTP en segundos |
| `max_retries` | `u32` | `3` | Intentos maximos de reintento para fallos transitorios |
| `retry_backoff_ms` | `u64` | `500` | Retraso inicial entre reintentos (exponencial) |
| `batch_size` | `usize` | `50` | Numero de memorias a enviar por solicitud de escritura en lote |
| `top_k` | `usize` | `10` | Numero predeterminado de resultados a devolver para consultas de recuperacion |
| `similarity_threshold` | `f64` | `0.5` | Puntuacion minima de similitud (0.0--1.0) para resultados de recuperacion |
| `auto_topics` | `bool` | `true` | Habilitar la agrupacion automatica por temas de Lucid |
| `retention_days` | `u64` | `0` | Auto-eliminar memorias mas antiguas de N dias. 0 = mantener siempre |

### Como funciona

#### Almacenamiento de memoria

Cuando el agente almacena una memoria, PRX la envia a la API de Lucid:

1. El texto de memoria y metadatos se envian como solicitud POST a `/memories`
2. Lucid genera el embedding del texto usando su modelo de embeddings alojado
3. La memoria se indexa para busqueda por palabras clave y semantica
4. Si `auto_topics` esta habilitado, Lucid asigna etiquetas de tema automaticamente

#### Recuperacion de memoria

Cuando el agente necesita contexto, PRX consulta a Lucid:

1. El contexto de conversacion actual se envia como consulta de recuperacion
2. Lucid realiza una busqueda hibrida (similitud semantica + coincidencia por palabras clave)
3. Los resultados se clasifican por relevancia y se filtran por `similarity_threshold`
4. Los K resultados principales se devuelven con su texto, metadatos y puntuaciones de relevancia

#### Organizacion de memoria

Lucid proporciona gestion de memoria del lado del servidor:

- **Deduplicacion** -- memorias casi duplicadas se fusionan automaticamente
- **Agrupacion por temas** -- las memorias se agrupan en temas sin categorizacion manual
- **Compactacion** -- memorias antiguas o de baja relevancia pueden resumirse y consolidarse
- **Retencion** -- memorias expiradas se purgan segun `retention_days`

### Comparacion con backends locales

| Caracteristica | SQLite | PostgreSQL | Lucid |
|---------------|--------|-----------|-------|
| Complejidad de configuracion | Ninguna | Moderada | Minima (clave API) |
| Residencia de datos | Local | Auto-alojado | Nube (servidores de Lucid) |
| Busqueda semantica | Via complemento de embeddings | Via complemento pgvector | Integrada |
| Auto-deduplicacion | No | No | Si |
| Agrupacion automatica por temas | No | No | Si |
| Comparticion entre dispositivos | No | Si (red) | Si (nube) |
| Operacion sin conexion | Si | Si | No |
| Costo | Gratis | Gratis (auto-alojado) | Nivel gratuito + planes de pago |
| Escalabilidad | ~100K memorias | Millones | Millones (gestionado) |

### Variables de entorno

Para despliegues CI/CD o en contenedores, las credenciales pueden establecerse via variables de entorno:

```bash
export PRX_MEMORY_LUCID_API_KEY="luc_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
export PRX_MEMORY_LUCID_WORKSPACE_ID="ws_abc123"
```

Las variables de entorno tienen precedencia sobre los valores del archivo de configuracion.

### Manejo de errores

El backend Lucid maneja errores transitorios de forma elegante:

- **Fallos de red** -- reintentados hasta `max_retries` veces con backoff exponencial
- **Limitacion de velocidad** -- las respuestas 429 activan backoff automatico usando la cabecera `Retry-After`
- **Errores de autenticacion** -- registrados como errores; el agente continua sin memoria en lugar de fallar
- **Tiempo limite** -- las solicitudes que exceden `timeout_secs` se cancelan y reintentan

Cuando Lucid no es alcanzable, PRX degrada de forma elegante: el agente opera sin recuperacion de memoria hasta que se restablece la conectividad. No se pierden memorias -- las escrituras pendientes se encolan y se vacian cuando la conexion se recupera.

### Limitaciones

- Requiere conectividad a internet; no apto para entornos aislados
- Los datos de memoria se almacenan en la infraestructura de Lucid; revisa su acuerdo de procesamiento de datos para cumplimiento
- El nivel gratuito tiene limites de almacenamiento y consultas (consulta la pagina de precios de Lucid para detalles actuales)
- La latencia es mayor que los backends locales debido a los viajes de ida y vuelta por red (tipicamente 50--200ms por consulta)
- Los despliegues auto-alojados de Lucid requieren una licencia separada

### Solucion de problemas

#### Error "Authentication failed"

- Verifica que la clave API es correcta y no ha sido revocada en el panel de Lucid
- Asegurate de que la clave API tiene permisos de "Memory Read/Write"
- Comprueba que la `base_url` apunta al endpoint correcto de Lucid

#### La recuperacion de memoria no devuelve resultados

- Verifica que las memorias se han almacenado consultando el panel de Lucid
- Reduce el `similarity_threshold` (ej., a `0.3`) para ver si los resultados estan siendo filtrados
- Comprueba que el `workspace_id` coincide con el espacio de trabajo donde se almacenaron las memorias

#### Alta latencia en consultas de recuperacion

- Reduce `top_k` para devolver menos resultados por consulta
- Verifica tu latencia de red hacia el endpoint de la API de Lucid
- Considera usar una `base_url` regional si Lucid ofrece endpoints mas cercanos a tu despliegue

#### Las memorias no persisten entre sesiones

- Confirma que `backend = "lucid"` esta establecido en la seccion `[memory]`
- Verifica que el `workspace_id` es consistente en todas las instancias del agente
- Revisa los logs de PRX en busca de errores de escritura que puedan indicar persistencia fallida

### Paginas relacionadas

- [Vision general del sistema de memoria](/es/prx/memory/)
- [Backend SQLite](#sqlite) -- alternativa local de archivo unico
- [Backend PostgreSQL](#postgres) -- alternativa auto-alojada multi-usuario
- [Backend de embeddings](/es/prx/memory/retrieval#embeddings) -- memoria semantica local basada en vectores
- [Higiene de memoria](/es/prx/memory/retrieval#hygiene) -- estrategias de compactacion y limpieza
