# Installation

Sylvode Webhook est distribué sous forme d'archives de release, d'image conteneur et de code source. Chaque forme contient deux exécutables : `sylvode-webhook` et l'ancien `openpr-webhook`, qui exécute le même programme et écrit une ligne de dépréciation sur stderr par processus (il ne sera pas supprimé avant la v2.0).

## Prérequis

- Une instance Sylvode en cours d'exécution, capable d'envoyer des livraisons webhook à ce service
- Pour compiler depuis les sources : une chaîne d'outils Rust prenant en charge l'édition 2024 (Rust 1.85 ou plus récent)

## Archives de release

Chaque release publie `sylvode-webhook-<platform>.tar.gz`, accompagné d'un fichier `.sha256` correspondant, pour les plateformes suivantes :

- `linux-amd64`
- `linux-arm64`
- `macos-amd64`
- `macos-arm64`

Chaque archive contient à la fois l'exécutable `sylvode-webhook` et l'exécutable `openpr-webhook`. La même archive est également publiée sous le nom `openpr-webhook-<platform>.tar.gz`, avec son propre `.sha256`. Téléchargez-les depuis la [page des releases](https://github.com/sylvode/sylvode/releases).

## Image conteneur

```bash
docker run -v ./config.toml:/etc/sylvode-webhook/config.toml:ro -p 9090:9090 \
  ghcr.io/sylvode/sylvode-webhook:latest
```

L'image exécute `/app/sylvode-webhook /etc/sylvode-webhook/config.toml` avec un utilisateur non root et expose le port `9090` ; l'adresse `listen` de votre configuration doit utiliser ce port et se lier à `0.0.0.0` pour être joignable depuis l'extérieur du conteneur. L'image contient aussi `/app/openpr-webhook` et elle est publiée sous l'ancien nom `ghcr.io/sylvode/openpr-webhook` avec le même digest. Il n'y a pas d'`ENTRYPOINT` : une `command` compose remplace donc entièrement la commande de démarrage.

Le `docker-compose.yml` du dépôt Sylvode inclut ce service sous le nom `webhook`, dans le profil compose facultatif `connectors`. Il utilise l'image `${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}`, exécute `/app/sylvode-webhook /etc/sylvode-webhook/config.toml`, monte en lecture seule sur `/etc/sylvode-webhook/config.toml` le fichier désigné par `SYLVODE_WEBHOOK_CONFIG` (par défaut `./config/sylvode-webhook.example.toml`) et est publié sur `${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}` :

```bash
docker compose --profile connectors up -d webhook
```

Le fichier d'exemple s'appelait `./config/openpr-webhook.example.toml` avant d'être renommé ; ce fichier n'existe plus, donc un `SYLVODE_WEBHOOK_CONFIG` qui le désigne encore doit être mis à jour. Lorsque la pile est démarrée par `scripts/start.sh`, celui-ci accepte toujours les anciennes variables `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` et `OPENPR_WEBHOOK_PORT` comme alternatives dépréciées, avec un avertissement ; une ancienne et une nouvelle variable définies avec des valeurs différentes sont refusées. À partir de quand le nom d'image existe et ce qu'il faut modifier dans la configuration d'exemple avant de la démarrer est décrit dans [Déploiement Docker](/fr/sylvode/deployment/docker#webhook).

## Compilation depuis les sources

Clonez le dépôt et compilez en mode release :

```bash
git clone https://github.com/sylvode/sylvode.git
cd openpr-webhook
cargo build --release
```

Les exécutables sont produits dans `target/release/sylvode-webhook` et `target/release/openpr-webhook`.

### Dépendances

Sylvode Webhook repose sur les bibliothèques principales suivantes :

| Crate | Rôle |
|-------|---------|
| `axum` 0.8 | Framework de serveur HTTP |
| `tokio` 1 | Runtime asynchrone |
| `reqwest` 0.12 (rustls) | Client HTTP pour le transfert webhook, l'API Signal et les callbacks |
| `hmac` 0.12 + `sha2` 0.10 | Signatures HMAC-SHA256 |
| `toml` 0.8 | Analyse de la configuration |
| `tokio-tungstenite` 0.28 | Client WebSocket pour le tunnel |
| `tracing` 0.1 + `tracing-subscriber` 0.3 | Journalisation |

## Fichier de configuration

Créez un fichier `config.toml`. Le service le lit une seule fois au démarrage. Consultez la [Référence de configuration](../configuration/index.md) pour le schéma complet ; le fichier `config.example.toml` du dépôt constitue un point de départ commenté.

Exemple minimal :

```toml
[server]
listen = "0.0.0.0:9090"

[security]
webhook_secrets = ["your-hmac-secret"]

[[agents]]
id = "notify"
name = "Notification Bot"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
```

`[server]` et `[security]` doivent tous deux être présents ; sinon, le service refuse de démarrer.

## Exécution

```bash
# Default: reads config.toml from the current working directory
./target/release/sylvode-webhook

# Explicit config path
./target/release/sylvode-webhook /etc/sylvode-webhook/config.toml
```

Utilisation, telle qu'affichée par `sylvode-webhook --help` :

```
Sylvode Webhook (formerly OpenPR Webhook): receives Sylvode webhook deliveries and dispatches them to agents.

Usage: sylvode-webhook [CONFIG]
       sylvode-webhook --help | --version

Arguments:
  [CONFIG]       Path to the TOML configuration file [default: config.toml]

Options:
  -h, --help     Print this help and exit
  -V, --version  Print the version and exit

The legacy executable name openpr-webhook runs the same program and is not removed before v2.0.
```

`sylvode-webhook --version` affiche le nom et la version, par exemple `sylvode-webhook 0.3.9`. Le service s'arrête proprement à la réception de `SIGINT` ou `SIGTERM`.

## Journalisation

Les journaux sont écrits sur stdout. Le filtre provient de la variable d'environnement `RUST_LOG` ; la cible de journalisation de ce service est `sylvode_webhook`, et le filtre par défaut est `sylvode_webhook=info`.

```bash
# Debug logging
RUST_LOG=sylvode_webhook=debug ./target/release/sylvode-webhook

# Trace-level logging (very verbose)
RUST_LOG=sylvode_webhook=trace ./target/release/sylvode-webhook
```

Les directives visant l'ancienne cible `openpr_webhook` sont toujours prises en compte (réécrites en `sylvode_webhook`) et produisent une ligne de dépréciation sur stderr. Une directive héritée qui désigne la même cible qu'une directive `sylvode_webhook` avec un niveau différent est refusée au démarrage.

## Vérification de santé

`GET /health` renvoie `200` avec le corps en texte brut `ok` tant que le serveur est en cours d'exécution :

```bash
curl http://localhost:9090/health
# ok
```

## Exécution en tant que service

### Programme d'installation (systemd / launchd)

Le programme d'installation du dépôt enregistre un service par utilisateur :

```bash
./scripts/install.sh --binary-path /usr/local/bin/sylvode-webhook --config-dir /etc/sylvode-webhook
./scripts/uninstall.sh
```

- `--binary-path` vaut par défaut `./sylvode-webhook`, puis `./target/release/sylvode-webhook` (l'ancien nom `openpr-webhook` est essayé en dernier).
- `--config-dir` doit contenir `config.toml` et devient le répertoire de travail ; il vaut par défaut le répertoire courant.
- Sous Linux, il installe l'unité systemd utilisateur `~/.config/systemd/user/sylvode-webhook.service` (gérez-la avec `systemctl --user start|enable|stop sylvode-webhook`, journaux via `journalctl --user -u sylvode-webhook -f`).
- Sous macOS, il installe et charge le launch agent `dev.sylvode.webhook` (`~/Library/LaunchAgents/dev.sylvode.webhook.plist`), avec des journaux dans `~/Library/Logs/sylvode-webhook.log` et `sylvode-webhook.error.log`.
- Un ancien `openpr-webhook.service` ou `dev.openpr.webhook` existant est mis à jour sur place sous son ancien nom ; avoir à la fois l'ancien et le nouveau installés constitue une erreur. Le programme de désinstallation supprime les deux noms.

### Unité systemd écrite à la main

```ini
[Unit]
Description=Sylvode Webhook Receiver
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sylvode-webhook /etc/sylvode-webhook/config.toml
WorkingDirectory=/etc/sylvode-webhook
Restart=always
RestartSec=5
Environment=RUST_LOG=sylvode_webhook=info

[Install]
WantedBy=multi-user.target
```

## Étapes suivantes

- [Démarrage rapide](quickstart.md) -- configurer votre premier agent et le tester de bout en bout
- [Référence de configuration](../configuration/index.md) -- documentation complète du schéma TOML
