---
title: Netzwerkschutz
---

# Netzwerkschutz

---

## Werbung und bösartige Domain-Blockierung {#adblock}

SD enthält eine eingebaute Adblock-Engine, die Werbung, Tracker und bekannte bösartige Domains auf DNS-Ebene blockiert, indem Einträge in die System-Hosts-Datei geschrieben werden (`/etc/hosts` unter Linux/macOS, `C:\Windows\System32\drivers\etc\hosts` unter Windows). Filterlisten werden lokal unter `~/.sd/adblock/` gespeichert und unterstützen sowohl Adblock Plus (ABP)-Syntax als auch das Hosts-Datei-Format.

### Funktionsweise

Wenn Adblock aktiviert wird, führt SD folgende Schritte durch:

1. Konfigurierte Filterlisten herunterladen (EasyList, abuse.ch URLhaus usw.)
2. ABP-Regeln (`||domain.com^`) und Hosts-Einträge (`0.0.0.0 domain.com`) parsen
3. Alle blockierten Domains in die System-Hosts-Datei schreiben, auf `0.0.0.0` zeigend
4. Jeden blockierten Domain-Lookup in `~/.sd/adblock/blocked_log.jsonl` protokollieren

::: tip
Für vollständige DNS-Filterung mit vorgelagerter Weiterleitung Adblock mit dem [DNS-Proxy](#dns-proxy) kombinieren. Der Proxy integriert Adblock-Regeln, IOC-Domain-Feeds und benutzerdefinierte Blocklists in einem einzigen Resolver.
:::

### Befehle

#### Schutz aktivieren

Filterlisten herunterladen und DNS-Blockierung über die Hosts-Datei installieren. Erfordert Root-/Administrator-Rechte.

```bash
sudo sd adblock enable
```

Ausgabe:

```
>>> Enabling adblock protection...
  Loaded 4 lists (128432 rules)
success: Adblock enabled: 95211 domains blocked via /etc/hosts
  Lists: ["easylist", "easyprivacy", "urlhaus-domains", "malware-domains"]
  Log: /home/user/.sd/adblock/blocked_log.jsonl
```

#### Schutz deaktivieren

Alle SD-Einträge aus der Hosts-Datei entfernen. Anmeldedaten und zwischengespeicherte Listen bleiben erhalten.

```bash
sudo sd adblock disable
```

#### Filterlisten synchronisieren

Alle konfigurierten Filterlisten zwangsweise neu herunterladen. Wenn Adblock aktuell aktiviert ist, wird die Hosts-Datei automatisch mit den neuen Regeln aktualisiert.

```bash
sudo sd adblock sync
```

#### Statistiken anzeigen

Aktuellen Status, geladene Listen, Regelanzahl und Blockprotokoll-Größe anzeigen.

```bash
sd adblock stats
```

Ausgabe:

```
Adblock Engine Statistics
  Status:        ENABLED
  Lists loaded:  4
  Total rules:   128432
  Cache dir:     /home/user/.sd/adblock
  Last sync:     2026-03-20T14:30:00Z
  Blocked log:   1842 entries

  - easylist
  - easyprivacy
  - urlhaus-domains
  - malware-domains
```

#### URL oder Domain prüfen

Testen, ob eine bestimmte URL oder Domain von den aktuellen Filterlisten blockiert wird.

```bash
sd adblock check ads.example.com
sd adblock check https://tracker.analytics.io/pixel.js
```

Wenn die Domain nicht vollständig mit Schema qualifiziert ist, stellt SD automatisch `https://` voran.

Ausgabe:

```
BLOCKED ads.example.com -> Ads
```

oder:

```
ALLOWED docs.example.com
```

#### Blockprotokoll anzeigen

Letzte blockierte Einträge aus dem persistenten JSONL-Protokoll anzeigen. Das Flag `--count` steuert, wie viele Einträge angezeigt werden (Standard: 50).

```bash
sd adblock log
sd adblock log --count 100
```

Jeder Protokolleintrag enthält einen Zeitstempel, die Domain, URL, Kategorie und Quelle.

#### Benutzerdefinierte Filterliste hinzufügen

Eine Drittanbieter- oder benutzerdefinierte Filterliste nach Name und URL hinzufügen. Das Flag `--category` klassifiziert die Liste (Standard: `unknown`).

Verfügbare Kategorien: `ads`, `tracking`, `malware`, `social`.

```bash
sd adblock add my-blocklist https://example.com/blocklist.txt --category malware
```

#### Filterliste entfernen

Eine zuvor hinzugefügte Filterliste nach Name entfernen.

```bash
sd adblock remove my-blocklist
```

### Standard-Filterlisten

SD enthält die folgenden eingebauten Filterquellen:

| Liste | Kategorie | Beschreibung |
|-------|-----------|-------------|
| EasyList | Werbung | Community-gepflegte Anzeigen-Filterliste |
| EasyPrivacy | Tracking | Tracker- und Fingerprinting-Schutz |
| URLhaus-Domains | Malware | abuse.ch bösartige URL-Domains |
| Malware-Domains | Malware | Bekannte Malware-Verteilungs-Domains |

### Filterlisten-Format

Benutzerdefinierte Listen können entweder Adblock Plus (ABP)-Syntax oder Hosts-Datei-Format verwenden:

**ABP-Format:**

```
||ads.example.com^
||tracker.analytics.io^
```

**Hosts-Format:**

```
0.0.0.0 ads.example.com
127.0.0.1 tracker.analytics.io
```

Zeilen, die mit `!`, `#` oder `[` beginnen, werden als Kommentare behandelt und ignoriert.

### Datenverzeichnis-Struktur

```
~/.sd/adblock/
  enabled           # Flag-Datei (vorhanden wenn Adblock aktiv)
  config.json       # Quelllisten-Konfiguration
  blocked_log.jsonl # Persistentes Blockprotokoll
  lists/            # Zwischengespeicherte Filterlisten-Dateien
```

::: warning
Das Aktivieren und Deaktivieren von Adblock modifiziert die System-Hosts-Datei. Immer `sd adblock disable` verwenden, um Einträge sauber zu entfernen, anstatt die Hosts-Datei manuell zu bearbeiten. Der Befehl erfordert Root-/Administrator-Rechte.
:::

### Beispiele

**Vollständiger Setup-Workflow:**

```bash
# Mit Standardlisten aktivieren
sudo sd adblock enable

# Benutzerdefinierte Malware-Blocklist hinzufügen
sd adblock add threatfox-domains https://threatfox.abuse.ch/export/hostfile/ --category malware

# Neu synchronisieren, um die neue Liste herunterzuladen
sudo sd adblock sync

# Prüfen, ob eine bekannte bösartige Domain blockiert ist
sd adblock check malware-c2.example.com

# Statistiken prüfen
sd adblock stats

# Letzte Blockierungen anzeigen
sd adblock log --count 20
```

**Deaktivieren und bereinigen:**

```bash
sudo sd adblock disable
```

### Nächste Schritte

- [DNS-Proxy](#dns-proxy) einrichten für vollständige DNS-Filterung mit vorgelagerter Weiterleitung
- [Webhook-Alarme](../alerts/) konfigurieren, um bei blockierten Domains benachrichtigt zu werden
- Die [CLI-Referenz](/de/sd/cli/) für die vollständige Befehlsliste erkunden

---

## DNS-Proxy {#dns-proxy}

Der Befehl `sd dns-proxy` startet einen lokalen DNS-Proxy-Server, der DNS-Abfragen abfängt und sie durch drei Engines filtert, bevor sie an einen vorgelagerten Resolver weitergeleitet werden:

1. **Adblock-Engine** -- blockiert Werbung, Tracker und bösartige Domains aus Filterlisten
2. **IOC-Domain-Feed** -- blockiert Domains aus Bedrohungsgeheimdienst-Indikatoren für Kompromittierung
3. **Benutzerdefinierte DNS-Blocklist** -- blockiert Domains aus benutzerdefinierten Listen

Abfragen, die einem Filter entsprechen, werden mit `0.0.0.0` (NXDOMAIN) beantwortet. Alle anderen Abfragen werden an den konfigurierten vorgelagerten DNS-Server weitergeleitet. Jede Abfrage und ihr Auflösungsstatus wird in einer JSONL-Datei protokolliert.

### Schnellstart

```bash
# DNS-Proxy mit Standardwerten starten (lauscht 127.0.0.1:53, vorgelagerter 8.8.8.8:53)
sudo sd dns-proxy
```

::: tip
Der Proxy lauscht standardmäßig auf Port 53, was Root-Rechte erfordert. Für unprivilegiertes Testen einen hohen Port wie `--listen 127.0.0.1:5353` verwenden.
:::

### Befehlsoptionen

```bash
sd dns-proxy [OPTIONS]
```

| Option | Standard | Beschreibung |
|--------|---------|-------------|
| `--listen` | `127.0.0.1:53` | Adresse und Port zum Lauschen |
| `--upstream` | `8.8.8.8:53` | Vorgelagerter DNS-Server für nicht blockierte Abfragen |
| `--log-path` | `/tmp/sd-dns.log` | Pfad für die JSONL-Abfrage-Protokolldatei |

### Verwendungsbeispiele

#### Grundlegende Verwendung

Proxy mit Standard-Adresse und Google DNS als Upstream starten:

```bash
sudo sd dns-proxy
```

Ausgabe:

```
>>> Starting DNS proxy (listen=127.0.0.1:53, upstream=8.8.8.8:53, log=/tmp/sd-dns.log)
>>> Filter engines: adblock + dns_blocklist + ioc_domains
>>> Press Ctrl+C to stop.
```

#### Benutzerdefinierte Lausch-Adresse und Upstream

Cloudflare DNS als Upstream und einen benutzerdefinierten Port verwenden:

```bash
sudo sd dns-proxy --listen 127.0.0.1:5353 --upstream 1.1.1.1:53
```

#### Benutzerdefinierter Protokoll-Pfad

Abfrage-Protokolle an einen bestimmten Speicherort schreiben:

```bash
sudo sd dns-proxy --log-path /var/log/sd/dns-queries.jsonl
```

#### Kombination mit Adblock

Der DNS-Proxy lädt automatisch Adblock-Filterlisten aus `~/.sd/adblock/`. Für beste Abdeckung:

```bash
# Schritt 1: Adblock-Listen aktivieren und synchronisieren
sudo sd adblock enable
sd adblock sync

# Schritt 2: DNS-Proxy starten (lädt Adblock-Regeln automatisch)
sudo sd dns-proxy
```

Der Proxy liest dieselben zwischengespeicherten Filterlisten wie `sd adblock`. Alle über `sd adblock add` hinzugefügten Listen sind nach dem Neustart automatisch für den Proxy verfügbar.

### System für die Proxy-Nutzung konfigurieren

#### Linux (systemd-resolved)

`/etc/systemd/resolved.conf` bearbeiten:

```ini
[Resolve]
DNS=127.0.0.1
```

Dann neu starten:

```bash
sudo systemctl restart systemd-resolved
```

#### Linux (resolv.conf)

```bash
echo "nameserver 127.0.0.1" | sudo tee /etc/resolv.conf
```

#### macOS

```bash
sudo networksetup -setdnsservers Wi-Fi 127.0.0.1
```

Zum Rückgängigmachen:

```bash
sudo networksetup -setdnsservers Wi-Fi empty
```

::: warning
Die Umleitung des gesamten DNS-Verkehrs zum lokalen Proxy bedeutet, dass wenn der Proxy gestoppt wird, die DNS-Auflösung fehlschlägt, bis die ursprünglichen Einstellungen wiederhergestellt oder der Proxy neu gestartet wird.
:::

### Protokollformat

Der DNS-Proxy schreibt JSONL (ein JSON-Objekt pro Zeile) in den konfigurierten Protokoll-Pfad. Jeder Eintrag enthält:

```json
{
  "timestamp": "2026-03-20T14:30:00.123Z",
  "query": "ads.example.com",
  "type": "A",
  "action": "blocked",
  "filter": "adblock",
  "upstream_ms": null
}
```

```json
{
  "timestamp": "2026-03-20T14:30:00.456Z",
  "query": "docs.example.com",
  "type": "A",
  "action": "forwarded",
  "filter": null,
  "upstream_ms": 12
}
```

| Feld | Beschreibung |
|------|-------------|
| `timestamp` | ISO 8601-Zeitstempel der Abfrage |
| `query` | Der abgefragte Domain-Name |
| `type` | DNS-Eintragstyp (A, AAAA, CNAME usw.) |
| `action` | `blocked` oder `forwarded` |
| `filter` | Welcher Filter übereinstimmte: `adblock`, `ioc`, `blocklist` oder `null` |
| `upstream_ms` | Hin-und-Rück-Zeit zum vorgelagerten DNS (null wenn blockiert) |

### Architektur

```
Client DNS Query (port 53)
        |
        v
  +------------------+
  |  sd dns-proxy     |
  |                  |
  |  1. Adblock      |---> blocked? --> respond 0.0.0.0
  |  2. IOC domains  |---> blocked? --> respond 0.0.0.0
  |  3. DNS blocklist |---> blocked? --> respond 0.0.0.0
  |                  |
  |  Not blocked:    |
  |  Forward to      |---> upstream DNS (e.g. 8.8.8.8)
  |  upstream         |<--- response
  |                  |
  |  Log to JSONL    |
  +------------------+
        |
        v
  Client receives response
```

### Als Dienst ausführen

DNS-Proxy als persistenten systemd-Dienst ausführen:

```bash
# Systemd-Unit-Datei erstellen
sudo tee /etc/systemd/system/sd-dns.service << 'EOF'
[Unit]
Description=SD DNS Proxy
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sd dns-proxy --listen 127.0.0.1:53 --upstream 8.8.8.8:53 --log-path /var/log/sd/dns-queries.jsonl
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

# Aktivieren und starten
sudo systemctl daemon-reload
sudo systemctl enable --now sd-dns
```

::: tip
Für eine vollständig verwaltete Hintergrunderfahrung erwägen Sie stattdessen `sd daemon` zu verwenden, der Echtzeit-Dateiüberwachung, automatische Signatur-Updates kombiniert und um DNS-Proxy-Funktionalität erweitert werden kann.
:::

### Nächste Schritte

- [Adblock-Filterlisten](#adblock) für umfassende Domain-Blockierung konfigurieren
- [Echtzeitüberwachung](../realtime/) für Dateisystemschutz neben DNS-Filterung einrichten
- Die [Konfigurationsreferenz](/de/sd/configuration/#reference) für proxybezogene Einstellungen prüfen
