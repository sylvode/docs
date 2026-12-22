---
title: Présentation du renseignement sur les menaces
description: Architecture de la base de données de signatures SD incluant les signatures de hachage, les règles YARA, les flux IOC et l'intégration ClamAV.
---
# Présentation du renseignement sur les menaces

SD agrège le renseignement sur les menaces provenant de multiples sources open-source et communautaires dans une base de données locale unifiée. Cette approche multicouche garantit une couverture étendue -- des hachages de logiciels malveillants connus aux règles de motifs comportementaux en passant par les indicateurs de compromission réseau.

## Catégories de signatures

SD organise le renseignement sur les menaces en quatre catégories :

| Catégorie | Sources | Nombre | Vitesse de lookup | Stockage |
|-----------|---------|--------|-------------------|---------|
| **Signatures de hachage** | 7 sources | Des millions de SHA-256/MD5 | O(1) via LMDB | ~500 Mo |
| **Règles YARA** | 8 sources | 38 800+ règles | Correspondance de motifs | ~15 Mo |
| **Flux IOC** | 5 sources | 585 000+ indicateurs | Trie / table de hachage | ~25 Mo |
| **Base de données ClamAV** | 1 source | 11 000 000+ signatures | Moteur ClamAV | ~300 Mo |

### Signatures de hachage

La couche de détection la plus rapide. Chaque fichier est haché lors de l'analyse et vérifié par rapport à une base de données LMDB locale contenant des hachages de fichiers connus comme malveillants :

- **abuse.ch MalwareBazaar** -- Hachages SHA-256 d'échantillons de logiciels malveillants récents (fenêtre glissante de 48h)
- **abuse.ch URLhaus** -- Hachages SHA-256 de fichiers distribués via des URL malveillantes
- **abuse.ch Feodo Tracker** -- Hachages SHA-256 de chevaux de Troie bancaires (Emotet, Dridex, TrickBot)
- **abuse.ch ThreatFox** -- IOC SHA-256 de soumissions communautaires
- **abuse.ch SSL Blacklist** -- Empreintes SHA-1 de certificats SSL malveillants
- **VirusShare** -- 20 000 000+ hachages MD5 (disponible avec la mise à jour `--full`)
- **Liste de blocage intégrée** -- hachages codés en dur pour le fichier de test EICAR, WannaCry, NotPetya, Emotet

### Règles YARA

Règles de correspondance de motifs qui identifient les logiciels malveillants par des motifs de code, des chaînes et une structure plutôt que des hachages exacts. Cela détecte les variantes et familles de logiciels malveillants :

- **Règles intégrées** -- 64 règles organisées pour les ransomwares, chevaux de Troie, backdoors, rootkits, mineurs, webshells
- **Yara-Rules/rules** -- règles maintenus par la communauté pour Emotet, TrickBot, CobaltStrike, Mirai, LockBit
- **Neo23x0/signature-base** -- règles de haute qualité pour APT29, Lazarus, minage de crypto, webshells
- **ReversingLabs YARA** -- règles open-source de qualité commerciale pour chevaux de Troie, ransomwares, backdoors
- **ESET IOC** -- règles de suivi APT pour Turla, Interception et autres menaces avancées
- **InQuest** -- règles spécialisées pour les documents malveillants (exploits OLE, injections DDE)
- **Elastic Security** -- règles de détection de l'équipe de recherche sur les menaces d'Elastic
- **Google GCTI** -- règles YARA de Google Cloud Threat Intelligence

### Flux IOC

Indicateurs de compromission réseau pour détecter les connexions à des infrastructures connues comme malveillantes :

- **IPsum** -- liste de réputation IP malveillante agrégée (scoring multi-sources)
- **FireHOL** -- listes de blocage IP organisées à plusieurs niveaux de menace
- **Emerging Threats** -- règles Suricata/Snort converties en IOC IP/domaine
- **SANS ISC** -- flux d'IP suspects quotidiens du Centre de tempêtes Internet
- **URLhaus** -- URL malveillantes actives pour la distribution de logiciels malveillants

### Base de données ClamAV

Intégration optionnelle avec la base de données de virus ClamAV, qui fournit le plus grand ensemble de signatures open-source :

- **main.cvd** -- signatures de virus principales
- **daily.cvd** -- signatures mises à jour quotidiennement
- **bytecode.cvd** -- signatures de détection par bytecode

## Structure du répertoire de données

Toutes les données de signatures sont stockées dans `~/.sd/signatures/` :

