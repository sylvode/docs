---
title: Installation
description: "Sylvode mit Docker Compose (scripts/start.sh) oder Podman installieren oder die Rust-Binaries und das SvelteKit-Frontend aus dem Quellcode bauen."
---

# Installation

Sylvode lässt sich mit Docker Compose über `scripts/start.sh`, mit Podman oder aus dem Quellcode installieren. Der Compose-Weg führt am schnellsten zu einer vollständigen Instanz.

::: tip Empfohlen
`scripts/start.sh` erzeugt die Konfiguration, baut die Release-Binaries und startet alle Dienste (PostgreSQL, API, Worker, MCP-Server, Frontend) mit `docker compose`.
:::

## Voraussetzungen {#prerequisites}

| Anforderung | Benötigt für | Hinweise |
|-------------|------------|-------|
| Docker mit dem Plugin `docker compose` oder Podman | Compose-Installation | `scripts/start.sh` ruft `docker compose` auf |
| Rust-Toolchain | Compose-Installation und Build aus dem Quellcode | `scripts/start.sh` führt `cargo build --workspace --release` auf dem Host aus, und `Dockerfile.prebuilt` kopiert diese Binaries in die Images. `rust-toolchain.toml` legt Rust 1.97.1 fest |
| Python 3 mit `tomllib` (3.11+) | Compose-Installation | `scripts/start.sh` prüft damit die erzeugten Dateien |
| `curl` | Compose-Installation | Wird verwendet, um zu warten, bis die Dienste antworten |
| Bun | Build des Frontends aus dem Quellcode | Das Compose-Frontend-Image baut mit Bun im Container |
| PostgreSQL 16 | Build aus dem Quellcode | Der Compose-Stack nutzt das Image `postgres:16` |

## Methode 1: Docker Compose (empfohlen) {#method-1-docker-compose-recommended}

Klonen Sie das Repository und führen Sie das Startskript aus:

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

Beim ersten Lauf geht das Skript so vor:

1. Es legt `.env` aus `.env.example` mit einem zufälligen `POSTGRES_PASSWORD` an. Diese Datei wird nur von `docker compose` und dem PostgreSQL-Image gelesen.
2. Es erzeugt `config/sylvode.compose.toml` (gelesen von API und Worker) und `config/sylvode.compose.mcp.toml` (gelesen vom MCP-Server) mit zufälligen lokalen Bootstrap-Geheimnissen, ohne diese auszugeben.
3. Es prüft beide Dateien und `.env`.
4. Es baut die Release-Binaries und führt `docker compose up -d --build` aus.
5. Es wartet, bis API, MCP-Server und Frontend antworten, und gibt dann ihre URLs aus.

Die erzeugten Dateien enthalten echte Geheimnisse: Ersetzen Sie die Bootstrap-Werte vor dem Produktiveinsatz und committen Sie sie niemals.

Die Compose-Datei definiert diese Dienste:

| Dienst | Veröffentlichter Port | Beschreibung |
|---------|----------------|-------------|
| `postgres` | keiner (nur Compose-Netzwerk) | PostgreSQL 16; Datenbank und Rolle `openpr` |
| `api` | `8081` (Container-Port `8080`) | REST-API |
| `worker` | keiner | Hintergrund-Pipelines |
| `mcp-server` | `8090` | MCP-Server, HTTP-Transport |
| `frontend` | `3000` (Container-Port `80`) | Web-UI auf nginx; leitet `/api` an die API weiter |
| `webhook` | `9090`, nur mit dem Profil `connectors` | Optionaler [Sylvode Webhook](/de/sylvode-webhook/)-Empfänger |

