---
title: 检测引擎概览
description: SD 多层检测流水线的工作原理。哈希匹配、YARA-X 规则、启发式分析、ML 推理和 VirusTotal 集成。
---
# 检测引擎

SD 采用多层检测流水线来识别恶意软件。每一层使用不同的技术，按照从最快到最全面的顺序依次执行。这种纵深防御方式确保了即使某一层漏检，后续层仍能捕获威胁。

## 流水线概览

检测流水线对每个文件最多经过五个层次的处理：

```mermaid
graph LR
    FILE["文件"] --> L1["第 1 层<br/>哈希匹配"]
    L1 -->|未命中| L2["第 2 层<br/>YARA-X 规则"]
    L1 -->|命中| AGG["结果<br/>聚合"]
    L2 -->|未命中| L3["第 3 层<br/>启发式分析"]
    L2 -->|命中| AGG
    L3 -->|未命中| L4["第 4 层<br/>ML 推理"]
    L3 -->|命中| AGG
    L4 -->|未命中| L5["第 5 层<br/>VirusTotal"]
    L4 -->|命中| AGG
    L5 --> AGG
```

## 各层概览

| 层 | 引擎 | 速度 | 覆盖范围 | 是否必需 |
|----|------|------|----------|----------|
| **第 1 层** | LMDB 哈希匹配 | 每文件约 1 微秒 | 已知恶意软件（精确匹配） | 是（默认） |
| **第 2 层** | YARA-X 规则扫描 | 每文件约 0.3 毫秒 | 基于模式（38,800+ 规则） | 是（默认） |
| **第 3 层** | 启发式分析 | 每文件约 1-5 毫秒 | 按文件类型的行为指标 | 是（默认） |
| **第 4 层** | ONNX ML 推理 | 每文件约 10-50 毫秒 | 新型/多态恶意软件 | 可选库 crate 特性（`prx-sd-heuristic` `onnx`） |
| **第 5 层** | VirusTotal API | 每文件约 200-500 毫秒 | 70+ 厂商共识 | 可选（配置 API 密钥；仅用于单文件及非递归扫描） |

## 第 1 层：哈希匹配

最快的检测层。SD 计算每个文件的 SHA-256 哈希值，并在包含已知恶意哈希的 LMDB 数据库中查找。LMDB 提供 O(1) 查找时间和内存映射 I/O，使得这一层的性能开销几乎为零。

**数据来源：**
- abuse.ch MalwareBazaar（最近 48 小时，每 5 分钟更新）
- abuse.ch URLhaus（每小时更新）
- abuse.ch Feodo Tracker（Emotet/Dridex/TrickBot，每 5 分钟更新）
- abuse.ch ThreatFox（IOC 共享平台）
- VirusShare（20M+ MD5 哈希，可选的 `--full` 更新）
- 内置黑名单（EICAR、WannaCry、NotPetya、Emotet 等）

哈希命中会立即产生 `MALICIOUS` 检测结论。该文件将跳过剩余检测层。

