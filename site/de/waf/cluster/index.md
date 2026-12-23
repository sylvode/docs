---
title: Cluster-Modus Übersicht
description: "WAF Cluster-Modus für horizontale Skalierung. QUIC-basierte Inter-Knoten-Kommunikation, Raft-inspirierte Leader-Wahl, automatische Regel-/Konfigurationssynchronisierung und mTLS-Zertifikatsverwaltung."
---
# Cluster-Modus

WAF unterstützt Multi-Knoten-Cluster-Bereitstellungen für horizontale Skalierung und Hochverfügbarkeit. Der Cluster-Modus verwendet QUIC-basierte Inter-Knoten-Kommunikation, Raft-inspirierte Leader-Wahl und automatische Synchronisierung von Regeln, Konfiguration und Sicherheitsereignissen auf allen Knoten.

::: info
Der Cluster-Modus ist vollständig optional. Standardmäßig läuft WAF im Standalone-Modus ohne Cluster-Overhead. Durch Hinzufügen eines `[cluster]`-Abschnitts zur Konfiguration aktivieren.
:::

## Architektur

Ein WAF-Cluster besteht aus einem **Main**-Knoten und einem oder mehreren **Worker**-Knoten:

```mermaid
graph TB
    subgraph Cluster["WAF Cluster"]
        MAIN["Main-Knoten (node-a)<br/>Leader-Wahl + Konfigurationsquelle"]
        WORKER1["Worker-Knoten (node-b)<br/>Traffic-Verarbeitung"]
        WORKER2["Worker-Knoten (node-c)<br/>Traffic-Verarbeitung"]
    end

    DB["PostgreSQL<br/>(Geteilt oder Repliziert)"]

    MAIN <-->|QUIC + mTLS| WORKER1
    MAIN <-->|QUIC + mTLS| WORKER2
    MAIN --> DB
    WORKER1 --> DB
    WORKER2 --> DB
```

### Knoten-Rollen

| Rolle | Beschreibung |
|-------|-------------|
| `main` | Hält die maßgebliche Konfiguration und den Regelsatz. Überträgt Updates an Worker. Nimmt an Leader-Wahl teil. |
| `worker` | Verarbeitet Traffic und wendet die WAF-Pipeline an. Empfängt Konfigurations- und Regelupdates vom Main-Knoten. Überträgt Sicherheitsereignisse zurück an Main. |
| `auto` | Nimmt an der Raft-inspirierten Leader-Wahl teil. Jeder Knoten kann zum Main werden. |

## Was wird synchronisiert

| Daten | Richtung | Intervall |
|-------|----------|----------|
| Regeln | Main zu Workern | Alle 10s (konfigurierbar) |
| Konfiguration | Main zu Workern | Alle 30s (konfigurierbar) |
| Sicherheitsereignisse | Worker zu Main | Alle 5s oder 100 Ereignisse (was zuerst eintritt) |
| Statistiken | Worker zu Main | Alle 10s |

## Inter-Knoten-Kommunikation

Die gesamte Cluster-Kommunikation verwendet QUIC (via Quinn) über UDP mit gegenseitigem TLS (mTLS):

- **Port:** `16851` (Standard)
- **Verschlüsselung:** mTLS mit automatisch generierten oder vorab bereitgestellten Zertifikaten
- **Protokoll:** Benutzerdefiniertes Binärprotokoll über QUIC-Streams
- **Verbindung:** Dauerhaft mit automatischer Wiederverbindung

## Leader-Wahl

Wenn `role = "auto"` konfiguriert ist, verwenden Knoten ein Raft-inspiriertes Wahlprotokoll:

| Parameter | Standard | Beschreibung |
|-----------|---------|-------------|
| `timeout_min_ms` | `150` | Minimaler Wahltimeout (zufälliger Bereich) |
| `timeout_max_ms` | `300` | Maximaler Wahltimeout (zufälliger Bereich) |
| `heartbeat_interval_ms` | `50` | Main-zu-Worker-Heartbeat-Intervall |
| `phi_suspect` | `8.0` | Phi-Accrual-Failure-Detector Verdacht-Schwellenwert |
| `phi_dead` | `12.0` | Phi-Accrual-Failure-Detector Tot-Schwellenwert |

