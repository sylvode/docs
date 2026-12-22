---
title: Dépannage
description: "Solutions aux problèmes courants de Sylvode : erreurs de configuration, connexions à la base de données, authentification, jetons bot, Docker et Podman, serveur MCP et frontend."
---
# Dépannage

Cette page présente les problèmes courants rencontrés lors de l'exécution de Sylvode et leurs solutions.

## Configuration

### "configuration file not found"

```
Error: configuration file not found at /path/./config/sylvode.toml. Sylvode is configured by file only and reads no environment variables: ...
```

Les binaires ne lisent que leur fichier TOML, relatif au répertoire de travail sauf si `--config` est fourni. Les variables d'environnement, comme une URL de base de données, sont ignorées.

**Solution** : Copiez `config/sylvode.example.toml` vers `config/sylvode.toml`, remplacez chaque espace réservé `replace_with_*`, puis lancez le binaire depuis le répertoire qui contient `config/`, ou passez `--config /absolute/path/to/sylvode.toml`.

### "both config/sylvode.toml and legacy config/openpr.toml exist"

Le nouveau fichier et le fichier hérité sont tous deux présents, et Sylvode n'en choisit pas un en silence.

**Solution** : Supprimez ou archivez l'un des deux, ou passez `--config` explicitement. Voir [Migrer depuis OpenPR](/fr/sylvode/getting-started/installation#migrating-from-openpr).

### Le démarrage échoue avec "unknown field" ou une liste de valeurs inutilisables

Les clés inconnues sont rejetées, et la validation signale en une seule erreur toutes les valeurs manquantes ou invalides. Un fichier qui contient encore la clé supprimée `mcp.auth_token` est refusé, avec une explication.

**Solution** : Corrigez toutes les valeurs signalées en une seule passe, en prenant `config/sylvode.example.toml` comme référence. Pour les fichiers compose, `bash scripts/start.sh --check-config` signale les problèmes sans rien démarrer.

## Connexion à la base de données

### L'API échoue à démarrer avec "connection refused"

**Solution** : Dans la pile compose, l'API attend la vérification de santé de PostgreSQL (`depends_on` avec `condition: service_healthy`). Pour une exécution côté hôte, `database.url` doit désigner `localhost` et le port publié, et non le nom d'hôte compose `postgres` ; `scripts/dev-up.sh` publie le PostgreSQL de compose sur `127.0.0.1:5432`.

### Toutes les requêtes échouent avec une erreur d'authentification

Le mot de passe de `database.url` ne correspond pas à celui avec lequel le volume PostgreSQL a été initialisé. L'image PostgreSQL n'applique `POSTGRES_PASSWORD` que lorsqu'elle initialise un volume vide.

**Solution** : Faites en sorte que `database.url` dans `config/sylvode.compose.toml` utilise le mot de passe avec lequel le volume a été créé. `scripts/start.sh` refuse de démarrer lorsque `.env` et `database.url` ne concordent pas.

### Migrations

L'API applique les migrations manquantes au démarrage et les enregistre dans son registre de migrations ; un échec de migration arrête l'API. `[migrations] replay` et `continue_on_error` existent pour la récupération et doivent être désactivés ensuite.

## Authentification

### "Invalid token" après un redémarrage

Les jetons sont signés avec `auth.jwt_secret`. Si cette valeur change, tous les jetons existants deviennent invalides.

**Solution** : Gardez `auth.jwt_secret` fixe dans le fichier de configuration et reconnectez-vous après l'avoir renouvelé.

### L'inscription renvoie "admin access required"

L'inscription n'est ouverte que tant qu'aucun utilisateur n'existe. Après le premier compte, `POST /api/v1/auth/register` nécessite le jeton d'un administrateur système.

**Solution** : Créez les comptes suivants en tant qu'administrateur (**Admin → Users**). Si le premier compte a été créé par quelqu'un d'autre, promouvez votre compte dans la base de données :

```bash
docker compose exec postgres psql -U openpr -d openpr \
  -c "UPDATE users SET role = 'admin' WHERE email = 'your@email.com';"
```

### Un jeton bot est refusé avec "bot credential is not valid for the presented transport"

Les jetons bot sont liés à une seule surface de transport. Un jeton créé dans l'interface web utilise `rest` et est refusé lorsqu'il est présenté via le serveur MCP ou la CLI.

