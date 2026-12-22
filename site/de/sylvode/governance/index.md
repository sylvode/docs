---
title: Governance-Center
description: "Das Governance-Center von Sylvode bietet Vorschläge, Abstimmungsregeln, Entscheidungsprotokolle, Vertrauenspunkte, Veto und Eskalation, Einsprüche, Wirkungsprüfungen und Audit-Logs für transparente Entscheidungen im Team."
---
# Governance-Center

Das Governance-Center bringt strukturierte Entscheidungsfindung in das Projektmanagement. Es bietet Vorschläge, Abstimmungen, Entscheidungsprotokolle, Vertrauenspunkte, Veto und Eskalation, Einsprüche, Wirkungsprüfungen und Audit-Logs.

## Warum Governance?

- **Entscheidungen sind dokumentiert.** Vorschläge, Stimmen und Entscheidungen werden gespeichert, und Governance-Aktionen werden in ein Audit-Log geschrieben.
- **Regeln sind ausdrücklich.** Jeder Vorschlag nennt seine Abstimmungsregel und seinen Prüfzyklus.
- **Macht ist verteilt.** Veto-Berechtigte können einen Vorschlag stoppen, und der Autor des Vorschlags kann ein Veto zu einer Abstimmung der Veto-Berechtigten der Domäne eskalieren.
- **Beteiligung wird nach bisheriger Leistung gewichtet.** Vertrauenspunkte pro Projekt und Domäne bestimmen das Stimmgewicht jedes Abstimmenden.

## Governance-Module

```mermaid
graph TB
    GOV["Governance Center"]
    GOV --> PROP["Proposals<br/>Draft · Open · Voting"]
    GOV --> VOTE["Voting<br/>Rules · Weighted tally"]
    GOV --> DEC["Decision Records"]
    GOV --> VETO["Veto & Escalation"]
    GOV --> TRUST["Trust Scores<br/>Levels · History · Appeals"]
    GOV --> AUDIT["Audit Logs"]

    PROP --> VOTE
    VOTE --> DEC
    VETO --> PROP
    TRUST --> VOTE
```

