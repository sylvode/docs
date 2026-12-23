# Tensvode — CLI 与服务端

本页涵盖 `tv` 本地推理与多协议服务端、1M 上下文基线配置、关键环境变量以及 `tv-train` 后训练子命令。

## 本地对话与推理（`tv`）

```bash
# 拉取模型别名或 HuggingFace 仓库到 ~/.cache/tensvode/models/
tv pull inkling2-mini
tv list

# 启动带 KV 前缀复用的多轮终端对话
tv chat inkling2-mini
tv chat --model /path/to/model

# 单轮推理并输出 TTFT、ITL 与吞吐指标
tv infer --model /path/to/model \
  --prompt "Write a concise Rust function to reverse a string." \
  --max-tokens 128
```

### `tv` 子命令一览

| 命令 | 说明 |
| :--- | :--- |
| `tv pull <alias\|org/repo[:quant]>` | 断点续传下载模型到 `$TV_MODELS_DIR`（默认 `~/.cache/tensvode/models/`）。 |
| `tv list` / `tv rm <name>` | 列出或删除本地已缓存模型。 |
| `tv chat` | 多轮交互对话（支持 `--model`、`--max-tokens`、`--effort`、`--think-budget`）。 |
| `tv infer` | 单轮本地推理并输出 TTFT、ITL 与解码吞吐。 |
| `tv serve` | 多协议 HTTP/SSE、WebSocket、`tv-tcp/v1`、QUIC 与 WebTransport 推理服务器。 |
| `tv quant` | 统一量化、单专家事务编辑与独立 `TVQPACK v5` 打包（`inspect`、`decompose`、`build`、`verify`、`edit`、`materialize`、`rollback`）。 |
| `tv compose` | 声明式 `tv-compose/v1` 图覆盖编排（`inspect`、`validate`、`diff`、`compile`、`compare`、`verify`、`adapt`）。 |
| `tv component` | MoE 专家物理剪枝与无损逆向重建（`profile`、`select`、`extract`、`reconstruct`）。 |
| `tv bench` | 验证与性能基准套件（`smoke`、`p1p6`、`math <plan\|verify\|report>`、`tune`、`realtime`、`prefill`、`kv`）。 |
| `tv inspect` | 探测 CPU SIMD、Metal 与 CUDA 运行时硬件能力。 |
| `tv classify` / `tv redact` / `tv embed` / `tv rerank` | 分类、脱敏、向量嵌入与相关性重排工具。 |

## 多协议服务端（`tv serve`）

```bash
# 启动兼容 OpenAI 与 Anthropic 的本地推理服务器（监听 127.0.0.1:8080）
tv serve --model /path/to/model \
  --require-real-model \
  --host 127.0.0.1 --port 8080

# 启用全双工实时传输（WebSocket、tv-tcp/v1、QUIC、WebTransport）
# 并为融合 TVQPACK v5 包挂载租约感知的 SSD-KV 分页缓存
tv serve --model /path/to/inkling2-tvqpack \
  --require-real-model \
  --host 127.0.0.1 --port 18080 \
  --enable-ws --enable-quic --quic-port 18081 --enable-webtransport \
  --kv-cache-dir ./ssd_kv --kv-cache-max-mib 256
```

`tv serve` 默认端口为 `8080`。与 [PRX](/zh/prx/) 联调时，建议使用 `--port 18080`（PRX 内置 `tensvode` 提供方默认地址为 `http://127.0.0.1:18080/v1`），或通过 `PRX_TENSVODE_BASE_URL` 指定端口。

### HTTP 与实时协议端点

