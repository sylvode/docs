---
title: Problèmes & Suivi
description: "Les problèmes (éléments de travail) Sylvode sont l'unité de travail principale. Suivez tâches, bugs et fonctionnalités avec des états, priorités, responsables, sprints, étiquettes et commentaires."
---
# Problèmes & Suivi

Les problèmes, également appelés éléments de travail, sont l'unité de travail principale de Sylvode. Ils représentent des tâches, des bugs, des fonctionnalités ou tout autre travail à suivre au sein d'un projet.

## Champs d'un problème

| Champ | Nom dans l'API | Requis | Description |
|-------|----------------|--------|-------------|
| Titre | `title` | Oui | Courte description du travail |
| Description | `description` | Non | Description plus détaillée |
| État | `state` | Non | Un état du workflow effectif du projet (voir [Workflow](#workflow)) ; par défaut, l'état par défaut du projet |
| Priorité | `priority` | Non | `low`, `medium`, `high` ou `urgent` ; `medium` par défaut |
| Responsable | `assignee_id` | Non | Utilisateur responsable du problème, humain ou bot |
| Sprint | `sprint_id` | Non | Sprint auquel appartient le problème |
| Date d'échéance | `due_at` | Non | Date d'achèvement visée |
| Étiquettes | -- | Non | Ajoutées via les endpoints d'étiquettes (voir [Étiquettes](#labels)) |

## Identifiants de problèmes

Chaque problème possède un identifiant lisible composé de la clé du projet et d'un numéro séquentiel propre au projet :

```
API-1, API-2, API-3, ...
FRONT-1, FRONT-2, ...
```

`GET /api/v1/issues/by-identifier/{identifier}` et l'outil MCP `work_items.get_by_identifier` recherchent un problème par son identifiant.

## Créer des problèmes

### Via l'interface web

1. Ouvrez la vue **Issues** de votre projet.
2. Créez un problème et renseignez le titre ainsi que les champs facultatifs.
3. Enregistrez.

### Via l'API REST

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "title": "Implement user settings page",
    "description": "Add a settings page where users can update their profile.",
    "state": "todo",
    "priority": "medium",
    "assignee_id": "<user_uuid>"
  }'
```

### Via MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "title": "Implement user settings page",
      "state": "todo",
      "priority": "medium"
    }
  }
}
```

### Via la CLI

```bash
sylvode work-items create --project <project_uuid> --title "Implement user settings page" --state todo
```

## Commentaires

```bash
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"content": "Fixed in commit abc123. Ready for review."}'
```

Les commentaires peuvent comporter des `mentions` (UUID d'utilisateurs). Ils sont aussi accessibles via les outils MCP `comments.create`, `comments.list` et `comments.delete`, ainsi que via `sylvode comments list|create`.

## Flux d'activité

Les modifications sont consignées dans des flux d'activité, consultables par problème, par projet et par espace de travail :

| Endpoint | Portée |
|----------|--------|
| `GET /api/v1/issues/{issue_id}/activities` | Un problème |
| `GET /api/v1/projects/{project_id}/activities` | Un projet |
| `GET /api/v1/workspaces/{workspace_id}/activities` | Un espace de travail |

## Envoi de fichiers

`POST /api/v1/upload` accepte du `multipart/form-data` avec un champ `file`, jusqu'à 50 MB :

```bash
curl -X POST http://localhost:8081/api/v1/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@screenshot.png"
```

Ou via MCP, avec le contenu encodé en base64 :

```json
{
  "method": "tools/call",
  "params": {
    "name": "files.upload",
    "arguments": {
      "filename": "screenshot.png",
      "content_base64": "<base64_encoded_content>"
    }
  }
}
```

Extensions acceptées : `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`. Les outils MCP `work_items.create`, `work_items.update` et `comments.create` acceptent un argument `attachments`.

## Recherche

`GET /api/v1/search` recherche dans les problèmes (titre et description), les projets (nom, clé et description) et les commentaires, par correspondance de sous-chaîne insensible à la casse :

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/search?q=authentication&type=issue&limit=20"
```

`type` vaut `issue`, `project` ou `comment` (les trois s'il est omis), et `limit` vaut 50 par défaut, avec un maximum de 100. L'outil MCP `search.all` et `sylvode search <QUERY>` utilisent la même recherche ; `work_items.search` recherche des éléments de travail dans tous les projets accessibles à l'appelant.

## Outils MCP

| Outil | Paramètres requis | Description |
|-------|-------------------|-------------|
| `work_items.list` | `project_id` | Lister les problèmes d'un projet, avec filtres et pagination |
| `work_items.get` | `work_item_id` | Obtenir un problème par UUID |
| `work_items.get_by_identifier` | `identifier` | Obtenir un problème par identifiant (par exemple `API-42`) |
| `work_items.create` | `project_id`, `title` | Créer un problème |
| `work_items.update` | `work_item_id` | Mettre à jour un problème |
| `work_items.delete` | `work_item_id` | Supprimer un problème |
| `work_items.search` | `query` | Rechercher des problèmes |
| `comments.create` | `work_item_id`, `content` | Ajouter un commentaire |
| `comments.list` | `work_item_id` | Lister les commentaires |
| `comments.delete` | `comment_id` | Supprimer un commentaire |
| `files.upload` | `filename`, `content_base64` | Envoyer un fichier |

## Étapes suivantes

- [États du workflow](#workflow) -- Le cycle de vie d'un problème
- [Planification des sprints](#sprints) -- Organiser les problèmes en sprints
- [Étiquettes](#labels) -- Catégoriser les problèmes

---

## États du workflow {#workflow}

Chaque problème dans Sylvode possède un **état** qui représente sa position dans un workflow. Le tableau kanban affiche une colonne par état.

Sylvode est livré avec un workflow système intégré de quatre états et prend en charge les workflows personnalisés. Le workflow qui s'applique à un projet -- son **workflow effectif** -- est déterminé à partir du projet, puis de l'espace de travail, puis de la valeur par défaut du système.

### États intégrés

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> DN["Done"]
```

| État | Clé | Catégorie | Initial | Terminal |
|------|-----|-----------|---------|----------|
| Backlog | `backlog` | `active` | oui | non |
| Todo | `todo` | `active` | non | non |
| In Progress | `in_progress` | `active` | non | non |
| Done | `done` | `done` | non | oui |

Le workflow système par défaut ne peut pas être modifié. Créez un workflow personnalisé pour changer les états. Sa catégorie `done` est définie par la migration qui le crée ; les états que vous créez choisissent parmi les catégories listées dans [Workflows personnalisés](#custom-workflows).

### Changements d'état

L'API vérifie uniquement que le nouvel état appartient au workflow effectif du projet ; elle ne restreint pas l'enchaînement des états. N'importe quel état peut être défini depuis n'importe quel autre.

Si l'on envoie un état qui ne fait pas partie du workflow effectif, la requête est rejetée avec une enveloppe d'erreur dont le `code` vaut `400` et dont le message liste les états autorisés (`state must be one of: ...`).

### Workflows personnalisés {#custom-workflows}

Le workflow effectif d'un projet est déterminé dans cet ordre :

```
Project workflow  >  Workspace workflow  >  System default
```

Les workflows sont créés par espace de travail et assignés à des projets ; l'API REST n'a aucun endpoint permettant d'assigner un workflow à tout un espace de travail. Les workflows personnalisés sont stockés dans les tables `workflows` et `workflow_states` (migration `0024_workflow_config.sql`).

Chaque état possède les propriétés suivantes :

| Champ | Type | Description |
|-------|------|-------------|
| `key` | string | Identifiant lisible par machine (par exemple `in_review`), unique au sein du workflow |
| `display_name` | string | Nom lisible (par exemple « In Review ») |
| `category` | string | `unstarted`, `active`, `completed` ou `cancelled` (`active` par défaut) |
| `position` | integer | Ordre d'affichage, unique au sein du workflow |
| `color` | string | Couleur du badge de l'état |
| `is_initial` | boolean | Indique s'il s'agit de l'état par défaut des nouveaux problèmes |
| `is_terminal` | boolean | Indique si cet état représente l'achèvement |

#### Créer un workflow personnalisé via l'API

**Étape 1 -- Créer un workflow dans l'espace de travail :**

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/workflows \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Engineering Flow",
    "description": "Adds review and QA states"
  }'
```

**Étape 2 -- Ajouter des états au workflow :**

```bash
curl -X POST http://localhost:8081/api/v1/workflows/<workflow_id>/states \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "key": "in_review",
    "display_name": "In Review",
    "category": "active",
    "position": 4,
    "color": "#f59e0b",
    "is_initial": false,
    "is_terminal": false
  }'
```

**Étape 3 -- Assigner le workflow à un projet :**

```bash
curl -X PUT http://localhost:8081/api/v1/projects/<project_id>/workflow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"workflow_id": "<workflow_id>"}'
```

Envoyer `"workflow_id": null` retire le workflow propre au projet, de sorte que le workflow de l'espace de travail ou du système s'applique à nouveau.

#### Endpoints des workflows

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/workflows` | Créer un workflow (`name`, `description` facultatif) |
| GET | `/api/v1/workspaces/{workspace_id}/workflows` | Lister les workflows |
| GET / PUT / DELETE | `/api/v1/workflows/{workflow_id}` | Lire, modifier ou supprimer un workflow |
| GET / POST | `/api/v1/workflows/{workflow_id}/states` | Lister ou ajouter des états |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | Réordonner les états (`state_ids`) |
| PUT / DELETE | `/api/v1/workflow-states/{state_id}` | Modifier ou supprimer un état |
| PUT | `/api/v1/projects/{project_id}/workflow` | Assigner un workflow à un projet (`workflow_id`) |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | Lire le workflow effectif du projet |

L'interface web gère les workflows sous **Workspace → Workflows**.

#### Exemple : workflow d'ingénierie à 6 états

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> IR["In Review"]
    IR --> QA["QA"]
    QA --> DN["Done"]
```

| État | Clé | Catégorie | Initial | Terminal |
|------|-----|-----------|---------|----------|
| Backlog | `backlog` | `unstarted` | oui | non |
| Todo | `todo` | `unstarted` | non | non |
| In Progress | `in_progress` | `active` | non | non |
| In Review | `in_review` | `active` | non | non |
| QA | `qa` | `active` | non | non |
| Done | `done` | `completed` | non | oui |

### Tableau kanban

La vue **Board** du projet affiche les problèmes sous forme de cartes, dans une colonne par état du workflow effectif, dans l'ordre des états. `GET /api/v1/projects/{project_id}/board` renvoie les données du tableau.

### Mettre à jour l'état via l'API

```bash
# Move an issue to "in_progress"
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"state": "in_progress"}'
```

### Mettre à jour l'état via MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.update",
    "arguments": {
      "work_item_id": "<issue_uuid>",
      "state": "in_progress"
    }
  }
}
```

