---
title: 威胁情报概览
description: SD 签名数据库架构，涵盖哈希签名、YARA 规则、IOC 数据源和 ClamAV 集成。
---
# 威胁情报概览

SD 从多个开源和社区来源聚合威胁情报，统一存储到本地数据库中。这种多层次方案确保了广泛的覆盖面 -- 从已知恶意软件哈希到行为模式规则，再到网络失陷指标。

## 签名分类

SD 将威胁情报分为四大类：

| 分类 | 来源数 | 数量 | 查询速度 | 存储空间 |
|------|--------|------|----------|----------|
| **哈希签名** | 7 个 | 数百万条 SHA-256/MD5 | O(1) LMDB 查找 | 约 500 MB |
| **YARA 规则** | 8 个 | 38,800+ 条规则 | 模式匹配 | 约 15 MB |
| **IOC 数据源** | 5 个 | 585,000+ 个指标 | Trie / 哈希表 | 约 25 MB |
| **ClamAV 数据库** | 1 个 | 11,000,000+ 条签名 | ClamAV 引擎 | 约 300 MB |

### 哈希签名

最快的检测层。扫描时对每个文件计算哈希值，然后与本地 LMDB 数据库中已知的恶意文件哈希进行比对：

- **abuse.ch MalwareBazaar** -- 最近恶意软件样本的 SHA-256 哈希（48 小时滚动窗口）
- **abuse.ch URLhaus** -- 通过恶意 URL 分发的文件的 SHA-256 哈希
- **abuse.ch Feodo Tracker** -- 银行木马的 SHA-256 哈希（Emotet、Dridex、TrickBot）
- **abuse.ch ThreatFox** -- 社区提交的 SHA-256 IOC
- **abuse.ch SSL Blacklist** -- 恶意 SSL 证书的 SHA-1 指纹
- **VirusShare** -- 20,000,000+ 条 MD5 哈希（需使用 `--full` 更新）
- **内置黑名单** -- 硬编码的 EICAR 测试文件、WannaCry、NotPetya、Emotet 等哈希

### YARA 规则

通过代码模式、字符串和结构而非精确哈希来识别恶意软件的模式匹配规则。这能捕获恶意软件的变种和家族：

- **内置规则** -- 64 条精选规则，覆盖勒索软件、木马、后门、Rootkit、挖矿程序、Webshell
- **Yara-Rules/rules** -- 社区维护的规则，覆盖 Emotet、TrickBot、CobaltStrike、Mirai、LockBit
- **Neo23x0/signature-base** -- 高质量规则，覆盖 APT29、Lazarus、加密挖矿、Webshell
- **ReversingLabs YARA** -- 商业级开源规则，覆盖木马、勒索软件、后门
- **ESET IOC** -- APT 追踪规则，覆盖 Turla、Interception 等高级威胁
- **InQuest** -- 恶意文档专项规则（OLE、DDE 漏洞利用）
- **Elastic Security** -- Elastic 威胁研究团队的检测规则
- **Google GCTI** -- Google Cloud Threat Intelligence 的 YARA 规则

### IOC 数据源

用于检测与已知恶意基础设施连接的网络失陷指标：

- **IPsum** -- 聚合恶意 IP 信誉列表（多源评分）
- **FireHOL** -- 按威胁等级分类的精选 IP 黑名单
- **Emerging Threats** -- 从 Suricata/Snort 规则提取的 IP/域名 IOC
- **SANS ISC** -- 互联网风暴中心的每日可疑 IP 数据
- **URLhaus** -- 用于钓鱼和恶意软件分发的活跃恶意 URL

### ClamAV 数据库

可选集成 ClamAV 病毒数据库，提供最大规模的开源签名集：

- **main.cvd** -- 核心病毒签名
- **daily.cvd** -- 每日更新签名
- **bytecode.cvd** -- 字节码检测签名

## 数据目录结构

所有签名数据存储在 `~/.sd/signatures/` 下：

