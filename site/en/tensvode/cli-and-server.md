# Tensvode — CLI & Server

Reference for `tv` (local inference, multi-protocol server, model DIY, and benchmarks), the 1M-token context baseline, and `tv-train` post-training workflows.

## Local Chat & Inference (`tv`)

```bash
# Pull a model alias or HuggingFace repo into ~/.cache/tensvode/models/
tv pull inkling2-mini
tv list

# Interactive multi-turn terminal chat with KV prefix reuse
tv chat inkling2-mini
tv chat --model /path/to/model

# Single-turn inference with latency and throughput metrics
tv infer --model /path/to/model \
  --prompt "Write a concise Rust function to reverse a string." \
  --max-tokens 128
```

### `tv` Subcommands

| Command | Description |
| :--- | :--- |
| `tv pull <alias\|org/repo[:quant]>` | Resumable download into `$TV_MODELS_DIR` (`~/.cache/tensvode/models/`). |
| `tv list` / `tv rm <name>` | List or remove locally cached models. |
| `tv chat` | Interactive multi-turn chat (`--model`, `--max-tokens`, `--effort`, `--think-budget`). |
| `tv infer` | Single-turn inference with TTFT, ITL, and decode tok/s metrics. |
| `tv serve` | Multi-protocol HTTP/SSE, WebSocket, `tv-tcp/v1`, QUIC, and WebTransport server. |
| `tv quant` | Unified quantization, single-expert editing, and standalone `TVQPACK v5` packaging (`inspect`, `decompose`, `build`, `verify`, `edit`, `materialize`, `rollback`). |
| `tv compose` | Declarative `tv-compose/v1` graph overlays (`inspect`, `validate`, `diff`, `compile`, `compare`, `verify`, `adapt`). |
| `tv component` | MoE expert pruning and lossless inverse-delta reconstruction (`profile`, `select`, `extract`, `reconstruct`). |
| `tv bench` | Verification and performance harnesses (`smoke`, `p1p6`, `math <plan\|verify\|report>`, `tune`, `realtime`, `prefill`, `kv`). |
| `tv inspect` | Probe detected CPU SIMD, Metal, and CUDA runtime capabilities. |
| `tv classify` / `tv redact` / `tv embed` / `tv rerank` | Direct task-specific inference helpers. |

## Multi-Protocol Server (`tv serve`)

```bash
# Start an OpenAI & Anthropic compatible server on 127.0.0.1:8080
tv serve --model /path/to/model \
  --require-real-model \
  --host 127.0.0.1 --port 8080

# Enable full-duplex real-time transports (WebSocket, tv-tcp/v1, QUIC, WebTransport)
# and lease-aware SSD-KV paging for a standalone fused TVQPACK v5 package
tv serve --model /path/to/inkling2-tvqpack \
  --require-real-model \
  --host 127.0.0.1 --port 18080 \
  --enable-ws --enable-quic --quic-port 18081 --enable-webtransport \
  --kv-cache-dir ./ssd_kv --kv-cache-max-mib 256
```

