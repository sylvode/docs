---
title: Installation
description: "Installer WAF avec Docker Compose, Cargo ou en compilant depuis les sources. Inclut les prérequis, les notes par plateforme et la vérification post-installation."
---
# Installation

WAF prend en charge trois méthodes d'installation. Choisissez celle qui convient le mieux à votre flux de travail.

::: tip Recommandé
**Docker Compose** est le moyen le plus rapide de démarrer. Il lance WAF, PostgreSQL et l'interface d'administration en une seule commande.
:::

## Prérequis

| Exigence | Minimum | Notes |
|-------------|---------|-------|
| Système d'exploitation | Linux (x86_64, aarch64), macOS (12+) | Windows via WSL2 |
| PostgreSQL | 16+ | Inclus dans Docker Compose |
| Rust (compilation depuis sources uniquement) | 1.95 | Non nécessaire pour l'installation Docker |
| Node.js (compilation de l'interface d'administration uniquement) | 18+ | Non nécessaire pour l'installation Docker |
| Docker | 20.10+ | Ou Podman 3.0+ |
| Espace disque | 500 Mo | ~100 Mo binaire + ~400 Mo données PostgreSQL |
| RAM | 512 Mo | 2 Go+ recommandé pour la production |

## Méthode 1 : Docker Compose (Recommandé)

Clonez le dépôt et démarrez tous les services avec Docker Compose :

```bash
git clone https://github.com/sylvode/waf
cd waf

# Examinez et modifiez les variables d'environnement dans docker-compose.yml
# (mot de passe de base de données, identifiants admin, ports d'écoute)
docker compose up -d
```

Cela démarre trois conteneurs :

| Conteneur | Port | Description |
|-----------|------|-------------|
| `waf` | `80`, `443` | Proxy inverse (HTTP + HTTPS) |
| `waf` | `9527` | API d'administration + Interface Vue 3 |
| `postgres` | `5432` | Base de données PostgreSQL 16 |

Vérifiez le déploiement :

```bash
# Vérifier l'état des conteneurs
docker compose ps

# Vérifier le point de terminaison de santé
curl http://localhost:9527/health
```

Ouvrez l'interface d'administration à `http://localhost:9527` et connectez-vous avec les identifiants par défaut : `admin` / `admin`.

::: warning Changer le mot de passe par défaut
Changez le mot de passe admin par défaut immédiatement après la première connexion. Allez dans **Paramètres > Compte** dans l'interface d'administration ou utilisez l'API.
:::

### Docker Compose avec Podman

Si vous utilisez Podman au lieu de Docker :

```bash
podman-compose up -d --build
```

::: info DNS Podman
Lors de l'utilisation de Podman, l'adresse du résolveur DNS pour la communication inter-conteneurs est `10.89.0.1` au lieu du `127.0.0.11` de Docker. Le fichier `docker-compose.yml` inclus gère cela automatiquement.
:::

## Méthode 2 : Installation Cargo

Si vous avez Rust installé, vous pouvez installer WAF depuis le dépôt :

```bash
git clone https://github.com/sylvode/waf
cd waf
cargo build --release
```

Le binaire se trouve à `target/release/prx-waf`. Copiez-le dans votre PATH :

```bash
sudo cp target/release/prx-waf /usr/local/bin/prx-waf
```

::: warning Dépendances de compilation
La compilation Cargo compile les dépendances natives. Sur Debian/Ubuntu, vous pourriez avoir besoin :
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
Sur macOS, les Xcode Command Line Tools sont nécessaires :
```bash
xcode-select --install
```
:::

### Configuration de la base de données

WAF nécessite une base de données PostgreSQL 16+ :

```bash
# Créer la base de données et l'utilisateur
createdb prx_waf
createuser prx_waf

# Exécuter les migrations
./target/release/prx-waf -c configs/default.toml migrate

# Créer l'utilisateur admin par défaut (admin/admin)
./target/release/prx-waf -c configs/default.toml seed-admin
```

### Démarrer le serveur

```bash
./target/release/prx-waf -c configs/default.toml run
```

Cela démarre le proxy inverse sur les ports 80/443 et l'API d'administration sur le port 9527.

## Méthode 3 : Compilation depuis les sources (Développement)

Pour le développement avec rechargement en direct de l'interface d'administration :

```bash
git clone https://github.com/sylvode/waf
cd waf

# Compiler le backend Rust
cargo build

# Compiler l'interface d'administration
cd web/admin-ui
npm install
npm run build
cd ../..

# Démarrer le serveur de développement
cargo run -- -c configs/default.toml run
```

### Compiler l'interface d'administration pour la production

```bash
cd web/admin-ui
npm install
npm run build
```

Les fichiers compilés sont intégrés dans le binaire Rust au moment de la compilation et servis par le serveur API.

## Service systemd

Pour les déploiements de production sur métal nu, créez un service systemd :

```ini
# /etc/systemd/system/prx-waf.service
[Unit]
Description=WAF Web Application Firewall
After=network.target postgresql.service

[Service]
Type=simple
User=waf
ExecStart=/usr/local/bin/prx-waf -c /etc/waf/config.toml run
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now prx-waf
sudo systemctl status prx-waf
```

## Vérifier l'installation

Après l'installation, vérifiez que WAF est en cours d'exécution :

```bash
# Vérifier le point de terminaison de santé
curl http://localhost:9527/health

# Vérifier l'interface d'administration
curl -s http://localhost:9527 | head -5
```

Connectez-vous à l'interface d'administration à `http://localhost:9527` pour vérifier que le tableau de bord se charge correctement.

