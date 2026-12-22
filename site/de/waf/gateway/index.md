---
title: Gateway-Übersicht
description: "WAFs Pingora-basierter Reverse-Proxy-Gateway. HTTP/1.1, HTTP/2, HTTP/3 via QUIC, Load-Balancing, Antwort-Caching, WebSocket-Tunnel und SSL-Automatisierung."
---
# Gateway

WAF basiert auf [Pingora](https://github.com/cloudflare/pingora), Cloudflares Rust-HTTP-Proxy-Bibliothek. Das Gateway verarbeitet den gesamten eingehenden Traffic, leitet Anfragen an Upstream-Backends weiter und wendet die WAF-Erkennungspipeline vor der Weiterleitung an.

## Protokollunterstützung

| Protokoll | Status | Hinweise |
|-----------|--------|---------|
| HTTP/1.1 | Unterstützt | Standard |
| HTTP/2 | Unterstützt | Automatisches Upgrade via ALPN |
| HTTP/3 (QUIC) | Optional | Via Quinn-Bibliothek, erfordert `[http3]`-Konfiguration |
| WebSocket | Unterstützt | Vollduplex-Proxying |

## Hauptfunktionen

### Load-Balancing

WAF verteilt Traffic auf Upstream-Backends mit gewichtetem Round-Robin-Load-Balancing. Jeder Host-Eintrag kann mehrere Upstream-Server mit relativen Gewichtungen angeben:

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
guard_status = true
```

Hosts können auch über die Admin-UI oder die REST-API unter `/api/hosts` verwaltet werden.

### Antwort-Caching

Das Gateway enthält einen moka-basierten LRU-In-Memory-Cache, um die Last auf Upstream-Servern zu reduzieren:

```toml
[cache]
enabled          = true
max_size_mb      = 256       # Maximale Cache-Größe
default_ttl_secs = 60        # Standard-TTL für gecachte Antworten
max_ttl_secs     = 3600      # Maximale TTL-Begrenzung
```

Der Cache respektiert Standard-HTTP-Cache-Header (`Cache-Control`, `Expires`, `ETag`, `Last-Modified`) und unterstützt Cache-Invalidierung via Admin-API.

### Reverse-Tunnel

WAF kann WebSocket-basierte Reverse-Tunnel erstellen (ähnlich Cloudflare Tunnels), um interne Dienste ohne offene eingehende Firewall-Ports bereitzustellen:

```bash
# Aktive Tunnel auflisten
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/tunnels

# Einen Tunnel erstellen
curl -X POST -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"internal-api","target":"http://192.168.1.10:3000"}' \
  http://localhost:9527/api/tunnels
```

### Anti-Hotlinking

Das Gateway unterstützt Referer-basierter Hotlink-Schutz pro Host. Wenn aktiviert, werden Anfragen ohne einen gültigen Referer-Header von der konfigurierten Domain blockiert. Dies wird pro Host in der Admin-UI oder via API konfiguriert.

## Architektur

```mermaid
graph LR
    CLIENT["Client"] --> LISTEN["Pingora-Listener<br/>TCP / TLS / QUIC"]
    LISTEN --> WAF["WAF-Engine<br/>16 Phasen"]
    WAF -->|pass| CACHE{"Cache<br/>Treffer?"}
    CACHE -->|hit| RESP["Antwort"]
    CACHE -->|miss| LB["Load Balancer<br/>Gewichtetes Round-Robin"]
    LB --> UP1["Upstream 1"]
    LB --> UP2["Upstream 2"]
    LB --> UP3["Upstream N"]
    UP1 --> RESP
    UP2 --> RESP
    UP3 --> RESP
```

## Nächste Schritte

- [Reverse-Proxy](#reverse-proxy) -- Detaillierte Backend-Routing- und Load-Balancing-Konfiguration
- [SSL/TLS](#ssl-tls) -- HTTPS, Let's Encrypt und HTTP/3-Einrichtung
- [Konfigurationsreferenz](/de/waf/configuration/#reference) -- Alle Gateway-Konfigurationsschlüssel

---

## Reverse-Proxy-Konfiguration {#reverse-proxy}

WAF fungiert als Reverse-Proxy und leitet Client-Anfragen nach dem Durchlaufen der WAF-Erkennungspipeline an Upstream-Backend-Server weiter. Diese Seite behandelt Host-Routing, Load-Balancing und Proxy-Konfiguration.

### Host-Konfiguration

Jede geschützte Domain erfordert einen Host-Eintrag, der eingehende Anfragen einem Upstream-Backend zuordnet. Hosts können auf drei Arten konfiguriert werden:

#### Via TOML-Konfigurationsdatei

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
ssl         = false
guard_status = true
```

