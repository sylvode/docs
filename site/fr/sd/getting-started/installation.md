---
title: Installation
description: Installer SD sur Linux, macOS ou Windows WSL2 via le script d'installation, Cargo, la compilation depuis les sources ou Docker.
---
# Installation

SD supporte quatre méthodes d'installation. Choisissez celle qui correspond le mieux à votre flux de travail.

::: tip Recommandé
Le **script d'installation** est la méthode la plus rapide pour démarrer. Il détecte votre plateforme, télécharge le binaire correct et le place dans votre PATH.
:::

## Prérequis

| Exigence | Minimum | Notes |
|----------|---------|-------|
| Système d'exploitation | Linux (x86_64, aarch64), macOS (12+), Windows (WSL2) | Windows natif non supporté |
| Espace disque | 200 Mo | ~50 Mo pour le binaire + ~150 Mo pour la base de signatures |
| RAM | 512 Mo | 2 Go+ recommandé pour les scans de grands répertoires |
| Rust (compilation depuis les sources uniquement) | 1.98 | Non requis pour le script ou l'installation Docker |
| Git (compilation depuis les sources uniquement) | 2.30+ | Pour cloner le dépôt |
| Docker (Docker uniquement) | 20.10+ | Ou Podman 3.0+ |

## Méthode 1 : Script d'installation (recommandé)

Le script d'installation télécharge le dernier binaire de version pour votre plateforme et le place dans `/usr/local/bin`.

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

Pour installer une version spécifique :

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash -s -- --version v0.3.0
```

Le script supporte les variables d'environnement suivantes :

| Variable | Défaut | Description |
|----------|--------|-------------|
| `INSTALL_DIR` | `/usr/local/bin` | Répertoire d'installation personnalisé |
| `VERSION` | `latest` | Version de version spécifique |
| `ARCH` | auto-détecté | Remplacer l'architecture (`x86_64`, `aarch64`) |

## Méthode 2 : Installation via Cargo

Si vous avez Rust installé, vous pouvez installer directement depuis crates.io :

```bash
# Homebrew (macOS/Linux)
brew install sylvode/tap/sd

# Scoop (Windows)
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd

# Or build from source (do not use crates.io `sd`)
git clone https://github.com/sylvode/sd.git && cd sd && cargo build --release
```

Cela compile depuis les sources et place le binaire `sd` dans `~/.cargo/bin/`.

::: warning Dépendances de compilation
L'installation via Cargo compile les dépendances natives. Sur Debian/Ubuntu, vous aurez peut-être besoin de :
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
Sur macOS, les outils en ligne de commande Xcode sont requis :
```bash
xcode-select --install
```
:::

## Méthode 3 : Compilation depuis les sources

Clonez le dépôt et compilez en mode release :

```bash
git clone https://github.com/sylvode/sd.git
cd sd
cargo build --release
```

Le binaire se trouve dans `target/release/sd`. Copiez-le dans votre PATH :

```bash
sudo cp target/release/sd /usr/local/bin/sd
```

### Options de compilation

| Indicateur de fonctionnalité | Défaut | Description |
|------------------------------|--------|-------------|
| *(default)* | enabled | YARA-X, hash/heuristic scan, `sd tui` terminal UI |
| `ebpf` | optional (Linux) | eBPF kernel runtime monitoring (`--features ebpf`) |

Pour compiler avec le support d'inférence ML :

```bash
cargo build --release --features ebpf
# Note: ONNX ML is a library feature in prx-sd-heuristic (`onnx`), not a CLI flag.
```

Pour compiler l'interface graphique de bureau :

```bash
# Terminal UI is built into the default `sd` binary:
sd tui
```

## Méthode 4 : Docker

Récupérez l'image Docker officielle :

```bash
docker pull ghcr.io/sylvode/sd:latest
```

Exécutez une analyse en montant un répertoire cible :

```bash
docker run --rm -v /path/to/scan:/scan ghcr.io/sylvode/sd:latest scan /scan --recursive
```

Pour la surveillance en temps réel, exécutez comme démon :

```bash
docker run -d \
  --name sd \
  --restart unless-stopped \
  -v /home:/watch/home:ro \
  -v /tmp:/watch/tmp:ro \
  ghcr.io/sylvode/sd:latest \
  monitor /watch/home /watch/tmp
