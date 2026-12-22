# Sylvode Webhook

Sylvode Webhook est un récepteur de webhooks et un répartiteur d'agents pour [Sylvode](https://github.com/sylvode/sylvode). Il reçoit les livraisons webhook d'un déploiement Sylvode, ne conserve que celles qui s'adressent à un bot, et achemine chacune d'elles vers un agent configuré qui la traite.

> Sylvode Webhook a été renommé en même temps que Sylvode. Les anciens noms d'exécutable, d'image et d'en-tête de signature continuent de fonctionner pendant toute la série 1.x ; consultez le [guide de migration](/fr/sylvode/getting-started/migrating-from-openpr).

## Ce qu'il fait

Lorsqu'un événement se produit dans Sylvode (par exemple, un ticket est assigné à un utilisateur bot, ou un utilisateur bot est mentionné dans un commentaire), l'API Sylvode envoie un `POST` webhook signé à ce service. Sylvode Webhook effectue alors les opérations suivantes :

1. **Vérifie la requête** -- une signature HMAC-SHA256 calculée sur le corps brut, contrôlée par rapport aux secrets configurés
2. **Filtre les événements** -- seules les tâches bot sont traitées : les payloads avec `bot_context.is_bot_task = true` et un `bot_name` ou un `bot_id`, ou les enveloppes de tâche IA du worker qui portent `task_id` et `ai_participant_id`. Tout le reste reçoit la réponse `{"status":"ignored","reason":"not_bot_task"}`
3. **Sélectionne un agent** -- par `id` ou `name` d'agent, puis par type d'agent, éventuellement restreint par des règles `[agents.route]` propres à chaque agent
4. **Dispatch** -- exécute l'action de l'agent (envoyer un message, lancer une commande, transférer le payload, démarrer un CLI de code IA) et renvoie le résultat dans la réponse HTTP

## Architecture générale

```
Sylvode API
    |
    | POST /webhook (X-Webhook-Signature: sha256=<hex>)
    v
+-------------------+
| sylvode-webhook   |
|                   |
| Signature verify  |
| Bot-task filter   |
| Agent selection   |
+-------------------+
    |          |          |          |          |
    v          v          v          v          v
 openclaw   sylvode    webhook    custom     cli agent
 (command)  (Signal    (HTTP      (command)  (codex /
            API or     forward)              claude-code /
            command)                         opencode)
```

## Fonctionnalités clés

- **Vérification de signature HMAC-SHA256** sur les webhooks entrants ; plusieurs secrets peuvent être configurés pour la rotation
- **Filtrage des tâches bot** -- les événements qui ne s'adressent pas à un bot sont acquittés puis ignorés
- **5 types d'agents** -- `openclaw`, `sylvode`, `webhook`, `custom`, `cli`
- **Contraintes de routage** -- restreindre un agent à certains noms ou identifiants de bot, types d'agent bot, types de projet, types de déclencheur, événements ou clés de formulaire
- **Modèles de messages** avec variables de substitution pour les agents basés sur des messages
- **Callbacks d'état** -- les agents CLI peuvent signaler à Sylvode le démarrage et l'issue d'une tâche et définir l'état du ticket, via le serveur MCP Sylvode ou un simple point de terminaison HTTP
- **Tunnel WSS** -- une connexion WebSocket sortante vers un plan de contrôle qui pousse des tâches vers l'agent CLI
- **Automatisation en boucle fermée MCP** -- les agents de code IA lisent le ticket et écrivent les résultats via les outils MCP Sylvode
- **Variables d'environnement par agent** pour les exécuteurs CLI (`[agents.cli.env_vars]`)
- **Sécurité par défaut** -- les chemins tunnel, CLI et callback sont désactivés tant qu'ils ne sont pas activés par des flags de fonctionnalité, et `SYLVODE_WEBHOOK_SAFE_MODE` force la désactivation des trois

## Types d'agents pris en charge

| Type | Objectif | Mécanisme |
|------|---------|-----------|
| `openclaw` | Envoyer des notifications via le CLI OpenClaw (par exemple Signal ou Telegram) | Sous-processus |
| `sylvode` | Envoyer des messages via un démon Sylvode Signal API ou une commande CLI | API HTTP / sous-processus |
| `webhook` | Transférer le payload de l'événement vers un point de terminaison HTTP, éventuellement signé | HTTP POST |
| `custom` | Exécuter une commande avec le message rendu comme dernier argument | Sous-processus |
| `cli` | Exécuter un agent de code IA (`codex`, `claude-code`, `opencode`) sur le ticket | Sous-processus, en arrière-plan |

## Liens rapides

- [Installation](getting-started/installation.md)
- [Démarrage rapide](getting-started/quickstart.md)
- [Types d'agents](agents/index.md)
- [Référence des exécuteurs](agents/executors.md)
- [Tunnel WSS](tunnel/index.md)
- [Référence de configuration](configuration/index.md)
- [Dépannage](troubleshooting/index.md)

## Dépôt

Code source : [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)

Licence : MIT OR Apache-2.0
