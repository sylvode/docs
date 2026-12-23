---
title: Présentation du moteur de règles
description: "Fonctionnement du moteur de règles WAF. Règles déclaratives YAML, sources de règles multiples, niveaux de paranoïa, rechargement à chaud et le pipeline de détection en 16 phases."
---
# Moteur de règles

WAF utilise un moteur de règles déclaratif basé sur YAML pour détecter et bloquer les attaques web. Les règles décrivent quoi inspecter, comment faire correspondre et quelle action prendre. Le moteur évalue chaque requête entrante contre toutes les règles activées à travers 16 phases de détection séquentielles.

## Fonctionnement des règles

Chaque règle se compose de quatre composants clés :

1. **Champ** -- Quelle partie de la requête inspecter (chemin, requête, corps, en-têtes, etc.)
2. **Opérateur** -- Comment faire correspondre la valeur (regex, contains, detect_sqli, etc.)
3. **Valeur** -- Le motif ou le seuil à comparer
4. **Action** -- Que faire quand la règle correspond (block, log, allow)

```yaml
- id: "CUSTOM-001"
  name: "Block admin path from external IPs"
  category: "access-control"
  severity: "high"
  field: "path"
  operator: "regex"
  value: "(?i)^/admin"
  action: "block"
```

## Sources de règles

WAF est livré avec 398 règles dans quatre catégories :

| Source | Fichiers | Règles | Description |
|--------|-------|-------|-------------|
| OWASP CRS | 21 | 310 | OWASP ModSecurity Core Rule Set v4 (converti en YAML) |
| ModSecurity | 4 | 46 | Règles communautaires pour la réputation IP, DoS, fuites de données |
| Correctifs CVE | 7 | 39 | Correctifs virtuels ciblés pour Log4Shell, Spring4Shell, MOVEit, etc. |
| Personnalisées | 1 | 3 | Modèles exemples pour les règles spécifiques à l'application |

De plus, WAF inclut plus de 10 vérificateurs de détection intégrés compilés dans le binaire :

- Injection SQL (libinjection + regex)
- Cross-site scripting (libinjection + regex)
- Exécution de code à distance / injection de commandes
- Inclusion de fichiers locaux/distants
- Falsification de requête côté serveur (SSRF)
- Traversée de chemin/répertoire
- Détection de scanner (Nmap, Nikto, etc.)
- Détection de bot (bots malveillants, crawlers IA, navigateurs headless)
- Détection de violation de protocole
- Détection de mots sensibles (correspondance multi-motifs Aho-Corasick)

## Formats de règles

WAF prend en charge trois formats de fichiers de règles :

| Format | Extension | Description |
|--------|-----------|-------------|
| YAML | `.yaml`, `.yml` | Format natif WAF (recommandé) |
| ModSecurity | `.conf` | Directives SecRule (sous-ensemble de base : ARGS, REQUEST_HEADERS, REQUEST_URI, REQUEST_BODY) |
| JSON | `.json` | Tableau JSON d'objets de règles |

