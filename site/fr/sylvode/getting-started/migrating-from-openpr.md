---
title: Migrer depuis OpenPR
description: "Sylvode s'appelait auparavant OpenPR. Cette page recense tous les noms renommés, les noms inchangés, les avertissements de dépréciation, les règles de conflit et la procédure de mise à niveau."
---

# Migrer depuis OpenPR

Sylvode s'appelait auparavant **OpenPR**. Le produit, son outil en ligne de commande, ses fichiers de configuration, ses variables compose, ses URI de ressources MCP, ses archives de version, ses en-têtes de protocole et le service webhook associé portent désormais le nom Sylvode. Vos données ne bougent pas : l'API REST, les noms des outils MCP, les objets de base de données et l'ABI des plugins conservent leurs identifiants actuels, et aucun renommage de base de données ni de répertoire de données n'est nécessaire.

## Période de compatibilité

- Chaque ancien nom listé ci-dessous **continue de fonctionner pendant toute la série 1.x** et emprunte le même chemin de code que son nouveau nom.
- À partir de la **v1.0**, l'utilisation d'un ancien nom produit un **avertissement de dépréciation** qui indique l'ancien nom, son remplaçant et la version de suppression la plus précoce.
- Les anciens noms seront supprimés **au plus tôt en v2.0**, et seulement après une décision de suppression distincte et acceptée. La v1.0 ne supprime rien.

Où l'avertissement apparaît :

| Ancien nom utilisé | Où | Texte de l'avertissement |
|---|---|---|
| `mcp-server <command>` pour toute commande sauf `serve` | stderr, une fois par processus | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | nulle part | Le nom de l'exécutable du serveur est un libellé de service stable et n'émet aucun avertissement, quel que soit le transport. |
| `config/openpr.toml` trouvé par la découverte par défaut | une ligne de log `warn` par processus dans `api`, `worker`, `mcp-server` et `sylvode` | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `config/openpr.compose.toml` ou `config/openpr.compose.mcp.toml` sélectionné par `scripts/start.sh` | stderr, une fois par fichier et par exécution | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| Variable compose `OPENPR_*` ou `MCP_SERVER_PORT` lue par `scripts/start.sh` | stderr, une fois par variable et par exécution | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| URI de ressource MCP `openpr://` | le résultat de `resources/read` | `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}` à côté de `_meta.canonical_uri`, sur tous les transports |

Les textes d'exemple montrent une seule commande, un seul fichier ou une seule variable ; la ligne réelle nomme celui ou celle que vous avez utilisé. Seuls les noms de sous-commandes apparaissent dans l'avertissement CLI, jamais les valeurs d'arguments. Un `--config config/openpr.toml` explicite n'émet pas d'avertissement. Une lecture `sylvode://` ne porte aucun `_meta.deprecation`, le corps de la ressource est inchangé, et les points de terminaison de liste ne renvoient que des URI `sylvode://`.

Un avertissement ne modifie jamais la sortie standard ni le code de sortie, et l'échec de l'affichage d'un avertissement ne fait jamais échouer la commande.

## Ce qui a été renommé

### Points d'entrée du produit

