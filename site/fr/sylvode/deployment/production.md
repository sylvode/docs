---
title: Déploiement en production
description: Déployer Sylvode en production derrière un proxy inverse avec HTTPS, avec de vrais secrets dans les fichiers de configuration, des sauvegardes PostgreSQL et une liste de vérification de sécurité.
---

# Déploiement en production

Ce guide explique comment exécuter en production la pile compose fournie, avec HTTPS, un proxy inverse, de vrais secrets et des sauvegardes.

## Architecture

```mermaid
graph LR
    INTERNET["Internet<br/>:443"] --> PROXY["Reverse proxy<br/>(Caddy or nginx), TLS"]
    PROXY --> FE["frontend<br/>127.0.0.1:3000"]
    FE -->|"/api"| API["api<br/>container :8080"]
    PROXY -.->|"optional"| MCP["mcp-server<br/>127.0.0.1:8090"]
    MCP --> API
    API --> PG["postgres"]
    WORKER["worker"] --> PG
```

Le nginx du frontend sert l'interface web et fait office de proxy de `/api` vers l'API : un seul nom d'hôte public placé devant le port `3000` sert donc les deux. La pile compose publie par défaut ses ports sur `127.0.0.1`, ce qui ne les rend joignables qu'à travers le proxy inverse situé sur le même hôte.

## Prérequis

- Un hôte disposant de Docker et du plugin `docker compose` (ou de Podman), d'une chaîne d'outils Rust et de Python 3.11+, comme indiqué dans [Installation](../getting-started/installation#prerequisites)
- Un nom de domaine pointant vers l'hôte

## Étape 1 : générer et relire la configuration

```bash
git clone https://github.com/sylvode/sylvode.git /opt/sylvode
cd /opt/sylvode
bash scripts/start.sh --check-config
```

Cette commande écrit `.env`, `config/sylvode.compose.toml` et `config/sylvode.compose.mcp.toml` avec des valeurs d'initialisation aléatoires et les valide, sans rien démarrer. Avant la mise en service :

- Relisez `config/sylvode.compose.toml` : `[auth] jwt_secret` est une valeur aléatoire de 64 caractères hexadécimaux ; remplacez-la si vous avez besoin d'une valeur précise (`openssl rand -hex 32`). La changer plus tard invalide tous les jetons émis.
- `POSTGRES_PASSWORD` dans `.env` et le mot de passe contenu dans `database.url` doivent rester identiques ; `scripts/start.sh` refuse de continuer s'ils diffèrent. L'image PostgreSQL n'applique le mot de passe que lorsqu'elle initialise un volume vide.
- `config/sylvode.compose.mcp.toml` contient des valeurs fictives pour `bot_token` et `workspace_id`, qui servent uniquement à passer la validation. Remplacez `workspace_id` par l'UUID de votre espace de travail dès qu'il existe ; le transport HTTP traite chaque requête avec le jeton bot propre à l'appelant, si bien que `bot_token` n'y est pas utilisé.
- Définissez `[logging] format = "json"` (la valeur générée par défaut) pour les outils d'expédition de journaux.

::: danger Secrets
Les fichiers générés contiennent des secrets et ne sont pas commités. Ils sont en mode `644` pour que les conteneurs puissent les lire ; restreignez plutôt l'accès au répertoire de déploiement (par exemple `chmod 750 /opt/sylvode`).
:::

## Étape 2 : démarrer la pile

```bash
bash scripts/start.sh
```

Le script compile les binaires, démarre les services et attend que l'API, le serveur MCP et le frontend répondent sur `127.0.0.1`.

## Étape 3 : configurer le proxy inverse

Avec Caddy sur l'hôte :

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy obtient et renouvelle automatiquement les certificats TLS. Avec nginx, faites pointer le nom d'hôte vers `127.0.0.1:3000` et obtenez les certificats avec votre outil habituel.

## Étape 4 : créer l'administrateur

Le premier compte est créé avec `POST /api/v1/auth/register` tant qu'aucun utilisateur n'existe ; il devient l'administrateur système. Faites-le juste après le premier démarrage, avant de partager l'URL :

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

Ensuite, l'inscription exige le jeton d'un administrateur.

## Exposer le serveur MCP

Le serveur MCP est publié sur `127.0.0.1:8090`. Si des clients IA distants en ont besoin, placez-le derrière le proxy inverse, sous son propre nom d'hôte ou chemin. Chaque requête, à l'exception de `/health`, doit porter le jeton `Authorization: Bearer opr_...` propre à l'appelant, et le serveur ne possède aucune identité propre : un appelant non authentifié n'atteint donc rien d'autre que `/health`.

Pour SSE à travers un proxy, désactivez la mise en tampon des réponses sur `/sse`, par exemple avec `flush_interval -1` dans Caddy.

## Liste de vérification de sécurité

### Authentification

- [ ] `auth.jwt_secret` est une valeur aléatoire d'au moins 16 caractères (64 caractères hexadécimaux recommandés)
- [ ] Les durées de vie des jetons (`access_ttl_seconds`, `refresh_ttl_seconds`) correspondent à votre politique
- [ ] Le premier compte administrateur a été créé immédiatement après le déploiement
- [ ] Les jetons bot ont les permissions les plus restreintes possibles (`read`, `write`, `admin`) et la bonne surface de transport

### Base de données

- [ ] Un `POSTGRES_PASSWORD` robuste, identique au mot de passe de `database.url`
- [ ] PostgreSQL n'est pas publié (le fichier compose se contente de l'exposer via `expose` sur le réseau compose)
- [ ] Des sauvegardes régulières (ci-dessous)

