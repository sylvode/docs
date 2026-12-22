---
title: Vue d'ensemble de l'API REST
description: "Sylvode expose une API REST sous /api/v1 pour les espaces de travail, projets, problèmes, la gouvernance, les formulaires, Flow et plus encore. Enveloppe de réponse, codes d'erreur, pagination et vérifications de santé."
---
# Vue d'ensemble de l'API REST

Sylvode fournit une API REST construite avec **Rust** et **Axum**. Toutes les routes se trouvent sous `/api/v1`, à l'exception de `/health` et `/ready`, qui ne sont pas versionnées. Les requêtes et les réponses sont en JSON, et les requêtes s'authentifient avec un jeton d'accès JWT ou un jeton bot d'espace de travail.

## URL de base

```
http://localhost:8081/api/v1
```

`8081` est le port de l'API publié par la stack compose fournie, ainsi que le port d'écoute par défaut de l'API elle-même. Le nginx du frontend redirige `/api` vers l'API ; derrière le frontend, la même API est donc accessible à `http://localhost:3000/api/v1`. Les déploiements de production l'exposent généralement via l'URL du frontend.

## Format de réponse

Les réponses utilisent une enveloppe JSON unique.

### Succès

```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

### Erreur

```json
{
  "code": 400,
  "message": "Detailed error description"
}
```

::: warning Statut HTTP
Les erreurs sont signalées dans l'enveloppe. Le statut HTTP d'une réponse de l'API est `200` aussi bien en cas de succès que d'erreur : vérifiez donc `code` plutôt que le statut HTTP.
:::

Codes d'erreur de l'enveloppe :

| Code | Signification |
|------|--------------|
| 400 | Requête invalide (erreur de validation) |
| 401 | Non autorisé (jeton manquant ou invalide) |
| 403 | Interdit (permissions insuffisantes) |
| 404 | Non trouvé |
| 409 | Conflit (par exemple, une adresse e-mail déjà enregistrée) |
| 500 | Erreur interne ou de base de données |

Flow et les autres points de terminaison plus récents ajoutent à l'enveloppe d'erreur une chaîne stable `error_code` et, le cas échéant, un objet `details`.

## Catégories de l'API

Tous les chemins sont relatifs à `/api/v1` :

| Catégorie | Chemins | Description |
|-----------|---------|-------------|
| [Authentification](#authentication) | `/auth/*` | Enregistrement, connexion, rafraîchissement, déconnexion, utilisateur actuel |
| Admin | `/admin/*` | Gestion des utilisateurs et statistiques (administrateurs système) |
| Espaces de travail et membres | `/workspaces`, `/workspaces/{id}/members`, `/workspaces/{id}/users` | Espaces de travail, membres, recherche d'utilisateurs |
| Jetons bot | `/workspaces/{id}/bots`, `/workspaces/{id}/bot-operation-logs` | Gestion des jetons bot et journal des opérations |
| Projets | `/workspaces/{id}/projects`, `/projects/{id}` | CRUD des projets, ressources, contexte, plugins |
| Problèmes | `/projects/{id}/issues`, `/issues/{id}`, `/issues/by-identifier/{identifier}` | CRUD des problèmes, commentaires, étiquettes, activités |
| Tableau | `/projects/{id}/board` | Données du tableau kanban |
| Workflows | `/workspaces/{id}/workflows`, `/workflows/*`, `/workflow-states/*` | Workflows personnalisés |
| Sprints | `/projects/{id}/sprints`, `/sprints/{id}` | CRUD des sprints |
| Étiquettes | `/workspaces/{id}/labels`, `/labels/{id}` | CRUD des étiquettes |
| Recherche | `/search` | Recherche par sous-chaîne dans les problèmes, projets et commentaires |
| Gouvernance | `/proposals/*`, `/decisions/*`, `/governance/*`, `/trust-scores/*`, `/vetoers`, `/impact-reviews/*`, `/proposal-templates/*` | Centre de gouvernance |
| IA | `/projects/{id}/ai-participants/*`, `/projects/{id}/ai/tasks`, `/ai/callbacks/*` | Participants IA, tâches et rappels |
| Formulaires | `/forms/*`, `/form-records/*`, `/form-views/*`, `/form-attachments/*` | Formulaires universels |
| Flow | `/workspaces/{id}/features/flow`, `/flow/*`, `/collab/*` | Objets Flow et collaboration |
| Fichiers | `/upload`, `/uploads/*` | Téléversement et téléchargement de fichiers |
| Webhooks | `/workspaces/{id}/webhooks/*` | CRUD des webhooks et historique des livraisons |
| Notifications | `/notifications/*` | Notifications dans l'application |

Consultez la [Référence des points de terminaison](#endpoints) pour les points de terminaison des modules principaux.

## Type de contenu

Les requêtes `POST`, `PUT` et `PATCH` envoient `Content-Type: application/json`, sauf les téléversements de fichiers, qui utilisent `multipart/form-data`.

## Pagination

Les points de terminaison de liste paginés acceptent `page` et `per_page` :

```bash
curl "http://localhost:8081/api/v1/projects/<id>/issues?page=1&per_page=20" \
  -H "Authorization: Bearer <token>"
```

Pour les problèmes, `per_page` vaut 15 par défaut et est plafonné à 100.

## Recherche

Le point de terminaison de recherche trouve les problèmes, projets et commentaires par correspondance de sous-chaîne insensible à la casse :

```bash
curl "http://localhost:8081/api/v1/search?q=authentication" \
  -H "Authorization: Bearer <token>"
```

## Vérifications de santé

Deux points de terminaison ne nécessitent aucune authentification :

```bash
# Liveness: {"code":0,"message":"success","data":{"status":"ok","service":"api"}}
curl http://localhost:8081/health

# Readiness: pings the database
curl http://localhost:8081/ready
```

## Étapes suivantes

- [Authentification](#authentication) -- Authentification JWT et jetons bot
- [Référence des points de terminaison](#endpoints) -- Liste des points de terminaison
- [Serveur MCP](/fr/sylvode/mcp-server/) -- Interface adaptée à l'IA avec 140 outils

---

## Authentification {#authentication}

Sylvode utilise des **jetons JWT d'accès et de rafraîchissement** pour les utilisateurs et des **jetons bot** pour les assistants IA, le serveur MCP, la CLI `sylvode` et les autres outils d'automatisation.

### Authentification utilisateur (JWT)

#### S'enregistrer

`POST /api/v1/auth/register` attend `email`, `name` et `password` (au moins 8 caractères) :

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "Jane Doe",
    "password": "SecurePassword123"
  }'
```

Réponse :

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "Jane Doe",
      "role": "admin"
    },
    "tokens": {
      "access_token": "eyJ...",
      "refresh_token": "eyJ...",
      "token_type": "Bearer",
      "access_expires_in": 1296000,
      "refresh_expires_in": 1728000
    }
  }
}
```

La réponse dépose également les jetons d'accès et de rafraîchissement sous forme de cookies.

::: tip Qui peut s'enregistrer
Tant que la base de données ne contient aucun utilisateur, l'enregistrement est ouvert et le nouveau compte reçoit le rôle système `admin`. Ensuite, la requête doit porter le jeton d'accès d'un administrateur système, et le nouveau compte reçoit le rôle `user`. L'interface web n'a pas de page d'inscription ; les administrateurs créent les comptes sous **Admin → Users**.
:::

#### Connexion

```bash
curl -X POST http://localhost:8081/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123"
  }'
```

La réponse a la même forme que celle de l'enregistrement : `user` avec son `role`, et `tokens`. Les utilisateurs bot ne peuvent pas se connecter.

#### Utiliser le jeton d'accès

Envoyez le jeton d'accès dans l'en-tête `Authorization` :

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/workspaces
```

#### Rafraîchissement de jeton

Quand le jeton d'accès expire, utilisez le jeton de rafraîchissement pour obtenir une nouvelle paire. Le jeton de rafraîchissement peut être envoyé dans le corps de la requête ou, depuis un navigateur, via le cookie `refresh_token` :

```bash
curl -X POST http://localhost:8081/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "eyJ..."}'
```

#### Utilisateur actuel

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/auth/me
```

Retourne l'utilisateur actuel, y compris son `role` (`admin` ou `user`).

### Configuration des jetons

La signature et la durée de vie des jetons se règlent dans la section `[auth]` du fichier de configuration, et non via des variables d'environnement :

| Clé | Défaut | Description |
|-----|--------|-------------|
| `jwt_secret` | aucun ; **obligatoire** | Signe chaque jeton d'accès et de rafraîchissement. Au moins 16 caractères ; 64 caractères hexadécimaux recommandés |
| `access_ttl_seconds` | `1296000` (15 jours) | Durée de vie du jeton d'accès |
| `refresh_ttl_seconds` | `1728000` (20 jours) | Durée de vie du jeton de rafraîchissement |

```toml
[auth]
jwt_secret = "<output of openssl rand -hex 32>"
access_ttl_seconds = 86400
refresh_ttl_seconds = 1728000
```

::: danger Sécurité en production
Générez `jwt_secret` avec `openssl rand -hex 32` et gardez-le secret. Le changer invalide tous les jetons émis. Les valeurs fictives sont rejetées au démarrage.
:::

### Authentification par jeton bot

Les jetons bot authentifient les assistants IA et les outils automatisés. Ils appartiennent à un seul espace de travail et utilisent le préfixe `opr_`.

#### Créer des jetons bot

Les propriétaires et administrateurs de l'espace de travail créent des jetons bot dans l'interface web (**Workspace → Members**) ou via l'API :

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "rest"}'
```

La réponse contient le `token` brut, une seule fois.

#### Utiliser les jetons bot

Les jetons bot s'envoient comme les jetons d'accès :

```bash
curl -H "Authorization: Bearer opr_abc123..." \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

#### Propriétés des jetons bot

| Propriété | Description |
|-----------|-------------|
| Préfixe | `opr_` |
| Portée | Un espace de travail |
| Permissions | `read` (méthodes HTTP sûres ; valeur par défaut), `write` (ajoute les méthodes non sûres), `admin` (compte aussi comme administrateur de l'espace de travail) |
| Surface de transport | `rest` (défaut), `mcp_http`, `mcp_sse`, `mcp_stdio`, `cli` ou `cli_tools_call` ; le jeton est refusé sur tout autre transport |
| Expiration | `expires_at` optionnel |
| Identité | Crée un utilisateur bot ; les actions sont enregistrées au nom de ce bot |

Les jetons créés dans l'interface web utilisent la surface `rest`. Pour le serveur MCP et la CLI, consultez [Jetons bot](/fr/sylvode/workspace/#bot-tokens).

### Résumé des points de terminaison d'authentification

| Point de terminaison | Méthode | Description |
|---------------------|---------|-------------|
| `/api/v1/auth/register` | POST | Créer un compte ; ouvert tant qu'aucun utilisateur n'existe, exige ensuite le jeton d'un administrateur système |
| `/api/v1/auth/login` | POST | Se connecter et obtenir des jetons |
| `/api/v1/auth/refresh` | POST | Rafraîchir la paire de jetons |
| `/api/v1/auth/logout` | POST | Se déconnecter |
| `/api/v1/auth/me` | GET | Utilisateur actuel |
| `/api/v1/auth/me/profile` | PUT | Modifier le nom, l'e-mail et l'avatar |
| `/api/v1/auth/me/password` | PUT | Changer le mot de passe |
| `/api/v1/auth/me/preferences` | GET, PUT | Préférences de notification |

### Étapes suivantes

- [Référence des points de terminaison](#endpoints) -- Liste des points de terminaison
- [Serveur MCP](/fr/sylvode/mcp-server/) -- Jetons bot avec MCP
- [Membres & Permissions](/fr/sylvode/workspace/#members) -- Rôles

---

## Référence des points de terminaison API {#endpoints}

Cette page liste les points de terminaison des modules principaux. Tous les chemins se trouvent sous `/api/v1` sauf indication contraire, et tous exigent une authentification sauf mention explicite. Les formulaires, Flow, les plugins, les types de projet et les modèles de scénario disposent d'autres points de terminaison qui ne sont pas listés ici ; `apps/api/src/main.rs` enregistre toutes les routes.

Les paramètres de chemin sont notés `{name}`.

### Authentification

| Méthode | Point de terminaison | Description | Auth |
|---------|---------------------|-------------|------|
| POST | `/api/v1/auth/register` | Créer un compte ; ouvert uniquement tant qu'aucun utilisateur n'existe | Jeton admin après le premier compte |
| POST | `/api/v1/auth/login` | Se connecter et recevoir les jetons | Non |
| POST | `/api/v1/auth/refresh` | Rafraîchir la paire de jetons | Non (jeton de rafraîchissement) |
| POST | `/api/v1/auth/logout` | Se déconnecter | -- |
| GET | `/api/v1/auth/me` | Utilisateur actuel | Oui |
| PUT | `/api/v1/auth/me/profile` | Modifier le profil | Oui |
| PUT | `/api/v1/auth/me/password` | Changer le mot de passe | Oui |
| GET, PUT | `/api/v1/auth/me/preferences` | Préférences de notification | Oui |

### Espaces de travail

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/workspaces` | Lister les espaces de travail de l'utilisateur |
| POST | `/api/v1/workspaces` | Créer un espace de travail (`slug`, `name`) |
| GET | `/api/v1/workspaces/{id}` | Obtenir un espace de travail |
| PUT | `/api/v1/workspaces/{id}` | Modifier un espace de travail |
| DELETE | `/api/v1/workspaces/{id}` | Supprimer un espace de travail |
| GET | `/api/v1/workspaces/{workspace_id}/activities` | Flux d'activité de l'espace de travail |

### Membres de l'espace de travail

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | Lister les membres |
| POST | `/api/v1/workspaces/{workspace_id}/members` | Ajouter un membre (`user_id`, `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Changer le rôle d'un membre |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Retirer un membre |
| GET | `/api/v1/workspaces/{workspace_id}/users` | Rechercher des utilisateurs à ajouter |

### Jetons bot

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/bots` | Lister les jetons bot |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | Créer un jeton bot |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | Révoquer un jeton bot |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | Journal des opérations des bots |

### Projets

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/projects` | Lister les projets |
| POST | `/api/v1/workspaces/{workspace_id}/projects` | Créer un projet |
| GET | `/api/v1/projects/{id}` | Obtenir un projet |
| PUT | `/api/v1/projects/{id}` | Modifier un projet |
| DELETE | `/api/v1/projects/{id}` | Supprimer un projet |
| GET | `/api/v1/projects/{project_id}/activities` | Flux d'activité du projet |
| GET | `/api/v1/projects/{project_id}/board` | Données du tableau kanban |
| GET | `/api/v1/export/project/{id}` | Exporter un projet |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | Importer un projet |

### Problèmes (éléments de travail)

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/projects/{project_id}/issues` | Lister les problèmes (`page`, `per_page`, `state`, `assignee_id`, `priority`, `label_ids`, `sort_by`, `sort_order`) |
| POST | `/api/v1/projects/{project_id}/issues` | Créer un problème |
| GET | `/api/v1/issues/{id}` | Obtenir un problème par UUID |
| GET | `/api/v1/issues/by-identifier/{identifier}` | Obtenir un problème par identifiant, par exemple `API-42` |
| PUT | `/api/v1/issues/{id}` | Modifier un problème |
| DELETE | `/api/v1/issues/{id}` | Supprimer un problème |
| GET | `/api/v1/issues/{issue_id}/activities` | Flux d'activité du problème |
| GET | `/api/v1/my/issues` | Problèmes de l'utilisateur actuel |

#### Champs du problème (création/modification)

```json
{
  "title": "string (required on create)",
  "description": "string",
  "state": "a state key of the project's effective workflow",
  "priority": "low | medium | high | urgent",
  "assignee_id": "uuid",
  "sprint_id": "uuid",
  "due_at": "date-time"
}
```

### Commentaires

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/issues/{issue_id}/comments` | Lister les commentaires d'un problème |
| POST | `/api/v1/issues/{issue_id}/comments` | Créer un commentaire (`content`, `mentions` optionnel) |
| PUT | `/api/v1/comments/{id}` | Modifier un commentaire |
| DELETE | `/api/v1/comments/{id}` | Supprimer un commentaire |

### Étiquettes

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/labels` | Lister les étiquettes de l'espace de travail |
| POST | `/api/v1/workspaces/{workspace_id}/labels` | Créer une étiquette |
| GET | `/api/v1/projects/{project_id}/labels` | Étiquettes disponibles pour un projet |
| PUT | `/api/v1/labels/{id}` | Modifier une étiquette |
| DELETE | `/api/v1/labels/{id}` | Supprimer une étiquette |
| GET | `/api/v1/issues/{issue_id}/labels` | Lister les étiquettes d'un problème |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | Ajouter une étiquette à un problème |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | Ajouter plusieurs étiquettes (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | Retirer une étiquette d'un problème |

### Sprints

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/projects/{project_id}/sprints` | Lister les sprints |
| POST | `/api/v1/projects/{project_id}/sprints` | Créer un sprint |
| PUT | `/api/v1/sprints/{id}` | Modifier un sprint |
| DELETE | `/api/v1/sprints/{id}` | Supprimer un sprint |

### Workflows

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET, POST | `/api/v1/workspaces/{workspace_id}/workflows` | Lister ou créer des workflows |
| GET, PUT, DELETE | `/api/v1/workflows/{workflow_id}` | Lire, modifier ou supprimer un workflow |
| GET, POST | `/api/v1/workflows/{workflow_id}/states` | Lister ou ajouter des états |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | Réordonner les états |
| PUT, DELETE | `/api/v1/workflow-states/{state_id}` | Modifier ou supprimer un état |
| PUT | `/api/v1/projects/{project_id}/workflow` | Affecter un workflow à un projet |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | Workflow effectif du projet |

### Propositions

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/proposals` | Lister les propositions (`status`, `proposal_type`, `domain`, `page`, `per_page`, `sort`) |
| POST | `/api/v1/proposals` | Créer une proposition |
| GET, PATCH, DELETE | `/api/v1/proposals/{id}` | Lire, modifier ou supprimer une proposition (modification et suppression uniquement en `draft`) |
| POST | `/api/v1/proposals/{id}/submit` | Soumettre un brouillon (auteur) |
| POST | `/api/v1/proposals/{id}/start-voting` | Ouvrir le vote (auteur) |
| POST | `/api/v1/proposals/{id}/archive` | Archiver (auteur ou admin) |
| GET, POST | `/api/v1/proposals/{id}/votes` | Lister les votes ou voter (`choice`, `reason`) |
| DELETE | `/api/v1/proposals/{id}/votes/mine` | Retirer votre vote |
| GET, POST | `/api/v1/proposals/{id}/comments` | Lister ou ajouter des commentaires sur la proposition |
| GET, POST | `/api/v1/proposals/{id}/issues` | Lister ou lier des problèmes |
| DELETE | `/api/v1/proposals/{proposal_id}/issues/{issue_id}` | Délier un problème |
| GET | `/api/v1/proposals/{id}/decision` | Décision de la proposition |
| GET | `/api/v1/proposals/{id}/timeline`, `/api/v1/proposals/{id}/chain` | Chronologie et chaîne |

### Veto

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET, POST, DELETE | `/api/v1/proposals/{id}/veto` | Lire, exercer ou retirer un veto |
| POST | `/api/v1/proposals/{id}/veto/escalation` | Escalader un veto (auteur de la proposition) |
| POST | `/api/v1/proposals/{id}/veto/escalation/vote` | Voter sur une escalade (`overturn`) |
| GET, POST, DELETE | `/api/v1/vetoers` | Lister, accorder ou révoquer des détenteurs de veto |

### Gouvernance et décisions

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET, PUT | `/api/v1/governance/config` | Configuration de gouvernance par projet (`project_id`) |
| GET | `/api/v1/governance/audit-logs` | Journaux d'audit de gouvernance |
| GET | `/api/v1/decisions` | Lister les décisions |
| GET | `/api/v1/decisions/{id}` | Obtenir une décision |
| GET | `/api/v1/decisions/analytics` | Analyse des décisions |
| GET, POST, PATCH, DELETE | `/api/v1/proposals/{id}/impact-review` | Revue d'impact d'une proposition |
| GET | `/api/v1/impact-reviews` | Lister les revues d'impact |
| GET, POST, PUT, DELETE | `/api/v1/proposal-templates`, `/api/v1/proposal-templates/{id}` | Modèles de proposition |

### Scores de confiance

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/trust-scores` | Lister les scores de confiance |
| GET | `/api/v1/trust-scores/{user_id}` | Scores de confiance d'un utilisateur |
| GET | `/api/v1/trust-scores/{user_id}/history` | Historique des scores d'un utilisateur |
| GET | `/api/v1/trust-scores/{user_id}/{domain}` | Score d'un utilisateur dans un domaine |
| GET, POST | `/api/v1/trust-scores/appeals` | Lister ou déposer des appels (`log_id`, `reason`) |
| GET, PATCH, DELETE | `/api/v1/trust-scores/appeals/{id}` | Lire, examiner ou supprimer un appel |

### Participants et tâches IA

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET, POST | `/api/v1/projects/{project_id}/ai-participants` | Lister ou enregistrer des participants IA |
| GET, PATCH, DELETE | `/api/v1/projects/{project_id}/ai-participants/{id}` | Lire, modifier ou retirer un participant IA |
| GET | `/api/v1/projects/{project_id}/ai-participants/{id}/stats` | Statistiques d'un participant IA |
| GET, POST | `/api/v1/projects/{project_id}/ai/tasks` | Lister ou créer des tâches IA |
| POST | `/api/v1/ai/callbacks/task/{task_id}/progress` | Signaler l'avancement d'une tâche |
| POST | `/api/v1/ai/callbacks/task/{task_id}/complete` | Terminer une tâche |
| POST | `/api/v1/ai/callbacks/task/{task_id}/fail` | Marquer une tâche en échec |

### Téléversement de fichiers

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| POST | `/api/v1/upload` | Téléverser un fichier (`multipart/form-data`, champ `file`, 50 MB au maximum) |
| GET | `/api/v1/uploads/{file_name}` | Télécharger un fichier téléversé |

Extensions acceptées : `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`.

### Webhooks

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/webhooks` | Lister les webhooks |
| POST | `/api/v1/workspaces/{workspace_id}/webhooks` | Créer un webhook (`url`, `events` ; optionnels : `name`, `secret`, `active`, `bot_user_id`) |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Obtenir un webhook |
| PATCH | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Modifier un webhook |
| DELETE | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Supprimer un webhook |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` | Historique des livraisons |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries/{delivery_id}` | Détail d'une livraison |

`events` accepte exactement ces 14 noms : `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`. Consultez [Webhooks de l'espace de travail](/fr/sylvode/workspace/#webhooks).

### Notifications

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/notifications` | Lister les notifications |
| GET | `/api/v1/notifications/unread-count` | Nombre de notifications non lues |
| PATCH ou PUT | `/api/v1/notifications/{id}/read` | Marquer une notification comme lue |
| PATCH ou PUT | `/api/v1/notifications/read-all` | Tout marquer comme lu |
| DELETE | `/api/v1/notifications/{id}` | Supprimer une notification |

### Recherche

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET | `/api/v1/search?q=<query>` | Recherche par sous-chaîne dans les problèmes, projets et commentaires (`type`, `limit`) |

### Admin

| Méthode | Point de terminaison | Description |
|---------|---------------------|-------------|
| GET, POST | `/api/v1/admin/users` | Lister ou créer des utilisateurs (administrateur système) |
| GET, PUT, DELETE | `/api/v1/admin/users/{id}` | Lire, modifier ou supprimer un utilisateur (administrateur système) |
| PATCH | `/api/v1/admin/users/{id}/status` | Activer ou désactiver un utilisateur |
| PUT | `/api/v1/admin/users/{id}/password` | Réinitialiser le mot de passe d'un utilisateur |
| GET | `/api/v1/admin/stats` | Statistiques du système |

### Santé

Ces deux chemins se trouvent en dehors de `/api/v1`.

| Méthode | Point de terminaison | Description | Auth |
|---------|---------------------|-------------|------|
| GET | `/health` | Vivacité (liveness) | Non |
| GET | `/ready` | Disponibilité (readiness), y compris un ping de la base de données | Non |

### Étapes suivantes

- [Authentification](#authentication) -- Jetons
- [Vue d'ensemble de l'API](/fr/sylvode/api/) -- Format de réponse et conventions
- [Serveur MCP](/fr/sylvode/mcp-server/) -- Interface adaptée à l'IA