### Niveaux de priorité

| Priorité | Valeur |
|----------|--------|
| Basse | `low` |
| Moyenne | `medium` (par défaut) |
| Haute | `high` |
| Urgente | `urgent` |

### Étapes suivantes

- [Planification des sprints](#sprints) -- Organiser les problèmes en sprints
- [Étiquettes](#labels) -- Catégoriser les problèmes
- [Vue d'ensemble des problèmes](/fr/sylvode/issues/) -- Champs d'un problème

---

## Gestion des sprints {#sprints}

Les sprints sont des itérations à durée fixe qui servent à organiser et à suivre le travail. Chaque sprint appartient à un projet et possède un nom, des dates facultatives et un statut. Dans l'interface web, les sprints se gèrent dans la vue **Cycles** du projet.

### Créer un sprint

#### Via l'API

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/sprints \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Sprint 1",
    "start_date": "2026-03-24",
    "end_date": "2026-04-07"
  }'
```

#### Via MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "sprints.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "name": "Sprint 1",
      "start_date": "2026-03-24",
      "end_date": "2026-04-07"
    }
  }
}
```

### Champs d'un sprint

| Champ | Nom dans l'API | Requis | Description |
|-------|----------------|--------|-------------|
| Nom | `name` | Oui | Nom du sprint (par exemple « Sprint 1 ») |
| Description | `description` | Non | Objectif ou notes du sprint |
| Date de début | `start_date` | Non | Date de début du sprint |
| Date de fin | `end_date` | Non | Date de fin du sprint |
| Statut | `status` | Non | `planned` (par défaut), `active`, `completed` ou `cancelled` |

Le statut est défini explicitement lors de la création ou de la mise à jour d'un sprint. Passer le statut d'un sprint à `active` émet l'événement webhook `sprint.started`, et le passer à `completed` émet `sprint.completed`.

### Assigner des problèmes aux sprints

Définissez le `sprint_id` du problème :

```bash
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"sprint_id": "<sprint_uuid>"}'
```

Les outils MCP `work_items.create` et `work_items.update` acceptent également `sprint_id`.

### Endpoints des sprints

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/v1/projects/{project_id}/sprints` | Créer un sprint |
| GET | `/api/v1/projects/{project_id}/sprints` | Lister les sprints du projet |
| PUT | `/api/v1/sprints/{id}` | Mettre à jour un sprint, y compris son statut |
| DELETE | `/api/v1/sprints/{id}` | Supprimer un sprint |

### Workflow de planification des sprints

Un cycle typique :

1. **Créez le sprint** avec ses dates de début et de fin ; il démarre à l'état `planned`.
2. **Passez en revue le backlog** et définissez `sprint_id` sur les problèmes à inclure.
3. **Fixez les priorités et les responsables** des problèmes du sprint.
4. **Démarrez le sprint** en passant son statut à `active`.
5. **Suivez l'avancement** sur le tableau.
6. **Terminez le sprint** en passant son statut à `completed`.

### Outils MCP

| Outil | Paramètres requis | Description |
|-------|-------------------|-------------|
| `sprints.list` | `project_id` | Lister les sprints d'un projet |
| `sprints.create` | `project_id`, `name` | Créer un sprint ; `description`, `start_date`, `end_date`, `status` facultatifs |
| `sprints.update` | `sprint_id` | Modifier le nom, les dates ou le statut |
| `sprints.delete` | `sprint_id` | Supprimer un sprint |

La CLI propose `sylvode sprints list --project <PROJECT>`.

### Étapes suivantes

- [États du workflow](#workflow) -- États des problèmes
- [Étiquettes](#labels) -- Catégoriser les problèmes
- [Vue d'ensemble des problèmes](/fr/sylvode/issues/) -- Champs d'un problème

---

## Étiquettes {#labels}

Les étiquettes servent à catégoriser et à filtrer les problèmes. Chaque étiquette a un nom, une couleur et une description facultative. Les étiquettes appartiennent à un **espace de travail** : tous les projets de l'espace de travail peuvent les utiliser, et la liste des étiquettes d'un projet renvoie celles de son espace de travail.

### Créer des étiquettes

#### Via l'API

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/labels \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "bug",
    "color": "#ef4444",
    "description": "Something is not working"
  }'
```

`name` est requis ; `color` et `description` sont facultatifs.

#### Via MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "labels.create",
    "arguments": {
      "name": "bug",
      "color": "#ef4444"
    }
  }
}
```

### Exemples de schémas d'étiquettes

Il s'agit de suggestions ; Sylvode ne crée aucune étiquette à votre place.

#### Par type

| Étiquette | Couleur | Description |
|-----------|---------|-------------|
| `bug` | `#ef4444` (rouge) | Quelque chose est cassé |
| `feature` | `#3b82f6` (bleu) | Demande de nouvelle fonctionnalité |
| `enhancement` | `#8b5cf6` (violet) | Amélioration d'une fonctionnalité existante |
| `documentation` | `#06b6d4` (cyan) | Mises à jour de la documentation |
| `refactor` | `#f59e0b` (ambre) | Refactorisation du code |

