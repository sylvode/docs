---
title: Protection en temps reel
---

# Protection en temps reel

---

## Surveillance de fichiers {#monitor}

La commande `sd monitor` surveille les répertoires pour l'activité du système de fichiers et analyse les fichiers nouveaux ou modifiés en temps réel. C'est le moyen principal de détecter les logiciels malveillants au moment où ils atterrissent sur le disque, avant qu'ils aient la chance de s'exécuter.

### Utilisation

```bash
sd monitor [OPTIONS] [PATHS...]
```

Si aucun chemin n'est spécifié, `sd monitor` surveille le répertoire de travail actuel.

### Options

| Indicateur | Court | Défaut | Description |
|------------|-------|--------|-------------|
| `--recursive` | `-r` | `true` | Surveiller les répertoires de manière récursive |
| `--block` | `-b` | `false` | Bloquer l'exécution des fichiers jusqu'à la fin de l'analyse (Linux uniquement) |
| `--daemon` | `-d` | `false` | Exécuter en arrière-plan comme processus démon |
| `--pid-file` | | | Écrire le PID dans le fichier spécifié (implique `--daemon`) |
| `--exclude` | `-e` | | Motifs glob à exclure (répétable) |
| `--log-file` | | | Écrire la sortie de journal dans un fichier plutôt que stderr |
| `--auto-quarantine` | `-q` | `false` | Mettre automatiquement en quarantaine les menaces détectées |
| `--events` | | tous | Liste séparée par des virgules des événements à surveiller |
| `--json` | | `false` | Sortir les événements en lignes JSON |

### Mécanismes de plateforme

SD utilise l'API du système de fichiers la plus capable disponible sur chaque plateforme :

| Plateforme | API | Capacités |
|------------|-----|-----------|
| **Linux** | fanotify (kernel 5.1+) | Surveillance à l'échelle du système, contrôle des permissions d'exécution, transmission de descripteur de fichier |
| **Linux (repli)** | inotify | Surveillance par répertoire, pas de support de blocage |
| **macOS** | FSEvents | Surveillance récursive à faible latence, relecture d'événements historiques |
| **Windows** | ReadDirectoryChangesW | Surveillance asynchrone par répertoire avec ports de complétion |

::: tip
Sur Linux, `sd monitor` nécessite la capacité `CAP_SYS_ADMIN` (ou root) pour utiliser fanotify. Si non disponible, il se replie automatiquement sur inotify avec un avertissement.
:::

### Événements surveillés

Les événements du système de fichiers suivants déclenchent une analyse :

| Événement | Description | Plateformes |
|-----------|-------------|-------------|
| `Create` | Un nouveau fichier est créé | Toutes |
| `Modify` | Le contenu du fichier est écrit | Toutes |
| `CloseWrite` | Fichier fermé après écriture (évite les analyses partielles) | Linux |
| `Delete` | Un fichier est supprimé | Toutes |
| `Rename` | Un fichier est renommé ou déplacé | Toutes |
| `Open` | Un fichier est ouvert en lecture | Linux (fanotify) |
| `Execute` | Un fichier est sur le point d'être exécuté | Linux (fanotify) |

Filtrez les événements qui déclenchent des analyses avec `--events` :

```bash
# Analyser uniquement les nouveaux fichiers et les modifications
sd monitor --events Create,CloseWrite /home
```

### Mode blocage

Sur Linux avec fanotify, `--block` active le mode `FAN_OPEN_EXEC_PERM`. Dans ce mode, le kernel suspend l'exécution du processus jusqu'à ce que SD retourne un verdict :

```bash
sudo sd monitor --block /usr/local/bin /tmp
```

::: warning
Le mode blocage ajoute de la latence à chaque lancement de programme dans les chemins surveillés. Utilisez-le uniquement sur les répertoires à haut risque comme `/tmp` ou les dossiers de téléchargement, pas sur les chemins à l'échelle du système comme `/usr` ou `/lib`.
:::

Quand une menace est détectée en mode blocage :

