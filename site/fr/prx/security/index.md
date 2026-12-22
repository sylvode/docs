---
title: Securite
description: Apercu du modele de securite de PRX couvrant le moteur de politiques, le sandbox, la gestion des secrets et le modele de menaces.
---
# Securite

La securite est une preoccupation fondamentale dans PRX. En tant que framework d'agents autonomes, PRX doit controler soigneusement les actions que les agents peuvent effectuer, les donnees auxquelles ils peuvent acceder et la facon dont ils interagissent avec les systemes externes.

## Couches de securite

PRX implemente une defense en profondeur a travers plusieurs couches de securite :

| Couche | Composant | Objectif |
|--------|-----------|----------|
| Politique | [Moteur de politiques](/fr/prx/security/policy-engine) | Regles declaratives pour l'acces aux outils et le flux de donnees |
| Isolation | [Sandbox](#sandbox) | Isolation de processus/conteneur pour l'execution des outils |
| Authentification | [Appairage](/fr/prx/security/policy-engine#pairing) | Appairage d'appareils et verification d'identite |
| Secrets | [Gestion des secrets](#secrets) | Stockage securise des cles API et identifiants |

## Configuration

```toml
[security]
sandbox_backend = "bubblewrap"  # "docker" | "firejail" | "bubblewrap" | "landlock" | "none"
require_tool_approval = true
max_tool_calls_per_turn = 10

[security.policy]
default_action = "deny"
```

## Modele de menaces

Le [modele de menaces](#threat-model) de PRX considere les entrees adversariales, l'injection de prompts, l'abus d'outils et l'exfiltration de donnees comme vecteurs de menaces principaux.

## Pages associees

- [Moteur de politiques](/fr/prx/security/policy-engine)
- [Appairage](/fr/prx/security/policy-engine#pairing)
- [Sandbox](#sandbox)
- [Gestion des secrets](#secrets)
- [Modele de menaces](#threat-model)

---

## Threat Model {#threat-model}

This page documents the PRX threat model -- the set of threats we envisagez, our security assumptions, and the mitigations in place.

### Threat Categories

#### 1. Prompt Injection

**Threat**: Adversarial content in user input or retrieved data manipulates l'agent into performing unintended actions.

**Mitigations**:
- Tool call approval workflow
- Policy engine restricts available actions
- Input assainissement for known injection patterns

#### 2. Tool Abuse

**Threat**: L'agent uses tools in unintended ways (e.g., reading sensitive files, making unauthorized network requests).

**Mitigations**:
- Sandbox isolation for execution d'outil
- Policy engine with deny-by-default rules
- Per-tool rate limiting
- Audit logging of all appels d'outils

#### 3. Data Exfiltration

**Threat**: Sensitive data depuis le local system est envoye a external services via LLM context or appels d'outils.

**Mitigations**:
- Network allowlisting in sandbox
- Content filtering for sensitive patterns (API keys, passwords)
- Policy rules restricting data flow

#### 4. Supply Chain

**Threat**: Malicious plugins or dependencies compromise l'agent.

**Mitigations**:
- WASM sandbox for plugins
- Plugin permission manifests
- Dependency auditing (cargo audit)

### Securite Assumptions

- L'hote operating system is trusted
- LLM fournisseurs handle API keys securely
- L'utilisateur est responsable de reviewing agent actions when approval est requis

### Reporting Vulnerabilities

Si vous discover a security vulnerability, please report it to `soc@sylvode.org`.

### Voir aussi Pages

- [Security Overview](/fr/prx/security/)
- [Moteur de politiques](/fr/prx/security/policy-engine)
- [Sandbox](#sandbox)

---

## Sandbox {#sandbox}

The PRX sandbox provides process et filesystem isolation for execution d'outil. When an agent calls a tool qui s'execute external commands, le sandbox garantit la commande s'execute dans a restricted environment.

### Backends de sandbox

PRX prend en charge multiple sandbox backends:

| Backend | Plateforme | Isolation Level | Surcharge |
|---------|----------|----------------|----------|
| **Docker** | Linux, macOS | Full container | High |
| **Bubblewrap** | Linux | Namespace + seccomp | Low |
| **Firejail** | Linux | Namespace + seccomp | Low |
| **Landlock** | Linux (5.13+) | Kernel LSM | Minimal |
| **Aucun** | All | Non isolation | Aucun |

### Configuration

```toml
[security.sandbox]
backend = "bubblewrap"

[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"

[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp"]
readonly_paths = ["/usr", "/lib"]
```

### Fonctionnement

1. Agent requests a appel d'outil (e.g., shell command execution)
2. Policy engine checks si le call is allowed
3. Sandbox enveloppe the execution in the configured backend
4. L'outil runs with restricted filesystem and acces reseau
5. Results sont captures and retournes to l'agent

### Voir aussi Pages

- [Security Overview](/fr/prx/security/)
- [Moteur de politiques](/fr/prx/security/policy-engine)
- [Session Worker](/fr/prx/agent/runtime#session-worker)

---

## Secrets Management {#secrets}

PRX fournit un stockage securise pour les donnees sensibles comme les cles API, les tokens et les identifiants. Secrets are encrypted at rest and accessed via un controlled API.

### Apercu

The secrets system:

- Encrypts secrets at rest using AES-256-GCM
- Derives encryption keys depuis un master password or system keyring
- Provides variable d'environnement injection for execution d'outil
- Supports secret rotation and expiration

### Storage

Secrets are stocke dans an encrypted file at `~/.local/share/prx/secrets.enc`. La cle de chiffrement est derivee de:

1. System keyring (preferred, when available)
2. Master password (interactive prompt)
3. Environment variable `PRX_MASTER_KEY` (for automation)

### Configuration

```toml
[security.secrets]
store_path = "~/.local/share/prx/secrets.enc"
key_derivation = "argon2id"
auto_rotate_days = 90
```

### CLI Commands

```bash
prx secret set OPENAI_API_KEY      # Set a secret (prompts for value)
prx secret get OPENAI_API_KEY      # Retrieve a secret
prx secret list                    # List secret names (not values)
prx secret delete OPENAI_API_KEY   # Delete a secret
prx secret rotate                  # Rotate the master key
```

### Voir aussi Pages

- [Security Overview](/fr/prx/security/)
- [Auth](/fr/prx/auth/)
