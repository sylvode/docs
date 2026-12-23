---
title: Présentation de la configuration
description: "Comment fonctionne la configuration de WAF. Structure du fichier de configuration TOML, substitutions par variables d'environnement, et relation entre la configuration basée sur fichier et celle stockée en base de données."
---
# Configuration

WAF est configuré via un fichier TOML passé avec le flag `-c` / `--config`. Le chemin par défaut est `configs/default.toml`.

```bash
prx-waf -c /etc/waf/config.toml run
```

## Sources de configuration

WAF utilise deux couches de configuration :

| Source | Portée | Description |
|--------|--------|-------------|
| Fichier TOML | Démarrage du serveur | Ports du proxy, URL de base de données, cache, HTTP/3, sécurité, cluster |
| Base de données | Exécution | Hôtes, règles, certificats, plugins, tunnels, notifications |

Le fichier TOML contient les paramètres nécessaires au démarrage (ports, connexion à la base de données, configuration du cluster). Les paramètres d'exécution comme les hôtes et les règles sont stockés dans PostgreSQL et gérés via l'interface d'administration ou l'API REST.

## Structure du fichier de configuration

Le fichier de configuration TOML comprend les sections suivantes :

```toml
[proxy]          # Adresses d'écoute du proxy inverse
[api]            # Adresse d'écoute de l'API d'administration
[storage]        # Connexion PostgreSQL
[cache]          # Paramètres du cache de réponses
[http3]          # Paramètres HTTP/3 QUIC
[security]       # Sécurité de l'API d'administration (liste blanche IP, limite de débit, CORS)
[rules]          # Paramètres du moteur de règles (répertoire, rechargement à chaud, sources)
[crowdsec]       # Intégration CrowdSec
[cluster]        # Mode cluster (optionnel)
```

### Configuration minimale

Une configuration minimale pour le développement :

```toml
[proxy]
listen_addr = "0.0.0.0:80"

[api]
listen_addr = "127.0.0.1:9527"

[storage]
database_url = "postgresql://prx_waf:prx_waf@127.0.0.1:5432/prx_waf"
```

### Configuration de production

Une configuration de production avec toutes les fonctionnalités de sécurité :

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"
worker_threads  = 4

[api]
listen_addr = "127.0.0.1:9527"

[storage]
database_url    = "postgresql://prx_waf:STRONG_PASSWORD@db.internal:5432/prx_waf"
max_connections = 20

[cache]
enabled          = true
max_size_mb      = 512
default_ttl_secs = 120
max_ttl_secs     = 3600

[security]
admin_ip_allowlist     = ["10.0.0.0/8"]
max_request_body_bytes = 10485760
api_rate_limit_rps     = 100
cors_origins           = ["https://admin.example.com"]

[rules]
dir                    = "rules/"
hot_reload             = true
reload_debounce_ms     = 500
enable_builtin_owasp   = true
enable_builtin_bot     = true
enable_builtin_scanner = true
```

## Configuration des hôtes

Les hôtes peuvent être définis dans le fichier TOML pour les déploiements statiques :

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "127.0.0.1"
remote_port = 8080
ssl         = false
guard_status = true
```

::: tip
Pour les environnements dynamiques, gérez les hôtes via l'interface d'administration ou l'API REST plutôt que dans le fichier TOML. Les hôtes stockés en base de données ont la priorité sur les hôtes définis dans le TOML.
:::

## Migrations de base de données

WAF inclut 8 fichiers de migration qui créent le schéma de base de données requis :

```bash
# Exécuter les migrations
prx-waf -c configs/default.toml migrate

# Créer l'utilisateur admin par défaut
prx-waf -c configs/default.toml seed-admin
```

Les migrations sont idempotentes et peuvent être exécutées plusieurs fois sans risque.

## Environnement Docker

Dans les déploiements Docker, les valeurs de configuration sont généralement définies dans `docker-compose.yml` :

```yaml
services:
  waf:
    environment:
      - DATABASE_URL=postgresql://prx_waf:prx_waf@postgres:5432/prx_waf
    volumes:
      - ./configs/default.toml:/app/configs/default.toml
```

## Étapes suivantes