```
~/.sd/signatures/
  hashes/
    malware_bazaar.lmdb       # MalwareBazaar SHA-256
    urlhaus.lmdb              # URLhaus SHA-256
    feodo.lmdb                # Feodo Tracker SHA-256
    threatfox.lmdb            # ThreatFox IOCs
    virusshare.lmdb           # VirusShare MD5（仅 --full 模式）
    custom.lmdb               # 用户导入的哈希
  yara/
    builtin/                  # 内置规则（随二进制文件分发）
    community/                # 下载的社区规则
    custom/                   # 用户自定义规则
    compiled.yarc             # 预编译规则缓存
  ioc/
    ipsum.dat                 # IPsum IP 信誉
    firehol.dat               # FireHOL 黑名单
    et_compromised.dat        # Emerging Threats IP
    sans_isc.dat              # SANS ISC 可疑 IP
    urlhaus_urls.dat          # URLhaus 恶意 URL
  clamav/
    main.cvd                  # ClamAV 核心签名
    daily.cvd                 # ClamAV 每日更新
    bytecode.cvd              # ClamAV 字节码签名
  metadata.json               # 更新时间戳和版本信息
```

::: tip
使用 `sd info` 查看所有签名数据库的当前状态，包括来源数量、最后更新时间和磁盘占用。
:::

## 查询签名状态

```bash
sd info
```

```
SD Signature Database
  Hash signatures:    1,247,832 entries (7 sources)
  YARA rules:         38,847 rules (8 sources, 64 built-in)
  IOC indicators:     585,221 entries (5 sources)
  ClamAV signatures:  not installed
  Last updated:       2026-03-21 08:00:12 UTC
  Database version:   2026.0321.1
  Disk usage:         542 MB
```

## 后续步骤