## Étapes suivantes

- [Démarrage rapide](#quickstart) -- Protéger votre première application en 5 minutes
- [Configuration](/fr/waf/configuration/) -- Personnaliser les paramètres WAF
- [Moteur de règles](/fr/waf/rules/) -- Comprendre le pipeline de détection

---

## Démarrage rapide {#quickstart}

Ce guide vous amène de zéro à une application web entièrement protégée en moins de 5 minutes. À la fin, WAF proxiera le trafic vers votre backend, bloquera les attaques courantes et journalisera les événements de sécurité.

::: tip Prérequis
Vous avez besoin de Docker et Docker Compose installés. Consultez le [Guide d'installation](/fr/waf/getting-started/installation) pour d'autres méthodes.
:::

### Étape 1 : Démarrer WAF

Clonez le dépôt et démarrez tous les services :

```bash
git clone https://github.com/sylvode/waf
cd waf
docker compose up -d
```

Vérifiez que tous les conteneurs sont en cours d'exécution :

```bash
docker compose ps
```

Sortie attendue :

```
NAME         SERVICE     STATUS
waf      waf     running
postgres     postgres    running
```

### Étape 2 : Se connecter à l'interface d'administration

Ouvrez votre navigateur et naviguez vers `http://localhost:9527`. Connectez-vous avec les identifiants par défaut :

- **Nom d'utilisateur :** `admin`
- **Mot de passe :** `admin`

::: warning
Changez le mot de passe par défaut immédiatement après votre première connexion.
:::

### Étape 3 : Ajouter un hôte backend

Ajoutez votre premier hôte protégé via l'interface d'administration ou l'API :

**Via l'interface d'administration :**
1. Naviguez vers **Hôtes** dans la barre latérale
2. Cliquez sur **Ajouter un hôte**
3. Remplissez :
   - **Hôte :** `example.com` (le domaine que vous voulez protéger)
   - **Hôte distant :** `192.168.1.100` (l'IP de votre serveur backend)
   - **Port distant :** `8080` (le port de votre serveur backend)
   - **Statut de garde :** Activé
4. Cliquez sur **Enregistrer**

**Via l'API :**

```bash
# Obtenir un jeton JWT
TOKEN=$(curl -s -X POST http://localhost:9527/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' | jq -r '.token')

# Ajouter un hôte
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "192.168.1.100",
    "remote_port": 8080,
    "guard_status": true
  }'
```

### Étape 4 : Tester la protection

Envoyez une requête légitime à travers le proxy :

```bash
curl -H "Host: example.com" http://localhost/
```

Vous devriez recevoir la réponse normale de votre backend. Testez maintenant que le WAF bloque une tentative d'injection SQL :

```bash
curl -H "Host: example.com" "http://localhost/?id=1%20OR%201=1--"
```

Réponse attendue : **403 Forbidden**

Testez une tentative XSS :

```bash
curl -H "Host: example.com" "http://localhost/?q=<script>alert(1)</script>"
```

Réponse attendue : **403 Forbidden**

Testez une tentative de traversée de chemin :

```bash
curl -H "Host: example.com" "http://localhost/../../etc/passwd"
```

Réponse attendue : **403 Forbidden**

### Étape 5 : Surveiller les événements de sécurité

Affichez les attaques bloquées dans l'interface d'administration :

1. Naviguez vers **Événements de sécurité** dans la barre latérale
2. Vous devriez voir les requêtes bloquées de l'étape 4
3. Chaque événement affiche le type d'attaque, l'IP source, la règle correspondante et l'horodatage

Ou interrogez les événements via l'API :

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:9527/api/security-events
```

```json
{
  "events": [
    {
      "id": 1,
      "host": "example.com",
      "source_ip": "172.18.0.1",
      "attack_type": "sqli",
      "rule_id": "CRS-942100",
      "action": "block",
      "timestamp": "2026-03-21T10:05:32Z"
    }
  ]
}
```

### Étape 6 : Activer la surveillance en temps réel (Optionnel)

Connectez-vous au point de terminaison WebSocket pour les événements de sécurité en direct :

```bash
# Utiliser websocat ou un client WebSocket similaire
websocat ws://localhost:9527/ws/events
```

Les événements sont diffusés en temps réel au fur et à mesure que les attaques sont détectées et bloquées.

### Ce que vous avez maintenant

Après avoir complété ces étapes, votre configuration comprend :

| Composant | État |
|-----------|--------|
| Proxy inverse | En écoute sur le port 80/443 |
| Moteur WAF | Pipeline de détection 16 phases actif |
| Règles intégrées | OWASP CRS (310+ règles) activé |
| Interface d'administration | En cours d'exécution sur le port 9527 |
| PostgreSQL | Stocke la configuration, les règles et les événements |
| Surveillance en temps réel | Flux d'événements WebSocket disponible |

### Étapes suivantes

- [Moteur de règles](/fr/waf/rules/) -- Comprendre le fonctionnement du moteur de règles YAML
- [Syntaxe YAML](/fr/waf/rules/#yaml-syntax) -- Apprendre le schéma de règles pour les règles personnalisées
- [Proxy inverse](/fr/waf/gateway/#reverse-proxy) -- Configurer l'équilibrage de charge et le routage en amont
- [SSL/TLS](/fr/waf/gateway/#ssl-tls) -- Activer HTTPS avec les certificats Let's Encrypt automatiques
- [Référence de configuration](/fr/waf/configuration/#reference) -- Affiner chaque aspect de WAF
