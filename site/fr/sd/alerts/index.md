---
title: Alertes et planification
---

# Alertes et planification

---

## Alertes webhook {#webhook}

SD peut envoyer des notifications en temps réel à des points de terminaison webhook lorsque des menaces sont détectées, des fichiers sont mis en quarantaine ou des analyses se terminent. Les webhooks s'intègrent avec Slack, Discord, Microsoft Teams, PagerDuty ou tout point de terminaison HTTP personnalisé.

### Utilisation

```bash
sd webhook <SUBCOMMAND> [OPTIONS]
```

#### Sous-commandes

| Sous-commande | Description |
|--------------|-------------|
| `add` | Enregistrer un nouveau point de terminaison webhook |
| `remove` | Supprimer un webhook enregistré |
| `list` | Lister tous les webhooks enregistrés |
| `test` | Envoyer une notification de test à un webhook |

### Ajouter des webhooks

```bash
sd webhook add [OPTIONS] <URL>
```

| Indicateur | Court | Défaut | Description |
|------------|-------|--------|-------------|
| `--format` | `-f` | `generic` | Format de charge utile : `slack`, `discord`, `teams`, `generic` |
| `--name` | `-n` | auto | Nom lisible par l'humain pour ce webhook |
| `--events` | `-e` | tous | Événements séparés par des virgules à notifier |
| `--secret` | `-s` | | Secret de signature HMAC-SHA256 pour la vérification de la charge utile |
| `--min-severity` | | `suspicious` | Sévérité minimale à déclencher : `suspicious`, `malicious` |

#### Événements pris en charge

| Événement | Description |
|-----------|-------------|
| `threat_detected` | Un fichier malveillant ou suspect a été trouvé |
| `file_quarantined` | Un fichier a été déplacé en quarantaine |
| `scan_completed` | Une tâche d'analyse s'est terminée |
| `update_completed` | Mise à jour des signatures terminée |
| `ransomware_alert` | Comportement de ransomware détecté |
| `daemon_status` | Le démon a démarré, s'est arrêté ou a rencontré une erreur |

#### Exemples

```bash
# Ajouter un webhook Slack
sd webhook add --format slack --name "security-alerts" \
  "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"

# Ajouter un webhook Discord
sd webhook add --format discord --name "av-alerts" \
  "https://discord.com/api/webhooks/1234567890/abcdefg"

# Ajouter un webhook générique avec signature HMAC
sd webhook add --format generic --secret "my-signing-secret" \
  --name "siem-ingest" "https://siem.example.com/api/v1/alerts"

# Ajouter un webhook pour les alertes malveillantes uniquement
sd webhook add --format slack --min-severity malicious \
  --events threat_detected,ransomware_alert \
  "https://hooks.slack.com/services/T00000/B00000/CRITICAL"
```

### Lister les webhooks

```bash
sd webhook list
```

```
Registered Webhooks (3)

Name              Format    Events              Min Severity  URL
security-alerts   slack     all                 suspicious    https://hooks.slack.com/...XXXX
av-alerts         discord   all                 suspicious    https://discord.com/...defg
siem-ingest       generic   all                 suspicious    https://siem.example.com/...
```

### Supprimer des webhooks

```bash
# Supprimer par nom
sd webhook remove security-alerts

# Supprimer par URL
sd webhook remove "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
```

### Tester les webhooks

Envoyer une notification de test pour vérifier la connectivité :

```bash
# Tester un webhook spécifique
sd webhook test security-alerts

# Tester tous les webhooks
sd webhook test --all
```

Le test envoie une charge utile de détection de menace exemple pour que vous puissiez vérifier le formatage et la livraison.

### Formats de charge utile

#### Format générique

Le format `generic` par défaut envoie une charge utile JSON via HTTP POST :

```json
{
  "event": "threat_detected",
  "timestamp": "2026-03-21T10:15:32Z",
  "hostname": "web-server-01",
  "threat": {
    "file": "/tmp/payload.exe",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
    "size": 245760,
    "severity": "malicious",
    "detection": {
      "engine": "yara",
      "rule": "Win_Trojan_AgentTesla",
      "source": "neo23x0/signature-base"
    }
  },
  "action_taken": "quarantined",
  "quarantine_id": "a1b2c3d4"
}
```

En-têtes inclus avec les charges utiles génériques :

```
Content-Type: application/json
User-Agent: SD/1.0
X-SD-Event: threat_detected
X-SD-Signature: sha256=<HMAC signature>  (si secret configuré)
```

