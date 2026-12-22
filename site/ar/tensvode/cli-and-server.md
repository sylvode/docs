# Tensvode — واجهة الأوامر والخادم

## Local Chat & Serving (`tv`)

```bash
# Start an interactive chat session
tv chat --model <model-path>

# Start an OpenAI-compatible local inference server
tv serve --model <model-path> --bind 127.0.0.1:8080
```

## LoRA Post-Training (`tv-train`)

```bash
tv-train --help
```

See the authoritative [CLI and Server documentation](https://github.com/sylvode/tensvode/blob/v0.6.0/docs/CLI_AND_SERVER.md) in `sylvode/tensvode` for full flag references.