`tv serve` defaults to port `8080`. When connecting from [PRX](/en/prx/), run `tv serve --port 18080` (PRX's default `tensvode` provider endpoint is `http://127.0.0.1:18080/v1`) or set `PRX_TENSVODE_BASE_URL`.

### HTTP & Real-Time Endpoints

| Endpoint / Transport | Description |
| :--- | :--- |
| `GET /health` | Non-blocking liveness and readiness status including `backend`, `causal_decode_device`, `quant_codec`, `jev_head_source`, `writeback_enabled`, `ssd_kv`, `active_realtime_sessions`, and cryptographic `receipt`. |
| `GET /v1/models` | OpenAI model listing with `context_length` and `tensvode_receipt`. |
| `POST /v1/chat/completions` | OpenAI Chat Completions (JSON and SSE streaming, `tools`/`tool_choice`, `enable_thinking`, and strict token-level FSM `response_format: json_schema`). |
| `POST /v1/messages` | Anthropic Messages API (`anthropic-version`) with JSON and SSE streaming. |
| `POST /v1/responses` | OpenAI Responses API endpoint. |
| `POST /v1/completions` | Legacy text completions endpoint. |
| `POST /v1/embeddings` | Dense embeddings (fails closed with HTTP `501` on backends without native embeddings). |
| `POST /v1/decisions` | Bounded low-latency Loop-1 decision head (`tv-compose-jev-v2`). Standalone fused `TVQPACK v5` packages auto-mount their embedded head and writeback; otherwise pass `--jev-head <dir>` (unmounted servers fail closed with `501`). |
| `POST /v1/forecasts` | Open next-step adaptive candidate forecasting (`tv-jev-forecast/v3`) with `predict_only`, `shadow`, `adaptive`, and `adaptive_writeback` modes. |
| `GET /v1/realtime` | WebSocket full-duplex real-time session (`--enable-ws`) with `session.update` and `conversation.item.truncate` barge-in rollback. |
| `tv-tcp/v1` | Native 24-byte framed binary TCP transport on the HTTP port supporting persistent 1M KV slots, `StateTick` coalescing, and `ControlInterrupt` barge-in. |
| QUIC / WebTransport | UDP QUIC (`--enable-quic`, `ALPN tv-rt/1`, RFC 9221 unreliable datagrams) and HTTP/3 WebTransport (`/v1/realtime/wt`, `--enable-webtransport`). |
| `GET /v1/tensvode/receipt` | Cryptographic identity receipt (`base_sha256`, `adapter_sha256`, `tokenizer_sha256`, `template_sha256`, `run_id`, sorted shards). |
| `GET /v1/tensvode/scheduler` | Live batch coalescing and weight-read savings telemetry. |
| `/v1/tensvode/adapter/{status,stage,activate,rollback}` | Zero-downtime hot-swap and sub-millisecond rollback for verified LoRA (`tv-lora-v1`, `tv-lora-v2`) and head (`tv-head-v1`) adapters. |
| `/v1/tensvode/compose/{status,stage,activate,rollback}` | Zero-downtime hot-swap and rollback for declarative `tv-compose/v1` graph overlays sharing the base engine. |

Request safeguards fail closed: oversized HTTP bodies return `413 Payload Too Large` (`4 MiB` default, configurable via `TV_SERVE_MAX_HTTP_BODY_BYTES`), context overflows return `400 context_length_exceeded`, and realtime sessions beyond `--max-realtime-sessions` return `75 SessionCapacityExceeded`.

## 1M Context Baseline, SSD-KV & Key Environment Variables

All resident GPU backends default to a **1M-token (`1,048,576`) logical context** while starting with a `4,096`-token physical KV cache that grows on demand.

| Variable | Default | Purpose |
| :--- | :---: | :--- |
| `TV_MAX_SEQ_LEN` | `1048576` | Logical 1M context baseline for dense HF/GGUF resident GPU backends (also `TV_QWEN4_MAX_SEQ_LEN`, `TV_INKLING2_MAX_SEQ_LEN`). |
| `TV_ROPE_YARN` | `0` | Set to `1` to enable YaRN NTK-by-parts RoPE scaling up to 1M tokens. |
| `TV_CUDA_QUANT` | `fp16` | CUDA resident weight precision: `fp16`, `q4_0`, `q4_0_dp4a`, `fp8`, or `nvfp4`. |
| `TV_CUDA_TP` | `1` | Multi-GPU CUDA Tensor Parallelism degree (`1`, `2`, `4`, or `8`). |
| `TV_METAL_QUANT` | `fp16` | Metal dense resident quantization (`fp16` or `q4`). |
| `TV_METAL4_NAX` | `auto` | Metal 4 NAX acceleration on Apple10+ GPUs (`0` disables). |
| `TV_QWEN4_SSD_CACHE_DIR` | unset | Cross-restart NVMe SSD prefix KV persistence directory (`TV_QWEN4_SSD_ENCRYPT=1` enables ChaCha20-Poly1305 AEAD). |
| `TV_INKLING2_PREFIX_CACHE_MAX_MIB` | `2048` | L1 static-prefix in-memory cache budget (0.6.6) coordinated with L2 `--kv-cache-dir` SSD-KV paging. |
| `TV_REQUIRE_REAL_MODEL` | `0` | Refuse startup if `--model` is omitted (equivalent to `--require-real-model`). |
| `TV_REQUIRE_RELEASE_APPROVAL` | `0` | Require signed approval manifests for adapter and compose staging endpoints. |

## Post-Training CLI (`tv-train`)

`tv-train` runs natively on Apple Silicon Metal (`--backend metal`), NVIDIA CUDA (`--backend cuda`), or CPU (`--backend cpu`) over HuggingFace SafeTensors base models (direct training on quantized `.gguf` weights is rejected fail-closed).

```bash
# 4-bit double-quantized NF4 QLoRA across all layers and 7 projections
tv-train qlora --strict --backend cuda \
  --model /path/to/hf-model \
  --dataset /path/to/train.jsonl \
  --layers all --targets all --rank 8 --steps 20 --lr 5e-4 \
  --save-ckpt ./run.ckpt --out ./adapter_nf4

# Export and strictly verify before serving
tv-train export --strict --candidate ./run.ckpt --model /path/to/hf-model --out ./release_adapter
tv-train verify --strict --model /path/to/hf-model --adapter ./release_adapter

# Serve the trained adapter
tv serve --model /path/to/hf-model --adapter ./release_adapter --host 127.0.0.1 --port 18080
```

### `tv-train` Subcommands

| Subcommand | Description |
| :--- | :--- |
| `tv-train lora` | Multi-layer, all-7-projection (`q/k/v/o/gate/up/down`) `FP32` / `FP16` / `BF16` LoRA with `--grad-checkpoint` and deterministic checkpoint resume. |
| `tv-train qlora` | 4-bit double-quantized NF4 QLoRA (`block_size=32`, 7.53× base compression) with FP32 adapters and AdamW states. |
| `tv-train sft` | Supervised fine-tuning with assistant-only loss masking, exporting `tv-lora-v2` or `tv-head-v1`. |
| `tv-train dpo` | Direct Preference Optimization with reference-model KL margin. |
| `tv-train grpo` / `tv-train ppo` | Group-relative and PPO reinforcement post-training with verified reward-evidence checks and checkpoint lineage binding. |
| `tv-train inkling2-pilot` | End-to-end single-backbone `Inkling-2 + JEV` fusion pipeline (SFT / writeback / GRPO / DPO / per-group-32 STE QAT into standalone `TVQPACK v5` `Group32Q4`) and independent reload verification (`--verify-tvqpack`). |
| `tv-train ingest` | Validate JSONL dataset schema, duplicate IDs, cross-split group leakage, and SHA-256 manifests (`--training-only`). |
| `tv-train export` | Package a signed, base-bound release artifact (`tv-lora-v2` or `tv-head-v1`) with `tv-candidate-manifest.json`. |
| `tv-train verify` | Independent-process digest, schema, and numerical reload verification (`--strict`). |
| `tv-train eval` | Held-out generation or classification evaluation (loss, perplexity, exact match, paired comparison). |
| `tv-train capabilities --json` | Emit the machine-readable capability and verification-tier manifest. |

See the authoritative [CLI and Server documentation](https://github.com/sylvode/tensvode/blob/v0.6.5/docs/CLI_AND_SERVER.md) in `sylvode/tensvode` for complete flag listings.
