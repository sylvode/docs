---
title: 安装
description: 通过安装脚本、Homebrew、Scoop、源码构建或 Docker 在 Linux、macOS 或 Windows 上安装 SD v0.3.0。
---
# 安装

SD（`v0.3.0`）支持五种安装方式，请选择最适合你工作流程的方法。

::: tip 推荐
**安装脚本**是最快的上手方式。在 Linux 上使用 `sudo bash` 会进行系统级安装并在 `/etc/prx-sd` 启用默认系统防护；不使用 `sudo` 则仅安装扫描器到 `~/.local/bin`。
:::

## 前置条件

| 要求 | 最低配置 | 说明 |
|------|----------|------|
| 操作系统 | Linux（x86_64、aarch64）、macOS（12+）、Windows（x86_64） | Windows 可通过 Scoop 安装；Linux 独占特性见下方说明 |
| 磁盘空间 | 200 MB | 二进制文件约 50 MB + 签名数据库约 150 MB |
| 内存 | 512 MB | 扫描大目录建议 2 GB 以上 |
| Rust（仅源码构建） | 1.98 | Edition 2024；脚本、Homebrew、Scoop 或 Docker 安装不需要 |
| Git（仅源码构建） | 2.30+ | 用于克隆仓库 |
| Docker（仅 Docker 安装） | 20.10+ | 或 Podman 3.0+ |

## 方式一：安装脚本（推荐）

在 Linux 上使用 `sudo bash` 会执行系统级安装并开启默认系统防护（配置位于 `/etc/prx-sd`）；传入 `--no-protection` 可安装但默认关闭系统防护。非 root 直接使用 `bash` 运行仅会将扫描器安装到 `~/.local/bin`：

```bash
# Linux 系统级安装并开启默认防护（/etc/prx-sd）
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | sudo bash

# Linux 系统级安装但关闭默认防护
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | sudo bash -s -- --no-protection

# 非 root 用户安装（仅扫描器，安装到 ~/.local/bin）
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

安装指定版本：

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash -s -- --version v0.3.0
```

脚本支持以下环境变量：

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `INSTALL_DIR` | `/usr/local/bin` | 自定义安装目录 |
| `VERSION` | `latest` | 指定发行版本号 |
| `ARCH` | 自动检测 | 覆盖架构（`x86_64`、`aarch64`） |

## 方式二：Homebrew（macOS / Linux）

使用 Sylvode 官方 Tap 安装：

```bash
brew install sylvode/tap/sd
```

## 方式三：Scoop（Windows）

在 Windows 上添加 Sylvode Scoop bucket 并安装：

```powershell
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd
```

## 方式四：源码构建

::: warning 请勿从 crates.io 安装 `sd`
crates.io 上的 `sd` 是无关的文本替换工具（`chmln/sd`），并非 Sylvode SD。请始终通过 `install.sh`、Homebrew（`sylvode/tap/sd`）、Scoop（`sylvode/scoop-bucket`）或克隆 `github.com/sylvode/sd` 源码构建安装。
:::

克隆仓库并以 release 模式构建（需要 Rust `1.98+`）：

```bash
git clone https://github.com/sylvode/sd.git
cd sd
cargo build --release
```

二进制文件位于 `target/release/sd`。将其复制到 PATH：

```bash
sudo cp target/release/sd /usr/local/bin/sd
```

::: warning 构建依赖
在 Debian/Ubuntu 上可能需要：
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
在 macOS 上需要 Xcode Command Line Tools：
```bash
xcode-select --install
```
:::

### 构建选项

| Feature 标志 | 默认 | 说明 |
|-------------|------|------|
| *（默认）* | 启用 | 哈希匹配、YARA-X、启发式分析、AI 模型静态检查、`sd tui` 终端界面 |
| `ebpf` | 禁用 | Linux eBPF 内核级运行时监控（`--features ebpf`） |

在 Linux 上启用 eBPF 运行时遥测支持进行构建：

```bash
cargo build --release --features ebpf
```

