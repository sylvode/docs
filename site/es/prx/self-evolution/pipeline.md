---
title: Pipeline de evolucion
description: El pipeline de auto-evolucion de 4 etapas en PRX -- puerta, analizar, juzgar, ejecutar.
---
# Pipeline de evolucion

Cada propuesta de auto-evolucion en PRX pasa por un pipeline de 4 etapas: puerta, analizar, juzgar y ejecutar. Este pipeline asegura que los cambios esten bien razonados, sean seguros y reversibles.

## Etapas del pipeline

```
+--------+    +---------+    +--------+    +---------+
| Puerta |--->| Analizar|--->| Juzgar |--->| Ejecutar|
+--------+    +---------+    +--------+    +---------+
```

### 1. Puerta

La etapa de puerta determina si un ciclo de evolucion debe dispararse. Verifica:

- Condiciones de cronograma (disparadores basados en tiempo)
- Suficiencia de datos (suficientes muestras para analisis)
- Salud del sistema (sin incidentes activos)
- Limites de tasa (maximo de cambios por ventana de tiempo)

### 2. Analizar

La etapa de analisis examina los datos recolectados para identificar oportunidades de mejora:

- Agregacion de metricas de rendimiento
- Deteccion de patrones e identificacion de anomalias
- Comparacion contra lineas base
- Generacion de propuestas con estimaciones de impacto esperado

### 3. Juzgar

La etapa de juicio evalua las propuestas por seguridad y correccion:

- Verificaciones de cordura contra invariantes predefinidas
- Puntuacion de evaluacion de riesgos
- Deteccion de conflictos con politicas existentes
- Enrutamiento de aprobacion (automatico para L1, manual para L3)

### 4. Ejecutar

La etapa de ejecucion aplica los cambios aprobados:

- Crear una instantanea de rollback
- Aplicar el cambio atomicamente
- Monitorear senales de regresion
- Auto-revertir si las verificaciones de cordura fallan

## Configuracion

```toml
[self_evolution.pipeline]
gate_check_interval_secs = 3600
min_data_points = 100
health_check_url = "http://localhost:3120/health"
```

## Paginas relacionadas