1. L'ouverture/exécution du fichier est **refusée** par le kernel
2. L'événement est journalisé avec le verdict `BLOCKED`
3. Si `--auto-quarantine` est défini, le fichier est déplacé vers le coffre-fort de quarantaine

### Mode démon

Utilisez `--daemon` pour détacher le moniteur du terminal :

```bash
sd monitor --daemon --pid-file /var/run/sd-monitor.pid /home /tmp /var/www
```

Arrêtez le démon en envoyant `SIGTERM` :

```bash
kill $(cat /var/run/sd-monitor.pid)
```

Ou utilisez `sd daemon stop` si vous l'exécutez via le gestionnaire de démon. Consultez [Démon](#daemon) pour les détails.

### Exemples

```bash
# Surveiller les répertoires home et tmp
sd monitor /home /tmp

# Surveiller avec mise en quarantaine automatique
sd monitor --auto-quarantine /home/downloads

# Mode blocage sur Linux pour un répertoire sensible
sudo sd monitor --block --auto-quarantine /tmp

# Exclure les artefacts de build et node_modules
sd monitor -e "*.o" -e "node_modules/**" /home/dev/projects

# Exécuter comme démon avec journalisation JSON
sd monitor --daemon --json --log-file /var/log/sd-monitor.json /home

# Surveiller avec des événements spécifiques uniquement
sd monitor --events Create,Modify,Rename /var/www
```

### Sortie JSON

Lorsque `--json` est activé, chaque événement produit une seule ligne JSON :

```json
{
  "timestamp": "2026-03-21T10:15:32.456Z",
  "event": "CloseWrite",
  "path": "/tmp/payload.exe",
  "verdict": "malicious",
  "threat": "Win.Trojan.Agent-123456",
  "action": "quarantined",
  "scan_ms": 12
}
```

### Étapes suivantes

