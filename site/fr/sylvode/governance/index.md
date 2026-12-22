---
title: Centre de gouvernance
description: "Le centre de gouvernance de Sylvode fournit propositions, règles de vote, enregistrements de décisions, scores de confiance, veto et escalade, appels, évaluations d'impact et journaux d'audit pour une prise de décision d'équipe transparente."
---
# Centre de gouvernance

Le centre de gouvernance apporte une prise de décision structurée à la gestion de projet. Il fournit les propositions, le vote, les enregistrements de décisions, les scores de confiance, le veto et l'escalade, les appels, les évaluations d'impact et les journaux d'audit.

## Pourquoi la gouvernance ?

- **Les décisions sont documentées.** Les propositions, les votes et les décisions sont conservés, et les actions de gouvernance sont inscrites dans un journal d'audit.
- **Les règles sont explicites.** Chaque proposition indique sa règle de vote et son cycle de révision.
- **Le pouvoir est distribué.** Les détenteurs du droit de veto peuvent bloquer une proposition, et l'auteur de la proposition peut faire escalader un veto vers un vote des détenteurs du droit de veto du domaine.
- **La participation est pondérée par l'historique.** Les scores de confiance par projet et par domaine déterminent le poids du vote de chaque votant.

## Modules de gouvernance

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

