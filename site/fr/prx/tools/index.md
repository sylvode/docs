---
title: Apercu des outils
description: PRX fournit plus de 46 outils integres organises en 12 categories. Les outils sont des capacites que l'agent peut invoquer pendant les boucles agentiques pour interagir avec l'OS, le reseau, la memoire et les services externes.
---
# Apercu des outils

Les outils sont les capacites qu'un agent PRX peut invoquer pendant sa boucle de raisonnement. Lorsque le LLM decide qu'il doit effectuer une action -- executer une commande, lire un fichier, rechercher sur le web, stocker un souvenir -- il appelle un outil par son nom avec des arguments JSON structures. PRX execute l'outil, applique les politiques de securite et retourne le resultat au LLM pour l'etape de raisonnement suivante.

PRX est livre avec **plus de 46 outils integres** repartis en 12 categories, de l'E/S de fichiers basique a l'automatisation du navigateur, la delegation multi-agents et l'integration du protocole MCP.

## Architecture des outils

Chaque outil implemente le trait `Tool` :

```rust
#[async_trait]
pub trait Tool: Send + Sync {
    fn name(&self) -> &str;
    fn description(&self) -> &str;
    fn parameters_schema(&self) -> serde_json::Value;
    async fn execute(&self, args: serde_json::Value) -> Result<ToolResult>;
}
```

Chaque outil fournit un JSON Schema pour ses parametres, qui est envoye au LLM comme definition de fonction. Le LLM genere des appels structures, et PRX valide les arguments contre le schema avant l'execution.

## Registre d'outils : `default_tools()` vs `all_tools()`

PRX utilise un systeme de registre a deux niveaux :

### `default_tools()` -- Noyau minimal (3 outils)

L'ensemble minimal d'outils pour les agents legers ou restreints. Toujours disponible, aucune configuration supplementaire requise :

| Outil | Description |
|-------|-------------|
| `shell` | Execution de commandes shell avec isolation sandbox |
| `file_read` | Lecture du contenu des fichiers (compatible ACL) |
| `file_write` | Ecriture du contenu des fichiers |

### `all_tools()` -- Registre complet (46+ outils)

L'ensemble complet d'outils, assemble en fonction de votre configuration. Les outils sont enregistres conditionnellement selon les fonctionnalites activees :

