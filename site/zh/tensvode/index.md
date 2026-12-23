# Tensvode

在自有硬件上运行、定制并后训练语言模型的纯 Rust 引擎，默认支持 1M（1,048,576）上下文基线。

Tensvode 是由 [Sylvode](https://sylvode.org) 维护的开源推理、全双工实时服务、模型 DIY 与 GPU 后训练引擎，采用 Apache-2.0 协议发布。项目交付两个独立的 Rust 二进制文件 —— `tv` 与 `tv-train` —— 构建与运行均不依赖 Python，也无需预先安装厂商 GPU SDK。

## 核心能力

- **零 SDK 的 Apple Silicon 与 NVIDIA GPU 执行**：
  - **Apple Silicon（M2 – M5，Metal 2.4 – 4.0）**：支持 GPU 常驻推理、Metal 4 NAX 加速、融合 `Inkling-2` `TVQPACK v5` 的 Metal 批处理因果预填充与解码（0.6.6）、FlashAttention-2 预填充、Split-KV 解码、500 GB+ 稀疏模型的 NVMe 流式加载，以及原生 Metal `FP32` / `FP16` / `BF16` LoRA 与 4-bit `NF4` QLoRA 训练。
  - **NVIDIA CUDA（Volta V100 – Blackwell RTX 5090 / PRO 6000 与 H100）**：运行时动态加载 `libcuda.so`、`libnvrtc.so`、`libcublas.so` 与 `libnccl.so`，编译期无需安装 CUDA Toolkit。硬件实测支持 CUDA Graph 解码、cuBLAS Tensor Core 预填充、`FP16` / `Q4_0` / `Q4_0Dp4a` / `FP8` / `NVFP4`、Direct GGUF K-Quant、多卡张量并行（`TP=2/4/8`）以及原生 CUDA LoRA / 4-bit `NF4` QLoRA 训练。
- **1M 上下文基线（`TV_MAX_SEQ_LEN=1048576`）**：
  - 所有常驻 GPU 后端默认逻辑上下文为 `1,048,576` token，初始物理 KV 仅分配 `4,096` token 并按需动态扩容。
  - 支持 YaRN NTK-by-parts RoPE 缩放（`TV_ROPE_YARN=1`）、L1 显存/内存静态前缀缓存，以及 L2 租约感知的 NVMe SSD-KV 分页持久化（`--kv-cache-dir`、`--kv-cache-max-mib`，可通过 `TV_QWEN4_SSD_ENCRYPT=1` 开启 ChaCha20-Poly1305 加密）。
- **多协议全双工服务（`tv serve`）**：
  - 兼容 OpenAI `/v1/chat/completions`（支持严格 `json_schema` FSM 结构化输出、工具调用与 `enable_thinking`）、`/v1/completions`、`/v1/embeddings`、`/v1/responses`，以及 Anthropic `/v1/messages`。
  - 提供低延迟 Loop-1 决策头接口 `/v1/decisions` 与自适应候选预测接口 `/v1/forecasts`。
  - 支持全双工实时传输：WebSocket `/v1/realtime`、24 字节帧二进制 TCP（`tv-tcp/v1`）以及 UDP QUIC / WebTransport（`ALPN tv-rt/1`），具备打断回滚与非阻塞 `StateTick` 合并。
  - 支持 LoRA / 决策头适配器（`/v1/tensvode/adapter/*`）与声明式 `tv-compose/v1` 图覆盖（`/v1/tensvode/compose/*`）的零停机热切换与亚毫秒级回滚，并提供密码学模型身份凭据（`/v1/tensvode/receipt`）。
- **`TVQPACK v5` 与模型 DIY（`tv quant`、`tv compose`、`tv component`）**：
  - 支持独立 Merkle 校验的 `TVQPACK v5` 容器（`Group32Q4` / `Group32Q2` 每 32 分组对称 MoE 量化，内嵌 JEV 决策头与写回层，零父权重读取）、MoE 专家剪枝及无损逆向重建，以及声明式图覆盖组合。
- **GPU 原生后训练（`tv-train`）**：
  - 支持 HuggingFace SafeTensors 基座模型上的多层全 7 投影（`q/k/v/o/gate/up/down`）LoRA、4-bit 双重量化 NF4 QLoRA，以及 `sft`、`dpo`、`grpo`、`ppo`、`inkling2-pilot`、`ingest`、`export`、`verify` 与 `eval` 完整工作流。
- **PRX 集成**：既可独立运行，也可作为 [PRX](/zh/prx/) 的本地模型提供方（`--provider tensvode`），支持 J1 模型身份凭据校验与 `/v1/decisions` 联动。

## 硬件支持边界

经硬件实测可用于生产的 GPU 后端为 **Apple Silicon Metal** 与 **NVIDIA CUDA**（同时支持 **CPU** 执行）。

AMD ROCm（`backend-rocm`）、华为昇腾 CANN（`cann-core`）、Intel oneAPI Level Zero（`backend-intel`）以及 Vulkan / WebGPU（`backend-vulkan`、`backend-wgpu`）目前仅为编译期或契约骨架实现，不应视为生产级 GPU 推理后端。

## 相关资源

- 源码仓库：[github.com/sylvode/tensvode](https://github.com/sylvode/tensvode)
- 最新发布版本：[v0.6.5](https://github.com/sylvode/tensvode/releases/tag/v0.6.5)（`next` 分支为 `0.6.6`）
- 下一步：[安装指南](/zh/tensvode/installation) · [CLI 与服务端](/zh/tensvode/cli-and-server)
