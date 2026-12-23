---
title: Présentation du moteur de détection
description: "Fonctionnement du pipeline de détection multicouche de SD. Correspondance de hachages, règles YARA-X, analyse heuristique, inférence ML et intégration VirusTotal."
---
# Moteur de détection

SD utilise un pipeline de détection multicouche pour identifier les logiciels malveillants. Chaque couche utilise une technique différente et s'exécute en séquence du plus rapide au plus approfondi. Cette approche de défense en profondeur garantit que même si une couche rate une menace, les couches suivantes peuvent la détecter.

## Présentation du pipeline

Le pipeline de détection traite chaque fichier à travers jusqu'à cinq couches :

```mermaid
graph LR
    FILE["Fichier"] --> L1["Couche 1<br/>Correspondance de hachages"]
    L1 -->|miss| L2["Couche 2<br/>Règles YARA-X"]
    L1 -->|hit| AGG["Agrégation<br/>des résultats"]
    L2 -->|miss| L3["Couche 3<br/>Heuristiques"]
    L2 -->|hit| AGG
    L3 -->|miss| L4["Couche 4<br/>Inférence ML"]
    L3 -->|hit| AGG
    L4 -->|miss| L5["Couche 5<br/>VirusTotal"]
    L4 -->|hit| AGG
    L5 --> AGG
```

## Résumé des couches

| Couche | Moteur | Vitesse | Couverture | Requis |
|--------|--------|---------|------------|--------|
| **Couche 1** | Correspondance de hachages LMDB | ~1 microseconde/fichier | Logiciels malveillants connus (correspondance exacte) | Oui (par défaut) |
| **Couche 2** | Analyse de règles YARA-X | ~0,3 ms/fichier | Basé sur des motifs (38 800+ règles) | Oui (par défaut) |
| **Couche 3** | Analyse heuristique | ~1-5 ms/fichier | Indicateurs comportementaux par type de fichier | Oui (par défaut) |
| **Couche 4** | Inférence ML ONNX | ~10-50 ms/fichier | Logiciels malveillants nouveaux/polymorphes | Optionnel (`prx-sd-heuristic` (`onnx`)) |
| **Couche 5** | API VirusTotal | ~200-500 ms/fichier | Consensus de 70+ fournisseurs | Optionnel (`--features virustotal`) |

## Couche 1 : Correspondance de hachages

La couche la plus rapide. SD calcule le hachage SHA-256 de chaque fichier et le recherche dans une base de données LMDB contenant des hachages connus comme malveillants. LMDB fournit un temps de recherche en O(1) avec des E/S mappées en mémoire, rendant cette couche essentiellement gratuite en termes de performance.