- **Toujours enregistres** : outils de base, memoire, cron, planification, git, vision, noeuds, pushover, canvas, config proxy, schema
- **Enregistres conditionnellement** : navigateur (necessite `browser.enabled`), requetes HTTP (necessite `http_request.enabled`), recherche web (necessite `web_search.enabled`), web fetch (necessite `web_search.fetch_enabled` + `browser.allowed_domains`), MCP (necessite `mcp.enabled`), Composio (necessite une cle API), delegate/agents_list (necessite des definitions d'agents)

## Reference par categorie

### Noyau (3 outils) -- Toujours disponible

Les outils de fondation presents dans `default_tools()` et `all_tools()`.

| Outil | Description |
|-------|-------------|
| `shell` | Executer des commandes shell avec isolation sandbox configurable (Landlock/Firejail/Bubblewrap/Docker). Timeout de 60s, limite de sortie 1 Mo, environnement assaini. |
| `file_read` | Lire le contenu des fichiers avec validation de chemin. Lorsque l'ACL memoire est active, bloque l'acces aux fichiers markdown de memoire pour appliquer le controle d'acces. |
| `file_write` | Ecrire du contenu dans des fichiers. Soumis aux verifications de politique de securite. |

### Memoire (5 outils)

Operations de memoire a long terme pour stocker, recuperer et gerer les connaissances persistantes de l'agent.

| Outil | Description |
|-------|-------------|
| `memory_store` | Stocker des faits, preferences ou notes dans la memoire a long terme. Prend en charge les categories : `core` (permanent), `daily` (session), `conversation` (contexte de chat), ou personnalise. |
| `memory_forget` | Supprimer des entrees specifiques de la memoire a long terme. |
| `memory_get` | Recuperer une entree memoire specifique par cle. Compatible ACL lorsqu'active. |
| `memory_recall` | Rappeler des souvenirs par mot-cle ou similarite semantique. Desactive lorsque l'ACL memoire est activee. |
| `memory_search` | Recherche texte integral et vectorielle dans les entrees memoire. Compatible ACL lorsqu'active. |

### Cron / Planification (9 outils)

Automatisation de taches basee sur le temps et le moteur de planification Xin.

| Outil | Description |
|-------|-------------|
| `cron` | Point d'entree cron legacy -- creer ou gerer des taches planifiees. |
| `cron_add` | Ajouter une nouvelle tache cron avec expression cron, commande et description optionnelle. |
| `cron_list` | Lister toutes les taches cron enregistrees avec leurs planifications et statuts. |
| `cron_remove` | Supprimer une tache cron par ID. |
| `cron_update` | Mettre a jour la planification, la commande ou les parametres d'une tache cron existante. |
| `cron_run` | Declencher manuellement une tache cron immediatement. |
| `cron_runs` | Voir l'historique d'execution et les journaux des executions de taches cron. |
| `schedule` | Planifier une tache ponctuelle ou recurrente avec des expressions temporelles en langage naturel. |
| `xin` | Le moteur de planification Xin -- planification avancee de taches avec chaines de dependances et execution conditionnelle. |

### Navigateur / Vision (5 outils)

Automatisation web et traitement d'images. Les outils navigateur necessitent `[browser] enabled = true`.

| Outil | Description |
|-------|-------------|
| `browser` | Automatisation complete du navigateur avec backends interchangeables (agent-browser CLI, Rust natif, sidecar computer-use). Prend en charge la navigation, le remplissage de formulaires, les clics, les captures d'ecran et les actions au niveau OS. |
| `browser_open` | Ouverture simple d'URL dans le navigateur. Restreint par domaine via `browser.allowed_domains`. |
| `screenshot` | Capturer des captures d'ecran de l'ecran actuel ou de fenetres specifiques. |
| `image` | Traiter et transformer des images (redimensionner, rogner, convertir les formats). |
| `image_info` | Extraire les metadonnees et dimensions des fichiers image. |

### Reseau (4 outils)

Requetes HTTP, recherche web, extraction web et integration du protocole MCP.

| Outil | Description |
|-------|-------------|
| `http_request` | Effectuer des requetes HTTP vers des API. Refus par defaut : seuls les `allowed_domains` sont accessibles. Timeout et taille de reponse max configurables. |
| `web_search_tool` | Rechercher sur le web via DuckDuckGo (gratuit, sans cle) ou Brave Search (necessite une cle API). |
| `web_fetch` | Recuperer et extraire le contenu des pages web. Necessite `web_search.fetch_enabled` et `browser.allowed_domains` definis. |
| `mcp` | Client Model Context Protocol -- se connecter a des serveurs MCP externes (transports stdio ou HTTP) et invoquer leurs outils. Prend en charge la decouverte de `mcp.json` local au workspace. |

### Messagerie (2 outils)

Envoyer des messages via les canaux de communication.

| Outil | Description |
|-------|-------------|
| `message_send` | Envoyer un message (texte, media, voix) a tout canal et destinataire configure. Route automatiquement vers le canal actif. |
| `gateway` | Acces passerelle bas niveau pour envoyer des messages bruts via la passerelle HTTP/WebSocket Axum. |

### Sessions / Agents (8 outils)

Orchestration multi-agents : lancer des sous-agents, deleguer des taches et gerer des sessions concurrentes.

| Outil | Description |
|-------|-------------|
| `sessions_spawn` | Lancer un sous-agent asynchrone qui s'execute en arriere-plan. Retourne immediatement avec un ID d'execution ; le resultat est annonce automatiquement a la fin. Prend en charge les actions `history` et `steer`. |
| `sessions_send` | Envoyer un message a une session de sous-agent en cours d'execution. |
| `sessions_list` | Lister toutes les sessions de sous-agents actives avec leur statut. |
| `sessions_history` | Voir le journal de conversation d'une execution de sous-agent. |
| `session_status` | Verifier le statut d'une session specifique. |
| `subagents` | Gerer le pool de sous-agents -- lister, arreter ou inspecter les sous-agents. |
| `agents_list` | Lister tous les agents delegues configures avec leurs modeles et capacites. Enregistre uniquement lorsque des agents sont definis dans la configuration. |
| `delegate` | Deleguer une tache a un agent nomme avec son propre fournisseur, modele et ensemble d'outils. Prend en charge les identifiants de secours et les boucles agentiques isolees. |

### Appareils distants (2 outils)

Interagir avec les noeuds distants et les notifications push.

| Outil | Description |
|-------|-------------|
| `nodes` | Gerer et communiquer avec les noeuds PRX distants dans un deploiement distribue. |
| `pushover` | Envoyer des notifications push via le service Pushover. |

### Git (1 outil)

Operations de controle de version.

| Outil | Description |
|-------|-------------|
| `git_operations` | Effectuer des operations Git (status, diff, commit, push, pull, log, branch) sur le depot du workspace. |

### Configuration (2 outils)

Gestion de la configuration a l'execution.

| Outil | Description |
|-------|-------------|
| `config_reload` | Recharger a chaud le fichier de configuration PRX sans redemarrer le processus. |
| `proxy_config` | Voir et modifier la configuration proxy/reseau a l'execution. |

### Integration tierce (1 outil)

Connecteurs de plateformes externes.

| Outil | Description |
|-------|-------------|
| `composio` | Se connecter a plus de 250 applications et services via la plateforme Composio. Necessite une cle API Composio. |

### Rendu (2 outils)

Generation de contenu et formatage de sortie.

| Outil | Description |
|-------|-------------|
| `canvas` | Rendre du contenu structure (tableaux, graphiques, diagrammes) pour une sortie visuelle. |
| `tts` | Synthese vocale -- convertir du texte en message vocal et l'envoyer a la conversation en cours. Gere automatiquement la generation MP3, la conversion M4A et la livraison. |

### Administration (1 outil)

Schema interne et diagnostics.

| Outil | Description |
|-------|-------------|
| `schema` | Nettoyage et normalisation de JSON Schema pour la compatibilite LLM inter-fournisseurs. Resout les `$ref`, aplatit les unions, supprime les mots-cles non pris en charge. |

## Matrice complete des outils

| Outil | Categorie | Defaut | Condition |
|-------|-----------|--------|-----------|
| `shell` | Noyau | Oui | Toujours |
| `file_read` | Noyau | Oui | Toujours |
| `file_write` | Noyau | Oui | Toujours |
| `memory_store` | Memoire | -- | `all_tools()` |
| `memory_forget` | Memoire | -- | `all_tools()` |
| `memory_get` | Memoire | -- | `all_tools()` |
| `memory_recall` | Memoire | -- | `all_tools()`, desactive lorsque `memory.acl_enabled = true` |
| `memory_search` | Memoire | -- | `all_tools()` |
| `cron` | Cron | -- | `all_tools()` |
| `cron_add` | Cron | -- | `all_tools()` |
| `cron_list` | Cron | -- | `all_tools()` |
| `cron_remove` | Cron | -- | `all_tools()` |
| `cron_update` | Cron | -- | `all_tools()` |
| `cron_run` | Cron | -- | `all_tools()` |
| `cron_runs` | Cron | -- | `all_tools()` |
| `schedule` | Planification | -- | `all_tools()` |
| `xin` | Planification | -- | `all_tools()` |
| `browser` | Navigateur | -- | `browser.enabled = true` |
| `browser_open` | Navigateur | -- | `browser.enabled = true` |
| `screenshot` | Vision | -- | `all_tools()` |
| `image` | Vision | -- | `all_tools()` (implicite, via ImageTool) |
| `image_info` | Vision | -- | `all_tools()` |
| `http_request` | Reseau | -- | `http_request.enabled = true` |
| `web_search_tool` | Reseau | -- | `web_search.enabled = true` |
| `web_fetch` | Reseau | -- | `web_search.fetch_enabled = true` + `browser.allowed_domains` |
| `mcp` | Reseau | -- | `mcp.enabled = true` + serveurs definis |
| `message_send` | Messagerie | -- | Canal actif (enregistre au niveau passerelle) |
| `gateway` | Messagerie | -- | `all_tools()` |
| `sessions_spawn` | Sessions | -- | `all_tools()` |
| `sessions_send` | Sessions | -- | `all_tools()` |
| `sessions_list` | Sessions | -- | `all_tools()` |
| `sessions_history` | Sessions | -- | `all_tools()` |
| `session_status` | Sessions | -- | `all_tools()` |
| `subagents` | Sessions | -- | `all_tools()` |
| `agents_list` | Agents | -- | Sections `[agents.*]` definies |
| `delegate` | Agents | -- | Sections `[agents.*]` definies |
| `nodes` | Distant | -- | `all_tools()` |
| `pushover` | Distant | -- | `all_tools()` |
| `git_operations` | Git | -- | `all_tools()` |
| `config_reload` | Config | -- | `all_tools()` |
| `proxy_config` | Config | -- | `all_tools()` |
| `composio` | Tiers | -- | `composio.api_key` defini |
| `canvas` | Rendu | -- | `all_tools()` |
| `tts` | Rendu | -- | Canal actif (enregistre au niveau passerelle) |
| `schema` | Admin | -- | Interne (module de normalisation de schema) |

## Activer et desactiver des outils

### Outils conditionnes par fonctionnalite

De nombreux outils sont actives via leurs sections de configuration respectives. Ajoutez-les a votre `config.toml` :

```toml
# ── Browser tools ──────────────────────────────────────────────
[browser]
enabled = true
allowed_domains = ["github.com", "stackoverflow.com", "*.sylvode.org"]
backend = "agent_browser"   # "agent_browser" | "rust_native" | "computer_use"

# ── HTTP request tool ─────────────────────────────────────────
[http_request]
enabled = true
allowed_domains = ["api.github.com", "api.openai.com"]
max_response_size = 1000000  # 1MB
timeout_secs = 30

# ── Web search tool ───────────────────────────────────────────
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo" (free) or "brave" (requires API key)
# brave_api_key = "..."
max_results = 5
timeout_secs = 10

# Also enable web_fetch for page content extraction:
fetch_enabled = true
fetch_max_chars = 50000

# ── Composio integration ──────────────────────────────────────
[composio]
enabled = true
api_key = "your-composio-key"
entity_id = "default"
```

### Pipeline de politique d'outils

Pour un controle granulaire, utilisez la section `[security.tool_policy]` pour autoriser, refuser ou superviser des outils individuels ou des groupes :

```toml
[security.tool_policy]
# Default policy: "allow", "deny", or "supervised"
default = "allow"

# Group-level policies
[security.tool_policy.groups]
sessions = "allow"
automation = "allow"
hardware = "deny"

# Per-tool overrides (highest priority)
[security.tool_policy.tools]
shell = "supervised"     # Requires approval before execution
gateway = "allow"
composio = "deny"        # Disable Composio even if API key is set
```

Ordre de resolution des politiques (priorite la plus haute en premier) :
1. Politique par outil (`security.tool_policy.tools.<name>`)
2. Politique de groupe (`security.tool_policy.groups.<group>`)
3. Politique par defaut (`security.tool_policy.default`)

### Restrictions d'outils des agents delegues

Lors de la configuration d'agents delegues, vous pouvez restreindre les outils auxquels ils ont acces :

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]
```

## Integration des outils MCP

PRX implemente le client Model Context Protocol (MCP), lui permettant de se connecter a des serveurs MCP externes et d'exposer leurs outils a l'agent.

### Configuration

Definissez les serveurs MCP dans `config.toml` :

```toml
[mcp]
enabled = true

[mcp.servers.filesystem]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
transport = "stdio"

[mcp.servers.github]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
transport = "stdio"
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_..." }

[mcp.servers.remote-api]
url = "https://mcp.example.com/sse"
transport = "streamable_http"
```

### `mcp.json` local au workspace

PRX decouvre egalement les serveurs MCP depuis un fichier `mcp.json` local au workspace, suivant le meme format que VS Code et Claude Desktop :

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["./my-mcp-server/index.js"],
      "env": { "API_KEY": "..." }
    }
  }
}
```

Les commandes dans `mcp.json` sont restreintes a une liste blanche de lanceurs surs : `npx`, `node`, `python`, `python3`, `uvx`, `uv`, `deno`, `bun`, `docker`, `cargo`, `go`, `ruby`, `php`, `dotnet`, `java`.

### Decouverte dynamique d'outils

Les outils MCP sont decouverts a l'execution via la methode de protocole `tools/list`. Les outils de chaque serveur MCP sont espaces par noms et exposes au LLM comme fonctions appelables. L'outil `mcp` prend en charge un hook `refresh()` qui redecouvre les outils avant chaque tour de l'agent.

Les variables d'environnement dangereuses (`LD_PRELOAD`, `DYLD_INSERT_LIBRARIES`, `NODE_OPTIONS`, `PYTHONPATH`, etc.) sont automatiquement retirees des processus serveur MCP.

