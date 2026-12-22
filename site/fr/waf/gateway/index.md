---
title: Présentation de la passerelle
description: "La passerelle de proxy inverse basée sur Pingora de WAF. HTTP/1.1, HTTP/2, HTTP/3 via QUIC, équilibrage de charge, mise en cache des réponses, tunnels WebSocket et automatisation SSL."
---
# Passerelle

WAF est construit sur [Pingora](https://github.com/cloudflare/pingora), la bibliothèque proxy HTTP Rust de Cloudflare. La passerelle gère tout le trafic entrant, achemine les requêtes vers les backends en amont et applique le pipeline de détection WAF avant de les transmettre.

## Support des protocoles

| Protocole | État | Notes |
|----------|--------|-------|
| HTTP/1.1 | Pris en charge | Par défaut |
| HTTP/2 | Pris en charge | Mise à niveau automatique via ALPN |
| HTTP/3 (QUIC) | Optionnel | Via la bibliothèque Quinn, nécessite la config `[http3]` |
| WebSocket | Pris en charge | Proxying full duplex |

## Fonctionnalités clés

### Équilibrage de charge

WAF distribue le trafic entre les backends en amont en utilisant l'équilibrage de charge round-robin pondéré. Chaque entrée d'hôte peut spécifier plusieurs serveurs en amont avec des poids relatifs :

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
guard_status = true
```

Les hôtes peuvent également être gérés via l'interface d'administration ou l'API REST à `/api/hosts`.

### Mise en cache des réponses

La passerelle inclut un cache LRU en mémoire basé sur moka pour réduire la charge sur les serveurs en amont :

```toml
[cache]
enabled          = true
max_size_mb      = 256       # Taille maximale du cache
default_ttl_secs = 60        # TTL par défaut pour les réponses mises en cache
max_ttl_secs     = 3600      # Plafond TTL maximum
```

Le cache respecte les en-têtes de cache HTTP standard (`Cache-Control`, `Expires`, `ETag`, `Last-Modified`) et prend en charge l'invalidation du cache via l'API d'administration.

### Tunnels inversés

WAF peut créer des tunnels inversés basés sur WebSocket (similaires aux tunnels Cloudflare) pour exposer les services internes sans ouvrir les ports de pare-feu entrants :

```bash
# Lister les tunnels actifs
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/tunnels

# Créer un tunnel
curl -X POST -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"internal-api","target":"http://192.168.1.10:3000"}' \
  http://localhost:9527/api/tunnels
```

### Anti-hotlinking

La passerelle prend en charge la protection anti-hotlink basée sur Referer par hôte. Lorsqu'activé, les requêtes sans en-tête Referer valide depuis le domaine configuré sont bloquées. Cela est configuré par hôte dans l'interface d'administration ou via l'API.

## Architecture

```mermaid
graph LR
    CLIENT["Client"] --> LISTEN["Écouteur Pingora<br/>TCP / TLS / QUIC"]
    LISTEN --> WAF["Moteur WAF<br/>16 Phases"]
    WAF -->|passe| CACHE{"Cache<br/>Hit?"}
    CACHE -->|hit| RESP["Réponse"]
    CACHE -->|miss| LB["Équilibreur de charge<br/>Round-Robin Pondéré"]
    LB --> UP1["En amont 1"]
    LB --> UP2["En amont 2"]
    LB --> UP3["En amont N"]
    UP1 --> RESP
    UP2 --> RESP
    UP3 --> RESP
```

## Étapes suivantes

- [Proxy inverse](#reverse-proxy) -- Configuration détaillée du routage backend et de l'équilibrage de charge
- [SSL/TLS](#ssl-tls) -- Configuration HTTPS, Let's Encrypt et HTTP/3
- [Référence de configuration](/fr/waf/configuration/#reference) -- Toutes les clés de configuration de la passerelle

---

## Configuration du proxy inverse {#reverse-proxy}

WAF agit comme un proxy inverse, transmettant les requêtes client aux serveurs backend en amont après avoir traversé le pipeline de détection WAF. Cette page couvre le routage d'hôte, l'équilibrage de charge et la configuration du proxy.

### Configuration des hôtes

Chaque domaine protégé nécessite une entrée d'hôte qui mappe les requêtes entrantes vers un backend en amont. Les hôtes peuvent être configurés de trois façons :

#### Via le fichier de configuration TOML

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
ssl         = false
guard_status = true
```