| Modul | Beschreibung |
|--------|-------------|
| [Vorschläge](#proposals) | Vorschläge anlegen, diskutieren, einreichen und darüber abstimmen |
| [Abstimmungen & Entscheidungen](#voting) | Abstimmungsregeln, gewichtete Auszählung, Entscheidungsprotokolle, Veto und Eskalation |
| [Vertrauenspunkte](#trust-scores) | Punkte pro Benutzer, Projekt und Domäne, Stufen, Stimmgewichte und Einsprüche |
| Entscheidungsdomänen | Domänen pro Projekt, auf die Vorschläge, Veto-Berechtigte und Vertrauenspunkte bezogen sind |
| Wirkungsprüfungen | Nachträgliche Prüfungen von Entscheidungen mit Teilnehmern |
| Audit-Logs | Aufzeichnung der Governance-Aktionen |

Die Web-UI hat die Seiten **Proposals**, **Governance** (mit **Config** und **Audit logs**), **Proposal templates**, **Impact reviews**, **Trust board** und **Decisions analytics**.

## Datenbanktabellen

Das Governance-Modul speichert seine Daten in diesen Tabellen:

| Tabelle | Zweck |
|-------|---------|
| `proposals` | Vorschlagsdatensätze |
| `proposal_templates` | Wiederverwendbare Vorschlagsvorlagen |
| `proposal_comments` | Diskussion zu Vorschlägen |
| `proposal_issue_links` | Verknüpfungen zwischen Vorschlägen und Issues |
| `votes` | Einzelne Stimmen |
| `decisions` | Entscheidungsprotokolle |
| `decision_domains` | Entscheidungsdomänen |
| `decision_audit_reports` | Audit-Berichte |
| `governance_configs` | Governance-Einstellungen pro Projekt |
| `governance_audit_logs` | Protokoll der Governance-Aktionen |
| `vetoers` | Benutzer mit Vetorecht, pro Projekt und Domäne |
| `veto_events` | Vetos und Eskalationen |
| `appeals` | Einsprüche gegen Änderungen der Vertrauenspunkte |
| `trust_scores` | Aktuelle Vertrauenspunkte |
| `trust_score_logs` | Änderungsverlauf der Vertrauenspunkte |
| `impact_reviews` | Wirkungsprüfungen |
| `impact_metrics` | Kennzahlen der Wirkungsprüfungen |
| `review_participants` | Teilnehmer der Wirkungsprüfungen |
| `feedback_loop_links` | Verknüpfungen von Feedback-Schleifen |

## API-Endpunkte

Alle Pfade sind relativ zu `/api/v1`:

| Kategorie | Pfade | Operationen |
|----------|-------|------------|
| Vorschläge | `/proposals`, `/proposals/{id}`, `/proposals/{id}/submit`, `/proposals/{id}/start-voting`, `/proposals/{id}/archive`, `/proposals/{id}/votes`, `/proposals/{id}/comments`, `/proposals/{id}/issues` | Anlegen, aktualisieren, einreichen, abstimmen, kommentieren, Issues verknüpfen, archivieren |
| Veto | `/proposals/{id}/veto`, `/proposals/{id}/veto/escalation`, `/proposals/{id}/veto/escalation/vote`, `/vetoers` | Veto einlegen, zurückziehen, eskalieren, über Eskalation abstimmen, Veto-Berechtigte verwalten |
| Entscheidungen | `/decisions`, `/decisions/{id}`, `/proposals/{id}/decision`, `/decisions/analytics` | Entscheidungsprotokolle |
| Governance | `/governance/config`, `/governance/audit-logs` | Konfiguration pro Projekt, Audit-Logs |
| Vertrauenspunkte | `/trust-scores`, `/trust-scores/{user_id}`, `/trust-scores/{user_id}/history`, `/trust-scores/appeals` | Punkte, Verlauf, Einsprüche |
| Vorlagen | `/proposal-templates` | Vorschlagsvorlagen |
| Wirkungsprüfungen | `/proposals/{id}/impact-review`, `/impact-reviews` | Wirkungsprüfungen und Teilnehmer |
| Domänen | `/projects/{project_id}/domains`, `/decision-domains` | Entscheidungsdomänen |

Die vollständige Liste finden Sie in der [Endpunkt-Referenz](/de/sylvode/api/#endpoints).

## MCP-Tools

| Tool | Erforderliche Parameter | Beschreibung |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | Vorschläge auflisten; optionale Filter `status`, `proposal_type`, `domain` |
| `proposals.get` | `proposal_id` | Details eines Vorschlags abrufen |
| `proposals.create` | `title`, `content`, `project_id` | Vorschlag im Entwurfszustand anlegen |
| `proposals.create_from_result` | `check_result_id` | Vorschlag aus einem Prüfergebnis anlegen |
| `check_results.create` | `project_id`, `title`, `summary` | Prüfergebnis für eine risikoreiche Aktion festhalten |
| `context.get_governance` | `project_id` | Governance- und Workflow-Kontext eines Projekts |

## Nächste Schritte

- [Vorschläge](#proposals) -- Vorschläge anlegen und verwalten
- [Abstimmungen & Entscheidungen](#voting) -- Abstimmungsregeln und Entscheidungen
- [Vertrauenspunkte](#trust-scores) -- Wie Vertrauenspunkte funktionieren

---

## Vorschläge {#proposals}

Vorschläge sind der Einstiegspunkt für Governance-Entscheidungen in Sylvode. Ein Vorschlag beschreibt eine Änderung oder Entscheidung, die die Mitwirkung des Teams erfordert, und durchläuft einen festen Lebenszyklus vom Entwurf über die Abstimmung bis zur Entscheidung.

### Lebenszyklus eines Vorschlags

```mermaid
graph LR
    DRAFT["draft"] -->|submit| OPEN["open"]
    OPEN -->|start-voting or discussion window ends| VOTING["voting"]
    VOTING -->|voting window ends| APPROVED["approved"]
    VOTING -->|voting window ends| REJECTED["rejected"]
    OPEN -->|veto| VETOED["vetoed"]
    VOTING -->|veto| VETOED
```

| Status | Wie ein Vorschlag dorthin gelangt |
|--------|---------------------------|
| `draft` | Angelegt. Nur Entwürfe können bearbeitet werden. |
| `open` | Der Autor reicht ihn ein (`POST /proposals/{id}/submit`). Das Diskussionsfenster beginnt. |
| `voting` | Der Autor startet die Abstimmung (`POST /proposals/{id}/start-voting`), oder der Worker verschiebt ihn, wenn das Diskussionsfenster abgelaufen ist. |
| `approved` / `rejected` | Der Worker wertet die Abstimmung aus, sobald das Abstimmungsfenster abgelaufen ist, und hält eine Entscheidung fest. |
| `vetoed` | Ein Veto-Berechtigter einer der Domänen des Vorschlags legt ein Veto ein, während dieser `open` oder `voting` ist. |
| `archived` | Der Autor oder ein Administrator archiviert ihn (`POST /proposals/{id}/archive`). |

#### Zyklusvorlagen {#cycle-templates}

Die Zyklusvorlage legt das Diskussions- und das Abstimmungsfenster fest:

| `cycle_template` | Diskussion | Abstimmung |
|------------------|-----------:|-------:|
| `rapid` | 1 Stunde | 1 Stunde |
| `fast` | 24 Stunden | 24 Stunden |
| `standard` | 72 Stunden | 48 Stunden |
| `critical` | 168 Stunden | 72 Stunden |

Wird keine angegeben, hängt der Standard vom Vorschlagstyp ab: `standard` für `architecture` und `resource`, `critical` für `governance`, `rapid` für die übrigen.

### Vorschlag anlegen

#### Über die Web-UI

Öffnen Sie **Proposals** und legen Sie einen neuen Vorschlag mit Titel, Typ, Inhalt und Domänen an.

#### Über die API

```bash
curl -X POST http://localhost:8081/api/v1/proposals \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "title": "Adopt TypeScript for frontend modules",
    "proposal_type": "architecture",
    "content": "Migrate frontend modules from JavaScript to TypeScript for better type safety.",
    "domains": ["frontend"],
    "voting_rule": "simple_majority"
  }'
```

| Feld | Erforderlich | Werte |
|-------|----------|--------|
| `title` | Ja | -- |
| `proposal_type` | Ja | `feature`, `architecture`, `priority`, `resource`, `governance`, `bugfix` |
| `content` | Ja | Text des Vorschlags |
| `domains` | Ja | Mindestens eine Entscheidungsdomäne |
| `voting_rule` | Nein | `simple_majority` (Standard), `absolute_majority`, `consensus` |
| `cycle_template` | Nein | `rapid`, `fast`, `standard`, `critical` |
| `template_id` | Nein | Eine Vorschlagsvorlage, aus der die Felder befüllt werden |
| `workspace_id` | Nein | Nur nötig, wenn er sich weder aus der Vorlage noch aus dem einzigen Arbeitsbereich des Autors ableiten lässt |

#### Über MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "proposals.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "title": "Adopt TypeScript for frontend modules",
      "content": "Migrate frontend modules from JavaScript to TypeScript."
    }
  }
}
```

### Vorschlagsvorlagen

Vorlagen vereinheitlichen Vorschläge pro Projekt. Eine Vorlage hat einen `name`, optional eine `description` und einen `template_type`, einen JSON-`content` sowie die Flags `is_default` / `is_active`. Sie werden unter `/api/v1/proposal-templates` und auf der Seite **Proposal templates** verwaltet. Mit einer inaktiven Vorlage kann kein Vorschlag angelegt werden.

### Vorschläge mit Issues verknüpfen

`POST /api/v1/proposals/{id}/issues` mit einer `issue_id` verknüpft ein Issue mit einem Vorschlag; `GET` listet die verknüpften Issues auf, und `DELETE /api/v1/proposals/{proposal_id}/issues/{issue_id}` entfernt eine Verknüpfung. Verknüpfungen werden in `proposal_issue_links` gespeichert.

### Kommentare zu Vorschlägen

Jeder Vorschlag hat einen eigenen Diskussionsstrang, getrennt von Issue-Kommentaren. Ein Kommentar hat einen `content` und einen `comment_type`: `support`, `concern`, `objection`, `amendment` oder `general`.

```bash
curl -X POST http://localhost:8081/api/v1/proposals/<proposal_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"comment_type": "concern", "content": "What about the build time?"}'
```

### MCP-Tools

| Tool | Erforderliche Parameter | Beschreibung |
|------|---------------------|-------------|
| `proposals.list` | `project_id` | Vorschläge auflisten; optionale Filter `status`, `proposal_type`, `domain` |
| `proposals.get` | `proposal_id` | Details eines Vorschlags abrufen |
| `proposals.create` | `title`, `content`, `project_id` | Vorschlag im Entwurfszustand anlegen |
| `proposals.create_from_result` | `check_result_id` | Vorschlag aus einem Prüfergebnis anlegen |

### Nächste Schritte

- [Abstimmungen & Entscheidungen](#voting) -- Wie Stimmen gezählt und Entscheidungen festgehalten werden
- [Vertrauenspunkte](#trust-scores) -- Wie Vertrauenspunkte die Stimmgewichte bestimmen
- [Governance-Überblick](/de/sylvode/governance/) -- Alle Governance-Module

---

## Abstimmungen & Entscheidungen {#voting}

Die Abstimmung entscheidet über das Ergebnis eines Governance-Vorschlags. Jeder Vorschlag nennt seine **Abstimmungsregel**; Stimmen werden nach den Vertrauenspunkten der Abstimmenden gewichtet; und wenn das Abstimmungsfenster endet, wertet der Worker die Abstimmung aus und hält eine **Entscheidung** fest.

### Ablauf der Abstimmung

1. Der Vorschlag geht in den Status `voting` über, entweder wenn sein Autor die Abstimmung startet oder wenn der Worker ihn nach dem Diskussionsfenster verschiebt (siehe [Vorschläge](#cycle-templates)).
2. Teilnehmer geben ihre Stimme ab: `yes`, `no` oder `abstain`, optional mit Begründung. Solange die Abstimmung läuft, kann eine Stimme zurückgezogen werden.
3. Ist das Abstimmungsfenster abgelaufen, zählt der Worker die Stimmen aus, wendet die Abstimmungsregel an und setzt den Vorschlag auf `approved` oder `rejected`.
4. Ein Entscheidungsprotokoll mit dem Ergebnis wird angelegt.

Stimmen, die nach Ablauf des Abstimmungsfensters abgegeben werden, werden abgelehnt, auch wenn der Worker den Vorschlag noch nicht ausgewertet hat.

```bash
# Cast a vote
curl -X POST http://localhost:8081/api/v1/proposals/<proposal_id>/votes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"choice": "yes", "reason": "Improves type safety"}'

# Withdraw your vote
curl -X DELETE http://localhost:8081/api/v1/proposals/<proposal_id>/votes/mine \
  -H "Authorization: Bearer <token>"
```

### Abstimmungsregeln

| `voting_rule` | Angenommen, wenn |
|---------------|---------------|
| `simple_majority` (Standard) | Gewichtete Ja-Stimmen größer sind als gewichtete Nein-Stimmen |
| `absolute_majority` | Gewichtete Ja-Stimmen mindestens 67 % der gewichteten Ja- plus Nein-Stimmen ausmachen |
| `consensus` | Gewichtete Ja-Stimmen mindestens 80 % der gewichteten Ja- plus Nein-Stimmen ausmachen |

Enthaltungen werden gezählt, fließen aber nicht gewichtet in das Ergebnis ein. Ein Vorschlag ohne jede Ja- oder Nein-Stimme wird abgelehnt.

### Gewichtete Stimmen

Jede Stimme zählt mit dem Stimmgewicht des Abstimmenden, das aus seinen Vertrauenspunkten im Projekt (und in den Domänen) des Vorschlags stammt und zwischen 0,5 und 2,0 liegt. Wie das Gewicht ermittelt wird, beschreibt [Vertrauenspunkte](#trust-scores).

### Governance-Konfiguration {#governance-configuration}

Governance-Einstellungen werden **pro Projekt** gespeichert und mit `GET` / `PUT /api/v1/governance/config` (mit `project_id`) oder auf der Seite **Governance → Config** gelesen bzw. geschrieben:

| Feld | Beschreibung |
|-------|-------------|
| `review_required` | Boolesche Prüfeinstellung, die auch im Governance-Kontext des Projekts gemeldet wird |
| `auto_review_days` | Tage nach dem Ende der Abstimmung, nach denen die Wirkungsprüfung eines Vorschlags fällig wird (`>= 0`; `30`, wenn keine Konfiguration existiert) |
| `review_reminder_days` | Einstellung für Prüferinnerungen in Tagen (`>= 0`) |
| `audit_report_cron` | Zeitplan der Audit-Berichte |
| `trust_update_mode` | Modus für die Aktualisierung der Vertrauenspunkte, eine Zeichenkette mit höchstens 30 Zeichen |
| `config` | Zusätzliche JSON-Einstellungen |

```bash
curl -X PUT http://localhost:8081/api/v1/governance/config \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"project_id": "<project_uuid>", "review_required": true, "auto_review_days": 7}'
```

Abstimmungsschwellen sind keine Konfigurationseinstellungen: Sie ergeben sich aus `voting_rule` und `cycle_template` jedes Vorschlags.

### Entscheidungsprotokolle

Wenn der Worker eine Abstimmung auswertet, legt er ein **Entscheidungsprotokoll** an mit:

- dem Vorschlag
- dem Ergebnis (`approved` oder `rejected`)
- der Zustimmungsquote
- der Gesamtzahl der Stimmen sowie der Ja-, Nein- und Enthaltungsstimmen
- dem Zeitpunkt der Entscheidung

Es gibt keine Endpunkte, um ein Entscheidungsprotokoll zu bearbeiten oder zu löschen.

```bash
# List decisions
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/decisions

# Get a specific decision
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/decisions/<decision_id>

# The decision of one proposal
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/proposals/<proposal_id>/decision
```

### Veto und Eskalation {#veto-and-escalation}

Veto-Berechtigte werden pro Projekt und Entscheidungsdomäne ernannt (`POST /api/v1/vetoers` mit `user_id`, `project_id`, `domain`).

1. **Veto.** Ein Veto-Berechtigter einer der Domänen des Vorschlags legt gegen einen Vorschlag im Status `open` oder `voting` mit Begründung ein Veto ein (`POST /api/v1/proposals/{id}/veto`). Der Vorschlag wird `vetoed`. Der Veto-Berechtigte kann ein aktives Veto zurückziehen (`DELETE`).
2. **Eskalation.** Nur der Autor des Vorschlags kann ein aktives Veto eskalieren (`POST /api/v1/proposals/{id}/veto/escalation`).
3. **Eskalationsabstimmung.** Innerhalb von 48 Stunden nach der Eskalation stimmen die Veto-Berechtigten der Domäne des Vetos darüber ab, ob es aufgehoben oder bestätigt wird (`POST /api/v1/proposals/{id}/veto/escalation/vote` mit `{"overturn": true}` oder `false`). Haben mindestens zwei Drittel der Veto-Berechtigten dieser Domäne für die Aufhebung gestimmt, wird das Veto aufgehoben, und der Vorschlag kehrt zu `voting` zurück, wenn sein Abstimmungsfenster noch offen ist, andernfalls zu `open`.

### Audit-Logs

Governance-Aktionen wie Änderungen an Vorschlägen und an der Konfiguration werden mit Akteur, Aktion, Ressource sowie altem und neuem Wert in `governance_audit_logs` geschrieben:

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/governance/audit-logs?project_id=<project_uuid>"
```

Filter: `project_id`, `action`, `resource_type`, `actor_id`, `start_at`, `end_at`, dazu `page` und `per_page`.

### Entscheidungsdomänen

Entscheidungsdomänen kategorisieren Vorschläge pro Projekt (zum Beispiel „architecture“ oder „process“). Veto-Berechtigte und Vertrauenspunkte sind auf Domänen bezogen. Domänen werden unter `/api/v1/projects/{project_id}/domains` verwaltet.

### Nächste Schritte

- [Vertrauenspunkte](#trust-scores) -- Wie Stimmgewichte ermittelt werden
- [Vorschläge](#proposals) -- Der Lebenszyklus eines Vorschlags
- [Governance-Überblick](/de/sylvode/governance/) -- Alle Governance-Module

---

## Vertrauenspunkte {#trust-scores}

Vertrauenspunkte erfassen die Governance-Bilanz jedes Teilnehmers. Eine Punktzahl wird pro Benutzer, pro Projekt und pro Domäne geführt (mit `global` als projektweiter Domäne), für menschliche und KI-Teilnehmer gleichermaßen. Die Punktzahl bestimmt eine **Vertrauensstufe** und das **Stimmgewicht**, das bei der Auszählung verwendet wird.

### Wie sich Punktzahlen ändern

Neue Punktzahlen beginnen bei **100**. Bei diesen Ereignissen ändern sich die Punkte:

| Ereignis | Wirkung |
|-------|--------|
| Ein Vorschlag wird angenommen | Der Autor erhält 2 Punkte |
| Ein Vorschlag wird abgelehnt | Der Autor verliert 1 Punkt |
| Ein Einspruch wird angenommen | Die angefochtene Änderung wird rückgängig gemacht |
| Eine Wirkungsprüfung wird abgeschlossen | Die Punktzahl ändert sich um das Delta der Prüfung |

Eine Punktzahl fällt nie unter 0. Jede Änderung wird in `trust_score_logs` geschrieben.

### Stufen und Stimmgewicht

| Punktzahl | Stufe |
|-------|-------|
| unter 50 | `observer` |
| 50 bis 99 | `advisor` |
| 100 bis 199 | `voter` |
| 200 bis 299 | `vetoer` |
| 300 und mehr | `autonomous` |

Die Stufe ist eine Bezeichnung der Punktzahl; das Vetorecht selbst wird pro Projekt und Domäne über `/api/v1/vetoers` vergeben (siehe [Veto und Eskalation](#veto-and-escalation)).

Das Stimmgewicht ist `1 + (score - 100) / 200`, begrenzt auf den Bereich 0,5 bis 2,0. Eine Punktzahl von 100 ergibt ein Gewicht von 1,0, eine Punktzahl von 0 ergibt 0,5, und eine Punktzahl von 300 oder mehr ergibt 2,0.

Bei der Auswertung einer Abstimmung wird das Gewicht jedes Abstimmenden aus seinen Vertrauenspunkten im Projekt des Vorschlags ermittelt, und zwar anhand der Domänen des Vorschlags, sofern er welche hat, andernfalls anhand der `global`-Punktzahl. Siehe [Abstimmungen & Entscheidungen](#voting).

### Vertrauenspunkte ansehen

#### Über die Web-UI

Die Seite **Trust board** listet die Punktzahlen auf, und die Vertrauensseite jedes Benutzers zeigt seine Punktzahl und deren Verlauf.

#### Über die API

```bash
# List trust scores
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/trust-scores

# One user's trust scores
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/trust-scores/<user_id>

# One user's score history
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/trust-scores/<user_id>/history
```

`GET /api/v1/trust-scores/{user_id}/{domain}` liefert die Punktzahl in einer Domäne.

### Verlauf der Vertrauenspunkte

Jeder Eintrag in `trust_score_logs` enthält den Benutzer, die alte und die neue Punktzahl, den Grund und den Zeitpunkt der Änderung. Einsprüche beziehen sich auf diese Einträge.

### Einsprüche

Ein Teilnehmer, der eine Änderung seiner Punktzahl für falsch hält, kann Einspruch einlegen:

1. Suchen Sie die Änderung im Punkteverlauf; jeder Eintrag hat eine ID.
2. Legen Sie einen Einspruch mit dieser `log_id`, einer Begründung und optionalen Belegen ein.
3. Ein Prüfer setzt den Einspruch auf `accepted` oder `rejected`, optional mit einer Notiz. Ein angenommener Einspruch macht die angefochtene Änderung der Punktzahl rückgängig.

```bash
# File an appeal
curl -X POST http://localhost:8081/api/v1/trust-scores/appeals \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"log_id": 123, "reason": "The rejected proposal was a test entry."}'

# Review an appeal
curl -X PATCH http://localhost:8081/api/v1/trust-scores/appeals/<appeal_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"status": "accepted", "review_note": "Confirmed."}'
```

Einsprüche werden mit `GET /api/v1/trust-scores/appeals` (Filter `status` und `mine`) und auf der Seite **Appeals** aufgelistet.

### Wirkungsprüfungen

Eine Wirkungsprüfung bewertet einen entschiedenen Vorschlag im Nachhinein. Sie wird eine konfigurierbare Anzahl von Tagen nach dem Ende der Abstimmung fällig (`auto_review_days` in der [Governance-Konfiguration](#governance-configuration)), hat Teilnehmer und Kennzahlen, und ihr Abschluss kann Vertrauenspunkte verändern. Wirkungsprüfungen werden unter `/api/v1/proposals/{id}/impact-review` und `/api/v1/impact-reviews` verwaltet.

### Nächste Schritte

- [Abstimmungen & Entscheidungen](#voting) -- Wie Gewichte angewendet werden
- [Vorschläge](#proposals) -- Der Lebenszyklus eines Vorschlags
- [Governance-Überblick](/de/sylvode/governance/) -- Alle Governance-Module
