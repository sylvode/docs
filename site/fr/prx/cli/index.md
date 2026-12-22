---
title: Reference CLI
description: Reference complete de l'interface en ligne de commande prx.
---
# Reference CLI

Le binaire `prx` est le point d'entree unique pour toutes les operations PRX -- chat interactif, gestion du daemon, administration des canaux et diagnostics systeme.

## Drapeaux globaux

Ces drapeaux sont acceptes par toutes les sous-commandes.

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Chemin vers le fichier de configuration |
| `--log-level` | `-l` | `info` | Niveau de verbosity des logs : `trace`, `debug`, `info`, `warn`, `error` |
| `--no-color` | | `false` | Desactiver la sortie coloree |
| `--quiet` | `-q` | `false` | Supprimer la sortie non essentielle |
| `--help` | `-h` | | Afficher l'aide |
| `--version` | `-V` | | Afficher la version |

## Commandes

| Commande | Description |
|----------|-------------|
| [`prx agent`](#agent) | Interaction LLM en un tour (compatible avec le piping) |
| [`prx chat`](#chat) | Chat terminal enrichi avec streaming et historique |
| [`prx daemon`](#daemon) | Demarrer le runtime complet PRX (passerelle + canaux + cron + evolution) |
| [`prx gateway`](#gateway) | Serveur de passerelle HTTP/WebSocket autonome |
| [`prx onboard`](#onboard) | Assistant de configuration interactif |
| [`prx channel`](#channel) | Gestion des canaux (list, add, remove, start, doctor) |
| [`prx cron`](#cron) | Gestion des taches cron (list, add, remove, pause, resume) |
| [`prx evolution`](#evolution) | Operations d'auto-evolution (status, history, config, trigger) |
| [`prx auth`](#auth) | Gestion des profils OAuth (login, refresh, logout) |
| [`prx config`](#config) | Operations de configuration (schema, split, merge, get, set) |
| [`prx doctor`](#doctor) | Diagnostics systeme (sante du daemon, etat des canaux, disponibilite des modeles) |
| [`prx service`](#service) | Gestion des services systemd/OpenRC (install, start, stop, status) |
| [`prx skills`](#skills) | Gestion des competences (list, install, remove) |
| `prx status` | Tableau de bord de l'etat du systeme |
| `prx models refresh` | Rafraichir les catalogues de modeles des fournisseurs |
| `prx providers` | Lister tous les fournisseurs LLM pris en charge |
| `prx completions` | Generer les completions shell (bash, zsh, fish) |

## Exemples rapides

```bash
# Configuration initiale
prx onboard

# Demarrer un chat interactif
prx chat

# Question en un tour (scriptable)
echo "Summarize this file" | prx agent -f report.pdf

# Demarrer le daemon avec tous les services
prx daemon

# Verifier la sante du systeme
prx doctor
```

## Completions shell

Generez les completions pour votre shell et ajoutez-les a votre profil :

```bash
# Bash
prx completions bash > ~/.local/share/bash-completion/completions/prx

# Zsh
prx completions zsh > ~/.zfunc/_prx

# Fish
prx completions fish > ~/.config/fish/completions/prx.fish
```

## Variables d'environnement

PRX respecte les variables d'environnement suivantes (elles prennent le pas sur les valeurs du fichier de configuration) :

| Variable | Description |
|----------|-------------|
| `PRX_CONFIG` | Chemin vers le fichier de configuration (equivalent a `--config`) |
| `PRX_LOG` | Niveau de log (equivalent a `--log-level`) |
| `PRX_DATA_DIR` | Repertoire de donnees (defaut : `~/.local/share/prx`) |
| `ANTHROPIC_API_KEY` | Cle API du fournisseur Anthropic |
| `OPENAI_API_KEY` | Cle API du fournisseur OpenAI |
| `GOOGLE_API_KEY` | Cle API du fournisseur Google Gemini |

## Voir aussi

- [Apercu de la configuration](/fr/prx/config/) -- format et options du fichier de configuration
- [Demarrage](/fr/prx/getting-started/installation) -- instructions d'installation
- [Depannage](/fr/prx/troubleshooting/) -- erreurs courantes et solutions

---

## prx onboard {#onboard}

Lancer l'assistant de configuration pour configurer PRX lors de la premiere utilisation. L'assistant vous guide a travers la selection du fournisseur, la configuration de la cle API, la configuration des canaux et les preferences de base.

### Utilisation

```bash
prx onboard [OPTIONS]
```

### Options

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--quick` | `-q` | `false` | Mode rapide -- invites minimales, parametres par defaut raisonnables |
| `--provider` | `-P` | | Pre-selectionner un fournisseur (ignorer l'etape de selection du fournisseur) |
| `--config` | `-c` | `~/.config/prx/config.toml` | Chemin de sortie du fichier de configuration |
| `--force` | `-f` | `false` | Ecraser le fichier de configuration existant |
| `--non-interactive` | | `false` | Mode non interactif (necessite `--provider` et des variables d'environnement pour les cles) |

### Etapes de l'assistant

L'assistant interactif vous guide a travers les etapes suivantes :

1. **Selection du fournisseur** -- choisir votre fournisseur LLM principal (Anthropic, OpenAI, Ollama, etc.)
2. **Configuration de la cle API** -- saisir et valider votre cle API
3. **Selection du modele** -- choisir un modele par defaut parmi le fournisseur choisi
4. **Configuration des canaux** (optionnel) -- configurer un ou plusieurs canaux de messagerie
5. **Backend memoire** -- choisir ou stocker la memoire de conversation (markdown, SQLite, PostgreSQL)
6. **Securite** -- configurer le code d'appairage et les preferences de sandbox
7. **Revision de la configuration** -- previsualiser la configuration generee et confirmer

### Exemples

```bash
# Assistant interactif complet
prx onboard

# Configuration rapide avec Anthropic
prx onboard --quick --provider anthropic

# Non interactif (cle API depuis l'environnement)
export ANTHROPIC_API_KEY="sk-ant-..."
prx onboard --non-interactive --provider anthropic

# Ecrire la configuration dans un chemin personnalise
prx onboard --config /etc/prx/config.toml

# Relancer l'assistant (ecraser la configuration existante)
prx onboard --force
```

### Mode rapide

Le mode rapide (`--quick`) ignore les etapes optionnelles et utilise des valeurs par defaut raisonnables :

- Backend memoire : SQLite
- Securite : sandbox activee, pas d'appairage requis
- Canaux : aucun (ajouter plus tard avec `prx channel add`)
- Evolution : desactivee (activer plus tard dans la configuration)

C'est la methode la plus rapide pour obtenir une configuration fonctionnelle :

```bash
prx onboard --quick --provider ollama
```

### Apres la configuration

Une fois la configuration terminee, vous pouvez :

```bash
# Verifier la configuration
prx doctor

# Commencer a discuter
prx chat

# Ajouter d'autres canaux
prx channel add

# Demarrer le daemon complet
prx daemon
```

### Voir aussi

- [Demarrage rapide](/fr/prx/getting-started/quickstart) -- guide de demarrage rapide
- [Apercu de la configuration](/fr/prx/config/) -- format et options du fichier de configuration
- [prx config](#config) -- modifier la configuration apres la configuration initiale
- [prx channel](#channel) -- ajouter des canaux apres la configuration

---

## prx agent {#agent}

Executer une interaction LLM en un tour. L'agent traite un prompt, retourne la reponse et se termine. Concu pour le scripting, le piping et l'integration avec d'autres outils.

### Utilisation

```bash
prx agent [OPTIONS] [PROMPT]
```

Si `PROMPT` est omis, l'entree est lue depuis stdin.

### Options

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--provider` | `-P` | defaut config | Fournisseur LLM a utiliser |
| `--model` | `-m` | defaut fournisseur | Identifiant du modele |
| `--system` | `-s` | | Prompt systeme personnalise |
| `--file` | `-f` | | Joindre un fichier au contexte du prompt |
| `--no-tools` | | `false` | Desactiver l'utilisation des outils |
| `--no-memory` | | `false` | Desactiver les lectures et ecritures memoire |
| `--json` | `-j` | `false` | Sortie de la reponse JSON brute |
| `--temperature` | `-t` | defaut fournisseur | Temperature d'echantillonnage (0.0 - 2.0) |
| `--max-tokens` | | defaut fournisseur | Nombre maximum de tokens de reponse |
| `--timeout` | | `120` | Delai d'attente en secondes |

### Exemples

```bash
# Question simple
prx agent "What is the capital of France?"

# Rediriger du contenu pour analyse
cat error.log | prx agent "Summarize these errors"

# Joindre un fichier
prx agent -f report.pdf "Summarize the key findings"

# Utiliser un modele specifique
prx agent -P anthropic -m claude-sonnet-4-20250514 "Explain quantum entanglement"

# Sortie JSON pour le scripting
prx agent --json "List 5 programming languages" | jq '.content'

# Enchainer avec d'autres commandes
git diff HEAD~1 | prx agent "Write a commit message for this diff"
```

### Stdin vs argument

Le prompt peut etre fourni comme argument positionnel ou via stdin. Lorsque les deux sont presents, ils sont concatenes (contenu stdin en premier, puis l'argument comme instructions).

```bash
# Argument seul
prx agent "Hello"

# Stdin seul
echo "Hello" | prx agent

# Les deux : stdin comme contexte, argument comme instruction
cat data.csv | prx agent "Find anomalies in this dataset"
```

### Pieces jointes

Le drapeau `--file` ajoute le contenu d'un fichier au contexte du prompt. Plusieurs fichiers peuvent etre joints :

```bash
prx agent -f src/main.rs -f src/lib.rs "Review this code for bugs"
```

Les types de fichiers pris en charge incluent les fichiers texte, les PDF, les images (pour les modeles compatibles vision) et les formats de documents courants.

### Codes de sortie

| Code | Signification |
|------|---------------|
| `0` | Succes |
| `1` | Erreur generale (configuration invalide, echec reseau) |
| `2` | Delai d'attente depasse |
| `3` | Erreur du fournisseur (limite de debit, echec d'authentification) |

### Voir aussi

- [prx chat](#chat) -- chat interactif multi-tours
- [Apercu des fournisseurs](/fr/prx/providers/) -- fournisseurs LLM pris en charge
- [Apercu des outils](/fr/prx/tools/) -- outils disponibles pendant l'execution de l'agent

---

## prx chat {#chat}

Demarrer une session de chat interactive dans le terminal avec des reponses en streaming, un historique de conversation et un acces complet aux outils.

### Utilisation

```bash
prx chat [OPTIONS]
```

### Options

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--provider` | `-P` | defaut config | Fournisseur LLM a utiliser (ex. `anthropic`, `openai`, `ollama`) |
| `--model` | `-m` | defaut fournisseur | Identifiant du modele (ex. `claude-sonnet-4-20250514`, `gpt-4o`) |
| `--system` | `-s` | | Prompt systeme personnalise (remplace la config) |
| `--session` | `-S` | nouvelle session | Reprendre une session nommee |
| `--no-tools` | | `false` | Desactiver l'utilisation des outils pour cette session |
| `--no-memory` | | `false` | Desactiver les lectures et ecritures memoire |
| `--no-stream` | | `false` | Attendre la reponse complete au lieu du streaming |
| `--max-turns` | | illimite | Nombre maximum de tours de conversation avant sortie automatique |
| `--temperature` | `-t` | defaut fournisseur | Temperature d'echantillonnage (0.0 - 2.0) |

### Controles interactifs

Une fois dans la session de chat, les raccourcis clavier suivants sont disponibles :

| Touche | Action |
|--------|--------|
| `Enter` | Envoyer le message |
| `Shift+Enter` ou `\` puis `Enter` | Nouvelle ligne (saisie multi-lignes) |
| `Up` / `Down` | Naviguer dans l'historique des messages |
| `Ctrl+C` | Annuler la generation en cours |
| `Ctrl+D` | Quitter la session de chat |
| `Ctrl+L` | Effacer l'ecran |

### Commandes slash

Tapez ces commandes directement dans le champ de saisie du chat :

| Commande | Description |
|----------|-------------|
| `/help` | Afficher les commandes disponibles |
| `/model <name>` | Changer de modele en cours de session |
| `/provider <name>` | Changer de fournisseur en cours de session |
| `/system <prompt>` | Mettre a jour le prompt systeme |
| `/clear` | Effacer l'historique de conversation |
| `/save [name]` | Sauvegarder la session en cours |
| `/load <name>` | Charger une session sauvegardee |
| `/sessions` | Lister les sessions sauvegardees |
| `/tools` | Lister les outils disponibles |
| `/exit` | Quitter le chat |

### Exemples

```bash
# Demarrer avec les parametres par defaut
prx chat

# Utiliser un modele specifique
prx chat --provider anthropic --model claude-sonnet-4-20250514

# Reprendre une session precedente
prx chat --session project-planning

# Question rapide avec un modele local
prx chat --provider ollama --model llama3

# Limiter a 10 tours (utile pour les workflows scriptes)
prx chat --max-turns 10
```

### Gestion des sessions

Les sessions de chat sont automatiquement sauvegardees a la sortie. Chaque session enregistre :

- Les messages de conversation (utilisateur + assistant)
- Les appels d'outils et leurs resultats
- Le fournisseur et le modele utilises
- L'horodatage et la duree

Les sessions sont stockees dans le repertoire de donnees PRX (`~/.local/share/prx/sessions/` par defaut).

```bash
# Lister toutes les sessions
prx chat --session ""  # un nom vide liste les sessions

# Reprendre par nom
prx chat --session my-project
```

### Saisie multi-lignes

Pour les prompts plus longs, utilisez le mode multi-lignes. Appuyez sur `Shift+Enter` pour inserer un saut de ligne sans envoyer. L'indicateur de prompt passe de `>` a `...` pour montrer que vous etes en mode multi-lignes.

Alternativement, redirigez l'entree depuis un fichier :

```bash
# Le chat s'ouvre toujours de maniere interactive, avec le contenu du fichier comme premier message
prx chat < prompt.txt
```

### Remplacement du fournisseur et du modele

Les drapeaux `--provider` et `--model` remplacent les valeurs par defaut de votre fichier de configuration pour la duree de la session. Vous pouvez egalement changer en cours de session en utilisant les commandes slash.

```bash
# Demarrer avec OpenAI, basculer vers Anthropic en cours de conversation
prx chat --provider openai
# Dans le chat : /provider anthropic
# Dans le chat : /model claude-sonnet-4-20250514
```

### Voir aussi

- [prx agent](#agent) -- mode non interactif en un tour
- [Apercu des fournisseurs](/fr/prx/providers/) -- fournisseurs LLM pris en charge
- [Apercu de la memoire](/fr/prx/memory/) -- fonctionnement de la memoire dans les conversations
- [Apercu des outils](/fr/prx/tools/) -- outils disponibles pendant le chat

---

## prx daemon {#daemon}

Demarrer le runtime complet PRX. Le processus daemon gere tous les sous-systemes persistants : la passerelle HTTP/WebSocket, les connexions aux canaux de messagerie, le planificateur cron et le moteur d'auto-evolution.

### Utilisation

```bash
prx daemon [OPTIONS]
```

### Options

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Chemin vers le fichier de configuration |
| `--port` | `-p` | `3120` | Port d'ecoute de la passerelle |
| `--host` | `-H` | `127.0.0.1` | Adresse de liaison de la passerelle |
| `--log-level` | `-l` | `info` | Niveau de verbosity des logs : `trace`, `debug`, `info`, `warn`, `error` |
| `--no-evolution` | | `false` | Desactiver le moteur d'auto-evolution |
| `--no-cron` | | `false` | Desactiver le planificateur cron |
| `--no-gateway` | | `false` | Desactiver la passerelle HTTP/WS |
| `--pid-file` | | | Ecrire le PID dans le fichier specifie |

### Ce que le daemon demarre

Au lancement, `prx daemon` initialise les sous-systemes suivants dans l'ordre :

1. **Chargeur de configuration** -- lit et valide le fichier de configuration
2. **Backend memoire** -- se connecte au stockage memoire configure (markdown, SQLite ou PostgreSQL)
3. **Serveur de passerelle** -- demarre le serveur HTTP/WebSocket sur l'hote et le port configures
4. **Gestionnaire de canaux** -- connecte tous les canaux de messagerie actives (Telegram, Discord, Slack, etc.)
5. **Planificateur cron** -- charge et active les taches planifiees
6. **Moteur d'auto-evolution** -- demarre le pipeline d'evolution L1/L2/L3 (si active)

### Exemples

```bash
# Demarrer avec les parametres par defaut
prx daemon

# Lier a toutes les interfaces sur le port 8080
prx daemon --host 0.0.0.0 --port 8080

# Demarrer avec la journalisation debug
prx daemon --log-level debug

# Demarrer sans evolution (utile pour le debogage)
prx daemon --no-evolution

# Utiliser un fichier de configuration personnalise
prx daemon --config /etc/prx/production.toml
```

### Signaux

Le daemon repond aux signaux Unix pour le controle en cours d'execution :

| Signal | Comportement |
|--------|--------------|
| `SIGHUP` | Recharger le fichier de configuration sans redemarrer. Les canaux et les taches cron sont reconcilies avec la nouvelle configuration. |
| `SIGTERM` | Arret gracieux. Termine les requetes en cours, deconnecte proprement les canaux et vide les ecritures memoire en attente. |
| `SIGINT` | Identique a `SIGTERM` (Ctrl+C). |

```bash
# Recharger la configuration sans redemarrage
kill -HUP $(cat /var/run/prx.pid)

# Arret gracieux
kill -TERM $(cat /var/run/prx.pid)
```

### Execution en tant que service systemd

La methode recommandee pour executer le daemon en production est via systemd. Utilisez [`prx service install`](#service) pour generer et installer le fichier d'unite automatiquement, ou creez-en un manuellement :

```ini
[Unit]
Description=PRX AI Agent Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/prx daemon --config /etc/prx/config.toml
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
User=prx
Group=prx
RuntimeDirectory=prx
StateDirectory=prx

# Renforcement
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/prx /var/log/prx

[Install]
WantedBy=multi-user.target
```

```bash
# Installer et demarrer le service
prx service install
prx service start

# Ou manuellement
sudo systemctl enable --now prx
```

### Journalisation

Le daemon ecrit ses logs sur stderr par defaut. Dans un environnement systemd, les logs sont captures par le journal :

```bash
# Suivre les logs du daemon
journalctl -u prx -f

# Afficher les logs de la derniere heure
journalctl -u prx --since "1 hour ago"
```

Activez la journalisation structuree JSON en ajoutant `log_format = "json"` au fichier de configuration pour l'integration avec les agregateurs de logs.

### Verification de sante

Pendant que le daemon est en cours d'execution, utilisez [`prx doctor`](#doctor) ou interrogez le point de terminaison de sante de la passerelle :

```bash
# Diagnostics CLI
prx doctor

# Point de terminaison de sante HTTP
curl http://127.0.0.1:3120/health
```

### Voir aussi

- [prx gateway](#gateway) -- passerelle autonome sans canaux ni cron
- [prx service](#service) -- gestion des services systemd/OpenRC
- [prx doctor](#doctor) -- diagnostics du daemon
- [Apercu de la configuration](/fr/prx/config/) -- reference du fichier de configuration
- [Apercu de l'auto-evolution](/fr/prx/self-evolution/) -- details du moteur d'evolution

---

## prx gateway {#gateway}

Demarrer le serveur de passerelle HTTP/WebSocket en tant que processus autonome. Contrairement a [`prx daemon`](#daemon), cette commande ne demarre que la passerelle -- pas de canaux, de planificateur cron ni de moteur d'evolution.

Cela est utile pour les deploiements ou vous souhaitez exposer l'API PRX sans le daemon complet, ou lorsque vous executez les canaux et la planification en tant que processus separes.

### Utilisation

```bash
prx gateway [OPTIONS]
```

### Options

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Chemin vers le fichier de configuration |
| `--port` | `-p` | `3120` | Port d'ecoute |
| `--host` | `-H` | `127.0.0.1` | Adresse de liaison |
| `--log-level` | `-l` | `info` | Niveau de verbosity des logs : `trace`, `debug`, `info`, `warn`, `error` |
| `--cors-origin` | | `*` | Origines CORS autorisees (separees par des virgules) |
| `--tls-cert` | | | Chemin vers le fichier de certificat TLS |
| `--tls-key` | | | Chemin vers la cle privee TLS |

### Points de terminaison

La passerelle expose les groupes de points de terminaison suivants :

| Chemin | Methode | Description |
|--------|---------|-------------|
| `/health` | GET | Verification de sante (retourne `200 OK`) |
| `/api/v1/chat` | POST | Envoyer un message de chat |
| `/api/v1/chat/stream` | POST | Envoyer un message de chat (streaming SSE) |
| `/api/v1/sessions` | GET, POST | Gestion des sessions |
| `/api/v1/sessions/:id` | GET, DELETE | Operations sur une session unique |
| `/api/v1/tools` | GET | Lister les outils disponibles |
| `/api/v1/memory` | GET, POST | Operations memoire |
| `/ws` | WS | Point de terminaison WebSocket pour la communication en temps reel |
| `/webhooks/:channel` | POST | Recepteur de webhooks entrants pour les canaux |

Consultez [API HTTP de la passerelle](/fr/prx/gateway/#http-api) et [WebSocket de la passerelle](/fr/prx/gateway/#websocket) pour la documentation complete de l'API.

### Exemples

```bash
# Demarrer sur le port par defaut
prx gateway

# Lier a toutes les interfaces sur le port 8080
prx gateway --host 0.0.0.0 --port 8080

# Avec TLS
prx gateway --tls-cert /etc/prx/cert.pem --tls-key /etc/prx/key.pem

# Restreindre CORS
prx gateway --cors-origin "https://app.example.com,https://admin.example.com"

# Journalisation debug
prx gateway --log-level debug
```

### Derriere un proxy inverse

En production, placez la passerelle derriere un proxy inverse (Nginx, Caddy, etc.) pour la terminaison TLS et l'equilibrage de charge :

```
# Exemple Caddy
api.example.com {
    reverse_proxy localhost:3120
}
```

```nginx
# Exemple Nginx
server {
    listen 443 ssl;
    server_name api.example.com;

    location / {
        proxy_pass http://127.0.0.1:3120;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

### Signaux

| Signal | Comportement |
|--------|--------------|
| `SIGHUP` | Recharger la configuration |
| `SIGTERM` | Arret gracieux (termine les requetes en cours) |

### Voir aussi

- [prx daemon](#daemon) -- runtime complet (passerelle + canaux + cron + evolution)
- [Apercu de la passerelle](/fr/prx/gateway/) -- architecture de la passerelle
- [API HTTP de la passerelle](/fr/prx/gateway/#http-api) -- reference de l'API REST
- [WebSocket de la passerelle](/fr/prx/gateway/#websocket) -- protocole WebSocket

---

## prx channel {#channel}

Gerer les canaux de messagerie auxquels PRX se connecte. Les canaux sont les ponts entre les plateformes de messagerie (Telegram, Discord, Slack, etc.) et le runtime de l'agent PRX.

### Utilisation

```bash
prx channel <SOUS-COMMANDE> [OPTIONS]
```

### Sous-commandes

#### `prx channel list`

Lister tous les canaux configures et leur etat actuel.

```bash
prx channel list [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--json` | `-j` | `false` | Sortie au format JSON |
| `--verbose` | `-v` | `false` | Afficher les informations detaillees de connexion |

**Exemple de sortie :**

```
 Name         Type       Status      Uptime
 telegram-main  telegram   connected   3d 14h
 discord-dev    discord    connected   3d 14h
 slack-team     slack      error       --
 cli            cli        stopped     --
```

#### `prx channel add`

Ajouter une nouvelle configuration de canal de maniere interactive ou via des drapeaux.

```bash
prx channel add [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--type` | `-t` | | Type de canal (ex. `telegram`, `discord`, `slack`) |
| `--name` | `-n` | genere automatiquement | Nom d'affichage du canal |
| `--token` | | | Token du bot ou cle API |
| `--enabled` | | `true` | Activer le canal immediatement |
| `--interactive` | `-i` | `true` | Utiliser l'assistant interactif |

```bash
# Mode interactif (invites guidees)
prx channel add

# Non interactif avec drapeaux
prx channel add --type telegram --name my-bot --token "123456:ABC-DEF"
```

#### `prx channel remove`

Supprimer une configuration de canal.

```bash
prx channel remove <NOM> [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--force` | `-f` | `false` | Ignorer l'invite de confirmation |

```bash
prx channel remove slack-team
prx channel remove slack-team --force
```

#### `prx channel start`

Demarrer (ou redemarrer) un canal specifique sans redemarrer le daemon.

```bash
prx channel start <NOM>
```

```bash
# Redemarrer un canal en erreur
prx channel start slack-team
```

Cette commande envoie un message de controle au daemon en cours d'execution. Le daemon doit etre en marche pour que cette commande fonctionne.

#### `prx channel doctor`

Lancer des diagnostics sur les connexions des canaux. Verifie la validite des tokens, la connectivite reseau, les URL de webhooks et les permissions.

```bash
prx channel doctor [NOM]
```

Si `NOM` est omis, tous les canaux sont verifies.

```bash
# Verifier tous les canaux
prx channel doctor

# Verifier un canal specifique
prx channel doctor telegram-main
```

**Exemple de sortie :**

```
 telegram-main
   Token valid ...................... OK
   API reachable ................... OK
   Webhook URL configured ......... OK
   Bot permissions ................. OK (read, send, edit, delete)

 slack-team
   Token valid ...................... OK
   API reachable ................... FAIL (timeout after 5s)
   Suggestion: Check network connectivity or Slack API status
```

### Exemples

```bash
# Workflow complet : ajouter, verifier, demarrer
prx channel add --type discord --name dev-server --token "MTIz..."
prx channel doctor dev-server
prx channel start dev-server

# Lister les canaux en JSON pour le scripting
prx channel list --json | jq '.[] | select(.status == "error")'
```

### Voir aussi

- [Apercu des canaux](/fr/prx/channels/) -- documentation detaillee des canaux
- [prx daemon](#daemon) -- le daemon qui execute les connexions aux canaux
- [prx doctor](#doctor) -- diagnostics complets du systeme incluant les canaux

---

## prx cron {#cron}

Gerer les taches planifiees qui s'executent sur le planificateur cron PRX. Les taches cron peuvent executer des prompts LLM, des commandes shell ou des invocations d'outils selon un calendrier defini.

### Utilisation

```bash
prx cron <SOUS-COMMANDE> [OPTIONS]
```

### Sous-commandes

#### `prx cron list`

Lister toutes les taches cron configurees et leur etat.

```bash
prx cron list [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--json` | `-j` | `false` | Sortie au format JSON |
| `--verbose` | `-v` | `false` | Afficher les details complets de la tache incluant l'expression de planification |

**Exemple de sortie :**

```
 ID   Name               Schedule       Status    Last Run           Next Run
 1    daily-summary      0 9 * * *      active    2026-03-20 09:00   2026-03-21 09:00
 2    backup-memory      0 */6 * * *    active    2026-03-21 06:00   2026-03-21 12:00
 3    weekly-report      0 10 * * 1     paused    2026-03-17 10:00   --
```

#### `prx cron add`

Ajouter une nouvelle tache cron.

```bash
prx cron add [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--name` | `-n` | requis | Nom de la tache |
| `--schedule` | `-s` | requis | Expression cron (5 ou 6 champs) |
| `--prompt` | `-p` | | Prompt LLM a executer |
| `--command` | `-c` | | Commande shell a executer |
| `--channel` | | | Canal ou envoyer la sortie |
| `--provider` | `-P` | defaut config | Fournisseur LLM pour les taches de type prompt |
| `--model` | `-m` | defaut fournisseur | Modele pour les taches de type prompt |
| `--enabled` | | `true` | Activer la tache immediatement |

Soit `--prompt`, soit `--command` doit etre fourni.

```bash
# Planifier un resume quotidien
prx cron add \
  --name "daily-summary" \
  --schedule "0 9 * * *" \
  --prompt "Summarize the most important news today" \
  --channel telegram-main

# Planifier une commande de sauvegarde
prx cron add \
  --name "backup-memory" \
  --schedule "0 */6 * * *" \
  --command "prx memory export --format json > /backup/memory-$(date +%Y%m%d%H%M).json"

# Rapport hebdomadaire chaque lundi a 10h
prx cron add \
  --name "weekly-report" \
  --schedule "0 10 * * 1" \
  --prompt "Generate a weekly activity report from memory" \
  --channel slack-team
```

#### `prx cron remove`

Supprimer une tache cron par ID ou par nom.

```bash
prx cron remove <ID|NOM> [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--force` | `-f` | `false` | Ignorer l'invite de confirmation |

```bash
prx cron remove daily-summary
prx cron remove 1 --force
```

#### `prx cron pause`

Mettre en pause une tache cron. La tache reste configuree mais ne s'executera pas tant qu'elle n'est pas reprise.

```bash
prx cron pause <ID|NOM>
```

```bash
prx cron pause weekly-report
```

#### `prx cron resume`

Reprendre une tache cron en pause.

```bash
prx cron resume <ID|NOM>
```

```bash
prx cron resume weekly-report
```

### Format des expressions cron

PRX utilise les expressions cron standard a 5 champs :

```
 ┌───────── minute (0-59)
 │ ┌───────── heure (0-23)
 │ │ ┌───────── jour du mois (1-31)
 │ │ │ ┌───────── mois (1-12)
 │ │ │ │ ┌───────── jour de la semaine (0-7, 0 et 7 = dimanche)
 │ │ │ │ │
 * * * * *
```

Exemples courants :

| Expression | Description |
|------------|-------------|
| `0 9 * * *` | Chaque jour a 9h00 |
| `*/15 * * * *` | Toutes les 15 minutes |
| `0 */6 * * *` | Toutes les 6 heures |
| `0 10 * * 1` | Chaque lundi a 10h00 |
| `0 0 1 * *` | Le premier jour de chaque mois a minuit |

### Voir aussi

- [Apercu de la planification](/fr/prx/cron/) -- architecture cron et heartbeat
- [Taches cron](/fr/prx/cron/#tasks) -- types de taches et details d'execution
- [prx daemon](#daemon) -- le daemon qui execute le planificateur cron

---

## prx evolution {#evolution}

Inspecter et controler le moteur d'auto-evolution. PRX prend en charge trois niveaux d'evolution autonome : L1 (memoire), L2 (prompts) et L3 (strategies). Cette commande vous permet de verifier l'etat de l'evolution, consulter l'historique, mettre a jour la configuration et declencher des cycles d'evolution manuels.

### Utilisation

```bash
prx evolution <SOUS-COMMANDE> [OPTIONS]
```

### Sous-commandes

#### `prx evolution status`

Afficher l'etat actuel du moteur d'evolution.

```bash
prx evolution status [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--json` | `-j` | `false` | Sortie au format JSON |

**Exemple de sortie :**

```
 Evolution Engine Status
 ───────────────────────
 Engine:    running
 L1 Memory:    enabled   (last: 2h ago, next: in 4h)
 L2 Prompt:    enabled   (last: 1d ago, next: in 23h)
 L3 Strategy:  disabled
 Total cycles: 142
 Rollbacks:    3
```

#### `prx evolution history`

Afficher le journal de l'historique d'evolution.

```bash
prx evolution history [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--limit` | `-n` | `20` | Nombre d'entrees a afficher |
| `--level` | `-l` | tous | Filtrer par niveau : `l1`, `l2`, `l3` |
| `--json` | `-j` | `false` | Sortie au format JSON |

```bash
# Afficher les 10 dernieres evolutions L2
prx evolution history --limit 10 --level l2
```

**Exemple de sortie :**

```
 Time                Level  Action                          Status
 2026-03-21 08:00    L1     memory consolidation            success
 2026-03-20 20:00    L1     memory consolidation            success
 2026-03-20 09:00    L2     prompt refinement (system)      success
 2026-03-19 14:22    L2     prompt refinement (tool-use)    rolled back
```

#### `prx evolution config`

Voir ou mettre a jour la configuration d'evolution.

```bash
prx evolution config [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--set` | | | Definir une valeur de configuration (ex. `--set l1.enabled=true`) |
| `--json` | `-j` | `false` | Sortie au format JSON |

```bash
# Voir la configuration actuelle
prx evolution config

# Activer l'evolution de strategies L3
prx evolution config --set l3.enabled=true

# Definir l'intervalle L1 a 2 heures
prx evolution config --set l1.interval=7200
```

#### `prx evolution trigger`

Declencher manuellement un cycle d'evolution.

```bash
prx evolution trigger [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--level` | `-l` | `l1` | Niveau d'evolution a declencher : `l1`, `l2`, `l3` |
| `--dry-run` | | `false` | Previsualiser l'evolution sans appliquer les modifications |

```bash
# Declencher l'evolution memoire L1
prx evolution trigger --level l1

# Previsualiser une evolution de prompts L2
prx evolution trigger --level l2 --dry-run
```

### Niveaux d'evolution

| Niveau | Cible | Description |
|--------|-------|-------------|
| **L1** | Memoire | Consolide, deduplique et organise les entrees memoire |
| **L2** | Prompts | Affine les prompts systeme et les instructions d'utilisation des outils en fonction des schemas d'interaction |
| **L3** | Strategies | Adapte les strategies comportementales de haut niveau (necessite une activation explicite) |

Toutes les modifications d'evolution sont reversibles. Le moteur maintient un historique de retour en arriere et revient automatiquement aux modifications qui causent une degradation des performances.

### Voir aussi

- [Apercu de l'auto-evolution](/fr/prx/self-evolution/) -- architecture et concepts
- [L1 : Evolution memoire](/fr/prx/self-evolution/#l1-memory) -- details de la consolidation memoire
- [L2 : Evolution des prompts](/fr/prx/self-evolution/#l2-prompt) -- pipeline d'affinage des prompts
- [L3 : Evolution des strategies](/fr/prx/self-evolution/#l3-strategy) -- adaptation des strategies
- [Securite de l'evolution](/fr/prx/self-evolution/pipeline#safety) -- mecanismes de retour en arriere et de securite

---

## prx auth {#auth}

Gerer les profils d'authentification OAuth. PRX utilise les flux OAuth2 pour les fournisseurs et services qui les prennent en charge (GitHub Copilot, Google Gemini, etc.). Les profils d'authentification stockent les tokens de maniere securisee dans le stockage de secrets PRX.

### Utilisation

```bash
prx auth <SOUS-COMMANDE> [OPTIONS]
```

### Sous-commandes

#### `prx auth login`

S'authentifier aupres d'un fournisseur ou d'un service.

```bash
prx auth login [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--provider` | `-P` | | Fournisseur aupres duquel s'authentifier (ex. `github-copilot`, `google-gemini`) |
| `--profile` | | `default` | Profil nomme pour plusieurs comptes |
| `--browser` | | `true` | Ouvrir le navigateur pour le flux OAuth |
| `--device-code` | | `false` | Utiliser le flux de code d'appareil (pour les environnements sans interface graphique) |

```bash
# Se connecter a GitHub Copilot
prx auth login --provider github-copilot

# Flux de code d'appareil (sans navigateur)
prx auth login --provider github-copilot --device-code

# Se connecter avec un profil nomme
prx auth login --provider google-gemini --profile work
```

Le flux de connexion :

1. PRX ouvre un navigateur (ou affiche un code d'appareil) vers la page de consentement OAuth du fournisseur
2. Vous autorisez PRX dans le navigateur
3. PRX recoit et stocke de maniere securisee les tokens d'acces et de rafraichissement
4. Le token est automatiquement utilise pour les appels API subsequents

#### `prx auth refresh`

Rafraichir manuellement un token d'acces expire.

```bash
prx auth refresh [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--provider` | `-P` | tous | Fournisseur a rafraichir (rafraichit tous si omis) |
| `--profile` | | `default` | Profil nomme a rafraichir |

```bash
# Rafraichir tous les tokens de fournisseurs
prx auth refresh

# Rafraichir un fournisseur specifique
prx auth refresh --provider github-copilot
```

::: tip
Le rafraichissement des tokens se fait automatiquement pendant le fonctionnement normal. Utilisez cette commande uniquement pour le depannage des problemes d'authentification.
:::

#### `prx auth logout`

Supprimer les identifiants stockes pour un fournisseur.

```bash
prx auth logout [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--provider` | `-P` | | Fournisseur dont se deconnecter (requis) |
| `--profile` | | `default` | Profil nomme dont se deconnecter |
| `--all` | | `false` | Se deconnecter de tous les fournisseurs et profils |

```bash
# Se deconnecter de GitHub Copilot
prx auth logout --provider github-copilot

# Se deconnecter de tout
prx auth logout --all
```

### Profils d'authentification

Les profils permettent d'avoir plusieurs comptes pour le meme fournisseur. Cela est utile lorsque vous avez des comptes professionnels et personnels distincts.

```bash
# Se connecter avec deux comptes Google differents
prx auth login --provider google-gemini --profile personal
prx auth login --provider google-gemini --profile work

# Utiliser un profil specifique dans le chat
prx chat --provider google-gemini  # utilise le profil "default"
```

Definissez le profil actif par fournisseur dans le fichier de configuration :

```toml
[providers.google-gemini]
auth_profile = "work"
```

### Stockage des tokens

Les tokens sont chiffres en utilisant le chiffrement ChaCha20-Poly1305 et stockes dans le stockage de secrets PRX a `~/.local/share/prx/secrets/`. La cle de chiffrement est derivee de l'identite de la machine.

### Voir aussi

- [Apercu de l'authentification](/fr/prx/auth/) -- architecture d'authentification
- [Flux OAuth2](/fr/prx/auth/#oauth2) -- documentation detaillee du flux OAuth2
- [Profils d'authentification](/fr/prx/auth/#profiles) -- gestion des profils
- [Stockage de secrets](/fr/prx/security/#secrets) -- comment les tokens sont stockes de maniere securisee

---

## prx config {#config}

Lire, ecrire, valider et transformer le fichier de configuration PRX sans editer le TOML a la main.

### Utilisation

```bash
prx config <SOUS-COMMANDE> [OPTIONS]
```

### Sous-commandes

#### `prx config get`

Lire une valeur de configuration par son chemin de cle en notation pointee.

```bash
prx config get <CLE> [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Chemin du fichier de configuration |
| `--json` | `-j` | `false` | Sortie de la valeur au format JSON |

```bash
# Obtenir le fournisseur par defaut
prx config get providers.default

# Obtenir le port de la passerelle
prx config get gateway.port

# Obtenir une section entiere en JSON
prx config get providers --json
```

#### `prx config set`

Definir une valeur de configuration.

```bash
prx config set <CLE> <VALEUR> [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Chemin du fichier de configuration |

```bash
# Changer le fournisseur par defaut
prx config set providers.default "anthropic"

# Changer le port de la passerelle
prx config set gateway.port 8080

# Definir un booleen
prx config set evolution.l1.enabled true

# Definir une valeur imbriquee
prx config set providers.anthropic.default_model "claude-sonnet-4-20250514"
```

#### `prx config schema`

Afficher le schema JSON complet de la configuration. Utile pour l'autocompletion dans les editeurs et la validation.

```bash
prx config schema [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--output` | `-o` | stdout | Ecrire le schema dans un fichier |
| `--format` | | `json` | Format de sortie : `json` ou `yaml` |

```bash
# Afficher le schema sur stdout
prx config schema

# Sauvegarder le schema pour l'integration editeur
prx config schema --output ~/.config/prx/schema.json
```

#### `prx config split`

Scinder un fichier de configuration monolithique en fichiers par section. Cela cree un repertoire de configuration avec des fichiers separes pour les fournisseurs, les canaux, le cron, etc.

```bash
prx config split [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Fichier de configuration source |
| `--output-dir` | `-o` | `~/.config/prx/config.d/` | Repertoire de sortie |

```bash
prx config split

# Resultat :
# ~/.config/prx/config.d/
#   providers.toml
#   channels.toml
#   cron.toml
#   memory.toml
#   evolution.toml
#   gateway.toml
#   security.toml
```

#### `prx config merge`

Fusionner un repertoire de configuration scinde en un seul fichier.

```bash
prx config merge [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--input-dir` | `-i` | `~/.config/prx/config.d/` | Repertoire source |
| `--output` | `-o` | `~/.config/prx/config.toml` | Fichier de sortie |
| `--force` | `-f` | `false` | Ecraser le fichier de sortie existant |

```bash
prx config merge --output /etc/prx/config.toml --force
```

### Exemples

```bash
# Inspection rapide de la configuration
prx config get .  # afficher toute la configuration

# Mettre a jour la cle du fournisseur
prx config set providers.anthropic.api_key "sk-ant-..."

# Generer le schema pour VS Code
prx config schema --output ~/.config/prx/schema.json
# Puis dans VS Code settings.json :
# "json.schemas": [{"fileMatch": ["**/prx/config.toml"], "url": "./schema.json"}]

# Sauvegarder et scinder pour le controle de version
cp ~/.config/prx/config.toml ~/.config/prx/config.toml.bak
prx config split
cd ~/.config/prx/config.d && git init && git add . && git commit -m "initial config"
```

### Voir aussi

- [Apercu de la configuration](/fr/prx/config/) -- format et structure du fichier de configuration
- [Reference complete](/fr/prx/config/reference) -- toutes les options de configuration
- [Rechargement a chaud](/fr/prx/config/#hot-reload) -- rechargement de la configuration en cours d'execution
- [Variables d'environnement](/fr/prx/config/#environment) -- surcharges par variables d'environnement

---

## prx doctor {#doctor}

Lancer des diagnostics complets sur l'installation PRX. Verifie la validite de la configuration, la connectivite du daemon, la sante des canaux, l'acces a l'API des fournisseurs et la disponibilite des modeles.

### Utilisation

```bash
prx doctor [SOUS-COMMANDE] [OPTIONS]
```

### Options

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Chemin du fichier de configuration |
| `--json` | `-j` | `false` | Sortie au format JSON |
| `--verbose` | `-v` | `false` | Afficher la sortie detaillee des verifications |
| `--fix` | | `false` | Tenter de corriger automatiquement les problemes courants |

### Sous-commandes

#### `prx doctor` (sans sous-commande)

Lancer toutes les verifications diagnostiques.

```bash
prx doctor
```

**Exemple de sortie :**

```
 PRX Doctor
 ══════════════════════════════════════════

 Configuration
   Config file exists ............... OK
   Config file valid ................ OK
   Data directory writable .......... OK

 Daemon
   Daemon running ................... OK (PID 12345)
   Gateway reachable ................ OK (127.0.0.1:3120)
   Uptime ........................... 3d 14h 22m

 Providers
   anthropic ....................... OK (claude-sonnet-4-20250514)
   ollama .......................... OK (llama3, 2 models)
   openai .......................... WARN (key not configured)

 Channels
   telegram-main ................... OK (connected)
   discord-dev ..................... OK (connected)
   slack-team ...................... FAIL (auth error)

 Memory
   Backend (sqlite) ................ OK
   Entries ......................... 1,247

 Evolution
   Engine .......................... OK (running)
   Last L1 cycle ................... 2h ago

 Summary: 10 passed, 1 warning, 1 failure
```

#### `prx doctor models`

Verifier la disponibilite des modeles pour tous les fournisseurs configures.

```bash
prx doctor models [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--provider` | `-P` | tous | Verifier un fournisseur specifique uniquement |

```bash
# Verifier tous les modeles de fournisseurs
prx doctor models

# Verifier uniquement les modeles Ollama
prx doctor models --provider ollama
```

**Exemple de sortie :**

```
 Provider     Model                        Status    Latency
 anthropic    claude-sonnet-4-20250514              OK        245ms
 anthropic    claude-haiku-4-20250514               OK        189ms
 ollama       llama3                       OK        12ms
 ollama       codellama                    OK        15ms
 openai       gpt-4o                       SKIP (no key)
```

### Verifications diagnostiques

Le diagnostic lance les verifications suivantes :

| Categorie | Verification | Description |
|-----------|-------------|-------------|
| Config | Fichier existant | Le fichier de configuration est present au chemin attendu |
| Config | Syntaxe valide | Le TOML s'analyse sans erreur |
| Config | Schema valide | Toutes les valeurs correspondent aux types et plages attendus |
| Daemon | Processus en cours | Le PID du daemon est actif |
| Daemon | Passerelle accessible | Le point de terminaison de sante HTTP repond |
| Fournisseurs | Cle API configuree | Les cles API requises sont configurees |
| Fournisseurs | API accessible | L'API du fournisseur repond a une requete de test |
| Canaux | Token valide | Les tokens des bots sont acceptes |
| Canaux | Connecte | Le canal est activement connecte |
| Memoire | Backend disponible | Le stockage memoire est accessible |
| Evolution | Moteur en cours | Le moteur d'evolution est actif |

### Correction automatique

Le drapeau `--fix` tente de resoudre automatiquement les problemes courants :

- Cree les repertoires de donnees manquants
- Rafraichit les tokens OAuth expires
- Redemarrez les canaux deconnectes
- Supprime les entrees de cache invalides

```bash
prx doctor --fix
```

### Voir aussi

- [prx daemon](#daemon) -- demarrer le daemon s'il n'est pas en cours d'execution
- [prx channel doctor](#channel) -- diagnostics detailles des canaux
- [Depannage](/fr/prx/troubleshooting/) -- erreurs courantes et solutions
- [Guide de diagnostic](/fr/prx/troubleshooting/#diagnostics) -- diagnostics approfondis

---

## prx service {#service}

Installer, demarrer, arreter et verifier l'etat de PRX en tant que service systeme. Prend en charge a la fois systemd (la plupart des distributions Linux) et OpenRC (Alpine, Gentoo).

### Utilisation

```bash
prx service <SOUS-COMMANDE> [OPTIONS]
```

### Sous-commandes

#### `prx service install`

Generer et installer un fichier d'unite de service pour le systeme d'init actuel.

```bash
prx service install [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Chemin du fichier de configuration pour le service |
| `--user` | `-u` | utilisateur actuel | Utilisateur sous lequel executer le service |
| `--group` | `-g` | groupe actuel | Groupe sous lequel executer le service |
| `--bin-path` | | auto-detecte | Chemin vers le binaire `prx` |
| `--enable` | | `false` | Activer le service pour demarrer au boot |
| `--user-service` | | `false` | Installer en tant que service systemd utilisateur (pas besoin de sudo) |

```bash
# Installer en tant que service systeme (necessite sudo)
sudo prx service install --user prx --group prx --enable

# Installer en tant que service utilisateur (sans sudo)
prx service install --user-service --enable

# Installer avec un chemin de configuration personnalise
sudo prx service install --config /etc/prx/config.toml --user prx
```

La commande d'installation :

1. Detecte le systeme d'init (systemd ou OpenRC)
2. Genere le fichier de service approprie
3. L'installe au bon emplacement (`/etc/systemd/system/prx.service` ou `/etc/init.d/prx`)
4. Active optionnellement le service pour le boot

#### `prx service start`

Demarrer le service PRX.

```bash
prx service start
```

```bash
# Service systeme
sudo prx service start

# Service utilisateur
prx service start
```

#### `prx service stop`

Arreter gracieusement le service PRX.

```bash
prx service stop
```

```bash
sudo prx service stop
```

#### `prx service status`

Afficher l'etat actuel du service.

```bash
prx service status [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--json` | `-j` | `false` | Sortie au format JSON |

**Exemple de sortie :**

```
 PRX Service Status
 ──────────────────
 State:      running
 PID:        12345
 Uptime:     3d 14h 22m
 Memory:     42 MB
 Init:       systemd
 Unit:       prx.service
 Enabled:    yes (start on boot)
 Config:     /etc/prx/config.toml
 Log:        journalctl -u prx
```

### Fichiers d'unite generes

#### systemd

Le fichier d'unite systemd genere inclut des directives de renforcement pour la production :

```ini
[Unit]
Description=PRX AI Agent Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/prx daemon --config /etc/prx/config.toml
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
User=prx
Group=prx
RuntimeDirectory=prx
StateDirectory=prx
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/prx /var/log/prx

[Install]
WantedBy=multi-user.target
```

#### OpenRC

```bash
#!/sbin/openrc-run

name="PRX AI Agent Daemon"
command="/usr/local/bin/prx"
command_args="daemon --config /etc/prx/config.toml"
command_user="prx:prx"
pidfile="/run/prx.pid"
start_stop_daemon_args="--background --make-pidfile"

depend() {
    need net
    after firewall
}
```

### Service au niveau utilisateur

Pour les deploiements mono-utilisateur, installez en tant que service systemd utilisateur. Cela ne necessite pas de privileges root :

```bash
prx service install --user-service --enable

# Gerer avec systemctl --user
systemctl --user status prx
systemctl --user restart prx
journalctl --user -u prx -f
```

### Voir aussi

- [prx daemon](#daemon) -- configuration du daemon et signaux
- [prx doctor](#doctor) -- verifier la sante du service
- [Apercu de la configuration](/fr/prx/config/) -- reference du fichier de configuration

---

## prx skills {#skills}

Gerer les competences -- des paquets de capacites modulaires qui etendent ce que l'agent PRX peut faire. Les competences regroupent des prompts, des configurations d'outils et des plugins WASM en unites installables.

### Utilisation

```bash
prx skills <SOUS-COMMANDE> [OPTIONS]
```

### Sous-commandes

#### `prx skills list`

Lister les competences installees et les competences disponibles depuis le registre.

```bash
prx skills list [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--installed` | | `false` | Afficher uniquement les competences installees |
| `--available` | | `false` | Afficher uniquement les competences disponibles (pas encore installees) |
| `--json` | `-j` | `false` | Sortie au format JSON |

**Exemple de sortie :**

```
 Name              Version   Status      Description
 code-review       1.2.0     installed   Automated code review with context
 web-research      1.0.3     installed   Deep web research with source citing
 image-gen         0.9.1     available   Image generation via DALL-E / Stable Diffusion
 data-analysis     1.1.0     available   CSV/JSON data analysis and visualization
 git-workflow      1.0.0     installed   Git branch management and PR creation
```

#### `prx skills install`

Installer une competence depuis le registre ou un chemin local.

```bash
prx skills install <NOM|CHEMIN> [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--version` | `-v` | derniere | Version specifique a installer |
| `--force` | `-f` | `false` | Reinstaller meme si deja installe |

```bash
# Installer depuis le registre
prx skills install code-review

# Installer une version specifique
prx skills install web-research --version 1.0.2

# Installer depuis un chemin local
prx skills install ./my-custom-skill/

# Forcer la reinstallation
prx skills install code-review --force
```

#### `prx skills remove`

Desinstaller une competence.

```bash
prx skills remove <NOM> [OPTIONS]
```

| Drapeau | Court | Defaut | Description |
|---------|-------|--------|-------------|
| `--force` | `-f` | `false` | Ignorer l'invite de confirmation |

```bash
prx skills remove image-gen
prx skills remove image-gen --force
```

### Structure d'une competence

Un paquet de competence contient :

```
my-skill/
  skill.toml          # Metadonnees et configuration de la competence
  system_prompt.md    # Instructions supplementaires du prompt systeme
  tools.toml          # Definitions et permissions des outils
  plugin.wasm         # Binaire de plugin WASM optionnel
```

Le manifeste `skill.toml` :

```toml
[skill]
name = "my-skill"
version = "1.0.0"
description = "What this skill does"
author = "your-name"

[permissions]
tools = ["shell", "http_request"]
memory = true
```

### Repertoire des competences

Les competences installees sont stockees dans :

```
~/.local/share/prx/skills/
  code-review/
  web-research/
  git-workflow/
```

### Voir aussi

- [Apercu des plugins](/fr/prx/plugins/) -- systeme de plugins WASM
- [Apercu des outils](/fr/prx/tools/) -- outils integres
- [Guide du developpeur](/fr/prx/plugins/developer-guide) -- creer des plugins personnalises
