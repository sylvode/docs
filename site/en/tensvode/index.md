# Tensvode

Run, customize, and post-train language models on your own hardware with a pure-Rust engine and a 1M-token context baseline by default.

Tensvode is an open-source inference, full-duplex real-time serving, model DIY, and GPU post-training engine maintained by [Sylvode](https://sylvode.org) under the Apache-2.0 license. It ships as two self-contained Rust binaries — `tv` and `tv-train` — with no Python runtime and no vendor GPU SDK required at build time.

## Core Capabilities

- **Zero-SDK Apple Silicon & NVIDIA GPU Execution**:
  - **Apple Silicon (M2 – M5, Metal 2.4 – 4.0)**: GPU-resident inference with Metal 4 NAX acceleration, batched causal prefill and decode for fused `Inkling-2` `TVQPACK v5` (0.6.6), FlashAttention-2 prefill, Split-KV decode, NVMe streaming for 500 GB+ sparse models, and native Metal `FP32` / `FP16` / `BF16` LoRA and 4-bit `NF4` QLoRA training.
  - **NVIDIA CUDA (Volta V100 – Blackwell RTX 5090 / PRO 6000 & H100)**: Dynamically loads `libcuda.so`, `libnvrtc.so`, `libcublas.so`, and `libnccl.so` at runtime without installing the CUDA toolkit at build time. Supports CUDA Graph decode, cuBLAS Tensor Core prefill, `FP16` / `Q4_0` / `Q4_0Dp4a` / `FP8` / `NVFP4`, Direct GGUF K-Quant, multi-GPU Tensor Parallelism (`TP=2/4/8`), and native CUDA LoRA / 4-bit `NF4` QLoRA training.
- **1M-Token Context Baseline (`TV_MAX_SEQ_LEN=1048576`)**:
  - Resident GPU backends default to a `1,048,576`-token logical context while starting with a `4,096`-token physical KV allocation that grows dynamically on demand.
  - Includes YaRN NTK-by-parts RoPE scaling (`TV_ROPE_YARN=1`), L1 GPU/RAM static-prefix caching, and L2 lease-aware NVMe SSD-KV paging (`--kv-cache-dir`, `--kv-cache-max-mib`, optional ChaCha20-Poly1305 encryption via `TV_QWEN4_SSD_ENCRYPT=1`).
- **Multi-Protocol & Full-Duplex Serving (`tv serve`)**:
  - OpenAI-compatible `/v1/chat/completions` (with strict `json_schema` FSM structured outputs, tool calling, and `enable_thinking`), `/v1/completions`, `/v1/embeddings`, `/v1/responses`, and Anthropic-compatible `/v1/messages`.
  - Low-latency Loop-1 decision head (`/v1/decisions`) and adaptive candidate forecasting (`/v1/forecasts`).
  - Full-duplex real-time transports: WebSocket `/v1/realtime`, native 24-byte framed binary TCP (`tv-tcp/v1`), and UDP QUIC / WebTransport (`ALPN tv-rt/1`) with barge-in truncation and non-blocking `StateTick` coalescing.
  - Zero-downtime live hot-swap and rollback for LoRA/head adapters (`/v1/tensvode/adapter/*`) and declarative `tv-compose/v1` graph overlays (`/v1/tensvode/compose/*`), backed by cryptographic model receipts (`/v1/tensvode/receipt`).
- **`TVQPACK v5` & Model DIY (`tv quant`, `tv compose`, `tv component`)**:
  - Standalone Merkle-verified `TVQPACK v5` containers (`Group32Q4` / `Group32Q2` symmetric per-group-32 MoE slabs with embedded JEV decision head and writeback, zero parent reads), MoE expert pruning with bit-exact reverse-patch reconstruction, and declarative graph overlays.
- **GPU-Native Post-Training (`tv-train`)**:
  - Multi-layer, all-7-projection (`q/k/v/o/gate/up/down`) LoRA and 4-bit double-quantized NF4 QLoRA, plus `sft`, `dpo`, `grpo`, `ppo`, `inkling2-pilot`, `ingest`, `export`, `verify`, and `eval` workflows on HuggingFace SafeTensors base models.
- **PRX Integration**: Run Tensvode standalone or connect it as a local model provider (`--provider tensvode`) for [PRX](/en/prx/), including J1 model-identity receipt checks and `/v1/decisions` integration.

## Hardware Support Boundaries

Production hardware-verified GPU execution covers **Apple Silicon Metal** and **NVIDIA CUDA**, alongside **CPU** execution.

Experimental compile/dynamic-load skeletons exist for AMD ROCm (`backend-rocm`), Huawei Ascend CANN (`cann-core`), Intel oneAPI Level Zero (`backend-intel`), and Vulkan / WebGPU (`backend-vulkan`, `backend-wgpu`), and should not be treated as production GPU serving backends.

## Resources

- Source repository: [github.com/sylvode/tensvode](https://github.com/sylvode/tensvode)
- Latest release: [v0.6.5](https://github.com/sylvode/tensvode/releases/tag/v0.6.5) (`next` tracks `0.6.6`)
- Next steps: [Installation](/en/tensvode/installation) · [CLI & Server](/en/tensvode/cli-and-server)
