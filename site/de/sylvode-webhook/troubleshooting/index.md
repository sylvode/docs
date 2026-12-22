# Fehlerbehebung

## Häufige Probleme

### Dienst startet nicht

**Symptom:** Der Prozess beendet sich direkt nach dem Start mit einer `ERROR`-Zeile auf stdout.

**Ursachen:**

1. **Konfigurationsdatei nicht gefunden oder ungültig.** Im Log steht `failed to load config from <path>: ...`. Ohne Argument liest der Dienst `config.toml` im aktuellen Arbeitsverzeichnis. Sowohl `[server]` (mit `listen`) als auch `[security]` müssen vorhanden sein; ein fehlender Abschnitt wird zum Beispiel als ``missing field `security` `` gemeldet.
2. **Port belegt.** Im Log steht `failed to bind <address>: ...`.
3. **Widersprüchliche Safe-Mode-Variablen.** `SYLVODE_WEBHOOK_SAFE_MODE` und das alte `OPENPR_WEBHOOK_SAFE_MODE` sind beide gesetzt und widersprechen sich; setzen Sie nur `SYLVODE_WEBHOOK_SAFE_MODE`.
4. **Widersprüchliche `RUST_LOG`-Direktiven.** Eine alte Direktive `openpr_webhook=...` und eine Direktive `sylvode_webhook=...` mit abweichender Stufe; dies wird auf stderr als `error: RUST_LOG directive ... disagree; use only sylvode_webhook directives` gemeldet.

### 401 Unauthorized beim Webhook-POST

**Symptom:** Webhook-Anfragen liefern HTTP 401 mit leerem Body.

**Ursachen:**

1. **Fehlender Signatur-Header.** Bei `allow_unsigned = false` muss die Anfrage `X-Webhook-Signature`, `X-Sylvode-Signature` oder das alte `X-OpenPR-Signature` mit dem Wert `sha256=<hex-digest>` tragen (das Präfix ist optional).

2. **Falsches Geheimnis.** Der HMAC-SHA256-Digest muss zu einem der Geheimnisse in `security.webhook_secrets` passen. Prüfen Sie, ob das Geheimnis des Sylvode-Webhooks und die Empfängerseite dieselbe Zeichenkette verwenden.

3. **Abweichender Body.** Die Signatur wird über den unveränderten Anfrage-Body berechnet. Verändert ein Proxy oder eine Middleware den Body (zum Beispiel durch Neucodierung des JSON), passt die Signatur nicht mehr.

4. **Widersprüchliche Signatur-Header.** Sind mehrere Signatur-Header vorhanden, müssen alle dieselbe Signatur tragen; andernfalls wird die Anfrage abgelehnt, selbst wenn eine davon gültig ist. Ein Nicht-ASCII-Wert wird ebenfalls abgelehnt.

Das Log zeigt `Invalid webhook signature` für die Ursachen 1-3 und `Refused webhook signature headers: ...` für Ursache 4 (beide `WARN`).

**Diagnose:**

```bash
# Compute the expected signature for a body
printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"

# Temporarily allow unsigned requests for testing
# (config.toml)
[security]
allow_unsigned = true
```

### 400 Bad Request

**Symptom:** Eine korrekt signierte Anfrage liefert HTTP 400 mit leerem Body.

**Ursache:** Der Body ist kein gültiges JSON.

### Ereignis wird ignoriert (not_bot_task)

**Symptom:** Die Antwort lautet `{"reason":"not_bot_task","status":"ignored"}`.

**Ursache:** Der Payload ist keine Bot-Aufgabe. Sylvode Webhook verarbeitet nur Payloads, deren `bot_context` `is_bot_task = true` und einen nicht leeren `bot_name` oder `bot_id` enthält, oder KI-Aufgaben-Umschläge des Workers mit `task_id` und `ai_participant_id`.

**Lösung:** Die Sylvode-API füllt `bot_context` nur, wenn der Webhook einen Bot-Benutzer (`bot_user_id`) hat und das Issue des Ereignisses diesem Bot-Benutzer zugewiesen ist oder, bei `comment.created`, wenn der Kommentar ihn erwähnt. Andere Zustellungen tragen `"bot_context": null`. Eine Bot-Aufgabe sieht so aus:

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

