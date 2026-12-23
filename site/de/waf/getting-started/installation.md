---
title: Installation
description: "WAF mit Docker Compose, Cargo oder durch Erstellen aus dem Quellcode installieren. Enthält Voraussetzungen, Plattformhinweise und Installations-Verifizierung."
---
# Installation

WAF unterstützt drei Installationsmethoden. Wählen Sie die, die am besten zu Ihrem Workflow passt.

::: tip Empfohlen
**Docker Compose** ist der schnellste Weg für den Einstieg. Es startet WAF, PostgreSQL und die Admin-UI mit einem einzigen Befehl.
:::

## Voraussetzungen

| Anforderung | Minimum | Hinweise |
|-------------|---------|---------|
| Betriebssystem | Linux (x86_64, aarch64), macOS (12+) | Windows via WSL2 |
| PostgreSQL | 16+ | Im Docker Compose enthalten |
| Rust (nur Quellcode-Build) | 1.95 | Nicht benötigt für Docker-Installation |
| Node.js (nur Admin-UI-Build) | 18+ | Nicht benötigt für Docker-Installation |
| Docker | 20.10+ | Oder Podman 3.0+ |
| Festplattenspeicher | 500 MB | ~100 MB Binärdatei + ~400 MB PostgreSQL-Daten |
| RAM | 512 MB | 2 GB+ empfohlen für Produktion |

## Methode 1: Docker Compose (Empfohlen)

Repository klonen und alle Dienste mit Docker Compose starten:

```bash
git clone https://github.com/sylvode/waf
cd waf

# Umgebungsvariablen in docker-compose.yml überprüfen und bearbeiten
# (Datenbankpasswort, Admin-Anmeldedaten, Lausch-Ports)
docker compose up -d
```

Dies startet drei Container:

| Container | Port | Beschreibung |
|-----------|------|-------------|
| `waf` | `80`, `443` | Reverse-Proxy (HTTP + HTTPS) |
| `waf` | `9527` | Admin-API + Vue 3 UI |
| `postgres` | `5432` | PostgreSQL 16-Datenbank |

Bereitstellung verifizieren:

```bash
# Container-Status prüfen
docker compose ps

# Health-Endpunkt prüfen
curl http://localhost:9527/health
```

Die Admin-UI unter `http://localhost:9527` öffnen und sich mit den Standard-Anmeldedaten anmelden: `admin` / `admin`.

::: warning Standard-Passwort ändern
Das Standard-Admin-Passwort sofort nach der ersten Anmeldung ändern. Gehen Sie zu **Einstellungen > Konto** in der Admin-UI oder verwenden Sie die API.
:::

### Docker Compose mit Podman

Wenn Sie Podman anstelle von Docker verwenden:

```bash
podman-compose up -d --build
```

::: info Podman DNS
Bei der Verwendung von Podman ist die DNS-Resolver-Adresse für die Inter-Container-Kommunikation `10.89.0.1` anstatt Dockers `127.0.0.11`. Die enthaltene `docker-compose.yml` handhabt dies automatisch.
:::

## Methode 2: Cargo-Installation

Wenn Sie Rust installiert haben, können Sie WAF aus dem Repository installieren:

```bash
git clone https://github.com/sylvode/waf
cd waf
cargo build --release
```

Die Binärdatei befindet sich unter `target/release/prx-waf`. In Ihren PATH kopieren:

```bash
sudo cp target/release/prx-waf /usr/local/bin/prx-waf
```

::: warning Build-Abhängigkeiten
Cargo-Build kompiliert native Abhängigkeiten. Unter Debian/Ubuntu benötigen Sie möglicherweise:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
Unter macOS sind Xcode Command Line Tools erforderlich:
```bash
xcode-select --install
```
:::

### Datenbank-Einrichtung

WAF benötigt eine PostgreSQL 16+-Datenbank:

```bash
# Datenbank und Benutzer erstellen
createdb prx_waf
createuser prx_waf

# Migrationen ausführen
./target/release/prx-waf -c configs/default.toml migrate

# Standard-Admin-Benutzer erstellen (admin/admin)
./target/release/prx-waf -c configs/default.toml seed-admin
```

### Server starten

```bash
./target/release/prx-waf -c configs/default.toml run
```

Dies startet den Reverse-Proxy auf den Ports 80/443 und die Admin-API auf Port 9527.

## Methode 3: Aus dem Quellcode erstellen (Entwicklung)

Für Entwicklung mit Live-Reload der Admin-UI:

```bash
git clone https://github.com/sylvode/waf
cd waf

# Rust-Backend erstellen
cargo build

# Admin-UI erstellen
cd web/admin-ui
npm install
npm run build
cd ../..

# Entwicklungsserver starten
cargo run -- -c configs/default.toml run
```

### Admin-UI für Produktion erstellen

```bash
cd web/admin-ui
npm install
npm run build
```

Die erstellten Dateien werden bei der Kompilierung in die Rust-Binärdatei eingebettet und vom API-Server bereitgestellt.

## systemd-Dienst

Für Produktionsbereitstellungen auf Bare-Metal einen systemd-Dienst erstellen:

```ini
# /etc/systemd/system/prx-waf.service
[Unit]
Description=WAF Web Application Firewall
After=network.target postgresql.service

[Service]
Type=simple
User=waf
ExecStart=/usr/local/bin/prx-waf -c /etc/waf/config.toml run
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now prx-waf
sudo systemctl status prx-waf
```

## Installation verifizieren

Nach der Installation verifizieren, dass WAF läuft:

```bash
# Health-Endpunkt prüfen
curl http://localhost:9527/health

# Admin-UI prüfen
curl -s http://localhost:9527 | head -5
```

