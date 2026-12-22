---
title: Tunnel et traversee NAT
description: Apercu du systeme de tunneling de PRX pour exposer les instances d'agent locales aux webhooks, canaux et services externes.
---
# Tunnel et traversee NAT

Les agents PRX ont souvent besoin de recevoir des connexions entrantes -- callbacks de webhooks de GitHub, mises a jour Telegram, evenements Slack ou communication inter-noeuds. Lorsqu'il s'execute derriere un NAT ou un pare-feu, le sous-systeme de tunnel fournit une entree automatique en etablissant une connexion sortante vers un fournisseur de tunnel et en mappant une URL publique vers votre instance PRX locale.

## Pourquoi le tunneling est important

De nombreuses fonctionnalites PRX necessitent un endpoint accessible publiquement :

- **Canaux webhook** -- Telegram, Discord, Slack et GitHub poussent tous des evenements vers une URL que vous fournissez. Sans endpoint public, ces canaux ne peuvent pas livrer de messages a votre agent.
- **Callbacks OAuth2** -- Les flux d'authentification des fournisseurs redirigent le navigateur vers une URL locale. Les tunnels rendent cela possible meme lorsque PRX s'execute sur un reseau prive.
- **Communication noeud a noeud** -- Les deploiements PRX distribues necessitent que les noeuds puissent se joindre mutuellement. Les tunnels relient les noeuds a travers differents reseaux.
- **Hebergement de serveur MCP** -- Lorsque PRX agit comme serveur MCP pour des clients externes, le tunnel fournit l'endpoint public.

## Backends pris en charge

PRX est livre avec quatre backends de tunnel et un repli no-op :

