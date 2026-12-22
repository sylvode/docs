# Dépannage

## Problèmes courants

### Le service ne démarre pas

**Symptôme :** Le processus se termine juste après son démarrage, avec une ligne `ERROR` sur stdout.

**Causes :**

1. **Fichier de configuration introuvable ou invalide.** Le journal indique `failed to load config from <path>: ...`. Sans argument, le service lit `config.toml` dans le répertoire de travail courant. `[server]` (avec `listen`) et `[security]` doivent tous deux être présents ; une section manquante est signalée, par exemple, par ``missing field `security` ``.
2. **Port déjà utilisé.** Le journal indique `failed to bind <address>: ...`.
3. **Variables de mode sécurisé contradictoires.** `SYLVODE_WEBHOOK_SAFE_MODE` et l'ancien `OPENPR_WEBHOOK_SAFE_MODE` sont tous deux définis avec des valeurs divergentes ; ne définissez que `SYLVODE_WEBHOOK_SAFE_MODE`.
4. **Directives `RUST_LOG` contradictoires.** Une ancienne directive `openpr_webhook=...` et une directive `sylvode_webhook=...` de niveau différent ; cela est signalé sur stderr par `error: RUST_LOG directive ... disagree; use only sylvode_webhook directives`.

### 401 Unauthorized sur le POST webhook

**Symptôme :** Les requêtes webhook renvoient HTTP 401 avec un corps vide.

**Causes :**

1. **En-tête de signature manquant.** Avec `allow_unsigned = false`, la requête doit porter `X-Webhook-Signature`, `X-Sylvode-Signature` ou l'ancien `X-OpenPR-Signature`, avec la valeur `sha256=<hex-digest>` (le préfixe est optionnel).

2. **Mauvais secret.** Le digest HMAC-SHA256 doit correspondre à l'un des secrets de `security.webhook_secrets`. Vérifiez que le secret du webhook Sylvode et le côté récepteur utilisent la même chaîne.

3. **Corps modifié.** La signature est calculée sur le corps brut de la requête. Si un proxy ou un middleware modifie le corps (par exemple en ré-encodant le JSON), la signature ne correspond plus.

4. **En-têtes de signature divergents.** Lorsque plusieurs en-têtes de signature sont présents, ils doivent tous porter la même signature ; sinon la requête est refusée même si l'un d'eux est valide. Une valeur non ASCII est également refusée.

Le journal affiche `Invalid webhook signature` pour les causes 1 à 3 et `Refused webhook signature headers: ...` pour la cause 4 (tous deux en `WARN`).

**Débogage :**

```bash
# Compute the expected signature for a body
printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"

# Temporarily allow unsigned requests for testing
# (config.toml)
[security]
allow_unsigned = true
```

### 400 Bad Request

**Symptôme :** Une requête correctement signée renvoie HTTP 400 avec un corps vide.

**Cause :** Le corps n'est pas du JSON valide.

### Événement ignoré (not_bot_task)

**Symptôme :** La réponse est `{"reason":"not_bot_task","status":"ignored"}`.

**Cause :** Le payload n'est pas une tâche bot. Sylvode Webhook ne traite que les payloads dont le `bot_context` comporte `is_bot_task = true` et un `bot_name` ou `bot_id` non vide, ou les enveloppes de tâche IA du worker qui portent `task_id` et `ai_participant_id`.

**Correction :** L'API Sylvode ne renseigne `bot_context` que lorsque le webhook a un utilisateur bot (`bot_user_id`) et que le ticket de l'événement est assigné à cet utilisateur bot ou, pour `comment.created`, lorsque le commentaire le mentionne. Les autres livraisons portent `"bot_context": null`. Une tâche bot ressemble à ceci :

```json
{
  "event": "issue.assigned",
  "bot_context": {
    "is_bot_task": true,
    "bot_id": "...",
    "bot_name": "Code Agent",
    "bot_agent_type": "cli",
    "trigger_reason": "assigned",
    "webhook_id": "..."
  },
  "data": { ... }
}
```

Avec `RUST_LOG=sylvode_webhook=debug`, chaque événement ignoré est journalisé sous la forme `Webhook event dropped: is_bot_task=false`.

### Aucun agent trouvé

**Symptôme :** La réponse est `{"bot_key":"...","route":{...},"status":"no_agent"}`.