Consultez la [Syntaxe YAML](#yaml-syntax) pour la référence complète du schéma.

## Niveaux de paranoïa

Chaque règle déclare un niveau de paranoïa (1-4) qui contrôle son agressivité de correspondance. Les niveaux plus élevés détectent plus d'attaques mais augmentent le risque de faux positifs.

| Niveau | Nom | Description | Risque de faux positifs |
|-------|------|-------------|---------------------|
| 1 | Par défaut | Règles à haute confiance, sûres pour la production | Très faible |
| 2 | Recommandé | Couverture plus large, faible risque de FP | Faible |
| 3 | Agressif | Heuristiques étendues, nécessite un réglage | Modéré |
| 4 | Maximum | Tout, y compris les motifs spéculatifs | Élevé |

::: tip
Commencez avec le niveau de paranoïa 1 en production. Surveillez les journaux, ajustez les exclusions, puis activez progressivement les niveaux supérieurs.
:::

## Rechargement à chaud

WAF surveille le répertoire `rules/` pour les modifications de fichiers et recharge automatiquement les règles lors de la création, modification ou suppression d'un fichier. Les modifications prennent effet dans la fenêtre de debounce configurée (défaut : 500ms).

Vous pouvez également déclencher un rechargement manuellement :

```bash
# Via CLI
prx-waf rules reload

# Via SIGHUP (Unix uniquement)
kill -HUP $(pgrep waf)
```

Les rechargements de règles sont atomiques -- l'ancien ensemble de règles continue de servir le trafic jusqu'à ce que le nouveau soit entièrement compilé et prêt.

## Disposition du répertoire

```
rules/
├── owasp-crs/          # OWASP CRS v4 (21 fichiers, 310 règles)
│   ├── sqli.yaml       # Injection SQL (CRS 942xxx)
│   ├── xss.yaml        # Cross-site scripting (CRS 941xxx)
│   ├── rce.yaml        # Exécution de code à distance (CRS 932xxx)
│   └── ...
├── modsecurity/        # Règles communautaires ModSecurity
├── cve-patches/        # Correctifs virtuels CVE (Log4Shell, Spring4Shell, etc.)
├── custom/             # Vos règles spécifiques à l'application
└── tools/              # Utilitaires de validation et de synchronisation des règles
```

## Étapes suivantes

- [Syntaxe YAML](#yaml-syntax) -- Référence complète du schéma de règles
- [Règles intégrées](#builtin-rules) -- Couverture détaillée de l'OWASP CRS et des correctifs CVE
- [Règles personnalisées](#custom-rules) -- Écrire vos propres règles de détection

---

## Syntaxe des règles YAML {#yaml-syntax}

Cette page documente le schéma complet de règles YAML utilisé par WAF. Chaque fichier de règles suit cette structure.

### Structure du fichier

Chaque fichier de règles YAML a une section de métadonnées de niveau supérieur suivie d'une liste de règles :

```yaml
version: "1.0"                     # Version du schéma (requis)
description: "Short description"   # Étiquette lisible par l'humain (requis)
source: "OWASP CRS v4.25.0"       # Origine des règles (optionnel)
license: "Apache-2.0"             # Identifiant de licence SPDX (optionnel)

rules:
  - <rule>
  - <rule>
```

### Schéma de règle

Chaque règle dans la liste `rules` possède les champs suivants :

```yaml
- id: "CRS-942100"              # ID de chaîne unique (REQUIS)
  name: "SQL injection attack"  # Brève description (REQUIS)
  category: "sqli"              # Tag de catégorie (REQUIS)
  severity: "critical"          # Niveau de sévérité (REQUIS)
  paranoia: 1                   # Niveau de paranoïa 1-4 (optionnel, défaut : 1)
  field: "all"                  # Champ de requête à inspecter (REQUIS)
  operator: "regex"             # Opérateur de correspondance (REQUIS)
  value: "(?i)select.+from"     # Motif ou seuil (REQUIS)
  action: "block"               # Action en cas de correspondance (REQUIS)
  tags:                         # Tags de chaîne (optionnel)
    - "owasp-crs"
    - "sqli"
  crs_id: 942100                # ID numérique CRS original (optionnel)
  reference: "https://..."      # Lien CVE ou documentation (optionnel)
```

#### Champs requis

| Champ | Type | Description |
|-------|------|-------------|
| `id` | `string` | Identifiant unique dans tous les fichiers de règles. Format : `<PRÉFIXE>-<CATÉGORIE>-<NNN>` |
| `name` | `string` | Brève description lisible par l'humain (max ~120 caractères) |
| `category` | `string` | Tag de catégorie pour le filtrage et les rapports |
| `severity` | `string` | L'une des valeurs : `critical`, `high`, `medium`, `low`, `info`, `notice`, `warning`, `error`, `unknown` |
| `field` | `string` | Quelle partie de la requête inspecter (voir Référence des champs) |
| `operator` | `string` | Comment faire correspondre la valeur (voir Référence des opérateurs) |
| `value` | `string` | Motif, seuil ou nom de fichier de liste de mots |
| `action` | `string` | Que faire quand la règle correspond (voir Référence des actions) |

#### Champs optionnels

| Champ | Type | Défaut | Description |
|-------|------|---------|-------------|
| `paranoia` | `integer` | `1` | Niveau de paranoïa 1-4 |
| `tags` | `string[]` | `[]` | Tags pour le filtrage et l'affichage dans le tableau de bord |
| `crs_id` | `integer` | -- | ID numérique OWASP CRS original |
| `reference` | `string` | -- | URL vers CVE, article OWASP ou justification |

### Référence des champs

La valeur `field` détermine quelle partie de la requête HTTP est inspectée :

| Champ | Inspecte |
|-------|----------|
| `path` | Chemin URI de la requête (sans chaîne de requête) |
| `query` | Chaîne de requête (tous les paramètres, décodés) |
| `body` | Corps de la requête (décodé) |
| `headers` | Tous les en-têtes de requête (paires nom : valeur) |
| `user_agent` | En-tête User-Agent uniquement |
| `cookies` | Cookies de la requête |
| `method` | Méthode HTTP (GET, POST, PUT, etc.) |
| `content_type` | En-tête Content-Type |
| `content_length` | Valeur Content-Length (pour comparaison numérique) |
| `path_length` | Longueur du chemin URI (pour comparaison numérique) |
| `query_arg_count` | Nombre de paramètres de requête (pour comparaison numérique) |
| `all` | Tous les champs ci-dessus combinés |

### Référence des opérateurs

La valeur `operator` détermine comment la `value` est comparée au champ inspecté :

| Opérateur | Description | Format de valeur |
|----------|-------------|--------------|
| `regex` | Expression régulière compatible PCRE | Motif regex |
| `contains` | Le champ contient la chaîne littérale | Chaîne littérale |
| `equals` | Le champ est exactement égal à la valeur (sensible à la casse) | Chaîne littérale |
| `not_in` | La valeur du champ N'EST PAS dans la liste | Liste séparée par des virgules |
| `gt` | La valeur du champ (numérique) est supérieure à | Chaîne de nombre |
| `lt` | La valeur du champ (numérique) est inférieure à | Chaîne de nombre |
| `ge` | La valeur du champ (numérique) est supérieure ou égale à | Chaîne de nombre |
| `le` | La valeur du champ (numérique) est inférieure ou égale à | Chaîne de nombre |
| `detect_sqli` | Détection d'injection SQL via libinjection | `"true"` ou `""` |
| `detect_xss` | Détection XSS via libinjection | `"true"` ou `""` |
| `pm_from_file` | Correspondance de phrase contre un fichier de liste de mots | Nom de fichier dans `owasp-crs/data/` |
| `pm` | Correspondance de phrase contre une liste en ligne | Phrases séparées par des virgules |

### Référence des actions

La valeur `action` détermine ce qui se passe quand une règle correspond :

| Action | Description |
|--------|-------------|
| `block` | Rejeter la requête avec une réponse 403 Forbidden |
| `log` | Autoriser la requête mais journaliser la correspondance (mode surveillance) |
| `allow` | Autoriser explicitement la requête (remplace les autres règles) |
| `deny` | Alias pour `block` |
| `redirect` | Rediriger la requête (configuration spécifique au moteur) |
| `drop` | Abandonner silencieusement la connexion |

::: tip
Commencez les nouvelles règles avec `action: log` pour surveiller les faux positifs avant de passer à `action: block`.
:::

### Convention de l'espace de noms des IDs

Les IDs de règles doivent suivre la convention de préfixe établie :

| Répertoire | Préfixe ID | Exemple |
|-----------|-----------|---------|
| `owasp-crs/` | `CRS-<nombre>` | `CRS-942100` |
| `modsecurity/` | `MODSEC-<CATÉGORIE>-<NNN>` | `MODSEC-IP-001` |
| `cve-patches/` | `CVE-<ANNÉE>-<COURT>-<NNN>` | `CVE-2021-LOG4J-001` |
| `custom/` | `CUSTOM-<CATÉGORIE>-<NNN>` | `CUSTOM-API-001` |

### Exemple complet

```yaml
version: "1.0"
description: "Application-specific access control rules"
source: "custom"
license: "Apache-2.0"

rules:
  - id: "CUSTOM-API-001"
    name: "Block access to internal admin API"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/internal/"
    action: "block"
    tags: ["custom", "access-control"]

  - id: "CUSTOM-BOT-001"
    name: "Log suspicious automated tool user-agents"
    category: "scanner"
    severity: "medium"
    paranoia: 2
    field: "user_agent"
    operator: "regex"
    value: "(?i)(masscan|zgrab|python-requests/|go-http-client)"
    action: "log"
    tags: ["custom", "bot", "scanner"]

  - id: "CUSTOM-RATE-001"
    name: "Block requests with excessive query parameters"
    category: "dos"
    severity: "medium"
    paranoia: 1
    field: "query_arg_count"
    operator: "gt"
    value: "50"
    action: "block"
    tags: ["custom", "dos"]
```

### Validation des règles

Validez vos fichiers de règles avant de les déployer :

```bash
# Valider toutes les règles
python rules/tools/validate.py rules/

# Valider un fichier spécifique
python rules/tools/validate.py rules/custom/myapp.yaml
```

Le validateur vérifie :
- Les champs requis sont présents
- Pas d'IDs de règles en double dans tous les fichiers
- Les valeurs de sévérité et d'action sont valides
- Les niveaux de paranoïa sont dans la plage 1-4
- Les expressions régulières se compilent correctement
- Les opérateurs numériques ne sont pas utilisés avec des valeurs de chaîne

### Étapes suivantes

- [Règles intégrées](#builtin-rules) -- Explorer les règles OWASP CRS et les correctifs CVE
- [Règles personnalisées](#custom-rules) -- Écrire vos propres règles étape par étape
- [Présentation du moteur de règles](/fr/waf/rules/) -- Comment le pipeline de détection traite les règles

---

## Règles intégrées {#builtin-rules}

WAF est livré avec 398 règles préconstruites dans trois catégories, plus 10+ vérificateurs de détection compilés dans le binaire. Ensemble, ils fournissent une couverture complète de l'OWASP Top 10 et des exploits CVE connus.

### OWASP Core Rule Set (310 règles)

Les règles OWASP CRS sont converties depuis l'[OWASP ModSecurity Core Rule Set v4](https://github.com/coreruleset/coreruleset) au format YAML natif de WAF. Elles couvrent les vecteurs d'attaque web les plus courants :

| Fichier | IDs CRS | Règles | Catégorie |
|------|---------|-------|----------|
| `sqli.yaml` | 942xxx | ~87 | Injection SQL |
| `xss.yaml` | 941xxx | ~41 | Cross-site scripting |
| `rce.yaml` | 932xxx | ~30 | Exécution de code à distance |
| `lfi.yaml` | 930xxx | ~20 | Inclusion de fichiers locaux |
| `rfi.yaml` | 931xxx | ~12 | Inclusion de fichiers distants |
| `php-injection.yaml` | 933xxx | ~18 | Injection PHP |
| `java-injection.yaml` | 944xxx | ~15 | Injection Java / Expression Language |
| `generic-attack.yaml` | 934xxx | ~12 | Node.js, SSI, fragmentation HTTP |
| `scanner-detection.yaml` | 913xxx | ~10 | Détection de UA de scanner de sécurité |
| `protocol-enforcement.yaml` | 920xxx | ~15 | Conformité au protocole HTTP |
| `protocol-attack.yaml` | 921xxx | ~10 | Contrebande de requêtes, injection CRLF |
| `multipart-attack.yaml` | 922xxx | ~8 | Contournement multipart |
| `method-enforcement.yaml` | 911xxx | ~5 | Liste blanche de méthodes HTTP |
| `session-fixation.yaml` | 943xxx | ~6 | Fixation de session |
| `web-shells.yaml` | 955xxx | ~8 | Détection de webshells |
| `response-*.yaml` | 950-956xxx | ~13 | Inspection des réponses |

#### Fichiers de données de listes de mots

Les règles OWASP CRS utilisent la correspondance de phrases (`pm_from_file`) contre plus de 20 fichiers de listes de mots stockés dans `rules/owasp-crs/data/` :

- `scanners-user-agents.data` -- Chaînes user-agent de scanners connus
- `lfi-os-files.data` -- Chemins de fichiers OS sensibles
- `sql-errors.data` -- Motifs de messages d'erreur de bases de données
- Et plus encore

### Règles communautaires ModSecurity (46 règles)

Règles artisanales pour les catégories de menaces non entièrement couvertes par l'OWASP CRS :

| Fichier | Règles | Catégorie |
|------|-------|----------|
| `ip-reputation.yaml` | ~15 | Détection d'IP bot/scanner/proxy |
| `dos-protection.yaml` | ~12 | DoS et motifs de requêtes anormaux |
| `data-leakage.yaml` | ~10 | Détection de fuites PII et d'informations d'identification |
| `response-checks.yaml` | ~9 | Inspection du corps de réponse |

### Correctifs virtuels CVE (39 règles)

Règles de détection ciblées pour les CVEs très médiatisées. Elles agissent comme des correctifs virtuels, bloquant les tentatives d'exploitation avant qu'elles n'atteignent les applications vulnérables :

| Fichier | CVE(s) | Description |
|------|--------|-------------|
| `2021-log4shell.yaml` | CVE-2021-44228, CVE-2021-45046 | RCE Apache Log4j via JNDI lookup |
| `2022-spring4shell.yaml` | CVE-2022-22965, CVE-2022-22963 | RCE Spring Framework |
| `2022-text4shell.yaml` | CVE-2022-42889 | RCE Apache Commons Text |
| `2023-moveit.yaml` | CVE-2023-34362, CVE-2023-36934 | Injection SQL MOVEit Transfer |
| `2024-xz-backdoor.yaml` | CVE-2024-3094 | Détection de backdoor XZ Utils |
| `2024-recent.yaml` | Divers | CVEs très médiatisées de 2024 |
| `2025-recent.yaml` | Divers | CVEs très médiatisées de 2025 |

::: tip
Les règles de correctifs CVE sont définies au niveau de paranoïa 1 par défaut, ce qui signifie qu'elles sont actives dans toutes les configurations. Elles ont des taux de faux positifs très faibles car elles ciblent des charges utiles d'exploitation spécifiques.
:::

### Vérificateurs de détection intégrés

En plus des règles YAML, WAF inclut des vérificateurs de détection compilés dans le binaire. Ils s'exécutent dans des phases dédiées du pipeline de détection :

| Phase | Vérificateur | Description |
|-------|---------|-------------|
| 1-4 | Liste blanche/noire IP | Filtrage IP basé sur CIDR |
| 5 | Limiteur de débit CC/DDoS | Limitation de débit par fenêtre glissante par IP |
| 6 | Détection de scanner | Empreintes de scanner de vulnérabilités (Nmap, Nikto, etc.) |
| 7 | Détection de bot | Bots malveillants, crawlers IA, navigateurs headless |
| 8 | Injection SQL | libinjection + motifs regex |
| 9 | XSS | libinjection + motifs regex |
| 10 | RCE / Injection de commandes | Motifs d'injection de commandes OS |
| 11 | Traversée de répertoire | Détection de traversée de chemin (`../`) |
| 14 | Données sensibles | Détection multi-motifs PII/informations d'identification Aho-Corasick |
| 15 | Anti-hotlinking | Validation basée sur Referer par hôte |
| 16 | CrowdSec | Décisions bouncer + inspection AppSec |

### Mise à jour des règles

Les règles peuvent être synchronisées depuis les sources en amont à l'aide des outils inclus :

```bash
# Vérifier les mises à jour
python rules/tools/sync.py --check

# Synchroniser OWASP CRS vers une version spécifique
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/ --tag v4.10.0

# Synchroniser vers la dernière version
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/

# Rechargement à chaud après mise à jour
prx-waf rules reload
```

### Statistiques des règles

Affichez les statistiques de règles actuelles via le CLI :

```bash
prx-waf rules stats
```

Exemple de sortie :

```
Rule Statistics
===============
  OWASP CRS:    310 rules (21 files)
  ModSecurity:   46 rules (4 files)
  CVE Patches:   39 rules (7 files)
  Custom:         3 rules (1 file)
  ─────────────────────────
  Total:        398 rules (33 files)

  Enabled:      395
  Disabled:       3
  Paranoia 1:   280
  Paranoia 2:    78
  Paranoia 3:    30
  Paranoia 4:    10
```

### Étapes suivantes

- [Règles personnalisées](#custom-rules) -- Écrire vos propres règles
- [Syntaxe YAML](#yaml-syntax) -- Référence complète du schéma de règles
- [Présentation du moteur de règles](/fr/waf/rules/) -- Comment le pipeline évalue les règles

---

## Règles personnalisées {#custom-rules}

WAF facilite l'écriture de règles de détection personnalisées adaptées à votre application spécifique. Les règles personnalisées sont écrites en YAML et placées dans le répertoire `rules/custom/`.

### Démarrer

1. Créez un nouveau fichier YAML dans `rules/custom/` :

```bash
cp rules/custom/example.yaml rules/custom/myapp.yaml
```

2. Modifiez le fichier en suivant le [schéma de règles YAML](#yaml-syntax).

3. Validez avant de déployer :

```bash
python rules/tools/validate.py rules/custom/myapp.yaml
```

4. Les règles sont rechargées à chaud automatiquement, ou déclenchez un rechargement manuel :

```bash
prx-waf rules reload
```

### Exemple : Bloquer l'accès aux chemins internes

Empêcher l'accès externe aux points de terminaison d'API internes :

```yaml
version: "1.0"
description: "Block access to internal paths"

rules:
  - id: "CUSTOM-ACCESS-001"
    name: "Block internal API endpoints"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/(internal|_debug|_profiler|actuator)/"
    action: "block"
    tags: ["custom", "access-control"]
```

### Exemple : Détecter les User-Agents suspects

Journaliser les requêtes d'outils automatisés pour la surveillance :

```yaml
  - id: "CUSTOM-BOT-001"
    name: "Log suspicious automated tool user-agents"
    category: "scanner"
    severity: "medium"
    paranoia: 2
    field: "user_agent"
    operator: "regex"
    value: "(?i)(masscan|zgrab|python-requests/|go-http-client|curl/)"
    action: "log"
    tags: ["custom", "bot", "scanner"]
```

### Exemple : Limitation de débit par paramètres de requête

Bloquer les requêtes avec un nombre excessif de paramètres de requête (courant dans les attaques DoS) :

```yaml
  - id: "CUSTOM-DOS-001"
    name: "Block excessive query parameters"
    category: "dos"
    severity: "medium"
    paranoia: 1
    field: "query_arg_count"
    operator: "gt"
    value: "50"
    action: "block"
    tags: ["custom", "dos"]
```

### Exemple : Bloquer des extensions de fichiers spécifiques

Empêcher l'accès aux fichiers de sauvegarde ou de configuration :

```yaml
  - id: "CUSTOM-FILE-001"
    name: "Block access to backup and config files"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)\\.(bak|backup|old|orig|sql|tar|gz|zip|7z|rar|conf|env|ini|log)$"
    action: "block"
    tags: ["custom", "access-control", "file-extension"]
```

### Exemple : Détecter le credential stuffing

Détecter les tentatives de connexion rapides (utile avec le limiteur de débit intégré) :

```yaml
  - id: "CUSTOM-AUTH-001"
    name: "Log login endpoint access for monitoring"
    category: "access-control"
    severity: "low"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/(api/)?(login|signin|authenticate|auth/token)"
    action: "log"
    tags: ["custom", "authentication", "monitoring"]
```

### Exemple : Correctif virtuel CVE

Créez un correctif virtuel rapide pour une vulnérabilité spécifique :

```yaml
  - id: "CUSTOM-CVE-001"
    name: "Virtual patch for MyApp RCE (CVE-2026-XXXXX)"
    category: "rce"
    severity: "critical"
    paranoia: 1
    field: "body"
    operator: "regex"
    value: "(?i)\\$\\{jndi:(ldap|rmi|dns)://[^}]+\\}"
    action: "block"
    tags: ["custom", "cve", "rce"]
    reference: "https://nvd.nist.gov/vuln/detail/CVE-2026-XXXXX"
```

### Utiliser les scripts Rhai pour une logique complexe

Pour les règles qui nécessitent plus qu'une simple correspondance de motifs, WAF prend en charge les scripts Rhai en Phase 12 :

```rhai
// rules/custom/scripts/geo-block.rhai
// Block requests from specific countries during maintenance
fn check(ctx) {
    let path = ctx.path;
    let country = ctx.geo_country;

    if path.starts_with("/maintenance") && country != "US" {
        return block("Maintenance mode: US-only access");
    }

    allow()
}
```

::: info
Les scripts Rhai s'exécutent dans un environnement sandboxé. Ils ne peuvent pas accéder au système de fichiers, au réseau ou à toute ressource système en dehors du contexte de requête.
:::

### Meilleures pratiques

1. **Commencez avec `action: log`** -- Surveillez avant de bloquer pour détecter les faux positifs tôt.

2. **Utilisez des ancres regex spécifiques** -- Utilisez `^` et `$` pour éviter les correspondances partielles qui causent des faux positifs.

3. **Définissez des niveaux de paranoïa appropriés** -- Si une règle peut correspondre à un trafic légitime, définissez la paranoïa à 2 ou 3 plutôt que de bloquer au niveau 1.

4. **Utilisez des groupes non-capturants** -- Utilisez `(?:...)` au lieu de `(...)` pour la clarté et les performances.

5. **Ajoutez des tags descriptifs** -- Les tags apparaissent dans l'interface d'administration et aident au filtrage des événements de sécurité.

6. **Incluez des références** -- Ajoutez une URL `reference` pointant vers le CVE pertinent, l'article OWASP ou la documentation interne.

7. **Testez votre regex** -- Validez les motifs regex avant de déployer :

```bash
python3 -c "import re; re.compile('your_pattern')"
```

8. **Validez avant de déployer** -- Exécutez toujours le validateur :

```bash
python rules/tools/validate.py rules/custom/
```

### Importer via CLI

Vous pouvez également importer des règles depuis des fichiers ou des URLs en utilisant le CLI :

```bash
# Importer depuis un fichier local
prx-waf rules import /path/to/rules.yaml

# Importer depuis une URL
prx-waf rules import https://example.com/rules/custom.yaml

# Valider un fichier de règles
prx-waf rules validate /path/to/rules.yaml
```

### Importer des règles ModSecurity

Convertir les règles ModSecurity `.conf` existantes au format YAML WAF :

```bash
python rules/tools/modsec2yaml.py input.conf output.yaml
```

::: warning
Le convertisseur ModSecurity prend en charge un sous-ensemble de base des directives SecRule (ARGS, REQUEST_HEADERS, REQUEST_URI, REQUEST_BODY). Les règles ModSecurity complexes avec chaînage ou scripts Lua ne sont pas prises en charge et doivent être réécrites manuellement.
:::

### Étapes suivantes

- [Syntaxe YAML](#yaml-syntax) -- Référence complète du schéma de règles
- [Règles intégrées](#builtin-rules) -- Examiner les règles existantes avant d'en écrire de nouvelles
- [Présentation du moteur de règles](/fr/waf/rules/) -- Comprendre comment les règles sont évaluées dans le pipeline