Ports werden auf `127.0.0.1` veröffentlicht, sofern `SYLVODE_BIND_HOST` nichts anderes vorgibt; die Compose-Variablen finden Sie unter [Konfiguration](../configuration/#docker-compose-variables).

Dienste prüfen:

```bash
docker compose ps
```

Das Skript akzeptiert außerdem eine dieser Optionen:

| Option | Wirkung |
|--------|--------|
| `--check-config` | Fehlende Dateien erzeugen, die Konfigurationsdateien und `.env` prüfen und dann beenden, ohne etwas zu starten |
| `--pull` | Vor dem Bauen `docker compose pull` ausführen |
| `--no-build` | `cargo build` überspringen und bereits in `target/release` vorhandene Binaries verwenden (`api`, `worker`, `mcp-server`) |

::: warning Erstes Konto
Die Web-UI hat keine Registrierungsseite. Das erste Konto wird mit `POST /api/v1/auth/register` angelegt, solange die Datenbank keine Benutzer enthält, und wird zum Systemadministrator. Tun Sie dies, bevor die API für andere erreichbar ist; siehe den [Schnellstart](./quickstart).
:::

## Methode 2: Podman

`scripts/start.sh` führt `docker compose` aus. Stellen Sie auf einem Podman-Host daher einen `docker`-Befehl bereit, der Podman ansteuert (zum Beispiel das Kompatibilitätspaket `podman-docker`), zusammen mit einem Compose-Provider. Mit podman-compose sorgt `SYLVODE_COMPOSE_STAGED=1` dafür, dass das Skript einmal baut und die Dienste dann einzeln in Abhängigkeitsreihenfolge startet:

```bash
SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh
```

::: tip DNS im Frontend-Container
Das nginx des Frontends löst den Dienst `api` zum Zeitpunkt der Anfrage auf. Sein Resolver wird beim Containerstart aus der containereigenen `/etc/resolv.conf` geschrieben und funktioniert daher in Docker- wie in Podman-Netzwerken, ohne das Image anzupassen.
:::

Unter rootless Podman warnt `scripts/start.sh`, wenn `./uploads` im Container nicht uid 1000 gehört, und gibt den Befehl `podman unshare chown` aus, der das behebt.

## Methode 3: Build aus dem Quellcode

### Backend

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
cargo build --workspace --release
```

Die Binaries liegen in `target/release/`:

- `api` -- REST-API-Server
- `worker` -- Hintergrund-Worker
- `mcp-server` -- MCP-Server (und der alte CLI-Name)
- `sylvode` -- das Kommandozeilenwerkzeug
- `list-tools` -- gibt die MCP-Tool-Registry aus

### Datenbank

`scripts/dev-up.sh` startet nur den PostgreSQL-Dienst von Compose und veröffentlicht ihn auf `127.0.0.1:5432`. Sie können auch Ihr eigenes PostgreSQL 16 mit einer Datenbank und Rolle namens `openpr` verwenden.

Die SQL-Dateien in `migrations/` werden in das API-Binary einkompiliert, und die API wendet fehlende davon beim Start der Reihe nach an. Ein manueller Migrationsschritt ist nicht nötig.

### Konfiguration

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

Setzen Sie mindestens `database.url` und `auth.jwt_secret` für API und Worker sowie den Abschnitt `[mcp]` für den MCP-Server. Ein Lauf auf dem Host erreicht PostgreSQL über den veröffentlichten Port; `database.url` muss daher `localhost` nennen, nicht den Compose-Hostnamen `postgres`. Siehe die [Konfigurationsreferenz](../configuration/).

### Frontend

```bash
cd frontend
bun install
bun run build
```

Das Build-Ergebnis ist eine statische Single-Page-App in `frontend/build/`. Liefern Sie sie mit einem Webserver aus, der außerdem `/api` an die API weiterleitet, wie es die mitgelieferte `frontend/nginx.conf` tut.

### Dienste starten

```bash
# Terminal 1: API server (listens on server.bind_addr, default 0.0.0.0:8081)
./target/release/api --config config/sylvode.toml

# Terminal 2: worker
./target/release/worker --config config/sylvode.toml

# Terminal 3: MCP server over HTTP (default bind address 127.0.0.1:8090)
./target/release/mcp-server serve --config config/sylvode.toml --transport http
```

`--config` ist optional: Jedes Binary sucht relativ zu seinem Arbeitsverzeichnis nach `config/sylvode.toml`.

## Installation prüfen

```bash
# API health check
curl http://localhost:8081/health

# MCP server health check (the only MCP path that needs no bot token)
curl http://localhost:8090/health

# Frontend
curl -s http://localhost:3000 | head -5
```

Öffnen Sie dann `http://localhost:3000` in Ihrem Browser.

## Deinstallation

### Docker Compose

```bash
cd sylvode
bash scripts/stop.sh     # docker compose down
bash scripts/clean.sh    # docker compose down -v: also deletes the database volume, asks for confirmation
```

### Build aus dem Quellcode

```bash
# Stop the running processes, then remove the build output
cargo clean
```

## Nächste Schritte

- [Schnellstart](./quickstart) -- Ersten Administrator, Arbeitsbereich und Projekt anlegen
- [Docker-Bereitstellung](../deployment/docker) -- Der Compose-Stack im Detail
- [Produktionsbereitstellung](../deployment/production) -- Reverse-Proxy, Geheimnisse und Backups