Mit `RUST_LOG=sylvode_webhook=debug` wird jedes ignorierte Ereignis als `Webhook event dropped: is_bot_task=false` protokolliert.

### Kein Agent gefunden

**Symptom:** Die Antwort lautet `{"bot_key":"...","route":{...},"status":"no_agent"}`.

**Ursache:** Kein konfigurierter Agent passt zum Bot-Schlüssel (`bot_name` oder `bot_id`, wenn kein Name vorhanden ist), zum Bot-Agententyp oder zu einer Route.

**Lösung:**

1. Prüfen Sie, ob die `id` eines Agenten exakt dem Bot-Schlüssel entspricht oder sein `name` ihm ohne Beachtung der ASCII-Groß-/Kleinschreibung entspricht
2. Prüfen Sie, ob der `agent_type` eines Agenten exakt `bot_agent_type` entspricht
3. Gleichen Sie die `[agents.route]`-Einschränkungen der infrage kommenden Agenten mit dem `route`-Objekt in der Antwort ab; ein Agent mit Route wird übersprungen, sobald eine Einschränkung nicht passt

### CLI-Agent meldet „disabled“

**Symptom:** Das Ergebnis lautet `"cli disabled by feature flag or safe mode"`.

**Ursachen:**

1. `features.cli_enabled` ist nicht auf `true` gesetzt
2. Der Safe Mode ist eingeschaltet (`SYLVODE_WEBHOOK_SAFE_MODE` oder das alte `OPENPR_WEBHOOK_SAFE_MODE` ist `1`, `true`, `yes` oder `on`)

**Lösung:**

```toml
[features]
cli_enabled = true
```

Und prüfen Sie, dass der Safe Mode nicht aktiv ist:

```bash
echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
# Should be empty, or values other than 1/true/yes/on
```

### CLI-Executor „not allowed“

**Symptom:** Der Lauf schlägt mit `executor not allowed: <name>` fehl (protokolliert als `CLI agent failed` und in einem Fehler-Callback als `stderr_tail` gemeldet).

**Ursache:** Das Feld `executor` des CLI-Agenten steht nicht auf der Whitelist.

**Zulässige Executors:**
- `codex`
- `claude-code`
- `opencode`

Jeder andere Wert wird aus Sicherheitsgründen abgelehnt.

### CLI-Agent erhält wörtlichen Prompt oder Nachrichtentext

**Symptom:** Der KI-Agent erhält `Fix issue ISSUE_ID: TITLE`, oder eine Benachrichtigung lautet `[TPL_PROJECT] TPL_EVENT: ...`.

**Ursache:** `prompt_template` oder `message_template` ist nicht gesetzt, und die eingebauten Standards des aktuellen Release werden nicht befüllt.