| Module | Description |
|--------|-------------|
| [Propositions](#proposals) | Créer, discuter, soumettre les propositions et voter |
| [Vote et décisions](#voting) | Règles de vote, décomptes pondérés, enregistrements de décisions, veto et escalade |
| [Scores de confiance](#trust-scores) | Scores par utilisateur, par projet et par domaine, niveaux, poids de vote et appels |
| Domaines de décision | Domaines propres à chaque projet, auxquels sont rattachés les propositions, les détenteurs du droit de veto et les scores de confiance |
| Évaluations d'impact | Évaluations post-décision avec des participants |
| Journaux d'audit | Enregistrement des actions de gouvernance |

L'interface web propose les pages **Proposals**, **Governance** (avec **Config** et **Audit logs**), **Proposal templates**, **Impact reviews**, **Trust board** et **Decisions analytics**.

## Tables de base de données

Le module de gouvernance stocke ses données dans les tables suivantes :

| Table | Objectif |
|-------|---------|
| `proposals` | Enregistrements de propositions |
| `proposal_templates` | Modèles de propositions réutilisables |
| `proposal_comments` | Discussions sur les propositions |
| `proposal_issue_links` | Liens entre propositions et problèmes |
| `votes` | Votes individuels |
| `decisions` | Enregistrements de décisions |
| `decision_domains` | Domaines de décision |
| `decision_audit_reports` | Rapports d'audit |
| `governance_configs` | Paramètres de gouvernance par projet |
| `governance_audit_logs` | Journal des actions de gouvernance |
| `vetoers` | Utilisateurs disposant du droit de veto, par projet et par domaine |
| `veto_events` | Vetos et escalades |
| `appeals` | Appels contre des modifications de score de confiance |
| `trust_scores` | Scores de confiance actuels |
| `trust_score_logs` | Historique des modifications de scores de confiance |
| `impact_reviews` | Évaluations d'impact |
| `impact_metrics` | Métriques des évaluations d'impact |
| `review_participants` | Participants aux évaluations d'impact |
| `feedback_loop_links` | Liens de boucles de rétroaction |

## Points de terminaison API

Tous les chemins sont relatifs à `/api/v1` :

| Catégorie | Chemins | Opérations |
|----------|-------|------------|
| Propositions | `/proposals`, `/proposals/{id}`, `/proposals/{id}/submit`, `/proposals/{id}/start-voting`, `/proposals/{id}/archive`, `/proposals/{id}/votes`, `/proposals/{id}/comments`, `/proposals/{id}/issues` | Créer, modifier, soumettre, voter, commenter, lier des problèmes, archiver |
| Veto | `/proposals/{id}/veto`, `/proposals/{id}/veto/escalation`, `/proposals/{id}/veto/escalation/vote`, `/vetoers` | Opposer un veto, le retirer, escalader, voter sur l'escalade, gérer les détenteurs du droit de veto |
| Décisions | `/decisions`, `/decisions/{id}`, `/proposals/{id}/decision`, `/decisions/analytics` | Enregistrements de décisions |
| Gouvernance | `/governance/config`, `/governance/audit-logs` | Configuration par projet, journaux d'audit |
| Scores de confiance | `/trust-scores`, `/trust-scores/{user_id}`, `/trust-scores/{user_id}/history`, `/trust-scores/appeals` | Scores, historique, appels |
| Modèles | `/proposal-templates` | Modèles de propositions |
| Évaluations d'impact | `/proposals/{id}/impact-review`, `/impact-reviews` | Évaluations d'impact et participants |
| Domaines | `/projects/{project_id}/domains`, `/decision-domains` | Domaines de décision |

Voir la [Référence des points de terminaison](/fr/sylvode/api/#endpoints) pour la liste complète.

## Outils MCP

| Outil | Paramètres obligatoires | Description |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | Lister les propositions ; filtres optionnels `status`, `proposal_type`, `domain` |
| `proposals.get` | `proposal_id` | Obtenir les détails d'une proposition |
| `proposals.create` | `title`, `content`, `project_id` | Créer une proposition à l'état de brouillon |
| `proposals.create_from_result` | `check_result_id` | Créer une proposition à partir d'un résultat de vérification |
| `check_results.create` | `project_id`, `title`, `summary` | Enregistrer un résultat de vérification pour une action à haut risque |
| `context.get_governance` | `project_id` | Contexte de gouvernance et de workflow d'un projet |

## Étapes suivantes

- [Propositions](#proposals) -- Créer et gérer les propositions
- [Vote et décisions](#voting) -- Règles de vote et décisions
- [Scores de confiance](#trust-scores) -- Fonctionnement des scores de confiance

---

## Propositions {#proposals}

Les propositions sont le point d'entrée des décisions de gouvernance dans Sylvode. Une proposition décrit un changement ou une décision qui requiert l'avis de l'équipe, et suit un cycle de vie fixe, du brouillon au vote puis à la décision.

### Cycle de vie d'une proposition

```mermaid
graph LR
    DRAFT["draft"] -->|submit| OPEN["open"]
    OPEN -->|start-voting or discussion window ends| VOTING["voting"]
    VOTING -->|voting window ends| APPROVED["approved"]
    VOTING -->|voting window ends| REJECTED["rejected"]
    OPEN -->|veto| VETOED["vetoed"]
    VOTING -->|veto| VETOED
```

| Statut | Comment une proposition y parvient |
|--------|---------------------------|
| `draft` | Créée. Seuls les brouillons peuvent être modifiés. |
| `open` | L'auteur la soumet (`POST /proposals/{id}/submit`). La fenêtre de discussion commence. |
| `voting` | L'auteur lance le vote (`POST /proposals/{id}/start-voting`), ou le worker l'y fait passer une fois la fenêtre de discussion écoulée. |
| `approved` / `rejected` | Le worker clôt le vote une fois la fenêtre de vote écoulée et enregistre une décision. |
| `vetoed` | Un détenteur du droit de veto sur l'un des domaines de la proposition y oppose son veto alors qu'elle est `open` ou `voting`. |
| `archived` | L'auteur ou un administrateur l'archive (`POST /proposals/{id}/archive`). |

#### Modèles de cycle {#cycle-templates}

Le modèle de cycle fixe les fenêtres de discussion et de vote :

| `cycle_template` | Discussion | Vote |
|------------------|-----------:|-------:|
| `rapid` | 1 heure | 1 heure |
| `fast` | 24 heures | 24 heures |
| `standard` | 72 heures | 48 heures |
| `critical` | 168 heures | 72 heures |

S'il n'est pas indiqué, la valeur par défaut dépend du type de proposition : `standard` pour `architecture` et `resource`, `critical` pour `governance`, `rapid` pour les autres.

### Créer une proposition

#### Via l'interface web

Ouvrez **Proposals** et créez une nouvelle proposition avec son titre, son type, son contenu et ses domaines.

#### Via l'API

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

| Champ | Obligatoire | Valeurs |
|-------|----------|--------|
| `title` | Oui | -- |
| `proposal_type` | Oui | `feature`, `architecture`, `priority`, `resource`, `governance`, `bugfix` |
| `content` | Oui | Texte de la proposition |
| `domains` | Oui | Au moins un domaine de décision |
| `voting_rule` | Non | `simple_majority` (par défaut), `absolute_majority`, `consensus` |
| `cycle_template` | Non | `rapid`, `fast`, `standard`, `critical` |
| `template_id` | Non | Un modèle de proposition à partir duquel remplir les champs |
| `workspace_id` | Non | Nécessaire uniquement s'il ne peut être déduit ni du modèle ni de l'unique espace de travail de l'auteur |

#### Via MCP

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

### Modèles de propositions

Les modèles standardisent les propositions par projet. Un modèle comporte un `name`, une `description` et un `template_type` optionnels, un `content` JSON, ainsi que les indicateurs `is_default` / `is_active`. Ils se gèrent sous `/api/v1/proposal-templates` et sur la page **Proposal templates**. Un modèle inactif ne peut pas servir à créer une proposition.

### Lier des propositions à des problèmes

`POST /api/v1/proposals/{id}/issues` avec un `issue_id` lie un problème à une proposition ; `GET` liste les problèmes liés et `DELETE /api/v1/proposals/{proposal_id}/issues/{issue_id}` supprime un lien. Les liens sont stockés dans `proposal_issue_links`.

### Commentaires de propositions

Chaque proposition dispose de son propre fil de discussion, distinct des commentaires de problèmes. Un commentaire comporte un `content` et un `comment_type` : `support`, `concern`, `objection`, `amendment` ou `general`.

```bash
curl -X POST http://localhost:8081/api/v1/proposals/<proposal_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"comment_type": "concern", "content": "What about the build time?"}'
```

### Outils MCP

| Outil | Paramètres obligatoires | Description |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | Lister les propositions ; filtres optionnels `status`, `proposal_type`, `domain` |
| `proposals.get` | `proposal_id` | Obtenir les détails d'une proposition |
| `proposals.create` | `title`, `content`, `project_id` | Créer une proposition à l'état de brouillon |
| `proposals.create_from_result` | `check_result_id` | Créer une proposition à partir d'un résultat de vérification |

### Étapes suivantes

- [Vote et décisions](#voting) -- Comment les votes sont décomptés et les décisions enregistrées
- [Scores de confiance](#trust-scores) -- Comment les scores de confiance fixent le poids des votes
- [Vue d'ensemble de la gouvernance](/fr/sylvode/governance/) -- Tous les modules de gouvernance

---

## Vote & Décisions {#voting}

Le vote détermine l'issue d'une proposition de gouvernance. Chaque proposition indique sa **règle de vote** ; les votes sont pondérés par les scores de confiance des votants ; et à la fin de la fenêtre de vote, le worker clôt le scrutin et enregistre une **décision**.

### Processus de vote

1. La proposition passe à l'état `voting`, soit lorsque son auteur lance le vote, soit lorsque le worker l'y fait passer après la fenêtre de discussion (voir [Propositions](#cycle-templates)).
2. Les participants votent : `yes`, `no` ou `abstain`, avec une justification facultative. Un vote peut être retiré tant que le vote est ouvert.
3. Une fois la fenêtre de vote écoulée, le worker décompte les votes, applique la règle de vote et fait passer la proposition à `approved` ou `rejected`.
4. Un enregistrement de décision est créé avec le résultat.

Les votes exprimés après la fin de la fenêtre de vote sont refusés, même si le worker n'a pas encore clôturé la proposition.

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

### Règles de vote

| `voting_rule` | Approuvée lorsque |
|---------------|-------------------|
| `simple_majority` (par défaut) | Le total pondéré des oui dépasse celui des non |
| `absolute_majority` | Le total pondéré des oui atteint au moins 67 % du total pondéré des oui et des non |
| `consensus` | Le total pondéré des oui atteint au moins 80 % du total pondéré des oui et des non |

Les abstentions sont comptabilisées mais n'entrent pas dans le calcul pondéré du résultat. Une proposition sans aucun vote oui ou non est rejetée.

### Votes pondérés

Chaque vote compte avec le poids de vote du votant, tiré de son score de confiance dans le projet (et les domaines) de la proposition, compris entre 0.5 et 2.0. Voir [Scores de confiance](#trust-scores) pour savoir comment ce poids est calculé.

### Configuration de la gouvernance {#governance-configuration}

Les paramètres de gouvernance sont stockés **par projet** ; on les lit ou les écrit avec `GET` / `PUT /api/v1/governance/config` (avec `project_id`), ou sur la page **Governance → Config** :

| Champ | Description |
|-------|-------------|
| `review_required` | Paramètre booléen de revue, également remonté dans le contexte de gouvernance du projet |
| `auto_review_days` | Nombre de jours après la fin du vote au bout duquel la revue d'impact d'une proposition devient due (`>= 0` ; `30` en l'absence de configuration) |
| `review_reminder_days` | Paramètre de rappel de revue, en jours (`>= 0`) |
| `audit_report_cron` | Planification des rapports d'audit |
| `trust_update_mode` | Mode de mise à jour de la confiance, une chaîne de 30 caractères au plus |
| `config` | Paramètres JSON supplémentaires |

```bash
curl -X PUT http://localhost:8081/api/v1/governance/config \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"project_id": "<project_uuid>", "review_required": true, "auto_review_days": 7}'
```

Les seuils de vote ne sont pas des paramètres de configuration : ils proviennent du `voting_rule` et du `cycle_template` de chaque proposition.

### Enregistrements de décision

Lorsque le worker clôt un vote, il crée un **enregistrement de décision** contenant :

- la proposition
- le résultat (`approved` ou `rejected`)
- le taux d'approbation
- le nombre total de votes et les nombres de oui, de non et d'abstentions
- la date de la décision

Aucun endpoint ne permet de modifier ou de supprimer un enregistrement de décision.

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

### Veto et escalade {#veto-and-escalation}

Le droit de veto est accordé par projet et par domaine de décision (`POST /api/v1/vetoers` avec `user_id`, `project_id`, `domain`).

1. **Veto.** Un détenteur du droit de veto sur l'un des domaines de la proposition oppose son veto à une proposition à l'état `open` ou `voting`, en le motivant (`POST /api/v1/proposals/{id}/veto`). La proposition passe à `vetoed`. Le détenteur peut retirer un veto actif (`DELETE`).
2. **Escalade.** Seul l'auteur de la proposition peut faire escalader un veto actif (`POST /api/v1/proposals/{id}/veto/escalation`).
3. **Vote d'escalade.** Dans les 48 heures suivant l'escalade, les détenteurs du droit de veto du domaine concerné votent pour annuler ou maintenir le veto (`POST /api/v1/proposals/{id}/veto/escalation/vote` avec `{"overturn": true}` ou `false`). Dès qu'au moins deux tiers des détenteurs du droit de veto de ce domaine ont voté l'annulation, le veto est levé et la proposition revient à `voting` si sa fenêtre de vote est encore ouverte, sinon à `open`.

### Journaux d'audit

Les actions de gouvernance, comme les modifications de propositions et de configuration, sont écrites dans `governance_audit_logs` avec l'acteur, l'action, la ressource ainsi que les anciennes et nouvelles valeurs :

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/governance/audit-logs?project_id=<project_uuid>"
```

Filtres : `project_id`, `action`, `resource_type`, `actor_id`, `start_at`, `end_at`, plus `page` et `per_page`.

### Domaines de décision

Les domaines de décision classent les propositions par projet (par exemple « architecture » ou « processus »). Les droits de veto et les scores de confiance sont rattachés à des domaines. Les domaines se gèrent sous `/api/v1/projects/{project_id}/domains`.

### Étapes suivantes

- [Scores de confiance](#trust-scores) -- Comment les poids de vote sont calculés
- [Propositions](#proposals) -- Le cycle de vie d'une proposition
- [Vue d'ensemble de la gouvernance](/fr/sylvode/governance/) -- Tous les modules de gouvernance

---

## Scores de confiance {#trust-scores}

Les scores de confiance enregistrent l'historique de gouvernance de chaque participant. Un score est tenu par utilisateur, par projet et par domaine (`global` désignant le domaine couvrant tout le projet), pour les participants humains comme pour les participants IA. Le score détermine un **niveau de confiance** et le **poids de vote** utilisé lors du décompte des votes.

### Évolution des scores

Les nouveaux scores démarrent à **100**. Les scores évoluent lors des événements suivants :

| Événement | Effet |
|-------|--------|
| Une proposition est approuvée | L'auteur gagne 2 points |
| Une proposition est rejetée | L'auteur perd 1 point |
| Un appel est accepté | La modification contestée est annulée |
| Une évaluation d'impact est terminée | Le score varie du delta de l'évaluation |

Un score ne descend jamais sous 0. Chaque modification est inscrite dans `trust_score_logs`.

### Niveaux et poids de vote

| Score | Niveau |
|-------|-------|
| moins de 50 | `observer` |
| de 50 à 99 | `advisor` |
| de 100 à 199 | `voter` |
| de 200 à 299 | `vetoer` |
| 300 et plus | `autonomous` |

Le niveau n'est qu'une étiquette du score ; le droit de veto lui-même est accordé par projet et par domaine via `/api/v1/vetoers` (voir [Veto et escalade](#veto-and-escalation)).

Le poids de vote vaut `1 + (score - 100) / 200`, borné à l'intervalle 0.5 à 2.0. Un score de 100 donne un poids de 1.0, un score de 0 donne 0.5, et un score de 300 ou plus donne 2.0.

Lors de la clôture d'un vote, le poids de chaque votant est déterminé à partir de son score de confiance dans le projet de la proposition, en utilisant les domaines de la proposition s'il y en a, et le score `global` sinon. Voir [Vote et décisions](#voting).

### Consulter les scores de confiance

#### Via l'interface web

La page **Trust board** liste les scores, et la page de confiance de chaque utilisateur affiche son score et son historique.

#### Via l'API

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

`GET /api/v1/trust-scores/{user_id}/{domain}` renvoie le score dans un domaine donné.

### Historique des scores de confiance

Chaque entrée de `trust_score_logs` enregistre l'utilisateur, l'ancien et le nouveau score, le motif et l'heure de la modification. Les appels font référence à ces entrées.

### Appels

Un participant qui estime qu'une modification de score est erronée peut faire appel :

1. Retrouvez la modification dans l'historique du score ; chaque entrée possède un identifiant.
2. Déposez un appel avec ce `log_id`, un motif et des éléments justificatifs facultatifs.
3. Un évaluateur passe l'appel à `accepted` ou `rejected`, avec une note facultative. Un appel accepté annule la modification de score contestée.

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

Les appels sont listés avec `GET /api/v1/trust-scores/appeals` (filtres `status` et `mine`) et sur la page **Appeals**.

### Évaluations d'impact

Une évaluation d'impact examine a posteriori une proposition tranchée. Elle devient exigible un nombre configurable de jours après la fin du vote (`auto_review_days` dans la [configuration de la gouvernance](#governance-configuration)), comporte des participants et des métriques, et son achèvement peut modifier les scores de confiance. Les évaluations d'impact se gèrent sous `/api/v1/proposals/{id}/impact-review` et `/api/v1/impact-reviews`.

### Étapes suivantes

- [Vote et décisions](#voting) -- Comment les poids sont appliqués
- [Propositions](#proposals) -- Le cycle de vie des propositions
- [Vue d'ensemble de la gouvernance](/fr/sylvode/governance/) -- Tous les modules de gouvernance
