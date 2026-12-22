---
title: Gestion de la quarantaine
description: "Gérer les menaces mises en quarantaine avec un coffre-fort chiffré AES-256-GCM, restaurer des fichiers et examiner les statistiques de quarantaine."
---
# Gestion de la quarantaine

Lorsque SD détecte une menace, il peut isoler le fichier dans un coffre-fort de quarantaine chiffré. Les fichiers mis en quarantaine sont chiffrés avec AES-256-GCM, renommés et déplacés vers un répertoire sécurisé où ils ne peuvent pas être exécutés accidentellement. Toutes les métadonnées originales sont préservées pour l'analyse forensique.

## Fonctionnement de la quarantaine

```
Menace détectée
  1. Générer une clé AES-256-GCM aléatoire
  2. Chiffrer le contenu du fichier
  3. Stocker le blob chiffré dans vault.bin
  4. Sauvegarder les métadonnées (chemin original, hachage, infos de détection) en JSON
  5. Supprimer le fichier original du disque
  6. Journaliser l'événement de quarantaine
```

Le coffre-fort de quarantaine est stocké dans `~/.sd/quarantine/` :

```
~/.sd/quarantine/
  vault.bin                    # Magasin de fichiers chiffrés (ajout uniquement)
  index.json                   # Index de quarantaine avec métadonnées
  entries/
    a1b2c3d4.json             # Métadonnées par entrée
    e5f6g7h8.json
```

Chaque entrée de quarantaine contient :

```json
{
  "id": "a1b2c3d4",
  "original_path": "/tmp/payload.exe",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
  "file_size": 245760,
  "detection": {
    "engine": "yara",
    "rule": "Win_Trojan_AgentTesla",
    "severity": "malicious"
  },
  "quarantined_at": "2026-03-21T10:15:32Z",
  "vault_offset": 1048576,
  "vault_length": 245792
}
```

::: tip
Le coffre-fort de quarantaine utilise le chiffrement authentifié (AES-256-GCM). Cela empêche à la fois l'exécution accidentelle des logiciels malveillants mis en quarantaine et la falsification des preuves.
:::

## Lister les fichiers en quarantaine

```bash
sd quarantine list [OPTIONS]
```

| Indicateur | Court | Défaut | Description |
|------------|-------|--------|-------------|
| `--json` | | `false` | Sortie en JSON |
| `--sort` | `-s` | `date` | Trier par : `date`, `name`, `size`, `severity` |
| `--filter` | `-f` | | Filtrer par gravité : `malicious`, `suspicious` |
| `--limit` | `-n` | tous | Nombre maximum d'entrées à afficher |

### Exemple

```bash
sd quarantine list
```

```
Quarantine Vault (4 entries, 1.2 MB)

ID        Date                 Size     Severity   Detection              Original Path
a1b2c3d4  2026-03-21 10:15:32  240 KB   malicious  Win_Trojan_AgentTesla  /tmp/payload.exe
e5f6g7h8  2026-03-20 14:22:01  512 KB   malicious  Ransom_LockBit3       /home/user/doc.pdf.lockbit
c9d0e1f2  2026-03-19 09:45:18  32 KB    suspicious  Suspicious_Script     /var/www/upload/shell.php
b3a4c5d6  2026-03-18 16:30:55  384 KB   malicious  SHA256_Match          /tmp/dropper.bin
```

## Restaurer des fichiers

Restaurer un fichier mis en quarantaine à son emplacement d'origine ou à un chemin spécifié :

```bash
sd quarantine restore <ID> [OPTIONS]
```

| Indicateur | Court | Défaut | Description |
|------------|-------|--------|-------------|
| `--to` | `-t` | chemin d'origine | Restaurer vers un emplacement différent |
| `--force` | `-f` | `false` | Écraser si la destination existe |

::: warning
La restauration d'un fichier en quarantaine replace un fichier malveillant ou suspect connu sur le disque. Ne restaurez les fichiers que si vous les avez confirmés comme faux positifs ou si vous en avez besoin pour une analyse dans un environnement isolé.
:::

### Exemples

```bash
# Restaurer à l'emplacement d'origine
sd quarantine restore a1b2c3d4

# Restaurer vers un répertoire spécifique pour analyse
sd quarantine restore a1b2c3d4 --to /tmp/analysis/

# Forcer l'écrasement si le fichier existe à la destination
sd quarantine restore a1b2c3d4 --to /tmp/analysis/ --force
```

## Supprimer les fichiers en quarantaine

Supprimer définitivement les entrées en quarantaine :

```bash
# Supprimer une seule entrée
sd quarantine delete <ID>

# Supprimer toutes les entrées
sd quarantine delete-all

# Supprimer les entrées de plus de 30 jours
sd quarantine delete --older-than 30d

# Supprimer toutes les entrées avec une gravité spécifique
sd quarantine delete --filter malicious
```

Lors de la suppression, les données chiffrées sont écrasées avec des zéros avant d'être supprimées du coffre-fort.

::: warning
La suppression est permanente. Les données de fichier chiffrées et les métadonnées sont irrécupérables après la suppression. Envisagez d'exporter les entrées pour archivage avant de les supprimer.
:::