In der Admin-UI unter `http://localhost:9527` anmelden, um zu überprüfen, ob das Dashboard korrekt lädt.

## Nächste Schritte

- [Schnellstart](#quickstart) -- Ihre erste Anwendung in 5 Minuten schützen
- [Konfiguration](/de/waf/configuration/) -- WAF-Einstellungen anpassen
- [Regel-Engine](/de/waf/rules/) -- Erkennungspipeline verstehen

---

## Schnellstart {#quickstart}

Diese Anleitung führt Sie in unter 5 Minuten von null zu einer vollständig geschützten Webanwendung. Am Ende wird WAF Traffic zu Ihrem Backend proxyen, häufige Angriffe blockieren und Sicherheitsereignisse protokollieren.

::: tip Voraussetzungen
Docker und Docker Compose müssen installiert sein. Weitere Methoden finden Sie im [Installationsleitfaden](/de/waf/getting-started/installation).
:::

### Schritt 1: WAF starten

Repository klonen und alle Dienste starten:

```bash
git clone https://github.com/sylvode/waf
cd waf
docker compose up -d
```

Verifizieren, dass alle Container laufen:

```bash
docker compose ps
```

Erwartete Ausgabe:

```
NAME         SERVICE     STATUS
waf      waf     running
postgres     postgres    running
```

### Schritt 2: In der Admin-UI anmelden

Browser öffnen und zu `http://localhost:9527` navigieren. Mit den Standard-Anmeldedaten anmelden:

- **Benutzername:** `admin`
- **Passwort:** `admin`

::: warning
Das Standard-Passwort sofort nach der ersten Anmeldung ändern.
:::

### Schritt 3: Backend-Host hinzufügen

Ersten geschützten Host über die Admin-UI oder via API hinzufügen:

**Via Admin-UI:**
1. Im Seitenmenü zu **Hosts** navigieren
2. **Host hinzufügen** klicken
3. Ausfüllen:
   - **Host:** `example.com` (die zu schützende Domain)
   - **Remote-Host:** `192.168.1.100` (IP Ihres Backend-Servers)
   - **Remote-Port:** `8080` (Port Ihres Backend-Servers)
   - **Guard-Status:** Aktiviert
4. **Speichern** klicken

**Via API:**

```bash
# JWT-Token abrufen
TOKEN=$(curl -s -X POST http://localhost:9527/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' | jq -r '.token')

# Host hinzufügen
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "192.168.1.100",
    "remote_port": 8080,
    "guard_status": true
  }'
```

### Schritt 4: Schutz testen

Legitime Anfrage durch den Proxy senden:

```bash
curl -H "Host: example.com" http://localhost/
```

Sie sollten die normale Antwort Ihres Backends erhalten. Jetzt testen, ob die WAF einen SQL-Injection-Versuch blockiert:

```bash
curl -H "Host: example.com" "http://localhost/?id=1%20OR%201=1--"
```

Erwartete Antwort: **403 Forbidden**

XSS-Versuch testen:

```bash
curl -H "Host: example.com" "http://localhost/?q=<script>alert(1)</script>"
```

Erwartete Antwort: **403 Forbidden**

Pfad-Traversal-Versuch testen:

```bash
curl -H "Host: example.com" "http://localhost/../../etc/passwd"
```

Erwartete Antwort: **403 Forbidden**

### Schritt 5: Sicherheitsereignisse überwachen

Blockierte Angriffe in der Admin-UI anzeigen:

1. Im Seitenmenü zu **Sicherheitsereignisse** navigieren
2. Sie sollten die blockierten Anfragen aus Schritt 4 sehen
3. Jedes Ereignis zeigt Angriffstyp, Quell-IP, übereinstimmende Regel und Zeitstempel

Oder Ereignisse via API abfragen:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:9527/api/security-events
```

```json
{
  "events": [
    {
      "id": 1,
      "host": "example.com",
      "source_ip": "172.18.0.1",
      "attack_type": "sqli",
      "rule_id": "CRS-942100",
      "action": "block",
      "timestamp": "2026-03-21T10:05:32Z"
    }
  ]
}
```

### Schritt 6: Echtzeit-Überwachung aktivieren (Optional)

Mit dem WebSocket-Endpunkt für Live-Sicherheitsereignisse verbinden:

```bash
# Mit websocat oder ähnlichem WebSocket-Client
websocat ws://localhost:9527/ws/events
```

Ereignisse werden in Echtzeit gestreamt, wenn Angriffe erkannt und blockiert werden.

### Was Sie jetzt haben

Nach Abschluss dieser Schritte umfasst Ihr Setup:

| Komponente | Status |
|------------|--------|
| Reverse-Proxy | Lauscht auf Port 80/443 |
| WAF-Engine | 16-Phasen-Erkennungspipeline aktiv |
| Eingebaute Regeln | OWASP CRS (310+ Regeln) aktiviert |
| Admin-UI | Läuft auf Port 9527 |
| PostgreSQL | Speichert Konfiguration, Regeln und Ereignisse |
| Echtzeit-Überwachung | WebSocket-Ereignisstrom verfügbar |

### Nächste Schritte

- [Regel-Engine](/de/waf/rules/) -- Funktionsweise der YAML-Regel-Engine verstehen
- [YAML-Syntax](/de/waf/rules/#yaml-syntax) -- Regelschema für benutzerdefinierte Regeln lernen
- [Reverse-Proxy](/de/waf/gateway/#reverse-proxy) -- Load-Balancing und Upstream-Routing konfigurieren
- [SSL/TLS](/de/waf/gateway/#ssl-tls) -- HTTPS mit automatischen Let's Encrypt-Zertifikaten aktivieren
- [Konfigurationsreferenz](/de/waf/configuration/#reference) -- Jeden Aspekt von WAF feinabstimmen