## Securite : Sandbox et ACL

### Sandbox des outils

L'outil `shell` execute les commandes a l'interieur d'un sandbox configurable. PRX prend en charge 4 backends de sandbox plus un repli no-op :

```toml
[security.sandbox]
enabled = true           # None = auto-detect, true/false = explicit
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# Custom Firejail arguments (when backend = "firejail")
firejail_args = ["--net=none", "--noroot"]
```

| Backend | Plateforme | Niveau d'isolation | Notes |
|---------|-----------|-------------------|-------|
| Landlock | Linux (kernel LSM) | Systeme de fichiers | Natif au noyau, aucune dependance supplementaire |
| Firejail | Linux | Complet (reseau, systeme de fichiers, PID) | Espace utilisateur, largement disponible |
| Bubblewrap | Linux, macOS | Base sur les namespaces | Namespaces utilisateur, leger |
| Docker | Tout | Conteneur | Isolation complete par conteneur |
| None | Tout | Couche applicative uniquement | Aucune isolation au niveau OS |

Le mode auto-detection (`backend = "auto"`) sonde les backends disponibles dans l'ordre : Landlock, Firejail, Bubblewrap, Docker, puis repli vers None avec un avertissement.

### Assainissement de l'environnement shell

L'outil `shell` ne transmet qu'une liste blanche stricte de variables d'environnement aux processus enfants : `PATH`, `HOME`, `TERM`, `LANG`, `LC_ALL`, `LC_CTYPE`, `USER`, `SHELL`, `TMPDIR`. Les cles API, tokens et secrets ne sont jamais exposes.

### ACL memoire

Lorsque `memory.acl_enabled = true`, le controle d'acces est applique sur les operations de memoire :

