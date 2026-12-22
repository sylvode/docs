---
title: Centro de Gobernanza
description: El centro de gobernanza de Sylvode ofrece propuestas, reglas de votación, registros de decisiones, puntuaciones de confianza, veto y escalación, apelaciones, revisiones de impacto y registros de auditoría para una toma de decisiones transparente en el equipo.
---
# Centro de Gobernanza

El centro de gobernanza aporta una toma de decisiones estructurada a la gestión de proyectos. Ofrece propuestas, votación, registros de decisiones, puntuaciones de confianza, veto y escalación, apelaciones, revisiones de impacto y registros de auditoría.

## ¿Por Qué Gobernanza?

- **Las decisiones quedan documentadas.** Las propuestas, los votos y las decisiones se almacenan, y las acciones de gobernanza se escriben en un registro de auditoría.
- **Las reglas son explícitas.** Cada propuesta indica su regla de votación y su ciclo de revisión.
- **El poder está distribuido.** Los vetadores pueden detener una propuesta, y el autor de la propuesta puede escalar un veto a una votación entre los vetadores del dominio.
- **La participación se pondera según la trayectoria.** Las puntuaciones de confianza por proyecto y dominio determinan el peso del voto de cada votante.

## Módulos de Gobernanza

```mermaid
graph TB
    GOV["Governance Center"]
    GOV --> PROP["Proposals<br/>Draft · Open · Voting"]
    GOV --> VOTE["Voting<br/>Rules · Weighted tally"]
    GOV --> DEC["Decision Records"]
    GOV --> VETO["Veto & Escalation"]
    GOV --> TRUST["Trust Scores<br/>Levels · History · Appeals"]
    GOV --> AUDIT["Audit Logs"]

    PROP --> VOTE
    VOTE --> DEC
    VETO --> PROP
    TRUST --> VOTE
```

