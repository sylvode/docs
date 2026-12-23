---
title: Backends de stockage
description: "Présentation des backends de stockage Memory, incluant le stockage basé sur fichier JSON, SQLite avec extensions vectorielles et LanceDB optionnel."
---
# Backends de stockage

Memory prend en charge plusieurs backends de stockage pour persister les mémoires et leurs embeddings vectoriels. Le crate `prx-memory-storage` fournit une interface unifiée que tous les backends implémentent.

## Backends disponibles

| Backend | Valeur de config | Support vectoriel | Persistance | Idéal pour |
|---------|-------------|----------------|-------------|----------|
| JSON | `json` | Intégré dans les entrées | Basé sur fichier | Développement, petits ensembles de données |
| SQLite | `sqlite` | Colonnes vectorielles intégrées | Basé sur fichier | Production, ensembles de données moyens |
| LanceDB | `lancedb` | Index vectoriel natif | Basé sur répertoire | Grands ensembles de données, recherche ANN rapide |

::: tip Backend par défaut
Le backend par défaut est JSON (`PRX_MEMORY_BACKEND=json`), qui ne nécessite aucune configuration supplémentaire. Pour les déploiements en production, SQLite est recommandé.
:::

## Backend JSON

Le backend le plus simple stocke toutes les mémoires dans un seul fichier JSON. Il est idéal pour le développement, les tests et les petits ensembles de mémoire (moins de 10 000 entrées).

```bash
PRX_MEMORY_BACKEND=json
PRX_MEMORY_DB=./data/memory-db.json
```

**Avantages :**
- Zéro configuration -- spécifiez simplement un chemin de fichier.
- Lisible par l'homme -- inspectez et modifiez avec n'importe quel éditeur de texte.
- Portable -- copiez le fichier pour déplacer toute votre base de mémoire.

**Limitations :**
- Le fichier entier est chargé en mémoire au démarrage.
- Les opérations d'écriture réécrivent le fichier complet.
- Pas de recherche vectorielle indexée -- scan par force brute pour la similarité.

## Backend SQLite

SQLite fournit des transactions ACID, des requêtes indexées et un support de colonnes vectorielles intégré pour une recherche par similarité efficace.

```bash
PRX_MEMORY_BACKEND=sqlite
PRX_MEMORY_DB=./data/memory.db
```

