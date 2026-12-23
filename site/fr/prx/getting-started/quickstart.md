---
title: Demarrage rapide
description: Faire fonctionner PRX en 5 minutes. Installer, configurer un fournisseur LLM, demarrer le daemon et discuter.
---
# Demarrage rapide

Ce guide vous emmene de zero a un agent PRX fonctionnel en moins de 5 minutes.

## Etape 1 : Installer PRX

Installez la derniere version :

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/prx/main/install.sh | bash
```

Verifiez l'installation :

```bash
prx --version
```

::: tip
Consultez le [Guide d'installation](/fr/prx/getting-started/installation) pour les methodes alternatives (Cargo, compilation depuis les sources, Docker).
:::

## Etape 2 : Lancer l'assistant de configuration

L'assistant de configuration definit votre fournisseur LLM, votre cle API et vos parametres initiaux de maniere interactive :

```bash
prx init
```

L'assistant vous guide a travers :

1. **Selection d'un fournisseur** -- Anthropic, OpenAI, Ollama, OpenRouter et plus
2. **Saisie de votre cle API** -- stockee en toute securite dans le fichier de configuration
3. **Choix d'un modele par defaut** -- l'assistant recupere les modeles disponibles aupres de votre fournisseur
4. **Definition d'un backend memoire** -- Markdown (par defaut), SQLite ou PostgreSQL

Une fois l'assistant termine, votre configuration est sauvegardee dans `~/.openprx/config.toml`.

::: info Configuration rapide
Si vous connaissez deja votre fournisseur et votre modele, ignorez l'assistant interactif :

```bash
prx init --provider anthropic --api-key sk-ant-... --model claude-sonnet-4-20250514
```

Consultez l'[Assistant de configuration](#onboarding) pour toutes les options.
:::

## Etape 3 : Demarrer le daemon

Demarrez le daemon PRX en arriere-plan. Le daemon gere le runtime de l'agent, l'API de la passerelle et tous les canaux configures :

```bash
prx daemon
```

Par defaut, le daemon ecoute sur `127.0.0.1:3120`. Vous pouvez personnaliser l'hote et le port :

```bash
prx daemon --host 0.0.0.0 --port 8080
```

::: tip Execution en tant que service
Pour les deploiements en production, installez PRX en tant que service systeme pour qu'il demarre automatiquement au boot :

```bash
prx service install
```

Cela cree une unite systemd (Linux) ou un plist launchd (macOS). Consultez [prx service](/fr/prx/cli/#service) pour plus de details.
:::

## Etape 4 : Discuter avec PRX

Ouvrez une session de chat interactive directement dans votre terminal :

```bash
prx chat
```

Cela se connecte au daemon en cours d'execution et ouvre un REPL ou vous pouvez parler a votre LLM configure. Tapez votre message et appuyez sur Entree :

```
You: What can you help me with?
PRX: I can help you with a wide range of tasks...
```

Vous pouvez egalement specifier un fournisseur et un modele pour une seule session :

```bash
prx chat --provider ollama --model llama3.2
```

Appuyez sur `Ctrl+C` ou tapez `/quit` pour quitter le chat.

## Etape 5 : Connecter un canal

PRX prend en charge 19 canaux de messagerie. Pour en connecter un, ajoutez sa configuration a votre fichier `~/.openprx/config.toml`.

Par exemple, pour connecter un bot Telegram :

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["your_telegram_username"]
```

Puis redemarrez le daemon pour prendre en compte le nouveau canal :

```bash
prx daemon
```

Ou utilisez la commande de gestion des canaux :

```bash
prx channel add telegram
```

Consultez l'[Apercu des canaux](/fr/prx/channels/) pour la liste complete des plateformes prises en charge et leur configuration.

## Etape 6 : Verifier l'etat

Affichez l'etat actuel de votre instance PRX :

```bash
prx status
```

Cela affiche :

- **Version** et chemin du binaire
- **Espace de travail** (repertoire)
- **Configuration** (emplacement du fichier)
- **Fournisseur** et modele utilises
- **Canaux actifs** et leur etat de connexion
- **Backend memoire** et statistiques
- **Temps de fonctionnement** et utilisation des ressources

Exemple de sortie :

```
PRX Status

Version:     0.3.0
Workspace:   /home/user/.local/share/prx
Config:      /home/user/.openprx/config.toml
Provider:    anthropic (claude-sonnet-4-20250514)
Memory:      markdown (/home/user/.local/share/prx/memory)
Channels:    telegram (connected), cli (active)
Gateway:     http://127.0.0.1:3120
Uptime:      2h 15m
```

## Et ensuite ?

Maintenant que PRX est en marche, explorez le reste de la documentation :