- [更新签名](#update) -- 保持数据库为最新状态
- [签名来源](#sources) -- 每个来源的详细信息
- [导入哈希](#import) -- 添加自定义哈希黑名单
- [自定义 YARA 规则](#custom-rules) -- 编写和部署自定义规则

---

## 更新签名 {#update}

`sd update` 命令从所有已配置的来源下载最新的威胁签名。定期更新至关重要 -- 每隔几分钟就有新的恶意软件样本出现，过时的签名数据库会在防护中留下空白。

### 用法

```bash
sd update [OPTIONS]
```

### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--check-only` | | `false` | 仅检查可用更新，不下载 |
| `--force` | `-f` | `false` | 强制重新下载所有签名，忽略缓存 |
| `--source` | `-s` | all | 仅更新指定来源类别：`hashes`、`yara`、`ioc`、`clamav` |
| `--full` | | `false` | 包含大型数据集（VirusShare 2000 万+ MD5 哈希） |
| `--server-url` | | 官方 | 自定义更新服务器 URL |
| `--no-verify` | | `false` | 跳过 Ed25519 签名验证（不推荐） |
| `--timeout` | `-t` | `300` | 每个来源的下载超时时间（秒） |
| `--parallel` | `-p` | `4` | 并行下载数 |
| `--quiet` | `-q` | `false` | 抑制进度输出 |

### 更新流程

#### 更新步骤

```
sd update
  1. 从更新服务器获取 metadata.json
  2. 比较本地版本与远程版本
  3. 对每个过期的来源：
     a. 下载增量差异包（如无差异包则下载完整文件）
     b. 验证 Ed25519 签名
     c. 应用到本地数据库
  4. 重新编译 YARA 规则
  5. 更新本地 metadata.json
```

#### 增量更新

SD 使用增量更新以最小化带宽消耗：

| 来源类型 | 更新方式 | 典型大小 |
|----------|----------|----------|
| 哈希数据库 | 差异包（新增 + 删除） | 50-200 KB |
| YARA 规则 | Git 风格补丁 | 10-50 KB |
| IOC 数据源 | 全量替换（文件较小） | 1-5 MB |
| ClamAV | cdiff 增量更新 | 100-500 KB |

当增量更新不可用时（首次安装、数据损坏或使用 `--force`），会下载完整数据库。

#### Ed25519 签名验证

每个下载的文件在应用前都会进行 Ed25519 签名验证，以防范：

- **篡改** -- 被修改的文件会被拒绝
- **损坏** -- 不完整的下载会被检测到
- **重放攻击** -- 旧签名无法被重放（时间戳校验）

签名公钥在编译时嵌入 `sd` 二进制文件中。

::: warning
切勿在生产环境中使用 `--no-verify`。签名验证的存在是为了防止通过被入侵的更新服务器或中间人攻击实施的供应链攻击。
:::

### 检查更新

查看可用更新而不下载：

```bash
sd update --check-only
```

```
Checking for updates...
  MalwareBazaar:    update available (v2026.0321.2, +847 hashes)
  URLhaus:          up to date (v2026.0321.1)
  Feodo Tracker:    update available (v2026.0321.3, +12 hashes)
  ThreatFox:        up to date (v2026.0321.1)
  YARA Community:   update available (v2026.0320.1, +3 rules)
  IOC Feeds:        update available (v2026.0321.1, +1,204 indicators)
  ClamAV:           not configured

3 sources have updates available.
Run 'sd update' to download.
```

### 自定义更新服务器

适用于隔离网络环境或运行私有镜像的组织：

```bash
sd update --server-url https://signatures.internal.corp/sd
```

在 `config.toml` 中永久设置服务器：

```toml
[update]
server_url = "https://signatures.internal.corp/sd"
interval_hours = 6
auto_update = true
```

::: tip
使用 `sd-mirror` 工具搭建本地签名镜像。详见[自托管指南](https://github.com/Sylvode/sd-signatures)。
:::

### Shell 脚本替代方案

对于未安装 `sd` 的系统，可使用随附的 shell 脚本：

```bash
# 标准更新（哈希 + YARA）
./tools/update-signatures.sh

# 完整更新（含 VirusShare）
./tools/update-signatures.sh --full

# 仅更新哈希
./tools/update-signatures.sh --source hashes

# 仅更新 YARA 规则
./tools/update-signatures.sh --source yara
```

### 示例

```bash
# 标准更新
sd update

# 强制全量重新下载
sd update --force

# 仅更新 YARA 规则
sd update --source yara

# 完整更新（含 VirusShare，下载量较大）
sd update --full

# 静默模式，适合 cron 任务
sd update --quiet

# 先查看可用更新
sd update --check-only

# 使用自定义服务器并增大并行数
sd update --server-url https://mirror.example.com --parallel 8
```

### 自动更新

#### 通过 sd daemon

守护进程自动处理更新。配置更新间隔：

```bash
sd daemon start --update-hours 4
```

#### 通过 cron

```bash
# 每 6 小时更新一次签名
0 */6 * * * /usr/local/bin/sd update --quiet 2>&1 | logger -t sd
```

#### 通过 systemd 定时器

```ini
# /etc/systemd/system/sd-update.timer
[Unit]
Description=SD Signature Update Timer

[Timer]
OnCalendar=*-*-* 00/6:00:00
RandomizedDelaySec=900
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl enable --now sd-update.timer
```

### 后续步骤

- [签名来源](#sources) -- 每个威胁情报来源的详细信息
- [导入哈希](#import) -- 添加自定义哈希黑名单
- [守护进程](/zh/sd/realtime/#daemon) -- 自动后台更新
- [威胁情报概览](/zh/sd/signatures/) -- 数据库架构概览

---

## 签名来源 {#sources}

SD 从超过 20 个开源和社区来源聚合威胁情报。本页提供每个来源的详细信息，包括覆盖范围、更新频率和数据类型。

### abuse.ch 来源

abuse.ch 项目提供多个高质量、免费可用的威胁数据源：

| 来源 | 数据类型 | 内容 | 更新频率 | 许可证 |
|------|----------|------|----------|--------|
| **MalwareBazaar** | SHA-256 | 全球研究人员提交的恶意软件样本，48 小时滚动窗口。 | 每 5 分钟 | CC0 |
| **URLhaus** | SHA-256 | 通过分发恶意软件的 URL 关联的文件哈希，覆盖驱动下载、钓鱼载荷和漏洞利用工具包。 | 每小时 | CC0 |
| **Feodo Tracker** | SHA-256 | 银行木马和加载器：Emotet、Dridex、TrickBot、QakBot、BazarLoader、IcedID。 | 每 5 分钟 | CC0 |
| **ThreatFox** | SHA-256 | 社区提交的 IOC，覆盖多个恶意软件家族，包含文件哈希、域名和 IP。 | 每小时 | CC0 |
| **SSL Blacklist** | SHA-1（证书） | 僵尸网络 C2 服务器使用的 SSL 证书 SHA-1 指纹，用于网络 IOC 匹配。 | 每天 | CC0 |

::: tip
所有 abuse.ch 数据源无需注册或 API 密钥即可使用。SD 直接从公开 API 端点下载。
:::

### VirusShare

| 字段 | 详情 |
|------|------|
| **数据类型** | MD5 哈希 |
| **数量** | 20,000,000+ |
| **内容** | 最大的公开恶意软件哈希仓库之一。包含按编号列表文件组织的 MD5 哈希（VirusShare_00000.md5 到 VirusShare_00500+.md5）。 |
| **更新频率** | 定期添加新的列表文件 |
| **访问** | 免费（因下载量大需使用 `--full` 参数） |
| **许可证** | 非商业用途免费 |

::: warning
VirusShare 完整下载约 500 MB，导入需要较长时间。使用 `sd update --full` 包含该数据源，或使用 `sd update` 进行不含 VirusShare 的标准更新。
:::

### YARA 规则来源

| 来源 | 规则数量 | 关注领域 | 质量 |
|------|----------|----------|------|
| **内置规则** | 64 | 勒索软件、木马、后门、Rootkit、挖矿程序、Webshell，覆盖 Linux、macOS、Windows | SD 团队精选 |
| **Yara-Rules/rules** | 社区维护 | Emotet、TrickBot、CobaltStrike、Mirai、LockBit、APT | 社区维护 |
| **Neo23x0/signature-base** | 大量规则 | APT29、Lazarus Group、加密挖矿、Webshell、勒索软件家族 | 高质量，Florian Roth 维护 |
| **ReversingLabs YARA** | 商业级 | 木马、勒索软件、后门、黑客工具、漏洞利用 | 专业级，开源 |
| **Elastic Security** | 持续增长 | 覆盖 Windows、Linux、macOS 威胁的端点检测规则 | Elastic 威胁研究团队 |
| **Google GCTI** | 精选 | Google Cloud Threat Intelligence 的高置信度规则 | 极高质量 |
| **ESET IOC** | 精选 | APT 追踪：Turla、Interception、InvisiMole 等高级威胁 | APT 专项 |
| **InQuest** | 专项 | 恶意文档：OLE 漏洞利用、DDE 注入、宏恶意软件 | 文档专项 |

#### YARA 规则分类

合并后的规则集覆盖以下恶意软件分类：

| 分类 | 示例家族 | 平台覆盖 |
|------|----------|----------|
| 勒索软件 | WannaCry、LockBit、Conti、REvil、Akira、BlackCat | Windows、Linux |
| 木马 | Emotet、TrickBot、QakBot、Agent Tesla、RedLine | Windows |
| 后门 | CobaltStrike、Metasploit、ShadowPad、PlugX | 跨平台 |
| Rootkit | Reptile、Diamorphine、Horse Pill | Linux |
| 挖矿程序 | XMRig、CCMiner 变种 | 跨平台 |
| Webshell | China Chopper、WSO、b374k、c99、r57 | 跨平台 |
| APT | APT29、Lazarus、Turla、Sandworm、OceanLotus | 跨平台 |
| 漏洞利用 | EternalBlue、PrintNightmare、Log4Shell 载荷 | 跨平台 |
| 黑客工具 | Mimikatz、Rubeus、BloodHound、Impacket | Windows |
| 文档类 | 恶意 Office 宏、PDF 漏洞利用、RTF 漏洞利用 | 跨平台 |

### IOC 数据源

| 来源 | 指标类型 | 数量 | 内容 | 更新频率 |
|------|----------|------|------|----------|
| **IPsum** | IP 地址 | 150,000+ | 聚合自 50+ 个黑名单的恶意 IP 信誉列表，多级评分（根据引用列表数量分为 1-8 级）。 | 每天 |
| **FireHOL** | IP 地址 | 200,000+ | 按威胁等级（level1 到 level4）分类的精选 IP 黑名单，级别越高准入标准越严格。 | 每 6 小时 |
| **Emerging Threats** | IP 地址 | 100,000+ | 从 Suricata 和 Snort IDS 规则中提取的 IP，覆盖僵尸网络 C2、扫描、暴力破解、漏洞利用。 | 每天 |
| **SANS ISC** | IP 地址 | 50,000+ | 来自互联网风暴中心 DShield 传感器网络的可疑 IP。 | 每天 |
| **URLhaus (URLs)** | URL | 85,000+ | 用于恶意软件分发、钓鱼和漏洞利用投递的活跃恶意 URL。 | 每小时 |

### ClamAV 数据库

| 字段 | 详情 |
|------|------|
| **数据类型** | 多格式签名（哈希、字节码、正则、逻辑） |
| **数量** | 11,000,000+ 条签名 |
| **文件** | `main.cvd`（核心）、`daily.cvd`（每日更新）、`bytecode.cvd`（字节码规则） |
| **内容** | 最大的开源病毒签名数据库，覆盖病毒、木马、蠕虫、钓鱼、PUA。 |
| **更新频率** | 每天多次 |
| **访问** | 通过 freshclam 或直接下载免费获取 |

启用 ClamAV 集成：

```bash
# 导入 ClamAV 数据库
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

详见[导入哈希](#import)中的 ClamAV 导入说明。

### 来源配置

在 `config.toml` 中启用或禁用各个来源：

```toml
[signatures.sources]
malware_bazaar = true
urlhaus = true
feodo_tracker = true
threatfox = true
ssl_blacklist = true
virusshare = false          # 使用 sd update --full 启用
builtin_rules = true
yara_community = true
neo23x0 = true
reversinglabs = true
elastic = true
gcti = true
eset = true
inquest = true
ipsum = true
firehol = true
emerging_threats = true
sans_isc = true
clamav = false              # 导入 ClamAV 数据库后启用
```

### 后续步骤

- [更新签名](#update) -- 下载和更新所有来源
- [导入哈希](#import) -- 添加自定义哈希和 ClamAV 数据库
- [自定义 YARA 规则](#custom-rules) -- 编写自定义检测规则
- [威胁情报概览](/zh/sd/signatures/) -- 架构和数据目录布局

---

## 导入哈希 {#import}

SD 允许导入自定义哈希黑名单和 ClamAV 签名数据库，以便通过自有威胁情报或组织级黑名单扩展检测覆盖范围。

### 导入自定义哈希

#### 用法

```bash
sd import [OPTIONS] <FILE>
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--format` | `-f` | 自动检测 | 哈希格式：`sha256`、`sha1`、`md5`、`auto` |
| `--label` | `-l` | 文件名 | 导入集的标签名称 |
| `--replace` | | `false` | 替换具有相同标签的现有条目 |
| `--dry-run` | | `false` | 仅验证文件而不导入 |
| `--quiet` | `-q` | `false` | 抑制进度输出 |

#### 支持的哈希文件格式

SD 接受多种常见格式：

**纯列表** -- 每行一个哈希值：

```
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

**哈希加标签** -- 哈希值后跟空格和可选描述：

```
e3b0c44298fc1c149afbf4c8996fb924  empty_file
d7a8fbb307d7809469ca9abcb0082e4f  known_malware_sample
```

**CSV 格式** -- 带表头的逗号分隔格式：

```csv
hash,family,source
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855,Emotet,internal
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592,TrickBot,partner
```

**注释行** -- 以 `#` 开头的行会被忽略：

```
# 自定义黑名单 - 更新于 2026-03-21
# 来源：内部威胁狩猎团队
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

::: tip
哈希格式根据长度自动检测：32 字符 = MD5，40 字符 = SHA-1，64 字符 = SHA-256。如果自动检测失败，可使用 `--format` 手动指定。
:::

#### 导入示例

```bash
# 导入 SHA-256 黑名单
sd import threat_hashes.txt

# 指定格式和标签导入
sd import --format md5 --label "partner-feed-2026Q1" partner_hashes.txt

# 试运行以验证文件
sd import --dry-run suspicious_hashes.csv

# 替换现有的导入集
sd import --replace --label "daily-feed" today_hashes.txt
```

#### 导入输出

```
Importing hashes from threat_hashes.txt...
  Format:    SHA-256 (auto-detected)
  Label:     threat_hashes
  Total:     1,247 lines
  Valid:     1,203 hashes
  Skipped:   44 (duplicates: 38, invalid: 6)
  Imported:  1,203 new entries
  Database:  ~/.sd/signatures/hashes/custom.lmdb
```

### 导入 ClamAV 数据库

#### 用法

```bash
sd import-clamav [OPTIONS] <FILE>
```

#### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--type` | `-t` | 自动检测 | 数据库类型：`cvd`、`cld`、`hdb`、`hsb`、`auto` |
| `--quiet` | `-q` | `false` | 抑制进度输出 |

#### 支持的 ClamAV 格式

| 格式 | 扩展名 | 说明 |
|------|--------|------|
| **CVD** | `.cvd` | ClamAV 病毒数据库（压缩、已签名） |
| **CLD** | `.cld` | ClamAV 本地数据库（增量更新） |
| **HDB** | `.hdb` | MD5 哈希数据库（纯文本） |
| **HSB** | `.hsb` | SHA-256 哈希数据库（纯文本） |
| **NDB** | `.ndb` | 扩展签名格式（基于内容体） |

::: warning
CVD/CLD 文件可能非常大。仅 `main.cvd` 就包含超过 600 万条签名，导入后需要约 300 MB 磁盘空间。
:::

#### ClamAV 导入示例

```bash
# 导入 ClamAV 主数据库
sd import-clamav /var/lib/clamav/main.cvd

# 导入每日更新数据库
sd import-clamav /var/lib/clamav/daily.cvd

# 导入纯文本哈希数据库
sd import-clamav custom_sigs.hdb

# 导入 SHA-256 哈希数据库
sd import-clamav my_hashes.hsb
```

#### 配置 ClamAV 集成

要在 SD 中使用 ClamAV 签名：

1. 安装 freshclam（ClamAV 更新器）：

```bash
# Debian/Ubuntu
sudo apt install clamav

# macOS
brew install clamav

# Fedora/RHEL
sudo dnf install clamav-update
```

2. 下载数据库：

```bash
sudo freshclam
```

3. 导入到 SD：

```bash
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

4. 在配置中启用 ClamAV：

```toml
[signatures.sources]
clamav = true
```

### 管理已导入的哈希

查看已导入的哈希集：

```bash
sd info --imports
```

```
Custom Hash Imports:
  threat_hashes       1,203 SHA-256  imported 2026-03-21
  partner-feed-2026Q1   847 MD5      imported 2026-03-15
  daily-feed          2,401 SHA-256  imported 2026-03-21

ClamAV Imports:
  main.cvd            6,234,109 sigs  imported 2026-03-20
  daily.cvd           1,847,322 sigs  imported 2026-03-21
```

删除已导入的集：

```bash
sd import --remove --label "partner-feed-2026Q1"
```

### 后续步骤

- [自定义 YARA 规则](#custom-rules) -- 编写基于模式的检测规则
- [签名来源](#sources) -- 所有可用的威胁情报来源
- [更新签名](#update) -- 保持数据库为最新状态
- [威胁情报概览](/zh/sd/signatures/) -- 数据库架构

---

## 自定义 YARA 规则 {#custom-rules}

YARA 是一种专为恶意软件检测设计的模式匹配语言。SD 支持在内置规则和社区规则之外加载自定义 YARA 规则，让你可以针对特定的威胁场景创建检测逻辑。

### 规则文件位置

将自定义 YARA 规则放在 `~/.sd/yara/` 目录下：

```
~/.sd/yara/
  custom_ransomware.yar
  internal_threats.yar
  compliance_checks.yar
```

SD 在启动和签名更新时会加载该目录下所有 `.yar` 和 `.yara` 文件。规则会被编译为优化缓存（`compiled.yarc`）以提高扫描速度。

::: tip
支持子目录。可按类别组织规则以便于管理：
```
~/.sd/yara/
  ransomware/
    lockbit_variant.yar
    custom_encryptor.yar
  webshells/
    internal_webshell.yar
  compliance/
    pii_detection.yar
```
:::

### YARA 规则语法

一条 YARA 规则由三个部分组成：**meta**（元信息）、**strings**（字符串）和 **condition**（条件）。

#### 基本规则结构

```yara
rule Detect_CustomMalware : trojan
{
    meta:
        author = "Security Team"
        description = "Detects custom trojan used in targeted attack"
        severity = "high"
        date = "2026-03-21"
        reference = "https://internal.wiki/incident-2026-042"

    strings:
        $magic = { 4D 5A 90 00 }              // PE 头部（十六进制字节）
        $str1 = "cmd.exe /c" ascii nocase      // ASCII 字符串，不区分大小写
        $str2 = "powershell -enc" ascii nocase
        $str3 = "C:\\Users\\Public\\payload" wide  // UTF-16 字符串
        $mutex = "Global\\CustomMutex_12345"
        $regex = /https?:\/\/[a-z0-9]{8,12}\.onion/ // 正则表达式模式

    condition:
        $magic at 0 and
        (2 of ($str*)) and
        ($mutex or $regex)
}
```

#### 关键语法元素

| 元素 | 语法 | 说明 |
|------|------|------|
| 十六进制字符串 | `{ 4D 5A ?? 00 }` | 带通配符（`??`）的字节模式 |
| 文本字符串 | `"text" ascii` | 纯 ASCII 字符串 |
| 宽字符字符串 | `"text" wide` | UTF-16LE 编码字符串 |
| 不区分大小写 | `"text" nocase` | 匹配时忽略大小写 |
| 正则表达式 | `/pattern/` | 正则表达式模式 |
| 标签 | `rule Name : tag1 tag2` | 分类标签 |
| 文件大小 | `filesize < 1MB` | 基于文件大小的条件 |
| 入口点 | `entrypoint` | PE/ELF 入口点偏移 |
| 指定偏移 | `$str at 0x100` | 字符串在指定偏移处 |
| 范围内 | `$str in (0..1024)` | 字符串在字节范围内 |
| 计数 | `#str > 3` | 字符串出现次数 |

#### 严重级别

SD 读取 `severity` 元字段来确定威胁分类：

| 严重级别 | SD 判定 |
|----------|-------------|
| `critical` | MALICIOUS |
| `high` | MALICIOUS |
| `medium` | SUSPICIOUS |
| `low` | SUSPICIOUS |
| （未设置） | SUSPICIOUS |

### 规则示例

#### 检测可疑脚本

```yara
rule Suspicious_PowerShell_Download : script
{
    meta:
        author = "Security Team"
        description = "PowerShell script downloading and executing remote content"
        severity = "high"

    strings:
        $dl1 = "Invoke-WebRequest" ascii nocase
        $dl2 = "Net.WebClient" ascii nocase
        $dl3 = "DownloadString" ascii nocase
        $dl4 = "DownloadFile" ascii nocase
        $exec1 = "Invoke-Expression" ascii nocase
        $exec2 = "iex(" ascii nocase
        $exec3 = "Start-Process" ascii nocase
        $enc = "-EncodedCommand" ascii nocase
        $bypass = "-ExecutionPolicy Bypass" ascii nocase

    condition:
        filesize < 5MB and
        (any of ($dl*)) and
        (any of ($exec*) or $enc or $bypass)
}
```

#### 检测加密货币挖矿程序

```yara
rule Crypto_Miner_Strings : miner
{
    meta:
        author = "Security Team"
        description = "Detects cryptocurrency mining software"
        severity = "medium"

    strings:
        $pool1 = "stratum+tcp://" ascii
        $pool2 = "stratum+ssl://" ascii
        $pool3 = "pool.minexmr.com" ascii
        $pool4 = "xmrpool.eu" ascii
        $algo1 = "cryptonight" ascii nocase
        $algo2 = "randomx" ascii nocase
        $algo3 = "ethash" ascii nocase
        $wallet = /[48][0-9AB][1-9A-HJ-NP-Za-km-z]{93}/ ascii  // Monero 地址

    condition:
        (any of ($pool*)) or
        ((any of ($algo*)) and $wallet)
}
```

#### 检测 Webshell

```yara
rule PHP_Webshell_Generic : webshell
{
    meta:
        author = "Security Team"
        description = "Generic PHP webshell detection"
        severity = "critical"

    strings:
        $php = "<?php" ascii nocase
        $eval1 = "eval(" ascii nocase
        $eval2 = "assert(" ascii nocase
        $eval3 = "preg_replace" ascii nocase
        $input1 = "$_GET[" ascii
        $input2 = "$_POST[" ascii
        $input3 = "$_REQUEST[" ascii
        $input4 = "$_COOKIE[" ascii
        $cmd1 = "system(" ascii nocase
        $cmd2 = "passthru(" ascii nocase
        $cmd3 = "shell_exec(" ascii nocase
        $cmd4 = "exec(" ascii nocase
        $obf1 = "base64_decode" ascii nocase
        $obf2 = "str_rot13" ascii nocase
        $obf3 = "gzinflate" ascii nocase

    condition:
        $php and
        (any of ($eval*)) and
        (any of ($input*)) and
        (any of ($cmd*) or any of ($obf*))
}
```

### 测试规则

部署前验证你的规则：

```bash
# 编译检查规则文件（语法验证）
sd yara validate ~/.sd/yara/custom_ransomware.yar

# 对指定文件测试规则
sd yara test ~/.sd/yara/custom_ransomware.yar /path/to/sample

# 对样本目录测试所有自定义规则
sd yara test ~/.sd/yara/ /path/to/samples/ --recursive

# 仅使用自定义规则进行试扫描
sd scan --yara-only --yara-path ~/.sd/yara/ /path/to/test
```

::: warning
在部署到生产监控之前，务必使用一组已知的干净文件测试新规则，以检查是否存在误报。
:::

### 重新加载规则

添加或修改规则后，无需重启守护进程即可重新加载：

```bash
# 重新编译并加载规则
sd yara reload

# 如果以守护进程方式运行，发送 SIGHUP
kill -HUP $(cat ~/.sd/sd.pid)
```

### 贡献规则

与 SD 社区分享你的规则：

1. Fork [sd-signatures](https://github.com/Sylvode/sd-signatures) 仓库
2. 将规则添加到对应的分类目录下
3. 包含完整的 `meta` 字段（author、description、severity、reference）
4. 使用恶意样本和干净文件进行测试
5. 提交 Pull Request 并附上用于验证的样本哈希

### 后续步骤

- [签名来源](#sources) -- 社区和第三方 YARA 规则来源
- [导入哈希](#import) -- 添加基于哈希的黑名单
- [更新签名](#update) -- 保持所有规则为最新状态
- [威胁情报概览](/zh/sd/signatures/) -- 完整的签名架构
