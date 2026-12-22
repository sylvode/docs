---
title: Remote Nodes
description: Overview of PRX remote node system for distributed agent execution across machines.
---
# Remote Nodes

PRX supports distributed agent execution through remote nodes. A node is a PRX instance running on a separate machine that can be paired with a controller for delegated task execution.

## მიმოხილვა

The node system enables:

- **Distributed execution** -- run agent tasks on remote machines
- **Specialized environments** -- nodes with GPU access, specific tools, or network locations
- **Load distribution** -- spread agent workload across multiple machines
- **Headless operation** -- nodes run as daemons without a local user interface

## არქიტექტურა

```
┌──────────────┐         ┌──────────────┐
│  Controller  │◄──────► │   Node A     │
│  (primary)   │         │  (GPU host)  │
│              │         └──────────────┘
│              │         ┌──────────────┐
│              │◄──────► │   Node B     │
│              │         │  (staging)   │
└──────────────┘         └──────────────┘
```

## კონფიგურაცია

```toml
[node]
mode = "controller"  # "controller" | "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"  # "static" | "mdns"
peers = ["192.168.1.101:3121"]
```

## Related Pages

- [Node Pairing](#pairing)
- [Communication Protocol](#protocol)
- [Security Pairing](/ka/prx/security/policy-engine#pairing)

---

## კვანძის დაწყვილება {#pairing}

სანამ კვანძი კონტროლერისგან ამოცანებს მიიღებს, ისინი დაწყვილებული უნდა იყოს. დაწყვილება ამყარებს ორმხრივ ნდობას კრიპტოგრაფიული იდენტობის ვერიფიკაციით.

### დაწყვილების პროცესი

1. კვანძის გაშვება დაწყვილების რეჟიმში: `prx node pair`
2. კვანძი აჩვენებს დაწყვილების კოდს (6-ციფრიანი PIN)
3. კონტროლერზე დაწყვილების ინიციირება: `prx pair add --address <node-ip>:3121`
4. მოთხოვნისას დაწყვილების კოდის შეყვანა
5. ორივე მხარე ცვლის და ამოწმებს Ed25519 საჯარო გასაღებებს

### კონფიგურაცია

```toml
[node.pairing]
auto_accept = false
pairing_timeout_secs = 120
max_paired_controllers = 3
```

### კვანძების მართვა

```bash
# კონტროლერზე
prx node list              # დაწყვილებული კვანძების ჩამონათვალი
prx node status <node-id>  # კვანძის სტატუსის შემოწმება
prx node unpair <node-id>  # კვანძის დაწყვილების მოხსნა

# კვანძზე
prx node pair              # დაწყვილების რეჟიმში შესვლა
prx node info              # კვანძის იდენტობის ჩვენება
```

### დაკავშირებული გვერდები

- [კვანძების მიმოხილვა](/ka/prx/nodes/)
- [კომუნიკაციის პროტოკოლი](#protocol)
- [მოწყობილობის დაწყვილება](/ka/prx/security/policy-engine#pairing)

---

## კვანძის კომუნიკაციის პროტოკოლი {#protocol}

PRX კვანძები დაშიფრული, ავთენტიფიცირებული პროტოკოლით კომუნიცირებენ TCP-ზე. ეს გვერდი აღწერს საკაბელო ფორმატსა და შეტყობინების ტიპებს.

### ტრანსპორტი

- **პროტოკოლი**: TCP TLS 1.3-ით (ორმხრივი ავთენტიფიკაცია დაწყვილებული გასაღებებით)
- **სერიალიზაცია**: სიგრძით პრეფიქსირებული MessagePack ფრეიმები
- **კომპრესია**: არასავალდებულო LZ4 ფრეიმის კომპრესია

### შეტყობინების ტიპები

| ტიპი | მიმართულება | აღწერა |
|------|------------|--------|
| `TaskRequest` | კონტროლერი -> კვანძი | ამოცანის მინიჭება კვანძისთვის |
| `TaskResult` | კვანძი -> კონტროლერი | ამოცანის შესრულების შედეგის დაბრუნება |
| `StatusQuery` | კონტროლერი -> კვანძი | კვანძის სტატუსის მოთხოვნა |
| `StatusReport` | კვანძი -> კონტროლერი | კვანძის ჯანმრთელობისა და ტევადობის ანგარიში |
| `Heartbeat` | ორმხრივი | Keepalive და შეყოვნების გაზომვა |
| `Cancel` | კონტროლერი -> კვანძი | მიმდინარე ამოცანის გაუქმება |

### კონფიგურაცია

```toml
[node.protocol]
tls_version = "1.3"
compression = "lz4"  # "lz4" | "none"
max_frame_size_kb = 4096
heartbeat_interval_secs = 15
connection_timeout_secs = 10
```

### კავშირის სასიცოცხლო ციკლი

1. **დაკავშირება** -- TCP კავშირის დამყარება
2. **TLS ხელის ჩამორთმევა** -- ორმხრივი ავთენტიფიკაცია დაწყვილებული გასაღებებით
3. **პროტოკოლის მოლაპარაკება** -- ვერსიასა და კომპრესიაზე შეთანხმება
4. **აქტიური** -- შეტყობინებების გაცვლა
5. **გრაციოზული დახურვა** -- გათიშვის შეტყობინების გაგზავნა და დახურვა

### დაკავშირებული გვერდები

- [კვანძების მიმოხილვა](/ka/prx/nodes/)
- [კვანძის დაწყვილება](#pairing)
