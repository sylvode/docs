---
title: Présentation du mode cluster
description: "Mode cluster WAF pour la mise à l'échelle horizontale. Communication inter-nœuds basée sur QUIC, élection de leader inspirée de Raft, synchronisation automatique des règles/configurations et gestion des certificats mTLS."
---
# Mode cluster

WAF prend en charge les déploiements en cluster multi-nœuds pour la mise à l'échelle horizontale et la haute disponibilité. Le mode cluster utilise la communication inter-nœuds basée sur QUIC, l'élection de leader inspirée de Raft et la synchronisation automatique des règles, de la configuration et des événements de sécurité à travers tous les nœuds.

::: info
Le mode cluster est entièrement optionnel. Par défaut, WAF s'exécute en mode autonome sans surcoût de cluster. Activez-le en ajoutant une section `[cluster]` à votre configuration.
:::

## Architecture

Un cluster WAF se compose d'un nœud **principal** et d'un ou plusieurs nœuds **worker** :

```mermaid
graph TB
    subgraph Cluster["Cluster WAF"]
        MAIN["Nœud principal (node-a)<br/>Élection de leader + Source de configuration"]
        WORKER1["Nœud worker (node-b)<br/>Traitement du trafic"]
        WORKER2["Nœud worker (node-c)<br/>Traitement du trafic"]
    end

    DB["PostgreSQL<br/>(Partagé ou répliqué)"]

    MAIN <-->|QUIC + mTLS| WORKER1
    MAIN <-->|QUIC + mTLS| WORKER2
    MAIN --> DB
    WORKER1 --> DB
    WORKER2 --> DB
```

### Rôles des nœuds

| Rôle | Description |
|------|-------------|
| `main` | Détient la configuration et l'ensemble de règles faisant autorité. Pousse les mises à jour vers les workers. Participe à l'élection de leader. |
| `worker` | Traite le trafic et applique le pipeline WAF. Reçoit les mises à jour de configuration et de règles du nœud principal. Renvoie les événements de sécurité au principal. |
| `auto` | Participe à l'élection de leader inspirée de Raft. N'importe quel nœud peut devenir le principal. |

## Ce qui est synchronisé

| Données | Direction | Intervalle |
|------|-----------|----------|
| Règles | Principal vers Workers | Toutes les 10s (configurable) |
| Configuration | Principal vers Workers | Toutes les 30s (configurable) |
| Événements de sécurité | Workers vers Principal | Toutes les 5s ou 100 événements (selon ce qui arrive en premier) |
| Statistiques | Workers vers Principal | Toutes les 10s |

## Communication inter-nœuds

Toute la communication de cluster utilise QUIC (via Quinn) sur UDP avec TLS mutuel (mTLS) :

- **Port :** `16851` (défaut)
- **Chiffrement :** mTLS avec certificats auto-générés ou pré-provisionnés
- **Protocole :** Protocole binaire personnalisé sur les flux QUIC
- **Connexion :** Persistante avec reconnexion automatique

## Élection de leader

Lorsque `role = "auto"` est configuré, les nœuds utilisent un protocole d'élection inspiré de Raft :

| Paramètre | Défaut | Description |
|-----------|---------|-------------|
| `timeout_min_ms` | `150` | Délai d'élection minimum (plage aléatoire) |
| `timeout_max_ms` | `300` | Délai d'élection maximum (plage aléatoire) |
| `heartbeat_interval_ms` | `50` | Intervalle de heartbeat principal vers worker |
| `phi_suspect` | `8.0` | Seuil de suspicion du détecteur de défaillances phi accrual |
| `phi_dead` | `12.0` | Seuil mort du détecteur de défaillances phi accrual |

Lorsque le nœud principal devient inaccessible, les workers attendent un délai aléatoire dans la plage configurée avant d'initier une élection. Le premier nœud à recevoir une majorité de votes devient le nouveau principal.

## Surveillance de la santé

Le vérificateur de santé du cluster s'exécute sur chaque nœud et surveille la connectivité des pairs :

```toml
[cluster.health]
check_interval_secs   = 5    # Fréquence de vérification de santé
max_missed_heartbeats = 3    # Marquer le pair comme non sain après N manques
```

Les nœuds non sains sont exclus du cluster jusqu'à leur récupération et re-synchronisation.

## Gestion des certificats

Les nœuds de cluster s'authentifient mutuellement en utilisant des certificats mTLS :

- **Mode auto-génération :** Le nœud principal génère un certificat CA et signe les certificats de nœuds automatiquement au premier démarrage. Les nœuds worker reçoivent leurs certificats pendant le processus d'adhésion.
- **Mode pré-provisionné :** Les certificats sont générés hors ligne et distribués à chaque nœud avant le démarrage.

```toml
[cluster.crypto]
ca_cert        = "/certs/cluster-ca.pem"
node_cert      = "/certs/node-a.pem"
node_key       = "/certs/node-a.key"
auto_generate  = true
ca_validity_days    = 3650   # 10 ans
node_validity_days  = 365    # 1 an
renewal_before_days = 7      # Auto-renouveler 7 jours avant expiration
```

## Étapes suivantes