**Sources de données :**
- abuse.ch MalwareBazaar (dernières 48 heures, mises à jour toutes les 5 minutes)
- abuse.ch URLhaus (mises à jour horaires)
- abuse.ch Feodo Tracker (Emotet/Dridex/TrickBot, toutes les 5 minutes)
- abuse.ch ThreatFox (plateforme de partage d'IOC)
- VirusShare (20M+ hachages MD5, mise à jour `--full` optionnelle)
- Liste de blocage intégrée (EICAR, WannaCry, NotPetya, Emotet, et plus)

Une correspondance de hachage produit immédiatement un verdict `MALICIOUS`. Les couches restantes sont ignorées pour ce fichier.

Consultez [Correspondance de hachages](#hash-matching) pour les détails.

## Couche 2 : Règles YARA-X

Si aucune correspondance de hachage n'est trouvée, le fichier est analysé avec plus de 38 800 règles YARA en utilisant le moteur YARA-X (la réécriture Rust de nouvelle génération de YARA). Les règles détectent les logiciels malveillants en faisant correspondre des motifs d'octets, des chaînes et des conditions structurelles dans le contenu des fichiers.

**Sources de règles :**
- 64 règles intégrées (ransomwares, chevaux de Troie, backdoors, rootkits, mineurs, webshells)
- Yara-Rules/rules (maintenus par la communauté, GitHub)
- Neo23x0/signature-base (règles de haute qualité pour les APT et les logiciels malveillants courants)
- ReversingLabs YARA (règles open-source de qualité commerciale)
- ESET IOC (suivi des menaces persistantes avancées)
- InQuest (logiciels malveillants dans les documents : OLE, DDE, macros malveillantes)

Une correspondance de règle YARA produit un verdict `MALICIOUS` avec le nom de la règle inclus dans le rapport.

Consultez [Règles YARA](#yara-rules) pour les détails.

## Couche 3 : Analyse heuristique

Les fichiers qui passent les vérifications de hachage et YARA sont analysés à l'aide d'heuristiques adaptées au type de fichier. SD identifie le type de fichier via la détection par nombre magique et applique des vérifications ciblées :

| Type de fichier | Vérifications heuristiques |
|-----------------|---------------------------|
| PE (Windows) | Entropie des sections, imports d'API suspects, détection de packer, anomalies d'horodatage |
| ELF (Linux) | Entropie des sections, références LD_PRELOAD, persistance cron/systemd, motifs de backdoor SSH |
| Mach-O (macOS) | Entropie des sections, injection dylib, persistance LaunchAgent, accès au trousseau |
| Office (docx/xlsx) | Macros VBA, champs DDE, liens de modèles externes, déclencheurs d'exécution automatique |
| PDF | JavaScript intégré, actions Launch, actions URI, flux obfusqués |

Chaque vérification contribue à un score cumulatif :

| Score | Verdict |
|-------|---------|
| 0 - 29 | **Propre** |
| 30 - 59 | **Suspect** -- révision manuelle recommandée |
| 60 - 100 | **Malveillant** -- menace à haute confiance |

Consultez [Analyse heuristique](#heuristics) pour les détails.

## Couche 4 : Inférence ML (optionnel)

Lorsque compilé avec la fonctionnalité `ml`, SD peut faire passer les fichiers par un modèle d'apprentissage automatique ONNX entraîné sur des millions d'échantillons de logiciels malveillants. Cette couche est particulièrement efficace pour détecter les logiciels malveillants nouveaux et polymorphes qui échappent à la détection basée sur les signatures.

```bash
# Compiler avec le support ML
cargo build --release --features ebpf
# Note: ONNX ML is a library feature in prx-sd-heuristic (`onnx`), not a CLI flag.
```

Le modèle ML s'exécute localement en utilisant ONNX Runtime. Aucune connexion cloud n'est requise.

::: tip Quand utiliser le ML
L'inférence ML ajoute une latence (~10-50 ms par fichier). Activez-la pour des analyses ciblées de fichiers ou de répertoires suspects, plutôt que pour des analyses complètes du disque où les trois premières couches offrent une couverture suffisante.
:::

## Couche 5 : VirusTotal (optionnel)

Lorsque compilé avec la fonctionnalité `virustotal` et configuré avec une clé API, SD peut soumettre des hachages de fichiers à VirusTotal pour un consensus de 70+ fournisseurs d'antivirus.

```bash
# Compiler avec le support VirusTotal
cargo build --release --features virustotal

# Configurer la clé API
sd config set virustotal.api_key "YOUR_API_KEY"
```

::: warning Limites de débit
L'API VirusTotal gratuite autorise 4 requêtes par minute et 500 par jour. SD respecte automatiquement ces limites. Cette couche est mieux utilisée comme étape de confirmation finale, pas pour l'analyse en masse.
:::

## Agrégation des résultats

Lorsqu'un fichier est analysé sur plusieurs couches, le verdict final est déterminé par la **gravité la plus élevée** trouvée dans toutes les couches :

```
MALICIOUS > SUSPICIOUS > CLEAN
```

Si la couche 1 retourne `MALICIOUS`, le fichier est signalé comme malveillant indépendamment de ce que les autres couches pourraient dire. Si la couche 3 retourne `SUSPICIOUS` et qu'aucune autre couche ne retourne `MALICIOUS`, le fichier est signalé comme suspect.

Le rapport d'analyse inclut des détails de chaque couche qui a produit un résultat, donnant à l'analyste un contexte complet.

## Désactiver des couches

Pour des cas d'utilisation spécialisés, les couches individuelles peuvent être désactivées :

```bash
# Analyse par hachage uniquement (la plus rapide, menaces connues uniquement)
sd scan /path --no-yara --no-heuristics

# Ignorer les heuristiques (hachage + YARA uniquement)
sd scan /path --no-heuristics
```

## Étapes suivantes

- [Correspondance de hachages](#hash-matching) -- Plongée approfondie dans la base de données de hachages LMDB
- [Règles YARA](#yara-rules) -- Sources de règles et gestion des règles personnalisées
- [Analyse heuristique](#heuristics) -- Vérifications comportementales adaptées au type de fichier
- [Types de fichiers supportés](#file-types) -- Matrice des formats de fichiers et détection par nombre magique

---

## Correspondance de hachages {#hash-matching}

La correspondance de hachages est la première et la plus rapide des couches du pipeline de détection SD. Pour chaque fichier analysé, SD calcule un hachage cryptographique et le recherche dans une base de données locale de hachages connus comme malveillants. Une correspondance signifie que le fichier est une copie exacte, octet par octet, d'un échantillon de logiciel malveillant connu.

### Fonctionnement

1. **Calcul du hachage** -- SD calcule le hachage SHA-256 du fichier. Pour les lookups VirusShare, le hachage MD5 est également calculé.
2. **Lookup LMDB** -- Le hachage est vérifié dans la base de données LMDB en utilisant un arbre B+ mappé en mémoire. Cela fournit un temps de lookup en O(1) en moyenne.
3. **Récupération des métadonnées** -- Si une correspondance est trouvée, les métadonnées associées (source, famille de logiciels malveillants, date de première détection) sont retournées.
4. **Verdict** -- Une correspondance de hachage produit immédiatement un verdict `MALICIOUS` et les couches de détection restantes sont ignorées.

#### Performance

| Opération | Temps |
|-----------|-------|
| Calcul SHA-256 (fichier de 1 Ko) | ~2 microsecondes |
| Calcul SHA-256 (fichier de 10 Mo) | ~15 millisecondes |
| Lookup LMDB | ~0,5 microseconde |
| Total par fichier (petit fichier, correspondance de hachage) | ~3 microsecondes |

LMDB utilise des fichiers mappés en mémoire, donc le cache de pages du système d'exploitation maintient les portions fréquemment accédées de la base de données en RAM. Sur un système avec suffisamment de mémoire, les lookups sont essentiellement gratuits.

### Types de hachages supportés

| Type de hachage | Taille | Utilisation |
|-----------------|--------|-------------|
| **SHA-256** | 256 bits (64 caractères hex) | Hachage principal pour tous les lookups. Utilisé par les flux abuse.ch et la liste de blocage intégrée. |
| **MD5** | 128 bits (32 caractères hex) | Utilisé pour la compatibilité avec la base de données VirusShare. Calculé uniquement lorsque des données VirusShare sont présentes. |

::: warning Limitations de MD5
MD5 est cryptographiquement cassé et susceptible aux attaques par collision. SD utilise MD5 uniquement pour la rétrocompatibilité avec la base de données VirusShare. SHA-256 est le hachage principal pour toutes les autres sources.
:::

### Sources de données

SD agrège les signatures de hachage provenant de plusieurs flux de renseignements sur les menaces :

| Source | Type de hachage | Gratuit | Contenu | Fréquence de mise à jour |
|--------|-----------------|---------|---------|--------------------------|
| abuse.ch MalwareBazaar | SHA-256 | Oui | Échantillons de logiciels malveillants récents des 48 dernières heures | Toutes les 5 minutes |
| abuse.ch URLhaus | SHA-256 | Oui | Fichiers de logiciels malveillants provenant d'URL malveillantes | Horaire |
| abuse.ch Feodo Tracker | SHA-256 | Oui | Chevaux de Troie bancaires (Emotet, Dridex, TrickBot) | Toutes les 5 minutes |
| abuse.ch ThreatFox | SHA-256 | Oui | Plateforme de partage d'IOC communautaire | Horaire |
| VirusShare | MD5 | Oui | 20M+ hachages de logiciels malveillants (historique) | Périodique |
| Liste de blocage intégrée | SHA-256 | Intégré | EICAR, WannaCry, NotPetya, Emotet, etc. | Avec les versions |

#### Couverture totale de hachages

| Mode de mise à jour | Hachages | Taille de la base de données |
|---------------------|----------|------------------------------|
| Standard (`sd update`) | ~28 000 SHA-256 | ~5 Mo |
| Complet (`sd update --full`) | ~28 000 SHA-256 + 20M+ MD5 | ~800 Mo |

### Mettre à jour la base de données de hachages

#### Mise à jour standard

Récupère les derniers hachages SHA-256 de tous les flux abuse.ch :

```bash
sd update
```

Cela s'exécute automatiquement lors de la première installation de SD et peut être planifié avec cron ou `sd service` pour des mises à jour continues.

#### Mise à jour complète

Inclut la base de données MD5 complète de VirusShare :

```bash
sd update --full
```

::: tip Quand utiliser le mode complet
La base de données VirusShare contient 20M+ hachages MD5 historiques remontant à plusieurs années. Elle est utile pour les investigations forensiques et les analyses complètes, mais ajoute ~800 Mo à la base de données. Pour la protection quotidienne, la mise à jour standard est suffisante.
:::

#### Import manuel de hachages

Importez des listes de hachages personnalisées depuis des fichiers texte (un hachage par ligne) :

```bash
sd import my_hashes.txt
```

La commande d'import détecte automatiquement le type de hachage (SHA-256 ou MD5) en fonction de la longueur de la chaîne. Vous pouvez également spécifier des métadonnées :

```bash
sd import my_hashes.txt --source "internal-ir" --family "custom-trojan"
```

### Base de données LMDB

SD stocke les hachages dans [LMDB](http://www.lmdb.tech/doc/) (Lightning Memory-Mapped Database), choisi pour ses propriétés :

| Propriété | Avantage |
|-----------|---------|
| E/S mappées en mémoire | Lectures sans copie, pas de surcharge de sérialisation |
| Structure d'arbre B+ | Lookups amortis en O(1) |
| Transactions ACID | Lectures concurrentes sûres lors des mises à jour |
| Résistance aux pannes | La copie sur écriture prévient la corruption |
| Taille compacte | Stockage efficace des clés de hachage |

La base de données est stockée dans `~/.local/share/sd/signatures.lmdb` par défaut. Le chemin peut être personnalisé :

```toml
# ~/.config/sd/config.toml
[database]
path = "/opt/sd/signatures.lmdb"
```

### Vérifier l'état de la base de données

Afficher les statistiques actuelles de la base de données de hachages :

```bash
sd info
```

```
SD Signature Database
=========================
SHA-256 hashes:  28,428
MD5 hashes:      0 (run 'sd update --full' for VirusShare)
YARA rules:      38,800
Database path:   /home/user/.local/share/sd/signatures.lmdb
Database size:   4.8 MB
Last updated:    2026-03-21 10:00:00 UTC
```

### Comment la correspondance de hachages s'intègre dans le pipeline

La correspondance de hachages est conçue comme la première ligne de défense car :

- **Vitesse** -- À ~3 microsecondes par fichier, elle ajoute une surcharge négligeable. Un million de fichiers sains peuvent être vérifiés en moins de 3 secondes.
- **Zéro faux positif** -- Une correspondance SHA-256 est une garantie cryptographique que le fichier est identique à un échantillon de logiciel malveillant connu.
- **Court-circuit** -- Lorsqu'une correspondance de hachage est trouvée, l'analyse YARA et heuristique est entièrement ignorée, économisant un temps de traitement significatif.

La limitation de la correspondance de hachages est qu'elle ne détecte que les **copies exactes** d'échantillons connus. Une modification d'un seul octet produit un hachage différent et échappe à cette couche. C'est pourquoi les couches YARA et heuristique existent comme défenses supplémentaires.

### Étapes suivantes

- [Règles YARA](#yara-rules) -- Détection basée sur des motifs pour les variantes et les familles
- [Analyse heuristique](#heuristics) -- Détection comportementale pour les menaces inconnues
- [Présentation du moteur de détection](/fr/sd/detection/) -- Comment toutes les couches fonctionnent ensemble
- [Analyse de fichiers et répertoires](/fr/sd/scanning/#file-scan) -- Utilisation de la correspondance de hachages en pratique

---

## Règles YARA {#yara-rules}

Les règles YARA constituent la deuxième couche du pipeline de détection SD. Alors que la correspondance de hachages détecte les copies exactes de logiciels malveillants connus, les règles YARA détectent les **familles**, **variantes** et **motifs comportementaux** en faisant correspondre des séquences d'octets, des chaînes et des conditions structurelles dans les fichiers.

SD est livré avec 38 800+ règles YARA agrégées depuis 8 sources et utilise le moteur **YARA-X** -- la réécriture Rust de nouvelle génération de YARA qui offre de meilleures performances, sécurité et compatibilité.

### Moteur YARA-X

SD utilise [YARA-X](https://github.com/VirusTotal/yara-x) au lieu de la bibliothèque YARA traditionnelle en C. Avantages clés :

| Fonctionnalité | YARA (C) | YARA-X (Rust) |
|----------------|----------|---------------|
| Langage | C | Rust (sécurité mémoire) |
| Performance | Bonne | 2-5x plus rapide sur les grands ensembles de règles |
| Compatibilité des règles | Référence | Compatibilité ascendante complète + nouvelles fonctionnalités |
| Sécurité des threads | Nécessite une gestion soigneuse | Sûr par conception |
| Support des modules | Modules intégrés | Modulaire, extensible |

### Sources de règles

SD agrège des règles depuis 8 sources :

| Source | Règles | Contenu | Couverture de plateforme |
|--------|--------|---------|--------------------------|
| **Règles intégrées** | 64 | Ransomwares, chevaux de Troie, backdoors, rootkits, mineurs, webshells | Linux + macOS + Windows |
| **Yara-Rules/rules** (GitHub) | ~12 400 | Emotet, TrickBot, CobaltStrike, Mirai, LockBit | Multiplateforme |
| **Neo23x0/signature-base** | ~8 200 | APT29, Lazarus, minage de crypto, webshells, ransomwares | Multiplateforme |
| **ReversingLabs YARA** | ~9 500 | Chevaux de Troie, ransomwares, backdoors, outils de piratage | Windows + Linux |
| **ESET IOC** | ~3 800 | Turla, Interception, menaces persistantes avancées | Multiplateforme |
| **InQuest** | ~4 836 | Documents OLE/DDE malveillants, charges utiles de macros | Multiplateforme |
| **JPCERT/CC** | ~500+ | Menaces ciblées Asie-Pacifique | Multiplateforme |
| **Personnalisé/importé** | Variable | Règles fournies par l'utilisateur | Tout |

**Total : 38 800+ règles** (après déduplication)

### Règles intégrées

Les 64 règles intégrées sont compilées dans le binaire SD et sont toujours disponibles, même sans télécharger d'ensembles de règles externes. Elles couvrent les catégories de menaces les plus prévalentes :

| Catégorie | Règles | Exemples |
|-----------|--------|---------|
| Ransomwares | 12 | WannaCry, LockBit, Conti, REvil, BlackCat, Ryuk |
| Chevaux de Troie | 10 | Emotet, TrickBot, Dridex, QakBot |
| Backdoors | 8 | Cobalt Strike Beacon, Metasploit Meterpreter, shells inversés |
| Rootkits | 6 | Reptile, Diamorphine, Jynx2 (Linux) |
| Mineurs de cryptomonnaie | 6 | XMRig, CGMiner, configurations de minage cachées |
| Webshells | 8 | China Chopper, WSO, B374K, shells PHP/ASP/JSP |
| RATs | 6 | njRAT, DarkComet, AsyncRAT, Quasar |
| Exploits | 4 | EternalBlue, PrintNightmare, charges utiles Log4Shell |
| Signatures de test | 4 | Variantes de fichier de test EICAR |

### Processus de correspondance de règles

Quand un fichier atteint la couche 2, YARA-X le traite comme suit :

1. **Compilation des règles** -- Au démarrage, toutes les règles sont compilées dans une représentation interne optimisée. Cela se produit une fois et est mis en cache en mémoire.
2. **Extraction d'atomes** -- YARA-X extrait de courtes séquences d'octets (atomes) des motifs de règles pour construire un index de recherche. Cela permet un pré-filtrage rapide.
3. **Analyse** -- Le contenu du fichier est analysé par rapport à l'index d'atomes. Seules les règles avec des atomes correspondants sont entièrement évaluées.
4. **Évaluation des conditions** -- Pour chaque règle candidate, la condition complète (logique booléenne, comptages de chaînes, vérifications de structure de fichier) est évaluée.
5. **Résultat** -- Les règles correspondantes sont collectées et le fichier est marqué comme `MALICIOUS` avec les noms des règles inclus dans le rapport.

#### Performance

| Métrique | Valeur |
|---------|-------|
| Compilation des règles (38 800 règles) | ~2 secondes (une fois au démarrage) |
| Temps d'analyse par fichier | ~0,3 milliseconde en moyenne |
| Utilisation mémoire (règles compilées) | ~150 Mo |
| Débit | ~3 000 fichiers/seconde/thread |

### Mettre à jour les règles YARA

Les règles sont mises à jour en même temps que les signatures de hachage :

```bash
# Tout mettre à jour (hachages + règles YARA)
sd update

# Mettre à jour uniquement les règles YARA
sd update --source yara
```

Le processus de mise à jour :

1. Télécharge les archives de règles depuis chaque source
2. Valide la syntaxe des règles avec YARA-X
3. Déduplique les règles par nom et hachage de contenu
4. Compile l'ensemble de règles combiné
5. Remplace atomiquement l'ensemble de règles actif

::: tip Mises à jour sans interruption
Les mises à jour de règles sont atomiques. Le nouvel ensemble de règles est compilé et validé avant de remplacer le règles actives. Si la compilation échoue (par exemple en raison d'une erreur de syntaxe dans une règle communautaire), l'ensemble de règles existant reste actif.
:::

### Règles personnalisées

Vous pouvez ajouter vos propres règles YARA en plaçant des fichiers `.yar` ou `.yara` dans le répertoire de règles personnalisées :

```bash
# Répertoire de règles personnalisées par défaut
~/.config/sd/rules/
```

Exemple de règle personnalisée :

```yara
rule custom_webshell_detector {
    meta:
        description = "Detects custom PHP webshell variant"
        author = "Security Team"
        severity = "high"

    strings:
        $eval = "eval(base64_decode(" ascii
        $system = "system($_" ascii
        $exec = "exec($_" ascii

    condition:
        filesize < 100KB and
        ($eval or $system or $exec)
}
```

Après avoir ajouté des règles personnalisées, rechargez l'ensemble de règles :

```bash
sd reload-rules
```

Ou redémarrez le démon de surveillance pour qu'il prenne en compte les changements automatiquement.

### Répertoires de règles

| Répertoire | Source | Comportement de mise à jour |
|-----------|--------|----------------------------|
| `~/.local/share/sd/rules/builtin/` | Compilé dans le binaire | Mis à jour avec les versions |
| `~/.local/share/sd/rules/community/` | Téléchargé depuis les sources | Mis à jour par `sd update` |
| `~/.config/sd/rules/` | Règles personnalisées fournies par l'utilisateur | Manuel, jamais écrasé |

### Vérifier les règles

Vérifier le nombre de règles actuellement chargées et les sources :

```bash
sd info
```

```
YARA Rules
==========
Built-in:        64
Community:       38,736
Custom:          12
Total compiled:  38,812
Rule sources:    8
Last updated:    2026-03-21 10:00:00 UTC
```

Lister les règles correspondant à un mot-clé spécifique :

```bash
sd rules list --filter "ransomware"
```

### Étapes suivantes

- [Analyse heuristique](#heuristics) -- Détection comportementale pour les fichiers qui échappent aux signatures
- [Correspondance de hachages](#hash-matching) -- La couche de détection la plus rapide
- [Présentation du moteur de détection](/fr/sd/detection/) -- Comment toutes les couches fonctionnent ensemble
- [Types de fichiers supportés](#file-types) -- Les formats de fichiers que ciblent les règles YARA

---

## Analyse heuristique {#heuristics}

L'analyse heuristique est la troisième couche du pipeline de détection SD. Alors que la correspondance de hachages et les règles YARA s'appuient sur des signatures et des motifs connus, les heuristiques analysent les **propriétés structurelles et comportementales** d'un fichier pour détecter des menaces qui n'ont jamais été vues auparavant -- y compris les logiciels malveillants zero-day, les implants personnalisés et les échantillons fortement obfusqués.

### Fonctionnement

SD identifie d'abord le type de fichier en utilisant la détection par nombre magique, puis applique un ensemble de vérifications heuristiques ciblées spécifiques à ce format de fichier. Chaque vérification qui se déclenche ajoute des points à un score cumulatif. Le score final détermine le verdict.

#### Mécanisme de notation

| Plage de score | Verdict | Signification |
|----------------|---------|---------------|
| 0 - 29 | **Propre** | Aucun indicateur suspect significatif |
| 30 - 59 | **Suspect** | Quelques anomalies détectées ; révision manuelle recommandée |
| 60 - 100 | **Malveillant** | Menace à haute confiance ; multiples indicateurs forts |

Les scores sont additifs. Un fichier avec une légère anomalie (par exemple, entropie légèrement élevée) pourrait obtenir 15, tandis qu'un fichier combinant haute entropie, imports d'API suspects et signatures de packer obtiendrait 75+.

### Analyse PE (exécutable Windows)

Les heuristiques PE ciblent les exécutables Windows (.exe, .dll, .scr, .sys) :

| Vérification | Points | Description |
|-------------|--------|-------------|
| Entropie élevée des sections | 10-25 | Les sections avec une entropie > 7,0 indiquent un packing ou un chiffrement |
| Imports d'API suspects | 5-20 | Les API comme `VirtualAllocEx`, `WriteProcessMemory`, `CreateRemoteThread` |
| Signatures de packer connus | 15-25 | En-têtes UPX, Themida, VMProtect, ASPack, PECompact détectés |
| Anomalie d'horodatage | 5-10 | Horodatage de compilation dans le futur ou avant 2000 |
| Anomalie de nom de section | 5-10 | Noms de sections non standard (`.rsrc` remplacé, chaînes aléatoires) |
| Anomalie de ressource | 5-15 | Fichiers PE intégrés dans les ressources, sections de ressources chiffrées |
| Anomalie de table d'imports | 10-15 | Très peu d'imports (packé), ou combinaisons d'imports suspects |
| Signature numérique | -10 | Une signature Authenticode valide réduit le score |
| Callbacks TLS | 10 | Entrées de callback TLS anti-débogage |
| Données d'overlay | 5-10 | Données significatives ajoutées après la structure PE |

#### Exemple de résultats PE

```
Heuristic Analysis: updater.exe
Score: 72/100 [MALICIOUS]

Findings:
  [+25] Section '.text' entropy: 7.91 (likely packed or encrypted)
  [+15] Packer detected: UPX 3.96
  [+12] Suspicious API imports: VirtualAllocEx, WriteProcessMemory,
        CreateRemoteThread, NtUnmapViewOfSection
  [+10] Section name anomaly: '.UPX0', '.UPX1' (non-standard)
  [+10] Compilation timestamp: 2089-01-01 (future date)
```

### Analyse ELF (exécutable Linux)

Les heuristiques ELF ciblent les binaires Linux et les objets partagés :

| Vérification | Points | Description |
|-------------|--------|-------------|
| Entropie élevée des sections | 10-25 | Sections avec une entropie > 7,0 |
| Références LD_PRELOAD | 15-20 | Chaînes référençant `LD_PRELOAD` ou `/etc/ld.so.preload` |
| Persistance cron | 10-15 | Références à `/etc/crontab`, `/var/spool/cron`, répertoires cron |
| Persistance systemd | 10-15 | Références aux chemins d'unités systemd, `systemctl enable` |
| Indicateurs de backdoor SSH | 15-20 | Chemins `authorized_keys` modifiés, chaînes de configuration `sshd` |
| Anti-débogage | 10-15 | `ptrace(PTRACE_TRACEME)`, vérifications `/proc/self/status` |
| Opérations réseau | 5-10 | Création de sockets raw, liaisons de ports suspects |
| Auto-suppression | 10 | `unlink` du propre chemin binaire après exécution |
| Binaire strippé + haute entropie | 10 | Binaire strippé avec haute entropie suggère un logiciel malveillant packé |
| Redirection `/dev/null` | 5 | Redirection de la sortie vers `/dev/null` (comportement de démon) |

#### Exemple de résultats ELF

```
Heuristic Analysis: .cache/systemd-helper
Score: 65/100 [MALICIOUS]

Findings:
  [+20] LD_PRELOAD reference: /etc/ld.so.preload manipulation
  [+15] Cron persistence: writes to /var/spool/cron/root
  [+15] SSH backdoor: modifies /root/.ssh/authorized_keys
  [+10] Self-deletion: unlinks /tmp/.cache/systemd-helper
  [+5]  Network: creates raw socket
```

### Analyse Mach-O (exécutable macOS)

Les heuristiques Mach-O ciblent les binaires macOS, les bundles et les binaires universels :

| Vérification | Points | Description |
|-------------|--------|-------------|
| Entropie élevée des sections | 10-25 | Sections avec une entropie > 7,0 |
| Injection dylib | 15-20 | Références `DYLD_INSERT_LIBRARIES`, chargement suspect de dylib |
| Persistance LaunchAgent/Daemon | 10-15 | Références à `~/Library/LaunchAgents`, `/Library/LaunchDaemons` |
| Accès au trousseau | 10-15 | Appels API trousseau, utilisation de la commande `security` |
| Contournement Gatekeeper | 10-15 | Chaînes `xattr -d com.apple.quarantine` |
| Contournement TCC de confidentialité | 10-15 | Références à la base de données TCC, abus de l'API d'accessibilité |
| Anti-analyse | 10 | Vérifications `sysctl` pour les débogueurs, chaînes de détection de VM |
| Anomalie de signature de code | 5-10 | Binaire signé ad hoc ou non signé |

#### Exemple de résultats Mach-O

```
Heuristic Analysis: com.apple.helper
Score: 55/100 [SUSPICIOUS]

Findings:
  [+20] Dylib injection: DYLD_INSERT_LIBRARIES manipulation
  [+15] LaunchAgent persistence: writes to ~/Library/LaunchAgents/
  [+10] Keychain access: SecKeychainFindGenericPassword calls
  [+10] Unsigned binary: no code signature present
```

### Analyse de documents Office

Les heuristiques Office ciblent les formats Microsoft Office (.doc, .docx, .xls, .xlsx, .ppt) :

| Vérification | Points | Description |
|-------------|--------|-------------|
| Macros VBA présentes | 10-15 | Macros à exécution automatique (`AutoOpen`, `Document_Open`, `Workbook_Open`) |
| Macro avec exécution shell | 20-30 | `Shell()`, `WScript.Shell`, invocation `PowerShell` dans les macros |
| Champs DDE | 15-20 | Champs Dynamic Data Exchange exécutant des commandes |
| Lien de modèle externe | 10-15 | Injection de modèle distant via `attachedTemplate` |
| VBA obfusqué | 10-20 | Code de macro fortement obfusqué (Chr(), abus de concaténation de chaînes) |
| Objets OLE intégrés | 5-10 | Exécutables ou scripts intégrés comme objets OLE |
| Métadonnées suspectes | 5 | Champs d'auteur avec des chaînes base64 ou des motifs inhabituels |

#### Exemple de résultats Office

```
Heuristic Analysis: Q3_Report.xlsm
Score: 60/100 [MALICIOUS]

Findings:
  [+15] VBA macro with AutoOpen trigger
  [+25] Macro executes: Shell("powershell -enc JABjAGwA...")
  [+10] Obfuscated VBA: 47 Chr() calls, string concatenation abuse
  [+10] External template: https://evil.example.com/template.dotm
```

### Analyse PDF

Les heuristiques PDF ciblent les documents PDF :

| Vérification | Points | Description |
|-------------|--------|-------------|
| JavaScript intégré | 15-25 | JavaScript dans les actions `/JS` ou `/JavaScript` |
| Action Launch | 20-25 | Action `/Launch` exécutant des commandes système |
| Action URI | 5-10 | Actions URI suspectes pointant vers des motifs malveillants connus |
| Flux obfusqués | 10-15 | Couches d'encodage multiples (FlateDecode + ASCII85 + hex) |
| Fichiers intégrés | 5-10 | Fichiers exécutables intégrés comme pièces jointes |
| Soumission de formulaire | 5-10 | Formulaires soumettant des données à des URL externes |
| AcroForm avec JavaScript | 15 | Formulaires interactifs avec JavaScript intégré |

#### Exemple de résultats PDF

```
Heuristic Analysis: shipping_label.pdf
Score: 45/100 [SUSPICIOUS]

Findings:
  [+20] Embedded JavaScript: 3 /JS actions found
  [+15] Obfuscated stream: triple-encoded FlateDecode chain
  [+10] Embedded file: invoice.exe (PE executable)
```

### Référence des résultats courants

Le tableau suivant liste les résultats heuristiques les plus fréquemment déclenchés pour tous les types de fichiers :

| Résultat | Gravité | Types de fichiers | Taux de faux positifs |
|---------|---------|-------------------|----------------------|
| Section à haute entropie | Moyen | PE, ELF, Mach-O | Faible-Moyen (assets de jeu, données compressées) |
| Détection de packer | Élevé | PE | Très faible |
| Macro à exécution automatique | Élevé | Office | Faible (certaines macros légitimes) |
| Manipulation LD_PRELOAD | Élevé | ELF | Très faible |
| JavaScript intégré | Moyen-Élevé | PDF | Faible |
| Imports d'API suspects | Moyen | PE | Moyen (les outils de sécurité déclenchent ceci) |
| Auto-suppression | Élevé | ELF | Très faible |

::: tip Réduire les faux positifs
Si un fichier légitime déclenche des alertes heuristiques, vous pouvez l'ajouter à la liste d'autorisation par hachage SHA-256 :
```bash
sd allowlist add /path/to/legitimate/file
```
Les fichiers mis en liste d'autorisation ignorent l'analyse heuristique mais sont toujours vérifiés par rapport aux bases de données de hachages et YARA.
:::

### Étapes suivantes

- [Types de fichiers supportés](#file-types) -- Matrice complète des types de fichiers et détails de détection par nombre magique
- [Règles YARA](#yara-rules) -- Détection basée sur des motifs qui complète les heuristiques
- [Correspondance de hachages](#hash-matching) -- La couche de détection la plus rapide
- [Présentation du moteur de détection](/fr/sd/detection/) -- Comment toutes les couches fonctionnent ensemble

---

## Types de fichiers supportés {#file-types}

SD identifie les types de fichiers en utilisant la détection par nombre magique (en examinant les premiers octets d'un fichier) plutôt qu'en se basant sur les extensions de fichier. Cela garantit une identification précise même lorsque les fichiers sont renommés ou ont des extensions manquantes.

### Matrice des types de fichiers

Le tableau suivant montre tous les types de fichiers supportés et les couches de détection applicables à chacun :

| Type de fichier | Extensions | Octets magiques | Hachage | YARA | Heuristiques | Récursion d'archive |
|-----------------|------------|-----------------|---------|------|--------------|---------------------|
| **PE (Windows)** | .exe, .dll, .sys, .scr, .ocx | `4D 5A` (MZ) | Oui | Oui | Oui | -- |
| **ELF (Linux)** | .so, .o, (sans ext) | `7F 45 4C 46` | Oui | Oui | Oui | -- |
| **Mach-O (macOS)** | .dylib, .bundle, (sans ext) | `FE ED FA CE/CF` ou `CE FA ED FE/CF` | Oui | Oui | Oui | -- |
| **Binaire universel** | (sans ext) | `CA FE BA BE` | Oui | Oui | Oui | -- |
| **PDF** | .pdf | `25 50 44 46` (%PDF) | Oui | Oui | Oui | -- |
| **Office (OLE)** | .doc, .xls, .ppt | `D0 CF 11 E0` | Oui | Oui | Oui | -- |
| **Office (OOXML)** | .docx, .xlsx, .pptx | `50 4B 03 04` (ZIP) + `[Content_Types].xml` | Oui | Oui | Oui | Extrait |
| **ZIP** | .zip | `50 4B 03 04` | Oui | Oui | Limité | Récursif |
| **7-Zip** | .7z | `37 7A BC AF 27 1C` | Oui | Oui | Limité | Récursif |
| **tar** | .tar | `75 73 74 61 72` au décalage 257 | Oui | Oui | Limité | Récursif |
| **gzip** | .gz, .tgz | `1F 8B` | Oui | Oui | Limité | Récursif |
| **bzip2** | .bz2 | `42 5A 68` (BZh) | Oui | Oui | Limité | Récursif |
| **xz** | .xz | `FD 37 7A 58 5A 00` | Oui | Oui | Limité | Récursif |
| **RAR** | .rar | `52 61 72 21` (Rar!) | Oui | Oui | Limité | Récursif |
| **CAB** | .cab | `4D 53 43 46` (MSCF) | Oui | Oui | Limité | Récursif |
| **ISO** | .iso | `43 44 30 30 31` au décalage 32769 | Oui | Oui | Limité | Récursif |
| **Script shell** | .sh, .bash | `23 21` (#!) | Oui | Oui | Motif | -- |
| **Python** | .py, .pyc | Texte / `42 0D 0D 0A` | Oui | Oui | Motif | -- |
| **JavaScript** | .js, .mjs | Détection texte | Oui | Oui | Motif | -- |
| **PowerShell** | .ps1, .psm1 | Détection texte | Oui | Oui | Motif | -- |
| **VBScript** | .vbs, .vbe | Détection texte | Oui | Oui | Motif | -- |
| **Batch** | .bat, .cmd | Détection texte | Oui | Oui | Motif | -- |
| **Java** | .class, .jar | `CA FE BA BE` / ZIP | Oui | Oui | Limité | .jar récursif |
| **WebAssembly** | .wasm | `00 61 73 6D` | Oui | Oui | Limité | -- |
| **DEX (Android)** | .dex | `64 65 78 0A` (dex\n) | Oui | Oui | Limité | -- |
| **APK (Android)** | .apk | ZIP + `AndroidManifest.xml` | Oui | Oui | Limité | Récursif |

#### Légende des couches de détection

| Couche | Signification |
|--------|---------------|
| **Hachage** | Hachage SHA-256/MD5 vérifié par rapport à la base de données de signatures |
| **YARA** | Ensemble complet de règles YARA appliqué au contenu du fichier |
| **Heuristiques : Oui** | Analyse heuristique complète spécifique au type de fichier (voir [Heuristiques](#heuristics)) |
| **Heuristiques : Limité** | Vérifications de base d'entropie et de structure uniquement |
| **Heuristiques : Motif** | Correspondance de motifs textuelle pour les commandes suspectes et l'obfuscation |
| **Récursion d'archive** | Le contenu est extrait et chaque fichier est analysé individuellement |

### Détection par nombre magique

SD lit les 8 192 premiers octets de chaque fichier pour déterminer son type. Cette approche est plus fiable que la détection basée sur l'extension :

```
File: invoice.pdf.exe
Extension suggests: PDF
Magic bytes: 4D 5A → PE executable
SD identifies: PE (correct)
```

::: warning Discordance d'extension
Lorsque l'extension du fichier ne correspond pas au nombre magique détecté, SD ajoute une note au rapport d'analyse. Les discordances d'extensions sont une technique courante d'ingénierie sociale (par exemple, `photo.jpg.exe`).
:::

#### Priorité de détection par nombre magique

Lorsque plusieurs signatures pourraient correspondre (par exemple, la signature magique ZIP pour les fichiers .zip et .docx), SD utilise une inspection plus approfondie :

1. Lire les octets magiques au décalage 0
2. Si ambigu (par exemple, ZIP), inspecter la structure interne
3. Pour les formats basés sur ZIP, rechercher `[Content_Types].xml` (OOXML), `META-INF/MANIFEST.MF` (JAR), `AndroidManifest.xml` (APK)
4. Retomber sur le type de conteneur générique

### Analyse récursive des archives

Lorsque SD rencontre une archive (ZIP, 7z, tar, gzip, RAR, etc.), il extrait le contenu vers un répertoire temporaire et analyse chaque fichier individuellement à travers le pipeline de détection complet.

#### Profondeur de récursion

| Paramètre | Défaut | Description |
|-----------|--------|-------------|
| `max_archive_depth` | 5 | Niveaux d'imbrication maximum pour les archives dans les archives |
| `max_archive_files` | 10 000 | Nombre maximum de fichiers à extraire d'une seule archive |
| `max_archive_size_mb` | 500 | Taille totale extraite maximale avant l'arrêt |

Ces limites empêchent l'épuisement des ressources dû aux bombes zip et aux archives profondément imbriquées.

```toml
# ~/.config/sd/config.toml
[scanning]
max_archive_depth = 5
max_archive_files = 10000
max_archive_size_mb = 500
```

::: warning Bombes zip
SD détecte les bombes zip (archives avec des taux de compression extrêmes) et arrête l'extraction avant de consommer un espace disque ou une mémoire excessive. Une détection de bombe zip est signalée comme `SUSPICIOUS` dans les résultats d'analyse.
:::

#### Archives protégées par mot de passe

SD ne peut pas extraire les archives protégées par mot de passe. Celles-ci sont signalées comme `ignorées` dans les résultats d'analyse avec une note sur le chiffrement. Le fichier d'archive lui-même est toujours vérifié par rapport aux bases de données de hachages et YARA.

### Détection de scripts

Pour les fichiers de script textuels (shell, Python, JavaScript, PowerShell, VBScript, batch), SD applique des heuristiques basées sur des motifs :

| Motif | Points | Description |
|-------|--------|-------------|
| Chaînes obfusquées | 10-20 | Commandes encodées en base64, concaténation de chaînes excessive |
| Téléchargement + exécution | 15-25 | `curl/wget` canalisé vers `bash/sh`, `Invoke-WebRequest` + `Invoke-Expression` |
| Shell inversé | 20-30 | Motifs de shell inversé connus (`/dev/tcp`, `nc -e`, `bash -i`) |
| Accès aux identifiants | 10-15 | Lecture de `/etc/shadow`, magasins d'identifiants de navigateur, trousseau |
| Mécanismes de persistance | 10-15 | Ajout de tâches cron, services systemd, clés de registre |

### Fichiers non supportés

Les fichiers qui ne correspondent à aucun nombre magique connu sont toujours vérifiés par rapport aux bases de données de hachages et YARA. L'analyse heuristique n'est pas appliquée aux types de fichiers inconnus. Exemples courants :

- Données binaires brutes
- Formats propriétaires sans nombres magiques publics
- Fichiers chiffrés (sauf si le format de conteneur est reconnu)

Ces fichiers apparaissent avec `type: unknown` dans les rapports d'analyse et reçoivent uniquement l'analyse par hachage + YARA.

### Étapes suivantes

- [Analyse heuristique](#heuristics) -- Vérifications heuristiques détaillées par type de fichier
- [Règles YARA](#yara-rules) -- Règles ciblant les structures de format de fichier spécifiques
- [Analyse de fichiers et répertoires](/fr/sd/scanning/#file-scan) -- Analyser des fichiers en pratique
- [Présentation du moteur de détection](/fr/sd/detection/) -- Comment toutes les couches fonctionnent ensemble
