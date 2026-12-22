---
title: Référence des commandes CLI
description: "Référence complète des 27 sous-commandes CLI sd, organisées par catégorie, avec les options globales et des exemples d'utilisation rapide."
---
# Référence des commandes CLI

L'interface en ligne de commande `sd` fournit 27 sous-commandes organisées en 10 catégories. Cette page sert d'index de référence rapide. Chaque commande renvoie à sa page de documentation détaillée lorsqu'elle est disponible.

## Options globales

Ces indicateurs peuvent être passés à n'importe quelle sous-commande :

| Indicateur | Défaut | Description |
|------------|--------|-------------|
| `--log-level <LEVEL>` | `warn` | Verbosité des journaux : `trace`, `debug`, `info`, `warn`, `error` |
| `--data-dir <PATH>` | `~/.sd` | Répertoire de données de base pour les signatures, la quarantaine, la config et les plugins |
| `--help` | -- | Afficher l'aide pour toute commande ou sous-commande |
| `--version` | -- | Afficher la version du moteur |

```bash
# Activer la journalisation de débogage
sd --log-level debug scan /tmp

# Utiliser un répertoire de données personnalisé
sd --data-dir /opt/sd scan /home
```

## Analyse

Commandes pour l'analyse à la demande de fichiers et du système.

| Commande | Description |
|----------|-------------|
| `sd scan <PATH>` | Analyser un fichier ou un répertoire à la recherche de menaces |
| `sd scan-memory` | Analyser la mémoire des processus en cours (Linux uniquement, nécessite root) |
| `sd scan-usb [DEVICE]` | Analyser les périphériques USB/amovibles |
| `sd check-rootkit` | Vérifier les indicateurs de rootkit (Linux uniquement) |

```bash
# Analyser un répertoire récursivement avec mise en quarantaine automatique
sd scan /home --auto-quarantine

# Analyser avec sortie JSON pour l'automatisation
sd scan /tmp --json

# Analyser avec 4 threads et rapport HTML
sd scan /var --threads 4 --report /tmp/report.html

# Exclure des motifs
sd scan /home --exclude "*.log" --exclude "/home/user/.cache"

# Analyser et remédier automatiquement (tuer le processus, mettre en quarantaine, nettoyer la persistance)
sd scan /tmp --remediate

# Analyser la mémoire des processus
sudo sd scan-memory
sudo sd scan-memory --pid 1234

# Analyser les périphériques USB
sd scan-usb
sd scan-usb /dev/sdb1 --auto-quarantine

# Vérifier les rootkits
sudo sd check-rootkit
sudo sd check-rootkit --json
```

## Surveillance en temps réel

Commandes pour la surveillance continue du système de fichiers et le fonctionnement du démon en arrière-plan.

| Commande | Description |
|----------|-------------|
| `sd monitor <PATHS...>` | Démarrer la surveillance du système de fichiers en temps réel |
| `sd daemon [PATHS...]` | Exécuter comme démon en arrière-plan avec surveillance et mises à jour automatiques |

```bash
# Surveiller /home et /tmp pour les changements
sd monitor /home /tmp

# Surveiller avec mode blocage (fanotify, nécessite root)
sudo sd monitor /home --block

# Exécuter comme démon avec les chemins par défaut (/home, /tmp)
sd daemon

# Démon avec intervalle de mise à jour personnalisé (toutes les 2 heures)
sd daemon /home /tmp /var --update-hours 2
```

## Gestion de la quarantaine

Commandes pour gérer le coffre-fort de quarantaine chiffré AES-256-GCM.

| Commande | Description |
|----------|-------------|
| `sd quarantine list` | Lister tous les fichiers en quarantaine |
| `sd quarantine restore <ID>` | Restaurer un fichier en quarantaine à son emplacement d'origine |
| `sd quarantine delete <ID>` | Supprimer définitivement un fichier en quarantaine |
| `sd quarantine delete-all` | Supprimer définitivement tous les fichiers en quarantaine |
| `sd quarantine stats` | Afficher les statistiques du coffre-fort de quarantaine |

