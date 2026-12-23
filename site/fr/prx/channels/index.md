---
title: Apercu des canaux
description: PRX se connecte a 19 plateformes de messagerie. Apercu de tous les canaux, matrice de comparaison, schemas de configuration et politiques de messages prives.
---
# Canaux

Les canaux sont des integrations de plateformes de messagerie qui connectent PRX au monde exterieur. Chaque canal implemente une interface unifiee pour l'envoi et la reception de messages, la gestion des medias, les indicateurs de saisie et les verifications de sante. PRX peut executer plusieurs canaux simultanement depuis un seul processus daemon.

## Canaux pris en charge

PRX prend en charge 19 canaux de messagerie couvrant les plateformes grand public, les outils d'entreprise, les protocoles open source et les interfaces developpeur.

### Matrice de comparaison des canaux

| Canal | MP | Groupe | Media | Voix | E2EE | Plateforme | Statut |
|-------|:--:|:------:|:-----:|:----:|:----:|------------|:------:|
| [Telegram](/fr/prx/channels/messaging#telegram) | Oui | Oui | Oui | Non | Non | Multi-plateforme | Stable |
| [Discord](/fr/prx/channels/messaging#discord) | Oui | Oui | Oui | Non | Non | Multi-plateforme | Stable |
| [Slack](/fr/prx/channels/messaging#slack) | Oui | Oui | Oui | Non | Non | Multi-plateforme | Stable |
| [WhatsApp](/fr/prx/channels/messaging#whatsapp) | Oui | Oui | Oui | Non | Oui | Cloud API | Stable |
| [WhatsApp Web](/fr/prx/channels/messaging#whatsapp-web) | Oui | Oui | Oui | Non | Oui | Multi-appareils | Beta |
| [Signal](/fr/prx/channels/messaging#signal) | Oui | Oui | Oui | Non | Oui | Multi-plateforme | Stable |
| [iMessage](/fr/prx/channels/messaging#imessage) | Oui | Oui | Oui | Non | Oui | macOS uniquement | Beta |
| [Matrix](/fr/prx/channels/enterprise#matrix) | Oui | Oui | Oui | Non | Oui | Federe | Stable |
| [Email](/fr/prx/channels/enterprise#email) | Oui | Non | Oui | Non | Non | IMAP/SMTP | Stable |
| [Lark / Feishu](/fr/prx/channels/enterprise#lark) | Oui | Oui | Oui | Non | Non | Multi-plateforme | Stable |
| [DingTalk](/fr/prx/channels/enterprise#dingtalk) | Oui | Oui | Oui | Non | Non | Multi-plateforme | Stable |
| [QQ](/fr/prx/channels/enterprise#qq) | Oui | Oui | Oui | Non | Non | Multi-plateforme | Beta |
| [Mattermost](/fr/prx/channels/enterprise#mattermost) | Oui | Oui | Oui | Non | Non | Auto-heberge | Stable |
| [Nextcloud Talk](/fr/prx/channels/enterprise#nextcloud-talk) | Oui | Oui | Oui | Non | Non | Auto-heberge | Beta |
| [IRC](/fr/prx/channels/enterprise#irc) | Oui | Oui | Non | Non | Non | Federe | Stable |
| [LINQ](/fr/prx/channels/enterprise#linq) | Oui | Oui | Oui | Non | Non | Partner API | Alpha |
| [CLI](#cli) | Oui | Non | Non | Non | N/A | Terminal | Stable |
| Terminal | Oui | Non | Non | Non | N/A | Terminal | Stable |
| Wacli | Oui | Oui | Oui | Non | Oui | JSON-RPC | Beta |

**Legende :**
- **Stable** -- Pret pour la production, entierement teste
- **Beta** -- Fonctionnel avec des limitations connues
- **Alpha** -- Experimental, l'API peut changer

## Schema de configuration commun

Tous les canaux sont configures sous la section `[channels_config]` de `~/.openprx/config.toml`. Chaque canal possede sa propre sous-section avec des parametres specifiques a la plateforme.

### Structure de base

```toml
[channels_config]
# Enable the built-in CLI channel (default: true)
cli = true

# Per-message processing timeout in seconds (default: 300)
message_timeout_secs = 300

# ── Telegram ──────────────────────────────────────────────
[channels_config.telegram]
bot_token = "123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
allowed_users = ["alice", "bob"]
stream_mode = "edit"            # "edit" | "append" | "none"
mention_only = false

# ── Discord ───────────────────────────────────────────────
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXX"
guild_id = "1234567890"         # optional: restrict to one server
allowed_users = []              # empty = allow all
listen_to_bots = false
mention_only = false

# ── Slack ─────────────────────────────────────────────────
[channels_config.slack]
bot_token = "xoxb-..."
app_token = "xapp-..."
allowed_users = []
mention_only = true
```

### Exemples par canal

**Lark / Feishu :**

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = []
use_feishu = false              # true for Feishu (China), false for Lark (International)
receive_mode = "websocket"      # "websocket" | "webhook"
mention_only = false
```

**Signal :**

```toml
[channels_config.signal]
phone_number = "+1234567890"
signal_cli_path = "/usr/local/bin/signal-cli"
allowed_users = ["+1987654321"]
```

**Matrix (avec E2EE) :**

```toml
[channels_config.matrix]
homeserver_url = "https://matrix.org"
username = "@prx-bot:matrix.org"
password = "secure-password"
allowed_users = ["@alice:matrix.org"]
```

**Email (IMAP/SMTP) :**

```toml
[channels_config.email]
imap_host = "imap.gmail.com"
imap_port = 993
smtp_host = "smtp.gmail.com"
smtp_port = 587
username = "prx-bot@gmail.com"
password = "app-specific-password"
allowed_from = ["alice@example.com"]
```

**DingTalk :**

```toml
[channels_config.dingtalk]
app_key = "dingxxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
robot_code = "dingxxxxxxxxx"
allowed_users = []
```

## Politiques de messages prives

PRX offre un controle precis sur qui peut envoyer des messages prives a votre agent. La politique de MP est configuree par canal et determine comment les messages prives entrants sont traites.

### Types de politiques

| Politique | Comportement |
|-----------|-------------|
| `pairing` | Necessite un echange d'appairage avant que l'expediteur soit accepte. L'utilisateur doit completer un flux defi-reponse pour s'authentifier. Fonctionnalite future -- se rabat actuellement sur `allowlist`. |
| `allowlist` | **(Par defaut)** Seuls les expediteurs listes dans le tableau `allowed_users` du canal peuvent interagir avec l'agent. Les messages d'expediteurs non listes sont silencieusement ignores. |
| `open` | N'importe quel utilisateur peut envoyer des messages prives a l'agent. A utiliser avec precaution en production. |
| `disabled` | Tous les messages prives sont ignores. Utile lorsque PRX ne doit repondre que dans les groupes. |

### Configuration

Les politiques de MP sont definies au premier niveau de la configuration des canaux :

```toml
[channels_config]
dm_policy = "allowlist"         # "pairing" | "allowlist" | "open" | "disabled"
```

Le tableau `allowed_users` de chaque canal constitue la liste autorisee pour ce canal :

```toml
[channels_config.telegram]
bot_token = "..."
allowed_users = ["alice", "bob"]  # Only these users can DM
```

Lorsque `dm_policy = "open"`, le champ `allowed_users` est ignore et tous les expediteurs sont acceptes.

## Politiques de groupe

De maniere similaire aux politiques de MP, PRX controle les conversations de groupe auxquelles l'agent participe :

| Politique | Comportement |
|-----------|-------------|
| `allowlist` | **(Par defaut)** Seuls les groupes listes dans la liste autorisee du canal sont surveilles. |
| `open` | L'agent repond dans n'importe quel groupe ou il est ajoute. |
| `disabled` | Tous les messages de groupe sont ignores. |

```toml
[channels_config]
group_policy = "allowlist"

[channels_config.telegram]
bot_token = "..."
# Group allowlist is configured per-channel
```

## Mode mention uniquement

La plupart des canaux prennent en charge un drapeau `mention_only`. Quand il est active, l'agent ne repond qu'aux messages qui le mentionnent explicitement (via @mention, reponse, ou declencheur specifique a la plateforme). Cela est utile dans les chats de groupe pour eviter que l'agent reponde a chaque message.

```toml
[channels_config.discord]
bot_token = "..."
mention_only = true   # Only respond when @mentioned
```

## Mode streaming

Certains canaux prennent en charge le streaming des reponses LLM en temps reel. Le parametre `stream_mode` controle comment la sortie en streaming est affichee :

| Mode | Comportement |
|------|-------------|
| `edit` | Edite le meme message au fur et a mesure que les tokens arrivent (Telegram, Discord) |
| `append` | Ajoute le nouveau texte au message |
| `none` | Attend la reponse complete avant d'envoyer |

```toml
[channels_config.telegram]
bot_token = "..."
stream_mode = "edit"
draft_update_interval_ms = 1000   # How often to update the draft (ms)
```

## Ajouter un nouveau canal

Les canaux PRX sont bases sur le trait `Channel`. Pour connecter un nouveau canal :

1. Ajoutez la configuration du canal dans votre `prx.toml`
2. Redemarrez le daemon : `prx daemon`

Alternativement, utilisez l'assistant interactif de canal :

```bash
prx channel add telegram
```

Pour lister les canaux actifs :

```bash
prx channel list
```

Pour diagnostiquer les problemes de connectivite des canaux :

```bash
prx channel doctor
```

## Architecture des canaux

En interne, chaque canal :

1. **Ecoute** les messages entrants de la plateforme (via polling, webhooks ou WebSocket)
2. **Filtre** les messages en fonction des politiques de MP/groupe et des listes autorisees
3. **Route** les messages acceptes vers la boucle de l'agent pour traitement
4. **Envoie** la reponse de l'agent via l'API de la plateforme
5. **Rapporte** l'etat de sante et se reconnecte automatiquement avec backoff exponentiel

Tous les canaux s'executent de maniere concurrente au sein du processus daemon, partageant le runtime de l'agent, la memoire et les sous-systemes d'outils.

## Prochaines etapes

Choisissez un canal pour en savoir plus sur sa configuration specifique :

- [Telegram](/fr/prx/channels/messaging#telegram) -- Integration Bot API
- [Discord](/fr/prx/channels/messaging#discord) -- Bot avec commandes slash
- [Slack](/fr/prx/channels/messaging#slack) -- Application Slack avec Socket Mode
- [WhatsApp](/fr/prx/channels/messaging#whatsapp) -- Integration Cloud API
- [Signal](/fr/prx/channels/messaging#signal) -- Pont Signal CLI
- [Matrix](/fr/prx/channels/enterprise#matrix) -- Chat federe avec E2EE
- [Lark / Feishu](/fr/prx/channels/enterprise#lark) -- Messagerie d'entreprise
- [Email](/fr/prx/channels/enterprise#email) -- Integration IMAP/SMTP

---

## CLI {#cli}

> Use PRX directly depuis le terminal with stdin/stdout for interactive conversations without any external service dependencies.

### Prerequis

- PRX installed and configured avec unu moins one LLM fournisseur
- A terminal with stdin/stdout support

### Quick Setup

#### 1. Configure

Le CLI channel est active par defaut. Non additional configuration is needed.

```toml
[channels_config]
cli = true  # default, can be omitted
```

#### 2. Start

```bash
prx
```

PRX will start in interactive mode, reading from stdin et writing responses to stdout.

#### 3. Usage

Type your message and press Enter. Special commands:

```
> Hello, how are you?
[PRX responds...]

> /quit    # Exit the session
> /exit    # Exit the session (alternative)
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `cli` | `bool` | `true` | Enable or disable le CLI interactive channel |

### Fonctionnalites

- **Zero dependencies** -- no external accounts, tokens, or APIs needed beyond le LLM fournisseur
- **Always available** -- enabled par defaut; works sur the box after installation
- **stdin/stdout interface** -- standard Unix I/O for easy scripting and piping
- **Empty line filtering** -- blank lines are silently ignored
- **Graceful exit** -- type `/quit` or `/exit` to end the session cleanly
- **Full tool access** -- tous les configures tools (shell, file, browser, memory, etc.) sont disponibles

### Limiteations

- Single-user, single-session only
- Non persistent conversation history across sessions (unless session persistence est active globally)
- Non media or file attachment support (text-only input)
- Non streaming/progressive output (responses are printed in full after generation)
- Cannot run concurrently with other channels in the same process unless explicitement configure

### Depannage

#### PRX ne fait pas start in CLI mode
- Ensure `cli = true` (or omit it, as it par defaut `true`) in `[channels_config]`
- If other channels sont configures, PRX may prioritize them; check the startup logs
- Verifiez que au moins one LLM fournisseur is configured

#### Input is not processed
- Ensure you are typing in the terminal where PRX is running (not a backgrounded process)
- Empty lines are ignored; type a non-empty message
- Verifiez que stdin is connected (not redirected from `/dev/null`)

#### How to use CLI with pipes
- PRX reads from stdin line by line, so you can pipe input:
  ```bash
  echo "What is 2 + 2?" | prx
  ```
- For multi-tour conversations via scripts, use a FIFO or `expect`-based approach
