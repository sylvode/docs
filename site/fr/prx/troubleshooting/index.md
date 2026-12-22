---
title: Depannage
description: Problemes courants et solutions pour PRX, incluant les outils de diagnostic et la FAQ.
---
# Depannage

Cette section couvre les problemes courants rencontres lors de l'execution de PRX et comment les resoudre.

## Diagnostics rapides

Lancez la commande doctor integree pour une verification de sante complete :

```bash
prx doctor
```

Cela verifie :

- La validite du fichier de configuration
- La connectivite et l'authentification des fournisseurs
- Les dependances systeme
- L'espace disque et les permissions
- Le statut du daemon actif

## Problemes courants

### Le daemon ne demarre pas

**Symptomes** : `prx daemon` quitte immediatement ou echoue a binder le port.

**Solutions** :
- Verifiez si une autre instance est en cours d'execution : `prx daemon status`
- Verifiez que le port est disponible : `ss -tlnp | grep 3120`
- Consultez les journaux : `prx daemon logs`
- Validez la configuration : `prx config check`

### Echec d'authentification du fournisseur

**Symptomes** : Erreurs "Unauthorized" ou "Invalid API key".

**Solutions** :
- Verifiez votre cle API : `prx auth status`
- Reauthentifiez-vous : `prx auth login <fournisseur>`
- Verifiez les variables d'environnement : `env | grep API_KEY`

### Utilisation excessive de memoire

**Symptomes** : Le processus PRX consomme une memoire excessive.

**Solutions** :
- Reduisez les sessions simultanees : definissez `[agent.limits] max_concurrent_sessions`
- Activez l'hygiene de la memoire : `prx memory compact`
- Verifiez les sessions longues : `prx session list`

### L'execution d'un outil se bloque

**Symptomes** : L'agent semble bloque pendant l'execution d'un outil.

**Solutions** :
- Verifiez la configuration du sandbox
- Verifiez que les dependances de l'outil sont installees
- Definissez un timeout : `[agent] session_timeout_secs = 300`
- Annulez la session : `prx session cancel <id>`

## Obtenir de l'aide

- Consultez la page [Diagnostics](#diagnostics) pour des procedures de diagnostic detaillees
- Ouvrez une issue sur GitHub : `https://github.com/sylvode/prx/issues`
- Rejoignez le Discord de la communaute pour une aide en temps reel

## Pages associees

- [Diagnostics](#diagnostics)

---

## Diagnostics {#diagnostics}

This page covers advanced diagnostic procedures for investigating PRX issues that are pas resolved par le basic troubleshooting steps.

### Diagnostic Commands

#### prx doctor

The comprehensive health check:

```bash
prx doctor
```

Output includes:
- Configuration validation results
- Provider connectivity tests
- System dependency checks
- Resource usage summary

#### prx debug

Enable debug-level logging for detailed operation traces:

```bash
PRX_LOG=debug prx daemon
```

Or set in config:

```toml
[observability]
log_level = "debug"
```

#### prx info

Display system information:

```bash
prx info
```

Shows:
- PRX version and build info
- OS and architecture
- Configured fournisseurs and their status
- Memory backend type and size
- Plugin count and status

### Log Analysis

PRX logs are structured JSON (when `log_format = "json"`). Key fields to look for:

| Champ | Description |
|-------|-------------|
| `level` | Log level (debug, info, warn, error) |
| `target` | Rust module path |
| `session_id` | Associated session ID |
| `fournisseur` | LLM fournisseur involved |
| `duration_ms` | Operation duration |
| `error` | Error details (if applicable) |

### Network Diagnostics

Test fournisseur connectivity:

```bash
# Test Anthropic API
prx provider test anthropic

# Test all configured providers
prx provider test --all

# Check network from sandbox
prx sandbox test-network
```

### Performance Profiling

Enable the metrics endpoint and use Prometheus/Grafana for performance analysis:

```toml
[observability.metrics]
enabled = true
bind = "127.0.0.1:9090"
```

Key metrics to monitor:
- `prx_llm_request_duration_seconds` -- LLM latency
- `prx_sessions_active` -- concurrent sessions
- `prx_memory_usage_bytes` -- memory consumption

### Voir aussi Pages

- [Troubleshooting Overview](/fr/prx/troubleshooting/)
- [Observability](/fr/prx/observability/)
- [Prometheus Metrics](/fr/prx/observability/#prometheus)
