---
title: Network Protection
---

# Network Protection

---

## Ad & Malicious Domain Blocking {#adblock}

SD includes a built-in adblock engine that blocks ads, trackers, and known malicious domains at the DNS level by writing entries to the system hosts file (`/etc/hosts` on Linux/macOS, `C:\Windows\System32\drivers\etc\hosts` on Windows). Filter lists are stored locally under `~/.sd/adblock/` and support both Adblock Plus (ABP) syntax and hosts-file format.

### How It Works

When you enable adblock, SD:

1. Downloads configured filter lists (EasyList, abuse.ch URLhaus, etc.)
2. Parses ABP rules (`||domain.com^`) and hosts entries (`0.0.0.0 domain.com`)
3. Writes all blocked domains to the system hosts file, pointing them to `0.0.0.0`
4. Logs every blocked domain lookup to `~/.sd/adblock/blocked_log.jsonl`

::: tip
For full DNS-level filtering with upstream forwarding, combine adblock with the [DNS proxy](#dns-proxy). The proxy integrates adblock rules, IOC domain feeds, and custom blocklists in a single resolver.
:::

### Commands

#### Enable Protection

Download filter lists and install DNS blocking via the hosts file. Requires root/administrator privileges.

```bash
sudo sd adblock enable
```

Output:

```
>>> Enabling adblock protection...
  Loaded 4 lists (128432 rules)
success: Adblock enabled: 95211 domains blocked via /etc/hosts
  Lists: ["easylist", "easyprivacy", "urlhaus-domains", "malware-domains"]
  Log: /home/user/.sd/adblock/blocked_log.jsonl
```

#### Disable Protection

Remove all SD entries from the hosts file. Credentials and cached lists are preserved.

```bash
sudo sd adblock disable
```

#### Sync Filter Lists

Force re-download all configured filter lists. If adblock is currently enabled, the hosts file is automatically updated with the fresh rules.

```bash
sudo sd adblock sync
```

#### View Statistics

Display the current status, loaded lists, rule count, and block log size.

```bash
sd adblock stats
```

Output:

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

#### Check a URL or Domain

Test whether a specific URL or domain is blocked by the current filter lists.

```bash
sd adblock check ads.example.com
sd adblock check https://tracker.analytics.io/pixel.js
```

If the domain is not fully qualified with a scheme, SD automatically prepends `https://`.

Output:

```
BLOCKED ads.example.com -> Ads
```

or:

```
ALLOWED docs.example.com
```

#### View Block Log

Display recent blocked entries from the persistent JSONL log. The `--count` flag controls how many entries to show (default: 50).

```bash
sd adblock log
sd adblock log --count 100
```

Each log entry contains a timestamp, domain, URL, category, and source.

#### Add a Custom Filter List

Add a third-party or custom filter list by name and URL. The `--category` flag classifies the list (default: `unknown`).

Available categories: `ads`, `tracking`, `malware`, `social`.

```bash
sd adblock add my-blocklist https://example.com/blocklist.txt --category malware
```

#### Remove a Filter List

Remove a previously added filter list by name.

```bash
sd adblock remove my-blocklist
```

### Default Filter Lists

SD ships with the following built-in filter sources:

| List | Category | Description |
|------|----------|-------------|
| EasyList | Ads | Community-maintained ad filter list |
| EasyPrivacy | Tracking | Tracker and fingerprinting protection |
| URLhaus Domains | Malware | abuse.ch malicious URL domains |
| Malware Domains | Malware | Known malware distribution domains |

### Filter List Format

Custom lists can use either Adblock Plus (ABP) syntax or hosts-file format:

**ABP format:**

```
||ads.example.com^
||tracker.analytics.io^
```

**Hosts format:**

```
0.0.0.0 ads.example.com
127.0.0.1 tracker.analytics.io
```

Lines starting with `!`, `#`, or `[` are treated as comments and ignored.

### Data Directory Structure

```
~/.sd/adblock/
  enabled           # Flag file (present when adblock is active)
  config.json       # Source list configuration
  blocked_log.jsonl # Persistent block log
  lists/            # Cached filter list files
```

::: warning
Enabling and disabling adblock modifies your system hosts file. Always use `sd adblock disable` to cleanly remove entries rather than editing the hosts file manually. The command requires root/administrator privileges.
:::

### Examples

**Full setup workflow:**

```bash
# Enable with default lists
sudo sd adblock enable

# Add a custom malware blocklist
sd adblock add threatfox-domains https://threatfox.abuse.ch/export/hostfile/ --category malware

# Re-sync to download the new list
sudo sd adblock sync

# Verify a known malicious domain is blocked
sd adblock check malware-c2.example.com

# Check stats
sd adblock stats

# View recent blocks
sd adblock log --count 20
```

**Disable and clean up:**

```bash
sudo sd adblock disable
```

### Next Steps

- Set up the [DNS Proxy](#dns-proxy) for full DNS-level filtering with upstream forwarding
- Configure [Webhook Alerts](../alerts/) to get notified when domains are blocked
- Explore the [CLI Reference](/en/sd/cli/) for the full command list

---

## DNS Proxy {#dns-proxy}

The `sd dns-proxy` command starts a local DNS proxy server that intercepts DNS queries and filters them through three engines before forwarding to an upstream resolver:

1. **Adblock engine** -- blocks ads, trackers, and malicious domains from filter lists
2. **IOC domain feed** -- blocks domains from threat intelligence indicators of compromise
3. **Custom DNS blocklist** -- blocks domains from user-defined lists

Queries that match any filter are answered with `0.0.0.0` (NXDOMAIN). All other queries are forwarded to the configured upstream DNS server. Every query and its resolution status is logged to a JSONL file.

### Quick Start

```bash
# Start the DNS proxy with defaults (listen 127.0.0.1:53, upstream 8.8.8.8:53)
sudo sd dns-proxy
```

::: tip
The proxy listens on port 53 by default, which requires root privileges. For unprivileged testing, use a high port like `--listen 127.0.0.1:5353`.
:::

### Command Options

```bash
sd dns-proxy [OPTIONS]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--listen` | `127.0.0.1:53` | Address and port to listen on |
| `--upstream` | `8.8.8.8:53` | Upstream DNS server to forward non-blocked queries to |
| `--log-path` | `/tmp/sd-dns.log` | Path for the JSONL query log file |

### Usage Examples

#### Basic Usage

Start the proxy on the default address with Google DNS as upstream:

```bash
sudo sd dns-proxy
```

Output:

```
>>> Starting DNS proxy (listen=127.0.0.1:53, upstream=8.8.8.8:53, log=/tmp/sd-dns.log)
>>> Filter engines: adblock + dns_blocklist + ioc_domains
>>> Press Ctrl+C to stop.
```

#### Custom Listen Address and Upstream

Use Cloudflare DNS as upstream and listen on a custom port:

```bash
sudo sd dns-proxy --listen 127.0.0.1:5353 --upstream 1.1.1.1:53
```

#### Custom Log Path

Write query logs to a specific location:

```bash
sudo sd dns-proxy --log-path /var/log/sd/dns-queries.jsonl
```

#### Combining with Adblock

The DNS proxy automatically loads adblock filter lists from `~/.sd/adblock/`. To get the best coverage:

```bash
# Step 1: Enable and sync adblock lists
sudo sd adblock enable
sd adblock sync

# Step 2: Start the DNS proxy (it picks up adblock rules automatically)
sudo sd dns-proxy
```

The proxy reads the same cached filter lists used by `sd adblock`. Any lists added via `sd adblock add` are automatically available to the proxy after restarting it.

### Configuring Your System to Use the Proxy

#### Linux (systemd-resolved)

Edit `/etc/systemd/resolved.conf`:

```ini
[Resolve]
DNS=127.0.0.1
```

Then restart:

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

To revert:

```bash
sudo networksetup -setdnsservers Wi-Fi empty
```

::: warning
Redirecting all DNS traffic to the local proxy means that if the proxy is stopped, DNS resolution will fail until you restore the original settings or restart the proxy.
:::

### Log Format

The DNS proxy writes JSONL (one JSON object per line) to the configured log path. Each entry contains:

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

| Field | Description |
|-------|-------------|
| `timestamp` | ISO 8601 timestamp of the query |
| `query` | The queried domain name |
| `type` | DNS record type (A, AAAA, CNAME, etc.) |
| `action` | `blocked` or `forwarded` |
| `filter` | Which filter matched: `adblock`, `ioc`, `blocklist`, or `null` |
| `upstream_ms` | Round-trip time to upstream DNS (null if blocked) |

### Architecture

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

### Running as a Service

To run the DNS proxy as a persistent systemd service:

```bash
# Create a systemd unit file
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

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable --now sd-dns
```

::: tip
For a fully managed background experience, consider using `sd daemon` instead, which combines real-time file monitoring, automatic signature updates, and can be extended to include DNS proxy functionality.
:::

### Next Steps

- Configure [Adblock filter lists](#adblock) for comprehensive domain blocking
- Set up [Real-Time Monitoring](../realtime/) for file system protection alongside DNS filtering
- Review the [Configuration Reference](/en/sd/configuration/#reference) for proxy-related settings