**Cause :** Aucun agent configuré ne correspond à la clé de bot (`bot_name`, ou `bot_id` en l'absence de nom), au type d'agent bot ou à une route.

**Correction :**

1. Vérifiez que l'`id` d'un agent est exactement égal à la clé de bot, ou que son `name` lui est égal sans tenir compte de la casse ASCII
2. Vérifiez que l'`agent_type` d'un agent est exactement égal à `bot_agent_type`
3. Comparez les contraintes `[agents.route]` des agents candidats à l'objet `route` de la réponse ; un agent doté d'une route est écarté dès qu'une contrainte ne correspond pas

### L'agent CLI renvoie "disabled"

**Symptôme :** Le résultat est `"cli disabled by feature flag or safe mode"`.

**Causes :**

1. `features.cli_enabled` n'est pas défini à `true`
2. Le mode sécurisé est actif (`SYLVODE_WEBHOOK_SAFE_MODE` ou l'ancien `OPENPR_WEBHOOK_SAFE_MODE` vaut `1`, `true`, `yes` ou `on`)

**Correction :**

```toml
[features]
cli_enabled = true
```

Et vérifiez que le mode sécurisé n'est pas actif :

```bash
echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
# Should be empty, or values other than 1/true/yes/on
```

### Exécuteur CLI "not allowed"

**Symptôme :** L'exécution échoue avec `executor not allowed: <name>` (journalisé sous la forme `CLI agent failed` et signalé comme `stderr_tail` dans un callback d'échec).

**Cause :** Le champ `executor` de l'agent CLI ne figure pas dans la liste blanche.

**Exécuteurs autorisés :**
- `codex`
- `claude-code`
- `opencode`

Toute autre valeur est rejetée pour des raisons de sécurité.

### L'agent CLI reçoit un prompt ou un message littéral

**Symptôme :** L'agent IA reçoit `Fix issue ISSUE_ID: TITLE`, ou une notification affiche `[TPL_PROJECT] TPL_EVENT: ...`.

**Cause :** `prompt_template` ou `message_template` n'est pas défini, et les valeurs par défaut intégrées de la version actuelle ne sont pas remplies.

**Correction :** Définissez-les explicitement, par exemple `prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"`. Voir [Modèles de messages](../agents/index.md#message-templates).

### Le tunnel ne démarre pas

**Symptôme :** Le journal de démarrage affiche `tunnel subsystem disabled (feature flag or safe mode)`, ou `tunnel enabled but url is missing` (ou `agent_id` / `auth_token`), et aucune connexion n'est tentée.

**Correction :** Définissez à la fois `features.tunnel_enabled = true` et `tunnel.enabled = true`, assurez-vous que le mode sécurisé est désactivé, et définissez `tunnel.url`, `tunnel.agent_id` et `tunnel.auth_token`. Un champ manquant bloque le tunnel jusqu'au redémarrage du service.

### Le tunnel échoue à se connecter

**Symptôme :** Les journaux affichent `tunnel connect failed: ...` de façon répétée.

**Causes :**

1. **Problème réseau.** Vérifiez que le serveur du plan de contrôle est joignable.
2. **Échec d'authentification.** Vérifiez que `tunnel.auth_token` est correct.
3. **Problème TLS.** Pour `wss://`, le certificat du serveur doit être valide.

Une URL qui ne commence ni par `ws://` ni par `wss://` est journalisée à la place sous la forme `tunnel url must start with ws:// or wss://: <url>`.

**Débogage :**

```bash
# Test WebSocket connectivity manually (requires wscat)
wscat -c wss://control.example.com/ws -H "Authorization: Bearer your-token"
```

### Le tunnel se reconnecte sans cesse

**Symptôme :** Les journaux affichent `tunnel disconnected, reconnecting in Ns` en boucle.

**Comportement normal :** Le tunnel se reconnecte avec un backoff exponentiel (jusqu'à `tunnel_reconnect_backoff_max_secs`). Consultez les journaux du plan de contrôle pour connaître la raison de la déconnexion.

**Réglage :**

```toml
[tunnel]
reconnect_secs = 3        # Base retry interval
heartbeat_secs = 20       # Keep-alive interval

[runtime]
tunnel_reconnect_backoff_max_secs = 120  # Max backoff
```

### Échecs de callback ou callbacks absents

**Symptôme :** Les journaux affichent `start callback failed: ...` ou `final callback failed: ...`, ou aucun callback n'arrive.

**Causes :**

1. **callback_enabled vaut false ou callback_url est vide.** Les callbacks sont alors ignorés sans ligne de journal.
2. **Un callback de succès était attendu.** Pour les tâches issues de `POST /webhook`, une exécution réussie n'envoie aucun callback ; seuls les échecs et les expirations en envoient. Voir le [cycle de vie des transitions d'état](../agents/executors.md#cli).
3. **skip_callback_state vaut true.** Aucun callback de démarrage n'est alors envoyé, et les exécutions issues du chemin webhook n'envoient aucun callback de résultat.
4. **callback_url invalide.** Vérifiez que l'URL est joignable ; pour `callback = "mcp"`, il s'agit du point de terminaison `POST /mcp/rpc` du serveur MCP sur son transport HTTP.
5. **Échec d'authentification.** Définissez `callback_token` ; le transport HTTP du serveur MCP Sylvode exige un bot token (`opr_...`) sur chaque requête.
6. **Appel rejeté.** Une `error` JSON-RPC, un résultat d'outil avec `isError: true` ou (en mode `api`) un `code` non nul dans la réponse est journalisé comme un callback en échec.
7. **Expiration.** Le délai d'expiration HTTP par défaut est de 15 secondes. Augmentez-le avec `runtime.http_timeout_secs`.

### Sylvode ne livre pas au service

**Symptôme :** Rien n'atteint le service, ou Sylvode refuse d'enregistrer l'URL du webhook.

**Causes :**

1. **Adresse privée.** L'API Sylvode contrôle les URL de webhook par rapport aux adresses privées et de bouclage. Pour livrer à un hôte d'un réseau privé, ajoutez-le à `[outbound] allowed_hosts` dans la configuration de Sylvode (`allow_private = true` désactive le contrôle ; réseaux fermés uniquement).
2. **Non abonné.** Le webhook doit être abonné à l'événement, et seuls ces événements peuvent faire l'objet d'un abonnement : `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`.
3. **Livraison en échec.** Les livraisons ne sont pas retentées. Sylvode enregistre chaque livraison avec son statut de réponse et son erreur ; listez-les avec `GET /api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries`.

### Erreurs d'exécution des agents OpenClaw/Sylvode/Custom

**Symptôme :** Le résultat contient `exec_error: ...`, `error: ...` ou `custom_error: ...`.

**Causes :**

1. **Binaire introuvable.** Vérifiez que la `command` existe et est exécutable. `command` doit être un exécutable unique ; une valeur contenant des espaces comme `openclaw message send` est recherchée comme un seul nom de fichier et échoue.
2. **Permission refusée.** Le processus sylvode-webhook doit avoir la permission d'exécution.
3. **Expiration.** Ces commandes sont arrêtées après `runtime.http_timeout_secs` ou 60 secondes, selon la valeur la plus grande.
4. **Code de sortie non nul.** Pour `openclaw` et `sylvode`, le résultat est `error: <stderr>`. Un agent `custom` renvoie sa sortie stdout quel que soit le code de sortie.

**Débogage :**

```bash
# Test the command manually with the same arguments the service uses
/usr/local/bin/openclaw --channel signal --target "+1234567890" --message "test"
```

## Liste de contrôle de diagnostic

1. **Vérifier la santé du service :**
   ```bash
   curl http://localhost:9090/health
   # Should return: ok
   ```

2. **Vérifier les agents chargés :**
   Cherchez dans le journal de démarrage la ligne `Loaded N agent(s)`.

3. **Activer la journalisation debug :**
   ```bash
   RUST_LOG=sylvode_webhook=debug ./sylvode-webhook config.toml
   ```

4. **Vérifier la signature manuellement :**
   ```bash
   printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"
   ```

5. **Tester avec des requêtes non signées (développement uniquement) :**
   ```toml
   [security]
   allow_unsigned = true
   ```

6. **Vérifier l'état du mode sécurisé :**
   ```bash
   # If on, tunnel/cli/callback are force-disabled
   echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
   ```

7. **Rechercher des avis de dépréciation sur stderr :** une ligne commençant par `warning: the ... is deprecated` indique un ancien nom encore utilisé et son remplaçant.

## Référence des messages de journalisation

Les lignes de journal sont écrites sur stdout sous la forme `<timestamp>  <LEVEL> sylvode_webhook::<module>: <message>`.

| Niveau | Message | Signification |
|-----------|---------|---------|
| INFO | `Loaded N agent(s)` | Configuration chargée avec succès |
| INFO | `tunnel subsystem disabled (feature flag or safe mode)` | Tunnel non démarré |
| INFO | `sylvode-webhook listening on ...` | Serveur en cours de démarrage sur l'adresse d'écoute |
| INFO | `Received webhook event: ...` | Requête signée analysée |
| INFO | `Dispatching to agent: <name> (<type>)` | Agent sélectionné, dispatch en cours |
| INFO | `CLI agent spawned` / `CLI agent completed` | Exécution CLI démarrée / réussie |
| INFO | `tunnel connected: ...` | Tunnel WSS établi |
| INFO | `received SIGTERM, shutting down` / `sylvode-webhook stopped` | Arrêt propre |
| DEBUG | `Webhook event dropped: is_bot_task=false` | L'événement n'était pas une tâche bot |
| WARN | `Invalid webhook signature` | Signature absente ou non concordante |
| WARN | `Refused webhook signature headers: ...` | En-têtes de signature divergents ou malformés |
| WARN | `No agent for bot task` | Aucun agent correspondant trouvé |
| WARN | `start callback failed: ...` / `final callback failed: ...` | Callback non accepté |
| WARN | `tunnel enabled but ... is missing` | Configuration du tunnel incomplète ; tunnel non démarré |
| WARN | `tunnel connect failed: ...` | Erreur de connexion WebSocket |
| WARN | `tunnel disconnected, reconnecting in Ns` | Connexion du tunnel perdue |
| WARN | `tunnel using insecure ws:// transport; prefer wss:// in production` | TLS non utilisé |
| WARN | `tunnel signature verify failed for msg_id=...` | Enveloppe entrante rejetée |
| ERROR | `failed to load config from ...` | Configuration absente ou invalide |
| ERROR | `failed to bind ...` | Adresse d'écoute indisponible |
| ERROR | `CLI agent failed` | Exécution CLI en échec ou expirée |
| ERROR | `tunnel url must start with ws:// or wss://: ...` | URL de tunnel invalide |
| ERROR | `openclaw failed: ...` | La commande OpenClaw a renvoyé un code non nul |
