---
title: 扫描功能
---

# 扫描功能

---

## 文件与目录扫描 {#file-scan}

`sd scan` 命令是检查文件和目录中恶意软件的主要方式。它会将每个文件送入多层检测流水线——哈希匹配、YARA 规则和启发式分析——并为每个文件给出检测结论。

### 基本用法

扫描单个文件：

```bash
sd scan /path/to/file
```

扫描目录（默认不递归）：

```bash
sd scan /home/user/downloads
```

递归扫描目录及其所有子目录：

```bash
sd scan /home --recursive
```

### 命令选项

| 选项 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--recursive` | `-r` | 关闭 | 递归扫描子目录 |
| `--json` | `-j` | 关闭 | 以 JSON 格式输出结果 |
| `--threads` | `-t` | CPU 核心数 | 并行扫描线程数 |
| `--auto-quarantine` | `-q` | 关闭 | 自动隔离检测到的威胁 |
| `--remediate` | | 关闭 | 尝试自动修复（根据策略删除/隔离） |
| `--exclude` | `-e` | 无 | 排除文件或目录的 Glob 模式 |
| `--report` | | 无 | 将扫描报告写入指定路径 |
| `--max-size-mb` | | 100 | 跳过超过此大小（MB）的文件 |
| `--no-yara` | | 关闭 | 跳过 YARA 规则扫描 |
| `--no-heuristics` | | 关闭 | 跳过启发式分析 |
| `--min-severity` | | `suspicious` | 最低报告级别（`suspicious` 或 `malicious`） |

### 检测流程

`sd scan` 处理文件时，按顺序通过检测流水线：

```
文件 → 魔数检测 → 判定文件类型
  │
  ├─ 第 1 层：SHA-256 哈希查找（LMDB）
  │   命中 → MALICIOUS（即时完成，每文件约 1μs）
  │
  ├─ 第 2 层：YARA-X 规则扫描（38,800+ 规则）
  │   命中 → MALICIOUS 并附带规则名
  │
  ├─ 第 3 层：启发式分析（按文件类型区分）
  │   评分 ≥ 60 → MALICIOUS
  │   评分 30-59 → SUSPICIOUS
  │   评分 < 30 → CLEAN
  │
  └─ 结果聚合 → 取最高威胁等级
```

流水线支持短路：如果哈希匹配命中，该文件将跳过 YARA 和启发式分析。这使得扫描大目录非常快——大多数干净文件在哈希层就能在微秒内完成判定。

### 输出格式

#### 人类可读（默认）

```bash
sd scan /home/user/downloads --recursive
```

```
SD Scan Report
==================
Scanned: 3,421 files (1.2 GB)
Skipped: 14 files (exceeded max size)
Threats: 3 (2 malicious, 1 suspicious)

  [MALICIOUS] /home/user/downloads/invoice.exe
    Layer:   Hash match (SHA-256)
    Source:  MalwareBazaar
    Family:  Emotet
    SHA-256: e3b0c44298fc1c149afbf4c8996fb924...

  [MALICIOUS] /home/user/downloads/patch.scr
    Layer:   YARA rule
    Rule:    win_ransomware_lockbit3
    Source:  ReversingLabs

  [SUSPICIOUS] /home/user/downloads/updater.bin
    Layer:   Heuristic analysis
    Score:   42/100
    Findings:
      - High section entropy: 7.91 (packed)
      - Suspicious API imports: VirtualAllocEx, WriteProcessMemory
      - Non-standard PE timestamp

Duration: 5.8s (589 files/s)
```

#### JSON 输出

```bash
sd scan /path --recursive --json
```

```json
{
  "scan_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "timestamp": "2026-03-21T14:30:00Z",
  "files_scanned": 3421,
  "files_skipped": 14,
  "total_bytes": 1288490188,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
      "md5": "d41d8cd98f00b204e9800998ecf8427e"
    }
  ],
  "duration_ms": 5800,
  "throughput_files_per_sec": 589
}
```

#### 报告文件

将结果写入文件以供存档：

```bash
sd scan /srv/web --recursive --report /var/log/sd/scan-report.json
```

### 排除模式

使用 `--exclude` 跳过匹配 Glob 模式的文件或目录。可指定多个模式：

```bash
sd scan /home --recursive \
  --exclude "*.log" \
  --exclude "node_modules/**" \
  --exclude ".git/**" \
  --exclude "/home/user/VMs/**"