| 端点 / 传输 | 说明 |
| :--- | :--- |
| `GET /health` | 非阻塞健康与就绪检查，返回 `backend`、`causal_decode_device`、`quant_codec`、`jev_head_source`、`writeback_enabled`、`ssd_kv`、`active_realtime_sessions` 与密码学 `receipt`。 |
| `GET /v1/models` | OpenAI 格式模型列表，包含 `context_length` 与 `tensvode_receipt`。 |
| `POST /v1/chat/completions` | OpenAI 对话补全接口，支持 JSON 与 SSE 流式输出、`tools`/`tool_choice`、`enable_thinking` 及 token 级 FSM 严格 `response_format: json_schema`。 |
| `POST /v1/messages` | Anthropic Messages API（`anthropic-version`），支持同步 JSON 与 SSE 流式输出。 |
| `POST /v1/responses` | OpenAI Responses API 端点。 |
| `POST /v1/completions` | 兼容旧版文本补全接口。 |
| `POST /v1/embeddings` | 稠密向量嵌入接口（不支持原生嵌入的后端会严格返回 HTTP `501`）。 |
| `POST /v1/decisions` | 低延迟 Loop-1 决策头评估（`tv-compose-jev-v2`）。融合 `TVQPACK v5` 包会自动挂载内嵌决策头与写回层；其余模型需显式传入 `--jev-head <dir>`（未挂载时严格返回 `501`）。 |
| `POST /v1/forecasts` | 开放式下一步自适应候选预测（`tv-jev-forecast/v3`），支持 `predict_only`、`shadow`、`adaptive` 与 `adaptive_writeback` 模式。 |
| `GET /v1/realtime` | WebSocket 全双工实时会话（`--enable-ws`），支持 `session.update` 与 `conversation.item.truncate` 打断回滚。 |
| `tv-tcp/v1` | 与 HTTP 共用端口的 24 字节帧二进制 TCP 协议，支持持久 1M KV 槽位、`StateTick` 合并与 `ControlInterrupt` 实时打断。 |
| QUIC / WebTransport | UDP QUIC（`--enable-quic`，`ALPN tv-rt/1`，RFC 9221 不可靠数据报）与 HTTP/3 WebTransport（`/v1/realtime/wt`，`--enable-webtransport`）。 |
| `GET /v1/tensvode/receipt` | 返回密码学模型身份凭据（`base_sha256`、`adapter_sha256`、`tokenizer_sha256`、`template_sha256`、`run_id` 与排序后的分片清单）。 |
| `GET /v1/tensvode/scheduler` | 实时批处理调度与权重读取节省遥测。 |
| `/v1/tensvode/adapter/{status,stage,activate,rollback}` | 已校验 LoRA（`tv-lora-v1`、`tv-lora-v2`）与决策头（`tv-head-v1`）适配器的零停机热切换与亚毫秒回滚。 |
| `/v1/tensvode/compose/{status,stage,activate,rollback}` | 共享基座引擎的 `tv-compose/v1` 声明式图覆盖热切换与回滚。 |

服务端防护遵循 fail-closed 原则：超长请求体立即返回 `413 Payload Too Large`（默认上限 `4 MiB`，可通过 `TV_SERVE_MAX_HTTP_BODY_BYTES` 调整）；上下文溢出返回 `400 context_length_exceeded`；超出 `--max-realtime-sessions` 上限时返回 `75 SessionCapacityExceeded`。

## 1M 上下文基线、SSD-KV 与核心环境变量

所有常驻 GPU 后端默认逻辑上下文均为 **1M token（`1,048,576`）**，物理 KV 从 `4,096` token 起步并按需动态扩容。

| 环境变量 | 默认值 | 说明 |
| :--- | :---: | :--- |
| `TV_MAX_SEQ_LEN` | `1048576` | 稠密 HF/GGUF 常驻 GPU 后端的 1M 逻辑上下文基线（对应还有 `TV_QWEN4_MAX_SEQ_LEN`、`TV_INKLING2_MAX_SEQ_LEN`）。 |
| `TV_ROPE_YARN` | `0` | 设为 `1` 开启 YaRN NTK-by-parts RoPE 缩放，将稠密模型平滑扩展至 1M 上下文。 |
| `TV_CUDA_QUANT` | `fp16` | CUDA 常驻权重精度：`fp16`、`q4_0`、`q4_0_dp4a`、`fp8` 或 `nvfp4`。 |
| `TV_CUDA_TP` | `1` | 多卡 CUDA 张量并行度（`1`、`2`、`4` 或 `8`）。 |
| `TV_METAL_QUANT` | `fp16` | Metal 稠密常驻模型权重精度（`fp16` 或 `q4`）。 |
| `TV_METAL4_NAX` | `auto` | Apple10+ GPU 上的 Metal 4 NAX 硬件加速开关（设为 `0` 可关闭）。 |
| `TV_QWEN4_SSD_CACHE_DIR` | 未设置 | 跨重启 NVMe SSD 前缀 KV 持久化目录（`TV_QWEN4_SSD_ENCRYPT=1` 开启 ChaCha20-Poly1305 AEAD 加密）。 |
| `TV_INKLING2_PREFIX_CACHE_MAX_MIB` | `2048` | L1 内存静态前缀缓存配额（0.6.6），与 L2 `--kv-cache-dir` SSD-KV 分页协同工作。 |
| `TV_REQUIRE_REAL_MODEL` | `0` | 省略 `--model` 时拒绝启动（等效于 `--require-real-model`）。 |
| `TV_REQUIRE_RELEASE_APPROVAL` | `0` | 要求适配器与组合热切换暂存接口提供签名审批清单。 |