**Lösung:** Setzen Sie sie ausdrücklich, zum Beispiel `prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"`. Siehe [Nachrichtenvorlagen](../agents/index.md#message-templates).

### Tunnel startet nicht

**Symptom:** Das Start-Log zeigt `tunnel subsystem disabled (feature flag or safe mode)` oder `tunnel enabled but url is missing` (bzw. `agent_id` / `auth_token`), und es wird keine Verbindung versucht.

**Lösung:** Setzen Sie sowohl `features.tunnel_enabled = true` als auch `tunnel.enabled = true`, stellen Sie sicher, dass der Safe Mode ausgeschaltet ist, und setzen Sie `tunnel.url`, `tunnel.agent_id` und `tunnel.auth_token`. Ein fehlendes Feld hält den Tunnel an, bis der Dienst neu gestartet wird.

### Tunnel kann keine Verbindung herstellen

**Symptom:** Die Logs zeigen wiederholt `tunnel connect failed: ...`.

**Ursachen:**

1. **Netzwerkproblem.** Prüfen Sie, ob der Control-Plane-Server erreichbar ist.
2. **Authentifizierungsfehler.** Prüfen Sie, ob `tunnel.auth_token` korrekt ist.
3. **TLS-Problem.** Bei `wss://` muss das Serverzertifikat gültig sein.

Eine URL, die nicht mit `ws://` oder `wss://` beginnt, wird stattdessen als `tunnel url must start with ws:// or wss://: <url>` protokolliert.

**Diagnose:**

```bash
# Test WebSocket connectivity manually (requires wscat)
wscat -c wss://control.example.com/ws -H "Authorization: Bearer your-token"
```

### Tunnel verbindet sich ständig neu

**Symptom:** Die Logs zeigen in einer Schleife `tunnel disconnected, reconnecting in Ns`.

**Normales Verhalten:** Der Tunnel verbindet sich mit exponentiellem Backoff neu (bis zu `tunnel_reconnect_backoff_max_secs`). Den Grund für die Trennung finden Sie in den Logs der Control Plane.

**Feinabstimmung:**

```toml
[tunnel]
reconnect_secs = 3        # Base retry interval
heartbeat_secs = 20       # Keep-alive interval

[runtime]
tunnel_reconnect_backoff_max_secs = 120  # Max backoff
```

### Fehlgeschlagene oder fehlende Callbacks

**Symptom:** Die Logs zeigen `start callback failed: ...` oder `final callback failed: ...`, oder es kommt überhaupt kein Callback an.

**Ursachen:**

1. **callback_enabled ist false oder callback_url ist leer.** Callbacks werden dann ohne Log-Zeile übersprungen.
2. **Ein Erfolgs-Callback wurde erwartet.** Bei Aufgaben aus `POST /webhook` sendet ein erfolgreicher Lauf keinen Callback; das tun nur Fehler und Timeouts. Siehe den [Lebenszyklus der Zustandsübergänge](../agents/executors.md#cli).
3. **skip_callback_state ist true.** Dann wird kein Start-Callback gesendet, und Läufe über den Webhook-Pfad senden keinen Ergebnis-Callback.
4. **Ungültige callback_url.** Prüfen Sie, ob die URL erreichbar ist; bei `callback = "mcp"` ist es der Endpunkt `POST /mcp/rpc` des MCP-Servers auf seinem HTTP-Transport.
5. **Authentifizierungsfehler.** Setzen Sie `callback_token`; der HTTP-Transport des Sylvode-MCP-Servers verlangt bei jeder Anfrage ein Bot-Token (`opr_...`).
6. **Abgelehnter Aufruf.** Ein JSON-RPC-`error`, ein Tool-Ergebnis mit `isError: true` oder (im `api`-Modus) ein `code` ungleich null in der Antwort wird als fehlgeschlagener Callback protokolliert.
7. **Timeout.** Der Standard-HTTP-Timeout beträgt 15 Sekunden. Erhöhen Sie ihn mit `runtime.http_timeout_secs`.

### Sylvode stellt nicht an den Dienst zu

**Symptom:** Beim Dienst kommt nichts an, oder Sylvode verweigert das Speichern der Webhook-URL.

**Ursachen:**

1. **Private Adresse.** Die Sylvode-API prüft Webhook-URLs auf private und Loopback-Adressen. Um an einen Host in einem privaten Netz zuzustellen, tragen Sie ihn in der Sylvode-Konfiguration unter `[outbound] allowed_hosts` ein (`allow_private = true` deaktiviert die Prüfung; nur für geschlossene Netze).
2. **Nicht abonniert.** Der Webhook muss das Ereignis abonnieren, und nur diese Ereignisse lassen sich abonnieren: `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`.
3. **Fehlgeschlagene Zustellung.** Zustellungen werden nicht wiederholt. Sylvode zeichnet jede Zustellung mit Antwortstatus und Fehler auf; auflisten können Sie sie mit `GET /api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries`.

### Ausführungsfehler bei OpenClaw-/Sylvode-/Custom-Agenten

**Symptom:** Das Ergebnis enthält `exec_error: ...`, `error: ...` oder `custom_error: ...`.

**Ursachen:**

1. **Binary nicht gefunden.** Prüfen Sie, ob `command` existiert und ausführbar ist. `command` muss eine einzelne ausführbare Datei sein; ein Wert mit Leerzeichen wie `openclaw message send` wird als ein Dateiname gesucht und schlägt fehl.
2. **Zugriff verweigert.** Der sylvode-webhook-Prozess benötigt Ausführungsrechte.
3. **Timeout.** Diese Befehle werden nach `runtime.http_timeout_secs` oder 60 Sekunden beendet, je nachdem, welcher Wert größer ist.
4. **Exit-Code ungleich null.** Bei `openclaw` und `sylvode` lautet das Ergebnis `error: <stderr>`. Ein `custom`-Agent liefert seine stdout-Ausgabe unabhängig vom Exit-Code.

**Diagnose:**

```bash
# Test the command manually with the same arguments the service uses
/usr/local/bin/openclaw --channel signal --target "+1234567890" --message "test"
```

## Diagnose-Checkliste

1. **Zustand des Dienstes prüfen:**
   ```bash
   curl http://localhost:9090/health
   # Should return: ok
   ```

2. **Geladene Agenten prüfen:**
   Suchen Sie im Start-Log nach `Loaded N agent(s)`.

3. **Debug-Logging aktivieren:**
   ```bash
   RUST_LOG=sylvode_webhook=debug ./sylvode-webhook config.toml
   ```

4. **Signatur manuell prüfen:**
   ```bash
   printf '%s' '{"event":"test"}' | openssl dgst -sha256 -hmac "your-secret"
   ```

5. **Mit unsignierten Anfragen testen (nur Entwicklung):**
   ```toml
   [security]
   allow_unsigned = true
   ```

6. **Safe-Mode-Status prüfen:**
   ```bash
   # If on, tunnel/cli/callback are force-disabled
   echo "$SYLVODE_WEBHOOK_SAFE_MODE" "$OPENPR_WEBHOOK_SAFE_MODE"
   ```

7. **stderr auf Veraltungsmeldungen prüfen:** Eine Zeile, die mit `warning: the ... is deprecated` beginnt, nennt einen verwendeten alten Namen und seinen Ersatz.

## Referenz der Log-Meldungen

Log-Zeilen werden in der Form `<timestamp>  <LEVEL> sylvode_webhook::<module>: <message>` auf stdout geschrieben.

| Log-Stufe | Meldung | Bedeutung |
|-----------|---------|---------|
| INFO | `Loaded N agent(s)` | Konfiguration erfolgreich geladen |
| INFO | `tunnel subsystem disabled (feature flag or safe mode)` | Tunnel nicht gestartet |
| INFO | `sylvode-webhook listening on ...` | Server startet auf der Listen-Adresse |
| INFO | `Received webhook event: ...` | Signierte Anfrage geparst |
| INFO | `Dispatching to agent: <name> (<type>)` | Agent ausgewählt, Weiterleitung läuft |
| INFO | `CLI agent spawned` / `CLI agent completed` | CLI-Lauf gestartet / erfolgreich |
| INFO | `tunnel connected: ...` | WSS-Tunnel aufgebaut |
| INFO | `received SIGTERM, shutting down` / `sylvode-webhook stopped` | Geordnetes Herunterfahren |
| DEBUG | `Webhook event dropped: is_bot_task=false` | Ereignis war keine Bot-Aufgabe |
| WARN | `Invalid webhook signature` | Signatur fehlt oder passt nicht |
| WARN | `Refused webhook signature headers: ...` | Signatur-Header widersprechen sich oder sind fehlerhaft |
| WARN | `No agent for bot task` | Kein passender Agent gefunden |
| WARN | `start callback failed: ...` / `final callback failed: ...` | Callback nicht angenommen |
| WARN | `tunnel enabled but ... is missing` | Tunnel-Konfiguration unvollständig; Tunnel nicht gestartet |
| WARN | `tunnel connect failed: ...` | WebSocket-Verbindungsfehler |
| WARN | `tunnel disconnected, reconnecting in Ns` | Tunnel-Verbindung verloren |
| WARN | `tunnel using insecure ws:// transport; prefer wss:// in production` | Kein TLS in Verwendung |
| WARN | `tunnel signature verify failed for msg_id=...` | Eingehender Umschlag abgelehnt |
| ERROR | `failed to load config from ...` | Konfiguration fehlt oder ist ungültig |
| ERROR | `failed to bind ...` | Listen-Adresse nicht verfügbar |
| ERROR | `CLI agent failed` | CLI-Lauf fehlgeschlagen oder Timeout |
| ERROR | `tunnel url must start with ws:// or wss://: ...` | Ungültige Tunnel-URL |
| ERROR | `openclaw failed: ...` | OpenClaw-Befehl lieferte einen Exit-Code ungleich null |