#### Via Admin-UI

1. Im Seitenmenü zu **Hosts** navigieren
2. **Host hinzufügen** klicken
3. Host-Details ausfüllen
4. **Speichern** klicken

#### Via REST-API

```bash
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "10.0.0.1",
    "remote_port": 8080,
    "ssl": false,
    "guard_status": true
  }'
```

### Host-Felder

| Feld | Typ | Erforderlich | Beschreibung |
|------|-----|-------------|-------------|
| `host` | `string` | Ja | Der zu matchende Domainname (z.B. `example.com`) |
| `port` | `integer` | Ja | Port für den Listener (üblicherweise `80` oder `443`) |
| `remote_host` | `string` | Ja | Upstream-Backend-IP oder Hostname |
| `remote_port` | `integer` | Ja | Upstream-Backend-Port |
| `ssl` | `boolean` | Nein | Ob Upstream HTTPS verwendet (Standard: `false`) |
| `guard_status` | `boolean` | Nein | WAF-Schutz für diesen Host aktivieren (Standard: `true`) |

### Load-Balancing

WAF verwendet gewichtetes Round-Robin-Load-Balancing auf Upstream-Backends. Wenn mehrere Backends für einen Host konfiguriert sind, wird Traffic proportional zu ihren Gewichtungen verteilt.

::: info
Mehrere Upstream-Backends pro Host können über die Admin-UI oder API konfiguriert werden. Die TOML-Konfigurationsdatei unterstützt einzelne Backend-Host-Einträge.
:::

### Anfrage-Header

WAF fügt weitergeleiteten Anfragen automatisch Standard-Proxy-Header hinzu:

| Header | Wert |
|--------|------|
| `X-Real-IP` | Ursprüngliche IP-Adresse des Clients |
| `X-Forwarded-For` | Client-IP (an vorhandene Kette angehängt) |
| `X-Forwarded-Proto` | `http` oder `https` |
| `X-Forwarded-Host` | Ursprünglicher Host-Header-Wert |

### Anfrage-Body-Größenlimit

Die maximale Anfrage-Body-Größe wird durch die Sicherheitskonfiguration gesteuert:

```toml
[security]
max_request_body_bytes = 10485760  # 10 MB
```

Anfragen, die dieses Limit überschreiten, werden mit einer 413 Payload Too Large-Antwort abgelehnt, bevor sie die WAF-Pipeline erreichen.

### Hosts verwalten

#### Alle Hosts auflisten

```bash
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/hosts
```

#### Einen Host aktualisieren

```bash
curl -X PUT http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"guard_status": false}'
```

#### Einen Host löschen

```bash
curl -X DELETE http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN"
```

### IP-basierte Regeln

WAF unterstützt IP-basierte Allow- und Block-Regeln, die in den Phasen 1-4 der Erkennungspipeline ausgewertet werden:

```bash
# Eine IP-Allowlist-Regel hinzufügen
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "10.0.0.0/8", "action": "allow"}'

# Eine IP-Blocklist-Regel hinzufügen
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "203.0.113.50", "action": "block"}'
```

### Nächste Schritte

