---
title: Référence CLI
description: "L'outil en ligne de commande sylvode -- commandes Flow et commandes d'espace de travail, options globales, configuration, formats de sortie et codes de sortie -- ainsi que les anciens noms de commandes de la CLI mcp-server."
---
# Référence CLI

`sylvode` est l'outil en ligne de commande de Sylvode. Il regroupe deux familles de commandes :

- **Commandes Flow** -- `features`, `objects`, `collections`, `records`, `collab`, `deliveries` -- pour les objets Flow, les Collections, les enregistrements et les diagnostics de collaboration.
- **Commandes d'espace de travail** -- `projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools` -- pour les projets, les problèmes et le reste de l'espace de travail.

Chaque commande se connecte à une API Sylvode en cours d'exécution ; la CLI ne conserve aucun état local. `sylvode` n'a pas de commande `serve` : le serveur MCP se lance avec `mcp-server serve` (voir [Serveur MCP](/fr/sylvode/mcp-server/)).

## Installation

`sylvode` est un binaire du paquet `mcp-server` du dépôt Sylvode :

```bash
cargo build --release -p mcp-server --bin sylvode
# -> target/release/sylvode
```

`cargo build --workspace --release` le compile en même temps que les autres binaires.

## Configuration

`sylvode` lit la section `[mcp]` d'un fichier de configuration Sylvode, et aucune variable d'environnement :

```toml
[mcp]
api_url = "http://localhost:8081"        # default: http://localhost:8081
bot_token = "opr_your_token_here"        # required: the CLI always acts as this bot
workspace_id = "your-workspace-uuid"     # required
```

Le fichier est `config/sylvode.toml`, relatif au répertoire de travail, sauf si `--config` en désigne un autre. Un ancien `config/openpr.toml` est utilisé lorsque le nouveau fichier est absent, avec un avertissement de dépréciation sur stderr ; si les deux existent, la commande échoue tant que `--config` n'en sélectionne pas un.

