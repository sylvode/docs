---
title: Analyse
---

# Analyse

---

## Analyse de fichiers et répertoires {#file-scan}

La commande `sd scan` est le moyen principal de vérifier les fichiers et répertoires à la recherche de logiciels malveillants. Elle fait passer chaque fichier par le pipeline de détection multicouche -- correspondance de hachages, règles YARA et analyse heuristique -- et signale un verdict pour chaque fichier.

### Utilisation de base

Analyser un seul fichier :

```bash
sd scan /path/to/file
```

Analyser un répertoire (non récursif par défaut) :

```bash
sd scan /home/user/downloads
```

Analyser un répertoire et tous ses sous-répertoires :

```bash
sd scan /home --recursive
```

### Options de commande

| Option | Court | Défaut | Description |
|--------|-------|--------|-------------|
| `--recursive` | `-r` | désactivé | Recurser dans les sous-répertoires |
| `--json` | `-j` | désactivé | Sortie des résultats en format JSON |
| `--threads` | `-t` | Cœurs CPU | Nombre de threads d'analyse parallèles |
| `--auto-quarantine` | `-q` | désactivé | Mettre automatiquement en quarantaine les menaces détectées |
| `--remediate` | | désactivé | Tenter une remédiation automatique (supprimer/mettre en quarantaine selon la politique) |
| `--exclude` | `-e` | aucun | Motif glob pour exclure des fichiers ou répertoires |
| `--report` | | aucun | Écrire le rapport d'analyse dans un chemin de fichier |
| `--max-size-mb` | | 100 | Ignorer les fichiers plus grands que cette taille en mégaoctets |
| `--no-yara` | | désactivé | Ignorer l'analyse des règles YARA |
| `--no-heuristics` | | désactivé | Ignorer l'analyse heuristique |
| `--min-severity` | | `suspicious` | Gravité minimale à signaler (`suspicious` ou `malicious`) |

### Flux de détection

Lorsque `sd scan` traite un fichier, il passe par le pipeline de détection dans l'ordre :

```
Fichier → Détection du nombre magique → Déterminer le type de fichier
  │
  ├─ Couche 1 : Lookup de hachage SHA-256 (LMDB)
  │   Hit → MALICIOUS (instantané, ~1μs par fichier)
  │
  ├─ Couche 2 : Analyse de règles YARA-X (38 800+ règles)
  │   Hit → MALICIOUS avec nom de règle
  │
  ├─ Couche 3 : Analyse heuristique (adaptée au type de fichier)
  │   Score ≥ 60 → MALICIOUS
  │   Score 30-59 → SUSPICIOUS
  │   Score < 30 → CLEAN
  │
  └─ Agrégation des résultats → la gravité la plus élevée l'emporte
```

Le pipeline court-circuite : si une correspondance de hachage est trouvée, YARA et l'analyse heuristique sont ignorées pour ce fichier. Cela rend l'analyse des grands répertoires rapide -- la plupart des fichiers sains sont résolus à la couche de hachage en microsecondes.

### Formats de sortie

#### Lisible par un humain (par défaut)

```bash
sd scan /home/user/downloads --recursive
```

```
SD Scan Report
==================
Scanned: 3,421 files (1.2 GB)
Skipped: 14 files (exceeded max size)
Threats: 3 (2 malicious, 1 suspicious)

  [MALICIOUS] /home/user/downloads/invoice.exe
    Layer:   Hash match (SHA-256)
    Source:  MalwareBazaar
    Family:  Emotet
    SHA-256: e3b0c44298fc1c149afbf4c8996fb924...

  [MALICIOUS] /home/user/downloads/patch.scr
    Layer:   YARA rule
    Rule:    win_ransomware_lockbit3
    Source:  ReversingLabs

  [SUSPICIOUS] /home/user/downloads/updater.bin
    Layer:   Heuristic analysis
    Score:   42/100
    Findings:
      - High section entropy: 7.91 (packed)
      - Suspicious API imports: VirtualAllocEx, WriteProcessMemory
      - Non-standard PE timestamp

Duration: 5.8s (589 files/s)
```

#### Sortie JSON

```bash
sd scan /path --recursive --json
```