Wenn der Main-Knoten nicht erreichbar wird, warten Worker auf einen zufälligen Timeout im konfigurierten Bereich, bevor sie eine Wahl einleiten. Der erste Knoten, der eine Mehrheit der Stimmen erhält, wird der neue Main.

## Gesundheitsüberwachung

Der Cluster-Health-Checker läuft auf jedem Knoten und überwacht die Peer-Konnektivität:

```toml
[cluster.health]
check_interval_secs   = 5    # Health-Check-Häufigkeit
max_missed_heartbeats = 3    # Peer nach N verpassten Heartbeats als ungesund markieren
```

Ungesunde Knoten werden vom Cluster ausgeschlossen, bis sie sich erholen und neu synchronisieren.

## Zertifikatsverwaltung

Cluster-Knoten authentifizieren sich gegenseitig mit mTLS-Zertifikaten:

- **Auto-Generierungsmodus:** Der Main-Knoten generiert ein CA-Zertifikat und signiert Knotenzertifikate automatisch beim ersten Start. Worker-Knoten erhalten ihre Zertifikate während des Beitrittsprozesses.
- **Vorab bereitgestellter Modus:** Zertifikate werden offline generiert und vor dem Start auf jeden Knoten verteilt.

```toml
[cluster.crypto]
ca_cert        = "/certs/cluster-ca.pem"
node_cert      = "/certs/node-a.pem"
node_key       = "/certs/node-a.key"
auto_generate  = true
ca_validity_days    = 3650   # 10 Jahre
node_validity_days  = 365    # 1 Jahr
renewal_before_days = 7      # 7 Tage vor Ablauf automatisch erneuern
```

## Nächste Schritte