详情请参阅[哈希匹配](#hash-matching)。

## 第 2 层：YARA-X 规则

如果没有哈希匹配，文件将使用 YARA-X 引擎（YARA 的下一代 Rust 重写版本）与 38,800+ YARA 规则进行扫描。规则通过匹配文件内容中的字节模式、字符串和结构条件来检测恶意软件。

**规则来源：**
- 64 条内置规则（勒索软件、木马、后门、Rootkit、挖矿程序、Webshell）
- Yara-Rules/rules（社区维护，GitHub）
- Neo23x0/signature-base（高质量 APT 和通用恶意软件规则）
- ReversingLabs YARA（商业级开源规则）
- ESET IOC（高级持续性威胁追踪）
- InQuest（文档恶意软件：OLE、DDE、恶意宏）

YARA 规则命中会产生 `MALICIOUS` 检测结论，并在报告中附带规则名称。

详情请参阅 [YARA 规则](#yara-rules)。

## 第 3 层：启发式分析

通过哈希和 YARA 检查的文件将使用文件类型感知的启发式方法进行分析。SD 通过魔数检测识别文件类型，并执行有针对性的检查：

| 文件类型 | 启发式检查 |
|----------|-----------|
| PE（Windows） | 节熵值、可疑 API 导入、加壳检测、时间戳异常 |
| ELF（Linux） | 节熵值、LD_PRELOAD 引用、cron/systemd 持久化、SSH 后门模式 |
| Mach-O（macOS） | 节熵值、dylib 注入、LaunchAgent 持久化、Keychain 访问 |
| Office（docx/xlsx） | VBA 宏、DDE 字段、外部模板链接、自动执行触发器 |
| PDF | 嵌入式 JavaScript、Launch 操作、URI 操作、混淆流 |

每项检查会累加到一个综合评分：

| 评分 | 结论 |
|------|------|
| 0 - 29 | **Clean** |
| 30 - 59 | **Suspicious** —— 建议人工复查 |
| 60 - 100 | **Malicious** —— 高置信度威胁 |

详情请参阅[启发式分析](#heuristics)。

## 第 4 层：ML 推理（可选库特性）

基于 ONNX 的机器学习推理通过 `prx-sd-heuristic` 库 crate 的可选特性 `onnx`（基于 `tract`）提供，并不是 `sd` CLI 的编译特性标志，也不包含在默认发行版二进制文件中。

```toml
# 在下游 Rust 项目中使用该库特性：
[dependencies]
prx-sd-heuristic = { git = "https://github.com/sylvode/sd.git", features = ["onnx"] }
```

ML 模型在本地运行，无需云连接。

::: tip 何时使用 ML
ML 推理会增加延迟（每文件约 10-50 毫秒）。建议在自定义库集成中针对可疑样本启用，而非全盘扫描——前三层已能提供高速覆盖。
:::

## 第 5 层：VirusTotal（可选）

配置 VirusTotal API 密钥后，SD 可对单文件和非递归扫描中本地未命中的文件哈希发起 VirusTotal 查询以获取 70+ 杀毒厂商的共识结果（递归目录扫描不会调用 VirusTotal）：

```bash
# 配置 API 密钥
sd config set virustotal.api_key "YOUR_API_KEY"
```

::: warning 频率限制
VirusTotal 免费 API 允许每分钟 4 次请求、每天 500 次。SD 会自动遵守这些限制。这一层最适合作为最终确认步骤，不适用于批量扫描。
:::

## 结果聚合

当一个文件经过多个检测层扫描时，最终结论取决于所有层中**最高的威胁等级**：

```
MALICIOUS > SUSPICIOUS > CLEAN
```

如果第 1 层返回 `MALICIOUS`，无论其他层如何判定，该文件都会被报告为恶意。如果第 3 层返回 `SUSPICIOUS` 且没有其他层返回 `MALICIOUS`，该文件将被报告为可疑。

扫描报告包含每个产生检测发现的层的详细信息，为分析人员提供完整上下文。

## 禁用检测层

对于特殊场景，可以禁用个别检测层：

```bash
# 仅哈希扫描（最快，仅针对已知威胁）
sd scan /path --no-yara --no-heuristics

# 跳过启发式分析（仅哈希 + YARA）
sd scan /path --no-heuristics
```

## 下一步

- [哈希匹配](#hash-matching) —— 深入了解 LMDB 哈希数据库
- [YARA 规则](#yara-rules) —— 规则来源和自定义规则管理
- [启发式分析](#heuristics) —— 文件类型感知的行为检查
- [支持的文件类型](#file-types) —— 文件格式矩阵和魔数检测

---

## 哈希匹配 {#hash-matching}

哈希匹配是 SD 检测流水线中第一层也是最快的一层。对于每个被扫描的文件，SD 计算其加密哈希值，并在已知恶意哈希的本地数据库中进行查找。匹配意味着该文件与某个已知恶意软件样本完全一致（逐字节相同）。

### 工作原理

1. **哈希计算** —— SD 计算文件的 SHA-256 哈希值。对于 VirusShare 查找，还会同时计算 MD5 哈希值。
2. **LMDB 查找** —— 使用内存映射的 B+ 树在 LMDB 数据库中查找哈希值。平均查找时间为 O(1)。
3. **元数据检索** —— 如果匹配命中，返回关联的元数据（来源、恶意软件家族、首次发现日期）。
4. **检测结论** —— 哈希命中立即产生 `MALICIOUS` 结论，跳过剩余的检测层。

#### 性能

| 操作 | 耗时 |
|------|------|
| SHA-256 计算（1 KB 文件） | 约 2 微秒 |
| SHA-256 计算（10 MB 文件） | 约 15 毫秒 |
| LMDB 查找 | 约 0.5 微秒 |
| 单文件总耗时（小文件，哈希命中） | 约 3 微秒 |

LMDB 使用内存映射文件，操作系统的页面缓存会将数据库中频繁访问的部分保留在 RAM 中。在内存充足的系统上，查找几乎没有额外开销。

### 支持的哈希类型

| 哈希类型 | 大小 | 用途 |
|----------|------|------|
| **SHA-256** | 256 位（64 个十六进制字符） | 所有查找的主要哈希。abuse.ch 数据源和内置黑名单使用。 |
| **MD5** | 128 位（32 个十六进制字符） | 用于兼容 VirusShare 数据库。仅在存在 VirusShare 数据时计算。 |

::: warning MD5 的局限性
MD5 在密码学上已被破解，容易受到碰撞攻击。SD 使用 MD5 仅是为了向后兼容 VirusShare 数据库。SHA-256 是所有其他来源的主要哈希。
:::

### 数据来源

SD 从多个威胁情报源聚合哈希签名：

| 来源 | 哈希类型 | 免费 | 内容 | 更新频率 |
|------|----------|------|------|----------|
| abuse.ch MalwareBazaar | SHA-256 | 是 | 最近 48 小时恶意软件样本 | 每 5 分钟 |
| abuse.ch URLhaus | SHA-256 | 是 | 恶意 URL 关联的恶意软件文件 | 每小时 |
| abuse.ch Feodo Tracker | SHA-256 | 是 | 银行木马（Emotet、Dridex、TrickBot） | 每 5 分钟 |
| abuse.ch ThreatFox | SHA-256 | 是 | 社区 IOC 共享平台 | 每小时 |
| VirusShare | MD5 | 是 | 20M+ 恶意软件哈希（历史） | 定期 |
| 内置黑名单 | SHA-256 | 内置 | EICAR、WannaCry、NotPetya、Emotet 等 | 随版本发布 |

#### 总哈希覆盖

| 更新模式 | 哈希数量 | 数据库大小 |
|----------|----------|------------|
| 标准更新（`sd update`） | 约 28,000 SHA-256 | 约 5 MB |
| 完整更新（`sd update --full`） | 约 28,000 SHA-256 + 20M+ MD5 | 约 800 MB |

### 更新哈希数据库

#### 标准更新

从所有 abuse.ch 数据源获取最新的 SHA-256 哈希：

```bash
sd update
```

这在 SD 首次安装时会自动执行，也可以通过 cron 或 `sd service` 进行定期更新。

#### 完整更新

包含完整的 VirusShare MD5 数据库：

```bash
sd update --full
```

::: tip 何时使用完整模式
VirusShare 数据库包含 20M+ 追溯多年的历史 MD5 哈希。它适用于取证调查和全面扫描，但会增加约 800 MB 的数据库大小。日常防护使用标准更新即可。
:::

#### 手动导入哈希

从文本文件导入自定义哈希列表（每行一个哈希）：

```bash
sd import my_hashes.txt
```

导入命令会根据字符串长度自动检测哈希类型（SHA-256 或 MD5）。你也可以指定元数据：

```bash
sd import my_hashes.txt --source "internal-ir" --family "custom-trojan"
```

### LMDB 数据库

SD 使用 [LMDB](http://www.lmdb.tech/doc/)（Lightning Memory-Mapped Database）存储哈希，选择它是因为其优秀的特性：

| 特性 | 优势 |
|------|------|
| 内存映射 I/O | 零拷贝读取，无序列化开销 |
| B+ 树结构 | O(1) 摊销查找 |
| ACID 事务 | 更新期间安全的并发读取 |
| 抗崩溃 | 写时复制防止数据损坏 |
| 紧凑存储 | 哈希键的高效存储 |

数据库默认存储在 `~/.local/share/sd/signatures.lmdb`。路径可以自定义：

```toml
# ~/.config/sd/config.toml
[database]
path = "/opt/sd/signatures.lmdb"
```

### 查看数据库状态

查看当前哈希数据库的统计信息：

```bash
sd info
```

```
SD Signature Database
=========================
SHA-256 hashes:  28,428
MD5 hashes:      0 (run 'sd update --full' for VirusShare)
YARA rules:      38,800
Database path:   /home/user/.local/share/sd/signatures.lmdb
Database size:   4.8 MB
Last updated:    2026-03-21 10:00:00 UTC
```

### 哈希匹配在流水线中的定位

哈希匹配被设计为第一道防线，原因如下：

- **速度** —— 每文件约 3 微秒，开销几乎可以忽略。100 万个干净文件可以在 3 秒内完成检查。
- **零误报** —— SHA-256 匹配是密码学保证，文件与已知恶意软件样本完全一致。
- **短路机制** —— 哈希命中时完全跳过 YARA 和启发式分析，节省大量处理时间。

哈希匹配的局限在于它只能检测已知样本的**精确副本**。修改哪怕一个字节都会产生不同的哈希值，从而绕过这一层。这就是为什么 YARA 和启发式层作为后续防线存在的原因。

### 下一步

- [YARA 规则](#yara-rules) —— 基于模式的检测，覆盖变种和家族
- [启发式分析](#heuristics) —— 针对未知威胁的行为检测
- [检测引擎概览](/zh/sd/detection/) —— 所有检测层如何协同工作
- [文件与目录扫描](/zh/sd/scanning/#file-scan) —— 在实践中使用哈希匹配

---

## YARA 规则 {#yara-rules}

YARA 规则是 SD 检测流水线中的第二层。哈希匹配用于捕获已知恶意软件的精确副本，而 YARA 规则通过匹配文件内容中的字节序列、字符串和结构条件来检测恶意软件的**家族**、**变种**和**行为模式**。

SD 内置 38,800+ 条聚合自 8 个来源的 YARA 规则，并使用 **YARA-X** 引擎——YARA 的下一代 Rust 重写版本，提供更优的性能、安全性和兼容性。

### YARA-X 引擎

SD 使用 [YARA-X](https://github.com/VirusTotal/yara-x) 而非传统的 C 语言 YARA 库。主要优势：

| 特性 | YARA (C) | YARA-X (Rust) |
|------|----------|---------------|
| 语言 | C | Rust（内存安全） |
| 性能 | 良好 | 大规则集快 2-5 倍 |
| 规则兼容性 | 基准 | 完全向后兼容 + 新功能 |
| 线程安全 | 需要谨慎处理 | 设计上安全 |
| 模块支持 | 内置模块 | 模块化、可扩展 |

### 规则来源

SD 从 8 个来源聚合规则：

| 来源 | 规则数 | 内容 | 平台覆盖 |
|------|--------|------|----------|
| **内置规则** | 64 | 勒索软件、木马、后门、Rootkit、挖矿程序、Webshell | Linux + macOS + Windows |
| **Yara-Rules/rules**（GitHub） | 约 12,400 | Emotet、TrickBot、CobaltStrike、Mirai、LockBit | 跨平台 |
| **Neo23x0/signature-base** | 约 8,200 | APT29、Lazarus、加密挖矿、Webshell、勒索软件 | 跨平台 |
| **ReversingLabs YARA** | 约 9,500 | 木马、勒索软件、后门、黑客工具 | Windows + Linux |
| **ESET IOC** | 约 3,800 | Turla、Interception、高级持续性威胁 | 跨平台 |
| **InQuest** | 约 4,836 | OLE/DDE 恶意文档、宏载荷 | 跨平台 |
| **JPCERT/CC** | 约 500+ | 亚太地区定向攻击威胁 | 跨平台 |
| **自定义/导入** | 可变 | 用户自行提供的规则 | 任意 |

**总计：38,800+ 规则**（去重后）

### 内置规则

64 条内置规则编译在 SD 二进制文件中，即使没有下载外部规则集也始终可用。它们覆盖最常见的威胁类别：

| 类别 | 规则数 | 示例 |
|------|--------|------|
| 勒索软件 | 12 | WannaCry、LockBit、Conti、REvil、BlackCat、Ryuk |
| 木马 | 10 | Emotet、TrickBot、Dridex、QakBot |
| 后门 | 8 | Cobalt Strike Beacon、Metasploit Meterpreter、反向 Shell |
| Rootkit | 6 | Reptile、Diamorphine、Jynx2（Linux） |
| 加密挖矿 | 6 | XMRig、CGMiner、隐藏挖矿配置 |
| Webshell | 8 | China Chopper、WSO、B374K、PHP/ASP/JSP Shell |
| 远控木马 | 6 | njRAT、DarkComet、AsyncRAT、Quasar |
| 漏洞利用 | 4 | EternalBlue、PrintNightmare、Log4Shell 载荷 |
| 测试签名 | 4 | EICAR 测试文件变体 |

### 规则匹配过程

当文件到达第 2 层时，YARA-X 按以下流程处理：

1. **规则编译** —— 启动时，所有规则被编译为优化的内部表示。此过程仅执行一次并缓存在内存中。
2. **原子提取** —— YARA-X 从规则模式中提取短字节序列（原子）以构建搜索索引，实现快速预过滤。
3. **扫描** —— 文件内容与原子索引进行匹配。只有匹配到原子的规则才会被完整评估。
4. **条件求值** —— 对每个候选规则，评估完整条件（布尔逻辑、字符串计数、文件结构检查）。
5. **结果** —— 收集匹配的规则，文件被标记为 `MALICIOUS` 并在报告中附带规则名称。

#### 性能

| 指标 | 数值 |
|------|------|
| 规则编译（38,800 条规则） | 约 2 秒（启动时一次性） |
| 单文件扫描耗时 | 平均约 0.3 毫秒 |
| 内存占用（编译后规则） | 约 150 MB |
| 吞吐量 | 每线程约 3,000 文件/秒 |

### 更新 YARA 规则

规则与哈希签名一起更新：

```bash
# 更新所有（哈希 + YARA 规则）
sd update

# 仅更新 YARA 规则
sd update --source yara
```

更新流程：

1. 从各来源下载规则归档
2. 使用 YARA-X 验证规则语法
3. 按名称和内容哈希去重
4. 编译合并后的规则集
5. 原子化替换当前活跃规则集

::: tip 零停机更新
规则更新是原子化的。新规则集在替换活跃规则集之前会完成编译和验证。如果编译失败（例如社区规则存在语法错误），现有规则集将保持不变。
:::

### 自定义规则

你可以将自己的 YARA 规则放入自定义规则目录，文件扩展名为 `.yar` 或 `.yara`：

```bash
# 默认自定义规则目录
~/.config/sd/rules/
```

自定义规则示例：

```yara
rule custom_webshell_detector {
    meta:
        description = "Detects custom PHP webshell variant"
        author = "Security Team"
        severity = "high"

    strings:
        $eval = "eval(base64_decode(" ascii
        $system = "system($_" ascii
        $exec = "exec($_" ascii

    condition:
        filesize < 100KB and
        ($eval or $system or $exec)
}
```

添加自定义规则后，重新加载规则集：

```bash
sd reload-rules
```

或者重启监控守护进程以自动加载更改。

### 规则目录

| 目录 | 来源 | 更新方式 |
|------|------|----------|
| `~/.local/share/sd/rules/builtin/` | 编译在二进制文件中 | 随版本更新 |
| `~/.local/share/sd/rules/community/` | 从各来源下载 | 通过 `sd update` 更新 |
| `~/.config/sd/rules/` | 用户自定义规则 | 手动管理，不会被覆盖 |

### 验证规则

查看当前加载的规则数量和来源：

```bash
sd info
```

```
YARA Rules
==========
Built-in:        64
Community:       38,736
Custom:          12
Total compiled:  38,812
Rule sources:    8
Last updated:    2026-03-21 10:00:00 UTC
```

列出匹配特定关键词的规则：

```bash
sd rules list --filter "ransomware"
```

### 下一步

- [启发式分析](#heuristics) —— 针对绕过签名的文件的行为检测
- [哈希匹配](#hash-matching) —— 最快的检测层
- [检测引擎概览](/zh/sd/detection/) —— 所有检测层如何协同工作
- [支持的文件类型](#file-types) —— YARA 规则针对的文件格式

---

## 启发式分析 {#heuristics}

启发式分析是 SD 检测流水线中的第三层。哈希匹配和 YARA 规则依赖于已知签名和模式，而启发式分析通过分析文件的**结构和行为属性**来检测前所未见的威胁——包括零日恶意软件、定制植入物和高度混淆的样本。

### 工作原理

SD 首先通过魔数检测识别文件类型，然后针对该文件格式执行一组专用的启发式检查。每个触发的检查会向累计评分中添加分值，最终评分决定检测结论。

#### 评分机制

| 评分范围 | 结论 | 含义 |
|----------|------|------|
| 0 - 29 | **Clean** | 未发现显著的可疑指标 |
| 30 - 59 | **Suspicious** | 检测到某些异常；建议人工复查 |
| 60 - 100 | **Malicious** | 高置信度威胁；存在多个强指标 |

评分是累加的。仅有一个轻微异常（如稍高的熵值）的文件可能得分 15，而同时具有高熵值、可疑 API 导入和加壳特征的文件则可能得分 75+。

### PE（Windows 可执行文件）分析

PE 启发式针对 Windows 可执行文件（.exe、.dll、.scr、.sys）：

| 检查项 | 分值 | 说明 |
|--------|------|------|
| 高节熵值 | 10-25 | 熵值 > 7.0 的节表明存在加壳或加密 |
| 可疑 API 导入 | 5-20 | `VirtualAllocEx`、`WriteProcessMemory`、`CreateRemoteThread` 等 API |
| 已知加壳器签名 | 15-25 | 检测到 UPX、Themida、VMProtect、ASPack、PECompact 头 |
| 时间戳异常 | 5-10 | 编译时间戳在未来或 2000 年之前 |
| 节名异常 | 5-10 | 非标准节名（`.rsrc` 被替换、随机字符串） |
| 资源异常 | 5-15 | 资源中嵌入 PE 文件、加密的资源节 |
| 导入表异常 | 10-15 | 导入很少（加壳）或可疑的导入组合 |
| 数字签名 | -10 | 有效的 Authenticode 签名降低评分 |
| TLS 回调 | 10 | 反调试 TLS 回调条目 |
| 附加数据 | 5-10 | PE 结构之后存在大量附加数据 |

#### PE 分析示例

```
Heuristic Analysis: updater.exe
Score: 72/100 [MALICIOUS]

Findings:
  [+25] Section '.text' entropy: 7.91 (likely packed or encrypted)
  [+15] Packer detected: UPX 3.96
  [+12] Suspicious API imports: VirtualAllocEx, WriteProcessMemory,
        CreateRemoteThread, NtUnmapViewOfSection
  [+10] Section name anomaly: '.UPX0', '.UPX1' (non-standard)
  [+10] Compilation timestamp: 2089-01-01 (future date)
```

### ELF（Linux 可执行文件）分析

ELF 启发式针对 Linux 二进制文件和共享库：

| 检查项 | 分值 | 说明 |
|--------|------|------|
| 高节熵值 | 10-25 | 熵值 > 7.0 的节 |
| LD_PRELOAD 引用 | 15-20 | 引用 `LD_PRELOAD` 或 `/etc/ld.so.preload` 的字符串 |
| Cron 持久化 | 10-15 | 引用 `/etc/crontab`、`/var/spool/cron`、cron 目录 |
| Systemd 持久化 | 10-15 | 引用 systemd 单元路径、`systemctl enable` |
| SSH 后门指标 | 15-20 | 修改 `authorized_keys` 路径、`sshd` 配置字符串 |
| 反调试 | 10-15 | `ptrace(PTRACE_TRACEME)`、`/proc/self/status` 检查 |
| 网络操作 | 5-10 | 创建原始套接字、可疑端口绑定 |
| 自删除 | 10 | 执行后 `unlink` 自身二进制路径 |
| 已剥离 + 高熵值 | 10 | 已剥离的高熵值二进制文件暗示加壳恶意软件 |
| `/dev/null` 重定向 | 5 | 将输出重定向到 `/dev/null`（守护进程行为） |

#### ELF 分析示例

```
Heuristic Analysis: .cache/systemd-helper
Score: 65/100 [MALICIOUS]

Findings:
  [+20] LD_PRELOAD reference: /etc/ld.so.preload manipulation
  [+15] Cron persistence: writes to /var/spool/cron/root
  [+15] SSH backdoor: modifies /root/.ssh/authorized_keys
  [+10] Self-deletion: unlinks /tmp/.cache/systemd-helper
  [+5]  Network: creates raw socket
```

### Mach-O（macOS 可执行文件）分析

Mach-O 启发式针对 macOS 二进制文件、Bundle 和通用二进制文件：

| 检查项 | 分值 | 说明 |
|--------|------|------|
| 高节熵值 | 10-25 | 熵值 > 7.0 的节 |
| Dylib 注入 | 15-20 | `DYLD_INSERT_LIBRARIES` 引用、可疑的 dylib 加载 |
| LaunchAgent/Daemon 持久化 | 10-15 | 引用 `~/Library/LaunchAgents`、`/Library/LaunchDaemons` |
| Keychain 访问 | 10-15 | Keychain API 调用、`security` 命令使用 |
| Gatekeeper 绕过 | 10-15 | `xattr -d com.apple.quarantine` 字符串 |
| 隐私 TCC 绕过 | 10-15 | 引用 TCC 数据库、辅助功能 API 滥用 |
| 反分析 | 10 | `sysctl` 检测调试器、虚拟机检测字符串 |
| 代码签名异常 | 5-10 | 临时签名或未签名的二进制文件 |

#### Mach-O 分析示例

```
Heuristic Analysis: com.apple.helper
Score: 55/100 [SUSPICIOUS]

Findings:
  [+20] Dylib injection: DYLD_INSERT_LIBRARIES manipulation
  [+15] LaunchAgent persistence: writes to ~/Library/LaunchAgents/
  [+10] Keychain access: SecKeychainFindGenericPassword calls
  [+10] Unsigned binary: no code signature present
```

### Office 文档分析

Office 启发式针对 Microsoft Office 格式（.doc、.docx、.xls、.xlsx、.ppt）：

| 检查项 | 分值 | 说明 |
|--------|------|------|
| 存在 VBA 宏 | 10-15 | 自动执行宏（`AutoOpen`、`Document_Open`、`Workbook_Open`） |
| 带 Shell 执行的宏 | 20-30 | 宏中调用 `Shell()`、`WScript.Shell`、`PowerShell` |
| DDE 字段 | 15-20 | 执行命令的动态数据交换字段 |
| 外部模板链接 | 10-15 | 通过 `attachedTemplate` 进行远程模板注入 |
| 混淆的 VBA | 10-20 | 高度混淆的宏代码（`Chr()`、字符串拼接滥用） |
| 嵌入的 OLE 对象 | 5-10 | 作为 OLE 对象嵌入的可执行文件或脚本 |
| 可疑元数据 | 5 | 作者字段中包含 Base64 字符串或异常模式 |

#### Office 分析示例

```
Heuristic Analysis: Q3_Report.xlsm
Score: 60/100 [MALICIOUS]

Findings:
  [+15] VBA macro with AutoOpen trigger
  [+25] Macro executes: Shell("powershell -enc JABjAGwA...")
  [+10] Obfuscated VBA: 47 Chr() calls, string concatenation abuse
  [+10] External template: https://evil.example.com/template.dotm
```

### PDF 分析

PDF 启发式针对 PDF 文档：

| 检查项 | 分值 | 说明 |
|--------|------|------|
| 嵌入式 JavaScript | 15-25 | `/JS` 或 `/JavaScript` 操作中的 JavaScript |
| Launch 操作 | 20-25 | 执行系统命令的 `/Launch` 操作 |
| URI 操作 | 5-10 | 指向已知恶意模式的可疑 URI 操作 |
| 混淆流 | 10-15 | 多层编码（FlateDecode + ASCII85 + 十六进制） |
| 嵌入文件 | 5-10 | 作为附件嵌入的可执行文件 |
| 表单提交 | 5-10 | 向外部 URL 提交数据的表单 |
| 带 JavaScript 的 AcroForm | 15 | 包含嵌入式 JavaScript 的交互表单 |

#### PDF 分析示例

```
Heuristic Analysis: shipping_label.pdf
Score: 45/100 [SUSPICIOUS]

Findings:
  [+20] Embedded JavaScript: 3 /JS actions found
  [+15] Obfuscated stream: triple-encoded FlateDecode chain
  [+10] Embedded file: invoice.exe (PE executable)
```

### 常见检测发现参考

下表列出了所有文件类型中最常触发的启发式检测项：

| 检测项 | 严重程度 | 文件类型 | 误报率 |
|--------|----------|----------|--------|
| 高熵节 | 中 | PE、ELF、Mach-O | 中低（游戏资源、压缩数据） |
| 加壳检测 | 高 | PE | 极低 |
| 自动执行宏 | 高 | Office | 低（部分合法宏） |
| LD_PRELOAD 操控 | 高 | ELF | 极低 |
| 嵌入式 JavaScript | 中高 | PDF | 低 |
| 可疑 API 导入 | 中 | PE | 中（安全工具会触发） |
| 自删除 | 高 | ELF | 极低 |

::: tip 降低误报
如果合法文件触发了启发式告警，你可以通过 SHA-256 哈希将其加入白名单：
```bash
sd allowlist add /path/to/legitimate/file
```
白名单中的文件会跳过启发式分析，但仍然会检查哈希和 YARA 数据库。
:::

### 下一步

- [支持的文件类型](#file-types) —— 完整的文件类型矩阵和魔数检测详情
- [YARA 规则](#yara-rules) —— 与启发式分析互补的基于模式的检测
- [哈希匹配](#hash-matching) —— 最快的检测层
- [检测引擎概览](/zh/sd/detection/) —— 所有检测层如何协同工作

---

## 支持的文件类型 {#file-types}

SD 使用魔数检测（检查文件开头字节）而非依赖文件扩展名来识别文件类型。这确保了即使文件被重命名或扩展名缺失，也能准确识别。

### 文件类型矩阵

下表展示了所有支持的文件类型及各检测层的适用情况：

| 文件类型 | 扩展名 | 魔数字节 | 哈希 | YARA | 启发式 | 压缩包递归 |
|----------|--------|----------|------|------|--------|-----------|
| **PE（Windows）** | .exe, .dll, .sys, .scr, .ocx | `4D 5A` (MZ) | 是 | 是 | 是 | -- |
| **ELF（Linux）** | .so, .o, （无扩展名） | `7F 45 4C 46` | 是 | 是 | 是 | -- |
| **Mach-O（macOS）** | .dylib, .bundle, （无扩展名） | `FE ED FA CE/CF` 或 `CE FA ED FE/CF` | 是 | 是 | 是 | -- |
| **Universal Binary** | （无扩展名） | `CA FE BA BE` | 是 | 是 | 是 | -- |
| **PDF** | .pdf | `25 50 44 46` (%PDF) | 是 | 是 | 是 | -- |
| **Office (OLE)** | .doc, .xls, .ppt | `D0 CF 11 E0` | 是 | 是 | 是 | -- |
| **Office (OOXML)** | .docx, .xlsx, .pptx | `50 4B 03 04` (ZIP) + `[Content_Types].xml` | 是 | 是 | 是 | 解压 |
| **ZIP** | .zip | `50 4B 03 04` | 是 | 是 | 有限 | 递归 |
| **7-Zip** | .7z | `37 7A BC AF 27 1C` | 是 | 是 | 有限 | 递归 |
| **tar** | .tar | `75 73 74 61 72`（偏移 257 处） | 是 | 是 | 有限 | 递归 |
| **gzip** | .gz, .tgz | `1F 8B` | 是 | 是 | 有限 | 递归 |
| **bzip2** | .bz2 | `42 5A 68` (BZh) | 是 | 是 | 有限 | 递归 |
| **xz** | .xz | `FD 37 7A 58 5A 00` | 是 | 是 | 有限 | 递归 |
| **RAR** | .rar | `52 61 72 21` (Rar!) | 是 | 是 | 有限 | 递归 |
| **CAB** | .cab | `4D 53 43 46` (MSCF) | 是 | 是 | 有限 | 递归 |
| **ISO** | .iso | `43 44 30 30 31`（偏移 32769 处） | 是 | 是 | 有限 | 递归 |
| **Shell 脚本** | .sh, .bash | `23 21` (#!) | 是 | 是 | 模式 | -- |
| **Python** | .py, .pyc | 文本 / `42 0D 0D 0A` | 是 | 是 | 模式 | -- |
| **JavaScript** | .js, .mjs | 文本检测 | 是 | 是 | 模式 | -- |
| **PowerShell** | .ps1, .psm1 | 文本检测 | 是 | 是 | 模式 | -- |
| **VBScript** | .vbs, .vbe | 文本检测 | 是 | 是 | 模式 | -- |
| **Batch** | .bat, .cmd | 文本检测 | 是 | 是 | 模式 | -- |
| **Java** | .class, .jar | `CA FE BA BE` / ZIP | 是 | 是 | 有限 | .jar 递归 |
| **WebAssembly** | .wasm | `00 61 73 6D` | 是 | 是 | 有限 | -- |
| **DEX（Android）** | .dex | `64 65 78 0A` (dex\n) | 是 | 是 | 有限 | -- |
| **APK（Android）** | .apk | ZIP + `AndroidManifest.xml` | 是 | 是 | 有限 | 递归 |

#### 检测层说明

| 层 | 含义 |
|----|------|
| **哈希** | 对照签名数据库检查 SHA-256/MD5 哈希值 |
| **YARA** | 对文件内容应用完整 YARA 规则集 |
| **启发式：是** | 完整的文件类型特定启发式分析（参见[启发式分析](#heuristics)） |
| **启发式：有限** | 仅进行基本的熵值和结构检查 |
| **启发式：模式** | 基于文本的模式匹配，检查可疑命令和混淆 |
| **压缩包递归** | 解压内容并单独扫描每个文件 |

### 魔数检测

SD 读取每个文件的前 8192 个字节来确定其类型。这种方式比基于扩展名的检测更可靠：

```
File: invoice.pdf.exe
Extension suggests: PDF
Magic bytes: 4D 5A → PE executable
SD identifies: PE (correct)
```

::: warning 扩展名不匹配
当文件扩展名与检测到的魔数不一致时，SD 会在扫描报告中添加备注。扩展名不匹配是常见的社会工程手法（如 `photo.jpg.exe`）。
:::

#### 魔数检测优先级

当多个签名可能匹配时（如 ZIP 魔数同时适用于 .zip 和 .docx），SD 会进行更深层的检查：

1. 读取偏移 0 处的魔数字节
2. 如果不确定（如 ZIP），检查内部结构
3. 对于基于 ZIP 的格式，检查 `[Content_Types].xml`（OOXML）、`META-INF/MANIFEST.MF`（JAR）、`AndroidManifest.xml`（APK）
4. 回退到通用容器类型

### 压缩包递归扫描

当 SD 遇到压缩包（ZIP、7z、tar、gzip、RAR 等）时，会将内容解压到临时目录，并对每个文件单独通过完整检测流水线进行扫描。

#### 递归深度

| 设置 | 默认值 | 说明 |
|------|--------|------|
| `max_archive_depth` | 5 | 压缩包嵌套的最大层数 |
| `max_archive_files` | 10,000 | 从单个压缩包中提取的最大文件数 |
| `max_archive_size_mb` | 500 | 停止提取前的最大总解压大小 |

这些限制防止 Zip 炸弹和深度嵌套压缩包导致资源耗尽。

```toml
# ~/.config/sd/config.toml
[scanning]
max_archive_depth = 5
max_archive_files = 10000
max_archive_size_mb = 500
```

::: warning Zip 炸弹
SD 能够检测 Zip 炸弹（压缩比极端的压缩包），并在消耗过多磁盘空间或内存之前停止解压。Zip 炸弹检测在扫描结果中报告为 `SUSPICIOUS`。
:::

#### 加密压缩包

SD 无法解压加密的压缩包。这些文件在扫描结果中报告为 `skipped`，并注明加密信息。压缩包文件本身仍会检查哈希和 YARA 数据库。

### 脚本检测

对于文本类脚本文件（Shell、Python、JavaScript、PowerShell、VBScript、Batch），SD 应用基于模式的启发式分析：

| 模式 | 分值 | 说明 |
|------|------|------|
| 混淆字符串 | 10-20 | Base64 编码的命令、过度的字符串拼接 |
| 下载并执行 | 15-25 | `curl/wget` 管道到 `bash/sh`、`Invoke-WebRequest` + `Invoke-Expression` |
| 反向 Shell | 20-30 | 已知的反向 Shell 模式（`/dev/tcp`、`nc -e`、`bash -i`） |
| 凭据访问 | 10-15 | 读取 `/etc/shadow`、浏览器凭据存储、Keychain |
| 持久化机制 | 10-15 | 添加 cron 任务、systemd 服务、注册表键 |

### 不支持的文件

不匹配任何已知魔数的文件仍然会检查哈希和 YARA 数据库。启发式分析不适用于未知文件类型。常见的例子包括：

- 原始二进制数据
- 没有公开魔数的专有格式
- 加密文件（除非容器格式可被识别）

这些文件在扫描报告中显示为 `type: unknown`，仅接受哈希和 YARA 扫描。

### 下一步

- [启发式分析](#heuristics) —— 各文件类型的详细启发式检查
- [YARA 规则](#yara-rules) —— 针对特定文件格式结构的规则
- [文件与目录扫描](/zh/sd/scanning/#file-scan) —— 实际文件扫描操作
- [检测引擎概览](/zh/sd/detection/) —— 所有检测层如何协同工作