| Módulo | Descripción |
|--------|-------------|
| [Propuestas](#proposals) | Crear, discutir, enviar y votar propuestas |
| [Votación y Decisiones](#voting) | Reglas de votación, recuentos ponderados, registros de decisiones, veto y escalación |
| [Puntuaciones de Confianza](#trust-scores) | Puntuaciones por usuario, por proyecto y dominio, niveles, pesos de voto y apelaciones |
| Dominios de decisión | Dominios por proyecto a los que se acotan las propuestas, los vetadores y las puntuaciones de confianza |
| Revisiones de impacto | Revisiones posteriores a la decisión con participantes |
| Registros de auditoría | Registro de las acciones de gobernanza |

La interfaz web tiene las páginas **Proposals**, **Governance** (con **Config** y **Audit logs**), **Proposal templates**, **Impact reviews**, **Trust board** y **Decisions analytics**.

## Tablas de la Base de Datos

El módulo de gobernanza guarda sus datos en estas tablas:

| Tabla | Propósito |
|-------|---------|
| `proposals` | Registros de propuestas |
| `proposal_templates` | Plantillas de propuesta reutilizables |
| `proposal_comments` | Discusión sobre las propuestas |
| `proposal_issue_links` | Vínculos entre propuestas e incidencias |
| `votes` | Votos individuales |
| `decisions` | Registros de decisiones |
| `decision_domains` | Dominios de decisión |
| `decision_audit_reports` | Informes de auditoría |
| `governance_configs` | Configuración de gobernanza por proyecto |
| `governance_audit_logs` | Registro de acciones de gobernanza |
| `vetoers` | Usuarios con poder de veto, por proyecto y dominio |
| `veto_events` | Vetos y escalaciones |
| `appeals` | Apelaciones contra cambios en la puntuación de confianza |
| `trust_scores` | Puntuaciones de confianza actuales |
| `trust_score_logs` | Historial de cambios de la puntuación de confianza |
| `impact_reviews` | Revisiones de impacto |
| `impact_metrics` | Métricas de las revisiones de impacto |
| `review_participants` | Participantes de las revisiones de impacto |
| `feedback_loop_links` | Vínculos del ciclo de retroalimentación |

## Endpoints de la API

Todas las rutas son relativas a `/api/v1`:

| Categoría | Rutas | Operaciones |
|----------|-------|------------|
| Propuestas | `/proposals`, `/proposals/{id}`, `/proposals/{id}/submit`, `/proposals/{id}/start-voting`, `/proposals/{id}/archive`, `/proposals/{id}/votes`, `/proposals/{id}/comments`, `/proposals/{id}/issues` | Crear, actualizar, enviar, votar, comentar, vincular incidencias, archivar |
| Veto | `/proposals/{id}/veto`, `/proposals/{id}/veto/escalation`, `/proposals/{id}/veto/escalation/vote`, `/vetoers` | Vetar, retirar, escalar, votar la escalación, gestionar vetadores |
| Decisiones | `/decisions`, `/decisions/{id}`, `/proposals/{id}/decision`, `/decisions/analytics` | Registros de decisiones |
| Gobernanza | `/governance/config`, `/governance/audit-logs` | Configuración por proyecto, registros de auditoría |
| Puntuaciones de confianza | `/trust-scores`, `/trust-scores/{user_id}`, `/trust-scores/{user_id}/history`, `/trust-scores/appeals` | Puntuaciones, historial, apelaciones |
| Plantillas | `/proposal-templates` | Plantillas de propuesta |
| Revisiones de impacto | `/proposals/{id}/impact-review`, `/impact-reviews` | Revisiones de impacto y participantes |
| Dominios | `/projects/{project_id}/domains`, `/decision-domains` | Dominios de decisión |

Consulta la [Referencia de Endpoints](/es/sylvode/api/#endpoints) para ver la lista completa.

## Herramientas MCP

| Herramienta | Parámetros obligatorios | Descripción |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | Lista propuestas; filtros opcionales `status`, `proposal_type`, `domain` |
| `proposals.get` | `proposal_id` | Obtiene los detalles de una propuesta |
| `proposals.create` | `title`, `content`, `project_id` | Crea una propuesta en estado de borrador |
| `proposals.create_from_result` | `check_result_id` | Crea una propuesta a partir de un resultado de comprobación |
| `check_results.create` | `project_id`, `title`, `summary` | Registra un resultado de comprobación para una acción de alto riesgo |
| `context.get_governance` | `project_id` | Contexto de gobernanza y de flujo de trabajo de un proyecto |

## Próximos Pasos

- [Propuestas](#proposals) -- Crear y gestionar propuestas
- [Votación y Decisiones](#voting) -- Reglas de votación y decisiones
- [Puntuaciones de Confianza](#trust-scores) -- Cómo funcionan las puntuaciones de confianza

---

## Propuestas {#proposals}

Las propuestas son el punto de entrada para las decisiones de gobernanza en Sylvode. Una propuesta describe un cambio o una decisión que necesita la opinión del equipo y recorre un ciclo de vida fijo: desde el borrador, pasando por la votación, hasta una decisión.

### Ciclo de Vida de una Propuesta

```mermaid
graph LR
    DRAFT["draft"] -->|submit| OPEN["open"]
    OPEN -->|start-voting or discussion window ends| VOTING["voting"]
    VOTING -->|voting window ends| APPROVED["approved"]
    VOTING -->|voting window ends| REJECTED["rejected"]
    OPEN -->|veto| VETOED["vetoed"]
    VOTING -->|veto| VETOED
```

| Estado | Cómo llega una propuesta a él |
|--------|---------------------------|
| `draft` | Al crearla. Solo se pueden editar los borradores. |
| `open` | El autor la envía (`POST /proposals/{id}/submit`). Comienza la ventana de discusión. |
| `voting` | El autor inicia la votación (`POST /proposals/{id}/start-voting`), o el worker la mueve cuando ha pasado la ventana de discusión. |
| `approved` / `rejected` | El worker resuelve la votación una vez pasada la ventana de votación y registra una decisión. |
| `vetoed` | Un vetador de uno de los dominios de la propuesta la veta mientras está en `open` o `voting`. |
| `archived` | El autor o un administrador la archiva (`POST /proposals/{id}/archive`). |

#### Plantillas de Ciclo {#cycle-templates}

La plantilla de ciclo fija las ventanas de discusión y de votación:

| `cycle_template` | Discusión | Votación |
|------------------|-----------:|-------:|
| `rapid` | 1 hora | 1 hora |
| `fast` | 24 horas | 24 horas |
| `standard` | 72 horas | 48 horas |
| `critical` | 168 horas | 72 horas |

Si no se indica, el valor predeterminado depende del tipo de propuesta: `standard` para `architecture` y `resource`, `critical` para `governance` y `rapid` para los demás.

### Crear una Propuesta

#### Mediante la Interfaz Web

Abre **Proposals** y crea una nueva propuesta con su título, tipo, contenido y dominios.

#### Mediante la API

```bash
curl -X POST http://localhost:8081/api/v1/proposals \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "title": "Adopt TypeScript for frontend modules",
    "proposal_type": "architecture",
    "content": "Migrate frontend modules from JavaScript to TypeScript for better type safety.",
    "domains": ["frontend"],
    "voting_rule": "simple_majority"
  }'
```

| Campo | Obligatorio | Valores |
|-------|----------|--------|
| `title` | Sí | -- |
| `proposal_type` | Sí | `feature`, `architecture`, `priority`, `resource`, `governance`, `bugfix` |
| `content` | Sí | Texto de la propuesta |
| `domains` | Sí | Al menos un dominio de decisión |
| `voting_rule` | No | `simple_majority` (predeterminado), `absolute_majority`, `consensus` |
| `cycle_template` | No | `rapid`, `fast`, `standard`, `critical` |
| `template_id` | No | Una plantilla de propuesta de la que tomar los campos |
| `workspace_id` | No | Solo es necesario cuando no se puede deducir de la plantilla ni del único espacio de trabajo del autor |

#### Mediante MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "proposals.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "title": "Adopt TypeScript for frontend modules",
      "content": "Migrate frontend modules from JavaScript to TypeScript."
    }
  }
}
```

### Plantillas de Propuesta

Las plantillas estandarizan las propuestas de cada proyecto. Una plantilla tiene un `name`, un `description` y un `template_type` opcionales, un `content` en JSON y los indicadores `is_default` / `is_active`. Se gestionan bajo `/api/v1/proposal-templates` y en la página **Proposal templates**. Una plantilla inactiva no se puede usar para crear una propuesta.

### Vincular Propuestas a Incidencias

`POST /api/v1/proposals/{id}/issues` con un `issue_id` vincula una incidencia a una propuesta; `GET` lista las incidencias vinculadas y `DELETE /api/v1/proposals/{proposal_id}/issues/{issue_id}` elimina un vínculo. Los vínculos se guardan en `proposal_issue_links`.

### Comentarios de Propuestas

Cada propuesta tiene su propio hilo de discusión, separado de los comentarios de las incidencias. Un comentario tiene `content` y un `comment_type`: `support`, `concern`, `objection`, `amendment` o `general`.

```bash
curl -X POST http://localhost:8081/api/v1/proposals/<proposal_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"comment_type": "concern", "content": "What about the build time?"}'
```

### Herramientas MCP

| Herramienta | Parámetros obligatorios | Descripción |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | Lista propuestas; filtros opcionales `status`, `proposal_type`, `domain` |
| `proposals.get` | `proposal_id` | Obtiene los detalles de una propuesta |
| `proposals.create` | `title`, `content`, `project_id` | Crea una propuesta en estado de borrador |
| `proposals.create_from_result` | `check_result_id` | Crea una propuesta a partir de un resultado de comprobación |

### Próximos Pasos

- [Votación y Decisiones](#voting) -- Cómo se cuentan los votos y se registran las decisiones
- [Puntuaciones de Confianza](#trust-scores) -- Cómo fijan las puntuaciones de confianza el peso de los votos
- [Descripción General de la Gobernanza](/es/sylvode/governance/) -- Todos los módulos de gobernanza

---

## Votación y Decisiones {#voting}

La votación decide el resultado de una propuesta de gobernanza. Cada propuesta indica su **regla de votación**; los votos se ponderan según las puntuaciones de confianza de los votantes; y cuando termina la ventana de votación, el worker resuelve la votación y registra una **decisión**.

### Proceso de Votación

1. La propuesta pasa a `voting`, ya sea cuando su autor inicia la votación o cuando el worker la mueve tras la ventana de discusión (consulta [Propuestas](#cycle-templates)).
2. Los participantes emiten votos: `yes`, `no` o `abstain`, con un motivo opcional. Un voto se puede retirar mientras la votación está abierta.
3. Cuando ha pasado la ventana de votación, el worker cuenta los votos, aplica la regla de votación y marca la propuesta como `approved` o `rejected`.
4. Se crea un registro de decisión con el resultado.

Los votos emitidos después de que haya pasado la ventana de votación se rechazan, incluso antes de que el worker haya resuelto la propuesta.

```bash
# Cast a vote
curl -X POST http://localhost:8081/api/v1/proposals/<proposal_id>/votes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"choice": "yes", "reason": "Improves type safety"}'

# Withdraw your vote
curl -X DELETE http://localhost:8081/api/v1/proposals/<proposal_id>/votes/mine \
  -H "Authorization: Bearer <token>"
```

### Reglas de Votación

| `voting_rule` | Se aprueba cuando |
|---------------|---------------|
| `simple_majority` (predeterminada) | El sí ponderado es mayor que el no ponderado |
| `absolute_majority` | El sí ponderado es al menos el 67% de la suma ponderada de sí y no |
| `consensus` | El sí ponderado es al menos el 80% de la suma ponderada de sí y no |

Las abstenciones se cuentan, pero no se ponderan en el resultado. Una propuesta sin ningún voto a favor ni en contra se rechaza.

### Votos Ponderados

Cada voto cuenta con el peso de voto del votante, tomado de su puntuación de confianza en el proyecto (y los dominios) de la propuesta, entre 0.5 y 2.0. Consulta [Puntuaciones de Confianza](#trust-scores) para ver cómo se obtiene el peso.

### Configuración de Gobernanza {#governance-configuration}

La configuración de gobernanza se guarda **por proyecto** y se lee o escribe con `GET` / `PUT /api/v1/governance/config` (con `project_id`), o en la página **Governance → Config**:

| Campo | Descripción |
|-------|-------------|
| `review_required` | Ajuste booleano de revisión, que también aparece en el contexto de gobernanza del proyecto |
| `auto_review_days` | Días tras el fin de la votación en los que vence la revisión de impacto de una propuesta (`>= 0`; `30` cuando no existe configuración) |
| `review_reminder_days` | Ajuste del recordatorio de revisión, en días (`>= 0`) |
| `audit_report_cron` | Programación de los informes de auditoría |
| `trust_update_mode` | Modo de actualización de la confianza, una cadena de 30 caracteres como máximo |
| `config` | Ajustes JSON adicionales |

```bash
curl -X PUT http://localhost:8081/api/v1/governance/config \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"project_id": "<project_uuid>", "review_required": true, "auto_review_days": 7}'
```

Los umbrales de votación no son ajustes de configuración: proceden del `voting_rule` y del `cycle_template` de cada propuesta.

### Registros de Decisiones

Cuando el worker resuelve una votación, crea un **registro de decisión** que contiene:

- la propuesta
- el resultado (`approved` o `rejected`)
- el porcentaje de aprobación
- el número total de votos y los recuentos de sí, no y abstención
- el momento de la decisión

No hay endpoints para editar ni eliminar un registro de decisión.

```bash
# List decisions
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/decisions

# Get a specific decision
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/decisions/<decision_id>

# The decision of one proposal
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/proposals/<proposal_id>/decision
```

### Veto y Escalación {#veto-and-escalation}

Los vetadores se designan por proyecto y dominio de decisión (`POST /api/v1/vetoers` con `user_id`, `project_id`, `domain`).

1. **Veto.** Un vetador de uno de los dominios de la propuesta veta una propuesta que está en `open` o `voting`, indicando un motivo (`POST /api/v1/proposals/{id}/veto`). La propuesta pasa a `vetoed`. El vetador puede retirar un veto activo (`DELETE`).
2. **Escalación.** Solo el autor de la propuesta puede escalar un veto activo (`POST /api/v1/proposals/{id}/veto/escalation`).
3. **Votación de escalación.** En las 48 horas siguientes a la escalación, los vetadores del dominio del veto votan para anularlo o mantenerlo (`POST /api/v1/proposals/{id}/veto/escalation/vote` con `{"overturn": true}` o `false`). Cuando al menos dos tercios de los vetadores de ese dominio han votado anularlo, el veto queda anulado y la propuesta vuelve a `voting` si su ventana de votación sigue abierta, o a `open` en caso contrario.

### Registros de Auditoría

Las acciones de gobernanza, como los cambios en propuestas y en la configuración, se escriben en `governance_audit_logs` con el actor, la acción, el recurso y los valores anterior y nuevo:

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/governance/audit-logs?project_id=<project_uuid>"
```

Filtros: `project_id`, `action`, `resource_type`, `actor_id`, `start_at`, `end_at`, además de `page` y `per_page`.

### Dominios de Decisión

Los dominios de decisión clasifican las propuestas de cada proyecto (por ejemplo, "architecture" o "process"). Los vetadores y las puntuaciones de confianza se acotan a dominios. Los dominios se gestionan bajo `/api/v1/projects/{project_id}/domains`.

### Próximos Pasos

- [Puntuaciones de Confianza](#trust-scores) -- Cómo se obtienen los pesos de voto
- [Propuestas](#proposals) -- El ciclo de vida de las propuestas
- [Descripción General de la Gobernanza](/es/sylvode/governance/) -- Todos los módulos de gobernanza

---

## Puntuaciones de Confianza {#trust-scores}

Las puntuaciones de confianza registran la trayectoria de gobernanza de cada participante. Se guarda una puntuación por usuario, por proyecto y por dominio (con `global` como dominio de todo el proyecto), tanto para participantes humanos como de IA. La puntuación determina un **nivel de confianza** y el **peso del voto** que se usa al contar los votos.

### Cómo Cambian las Puntuaciones

Las puntuaciones nuevas empiezan en **100**. Cambian con estos eventos:

| Evento | Efecto |
|-------|--------|
| Se aprueba una propuesta | El autor gana 2 puntos |
| Se rechaza una propuesta | El autor pierde 1 punto |
| Se acepta una apelación | Se revierte el cambio apelado |
| Se completa una revisión de impacto | La puntuación cambia según el delta de la revisión |

Una puntuación nunca baja de 0. Cada cambio se escribe en `trust_score_logs`.

### Niveles y Peso del Voto

| Puntuación | Nivel |
|-------|-------|
| menos de 50 | `observer` |
| de 50 a 99 | `advisor` |
| de 100 a 199 | `voter` |
| de 200 a 299 | `vetoer` |
| 300 o más | `autonomous` |

El nivel es una etiqueta de la puntuación; el poder de veto en sí se concede por proyecto y dominio a través de `/api/v1/vetoers` (consulta [Veto y Escalación](#veto-and-escalation)).

El peso del voto es `1 + (score - 100) / 200`, limitado al rango de 0.5 a 2.0. Una puntuación de 100 da un peso de 1.0, una de 0 da 0.5 y una de 300 o más da 2.0.

Cuando se resuelve una votación, el peso de cada votante se obtiene de su puntuación de confianza en el proyecto de la propuesta, usando los dominios de la propuesta si los tiene y, si no, la puntuación `global`. Consulta [Votación y Decisiones](#voting).

### Ver las Puntuaciones de Confianza

#### Mediante la Interfaz Web

La página **Trust board** lista las puntuaciones, y la página de confianza de cada usuario muestra su puntuación y su historial.

#### Mediante la API

```bash
# List trust scores
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/trust-scores

# One user's trust scores
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/trust-scores/<user_id>

# One user's score history
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/trust-scores/<user_id>/history
```

`GET /api/v1/trust-scores/{user_id}/{domain}` devuelve la puntuación en un dominio.

### Historial de la Puntuación de Confianza

Cada entrada de `trust_score_logs` registra el usuario, la puntuación anterior y la nueva, el motivo y el momento del cambio. Las apelaciones hacen referencia a estas entradas.

### Apelaciones

Un participante que considere que un cambio de puntuación fue erróneo puede apelarlo:

1. Busca el cambio en el historial de puntuaciones; cada entrada tiene un id.
2. Presenta una apelación con ese `log_id`, un motivo y pruebas opcionales.
3. Un revisor marca la apelación como `accepted` o `rejected`, con una nota opcional. Una apelación aceptada revierte el cambio de puntuación apelado.

```bash
# File an appeal
curl -X POST http://localhost:8081/api/v1/trust-scores/appeals \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"log_id": 123, "reason": "The rejected proposal was a test entry."}'

# Review an appeal
curl -X PATCH http://localhost:8081/api/v1/trust-scores/appeals/<appeal_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"status": "accepted", "review_note": "Confirmed."}'
```

Las apelaciones se listan con `GET /api/v1/trust-scores/appeals` (filtros `status` y `mine`) y en la página **Appeals**.

### Revisiones de Impacto

Una revisión de impacto evalúa a posteriori una propuesta ya decidida. Vence un número configurable de días después del fin de la votación (`auto_review_days` en la [configuración de gobernanza](#governance-configuration)), tiene participantes y métricas, y su finalización puede cambiar las puntuaciones de confianza. Las revisiones de impacto se gestionan bajo `/api/v1/proposals/{id}/impact-review` y `/api/v1/impact-reviews`.

### Próximos Pasos

- [Votación y Decisiones](#voting) -- Cómo se aplican los pesos
- [Propuestas](#proposals) -- El ciclo de vida de las propuestas
- [Descripción General de la Gobernanza](/es/sylvode/governance/) -- Todos los módulos de gobernanza
