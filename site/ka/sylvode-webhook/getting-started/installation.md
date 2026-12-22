# ინსტალაცია

Sylvode Webhook ვრცელდება რელიზის არქივების, კონტეინერის იმიჯისა და წყაროს კოდის სახით. თითოეული ფორმა ორ შესრულებად ფაილს შეიცავს: `sylvode-webhook`-სა და ძველ `openpr-webhook`-ს, რომელიც იმავე პროგრამას უშვებს და პროცესზე ერთ მოძველების ხაზს წერს stderr-ში (ის v2.0-მდე არ წაიშლება).

## წინაპირობები

- გაშვებული Sylvode ინსტანსი, რომელსაც შეუძლია ამ სერვისისთვის webhook მიწოდებების გაგზავნა
- წყაროდან აწყობისთვის: Rust toolchain, რომელიც edition 2024-ს უჭერს მხარს (Rust 1.85 ან უფრო ახალი)

## რელიზის არქივები

თითოეული რელიზი შემდეგი პლატფორმებისთვის აქვეყნებს `sylvode-webhook-<platform>.tar.gz`-ს შესაბამისი `.sha256` ფაილით:

- `linux-amd64`
- `linux-arm64`
- `macos-amd64`
- `macos-arm64`

თითოეული არქივი შეიცავს როგორც `sylvode-webhook`, ისე `openpr-webhook` შესრულებად ფაილს. იგივე არქივი ასევე ქვეყნდება `openpr-webhook-<platform>.tar.gz` სახელით, საკუთარი `.sha256`-ით. ჩამოტვირთეთ [რელიზების გვერდიდან](https://github.com/sylvode/sylvode/releases).

## კონტეინერის იმიჯი

```bash
docker run -v ./config.toml:/etc/sylvode-webhook/config.toml:ro -p 9090:9090 \
  ghcr.io/sylvode/sylvode-webhook:latest
```

იმიჯი უშვებს `/app/sylvode-webhook /etc/sylvode-webhook/config.toml`-ს არა-root მომხმარებლით და ხსნის პორტ `9090`-ს; თქვენს კონფიგურაციაში `listen` მისამართმა სწორედ ეს პორტი უნდა გამოიყენოს და `0.0.0.0`-ზე უნდა იყოს მიბმული, რათა კონტეინერის გარედან იყოს ხელმისაწვდომი. იმიჯი ასევე შეიცავს `/app/openpr-webhook`-ს და ქვეყნდება ძველი სახელითაც `ghcr.io/sylvode/openpr-webhook`, იმავე digest-ით. `ENTRYPOINT` არ არის, ამიტომ compose-ის `command` მთელ გაშვების ბრძანებას ანაცვლებს.

Sylvode-ს რეპოზიტორიის `docker-compose.yml` ამ სერვისს მოიცავს `webhook` სახელით, compose-ის არასავალდებულო პროფილში `connectors`. ის იყენებს იმიჯს `${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}`, უშვებს `/app/sylvode-webhook /etc/sylvode-webhook/config.toml`-ს, `SYLVODE_WEBHOOK_CONFIG`-ით დასახელებულ ფაილს (ნაგულისხმევად `./config/sylvode-webhook.example.toml`) მხოლოდ წასაკითხად ამონტაჟებს `/etc/sylvode-webhook/config.toml`-ზე და ქვეყნდება `${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}`-ზე:

```bash
docker compose --profile connectors up -d webhook
```

სახელის გადარქმევამდე მაგალითის ფაილს ერქვა `./config/openpr-webhook.example.toml`; ეს ფაილი აღარ არსებობს, ამიტომ `SYLVODE_WEBHOOK_CONFIG`, რომელიც ჯერ კიდევ მას ასახელებს, უნდა განახლდეს. როცა სტეკი `scripts/start.sh`-ით ეშვება, ის ძველ ცვლადებს `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` და `OPENPR_WEBHOOK_PORT` კვლავ იღებს მოძველებულ ალტერნატივებად, გაფრთხილებით; ძველი და კანონიკური ცვლადი განსხვავებული მნიშვნელობებით უარყოფილია. საიდან არსებობს იმიჯის სახელი და რა უნდა შეიცვალოს მაგალითის კონფიგურაციაში გაშვებამდე, აღწერილია გვერდზე [Docker-ით განთავსება](/ka/sylvode/deployment/docker#webhook).

## წყაროდან აწყობა

დააკლონეთ რეპოზიტორია და ააწყეთ release რეჟიმში:

```bash
git clone https://github.com/sylvode/sylvode.git
cd openpr-webhook
cargo build --release
```

შესრულებადი ფაილები იქმნება `target/release/sylvode-webhook`-სა და `target/release/openpr-webhook`-ში.

### დამოკიდებულებები

Sylvode Webhook აგებულია შემდეგ ძირითად ბიბლიოთეკებზე:

| Crate | დანიშნულება |
|-------|---------|
| `axum` 0.8 | HTTP სერვერის ფრეიმვორკი |
| `tokio` 1 | ასინქრონული გაშვების გარემო |
| `reqwest` 0.12 (rustls) | HTTP კლიენტი webhook-ის გადაგზავნისთვის, Signal API-სა და callback-ებისთვის |
| `hmac` 0.12 + `sha2` 0.10 | HMAC-SHA256 ხელმოწერები |
| `toml` 0.8 | კონფიგურაციის დამუშავება |
| `tokio-tungstenite` 0.28 | WebSocket კლიენტი გვირაბისთვის |
| `tracing` 0.1 + `tracing-subscriber` 0.3 | ჟურნალირება |

## კონფიგურაციის ფაილი

შექმენით `config.toml` ფაილი. სერვისი მას გაშვებისას ერთხელ კითხულობს. სრული სქემა იხილეთ [კონფიგურაციის ცნობარში](../configuration/index.md); რეპოზიტორიის `config.example.toml` კომენტარებიანი საწყისი წერტილია.

მინიმალური მაგალითი:

```toml
[server]
listen = "0.0.0.0:9090"

[security]
webhook_secrets = ["your-hmac-secret"]

[[agents]]
id = "notify"
name = "Notification Bot"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
```

`[server]` და `[security]` ორივე უნდა არსებობდეს; წინააღმდეგ შემთხვევაში სერვისი გაშვებაზე უარს ამბობს.

## გაშვება

```bash
# Default: reads config.toml from the current working directory
./target/release/sylvode-webhook

# Explicit config path
./target/release/sylvode-webhook /etc/sylvode-webhook/config.toml
```

გამოყენება, როგორც მას `sylvode-webhook --help` ბეჭდავს:

```
Sylvode Webhook (formerly OpenPR Webhook): receives Sylvode webhook deliveries and dispatches them to agents.

Usage: sylvode-webhook [CONFIG]
       sylvode-webhook --help | --version

Arguments:
  [CONFIG]       Path to the TOML configuration file [default: config.toml]

Options:
  -h, --help     Print this help and exit
  -V, --version  Print the version and exit

The legacy executable name openpr-webhook runs the same program and is not removed before v2.0.
```

`sylvode-webhook --version` ბეჭდავს სახელსა და ვერსიას, მაგალითად `sylvode-webhook 0.3.9`. სერვისი `SIGINT`-ზე ან `SIGTERM`-ზე წესრიგში ჩერდება.

## ჟურნალირება

ჟურნალები stdout-ში იწერება. ფილტრი აიღება გარემოს ცვლადიდან `RUST_LOG`; ამ სერვისის ჟურნალის სამიზნეა `sylvode_webhook`, ნაგულისხმევი ფილტრი კი `sylvode_webhook=info`.

```bash
# Debug logging
RUST_LOG=sylvode_webhook=debug ./target/release/sylvode-webhook

# Trace-level logging (very verbose)
RUST_LOG=sylvode_webhook=trace ./target/release/sylvode-webhook
```

ძველი სამიზნის `openpr_webhook` დირექტივები ჯერ კიდევ მოქმედებს (გადაიწერება `sylvode_webhook`-ად) და stderr-ში მოძველების ხაზს იწვევს. ძველი დირექტივა, რომელიც იმავე სამიზნეს ასახელებს, რასაც `sylvode_webhook` დირექტივა, მაგრამ სხვა დონით, გაშვებისას უარყოფილია.

## ჯანმრთელობის შემოწმება

`GET /health`, სანამ სერვერი მუშაობს, აბრუნებს `200`-ს უბრალო ტექსტური შიგთავსით `ok`:

```bash
curl http://localhost:9090/health
# ok
```

## სერვისად გაშვება

### ინსტალერი (systemd / launchd)

რეპოზიტორიის ინსტალერი მომხმარებლის დონის სერვისს არეგისტრირებს:

```bash
./scripts/install.sh --binary-path /usr/local/bin/sylvode-webhook --config-dir /etc/sylvode-webhook
./scripts/uninstall.sh
```

- `--binary-path` ნაგულისხმევად არის `./sylvode-webhook`, შემდეგ `./target/release/sylvode-webhook` (ძველი სახელი `openpr-webhook` ბოლოს მოწმდება).
- `--config-dir` უნდა შეიცავდეს `config.toml`-ს და ხდება სამუშაო დირექტორია; ნაგულისხმევად ეს მიმდინარე დირექტორიაა.
- Linux-ზე ის აყენებს systemd-ის მომხმარებლის unit-ს `~/.config/systemd/user/sylvode-webhook.service` (მართეთ ის `systemctl --user start|enable|stop sylvode-webhook`-ით, ჟურნალები -- `journalctl --user -u sylvode-webhook -f`-ით).
- macOS-ზე ის აყენებს და ტვირთავს launch agent-ს `dev.sylvode.webhook` (`~/Library/LaunchAgents/dev.sylvode.webhook.plist`), ჟურნალებით `~/Library/Logs/sylvode-webhook.log`-სა და `sylvode-webhook.error.log`-ში.
- არსებული ძველი `openpr-webhook.service` ან `dev.openpr.webhook` ადგილზე ახლდება თავისი ძველი სახელით; ძველისა და ახლის ერთდროულად დაყენება შეცდომაა. დეინსტალერი ორივე სახელს შლის.

### ხელით დაწერილი systemd unit

```ini
[Unit]
Description=Sylvode Webhook Receiver
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sylvode-webhook /etc/sylvode-webhook/config.toml
WorkingDirectory=/etc/sylvode-webhook
Restart=always
RestartSec=5
Environment=RUST_LOG=sylvode_webhook=info

[Install]
WantedBy=multi-user.target
```

## შემდეგი ნაბიჯები

- [სწრაფი დაწყება](quickstart.md) -- მოამართეთ თქვენი პირველი აგენტი და შეამოწმეთ ის ბოლომდე
- [კონფიგურაციის ცნობარი](../configuration/index.md) -- TOML სქემის სრული დოკუმენტაცია