```

::: tip Docker Compose
Un fichier `docker-compose.yml` est disponible à la racine du dépôt pour les déploiements en production avec des mises à jour automatiques des signatures.
:::

## Notes par plateforme

### Linux

SD fonctionne sur toute distribution Linux moderne. Pour la surveillance en temps réel, le sous-système `inotify` est utilisé. Vous devrez peut-être augmenter la limite de surveillance pour les grandes arborescences de répertoires :

```bash
echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

La détection de rootkits et l'analyse de la mémoire nécessitent des privilèges root.

### macOS

SD utilise FSEvents pour la surveillance en temps réel sur macOS. Apple Silicon (aarch64) et Intel (x86_64) sont tous deux supportés. Le script d'installation détecte automatiquement votre architecture.

::: warning macOS Gatekeeper
Si macOS bloque le binaire, supprimez l'attribut de quarantaine :
```bash
xattr -d com.apple.quarantine /usr/local/bin/sd
```
:::

### Windows (WSL2)

SD s'exécute dans WSL2 en utilisant le binaire Linux. Installez d'abord WSL2 avec une distribution Linux, puis suivez les étapes d'installation Linux. Le support Windows natif est prévu pour une version future.

## Vérifier l'installation

Après l'installation, vérifiez que `sd` fonctionne :

```bash
sd --version
```

Sortie attendue :

```
sd 0.3.0
```

Vérifiez l'état complet du système, y compris la base de données de signatures :

```bash
sd info
```

Cela affiche la version installée, le nombre de signatures, le nombre de règles YARA et les chemins de la base de données.

## Désinstallation

### Script / Installation via Cargo

```bash
# Supprimer le binaire
sudo rm /usr/local/bin/sd
# Ou si installé via Cargo
rm -f ~/.local/bin/sd

# Supprimer la base de données de signatures et la configuration
rm -rf ~/.config/sd
rm -rf ~/.local/share/sd
```

### Docker

```bash
docker stop sd && docker rm sd
docker rmi ghcr.io/sylvode/sd:latest
```

## Étapes suivantes