La CLI présente son jeton via le transport `cli`, et un jeton bot ne fonctionne que sur la surface de transport pour laquelle il a été créé. Créez le jeton avec `POST /api/v1/workspaces/{workspace_id}/bots` et `"transport_surface": "cli"` ; voir [Jetons bot](/fr/sylvode/workspace/#bot-tokens).

## Options globales

| Option | Description | Défaut |
|--------|-------------|--------|
| `--config <PATH>` | Fichier de configuration | `config/sylvode.toml` (repli sur l'ancien `config/openpr.toml`) |
| `--format <FORMAT>` | `json` (le contrat machine stable) ou `table` (un affichage pour les humains) | `json` |
| `--api-url <API_URL>` | Remplace `mcp.api_url` | -- |
| `--bot-token <BOT_TOKEN>` | Remplace `mcp.bot_token` | -- |

Les commandes d'espace de travail acceptent aussi `--workspace-id <WORKSPACE_ID>`, qui remplace `mcp.workspace_id`. Préférez le fichier de configuration pour le jeton : une valeur passée dans `argv` est lisible par les autres processus locaux.

Exécutez `sylvode <COMMAND> --help` pour connaître les options d'une commande. `sylvode` n'a pas d'option `--version`.

## Sortie et codes de sortie

Les deux familles suivent des conventions de sortie différentes :

| | Commandes Flow | Commandes d'espace de travail |
|---|---|---|
| Sortie `--format json` | Une enveloppe compacte `sylvode.cli.v1` avec `schema_version`, `ok`, `command`, `data` ou `error`, et `request_id` | Le texte de l'outil tel que renvoyé par la couche d'outils MCP (l'enveloppe de l'API mise en forme), sans enveloppe `sylvode.cli.v1` |
| Échec | Enveloppe d'échec sur stdout | Message sur stderr, stdout vide |
| Codes de sortie | Le tableau complet ci-dessous | `0` succès, `1` échec, `2` arguments invalides |
| Sélection de l'espace de travail | `--workspace <ID>` par commande, là où une commande en a besoin | `--workspace-id` global, par défaut `mcp.workspace_id` |
| Chemin des requêtes | Directement l'API REST | Via la couche d'outils MCP, y compris ses vérifications de politique de projet et son audit des outils |

Un succès et un échec Flow se présentent ainsi :

```json
{"schema_version":"sylvode.cli.v1","ok":true,"command":"objects.get","data":{},"request_id":"uuid"}
{"schema_version":"sylvode.cli.v1","ok":false,"command":"objects.get","error":{"code":"not_found","message":"...","recoverable":false,"details":{}},"request_id":"uuid"}
```

Codes de sortie des commandes Flow :

| Code | Signification |
|-----:|---------|
| 0 | Succès |
| 2 | Arguments locaux, JSON ou fichier invalides ; aucune requête n'a été envoyée |
| 3 | Non authentifié |
| 4 | Interdit, ou fonctionnalité ou politique désactivée |
| 5 | Non trouvé |
| 6 | État périmé ou conflictuel ; relisez puis réessayez |
| 7 | Protocole ou contenu distant invalide |
| 8 | Limite de quota, de débit, de taille ou de complexité |
| 9 | Échec temporaire (drainage, réseau, contention) ; vous pouvez réessayer sans risque |
| 10 | Une commande de vérification ou d'intégrité s'est exécutée et a détecté une incohérence |
| 11 | Rejet définitif côté serveur ; réessayer n'y changera rien |

## Commandes d'espace de travail

| Commande | Synopsis |
|---------|----------|
| `projects list` | Lister tous les projets de l'espace de travail |
| `projects get <ID>` | Obtenir un projet par UUID |
| `projects create --key <KEY> --name <NAME> [--description <TEXT>]` | Créer un projet. La clé ne peut contenir que des lettres majuscules et des chiffres |
| `work-items list --project <PROJECT> [--state <STATE>]` | Lister les éléments de travail d'un projet |
| `work-items get <ID>` | Obtenir un élément de travail par UUID ou par identifiant (par exemple `PRX-42`) |
| `work-items create --project <PROJECT> --title <TITLE> [--state <STATE>] [--priority <PRIORITY>] [--description <TEXT>]` | Créer un élément de travail. `--state` vaut `backlog` par défaut, `--priority` vaut `medium` |
| `work-items search --query <QUERY>` | Rechercher des éléments de travail |
| `work-items update <ID> [--state <STATE>] [--priority <PRIORITY>] [--title <TITLE>]` | Modifier un élément de travail |
| `comments list --work-item <WORK_ITEM>` | Lister les commentaires d'un élément de travail |
| `comments create --work-item <WORK_ITEM> --content <CONTENT>` | Créer un commentaire |
| `labels list [--project <PROJECT>]` | Lister les étiquettes de l'espace de travail, ou celles d'un projet |
| `sprints list --project <PROJECT>` | Lister les sprints d'un projet |
| `search <QUERY>` | Recherche globale dans l'espace de travail |
| `files upload --file <FILE>` | Téléverser un fichier depuis le disque |
| `operation-logs list [--bot-id <ID>] [--tool-name <NAME>] [--outcome <OUTCOME>] [--cursor <CURSOR>] [--limit <N>]` | Lister les enregistrements d'opérations des bots (métadonnées uniquement), du plus récent au plus ancien (`--limit` vaut 50 par défaut) |
| `tools call --name <NAME> [--args-json <JSON>]` | Appeler n'importe quel outil MCP par son nom avec un objet JSON d'arguments (par défaut `{}`) |

`tools call` atteint chaque outil MCP ; il couvre donc tout ce qui n'a pas de sous-commande dédiée. Il passe par la même validation de schéma, la même politique et le même audit que tout autre appel d'outil.

```bash
sylvode projects list --format table
sylvode projects create --key API --name "Backend API"
sylvode work-items create --project <project-uuid> --title "Fix login" --priority high
sylvode work-items get API-42
sylvode comments create --work-item <work-item-uuid> --content "Fixed in commit abc123"
sylvode files upload --file ./report.pdf
sylvode operation-logs list --outcome error --limit 50
sylvode tools call --name forms.list --args-json '{"project_id":"<project-uuid>"}'
```

## Commandes Flow

Les commandes qui modifient l'état exigent un `--idempotency-key` ; répéter une commande avec la même clé rejoue le résultat d'origine au lieu de l'appliquer deux fois.

| Commande | Synopsis |
|---------|----------|
| `features flow get` | `--workspace <ID>` ; lit `flow_enabled`, `default_member_level` et `authz_epoch` |
| `features flow set` | `--workspace <ID> [--enabled <BOOL>] [--default-member-level <LEVEL>] --idempotency-key <K>` ; administrateur de l'espace de travail uniquement |
| `objects create` | `--workspace <ID> [--project <ID>] --type <TYPE> --title <TITLE> [--parent <ID>] [--embed-page <ID>] [--schema-file <FILE>] --idempotency-key <K>` ; crée une page, un navigateur ou une Collection |
| `objects get <ID>` | `[--at-seq <N>] [--render semantic-json\|markdown]` |
| `objects query` | `--workspace <ID> [--project <ID>] [--unprojected] [--type <TYPE>] [--query <Q>] [--cursor <C>] [--limit <N>]` |
| `objects history <ID>` | `[--before-seq <N>] [--limit <N>]` |
| `objects patch <ID>` | `--patch-file <FILE> [--expected-frontier <F>] --idempotency-key <K>` |
| `objects move <ID>` | `--parent <ID> [--after <ID>] [--expected-target-frontier <F>] [--confirm-self-lockout] --idempotency-key <K>` |
| `objects grants get <ID>` / `objects grants set <ID>` | `set` : `--grant <KIND:ID=LEVEL>...` `[--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects inheritance set <ID>` | `--inherit <BOOL> [--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects link <SOURCE> <TARGET>` / `objects unlink <SOURCE>` | `link` : `--kind <TYPE>` ; `unlink` : `--relation <ID>` ; les deux : `--idempotency-key <K>` |
| `objects reference <SOURCE>` / `objects unreference <SOURCE>` | `reference` : `--target-type <TYPE> --target <ID> [--display-file <FILE>]` ; `unreference` : `--reference <ID>` ; les deux : `--idempotency-key <K>` |
| `objects convert-preview <SOURCE>` | `--frontier <F> --to <TYPE> --mapping <FILE> --idempotency-key <K>` |
| `objects convert-commit` | `--preview <ID> --frontier <F> --schema-version <N> [--confirm] --idempotency-key <K>` |
| `objects convert-status <JOB>` / `objects convert-retry <JOB>` | `convert-retry` : `[--confirm] --idempotency-key <K>` |
| `objects diff <ID>` | `--from <SEQ> --to <SEQ> [--render semantic-json\|markdown]` |
| `objects relations <ID>` | `[--direction outgoing\|incoming\|both] [--kind <TYPE>] [--cursor <C>] [--limit <N>]` |
| `objects search` | `--workspace <ID> [--project <ID>] [--unprojected] --query <Q> [--type <TYPE>] [--freshness allow-stale\|require-current] [--cursor <C>] [--limit <N>]` |
| `objects export <ID>` | `--render <RENDER> [--at-seq <N>] [--wait] --idempotency-key <K>` |
| `collections describe <ID>` / `collections query <ID>` | `query` : `--query-file <FILE> [--cursor <C>]` |
| `records create` / `records patch <ID>` | `create` : `--collection <ID>` ; les deux : `--values-file <FILE> [--body <BODY>] --idempotency-key <K>` |
| `collab status` | `--workspace <ID>` ; synthèses de santé, de retard et d'intégrité de l'espace de travail |
| `collab inspect <ID>` | Métadonnées du document pour un objet ; jamais d'octets bruts |
| `collab verify <ID>` | `[--deep] [--expected-head <N>]` |
| `collab projection-lag` | `--workspace <ID> [--project <ID>] [--cursor <C>] [--limit <N>]` |
| `collab compact <ID>` / `collab rebuild-projection <ID>` | `--dry-run` ou `--execute`, `--expected-head <N> [--confirm <ID>] --idempotency-key <K>` |
| `collab export <ID>` | `--idempotency-key <K>` ; paquet d'un objet incluant son historique |
| `collab export-workspace` | `--workspace <ID> [--include-history] --idempotency-key <K>` |
| `collab import-preview` | `--workspace <ID> --package <FILE> --mapping <FILE> --idempotency-key <K>` |
| `collab import-commit` | `--workspace <ID> --import <ID> --package-hash <H> --mapping-hash <H> --conflict-policy <P> [--confirm] --idempotency-key <K>` |
| `collab import-status` | `--workspace <ID> --import <ID> [--wait]` |
| `deliveries replay` | `--workspace <ID> --mode <MODE> --from <TIME> --to <TIME> [--event-type <E>] [--subscriber <S>] --dry-run\|--execute [--confirm] --idempotency-key <K>` |

La sortie `--help` de chaque commande fait foi pour la liste de ses arguments.

## Ancienne CLI `mcp-server`

L'exécutable `mcp-server` accepte toujours les neuf commandes d'espace de travail -- avec les mêmes définitions de commandes et les mêmes gestionnaires que `sylvode`, une sortie standard identique à l'octet près et les mêmes codes de sortie -- et affiche une ligne de dépréciation sur stderr par processus :

```
warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)
```

`mcp-server serve` n'émet pas d'avertissement. Les commandes Flow n'existent que sous `sylvode`. Les anciens noms de la CLI ne seront pas supprimés avant Sylvode v2.0 ; voir [Migrer depuis OpenPR](/fr/sylvode/getting-started/installation#migrating-from-openpr).

## Exemple de script

```bash
# Machine-readable output for jq
sylvode work-items list --project <project-uuid> --state in_progress --format json

# A Flow command reports failures in its envelope and exit code
sylvode objects get <object-uuid>
echo "exit code: $?"
```

## Voir aussi

- [Serveur MCP](/fr/sylvode/mcp-server/) -- Les outils MCP appelés par les commandes d'espace de travail
- [Configuration](/fr/sylvode/configuration/) -- La section `[mcp]`
- [Référence API](/fr/sylvode/api/) -- API REST