#### Via l'interface d'administration

1. Naviguez vers **Hôtes** dans la barre latérale
2. Cliquez sur **Ajouter un hôte**
3. Remplissez les détails de l'hôte
4. Cliquez sur **Enregistrer**

#### Via l'API REST

```bash
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "10.0.0.1",
    "remote_port": 8080,
    "ssl": false,
    "guard_status": true
  }'
```

### Champs d'hôte

| Champ | Type | Requis | Description |
|-------|------|----------|-------------|
| `host` | `string` | Oui | Le nom de domaine à faire correspondre (ex. `example.com`) |
| `port` | `integer` | Oui | Port à écouter (généralement `80` ou `443`) |
| `remote_host` | `string` | Oui | IP ou nom d'hôte du backend en amont |
| `remote_port` | `integer` | Oui | Port du backend en amont |
| `ssl` | `boolean` | Non | Si le backend en amont utilise HTTPS (défaut : `false`) |
| `guard_status` | `boolean` | Non | Activer la protection WAF pour cet hôte (défaut : `true`) |

### Équilibrage de charge

WAF utilise l'équilibrage de charge round-robin pondéré entre les backends en amont. Lorsque plusieurs backends sont configurés pour un hôte, le trafic est distribué proportionnellement à leurs poids.

::: info
Plusieurs backends en amont par hôte peuvent être configurés via l'interface d'administration ou l'API. Le fichier de configuration TOML prend en charge les entrées d'hôte à backend unique.
:::

### En-têtes de requête

WAF ajoute automatiquement les en-têtes de proxy standard aux requêtes transmises :

| En-tête | Valeur |
|--------|-------|
| `X-Real-IP` | Adresse IP originale du client |
| `X-Forwarded-For` | IP client (ajoutée à la chaîne existante) |
| `X-Forwarded-Proto` | `http` ou `https` |
| `X-Forwarded-Host` | Valeur de l'en-tête Host original |

### Limite de taille du corps de requête

La taille maximale du corps de requête est contrôlée par la configuration de sécurité :

```toml
[security]
max_request_body_bytes = 10485760  # 10 Mo
```

Les requêtes dépassant cette limite sont rejetées avec une réponse 413 Payload Too Large avant d'atteindre le pipeline WAF.

### Gestion des hôtes

#### Lister tous les hôtes

```bash
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/hosts
```

#### Mettre à jour un hôte

```bash
curl -X PUT http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"guard_status": false}'
```

#### Supprimer un hôte

```bash
curl -X DELETE http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN"
```

### Règles basées sur les IPs

WAF prend en charge les règles d'autorisation et de blocage basées sur IP qui sont évaluées dans les Phases 1-4 du pipeline de détection :

```bash
# Ajouter une règle de liste blanche IP
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "10.0.0.0/8", "action": "allow"}'

# Ajouter une règle de liste noire IP
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "203.0.113.50", "action": "block"}'
```

### Étapes suivantes

