# Tensvode — واجهة الأوامر والخادم

## Local Chat & Serving (`tv`)

```bash
# Start an interactive chat session
tv chat --model <model-path>

# Start an OpenAI & Anthropic compatible local inference server (1M context baseline)
tv serve --model <model-path> --require-real-model --host 127.0.0.1 --port 8080

# Enable full-duplex real-time transports and SSD-KV paging
tv serve --model <tvqpack-path> --require-real-model --host 127.0.0.1 --port 18080 \
  --enable-ws --enable-quic --quic-port 18081 --enable-webtransport \
  --kv-cache-dir ./ssd_kv --kv-cache-max-mib 256
```

Supported endpoints include `/v1/chat/completions`, `/v1/messages`, `/v1/responses`, `/v1/decisions`, `/v1/forecasts`, `/v1/realtime` (WebSocket / `tv-tcp/v1` / QUIC / WebTransport), and `/v1/tensvode/{receipt,scheduler,adapter/*,compose/*}`.

## Post-Training (`tv-train`)

```bash
tv-train --help
# Subcommands: lora, qlora, sft, dpo, grpo, ppo, inkling2-pilot, ingest, export, verify, eval, capabilities
```

See the authoritative [CLI and Server documentation](https://github.com/sylvode/tensvode/blob/v0.6.5/docs/CLI_AND_SERVER.md) in `sylvode/tensvode` for full flag references.