- [Cluster-Bereitstellung](#deployment) -- Schritt-für-Schritt-Multi-Knoten-Einrichtungsanleitung
- [Konfigurationsreferenz](/de/waf/configuration/#reference) -- Alle Cluster-Konfigurationsschlüssel
- [Fehlerbehebung](/de/waf/troubleshooting/) -- Häufige Cluster-Probleme

---

## Cluster-Bereitstellung {#deployment}

Diese Anleitung führt durch die Bereitstellung eines Drei-Knoten-WAF-Clusters mit einem Main-Knoten und zwei Worker-Knoten.

### Voraussetzungen

- Drei Server (oder Docker-Hosts) mit Netzwerkkonnektivität auf UDP-Port `16851`
- PostgreSQL 16+ zugänglich von allen Knoten (geteilt oder repliziert)
- WAF-Binärdatei auf jedem Knoten installiert (oder Docker-Images verfügbar)

### Schritt 1: Cluster-Zertifikate generieren

CA- und Knotenzertifikate mit dem cert-init-Container oder manuell mit OpenSSL generieren.

**Mit Docker Compose (empfohlen):**

Das Repository enthält eine `docker-compose.cluster.yml`-Datei, die die Zertifikatsgenerierung übernimmt:

```bash
# Zertifikate generieren
docker compose -f docker-compose.cluster.yml run --rm cert-init
```

Dies erstellt Zertifikate in einem gemeinsamen Volume:

```
cluster_certs/
├── cluster-ca.pem      # CA-Zertifikat
├── cluster-ca.key      # CA-Privater-Schlüssel (nur Main-Knoten)
├── node-a.pem          # Main-Knoten-Zertifikat
├── node-a.key          # Main-Knoten-Privater-Schlüssel
├── node-b.pem          # Worker-Knoten-B-Zertifikat
├── node-b.key          # Worker-Knoten-B-Privater-Schlüssel
├── node-c.pem          # Worker-Knoten-C-Zertifikat
└── node-c.key          # Worker-Knoten-C-Privater-Schlüssel
```

**Mit auto_generate:**

Alternativ `auto_generate = true` auf dem Main-Knoten setzen. Worker-Knoten erhalten Zertifikate während des Beitrittsprozesses:

```toml
[cluster.crypto]
auto_generate = true
```

### Schritt 2: Main-Knoten konfigurieren

`configs/cluster-node-a.toml` erstellen:

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-a"
role        = "main"
listen_addr = "0.0.0.0:16851"
seeds       = []                # Main hat keine Seeds

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
ca_key    = "/certs/cluster-ca.key"   # Main hält den CA-Schlüssel
node_cert = "/certs/node-a.pem"
node_key  = "/certs/node-a.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5
stats_interval_secs        = 10
events_queue_size          = 10000

[cluster.election]
timeout_min_ms        = 150
timeout_max_ms        = 300
heartbeat_interval_ms = 50

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### Schritt 3: Worker-Knoten konfigurieren

`configs/cluster-node-b.toml` erstellen (und ähnlich für node-c):

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-b"
role        = "worker"
listen_addr = "0.0.0.0:16851"
seeds       = ["node-a:16851"]    # Zeigt auf den Main-Knoten

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
node_cert = "/certs/node-b.pem"
node_key  = "/certs/node-b.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### Schritt 4: Cluster starten

**Mit Docker Compose:**

```bash
docker compose -f docker-compose.cluster.yml up -d
```

**Manuell:**

Knoten in der Reihenfolge starten: zuerst Datenbank, dann Main, dann Worker:

```bash
# Auf jedem Knoten
prx-waf -c /etc/waf/config.toml run
```

### Schritt 5: Cluster verifizieren

Cluster-Status von jedem Knoten aus prüfen:

```bash
# Via Admin-UI — zum Cluster-Dashboard navigieren

# Via API
curl -H "Authorization: Bearer $TOKEN" http://node-a:9527/api/cluster/status
```

Erwartete Antwort:

```json
{
  "cluster_enabled": true,
  "node_id": "node-a",
  "role": "main",
  "peers": [
    {"node_id": "node-b", "role": "worker", "status": "healthy"},
    {"node_id": "node-c", "role": "worker", "status": "healthy"}
  ],
  "sync": {
    "last_rule_sync": "2026-03-21T10:00:00Z",
    "last_config_sync": "2026-03-21T10:00:00Z"
  }
}
```

### Load-Balancer-Integration

Einen externen Load-Balancer (z.B. HAProxy, Nginx oder einen Cloud-LB) vor den Cluster schalten, um Client-Traffic auf alle Knoten zu verteilen:

```
                    ┌──── node-a (main)   :80/:443
Client → LB ───────┼──── node-b (worker) :80/:443
                    └──── node-c (worker) :80/:443
```

Jeder Knoten verarbeitet Traffic unabhängig durch die WAF-Pipeline. Der Main-Knoten ist auch ein traffic-verarbeitender Knoten -- er ist nicht auf Koordinationsaufgaben beschränkt.

::: tip
Den `/health`-Endpunkt für Load-Balancer-Health-Checks verwenden:
```
GET http://node-a/health → 200 OK
```
:::

### Cluster skalieren

Einen neuen Worker-Knoten hinzufügen:

1. Zertifikat für den neuen Knoten generieren (oder `auto_generate` verwenden)
2. Neuen Knoten mit `seeds = ["node-a:16851"]` konfigurieren
3. Knoten starten -- er tritt automatisch dem Cluster bei und synchronisiert sich

Einen Knoten entfernen: Einfach stoppen. Der Cluster-Health-Checker erkennt den Abgang und schließt ihn aus der Synchronisierung aus.

### Nächste Schritte

- [Cluster-Modus Übersicht](/de/waf/cluster/) -- Architektur und Synchronisierungsdetails
- [Konfigurationsreferenz](/de/waf/configuration/#reference) -- Alle Cluster-Konfigurationsschlüssel
- [Fehlerbehebung](/de/waf/troubleshooting/) -- Häufige Cluster-Bereitstellungsprobleme
