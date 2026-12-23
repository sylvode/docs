---
title: Installation
description: Install WAF using Docker Compose, Cargo, or by building from source. Includes prerequisites, platform notes, and post-install verification.
---
# Installation

WAF (`v0.4.2`) supports container deployment via `ghcr.io/sylvode/waf`, building from source with Cargo, and bare-metal systemd services.

::: info Drop-in Compatibility Identifiers
The compiled binary (`prx-waf`), crate (`prx-waf`), systemd unit (`prx-waf.service`), and environment prefixes (`PRXWAF_*`, `PRX_WAF_*`) remain unchanged for drop-in upgrades.
:::

::: tip Recommended
**Docker Compose** is the fastest way to get started. It pulls the signed multi-arch `ghcr.io/sylvode/waf` image alongside PostgreSQL 16 and the admin UI.
:::

## Prerequisites

| Requirement | Minimum | Notes |
|-------------|---------|-------|
| Operating System | Linux (x86_64, aarch64), macOS (12+) | Windows via WSL2 |
| PostgreSQL | 16+ | Included in Docker Compose |
| Rust (source build only) | 1.95 | Not needed for Docker install |
| Node.js (admin UI build only) | 20+ | Not needed for Docker install |
| Docker | 20.10+ | Or Podman 3.0+ |
| Disk Space | 500 MB | ~100 MB binary + ~400 MB PostgreSQL data |
| RAM | 512 MB | 2 GB+ recommended for production |

## Method 1: Docker Compose & `ghcr.io/sylvode/waf` (Recommended)

Tagged releases publish multi-arch (`linux/amd64` and `linux/arm64`) images to `ghcr.io/sylvode/waf`. Clone the repository for `docker-compose.yml`, `configs/`, and `rules/`, configure `.env`, and start the stack:

```bash
git clone https://github.com/sylvode/waf
cd waf

cp .env.example .env
# Set JWT_SECRET, MASTER_KEY (>= 32 chars each), POSTGRES_PASSWORD, and PRXWAF_DB_PASSWORD
docker compose up -d
```

To pin `v0.4.2` explicitly:

```bash
PRX_WAF_VERSION=v0.4.2 docker compose up -d
```

You can also pull and verify the signed container image directly:

```bash
docker pull ghcr.io/sylvode/waf:v0.4.2
cosign verify ghcr.io/sylvode/waf:v0.4.2 \
  --certificate-identity-regexp '^https://github\.com/sylvode/waf/\.github/workflows/release\.yml@refs/tags/v.*$' \
  --certificate-oidc-issuer 'https://token.actions.githubusercontent.com'
```

This starts the WAF and PostgreSQL services:

| Service | Port | Description |
|---------|------|-------------|
| `waf` (`ghcr.io/sylvode/waf`) | `80`, `443` | Reverse proxy (HTTP + HTTPS / HTTP/3) |
| `waf` (`ghcr.io/sylvode/waf`) | `9527` (`16827` on host via Compose) | Admin API + Vue 3 UI |
| `postgres` | `5432` | PostgreSQL 16 database |

Verify the deployment with both liveness (`/health`) and readiness (`/ready`) probes:

```bash
# Check container status
docker compose ps

# Liveness probe
curl -fsS http://localhost:9527/health

# Readiness probe (verifies database connectivity and complete CRS pack)
curl -fsS http://localhost:9527/ready
```

Open the admin UI at `http://localhost:9527` and log in with the default credentials: `admin` / `admin`.

::: warning Change Default Password
Change the default admin password immediately after first login. Go to **Settings > Account** in the admin UI or use the API.
:::

### Docker Compose with Podman

If you use Podman instead of Docker:

```bash
podman-compose up -d --build
```

::: info Podman DNS
When using Podman, the DNS resolver address for inter-container communication is `10.89.0.1` instead of Docker's `127.0.0.11`. The included `docker-compose.yml` handles this automatically.
:::