#### Format Slack

Les webhooks Slack reçoivent un message formaté avec une sévérité codée par couleur :

```json
{
  "attachments": [{
    "color": "#ff0000",
    "title": "Threat Detected: Win_Trojan_AgentTesla",
    "fields": [
      {"title": "File", "value": "/tmp/payload.exe", "short": false},
      {"title": "Severity", "value": "MALICIOUS", "short": true},
      {"title": "Action", "value": "Quarantined", "short": true},
      {"title": "Host", "value": "web-server-01", "short": true},
      {"title": "SHA-256", "value": "`e3b0c44298fc...`", "short": false}
    ],
    "ts": 1742554532
  }]
}
```

#### Format Discord

Les webhooks Discord utilisent le format embeds :

```json
{
  "embeds": [{
    "title": "Threat Detected",
    "description": "**Win_Trojan_AgentTesla** found in `/tmp/payload.exe`",
    "color": 16711680,
    "fields": [
      {"name": "Severity", "value": "MALICIOUS", "inline": true},
      {"name": "Action", "value": "Quarantined", "inline": true},
      {"name": "Host", "value": "web-server-01", "inline": true}
    ],
    "timestamp": "2026-03-21T10:15:32Z"
  }]
}
```

### Fichier de configuration

Les webhooks peuvent également être configurés dans `~/.sd/config.toml` :

```toml
[[webhook]]
name = "security-alerts"
url = "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
format = "slack"
events = ["threat_detected", "ransomware_alert", "file_quarantined"]
min_severity = "suspicious"

[[webhook]]
name = "siem-ingest"
url = "https://siem.example.com/api/v1/alerts"
format = "generic"
secret = "my-hmac-secret"
events = ["threat_detected"]
min_severity = "malicious"
```

::: tip
Les secrets de webhook sont stockés chiffrés dans le fichier de configuration. Utilisez `sd webhook add --secret` pour les définir de manière sécurisée plutôt que de modifier directement le fichier de configuration.
:::

### Comportement de réessai

Les livraisons de webhook échouées sont réessayées avec un backoff exponentiel :

| Tentative | Délai |
|-----------|-------|
| 1er réessai | 5 secondes |
| 2ème réessai | 30 secondes |
| 3ème réessai | 5 minutes |
| 4ème réessai | 30 minutes |
| (abandon) | Événement journalisé comme non livrable |

### Étapes suivantes

