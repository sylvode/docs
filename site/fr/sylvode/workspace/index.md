---
title: Gestion des espaces de travail
description: Les espaces de travail sont l'unité organisationnelle de plus haut niveau dans Sylvode. Apprenez à créer, configurer et gérer des espaces de travail.
---
# Gestion des espaces de travail

Un **espace de travail** est l'unité organisationnelle de plus haut niveau dans Sylvode. Chaque espace de travail possède ses propres projets, membres, étiquettes, jetons bot, webhooks et workflows, et un utilisateur peut appartenir à plusieurs espaces de travail.

## Créer un espace de travail

Après connexion, ouvrez **Workspace** et créez un espace de travail avec :

| Champ | Requis | Description |
|-------|--------|-------------|
| Nom | Oui | Nom d'affichage (par exemple « Équipe ingénierie ») |
| Slug | Oui | Identifiant adapté aux URL ; l'interface web le génère à partir du nom |

L'utilisateur qui crée l'espace de travail en devient le **propriétaire** (owner).

## Structure de l'espace de travail

```mermaid
graph TB
    WS["Workspace"]
    WS --> P1["Project A<br/>(key: PROJ)"]
    WS --> P2["Project B<br/>(key: API)"]
    WS --> M["Members<br/>owner · admin · member"]
    WS --> BOT["Bot tokens<br/>(opr_ prefix)"]
    WS --> WH["Webhooks"]
    WS --> WF["Workflows"]
    WS --> LB["Labels"]

    P1 --> I1["Issues"]
    P1 --> S1["Sprints"]
    P2 --> I2["Issues"]
    P2 --> S2["Sprints"]
```