| Sujet | Description |
|-------|-------------|
| [Assistant de configuration](#onboarding) | Exploration approfondie de toutes les options de configuration |
| [Canaux](/fr/prx/channels/) | Connecter Telegram, Discord, Slack et 16 autres plateformes |
| [Fournisseurs](/fr/prx/providers/) | Configurer et basculer entre les fournisseurs LLM |
| [Outils](/fr/prx/tools/) | Explorer les 46+ outils integres |
| [Auto-evolution](/fr/prx/self-evolution/) | Decouvrir le systeme d'evolution L1/L2/L3 |
| [Configuration](/fr/prx/config/) | Reference complete avec toutes les options |
| [Reference CLI](/fr/prx/cli/) | Reference complete des commandes |

---

## Assistant de configuration {#onboarding}

La commande `prx init` cree votre fichier de configuration initial en vous guidant a travers la selection du fournisseur, la saisie de la cle API, le choix du modele et la configuration du backend memoire. C'est la methode recommandee pour configurer PRX pour la premiere fois.

### Ce que fait Onboard

Lorsque vous executez `prx init`, l'assistant effectue les etapes suivantes :

1. **Selectionne un fournisseur LLM** -- Vous invite a choisir parmi les 9 fournisseurs pris en charge (Anthropic, OpenAI, Google Gemini, Ollama, OpenRouter, etc.)
2. **Stocke votre cle API** -- Ecrit de maniere securisee vos identifiants fournisseur dans le fichier de configuration
3. **Recupere les modeles disponibles** -- Interroge l'API du fournisseur pour lister les modeles auxquels vous avez acces
4. **Definit un modele par defaut** -- Vous permet de choisir le modele a utiliser par defaut
5. **Configure le backend memoire** -- Choisit entre Markdown (base fichiers), SQLite ou PostgreSQL
6. **Ecrit le fichier de configuration** -- Cree `~/.openprx/config.toml` avec vos parametres

Apres la configuration, PRX est pret a fonctionner avec `prx daemon` ou `prx chat`.

### Mode interactif

L'experience de configuration par defaut est la configuration rapide, qui ne pose que les questions essentielles. Pour un assistant interactif complet qui parcourt chaque section de configuration, utilisez le drapeau `--interactive` :

```bash
prx init --interactive
```

L'assistant interactif inclut une configuration supplementaire pour :

- Parametres d'hote et de port de la passerelle
- Pre-configuration des canaux (Telegram, Discord, etc.)
- Securite et niveau d'autonomie
- Repertoire de l'espace de travail
- Parametres d'observabilite

### Configuration rapide (par defaut)

La commande `prx init` par defaut lance une configuration rapide simplifiee :

```bash
prx init
```

Cela demande votre fournisseur, votre cle API et votre modele -- rien de plus. Tous les autres parametres utilisent des valeurs par defaut raisonnables.

#### Configuration rapide avec drapeaux

Ignorez entierement les invites interactives en passant des drapeaux :

```bash
prx init \
  --provider anthropic \
  --api-key sk-ant-api03-xxxxxxxxxxxx \
  --model claude-sonnet-4-20250514
```

Drapeaux disponibles :

| Drapeau | Description | Exemple |
|---------|-------------|---------|
| `--provider` | Nom du fournisseur LLM | `anthropic`, `openai`, `ollama`, `openrouter` |
| `--api-key` | Cle API ou identifiant du fournisseur | `sk-ant-...`, `sk-...` |
| `--model` | Identifiant du modele par defaut | `claude-sonnet-4-20250514`, `gpt-4o` |
| `--memory` | Backend memoire | `markdown`, `sqlite`, `postgres` |
| `--interactive` | Lancer l'assistant interactif complet | (pas de valeur) |
| `--channels-only` | Relancer uniquement l'assistant de reparation des canaux | (pas de valeur) |

#### Exemples

**Anthropic Claude avec les parametres par defaut :**

```bash
prx init --provider anthropic --api-key "$ANTHROPIC_API_KEY"
```

**Ollama local (pas de cle API requise) :**

```bash
prx init --provider ollama --model llama3.2
```

**OpenRouter avec un modele specifique :**

```bash
prx init --provider openrouter --api-key "$OPENROUTER_API_KEY" --model anthropic/claude-sonnet-4-20250514
```

**OpenAI avec memoire SQLite :**

```bash
prx init --provider openai --api-key "$OPENAI_API_KEY" --model gpt-4o --memory sqlite
```

### Fichier de configuration

L'assistant de configuration ecrit la configuration dans :

```
~/.openprx/config.toml
```

Sous Linux, cela suit la specification XDG Base Directory. Sous macOS, il utilise `~/Library/Application Support/prx/prx.toml` sauf si `XDG_CONFIG_HOME` est defini.

#### Exemple de configuration generee

Apres avoir execute `prx init --provider anthropic --model claude-sonnet-4-20250514`, la configuration generee ressemble a ceci :

```toml
# PRX Configuration
# Generated by: prx init

# ── Provider ──────────────────────────────────────────────
default_provider = "anthropic"
default_model = "claude-sonnet-4-20250514"
default_temperature = 0.7
api_key = "sk-ant-api03-xxxxxxxxxxxx"

# ── Workspace ─────────────────────────────────────────────
workspace_dir = "~/.local/share/prx"

# ── Memory ────────────────────────────────────────────────
[memory]
backend = "markdown"
# path defaults to workspace_dir/memory

# ── Gateway ───────────────────────────────────────────────
[gateway]
host = "127.0.0.1"
port = 3120

# ── Channels ──────────────────────────────────────────────
[channels_config]
cli = true

# ── Security ──────────────────────────────────────────────
[security]
autonomy = "supervised"
```

Vous pouvez modifier ce fichier a tout moment. PRX prend en charge le [rechargement a chaud](/fr/prx/config/#hot-reload) -- la plupart des modifications prennent effet sans redemarrer le daemon.

#### Sections de la configuration

Le fichier de configuration prend en charge les sections de premier niveau suivantes :

| Section | Objectif |
|---------|----------|
| `default_provider` | Fournisseur LLM a utiliser par defaut |
| `default_model` | Modele a utiliser par defaut |
| `api_key` | Identifiant API du fournisseur |
| `[memory]` | Backend memoire et parametres de stockage |
| `[gateway]` | Configuration de la passerelle HTTP/WebSocket |
| `[channels_config]` | Configurations des canaux de messagerie |
| `[channels_config.telegram]` | Parametres du bot Telegram |
| `[channels_config.discord]` | Parametres du bot Discord |
| `[security]` | Niveau d'autonomie, sandbox, politiques |
| `[router]` | Strategie de routage LLM |
| `[self_system]` | Parametres du pipeline d'auto-evolution |
| `[observability]` | Metriques, tracing, journalisation |
| `[cron]` | Configuration des taches planifiees |
| `[plugins]` | Chemins et parametres des plugins WASM |

Consultez la [Reference complete de la configuration](/fr/prx/config/reference) pour chaque option disponible.

### Verification post-configuration

Apres la configuration, lancez la commande de diagnostic pour verifier que tout est correctement configure :

```bash
prx doctor
```

Le diagnostic verifie :

- **Fichier de configuration** -- Valide la syntaxe TOML et les champs requis
- **Connectivite du fournisseur** -- Teste la cle API en interrogeant le fournisseur
- **Disponibilite du modele** -- Confirme que le modele selectionne est accessible
- **Backend memoire** -- Verifie que le backend de stockage est accessible en ecriture
- **Dependances systeme** -- Verifie les outils optionnels (git, docker, etc.)
- **Reseau** -- Teste la connectivite aux services configures

Exemple de sortie :

```
PRX Doctor

  Config file .............. OK  (~/.openprx/config.toml)
  Provider (anthropic) ..... OK  (authenticated)
  Model .................... OK  (claude-sonnet-4-20250514)
  Memory (markdown) ........ OK  (writable)
  Gateway port (3120) ...... OK  (available)
  Git ...................... OK  (2.43.0)
  Docker ................... WARN (not installed -- sandbox features limited)

All critical checks passed.
```

#### Sous-commandes du diagnostic

Le diagnostic dispose egalement de sous-commandes pour des diagnostics cibles :

```bash
# Sonder les catalogues de modeles pour tous les fournisseurs
prx doctor models

# Sonder les modeles pour un fournisseur specifique
prx doctor models --provider anthropic
```

### Assistant de reparation des canaux

Si vous avez deja termine la configuration et souhaitez ajouter ou corriger des configurations de canaux, utilisez le drapeau `--channels-only` :

```bash
prx init --channels-only
```

Cela ignore la configuration du fournisseur et du modele et va directement a la configuration des canaux.

### Relancer Onboard

Vous pouvez relancer `prx init` a tout moment. L'assistant detecte votre configuration existante et propose de la mettre a jour plutot que de la reecrire depuis zero. Vos configurations de canaux existantes, vos donnees memoire et vos parametres personnalises sont preserves.

### Prochaines etapes

- [Demarrage rapide](/fr/prx/getting-started/quickstart) -- Demarrer le daemon et discuter
- [Canaux](/fr/prx/channels/) -- Connecter des plateformes de messagerie
- [Reference de la configuration](/fr/prx/config/reference) -- Liste complete de toutes les options de configuration
