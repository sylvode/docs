---
title: Remote-Knoten
description: Ubersicht uber das PRX-Remote-Knotensystem fur verteilte Agentenausfuhrung uber mehrere Maschinen.
---
# Remote-Knoten

PRX unterstutzt verteilte Agentenausfuhrung uber Remote-Knoten. Ein Knoten ist eine PRX-Instanz, die auf einer separaten Maschine lauft und mit einem Controller fur delegierte Aufgabenausfuhrung gekoppelt werden kann.

## Ubersicht

Das Knotensystem ermoglicht:

- **Verteilte Ausfuhrung** -- Agentenaufgaben auf entfernten Maschinen ausfuhren
- **Spezialisierte Umgebungen** -- Knoten mit GPU-Zugang, spezifischen Werkzeugen oder Netzwerkstandorten
- **Lastverteilung** -- Agenten-Arbeitslast uber mehrere Maschinen verteilen
- **Headless-Betrieb** -- Knoten laufen als Daemons ohne lokale Benutzeroberflache

## Architektur

```
┌──────────────┐         ┌──────────────┐
│  Controller  │◄──────► │   Knoten A   │
│  (primar)    │         │  (GPU-Host)  │
│              │         └──────────────┘
│              │         ┌──────────────┐
│              │◄──────► │   Knoten B   │
│              │         │  (Staging)   │
└──────────────┘         └──────────────┘
```

## Konfiguration

```toml
[node]
mode = "controller"  # "controller" | "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"  # "static" | "mdns"
peers = ["192.168.1.101:3121"]
```

## Verwandte Seiten

- [Knoten-Kopplung](#pairing)
- [Kommunikationsprotokoll](#protocol)
- [Sicherheits-Kopplung](/de/prx/security/policy-engine#pairing)

---

## Knoten-Kopplung {#pairing}

Bevor ein Knoten Aufgaben von einem Controller empfangen kann, mussen sie gekoppelt werden. Die Kopplung stellt gegenseitiges Vertrauen durch kryptografische Identitatsverifizierung her.

### Kopplungsprozess

1. Den Knoten im Kopplungsmodus starten: `prx node pair`
2. Der Knoten zeigt einen Kopplungscode (6-stellige PIN) an
3. Auf dem Controller die Kopplung einleiten: `prx pair add --address <knoten-ip>:3121`
4. Den Kopplungscode bei Aufforderung eingeben
5. Beide Seiten tauschen Ed25519-offentliche Schlussel aus und verifizieren sie

### Konfiguration

```toml
[node.pairing]
auto_accept = false
pairing_timeout_secs = 120
max_paired_controllers = 3
```

### Knoten verwalten

```bash
# Auf dem Controller
prx node list              # Gekoppelte Knoten auflisten
prx node status <node-id>  # Knotenstatus prufen
prx node unpair <node-id>  # Knoten-Kopplung entfernen

# Auf dem Knoten
prx node pair              # Kopplungsmodus betreten
prx node info              # Knotenidentitat anzeigen
```

### Verwandte Seiten

- [Knoten-Ubersicht](/de/prx/nodes/)
- [Kommunikationsprotokoll](#protocol)
- [Gerate-Kopplung](/de/prx/security/policy-engine#pairing)

---

## Knoten-Kommunikationsprotokoll {#protocol}

PRX-Knoten kommunizieren uber ein verschlusseltes, authentifiziertes Protokoll uber TCP. Diese Seite beschreibt das Wire-Format und die Nachrichtentypen.

### Transport

- **Protokoll**: TCP mit TLS 1.3 (gegenseitige Authentifizierung uber gekoppelte Schlussel)
- **Serialisierung**: Langenprafixierte MessagePack-Frames
- **Komprimierung**: Optionale LZ4-Frame-Komprimierung

### Nachrichtentypen

| Typ | Richtung | Beschreibung |
|-----|----------|-------------|
| `TaskRequest` | Controller -> Knoten | Dem Knoten eine Aufgabe zuweisen |
| `TaskResult` | Knoten -> Controller | Ergebnis der Aufgabenausfuhrung zuruckgeben |
| `StatusQuery` | Controller -> Knoten | Knotenstatus anfordern |
| `StatusReport` | Knoten -> Controller | Knotengesundheit und -kapazitat berichten |
| `Heartbeat` | Bidirektional | Keepalive und Latenzmessung |
| `Cancel` | Controller -> Knoten | Eine laufende Aufgabe abbrechen |

### Konfiguration

```toml
[node.protocol]
tls_version = "1.3"
compression = "lz4"  # "lz4" | "none"
max_frame_size_kb = 4096
heartbeat_interval_secs = 15
connection_timeout_secs = 10
```

### Verbindungslebenszyklus

1. **Verbinden** -- TCP-Verbindung herstellen
2. **TLS-Handshake** -- gegenseitige Authentifizierung mit gekoppelten Schlusseln
3. **Protokollverhandlung** -- Version und Komprimierung vereinbaren
4. **Aktiv** -- Nachrichten austauschen
5. **Ordnungsgemasses Schliessen** -- Trennungsnachricht senden und schliessen

### Verwandte Seiten

- [Knoten-Ubersicht](/de/prx/nodes/)
- [Knoten-Kopplung](#pairing)
