---
title: SD 概览
description: SD 是一款使用 Rust 编写的开源杀毒引擎。采用多层检测流水线，集成哈希匹配、38,800+ YARA 规则、启发式分析、实时防护及跨平台支持。
---
# SD

**SD**（`v0.3.0`）是一款高性能的开源杀毒引擎，使用 Rust 编写。它将基于哈希的签名匹配、38,800+ YARA 规则、文件类型感知的启发式分析、静态 AI 模型检查（`sd model scan`）与默认系统防护（`sd trust`）整合到一条多层检测流水线中。SD 提供命令行工具（`sd`）、实时防护系统守护进程以及交互式终端界面（`sd tui`）。

SD 专为安全工程师、系统管理员和应急响应人员设计，为他们提供一款快速、透明且可扩展的恶意软件检测引擎——能够扫描数百万文件、实时监控目录、检测 Rootkit 并对接外部威胁情报源——而无需依赖不透明的商业黑盒产品。

## 为什么选择 SD？

传统杀毒产品往往闭源、资源消耗大且难以定制。SD 采用了截然不同的设计理念：

- **开放可审计。** 每一条检测规则、启发式检查和评分阈值都在源代码中清晰可见。没有隐藏的遥测，也不强制依赖云服务。
- **多层纵深防御。** 五个独立的检测层确保即使某一层漏检，下一层也能捕获威胁。
- **Rust 优先性能。** 零拷贝 I/O、LMDB O(1) 哈希查找和并行扫描，在普通硬件上即可达到媲美商业引擎的吞吐量。
- **可扩展设计。** WASM 插件、自定义 YARA 规则和模块化架构使 SD 易于适配特殊环境。

## 核心功能

<div class="vp-features">

- **多层检测流水线** —— 哈希匹配、YARA-X 规则、启发式分析、可选 VirusTotal 查询与可选 ONNX ML 推理（`prx-sd-heuristic` 库特性 `onnx`）依次执行，最大化检测率。

- **实时防护与信任索引** —— `sd monitor`（`--backend auto|notify|ebpf|fanotify`）、`sd daemon` 与默认系统防护（`sd trust`、`sd recover`、`sd agent`、`sd shell-hook`）跨 Linux、macOS 和 Windows 监控目录并守护执行安全。

- **静态 AI 模型检查** —— `sd model scan` 在不执行模型代码的前提下静态检查 GGUF、SafeTensors、ONNX、PyTorch、Keras/TF 模型文件或仓库，输出 `sd.model-report/1` JSON 报告。

- **终端交互界面（`sd tui`）** —— 内置交互式终端 UI，用于文件扫描、监控状态查看、隔离区管理与策略检查。

- **勒索软件防御** —— 专用 YARA 规则和启发式检测可识别勒索软件家族，包括 WannaCry、LockBit、Conti、REvil、BlackCat 等。

- **38,800+ YARA 规则** —— 聚合自 8 个社区和商业级来源：Yara-Rules、Neo23x0 signature-base、ReversingLabs、ESET IOC、InQuest 以及 64 条内置规则。

- **LMDB 哈希数据库** —— 来自 abuse.ch MalwareBazaar、URLhaus、Feodo Tracker、ThreatFox、VirusShare（20M+）和内置黑名单的 SHA-256 和 MD5 哈希存储在 LMDB 中，实现 O(1) 查找。

- **跨平台** —— 支持 Linux（x86_64、aarch64）、macOS（Apple Silicon、Intel）和 Windows（WSL2）。原生文件类型检测支持 PE、ELF、Mach-O、PDF、Office 和压缩格式。

- **WASM 插件系统** —— 通过 WebAssembly 插件扩展检测逻辑、添加自定义扫描器或集成专有威胁情报源。

</div>

## 架构

```mermaid
graph TB
    INPUT["文件输入"]

    subgraph Identification["文件识别"]
        MAGIC["魔数检测<br/>PE | ELF | Mach-O | PDF | ZIP | Office"]
    end

    subgraph Pipeline["检测流水线"]
        HASH["第 1 层：哈希匹配<br/>LMDB O(1) · SHA-256 + MD5"]
        YARA["第 2 层：YARA-X 扫描<br/>38,800+ 规则"]
        HEUR["第 3 层：启发式分析<br/>熵值 · API · 加壳 · 时间戳"]
        ML["第 4 层：ML 推理<br/>ONNX Runtime（可选）"]
        VT["第 5 层：VirusTotal<br/>API 查询（可选）"]
    end

    AGG["结果聚合<br/>Clean | Suspicious | Malicious"]

    INPUT --> MAGIC
    MAGIC --> HASH
    HASH -->|未命中| YARA
    HASH -->|命中| AGG
    YARA -->|未命中| HEUR
    YARA -->|命中| AGG
    HEUR -->|未命中| ML
    HEUR -->|命中| AGG
    ML -->|未命中| VT
    ML -->|命中| AGG
    VT --> AGG
```

## 快速安装

在 Linux 上通过 `sudo bash` 运行可开启默认系统防护（`/etc/prx-sd`）；非 root 使用 `bash` 运行则仅安装扫描器到 `~/.local/bin`：

```bash
# Linux 系统级安装并开启默认防护（加 --no-protection 可默认关闭）
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | sudo bash

# 非 root 仅安装扫描器（~/.local/bin）
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

```bash
# macOS / Linux（Homebrew）
brew install sylvode/tap/sd

# Windows（Scoop）
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd
```

或从源码构建（注意：crates.io 上的 `sd` 是无关的 `chmln/sd` 工具，并非 Sylvode SD）：

```bash
git clone https://github.com/sylvode/sd.git
cd sd
cargo build --release
```

然后更新签名数据库：

```bash
sd update
```

完整安装方法（包括 Docker 和启用 `--features ebpf` 的源码构建）请参阅[安装指南](/zh/sd/getting-started/installation)。

## 文档目录

| 章节 | 说明 |
|------|------|
| [安装](/zh/sd/getting-started/installation) | 在 Linux、macOS 或 Windows WSL2 上安装 SD |
| [快速开始](/zh/sd/getting-started/installation#quickstart) | 5 分钟内开始使用 SD 进行扫描 |
| [文件与目录扫描](/zh/sd/scanning/#file-scan) | `sd scan` 命令完整参考 |
| [内存扫描](/zh/sd/scanning/#memory-scan) | 扫描运行中进程的内存以发现威胁 |
| [Rootkit 检测](/zh/sd/scanning/#rootkit) | 检测内核级和用户空间 Rootkit |
| [USB 扫描](/zh/sd/scanning/#usb-scan) | 自动扫描可移动存储设备 |
| [检测引擎](/zh/sd/detection/) | 多层流水线的工作原理 |
| [哈希匹配](/zh/sd/detection/#hash-matching) | LMDB 哈希数据库及数据来源 |
| [YARA 规则](/zh/sd/detection/#yara-rules) | 来自 8 个来源的 38,800+ 规则 |
| [启发式分析](/zh/sd/detection/#heuristics) | 文件类型感知的行为分析 |
| [支持的文件类型](/zh/sd/detection/#file-types) | 文件格式矩阵与魔数检测 |

## 项目信息

- **版本：** `v0.3.0`
- **许可证：** MIT OR Apache-2.0
- **语言：** Rust（2024 edition）
- **仓库：** [github.com/sylvode/sd](https://github.com/sylvode/sd)
- **最低 Rust 版本：** 1.98
- **交互界面：** 终端界面（`sd tui`）
