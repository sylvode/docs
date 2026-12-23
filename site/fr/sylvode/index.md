---
title: Présentation de Sylvode
description: "Sylvode est une plateforme de gestion de projet open-source avec gouvernance intégrée, formulaires métier universels, plugins WASM, pages Flow collaboratives et un serveur MCP pour les agents IA. Construite avec Rust (Axum + SeaORM), SvelteKit et PostgreSQL."
---
# Sylvode

> Sylvode s'appelait auparavant OpenPR. Consultez [Migrer depuis OpenPR](/fr/sylvode/getting-started/installation#migrating-from-openpr) pour les noms renommés et la période de compatibilité.

**Sylvode** est une plateforme de gestion de projet open-source et auto-hébergée, destinée aux équipes qui veulent une gouvernance transparente, des workflows assistés par IA et un contrôle total sur leurs données de projet. Elle combine le suivi des problèmes, les sprints, un tableau kanban et un centre de gouvernance -- propositions, vote, scores de confiance, veto et escalade -- avec un moteur de formulaires métier universel, des plugins WASM et Flow, un espace collaboratif de pages, de navigateurs et de Collections.

Le backend est écrit en **Rust** (Axum + SeaORM), le frontend en **SvelteKit**, et les données sont stockées dans **PostgreSQL**. Sylvode expose une API REST sous `/api/v1` et un serveur MCP intégré proposant 189 outils sur trois transports (HTTP, stdio, SSE), afin que des assistants IA comme Claude, Codex ou Cursor puissent y travailler directement.

## Pourquoi Sylvode ?

- **Auto-hébergé et auditable.** Vos données de projet restent sur votre infrastructure, et les actions de gouvernance sont consignées dans un journal d'audit.
- **Gouvernance intégrée.** Propositions, règles de vote, enregistrements de décision, scores de confiance, vetos, escalades, recours et revues d'impact sont des modules fondamentaux dotés d'endpoints REST.
- **Natif IA.** Les jetons bot d'espace de travail, les participants IA, la répartition de tâches IA et un serveur MCP permettent aux agents de lire et d'écrire les mêmes données que les humains, et chaque appel de bot est attribué au bot qui l'a effectué.
- **Un seul fichier de configuration.** Les binaires `api`, `worker` et `mcp-server` lisent tous leurs paramètres depuis un fichier TOML, sans aucune variable d'environnement.

## Fonctionnalités clés

| Catégorie | Fonctionnalités |
|-----------|-----------------|
| **Gestion de projet** | Espaces de travail, projets, problèmes (éléments de travail), tableau kanban, sprints, étiquettes, commentaires, envoi de fichiers, flux d'activité, notifications, recherche |
| **Gouvernance** | Propositions, règles de vote, enregistrements de décision, veto et escalade, scores de confiance et recours, modèles de proposition, revues d'impact, journaux d'audit |
| **Données métier** | Formulaires universels avec enregistrements, vues, permissions, import/export et pièces jointes ; types de projet et modèles de scénario ; plugins WASM |
| **Flow** | Pages, navigateurs et Collections collaboratifs avec enregistrements, activés par espace de travail |
| **Intégration IA** | Jetons bot d'espace de travail (préfixe `opr_`), participants IA, tâches IA, serveur MCP (189 outils, 3 transports), webhooks signés HMAC |
| **Authentification** | Jetons d'accès et de rafraîchissement JWT, jetons bot, rôles système (`admin`, `user`), rôles d'espace de travail (`owner`, `admin`, `member`) |
| **Déploiement** | Docker Compose ou Podman, PostgreSQL 16, n'importe quel reverse proxy devant le frontend |

## Architecture

```mermaid
graph TB
    subgraph Client["Clients"]
        BROWSER["Browser"]
        AI["AI assistants<br/>Claude / Codex / Cursor"]
        CLI["sylvode CLI / scripts"]
    end

    subgraph Frontend["frontend (published :3000)"]
        SVELTE["SvelteKit SPA on nginx<br/>proxies /api to the API"]
    end

    subgraph Backend["Backend services"]
        API["api (published :8081)<br/>Rust · Axum · SeaORM"]
        MCP["mcp-server (published :8090)<br/>HTTP · stdio · SSE"]
        WORKER["worker<br/>background pipelines"]
    end

    subgraph Data["Data"]
        PG["PostgreSQL 16"]
        FS["Upload storage<br/>local directory or S3"]
    end

    BROWSER --> SVELTE
    AI --> MCP
    CLI --> API

    SVELTE --> API
    MCP --> API
    WORKER --> PG

    API --> PG
    API --> FS
```