```

::: tip 性能优化
排除 `node_modules`、`.git` 和虚拟机镜像等大型目录可以显著提升扫描速度。
:::

### 自动隔离

`--auto-quarantine` 标志会在扫描过程中将检测到的威胁移入隔离保管库：

```bash
sd scan /tmp --recursive --auto-quarantine
```

```
[MALICIOUS] /tmp/dropper.exe → Quarantined (QR-20260321-007)
```

被隔离的文件使用 AES-256 加密，存储在 `~/.local/share/sd/quarantine/` 中，无法被意外执行。详情请参阅[隔离区文档](/zh/sd/quarantine/)。

### 应用场景

#### CI/CD 流水线扫描

在部署前扫描构建产物：

```bash
sd scan ./dist --recursive --json --min-severity suspicious
```

使用退出码进行自动化：`0` = 无威胁，`1` = 发现威胁，`2` = 扫描出错。

#### Web 服务器每日扫描

定时对 Web 可访问目录进行夜间扫描：

```bash
sd scan /var/www /srv/uploads --recursive \
  --auto-quarantine \
  --report /var/log/sd/daily-$(date +%Y%m%d).json \
  --exclude "*.log"
```

#### 取证调查

以只读方式挂载磁盘镜像并扫描：

```bash
sudo mount -o ro /dev/sdb1 /mnt/evidence
sd scan /mnt/evidence --recursive --json --threads 1 --max-size-mb 500
```

::: warning 大规模扫描
扫描数百万文件时，请使用 `--threads` 控制资源占用，使用 `--max-size-mb` 跳过过大的文件以避免拖慢扫描。
:::

#### 家目录快速检查

快速扫描常见威胁位置：

```bash
sd scan ~/Downloads ~/Desktop /tmp --recursive
```

### 性能调优

| 文件数 | 大致耗时 | 说明 |
|--------|----------|------|
| 1,000 | < 1 秒 | 哈希层解决大部分文件 |
| 10,000 | 2-5 秒 | YARA 规则每文件增加约 0.3ms |
| 100,000 | 20-60 秒 | 取决于文件大小和类型 |
| 1,000,000+ | 5-15 分钟 | 建议使用 `--threads` 和 `--exclude` |

影响扫描速度的因素：

- **磁盘 I/O** —— SSD 的随机读取速度比 HDD 快 5-10 倍
- **文件大小分布** —— 大量小文件比少量大文件扫描更快
- **检测层** —— 仅哈希扫描（`--no-yara --no-heuristics`）速度最快
- **线程数** —— 在多核系统和高速存储上，更多线程能带来更好的性能

### 下一步

- [内存扫描](#memory-scan) —— 扫描运行中进程的内存
- [Rootkit 检测](#rootkit) —— 检查内核级威胁
- [USB 扫描](#usb-scan) —— 扫描可移动存储设备
- [检测引擎](/zh/sd/detection/) —— 各检测层的工作原理

---

## 进程内存扫描 {#memory-scan}

`sd scan-memory` 命令扫描运行中进程的内存，以检测无文件恶意软件、注入的 Shellcode 以及从不落盘的内存威胁。这对于捕获那些能够绕过传统文件扫描的高级威胁至关重要。

::: warning 运行要求
- **需要 root 权限** —— 内存扫描需要读取 `/proc/<pid>/mem`，这需要 root 或 `CAP_SYS_PTRACE` 权限。
- **仅支持 Linux** —— 进程内存扫描目前仅在 Linux 上支持。macOS 支持已在计划中。
:::

### 工作原理

进程内存扫描读取运行中进程的虚拟内存映射，并应用与文件扫描相同的检测流水线：

1. **枚举内存区域** —— 解析 `/proc/<pid>/maps` 以查找可读内存段（堆、栈、匿名映射、映射文件）。
2. **读取内存内容** —— 从 `/proc/<pid>/mem` 读取各个区域。
3. **YARA 规则扫描** —— 应用针对内存优化的 YARA 规则，检测 Shellcode 模式、注入的 DLL 以及已知的内存恶意软件签名。
4. **模式分析** —— 检查可疑模式，例如 RWX 内存区域、非文件支持映射中的 PE 头、已知的漏洞利用载荷等。

### 基本用法

扫描所有运行中的进程：

```bash
sudo sd scan-memory
```

按 PID 扫描指定进程：

```bash
sudo sd scan-memory --pid 1234
```

扫描多个指定进程：

```bash
sudo sd scan-memory --pid 1234 --pid 5678 --pid 9012
```

### 命令选项

| 选项 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--pid` | `-p` | 全部 | 仅扫描指定的进程 ID（可重复使用） |
| `--json` | `-j` | 关闭 | 以 JSON 格式输出结果 |
| `--exclude-pid` | | 无 | 排除指定 PID 的进程 |
| `--exclude-user` | | 无 | 排除指定用户的进程 |
| `--min-region-size` | | 4096 | 扫描的最小内存区域大小（字节） |
| `--skip-mapped-files` | | 关闭 | 跳过有文件支持的内存区域 |