- `file_read` bloque l'acces aux fichiers markdown de memoire
- `memory_recall` est completement desactive (retire du registre d'outils)
- `memory_get` et `memory_search` appliquent des restrictions d'acces par principal

### Politique de securite

Chaque appel d'outil passe par la couche `SecurityPolicy` avant l'execution. Le moteur de politique peut :

- Bloquer les operations selon les regles de politique d'outils
- Exiger l'approbation du superviseur pour les outils `supervised`
- Auditer toutes les invocations d'outils
- Appliquer les limites de debit et les contraintes de ressources

```toml
[security.resources]
max_memory_mb = 512
max_cpu_percent = 80
max_open_files = 256
```

## Extension : Ecrire des outils personnalises

Pour ajouter un nouvel outil :

1. Creez un nouveau module dans `src/tools/` implementant le trait `Tool`
2. Enregistrez-le dans `all_tools_with_runtime_ext()` dans `src/tools/mod.rs`
3. Ajoutez les entrees `pub mod` et `pub use` dans `mod.rs`

Exemple :

```rust
use super::traits::{Tool, ToolResult};
use async_trait::async_trait;
use serde_json::json;

pub struct MyTool { /* ... */ }

#[async_trait]
impl Tool for MyTool {
    fn name(&self) -> &str { "my_tool" }

    fn description(&self) -> &str {
        "Does something useful."
    }

    fn parameters_schema(&self) -> serde_json::Value {
        json!({
            "type": "object",
            "properties": {
                "input": { "type": "string", "description": "The input value" }
            },
            "required": ["input"]
        })
    }

    async fn execute(&self, args: serde_json::Value) -> anyhow::Result<ToolResult> {
        let input = args["input"].as_str().unwrap_or_default();
        Ok(ToolResult {
            success: true,
            output: format!("Processed: {input}"),
            error: None,
        })
    }
}
```

Consultez `AGENTS.md` section 7.3 pour le guide complet de modification.

---

## Execution Shell {#shell}

L'outil `shell` est l'un des trois outils principaux de PRX, disponible dans les registres `default_tools()` et `all_tools()`. Il fournit l'execution de commandes au niveau du systeme d'exploitation a l'interieur d'un sandbox configurable, garantissant que les commandes initiees par l'agent s'executent sous une isolation stricte, des limites de temps et des contraintes de sortie.

Lorsque le LLM determine qu'il doit executer une commande shell -- installer un paquet, compiler du code, interroger l'etat du systeme ou executer un script -- il invoque l'outil `shell` avec la chaine de commande. PRX enveloppe l'execution dans le backend de sandbox configure, applique un delai d'attente par defaut de 60 secondes, plafonne la sortie a 1 Mo et supprime les variables d'environnement sensibles avant de lancer le processus enfant.

L'outil shell est generalement l'outil le plus puissant et le plus restreint de l'arsenal PRX. C'est la cible principale du moteur de politiques de securite, et la plupart des deploiements le marquent comme `supervised` pour exiger l'approbation humaine avant l'execution.

### Configuration

L'outil shell lui-meme n'a pas de section de configuration dediee. Son comportement est controle via le sandbox de securite et les limites de ressources :

```toml
[security.sandbox]
enabled = true
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# Custom Firejail arguments (when backend = "firejail")
firejail_args = ["--net=none", "--noroot"]

[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"

[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp"]
readonly_paths = ["/usr", "/lib"]

[security.resources]
max_memory_mb = 512
max_cpu_time_seconds = 60
max_subprocesses = 10
memory_monitoring = true
```

Pour marquer le shell comme supervise (necessitant une approbation par invocation) :

```toml
[security.tool_policy.tools]
shell = "supervised"
```

### Backends de sandbox

PRX prend en charge cinq backends de sandbox. Lorsque `backend = "auto"`, PRX sonde les backends disponibles dans l'ordre de priorite suivant et selectionne le premier trouve :

| Backend | Plateforme | Niveau d'isolation | Surcharge | Notes |
|---------|------------|-------------------|-----------|-------|
| **Landlock** | Linux (5.13+) | LSM systeme de fichiers | Minimale | Natif au noyau, pas de dependances supplementaires. Restreint les chemins du systeme de fichiers au niveau du noyau. |
| **Firejail** | Linux | Complete (reseau, systeme de fichiers, PID) | Faible | Sandbox en espace utilisateur. Prend en charge `--net=none` pour l'isolation reseau, l'espace de noms PID, le filtrage seccomp. |
| **Bubblewrap** | Linux, macOS | Base sur les espaces de noms | Faible | Utilise les espaces de noms utilisateur. Listes configurables de chemins en lecture/ecriture. |
| **Docker** | Tout | Conteneur complet | Elevee | Execute les commandes dans un conteneur jetable. Isolation maximale mais latence la plus elevee. |
| **Aucun** | Tout | Couche applicative uniquement | Aucune | Pas d'isolation au niveau du systeme. PRX applique toujours le delai d'attente et les plafonds de sortie, mais le processus a un acces complet au systeme. |

#### Landlock

Landlock est un module de securite Linux disponible dans le noyau 5.13+. Il restreint l'acces au systeme de fichiers au niveau du noyau sans necessiter de privileges root. PRX utilise Landlock pour limiter les chemins auxquels la commande shell peut lire et ecrire.

#### Firejail

Firejail fournit un sandboxing complet via les espaces de noms Linux et seccomp. Des arguments personnalises peuvent etre passes via `firejail_args` :

```toml
[security.sandbox]
backend = "firejail"
firejail_args = ["--net=none", "--noroot", "--nosound", "--no3d"]
```

#### Bubblewrap

Bubblewrap (`bwrap`) utilise les espaces de noms utilisateur pour creer des environnements sandbox minimaux. Il est plus leger que Firejail et fonctionne sur certaines configurations macOS :

```toml
[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp", "/home/user/workspace"]
readonly_paths = ["/usr", "/lib", "/bin"]
```

#### Docker

Docker fournit une isolation complete en conteneur. Chaque commande s'execute dans un conteneur neuf base sur l'image configuree :

```toml
[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"
```

### Utilisation

L'outil shell est invoque par le LLM pendant les boucles agentiques. Dans les conversations d'agent, le LLM genere un appel d'outil comme :

```json
{
  "name": "shell",
  "arguments": {
    "command": "ls -la /home/user/project"
  }
}
```

Depuis le CLI, vous pouvez observer les invocations de l'outil shell dans la sortie de l'agent. L'appel d'outil affiche la commande en cours d'execution et le backend de sandbox utilise.

#### Flux d'execution

1. Le LLM genere un appel d'outil `shell` avec un argument `command`
2. Le moteur de politiques de securite verifie si l'appel est autorise, refuse ou necessite une supervision
3. Si supervise, PRX invite l'utilisateur a approuver avant de continuer
4. Le backend de sandbox enveloppe la commande dans la couche d'isolation appropriee
5. Les variables d'environnement sont assainies (voir ci-dessous)
6. La commande s'execute avec un delai d'attente de 60 secondes
7. stdout et stderr sont captures, tronques a 1 Mo si necessaire
8. Le resultat est retourne au LLM sous forme de `ToolResult` avec un statut de succes/echec

### Parametres

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|--------|--------|-------------|
| `command` | `string` | Oui | -- | La commande shell a executer. Passee a `/bin/sh -c` (ou equivalent). |

L'outil retourne un `ToolResult` contenant :

| Champ | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` si la commande s'est terminee avec le code 0 |
| `output` | `string` | stdout et stderr combines, tronques a 1 Mo |
| `error` | `string?` | Message d'erreur si la commande a echoue ou a expire |

### Assainissement de l'environnement

L'outil shell ne transmet qu'une liste blanche stricte de variables d'environnement aux processus enfants. Cela previent la fuite accidentelle de cles API, de tokens et de secrets qui peuvent etre presents dans l'environnement du daemon.

**Variables d'environnement autorisees :**

| Variable | Objectif |
|----------|----------|
| `PATH` | Chemin de recherche des executables |
| `HOME` | Repertoire personnel de l'utilisateur |
| `TERM` | Type de terminal |
| `LANG` | Langue de la locale |
| `LC_ALL` | Surcharge de locale |
| `LC_CTYPE` | Locale du type de caractere |
| `USER` | Nom d'utilisateur courant |
| `SHELL` | Chemin du shell par defaut |
| `TMPDIR` | Repertoire temporaire |

Toutes les autres variables -- y compris `API_KEY`, `AWS_SECRET_ACCESS_KEY`, `GITHUB_TOKEN`, `OPENAI_API_KEY` et toutes les variables personnalisees -- sont supprimees de l'environnement du processus enfant. C'est une frontiere de securite codee en dur qui ne peut pas etre surchargee par la configuration.

### Limites de ressources

| Limite | Defaut | Configurable | Description |
|--------|--------|-------------|-------------|
| Delai d'attente | 60 secondes | `security.resources.max_cpu_time_seconds` | Temps d'horloge maximum par commande |
| Taille de sortie | 1 Mo | -- | Maximum stdout + stderr combines |
| Memoire | 512 Mo | `security.resources.max_memory_mb` | Utilisation memoire maximale par commande |
| Sous-processus | 10 | `security.resources.max_subprocesses` | Nombre maximum de processus enfants lances |

Lorsqu'une commande depasse le delai d'attente, PRX envoie SIGTERM suivi de SIGKILL apres un delai de grace. Le resultat de l'outil signale le depassement de delai comme une erreur.

Lorsque la sortie depasse 1 Mo, elle est tronquee et une note est ajoutee indiquant la troncature.

### Securite

- **Isolation sandbox** : Les commandes s'executent a l'interieur du backend de sandbox configure, limitant l'acces au systeme de fichiers, au reseau et aux processus
- **Assainissement de l'environnement** : Seules 9 variables d'environnement en liste blanche sont transmises aux processus enfants
- **Moteur de politiques** : Chaque invocation shell passe par le moteur de politiques de securite avant l'execution
- **Journalisation d'audit** : Toutes les commandes shell et leurs resultats sont journalises dans le journal d'audit lorsque `security.audit.enabled = true`
- **Mode supervise** : L'outil shell peut etre marque comme `supervised` dans la politique d'outils, necessitant l'approbation explicite de l'utilisateur avant chaque execution
- **Limites de ressources** : Des limites strictes sur le delai d'attente, la memoire, la taille de sortie et le nombre de sous-processus empechent l'epuisement des ressources

#### Attenuation des menaces

L'outil shell est le vecteur principal pour les attaques par injection de prompt. Si un attaquant peut influencer le raisonnement du LLM (par du contenu de document malveillant, par exemple), l'outil shell est ce qu'il utiliserait pour executer des commandes. PRX attenue cela par :

1. **Confinement sandbox** -- meme si une commande malveillante s'execute, elle fonctionne avec un acces restreint au systeme de fichiers et au reseau
2. **Suppression de l'environnement** -- les cles API et les secrets ne sont pas disponibles pour le processus enfant
3. **Mode supervision** -- un humain dans la boucle peut examiner chaque commande avant l'execution
4. **Piste d'audit** -- toutes les commandes sont journalisees pour l'examen forensique

### Voir aussi

- [Sandbox de securite](/fr/prx/security/#sandbox) -- documentation detaillee des backends de sandbox
- [Moteur de politiques](/fr/prx/security/policy-engine) -- regles de controle d'acces aux outils
- [Reference de configuration](/fr/prx/config/reference) -- champs `security.sandbox` et `security.resources`
- [Apercu des outils](/fr/prx/tools/) -- tous les 46+ outils et systeme de registre

---

## File Operations {#file-operations}

PRX fournit deux outils principaux d'operations sur les fichiers -- `file_read` et `file_write` -- that are part of the minimal `default_tools()` set. These tools sont toujours disponibles, require pas de configuration supplementaire, et form the foundation of la reponse de l'agent ability to interact avec le local filesystem.

Les deux outils sont soumis au moteur de politiques de securite. Path validation garantit l'agent ne peut que access files within allowed directories. When memory ACL est active, `file_read` additionally bloque access to memory markdown files pour empecher l'agent from bypassing access control by reading memory storage directly.

Contrairement a l'outil `shell`, les operations sur les fichiers ne lancent pas de processus externes. They sont implementes as direct Rust I/O operations within the PRX process, les rendant faster and easier to audit than equivalent shell commands like `cat` or `echo >`.

### Configuration

Les operations sur les fichiers n'ont pas de section de configuration dediee. Their behavior is controlled via le moteur de politiques de securite and memory ACL settings:

```toml
# Memory ACL affects file_read behavior
[memory]
acl_enabled = false    # When true, file_read blocks access to memory files

# Security policy can restrict file access paths
[security.tool_policy.tools]
file_read = "allow"    # "allow" | "deny" | "supervised"
file_write = "allow"

# Path-based policy rules
[[security.policy.rules]]
name = "allow-workspace-read"
action = "allow"
tools = ["file_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "allow-workspace-write"
action = "allow"
tools = ["file_write"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-paths"
action = "deny"
tools = ["file_read", "file_write"]
paths = ["/etc/shadow", "/root/**", "**/.ssh/**", "**/.env"]
```

### Utilisation

#### file_read

The `file_read` tool reads file contents and retourne lem comme un string. It est le principal way l'agent inspects files during its reasoning loop.

```json
{
  "name": "file_read",
  "arguments": {
    "path": "/home/user/project/src/main.rs"
  }
}
```

L'agent typically uses `file_read` to:

- Inspect source code before making modifications
- Read fichier de configurations to understand system state
- Check log files for error messages
- Review documentation or README files

#### file_write

The `file_write` tool writes content vers un file, creating it if it ne fait pas exist or overwriting its contents if it does.

```json
{
  "name": "file_write",
  "arguments": {
    "path": "/home/user/project/src/config.toml",
    "content": "[server]\nport = 8080\nhost = \"0.0.0.0\"\n"
  }
}
```

L'agent typically uses `file_write` to:

- Create new source files or fichier de configurations
- Modify existing files (after reading them with `file_read`)
- Write generated reports or summaries
- Save processed data to disk

### Parametres

#### file_read Parameters

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `path` | `string` | Oui | -- | Absolute or relative path to le fichier to read |

**Retours:**

| Champ | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` if le fichier was read successfully |
| `output` | `string` | Le fichier contents comme un UTF-8 string |
| `error` | `string?` | Error message si le read failed (file not found, permission denied, ACL blocked, etc.) |

#### file_write Parameters

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `path` | `string` | Oui | -- | Absolute or relative path to le fichier to write |
| `content` | `string` | Oui | -- | The content to write to le fichier |

**Retours:**

| Champ | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` if le fichier was written successfully |
| `output` | `string` | Confirmation message (e.g., "File written: /path/to/file") |
| `error` | `string?` | Error message si le write failed (permission denied, path blocked, etc.) |

### Path Validation

Les deux outils perform path validation before executing the I/O operation:

1. **Path normalization** -- relative paths sont resolus against the current working directory. Symlinks sont resolus to detect path traversal.
2. **Policy check** -- le chemin resolu est verifie par rapport a the politique de securite rules. Si aucun rule explicitly permet au path and la valeur par defaut action is `deny`, the operation est bloque.
3. **Special path blocking** -- certain paths are always blocked independamment de policy:
   - `/proc/`, `/sys/` (Linux kernel interfaces)
   - Device files in `/dev/` (except `/dev/null`, `/dev/urandom`)
   - Memory storage files when `memory.acl_enabled = true`

#### Path Traversal Prevention

L'outil resout les liens symboliques et normalise `..` composants avant de verifier les politiques. Cela empeche un attaquant from using symlinks or relative path tricks to escape allowed directories:

```
# These are all resolved and checked:
/home/user/workspace/../../../etc/passwd  →  /etc/passwd  →  DENIED
/home/user/workspace/link-to-etc          →  /etc/        →  DENIED (if symlink)
```

### Memory ACL Enforcement

When `memory.acl_enabled = true` dans la configuration, the `file_read` tool applique additional restrictions:

- **Memory files blocked**: `file_read` refuses to read markdown files stocke dans the memory directory (typically `~/.local/share/prx/memory/`). Cela empeche l'agent from bypassing memory access control by reading the raw storage files.
- **Memory recall disabled**: L'outil `memory_recall` est entierement retire du registre d'outils when ACL est active.
- **Targeted access only**: L'agent must use `memory_get` or `memory_search` with proper ACL checks to access memory content.

```toml
[memory]
acl_enabled = true    # Activates file_read restrictions on memory paths
```

This separation garantit that meme si l'agent knows the physical location of memory files, it ne peut pas read them outside the controlled memory API.

### Securite

#### Moteur de politiques Integration

Every `file_read` and `file_write` call passes via le moteur de politiques de securite avant l'execution. The moteur de politiques evaluates rules in order:

1. Per-tool policy (`security.tool_policy.tools.file_read`)
2. Path-based rules (`security.policy.rules` with matching `paths` patterns)
3. Defaut action (`security.policy.default_action`)

#### Journalisation d'audit

When journalisation d'audit est active, every file operation est enregistre with:

- Timestamp
- Tool name (`file_read` or `file_write`)
- Resolved file path
- Success/failure status
- Error reason (if denied or failed)

```toml
[security.audit]
enabled = true
log_path = "audit.log"
```

#### Sensitive File Protection

La valeur par defaut politique de securite bloque access to common sensitive paths:

- SSH keys (`~/.ssh/`)
- Environment files (`.env`, `.env.local`)
- Git credentials (`.git-credentials`)
- Shell history (`.bash_history`, `.zsh_history`)
- System password files (`/etc/shadow`)

These defaults peut etre overridden with explicit allow rules, mais this is strongly discouraged in production.

#### Binary File Handling

The `file_read` tool reads files as UTF-8 strings. Binary files will produce garbled output ou encoding errors. L'agent is expected to use the `shell` tool avec unppropriate commands (e.g., `xxd`, `file`, `hexdump`) for binary file inspection.

### Voir aussi

- [Shell Execution](#shell) -- command execution tool (alternative for binary files)
- [Memory Tools](#memory) -- controlled memory access with ACL
- [Moteur de politiques](/fr/prx/security/policy-engine) -- path-based access control rules
- [Configuration Reference](/fr/prx/config/reference) -- memory and security settings
- [Tools Overview](/fr/prx/tools/) -- tous les outils et systeme de registre

---

## Git Operations {#git}

L'outil `git_operations` fournit aux agents PRX des capacites de controle de version via une interface unifiee. Rather than requiring l'agent to invoke `git` commands via le shell tool (which est soumis a sandbox restrictions), `git_operations` offers a structured, safe API pour le most common Git workflows: checking status, viewing diffs, creating commits, pushing, pulling, viewing history, and managing branches.

L'outil opere sur le depot de l'espace de travail, which is generalement the project directory where l'agent is working. It est enregistre dans le registre `all_tools()` et est toujours disponible when l'agent runs avec le full tool set.

By providing Git comme un first-class tool plutot que a shell command, PRX can apply fine-grained security policies, validate arguments, and produce structured output that le LLM can parse reliably.

### Configuration

L'outil `git_operations` n'a pas de section de configuration dediee. Son comportement est controle par the espace de travail path and the politique de securite:

```toml
# Tool policy for git operations
[security.tool_policy.tools]
git_operations = "allow"    # "allow" | "deny" | "supervised"
```

Le depot de l'espace de travail est determine par le repertoire de travail courant of l'session d'agent. If l'agent is launched from within a Git repository, that repository is used. Otherwise, l'outil retours an error indicating no repository is found.

### Utilisation

The `git_operations` tool accepts an `operation` parameter that specifies the Git action to perform:

#### status

Check the current repository status (staged, unstaged, untracked files):

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "status"
  }
}
```

Retours structured output showing:
- Current branch name
- Files staged for commit
- Modified but unstaged files
- Untracked files
- Upstream tracking status

#### diff

View changes in the working tree or between commits:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff",
    "args": ["--staged"]
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff",
    "args": ["HEAD~3..HEAD"]
  }
}
```

#### commit

Create a commit avec un message:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "commit",
    "message": "fix: resolve race condition in session cleanup"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "commit",
    "message": "feat: add web search provider selection",
    "args": ["--all"]
  }
}
```

#### push

Push commits vers le remote repository:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "push"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "push",
    "args": ["origin", "feature/web-search"]
  }
}
```

#### pull

Pull changes depuis le remote repository:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "pull"
  }
}
```