#### Par priorité

| Étiquette | Couleur | Description |
|-----------|---------|-------------|
| `P0-critical` | `#dc2626` (rouge) | Production à l'arrêt |
| `P1-high` | `#ea580c` (orange) | Fonctionnalité majeure cassée |
| `P2-medium` | `#eab308` (jaune) | Problème non critique |
| `P3-low` | `#22c55e` (vert) | Souhaitable |

### Ajouter des étiquettes aux problèmes

#### Via l'API

```bash
# Add one label to an issue
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/<label_id> \
  -H "Authorization: Bearer <token>"

# Add several labels at once
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/batch \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"label_ids": ["<label_uuid>", "<label_uuid>"]}'
```

#### Via MCP

| Outil | Paramètres requis | Description |
|-------|-------------------|-------------|
| `work_items.add_label` | `work_item_id`, `label_id` | Ajouter une étiquette |
| `work_items.add_labels` | `work_item_id`, `label_ids` | Ajouter plusieurs étiquettes |
| `work_items.remove_label` | `work_item_id`, `label_id` | Retirer une étiquette |
| `work_items.list_labels` | `work_item_id` | Lister les étiquettes d'un problème |

### Endpoints des étiquettes

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/labels` | Créer une étiquette |
| GET | `/api/v1/workspaces/{workspace_id}/labels` | Lister les étiquettes de l'espace de travail |
| GET | `/api/v1/projects/{project_id}/labels` | Lister les étiquettes disponibles pour un projet |
| PUT | `/api/v1/labels/{id}` | Mettre à jour une étiquette |
| DELETE | `/api/v1/labels/{id}` | Supprimer une étiquette |
| GET | `/api/v1/issues/{issue_id}/labels` | Lister les étiquettes d'un problème |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | Ajouter une étiquette à un problème |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | Ajouter plusieurs étiquettes (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | Retirer une étiquette d'un problème |

### Outils MCP de gestion des étiquettes

| Outil | Paramètres requis | Description |
|-------|-------------------|-------------|
| `labels.list` | -- | Lister les étiquettes de l'espace de travail |
| `labels.list_by_project` | `project_id` | Lister les étiquettes disponibles pour un projet |
| `labels.create` | `name` | Créer une étiquette ; `color` est facultatif |
| `labels.update` | `label_id` | Modifier le nom, la couleur ou la description |
| `labels.delete` | `label_id` | Supprimer une étiquette |

La CLI propose `sylvode labels list [--project <PROJECT>]`.

### Étapes suivantes

- [Vue d'ensemble des problèmes](/fr/sylvode/issues/) -- Champs d'un problème
- [États du workflow](#workflow) -- Cycle de vie d'un problème
- [Planification des sprints](#sprints) -- Organiser les problèmes étiquetés en sprints