| Backend | Fournisseur | Niveau gratuit | Domaine personnalise | Auth requise | Zero-Trust |
|---------|-------------|---------------|---------------------|-------------|------------|
| [Tunnel Cloudflare](#cloudflare) | Cloudflare | Oui | Oui (avec zone) | Oui (`cloudflared`) | Oui |
| [Tailscale Funnel](#tailscale) | Tailscale | Oui (personnel) | Via MagicDNS | Oui (compte Tailscale) | Oui |
| [ngrok](#ngrok) | ngrok | Oui (limite) | Oui (payant) | Oui (token auth) | Non |
| Commande personnalisee | Tout | Depend | Depend | Depend | Depend |
| Aucun | -- | -- | -- | -- | -- |

## Architecture

Le sous-systeme de tunnel est construit autour du trait `Tunnel` :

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

Chaque backend implemente ce trait. La structure `TunnelProcess` gere le processus enfant sous-jacent (ex. `cloudflared`, `tailscale`, `ngrok`) -- gerant le lancement, la capture stdout/stderr, l'arret gracieux et le redemarrage automatique en cas d'echec.

```
┌─────────────────────────────────────────────┐
│                Passerelle PRX                │
│            (localhost:8080)                   │
└──────────────────┬──────────────────────────┘
                   │ (local)
┌──────────────────▼──────────────────────────┐
│              TunnelProcess                   │
│  ┌──────────────────────────────────┐       │
│  │  cloudflared / tailscale / ngrok │       │
│  │  (processus enfant)              │       │
│  └──────────────┬───────────────────┘       │
└─────────────────┼───────────────────────────┘
                  │ (TLS sortant)
┌─────────────────▼───────────────────────────┐
│     Reseau peripherique du fournisseur       │
│    https://votre-agent.example.com           │
└──────────────────────────────────────────────┘
```

## Configuration

Configurez le tunnel dans `config.toml` :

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

### Configuration specifique au backend

Chaque backend a sa propre section de configuration. Consultez les pages individuelles des backends pour les details :

- [Tunnel Cloudflare](#cloudflare) -- `[tunnel.cloudflare]`
- [Tailscale Funnel](#tailscale) -- `[tunnel.tailscale]`
- [ngrok](#ngrok) -- `[tunnel.ngrok]`

### Backend par commande personnalisee

Pour les fournisseurs de tunnel non nativement pris en charge, utilisez le backend `custom` :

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

## Auto-detection

Lorsque `backend = "auto"`, PRX recherche les binaires de tunnel dans `$PATH` dans cet ordre :

1. `cloudflared` -- prefere pour ses capacites zero-trust
2. `tailscale` -- prefere pour le reseau mesh prive
3. `ngrok` -- largement disponible, configuration facile

Si aucun n'est trouve, le tunnel est desactive et PRX journalise un avertissement. Les canaux dependant des webhooks ne fonctionneront pas sans tunnel ni IP publique.

## Cycle de vie de TunnelProcess

La structure `TunnelProcess` gere le cycle de vie du processus enfant :

| Phase | Description |
|-------|-------------|
| **Lancement** | Demarrer le binaire de tunnel avec les arguments configures |
| **Extraction d'URL** | Analyser stdout pour l'URL publique (dans le delai `startup_timeout_secs`) |
| **Surveillance** | Verifications de sante periodiques via HTTP GET vers l'URL publique |
| **Redemarrage** | Si `max_failures` verifications de sante consecutives echouent, arreter et redemarrer |
| **Arret** | Envoyer SIGTERM, attendre 5 secondes, puis SIGKILL si toujours en cours d'execution |

## Variables d'environnement

La configuration du tunnel peut egalement etre definie via des variables d'environnement, qui ont la priorite sur `config.toml` :

| Variable | Description |
|----------|-------------|
| `PRX_TUNNEL_BACKEND` | Remplacer le backend de tunnel |
| `PRX_TUNNEL_LOCAL_ADDR` | Remplacer l'adresse locale de redirection |
| `PRX_TUNNEL_URL` | Ignorer le demarrage du tunnel et utiliser cette URL |
| `CLOUDFLARE_TUNNEL_TOKEN` | Token du Tunnel Cloudflare |
| `NGROK_AUTHTOKEN` | Token d'authentification ngrok |

Definir `PRX_TUNNEL_URL` est utile lorsque vous avez deja un reverse proxy ou un load balancer exposant PRX publiquement. Le sous-systeme de tunnel sautera la gestion des processus et utilisera directement l'URL fournie.

## Considerations de securite

- **Terminaison TLS** -- Tous les backends pris en charge terminent le TLS au niveau peripherique du fournisseur. Le trafic entre le fournisseur et votre instance PRX locale transite par un tunnel chiffre.
- **Controle d'acces** -- Cloudflare et Tailscale prennent en charge les politiques d'acces basees sur l'identite. Utilisez-les lors de l'exposition d'endpoints d'agent sensibles.
- **Stockage des identifiants** -- Les tokens de tunnel et les cles d'authentification sont stockes dans le gestionnaire de secrets PRX. Ne les commitez jamais dans le controle de version.
- **Isolation des processus** -- `TunnelProcess` s'execute comme processus enfant separe. Il ne partage pas la memoire avec le runtime de l'agent PRX.

## Depannage

| Symptome | Cause | Resolution |
|----------|-------|------------|
| Le tunnel demarre mais les webhooks echouent | URL non propagee a la config du canal | Verifiez que `tunnel.public_url` est utilise par le canal |
| Le tunnel redemarre en boucle | La verification de sante atteint le mauvais endpoint | Verifiez que `local_addr` correspond a l'adresse d'ecoute de votre passerelle |
| Erreur "binary not found" | CLI du tunnel non installe | Installez le binaire approprie (`cloudflared`, `tailscale`, `ngrok`) |
| Timeout lors de l'extraction d'URL | Le binaire de tunnel met trop de temps a demarrer | Augmentez `startup_timeout_secs` |

## Pages associees

- [Tunnel Cloudflare](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [Configuration de la passerelle](/fr/prx/gateway/)
- [Apercu de la securite](/fr/prx/security/)

---

## Cloudflare Tunnel {#cloudflare}

Cloudflare Tunnel (formerly Argo Tunnel) cree une connexion chiffree, sortante uniquement, de votre instance PRX vers le reseau peripherique de Cloudflare network. Non public IP, open firewall ports, or port forwarding required. Cloudflare terminates TLS and route traffic to your local agent via le tunnel.

### Apercu

Cloudflare Tunnel est le recommande backend for production PRX deployments because it provides:

- **Zero-trust access** -- integrez avec Cloudflare Access pour exiger une verification d'identite before reaching your agent
- **Custom domains** -- use your own domain avec unutomatic HTTPS certificates
- **DDoS protection** -- traffic passes through Cloudflare's network, shielding your origin
- **High reliability** -- Cloudflare maintains multiple edge connections for redundancy
- **Free tier** -- Cloudflare Tunnels sont disponibles sur le free plan

### Prerequis

1. A Cloudflare account (free tier is sufficient)
2. `cloudflared` CLI installed sur le machine running PRX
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

#### Quick Tunnel (Non Domain Requis)

La configuration la plus simple uses Cloudflare's quick tunnel, which assigns a random `*.trycloudflare.com` subdomain. Non Cloudflare account configuration is needed beyond installing `cloudflared`:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
# Quick tunnel mode: no token, no named tunnel.
# A random trycloudflare.com URL is assigned on each start.
mode = "quick"
```

Les tunnels rapides sont ideaux pour le developpement et les tests. L'URL change a chaque redemarrage, donc vous devrez mettre a jour webhook registrations accordingly.

#### Named Tunnel (Persistent Domain)

For production, use a named tunnel avec un stable hostname:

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

| Parameter | Type | Defaut | Description |
|-----------|------|---------|-------------|
| `mode` | string | `"quick"` | `"quick"` for random URLs, `"named"` for persistent hostnames |
| `token` | string | -- | Named tunnel token (required for `mode = "named"`) |
| `hostname` | string | -- | Public hostname for named tunnel |
| `cloudflared_path` | string | `"cloudflared"` | Path vers le `cloudflared` binary |
| `protocol` | string | `"auto"` | Transport protocol: `"auto"`, `"quic"`, `"http2"` |
| `edge_ip_version` | string | `"auto"` | IP version for edge connections: `"auto"`, `"4"`, `"6"` |
| `retries` | integer | `5` | Number of connection retries before giving up |
| `grace_period_secs` | integer | `30` | Seconds to wait before shutting down active connections |
| `metrics_port` | integer | -- | Si defini, expose `cloudflared` metrics on this port |
| `log_level` | string | `"info"` | `cloudflared` log level: `"debug"`, `"info"`, `"warn"`, `"error"` |

### Zero-Trust Access

Cloudflare Access adds an identity layer in front of your tunnel. Users must authenticate (via SSO, email OTP, or service tokens) before reaching your PRX instance.

#### Setting Up Access Policies

1. Navigate to Cloudflare Zero Trust dashboard
2. Create an Access Application for your tunnel hostname
3. Add an Access Policy avec le desired identity requirements

```
Cloudflare Access Policy Example:
  Application: agent.example.com
  Rule: Allow
  Include:
    - Email ends with: @yourcompany.com
    - Service Token: prx-webhook-token
```

Service tokens are useful for automated webhook senders (GitHub, Slack) that ne peut pas perform interactive authentication. Configure le token in your webhook fournisseur's headers:

```
CF-Access-Client-Id: <client-id>
CF-Access-Client-Secret: <client-secret>
```

### Health Checks

PRX surveille the Cloudflare Tunnel health by:

1. Checking that the `cloudflared` processus enfant is running
2. Sending an HTTP GET vers le public URL and verifying a 2xx response
3. Parsing `cloudflared` metrics (if `metrics_port` is configured) for connection status

Si le tunnel becomes unhealthy, PRX logs a warning and attempts to restart `cloudflared`. The restart follows an exponential backoff strategy: 5s, 10s, 20s, 40s, jusqu'a a maximum of 5 minutes between attempts.

### Logs and Debugging

`cloudflared` stdout and stderr sont captures by `TunnelProcess` and written vers le PRX log at `DEBUG` level. To increase verbosity:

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

### Exemple: Full Production Setup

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

### Securite Nontes

- The tunnel token grants full access vers le named tunnel. Store it in the PRX secrets manager or pass it via variable d'environnement. Never commit it to version control.
- Quick tunnels ne faites pas support Access policies. Use named tunnels for production.
- `cloudflared` runs comme un processus enfant avec les memes user permissions as PRX. Consider running PRX under a dedicated service account with minimal privileges.
- All traffic between `cloudflared` et Cloudflare's edge is encrypted with TLS 1.3 ou QUIC.

### Voir aussi Pages

- [Tunnel Overview](/fr/prx/tunnel/)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [Security Overview](/fr/prx/security/)
- [Secrets Management](/fr/prx/security/#secrets)

---

## Tailscale Funnel {#tailscale}

Tailscale Funnel vous permet de expose your local PRX instance vers le public internet through Tailscale's relay infrastructure. Unlike a traditional tunnel that necessite a third-party edge network, Funnel leverages your existing Tailscale mesh -- making it an excellent choice when your PRX nodes already communicate over Tailscale.

### Apercu

Tailscale provides two complementary features for PRX connectivity:

| Feature | Scope | Use Case |
|---------|-------|----------|
| **Tailscale Serve** | Private (tailnet only) | Expose PRX to other devices on your Tailscale network |
| **Tailscale Funnel** | Public (internet) | Expose PRX to external webhooks and services |

PRX utilise Funnel for webhook ingress and Serve for node-to-node communication within a tailnet.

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

Le trafic arrive a votre nom d'hote MagicDNS Tailscale (e.g., `prx-host.tailnet-name.ts.net`), is routed through Tailscale's DERP relay network over WireGuard, and forwarded vers le local PRX gateway.

### Prerequis

1. Tailscale installed and authenticated sur le machine running PRX
2. Tailscale Funnel enabled for your tailnet (requires admin approval)
3. The machine's Tailscale node doit avoir Funnel capability in the ACL policy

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

Funnel doit etre explicitly allowed in your tailnet's ACL policy. Add les elements suivants to your Tailscale ACL file (via the admin console):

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

Cela accorde la capacite Funnel a tous les membres. Pour un controle plus strict, replace `autogroup:member` with specific users or tags:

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

| Parameter | Type | Defaut | Description |
|-----------|------|---------|-------------|
| `funnel` | boolean | `true` | `true` for public Funnel, `false` for tailnet-only Serve |
| `port` | integer | `443` | Public port (Funnel supports 443, 8443, 10000) |
| `tailscale_path` | string | `"tailscale"` | Path vers le `tailscale` CLI binary |
| `hostname` | string | auto-detected | Override the MagicDNS hostname |
| `reset_on_stop` | boolean | `true` | Remove the Funnel/Serve configuration when PRX stops |
| `background` | boolean | `true` | Run `tailscale serve` in background mode |

### How PRX Manages Tailscale

Lorsque le tunnel demarre, PRX execute :

```bash
# For Funnel (public)
tailscale funnel --bg --https=443 http://127.0.0.1:8080

# For Serve (private)
tailscale serve --bg --https=443 http://127.0.0.1:8080
```

The `--bg` flag runs the serve/funnel in the background within the `tailscaled` daemon. PRX n'a pas besoin de keep a processus enfant alive -- `tailscaled` gere le forwarding.

Lorsque PRX stops, it cleans up by running:

```bash
tailscale funnel --https=443 off
# or
tailscale serve --https=443 off
```

This behavior is controle par the `reset_on_stop` parameter.

### Public URL

The public URL for Funnel follows the MagicDNS pattern:

```
https://<machine-name>.<tailnet-name>.ts.net
```

Par exemple, if your machine is named `prx-host` et your tailnet is `example`, l'URL is:

```
https://prx-host.example.ts.net
```

PRX automatiquement detects this hostname by parsing la sortie of `tailscale status --json` and constructs the full public URL.

### Health Checks

PRX surveille the Tailscale tunnel with two checks:

1. **Tailscale daemon status** -- `tailscale status --json` must report the node as connected
2. **Funnel reachability** -- HTTP GET vers le public URL must retour a 2xx response

If health checks fail, PRX attempts to re-establish the Funnel by running the `tailscale funnel` command again. If `tailscaled` itself is down, PRX logs an error et disables the tunnel until le daemon recovers.

### ACL Considerations

Tailscale ACLs control which devices can communicate and which can use Funnel. Key envisagezations for PRX deployments:

#### Restricting Funnel to PRX Nondes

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

#### Allowing Nonde-to-Nonde Traffic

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

### Depannage

| Symptom | Cause | Resolution |
|---------|-------|------------|
| "Funnel not available" | ACL policy missing funnel attr | Add `funnel` attribute to node or user in ACL |
| "not connected" status | `tailscaled` not running | Start the Tailscale daemon: `sudo tailscale up` |
| Certificate error | DNS not propagated | Wait for MagicDNS propagation (usually < 1 minute) |
| Port already in use | Another Serve/Funnel on same port | Remove existing: `tailscale funnel --https=443 off` |
| 502 Bad Gateway | PRX gateway not listening | Verify `local_addr` matches your gateway's listen address |

### Voir aussi Pages

- [Tunnel Overview](/fr/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [ngrok](#ngrok)
- [Nonde Pairing](/fr/prx/nodes/#pairing)
- [Security Overview](/fr/prx/security/)

---

## ngrok Integration {#ngrok}

ngrok est un service de tunneling populaire qui cree un point d'entree securise vers votre instance PRX locale. It is the fastest way to get started with webhooks and external integrations -- un seul command gives you a public HTTPS URL pointing to your local agent.

### Apercu

ngrok is best suited for:

- **Development and testing** -- get a public URL in seconds sans account setup
- **Webhook prototyping** -- quickly test Telegram, Discord, GitHub, or Slack integrations
- **Demos and presentations** -- share a temporary public URL to showcase your agent
- **Environments where Cloudflare or Tailscale ne sont pas disponibles**

Pour les deploiements en production, envisagez [Cloudflare Tunnel](#cloudflare) ou [Tailscale Funnel](#tailscale) which offer better reliability, custom domains, and zero-trust access controls.

### Prerequis

1. ngrok CLI installed sur le machine running PRX
2. An ngrok account avec unn auth token (free tier is sufficient)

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

Get your auth token depuis le [ngrok dashboard](https://dashboard.ngrok.com/get-started/your-authtoken).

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

For stable URLs sur le free tier, ngrok offers reserved domains:

```toml
[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Reserved domain assigned by ngrok (e.g., "example-agent.ngrok-free.app")
domain = "example-agent.ngrok-free.app"
```

### Configuration Reference

| Parameter | Type | Defaut | Description |
|-----------|------|---------|-------------|
| `authtoken` | string | -- | ngrok authentication token |
| `region` | string | `"us"` | Tunnel region: `"us"`, `"eu"`, `"ap"`, `"au"`, `"sa"`, `"jp"`, `"in"` |
| `domain` | string | -- | Custom domain or reserved domain (paid feature) |
| `subdomain` | string | -- | Fixed subdomain on `ngrok-free.app` |
| `ngrok_path` | string | `"ngrok"` | Path vers le `ngrok` binary |
| `inspect` | boolean | `true` | Enable the ngrok inspection dashboard (localhost:4040) |
| `log_level` | string | `"info"` | ngrok log level: `"debug"`, `"info"`, `"warn"`, `"error"` |
| `metadata` | string | -- | Arbitrary metadata string attached vers le tunnel session |
| `basic_auth` | string | -- | HTTP Basic Auth in `user:password` format |
| `ip_restrictions` | list | `[]` | List of allowed CIDR ranges (e.g., `["203.0.113.0/24"]`) |
| `circuit_breaker` | float | -- | Error rate threshold (0.0-1.0) to trigger circuit breaker |
| `compression` | boolean | `false` | Enable response compression |

### How PRX Manages ngrok

When the tunnel starts, PRX lance ngrok comme un processus enfant:

```bash
ngrok http 127.0.0.1:8080 \
  --authtoken=<token> \
  --region=us \
  --log=stdout \
  --log-format=json
```

PRX interroge ensuite l'API locale ngrok (`http://127.0.0.1:4040/api/tunnels`) pour recuperer l'URL publique attribuee. This URL is stored and used for webhook registration and channel configuration.

#### URL Extraction

ngrok expose a local API at port 4040. PRX polls this endpoint avec un timeout:

```
GET http://localhost:4040/api/tunnels
```

La reponse contient le public URL:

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

If l'API n'est pas disponible within `startup_timeout_secs`, PRX falls back to parsing stdout for l'URL.

### Free Tier Limiteations

The ngrok free tier has several limitations to be aware of:

| Limiteation | Free Tier | Impact on PRX |
|------------|-----------|---------------|
| Concurrent tunnels | 1 | Only one PRX instance per ngrok account |
| Connections per minute | 40 | May throttle high-traffic webhooks |
| Custom domains | Nont available | URL changes on each restart |
| IP restrictions | Nont available | Cannot restrict source IPs |
| Bandwidth | Limiteed | Large file transfers peut etre throttled |
| Interstitial page | Shown on first visit | May interfere with some webhook fournisseurs |

The interstitial page (ngrok's browser warning page) ne fait pcomme unffect API/webhook traffic -- it uniquement appears for browser-initiated requests. However, some webhook fournisseurs may reject responses that include it. Use a paid plan ou un different backend for production.

### ngrok Inspection Dashboard

When `inspect = true` (la valeur par defaut), ngrok runs a local web dashboard at `http://localhost:4040`. This dashboard provides:

- **Request inspector** -- view all incoming requests with headers, body, and response
- **Replay** -- replay any request for debugging
- **Tunnel status** -- connection health, region, and public URL

This is invaluable for debugging webhook integrations during development.

### Securite Considerations

- **Auth token protection** -- the ngrok auth token grants tunnel creation access to your account. Store it in the PRX secrets manager or pass it via the `NGROK_AUTHTOKEN` variable d'environnement.
- **Free tier URLs are public** -- anyone with l'URL can reach your agent. Use `basic_auth` or `ip_restrictions` (paid) to restrict access.
- **URL rotation** -- free tier URLs change on restart. If webhook fournisseurs cache the old URL, they will fail to deliver events. Use reserved domains ou un different backend for stable URLs.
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
| Zero-trust | Non | Oui (Access) | Oui (ACLs) |
| Free tier | Oui (limited) | Oui | Oui (personal) |
| Inspection dashboard | Oui | Non | Non |
| Production ready | Paid plans | Oui | Oui |

### Depannage

| Symptom | Cause | Resolution |
|---------|-------|------------|
| "authentication failed" | Invalid or missing auth token | Run `ngrok config add-authtoken <token>` |
| URL not detected | ngrok API not responding on :4040 | Verifiez que port 4040 is not in use by another process |
| "tunnel session limit" | Free tier allows 1 tunnel | Stop other ngrok sessions or upgrade |
| Webhooks retour 502 | PRX gateway not listening | Verify `local_addr` matches your gateway |
| Interstitial page shown | Free tier browser warning | Use `--domain` or upgrade to paid plan |
| Random disconnections | Free tier connection limits | Upgrade or switch to Cloudflare/Tailscale |

### Voir aussi Pages

- [Tunnel Overview](/fr/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [Security Overview](/fr/prx/security/)
