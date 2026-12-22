---
title: Security
description: Overview of the PRX security model covering policy engine, sandbox, secrets management, and threat model.
---
# Security

Security is a foundational concern in PRX. As an autonomous agent framework, PRX must carefully control what actions agents can take, what data they can access, and how they interact with external systems.

## Security Layers

PRX implements defense in depth through multiple security layers:

| Layer | Component | Purpose |
|-------|-----------|---------|
| Policy | [Policy Engine](/en/prx/security/policy-engine) | Declarative rules for tool access and data flow |
| Isolation | [Sandbox](#sandbox) | Process/container isolation for tool execution |
| Authentication | [Pairing](/en/prx/security/policy-engine#pairing) | Device pairing and identity verification |
| Secrets | [Secrets Management](#secrets) | Secure storage for API keys and credentials |

## Configuration

```toml
[security]
sandbox_backend = "bubblewrap"  # "docker" | "firejail" | "bubblewrap" | "landlock" | "none"
require_tool_approval = true
max_tool_calls_per_turn = 10

[security.policy]
default_action = "deny"
```

## Threat Model

PRX's [threat model](#threat-model) considers adversarial inputs, prompt injection, tool abuse, and data exfiltration as primary threat vectors.

## Related Pages

- [Policy Engine](/en/prx/security/policy-engine)
- [Pairing](/en/prx/security/policy-engine#pairing)
- [Sandbox](#sandbox)
- [Secrets Management](#secrets)
- [Threat Model](#threat-model)

---

## Threat Model

This page documents the PRX threat model -- the set of threats we consider, our security assumptions, and the mitigations in place.

### Threat Categories

#### 1. Prompt Injection

**Threat**: Adversarial content in user input or retrieved data manipulates the agent into performing unintended actions.

**Mitigations**:
- Tool call approval workflow
- Policy engine restricts available actions
- Input sanitization for known injection patterns

#### 2. Tool Abuse

**Threat**: The agent uses tools in unintended ways (e.g., reading sensitive files, making unauthorized network requests).

**Mitigations**:
- Sandbox isolation for tool execution
- Policy engine with deny-by-default rules
- Per-tool rate limiting
- Audit logging of all tool calls

#### 3. Data Exfiltration

**Threat**: Sensitive data from the local system is sent to external services via LLM context or tool calls.

**Mitigations**:
- Network allowlisting in sandbox
- Content filtering for sensitive patterns (API keys, passwords)
- Policy rules restricting data flow

#### 4. Supply Chain

**Threat**: Malicious plugins or dependencies compromise the agent.

**Mitigations**:
- WASM sandbox for plugins
- Plugin permission manifests
- Dependency auditing (cargo audit)

### Security Assumptions

- The host operating system is trusted
- LLM providers handle API keys securely
- The user is responsible for reviewing agent actions when approval is required

### Reporting Vulnerabilities

If you discover a security vulnerability, please report it to `soc@sylvode.org`.

### Related Pages

- [Security Overview](/en/prx/security/)
- [Policy Engine](/en/prx/security/policy-engine)
- [Sandbox](#sandbox)

---

## Sandbox {#sandbox}

The PRX sandbox provides process and filesystem isolation for tool execution. When an agent calls a tool that runs external commands, the sandbox ensures the command runs in a restricted environment.

### Sandbox Backends

PRX supports multiple sandbox backends:

| Backend | Platform | Isolation Level | Overhead |
|---------|----------|----------------|----------|
| **Docker** | Linux, macOS | Full container | High |
| **Bubblewrap** | Linux | Namespace + seccomp | Low |
| **Firejail** | Linux | Namespace + seccomp | Low |
| **Landlock** | Linux (5.13+) | Kernel LSM | Minimal |
| **None** | All | No isolation | None |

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

### How It Works

1. Agent requests a tool call (e.g., shell command execution)
2. Policy engine checks if the call is allowed
3. Sandbox wraps the execution in the configured backend
4. The tool runs with restricted filesystem and network access
5. Results are captured and returned to the agent

### Related Pages

- [Security Overview](/en/prx/security/)
- [Policy Engine](/en/prx/security/policy-engine)
- [Session Worker](/en/prx/agent/runtime#session-worker)

---

## Secrets Management {#secrets}

PRX provides secure storage for sensitive data like API keys, tokens, and credentials. Secrets are encrypted at rest and accessed through a controlled API.

### Overview

The secrets system:

- Encrypts secrets at rest using AES-256-GCM
- Derives encryption keys from a master password or system keyring
- Provides environment variable injection for tool execution
- Supports secret rotation and expiration

### Storage

Secrets are stored in an encrypted file at `~/.local/share/prx/secrets.enc`. The encryption key is derived from:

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

### Related Pages

- [Security Overview](/en/prx/security/)
- [Auth](/en/prx/auth/)