## Method 2: Cargo Install

If you have Rust installed, you can install WAF from the repository:

```bash
git clone https://github.com/sylvode/waf
cd waf
cargo build --release
```

The binary is located at `target/release/prx-waf`. Copy it to your PATH:

```bash
sudo cp target/release/prx-waf /usr/local/bin/prx-waf
```

::: warning Build Dependencies
Cargo build compiles native dependencies. On Debian/Ubuntu you may need:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
On macOS, Xcode Command Line Tools are required:
```bash
xcode-select --install
```
:::

### Database Setup

WAF requires a PostgreSQL 16+ database:

```bash
# Create database and user
createdb prx_waf
createuser prx_waf

# Run migrations
./target/release/prx-waf -c configs/default.toml migrate

# Create default admin user (admin/admin)
./target/release/prx-waf -c configs/default.toml seed-admin
```

### Start the Server

```bash
./target/release/prx-waf -c configs/default.toml run
```

This starts the reverse proxy on ports 80/443 and the admin API on port 9527.

## Method 3: Build from Source (Development)

For development with live reload of the admin UI:

```bash
git clone https://github.com/sylvode/waf
cd waf

# Build the Rust backend
cargo build

# Build the admin UI
cd web/admin-ui
npm install
npm run build
cd ../..

# Start the development server
cargo run -- -c configs/default.toml run
```

### Build the Admin UI for Production

```bash
cd web/admin-ui
npm install
npm run build
```

The built files are embedded into the Rust binary at compile time and served by the API server.

## systemd Service

For production deployments on bare metal, create a systemd service:

```ini
# /etc/systemd/system/prx-waf.service
[Unit]
Description=WAF Web Application Firewall
After=network.target postgresql.service

[Service]
Type=simple
User=waf
ExecStart=/usr/local/bin/prx-waf -c /etc/waf/config.toml run
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now prx-waf
sudo systemctl status prx-waf
```

## Verify Installation

After installation, verify that `prx-waf` is running and inspect its capability manifest:

```bash
# Check binary version and commit
prx-waf --version

# Print five-state capability manifest (CRS counts, Lane 2, feature status)
prx-waf -c configs/default.toml info

# Liveness probe
curl -fsS http://localhost:9527/health

# Readiness probe
curl -fsS http://localhost:9527/ready
```

Log in to the admin UI at `http://localhost:9527` (or `http://localhost:16827` under Docker Compose) to verify the dashboard loads correctly.

### Security & Operational Endpoints (`v0.4.2`)

- **OIDC & TOTP:** `/api/auth/oidc`, `/api/auth/oidc/start`, `/api/auth/oidc/callback`, `/api/account/totp`, `/api/account/totp/setup`, `/api/account/totp/verify`, `/api/account/totp/disable`, and `/api/admin/users/totp-reset`.
- **JWT Password-Hash Revocation:** Changing an account password immediately invalidates previously issued JWTs (`401 Unauthorized`).
- **Idempotency Enforcement:** Reusing an `Idempotency-Key` header with a different request payload hash returns `409 Conflict`.
- **Tenant Cache Purge:** `DELETE /api/cache/tenant/{tenant_id}` clears cached responses for a single tenant.
- **Rule Pack Sources & Change Receipts:** `GET /api/rule-packs/sources` lists approved rule pack sources; `GET /api/operations` and `GET /api/operations/{id}` return durable change operation receipts reconciled across restarts and cluster nodes.

## Next Steps