- [Démon](#daemon) -- exécuter la surveillance comme service en arrière-plan géré
- [Protection contre les ransomwares](#ransomware) -- détection comportementale spécialisée des ransomwares
- [Gestion de la quarantaine](/fr/sd/quarantine/) -- gérer les fichiers mis en quarantaine
- [Réponse aux menaces](/fr/sd/quarantine/#remediation) -- configurer les politiques de réponse automatique

---

## Processus démon {#daemon}

La commande `sd daemon` démarre SD comme processus d'arrière-plan de longue durée qui combine la surveillance des fichiers en temps réel avec les mises à jour automatiques des signatures. C'est la méthode recommandée pour exécuter SD sur les serveurs et postes de travail nécessitant une protection continue.

### Utilisation

```bash
sd daemon [SUBCOMMAND] [OPTIONS]
```

#### Sous-commandes

| Sous-commande | Description |
|---------------|-------------|
| `start` | Démarrer le démon (par défaut si aucune sous-commande n'est donnée) |
| `stop` | Arrêter le démon en cours d'exécution |
| `restart` | Arrêter et redémarrer le démon |
| `status` | Afficher l'état du démon et les statistiques |

### Options (start)

| Indicateur | Court | Défaut | Description |
|------------|-------|--------|-------------|
| `--watch` | `-w` | `/home,/tmp` | Chemins séparés par des virgules à surveiller |
| `--update-hours` | `-u` | `6` | Intervalle de mise à jour automatique des signatures en heures |
| `--no-update` | | `false` | Désactiver les mises à jour automatiques des signatures |
| `--block` | `-b` | `false` | Activer le mode blocage (fanotify Linux) |
| `--auto-quarantine` | `-q` | `false` | Mettre en quarantaine automatiquement les menaces |
| `--pid-file` | | `~/.sd/sd.pid` | Emplacement du fichier PID |
| `--log-file` | | `~/.sd/daemon.log` | Emplacement du fichier journal |
| `--log-level` | `-l` | `info` | Verbosité des journaux : `trace`, `debug`, `info`, `warn`, `error` |
| `--config` | `-c` | `~/.sd/config.toml` | Chemin vers le fichier de configuration |

### Ce que le démon gère

Lorsqu'il est démarré, `sd daemon` lance deux sous-systèmes :

1. **Moniteur de fichiers** -- surveille les chemins configurés pour les événements du système de fichiers et analyse les fichiers nouveaux ou modifiés. Équivalent à exécuter `sd monitor` avec les mêmes chemins.
2. **Planificateur de mises à jour** -- vérifie et télécharge périodiquement les nouvelles signatures de menaces (bases de données de hachages, règles YARA, flux IOC). Équivalent à exécuter `sd update` à l'intervalle configuré.

### Chemins surveillés par défaut

Lorsque `--watch` n'est pas spécifié, le démon surveille :

| Plateforme | Chemins par défaut |
|------------|-------------------|
| Linux | `/home`, `/tmp` |
| macOS | `/Users`, `/tmp`, `/private/tmp` |
| Windows | `C:\Users`, `C:\Windows\Temp` |

Remplacez ces valeurs par défaut dans le fichier de configuration ou via `--watch` :

```bash
sd daemon start --watch /home,/tmp,/var/www,/opt
```

### Vérifier l'état

Utilisez `sd daemon status` (ou le raccourci `sd status`) pour afficher l'état du démon :

```bash
sd status
```

```
SD Daemon Status
  State:          running (PID 48231)
  Uptime:         3 days, 14 hours, 22 minutes
  Watched paths:  /home, /tmp
  Files scanned:  12,847
  Threats found:  3 (2 quarantined, 1 reported)
  Last update:    2026-03-21 08:00:12 UTC (signatures v2026.0321.1)
  Next update:    2026-03-21 14:00:12 UTC
  Memory usage:   42 MB
```

### Intégration systemd (Linux)

Créer un service systemd pour le démarrage automatique :

```ini
[Unit]
Description=SD Antivirus Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=forking
ExecStart=/usr/local/bin/sd daemon start
ExecStop=/usr/local/bin/sd daemon stop
ExecReload=/bin/kill -HUP $MAINPID
PIDFile=/var/lib/sd/sd.pid
Restart=on-failure
RestartSec=10
User=root

# Durcissement de sécurité
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=/var/lib/sd /home /tmp

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now sd
sudo systemctl status sd
sudo journalctl -u sd -f
```

::: tip
Le démon nécessite root pour utiliser le mode blocage fanotify. Pour une surveillance non bloquante, vous pouvez l'exécuter comme utilisateur non privilégié avec un accès en lecture aux chemins surveillés.
:::

### Intégration launchd (macOS)

Créer un plist de démon de lancement dans `/Library/LaunchDaemons/com.sylvode.sd.plist` :

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.sylvode.sd</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/local/bin/sd</string>
        <string>daemon</string>
        <string>start</string>
        <string>--watch</string>
        <string>/Users,/tmp</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/var/log/sd.log</string>
    <key>StandardErrorPath</key>
    <string>/var/log/sd.log</string>
</dict>
</plist>
```

```bash
sudo launchctl load /Library/LaunchDaemons/com.sylvode.sd.plist
sudo launchctl list | grep sylvode
```

### Signaux

| Signal | Comportement |
|--------|-------------|
| `SIGHUP` | Recharger la configuration et redémarrer les surveillances sans redémarrage complet |
| `SIGTERM` | Arrêt gracieux -- terminer l'analyse en cours, vider les journaux |
| `SIGINT` | Identique à `SIGTERM` |
| `SIGUSR1` | Déclencher une mise à jour immédiate des signatures |

```bash
# Forcer une mise à jour immédiate
kill -USR1 $(cat ~/.sd/sd.pid)
```

### Exemples

```bash
# Démarrer le démon avec les valeurs par défaut
sd daemon start

# Démarrer avec des chemins de surveillance personnalisés et un cycle de mise à jour de 4 heures
sd daemon start --watch /home,/tmp,/var/www --update-hours 4

# Démarrer avec le mode blocage et la mise en quarantaine automatique
sudo sd daemon start --block --auto-quarantine

# Vérifier l'état du démon
sd status

# Redémarrer le démon
sd daemon restart

# Arrêter le démon
sd daemon stop
```

::: warning
L'arrêt du démon désactive toute protection en temps réel. Les événements du système de fichiers qui se produisent pendant l'arrêt du démon ne seront pas analysés rétroactivement.
:::

### Étapes suivantes

- [Surveillance de fichiers](#monitor) -- configuration détaillée de la surveillance
- [Protection contre les ransomwares](#ransomware) -- détection comportementale des ransomwares
- [Mise à jour des signatures](/fr/sd/signatures/#update) -- mises à jour manuelles des signatures
- [Alertes webhook](/fr/sd/alerts/#webhook) -- être notifié lorsque des menaces sont trouvées

---

## Protection contre les ransomwares {#ransomware}

SD inclut un moteur `RansomwareDetector` dédié qui identifie le comportement des ransomwares en temps réel. Contrairement à la détection basée sur les signatures qui nécessite des échantillons connus, le détecteur de ransomwares utilise des heuristiques comportementales pour détecter les ransomwares zero-day avant qu'ils aient terminé de chiffrer vos fichiers.

### Fonctionnement

Le détecteur de ransomwares s'exécute dans le cadre du moniteur en temps réel et analyse les événements du système de fichiers à la recherche de motifs indiquant un chiffrement actif. Il fonctionne sur trois axes de détection :

#### 1. Détection de chiffrement par lots

Le détecteur suit les taux de modification des fichiers par processus et par répertoire. Lorsqu'un seul processus modifie un nombre anormalement élevé de fichiers dans une courte fenêtre temporelle, il déclenche une alerte.

| Paramètre | Défaut | Description |
|-----------|--------|-------------|
| `batch_threshold` | `20` | Nombre de modifications de fichiers pour déclencher la détection |
| `batch_window_secs` | `10` | Fenêtre temporelle en secondes pour le comptage par lots |
| `min_files_affected` | `5` | Nombre minimum de fichiers distincts avant une alerte |

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
```

#### 2. Surveillance des changements d'extension

Les ransomwares renomment généralement les fichiers avec une nouvelle extension après le chiffrement. Le détecteur surveille les changements d'extensions en masse, particulièrement vers les extensions de ransomwares connues :

```
.encrypted, .enc, .locked, .crypto, .crypt, .crypted,
.ransomware, .ransom, .rans, .pay, .pay2key,
.locky, .zepto, .cerber, .cerber3, .dharma, .wallet,
.onion, .wncry, .wcry, .wannacry, .petya, .notpetya,
.ryuk, .conti, .lockbit, .revil, .sodinokibi,
.maze, .egregor, .darkside, .blackmatter, .hive,
.deadbolt, .akira, .alphv, .blackcat, .royal,
.rhysida, .medusa, .bianlian, .clop, .8base
```

::: warning
La surveillance des extensions seule n'est pas suffisante -- les ransomwares sophistiqués peuvent utiliser des extensions aléatoires ou d'apparence légitime. SD combine les changements d'extensions avec l'analyse d'entropie pour une détection fiable.
:::

#### 3. Détection d'entropie élevée

Les fichiers chiffrés ont une entropie de Shannon quasi maximale (proche de 8,0 pour l'analyse au niveau des octets). Le détecteur compare l'entropie des fichiers avant et après modification :

| Métrique | Seuil | Signification |
|---------|-------|---------------|
| Entropie du fichier | > 7,8 | Le contenu du fichier est probablement chiffré ou compressé |
| Delta d'entropie | > 3,0 | Le fichier est passé d'une faible à une haute entropie (chiffrement) |
| Entropie de l'en-tête | > 7,5 | Les 4 premiers Ko sont à haute entropie (octets magiques originaux détruits) |

Lorsque l'entropie d'un fichier saute significativement après modification, et que le fichier était précédemment un type de document connu (PDF, DOCX, image), c'est un indicateur fort de chiffrement.

### Score de détection

Chaque axe de détection contribue à un score composite de ransomware :

| Signal | Poids | Description |
|--------|-------|-------------|
| Modification de fichiers par lots | 40 | Nombreux fichiers modifiés rapidement par un processus |
| Changement d'extension vers une extension de ransomware connue | 30 | Fichier renommé avec une extension de ransomware |
| Changement d'extension vers une extension inconnue | 15 | Fichier renommé avec une nouvelle extension inhabituelle |
| Delta d'entropie élevé | 25 | L'entropie du fichier a considérablement augmenté |
| Entropie absolue élevée | 10 | Le fichier a une entropie quasi maximale |
| Création d'une note de rançon | 35 | Fichiers correspondant aux motifs de notes de rançon détectés |
| Suppression de copies fantômes | 50 | Tentative de suppression des copies de volume fantôme |

Un score composite supérieur à **60** déclenche un verdict `MALICIOUS`. Les scores entre **30-59** produisent une alerte `SUSPICIOUS`.

### Détection de notes de rançon

Le détecteur surveille la création de fichiers correspondant aux motifs courants de notes de rançon :

```
README_RESTORE_FILES.txt, HOW_TO_DECRYPT.txt,
DECRYPT_INSTRUCTIONS.html, YOUR_FILES_ARE_ENCRYPTED.txt,
RECOVER_YOUR_FILES.txt, !README!.txt, _readme.txt,
HELP_DECRYPT.html, RANSOM_NOTE.txt, #DECRYPT#.txt
```

::: tip
La détection de notes de rançon est basée sur des motifs et ne nécessite pas que le fichier de note lui-même soit malveillant. La simple création d'un fichier correspondant à ces motifs, combinée à d'autres signaux, contribue au score de ransomware.
:::

### Réponse automatique

Lorsqu'un ransomware est détecté, la réponse dépend de la politique configurée :

| Action | Description |
|--------|-------------|
| **Alert** | Journaliser l'événement et envoyer des notifications (webhook, e-mail) |
| **Block** | Refuser l'opération sur le fichier (mode blocage fanotify Linux uniquement) |
| **Kill** | Terminer le processus incriminé |
| **Quarantine** | Déplacer les fichiers affectés vers le coffre-fort de quarantaine chiffré |
| **Isolate** | Bloquer tout accès réseau pour la machine (urgence) |

Configurez la réponse dans `config.toml` :

```toml
[ransomware.response]
on_detection = "kill"           # alert | block | kill | quarantine | isolate
quarantine_affected = true      # mettre en quarantaine les fichiers modifiés comme preuves
notify_webhook = true           # envoyer une notification webhook
notify_email = true             # envoyer une alerte e-mail
snapshot_process_tree = true    # capturer l'arborescence des processus pour la forensique
```

### Configuration

Configuration complète du détecteur de ransomwares :

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
entropy_threshold = 7.8
entropy_delta_threshold = 3.0
score_threshold_malicious = 60
score_threshold_suspicious = 30

# Répertoires à protéger avec une sensibilité accrue
protected_dirs = [
    "~/Documents",
    "~/Pictures",
    "~/Desktop",
    "/var/www",
]

# Processus exemptés de la surveillance (par exemple, logiciels de sauvegarde)
exempt_processes = [
    "borgbackup",
    "restic",
    "rsync",
]

[ransomware.response]
on_detection = "kill"
quarantine_affected = true
notify_webhook = true
notify_email = false
```

### Exemples

```bash
# Démarrer la surveillance avec protection contre les ransomwares
sd monitor --auto-quarantine /home

# Le détecteur de ransomwares est activé par défaut en mode démon
sd daemon start

# Vérifier l'état du détecteur de ransomwares
sd status --verbose
```

### Étapes suivantes

- [Surveillance de fichiers](#monitor) -- configurer la surveillance en temps réel
- [Démon](#daemon) -- exécuter comme service en arrière-plan
- [Réponse aux menaces](/fr/sd/quarantine/#remediation) -- configuration complète de la politique de remédiation
- [Alertes webhook](/fr/sd/alerts/#webhook) -- recevoir des notifications instantanées
