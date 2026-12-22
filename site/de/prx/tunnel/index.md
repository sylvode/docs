---
title: Tunnel & NAT-Traversal
description: Ubersicht uber das PRX-Tunnelsystem zum Exponieren lokaler Agenteninstanzen fur externe Webhooks, Kanale und Dienste.
---
# Tunnel & NAT-Traversal

PRX-Agenten mussen haufig eingehende Verbindungen empfangen -- Webhook-Callbacks von GitHub, Telegram-Updates, Slack-Events oder Inter-Knoten-Kommunikation. Beim Betrieb hinter einem NAT oder einer Firewall bietet das Tunnel-Subsystem automatischen Ingress durch Aufbau einer ausgehenden Verbindung zu einem Tunnel-Anbieter und Zuordnung einer offentlichen URL zu Ihrer lokalen PRX-Instanz.

## Warum Tunneling wichtig ist

Viele PRX-Funktionen erfordern einen offentlich erreichbaren Endpunkt:

- **Webhook-Kanale** -- Telegram, Discord, Slack und GitHub senden alle Events an eine von Ihnen bereitgestellte URL. Ohne einen offentlichen Endpunkt konnen diese Kanale keine Nachrichten an Ihren Agenten zustellen.
- **OAuth2-Callbacks** -- Anbieter-Authentifizierungsablaufe leiten den Browser an eine lokale URL um. Tunnel ermoglichen dies auch wenn PRX in einem privaten Netzwerk lauft.
- **Knoten-zu-Knoten-Kommunikation** -- Verteilte PRX-Bereitstellungen erfordern, dass Knoten einander erreichen konnen. Tunnel uberbrucken Knoten uber verschiedene Netzwerke.
- **MCP-Server-Hosting** -- Wenn PRX als MCP-Server fur externe Clients fungiert, bietet der Tunnel den offentlichen Endpunkt.

## Unterstutzte Backends

PRX wird mit vier Tunnel-Backends und einem No-Op-Fallback ausgeliefert:

