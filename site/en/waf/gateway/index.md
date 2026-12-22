---
title: Gateway Overview
description: WAF's Pingora-based reverse proxy gateway. HTTP/1.1, HTTP/2, HTTP/3 via QUIC, load balancing, response caching, WebSocket tunnels, and SSL automation.
---
# Gateway

WAF is built on [Pingora](https://github.com/cloudflare/pingora), Cloudflare's Rust HTTP proxy library. The gateway handles all inbound traffic, routes requests to upstream backends, and applies the WAF detection pipeline before forwarding.

## Protocol Support

| Protocol | Status | Notes |
|----------|--------|-------|
| HTTP/1.1 | Supported | Default |
| HTTP/2 | Supported | Automatic upgrade via ALPN |
| HTTP/3 (QUIC) | Optional | Via Quinn library, requires `[http3]` config |
| WebSocket | Supported | Full duplex proxying |

## Key Features

### Load Balancing

WAF distributes traffic across upstream backends using weighted round-robin load balancing. Each host entry can specify multiple upstream servers with relative weights:

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
guard_status = true
```

Hosts can also be managed via the admin UI or the REST API at `/api/hosts`.

### Response Caching

The gateway includes a moka-based LRU in-memory cache to reduce load on upstream servers:

```toml
[cache]
enabled          = true
max_size_mb      = 256       # Maximum cache size
default_ttl_secs = 60        # Default TTL for cached responses
max_ttl_secs     = 3600      # Maximum TTL cap
```

The cache respects standard HTTP cache headers (`Cache-Control`, `Expires`, `ETag`, `Last-Modified`) and supports cache invalidation via the admin API.

### Reverse Tunnels

WAF can create WebSocket-based reverse tunnels (similar to Cloudflare Tunnels) for exposing internal services without opening inbound firewall ports:

```bash
# List active tunnels
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/tunnels

# Create a tunnel
curl -X POST -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"internal-api","target":"http://192.168.1.10:3000"}' \
  http://localhost:9527/api/tunnels
```

### Anti-Hotlinking

The gateway supports Referer-based hotlink protection per host. When enabled, requests without a valid Referer header from the configured domain are blocked. This is configured per host in the admin UI or via the API.

## Architecture

```mermaid
graph LR
    CLIENT["Client"] --> LISTEN["Pingora Listener<br/>TCP / TLS / QUIC"]
    LISTEN --> WAF["WAF Engine<br/>16 Phases"]
    WAF -->|pass| CACHE{"Cache<br/>Hit?"}
    CACHE -->|hit| RESP["Response"]
    CACHE -->|miss| LB["Load Balancer<br/>Weighted Round-Robin"]
    LB --> UP1["Upstream 1"]
    LB --> UP2["Upstream 2"]
    LB --> UP3["Upstream N"]
    UP1 --> RESP
    UP2 --> RESP
    UP3 --> RESP
```

## Next Steps

- [Reverse Proxy](#reverse-proxy) -- Detailed backend routing and load balancing configuration
- [SSL/TLS](#ssl-tls) -- HTTPS, Let's Encrypt, and HTTP/3 setup
- [Configuration Reference](/en/waf/configuration/#reference) -- All gateway configuration keys

---

## Reverse Proxy Configuration {#reverse-proxy}

WAF acts as a reverse proxy, forwarding client requests to upstream backend servers after passing through the WAF detection pipeline. This page covers host routing, load balancing, and proxy configuration.

### Host Configuration

Each protected domain requires a host entry that maps incoming requests to an upstream backend. Hosts can be configured in three ways:

#### Via TOML Config File

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
ssl         = false
guard_status = true
```

#### Via Admin UI

1. Navigate to **Hosts** in the sidebar
2. Click **Add Host**
3. Fill in the host details
4. Click **Save**

#### Via REST API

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

### Host Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `host` | `string` | Yes | The domain name to match (e.g., `example.com`) |
| `port` | `integer` | Yes | Port to listen on (usually `80` or `443`) |
| `remote_host` | `string` | Yes | Upstream backend IP or hostname |
| `remote_port` | `integer` | Yes | Upstream backend port |
| `ssl` | `boolean` | No | Whether upstream uses HTTPS (default: `false`) |
| `guard_status` | `boolean` | No | Enable WAF protection for this host (default: `true`) |

### Load Balancing

WAF uses weighted round-robin load balancing across upstream backends. When multiple backends are configured for a host, traffic is distributed proportionally to their weights.

::: info
Multiple upstream backends per host can be configured via the admin UI or API. The TOML config file supports single-backend host entries.
:::

### Request Headers

WAF automatically adds standard proxy headers to forwarded requests:

| Header | Value |
|--------|-------|
| `X-Real-IP` | Client's original IP address |
| `X-Forwarded-For` | Client IP (appended to existing chain) |
| `X-Forwarded-Proto` | `http` or `https` |
| `X-Forwarded-Host` | Original Host header value |

### Request Body Size Limit

The maximum request body size is controlled by the security configuration:

```toml
[security]
max_request_body_bytes = 10485760  # 10 MB
```

Requests exceeding this limit are rejected with a 413 Payload Too Large response before reaching the WAF pipeline.

### Managing Hosts