## 后训练 CLI（`tv-train`）

`tv-train` 原生支持 Apple Silicon Metal（`--backend metal`）、NVIDIA CUDA（`--backend cuda`）与 CPU（`--backend cpu`），面向 HuggingFace SafeTensors 基座模型执行训练（直接在已量化 `.gguf` 文件上训练会被显式拒绝）。

```bash
# 全层全 7 投影的 4-bit 双重量化 NF4 QLoRA 训练
tv-train qlora --strict --backend cuda \
  --model /path/to/hf-model \
  --dataset /path/to/train.jsonl \
  --layers all --targets all --rank 8 --steps 20 --lr 5e-4 \
  --save-ckpt ./run.ckpt --out ./adapter_nf4

# 导出并在独立进程中严格校验产物
tv-train export --strict --candidate ./run.ckpt --model /path/to/hf-model --out ./release_adapter
tv-train verify --strict --model /path/to/hf-model --adapter ./release_adapter

# 立即加载已校验适配器提供服务
tv serve --model /path/to/hf-model --adapter ./release_adapter --host 127.0.0.1 --port 18080
```

### `tv-train` 子命令一览

| 子命令 | 说明 |
| :--- | :--- |
| `tv-train lora` | 多层全 7 投影（`q/k/v/o/gate/up/down`）`FP32` / `FP16` / `BF16` LoRA 训练，支持 `--grad-checkpoint` 与确定性断点续训。 |
| `tv-train qlora` | 4-bit 双重量化 NF4 QLoRA（`block_size=32`，基座显存压缩 7.53×），适配器与 AdamW 状态保持 FP32。 |
| `tv-train sft` | 监督微调（仅对 assistant 段落计损），导出 `tv-lora-v2` 或 `tv-head-v1`。 |
| `tv-train dpo` | 带参考模型 KL 约束的直接偏好优化（DPO）。 |
| `tv-train grpo` / `tv-train ppo` | 分组相对策略优化（GRPO）与 PPO 强化学习后训练，带奖励证据校验与检查点血缘绑定。 |
| `tv-train inkling2-pilot` | 端到端单骨干 `Inkling-2 + JEV` 融合流水线（SFT / 写回层 / GRPO / DPO / 每 32 分组 STE QAT，导出独立 `TVQPACK v5` `Group32Q4`）及独立进程重载校验（`--verify-tvqpack`）。 |
| `tv-train ingest` | 校验 JSONL 数据集格式、重复 ID、跨划分分组泄漏与 SHA-256 清单（`--training-only`）。 |
| `tv-train export` | 打包签名并绑定基座摘要的发布产物（`tv-lora-v2` 或 `tv-head-v1`）及 `tv-candidate-manifest.json`。 |
| `tv-train verify` | 独立进程校验摘要、schema 与重载数值一致性（`--strict`）。 |
| `tv-train eval` | 留出集生成或分类评估（验证集 loss、困惑度、精确匹配与配对对比）。 |
| `tv-train capabilities --json` | 输出机器可读的能力与验证层级清单。 |

完整参数参考请查阅 `sylvode/tensvode` 仓库中的 [CLI 与服务端文档](https://github.com/sylvode/tensvode/blob/v0.6.5/docs/CLI_AND_SERVER.md)。
