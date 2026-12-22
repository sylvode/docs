# Sylvode Webhook

Sylvode Webhook ist ein Webhook-Empfänger und Agenten-Dispatcher für [Sylvode](https://github.com/sylvode/sylvode). Er empfängt Webhook-Zustellungen einer Sylvode-Bereitstellung, behält nur diejenigen, die an einen Bot gerichtet sind, und leitet jede davon zur Verarbeitung an genau einen konfigurierten Agenten weiter.

> Sylvode Webhook wurde zusammen mit Sylvode umbenannt. Die alten Namen der ausführbaren Datei, des Images und des Signatur-Headers funktionieren während der gesamten 1.x-Reihe weiter; siehe den [Migrationsleitfaden](/de/sylvode/getting-started/migrating-from-openpr).

## Was es tut

Wenn in Sylvode ein Ereignis eintritt (zum Beispiel wird ein Issue einem Bot-Benutzer zugewiesen oder ein Bot-Benutzer in einem Kommentar erwähnt), sendet die Sylvode-API einen signierten Webhook-`POST` an diesen Dienst. Sylvode Webhook geht dann so vor:

1. **Prüft die Anfrage** -- eine HMAC-SHA256-Signatur über den unveränderten Body, abgeglichen mit den konfigurierten Geheimnissen
2. **Filtert Ereignisse** -- verarbeitet werden nur Bot-Aufgaben: Payloads mit `bot_context.is_bot_task = true` und einem `bot_name` oder `bot_id` oder KI-Aufgaben-Umschläge des Workers, die `task_id` und `ai_participant_id` enthalten. Alles andere wird mit `{"status":"ignored","reason":"not_bot_task"}` beantwortet
3. **Wählt einen Agenten aus** -- nach Agenten-`id` oder `name`, dann nach Agententyp, optional eingeschränkt durch agentenspezifische `[agents.route]`-Regeln
4. **Leitet weiter** -- führt die Aktion des Agenten aus (Nachricht senden, Befehl ausführen, Payload weiterleiten, KI-Coding-CLI starten) und gibt das Ergebnis in der HTTP-Antwort zurück

## Architekturüberblick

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

## Hauptfunktionen

- **HMAC-SHA256-Signaturprüfung** eingehender Webhooks; für die Rotation lassen sich mehrere Geheimnisse konfigurieren
- **Bot-Aufgaben-Filter** -- Ereignisse, die nicht an einen Bot gerichtet sind, werden quittiert und ignoriert
- **5 Agententypen** -- `openclaw`, `sylvode`, `webhook`, `custom`, `cli`
- **Routing-Einschränkungen** -- einen Agenten auf bestimmte Bot-Namen oder -IDs, Bot-Agententypen, Projekttypen, Auslöserarten, Ereignisse oder Formularschlüssel beschränken
- **Nachrichtenvorlagen** mit Platzhaltern für die nachrichtenbasierten Agenten
- **Zustands-Callbacks** -- CLI-Agenten können Beginn und Ergebnis einer Aufgabe an Sylvode zurückmelden und den Zustand des Issues setzen, über den Sylvode-MCP-Server oder einen einfachen HTTP-Endpunkt
- **WSS-Tunnel** -- eine ausgehende WebSocket-Verbindung zu einer Control Plane, die Aufgaben an den CLI-Agenten schickt
- **Geschlossener MCP-Automatisierungskreislauf** -- KI-Coding-Agenten lesen das Issue und schreiben Ergebnisse über Sylvode-MCP-Tools zurück
- **Agentenspezifische Umgebungsvariablen** für CLI-Executors (`[agents.cli.env_vars]`)
- **Sichere Standardeinstellungen** -- Tunnel-, CLI- und Callback-Pfade sind ausgeschaltet, solange sie nicht per Feature-Flag aktiviert werden, und `SYLVODE_WEBHOOK_SAFE_MODE` schaltet alle drei zwangsweise ab

## Unterstützte Agententypen

| Typ | Zweck | Mechanismus |
|------|---------|-----------|
| `openclaw` | Benachrichtigungen über die OpenClaw-CLI senden (zum Beispiel Signal oder Telegram) | Subprozess |
| `sylvode` | Nachrichten über einen Sylvode-Signal-API-Daemon oder einen CLI-Befehl senden | HTTP-API / Subprozess |
| `webhook` | Den Ereignis-Payload an einen HTTP-Endpunkt weiterleiten, optional signiert | HTTP POST |
| `custom` | Einen Befehl mit der gerenderten Nachricht als letztem Argument ausführen | Subprozess |
| `cli` | Einen KI-Coding-Agenten (`codex`, `claude-code`, `opencode`) auf das Issue ansetzen | Subprozess, im Hintergrund |

## Schnellzugriff

- [Installation](getting-started/installation.md)
- [Schnellstart](getting-started/quickstart.md)
- [Agententypen](agents/index.md)
- [Executor-Referenz](agents/executors.md)
- [WSS-Tunnel](tunnel/index.md)
- [Konfigurationsreferenz](configuration/index.md)
- [Fehlerbehebung](troubleshooting/index.md)

## Repository

Quellcode: [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)

Lizenz: MIT OR Apache-2.0