#### log

View commit history:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "log",
    "args": ["--oneline", "-20"]
  }
}
```

#### branch

List, create, or switch branches:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "branch"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "branch",
    "args": ["feature/new-tool"]
  }
}
```

### Parametres

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `operation` | `string` | Oui | -- | Git operation: `"status"`, `"diff"`, `"commit"`, `"push"`, `"pull"`, `"log"`, `"branch"` |
| `message` | `string` | Conditional | -- | Commit message (required for `"commit"` operation) |
| `args` | `array` | Non | `[]` | Additional arguments passed vers le Git command |

**Retours:**

| Champ | Type | Description |
|-------|------|-------------|
| `success` | `bool` | `true` si le Git operation completed successfully |
| `output` | `string` | Git command output (status text, diff content, log entries, etc.) |
| `error` | `string?` | Error message si le operation failed |

### Common Workflows

#### Feature Branch Workflow

A typical agent-driven feature branch workflow:

```
1. [git_operations] operation="branch", args=["feature/add-search"]
2. [file_write] write new files
3. [git_operations] operation="status"  -- verify changes
4. [git_operations] operation="diff"    -- review changes
5. [git_operations] operation="commit", message="feat: add search functionality", args=["--all"]
6. [git_operations] operation="push", args=["-u", "origin", "feature/add-search"]
```

#### Code Review Preparation

Inspect changes before committing:

```
1. [git_operations] operation="status"
2. [git_operations] operation="diff", args=["--staged"]
3. [git_operations] operation="log", args=["--oneline", "-5"]
4. Agent reviews the diff and suggests improvements
```

#### Conflict Resolution

Check for and resolve merge conflicts:

```
1. [git_operations] operation="pull"
2. If conflicts: [git_operations] operation="status"
3. [file_read] read conflicted files
4. [file_write] resolve conflicts
5. [git_operations] operation="commit", message="merge: resolve conflicts in config.toml"
```

### Securite

#### Compared to Shell

Using `git_operations` au lieu de running `git` via le `shell` tool provides several security advantages:

- **Argument validation**: Parameters are valide avant l'execution, preventing injection attacks
- **Structured output**: Results are parsed and retournes in a predictable format
- **Non shell expansion**: Arguments sont transmis directly to Git without shell interpretation
- **Fine-grained policy**: `git_operations` peut etre allowed tandis que `shell` is denied or supervised

#### Destructive Operation Protection

L'outil includes safeguards against common destructive operations:

- **Force push**: `--force` and `--force-with-lease` arguments sont journalises avec des avertissements
- **Branch deletion**: `-D` (force delete) operations are flagged in the journal d'audit
- **Reset operations**: Hard resets are pas directement expose through l'outil

For maximum safety, mark `git_operations` as supervised:

```toml
[security.tool_policy.tools]
git_operations = "supervised"
```

#### Credential Handling

The `git_operations` tool uses le systeme's Git credential storage (credential helper, SSH keys, etc.). It ne fait pas expose or log credentials. Remote operations (push, pull) rely sur le pre-configured Git credentials on l'hote.

#### Journalisation d'audit

All Git operations sont enregistres dans le journal d'audit lorsqu'active:

- Operation type (status, commit, push, etc.)
- Arguments
- Success/failure status
- Commit SHA (for commit operations)

### Voir aussi

- [Shell Execution](#shell) -- alternative for advanced Git commands
- [File Operations](#file-operations) -- read/write files in the repository
- [Sessions & Agents](#sessions) -- delegate Git tasks to specialized agents
- [Moteur de politiques](/fr/prx/security/policy-engine) -- access control for Git operations
- [Tools Overview](/fr/prx/tools/) -- tous les outils et systeme de registre

---

## Memory Tools {#memory}

PRX fournit cinq outils de memoire qui donnent aux agents la capacite de persister les connaissances entre les conversations, recall relevant context, et manage their long-term memory store. These tools bridge the gap between ephemeral LLM context windows et persistent agent knowledge.

Le systeme de memoire prend en charge trois categories integrees -- `core` (faits permanents), `daily` (notes de portee session), and `conversation` (chat context) -- plus custom user-defined categories. Chaque outil is ACL-aware: when memory access control est active, operations are restricted based on per-principal access rules.

Les outils memoire sont enregistres dans le `all_tools()` registry and sont toujours disponibles lorsque l'agent est en cours d'execution avec le full tool set. They work avec unny of the five memory storage backends (Markdown, SQLite, PostgreSQL, Embeddings, or in-memory).

### Configuration

Les outils memoire sont configures via le `[memory]` section:

```toml
[memory]
backend = "sqlite"              # "markdown" | "sqlite" | "postgres" | "embeddings" | "memory"
auto_save = true                # Auto-save conversation input to memory
acl_enabled = false             # Enable access control lists
max_recall_items = 20           # Maximum items returned by recall/search
recall_relevance_threshold = 0.3  # Minimum relevance score for recall

# Optional: Embedding-based semantic search
embedding_provider = "openai"
embedding_model = "text-embedding-3-small"
embedding_dimensions = 1536
vector_weight = 0.7             # Weight for vector similarity in hybrid search
keyword_weight = 0.3            # Weight for BM25 keyword search
min_relevance_score = 0.4       # Minimum score to include in results

# Memory hygiene (automatic cleanup)
hygiene_enabled = true
archive_after_days = 7
purge_after_days = 30
conversation_retention_days = 3
daily_retention_days = 7
```

### Reference des outils

#### memory_store

Stores a fact, preference, note, or piece of knowledge in long-term memory.

```json
{
  "name": "memory_store",
  "arguments": {
    "key": "user_timezone",
    "value": "The user is located in UTC+8 (Asia/Shanghai)",
    "category": "core"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `key` | `string` | Oui | -- | Unique identifier for this memory entry |
| `value` | `string` | Oui | -- | The content to store |
| `category` | `string` | Non | `"core"` | Category: `"core"`, `"daily"`, `"conversation"`, or custom |

**Categories:**

| Category | Retention | Objectif |
|----------|-----------|---------|
| `core` | Permanent (until explicitly forgotten) | Fundamental facts, user preferences, system configuration |
| `daily` | Session-scoped, archived after `archive_after_days` | Today's tasks, context, session notes |
| `conversation` | Short-lived, pruned after `conversation_retention_days` | Current chat context, references |
| Custom | Follows `daily` retention rules | User-defined categories for domain-specific knowledge |

#### memory_forget

Removes a specific entry from long-term memory by key.

```json
{
  "name": "memory_forget",
  "arguments": {
    "key": "user_timezone"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `key` | `string` | Oui | -- | La cle of the memory entry to remove |

#### memory_get

Retrieves a specific memory entry by its exact key. ACL-aware lorsqu'active.

```json
{
  "name": "memory_get",
  "arguments": {
    "key": "user_timezone"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `key` | `string` | Oui | -- | The exact key to look up |

Retourne la valeur stockee si trouvee, ou une erreur si la cle n'existe pas ou si l'acces est refuse par les ACL.

#### memory_recall

Recalls memories by keyword ou semantic similarity. Retourne le most relevant entries matching the query. Cet outil is **completely disabled** when `memory.acl_enabled = true` -- it is removed from le registre d'outils.

```json
{
  "name": "memory_recall",
  "arguments": {
    "query": "user preferences about coding style"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `query` | `string` | Oui | -- | The search query (keywords or natural language) |
| `max_results` | `integer` | Non | `20` | Maximum number of entries to retour |

#### memory_search

Full-text and vector search pour tous les memory entries. Unlike `memory_recall`, cet outil remains available when ACL est active, but it applique per-principal access restrictions on le resultats.

```json
{
  "name": "memory_search",
  "arguments": {
    "query": "project deadlines",
    "category": "daily",
    "max_results": 10
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `query` | `string` | Oui | -- | The search query |
| `category` | `string` | Non | -- | Filter results vers un specific category |
| `max_results` | `integer` | Non | `20` | Maximum number of entries to retour |

When embedding search is configured, `memory_search` performs hybrid search combining:

- **Vector similarity** (weighted by `vector_weight`) -- semantic matching via embeddings
- **BM25 keyword search** (weighted by `keyword_weight`) -- traditional full-text matching

Les resultats en dessous de `min_relevance_score` sont filtres out.

### Utilisation

#### Typical Memory Workflow

During a conversation, l'agent uses memory tools in a natural cycle:

1. **Recall at start**: Before responding, le systeme recalls relevant memories to inject context
2. **Store during conversation**: When l'utilisateur shares important information, l'agent stocke it
3. **Search on demand**: When l'agent needs specific past knowledge, it recherche memory
4. **Forget on request**: When l'utilisateur asks to remove information, l'agent forgets it

#### CLI Interaction

Memory state peut etre inspected from la commande line:

```bash
# View memory statistics
prx memory stats

# List all memory entries in a category
prx memory list --category core

# Search memory from CLI
prx memory search "project deadlines"

# Export memory to a file
prx memory export --format json > memories.json
```

#### Agent Usage Example

In a multi-tour conversation:

```
User: I prefer 4-space indentation in all my code.
Agent: [calls memory_store with key="code_style_indent", value="User prefers 4-space indentation", category="core"]
       Got it, I'll remember that you prefer 4-space indentation.

User: What are my coding preferences?
Agent: [calls memory_search with query="coding preferences"]
       Based on what I remember, you prefer 4-space indentation in all your code.
```

### Securite

#### ACL Enforcement

When `memory.acl_enabled = true`, the systeme de memoire applique access control:

| Tool | ACL Behavior |
|------|-------------|
| `memory_store` | Stores entries avec le current principal's ownership |
| `memory_forget` | Only allows forgetting entries owned par le current principal |
| `memory_get` | Only retours entries the current principal hcomme unccess to |
| `memory_recall` | **Completely disabled** (removed from registre d'outils) |
| `memory_search` | Retours only entries the current principal hcomme unccess to |

The `memory_recall` tool est desactive under ACL because its broad keyword matching could leak information across principal boundaries. The more targeted `memory_get` et `memory_search` tools enforce per-entry access checks.

#### file_read Interaction

When ACL est active, the `file_read` tool egalement bloque access to memory storage files (markdown files in the memory directory). Cela empeche l'agent from bypassing ACL by reading raw memory files from disk.

#### Sensitive Data Handling

Memory entries may contain sensitive user information. Consider these practices:

- Use `core` category sparingly for truly permanent knowledge
- Enable `hygiene_enabled` to automatically prune old entries
- Enable `acl_enabled` in multi-user deployments
- Review memory contents periodically via `prx memory list`
- Use `memory_forget` to remove sensitive entries when no longer needed

#### Audit Trail

All memory operations sont enregistres dans le journal d'audit when `security.audit.enabled = true`, incluant l'outil name, key, category, and success/failure status.

### Voir aussi

- [Memory System](/fr/prx/memory/) -- architecture and storage backends
- [Markdown Backend](/fr/prx/memory/#markdown) -- file-based memory storage
- [SQLite Backend](/fr/prx/memory/#sqlite) -- local database storage
- [PostgreSQL Backend](/fr/prx/memory/#postgres) -- remote database storage
- [Embeddings](/fr/prx/memory/retrieval#embeddings) -- vector search configuration
- [Memory Hygiene](/fr/prx/memory/retrieval#hygiene) -- automatic cleanup and archival
- [File Operations](#file-operations) -- ACL interaction with file_read
- [Tools Overview](/fr/prx/tools/) -- tous les outils et systeme de registre

---

## Sessions & Agents {#sessions}

PRX fournit huit outils pour l'orchestration multi-agents, permettant a un agent parent de lancer child agents, delegate tasks to specialized agents, et manage concurrent sessions. This is the foundation of PRX's parallel task decomposition architecture, where complex tasks are broken into subtasks gere par independent agent instances.

The sessions tools (`sessions_spawn`, `sessions_send`, `sessions_list`, `sessions_history`, `session_status`, `subagents`) manage the lifecycle of sub-session d'agents. L'agent delegation tools (`delegate`, `agents_list`) enable task routing to named agents with their own fournisseur, model, et tool configuration.

Sessions tools sont enregistres dans le `all_tools()` registry and sont toujours disponibles. The `delegate` and `agents_list` tools are conditionally registered only when agent definitions exist dans la configuration.

### Configuration

#### Sub-agent Concurrency

```toml
[agent.subagents]
max_concurrent = 4          # Maximum simultaneous sub-agents
max_depth = 3               # Maximum nesting depth (sub-agents spawning sub-agents)
max_total_spawns = 20       # Total spawn budget per root session
child_timeout_secs = 300    # Timeout for individual child execution
```

#### Delegate Agent Definitions

Named agents sont definis under `[agents.*]` sections:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant. Find accurate, up-to-date information."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]

[agents.coder]
provider = "openai"
model = "gpt-4o"
system_prompt = "You are a code generation specialist. Write clean, well-tested code."
agentic = true
max_iterations = 15
allowed_tools = ["shell", "file_read", "file_write", "git_operations"]

[agents.reviewer]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a code reviewer. Focus on correctness, security, and style."
agentic = true
max_iterations = 5
allowed_tools = ["file_read", "shell"]
```

### Reference des outils

#### sessions_spawn

Spawns an asynchronous sub-agent qui s'execute in the background. Retours immediately avec un run ID. The parent est automatiquement notified lorsque le child completes.

```json
{
  "name": "sessions_spawn",
  "arguments": {
    "task": "Research the latest Rust async runtime benchmarks and summarize the findings.",
    "action": "spawn"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `task` | `string` | Oui | -- | Task description / system prompt pour le sub-agent |
| `action` | `string` | Non | `"spawn"` | Action: `"spawn"`, `"history"` (view log), or `"steer"` (redirect) |
| `allowed_tools` | `array` | Non | Parent's tools | Subset of tools the sub-agent can access |

#### sessions_send

Sends a message vers un running sub-session d'agent, enabling interactive communication between parent and child.

```json
{
  "name": "sessions_send",
  "arguments": {
    "session_id": "run_abc123",
    "message": "Focus on performance comparisons, not API differences."
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `session_id` | `string` | Oui | -- | The run ID of the target sub-agent |
| `message` | `string` | Oui | -- | Message to send vers le sub-agent |

#### sessions_list

Lists tous les actifs sub-session d'agents with their status, task description, and elapsed time.

```json
{
  "name": "sessions_list",
  "arguments": {}
}
```

Non parameters required. Retours a list of active sessions.

#### sessions_history

Views the conversation log of a sub-agent run, incluant all appels d'outils and LLM responses.

```json
{
  "name": "sessions_history",
  "arguments": {
    "session_id": "run_abc123"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `session_id` | `string` | Oui | -- | The run ID pour recuperer history for |

#### session_status

Checks the status of a specific session (running, completed, failed, timed out).

```json
{
  "name": "session_status",
  "arguments": {
    "session_id": "run_abc123"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `session_id` | `string` | Oui | -- | The run ID pour verifier |

#### subagents

Manages the sub-agent pool -- list, stop, or inspect running sub-agents.

```json
{
  "name": "subagents",
  "arguments": {
    "action": "list"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Oui | -- | Action: `"list"`, `"stop"`, `"inspect"` |
| `session_id` | `string` | Conditional | -- | Requis for `"stop"` and `"inspect"` actions |

#### agents_list

Lists tous les configures delegate agents with their models, capabilities, and allowed tools. Only registered when `[agents.*]` sections sont definis.

```json
{
  "name": "agents_list",
  "arguments": {}
}
```

Non parameters required. Retours agent definitions from la configuration.

#### delegate

Delegates a task vers un named agent with its own fournisseur, model, and tool set. The delegate agent runs an isolated agentic loop and retours le resultat.

```json
{
  "name": "delegate",
  "arguments": {
    "agent": "researcher",
    "task": "Find the top 5 Rust web frameworks by GitHub stars in 2026."
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `agent` | `string` | Oui | -- | Name of the configured agent (from `[agents.*]`) |
| `task` | `string` | Oui | -- | Task description pour le delegate agent |

### Utilisation Patterns

#### Parallel Research

Spawn multiple sub-agents to research different topics simultaneously:

```
Parent: I need a comparison of 3 database engines for our project.

  [sessions_spawn] task="Research PostgreSQL strengths, weaknesses, and use cases"
  [sessions_spawn] task="Research SQLite strengths, weaknesses, and use cases"
  [sessions_spawn] task="Research DuckDB strengths, weaknesses, and use cases"

  [waits for all three to complete]
  [synthesizes results into a comparison table]
```

#### Delegated Code Review

Use specialized delegate agents for specific tasks:

```
Parent: Review this pull request for security issues.

  [delegate] agent="reviewer", task="Review the diff in /tmp/pr-42.patch for security vulnerabilities"

  [reviewer agent runs with file_read and shell tools]
  [returns detailed security review]
```

#### Hierarchical Task Decomposition

Sub-agents can spawn their own sub-agents (jusqu'a `max_depth`):

```
Parent Agent
  ├── Research Agent
  │     ├── Web Search Sub-agent
  │     └── Document Analysis Sub-agent
  ├── Code Generation Agent
  └── Testing Agent
```

### Securite

#### Depth and Concurrency Limites

PRX applique hard limits on sub-agent lancement de pour empecher epuisement des ressources:

- **max_concurrent**: Limites simultaneous running sub-agents (par defaut : 4)
- **max_depth**: Limites nesting depth (par defaut : 3). At maximum depth, the `sessions_spawn` tool is removed depuis le child's available tools.
- **max_total_lance**: Limites the total number of lance per root session (par defaut : 20)
- **child_timeout_secs**: Kills sub-agents that exceed the timeout (par defaut : 300 seconds)

#### Tool Restrictions

Sub-agents inherit the parent's sandbox policy but can have a restricted tool set:

```json
{
  "name": "sessions_spawn",
  "arguments": {
    "task": "Search the web for information",
    "allowed_tools": ["web_search_tool", "web_fetch"]
  }
}
```

Delegate agents have their tools explicitly defini dans la configuration. They ne peut pcomme unccess tools outside their `allowed_tools` list.

#### Credential Isolation

Delegate agents can use different fournisseurs and API keys depuis le parent:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
# Uses the provider's configured API key
```

This allows routing tasks to different LLM fournisseurs based sur le task requirements, with each fournisseur's credentials isolated.

#### Moteur de politiques

Session and agent tools sont gouvernes par le moteur de politiques:

```toml
[security.tool_policy.groups]
sessions = "allow"

[security.tool_policy.tools]
delegate = "supervised"    # Require approval for delegation
```

### Voir aussi

- [Sub-agents](/fr/prx/agent/runtime#subagents) -- sub-agent architecture and lancement de model
- [Agent Runtime](/fr/prx/agent/runtime) -- execution de l'agent architecture
- [Agent Loop](/fr/prx/agent/runtime#loop) -- core execution cycle
- [Session Worker](/fr/prx/agent/runtime#session-worker) -- process isolation for sessions
- [Configuration Reference](/fr/prx/config/reference) -- agent and subagent settings
- [Tools Overview](/fr/prx/tools/) -- tous les outils et systeme de registre

---

## Cron Tools {#cron-tools}

PRX fournit neuf outils pour l'automatisation de taches basees sur le temps, couvrant la cron job management and the advanced Xin scheduling engine. These tools let l'agent create scheduled tasks, inspect job history, trigger manual runs, and orchestrate background operations on recurring schedules.

Les outils cron sont divises en deux systemes: le **sous-systeme cron** pour les taches planifiees standard utilisant des expressions cron, and the **Xin engine** for advanced task scheduling with dependency chains, conditional execution, and integration avec le self-evolution pipeline.

Toutes les taches cron et les outils de planification sont enregistres dans le `all_tools()` registry and sont disponibles lorsqu'ever le daemon is running.

### Configuration

#### Cron System

```toml
[cron]
enabled = true
timezone = "UTC"           # Timezone for cron expressions

# Define built-in scheduled tasks
[[cron.tasks]]
name = "daily-report"
schedule = "0 9 * * *"     # Every day at 09:00 UTC
action = "agent"
prompt = "Generate a daily summary report and send it to the user."

[[cron.tasks]]
name = "memory-cleanup"
schedule = "0 3 * * *"     # Every day at 03:00 UTC
action = "agent"
prompt = "Run memory hygiene: archive old daily entries and compact core memories."

[[cron.tasks]]
name = "repo-check"
schedule = "*/30 * * * *"  # Every 30 minutes
action = "shell"
command = "cd /home/user/project && git fetch --all"
```

#### Xin Engine

```toml
[xin]
enabled = true
interval_minutes = 5            # Tick interval in minutes (minimum 1)
max_concurrent = 4              # Maximum concurrent task executions per tick
max_tasks = 128                 # Maximum total tasks in the store
stale_timeout_minutes = 60      # Minutes before a running task is marked stale
builtin_tasks = true            # Auto-register built-in system tasks
evolution_integration = false   # Let Xin manage evolution/fitness scheduling
```

### Reference des outils

#### cron_add

Adds un nouveau cron job avec un cron expression, command or prompt, and optional description.

```json
{
  "name": "cron_add",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 2 * * *",
    "action": "shell",
    "command": "tar czf /tmp/workspace-$(date +%Y%m%d).tar.gz /home/user/workspace",
    "description": "Daily workspace backup at 2 AM"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Oui | -- | Unique name pour le cron job |
| `schedule` | `string` | Oui | -- | Cron expression (5-field: minute hour day month weekday) |
| `action` | `string` | Oui | -- | Action type: `"shell"` (run command) or `"agent"` (run agent prompt) |
| `command` | `string` | Conditional | -- | Shell command (required when `action = "shell"`) |
| `prompt` | `string` | Conditional | -- | Agent prompt (required when `action = "agent"`) |
| `description` | `string` | Non | -- | Human-readable description |

#### cron_list

Lists all registered cron jobs with their schedules, status, and next run time.

```json
{
  "name": "cron_list",
  "arguments": {}
}
```

Non parameters required. Retours a table of all cron jobs.

#### cron_remove

Removes a cron job by its name or ID.

```json
{
  "name": "cron_remove",
  "arguments": {
    "name": "backup-workspace"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Oui | -- | Name or ID of the cron job to remove |

#### cron_update

Updates an existing cron job's schedule, command, or settings.

```json
{
  "name": "cron_update",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 4 * * *",
    "description": "Daily workspace backup at 4 AM (shifted)"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Oui | -- | Name of the cron job to update |
| `schedule` | `string` | Non | -- | New cron expression |
| `command` | `string` | Non | -- | New shell command |
| `prompt` | `string` | Non | -- | New agent prompt |
| `description` | `string` | Non | -- | New description |

#### cron_run

Manually triggers a cron job immediately, outside its normal schedule.

```json
{
  "name": "cron_run",
  "arguments": {
    "name": "daily-report"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Oui | -- | Name of the cron job to trigger |

#### cron_runs

Affiche l'historique d'execution et les journaux des executions de taches cron. Affiche les executions passees avec horodatages, statut et sortie.

```json
{
  "name": "cron_runs",
  "arguments": {
    "name": "daily-report",
    "limit": 10
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `name` | `string` | Non | -- | Filter by job name. If omitted, shows all recent runs. |
| `limit` | `integer` | Non | `20` | Maximum number of history entries to retour |

#### schedule

Planifie une tache ponctuelle ou recurrente avec des expressions temporelles en langage naturel. C'est un outil de niveau superieul interface than raw cron expressions.

```json
{
  "name": "schedule",
  "arguments": {
    "when": "in 30 minutes",
    "action": "agent",
    "prompt": "Check if the deployment completed and report the status."
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `when` | `string` | Oui | -- | Natural language time expression (e.g., `"in 30 minutes"`, `"tomorrow at 9am"`, `"every Monday at 10:00"`) |
| `action` | `string` | Oui | -- | Action type: `"shell"` or `"agent"` |
| `command` | `string` | Conditional | -- | Shell command (for `"shell"` action) |
| `prompt` | `string` | Conditional | -- | Agent prompt (for `"agent"` action) |

#### cron (Legacy)

Legacy cron entry point for backward compatibility. Routes vers le appropriate cron tool based sur le action argument.

```json
{
  "name": "cron",
  "arguments": {
    "action": "list"
  }
}
```

#### xin

The Xin scheduling engine for advanced task automation with dependency chains and conditional execution.

```json
{
  "name": "xin",
  "arguments": {
    "action": "status"
  }
}
```

| Parametre | Type | Requis | Defaut | Description |
|-----------|------|----------|---------|-------------|
| `action` | `string` | Oui | -- | Action: `"status"`, `"tasks"`, `"run"`, `"pause"`, `"resume"` |

### Cron Expression Format

PRX utilise standard 5-field cron expressions:

```
┌───────────── minute (0-59)
│ ┌───────────── hour (0-23)
│ │ ┌───────────── day of month (1-31)
│ │ │ ┌───────────── month (1-12)
│ │ │ │ ┌───────────── day of week (0-7, 0 and 7 = Sunday)
│ │ │ │ │
* * * * *
```

**Examples:**

| Expression | Description |
|-----------|-------------|
| `0 9 * * *` | Every day at 9:00 AM |
| `*/15 * * * *` | Every 15 minutes |
| `0 9 * * 1-5` | Weekdays at 9:00 AM |
| `0 0 1 * *` | First day of every month at midnight |
| `30 8,12,18 * * *` | At 8:30, 12:30, and 18:30 daily |

### Xin Engine

The Xin engine is an advanced task scheduler that goes beyond simple cron timing:

- **Dependency chains**: Tasks can depend sur le successful completion of other tasks
- **Conditional execution**: Tasks run only when specified conditions are met
- **Built-in tasks**: System maintenance tasks (heartbeat, memory hygiene, log rotation) are auto-registered when `builtin_tasks = true`
- **Evolution integration**: When `evolution_integration = true`, Xin manages the self-evolution and fitness check schedule
- **Stale detection**: Tasks running longer than `stale_timeout_minutes` are marked as stale and peut etre cleaned up
- **Concurrent execution**: Multiple tasks can run in parallel, limited by `max_concurrent`

### Utilisation

#### CLI Cron Management

```bash
# List all cron jobs
prx cron list

# Add a new cron job
prx cron add --name "check-updates" --schedule "0 */6 * * *" --action agent --prompt "Check for package updates"

# Manually trigger a job
prx cron run daily-report

# View run history
prx cron runs --name daily-report --limit 5

# Remove a job
prx cron remove check-updates
```

#### Xin Status

```bash
# Check Xin engine status
prx xin status

# List all Xin tasks
prx xin tasks
```

### Securite

#### Shell Command Sandboxing

Cron jobs with `action = "shell"` execute via le same sandbox comme le `shell` tool. The configured sandbox backend (Landlock, Firejail, Bubblewrap, Docker) applies to scheduled commands.

#### Agent Prompt Safety

Cron jobs with `action = "agent"` spawn un nouveau session d'agent avec le configured prompt. L'session d'agent herite de le daemon's security policies, tool restrictions, and resource limits.

#### Moteur de politiques

Les outils cron sont gouvernes par le moteur de politiques de securite:

```toml
[security.tool_policy.groups]
automation = "allow"

[security.tool_policy.tools]
cron_add = "supervised"    # Require approval to add new jobs
cron_remove = "supervised" # Require approval to remove jobs
cron_run = "allow"         # Allow manual triggers
```

#### Journalisation d'audit

Toutes les taches cron operations sont enregistres dans le journal d'audit: job creation, modification, deletion, manual triggers, and execution results.

#### Limitees de ressources

Scheduled tasks share le daemon's resource limits. The `max_concurrent` setting in the Xin engine empeche epuisement des ressources from too many simultaneous tasks.

### Voir aussi

- [Cron System](/fr/prx/cron/) -- architecture and built-in tasks
- [Cron Heartbeat](/fr/prx/cron/#heartbeat) -- health monitoring
- [Cron Tasks](/fr/prx/cron/#tasks) -- built-in maintenance tasks
- [Self-Evolution](/fr/prx/self-evolution/) -- Xin evolution integration
- [Shell Execution](#shell) -- sandbox for shell-based cron jobs
- [Configuration Reference](/fr/prx/config/reference) -- `[cron]` and `[xin]` settings
- [Tools Overview](/fr/prx/tools/) -- tous les outils et systeme de registre