- [SSL/TLS](#ssl-tls) -- Activer HTTPS avec Let's Encrypt
- [Présentation de la passerelle](/fr/waf/gateway/) -- Mise en cache des réponses et tunnels
- [Référence de configuration](/fr/waf/configuration/#reference) -- Toutes les clés de configuration du proxy

---

## Configuration SSL/TLS {#ssl-tls}

WAF prend en charge la gestion automatique des certificats TLS via Let's Encrypt (ACME v2), la configuration manuelle des certificats et HTTP/3 via QUIC. Cette page couvre toute la configuration liée à HTTPS.

### Certificats automatiques (Let's Encrypt)

WAF utilise la bibliothèque `instant-acme` pour obtenir et renouveler automatiquement les certificats TLS depuis Let's Encrypt. Lorsqu'un hôte est configuré avec SSL activé, WAF va :

1. Répondre aux défis ACME HTTP-01 sur le port 80
2. Obtenir un certificat depuis Let's Encrypt
3. Stocker le certificat dans la base de données
4. Renouveler automatiquement avant expiration

::: tip
Pour que les certificats automatiques fonctionnent, le port 80 doit être accessible depuis Internet pour la validation du défi ACME HTTP-01.
:::

### Certificats manuels

Pour les environnements où l'ACME automatique n'est pas approprié, configurez les certificats manuellement :

```toml
[http3]
cert_pem = "/etc/waf/tls/cert.pem"
key_pem  = "/etc/waf/tls/key.pem"
```

Vous pouvez également télécharger des certificats via l'interface d'administration :

1. Naviguez vers **Certificats SSL** dans la barre latérale
2. Cliquez sur **Télécharger un certificat**
3. Fournissez la chaîne de certificats (PEM) et la clé privée (PEM)
4. Associez le certificat à un hôte

Ou via l'API :

```bash
curl -X POST http://localhost:9527/api/certificates \
  -H "Authorization: Bearer $TOKEN" \
  -F "cert=@/path/to/cert.pem" \
  -F "key=@/path/to/key.pem" \
  -F "host=example.com"
```

### Écouteur TLS

WAF écoute le trafic HTTPS sur l'adresse TLS configurée :

```toml
[proxy]
listen_addr     = "0.0.0.0:80"      # HTTP
listen_addr_tls = "0.0.0.0:443"     # HTTPS
```

### HTTP/3 (QUIC)

WAF prend en charge HTTP/3 via la bibliothèque Quinn QUIC. Activez-le dans la configuration :

```toml
[http3]
enabled     = true
listen_addr = "0.0.0.0:443"
cert_pem    = "/etc/waf/tls/cert.pem"
key_pem     = "/etc/waf/tls/key.pem"
```

::: warning
HTTP/3 nécessite un certificat TLS valide. Les chemins de cert et de clé doivent être fournis lorsque HTTP/3 est activé. Les certificats Let's Encrypt automatiques sont également pris en charge pour HTTP/3.
:::

HTTP/3 s'exécute sur UDP sur le même port que HTTPS (443). Les clients qui prennent en charge QUIC se mettront automatiquement à niveau, tandis que les autres se replieront sur HTTP/2 ou HTTP/1.1 sur TCP.

### Redirection HTTPS

Pour rediriger tout le trafic HTTP vers HTTPS, configurez vos hôtes avec le port 80 (HTTP) et le port 443 (HTTPS). WAF redirigera automatiquement les requêtes HTTP vers leurs équivalents HTTPS lorsque SSL est configuré pour un hôte.

### Stockage des certificats

Tous les certificats (automatiques et manuels) sont stockés dans la base de données PostgreSQL. La table `certificates` (migration `0003`) contient :

- Chaîne de certificats (PEM)
- Clé privée (chiffrée avec AES-256-GCM)
- Nom de domaine
- Date d'expiration
- Informations de compte ACME (pour le renouvellement automatique)

::: info
Les clés privées sont chiffrées au repos en utilisant AES-256-GCM. La clé de chiffrement est dérivée de la configuration. Ne stockez jamais de clés privées non chiffrées dans la base de données.
:::

### Docker avec HTTPS

Lors de l'exécution dans Docker, mappez le port 443 pour le trafic TLS :

```yaml
# docker-compose.yml
services:
  waf:
    ports:
      - "80:80"
      - "443:443"
      - "9527:9527"
```

Pour HTTP/3, mappez également le port UDP :

```yaml
    ports:
      - "80:80"
      - "443:443/tcp"
      - "443:443/udp"  # HTTP/3 QUIC
      - "9527:9527"
```

### Meilleures pratiques

1. **Utilisez toujours HTTPS en production.** HTTP ne doit servir que les défis ACME et rediriger vers HTTPS.

2. **Activez HTTP/3** pour les clients qui le prennent en charge. QUIC offre une établissement de connexion plus rapide et de meilleures performances sur les réseaux à pertes.

3. **Utilisez les certificats automatiques** lorsque possible. Les certificats Let's Encrypt sont gratuits, approuvés par tous les navigateurs et renouvelés automatiquement par WAF.

4. **Restreignez l'accès à l'API d'administration.** L'API d'administration ne doit être accessible que depuis des réseaux de confiance :

```toml
[security]
admin_ip_allowlist = ["10.0.0.0/8", "172.16.0.0/12"]
```

### Étapes suivantes

- [Proxy inverse](#reverse-proxy) -- Routage backend et configuration des hôtes
- [Présentation de la passerelle](/fr/waf/gateway/) -- Mise en cache des réponses et tunnels
- [Mode cluster](/fr/waf/cluster/) -- TLS multi-nœuds avec certificats mTLS