Les ports indiqués sont les ports hôte que le `docker-compose.yml` fourni publie par défaut sur `127.0.0.1`. La CLI `sylvode` s'adresse directement à l'API pour ses commandes Flow, et passe par la couche d'outils MCP pour ses commandes d'espace de travail.

## Stack technique

| Couche | Technologie |
|--------|-------------|
| **Backend** | Rust (édition 2024), Axum, SeaORM, PostgreSQL 16 |
| **Frontend** | SvelteKit 2, Svelte 5, Tailwind CSS 4, compilé avec Bun |
| **MCP** | JSON-RPC 2.0 sur HTTP, stdio et SSE |
| **Auth** | JWT (accès + rafraîchissement) et jetons bot d'espace de travail (`opr_`) |
| **Déploiement** | Docker Compose ou Podman, nginx dans l'image frontend |

## Démarrage rapide

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

`scripts/start.sh` génère les fichiers de configuration au premier lancement, compile les binaires release et démarre la stack avec `docker compose`. Dès qu'il indique que tous les services répondent, ceux-ci sont publiés aux adresses suivantes :

- Frontend : `http://localhost:3000`
- API : `http://localhost:8081`
- Serveur MCP : `http://localhost:8090`

L'interface web n'a pas de page d'inscription. Créez le premier compte, qui devient administrateur système, via l'API comme indiqué dans le [Démarrage rapide](/fr/sylvode/getting-started/installation#quickstart).

Consultez le [Guide d'installation](/fr/sylvode/getting-started/installation) pour toutes les méthodes de déploiement.

## Sections de la documentation

| Section | Description |
|---------|-------------|
| [Installation](/fr/sylvode/getting-started/installation) | Docker Compose, Podman et compilation depuis les sources |
| [Démarrage rapide](/fr/sylvode/getting-started/installation#quickstart) | Premier administrateur, espace de travail, projet et problèmes |
| [Migrer depuis OpenPR](/fr/sylvode/getting-started/installation#migrating-from-openpr) | Noms renommés, période de compatibilité et étapes de mise à niveau |
| [Gestion de l'espace de travail](/fr/sylvode/workspace/) | Espaces de travail, projets, membres et jetons bot |
| [Problèmes & Suivi](/fr/sylvode/issues/) | Problèmes, états du workflow, sprints et étiquettes |
| [Centre de gouvernance](/fr/sylvode/governance/) | Propositions, vote, décisions et scores de confiance |
| [API REST](/fr/sylvode/api/) | Authentification, endpoints et format de réponse |
| [Serveur MCP](/fr/sylvode/mcp-server/) | Transports, authentification, outils et ressources |
| [CLI](/fr/sylvode/cli/) | L'outil en ligne de commande `sylvode` |
| [Configuration](/fr/sylvode/configuration/) | Le fichier de configuration TOML |
| [Déploiement](/fr/sylvode/deployment/#docker) | Déploiement Docker et en production |
| [Dépannage](/fr/sylvode/troubleshooting/) | Problèmes courants et solutions |

## Projets associés

| Dépôt | Description |
|-------|-------------|
| [sylvode](https://github.com/sylvode/sylvode) | Plateforme principale de Sylvode (ce projet) |
| [openpr-webhook](https://github.com/sylvode/sylvode) | Sylvode Webhook, un récepteur qui distribue les livraisons de webhooks Sylvode à des agents |
| [prx](https://github.com/sylvode/prx) | Framework d'assistant IA |
| [memory](https://github.com/sylvode/memory) | Mémoire MCP local-first pour les agents de développement |

## Informations sur le projet

- **Licence :** MIT OR Apache-2.0
- **Langage :** Rust (édition 2024)
- **Dépôt :** [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)
- **Toolchain Rust :** fixée à 1.100.1 par `rust-toolchain.toml`
- **Frontend :** SvelteKit, compilé avec Bun
