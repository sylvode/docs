---
title: Tunnel & NAT Traversal
description: Overview of the PRX tunneling system for exposing local agent instances to external webhooks, channels, and services.
---
# Tunnel & NAT Traversal

PRX agents often need to receive inbound connections -- webhook callbacks from GitHub, Telegram updates, Slack events, or inter-node communication. When running behind a NAT or firewall, the tunnel subsystem provides automatic ingress by establishing an outbound connection to a tunnel provider and mapping a public URL to your local PRX instance.

## Why Tunneling Matters

Many PRX features require a publicly reachable endpoint:

- **Webhook channels** -- Telegram, Discord, Slack, and GitHub all push events to a URL you provide. Without a public endpoint, these channels cannot deliver messages to your agent.
- **OAuth2 callbacks** -- Provider authentication flows redirect the browser to a local URL. Tunnels make this work even when PRX runs on a private network.
- **Node-to-node communication** -- Distributed PRX deployments need nodes to reach each other. Tunnels bridge nodes across different networks.
- **MCP server hosting** -- When PRX acts as an MCP server for external clients, the tunnel provides the public endpoint.

## Supported Backends

PRX ships with four tunnel backends and a no-op fallback:

| Backend | Provider | Free Tier | Custom Domain | Auth Required | Zero-Trust |
|---------|----------|-----------|---------------|---------------|------------|
| [Cloudflare Tunnel](#cloudflare) | Cloudflare | Yes | Yes (with zone) | Yes (`cloudflared`) | Yes |
| [Tailscale Funnel](#tailscale) | Tailscale | Yes (personal) | Via MagicDNS | Yes (Tailscale account) | Yes |
| [ngrok](#ngrok) | ngrok | Yes (limited) | Yes (paid) | Yes (auth token) | No |
| Custom command | Any | Depends | Depends | Depends | Depends |
| None | -- | -- | -- | -- | -- |

## Architecture

The tunnel subsystem is built around the `Tunnel` trait:

```rust
#[async_trait]
pub trait Tunnel: Send + Sync {
    /// Start the tunnel and return the public URL.
    async fn start(&mut self) -> Result<String>;

    /// Stop the tunnel and clean up resources.
    async fn stop(&mut self) -> Result<()>;

    /// Check if the tunnel is healthy and the public URL is reachable.
    async fn health_check(&self) -> Result<bool>;
}
```

Each backend implements this trait. The `TunnelProcess` struct manages the underlying child process (e.g., `cloudflared`, `tailscale`, `ngrok`) -- handling spawn, stdout/stderr capture, graceful shutdown, and automatic restart on failure.

```
┌─────────────────────────────────────────────┐
│                PRX Gateway                   │
│            (localhost:8080)                   │
└──────────────────┬──────────────────────────┘
                   │ (local)
┌──────────────────▼──────────────────────────┐
│              TunnelProcess                   │
│  ┌──────────────────────────────────┐       │
│  │  cloudflared / tailscale / ngrok │       │
│  │  (child process)                 │       │
│  └──────────────┬───────────────────┘       │
└─────────────────┼───────────────────────────┘
                  │ (outbound TLS)
┌─────────────────▼───────────────────────────┐
│         Tunnel Provider Edge Network         │
│    https://your-agent.example.com            │
└──────────────────────────────────────────────┘
```

## Configuration

Configure the tunnel in `config.toml`:

```toml
[tunnel]
# Backend selection: "cloudflare" | "tailscale" | "ngrok" | "custom" | "none"
backend = "cloudflare"

# Local address that the tunnel will forward traffic to.
# This should match your gateway listen address.
local_addr = "127.0.0.1:8080"

# Health check interval in seconds. The tunnel is restarted if
# the health check fails consecutively for `max_failures` times.
health_check_interval_secs = 30
max_failures = 3

# Auto-detect: if backend = "auto", PRX probes for available
# tunnel binaries in order: cloudflared, tailscale, ngrok.
# Falls back to "none" with a warning if nothing is found.
```

### Backend-Specific Configuration

Each backend has its own configuration section. See the individual backend pages for details:

- [Cloudflare Tunnel](#cloudflare) -- `[tunnel.cloudflare]`
- [Tailscale Funnel](#tailscale) -- `[tunnel.tailscale]`
- [ngrok](#ngrok) -- `[tunnel.ngrok]`

### Custom Command Backend

For tunnel providers not natively supported, use the `custom` backend:

```toml
[tunnel]
backend = "custom"

[tunnel.custom]
# The command to run. Must accept traffic on local_addr and print
# the public URL to stdout within startup_timeout_secs.
command = "bore"
args = ["local", "8080", "--to", "bore.pub"]
startup_timeout_secs = 15

# Optional: regex to extract the public URL from stdout.
# The first capture group is used as the URL.
url_pattern = "listening at (https?://[\\S]+)"
```

## Auto-Detection

When `backend = "auto"`, PRX searches `$PATH` for tunnel binaries in this order:

1. `cloudflared` -- preferred for its zero-trust capabilities
2. `tailscale` -- preferred for private mesh networking
3. `ngrok` -- widely available, easy setup

If none are found, the tunnel is disabled and PRX logs a warning. Webhook-dependent channels will not function without a tunnel or a public IP.

## TunnelProcess Lifecycle

The `TunnelProcess` struct manages the child process lifecycle:

| Phase | Description |
|-------|-------------|
| **Spawn** | Start the tunnel binary with configured arguments |
| **URL extraction** | Parse stdout for the public URL (within `startup_timeout_secs`) |
| **Monitoring** | Periodic health checks via HTTP GET to the public URL |
| **Restart** | If `max_failures` consecutive health checks fail, stop and restart |
| **Shutdown** | Send SIGTERM, wait 5 seconds, then SIGKILL if still running |

## Environment Variables

Tunnel configuration can also be set via environment variables, which take precedence over `config.toml`:

| Variable | Description |
|----------|-------------|
| `PRX_TUNNEL_BACKEND` | Override the tunnel backend |
| `PRX_TUNNEL_LOCAL_ADDR` | Override the local forwarding address |
| `PRX_TUNNEL_URL` | Skip tunnel startup entirely and use this URL |
| `CLOUDFLARE_TUNNEL_TOKEN` | Cloudflare Tunnel token |
| `NGROK_AUTHTOKEN` | ngrok authentication token |

Setting `PRX_TUNNEL_URL` is useful when you already have a reverse proxy or load balancer exposing PRX publicly. The tunnel subsystem will skip process management and use the provided URL directly.

## Security Considerations

- **TLS termination** -- All supported backends terminate TLS at the provider edge. Traffic between the provider and your local PRX instance travels over an encrypted tunnel.
- **Access control** -- Cloudflare and Tailscale support identity-based access policies. Use these when exposing sensitive agent endpoints.
- **Credential storage** -- Tunnel tokens and auth keys are stored in the PRX secrets manager. Never commit them to version control.
- **Process isolation** -- `TunnelProcess` runs as a separate child process. It does not share memory with the PRX agent runtime.

## Troubleshooting

| Symptom | Cause | Resolution |
|---------|-------|------------|
| Tunnel starts but webhooks fail | URL not propagated to channel config | Check that `tunnel.public_url` is being used by the channel |
| Tunnel restarts repeatedly | Health check hitting wrong endpoint | Verify `local_addr` matches your gateway listen address |
| "binary not found" error | Tunnel CLI not installed | Install the appropriate binary (`cloudflared`, `tailscale`, `ngrok`) |
| Timeout during URL extraction | Tunnel binary takes too long to start | Increase `startup_timeout_secs` |

## Related Pages

- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [Gateway Configuration](/en/prx/gateway/)
- [Security Overview](/en/prx/security/)

---

## Cloudflare Tunnel {#cloudflare}

Cloudflare Tunnel (formerly Argo Tunnel) creates an encrypted, outbound-only connection from your PRX instance to Cloudflare's edge network. No public IP, open firewall ports, or port forwarding required. Cloudflare terminates TLS and routes traffic to your local agent through the tunnel.

### Overview

Cloudflare Tunnel is the recommended backend for production PRX deployments because it provides:

- **Zero-trust access** -- integrate with Cloudflare Access to require identity verification before reaching your agent
- **Custom domains** -- use your own domain with automatic HTTPS certificates
- **DDoS protection** -- traffic passes through Cloudflare's network, shielding your origin
- **High reliability** -- Cloudflare maintains multiple edge connections for redundancy
- **Free tier** -- Cloudflare Tunnels are available on the free plan

### Prerequisites

1. A Cloudflare account (free tier is sufficient)
2. `cloudflared` CLI installed on the machine running PRX
3. A domain added to your Cloudflare account (for named tunnels)

#### Installing cloudflared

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

# Binary download (all platforms)
# https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
```

### Configuration

#### Quick Tunnel (No Domain Required)

The simplest setup uses Cloudflare's quick tunnel, which assigns a random `*.trycloudflare.com` subdomain. No Cloudflare account configuration is needed beyond installing `cloudflared`:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
# Quick tunnel mode: no token, no named tunnel.
# A random trycloudflare.com URL is assigned on each start.
mode = "quick"
```

Quick tunnels are ideal for development and testing. The URL changes on each restart, so you will need to update webhook registrations accordingly.

#### Named Tunnel (Persistent Domain)

For production, use a named tunnel with a stable hostname:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
mode = "named"

# The tunnel token obtained from `cloudflared tunnel create`.
# Can also be set via CLOUDFLARE_TUNNEL_TOKEN environment variable.
token = "eyJhIjoiNjY..."

# The public hostname that routes to this tunnel.
# Must be configured in the Cloudflare dashboard or via cloudflared CLI.
hostname = "agent.example.com"
```

#### Creating a Named Tunnel

```bash
# 1. Authenticate cloudflared with your Cloudflare account
cloudflared tunnel login

# 2. Create a named tunnel
cloudflared tunnel create prx-agent
# Output: Created tunnel prx-agent with id <TUNNEL_ID>

# 3. Create a DNS record pointing to the tunnel
cloudflared tunnel route dns prx-agent agent.example.com

# 4. Get the tunnel token (for config.toml)
cloudflared tunnel token prx-agent
# Output: eyJhIjoiNjY...
```

### Configuration Reference

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `mode` | string | `"quick"` | `"quick"` for random URLs, `"named"` for persistent hostnames |
| `token` | string | -- | Named tunnel token (required for `mode = "named"`) |
| `hostname` | string | -- | Public hostname for named tunnel |
| `cloudflared_path` | string | `"cloudflared"` | Path to the `cloudflared` binary |
| `protocol` | string | `"auto"` | Transport protocol: `"auto"`, `"quic"`, `"http2"` |
| `edge_ip_version` | string | `"auto"` | IP version for edge connections: `"auto"`, `"4"`, `"6"` |
| `retries` | integer | `5` | Number of connection retries before giving up |
| `grace_period_secs` | integer | `30` | Seconds to wait before shutting down active connections |
| `metrics_port` | integer | -- | If set, expose `cloudflared` metrics on this port |
| `log_level` | string | `"info"` | `cloudflared` log level: `"debug"`, `"info"`, `"warn"`, `"error"` |

### Zero-Trust Access

Cloudflare Access adds an identity layer in front of your tunnel. Users must authenticate (via SSO, email OTP, or service tokens) before reaching your PRX instance.

#### Setting Up Access Policies

1. Navigate to Cloudflare Zero Trust dashboard
2. Create an Access Application for your tunnel hostname
3. Add an Access Policy with the desired identity requirements

```
Cloudflare Access Policy Example:
  Application: agent.example.com
  Rule: Allow
  Include:
    - Email ends with: @yourcompany.com
    - Service Token: prx-webhook-token
```

Service tokens are useful for automated webhook senders (GitHub, Slack) that cannot perform interactive authentication. Configure the token in your webhook provider's headers:

```
CF-Access-Client-Id: <client-id>
CF-Access-Client-Secret: <client-secret>
```

### Health Checks

PRX monitors the Cloudflare Tunnel health by:

1. Checking that the `cloudflared` child process is running
2. Sending an HTTP GET to the public URL and verifying a 2xx response
3. Parsing `cloudflared` metrics (if `metrics_port` is configured) for connection status

If the tunnel becomes unhealthy, PRX logs a warning and attempts to restart `cloudflared`. The restart follows an exponential backoff strategy: 5s, 10s, 20s, 40s, up to a maximum of 5 minutes between attempts.

### Logs and Debugging

`cloudflared` stdout and stderr are captured by `TunnelProcess` and written to the PRX log at `DEBUG` level. To increase verbosity:

```toml
[tunnel.cloudflare]
log_level = "debug"
```

Common log messages and their meanings:

| Log Message | Meaning |
|-------------|---------|
| `Connection registered` | Tunnel established to Cloudflare edge |
| `Retrying connection` | Edge connection dropped, attempting reconnect |
| `Serve tunnel error` | Fatal error, tunnel will restart |
| `Registered DNS record` | DNS route successfully created |

### Example: Full Production Setup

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
# Set the token via environment variable
export CLOUDFLARE_TUNNEL_TOKEN="eyJhIjoiNjY..."

# Start PRX -- tunnel starts automatically
prx start
```

### Security Notes

- The tunnel token grants full access to the named tunnel. Store it in the PRX secrets manager or pass it via environment variable. Never commit it to version control.
- Quick tunnels do not support Access policies. Use named tunnels for production.
- `cloudflared` runs as a child process with the same user permissions as PRX. Consider running PRX under a dedicated service account with minimal privileges.
- All traffic between `cloudflared` and Cloudflare's edge is encrypted with TLS 1.3 or QUIC.

### Related Pages

- [Tunnel Overview](/en/prx/tunnel/)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [Security Overview](/en/prx/security/)
- [Secrets Management](/en/prx/security/#secrets)

---

## Tailscale Funnel {#tailscale}

Tailscale Funnel allows you to expose your local PRX instance to the public internet through Tailscale's relay infrastructure. Unlike a traditional tunnel that requires a third-party edge network, Funnel leverages your existing Tailscale mesh -- making it an excellent choice when your PRX nodes already communicate over Tailscale.

### Overview

Tailscale provides two complementary features for PRX connectivity:

| Feature | Scope | Use Case |
|---------|-------|----------|
| **Tailscale Serve** | Private (tailnet only) | Expose PRX to other devices on your Tailscale network |
| **Tailscale Funnel** | Public (internet) | Expose PRX to external webhooks and services |

PRX uses Funnel for webhook ingress and Serve for node-to-node communication within a tailnet.

#### How Funnel Works

```
External Service (GitHub, Telegram, etc.)
         │
         ▼ HTTPS
┌─────────────────────┐
│  Tailscale DERP Relay│
│  (Tailscale infra)   │
└────────┬────────────┘
         │ WireGuard
┌────────▼────────────┐
│  tailscaled          │
│  (your machine)      │
└────────┬────────────┘
         │ localhost
┌────────▼────────────┐
│  PRX Gateway         │
│  (127.0.0.1:8080)   │
└─────────────────────┘
```

Traffic arrives at your Tailscale MagicDNS hostname (e.g., `prx-host.tailnet-name.ts.net`), is routed through Tailscale's DERP relay network over WireGuard, and forwarded to the local PRX gateway.

### Prerequisites

1. Tailscale installed and authenticated on the machine running PRX
2. Tailscale Funnel enabled for your tailnet (requires admin approval)
3. The machine's Tailscale node must have Funnel capability in the ACL policy

#### Installing Tailscale

```bash
# Debian / Ubuntu
curl -fsSL https://tailscale.com/install.sh | sh

# macOS
brew install tailscale

# Authenticate
sudo tailscale up
```

#### Enabling Funnel in ACL Policy

Funnel must be explicitly allowed in your tailnet's ACL policy. Add the following to your Tailscale ACL file (via the admin console):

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

This grants Funnel capability to all members. For tighter control, replace `autogroup:member` with specific users or tags:

```json
{
  "target": ["tag:prx-agent"],
  "attr": ["funnel"]
}
```

### Configuration

#### Basic Funnel Setup

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
# Funnel exposes the service to the public internet.
# Set to false to use Serve (tailnet-only access).
funnel = true

# Port to expose via Funnel. Tailscale Funnel supports
# ports 443, 8443, and 10000.
port = 443

# HTTPS is mandatory for Funnel. Tailscale provisions
# a certificate automatically via Let's Encrypt.
```

#### Tailnet-Only (Serve) Setup

For private node-to-node communication without public exposure:

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
funnel = false
port = 443
```

### Configuration Reference

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `funnel` | boolean | `true` | `true` for public Funnel, `false` for tailnet-only Serve |
| `port` | integer | `443` | Public port (Funnel supports 443, 8443, 10000) |
| `tailscale_path` | string | `"tailscale"` | Path to the `tailscale` CLI binary |
| `hostname` | string | auto-detected | Override the MagicDNS hostname |
| `reset_on_stop` | boolean | `true` | Remove the Funnel/Serve configuration when PRX stops |
| `background` | boolean | `true` | Run `tailscale serve` in background mode |

### How PRX Manages Tailscale

When the tunnel starts, PRX executes:

```bash
# For Funnel (public)
tailscale funnel --bg --https=443 http://127.0.0.1:8080

# For Serve (private)
tailscale serve --bg --https=443 http://127.0.0.1:8080
```

The `--bg` flag runs the serve/funnel in the background within the `tailscaled` daemon. PRX does not need to keep a child process alive -- `tailscaled` handles the forwarding.

When PRX stops, it cleans up by running:

```bash
tailscale funnel --https=443 off
# or
tailscale serve --https=443 off
```

This behavior is controlled by the `reset_on_stop` parameter.

### Public URL

The public URL for Funnel follows the MagicDNS pattern:

```
https://<machine-name>.<tailnet-name>.ts.net
```

For example, if your machine is named `prx-host` and your tailnet is `example`, the URL is:

```
https://prx-host.example.ts.net
```

PRX automatically detects this hostname by parsing the output of `tailscale status --json` and constructs the full public URL.

### Health Checks

PRX monitors the Tailscale tunnel with two checks:

1. **Tailscale daemon status** -- `tailscale status --json` must report the node as connected
2. **Funnel reachability** -- HTTP GET to the public URL must return a 2xx response

If health checks fail, PRX attempts to re-establish the Funnel by running the `tailscale funnel` command again. If `tailscaled` itself is down, PRX logs an error and disables the tunnel until the daemon recovers.

### ACL Considerations

Tailscale ACLs control which devices can communicate and which can use Funnel. Key considerations for PRX deployments:

#### Restricting Funnel to PRX Nodes

Tag your PRX machines and restrict Funnel access:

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

#### Allowing Node-to-Node Traffic

For distributed PRX deployments, allow traffic between PRX nodes:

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

### Troubleshooting

| Symptom | Cause | Resolution |
|---------|-------|------------|
| "Funnel not available" | ACL policy missing funnel attr | Add `funnel` attribute to node or user in ACL |
| "not connected" status | `tailscaled` not running | Start the Tailscale daemon: `sudo tailscale up` |
| Certificate error | DNS not propagated | Wait for MagicDNS propagation (usually < 1 minute) |
| Port already in use | Another Serve/Funnel on same port | Remove existing: `tailscale funnel --https=443 off` |
| 502 Bad Gateway | PRX gateway not listening | Verify `local_addr` matches your gateway's listen address |

### Related Pages

- [Tunnel Overview](/en/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [ngrok](#ngrok)
- [Node Pairing](/en/prx/nodes/#pairing)
- [Security Overview](/en/prx/security/)

---

## ngrok Integration {#ngrok}

ngrok is a popular tunneling service that creates secure ingress to your local PRX instance. It is the fastest way to get started with webhooks and external integrations -- a single command gives you a public HTTPS URL pointing to your local agent.

### Overview

ngrok is best suited for:

- **Development and testing** -- get a public URL in seconds with no account setup
- **Webhook prototyping** -- quickly test Telegram, Discord, GitHub, or Slack integrations
- **Demos and presentations** -- share a temporary public URL to showcase your agent
- **Environments where Cloudflare or Tailscale are not available**

For production deployments, consider [Cloudflare Tunnel](#cloudflare) or [Tailscale Funnel](#tailscale) which offer better reliability, custom domains, and zero-trust access controls.

### Prerequisites

1. ngrok CLI installed on the machine running PRX
2. An ngrok account with an auth token (free tier is sufficient)

#### Installing ngrok

```bash
# Debian / Ubuntu (via snap)
sudo snap install ngrok

# macOS
brew install ngrok

# Binary download (all platforms)
# https://ngrok.com/download

# Authenticate (one-time setup)
ngrok config add-authtoken <YOUR_AUTH_TOKEN>
```

Get your auth token from the [ngrok dashboard](https://dashboard.ngrok.com/get-started/your-authtoken).

### Configuration

#### Basic Setup

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
# Auth token. Can also be set via NGROK_AUTHTOKEN environment variable.
# If omitted, ngrok uses the token from its local config file.
authtoken = ""

# Region for the tunnel endpoint.
# Options: "us", "eu", "ap", "au", "sa", "jp", "in"
region = "us"
```

#### Custom Domain (Paid Plans)

ngrok paid plans support persistent custom domains:

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Custom domain (requires ngrok paid plan)
domain = "agent.example.com"

# Alternatively, use a static ngrok subdomain (free on some plans)
# subdomain = "my-prx-agent"
```

#### Reserved Domain

For stable URLs on the free tier, ngrok offers reserved domains:

```toml
[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Reserved domain assigned by ngrok (e.g., "example-agent.ngrok-free.app")
domain = "example-agent.ngrok-free.app"
```

### Configuration Reference

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `authtoken` | string | -- | ngrok authentication token |
| `region` | string | `"us"` | Tunnel region: `"us"`, `"eu"`, `"ap"`, `"au"`, `"sa"`, `"jp"`, `"in"` |
| `domain` | string | -- | Custom domain or reserved domain (paid feature) |
| `subdomain` | string | -- | Fixed subdomain on `ngrok-free.app` |
| `ngrok_path` | string | `"ngrok"` | Path to the `ngrok` binary |
| `inspect` | boolean | `true` | Enable the ngrok inspection dashboard (localhost:4040) |
| `log_level` | string | `"info"` | ngrok log level: `"debug"`, `"info"`, `"warn"`, `"error"` |
| `metadata` | string | -- | Arbitrary metadata string attached to the tunnel session |
| `basic_auth` | string | -- | HTTP Basic Auth in `user:password` format |
| `ip_restrictions` | list | `[]` | List of allowed CIDR ranges (e.g., `["203.0.113.0/24"]`) |
| `circuit_breaker` | float | -- | Error rate threshold (0.0-1.0) to trigger circuit breaker |
| `compression` | boolean | `false` | Enable response compression |

### How PRX Manages ngrok

When the tunnel starts, PRX spawns ngrok as a child process:

```bash
ngrok http 127.0.0.1:8080 \
  --authtoken=<token> \
  --region=us \
  --log=stdout \
  --log-format=json
```

PRX then queries the ngrok local API (`http://127.0.0.1:4040/api/tunnels`) to retrieve the assigned public URL. This URL is stored and used for webhook registration and channel configuration.

#### URL Extraction

ngrok exposes a local API at port 4040. PRX polls this endpoint with a timeout:

```
GET http://localhost:4040/api/tunnels
```

The response contains the public URL:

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

If the API is not available within `startup_timeout_secs`, PRX falls back to parsing stdout for the URL.

### Free Tier Limitations

The ngrok free tier has several limitations to be aware of:

| Limitation | Free Tier | Impact on PRX |
|------------|-----------|---------------|
| Concurrent tunnels | 1 | Only one PRX instance per ngrok account |
| Connections per minute | 40 | May throttle high-traffic webhooks |
| Custom domains | Not available | URL changes on each restart |
| IP restrictions | Not available | Cannot restrict source IPs |
| Bandwidth | Limited | Large file transfers may be throttled |
| Interstitial page | Shown on first visit | May interfere with some webhook providers |

The interstitial page (ngrok's browser warning page) does not affect API/webhook traffic -- it only appears for browser-initiated requests. However, some webhook providers may reject responses that include it. Use a paid plan or a different backend for production.

### ngrok Inspection Dashboard

When `inspect = true` (the default), ngrok runs a local web dashboard at `http://localhost:4040`. This dashboard provides:

- **Request inspector** -- view all incoming requests with headers, body, and response
- **Replay** -- replay any request for debugging
- **Tunnel status** -- connection health, region, and public URL

This is invaluable for debugging webhook integrations during development.

### Security Considerations

- **Auth token protection** -- the ngrok auth token grants tunnel creation access to your account. Store it in the PRX secrets manager or pass it via the `NGROK_AUTHTOKEN` environment variable.
- **Free tier URLs are public** -- anyone with the URL can reach your agent. Use `basic_auth` or `ip_restrictions` (paid) to restrict access.
- **URL rotation** -- free tier URLs change on restart. If webhook providers cache the old URL, they will fail to deliver events. Use reserved domains or a different backend for stable URLs.
- **TLS termination** -- ngrok terminates TLS at its edge. Traffic between ngrok and your local PRX travels through ngrok's infrastructure.
- **Data inspection** -- ngrok's inspection dashboard shows request/response bodies. Disable it in production with `inspect = false` if sensitive data is transmitted.

### Webhook Integration Pattern

A common pattern for development: start PRX with ngrok, register the webhook URL, and test:

```bash
# 1. Start PRX (tunnel starts automatically)
prx start

# 2. PRX logs the public URL
# [INFO] Tunnel started: https://abc123.ngrok-free.app

# 3. Register the webhook URL with your service
# Telegram: https://abc123.ngrok-free.app/webhook/telegram
# GitHub:   https://abc123.ngrok-free.app/webhook/github

# 4. Inspect requests at http://localhost:4040
```

### Comparison with Other Backends

| Feature | ngrok | Cloudflare Tunnel | Tailscale Funnel |
|---------|-------|-------------------|------------------|
| Setup time | Seconds | Minutes | Minutes |
| Custom domain | Paid | Free (with zone) | MagicDNS only |
| Zero-trust | No | Yes (Access) | Yes (ACLs) |
| Free tier | Yes (limited) | Yes | Yes (personal) |
| Inspection dashboard | Yes | No | No |
| Production ready | Paid plans | Yes | Yes |

### Troubleshooting

| Symptom | Cause | Resolution |
|---------|-------|------------|
| "authentication failed" | Invalid or missing auth token | Run `ngrok config add-authtoken <token>` |
| URL not detected | ngrok API not responding on :4040 | Check that port 4040 is not in use by another process |
| "tunnel session limit" | Free tier allows 1 tunnel | Stop other ngrok sessions or upgrade |
| Webhooks return 502 | PRX gateway not listening | Verify `local_addr` matches your gateway |
| Interstitial page shown | Free tier browser warning | Use `--domain` or upgrade to paid plan |
| Random disconnections | Free tier connection limits | Upgrade or switch to Cloudflare/Tailscale |

### Related Pages

- [Tunnel Overview](/en/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [Security Overview](/en/prx/security/)