```json
{
  "scan_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "timestamp": "2026-03-21T14:30:00Z",
  "files_scanned": 3421,
  "files_skipped": 14,
  "total_bytes": 1288490188,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
      "md5": "d41d8cd98f00b204e9800998ecf8427e"
    }
  ],
  "duration_ms": 5800,
  "throughput_files_per_sec": 589
}
```

#### Fichier de rapport

Écrire les résultats dans un fichier pour l'archivage :

```bash
sd scan /srv/web --recursive --report /var/log/sd/scan-report.json
```

### Motifs d'exclusion

Utilisez `--exclude` pour ignorer les fichiers ou répertoires correspondant à des motifs glob. Plusieurs motifs peuvent être spécifiés :

```bash
sd scan /home --recursive \
  --exclude "*.log" \
  --exclude "node_modules/**" \
  --exclude ".git/**" \
  --exclude "/home/user/VMs/**"
```

::: tip Performance
Exclure les grands répertoires comme `node_modules`, `.git` et les images de machines virtuelles améliore significativement la vitesse d'analyse.
:::

### Mise en quarantaine automatique

L'indicateur `--auto-quarantine` déplace les menaces détectées vers le coffre-fort de quarantaine pendant l'analyse :

```bash
sd scan /tmp --recursive --auto-quarantine
```

```
[MALICIOUS] /tmp/dropper.exe → Quarantined (QR-20260321-007)
```

Les fichiers mis en quarantaine sont chiffrés avec AES-256 et stockés dans `~/.local/share/sd/quarantine/`. Ils ne peuvent pas être exécutés accidentellement. Consultez la [documentation Quarantaine](/fr/sd/quarantine/) pour les détails.

### Exemples de scénarios

#### Analyse de pipeline CI/CD

Analyser les artefacts de build avant le déploiement :

```bash
sd scan ./dist --recursive --json --min-severity suspicious
```

Utilisez le code de sortie pour l'automatisation : `0` = propre, `1` = menaces trouvées, `2` = erreur d'analyse.

#### Analyse quotidienne d'un serveur web

Planifier une analyse nocturne des répertoires accessibles par le web :

```bash
sd scan /var/www /srv/uploads --recursive \
  --auto-quarantine \
  --report /var/log/sd/daily-$(date +%Y%m%d).json \
  --exclude "*.log"
```

#### Investigation forensique

Analyser une image disque montée en lecture seule :

```bash
sudo mount -o ro /dev/sdb1 /mnt/evidence
sd scan /mnt/evidence --recursive --json --threads 1 --max-size-mb 500
```

::: warning Grandes analyses
Lors de l'analyse de millions de fichiers, utilisez `--threads` pour contrôler l'utilisation des ressources et `--max-size-mb` pour ignorer les fichiers surdimensionnés qui pourraient ralentir l'analyse.
:::

#### Vérification rapide du répertoire personnel

Analyse rapide des emplacements courants de menaces :

```bash
sd scan ~/Downloads ~/Desktop /tmp --recursive
```

### Optimisation des performances

| Fichiers | Temps approximatif | Notes |
|----------|--------------------|-------|
| 1 000 | < 1 seconde | La couche de hachage résout la plupart des fichiers |
| 10 000 | 2-5 secondes | Les règles YARA ajoutent ~0,3 ms par fichier |
| 100 000 | 20-60 secondes | Dépend des tailles et types de fichiers |
| 1 000 000+ | 5-15 minutes | Utilisez `--threads` et `--exclude` |

Facteurs affectant la vitesse d'analyse :

- **E/S disque** -- SSD est 5-10x plus rapide que HDD pour les lectures aléatoires
- **Distribution de la taille des fichiers** -- De nombreux petits fichiers sont plus rapides que peu de grands fichiers
- **Couches de détection** -- Les analyses par hachage uniquement (`--no-yara --no-heuristics`) sont les plus rapides
- **Nombre de threads** -- Plus de threads aident sur les systèmes multicœurs avec un stockage rapide

### Étapes suivantes