Les étiquettes sont créées par espace de travail ; voir [Étiquettes](/fr/sylvode/issues/#labels).

## Pages de l'espace de travail

L'interface web regroupe l'administration de l'espace de travail dans les pages suivantes :

- **Projects** -- les projets de l'espace de travail. Voir [Projets](#projects).
- **Members** -- ajouter des utilisateurs existants, changer les rôles, retirer des membres et gérer les jetons bot. Voir [Membres](#members).
- **Webhooks** -- les points de terminaison de webhooks sortants pour les intégrations externes.
- **Workflows** -- les états de workflow personnalisés. Voir [États du workflow](/fr/sylvode/issues/#workflow).
- **Connections** -- les enregistrements d'opérations des bots de l'espace de travail, limités aux métadonnées.
- **Flow** -- les pages Flow, navigateurs et Collections de l'espace de travail.
- **Settings** -- renommer l'espace de travail (le slug est affiché en lecture seule) ou le supprimer.

## Accès API

```bash
# List workspaces
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces

# Get workspace details
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>
```

| Méthode | Point de terminaison | Description |
|---------|----------------------|-------------|
| POST | `/api/v1/workspaces` | Créer un espace de travail (`slug`, `name`) |
| GET | `/api/v1/workspaces` | Lister les espaces de travail |
| GET | `/api/v1/workspaces/{id}` | Obtenir un espace de travail |
| PUT | `/api/v1/workspaces/{id}` | Modifier `name` ou `slug` |
| DELETE | `/api/v1/workspaces/{id}` | Supprimer un espace de travail |

## Webhooks {#webhooks}

Les webhooks d'espace de travail livrent des événements à un point de terminaison HTTP, signés en HMAC-SHA256 dans `X-Webhook-Signature: sha256=<hex>`. Ils se gèrent sous `/api/v1/workspaces/{workspace_id}/webhooks`.

Un webhook peut s'abonner exactement à ces 14 événements ; l'API refuse tout autre nom d'événement lors de la création ou de la modification d'un webhook :

| Domaine | Événements |
|---------|------------|
| Problèmes | `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed` |
| Commentaires | `comment.created`, `comment.updated`, `comment.deleted` |
| Étiquettes | `label.added`, `label.removed` |
| Sprints | `sprint.started`, `sprint.completed` |
| Tâches IA | `ai.task_completed`, `ai.task_failed` |

La page **Webhooks** de l'interface web propose `issue.created`, `issue.updated` et `comment.created` ; utilisez l'API pour vous abonner aux autres. Chaque livraison est envoyée une seule fois et enregistrée avec ses en-têtes de requête, son statut de réponse et son corps ; il n'y a pas de nouvelle tentative automatique. Les enregistrements de livraison sont listés sous `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries`.

Chaque livraison porte les en-têtes `Content-Type: application/json`, `User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)`, `X-Webhook-Signature`, `X-Webhook-Event` et `X-Webhook-Delivery`. Les points de terminaison qui se résolvent en adresses privées ou internes sont refusés, sauf s'ils figurent dans [`[outbound]`](../configuration/#outbound-requests). Sylvode Webhook est un récepteur qui distribue ces livraisons à des agents.

## Accès MCP

Le serveur MCP et la CLI `sylvode` agissent dans l'espace de travail défini par `mcp.workspace_id` dans le fichier de configuration, et un jeton bot ne fonctionne que dans son propre espace de travail. Les outils MCP comme `projects.list` opèrent sur cet espace de travail ; il ne peut pas être choisi appel par appel.

## Étapes suivantes

- [Projets](#projects) -- Créer et gérer des projets dans un espace de travail
- [Membres & Permissions](#members) -- Membres, rôles et jetons bot

---

## Gestion des projets {#projects}

Un **projet** se trouve dans un espace de travail et contient des problèmes, des sprints, des formulaires, des ressources et des propositions de gouvernance. Chaque projet a une **clé** (par exemple `API`, `FRONT`, `OPS2`) qui préfixe les identifiants de ses problèmes.

### Créer un projet

Dans votre espace de travail, ouvrez **Projects** et créez un projet :

| Champ | Requis | Description | Exemple |
|-------|--------|-------------|---------|
| Nom | Oui | Nom d'affichage | « Backend API » |
| Clé | Oui | Lettres majuscules et chiffres uniquement | « API » |
| Type de projet | Non | Type de scénario, par exemple `code_project` | `code_project` |
| Description | Non | Résumé du projet | « API REST et logique métier » |

Les identifiants de problèmes combinent la clé et un numéro de séquence propre au projet : `API-1`, `API-2`, etc.

Un projet peut aussi être créé à partir d'un modèle de scénario (`scenario_template_key`), qui installe son workflow, ses formulaires et ses ressources ; `GET /api/v1/scenario-templates` en donne la liste.

### Vues du projet

L'interface web propose ces vues pour chaque projet :

- **Issues** -- vue en liste avec filtres et recherche.
- **Board** -- vue kanban avec une colonne par état du workflow.
- **Cycles** -- planification des sprints. Voir [Sprints](/fr/sylvode/issues/#sprints).
- **Forms** -- les formulaires métier universels et leurs enregistrements.

### Référence API

```bash
# List projects in a workspace
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects

# Create a project
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"name": "Backend API", "key": "API"}'

# Get a project
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/projects/<project_id>
```

| Méthode | Point de terminaison | Description |
|---------|----------------------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/projects` | Créer un projet (`key`, `name` ; facultatifs : `description`, `type_key`, `type_settings`, `scenario_template_key`) |
| GET | `/api/v1/workspaces/{workspace_id}/projects` | Lister les projets |
| GET | `/api/v1/projects/{id}` | Obtenir un projet |
| PUT | `/api/v1/projects/{id}` | Modifier un projet |
| DELETE | `/api/v1/projects/{id}` | Supprimer un projet |
| GET | `/api/v1/export/project/{id}` | Exporter un projet |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | Importer un projet |

### Outils MCP

| Outil | Paramètres requis | Description |
|-------|-------------------|-------------|
| `projects.list` | -- | Lister les projets de l'espace de travail du bot |
| `projects.get` | `project_id` | Obtenir les détails d'un projet |
| `projects.create` | `key`, `name` | Créer un projet |
| `projects.update` | `project_id` | Modifier le nom, la clé, la description ou le type |
| `projects.delete` | `project_id` | Supprimer un projet |

La CLI `sylvode` propose `projects list`, `projects get <ID>` et `projects create --key <KEY> --name <NAME>` ; voir [CLI](/fr/sylvode/cli/).

### Étapes suivantes

- [Problèmes](/fr/sylvode/issues/) -- Créer et gérer des problèmes dans les projets
- [Membres](#members) -- Rôles de l'espace de travail

---

## Membres & Permissions {#members}

Sylvode comporte deux niveaux de rôles :

- Les **rôles système**, portés par le compte utilisateur : `admin` ou `user`. Le premier compte créé devient `admin` ; les administrateurs système gèrent les comptes utilisateur sous **Admin → Users**.
- Les **rôles d'espace de travail**, portés par chaque adhésion : `owner`, `admin` ou `member`.

### Rôles d'espace de travail

| Rôle | Comment il est attribué | Ce qu'il permet |
|------|-------------------------|-----------------|
| **owner** | L'utilisateur qui a créé l'espace de travail | Tout ce que peut faire un admin, plus attribuer ou modifier les rôles `admin`. Le rôle du propriétaire ne peut pas être modifié et le propriétaire ne peut pas être retiré. |
| **admin** | Choisi lors de l'ajout ou de la modification d'un membre | Ajouter et retirer des membres, modifier les rôles `member`, créer et révoquer des jetons bot, mettre à jour les paramètres de l'espace de travail. Un admin ne peut ni attribuer le rôle `admin` ni modifier un autre admin. |
| **member** | Choisi lors de l'ajout ou de la modification d'un membre | Travailler dans les projets de l'espace de travail. Les membres ne peuvent ni ajouter ni retirer de membres. |

### Ajouter des membres

Les membres sont des comptes utilisateur existants ; l'interface web ne propose pas d'invitation par e-mail. Ouvrez **Workspace → Members**, recherchez un utilisateur par nom ou par e-mail, choisissez `admin` ou `member`, puis ajoutez-le. Un utilisateur qui n'a pas encore de compte doit d'abord être créé par un administrateur système sous **Admin → Users**.

### Gérer les membres

Depuis la liste des membres, vous pouvez faire passer le rôle d'un membre de `admin` à `member` et inversement (selon les règles ci-dessus), et retirer un membre.

### Types d'utilisateurs

Les comptes utilisateur ont un type d'entité :

| Type | Description | Créé par |
|------|-------------|----------|
| `human` | Une personne qui se connecte avec un e-mail et un mot de passe | La première inscription, ou un administrateur système |
| `bot` | L'identité derrière un jeton bot | La création d'un jeton bot |

La création d'un jeton bot crée aussi un utilisateur bot portant le nom d'affichage du jeton. Il apparaît dans les fils d'activité et les journaux d'audit, et les utilisateurs bot ne peuvent pas se connecter avec un mot de passe.

### Jetons bot {#bot-tokens}

Les jetons bot permettent aux assistants IA, au serveur MCP, à la CLI `sylvode` et à d'autres outils d'appeler l'API. Chaque jeton :

- porte le préfixe `opr_` et n'est affiché qu'une seule fois, à sa création ;
- appartient à un seul espace de travail ;
- porte des **permissions** : `read` (méthodes HTTP sûres), `write` (ajoute les méthodes non sûres) ou `admin` (compte aussi comme administrateur de l'espace de travail) ; chacune implique les précédentes, et la valeur par défaut est `read` ;
- est lié à une seule **surface de transport** : `rest` (par défaut), `mcp_http`, `mcp_sse`, `mcp_stdio`, `cli` ou `cli_tools_call`. L'API refuse un jeton présenté via un autre transport que celui pour lequel il a été créé ;
- peut avoir une date d'expiration.

Seuls les owners et admins de l'espace de travail peuvent créer ou révoquer des jetons bot.

#### Créer un jeton bot

Dans l'interface web, **Workspace → Members** crée des jetons avec un nom d'affichage et des permissions. Ces jetons utilisent la surface par défaut `rest` : ils servent donc à appeler directement l'API REST.

Pour le serveur MCP ou la CLI, créez le jeton via l'API en choisissant la surface avec laquelle il sera utilisé -- `mcp_stdio` pour un client MCP stdio, `mcp_http` ou `mcp_sse` pour un client d'un serveur MCP partagé, `cli` pour la CLI `sylvode` :

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token of a workspace owner or admin>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
```

La réponse contient le `token` brut une seule fois. Copiez-le immédiatement.

#### Utiliser les jetons bot

Un jeton destiné au transport MCP stdio ou à la CLI se place dans la section `[mcp]` du fichier de configuration :

```toml
[mcp]
bot_token = "opr_your_token_here"
workspace_id = "your-workspace-uuid"
```

Un client d'un serveur MCP partagé en HTTP ou SSE envoie son propre jeton dans `Authorization: Bearer opr_...`. Un jeton `rest` s'utilise directement contre l'API :

```bash
curl -H "Authorization: Bearer opr_your_token_here" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

### Référence API

| Méthode | Point de terminaison | Description |
|---------|----------------------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | Lister les membres |
| POST | `/api/v1/workspaces/{workspace_id}/members` | Ajouter un membre (`user_id`, `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Modifier le rôle d'un membre (`role`) |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Retirer un membre |
| GET | `/api/v1/workspaces/{workspace_id}/users` | Rechercher des utilisateurs à ajouter (`search`, `limit`) |
| GET | `/api/v1/workspaces/{workspace_id}/bots` | Lister les jetons bot |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | Créer un jeton bot (`name` ; facultatifs : `permissions`, `transport_surface`, `expires_at`) |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | Révoquer un jeton bot |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | Lister les enregistrements d'opérations des bots, limités aux métadonnées |

### Outils MCP

| Outil | Description |
|-------|-------------|
| `members.list` | Lister les membres de l'espace de travail et leurs rôles |
| `bot_operation_logs.list` | Lister les enregistrements d'opérations des bots, limités aux métadonnées |

### Étapes suivantes

- [Gestion des espaces de travail](/fr/sylvode/workspace/) -- Configuration de l'espace de travail
- [Serveur MCP](/fr/sylvode/mcp-server/) -- Utiliser les jetons bot avec des assistants IA