## Statistiques de quarantaine

Afficher des statistiques agrégées sur le coffre-fort de quarantaine :

```bash
sd quarantine stats
```

```
Quarantine Statistics
  Total entries:       47
  Total size:          28.4 MB (encrypted)
  Oldest entry:        2026-02-15
  Newest entry:        2026-03-21

  By severity:
    Malicious:         31 (65.9%)
    Suspicious:        16 (34.1%)

  By detection engine:
    YARA rules:        22 (46.8%)
    Hash match:        15 (31.9%)
    Heuristic:          7 (14.9%)
    Ransomware:         3 (6.4%)

  Top detections:
    Win_Trojan_Agent    8 entries
    Ransom_LockBit3     5 entries
    SHA256_Match        5 entries
    Suspicious_Script   4 entries
```

## Quarantaine automatique

Activer la mise en quarantaine automatique lors des analyses ou de la surveillance :

```bash
# Analyser avec mise en quarantaine automatique
sd scan /tmp --auto-quarantine

# Surveiller avec mise en quarantaine automatique
sd monitor --auto-quarantine /home /tmp

# Démon avec mise en quarantaine automatique
sd daemon start --auto-quarantine
```

Ou la définir comme politique par défaut :

```toml
[policy]
on_malicious = "quarantine"
on_suspicious = "report"
```

## Exporter les données de quarantaine

Exporter les métadonnées de quarantaine pour les rapports ou l'intégration SIEM :

```bash
# Exporter toutes les métadonnées en JSON
sd quarantine list --json > quarantine_report.json

# Exporter les statistiques en JSON
sd quarantine stats --json > quarantine_stats.json
```

## Étapes suivantes