```bash
# Lister les fichiers en quarantaine
sd quarantine list

# Restaurer un fichier (utiliser les 8 premiers caractères de l'ID)
sd quarantine restore a1b2c3d4

# Restaurer vers un chemin alternatif
sd quarantine restore a1b2c3d4 --to /tmp/recovered/

# Supprimer une entrée spécifique
sd quarantine delete a1b2c3d4

# Supprimer toutes les entrées (avec invite de confirmation)
sd quarantine delete-all

# Supprimer toutes les entrées sans confirmation
sd quarantine delete-all --yes

# Voir les statistiques de quarantaine
sd quarantine stats
```

## Gestion des signatures

Commandes pour mettre à jour et importer des signatures de menaces.

| Commande | Description |
|----------|-------------|
| `sd update` | Vérifier et appliquer les mises à jour de la base de données de signatures |
| `sd import <FILE>` | Importer des signatures de hachage depuis un fichier de liste de blocage |
| `sd import-clamav <FILES...>` | Importer des fichiers de signatures ClamAV (.cvd, .hdb, .hsb) |
| `sd info` | Afficher la version du moteur, l'état des signatures et les informations système |

```bash
# Mettre à jour les signatures
sd update

# Vérifier les mises à jour sans télécharger
sd update --check-only

# Forcer le re-téléchargement
sd update --force

# Importer un fichier de hachages personnalisé
sd import /path/to/hashes.txt

# Importer des signatures ClamAV
sd import-clamav main.cvd daily.cvd

# Afficher les informations du moteur
sd info
```

## Configuration

Commandes pour gérer la configuration du moteur et la politique de remédiation.

| Commande | Description |
|----------|-------------|
| `sd config show` | Afficher la configuration actuelle |
| `sd config set <KEY> <VALUE>` | Définir une valeur de configuration |
| `sd config reset` | Réinitialiser la configuration aux valeurs par défaut |
| `sd policy show` | Afficher la politique de remédiation |
| `sd policy set <KEY> <VALUE>` | Définir une valeur de politique de remédiation |
| `sd policy reset` | Réinitialiser la politique de remédiation aux valeurs par défaut |

```bash
# Afficher la configuration
sd config show

# Définir les threads d'analyse
sd config set scan.threads 8

# Réinitialiser aux valeurs par défaut
sd config reset

# Afficher la politique de remédiation
sd policy show
```