::: info 可选 ML 推理与终端界面说明
- **交互界面：** `sd tui` 已内置于默认 `sd` 二进制文件中，不存在单独的桌面 GUI 编译选项。
- **ONNX ML 推理：** ONNX 推理是 `prx-sd-heuristic` 库 crate 的可选特性（`onnx`），而非 `sd` CLI 的编译特性标志。
:::

## 方式五：Docker

拉取官方 Docker 镜像：

```bash
docker pull ghcr.io/sylvode/sd:latest
```

通过挂载目标目录进行扫描：

```bash
docker run --rm -v /path/to/scan:/scan ghcr.io/sylvode/sd:latest scan /scan --recursive
```

实时监控可以作为守护进程运行：

```bash
docker run -d \
  --name sd \
  --restart unless-stopped \
  -v /home:/watch/home:ro \
  -v /tmp:/watch/tmp:ro \
  ghcr.io/sylvode/sd:latest \
  monitor /watch/home /watch/tmp
```

::: tip Docker Compose
仓库根目录提供了 `docker-compose.yml`，用于生产环境部署并支持自动签名更新。
:::

## 平台说明

### Linux

SD 可在任何现代 Linux 发行版上运行。实时监控使用 `inotify` 子系统。对于大型目录树，可能需要增加监控数量限制：

```bash
echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

Rootkit 检测和内存扫描需要 root 权限。

### macOS

SD 在 macOS 上使用 FSEvents 进行实时监控。支持 Apple Silicon（aarch64）和 Intel（x86_64），安装脚本会自动检测你的架构。

::: warning macOS Gatekeeper
如果 macOS 阻止运行二进制文件，请移除隔离属性：
```bash
xattr -d com.apple.quarantine /usr/local/bin/sd
```
:::

### Windows (WSL2)

SD 使用 Linux 二进制文件在 WSL2 内运行。请先安装 WSL2 并选择一个 Linux 发行版，然后按照 Linux 安装步骤操作。原生 Windows 支持计划在后续版本中推出。

## 验证安装

安装完成后，验证 `sd` 是否正常工作：

```bash
sd --version
```

预期输出：

```
sd 0.3.0
```

查看完整的系统状态，包括签名数据库信息：

```bash
sd info
```

该命令会显示已安装的版本、签名数量、YARA 规则数量和数据库路径。

## 卸载

### 脚本 / 源码安装

```bash
# 删除二进制文件
sudo rm -f /usr/local/bin/sd
rm -f ~/.local/bin/sd

# 删除签名数据库和配置
rm -rf ~/.prx-sd ~/.sd
```

### Docker

```bash
docker stop sd && docker rm sd
docker rmi ghcr.io/sylvode/sd:latest
```

## 下一步

- [快速开始](#quickstart) —— 5 分钟内开始扫描
- [文件与目录扫描](/zh/sd/scanning/#file-scan) —— `sd scan` 命令完整参考
- [检测引擎概览](/zh/sd/detection/) —— 了解多层检测流水线

---

## 快速开始 {#quickstart}

本指南将带你从零开始，在 5 分钟内完成首次恶意软件扫描。完成后，你将拥有已安装的 SD、最新的签名数据库以及运行中的实时监控。

::: tip 前置条件
你需要一台安装了 `curl` 的 Linux 或 macOS 系统。其他安装方式和平台详情请参阅[安装指南](/zh/sd/getting-started/installation)。
:::

### 第 1 步：安装 SD

使用安装脚本下载并安装最新发行版：

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

验证安装：

```bash
sd --version
```

你应该看到如下输出：

```
sd 0.3.0
```

### 第 2 步：更新签名数据库

SD 自带内置黑名单，但你需要下载最新的威胁情报才能获得完整防护。`update` 命令会从所有已配置的来源获取哈希签名和 YARA 规则：

```bash
sd update
```

预期输出：

```
[INFO] Updating hash signatures...
[INFO]   MalwareBazaar: 12,847 hashes (last 48h)
[INFO]   URLhaus: 8,234 hashes
[INFO]   Feodo Tracker: 1,456 hashes
[INFO]   ThreatFox: 5,891 hashes
[INFO] Updating YARA rules...
[INFO]   Built-in rules: 64
[INFO]   Yara-Rules/rules: 12,400
[INFO]   Neo23x0/signature-base: 8,200
[INFO]   ReversingLabs: 9,500
[INFO]   ESET IOC: 3,800
[INFO]   InQuest: 4,836
[INFO] Signature database updated successfully.
[INFO] Total: 28,428 hashes, 38,800 YARA rules
```

::: tip 完整更新
如需包含完整的 VirusShare 数据库（20M+ MD5 哈希），请运行：
```bash
sd update --full
```
耗时较长，但提供最大的哈希覆盖范围。
:::

### 第 3 步：扫描文件或目录

扫描单个可疑文件：

```bash
sd scan /path/to/suspicious_file
```

递归扫描整个目录：

```bash
sd scan /home --recursive
```

目录无威胁时的输出示例：

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 0
Status:  CLEAN

Duration: 2.3s
```