### Réseau

- [ ] HTTPS via le proxy inverse
- [ ] `SYLVODE_BIND_HOST` laissé à `127.0.0.1`, sauf si un élément extérieur à l'hôte doit atteindre directement les ports
- [ ] Un pare-feu qui n'autorise que les ports du proxy
- [ ] `[outbound] allowed_hosts` ne liste que les récepteurs de webhooks internes dont vous avez besoin, et `allow_private` reste à `false`

### Application

- [ ] `[logging] filter` sans directives `debug` ni `trace` en production
- [ ] Utilisation disque de `./uploads` surveillée, ou `[storage] backend = "s3"`
- [ ] Rotation des journaux des conteneurs configurée

## Sauvegardes de la base de données

`scripts/backup-db.sh` écrit un `pg_dump` compressé par gzip de la base `openpr` dans `backups/openpr_backup_<timestamp>.sql.gz` et conserve les 7 dernières sauvegardes :

```bash
bash scripts/backup-db.sh
```

Lancez-le depuis cron, par exemple tous les jours à 2 h du matin :

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` restaure une sauvegarde : il supprime puis recrée la base `openpr`, redémarrez donc `api`, `worker` et `mcp-server` ensuite.

## Surveillance

```bash
# API liveness and readiness (readiness pings the database)
curl -f http://127.0.0.1:8081/health
curl -f http://127.0.0.1:8081/ready

# MCP server
curl -f http://127.0.0.1:8090/health

# Logs
docker compose logs -f
docker compose logs -f api --tail=100
```

## Considérations de mise à l'échelle

- **Worker** : les pipelines adossés à des files d'attente sélectionnent les lignes avec `SELECT ... FOR UPDATE SKIP LOCKED`, et le règlement de la gouvernance prend un verrou consultatif (advisory lock) de la base de données : plusieurs instances du worker peuvent donc partager une même base.
- **Serveur MCP** : il ne détient ni connexion à la base de données ni identité propre ; chaque appel est transmis à l'API.
- **PostgreSQL** : pour la haute disponibilité, utilisez la réplication PostgreSQL ou une base de données gérée, et faites pointer `database.url` vers elle.

## Mise à jour

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` conserve les fichiers de configuration existants, recompile les binaires et recrée les conteneurs. L'API applique les nouvelles migrations à son démarrage. Pour une mise à niveau depuis une version portant le nom OpenPR, lisez d'abord [Migrer depuis OpenPR](../getting-started/migrating-from-openpr).

## Étapes suivantes

- [Déploiement Docker](./docker) -- La pile compose en détail
- [Configuration](../configuration/) -- Toutes les clés de configuration
- [Dépannage](../troubleshooting/) -- Problèmes courants