```
~/.sd/signatures/
  hashes/
    malware_bazaar.lmdb       # MalwareBazaar SHA-256
    urlhaus.lmdb              # URLhaus SHA-256
    feodo.lmdb                # Feodo Tracker SHA-256
    threatfox.lmdb            # ThreatFox IOCs
    virusshare.lmdb           # VirusShare MD5 (--full uniquement)
    custom.lmdb               # Hachages importés par l'utilisateur
  yara/
    builtin/                  # Règles intégrées (livrées avec le binaire)
    community/                # Règles communautaires téléchargées
    custom/                   # Règles personnalisées écrites par l'utilisateur
    compiled.yarc             # Cache de règles pré-compilées
  ioc/
    ipsum.dat                 # Réputation IP IPsum
    firehol.dat               # Listes de blocage FireHOL
    et_compromised.dat        # IPs Emerging Threats
    sans_isc.dat              # IPs suspectes SANS ISC
    urlhaus_urls.dat          # URLs malveillantes URLhaus
  clamav/
    main.cvd                  # Signatures principales ClamAV
    daily.cvd                 # Mises à jour quotidiennes ClamAV
    bytecode.cvd              # Signatures bytecode ClamAV
  metadata.json               # Horodatages de mise à jour et informations de version
```

::: tip
Utilisez `sd info` pour voir l'état actuel de toutes les bases de données de signatures, y compris les comptages par source, les heures de dernière mise à jour et l'utilisation du disque.
:::

## Interroger l'état des signatures

```bash
sd info
```

```
SD Signature Database
  Hash signatures:    1,247,832 entries (7 sources)
  YARA rules:         38,847 rules (8 sources, 64 built-in)
  IOC indicators:     585,221 entries (5 sources)
  ClamAV signatures:  not installed
  Last updated:       2026-03-21 08:00:12 UTC
  Database version:   2026.0321.1
  Disk usage:         542 MB
```

## Étapes suivantes

