---
title: Router LLM
description: Vision general del router inteligente de LLM en PRX para seleccion de modelos, optimizacion de costos y equilibrio de calidad.
---
# Router LLM

El router de PRX es un sistema inteligente de seleccion de modelos que elige automaticamente el mejor proveedor LLM y modelo para cada solicitud. Equilibra calidad, costo y latencia usando multiples estrategias de enrutamiento.

## Vision general

En lugar de usar siempre un unico modelo, el router selecciona dinamicamente entre los modelos configurados basandose en:

- Complejidad y tipo de consulta
- Puntuaciones de capacidad del modelo y ratings Elo
- Restricciones de costo
- Requisitos de latencia
- Datos historicos de rendimiento

## Estrategias de enrutamiento

| Estrategia | Descripcion | Mejor para |
|------------|-------------|-----------|
| [Heuristico](#heuristic) | Puntuacion basada en reglas usando caracteristicas de la consulta | Configuraciones simples, comportamiento predecible |
| [KNN](#knn) | Similitud semantica con consultas exitosas pasadas | Enrutamiento aprendido, alta precision |
| [Automix](#automix) | Comenzar barato, escalar con baja confianza | Optimizacion de costos |

## Configuracion

```toml
[router]
enabled = true
strategy = "heuristic"  # "heuristic" | "knn" | "automix"
default_model = "anthropic/claude-sonnet-4-6"

[router.models]
cheap = "anthropic/claude-haiku"
standard = "anthropic/claude-sonnet-4-6"
premium = "anthropic/claude-opus-4-6"
```

## Paginas relacionadas

- [Router heuristico](#heuristic)
- [Router KNN](#knn)
- [Router Automix](#automix)
- [Proveedores LLM](/es/prx/providers/)

---

## Router heuristico {#heuristic}

El router heuristico usa un sistema de puntuacion basado en reglas para seleccionar el modelo optimo para cada consulta. Analiza las caracteristicas de la consulta (longitud, complejidad, requisitos de herramientas) y las compara con los perfiles de capacidad de cada modelo.

### Como funciona

1. **Extraccion de caracteristicas** -- analizar la consulta en busca de longitud, patrones de palabras clave y requisitos de herramientas
2. **Puntuacion de capacidades** -- puntuar la idoneidad de cada modelo basandose en las caracteristicas extraidas
3. **Ponderacion de costo** -- aplicar preferencias de costo para favorecer modelos mas economicos en consultas simples
4. **Seleccion** -- elegir el modelo con mayor puntuacion que cumpla los umbrales minimos de calidad

### Factores de puntuacion

| Factor | Peso | Descripcion |
|--------|------|-------------|
| Coincidencia de capacidad | 0.4 | Capacidad del modelo para manejar el tipo de consulta |
| Rating Elo | 0.2 | Rendimiento historico del modelo |
| Eficiencia de costo | 0.2 | Tokens por dolar |
| Latencia | 0.1 | Tiempo de respuesta promedio |
| Ventana de contexto | 0.1 | Se ajusta al contexto de la conversacion |

### Configuracion

```toml
[router]
strategy = "heuristic"

[router.heuristic]
complexity_threshold = 0.6
prefer_cheap_below = 0.4
elo_weight = 0.2
cost_weight = 0.2
```

### Paginas relacionadas

- [Vision general del router](/es/prx/router/)
- [Router KNN](#knn)
- [Router Automix](#automix)

---

## Router KNN {#knn}

El router KNN (K-Nearest Neighbors) usa similitud semantica para comparar consultas entrantes contra una base de datos de consultas historicas con asignaciones de modelos optimos conocidas. Esto permite un enrutamiento aprendido que mejora con el tiempo.

### Como funciona

1. **Embeber consulta** -- convertir la consulta entrante en un embedding vectorial
2. **Busqueda KNN** -- encontrar las K consultas pasadas mas similares en el almacen de embeddings
3. **Votacion** -- agregar las asignaciones de modelo de los K vecinos
4. **Seleccion** -- elegir el modelo con mas votos (ponderados por similitud)

### Datos de entrenamiento

El router KNN construye su conjunto de datos a partir de:

- Registros de sesion del agente con calificaciones de calidad
- Resultados de pruebas A/B de la evolucion de prompts
- Retroalimentacion manual y correcciones

### Configuracion

```toml
[router]
strategy = "knn"

[router.knn]
k = 5
embedding_provider = "ollama"
embedding_model = "nomic-embed-text"
min_similarity = 0.6
min_dataset_size = 100
fallback_strategy = "heuristic"
```

### Arranque en frio

Cuando no hay suficientes datos de entrenamiento disponibles (por debajo de `min_dataset_size`), el router KNN recurre a la estrategia heuristica.

### Paginas relacionadas

- [Vision general del router](/es/prx/router/)
- [Router heuristico](#heuristic)
- [Router Automix](#automix)
- [Memoria de embeddings](/es/prx/memory/retrieval#embeddings)

---

## Router Automix {#automix}

El router Automix optimiza costos enviando cada consulta primero al modelo economico y solo escalando al modelo premium cuando la confianza de la respuesta inicial esta por debajo de un umbral.

### Como funciona

1. **Consulta inicial** -- enviar la consulta al modelo economico
2. **Verificacion de confianza** -- evaluar la puntuacion de confianza de la respuesta
3. **Escalar si es necesario** -- si la confianza esta por debajo del umbral, re-consultar con el modelo premium
4. **Retornar** -- devolver la primera respuesta con confianza suficiente

### Puntuacion de confianza

La confianza se evalua basandose en:

- Confianza auto-reportada en la respuesta
- Presencia de lenguaje evasivo ("No estoy seguro", "podria ser")
- Entropia a nivel de token de la respuesta
- Tasa de exito de llamadas a herramientas

### Configuracion

```toml
[router]
strategy = "automix"

[router.automix]
enabled = true
confidence_threshold = 0.7
cheap_model = "anthropic/claude-haiku"
premium_model = "anthropic/claude-opus-4-6"
max_escalations = 1
```

### Ahorro de costos

En uso tipico, Automix enruta el 60-80% de las consultas al modelo economico, logrando ahorros significativos de costo mientras mantiene la calidad para consultas complejas.

### Paginas relacionadas

- [Vision general del router](/es/prx/router/)
- [Router heuristico](#heuristic)
- [Router KNN](#knn)
