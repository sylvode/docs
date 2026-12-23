---
title: Sylvode-Überblick
description: "Sylvode ist eine Open-Source-Plattform für Projektmanagement mit integrierter Governance, universellen Geschäftsformularen, WASM-Plugins, kollaborativen Flow-Seiten und einem MCP-Server für KI-Agenten. Gebaut mit Rust (Axum + SeaORM), SvelteKit und PostgreSQL."
---
# Sylvode

> Sylvode hieß früher OpenPR. Unter [Migration von OpenPR](/de/sylvode/getting-started/installation#migrating-from-openpr) finden Sie die umbenannten Namen und das Kompatibilitätsfenster.

**Sylvode** ist eine selbst gehostete Open-Source-Plattform für Projektmanagement für Teams, die transparente Governance, KI-gestützte Abläufe und volle Kontrolle über ihre Projektdaten wollen. Sie verbindet Issue-Tracking, Sprints, ein Kanban-Board und ein Governance-Center -- Vorschläge, Abstimmungen, Vertrauenspunkte, Veto und Eskalation -- mit einer universellen Engine für Geschäftsformulare, WASM-Plugins und Flow, einem kollaborativen Raum aus Seiten, Navigatoren und Collections.

Das Backend ist in **Rust** (Axum + SeaORM) geschrieben, das Frontend in **SvelteKit**, und die Daten liegen in **PostgreSQL**. Sylvode stellt eine REST-API unter `/api/v1` bereit sowie einen integrierten MCP-Server mit 189 Tools über drei Transporte (HTTP, stdio, SSE), sodass KI-Assistenten wie Claude, Codex oder Cursor direkt darin arbeiten können.

## Warum Sylvode?

- **Selbst gehostet und prüfbar.** Ihre Projektdaten bleiben auf Ihrer Infrastruktur, und Governance-Aktionen werden in ein Audit-Log geschrieben.
- **Governance eingebaut.** Vorschläge, Abstimmungsregeln, Entscheidungsprotokolle, Vertrauenspunkte, Vetos, Eskalationen, Einsprüche und Wirkungsprüfungen sind Kernmodule mit REST-Endpunkten.
- **KI-nativ.** Bot-Tokens des Arbeitsbereichs, KI-Teilnehmer, KI-Aufgabenverteilung und ein MCP-Server erlauben Agenten, dieselben Daten zu lesen und zu schreiben wie Menschen, und jeder Bot-Aufruf wird dem Bot zugeordnet, der ihn ausgeführt hat.
- **Eine Konfigurationsdatei.** Die Binaries `api`, `worker` und `mcp-server` lesen jede Einstellung aus einer TOML-Datei und keine Umgebungsvariablen.

## Hauptfunktionen

| Kategorie | Funktionen |
|----------|----------|
| **Projektmanagement** | Arbeitsbereiche, Projekte, Issues (Work Items), Kanban-Board, Sprints, Labels, Kommentare, Datei-Uploads, Aktivitätsfeed, Benachrichtigungen, Suche |
| **Governance** | Vorschläge, Abstimmungsregeln, Entscheidungsprotokolle, Veto und Eskalation, Vertrauenspunkte und Einsprüche, Vorschlagsvorlagen, Wirkungsprüfungen, Audit-Logs |
| **Geschäftsdaten** | Universelle Formulare mit Datensätzen, Ansichten, Berechtigungen, Import/Export und Anhängen; Projekttypen und Szenariovorlagen; WASM-Plugins |
| **Flow** | Kollaborative Seiten, Navigatoren und Collections mit Datensätzen, pro Arbeitsbereich aktivierbar |
| **KI-Integration** | Bot-Tokens des Arbeitsbereichs (Präfix `opr_`), KI-Teilnehmer, KI-Aufgaben, MCP-Server (189 Tools, 3 Transporte), HMAC-signierte Webhooks |
| **Authentifizierung** | JWT-Access- und Refresh-Tokens, Bot-Tokens, Systemrollen (`admin`, `user`), Arbeitsbereichsrollen (`owner`, `admin`, `member`) |
| **Bereitstellung** | Docker Compose oder Podman, PostgreSQL 16, beliebiger Reverse-Proxy vor dem Frontend |

## Architektur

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

Die gezeigten Ports sind die Host-Ports, die die mitgelieferte `docker-compose.yml` standardmäßig auf `127.0.0.1` veröffentlicht. Die `sylvode`-CLI spricht für ihre Flow-Befehle direkt mit der API und für ihre Arbeitsbereichsbefehle über die MCP-Tool-Schicht.

## Technologie-Stack

| Schicht | Technologie |
|-------|-----------|
| **Backend** | Rust (Edition 2024), Axum, SeaORM, PostgreSQL 16 |
| **Frontend** | SvelteKit 2, Svelte 5, Tailwind CSS 4, gebaut mit Bun |
| **MCP** | JSON-RPC 2.0 über HTTP, stdio und SSE |
| **Auth** | JWT (Access + Refresh) und Bot-Tokens des Arbeitsbereichs (`opr_`) |
| **Bereitstellung** | Docker Compose oder Podman, nginx im Frontend-Image |

## Schnellstart

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

`scripts/start.sh` erzeugt beim ersten Lauf die Konfigurationsdateien, baut die Release-Binaries und startet den Stack mit `docker compose`. Sobald es meldet, dass alle Dienste antworten, sind sie hier erreichbar:

- Frontend: `http://localhost:3000`
- API: `http://localhost:8081`
- MCP-Server: `http://localhost:8090`

Die Web-UI hat keine Registrierungsseite. Legen Sie das erste Konto, das zum Systemadministrator wird, über die API an, wie im [Schnellstart](/de/sylvode/getting-started/installation#quickstart) gezeigt.

Alle Bereitstellungsmethoden finden Sie in der [Installationsanleitung](/de/sylvode/getting-started/installation).

## Dokumentationsbereiche

| Bereich | Beschreibung |
|---------|-------------|
| [Installation](/de/sylvode/getting-started/installation) | Docker Compose, Podman und Builds aus dem Quellcode |
| [Schnellstart](/de/sylvode/getting-started/installation#quickstart) | Erster Administrator, Arbeitsbereich, Projekt und Issues |
| [Migration von OpenPR](/de/sylvode/getting-started/installation#migrating-from-openpr) | Umbenannte Namen, Kompatibilitätsfenster und Upgrade-Schritte |
| [Arbeitsbereichsverwaltung](/de/sylvode/workspace/) | Arbeitsbereiche, Projekte, Mitglieder und Bot-Tokens |
| [Issues & Tracking](/de/sylvode/issues/) | Issues, Workflow-Zustände, Sprints und Labels |
| [Governance-Center](/de/sylvode/governance/) | Vorschläge, Abstimmungen, Entscheidungen und Vertrauenspunkte |
| [REST-API](/de/sylvode/api/) | Authentifizierung, Endpunkte und Antwortformat |
| [MCP-Server](/de/sylvode/mcp-server/) | Transporte, Authentifizierung, Tools und Ressourcen |
| [CLI](/de/sylvode/cli/) | Das Kommandozeilenwerkzeug `sylvode` |
| [Konfiguration](/de/sylvode/configuration/) | Die TOML-Konfigurationsdatei |
| [Bereitstellung](/de/sylvode/deployment/#docker) | Docker- und Produktionsbereitstellung |
| [Fehlerbehebung](/de/sylvode/troubleshooting/) | Häufige Probleme und Lösungen |

## Verwandte Projekte

| Repository | Beschreibung |
|------------|-------------|
| [sylvode](https://github.com/sylvode/sylvode) | Sylvode-Kernplattform (dieses Projekt) |
| [openpr-webhook](https://github.com/sylvode/sylvode) | Sylvode Webhook, ein Empfänger, der Sylvode-Webhook-Zustellungen an Agenten weiterleitet |
| [prx](https://github.com/sylvode/prx) | Framework für KI-Assistenten |
| [memory](https://github.com/sylvode/memory) | Lokales MCP-Gedächtnis für Coding-Agenten |

## Projektinformationen

- **Lizenz:** MIT OR Apache-2.0
- **Sprache:** Rust (Edition 2024)
- **Repository:** [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)
- **Rust-Toolchain:** durch `rust-toolchain.toml` auf 1.100.1 festgelegt
- **Frontend:** SvelteKit, gebaut mit Bun