- [Mettre à jour les signatures](#update) -- maintenir vos bases de données à jour
- [Sources de signatures](#sources) -- informations détaillées sur chaque source
- [Importer des hachages](#import) -- ajouter vos propres listes de blocage de hachages
- [Règles YARA personnalisées](#custom-rules) -- écrire et déployer des règles personnalisées

---

## Mettre à jour les signatures {#update}

La commande `sd update` télécharge les dernières signatures de menaces de toutes les sources configurées. Les mises à jour régulières sont cruciales -- de nouveaux échantillons de logiciels malveillants apparaissent toutes les quelques minutes, et une base de données de signatures obsolète laisse des lacunes dans la protection.

### Utilisation

```bash
sd update [OPTIONS]
```

### Options

| Indicateur | Court | Défaut | Description |
|------------|-------|--------|-------------|
| `--check-only` | | `false` | Vérifier les mises à jour disponibles sans télécharger |
| `--force` | `-f` | `false` | Forcer le re-téléchargement de toutes les signatures, en ignorant le cache |
| `--source` | `-s` | tous | Mettre à jour uniquement une catégorie de source spécifique : `hashes`, `yara`, `ioc`, `clamav` |
| `--full` | | `false` | Inclure les grands ensembles de données (VirusShare 20M+ hachages MD5) |
| `--server-url` | | officiel | URL de serveur de mise à jour personnalisée |
| `--no-verify` | | `false` | Ignorer la vérification de signature Ed25519 (non recommandé) |
| `--timeout` | `-t` | `300` | Délai de téléchargement par source en secondes |
| `--parallel` | `-p` | `4` | Nombre de téléchargements parallèles |
| `--quiet` | `-q` | `false` | Supprimer la sortie de progression |

### Fonctionnement des mises à jour

#### Flux de mise à jour

```
sd update
  1. Récupérer metadata.json depuis le serveur de mise à jour
  2. Comparer les versions locales avec les versions distantes
  3. Pour chaque source obsolète :
     a. Télécharger le diff incrémentiel (ou le fichier complet si aucun diff disponible)
     b. Vérifier la signature Ed25519
     c. Appliquer à la base de données locale
  4. Recompiler les règles YARA
  5. Mettre à jour le metadata.json local
```

#### Mises à jour incrémentielles

SD utilise des mises à jour incrémentielles pour minimiser la bande passante :

| Type de source | Méthode de mise à jour | Taille typique |
|----------------|----------------------|----------------|
| Bases de données de hachages | Diff delta (ajouts + suppressions) | 50-200 Ko |
| Règles YARA | Correctifs de style Git | 10-50 Ko |
| Flux IOC | Remplacement complet (petits fichiers) | 1-5 Mo |
| ClamAV | Mises à jour incrémentielles cdiff | 100-500 Ko |

Lorsque les mises à jour incrémentielles ne sont pas disponibles (première installation, corruption ou `--force`), les bases de données complètes sont téléchargées.

#### Vérification de signature Ed25519

Chaque fichier téléchargé est vérifié par rapport à une signature Ed25519 avant d'être appliqué. Cela protège contre :

- **Falsification** -- les fichiers modifiés sont rejetés
- **Corruption** -- les téléchargements incomplets sont détectés
- **Attaques par rejeu** -- les anciennes signatures ne peuvent pas être rejouées (validation d'horodatage)

La clé publique de signature est intégrée dans le binaire `sd` au moment de la compilation.

::: warning
N'utilisez jamais `--no-verify` en production. La vérification de signature existe pour prévenir les attaques de la chaîne d'approvisionnement via des serveurs de mise à jour compromis ou des attaques de l'homme du milieu.
:::

### Vérifier les mises à jour

Pour voir quelles mises à jour sont disponibles sans télécharger :

```bash
sd update --check-only
```

```
Checking for updates...
  MalwareBazaar:    update available (v2026.0321.2, +847 hashes)
  URLhaus:          up to date (v2026.0321.1)
  Feodo Tracker:    update available (v2026.0321.3, +12 hashes)
  ThreatFox:        up to date (v2026.0321.1)
  YARA Community:   update available (v2026.0320.1, +3 rules)
  IOC Feeds:        update available (v2026.0321.1, +1,204 indicators)
  ClamAV:           not configured

3 sources have updates available.
Run 'sd update' to download.
```

### Serveur de mise à jour personnalisé

Pour les environnements isolés ou les organisations exécutant un miroir privé :

```bash
sd update --server-url https://signatures.internal.corp/sd
```

Définir le serveur de manière permanente dans `config.toml` :

```toml
[update]
server_url = "https://signatures.internal.corp/sd"
interval_hours = 6
auto_update = true
```

::: tip
Utilisez l'outil `sd-mirror` pour configurer un miroir de signatures local. Consultez le [guide d'auto-hébergement](https://github.com/Sylvode/sd-signatures) pour les détails.
:::

### Alternative script shell

Pour les systèmes où `sd` n'est pas installé, utilisez le script shell fourni :

```bash
# Mise à jour standard (hachages + YARA)
./tools/update-signatures.sh

# Mise à jour complète incluant VirusShare
./tools/update-signatures.sh --full

# Mettre à jour uniquement les hachages
./tools/update-signatures.sh --source hashes

# Mettre à jour uniquement les règles YARA
./tools/update-signatures.sh --source yara
```

### Exemples

```bash
# Mise à jour standard
sd update

# Forcer le re-téléchargement complet de tout
sd update --force

# Mettre à jour uniquement les règles YARA
sd update --source yara

# Mise à jour complète avec VirusShare (grand téléchargement)
sd update --full

# Mode silencieux pour les tâches cron
sd update --quiet

# Vérifier d'abord ce qui est disponible
sd update --check-only

# Utiliser un serveur personnalisé avec plus de parallélisme
sd update --server-url https://mirror.example.com --parallel 8
```

### Automatiser les mises à jour

#### Avec sd daemon

Le démon gère les mises à jour automatiquement. Configurez l'intervalle :

```bash
sd daemon start --update-hours 4
```

#### Avec cron

```bash
# Mettre à jour les signatures toutes les 6 heures
0 */6 * * * /usr/local/bin/sd update --quiet 2>&1 | logger -t sd
```

#### Avec minuterie systemd

```ini
# /etc/systemd/system/sd-update.timer
[Unit]
Description=SD Signature Update Timer

[Timer]
OnCalendar=*-*-* 00/6:00:00
RandomizedDelaySec=900
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl enable --now sd-update.timer
```

### Étapes suivantes

- [Sources de signatures](#sources) -- détails sur chaque source de renseignements sur les menaces
- [Importer des hachages](#import) -- ajouter des listes de blocage de hachages personnalisées
- [Démon](/fr/sd/realtime/#daemon) -- mises à jour automatiques en arrière-plan
- [Présentation du renseignement sur les menaces](/fr/sd/signatures/) -- présentation de l'architecture de la base de données

---

## Sources de signatures {#sources}

SD agrège le renseignement sur les menaces provenant de plus de 20 sources open-source et communautaires. Cette page fournit des informations détaillées sur chaque source, sa couverture, sa fréquence de mise à jour et son type de données.

### Sources abuse.ch

Le projet abuse.ch fournit plusieurs flux de menaces de haute qualité et librement disponibles :

| Source | Type de données | Contenu | Fréquence de mise à jour | Licence |
|--------|-----------------|---------|--------------------------|---------|
| **MalwareBazaar** | SHA-256 | Échantillons de logiciels malveillants soumis par des chercheurs du monde entier. Fenêtre glissante de 48 heures des dernières soumissions. | Toutes les 5 minutes | CC0 |
| **URLhaus** | SHA-256 | Hachages de fichiers associés aux URL distribuant des logiciels malveillants. Couvre les téléchargements par drive-by, les charges utiles de phishing et les dépôts de kits d'exploitation. | Horaire | CC0 |
| **Feodo Tracker** | SHA-256 | Chevaux de Troie bancaires et chargeurs : Emotet, Dridex, TrickBot, QakBot, BazarLoader, IcedID. | Toutes les 5 minutes | CC0 |
| **ThreatFox** | SHA-256 | IOC soumis par la communauté couvrant plusieurs familles de logiciels malveillants. Inclut les hachages de fichiers, les domaines et les IPs. | Horaire | CC0 |
| **SSL Blacklist** | SHA-1 (cert) | Empreintes SHA-1 de certificats SSL utilisés par les serveurs C2 de botnets. Utilisé pour la correspondance d'IOC réseau. | Quotidien | CC0 |

::: tip
Tous les flux abuse.ch sont disponibles sans inscription ni clés API. SD les télécharge directement depuis les points de terminaison API publics.
:::

### VirusShare

| Champ | Détails |
|-------|---------|
| **Type de données** | Hachages MD5 |
| **Nombre** | 20 000 000+ |
| **Contenu** | L'un des plus grands référentiels publics de hachages de logiciels malveillants. Contient des hachages MD5 organisés en fichiers de liste numérotés (VirusShare_00000.md5 à VirusShare_00500+.md5). |
| **Fréquence de mise à jour** | Nouveaux fichiers de liste ajoutés périodiquement |
| **Accès** | Gratuit (nécessite l'indicateur `--full` en raison de la taille du téléchargement) |
| **Licence** | Gratuit pour usage non commercial |

::: warning
Le téléchargement complet de VirusShare est d'environ 500 Mo et prend un temps significatif à importer. Utilisez `sd update --full` pour l'inclure, ou `sd update` pour les mises à jour standard sans VirusShare.
:::

### Sources de règles YARA

| Source | Nombre de règles | Domaine d'intérêt | Qualité |
|--------|-----------------|-------------------|----|
| **Règles intégrées** | 64 | Ransomwares, chevaux de Troie, backdoors, rootkits, mineurs, webshells pour Linux, macOS, Windows | Organisées par l'équipe SD |
| **Yara-Rules/rules** | Communauté | Emotet, TrickBot, CobaltStrike, Mirai, LockBit, APTs | Maintenu par la communauté |
| **Neo23x0/signature-base** | Volume élevé | APT29, Lazarus Group, minage de crypto, webshells, familles de ransomwares | Haute qualité, Florian Roth |
| **ReversingLabs YARA** | Qualité commerciale | Chevaux de Troie, ransomwares, backdoors, outils de piratage, exploits | Professionnel, open-source |
| **Elastic Security** | Croissant | Règles de détection des points de terminaison couvrant les menaces Windows, Linux, macOS | Équipe de recherche Elastic sur les menaces |
| **Google GCTI** | Sélectif | Règles à haute confiance de Google Cloud Threat Intelligence | Très haute qualité |
| **ESET IOC** | Sélectif | Suivi APT : Turla, Interception, InvisiMole et autres menaces avancées | Centré sur les APTs |
| **InQuest** | Spécialisé | Documents malveillants : exploits OLE, injection DDE, logiciels malveillants à base de macros | Spécifique aux documents |

#### Catégories de règles YARA

L'ensemble de règles combiné couvre ces catégories de logiciels malveillants :

| Catégorie | Familles exemples | Couverture de plateforme |
|-----------|------------------|--------------------------|
| Ransomwares | WannaCry, LockBit, Conti, REvil, Akira, BlackCat | Windows, Linux |
| Chevaux de Troie | Emotet, TrickBot, QakBot, Agent Tesla, RedLine | Windows |
| Backdoors | CobaltStrike, Metasploit, ShadowPad, PlugX | Multiplateforme |
| Rootkits | Reptile, Diamorphine, Horse Pill | Linux |
| Mineurs | XMRig, variantes CCMiner | Multiplateforme |
| Webshells | China Chopper, WSO, b374k, c99, r57 | Multiplateforme |
| APTs | APT29, Lazarus, Turla, Sandworm, OceanLotus | Multiplateforme |
| Exploits | EternalBlue, PrintNightmare, charges utiles Log4Shell | Multiplateforme |
| Outils de piratage | Mimikatz, Rubeus, BloodHound, Impacket | Windows |
| Documents | Macros Office malveillantes, exploits PDF, exploits RTF | Multiplateforme |

### Sources de flux IOC

| Source | Type d'indicateur | Nombre | Contenu | Fréquence de mise à jour |
|--------|------------------|--------|---------|--------------------------|
| **IPsum** | Adresses IP | 150 000+ | Réputation IP malveillante agrégée de 50+ listes de blocage. Scoring multi-niveaux (niveau 1-8 basé sur le nombre de listes citant l'IP). | Quotidien |
| **FireHOL** | Adresses IP | 200 000+ | Listes de blocage IP organisées par niveau de menace (niveau 1 à 4). Les niveaux plus élevés ont des critères d'inclusion plus stricts. | Toutes les 6 heures |
| **Emerging Threats** | Adresses IP | 100 000+ | IPs extraites des règles IDS Suricata et Snort. Couvre les C2 de botnets, l'analyse, la force brute, les tentatives d'exploitation. | Quotidien |
| **SANS ISC** | Adresses IP | 50 000+ | IPs suspectes du réseau de capteurs DShield du Centre de tempêtes Internet. | Quotidien |
| **URLhaus (URLs)** | URLs | 85 000+ | URLs malveillantes actives utilisées pour la distribution de logiciels malveillants, le phishing et la livraison d'exploits. | Horaire |

### Base de données ClamAV

| Champ | Détails |
|-------|---------|
| **Type de données** | Signatures multi-formats (hachage, bytecode, regex, logique) |
| **Nombre** | 11 000 000+ signatures |
| **Fichiers** | `main.cvd` (principal), `daily.cvd` (mises à jour quotidiennes), `bytecode.cvd` (règles bytecode) |
| **Contenu** | La plus grande base de données de signatures de virus open-source. Couvre les virus, chevaux de Troie, vers, phishing, PUAs. |
| **Fréquence de mise à jour** | Plusieurs fois par jour |
| **Accès** | Gratuit via freshclam ou téléchargement direct |

Pour activer l'intégration ClamAV :

```bash
# Importer les bases de données ClamAV
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

Consultez [Importer des hachages](#import) pour les instructions détaillées d'import ClamAV.

### Configuration des sources

Activer ou désactiver des sources individuelles dans `config.toml` :

```toml
[signatures.sources]
malware_bazaar = true
urlhaus = true
feodo_tracker = true
threatfox = true
ssl_blacklist = true
virusshare = false          # Activer avec sd update --full
builtin_rules = true
yara_community = true
neo23x0 = true
reversinglabs = true
elastic = true
gcti = true
eset = true
inquest = true
ipsum = true
firehol = true
emerging_threats = true
sans_isc = true
clamav = false              # Activer après l'import des BDs ClamAV
```

### Étapes suivantes

- [Mettre à jour les signatures](#update) -- télécharger et mettre à jour toutes les sources
- [Importer des hachages](#import) -- ajouter des hachages personnalisés et des bases de données ClamAV
- [Règles YARA personnalisées](#custom-rules) -- écrire vos propres règles de détection
- [Présentation du renseignement sur les menaces](/fr/sd/signatures/) -- architecture et structure du répertoire de données

---

## Importer des hachages {#import}

SD vous permet d'importer des listes de blocage de hachages personnalisées et des bases de données de signatures ClamAV pour étendre la couverture de détection avec vos propres renseignements sur les menaces ou des listes de blocage organisationnelles.

### Importer des hachages personnalisés

#### Utilisation

```bash
sd import [OPTIONS] <FILE>
```

#### Options

| Indicateur | Court | Défaut | Description |
|------------|-------|--------|-------------|
| `--format` | `-f` | auto-détecté | Format de hachage : `sha256`, `sha1`, `md5`, `auto` |
| `--label` | `-l` | nom de fichier | Étiquette pour l'ensemble importé |
| `--replace` | | `false` | Remplacer les entrées existantes avec la même étiquette |
| `--dry-run` | | `false` | Valider le fichier sans importer |
| `--quiet` | `-q` | `false` | Supprimer la sortie de progression |

#### Formats de fichiers de hachage supportés

SD accepte plusieurs formats courants :

**Liste simple** -- un hachage par ligne :

```
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

**Hachage avec étiquette** -- hachage suivi d'un espace et d'une description optionnelle :

```
e3b0c44298fc1c149afbf4c8996fb924  empty_file
d7a8fbb307d7809469ca9abcb0082e4f  known_malware_sample
```

**Format CSV** -- séparé par des virgules avec en-têtes :

```csv
hash,family,source
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855,Emotet,internal
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592,TrickBot,partner
```

**Lignes de commentaire** -- les lignes commençant par `#` sont ignorées :

```
# Custom blocklist - updated 2026-03-21
# Source: internal threat hunting team
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

::: tip
Le format de hachage est auto-détecté en fonction de la longueur : 32 caractères = MD5, 40 caractères = SHA-1, 64 caractères = SHA-256. Utilisez `--format` pour forcer si la détection échoue.
:::

#### Exemples d'import

```bash
# Importer une liste de blocage SHA-256
sd import threat_hashes.txt

# Importer avec format et étiquette explicites
sd import --format md5 --label "partner-feed-2026Q1" partner_hashes.txt

# Simulation pour valider le fichier
sd import --dry-run suspicious_hashes.csv

# Remplacer un ensemble d'import existant
sd import --replace --label "daily-feed" today_hashes.txt
```

#### Sortie d'import

```
Importing hashes from threat_hashes.txt...
  Format:    SHA-256 (auto-detected)
  Label:     threat_hashes
  Total:     1,247 lines
  Valid:     1,203 hashes
  Skipped:   44 (duplicates: 38, invalid: 6)
  Imported:  1,203 new entries
  Database:  ~/.sd/signatures/hashes/custom.lmdb
```

### Importer des bases de données ClamAV

#### Utilisation

```bash
sd import-clamav [OPTIONS] <FILE>
```

#### Options

| Indicateur | Court | Défaut | Description |
|------------|-------|--------|-------------|
| `--type` | `-t` | auto-détecté | Type de base de données : `cvd`, `cld`, `hdb`, `hsb`, `auto` |
| `--quiet` | `-q` | `false` | Supprimer la sortie de progression |

#### Formats ClamAV supportés

| Format | Extension | Description |
|--------|-----------|-------------|
| **CVD** | `.cvd` | Base de données de virus ClamAV (compressée, signée) |
| **CLD** | `.cld` | Base de données locale ClamAV (mises à jour incrémentielles) |
| **HDB** | `.hdb` | Base de données de hachages MD5 (texte brut) |
| **HSB** | `.hsb` | Base de données de hachages SHA-256 (texte brut) |
| **NDB** | `.ndb` | Format de signature étendu (basé sur le corps) |

::: warning
Les fichiers CVD/CLD peuvent être très volumineux. Le fichier `main.cvd` seul contient plus de 6 millions de signatures et nécessite environ 300 Mo d'espace disque après l'import.
:::

#### Exemples d'import ClamAV

```bash
# Importer la base de données principale ClamAV
sd import-clamav /var/lib/clamav/main.cvd

# Importer la base de données de mise à jour quotidienne
sd import-clamav /var/lib/clamav/daily.cvd

# Importer une base de données de hachages en texte brut
sd import-clamav custom_sigs.hdb

# Importer une base de données de hachages SHA-256
sd import-clamav my_hashes.hsb
```

#### Configuration de l'intégration ClamAV

Pour utiliser les signatures ClamAV avec SD :

1. Installer freshclam (programme de mise à jour ClamAV) :

```bash
# Debian/Ubuntu
sudo apt install clamav

# macOS
brew install clamav

# Fedora/RHEL
sudo dnf install clamav-update
```

2. Télécharger les bases de données :

```bash
sudo freshclam
```

3. Importer dans SD :

```bash
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

4. Activer ClamAV dans la configuration :

```toml
[signatures.sources]
clamav = true
```

### Gérer les hachages importés

Afficher les ensembles de hachages importés :

```bash
sd info --imports
```

```
Custom Hash Imports:
  threat_hashes       1,203 SHA-256  imported 2026-03-21
  partner-feed-2026Q1   847 MD5      imported 2026-03-15
  daily-feed          2,401 SHA-256  imported 2026-03-21

ClamAV Imports:
  main.cvd            6,234,109 sigs  imported 2026-03-20
  daily.cvd           1,847,322 sigs  imported 2026-03-21
```

Supprimer un ensemble importé :

```bash
sd import --remove --label "partner-feed-2026Q1"
```

### Étapes suivantes

- [Règles YARA personnalisées](#custom-rules) -- écrire des règles de détection basées sur des motifs
- [Sources de signatures](#sources) -- toutes les sources de renseignements sur les menaces disponibles
- [Mettre à jour les signatures](#update) -- maintenir les bases de données à jour
- [Présentation du renseignement sur les menaces](/fr/sd/signatures/) -- architecture de la base de données

---

## Règles YARA personnalisées {#custom-rules}

YARA est un langage de correspondance de motifs conçu pour la détection de logiciels malveillants. SD prend en charge le chargement de règles YARA personnalisées aux côtés de ses règles intégrées et communautaires, vous permettant de créer une logique de détection adaptée à votre paysage de menaces spécifique.

### Emplacement des fichiers de règles

Placez les règles YARA personnalisées dans le répertoire `~/.sd/yara/` :

```
~/.sd/yara/
  custom_ransomware.yar
  internal_threats.yar
  compliance_checks.yar
```

SD charge tous les fichiers `.yar` et `.yara` de ce répertoire au démarrage et lors des mises à jour de signatures. Les règles sont compilées dans un cache optimisé (`compiled.yarc`) pour une analyse rapide.

::: tip
Les sous-répertoires sont pris en charge. Organisez les règles par catégorie pour une gestion plus facile :
```
~/.sd/yara/
  ransomware/
    lockbit_variant.yar
    custom_encryptor.yar
  webshells/
    internal_webshell.yar
  compliance/
    pii_detection.yar
```
:::

### Syntaxe des règles YARA

Une règle YARA se compose de trois sections : **meta**, **strings** et **condition**.

#### Structure de base d'une règle

```yara
rule Detect_CustomMalware : trojan
{
    meta:
        author = "Security Team"
        description = "Detects custom trojan used in targeted attack"
        severity = "high"
        date = "2026-03-21"
        reference = "https://internal.wiki/incident-2026-042"

    strings:
        $magic = { 4D 5A 90 00 }              // PE header (hex bytes)
        $str1 = "cmd.exe /c" ascii nocase      // ASCII string, case-insensitive
        $str2 = "powershell -enc" ascii nocase
        $str3 = "C:\\Users\\Public\\payload" wide  // UTF-16 string
        $mutex = "Global\\CustomMutex_12345"
        $regex = /https?:\/\/[a-z0-9]{8,12}\.onion/ // Regex pattern

    condition:
        $magic at 0 and
        (2 of ($str*)) and
        ($mutex or $regex)
}
```

#### Éléments clés de la syntaxe

| Élément | Syntaxe | Description |
|---------|--------|-------------|
| Chaînes hexadécimales | `{ 4D 5A ?? 00 }` | Motifs d'octets avec caractères génériques (`??`) |
| Chaînes de texte | `"text" ascii` | Chaînes ASCII simples |
| Chaînes larges | `"text" wide` | Chaînes encodées en UTF-16LE |
| Insensible à la casse | `"text" nocase` | Correspondance quelle que soit la casse |
| Regex | `/pattern/` | Motifs d'expressions régulières |
| Tags | `rule Name : tag1 tag2` | Tags de catégorisation |
| Taille du fichier | `filesize < 1MB` | Condition sur la taille du fichier |
| Point d'entrée | `entrypoint` | Décalage du point d'entrée PE/ELF |
| À un décalage | `$str at 0x100` | Chaîne à un décalage spécifique |
| Dans une plage | `$str in (0..1024)` | Chaîne dans une plage d'octets |
| Comptage | `#str > 3` | Nombre d'occurrences d'une chaîne |

#### Niveaux de sévérité

SD lit le champ meta `severity` pour déterminer la classification de la menace :

| Sévérité | Verdict SD |
|----------|---------------|
| `critical` | MALICIOUS |
| `high` | MALICIOUS |
| `medium` | SUSPICIOUS |
| `low` | SUSPICIOUS |
| (non défini) | SUSPICIOUS |

### Exemples de règles

#### Détecter un script suspect

```yara
rule Suspicious_PowerShell_Download : script
{
    meta:
        author = "Security Team"
        description = "PowerShell script downloading and executing remote content"
        severity = "high"

    strings:
        $dl1 = "Invoke-WebRequest" ascii nocase
        $dl2 = "Net.WebClient" ascii nocase
        $dl3 = "DownloadString" ascii nocase
        $dl4 = "DownloadFile" ascii nocase
        $exec1 = "Invoke-Expression" ascii nocase
        $exec2 = "iex(" ascii nocase
        $exec3 = "Start-Process" ascii nocase
        $enc = "-EncodedCommand" ascii nocase
        $bypass = "-ExecutionPolicy Bypass" ascii nocase

    condition:
        filesize < 5MB and
        (any of ($dl*)) and
        (any of ($exec*) or $enc or $bypass)
}
```

#### Détecter les mineurs de cryptomonnaies

```yara
rule Crypto_Miner_Strings : miner
{
    meta:
        author = "Security Team"
        description = "Detects cryptocurrency mining software"
        severity = "medium"

    strings:
        $pool1 = "stratum+tcp://" ascii
        $pool2 = "stratum+ssl://" ascii
        $pool3 = "pool.minexmr.com" ascii
        $pool4 = "xmrpool.eu" ascii
        $algo1 = "cryptonight" ascii nocase
        $algo2 = "randomx" ascii nocase
        $algo3 = "ethash" ascii nocase
        $wallet = /[48][0-9AB][1-9A-HJ-NP-Za-km-z]{93}/ ascii  // Monero address

    condition:
        (any of ($pool*)) or
        ((any of ($algo*)) and $wallet)
}
```

#### Détecter les webshells

```yara
rule PHP_Webshell_Generic : webshell
{
    meta:
        author = "Security Team"
        description = "Generic PHP webshell detection"
        severity = "critical"

    strings:
        $php = "<?php" ascii nocase
        $eval1 = "eval(" ascii nocase
        $eval2 = "assert(" ascii nocase
        $eval3 = "preg_replace" ascii nocase
        $input1 = "$_GET[" ascii
        $input2 = "$_POST[" ascii
        $input3 = "$_REQUEST[" ascii
        $input4 = "$_COOKIE[" ascii
        $cmd1 = "system(" ascii nocase
        $cmd2 = "passthru(" ascii nocase
        $cmd3 = "shell_exec(" ascii nocase
        $cmd4 = "exec(" ascii nocase
        $obf1 = "base64_decode" ascii nocase
        $obf2 = "str_rot13" ascii nocase
        $obf3 = "gzinflate" ascii nocase

    condition:
        $php and
        (any of ($eval*)) and
        (any of ($input*)) and
        (any of ($cmd*) or any of ($obf*))
}
```

### Tester les règles

Validez vos règles avant de les déployer :

```bash
# Vérification syntaxique d'un fichier de règles
sd yara validate ~/.sd/yara/custom_ransomware.yar

# Tester une règle contre un fichier spécifique
sd yara test ~/.sd/yara/custom_ransomware.yar /path/to/sample

# Tester toutes les règles personnalisées contre un répertoire d'échantillons
sd yara test ~/.sd/yara/ /path/to/samples/ --recursive

# Simulation d'analyse avec seulement les règles personnalisées
sd scan --yara-only --yara-path ~/.sd/yara/ /path/to/test
```

::: warning
Testez toujours les nouvelles règles contre un ensemble de fichiers sains connus pour vérifier les faux positifs avant de les déployer en surveillance de production.
:::

### Recharger les règles

Après avoir ajouté ou modifié des règles, rechargez sans redémarrer le démon :

```bash
# Recompiler et recharger les règles
sd yara reload

# Si le démon est en cours d'exécution, envoyer SIGHUP
kill -HUP $(cat ~/.sd/sd.pid)
```

### Contribuer des règles

Partagez vos règles avec la communauté SD :

1. Forkez le dépôt [sd-signatures](https://github.com/Sylvode/sd-signatures)
2. Ajoutez votre règle au répertoire de catégorie approprié
3. Incluez des champs `meta` complets (author, description, severity, reference)
4. Testez contre des échantillons malveillants et des fichiers sains
5. Soumettez une pull request avec des hachages d'échantillons pour validation

### Étapes suivantes

- [Sources de signatures](#sources) -- sources de règles YARA communautaires et tierces
- [Importer des hachages](#import) -- ajouter des listes de blocage basées sur les hachages
- [Mettre à jour les signatures](#update) -- maintenir toutes les règles à jour
- [Présentation du renseignement sur les menaces](/fr/sd/signatures/) -- architecture complète des signatures
