---
title: Sistema de auto-evolucion
description: Vision general del sistema de auto-evolucion de 3 capas de PRX para mejora autonoma de agentes.
---
# Sistema de auto-evolucion

PRX incluye un sistema de auto-evolucion de 3 capas que permite a los agentes mejorar su comportamiento de forma autonoma con el tiempo. El sistema analiza continuamente el rendimiento del agente y aplica mejoras graduales -- desde optimizacion de memoria hasta ajuste de prompts y cambios de politicas estrategicas.

## Vision general

La auto-evolucion se organiza en tres capas, cada una operando a un nivel de abstraccion diferente:

| Capa | Alcance | Frecuencia | Riesgo |
|------|---------|-----------|--------|
| [L1: Memoria](#l1-memory) | Compactacion de memoria, agrupacion por temas | Cada sesion | Bajo |
| [L2: Prompt](#l2-prompt) | Optimizacion de prompt del sistema, pruebas A/B | Diaria/semanal | Medio |
| [L3: Estrategia](#l3-strategy) | Politicas de herramientas, reglas de enrutamiento, gobernanza | Semanal/mensual | Alto |

## Arquitectura

```
+---------------------------------------+
|       Motor de auto-evolucion         |
|                                        |
|  L3: Estrategia ← Frecuencia baja     |
|    |-- Ajuste de politicas de herram.  |
|    |-- Optimizacion de enrutamiento    |
|    +-- Ajustes de gobernanza           |
|                                        |
|  L2: Prompt     ← Frecuencia media    |
|    |-- Refinamiento de prompt sistema  |
|    +-- Framework de pruebas A/B        |
|                                        |
|  L1: Memoria    ← Frecuencia alta     |
|    |-- Compactacion de memoria         |
|    +-- Agrupacion por temas            |
+---------------------------------------+
```

## Seguridad primero

Cada propuesta de evolucion pasa por un pipeline de seguridad antes de su ejecucion. Consulta [Seguridad](/es/prx/self-evolution/pipeline#safety) para detalles sobre proteccion de rollback y verificaciones de cordura.

## Configuracion

```toml
[self_evolution]
enabled = false  # solo por opt-in
auto_apply = false  # requiere aprobacion manual por defecto

[self_evolution.l1]
enabled = true
schedule = "after_session"

[self_evolution.l2]
enabled = false
schedule = "weekly"

[self_evolution.l3]
enabled = false
schedule = "monthly"
require_approval = true
```

## Paginas relacionadas

- [L1: Compactacion de memoria](#l1-memory)
- [L2: Optimizacion de prompt](#l2-prompt)
- [L3: Ajuste de estrategia](#l3-strategy)
- [Pipeline de evolucion](/es/prx/self-evolution/pipeline)
- [Seguridad y rollback](/es/prx/self-evolution/pipeline#safety)

---

## L1: Evolucion de memoria {#l1-memory}

La capa 1 es la capa de auto-evolucion mas frecuente y de menor riesgo. Opera sobre el sistema de memoria del agente, compactando automaticamente entradas redundantes y agrupando recuerdos relacionados por tema.

### Vision general

La evolucion L1 se ejecuta despues de cada sesion (o segun un cronograma configurable) y realiza:

- **Compactacion** -- fusionar multiples entradas de memoria relacionadas en resumenes concisos
- **Agrupacion por temas** -- agrupar recuerdos por similitud semantica
- **Puntuacion de relevancia** -- ajustar pesos de memoria basandose en frecuencia de acceso
- **Poda** -- eliminar recuerdos que se han vuelto obsoletos o contradichos

### Como funciona

1. Despues de que una sesion termina, L1 analiza los recuerdos recien almacenados
2. Identifica clusters de entradas relacionadas usando similitud de embeddings
3. Los clusters que exceden un umbral de tamano se compactan en resumenes
4. Las puntuaciones de relevancia de memoria se actualizan basandose en frecuencia de recuperacion

### Configuracion

```toml
[self_evolution.l1]
enabled = true
schedule = "after_session"  # o "hourly", "daily"
compaction_threshold = 10
cluster_similarity = 0.8
min_access_count = 2
```

### Paginas relacionadas

- [Vision general de auto-evolucion](/es/prx/self-evolution/)
- [Higiene de memoria](/es/prx/memory/retrieval#hygiene)
- [L2: Optimizacion de prompt](#l2-prompt)

---

## L2: Evolucion de prompt {#l2-prompt}

La capa 2 opera a frecuencia media para refinar los prompts del sistema del agente. Analiza metricas de calidad de conversacion y propone modificaciones de prompt, probandolas a traves de un framework A/B antes de su adopcion permanente.

### Vision general

La evolucion L2 aborda:

- **Refinamiento de prompt del sistema** -- mejorar la claridad de instrucciones y cobertura de tareas
- **Ajuste de persona** -- ajustar tono, verbosidad y estilo de comunicacion
- **Instrucciones de uso de herramientas** -- optimizar como se describen las herramientas al LLM
- **Pruebas A/B** -- validar estadisticamente los cambios de prompt antes del despliegue

### Framework de pruebas A/B

Cuando se propone una modificacion de prompt, L2 ejecuta tanto el prompt original como el modificado en paralelo durante un periodo de evaluacion configurable:

1. **Dividir trafico** -- alternar entre el prompt original y el candidato
2. **Recolectar metricas** -- rastrear completacion de tareas, satisfaccion del usuario, eficiencia de uso de herramientas
3. **Prueba estadistica** -- aplicar pruebas de significancia para determinar el ganador
4. **Promover o revertir** -- adoptar al ganador o mantener el original

### Configuracion

```toml
[self_evolution.l2]
enabled = false
schedule = "weekly"
min_samples = 50
confidence_level = 0.95
max_concurrent_experiments = 2
```

### Paginas relacionadas

- [Vision general de auto-evolucion](/es/prx/self-evolution/)
- [L1: Evolucion de memoria](#l1-memory)
- [L3: Ajuste de estrategia](#l3-strategy)
- [Seguridad y rollback](/es/prx/self-evolution/pipeline#safety)

---

## L3: Evolucion de estrategia {#l3-strategy}

La capa 3 es la capa de evolucion de mayor impacto y menor frecuencia. Modifica el comportamiento estrategico del agente -- politicas de acceso a herramientas, reglas de enrutamiento de LLM y parametros de gobernanza. Debido a su amplio impacto, los cambios L3 siempre requieren aprobacion explicita.

### Vision general

La evolucion L3 aborda:

- **Ajuste de politicas de herramientas** -- ajustar que herramientas estan disponibles y sus niveles de permisos
- **Optimizacion de enrutamiento** -- refinar heuristicas de seleccion de modelos basandose en datos de rendimiento
- **Parametros de gobernanza** -- ajustar umbrales de seguridad, limites de tasa y flujos de aprobacion
- **Optimizacion de costos** -- equilibrar calidad contra uso de recursos

### Como funciona

1. L3 recolecta datos de rendimiento agregados durante semanas/meses
2. Identifica patrones (ej., un modelo mas economico maneja adecuadamente el 80% de las consultas)
3. Propone cambios estrategicos con analisis de impacto esperado
4. Los cambios se ponen en cola para aprobacion humana
5. Los cambios aprobados se aplican con capacidad de rollback automatico

### Configuracion

```toml
[self_evolution.l3]
enabled = false
schedule = "monthly"
require_approval = true
rollback_window_hours = 168  # 7 dias
max_policy_changes_per_cycle = 3
```

### Paginas relacionadas

- [Vision general de auto-evolucion](/es/prx/self-evolution/)
- [L2: Optimizacion de prompt](#l2-prompt)
- [Pipeline de evolucion](/es/prx/self-evolution/pipeline)
- [Seguridad y rollback](/es/prx/self-evolution/pipeline#safety)
