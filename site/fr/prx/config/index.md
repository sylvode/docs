---
title: Configuration
description: Apercu du systeme de configuration PRX -- configuration basee sur TOML avec rechargement a chaud, fichiers scindes, outils CLI et export de schema.
---
# Configuration

PRX utilise un systeme de configuration base sur TOML avec prise en charge du rechargement a chaud. Tous les parametres resident dans un seul fichier (avec des fragments scindes optionnels), et la plupart des modifications prennent effet immediatement sans redemarrer le daemon.

## Emplacement du fichier de configuration

Le fichier de configuration principal est :

```
~/.openprx/config.toml
```

PRX resout le repertoire de configuration dans l'ordre suivant :

1. Variable d'environnement `OPENPRX_CONFIG_DIR` (si definie)
2. Variable d'environnement `OPENPRX_WORKSPACE` (si definie)
3. Marqueur d'espace de travail actif (`~/.openprx/active_workspace.toml`)
4. `~/.openprx/` (par defaut)

Le repertoire de l'espace de travail (ou sont stockes la memoire, les sessions et les donnees) est par defaut `~/.openprx/workspace/`.

## Format TOML

La configuration PRX utilise [TOML](https://toml.io/) -- un format minimal et lisible par l'homme. Voici une configuration minimale fonctionnelle :

```toml
# Provider and model selection
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# API key (or use ANTHROPIC_API_KEY env var)
api_key = "sk-ant-..."

# Memory backend
[memory]
backend = "sqlite"
auto_save = true

# Gateway server
[gateway]
port = 16830
host = "127.0.0.1"
```

## Sections de la configuration

La configuration est organisee en ces sections de premier niveau :

| Section | Objectif |
|---------|----------|
| *(premier niveau)* | Fournisseur par defaut, modele, temperature, cle API |
| `[gateway]` | Passerelle HTTP : hote, port, appairage, limites de debit |
| `[channels_config]` | Canaux de messagerie : Telegram, Discord, Slack, etc. |
| `[channels_config.telegram]` | Configuration du bot Telegram |
| `[channels_config.discord]` | Configuration du bot Discord |
| `[memory]` | Backend memoire et parametres d'embeddings |
| `[router]` | Routeur LLM heuristique et Automix |
| `[security]` | Sandbox, limites de ressources, journalisation d'audit |
| `[autonomy]` | Niveaux d'autonomie et regles de portee des outils |
| `[observability]` | Backend de metriques et de tracing |
| `[mcp]` | Integration du serveur Model Context Protocol |
| `[browser]` | Parametres de l'outil d'automatisation du navigateur |
| `[web_search]` | Parametres des outils de recherche web et de telechargement |
| `[xin]` | Moteur de taches autonomes Xin |
| `[reliability]` | Chaines de reessai et de basculement des fournisseurs |
| `[cost]` | Limites de depenses et tarification des modeles |
| `[cron]` | Definitions de taches planifiees |
| `[self_system]` | Controles du moteur d'auto-evolution |
| `[proxy]` | Parametres de proxy HTTP/HTTPS/SOCKS5 |
| `[secrets]` | Stockage de secrets chiffres |
| `[auth]` | Import d'identifiants externes (Codex CLI, etc.) |
| `[storage]` | Fournisseur de stockage persistant |
| `[tunnel]` | Exposition par tunnel public |
| `[nodes]` | Configuration de proxy de noeuds distants |

Consultez la [Reference de la configuration](/fr/prx/config/reference) pour la documentation complete champ par champ.

## Fichiers de configuration scindes

Pour les deploiements complexes, PRX prend en charge le decoupage de la configuration en fichiers fragments sous un repertoire `config.d/` a cote de `config.toml` :

```
~/.openprx/
  config.toml          # Configuration principale (premier niveau + surcharges)
  config.d/
    channels.toml      # Section [channels_config]
    memory.toml        # Sections [memory] et [storage]
    security.toml      # Sections [security] et [autonomy]
    agents.toml        # Sections [agents] et [sessions_spawn]
    identity.toml      # Sections [identity] et [identity_bindings]
    network.toml       # Sections [gateway], [tunnel] et [proxy]
    scheduler.toml     # Sections [scheduler], [cron] et [heartbeat]
```

Les fichiers fragments sont fusionnes au-dessus de `config.toml` (les fragments ont la priorite). Les fichiers sont charges par ordre alphabetique.

## Comment modifier

### Assistant interactif

L'assistant de configuration vous guide a travers la selection du fournisseur, la configuration des canaux et la configuration memoire :

```bash
prx init
```

### Commandes CLI de configuration

Voir et modifier la configuration depuis la ligne de commande :

```bash
# Afficher la configuration actuelle
prx config show

# Modifier une valeur specifique
prx config set default_provider anthropic
prx config set default_model "anthropic/claude-sonnet-4-6"

# Declencher un rechargement manuel
prx config reload
```

### Edition directe

Ouvrez `~/.openprx/config.toml` dans n'importe quel editeur de texte. Les modifications sont detectees automatiquement par le surveillant de fichiers et appliquees en 1 seconde (voir [Rechargement a chaud](#hot-reload)).

### Export de schema

Exporter le schema complet de la configuration en JSON Schema pour l'autocompletion et la validation dans les editeurs :

```bash
prx config schema
```

Cela produit un document JSON Schema qui peut etre utilise avec VS Code, IntelliJ ou tout editeur prenant en charge la validation de schema TOML.

## Rechargement a chaud

La plupart des modifications de configuration sont appliquees immediatement sans redemarrer PRX. Le surveillant de fichiers utilise une fenetre de temporisation de 1 seconde et echange atomiquement la configuration active apres un analyse reussie. Si le nouveau fichier contient des erreurs de syntaxe, la configuration precedente est conservee et un avertissement est enregistre.

Consultez [Rechargement a chaud](#hot-reload) pour les details sur ce qui necessite un redemarrage.

## Prochaines etapes

- [Reference de la configuration](/fr/prx/config/reference) -- documentation complete champ par champ
- [Rechargement a chaud](#hot-reload) -- ce qui change en direct vs. necessite un redemarrage
- [Variables d'environnement](#environment) -- variables d'environnement, cles API et support `.env`
- [Fournisseurs LLM](/fr/prx/providers/) -- configuration specifique aux fournisseurs

---

## Rechargement a chaud {#hot-reload}

PRX prend en charge le rechargement a chaud de la plupart des modifications de configuration. Lorsque vous modifiez `config.toml` (ou tout fragment dans `config.d/`), les modifications sont detectees et appliquees en quelques secondes -- aucun redemarrage requis.

### Comment ca fonctionne

PRX utilise un mecanisme a trois couches pour les mises a jour de configuration en direct :

1. **Surveillant de fichiers** -- Un surveillant de systeme de fichiers `notify` surveille le repertoire de configuration (a la fois `config.toml` et l'arborescence complete `config.d/`) pour les evenements d'ecriture.

2. **Temporisation** -- Les evenements sont temporises avec une fenetre de 1 seconde pour fusionner les ecritures successives rapides (ex. depuis les editeurs qui ecrivent puis renomment).

3. **Echange atomique** -- Lors de la detection d'un changement, PRX :
   - Calcule une empreinte SHA-256 de la nouvelle configuration
   - La compare a la derniere empreinte connue (ignore si identique)
   - Analyse le nouveau TOML dans une structure `Config`
   - En cas de succes : publie atomiquement la nouvelle configuration via `ArcSwap` (sans verrou)
   - En cas d'echec : conserve la configuration precedente et enregistre un avertissement

Le type `SharedConfig` (`Arc<ArcSwap<Config>>`) garantit que tous les composants lisant la configuration obtiennent un instantane coherent sans contention. Les lecteurs appellent `.load_full()` pour obtenir un instantane `Arc<Config>` qui reste valide meme si la configuration est echangee pendant l'utilisation.

### Ce qui est rechargeable a chaud

Les modifications suivantes prennent effet immediatement (en ~1 seconde) :

| Categorie | Exemples |
|-----------|---------|
| **Parametres de fournisseur** | `default_provider`, `default_model`, `default_temperature`, `api_key`, `api_url` |
| **Parametres de canal** | Telegram `allowed_users`, Discord `mention_only`, Slack `channel_id`, etc. |
| **Parametres memoire** | `backend`, `auto_save`, `embedding_provider`, periodes de retention |
| **Parametres de routeur** | `enabled`, poids (`alpha`/`beta`/`gamma`/`delta`/`epsilon`), seuils Automix |
| **Parametres de securite** | Backend sandbox, limites de ressources, configuration d'audit |
| **Parametres d'autonomie** | Regles de portee, niveaux d'autonomie |
| **Parametres MCP** | Definitions de serveurs, delais, listes d'outils autorises |
| **Parametres de recherche web** | `enabled`, `provider`, `max_results` |
| **Parametres du navigateur** | `enabled`, `allowed_domains` |
| **Parametres Xin** | `enabled`, `interval_minutes`, limites de taches |
| **Parametres de cout** | `daily_limit_usd`, `monthly_limit_usd`, tarification |
| **Parametres de fiabilite** | `max_retries`, `fallback_providers` |
| **Parametres d'observabilite** | `backend`, endpoint OTLP |
| **Parametres de proxy** | URL de proxy, listes no-proxy, portee |

### Ce qui necessite un redemarrage

Un petit nombre de parametres sont lies au demarrage et ne peuvent pas etre modifies au moment de l'execution :

| Parametre | Raison |
|-----------|--------|
| `[gateway] host` | Le listener TCP est lie une seule fois au demarrage |
| `[gateway] port` | Le listener TCP est lie une seule fois au demarrage |
| Parametres `[tunnel]` | Les connexions tunnel sont etablies au demarrage |
| Tokens de bots de canaux | Les connexions de bots (long-poll Telegram, passerelle Discord, socket Slack) sont initialisees une seule fois |

Pour ces parametres, vous devez redemarrer le daemon PRX :

```bash
# Si execute en tant que service systemd
sudo systemctl restart prx

# Si execute au premier plan
# Arretez avec Ctrl+C, puis redemarrez
prx
```

### Commande de rechargement CLI

Vous pouvez declencher manuellement un rechargement de configuration sans modifier le fichier :

```bash
prx config reload
```

C'est equivalent a la detection d'un changement par le surveillant de fichiers. Cela relit et re-analyse les fichiers de configuration et echange atomiquement la configuration active. Cela est utile lorsque :

- Vous avez modifie le fichier mais le surveillant a manque l'evenement (rare)
- Vous souhaitez forcer un rechargement apres avoir mis a jour des variables d'environnement
- Vous scriptez des modifications de configuration

### Gestion des erreurs

Si le nouveau fichier de configuration contient des erreurs :

- **Erreurs de syntaxe TOML** -- L'analyseur rejette le fichier. La configuration precedente est conservee. Un avertissement est enregistre avec les details de l'erreur d'analyse.
- **Valeurs de champs invalides** -- La validation detecte des problemes comme `confidence_threshold > 1.0` ou un `premium_model_id` vide lorsqu'Automix est active. La configuration precedente est conservee.
- **Fichier manquant** -- Si `config.toml` est supprime, le surveillant enregistre une erreur mais la configuration en memoire continue de fonctionner.

Dans tous les cas d'erreur, PRX continue de fonctionner avec la derniere configuration valide connue. Aucune donnee n'est perdue et aucune interruption de service ne se produit.

### Surveillance des rechargements

Le `HotReloadManager` maintient un compteur `reload_version` monotone qui s'incremente a chaque rechargement reussi. Vous pouvez verifier la version actuelle via le point de terminaison de statut de la passerelle :

```bash
curl http://localhost:16830/api/status
```

La reponse inclut le nombre de rechargements actuels, vous aidant a verifier que vos modifications ont ete appliquees.

### Rechargements de fichiers scindes

Lors de l'utilisation de fichiers de configuration scindes (`config.d/*.toml`), le surveillant surveille recursivement l'ensemble du repertoire `config.d/`. Une modification de n'importe quel fragment `.toml` declenche une re-fusion complete et un rechargement de toute la configuration. Cela signifie :

- La modification de `config.d/channels.toml` recharge toute la configuration (pas seulement les canaux)
- L'ajout ou la suppression d'un fichier fragment declenche un rechargement
- L'ordre de fusion est alphabetique par nom de fichier, les fragments ayant la priorite sur `config.toml`

---

## Variables d'environnement {#environment}

PRX lit les variables d'environnement pour les cles API, les chemins de configuration et les surcharges d'execution. Les variables d'environnement prennent le pas sur les valeurs de `config.toml` pour les champs sensibles en termes de securite comme les cles API.

### Chemins de configuration

| Variable | Defaut | Description |
|----------|--------|-------------|
| `OPENPRX_CONFIG_DIR` | `~/.openprx` | Surcharger le repertoire de configuration. PRX cherche `config.toml` et `config.d/` dans ce repertoire |
| `OPENPRX_WORKSPACE` | `~/.openprx/workspace` | Surcharger le repertoire de l'espace de travail (memoire, sessions, donnees) |

Lorsque `OPENPRX_CONFIG_DIR` est defini, il a la priorite sur `OPENPRX_WORKSPACE` et le marqueur d'espace de travail actif.

Ordre de resolution du repertoire de configuration :

1. `OPENPRX_CONFIG_DIR` (priorite la plus elevee)
2. `OPENPRX_WORKSPACE`
3. Marqueur d'espace de travail actif (`~/.openprx/active_workspace.toml`)
4. `~/.openprx/` (par defaut)

### Cles API des fournisseurs

Chaque fournisseur dispose d'une variable d'environnement dediee. PRX verifie celles-ci avant de se rabattre sur le champ `api_key` dans `config.toml`.

#### Fournisseurs principaux

| Variable | Fournisseur |
|----------|------------|
| `ANTHROPIC_API_KEY` | Anthropic (Claude) |
| `OPENAI_API_KEY` | OpenAI |
| `GEMINI_API_KEY` | Google Gemini |
| `GOOGLE_API_KEY` | Google Gemini (alternative) |
| `OPENROUTER_API_KEY` | OpenRouter |
| `OLLAMA_API_KEY` | Ollama (generalement pas necessaire) |
| `GLM_API_KEY` | Zhipu GLM |
| `ZAI_API_KEY` | Z.AI |
| `MINIMAX_API_KEY` | Minimax |
| `MOONSHOT_API_KEY` | Moonshot |
| `DASHSCOPE_API_KEY` | Alibaba Qwen (DashScope) |

#### Tokens OAuth

Certains fournisseurs prennent en charge l'authentification OAuth en plus de (ou a la place de) cles API :

| Variable | Fournisseur | Description |
|----------|------------|-------------|
| `ANTHROPIC_OAUTH_TOKEN` | Anthropic | Token OAuth Claude Code |
| `CLAUDE_CODE_ACCESS_TOKEN` | Anthropic | Token d'acces Claude Code (alternative) |
| `CLAUDE_CODE_REFRESH_TOKEN` | Anthropic | Token de rafraichissement Claude Code pour le renouvellement automatique |
| `MINIMAX_OAUTH_TOKEN` | Minimax | Token d'acces OAuth Minimax |
| `MINIMAX_OAUTH_REFRESH_TOKEN` | Minimax | Token de rafraichissement OAuth Minimax |
| `MINIMAX_OAUTH_CLIENT_ID` | Minimax | Surcharge de l'ID client OAuth |
| `MINIMAX_OAUTH_REGION` | Minimax | Region OAuth (`global` ou `cn`) |
| `QWEN_OAUTH_TOKEN` | Qwen | Token d'acces OAuth Qwen |
| `QWEN_OAUTH_REFRESH_TOKEN` | Qwen | Token de rafraichissement OAuth Qwen |
| `QWEN_OAUTH_CLIENT_ID` | Qwen | Surcharge de l'ID client OAuth Qwen |
| `QWEN_OAUTH_RESOURCE_URL` | Qwen | Surcharge de l'URL de ressource OAuth Qwen |

#### Fournisseurs compatibles / tiers

| Variable | Fournisseur |
|----------|------------|
| `GROQ_API_KEY` | Groq |
| `MISTRAL_API_KEY` | Mistral |
| `DEEPSEEK_API_KEY` | DeepSeek |
| `XAI_API_KEY` | xAI (Grok) |
| `TOGETHER_API_KEY` | Together AI |
| `FIREWORKS_API_KEY` | Fireworks AI |
| `PERPLEXITY_API_KEY` | Perplexity |
| `COHERE_API_KEY` | Cohere |
| `NVIDIA_API_KEY` | NVIDIA NIM |
| `VENICE_API_KEY` | Venice |
| `LLAMACPP_API_KEY` | llama.cpp server |
| `KIMI_CODE_API_KEY` | Kimi Code (Moonshot) |
| `QIANFAN_API_KEY` | Baidu Qianfan |
| `CLOUDFLARE_API_KEY` | Cloudflare AI |
| `VERCEL_API_KEY` | Vercel AI |

#### Alternative generique

| Variable | Description |
|----------|-------------|
| `API_KEY` | Alternative generique utilisee lorsqu'aucune variable specifique au fournisseur n'est definie |

### Variables d'outils et de canaux

| Variable | Description |
|----------|-------------|
| `BRAVE_API_KEY` | Cle API Brave Search (pour `[web_search]` avec `provider = "brave"`) |
| `GITHUB_TOKEN` | Token d'acces personnel GitHub (utilise par les competences et les integrations) |
| `GOOGLE_APPLICATION_CREDENTIALS` | Chemin du fichier ADC Google Cloud (Gemini via compte de service) |

### Variables d'execution

| Variable | Description |
|----------|-------------|
| `PRX_VERSION` | Surcharger la chaine de version rapportee |
| `PRX_AUTOSTART_CHANNELS` | Definir a `"1"` pour demarrer automatiquement les listeners de canaux au boot |
| `PRX_EVOLUTION_CONFIG` | Surcharger le chemin de configuration de l'evolution |
| `PRX_EVOLUTION_DEBUG_RAW` | Activer la journalisation de debogage brute de l'evolution |

### Substitution de variables dans la configuration

PRX ne prend **pas** en charge nativement la syntaxe `${VAR_NAME}` dans `config.toml`. Cependant, vous pouvez obtenir la substitution de variables d'environnement par ces approches :

#### 1. Utiliser directement les variables d'environnement

Pour les cles API, PRX verifie automatiquement la variable d'environnement correspondante. Vous n'avez pas besoin de les referencer dans le fichier de configuration :

```toml
# Pas besoin de api_key -- PRX verifie ANTHROPIC_API_KEY automatiquement
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
```

#### 2. Utiliser un wrapper shell

Generer `config.toml` depuis un modele en utilisant `envsubst` ou similaire :

```bash
envsubst < config.toml.template > ~/.openprx/config.toml
```

#### 3. Utiliser la configuration scindee avec les secrets

Gardez les secrets dans un fichier separe qui est genere depuis les variables d'environnement au moment du deploiement :

```bash
# Generer le fragment de secrets
cat > ~/.openprx/config.d/secrets.toml << EOF
api_key = "$ANTHROPIC_API_KEY"

[channels_config.telegram]
bot_token = "$TELEGRAM_BOT_TOKEN"
EOF
```

### Support du fichier `.env`

PRX ne charge pas automatiquement les fichiers `.env`. Si vous avez besoin du support `.env`, utilisez l'une de ces approches :

#### Avec systemd

Ajoutez `EnvironmentFile` a votre unite de service :

```ini
[Service]
EnvironmentFile=/opt/prx/.env
ExecStart=/usr/local/bin/prx
```

#### Avec un wrapper shell

Sourcez le fichier `.env` avant de demarrer PRX :

```bash
#!/bin/bash
set -a
source /opt/prx/.env
set +a
exec prx
```

#### Avec direnv

Si vous utilisez [direnv](https://direnv.net/), placez un fichier `.envrc` dans votre repertoire de travail :

```bash
# .envrc
export ANTHROPIC_API_KEY="sk-ant-..."
export TELEGRAM_BOT_TOKEN="123456:ABC-DEF..."
```

### Recommandations de securite

- **Ne commitez jamais les cles API** dans le controle de version. Utilisez des variables d'environnement ou des secrets chiffres.
- Le sous-systeme `[secrets]` de PRX chiffre les champs sensibles dans `config.toml` avec ChaCha20-Poly1305. Activez-le avec `[secrets] encrypt = true` (active par defaut).
- Le `.dockerignore` fourni avec PRX exclut les fichiers `.env` et `.env.*` des builds de conteneurs.
- Les journaux d'audit masquent automatiquement les cles API et les tokens.
- Lors de l'utilisation de `OPENPRX_CONFIG_DIR` pour pointer vers un repertoire partage, assurez-vous des permissions de fichier appropriees (`chmod 600 config.toml`).