- [Quick Start](#quickstart) -- Protect your first application in 5 minutes
- [Configuration](/en/waf/configuration/) -- Customize WAF settings
- [Rule Engine](/en/waf/rules/) -- Understand the detection pipeline

---

## Quick Start {#quickstart}

This guide takes you from zero to a fully protected web application in under 5 minutes. By the end, WAF will be proxying traffic to your backend, blocking common attacks, and logging security events.

::: tip Prerequisites
You need Docker and Docker Compose installed. See the [Installation Guide](/en/waf/getting-started/installation) for other methods.
:::

### Step 1: Start WAF

Clone the repository and start all services:

```bash
git clone https://github.com/sylvode/waf
cd waf
docker compose up -d
```

Verify that all containers are running:

```bash
docker compose ps
```

Expected output:

```
NAME         SERVICE     STATUS
waf      waf     running
postgres     postgres    running
```

### Step 2: Log In to the Admin UI

Open your browser and navigate to `http://localhost:9527`. Log in with the default credentials:

- **Username:** `admin`
- **Password:** `admin`

::: warning
Change the default password immediately after your first login.
:::

### Step 3: Add a Backend Host

Add your first protected host through the admin UI or via the API:

**Via Admin UI:**
1. Navigate to **Hosts** in the sidebar
2. Click **Add Host**
3. Fill in:
   - **Host:** `example.com` (the domain you want to protect)
   - **Remote Host:** `192.168.1.100` (your backend server IP)
   - **Remote Port:** `8080` (your backend server port)
   - **Guard Status:** Enabled
4. Click **Save**

**Via API:**

```bash
# Obtain a JWT token
TOKEN=$(curl -s -X POST http://localhost:9527/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' | jq -r '.token')

# Add a host
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "192.168.1.100",
    "remote_port": 8080,
    "guard_status": true
  }'
```

### Step 4: Test Protection

Send a legitimate request through the proxy:

```bash
curl -H "Host: example.com" http://localhost/
```

You should receive your backend's normal response. Now test that the WAF blocks a SQL injection attempt:

```bash
curl -H "Host: example.com" "http://localhost/?id=1%20OR%201=1--"
```

Expected response: **403 Forbidden**

Test an XSS attempt:

```bash
curl -H "Host: example.com" "http://localhost/?q=<script>alert(1)</script>"
```

Expected response: **403 Forbidden**

Test a path traversal attempt:

```bash
curl -H "Host: example.com" "http://localhost/../../etc/passwd"
```

Expected response: **403 Forbidden**

### Step 5: Monitor Security Events

View blocked attacks in the admin UI:

1. Navigate to **Security Events** in the sidebar
2. You should see the blocked requests from Step 4
3. Each event shows the attack type, source IP, matched rule, and timestamp

Or query events via the API:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:9527/api/security-events
```

```json
{
  "events": [
    {
      "id": 1,
      "host": "example.com",
      "source_ip": "172.18.0.1",
      "attack_type": "sqli",
      "rule_id": "CRS-942100",
      "action": "block",
      "timestamp": "2026-03-21T10:05:32Z"
    }
  ]
}
```

### Step 6: Enable Real-Time Monitoring (Optional)

Connect to the WebSocket endpoint for live security events:

```bash
# Using websocat or similar WebSocket client
websocat ws://localhost:9527/ws/events
```

Events stream in real-time as attacks are detected and blocked.

### What You Have Now

After completing these steps, your setup includes:

| Component | Status |
|-----------|--------|
| Reverse proxy | Listening on port 80/443 |
| WAF engine | 16-phase detection pipeline active |
| Built-in rules | OWASP CRS (310+ rules) enabled |
| Admin UI | Running on port 9527 |
| PostgreSQL | Storing config, rules, and events |
| Real-time monitoring | WebSocket event stream available |

### Next Steps

- [Rule Engine](/en/waf/rules/) -- Understand how the YAML rule engine works
- [YAML Syntax](/en/waf/rules/#yaml-syntax) -- Learn the rule schema for custom rules
- [Reverse Proxy](/en/waf/gateway/#reverse-proxy) -- Configure load balancing and upstream routing
- [SSL/TLS](/en/waf/gateway/#ssl-tls) -- Enable HTTPS with automatic Let's Encrypt certificates
- [Configuration Reference](/en/waf/configuration/#reference) -- Fine-tune every aspect of WAF