| Backend | Anbieter | Kostenloses Kontingent | Benutzerdefinierte Domain | Auth erforderlich | Zero-Trust |
|---------|----------|----------------------|--------------------------|-------------------|------------|
| [Cloudflare Tunnel](#cloudflare) | Cloudflare | Ja | Ja (mit Zone) | Ja (`cloudflared`) | Ja |
| [Tailscale Funnel](#tailscale) | Tailscale | Ja (personlich) | Uber MagicDNS | Ja (Tailscale-Konto) | Ja |
| [ngrok](#ngrok) | ngrok | Ja (begrenzt) | Ja (kostenpflichtig) | Ja (Auth-Token) | Nein |
| Benutzerdefinierter Befehl | Beliebig | Abhangig | Abhangig | Abhangig | Abhangig |
| Keiner | -- | -- | -- | -- | -- |

## Architektur

Das Tunnel-Subsystem basiert auf dem `Tunnel`-Trait:

```rust
#[async_trait]
pub trait Tunnel: Send + Sync {
    /// Tunnel starten und die offentliche URL zuruckgeben.
    async fn start(&mut self) -> Result<String>;

    /// Tunnel stoppen und Ressourcen bereinigen.
    async fn stop(&mut self) -> Result<()>;

    /// Prufen, ob der Tunnel gesund ist und die offentliche URL erreichbar ist.
    async fn health_check(&self) -> Result<bool>;
}
```

Jedes Backend implementiert diesen Trait. Die `TunnelProcess`-Struktur verwaltet den zugrunde liegenden Kindprozess (z.B. `cloudflared`, `tailscale`, `ngrok`) -- handhabt Spawn, stdout/stderr-Erfassung, ordnungsgemasses Herunterfahren und automatischen Neustart bei Fehlern.

```
┌─────────────────────────────────────────────┐
│                PRX-Gateway                   │
│            (localhost:8080)                   │
└──────────────────┬──────────────────────────┘
                   │ (lokal)
┌──────────────────▼──────────────────────────┐
│              TunnelProcess                   │
│  ┌──────────────────────────────────┐       │
│  │  cloudflared / tailscale / ngrok │       │
│  │  (Kindprozess)                   │       │
│  └──────────────┬───────────────────┘       │
└─────────────────┼───────────────────────────┘
                  │ (ausgehendes TLS)
┌─────────────────▼───────────────────────────┐
│     Tunnel-Anbieter-Edge-Netzwerk            │
│    https://your-agent.example.com            │
└──────────────────────────────────────────────┘
```

## Konfiguration

Den Tunnel in `config.toml` konfigurieren:

```toml
[tunnel]
# Backend-Auswahl: "cloudflare" | "tailscale" | "ngrok" | "custom" | "none"
backend = "cloudflare"

# Lokale Adresse, an die der Tunnel Traffic weiterleitet.
# Sollte mit Ihrer Gateway-Listen-Adresse ubereinstimmen.
local_addr = "127.0.0.1:8080"

# Gesundheitsprufungsintervall in Sekunden. Der Tunnel wird neu gestartet,
# wenn die Gesundheitsprufung `max_failures`-mal hintereinander fehlschlagt.
health_check_interval_secs = 30
max_failures = 3

# Auto-Erkennung: wenn backend = "auto", sucht PRX nach verfugbaren
# Tunnel-Binaries in der Reihenfolge: cloudflared, tailscale, ngrok.
# Fallt auf "none" mit einer Warnung zuruck, wenn nichts gefunden wird.
```

### Backend-spezifische Konfiguration

Jedes Backend hat seinen eigenen Konfigurationsabschnitt. Details finden Sie auf den einzelnen Backend-Seiten:

- [Cloudflare Tunnel](#cloudflare) -- `[tunnel.cloudflare]`
- [Tailscale Funnel](#tailscale) -- `[tunnel.tailscale]`
- [ngrok](#ngrok) -- `[tunnel.ngrok]`

### Benutzerdefiniertes Befehls-Backend

Fur Tunnel-Anbieter, die nicht nativ unterstutzt werden, verwenden Sie das `custom`-Backend:

```toml
[tunnel]
backend = "custom"

[tunnel.custom]
# Der auszufuhrende Befehl. Muss Traffic auf local_addr akzeptieren und
# die offentliche URL innerhalb von startup_timeout_secs auf stdout ausgeben.
command = "bore"
args = ["local", "8080", "--to", "bore.pub"]
startup_timeout_secs = 15

# Optional: Regex zum Extrahieren der offentlichen URL aus stdout.
# Die erste Capture-Gruppe wird als URL verwendet.
url_pattern = "listening at (https?://[\\S]+)"
```

## Auto-Erkennung

Wenn `backend = "auto"`, durchsucht PRX `$PATH` nach Tunnel-Binaries in dieser Reihenfolge:

1. `cloudflared` -- bevorzugt fur seine Zero-Trust-Fahigkeiten
2. `tailscale` -- bevorzugt fur privates Mesh-Networking
3. `ngrok` -- weit verbreitet, einfache Einrichtung

Wenn keines gefunden wird, wird der Tunnel deaktiviert und PRX protokolliert eine Warnung. Webhook-abhangige Kanale funktionieren ohne einen Tunnel oder eine offentliche IP nicht.

## TunnelProcess-Lebenszyklus

Die `TunnelProcess`-Struktur verwaltet den Kindprozess-Lebenszyklus:

| Phase | Beschreibung |
|-------|-------------|
| **Spawn** | Das Tunnel-Binary mit konfigurierten Argumenten starten |
| **URL-Extraktion** | stdout auf die offentliche URL parsen (innerhalb von `startup_timeout_secs`) |
| **Uberwachung** | Periodische Gesundheitsprufungen uber HTTP GET an die offentliche URL |
| **Neustart** | Wenn `max_failures` aufeinanderfolgende Gesundheitsprufungen fehlschlagen, stoppen und neu starten |
| **Herunterfahren** | SIGTERM senden, 5 Sekunden warten, dann SIGKILL falls noch laufend |

## Umgebungsvariablen

Die Tunnel-Konfiguration kann auch uber Umgebungsvariablen gesetzt werden, die Vorrang vor `config.toml` haben:

| Variable | Beschreibung |
|----------|-------------|
| `PRX_TUNNEL_BACKEND` | Das Tunnel-Backend uberschreiben |
| `PRX_TUNNEL_LOCAL_ADDR` | Die lokale Weiterleitungsadresse uberschreiben |
| `PRX_TUNNEL_URL` | Tunnel-Start uberspringen und diese URL verwenden |
| `CLOUDFLARE_TUNNEL_TOKEN` | Cloudflare-Tunnel-Token |
| `NGROK_AUTHTOKEN` | ngrok-Authentifizierungstoken |

Das Setzen von `PRX_TUNNEL_URL` ist nutzlich, wenn Sie bereits einen Reverse-Proxy oder Load-Balancer haben, der PRX offentlich exponiert. Das Tunnel-Subsystem uberspringt die Prozessverwaltung und verwendet die bereitgestellte URL direkt.

## Sicherheitsuberlegungen

- **TLS-Terminierung** -- Alle unterstutzten Backends terminieren TLS am Anbieter-Edge. Traffic zwischen dem Anbieter und Ihrer lokalen PRX-Instanz reist uber einen verschlusselten Tunnel.
- **Zugriffskontrolle** -- Cloudflare und Tailscale unterstutzen identitatsbasierte Zugriffsrichtlinien. Verwenden Sie diese beim Exponieren sensibler Agenten-Endpunkte.
- **Anmeldedaten-Speicherung** -- Tunnel-Tokens und Auth-Schlussel werden im PRX-Secrets-Manager gespeichert. Committen Sie sie niemals in die Versionskontrolle.
- **Prozessisolierung** -- `TunnelProcess` lauft als separater Kindprozess. Er teilt keinen Speicher mit der PRX-Agenten-Laufzeit.

## Fehlerbehebung

| Symptom | Ursache | Losung |
|---------|---------|--------|
| Tunnel startet, aber Webhooks schlagen fehl | URL nicht an Kanalkonfiguration weitergegeben | Prufen, ob `tunnel.public_url` vom Kanal verwendet wird |
| Tunnel startet wiederholt neu | Gesundheitsprufung trifft falschen Endpunkt | Verifizieren, dass `local_addr` mit Ihrer Gateway-Listen-Adresse ubereinstimmt |
| "binary not found"-Fehler | Tunnel-CLI nicht installiert | Das entsprechende Binary installieren (`cloudflared`, `tailscale`, `ngrok`) |
| Timeout bei URL-Extraktion | Tunnel-Binary braucht zu lange zum Starten | `startup_timeout_secs` erhohen |

## Verwandte Seiten

- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [Gateway-Konfiguration](/de/prx/gateway/)
- [Sicherheits-Ubersicht](/de/prx/security/)

---

## Cloudflare Tunnel {#cloudflare}

Cloudflare Tunnel (fruher Argo Tunnel) erstellt eine verschlusselte, nur ausgehende Verbindung von Ihrer PRX-Instanz zum Edge-Netzwerk von Cloudflare. Keine offentliche IP, offene Firewall-Ports oder Portweiterleitung erforderlich. Cloudflare terminiert TLS und leitet Traffic uber den Tunnel an Ihren lokalen Agenten weiter.

### Ubersicht

Cloudflare Tunnel ist das empfohlene Backend fur Produktions-PRX-Bereitstellungen, da es bietet:

- **Zero-Trust-Zugang** -- Integration mit Cloudflare Access zur Identitatsverifizierung vor dem Erreichen Ihres Agenten
- **Benutzerdefinierte Domains** -- Ihre eigene Domain mit automatischen HTTPS-Zertifikaten verwenden
- **DDoS-Schutz** -- Traffic durchlauft das Cloudflare-Netzwerk und schirmt Ihren Origin ab
- **Hohe Zuverlassigkeit** -- Cloudflare halt mehrere Edge-Verbindungen fur Redundanz aufrecht
- **Kostenloses Kontingent** -- Cloudflare Tunnel sind im kostenlosen Plan verfugbar

### Voraussetzungen

1. Ein Cloudflare-Konto (kostenloses Kontingent ist ausreichend)
2. `cloudflared`-CLI auf der Maschine installiert, auf der PRX lauft
3. Eine zu Ihrem Cloudflare-Konto hinzugefugte Domain (fur benannte Tunnel)

#### cloudflared installieren

```bash
# Debian / Ubuntu
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg \
  | sudo tee /usr/share/keyrings/cloudflare-main.gpg > /dev/null
echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] \
  https://pkg.cloudflare.com/cloudflared $(lsb_release -cs) main" \
  | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt update && sudo apt install -y cloudflared

# macOS
brew install cloudflared

# Binary-Download (alle Plattformen)
# https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
```

### Konfiguration

#### Quick Tunnel (Keine Domain erforderlich)

Die einfachste Einrichtung verwendet Cloudflares Quick Tunnel, der eine zufallige `*.trycloudflare.com`-Subdomain zuweist. Keine Cloudflare-Konto-Konfiguration uber die Installation von `cloudflared` hinaus erforderlich:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
# Quick-Tunnel-Modus: kein Token, kein benannter Tunnel.
# Eine zufallige trycloudflare.com-URL wird bei jedem Start zugewiesen.
mode = "quick"
```

Quick Tunnel sind ideal fur Entwicklung und Tests. Die URL andert sich bei jedem Neustart, sodass Sie Webhook-Registrierungen entsprechend aktualisieren mussen.

#### Benannter Tunnel (Persistente Domain)

Fur die Produktion verwenden Sie einen benannten Tunnel mit einem stabilen Hostnamen:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
mode = "named"

# Das Tunnel-Token, erhalten von `cloudflared tunnel create`.
# Kann auch uber die Umgebungsvariable CLOUDFLARE_TUNNEL_TOKEN gesetzt werden.
token = "eyJhIjoiNjY..."

# Der offentliche Hostname, der zu diesem Tunnel routet.
# Muss im Cloudflare-Dashboard oder uber cloudflared-CLI konfiguriert werden.
hostname = "agent.example.com"
```

#### Einen benannten Tunnel erstellen

```bash
# 1. cloudflared mit Ihrem Cloudflare-Konto authentifizieren
cloudflared tunnel login

# 2. Einen benannten Tunnel erstellen
cloudflared tunnel create prx-agent
# Ausgabe: Created tunnel prx-agent with id <TUNNEL_ID>

# 3. Einen DNS-Eintrag erstellen, der auf den Tunnel zeigt
cloudflared tunnel route dns prx-agent agent.example.com

# 4. Das Tunnel-Token abrufen (fur config.toml)
cloudflared tunnel token prx-agent
# Ausgabe: eyJhIjoiNjY...
```

### Konfigurationsreferenz

| Parameter | Typ | Standard | Beschreibung |
|-----------|-----|----------|-------------|
| `mode` | string | `"quick"` | `"quick"` fur zufallige URLs, `"named"` fur persistente Hostnamen |
| `token` | string | -- | Benanntes Tunnel-Token (erforderlich fur `mode = "named"`) |
| `hostname` | string | -- | Offentlicher Hostname fur benannten Tunnel |
| `cloudflared_path` | string | `"cloudflared"` | Pfad zum `cloudflared`-Binary |
| `protocol` | string | `"auto"` | Transportprotokoll: `"auto"`, `"quic"`, `"http2"` |
| `edge_ip_version` | string | `"auto"` | IP-Version fur Edge-Verbindungen: `"auto"`, `"4"`, `"6"` |
| `retries` | integer | `5` | Anzahl der Verbindungswiederholungen vor Aufgabe |
| `grace_period_secs` | integer | `30` | Sekunden Wartezeit vor dem Schliessen aktiver Verbindungen |
| `metrics_port` | integer | -- | Wenn gesetzt, `cloudflared`-Metriken auf diesem Port exponieren |
| `log_level` | string | `"info"` | `cloudflared`-Log-Level: `"debug"`, `"info"`, `"warn"`, `"error"` |

### Zero-Trust-Zugang

Cloudflare Access fugt eine Identitatsschicht vor Ihrem Tunnel hinzu. Benutzer mussen sich authentifizieren (uber SSO, E-Mail-OTP oder Service-Tokens) bevor sie Ihre PRX-Instanz erreichen.

#### Zugriffsrichtlinien einrichten

1. Zum Cloudflare Zero Trust Dashboard navigieren
2. Eine Access-Anwendung fur Ihren Tunnel-Hostnamen erstellen
3. Eine Zugriffsrichtlinie mit den gewunschten Identitatsanforderungen hinzufugen

```
Cloudflare Access-Richtlinien-Beispiel:
  Anwendung: agent.example.com
  Regel: Erlauben
  Einschliessen:
    - E-Mail endet mit: @ihrefirma.com
    - Service-Token: prx-webhook-token
```

Service-Tokens sind nutzlich fur automatisierte Webhook-Sender (GitHub, Slack), die keine interaktive Authentifizierung durchfuhren konnen. Konfigurieren Sie das Token in den Headern Ihres Webhook-Anbieters:

```
CF-Access-Client-Id: <client-id>
CF-Access-Client-Secret: <client-secret>
```

### Gesundheitsprufungen

PRX uberwacht die Cloudflare-Tunnel-Gesundheit durch:

1. Prufen, ob der `cloudflared`-Kindprozess lauft
2. Senden eines HTTP GET an die offentliche URL und Verifizierung einer 2xx-Antwort
3. Parsen der `cloudflared`-Metriken (wenn `metrics_port` konfiguriert ist) fur den Verbindungsstatus

Wenn der Tunnel ungesund wird, protokolliert PRX eine Warnung und versucht `cloudflared` neu zu starten. Der Neustart folgt einer exponentiellen Backoff-Strategie: 5s, 10s, 20s, 40s, bis zu maximal 5 Minuten zwischen Versuchen.

### Logs und Debugging

`cloudflared` stdout und stderr werden von `TunnelProcess` erfasst und auf `DEBUG`-Level ins PRX-Log geschrieben. Um die Ausfuhrlichkeit zu erhohen:

```toml
[tunnel.cloudflare]
log_level = "debug"
```

Gangige Log-Nachrichten und ihre Bedeutung:

| Log-Nachricht | Bedeutung |
|---------------|---------|
| `Connection registered` | Tunnel zum Cloudflare-Edge hergestellt |
| `Retrying connection` | Edge-Verbindung abgebrochen, Wiederverbindung wird versucht |
| `Serve tunnel error` | Fataler Fehler, Tunnel wird neu gestartet |
| `Registered DNS record` | DNS-Route erfolgreich erstellt |

### Beispiel: Vollstandiges Produktions-Setup

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"
health_check_interval_secs = 30
max_failures = 3

[tunnel.cloudflare]
mode = "named"
token = "${CLOUDFLARE_TUNNEL_TOKEN}"
hostname = "agent.mycompany.com"
protocol = "quic"
retries = 5
grace_period_secs = 30
log_level = "info"
```

```bash
# Token uber Umgebungsvariable setzen
export CLOUDFLARE_TUNNEL_TOKEN="eyJhIjoiNjY..."

# PRX starten -- Tunnel startet automatisch
prx start
```

### Sicherheitshinweise

- Das Tunnel-Token gewahrt vollen Zugriff auf den benannten Tunnel. Speichern Sie es im PRX-Secrets-Manager oder ubergeben Sie es uber Umgebungsvariable. Committen Sie es niemals in die Versionskontrolle.
- Quick Tunnel unterstutzen keine Access-Richtlinien. Verwenden Sie benannte Tunnel fur die Produktion.
- `cloudflared` lauft als Kindprozess mit denselben Benutzerberechtigungen wie PRX. Erwagen Sie, PRX unter einem dedizierten Dienstkonto mit minimalen Berechtigungen auszufuhren.
- Der gesamte Traffic zwischen `cloudflared` und Cloudflares Edge ist mit TLS 1.3 oder QUIC verschlusselt.

### Verwandte Seiten

- [Tunnel-Ubersicht](/de/prx/tunnel/)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [Sicherheits-Ubersicht](/de/prx/security/)
- [Secrets-Verwaltung](/de/prx/security/#secrets)

---

## Tailscale Funnel {#tailscale}

Tailscale Funnel ermoglicht es Ihnen, Ihre lokale PRX-Instanz uber Tailscales Relay-Infrastruktur dem offentlichen Internet zu exponieren. Im Gegensatz zu einem traditionellen Tunnel, der ein Drittanbieter-Edge-Netzwerk erfordert, nutzt Funnel Ihr bestehendes Tailscale-Mesh -- was es zu einer ausgezeichneten Wahl macht, wenn Ihre PRX-Knoten bereits uber Tailscale kommunizieren.

### Ubersicht

Tailscale bietet zwei komplementare Funktionen fur PRX-Konnektivitat:

| Funktion | Umfang | Anwendungsfall |
|----------|--------|---------------|
| **Tailscale Serve** | Privat (nur Tailnet) | PRX fur andere Gerate in Ihrem Tailscale-Netzwerk exponieren |
| **Tailscale Funnel** | Offentlich (Internet) | PRX fur externe Webhooks und Dienste exponieren |

PRX verwendet Funnel fur Webhook-Ingress und Serve fur Knoten-zu-Knoten-Kommunikation innerhalb eines Tailnets.

#### Wie Funnel funktioniert

```
Externer Dienst (GitHub, Telegram, etc.)
         │
         ▼ HTTPS
┌─────────────────────┐
│  Tailscale DERP Relay│
│  (Tailscale-Infra)   │
└────────┬────────────┘
         │ WireGuard
┌────────▼────────────┐
│  tailscaled          │
│  (Ihre Maschine)     │
└────────┬────────────┘
         │ localhost
┌────────▼────────────┐
│  PRX-Gateway         │
│  (127.0.0.1:8080)   │
└─────────────────────┘
```

Traffic kommt an Ihrem Tailscale-MagicDNS-Hostnamen an (z.B. `prx-host.tailnet-name.ts.net`), wird uber Tailscales DERP-Relay-Netzwerk uber WireGuard geroutet und an das lokale PRX-Gateway weitergeleitet.

### Voraussetzungen

1. Tailscale auf der Maschine installiert und authentifiziert, auf der PRX lauft
2. Tailscale Funnel fur Ihr Tailnet aktiviert (erfordert Admin-Genehmigung)
3. Der Tailscale-Knoten der Maschine muss Funnel-Fahigkeit in der ACL-Richtlinie haben

#### Tailscale installieren

```bash
# Debian / Ubuntu
curl -fsSL https://tailscale.com/install.sh | sh

# macOS
brew install tailscale

# Authentifizieren
sudo tailscale up
```

#### Funnel in der ACL-Richtlinie aktivieren

Funnel muss explizit in der ACL-Richtlinie Ihres Tailnets erlaubt werden. Fugen Sie Folgendes zu Ihrer Tailscale-ACL-Datei hinzu (uber die Admin-Konsole):

```json
{
  "nodeAttrs": [
    {
      "target": ["autogroup:member"],
      "attr": ["funnel"]
    }
  ]
}
```

Dies gewahrt allen Mitgliedern die Funnel-Fahigkeit. Fur strengere Kontrolle ersetzen Sie `autogroup:member` durch bestimmte Benutzer oder Tags:

```json
{
  "target": ["tag:prx-agent"],
  "attr": ["funnel"]
}
```

### Konfiguration

#### Grundlegende Funnel-Einrichtung

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
# Funnel exponiert den Dienst dem offentlichen Internet.
# Auf false setzen, um Serve zu verwenden (nur Tailnet-Zugriff).
funnel = true

# Port, der uber Funnel exponiert wird. Tailscale Funnel unterstutzt
# die Ports 443, 8443 und 10000.
port = 443

# HTTPS ist fur Funnel obligatorisch. Tailscale stellt
# automatisch ein Zertifikat uber Let's Encrypt bereit.
```

#### Nur-Tailnet-Setup (Serve)

Fur private Knoten-zu-Knoten-Kommunikation ohne offentliche Exponierung:

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
funnel = false
port = 443
```

### Konfigurationsreferenz

| Parameter | Typ | Standard | Beschreibung |
|-----------|-----|----------|-------------|
| `funnel` | boolean | `true` | `true` fur offentlichen Funnel, `false` fur Nur-Tailnet-Serve |
| `port` | integer | `443` | Offentlicher Port (Funnel unterstutzt 443, 8443, 10000) |
| `tailscale_path` | string | `"tailscale"` | Pfad zum `tailscale`-CLI-Binary |
| `hostname` | string | auto-erkannt | MagicDNS-Hostnamen uberschreiben |
| `reset_on_stop` | boolean | `true` | Funnel/Serve-Konfiguration entfernen, wenn PRX stoppt |
| `background` | boolean | `true` | `tailscale serve` im Hintergrundmodus ausfuhren |

### Wie PRX Tailscale verwaltet

Wenn der Tunnel startet, fuhrt PRX aus:

```bash
# Fur Funnel (offentlich)
tailscale funnel --bg --https=443 http://127.0.0.1:8080

# Fur Serve (privat)
tailscale serve --bg --https=443 http://127.0.0.1:8080
```

Das `--bg`-Flag fuhrt Serve/Funnel im Hintergrund innerhalb des `tailscaled`-Daemons aus. PRX muss keinen Kindprozess am Leben halten -- `tailscaled` ubernimmt die Weiterleitung.

Wenn PRX stoppt, bereinigt es durch Ausfuhren von:

```bash
tailscale funnel --https=443 off
# oder
tailscale serve --https=443 off
```

Dieses Verhalten wird durch den Parameter `reset_on_stop` gesteuert.

### Offentliche URL

Die offentliche URL fur Funnel folgt dem MagicDNS-Muster:

```
https://<maschinenname>.<tailnet-name>.ts.net
```

Wenn Ihre Maschine beispielsweise `prx-host` heisst und Ihr Tailnet `example` ist, lautet die URL:

```
https://prx-host.example.ts.net
```

PRX erkennt diesen Hostnamen automatisch durch Parsen der Ausgabe von `tailscale status --json` und konstruiert die vollstandige offentliche URL.

### Gesundheitsprufungen

PRX uberwacht den Tailscale-Tunnel mit zwei Prufungen:

1. **Tailscale-Daemon-Status** -- `tailscale status --json` muss den Knoten als verbunden melden
2. **Funnel-Erreichbarkeit** -- HTTP GET an die offentliche URL muss eine 2xx-Antwort zuruckgeben

Wenn Gesundheitsprufungen fehlschlagen, versucht PRX den Funnel durch erneutes Ausfuhren des `tailscale funnel`-Befehls wiederherzustellen. Wenn `tailscaled` selbst nicht lauft, protokolliert PRX einen Fehler und deaktiviert den Tunnel, bis sich der Daemon erholt.

### ACL-Uberlegungen

Tailscale-ACLs steuern, welche Gerate kommunizieren konnen und welche Funnel verwenden durfen. Wichtige Uberlegungen fur PRX-Bereitstellungen:

#### Funnel auf PRX-Knoten beschranken

Taggen Sie Ihre PRX-Maschinen und beschranken Sie den Funnel-Zugriff:

```json
{
  "tagOwners": {
    "tag:prx-agent": ["autogroup:admin"]
  },
  "nodeAttrs": [
    {
      "target": ["tag:prx-agent"],
      "attr": ["funnel"]
    }
  ]
}
```

#### Knoten-zu-Knoten-Traffic erlauben

Fur verteilte PRX-Bereitstellungen Traffic zwischen PRX-Knoten erlauben:

```json
{
  "acls": [
    {
      "action": "accept",
      "src": ["tag:prx-agent"],
      "dst": ["tag:prx-agent:443"]
    }
  ]
}
```

### Fehlerbehebung

| Symptom | Ursache | Losung |
|---------|---------|--------|
| "Funnel not available" | ACL-Richtlinie fehlt funnel-Attribut | `funnel`-Attribut zum Knoten oder Benutzer in der ACL hinzufugen |
| "not connected"-Status | `tailscaled` lauft nicht | Tailscale-Daemon starten: `sudo tailscale up` |
| Zertifikatsfehler | DNS nicht propagiert | Auf MagicDNS-Propagierung warten (normalerweise < 1 Minute) |
| Port bereits belegt | Anderer Serve/Funnel auf demselben Port | Bestehenden entfernen: `tailscale funnel --https=443 off` |
| 502 Bad Gateway | PRX-Gateway hort nicht zu | Verifizieren, dass `local_addr` mit der Listen-Adresse Ihres Gateways ubereinstimmt |

### Verwandte Seiten

- [Tunnel-Ubersicht](/de/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [ngrok](#ngrok)
- [Knoten-Kopplung](/de/prx/nodes/#pairing)
- [Sicherheits-Ubersicht](/de/prx/security/)

---

## ngrok-Integration {#ngrok}

ngrok ist ein beliebter Tunneling-Dienst, der sicheren Ingress zu Ihrer lokalen PRX-Instanz erstellt. Es ist der schnellste Weg, um mit Webhooks und externen Integrationen loszulegen -- ein einziger Befehl gibt Ihnen eine offentliche HTTPS-URL, die auf Ihren lokalen Agenten zeigt.

### Ubersicht

ngrok eignet sich am besten fur:

- **Entwicklung und Tests** -- in Sekunden eine offentliche URL erhalten, ohne Konto-Einrichtung
- **Webhook-Prototyping** -- schnell Telegram-, Discord-, GitHub- oder Slack-Integrationen testen
- **Demos und Prasentationen** -- eine temporare offentliche URL teilen, um Ihren Agenten vorzufuhren
- **Umgebungen, in denen Cloudflare oder Tailscale nicht verfugbar sind**

Fur Produktionsbereitstellungen erwagen Sie [Cloudflare Tunnel](#cloudflare) oder [Tailscale Funnel](#tailscale), die bessere Zuverlassigkeit, benutzerdefinierte Domains und Zero-Trust-Zugriffskontrollen bieten.

### Voraussetzungen

1. ngrok-CLI auf der Maschine installiert, auf der PRX lauft
2. Ein ngrok-Konto mit einem Auth-Token (kostenloses Kontingent ist ausreichend)

#### ngrok installieren

```bash
# Debian / Ubuntu (uber snap)
sudo snap install ngrok

# macOS
brew install ngrok

# Binary-Download (alle Plattformen)
# https://ngrok.com/download

# Authentifizieren (einmalige Einrichtung)
ngrok config add-authtoken <IHR_AUTH_TOKEN>
```

Ihr Auth-Token erhalten Sie vom [ngrok-Dashboard](https://dashboard.ngrok.com/get-started/your-authtoken).

### Konfiguration

#### Grundeinrichtung

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
# Auth-Token. Kann auch uber die Umgebungsvariable NGROK_AUTHTOKEN gesetzt werden.
# Wenn weggelassen, verwendet ngrok das Token aus seiner lokalen Konfigurationsdatei.
authtoken = ""

# Region fur den Tunnel-Endpunkt.
# Optionen: "us", "eu", "ap", "au", "sa", "jp", "in"
region = "us"
```

#### Benutzerdefinierte Domain (Kostenpflichtige Plane)

Kostenpflichtige ngrok-Plane unterstutzen persistente benutzerdefinierte Domains:

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Benutzerdefinierte Domain (erfordert kostenpflichtigen ngrok-Plan)
domain = "agent.example.com"

# Alternativ eine statische ngrok-Subdomain verwenden (bei einigen Planen kostenlos)
# subdomain = "my-prx-agent"
```

#### Reservierte Domain

Fur stabile URLs im kostenlosen Kontingent bietet ngrok reservierte Domains:

```toml
[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Von ngrok zugewiesene reservierte Domain (z.B. "example-agent.ngrok-free.app")
domain = "example-agent.ngrok-free.app"
```

### Konfigurationsreferenz

| Parameter | Typ | Standard | Beschreibung |
|-----------|-----|----------|-------------|
| `authtoken` | string | -- | ngrok-Authentifizierungstoken |
| `region` | string | `"us"` | Tunnel-Region: `"us"`, `"eu"`, `"ap"`, `"au"`, `"sa"`, `"jp"`, `"in"` |
| `domain` | string | -- | Benutzerdefinierte Domain oder reservierte Domain (kostenpflichtige Funktion) |
| `subdomain` | string | -- | Feste Subdomain auf `ngrok-free.app` |
| `ngrok_path` | string | `"ngrok"` | Pfad zum `ngrok`-Binary |
| `inspect` | boolean | `true` | ngrok-Inspektions-Dashboard aktivieren (localhost:4040) |
| `log_level` | string | `"info"` | ngrok-Log-Level: `"debug"`, `"info"`, `"warn"`, `"error"` |
| `metadata` | string | -- | Beliebiger Metadaten-String, der an die Tunnel-Sitzung angehangt wird |
| `basic_auth` | string | -- | HTTP-Basic-Auth im Format `benutzer:passwort` |
| `ip_restrictions` | list | `[]` | Liste erlaubter CIDR-Bereiche (z.B. `["203.0.113.0/24"]`) |
| `circuit_breaker` | float | -- | Fehlerratenschwellenwert (0,0-1,0) zum Auslosen des Circuit Breakers |
| `compression` | boolean | `false` | Antwortkomprimierung aktivieren |

### Wie PRX ngrok verwaltet

Wenn der Tunnel startet, startet PRX ngrok als Kindprozess:

```bash
ngrok http 127.0.0.1:8080 \
  --authtoken=<token> \
  --region=us \
  --log=stdout \
  --log-format=json
```

PRX fragt dann die lokale ngrok-API (`http://127.0.0.1:4040/api/tunnels`) ab, um die zugewiesene offentliche URL abzurufen. Diese URL wird gespeichert und fur Webhook-Registrierung und Kanalkonfiguration verwendet.

#### URL-Extraktion

ngrok stellt eine lokale API auf Port 4040 bereit. PRX pollt diesen Endpunkt mit einem Timeout:

```
GET http://localhost:4040/api/tunnels
```

Die Antwort enthalt die offentliche URL:

```json
{
  "tunnels": [
    {
      "public_url": "https://abc123.ngrok-free.app",
      "config": {
        "addr": "http://localhost:8080"
      }
    }
  ]
}
```

Wenn die API nicht innerhalb von `startup_timeout_secs` verfugbar ist, fallt PRX auf das Parsen von stdout fur die URL zuruck.

### Einschrankungen des kostenlosen Kontingents

Das kostenlose ngrok-Kontingent hat mehrere Einschrankungen, die zu beachten sind:

| Einschrankung | Kostenloses Kontingent | Auswirkung auf PRX |
|---------------|----------------------|-------------------|
| Gleichzeitige Tunnel | 1 | Nur eine PRX-Instanz pro ngrok-Konto |
| Verbindungen pro Minute | 40 | Kann hochfrequente Webhooks drosseln |
| Benutzerdefinierte Domains | Nicht verfugbar | URL andert sich bei jedem Neustart |
| IP-Einschrankungen | Nicht verfugbar | Quell-IPs konnen nicht eingeschrankt werden |
| Bandbreite | Begrenzt | Grosse Dateiubertragungen konnen gedrosselt werden |
| Zwischenseite | Beim ersten Besuch angezeigt | Kann einige Webhook-Anbieter storen |

Die Zwischenseite (ngrok's Browser-Warnseite) betrifft nicht den API/Webhook-Traffic -- sie erscheint nur fur Browser-initiierte Anfragen. Einige Webhook-Anbieter konnen jedoch Antworten ablehnen, die sie enthalten. Verwenden Sie einen kostenpflichtigen Plan oder ein anderes Backend fur die Produktion.

### ngrok-Inspektions-Dashboard

Wenn `inspect = true` (Standard), betreibt ngrok ein lokales Web-Dashboard unter `http://localhost:4040`. Dieses Dashboard bietet:

- **Anfrage-Inspektor** -- alle eingehenden Anfragen mit Headern, Body und Antwort anzeigen
- **Wiedergabe** -- jede Anfrage zum Debuggen wiedergeben
- **Tunnel-Status** -- Verbindungsgesundheit, Region und offentliche URL

Dies ist fur das Debugging von Webhook-Integrationen wahrend der Entwicklung unschatzbar.

### Sicherheitsuberlegungen

- **Auth-Token-Schutz** -- das ngrok-Auth-Token gewahrt Tunnel-Erstellungszugriff auf Ihr Konto. Speichern Sie es im PRX-Secrets-Manager oder ubergeben Sie es uber die Umgebungsvariable `NGROK_AUTHTOKEN`.
- **URLs des kostenlosen Kontingents sind offentlich** -- jeder mit der URL kann Ihren Agenten erreichen. Verwenden Sie `basic_auth` oder `ip_restrictions` (kostenpflichtig), um den Zugriff einzuschranken.
- **URL-Rotation** -- URLs des kostenlosen Kontingents andern sich bei Neustart. Wenn Webhook-Anbieter die alte URL cachen, konnen sie keine Events zustellen. Verwenden Sie reservierte Domains oder ein anderes Backend fur stabile URLs.
- **TLS-Terminierung** -- ngrok terminiert TLS an seinem Edge. Traffic zwischen ngrok und Ihrem lokalen PRX durchlauft ngrok's Infrastruktur.
- **Dateninspektion** -- ngrok's Inspektions-Dashboard zeigt Anfrage-/Antwort-Bodies. Deaktivieren Sie es in der Produktion mit `inspect = false`, wenn sensible Daten ubertragen werden.

### Webhook-Integrationsmuster

Ein gangiges Muster fur die Entwicklung: PRX mit ngrok starten, die Webhook-URL registrieren und testen:

```bash
# 1. PRX starten (Tunnel startet automatisch)
prx start

# 2. PRX protokolliert die offentliche URL
# [INFO] Tunnel started: https://abc123.ngrok-free.app

# 3. Webhook-URL bei Ihrem Dienst registrieren
# Telegram: https://abc123.ngrok-free.app/webhook/telegram
# GitHub:   https://abc123.ngrok-free.app/webhook/github

# 4. Anfragen unter http://localhost:4040 inspizieren
```

### Vergleich mit anderen Backends

| Funktion | ngrok | Cloudflare Tunnel | Tailscale Funnel |
|----------|-------|-------------------|------------------|
| Einrichtungszeit | Sekunden | Minuten | Minuten |
| Benutzerdefinierte Domain | Kostenpflichtig | Kostenlos (mit Zone) | Nur MagicDNS |
| Zero-Trust | Nein | Ja (Access) | Ja (ACLs) |
| Kostenloses Kontingent | Ja (begrenzt) | Ja | Ja (personlich) |
| Inspektions-Dashboard | Ja | Nein | Nein |
| Produktionsbereit | Kostenpflichtige Plane | Ja | Ja |

### Fehlerbehebung

| Symptom | Ursache | Losung |
|---------|---------|--------|
| "authentication failed" | Ungultiges oder fehlendes Auth-Token | `ngrok config add-authtoken <token>` ausfuhren |
| URL nicht erkannt | ngrok-API antwortet nicht auf :4040 | Prufen, ob Port 4040 nicht von einem anderen Prozess belegt ist |
| "tunnel session limit" | Kostenloses Kontingent erlaubt 1 Tunnel | Andere ngrok-Sitzungen stoppen oder upgraden |
| Webhooks geben 502 zuruck | PRX-Gateway hort nicht zu | Verifizieren, dass `local_addr` mit Ihrem Gateway ubereinstimmt |
| Zwischenseite wird angezeigt | Browser-Warnung des kostenlosen Kontingents | `--domain` verwenden oder auf kostenpflichtigen Plan upgraden |
| Zufallige Verbindungsabbruche | Verbindungslimits des kostenlosen Kontingents | Upgraden oder zu Cloudflare/Tailscale wechseln |

### Verwandte Seiten

- [Tunnel-Ubersicht](/de/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [Sicherheits-Ubersicht](/de/prx/security/)