- [Référence de configuration](#reference) -- Chaque clé TOML documentée avec types et valeurs par défaut
- [Installation](/fr/waf/getting-started/installation) -- Configuration initiale et migrations de base de données
- [Mode cluster](/fr/waf/cluster/) -- Configuration spécifique au cluster

---

## Référence de configuration {#reference}

Cette page documente chaque clé de configuration dans le fichier de configuration TOML de WAF. Le fichier de configuration par défaut est `configs/default.toml`.

### Paramètres du proxy (`[proxy]`)

Paramètres qui contrôlent l'écouteur du proxy inverse.

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `listen_addr` | `string` | `"0.0.0.0:80"` | Adresse d'écoute HTTP |
| `listen_addr_tls` | `string` | `"0.0.0.0:443"` | Adresse d'écoute HTTPS |
| `worker_threads` | `integer \| null` | `null` (nombre de CPU) | Nombre de threads worker du proxy. Quand null, utilise le nombre de cœurs CPU logiques. |

### Paramètres de l'API (`[api]`)

Paramètres pour l'API de gestion et l'interface d'administration.

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `listen_addr` | `string` | `"127.0.0.1:9527"` | Adresse d'écoute de l'API d'administration + interface. Liez à `127.0.0.1` en production pour restreindre l'accès à localhost. |

### Paramètres de stockage (`[storage]`)

Connexion à la base de données PostgreSQL.

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `database_url` | `string` | `"postgresql://prx_waf:prx_waf@127.0.0.1:5432/prx_waf"` | URL de connexion PostgreSQL |
| `max_connections` | `integer` | `20` | Nombre maximum de connexions dans le pool de base de données |

### Paramètres du cache (`[cache]`)

Configuration du cache de réponses utilisant un cache LRU moka en mémoire.

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `enabled` | `boolean` | `true` | Activer le cache de réponses |
| `max_size_mb` | `integer` | `256` | Taille maximale du cache en mégaoctets |
| `default_ttl_secs` | `integer` | `60` | Durée de vie par défaut pour les réponses mises en cache (secondes) |
| `max_ttl_secs` | `integer` | `3600` | Plafond TTL maximum (secondes). Les réponses ne peuvent pas être mises en cache plus longtemps que cela, quels que soient les en-têtes en amont. |

### Paramètres HTTP/3 (`[http3]`)

HTTP/3 via QUIC (bibliothèque Quinn).

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `enabled` | `boolean` | `false` | Activer le support HTTP/3 |
| `listen_addr` | `string` | `"0.0.0.0:443"` | Adresse d'écoute QUIC (UDP) |
| `cert_pem` | `string` | -- | Chemin vers le certificat TLS (format PEM) |
| `key_pem` | `string` | -- | Chemin vers la clé privée TLS (format PEM) |

::: warning
HTTP/3 nécessite des certificats TLS valides. `cert_pem` et `key_pem` doivent être définis quand `enabled = true`.
:::

### Paramètres de sécurité (`[security]`)

Configuration de sécurité de l'API d'administration et du proxy.

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `admin_ip_allowlist` | `string[]` | `[]` | Liste des IPs/CIDRs autorisés à accéder à l'API d'administration. Vide signifie autoriser tout. |
| `max_request_body_bytes` | `integer` | `10485760` (10 Mo) | Taille maximale du corps de requête en octets. Les requêtes dépassant cette limite sont rejetées avec 413. |
| `api_rate_limit_rps` | `integer` | `0` | Limite de débit par IP pour l'API d'administration (requêtes par seconde). `0` signifie désactivé. |
| `cors_origins` | `string[]` | `[]` | Origines CORS autorisées pour l'API d'administration. Vide signifie autoriser toutes les origines. |

### Paramètres des règles (`[rules]`)

Configuration du moteur de règles.

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `dir` | `string` | `"rules/"` | Répertoire contenant les fichiers de règles |
| `hot_reload` | `boolean` | `true` | Activer la surveillance du système de fichiers pour le rechargement automatique des règles |
| `reload_debounce_ms` | `integer` | `500` | Fenêtre d'anti-rebond pour les événements de modification de fichier (millisecondes) |
| `enable_builtin_owasp` | `boolean` | `true` | Activer les règles OWASP CRS intégrées |
| `enable_builtin_bot` | `boolean` | `true` | Activer les règles de détection de bots intégrées |
| `enable_builtin_scanner` | `boolean` | `true` | Activer les règles de détection de scanners intégrées |

#### Sources de règles (`[[rules.sources]]`)

Configurez plusieurs sources de règles (répertoires locaux ou URLs distantes) :

| Clé | Type | Requis | Description |
|-----|------|--------|-------------|
| `name` | `string` | Oui | Nom de la source (ex. `"custom"`, `"owasp-crs"`) |
| `path` | `string` | Non | Chemin du répertoire local |
| `url` | `string` | Non | URL distante pour la récupération des règles |
| `format` | `string` | Oui | Format des règles : `"yaml"`, `"json"` ou `"modsec"` |
| `update_interval` | `integer` | Non | Intervalle de mise à jour automatique en secondes (sources distantes uniquement) |

```toml
[[rules.sources]]
name   = "custom"
path   = "rules/custom/"
format = "yaml"

[[rules.sources]]
name            = "owasp-crs"
url             = "https://example.com/rules/owasp.yaml"
format          = "yaml"
update_interval = 86400
```

### Paramètres CrowdSec (`[crowdsec]`)

Intégration de l'intelligence sur les menaces CrowdSec.

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `enabled` | `boolean` | `false` | Activer l'intégration CrowdSec |
| `mode` | `string` | `"bouncer"` | Mode d'intégration : `"bouncer"`, `"appsec"` ou `"both"` |
| `lapi_url` | `string` | `"http://127.0.0.1:8080"` | URL du LAPI CrowdSec |
| `api_key` | `string` | `""` | Clé API du bouncer |
| `update_frequency_secs` | `integer` | `10` | Intervalle de rafraîchissement du cache de décisions (secondes) |
| `fallback_action` | `string` | `"allow"` | Action quand le LAPI est inaccessible : `"allow"`, `"block"` ou `"log"` |
| `appsec_endpoint` | `string` | -- | URL du point de terminaison d'inspection AppSec HTTP (optionnel) |
| `appsec_key` | `string` | -- | Clé API AppSec (optionnel) |

### Configuration des hôtes (`[[hosts]]`)

Entrées d'hôte statiques (peuvent aussi être gérées via l'interface d'administration/API) :

| Clé | Type | Requis | Description |
|-----|------|--------|-------------|
| `host` | `string` | Oui | Nom de domaine à faire correspondre |
| `port` | `integer` | Oui | Port d'écoute (généralement 80 ou 443) |
| `remote_host` | `string` | Oui | IP ou nom d'hôte du backend en amont |
| `remote_port` | `integer` | Oui | Port du backend en amont |
| `ssl` | `boolean` | Non | Utiliser HTTPS vers le backend en amont (défaut : false) |
| `guard_status` | `boolean` | Non | Activer la protection WAF (défaut : true) |

### Paramètres du cluster (`[cluster]`)

Configuration du cluster multi-nœuds. Voir [Mode cluster](/fr/waf/cluster/) pour les détails.

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `enabled` | `boolean` | `false` | Activer le mode cluster |
| `node_id` | `string` | `""` (auto) | Identifiant unique du nœud. Auto-généré si vide. |
| `role` | `string` | `"auto"` | Rôle du nœud : `"auto"`, `"main"` ou `"worker"` |
| `listen_addr` | `string` | `"0.0.0.0:16851"` | Adresse d'écoute QUIC pour la communication inter-nœuds |
| `seeds` | `string[]` | `[]` | Adresses des nœuds seeds pour rejoindre le cluster |

#### Crypto du cluster (`[cluster.crypto]`)

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `ca_cert` | `string` | -- | Chemin vers le certificat CA (PEM) |
| `ca_key` | `string` | -- | Chemin vers la clé privée CA (nœud principal uniquement) |
| `node_cert` | `string` | -- | Chemin vers le certificat du nœud (PEM) |
| `node_key` | `string` | -- | Chemin vers la clé privée du nœud (PEM) |
| `auto_generate` | `boolean` | `true` | Auto-générer les certificats au premier démarrage |
| `ca_validity_days` | `integer` | `3650` | Validité du certificat CA (jours) |
| `node_validity_days` | `integer` | `365` | Validité du certificat de nœud (jours) |
| `renewal_before_days` | `integer` | `7` | Renouveler automatiquement ce nombre de jours avant expiration |

#### Synchronisation du cluster (`[cluster.sync]`)

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `rules_interval_secs` | `integer` | `10` | Intervalle de vérification de version des règles |
| `config_interval_secs` | `integer` | `30` | Intervalle de synchronisation de configuration |
| `events_batch_size` | `integer` | `100` | Vider le lot d'événements à ce nombre |
| `events_flush_interval_secs` | `integer` | `5` | Vider les événements même si le lot n'est pas plein |
| `stats_interval_secs` | `integer` | `10` | Intervalle de rapport des statistiques |
| `events_queue_size` | `integer` | `10000` | Taille de la file d'événements (supprime les plus anciens si pleine) |

#### Élection du cluster (`[cluster.election]`)

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `timeout_min_ms` | `integer` | `150` | Délai d'élection minimum (ms) |
| `timeout_max_ms` | `integer` | `300` | Délai d'élection maximum (ms) |
| `heartbeat_interval_ms` | `integer` | `50` | Intervalle de heartbeat principal vers worker (ms) |
| `phi_suspect` | `float` | `8.0` | Seuil de suspicion du détecteur de défaillances phi accrual |
| `phi_dead` | `float` | `12.0` | Seuil mort du détecteur de défaillances phi accrual |

#### Santé du cluster (`[cluster.health]`)

| Clé | Type | Défaut | Description |
|-----|------|--------|-------------|
| `check_interval_secs` | `integer` | `5` | Fréquence de vérification de santé |
| `max_missed_heartbeats` | `integer` | `3` | Marquer le pair comme non sain après N manques |

### Configuration par défaut complète

Pour référence, consultez le fichier [default.toml](https://github.com/sylvode/waf/blob/main/configs/default.toml) dans le dépôt.

### Étapes suivantes

- [Présentation de la configuration](/fr/waf/configuration/) -- Comment les couches de configuration fonctionnent ensemble
- [Déploiement cluster](/fr/waf/cluster/#deployment) -- Configuration spécifique au cluster
- [Moteur de règles](/fr/waf/rules/) -- Paramètres du moteur de règles en détail