- [Alertes e-mail](#email) -- configuration des notifications par e-mail
- [Analyses planifiées](#schedule) -- configurer des tâches d'analyse récurrentes
- [Réponse aux menaces](/fr/sd/quarantine/#remediation) -- configurer la remédiation automatisée
- [Démon](/fr/sd/realtime/#daemon) -- surveillance en arrière-plan avec alertes

---

## Alertes e-mail {#email}

SD peut envoyer des notifications par e-mail lorsque des menaces sont détectées, des analyses se terminent ou des événements critiques surviennent. Les alertes par e-mail complètent les webhooks pour les environnements où l'e-mail est le principal canal de communication ou pour joindre le personnel d'astreinte.

### Utilisation

```bash
sd email-alert <SUBCOMMAND> [OPTIONS]
```

#### Sous-commandes

| Sous-commande | Description |
|--------------|-------------|
| `configure` | Configurer le serveur SMTP et les paramètres des destinataires |
| `test` | Envoyer un e-mail de test pour vérifier la configuration |
| `send` | Envoyer manuellement un e-mail d'alerte |
| `status` | Afficher l'état actuel de la configuration e-mail |

### Configurer l'e-mail

#### Configuration interactive

```bash
sd email-alert configure
```

L'assistant interactif demande :

```
SMTP Server: smtp.gmail.com
SMTP Port [587]: 587
Use TLS [yes]: yes
Username: alerts@example.com
Password: ********
From Address [alerts@example.com]: sd@example.com
From Name [SD]: SD Scanner
Recipients (comma-separated): security@example.com, oncall@example.com
Min Severity [suspicious]: malicious
```

#### Configuration en ligne de commande

```bash
sd email-alert configure \
  --smtp-server smtp.gmail.com \
  --smtp-port 587 \
  --tls true \
  --username alerts@example.com \
  --password "app-password-here" \
  --from "sd@example.com" \
  --from-name "SD Scanner" \
  --to "security@example.com,oncall@example.com" \
  --min-severity malicious
```

#### Fichier de configuration

Les paramètres e-mail sont stockés dans `~/.sd/config.toml` :

```toml
[email]
enabled = true
min_severity = "malicious"    # suspicious | malicious
events = ["threat_detected", "ransomware_alert", "scan_completed"]

[email.smtp]
server = "smtp.gmail.com"
port = 587
tls = true
username = "alerts@example.com"
# Password stored encrypted - use 'sd email-alert configure' to set

[email.message]
from_address = "sd@example.com"
from_name = "SD Scanner"
recipients = ["security@example.com", "oncall@example.com"]
subject_prefix = "[SD]"
```

::: tip
Pour Gmail, utilisez un Mot de passe d'application au lieu de votre mot de passe de compte. Allez dans Compte Google > Sécurité > Validation en deux étapes > Mots de passe d'application pour en générer un.
:::

### Tester l'e-mail

Envoyez un e-mail de test pour vérifier votre configuration :

```bash
sd email-alert test
```

```
Sending test email to security@example.com, oncall@example.com...
  SMTP connection:  OK (smtp.gmail.com:587, TLS)
  Authentication:   OK
  Delivery:         OK (Message-ID: <sd-test-a1b2c3@example.com>)

Test email sent successfully.
```

### Envoyer des alertes manuelles

Déclencher un e-mail d'alerte manuellement (utile pour tester les intégrations ou transmettre des résultats) :

```bash
# Envoyer une alerte concernant un fichier spécifique
sd email-alert send --file /tmp/suspicious_file --severity malicious \
  --message "Found during incident response investigation"

# Envoyer un résumé d'analyse
sd email-alert send --scan-report /tmp/scan-results.json
```

### Contenu des e-mails

#### E-mail de détection de menace

```
Subject: [SD] MALICIOUS: Win_Trojan_AgentTesla detected on web-server-01

SD Threat Detection Alert
==============================

Host:       web-server-01
Timestamp:  2026-03-21 10:15:32 UTC
Severity:   MALICIOUS

File:       /tmp/payload.exe
SHA-256:    e3b0c44298fc1c149afbf4c8996fb924...
Size:       240 KB
Type:       PE32 executable (GUI) Intel 80386, for MS Windows

Detection:  Win_Trojan_AgentTesla
Engine:     YARA (neo23x0/signature-base)

Action Taken: Quarantined (ID: a1b2c3d4)

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

#### E-mail de résumé d'analyse

```
Subject: [SD] Scan Complete: 3 threats found in /home

SD Scan Report
===================

Host:           web-server-01
Scan Path:      /home
Started:        2026-03-21 10:00:00 UTC
Completed:      2026-03-21 10:12:45 UTC
Duration:       12 minutes 45 seconds

Files Scanned:  45,231
Threats Found:  3

Detections:
  1. /home/user/downloads/crack.exe
     Severity: MALICIOUS | Detection: Win_Trojan_Agent
     Action: Quarantined

  2. /home/user/.cache/tmp/loader.sh
     Severity: MALICIOUS | Detection: Linux_Backdoor_Generic
     Action: Quarantined

  3. /home/user/scripts/util.py
     Severity: SUSPICIOUS | Detection: Heuristic_HighEntropy
     Action: Reported

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

### Événements pris en charge

| Événement | Inclus par défaut | Description |
|-----------|------------------|-------------|
| `threat_detected` | Oui | Fichier malveillant ou suspect trouvé |
| `ransomware_alert` | Oui | Comportement de ransomware détecté |
| `scan_completed` | Non | Tâche d'analyse terminée (uniquement si des menaces trouvées) |
| `update_completed` | Non | Mise à jour des signatures terminée |
| `update_failed` | Oui | Échec de la mise à jour des signatures |
| `daemon_error` | Oui | Le démon a rencontré une erreur critique |

Configurez les événements qui déclenchent des e-mails :

```toml
[email]
events = ["threat_detected", "ransomware_alert", "daemon_error"]
```

### Limitation du débit

Pour éviter les inondations d'e-mails lors de grandes épidémies :

```toml
[email.rate_limit]
max_per_hour = 10            # Maximum emails per hour
digest_mode = true           # Batch multiple alerts into a single email
digest_interval_mins = 15    # Digest batch window
```

Lorsque `digest_mode` est activé, les alertes dans la fenêtre de résumé sont combinées en un seul e-mail de résumé au lieu d'envoyer des notifications individuelles.

### Vérifier l'état

```bash
sd email-alert status
```

```
Email Alert Status
  Enabled:      true
  SMTP Server:  smtp.gmail.com:587 (TLS)
  From:         sd@example.com
  Recipients:   security@example.com, oncall@example.com
  Min Severity: malicious
  Events:       threat_detected, ransomware_alert, daemon_error
  Last Sent:    2026-03-21 10:15:32 UTC
  Emails Today: 2
```

### Étapes suivantes

- [Alertes webhook](#webhook) -- notifications webhook en temps réel
- [Analyses planifiées](#schedule) -- automatiser les analyses récurrentes
- [Réponse aux menaces](/fr/sd/quarantine/#remediation) -- politiques de remédiation automatisée
- [Démon](/fr/sd/realtime/#daemon) -- protection en arrière-plan avec alertes

---

## Analyses planifiées {#schedule}

La commande `sd schedule` gère les tâches d'analyse récurrentes qui s'exécutent à des intervalles définis. Les analyses planifiées complètent la surveillance en temps réel en effectuant des analyses complètes périodiques des répertoires spécifiés, détectant les menaces qui ont pu être manquées ou introduites pendant l'inactivité de la surveillance.

### Utilisation

```bash
sd schedule <SUBCOMMAND> [OPTIONS]
```

#### Sous-commandes

| Sous-commande | Description |
|--------------|-------------|
| `add` | Créer une nouvelle tâche d'analyse planifiée |
| `remove` | Supprimer une tâche d'analyse planifiée |
| `list` | Lister toutes les tâches d'analyse planifiées |
| `status` | Afficher l'état des tâches planifiées incluant la dernière et prochaine exécution |
| `run` | Déclencher manuellement une tâche planifiée immédiatement |

### Ajouter une analyse planifiée

```bash
sd schedule add <PATH> [OPTIONS]
```

| Indicateur | Court | Défaut | Description |
|------------|-------|--------|-------------|
| `--frequency` | `-f` | `daily` | Fréquence d'analyse : `hourly`, `4h`, `12h`, `daily`, `weekly` |
| `--name` | `-n` | généré automatiquement | Nom lisible par l'humain pour cette tâche |
| `--recursive` | `-r` | `true` | Analyser les répertoires de manière récursive |
| `--auto-quarantine` | `-q` | `false` | Mettre en quarantaine les menaces détectées |
| `--exclude` | `-e` | | Motifs glob à exclure (répétable) |
| `--notify` | | `true` | Envoyer des alertes lors de détection |
| `--time` | `-t` | aléatoire | Heure de début préférée (HH:MM, format 24h) |
| `--day` | `-d` | `monday` | Jour de la semaine pour les analyses hebdomadaires |

#### Options de fréquence

| Fréquence | Intervalle | Cas d'utilisation |
|-----------|----------|----------|
| `hourly` | Toutes les 60 minutes | Répertoires à haut risque (uploads, temp) |
| `4h` | Toutes les 4 heures | Répertoires partagés, racines web |
| `12h` | Toutes les 12 heures | Répertoires personnels des utilisateurs |
| `daily` | Toutes les 24 heures | Analyses complètes générales |
| `weekly` | Tous les 7 jours | Archives à faible risque, vérification des sauvegardes |

#### Exemples

```bash
# Analyse quotidienne des répertoires personnels
sd schedule add /home --frequency daily --name "home-daily"

# Analyse horaire du répertoire d'upload avec mise en quarantaine automatique
sd schedule add /var/www/uploads --frequency hourly --auto-quarantine \
  --name "uploads-hourly"

# Analyse complète hebdomadaire en excluant les fichiers multimédia volumineux
sd schedule add / --frequency weekly --name "full-weekly" \
  --exclude "*.iso" --exclude "*.vmdk" --exclude "/proc/*" --exclude "/sys/*"

# Analyse toutes les 4 heures des répertoires temporaires
sd schedule add /tmp --frequency 4h --auto-quarantine --name "tmp-4h"

# Analyse quotidienne à une heure spécifique
sd schedule add /home --frequency daily --time 02:00 --name "home-nightly"

# Analyse hebdomadaire le dimanche
sd schedule add /var/www --frequency weekly --day sunday --time 03:00 \
  --name "webroot-weekly"
```

### Lister les analyses planifiées

```bash
sd schedule list
```

```
Scheduled Scan Jobs (4)

Name              Path              Frequency  Auto-Q  Next Run
home-daily        /home             daily      no      2026-03-22 02:00
uploads-hourly    /var/www/uploads  hourly     yes     2026-03-21 11:00
tmp-4h            /tmp              4h         yes     2026-03-21 14:00
full-weekly       /                 weekly     no      2026-03-23 03:00 (Sun)
```

### Vérifier l'état des tâches

```bash
sd schedule status
```

```
Scheduled Scan Status

Name              Last Run              Duration  Files    Threats  Status
home-daily        2026-03-21 02:00:12   8m 32s    45,231   0        clean
uploads-hourly    2026-03-21 10:00:05   45s       1,247    1        threats found
tmp-4h            2026-03-21 10:00:08   2m 12s    3,891    0        clean
full-weekly       2026-03-16 03:00:00   1h 22m    892,451  3        threats found
```

Obtenir l'état détaillé d'une tâche spécifique :

```bash
sd schedule status home-daily
```

```
Job: home-daily
  Path:           /home
  Frequency:      daily (every 24h)
  Preferred Time: 02:00
  Auto-Quarantine: no
  Recursive:      yes
  Excludes:       (none)

  Last Run:       2026-03-21 02:00:12 UTC
  Duration:       8 minutes 32 seconds
  Files Scanned:  45,231
  Threats Found:  0
  Result:         Clean

  Next Run:       2026-03-22 02:00 UTC
  Total Runs:     47
  Total Threats:  3 (across all runs)
```

### Supprimer des analyses planifiées

```bash
# Supprimer par nom
sd schedule remove home-daily

# Supprimer toutes les analyses planifiées
sd schedule remove --all
```

### Déclencher manuellement une analyse

Exécuter une tâche planifiée immédiatement sans attendre le prochain intervalle :

```bash
sd schedule run home-daily
```

Cela exécute l'analyse avec toutes les options configurées (quarantaine, exclusions, notifications) et met à jour l'horodatage de la dernière exécution de la tâche.

### Fonctionnement de la planification

SD utilise un planificateur interne, pas le cron système. Le planificateur s'exécute dans le cadre du processus démon :

```
sd daemon start
  └── Thread planificateur
        ├── Vérifier les intervalles de tâches toutes les 60 secondes
        ├── Lancer les tâches d'analyse quand l'intervalle est écoulé
        ├── Sérialiser les résultats dans ~/.sd/schedule/
        └── Envoyer des notifications à la fin
```

::: warning
Les analyses planifiées ne s'exécutent que lorsque le démon est actif. Si le démon est arrêté, les analyses manquées s'exécuteront au prochain démarrage du démon. Utilisez `sd daemon start` pour assurer une planification continue.
:::

### Fichier de configuration

Les tâches planifiées sont persistées dans `~/.sd/schedule.json` et peuvent également être définies dans `config.toml` :

```toml
[[schedule]]
name = "home-daily"
path = "/home"
frequency = "daily"
time = "02:00"
recursive = true
auto_quarantine = false
notify = true

[[schedule]]
name = "uploads-hourly"
path = "/var/www/uploads"
frequency = "hourly"
recursive = true
auto_quarantine = true
notify = true
exclude = ["*.tmp", "*.log"]

[[schedule]]
name = "full-weekly"
path = "/"
frequency = "weekly"
day = "sunday"
time = "03:00"
recursive = true
auto_quarantine = false
notify = true
exclude = ["*.iso", "*.vmdk", "/proc/*", "/sys/*", "/dev/*"]
```

### Rapports d'analyse

Chaque analyse planifiée génère un rapport stocké dans `~/.sd/reports/` :

```bash
# Afficher le dernier rapport d'une tâche
sd schedule report home-daily

# Exporter le rapport en JSON
sd schedule report home-daily --json > report.json

# Lister tous les rapports
sd schedule report --list
```

::: tip
Combinez les analyses planifiées avec les alertes par e-mail pour recevoir des rapports automatiques. Configurez `scan_completed` dans les événements e-mail pour recevoir un résumé après chaque analyse planifiée.
:::

### Étapes suivantes

- [Alertes webhook](#webhook) -- être notifié lorsque les analyses planifiées trouvent des menaces
- [Alertes e-mail](#email) -- rapports par e-mail des analyses planifiées
- [Démon](/fr/sd/realtime/#daemon) -- requis pour l'exécution des analyses planifiées
- [Réponse aux menaces](/fr/sd/quarantine/#remediation) -- configurer ce qui se passe quand des menaces sont trouvées