| Ancien nom | Nouveau nom |
|---|---|
| `mcp-server` utilisé comme CLI (`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | `sylvode` avec les mêmes commandes ; la sortie standard et les codes de sortie sont identiques sous les deux noms |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml` (découverte par défaut) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` (variables compose) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| URI de ressources MCP `openpr://` | `sylvode://` |
| Archives de version `openpr-<target>` | `sylvode-<target>` (l'archive `openpr-<target>` contient les mêmes binaires) |
| Dépôt `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode` ; GitHub redirige l'ancienne URL pour les clones, les fetch et les liens web, donc les clones existants continuent de fonctionner. Exécutez `git remote set-url origin https://github.com/sylvode/sylvode.git` pour faire pointer un clone vers la nouvelle URL |

Les variables compose ci-dessus ne sont lues que par `docker compose` et `scripts/start.sh` : `api`, `worker` et `mcp-server` ne lisent aucune variable d'environnement et tirent tous leurs réglages du fichier de configuration TOML. Les réglages applicatifs que les anciennes versions lisaient dans des variables d'environnement, comme l'URL de la base de données, le secret JWT, ainsi que l'URL de l'API, le jeton bot et l'espace de travail du serveur MCP, sont désormais des clés de ce fichier ; voir la [Référence de configuration](../configuration/).

Les commandes Flow (`features`, `objects`, `collections`, `records`, `collab`, `deliveries`) n'existent que sous `sylvode`, et `serve` n'existe que sous `mcp-server`.

### Service webhook

| Ancien nom | Nouveau nom |
|---|---|
| Nom d'affichage OpenPR Webhook | Sylvode Webhook |
| Exécutable `openpr-webhook` | `sylvode-webhook` |
| Image `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook` (même digest) |
| Archive `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| En-tête de signature entrant `X-OpenPR-Signature` | `X-Sylvode-Signature` (ou `X-Webhook-Signature`) |
| Variable d'environnement `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| Cible `RUST_LOG` `openpr_webhook` | `sylvode_webhook` |
| Service `openpr-webhook.service` / agent de lancement `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

Chaque ancien nom du webhook écrit une ligne de dépréciation sur stderr par processus lorsqu'il est utilisé. Voir [Sylvode Webhook](/fr/sylvode-webhook/) pour les détails.

### En-têtes de protocole

| Surface | Nouvel identifiant | Compatibilité |
|---|---|---|
| En-têtes d'attribution MCP vers API | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | `mcp-server` envoie aussi `X-OpenPR-MCP-Tool` et `X-OpenPR-MCP-Surface` avec les mêmes valeurs pendant toute la série 1.x, de sorte qu'un `mcp-server` récent attribue correctement face à une API plus ancienne ; l'API accepte l'un ou l'autre jeu seul. |
| En-têtes de téléchargement des paquets de pièces jointes | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | L'API renvoie aussi `X-OpenPR-Attachment-Count` et `X-OpenPR-Attachment-File-Count` avec les mêmes valeurs. |
| `User-Agent` des webhooks sortants | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | L'ancien jeton reste dans la partie commentaire. Voir [le changement de comportement](#user-agent) ci-dessous. |

## Ce qui ne change pas

Ce sont des identifiants stables. Ils ne sont pas renommés et leur suppression n'est pas prévue :

- Le préfixe de l'API REST `/api/v1` et ses identifiants de schéma
- Les noms des outils MCP et leurs schémas d'entrée et de sortie
- Les noms de base de données, de rôle, de table et de colonne ainsi que l'historique des migrations, par exemple la base de données et le rôle `openpr`
- L'ABI des plugins : `openpr_alloc`, `openpr_invoke`, `openpr_plugin_abi_version` et `openpr-plugin-v1.wit`
- Le préfixe des jetons bot `opr_`
- Les libellés de services compose `api`, `worker`, `mcp-server` et `frontend`, et le nom du réseau compose `openpr-network`
- L'exécutable de service `mcp-server serve`
- `OPENPR_TEST_DATABASE_URL`, une variable de développement et de CI
- Le dépôt du webhook `https://github.com/sylvode/sylvode`

## Règles de conflit

Lorsque les anciennes et les nouvelles entrées divergent, Sylvode refuse de deviner :

- **Les deux fichiers de configuration sont présents.** Si `config/sylvode.toml` et `config/openpr.toml` existent tous les deux, le démarrage échoue. Passez `--config <path>` pour en sélectionner un explicitement tant que vous conservez les deux.
- **Variables compose en conflit.** Si une variable `SYLVODE_*` et son ancienne équivalente sont toutes deux définies avec des valeurs différentes, `scripts/start.sh` s'arrête avec une erreur. Des valeurs égales sont acceptées.
- **En-têtes d'attribution en conflit.** Si l'en-tête canonique et l'en-tête hérité d'un même champ, ou des occurrences répétées de l'un ou de l'autre, portent des valeurs différentes, l'API refuse la requête avec le code d'enveloppe `401` au lieu d'en choisir un.
- **En-têtes de signature webhook en conflit.** Sylvode Webhook refuse une requête avec `401` lorsque ses en-têtes de signature portent des signatures différentes, même si l'une d'elles est valide.
- **Variables de mode sûr en conflit.** Sylvode Webhook refuse de démarrer lorsque `SYLVODE_WEBHOOK_SAFE_MODE` et `OPENPR_WEBHOOK_SAFE_MODE` divergent.

## Changement de comportement : User-Agent des webhooks {#user-agent}

L'en-tête `User-Agent` ne peut porter qu'une seule valeur ; il ne peut donc pas être envoyé sous les deux noms. Les webhooks sortants envoient désormais :

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

Les `request_headers` enregistrés avec chaque enregistrement de livraison portent la même valeur.

- Les récepteurs qui recherchent `OpenPR-Webhook/1.0` **n'importe où** dans l'en-tête continuent de fonctionner.
- Les récepteurs qui comparent l'en-tête **exactement** à `OpenPR-Webhook/1.0`, ou qui vérifient qu'il **commence par** `OpenPR-Webhook/`, ne correspondent plus. Mettez-les à jour pour accepter `Sylvode-Webhook/` avant de mettre à niveau l'émetteur.

## Procédure de mise à niveau

1. Sauvegardez la base de données et la configuration existante.
2. Installez les nouveaux binaires. Les invocations existantes de `mcp-server` et l'ancien fichier de configuration continuent de fonctionner ; ils affichent désormais les avertissements de dépréciation ci-dessus.
3. Remplacez `mcp-server <command>` par `sylvode <command>` dans vos scripts. La sortie et les codes de sortie sont identiques.
4. Copiez l'ancienne configuration sous le nom de fichier Sylvode (par exemple `config/openpr.toml` vers `config/sylvode.toml`), comparez les deux, puis supprimez ou archivez l'ancien fichier avant de vous appuyer sur la découverte par défaut.
5. Déplacez les variables compose vers leurs noms `SYLVODE_*` sans définir de valeurs en conflit. Aucun renommage de répertoire de données ni de base de données n'est nécessaire.
6. Mettez à jour les récepteurs de webhooks qui comparent le `User-Agent` exactement ou par préfixe.
7. Lisez les ressources MCP via des URI `sylvode://`.

Revenir à la version précédente est sans risque : elle conserve tous les anciens noms et ignore les nouveaux en-têtes, les avertissements et `_meta.deprecation`.