- [Démarrage rapide](#quickstart) -- Commencer à analyser en 5 minutes
- [Analyse de fichiers et répertoires](/fr/sd/scanning/#file-scan) -- Référence complète de la commande `sd scan`
- [Présentation du moteur de détection](/fr/sd/detection/) -- Comprendre le pipeline multicouche

---

## Démarrage rapide {#quickstart}

Ce guide vous amène de zéro à votre première analyse de logiciels malveillants en moins de 5 minutes. À la fin, vous aurez SD installé, les signatures mises à jour et la surveillance en temps réel en cours d'exécution.

::: tip Prérequis
Vous avez besoin d'un système Linux ou macOS avec `curl` installé. Consultez le [Guide d'installation](/fr/sd/getting-started/installation) pour d'autres méthodes et détails par plateforme.
:::

### Étape 1 : Installer SD

Téléchargez et installez la dernière version avec le script d'installation :

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

Vérifiez l'installation :

```bash
sd --version
```

Vous devriez voir une sortie comme :

```
sd 0.3.0
```

### Étape 2 : Mettre à jour la base de données de signatures

SD est livré avec une liste de blocage intégrée, mais vous devez télécharger les derniers renseignements sur les menaces pour une protection complète. La commande `update` récupère les signatures de hachage et les règles YARA de toutes les sources configurées :

```bash
sd update
```

Sortie attendue :

```
[INFO] Updating hash signatures...
[INFO]   MalwareBazaar: 12,847 hashes (last 48h)
[INFO]   URLhaus: 8,234 hashes
[INFO]   Feodo Tracker: 1,456 hashes
[INFO]   ThreatFox: 5,891 hashes
[INFO] Updating YARA rules...
[INFO]   Built-in rules: 64
[INFO]   Yara-Rules/rules: 12,400
[INFO]   Neo23x0/signature-base: 8,200
[INFO]   ReversingLabs: 9,500
[INFO]   ESET IOC: 3,800
[INFO]   InQuest: 4,836
[INFO] Signature database updated successfully.
[INFO] Total: 28,428 hashes, 38,800 YARA rules
```

::: tip Mise à jour complète
Pour inclure la base de données VirusShare complète (20M+ hachages MD5), exécutez :
```bash
sd update --full
```
Cela prend plus de temps mais offre une couverture de hachage maximale.
:::

### Étape 3 : Analyser un fichier ou un répertoire

Analyser un seul fichier suspect :

```bash
sd scan /path/to/suspicious_file
```

Analyser un répertoire entier de manière récursive :

```bash
sd scan /home --recursive
```

Exemple de sortie pour un répertoire sain :

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 0
Status:  CLEAN

Duration: 2.3s
```

Exemple de sortie lorsque des menaces sont trouvées :

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 2

  [MALICIOUS] /home/user/downloads/invoice.exe
    Match: SHA-256 hash (MalwareBazaar)
    Family: Emotet
    Action: None (use --auto-quarantine to isolate)

  [SUSPICIOUS] /home/user/downloads/tool.bin
    Match: Heuristic analysis
    Score: 45/100
    Findings: High entropy (7.8), UPX packed
    Action: None

Duration: 3.1s
```

### Étape 4 : Examiner les résultats et agir

Pour un rapport JSON détaillé adapté à l'automatisation ou à l'ingestion de journaux :

```bash
sd scan /home --recursive --json
```

```json
{
  "scan_id": "a1b2c3d4",
  "timestamp": "2026-03-21T10:00:00Z",
  "files_scanned": 1847,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "detection_layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924..."
    }
  ],
  "duration_ms": 3100
}
```

Pour mettre automatiquement en quarantaine les menaces détectées lors d'une analyse :

```bash
sd scan /home --recursive --auto-quarantine
```

Les fichiers mis en quarantaine sont déplacés vers un répertoire sécurisé et chiffré. Vous pouvez les lister et les restaurer :

```bash
# Lister les fichiers en quarantaine
sd quarantine list

# Restaurer un fichier par son ID de quarantaine
sd quarantine restore QR-20260321-001
```

::: warning Quarantaine
Les fichiers mis en quarantaine sont chiffrés et ne peuvent pas être exécutés accidentellement. N'utilisez `sd quarantine restore` que si vous êtes certain que le fichier est un faux positif.
:::

### Étape 5 : Activer la surveillance en temps réel

Démarrez le moniteur en temps réel pour surveiller les répertoires à la recherche de fichiers nouveaux ou modifiés :

```bash
sd monitor /home /tmp /var/www
```

Le moniteur s'exécute au premier plan et analyse les fichiers au fur et à mesure qu'ils sont créés ou modifiés :

```
[INFO] Monitoring 3 directories...
[INFO] Press Ctrl+C to stop.
[2026-03-21 10:05:32] SCAN /home/user/downloads/update.bin → CLEAN
[2026-03-21 10:07:15] SCAN /tmp/payload.sh → [MALICIOUS] YARA: linux_backdoor_reverse_shell
```

Pour exécuter le moniteur comme service en arrière-plan :

```bash
# Installer et démarrer le service systemd
sd service install
sd service start

# Vérifier l'état du service
sd service status
```

### Ce que vous avez maintenant

Après avoir suivi ces étapes, votre système dispose de :

| Composant | État |
|-----------|------|
| Binaire `sd` | Installé dans le PATH |
| Base de données de hachages | 28 000+ hachages SHA-256/MD5 dans LMDB |
| Règles YARA | 38 800+ règles provenant de 8 sources |
| Moniteur en temps réel | Surveille les répertoires spécifiés |

### Étapes suivantes

- [Analyse de fichiers et répertoires](/fr/sd/scanning/#file-scan) -- Explorez toutes les options de `sd scan` incluant les threads, les exclusions et les limites de taille
- [Analyse de la mémoire](/fr/sd/scanning/#memory-scan) -- Analyser la mémoire des processus en cours d'exécution pour les menaces en mémoire
- [Détection de rootkits](/fr/sd/scanning/#rootkit) -- Vérifier les rootkits kernel et espace utilisateur
- [Moteur de détection](/fr/sd/detection/) -- Comprendre le fonctionnement du pipeline multicouche
- [Règles YARA](/fr/sd/detection/#yara-rules) -- En savoir plus sur les sources de règles et les règles personnalisées