### 输出示例

```bash
sudo sd scan-memory
```

```
SD Memory Scan Report
=========================
Processes scanned: 142
Memory regions scanned: 8,451
Total memory scanned: 4.2 GB

  [MALICIOUS] PID 3847 (svchost)
    Region:  0x7f4a00000000-0x7f4a00040000 (anon, RWX)
    Match:   YARA rule: memory_cobalt_strike_beacon
    Details: CobaltStrike Beacon shellcode detected in anonymous RWX mapping

  [SUSPICIOUS] PID 12045 (python3)
    Region:  0x7f8b10000000-0x7f8b10010000 (anon, RWX)
    Match:   Pattern analysis
    Details: Executable code in anonymous RWX region, possible shellcode injection

Duration: 12.4s
```

#### JSON 输出

```bash
sudo sd scan-memory --pid 3847 --json
```

```json
{
  "scan_type": "memory",
  "timestamp": "2026-03-21T15:00:00Z",
  "processes_scanned": 1,
  "regions_scanned": 64,
  "threats": [
    {
      "pid": 3847,
      "process_name": "svchost",
      "region_start": "0x7f4a00000000",
      "region_end": "0x7f4a00040000",
      "region_perms": "rwx",
      "region_type": "anonymous",
      "verdict": "malicious",
      "rule": "memory_cobalt_strike_beacon",
      "description": "CobaltStrike Beacon shellcode detected"
    }
  ]
}
```

### 使用场景

#### 应急响应

在活跃的安全事件调查中，扫描所有进程以定位被入侵的服务：

```bash
sudo sd scan-memory --json > /evidence/memory-scan-$(date +%s).json
```

#### 无文件恶意软件检测

现代恶意软件经常完全在内存中执行，不会写入磁盘。常见手法包括：

- **进程注入** —— 恶意软件通过 `ptrace` 或 `/proc/pid/mem` 写入将代码注入合法进程
- **反射式 DLL 加载** —— 直接从内存加载 DLL 而不接触文件系统
- **Shellcode 执行** —— 在 RWX 内存中分配并直接执行原始 Shellcode

`sd scan-memory` 通过以下指标检测这些模式：

| 指标 | 说明 |
|------|------|
| RWX 匿名映射 | 非文件支持内存中的可执行代码 |
| 内存中的 PE 头 | Linux 进程内存中出现 Windows PE 结构（跨平台载荷） |
| 已知 Shellcode 签名 | Metasploit、CobaltStrike、Sliver Beacon 模式 |
| 可疑系统调用桩 | 被 Hook 或修改的系统调用入口点 |

#### 服务器健康检查

在生产服务器上定期执行内存扫描：

```bash
# 添加到 cron：每 6 小时扫描一次
0 */6 * * * root /usr/local/bin/sd scan-memory --json --exclude-user nobody >> /var/log/sd/memory-scan.log 2>&1
```

::: tip 性能影响
内存扫描会读取进程内存，可能会短暂增加 I/O 负载。在生产服务器上，建议在低流量时段执行扫描，或排除非关键进程。
:::