Consultez [Présentation de la configuration](/fr/sd/configuration/) et [Référence de configuration](/fr/sd/configuration/#reference) pour les détails.

## Analyses planifiées

Commandes pour gérer les analyses planifiées récurrentes via les minuteries systemd ou cron.

| Commande | Description |
|----------|-------------|
| `sd schedule add <PATH>` | Enregistrer une analyse planifiée récurrente |
| `sd schedule remove` | Supprimer l'analyse planifiée |
| `sd schedule status` | Afficher l'état de planification actuel |

```bash
# Planifier une analyse hebdomadaire de /home
sd schedule add /home --frequency weekly

# Planifier une analyse quotidienne
sd schedule add /var --frequency daily

# Fréquences disponibles : hourly, 4h, 12h, daily, weekly
sd schedule add /tmp --frequency 4h

# Supprimer le calendrier
sd schedule remove

# Vérifier l'état du calendrier
sd schedule status
```

## Alertes et webhooks

Commandes pour configurer les notifications d'alerte via des webhooks et des e-mails.

| Commande | Description |
|----------|-------------|
| `sd webhook list` | Lister les points de terminaison webhook configurés |
| `sd webhook add <NAME> <URL>` | Ajouter un point de terminaison webhook |
| `sd webhook remove <NAME>` | Supprimer un point de terminaison webhook |
| `sd webhook test` | Envoyer une alerte de test à tous les webhooks |
| `sd email-alert configure` | Configurer les alertes e-mail SMTP |
| `sd email-alert test` | Envoyer un e-mail d'alerte de test |
| `sd email-alert send <NAME> <LEVEL> <PATH>` | Envoyer un e-mail d'alerte personnalisé |

```bash
# Ajouter un webhook Slack
sd webhook add my-slack https://hooks.slack.com/services/... --format slack

# Ajouter un webhook Discord
sd webhook add my-discord https://discord.com/api/webhooks/... --format discord

# Ajouter un webhook générique
sd webhook add my-webhook https://example.com/webhook

# Lister tous les webhooks
sd webhook list

# Tester tous les webhooks
sd webhook test

# Configurer les alertes e-mail
sd email-alert configure

# Tester les alertes e-mail
sd email-alert test
```

## Protection réseau

Commandes pour le blocage des publicités et des domaines malveillants au niveau DNS.

| Commande | Description |
|----------|-------------|
| `sd adblock enable` | Activer la protection adblock via le fichier hosts |
| `sd adblock disable` | Désactiver la protection adblock |
| `sd adblock sync` | Re-télécharger toutes les listes de filtres |
| `sd adblock stats` | Afficher les statistiques du moteur adblock |
| `sd adblock check <URL>` | Vérifier si une URL/domaine est bloqué |
| `sd adblock log` | Afficher les entrées bloquées récentes |
| `sd adblock add <NAME> <URL>` | Ajouter une liste de filtres personnalisée |
| `sd adblock remove <NAME>` | Supprimer une liste de filtres |
| `sd dns-proxy` | Démarrer le proxy DNS local avec filtrage |

```bash
# Activer adblock
sudo sd adblock enable

# Démarrer le proxy DNS
sudo sd dns-proxy --listen 127.0.0.1:53 --upstream 1.1.1.1:53
```

Consultez [Adblock](/fr/sd/network/#adblock) et [Proxy DNS](/fr/sd/network/#dns-proxy) pour les détails.

## Rapports

| Commande | Description |
|----------|-------------|
| `sd report <OUTPUT>` | Générer un rapport HTML à partir des résultats d'analyse JSON |

```bash
# Analyser avec sortie JSON, puis générer un rapport HTML
sd scan /home --json > results.json
sd report report.html --input results.json

# Ou utiliser l'indicateur --report directement
sd scan /home --report /tmp/scan-report.html
```

## Système

Commandes pour la maintenance du moteur, l'intégration et la mise à jour automatique.

| Commande | Description |
|----------|-------------|
| `sd status` | Afficher l'état du démon (en cours/arrêté, PID, menaces bloquées) |
| `sd install-integration` | Installer l'intégration de scan par clic droit du gestionnaire de fichiers |
| `sd self-update` | Vérifier et appliquer les mises à jour du binaire du moteur |

```bash
# Vérifier l'état du démon
sd status

# Installer l'intégration de bureau
sd install-integration

# Vérifier les mises à jour du moteur
sd self-update --check-only

# Appliquer la mise à jour du moteur
sd self-update
```

## Communauté

Commandes pour le partage de renseignements sur les menaces communautaires.

| Commande | Description |
|----------|-------------|
| `sd community status` | Afficher la configuration de partage communautaire |
| `sd community enroll` | Inscrire cette machine auprès de l'API communautaire |
| `sd community disable` | Désactiver le partage communautaire |

```bash
# Vérifier l'état d'inscription
sd community status

# S'inscrire au partage communautaire
sd community enroll

# Désactiver le partage (conserve les identifiants)
sd community disable
```

## Étapes suivantes

- Commencez par le [Guide de démarrage rapide](/fr/sd/getting-started/installation#quickstart) pour analyser en 5 minutes
- Explorez la [Configuration](/fr/sd/configuration/) pour personnaliser le comportement du moteur
- Configurez la [Surveillance en temps réel](../realtime/) pour une protection continue
- Apprenez-en plus sur le [Moteur de détection](/fr/sd/detection/) et son pipeline

---

## Développement de plugins WASM {#plugins}

SD inclut un système de plugins propulsé par [Wasmtime](https://wasmtime.dev/) qui vous permet d'étendre le moteur de détection avec des scanners personnalisés écrits dans n'importe quel langage qui compile en WebAssembly (Rust, Go, C, AssemblyScript, etc.). Les plugins s'exécutent dans un environnement WASM sandboxé avec des limites de ressources configurables.

### Architecture

```
~/.sd/plugins/
  my-scanner/
    plugin.json          # Manifeste du plugin
    my_scanner.wasm      # Module WASM compilé
  another-plugin/
    plugin.json
    another_plugin.wasm
```

Lorsque le moteur d'analyse démarre, le `PluginRegistry` parcourt le répertoire des plugins, charge chaque sous-répertoire contenant un `plugin.json`, compile le module WASM et appelle l'export `on_load` du plugin. Lors d'une analyse, chaque plugin dont les `file_types` et `platforms` correspondent au fichier actuel est invoqué en séquence.

#### Flux d'exécution

1. **Découverte** -- `PluginRegistry` trouve les fichiers `plugin.json` dans `~/.sd/plugins/`
2. **Compilation** -- Wasmtime compile le module `.wasm` avec la mesure de carburant et les limites mémoire
3. **Initialisation** -- `on_load()` est appelé ; `plugin_name()` et `plugin_version()` sont lus
4. **Analyse** -- Pour chaque fichier, `scan(ptr, len) -> score` est appelé avec les données du fichier
5. **Rapport** -- Les plugins appellent `report_finding()` pour enregistrer des menaces, ou retournent un score non nul

### Manifeste du plugin (`plugin.json`)

Chaque répertoire de plugin doit contenir un `plugin.json` qui décrit le plugin et ses contraintes de sandbox :

```json
{
  "name": "Example Scanner",
  "version": "0.1.0",
  "author": "sd",
  "description": "Example plugin that detects MALICIOUS_MARKER string",
  "wasm_file": "example_plugin.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
```

#### Champs du manifeste

| Champ | Type | Requis | Description |
|-------|------|----------|-------------|
| `name` | `string` | Oui | Nom lisible par l'humain du plugin |
| `version` | `string` | Oui | Version sémantique du plugin |
| `author` | `string` | Oui | Auteur ou organisation du plugin |
| `description` | `string` | Oui | Brève description de ce que le plugin détecte |
| `wasm_file` | `string` | Oui | Nom du fichier du module WASM compilé (relatif au répertoire du plugin) |
| `platforms` | `string[]` | Oui | Plateformes cibles : `"linux"`, `"macos"`, `"windows"`, ou `"all"` |
| `file_types` | `string[]` | Oui | Types de fichiers à inspecter : `"pe"`, `"elf"`, `"macho"`, `"pdf"`, ou `"all"` |
| `min_engine_version` | `string` | Oui | Version minimale du moteur SD requise |
| `permissions.network` | `boolean` | Non | Si le plugin peut accéder au réseau (défaut : `false`) |
| `permissions.filesystem` | `boolean` | Non | Si le plugin peut accéder au système de fichiers hôte via WASI (défaut : `false`) |
| `permissions.max_memory_mb` | `integer` | Non | Mémoire linéaire maximale en MiO (défaut : `64`) |
| `permissions.max_exec_ms` | `integer` | Non | Temps d'exécution maximum en ms (défaut : `5000`) |

### Exports WASM requis

Votre module WASM doit exporter les fonctions suivantes :

#### `scan(ptr: i32, len: i32) -> i32`

Le point d'entrée principal d'analyse. Reçoit un pointeur et une longueur vers les données du fichier dans la mémoire invitée. Retourne un score de menace de 0 à 100 :

- `0` = sain
- `1-29` = informatif
- `30-59` = suspect
- `60-100` = malveillant

#### `memory`

Le module doit exporter sa mémoire linéaire sous le nom `memory` pour que l'hôte puisse écrire les données de fichier et lire les résultats.

### Exports WASM optionnels

| Export | Signature | Description |
|--------|-----------|-------------|
| `on_load() -> i32` | `() -> i32` | Appelé une fois après la compilation. Retourner `0` pour succès. |
| `plugin_name(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | Écrire le nom du plugin dans le tampon. Retourner la longueur réelle. |
| `plugin_version(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | Écrire la version du plugin dans le tampon. Retourner la longueur réelle. |
| `alloc(size: i32) -> i32` | `(i32) -> i32` | Allouer `size` octets de mémoire invitée. Retourner le pointeur. |

### Fonctions hôtes disponibles pour les plugins

L'hôte fournit ces fonctions dans l'espace de noms `"env"` :

#### `report_finding(name_ptr, name_len, score, detail_ptr, detail_len)`

Signaler une découverte de menace. Peut être appelé plusieurs fois lors d'une seule analyse.

- `name_ptr` / `name_len` -- pointeur et longueur de la chaîne du nom de la menace (ex. `"Trojan.Marker"`)
- `score` -- score de menace (0-100, écrêté)
- `detail_ptr` / `detail_len` -- pointeur et longueur d'une chaîne de détails

#### `log_message(level, msg_ptr, msg_len)`

Écrire un message de journal dans le système de traçage du moteur.

- `level` -- `0`=trace, `1`=debug, `2`=info, `3`=warn, `4`=error
- `msg_ptr` / `msg_len` -- pointeur et longueur de la chaîne du message

#### `get_file_path(buf_ptr, buf_len) -> actual_len`

Lire le chemin du fichier en cours d'analyse dans un tampon invité.

#### `get_file_type(buf_ptr, buf_len) -> actual_len`

Lire le type de fichier détecté (ex. `"pe"`, `"elf"`, `"pdf"`) dans un tampon invité.

### Structure PluginFinding

Lorsqu'un plugin signale une découverte (soit via `report_finding()` soit en retournant un score non nul), le moteur crée un `PluginFinding` :

```rust
pub struct PluginFinding {
    pub plugin_name: String,   // Name of the plugin
    pub threat_name: String,   // e.g. "Trojan.Marker"
    pub score: u32,            // 0-100
    pub detail: String,        // Free-form detail string
}
```

Si le plugin retourne un score non nul mais n'appelle pas `report_finding()`, le moteur synthétise automatiquement une découverte :

```
threat_name: "Plugin.<plugin_name>"
detail: "Plugin '<name>' returned threat score <score>"
```

### Flux de développement

#### 1. Créer le répertoire du plugin

```bash
mkdir -p ~/.sd/plugins/my-scanner
```

#### 2. Écrire le manifeste

```bash
cat > ~/.sd/plugins/my-scanner/plugin.json << 'EOF'
{
  "name": "My Custom Scanner",
  "version": "0.1.0",
  "author": "your-name",
  "description": "Detects custom threat patterns",
  "wasm_file": "my_scanner.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
EOF
```

#### 3. Écrire le plugin (exemple Rust)

Créer un nouveau projet de bibliothèque Rust :

```bash
cargo new --lib my-scanner
cd my-scanner
```

Ajouter dans `Cargo.toml` :

```toml
[lib]
crate-type = ["cdylib"]

[profile.release]
opt-level = "s"
lto = true
```

Écrire `src/lib.rs` :

```rust
// Host function imports
extern "C" {
    fn report_finding(
        name_ptr: *const u8, name_len: u32,
        score: u32,
        detail_ptr: *const u8, detail_len: u32,
    );
    fn log_message(level: u32, msg_ptr: *const u8, msg_len: u32);
}

#[no_mangle]
pub extern "C" fn on_load() -> i32 {
    let msg = b"My Custom Scanner loaded";
    unsafe { log_message(2, msg.as_ptr(), msg.len() as u32) };
    0 // success
}

#[no_mangle]
pub extern "C" fn scan(ptr: *const u8, len: u32) -> i32 {
    let data = unsafe { core::slice::from_raw_parts(ptr, len as usize) };

    // Example: look for a known malicious marker
    let marker = b"MALICIOUS_MARKER";
    if data.windows(marker.len()).any(|w| w == marker) {
        let name = b"Custom.MaliciousMarker";
        let detail = b"Found MALICIOUS_MARKER string in file data";
        unsafe {
            report_finding(
                name.as_ptr(), name.len() as u32,
                85,
                detail.as_ptr(), detail.len() as u32,
            );
        }
        return 85;
    }

    0 // clean
}
```

#### 4. Compiler en WASM

```bash
rustup target add wasm32-wasip1
cargo build --release --target wasm32-wasip1
cp target/wasm32-wasip1/release/my_scanner.wasm ~/.sd/plugins/my-scanner/
```

#### 5. Tester le plugin

```bash
# Créer un fichier de test avec le marqueur
echo "MALICIOUS_MARKER" > /tmp/test-marker.txt

# Analyser avec la journalisation de débogage pour voir l'activité du plugin
sd --log-level debug scan /tmp/test-marker.txt
```

::: tip
Utilisez `--log-level debug` pour voir les messages détaillés de chargement et d'exécution des plugins, y compris la consommation de carburant et l'utilisation mémoire.
:::

### Sécurité du sandbox

Les plugins s'exécutent dans un sandbox Wasmtime avec les contraintes suivantes :

| Contrainte | Application |
|-----------|-------------|
| **Limite mémoire** | `max_memory_mb` dans le manifeste ; Wasmtime applique la limite de mémoire linéaire |
| **Limite CPU** | `max_exec_ms` converti en unités de carburant ; l'exécution est arrêtée quand le carburant est épuisé |
| **Réseau** | Désactivé par défaut ; nécessite `permissions.network: true` |
| **Système de fichiers** | Désactivé par défaut ; nécessite `permissions.filesystem: true` (pré-ouvertures WASI) |
| **Vérification de plateforme** | Les plugins avec des `platforms` non correspondantes sont ignorés au chargement |
| **Filtre de type de fichier** | Les plugins avec des `file_types` non correspondants sont ignorés par fichier |

::: warning
Même avec `network: true` ou `filesystem: true`, le sandbox WASI restreint l'accès à des répertoires et points de terminaison spécifiques. Ces permissions sont une déclaration d'intention, pas des autorisations d'accès générales.
:::

### Rechargement à chaud

Déposez un nouveau répertoire de plugin dans `~/.sd/plugins/` et le registre le récupérera à la prochaine analyse. Pour le démon, déclenchez un rechargement en appelant `sd update` ou en redémarrant le démon.

### Étapes suivantes

- Consultez le [plugin exemple](https://github.com/sylvode/sd/tree/main/crates/plugins/examples/example-plugin) dans le dépôt
- Apprenez le [moteur de détection](/fr/sd/detection/) pour comprendre comment les découvertes des plugins sont agrégées
- Consultez la [Référence CLI](/fr/sd/cli/) pour toutes les commandes disponibles

---

## Application de bureau (GUI) {#gui}

SD inclut une application de bureau multiplateforme construite avec **Tauri 2** (backend Rust) et **Vue 3** (frontend TypeScript). L'interface graphique fournit une interface visuelle à toutes les fonctionnalités principales du moteur sans nécessiter la ligne de commande.

### Architecture

```
+----------------------------------------------+
|              SD Desktop App               |
|                                               |
|   Vue 3 Frontend          Tauri 2 Backend     |
|   (Vite + TypeScript)     (Rust + IPC)        |
|                                               |
|   +------------------+   +-----------------+  |
|   | Dashboard        |<->| scan_path()     |  |
|   | File Scanner     |   | scan_directory()|  |
|   | Quarantine Mgmt  |   | get_config()    |  |
|   | Config Editor    |   | save_config()   |  |
|   | Signature Update |   | update_sigs()   |  |
|   | Alert History    |   | get_alerts()    |  |
|   | Adblock Panel    |   | adblock_*()     |  |
|   | Monitor Control  |   | start/stop()    |  |
|   +------------------+   +-----------------+  |
|                                               |
|   Icône de la barre système (32x32)           |
+----------------------------------------------+
```

Le backend Tauri expose 18 commandes IPC que le frontend Vue appelle pour interagir avec le moteur d'analyse, le coffre-fort de quarantaine, la base de données de signatures et le moteur de filtres adblock. Tout le travail lourd (analyse, correspondance YARA, recherches de hachages) s'exécute en Rust ; le frontend ne gère que l'affichage.

### Fonctionnalités

#### Tableau de bord en temps réel

Le tableau de bord affiche l'état de sécurité en un coup d'œil :

- **Nombre total d'analyses** effectuées
- **Nombre de menaces trouvées**
- **Nombre de fichiers mis en quarantaine**
- **Heure de la dernière analyse**
- **État de la surveillance** (actif/inactif)
- **Graphique d'historique d'analyse** (7 derniers jours)
- **Liste des menaces récentes** avec chemins, noms des menaces et niveaux de sévérité

<!-- Screenshot placeholder: dashboard.png -->

#### Analyse par glisser-déposer

Déposez des fichiers ou des dossiers sur la fenêtre de l'application pour démarrer immédiatement une analyse. Les résultats apparaissent dans un tableau triable avec des colonnes pour le chemin, le niveau de menace, le type de détection, le nom de la menace et l'heure d'analyse.

<!-- Screenshot placeholder: scan-results.png -->

#### Gestion de la quarantaine

Affichez, restaurez et supprimez les fichiers mis en quarantaine via une interface visuelle :

- Tableau triable avec ID, chemin original, nom de la menace, date et taille du fichier
- Restauration en un clic à l'emplacement d'origine
- Suppression permanente en un clic
- Statistiques du coffre-fort (nombre total de fichiers, taille totale, entrée la plus ancienne/récente)

#### Éditeur de configuration

Modifiez tous les paramètres du moteur via une interface basée sur des formulaires. Les modifications sont écrites dans `~/.sd/config.json` et prennent effet à la prochaine analyse.

#### Mises à jour des signatures

Déclenchez les mises à jour de la base de données de signatures depuis l'interface graphique. Le backend télécharge le dernier manifeste, vérifie l'intégrité SHA-256 et installe la mise à jour. Le moteur est automatiquement réinitialisé avec les nouvelles signatures.

#### Panneau adblock

Gérez le blocage des publicités et des domaines malveillants :

- Activer/désactiver la protection adblock
- Synchroniser les listes de filtres
- Vérifier des domaines individuels
- Afficher le journal de blocage (50 dernières entrées)
- Afficher la configuration des listes et les statistiques

#### Barre système

SD réside dans la barre système avec une icône persistante, offrant un accès rapide à :

- Ouvrir la fenêtre principale
- Démarrer/arrêter la surveillance en temps réel
- Vérifier l'état du démon
- Déclencher une analyse rapide
- Quitter l'application

::: tip
L'icône de la barre système est configurée à 32x32 pixels. Sur les écrans haute résolution (HiDPI), Tauri utilise automatiquement la variante `128x128@2x.png`.
:::

### Compiler depuis les sources

#### Prérequis

- **Rust** 1.85.0 ou ultérieur
- **Node.js** 18+ avec npm
- **Dépendances système** (Linux) :

```bash
# Debian/Ubuntu
sudo apt install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf

# Fedora
sudo dnf install -y webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel
```

#### Mode développement

Exécutez le serveur de développement frontend et le backend Tauri ensemble avec le rechargement à chaud :

```bash
cd gui
npm install
npm run tauri dev
```

Cela démarre :
- Le serveur de développement Vite à `http://localhost:1420`
- Le backend Tauri qui charge l'URL de développement

#### Build de production

Compilez le bundle d'application distribuable :

```bash
cd gui
npm install
npm run tauri build
```

La sortie de build varie selon la plateforme :

| Plateforme | Sortie |
|----------|--------|
| Linux | `.deb`, `.AppImage`, `.rpm` dans `src-tauri/target/release/bundle/` |
| macOS | `.dmg`, `.app` dans `src-tauri/target/release/bundle/` |
| Windows | `.msi`, `.exe` dans `src-tauri\target\release\bundle\` |

### Configuration de l'application

L'application Tauri est configurée via `gui/src-tauri/tauri.conf.json` :

```json
{
  "productName": "SD",
  "version": "0.1.0",
  "identifier": "com.prxsd.app",
  "app": {
    "windows": [
      {
        "title": "SD Antivirus",
        "width": 1200,
        "height": 800,
        "minWidth": 900,
        "minHeight": 600,
        "center": true,
        "resizable": true
      }
    ],
    "trayIcon": {
      "id": "main-tray",
      "iconPath": "icons/32x32.png",
      "tooltip": "SD Antivirus"
    }
  }
}
```

### Commandes IPC

Le backend expose ces commandes Tauri au frontend :

| Commande | Description |
|---------|-------------|
| `scan_path` | Analyser un fichier ou répertoire, retourner les résultats |
| `scan_directory` | Analyser un répertoire de manière récursive |
| `start_monitor` | Valider et démarrer la surveillance en temps réel |
| `stop_monitor` | Arrêter le démon de surveillance |
| `get_quarantine_list` | Lister toutes les entrées en quarantaine |
| `restore_quarantine` | Restaurer un fichier en quarantaine par ID |
| `delete_quarantine` | Supprimer une entrée de quarantaine par ID |
| `get_config` | Lire la configuration d'analyse actuelle |
| `save_config` | Écrire la configuration d'analyse sur le disque |
| `get_engine_info` | Obtenir la version du moteur, le nombre de signatures, les règles YARA |
| `update_signatures` | Télécharger et installer les dernières signatures |
| `get_alert_history` | Lire l'historique des alertes depuis les journaux d'audit |
| `get_dashboard_stats` | Agréger les statistiques du tableau de bord |
| `get_adblock_stats` | Obtenir l'état d'adblock et le nombre de règles |
| `adblock_enable` | Activer le blocage publicitaire via le fichier hosts |
| `adblock_disable` | Désactiver le blocage publicitaire via le fichier hosts |
| `adblock_sync` | Re-télécharger les listes de filtres |
| `adblock_check` | Vérifier si un domaine est bloqué |
| `get_adblock_log` | Lire les entrées récentes du journal de blocage |

### Répertoire de données

L'interface graphique utilise le même répertoire de données `~/.sd/` que la CLI. Les modifications de configuration effectuées dans l'interface graphique sont visibles par les commandes `sd` et vice versa.

::: warning
L'interface graphique et la CLI partagent le même état du moteur d'analyse. Si le démon est en cours d'exécution via `sd daemon`, le bouton "Démarrer la surveillance" de l'interface graphique valide l'état de préparation mais la surveillance réelle est gérée par le processus démon. Évitez d'exécuter simultanément le scanner de l'interface graphique et le scanner démon sur les mêmes fichiers.
:::

### Stack technologique

| Composant | Technologie |
|-----------|-----------|
| Backend | Tauri 2, Rust |
| Frontend | Vue 3, TypeScript, Vite 6 |
| IPC | Protocole de commande Tauri |
| Barre système | Plugin de barre système Tauri |
| Bundler | Bundler Tauri (deb/AppImage/dmg/msi) |
| Liaisons API | `@tauri-apps/api` v2 |

### Étapes suivantes

- Installez SD en suivant le [Guide d'installation](/fr/sd/getting-started/installation)
- Apprenez à utiliser la [CLI](/fr/sd/cli/) pour les scripts et l'automatisation
- Configurez le moteur via la [Référence de configuration](/fr/sd/configuration/#reference)
- Étendez la détection avec les [Plugins WASM](#plugins)