#### List All Hosts

```bash
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/hosts
```

#### Update a Host

```bash
curl -X PUT http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"guard_status": false}'
```

#### Delete a Host

```bash
curl -X DELETE http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN"
```

### IP-Based Rules

WAF supports IP-based allow and block rules that are evaluated in Phases 1-4 of the detection pipeline:

```bash
# Add an IP allowlist rule
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "10.0.0.0/8", "action": "allow"}'

# Add an IP blocklist rule
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "203.0.113.50", "action": "block"}'
```

### Next Steps

- [SSL/TLS](#ssl-tls) -- Enable HTTPS with Let's Encrypt
- [Gateway Overview](/en/waf/gateway/) -- Response caching and reverse tunnels
- [Configuration Reference](/en/waf/configuration/#reference) -- All proxy configuration keys

---

## SSL/TLS Configuration {#ssl-tls}

WAF supports automatic TLS certificate management via Let's Encrypt (ACME v2), manual certificate configuration, and HTTP/3 via QUIC. This page covers all HTTPS-related configuration.

### Automatic Certificates (Let's Encrypt)

WAF uses the `instant-acme` library to obtain and renew TLS certificates automatically from Let's Encrypt. When a host is configured with SSL enabled, WAF will:

1. Respond to ACME HTTP-01 challenges on port 80
2. Obtain a certificate from Let's Encrypt
3. Store the certificate in the database
4. Auto-renew before expiration

::: tip
For automatic certificates to work, port 80 must be reachable from the internet for ACME HTTP-01 challenge validation.
:::

### Manual Certificates

For environments where automatic ACME is not suitable, configure certificates manually:

```toml
[http3]
cert_pem = "/etc/waf/tls/cert.pem"
key_pem  = "/etc/waf/tls/key.pem"
```

You can also upload certificates via the admin UI:

1. Navigate to **SSL Certificates** in the sidebar
2. Click **Upload Certificate**
3. Provide the certificate chain (PEM) and private key (PEM)
4. Associate the certificate with a host

Or via the API:

```bash
curl -X POST http://localhost:9527/api/certificates \
  -H "Authorization: Bearer $TOKEN" \
  -F "cert=@/path/to/cert.pem" \
  -F "key=@/path/to/key.pem" \
  -F "host=example.com"
```

### TLS Listener

WAF listens for HTTPS traffic on the configured TLS address:

```toml
[proxy]
listen_addr     = "0.0.0.0:80"      # HTTP
listen_addr_tls = "0.0.0.0:443"     # HTTPS
```

### HTTP/3 (QUIC)

WAF supports HTTP/3 via the Quinn QUIC library. Enable it in the configuration:

```toml
[http3]
enabled     = true
listen_addr = "0.0.0.0:443"
cert_pem    = "/etc/waf/tls/cert.pem"
key_pem     = "/etc/waf/tls/key.pem"
```

::: warning
HTTP/3 requires a valid TLS certificate. The cert and key paths must be provided when HTTP/3 is enabled. Automatic Let's Encrypt certificates are also supported for HTTP/3.
:::

HTTP/3 runs over UDP on the same port as HTTPS (443). Clients that support QUIC will automatically upgrade, while others fall back to HTTP/2 or HTTP/1.1 over TCP.

### HTTPS Redirect

To redirect all HTTP traffic to HTTPS, configure your hosts with both port 80 (HTTP) and port 443 (HTTPS). WAF will automatically redirect HTTP requests to their HTTPS equivalents when SSL is configured for a host.

### Certificate Storage

All certificates (automatic and manual) are stored in the PostgreSQL database. The `certificates` table (migration `0003`) holds:

- Certificate chain (PEM)
- Private key (encrypted with AES-256-GCM)
- Domain name
- Expiration date
- ACME account information (for auto-renewal)

::: info
Private keys are encrypted at rest using AES-256-GCM. The encryption key is derived from the configuration. Never store unencrypted private keys in the database.
:::

### Docker with HTTPS

When running in Docker, map port 443 for TLS traffic:

```yaml
# docker-compose.yml
services:
  waf:
    ports:
      - "80:80"
      - "443:443"
      - "9527:9527"
```

For HTTP/3, also map the UDP port:

```yaml
    ports:
      - "80:80"
      - "443:443/tcp"
      - "443:443/udp"  # HTTP/3 QUIC
      - "9527:9527"
```

### Best Practices

1. **Always use HTTPS in production.** HTTP should only serve ACME challenges and redirect to HTTPS.

2. **Enable HTTP/3** for clients that support it. QUIC provides faster connection establishment and better performance on lossy networks.

3. **Use automatic certificates** when possible. Let's Encrypt certificates are free, trusted by all browsers, and auto-renewed by WAF.

4. **Restrict admin API access.** The admin API should only be accessible from trusted networks:

```toml
[security]
admin_ip_allowlist = ["10.0.0.0/8", "172.16.0.0/12"]
```

### Next Steps

- [Reverse Proxy](#reverse-proxy) -- Backend routing and host configuration
- [Gateway Overview](/en/waf/gateway/) -- Response caching and tunnels
- [Cluster Mode](/en/waf/cluster/) -- Multi-node TLS with mTLS certificates
