---
title: Protection reseau
---

# Protection reseau

---

## Blocage des publicités et domaines malveillants {#adblock}

SD inclut un moteur adblock intégré qui bloque les publicités, les traceurs et les domaines malveillants connus au niveau DNS en écrivant des entrées dans le fichier hosts système (`/etc/hosts` sur Linux/macOS, `C:\Windows\System32\drivers\etc\hosts` sur Windows). Les listes de filtres sont stockées localement dans `~/.sd/adblock/` et prennent en charge la syntaxe Adblock Plus (ABP) et le format fichier hosts.

### Fonctionnement

Lorsque vous activez adblock, SD :

1. Télécharge les listes de filtres configurées (EasyList, abuse.ch URLhaus, etc.)
2. Analyse les règles ABP (`||domain.com^`) et les entrées hosts (`0.0.0.0 domain.com`)
3. Écrit tous les domaines bloqués dans le fichier hosts système, en les pointant vers `0.0.0.0`
4. Journalise chaque recherche de domaine bloquée dans `~/.sd/adblock/blocked_log.jsonl`

::: tip
Pour un filtrage complet au niveau DNS avec transfert en amont, combinez adblock avec le [proxy DNS](#dns-proxy). Le proxy intègre les règles adblock, les flux de domaines IOC et les listes de blocage personnalisées dans un seul résolveur.
:::

### Commandes

#### Activer la protection

Téléchargez les listes de filtres et installez le blocage DNS via le fichier hosts. Nécessite des privilèges root/administrateur.

```bash
sudo sd adblock enable
```

Sortie :

```
>>> Enabling adblock protection...
  Loaded 4 lists (128432 rules)
success: Adblock enabled: 95211 domains blocked via /etc/hosts
  Lists: ["easylist", "easyprivacy", "urlhaus-domains", "malware-domains"]
  Log: /home/user/.sd/adblock/blocked_log.jsonl
```

#### Désactiver la protection

Supprimez toutes les entrées SD du fichier hosts. Les identifiants et les listes mises en cache sont préservés.

```bash
sudo sd adblock disable
```

#### Synchroniser les listes de filtres

Forcez le re-téléchargement de toutes les listes de filtres configurées. Si adblock est actuellement activé, le fichier hosts est automatiquement mis à jour avec les nouvelles règles.

```bash
sudo sd adblock sync
```

#### Afficher les statistiques

Affichez l'état actuel, les listes chargées, le nombre de règles et la taille du journal de blocage.

```bash
sd adblock stats
```

Sortie :

```
Adblock Engine Statistics
  Status:        ENABLED
  Lists loaded:  4
  Total rules:   128432
  Cache dir:     /home/user/.sd/adblock
  Last sync:     2026-03-20T14:30:00Z
  Blocked log:   1842 entries

  - easylist
  - easyprivacy
  - urlhaus-domains
  - malware-domains
```

#### Vérifier une URL ou un domaine

Testez si une URL ou un domaine spécifique est bloqué par les listes de filtres actuelles.

```bash
sd adblock check ads.example.com
sd adblock check https://tracker.analytics.io/pixel.js
```

Si le domaine n'est pas entièrement qualifié avec un schéma, SD ajoute automatiquement `https://`.

Sortie :

```
BLOCKED ads.example.com -> Ads
```

ou :

```
ALLOWED docs.example.com
```

#### Afficher le journal de blocage

Affichez les entrées bloquées récentes depuis le journal JSONL persistant. L'indicateur `--count` contrôle le nombre d'entrées à afficher (défaut : 50).

```bash
sd adblock log
sd adblock log --count 100
```

Chaque entrée du journal contient un horodatage, le domaine, l'URL, la catégorie et la source.

#### Ajouter une liste de filtres personnalisée

Ajoutez une liste de filtres tierce ou personnalisée par nom et URL. L'indicateur `--category` classe la liste (défaut : `unknown`).

Catégories disponibles : `ads`, `tracking`, `malware`, `social`.

```bash
sd adblock add my-blocklist https://example.com/blocklist.txt --category malware
```

#### Supprimer une liste de filtres

Supprimez une liste de filtres précédemment ajoutée par nom.

```bash
sd adblock remove my-blocklist
```

### Listes de filtres par défaut

SD est livré avec les sources de filtres intégrées suivantes :

| Liste | Catégorie | Description |
|------|----------|-------------|
| EasyList | Publicités | Liste de filtres publicitaires maintenue par la communauté |
| EasyPrivacy | Suivi | Protection contre les traceurs et les empreintes digitales |
| URLhaus Domains | Logiciels malveillants | Domaines d'URL malveillantes d'abuse.ch |
| Malware Domains | Logiciels malveillants | Domaines de distribution de logiciels malveillants connus |

### Format de liste de filtres

Les listes personnalisées peuvent utiliser la syntaxe Adblock Plus (ABP) ou le format fichier hosts :

**Format ABP :**

```
||ads.example.com^
||tracker.analytics.io^
```

**Format hosts :**

```
0.0.0.0 ads.example.com
127.0.0.1 tracker.analytics.io
```

Les lignes commençant par `!`, `#` ou `[` sont traitées comme des commentaires et ignorées.

### Structure du répertoire de données

```
~/.sd/adblock/
  enabled           # Fichier indicateur (présent quand adblock est actif)
  config.json       # Configuration de la liste source
  blocked_log.jsonl # Journal de blocage persistant
  lists/            # Fichiers de listes de filtres mis en cache
```

::: warning
L'activation et la désactivation d'adblock modifient votre fichier hosts système. Utilisez toujours `sd adblock disable` pour supprimer proprement les entrées plutôt que de modifier le fichier hosts manuellement. La commande nécessite des privilèges root/administrateur.
:::

### Exemples

**Flux de travail d'installation complet :**

```bash
# Activer avec les listes par défaut
sudo sd adblock enable

# Ajouter une liste de blocage de logiciels malveillants personnalisée
sd adblock add threatfox-domains https://threatfox.abuse.ch/export/hostfile/ --category malware

# Re-synchroniser pour télécharger la nouvelle liste
sudo sd adblock sync

# Vérifier qu'un domaine malveillant connu est bloqué
sd adblock check malware-c2.example.com

# Vérifier les statistiques
sd adblock stats

# Afficher les blocages récents
sd adblock log --count 20
```

**Désactiver et nettoyer :**

```bash
sudo sd adblock disable
```

### Étapes suivantes

- Configurez le [Proxy DNS](#dns-proxy) pour un filtrage DNS complet avec transfert en amont
- Configurez les [Alertes webhook](../alerts/) pour être notifié lorsque des domaines sont bloqués
- Explorez la [Référence CLI](/fr/sd/cli/) pour la liste complète des commandes

---

## Proxy DNS {#dns-proxy}

La commande `sd dns-proxy` démarre un serveur proxy DNS local qui intercepte les requêtes DNS et les filtre à travers trois moteurs avant de les transmettre à un résolveur en amont :

1. **Moteur adblock** -- bloque les publicités, les traceurs et les domaines malveillants des listes de filtres
2. **Flux de domaines IOC** -- bloque les domaines des indicateurs de compromission du renseignement sur les menaces
3. **Liste de blocage DNS personnalisée** -- bloque les domaines des listes définies par l'utilisateur

Les requêtes qui correspondent à n'importe quel filtre reçoivent `0.0.0.0` en réponse (NXDOMAIN). Toutes les autres requêtes sont transmises au serveur DNS en amont configuré. Chaque requête et son état de résolution est journalisé dans un fichier JSONL.

### Démarrage rapide

```bash
# Démarrer le proxy DNS avec les valeurs par défaut (écoute 127.0.0.1:53, amont 8.8.8.8:53)
sudo sd dns-proxy
```

::: tip
Le proxy écoute sur le port 53 par défaut, ce qui nécessite des privilèges root. Pour les tests sans privilèges, utilisez un port élevé comme `--listen 127.0.0.1:5353`.
:::

### Options de la commande

```bash
sd dns-proxy [OPTIONS]
```

| Option | Défaut | Description |
|--------|---------|-------------|
| `--listen` | `127.0.0.1:53` | Adresse et port à écouter |
| `--upstream` | `8.8.8.8:53` | Serveur DNS en amont vers lequel transmettre les requêtes non bloquées |
| `--log-path` | `/tmp/sd-dns.log` | Chemin du fichier journal JSONL des requêtes |

### Exemples d'utilisation

#### Utilisation de base

Démarrer le proxy sur l'adresse par défaut avec Google DNS en amont :

```bash
sudo sd dns-proxy
```

Sortie :

```
>>> Starting DNS proxy (listen=127.0.0.1:53, upstream=8.8.8.8:53, log=/tmp/sd-dns.log)
>>> Filter engines: adblock + dns_blocklist + ioc_domains
>>> Press Ctrl+C to stop.
```

#### Adresse d'écoute et DNS en amont personnalisés

Utiliser Cloudflare DNS en amont et écouter sur un port personnalisé :

```bash
sudo sd dns-proxy --listen 127.0.0.1:5353 --upstream 1.1.1.1:53
```

#### Chemin de journal personnalisé

Écrire les journaux de requêtes à un emplacement spécifique :

```bash
sudo sd dns-proxy --log-path /var/log/sd/dns-queries.jsonl
```

#### Combinaison avec adblock

Le proxy DNS charge automatiquement les listes de filtres adblock depuis `~/.sd/adblock/`. Pour une meilleure couverture :

```bash
# Étape 1 : Activer et synchroniser les listes adblock
sudo sd adblock enable
sd adblock sync

# Étape 2 : Démarrer le proxy DNS (il récupère les règles adblock automatiquement)
sudo sd dns-proxy
```

Le proxy lit les mêmes listes de filtres mises en cache utilisées par `sd adblock`. Toutes les listes ajoutées via `sd adblock add` sont automatiquement disponibles pour le proxy après son redémarrage.

### Configurer votre système pour utiliser le proxy

#### Linux (systemd-resolved)

Modifiez `/etc/systemd/resolved.conf` :

```ini
[Resolve]
DNS=127.0.0.1
```

Puis redémarrez :

```bash
sudo systemctl restart systemd-resolved
```

#### Linux (resolv.conf)

```bash
echo "nameserver 127.0.0.1" | sudo tee /etc/resolv.conf
```

#### macOS

```bash
sudo networksetup -setdnsservers Wi-Fi 127.0.0.1
```

Pour rétablir :

```bash
sudo networksetup -setdnsservers Wi-Fi empty
```

::: warning
Rediriger tout le trafic DNS vers le proxy local signifie que si le proxy est arrêté, la résolution DNS échouera jusqu'à ce que vous restauriez les paramètres originaux ou redémarriez le proxy.
:::

### Format des journaux

Le proxy DNS écrit des lignes JSONL (un objet JSON par ligne) dans le chemin de journal configuré. Chaque entrée contient :

```json
{
  "timestamp": "2026-03-20T14:30:00.123Z",
  "query": "ads.example.com",
  "type": "A",
  "action": "blocked",
  "filter": "adblock",
  "upstream_ms": null
}
```

```json
{
  "timestamp": "2026-03-20T14:30:00.456Z",
  "query": "docs.example.com",
  "type": "A",
  "action": "forwarded",
  "filter": null,
  "upstream_ms": 12
}
```

| Champ | Description |
|-------|-------------|
| `timestamp` | Horodatage ISO 8601 de la requête |
| `query` | Le nom de domaine interrogé |
| `type` | Type d'enregistrement DNS (A, AAAA, CNAME, etc.) |
| `action` | `blocked` ou `forwarded` |
| `filter` | Quel filtre a correspondu : `adblock`, `ioc`, `blocklist` ou `null` |
| `upstream_ms` | Temps aller-retour vers le DNS en amont (null si bloqué) |

### Architecture

```
Requête DNS client (port 53)
        |
        v
  +------------------+
  |  sd dns-proxy     |
  |                  |
  |  1. Adblock      |---> bloqué? --> répondre 0.0.0.0
  |  2. Domaines IOC |---> bloqué? --> répondre 0.0.0.0
  |  3. Liste DNS    |---> bloqué? --> répondre 0.0.0.0
  |                  |
  |  Non bloqué :    |
  |  Transmettre au  |---> DNS en amont (ex. 8.8.8.8)
  |  DNS en amont    |<--- réponse
  |                  |
  |  Journaliser JSONL|
  +------------------+
        |
        v
  Le client reçoit la réponse
```

### Exécuter en tant que service

Pour exécuter le proxy DNS comme service systemd persistant :

```bash
# Créer un fichier d'unité systemd
sudo tee /etc/systemd/system/sd-dns.service << 'EOF'
[Unit]
Description=SD DNS Proxy
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sd dns-proxy --listen 127.0.0.1:53 --upstream 8.8.8.8:53 --log-path /var/log/sd/dns-queries.jsonl
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

# Activer et démarrer
sudo systemctl daemon-reload
sudo systemctl enable --now sd-dns
```

::: tip
Pour une expérience en arrière-plan entièrement gérée, envisagez d'utiliser `sd daemon` à la place, qui combine la surveillance de fichiers en temps réel, les mises à jour automatiques des signatures et peut être étendu pour inclure la fonctionnalité de proxy DNS.
:::

### Étapes suivantes

- Configurez les [listes de filtres adblock](#adblock) pour un blocage complet des domaines
- Configurez la [Surveillance en temps réel](../realtime/) pour la protection du système de fichiers aux côtés du filtrage DNS
- Consultez la [Référence de configuration](/fr/sd/configuration/#reference) pour les paramètres liés au proxy