### 局限性

- 内存扫描读取的是扫描时刻的进程内存快照。快速变化的内存区域可能产生不完整的结果。
- `scan-memory` 不扫描内核内存。如需内核级威胁检测，请使用 `sd check-rootkit`。
- 高度混淆或加密的内存载荷可能绕过 YARA 规则。模式分析层提供了辅助检测机制。

### 下一步

- [Rootkit 检测](#rootkit) —— 检测内核和用户空间 Rootkit
- [文件与目录扫描](#file-scan) —— 传统的文件扫描方式
- [YARA 规则](/zh/sd/detection/#yara-rules) —— 了解用于内存扫描的规则引擎
- [检测引擎](/zh/sd/detection/) —— 所有检测层如何协同工作

---

## Rootkit 检测 {#rootkit}

`sd check-rootkit` 命令执行深度系统完整性检查，以检测内核级和用户空间 Rootkit。Rootkit 是最危险的恶意软件类型之一，因为它们能够对标准系统工具隐藏自身存在，使得传统文件扫描器无法发现。

::: warning 运行要求
- **需要 root 权限** —— Rootkit 检测需要读取内核数据结构和系统内部信息。
- **仅支持 Linux** —— 此功能依赖 `/proc`、`/sys` 和 Linux 特有的内核接口。
:::

### 检测内容

SD 从多个维度检查 Rootkit 的存在：

#### 内核级检查

| 检查项 | 说明 |
|--------|------|
| 隐藏内核模块 | 对比 `/proc/modules` 中加载的模块与 `sysfs` 条目，查找不一致 |
| 系统调用表 Hook | 验证系统调用表条目是否与已知正常的内核符号一致 |
| `/proc` 不一致 | 检测对 `/proc` 隐藏但通过其他接口可见的进程 |
| 内核符号篡改 | 检查关键内核结构中的函数指针是否被修改 |
| 中断描述符表 | 验证 IDT 条目是否有异常修改 |

#### 用户空间检查

| 检查项 | 说明 |
|--------|------|
| 隐藏进程 | 将 `readdir(/proc)` 结果与暴力 PID 枚举进行交叉比对 |
| LD_PRELOAD 注入 | 检查通过 `LD_PRELOAD` 或 `/etc/ld.so.preload` 加载的恶意共享库 |
| 系统命令替换 | 验证关键系统二进制文件（`ls`、`ps`、`netstat`、`ss`、`lsof`）的完整性 |
| 隐藏文件 | 检测通过拦截 `getdents` 系统调用而隐藏的文件 |
| 可疑 cron 条目 | 扫描 crontab 中是否存在混淆或编码的命令 |
| Systemd 服务篡改 | 检查是否存在未授权或被修改的 systemd 单元 |
| SSH 后门 | 查找未授权的 SSH 密钥、被修改的 `sshd_config` 或被篡改的 `sshd` 二进制文件 |
| 网络监听 | 识别 `ss`/`netstat` 未显示的隐藏网络套接字 |

### 基本用法

执行完整的 Rootkit 检查：

```bash
sudo sd check-rootkit
```

输出示例：

```
SD Rootkit Check
====================
System: Linux 6.12.48 x86_64
Checks: 14 performed

Kernel Checks:
  [PASS] Kernel module list consistency
  [PASS] System call table integrity
  [PASS] /proc filesystem consistency
  [PASS] Kernel symbol verification
  [PASS] Interrupt descriptor table

Userspace Checks:
  [PASS] Hidden process detection
  [WARN] LD_PRELOAD check
    /etc/ld.so.preload exists with entry: /usr/lib/libfakeroot.so
  [PASS] Critical binary integrity
  [PASS] Hidden file detection
  [PASS] Cron entry audit
  [PASS] Systemd service audit
  [PASS] SSH configuration check
  [PASS] Network listener verification
  [PASS] /dev suspicious entries

Summary: 13 passed, 1 warning, 0 critical
```

### 命令选项

| 选项 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--json` | `-j` | 关闭 | 以 JSON 格式输出结果 |
| `--kernel-only` | | 关闭 | 仅执行内核级检查 |
| `--userspace-only` | | 关闭 | 仅执行用户空间检查 |
| `--baseline` | | 无 | 用于比对的基线文件路径 |
| `--save-baseline` | | 无 | 将当前状态保存为基线 |

### 基线对比

为了持续监控，可以创建已知正常系统状态的基线，并在后续检查中与之对比：

```bash
# 在已知干净的系统上创建基线
sudo sd check-rootkit --save-baseline /etc/sd/rootkit-baseline.json

# 后续检查与基线对比
sudo sd check-rootkit --baseline /etc/sd/rootkit-baseline.json
```

基线记录了内核模块列表、系统调用表哈希、关键二进制文件校验和以及网络监听状态。任何偏差都会触发告警。

### JSON 输出

```bash
sudo sd check-rootkit --json
```

```json
{
  "timestamp": "2026-03-21T16:00:00Z",
  "system": {
    "kernel": "6.12.48",
    "arch": "x86_64",
    "hostname": "web-server-01"
  },
  "checks": [
    {
      "name": "kernel_modules",
      "category": "kernel",
      "status": "pass",
      "details": "142 modules, all consistent"
    },
    {
      "name": "ld_preload",
      "category": "userspace",
      "status": "warning",
      "details": "/etc/ld.so.preload contains: /usr/lib/libfakeroot.so",
      "recommendation": "Verify this entry is expected. Remove if unauthorized."
    }
  ],
  "summary": {
    "total": 14,
    "passed": 13,
    "warnings": 1,
    "critical": 0
  }
}
```

### 示例：检测内核模块 Rootkit

当 Rootkit 隐藏了一个内核模块时，`sd check-rootkit` 会检测到不一致：

```
Kernel Checks:
  [CRITICAL] Kernel module list consistency
    Module found in /sys/module/ but missing from /proc/modules:
      - syskit (size: 45056, loaded at: 0xffffffffc0a00000)
    This is a strong indicator of a hidden kernel module rootkit.
    Recommendation: Boot from trusted media and investigate.
```

::: warning 严重发现
Rootkit 检查中的 `CRITICAL` 发现应视为严重安全事件。不要在可能已被入侵的系统上尝试修复。应立即隔离机器，并从可信介质启动进行调查。
:::

### 定期检查调度

将 Rootkit 检查添加到日常监控流程中：

```bash
# Cron：每 4 小时检查一次
0 */4 * * * root /usr/local/bin/sd check-rootkit --json >> /var/log/sd/rootkit-check.log 2>&1
```

### 下一步

- [内存扫描](#memory-scan) —— 检测运行中进程的内存威胁
- [文件与目录扫描](#file-scan) —— 传统的文件扫描方式
- [USB 扫描](#usb-scan) —— 可移动存储设备连接时自动扫描
- [检测引擎](/zh/sd/detection/) —— 所有检测层概览

---

## USB 设备扫描 {#usb-scan}

`sd scan-usb` 命令检测已连接的可移动 USB 存储设备并扫描其内容中的恶意软件。这对于 USB 驱动器作为常见恶意软件传播媒介的环境至关重要，例如隔离网络、共享工作站和工业控制系统。

### 工作原理

`sd scan-usb` 调用时执行以下步骤：

1. **设备发现** —— 通过 `/sys/block/` 枚举块设备，识别可移动设备（USB 大容量存储）。
2. **挂载检测** —— 检查设备是否已挂载。如果未挂载，可选择以只读模式将其挂载到临时目录。
3. **全面扫描** —— 对设备上的所有文件运行完整的检测流水线（哈希匹配、YARA 规则、启发式分析）。
4. **输出报告** —— 生成包含每个文件检测结论的扫描报告。

::: tip 自动挂载
默认情况下，`sd scan-usb` 扫描已挂载的设备。使用 `--auto-mount` 可自动以只读模式挂载未挂载的 USB 设备进行扫描。
:::

### 基本用法

扫描所有已连接的 USB 存储设备：

```bash
sd scan-usb
```

输出示例：

```
SD USB Scan
===============
Detected USB devices:
  /dev/sdb1 → /media/user/USB_DRIVE (vfat, 16 GB)

Scanning /media/user/USB_DRIVE...
Scanned: 847 files (2.1 GB)
Threats: 1

  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe
    Layer:   YARA rule
    Rule:    win_worm_usb_spreader
    Details: USB worm with autorun.inf exploitation

Duration: 4.2s
```

### 命令选项

| 选项 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--auto-quarantine` | `-q` | 关闭 | 自动隔离检测到的威胁 |
| `--auto-mount` | | 关闭 | 以只读模式挂载未挂载的 USB 设备 |
| `--device` | `-d` | 全部 | 仅扫描指定设备（如 `/dev/sdb1`） |
| `--json` | `-j` | 关闭 | 以 JSON 格式输出结果 |
| `--eject-after` | | 关闭 | 扫描后安全弹出设备 |
| `--max-size-mb` | | 100 | 跳过超过此大小的文件 |

### 自动隔离

自动隔离在 USB 设备上发现的威胁：

```bash
sd scan-usb --auto-quarantine
```

```
Scanning /media/user/USB_DRIVE...
  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe → Quarantined (QR-20260321-012)
  [MALICIOUS] /media/user/USB_DRIVE/.hidden/payload.bin → Quarantined (QR-20260321-013)

Threats quarantined: 2
Safe to use: Review remaining files before opening.
```

::: warning 重要提示
使用 `--auto-quarantine` 进行 USB 扫描时，恶意文件会被移入宿主机上的本地隔离保管库，而非从 USB 设备上删除。USB 上的原始文件仍然存在，除非同时使用 `--remediate`。
:::

### 扫描指定设备

如果连接了多个 USB 设备，可以扫描指定的设备：

```bash
sd scan-usb --device /dev/sdb1
```

列出检测到的 USB 设备而不扫描：

```bash
sd scan-usb --list
```

```
Detected USB storage devices:
  1. /dev/sdb1  Kingston DataTraveler  16 GB  vfat  Mounted: /media/user/USB_DRIVE
  2. /dev/sdc1  SanDisk Ultra          64 GB  exfat Not mounted
```

### JSON 输出

```bash
sd scan-usb --json
```

```json
{
  "scan_type": "usb",
  "timestamp": "2026-03-21T17:00:00Z",
  "devices": [
    {
      "device": "/dev/sdb1",
      "label": "USB_DRIVE",
      "filesystem": "vfat",
      "size_gb": 16,
      "mount_point": "/media/user/USB_DRIVE",
      "files_scanned": 847,
      "threats": [
        {
          "path": "/media/user/USB_DRIVE/autorun.exe",
          "verdict": "malicious",
          "layer": "yara",
          "rule": "win_worm_usb_spreader"
        }
      ]
    }
  ]
}
```

### 常见 USB 威胁

USB 设备经常被用于传播以下类型的恶意软件：

| 威胁类型 | 说明 | 检测层 |
|----------|------|--------|
| 自动运行蠕虫 | 利用 `autorun.inf` 在 Windows 上自动执行 | YARA 规则 |
| USB 投放器 | 伪装的可执行文件（如 `document.pdf.exe`） | 启发式 + YARA |
| BadUSB 载荷 | 针对 HID 模拟攻击的脚本 | 文件分析 |
| 勒索软件载体 | 复制时激活的加密载荷 | 哈希 + YARA |
| 数据窃取工具 | 设计用于收集和提取数据的工具 | 启发式分析 |

### 与实时监控集成

你可以将 USB 扫描与 `sd monitor` 守护进程结合，在 USB 设备连接时自动扫描：

```bash
sd monitor --watch-usb /home /tmp
```

这会启动实时文件监控并添加 USB 自动扫描功能。当通过 udev 检测到新的 USB 设备时，会自动执行扫描。

::: tip 自助终端模式
对于公共终端或共享工作站，可以将 `--watch-usb` 与 `--auto-quarantine` 结合使用，无需用户干预即可自动消除 USB 设备带来的威胁。
:::

### 下一步

- [文件与目录扫描](#file-scan) —— `sd scan` 完整参考
- [内存扫描](#memory-scan) —— 扫描运行中进程的内存
- [Rootkit 检测](#rootkit) —— 检查系统级威胁
- [检测引擎](/zh/sd/detection/) —— 多层流水线的工作原理