- [SSL/TLS](#ssl-tls) -- HTTPS mit Let's Encrypt aktivieren
- [Gateway-Übersicht](/de/waf/gateway/) -- Antwort-Caching und Reverse-Tunnel
- [Konfigurationsreferenz](/de/waf/configuration/#reference) -- Alle Proxy-Konfigurationsschlüssel

---

## SSL/TLS-Konfiguration {#ssl-tls}

WAF unterstützt automatische TLS-Zertifikatsverwaltung via Let's Encrypt (ACME v2), manuelle Zertifikatskonfiguration und HTTP/3 via QUIC. Diese Seite behandelt alle HTTPS-bezogenen Konfigurationen.

### Automatische Zertifikate (Let's Encrypt)

WAF verwendet die `instant-acme`-Bibliothek, um TLS-Zertifikate automatisch von Let's Encrypt zu beziehen und zu erneuern. Wenn ein Host mit aktiviertem SSL konfiguriert ist, wird WAF:

1. ACME HTTP-01-Challenges auf Port 80 beantworten
2. Ein Zertifikat von Let's Encrypt beziehen
3. Das Zertifikat in der Datenbank speichern
4. Vor Ablauf automatisch erneuern

::: tip
Damit automatische Zertifikate funktionieren, muss Port 80 vom Internet aus erreichbar sein, um ACME HTTP-01-Challenge-Validierung durchzuführen.
:::

### Manuelle Zertifikate

Für Umgebungen, in denen automatisches ACME nicht geeignet ist, Zertifikate manuell konfigurieren:

```toml
[http3]
cert_pem = "/etc/waf/tls/cert.pem"
key_pem  = "/etc/waf/tls/key.pem"
```

Zertifikate können auch über die Admin-UI hochgeladen werden:

1. Im Seitenmenü zu **SSL-Zertifikate** navigieren
2. **Zertifikat hochladen** klicken
3. Zertifikatskette (PEM) und privaten Schlüssel (PEM) angeben
4. Zertifikat einem Host zuordnen

Oder via API:

```bash
curl -X POST http://localhost:9527/api/certificates \
  -H "Authorization: Bearer $TOKEN" \
  -F "cert=@/path/to/cert.pem" \
  -F "key=@/path/to/key.pem" \
  -F "host=example.com"
```

### TLS-Listener

WAF lauscht auf HTTPS-Traffic auf der konfigurierten TLS-Adresse:

```toml
[proxy]
listen_addr     = "0.0.0.0:80"      # HTTP
listen_addr_tls = "0.0.0.0:443"     # HTTPS
```

### HTTP/3 (QUIC)

WAF unterstützt HTTP/3 via der Quinn QUIC-Bibliothek. In der Konfiguration aktivieren:

```toml
[http3]
enabled     = true
listen_addr = "0.0.0.0:443"
cert_pem    = "/etc/waf/tls/cert.pem"
key_pem     = "/etc/waf/tls/key.pem"
```

::: warning
HTTP/3 erfordert ein gültiges TLS-Zertifikat. Die Zertifikats- und Schlüsselpfade müssen angegeben werden, wenn HTTP/3 aktiviert ist. Automatische Let's Encrypt-Zertifikate werden auch für HTTP/3 unterstützt.
:::

HTTP/3 läuft über UDP auf demselben Port wie HTTPS (443). Clients, die QUIC unterstützen, werden automatisch aktualisiert, während andere auf HTTP/2 oder HTTP/1.1 über TCP zurückfallen.

### HTTPS-Weiterleitung

Um den gesamten HTTP-Traffic auf HTTPS umzuleiten, Hosts mit Port 80 (HTTP) und Port 443 (HTTPS) konfigurieren. WAF leitet HTTP-Anfragen automatisch zu ihren HTTPS-Äquivalenten um, wenn SSL für einen Host konfiguriert ist.

### Zertifikatsspeicherung

Alle Zertifikate (automatisch und manuell) werden in der PostgreSQL-Datenbank gespeichert. Die Tabelle `certificates` (Migration `0003`) enthält:

- Zertifikatskette (PEM)
- Privater Schlüssel (verschlüsselt mit AES-256-GCM)
- Domainname
- Ablaufdatum
- ACME-Kontoinformationen (für automatische Erneuerung)

::: info
Private Schlüssel werden im Ruhezustand mit AES-256-GCM verschlüsselt. Der Verschlüsselungsschlüssel wird aus der Konfiguration abgeleitet. Unverschlüsselte private Schlüssel niemals in der Datenbank speichern.
:::

### Docker mit HTTPS

Beim Betrieb in Docker Port 443 für TLS-Traffic mappen:

```yaml
# docker-compose.yml
services:
  waf:
    ports:
      - "80:80"
      - "443:443"
      - "9527:9527"
```

Für HTTP/3 auch den UDP-Port mappen:

```yaml
    ports:
      - "80:80"
      - "443:443/tcp"
      - "443:443/udp"  # HTTP/3 QUIC
      - "9527:9527"
```

### Best Practices

1. **In der Produktion immer HTTPS verwenden.** HTTP sollte nur ACME-Challenges bereitstellen und auf HTTPS umleiten.

2. **HTTP/3 aktivieren** für Clients, die es unterstützen. QUIC bietet schnelleren Verbindungsaufbau und bessere Performance in verlustbehafteten Netzwerken.

3. **Automatische Zertifikate verwenden**, wenn möglich. Let's Encrypt-Zertifikate sind kostenlos, von allen Browsern vertrauenswürdig und werden von WAF automatisch erneuert.

4. **Admin-API-Zugriff einschränken.** Die Admin-API sollte nur von vertrauenswürdigen Netzwerken zugänglich sein:

```toml
[security]
admin_ip_allowlist = ["10.0.0.0/8", "172.16.0.0/12"]
```

### Nächste Schritte

- [Reverse-Proxy](#reverse-proxy) -- Backend-Routing und Host-Konfiguration
- [Gateway-Übersicht](/de/waf/gateway/) -- Antwort-Caching und Tunnel
- [Cluster-Modus](/de/waf/cluster/) -- Multi-Knoten-TLS mit mTLS-Zertifikaten