- [Vision general de auto-evolucion](/es/prx/self-evolution/)
- [Seguridad y rollback](#safety)

---

## Seguridad de evolucion {#safety}

La seguridad es la maxima prioridad del sistema de auto-evolucion. Cada cambio incluye capacidad de rollback, verificaciones de cordura pre/post y deteccion automatica de regresiones para prevenir modificaciones daninas.

### Mecanismos de seguridad

#### Proteccion de rollback

Cada cambio de evolucion crea una instantanea antes de su aplicacion. Si se detectan problemas, el sistema puede revertir instantaneamente al estado anterior:

- **Rollback automatico** -- se dispara cuando las verificaciones de cordura post-cambio fallan
- **Rollback manual** -- disponible via CLI para reversiones iniciadas por humanos
- **Rollback basado en tiempo** -- los cambios se auto-revierten si no se confirman explicitamente dentro de la ventana de rollback

#### Verificaciones de cordura

Antes y despues de cada cambio, el sistema valida:

- La funcionalidad principal sigue funcionando (pruebas de humo)
- Las invariantes de seguridad se mantienen (ej., sin debilitamiento de politicas de seguridad)
- Las metricas de rendimiento permanecen dentro de limites aceptables
- Sin dependencias circulares ni reglas conflictivas

#### Deteccion de regresiones

Despues de aplicar un cambio, el sistema monitorea metricas clave durante un periodo configurable:

- Tasa de completacion de tareas
- Tasa de errores
- Calidad promedio de respuestas
- Senales de satisfaccion del usuario

Si alguna metrica se degrada mas alla de un umbral, el cambio se revierte automaticamente.

### Configuracion

```toml
[self_evolution.safety]
rollback_enabled = true
rollback_window_hours = 168  # 7 dias
sanity_check_timeout_secs = 30
regression_monitoring_hours = 24
max_regression_threshold = 0.1  # 10% de degradacion dispara rollback
```

### Comandos CLI

```bash
prx evolution status          # Ver estado activo de evolucion
prx evolution rollback        # Revertir el ultimo cambio
prx evolution history         # Ver historial de evolucion
prx evolution approve <id>    # Aprobar una propuesta pendiente
```

### Paginas relacionadas

- [Vision general de auto-evolucion](/es/prx/self-evolution/)
- [Pipeline de evolucion](/es/prx/self-evolution/pipeline)
- [Motor de politicas de seguridad](/es/prx/security/policy-engine)

---

## Registro de decisiones {#decision-log}

Cada decision tomada durante un ciclo de auto-evolucion se registra en un registro de decisiones estructurado. Este registro proporciona un historial de auditoria completo de lo que decidio el sistema de evolucion, por que lo decidio y que sucedio como resultado -- permitiendo analisis posterior, depuracion y rollback seguro.

### Vision general

El registro de decisiones captura el ciclo de vida completo de las decisiones de evolucion:

- **Generacion de propuesta** -- que mejora se propuso y por que
- **Evaluacion** -- como se puntuo la propuesta contra criterios de seguridad y aptitud
- **Veredicto** -- si la propuesta fue aprobada, rechazada o diferida
- **Ejecucion** -- que cambios se aplicaron y sus efectos inmediatos
- **Resultado** -- resultados medidos despues del cambio, incluyendo cualquier regresion

A diferencia del registro de auditoria de seguridad (que registra todos los eventos de seguridad), el registro de decisiones se enfoca especificamente en el proceso de razonamiento del sistema de auto-evolucion.

### Estructura del registro de decisiones

Cada decision se almacena como un registro estructurado:

| Campo | Tipo | Descripcion |
|-------|------|-------------|
| `decision_id` | `String` | Identificador unico (UUIDv7, ordenado por tiempo) |
| `cycle_id` | `String` | El ciclo de evolucion que produjo esta decision |
| `layer` | `Layer` | Capa de evolucion: `L1` (memoria), `L2` (prompt) o `L3` (estrategia) |
| `timestamp` | `DateTime<Utc>` | Cuando se registro la decision |
| `proposal` | `Proposal` | El cambio propuesto (tipo, descripcion, parametros) |
| `rationale` | `String` | Explicacion de por que se propuso este cambio |
| `data_points` | `usize` | Numero de muestras de datos que informaron la decision |
| `fitness_before` | `f64` | Puntuacion de aptitud antes del cambio |
| `fitness_after` | `Option<f64>` | Puntuacion de aptitud despues del cambio (rellenada post-ejecucion) |
| `verdict` | `Verdict` | `approved`, `rejected`, `deferred` o `auto_approved` |
| `verdict_reason` | `String` | Por que se alcanzo el veredicto (ej., resultado de verificacion de seguridad) |
| `executed` | `bool` | Si el cambio fue realmente aplicado |
| `rollback_id` | `Option<String>` | Referencia a la instantanea de rollback, si se creo una |
| `outcome` | `Option<Outcome>` | Resultado post-ejecucion: `improved`, `neutral`, `regressed` o `rolled_back` |

#### Tipos de veredicto

| Veredicto | Descripcion | Disparador |
|-----------|-------------|-----------|
| `auto_approved` | Aprobado automaticamente por el pipeline | Cambios L1 con puntuacion de riesgo por debajo del umbral |
| `approved` | Aprobado despues de evaluacion | Cambios L2/L3 que pasan verificaciones de seguridad |
| `rejected` | Rechazado por el pipeline de seguridad | Fallo en verificaciones de cordura, riesgo demasiado alto o conflictos detectados |
| `deferred` | Pospuesto para evaluacion posterior | Datos insuficientes o preocupaciones de salud del sistema |

### Configuracion

```toml
[self_evolution.decision_log]
enabled = true
storage = "file"                # "file" o "database"
path = "~/.local/share/prx/decisions/"
format = "jsonl"                # "jsonl" o "json" (formato legible)
retention_days = 180            # auto-eliminar entradas mas antiguas de 180 dias
max_entries = 10000             # maximo de entradas antes de rotacion

[self_evolution.decision_log.database]
backend = "sqlite"
path = "~/.local/share/prx/decisions.db"
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `enabled` | `bool` | `true` | Habilitar o deshabilitar el registro de decisiones |
| `storage` | `String` | `"file"` | Backend de almacenamiento: `"file"` o `"database"` |
| `path` | `String` | `"~/.local/share/prx/decisions/"` | Directorio para archivos de log (modo archivo) |
| `format` | `String` | `"jsonl"` | Formato de archivo: `"jsonl"` (compacto) o `"json"` (legible) |
| `retention_days` | `u64` | `180` | Auto-eliminar entradas mas antiguas de N dias. 0 = conservar siempre |
| `max_entries` | `usize` | `10000` | Maximo de entradas por archivo antes de rotacion |
| `database.backend` | `String` | `"sqlite"` | Backend de base de datos: `"sqlite"` o `"postgres"` |
| `database.path` | `String` | `""` | Ruta de base de datos (SQLite) o URL de conexion (PostgreSQL) |

### Ejemplo de registro de decision

```json
{
  "decision_id": "019520b0-5678-7000-8000-000000000042",
  "cycle_id": "cycle_2026-03-21T03:00:00Z",
  "layer": "L2",
  "timestamp": "2026-03-21T03:05:12.345Z",
  "proposal": {
    "type": "prompt_refinement",
    "description": "Shorten system prompt preamble by 15% to reduce token usage",
    "parameters": {
      "target": "system_prompt.preamble",
      "old_token_count": 320,
      "new_token_count": 272
    }
  },
  "rationale": "Analysis of 500 sessions shows the preamble consumes 8% of context window with low recall contribution. A/B test variant with shortened preamble showed 3% improvement in response relevance.",
  "data_points": 500,
  "fitness_before": 0.72,
  "fitness_after": 0.75,
  "verdict": "approved",
  "verdict_reason": "Passed all safety checks. Risk score 0.12 (threshold: 0.5). No conflicts with existing policies.",
  "executed": true,
  "rollback_id": "snap_019520b0-5678-7000-8000-000000000043",
  "outcome": "improved"
}
```

### Consultar el registro de decisiones

#### Comandos CLI

```bash
# Ver decisiones recientes
prx evolution decisions --tail 20

# Filtrar por capa
prx evolution decisions --layer L2 --last 30d

# Filtrar por veredicto
prx evolution decisions --verdict rejected --last 7d

# Filtrar por resultado
prx evolution decisions --outcome regressed

# Mostrar una decision especifica con detalles completos
prx evolution decisions --id 019520b0-5678-7000-8000-000000000042

# Exportar decisiones para analisis
prx evolution decisions --last 90d --format json > decisions_q1.json
```

#### Acceso programatico

El registro de decisiones es accesible via la API del gateway:

```bash
# Listar decisiones recientes
curl -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/v1/evolution/decisions?limit=20

# Obtener una decision especifica
curl -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/v1/evolution/decisions/019520b0-5678-7000-8000-000000000042
```

### Analizar patrones de decisiones

El registro de decisiones permite varios tipos de analisis:

#### Tasa de aprobacion por capa

Rastrea que porcentaje de propuestas se aprueban en cada capa para entender la efectividad del sistema de evolucion:

```bash
prx evolution stats --last 90d
```

Ejemplo de salida:

```
Capa    Propuestas  Aprobadas  Rechazadas  Diferidas  Tasa Aprobacion
L1      142         138        2           2          97.2%
L2      28          19         6           3          67.9%
L3      5           2          3           0          40.0%
```

#### Deteccion de regresiones

Identificar decisiones que llevaron a regresiones:

```bash
prx evolution decisions --outcome regressed --last 90d
```

Cada decision con regresion incluye los valores `fitness_before` y `fitness_after`, facilitando medir el impacto y correlacionar con el cambio.

#### Rastreo de rollback

Cuando se revierte una decision, el registro graba:

1. La decision original con `outcome = "rolled_back"`
2. Un nuevo registro de decision para la accion de rollback en si
3. El `rollback_id` enlaza de vuelta a la instantanea que fue restaurada

Esta cadena permite rastrear el ciclo de vida completo: propuesta, ejecucion, deteccion de regresion y rollback.

### Rollback desde el registro de decisiones

Para revertir manualmente una decision especifica:

```bash
# Ver la decision y su instantanea de rollback
prx evolution decisions --id <decision_id>

# Restaurar la instantanea
prx evolution rollback --snapshot <rollback_id>
```

La operacion de rollback crea un nuevo registro de decision documentando la intervencion manual.

### Integracion con el sistema de seguridad

El registro de decisiones se integra con el pipeline de seguridad:

- **Pre-ejecucion** -- el pipeline de seguridad lee decisiones pasadas para detectar patrones (ej., fallos repetidos en la misma area)
- **Post-ejecucion** -- senales de regresion disparan rollback automatico, que se registra en el log
- **Limitacion de tasa** -- el pipeline verifica el registro para aplicar limites maximos de cambios por ventana de tiempo

### Limitaciones

- Los registros de decisiones son locales a la instancia PRX; despliegues multi-nodo requieren agregacion externa de logs
- El backend de archivo no soporta consultas indexadas; usa el backend de base de datos para analisis a gran escala
- Las puntuaciones de aptitud solo se rellenan despues de que la ventana de observacion se completa (configurable por capa)
- Las decisiones diferidas pueden no resolverse nunca si la condicion de aplazamiento no se re-evalua

### Paginas relacionadas

- [Vision general de auto-evolucion](/es/prx/self-evolution/)
- [Pipeline de evolucion](/es/prx/self-evolution/pipeline) -- el pipeline de 4 etapas que produce decisiones
- [Experimentos y aptitud](#experiments) -- pruebas A/B y puntuacion de aptitud
- [Seguridad y rollback](#safety) -- verificaciones de seguridad y rollback automatico

---

## Experimentos y evaluacion de aptitud {#experiments}

El sistema de auto-evolucion en PRX usa experimentos controlados y evaluacion de aptitud para medir si los cambios propuestos realmente mejoran el rendimiento del agente. Cada propuesta de evolucion por encima de L1 se prueba a traves de un experimento A/B antes de su adopcion permanente.

### Vision general

El sistema de experimentos proporciona:

- **Pruebas A/B** -- ejecutar variantes de control y tratamiento lado a lado
- **Puntuacion de aptitud** -- cuantificar el rendimiento del agente con una puntuacion compuesta
- **Validacion estadistica** -- asegurar que las mejoras son significativas, no ruido aleatorio
- **Convergencia automatica** -- promover al ganador y retirar al perdedor cuando los resultados son concluyentes

### Ciclo de vida del experimento

```
+----------+    +----------+    +----------+    +-----------+
|  Crear   |--->| Ejecutar |--->| Evaluar  |--->| Converger |
|          |    |          |    |          |    |           |
| Definir  |    | Dividir  |    | Comparar |    | Promover  |
| variantes|    | trafico  |    | aptitud  |    | o rechazar|
+----------+    +----------+    +----------+    +-----------+
```

#### 1. Crear

Se crea un experimento cuando el pipeline de evolucion genera una propuesta:

- Una variante de **control** que representa la configuracion actual
- Una variante de **tratamiento** que representa el cambio propuesto
- Parametros del experimento: duracion, tamano de muestra, division de trafico

#### 2. Ejecutar

Durante el experimento, las sesiones se asignan a variantes:

- Las sesiones se asignan aleatoriamente basandose en la proporcion de division de trafico
- Cada sesion se ejecuta completamente bajo una variante (sin cambio a mitad de sesion)
- Ambas variantes se monitorean para el mismo conjunto de metricas de aptitud

#### 3. Evaluar

Despues de alcanzar la duracion minima o tamano de muestra:

- Se calculan las puntuaciones de aptitud para ambas variantes
- Se prueba la significancia estadistica (por defecto: 95% de confianza)
- Se calcula el tamano del efecto para medir la significancia practica

#### 4. Converger

Basandose en los resultados de evaluacion:

- **Gana el tratamiento** -- el cambio propuesto se promueve a la configuracion por defecto
- **Gana el control** -- el cambio propuesto se rechaza; el control se mantiene
- **Inconcluyente** -- el experimento se extiende o el cambio se difiere

### Configuracion

```toml
[self_evolution.experiments]
enabled = true
default_duration_hours = 168       # 1 semana por defecto
min_sample_size = 100              # sesiones minimas por variante
traffic_split = 0.5                # division 50/50 entre control y tratamiento
confidence_level = 0.95            # 95% de confianza estadistica requerida
min_effect_size = 0.02             # minimo 2% de mejora para aceptar

[self_evolution.experiments.auto_converge]
enabled = true
check_interval_hours = 24          # evaluar resultados cada 24 horas
max_duration_hours = 720           # forzar convergencia despues de 30 dias
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `enabled` | `bool` | `true` | Habilitar o deshabilitar el sistema de experimentos |
| `default_duration_hours` | `u64` | `168` | Duracion por defecto del experimento en horas (1 semana) |
| `min_sample_size` | `usize` | `100` | Sesiones minimas por variante antes de evaluacion |
| `traffic_split` | `f64` | `0.5` | Fraccion de sesiones asignadas a la variante de tratamiento (0.0--1.0) |
| `confidence_level` | `f64` | `0.95` | Nivel de confianza estadistica requerido |
| `min_effect_size` | `f64` | `0.02` | Mejora minima de aptitud (fraccion) para aceptar el tratamiento |
| `auto_converge.enabled` | `bool` | `true` | Promover/rechazar automaticamente cuando los resultados son concluyentes |
| `auto_converge.check_interval_hours` | `u64` | `24` | Frecuencia de verificacion de resultados del experimento |
| `auto_converge.max_duration_hours` | `u64` | `720` | Forzar convergencia despues de esta duracion (30 dias por defecto) |

### Estructura del registro de experimentos

Cada experimento se rastrea como un registro estructurado:

| Campo | Tipo | Descripcion |
|-------|------|-------------|
| `experiment_id` | `String` | Identificador unico (UUIDv7) |
| `decision_id` | `String` | Enlace a la decision originadora |
| `layer` | `Layer` | Capa de evolucion: `L1`, `L2` o `L3` |
| `status` | `Status` | `running`, `evaluating`, `converged`, `cancelled` |
| `created_at` | `DateTime<Utc>` | Cuando se creo el experimento |
| `converged_at` | `Option<DateTime<Utc>>` | Cuando concluyo el experimento |
| `control` | `Variant` | Descripcion de la variante de control |
| `treatment` | `Variant` | Descripcion de la variante de tratamiento |
| `control_sessions` | `usize` | Numero de sesiones asignadas al control |
| `treatment_sessions` | `usize` | Numero de sesiones asignadas al tratamiento |
| `control_fitness` | `FitnessScore` | Aptitud agregada para la variante de control |
| `treatment_fitness` | `FitnessScore` | Aptitud agregada para la variante de tratamiento |
| `p_value` | `Option<f64>` | Significancia estadistica (menor = mas significativo) |
| `winner` | `Option<String>` | `"control"`, `"treatment"` o `null` si es inconcluyente |

### Evaluacion de aptitud

La puntuacion de aptitud cuantifica el rendimiento del agente a traves de multiples dimensiones. La puntuacion compuesta de aptitud se usa para comparar variantes de experimentos y rastrear el progreso de evolucion en el tiempo.

#### Dimensiones de aptitud

| Dimension | Peso | Descripcion | Como se mide |
|-----------|------|-------------|-------------|
| `response_relevance` | 0.30 | Cuan relevantes son las respuestas del agente a las consultas del usuario | Puntuacion LLM-como-juez |
| `task_completion` | 0.25 | Fraccion de tareas completadas exitosamente | Tasa de exito de llamadas a herramientas |
| `response_latency` | 0.15 | Tiempo desde el mensaje del usuario hasta el primer token de respuesta | Basado en percentiles (p50, p95) |
| `token_efficiency` | 0.10 | Tokens consumidos por tarea exitosa | Menor es mejor |
| `memory_precision` | 0.10 | Relevancia de los recuerdos recuperados | Puntuacion de relevancia de recuperacion |
| `user_satisfaction` | 0.10 | Senales explicitas de retroalimentacion del usuario | Pulgar arriba/abajo, correcciones |

#### Puntuacion compuesta

La puntuacion compuesta de aptitud es una suma ponderada:

```
fitness = sum(dimension_score * dimension_weight)
```

Cada dimension se normaliza a un rango 0.0--1.0 antes de la ponderacion. La puntuacion compuesta tambien esta en el rango 0.0--1.0, donde mayor es mejor.

#### Configuracion de aptitud

```toml
[self_evolution.fitness]
evaluation_window_hours = 24       # agregar metricas sobre esta ventana
min_sessions_for_score = 10        # requerir al menos 10 sesiones para una puntuacion valida

[self_evolution.fitness.weights]
response_relevance = 0.30
task_completion = 0.25
response_latency = 0.15
token_efficiency = 0.10
memory_precision = 0.10
user_satisfaction = 0.10

[self_evolution.fitness.thresholds]
minimum_acceptable = 0.50          # aptitud por debajo de esto dispara una alerta
regression_delta = 0.05            # caida de aptitud > 5% dispara rollback
```

#### Referencia de configuracion de aptitud

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `evaluation_window_hours` | `u64` | `24` | Ventana de tiempo para agregar metricas de aptitud |
| `min_sessions_for_score` | `usize` | `10` | Sesiones minimas necesarias para calcular una puntuacion valida |
| `weights.*` | `f64` | *(ver tabla anterior)* | Peso para cada dimension de aptitud (deben sumar 1.0) |
| `thresholds.minimum_acceptable` | `f64` | `0.50` | Umbral de alerta para aptitud baja |
| `thresholds.regression_delta` | `f64` | `0.05` | Caida maxima de aptitud antes de rollback automatico |

### Comandos CLI

```bash
# Listar experimentos activos
prx evolution experiments --status running

# Ver un experimento especifico
prx evolution experiments --id <experiment_id>

# Ver resultados del experimento con desglose de aptitud
prx evolution experiments --id <experiment_id> --details

# Cancelar un experimento en ejecucion (revierte al control)
prx evolution experiments cancel <experiment_id>

# Ver puntuacion de aptitud actual
prx evolution fitness

# Ver historial de aptitud en el tiempo
prx evolution fitness --history --last 30d

# Ver desglose de aptitud por dimension
prx evolution fitness --breakdown
```

#### Ejemplo de salida de aptitud

```
Puntuacion de aptitud actual: 0.74

Dimension            Puntuacion  Peso    Contribucion
response_relevance   0.82        0.30    0.246
task_completion      0.78        0.25    0.195
response_latency     0.69        0.15    0.104
token_efficiency     0.65        0.10    0.065
memory_precision     0.71        0.10    0.071
user_satisfaction    0.60        0.10    0.060

Tendencia (ultimos 7 dias): +0.03 (mejorando)
```

### Ejemplos de experimentos

#### Optimizacion de prompt L2

Un experimento L2 tipico prueba un cambio en el prompt del sistema:

- **Control**: prompt del sistema actual (320 tokens)
- **Tratamiento**: prompt del sistema refinado (272 tokens, 15% mas corto)
- **Hipotesis**: un prompt mas corto libera ventana de contexto, mejorando la relevancia de respuestas
- **Duracion**: 7 dias, 100 sesiones por variante
- **Resultado**: aptitud del tratamiento 0.75 vs control 0.72 (p = 0.03), tratamiento promovido

#### Cambio de estrategia L3

Un experimento L3 prueba un cambio de politica de enrutamiento:

- **Control**: enrutar todas las tareas de codificacion a Claude Opus
- **Tratamiento**: enrutar tareas simples de codificacion a Claude Sonnet, complejas a Opus
- **Hipotesis**: enrutamiento eficiente en costos sin perdida de calidad
- **Duracion**: 14 dias, 200 sesiones por variante
- **Resultado**: aptitud del tratamiento 0.73 vs control 0.74 (p = 0.42), inconcluyente -- experimento extendido

### Metodos estadisticos

El sistema de experimentos utiliza los siguientes metodos estadisticos:

- **Prueba t de dos muestras** para comparar puntuaciones medias de aptitud entre variantes
- **Prueba U de Mann-Whitney** como alternativa no parametrica cuando las distribuciones de aptitud estan sesgadas
- **Correccion de Bonferroni** cuando se comparan multiples dimensiones de aptitud simultaneamente
- **Analisis secuencial** con gasto alfa para permitir detencion temprana cuando los resultados son claramente significativos

### Limitaciones

- Los experimentos requieren volumen suficiente de sesiones; despliegues de bajo trafico pueden tardar semanas en alcanzar significancia
- Las senales de satisfaccion del usuario dependen de retroalimentacion explicita, que puede ser escasa
- La puntuacion LLM-como-juez para relevancia de respuestas anade latencia y costo al pipeline de evaluacion
- Solo un experimento puede ejecutarse por capa de evolucion a la vez para evitar factores de confusion
- Las puntuaciones de aptitud son relativas al despliegue especifico; no son comparables entre diferentes instancias de PRX

### Paginas relacionadas

- [Vision general de auto-evolucion](/es/prx/self-evolution/)
- [Registro de decisiones](#decision-log) -- decisiones que disparan experimentos
- [Pipeline de evolucion](/es/prx/self-evolution/pipeline) -- el pipeline que genera propuestas
- [Seguridad y rollback](#safety) -- rollback automatico por regresion