- [Déploiement cluster](#deployment) -- Guide de configuration multi-nœuds étape par étape
- [Référence de configuration](/fr/waf/configuration/#reference) -- Toutes les clés de configuration du cluster
- [Dépannage](/fr/waf/troubleshooting/) -- Problèmes courants de cluster

---

## Déploiement cluster {#deployment}

Ce guide explique comment déployer un cluster WAF à trois nœuds avec un nœud principal et deux nœuds worker.

### Prérequis

- Trois serveurs (ou hôtes Docker) avec connectivité réseau sur le port UDP `16851`
- PostgreSQL 16+ accessible depuis tous les nœuds (partagé ou répliqué)
- Binaire WAF installé sur chaque nœud (ou images Docker disponibles)

### Étape 1 : Générer les certificats de cluster

Générez les certificats CA et de nœuds en utilisant le conteneur cert-init ou manuellement avec OpenSSL.

**Avec Docker Compose (recommandé) :**

Le dépôt inclut un fichier `docker-compose.cluster.yml` qui gère la génération des certificats :

```bash
# Générer les certificats
docker compose -f docker-compose.cluster.yml run --rm cert-init
```

Cela crée des certificats dans un volume partagé :

```
cluster_certs/
├── cluster-ca.pem      # Certificat CA
├── cluster-ca.key      # Clé privée CA (nœud principal uniquement)
├── node-a.pem          # Certificat du nœud principal
├── node-a.key          # Clé privée du nœud principal
├── node-b.pem          # Certificat du nœud worker B
├── node-b.key          # Clé privée du nœud worker B
├── node-c.pem          # Certificat du nœud worker C
└── node-c.key          # Clé privée du nœud worker C
```

**Avec auto_generate :**

Alternativement, définissez `auto_generate = true` sur le nœud principal. Les nœuds worker recevront leurs certificats pendant le processus d'adhésion :

```toml
[cluster.crypto]
auto_generate = true
```

### Étape 2 : Configurer le nœud principal

Créez `configs/cluster-node-a.toml` :

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-a"
role        = "main"
listen_addr = "0.0.0.0:16851"
seeds       = []                # Le principal n'a pas de seeds

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
ca_key    = "/certs/cluster-ca.key"   # Le principal détient la clé CA
node_cert = "/certs/node-a.pem"
node_key  = "/certs/node-a.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5
stats_interval_secs        = 10
events_queue_size          = 10000

[cluster.election]
timeout_min_ms        = 150
timeout_max_ms        = 300
heartbeat_interval_ms = 50

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### Étape 3 : Configurer les nœuds worker

Créez `configs/cluster-node-b.toml` (et de même pour node-c) :

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-b"
role        = "worker"
listen_addr = "0.0.0.0:16851"
seeds       = ["node-a:16851"]    # Pointe vers le nœud principal

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
node_cert = "/certs/node-b.pem"
node_key  = "/certs/node-b.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### Étape 4 : Démarrer le cluster

**Avec Docker Compose :**

```bash
docker compose -f docker-compose.cluster.yml up -d
```

**Manuellement :**

Démarrez les nœuds dans l'ordre : base de données d'abord, puis principal, puis workers :

```bash
# Sur chaque nœud
prx-waf -c /etc/waf/config.toml run
```

### Étape 5 : Vérifier le cluster

Vérifiez l'état du cluster depuis n'importe quel nœud :

```bash
# Via l'interface d'administration — naviguez vers le tableau de bord Cluster

# Via l'API
curl -H "Authorization: Bearer $TOKEN" http://node-a:9527/api/cluster/status
```

Réponse attendue :

```json
{
  "cluster_enabled": true,
  "node_id": "node-a",
  "role": "main",
  "peers": [
    {"node_id": "node-b", "role": "worker", "status": "healthy"},
    {"node_id": "node-c", "role": "worker", "status": "healthy"}
  ],
  "sync": {
    "last_rule_sync": "2026-03-21T10:00:00Z",
    "last_config_sync": "2026-03-21T10:00:00Z"
  }
}
```

### Intégration de l'équilibreur de charge

Placez un équilibreur de charge externe (ex. HAProxy, Nginx ou un LB cloud) devant le cluster pour distribuer le trafic client à tous les nœuds :

```
                    ┌──── node-a (principal) :80/:443
Client → LB ───────┼──── node-b (worker) :80/:443
                    └──── node-c (worker) :80/:443
```

Chaque nœud traite indépendamment le trafic à travers le pipeline WAF. Le nœud principal est également un nœud de traitement du trafic -- il n'est pas limité aux tâches de coordination.

::: tip
Utilisez le point de terminaison `/health` pour les vérifications de santé de l'équilibreur de charge :
```
GET http://node-a/health → 200 OK
```
:::

### Mise à l'échelle du cluster

Pour ajouter un nouveau nœud worker :

1. Générez un certificat pour le nouveau nœud (ou utilisez `auto_generate`)
2. Configurez le nouveau nœud avec `seeds = ["node-a:16851"]`
3. Démarrez le nœud -- il rejoindra automatiquement le cluster et se synchronisera

Pour supprimer un nœud, arrêtez-le simplement. Le vérificateur de santé du cluster détectera le départ et l'exclura de la synchronisation.

### Étapes suivantes

- [Présentation du mode cluster](/fr/waf/cluster/) -- Détails d'architecture et de synchronisation
- [Référence de configuration](/fr/waf/configuration/#reference) -- Toutes les clés de configuration du cluster
- [Dépannage](/fr/waf/troubleshooting/) -- Problèmes courants de déploiement en cluster