- [Analyse de la mémoire](#memory-scan) -- Analyser la mémoire des processus en cours d'exécution
- [Détection de rootkits](#rootkit) -- Vérifier les menaces au niveau du kernel
- [Analyse USB](#usb-scan) -- Analyser les supports amovibles
- [Moteur de détection](/fr/sd/detection/) -- Comment chaque couche de détection fonctionne

---

## Analyse de la mémoire des processus {#memory-scan}

La commande `sd scan-memory` analyse la mémoire des processus en cours d'exécution pour détecter les logiciels malveillants sans fichier, les shellcodes injectés et les menaces en mémoire qui ne touchent jamais le disque. C'est essentiel pour détecter les menaces avancées qui échappent à l'analyse traditionnelle basée sur les fichiers.

::: warning Exigences
- **Privilèges root requis** -- L'analyse de la mémoire lit `/proc/<pid>/mem`, ce qui nécessite root ou `CAP_SYS_PTRACE`.
- **Linux uniquement** -- L'analyse de la mémoire des processus est actuellement supportée sous Linux. Le support macOS est planifié.
:::

### Fonctionnement

L'analyse de la mémoire des processus lit les mappages de mémoire virtuelle d'un processus en cours d'exécution et applique le même pipeline de détection que pour l'analyse de fichiers :

1. **Enumérer les régions de mémoire** -- Analyser `/proc/<pid>/maps` pour trouver les segments de mémoire lisibles (tas, pile, mappages anonymes, fichiers mappés).
2. **Lire le contenu de la mémoire** -- Lire chaque région depuis `/proc/<pid>/mem`.
3. **Analyse des règles YARA** -- Appliquer des règles YARA en mémoire optimisées pour détecter les motifs de shellcode, les DLL injectées et les signatures de logiciels malveillants connus en mémoire.
4. **Analyse de motifs** -- Vérifier la présence de motifs suspects tels que les régions de mémoire RWX, les en-têtes PE dans des mappages non sauvegardés par des fichiers, et les charges utiles d'exploitation connues.

### Utilisation de base

Analyser tous les processus en cours d'exécution :

```bash
sudo sd scan-memory
```

Analyser un processus spécifique par PID :

```bash
sudo sd scan-memory --pid 1234
```

Analyser plusieurs processus spécifiques :

```bash
sudo sd scan-memory --pid 1234 --pid 5678 --pid 9012
```

### Options de commande

| Option | Court | Défaut | Description |
|--------|-------|--------|-------------|
| `--pid` | `-p` | tous | Analyser uniquement l'ID de processus spécifié (répétable) |
| `--json` | `-j` | désactivé | Sortie des résultats en format JSON |
| `--exclude-pid` | | aucun | Exclure des PIDs spécifiques de l'analyse |
| `--exclude-user` | | aucun | Exclure les processus appartenant à un utilisateur spécifique |
| `--min-region-size` | | 4096 | Taille minimale de la région mémoire à analyser (octets) |
| `--skip-mapped-files` | | désactivé | Ignorer les régions de mémoire sauvegardées par des fichiers |

### Exemple de sortie

```bash
sudo sd scan-memory
```

```
SD Memory Scan Report
=========================
Processes scanned: 142
Memory regions scanned: 8,451
Total memory scanned: 4.2 GB

  [MALICIOUS] PID 3847 (svchost)
    Region:  0x7f4a00000000-0x7f4a00040000 (anon, RWX)
    Match:   YARA rule: memory_cobalt_strike_beacon
    Details: CobaltStrike Beacon shellcode detected in anonymous RWX mapping

  [SUSPICIOUS] PID 12045 (python3)
    Region:  0x7f8b10000000-0x7f8b10010000 (anon, RWX)
    Match:   Pattern analysis
    Details: Executable code in anonymous RWX region, possible shellcode injection

Duration: 12.4s
```

#### Sortie JSON

```bash
sudo sd scan-memory --pid 3847 --json
```

```json
{
  "scan_type": "memory",
  "timestamp": "2026-03-21T15:00:00Z",
  "processes_scanned": 1,
  "regions_scanned": 64,
  "threats": [
    {
      "pid": 3847,
      "process_name": "svchost",
      "region_start": "0x7f4a00000000",
      "region_end": "0x7f4a00040000",
      "region_perms": "rwx",
      "region_type": "anonymous",
      "verdict": "malicious",
      "rule": "memory_cobalt_strike_beacon",
      "description": "CobaltStrike Beacon shellcode detected"
    }
  ]
}
```

### Cas d'utilisation

#### Réponse aux incidents

Lors d'une investigation active, analyser tous les processus pour trouver les services compromis :

```bash
sudo sd scan-memory --json > /evidence/memory-scan-$(date +%s).json
```

#### Détection de logiciels malveillants sans fichier

Les logiciels malveillants modernes s'exécutent souvent entièrement en mémoire sans écrire sur le disque. Les techniques courantes incluent :

- **Injection de processus** -- Les logiciels malveillants injectent du code dans des processus légitimes en utilisant `ptrace` ou des écritures dans `/proc/pid/mem`
- **Chargement réflexif de DLL** -- Une DLL est chargée depuis la mémoire sans toucher le système de fichiers
- **Exécution de shellcode** -- Un shellcode brut est alloué dans la mémoire RWX et exécuté directement

`sd scan-memory` détecte ces motifs en recherchant :

| Indicateur | Description |
|-----------|-------------|
| Mappages anonymes RWX | Code exécutable dans une mémoire non sauvegardée par des fichiers |
| En-têtes PE en mémoire | Structures PE Windows dans la mémoire de processus Linux (charges utiles multiplateformes) |
| Signatures de shellcode connus | Motifs de balise Metasploit, CobaltStrike, Sliver |
| Stubs de syscall suspects | Points d'entrée de syscall hookés ou patchés |

#### Vérification de l'état du serveur

Exécuter des analyses de mémoire périodiques sur les serveurs de production :

```bash
# Ajouter à cron : analyser toutes les 6 heures
0 */6 * * * root /usr/local/bin/sd scan-memory --json --exclude-user nobody >> /var/log/sd/memory-scan.log 2>&1
```

::: tip Impact sur les performances
L'analyse de la mémoire lit la mémoire des processus et peut brièvement augmenter les E/S. Sur les serveurs de production, envisagez d'analyser pendant les périodes de faible trafic ou d'exclure les processus non critiques.
:::

### Limitations

- L'analyse de la mémoire lit un instantané de la mémoire des processus au moment de l'analyse. Les régions de mémoire changeant rapidement peuvent donner des résultats incomplets.
- La mémoire du kernel n'est pas analysée par `scan-memory`. Utilisez `sd check-rootkit` pour la détection des menaces au niveau du kernel.
- Les charges utiles en mémoire fortement obfusquées ou chiffrées peuvent échapper aux règles YARA. La couche d'analyse de motifs fournit un mécanisme de détection secondaire.

### Étapes suivantes

- [Détection de rootkits](#rootkit) -- Détecter les rootkits kernel et espace utilisateur
- [Analyse de fichiers et répertoires](#file-scan) -- Analyse traditionnelle basée sur les fichiers
- [Règles YARA](/fr/sd/detection/#yara-rules) -- Comprendre le moteur de règles utilisé pour l'analyse de la mémoire
- [Moteur de détection](/fr/sd/detection/) -- Comment toutes les couches de détection fonctionnent ensemble

---

## Détection de rootkits {#rootkit}

La commande `sd check-rootkit` effectue des vérifications approfondies de l'intégrité du système pour détecter les rootkits au niveau du kernel et de l'espace utilisateur. Les rootkits sont parmi les types de logiciels malveillants les plus dangereux car ils cachent leur présence aux outils système standard, les rendant invisibles aux scanners de fichiers conventionnels.

::: warning Exigences
- **Privilèges root requis** -- La détection de rootkits lit les structures de données du kernel et les éléments internes du système.
- **Linux uniquement** -- Cette fonctionnalité repose sur `/proc`, `/sys` et les interfaces kernel spécifiques à Linux.
:::

### Ce qu'il détecte

SD vérifie la présence de rootkits sur plusieurs vecteurs :

#### Vérifications au niveau du kernel

| Vérification | Description |
|-------------|-------------|
| Modules kernel cachés | Comparer les modules chargés depuis `/proc/modules` avec les entrées `sysfs` pour trouver les écarts |
| Hooks de la table d'appels système | Vérifier les entrées de la table des syscalls par rapport aux symboles kernel connus |
| Incohérences `/proc` | Détecter les processus cachés de `/proc` mais visibles via d'autres interfaces |
| Falsification de symboles kernel | Vérifier les pointeurs de fonction modifiés dans les structures kernel clés |
| Table des descripteurs d'interruption | Vérifier les entrées IDT pour les modifications inattendues |

#### Vérifications de l'espace utilisateur

| Vérification | Description |
|-------------|-------------|
| Processus cachés | Recouper les résultats de `readdir(/proc)` avec l'énumération de PID par force brute |
| Injection LD_PRELOAD | Vérifier la présence de bibliothèques partagées malveillantes chargées via `LD_PRELOAD` ou `/etc/ld.so.preload` |
| Remplacement de binaires | Vérifier l'intégrité des binaires système critiques (`ls`, `ps`, `netstat`, `ss`, `lsof`) |
| Fichiers cachés | Détecter les fichiers cachés en interceptant le syscall `getdents` |
| Entrées cron suspectes | Analyser les crontabs à la recherche de commandes obfusquées ou encodées |
| Falsification des services systemd | Vérifier les unités systemd non autorisées ou modifiées |
| Backdoors SSH | Rechercher les clés SSH non autorisées, `sshd_config` modifié, ou binaires `sshd` backdoorisés |
| Écouteurs réseau | Identifier les sockets réseau cachés non affichés par `ss`/`netstat` |

### Utilisation de base

Exécuter une vérification complète de rootkit :

```bash
sudo sd check-rootkit
```

Exemple de sortie :

```
SD Rootkit Check
====================
System: Linux 6.12.48 x86_64
Checks: 14 performed

Kernel Checks:
  [PASS] Kernel module list consistency
  [PASS] System call table integrity
  [PASS] /proc filesystem consistency
  [PASS] Kernel symbol verification
  [PASS] Interrupt descriptor table

Userspace Checks:
  [PASS] Hidden process detection
  [WARN] LD_PRELOAD check
    /etc/ld.so.preload exists with entry: /usr/lib/libfakeroot.so
  [PASS] Critical binary integrity
  [PASS] Hidden file detection
  [PASS] Cron entry audit
  [PASS] Systemd service audit
  [PASS] SSH configuration check
  [PASS] Network listener verification
  [PASS] /dev suspicious entries

Summary: 13 passed, 1 warning, 0 critical
```

### Options de commande

| Option | Court | Défaut | Description |
|--------|-------|--------|-------------|
| `--json` | `-j` | désactivé | Sortie des résultats en format JSON |
| `--kernel-only` | | désactivé | Exécuter uniquement les vérifications au niveau du kernel |
| `--userspace-only` | | désactivé | Exécuter uniquement les vérifications de l'espace utilisateur |
| `--baseline` | | aucun | Chemin vers un fichier de référence pour la comparaison |
| `--save-baseline` | | aucun | Sauvegarder l'état actuel comme référence |

### Comparaison avec une référence

Pour une surveillance continue, créez une référence de votre état système connu comme sain et comparez-le dans les vérifications futures :

```bash
# Créer la référence sur un système connu comme propre
sudo sd check-rootkit --save-baseline /etc/sd/rootkit-baseline.json

# Les vérifications futures comparent avec la référence
sudo sd check-rootkit --baseline /etc/sd/rootkit-baseline.json
```

La référence enregistre les listes de modules kernel, les hachages de la table des syscalls, les sommes de contrôle des binaires critiques et les états des écouteurs réseau. Tout écart déclenche une alerte.

### Sortie JSON

```bash
sudo sd check-rootkit --json
```

```json
{
  "timestamp": "2026-03-21T16:00:00Z",
  "system": {
    "kernel": "6.12.48",
    "arch": "x86_64",
    "hostname": "web-server-01"
  },
  "checks": [
    {
      "name": "kernel_modules",
      "category": "kernel",
      "status": "pass",
      "details": "142 modules, all consistent"
    },
    {
      "name": "ld_preload",
      "category": "userspace",
      "status": "warning",
      "details": "/etc/ld.so.preload contains: /usr/lib/libfakeroot.so",
      "recommendation": "Verify this entry is expected. Remove if unauthorized."
    }
  ],
  "summary": {
    "total": 14,
    "passed": 13,
    "warnings": 1,
    "critical": 0
  }
}
```

### Exemple : Détecter un rootkit de module kernel

Quand un rootkit cache un module kernel, `sd check-rootkit` détecte l'incohérence :

```
Kernel Checks:
  [CRITICAL] Kernel module list consistency
    Module found in /sys/module/ but missing from /proc/modules:
      - syskit (size: 45056, loaded at: 0xffffffffc0a00000)
    This is a strong indicator of a hidden kernel module rootkit.
    Recommendation: Boot from trusted media and investigate.
```

::: warning Résultats critiques
Un résultat `CRITICAL` du vérificateur de rootkits doit être traité comme un incident de sécurité grave. Ne tentez pas de remédiation sur un système potentiellement compromis. Au lieu de cela, isolez la machine et enquêtez depuis un support de confiance.
:::

### Planifier des vérifications régulières

Ajoutez des vérifications de rootkits à votre routine de surveillance :

```bash
# Cron : vérifier toutes les 4 heures
0 */4 * * * root /usr/local/bin/sd check-rootkit --json >> /var/log/sd/rootkit-check.log 2>&1
```

### Étapes suivantes

- [Analyse de la mémoire](#memory-scan) -- Détecter les menaces en mémoire dans les processus en cours d'exécution
- [Analyse de fichiers et répertoires](#file-scan) -- Analyse traditionnelle basée sur les fichiers
- [Analyse USB](#usb-scan) -- Analyser les supports amovibles lors de la connexion
- [Moteur de détection](/fr/sd/detection/) -- Présentation de toutes les couches de détection

---

## Analyse des périphériques USB {#usb-scan}

La commande `sd scan-usb` détecte les périphériques de stockage USB amovibles connectés et analyse leur contenu à la recherche de logiciels malveillants. C'est essentiel dans les environnements où les clés USB sont un vecteur courant de diffusion de logiciels malveillants, comme les réseaux isolés, les postes de travail partagés et les systèmes de contrôle industriels.

### Fonctionnement

Lorsqu'elle est invoquée, `sd scan-usb` effectue les étapes suivantes :

1. **Découverte des périphériques** -- Enumère les périphériques de blocs via `/sys/block/` et identifie les périphériques amovibles (stockage de masse USB).
2. **Détection du montage** -- Vérifie si le périphérique est déjà monté. Sinon, il peut optionnellement le monter en mode lecture seule dans un répertoire temporaire.
3. **Analyse complète** -- Exécute le pipeline de détection complet (correspondance de hachages, règles YARA, analyse heuristique) sur tous les fichiers du périphérique.
4. **Rapport** -- Produit un rapport d'analyse avec des verdicts par fichier.

::: tip Montage automatique
Par défaut, `sd scan-usb` analyse les périphériques déjà montés. Utilisez `--auto-mount` pour monter automatiquement les périphériques USB non montés en mode lecture seule pour l'analyse.
:::

### Utilisation de base

Analyser tous les périphériques de stockage USB connectés :

```bash
sd scan-usb
```

Exemple de sortie :

```
SD USB Scan
===============
Detected USB devices:
  /dev/sdb1 → /media/user/USB_DRIVE (vfat, 16 GB)

Scanning /media/user/USB_DRIVE...
Scanned: 847 files (2.1 GB)
Threats: 1

  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe
    Layer:   YARA rule
    Rule:    win_worm_usb_spreader
    Details: USB worm with autorun.inf exploitation

Duration: 4.2s
```

### Options de commande

| Option | Court | Défaut | Description |
|--------|-------|--------|-------------|
| `--auto-quarantine` | `-q` | désactivé | Mettre automatiquement en quarantaine les menaces détectées |
| `--auto-mount` | | désactivé | Monter les périphériques USB non montés en mode lecture seule |
| `--device` | `-d` | tous | Analyser uniquement un périphérique spécifique (par exemple, `/dev/sdb1`) |
| `--json` | `-j` | désactivé | Sortie des résultats en format JSON |
| `--eject-after` | | désactivé | Éjecter en toute sécurité le périphérique après l'analyse |
| `--max-size-mb` | | 100 | Ignorer les fichiers plus grands que cette taille |

### Mise en quarantaine automatique

Isoler automatiquement les menaces trouvées sur les périphériques USB :

```bash
sd scan-usb --auto-quarantine
```

```
Scanning /media/user/USB_DRIVE...
  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe → Quarantined (QR-20260321-012)
  [MALICIOUS] /media/user/USB_DRIVE/.hidden/payload.bin → Quarantined (QR-20260321-013)

Threats quarantined: 2
Safe to use: Review remaining files before opening.
```

::: warning Important
Lorsque `--auto-quarantine` est utilisé avec l'analyse USB, les fichiers malveillants sont déplacés vers le coffre-fort de quarantaine local sur la machine hôte, et non supprimés du périphérique USB. Les fichiers originaux sur le périphérique USB restent à moins d'utiliser également `--remediate`.
:::

### Analyser des périphériques spécifiques

Si plusieurs périphériques USB sont connectés, analysez-en un spécifique :

```bash
sd scan-usb --device /dev/sdb1
```

Lister les périphériques USB détectés sans les analyser :

```bash
sd scan-usb --list
```

```
Detected USB storage devices:
  1. /dev/sdb1  Kingston DataTraveler  16 GB  vfat  Mounted: /media/user/USB_DRIVE
  2. /dev/sdc1  SanDisk Ultra          64 GB  exfat Not mounted
```

### Sortie JSON

```bash
sd scan-usb --json
```

```json
{
  "scan_type": "usb",
  "timestamp": "2026-03-21T17:00:00Z",
  "devices": [
    {
      "device": "/dev/sdb1",
      "label": "USB_DRIVE",
      "filesystem": "vfat",
      "size_gb": 16,
      "mount_point": "/media/user/USB_DRIVE",
      "files_scanned": 847,
      "threats": [
        {
          "path": "/media/user/USB_DRIVE/autorun.exe",
          "verdict": "malicious",
          "layer": "yara",
          "rule": "win_worm_usb_spreader"
        }
      ]
    }
  ]
}
```

### Menaces USB courantes

Les périphériques USB sont fréquemment utilisés pour diffuser les types de logiciels malveillants suivants :

| Type de menace | Description | Couche de détection |
|----------------|-------------|---------------------|
| Vers autorun | Exploitent `autorun.inf` pour s'exécuter sur Windows | Règles YARA |
| Droppers USB | Exécutables déguisés (par exemple, `document.pdf.exe`) | Heuristique + YARA |
| Charges utiles BadUSB | Scripts ciblant les attaques d'émulation HID | Analyse de fichiers |
| Porteurs de ransomwares | Charges utiles chiffrées qui s'activent lors de la copie | Hachage + YARA |
| Outils d'exfiltration de données | Utilitaires conçus pour collecter et extraire des données | Analyse heuristique |

### Intégration avec la surveillance en temps réel

Vous pouvez combiner l'analyse USB avec le démon `sd monitor` pour analyser automatiquement les périphériques USB lors de leur connexion :

```bash
sd monitor --watch-usb /home /tmp
```

Cela démarre le moniteur de fichiers en temps réel et ajoute la capacité d'auto-analyse USB. Lorsqu'un nouveau périphérique USB est détecté via udev, il est automatiquement analysé.

::: tip Mode kiosque
Pour les terminaux publics ou les postes de travail partagés, combinez `--watch-usb` avec `--auto-quarantine` pour neutraliser automatiquement les menaces des périphériques USB sans intervention de l'utilisateur.
:::

### Étapes suivantes

- [Analyse de fichiers et répertoires](#file-scan) -- Référence complète pour `sd scan`
- [Analyse de la mémoire](#memory-scan) -- Analyser la mémoire des processus en cours d'exécution
- [Détection de rootkits](#rootkit) -- Vérifier les menaces au niveau système
- [Moteur de détection](/fr/sd/detection/) -- Fonctionnement du pipeline multicouche
