---
title: Troubleshooting
description: Common issues and solutions for PRX, including diagnostics tools and FAQ.
---
# Troubleshooting

This section covers common issues encountered when running PRX and how to resolve them.

## Quick Diagnostics

Run the built-in doctor command for a comprehensive health check:

```bash
prx doctor
```

This checks:

- Configuration file validity
- Provider connectivity and authentication
- System dependencies
- Disk space and permissions
- Active daemon status

## Common Issues

### Daemon won't start

**Symptoms**: `prx daemon` exits immediately or fails to bind.

**Solutions**:
- Check if another instance is running: `prx daemon status`
- Verify the port is available: `ss -tlnp | grep 3120`
- Check logs: `prx daemon logs`
- Validate config: `prx config check`

### Provider authentication fails

**Symptoms**: "Unauthorized" or "Invalid API key" errors.

**Solutions**:
- Verify your API key: `prx auth status`
- Re-authenticate: `prx auth login <provider>`
- Check environment variables: `env | grep API_KEY`

### High memory usage

**Symptoms**: PRX process consuming excessive memory.

**Solutions**:
- Reduce concurrent sessions: set `[agent.limits] max_concurrent_sessions`
- Enable memory hygiene: `prx memory compact`
- Check for long-running sessions: `prx session list`

### Tool execution hangs

**Symptoms**: Agent appears stuck during tool execution.

**Solutions**:
- Check sandbox configuration
- Verify tool dependencies are installed
- Set a timeout: `[agent] session_timeout_secs = 300`
- Cancel the session: `prx session cancel <id>`

## Getting Help

- Check the [Diagnostics](#diagnostics) page for detailed diagnostic procedures
- Open an issue on GitHub: `https://github.com/sylvode/prx/issues`
- Join the community Discord for real-time help

## Related Pages

- [Diagnostics](#diagnostics)

---

## Diagnostics {#diagnostics}

This page covers advanced diagnostic procedures for investigating PRX issues that are not resolved by the basic troubleshooting steps.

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
- Configured providers and their status
- Memory backend type and size
- Plugin count and status

### Log Analysis

PRX logs are structured JSON (when `log_format = "json"`). Key fields to look for:

| Field | Description |
|-------|-------------|
| `level` | Log level (debug, info, warn, error) |
| `target` | Rust module path |
| `session_id` | Associated session ID |
| `provider` | LLM provider involved |
| `duration_ms` | Operation duration |
| `error` | Error details (if applicable) |

### Network Diagnostics

Test provider connectivity:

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

### Related Pages

- [Troubleshooting Overview](/en/prx/troubleshooting/)
- [Observability](/en/prx/observability/)
- [Prometheus Metrics](/en/prx/observability/#prometheus)