发现威胁时的输出示例：

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 2

  [MALICIOUS] /home/user/downloads/invoice.exe
    Match: SHA-256 hash (MalwareBazaar)
    Family: Emotet
    Action: None (use --auto-quarantine to isolate)

  [SUSPICIOUS] /home/user/downloads/tool.bin
    Match: Heuristic analysis
    Score: 45/100
    Findings: High entropy (7.8), UPX packed
    Action: None

Duration: 3.1s
```

### 第 4 步：查看结果并采取措施

生成详细的 JSON 报告，适用于自动化处理或日志采集：

```bash
sd scan /home --recursive --json
```

```json
{
  "scan_id": "a1b2c3d4",
  "timestamp": "2026-03-21T10:00:00Z",
  "files_scanned": 1847,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "detection_layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924..."
    }
  ],
  "duration_ms": 3100
}
```

在扫描时自动隔离检测到的威胁：

```bash
sd scan /home --recursive --auto-quarantine
```

被隔离的文件会被移动到一个安全的加密目录中。你可以查看和恢复它们：

```bash
# 列出隔离区文件
sd quarantine list

# 通过隔离 ID 恢复文件
sd quarantine restore QR-20260321-001
```

::: warning 隔离区
隔离区中的文件经过加密，无法被意外执行。仅在确认文件为误报时才使用 `sd quarantine restore` 恢复。
:::

### 第 5 步：启用实时监控

启动实时监控以监视目录中新增或修改的文件：

```bash
sd monitor /home /tmp /var/www
```

监控在前台运行，当文件被创建或修改时立即扫描：

```
[INFO] Monitoring 3 directories...
[INFO] Press Ctrl+C to stop.
[2026-03-21 10:05:32] SCAN /home/user/downloads/update.bin → CLEAN
[2026-03-21 10:07:15] SCAN /tmp/payload.sh → [MALICIOUS] YARA: linux_backdoor_reverse_shell
```

将监控作为后台服务运行：

```bash
# 安装并启动 systemd 服务
sd service install
sd service start

# 检查服务状态
sd service status
```

### 当前状态一览

完成以上步骤后，你的系统具备了以下能力：

| 组件 | 状态 |
|------|------|
| `sd` 二进制文件 | 已安装到 PATH |
| 哈希数据库 | 28,000+ SHA-256/MD5 哈希存储于 LMDB |
| YARA 规则 | 来自 8 个来源的 38,800+ 规则 |
| 实时监控 | 正在监视指定目录 |

### 下一步

- [文件与目录扫描](/zh/sd/scanning/#file-scan) —— 了解 `sd scan` 的所有选项，包括线程数、排除规则和大小限制
- [内存扫描](/zh/sd/scanning/#memory-scan) —— 扫描运行中进程的内存以发现内存威胁
- [Rootkit 检测](/zh/sd/scanning/#rootkit) —— 检查内核级和用户空间 Rootkit
- [检测引擎](/zh/sd/detection/) —— 了解多层流水线的工作原理
- [YARA 规则](/zh/sd/detection/#yara-rules) —— 了解规则来源和自定义规则