- [Réponse aux menaces](#remediation) -- configurer les politiques de réponse au-delà de la quarantaine
- [Surveillance de fichiers](/fr/sd/realtime/#monitor) -- protection en temps réel avec mise en quarantaine automatique
- [Alertes webhook](/fr/sd/alerts/#webhook) -- être notifié lorsque des fichiers sont mis en quarantaine
- [Renseignements sur les menaces](/fr/sd/signatures/) -- présentation de la base de données de signatures

---

## Réponse aux menaces {#remediation}

Le moteur de remédiation de SD fournit une réponse automatisée aux menaces au-delà de la simple détection. Lorsqu'une menace est identifiée, le moteur peut prendre des actions graduées allant de la journalisation à l'isolation réseau complète, selon la politique configurée.

### Types de réponse

| Action | Description | Réversible | Nécessite root |
|--------|-------------|-----------|--------------|
| **Report** | Journaliser la détection et continuer. Aucune action sur le fichier. | N/A | Non |
| **Quarantine** | Chiffrer et déplacer le fichier vers le coffre-fort de quarantaine. | Oui | Non |
| **Block** | Refuser l'accès/l'exécution du fichier via fanotify (Linux temps réel uniquement). | Oui | Oui |
| **Kill** | Terminer le processus qui a créé ou utilise le fichier malveillant. | Non | Oui |
| **Clean** | Supprimer le contenu malveillant du fichier tout en préservant l'original (ex. suppression de macro des documents Office). | Partiel | Non |
| **Delete** | Supprimer définitivement le fichier malveillant du disque. | Non | Non |
| **Isolate** | Bloquer tout accès réseau pour la machine en utilisant des règles de pare-feu. | Oui | Oui |
| **Blocklist** | Ajouter le hachage du fichier à la liste de blocage locale pour les analyses futures. | Oui | Non |

### Configuration des politiques

#### Utilisation des commandes sd policy

```bash
# Afficher la politique actuelle
sd policy show

# Définir la politique pour les détections malveillantes
sd policy set on_malicious quarantine

# Définir la politique pour les détections suspectes
sd policy set on_suspicious report

# Réinitialiser aux valeurs par défaut
sd policy reset
```

#### Exemple de sortie

```bash
sd policy show
```

```
Threat Response Policy
  on_malicious:    quarantine
  on_suspicious:   report
  blocklist_auto:  true
  notify_webhook:  true
  notify_email:    false
  clean_persistence: true
  network_isolate:   false
```

#### Fichier de configuration

Définissez les politiques dans `~/.sd/config.toml` :

```toml
[policy]
on_malicious = "quarantine"     # report | quarantine | block | kill | clean | delete
on_suspicious = "report"        # report | quarantine | block
blocklist_auto = true           # auto-add malicious hashes to local blocklist
clean_persistence = true        # remove persistence mechanisms on malicious detection
network_isolate = false         # enable network isolation for critical threats

[policy.notify]
webhook = true
email = false

[policy.escalation]
# Escalate to stronger action if same threat reappears
enabled = true
max_reappearances = 3
escalate_to = "delete"
```

::: tip
Les politiques `on_malicious` et `on_suspicious` acceptent différents ensembles d'actions. Les actions destructives comme `kill` et `delete` ne sont disponibles que pour `on_malicious`.
:::

### Nettoyage de la persistance

Lorsque `clean_persistence` est activé, SD analyse et supprime les mécanismes de persistance que les logiciels malveillants peuvent avoir installés. Cela s'exécute automatiquement après la mise en quarantaine ou la suppression d'une menace.

#### Points de persistance Linux

| Emplacement | Technique | Action de nettoyage |
|----------|-----------|----------------|
| `/etc/cron.d/`, `/var/spool/cron/` | Tâches cron | Supprimer les entrées cron malveillantes |
| `/etc/systemd/system/` | Services systemd | Désactiver et supprimer les unités malveillantes |
| `~/.config/systemd/user/` | Services systemd utilisateur | Désactiver et supprimer |
| `~/.bashrc`, `~/.profile` | Injection dans les RC shell | Supprimer les lignes injectées |
| `~/.ssh/authorized_keys` | Clés SSH backdoor | Supprimer les clés non autorisées |
| `/etc/ld.so.preload` | Détournement LD_PRELOAD | Supprimer les entrées preload malveillantes |
| `/etc/init.d/` | Scripts init SysV | Supprimer les scripts malveillants |

#### Points de persistance macOS

| Emplacement | Technique | Action de nettoyage |
|----------|-----------|----------------|
| `~/Library/LaunchAgents/` | Plists LaunchAgent | Décharger et supprimer |
| `/Library/LaunchDaemons/` | Plists LaunchDaemon | Décharger et supprimer |
| `~/Library/Application Support/` | Éléments de connexion | Supprimer les éléments malveillants |
| `/Library/StartupItems/` | Éléments de démarrage | Supprimer |
| `~/.zshrc`, `~/.bash_profile` | Injection dans les RC shell | Supprimer les lignes injectées |
| Keychain | Abus du trousseau | Alerter (pas de nettoyage automatique) |

#### Points de persistance Windows

| Emplacement | Technique | Action de nettoyage |
|----------|-----------|----------------|
| `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` | Clés de registre Run | Supprimer les valeurs malveillantes |
| `HKLM\SYSTEM\CurrentControlSet\Services` | Services malveillants | Arrêter, désactiver et supprimer |
| Dossier `Startup` | Raccourcis de démarrage | Supprimer les raccourcis malveillants |
| Planificateur de tâches | Tâches planifiées | Supprimer les tâches malveillantes |
| Abonnements WMI | Consommateurs d'événements WMI | Supprimer les abonnements malveillants |

::: warning
Le nettoyage de la persistance modifie les fichiers de configuration système et les entrées de registre. Examinez le journal de nettoyage dans `~/.sd/remediation.log` après chaque opération pour vérifier que seules les entrées malveillantes ont été supprimées.
:::

### Isolation réseau

Pour les menaces critiques (ransomwares actifs, exfiltration de données), SD peut isoler la machine du réseau :

#### Linux (iptables)

```bash
# SD ajoute ces règles automatiquement lors de l'isolation
iptables -I OUTPUT -j DROP
iptables -I INPUT -j DROP
iptables -I OUTPUT -d 127.0.0.1 -j ACCEPT
iptables -I INPUT -s 127.0.0.1 -j ACCEPT
```

#### macOS (pf)

```bash
# SD configure les règles pf
echo "block all" | pfctl -f -
echo "pass on lo0" | pfctl -f -
pfctl -e
```

Lever l'isolation :

```bash
sd isolate lift
```

::: warning
L'isolation réseau bloque TOUT le trafic réseau, y compris SSH. Assurez-vous d'avoir un accès physique ou une console hors bande avant d'activer l'isolation réseau automatique.
:::

### Journal de remédiation

Toutes les actions de remédiation sont journalisées dans `~/.sd/remediation.log` :

```json
{
  "timestamp": "2026-03-21T10:15:32Z",
  "threat_id": "a1b2c3d4",
  "file": "/tmp/payload.exe",
  "detection": "Win_Trojan_AgentTesla",
  "severity": "malicious",
  "actions_taken": [
    {"action": "quarantine", "status": "success"},
    {"action": "blocklist", "status": "success"},
    {"action": "clean_persistence", "status": "success", "items_removed": 2}
  ]
}
```

### Exemples

```bash
# Définir une politique agressive pour les serveurs
sd policy set on_malicious kill
sd policy set on_suspicious quarantine

# Définir une politique conservative pour les postes de travail
sd policy set on_malicious quarantine
sd policy set on_suspicious report

# Analyser avec une remédiation explicite
sd scan /tmp --on-malicious delete --on-suspicious quarantine

# Vérifier et lever l'isolation réseau
sd isolate status
sd isolate lift

# Afficher l'historique de remédiation
sd remediation log --last 50
sd remediation log --json > remediation_export.json
```

### Étapes suivantes

- [Gestion de la quarantaine](/fr/sd/quarantine/) -- gérer les fichiers mis en quarantaine
- [Protection contre les ransomwares](/fr/sd/realtime/#ransomware) -- réponse spécialisée aux ransomwares
- [Alertes webhook](/fr/sd/alerts/#webhook) -- notifier des actions de remédiation
- [Alertes e-mail](/fr/sd/alerts/#email) -- notifications par e-mail pour les menaces
