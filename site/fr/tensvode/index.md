# Tensvode

Executez et ajustez des modeles de langage sur votre materiel.

Tensvode is an open-source Rust inference and post-training engine maintained by [Sylvode](https://sylvode.org) under the Apache-2.0 license.

## Key Capabilities

- **`tv` CLI & Server**: Local chat, 1M-token context baseline (`TV_MAX_SEQ_LEN=1048576`), OpenAI/Anthropic HTTP serving, `/v1/decisions`, `/v1/forecasts`, `/v1/realtime` (WebSocket / `tv-tcp/v1` / QUIC / WebTransport), SSD-KV paging (`--kv-cache-dir`), live adapter/compose hot-swap, and `TVQPACK v5` quantization.
- **`tv-train`**: GPU-native LoRA, 4-bit NF4 QLoRA, `sft`, `dpo`, `grpo`, `ppo`, `inkling2-pilot`, `ingest`, `export`, `verify`, and `eval` workflows on Apple Silicon Metal and NVIDIA CUDA.
- **PRX Integration**: Run Tensvode independently or connect it as a local model provider for [PRX](/fr/prx/).

## Resources

- Source repository: [github.com/sylvode/tensvode](https://github.com/sylvode/tensvode)
- Latest release: [v0.6.5](https://github.com/sylvode/tensvode/releases/tag/v0.6.5)
- Next steps: [Installation](/fr/tensvode/installation) · [CLI et serveur](/fr/tensvode/cli-and-server)