Voir [Stockage SQLite](#sqlite) pour la configuration détaillée.

## Backend LanceDB (optionnel)

LanceDB fournit une recherche vectorielle native par plus proche voisin approximatif (ANN) avec stockage en colonnes. Activez-le avec le flag de fonctionnalité `lancedb-backend` :

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

```bash
PRX_MEMORY_BACKEND=lancedb
PRX_MEMORY_DB=./data/lancedb
```

::: warning Flag de fonctionnalité requis
Le support LanceDB n'est pas inclus dans la compilation par défaut. Vous devez activer le flag de fonctionnalité `lancedb-backend` au moment de la compilation.
:::

## Choisir un backend

| Scénario | Backend recommandé |
|----------|-------------------|
| Développement local | JSON |
| Production avec <100k entrées | SQLite |
| Production avec >100k entrées | LanceDB |
| Besoin d'un stockage lisible par l'homme | JSON |
| Besoin de transactions ACID | SQLite |
| Besoin d'une recherche vectorielle ANN rapide | LanceDB |

## Opérations de stockage

Memory fournit des outils pour la maintenance du stockage :

| Outil | Description |
|------|-------------|
| `memory_export` | Exporter toutes les mémoires dans un format portable |
| `memory_import` | Importer des mémoires depuis un export |
| `memory_migrate` | Migrer entre les backends de stockage |
| `memory_compact` | Optimiser le stockage et récupérer l'espace |
| `memory_reembed` | Ré-embéder toutes les mémoires avec un nouveau modèle |

## Étapes suivantes

- [Stockage SQLite](#sqlite) -- Configuration et réglage de SQLite
- [Recherche vectorielle](#vector-search) -- Fonctionnement de la recherche par similarité vectorielle
- [Référence de configuration](/fr/memory/configuration/) -- Toutes les variables d'environnement

---

## Stockage SQLite {#sqlite}

Le backend SQLite fournit un moteur de stockage robuste et basé sur fichier avec des transactions ACID, des requêtes indexées et un support de colonnes vectorielles intégré pour une recherche par similarité efficace. C'est le backend recommandé pour les déploiements en production avec jusqu'à 100 000 mémoires.

### Configuration

```bash
PRX_MEMORY_BACKEND=sqlite
PRX_MEMORY_DB=./data/memory.db
```

Le fichier de base de données est créé automatiquement à la première exécution. Toutes les tables, index et colonnes vectorielles sont initialisés par Memory.

### Aperçu du schéma

Le backend SQLite stocke les mémoires dans un schéma structuré :

| Colonne | Type | Description |
|--------|------|-------------|
| `id` | TEXT | Identifiant unique de la mémoire |
| `text` | TEXT | Contenu de la mémoire |
| `scope` | TEXT | Portée de la mémoire (global, projet, etc.) |
| `tags` | TEXT | Tableau JSON d'étiquettes |
| `importance` | REAL | Score d'importance (0.0--1.0) |
| `created_at` | TEXT | Horodatage ISO 8601 |
| `updated_at` | TEXT | Horodatage ISO 8601 |
| `embedding` | BLOB | Embedding vectoriel (si activé) |
| `metadata` | TEXT | Métadonnées JSON supplémentaires |

### Stockage vectoriel

Quand l'embedding est activé, les données vectorielles sont stockées comme colonnes BLOB dans la même table que l'entrée de mémoire. Cette co-localisation simplifie les requêtes et évite la surcharge des jointures.

La recherche par similarité vectorielle utilise le calcul de similarité cosinus par force brute sur les vecteurs stockés. Pour les ensembles de données de moins de 100 000 entrées, cela fournit des temps de requête inférieurs à la seconde (p95 sous 123ms selon les benchmarks).

### Maintenance

#### Compactage

Au fil du temps, les suppressions et mises à jour peuvent laisser de l'espace fragmenté. Utilisez `memory_compact` pour récupérer l'espace :

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_compact",
    "arguments": {}
  }
}
```

#### Sauvegarde

Le fichier de base de données SQLite peut être sauvegardé en copiant simplement le fichier lorsque le serveur est arrêté :

```bash
cp ./data/memory.db ./data/memory.db.backup
```

::: warning
Ne copiez pas le fichier de base de données pendant que le serveur est en cours d'exécution. SQLite utilise la journalisation write-ahead (WAL) et une copie de fichier pendant les écritures peut produire une sauvegarde corrompue. Arrêtez d'abord le serveur ou utilisez l'outil `memory_export` pour un export sécurisé.
:::

#### Migration depuis JSON

Pour migrer du backend JSON vers SQLite :

1. Exportez vos mémoires avec `memory_export`.
2. Changez la configuration du backend vers SQLite.
3. Importez les données exportées avec `memory_import`.

Ou utilisez l'outil `memory_migrate` pour une migration directe.

### Étapes suivantes

- [Recherche vectorielle](#vector-search) -- Fonctionnement interne de la recherche par similarité
- [Aperçu du stockage](/fr/memory/storage/) -- Comparer tous les backends
- [Référence de configuration](/fr/memory/configuration/) -- Toutes les variables d'environnement

---

## Recherche vectorielle {#vector-search}

La recherche vectorielle est le mécanisme central qui permet la récupération sémantique de mémoire dans Memory. Au lieu de faire correspondre des mots-clés, la recherche vectorielle compare la similarité mathématique entre les embeddings de la requête et de la mémoire pour trouver des résultats conceptuellement liés.

### Fonctionnement

1. **Embedding de la requête :** La requête de rappel est envoyée au fournisseur d'embedding configuré, produisant un vecteur.
2. **Calcul de similarité :** Le vecteur de requête est comparé à tous les vecteurs de mémoire stockés en utilisant la similarité cosinus.
3. **Scoring :** Chaque mémoire reçoit un score de similarité entre -1.0 et 1.0 (plus élevé = plus similaire).
4. **Classement :** Les résultats sont triés par score et combinés avec d'autres signaux (correspondance lexicale, importance, récence).

```mermaid
graph TB
    QUERY["Requête de rappel<br/>'SQL injection prevention'"]
    QEMBED["Embedding de la requête<br/>[0.12, -0.03, 0.87, ...]"]

    subgraph Storage["Vecteurs de mémoire stockés"]
        M1["Mémoire 1<br/>[0.11, -0.02, 0.85, ...]<br/>similarité : 0.97"]
        M2["Mémoire 2<br/>[0.45, 0.12, -0.33, ...]<br/>similarité : 0.23"]
        M3["Mémoire 3<br/>[0.09, -0.05, 0.82, ...]<br/>similarité : 0.94"]
    end

    RESULTS["Résultats classés<br/>1. Mémoire 1 (0.97)<br/>2. Mémoire 3 (0.94)<br/>3. Mémoire 2 (0.23)"]

    QUERY --> QEMBED
    QEMBED --> M1
    QEMBED --> M2
    QEMBED --> M3
    M1 --> RESULTS
    M2 --> RESULTS
    M3 --> RESULTS
```

### Similarité cosinus

Memory utilise la similarité cosinus comme métrique de distance. La similarité cosinus mesure l'angle entre deux vecteurs, en ignorant la magnitude :

```
similarité(A, B) = (A . B) / (|A| * |B|)
```

| Score | Signification |
|-------|---------|
| 0.95--1.0 | Sens quasi-identique |
| 0.80--0.95 | Très liés |
| 0.60--0.80 | Quelque peu liés |
| < 0.60 | Probablement non liés |

### Classement combiné

La similarité vectorielle est un signal dans le classement multi-signal de Memory. Le score final combine :

| Signal | Poids | Description |
|--------|--------|-------------|
| Similarité vectorielle | Élevé | Pertinence sémantique de la comparaison d'embeddings |
| Correspondance lexicale | Moyen | Chevauchement de mots-clés entre la requête et le texte de mémoire |
| Score d'importance | Moyen | Importance assignée par l'utilisateur ou calculée par le système |
| Récence | Faible | Les mémoires plus récentes reçoivent un petit bonus |

La pondération exacte dépend de la configuration de rappel et de l'activation des embeddings et du reranking.

### Performance

Le benchmark à 100k entrées montre :

| Métrique | Valeur |
|--------|-------|
| Taille du jeu de données | 100 000 entrées |
| Latence p95 | 122,683ms |
| Seuil | < 300ms |
| Méthode | Lexical + importance + récence (sans appels réseau) |

::: info
Ce benchmark mesure uniquement le chemin de classement de récupération, sans appels réseau d'embedding ou de reranking. La latence de bout en bout dépend des temps de réponse du fournisseur.
:::

### Considérations de mise à l'échelle

| Taille du jeu de données | Approche recommandée |
|-------------|---------------------|
| < 10 000 | Similarité cosinus par force brute (backend JSON ou SQLite) |
| 10 000--100 000 | SQLite avec scan vectoriel en mémoire |
| > 100 000 | LanceDB avec indexation ANN |

Pour les jeux de données dépassant 100 000 entrées, activez le backend LanceDB pour la recherche par plus proche voisin approximatif (ANN), qui fournit un temps de requête sous-linéaire.

### Étapes suivantes

- [Moteur d'embedding](/fr/memory/embedding/) -- Comment les vecteurs sont générés
- [Reranking](/fr/memory/embedding/#reranking) -- Amélioration de précision en deuxième étape
- [Backends de stockage](/fr/memory/storage/) -- Choisir le bon backend de stockage