**Solution** : Créez un jeton avec le bon `transport_surface` (`mcp_stdio`, `mcp_http`, `mcp_sse` ou `cli`) ; voir [Jetons bot](/fr/sylvode/workspace/#bot-tokens).

## Docker / Podman

### `scripts/start.sh` signale qu'un chemin de configuration est un répertoire

`docker compose` crée un répertoire lorsqu'il monte un fichier de configuration qui n'existe pas encore.

**Solution** : Supprimez le répertoire (`rmdir config/sylvode.compose.toml`) et relancez `scripts/start.sh`.

### Les conteneurs s'arrêtent avec une erreur glibc

Les binaires sont compilés sur l'hôte et copiés dans `SYLVODE_RUNTIME_BASE`, qui doit fournir une glibc au moins aussi récente que celle de l'hôte.

**Solution** : Définissez `SYLVODE_RUNTIME_BASE` dans `.env` sur une image compatible, par exemple `debian:trixie-slim` sur un hôte Debian 13. Sur les hôtes Debian, `scripts/start.sh` le fait automatiquement.

### Les téléversements échouent avec une erreur 500

Les conteneurs s'exécutent avec l'uid 1000 et ne peuvent pas écrire dans `./uploads`.

**Solution** : `sudo chown -R 1000:1000 uploads`, ou sous Podman rootless `podman unshare chown -R 1000:1000 uploads`.

### Le frontend affiche "502 Bad Gateway"

Le nginx du frontend ne parvient pas à joindre l'API.

**Solution** : Vérifiez que :
1. Le conteneur API est en cours d'exécution : `docker compose ps`
2. L'API répond à l'intérieur de son conteneur : `docker compose exec api curl -f http://localhost:8080/health`
3. L'API écoute sur `0.0.0.0:8080` à l'intérieur du conteneur (`[server] bind_addr` dans `config/sylvode.compose.toml`), car nginx relaie vers `api:8080`

### Conflits de ports

Un autre service utilise déjà un port publié.

**Solution** : Modifiez le port hôte dans `.env` plutôt que d'éditer `docker-compose.yml` :

```bash
SYLVODE_API_PORT=8082
SYLVODE_FRONTEND_PORT=3001
SYLVODE_MCP_PORT=8091
```

## Serveur MCP

### Toutes les requêtes renvoient 401

`/mcp/rpc`, `/sse` et `/messages` exigent `Authorization: Bearer <opr_ bot token>` ; seul `/health` est ouvert.

**Solution** : Envoyez dans l'en-tête votre propre jeton bot d'espace de travail, créé avec le `transport_surface` `mcp_http` ou `mcp_sse` pour un serveur partagé.

### Les appels d'outils échouent alors que le serveur fonctionne

Le serveur MCP transmet chaque appel à l'API à l'adresse `mcp.api_url`.

**Solution** : Vérifiez la section `[mcp]` du fichier lu par le serveur :

- `api_url` doit être joignable depuis l'endroit où le serveur s'exécute : `http://api:8080` dans le réseau compose, `http://localhost:8081` depuis l'hôte
- `workspace_id` doit être l'UUID de l'espace de travail auquel appartient votre jeton bot
- pour stdio, `bot_token` doit être un jeton `opr_` valide créé pour `mcp_stdio`

### Le transport stdio ne fonctionne pas

**Solution** : Utilisez des chemins absolus pour le binaire et pour `--config`, car c'est le client MCP qui décide du répertoire de travail :

```json
{
  "mcpServers": {
    "sylvode": {
      "command": "/absolute/path/to/mcp-server",
      "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
    }
  }
}
```

Le serveur écrit ses journaux sur stderr ; stdout ne transporte que du JSON-RPC.

### La connexion SSE se coupe

Les proxys inverses peuvent mettre en tampon les flux SSE ou les interrompre par expiration de délai.

**Solution** : Désactivez la mise en tampon pour le point de terminaison SSE, par exemple :

```
# Caddy
reverse_proxy /sse localhost:8090 {
    flush_interval -1
}
```

## Frontend

### La connexion fonctionne mais les pages restent vides

Les requêtes API échouent. Vérifiez dans la console du navigateur (F12) les requêtes `/api` en échec.

**Solution** : Servez le frontend via son nginx (ou un autre proxy) afin que `/api` atteigne l'API sur la même origine, comme le fait la pile compose.

## Performance

### Recherches lentes

La recherche utilise une correspondance de sous-chaîne insensible à la casse (`ILIKE`) sur les titres et descriptions des problèmes, les noms et clés des projets, et le corps des commentaires.

**Solution** : Restreignez la recherche avec `type` et `limit`, ou recherchez dans un seul projet avec `work_items.list` et ses filtres.

## Obtenir de l'aide

Si votre problème n'est pas couvert ici :

1. Consultez les [Issues GitHub](https://github.com/sylvode/sylvode/issues) pour les problèmes connus.
2. Examinez les journaux de l'API, du worker et du serveur MCP (`docker compose logs`).
3. Ouvrez un nouveau ticket avec la sortie d'erreur, votre environnement et les étapes pour reproduire.
